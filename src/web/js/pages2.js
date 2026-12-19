/* XB3 Guide — pages: items, collectopaedia, needs list, enemies, unique, map, gems, cooking, masterwork */
(function () {
  'use strict';
  const X = window.XB3, I = X.idx, esc = X.esc, enc = X.enc;
  const SRC = { factory: '工厂', special: '特殊行动掉落', shop: '商店', container: '物资箱', airdrop: '空投物资', extra: '附加掉落', quest: '任务报酬', card: '收集手册卡片' };
  const regions = () => {
    const s = new Set(); X.items.forEach(it => (it.rg || []).forEach(r => s.add(r)));
    return X.REGION_ORDER.filter(r => s.has(r)).concat([...s].filter(r => !X.REGION_ORDER.includes(r)));
  };
  const enemyOf = id => typeof id === 'number' ? I.enemyId[id] : I.enemyHref[id];
  const parseEnemyCell = s => { const m = /^(.*?)\((\d+)\)$/.exec(s); return m ? { n: m[1], e: I.enemyId[+m[2]] } : { n: s, e: I.enemyHref['敌人/' + s] }; };

  /* ---------- reusable map panel ---------- */
  X.mapPanel = function (host, layers, opt) {
    opt = opt || {};
    host.innerHTML = `<div class="map-tabs"></div><div class="mapbox" style="height:${opt.h || 520}px"></div><div class="legend"></div>`;
    const tabs = host.querySelector('.map-tabs'), box = host.querySelector('.mapbox'), leg = host.querySelector('.legend');
    const mv = new X.MapView(box);
    let cur = null;
    const visPts = () => layers.filter(l => l.on !== false).flatMap(l => l.pts);
    const show = (id, fitPts) => {
      cur = id;
      $tabs();
      mv.setMap(id);
      const ctx = X.markers.locations(id, { colony: 1, landmark: 1, area: 1, secret: 1 });
      const ms = [];
      for (const l of layers) if (l.on !== false) for (const p of l.pts) if (p.m === id) ms.push(Object.assign({ kind: l.kind }, p));
      mv.setMarkers(ctx.concat(ms), fitPts || ms);
    };
    const $tabs = () => {
      const ms = X.mapsFor(visPts());
      tabs.innerHTML = ms.map(m => `<button class="btn sm ${m.id === cur ? 'gold' : ''}" data-id="${m.id}">${esc(m.map.name)} <span class="num">${m.n}</span></button>`).join('');
    };
    tabs.onclick = e => { const b = e.target.closest('button'); if (b) show(b.dataset.id); };
    const update = (prefer) => {
      const ms = X.mapsFor(visPts());
      leg.innerHTML = layers.filter(l => l.on !== false && l.pts.length).map(l => `<span><i style="background:${(X.MAPSTY[l.kind] || {}).c}"></i>${esc(l.label)}</span>`).join('') + '<span class="mut">滚轮缩放 · 拖动平移 · 悬停查看详情</span>';
      if (!ms.length) { host.style.display = opt.hideEmpty ? 'none' : ''; box.style.display = 'none'; tabs.innerHTML = '<div class="mut small">暂无地图位置数据</div>'; leg.innerHTML = ''; return; }
      host.style.display = ''; box.style.display = '';
      const id = prefer && ms.find(m => m.id === prefer) ? prefer : (cur && ms.find(m => m.id === cur) ? cur : ms[0].id);
      show(id);
    };
    X.onLeave(() => mv.destroy());
    update();
    return { mv, update, show, layers };
  };

  /* ================= ITEMS ================= */
  X.page('items', {
    title: '素材图鉴',
    render(el, args, q) {
      let text = q.q || '', rg = q.rg || '', rar = 'all', has = '';
      const rgs = regions();
      el.innerHTML = X.ui.hdr('素材图鉴', X.fr ? '本篇章可采集或从怪物、商店等途径获得的素材。' : '点击素材查看采集点、掉落怪物、商店和制作用途。') +
        `<div class="filters"><input class="inp" id="ft" placeholder="素材名称" style="width:220px" value="${esc(text)}">
        <select class="inp" id="frg"><option value="">全部地区</option>${rgs.map(r => `<option ${r === rg ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select>
        <div id="frr"></div><div id="fh"></div><span class="mut small" id="cnt"></span></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>素材</th><th>稀有度</th><th>地区</th><th class="r">采集点</th><th>推荐怪物 · Lv ${X.field.level()}</th><th class="r">售价</th></tr></thead><tbody id="tb"></tbody></table></div>`;
      el.querySelector('#frr').outerHTML = X.ui.tabs([{ k: 'all', label: '全部' }, { k: '0', label: '◆' }, { k: '1', label: '◆◆' }, { k: '2', label: '◆◆◆' }], rar, k => { rar = k; draw(); });
      el.querySelector('#fh').outerHTML = X.ui.tabs([{ k: '', label: '全部来源' }, { k: 'g', label: '可采集' }, { k: 'd', label: '怪物掉落' }], has, k => { has = k; draw(); });
      const tb = el.querySelector('#tb');
      const draw = () => {
        const t = text.toLowerCase();
        const l = X.items.filter(it => (!t || it.n.toLowerCase().includes(t)) && (rar === 'all' || it.r == rar) && (!rg || (it.rg || []).includes(rg)) && (!has || it[has]));
        el.querySelector('#cnt').textContent = l.length + ' 种';
        const row = it => `<tr><td>${X.ico.item(it, 30)}</td><td><a href="${X.link.item(it.k)}" data-tip="item:${esc(it.k)}" style="color:var(--tx)"><b>${esc(it.n)}</b></a> ${it.fr ? '<span class="tag fr">未来</span>' : ''}</td><td class="num" style="color:${['#cfd8e8', '#ffd25a', '#e39bff'][it.r]}">${'◆'.repeat(it.r + 1)}</td><td class="small">${esc((it.rg || []).join('、'))}</td><td class="r">${it.g ? it.g.length : ''}</td><td class="small">${esc(X.field.brief(it))}</td><td class="r">${it.p || ''}</td></tr>`;
        X.ui.paginate(l, 120, row, tb);
      };
      el.querySelector('#ft').oninput = e => { text = e.target.value.trim(); draw(); };
      el.querySelector('#frg').onchange = e => { rg = e.target.value; draw(); };
      draw();
    }
  });

  function srcTable(type, rows) {
    const cellsHtml = cells => {
      if (type === 'special' || type === 'extra') { const p = parseEnemyCell(cells[0]); return `<td>${p.e ? `<a href="${X.link.enemy(p.e)}">${esc(p.n)}</a>` : esc(p.n)}</td><td class="small mut">Lv ${esc(cells[1])}</td><td class="r">${esc(cells[2])}</td>`; }
      if (type === 'container') return `<td>${esc(cells[1])}</td><td class="small mut">${esc(cells[0])}</td><td class="r">×${esc(cells[2])}</td>`;
      if (type === 'airdrop') return `<td>${esc(cells[1])}</td><td class="small mut">${esc(cells[0])}</td><td class="r">${esc(cells[3] || cells[2])}</td>`;
      return cells.map((c, i) => `<td class="${i === cells.length - 1 ? 'r' : ''}">${esc(c)}</td>`).join('');
    };
    return `<div class="src-grp"><h4>${SRC[type] || type}（${rows.length}）</h4><div class="tbl-wrap"><table class="tbl">${rows.slice(0, 60).map(r => `<tr>${cellsHtml(r)}</tr>`).join('')}</table></div></div>`;
  }

  X.page('item', {
    title: a => (a[0] || '').replace(/^.*\//, ''),
    render(el, args, q) {
      const it = I.item[args[0]] || X.itemByName(args[0]);
      if (!it) { el.innerHTML = X.ui.empty('找不到素材：' + args[0]); return; }
      const list = X.store.get('list', {});
      const uses = I.use[it.k] || [];
      const fr = X.frcollect.filter(f => f.href === it.k);
      const ranked=X.field.drops(it), drops=ranked.slice(), recommended=ranked.find(d=>!d.block);
      const maxRate=Math.max(1,...drops.map(x=>x.rate));
      let dsort='near', sel=null;
      const sortDrops=()=>drops.sort(dsort==='near'?(a,b)=>ranked.indexOf(a)-ranked.indexOf(b):
        dsort==='rate'?(a,b)=>b.rate-a.rate||a.lv[0]-b.lv[0]:(a,b)=>a.lv[0]-b.lv[0]||b.rate-a.rate);
      const hasG = !!(it.g && it.g.length);
      const srcs = {}; (it.s || []).forEach(([t, c]) => (srcs[t] = srcs[t] || []).push(c));
      el.innerHTML = `<div class="panel item-hd">${X.ico.item(it, 64)}<div style="flex:1"><div class="row"><h1>${esc(it.n)}</h1><span class="num" style="font-size:18px;color:${['#cfd8e8', '#ffd25a', '#e39bff'][it.r]}">${'◆'.repeat(it.r + 1)}</span>${it.fr ? '<span class="tag fr">崭新的未来</span>' : ''}<span class="tag">${X.rarityName(it.r)}</span></div>
          <div class="row small" style="margin-top:8px">${(it.rg || []).map(r => `<span class="tag">${esc(r)}</span>`).join('')}${it.p ? `<span class="mut">出售价格 <b class="num" style="color:var(--agnus)">${it.p}</b> G</span>` : ''}${fr.length ? `<a class="tag keves" href="#/collect">收集手册：${esc(fr[0].heads[0])}</a>` : ''}</div></div>
          <div class="row"><input class="inp num" id="qty" type="number" min="1" value="${(list[it.k] || {}).q || 1}" style="width:70px"><button class="btn gold" id="add">${list[it.k] ? '更新清单' : '加入需求清单'}</button></div></div>
        ${hasG ? `<h2 class="sec">采集点<small>${it.g.length} 处${drops.length ? ' · 点击下方的掉落怪物，会在这张地图上叠加显示它的出没位置' : ''}</small></h2><div id="mp"></div>` : ''}
        ${drops.length ? `<h2 class="sec">掉落怪物<small>${drops.length} 条记录 · 点击切换出没位置</small></h2>
          <div class="field-drop"><div id="dsort"></div>${X.field.controls()}</div>
          <div class="field-rec">${recommended?`<button class="btn sm" id="field-pick">定位推荐 · ${esc(X.field.brief(it))} ↓</button>`:'当前条件下没有适合推荐的点位。以下全部来源可手动查看。'}<a href="#/field">查看当前地图 →</a></div>
          <div class="tbl-wrap"><table class="tbl drops"><thead><tr><th>怪物</th><th class="r">等级</th><th style="width:190px">掉率</th><th>地区</th><th class="r">出没位置</th><th></th></tr></thead><tbody id="dtb"></tbody></table></div>
          ${hasG ? '' : `<div id="dmap" style="display:none"><h2 class="sec" id="dmapT"></h2><div id="mp"></div></div>`}` : ''}
        ${!hasG && !drops.length ? `<h2 class="sec">地图位置</h2><div class="mut">没有采集点和掉落怪物数据，请查看下方的其他获取方式。</div>` : ''}
        ${Object.keys(srcs).length ? `<h2 class="sec">其他获取方式</h2><div class="grid g2">${Object.keys(srcs).map(t => srcTable(t, srcs[t])).join('')}</div>` : ''}
        ${uses.length ? `<h2 class="sec">用途<small>${uses.length} 处</small></h2><div class="chips">${uses.map(u => u.type === 'gem' ? `<a class="chip" href="#/gems?g=${enc(u.name)}&lv=${u.lv}" style="padding:3px 12px 3px 4px">${X.ico.gem(u.gi, 22)}<span>宝石「${esc(u.name)}」Lv${u.lv}</span><b class="q">×${u.q}</b></a>` : `<a class="chip" href="#/cooking" style="padding:3px 12px">料理「${esc(u.name)}」<b class="q">×${u.q}</b></a>`).join('')}</div>` : ''}${X.questUseHtml ? X.questUseHtml(it.k) : ''}`;
      const layers = [{ key: 'g', label: '采集点', kind: 'gather', pts: (it.g || []).map(g => ({ m: g[0], x: g[1], z: g[2], label: X.itemLabel(it), sub: g[3] ? '采集 ' + g[3] : '采集点' })) }, { key: 'e', label: '掉落怪物', kind: 'enemy', pts: [] }];
      let mp = hasG ? X.mapPanel(el.querySelector('#mp'), layers) : null;
      const lvTxt = x => x.lv[0] + (x.lv[1] !== x.lv[0] ? '–' + x.lv[1] : '');
      const drawDrops = () => {
        const tb = el.querySelector('#dtb'); if (!tb) return;
        tb.innerHTML = drops.map((x, i) => `<tr class="drow${x === sel ? ' on' : ''}" data-i="${i}">
          <td><b>${esc(x.n)}</b>${x===recommended?' <span class="tag heal">推荐</span>':''}${x.block&&!x.uq?` <small class="mut">${esc(x.block)}</small>`:''}${x.e.el?' <small class="mut">可精英</small>':''}${x.e.c?`<div class="mut small">${esc(x.e.c)}</div>`:''}${x.uq ? ' <span class="tag atk">珍稀种</span>' : ''}${x.fr ? ' <span class="tag fr">未来</span>' : ''}</td>
          <td class="r num" style="white-space:nowrap">Lv ${lvTxt(x)}</td>
          <td><div class="rate"><i style="width:${Math.round(x.rate / maxRate * 100)}%"></i><span class="num">${x.rate}%</span></div></td>
          <td class="small">${esc(x.rg.join('、'))}</td>
          <td class="r">${x.pts.length ? `<span class="pos-y">${x.pts.length} 处</span>` : '<span class="mut small">暂无位置</span>'}</td>
          <td style="width:64px">${x.ens[0] ? `<a class="btn sm" href="${X.link.enemy(x.ens[0])}">详情</a>` : ''}</td></tr>`).join('');
      };
      const pick = (x, scroll) => {
        sel = x; drawDrops();
        layers[1].pts = x.pts; layers[1].label = x.n;
        if (!hasG) {
          const box = el.querySelector('#dmap'); box.style.display = '';
          el.querySelector('#dmapT').innerHTML = `${esc(x.n)}<small>Lv ${lvTxt(x)} · 掉率 ${x.rate}%${x.pts.length ? ` · ${x.pts.length} 处出没位置` : ''}</small>`;
          if (!mp) mp = X.mapPanel(el.querySelector('#mp'), layers); else mp.update(x.pts[0] && x.pts[0].m);
        } else mp.update(x.pts[0] && x.pts[0].m);
        if (scroll) el.querySelector(hasG ? '#mp' : '#dmap').scrollIntoView({ behavior: 'smooth', block: hasG ? 'center' : 'start' });
      };
      if (drops.length) {
        X.field.bind(el,()=>X.render());
        el.querySelector('#dsort').outerHTML = X.ui.tabs([{k:'near',label:'接近队伍等级'},{ k: 'lv', label: '按等级（低 → 高）' }, { k: 'rate', label: '按掉率（高 → 低）' }], dsort, k => { dsort = k; sortDrops(); if(k==='near' && recommended) pick(recommended,false); else drawDrops(); });
        drawDrops();
        el.querySelector('#dtb').onclick = e => { if (e.target.closest('a')) return; const tr = e.target.closest('tr.drow'); if (tr) pick(drops[+tr.dataset.i], true); };
        if (recommended) {
          pick(recommended,false);
          el.querySelector('#field-pick').onclick=()=>pick(recommended,true);
        }
      }
      if (q.recipe) X.gemPlan?.itemAction(el,it,q.recipe);
      el.querySelector('#add').onclick = () => {
        const l = X.store.get('list', {}); l[it.k] = Object.assign(l[it.k] || { done: 0 }, { q: Math.max(1, +el.querySelector('#qty').value || 1) });
        X.store.set('list', l); el.querySelector('#add').textContent = '✔ 已加入清单';
      };
    }
  });

  /* ================= COLLECTOPAEDIA ================= */
  X.page('collect', {
    title: '收集手册',
    render(el, args, q) {
      el.innerHTML = X.ui.hdr('收集手册', X.fr ? '按地区记录扩展剧情的收集进度。' : '按地区记录本篇采集素材，勾选后自动保存。') + '<div id="ct"></div>';
      const ct = el.querySelector('#ct');
      const draw = () => {
        const ck = X.store.get('ck', {});
        let groups = [];
        if (X.fr) {
          const g = {}; X.frcollect.forEach(f => (g[f.heads[0]] = g[f.heads[0]] || []).push({ k: f.href, it: I.item[f.href] }));
          groups = Object.keys(g).map(k => ({ name: k, list: g[k] }));
        } else {
          const g = {};
          X.items.filter(it => !it.fr && it.g && it.g.length).forEach(it => (it.rg || ['其他']).forEach(r => (g[r] = g[r] || []).push({ k: it.k, it })));
          groups = X.REGION_ORDER.filter(r => g[r]).concat(Object.keys(g).filter(r => !X.REGION_ORDER.includes(r))).map(r => ({ name: r, list: g[r].sort((a, b) => a.it.r - b.it.r) }));
        }
        const all = groups.flatMap(g => g.list); const done = all.filter(x => ck[x.k]).length;
        ct.innerHTML = `<div class="panel row" style="justify-content:space-between;margin-bottom:6px"><b>总进度</b><div class="prog"><div class="bar"><i style="width:${all.length ? done / all.length * 100 : 0}%"></i></div><span class="num">${done} / ${all.length}</span></div></div>` +
          groups.map(g => { const d = g.list.filter(x => ck[x.k]).length; return `<h2 class="sec">${esc(g.name)}<small>${d} / ${g.list.length}</small></h2><div class="ck-grid">${g.list.map(x => { const it = x.it; return `<label class="ck ${ck[x.k] ? 'done' : ''}"><input type="checkbox" data-k="${esc(x.k)}" ${ck[x.k] ? 'checked' : ''}>${X.ico.item(it, 28)}<a href="${X.link.item(x.k)}" data-tip="item:${esc(x.k)}">${esc(it ? X.itemLabel(it) : x.k.replace(/^.*\//, ''))}</a><small>${it && it.g ? it.g.length + ' 处' : ''}</small></label>`; }).join('')}</div>`; }).join('');
        ct.querySelectorAll('input[data-k]').forEach(i => i.onchange = () => { const c = X.store.get('ck', {}); if (i.checked) c[i.dataset.k] = 1; else delete c[i.dataset.k]; X.store.set('ck', c); draw(); });
      };
      draw();
    }
  });

  /* ================= NEEDS LIST ================= */
  X.page('list', {
    title: '需求清单',
    render(el) {
      const draw = () => {
        const l = X.store.get('list', {});
        const keys = Object.keys(l).filter(k => I.item[k]);
        el.innerHTML = X.ui.hdr('需求清单', X.fr ? '在素材页添加所需物品，单独记录扩展剧情的用量。' : '勾选素材表示已收齐。做出宝石后，点对应等级的「已制成」清理需求。', `<div class="row"><a class="btn gold" href="#/field">当前地图找素材 →</a>${keys.length ? '<button class="btn" id="clr">清空清单</button>' : ''}</div>`) +
          (X.gemPlan?.queue(l) || '') +
          (keys.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>完成</th><th></th><th>素材</th><th class="r">需要</th><th>采集地区</th><th>推荐怪物 · Lv ${X.field.level()}</th><th></th></tr></thead><tbody>${keys.map(k => { const it = I.item[k], e = l[k]; return `<tr style="${e.done ? 'opacity:.5' : ''}"><td><input type="checkbox" data-k="${esc(k)}" ${e.done ? 'checked' : ''} style="width:17px;height:17px;accent-color:var(--heal)"></td><td>${X.ico.item(it, 30)}</td><td><a href="${X.link.item(k)}" data-tip="item:${esc(k)}"><b>${esc(X.itemLabel(it))}</b></a>${e.src ? `<div class="small mut" style="margin-top:2px">用途：${esc(X.listSrcText(e.src))}</div>` : ''}</td><td class="r"><input class="inp num" type="number" min="1" value="${e.q}" data-q="${esc(k)}" style="width:64px;padding:3px 6px"></td><td class="small">${esc((it.rg || []).join('、'))}${it.g ? `（${it.g.length} 处）` : ''}</td><td class="small">${esc(X.field.brief(it))}</td><td><button class="btn sm" data-del="${esc(k)}">移除</button></td></tr>`; }).join('')}</tbody></table></div>` : `<div class="panel empty">清单是空的。打开任意素材即可添加。<div style="margin-top:14px">${X.fr ? '' : '<a class="btn" href="#/gems">去宝石页面</a>'} <a class="btn" href="#/items">浏览素材</a></div></div>`);
        X.gemPlan?.bind(el,draw);
        const save = f => { const l2 = X.store.get('list', {}); f(l2); X.store.set('list', l2); draw(); };
        el.querySelectorAll('[data-k]').forEach(i => i.onchange = () => save(l2 => { l2[i.dataset.k].done = i.checked ? 1 : 0; }));
        el.querySelectorAll('[data-q]').forEach(i => i.onchange = () => save(l2 => { l2[i.dataset.q].q = Math.max(1, +i.value || 1); }));
        el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => save(l2 => { delete l2[b.dataset.del]; }));
        const c = el.querySelector('#clr'); if (c) c.onclick = () => { if (confirm('确定清空需求清单？')) save(l2 => { for (const k of keys) delete l2[k]; }); };
      };
      draw();
    }
  });

  /* ================= ENEMIES ================= */
  X.page('enemies', {
    title: '怪物',
    render(el, args, q) {
      let text = q.q || '', rg = '', onlyPos = false;
      const rgs = X.REGION_ORDER.filter(r => X.enemies.some(e => (e.rg || []).includes(r)));
      el.innerHTML = X.ui.hdr('怪物', '有位置数据的怪物可以在详情页的地图上看到出没地点。') +
        `<div class="filters"><input class="inp" id="ft" placeholder="怪物名称 / 种族" style="width:220px" value="${esc(text)}"><select class="inp" id="frg"><option value="">全部地区</option>${rgs.map(r => `<option>${esc(r)}</option>`).join('')}</select>
        <input class="inp num" id="lv0" type="number" placeholder="Lv 下限" style="width:90px"><input class="inp num" id="lv1" type="number" placeholder="Lv 上限" style="width:90px"><label class="layer"><input type="checkbox" id="fp">只看有位置</label><span class="mut small" id="cnt"></span></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>怪物</th><th class="r">等级</th><th>种族</th><th>地区</th><th class="r">HP</th><th>掉落素材</th><th class="r">位置</th></tr></thead><tbody id="tb"></tbody></table></div>`;
      const tb = el.querySelector('#tb');
      const draw = () => {
        const t = text.toLowerCase(); const a = +el.querySelector('#lv0').value || 0, b = +el.querySelector('#lv1').value || 999;
        const l = X.enemies.filter(e => (!t || (e.n + (e.f || '')).toLowerCase().includes(t)) && (!rg || (e.rg || []).includes(rg)) && e.lv[1] >= a && e.lv[0] <= b && (!onlyPos || e.pt));
        el.querySelector('#cnt').textContent = l.length + ' 条';
        X.ui.paginate(l, 120, e => `<tr><td><a href="${X.link.enemy(e)}" style="color:var(--tx)"><b>${esc(e.n)}</b></a>${I.unique[e.h] ? ' <span class="tag atk">珍稀种</span>' : ''}${e.el ? ' <span class="tag">可精英</span>' : ''}</td><td class="r">${e.lv[0]}${e.lv[1] !== e.lv[0] ? '–' + e.lv[1] : ''}</td><td class="small">${esc(e.f || '')}</td><td class="small">${esc((e.rg || []).join('、'))}</td><td class="r small">${e.hp ? e.hp.toLocaleString() : ''}</td><td class="small">${(e.mt || []).slice(0, 2).map(m => esc(m[0].replace(/^.*\//, ''))).join('、')}${e.mt && e.mt.length > 2 ? '…' : ''}</td><td class="r">${e.pt ? e.pt.length : '<span class="mut">—</span>'}</td></tr>`, tb);
      };
      el.querySelector('#ft').oninput = e => { text = e.target.value.trim(); draw(); };
      el.querySelector('#frg').onchange = e => { rg = e.target.value; draw(); };
      el.querySelector('#lv0').oninput = draw; el.querySelector('#lv1').oninput = draw;
      el.querySelector('#fp').onchange = e => { onlyPos = e.target.checked; draw(); };
      draw();
    }
  });
  X.page('enemy', {
    title: a => '怪物',
    render(el, args) {
      const k = args[0]; const e = /^\d+$/.test(k) ? I.enemyId[+k] : I.enemyHref[k];
      if (!e) { el.innerHTML = X.ui.empty('找不到怪物：' + k); return; }
      const u = I.unique[e.h];
      const same = X.enemies.filter(o => o.n === e.n && o !== e);
      el.innerHTML = `<div class="panel"><div class="row"><h1 style="margin:0;font-size:26px">${esc(e.n)}</h1>${u ? '<span class="tag atk">珍稀种</span>' : ''}${e.el ? '<span class="tag">可能出现精英</span>' : ''}${u && u.group ? `<span class="tag agnus">${esc(u.group)}</span>` : ''}${X.soulTags(e.h)}</div>
          <div class="row small" style="margin-top:10px;gap:18px"><span><span class="mut">等级</span> <b class="num">${e.lv[0]}${e.lv[1] !== e.lv[0] ? '–' + e.lv[1] : ''}</b></span>${e.hp ? `<span><span class="mut">HP</span> <b class="num">${e.hp.toLocaleString()}</b></span>` : ''}<span><span class="mut">种族</span> ${esc(e.f || '—')}</span><span><span class="mut">地区</span> ${esc((e.rg || []).join('、'))}</span><span class="mut">ID ${e.i}</span></div>
          ${e.c ? `<div class="small" style="margin-top:8px;color:var(--tx2)">出现条件：${esc(e.c)}</div>` : ''}</div>
        <h2 class="sec">出没位置</h2><div id="mp"></div>
        <h2 class="sec">掉落素材</h2>${e.mt ? `<div class="chips">${e.mt.map(m => X.chip.item(m[0]).replace('</a>', `<b class="q">${m[1]}%</b></a>`)).join('')}</div>` : '<div class="mut">暂无数据</div>'}
        ${X.accessories.enemyDrops(e)}
        ${same.length ? `<h2 class="sec">同名的其他个体<small>${same.length} 个</small></h2><div class="chips">${same.slice(0, 80).map(o => `<a class="chip" style="padding:3px 12px" href="${X.link.enemy(o)}">Lv ${o.lv[0]}${o.lv[1] !== o.lv[0] ? '–' + o.lv[1] : ''} · ${esc((o.rg || []).join(' '))}${o.pt ? '' : ' <span class="mut">（无位置）</span>'}</a>`).join('')}</div>` : ''}`;
      const pts = (e.pt || []).map(p => ({ m: p[0], x: p[1], z: p[2], label: e.n, sub: 'Lv ' + e.lv[0] }));
      if (!pts.length && u) (u.pts || []).forEach(p => pts.push({ m: p.m, x: p.x, z: p.z, label: e.n, sub: '珍稀种' }));
      X.mapPanel(el.querySelector('#mp'), [{ key: 'e', label: e.n, kind: u ? 'unique' : 'enemy', pts }]);
    }
  });

  /* ================= UNIQUE MONSTERS ================= */
  X.page('unique', {
    title: '珍稀种',
    render(el) {
      const g = {}; X.unique.forEach(u => (g[u.region] = g[u.region] || []).push(u));
      const rs = X.REGION_ORDER.filter(r => g[r]).concat(Object.keys(g).filter(r => !X.REGION_ORDER.includes(r)));
      const ck = X.store.get('uq', {});
      el.innerHTML = X.ui.hdr('珍稀种', `共 ${X.unique.length} 只。打倒后可在右侧勾选，点击「地图」定位。${X.fr ? '' : '勾选灵魂骇入技能也会同步记录对应的珍稀种。'}`) +
        rs.map(r => `<h2 class="sec">${esc(r)}<small>${g[r].length} 只</small></h2><div class="tbl-wrap"><table class="tbl"><tbody>${g[r].sort((a, b) => a.lv - b.lv).map(u => { const e = I.enemyHref[u.href]; const p = (u.pts || [])[0]; return `<tr style="${ck[u.href] ? 'opacity:.45' : ''}"><td style="width:60px" class="num"><b style="color:var(--agnus)">Lv ${esc(u.lv)}</b></td><td><a href="${X.link.enemy(e || u.href)}" style="color:var(--tx)"><b>${esc(u.name)}</b></a>${u.group ? ` <span class="tag agnus">${esc(u.group)}</span>` : ''} ${X.soulTags(u.href)}</td><td class="small">${e ? esc(e.f || '') : ''}</td><td class="small">${e && e.mt ? e.mt.slice(0, 3).map(m => esc(m[0].replace(/^.*\//, ''))).join('、') : ''}</td><td>${p && I.map[p.m] ? `<a class="btn sm" href="${X.link.map(p.m, 'u=' + enc(u.href))}">地图</a>` : ''}</td><td style="width:40px"><input type="checkbox" data-u="${esc(u.href)}" ${ck[u.href] ? 'checked' : ''} style="width:17px;height:17px;accent-color:var(--heal)"></td></tr>`; }).join('')}</tbody></table></div>`).join('');
      el.querySelectorAll('[data-u]').forEach(i => i.onchange = () => { const c = X.store.get('uq', {}); if (i.checked) c[i.dataset.u] = 1; else delete c[i.dataset.u]; X.store.set('uq', c); i.closest('tr').style.opacity = i.checked ? .45 : 1; });
    }
  });

  /* ================= MAP ================= */
  const LAYERS = [
    { k: 'colony', label: '殖民地', src: 'loc' }, { k: 'landmark', label: '地标', src: 'loc' }, { k: 'secret', label: '秘境', src: 'loc' }, { k: 'rest', label: '休息点', src: 'loc' },
    { k: 'area', label: '区域名称', src: 'loc' }, { k: 'loc', label: '地点', src: 'loc' }, { k: 'unique', label: '珍稀种', src: 'uq' },
    { k: 'container', label: '物资箱', src: 'col' }, { k: 'precious', label: '贵重品', src: 'col' }, { k: 'corpse', label: '遗体', src: 'col' }, { k: 'ether-point', label: '以太矿脉', src: 'col' }, { k: 'relic', label: '遗物', src: 'col' }
  ];
  X.page('map', {
    title: '互动地图',
    render(el, args, q) {
      const on = X.store.get('layers', { colony: 1, landmark: 1, secret: 1, rest: 1, area: 1, unique: 1 });
      let mapId = args[0] && I.map[args[0]] ? args[0] : X.store.get('map', 'ma01a_01');
      if (!I.map[mapId]) mapId = X.maps[0].id;
      let find = null; // {label, kind, pts}
      const byRg = {}; X.maps.forEach(m => (byRg[m.region || '其他'] = byRg[m.region || '其他'] || []).push(m));
      el.innerHTML = `<div class="map-page"><div class="map-side">
          <a class="btn" href="#/field" id="field-from-map">在这张图找需求素材 →</a>
          <h3>图层</h3><div id="lys"></div>
          <h3>地图</h3><div class="map-list">${Object.keys(byRg).map(r => `<div class="rg">${esc(r)}</div>${byRg[r].map(m => `<button data-m="${m.id}">${esc(m.name.replace(/全域地图$/, ' · 全域'))}</button>`).join('')}`).join('')}</div>
        </div><div class="map-main"><div id="mv"></div>
          <div class="map-find"><div class="search" style="width:300px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="mf" placeholder="在地图上查找素材或怪物…" autocomplete="off"><div class="sug" id="mfs"></div></div><span id="fchip"></span></div>
        </div></div>`;
      const mv = new X.MapView(el.querySelector('#mv'));
      X.onLeave(() => mv.destroy());
      const counts = () => {
        const c = {};
        X.locations.forEach(l => l.pts.forEach(p => { if (p.m === mapId) { const k = ['rest', 'secret', 'landmark', 'colony', 'loc', 'area'][l.cat]; c[k] = (c[k] || 0) + 1; } }));
        X.mapcol.forEach(o => { if (o.m === mapId) c[o.type] = (c[o.type] || 0) + 1; });
        X.unique.forEach(u => (u.pts || []).forEach(p => { if (p.m === mapId) c.unique = (c.unique || 0) + 1; }));
        return c;
      };
      const drawLayers = () => {
        const c = counts();
        el.querySelector('#lys').innerHTML = LAYERS.map(l => `<label class="layer"><input type="checkbox" data-l="${l.k}" ${on[l.k] ? 'checked' : ''}><i style="background:${X.MAPSTY[l.k].c}"></i>${l.label}<small>${c[l.k] || 0}</small></label>`).join('');
        el.querySelectorAll('[data-l]').forEach(i => i.onchange = () => { if (i.checked) on[i.dataset.l] = 1; else delete on[i.dataset.l]; X.store.set('layers', on); refresh(); });
      };
      const refresh = (fit) => {
        let ms = X.markers.locations(mapId, on);
        ms = ms.concat(X.markers.mapcol(mapId, on));
        if (on.unique) ms = ms.concat(X.markers.unique(mapId));
        let fpts = null;
        if (find) { fpts = find.pts.filter(p => p.m === mapId).map(p => Object.assign({ kind: find.kind }, p)); ms = ms.concat(fpts); }
        mv.setMarkers(ms, fit ? (fit === true ? fpts : fit) : null);
        return ms;
      };
      const selectMap = (id, fit) => {
        mapId = id; X.store.set('map', id);
        el.querySelector('#field-from-map').href = '#/field/'+id;
        el.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === id));
        mv.setMap(id); drawLayers(); return refresh(fit);
      };
      el.querySelector('.map-list').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { history.replaceState(history.state, '', X.link.map(b.dataset.m)); selectMap(b.dataset.m); } };
      const setFind = f => {
        find = f;
        mv.setFocus(null);
        el.querySelector('#fchip').innerHTML = f ? `<span class="chip" style="padding:4px 6px 4px 12px">显示：${esc(f.label)} <b class="q">${f.pts.length}</b><button class="btn sm" id="fx" style="margin-left:6px">✕</button></span>` : '';
        if (f) {
          el.querySelector('#fx').onclick = () => { setFind(null); history.replaceState(history.state, '', X.link.map(mapId)); };
          const best = X.mapsFor(f.pts)[0];
          if (best && best.id !== mapId) selectMap(best.id, true); else refresh(true);
        } else refresh();
      };
      // finder
      const inp = el.querySelector('#mf'), sug = el.querySelector('#mfs');
      inp.oninput = () => {
        const t = inp.value.trim(); if (!t) { sug.classList.remove('on'); return; }
        const its = X.items.filter(it => it.g && it.n.includes(t)).slice(0, 8);
        const ens = {}; X.enemies.forEach(e => { if (e.pt && e.n.includes(t)) (ens[e.n] = ens[e.n] || []).push(e); });
        const en = Object.keys(ens).slice(0, 8);
        sug.innerHTML = its.map(it => `<div class="o" data-it="${esc(it.k)}">${X.ico.item(it, 22)}${esc(X.itemLabel(it))}<small>采集点 ${it.g.length}</small></div>`).join('') + en.map(n => `<div class="o" data-en="${esc(n)}"><span class="tag atk">怪物</span>${esc(n)}<small>${ens[n].reduce((a, e) => a + e.pt.length, 0)} 处</small></div>`).join('') || '<div class="o mut">没有带位置数据的结果</div>';
        sug.classList.add('on');
      };
      inp.onblur = () => setTimeout(() => sug.classList.remove('on'), 200);
      sug.onclick = e => {
        const o = e.target.closest('.o'); if (!o) return;
        if (o.dataset.it) { const it = I.item[o.dataset.it]; setFind({ label: X.itemLabel(it), kind: 'gather', pts: it.g.map(g => ({ m: g[0], x: g[1], z: g[2], label: X.itemLabel(it), sub: g[3] ? '采集 ' + g[3] : '', href: X.link.item(it.k) })) }); }
        if (o.dataset.en) { const n = o.dataset.en; const pts = []; X.enemies.forEach(e => { if (e.n === n && e.pt) e.pt.forEach(p => pts.push({ m: p[0], x: p[1], z: p[2], label: n, sub: 'Lv ' + e.lv[0] + (e.lv[1] !== e.lv[0] ? '–' + e.lv[1] : ''), href: X.link.enemy(e) })); }); setFind({ label: n, kind: 'enemy', pts }); }
        inp.value = ''; sug.classList.remove('on');
      };
      // initial focus from query
      const ms = selectMap(mapId);
      if (q.acc && X.accessories){
        const item=X.accessories.byName.get(q.acc);
        const entry=item?.sources[Number(q.at)];
        const pt=entry&&X.accessories.points(entry).find(t=>t.m===mapId);
        if(pt){
          setFind({label:item.n,kind:'quest',pts:[{...pt,label:item.n,sub:X.accessories.types[entry.kind],href:X.accessories.route(item.n)}]});
          mv.setFocus(mv.markers.find(m=>m.kind==='quest'&&m.label===item.n));
        }
      }
      if (q.wake && X.awake) {
        const row = X.awake.byClass[q.wake];
        const source = row?.points[Number(q.p) || 0];
        const point = source?.m === 'ma15a_01' && mapId === 'ma21a_01' ? { ...source, m: mapId } : source;
        if (point && point.m === mapId) {
          setFind({ label: row.name + ' · ' + point.label, kind: 'quest', pts: [point] });
          mv.setFocus(mv.markers.find(m => m.kind === 'quest'));
        }
      }
      if (q.loc || q.u) {
        const target = ms.find(m => (q.loc && m.label === q.loc) || (q.u && m.href && I.unique[q.u] && m.label === I.unique[q.u].name));
        let tgt = target;
        if (!tgt && q.loc) { const l = X.locations.find(l => l.name === q.loc); const p = l && l.pts.find(p => p.m === mapId); if (p) { tgt = { x: p.x, z: p.z, kind: 'landmark', label: l.name }; mv.setMarkers(ms.concat([tgt])); } }
        if (!tgt && q.u) { const u = I.unique[q.u]; const p = u && (u.pts || []).find(p => p.m === mapId); if (p) { tgt = { x: p.x, z: p.z, kind: 'unique', label: u.name }; mv.setMarkers(ms.concat([tgt])); } }
        if (tgt) {
          const go = () => { mv.centerOn(tgt.x, tgt.z, 1.2); mv.setFocus(tgt); };
          if (mv.img) go(); else mv.afterLoad = go;
        }
      }
      if (q.item && I.item[q.item]) { const it = I.item[q.item]; if (it.g) setFind({ label: X.itemLabel(it), kind: 'gather', pts: it.g.map(g => ({ m: g[0], x: g[1], z: g[2], label: X.itemLabel(it), sub: g[3] })) }); }
    }
  });

  /* ================= GEMS ================= */
  // Needs-list entries made from the gems page remember where each amount came from:
  // l[k].src = { '宝石名#Lv': qty }. Re-adding the same thing never double counts, and it can be taken back out.
  X.listSrcText = src => {
    const by = {};
    const other = [];
    for (const key in src || {}) {
      if (key.startsWith('tor:')) { other.push('托尔库 · 第 ' + key.slice(4).replace('9a','9 阶段第 1 次').replace('9b','9 阶段第 2 次') + (/\d$/.test(key) ? ' 阶段' : '')); continue; }
      if (key.startsWith('q:')) { other.push(`任务「${key.slice(2)}」`); continue; } const [g, lv] = key.split('#'); (by[g] = by[g] || []).push(+lv); }
    return Object.keys(by).map(g => `${g} Lv${by[g].sort((a, b) => a - b).join('·')}`).concat(other).join('、');
  };
  const setUse = (l, k, key, qq) => {
    const e = l[k] || (l[k] = { q: 0, done: 0 });
    const src = e.src || (e.src = {});
    const prev = src[key] || 0;
    if (qq) src[key] = qq; else delete src[key];
    if (!Object.keys(src).length) delete e.src;
    // A user may have edited the total below the sum of the attributed
    // quantities. Removing one use must never delete another use's row.
    const total = +e.q || 0;
    const keep = Object.values(src).reduce((sum,n)=>sum + (+n || 0),0);
    e.q = Math.max(0, total - prev + qq, Math.min(total,keep));
    if (qq > prev) e.done = 0;
    if (e.q <= 0) delete l[k];
  };
  X.listSetUse = setUse;
  // Optional range view. It uses the same source keys as the two-level planner.
  X.gemTotals = function(el, args, q) {
      const sel = X.gems.some(g => g.name === q.g) ? q.g : '';
      const link = '#/gems?mode=total';
      const made = X.gemPlan.made();
      const gems = sel ? X.gems.filter(g => g.name === sel) : X.gems;
      let [lo, hi] = X.store.get('gemRange', [1, 10]), text = '', showAll = false;
      el.innerHTML = X.ui.hdr('素材汇总', '只统计尚未制成的等级，范围内各级用量相加。宝珠石不计入需求。', `<div class="row"><a class="btn" href="#/list">需求清单</a><a class="btn gold" href="#/gems${sel?'?g='+enc(sel):''}">返回等级对比</a></div>`) +
        `<div class="chips" style="margin-bottom:16px"><a class="chip ${sel ? '' : 'on'}" href="${link}" style="padding:3px 12px;${sel ? '' : 'border-color:var(--agnus)'}">全部宝石</a>${X.gems.map((g, i) => `<a class="chip ${g.name === sel ? 'on' : ''}" href="${link}&g=${enc(g.name)}" style="padding:3px 12px 3px 4px;${g.name === sel ? 'border-color:var(--agnus)' : ''}">${X.ico.gem(i, 22)}<span>${esc(g.name)}</span></a>`).join('')}</div>
        <div class="panel need" id="need"></div><div id="gl" style="margin-top:14px"></div>`;
      const lvOpts = v => Array.from({ length: 10 }, (_, i) => `<option ${i + 1 === v ? 'selected' : ''}>${i + 1}</option>`).join('');

      // every material in the chosen gems and level range, in crafting order (lower levels first)
      const collect = () => {
        const m = new Map(); let cyl = 0, coin = 0;
        for (let lv = lo; lv <= hi; lv++) for (const g of gems) {
          const l = g.levels.find(x => x.lv === lv); if (!l || lv <= (made[g.name] || 0)) continue;
          const key = g.name + '#' + lv;
          const add = (n, qq) => { const it = X.itemByName(n); if (!it) return; let r = m.get(it.k); if (!r) m.set(it.k, r = { it, n: 0, uses: [] }); r.n += qq; r.uses.push([key, qq]); };
          l.mats.forEach(([n, qq]) => add(n, qq));

          cyl += +l.cyl || 0; coin += +l.coin || 0;
        }
        return { rows: [...m.values()], cyl, coin };
      };
      const stateOf = (r, l) => { const src = (l[r.it.k] || {}).src || {}; const hit = r.uses.filter(([key, qq]) => src[key] === qq).length; return hit === r.uses.length ? 'all' : hit ? 'part' : 'none'; };
      const usesText = r => sel ? r.uses.map(([key, qq]) => `Lv${key.split('#')[1]} ×${qq}`).join('、') : (() => { const s = X.listSrcText(Object.fromEntries(r.uses)); return s.length > 46 ? s.slice(0, 46) + '…' : s; })();

      const drawNeed = () => {
        const { rows, cyl, coin } = collect(), l = X.store.get('list', {});
        const t = text.trim();
        const shown = rows.filter(r => !t || X.itemLabel(r.it).includes(t));
        const lim = showAll || sel || t ? shown : shown.slice(0, 18);
        const total = rows.reduce((a, r) => a + r.n, 0);
        const added = rows.filter(r => stateOf(r, l) === 'all').length;
        el.querySelector('#need').innerHTML = `<div class="need-hd">
            <div><h2>素材总需求</h2><div class="small mut">${sel ? esc(sel) : `全部 ${X.gems.length} 种宝石`} · Lv ${lo}${hi !== lo ? ' – ' + hi : ''} · ${rows.length} 种素材，合计 <b class="num" style="color:var(--agnus)">${total}</b> 个${cyl ? ` · 另需以太精华瓶 ×${cyl}` : ''}${coin ? ` · 硬币 ${coin}` : ''}</div></div>
            <div class="row" style="gap:8px">
              <span class="small mut">等级</span><select class="inp sm" id="lo">${lvOpts(lo)}</select><span class="mut">–</span><select class="inp sm" id="hi">${lvOpts(hi)}</select>
              ${sel ? '' : `<input class="inp sm" id="nf" placeholder="筛选素材" style="width:130px" value="${esc(text)}">`}
              ${added ? `<button class="btn sm" id="rmAll" title="把这个范围加入的数量从清单里减掉">全部移出</button>` : ''}
              <button class="btn gold" id="addAll" ${added === rows.length ? 'disabled' : ''}>${added === rows.length && rows.length ? '✔ 已全部加入' : rows.length ? `全部加入（${rows.length} 种）` : '无需添加'}</button>
            </div></div>
          ${rows.length ? `<div class="tbl-wrap"><table class="tbl need-tbl"><thead><tr><th></th><th>素材</th><th class="r">总需求</th><th>${sel ? '用于等级' : '用于'}</th><th class="r">清单中</th><th></th></tr></thead><tbody>${lim.map(r => {
            const s = stateOf(r, l), e = l[r.it.k];
            return `<tr class="${s === 'all' ? 'in' : ''}"><td style="width:40px">${X.ico.item(r.it, 28)}</td><td><a href="${X.link.item(r.it.k)}" data-tip="item:${esc(r.it.k)}"><b>${esc(X.itemLabel(r.it))}</b></a></td>
              <td class="r num" style="color:var(--agnus);font-weight:700">×${r.n}</td><td class="small mut">${esc(usesText(r))}</td><td class="r num">${e ? '×' + e.q : '<span class="mut">—</span>'}</td>
              <td style="width:96px" class="r"><button class="btn sm ${s === 'all' ? 'gold' : ''}" data-one="${esc(r.it.k)}" title="${s === 'all' ? '已按总需求加入，再点一次从清单移出' : `按总需求 ×${r.n} 加入需求清单`}">${s === 'all' ? '✔ 已加入' : s === 'part' ? '补齐' : '加入'}</button></td></tr>`;
          }).join('')}</tbody></table></div>
          ${lim.length < shown.length ? `<div style="text-align:center;margin-top:10px"><button class="btn sm" id="more">显示全部 ${shown.length} 种</button></div>` : ''}` : '<div class="mut small" style="margin-top:10px">此范围的等级均已制成。</div>'}`;
        const $ = s => el.querySelector('#need ' + s);
        const setRange = () => { lo = +$('#lo').value; hi = +$('#hi').value; if (lo > hi) [lo, hi] = [hi, lo]; X.store.set('gemRange', [lo, hi]); drawNeed(); drawCards(); };
        $('#lo').onchange = setRange; $('#hi').onchange = setRange;
        const nf = $('#nf'); if (nf) nf.oninput = () => { text = nf.value; const pos = nf.selectionStart; drawNeed(); const n2 = $('#nf'); n2.focus(); n2.setSelectionRange(pos, pos); };
        const more = $('#more'); if (more) more.onclick = () => { showAll = true; drawNeed(); };
        const apply = (rs, on) => { const l2 = X.store.get('list', {}); rs.forEach(r => r.uses.forEach(([key, qq]) => setUse(l2, r.it.k, key, on ? qq : 0))); X.store.set('list', l2); drawNeed(); };
        $('#addAll').onclick = () => apply(rows, true);
        const rm = $('#rmAll'); if (rm) rm.onclick = () => apply(rows, false);
        el.querySelector('#need tbody') && (el.querySelector('#need tbody').onclick = e => {
          const b = e.target.closest('[data-one]'); if (!b) return;
          const r = rows.find(x => x.it.k === b.dataset.one); if (r) apply([r], stateOf(r, X.store.get('list', {})) !== 'all');
        });
      };

      const drawCards = () => {
        el.querySelector('#gl').innerHTML = gems.map(g => {
          const gi = X.gems.indexOf(g);
          return `<div class="panel gem-card" style="margin-bottom:14px">${X.ico.gem(gi, 42)}<div><div class="row"><b>${esc(g.name)}</b><span class="mut small">Lv 10 · ${esc(X.classrec.gemfx[g.name])}</span>
            <a class="btn sm" style="margin-left:auto" href="#/gems?g=${enc(g.name)}">对比等级 →</a></div>
            ${g.levels.map(l => `<div class="lvl ${l.lv < lo || l.lv > hi ? 'out' : ''}"><a class="lv" href="#/gems?g=${enc(g.name)}&lv=${l.lv}" title="打开此级配方对比">Lv ${l.lv}</a><div class="chips">${l.mats.map(([n,qq])=>X.chip.item(n,null,qq)).join('')}</div><span class="small mut">${l.lv <= (made[g.name]||0) ? '✓ 已达成' : esc(l.stone)}</span></div>`).join('')}</div></div>`;
        }).join('');
      };
      drawNeed(); drawCards();
  };

  /* ================= COOKING ================= */
  const matChips = s => String(s || '').split(/[\n，,、]/).map(p => p.trim()).filter(Boolean).map(p => { const m = /^(.*?)\s*(?:[x×]\s*(\d+))?$/.exec(p); return X.chip.item(m[1], null, m[2] || null); }).join(' ');
  const genericTable = (t, matCol) => `<div class="tbl-wrap"><table class="tbl"><thead><tr>${t.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map((c, i) => `<td class="${i ? 'wrap small' : ''}">${i === matCol ? `<div class="chips">${matChips(c)}</div>` : i ? esc(c) : `<b>${esc(c)}</b>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  X.page('cooking', {
    title: '料理',
    render(el) {
      el.innerHTML = X.ui.hdr('料理', '殖民地食堂的料理，以及玛娜娜在休息点制作的料理。料理效果会在一段时间内持续。') +
        X.cooking.map(t => `<h2 class="sec">${esc(t.heads.filter(Boolean).join(' / '))}</h2>${genericTable(t, t.cols.indexOf('素材'))}`).join('');
    }
  });
  X.page('masterwork', {
    title: '饰品锻造',
    render(el) {
      el.innerHTML = X.ui.hdr('饰品锻造', '饰品锻造（强化与重铸）所需的材料，以及主词条、副词条的出现概率。') +
        X.masterwork.map(t => `<h2 class="sec">${esc(t.heads.filter(Boolean).slice(-1)[0] || '')}</h2>${genericTable(t, t.cols.indexOf('材料'))}`).join('');
    }
  });
})();

/* XB3 Guide — side quests: checklist, where and when each one can be taken, items to hand in, rewards */
(function () {
  'use strict';
  const X = window.XB3, I = X.idx, esc = X.esc, enc = encodeURIComponent;
  const Q = X.quests || [], INFO = X.questInfo || {};
  const CHN = ['', '第一章', '第二章', '第三章', '第四章', '第五章', '第六章', '第七章', '通关后'];
  // Both City conversations share a translated title. Use the quest and
  // chapter to disambiguate sources /情报/15号殖民地的近况(116) and (117).
  if(!X.fr)for(const [index,name,after,ch] of [
    [116,'15号殖民地的士兵们','与六大氏族之子的约定',6],
    [117,'15号殖民地的近况','15号殖民地的士兵们',7]
  ]){
    const q=Q.find(v=>v.k===name),topic='15号殖民地的近况 · '+CHN[ch];
    q.ch=ch;q.info=[topic];q.cond[0]=['交流情报 '+topic];
    INFO[topic]={need:1,place:'任意休息地点',ch,source:'https://xenoblade3.cn/情报/15号殖民地的近况('+index+')',
      pcs:[{i:1,npc:'都市居民',how:'听取匿名对话',loc:[{m:'ma21a_01',x:-81.72,z:111}],
        cond:[['任务 ',{l:'任务/普通任务/'+after,t:after},' 已完成'],[CHN[ch]+'中推进主线']]}]};
  }
  // Subquests inherit their parent hero's gate, missing from the old chapter column.
  for (const q of Q) if (q.cond?.some(c=>c.some(p=>p.t==='女王的立场'))) q.ch=8;
  const KIND = ['收集', '交付', '料理材料'];
  const STEP_CLS = { '讨伐': 'atk', '收集': 'agnus', '交付': 'agnus', '对话': 'keves', '目的地': 'heal', '交流': 'fr' };
  I.quest = {}; Q.forEach((q, i) => { q.i = i; I.quest[q.k] = q; });
  const HEROQ = {}; (X.heroq || []).forEach(h => { if (h.join) HEROQ[h.join] = h.hero; if (h.wake) HEROQ[h.wake] = h.hero; });
  const REGIONS = [...new Set(Q.map(q => q.rg))];
  const plain = arr => (arr || []).map(s => typeof s === 'string' ? s : (s.t || '')).join('');
  const colItems = q => (q.items || []).filter(([k]) => I.item[k]);   // collectibles that can go on the needs list
  // Hand-in alternatives have a dedicated planner. Don't require every recipe at once.
  const chooseParts = q => q.k === '大朋友' || q.k === '托尔库启动！';
  const srcKey = q => 'q:' + q.n;

  /* ---------- hero awakening prerequisites ----------
     Each awakening (X.awake.rows, awakening.js) names the side quest it needs (pre) or must have started (start).
     That quest's own prerequisites count too: "完成任务 X" in its conditions, and the quests that unlock the
     info pieces its conditions ask for. Built on first use, because awakening.js loads after this file. */
  const preLinks = q => {
    const out = [];
    const take = c => c.forEach(s => { const m = s && s.l && /^任务\/普通任务\/(.+)$/.exec(s.l); if (m && I.quest[m[1]]) out.push(m[1]); });
    for (const c of q.cond || []) {
      const pl = plain(c);
      if (/^完成任务/.test(pl)) take(c);
      const im = /^交流情报\s*(.+?)\s*$/.exec(pl), info = im && INFO[im[1]];
      if (info) (info.pcs || []).forEach(p => (p.cond || []).forEach(c2 => { if (/已完成|进行中/.test(plain(c2))) take(c2); }));
    }
    return out;
  };
  let WAKE = null;
  // [{ w: awakening row, d: 0 = the awakening's own quest, path: [this quest, …, that quest], start: only needs starting }]
  const wakeOf = k => {
    if (!WAKE) {
      if (!X.awake) return null;
      WAKE = {};
      for (const w of X.awake.rows) {
        const root = w.pre || w.start;
        if (!root || !I.quest[root]) continue;
        const seen = new Set(), todo = [[root, [root]]];
        while (todo.length) {
          const [k2, path] = todo.shift();
          if (seen.has(k2)) continue;
          seen.add(k2);
          (WAKE[k2] = WAKE[k2] || []).push({ w, d: path.length - 1, path, start: !w.pre });
          preLinks(I.quest[k2]).forEach(p => todo.push([p, [p, ...path]]));
        }
      }
    }
    return WAKE[k] || null;
  };
  const planNow = () => X.plan ? X.plan.load() : null;
  const woke = (w, ps) => !!(ps && X.awake && X.awake.done(w, ps));
  const wakeOpen = (k, ps) => (wakeOf(k) || []).some(o => !woke(o.w, ps));
  const wakeTag = (x, ps) => {
    const l = wakeOf(x.k); if (!l) return '';
    const direct = l.some(o => o.d === 0), left = l.filter(o => !woke(o.w, ps));
    const who = [...new Set(l.map(o => o.w.heroes[0]))].join('、');
    const tip = l.map(o => `${o.w.heroes.join('、')}的觉醒「${o.w.name}」：${o.d === 0 ? (o.start ? '开始这个任务后才能触发' : '直接前置') : '间接前置，之后还要做「' + o.path.slice(1).join('」→「') + '」'}${woke(o.w, ps) ? '（已觉醒）' : ''}`).join('\n');
    return ` <span class="tag wake${direct ? '' : ' far'}${left.length ? '' : ' ok'}" title="${esc(tip)}">${direct ? '觉醒前置' : '觉醒前置 · 间接'} · ${esc(who)}${left.length ? '' : ' ✓'}</span>`;
  };
  const wakeBox = q => {
    const l = wakeOf(q.k); if (!l) return '';
    const ps = planNow(), d = doneMap();
    const qa = k => `<a class="qlnk" href="#/quests?k=${enc(k)}">${esc(k)}</a>${d[k] ? '<span class="tag ok">已完成</span>' : ''}`;
    return `<div class="qsec qwake"><h4>英雄觉醒前置</h4><ul>${l.map(o => `<li>${X.avatar(o.w.heroes[0], 30)}<div>
      <a href="${X.awake.link(o.w.key)}"><b>${esc(o.w.heroes.join('、'))}</b> · 「${esc(o.w.name)}」</a>${woke(o.w, ps) ? ' <span class="tag ok">已觉醒</span>' : ''}
      <div class="small">${o.d === 0 ? (o.start ? '开始这个任务后，才能触发这个觉醒。' : '完成这个任务后，才能触发这个觉醒。') :
        `间接前置：完成这个任务后，依次做 ${o.path.slice(1).map(qa).join(' → ')}，才能触发这个觉醒。`}
        ${o.w.key === '战地医护员' && X.tor && X.tor.completed ? ` 另外要把<a class="qlnk" href="#/tor">托尔库建造</a>做到第 5 阶段（现在完成 ${X.tor.completed()} 个阶段）。` : ''}</div></div></li>`).join('')}</ul></div>`;
  };

  // search text for each quest
  Q.forEach(q => {
    const parts = [q.n, q.sum, q.rg, q.grp, ...(q.cond || []).map(plain), ...(q.info || []), ...(q.hero || []),
      ...(q.steps || []).flatMap(s => [s.ty, ...(s.logs || []).map(plain), plain(s.det)]),
      ...(q.items || []).map(([k]) => k.replace(/^.*\//, '')), ...(q.res || []).flatMap(r => (r.rw || []).map(([t]) => t.replace(/^.*\//, '')))];
    (q.info || []).forEach(n => (INFO[n] && INFO[n].pcs || []).forEach(p => parts.push(p.npc || '')));
    q.hay = parts.filter(Boolean).join(' ').toLowerCase();
  });

  /* ---------- items <-> quests ---------- */
  I.questUse = {};
  Q.forEach(q => (q.items || []).forEach(([k, n, kind]) => (I.questUse[k] = I.questUse[k] || []).push({ q, n, kind })));
  X.questUseHtml = k => {
    const l = I.questUse[k]; if (!l) return '';
    const done = X.store.get('qdone', {});
    return `<h2 class="sec">支线任务需要<small>${l.length} 个任务</small></h2><div class="chips">${l.map(u =>
      `<a class="chip" href="#/quests?k=${enc(u.q.k)}" style="padding:3px 12px${done[u.q.k] ? ';opacity:.5' : ''}">${KIND[u.kind]}「${esc(u.q.n)}」<b class="q">×${u.n}</b>${done[u.q.k] ? '<span class="mut small">已完成</span>' : ''}</a>`).join('')}</div>`;
  };
  const inList = q => { const l = X.store.get('list', {}), its = colItems(q); return its.length && its.every(([k]) => l[k] && l[k].src && l[k].src[srcKey(q)]); };
  const patchList = (qs, on) => {
    const l = X.store.get('list', {});
    qs.forEach(q => colItems(q).forEach(([k, n]) => X.listSetUse(l, k, srcKey(q), on ? +n : 0)));
    return l;
  };
  const setList = (qs,on) => X.store.set('list',patchList(qs,on));

  /* ---------- progress ---------- */
  const doneMap = () => X.store.get('qdone', {});
  const curCh = () => X.chapter();
  const avail = q => !q.ch ? 'u' : q.ch <= curCh() ? 'y' : 'n';
  const setDone = (q, on) => {
    const m = doneMap(); if (on) m[q.k] = 1; else delete m[q.k];
    if (on && colItems(q).length) return X.store.commit({qdone:m,list:patchList([q],false)});
    return X.store.set('qdone',m);
  };

  /* ---------- small renderers ---------- */
  const accChip = n => `<a class="chip acc" href="${X.accessories.route(n)}" data-tip="acc:${esc(n)}"><span class="acc-ic s${X.accStars(n)}"></span><span>${esc(X.accName(n))}<b class="st">${'◆'.repeat(X.accStars(n))}</b></span></a>`;
  const when = q => {
    if (q.nod) return '<span class="mut small">暂无资料</span>';
    const a = avail(q);
    const chip = q.ch ? `<span class="qch ${a}" title="${a === 'y' ? '章节已到，仍需检查其他领取条件' : '按你设定的进度还不能接'}">${CHN[q.ch]}起</span>` : '<span class="qch u" title="条件里没有写明章节，详见展开后的「领取条件」">章节不明</span>';
    const c0 = (q.cond || []).map(plain).find(s => !/^(未进行|未完成|本任务)/.test(s)) || '';
    return `${chip}<div class="small mut qwhen">${esc(c0.length > 28 ? c0.slice(0, 27) + '…' : c0)}</div>`;
  };
  const rewardMini = q => {
    const r = (q.res || [])[0]; if (!r) return '';
    const rw = (r.rw || []).map(([t]) => t.replace(/^.*\//, '')).join('、');
    return `<span class="num">EXP ${r.exp || 0}</span> · <span class="num">${r.gold || 0} G</span>${r.aff ? ` · <span title="殖民地亲密度">亲密度 +${r.aff}</span>` : ''}${rw ? `<div class="qrw">${esc(rw)}</div>` : ''}`;
  };
  const itemMini = q => {
    if (chooseParts(q)) return '<span class="tag agnus">按配方选择</span>';
    const c = colItems(q).length, p = (q.items || []).length - c;
    return (c ? `<span class="tag agnus">素材 ${c} 种</span>` : '') + (p ? ` <span class="tag prec" title="任务中获得的贵重品">贵重品 ${p} 种</span>` : '');
  };

  /* ---------- detail ---------- */
  function detail(q) {
    const pts = { quest: [], info: [], event: [], enemy: [] }, pins = [];
    const KINDOF = { npc: 'quest', event: 'event', precious: 'event', enemy: 'enemy' };
    const pin = (m, list, label) => { const id = pins.length; pins.push({ m, list }); return `<button class="qpin" data-pin="${id}" title="在下方地图上显示">${esc(label)}</button>`; };
    const mapSeg = (s, ctx) => {
      const list = (s.p || []).filter(p => I.map[s.m]).map(p => {
        const kind = ctx.kind || KINDOF[p[2]] || 'event';
        const o = { m: s.m, x: p[0], z: p[1], label: ctx.label || s.t, sub: ctx.sub || q.n };
        pts[kind].push(o); return o;
      });
      return list.length ? pin(s.m, list, s.t || '地图') : esc(s.t || '');
    };
    const seg = (s, ctx) => {
      if (typeof s === 'string') return esc(s).replace(/\n/g, '<br>');
      if (s.n != null) return `<b class="num qn">×${s.n}</b>`;
      if (s.m) return mapSeg(s, ctx);
      const l = s.l || '', t = s.t || l.replace(/^.*\//, '');
      let m;
      if (l === '特殊事件/托尔库的建造工作') return `<a class="qlnk" href="#/tor">${esc(t)}</a>`;
      if (l.startsWith('收藏道具/')) return I.item[l] ? X.chip.item(l) : esc(t);
      if (l.startsWith('敌人/')) { const e = X.enemyOf(l); return `<a class="qlnk" href="${X.link.enemy(e || l)}">${esc(t)}</a>`; }
      if ((m = /^任务\/普通任务\/(.+)$/.exec(l))) return `<a class="qlnk" href="#/quests?k=${enc(m[1])}">${esc(t)}</a>${doneMap()[m[1]] ? '<span class="tag ok">已完成</span>' : ''}`;
      if ((m = /^任务\/英雄任务\/(.+)$/.exec(l))) return HEROQ[m[1]] ? `<a class="qlnk" href="${X.link.chara(HEROQ[m[1]])}" title="英雄任务 · ${esc(HEROQ[m[1]])}">${esc(t)}</a>` : esc(t);
      if (l.startsWith('任务/主线剧情/')) return `<span class="tag agnus">${esc(t)}</span>`;
      if (l.startsWith('饰品/')) return accChip(l.slice(3));
      if (l.startsWith('贵重品/')) return `<span class="tag prec" title="贵重品（任务道具）">${esc(t)}</span>`;
      return `<span class="qtxt">${esc(t)}</span>`;
    };
    // label for map points: the text in front of the map link on the same line ("波尔 [亚艾提亚地区]")
    const line = (arr, ctx) => (arr || []).map((s, i) => {
      // hand-in tables are "[item] · 5": show the count like the other step counts
      const pv = arr[i - 1];
      if (typeof s === 'string' && pv && pv.l && /^(收藏道具|贵重品)\//.test(pv.l)) {
        const m = /^\s*(?:·|x|×)\s*(\d+)(.*)$/s.exec(s);
        if (m) return `<b class="num qn">×${m[1]}</b>` + seg(m[2], ctx);
      }
      if (s && s.m && !ctx.label) { const prev = arr.slice(0, i).filter(x => typeof x === 'string').join('').split('\n').pop().replace(/[：:\s]+$/, '').trim(); return seg(s, Object.assign({}, ctx, { label: prev || s.t })); }
      return seg(s, ctx);
    }).join('');

    // unlock conditions, with the info pieces they need
    const condHtml = (q.cond || []).map(c => {
      const pl = plain(c);
      let h = `<li>${line(c, { kind: 'quest', sub: '领取任务：' + q.n })}`;
      const im = /^交流情报\s*(.+?)\s*$/.exec(pl), info = im && INFO[im[1]];
      if (info) {
        h += `<div class="qinfo"><div class="small">在<b>${esc(info.place || '休息地点')}</b>交流，需要 <b>${info.need || 1}</b> 个情报碎片${info.ch ? ` · 最早${CHN[info.ch]}` : ''}</div>
          <ul>${(info.pcs || []).map(p => `<li>${X.sidePlan.check(im[1]+'#'+p.i,'碎片 '+p.i)}${p.npc ? `<b>${esc(p.npc)}</b>` : ''}${p.how ? `<span class="mut small">${esc(p.how.replace(/^听取/, ''))}</span>` : ''}
            ${(p.loc || []).length ? pin(p.loc[0].m, p.loc.filter(o => I.map[o.m]).map(o => { const v = { m: o.m, x: o.x, z: o.z, label: `情报「${im[1]}」碎片 ${p.i}`, sub: o.npc || p.how || '' }; pts.info.push(v); return v; }), '地图') : ''}
            ${p.cond ? `<div class="small mut">出现条件：${p.cond.map(c2 => line(c2, { kind: 'info' })).join('；')}</div>` : ''}</li>`).join('')}</ul></div>`;
      }
      return h + '</li>';
    }).join('');

    const steps = (q.steps || []).map(s => s.h ? `<li class="qh">${esc(s.h)}</li>` :
      `<li><span class="qty tag ${STEP_CLS[s.ty] || ''}" title="${esc(s.d || '')}">${esc(s.ty || '')}</span><div class="qlog">${(s.logs || []).map(l => `<div>${line(l, { kind: s.ty === '讨伐' ? 'enemy' : '', sub: (s.ty || '') + ' · ' + q.n })}</div>`).join('')}
        ${s.det ? `<div class="qdet">${line(s.det, { kind: s.ty === '讨伐' ? 'enemy' : '', sub: (s.ty || '') + ' · ' + q.n })}</div>` : ''}</div></li>`).join('');

    const res = (q.res || []).map((r, i, all) => `<div class="qres">${all.length > 1 ? `<div class="qres-h">结果 ${'AB'[i]}</div>` : ''}
      <div class="row small"><span class="num">EXP <b>${r.exp || 0}</b></span><span class="num">金币 <b>${r.gold || 0}</b></span>${r.sp ? `<span class="num">SP <b>${r.sp}</b></span>` : ''}${r.aff ? `<span>${esc(r.col || '')}亲密度 <b class="num">+${r.aff}</b></span>` : ''}</div>
      ${(r.rw || []).length ? `<div class="chips" style="margin-top:6px">${r.rw.map(([t, n]) => t.startsWith('饰品/') ? accChip(t.slice(3)) : t.startsWith('收藏道具/') && I.item[t] ? X.chip.item(t, null, n) : `<span class="tag prec">${esc(t.replace(/^.*\//, ''))}${n > 1 ? ' ×' + n : ''}</span>`).join('')}</div>` : ''}
      ${r.t ? `<p class="small mut qres-t">${esc(r.t).replace(/\n/g, '')}</p>` : ''}</div>`).join('');

    const its = q.items || [], col = colItems(q);
    const oldList = chooseParts(q) && X.store.get('list', {});
    const itemsHtml = oldList ? (its.some(([k]) => oldList[k]?.src?.[srcKey(q)]) ?
      `<button class="btn sm" data-old-parts="${esc(q.k)}">从清单移除旧版整批素材</button>` : '') : its.length ? `<div class="qsec"><h4>需要的物品${col.length ? `<button class="btn sm gold" data-addq="${esc(q.k)}">${inList(q) ? '从需求清单移除' : '加入需求清单'}</button>` : ''}</h4>
      <div class="qitems">${its.map(([k, n, kind]) => `<div>${I.item[k] ? X.chip.item(k, null, n) : `<span class="tag prec" title="贵重品：做任务时在指定地点或从敌人身上拿到">${esc(k.replace(/^.*\//, ''))} ×${n}</span>`}<span class="mut small">${KIND[kind]}</span></div>`).join('')}</div>
      ${q.res && q.res.length > 1 && its.some(i => i[2] === 2) ? '<div class="small mut" style="margin-top:4px">这个任务有两种结果，两边的料理材料都列出来了，只需要准备你选的那一边。</div>' : ''}</div>` : '';

    const html = `<div class="qd">
      <div class="qd-l">
        ${q.th ? `<img class="qd-th" src="img/qthumb/${enc(q.th)}" alt="">` : ''}
        ${q.sum ? `<p class="qd-sum">${esc(q.sum).replace(/\n/g, '')}</p>` : ''}
        <div class="row small">${q.lv ? `<span class="tag">推荐 Lv ${q.lv}</span>` : ''}<span class="tag">${esc(q.grp || q.rg)}</span>${(q.hero || []).map(h => X.chip.chara(h, 20)).join('')}</div>
        ${X.tor?.questLink(q.k) || ''}${q.k==='七名诺彭'?'<a class="btn sm" href="#/endgame?tab=forge">规划异刃强化与始源碎片 →</a>':''}${q.ch===8?'<a class="btn sm" href="#/endgame?tab=heroes">通关指南 · 后续任务 →</a>':''}${itemsHtml}
        ${res ? `<div class="qsec"><h4>奖励</h4>${res}</div>` : ''}
      </div>
      <div class="qd-r">
        ${wakeBox(q)}
        ${q.nod ? '<div class="mut">攻略站上暂时没有这个任务的详细页面。</div>' : ''}
        ${condHtml ? `<div class="qsec"><h4>领取条件${q.ch ? `<span class="qch ${avail(q)}">${CHN[q.ch]}起</span>` : ''}</h4><ul class="qcond">${condHtml}</ul>
          ${q.miss ? '<div class="qwarn">条件里有「未进行 / 未完成某任务」：先做了那个任务，这个任务可能就接不到了。</div>' : ''}</div>` : ''}
        ${q.k==='诺彭的名册'?X.sidePlan.caravanLink():''}
        ${steps ? `<div class="qsec"><h4>任务流程</h4><ol class="qsteps">${steps}</ol></div>` : ''}
      </div>
      <div class="qd-map"><div id="qmp"></div></div></div>`;
    return { html, pts, pins };
  }

  /* ---------- page ---------- */
  X.page('quests', {
    title: '支线任务',
    render(el, args, q, visit) {
      // the status tab is remembered (xb3:qSt), so coming back from the sidebar keeps 未完成
      let st = q.st || X.store.get('qSt', 'all'), rg = '', av = ['w','y','n','u','i','post'].includes(q.av) ? q.av : '', sort = X.store.get('qSort') || 'site', text = q.q || '', open = q.k && I.quest[q.k] ? q.k : null, panel = null;
      if(visit)({st,rg,av,sort,text,open}=visit);
      X.rememberVisit(()=>({st,rg,av,sort,text,open}));
      X.onLeave(()=>panel?.mv.destroy());
      if (!['all', 'todo', 'done'].includes(st)) st = 'all';
      // a link to one quest (?k=) must show it, even when the remembered tab would hide it; this visit only
      if (open && st !== 'all' && (st === 'done') !== !!doneMap()[open]) st = 'all';
      el.innerHTML = X.ui.hdr('支线任务', '全部 155 个普通任务（支线任务）。打勾记录已完成，点击任务查领取条件、情报碎片和地图。交付素材可加入清单，完成后移除对应需求。', '<a class="btn sh-open" href="#/endgame?tab=side">支线查漏 ↗</a>') +
        `<div class="panel q-prog" id="prog"></div>
        <div class="filters"><div id="fst"></div>
          <select class="inp" id="frg"><option value="">全部地区</option>${REGIONS.map(r => `<option>${esc(r)}</option>`).join('')}</select>
          <select class="inp" id="fav"><option value="">全部领取时机</option><option value="y">已到所需章节</option><option value="n">进度还不够</option><option value="post">通关后任务</option><option value="u">章节不明</option><option value="i">需要交付素材</option><option value="w" ${av === 'w' ? 'selected' : ''}>英雄觉醒的前置</option></select>
          <input class="inp" id="fq" placeholder="任务 / NPC / 地点 / 物品" style="width:200px" value="${esc(text)}"><div id="fso"></div><span class="mut small" id="cnt"></span></div>
        <div class="tbl-wrap"><table class="tbl q-tbl"><thead><tr><th style="width:46px">完成</th><th style="width:84px"></th><th>任务</th><th class="r" style="width:64px">等级</th><th style="width:170px">领取时机</th><th style="width:130px">需要物品</th><th style="width:190px">奖励</th></tr></thead><tbody id="tb"></tbody></table></div>`;

      const drawProg = () => {
        const d = doneMap(), ch = curCh();
        const n = Q.filter(x => d[x.k]).length;
        const can = Q.filter(x => !d[x.k] && avail(x) === 'y').length;
        const need = Q.filter(x => !d[x.k] && !chooseParts(x) && colItems(x).length);
        const allIn = need.length && need.every(inList);
        const pNow = planNow(), wakeLeft = Q.filter(x => !d[x.k] && wakeOpen(x.k, pNow)).length;
        const bar = (a, b) => `<div class="pbar"><i style="width:${b ? (a / b * 100).toFixed(1) : 0}%"></i></div>`;
        el.querySelector('#prog').innerHTML = `<div class="qp-main"><div class="mut small">已完成</div><div><b class="num big">${n}</b><span class="num mut"> / ${Q.length}</span></div>${bar(n, Q.length)}
            <div class="small" style="margin-top:8px">你的进度是 <a href="#/builds/${esc(X.stage())}">${esc(CHN[ch])}</a>，有 <b class="num">${can}</b> 个未完成任务已到所需章节，具体条件见任务详情。</div>
            ${wakeLeft ? `<div class="small qp-wake">还没觉醒的英雄需要的前置支线：<b class="num">${wakeLeft}</b> 个未完成 <button class="btn sm" id="wakeOnly">${av === 'w' ? '显示全部任务' : '只看这些'}</button></div>` : ''}</div>
          <div class="qp-rg">${REGIONS.map(r => { const all = Q.filter(x => x.rg === r), k = all.filter(x => d[x.k]).length; return `<div class="qp-r" data-rg="${esc(r)}" title="只看${esc(r)}"><div class="row" style="justify-content:space-between"><span>${esc(r)}</span><span class="num mut">${k}/${all.length}</span></div>${bar(k, all.length)}</div>`; }).join('')}</div>
          <div class="qp-need"><div class="small">未完成的任务里有 <b class="num">${need.length}</b> 个可批量添加素材。托尔库材料请按配方另选。</div>${need.length ? `<button class="btn sm gold" id="needAll">${allIn ? '从需求清单移除这些素材' : '全部加入需求清单'}</button>` : ''}</div>`;
      };

      const tb = el.querySelector('#tb');
      const list = () => {
        const d = doneMap(), t = text.trim().toLowerCase();
        let l = Q.filter(x => (st === 'all' || (st === 'done' ? d[x.k] : !d[x.k])) && (!rg || x.rg === rg) &&
          (!av || (av === 'i' ? colItems(x).length : av === 'w' ? wakeOf(x.k) : av === 'post' ? x.ch===8 : avail(x) === av)) && (!t || x.hay.includes(t)));
        if (sort === 'lv') l = l.slice().sort((a, b) => (a.lv || 999) - (b.lv || 999) || a.i - b.i);
        else if (sort === 'ch') l = l.slice().sort((a, b) => (a.ch || 99) - (b.ch || 99) || (a.lv || 999) - (b.lv || 999));
        return l;
      };
      let ps = null;   // plan state for this draw (awakening done or not)
      const row = x => {
        const d = doneMap()[x.k], on = open === x.k;
        return `<tr class="qrow${d ? ' done' : ''}${on ? ' on' : ''}" data-k="${esc(x.k)}">
          <td><input type="checkbox" class="ck" data-ck="${esc(x.k)}" ${d ? 'checked' : ''}></td>
          <td>${x.th ? `<img class="qth" src="img/qthumb/${enc(x.th)}" alt="" loading="lazy">` : ''}</td>
          <td><b class="qn-t">${esc(x.n)}</b>${x.rg === '主线必做任务' ? ' <span class="tag agnus">主线必做</span>' : ''}${x.miss ? ' <span class="tag warn" title="条件里有「未进行/未完成某任务」，先做了另一个任务可能就接不到">注意顺序</span>' : ''}${wakeTag(x, ps)}
            <div class="small mut qsum">${esc((x.sum || '').replace(/\n/g, ''))}</div></td>
          <td class="r num">${x.lv ? 'Lv ' + x.lv : ''}</td>
          <td>${when(x)}</td>
          <td>${itemMini(x)}</td>
          <td class="small">${rewardMini(x)}</td></tr>${on ? `<tr class="xrow"><td colspan="7" id="qx"></td></tr>` : ''}`;
      };
      const draw = () => {
        if (panel) { panel.mv.destroy(); panel = null; }
        ps = planNow();
        const l = list(), d = doneMap();
        el.querySelector('#cnt').textContent = l.length + ' 个';
        let h = '';
        if (sort === 'site') {
          let g = null;
          l.forEach(x => {
            const key = x.rg + '|' + (x.grp || '');
            if (key !== g) { g = key; const all = Q.filter(y => y.rg === x.rg && (y.grp || '') === (x.grp || '')); h += `<tr class="qgrp"><td colspan="7"><b>${esc(x.rg)}</b>${x.grp ? `<span class="mut"> · ${esc(x.grp)}</span>` : ''}<span class="num mut" style="float:right">${all.filter(y => d[y.k]).length} / ${all.length}</span></td></tr>`; }
            h += row(x);
          });
        } else h = l.map(row).join('');
        tb.innerHTML = h || `<tr><td colspan="7" class="empty">没有符合条件的任务</td></tr>`;
        const x = open && I.quest[open], host = el.querySelector('#qx');
        if (x && host) {
          const dt = detail(x);
          host.innerHTML = dt.html;
          const layers = [{ key: 'q', label: '领取 / 触发地点', kind: 'quest', pts: dt.pts.quest }, { key: 'i', label: '情报碎片', kind: 'info', pts: dt.pts.info },
            { key: 'e', label: '任务地点', kind: 'event', pts: dt.pts.event }, { key: 'n', label: '讨伐目标', kind: 'enemy', pts: dt.pts.enemy }];
          const mh = host.querySelector('#qmp');
          if (layers.some(l => l.pts.length)) panel = X.mapPanel(mh, layers, { h: 420,temporary:true }); else mh.parentNode.remove();
          host.addEventListener('click', e => {
            const b = e.target.closest('[data-pin]'); if (!b || !panel) return;
            const p = dt.pins[+b.dataset.pin]; if (!p || !p.list.length) return;
            panel.show(p.m, p.list); mh.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          });
        }
      };
      const sync = () => history.replaceState(history.state, '', '#/quests' + (open ? '?k=' + enc(open) : text ? '?q=' + enc(text) : ''));

      el.querySelector('#fst').outerHTML = X.ui.tabs([{ k: 'all', label: '全部' }, { k: 'todo', label: '未完成' }, { k: 'done', label: '已完成' }], st, k => { st = k; X.store.set('qSt', k); draw(); });
      el.querySelector('#fso').outerHTML = X.ui.tabs([{ k: 'site', label: '按地区' }, { k: 'lv', label: '按等级' }, { k: 'ch', label: '按章节' }], sort, k => { sort = k; X.store.set('qSort', k); draw(); });
      el.querySelector('#frg').value=rg;
      el.querySelector('#frg').onchange = e => { rg = e.target.value; draw(); };
      el.querySelector('#fav').value = av;
      el.querySelector('#fav').onchange = e => { av = e.target.value; drawProg(); draw(); };
      el.querySelector('#fq').oninput = e => { text = e.target.value; draw(); };
      el.querySelector('#prog').addEventListener('click', e => {
        const r = e.target.closest('[data-rg]'); if (r) { rg = rg === r.dataset.rg ? '' : r.dataset.rg; el.querySelector('#frg').value = rg; draw(); return; }
        if (e.target.closest('#wakeOnly')) { av = av === 'w' ? '' : 'w'; el.querySelector('#fav').value = av; drawProg(); draw(); return; }
        if (e.target.closest('#needAll')) {
          const need = Q.filter(x => !doneMap()[x.k] && !chooseParts(x) && colItems(x).length);
          setList(need, !need.every(inList)); drawProg(); draw();
        }
      });
      tb.addEventListener('change', e => {
        const pc=e.target.closest('[data-note]');
        if(pc){X.sidePlan.toggle(pc,tb);return;}
        const c = e.target.closest('[data-ck]'); if (!c) return;
        const x = I.quest[c.dataset.ck]; if (!x) return;
        if(!setDone(x,c.checked)){c.checked=!c.checked;return;} drawProg();
        const top = c.getBoundingClientRect().top;
        draw();
        const next = Array.from(tb.querySelectorAll('[data-ck]')).find(b => b.dataset.ck === x.k);
        if (next) { document.getElementById('main').scrollTop += next.getBoundingClientRect().top - top; next.focus({ preventScroll: true }); }
      });
      tb.addEventListener('click', e => {
        const old = e.target.closest('[data-old-parts]');
        if (old) { setList([I.quest[old.dataset.oldParts]], false); old.remove(); drawProg(); return; }
        const b = e.target.closest('[data-addq]');
        if (b) { const x = I.quest[b.dataset.addq]; setList([x], !inList(x)); b.textContent = inList(x) ? '从需求清单移除' : '加入需求清单'; drawProg(); return; }
        if (e.target.closest('a, input, button, label, .xrow')) return;
        const tr = e.target.closest('tr.qrow'); if (!tr) return;
        open = open === tr.dataset.k ? null : tr.dataset.k; draw(); sync();
        if (open) el.querySelector('tr.qrow.on').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      drawProg(); draw();
      if (open) requestAnimationFrame(() => { const r = el.querySelector('tr.qrow.on'); if (r) r.scrollIntoView({ block: 'start' }); });
    }
  });
})();

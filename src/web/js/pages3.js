/* XB3 Guide — soul hack checklist */
(function () {
  'use strict';
  const X = window.XB3, I = X.idx, esc = X.esc, enc = encodeURIComponent;
  const S = X.soulhack || [];
  S.forEach(s => {
    s.k = s.t + s.id;                       // checklist key (arts and skills have separate id ranges)
    s.init = !s.e;                          // learned from the start, no monster
    s.uq = !!(s.e && I.unique[s.e]);
    s.rg = (s.loc[0] || {}).rg || '';
    s.enemy = s.e ? X.enemyOf(s.e) : null;
  });
  I.soulByEnemy = {}; S.forEach(s => { if (s.e) (I.soulByEnemy[s.e] = I.soulByEnemy[s.e] || []).push(s); });
  I.soulKey = {}; S.forEach(s => { I.soulKey[s.k] = s; });

  // Marking a soul hack also marks its monster as defeated on the unique page.
  // uq value 2 means "set automatically", so unticking the soul hack clears only marks it made itself.
  X.soulMark = (s,on) => {
    if(!s || s.init)return false;
    const m=X.store.get('soul',{});
    if(on)m[s.k]=1;else delete m[s.k];
    const u=I.unique[s.e];
    if(!u)return X.store.set('soul',m);
    const uq=X.store.get('uq',{});
    const full=u.members.every(e=>I.soulByEnemy[e.h]?.every(h=>m[h.k]));
    if(on && full && !uq[u.href])uq[u.href]=2;
    if(!on && uq[u.href]===2)delete uq[u.href];
    if(!on && s.e!==u.href && uq[s.e]===2)delete uq[s.e];
    return X.store.commit({soul:m,uq});
  };
  X.soulTags = href => (I.soulByEnemy[href] || []).map(s => `<a class="tag soul" href="#/soul?q=${enc(s.n)}" title="灵魂骇入：${s.t === 'a' ? '战技' : '技能'}「${esc(s.n)}」">灵魂骇入 · ${esc(s.n)}</a>`).join('');

  const tx = v => esc(String(v || '').replace(/\n{2,}/g, '\n').trim());
  const fxText = s => s.t === 's'
    ? `<div class="fx0">${tx(s.e0)}</div>${s.e1 && s.e1 !== s.e0 ? `<div class="fx1"><span class="up">强化后</span>${tx(s.e1)}</div>` : ''}`
    : `<div class="small mut">${esc([s.kind, s.rng].filter(Boolean).join(' · '))}${s.fx ? ' · ' + (X.fxLinks ? X.fxLinks(s.fx, s.n) : esc(s.fx)) : ''}</div>
       ${s.a0 ? `<div class="fx0">${tx(s.a0[2])}<span class="num mut"> · 倍率 ${esc(s.a0[0])} · ${esc(s.a0[1])}</span></div>` : ''}
       ${s.a1 ? `<div class="fx1"><span class="up">强化后</span>${tx(s.a1[2])}<span class="num mut"> · 倍率 ${esc(s.a1[0])} · ${esc(s.a1[1])}</span></div>` : ''}`;
  const icon = s => s.t === 's' ? X.ico.skill(s.ic, 32) : X.ico.art({ icon: s.ic, type: s.kind }, 34);

  X.page('soul', {
    title: '灵魂骇入',
    render(el, args, q, visit) {
      const regions = X.REGION_ORDER.filter(r => S.some(s => s.rg === r)).concat([...new Set(S.map(s => s.rg).filter(r => r && !X.REGION_ORDER.includes(r)))]);
      // type / status / region filters are remembered (xb3:soulFilter), so coming back from the sidebar keeps them.
      // Links to one entry (?q=名称, from enemy, buff and planner pages) start from 全部 so the entry is never hidden;
      // that visit leaves the saved filters alone.
      const kit = new Set((q.kit||'').split(',').filter(k=>Object.hasOwn(I.soulKey,k)));
      const saved = kit.size || q.q || q.t || q.st || q.rg ? {} : X.store.get('soulFilter', {}) || {};
      let type = q.t || saved.t || 'all', st = q.st || saved.st || 'all', rg = q.rg || saved.rg || '', text = q.q || '', sort = X.store.get('soulSort') || 'lv', open = q.q && q.map==='1' ? S.find(s=>s.e&&s.n===q.q)?.k : null;
      if(visit)({type,st,rg,text,sort,open}=visit);
      X.rememberVisit(()=>({type,st,rg,text,sort,open}));
      if (!['all', 's', 'a'].includes(type)) type = 'all';
      if (!['all', 'todo', 'done', 'polish', 'up'].includes(st)) st = 'all';
      if (rg && !regions.includes(rg)) rg = '';
      const saveF = (k, v) => !kit.size && X.store.set('soulFilter', Object.assign({}, X.store.get('soulFilter', {}) || {}, { [k]: v }));
      el.innerHTML = X.ui.hdr('灵魂骇入', '灵魂骇客（特莱登的职阶）打倒珍稀种怪物时可以习得战技或技能，下面是全部可习得的战技、技能和对应的怪物。同一场的招式全部习得后，同步记录讨伐。点行看怪物和墓碑。按游戏进度在右侧另勾「已强化」，可搜索强化条件。', '<a class="btn sh-open" href="#/soulkit">灵魂骇客配装 ↗</a>') +
        `<div class="panel soul-prog" id="prog"></div>
        ${kit.size?'<div class="soul-pick">仅看这套配装的 '+kit.size+' 项 <a href="#/soul?st=all">清除配装筛选 ×</a></div>':''}
        <div class="filters"><div id="ft"></div><div id="fs"></div>
          <select class="inp" id="frg"><option value="">全部地区</option>${regions.map(r => `<option ${r === rg ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select>
          <input class="inp" id="fq" placeholder="名称 / 效果 / 怪物 / 强化条件" style="width:226px" value="${esc(text)}"><div id="fo"></div><span class="mut small" id="cnt"></span><button class="btn sm" id="soul-refresh" hidden>刷新筛选</button></div>
        <div class="tbl-wrap"><table class="tbl soul-tbl"><thead><tr><th style="width:52px">习得</th><th style="width:44px"></th><th>战技 / 技能</th><th>效果</th><th>打倒的怪物</th><th>强化条件</th></tr></thead><tbody id="tb"></tbody></table></div>`;

      const drawProg = () => {
        const m = X.store.get('soul', {});
        const up = X.store.get('soulUp',{}), has = s => s.init || m[s.k];
        const raised = S.filter(s=>has(s)&&up[s.k]).length;
        const part = t => { const all = S.filter(s => s.t === t), n = all.filter(has).length; return { n, all: all.length }; };
        const a = part('a'), sk = part('s'), tot = a.n + sk.n, all = a.all + sk.all;
        const bar = (n, d, c) => `<div class="pbar"><i style="width:${(n / d * 100).toFixed(1)}%;background:${c}"></i></div>`;
        el.querySelector('#prog').innerHTML = `<div class="sp-main"><div class="mut small">已习得</div><div><b class="num big">${tot}</b><span class="num mut"> / ${all}</span></div>${bar(tot, all, 'linear-gradient(90deg,var(--keves),var(--heal))')}</div>
          <div class="sp-sub"><div class="row" style="justify-content:space-between"><span>技能</span><span class="num">${sk.n} / ${sk.all}</span></div>${bar(sk.n, sk.all, 'var(--heal)')}
          <div class="row" style="justify-content:space-between;margin-top:8px"><span>战技</span><span class="num">${a.n} / ${a.all}</span></div>${bar(a.n, a.all, 'var(--keves)')}</div>
          <div class="sp-note"><div class="row" style="justify-content:space-between"><span>已强化</span><span class="num" id="soul-raised">${raised} / ${all}</span></div>${bar(raised,all,'var(--agnus)')}
          <div class="small mut">已习得中还有 ${tot-raised} 项待核对。3 个初始战技也可强化。习得越多，职阶技能越强。</div></div>`;
      };

      const tb = el.querySelector('#tb');
      let panel;
      X.onLeave(()=>panel?.mv.destroy());
      const raiseCell = (s,done,raised) => `<div>${esc(s.up||'')}</div><label class="soul-up ${done?'':'off'}" title="按游戏内进度勾选，取消习得后暂时保留强化记录">
          <input type="checkbox" data-up="${s.k}" aria-label="${esc(s.n)}已强化" ${done&&raised?'checked':''} ${done?'':'disabled'}>${done?'已强化':'先习得'}</label>`;
      const draw = () => {
        if(panel){panel.mv.destroy();panel=null;}
        const m = X.store.get('soul', {}), uq = X.store.get('uq', {});
        const t = text.trim().toLowerCase(), up=X.store.get('soulUp',{});
        const match=s=>{
          const known=!!(s.init||m[s.k]);
          if(st==='todo')return !known;
          if(st==='done')return known;
          if(st==='polish')return known&&!up[s.k];
          if(st==='up')return known&&!!up[s.k];
          return true;
        };
        let l = S.filter(s => (type === 'all' || s.t === type) && (!rg || s.rg === rg) &&
          (!kit.size || kit.has(s.k)) && match(s) &&
          (!t || [s.n, s.en, s.e0, s.e1, s.fx, s.up, s.a0 && s.a0[2], s.a1 && s.a1[2]].some(v => v && String(v).toLowerCase().includes(t))));
        const rgIdx = r => { const i = regions.indexOf(r); return i < 0 ? 99 : i; };
        l = l.slice().sort(sort === 'rg' ? (a, b) => rgIdx(a.rg) - rgIdx(b.rg) || a.lv - b.lv : sort === 'name' ? (a, b) => a.n.localeCompare(b.n, 'zh') : (a, b) => a.lv - b.lv || a.t.localeCompare(b.t));
        el.querySelector('#cnt').textContent = l.length + ' 条';
        el.querySelector('#soul-refresh').hidden=true;
        tb.innerHTML = l.map(s => {
          const done = s.init || m[s.k], p = s.loc[0];
          const mon = s.init ? '<span class="tag">初始习得</span>' :
            `<a href="${X.link.enemy(s.enemy || s.e)}"><b>${esc(s.en)}</b></a>${s.uq ? '' : ' <span class="tag" title="不在珍稀种列表中的特殊敌人">特殊敌人</span>'}${uq[I.unique[s.e]?.href] ? ' <span class="tag ok" title="已在珍稀种页标记为已击败">已击败</span>' : ''}
             <div class="small mut"><span class="num" style="color:var(--agnus)">Lv ${s.lv}</span> · ${esc(s.rg)}${p ? ` · <span class="pos-y">地图</span>` : ''}</div>`;
          return `<tr class="srow${done ? ' done' : ''}${open === s.k ? ' on' : ''}" data-k="${s.k}">
            <td><input type="checkbox" class="ck" data-ck="${s.k}" aria-label="${esc(s.n)}已习得" ${done ? 'checked' : ''} ${s.init ? 'disabled' : ''}></td>
            <td>${icon(s)}</td>
            <td><b>${esc(s.n)}</b><div><span class="tag ${s.t === 'a' ? 'keves' : 'heal'}">${s.t === 'a' ? '战技' : '技能'}</span></div></td>
            <td class="wrap small fx">${fxText(s)}</td>
            <td>${mon}</td>
            <td class="wrap small mut soul-req">${raiseCell(s,done,up[s.k])}</td></tr>${open === s.k ? `<tr class="xrow"><td colspan="6"><div class="xmap"><div id="smp"></div></div></td></tr>` : ''}`;
        }).join('') || `<tr><td colspan="6" class="empty">没有符合条件的条目</td></tr>`;
        if (open) {
          const s = I.soulKey[open], host = el.querySelector('#smp');
          if (s && host) {
            const pts = s.loc.filter(p => p.x != null).map(p => ({ m: p.m, x: p.x, z: p.z, label: s.en, sub: `Lv ${s.lv} · 灵魂骇入「${s.n}」`, href: X.link.enemy(s.enemy || s.e) }));
            const graves = s.loc.filter(p => p.g).map(p => ({ m: p.m, x: p.g[0], z: p.g[1], label: s.en + ' 的墓碑', sub: '打倒后出现，可以在这里再次挑战' }));
            panel=X.mapPanel(host, [{ key: 'u', label: s.en, kind: s.uq ? 'unique' : 'enemy', pts }, { key: 'g', label: '墓碑（再次挑战）', kind: 'grave', pts: graves }], { h: 380,temporary:true });
          }
        }
      };

      el.querySelector('#ft').outerHTML = X.ui.tabs([{ k: 'all', label: '全部', n: S.length }, { k: 's', label: '技能', n: S.filter(s => s.t === 's').length }, { k: 'a', label: '战技', n: S.filter(s => s.t === 'a').length }], type, k => { type = k; saveF('t', k); draw(); });
      el.querySelector('#fs').outerHTML = X.ui.tabs([{ k: 'all', label: '全部状态' }, { k: 'todo', label: '未习得' }, { k: 'done', label: '已习得' }, { k: 'polish', label: '待强化' }, { k: 'up', label: '已强化' }], st, k => { st = k; saveF('st', k); draw(); });
      el.querySelector('#fo').outerHTML = X.ui.tabs([{ k: 'lv', label: '按等级' }, { k: 'rg', label: '按地区' }, { k: 'name', label: '按名称' }], sort, k => { sort = k; X.store.set('soulSort', k); draw(); });
      el.querySelector('#frg').onchange = e => { rg = e.target.value; saveF('rg', rg); draw(); };
      el.querySelector('#fq').oninput = e => { text = e.target.value; draw(); };
      const refresh=el.querySelector('#soul-refresh');
      refresh.onclick=draw;
      const changed=()=>{
        drawProg();
        if(st==='all')return;
        // Keep the edited row under the pointer so its change can be reversed.
        refresh.hidden=false;
        el.querySelector('#cnt').textContent='保留刚编辑的行';
      };
      tb.addEventListener('change', e => {
        const box=e.target.closest('[data-up]');
        if(box){
          const a=I.soulKey[box.dataset.up];
          if(!a||!(a.init||X.store.get('soul',{})[a.k])){box.checked=false;return;}
          const up=X.store.get('soulUp',{});
          if(box.checked)up[a.k]=1;else delete up[a.k];
          if(!X.store.set('soulUp',up)){box.checked=!box.checked;return;}
          changed();
          return;
        }
        const c = e.target.closest('[data-ck]'); if (!c) return;
        const s = I.soulKey[c.dataset.ck]; if (!s) return;
        if(!X.soulMark(s,c.checked)){c.checked=!c.checked;return;} changed();
        // keep the row in place while its state filter would hide it; redraw only the row's look
        const tr = c.closest('tr'); tr.classList.toggle('done', c.checked);
        tr.querySelector('.soul-req').innerHTML=raiseCell(s,c.checked,X.store.get('soulUp',{})[s.k]);
        const u = I.unique[s.e], uq=X.store.get('uq',{});
        for (const a of X.hunts.hacks(u)) {
          const row=tb.querySelector('[data-k="'+a.k+'"]'); if(!row)continue;
          const tag=row.querySelector('.tag.ok');
          if (uq[u.href] && !tag) row.children[4].querySelector('a').insertAdjacentHTML('afterend', ' <span class="tag ok">已击败</span>');
          if (!uq[u.href] && tag) tag.remove();
        }
      });
      tb.addEventListener('click', e => {
        if (e.target.closest('a, input, label')) return;
        const tr = e.target.closest('tr.srow'); if (!tr) return;
        const s = I.soulKey[tr.dataset.k]; if (!s || s.init) return;
        open = open === s.k ? null : s.k; draw();
        if (open) el.querySelector('#smp').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
      drawProg(); draw();
    }
  });
})();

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
  X.soulMark = (s, on) => {
    const m = X.store.get('soul', {}); if (on) m[s.k] = 1; else delete m[s.k]; X.store.set('soul', m);
    if (!s.e) return;
    const uq = X.store.get('uq', {});
    if (on) { if (!uq[s.e]) uq[s.e] = 2; } else if (uq[s.e] === 2) delete uq[s.e];
    X.store.set('uq', uq);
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
    render(el, args, q) {
      const regions = X.REGION_ORDER.filter(r => S.some(s => s.rg === r)).concat([...new Set(S.map(s => s.rg).filter(r => r && !X.REGION_ORDER.includes(r)))]);
      // type / status / region filters are remembered (xb3:soulFilter), so coming back from the sidebar keeps them.
      // Links to one entry (?q=名称, from enemy, buff and planner pages) start from 全部 so the entry is never hidden;
      // that visit leaves the saved filters alone.
      const saved = q.q || q.t || q.st || q.rg ? {} : X.store.get('soulFilter', {}) || {};
      let type = q.t || saved.t || 'all', st = q.st || saved.st || 'all', rg = q.rg || saved.rg || '', text = q.q || '', sort = X.store.get('soulSort') || 'lv', open = null;
      if (!['all', 's', 'a'].includes(type)) type = 'all';
      if (!['all', 'todo', 'done'].includes(st)) st = 'all';
      if (rg && !regions.includes(rg)) rg = '';
      const saveF = (k, v) => X.store.set('soulFilter', Object.assign({}, X.store.get('soulFilter', {}) || {}, { [k]: v }));
      el.innerHTML = X.ui.hdr('灵魂骇入', '灵魂骇客（特莱登的职阶）打倒珍稀种怪物时可以习得战技或技能，下面是全部可习得的战技、技能和对应的怪物。满足强化条件后会升级为「强化后」的效果。打勾记录已习得，对应的珍稀种会同时在「珍稀种」页标记为已击败。点击一行显示怪物在地图上的位置。', '<a class="btn sh-open" href="#/soulkit">灵魂骇客配装 ↗</a>') +
        `<div class="panel soul-prog" id="prog"></div>
        <div class="filters"><div id="ft"></div><div id="fs"></div>
          <select class="inp" id="frg"><option value="">全部地区</option>${regions.map(r => `<option ${r === rg ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select>
          <input class="inp" id="fq" placeholder="名称 / 效果 / 怪物" style="width:190px" value="${esc(text)}"><div id="fo"></div><span class="mut small" id="cnt"></span></div>
        <div class="tbl-wrap"><table class="tbl soul-tbl"><thead><tr><th style="width:52px">习得</th><th style="width:44px"></th><th>战技 / 技能</th><th>效果</th><th>打倒的怪物</th><th>强化条件</th></tr></thead><tbody id="tb"></tbody></table></div>`;

      const drawProg = () => {
        const m = X.store.get('soul', {});
        const has = s => s.init || m[s.k];
        const part = t => { const all = S.filter(s => s.t === t), n = all.filter(has).length; return { n, all: all.length }; };
        const a = part('a'), sk = part('s'), tot = a.n + sk.n, all = a.all + sk.all;
        const bar = (n, d, c) => `<div class="pbar"><i style="width:${(n / d * 100).toFixed(1)}%;background:${c}"></i></div>`;
        el.querySelector('#prog').innerHTML = `<div class="sp-main"><div class="mut small">已习得</div><div><b class="num big">${tot}</b><span class="num mut"> / ${all}</span></div>${bar(tot, all, 'linear-gradient(90deg,var(--keves),var(--heal))')}</div>
          <div class="sp-sub"><div class="row" style="justify-content:space-between"><span>技能</span><span class="num">${sk.n} / ${sk.all}</span></div>${bar(sk.n, sk.all, 'var(--heal)')}
          <div class="row" style="justify-content:space-between;margin-top:8px"><span>战技</span><span class="num">${a.n} / ${a.all}</span></div>${bar(a.n, a.all, 'var(--keves)')}</div>
          <div class="sp-note small mut">灵魂骇客的职阶技能会随已习得的灵魂骇客战技和技能数量变强（造成伤害、HP 回复量提升，受到伤害降低）。3 个战技是一开始就会的，已自动算作习得。</div>`;
      };

      const tb = el.querySelector('#tb');
      const draw = () => {
        const m = X.store.get('soul', {}), uq = X.store.get('uq', {});
        const t = text.trim();
        let l = S.filter(s => (type === 'all' || s.t === type) && (!rg || s.rg === rg) &&
          (st === 'all' || (st === 'todo' ? !(s.init || m[s.k]) : (s.init || m[s.k]))) &&
          (!t || [s.n, s.en, s.e0, s.e1, s.fx, s.a0 && s.a0[2], s.a1 && s.a1[2]].some(v => v && v.includes(t))));
        const rgIdx = r => { const i = regions.indexOf(r); return i < 0 ? 99 : i; };
        l = l.slice().sort(sort === 'rg' ? (a, b) => rgIdx(a.rg) - rgIdx(b.rg) || a.lv - b.lv : sort === 'name' ? (a, b) => a.n.localeCompare(b.n, 'zh') : (a, b) => a.lv - b.lv || a.t.localeCompare(b.t));
        el.querySelector('#cnt').textContent = l.length + ' 条';
        tb.innerHTML = l.map(s => {
          const done = s.init || m[s.k], p = s.loc[0];
          const mon = s.init ? '<span class="tag">初始习得</span>' :
            `<a href="${X.link.enemy(s.enemy || s.e)}"><b>${esc(s.en)}</b></a>${s.uq ? '' : ' <span class="tag" title="不在珍稀种列表中的特殊敌人">特殊敌人</span>'}${uq[s.e] ? ' <span class="tag ok" title="已在珍稀种页标记为已击败">已击败</span>' : ''}
             <div class="small mut"><span class="num" style="color:var(--agnus)">Lv ${s.lv}</span> · ${esc(s.rg)}${p ? ` · <span class="pos-y">地图</span>` : ''}</div>`;
          return `<tr class="srow${done ? ' done' : ''}${open === s.k ? ' on' : ''}" data-k="${s.k}">
            <td><input type="checkbox" class="ck" data-ck="${s.k}" ${done ? 'checked' : ''} ${s.init ? 'disabled' : ''}></td>
            <td>${icon(s)}</td>
            <td><b>${esc(s.n)}</b><div><span class="tag ${s.t === 'a' ? 'keves' : 'heal'}">${s.t === 'a' ? '战技' : '技能'}</span></div></td>
            <td class="wrap small fx">${fxText(s)}</td>
            <td>${mon}</td>
            <td class="wrap small mut">${esc(s.up || '')}</td></tr>${open === s.k ? `<tr class="xrow"><td colspan="6"><div class="xmap"><div id="smp"></div></div></td></tr>` : ''}`;
        }).join('') || `<tr><td colspan="6" class="empty">没有符合条件的条目</td></tr>`;
        if (open) {
          const s = I.soulKey[open], host = el.querySelector('#smp');
          if (s && host) {
            const pts = s.loc.filter(p => p.x != null).map(p => ({ m: p.m, x: p.x, z: p.z, label: s.en, sub: `Lv ${s.lv} · 灵魂骇入「${s.n}」`, href: X.link.enemy(s.enemy || s.e) }));
            const graves = s.loc.filter(p => p.g).map(p => ({ m: p.m, x: p.g[0], z: p.g[1], label: s.en + ' 的墓碑', sub: '打倒后出现，可以在这里再次挑战' }));
            X.mapPanel(host, [{ key: 'u', label: s.en, kind: s.uq ? 'unique' : 'enemy', pts }, { key: 'g', label: '墓碑（再次挑战）', kind: 'grave', pts: graves }], { h: 380 });
          }
        }
      };

      el.querySelector('#ft').outerHTML = X.ui.tabs([{ k: 'all', label: '全部', n: S.length }, { k: 's', label: '技能', n: S.filter(s => s.t === 's').length }, { k: 'a', label: '战技', n: S.filter(s => s.t === 'a').length }], type, k => { type = k; saveF('t', k); draw(); });
      el.querySelector('#fs').outerHTML = X.ui.tabs([{ k: 'all', label: '全部状态' }, { k: 'todo', label: '未习得' }, { k: 'done', label: '已习得' }], st, k => { st = k; saveF('st', k); draw(); });
      el.querySelector('#fo').outerHTML = X.ui.tabs([{ k: 'lv', label: '按等级' }, { k: 'rg', label: '按地区' }, { k: 'name', label: '按名称' }], sort, k => { sort = k; X.store.set('soulSort', k); draw(); });
      el.querySelector('#frg').onchange = e => { rg = e.target.value; saveF('rg', rg); draw(); };
      el.querySelector('#fq').oninput = e => { text = e.target.value; draw(); };
      tb.addEventListener('change', e => {
        const c = e.target.closest('[data-ck]'); if (!c) return;
        const s = I.soulKey[c.dataset.ck]; if (!s) return;
        X.soulMark(s, c.checked); drawProg();
        // keep the row in place while its state filter would hide it; redraw only the row's look
        const tr = c.closest('tr'); tr.classList.toggle('done', c.checked);
        const uqTag = tr.querySelector('.tag.ok'), uq = X.store.get('uq', {});
        if (s.e && uq[s.e] && !uqTag) tr.children[4].querySelector('a').insertAdjacentHTML('afterend', ' <span class="tag ok" title="已在珍稀种页标记为已击败">已击败</span>');
        if (s.e && !uq[s.e] && uqTag) uqTag.remove();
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

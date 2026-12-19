/* XB3 Guide — boot */
(function () {
  'use strict';
  const X = window.XB3, esc = X.esc;
  X.updateStageBadge = () => {
    if (X.fr) { document.getElementById('stageBadge').hidden = true; return; }
    const st = X.builds.stages.find(s => s.id === X.stage()) || X.builds.stages[0];
    const b = document.getElementById('stageBadge');
    b.innerHTML = `<small>我的进度 · 点击查看配置</small><b>${X.store.get('finished', false) ? '本篇已通关' : esc(st.name)}</b>`;
    b.href = '#/builds/' + st.id;
  };
  X.updateStageBadge();

  // crumb
  const crumb = document.getElementById('crumb');
  const NAMES = { home: '首页', awakening: '英雄觉醒', tor: '托尔库的建造工作', builds: '阶段职阶配置', lucky: '幸运七', challenge: '挑战之地', accessories: '饰品收集', classes: '职阶', class: '职阶', arts: '战技与技能', chara: '角色与英雄', items: '素材图鉴', item: '素材图鉴', collect: '收集手册', list: '需求清单', map: '互动地图', field: '当前地图', enemies: '怪物', enemy: '怪物', unique: '珍稀种', soul: '灵魂骇入', soulkit: '灵魂骇客配装', quests: '支线任务', grind: '练级地区推荐', buffs: '增益与减益', gems: '宝石制作', cooking: '料理', masterwork: '饰品锻造', search: '搜索' };
  const PARENT = { class: '#/classes', item: '#/items', enemy: '#/enemies' };
  window.addEventListener('hashchange', setCrumb);
  function setCrumb() {
    const r = X.parseHash();
    const base = NAMES[r.name] || '首页';
    const parent = PARENT[r.name] || (r.args[0] && r.name === 'chara' ? '#/chara' : null);
    let last = r.name==='field' ? '' : r.args[0] || '';
    if (r.name === 'item') last = last.replace(/^.*\//, '');
    if (r.name === 'enemy') { const e = /^\d+$/.test(last) ? X.idx.enemyId[+last] : X.idx.enemyHref[last]; last = e ? e.n : last; }
    if (r.name === 'builds' || r.name === 'map') { const st = r.name === 'builds' ? X.builds.stages.find(s => s.id === last) : X.idx.map[last]; last = st ? st.name : ''; }
    crumb.innerHTML = `<a href="#/" style="color:var(--mut)">${X.fr ? '崭新的未来' : '艾欧尼翁'}</a> / ${parent ? `<a href="${parent}" style="color:var(--mut)">${base}</a>` : `<span style="color:var(--tx)">${base}</span>`}${last ? ` / <span style="color:var(--tx)">${esc(last)}</span>` : ''}`;
  }

  // global search with suggestions
  const q = document.getElementById('q'), sug = document.getElementById('sug');
  let act = -1, cur = [];
  const close = () => { sug.classList.remove('on'); act = -1; };
  q.addEventListener('input', () => {
    const t = q.value.trim();
    if (!t) return close();
    cur = X.search(t, 12);
    sug.innerHTML = cur.map((r, i) => `<a href="${r.h}" data-i="${i}" ${r.tip ? `data-tip="${esc(r.tip)}"` : ''}>${r.ic()}<span>${esc(r.n)}</span><small>${r.t}${r.s ? ' · ' + esc(String(r.s).slice(0, 18)) : ''}</small></a>`).join('') +
      `<a href="#/search?q=${encodeURIComponent(t)}" data-i="${cur.length}" style="color:var(--keves)">查看全部结果 →</a>`;
    sug.classList.add('on'); act = -1;
  });
  q.addEventListener('keydown', e => {
    const items = sug.querySelectorAll('a');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!items.length) return;
      act = (act + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach((a, i) => a.classList.toggle('act', i === act));
    } else if (e.key === 'Enter') {
      const t = q.value.trim(); if (!t) return;
      location.hash = act >= 0 && items[act] ? items[act].getAttribute('href') : '#/search?q=' + encodeURIComponent(t);
      close(); q.blur();
    } else if (e.key === 'Escape') { close(); q.blur(); }
  });
  q.addEventListener('blur', () => setTimeout(close, 180));
  sug.addEventListener('mousedown', e => e.preventDefault());
  sug.addEventListener('click', e => { if (e.target.closest('a')) { close(); q.value = ''; q.blur(); } });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); q.focus(); q.select(); }
  });

  // sticky table headers sit right under the top bar, whatever its height
  const topEl = document.getElementById('top');
  const setTopH = () => document.documentElement.style.setProperty('--toph', topEl.offsetHeight + 'px');
  new ResizeObserver(setTopH).observe(topEl); setTopH();

  // back button: every in-app history entry is numbered (history.state.xi), so we know whether there is a page to go back to
  const backBtn = document.getElementById('back');
  let hIdx = 0;
  const syncBack = () => {
    const home = X.parseHash().name === 'home';
    backBtn.disabled = hIdx === 0 && home;
    backBtn.title = hIdx > 0 ? '返回上一页（Alt + ←）' : '回到首页';
  };
  if (history.state && typeof history.state.xi === 'number') hIdx = history.state.xi;
  else history.replaceState({ xi: 0 }, '');
  window.addEventListener('hashchange', () => {
    const st = history.state;
    if (st && typeof st.xi === 'number') hIdx = st.xi;           // moved back / forward
    else { hIdx++; history.replaceState({ xi: hIdx }, ''); }   // a new page
    syncBack();
  });
  const goBack = () => { if (hIdx > 0) history.back(); else if (X.parseHash().name !== 'home') location.hash = '#/'; };
  backBtn.onclick = goBack;
  // the mouse "back" side button
  window.addEventListener('mouseup', e => { if (e.button === 3) { e.preventDefault(); goBack(); } });
  syncBack();

  X.render(); setCrumb();
  window.addEventListener('pageshow', e => {
    if (e.persisted) location.reload();
  });
  // Keep a second open guide window from committing stale planner data.
  window.addEventListener('storage', e => {
    if (e.key === 'xb3:showBonus' && !X.fr) return location.reload();
    const stateKey = X.fr ? 'xb3:fr:' : 'xb3:';
    const inventory = (e.key === stateKey+'list' || e.key === stateKey+'grind' || e.key === stateKey+'danger' || (!X.fr && e.key==='xb3:gemBook')) &&
      ['gems','list','home','tor','quests','item','items','field','grind','accessories','class'].includes(X.parseHash().name);
    const combo = !X.fr && ['xb3:grind','xb3:soul'].includes(e.key) && ['builds','grind'].includes(X.parseHash().name);
    const lucky = !X.fr && X.parseHash().name === 'lucky' && ['xb3:lucky','xb3:grind','xb3:soul','xb3:gemBook','xb3:danger'].includes(e.key);
    const challenge = !X.fr && X.parseHash().name === 'challenge' && ['xb3:challenge','xb3:grind','xb3:soul','xb3:gemBook','xb3:uq'].includes(e.key);
    const soulkit = !X.fr && X.parseHash().name==='soulkit' && ['xb3:grind','xb3:danger','xb3:soul','xb3:gemBook','xb3:accessories','xb3:soulKit'].includes(e.key);
    const gear = e.key === stateKey+'accessories' && ['lucky','challenge','class','accessories'].includes(X.parseHash().name);
    if(e.key === stateKey+'accessories')X.accessories?.badge?.();
    if (!soulkit && !gear && !challenge && !lucky && !inventory && !combo && (X.fr || !['xb3:plan', 'xb3:tor', 'xb3:qdone', 'xb3:stage', 'xb3:finished'].includes(e.key))) return;
    const pos = document.getElementById('main').scrollTop;
    X.updateStageBadge(); X.render(); setCrumb();
    document.getElementById('main').scrollTop = pos;
  });
  requestAnimationFrame(() => document.getElementById('boot').classList.add('off'));
})();

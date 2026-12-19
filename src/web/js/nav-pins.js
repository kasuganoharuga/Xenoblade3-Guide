/* Keep the original links, counters and route aliases when moving a tab. */
(function () {
  'use strict';
  const X = window.XB3, nav = document.querySelector('#nav');
  const key = X.fr ? 'fr:navPins' : 'navPins';
  const initial = X.fr ? [] : ['home','awakening','builds','lucky','challenge','grind','soul','gems'];
  const groups = [], rows = new Map();
  const pinned = document.createElement('div');
  pinned.className = 'grp nav-pinned';
  pinned.textContent = '置顶';

  // journey.js has already removed unavailable pages and renamed the DLC links.
  for (const el of Array.from(nav.children)) {
    if (el.matches('.grp')) {
      groups.push({heading:el, ids:[]});
      continue;
    }
    const id = el.dataset.match.split(',')[0];
    const label = Array.from(el.childNodes).filter(n => n.nodeType === Node.TEXT_NODE)
      .map(n => n.textContent).join('').trim();
    const row = document.createElement('div'), pin = document.createElement('button');
    row.className = 'nav-line';
    pin.type = 'button';
    pin.dataset.pin = id;
    pin.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12l-2 3v5l3 3v1H5v-1l3-3V6z"/><path d="M12 15v7"/></svg>';
    row.append(el,pin);
    groups[groups.length-1].ids.push(id);
    rows.set(id,{row,pin,label});
  }

  function load() {
    const saved = X.store.get(key,null);
    return [...new Set(Array.isArray(saved) ? saved : initial)].filter(id => rows.has(id));
  }
  function draw(ids) {
    const prevFocus = nav.contains(document.activeElement) ? document.activeElement : null;
    const frag = document.createDocumentFragment();
    function append(id, on) {
      const {row,pin,label} = rows.get(id);
      pin.title = (on ? '取消置顶' : '置顶') + label;
      pin.setAttribute('aria-label',pin.title);
      pin.setAttribute('aria-pressed',String(on));
      frag.append(row);
    }
    if (ids.length) {
      frag.append(pinned);
      ids.forEach(id => append(id,true));
    }
    for (const {heading,ids:all} of groups) {
      const rest = all.filter(id => !ids.includes(id));
      if (rest.length) frag.append(heading);
      rest.forEach(id => append(id,false));
    }
    nav.replaceChildren(frag);
    if (prevFocus) prevFocus.focus({preventScroll:true});
  }
  const status = document.createElement('div');
  status.className = 'nav-status';
  status.setAttribute('role','status');
  document.body.append(status);
  let timer;
  nav.addEventListener('click', e => {
    const pin = e.target.closest('[data-pin]');
    if (!pin) return;
    const id = pin.dataset.pin, ids = load();
    const next = ids.includes(id) ? ids.filter(k => k !== id) : [...ids,id];
    if (X.store.set(key,next)) {
      draw(next);
      if (e.detail === 0) pin.scrollIntoView({block:'nearest'});
      status.textContent = (next.includes(id) ? '已置顶 · ' : '已移回原分类 · ') + rows.get(id).label;
      clearTimeout(timer);
      timer = setTimeout(() => { status.textContent = ''; },1800);
    }
  });
  window.addEventListener('storage', e => {
    if (e.key === null || e.key === 'xb3:' + key) draw(load());
  });
  draw(load());
})();

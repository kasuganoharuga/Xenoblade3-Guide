/* XB3 Guide — core: indexes, icons, router, tooltips, storage */
(function () {
  'use strict';
  const X = window.XB3;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nl2br = s => esc(s).replace(/\n/g, '<br>');
  const enc = s => encodeURIComponent(s);
  Object.assign(X, { $, $$, esc, nl2br, enc });

  /* ---------------- storage ---------------- */
  // Checklist and rare monster keys are already unique. Shopping lists can share
  // item names, so keep separate quantities and preserve older DLC-only entries.
  const storageKey = X.runs.key;
  const store = {
    get(k, d) {
      try {
        let v = localStorage.getItem(storageKey(k));
        if (k === 'list' && X.fr && v == null) {
          const old = JSON.parse(localStorage.getItem('xb3:list') || '{}');
          return Object.fromEntries(Object.entries(old).filter(([key]) => X.frKeys.has(key)));
        }
        return v == null ? d : JSON.parse(v);
      } catch (_) { return d; }
    },
    set(k, v) {
      try { localStorage.setItem(storageKey(k), JSON.stringify(v)); }
      catch (_) { alert('未能保存进度，请检查本机存储空间。'); return false; }
      if(k==='grind')X.updateStageBadge?.();
      return true;
    }
  };
  // Snapshot exact old strings. Do not leave half a paired edit on quota errors.
  store.commit = values => {
    const saved = [];
    try {
      for (const [k,v] of Object.entries(values)) {
        const key = storageKey(k), old = localStorage.getItem(key);
        localStorage.setItem(key,JSON.stringify(v));
        saved.push([key,old]);
      }
      return true;
    } catch (_) {
      for (const [key,v] of saved.reverse()) {
        if (v == null) localStorage.removeItem(key); else localStorage.setItem(key,v);
      }
      alert('未能保存进度，请检查本机存储空间。');
      return false;
    }
  };
  X.store = store;

  /* ---------------- constants ---------------- */
  X.ROLE = { 1: { name: '防卫者', key: 'def' }, 2: { name: '攻击者', key: 'atk' }, 3: { name: '治疗者', key: 'heal' } };
  X.MAIN6 = ['诺亚', '弥央', '优妮', '泰恩', '兰兹', '圣奈'];
  X.FACTION = { '科维斯': 'keves', '安格努斯': 'agnus' };
  X.REGION_ORDER = X.fr ? ['森托姆尼亚地区'] : ['亚艾提亚地区', '佛尼斯地区', '潘特拉斯地区', '科维斯主堡地区', '嘉登西亚地区', '安格努斯主堡', '大剑', '都市', '始源'];

  /* ---------------- indexes ---------------- */
  const I = X.idx = {};
  I.cls = {}; I.frCls = {};
  for (const c of X.classes) {
    c.arts = c.arts || []; c.skills = c.skills || []; c.affinity = c.affinity || []; c.features = c.features || [];
    if (c.isFr) I.frCls[c.name] = c; else I.cls[c.name] = c;
  }
  I.artSrc = {}; I.skillSrc = {}; I.art = {}; I.skill = {};
  for (const c of X.classes) {
    for (const a of c.arts) {
      if (!I.art[a.name] || a.mastery !== '---') I.art[a.name] = Object.assign({ cls: c.name }, a);
      const m = /Lv\.?(\d+)/.exec(a.mastery || '');
      if (m && !a.talent) I.artSrc[a.name] = { cls: c.name, lv: +m[1], faction: c.faction };
    }
    for (const s of c.skills) {
      if (!I.skill[s.name]) I.skill[s.name] = Object.assign({ cls: c.name }, s);
      const m = /(\d+)/.exec(s.mastery || '');
      if (m) I.skillSrc[s.name] = { cls: c.name, lv: +m[1] };
    }
  }
  for (const a of X.arts) if (!I.art[a.name]) I.art[a.name] = a;
  for (const s of X.skills) { if (!I.skill[s.name]) I.skill[s.name] = s; else if (I.skill[s.name].iconId == null) I.skill[s.name].iconId = s.iconId; }
  // NS2 class skills have no icon on the wiki: borrow from skills with the same effect family
  const BORROW = { '光速连击': '迅猛连击', '闪光': '猛炎', '因果律预测': '神速旋律', '看破虚界': '光速之刃' };
  for (const k in BORROW) if (I.skill[k] && I.skill[k].iconId == null && I.skill[BORROW[k]]) I.skill[k].iconId = I.skill[BORROW[k]].iconId;
  for (const c of X.classes) for (const s of c.skills) if (s.iconId == null && I.skill[s.name]) s.iconId = I.skill[s.name].iconId;
  X.thumb = url => url ? 'img/quest/' + url.split('/').pop() : '';
  I.item = {}; I.itemName = {};
  for (const it of X.items) {
    I.item[it.k] = it;
    const nm = it.k.replace(/^(崭新的未来\/)?收藏道具\//, '');
    if (!I.itemName[nm] || I.itemName[nm].fr) I.itemName[nm] = it;
  }
  I.enemyId = {}; I.enemyHref = {};
  for (const e of X.enemies) { I.enemyId[e.i] = e; I.enemyHref[e.h] = e; }
  I.map = {}; for (const m of X.maps) I.map[m.id] = m;
  I.chara = {}; for (const c of X.chara) I.chara[c.name] = c;
  I.heroq = {}; for (const h of X.heroq) I.heroq[h.hero] = h;
  // The original grouped rows concatenate names and levels (e.g. "6564").
  // Resolve every named participant before field safety and drops are indexed.
  I.unique = {};
  for (const u of X.unique) {
    const first = I.enemyHref[u.href];
    u.members = first ? [first] : [];
    if (u.group && first) {
      let rest = u.name.slice(first.n.length);
      while (rest) {
        const other = X.enemies.filter(e => rest.startsWith(e.n) && e.n.length).sort((a,b)=>b.n.length-a.n.length)[0];
        if (!other) break;
        u.members.push(other);
        rest = rest.slice(other.n.length);
      }
      u.name = u.members.map(e=>e.n).join('、');
    }
    const levels = u.members.map(e=>e.lv[0]);
    u.min = levels.length ? Math.min(...levels) : +u.lv;
    u.max = levels.length ? Math.max(...levels) : +u.lv;
    u.lv = u.min === u.max ? String(u.min) : u.min + '–' + u.max;
    for (const member of u.members) I.unique[member.h] = u;
    I.unique[u.href] = u;
  }
  I.acc = {}; for (const [n, e] of (X.acc || [])) I.acc[n] = e;

  /* Drop data comes from two pages on the source site that are each incomplete:
     item pages list dropping monsters (it.d = [name, refs, lvMin, lvMax, rate, fr]),
     monster pages list their drops (e.mt = [[itemKey, rate]]). Merge both ways. */
  X.enemyOf = ref => typeof ref === 'number' ? I.enemyId[ref] : (I.enemyHref[ref] || null);
  (function mergeDrops() {
    // monster pages -> item lists
    const byItem = {};
    for (const e of X.enemies) for (const [k, r] of (e.mt || [])) (byItem[k] = byItem[k] || []).push([e, +r || 0]);
    for (const k in byItem) {
      const it = I.item[k]; if (!it) continue;
      const d = it.d = it.d || [];
      const known = new Set(); d.forEach(row => row[1].forEach(ref => { const e = X.enemyOf(ref); if (e) known.add(e.i); }));
      for (const [e, rate] of byItem[k]) {
        if (known.has(e.i)) continue;
        known.add(e.i);
        let row = d.find(x => x[0] === e.n);
        if (!row) { row = [e.n, [], e.lv[0], e.lv[1], rate, X.fr ? 1 : 0]; d.push(row); }
        row[1].push(e.i);
        row[2] = Math.min(row[2], e.lv[0]); row[3] = Math.max(row[3], e.lv[1]); row[4] = Math.max(+row[4] || 0, rate);
      }
    }
    // item lists -> monster pages
    for (const it of X.items) for (const row of it.d || []) for (const ref of row[1]) {
      const e = X.enemyOf(ref); if (!e) continue;
      const mt = e.mt = e.mt || [];
      if (!mt.some(m => m[0] === it.k)) mt.push([it.k, +row[4] || 0]);
    }
  })();
  /* class unlock order + recommendations (data/classrec.js) */
  X.classrec = X.classrec || { order: [], cls: {}, gemfx: {} };
  I.unlock = {}; X.classrec.order.forEach((o, i) => { I.unlock[o.cls] = Object.assign({ n: i + 1 }, o); });
  /* item usage: gems / cooking / masterwork */
  I.use = {};
  const addUse = (name, u) => { const it = X.itemByName(name); if (!it) return; (I.use[it.k] = I.use[it.k] || []).push(u); };
  X.itemByName = name => {
    if (!name) return null;
    name = String(name).trim().replace(/\s+/g, '');
    return I.item[name] || I.itemName[name] || I.itemName[name.replace(/^收藏道具\//, '')] || null;
  };
  X.gems.forEach((g, gi) => g.levels.forEach(l => {
    l.mats.forEach(([n, q]) => addUse(n, { type: 'gem', name: g.name, lv: l.lv, q, gi }));
  }));
  for (const t of X.cooking) {
    const mi = t.cols.indexOf('素材'); if (mi < 0) continue;
    for (const r of t.rows) for (const part of String(r[mi]).split(/\n/)) {
      const m = /^(.*?)\s*(?:[x×]\s*(\d+))?$/.exec(part.trim()); if (!m || !m[1]) continue;
      addUse(m[1], { type: 'cook', name: r[0], q: +(m[2] || 1) });
    }
  }

  /* ---------------- icons ---------------- */
  const S = 'img/sprites/';
  function spr(file, sw, sh, cw, ch, col, row, w, cls, extra) {
    const k = w / cw, hgt = Math.round(ch * k);
    return `<i class="spr ${cls || ''}" style="width:${w}px;height:${hgt}px;background-image:url(${S}${file});background-size:${sw * k}px ${sh * k}px;background-position:-${col * cw * k}px -${row * ch * k}px;${extra || ''}"></i>`;
  }
  X.ico = {};
  X.ico.job = (c, size = 40) => {
    if (!c) return '';
    if (c.jobIconId == null) return `<i class="spr ns2-job" style="width:${size}px;height:${size}px"><svg viewBox="0 0 64 64"><defs><filter id="glw" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><linearGradient id="lsg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ff8f8f"/><stop offset="1" stop-color="#fff2f2"/></linearGradient></defs><g filter="url(#glw)" fill="none" stroke="#ff7b7b" stroke-width="2.2" stroke-linejoin="round"><path d="M14 50 L46 18 L52 12 L50 20 L18 52 Z" fill="url(#lsg)" stroke="#ff6b6b"/><path d="M10 46 L18 54 M13 49 L8 54 L10 56 L15 51"/><circle cx="32" cy="32" r="21" stroke-opacity=".55" stroke-dasharray="4 5"/><path d="M40 8 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z" fill="#ffd0d0" stroke="none"/></g></svg></i>`;
    const id = c.jobIconId;
    return spr('icon_job_2_c.png', 768, 896, 128, 128, id % 6, Math.floor(id / 6), size, 'job');
  };
  X.ico.role = (role, size = 18) => spr('icon_role.png', 192, 48, 48, 48, role === 'sp' ? 3 : (role - 1), 0, size, 'role');
  X.ico.hero = (idx, size = 44) => idx == null ? '' : spr('icon_hero.png', 1360, 512, 136, 128, idx % 10, Math.floor(idx / 10), size, 'heroi');
  X.ico.skill = (iconId, size = 30) => `<span class="sk-ic" style="--s:${size}px">${iconId == null ? '' : spr('icon_skill3.png', 512, 448, 64, 64, iconId % 8, Math.floor(iconId / 8), Math.round(size * 0.82))}</span>`;
  const ART_COLOR = { '物理攻击': 'phy', '以太攻击': 'eth', '增益效果': 'buf', '态势': 'stn', '挑衅': 'tnt', '防御': 'dfn', 'HP回复': 'hel', '消除减益效果': 'hel', '领域设置': 'fld' };
  const ART_ICON = { '物理攻击': 0, '以太攻击': 0, '防御': 1, 'HP回复': 2, '消除减益效果': 2, '增益效果': 3, '态势': 3, '挑衅': 3, '领域设置': 14 };
  X.ico.art = (a, size = 34) => {
    if (!a) return '';
    let ic = a.icon;
    if (!ic) { const c = I.cls[a.cls]; ic = { type: a.talent ? 'talent' : (c && c.faction === '科维斯' ? 'keves' : 'agnus'), iconId: ART_ICON[a.type] == null ? 0 : ART_ICON[a.type] }; }
    const plate = ic.type === 'talent' ? 'talent' : ic.type;
    const g = spr('icon_arts.png', 336, 144, 48, 48, ic.iconId % 7, Math.floor(ic.iconId / 7), Math.round(size * (plate === 'talent' ? 0.62 : 0.56)), 'glyph');
    let badge = '';
    if (ic.melee != null) badge += spr('icon_arts_melee.png', 320, 32, 32, 32, ic.melee, 0, Math.round(size * 0.42), 'b-melee');
    if (ic.area != null) badge += spr('icon_arts_area.png', 96, 32, 32, 32, ic.area, 0, Math.round(size * 0.42), 'b-area');
    return `<span class="art-ic p-${plate} c-${ART_COLOR[a.type] || 'phy'}" style="--s:${size}px"><i class="plate"></i>${g}${badge}</span>`;
  };
  const COLL = { 1: [0, 0], 2: [1, 0], 3: [2, 0], 4: [3, 0], 5: [4, 0], 6: [5, 0], 7: [6, 0], 8: [7, 0], 9: [8, 0], 10: [9, 0], 11: [0, 1], 12: [1, 1], 13: [2, 1], 17: [3, 1], 18: [4, 1], 19: [5, 1], 20: [6, 1], 21: [7, 1], 22: [8, 1], 23: [9, 1], 24: [0, 2], 25: [1, 2], 26: [2, 2], 27: [3, 2], 28: [4, 2], 29: [5, 2], 30: [6, 2], 32: [5, 2], 41: [6, 2] };
  const OTHER = { 0: [0, 4], 1: [1, 4], 2: [2, 4], 3: [3, 4], 4: [4, 4], 5: [5, 4], 6: [6, 4], 8: [8, 4], 9: [9, 4], 10: [9, 2] };
  X.ico.item = (it, size = 30) => {
    const r = it ? it.r : 0;
    let pos = null;
    if (it && it.ic) pos = (it.ic[0] === 0 ? COLL : OTHER)[it.ic[1]];
    const g = pos ? spr('icon_item_glow_r.png', 720, 360, 72, 72, pos[0], pos[1], size) : `<i class="spr" style="width:${size}px;height:${size}px"></i>`;
    return `<span class="it-ic r${r}" style="--s:${size}px">${g}</span>`;
  };
  X.ico.gem = (gi, size = 32) => spr('icon_gem02.png', 384, 192, 96, 96, Math.floor(gi / 5) % 4, 0, size, 'gem');
  X.portrait = name => { const c = I.chara[name]; return c && c.pic ? 'img/chara/' + c.pic : null; };
  X.avatar = (name, size = 44) => {
    const h = I.heroq[name];
    if (h && h.heroIcon != null) return `<span class="ava" style="--s:${size}px">${X.ico.hero(h.heroIcon, size)}</span>`;
    const p = X.portrait(name);
    return `<span class="ava img" style="--s:${size}px">${p ? `<img src="${esc(p)}" loading="lazy">` : ''}</span>`;
  };

  /* ---------------- link helpers ---------------- */
  X.link = {
    cls: n => '#/class/' + enc(n),
    item: k => '#/item/' + enc(k),
    enemy: e => '#/enemy/' + enc(typeof e === 'object' ? (e.i || e.h) : e),
    chara: n => '#/chara/' + enc(n),
    map: (m, q) => '#/map/' + enc(m) + (q ? '?' + q : '')
  };
  X.chip = {
    cls(name, size = 22) {
      const c = I.cls[name] || I.frCls[name];
      if (!c) return esc(name);
      return `<a class="chip cls r-${(X.ROLE[c.role] || {}).key}" href="${X.link.cls(name)}" data-tip="cls:${esc(name)}">${X.ico.job(c, size)}<span>${esc(name)}</span></a>`;
    },
    art(name, size = 26) {
      const a = I.art[name];
      return `<span class="chip art" data-tip="art:${esc(name)}">${X.ico.art(a || { type: '物理攻击', cls: '' }, size)}<span>${esc(name)}</span></span>`;
    },
    skill(name, size = 24) {
      const s = I.skill[name];
      return `<span class="chip skill" data-tip="skill:${esc(name)}">${X.ico.skill(s ? s.iconId : null, size)}<span>${esc(name)}</span></span>`;
    },
    item(key, label, q) {
      const it = I.item[key] || X.itemByName(key);
      const nm = label || (it ? it.n + '◆'.repeat(it.r + 1) : key);
      const inner = `${X.ico.item(it, 22)}<span>${esc(nm)}</span>${q ? `<b class="q">×${q}</b>` : ''}`;
      return it ? `<a class="chip item r${it.r}" href="${X.link.item(it.k)}" data-tip="item:${esc(it.k)}">${inner}</a>` : `<span class="chip item">${inner}</span>`;
    },
    chara(name, size = 26) {
      return `<a class="chip chara" href="${X.link.chara(name)}">${X.avatar(name, size)}<span>${esc(name)}</span></a>`;
    },
    gem(name, size = 22) {
      const gi = X.gems.findIndex(g => g.name === name);
      return `<a class="chip gem" href="#/gems?g=${enc(name)}" data-tip="gem:${esc(name)}">${gi >= 0 ? X.ico.gem(gi, size) : ''}<span>${esc(name)}</span></a>`;
    }
  };
  X.accName = n => String(n).replace(/◆+.*$/, '');
  X.accStars = n => (/(◆+)/.exec(n) || ['', ''])[1].length;
  X.itemLabel = it => it.n + '◆'.repeat((it.r || 0) + 1);
  X.rarityName = r => ['普通', '稀有', '传说'][r] || '';

  /* ---------------- tooltip ---------------- */
  const tip = document.createElement('div'); tip.id = 'tip'; document.body.appendChild(tip);
  let tipEl = null;
  X.tipHtml = function (spec) {
    const i = spec.indexOf(':'); const t = spec.slice(0, i), k = spec.slice(i + 1);
    if (t === 'art') {
      const a = I.art[k]; if (!a) return '';
      const src = I.artSrc[k];
      return `<div class="tt-h">${X.ico.art(a, 30)}<div><b>${esc(a.name)}</b><small>${esc(a.cls || '')} · ${esc(a.type || '')}</small></div></div>
        <div class="tt-g">${a.ratio && a.ratio !== '---' ? `<span>倍率 <b>${esc(a.ratio)}</b></span>` : ''}${a.recharge ? `<span>填充 <b>${esc(a.recharge)}</b></span>` : ''}${a.range ? `<span>${esc(a.range)}</span>` : ''}</div>
        ${a.effect ? `<div class="tt-e">${nl2br(a.effect)}</div>` : ''}
        ${src ? `<div class="tt-f">可继承：${esc(src.cls)} Rank ${src.lv} 习得 · 可装备于${src.faction === '科维斯' ? '安格努斯' : '科维斯'}职阶</div>` : (a.talent ? '<div class="tt-f">天赋战技（不可继承）</div>' : '')}`;
    }
    if (t === 'skill') {
      const s = I.skill[k]; if (!s) return '';
      const src = I.skillSrc[k];
      return `<div class="tt-h">${X.ico.skill(s.iconId, 30)}<div><b>${esc(s.name)}</b><small>${esc(s.cls || '')}</small></div></div>
        <div class="tt-e">${nl2br(s.effect)}</div>
        ${src ? `<div class="tt-f">可继承：${esc(src.cls)} Rank ${src.lv} 习得${src.lv > 10 ? '（需完成觉醒任务）' : ''}</div>` : '<div class="tt-f">职阶专属技能</div>'}`;
    }
    if (t === 'cls') {
      const c = I.cls[k] || I.frCls[k]; if (!c) return '';
      return `<div class="tt-h">${X.ico.job(c, 34)}<div><b>${esc(c.name)}</b><small>${esc(c.faction || '')} · ${(X.ROLE[c.role] || {}).name || ''} · ${esc(c.weapon || '')}</small></div></div><div class="tt-e">${nl2br(c.caption)}</div>`;
    }
    if (t === 'item') {
      const it = I.item[k]; if (!it) return '';
      const nG = it.g ? it.g.length : 0, nD = it.d ? it.d.length : 0;
      return `<div class="tt-h">${X.ico.item(it, 34)}<div><b>${esc(X.itemLabel(it))}</b><small>${X.rarityName(it.r)}${it.fr ? ' · 崭新的未来' : ''}${it.p ? ' · ' + it.p + ' G' : ''}</small></div></div>
        <div class="tt-g">${it.rg ? `<span>${esc(it.rg.join(' / '))}</span>` : ''}</div>
        <div class="tt-f">${nG ? `采集点 ${nG} 处　` : ''}${nD ? `掉落怪物 ${nD} 种` : ''}${!nG && !nD ? '点击查看获取方式' : ''}</div>`;
    }
    if (t === 'gem') {
      const gi = X.gems.findIndex(g => g.name === k); const fx = X.classrec.gemfx[k];
      return `<div class="tt-h">${gi >= 0 ? X.ico.gem(gi, 30) : ''}<div><b>${esc(k)}</b><small>宝石 · 最高 Lv X</small></div></div>${fx ? `<div class="tt-e">${esc(fx)}</div>` : ''}<div class="tt-f">点击查看各等级所需素材</div>`;
    }
    if(t==='accBook')return X.accessories.tooltip(k);
    if (t === 'acc') {
      const e = I.acc[k]; if (!e) return '';
      return `<div class="tt-h"><span class="acc-ic s${X.accStars(k)}"></span><div><b>${esc(k)}</b><small>饰品</small></div></div><div class="tt-e">${esc(e)}</div>`;
    }
    if (t === 'raw') return k;
    return '';
  };
  document.addEventListener('mouseover', e => {
    const el = e.target.closest('[data-tip]');
    if (el === tipEl) return;
    tipEl = el;
    if (!el) { tip.classList.remove('on'); return; }
    const html = X.tipHtml(el.getAttribute('data-tip'));
    if (!html) { tip.classList.remove('on'); return; }
    tip.innerHTML = html; tip.classList.add('on');
  });
  document.addEventListener('mousemove', e => {
    if (!tip.classList.contains('on')) return;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let x = e.clientX + 16, y = e.clientY + 18;
    if (x + w > innerWidth - 8) x = e.clientX - w - 12;
    if (y + h > innerHeight - 8) y = Math.max(8, e.clientY - h - 12);
    tip.style.transform = `translate(${x}px,${y}px)`;
  });
  X.showTip = (html, x, y) => {
    if (!html) { tip.classList.remove('on'); return; }
    tip.innerHTML = html; tip.classList.add('on');
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let px = x + 16, py = y + 18;
    if (px + w > innerWidth - 8) px = x - w - 12;
    if (py + h > innerHeight - 8) py = Math.max(8, y - h - 12);
    tip.style.transform = `translate(${px}px,${py}px)`;
  };

  /* ---------------- router ---------------- */
  X.pages = {};
  X.page = (name, def) => { X.pages[name] = def; };
  let cleanup = [];   // every map on a page registers its own teardown
  X.onLeave = fn => { cleanup.push(fn); };
  X.parseHash = () => {
    const h = location.hash.replace(/^#\/?/, '');
    const qi = h.indexOf('?');
    const path = qi < 0 ? h : h.slice(0, qi), qs = qi < 0 ? '' : h.slice(qi + 1);
    const decode=s=>{try{return decodeURIComponent(s);}catch(_){return s;}};
    const parts = path.split('/').filter(Boolean).map(decode);
    const q = Object.create(null);
    qs.split('&').filter(Boolean).forEach(p => {
      const at=p.indexOf('=');
      q[decode(at<0?p:p.slice(0,at))]=at<0?'':decode(p.slice(at+1));
    });
    return { name: parts[0] || 'home', args: parts.slice(1), q };
  };
  // Page-local filters live only in this window's navigation history.
  let readVisit;
  X.rememberVisit = fn => { readVisit=fn; };
  X.captureVisit = () => readVisit?.();
  X.render = function (visit) {
    readVisit=null;
    cleanup.splice(0).forEach(fn => { try { fn(); } catch (e) { } });
    tip.classList.remove('on'); tipEl = null;
    const r = X.parseHash();
    const p = Object.hasOwn(X.pages,r.name) ? X.pages[r.name] : X.pages.home;
    // Each page owns its listeners. Reusing the element kept stale planner and
    // grinding handlers alive across navigation, sometimes overwriting a later edit.
    const previous = $('#view');
    const view = previous.cloneNode(false);
    previous.replaceWith(view);
    view.className = 'view pg-' + r.name;
    try { view.innerHTML = ''; p.render(view, r.args, r.q, visit); }
    catch (err) { console.error(err); view.innerHTML = `<div class="panel err">页面出错：${esc(err.message)}</div>`; }
    $$('#nav a').forEach(a => a.classList.toggle('on', (a.dataset.match || '').split(',').includes(r.name)));
    document.title = (p.title ? (typeof p.title === 'function' ? p.title(r.args) : p.title) + ' · ' : '') + '异度之刃3 攻略手册';
    $('#main').scrollTop = 0;
    X.refreshWakeCount?.();
    X.tor?.badge();
    X.accessories?.badge?.();
  };

  /* ---------------- shared UI helpers ---------------- */
  X.ui = {};
  X.ui.tabs = (tabs, active, onPick) => {
    const id = 'tb' + Math.random().toString(36).slice(2, 7);
    setTimeout(() => {
      const el = document.getElementById(id); if (!el) return;
      el.addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (!b) return; $$('button', el).forEach(x => x.classList.toggle('on', x === b)); onPick(b.dataset.k); });
    });
    return `<div class="tabs" id="${id}">${tabs.map(t => `<button data-k="${esc(t.k)}" class="${t.k === active ? 'on' : ''}">${t.html || esc(t.label)}${t.n != null ? `<small>${t.n}</small>` : ''}</button>`).join('')}</div>`;
  };
  X.ui.empty = msg => `<div class="empty">${esc(msg)}</div>`;
  X.ui.hdr = (title, sub, right) => `<div class="page-hd"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${right || ''}</div>`;
  X.ui.letter = l => `<b class="lt lt-${esc(l)}">${esc(l)}</b>`;
  X.ui.paginate = (list, size, renderFn, host) => {
    let n = size;
    const draw = () => {
      host.innerHTML = list.slice(0, n).map(renderFn).join('') + (list.length > n ? `<button class="more">再显示 ${Math.min(size, list.length - n)} 条（共 ${list.length}）</button>` : '');
      const m = host.querySelector('.more'); if (m) m.onclick = () => { n += size; draw(); };
    };
    draw();
  };

  /* stage (progress) */
  X.stage = () => store.get('stage', 's1');
  X.setStage = id => { store.set('stage', id); X.updateStageBadge?.(); };
  X.setFinished = on => {
    const ok = store.commit(on ? {stage:'s7',finished:true} : {finished:false});
    X.updateStageBadge?.();
    return ok;
  };
})();

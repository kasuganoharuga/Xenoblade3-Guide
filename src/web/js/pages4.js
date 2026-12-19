/* XB3 Guide — buffs, debuffs, fields, reactions and other art effects explained, linked to the arts that apply them */
(function () {
  'use strict';
  const X = window.XB3, I = X.idx, esc = X.esc, enc = encodeURIComponent;
  if (X.fr) return;
  const B = X.buffs || {}, D = X.buffdesc || {};
  const DD = D.d || {}, TAGS = D.tags || {}, ALIAS = D.alias || {};
  const ROLE = { A: '攻击者', D: '防卫者', H: '治疗者' }, ROLE_CLS = { '攻击者': 'atk', '防卫者': 'def', '治疗者': 'heal' };
  const CATS = [{ k: 'buff', label: '增益效果' }, { k: 'debuff', label: '减益效果' }, { k: 'field', label: '领域' }, { k: 'react', label: '反应动作' }, { k: 'tag', label: '其他战技效果' }];
  const CAT_TAG = { buff: ['heal', '增益'], debuff: ['atk', '减益'], field: ['keves', '领域'], react: ['agnus', '反应动作'], tag: ['', '战技效果'] };
  const MAXC = 12;   // related chips shown before "+N"

  /* ---------- entries: b:<buff or debuff>  f:<field>  r:<reaction>  t:<other effect word> ---------- */
  const E = {}, L = { buff: [], debuff: [], field: [], react: [], tag: [] };
  const add = (cat, key, o) => {
    Object.assign(o, { key, cat, rel: { art: new Map(), skill: new Set(), soulS: new Set(), acc: new Set() } });
    E[key] = o; L[cat].push(o); return o;
  };
  const isVar = n => /\D2$/.test(n);   // 伤害装甲2 etc.: a second set of numbers for the same effect
  [['buff', B.buff, ''], ['debuff', B.pdebuff, 'p'], ['debuff', B.edebuff, 'e']].forEach(([cat, arr, sub]) =>
    (arr || []).filter(b => !isVar(b.n)).forEach(b => add(cat, 'b:' + b.n, Object.assign({}, b, { sub, vars: [], twins: [] }))));
  [].concat(B.buff || [], B.pdebuff || [], B.edebuff || []).filter(b => isVar(b.n)).forEach(b => { const p = E['b:' + b.n.slice(0, -1)]; if (p) p.vars.push(b); });

  const fieldByArt = {};
  (B.fields || []).forEach(f => {
    const base = f.n.replace(/\(.*\)$/, '');
    const o = add('field', 'f:' + f.n, Object.assign({}, f, { base }));
    const tw = E['b:' + base];
    if (tw) { o.twin = tw.key; tw.twins.push(o.key); o.img = tw.img; }
    (f.arts || []).forEach(a => { fieldByArt[a] = o; });
  });
  (B.reactions || []).forEach(r => add('react', 'r:' + r.n, Object.assign({}, r, { fx: String(r.fx || '').replace('（真的）', '') })));
  Object.keys(TAGS).forEach(n => add('tag', 't:' + n, { n, d: TAGS[n] }));
  const kids = {}; L.react.forEach(r => { if (r.pre) (kids[r.pre] = kids[r.pre] || []).push(r.n); });

  /* ---------- effect word -> entry ---------- */
  const keyOf = w => {
    if (!w) return null;
    const a = ALIAS[w];
    if (a) return a.startsWith('领域:') ? (E['f:' + a.slice(3)] ? 'f:' + a.slice(3) : null) : keyOf(a);
    for (const p of ['b:', 'r:', 't:', 'f:']) if (E[p + w]) return p + w;
    return null;
  };
  const PRE = /^(正面|侧面|背面|命中时|战技中|概率性|对战技中的敌人造成)(.+)$/, POST = /^(.+?)(使用战技的敌人|·.+)$/;
  const COND = { '对战技中的敌人造成': '战技中', '使用战技的敌人': '战技中' };
  const resolve = tok => {
    tok = String(tok || '').replace(/^(\d)个(随机(?:增益|减益)效果)$/, '$2$1个');
    let k = keyOf(tok); if (k) return { key: k, cond: '' };
    let m = PRE.exec(tok); if (m && (k = keyOf(m[2]))) return { key: k, cond: COND[m[1]] || m[1] };
    m = POST.exec(tok); if (m && (k = keyOf(m[1]))) return { key: k, cond: COND[m[2]] || '' };
    return null;
  };
  // "领域 攻击上升" on a field art means the field, not the buff
  const keyForArt = (k, artName) => { const fo = fieldByArt[artName]; return fo && E[k] && E[k].twins && E[k].twins.includes(fo.key) ? fo.key : k; };

  /* ---------- link arts / skills / soul hacks / accessories ---------- */
  const link = (key, kind, name, cond) => {
    const e = E[key]; if (!e) return;
    if (kind === 'art') { const m = e.rel.art; if (!m.has(name) || (m.get(name) && !cond)) m.set(name, cond || ''); }
    else e.rel[kind].add(name);
  };
  const toks = s => String(s || '').split(/[\s\/]+/).filter(Boolean);
  const linkArt = (name, effect) => {
    for (const t of toks(effect)) { const r = resolve(t); if (r) link(keyForArt(r.key, name), 'art', name, r.cond); }
    if (fieldByArt[name]) link(fieldByArt[name].key, 'art', name, '');
  };
  Object.values(I.art).forEach(a => linkArt(a.name, a.effect));
  const SOUL = {}, SOULS = {};
  (X.soulhack || []).forEach(s => { if (s.t === 'a') { SOUL[s.n] = s; if (!I.art[s.n]) linkArt(s.n, s.fx); } else SOULS[s.n] = s; });
  const FR = {}; X.classes.forEach(c => { if (c.isFr) (c.arts || []).forEach(a => { if (!FR[a.name]) FR[a.name] = Object.assign({ cls: c.name }, a); }); });
  Object.keys(fieldByArt).forEach(n => link(fieldByArt[n].key, 'art', n, ''));
  (B.reactArts || []).forEach(ra => { const r = resolve(ra.r); if (r) link(r.key, 'art', ra.art.replace(/（.*?）$/, ''), r.cond); });

  // skill / accessory text: match buff, debuff and reaction names (and their other names)
  const WORDS = [...L.buff, ...L.debuff, ...L.react].map(e => [e.key, [e.n].concat(Object.keys(ALIAS).filter(a => ALIAS[a] === e.n))]);
  const textLink = (text, kind, name) => {
    if (!text) return;
    for (const [k, ws] of WORDS) if (ws.some(w => text.includes(w) && !text.includes(w + '领域'))) link(k, kind, name);
  };
  const FSK = { skill: [], soulS: [], acc: [] };   // skills that change fields, shown on the 领域 tab
  Object.values(I.skill).forEach(s => { textLink(s.effect, 'skill', s.name); if (/领域/.test(s.effect || '')) FSK.skill.push(s.name); });
  Object.values(SOULS).forEach(s => { const t = [s.e0, s.e1].join('\n'); textLink(t, 'soulS', s.n); if (/领域/.test(t)) FSK.soulS.push(s.n); });
  (X.acc || []).forEach(([n, t]) => { textLink(t, 'acc', n); if (/领域/.test(t)) FSK.acc.push(n); });

  const descOf = e => (e.cat === 'field' ? (DD['领域:' + e.n] || DD['领域:' + e.base]) : e.cat === 'tag' ? { d: e.d } : DD[e.n]) || {};
  const onlyEnemy = e => descOf(e).only === 'enemy';
  Object.values(E).forEach(e => {
    const dd = descOf(e);
    e.hay = [e.n, dd.d, dd.tip, e.raw, e.note, e.fx, ...e.rel.art.keys(), ...e.rel.skill, ...e.rel.soulS, ...e.rel.acc].filter(Boolean).join(' ').toLowerCase();
  });

  /* ---------- small renderers ---------- */
  const href = k => '#/buffs?k=' + enc(k);
  const icon = (e, size) => {
    const st = size ? ` style="width:${size}px;height:${size}px"` : '';
    return e.img ? `<img class="bf-ic" src="img/buff/${enc(e.img)}" alt=""${st}>` : `<span class="bf-ic gen c-${e.cat}"${st}>${esc((e.base || e.n).slice(0, 1))}</span>`;
  };
  const roles = s => String(s || '').split(/[，,、\s]+/).filter(Boolean).map(x => ROLE[x] || x)
    .map(r => `<span class="tag ${ROLE_CLS[r] || ''}">${esc(r)}</span>`).join('');
  const fill = (raw, v, tick) => {
    const vals = v || []; let i = 0;
    let s = String(raw || '').replace(/(\d+(?:\.\d+)?%)|%/g, (m, lit) => { if (lit) { if (vals[i] === lit) i++; return lit; } return i < vals.length ? vals[i++] : m; });
    if (tick) s = s.replace('每隔一定时间帧', `每隔 ${tick} 秒`);
    s = s.replace(/hp/g, 'HP').replace(/debuff/g, '减益效果');
    return { s, rest: vals.slice(i).filter(x => !s.includes(x)) };
  };
  const restKv = x => /（范围）/.test(x) ? `<span><i>范围</i>${esc(x.replace('（范围）', ''))} 米</span>` : `<span><i>${/次$/.test(x) ? '次数' : '数值'}</i>${esc(x)}</span>`;
  const durKv = e => e.dur != null ? `<span><i>持续</i>${e.dur} 秒${e.cap != null ? `<em class="mut">（上限 ${esc(e.cap)}${typeof e.cap === 'number' ? ' 秒' : ''}）</em>` : ''}</span>` : '';
  const PRI_TIP = '这个效果只给 1 个人时，优先选择的职能（排在前面的优先）';

  const artChip = (n, cond) => {
    const c = cond ? `<em>${esc(cond)}</em>` : '';
    const a = I.art[n];
    if (a) return `<a class="chip art" href="#/arts?q=${enc(n)}" data-tip="art:${esc(n)}">${X.ico.art(a, 24)}<span>${esc(n)}</span>${c}</a>`;
    const s = SOUL[n];
    if (s) return `<a class="chip art" href="#/soul?q=${enc(n)}" title="灵魂骇入战技：${s.e ? `打倒「${esc(s.en)}」习得` : '初始习得'}">${X.ico.art({ icon: s.ic, type: s.kind }, 24)}<span>${esc(n)}</span><i class="tag soul">骇入</i>${c}</a>`;
    const f = FR[n];
    if (f) return `<a class="chip art" href="${X.link.cls(f.cls)}" title="崭新的未来 · ${esc(f.cls)}">${X.ico.art(f, 24)}<span>${esc(n)}</span><i class="tag fr">新未来</i>${c}</a>`;
    return `<span class="chip art">${X.ico.art({ type: '物理攻击' }, 24)}<span>${esc(n)}</span>${c}</span>`;
  };
  const skillChip = n => { const s = I.skill[n]; return `<a class="chip skill" href="#/arts?t=skills&q=${enc(n)}" data-tip="skill:${esc(n)}">${X.ico.skill(s ? s.iconId : null, 22)}<span>${esc(n)}</span></a>`; };
  const soulSkillChip = n => { const s = SOULS[n]; return `<a class="chip skill" href="#/soul?q=${enc(n)}" title="灵魂骇入技能：打倒「${esc(s.en)}」习得">${X.ico.skill(s.ic, 22)}<span>${esc(n)}</span><i class="tag soul">骇入</i></a>`; };
  const accChip = n => `<a class="chip acc" href="${X.accessories.route(n)}" data-tip="acc:${esc(n)}"><span class="acc-ic s${X.accStars(n)}"></span><span>${esc(X.accName(n))}<b class="st">${'◆'.repeat(X.accStars(n))}</b></span></a>`;
  const chipRow = (label, chips) => chips.length ? `<div class="rel-row"><span class="rel-h">${label}<small>${chips.length}</small></span><div class="chips">${chips.map((c, i) => i < MAXC ? c : c.replace(/^<(a|span) class="/, '<$1 class="xtra ')).join('')}${chips.length > MAXC ? `<button class="more-chips" data-more>再显示 ${chips.length - MAXC} 个</button>` : ''}</div></div>` : '';
  const relHtml = e => {
    const R = e.rel;
    const arts = [...R.art].sort((a, b) => (a[1] ? 1 : 0) - (b[1] ? 1 : 0)).map(([n, c]) => artChip(n, c));
    const h = chipRow('战技', arts) + chipRow('技能', [...R.skill].map(skillChip)) + chipRow('骇入技能', [...R.soulS].map(soulSkillChip)) + chipRow('饰品', [...R.acc].map(accChip));
    if (h) return `<div class="bf-rel">${h}</div>`;
    if (e.cat === 'tag' || onlyEnemy(e)) return '';
    return `<div class="bf-none">没有战技或技能的效果栏直接写着「${esc(e.n)}」${e.rand ? '，可以由「随机增益/减益效果」类战技随机给予' : ''}。</div>`;
  };
  const rLink = n => `<a href="${href('r:' + n)}" data-tip="bf:r:${esc(n)}">${esc(n)}</a>`;
  const burstTxt = b => {
    let m;
    if ((m = /^增益\s*(.+)$/.exec(b))) { const k = keyOf(m[1]); return `给予增益 ${k ? `<a href="${href(k)}" data-tip="bf:${esc(k)}">${esc(m[1])}</a>` : esc(m[1])}`; }
    if ((m = /^伤害\s*(.+)$/.exec(b))) return `造成伤害，倍率 ${esc(m[1])}`;
    if ((m = /^治疗\s*(.+)$/.exec(b))) return `为全体回复 HP，倍率 ${esc(m[1])}`;
    return esc(b);
  };

  /* ---------- cards ---------- */
  const card = e => {
    const dd = descOf(e), [tc, tl] = CAT_TAG[e.cat], en = onlyEnemy(e);
    const tags = [`<span class="tag ${tc}">${tl}${e.sub === 'p' ? ' · 物理' : e.sub === 'e' ? ' · 以太' : ''}</span>`];
    if (e.rand) tags.push('<span class="tag" title="会被「随机增益效果」「随机减益效果」类战技抽到">随机列表</span>');
    if (en) tags.push('<span class="tag warn">敌人 / 剧情专用</span>');
    let big = '', kv = [], extra = '';
    if (e.cat === 'buff' || e.cat === 'debuff') {
      const f = fill(e.raw, e.v, e.tick);
      if (e.v && e.v.length === 1 && /%$/.test(e.v[0])) big = `<div class="bf-big">${esc(e.v[0])}</div>`;
      kv.push(durKv(e));
      if (e.tick) kv.push(`<span><i>间隔</i>${e.tick} 秒</span>`);
      if (e.rate) kv.push(`<span><i>基础成功率</i>${esc(e.rate)}</span>`);
      kv.push(...f.rest.map(restKv));
      if (e.pri) kv.push(`<span title="${PRI_TIP}"><i>优先目标</i>${roles(e.pri)}</span>`);
      if (f.s) extra += `<div class="bf-raw"><span>游戏数据</span>${esc(f.s)}</div>`;
      extra += e.vars.filter(v => fill(v.raw, v.v, v.tick).s !== f.s || (v.dur != null && (v.dur !== e.dur || v.cap !== e.cap))).map(v => `<div class="bf-var" title="游戏数据里同名效果的另一个版本"><span>另一组数值</span>${esc(fill(v.raw, v.v, v.tick).s || v.n)}${v.dur != null ? `<span class="mut"> · ${v.dur} 秒（上限 ${v.cap} 秒）</span>` : ''}</div>`).join('');
      if (e.twins.length) extra += `<div class="bf-twin">也有领域版本：${e.twins.map(k => `<a href="${href(k)}" data-tip="bf:${esc(k)}">领域 · ${esc(E[k].n)}</a>`).join('、')}</div>`;
    } else if (e.cat === 'field') {
      if (e.v) big = `<div class="bf-big">${esc(e.v)}<small>${esc(e.vk || '效果值')}</small></div>`;
      if (e.sub) kv.push(`<span><i>副效果值</i>${esc(e.sub)}</span>`);
      if (e.tick) kv.push(`<span><i>间隔</i>${e.tick} 秒</span>`);
      kv.push(durKv(e));
      if (e.pri) kv.push(`<span title="${PRI_TIP}"><i>优先目标</i>${roles(e.pri)}</span>`);
      if (e.burst) extra += `<div class="bf-kv"><span><i>爆炸效果</i>${burstTxt(e.burst)}</span></div>`;
      if (e.note) extra += `<div class="bf-raw"><span>游戏数据</span>${esc(e.note)}</div>`;
      if (e.twin) extra += `<div class="bf-twin">同名${E[e.twin].cat === 'buff' ? '增益' : '减益'}效果：<a href="${href(e.twin)}" data-tip="bf:${esc(e.twin)}">${esc(E[e.twin].n)}</a></div>`;
    } else if (e.cat === 'react') {
      if (e.dur != null) kv.push(`<span><i>持续</i>${e.dur} 秒</span>`);
      if (e.cap) kv.push(`<span><i>延长上限</i>${esc(e.cap)}</span>`);
      kv.push(`<span><i>前置</i>${e.pre ? rLink(e.pre) : '不需要'}</span>`);
      if (kids[e.n]) kv.push(`<span><i>之后可以接</i>${kids[e.n].map(rLink).join('、')}</span>`);
    }
    const d = e.cat === 'react' ? e.fx : dd.d;
    return `<article class="bf c-${e.cat}${en ? ' enemy' : ''}" data-key="${esc(e.key)}">
      <header class="bf-hd">${e.cat === 'tag' ? '' : icon(e)}<div class="bf-t"><h3>${esc(e.n)}</h3>${e.cat === 'tag' ? '' : `<div class="bf-tags">${tags.join('')}</div>`}</div>${big}</header>
      ${d ? `<p class="bf-d">${esc(d)}</p>` : ''}
      ${dd.tip ? `<p class="bf-tip"><b>用法</b>${esc(dd.tip)}</p>` : ''}
      ${kv.filter(Boolean).length ? `<div class="bf-kv">${kv.join('')}</div>` : ''}
      ${extra}${relHtml(e)}</article>`;
  };
  const ruleCard = ([t, d]) => `<div class="rule"><b>${esc(t)}</b>${esc(d)}</div>`;
  const group = (title, arr, note, cls) => arr.length ? `${title ? `<h2 class="bf-h">${title}<small>${arr.length}</small></h2>` : ''}${note ? `<p class="bf-note">${note}</p>` : ''}<div class="bf-grid${cls ? ' ' + cls : ''}">${arr.map(card).join('')}</div>` : '';
  const ENEMY_NOTE = '只在剧情或特殊战斗里出现，玩家的战技不会用到，了解一下即可。';
  const intro = tab => {
    if (tab === 'field') {
      const sk = chipRow('相关技能', FSK.skill.map(skillChip).concat(FSK.soulS.map(soulSkillChip))) + chipRow('相关饰品', FSK.acc.map(accChip));
      return `<div class="panel bf-intro"><div class="rule-grid">${(D.fieldRules || []).map(ruleCard).join('')}</div>${sk ? `<div class="bf-rel" style="margin-top:12px">${sk}</div>` : ''}</div>`;
    }
    if (tab === 'react') {
      const paths = []; const walk = (n, p) => { const ks = kids[n] || []; if (!ks.length) paths.push(p); ks.forEach(k => walk(k, p.concat(k))); };
      L.react.filter(r => !r.pre && kids[r.n]).forEach(r => walk(r.n, [r.n]));
      const solo = L.react.filter(r => !r.pre && !kids[r.n]).map(r => r.n);
      return `<div class="panel bf-intro"><div class="rule-grid">${(D.reactRules || []).map(ruleCard).join('')}</div>
        <div class="chain"><span class="rel-h">连击顺序</span>${paths.map(p => `<div class="chain-row">${p.map(rLink).join('<span class="ar">→</span>')}</div>`).join('')}
        ${solo.length ? `<div class="chain-row"><span class="mut small">随时可用：</span>${solo.map(rLink).join('')}</div>` : ''}</div></div>`;
    }
    if (tab === 'tag') return `<p class="bf-note">战技效果栏里除了增益、减益、领域和反应动作以外常见的词，按出现的战技列出。</p>`;
    return '';
  };

  /* ---------- tooltip and links used by other pages ---------- */
  const tip0 = X.tipHtml;
  X.tipHtml = spec => {
    if (!String(spec).startsWith('bf:')) return tip0(spec);
    const e = E[spec.slice(3)]; if (!e) return '';
    const dd = descOf(e), txt = e.cat === 'react' ? e.fx : dd.d || e.note || fill(e.raw, e.v, e.tick).s;
    return `<div class="tt-h">${icon(e, 30)}<div><b>${esc(e.n)}</b><small>${CAT_TAG[e.cat][1]}</small></div></div>${txt ? `<div class="tt-e">${esc(txt)}</div>` : ''}<div class="tt-f">点击查看详细说明和相关战技</div>`;
  };
  // effect text of an art with each known word linked to its explanation
  X.fxLinks = (effect, artName) => String(effect || '').split(/(\s+|\/)/).map(t => {
    if (!t.trim() || t === '/') return esc(t);
    const r = resolve(t); if (!r) return esc(t);
    const k = keyForArt(r.key, artName);
    return `<a class="fx-lnk" href="${href(k)}" data-tip="bf:${esc(k)}">${esc(t)}</a>`;
  }).join('');
  X.buffKey = w => { const r = resolve(w); return r ? r.key : null; };

  /* ---------- page ---------- */
  X.page('buffs', {
    title: '增益与减益',
    render(el, args, q) {
      let focus = q.k ? (E[q.k] ? q.k : X.buffKey(q.k)) : null;
      let tab = focus ? E[focus].cat : (CATS.some(c => c.k === q.t) ? q.t : 'buff');
      let text = q.q || '';
      el.innerHTML = X.ui.hdr('增益与减益', '战斗中的增益效果（Buff）、减益效果（Debuff）、领域、反应动作和战技上其他效果的详细说明。每个效果下面列出会附带它的战技、技能、灵魂骇入技能和饰品，点击可以跳过去；在「战技与技能」页点效果文字也能跳回这里。数值来自 xenoblade3.cn。') +
        `<details class="panel bf-rules" id="rules"${X.store.get('bfRules', true) ? ' open' : ''}><summary>基本规则<span class="mut small">效果值、持续时间、成功率怎么算</span></summary><div class="rule-grid">${(D.rules || []).map(ruleCard).join('')}</div></details>
        <div class="filters bf-filters"><div id="tbw"></div><input class="inp" id="bq" placeholder="效果 / 战技 / 技能名" style="width:220px" value="${esc(text)}"><span class="mut small" id="cnt"></span></div>
        <div id="bfb"></div>`;
      el.querySelector('#rules').addEventListener('toggle', e => X.store.set('bfRules', e.target.open));
      const body = el.querySelector('#bfb');
      const sync = () => {
        const qs = [tab !== 'buff' ? 't=' + tab : '', text ? 'q=' + enc(text) : ''].filter(Boolean).join('&');
        history.replaceState(history.state, '', '#/buffs' + (qs ? '?' + qs : ''));
      };
      const draw = () => {
        const t = text.trim().toLowerCase(), hit = e => !t || e.hay.includes(t);
        const n = {}; CATS.forEach(c => { n[c.k] = L[c.k].filter(hit).length; });
        if (t && !n[tab]) { const c = CATS.find(c => n[c.k]); if (c) tab = c.k; }
        el.querySelector('#tbw').innerHTML = X.ui.tabs(CATS.map(c => ({ k: c.k, label: c.label, n: n[c.k] })), tab, k => { tab = k; focus = null; draw(); sync(); });
        const items = L[tab].filter(hit);
        el.querySelector('#cnt').textContent = t ? `找到 ${items.length} 条` : '';
        let h = intro(tab);
        if (tab === 'buff') h += group('', items.filter(e => !onlyEnemy(e))) + group('敌人 / 剧情专用', items.filter(onlyEnemy), ENEMY_NOTE);
        else if (tab === 'debuff') h += group('物理类', items.filter(e => e.sub === 'p' && !onlyEnemy(e))) + group('以太类', items.filter(e => e.sub === 'e' && !onlyEnemy(e))) + group('敌人 / 剧情专用', items.filter(onlyEnemy), ENEMY_NOTE);
        else h += group('', items, '', tab === 'tag' ? 'tags' : '');
        body.innerHTML = items.length ? h : intro(tab) + X.ui.empty('没有符合条件的效果');
        if (focus) {
          const c = body.querySelector(`[data-key="${CSS.escape(focus)}"]`);
          if (c) { c.classList.add('hl'); requestAnimationFrame(() => c.scrollIntoView({ block: 'center' })); }
        }
      };
      el.querySelector('#bq').oninput = e => { text = e.target.value; focus = null; draw(); sync(); };
      body.addEventListener('click', e => {
        const b = e.target.closest('[data-more]'); if (!b) return;
        b.closest('.chips').classList.add('all'); b.remove();
      });
      draw();
    }
  });
})();

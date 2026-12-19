/* XB3 Guide — class planner.
   Picks a class for each of the six and a hero so that, in this order:
   prefer 10 before awakened 20, with flexible substitutions to eliminate duplicate classes, everyone gains unlock progress toward a new class,
   the six split 2 attackers / 2 defenders / 2 healers, the hero teaches the most people, the hero fills a missing role,
   the six use different classes.
   Unlock rule (Xeno Series Wiki, Class (XC3)): per defeated enemy, a character gains progress toward a class they lack
   = 100 if the hero of that class is in the party + 50 for every playable character using that class.
   Aptitude (S–D) only changes how fast class rank rises. */
(function () {
  'use strict';
  const X = window.XB3, I = X.idx, esc = X.esc, enc = encodeURIComponent;
  if (X.fr) return;
  const M6 = X.MAIN6;
  const BASE = { '剑斗士': '诺亚', '疾风士': '弥央', '医护铳兵': '优妮', '战术士': '泰恩', '重装卫士': '兰兹', '破碎士': '圣奈' };
  const APT = { S: 5, A: 4, B: 3, C: 2, D: 1 };
  const RNAME = { 1: '防卫者', 2: '攻击者', 3: '治疗者' }, RSHORT = { 1: '防', 2: '攻', 3: '回复' };
  const ROLE_ORDER = [2, 1, 3];
  const ord = c => (I.unlock[c.name] || { n: 99 }).n;
  const CL = X.classes.filter(c => !c.isFr).sort((a, b) => ord(a) - ord(b));
  const learnable = c => !!(c.affinity && c.affinity.length);        // the six can learn it (hero-only classes have no aptitude row)
  // In-game Class Selection → Chronological, read left to right. The story
  // guide has a different unlock order. Never sort CL or change solver ties.
  const gameSlot = new Map([
    '剑斗士 疾风士 医护铳兵 战术士 重装卫士 破碎士 闪光击剑士',
    '战地医护员 守卫指挥官 炼世士 雅姆匠人 全金属猎豹 战略士 幻弓士',
    '孤独流浪者 攻骑士 失落尖兵 星辉士 灵魂骇客 武术家 雅乐士',
    '武翔士 机械刺客 命巫女 皇家召唤师 诺彭勇者 宝石巧匠 光剑士'
  ].join(' ').split(' ').map((name, i) => [name, i + 1]));
  const bySlot = (a, b) => (gameSlot.get(a.name) ?? Infinity) - (gameSlot.get(b.name) ?? Infinity) || ord(a) - ord(b);
  const byRole = (a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) || ord(a) - ord(b);
  const slotLabel = c => String(gameSlot.get(c.name) || '–').padStart(2, '0');
  const inGame = CL.filter(learnable).sort(bySlot);
  const heroOnly = CL.filter(c => !learnable(c));
  const orderKey = 'planOrder';
  const readOrder = () => X.store.get(orderKey,'game') === 'game' ? 'game' : 'role';
  const heroOf = c => BASE[c.name] ? null : (c.hero && c.hero.name) || null;
  const pc = m => { let n = 0; while (m) { n += m & 1; m >>= 1; } return n; };
  const aptL = (c, w) => ((c && c.affinity || []).find(a => a.name === w) || {}).letter || '';
  const names = m => M6.filter((w, i) => m & (1 << i));
  const rkey = r => (X.ROLE[r] || {}).key || '';
  const lockSvg = on => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="${on ? 'M8 11V7a4 4 0 0 1 8 0v4' : 'M8 11V7a4 4 0 0 1 7.5-2'}"/></svg>`;

  /* ---------- saved state ---------- */
  const load = () => {
    const s = X.store.get('plan', null) || {};
    if (!s.team) { s.team = {}; for (const k in BASE) s.team[k] = 1; }
    if (!s.rk) { s.rk = {}; for (const k in BASE) s.rk[k] = { [BASE[k]]: 1 }; }
    s.wake = s.wake || {}; s.cur = s.cur || {}; s.pin = s.pin || {}; s.mode = s.mode || 'keep';
    return s;
  };
  // Both entry points read and write the existing plan. Never overwrite an
  // actual rank when lowering its cap. A shared event counts as a single unlock.
  const pair = ['闪光击剑士', '武翔士'];
  const linked = k => pair.includes(k) ? pair : [k];
  const cap = (s, k) => linked(k).some(n => s.wake[n]) ? 20 : 10;
  const awaken = (s, k, done) => {
    for (const n of linked(k)) {
      if (done) { s.wake[n] = 1; s.team[n] = 1; }
      else delete s.wake[n];
    }
  };
  const rank = (s, k, w) => Math.min((s.rk[k] || {})[w] || 0, cap(s, k));
  const isLearning = (s, k, w, goal) => {
    const r = rank(s, k, w);
    return r > 0 && r < Math.min(goal, cap(s, k));
  };
  const setRank = (s, k, w, r) => { (s.rk[k] = s.rk[k] || {})[w] = r; };

  // Totals cover every enabled, learnable class in both phases. Only the
  // milestone counts and eligible boost targets depend on the current phase.
  const BOOST_GAP = 8;
  function progress(s, classes, members = M6) {
    const first = classes.some(c => members.some(w => rank(s, c.name, w) < 10));
    const awake = classes.filter(c => cap(s, c.name) === 20);
    const goal = first || !awake.length ? 10 : 20;
    const pool = goal === 10 ? classes : awake;
    const total = classes.reduce((sum, c) => sum + cap(s, c.name), 0);
    const people = members.map(w => {
      const score = classes.reduce((sum, c) => sum + rank(s, c.name, w), 0);
      let done = 0, locked = 0;
      const ready = [];
      for (const c of pool) {
        const k = c.name, r = rank(s, k, w);
        if (r >= goal) done++;
        else if (!r) locked++;
        else ready.push({ w, k, r, apt: aptL(c, w), goal });
      }
      // Prefer the slower class to train. At equal aptitude, catch up more
      // ranks in one go, then use the normal unlock order for stable ties.
      ready.sort((a, b) => APT[a.apt] - APT[b.apt] || a.r - b.r || ord(I.cls[a.k]) - ord(I.cls[b.k]));
      return { w, score, done, locked, best: ready[0] };
    });
    const sorted = people.slice().sort((a, b) => a.score - b.score || a.done - b.done);
    const mid = (sorted.length - 1) / 2;
    const median = (sorted[Math.floor(mid)].score + sorted[Math.ceil(mid)].score) / 2;
    for (const p of people) p.gap = median - p.score;
    const behind = sorted.filter(p => p.gap >= BOOST_GAP);
    const pick = behind.find(p => p.best);
    const count = pool.length;
    const remaining = people.reduce((n, p) => n + count - p.done, 0);
    return { goal, count, total, people, median, remaining, lagging: behind[0],
      boost: pick ? { ...pick.best, gap: pick.gap } : null };
  }

  X.plan = { load, cap, rank, awaken, linked };

  /* ---------- solver ---------- */
  function solve(s, lucky = false) {
    const team = CL.filter(c => s.team[c.name]);
    const lc = team.filter(learnable);
    const stage = progress(s, lc, lucky ? M6.slice(1) : M6);
    const lack = {};                                   // bit i: M6[i] has not learned the class yet
    for (const c of lc) { let m = 0; M6.forEach((w, i) => { if (!rank(s, c.name, w)) m |= 1 << i; }); lack[c.name] = m; }
    const keepMode = s.mode === 'keep';
    const NONE = { c: null, k: null, role: 0, learn: 0, apt: 0, rk: 0, keep: 0, teach: 0 };
    // Build the ordinary team first. Keep the other trainable classes for a
    // second pass on repeated slots, including people in an adopted team.
    const options = M6.map(w => lc.filter(c => rank(s, c.name, w) >= 1).map(c => {
      const k = c.name, rk = rank(s, k, w);
      const early = stage.goal === 10 && rk >= 10 && rk < cap(s, k);
      return { c, k, role: c.role, learn: +isLearning(s, k, w, stage.goal), early,
        apt: APT[aptL(c, w)] || 0, rk, keep: +(s.cur[w] === k), teach: lack[k] };
    }));
    const advance = x => ({ ...x, learn: 1, goal: 20 });
    // A companion with no remaining known R1–9 option can still train an
    // awakened class while others work toward R10 or unlock missing classes.
    if (lucky) options.forEach((list,i) => {
      if (i && !list.some(x => x.learn)) options[i] = list.map(x => x.early ? advance(x) : x);
    });
    const cands = options.map((all, i) => {
      if (!all.length) return [NONE];
      const pin = all.find(x => x.k === s.pin[M6[i]]);
      if (pin) return [pin.early ? advance(pin) : pin];
      const cur = keepMode && all.find(x => x.keep && x.learn);
      if (cur) return [cur];
      const lr = all.filter(x => x.learn), pool = lr.length ? lr : all;
      const out = [];
      for (const r of [1, 2, 3]) {   // per role: the two that teach the most people + the best aptitude
        const p = pool.filter(x => x.role === r);
        const byTeach = p.slice().sort((a, b) => pc(b.teach) - pc(a.teach) || b.apt - a.apt || b.keep - a.keep || b.rk - a.rk);
        const byApt = p.slice().sort((a, b) => b.apt - a.apt || b.keep - a.keep || pc(b.teach) - pc(a.teach) || b.rk - a.rk);
        const sel = byTeach.slice(0, 2); for (const x of byApt) { if (sel.length >= 3) break; if (!sel.includes(x)) sel.push(x); }
        out.push(...sel);
      }
      return out;
    });
    let heroes = team.filter(heroOf).map(c => ({ c, n: heroOf(c), k: c.name, role: c.role, lack: lack[c.name] || 0, keep: s.cur.hero === heroOf(c) ? 1 : 0 }));
    if (s.pin.hero) { const h = heroes.find(h => h.n === s.pin.hero); if (h) heroes = [h]; }
    if (!heroes.length) heroes = [{ c: null, n: null, k: null, role: 0, lack: 0, keep: 0 }];

    const dTeam = (cnt, role) => [1, 2, 3].reduce((t, r) => t + Math.max(0, 2 - cnt[r] - (role === r ? 1 : 0)), 0);
    const memo = new Map();
    const heroFor = (teach, cnt) => {      // with the six fixed, rank heroes in both orders
      const key = teach * 1000 + cnt[1] * 100 + cnt[2] * 10 + cnt[3];
      let r = memo.get(key); if (r) return r;
      let hm = null, hmS = -1, hf = null, hfS = -1;
      for (const h of heroes) {
        const nU = pc(teach | h.lack), uH = pc(h.lack), dT = dTeam(cnt, h.role);
        const sm = ((nU * 7 + uH) * 7 + (6 - dT)) * 2 + h.keep;
        const sf = (((6 - dT) * 7 + nU) * 7 + uH) * 2 + h.keep;
        if (sm > hmS) { hmS = sm; hm = { h, nU, uH, dT }; }
        if (sf > hfS) { hfS = sf; hf = { h, nU, uH, dT }; }
      }
      r = { hm, hf }; memo.set(key, r); return r;
    };
    const pick = new Array(6), cnt = { 1: 0, 2: 0, 3: 0 };
    let bm = null, bf = null;
    const rec = (i, learnN, apt, rk, keep, teach, p3) => {
      if (i === 6) {
        const { hm, hf } = heroFor(teach, cnt);
        const dm = (cnt[1] < 2 ? 2 - cnt[1] : 0) + (cnt[2] < 2 ? 2 - cnt[2] : 0) + (cnt[3] < 2 ? 2 - cnt[3] : 0);
        let v = 0;
        for (let a = 0; a < 6; a++) { const k = pick[a].k; if (!k) continue; let d = false; for (let b = 0; b < a; b++) if (pick[b].k === k) { d = true; break; } if (!d) v++; }
        // composite keys, most important digit first. Different classes (v) rank right after the hero rules and
        // before the unlock-point total: a second user of a class only speeds up someone's unlock, it doesn't start one.
        // Radices: 7 ×5, 8 for v, then 43 · 31 · 8 · 121 = 1290344 for the tail.
        const sM = (((((learnN * 7 + hm.nU) * 7 + (6 - dm)) * 7 + hm.uH) * 7 + (6 - hm.dT)) * 8 + v) * 1290344 + (((p3 + 2 * hm.uH) * 31 + apt) * 8 + keep + hm.h.keep) * 121 + rk;
        const sF = (((((learnN * 7 + (6 - dm)) * 7 + (6 - hf.dT)) * 7 + hf.nU) * 7 + hf.uH) * 8 + v) * 1290344 + (((p3 + 2 * hf.uH) * 31 + apt) * 8 + keep + hf.h.keep) * 121 + rk;
        if (!bm || sM > bm.s) bm = { s: sM, picks: pick.slice(), hero: hm.h };
        if (!bf || sF > bf.s) bf = { s: sF, picks: pick.slice(), hero: hf.h };
        return;
      }
      for (const x of cands[i]) {
        pick[i] = x; if (x.role) cnt[x.role]++;
        rec(i + 1, learnN + x.learn, apt + x.apt, rk + x.rk, keep + x.keep, teach | x.teach, p3 + pc(x.teach));
        if (x.role) cnt[x.role]--;
      }
    };
    rec(0, 0, 0, 0, 0, 0, 0);
    // Assign unused classes to duplicate slots, retaining one of each original
    // class. Process each new class once so two groups cannot both claim it.
    const diversify = (base, fill) => {
      const groups = new Map(), roles = [0, 0, 0, 0];
      let teach = 0;
      base.picks.forEach((x, i) => {
        if (x.k) groups.set(x.k, (groups.get(x.k) || 0) | (1 << i));
        roles[x.role]++;
        teach |= x.teach;
      });
      const movable = base.picks.map((x, i) =>
        x.k && pc(groups.get(x.k)) > 1 && s.pin[M6[i]] !== x.k);
      if (!movable.some(Boolean)) return base;
      const stats = a => {
        const dm = [1, 2, 3].reduce((d, r) => d + Math.max(0, 2 - a.roles[r]), 0);
        return { dm, h: heroFor(a.teach, a.roles)[fill ? 'hf' : 'hm'] };
      };
      const start = { mask: 0, roles, teach, picks: base.picks, early: 0, tie: 0 };
      const before = stats(start);
      let states = new Map([[0, start]]);
      // For equal changed slots, role counts and unlocks, keep just the
      // preferred assignment. This bounds work even with 28 unlocked classes.
      for (const c of lc) {
        if (groups.has(c.name)) continue;
        const next = new Map(states);
        for (let i = 0; i < M6.length; i++) {
          if (!movable[i]) continue;
          const x = options[i].find(o => o.k === c.name);
          if (!x || !(x.learn || x.early)) continue;
          const old = base.picks[i], group = groups.get(old.k), bit = 1 << i;
          for (const a of states.values()) {
            const mask = a.mask | bit;
            if ((a.mask & bit) || (mask & group) === group) continue;
            const roles = a.roles.slice();
            roles[old.role]--; roles[x.role]++;
            const teach = a.teach | x.teach;
            const early = a.early + Number(x.early);
            const tie = a.tie + ((keepMode ? x.keep - old.keep : 0) * 31 + x.apt - old.apt) * 121 + x.rk - old.rk;
            const key = ((mask * 7 + roles[1]) * 7 + roles[2]) * 64 + teach;
            const prev = next.get(key);
            if (prev && (prev.early < early || (prev.early === early && prev.tie >= tie))) continue;
            const picks = a.picks.slice();
            picks[i] = { ...(x.early ? advance(x) : x), from: old.k };
            next.set(key, { mask, roles, teach, picks, early, tie });
          }
        }
        states = next;
      }
      let best = base, bestScore = -Infinity;
      for (const a of states.values()) {
        if (!a.mask) continue;
        const { dm, h } = stats(a);
        if (h.nU < before.h.nU || dm > before.dm || h.dT > before.h.dT) continue;
        // Maximize distinct classes, then minimize exceptions to the rank 10
        // goal, then improve role coverage, continuity, aptitude and rank.
        const score = (((pc(a.mask) * 7 - a.early) * 7 - dm) * 7 - h.dT) * (7 * 31 * 121) + a.tie;
        if (score > bestScore) {
          bestScore = score;
          best = { picks: a.picks, hero: h.h };
        }
      }
      return best;
    };
    const combo = X.combo.create(s, team, options, heroes, keepMode, lucky);
    const full = (p, fill) => {
      const base = diversify(p, fill);
      const arranged = combo ? combo.fit(base, fill) : base;
      return describe(s, arranged, lack, stage.goal);
    };
    const main = full(bm, false), fill = full(bf, true);
    // every hero ranked for the chosen six (shown as a list to pick from)
    const used = main.mem.map(m => m.k).filter(Boolean);
    const teachA = main.mem.reduce((t, m) => t | (m.k ? lack[m.k] : 0), 0);
    const cntA = { 1: 0, 2: 0, 3: 0 }; main.mem.forEach(m => { if (m.role) cntA[m.role]++; });
    const missing = [1, 2, 3].filter(r => cntA[r] < 2);
    const heroList = team.filter(heroOf).map(c => {
      const l = lack[c.name] || 0;
      return { n: heroOf(c), k: c.name, role: c.role, steps: combo?.heroSteps(c) || [], lack: l, nU: pc(teachA | l), fills: missing.includes(c.role), dup: used.includes(c.name) };
    }).sort((a, b) => b.nU - a.nU || pc(b.lack) - pc(a.lack) || b.fills - a.fills || ord(I.cls[a.k]) - ord(I.cls[b.k]));
    return { main, fill, heroList, lack, stage };
  }

  // Lucky Seven owns only the temporary Noah slot. Ordinary pins and the
  // adopted team stay in the class planner, including Noah's original pin.
  X.plan.lucky = (s, k, cur) => solve({
    ...s, pin: { ...s.pin, 诺亚:k }, ...(cur ? {cur, mode:'keep'} : {})
  }, true);

  // turn a raw pick into what the page shows: who learns what, who unlocks what and from whom
  function describe(s, p, lack, goal) {
    const users = {};
    p.picks.forEach((x, i) => { if (x.k) (users[x.k] = users[x.k] || []).push(M6[i]); });
    const hk = p.hero && p.hero.k;
    const mem = p.picks.map((x, i) => {
      const w = M6[i];
      const ul = [];
      const seen = new Set();
      for (const k of [...Object.keys(users), hk].filter(Boolean)) {
        if (seen.has(k) || !lack[k] || !(lack[k] & (1 << i))) continue; seen.add(k);
        const pts = (k === hk ? 100 : 0) + 50 * (users[k] || []).length;
        ul.push({ k, pts, from: [...(k === hk ? [p.hero.n] : []), ...(users[k] || [])] });
      }
      ul.sort((a, b) => b.pts - a.pts);
      return { w, k: x.k, c: x.c, role: x.role, rk: x.k ? rank(s, x.k, w) : 0, cap: x.k ? cap(s, x.k) : 10, learn: !!x.learn, goal: x.goal || goal, from: users[x.from] ? x.from : null, comboFrom:x.comboFrom, apt: aptL(x.c, w), teach: x.k ? names(lack[x.k]) : [], ul };
    });
    const cnt = { 1: 0, 2: 0, 3: 0 }; mem.forEach(m => { if (m.role) cnt[m.role]++; });
    const hero = p.hero && p.hero.n ? { n: p.hero.n, k: hk, c: I.cls[hk], role: p.hero.role, teach: names(p.hero.lack), learnable: !!p.hero.lack || learnable(I.cls[hk]) } : null;
    const tc = Object.assign({}, cnt); if (hero) tc[hero.role]++;
    return { mem, hero, cnt, tc, combo:p.combo, variety: Object.keys(users).length, learnN: mem.filter(m => m.learn).length, nU: mem.filter(m => m.ul.length).length,
      dm: [1, 2, 3].reduce((t, r) => t + Math.max(0, 2 - cnt[r]), 0), dT: [1, 2, 3].reduce((t, r) => t + Math.max(0, 2 - tc[r]), 0) };
  }
  const sameTeam = (a, b) => a.mem.every((m, i) => m.k === b.mem[i].k) && (a.hero && a.hero.n) === (b.hero && b.hero.n);

  /* ---------- page ---------- */
  const TABS = on => `<div class="ptabs"><a href="#/builds" class="${on === 'plan' ? 'on' : ''}">职阶规划</a><a href="#/builds/${esc(X.stage())}" class="${on === 'ref' ? 'on' : ''}">参考配置（按章节）</a><a href="#/lucky">幸运七</a><a href="#/challenge">挑战之地</a><a href="#/awakening">英雄觉醒</a>${on === 'plan' ? '<div class="rg-links"><button id="pl-quick">单人录入 ↓</button><button id="pl-overview">六人总览 ↓</button></div>' : ''}</div>`;
  const preset = X.pages.builds;
  X.page('builds', {
    title: a => a && a[0] ? '参考配置' : '职阶规划',
    render(el, args, q) {
      if (args[0]) { preset.render(el, args, q); el.firstElementChild.insertAdjacentHTML('afterend', TABS('ref')); return; }
      planner(el, q);
    }
  });

  function planner(el, q) {
    const savedPerson = X.store.get('planPerson');
    let person = [q.who, savedPerson, M6[0]].find(w => M6.includes(w));
    let view = 'edit', mark = q.rank || '', recent = null;
    let s = load(), R = null, showAllHeroes = false, undo = null, comboFocus = null;
    let order = readOrder();
    const orderSwitch = area => `<div class="pl-order" role="group" data-order-area="${area}" aria-label="职阶排序">
      <button type="button" data-pl-order="role" aria-pressed="${order==='role'}" title="按攻击者、防卫者、治疗者分组">按定位</button>
      <button type="button" data-pl-order="game" aria-pressed="${order==='game'}" title="按游戏内的获得顺序排列，追加职阶在最后三格">获得顺序</button>
    </div>`;
    el.innerHTML = X.ui.hdr('职阶规划', '优先练到 10 级，尽量避免重复。选择连击路线后，会按实际职阶等级搭配战技，必要时调整职阶和英雄。') + TABS('plan') +
      `<div id="pl-boost" class="panel" aria-label="直接提升"></div>
      <div id="pl-res"></div>
      <h2 class="sec">① 队伍已解锁的职阶<small>英雄加入后就勾上，不用按顺序</small></h2><div class="panel" id="pl-team"></div>
      <h2 class="sec">② 每个人的职阶等级<small>觉醒状态与<a href="#/awakening">英雄觉醒清单</a>同步</small></h2>
      <section id="pl-rk" aria-label="每个人的职阶等级"></section>
      <h2 class="sec">怎么算的</h2><div class="panel pl-rules">
        <p><b>战技连击</b>　猛击走破防 → 倒地 → 浮空 → 猛击。爆裂走破防 → 倒地 → 眩晕 → 爆裂。优先配齐四环和 3 人破防，兼顾练级、定位和职阶种数，再争取第 4 人破防和第 2 人倒地。每人每环只计一次。缺招时可能用已练满的职阶补位，点击缺少的环节可以查来源。选择「仅练级」可恢复原规划。</p>
        <p>职阶战技看当前职阶，大师战技看这个人已学会的另一阵营职阶，按队伍等级分配 1～3 格。天赋战技单占一格，跨职阶需要来源达到 20 级。英雄只用自己的招式，灵魂骇客按<a href="#/soul">灵魂骇入清单</a>计算。不计特殊剧情招式与衔尾蛇。请在游戏中按卡片装备，实际触发还取决于站位、填充和队友出招。</p>
        <p><b>职阶总等级</b>　把已勾选、主角能学的职阶等级相加。未学会计 0 级，练到 15 级就计 15 级。总上限按未觉醒每职阶 10 级、已觉醒每职阶 20 级相加。切换练级目标时，总等级继续累计。</p>
        <p><b>直接提升</b>　将六人的总等级从低到高排列，取中间两人的平均值作为中位数。达标数和可直升职阶按当前目标统计，先补齐全员 10 级，再提升已觉醒职阶至 20 级。</p>
        <p>落后中位数至少 ${BOOST_GAP} 级时，从有可提升职阶的人中选总等级最低的一人。优先推荐契合度低的职阶，契合度相同就选等级更低的。未学会的职阶先解锁。请在游戏中确认花费并完成提升后，再来手册记录等级。</p>
        <p><b>解锁进度</b>：每击败一个敌人，还没学会某职阶的人会得到解锁进度：该职阶的英雄在队伍里 <b>+100</b>，每有一名主角正在用这个职阶 <b>+50</b>。比自己低 6 级以上的敌人不算。契合度（S～D）只影响职阶等级涨得快不快，不影响解锁。</p>
        <p><b>自动配队</b>　先选未到 10 级的职阶，尽量让六人都在练级、解锁新职阶，并凑齐 2 攻 2 防 2 回复。英雄优先帮更多人解锁职阶，需要时另列补齐定位的备选。</p>
        <p><b>减少重复</b>　如果主角有重复职阶，先尝试换成其他未到 10 级的职阶，也可以换成已觉醒、当前 10～19 级的职阶。每个原职阶至少保留一人，不减少解锁人数或牺牲定位。能排出同样多种职阶时，优先让更多人练到 10 级。「直接提升」仍先补齐全员 10 级。</p>
        <p><b>尽量保留原职阶</b>　优先保留已采用且还没练完的职阶，遇到重复时可以调整。<b>全队重新安排</b>会重新选择所有未锁定的职阶。手动锁定（${lockSvg(true)}）优先于自动配队，手动换职阶或英雄也会锁定。记录到个人目标后自动解除对应职阶的锁定。</p>
        <p class="mut small">规则来源：Xeno Series Wiki「Class (XC3)」。</p></div>`;
    const $ = id => el.querySelector(id);
    const commit = (receipt = null, change = null) => {
      recent = change;
      undo = receipt;
      if (!X.store.set('plan', s)) { s = load(); undo = recent = null; }
      draw(); X.refreshWakeCount?.();
    };
    const adopt = r => { s.cur = {}; r.mem.forEach(m => { if (m.k) s.cur[m.w] = m.k; }); if (r.hero) s.cur.hero = r.hero.n; };

    // "change to…" pickers: choosing one locks that class (or hero) and the rest is recalculated around it
    function swapOptions(list, option) {
      if (order === 'game') return list.slice().sort(bySlot).map(option).join('');
      return ROLE_ORDER.map(role => {
        const group = list.filter(c => c.role === role);
        return group.length ? `<optgroup label="${RNAME[role]}">${group.map(option).join('')}</optgroup>` : '';
      }).join('');
    }
    const swapSel = m => {
      const own = CL.filter(c => s.team[c.name] && learnable(c) && rank(s, c.name, m.w) >= 1);
      if (!own.length) return '';
      return `<select class="pm-swap" data-swap="${esc(m.w)}" title="手动换成其他职阶，其他人会围绕它重新计算"><option value="">${s.pin[m.w] ? '恢复自动推荐' : '改成其他职阶…'}</option>${swapOptions(own, c => `<option value="${esc(c.name)}"${c.name === m.k ? ' disabled' : ''}>${esc(c.name)}　${rank(s, c.name, m.w)}/${cap(s, c.name)}${isLearning(s, c.name, m.w, R.stage.goal) ? '' : rank(s, c.name, m.w) < cap(s, c.name) ? ' 可练到 20' : ' 已练满'}${aptL(c, m.w) ? ' · ' + aptL(c, m.w) : ''}${c.name === m.k ? '（当前）' : ''}</option>`)}</select>`;
    };
    const heroSel = h => {
      const hs = CL.filter(c => s.team[c.name] && heroOf(c));
      if (hs.length < 2 && !s.pin.hero) return '';
      return `<select class="pm-swap" data-swap="hero" title="手动换英雄"><option value="">${s.pin.hero ? '恢复自动推荐' : '换其他英雄…'}</option>${swapOptions(hs, c => `<option value="${esc(heroOf(c))}"${heroOf(c) === h.n ? ' disabled' : ''}>${esc(heroOf(c))}　${esc(c.name)}${heroOf(c) === h.n ? '（当前）' : ''}</option>`)}</select>`;
    };
    const memCard = (m, r) => {
      const cur = s.cur[m.w], pinned = !!s.pin[m.w];
      const chg = !m.k ? '' : !cur ? '' : cur === m.k ? '<span class="tag">继续</span>' : `<span class="tag warn">换职阶</span><span class="mut small">原 ${esc(cur)}</span>`;
      return `<div class="pm r-${rkey(m.role)}${cur && m.k && cur !== m.k ? ' chg' : ''}${pinned ? ' pinned' : ''}">
        <div class="pm-hd">${X.avatar(m.w, 38)}<div class="pm-n"><b>${esc(m.w)}</b><div class="row">${chg}${pinned ? '<span class="tag pinned">已锁定</span>' : ''}</div></div>
          ${m.k ? `<button class="pm-pin${pinned ? ' on' : ''}" data-pin="${esc(m.w)}" title="${pinned ? '已锁定，点击解除' : '锁定这个职阶，重新计算时不换'}">${lockSvg(pinned)}</button>` : ''}</div>
        ${m.k ? `<div class="pm-cls">${X.chip.cls(m.k, 26)}${swapSel(m)}</div>
        <div class="row small" style="gap:6px">${m.role ? `<span class="tag ${rkey(m.role)}">${RNAME[m.role]}</span>` : ''}${m.apt ? `<span class="mut">契合度</span>${X.ui.letter(m.apt)}` : ''}</div>
        <div class="pm-rk"><span class="mut small">等级</span>${rkSel(m.k, m.w)}<span class="num mut">/ ${m.cap}</span>${m.learn ? '<span class="tag ok">练级中</span>' : m.rk >= m.cap ? '<span class="tag ok">已练满</span>' : '<span class="tag">10 级已达标</span>'}
          ${m.learn ? `<button class="btn sm" data-max="${esc(m.k)}|${esc(m.w)}" title="记录到个人目标并重新配队">记到 ${m.goal} 级</button>` : ''}</div>
        ${m.comboFrom ? `<div class="cb-adjust">连击补位 · ${m.learn ? '替换「'+esc(m.comboFrom)+'」' : '此职阶已练满'}</div>` : ''}
        ${X.combo.card(r, M6.indexOf(m.w))}
        ${m.from ? `<div class="small pm-flex">避免重复「${esc(m.from)}」${m.goal > R.stage.goal ? '，先练到 20 级' : ''}</div>` : ''}
        ${m.ul.length ? `<div class="pm-ul"><span class="mut small">正在解锁</span>${m.ul.map(u => `<span class="pm-u" title="来自 ${esc(u.from.join('、'))}">${esc(u.k)}<b class="num">+${u.pts}</b></span>`).join('')}</div>` : '<div class="pm-ul mut small">没有在解锁新职阶</div>'}
        ${m.teach.length ? `<div class="small mut pm-t">带 ${esc(m.teach.join('、'))} 解锁 ${esc(m.k)}</div>` : ''}`
        : `<div class="mut small" style="margin-top:8px">还没有可用的职阶，请在下方「单人录入」里填等级。</div>${swapSel(m)}`}
      </div>`;
    };
    const heroCard = (h, r) => {
      if (!h) return `<div class="pm hero"><div class="mut small">还没有勾选任何英雄。</div></div>`;
      const pinned = !!s.pin.hero, cur = s.cur.hero;
      return `<div class="pm hero r-${rkey(h.role)}${cur && cur !== h.n ? ' chg' : ''}${pinned ? ' pinned' : ''}">
        <div class="pm-hd">${X.avatar(h.n, 38)}<div class="pm-n"><b><a href="${X.link.chara(h.n)}" style="color:inherit">${esc(h.n)}</a></b><div class="row"><span class="tag ns2">英雄</span>${pinned ? '<span class="tag pinned">已锁定</span>' : ''}${cur && cur !== h.n ? `<span class="tag warn">换英雄</span><span class="mut small">原 ${esc(cur)}</span>` : cur ? '<span class="tag">继续</span>' : ''}</div></div>
          <button class="pm-pin${pinned ? ' on' : ''}" data-pin="hero" title="${pinned ? '已锁定，点击解除' : '锁定这位英雄'}">${lockSvg(pinned)}</button></div>
        <div class="pm-cls">${X.chip.cls(h.k, 26)}${heroSel(h)}</div>
        <div class="row small" style="gap:6px"><span class="tag ${rkey(h.role)}">${RNAME[h.role]}</span></div>
        ${X.combo.card(r, 6)}
        ${h.teach.length ? `<div class="pm-ul"><span class="mut small">带</span><b>${esc(h.teach.join('、'))}</b><span class="mut small">解锁 ${esc(h.k)}（每人 +100）</span></div>` : `<div class="pm-ul mut small">${r.combo?.members[6].length ? '协助连击 · ' + r.combo.members[6].map(a=>a.step).join(' / ') : learnable(h.c) ? '全员已学会该职阶' : '英雄专属职阶'}</div>`}
      </div>`;
    };
    const sum = r => `<div class="pl-sum">
        <div><b class="num${r.learnN === 6 ? ' ok' : ''}">${r.learnN}</b><span>/ 6 在练级</span></div>
        <div><b class="num${r.nU === 6 ? ' ok' : ''}">${r.nU}</b><span>/ 6 在解锁新职阶</span></div>
        <div class="pl-roles"><span class="tag ${r.variety === 6 ? 'ok' : ''}">${r.variety} 种职阶</span>${ROLE_ORDER.map(k => `<span class="tag ${rkey(k)}">${RSHORT[k]} ${r.cnt[k]}${r.hero && r.hero.role === k ? '<i>+英雄</i>' : ''}</span>`).join('')}${r.dm === 0 ? '<span class="tag ok">主角 2/2/2</span>' : r.dT === 0 ? '<span class="tag ok">英雄补齐</span>' : '<span class="tag warn">定位不全</span>'}</div>
      </div>`;
    const rkSel = (k, w) => {
      const c = cap(s, k), v = rank(s, k, w);
      const target = R.main.mem.find(m => m.w === w && m.k === k)?.goal || R.stage.goal;
      const st = !v ? 'no' : v >= c ? 'max' : v >= target ? 'goal' : 'lv';
      return `<select class="pl-sel st-${st}" aria-label="${esc(w)}的${esc(k)}等级" title="选择等级，选「未学会」可清空" data-rk="${esc(k)}|${esc(w)}">${Array.from({ length: c + 1 }, (_, i) => i).map(x => `<option value="${x}"${x === v ? ' selected' : ''}>${x ? x : '未学会'}</option>`).join('')}</select>`;
    };

    const drawBoost = ({ goal, count, total, people, median, remaining, lagging, boost: b }) => {
      const status = !count ? '请先勾选队伍已解锁的职阶' : !remaining
        ? goal === 10 ? '全员已达 10 级，觉醒后可继续练到 20 级' : '已觉醒职阶全部练满'
        : lagging?.locked ? `${lagging.w} 落后 ${lagging.gap} 级，缺的职阶还没学会，请先解锁`
        : lagging ? `${lagging.w} 总等级落后 ${lagging.gap} 级，已达到当前阶段目标。先等其他队员补齐 10 级。`
        : '六人进度接近，先留着诺彭币和挑战区货币。';
      $('#pl-boost').innerHTML = `<div class="boost-head row">
        <h2>直接提升</h2>
        <span class="tag ${remaining ? 'keves' : 'ok'}">${goal === 10 ? '全职阶' : '已觉醒职阶'} · ${goal} 级</span>
        ${count ? `<span class="boost-note">全队达标 ${count * 6 - remaining} / ${count * 6}</span>` : ''}
        <span class="boost-rule">职阶总等级含 11～20 级　·　中位数 ${median} 级　·　落后 ${BOOST_GAP} 级起推荐</span>
      </div>
      ${count ? `<div class="boost-grid">${people.map(p => `<div class="boost-person${p.w === b?.w ? ' chosen' : ''}" title="${esc(p.w)} · 职阶总等级 ${p.score} / ${total}，当前目标 ${p.done} 个达标，${p.locked} 个未学会">
        <div class="boost-name">${X.avatar(p.w, 28)}<b>${esc(p.w)}</b><strong class="num">${p.score}<small> / ${total}</small></strong></div>
        <div class="boost-track"><i style="width:${p.score / total * 100}%"></i></div>
        <div class="boost-meta"><span>${p.done}/${count} 达标</span><span>${!p.gap ? '持平' : (p.gap > 0 ? '落后 ' : '领先 ') + Math.abs(p.gap) + ' 级'}</span></div>
      </div>`).join('')}</div>` : ''}
      <div class="boost-advice row" aria-live="polite">
        ${b ? `<b class="boost-label">推荐直升</b>${X.avatar(b.w, 30)}<b>${esc(b.w)}</b>${X.chip.cls(b.k, 24)}
          <strong class="boost-goal">${b.r} → ${b.goal} 级</strong>
          <span class="boost-note">契合度 ${b.apt} · 可补 ${b.goal - b.r} 级</span>
          <div class="row boost-actions"><button class="btn sm" id="boost-find">定位到职阶</button>
            <button class="btn gold" id="boost-done" title="仅更新手册记录，不会操作游戏">已升到 ${b.goal} 级</button></div>`
          : `<b class="boost-none">暂无</b><span class="boost-note">${esc(status)}</span>`}
      </div>
      ${undo ? `<div class="boost-receipt row" role="status">已记录 ${esc(undo.w)} · ${esc(undo.k)}　${undo.r} → ${undo.goal} 级<button class="btn sm" id="boost-undo">撤销</button></div>` : ''}
      ${b ? '<div class="boost-hint">在游戏中用诺彭币或挑战区货币提升后，再记录等级。</div>' : ''}`;
      // A second click during the redraw must not also record the next target.
      if (undo && b) {
        const next = $('#boost-done');
        next.disabled = true;
        setTimeout(() => { next.disabled = false; }, 650);
      }
    };

    const drawRes = () => {
      R = solve(s);
      drawBoost(R.stage);
      const r = R.main, f = R.fill;
      const diff = s.cur && Object.keys(s.cur).length ? r.mem.filter(m => m.k && s.cur[m.w] !== m.k).length + (r.hero && s.cur.hero !== r.hero.n ? 1 : 0) : -1;
      const alt = !sameTeam(r, f) && f.dT < r.dT ? f : null;
      const hl = R.heroList, hShow = showAllHeroes ? hl : hl.slice(0, 6);
      $('#pl-res').innerHTML = `<div class="panel pl-res">
        <div class="pl-top">${sum(r)}
          <div class="pl-act"><div id="pl-mode"></div>
            <button class="btn gold" id="pl-adopt"${diff === 0 ? ' disabled' : ''}>${diff === 0 ? '已采用' : '采用这个配置'}</button>
            <span class="small mut">${diff < 0 ? '还没有采用过配置' : diff === 0 ? '就是你现在的配置' : `和现在的配置比，要换 ${diff} 处`}</span></div></div>
        ${X.combo.panel(s,r,comboFocus)}
        <div class="pl-team">${r.mem.map(m => memCard(m, r)).join('')}${heroCard(r.hero,r)}</div>
        ${alt ? `<div class="pl-alt"><div><b>备选：补齐定位</b><div class="small mut">${altText(r, alt)}</div></div>
          ${alt.combo ? `<div class="small">${alt.combo.steps.map(t=>t.label+' '+t.arts.length+' 人').join(' → ')}</div>` : ''}
          <div class="chips">${alt.mem.map((m, i) => m.k !== r.mem[i].k ? `<span class="chip">${X.avatar(m.w, 20)}<span>${esc(m.w)} → ${esc(m.k)}</span></span>` : '').join('')}${alt.hero ? `<span class="chip">${X.avatar(alt.hero.n, 20)}<span>英雄 ${esc(alt.hero.n)}（${RNAME[alt.hero.role]}）</span></span>` : ''}</div>
          <button class="btn sm" id="pl-alt">用这个方案</button></div>` : ''}
        ${hl.length ? `<div class="pl-hl"><div class="pl-hl-h"><b>英雄候选</b><span class="small mut">按解锁人数排序，标注当前路线可用反应。点击锁定英雄${s.pin.hero ? '；再点已锁定的英雄解除锁定' : ''}</span></div>
          <div class="pl-hgrid">${hShow.map(h => `<button class="pl-h r-${rkey(h.role)}${r.hero && r.hero.n === h.n ? ' on' : ''}${s.pin.hero === h.n ? ' pin' : ''}" data-hero="${esc(h.n)}">${X.avatar(h.n, 30)}<div><b>${esc(h.n)}</b><small>${esc(h.k)} · ${RSHORT[h.role]}${h.steps.length ? ' · ' + h.steps.join('/') : ''}</small></div>
            <span class="pl-hn">${pc(h.lack) ? `<b class="num">${pc(h.lack)}</b>人` : '<span class="mut">—</span>'}${h.fills ? '<i class="tag ok">补位</i>' : ''}</span></button>`).join('')}</div>
          ${hl.length > 6 ? `<button class="btn sm" id="pl-allh" style="margin-top:8px">${showAllHeroes ? '收起' : `显示全部 ${hl.length} 位`}</button>` : ''}</div>` : ''}
      </div>`;
      $('#pl-mode').outerHTML = X.ui.tabs([{ k: 'keep', label: '尽量保留原职阶' }, { k: 'full', label: '全队重新安排' }], s.mode, k => { s.mode = k; commit(); });
    };
    const altText = (r, a) => {
      const t = [];
      if (a.hero && r.hero && a.hero.n !== r.hero.n) t.push(`英雄换成 ${a.hero.n}，补上${[1, 2, 3].filter(k => r.tc[k] < 2).map(k => RNAME[k]).join('、')}`);
      const lost = r.hero ? r.hero.teach.length - (a.hero ? a.hero.teach.length : 0) : 0;
      if (lost > 0) t.push(`代价是英雄少带 ${lost} 人解锁`);
      if (a.nU < r.nU) t.push(`在解锁新职阶的人从 ${r.nU} 人变成 ${a.nU} 人`);
      return t.join('；') || '定位更完整';
    };

    const teamChip = c => {
      const h = heroOf(c) || BASE[c.name], on = !!s.team[c.name];
      const numbered = order === 'game' && learnable(c);
      return `<button class="pl-chip${on ? ' on' : ''}" data-team="${esc(c.name)}" aria-pressed="${on}" title="${heroOf(c) ? '英雄 ' + esc(h) : esc(h) + '的初始职阶'}${learnable(c) ? '' : '（英雄专属，主角学不了）'}">
        ${numbered ? `<span class="pl-slot" aria-hidden="true">${slotLabel(c)}</span>` : ''}${X.ico.job(c, 22)}<span>${esc(c.name)}</span><small>${esc(h || '')}</small>${learnable(c) ? '' : '<i>仅英雄</i>'}${c.ns2 && !numbered ? '<i class="n2">NS2</i>' : ''}</button>`;
    };
    const drawTeam = () => {
      const n = CL.filter(c => s.team[c.name]).length;
      const group = (tag, list) => `<div class="pl-rg">${tag}<div class="pl-chips">${list.map(teamChip).join('')}</div></div>`;
      const grid = () => `<div class="pl-game-grid">${inGame.map(teamChip).join('')}</div>` +
        (heroOnly.length ? group('<span class="tag">仅英雄</span>',heroOnly) : '');
      const roles = () => ROLE_ORDER.map(r => group(`<span class="tag ${rkey(r)}">${RNAME[r]}</span>`,CL.filter(c => c.role === r))).join('');
      $('#pl-team').innerHTML = `<div class="pl-order-head"><span class="small mut">已解锁 <b class="num">${n}</b> / ${CL.length} 个职阶${order==='game' ? '　·　编号对应游戏中的位置' : ''}</span>${orderSwitch('team')}</div>` +
        (order === 'game' ? grid() : roles());
    };

    const affinity = (c,w) => {
      const a = aptL(c,w);
      return `<i class="lt lt-${a}" title="契合度 ${a}">${a}</i>`;
    };
    const cardState = (k,w) => {
      const b = R.stage.boost;
      return (R.main.mem.some(m => m.k === k && m.w === w) ? ' pk' : '') +
        (b?.k === k && b.w === w ? ' boost-target' : '');
    };
    const rankCard = c => {
      const k = c.name, w = person, r = rank(s,k,w), limit = cap(s,k);
      const active = !!s.team[k], full = r === limit, goal = r < 10 ? 10 : 20;
      const wq = X.awake?.byClass[k]?.name;
      const state = !active ? 'locked' : full ? 'full' : !r ? 'new' : r < 10 ? 'low' : 'high';
      const title = `${w} · ${k}`;
      return `<article class="rg-card rg-${state}${cardState(k,w)}${mark === k ? ' rank-focus' : ''}" data-job="${esc(k)}" style="--role:var(--${rkey(c.role)})">
        <div class="rg-name">${X.chip.cls(k,21)}${affinity(c,w)}</div>
        ${!active ? `<div class="rg-locked-note">队伍未解锁</div><button data-find-team="${esc(k)}" title="前往勾选${esc(k)}">去勾选 ↑</button>` :
        `<div class="rg-values">
          ${rkSel(k,w)}<span class="rg-slash">/</span>
          <button class="pl-cap${limit === 20 ? ' on' : ''}" data-wake="${esc(k)}" aria-pressed="${limit === 20}" title="切换觉醒状态 · ${esc(wq || k)}（全员上限${linked(k).length > 1 ? '，同时调整两个职阶' : ''}）">${limit}</button>
          ${wq ? `<a class="rg-task" href="${X.awake.link(k)}" title="${esc(wq)}">任务</a>` : ''}
        </div>
        <div class="rg-meter"><i style="width:${r/limit*100}%"></i></div>
        <div class="rg-actions">${full ? '<span>✓ 已满级</span>' : `<button data-step="${esc(k)}" aria-label="${esc(title)} 提升 1 级" title="${r ? r+' → '+(r+1)+' 级' : '已学会，记为 1 级'}">+1</button>
          <button data-goal="${esc(k)}" aria-label="${esc(title)} 记到 ${goal} 级">到 ${goal}</button>`}</div>`}
      </article>`;
    };
    // The comparison view only links to the individual editor. It never writes a rank.
    const overview = rows => {
      const enabled = rows.filter(c => s.team[c.name]);
      return `<div class="tbl-wrap"><table class="tbl pl-tbl rg-table" aria-label="六人职阶等级总览">
        <thead><tr><th>职阶</th><th class="c">上限</th>${R.stage.people.map(({w,score}) => `<th class="c" scope="col"><div>${X.avatar(w,23)}${esc(w)}<b class="num" title="职阶总等级">${score}</b></div></th>`).join('')}</tr></thead>
        <tbody>${enabled.length ? enabled.map(c => {
          const k = c.name, limit = cap(s,k);
          return `<tr class="r-${rkey(c.role)}"><td><div class="row" style="gap:6px;flex-wrap:nowrap">${order === 'game' ? `<span class="pl-slot" aria-hidden="true">${slotLabel(c)}</span>` : ''}${X.chip.cls(k,22)}<span class="tag ${rkey(c.role)} sm">${RSHORT[c.role]}</span></div></td>
            <td class="c num${limit === 20 ? ' rg-awake' : ''}">${limit}</td>
            ${M6.map(w => {
              const v = rank(s,k,w);
              return `<td class="c${cardState(k,w)}"><button data-inspect="${esc(k)}|${esc(w)}" title="${esc(w)} · ${esc(k)} · ${v ? v+' 级' : '未学会'}，点击定位到单人录入"><b class="num rg-${v === limit ? 'full' : !v ? 'new' : v >= 10 ? 'high' : 'low'}">${v || '—'}</b>${affinity(c,w)}</button></td>`;
            }).join('')}</tr>`;
        }).join('') : '<tr><td colspan="8" class="empty">先在上面勾选队伍已解锁的职阶</td></tr>'}</tbody></table></div>`;
    };
    const drawRanks = () => {
      const rows = order === 'game' ? inGame : inGame.slice().sort(byRole);
      const editing = view === 'edit';
      $('#pl-rk').innerHTML = `<div class="rg-toolbar">
        <div class="pl-order rg-switch" role="group" aria-label="等级视图"><button data-pl-view="edit" aria-pressed="${editing}">单人录入</button><button data-pl-view="all" aria-pressed="${!editing}">六人总览</button></div>
        <span class="rg-hint">${editing ? '点等级数字可改低，点上限切换全员觉醒' : '只读 · 金框为推荐配队，点等级进入单人录入'}</span>
        ${orderSwitch('ranks')}</div>
        ${editing ? `<div class="rg-editor-head"><div class="rg-people" role="group" aria-label="选择录入角色">${R.stage.people.map(({w,score}) =>
          `<button data-person="${esc(w)}" aria-pressed="${person === w}" title="${esc(w)} · 职阶总等级 ${score} / ${R.stage.total}">${X.avatar(w,28)}<b>${esc(w)}</b><span class="num">${score}</span></button>`).join('')}</div>
          <div class="rg-status" role="status">${recent ? `<span>${esc(recent.w)} · ${esc(recent.k)}　${recent.from || '未学'} → ${recent.to || '未学'}${recent.to ? ' 级' : ''}</span><button id="rg-undo">撤销</button>` : '<span>+1 逐级记录，或直接记到 10 / 20 级</span>'}
          <span class="rg-legend">金框为推荐配队　·　字母为契合度</span></div></div>
          <div class="rg-grid" aria-label="${esc(person)}的职阶等级">${rows.map(rankCard).join('')}</div>` : overview(rows)}`;
    };

    const draw = () => { drawRes(); drawTeam(); drawRanks(); };

    // Reorder just the views. Don't commit the plan, recompute a party,
    // clear a boost receipt or move the table away from the clicked control.
    function changeOrder(next, control) {
      if (next === order) return;
      const area = control?.closest('[data-order-area]').dataset.orderArea;
      const top = control?.getBoundingClientRect().top;
      const main = document.getElementById('main');
      const tableTop = $('#pl-rk').getBoundingClientRect().top;
      order = next;
      drawTeam();
      drawRanks();
      for (const select of el.querySelectorAll('#pl-res [data-swap]')) {
        const w = select.dataset.swap;
        select.outerHTML = w === 'hero' ? heroSel(R.main.hero) : swapSel(R.main.mem.find(m => m.w === w));
      }
      const focused = area && $(`[data-order-area="${area}"] [data-pl-order="${order}"]`);
      if (area === 'ranks' || (!area && tableTop < 0)) {
        // Reading the new layout first lets native scroll anchoring settle.
        const delta = $('#pl-rk').getBoundingClientRect().top - tableTop;
        main.scrollTop += delta;
      } else if (focused) {
        const delta = focused.getBoundingClientRect().top - top;
        main.scrollTop += delta;
      }
      focused?.focus({preventScroll:true});
    }
    const syncOrder = e => {
      if (e.key === 'xb3:' + orderKey || e.key === null) changeOrder(readOrder());
    };
    window.addEventListener('storage', syncOrder);
    X.onLeave(() => window.removeEventListener('storage', syncOrder));

    // The recommendations above can change height after any edit. Anchor the
    // board so a sequence of clicks stays on the same button and character.
    function stayOnBoard(update, selector) {
      const top = $('#pl-rk').getBoundingClientRect().top;
      update();
      const delta = $('#pl-rk').getBoundingClientRect().top - top;
      document.getElementById('main').scrollTop += delta;
      if (selector) $('#pl-rk').querySelector(selector)?.focus({preventScroll:true});
    }
    function focusJob() {
      const card = $('#pl-rk .rank-focus');
      $('#pl-rk').scrollIntoView({block:'start'});
      if (card && card.getBoundingClientRect().bottom > document.documentElement.clientHeight - 6) {
        card.scrollIntoView({block:'center',inline:'nearest'});
      }
      (card?.querySelector('select, [data-find-team]') || $('#pl-rk [data-pl-view][aria-pressed=true]'))?.focus({preventScroll:true});
    }
    function showRanks(mode, w = person, k = '', jump = false) {
      view = mode;
      if (M6.includes(w) && (w !== person || k || q.who)) {
        person = w;
        X.store.set('planPerson',w);
      }
      mark = k;
      if (q.rank && (q.rank !== k || q.who !== person)) history.replaceState(history.state,'','#/builds');
      if (jump) { drawRanks(); focusJob(); }
      else stayOnBoard(drawRanks,mode === 'edit' ? '[data-person][aria-pressed=true]' : '[data-pl-view="all"]');
    }
    function recordRank(k,w,to,fromGrid) {
      if (!M6.includes(w) || !s.team[k] || !inGame.some(c => c.name === k) ||
          !Number.isInteger(to) || to < 0 || to > cap(s,k)) return;
      const from = rank(s,k,w);
      if (from === to) return;
      const change = fromGrid ? {k,w,from,to,before:structuredClone(s)} : null;
      if (!fromGrid && !Object.keys(s.cur).length) adopt(R.main);
      const goal = R.main.mem.find(m => m.w === w && m.k === k)?.goal || R.stage.goal;
      setRank(s,k,w,to);
      if (s.pin[w] === k && (!to || to >= goal)) delete s.pin[w];
      if (!fromGrid) return commit();
      const focus = document.activeElement;
      const next = focus?.hasAttribute('data-step') && to < cap(s,k) ? '[data-step]' : 'select';
      stayOnBoard(() => commit(null,change), `[data-job="${k}"] ${next}`);
    }

    el.addEventListener('change', e => {
      if (e.target.id === 'cb-talent') { s.comboTalent = e.target.checked; return commit(); }
      const sw = e.target.closest('[data-swap]');
      if (sw) { const w = sw.dataset.swap; if (sw.value) s.pin[w] = sw.value; else delete s.pin[w]; return commit(); }
      const sel = e.target.closest('[data-rk]'); if (!sel) return;
      const [k, w] = sel.dataset.rk.split('|');
      recordRank(k,w,+sel.value,!!sel.closest('#pl-rk'));
    });
    el.addEventListener('click', e => {
      const t = e.target;
      let b;
      if (t.closest('#pl-quick')) return showRanks('edit',person,'',true);
      if (t.closest('#pl-overview')) return showRanks('all',person,'',true);
      if ((b = t.closest('[data-pl-view]'))) {
        if (b.dataset.plView !== view) showRanks(b.dataset.plView,person,'',true);
        return;
      }
      if ((b = t.closest('[data-person]'))) return showRanks('edit',b.dataset.person);
      if ((b = t.closest('[data-inspect]'))) {
        const [k,w] = b.dataset.inspect.split('|');
        return showRanks('edit',w,k,true);
      }
      if ((b = t.closest('[data-find-team]'))) {
        const chip = Array.from(el.querySelectorAll('[data-team]')).find(x => x.dataset.team === b.dataset.findTeam);
        chip?.scrollIntoView({block:'center'});
        chip?.focus({preventScroll:true});
        return;
      }
      if ((b = t.closest('[data-step], [data-goal]'))) {
        const k = b.dataset.step || b.dataset.goal, r = rank(s,k,person);
        if (b.dataset.goal && e.detail > 1) return;
        return recordRank(k,person,b.dataset.step ? r+1 : r < 10 ? 10 : 20,true);
      }
      if (t.closest('#rg-undo') && recent) {
        const {k,w,before} = recent;
        s = before;
        return stayOnBoard(() => commit(),w === person ? `[data-job="${k}"] select` : '');
      }
      if ((b = t.closest('[data-pl-order]'))) {
        const next = b.dataset.plOrder;
        if (next !== order && X.store.set(orderKey, next)) changeOrder(next, b);
        return;
      }
      if ((b = t.closest('[data-combo]'))) {
        if (X.combo.modeOf(s) === b.dataset.combo) return;
        s.combo = b.dataset.combo; comboFocus = null;
        return commit();
      }
      if ((b = t.closest('[data-reaction]'))) {
        const j = Number(b.dataset.reaction);
        comboFocus = comboFocus === j ? null : j;
        $('#pl-combo').outerHTML = X.combo.panel(s,R.main,comboFocus);
        $('#pl-combo [data-reaction="' + j + '"]').focus({preventScroll:true});
        return;
      }
      if (t.closest('#boost-find') && R.stage.boost) {
        const {w,k} = R.stage.boost;
        return showRanks('edit',w,k,true);
      }
      if (t.closest('#boost-done') && R.stage.boost) {
        const { k, w, r, goal } = R.stage.boost;
        const pinned = s.pin[w] === k;
        setRank(s, k, w, goal);
        if (pinned) delete s.pin[w];
        return commit({ k, w, r, goal, pinned });
      }
      if (t.closest('#boost-undo') && undo) {
        setRank(s, undo.k, undo.w, undo.r);
        if (undo.pinned) s.pin[undo.w] = undo.k;
        return commit();
      }
      if ((b = t.closest('[data-team]'))) { const k = b.dataset.team; if (s.team[k]) delete s.team[k]; else s.team[k] = 1; return commit(); }
      if ((b = t.closest('[data-wake]'))) {
        const k = b.dataset.wake;
        awaken(s, k, cap(s, k) === 10);
        return stayOnBoard(() => commit(), `[data-wake="${k}"]`);
      }
      if ((b = t.closest('[data-max]'))) {
        const [k, w] = b.dataset.max.split('|');
        const m = R.main.mem.find(x => x.w === w && x.k === k);
        if (!m?.learn || m.goal <= rank(s, k, w) || m.goal > cap(s, k)) return;
        if (!Object.keys(s.cur).length) adopt(R.main);
        setRank(s, k, w, m.goal);
        if (s.pin[w] === k) delete s.pin[w];
        return commit();
      }
      if ((b = t.closest('[data-pin]'))) {
        const w = b.dataset.pin;
        if (w === 'hero') { if (s.pin.hero) delete s.pin.hero; else if (R.main.hero) s.pin.hero = R.main.hero.n; }
        else { const m = R.main.mem.find(x => x.w === w); if (s.pin[w]) delete s.pin[w]; else if (m && m.k) s.pin[w] = m.k; }
        return commit();
      }
      if ((b = t.closest('[data-hero]'))) { const n = b.dataset.hero; if (s.pin.hero === n) delete s.pin.hero; else s.pin.hero = n; return commit(); }
      if (t.closest('#pl-adopt')) { adopt(R.main); return commit(); }
      if (t.closest('#pl-alt')) { adopt(R.fill); if (R.fill.hero) s.pin.hero = R.fill.hero.n; return commit(); }
      if (t.closest('#pl-allh')) { showAllHeroes = !showAllHeroes; drawRes(); }
    });
    draw();
    if (q.rank) requestAnimationFrame(() => { if (el.isConnected) focusJob(); });
  }

  X.planSolve = () => solve(load());   // for checking from the console
})();

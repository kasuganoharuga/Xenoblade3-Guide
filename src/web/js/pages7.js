/* 练级地区推荐 (#/grind)
   Given the party level, ranks map areas and monsters for unlocking classes (class succession points) and
   ranking classes up (class points / EXP). Level-difference multipliers: Xeno Series Wiki, Level (XC3) and
   Class (XC3). Kill time is estimated from the enemy's HP against a typical field enemy of its level. */
(function () {
  const X = XB3, I = X.idx, esc = X.esc;

  if (X.fr) return;
  /* level-difference tables (d = enemy level − party level) */
  const UP = [1, 1.05, 1.10, 1.17, 1.24, 1.34, 1.45, 1.57, 1.70, 1.84, 2.00];          // gains, d = 0..10+
  const DMG = [1, 1, 1, 1.05, 1.15, 1.25, 1.40, 1.60, 1.80, 2.00, 2.20, 2.40, 2.60, 2.80, 3, 3.2, 3.4, 3.6, 3.8, 4, 4.5];
  const LOW = [1, .95, .86, .77, .69, .62, .56, .50, .45, .41, .37, .33, .30, .27, .24, .22, .20, .18, .16, .14, .13]; // EXP / CP
  const LOW_CSP = [1, .95, .74, .48, .24, .12];                                          // succession points, 0 from −6
  const mCP = d => d >= 0 ? UP[Math.min(d, 10)] : LOW[Math.min(-d, 20)];
  const mCSP = d => d === 2 ? 1.12 : d >= 0 ? UP[Math.min(d, 10)] : (LOW_CSP[-d] || 0);
  const mDMG = d => d <= 0 ? 1 - .02 * Math.max(0, Math.min(-d, 20)-2) : DMG[Math.min(d, 20)];
  const RISK = { safe: 3, std: 5, hard: 8 };
  const OFF_DEF = { '安格努斯主堡': 1 };
  const SKIP_FAM = { '梅比乌斯': 1 };
  const TEMP = /～|进行中|未接受|未完成|未持有道具/;   // only during a story window or a running quest
  const pct = v => Math.round(v * 100) + '%';
  const sgn = d => (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d);

  /* ---------- static data, built once ---------- */
  let D = null;
  function build() {
    if (D) return D;
    // typical HP per level: 25th percentile of field enemies around that level, made non-decreasing
    const hs = [];
    for (const e of X.enemies) if (e.hp && e.pt && !I.unique[e.h] && !SKIP_FAM[e.f]) hs.push([(e.lv[0] + e.lv[1]) / 2, e.hp]);
    const typ = [];
    for (let L = 1; L <= 130; L++) {
      let w = 2, v = [];
      while (w <= 20) { v = hs.filter(h => Math.abs(h[0] - L) <= w).map(h => h[1]); if (v.length >= 12) break; w += 2; }
      v.sort((a, b) => a - b);
      typ[L] = Math.max(v.length ? v[Math.floor(v.length * 0.25)] : 1, typ[L - 1] || 1);
    }
    const typHP = lv => typ[Math.max(1, Math.min(130, Math.round(lv)))];

    // area centres and fast-travel points per map
    const ctr = {}, ftp = {};
    for (const l of X.locations) for (const p of l.pts) {
      if (p.area || l.cat === 5) (ctr[p.m] = ctr[p.m] || []).push({ n: l.name, x: p.x, z: p.z });
      else if (l.cat === 0 || l.cat === 2 || l.cat === 3) (ftp[p.m] = ftp[p.m] || []).push({ n: l.name, x: p.x, z: p.z, k: ['休息点', '', '地标', '殖民地'][l.cat] });
    }
    const near = (list, x, z) => { let b = null, bd = Infinity; for (const c of list || []) { const d = (c.x - x) ** 2 + (c.z - z) ** 2; if (d < bd) { bd = d; b = c; } } return b; };
    const areaOf = (m, x, z) => { const c = near(ctr[m], x, z); return c ? c.n : I.map[m].name; };

    const sp = [], uq = [];
    for (const e of X.enemies) {
      if (!e.pt || I.unique[e.h] || SKIP_FAM[e.f] || (e.c && TEMP.test(e.c))) continue;
      const mid = (e.lv[0] + e.lv[1]) / 2;
      const hpR = e.hp ? Math.max(.3, Math.min(30, e.hp / typHP(mid))) : 1;
      for (const [m, x, z] of e.pt) {
        const map = I.map[m]; if (!map) continue;
        const an = areaOf(m, x, z);
        sp.push({ e, m, x, z, mid, hpR, rg: map.region, an, key: m + '|' + an });
      }
    }
    for (const u of X.unique) for (const p of u.pts || []) {
      const map = I.map[p.m]; if (!map) continue;
      const an = areaOf(p.m, p.x, p.z);
      uq.push({ u, lv: u.max, m: p.m, x: p.x, z: p.z, rg: map.region, key: p.m + '|' + an });
    }
    const regions = [];
    for (const m of X.maps) if (!regions.includes(m.region)) regions.push(m.region);
    const rgN = {}; for (const s of sp) rgN[s.rg] = (rgN[s.rg] || 0) + 1;
    D = { typHP, sp, uq, ftp, near, regions: regions.filter(r => rgN[r]), rgN };
    return D;
  }

  /* ---------- scoring ---------- */
  function compute(st) {
    const d0 = build(), L = st.lv, cap = RISK[st.risk] || 5;
    const val = s => {
      const d = Math.round(s.mid - L);
      const speed = 1 / Math.sqrt(s.hpR) / Math.sqrt(mDMG(d));       // thick or hard-hitting enemies take longer
      const csp = mCSP(d) * speed * d0.typHP(L) / d0.typHP(s.mid);   // succession points do not grow with enemy level
      const cp = mCP(d) * speed;                                       // class points / EXP grow with enemy level
      return { d, csp, cp, v: st.goal === 'csp' ? csp : st.goal === 'cp' ? cp : (csp + cp) / 2 };
    };
    const areas = {}, ens = new Map();
    for (const s of d0.sp) {
      if (st.off[s.rg]) continue;
      const r = val(s);
      const a = areas[s.key] || (areas[s.key] = { key: s.key, m: s.m, an: s.an, rg: s.rg, score: 0, ok: [], strong: [], uq: [], lo: 999, hi: 0, el: 0, cond: 0 });
      if (r.d > cap) { a.strong.push(s); continue; }
      if (r.d < -5) continue;
      a.ok.push({...s,r});
      a.lo = Math.min(a.lo, s.e.lv[0]); a.hi = Math.max(a.hi, s.e.lv[1]);
      if (s.e.el) a.el++;
      if (s.e.c) a.cond++;
      const k = s.e.n + '|' + lvTxt(s.e), o = ens.get(k) || { e: s.e, r, n: 0, areas: new Set(), rg: new Set() };
      o.n++; o.areas.add(s.an); o.rg.add(s.rg); ens.set(k, o);
    }
    for (const u of d0.uq) if (!st.off[u.rg] && areas[u.key] && u.lv - L > cap) areas[u.key].uq.push(u);
    // score = the best 30 spawns, so a huge area full of low-value enemies does not win on size alone
    for (const a of Object.values(areas)) a.score = a.ok.map(s => s.r.v).sort((x, y) => y - x).slice(0, 30).reduce((t, v) => t + v, 0);
    const list = Object.values(areas).filter(a => a.ok.length >= 2).sort((a, b) => b.score - a.score);
    const best = list.length ? list[0].score : 1;
    for (const a of list) {
      a.pct = a.score / best;
      const cx = a.ok.reduce((t, s) => t + s.x, 0) / a.ok.length, cz = a.ok.reduce((t, s) => t + s.z, 0) / a.ok.length;
      const f = d0.near(d0.ftp[a.m], cx, cz); a.ft = f;
      const g = new Map();
      for (const s of a.ok) { const k = s.e.n + '|' + lvTxt(s.e), o = g.get(k) || { e: s.e, r: s.r, n: 0, hpR: s.hpR }; o.n++; g.set(k, o); }
      a.en = [...g.values()].sort((x, y) => y.r.v * Math.sqrt(y.n) - x.r.v * Math.sqrt(x.n));
    }
    const mons = [...ens.values()].map(o => Object.assign(o, { rank: o.r.v * Math.sqrt(Math.min(o.n, 10)) })).sort((a, b) => b.rank - a.rank);
    return { list, mons, cap, L };
  }

  /* ---------- state ---------- */
  const load = () => {
    const s = X.store.get('grind', null) || {};
    s.lv = X.field.level();
    return { lv: Math.max(1, Math.min(99, +s.lv || 20)), goal: s.goal || 'mix', risk: s.risk || 'std', off: s.off || Object.assign({}, OFF_DEF), view: s.view || 'area' };
  };
  const save = s => X.store.set('grind', s);

  X.grindTools = {load,compute,mCP,mCSP,mDMG};

  // Reuse the grind region toggles and the stricter field safety filters.
  // Score only usable spawns. Don't average a risky monster into range.
  X.luckyHunt = () => {
    const {off} = load(), ctx = X.field.context(), db = build(), areas = new Map();
    for (const p of db.sp) {
      const {e, m, x, z} = p;
      if (off[p.rg] || e.lv[0] < ctx.lv-5 || ctx.reason(e) || e.c || !X.field.inBounds([m,x,z]) || !ctx.clear([m,x,z])) continue;
      const a = areas.get(p.key) || {m, name:p.an, region:p.rg, pts:[], score:0};
      a.pts.push(p);
      a.score += mCSP(Math.round(p.mid-ctx.lv)) / Math.sqrt(p.hpR);
      areas.set(p.key, a);
    }
    const top = [...areas.values()].sort((a,b)=>b.score-a.score)[0];
    if (!top) return null;
    const pick = top.pts.sort((a,b)=>Math.abs(a.mid-ctx.lv)-Math.abs(b.mid-ctx.lv) || a.hpR-b.hpR)[0];
    const ft = db.near(db.ftp[top.m],pick.x,pick.z);
    return {...top, enemy:pick.e, ft};
  };

  /* ---------- rendering helpers ---------- */
  const mulCell = d => mCSP(d) === mCP(d) ? pct(mCP(d)) : `<span class="${mCSP(d) ? '' : 'zero'}" title="继承点">${pct(mCSP(d))}</span><span class="mut"> / </span><span title="经验、职阶点">${pct(mCP(d))}</span>`;
  const dCls = d => d >= 6 ? 'd-hi2' : d >= 1 ? 'd-hi' : d === 0 ? 'd-eq' : d >= -2 ? 'd-lo' : 'd-lo2';
  const lvTxt = e => e.lv[0] + (e.lv[1] !== e.lv[0] ? '–' + e.lv[1] : '');
  const enChip = o => `<a class="gr-en ${dCls(o.r.d)}" href="${X.link.enemy(o.e)}" title="${esc(o.e.n)} · Lv ${lvTxt(o.e)} · ${o.n} 处">${esc(o.e.n)}<b>${lvTxt(o.e)}</b>${o.n > 1 ? `<small>×${o.n}</small>` : ''}</a>`;
  const hpTag = r => r > 2.5 ? '<span class="tag sm atk">皮厚</span>' : r < .75 ? '<span class="tag sm heal">皮薄</span>' : '';
  const notes = e => (e.el ? '<span class="tag sm warn">可能出精英</span>' : '') + (e.c ? `<span class="tag sm" title="${esc(e.c)}">${esc(e.c.replace(/\n/g, ' · ').slice(0, 26))}${e.c.length > 26 ? '…' : ''}</span>` : '');

  function band(L, cap) {
    let h = '<tr><th>敌人等级</th>', a = '<tr><th>经验 / 职阶点</th>', b = '<tr><th>继承点（解锁）</th>', c = '<tr><th>敌人伤害</th>';
    for (let d = -6; d <= Math.min(10, cap + 2); d++) {
      const lv = L + d; if (lv < 1) continue;
      const on = d >= -5 && d <= cap, cls = on ? (d >= 0 ? 'on best' : 'on') : 'off';
      h += `<th class="${cls}">${lv}<small>${sgn(d)}</small></th>`;
      a += `<td class="${cls}">${pct(mCP(d))}</td>`;
      b += `<td class="${cls} ${mCSP(d) ? '' : 'zero'}">${pct(mCSP(d))}</td>`;
      c += `<td class="${cls} ${mDMG(d) >= 1.4 ? 'warn' : ''}">${pct(mDMG(d))}</td>`;
    }
    return `<div class="tbl-wrap"><table class="gr-band">${h}</tr>${a}</tr>${b}</tr>${c}</tr></table></div>`;
  }

  function areaDetail(a, R) {
    const rows = a.en.map(o => `<tr><td><a href="${X.link.enemy(o.e)}"><b>${esc(o.e.n)}</b></a> <span class="mut small">${esc(o.e.f || '')}</span></td>
      <td class="num">${lvTxt(o.e)}</td><td><span class="gr-d ${dCls(o.r.d)}">${sgn(o.r.d)}</span></td>
      <td class="num">${mulCell(o.r.d)}</td>
      <td class="num">${o.e.hp ? o.e.hp.toLocaleString() : '—'} ${hpTag(o.hpR)}</td><td class="num">${o.n}</td><td>${notes(o.e)}</td></tr>`).join('');
    const strong = new Map(); for (const s of a.strong) strong.set(s.e.n + '|' + lvTxt(s.e), s.e);
    const warn = [...strong.values()].map(e => `<a href="${X.link.enemy(e)}">${esc(e.n)} Lv${lvTxt(e)}</a>`)
      .concat(a.uq.map(u => `<a href="${X.link.enemy(X.idx.enemyHref[u.u.href] || u.u.href)}">♛ ${esc(u.u.name)} Lv${u.lv}</a>`));
    return `<div class="gr-x">
      ${warn.length ? `<div class="qwarn">这里还有比队伍高 ${R.cap} 级以上的敌人，绕开走：${warn.join('、')}</div>` : ''}
      <div class="tbl-wrap"><table class="tbl gr-et"><thead><tr><th>怪物</th><th>等级</th><th>差</th><th title="继承点 / 经验和职阶点">倍率 <small class="mut">继承 / 职阶</small></th><th>HP</th><th>数量</th><th>备注</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="gr-map"></div></div>`;
  }

  /* ---------- page ---------- */
  X.page('grind', {
    title: '练级地区推荐',
    render(el) {
      const s = load(); const d0 = build();
      let open = null, panel = null;
      el.innerHTML = X.ui.hdr('练级地区推荐', '输入队伍现在的等级，按「解锁新职阶」和「提升职阶等级」的效率推荐区域和怪物。','<a class="btn sm" href="#/endgame?tab=train">通关调级试算 →</a>') +
        `<div class="panel gr-ctl">
          <div class="gr-lv"><span class="mut small">队伍等级</span><button class="btn sm" data-lv="-1">−</button><input class="inp num" id="glv" type="number" min="1" max="99" value="${s.lv}"><button class="btn sm" data-lv="1">+</button></div>
          <div><span class="mut small">目标</span> <span id="ggoal"></span></div>
          <div><span class="mut small">强度</span> <span id="grisk"></span></div>
          <div class="gr-rg"><span class="mut small">已到达的地区</span><div class="pl-chips" id="grg"></div></div>
          <div class="gr-plan small" id="gplan"></div>
        </div>
        <div class="panel"><div class="row" style="justify-content:space-between"><b>等级差倍率</b><span class="mut small" id="gsweet"></span></div><div id="gband"></div></div>
        <div class="row" style="margin:14px 0 8px;justify-content:space-between"><span id="gview"></span><span class="mut small" id="gcnt"></span></div>
        <div id="gout"></div>
        <div class="panel pl-rules small" style="margin-top:16px">
          <p><b>怎么算的</b>：按<a href="https://xenoblade3.cn/战斗系统/等级差修正" target="_blank" rel="noopener">等级差修正表</a>估算。打比队伍高的敌人，经验、职阶点和继承点 +5% 到 +100%（高 10 级封顶 ×2），但敌人伤害也更高：高 5 级 ×1.25，高 8 级 ×1.8。</p>
          <p>打比队伍低的敌人，经验和职阶点逐级减少；继承点减少得更快，低 6 级以上完全没有。所以想解锁职阶，要打同级或高几级的怪。</p>
          <p>继承点只看等级差，不随敌人等级增加，所以解锁职阶最快的是「同级到高几级、HP 低、扎堆」的怪。职阶点和经验随敌人等级增加，所以高几级的怪更划算。</p>
          <p>击杀时间按敌人 HP 跟同等级普通怪的比值估算：「皮厚」的打得慢，「皮薄」的打得快。推荐度是相对值，100% 是当前最好的区域，不是精确的点数。</p>
          <p>「可能出精英」的怪出精英时，职阶点 ×3、经验 ×2.5。连锁攻击打出 Overkill 时，经验、职阶点、继承点会再乘上倍率（最高 ×10），练级时尽量用连锁攻击收尾。</p>
          <p>已排除：珍稀种、梅比乌斯，以及只在某段剧情或任务进行中出现的怪。有天气、时间或任务条件的怪会在备注里标出。</p>
        </div>`;
      const q = sel => el.querySelector(sel);
      q('#ggoal').outerHTML = X.ui.tabs([{ k: 'mix', label: '两者兼顾' }, { k: 'csp', label: '解锁新职阶' }, { k: 'cp', label: '提升职阶等级' }], s.goal, k => { s.goal = k; commit(); });
      q('#grisk').outerHTML = X.ui.tabs([{ k: 'safe', label: '稳妥（最多高 3 级）' }, { k: 'std', label: '标准（高 5 级）' }, { k: 'hard', label: '挑战（高 8 级）' }], s.risk, k => { s.risk = k; commit(); });
      q('#gview').outerHTML = X.ui.tabs([{ k: 'area', label: '按区域' }, { k: 'mon', label: '按怪物' }], s.view, k => { s.view = k; open = null; commit(); });

      const chips = () => {
        q('#grg').innerHTML = d0.regions.map(r => `<button class="pl-chip ${s.off[r] ? '' : 'on'}" data-rg="${esc(r)}">${esc(r)}</button>`).join('');
      };
      const planLine = () => {
        let t = '';
        try { const R = X.planSolve && X.planSolve(); if (R && R.main) t = `职阶规划 · ${R.stage.goal} 级目标优先　<b>${R.main.nU}/6</b> 人在解锁新职阶，<b>${R.main.learnN}/6</b> 人在练级。${R.main.combo ? R.main.combo.steps.map(t=>t.label+' '+t.arts.length).join(' → ') : ''}`; } catch (e) { t = ''; }
        q('#gplan').innerHTML = `${t} <a href="#/builds">去职阶规划 →</a>　<a href="#/lucky">诺亚带练 →</a>`;
      };

      const draw = () => {
        const R = compute(s);
        q('#gband').innerHTML = band(s.lv, R.cap);
        q('#gsweet').textContent = `打 Lv ${Math.max(1, s.lv - 1)}–${s.lv + R.cap} 的怪；低于 Lv ${s.lv - 5} 不加继承点`;
        const out = q('#gout');
        if (s.view === 'mon') {
          const top = R.mons.slice(0, 60);
          q('#gcnt').textContent = `${R.mons.length} 种怪物可打`;
          out.innerHTML = top.length ? `<div class="tbl-wrap"><table class="tbl gr-et gr-mon"><thead><tr><th>#</th><th>怪物</th><th>等级</th><th>差</th><th title="继承点 / 经验和职阶点">倍率 <small class="mut">继承 / 职阶</small></th><th>HP</th><th>数量</th><th>出现区域</th><th>备注</th></tr></thead><tbody>
            ${top.map((o, i) => `<tr><td class="mut num">${i + 1}</td><td><a href="${X.link.enemy(o.e)}"><b>${esc(o.e.n)}</b></a></td><td class="num">${lvTxt(o.e)}</td>
              <td><span class="gr-d ${dCls(o.r.d)}">${sgn(o.r.d)}</span></td><td class="num">${mulCell(o.r.d)}</td>
              <td class="num">${o.e.hp ? o.e.hp.toLocaleString() : '—'} ${hpTag(Math.max(.3, Math.min(30, (o.e.hp || 1) / d0.typHP((o.e.lv[0] + o.e.lv[1]) / 2))))}</td>
              <td class="num">${o.n}</td><td class="small gr-wrap">${esc([...o.areas].slice(0, 3).join('、'))}${o.areas.size > 3 ? ' 等' : ''}<div class="mut">${esc([...o.rg].join('、'))}</div></td><td>${notes(o.e)}</td></tr>`).join('')}
            </tbody></table></div>` : X.ui.empty('这个等级附近没有可打的怪。试试调高强度，或者多勾几个地区。');
          return;
        }
        q('#gcnt').textContent = `${R.list.length} 个区域有可打的怪`;
        const top = R.list.slice(0, 30);
        out.innerHTML = top.length ? `<div class="gr-list">${top.map((a, i) => `
          <div class="gr-a ${open === a.key ? 'open' : ''}" data-k="${esc(a.key)}">
            <div class="gr-h">
              <span class="gr-no ${i < 3 ? 'top' : ''}">${i + 1}</span>
              <div class="gr-t"><b>${esc(a.an)}</b><div class="mut small">${esc(a.rg)}${I.map[a.m].name !== a.an && !/全域/.test(I.map[a.m].name) ? ' · ' + esc(I.map[a.m].name) : ''}${a.ft ? ` · 传送：${esc(a.ft.n)}` : ''}</div></div>
              <div class="gr-s"><div class="gr-bar"><i style="width:${Math.round(a.pct * 100)}%"></i></div><span class="num">${Math.round(a.pct * 100)}%</span></div>
              <div class="gr-m"><span class="num">Lv ${a.lo}–${a.hi}</span><span class="mut small">${a.ok.length} 只${a.el ? ` · 精英 ${a.el}` : ''}</span></div>
              <div class="gr-ens">${a.en.slice(0, 4).map(o => enChip(o)).join('')}${a.en.length > 4 ? `<span class="mut small">+${a.en.length - 4}</span>` : ''}</div>
              ${a.strong.length || a.uq.length ? `<span class="tag sm atk" title="有比队伍高 ${R.cap} 级以上的敌人">⚠ 强敌</span>` : '<span></span>'}
              <span class="gr-arr">${open === a.key ? '▲' : '▼'}</span>
            </div>
            ${open === a.key ? areaDetail(a, R) : ''}
          </div>`).join('')}</div>` : X.ui.empty('这个等级附近没有可打的怪。试试调高强度，或者多勾几个地区。');
        const a = open && R.list.find(x => x.key === open), host = a && out.querySelector('.gr-a.open .gr-map');
        if (host) {
          const tip = (s2, sub) => `<div class="tt-h"><div><b>${esc(s2.e.n)}</b><small>Lv ${lvTxt(s2.e)}${sub}</small></div></div><div class="tt-f">点击查看怪物</div>`;
          const layers = [
            { label: '推荐的怪', kind: 'grind', pts: a.ok.map(x => ({ m: x.m, x: x.x, z: x.z, label: x.e.n, href: X.link.enemy(x.e), tip: tip(x, ` · ${sgn(x.r.d)} · 继承点 ${pct(mCSP(x.r.d))} · 职阶点 ${pct(mCP(x.r.d))}`) })) },
            { label: '太强的怪', kind: 'enemy', pts: a.strong.map(x => ({ m: x.m, x: x.x, z: x.z, label: x.e.n, href: X.link.enemy(x.e), tip: tip(x, ' · 太强，绕开') })) },
            { label: '珍稀种', kind: 'unique', pts: a.uq.map(u => ({ m: u.m, x: u.x, z: u.z, label: u.u.name, href: X.link.enemy(X.idx.enemyHref[u.u.href] || u.u.href), tip: `<div class="tt-h"><div><b>${esc(u.u.name)}</b><small>珍稀种 · Lv ${u.lv}</small></div></div>` })) }
          ];
          panel = X.mapPanel(host, layers, { h: 400 });
        }
      };
      const commit = () => { save(s); draw(); };

      el.addEventListener('click', e => {
        const b = e.target.closest('[data-lv]');
        if (b) { s.lv = Math.max(1, Math.min(99, s.lv + +b.dataset.lv)); q('#glv').value = s.lv; open = null; commit(); return; }
        const c = e.target.closest('[data-rg]');
        if (c) { const r = c.dataset.rg; if (s.off[r]) delete s.off[r]; else s.off[r] = 1; chips(); open = null; commit(); return; }
        const h = e.target.closest('.gr-h');
        if (h && !e.target.closest('a')) { const k = h.parentNode.dataset.k; open = open === k ? null : k; draw(); const o = el.querySelector('.gr-a.open'); if (o) o.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
      });
      q('#glv').addEventListener('change', e => { const v = parseInt(e.target.value, 10); if (v >= 1 && v <= 99) { s.lv = v; open = null; commit(); } else e.target.value = s.lv; });
      chips(); planLine(); draw();
    }
  });
})();

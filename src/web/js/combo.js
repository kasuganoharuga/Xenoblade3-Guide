/* Battle combo planner for the main story. Build a legal palette for each
   person before counting coverage. A reaction bonus is not a reaction. */
(function () {
  'use strict';
  const X = window.XB3;
  if (X.fr) return;
  const { esc, enc, MAIN6 } = X;
  const names = { smash: ['破防','倒地','浮空','猛击'], burst: ['破防','倒地','眩晕','爆裂'] };
  const modeOf = s => ['burst','off'].includes(s.combo) ? s.combo : 'smash';
  const limits = [4, 2, 1, 1], minimum = [3, 1, 1, 1];
  const reaction = effect => {
    const m = /(?:^|\s)(正面|侧面|背面)?(破防|倒地|晕眩|眩晕|浮空|猛击|爆裂)(?=$|\s|（英雄版）)/.exec(effect || '');
    return m && { step: m[2] === '晕眩' ? '眩晕' : m[2], side: m[1] || '' };
  };
  const canUse = (a, who, hero) => (!a.heroOnly || hero) && (!a.users || a.users.split('、').includes(who));
  const arts = new Map(X.classes.map(c => [c.name, c.arts.flatMap(a => {
    const fx = reaction(a.effect);
    if (!fx) return [];
    const level = +(/Lv\.?(\d+)/.exec(a.mastery)?.[1] || 0);
    return [{ ...fx, name:a.name, src:c.name, faction:c.faction, level, talent:!!a.talent, users:a.users, heroOnly:!!a.heroOnly }];
  })]));
  const classBit = new Map(X.classes.map((c, i) => [c.name, 1 << i]));
  const count = n => { let k = 0; for (; n; n &= n - 1) k++; return k; };

  // Mixed radix (5 x 3 x 2 x 2) holds the four simultaneous target counts.
  // Single-person masks cannot give two credits for the same reaction.
  const counts = Array.from({length:60}, (_, n) =>
    [n % 5, Math.floor(n / 5) % 3, Math.floor(n / 15) % 2, Math.floor(n / 30)]);
  const add = counts.map(a => Array.from({length:16}, (_, mask) => {
    let code = 0;
    for (let j = 3; j >= 0; j--) {
      const v = a[j] + ((mask >> j) & 1);
      if (v > limits[j]) return -1;
      code = code * (limits[j] + 1) + v;
    }
    return code;
  }));

  // At most 16 choices after resolving conflicts between specific arts.
  // Never spend a talent slot or a second master slot to fill the same link.
  function bundles(list, slots) {
    const best = [];
    function visit(j, mask, equipped, regular, master, talent, cost) {
      if (j === 4) {
        if (!best[mask] || cost < best[mask].cost) best[mask] = {mask, arts:equipped.slice(), cost};
        return;
      }
      visit(j+1, mask, equipped, regular, master, talent, cost);
      for (const a of list[j]) {
        const t = talent + Number(a.talent);
        const m = master + Number(a.slot === 'master');
        const r = regular + Number(a.slot === 'class');
        if (m > slots || t > 1 || r > 3) continue;
        // Prefer quick regular arts, spread duties, avoid positional checks.
        const extra = (a.talent ? 45 : 0) + (a.side ? 4 : 0) + (a.inherited ? 2 : 0) + 7 * equipped.length;
        equipped.push(a);
        visit(j+1, mask | (1 << j), equipped, r, m, t, cost + extra);
        equipped.pop();
      }
    }
    visit(0, 0, [], 0, 0, 0, 0);
    return best.filter(Boolean);
  }

  function create(s, team, options, heroes, keep, lucky = false) {
    const mode = modeOf(s);
    if (mode === 'off') return null;
    const labels = names[mode], level = X.field.level(), slots = level >= 40 ? 3 : level >= 20 ? 2 : 1;
    const talents = s.comboTalent !== false;
    const learned = X.store.get('soul', {});
    const known = (X.soulhack || []).filter(a => a.t === 'a' && (a.init || learned[a.k]));
    const sources = team.flatMap(c => arts.get(c.name));
    const cache = new Map();
    const palette = (c, who, hero) => {
      // After drawing Lucky Seven, Noah no longer has the base class palette.
      if (!c || (lucky && who === '诺亚')) return [{ mask:0, arts:[], cost:0 }];
      const id = who + '|' + c.name;
      if (cache.has(id)) return cache.get(id);
      const list = labels.map(()=>[]);
      const put = a => {
        const j = labels.indexOf(a.step);
        if (j >= 0 && (talents || !a.talent)) list[j].push({...a, j, who, hero});
      };
      if (c.name === '灵魂骇客' && !hero) {
        // The two sides of a Soulhacker palette use the soul-hack checklist.
        for (const a of known) {
          const fx = reaction(a.fx);
          if (fx) put({ ...fx, name:a.n, src:c.name, soul:true, slot:a.fac === '科维斯' ? 'class' : 'master' });
        }
      } else {
        const own = arts.get(c.name);
        for (const a of own) {
          if (!canUse(a, who, hero)) continue;
          if (hero && !a.heroOnly && !a.users && own.some(b=>b.heroOnly && b.step === a.step && b.talent === a.talent)) continue;
          put({...a, slot:a.talent ? 'talent' : 'class'});
        }
        if (!hero) for (const a of sources) {
          if (a.src === c.name || !a.level || !canUse(a, who, false)) continue;
          if (a.talent ? a.level !== 20 : a.faction === c.faction) continue;
          if (X.plan.rank(s, a.src, who) < a.level) continue;
          put({...a, slot:a.talent ? 'talent' : 'master', inherited:true});
        }
      }
      const out = bundles(list, slots);
      cache.set(id, out);
      return out;
    };
    const heroSteps = c => [...new Set(palette(c,c.hero.name,true).flatMap(b=>b.arts.map(a=>a.step)))];

    // Evaluate the existing team first. If slots are missing, also compare
    // other known classes and heroes. Pins are absolute, including hero pins.
    const choices = (base, expand) => [...base.picks, base.hero].map((orig,i) => {
      const hero = i === 6, who = MAIN6[i];
      const allowed = [orig];
      if (expand && !hero && orig.k && s.pin[who] !== orig.k) {
        for (const x of options[i]) {
          if (x.k === orig.k) continue;
          allowed.push({ ...x, ...(x.early ? { goal:20, learn:1 } : {}), comboFrom:orig.k });
        }
      }
      if (expand && hero) for (const h of heroes) if (h.k !== orig.k) allowed.push(h);
      return allowed.map(x => ({
        x, bit:hero ? 0 : classBit.get(x.k) || 0,
        lost: Number(!hero && orig.learn && !x.learn),
        early: Number(!hero && orig.learn && !orig.early && x.early),
        change: Number(x !== orig) * (keep && orig.keep ? 8 : 1),
        teach: hero ? x.lack : x.teach,
        sets: palette(x.c, hero ? x.n : who, hero)
      }));
    });

    // For each combination of reaction counts and role counts, retain a
    // preferred path and a back pointer. The hero participates only once.
    const preferred = (a,b) => {
      for (let j=0; j<a.length; j++) if (a[j] !== b[j]) return a[j] > b[j];
      return false;
    };
    const search = (base, expand, fill) => {
      const rows = choices(base, expand);
      let states = [{code:0, def:0, atk:0, heal:0, used:0, teach:0, loss:0, early:0, changes:0, cost:0}];
      for (const row of rows) {
        const next = [];
        for (const v of row) for (const a of states) {
          const used = a.used | v.bit, teach = a.teach | v.teach;
          const loss = a.loss + v.lost, early = a.early + v.early;
          const changes = a.changes + v.change;
          const def = a.def + (v.x.role===1), atk = a.atk + (v.x.role===2), heal = a.heal + (v.x.role===3);
          const offset = 60 * (def * 8 + atk);
          const tie = ((((loss * 7 - count(teach)) * 7 - count(used)) * 7 + early) * 64 + changes);
          for (const b of v.sets) {
            const code = add[a.code][b.mask];
            if (code < 0) continue;
            const key = offset + code, cost = a.cost + b.cost, prev = next[key];
            if (prev && (prev.tie < tie || (prev.tie === tie && prev.cost <= cost))) continue;
            next[key] = {code, def, atk, heal, used, teach, loss, early, changes, cost, tie, prev:a, x:v.x, arts:b.arts};
          }
        }
        states = next.filter(Boolean);
      }
      const deficit = a => Math.max(0,2-a.def) + Math.max(0,2-a.atk) + Math.max(0,2-a.heal);
      let best = null;
      for (const a of states) {
        const ns = counts[a.code];
        const present = ns.filter(n=>n>0).length;
        const prefix = ns.includes(0) ? ns.indexOf(0) : 4;
        const roles = -deficit(a), teaching = count(a.teach);
        // Secure a playable route first. Prefer 3 separate breakers and one
        // topple before paying for optional backups. Avoid idle capped classes.
        const score = [present, prefix, Math.min(3,ns[0]), -a.loss,
          ...(fill ? [roles, teaching] : [teaching, roles]),
          count(a.used), -a.early, ns[0], ns[1], -a.changes, -a.cost];
        if (!best || preferred(score,best.score)) best = {score, state:a};
      }
      return best;
    };
    const fit = (base, fill) => {
      let best = search(base,false,fill);
      // In the dedicated farming guide, assign support arts to the selected
      // five and their hero without replacing a training slot for a reaction.
      if (!lucky && best.state.code !== 59) {
        const flex = search(base,true,fill);
        const priority = cs => {
          const v = counts[cs.state.code];
          return [v.filter(Boolean).length, v.includes(0) ? v.indexOf(0) : 4, v[0], v[1]];
        };
        // Keep the original plan if switching would not improve the combo.
        if (preferred(priority(flex),priority(best)) && preferred(flex.score,best.score)) best = flex;
      }
      const picks = [], members = [];
      for (let a=best.state; a.prev; a=a.prev) {
        picks.unshift(a.x);
        members.unshift(a.arts);
      }
      const hero = picks.pop();
      const steps = labels.map((label,j) => ({
        label, goal:limits[j], min:minimum[j], arts:members.flat().filter(a=>a.j===j)
      }));
      return {picks,hero,combo:{mode,steps,level,slots,talents,members,
        heroChange:hero.k !== base.hero.k, covered:steps.every(t=>t.arts.length>=t.min)}};
    };
    return {fit, heroSteps};
  }
  function source(a) {
    if (a.soul) return '灵魂骇入 · ' + (a.slot === 'master' ? '大师栏' : '职阶栏');
    if (a.inherited) return (a.talent ? '天赋' : '大师') + ' · ' + a.src + ' R' + a.level;
    return (a.hero ? '英雄' : '职阶') + (a.talent ? '天赋' : '战技');
  }
  function artLine(a, detailed) {
    const href = (a.soul ? '#/soul?q=' : '#/arts?q=') + enc(a.name);
    const tip = a.soul ? '' : ` data-tip="art:${esc(a.name)}"`;
    return `<a class="cb-art cb-i${a.j}" href="${href}"${tip}>
      <b>${detailed ? esc(a.who) : a.step}</b><span>${esc(a.name)}${a.side ? `<i>${a.side}</i>` : ''}</span><small>${esc(source(a))}</small></a>`;
  }
  function card(r, i) {
    const arts = r.combo?.members[i];
    if (!arts?.length) return '';
    return `<div class="cb-assigned">${arts.map(a=>artLine(a,false)).join('')}</div>`;
  }
  function helpFor(s, t) {
    const ideas = new Set();
    for (const c of X.classes) {
      if (!s.team[c.name]) continue;
      for (const a of arts.get(c.name)) {
        if (a.step !== t.label) continue;
        if (a.talent && s.comboTalent === false) {
          ideas.add(`开启「计入天赋战技」后可考虑${c.name}「${a.name}」`);
          continue;
        }
        const h = c.hero?.name;
        if (h && !MAIN6.includes(h) && canUse(a,h,true)) {
          ideas.add(`${s.pin.hero && h !== s.pin.hero ? '解除英雄锁定后可选' : '英雄'}${h}「${a.name}」`);
        }
        if (c.affinity.length && !a.heroOnly && MAIN6.some(w=>canUse(a,w,false))) {
          ideas.add(`${c.name}「${a.name}」${a.level && !a.talent ? '，R'+a.level+' 可继承' : ''}`);
        }
      }
    }
    const hints = [...ideas].slice(0,3).map(esc);
    if (s.team['灵魂骇客']) {
      const soul = X.soulhack.find(a=>a.t==='a' && reaction(a.fx)?.step===t.label);
      if (soul) hints.push(`<a href="#/soul?q=${enc(soul.n)}">核对灵魂骇入「${esc(soul.n)}」</a>`);
    }
    return hints.join(' / ') || '已勾选职阶中没有对应战技。请检查已解锁职阶。';
  }
  function panel(s, r, focus) {
    const m = modeOf(s), co = r.combo;
    const tabs = [['smash','猛击优先'],['burst','爆裂优先'],['off','仅练级']];
    const heading = `<div class="cb-head"><h3>战技连击</h3>
      <div class="cb-modes" role="group" aria-label="战技连击优先级">${tabs.map(([k,label])=>`<button data-combo="${k}" aria-pressed="${k===m}">${label}</button>`).join('')}</div>
      ${co ? `<label><input type="checkbox" id="cb-talent"${co.talents ? ' checked' : ''}>计入天赋战技</label>
      <a class="cb-level" href="#/grind" title="去练级推荐调整队伍等级">队伍 Lv ${co.level} · 大师战技 ${co.slots} 格 ↗</a>`
         : '<span class="small mut">按原练级规则配队，不调整连击。</span>'}</div>`;
    if (!co) return `<section class="cb-box" id="pl-combo">${heading}</section>`;
    const shortage = co.steps.filter(t=>t.arts.length<t.min);
    const status = shortage.length ? shortage.map(t=>t.label+'缺 '+(t.min-t.arts.length)+' 人').join(' · ') : '连击已配齐';
    const which = focus != null ? co.steps[focus] : null;
    return `<section class="cb-box" id="pl-combo" aria-label="战技连击">
      ${heading}
      <div class="cb-track">${co.steps.map((t,j)=>{
        const n=t.arts.length;
        return `<button class="cb-step cb-i${j}${n<t.min?' short':''}" data-reaction="${j}" aria-expanded="${j===focus}" title="查看${t.label}战技分配">
          <span class="cb-name"><b>${t.label}</b><strong>${n} 人</strong><small>目标 ${t.min}${t.goal>t.min?'–'+t.goal:''}</small></span>
          <span class="cb-doers">${n ? t.arts.map(a=>esc(a.who)).join(' · ') : '暂无可用战技'}</span></button>`;
      }).join('')}</div>
      <div class="cb-foot"><b class="${co.covered?'ok':'gap'}">${status}</b>
        <span>${co.heroChange && r.hero ? '英雄选用'+esc(r.hero.n)+'。' : ''}按携带人数统计，含英雄。点上方环节查看招式。${co.members.some(row=>row.some(a=>a.talent))?'天赋战技需等待填充。':''}</span></div>
      ${which ? `<div class="cb-expanded">${which.arts.map(a=>artLine(a,true)).join('')}
        ${which.arts.length<which.min ? `<div class="cb-ideas">${which.label}可选来源　${helpFor(s,which)}</div>` : ''}</div>` : ''}
    </section>`;
  }
  X.combo = { create, modeOf, card, panel, reaction, canUse };
})();
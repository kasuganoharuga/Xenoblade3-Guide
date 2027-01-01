/* XB3 Guide — pages: home, builds, classes, arts, characters, search */
(function () {
  'use strict';
  const X = window.XB3, I = X.idx, esc = X.esc, nl2br = X.nl2br, enc = X.enc;
  const roleTag = r => r && X.ROLE[r] ? `<span class="tag ${X.ROLE[r].key}">${X.ico.role(r, 14)}${X.ROLE[r].name}</span>` : '';
  const facTag = f => f ? `<span class="tag ${X.FACTION[f] || ''}">${esc(f)}</span>` : '';
  const stageById = id => X.builds.stages.find(s => s.id === id) || X.builds.stages[0];
  const qImg = url => url ? `<img src="${esc(X.thumb(url))}" loading="lazy" onerror="if(!this.dataset.r){this.dataset.r=1;this.src='${esc(url)}'}else{this.style.visibility='hidden'}">` : '<div class="qph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3l2.2 5.6L20 9.3l-4.4 3.9 1.3 5.8L12 16l-4.9 3 1.3-5.8L4 9.3l5.8-.7z"/></svg></div>';
  // hand-written NS2 hero quest data replaces the placeholder from the site scrape
  if (X.ns2quest && I.cls['光剑士']) I.cls['光剑士'].quest = X.ns2quest;
  // [[地点]] → map link, {{任务}} → side quest page or the hero whose quest it is
  const qMark = s => esc(s).replace(/\[\[(.+?)\]\]/g, (_, n) => {
    const l = X.locations.find(o => o.name === n && o.pts && o.pts[0] && I.map[o.pts[0].m]);
    return l ? `<a class="qlnk" href="${X.link.map(l.pts[0].m, 'loc=' + enc(n))}" title="在地图上查看">${n}</a>` : `<b>${n}</b>`;
  }).replace(/\{\{(.+?)\}\}/g, (_, n) => {
    if (I.quest && I.quest[n]) return `<a class="qlnk" href="#/quests?k=${enc(n)}">「${n}」</a>`;
    const h = X.heroq.find(o => o.join === n || o.wake === n);
    return h ? `<a class="qlnk" href="${X.link.chara(h.hero)}" title="${esc(h.hero)}的${h.join === n ? '加入' : '觉醒'}任务">「${n}」</a>` : `「${n}」`;
  });
  X.questBox = (title, info, label) => {
    if (!title && !info) return '';
    info = info || {};
    const big = !!info.steps;
    const sec = (h, body) => body ? `<div class="qb-h">${h}</div>${body}` : '';
    return `<div class="quest${big ? ' big' : ''}">${big ? '' : qImg(info.thumb)}<div><span class="tag ${label === '觉醒任务' ? 'agnus' : 'keves'}">${label}</span> <b>${esc(title || '')}</b>${info.zh ? ` <span class="small mut">暂译「${esc(info.zh)}」</span>` : ''}
      <div class="small mut" style="margin-top:4px">${info.lv ? `推荐 Lv <span class="num">${info.lv}</span>` : ''}${info.chapter ? '　' + esc(info.chapter) : ''}</div>
      ${info.cond ? `<div class="d">条件：${esc(info.cond)}</div>` : ''}${info.summary ? `<div class="d">${esc(info.summary)}</div>` : ''}
      ${(info.pre || []).map(p => `<div class="d">${qMark(p)}</div>`).join('')}
      ${sec('开始地点', info.start && `<div class="d">${qMark(info.start)}</div>`)}
      ${sec('怎么去', info.route && `<div class="d">${qMark(info.route)}</div>`)}
      ${sec('任务流程', info.steps && `<ol class="qb-steps">${info.steps.map(s => `<li>${qMark(s)}</li>`).join('')}</ol>`)}
      ${info.blocked ? `<div class="qwarn">${qMark(info.blocked)}</div>` : ''}
      ${sec('奖励', info.reward && `<div class="d">${esc(info.reward)}</div>`)}
      ${sec('提示', info.tips && `<ul class="qb-tips">${info.tips.map(s => `<li>${qMark(s)}</li>`).join('')}</ul>`)}
      ${info.note ? `<div class="d qb-note">${qMark(info.note)}</div>` : ''}</div></div>`;
  };

  /* ================= HOME ================= */
  X.page('home', {
    title: '首页',
    render(el) {
      const st = stageById(X.stage());
      const n = { cls: X.classes.filter(c => !c.isFr).length, arts: Object.keys(I.art).length, skills: Object.keys(I.skill).length, items: X.items.length, enemies: X.enemies.length, unique: X.unique.length, loc: X.locations.length, maps: X.maps.length };
      const tile = (href, title, sub, col, svg) => `<a class="tile" href="${href}"><span class="ti" style="background:${col}22;color:${col};box-shadow:inset 0 0 0 1px ${col}55">${svg}</span><div><b>${title}</b><small>${sub}</small></div></a>`;
      el.innerHTML = `
      <div class="hero-banner">
        <div class="hb-art"><img src="img/chara/${enc('弥央')}.png" onerror="this.remove()"><img src="img/chara/${enc('诺亚')}.png" onerror="this.remove()"></div>
        <h1><span>异度之刃3 攻略手册</span></h1>
        <p>${esc(X.runs.label())} · ${esc(X.progressLabel(st))}　${X.store.get('grind',{})?.lv ? '队伍 Lv '+X.field.level() : '参考 '+esc(st.lv)}</p>
        <div class="row">${X.chapter()>=6||X.runs.id?'<a class="btn gold" href="#/endgame">通关指南 →</a>':'<a class="btn gold" href="#/awakening">英雄觉醒</a>'}<a class="btn" href="#/builds">职阶规划</a><a class="btn" href="#/map">互动地图</a></div>
      </div>
      ${X.journeyHome(st)}
      <h2 class="sec">快速入口</h2>
      <div class="tiles">
        ${tile('#/builds/' + esc(st.id), '本章参考配置', '查看推荐队伍 · 更改章节', '#ffc46b', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19V5M4 19h16M8 15l4-5 3 3 5-7"/></svg>')}
        ${tile('#/classes', '职阶图鉴', n.cls + ' 个职阶，含光剑士', '#ff6b6b', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.5 3.5l6 6-9 9-6-6zM3 21l4.5-4.5"/></svg>')}
        ${tile('#/arts', '战技与技能', '可继承来源一览', '#c49bff', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><path d="M12 7l1.6 3.4L17 12l-3.4 1.6L12 17l-1.6-3.4L7 12l3.4-1.6z"/></svg>')}
        ${tile('#/items', '素材图鉴', '采集点 / 掉落 / 商店', '#5be3a0', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3c4 3 6 6 6 9a6 6 0 0 1-12 0c0-3 2-6 6-9z"/></svg>')}
        ${tile('#/collect', '收集手册', '按地区打勾记录进度', '#5cc8ff', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8l2 2 4-4"/></svg>')}
        ${tile('#/map', '互动地图', '地标 / 宝箱 / 珍稀种', '#ff7a59', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/></svg>')}
        ${tile('#/unique', '珍稀种', n.unique + ' 场，查找地图与墓碑', '#ff4d6d', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>')}
        ${tile('#/gems', '宝石制作', '对比配方与清理需求', '#4dabff', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l8.5 5v10L12 22l-8.5-5V7z"/></svg>')}
      </div>
      <details class="journey-extra"><summary>本章参考队伍 · ${esc(st.name)}</summary>
        <p>${esc(st.summary)}</p><div class="chips">${st.team.map(m => `<a class="chip" href="${X.link.cls(m.cls)}">${X.avatar(m.c,24)}${esc(m.c)} · ${esc(m.cls)}</a>`).join('')}</div>
      </details>
      <details class="journey-extra"><summary>NS2 版追加内容</summary>
        <div class="row">${X.chip.chara('迦具夜')} ${X.chip.cls('光剑士')} <a class="btn sm" href="#/builds/ns2">查看推荐配置</a></div>
        <p>第六章起，在嘉登西亚地区第三石柱遗迹附近触发加入任务。完整步骤与译名说明见角色页。</p>
      </details>
      <h2 class="sec">数据一览</h2>
      <div class="stat-row">
        ${[['职阶', n.cls], ['战技', n.arts], ['技能', n.skills], ['收藏道具', n.items], ['怪物', n.enemies], ['珍稀种', n.unique], ['地点', n.loc], ['地图', n.maps]].map(([a, b]) => `<div class="stat"><b>${b}</b><small>${a}</small></div>`).join('')}
      </div>`;
    }
  });

  /* ================= BUILDS ================= */
  function artSlot(memberCls, name) {
    const src = I.artSrc[name], c = I.cls[memberCls];
    let bad = '';
    if (!src) bad = '找不到该战技的继承来源';
    else if (src.cls === memberCls) bad = '本职阶自带战技';
    else if (c && src.faction === c.faction) bad = '阵营相同，无法装备';
    return `<div class="slot${bad ? ' bad' : ''}">${X.chip.art(name, 26)}<span></span><span class="src">${bad ? esc(bad) : `来自 <a href="${X.link.cls(src.cls)}">${esc(src.cls)}</a> R${src.lv}`}</span></div>`;
  }
  function skillSlot(memberCls, name) {
    const src = I.skillSrc[name];
    let bad = '';
    if (!src) bad = '找不到该技能的继承来源';
    else if (src.cls === memberCls) bad = '本职阶自带技能';
    return `<div class="slot${bad ? ' bad' : ''}">${X.chip.skill(name, 24)}<span></span><span class="src">${bad ? esc(bad) : `来自 <a href="${X.link.cls(src.cls)}">${esc(src.cls)}</a> R${src.lv}${src.lv > 10 ? (X.plan.cap(X.plan.load(), src.cls) === 20 ? ' ✓' : ' ★') : ''}`}</span></div>`;
  }
  function memberCard(m) {
    const c = I.cls[m.cls]; const rk = c ? (X.ROLE[c.role] || {}).key : '';
    const pic = X.portrait(m.c);
    const hq = I.heroq[m.c];
    return `<div class="mem r-${rk}">
      <div class="mem-hd"><div class="pt">${hq && hq.heroIcon != null ? X.ico.hero(hq.heroIcon, 70) : pic ? `<img src="${esc(pic)}" loading="lazy">` : ''}</div>
        <div><div class="nm">${esc(m.c)}</div><div class="cl"><a href="${X.link.cls(m.cls)}" data-tip="cls:${esc(m.cls)}">${esc(m.cls)}</a></div>
        <div class="row" style="gap:5px;margin-top:5px">${c ? roleTag(c.role) + facTag(c.faction) : ''}${c && c.ns2 ? '<span class="tag ns2">NS2</span>' : ''}</div></div>
        <span class="jb">${X.ico.job(c, 54)}</span></div>
      <div class="slot-t">大师战技</div>
      <div class="slots">${m.arts.length ? m.arts.map(a => artSlot(m.cls, a)).join('') : '<div class="slot-none">暂不需要（使用职阶自带战技）</div>'}</div>
      <div class="slot-t">大师技能</div>
      <div class="slots">${m.skills.length ? m.skills.map(s => skillSlot(m.cls, s)).join('') : '<div class="slot-none">暂不需要</div>'}</div>
      ${m.note ? `<div class="note">${esc(m.note)}</div>` : ''}
    </div>`;
  }
  X.page('builds', {
    title: '阶段职阶配置',
    render(el, args) {
      const B = X.builds;
      const cur = args[0] || X.stage();
      const st = stageById(cur);
      const my = X.stage();
      const myIdx = B.stages.findIndex(s => s.id === my);
      const hero = st.hero;
      const hc = hero ? (I.heroq[hero.name] || {}) : null;
      const heroCls = hc && hc.cls ? hc.cls : (hero && hero.name === '迦具夜' ? '光剑士' : null);
      el.innerHTML = X.ui.hdr('阶段职阶配置', '按剧情进度推荐的队伍。每名角色都列出职阶、大师战技和大师技能，来源职阶和需要的职阶等级会自动标出（★ 待觉醒，✓ 已解锁上限）。把鼠标放在战技或技能上可以看到详细效果。', `<button class="btn gold" id="setMy">${my === st.id ? '✔ 这是我的进度' : '设为我的进度'}</button>`) +
        `<div class="timeline">${B.stages.map((s, i) => `<button data-id="${s.id}" class="${s.id === st.id ? 'on' : ''} ${i < myIdx ? 'done' : ''} ${s.ns2 ? 'ns2' : ''}"><b>${esc(s.name.replace(/（.*?）/, ''))}</b><small>${esc(s.lv)}</small></button>`).join('')}</div>
        ${st.id === 's7' || X.store.get('finished',false) ? `<label class="finish-story"><input type="checkbox" id="finishStory" ${X.store.get('finished',false) ? 'checked' : ''}> 已通关本篇 · 显示通关后任务</label> <a class="btn sm" href="#/endgame">通关指南 →</a>` : ''}
        <div class="panel stage-sum"><div><div class="row"><h2>${esc(st.name)}</h2><span class="tag num">${esc(st.lv)}</span>${st.ns2 ? '<span class="tag ns2">NS2</span>' : ''}</div><p>${esc(st.summary)}</p>
          ${st.heroesNew.length ? `<div class="row" style="margin-top:12px"><span class="mut small">本阶段新英雄</span>${st.heroesNew.map(h => X.chip.chara(h, 24)).join('')}</div>` : ''}</div></div>
        <h2 class="sec">主角 6 人<small>点击职阶名查看职阶详情</small></h2>
        <div class="team">${st.team.map(memberCard).join('')}</div>
        ${hero ? `<h2 class="sec">英雄（第 7 人）</h2>
          <div class="team"><div class="mem hero-m r-${heroCls && I.cls[heroCls] ? X.ROLE[I.cls[heroCls].role].key : ''}">
            <div class="mem-hd"><div class="pt">${hc && hc.heroIcon != null ? X.ico.hero(hc.heroIcon, 70) : X.portrait(hero.name) ? `<img src="${esc(X.portrait(hero.name))}">` : ''}</div>
              <div><div class="nm"><a href="${X.link.chara(hero.name)}" style="color:inherit">${esc(hero.name)}</a></div><div class="cl">${heroCls ? `<a href="${X.link.cls(heroCls)}">${esc(heroCls)}</a>` : ''}</div>
              <div class="row" style="gap:5px;margin-top:5px">${heroCls && I.cls[heroCls] ? roleTag(I.cls[heroCls].role) : ''}</div></div>
              <span class="jb">${X.ico.job(I.cls[heroCls], 54)}</span></div>
            <div class="note">${esc(hero.note)}</div>
            ${hero.alt && hero.alt.length ? `<div class="slot-t">备选</div><div class="chips">${hero.alt.map(h => X.chip.chara(h, 24)).join('')}</div>` : ''}
          </div></div>` : ''}
        ${st.gems ? `<h2 class="sec">推荐宝石</h2><div class="grid g3">${st.gems.map(g => `<div class="panel"><b>${esc(g.role)}</b><div class="chips" style="margin-top:8px">${g.list.map(n => { const gi = X.gems.findIndex(x => x.name === n); return `<a class="chip" href="#/gems?g=${enc(n)}">${gi >= 0 ? X.ico.gem(gi, 22) : ''}<span>${esc(n)}</span></a>`; }).join('')}</div></div>`).join('')}</div>` : ''}
        <h2 class="sec">本阶段小贴士</h2><div class="panel"><ul class="tips">${st.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>
        <h2 class="sec">职阶系统要点</h2><div class="mech">${B.mechanics.map(m => `<div class="panel"><b>${esc(m.t)}</b>${esc(m.d)}</div>`).join('')}</div>`;
      el.querySelector('.timeline').onclick = e => { const b = e.target.closest('button'); if (b) location.hash = '#/builds/' + b.dataset.id; };
      const finish = el.querySelector('#finishStory');
      if (finish) finish.onchange = () => {
        X.setFinished(finish.checked);
        X.render();
      };
      el.querySelector('#setMy').onclick = () => {
        if (st.id !== 's7' && st.id !== 'ns2') X.store.set('finished', false);
        X.setStage(st.id); X.render();
      };
    }
  });

  /* ================= CLASSES ================= */
  X.page('classes', {
    title: '职阶',
    render(el, args, q) {
      let role = q.role || 'all', fac = q.fac || 'all', sort = q.sort || X.store.get('clsSort') || 'role';
      el.innerHTML = X.ui.hdr('职阶图鉴', X.fr ? '查看扩展剧情中各角色的专属职阶和战技。' : '全部职阶及其英雄。左侧色条代表定位：红色攻击者、蓝色防卫者、绿色治疗者。科维斯职阶只能装备安格努斯职阶的战技，安格努斯职阶只能装备科维斯职阶的战技。点开职阶可以看到推荐的大师战技、技能、宝石和饰品。') +
        `<div class="filters"><div id="ft0"></div><div id="ft1"></div><div id="ft2"></div></div><div id="cg"></div>`;
      const draw = () => {
        if (X.fr) fac = 'all';
        const ok = c => (role === 'all' || c.role == role) && (fac === 'all' || c.faction === fac);
        const base = X.classes.filter(c => !c.isFr && ok(c));
        const fr = X.classes.filter(c => c.isFr && (role === 'all' || c.role == role));
        const card = (c, o) => {
          const rk = (X.ROLE[c.role] || {}).key; const hero = c.hero && c.hero.name;
          const tags = `${c.isFr ? '<span class="tag fr">崭新的未来</span>' : facTag(c.faction)}${c.ns2 ? '<span class="tag ns2">NS2</span>' : ''}${o && o.dlc ? '<span class="tag dlc">扩展票</span>' : ''}`;
          const sub = o ? `<div class="how">${esc(o.how)}${o.lv ? `<span class="num"> · Lv${o.lv}</span>` : ''}</div>` : `<div class="small mut" style="margin-top:4px">${esc(c.weapon || '')}</div>`;
          return `<a class="cls-card r-${rk}${o ? ' ul' : ''}" href="${X.link.cls(c.name)}${c.isFr ? '?fr=1' : ''}">${o ? `<span class="ord num">${o.n}</span>` : ''}<span class="jb">${X.ico.job(c, 50)}</span><div><b>${esc(c.name)}</b><div class="meta">${tags}</div>${sub}</div>${hero ? `<span class="hero" title="${esc(hero)}">${X.avatar(hero, 36)}</span>` : ''}</a>`;
        };
        let html = '';
        if (sort === 'unlock') {
          const list = X.classrec.order.map(o => [I.cls[o.cls], I.unlock[o.cls]]).filter(([c]) => c && ok(c));
          const phases = [...new Set(list.map(([, o]) => o.ph))];
          for (const ph of phases) {
            const l = list.filter(([, o]) => o.ph === ph);
            html += `<h2 class="sec">${esc(ph)}<small>${l.length} 个</small></h2><div class="cls-grid ul">${l.map(([c, o]) => card(c, o)).join('')}</div>`;
          }
          if (html) html = `<div class="note-bar">按剧情推进顺序排列。英雄加入队伍后，主角就能学习他的职阶（适性字母越高学得越快）；职阶 Rank 15 以上的技能要先完成该英雄的觉醒任务。</div>` + html;
        } else {
          for (const r of [2, 1, 3]) { const l = base.filter(c => c.role === r); if (l.length) html += `<h2 class="sec">${X.ico.role(r, 20)} ${X.ROLE[r].name}<small>${l.length} 个</small></h2><div class="cls-grid">${l.map(c => card(c)).join('')}</div>`; }
        }
        if (fr.length && fac === 'all') html += `<h2 class="sec">崭新的未来（扩展剧情）<small>${fr.length} 个 · 只在扩展剧情中使用</small></h2><div class="cls-grid">${fr.map(c => card(c)).join('')}</div>`;
        el.querySelector('#cg').innerHTML = html || X.ui.empty('没有符合条件的职阶');
      };
      if (!X.fr) el.querySelector('#ft0').outerHTML = X.ui.tabs([{ k: 'role', label: '按定位' }, { k: 'unlock', label: '按解锁顺序' }], sort, k => { sort = k; X.store.set('clsSort', k); draw(); });
      el.querySelector('#ft1').outerHTML = X.ui.tabs([{ k: 'all', label: '全部定位' }, { k: '2', label: '攻击者' }, { k: '1', label: '防卫者' }, { k: '3', label: '治疗者' }], role, k => { role = k; draw(); });
      if (!X.fr) el.querySelector('#ft2').outerHTML = X.ui.tabs([{ k: 'all', label: '全部阵营' }, { k: '科维斯', label: '科维斯' }, { k: '安格努斯', label: '安格努斯' }], fac, k => { fac = k; draw(); });
      draw();
    }
  });

  const STATN = { HpMax: 'HP', Strength: '攻击力', PowHeal: '回复力', Dex: '灵巧', Agility: '敏捷' };
  X.page('class', {
    title: a => a[0] || '职阶',
    render(el, args, q) {
      const name = args[0];
      const c = q.fr ? (I.frCls[name] || I.cls[name]) : (I.cls[name] || I.frCls[name]);
      if (!c) { el.innerHTML = X.ui.empty('找不到职阶：' + name); return; }
      const rk = (X.ROLE[c.role] || {}).key;
      const hero = c.hero?.name || X.heroq.find(h => h.cls === name)?.hero;
      const hq = (c.quest || (hero && I.heroq[hero])) || null;
      const heroPic = hero && X.portrait(hero);
      const stages = X.builds.stages.filter(s => s.team.some(m => m.cls === c.name) || (s.hero && (I.heroq[s.hero.name] || {}).cls === c.name));
      const artRow = a => {
        const inh = /Lv\.?\d+/.test(a.mastery || '') && !a.talent;
        const tag = a.talent ? `<span class="inh t">天赋战技${a.heroOnly ? '（英雄版）' : ''}</span>` : a.heroOnly ? '<span class="inh h">英雄专属</span>' : inh ? `<span class="inh">可继承 · Rank ${a.mastery.replace(/\D/g, '')}</span>` : '';
        return `<div class="art-row" data-tip="art:${esc(a.name)}">${X.ico.art(Object.assign({ cls: c.name }, a), 42)}<div><div class="t"><b>${esc(a.name)}</b><span class="tag">${esc(a.type || '')}</span>${tag}</div>
          <div class="nums">${a.ratio && a.ratio !== '---' ? `<span>倍率 <b>${esc(a.ratio)}</b></span>` : ''}${a.recharge ? `<span>填充 <b>${esc(a.recharge)}</b></span>` : ''}${a.hits ? `<span>段数 <b>${a.hits}</b></span>` : ''}${a.range ? `<span>${esc(a.range)}</span>` : ''}${a.fusion ? `<span>融合 ${esc(a.fusion)}</span>` : ''}</div>
          ${a.effect ? `<div class="d">${X.fxLinks ? X.fxLinks(a.effect, a.name).replace(/\n/g, '<br>') : nl2br(a.effect)}</div>` : ''}</div></div>`;
      };
      const skillRow = s => {
        const lv = /\d+/.exec(s.mastery || '');
        return `<div class="art-row">${X.ico.skill(s.iconId, 40)}<div><div class="t"><b>${esc(s.name)}</b>${lv ? `<span class="inh">可继承 · Rank ${lv[0]}${+lv[0] > 10 ? '（需觉醒任务）' : ''}</span>` : ''}</div><div class="d">${nl2br(s.effect)}</div></div></div>`;
      };
      const ws = c.weaponStats || {};
      const ul = !c.isFr && I.unlock[c.name];
      const rec = !c.isFr && X.classrec.cls[c.name];
      const opp = c.faction === '科维斯' ? '安格努斯' : '科维斯';
      const bestS = (c.affinity || []).filter(a => a.letter === 'S'), bestA = (c.affinity || []).filter(a => a.letter === 'A');
      const accRow = n => {
        const e = I.acc[n];
        return `<a class="acc-row" href="${X.accessories.route(n)}" data-tip="acc:${esc(n)}"><span class="acc-ic s${X.accStars(n)}"></span><div><b>${esc(X.accName(n))}<span class="st">${'◆'.repeat(X.accStars(n))}</span></b><div class="d">${e ? esc(e) : '<span class="bad">饰品库中找不到</span>'}</div></div></a>`;
      };
      const gemRow = g => `<div class="gem-row">${X.chip.gem(g, 24)}<span class="d">${esc(X.classrec.gemfx[g] || '')}</span></div>`;
      const recHtml = c.name===X.soulKit?.job ? `<h2 class="sec">灵魂骇客配装</h2>
        <div class="panel sh-class"><p>主角使用灵魂骇入习得的技能和战技。选择战斗类别，按当前习得进度和饰品库存配装。</p>
        <div class="chips">${X.soulKit.profiles.map(p=>`<a href="${X.soulKit.route(p.name)}" class="chip">${X.ico.role(p.role,17)}${p.name} · ${p.style}</a>`).join('')}</div></div>` : rec ? `
        <h2 class="sec">推荐配置<small>以通关前后、职阶 Rank 练满为前提 · 鼠标移到条目上查看效果</small></h2>
        <div class="rec">
          <div class="panel">
            ${rec.arts.length ? `<div class="slot-t">大师战技<small>（只能选${opp}职阶的战技）</small></div><div class="slots">${rec.arts.map(a => artSlot(c.name, a)).join('')}</div>
            <div class="slot-t">大师技能</div><div class="slots">${rec.skills.map(s => skillSlot(c.name, s)).join('')}</div>` : `<div class="slot-none" style="margin:0 0 6px">英雄专属职阶，战技和技能固定，不需要设置。</div>`}
            ${rec.note ? `<div class="note">${esc(rec.note)}</div>` : ''}
          </div>
          <div class="panel">
            <div class="slot-t">宝石</div><div class="gems">${rec.gems.map(gemRow).join('')}</div>
            <div class="slot-t">饰品　${X.accessories.guide(X.accessories.state())}</div><div class="accs">${X.accessories.classGear(c,rec.acc,accRow)}</div>
            ${bestS.length || bestA.length ? `<div class="slot-t">最适合的主角</div><div class="chips">${bestS.concat(bestA).map(a => `<a class="chip chara" href="${X.link.chara(a.name)}">${X.avatar(a.name, 24)}<span>${esc(a.name)}</span>${X.ui.letter(a.letter)}</a>`).join('')}</div>` : ''}
          </div>
        </div>` : '';
      el.innerHTML = `
        <div class="cls-hd r-${rk}">
          <div class="big">${X.ico.job(c, 96)}</div>
          <div><div class="row"><h1>${esc(c.name)}</h1>${roleTag(c.role)}${c.isFr ? '<span class="tag fr">崭新的未来</span>' : facTag(c.faction)}${c.ns2 ? '<span class="tag ns2">NS2 版新增</span>' : ''}</div>
            <div class="row small mut" style="margin-top:6px">武器：${esc(c.weapon || '—')}${hero ? `　英雄：<a href="${X.link.chara(hero)}">${esc(hero)}</a>` : ''}${ul ? `　<a class="ul-badge" href="#/classes?sort=unlock">解锁顺序 <b class="num">#${ul.n}</b> · ${esc(ul.ph)}</a>` : ''}</div>
            <div class="cap">${esc(c.caption || '')}</div></div>
          ${heroPic ? `<div class="heroimg"><img src="${esc(heroPic)}"></div>` : '<div></div>'}
        </div>
        ${X.awake?.inline(name) || ''}
        <div class="grid ${c.isFr ? '' : 'g2'}" style="margin-top:14px">
          <div class="panel"><b>职阶特性</b>
            ${(c.features || []).map(f => `<div class="feat"><span>${esc(f.label)}</span>${X.ui.letter(f.letter)}<div class="bar"><i style="width:${(f.value || 0) * 20}%"></i></div></div>`).join('')}
            ${ws.atk ? `<div class="row small" style="margin-top:12px;gap:16px"><span class="mut">武器攻击</span><b class="num">${ws.atk}${ws.atk2 ? ' / ' + ws.atk2 : ''}</b><span class="mut">暴击率</span><b class="num">${ws.crit}%${ws.crit2 ? ' / ' + ws.crit2 + '%' : ''}</b><span class="mut">格挡率</span><b class="num">${ws.block}%${ws.block2 ? ' / ' + ws.block2 + '%' : ''}</b></div>` : ''}
            ${c.rev ? `<div class="row small" style="margin-top:8px;gap:14px">${Object.keys(STATN).filter(k => c.rev[k] != null).map(k => `<span class="mut">${STATN[k]}</span><b class="num" style="color:${c.rev[k] > 100 ? 'var(--heal)' : c.rev[k] < 100 ? 'var(--atk)' : 'var(--tx)'}">${c.rev[k]}%</b>`).join('')}</div>` : ''}
            ${c.armor ? `<div class="small mut" style="margin-top:6px">物理防御 ${c.armor.physical}%　以太防御 ${c.armor.ether}%</div>` : ''}
          </div>
          <div class="panel" ${c.isFr ? 'hidden' : ''}><b>主角适性</b><span class="mut small">　字母越高，职阶等级提升越快</span>
            ${(c.affinity || []).length ? `<div class="aff" style="margin-top:10px">${c.affinity.map(a => `<div>${X.avatar(a.name, 40)}<span>${esc(a.name)}</span>${X.ui.letter(a.letter)}</div>`).join('')}</div>` : '<div class="mut small" style="margin-top:10px">这个职阶的主角无法使用（专属职阶）</div>'}
          </div>
        </div>
        ${recHtml}
        ${hq && (hq.join || hq.wake || hq.joinInfo) ? `<h2 class="sec">解锁方式${ul ? `<small>第 ${ul.n} 个解锁 · ${esc(ul.ph)}</small>` : ''}</h2><div class="grid g2">${hq.join || hq.joinInfo ? X.questBox(hq.join, hq.joinInfo, '加入任务') : `<div class="quest"><div class="qph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3l2.2 5.6L20 9.3l-4.4 3.9 1.3 5.8L12 16l-4.9 3 1.3-5.8L4 9.3l5.8-.7z"/></svg></div><div><span class="tag keves">加入</span> <b>${X.MAIN6.includes(hero) ? '初始职阶' : ul ? esc(ul.ph) : '主线剧情'}</b><div class="d">${X.MAIN6.includes(hero) ? '主角的初始职阶。第二章开放职阶变更后，其他主角也能使用。' : ul ? esc(ul.how) : '随主线剧情加入。'}</div></div></div>`}${hq.wake ? X.questBox(hq.wake, hq.wakeInfo, '觉醒任务') : ''}</div>${hq.src ? `<div class="small mut qb-src">${esc(hq.src)}</div>` : ''}` : ul ? `<h2 class="sec">解锁方式<small>第 ${ul.n} 个解锁 · ${esc(ul.ph)}</small></h2><div class="panel">${esc(ul.how)}</div>` : ''}
        <h2 class="sec">战技<small>${c.arts.length} 个${c.isFr ? '' : ' · 可继承的战技可装备到' + (c.faction === '科维斯' ? '安格努斯' : '科维斯') + '职阶上'}</small></h2>
        <div class="panel">${c.arts.map(artRow).join('')}</div>
        ${c.skills.length ? `<h2 class="sec">技能<small>${c.skills.length} 个</small></h2>
        <div class="panel">${c.skills.map(skillRow).join('')}</div>` : ''}
        ${stages.length ? `<h2 class="sec">在推荐配置中出现</h2><div class="chips">${stages.map(s => `<a class="chip" href="#/builds/${s.id}" style="padding:4px 12px">${esc(s.name)} · ${s.team.filter(m => m.cls === c.name).map(m => esc(m.c)).join('、') || '英雄'}</a>`).join('')}</div>` : ''}`;
    }
  });

  /* ================= ARTS & SKILLS ================= */
  X.page('arts', {
    title: '战技与技能',
    render(el, args, q) {
      let tab = X.fr ? 'arts' : q.t || 'arts', text = q.q || '', cls = '', onlyInh = false;
      const allArts = [];
      const seen = {};
      for (const c of X.classes) {
        for (const a of c.arts) { const k = c.name + '|' + a.name + '|' + (a.heroOnly ? 1 : 0); if (seen[k]) continue; seen[k] = 1; allArts.push(Object.assign({ cls: c.name, faction: c.faction }, a)); }
      }
      const allSkills = [];
      for (const c of X.classes) { if (c.isFr) continue; for (const s of c.skills) allSkills.push(Object.assign({ cls: c.name }, s)); }
      const clsNames = X.classes.map(c => c.name);
      el.innerHTML = X.ui.hdr(X.fr ? '战技' : '战技与技能', X.fr ? '按角色的专属职阶查找战技。' : '全部职阶的战技和技能。「可继承」一栏表示在该职阶达到哪个 Rank 后，可以把它作为大师战技或大师技能装备到其他职阶上。') +
        `<div id="tb"></div><div class="filters"><input class="inp" id="ftx" placeholder="名称 / 效果关键字" style="width:240px" value="${esc(text)}"><select class="inp" id="fcl"><option value="">全部职阶</option>${clsNames.map(n => `<option>${esc(n)}</option>`).join('')}</select><label class="layer"><input type="checkbox" id="fin">只看可继承</label><span class="mut small" id="cnt"></span></div><div class="tbl-wrap"><table class="tbl" id="tbl"></table></div><div id="soul"></div>`;
      if (X.fr) el.querySelector('#fin').closest('label').style.display = 'none';
      else el.querySelector('#tb').outerHTML = X.ui.tabs([{ k: 'arts', label: '战技', n: allArts.length }, { k: 'skills', label: '技能', n: allSkills.length }, { k: 'soul', label: '灵魂骇入技能', n: (X.soul.skills[0] || { rows: [] }).rows.length }], tab, k => { tab = k; draw(); });
      const tbl = el.querySelector('#tbl');
      const draw = () => {
        const t = text.toLowerCase();
        el.querySelector('.filters').style.display = tab === 'soul' ? 'none' : '';
        el.querySelector('.tbl-wrap').style.display = tab === 'soul' ? 'none' : '';
        el.querySelector('#soul').innerHTML = '';
        if (tab === 'arts') {
          const l = allArts.filter(a => (!cls || a.cls === cls) && (!onlyInh || (/Lv/.test(a.mastery) && !a.talent)) && (!t || (a.name + (a.effect || '') + a.type).toLowerCase().includes(t)));
          el.querySelector('#cnt').textContent = l.length + ' 条';
          tbl.innerHTML = `<thead><tr><th></th><th>战技</th><th>职阶</th><th>类型</th><th class="r">倍率</th><th class="r">填充</th><th>效果</th><th>可继承</th></tr></thead><tbody>${l.map(a => `<tr><td>${X.ico.art(a, 34)}</td><td><b>${esc(a.name)}</b></td><td>${X.chip.cls(a.cls, 20)}</td><td class="small">${esc(a.type)}</td><td class="r">${esc(a.ratio && a.ratio !== '---' ? a.ratio : '')}</td><td class="r small">${esc(a.recharge || '')}</td><td class="wrap small">${X.fxLinks ? X.fxLinks(a.effect, a.name) : esc(a.effect || '')}${a.range ? `<div class="mut">${esc(a.range)}</div>` : ''}</td><td>${a.talent ? '<span class="inh t">天赋</span>' : a.heroOnly ? '<span class="inh h">英雄专属</span>' : /Lv/.test(a.mastery) ? `<span class="inh">Rank ${a.mastery.replace(/\D/g, '')}</span>` : ''}</td></tr>`).join('')}</tbody>`;
        } else if (tab === 'skills') {
          const l = allSkills.filter(s => (!cls || s.cls === cls) && (!onlyInh || /\d/.test(s.mastery)) && (!t || (s.name + s.effect).toLowerCase().includes(t)));
          el.querySelector('#cnt').textContent = l.length + ' 条';
          tbl.innerHTML = `<thead><tr><th></th><th>技能</th><th>职阶</th><th>效果</th><th>可继承</th></tr></thead><tbody>${l.map(s => `<tr><td>${X.ico.skill(s.iconId, 32)}</td><td><b>${esc(s.name)}</b></td><td>${X.chip.cls(s.cls, 20)}</td><td class="wrap small">${esc(s.effect)}</td><td>${/\d/.test(s.mastery) ? `<span class="inh">Rank ${s.mastery.replace(/\D/g, '')}</span>` : ''}</td></tr>`).join('')}</tbody>`;
        } else {
          const t2 = X.soul.skills[0];
          el.querySelector('#soul').innerHTML = `<div class="panel" style="margin-bottom:12px;color:var(--tx2);line-height:1.7">灵魂骇客（特莱登的职阶）打倒特定珍稀种后可以获得这些技能，最多强化到最终阶段。<a class="btn sm" href="#/soul" style="margin-left:10px">打开灵魂骇入清单（含对应珍稀种和打勾记录）→</a></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th></th>${t2.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${t2.rows.map(r => `<tr><td>${X.ico.skill(r.skillIcon, 30)}</td>${r.cells.map((c, i) => `<td class="${i ? 'wrap small' : ''}">${i ? esc(c) : `<b>${esc(c)}</b>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
        }
      };
      el.querySelector('#ftx').oninput = e => { text = e.target.value.trim(); draw(); };
      el.querySelector('#fcl').onchange = e => { cls = e.target.value; draw(); };
      el.querySelector('#fin').onchange = e => { onlyInh = e.target.checked; draw(); };
      draw();
    }
  });

  /* ================= CHARACTERS ================= */
  const charaRole = c => ({ '攻击者': 2, '防卫者': 1, '防御者': 1, '治疗者': 3, '战斗者': 2 })[c.role] || 'sp';
  X.page('chara', {
    title: a => a[0] || '角色与英雄',
    render(el, args) {
      if (args[0]) return renderChara(el, args[0]);
      const main = X.MAIN6.map(n => I.chara[n]).filter(Boolean);
      const heroNames = X.fr ? [] : X.chara.map(c => c.name).filter(n => !X.MAIN6.includes(n));
      const heroes = heroNames.map(n => I.chara[n]).filter(Boolean);
      if (I.chara['迦具夜'] && !heroNames.includes('迦具夜')) heroes.push(I.chara['迦具夜']);

      const card = c => `<a class="ch-card" href="${X.link.chara(c.name)}">${c.pic ? `<img src="img/chara/${enc(c.pic)}" loading="lazy">` : (I.heroq[c.name] ? `<div style="position:absolute;inset:0;display:grid;place-items:center">${X.ico.hero(I.heroq[c.name].heroIcon, 120)}</div>` : '')}<span class="rl">${X.ico.role(charaRole(c), 22)}</span><div class="lab"><b>${esc(c.name)}</b><small>${X.ico.job(I.cls[c.cls] || I.frCls[c.cls], 16)}${esc(c.cls || '')}</small></div></a>`;
      if (X.fr) {
        el.innerHTML = X.ui.hdr('角色', '扩展剧情的角色与专属职阶。') + `<div class="ch-grid">${X.chara.map(card).join('')}</div>`;
        return;
      }
      el.innerHTML = X.ui.hdr('角色与英雄', '英雄加入队伍后，主角可以学习相应职阶。') +
        `<h2 class="sec">主角</h2><div class="ch-grid">${main.map(card).join('')}</div>
         <h2 class="sec">英雄<small>${heroes.length} 名</small></h2><div class="ch-grid">${heroes.map(card).join('')}</div>`;
    }
  });
  function renderChara(el, name) {
    const c = I.chara[name]; const hq = I.heroq[name];
    if (!c && !hq) { el.innerHTML = X.ui.empty('找不到角色：' + name); return; }
    const cl = c ? (I.cls[c.cls] || I.frCls[c.cls]) : I.cls[hq.cls];
    const ns2 = name === '迦具夜';
    const q = ns2 ? (I.cls['光剑士'].quest || {}) : hq;
    const stages = X.builds.stages.filter(s => s.team.some(m => m.c === name) || (s.hero && (s.hero.name === name || (s.hero.alt || []).includes(name))));
    el.innerHTML = `<div class="ch-detail"><div><div class="ch-pic">${c && c.pic ? `<img src="img/chara/${enc(c.pic)}">` : hq ? `<div style="display:grid;place-items:center;height:100%">${X.ico.hero(hq.heroIcon, 220)}</div>` : ''}</div></div>
      <div><div class="row"><h1 style="margin:0;font-size:30px">${esc(name)}</h1>${c ? `<span class="tag">${X.ico.role(charaRole(c), 14)}${esc(c.role || '')}</span>` : ''}${ns2 ? '<span class="tag ns2">NS2 版新英雄</span>' : ''}</div>
        <div class="panel" style="margin-top:14px"><dl class="kv">
          ${cl ? `<dt>职阶</dt><dd>${X.chip.cls(cl.name, 22)}</dd>` : ''}
          ${c && c.weapon ? `<dt>武器</dt><dd>${esc(c.weapon)}</dd>` : ''}
          ${c && c.age ? `<dt>年龄</dt><dd>${esc(c.age)}</dd>` : ''}
          ${c && c.faction ? `<dt>阵营</dt><dd>${esc(c.faction)}</dd>` : ''}
          ${c && c.belong ? `<dt>所属</dt><dd>${esc(c.belong)}</dd>` : ''}
          ${c && c.cv ? `<dt>声优</dt><dd>${esc(c.cv)}</dd>` : ''}
          ${c && c.design ? `<dt>设计</dt><dd>${esc(c.design)}</dd>` : ''}
        </dl></div>
        ${X.awake?.inline(cl?.name) || ''}
        ${q && (q.join || q.joinInfo || q.wake) ? `<h2 class="sec">英雄任务</h2><div class="grid" style="gap:10px">${q.join || q.joinInfo ? X.questBox(q.join, q.joinInfo, '加入任务') : ''}${q.wake ? X.questBox(q.wake, q.wakeInfo, '觉醒任务') : ''}</div>${q.src ? `<div class="small mut qb-src">${esc(q.src)}</div>` : ''}` : ''}
        ${c && c.bio ? `<details class="journey-extra"><summary>人物介绍 · 含剧情</summary><div class="bio">${esc(c.bio)}</div></details>` : ''}
        ${stages.length ? `<h2 class="sec">在推荐配置中出现</h2><div class="chips">${stages.map(s => `<a class="chip" style="padding:4px 12px" href="#/builds/${s.id}">${esc(s.name)}${(s.team.find(m => m.c === name) || {}).cls ? ' · ' + esc(s.team.find(m => m.c === name).cls) : ''}</a>`).join('')}</div>` : ''}
      </div></div>`;
  }

  /* ================= SEARCH ================= */
  let SIDX = null;
  function buildSearch() {
    SIDX = [];
    for (const c of X.classes) SIDX.push({ t: '职阶', n: c.name, s: (c.isFr ? '崭新的未来 · ' : '') + (X.ROLE[c.role] || {}).name, h: X.link.cls(c.name) + (c.isFr ? '?fr=1' : ''), ic: () => X.ico.job(c, 22) });
    for (const n in I.art) SIDX.push({ t: '战技', n, s: I.art[n].cls || '', h: '#/arts?t=arts&q=' + enc(n), tip: 'art:' + n, ic: () => X.ico.art(I.art[n], 22) });
    for (const n in I.skill) SIDX.push({ t: '技能', n, s: I.skill[n].cls || '', h: '#/arts?t=skills&q=' + enc(n), tip: 'skill:' + n, ic: () => X.ico.skill(I.skill[n].iconId, 22) });
    for (const c of X.chara) SIDX.push({ t: '角色', n: c.name, s: c.cls, h: X.link.chara(c.name), ic: () => X.avatar(c.name, 22) });
    for (const it of X.items) SIDX.push({ t: '素材', n: X.itemLabel(it), s: it.fr ? '崭新的未来' : (it.rg || []).join(' '), h: X.link.item(it.k), tip: 'item:' + it.k, ic: () => X.ico.item(it, 22) });
    const en = {};
    for (const e of X.enemies) { if (en[e.n]) { en[e.n].c++; continue; } en[e.n] = { t: '怪物', n: e.n, c: 1, e, h: '#/enemies?q=' + enc(e.n), ic: () => '' }; SIDX.push(en[e.n]); }
    for (const k in en) { const o = en[k]; o.s = (o.e.rg || []).join(' ') + ' Lv' + o.e.lv[0] + (o.c > 1 ? ` · ${o.c} 种` : ''); if (o.c === 1) o.h = X.link.enemy(o.e); }
    for (const u of X.unique) {
      for (const e of u.members) {
        const o=en[e.n]; if (o) { o.t='珍稀种'; o.s = (u.group || u.region) + ' Lv' + e.lv[0]; }
      }
      if (u.group) SIDX.push({t:'珍稀种', n:u.group, s:u.region+' Lv'+u.lv, h:'#/unique?q='+enc(u.group), ic:()=>''});
    }
    for (const a of X.soulhack) SIDX.push({t:'灵魂骇入',n:a.n,s:a.en||'初始',h:'#/soul?q='+enc(a.n),ic:()=>a.t==='s'?X.ico.skill(a.ic,22):X.ico.art({icon:a.ic,type:a.kind},22)});
    if (X.endgame) SIDX.push(...X.endgame.search());
    for (const [i,g] of X.gems.entries()) SIDX.push({ t:'宝石', n:g.name, s:X.classrec.gemfx[g.name], h:'#/gems?g='+enc(g.name), tip:'gem:'+g.name, ic:()=>X.ico.gem(i,22) });
    SIDX.push(...X.accessories.search());
    if (X.challenge) SIDX.push(...X.challenge.search());
    if (X.soulKit) SIDX.push(...X.soulKit.search());
    if (X.lucky) SIDX.push({t:'攻略', n:'幸运七', alias:'诺亚配装 无限之剑 最终幸运七 拔刀 幸运7 随时都能上 刷职阶 lucky seven', s:'诺亚配装与五人练级', h:'#/lucky', ic:()=>X.avatar('诺亚',22)});
    if (X.tor) SIDX.push(...X.tor.search());
    for (const w of X.awake?.rows || []) SIDX.push({ t: '觉醒', n: w.name, alias: w.alias, s: w.heroes.join('、'), h: X.awake.link(w.classes[0]), ic: () => X.avatar(w.heroes[0], 22) });
    for (const qu of X.quests || []) SIDX.push({ t: '任务', n: qu.n, s: (qu.grp || qu.rg || '') + (qu.lv ? ' · Lv' + qu.lv : ''), h: '#/quests?k=' + enc(qu.k), ic: () => '' });
    for (const l of X.locations) if (l.pts && l.pts[0] && I.map[l.pts[0].m]) SIDX.push({ t: '地点', n: l.name, s: l.region, h: X.link.map(l.pts[0].m, 'loc=' + enc(l.name)), ic: () => '' });
  }
  X.search = (q, limit) => {
    if (!SIDX) buildSearch();
    q = q.trim().toLowerCase(); if (!q) return [];
    const out = [];
    for (const o of SIDX) {
      const n = o.n.toLowerCase(); const i = n.includes(q) ? n.indexOf(q) : (o.alias && String(o.alias).toLowerCase().includes(q)) ? 1 : -1;
      if (i < 0) continue;
      out.push({ o, sc: (i === 0 ? 0 : 10) + (n.length - q.length) * 0.1 + ({ '职阶': 0, '觉醒': 0.7, '角色': 0.5, '战技': 1, '技能': 1, '珍稀种': 1.5, '素材': 2, '怪物': 2.5, '任务': 2.8, '地点': 3 }[o.t] ?? 3) });
    }
    out.sort((a, b) => a.sc - b.sc);
    return out.slice(0, limit || 400).map(x => x.o);
  };
  X.page('search', {
    title: '搜索',
    render(el, args, q) {
      const kw = q.q || '';
      const res = X.search(kw);
      const grp = {};
      res.forEach(r => (grp[r.t] = grp[r.t] || []).push(r));
      const order = ['攻略', '职阶', '角色', '觉醒', '战技', '技能', '灵魂骇入', '宝石', '饰品', '收集', '任务', '珍稀种', '素材', '怪物', '地点'];
      el.innerHTML = X.ui.hdr(`搜索「${esc(kw)}」`, `共 ${res.length} 条结果`) +
        (res.length ? order.filter(t => grp[t]).map(t => `<div class="sr-grp"><h3>${t}（${grp[t].length}）</h3><div class="chips">${grp[t].slice(0, 120).map(r => `<a class="chip" href="${r.h}" ${r.tip ? `data-tip="${esc(r.tip)}"` : ''} style="padding:3px 12px 3px 4px">${r.ic()}<span>${esc(r.n)}</span><small class="mut">${esc(r.s || '')}</small></a>`).join('')}</div></div>`).join('') : X.ui.empty('没有找到相关内容'));
    }
  });
})();

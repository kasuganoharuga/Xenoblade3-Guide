/* Hero ascensions. The game names, levels and thumbnails come from heroq.js.
   Chapter is a guide for sorting, never a promise the quest is available.
   Coordinates checked against xenoblade3.cn/任务/英雄任务 and /情报 (2026-12-13).
   For uncharted areas use a named landmark instead of inventing a trigger pin. */
(function () {
  'use strict';
  const X = window.XB3;
  if (X.fr) return;
  const { esc, enc, plan, idx: I } = X;
  const event = (m, x, z, label = '触发点') => ({ m, x, z, label });
  const near = (name, label = name + '附近') => {
    const l = X.locations.find(l => l.name === name);
    const p = l?.pts.find(p => I.map[p.m]);
    return p ? event(p.m, p.x, p.z, label) : null;
  };
  const meta = {
    '诺亚': { ch: 7, where: '主线 · 终极之船', start: '终极之船', tip: '随任务推进触发，前往迦汀防卫基地。', points: [near('迦汀防卫基地')] },
    '弥央': { ch: 6, where: '主线 · 欧米伽殖民地', tip: '随第六章主线推进，按剧情前往欧米伽殖民地。', points: [near('欧米伽殖民地')] },
    '优妮': { ch: 5, where: '都市 · 都市休息地', info: '四叶幸运草', tip: '在都市听取对话，带上里克&玛娜娜，到都市休息地讨论。', points: [event('ma15a_01', -83.87, 178.57, '情报地点'), near('都市休息地', '讨论地点')] },
    '兰兹': { ch: 5, where: '嘉登西亚 · 森特利吉港', info: '在意的训练', tip: '在港口听取对话，然后到任意休息地点讨论。', points: [event('ma11a_01', -498.43, 4230.99, '情报地点')] },
    '泰恩': { ch: 6, where: '安格努斯主堡 → 河口休息地', info: '海', tip: '在安格努斯主堡听取对话，带上里克&玛娜娜，到嘉登西亚的河口休息地讨论。', points: [event('ma14a_01', 34.81, 25.17, '情报地点'), near('河口休息地', '讨论地点')] },
    '圣奈': { ch: 7, where: '都市 · 蜜琪巴食堂附近', info: '牢骚', tip: '在都市听取对话，带上冈度，到任意休息地点讨论。', points: [event('ma21a_01', -144.92, -1.46, '情报地点')] },
    '艾赛尔': { ch: 6, where: '亚艾提亚上层 · 欧米伽殖民地', tip: '两个职阶都要有人达到 Rank 10。带上神南火，走到殖民地深处触发事件。一次完成，同时觉醒。', points: [near('欧米伽殖民地')] },
    '鲁迪': { ch: 5, where: '佛尼斯 · 30号殖民地', start: '前往主堡', tip: '开始「前往主堡」后，先把托尔库建造到第五阶段，再带鲁迪回殖民地。', points: [event('ma04a_01', 620.86, 975.21)] },
    '泽恩': { ch: 5, where: '亚艾提亚 · 9号殖民地', pre: '为了9号殖民地', tip: '带泽恩回殖民地，找凯兹对话。', points: [event('ma01a_01', 25.06, 60.03, '凯兹')] },
    '师道': { ch: 6, where: '亚艾提亚 · 伽玛殖民地', pre: '诺亚一行的指导·课外篇', tip: '完成指导系列的课外篇，再带师道回殖民地。', points: [event('ma01a_01', -1523, 380)] },
    '里克&玛娜娜': { ch: 6, where: '嘉登西亚 · 河口休息地', tip: '先去都市蜜琪巴食堂点「利剑水煮活鱼」，学会「暗红色松软水煮鱼」。带里克&玛娜娜去河口休息地。', points: [event('ma11a_01', -1167, -3037), near('蜜琪巴食堂', '食堂附近')] },
    '格雷': { ch: 5, where: '都市', pre: '比翼夫妻', tip: '完成前置支线后，到都市的事件地点。', points: [event('ma15a_01', -166.51, 136.79)] },
    '石动': { ch: 6, where: '潘特拉斯 · 拉姆达殖民地', pre: '新发明', tip: '带石动进入殖民地。途中有伤害地形，可先做「非人少女」。地图标记是附近地标，触发点在洞内。', points: [near('拉姆达殖民地 铁巨神', '附近地标')] },
    '让叶': { ch: 6, where: '潘特拉斯 · 塔乌殖民地', pre: '向拉姆达殖民地看齐', tip: '带让叶回塔乌殖民地触发事件。', points: [event('ma07a_01', 1094.57, -22.64)] },
    '亚榭菈': { ch: 7, where: '佛尼斯地区', pre: '三剑客之战', needsWake: '剑斗士', tip: '先完成诺亚的支线剧情和三剑客之战，再带亚榭菈前往标记处。', points: [event('ma04a_01', -126.72, 1808.61)] },
    '新名': { ch: 5, where: '佛尼斯 · 约塔殖民地', pre: '减少的物资', tip: '完成物资支线，再带新名回约塔殖民地。', points: [event('ma04a_01', -837.2, 237.5)] },
    '莫妮卡': { ch: 7, where: '都市', tip: '带莫妮卡前往都市的事件地点。', points: [event('ma21a_01', -130.57, 122.14)] },
    '真白': { ch: 6, where: '嘉登西亚 · 缪乌殖民地', pre: '为了前行', tip: '完成前置支线后，带真白回殖民地。', points: [event('ma11a_01', -2030, -2000)] },
    '特莱登': { ch: 5, where: '亚艾提亚 · 丘陵的锈毁铁巨神', info: '玛娜娜的料理', tip: '带特莱登制作「玛娜娜亲手做的野战汤」，在丘陵的锈毁铁巨神讨论。', points: [near('丘陵的锈毁铁巨神', '讨论地点')] },
    '冈度': { ch: 7, where: '安格努斯主堡', tip: '带冈度前往安格努斯主堡。', points: [event('ma14a_01', 59.89, 5.15)] },
    '美雅': { ch: 6, where: '都市 · 蜜琪巴食堂', tip: '带美雅接近都市的蜜琪巴食堂。', points: [event('ma21a_01', -146.10, -25.06)] },
    '七饭': { ch: 7, where: '嘉登西亚 · 利·嘉德收容所', pre: '情感萌芽', tip: '推进收容所支线并完成「情感萌芽」，再带七饭返回。若没有出现，检查收容所装修进度和诺亚的支线剧情。', points: [event('ma11a_02', -1421.58, -5099.37)] },
    '尼娅': { ch: 8, where: '四处回忆 · 任意休息地点', info: '尼娅的回忆', tip: '带尼娅到四个地点触发回忆，集齐后在休息地点讨论。', points: [event('ma04a_01', -160.87, 1477.39, '回忆 1'), event('ma07a_01', 1429.37, -760.77, '回忆 2'), event('ma21a_01', -130.41, 145.4, '回忆 3'), event('ma14a_01', 7.71, 43.22, '回忆 4')] },
    '梅莉亚': { ch: 8, where: '科维斯主堡 · 第四阶层', joins: ['泽恩', '师道', '亚榭菈', '新名', '真白', '特莱登', '七饭'], tip: '完成下方七个英雄加入任务，再带梅莉亚到主堡第四阶层。', points: [event('ma09a_05', 0.06, 486.84)] },
    '伊诺': { ch: 5, group: '扩展票', where: '佛尼斯 · 纳巴姆丘陵', tip: '带伊诺接近纳巴姆丘陵的事件标记。', points: [event('ma04a_01', 491.46, 452.78)] },
    '玛蒂亚': { ch: 5, group: '扩展票', where: '都市 · 都市休息地', tip: '带玛蒂亚接近都市休息地。', points: [event('ma15a_01', -165.92, 68.03)] },
    '迦具夜': { ch: 6, group: 'NS2', where: '都市 · 纪念堂', tip: '带迦具夜前往纪念堂。任务名暂译，沿用手册中的日文攻略资料，详见角色页。', points: [near('纪念堂')] }
  };

  const rows = [], byClass = {};
  const chapterName = ch => ch === 8 ? '通关后' : '第' + '〇一二三四五六七'[ch] + '章';
  const link = k => '#/awakening?k=' + enc(k);
  const done = (w, s) => plan.cap(s, w.classes[0]) === 20;
  for (const h of [...X.heroq, { ...X.ns2quest, cls: '光剑士' }]) {
    if (byClass[h.cls]) continue;
    const classes = plan.linked(h.cls);
    const heroes = classes.map(k => h.cls === k ? h.hero : I.cls[k].hero.name);
    const m = meta[h.hero];
    const name = h.wakeInfo?.zh || h.wake;
    const group = m.group || (X.MAIN6.includes(h.hero) ? '主角' : '英雄');
    const alias = [...heroes, ...classes, h.wake, m.where, m.pre, m.info, m.start, m.tip, group].join(' ').toLowerCase();
    const w = { ...m, points: m.points.filter(Boolean), name, classes, heroes, group, alias, lv: h.wakeInfo?.lv, key: h.cls, original: h.wake };
    for (const k of classes) byClass[k] = w;
    rows.push(w);
  }
  rows.sort((a,b) => a.ch - b.ch || (a.lv || 99) - (b.lv || 99));
  const count = s => rows.filter(w => done(w, s)).length;
  const rankReady = (w, s) => !done(w,s) && w.classes.every(k => s.team[k] && X.MAIN6.some(n => plan.rank(s,k,n) >= 10));
  const status = (w, s, qd) => {
    if (done(w, s)) return 'done';
    if (w.ch > X.chapter()) return 'later';
    if (w.group !== '主角') {
      if (w.classes.some(k => !s.team[k])) return 'locked';
      if (!rankReady(w,s)) return 'rank';
    }
    if (w.key === '战地医护员' && X.tor.completed() < 5) return 'pre';
    if ((w.pre && !qd[w.pre]) || (w.needsWake && !done(byClass[w.needsWake], s)) ||
      w.joins?.some(n => !s.team[I.heroq[n].cls])) return 'pre';
    return 'check';
  };
  const labels = { done: '已完成', later: '后续章节', locked: '未记录解锁', rank: '待练至 10', pre: '核对前置', check: '核对触发' };
  X.awake = { rows, byClass, link, done, count, status, rankReady, chapterName };
  X.refreshWakeCount = () => { document.getElementById('wakeCount').textContent = count(plan.load()) + ' / ' + rows.length; };
  const checkbox = (w, on) => `<label class="aw-check"><input type="checkbox" data-aw="${esc(w.key)}" aria-label="完成${esc(w.name)}" ${on ? 'checked' : ''}><span>✓</span></label>`;
  X.awake.inline = k => {
    const w = byClass[k]; if (!w) return '';
    const on = done(w, plan.load());
    return `<div class="aw-inline">${checkbox(w,on)}<span>${on ? '已觉醒' : '觉醒任务'} · <a href="${link(k)}">${esc(w.name)} →</a></span>
      ${w.classes.length > 1 ? '<small>两职阶同步</small>' : ''}<b>职阶上限 ${on ? 20 : 10}</b></div>`;
  };
  const change = input => {
    const w = byClass[input.dataset.aw], s = plan.load();
    if (!w) return;
    plan.awaken(s, w.key, input.checked);
    if (!X.store.set('plan', s)) input.checked = !input.checked;
    X.refreshWakeCount();
  };
  document.addEventListener('change', e => {
    if (!e.target.closest('.aw-inline [data-aw]')) return;
    change(e.target);
    const k = e.target.dataset.aw;
    e.target.closest('.aw-inline').outerHTML = X.awake.inline(k);
    document.querySelector('.aw-inline input')?.focus({ preventScroll: true });
  });
  const mapLink = (w, p, i) => {
    let m = p.m;
    if (m === 'ma15a_01' && X.chapter() >= 6) m = 'ma21a_01';
    return `<a class="btn sm" href="${X.link.map(m,'wake=' + enc(w.key) + '&p=' + i)}">定位 · ${esc(p.label)}</a>`;
  };
  const details = (w, s, qd) => {
    const tasks = [];
    if (w.key === '战地医护员') tasks.push(`<a href="#/tor">托尔库建造 · ${X.tor.completed() >= 5 ? '✓ 已完成第 5 阶段' : '已完成 ' + X.tor.completed() + ' 阶段，需完成第 5 阶段'} →</a>`);
    const pre = w.pre || w.start;
    if (pre) tasks.push(`<a href="#/quests?k=${enc(pre)}">${w.pre ? (qd[pre] ? '✓ 已完成' : '待核对') : '开始即可'} · ${esc(pre)} →</a>`);
    if (w.needsWake) tasks.push(`<a href="${link(w.needsWake)}">${done(byClass[w.needsWake],s) ? '✓ ' : ''}${esc(byClass[w.needsWake].name)} →</a>`);
    for (const n of w.joins || []) tasks.push(`<a href="${X.link.chara(n)}">${s.team[I.heroq[n].cls] ? '已记解锁' : '未记解锁'} · ${esc(I.heroq[n].join)}</a>`);
    const site = w.group !== 'NS2' ? `<a href="https://xenoblade3.cn/${w.classes.length > 1 ? '特殊事件' : '任务/英雄任务'}/${enc(w.original)}" target="_blank" rel="noopener">攻略站原文 ↗</a>` : '';
    const rank = w.classes.map((k,i) => {
      const levels = X.MAIN6.map(n => plan.rank(s,k,n));
      const best = Math.max(...levels);
      const txt = !s.team[k] ? '未记录解锁' : !best ? '未填等级' : X.MAIN6.filter((n,j) => levels[j] === best).join('、') + ' · Rank ' + best;
      return `<div class="aw-rank">${X.chip.chara(w.heroes[i])} ${X.chip.cls(k)}<small>${esc(txt)}</small>
        <a href="#/builds?rank=${enc(k)}">填等级 →</a></div>`;
    }).join('');
    return `<div class="aw-detail"><div><b>${w.info ? '交流情报「' + esc(w.info) + '」' : '触发方法'}</b>
      <p>${esc(w.tip)}${w.group === 'NS2' ? '「' + esc(w.original) + '」' : ''}</p>
      ${tasks.length ? `<div class="aw-pre">${tasks.join('')}</div>` : ''}
      <div class="row">${w.points.map((p,i) => mapLink(w,p,i)).join('')}${site}</div></div>
      <div><b>${w.group === '主角' ? '主角支线 · 直接推进剧情或收集情报' : '每个职阶至少一人达到 Rank 10'}</b>${rank}</div></div>`;
  };
  X.page('awakening', {
    title: '英雄觉醒',
    render(el, args, query) {
      let open = byClass[query.k]?.key || '';
      // the status tab is remembered (xb3:awSt), so coming back from the sidebar keeps 未完成 etc.
      const ST_OK = ['all', 'todo', 'check', 'pre', 'done', 'max'];
      let st = query.st || X.store.get('awSt', 'all'), stSaved = !query.st, group = query.group || '', text = query.q || '';
      if (!ST_OK.includes(st)) st = 'all';
      const setSt = v => { st = v; X.store.set('awSt', v); };
      let follow = query.follow === '1' || (query.follow == null && !open && X.store.get('awFollow', X.store.get('stage', null) !== null));
      const host = id => el.querySelector(id);
      const tabs = [['all','全部'],['todo','未完成'],['check','核对触发'],['pre','核对前置'],['done','已完成']];
      el.innerHTML = X.ui.hdr('英雄觉醒', '勾选后，相关职阶自动解锁，上限升至 20。取消后上限回到 10，保留已填等级。', '<a class="btn" href="#/builds">职阶规划 →</a>') +
        `<div id="aw-progress"></div>
        <div class="aw-toolbar"><div class="tabs" id="aw-tabs"></div>
        <div class="row"><select class="inp" id="aw-group" aria-label="按类型筛选"><option value="">全部类型</option>${['主角','英雄','扩展票','NS2'].map(g => `<option ${g === group ? 'selected' : ''}>${g}</option>`).join('')}</select>
        <input type="search" class="inp" id="aw-text" value="${esc(text)}" placeholder="英雄、职阶、任务、地点" aria-label="筛选觉醒任务"></div></div>
        <div class="aw-hint"><label><input type="checkbox" id="aw-follow" ${follow ? 'checked' : ''}> 隐藏后续章节</label><span id="aw-visible"></span><span>章节仅供参考，「核对触发」仍需检查剧情、同行英雄和现场条件。</span></div>
        <div id="aw-results"></div>`;
      const sync = () => {
        const qs = new URLSearchParams({follow: follow ? '1' : '0'});
        if (open) qs.set('k', open);
        if (st !== 'all') qs.set('st', st);
        if (text) qs.set('q',text);
        if (group) qs.set('group', group);
        history.replaceState(history.state, '', '#/awakening?' + qs.toString().replaceAll('+','%20'));
      };
      const draw = () => {
        const s = plan.load(), qd = X.store.get('qdone', {});
        const n = count(s), total = rows.length;
        const raised = rows.filter(w => done(w,s)).flatMap(w => w.classes).length;
        const list = rows.filter(w => (!follow || w.ch <= X.chapter() || done(w,s)) && (!group || group === w.group) &&
          (w.name + ' ' + w.alias).toLowerCase().includes(text.trim().toLowerCase()));
        const rank10 = list.filter(w => rankReady(w,s)).length;
        const state = w => status(w, s, qd);
        const matches = (w,t) => t === 'all' || (t === 'max' ? rankReady(w,s) : t === 'todo' ? !done(w,s) : state(w) === t);
        // a link to one task (?k=) must show it, even when the remembered tab would hide it; this visit only
        if (stSaved && open && !list.some(w => w.key === open && matches(w, st))) st = 'all';
        stSaved = false;
        host('#aw-progress').innerHTML = `<div class="aw-summary">
          <div><span>全部觉醒进度</span><strong>${n} <small>/ ${total}</small></strong><div class="journey-meter"><i style="width:${n/total*100}%"></i></div></div>
          <div><span>上限已升至 20</span><strong>${raised} <small>个职阶</small></strong></div>
          <button id="aw-max" aria-pressed="${st === 'max'}" title="在所选章节、类型和搜索范围内筛选已到 Rank 10 的待觉醒任务"><span>已到 Rank 10 · 待觉醒 ↗</span><strong>${rank10} <small>项</small></strong></button>
          <a href="#/builds/${esc(X.stage())}"><span>我的进度</span><b>${chapterName(X.chapter())} ↗</b></a></div>`;
        host('#aw-max').onclick = () => {
          setSt(st === 'max' ? 'all' : 'max'); open = '';
          redraw();
        };
        host('#aw-tabs').innerHTML = tabs.map(([id,title]) => `<button data-st="${id}" class="${st === id ? 'on' : ''}">${title}<small>${list.filter(w => matches(w,id)).length}</small></button>`).join('');
        const visible = list.filter(w => matches(w, st));
        host('#aw-visible').textContent = (st === 'max' ? '已到 Rank 10 · ' : '') + '显示 ' + visible.length + ' / ' + total;
        host('#aw-results').innerHTML = visible.length ? visible.map(w => {
          const on = done(w,s), expanded = open === w.key;
          return `<section class="aw-entry${expanded ? ' expanded' : ''}${on ? ' complete' : ''}">
            <div class="aw-line">${checkbox(w,on)}
            <button data-expand="${esc(w.key)}" aria-expanded="${expanded}">
              <span class="aw-who"><span class="aw-portraits">${w.heroes.map(n => X.avatar(n,42)).join('')}</span><span><b>${esc(w.heroes.join('、'))}</b><small>${esc(w.classes.join(' / '))}</small></span></span>
              <span class="aw-mission"><b>${esc(w.name)}</b> ${w.group !== '英雄' ? `<i class="tag">${w.group}</i>` : ''}<small>${esc(w.where)}</small></span>
              <span class="aw-ch">${chapterName(w.ch)}<small>${w.lv ? '推荐 Lv ' + w.lv : w.group === 'NS2' ? '暂译' : '共同事件'}</small></span>
              <span class="aw-state ${state(w)}">${labels[state(w)]}<small>上限 ${on ? 20 : 10}</small></span>
              <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m4 7 6 6 6-6"/></svg>
            </button></div>${expanded ? details(w,s,qd) : ''}</section>`;
        }).join('') : `<div class="panel empty">当前筛选下没有任务。<button class="btn sm" id="aw-reset">查看全部 ${total} 项</button></div>`;
      };
      const redraw = () => { sync(); draw(); };
      host('#aw-tabs').onclick = e => {
        const button = e.target.closest('[data-st]'); if (!button) return;
        setSt(button.dataset.st); open = ''; redraw();
      };
      host('#aw-group').onchange = e => { group = e.target.value; redraw(); };
      host('#aw-text').oninput = e => { text = e.target.value; redraw(); };
      host('#aw-follow').onchange = e => { follow = e.target.checked; X.store.set('awFollow', follow); redraw(); };
      const focus = (k, selector, scroll) => {
        const node = Array.from(el.querySelectorAll('[' + selector + ']')).find(b => b.getAttribute(selector) === k);
        if (node) {
          node.focus({preventScroll:true});
          if (scroll) node.closest('section').scrollIntoView({block: 'nearest'});
        }
      };
      host('#aw-results').onclick = e => {
        if (e.target.closest('#aw-reset')) {
          setSt('all'); group = text = open = ''; follow = false;
          host('#aw-group').value = ''; host('#aw-text').value = ''; host('#aw-follow').checked = false;
          redraw(); return;
        }
        const b = e.target.closest('[data-expand]'); if (!b) return;
        const k = b.dataset.expand; open = open === k ? '' : k;
        redraw(); focus(k,'data-expand',!!open);
      };
      host('#aw-results').onchange = e => {
        const b = e.target.closest('[data-aw]'); if (!b) return;
        change(b); redraw(); focus(b.dataset.aw,'data-aw',false);
      };
      draw();
      if (open) requestAnimationFrame(() => el.querySelector('.aw-entry.expanded')?.scrollIntoView({block:'center'}));
    }
  });
})();

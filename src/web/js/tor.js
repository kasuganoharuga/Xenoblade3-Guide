/* 托尔库的建造工作 — phase progress is independent of the quest checkboxes.
   Source for phase transitions and offerings: https://xenoblade3.cn/特殊事件/托尔库的建造工作 */
(function () {
  'use strict';
  const X = window.XB3;
  if (X.fr) { delete X.torParts; return; }
  const { store, esc, enc, torParts: parts } = X;
  const title = '托尔库的建造工作';
  const colony = X.link.map('ma04a_01', 'loc=' + enc('30号殖民地'));
  const steps = [
    null,
    ['接取「大朋友」', '在 30 号殖民地收集「尤赛特的评价」，带鲁迪到休息地点交流。跟随任务找到雷帕帕，开始建造。', ['大朋友']],
    ['第一次交付', '在「大朋友」中向雷帕帕交付材料，达成率满后继续任务。', ['大朋友']],
    ['继续升级', '完成「大朋友」后回去找雷帕帕。交满这一阶段会自动接到「零件哪儿去了？」。', ['大朋友', '零件哪儿去了？']],
    ['找回零件', '完成「零件哪儿去了？」再交付。交满后回到 30 号殖民地，找雷帕帕获取「真正的犯人」情报。', ['零件哪儿去了？','真正的犯人？']],
    ['查清真正的犯人', '找雷帕帕获取「真正的犯人」情报，到休息地点交流。完成「真正的犯人？」后，回到雷帕帕处交付。', ['真正的犯人？'], '战地医护员',
      '交满后可准备鲁迪觉醒。第五章开始「前往主堡」，让一名主角的战地医护员达到 Rank 10，带鲁迪回 30 号殖民地。'],
    ['完成鲁迪觉醒', '完成鲁迪的「我是机械师」后继续交付。交满后在 30 号殖民地找「以太不足」情报。', ['以太告急！！'], '战地医护员'],
    ['补足以太', '交流「以太不足」情报，找雷帕帕安排诺彭外出收集以太精华瓶。完成「以太告急！！」后再交付。', ['以太告急！！']],
    ['准备启动', '第 7 阶段交满后可以直接继续。交满本阶段后，确认已完成新名的觉醒任务，再带鲁迪回来。', ['托尔库启动！'], '攻骑士'],
    ['两次交货', '完成新名的「无法抹煞的过去」，带鲁迪回 30 号殖民地触发「托尔库启动！」。跟随任务向芳野分两次交货，每次单独达到 100%。', ['托尔库启动！'], '攻骑士'],
    ['最后的齿轮', '第七章，确认已完成新名觉醒和下方前三项支线，带鲁迪回 30 号殖民地听取「托尔库完成」情报。到休息地点交流，完成「最后的齿轮」。', ['托尔库启动！','安魂曲','尚未返回的雷乌尼斯部队','最后的齿轮'], '攻骑士']
  ];
  const related = { '大朋友':2, '零件哪儿去了？':4, '真正的犯人？':5, '以太告急！！':7, '托尔库启动！':9, '最后的齿轮':10 };
  const num = (n,max) => Math.min(max, Math.max(0, Math.trunc(Number(n) || 0)));
  const load = () => {
    const s = store.get('tor', {}) || {};
    return { done:num(s.done,10), rounds:{ ...s.rounds } };
  };
  const completed = () => load().done;
  const badge = () => { document.getElementById('tor-count').textContent = completed() + ' / 10'; };
  const url = (phase,r) => '#/tor?phase=' + phase + (r === '9b' ? '&round=2' : '');
  const search = () => [
    { t:'任务', n:title, alias:'鲁迪 建造 雷帕帕 30号殖民地 托尔库建造', s:'30号殖民地 · 10 个阶段', h:'#/tor', ic:()=>X.avatar('鲁迪',22) },
    ...Object.entries(parts).flatMap(([r,rows]) => rows.map(([n,p,items]) => ({
      t:'任务', n, s:'托尔库 · 第 ' + parseInt(r) + ' 阶段 +' + p + '%', h:url(parseInt(r),r), ic:()=>X.ico.item(X.idx.item[items[0][0]],22)
    })))
  ];
  const questLink = k => related[k] ? `<div class="qsec"><a class="btn sm" href="${url(related[k])}">托尔库建造 · 第 ${related[k]} 阶段${parts[related[k]] || related[k] === 9 ? '配方' : ''} →</a></div>` : '';
  const home = () => {
    const n = completed();
    if (!n || n === 10) return '';
    const hint = n === 4 && store.get('qdone',{})['真正的犯人？'] ? '向雷帕帕交付材料' : steps[n+1][0];
    return `<a href="#/tor" class="tor-home">${X.avatar('鲁迪',30)}<b>托尔库建造</b><em>${n} / 10</em><span>第 ${n+1} 阶段 · ${hint}</span><strong>继续 →</strong></a>`;
  };
  X.tor = { completed, badge, home, search, questLink };
  const roundState = (s,r) => {
    const d = s.rounds[r] || {};
    return { base:num(d.base,100), counts:parts[r].map(([,rate],i)=>num(d.counts?.[i], Math.ceil(100/rate))) };
  };
  const summarize = (rows,d) => {
    let gain = 0;
    const needs = {};
    rows.forEach(([,rate,items],i)=>{
      const count = d.counts[i];
      if (!count) return;
      gain += rate*count;
      for (const [k,q] of items) needs[k] = (needs[k] || 0) + q*count;
    });
    return { gain, needs };
  };
  // Unbounded knapsack, clamped at the remaining percentage. Prefer fewer
  // units, optionally minimizing three-diamond units first. Ties waste less.
  const suggest = (rows,target,saveRare) => {
    const best = [{ score:0, gain:0, counts:rows.map(()=>0) }];
    const costs = rows.map(([,rate,items])=>items.reduce((a,[k,q])=>a+q*(saveRare && X.idx.item[k].r===2 ? 10001 : 1),0));
    for (let t=0; t<target; t++) {
      const prev = best[t];
      if (!prev) continue;
      rows.forEach(([,p],i)=>{
        const gain = prev.gain+p, next = Math.min(target,gain), score = prev.score + costs[i];
        if (best[next] && (best[next].score < score || (best[next].score === score && best[next].gain <= gain))) return;
        const counts = prev.counts.slice();
        counts[i]++;
        best[next] = {score,gain,counts};
      });
    }
    return best[target].counts;
  };
  const hasRound = (l,r) => Object.values(l).some(e=>e.src?.['tor:'+r]);
  const setRound = (l,r,needs) => {
    const src = 'tor:'+r;
    for (const k of new Set([...Object.keys(l), ...Object.keys(needs)])) {
      const q = needs[k] || 0;
      if ((l[k]?.src?.[src] || 0) !== q) X.listSetUse(l,k,src,q);
    }
  };
  const chips = items => items.map(([k,q])=>X.chip.item(k,null,q)).join('');
  const links = (qs,wake) => {
    const done = store.get('qdone',{});
    let html = qs.map(k=>`<a class="btn sm" href="#/quests?k=${enc(k)}"><span class="${done[k]?'tor-ok':'mut'}">${done[k]?'✓ 已完成':'未勾选'}</span> ${k} · Lv ${X.idx.quest[k].lv} →</a>`).join('');
    if (wake) {
      const w = X.awake.byClass[wake], on = X.awake.done(w,X.plan.load());
      html += `<a class="btn sm" href="${X.awake.link(wake)}"><span class="${on?'tor-ok':'mut'}">${on?'✓ 已觉醒':w.heroes[0]+'觉醒'}</span> ${w.name} →</a>`;
    }
    return html;
  };

  X.page('tor', {
    title,
    render(el,args,q) {
      const s = load(), next = Math.min(s.done+1,10);
      const phase = num(q.phase,10) || next, done = phase <= s.done;
      const r = phase === 9 ? (q.round === '2'?'9b':'9a') : String(phase);
      const [name,detail,qs,wake,after] = steps[phase];
      const ready = phase === 5 && store.get('qdone',{})['真正的犯人？'];
      const rows = parts[r], d = rows ? roundState(s,r) : null;
      const context = done ? '已完成' : phase === next ? '下一步' : '预览';
      const pending = () => {
        const l = store.get('list',{});
        return Object.keys(parts).filter(k=>parseInt(k)<=phase && parseInt(k)>s.done && hasRound(l,k));
      };
      const rail = Array.from({length:10},(_,i)=>{
        const n = i+1;
        return `<a class="${n<=s.done?'passed':''}" href="${url(n)}" aria-label="第 ${n} 阶段${n<=s.done?' 已完成':''}" ${n===phase?'aria-current="step"':''}><span>${n<=s.done?'✓ ':''}${n}</span></a>`;
      }).join('');
      const action = phase < s.done ? '' : `<button class="btn ${done?'':'gold'}" id="tor-done">${done?'撤销第 '+phase+' 阶段':phase===next?'完成第 '+phase+' 阶段':'标记完成至第 '+phase+' 阶段'}</button>`;
      const rounds = phase !== 9 ? '' : `<div class="tor-rounds">${['9a','9b'].map((k,i)=>`<a class="btn ${r===k?'gold':''}" href="${url(9,k)}">第 ${i+1} 次交货 · 已交 ${done?100:roundState(s,k).base}%</a>`).join('')}</div>`;
      el.innerHTML = X.ui.hdr(title,'佛尼斯地区 · 30 号殖民地 · 雷帕帕',
        `<div class="row"><a class="btn sm" href="${colony}">殖民地地图</a><a class="btn sm" href="https://xenoblade3.cn/特殊事件/托尔库的建造工作" target="_blank" rel="noopener">攻略站原文 ↗</a></div>`) +
        `<div class="tor-top"><a href="#/tor" title="回到当前阶段">建造进度 <b>${s.done} / 10</b></a><nav aria-label="建造阶段">${rail}</nav></div>
        <section class="tor-guide panel">
          <div class="tor-head"><h2><small>${context}</small>第 ${phase} 阶段 · ${ready?'交付材料':name}</h2>${action}</div>
          <p>${ready?'已勾选「真正的犯人？」。回到 30 号殖民地找雷帕帕，按下方配方交付至 100%。':detail}</p>${after?`<p class="tor-next">${after}</p>`:''}
          <div class="row">${links(qs,wake)}${phase===1?'<a class="btn sm" href="#/tor?phase=2">查看首次交付配方 →</a>':''}</div>
          <div id="tor-note"></div>
        </section>${rounds}`;
      const $ = id => el.querySelector('#'+id);
      const note = () => {
        $('tor-note').textContent = !done && pending().length ? '标记完成时，将从需求清单扣除已完成阶段的建造用量。' : '';
      };
      note();
      if ($('tor-done')) $('tor-done').onclick = () => {
        const remove = pending();
        if (remove.length) {
          const list = store.get('list',{});
          for (const k of remove) setRound(list,k,{});
          if (!store.set('list',list)) return;
        }
        if (!store.set('tor',{...s,done:done?phase-1:phase})) return;
        history.replaceState(history.state,'','#/tor');
        X.render();
      };
      if (!rows) return;
      const card = ([n,g,items],i) => `<div class="tor-card" id="tor-row-${i}">
        <div class="tor-head"><b>${esc(n)} <em>+${g}%</em></b>
        ${done?'':`<div class="tor-adjust"><button data-delta="-1" data-i="${i}" aria-label="减少${n}">−</button><strong>${d.counts[i]}</strong><button data-delta="1" data-i="${i}" aria-label="增加${n}">+</button></div>`}</div>
        <div class="chips">${chips(items)}</div></div>`;
      el.insertAdjacentHTML('beforeend',`<div class="tor-grid ${done?'tor-archive':''}">
        <section><div class="tor-head"><h3>交付配方</h3><span class="mut">每份用量 · 同一配方可重复交付 · 点素材查看来源</span></div>
          <div class="tor-cards">${rows.map(card).join('')}</div></section>
        ${done?'':`<aside class="tor-plan panel">
          <div class="tor-head"><h3>交付计划</h3><label>游戏内已交 <input class="inp" id="tor-base" type="number" min="0" max="100" step="1" value="${d.base}"> %</label></div>
          <div id="tor-sum" aria-live="polite"></div>
          <div class="tor-tools"><button class="btn sm" data-plan="units" title="按剩余达成率，重算总件数最少的方案">最少件数</button>
          <button class="btn sm" data-plan="rare" title="优先少用三钻素材，再比较总件数">少用三钻</button><button class="btn sm" data-plan="reset">清空方案</button></div>
          <div id="tor-needs"></div>
          <div class="row"><button class="btn gold sm" id="tor-add"></button><button class="btn sm" id="tor-remove">移除本轮</button>
          <a href="#/list">需求清单 →</a></div>
          <p class="mut small" id="tor-tip"></p>
        </aside>`}</div>`);
      if (done) return;
      const refresh = () => {
        const l = store.get('list',{}), inList = hasRound(l,r);
        const { gain,needs } = summarize(rows,d), total = Math.min(100,d.base+gain);
        const included = inList && [...new Set([...Object.keys(l),...Object.keys(needs)])].every(k=>(l[k]?.src?.['tor:'+r] || 0) === (needs[k] || 0));
        rows.forEach(([,rate],i)=>{
          const row = $('tor-row-'+i);
          row.classList.toggle('chosen',!!d.counts[i]);
          row.querySelector('strong').textContent = d.counts[i];
          row.querySelector('[data-delta="-1"]').disabled = d.counts[i] === 0;
          row.querySelector('[data-delta="1"]').disabled = d.counts[i] >= Math.ceil(100/rate);
        });
        $('tor-sum').innerHTML = `<div class="tor-head"><b>预计 ${total}%</b><span class="${total===100?'tor-ok':'mut'}">${total===100 ? (d.base===100?'已交满':'方案可交满') : '还差 '+(100-total)+'%'}</span></div>
          <div class="tor-meter"><i style="width:${d.base}%"></i><i style="width:${total-d.base}%"></i></div>`;
        const entries = Object.entries(needs);
        $('tor-needs').innerHTML = entries.length ? `<div class="tor-picks">${rows.map(([n],i)=>d.counts[i]?`<span>${esc(n)} × ${d.counts[i]}</span>`:'').join('')}</div>
          <b>共 ${entries.length} 种 · ${entries.reduce((a,[,q])=>a+q,0)} 件</b><div class="chips">${chips(entries)}</div>` :
          `<div class="mut">${d.base===100?'本轮已交满。确认游戏进度后，在上方标记阶段完成。':'点 ＋ 选择份数，或用上方按钮按剩余进度自动配齐。'}</div>`;
        $('tor-add').disabled = !gain || included;
        $('tor-add').textContent = included?'✓ 已加入':inList?'更新清单':'加入需求清单';
        $('tor-remove').hidden = !inList;
        $('tor-tip').textContent = inList && !included ? '方案已变动，清单仍保留上次用量。' : '方案自动保存。交付后请更新已交比例，再重新计算。';
        note();
      };
      const save = () => {
        s.rounds[r] = d;
        if (!store.set('tor',s)) { X.render(); return; }
        refresh();
      };
      $('tor-base').onchange = e => {
        d.base = num(e.target.value,100);
        e.target.value = d.base;
        if (phase === 9) el.querySelector('.tor-rounds .gold').textContent = '第 '+(r==='9a'?1:2)+' 次交货 · 已交 '+d.base+'%';
        save();
      };
      el.onclick = e => {
        const b = e.target.closest('button');
        if (!b || b.disabled) return;
        if (b.dataset.plan) {
          d.counts = b.dataset.plan === 'reset' ? rows.map(()=>0) : suggest(rows,100-d.base,b.dataset.plan==='rare');
          save();
        } else if (b.dataset.delta) {
          d.counts[+b.dataset.i] += +b.dataset.delta;
          save();
        } else if (b.id === 'tor-add' || b.id === 'tor-remove') {
          const l = store.get('list',{});
          setRound(l,r,b.id==='tor-add'?summarize(rows,d).needs:{});
          if (store.set('list',l)) refresh();
        }
      };
      refresh();
    }
  });
})();

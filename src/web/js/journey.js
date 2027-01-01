/* Campaign navigation and saved progress overview. */
(function () {
  'use strict';
  const X = window.XB3, { esc, store } = X;
  const meter = (label, n, total, href, hue) => `<a class="journey-total" href="${href}" style="--accent:${hue}">
    <span>${label} <i>→</i></span><strong>${n}<small> / ${total}</small></strong>
    <div class="journey-meter"><i style="width:${total ? n / total * 100 : 0}%"></i></div></a>`;
  const unique = () => {
    const checked = store.get('uq', {});
    return meter('珍稀种讨伐', X.unique.filter(u => checked[u.href]).length, X.unique.length, '#/unique', '#ef849a');
  };
  const list = () => {
    const needs = store.get('list', {}), keys = Object.keys(needs).filter(k => X.idx.item[k]);
    return meter('需求清单', keys.filter(k => needs[k].done).length, keys.length, '#/list', '#6bdbb4');
  };
  const nav = document.querySelector('#nav');
  if (X.fr) {
    const allowed = ['home','classes','class','chara','arts','items','item','collect','accessories','list','map','field','enemies','enemy','unique','search'];
    for (const k of Object.keys(X.pages)) if (!allowed.includes(k)) delete X.pages[k];
    nav.querySelectorAll('a').forEach(a => {
      if (!allowed.includes(a.dataset.match.split(',')[0])) a.remove();
    });
    nav.querySelectorAll('.grp').forEach(g => { if (!g.nextElementSibling || g.nextElementSibling.matches('.grp')) g.remove(); });
    nav.querySelectorAll('.new').forEach(b => b.remove());
    for (const [id,label] of [['chara','角色'],['arts','战技']]) nav.querySelector(`[data-match="${id}"]`).lastChild.textContent = label;
    document.querySelector('#q').placeholder = '搜索扩展剧情的角色、职阶、战技、素材…';
    X.page('home', {
      title: '崭新的未来',
      render(el) {
        const check = store.get('ck', {});
        const tile = (to, label, desc) => `<a class="tile" href="#/${to}"><div><b>${label} →</b><small>${desc}</small></div></a>`;
        el.innerHTML = `<div class="hero-banner"><div class="hb-art">
          <img src="${esc(X.portrait('A'))}"><img src="${esc(X.portrait('马修'))}"></div>
          <h1><span>崭新的未来</span></h1><p>扩展剧情 · 资料与清单独立显示</p>
          <div class="row"><a class="btn gold" href="#/map">互动地图</a><a class="btn" href="#/collect">收集手册</a><a class="btn" href="index.html#/">回到本篇</a></div></div>
          <div class="journey-stats fr">${meter('收集手册', X.frcollect.filter(f => check[f.href]).length, X.frcollect.length, '#/collect','#ceb2ff')}${unique()}${list()}</div>
          <h2 class="sec">角色与职阶</h2>
          <div class="fr-party">${X.chara.map(c => `<div><a class="fr-face" href="${X.link.chara(c.name)}">${X.avatar(c.name,54)}<b>${esc(c.name)}</b></a>${X.chip.cls(c.cls)}</div>`).join('')}</div>
          <h2 class="sec">快速入口</h2><div class="tiles">
          ${tile('arts','战技', '按职阶和效果查询')}${tile('items','素材图鉴', X.items.length + ' 种素材及来源')}
          ${tile('enemies','怪物', X.enemies.length + ' 条记录')}${tile('unique','珍稀种', X.unique.length + ' 只 · 查看位置')}</div>
          <details class="journey-extra"><summary>通关后联动</summary>
          <label><input type="checkbox" id="fr-finish" ${store.get('fr:finished',false)?'checked':''}> 已通关扩展剧情 · 供本篇挑战核对</label><br>
          <label><input type="checkbox" id="showBonus" ${X.showBonus ? 'checked' : ''}> 在本篇显示通关后可加入的两位联动英雄及其专属职阶</label></details>`;
        el.querySelector('#fr-finish').onchange = e => {if(!store.set('fr:finished',e.target.checked)) e.target.checked = !e.target.checked;};
        el.querySelector('#showBonus').onchange = e => store.set('showBonus', X.showBonus = e.target.checked);
      }
    });
    return;
  }
  // NS2 is a reference build, not proof of having cleared chapter seven.
  X.chapter = () => {
    if (store.get('finished', false)) return 8;
    const st = X.builds.stages.find(t => t.id === X.stage());
    return st?.id === 'ns2' ? 6 : st?.chapter || 1;
  };
  X.journeyHome = st => {
    const aw = X.awake, plan = X.plan.load(), qd = store.get('qdone', {});
    const next = aw.rows.filter(w => aw.status(w, plan, qd) === 'check');
    const full = aw.rows.filter(w => w.ch <= X.chapter() && aw.rankReady(w,plan));
    const suggest = [...new Set([...full.filter(w => next.includes(w)), ...full, ...next])].slice(0,3);
    const progress = `<div class="journey-stats">
      ${meter('英雄觉醒', aw.count(plan), aw.rows.length, '#/awakening', 'var(--agnus)')}
      ${meter('支线任务', X.quests.filter(q => qd[q.k]).length, X.quests.length, '#/quests', 'var(--keves)')}
      ${unique()}${list()}</div>`;
    if (X.chapter()>=6 || X.runs.id) return X.endgame.home() + progress + X.tor.home();
    return progress + X.tor.home() + `<div class="journey-next panel"><div class="row"><b>接下来可以看看</b><a href="#/builds/${esc(st.id)}">${aw.chapterName(X.chapter())} · 调整进度 →</a></div>
      ${suggest.length ? `<div class="journey-suggestions">${suggest.map(w => `<a href="${aw.link(w.key)}">${X.avatar(w.heroes[0], 38)}<span><b>${esc(w.name)}</b>
       <small>${aw.status(w, plan, qd) === 'pre' ? '核对前置' : full.includes(w) ? '已到 Rank 10' : '主角支线'} · ${esc(w.where)}</small></span></a>`).join('')}</div>` :
        `<p>${X.chapter() < 5 ? '先记录已加入的英雄与职阶等级，后续章节会根据你的进度推荐觉醒任务。' : '可以先更新职阶等级和前置支线进度，或打开觉醒清单查看剩余条件。'}</p>
         <div class="row"><a class="btn sm" href="#/builds">更新职阶等级</a><a class="btn sm" href="#/quests">核对支线</a><a class="btn sm" href="#/grind">查找练级点</a></div>`}
      </div>`;
  };
})();

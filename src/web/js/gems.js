/* Gem recipe comparison. Existing list entries use src["宝石名#等级"].
   An inventory checkmark belongs to the material, never to the gem. */
(function () {
  'use strict';
  const X = window.XB3;
  if (X.fr) return;
  const { store, esc, enc, gems, idx: I, listSetUse: setUse } = X;
  const recipes = new Map(), stones = new Set();
  const source = (name,lv) => name+'#'+lv;
  const link = (name,lv) => '#/gems?g='+enc(name)+(lv?'&lv='+lv:'');
  const getList = () => store.get('list',{});
  const book = () => ({made:{},undo:{},...store.get('gemBook',{})});
  const made = () => book().made;
  const cmp = (a,b)=>a-b;
  const levels = Array.from({length:10},(_,i)=>i+1);
  const valid = n=>levels.includes(+n);
  const around = n=>n===10?[9,10]:[n,n+1];
  const pairOK = v=>Array.isArray(v) && v.length===2 && v.every(valid) && v[0]<v[1];
  for (const [gi,g] of gems.entries()) {
    for (const l of g.levels) {
      // Stones, ether and coins are shown for reference only.
      const stone = X.itemByName(l.stone);
      if (stone) stones.add(stone.k);
      const key = source(g.name,l.lv);
      const rows = l.mats.map(([n,qty])=>({it:X.itemByName(n),qty,key}));
      recipes.set(key,{g,gi,l,rows,key});
    }
  }
  // Only adjust known gem sources, even if another use contains "#".
  const tracked = (list) => {
    const result = new Map();
    for (const [k,e] of Object.entries(list)) {
      if (!I.item[k] || stones.has(k)) continue;
      for (const key of Object.keys(e.src||{})) {
        const rec = recipes.get(key);
        if (!rec || !e.src[key]) continue;
        if (!result.has(rec.g.name)) result.set(rec.g.name,new Set());
        result.get(rec.g.name).add(rec.l.lv);
      }
    }
    return result;
  };
  const copy = x => JSON.parse(JSON.stringify(x));
  function removeLegacyStones() {
    const list = getList(), backup = {};
    for (const k of stones) {
      const e = list[k];
      for (const key of Object.keys(e?.src||{})) {
        if (!recipes.has(key)) continue;
        if (!backup[k]) backup[k] = copy(e);
        setUse(list,k,key,0);
      }
    }
    if (!Object.keys(backup).length) return;
    if (!store.get('gemStoneBackup',null) && !store.set('gemStoneBackup',backup)) return;
    store.set('list',list);
  }
  removeLegacyStones();

  // Read the current list for every action. Planning one level never implicitly
  // adds a second recipe, even when both cards use the same material name.
  function change(rec,rows) {
    if (!rec || rec.l.lv <= (made()[rec.g.name] || 0)) return;
    const list = getList();
    const all = rows.every(({it,qty})=>list[it.k]?.src?.[rec.key]===qty);
    for (const {it,qty} of rows) setUse(list,it.k,rec.key,all?0:qty);
    store.set('list',list);
  }
  const commit = (b,list) => {
    const old = book();
    if (!store.set('gemBook',b)) return false;
    if (!store.set('list',list)) { store.set('gemBook',old); return false; }
    return true;
  };
  function complete(name,lv) {
    const b = book(), prev = b.made[name] || 0;
    if (!recipes.has(source(name,lv)) || lv<=prev) return;
    const list = getList(), removed = [];
    for (const [k,e] of Object.entries(list)) {
      if (!I.item[k]) continue;
      const keys = Object.keys(e.src||{}).filter(key=>{
        const rec = recipes.get(key);
        return rec && rec.g.name===name && rec.l.lv<=lv;
      });
      if (!keys.length) continue;
      const before = copy(e);
      keys.forEach(key=>setUse(list,k,key,0));
      removed.push({k,keys,before,after:list[k] ? copy(list[k]) : null});
    }
    b.made[name] = lv;
    b.undo[name] = {prev,lv,removed};
    b.recent = name;
    commit(b,list);
  }
  function undo(name) {
    const b = book(), u = b.undo[name];
    if (!u || b.made[name]!==u.lv) return;
    const list = getList();
    for (const {k,keys,before,after} of u.removed) {
      if (JSON.stringify(list[k]||null)===JSON.stringify(after)) {
        list[k] = before;
      } else {
        // Other quests or manual entries changed after completion. Merge the
        // specific removed sources rather than restoring a snapshot over them.
        for (const key of keys) setUse(list,k,key,before.src[key]);
      }
    }
    b.made[name] = u.prev;
    delete b.undo[name];
    if (b.recent===name) delete b.recent;
    commit(b,list);
  }
  const receipt = (name,b) => {
    const u = b.undo[name];
    if (!u) return '';
    return `<div class="gem-receipt" role="status"><span>✓ ${esc(name)} Lv ${u.lv} 已制成${u.removed.length?' · 已扣除 '+u.removed.length+' 种素材用量':''}</span><button class="btn sm" data-gundo="${esc(name)}">撤销</button></div>`;
  };
  const finishButton = rec => `<button class="btn gem-finish" data-gfinish="${esc(rec.key)}" aria-label="标记${esc(rec.g.name)} Lv ${rec.l.lv} 已制成" title="清除${esc(rec.g.name)} Lv ${rec.l.lv} 及以下的全部关联用量">✓ 标记 Lv ${rec.l.lv} 已制成</button>`;
  function queue(list) {
    const b = book(), needs = tracked(list);
    const last = b.recent ? receipt(b.recent,b) : '';
    if (!needs.size) return last;
    return last+`<details class="gem-queue" open><summary>制作中的宝石 <span>${needs.size} 种</span></summary>
      <div>${gems.filter(g=>needs.has(g.name)).map(g=>{
        const pending=[...needs.get(g.name)].sort(cmp);
        const other=levels.filter(n=>n>(b.made[g.name]||0) && !pending.includes(n));
        const jump=other.length?`<select class="inp" aria-label="${esc(g.name)}标记其他等级已制成" data-jump="${esc(g.name)}"><option value="">其他等级…</option>${other.map(lv=>`<option value="${lv}">标记 Lv ${lv} 已制成</option>`).join('')}</select>`:'';
        return `<div class="gem-job"><a href="${link(g.name,pending[0])}" title="查看配方">${X.ico.gem(gems.indexOf(g),24)}${esc(g.name)} ↗</a>${pending.map(lv=>finishButton(recipes.get(source(g.name,lv)))).join('')}${jump}</div>`;
      }).join('')}</div></details>`;
  }
  const bind = (el,draw) => {
    el.querySelectorAll('[data-jump]').forEach(sel=>sel.onchange=()=>{
      if (!valid(sel.value)) return;
      complete(sel.dataset.jump,+sel.value);
      draw();
    });
    el.querySelectorAll('[data-gfinish]').forEach(btn=>btn.onclick=()=>{
      const rec=recipes.get(btn.dataset.gfinish);
      if (rec) complete(rec.g.name,rec.l.lv);
      draw();
    });
    el.querySelectorAll('[data-gundo]').forEach(btn=>btn.onclick=()=>{
      undo(btn.dataset.gundo);
      draw();
    });
  };
  function itemAction(el,it,key) {
    const rec=recipes.get(key);
    const row=rec?.rows.find(r=>r.it.k===it.k);
    if (!row || rec.l.lv <= (made()[rec.g.name] || 0)) return;
    const qty=el.querySelector('#qty'), manual=el.querySelector('#add');
    const btn=document.createElement('button');
    btn.className='btn gold'; btn.id='gem-item-add';
    manual.classList.remove('gold');
    manual.before(btn);
    const paint = ()=>{
      const entry=getList()[it.k], on=entry?.src?.[key]===row.qty;
      btn.textContent = (on?'✓ 已加入 · ':'＋ 加入 · ') + rec.g.name+' Lv '+rec.l.lv+' ×'+row.qty;
      btn.title = on?'移出这一级的用量':'做完宝石时自动移出';
      btn.setAttribute('aria-pressed',String(on));
      qty.value=entry?.q || 1;
      manual.textContent=entry?'修改清单总数':'单独添加';
      manual.title='手动设置此素材的总数';
    };
    btn.onclick=()=>{ change(rec,[row]); paint(); };
    paint();
  }
  X.gemPlan = { made, queue, bind, itemAction };

  // Match the same level-aware source as the item and list pages.
  const hint = it => {
    if (it.d?.length) return X.field.brief(it);
    if (it.rg?.length) return it.rg.slice(0,2).join('、')+(it.rg.length>2?' 等':'');
    return it.g?.length?'采集点 '+it.g.length+' 处':'查看获取方式 →';
  };
  const choices = (current,disabled) => levels.map(n=>`<option value="${n}" ${n===current?'selected':''} ${n===disabled?'disabled':''}>Lv ${n}</option>`).join('');
  const levelStatus = (lv,top)=>top===lv?'✓ 已制成':'✓ 已有更高等级';
  function card(rec,side,pair,top,list) {
    const {l,key,rows} = rec, locked = top>=l.lv;
    const has = ({it,qty})=>list[it.k]?.src?.[key]===qty;
    const count = rows.filter(has).length, all = count===rows.length;
    const total = rows.reduce((sum,r)=>sum+r.qty,0);
    return `<article class="gem-recipe ${locked?'gem-done':''}" data-recipe="${esc(key)}">
      <div class="gr-top"><select class="inp" aria-label="${side?'右':'左'}侧配方等级" data-side="${side}">${choices(l.lv,pair[1-side])}</select>
        <div><strong>${rows.length} 种 · ${total} 件</strong><small>${locked?levelStatus(l.lv,top):count?'已加入 '+count+' / '+rows.length+' 种':'尚未加入清单'}</small></div></div>
      <div class="gr-mats">${rows.map((r,i)=>{
        const {it,qty} = r, on = has(r), where = hint(it);
        return `<div class="gr-row ${on?'gr-in':''}">
          <a class="gr-item" href="${X.link.item(it.k)}?recipe=${enc(key)}" data-tip="item:${esc(it.k)}">
            ${X.ico.item(it,30)}<div><b class="gr-r${it.r}">${esc(it.n)}<i>${'◆'.repeat(it.r+1)}</i></b><small title="${esc(where)}">${esc(where)}</small></div></a>
          <strong>×${qty}</strong>
          ${locked?'':`<button class="gr-one" data-mat="${i}" aria-pressed="${on}" aria-label="${on?'移出':'加入'}${esc(X.itemLabel(it))} ×${qty}" title="${on?'只移出本级用量':'添加本级用量到需求清单'}">${on?(list[it.k].done?'✓ 收齐':'✓ 已加'):'＋ 加入'}</button>`}</div>`;
      }).join('')}</div>
      <footer><div class="gr-cost">${esc(l.stone)}${l.cyl?' · 以太精华瓶 ×'+esc(l.cyl):''}${l.coin?' · 或用硬币 ×'+esc(l.coin):''}</div>
        <div class="gr-actions">${locked?`<span class="tag heal">${levelStatus(l.lv,top)}</span>`:`<button class="btn" data-batch>${all?'移出本级':count?'补齐本级':'加入本级'}</button>${finishButton(rec)}`}</div>
      </footer></article>`;
  }

  X.page('gems',{
    title:'宝石制作',
    render(el,args,q) {
      if (q.mode==='total') { X.gemTotals(el,args,q); return; }
      const initial = tracked(getList());
      const settings = () => ({pairs:{},...store.get('gemView',{})});
      const first = (...names)=>names.map(n=>gems.find(g=>g.name===n)).find(Boolean);
      let g = first(q.g,settings().last,...initial.keys()) || gems[0];
      let only = false;
      function getPair(g,lv,vs) {
        if (valid(lv)) return valid(vs) && +vs!==+lv ? [+lv,+vs].sort(cmp) : around(+lv);
        const v = settings(), old = v.pairs[g.name], top = made()[g.name] || 0;
        if (pairOK(old)) return old;
        const pending = [...(tracked(getList()).get(g.name)||[])].sort(cmp);
        if (pending.length>1) return pending.slice(0,2);
        if (pending.length) return around(pending[0]);
        if (top) return around(Math.min(top+1,10));
        if (pairOK(v.lastPair)) return v.lastPair;
        const range = store.get('gemRange',[1,10]);
        if (valid(range?.[0]) && valid(range?.[1]) && range[1]-range[0]<=1) return around(+range[0]);
        return [1,2];
      }
      let pair = getPair(g,q.lv,q.vs);
      const sync = () => {
        const v=settings();
        v.pairs[g.name]=pair; v.last=g.name; v.lastPair=pair;
        store.set('gemView',v);
        history.replaceState(history.state,'',link(g.name,pair[0])+'&vs='+pair[1]);
      };
      el.innerHTML = X.ui.hdr('宝石制作','对比两级配方。标记已制成，会移除这颗宝石同级和低级的需求。',`<div class="row"><a class="btn" href="#/gems?mode=total">素材汇总</a><a class="btn gold" href="#/list">需求清单 →</a></div>`) +
        '<div class="gem-work"><aside id="gem-index"></aside><section id="gem-detail"></section></div>';
      const $ = s=>el.querySelector(s);
      const choose = (next) => {
        if (!next || next===g) return;
        g=next; pair=getPair(g); sync(); draw(true);
      };
      const selectPair = p => { pair=p; sync(); draw(); };
      const draw = (reveal=false) => {
        const list=getList(), needs=tracked(list), b=book(), top=b.made[g.name]||0;
        if (!needs.size) only=false;
        const allowed=gems.filter(x=>!only || needs.has(x.name));
        const oldScroll = $('.gem-scroll')?.scrollTop || 0;
        const tabs=`<div class="gem-tabs"><button aria-pressed="${!only}" data-scope="all">全部 ${gems.length}</button><button aria-pressed="${only}" data-scope="pending" ${needs.size?'':'disabled'}>制作中 ${needs.size}</button></div>`;
        $('#gem-index').innerHTML = tabs+`<div class="gem-scroll">${allowed.map(x=>{
          const name=esc(x.name), lv=b.made[x.name], todo=needs.get(x.name);
          return `<button data-gem="${gems.indexOf(x)}" aria-pressed="${g===x}" title="${name}${todo?' · 制作中 Lv '+[...todo].sort(cmp).join('、'):''}">
            ${X.ico.gem(gems.indexOf(x),25)}<span>${name}</span>${todo?'<i></i>':''}${lv?`<small>Lv ${lv}</small>`:''}</button>`;
        }).join('')}</div>
        <select id="gem-picker" class="inp" aria-label="选择宝石">${allowed.includes(g)?'':'<option disabled selected>选择制作中的宝石</option>'}${allowed.map(x=>`<option value="${gems.indexOf(x)}" ${x===g?'selected':''}>${esc(x.name)}${b.made[x.name]?' · Lv '+b.made[x.name]:''}${needs.has(x.name)?' · 制作中':''}</option>`).join('')}</select>`;
        const box=$('.gem-scroll'), active=$('.gem-scroll [aria-pressed=true]');
        box.scrollTop=oldScroll;
        if (reveal && active && box.clientHeight) {
          const off=active.getBoundingClientRect().top-box.getBoundingClientRect().top;
          if (off<0 || off+active.offsetHeight>box.clientHeight) box.scrollTop+=off-box.clientHeight/2;
        }
        const lvBtns=levels.map(n=>{
          const queued=needs.get(g.name)?.has(n), label=top>=n?'已达成':queued?'制作中':'';
          return `<button aria-pressed="${pair.includes(n)}" class="${top>=n?'reached':''}" title="Lv ${n} ${label} · 与相邻等级对比" data-n="${n}">${top>=n?'✓ ':''}${n}${queued?'<i></i>':''}</button>`;
        }).join('');
        $('#gem-detail').innerHTML=`<div class="gem-focus">
          ${X.ico.gem(gems.indexOf(g),48)}
          <div><h2>${esc(g.name)}</h2><small>Lv 10 · ${esc(X.classrec.gemfx[g.name])}</small></div>
          <label>最高已制成 <select class="inp" title="提高等级会清理相应需求。要恢复上次清理的素材，请使用下方撤销。" aria-label="最高已制成等级" id="gem-owned"><option value="0">未记录</option>${choices(top)}</select></label></div>
          <div class="gem-levels">${lvBtns}</div>
          <div class="gem-cards">${pair.map((lv,i)=>card(recipes.get(source(g.name,lv)),i,pair,top,list)).join('')}</div>
          ${receipt(g.name,b)}
          <div class="gem-tip"><span><i></i> 制作中</span>点数字对比相邻等级，也可以在两张配方上分别选级。宝珠石不加入清单。</div>`;
        bind(el,()=>draw());
        $('#gem-picker').onchange=e=>choose(gems[+e.target.value]);
        $('#gem-owned').onchange=e=>{
          const lv=+e.target.value;
          if (lv>top) complete(g.name,lv);
          else if (lv<top) {
            const current=book();
            current.made[g.name]=lv;
            delete current.undo[g.name];
            if (current.recent===g.name) delete current.recent;
            store.set('gemBook',current);
          }
          draw();
        };
        el.querySelectorAll('[data-side]').forEach(sel=>sel.onchange=()=>{
          const p=pair.slice(); p[+sel.dataset.side]=+sel.value; selectPair(p.sort(cmp));
        });
      };
      el.onclick = e=>{
        const btn=e.target.closest('button');
        if (!btn || btn.disabled) return;
        const d=btn.dataset;
        if ('scope' in d) {
          only=d.scope==='pending';
          const waiting=tracked(getList());
          if (only && !waiting.has(g.name)) choose(gems.find(x=>waiting.has(x.name)));
          else draw(true);
        } else if ('gem' in d) choose(gems[+d.gem]);
        else if ('n' in d) selectPair(around(+d.n));
        else if ('mat' in d || 'batch' in d) {
          const rec=recipes.get(btn.closest('[data-recipe]').dataset.recipe);
          change(rec,'mat' in d?[rec.rows[+d.mat]]:rec.rows); draw();
        }
      };
      sync();
      draw(true);
    }
  });
})();

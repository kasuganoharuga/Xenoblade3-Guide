// One completion per encounter. Group members still have individual enemy,
// Soulhacker and first-drop records. Keep the original primary key in uq.
(function(){
  'use strict';
  const X=window.XB3,{store,idx:I,esc,enc}=X;
  const hacks=u=>u?u.members.flatMap(e=>I.soulByEnemy[e.h]||[]):[];
  const bosses=new Set((X.endData?.foes||[]).map(b=>I.enemyId[b.id].h));
  const isBoss=u=>bosses.has(u.href);
  const name=u=>u.group||u.name;
  const point=u=>u.pts?.find(p=>I.map[p.m]);
  const grave=u=>{
    const p=hacks(u).flatMap(h=>h.loc).find(o=>o.g&&I.map[o.m]);
    return p?{m:p.m,x:p.g[0],z:p.g[1],kind:'grave',label:name(u)+' · 墓碑',sub:'击败后可再次挑战',href:X.link.enemy(I.enemyHref[u.href])}:null;
  };
  const mapLink=(u,retry=false)=>{
    const p=retry?grave(u):point(u);
    return p?X.link.map(p.m,(retry?'grave=':'u=')+enc(u.href)):'';
  };
  const setDone=(u,on)=>{
    if(!u)return false;
    const uq=store.get('uq',{});
    if(on)uq[u.href]=1;
    else for(const e of u.members)delete uq[e.h];
    return store.set('uq',uq);
  };
  const near=p=>{
    let d=Infinity,n='';
    if(!p)return n;
    for(const l of X.locations){
      if(![0,2,3].includes(l.cat))continue;
      for(const o of l.pts){
        if(o.m!==p.m)continue;
        const dist=(o.x-p.x)**2+(o.z-p.z)**2;
        if(dist<d){d=dist;n=l.name;}
      }
    }
    return n;
  };
  const mapTarget=(q,id)=>{
    let p;
    if(q.grave)p=grave(I.unique[q.grave]);
    if(!X.fr){
      if(q.strong==='1')p={...X.endData.city,label:'艾欧尼翁最强 · 听取情报',kind:'info',href:'#/endgame?tab=boss'};
      if(q.shard)p=X.forge?.point(q.shard);
      if(q.train)p=X.training?.spot(q.train,q.spot);
      if(q.smith)p=X.forge?.smith(q.smith);
      if(q.note)p=X.sidePlan.point(q.note,q.at);
    }
    return p?.m===id?p:null;
  };
  function soulChip(a,known){
    return `<a class="hunt-skill ${known[a.k]?'learned':''}" href="#/soul?q=${enc(a.n)}&map=1" title="${esc(a.en)} · ${known[a.k]?'已习得':'未习得'}">${known[a.k]?'✓ ':''}${esc(a.n)}</a>`;
  }
  const box=(u,on)=>`<label class="hunt-tick"><input type="checkbox" data-u="${esc(u.href)}" aria-label="已击败${esc(name(u))}" ${on?'checked':''}><span>${on?'已击败':'记击败'}</span></label>`;
  function detail(u,e){
    const on=!!store.get('uq',{})[u.href],g=mapLink(u,true);
    return `<div class="hunt-detail panel"><div class="row">${box(u,on)}
      <a href="#/unique?q=${enc(name(u))}">${u.group?'整组讨伐':'珍稀种清单'} →</a>
      ${g?`<a href="${g}">墓碑位置 →</a>`:''}
      ${isBoss(u)?`<a href="#/endgame?tab=boss&id=${e.i}">强敌配装与再战等级 →</a>`:''}
      ${X.forge?.enemyLink(e)||''}</div>
      ${u.group?`<div class="row">同场敌人 ${u.members.map(m=>`<a href="${X.link.enemy(m)}">${esc(m.n)} · Lv ${m.lv[0]}</a>`).join('')}</div>`:''}
      </div>`;
  }
  const bindDetail=(el,u)=>{
    const b=el.querySelector('[data-u]');
    b.onchange=()=>{if(!setDone(u,b.checked))b.checked=!b.checked;b.nextElementSibling.textContent=b.checked?'已击败':'记击败';};
  };
  X.hunts={hacks,point,grave,mapLink,setDone,isBoss,name,detail,bindDetail,near,mapTarget};
  const entries=X.unique.map(u=>{
    const skills=hacks(u),p=point(u),port=near(p);
    const materials=[...new Set(u.members.flatMap(e=>(e.mt||[]).map(([k])=>I.item[k]?.n).filter(Boolean)))];
    return {u,skills,port,materials,p,
      hay:[u.group,u.name,port,u.region,...materials,...skills.map(a=>a.n),...u.members.map(e=>e.f)].join(' ').toLowerCase()};
  });
  X.page('unique',{title:'珍稀种',render(el,args,q,visit){
    const regions=[...new Set([...X.REGION_ORDER,...X.unique.map(u=>u.region)])].filter(r=>X.unique.some(u=>u.region===r));
    const filters=[['all','全部'],['todo','未击败'],['done','已击败']];
    if(!X.fr)filters.push(['miss','击败未学全'],['hack','缺骇入'],['boss','五大强敌']);
    const sorters=[['region','按地区'],['level','等级升序'],['near','接近队伍等级']];
    const saved=store.get('huntFilter',{})||{},direct=!!(q.q||q.st||q.rg||q.sort);
    const state=visit||(direct?q:saved), selected=(rows,k)=>rows.some(a=>a[0]===k)?k:rows[0][0];
    let st=selected(filters,state.st),sort=selected(sorters,state.sort),rg=regions.includes(state.rg)?state.rg:'';
    let text=visit?.text??(q.q||''),max=visit?.max||'',panel=null,mapped=!!visit?.mapped;
    X.rememberVisit(()=>({st,sort,rg,text,max,mapped}));
    const $=s=>el.querySelector(s);
    const count=(rows,k)=>rows.filter(r=>r[k]).length;
    const level=X.field.level();
    const remember=k=>store.set('huntFilter',{...store.get('huntFilter',{}),[k]:{st,sort,rg}[k]});
    const options=(list,value)=>list.map(([v,n])=>`<option value="${esc(v)}" ${value===v?'selected':''}>${esc(n)}</option>`).join('');
    el.innerHTML=X.ui.hdr('珍稀种',`按遭遇战记录，共 ${entries.length} 场。${X.fr?'组合敌人共用一次讨伐记录。':'组合敌人各有招式，全部习得后同步讨伐。手动记击败不代勾骇入。'}`,
      X.fr?'':'<a class="btn gold" href="#/endgame?tab=boss">强敌路线 →</a>')+
      `<div class="hunt-head" id="hunt-summary"></div>
      <div class="hunt-tools"><div class="tabs" id="hunt-tabs"></div>
      <div class="row">
        <input class="inp" type="search" aria-label="搜索珍稀种" id="hunt-q" placeholder="${X.fr?'敌人、地区、掉落':'敌人、招式、地标、掉落'}" value="${esc(text)}">
        <select class="inp" id="hunt-rg" aria-label="地区">${options([['','全部地区'],...regions.map(r=>[r,r])],rg)}</select>
        <select class="inp" id="hunt-sort" aria-label="排序">${options(sorters,sort)}</select>
        <label class="hunt-limit">最高 Lv <input type="number" min="1" max="200" id="hunt-lv" class="inp" value="${esc(max)}" placeholder="不限"></label>
        <button class="btn sm" id="hunt-reset">重置筛选</button>
        <button class="btn sm" id="hunt-map" aria-pressed="${mapped}">${mapped?'收起地图':'地图查漏'}</button>
        <span id="hunt-count"></span></div></div>
      <div id="hunt-atlas"></div><div id="hunt-list"></div><div role="status" class="hunt-undo" hidden></div>`;
    function draw(){
      const uq=store.get('uq',{}),known=store.get('soul',{});
      const rows=entries.map(r=>{
        const done=!!uq[r.u.href],hack=r.skills.some(a=>!known[a.k]);
        return {...r,all:true,done,todo:!done,hack,miss:done&&hack,boss:isBoss(r.u)};
      });
      const total=count(rows,'done');
      $('#hunt-summary').innerHTML=`<div><b>${total} / ${rows.length}</b> 已击败</div><div class="journey-meter"><i style="width:${100*total/rows.length}%"></i></div>
        ${X.fr?'':`<span>已击败但缺骇入 <b>${count(rows,'miss')}</b> 场</span><a href="#/soul?st=todo">灵魂骇入 →</a>`}`;
      const match=text.trim().toLowerCase();
      const base=rows.filter(r=>(!rg||r.u.region===rg)&&(!match||r.hay.includes(match))&&(!max||r.u.max<=+max));
      $('#hunt-tabs').innerHTML=filters.map(([k,n])=>`<button data-hf="${k}" class="${st===k?'on':''}" aria-pressed="${st===k}">${n}<small>${count(base,k)}</small></button>`).join('');
      const result=base.filter(r=>r[st]).sort((a,b)=>(sort==='region'?regions.indexOf(a.u.region)-regions.indexOf(b.u.region):
        sort==='near'?Math.abs(a.u.max-level)-Math.abs(b.u.max-level):0)||a.u.max-b.u.max);
      $('#hunt-count').textContent=result.length+' 场';
      const host=$('#hunt-atlas');
      if(panel){panel.mv.destroy();panel=null;}
      host.innerHTML='';
      if(mapped&&result.length){
        const markers=result.map(r=>({...r.p,kind:r.done?'grave':'unique',label:name(r.u),
          sub:`Lv ${r.u.lv} · ${r.u.region}`,href:X.link.enemy(I.enemyHref[r.u.href])}));
        const layers=[{kind:'unique',label:'初战',pts:markers.filter(p=>p.kind==='unique')},
          {kind:'grave',label:'再战',pts:result.filter(r=>r.done).map(r=>grave(r.u)||{...r.p,label:name(r.u),href:X.link.enemy(I.enemyHref[r.u.href])})}];
        panel=X.mapPanel(host,layers,{h:330,temporary:true});
      }
      let last='';
      $('#hunt-list').innerHTML=result.map(({u,p,skills,materials,done,port})=>{
        const h=sort==='region'&&u.region!==last?`<h2 class="sec">${esc(u.region)}<small>${result.filter(r=>r.u.region===u.region).length} 场</small></h2>`:'';
        last=u.region;
        const g=mapLink(u,true);
        return `${h}<article class="hunt-row ${done?'done':''}">
          <div class="hunt-level"><small>Lv</small> ${esc(u.lv)}</div>
          <div class="hunt-name">${u.group?`<b>${esc(u.group)}</b>`:''}
          ${u.members.map(e=>`<div><a href="${X.link.enemy(e)}">${esc(e.n)}</a>${u.min!==u.max?` <small>Lv ${e.lv[0]}</small>`:''}
            ${(I.soulByEnemy[e.h]||[]).map(a=>soulChip(a,known)).join('')}</div>`).join('')}
          <small>${esc([sort!=='region'?u.region:'',port&&'近 '+port,...new Set(u.members.map(e=>e.f))].filter(Boolean).join(' · '))}</small></div>
          <div class="hunt-drop">${isBoss(u)?`<a href="#/endgame?tab=boss&id=${u.members[0].i}">强敌 · 配装与再战 →</a>`:''}
            ${esc(materials.slice(0,3).join('、'))}
            ${X.forge?.encounter(u)||''}</div>
          <div class="hunt-loc">${p?`<a class="btn sm" href="${mapLink(u)}">地图</a>`:''}
          ${g?`<a class="btn sm" href="${g}" title="击败后可在墓碑再次挑战">墓碑</a>`:''}</div>${box(u,done)}
          </article>`;
      }).join('')||X.ui.empty('没有匹配的珍稀种。可切换状态或重置筛选。');
    }
    const toast=$('.hunt-undo');
    let lastEdit;
    $('#hunt-list').onchange=e=>{
      const b=e.target.closest('[data-u]'),u=b&&I.unique[b.dataset.u];if(!u)return;
      const prev=store.get('uq',{}),pos=document.getElementById('main').scrollTop;
      if(!setDone(u,b.checked)){b.checked=!b.checked;return;}
      lastEdit={u,prev,pos};
      toast.hidden=false;
      toast.innerHTML=`${esc(name(u))} · ${b.checked?'已记击败':'已取消'} <button class="btn sm">撤销</button>`;
      draw();
    };
    toast.onclick=e=>{
      if(!lastEdit||!e.target.closest('button'))return;
      const {u,prev,pos}=lastEdit,uq=store.get('uq',{});
      for(const a of u.members) {if(prev[a.h])uq[a.h]=prev[a.h];else delete uq[a.h];}
      if(store.set('uq',uq)){toast.hidden=true;lastEdit=null;draw();document.getElementById('main').scrollTop=pos;}
    };
    $('#hunt-tabs').onclick=e=>{const b=e.target.closest('button');if(b){st=b.dataset.hf;remember('st');draw();}};
    $('#hunt-q').oninput=e=>{text=e.target.value;draw();};
    $('#hunt-rg').onchange=e=>{rg=e.target.value;remember('rg');draw();};
    $('#hunt-sort').onchange=e=>{sort=e.target.value;remember('sort');draw();};
    $('#hunt-lv').oninput=e=>{max=e.target.value;draw();};
    $('#hunt-map').onclick=e=>{mapped=!mapped;e.target.textContent=mapped?'收起地图':'地图查漏';e.target.setAttribute('aria-pressed',String(mapped));draw();};
    $('#hunt-reset').onclick=()=>{
      text=rg=max='';sort='region';st='all';
      $('#hunt-q').value=$('#hunt-lv').value=$('#hunt-rg').value='';
      $('#hunt-sort').value=sort;store.set('huntFilter',{});draw();
    };
    X.onLeave(()=>panel?.mv.destroy());
    draw();
  }});
})();

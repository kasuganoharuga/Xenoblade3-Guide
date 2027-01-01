(function(){
  'use strict';
  const X=window.XB3;
  if(X.fr)return;
  const {idx:I,esc,enc,store,endgame:G,forge:F,hunts:H}=X;
  const names={container:'物资箱',precious:'贵重品',corpse:'遗体','ether-point':'以太矿脉'};
  const filters={all:'全部',...names,shard:'始源碎片',coin:'诺彭硬币'};
  const stateLabels={todo:'未记录',all:'不限状态',done:'已记录'};
  const rawId=p=>[p.m,p.x,p.z].join('_');
  const idOf=p=>rawId(p)+'_'+p.type;
  const cleanup=t=>t.replace(/^(收藏道具|饰品|贵重品|宝石)\//,'').replace(/\s+x(\d+)$/,' ×$1');
  const normalize=t=>t.replace(/[ ·◆×\-\s]/g,'').replaceAll('不明碎片','始源碎片').replaceAll('宝箱','物资箱').replaceAll('遗骸','遗体').toLowerCase();
  const gated=new Set(X.endData.conditional),old=new Set(X.endData.oldOnly);
  const rows=X.mapcol.map(p=>{
    const id=idOf(p),port=H.near(p),shard=F.point(rawId(p)),title=names[p.type];
    const detail=p.tip.map(cleanup).join('、'),hay=normalize([title,p.region,I.map[p.m].name,port,detail].join(' '));
    const accessories=p.tip.map(t=>cleanup(t).split('◆')[0]).filter(n=>X.accessories.byName.has(n));
    return {...p,id,port,shard,title,detail,hay,accessories,note:old.has(id)?'旧版坐标，出现情况待核对':gated.has(id)?'有出现条件，需现场核对':''};
  });
  const byId=new Map(rows.map(r=>[r.id,r]));
  const load=()=>({marks:store.get('atlas',{})||{},forge:F.load()});
  const checked=(r,s)=>!!(r.shard?s.forge.picked[r.shard.id]:s.marks[r.id]);
  const count=(list=rows,s=load())=>list.filter(r=>checked(r,s)).length;
  function mark(r,on){
    if(!r)return false;
    const s=load(),target=r.shard?s.forge.picked:s.marks,k=r.shard?r.shard.id:r.id;
    if(on)target[k]=1;else delete target[k];
    return r.shard?store.set('forge',s.forge):store.set('atlas',s.marks);
  }
  const link=(m,id)=>G.route('explore')+(m?'&m='+enc(m):'')+(id?'&show=all&pin='+enc(id):'');
  const full=r=>X.link.map(r.m,'pin='+enc(r.id));
  const caption=r=>r.detail||r.title;
  const actionLinks=r=>(r.shard?G.action(r.shard.href,'查看强化'):'')+r.accessories.map(n=>G.action(X.accessories.route(n),n)).join('');
  const checkbox=(r,s)=>`<label class="eg-check"><input type="checkbox" data-at-mark="${r.id}" ${checked(r,s)?'checked':''}>${r.type==='corpse'?'已送行':r.type==='container'?'已开箱':'已拾取'}</label>`;
  const coord=r=>'X '+r.x+'　Z '+r.z;
  const detail=(r,s)=>`<div><b>${esc(r.title)}</b>　${r.detail?esc(r.detail):esc(coord(r))}
    <small>${r.port?'近 '+esc(r.port)+' · ':''}${r.detail?esc(coord(r)):''}${r.note?'　'+r.note:''}</small></div>
    <div class="row">${checkbox(r,s)}${actionLinks(r)}</div>`;
  function marker(r,s,open){
    const on=checked(r,s);
    return {m:r.m,x:r.x,z:r.z,kind:r.type,source:r,label:r.title,color:on?'#77b798':'',
      sub:(on?'✓ 已记　':'')+caption(r)+(r.note?'　'+r.note:''),onClick:()=>open(r)};
  }
  // Add an explicit confirmation card to the full map. A click only selects.
  function attach(el,mv,refresh){
    const box=el.querySelector('#at-map-card'),side=el.querySelector('#at-map-side');
    let selected=null,hide=false,current='';
    const sideView=()=>{
      const s=load(),all=rows.filter(r=>r.m===current),n=count(all,s);
      side.innerHTML=`<a href="${link(current)}">本图查漏 ${n} / ${all.length} ↗</a>
        <label class="eg-check"><input type="checkbox" id="at-map-hide" ${hide?'checked':''}>隐藏已记</label>`;
    };
    const close=()=>{
      selected=null;box.hidden=true;box.innerHTML='';
      if(mv.focus?.source)mv.setFocus(null);
    };
    function open(r,center=false){
      if(!r||r.m!==current)return;
      selected=r;box.hidden=false;
      box.innerHTML=`<button class="btn sm at-x" aria-label="关闭点位详情">×</button>${detail(r,load())}<a href="${link(current,r.id)}">查漏清单 ↗</a>`;
      const p=mv.markers.find(p=>p.source&&idOf(p.source)===r.id);
      if(p){mv.setFocus(p);if(center)mv.map.schematic?mv.fit():mv.centerOn(p.x,p.z,1.15);}
      X.showTip(null);
    }
    side.onchange=e=>{hide=e.target.checked;close();refresh();};
    box.onclick=e=>{if(e.target.closest('.at-x')){close();refresh();}};
    box.onchange=e=>{
      const b=e.target;if(!selected||!b.dataset.atMark)return;
      if(!mark(selected,b.checked)){b.checked=!b.checked;return;}
      const r=selected;
      if(b.checked&&hide)close();
      sideView();refresh();if(selected)open(r);
    };
    const change=m=>{current=m;close();sideView();};
    const decorate=points=>{
      const s=load();
      const list=[];
      for(const p of points){
        const r=byId.get(idOf(p.source));
        if(!r){list.push(p);continue;}
        if(hide&&checked(r,s)&&r!==selected)continue;
        list.push(marker(r,s,open));
      }
      if(selected&&!list.some(m=>m.source===selected))list.push(marker(selected,s,open));
      return list;
    };
    const jump=r=>{if(r?.m===current){selected=r;refresh();open(r,true);}};
    return {change,decorate,jump,close,open};
  }
  X.atlas={rows,byId,idOf,load,checked,count,mark,link,full,attach};
  const test=(r,k)=>k==='all'||r.type===k||k==='shard'&&!!r.shard||k==='coin'&&r.detail.includes('诺彭硬币');
  function draw(){
    return `<div class="at-top eg-panel">
      <div class="at-tools"><input class="inp" id="at-search" type="search" maxlength="80" placeholder="搜索奖励、地标、区域…" aria-label="查找地图收集点">
      <select class="inp" id="at-map" aria-label="查漏地图"></select>
      <select class="inp" id="at-state" aria-label="点位状态">${Object.entries(stateLabels).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select>
      <button id="at-reset" class="btn sm">重置筛选</button><span id="at-total"></span></div>
      <div class="tabs" id="at-cats"></div></div>
      <div class="at-main"><div id="at-left"><div class="at-overline"><b id="at-name"></b><a id="at-open">互动地图 ↗</a></div>
        <div id="at-canvas"></div><div id="at-detail"></div></div>
        <div id="at-right"><div class="at-overline" id="at-count"></div><div id="at-list"></div><div id="at-pager"></div></div></div>
      <div id="at-undo" role="status"></div>
      <p class="eg-note">记录手册里的 ${rows.length} 个独立位置。始源碎片与异刃强化共用拾取记录，库存仍需另填。地标按平面距离列出，未计算路程或楼层。带条件的点位可能随任务或进度出现，清单不能代表游戏完成率。</p>
      ${G.sources([G.cite('https://xenoblade3.cn/地图收集/潘特拉斯地区','地图收集数据'),'同位置、同奖励的条件点合并计数。旧版独有点单独提示。拉姆达殖民地使用坐标示意图。'])}`;
  }
  function bind(host,d,q){
    const $=s=>host.querySelector(s),mv=new X.MapView($('#at-canvas')),size=24;
    let mapId=I.map[q.m]?.id||'',state=Object.hasOwn(stateLabels,q.show)?q.show:'todo';
    let category=Object.hasOwn(filters,q.kind)?q.kind:'all',text=(q.text||'').slice(0,80);
    let focused=byId.get(q.pin),offset=0,s,all,visible,undo;
    $('#at-search').value=text;$('#at-state').value=state;
    X.onLeave(()=>mv.destroy());
    const sync=()=>{
      const url=link(mapId)+(category!=='all'?'&kind='+category:'')+(state!=='todo'?'&show='+state:'')+(text?'&text='+enc(text):'')+(focused?'&pin='+enc(focused.id):'');
      history.replaceState(history.state,'',url);
    };
    function listing(){
      const list=visible.slice(offset,offset+size),n=visible.length;
      $('#at-list').innerHTML=list.map(r=>`<div class="at-entry ${r===focused?'on':''}">
        <input type="checkbox" aria-label="标记${esc(r.title+' '+coord(r))}" data-at-mark="${r.id}" ${checked(r,s)?'checked':''}>
        <button data-at="${r.id}" aria-pressed="${r===focused}">
          <small><i style="background:${X.MAPSTY[r.type].c}"></i>${r.title}　${esc(I.map[r.m].name.replace(/全域地图$/,''))}${r.note?' · 需核对':''}</small>
          <span>${esc(caption(r))}</span><small>${r.port?'近 '+esc(r.port)+'　':''}${esc(coord(r))}</small>
        </button></div>`).join('')||`<div class="empty">没有匹配点位。<br>可切换状态或重置筛选。</div>`;
      $('#at-count').innerHTML=`<b>找到 ${n} 处</b><span>${n?offset+1+'–'+(offset+list.length):''}</span>`;
      $('#at-pager').innerHTML=n>size?`<button class="btn sm" data-page="-1" ${offset?'':'disabled'}>上一页</button><small>${offset/size+1} / ${Math.ceil(n/size)}</small><button class="btn sm" data-page="1" ${offset+size<n?'':'disabled'}>下一页</button>`:'';
      $('#at-list').scrollTop=0;
      const cell=$('.at-entry.on');if(cell)$('#at-list').scrollTop=Math.max(0,cell.offsetTop-92);
    }
    function highlight(row,center=true){
      focused=row;
      const m=focused?.m||mapId||X.maps[0].id;
      if(mv.map?.id!==m)mv.setMap(m);
      $('#at-name').textContent=I.map[m].name;
      $('#at-open').href=focused?full(focused):X.link.map(m);
      const pins=visible.filter(r=>r.m===m).map(r=>marker(r,s,r=>highlight(r,false)));
      const map=X.markers.locations(m,{rest:1,landmark:1,colony:1,secret:1,area:1});
      mv.setMarkers(map.concat(pins));
      const pin=pins.find(p=>p.source===focused);
      mv.setFocus(pin||null);
      if(pin&&center)mv.map.schematic?mv.fit():mv.centerOn(pin.x,pin.z,1);
      if(!focused)mv.fit();
      $('#at-detail').innerHTML=focused?detail(focused,s):'<small>切换筛选后可在这里查看奖励和坐标。</small>';
      if(focused)offset=Math.floor(visible.indexOf(focused)/size)*size;
      listing();sync();
    }
    function refresh(keep=false,next){
      s=load();
      const word=normalize(text),matches=rows.filter(r=>!word||r.hay.includes(word));
      const scoped=matches.filter(r=>!mapId||r.m===mapId);
      const pass=r=>state==='all'||checked(r,s)===(state==='done');
      const maps=matches.filter(r=>test(r,category)&&pass(r));
      all=scoped.filter(r=>test(r,category));visible=all.filter(pass);
      $('#at-total').textContent='已记 '+count(all,s)+' / '+all.length+' 处';
      $('#at-map').innerHTML=[{id:'',name:'所有地图'},...X.maps].filter(m=>!m.id||rows.some(r=>r.m===m.id)).map(m=>`<option value="${m.id}" ${m.id===mapId?'selected':''}>${esc(m.name.replace(/全域地图$/,' · 全域'))} (${m.id?maps.filter(r=>r.m===m.id).length:maps.length})</option>`).join('');
      const candidates=scoped.filter(pass);
      $('#at-cats').innerHTML=Object.entries(filters).map(([k,n])=>`<button class="${category===k?'on':''}" data-at-cat="${k}" aria-pressed="${category===k}">${n}<small>${candidates.filter(r=>test(r,k)).length}</small></button>`).join('');
      const stay=keep&&visible.includes(focused);
      if(!stay)offset=0;
      highlight(stay?focused:visible.includes(next)?next:visible[0],!stay||!mv.map);
    }
    const message=$('#at-undo');
    host.onchange=e=>{
      const b=e.target,r=byId.get(b.dataset.atMark);
      if(r){
        const prev=checked(r,s);
        if(!mark(r,b.checked)){b.checked=prev;return;}
        undo={r,prev};
        message.innerHTML=`${esc(r.title)} · ${b.checked?'已记':'已取消'} <button class="btn sm" id="at-back">撤销</button>`;
        const i=visible.indexOf(r);refresh(true,visible[i+1]||visible[i-1]);
      }else if(b.id==='at-map'){mapId=b.value;refresh();}
      else if(b.id==='at-state'){state=b.value;refresh(true);}
    };
    host.oninput=e=>{if(e.target.id==='at-search'){text=e.target.value;refresh();}};
    host.onclick=e=>{
      const b=e.target.closest('button');if(!b||b.disabled)return;
      const {at,atCat,page}=b.dataset;
      if(at)highlight(byId.get(at));
      else if(atCat){category=atCat;refresh();}
      else if(page){const target=visible[offset+size*(+page)];if(target)highlight(target);}
      else if(b.id==='at-reset'){mapId=text='';category='all';state='todo';$('#at-search').value='';$('#at-state').value=state;refresh();}
      else if(b.id==='at-back'&&undo){
        if(mark(undo.r,undo.prev)){focused=undo.r;undo=null;message.textContent='';refresh(true);if(focused)highlight(focused);}
      }
    };
    refresh(true);
  }
  G.register('explore',draw,bind);
})();

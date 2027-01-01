/* Shared material recommendations and "当前地图".
   All distances are approximate, using the map's x/z plane, not pathfinding. */
(function(){
  'use strict';
  const X = window.XB3, {store, idx:I, esc, enc} = X;
  const level = () => {
    const v = store.get('grind',null)?.lv;
    const stage = X.builds.stages.find(s=>s.id===X.stage());
    const fallback = X.fr ? 1 : stage?.lv?.match(/Lv\s*(\d+)/)?.[1] || 20;
    return Math.max(1,Math.min(99,Math.floor(+v || +fallback)));
  };
  const setLevel = lv => store.set('grind',{...store.get('grind',{}),lv});
  const delta = () => [-3,0,2].includes(store.get('danger',0)) ? store.get('danger',0) : 0;
  const lvText = lv => 'Lv '+lv[0]+(lv[0]!==lv[1]?'–'+lv[1]:'');
  const inBounds = ([id,x,z])=>{
    const m = I.map[id]; if (!m || !Number.isFinite(x) || !Number.isFinite(z)) return false;
    const a = Math.floor((2*x+m.ox)/(256*m.s))-m.tx, b = Math.floor((2*z+m.oy)/(256*m.s))-m.ty;
    return X.terrain.masks[id]?.[b]?.[a]==='#';
  };
  const unique = e=>!!I.unique[e.h] || e.f==='梅比乌斯';
  const temporary = e=>/～|进行中|未接受|未完成|未持有道具/.test(e.c);
  const enemies = X.enemies.filter(e=>e.pt?.length);
  // Use local field HP as a guard against high-HP story encounters.
  const normal = enemies.filter(e=>e.hp && !unique(e) && !e.el && !e.c);
  const typical = Array.from({length:102},(_,lv)=>{
    const hp=normal.filter(e=>Math.abs(e.lv[0]-lv)<=3).map(e=>e.hp).sort((a,b)=>a-b);
    return hp[Math.floor(hp.length/2)] || Infinity;
  });
  const heavy = e=>e.hp>4*typical[Math.min(101,e.lv[0])];
  const radius=35;
  const bucket=(id,x,z)=>id+':'+x+':'+z;
  let active;
  function context() {
    const lv=level(), extra=delta(), cap=Math.max(1,lv+extra);
    if (active?.lv===lv && active.extra===extra) return active;
    const danger=new Map();
    const reason=e=>{
      if (unique(e)) return '珍稀种或特殊敌人';
      if (temporary(e)) return '限时或任务限定';
      if (!e.lv?.[0] || !e.lv[1]) return '等级未知';
      if (e.lv[1]>cap) return '超过等级上限';
      if (heavy(e)) return '生命值偏高';
      if (e.el && e.lv[1]>lv-3) return '近等级精英风险';
      return '';
    };
    const warn=(id,x,z)=>{
      const key=bucket(id,Math.floor(x/radius),Math.floor(z/radius));
      if (!danger.has(key)) danger.set(key,[]);
      danger.get(key).push([x,z]);
    };
    // Several soldiers can share one encounter marker. Avoid groups close
    // to party strength even if each member separately meets the cap.
    const crowds=new Map();
    for(const e of enemies) if(e.lv[1]>lv-4 && !temporary(e)) for(const [id,x,z] of e.pt) {
      const key=bucket(id,x,z), count=(crowds.get(key)||0)+1;
      crowds.set(key,count);
      if(count===3) warn(id,x,z);
    }
    for (const e of enemies) {
      if (!reason(e) || temporary(e)) continue;
      for (const [id,x,z] of e.pt) warn(id,x,z);
    }
    for (const u of X.unique) for (const p of u.pts||[]) warn(p.m,p.x,p.z);
    const clear=([id,x,z])=>{
      const a=Math.floor(x/radius),b=Math.floor(z/radius);
      for(let i=a-1;i<=a+1;i++) for(let j=b-1;j<=b+1;j++){
        const group=danger.get(bucket(id,i,j));
        if(group?.some(([u,v])=>(x-u)**2+(z-v)**2<=radius**2)) return false;
      }
      return true;
    };
    active={lv,extra,cap,reason,clear,cache:new Map()};
    return active;
  }
  function drops(it,ctx=context()){
    if(!it.d) return [];
    if(ctx.cache.has(it.k)) return ctx.cache.get(it.k);
    const seen=new Set(),rows=[];
    for(const d of it.d){
      const ens=d[1].map(X.enemyOf).filter(Boolean);
      for(const e of ens){
        if(seen.has(e.i)) continue;
        seen.add(e.i);
        const points=(e.pt||[]).filter(inBounds);
        const why=ctx.reason(e);
        const safe=why?[]:points.filter(ctx.clear);
        const block=why || (!points.length?'无有效坐标':!safe.length?'附近有强敌':'');
        const rate=+(e.mt?.find(t=>t[0]===it.k)?.[1]||d[4])||0;
        const toPoint=([m,x,z])=>({m,x,z,label:e.n,sub:lvText(e.lv)+' · '+rate+'%'+(e.el?' · 可精英':'')+(e.c?' · '+e.c:''),href:X.link.enemy(e)});
        rows.push({e,n:e.n,lv:e.lv,rate,ens:[e],pts:(block?points:safe).map(toPoint),block,
          uq:!!I.unique[e.h],rg:[...new Set(points.map(p=>I.map[p[0]].region).concat(e.rg||[]))],
          dist:Math.max(0,e.lv[0]-ctx.lv,ctx.lv-e.lv[1]),mid:Math.abs((e.lv[0]+e.lv[1])/2-ctx.lv)});
      }
    }
    rows.sort((a,b)=>!!a.block-!!b.block || a.dist-b.dist || a.mid-b.mid ||
      a.lv[1]-b.lv[1] || !!a.e.el-!!b.e.el || !!a.e.c-!!b.e.c || b.rate-a.rate || b.pts.length-a.pts.length);
    ctx.cache.set(it.k,rows);
    return rows;
  }
  const best=(it,c)=>drops(it,c).find(d=>!d.block);
  const brief=(it,c)=>{
    const d=best(it,c);
    if(d) return lvText(d.lv)+' '+d.n+' · '+d.rate+'%'+(d.e.el?' · 可精英':'');
    return it.d?.length?'暂无合适的怪物 · 查看全部':'';
  };
  const controls=() => {
    const ctx=context();
    return `<div class="field-ctrl"><label>队伍 Lv <input type="number" class="inp num" aria-label="队伍等级" min="1" max="99" value="${ctx.lv}" data-field-lv></label>
      <select aria-label="素材怪物等级上限" class="inp" data-field-risk>${[[-3,'低至少 3 级'],[0,'不超过同级'],[2,'最多高 2 级']].map(([n,label])=>`<option value="${n}" ${n===ctx.extra?'selected':''}>${label}</option>`).join('')}</select></div>`;
  };
  const bind=(el,update)=>{
    const lv=el.querySelector('[data-field-lv]'), risk=el.querySelector('[data-field-risk]');
    if(!lv || !risk) return;
    lv.onchange=()=>{
      const n=Number(lv.value);
      if(!Number.isInteger(n) || n<1 || n>99){lv.value=level();return;}
      if(n!==level() && setLevel(n)) update();
    };
    risk.onchange=()=>{if(store.set('danger',+risk.value)) update();};
  };
  const sources = {field:'采集',target:'怪物',cache:'宝箱 / 遗物'};
  const chests=new Map();
  for(const o of X.mapcol) {
    if(!['container','relic'].includes(o.type)) continue;
    for(const line of o.tip||[]){
      const [,name,count]=/^(.*?)\s*(?:[x×](\d+))?$/.exec(line)||[];
      const it=I.item[name];
      if(!it) continue;
      if(!chests.has(it.k)) chests.set(it.k,[]);
      chests.get(it.k).push([o.m,o.x,o.z,(o.type==='relic'?'遗物':'物资箱')+' ×'+(count||1)]);
    }
  }
  function index(list, ctx=context()){
    const maps=new Map(X.maps.map(m=>[m.id,new Map()]));
    const pending=Object.keys(list).filter(k=>I.item[k] && !list[k].done && list[k].q>0);
    for(const k of pending) {
      const it=I.item[k],q=list[k].q;
      const add=(kind,m,x,z,label,enemy,rate)=>{
        const group=maps.get(m);
        if(!group) return;
        if(!group.has(k)) group.set(k,{it,q,points:[]});
        group.get(k).points.push({kind,m,x,z,label,enemy,rate,k,q});
      };
      for(const pt of it.g||[]) if(inBounds(pt)&&ctx.clear(pt)) add('field',pt[0],pt[1],pt[2],'采集 '+(pt[3]||''));
      for(const pt of chests.get(k)||[]) if(inBounds(pt)&&ctx.clear(pt)) add('cache',...pt);
      for(const d of drops(it,ctx)) if(!d.block) {
        for(const p of d.pts) add('target',p.m,p.x,p.z,p.sub+' · '+p.label,d.e,d.rate);
      }
    }
    return {pending,maps};
  }
  X.field={level,setLevel,context,controls,bind,drops,best,brief,lvText,index,inBounds};

  X.page('field',{
    title:'当前地图',
    render(el,args){
      const $=sel=>el.querySelector(sel);
      const ctx=context(), data=index(store.get('list',{}),ctx);
      const sorted=[...data.maps].sort((a,b)=>b[1].size-a[1].size);
      const saved=store.get('fieldMap',''),browse=store.get('map','');
      let id=[args[0],saved,data.maps.get(browse)?.size?browse:'',sorted[0]?.[0]].find(k=>data.maps.has(k)) || X.maps[0].id;
      if(id===args[0] && id!==saved) store.set('fieldMap',id);
      let selected='',kind='',cursor=-1,query='', current=[],pins=[],showLandmarks=true;
      const mapOptions=X.maps.map(m=>`<option value="${m.id}" ${id===m.id?'selected':''}>${esc(m.name.replace('全域地图','全域'))} · ${data.maps.get(m.id).size} 种</option>`).join('');
      el.innerHTML=`<div class="field-page">
        <div class="field-bar"><h1>当前地图</h1><select class="inp" aria-label="所在地图" id="field-map">${mapOptions}</select>
        ${controls()}<div class="field-links"><a class="btn sm" id="field-full">互动地图 ↗</a><a class="btn sm" href="#/list">需求清单 →</a></div></div>
        <div class="field-body">
          <aside class="field-sidebar"><div class="field-head">
            <div id="field-count"></div><input class="inp" type="search" id="field-find" aria-label="筛选本图素材" placeholder="搜素材、怪物或清单用途">
            <div id="field-kinds"></div></div>
            <div id="field-items"></div>
            <div class="field-risk">圆圈数字是聚合点位数，点击放大。${X.fr?'扩展剧情单独记录等级。':'等级与「练级推荐」同步。'}避开珍稀种、高危怪物和附近点位。仅供估计，未判断路线、高低差与刷新状态。</div>
          </aside>
          <div class="field-area">
            <div id="field-view"></div>
            <div class="field-legend"><label><input id="field-land" type="checkbox" checked>地标</label>${Object.entries(sources).map(([k,n])=>`<span class="fc-${k}">${n}</span>`).join('')}</div>
            <div id="field-pop"></div>
          </div>
        </div>
      </div>`;
      const mv=new X.MapView($('#field-view'),{field:true});
      X.onLeave(()=>mv.destroy());
      bind(el,()=>X.render());
      const nearest=point=>{
        let closest='',dist=Infinity;
        for(const p of X.markers.locations(id,{landmark:1,colony:1,rest:1,secret:1})){
          const d=(point.x-p.x)**2+(point.z-p.z)**2;
          if(d<dist){closest=p.label;dist=d;}
        }
        return closest;
      };
      const keyOf=p=>[p.m,p.x,p.z].join('/');
      const focus=(n,move=true)=>{
        if(!pins.length) return;
        cursor=(n+pins.length)%pins.length;
        const pin=pins[cursor], place=nearest(pin);
        if(move) mv.centerOn(pin.x,pin.z,Math.max(mv.scale,1.05));
        mv.setFocus(pin);
        $('#field-pop').innerHTML=`<div class="fp-row"><b>${place?'附近 · '+esc(place):esc(I.map[id].name)}</b>
          <div><button class="btn sm" data-cycle="-1" aria-label="上一处">‹</button> ${cursor+1} / ${pins.length} <button class="btn sm" data-cycle="1" aria-label="下一处">›</button> <button class="btn sm" id="field-close" aria-label="关闭点位">×</button></div></div>
          <div class="fp-notes">${pin.entries.map(p=>`<div><a href="${X.link.item(p.k)}">${esc(X.itemLabel(I.item[p.k]))} ×${p.q}</a>
            ${p.enemy?`<a href="${X.link.enemy(p.enemy)}">${esc(p.label)} ↗</a>`:`<span>${esc(p.label)}</span>`}</div>`).join('')}</div>`;
      };
      function clearFocus(){
        cursor=-1; mv.setFocus(null); $('#field-pop').innerHTML='';
      }
      function paint(fit=true){
        const byPos=new Map();
        for(const row of current){
          if(selected && row.it.k!==selected) continue;
          for(const p of row.points){
            const k=keyOf(p);
            if(!byPos.has(k)) byPos.set(k,{x:p.x,z:p.z,kind:p.kind,entries:[]});
            const entries=byPos.get(k).entries;
            if(!entries.some(t=>t.k===p.k && t.label===p.label)) entries.push(p);
          }
        }
        pins=[...byPos.values()];
        const landmarks=showLandmarks?X.markers.locations(id,{landmark:1,colony:1,rest:1,secret:1}):[];
        pins.forEach((pin,i)=>{
          pin.onClick=()=>focus(i,false);
          pin.tip=pin.entries.slice(0,5).map(p=>`<div class="tt-h"><div><b>${esc(X.itemLabel(I.item[p.k]))} ×${p.q}</b><small>${esc(p.label)}</small></div></div>`).join('')+'<div class="tt-f">点击查看附近地标与材料</div>';
        });
        clearFocus();
        mv.setMarkers(landmarks.concat(pins));
        if(fit){mv.userMoved=false;mv._fitPts=selected?pins:null;mv.fit(selected?pins:null);}
        if(selected && pins.length) focus(0,false);
        $('#field-count').innerHTML=`<b>${selected?'已选 1 种':'本图 '+current.length+' 种'}</b> <span>${pins.length} 处 · 清单待收 ${data.pending.length} 种</span>`;
      }
      const usage=store.get('list',{});
      const draw=()=>{
        const all=[...data.maps.get(id).values()];
        const kinds=Object.keys(sources);
        $('#field-kinds').innerHTML=[['','全部'],...kinds.map(k=>[k,k==='cache'?'宝箱':sources[k]])].map(([k,n])=>
          `<button aria-pressed="${k===kind}" data-source="${k}">${n}</button>`).join('');
        current=all.map(a=>({...a,points:a.points.filter(p=>!kind||kind===p.kind)})).filter(a=>a.points.length &&
          (!query || [a.it.n,X.listSrcText(usage[a.it.k]?.src),...a.points.map(p=>p.label)].some(s=>s.includes(query))));
        if(!current.some(a=>a.it.k===selected)) selected='';
        const more=sorted.filter(([k,rows])=>rows.size && k!==id).slice(0,3);
        const position=$('#field-items').scrollTop;
        $('#field-items').innerHTML=current.length?`<button id="field-all" aria-pressed="${!selected}">显示全部点位</button>`+
          current.map(({it,q,points})=>{
            const p=points[0],keys=Object.keys(sources).filter(k=>points.some(t=>t.kind===k));
            return `<div class="field-material ${it.k===selected?'on':''}"><button data-material="${esc(it.k)}" aria-pressed="${it.k===selected}">
              ${X.ico.item(it,29)}<div><b>${esc(it.n)}<em class="gr-r${it.r}">${'◆'.repeat(it.r+1)}</em></b>
              <small>${keys.map(k=>`<span class="fc-${k}">${k==='cache'?'宝箱':sources[k]}</span>`).join(' ')} · ${new Set(points.map(keyOf)).size} 处</small>
              ${p.enemy?`<small>${esc(lvText(p.enemy.lv)+' '+p.enemy.n)} · ${p.rate}%</small>`:''}</div>
              <strong>×${q}</strong></button>
              <a href="${X.link.item(it.k)}" aria-label="查看${esc(it.n)}详情" title="素材详情">↗</a></div>`;
          }).join(''):`<div class="field-empty"><b>${!data.pending.length?'暂时没有待收素材':query||kind?'没有匹配的点位':'本图暂无符合条件的点位'}</b>
          ${query||kind?'<button class="btn sm" id="field-reset">重置筛选</button>':more.length?'<p>其他地图有可收集的素材</p>'+more.map(([k,r])=>`<button class="btn sm" data-go="${k}">${esc(I.map[k].name)} · ${r.size} 种</button>`).join(''):'<p>已勾选收齐的素材会自动隐藏。没有坐标或风险较高的来源请在图鉴查看。</p><a href="#/items">素材图鉴 →</a>'}</div>`;
        $('#field-items').scrollTop=position;
        paint();
      };
      function selectMap(m){
        id=m; $('#field-map').value=m; $('#field-full').href=X.link.map(m);
        mv.setMap(m);selected='';query='';kind='';$('#field-find').value='';
        $('#field-items').scrollTop=0; draw();
      }
      function go(m){
        if(!I.map[m])return;
        store.set('fieldMap',m);
        history.replaceState(history.state,'','#/field/'+m);
        selectMap(m);
      }
      $('#field-map').onchange=e=>go(e.target.value);
      $('#field-find').oninput=e=>{query=e.target.value.trim();selected='';draw();};
      $('#field-land').onchange=e=>{showLandmarks=e.target.checked;paint(false);};
      el.onclick=e=>{
        const b=e.target.closest('button'); if(!b) return;
        const d=b.dataset;
        if('material' in d){selected=selected===d.material?'':d.material;draw();}
        if('source' in d){kind=d.source;selected='';draw();}
        if('cycle' in d) focus(cursor+(+d.cycle));
        if('go' in d) go(d.go);
        if(b.id==='field-close') clearFocus();
        if(b.id==='field-all'){selected='';draw();}
        if(b.id==='field-reset'){selected=kind=query='';$('#field-find').value='';draw();}
      };
      selectMap(id);
    }
  });
})();

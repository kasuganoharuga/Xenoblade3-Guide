(function(){
  'use strict';
  const X=window.XB3;
  if(X.fr)return;
  const {idx:I,store,esc,enc,hunts:H,endgame:G,MAIN6:team}=X,{types,recipes,drops,conditions}=X.endData;
  const {action,linkQ,loc,route,cite,sources}=G;
  const classes=['剑斗士','疾风士','医护铳兵','战术士','重装卫士','破碎士'];
  const idOf=({m,x,z})=>[m,x,z].join('_'), gated=new Set(conditions.map(p=>p.join('_')));
  const url=i=>route('forge')+'&shape='+i;
  const parts=types.map((t,i)=>X.mapcol.filter(p=>p.type==='precious'&&p.tip?.[0]==='不明碎片·'+t).map((p,j)=>({
    ...p,id:idOf(p),label:'始源碎片·'+t+' '+(j+1),kind:'precious',href:url(i),port:H.near(p),gated:gated.has(idOf(p))
  })));
  const points=new Map(parts.flat().map(p=>[p.id,p]));
  const dropMap=new Map();
  const monsters=drops.map((arr,i)=>arr.map(([id,repeat])=>{
    const e=I.enemyId[id],u=I.unique[e.h],row={e,u,i,repeat};
    dropMap.set(id,row);return row;
  }).sort((a,b)=>a.u.max-b.u.max));
  const point=id=>points.get(id);
  const details=I.quest['七名诺彭'].steps[0].det;
  const npcs=details.flatMap((a,i)=>{
    if(!a?.m)return [];
    const label=details[i-1].split('\n').pop().trim(),[x,z]=a.p[0];
    return [{m:a.m,x,z,label,kind:'npc',href:route('forge'),where:a.t,pre:details[i+2].t}];
  });
  const smith=name=>npcs.find(p=>p.label===name);
  function enemyLink(e){
    const row=dropMap.get(e?.i); if(!row)return '';
    return `<a href="${url(row.i)}" class="f-source">始源碎片·${types[row.i]}　首杀必掉${row.repeat?' · 再战 '+row.repeat+'%':''} →</a>`;
  }
  const encounter=u=>{
    const ix=[...new Set(u.members.map(e=>dropMap.get(e.i)?.i).filter(Number.isInteger))];
    return ix.map(i=>`<a href="${url(i)}" class="f-source">碎片·${types[i]}${u.members.some(e=>dropMap.get(e.i)?.i===i&&dropMap.get(e.i).repeat)?' · 再战 5%':''}</a>`).join('');
  };
  const stockValue=v=>Math.max(0,Math.min(999,Math.trunc(Number(v)||0)));
  function load(){
    const v=store.get('forge',{})||{};
    return {stock:types.map((_,i)=>stockValue(v.stock?.[i])),done:v.done||{},skip:v.skip||{},picked:v.picked||{},smiths:v.smiths||{}};
  }
  const sum=a=>a.reduce((n,v)=>n+v,0);
  const cost=names=>types.map((_,i)=>sum(names.map(w=>recipes[w][i])));
  const lack=(w,stock)=>sum(recipes[w].map((v,i)=>Math.max(0,v-stock[i])));
  const enough=(c,s)=>c.every((v,i)=>v<=s[i]);
  // Enumerate all 64 subsets. A feasible group must fit a shared backpack.
  function calc(s){
    const goals=team.filter(w=>!s.done[w]&&!s.skip[w]);
    const need=cost(goals),missing=need.map((v,i)=>Math.max(0,v-s.stock[i]));
    let best=[],alternatives=0;
    for(let mask=1;mask<(1<<goals.length);mask++){
      const choice=goals.filter((_,i)=>mask&(1<<i));
      if(choice.length<best.length||!enough(cost(choice),s.stock))continue;
      if(choice.length>best.length){best=choice;alternatives=0;}else alternatives++;
    }
    return {goals,need,missing,best,alternatives};
  }
  function spend(s,w){
    if(!team.includes(w)||s.done[w]||!enough(recipes[w],s.stock))return null;
    return {...s,stock:s.stock.map((n,i)=>n-recipes[w][i]),done:{...s.done,[w]:1}};
  }
  X.forge={point,smith,parts,npcs,monsters,enemyLink,encounter,load,calc,spend};
  function quest(d,s){
    const q='七名诺彭',active=d.qd[q],prereqs=npcs.map(p=>p.label==='丹造'?X.awake.done(X.awake.byClass['雅姆匠人'],d.s):!!d.qd[p.pre]);
    return `<details class="eg-panel eg-fold f-quest" ${active||d.blades?'':'open'}>
      <summary>解锁强化 · ${q}<small>${active?'任务已完成':'前置 '+prereqs.filter(Boolean).length+'/5　·　已找到 '+npcs.filter(p=>s.smiths[p.label]).length+'/5'}</small></summary>
      <p>第七章完成「终极之船」后，先去森特利吉港找赛门。需要去找的有五位。前置完成后，再去对应地点对话。</p>
      <div class="row">${action(linkQ('终极之船'),(d.qd['终极之船']?'✓ ':'')+'终极之船')}${action(loc('森特利吉港'),'森特利吉港')}${action(linkQ(q),active?'✓ 核对任务记录':'去记录七名诺彭','gold')}</div>
      <div class="f-npcs">${npcs.map((p,j)=>`<div class="f-npc">
        <label class="eg-check" title="记为已找到"><input type="checkbox" data-smith="${p.label}" ${s.smiths[p.label]?'checked':''}>${p.label}</label>
        <span>${esc(p.where)}${j===3?' <strong>带鲁迪同行</strong>':''}</span>
        <a class="${prereqs[j]?'eg-ok':''}" href="${j===4?X.awake.link('雅姆匠人'):linkQ(p.pre)}">${prereqs[j]?'✓ ':'核对 '}${esc(p.pre)}</a>
        ${action(X.link.map(p.m,'smith='+enc(p.label)),'地图')}</div>`).join('')}</div>
      <p>五位找齐后，在休息地交流「七名诺彭」。跟随指引回 9 号殖民地的里克工坊拿终极锻锤，再去都市的机神工房区。</p>
      <div class="row">${action(loc('9号殖民地 集合广场'),'9 号殖民地')}${action(loc('机神工房区'),'都市 · 机神工房区')}</div></details>`;
  }
  const symbols=['<circle cx="10" cy="10" r="7" fill="currentColor"/>','<circle cx="10" cy="10" r="7" stroke-width="3"/>','<path d="M10 2L19 17H1Z"/>','<path d="M2 10L6 3H14L18 10L14 17H6Z"/>','<rect x="3" y="3" width="14" height="14"/>','<rect x="1" y="5" width="18" height="10"/>','<path d="M10 1L18 10L10 19L2 10Z"/>'];
  const icon=i=>`<svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" stroke="currentColor" stroke-width="1.6" fill="none">${symbols[i]}</svg>`;
  function stockTable(s){
    return `<section class="eg-panel"><h2>始源碎片<small>前期名为「不明碎片」 · 六人共用库存</small></h2>
      <p>填入背包现有数量，勾选想强化的角色。强化仅提升本人初始职阶的攻击、暴击和格挡，并改变武器外观。</p>
      <div class="f-table-wrap"><table class="f-table">
        <thead><tr><th>目标 / 职阶</th>${types.map((t,i)=>`<th><button data-shape="${i}" title="查看${t}的来源">${icon(i)}${t}</button></th>`).join('')}<th>记录强化</th></tr></thead>
        <tbody><tr class="f-stock"><th>背包现有</th>${types.map((t,i)=>`<td><input type="number" class="inp" aria-label="始源碎片·${t}库存" data-stock="${i}" min="0" max="999" value="${s.stock[i]}"></td>`).join('')}<td><button class="btn sm" id="f-all">全选未强化</button></td></tr>
        ${team.map((w,j)=>`<tr data-blade="${w}" class="${s.done[w]?'complete':s.skip[w]?'skip':''}">
          <th><label class="eg-check"><input type="checkbox" data-goal="${w}" aria-label="计划强化${w}" ${s.done[w]?'disabled':s.skip[w]?'':'checked'}>${X.avatar(w,26)} ${w}</label><a href="${X.link.cls(classes[j])}">${classes[j]}</a></th>
          ${recipes[w].map(v=>`<td>${v}</td>`).join('')}
          <td><label class="eg-check"><input type="checkbox" data-done="${w}" aria-label="${w}已强化" ${s.done[w]?'checked':''}>已强化</label></td></tr>`).join('')}</tbody>
        <tfoot id="f-totals"></tfoot></table></div>
        <div id="f-recommend"></div><div role="status" id="f-undo"></div>
        <p>「已强化」只补记状态，不扣材料。实际强化后点「强化并扣料」才会扣减手册库存。地图和讨伐记录不会增加库存。</p>
      </section>`;
  }
  function advice(s,a){
    const list=a.goals.slice().sort((w,v)=>lack(w,s.stock)-lack(v,s.stock));
    const first=list[0],missing=sum(a.missing);
    let title;
    if(!first)title=team.every(w=>s.done[w])?'六人的异刃都已强化。':'选中角色后计算共同需要的碎片。';
    else if(!a.best.length)title='距离'+first+'的强化最近，单独还缺 '+lack(first,s.stock)+' 枚。';
    else title='当前库存最多可同时强化 '+a.best.length+' 人，'+(a.alternatives?'例如':'可选')+'「'+a.best.join('、')+'」。';
    return `<div class="f-advice"><b>${esc(title)}</b>
      <span>${a.goals.length?'共选 '+a.goals.length+' 人 · 总需 '+sum(a.need)+' 枚 · '+(missing?'还缺 '+missing+' 枚':'材料已齐'):''}</span></div>
      <div class="row">${list.filter(w=>!lack(w,s.stock)).map(w=>`<button class="btn sm gold" data-spend="${w}">${w} · 强化并扣料</button>`).join('')}</div>`;
  }
  function totals(a){
    const row=(t,arr,flag)=>`<tr><th>${t}</th>${arr.map(v=>`<td class="${flag?(v?'f-missing':'eg-ok'):''}">${flag&&!v?'✓':v}</td>`).join('')}<td>合计 ${sum(arr)}</td></tr>`;
    return row('所选需求',a.need)+row('共同缺口',a.missing,true)+`<tr><th>查找来源</th>${types.map((t,i)=>`<td><button class="btn sm" data-shape="${i}" aria-label="查找${t}">${t}</button></td>`).join('')}<td></td></tr>`;
  }
  function sourcesPane(i,s,d,hide,region){
    const pool=monsters[i],can=m=>!d.uq[m.u.href],todo=pool.filter(can);
    const a=parts[i],left=a.filter(p=>!s.picked[p.id]);
    const list=a.filter(p=>(!hide||!s.picked[p.id])&&(!region||p.region===region));
    const rows=pool.filter(m=>(!hide||can(m))&&(!region||m.u.region===region));
    const drop=({e,u,repeat},farm=false)=>`<div class="f-source-row">
      <span><a href="${X.link.enemy(e)}">${esc(e.n)}</a> <small>Lv ${e.lv[0]} ${u.group?'· '+esc(u.group):''}</small>
      <small>${esc(u.region)} · ${farm?'再战 '+repeat+'%':d.uq[u.href]?'已记录击败':'未记击败'}</small></span>
      ${action(H.mapLink(u,farm),farm?'墓碑':'地图')}</div>`;
    return `<div class="row f-s-head"><h2>查找碎片 · ${types[i]}</h2><label class="eg-check"><input type="checkbox" id="f-hide" ${hide?'checked':''}>仅看未记录</label>
      <select class="inp" id="f-region" aria-label="碎片地区">${['',...X.REGION_ORDER].filter(n=>!n||parts.flat().some(p=>p.region===n)||X.unique.some(u=>u.region===n)).map(n=>`<option value="${esc(n)}" ${n===region?'selected':''}>${esc(n||'全部地区')}</option>`).join('')}</select></div>
      <div class="tabs f-tabs">${types.map((t,j)=>`<button data-shape="${j}" class="${j===i?'on':''}" aria-pressed="${j===i}">${icon(j)}${t}</button>`).join('')}</div>
      <div class="f-repeat"><span><b>可重复获取</b>　其余珍稀种再战不掉这种碎片。持有扩展票时也可在计时挑战商店用 9,000 红水晶换一枚。${i===2?'<a href="'+X.link.chara('格雷')+'">「灰色的冲动」</a>另有一枚。':''}</span>
        ${pool.filter(m=>m.repeat).map(m=>drop(m,true)).join('')}</div>
      <div class="eg-cols f-lists"><div><h3>地图拾取 <small>全域已记 ${a.length-left.length} / ${a.length} · 当前 ${list.length} 处</small></h3>
      <p>标出直线最近的地标或休息地。标记拾取只用于查漏。</p>
      ${list.map(p=>`<div class="f-source-row">
        <label class="eg-check"><input type="checkbox" data-pick="${p.id}" ${s.picked[p.id]?'checked':''}><span>${esc(p.port||I.map[p.m].name)}
        <small>${esc(I.map[p.m].name.replace(/全域地图$/,''))} · ${a.indexOf(p)+1} 号${p.gated?' · 有出现条件，需核对':''}</small></span></label>
        ${action(X.link.map(p.m,'shard='+enc(p.id)),'地图')}</div>`).join('')||'<p>当前筛选下没有拾取点。</p>'}</div>
      <div><h3>首次击败必掉 <small>全域未记 ${todo.length} / ${pool.length} · 当前 ${rows.length} 名</small></h3>
      <p>组队敌人按整场判断，个别掉落请核对背包。点名字可补记讨伐。</p>
      ${rows.map(m=>drop(m)).join('')||'<p>当前筛选下没有首杀目标。</p>'}</div></div>`;
  }
  function draw(d){
    const s=load();
    return `${quest(d,s)}${stockTable(s)}<section class="eg-panel" id="f-sources"></section><div id="f-refs"></div>`;
  }
  function bind(host,d,q){
    const $=sel=>host.querySelector(sel),src=$('#f-sources'),msg=$('#f-undo');
    const valid=/^[0-6]$/.test(q.shape||'');
    let s=load(),shape=valid?+q.shape:calc(s).missing.reduce((a,n,i,t)=>n>t[a]?i:a,0),hide=true,region='',undo=null;
    function paint(){
      const a=calc(s);
      $('#f-totals').innerHTML=totals(a);
      $('#f-recommend').innerHTML=advice(s,a);
      team.forEach(w=>{
        const tr=$(`[data-blade="${w}"]`),b=tr.querySelector('[data-goal]');
        tr.className=s.done[w]?'complete':s.skip[w]?'skip':'';
        tr.querySelector('[data-done]').checked=!!s.done[w];
        b.disabled=!!s.done[w];b.checked=!b.disabled&&!s.skip[w];
        recipes[w].forEach((v,i)=>tr.cells[i+1].classList.toggle('short',b.checked&&v>s.stock[i]));
      });
    }
    function refresh(){
      src.innerHTML=sourcesPane(shape,s,d,hide,region);
      $('#f-refs').innerHTML=sources([cite('https://xenoblade3.cn/特殊事件/异刃强化','强化配方'),
        cite('https://xenoblade3.cn/任务/普通任务/七名诺彭','诺彭与前置'),
        cite('https://xenoblade3.cn/item/'+(16083+shape),'碎片·'+types[shape]+' 掉落'),
        cite('https://xenoblade3.cn/挑战战斗/兑换商店','兑换商店')]);
    }
    function save(n,stockChanged=false){
      if(!store.set('forge',n)){s=load();paint();refresh();return false;}
      if(stockChanged){undo=null;msg.textContent='';}
      s=n;return true;
    }
    const stockSync=()=>host.querySelectorAll('[data-stock]').forEach(b=>{b.value=s.stock[b.dataset.stock];});
    const show=()=>src.scrollIntoView({block:'start'});
    host.oninput=e=>{
      const b=e.target,i=b.dataset.stock;
      if(i===undefined||b.value==='')return;
      const stock=s.stock.slice();stock[i]=stockValue(b.value);
      if(String(stock[i])!==b.value)b.value=stock[i];
      if(!save({...s,stock},true))stockSync();
      paint();
    };
    host.addEventListener('focusout',e=>{const b=e.target,i=b.dataset.stock;if(i!==undefined)b.value=s.stock[i];});
    host.addEventListener('focusin',e=>{if(e.target.hasAttribute('data-stock'))e.target.select();});
    host.onchange=e=>{
      const b=e.target,{pick,smith,goal,done}=b.dataset;
      if(smith){
        if(!save({...s,smiths:{...s.smiths,[smith]:+b.checked}})){b.checked=!b.checked;return;}
        const node=$('.f-quest');node.outerHTML=quest(d,s);$('.f-quest').open=true;
      }else if(goal||done){
        const patch=goal?{skip:{...s.skip,[goal]:+!b.checked}}:{done:{...s.done,[done]:+b.checked}};
        save({...s,...patch},!!done);paint();
      }else if(pick){
        if(save({...s,picked:{...s.picked,[pick]:+b.checked}}))refresh();
      }else if(b.id==='f-hide'){hide=b.checked;refresh();}
      else if(b.id==='f-region'){region=b.value;refresh();}
    };
    host.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      const w=b.dataset.spend,i=b.dataset.shape;
      if(i!==undefined){
        shape=+i;history.replaceState(history.state,'',url(shape));refresh();show();
      }else if(w){
        const n=spend(s,w),before=s;
        if(!n||!save(n,true))return;
        undo=before;msg.innerHTML=`${w}已强化，扣除 ${sum(recipes[w])} 枚。 <button class="btn sm" id="f-back">撤销这次扣料和强化</button>`;
        paint();stockSync();
      }else if(b.id==='f-back'&&undo){
        const current=load();
        if(JSON.stringify([s.stock,s.done])!==JSON.stringify([current.stock,current.done])){msg.textContent='库存或强化记录已变动，请重新核对。';return;}
        if(save({...current,stock:undo.stock,done:undo.done},true)){paint();stockSync();}
      }else if(b.id==='f-all'){save({...s,skip:{}});paint();}
    };
    paint();refresh();
    if(valid)requestAnimationFrame(()=>{if(src.isConnected)show();});
  }
  G.register('forge',draw,bind);
})();

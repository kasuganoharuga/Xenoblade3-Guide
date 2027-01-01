(function(){
  'use strict';
  const X=window.XB3;
  if(X.fr)return;
  const {endgame:G,idx:I,esc,enc,store,awake:aw,questInfo:info}=X;
  const {action,linkQ,route,cite,sources}=G;
  const register='诺彭的名册',special='丢失的石头',caravan=route('side')+'&part=caravan';
  const read=()=>store.get('sideNotes',{})||{};
  const keys=new Set(),points=new Map(),pieces=new Map();
  const plain=a=>a.map(p=>typeof p==='string'?p:p.t||'').join('').trim();
  const id=(t,i)=>t+'#'+i;
  const recorded=(arr,m)=>arr.filter(r=>m[r.key]).length;
  // A topic can have more than one possible speaker for the same fragment.
  function indexPlaces(key,arr,label,kind,href){
    const locations=arr.filter(p=>I.map[p.m]&&Number.isFinite(p.x)&&Number.isFinite(p.z)).map(p=>({
      m:p.m,x:p.x,z:p.z,label,sub:p.npc||p.t||'',kind,href
    }));
    points.set(key,locations);return locations;
  }
  const point=(key,at)=>points.get(key)?.[+at||0];
  const map=(key,i,txt)=>action(X.link.map(point(key,i).m,'note='+enc(key)+'&at='+i),txt);
  for(const [topic,details] of Object.entries(info)){
    const q=X.quests.find(q=>q.info?.includes(topic));
    const group=details.pcs.map(p=>{
      const key=id(topic,p.i);keys.add(key);
      const pts=indexPlaces(key,p.loc||[],topic+' · 碎片 '+p.i,'info',q?linkQ(q.k):route('side'));
      return {topic,key,pts,p};
    });
    pieces.set(topic,group);
  }
  const task=I.quest[register];
  const names='玛米玛 纳琶琶 莫玛玛 祈诺诺 米姆米姆 瑟尔尔 亚卡亚卡 滋托托 苏苏卡 依菈依 萝萝卡 凯赫凯巴 梅梅莫 吉里吉里 乌卡乌卡 海拉芭拉 沃雷沃 塔姆塔姆 葛资葛资'.split(' ');
  const npcPoints=task.steps[0].det.filter(v=>v?.p?.length);
  const fromNpc=v=>({m:v.m,x:v.p[0][0],z:v.p[0][1],t:v.t});
  const handIn=task.cond.flat().find(s=>s?.p);
  indexPlaces('寄送',[fromNpc(handIn)],'希尔吉尔 · 诺彭的名册','quest',caravan);
  const members=names.map((n,i)=>{
    const key='名册#'+n;keys.add(key);
    const options=npcPoints.slice(i,i===names.length-1?undefined:i+1);
    const pts=indexPlaces(key,options.map(fromNpc),n+' · 诺彭的名册','quest',caravan);
    return {key,n,pts,group:options[0].t.split('·')[0],zone:options[0].t.split('·').at(-1)};
  });
  function check(key,title,marks=read()){
    return `<label class="sp-note-ck"><input type="checkbox" data-note="${esc(key)}" ${marks[key]?'checked':''}><span>${esc(title)}</span></label>`;
  }
  function toggle(input,host){
    const key=input.dataset.note,m=read();
    if(!keys.has(key)){input.checked=false;return false;}
    if(input.checked)m[key]=1;else delete m[key];
    if(!store.set('sideNotes',m)){input.checked=!input.checked;return false;}
    for(const box of host.querySelectorAll('[data-note]'))if(box.dataset.note===key)box.checked=input.checked;
    return true;
  }
  const caravanLink=()=>`<div class="row">${action(caravan,'逐个核对商队 · '+recorded(members,read())+'/19','gold')}</div>`;
  const group=q=>(q.info||[]).flatMap(t=>pieces.get(t)||[]);
  // Only explicit, affirmative requirements. Never infer completion from a
  // later quest, a nearby NPC or an unrecorded negative condition.
  function prerequisites(q,d){
    const list=new Map();
    function add(n,url,ok,source,kind){
      if(!ok&&n&&n!==q.k&&!list.has(n))list.set(n,{n,url,source,kind});
    }
    function inspect(items,source){
      for(const v of items){
        if(!v?.l)continue;
        const n=v.l.split('/').at(-1);
        if(v.l.startsWith('任务/普通任务/')&&I.quest[n])
          add(n,linkQ(n),d.qd[n],source,'quest');
        if(v.l.startsWith('任务/英雄任务/')){
          const w=aw.rows.find(w=>w.name===n),h=X.heroq.find(h=>h.join===n);
          if(w)add(n,aw.link(w.key),aw.done(w,d.s),source,'wake');
          else if(h)add(n,X.link.chara(h.hero),d.s.team[h.cls],source,'hero');
        }
      }
    }
    for(const c of q.cond||[])if(/^完成任务\s/.test(plain(c)))inspect(c,'任务');
    for(const {p} of group(q)){
      for(const c of p.cond||[]){
        const t=plain(c);
        if(/已完成/.test(t)&&!/未完成|未进行|或者|或是/.test(t))inspect(c,'情报');
      }
    }
    return [...list.values()];
  }
  function tasks(d){
    return X.quests.filter(q=>q.ch!==8||d.done).map(q=>{
      const pc=group(q),needs=prerequisites(q,d),done=!!d.qd[q.k],future=q.ch>d.ch;
      return {q,pc,needs,done,future,order:!!q.miss,unknown:!q.ch,
        hay:[q.k,q.rg,q.grp,...(q.hero||[]),...(q.info||[]),...needs.map(a=>a.n),...pc.map(a=>a.p.npc)].join(' ').toLowerCase()};
    });
  }
  X.sidePlan={point,members,keys,check,toggle,caravanLink,read,group,recorded,prerequisites,tasks,common};
  const where=p=>p.sub||I.map[p.m].name;
  const landmarks=new WeakMap();
  const near=p=>{if(!landmarks.has(p))landmarks.set(p,X.hunts.near(p));return landmarks.get(p);};
  const rule=(t)=>`<span class="sp-rule">${esc(t)}</span>`;
  const n=(list,test)=>list.filter(test).length;
  function common(rows){
    const byName=new Map();
    for(const r of rows)for(const a of r.needs){
      if(!byName.has(a.n))byName.set(a.n,{...a,used:[]});
      const list=byName.get(a.n).used;
      if(!list.includes(r.q.k))list.push(r.q.k);
    }
    return [...byName.values()].filter(a=>a.used.length>1).sort((a,b)=>b.used.length-a.used.length);
  }
  const body=(d,unused,q)=>{
    const name=q.part==='caravan',record=read();
    return `<div class="sp-top"><div class="tr-nav">
        <a href="${route('side')}" ${name?'':'aria-current="page"'}>任务与情报</a>
        <a href="${caravan}" ${name?'aria-current="page"':''}>诺彭的名册 <small id="sp-progress">${recorded(members,record)} / ${members.length}</small></a>
      </div>${action('#/quests?st=todo','支线任务清单')}</div>
      <div id="sp-body"></div>`;
  };
  function ledger(host,d,visit){
    const m=read(),other=members.at(-1);
    const explain=d.ch>=6?'第六章起去安格努斯主堡。':'第五章在多人牢房区域，之后位置会变。';
    host.innerHTML=`<section class="eg-panel sp-intro">
      <h2>商队成员<small>${d.qd[register]?'支线已记完成':'逐个核对 · 同一成员只算一次'}</small></h2>
      <p>在丘陵的锈毁铁巨神找希尔吉尔接任务。逐人交谈，检查名册，最后回去报告。途中碰到葛资葛资时注意「丢失的石头」。${explain}商队成员可能换营地，位置供找人时参考。</p>
      <div class="row">${map('寄送',0,'希尔吉尔 · 接取与交付')}${action(linkQ(special),(d.qd[special]?'✓ ':'')+special)}${action(linkQ(register),'查看任务与奖励')}
        <label class="eg-check"><input id="sp-hide" type="checkbox">隐藏已核对</label></div></section>
      <div id="sp-caravan">${[...new Set(members.map(r=>r.group))].map(region=>{
        const list=members.filter(r=>r.group===region);
        return `<section class="eg-panel sp-region"><h2>${esc(region)}<small></small></h2>
        ${list.map(r=>`<div class="sp-place">
          ${check(r.key,r.n,m)}
          <span>${r===other?'按所在章节选地点':esc(r.zone)}</span>
          <div>${r.pts.map((p,i)=>map(r.key,i,r===other?(i?'第六章起 · 集会区':'第五章 · 牢房'):'地图')).join('')}</div></div>`).join('')}
          </section>`;
      }).join('')}</div><p id="sp-left" role="status"></p>
      ${sources([cite('https://xenoblade3.cn/任务/普通任务/诺彭的名册','任务与位置'),cite('https://www.gamersky.com/handbook/202207/1504333.shtml','商队地点核对'),'这里记录与成员交谈的情况。不会自动勾选整项任务。'])}`;
    const hide=host.querySelector('#sp-hide');
    hide.checked=!!visit?.hide;
    X.rememberVisit(()=>({hide:hide.checked}));
    function count(){
      const all=host.querySelectorAll('[data-note]'),got=[...all].filter(a=>a.checked).length;
      document.getElementById('sp-progress').textContent=got+' / '+all.length;
      for(const box of host.querySelectorAll('.sp-region')){
        const list=[...box.querySelectorAll('input')],done=n(list,a=>a.checked);
        box.querySelector('small').textContent=done+' / '+list.length;
        for(const a of list)a.closest('.sp-place').hidden=hide.checked&&a.checked;
        box.hidden=hide.checked&&done===list.length;
      }
      const note=host.querySelector('#sp-left');
      note.textContent=got===all.length?(d.qd[register]?'商队和任务均已记完。':'商队成员已核对完。回希尔吉尔处确认交付，再去支线页补记。'):`还有 ${all.length-got} 名未核对。`;
    }
    host.onchange=e=>{
      const box=e.target.closest('[data-note]');
      if(box)toggle(box,host);
      count();
    };
    count();
  }
  function fragment(r,m){
    const {key,p,pts}=r;
    const who=p.npc||(/剧情事件/.test(p.how||'')?'剧情事件':pts.length?'听取对话':'核对任务条件');
    const place=pts[0]&&(near(pts[0])||I.map[pts[0].m].name);
    return `<div class="sp-piece">
      ${check(key,'碎片 '+p.i,m)}
      <span>${esc(who)}${place?`<small>${esc(place)}</small>`:''}</span>
      <div>${pts.map((v,j)=>`<a href="${X.link.map(v.m,'note='+enc(key)+'&at='+j)}" title="${esc([I.map[v.m].name,where(v),near(v)].filter(Boolean).join(' · '))}">地图${pts.length>1?' '+(j+1):''} ↗</a>`).join(' ')||'<small>无坐标</small>'}</div>
    </div>`;
  }
  function questCard(r,m){
    const {q,pc,needs,done}=r;
    const topic=pc[0]?.topic,total=pc.length;
    return `<article class="eg-panel sp-task" data-side="${esc(q.k)}">
      <div class="sp-title"><h3><a href="${linkQ(q.k)}">${esc(q.n)} ↗</a></h3>
        ${done?'<b class="eg-ok">✓ 已完成</b>':q.miss?rule('注意任务顺序'):q.ch===8?rule('通关后'):q.ch?`<small>第 ${q.ch} 章起</small>`:'<small>章节待核对</small>'}</div>
      <p>${esc([q.rg,q.grp,q.lv?'Lv '+q.lv:''].filter(Boolean).join(' · '))}${q.hero?.length?'　同行 '+q.hero.map(h=>`<a href="${X.link.chara(h)}">${esc(h)}</a>`).join('、'):''}</p>
      ${!done&&needs.length?`<div class="sp-needs">待核对 ${needs.map(a=>`<a href="${a.url}" title="${a.source}所需的前置">${esc(a.n)} ↗</a>`).join(' ')}</div>`:''}
      ${q.k===register?caravanLink():''}
      ${topic?`<div class="sp-topic"><span>交流 · ${esc(topic)}</span><small>${recorded(pc,m)} / ${total}</small></div>
        ${pc.map(a=>fragment(a,m)).join('')}
        <small>在${esc(info[topic].place||'休息地点')}交流${info[topic].source?'　'+cite(info[topic].source,'情报出处'):''}</small>`:
        `<div class="sp-summary">${esc((q.cond||[]).map(plain).filter(t=>!/^必要英雄/.test(t)).slice(0,2).join(' · ')||'领取时机请在游戏内核对。')}</div>`}
      <div class="sp-bottom">${action(linkQ(q.k),'步骤、奖励与记录 →')}${q.k==='七名诺彭'?action(route('forge'),'强化路线'):q.k==='最后的齿轮'?action('#/tor','建造进度'):''}</div>
    </article>`;
  }
  function bind(view,d,q,visit){
    const host=view.querySelector('#sp-body');
    if(q.part==='caravan')return ledger(host,d,visit);
    const all=tasks(d),open=all.filter(r=>!r.done&&!r.future),links=common(open);
    const filters=[
      ['todo','当前待核对',open],
      ['pre','有前置未记',open.filter(r=>r.needs.length)],
      ['info','需要情报',open.filter(r=>r.pc.length)],
      ['hero','指定同行',open.filter(r=>r.q.hero?.length)],
      ['order','注意顺序',open.filter(r=>r.order)],
      ['unknown','章节不明',open.filter(r=>r.unknown)],
      ['done','已完成',all.filter(r=>r.done)]
    ];
    let filter=filters.some(a=>a[0]===q.filter)?q.filter:'todo',word='';
    if(visit)({word,filter}=visit);
    X.rememberVisit(()=>({word,filter}));
    host.innerHTML=`<section class="eg-panel sp-intro">
      <h2>从未完成的支线找线索<small>按当前手册记录</small></h2>
      <p>待核对包含已到章节和章节不明的任务。这里只列明确要求完成的部分前置，领取时另看时间、同行和剧情条件。勾选情报不代替休息地交流，也不会勾选整项任务。</p>
      <div class="row"><input class="inp" type="search" maxlength="64" id="sp-search" aria-label="查找支线、英雄或情报" placeholder="任务、英雄、情报或人物" value="${esc(word)}">
        <span id="sp-count"></span>${action(caravan,'核对商队名册')}${!d.done?'<small>通关后任务暂时隐藏</small>':''}</div>
      ${links.length?`<div class="sp-route"><span>多项任务共用的前置</span>${links.slice(0,4).map(a=>`<a href="${a.url}" title="关联任务 · ${esc(a.used.join('、'))}">${esc(a.n)} · ${a.used.length} 项 ↗</a>`).join('')}</div>`:''}</section>
      <div class="tabs" id="sp-tabs"></div><div id="sp-grid"></div>`;
    const $=s=>host.querySelector(s);
    function render(){
      const m=read(),kw=word.trim().toLowerCase();
      const result=filters.map(([k,t,rows])=>[k,t,rows.filter(r=>!kw||r.hay.includes(kw))]);
      $('#sp-tabs').innerHTML=result.map(([k,t,rows])=>`<button data-side-filter="${k}" aria-pressed="${k===filter}" class="${k===filter?'on':''}">${t}<small>${rows.length}</small></button>`).join('');
      const rows=result.find(a=>a[0]===filter)[2];
      rows.sort((a,b)=>Number(b.order)-Number(a.order)||a.needs.length-b.needs.length||Number(a.unknown)-Number(b.unknown)||a.q.i-b.q.i);
      $('#sp-grid').innerHTML=rows.map(r=>questCard(r,m)).join('')||X.ui.empty(kw?'没有匹配的任务，试试更短的关键词。':'这一组没有待核对的项目。');
      count();
    }
    function count(){
      const cards=[...host.querySelectorAll('.sp-task')];
      let total=0,have=0;
      for(const card of cards){
        const values=[...card.querySelectorAll('[data-note]')],num=n(values,b=>b.checked);
        if(!values.length)continue;
        const node=card.querySelector('.sp-topic small');
        node.textContent=num+' / '+values.length;
        node.classList.toggle('eg-ok',num===values.length);
        total+=values.length;have+=num;
      }
      $('#sp-count').textContent=cards.length+' 项任务'+(total?'　碎片已记 '+have+' / '+total:'');
    }
    $('#sp-grid').onchange=e=>{
      const box=e.target.closest('[data-note]');
      if(box){toggle(box,host);count();}
    };
    $('#sp-tabs').onclick=e=>{
      const b=e.target.closest('button[data-side-filter]');
      if(b){filter=b.dataset.sideFilter;render();}
    };
    $('#sp-search').oninput=e=>{word=e.target.value;render();};
    render();
  }
  G.register('side',body,bind);
})();

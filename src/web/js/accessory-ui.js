/* Collection, per-grade editing, and sale advice share one campaign ledger. */
(function(){
  'use strict';
  const X=window.XB3,{esc,enc,idx:I,accessories:A}=X,{catalog,byName,types}=A;
  const primary='鲜红头带 破防别针 陶瓷腰带 豪杰护肩 纤维绷带 手足徽章 量子围巾 回忆吊坠 钛制护颊 白金方块 碳素手套 睿智头冠 急救头巾 清净首饰 纤维腰带 疾风手环 传说咬咬 钛制支援器 坚固弱点护具 幻鸟羽饰 赛勒斯足铠 蓝宝石腰带 心眼头带 纳米手套'.split(' ');
  const recommended=new Set([...primary,...Object.values(X.classrec.cls).flatMap(c=>(c.acc||[]).map(X.accName))]);
  const families=new Set([...A.used,...[...recommended].map(A.group)]);
  const list=catalog.slice().sort((a,b)=>{
    const index=x=>primary.includes(x.n)?primary.indexOf(x.n):1000+Number(!recommended.has(x.n))*1000+x.id;
    return index(a)-index(b);
  });
  const stepper=(n,count)=>`<div class="ac-qty">
    <button data-step="-1" aria-label="减少${esc(n)}" ${!count?'disabled':''}>−</button>
    <input type="number" aria-label="${esc(n)}持有数量" min="0" max="${A.maxQty}" step="1" inputmode="numeric" value="${count}">
    <button data-step="1" aria-label="增加${esc(n)}" ${count>=A.maxQty?'disabled':''}>＋</button></div>`;
  const star=(v)=>`<span class="ac-rarity s${v}" aria-label="${v} 钻">${'◆'.repeat(v)}</span>`;
  const link=(h,t)=>h?`<a href="${esc(h)}">${esc(t)} ↗</a>`:esc(t);
  function badge(){
    const b=document.querySelector('#ac-badge'),d=A.state().distinct;
    if(b)b.textContent=d?d+' / '+catalog.length:'';
  }
  function points(t){
    const a=t.a;
    const pts=a[0]==='air'?a.slice(5):['box','relic'].includes(a[0])?[a.slice(2,5)]:a[0]==='legacy'?[a.slice(3,6)]:[];
    return pts.map(([m,x,z])=>({m,x,z})).filter(p=>I.map[p.m]&&Number.isFinite(p.x)&&Number.isFinite(p.z));
  }
  Object.assign(A,{points,badge});
  const rangeText=item=>{
    const first=item.variants[0].fx,last=item.best.fx;
    if(first===last)return first;
    const pattern=/\d+(?:\.\d+)?/g;
    if(first.replace(pattern,'#')!==last.replace(pattern,'#'))return first;
    const numbers=last.match(pattern)||[];let i=0;
    return first.replace(pattern,n=>{const hi=numbers[i++];return n===hi?n:n+'–'+hi;});
  };
  const nearby=new Map();
  function findEnemy(range){
    const c=X.field.context(),key=c.lv+'/'+c.cap+'/'+range;
    if(nearby.has(key))return nearby.get(key);
    const [lo,hi]=range.split('-').map(Number);
    const best=X.enemies.filter(e=>e.pt?.length&&e.lv[0]>=lo&&e.lv[1]<=(hi||lo)&&!e.c&&!e.el&&!c.reason(e)&&
      e.pt.some(pt=>X.field.inBounds(pt)&&c.clear(pt))).sort((a,b)=>Math.abs(a.lv[1]-c.lv)-Math.abs(b.lv[1]-c.lv))[0];
    nearby.set(key,best);
    return best;
  }
  function source(item,t){
    const {a,kind:k}=t,ctx=X.field.context();
    let title='',note='',warn='';
    const [pt]=points(t);
    const map=pt&&X.link.map(pt.m,'acc='+enc(item.n)+'&at='+item.sources.indexOf(t));
    const stage=X.challengeStages?.find(g=>g.name===a[1]);
    switch(k){
      case 'shop':
        title=esc(a[1]);note=esc(a[2])+(a[3]?' · '+(/Flag#/.test(a[3])?'需满足商店解锁条件':esc(a[3])):'');break;
      case 'enemy':{
        const e=I.enemyId[a[1]],lv=+a[3];
        title=link(e&&X.link.enemy(e),a[2]+'　Lv '+a[3]);
        note=esc([e?.rg?.join('、'),a[4]].filter(Boolean).join(' · '));
        if(lv>ctx.cap)warn='高于设定上限';else if(e&&I.unique[e.h])warn='珍稀种';break;
      }
      case 'drop':{
        const e=findEnemy(a[1]);
        title='Lv '+esc(a[1].replace('-','–'))+' 敌人';
        note='掉落池内占比　普通 '+esc(a[2])+'　幸运种 '+esc(a[3])+
          (e?'<br>同等级区间可找 '+link(X.link.enemy(e),e.n+' Lv '+e.lv[0])+'，以实际掉落表为准。':'');
        if(parseInt(a[1])>ctx.cap)warn='高于设定上限';break;
      }
      case 'legacy':title=link(map,a[2]);note='调查遗产 · '+esc(I.map[a[3]]?.name||'');break;
      case 'quest':{
        const q=X.quests.find(r=>r.k===a[1]||r.n===a[1]);
        title=link(q&&'#/quests?k='+enc(q.k),a[1]);
        note=esc((a.length===4?'分支 '+a[2]+' · ':'')+'完成后获得 '+a.at(-1)+' 件');break;
      }
      case 'battle':title=link(stage&&'#/challenge?id='+stage.id,a[1]);note='等级上限 '+a[2]+' · 首次达到 A 以上';break;
      case 'red':case 'blue':title=link('#/challenge?id='+(k==='blue'?20:1),'挑战之地 · '+(k==='blue'?'蓝色':'红色')+'兑换处');
        note=a[1].toLocaleString('en-US')+(k==='blue'?' 蓝水晶':' 红水晶')+' · 商品随进度开放';break;
      case 'arch':title=link('#/challenge','诺彭大仙人');note='任意难度下，前 18 个计时挑战和 3 个大魔境全部拿到 S。';break;
      case 'plus':title=link('#/challenge','诺彭大仙人');note='已领取花扇子后，在新周目再次达成前 18 关与 3 个大魔境全 S。';break;
      case 'biter':{
        const boss=X.unique.find(u=>u.name==='惨烈龙尼尔兹宾忒');
        title=link(boss&&X.link.map('ma07a_03','u='+enc(boss.href)),'莫尔克纳大森林下层 · 惨烈龙附近');
        note='绕过惨烈龙，到洞窟深处攀墙拾取。地图标的是龙的位置。';warn='附近有 Lv 105 珍稀种';break;
      }
      case 'box':case 'relic':title=link(map,I.map[a[2]]?.name||a[1]);
        note=esc(a[1])+' · '+a[5]+' 件'+(pt?'　地图定位':'');break;
      case 'chest':title=esc(a[2]);note='箱号 '+esc(a[1].replace('tbox_',''))+' · '+a[3]+' 件';break;
      case 'air':title=link(map,a[2]+' · 空投 '+a[1].replace('sdropping_',''));
        note='首次 '+esc(a[3])+'　之后 '+esc(a[4]);break;
      case 'card':title=esc(a[2]);note='提交卡片 '+esc(a[1].replace('ITM_CLP_',''))+' · '+a[3]+' 件';break;
    }
    return `<div class="ac-src" data-source="${k}"><div>${star(t.stars)}<small>${types[k]}</small></div>
    <div><b>${title}</b>${warn?'<em>'+warn+'</em>':''}<p>${note}</p></div></div>`;
  }
  function grading(item,s,allocate){
    const {n,variants}=item,{grades,pending,total}=A.split(s,item),single=variants.length===1;
    const rows=variants.map(v=>{
      const r=v.stars,c=grades[r]||0,limit=c+(allocate?pending:A.maxQty-total);
      return `<div class="ac-effect" data-grade="${r}">${star(r)}<span class="ac-stat">${esc(v.fx)}${v.src.length?'':'<small>当前篇章暂未查到此档来源</small>'}</span>
        <div class="ac-grade-buttons"><div class="ac-qty">
          <button data-delta="-1" aria-label="减少${r}钻" ${c?'':'disabled'}>−</button>
          <input type="number" min="0" max="${limit}" step="1" inputmode="numeric" aria-label="${esc(n)}${r}钻数量" value="${c}">
          <button data-delta="1" aria-label="增加${r}钻" ${c>=limit?'disabled':''}>＋</button></div>
          ${allocate?`<button class="ac-fill" title="把待分档的余量全分到${r}钻" data-fill ${pending?'':'disabled'}>填余</button>`:''}</div></div>`;
    }).join('');
    return `<h3>稀有度与效果 <small id="ac-pending"></small></h3>
      ${single?'':`<div class="ac-adjust"><div class="ac-seg">
        <button data-action="split" aria-pressed="${allocate}">分配已有</button><button data-action="add" aria-pressed="${!allocate}">增减库存</button></div>
        <span>${allocate?'总数不变，减回待分档':'改动同步计入总数'}</span></div>`}
      <div class="ac-grades">${rows}</div>`;
  }
  function panel(r,selling){
    if(!r)return '';
    const {n,item,total,kind,cap,keep,amount,above,reason,blocked,locked,cuts,unused,special,repeat,situational,resist,known,unsorted,temporary}=r;
    const main=kind==='sell',optional=kind==='review';
    const label=!total?'尚未收集':main?'可卖 '+amount+' 件':optional&&amount?'可酌情卖 '+amount+' 件':'保留 '+total+' 件';
    const detail=optional?'手册配装未用':reason;
    const notes=[];
    if(resist){
      const link=resist.name===n?esc(n):A.link(resist.name);
      notes.push(esc(resist.type)+'抗性目标为 '+link+' '+A.gradeText(resist.star)+' × '+cap+
        '（'+esc(resist.fx)+'）。最高档已确认 '+known+' 件'+(unsorted?'，另有 '+unsorted+' 件待确认':'')+'。');
      if(resist.name!==n)notes.push('只有「'+esc(resist.name)+'」的低档能补位。');
      else if(temporary&&!locked&&!blocked){
        const held=r.lots.filter(l=>l.star<resist.star).reverse().map(l=>{
          const count=l.qty-(cuts.find(c=>c.star===l.star)?.qty||0);
          return count?A.gradeText(l.star)+' × '+count:'';
        }).filter(Boolean);
        notes.push('暂留同名低档 '+temporary+' 件（'+held.join('、')+'），后续优先替换最低档。');
      }else if(unsorted)notes.push('同名低档可先补位，分档后按稀有度从高到低留用。');
    }
    if(locked)notes.push('已锁定，此饰品不参与清理。');
    else if(item.blocked)notes.push('当前篇章的资料标为不可出售。');
    else if(item.event)notes.push('活动限定，建议保留。');
    else if(!resist){
      if(above.length)notes.push('同效果更强的库存有 '+above.map(t=>A.link(t.n)+' × '+t.total).join('、')+'。');
      if(main){
        notes.push(above.length?'按效果从高到低合计留 '+cap+' 件。':'同名已有 '+total+' 件，超出预留 '+(total-cap)+' 件。');
      }else if(optional){
        notes.push('职阶、幸运七、灵魂骇客和挑战配装均未选用这类效果。'+
          (!repeat?'再次获取不易，至少留一件。':situational?'特定战斗可能有用，按需保留。':keep?'有同类替代关系，建议留一件备用。':'不打算用这个效果时可清理。'));
      }else if(special)notes.push('练级或特殊打法可能用到，默认仅清理多余件数。');
      else if(unused)notes.push('按自定义保留数留用。');
      else if(!X.fr)notes.push('属于手册配装候选，当前数量在保留范围内。');
      else notes.push('当前数量在保留范围内。');
    }
    const breakdown=cuts.map(x=>(!x.star&&keep?'待分档中选低档':A.gradeText(x.star))+' × '+x.qty).join('　');
    return `<div class="ac-card ${kind}">
      <div class="ac-verdict"><b>${label}${amount?' · 留 '+keep+' 件':''}</b><span>${detail}</span>
        ${blocked||!total?'':`<button class="ac-text" id="ac-lock" aria-pressed="${locked}">${locked?'取消锁定':'锁定保留'}</button>`}</div>
      <p>${notes.join('')}</p>
      ${amount?`<div class="ac-cuts">${breakdown?'卖出顺序　'+breakdown:'先挑低档卖。分完稀有度后可查看各档件数。'}</div>`:''}
      <div class="ac-keep">${resist?`<span>${resist.name===n?'同名合计留 6 件，优先高档':'仅保留「'+esc(resist.name)+'」'}</span>`:`<label>同效果合计留 <select id="ac-cap" aria-label="同效果保留件数">${[1,2,3,4,5,6].map(i=>`<option value="${i}" ${i===cap?'selected':''}>${i}${i===3?' · 默认':''}</option>`).join('')}</select> 件</label>`}
        ${selling&&A.canRecord(r)?`<button class="btn sm" id="ac-sold" title="已在游戏内卖出后，按建议扣减手册库存">已卖 ${amount} 件，更新记录</button>`:''}</div>
    </div>`;
  }
  function details(item,s,filter,allocate){
    if(!item)return '<div class="ac-idle">没有匹配的饰品。可以换个关键词，或清除筛选条件。</div>';
    const total=s.counts[item.n]||0;
    const weight=t=>t.kind==='enemy'&&+t.a[3]>X.field.context().cap?3:t.kind==='drop'?2:1;
    const sources=item.sources.filter(t=>!filter||t.group===filter).sort((a,b)=>weight(a)-weight(b));
    const refs=item.variants.map(v=>`<a target="_blank" rel="noopener" href="https://xenoblade3.cn/item/${v.id}">${v.stars} 钻资料 ↗</a>`).join('　');
    return `<header><div class="ac-medal"><span class="acc-ic s${item.best.stars}"></span></div>
      <div><small>饰品图鉴　/　${X.fr?'崭新的未来':'本篇'}</small><h2>${esc(item.n)}</h2></div>
      <div class="ac-have" data-have>${total?'持有 '+total+' 件':'未拥有'}</div></header>
      <section id="ac-edit">${grading(item,s,allocate)}</section>
      <section id="ac-advice"></section>
      <section><h3>获取方式 <small>${filter?'已按来源筛选 · ':''}${sources.length} 条</small>${filter?'<button class="ac-text" data-clear-type>查看全部</button>':''}</h3>
        ${sources.map(t=>source(item,t)).join('')}
      </section><footer>${refs}
      ${sources.some(t=>t.kind==='drop')?'<p>掉落池内占比只在触发饰品掉落后计算，并非每次击杀的概率。</p>':''}
      </footer>`;
  }
  X.page('accessories',{title:'饰品收集',render(el,args,q){
    const groups=[['','全部来源'],['shop','商店'],['enemy','敌人掉落'],['loc','宝箱与探索'],['quest','任务与卡片']];
    if(!X.fr)groups.push(['challenge','挑战之地']);
    const modes=[['all','全部'],['have','已拥有'],['lack','未拥有'],['pending','待分档'],['use','配装常用']];
    const saleModes=[['sell','可卖'],['resist','抗性'],...(X.fr?[]:[['review','配装未用']]),['keep','保留']];
    let name=byName.has(q.item)?q.item:'',mode=[...modes,...saleModes].some(([k])=>k===q.show)?q.show:'all',
      filter=groups.some(([k])=>k===q.from)?q.from:'',kw=q.q||'';
    let s=A.state(),undo=null,current=[];
    el.innerHTML=`<div class="ac-head"><h1>饰品收集</h1>
      <div class="ac-seg"><button id="ac-book">收集清单</button><button id="ac-sell">卖出建议 <span></span></button></div><div id="ac-totals"></div>
      <button class="btn sm" id="ac-undo" hidden>撤销</button>${X.fr?'':'<button id="ac-mode" role="switch" aria-label="按库存配装"><i></i>按库存配装</button>'}</div>
      <div class="ac-intro"><span id="ac-status" aria-live="polite"></span>${X.fr?'':'<a href="#/challenge">查看挑战配装 ↗</a>'}</div>
      <div class="ac-work">
        <section class="ac-list"><div class="ac-filters"><div>
          <input id="ac-find" class="inp" type="search" placeholder="搜索名称、效果、敌人或地点" aria-label="查找饰品" value="${esc(kw)}">
          <select class="inp" id="ac-from" aria-label="筛选获取方式">${groups.map(([k,n])=>`<option value="${k}" ${filter===k?'selected':''}>${n}</option>`).join('')}</select>
        </div><div id="ac-tabs"></div></div>
        <div class="ac-table-head"><span id="ac-count"></span><span>持有数量</span></div>
        <div id="ac-list"></div></section>
        <aside id="ac-info" aria-label="饰品详情"></aside>
      </div>
      <details class="ac-help"><summary>记录方法与资料来源</summary>
      <p>左侧登记总数，包含已装备的件数。增加时先记为待分档，减少时先减待分档，再从最低档扣起。仅有一档的饰品自动归档。按 Enter 跳到下一行，支持撤销最近一次修改。</p>
      <p>右侧「分配已有」不会改变总数，加号将待分档移入这一档，减号移回，填余可一次分配全部剩余件数。「增减库存」直接改变该档和总数。${X.fr?'本篇与扩展剧情分开保存。':'按库存配装会优先分配强效档位。待分档按保底数值估算，同一人不重复装备同效果。推荐不会扣库存。'}</p>
      <p>同效果默认合计留 3 件，可改为 1 至 6 件。上位替代只算已拥有且数值确定更强的饰品。每种抗性以图鉴最强饰品的最高档 6 件为目标。没集齐时，同名低档先补位，同名合计超过 6 件才从最低档卖起。同效果的其他低级饰品不留。锁定和不可出售的饰品受保护。${X.fr?'':'「配装未用」对照所有职阶、幸运七、灵魂骇客和挑战配装的候选效果，特殊用途另行保留。'}</p>
      <p>手册无法读取游戏背包。请先在游戏内确认已装备、收藏和实际效果。只有手动修改数量或点「已卖」才会更新库存。<a href="https://xenobladedata.github.io/xb3_200_dlc4/ITM_Accessory.html" target="_blank" rel="noopener">交易限制数据 ↗</a></p>
      <p>资料取自 <a href="https://xenoblade3.cn/饰品" target="_blank" rel="noopener">送行者的收集手册</a> 和各饰品条目。${X.fr?'':'挑战补充资料见 <a href="https://www.xenoserieswiki.org/wiki/Prize_X-change_Red" target="_blank" rel="noopener">红水晶兑换表</a>、<a href="https://www.xenoserieswiki.org/wiki/Prize_X-change_Blue" target="_blank" rel="noopener">蓝水晶兑换表</a>、<a href="https://www.xenoserieswiki.org/wiki/Archsage%27s_Gauntlet" target="_blank" rel="noopener">全 S 奖励</a>。'}</p></details>`;
    const $=sel=>el.querySelector(sel),body=$('#ac-list'),info=$('#ac-info');
    let audit=A.advice(s),allocate=false,edit=null;
    const selling=()=>saleModes.some(([k])=>k===mode);
    // Keep the two tabs independent. Only explicit overrides need a URL flag.
    const order={book:!selling()&&q.sort==='name',sale:!selling()||q.sort!=='amount'};
    const section=()=>selling()?'sale':'book';
    const rowFor=n=>body.querySelector('[data-id="'+byName.get(n)?.id+'"]');
    function status(){
      $('#ac-totals').innerHTML=`<span><b>${s.distinct}</b> / ${catalog.length} 种</span><span>共 <b>${s.total}</b> 件</span>`;
      $('#ac-undo').hidden=!undo;
      if(undo)$('#ac-undo').title='撤销 '+undo.name+' 的上一次修改';
      if(!X.fr)$('#ac-mode').setAttribute('aria-checked',String(s.active));
      $('#ac-book').setAttribute('aria-pressed',String(!selling()));
      $('#ac-sell').setAttribute('aria-pressed',String(selling()));
      $('#ac-sell span').textContent=audit.sell+' 件';
      $('#ac-status').textContent=selling()?
        mode==='review'?'手册没有推荐过这类效果，仍可能有特定用途。酌情清理的件数不计入「可卖」。':
        mode==='resist'?'每种抗性目标为最高档 6 件。同名低档可暂留补位，不计入最高档进度。':
        '同效果默认留 3 件。抗性只留最强的那一种，同名高低档合计留 6 件。请先在游戏中核对装备。':
        (X.fr?'扩展剧情独立记录。':s.active?'六人共用库存。':s.started?'正在查看参考配装。':'首次录入后自动按库存配装。')+
        (audit.pending?'还有 '+audit.pending+' 件待分档，右侧可直接分配，原总数不变。':'左侧填总数，右侧可按稀有度增减。');
      badge();
    }
    function remember(){
      const sort=selling()?(order.sale?'':'amount'):(order.book?'name':'');
      const h=[['item',name],['q',kw],['from',filter],['sort',sort],['show',mode==='all'?'':mode]].filter(a=>a[1])
        .map(([k,v])=>k+'='+enc(v)).join('&');
      history.replaceState(history.state,'','#/accessories'+(h?'?'+h:''));
    }
    function updateRight(skip){
      const item=byName.get(name);
      if(!item||!$('#ac-pending'))return;
      const {grades,pending,total}=A.split(s,item);
      info.querySelector('[data-have]').textContent=total?'持有 '+total+' 件':'未拥有';
      $('#ac-pending').textContent=item.variants.length===1?'仅此一档':pending?'待分档 '+pending+' 件':total?'已全部分档':'';
      for(const row of info.querySelectorAll('[data-grade]')){
        const c=grades[row.dataset.grade]||0,f=row.querySelector('input');
        if(f!==skip)f.value=c;
        f.max=c+(allocate?pending:A.maxQty-total);
        row.querySelector('[data-delta="-1"]').disabled=!c;
        row.querySelector('[data-delta="1"]').disabled=c>=+f.max;
        const fill=row.querySelector('[data-fill]');
        if(fill)fill.disabled=!pending;
      }
      $('#ac-advice').innerHTML=panel(audit.rows.get(name),selling());
    }
    function choose(n,force){
      const prev=body.querySelector('[aria-pressed=true]');
      if(prev)prev.setAttribute('aria-pressed','false');
      name=n;
      const item=byName.get(n);
      rowFor(n)?.querySelector('.ac-select').setAttribute('aria-pressed','true');
      allocate=!!(item?.variants.length>1&&(force??A.split(s,item).pending>0));
      info.innerHTML=details(item,s,filter,allocate);
      updateRight();info.scrollTop=0;remember();
    }
    function matches(a){
      const r=audit.rows.get(a.n);
      if(selling())return mode==='resist'?!!r?.resist&&r.n===r.resist.name:
        !!r?.total&&(mode==='keep'?r.kind==='keep':r.kind===mode);
      return mode==='all'||mode==='have'&&s.counts[a.n]||mode==='lack'&&!s.counts[a.n]||
        mode==='pending'&&r?.pending||mode==='use'&&families.has(a.group);
    }
    function saleInfo(a){
      const r=audit.rows.get(a.n);
      if(mode==='resist'){
        const summary=r.locked?'已锁定':r.unsorted?'待确认 '+r.unsorted+' 件':
          r.temporary?'暂留 '+r.temporary+' 件'+(r.amount?' · 可卖 '+r.amount:''):
          r.amount?'可卖 '+r.amount+' 件':r.known>=r.cap?'已备齐':'还差 '+(r.cap-r.known)+' 件';
        return [A.gradeText(r.resist.star)+' '+r.resist.fx,Math.min(r.known,r.cap)+' / '+r.cap+' 件',summary];
      }
      const sub=r.resist?r.resist.type+'抗性 · '+r.reason:r.better&&r.sell?'上位替代 · '+r.above[0].n:r.reason+' · '+rangeText(a);
      return [sub,r.sell?'可卖 '+r.sell+' 件':r.review?'酌情卖 '+r.review+' 件':'保留 '+r.total+' 件',
        r.amount?'持有 '+r.total+' · 留 '+r.keep:r.locked?'已锁定':r.unsorted?'待确认 '+r.unsorted+' 件':'持有 '+r.total+' 件'];
    }
    function entry(item){
      const n=item.n,count=s.counts[n]||0;
      const [sub,amount,left]=selling()?saleInfo(item):[rangeText(item)];
      return `<div class="ac-entry${count?' owned':''}" data-name="${esc(n)}" data-id="${item.id}">
        <button class="ac-select" aria-pressed="false"><span class="acc-ic s${item.best.stars}"></span><span>
          <b>${esc(n)}</b><small>${esc(sub)}</small></span>
          ${selling()?`<span class="ac-suggestion ${mode}"><b>${amount}</b><small>${left}</small></span>`:''}
        </button>${selling()?'':stepper(n,count)}</div>`;
    }
    function draw(seek=false,force){
      refreshList();
      choose(name,force);status();
      if(seek){
        const b=body.querySelector('[aria-pressed=true]');
        body.scrollTop=b?b.getBoundingClientRect().top-body.getBoundingClientRect().top+body.scrollTop-64:0;
      }
    }
    function refreshList(retain=false){
      const terms=kw.trim().toLowerCase().split(/\s+/);
      current=list.filter(a=>matches(a)&&terms.every(w=>a.hay.includes(w))&&(!filter||a.sources.some(v=>v.group===filter)));
      const byNameOrder=order[section()];
      if(byNameOrder)current.sort((a,b)=>a.n.localeCompare(b.n,'zh-CN'));
      else if(selling())current.sort((a,b)=>audit.rows.get(b.n).amount-audit.rows.get(a.n).amount);
      if(!retain&&!current.some(a=>a.n===name))name=current[0]?.n||'';
      $('#ac-tabs').innerHTML=(selling()?saleModes:modes).map(([k,n])=>`<button data-filter="${k}" aria-pressed="${k===mode}">${n}</button>`).join('')+
        `<button class="ac-text" id="ac-sort" title="切换排序">${byNameOrder?'按名称':selling()?'可卖优先':'常用优先'} ⇅</button>`;
      $('#ac-count').textContent='饰品 · '+current.length+' 种';
      $('.ac-table-head span:last-child').textContent=selling()?mode==='resist'?'最高档进度':'建议件数':'持有数量';
      body.innerHTML=current.map(entry).join('')||`<div class="ac-idle">${kw||filter?'没有符合条件的饰品':mode==='sell'?'没有需要卖出的饰品':mode==='pending'?'所有饰品已分档':'暂无符合条件的饰品'}<br>
        <button class="btn sm" id="ac-clear">${kw||filter?'清除筛选':'查看全部饰品'}</button></div>`;
      rowFor(name)?.querySelector('.ac-select').setAttribute('aria-pressed','true');
    }
    const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    function reload(){
      s=A.state();audit=A.advice(s);
    }
    function stale(){
      edit=undo=null;reload();draw(true);
      $('#ac-status').textContent='库存已在其他窗口变化，请核对后再操作。';
    }
    // During multi-digit edits always compute from the original allocation.
    // Entering "12" over "10" must not permanently erase grades at "1".
    function write(n,save,field=null,stick=false){
      if(!same(s,A.state())){stale();return;}
      const before=edit?.field===field?edit.before:s;
      if(!save(structuredClone(before))){reload();draw(true);return;}
      reload();
      if(!same(before,s))undo={name:n,before,after:s};
      else if(undo?.before===before)undo=null;
      const row=rowFor(n);
      if(!field){
        // A change can remove this item from a filtered list. Keep the editor
        // on its original name so a second keystroke cannot edit another item.
        if(stick&&(selling()||!matches(byName.get(n)))){
          refreshList(true);updateRight();status();return;
        }
        if(!selling()&&row&&matches(byName.get(n))){
          refreshTotal(row,n);status();
          if(n!==name)choose(n);
          else if(!stick&&!!audit.rows.get(n)?.pending!==allocate)choose(n);
          else updateRight();
        }else draw(true);
        return;
      }
      if(row&&!selling())refreshTotal(row,n,field);
      if(row&&selling()&&audit.rows.has(n)){
        const [sub,amount,left]=saleInfo(byName.get(n));
        row.querySelector('.ac-select small').textContent=sub;
        row.querySelector('.ac-suggestion b').textContent=amount;
        row.querySelector('.ac-suggestion small').textContent=left;
      }
      if(n===name)updateRight(field);status();
    }
    function refreshTotal(row,n,skip){
      const c=s.counts[n]||0,f=row.querySelector('input');
      if(f!==skip)f.value=c;
      row.classList.toggle('owned',!!c);
      row.querySelector('[data-step="-1"]').disabled=!c;
      row.querySelector('[data-step="1"]').disabled=c>=A.maxQty;
    }
    function commitQty(f,typing){
      const row=f.closest('.ac-entry'),grade=f.closest('[data-grade]');
      if(!row&&!grade)return;
      const n=row?row.dataset.name:name,star=+grade?.dataset.grade;
      if(typing){
        if(!/^\d+$/.test(f.value))return;
        if(edit?.field!==f)edit={field:f,before:s};
        write(n,t=>row?A.setCount(n,f.value,t):A.setGrade(n,star,f.value,allocate,t),f);
        return;
      }
      if(f.value===''&&!f.validity.badInput){
        write(n,t=>row?A.setCount(n,0,t):A.setGrade(n,star,0,allocate,t),f);
      }
      edit=null;
      if(grade&&(selling()||!matches(byName.get(n)))){
        refreshList(true);updateRight();return;
      }
      if(!matches(byName.get(n))){draw(true);return;}
      if(row){
        refreshTotal(row,n);
        if(n===name)choose(n);
      }else updateRight();
    }
    function switchTo(modeKey,clear=false){
      if(clear){kw=$('#ac-find').value='';filter=$('#ac-from').value='';}
      mode=modeKey;name='';draw();body.scrollTop=0;
    }
    el.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b||b.disabled)return;
      const row=b.closest('.ac-entry'),grade=b.closest('[data-grade]');
      if(row){
        const n=row.dataset.name;
        if(b.dataset.step)write(n,t=>A.setCount(n,(s.counts[n]||0)+Number(b.dataset.step),t));
        else choose(n);
      }else if(grade){
        const star=+grade.dataset.grade,v=A.split(s,byName.get(name));
        const next=(v.grades[star]||0)+(b.hasAttribute('data-fill')?v.pending:Number(b.dataset.delta));
        const was=allocate;
        write(name,t=>A.setGrade(name,star,next,was,t),null,true);
      }else if(b.dataset.action)choose(name,b.dataset.action==='split');
      else if(b.id==='ac-undo'&&undo){
        const t=undo;
        if(!same(t.after,A.state())){stale();return;}
        if(A.save(t.before)){undo=null;name=t.name;reload();draw(true);}
      }else if(b.id==='ac-mode'){
        const v=A.state();if(!same(v,s)){stale();return;}
        v.active=!v.active;v.started=true;
        if(A.save(v)){
          reload();
          if(undo){undo.before={...undo.before,started:true,active:v.active};undo.after=s;}
          status();
        }
      }else if(b.id==='ac-lock')write(name,t=>{
        if(t.locks[name])delete t.locks[name];else t.locks[name]=1;
        return A.save(t);
      },null,true);
      else if(b.id==='ac-sold'&&e.detail<2)write(name,t=>A.recordSale(t,audit.rows.get(name)),null,true);
      else if(b.id==='ac-book')switchTo('all',true);
      else if(b.id==='ac-sell')switchTo('sell',true);
      else if(b.dataset.filter)switchTo(b.dataset.filter);
      else if(b.id==='ac-sort'){order[section()]=!order[section()];draw();body.scrollTop=0;}
      else if(b.hasAttribute('data-clear-type')){filter=$('#ac-from').value='';draw(true);}
      else if(b.id==='ac-clear')switchTo(kw||filter?mode:'all',true);
    });
    el.addEventListener('change',e=>{
      const f=e.target;
      if(f.id==='ac-cap')write(name,t=>{
        const key=byName.get(name).keepKey;
        if(+f.value===3)delete t.caps[key];else t.caps[key]=+f.value;
        return A.save(t);
      },null,true);
      else if(f.id==='ac-from'){filter=f.value;draw();body.scrollTop=0;}
    });
    el.addEventListener('input',e=>{if(e.target.type==='number')commitQty(e.target,true);});
    el.addEventListener('focusin',e=>{
      const f=e.target;
      if(f.type!=='number')return;
      const row=f.closest('.ac-entry');
      if(row&&name!==row.dataset.name)choose(row.dataset.name);
      f.select();
    });
    el.addEventListener('focusout',e=>{
      if(e.target.type==='number'&&(edit?.field===e.target||!e.target.validity.valid||e.target.value===''))commitQty(e.target,false);
    });
    el.addEventListener('keydown',e=>{
      const f=e.target;
      if(f.type!=='number')return;
      if(e.key==='Enter'){
        e.preventDefault();
        const row=f.closest('.ac-entry'),g=f.closest('[data-grade]');
        const next=row?row.nextElementSibling?.dataset.name:g?.nextElementSibling?.dataset.grade;
        const prev=name;f.blur();
        if(row&&next)rowFor(next)?.querySelector('input')?.focus();
        else if(g&&next&&prev===name)info.querySelector('[data-grade="'+next+'"] input')?.focus();
      }
      if(e.key==='Escape'){
        e.preventDefault();
        if(!same(s,A.state())){stale();return;}
        if(edit?.field===f){A.save(edit.before);edit=undo=null;reload();}
        draw(true);
      }
    });
    $('#ac-find').addEventListener('input',e=>{kw=e.target.value;draw();body.scrollTop=0;});
    draw(true);
  }});
})();


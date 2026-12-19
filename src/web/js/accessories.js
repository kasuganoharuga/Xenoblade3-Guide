/* Accessory counts are per base name, per campaign. Never infer copies from a
   recorded clear or mark a rarity as owned. Planning is read-only. */
(function(){
  'use strict';
  const X=window.XB3,{store,accName:base,accStars:stars,idx:I,esc,enc}=X;
  const byName=new Map(), route=n=>'#/accessories'+(n?'?item='+enc(base(n)):'');
  const types={
    shop:'商店',box:'物资箱',chest:'物资箱',relic:'遗物',drop:'等级掉落',enemy:'指定敌人',air:'空投物资',
    quest:'任务',card:'收集手册卡片',legacy:'七铁巨神的遗产',red:'红水晶兑换',blue:'蓝水晶兑换',
    battle:'计时挑战',arch:'全 S 奖励',plus:'新周目奖励',biter:'场景拾取'
  };
  const tab=n=>({shop:'shop',drop:'enemy',enemy:'enemy',box:'loc',chest:'loc',air:'loc',relic:'loc',legacy:'loc',biter:'loc',
    quest:'quest',card:'quest',red:'challenge',blue:'challenge',arch:'challenge',plus:'challenge',battle:'challenge'})[n];
  const signature=fx=>fx.replace(/[\d.]+/g,'#').replace(/\s|效果·(特大|小|中|大)/g,'');
  const campaign=X.fr?3:2;
  const variants=new Set(X.accSources.filter(a=>a[3].length&&a[1].includes('(崭新的未来)')).map(a=>a[1].split('(')[0]));
  for(const row of X.accSources){
    const [id,k]=row, n=base(k),fx=I.acc[k];
    if(!fx||X.fr&&variants.has(k))continue;
    if(!byName.has(n))byName.set(n,{n,id,variants:[],sources:[]});
    const item=byName.get(n);
    const src=row[campaign].map(a=>({a,kind:a[0],group:tab(a[0]),id,stars:stars(k),k}));
    item.variants.push({id,k,stars:stars(k),fx,src});
    item.sources.push(...src);
  }
  const order={shop:0,enemy:1,box:2,legacy:3,relic:3,battle:4,quest:5,red:6,blue:6,drop:7,card:8,air:9,chest:10};
  const catalog=[];
  for(const item of byName.values()){
    if(!item.sources.length){byName.delete(item.n);continue;}
    item.sources.sort((a,b)=>(order[a.kind]??5)-(order[b.kind]??5)||b.stars-a.stars);
    item.variants.sort((a,b)=>a.stars-b.stars);
    item.best=item.variants.at(-1);
    item.group=signature(item.best.fx);
    item.hay=[item.n,...item.variants.map(v=>v.fx),...item.sources.flatMap(t=>[types[t.kind],...t.a.slice(1)])].join(' ').toLowerCase();
    catalog.push(item);
  }
  const maxQty=9999;
  const qty=v=>Math.min(maxQty,Math.max(0,Math.trunc(+v)||0));
  // counts stays the source of truth. Only explicitly identified grades are
  // stored. A singleton's only grade is implicit so old ledgers need no rewrite.
  function split(s,item){
    const n=item.n,total=s.counts[n]||0,grades={};
    let pending=total;
    for(const v of item.variants.slice().reverse()){
      const num=item.variants.length===1?total:Math.min(pending,qty(s.grades?.[n]?.[v.stars]));
      if(num)grades[v.stars]=num;
      pending-=num;
    }
    return {total,grades,pending};
  }
  function state(){
    const old=store.get('accessories',{})||{},counts={},grades={},locks={},caps={};
    for(const item of catalog){
      const n=item.n,c=qty(old.counts?.[n]);
      if(c){
        counts[n]=c;
        if(item.variants.length>1&&old.grades?.[n]){
          const part=split({counts,grades:old.grades},item);
          if(part.pending<c)grades[n]=part.grades;
        }
      }
      if(old.locks?.[n])locks[n]=1;
      const key=item.keepKey,cap=qty(old.caps?.[key]);
      if(key&&cap&&cap!==3)caps[key]=Math.min(6,cap);
    }
    const distinct=Object.keys(counts).length;
    return {counts,grades,locks,caps,distinct,total:Object.values(counts).reduce((a,b)=>a+b,0),active:old.active??(distinct>0),started:!!old.started||distinct>0};
  }
  function save({counts,active,started,grades={},locks={},caps={}}){
    return store.set('accessories',{counts,active,started,grades,locks,caps});
  }
  function changeCount(s,n,value){
    const item=byName.get(n),v=qty(value);
    if(v){s.counts[n]=v;if(!s.started){s.active=true;s.started=true;}}
    else delete s.counts[n];
    // When reducing a total, use up ungraded copies, then the lowest grades.
    const part=split(s,item);
    s.grades??={};
    if(item.variants.length>1&&part.pending<v)s.grades[n]=part.grades;
    else delete s.grades[n];
  }
  function setCount(n,value,s=state()){
    if(!byName.has(n))return false;
    changeCount(s,n,value);
    return save(s);
  }
  function setGrade(n,star,value,allocate=true,s=state()){
    const item=byName.get(n);
    if(!item?.variants.some(v=>v.stars===star))return false;
    if(item.variants.length===1)return setCount(n,value,s);
    const {grades,pending,total}=split(s,item),prev=grades[star]||0;
    const next=Math.min(qty(value),prev+(allocate?pending:maxQty-total));
    grades[star]=next;
    (s.grades??={})[n]=grades;
    changeCount(s,n,allocate?total:total+next-prev);
    return save(s);
  }
  const gradeText=star=>star?'◆'.repeat(star):'待分档';
  function lots(s,item){
    const {grades,pending}=split(s,item);
    const rows=item.variants.filter(v=>grades[v.stars]).map(v=>({v,star:v.stars,qty:grades[v.stars]}));
    if(pending)rows.push({v:item.variants[0],star:0,qty:pending});
    return rows;
  }
  const slots=lv=>lv>=50?3:lv>=30?2:1;
  const label=s=>s.active?'按库存配装':s.started?'参考配装':'未记库存';
  const guide=(s,extra='')=>`<a class="ac-guide" href="#/accessories">${s.active?'饰品库存'+extra:s.started?'参考配装 · 切换库存':'录入饰品后按库存配装'} ↗</a>`;
  const link=(n,cl='')=>{
    const item=byName.get(base(n));
    return item?`<a class="${cl}" href="${route(n)}" data-tip="accBook:${esc(item.n)}">${esc(item.n)}</a>`:esc(base(n));
  };
  function tooltip(n){
    const item=byName.get(n);
    if(!item)return '';
    const {total:balance,grades,pending}=split(state(),item);
    return `<div class="tt-h"><span class="acc-ic s${item.best.stars}"></span><div><b>${esc(n)}</b><small>${balance?'持有 '+balance+' 件'+(pending?' · 待分档 '+pending+' 件':''):'未记录持有'}</small></div></div>`+
      item.variants.map(v=>`<div class="tt-e"><span class="ac-rarity s${v.stars}">${'◆'.repeat(v.stars)}</span>　${esc(v.fx)}${grades[v.stars]?`　× ${grades[v.stars]}`:""}</div>`).join('')+
      '<div class="tt-f">点名称查来源或修改数量</div>';
  }
  function enemyDrops(e){
    const pool=catalog.flatMap(a=>a.sources.filter(t=>t.kind==='enemy'&&t.a[1]===e.i).map(t=>[a.n,t]));
    if(!pool.length)return '';
    return `<h2 class="sec">指定掉落饰品</h2><div class="chips">${pool.map(([n,t])=>`<a class="chip acc" data-tip="acc:${esc(t.k)}" href="${route(n)}"><i class="acc-ic s${t.stars}"></i>${esc(t.k)} <b class="q">${esc(t.a[4])}</b></a>`).join('')}</div>`;
  }
  const group=n=>byName.get(base(n))?.group;
  const countText=(row)=>gradeText(row.star)+' · 持有 '+row.stock+' 件';
  const effect=n=>byName.get(n)?.best.fx||'';
  const hint=n=>{
    const fx=effect(n).replace(/原来的|战斗开始时|造成的|数值/g,'').split('（')[0].split(/\d/)[0].trim();
    return fx.length>=3?fx.slice(0,15):'职阶推荐';
  };
  // Rank only inside the same effect. Some descriptions end with a fixed
  // ceiling (e.g. 200%) or start with a threshold. Find the changing value.
  const family=new Map();
  for(const a of catalog){
    if(!family.has(a.group))family.set(a.group,[]);
    family.get(a.group).push(a);
  }
  const numbers=v=>(v.fx.match(/\d+(?:\.\d+)?/g)||[]).map(Number);
  for(const arr of family.values()){
    const variants=arr.flatMap(a=>a.variants);
    const col=numbers(variants[0]).findIndex((x,i)=>variants.some(v=>numbers(v)[i]!==x));
    const values=[...new Set(variants.map(v=>numbers(v)[col]||0))].sort((a,b)=>b-a);
    for(const v of variants){
      v.power=numbers(v)[col]||0;
      v.rank=values.indexOf(v.power);
    }
    arr.sort((a,b)=>b.best.power-a.best.power);
  }
  // Each row describes a desirable effect. A group is only added for a
  // matching role or reaction. Do not give a healer aggro or a tank stealth.
  function wanted(m,ctx){
    const wishes=new Map();
    function want(names,score,note){
      for(const n of names.split(' ')){
        if(m.acceptAccessory && !m.acceptAccessory(n))continue;
        const key=group(n);
        if(key&&score>(wishes.get(key)?.score||0))wishes.set(key,{score,note});
      }
    }
    const steps=m.steps||[], role=m.role,solo=ctx.solo,driver=m.driver;
    const dodge=m.spirit==='闪避之魂'||['疾风士','诺彭勇者'].includes(m.k);
    const ether=['全金属猎豹','皇家召唤师','幻弓士'].includes(m.k);
    const attack=role===2,tank=role===1,heal=role===3;
    for(const [i,row] of m.targets.entries()){
      const key=group(row.names[0]);
      want(row.names[0],207-i*4,row.note);
      for(const name of row.names.slice(1))if(group(name)!==key)want(name,144,name==='量子围巾'?'延长破防':name==='献身首饰'?'救援回充':'');
    }
    if(steps.includes('破防')){
      want('破防别针',m.duty==='breaker'?240:190,'破防降抗');
      want('量子围巾',148,'延长破防');
    }
    if(steps.includes('猛击'))want('豪杰护肩',driver?244:191,'猛击增伤');
    if(tank){
      want('传说咬咬',184,'持续拉仇恨');want('青金手环',111,'普攻仇恨');
      want('玛尔斯耳环',dodge?88:178,'格挡率');want('超级护具',118,'残血格挡');
      want('钛制支援器',dodge?185:88,'敏捷');want('坚硬支援器',dodge?60:146,'格挡回充');
      want('强健脚环',106,'战技减伤');want('护盾腰带',136,'减伤减攻');
      want('万钧手镯',122,'正面增伤');want('鬼牙首饰',93,'被锁定增伤');
      if(dodge){want('冠军戒指',167,'回避拉仇恨');want('斗气头带',125,'回避增益');}
      if(!solo)want('回忆吊坠',139,'可救援');
    }
    if(heal){
      want('全知头冠',160,'回复力');want('清净首饰',153,'回复量');
      want('急救头巾',148,'救援速度');want('献身首饰',141,'救援回充');
      want('慈悲耳环',164,'濒死回充');want('亲爱戒指',126,'治疗降仇恨');
      want('手足徽章',139,'战技回充');want('护盾腰带',87,'减伤减攻');
      want('治愈驱邪符',83,'增益回血');
    }
    if(attack){
      want('攻击石',70,'普攻增伤');want('鲜红头带',179,'暴击率');want('热能头盔',169,'暴击率');
      want('陶瓷腰带',183,'攻击力');want('碳素手套',ctx.danger?184:119,'灵巧');
      want('赛勒斯足铠',ctx.mass?161:135,'开局增伤');want('白金方块',m.lucky?52:135,'融合增伤');
      want('璀璨的臂章',150,'高血量增伤');want('连环戒指',124,'交替战技');
      want(ether?'纯黑的歪曲别针':'纯白的歪曲别针',168,ether?'以太穿防':'物理穿防');
      if(ctx.high)want('英雄手环',187,'越级增伤');
      if(ctx.mass){want('钻石',175,'群敌增伤');want('完美的水晶',159,'击倒增伤');}
      if(ctx.lift)want('纤维绷带',151,'浮空增伤');
      if(ctx.topple)want('冠军腰带',107,'倒地增伤');
      if(ctx.burst)want('琉璃玉带',137,'眩晕增伤');
      const side=[...(m.own||[]),...(m.master||[])].map(a=>a.effect).join(' ');
      if(/侧面/.test(side))want('白银制手套',142,'侧面增伤');
      if(/背面/.test(side))want('鳞片面罩',142,'背面增伤');
      if(/正面/.test(side)||m.lucky)want('万钧手镯',142,'正面增伤');
      if(!solo)want('黄金项链 玻璃存储器',76,'降低仇恨');
      else want('战术手套',174,'战技回避');
      if(!driver&&!solo)want('回忆吊坠',101,'可救援');
    }
    want('大仙人的花扇子',183,'三项属性');
    want('诺彭之带',123,'保留填充');want('疾风手环',122,'大师战技');
    want('钛制护颊',tank?164:heal?122:58,'最大 HP');want('螺旋存储器',ctx.danger||solo?152:94,'濒死保命');
    want('士兵长护额 狂战士的防护衫',tank?117:47,'物理防御');
    want('玉水内衣 庇护内衬',tank?107:46,'以太防御');
    if(!ctx.solo&&!ctx.chainOff)want('维纳斯耳环 水晶耳饰',78,'连锁支援');
    return wishes;
  }
  function candidates(m,ctx,s){
    const out=[];
    for(const [key,{score,note}] of wanted(m,ctx))for(const item of family.get(key)){
      if(!s.counts[item.n])continue;
      const bump=(m.driver?7:0)+(m.duty==='healer'&&m.role===3?2:0);
      for(const lot of lots(s,item)){
        const gradePenalty=lot.v.rank*(m.driver?3:2)+(lot.star?0:0.25);
        out.push({item,lot,note:note||hint(item.n),score:score-gradePenalty+bump});
      }
    }
    return out;
  }
  // Maximum-weight matching. Source -> name/grade (inventory) -> wearer/effect
  // (one per family) -> wearer (slot count) -> sink. Reverse arcs can move
  // a scarce piece to another member when a better combination appears.
  function assign(members,limit,opt={},s=state()){
    const party=members.filter(m=>m.k),capacity=limit*party.length;
    const summary={...s,used:0,capacity};
    if(!s.active)return summary;
    const graph=[],stock=new Map(),picks=[];
    const node=()=>graph.push([])-1,start=node(),end=node();
    function edge(a,b,cap,cost){
      const x={b,cap,cost},y={b:a,cap:0,cost:-cost};
      x.rev=y;y.rev=x;graph[a].push(x);graph[b].push(y);return x;
    }
    for(const m of party){
      m.targets=m.acc;m.acc=[];
      const wearer=node(),groups=new Map();
      // Spread limited inventory before adding a third low-priority piece.
      for(let i=0;i<limit;i++)edge(wearer,end,1,i*5);
      for(const {item,score,note,lot} of candidates(m,opt,s)){
        const n=item.n+'#'+lot.star;
        if(!stock.has(n)){
          const a=node();stock.set(n,a);edge(start,a,lot.qty,0);
        }
        if(!groups.has(item.group)){
          const a=node();groups.set(item.group,a);edge(a,wearer,1,0);
        }
        picks.push({m,item,score,note,star:lot.star,edge:edge(stock.get(n),groups.get(item.group),1,-score)});
      }
    }
    for(let round=0;round<capacity;round++){
      const dist=graph.map(()=>Infinity),via=[],queue=[start],queued=new Set(queue);
      dist[start]=0;
      for(let head=0;head<queue.length;head++){
        const a=queue[head];queued.delete(a);
        for(const e of graph[a])if(e.cap>0&&dist[e.b]>dist[a]+e.cost){
          dist[e.b]=dist[a]+e.cost;via[e.b]=e;
          if(!queued.has(e.b)){queue.push(e.b);queued.add(e.b);}
        }
      }
      if(!(dist[end]<0))break;
      for(let v=end;v!==start;){
        const e=via[v];e.cap--;e.rev.cap++;v=e.rev.b;
      }
    }
    for(const {m,item,note,star,edge:e} of picks.sort((a,b)=>b.score-a.score)){
      if(e.cap)continue;
      m.acc.push({names:[item.n],note:note||hint(item.n),star,stock:s.counts[item.n]});
      summary.used++;
    }
    return summary;
  }
  function classGear(c,rec,render){
    const acc=rec.map(n=>({names:[base(n)],note:''}));
    const m={k:c.name,role:c.role,driver:true,acc,own:c.arts,steps:c.arts.map(a=>X.combo?.reaction(a.effect)?.step).filter(Boolean)};
    const s=assign([m],slots(X.field.level()));
    if(!s.active)return rec.map(render).join('');
    return m.acc.map(r=>{
      const n=r.names[0],v=byName.get(n);
      return `<a class="acc-row" href="${route(n)}" data-equipped="${esc(n)}" data-tip="accBook:${esc(n)}">
        <span class="acc-ic"></span><div><b>${esc(n)}　<small>${countText(r)}</small></b>
        <div class="d">${esc(r.note||hint(v.n))} · 查看各稀有度 ↗</div></div></a>`;
    }).join('')+empty(s.used,s.capacity);
  }
  const empty=(used,cap)=>used<cap?`<a class="ac-empty" href="#/accessories">${cap-used} 格待补 · 记录饰品 ↗</a>`:'';
  const search=()=>[{t:'收集',n:'饰品收集',alias:'饰品图鉴 背包 库存',s:'登记件数与查看获取方式',h:route(),ic:()=>'<span class="acc-ic"></span>'},
    {t:'收集',n:'饰品卖出建议',alias:'整理背包 上位替代 出售 清理 多余',s:'查看可卖件数与保留理由',h:route()+'?show=sell',ic:()=>'<span class="acc-ic"></span>'},
    ...catalog.map(o=>({t:'饰品',n:o.n,alias:o.best.fx,s:o.best.fx.slice(0,38),h:route(o.n),ic:()=>'<span class="acc-ic s'+o.best.stars+'"></span>'}))];
  X.accessories={tooltip,enemyDrops,catalog,byName,route,types,qty,maxQty,state,save,setCount,setGrade,split,lots,gradeText,wanted,slots,group,assign,guide,link,label,classGear,empty,search};
})();

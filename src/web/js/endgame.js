(function(){
  'use strict';
  const X=window.XB3;
  if(X.fr)return;
  const {store,esc,enc,plan,idx:I,awake:aw}=X;
  const heroKeys=['命巫女','皇家召唤师'];
  const tasks=['9号殖民地的支援请求','与安格努斯的摩擦','慰问都市'];
  const memoryLabels=['佛尼斯 · 黄樟树','潘特拉斯 · 四角塔休息地附近','都市 · 纪念堂','安格努斯主堡 · 天归处刑场'];
  const tabs={plan:'收尾路线',forge:'异刃强化',heroes:'通关英雄',boss:'五大强敌',side:'支线查漏',explore:'地图查漏',train:'养成与挑战',runs:'新游戏＋'};
  const route=(tab='plan')=>'#/endgame'+(tab==='plan'?'':'?tab='+tab);
  const linkQ=k=>'#/quests?k='+enc(k);
  const linkRank=(k,w)=>'#/builds?rank='+enc(k)+(w?'&who='+enc(w):'');
  const loc=n=>{
    const p=X.locations.find(l=>l.name===n)?.pts.find(p=>I.map[p.m]&&p.m!=='ma15a_01');
    return p?X.link.map(p.m,'loc='+enc(n)):'#/map';
  };
  const action=(url,label,cls='')=>`<a class="btn sm ${cls}" href="${url}">${esc(label)}</a>`;
  const cite=(href,n)=>`<a target="_blank" rel="noopener" href="${esc(href)}">${esc(n)} ↗</a>`;
  const sources=items=>`<details class="eg-src"><summary>资料与记录说明</summary>${items.join('　')}</details>`;
  const guide='https://www.rpgsite.net/feature/13102-xenoblade-3-post-game-content-new-game-plus-what-unlocks-after-the-credits-roll';
  const count=(arr,test)=>arr.filter(test).length;
  // Recompute from the existing ledgers. No progress is inferred from level.
  function read(){
    const f=store.get('endgame',{})||{},s=plan.load(),uq=store.get('uq',{}),qd=store.get('qdone',{}),soul=store.get('soul',{});
    const done=!!store.get('finished',false),level=X.field.level(),ch=X.chapter();
    const pool=aw.rows.filter(w=>w.ch<=ch),left=pool.filter(w=>!aw.done(w,s));
    const need=X.unique.filter(u=>!uq[u.href]);
    const missed=X.unique.filter(u=>uq[u.href]&&X.hunts.hacks(u).some(a=>!soul[a.k]));
    const classes=X.classes.filter(c=>c.affinity.length && s.team[c.name]);
    const ranks=classes.flatMap(c=>X.MAIN6.map(w=>({k:c.name,w,lv:plan.rank(s,c.name,w),cap:plan.cap(s,c.name)})));
    const made=X.gemPlan.made(),bosses=X.endData.foes.map(b=>I.enemyId[b.id]);
    const defeated=count(bosses,e=>uq[e.h]),heroCount=count(heroKeys,k=>s.team[k]);
    const forged=store.get('forge',{})?.done,blades=count(X.MAIN6,w=>forged?.[w]);
    const bossInfo=count(bosses.slice(0,4),e=>uq[e.h])+Number(!!f.city);
    return {s,f,uq,qd,soul,done,level,ch,pool,left,need,missed,classes,ranks,made,bosses,defeated,heroCount,blades,bossInfo};
  }
  function update(patch){return store.set('endgame',{...store.get('endgame',{}),...patch});}
  const priorities={auto:'自动推荐',wake:'英雄觉醒',forge:'异刃强化',rank:'六人职阶',hunt:'珍稀种',soul:'灵魂骇入',boss:'五大强敌',explore:'地图查漏',gem:'满级宝石',challenge:'挑战成绩',quest:'补支线'};
      const priority=d=>d.ch>=6&&Object.hasOwn(priorities,d.f.focus)?d.f.focus:'auto';
      function chosen(d){
        const k=priority(d),label=priorities[k],{left,s,qd,ranks,need,level}=d;
        const nearby=list=>list.slice().sort((a,b)=>Math.abs(a.max-level)-Math.abs(b.max-level))[0];
        const allSet=(url,caption='查看记录')=>[label,'这项目标的记录已齐','可以在通关指南更换首页优先目标。',url,caption];
        if(k==='wake'){
          const href='#/awakening?st=todo&follow=1';
          if(!left.length)return [label,'当前章节可见的觉醒都已完成','后续内容随进度开放。',href,'查看清单'];
          const w=left.find(a=>aw.status(a,s,qd)==='check');
          return w?[label,'核对「'+w.name+'」',w.where+'。'+w.tip,aw.link(w.key),'查看条件']:
            [label,'还有 '+left.length+' 项觉醒待核对','查看未达 R10 的职阶、前置任务和同行要求。',href,'核对前置'];
        }
        if(k==='forge'){
          const url=route('forge');
          if(d.blades===6)return allSet(url);
          const {goals,best,missing}=X.forge.calc(X.forge.load());
          const qty=missing.reduce((sum,n)=>sum+n,0);
          return [label,'已强化 '+d.blades+' / 6',!goals.length?'勾选想强化的成员再统计材料。':
            (qd['七名诺彭']?'':'先核对「七名诺彭」。')+'按已录入的背包，'+goals.length+' 个目标合计还缺 '+qty+' 枚碎片，现有材料最多够 '+best.length+' 人。',url,'核对碎片'];
        }
        if(k==='rank'){
          const link=X.training.link('rank');
          if(!ranks.length)return [label,'先记录学会的职阶','按六人的个人等级计算缺口。','#/builds','去录入'];
          const ten=count(ranks,r=>r.lv<10),max=count(ranks,r=>r.lv<20);
          if(!max)return allSet(link+'&rank=max');
          return [label,ten?'还有 '+ten+' 格未到 R10':'全员冲刺 R20','已解锁的 '+d.classes.length+' 个职阶中，'+count(ranks,r=>r.lv<r.cap)+' 格还能直接练级，'+count(ranks,r=>r.cap<20&&r.lv===r.cap)+' 格需先觉醒。',link+'&rank='+(ten?'ten':'max'),'按成员查看'];
        }
        if(k==='hunt'){
          const u=nearby(need);
          return u?[label,'Lv '+u.lv+' · '+X.hunts.name(u),u.region+'。按队伍等级推荐，还剩 '+need.length+' 场未记击败，出发前核对出现条件。','#/unique?q='+enc(X.hunts.name(u)),'查怪物和地图']:allSet('#/unique?st=done');
        }
        if(k==='soul'){
          const missed=nearby(d.missed);
          if(missed)return [label,'回到「'+X.hunts.name(missed)+'」的墓碑','已有 '+d.missed.length+' 场击败记录，还没学全对应招式。','#/unique?st=miss&sort=near','找墓碑'];
          const unknown=X.soulhack.filter(a=>!a.init&&!d.soul[a.k]).sort((a,b)=>Math.abs(a.lv-level)-Math.abs(b.lv-level));
          const a=unknown[0],up=store.get('soulUp',{});
          if(a)return [label,'去学「'+a.n+'」','还缺 '+unknown.length+' 项。Lv '+a.lv+' '+a.en+' · '+a.rg,'#/soul?q='+enc(a.n)+'&map=1','查看位置'];
          const unraised=count(X.soulhack,a=>!up[a.k]);
          return unraised?[label,'全部招式已习得','还有 '+unraised+' 项强化待核对。','#/soul?st=polish','强化条件']:allSet('#/soul?st=up');
        }
        if(k==='boss'){
          const i=d.bosses.findIndex(e=>!d.uq[e.h]),e=d.bosses[i];
          if(i<0)return [label,'五场初战已完成','切换难度，核对各场墓碑的最高再战记录。',route('boss'),'查看再战'];
          return [label,'Lv '+e.lv[0]+' · '+e.n,'已击败 '+d.defeated+' / 5，已记情报 '+d.bossInfo+' / 5。'+(i===4?'先核对都市情报和休息地交流。':'先检查配队和出现位置。'),X.superboss.bossLink(X.endData.foes[i]),'查看打法'];
        }
        if(k==='explore'){
          const n=X.atlas.rows.length-X.atlas.count();
          return n?[label,'还有 '+n+' 处未记录','按地图筛选物资箱、遗体、贵重品和以太矿脉。未记录的点可能已经去过。',route('explore'),'选地图']:allSet(route('explore')+'&show=all');
        }
        if(k==='gem'){
          const n=count(X.gems,g=>+d.made[g.name]!==10),url=X.training.link('gem');
          return n?[label,'还有 '+n+' 种宝石未记为 X','按用途选定制作目标，合并相同材料的需求。',url,'选择宝石']:allSet(url);
        }
        if(k==='challenge'){
          const marks=store.get('challenge',{}).results||{},url=X.training.link('scores');
          const n=X.challengeStages.reduce((n,g)=>n+count([0,1,2],i=>marks[g.id+'-'+i]!=='S'),0);
          return n?[label,'还有 '+n+' 格未记为 S','按关卡对照三种难度，点击成绩格直接查看对应配装。',url+'&filter=missing','查看成绩']:allSet(url);
        }
        if(k==='quest'){
          const n=count(X.quests,a=>!qd[a.k]&&a.ch&&a.ch<=d.ch);
          return n?[label,'已到章节的任务还剩 '+n+' 项','核对前置任务和同行英雄，按地点补齐情报碎片。',route('side'),'看待办']:
            [label,'已到章节的任务都已记录','还可以核对章节未标明的任务。','#/quests?st=todo&av=u','核对其他支线'];
        }
      }
  function next(d){
    const target=chosen(d);
    if(target)return target;
    const {s,qd,done,left,ch,need,missed,level}=d;
    if(ch<7)return ['主线进度','跟随本章推进','第七章再回来核对强化和通关路线。','#/builds/'+X.stage(),'本章配置'];
    if(done && d.heroCount<2){
      const k=heroKeys.find(k=>!s.team[k]), n=I.cls[k].hero.name;
      return ['通关存档','先去迎接'+n,(k===heroKeys[0]?'亚艾提亚上层 · 天空要塞的幽玄之间':'科维斯主堡 · 第一阶层正门')+'。加入后可学习'+k+'。',route('heroes'),'查看路线'];
    }
    if(!done&&!qd['终极之船'])return ['第七章 · 主线','核对「终极之船」','手册还没记为完成。完成后可接「七名诺彭」，开启六人的异刃强化。',linkQ('终极之船'),'核对任务'];
    if(d.blades<6&&!qd['七名诺彭'])return ['第七章 · 可选','集合七名诺彭','从森特利吉港找赛门。先核对前置支线和碎片缺口，通关后也能回来。',route('forge'),'查找诺彭'];
    const ready=left.find(w=>aw.status(w,s,qd)==='check');
    if(ready)return ['英雄觉醒','核对「'+ready.name+'」',ready.where+'。'+ready.tip,ready.ch===8?route('heroes'):aw.link(ready.key),'查看条件'];
    if(!done)return ['准备通关','保留一份通关存档','结局后按提示保存。想继续补支线、练职阶，直接读通关存档即可。',route('heroes'),'通关说明'];
    const first=left.find(w=>w.ch===8);
    if(first)return ['通关英雄','继续「'+first.name+'」','核对职阶等级、同行英雄和前置条件。',route('heroes'),'查看步骤'];
    if(missed.length)return ['灵魂骇入','回到「'+X.hunts.name(missed[0])+'」的墓碑','还有 '+missed.length+' 场已记击败，但招式未学全。','#/unique?st=miss','找墓碑'];
    if(d.blades<6)return ['异刃强化','检查剩余 '+(6-d.blades)+' 件武器','按背包数量核对碎片，可直接查看首杀和地图来源。',route('forge'),'查看缺口'];
    if(d.defeated<5&&level>=90)return ['高等级讨伐','挑战艾欧尼翁最强','已击败 '+d.defeated+' / 5。先核对都市情报和四场前置，再到休息地交流。',route('boss'),'讨伐路线'];
    if(need.length)return ['珍稀种','还有 '+need.length+' 场未记录','按接近队伍等级排列，带上能灵魂骇入的成员。','#/unique?st=todo&sort=near','去查漏'];
    if(left.length)return ['英雄觉醒','核对 '+left.length+' 项剩余条件','先补职阶等级和支线，再带相应英雄前往触发点。','#/awakening?st=todo&follow=1','觉醒清单'];
    const q=X.quests.find(v=>!qd[v.k]);
    if(q)return ['支线任务','核对「'+q.n+'」',q.rg+' · 查看领取条件和奖励。',linkQ(q.k),'查看任务'];
    return ['自由探索','整理养成与挑战记录','查看六人职阶差距、满级宝石和各难度的挑战成绩。',route('train'),'查看养成'];
  }
  const home=()=>{
    const d=read(),[cat,title,desc,h]=next(d);
    return `<section class="eg-home"><div><small>${esc(cat)}</small><a href="${h}">${esc(title)} →</a><p>${esc(desc)}</p></div>
      <div class="eg-shortcuts">${action(route('forge'),'异刃 '+d.blades+'/6')}${action('#/unique?st=todo&sort=near','待讨伐 '+d.need.length)}
      ${d.done?action(route('heroes'),'通关英雄 '+d.heroCount+'/2'):action(route('explore'),'地图查漏')}</div></section>`;
  };
  const meter=(n,total)=>`<div class="journey-meter"><i style="width:${total?Math.min(100,n/total*100):0}%"></i></div>`;
  const stat=(title,n,total,note,h)=>`<a class="eg-stat" href="${h}"><span>${esc(title)} <i>↗</i></span><b>${n}<small> / ${total}</small></b>${meter(n,total)}<small>${esc(note)}</small></a>`;
  const row=(label,h,note,state=false)=>`<a class="eg-row ${state?'is-done':''}" href="${h}"><i>${state?'✓':'›'}</i><span>${esc(label)}</span><small>${esc(note)}</small><b>→</b></a>`;
  const search=()=>[
    ['通关指南','通关后 第七章 终章 收尾 清单 查漏 结局 隐藏要素 postgame','plan','剩余任务和养成目标'],
    ['异刃强化','武器强化 七名诺彭 赛门 终极锻锤 碎片','forge','核对材料、首杀与拾取点'],
    ['通关英雄','通关后 英雄加入 新职阶 觉醒 回忆','heroes','入队路线与觉醒步骤'],
    ['五大强敌','超级boss 超级珍稀种 艾欧尼翁最强 四神 墓碑 再战 超级首领 挑战等级','boss','前置情报、初战与再战'],
    ['养成与挑战','降级 降等 压级 练级 职阶点 继承点 cp 七铁巨神的遗产 宝石x 全s','train','调级试算、未满职阶与挑战'],
    ['支线查漏','前置任务 任务条件 情报碎片 任务情报 缺前置','side','按章节、英雄和前置任务筛选'],
    ['诺彭商队名册','诺彭的名册 商队 诺彭石 丢失的石头 希尔吉尔','side&part=caravan','逐个记录和定位商队成员'],
    ['地图查漏','地图清单 宝箱 物资箱 遗体 遗骸 贵重品 以太矿脉 诺彭硬币','explore','按地图和内容查找未记录点位'],
    ['六人职阶查漏','职阶等级 学会 R10 R20','train&part=rank','按成员找未到等级的职阶'],
    ['七铁巨神的遗产','七个耳环 宝箱','train&part=legacy','七处位置和库存核对'],
    ['全难度挑战成绩','全S 计时挑战 大仙人大魔境','train&part=scores','逐关对照三档难度'],
    ['满级宝石','宝石X 宝珠制作','train&part=gem','制作缺口与需求清单'],
    ['新游戏＋','二周目 新游戏+ 周目 进度备份 进度副本 导入 导出 ng+ 继承','runs','切换周目与创建进度副本'],
    ...X.endData.types.map((t,i)=>['始源碎片·'+t,'不明碎片·'+t+' 始源碎片'+t+' 不明碎片'+t,'forge&shape='+i,'异刃强化 · 查找来源'])
  ].map(([n,alias,t,s])=>({t:'攻略',n,alias,s,h:route(t),ic:()=>X.ico.job(I.cls['剑斗士'],22)}));
  function awakenRow(w,d){
    const st=aw.status(w,d.s,d.qd);
    let note={pre:'核对前置',rank:'待练至 R10',locked:'待解锁',check:'核对触发'}[st];
    if(st==='pre'&&w.needsWake&&!aw.done(aw.byClass[w.needsWake],d.s))note='先觉醒'+w.needsWake;
    else if(w.pre&&!d.qd[w.pre])note='先做「'+w.pre+'」';
    else if(st==='check')note=w.where;
    return row(w.heroes.join('、')+' · '+w.classes.join(' / '),aw.link(w.key),note);
  }
  function overview(d){
    const [cat,title,desc,h,go]=next(d),{s,qd,ch,done,blades,bosses,need,missed}=d;
    const qn=count(X.quests,q=>qd[q.k]),on=count(X.soulhack,a=>a.init||d.soul[a.k]);
    const up=store.get('soulUp',{}),raised=count(X.soulhack,a=>(a.init||d.soul[a.k])&&up[a.k]);
    const eligible=X.quests.filter(q=>!qd[q.k]&&q.ch&&q.ch<=ch),late=X.quests.filter(q=>!qd[q.k]&&q.ch===8);
    const hunt=need.filter(u=>u.max<=d.level+3 && u.href!==bosses.at(-1).h).sort((a,b)=>Math.abs(a.max-d.level)-Math.abs(b.max-d.level)).slice(0,4);
    const status=w=>({check:0,pre:1,rank:2,locked:3}[aw.status(w,s,qd)]??4);
    return `<div class="eg-next"><div><span class="eg-eyebrow">建议下一步　/　${esc(cat)}</span><h2>${esc(title)}</h2><p>${esc(desc)}</p></div><aside class="eg-priority">${ch>=6?`<label>首页优先<select id="eg-focus" aria-label="首页优先目标">${Object.entries(priorities).map(([v,n])=>`<option value="${v}" ${priority(d)===v?'selected':''}>${n}</option>`).join('')}</select></label>`:''}<a class="btn gold" href="${h}">${go} →</a></aside></div>
    <div class="eg-stats">
    ${stat('当前章节可见觉醒',d.pool.length-d.left.length,d.pool.length,done?'全部觉醒事件':'后续另有 '+(aw.rows.length-d.pool.length)+' 项','#/awakening?st=todo&follow=1')}
    ${stat('支线任务',qn,X.quests.length,eligible.length+' 项未记完成且已到章节','#/quests?st=todo&av=y')}
    ${stat('珍稀种讨伐',X.unique.length-need.length,X.unique.length,'剩余 '+need.length+' 场 · 按等级查漏','#/unique?st=todo&sort=near')}
    ${stat('灵魂骇入',on,X.soulhack.length,missed.length?'已击败未学全 '+missed.length+' 场':'已强化 '+raised+' 项',missed.length?'#/unique?st=miss':on<X.soulhack.length?'#/soul?st=todo':'#/soul?st=polish')}
    ${stat('异刃强化',blades,6,qd['七名诺彭']?'核对七种始源碎片':'从「七名诺彭」开始',route('forge'))}
    ${stat('五大强敌',d.defeated,5,'情报已记录 '+d.bossInfo+' / 5',route('boss'))}
    ${stat('职阶达到 R20',count(d.ranks,r=>r.lv===20),d.ranks.length,'已解锁职阶 · 未学 '+count(d.ranks,r=>!r.lv)+' 格',route('train')+'&part=rank')}
    ${stat('宝石达到 X',count(X.gems,g=>+d.made[g.name]===10),X.gems.length,'按用途挑选升级目标',route('train')+'&part=gem')}
    </div>
    <div class="eg-cols">
      <section class="eg-panel"><h2>${done?'通关存档':'本篇收尾'}<small>${ch>=7?'主线与可选目标':'第七章前瞻'}</small></h2>
      ${!done?row('终极之船',linkQ('终极之船'),'主线任务',!!qd['终极之船']):''}
      ${row('七名诺彭',route('forge'),'异刃强化 · 可选',!!qd['七名诺彭'])}
      ${row('托尔库建造','#/tor',X.tor.completed()+' / 10 阶段',X.tor.completed()===10)}
      ${row('通关后加入的英雄',route('heroes'),done?d.heroCount+' / 2 已加入':'名字已隐藏',done&&d.heroCount===2)}
      ${done?row('通关后支线','#/quests?av=post&st=todo','待核对 '+late.length+' 项',!late.length):''}
      ${row('地图查漏',route('explore'),'手册已记录 '+X.atlas.count()+' / '+X.atlas.rows.length+' 处')}
      ${row('另开周目或保留副本',route('runs'),'本机记录')}
      <p>主线结束后先保存通关档。继续原周目可以补支线和收集，无需先完成这里的可选目标。</p>
      </section>
      <section class="eg-panel"><h2>待觉醒<small>${d.left.length} 项 · 按前置条件排序</small></h2>
      ${d.left.length?d.left.slice().sort((a,b)=>status(a)-status(b)).slice(0,6).map(w=>awakenRow(w,d)).join(''):'<p>当前进度可见的觉醒事件都已完成。</p>'}
      ${d.left.length>6?action('#/awakening?st=todo&follow=1','全部待觉醒') : ''}
      </section>
      <section class="eg-panel"><h2>附近等级的讨伐目标<small>最高 Lv ${d.level+3}</small></h2>
      ${hunt.map(u=>row(X.hunts.name(u),'#/unique?q='+enc(X.hunts.name(u)),u.region+' · Lv '+u.lv)).join('')||'<p>这个范围内没有待讨伐目标。</p>'}
      ${row('灵魂骇入强化','#/soul?st=polish','已习得 '+on+' 项 · 已强化 '+raised+' 项',on===raised)}
      <p>按等级差列出候选。部分敌人还需满足任务或地形条件。</p>${action('#/unique?st=todo&sort=near','全部未击败')}${missed.length?' '+action('#/unique?st=miss','回墓碑补骇入'):''}</section>
      <section class="eg-panel"><h2>支线查漏<small>按手册记录</small></h2>
      ${row('核对前置与情报碎片',route('side'),'按任务查找缺项')}
      ${row('诺彭的名册',route('side')+'&part=caravan',qd.诺彭的名册?'已记完成':'商队 '+X.sidePlan.recorded(X.sidePlan.members,X.sidePlan.read())+' / 19',qd.诺彭的名册)}
      ${row('已到所需章节','#/quests?st=todo&av=y',eligible.length+' 项未完成')}
      ${row('章节不明','#/quests?st=todo&av=u',count(X.quests,q=>!qd[q.k]&&!q.ch)+' 项待核对')}
      ${row('觉醒前置','#/quests?st=todo&av=w','查看关联任务')}
      ${row('需要交付素材','#/quests?st=todo&av=i','查看材料与配方')}
      <p>到达章节后仍需核对前置任务和同行英雄。这里只统计手册已收录的项目。</p></section>
    </div>`;
  }
  const check=(key,label,on,disabled=false)=>`<label class="eg-check"><input type="checkbox" data-flag="${esc(key)}" ${on?'checked':''} ${disabled?'disabled':''}>${esc(label)}</label>`;
  function heroCard(i,d){
    const k=heroKeys[i],w=aw.byClass[k],hero=w.heroes[0],owner=i?'诺亚':'弥央',marker=i?'主堡 正门':'幽玄之间';
    const s=d.s,joined=!!s.team[k],done=aw.done(w,s),best=Math.max(...X.MAIN6.map(n=>plan.rank(s,k,n)));
    const qty=i?count(tasks,t=>d.qd[t]):count(memoryLabels,(_,j)=>d.f['memory'+j]);
    const routeName=i?'科维斯主堡 · 第一阶层':'亚艾提亚上层 · 天空要塞';
    const gate=!joined?'尚未记入队':done?'已觉醒':best<10?'待练至 R10':'待觉醒';
    return `<section class="eg-panel eg-hero"><header>${X.avatar(hero,55)}<div><h2>${hero}<small>${k}</small></h2><span>${X.ROLE[I.cls[k].role].name} · 初始继承人 ${owner}</span></div><em>${gate}</em></header>
      <h3>01　读通关档 · 加入</h3>
      <p>${routeName}。传送到「${marker}」，走向附近的问号。</p>
      <div class="row">${action(loc(marker),'定位地标')}${action(X.link.chara(hero),'角色资料')}
      ${joined?'<span class="eg-ok">✓ 职阶已解锁</span>':`<button class="btn sm gold" data-join="${k}" ${!d.done?'disabled':''}>记为已加入</button>`}</div>
      <h3>02　${k}达到 R10</h3><p>六人最高记录 ${joined?'R'+best:'未解锁'}。先练${owner}，再带${hero}同行。</p>
      <div class="row">${action(linkRank(k,owner),'录入'+owner+'等级')}${action(X.link.cls(k),'职阶与配装')}</div>
      <h3>03　${esc(w.name)} <small>Lv ${w.lv}</small></h3>
      ${i?`<p>先核对七位英雄的加入任务。记录只依据已解锁的职阶。</p>
        <div class="eg-inline">${w.joins.map(n=>`<a href="${X.link.chara(n)}" class="${s.team[I.heroq[n].cls]?'eg-ok':''}" title="${esc(I.heroq[n].join)}">${s.team[I.heroq[n].cls]?'✓ ':''}${n}</a>`).join('')}</div>
        <p>带${hero}到主堡第四阶层触发，完成下列委托后回女王大厅。</p>
        ${action(X.link.map(w.points[0].m,'wake='+enc(k)+'&p=0'),'第四阶层 · 触发点')}
        ${tasks.map(t=>row(t,linkQ(t),d.qd[t]?'已记完成':'查看委托',!!d.qd[t])).join('')}`:
        `<p>带${hero}触发四处回忆，在任意休息地点交流「尼娅的回忆」，再去大剑的灭光之虚。</p>
        ${memoryLabels.map((m,j)=>`<div class="eg-tick-row">${check('memory'+j,m,d.f['memory'+j],!d.done)}${action(X.link.map(w.points[j].m,'wake='+enc(k)+'&p='+j),'地图')}</div>`).join('')}
        ${action(loc('灭光之虚'),'定位灭光之虚')}`}
      <footer><small>${i?'委托':'回忆'}记录 ${qty}/${i?3:4}</small>${action(aw.link(k),done?'核对觉醒':'去记录觉醒 →','gold')}</footer>
      </section>`;
  }
  function heroes(d,preview){
    return `<div class="eg-brief"><b>读通关档继续探索</b><p>保留带通关标记的存档，选择继续游戏。休息地点可以降低等级并返还奖励经验，角色菜单可以调整同行英雄的饰品，造型中的配件可更换剑斗士的武器外观。</p>
      <div class="row">${action(route('train'),'试算降级')}${action('#/accessories','饰品库存')}${action(route('runs'),'比较新游戏＋')}</div></div>
      ${d.done||preview?`<div class="eg-note">${preview&&!d.done?'仅预览 · 在本页勾选已通关后才能记录入队和回忆。':'记录入队只勾选对应职阶，不替你填写个人等级。填错可在职阶规划里取消。'}</div>
        <div class="eg-cols">${heroCard(0,d)}${heroCard(1,d)}</div>
        <section class="eg-panel"><h2>通关支线 · 朋辈</h2><p>先完成下列前置，再带特莱登前往都市的蜜琪巴食堂附近。</p>
        ${['茱莉叶与罗密罗','15号殖民地的近况'].map(k=>row(k,linkQ(k),'普通任务',d.qd[k])).join('')}
        ${row('咱的记忆',aw.link('灵魂骇客'),'特莱登觉醒',d.s.wake['灵魂骇客'])}
        ${row('朋辈',linkQ('朋辈'),'都市 · Lv 74',d.qd['朋辈'])}</section>`:
        `<section class="eg-locked"><div class="eg-emblem">?</div><h2>两位英雄的加入路线已隐藏</h2>
          <p>记录本篇通关后显示姓名、加入地点与觉醒流程。提前查看不会改变章节。</p>
          <button class="btn" id="eg-preview">预览通关内容（含剧透）</button></section>`}
      ${sources([cite(guide,'通关解锁项目'),...(d.done||preview?[cite('https://xenoblade3.cn/情报/尼娅的回忆','回忆与交流'),cite('https://xenoblade3.cn/任务/英雄任务/女王的立场','委托与前置')]:[])])}`;
  }
  function runs(d){
    return `<div class="eg-cols eg-run">
      <section class="eg-panel"><h2>继续通关存档<small>想补完时选这个</small></h2>
      <p>读带通关标记的存档，沿用现有任务、地图和讨伐进度。可以招募通关英雄、在休息地点调低等级、继续探索。</p>
      ${action(route('heroes'),'通关解锁内容')} ${action(route('plan'),'返回查漏')}</section>
      <section class="eg-panel"><h2>新游戏＋<small>想重走剧情时选这个</small></h2>
      <p>标题画面选择新游戏＋，读通关档。角色养成和大部分装备沿用，剧情、任务和地标需重跑。珍稀种重生，已学的灵魂骇入保留。请留好原通关档。</p></section>
      </div>
      <section class="eg-panel"><h2>本机手册记录<small>不读取或改动游戏存档</small></h2>
      <div class="eg-run-list">${X.runs.list().map(r=>{
        const st=X.builds.stages.find(t=>t.id===r.stage)||X.builds.stages[0];
        return `<div class="eg-run-card ${r.id===X.runs.id?'active':''}">
          <div><b>${esc(r.name)}</b><small>${r.mode==='original'?'初始记录':r.mode==='plus'?'新游戏＋':r.mode==='import'?'导入副本':'进度副本'}${r.created?' · '+new Date(r.created).toLocaleDateString('zh-CN'):''}</small></div>
          <span>${r.finished?'已通关':esc(st.id==='s7'?'第七章':st.name)}${r.level?' · Lv '+esc(r.level):''}</span>
          <span>支线 ${count(X.quests,q=>r.quests[q.k])} / ${X.quests.length}</span><span>讨伐 ${count(X.unique,u=>r.uq[u.href])} / ${X.unique.length}</span>
          ${r.id===X.runs.id?'<b class="eg-ok">正在使用</b>':`<button class="btn sm" data-run="${r.id}">切换</button>`}</div>`;
      }).join('')}</div>
      <p>切换后重载本窗口，新开的窗口沿用选择。已打开的其他窗口保持原周目。置顶与职阶排序共用，扩展剧情记录独立。</p>
      <div class="row"><button class="btn" data-create="copy">保存进度副本</button>
      <button class="btn gold" data-create="plus" ${d.done?'':'disabled'}>另开新游戏＋</button>
      <small>${d.done?'在下方确认后创建，原记录保留。':'请在游戏通关后勾选「本篇已通关」。'}</small></div>
      <form id="eg-create" hidden><h3></h3><p></p><div class="row"><label>记录名 <input class="inp" id="eg-run-name" maxlength="16" required></label>
      <button class="btn gold" type="submit">确认创建</button><button class="btn" type="button" id="eg-cancel">取消</button></div></form>
      <div id="eg-status" role="status"></div></section>
      ${X.transfer.card()}
      <section class="eg-panel"><h2>手册怎样分开记</h2>
      <p><b>进度副本</b>　复制当前本篇记录，包括任务、需求、配置、锁定与挑战成绩。副本创建后独立保存，可随时切回。
      <br><b>新游戏＋</b>　从第一章开始。复制队伍等级、已解锁职阶、个人等级、觉醒、饰品、已制作宝石、灵魂骇入和异刃强化记录。碎片按当前余量复制，请和游戏核对。
      <br><b>另行记录</b>　章节、配置锁定、需求清单、任务、地图拾取、讨伐、再战星级和挑战成绩重新计数。游戏内的历史战绩可能仍保留。</p>
      <p>本机副本与原记录共用手册目录。换电脑前可导出本篇进度。如需连同扩展剧情和其他周目全部转移，请退出手册再备份 %LOCALAPPDATA%\\XB3Guide\\webview。</p></section>
      ${sources([cite(guide,'新游戏＋继承与重置'),cite('https://www.gamersky.com/handbook/202207/1504161.shtml','通关存档说明')])}`;
  }
  function bindRuns(host){
    X.transfer.bind(host);
    const form=host.querySelector('#eg-create'),msg=host.querySelector('#eg-status'),input=form.querySelector('input');
    let mode;
    host.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.create){
        mode=b.dataset.create;
        form.hidden=false;
        const plus=mode==='plus',t=plus?'新游戏＋':'进度副本';
        form.querySelector('h3').textContent='从「'+X.runs.label()+'」创建'+t;
        form.querySelector('p').textContent=plus?'新记录从第一章开始，保留养成和装备，任务、地图、讨伐和挑战成绩从头记。创建后仍停留在当前记录。':'复制当前本篇记录，副本可独立编辑。创建后仍停留在当前记录。';
        const names=new Set(X.runs.list().map(a=>a.name));
        let n=1;while(names.has(t+' '+n))n++;
        input.value=t+' '+n;msg.textContent='';input.select();form.scrollIntoView({block:'nearest'});
      }else if(b.id==='eg-cancel'){form.hidden=true;msg.textContent='';}
      else if(b.hasAttribute('data-run')&&!X.runs.select(b.dataset.run))msg.textContent='切换失败，请重新打开手册后核对。';
    });
    form.onsubmit=e=>{
      e.preventDefault();
      const name=input.value.trim();
      if(!name||X.runs.list().some(a=>a.name===name)){msg.textContent='请填写一个尚未使用的记录名。';input.focus();return;}
      const id=X.runs.create(mode,name);
      if(!id){msg.textContent='创建失败，请检查通关标记和本机空间。原进度保留。';return;}
      X.render();
      const status=document.querySelector('#eg-status');
      status.innerHTML=`已创建「${esc(name)}」，当前仍是「${esc(X.runs.label())}」。 <button class="btn sm" data-run="${id}">切换到新记录</button>`;
      X.updateStageBadge();
      status.scrollIntoView({block:'nearest'});
    };
  }
  const pages={plan:overview,runs,heroes};
  const bindings={runs:bindRuns,plan(host,d){
    const select=host.querySelector('#eg-focus');
    if(select)select.onchange=()=>{
      if(!Object.hasOwn(priorities,select.value)||!update({focus:select.value})){select.value=priority(d);return;}
      X.render();document.getElementById('eg-focus')?.focus({preventScroll:true});
    };
  }};
  const register=(id,draw,bind)=>{pages[id]=draw;bindings[id]=bind;};
  X.endgame={read,update,home,search,register,action,cite,sources,linkQ,linkRank,loc,route,stat,check,row,meter};
  X.page('endgame',{title:'通关指南',render(el,args,q,visit){
    const tab=Object.hasOwn(tabs,q.tab)?q.tab:'plan';
    let preview=false;
    function draw(){
      const d=read();
      el.innerHTML=`<header class="eg-head"><div><h1>通关指南</h1><span>${esc(X.runs.label())} · ${aw.chapterName(d.ch)} · ${store.get('grind',{})?.lv?'队伍':'参考'} Lv ${d.level}</span></div>
        <div>${d.ch>=7?`<label class="eg-check eg-finish"><input type="checkbox" id="eg-finish" ${d.done?'checked':''}>本篇已通关</label>`:action('#/builds/s7','设置第七章')}
        <a href="#/builds/${esc(X.stage())}">调整进度</a></div></header>
        <nav class="eg-tabs" aria-label="通关指南分栏">${Object.entries(tabs).map(([id,n])=>`<a href="${route(id)}" data-eg="${id}" ${id===tab?'aria-current="page"':''}>${n}</a>`).join('')}</nav>
        <div id="eg-body">${pages[tab](d,preview,q)}</div>`;
      const host=el.querySelector('#eg-body');
      bindings[tab]?.(host,d,q,visit);
      const finish=el.querySelector('#eg-finish');
      if(finish)finish.onchange=()=>{
        if(!X.setFinished(finish.checked)){finish.checked=!finish.checked;return;}
        X.render();
      };
      if(tab==='heroes'){
        host.onclick=e=>{
          if(e.target.id==='eg-preview'){preview=true;draw();return;}
          const k=e.target.closest('[data-join]')?.dataset.join;
          if(k&&d.done&&heroKeys.includes(k)){
            const s=plan.load();s.team[k]=1;
            if(store.set('plan',s)){draw();X.refreshWakeCount();}
          }
        };
        host.onchange=e=>{
          const k=e.target.dataset.flag;
          if(d.done&&/^memory[0-3]$/.test(k)){
            if(update({[k]:e.target.checked}))draw();else e.target.checked=!e.target.checked;
          }
        };
      }
    }
    draw();
  }});
})();

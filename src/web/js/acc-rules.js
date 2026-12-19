/* Read-only advice. Each campaign has its own ledger. The retention target
   counts interchangeable effects, never the number of unlocked catalog rows. */
(function(){
  'use strict';
  const X=window.XB3,A=X.accessories;
  // ITM_Accessory (2.0.0) Sell / Sell_dlc04. The event medal is excluded
  // separately since this data set predates its distribution.
  function blocked(id){
    return [25,116,804,805,890].includes(id)||id>=242&&id<=279||
      id>=767&&id<=776||id>=787&&id<=793||id>=824&&id<=883||
      X.fr&&[26,241].includes(id);
  }
  const families=new Map();
  for(const item of A.catalog){
    // A higher bonus coupled with a heavier penalty is a different trade.
    const key=['挑战者手套','胜利者手套','板形腰带','护盾腰带'].includes(item.n)?item.n:item.group;
    if(!families.has(key))families.set(key,[]);
    families.get(key).push(item);
    item.keepKey=key;
    item.blocked=item.variants.some(v=>blocked(v.id));
    item.event=item.variants.some(v=>v.id===37);
  }
  // Only personal resistances. Lowering the target's Break resistance is
  // an offensive effect, even though its description contains 抗性.
  for(const items of families.values()){
    const best=items.find(v=>v.best.rank===0);
    if(best&&/抗性增加|抗性$/.test(best.best.fx)){
      const type=best.best.fx.match(/([^\d%]+)抗性/)[1];
      for(const item of items)item.resist={type,name:best.n,star:best.best.stars,fx:best.best.fx};
    }
  }
  // Reuse the same candidate generator as the gear planner, including roles,
  // reaction slots, solo encounters, and situational fallbacks.
  const used=new Set([...Object.values(X.classrec.cls).flatMap(c=>c.acc||[]),
    ...(X.soulKit?.accNames||[]),...(X.challenge?.accNames||[]),...(X.lucky?.accNames||[])].map(A.group).filter(Boolean));
  for(const [role,k] of [[1,'疾风士'],[1,'重装卫士'],[2,'剑斗士'],[2,'皇家召唤师'],[3,'医护铳兵']]){
    for(const solo of [true,false]){
      const m={k,role,steps:['破防','猛击'],own:[{effect:'正面 侧面 背面'}],targets:[]};
      for(const key of A.wanted(m,{solo,high:true,mass:true,lift:true,topple:true,burst:true}).keys())used.add(key);
    }
  }
  const utility=new Set(['混沌存储器','自动平衡器','学习首饰','扩张支架','诺彭人偶','超巨大诺彭人偶','连结的结晶'].map(A.group));
  const repeatable=new Set(['shop','drop','enemy','red','blue']);
  // Only a strict improvement over *every* owned grade counts. For unsorted
  // copies, assume the lowest grade of the alternative and highest of the old.
  function stronger(a,b){
    return a.low>b.high;
  }
  function advice(s){
    const rows=new Map();
    let sell=0,optional=0,pending=0;
    for(const [key,items] of families){
      const resist=items[0].resist,cap=resist?6:s.caps?.[key]||3;
      const held=items.filter(item=>s.counts[item.n]).map(item=>{
        const n=item.n,part=A.split(s,item),lots=A.lots(s,item);
        const low=Math.min(...lots.map(l=>l.v.power));
        const high=part.pending?item.best.power:Math.max(...lots.map(l=>l.v.power));
        return {n,item,...part,lots,low,high};
      }).sort((a,b)=>b.low-a.low);
      const target=resist&&held.find(t=>t.n===resist.name);
      const known=target?.grades[resist?.star]||0,unsorted=target?.pending||0;
      const rowsToShow=held.slice();
      if(resist&&!target){
        const item=A.byName.get(resist.name);
        rowsToShow.push({n:item.n,item,...A.split(s,item),lots:[],low:item.best.power,high:item.best.power});
      }
      for(const r of rowsToShow){
        const {n,item,total,lots}=r;
        const locked=!!s.locks?.[n],blocked=item.blocked||item.event;
        const above=held.filter(t=>t!==r&&stronger(t,r));
        const better=above.reduce((acc,t)=>acc+t.total,0);
        // Resistance goals count only the strongest grade. Until then, fill the
        // six slots from the same name in descending grade, never another name.
        const targetName=resist&&n===resist.name;
        const slots=resist?(targetName?cap:0):Math.max(0,cap-better);
        const keep=locked||blocked?total:Math.min(total,slots);
        const temporary=targetName&&!unsorted?Math.max(0,Math.min(cap,keep)-known):0;
        const excess=total-keep;
        // Rare, utility and explicitly reserved items don't enter the optional
        // list. Only recommend giving up the last copy for repeatable sources.
        const unused=!X.fr&&!used.has(item.group);
        const special=utility.has(item.group);
        const repeat=item.sources.some(t=>repeatable.has(t.kind));
        const eligible=!resist&&unused&&!special&&!s.caps?.[key]&&!blocked&&!locked&&!excess;
        const situational=/抗性|夜晚|白天|室[内外]|封锁|飞行生物|持续时间|减益效果|移动时/.test(item.best.fx);
        // Retain a fallback for specific fights. Don't suggest discarding a
        // stronger piece on which a separate replacement suggestion depends.
        const supportsSale=eligible&&held.some(t=>stronger(r,t)&&
          t.total+held.filter(o=>stronger(o,t)).reduce((sum,o)=>sum+o.total,0)>cap);
        const reserve=supportsSale?total:!repeat||situational&&better===0?1:0;
        const review=eligible?Math.max(0,keep-reserve):0;
        const amount=excess||review;
        let remaining=amount;
        const cuts=[];
        // A.lots is lowest grade first. For partial sales of a mixed,
        // unsorted stack the number is known, but the exact grades aren't.
        if(!r.pending||amount===total){
          for(const l of lots){
            const num=Math.min(remaining,l.qty);
            if(num)cuts.push({star:l.star,qty:num});
            remaining-=num;
          }
        }
        const kind=excess?'sell':eligible?'review':'keep';
        const reason=locked?'已锁定':item.blocked?'不可出售':item.event?'活动限定':
          resist?(!targetName?'同效果下位饰品':excess?'同名超过 6 件':unsorted?'待确认':
            temporary?'同名低档补位':known>=cap?'最高档已齐':'抗性留用'):
          excess?(better?'上位替代':'超过保留数'):review?'配装未用':
          special?'特殊用途':eligible?'留作备用':unused?'预留备用':'配装候选';
        rows.set(n,{...r,resist,known,unsorted,temporary,locked,blocked,cap,kind,reason,better,above,unused,special,repeat,situational,
          sell:excess,review,amount,keep:total-amount,cuts});
        sell+=excess;optional+=review;pending+=r.pending;
      }
    }
    return {rows,sell,optional,pending};
  }
  // A partial sale of mixed, unidentified grades may need manual input.
  function canRecord(r){
    return !!r?.amount&&(r.cuts.length>0||r.pending===r.total);
  }
  function recordSale(s,r){
    if(!canRecord(r))return false;
    for(const cut of r.cuts)if(cut.star&&s.grades[r.n])s.grades[r.n][cut.star]-=cut.qty;
    return A.setCount(r.n,r.keep,s);
  }
  Object.assign(A,{advice,used,canRecord,recordSale});
})();

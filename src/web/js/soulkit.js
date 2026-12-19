/* Single-character Soulhacker palettes. Only the six protagonists use these
   arts. Each row pairs an Agnus art (left) with a Keves art (right). */
(function(){
  'use strict';
  const X=window.XB3;
  if(X.fr)return;
  const {store,enc,plan:P,accessories:A}=X,job='灵魂骇客',c=X.idx.cls[job];
  const words=s=>s.split(' ').filter(Boolean);
  const hacks=new Map(X.soulhack.map(a=>[a.n,a]));
  const profiles=[
    {
      name:'力量之魂',role:2,style:'爆发收尾',intro:'把最高伤害留给连击末段。对高等级敌人优先补命中，减少收尾落空。',
      left:'相扑重压 英麦曼机动 战斗费洛蒙 国王痛击 鲨鱼冲击 最终之羽 了结之枪 水生导弹 泡影之楔 嚼食火箭 蝶之粉',
      right:'雷霆之攫 双重噬咬 气球毒气 犄角之舞 飞龙闪击 光辉战技 飞龙风暴 掘洞 真空吸引',
      burstLeft:'龙之号令 电流之肤 战斗费洛蒙 水生导弹 鲨鱼冲击 最终之羽 了结之枪 嚼食火箭 蝶之粉',
      burstRight:'精神波动 双重噬咬 气球毒气 犄角之舞 飞龙闪击 光辉战技 飞龙风暴 掘洞 真空吸引',
      skills:'危险尖爪 攻击者真髓 大地战士 暴戾帝王 大地能量 声援再补充 奇袭一击 加速度攻击 惊人的成长 战术观 剩余动力 天空霸者 加速器官',
      gems:'弱点分析 斩铁 命中技巧 强化连击 杀气消除 双击',
      acc:'豪杰护肩 纤维绷带 鲜红头带 陶瓷腰带 碳素手套 白金方块'
    },{
      name:'命中之魂',role:2,style:'侧面破防',intro:'从侧翼发起连击，观察敌人状态再接下一步。用回避战技躲开范围攻击，减少被打断的机会。',
      left:'鹰飞弹 水生导弹 英麦曼机动 相扑重压 战斗费洛蒙 鲨鱼冲击 嚼食火箭 最终之羽 了结之枪 蝶之粉',
      right:'光辉战技 双重噬咬 飞龙风暴 双重拍击 飞龙闪击 气球毒气 犄角之舞 真空吸引 掘洞',
      burstLeft:'鹰飞弹 水生导弹 电流之肤 战斗费洛蒙 鲨鱼冲击 嚼食火箭 最终之羽 了结之枪 蝶之粉',
      burstRight:'光辉战技 精神波动 飞龙风暴 双重噬咬 双重拍击 飞龙闪击 气球毒气 犄角之舞 真空吸引 掘洞',
      skills:'国王威望 大地能量 危险尖爪 声援再补充 攻击者真髓 奇袭一击 加速度攻击 暴戾帝王 大地战士 惊人的成长 加速器官 战术观',
      gems:'双击 弱点分析 强化连击 斩铁 命中技巧 杀气消除',
      acc:'破防别针 疾风手环 量子围巾 鲜红头带 陶瓷腰带 白金方块'
    },{
      name:'顽强之魂',role:1,style:'格挡承伤',intro:'站在队伍对面，让敌人背朝队友。先拉稳仇恨，再开防御态势，避免减攻影响起手。',
      left:'甲壳防御 蝶之粉 水生导弹 战斗费洛蒙 英麦曼机动 吸血蝙蝠 嚼食火箭 最终之羽 了结之枪',
      right:'野兽咆哮 斩首攻击 双重攻击 龙之毒气 飞龙风暴 光辉战技 犄角之舞 真空吸引 双重噬咬 掘洞',
      skills:'自然格挡 防卫者真髓 吸收之盾 双角威慑 尖刺皮肤 沉重装甲 帝王之心 物理吸收 精神吸收 防卫时刻 反射装甲 回复生命 过量装甲',
      gems:'铜墙铁壁 斗气满溢 钢之肉体 危险存在 绝对反击',
      acc:'传说咬咬 坚固弱点护具 坚硬支援器 钛制护颊 强健脚环'
    },{
      name:'闪避之魂',role:1,style:'回避牵制',intro:'让敌人持续朝向自己。把回避战技分开用，给下一次重击留一个能躲的窗口。',
      left:'铁甲守护 蝶之粉 嚼食火箭 水生导弹 催眠灯 战斗费洛蒙 英麦曼机动 最终之羽 了结之枪',
      right:'野兽咆哮 飞龙风暴 光辉战技 龙之毒气 深潜重压 斩首攻击 真空吸引 双重噬咬 掘洞',
      skills:'空气身躯 回避攻击 防卫者真髓 闪避加速 双角威慑 反制拳击 回避一对一 加速器官 沉重装甲 帝王之心 轻敏移动 回复生命 防卫时刻',
      gems:'顺风而行 斗气满溢 钢之肉体 危险存在 双击',
      acc:'钛制支援器 冠军戒指 传说咬咬 战术手套 钛制护颊'
    },{
      name:'治疗之魂',role:3,style:'群疗救场',intro:'靠近承伤队友，保留一次直接回复应对残血。倒下多人时先救另一名治疗者。',
      left:'治疗之力 龙之号令 吸血蝙蝠 蝶之粉 战斗费洛蒙 水生导弹 催眠灯 嚼食火箭 最终之羽',
      right:'培植生命 真空吸引 总攻击 蛇眼 光辉战技 飞龙风暴 双重噬咬 掘洞',
      skills:'治疗者真髓 慈悲女王 药草知识 紧急加速 王族助手 大地能量 大地慈心 声援再补充 分散治愈 瞬间补充 小憩片刻 自我牺牲治愈',
      gems:'生命背负者 炼气救命 治愈熏风 双击 钢之肉体',
      acc:'全知头冠 清净首饰 急救头巾 慈悲耳环 献身首饰'
    },{
      name:'多重之魂',role:3,style:'增益支援',intro:'先给队友上增益，再处理减益和救助。回复力偏低，建议由另一位治疗者负责主要回复。',
      left:'战斗费洛蒙 蝶之粉 龙之号令 治疗之力 吸血蝙蝠 水生导弹 催眠灯 鹰飞弹 嚼食火箭 最终之羽',
      right:'总攻击 培植生命 蛇眼 真空吸引 光辉战技 飞龙风暴 双重噬咬 掘洞',
      skills:'刚力支援 大地能量 声援再补充 大地慈心 王族助手 紧急加速 慈悲女王 药草知识 治疗者真髓 小憩片刻 瞬间补充 回复生命',
      gems:'强化祝福 祝词精炼 炼气救命 生命背负者 治愈熏风 双击',
      acc:'疾风手环 手足徽章 诺彭之带 献身首饰 急救头巾 全知头冠'
    }
  ];
  const benefits={
    豪杰护肩:'猛击增伤',纤维绷带:'浮空增伤',鲜红头带:'暴击率',陶瓷腰带:'攻击力',碳素手套:'补命中',白金方块:'融合增伤',
    破防别针:'降低破防抗性',疾风手环:'开场填充左栏',量子围巾:'延长破防',传说咬咬:'持续拉仇恨',
    坚固弱点护具:'格挡率',坚硬支援器:'格挡回充',钛制护颊:'最大 HP',强健脚环:'战技减伤',
    钛制支援器:'敏捷',冠军戒指:'回避拉仇恨',战术手套:'战技回避',全知头冠:'回复力',清净首饰:'回复量',
    急救头巾:'救助速度',慈悲耳环:'濒死回充',献身首饰:'救助回充',手足徽章:'非防卫者受锁定回充',诺彭之带:'保留填充'
  };
  const gems={
    弱点分析:'暴击增伤',斩铁:'提升攻击力',命中技巧:'补足灵巧',强化连击:'取消增伤',杀气消除:'减少战技仇恨',双击:'增加普攻次数',
    铜墙铁壁:'提高格挡率',斗气满溢:'提高战技仇恨',钢之肉体:'提高最大 HP',危险存在:'开场拉仇恨',绝对反击:'受击反击',
    顺风而行:'提高敏捷',生命背负者:'提升回复力',炼气救命:'加快救助',治愈熏风:'提高救起时的血量',
    强化祝福:'提高增益强度',祝词精炼:'延长增益时间'
  };
  // Resolve the two columns independently so a missing opener doesn't move
  // a learned finisher onto a different button. Reserve later first choices.
  function palette(profile,opts,full,known,slots){
    const can=a=>a&&(full||a.init||known[a.k]);
    const burst=opts.chain==='burst'&&profile.role===2,water=opts.land==='water';
    function column(order,extra,fac,count){
      const pool=[...new Set([...words(order),...words(extra)])].map(n=>hacks.get(n))
        .filter(a=>a?.t==='a'&&a.fac===fac);
      const result=pool.slice(0,count).map(a=>can(a)?a:null);
      const positional=a=>/侧面|背面|正面/.test(a?.fx||'');
      for(let i=0;i<count;i++)if(!result[i]){
        result[i]=pool.find(a=>can(a)&&!result.includes(a)&&(!positional(a)||!result.some(positional)))||null;
      }
      return result;
    }
    const left=column(burst?profile.burstLeft:profile.left,
      '蝶之粉 水生导弹 嚼食火箭 吸血蝙蝠 最终之羽 鲨鱼冲击 泡沫迷雾 剧毒酸液 爪击镭射 催眠术 诡计投射 加特林连啄 歼灭光束 泡影之楔',
      '安格努斯',slots);
    const right=column(burst?profile.burstRight:profile.right,'双重噬咬 真空吸引 掘洞','科维斯',3);
    // Two simultaneous evades would waste a defensive window.
    const evade=a=>a&&/(^| )回避( |$)/.test(a.fx);
    const pair=left.findIndex((a,i)=>evade(a)&&evade(right[i]));
    if(pair>=0){
      const other=right.findIndex((a,i)=>!evade(a)&&!evade(left[i]));
      if(other>=0)[right[other],right[pair]]=[right[pair],right[other]];
    }
    const arts=[...left,...right].filter(Boolean),has=name=>arts.some(a=>a.n===name);
    const healing=has('治疗之力')||has('培植生命');
    const buffs=arts.some(a=>a.kind==='增益效果'||a.n==='龙之号令');
    const validSkill=n=>{
      if(['药草知识','紧急加速'].includes(n))return healing;
      if(n==='刚力支援')return buffs;
      if(n==='国王威望')return arts.some(a=>['破防','倒地','浮空','眩晕'].includes(X.combo.reaction(a.fx)?.step));
      return true;
    };
    const skills=[...new Set(words(profile.skills+' 大地能量 声援再补充 炽热之魂 回复生命 反减益效果体质 沉重装甲 自然格挡 空气身躯 过量装甲 小憩片刻')
      .map(n=>water?({大地能量:'活鳃之息',大地战士:'流水战士'}[n]||n):n))]
      .filter(validSkill).map(n=>hacks.get(n)).filter(a=>a?.t==='s'&&can(a)).slice(0,slots);
    const steps=[...new Set(arts.map(a=>X.combo.reaction(a.fx)?.step).filter(Boolean))];
    const validAcc=n=>{
      if(['豪杰护肩','纤维绷带'].includes(n))return steps.includes('猛击');
      if(['破防别针','量子围巾'].includes(n))return steps.includes('破防');
      if(n==='清净首饰')return healing;
      if(n==='疾风手环')return left.some(Boolean);
      return true;
    };
    const targets=words(profile.acc).filter(validAcc).map(n=>({names:[n],note:benefits[n]}));
    const jewels=words(profile.gems).filter(n=>!['强化祝福','祝词精炼'].includes(n)||buffs);
    return {left,right,skills,steps,arts,has,targets,jewels,burst,validAcc};
  }
  function strategy(p,kit){
    const {has,steps,burst}=kit,tips=[];
    const add=(n,t)=>{if(has(n))tips.push([n,t]);};
    if(p.role===2){
      add('鹰飞弹','绕到侧面再出手。破防成功后再衔接倒地。');
      add('战斗费洛蒙','靠近输出队友开场施放，先提高攻击与暴击。');
      add('气球毒气','用命中取得补充力量，留给后续高伤战技。');
      if(has('水生导弹'))add('水生导弹','看见破防图标再按。要留住右侧收尾技时，单放左栏。');
      add('英麦曼机动','敌人倒地后接浮空，给猛击留出时间。');
      if(burst){
        add('电流之肤','倒地后接晕眩，成功再用爆裂。');
        add('精神波动','看到晕眩后单放右栏，避免提前交掉爆裂。');
      }else add('相扑重压','等目标浮空后尽早融合收尾，平时不要耗掉这一格。');
      if(!tips.length)add('双重噬咬','接在自动攻击或其他战技之后取消出手，吃取消增伤。');
    }else if(p.role===1){
      add('野兽咆哮','靠近敌群先拉仇恨，让队友有时间展开。');
      add('斩首攻击','对主目标补仇恨，防止它转向治疗者。');
      add('龙之毒气','敌人转火时尝试施加锁定目标。');
      add('甲壳防御','仇恨稳定后再开，防御提高但攻击下降。');
      add('铁甲守护','稳住仇恨后开回避态势，注意攻击下降。');
      add('飞龙风暴','在敌人重击命中前出手，用回避躲过伤害。');
      add('嚼食火箭','留意敌人的出招动作，单放左栏也能回避。');
      add('光辉战技','留给下一次重击，与其他回避战技错开。');
      if(!has('野兽咆哮')&&!has('斩首攻击')&&!has('龙之毒气'))tips.unshift(['仇恨缺口','当前缺少稳定拉怪战技，暂时给另一位防卫者主扛。']);
    }else{
      add('总攻击','站在队伍中间施放，提高填充速度和暴击伤害。');
      add('战斗费洛蒙','给输出队友补攻击与暴击，开连锁前确认增益还在。');
      add('蝶之粉','敌人放范围战技前先补防御。');
      add('培植生命','在队伍能站住的位置铺再生领域。');
      add('治疗之力','队友集体掉血时靠近人群抬血，不必等另一侧充满。');
      add('龙之号令','我方中了减益时优先净化，顺带提供补充力量。');
      add('真空吸引','靠近受伤队友命中敌人，给自己周围的队友回血。');
      if(!has('治疗之力')&&!has('培植生命'))tips.unshift(['回复缺口','当前还没有群体直接回复和再生领域，建议再带一名治疗者。']);
      if(p.name==='治疗之魂')tips.sort((a,b)=>Number(['治疗之力','培植生命'].includes(b[0]))-Number(['治疗之力','培植生命'].includes(a[0])));
    }
    if(!tips.length)tips.push(['起手','等防卫者拉稳仇恨后出手，先用普攻积攒左栏填充。']);
    if(p.role===2&&steps.length){
      const line=burst?['破防','倒地','眩晕','爆裂']:['破防','倒地','浮空','猛击'];
      const missing=line.filter(n=>!steps.includes(n));
      tips.push(['配队',missing.length?'由队友补上'+missing.join('、')+'，连击按状态逐段接。':'四段齐全。逐段确认状态，收尾战技留到最后。']);
    }
    return tips;
  }
  function solve(opts={}){
    const s=P.load(),field=X.field.context(),level=X.field.level(),full=opts.view==='goal';
    const profile=profiles.find(p=>p.name===opts.spirit)||profiles[0];
    const ranks=X.MAIN6.map(w=>({w,r:s.team[job]?P.rank(s,job,w):0}));
    const current=ranks.find(t=>t.w===opts.who)||ranks.reduce((a,b)=>a.r>=b.r?a:b);
    const record=store.get('soul',{})||{},known=a=>!!(a.init||record[a.k]);
    const chain=opts.chain==='burst'||opts.chain==='smash'?opts.chain:X.combo.modeOf(s)==='burst'?'burst':'smash';
    const land=opts.land==='water'?'water':'land';
    const slots=full||level>=40?3:level>=20?2:1,accSlots=full?3:A.slots(level);
    const ideal=palette(profile,{chain,land},true,record,3);
    const kit=full?ideal:palette(profile,{chain,land},false,record,slots);
    const target=new Set([...ideal.arts,...ideal.skills]);
    const gaps=[...target].filter(a=>!known(a)).sort((a,b)=>Number(a.lv>field.cap)-Number(b.lv>field.cap)||a.lv-b.lv);
    const mastered=X.soulhack.filter(known),artCount=mastered.filter(a=>a.t==='a').length;
    const inv=A.state(),made=X.gemPlan.made();
    const member={role:profile.role,k:job,spirit:profile.name,driver:true,steps:kit.steps,acceptAccessory:kit.validAcc,
      duty:profile.name==='命中之魂'?'breaker':'',own:kit.right.filter(Boolean).map(a=>({effect:a.fx})),
      master:kit.left.filter(Boolean).map(a=>({effect:a.fx})),acc:kit.targets.slice(0,accSlots)};
    const useStock=!full&&inv.active;
    if(useStock){
      member.acc=kit.targets.slice();
      A.assign([member],accSlots,{burst:kit.burst,lift:kit.steps.includes('猛击'),topple:kit.steps.includes('倒地')},inv);
    }
    const accessories=member.acc.map(r=>{
      const n=r.names[0],item=A.byName.get(n),lots=A.lots(inv,item);
      const star=useStock?r.star:lots.findLast(l=>l.star)?.star||0;
      return {n,note:r.note,star,count:inv.counts[n]||0,fx:item.variants.find(v=>v.stars===star)?.fx||''};
    });
    // Keep recipe links when no suitable gem has been recorded yet.
    const ordered=kit.jewels.slice();
    if(!full)ordered.sort((a,b)=>Number(!!made[b])-Number(!!made[a]));
    const jewels=ordered.slice(0,slots).map(n=>({n,lv:made[n]||0,note:gems[n]}));
    const role=c.soulRoles.find(t=>t.name===profile.name),rank=full?20:current.r;
    const stats=Object.entries({Strength:'攻击',Dex:'灵巧',Agility:'敏捷',HpMax:'HP',PowHeal:'回复'}).map(([k,label])=>[label,role.revisions[k][Math.max(0,rank-1)]]);
    return {profile,level,rank,current,ranks,full,chain,land,inv,useStock,kit,target,gaps,known,slots,accSlots,
      stats,accessories,jewels,artCount,skillCount:mastered.length-artCount,tips:strategy(profile,kit),cap:field.cap,
      talent:c.arts.find(a=>a.talent),preview:!full&&!current.r};
  }
  const route=(spirit,who)=>'#/soulkit'+(spirit?'?spirit='+enc(spirit)+(who?'&who='+enc(who):''):'');
  const search=()=>[{t:'配装',n:'灵魂骇客配装',alias:'灵魂骇入 配装专题',h:route(),s:'三类六魂 · 战技、技能、宝珠与饰品',ic:()=>X.ico.job(c,23)},
    ...profiles.map(p=>({t:'配装',n:p.name,alias:'灵魂骇客 '+p.style,s:X.ROLE[p.role].name+' · '+p.style,h:route(p.name),ic:()=>X.ico.role(p.role,19)}))];
  X.soulKit={profiles,solve,route,search,job,c,accNames:Object.keys(benefits)};
})();

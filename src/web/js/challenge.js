/* Challenge builds use a fresh snapshot. Neither saved training locks nor
   completion incentives can change the combat search. No store writes here. */
(function(){
  'use strict';
  const X=window.XB3;
  if (X.fr) return;
  const {idx:I,plan:P,MAIN6,combo}=X;
  const SOUL='灵魂骇客', FLASH='闪光击剑士', START='随时都能上',NOAH='诺亚';
  const words = s=>s ? s.split(' ').filter(Boolean) : [];
  const lines={smash:['破防','倒地','浮空','猛击'],burst:['破防','倒地','眩晕','爆裂']};
  const pools=Object.values(I.cls).filter(c=>c.affinity.length);
  const realRank=(s,k,w)=>s.team[k] ? P.rank(s,k,w) : 0;
  const jobs = {
    // Preferred class arts only. Advice is derived from the final loadout.
    剑斗士:'大地之击 剑刃强袭 暗影之眼',
    闪光击剑士:'抹销一闪 十字冲击 反逆之刃',
    全金属猎豹:'快速射击 致命枪弹 拆解',
    攻骑士:'闪光流动 腾空强击 神秘视觉',
    光剑士:'双旋斩II 火花终结 光束爆裂',
    武术家:'脉冲波 胡狼尖爪 爆轰一击',
    武翔士:'无双炎刃 红莲枪破 猛火乱舞',
    皇家召唤师:'召唤元素 元素射击 星辰坠击',
    破碎士:'战锤前突 加农球弹 热情澎湃',
    机械刺客:'暴君十字 致命啃咬 毁灭杀戮',
    幻弓士:'迅速射击 土流坍崩 护持力量',
    雅姆匠人:'人生走马灯 蓄劲提升 延伸斩击',
    重装卫士:'重装冲锋 猛砸 百变机枪塔',
    孤独流浪者:'千刃天翔 鬼斩刃 漩风',
    诺彭勇者:'三重斩 光谱斩击 火花幻象',
    失落尖兵:'万钧强击 护盾之墙 电子领域',
    疾风士:'彩蝶刃 大斩击 空中獠牙',
    守卫指挥官:'护盾痛击 高贵嘲讽 宏伟防护',
    命巫女:'救赎 圣剑猛斩 水花',
    战地医护员:'治疗弹 多重爆破 净化弹',
    医护铳兵:'环绕治疗 力量之环 涡流',
    宝石巧匠:'神圣之刃 黄金之心 棱镜之环',
    雅乐士:'大轮花 道返 丛时雨',
    星辉士:'圣灵之光 共振旗帜 和谐治愈',
    炼世士:'破军 翔流 冥加',
    战略士:'无相刃 雀蜂 幻月',
    战术士:'天风 胧影 逆浪'
  };
  // Duty order reflects what each encounter needs. Grade and available
  // reactions are assessed separately, never use training aptitude as damage.
  const preferred={
    lead:'光剑士 剑斗士 闪光击剑士 攻骑士 武术家 全金属猎豹 武翔士 皇家召唤师',
    rush:'全金属猎豹 武术家 剑斗士 皇家召唤师 光剑士 武翔士 闪光击剑士',
    speed:'光剑士 武术家 全金属猎豹 剑斗士 攻骑士',
    burst:'攻骑士 雅姆匠人 剑斗士 武术家 光剑士',
    solo:'全金属猎豹 武术家 攻骑士 疾风士 光剑士 闪光击剑士',
    tank:'诺彭勇者 孤独流浪者 疾风士 守卫指挥官 重装卫士 失落尖兵',
    wall:'重装卫士 守卫指挥官 诺彭勇者 失落尖兵 孤独流浪者 疾风士',
    healer:'命巫女 战地医护员 医护铳兵 宝石巧匠 炼世士 战略士 战术士',
    engine:'雅乐士 星辉士 宝石巧匠 命巫女 战略士 医护铳兵',
    buff:'宝石巧匠 星辉士 雅乐士 战略士 命巫女 医护铳兵',
    breaker:'攻骑士 光剑士 剑斗士 雅姆匠人 诺彭勇者 闪光击剑士',
    damage:'攻骑士 光剑士 闪光击剑士 剑斗士 武术家 武翔士 全金属猎豹',
    second:'孤独流浪者 诺彭勇者 失落尖兵 疾风士 重装卫士 守卫指挥官'
  };
  const prefs=Object.fromEntries(Object.entries(preferred).map(([k,v])=>[k,words(v)]));
  const roles={lead:2,rush:2,speed:2,burst:2,solo:2,tank:1,wall:1,healer:3,engine:3,buff:3,breaker:2,damage:2,second:1};
  // Only actual reactions change a combo. A name or a conditional damage
  // bonus (e.g. 权威之剑) does not. Gauntlet recruits have no fixed route.
  const reaction=a=>combo.reaction(a?.effect ?? a?.fx);
  const stepOf=a=>reaction(a)?.step;
  function fitsRoute(ctx,a){
    const step=stepOf(a);
    return !step || ctx.g.solo || ctx.route.includes(step);
  }
  function routeTalent(ctx,p,c,talent){
    if(talent && fitsRoute(ctx,talent))return talent;
    // An incompatible native talent cannot simply be unequipped. Only a
    // talent that this member has mastered at R20 can replace it.
    const choices=Object.values(p.talents).filter(a=>a.src!==c.name && fitsRoute(ctx,a));
    const score=a=>{
      const wrongBonus=ctx.burst?/浮空特效/.test(a.effect):/晕眩特效|眩晕特效/.test(a.effect);
      return (I.cls[a.src].role===c.role?4:0)+(stepOf(a)===ctx.route[3]?2:0)-(wrongBonus?1:0);
    };
    return choices.sort((a,b)=>score(b)-score(a))[0];
  }
  // Read the equipped slots again after substitutions and fusion row swaps.
  // Both the overview and per-character advice consume this same list.
  function equipLinks(ctx,m){
    const links=[];
    if(m.k&&!m.lucky){
      for(const [source,arts] of [['职业',m.own],['大师',m.master],['天赋',[m.talent]]]){
        arts.forEach((art,row)=>{
          const fx=reaction(art);
          if(!fx || links.some(a=>a.step===fx.step))return;
          links.push({...fx,art,source,row});
        });
      }
      links.sort((a,b)=>ctx.route.indexOf(a.step)-ctx.route.indexOf(b.step));
    }
    m.links=links;
    m.steps=links.map(a=>a.step);
  }
  const availableArt=(a,w)=>a && a.mastery!=='英雄独有' && combo.canUse(a,w,false);
  function personal(s,w){
    const known = pools.filter(c=>realRank(s,c.name,w)>0);
    const masters={},skills={},talents={};
    for(const c of known){
      const r=realRank(s,c.name,w);
      for(const a of c.arts){
        if(!availableArt(a,w)) continue;
        const lv=+(/Lv\.?([0-9]+)/.exec(a.mastery)?.[1]||0);
        if(!lv || r<lv) continue;
        const art={...a,src:c.name,lv,faction:c.faction};
        if(a.talent){ if(lv===20)talents[a.name]=art; }
        else masters[a.name]=art;
      }
      for(const a of c.skills){
        const m=I.skillSrc[a.name];
        if(m && m.cls===c.name && m.lv<=r) skills[a.name]={...m,name:a.name,rank:r};
      }
    }
    return {w,known,masters,skills,talents};
  }
  // A position bonus and a combo bonus are distinct. Limit each palette
  // even when substituting for a locked art.
  const pos=a=>/侧面|正面|背面/.test(a.effect);
  const field=a=>a.type==='领域设置'||/^领域 /.test(a.effect);
  const artOrder={
    lead:'万钧强击 十字冲击 光束爆裂 千刃天翔 胡狼尖爪 暗影之眼 腾空强击 脉冲波 大地之击 火花终结',
    rush:'脉冲波 大地之击 胡狼尖爪 拆解 万钧强击 十字冲击 光束爆裂 千刃天翔',
    breaker:'三重斩 人生走马灯 闪光流动 护盾痛击 红莲枪破 千刃天翔 光束爆裂 十字冲击',
    tank:'护盾痛击 三重斩 人生走马灯 红莲枪破 光束爆裂 千刃天翔 猛砸 光辉之环 大斩击',
    healer:'多重爆破 雀蜂 三重斩 人生走马灯 护盾痛击 无相刃 水之心灵 暗影之眼',
    engine:'大轮花 暗影之眼 共振旗帜 多重爆破 雀蜂 神工雕刻 三重斩 人生走马灯 无相刃',
    damage:'三重斩 人生走马灯 闪光流动 千刃天翔 光束爆裂 十字冲击 万钧强击 脉冲波 胡狼尖爪',
    solo:'无双炎刃 腾空强击 胡狼尖爪 快速射击 大斩击 十字冲击 暗影之眼 万钧强击'
  };
  const misc = '胡狼尖爪 腾空强击 暗影之眼 十字冲击 大斩击 大地之击 无相刃 夜晚狩猎 拆解 脉冲波 火花终结 雀蜂 多重爆破 猛砸 撞连 逆浪';
  const row = (a,key)=>{const i=a.findIndex(x=>x.name===key); if(i>0) a.unshift(...a.splice(i,1));};
  function palette(ctx,p,c,duty,driver,lucky) {
    const k=c.name, w=p.w;
    const own=c.arts.filter(a=>availableArt(a,w));
    const base=own.filter(a=>!a.talent), native=own.find(a=>a.talent);
    let talent=native && {...native,src:k};
    const burst=ctx.burst, fmj=ctx.g.solo && k==='全金属猎豹';
    if(lucky) talent={...I.art['无限之剑'],src:'诺亚专属'};
    else if(!fmj){
      const use=n=>{
        const a=p.talents[n];
        if(a && a.src!==k)talent=a;
      };
      if(c.role===3 && duty!=='healer' && k!=='雅乐士') use('辉煌旋律');
      if(burst && c.role===3 && duty==='healer') use('崩突');
      if(driver && !burst && !ctx.g.solo && c.role===2 && stepOf(talent)!=='猛击') use('圣剑强袭');
    }
    talent=routeTalent(ctx,p,c,talent);
    if(!talent)return null;
    const side=words(jobs[k]);
    const dutyKey={buff:'engine',wall:'tank',second:'tank',speed:'lead',burst:'breaker'}[duty]||duty;
    let extra='';
    if(lucky) side.splice(0,3,...X.lucky.arts(ctx.s,c).picks);
    else if(k==='武术家' && !burst) side[2]='专心一志';
    else if(k==='医护铳兵' && burst) side[2]='溅射爆裂';
    if(!lucky && k==='剑斗士' && driver && !ctx.mass && !ctx.burst && p.masters['万钧强击']) side[0]='裂空斩';
    if(!lucky && k==='雅乐士' && !burst)side[1]='双月';
    if(burst && k==='光剑士')side[2]='利刃痛击';
    if(burst && k==='孤独流浪者')side[0]='九死一杀';
    if(burst && k==='失落尖兵')side[0]='嘲讽脉冲';
    if(fmj&&!lucky) extra='无双炎刃 腾空强击 胡狼尖爪';
    else if(burst) extra=({breaker:'三重斩 人生走马灯 护盾痛击 红莲枪破',tank:'护盾痛击 红莲枪破 三重斩 人生走马灯',healer:'溅射爆裂 道返',engine:'溅射爆裂 道返',damage:'三重斩 人生走马灯 溅射爆裂 道返'})[dutyKey]||'';
    else if(duty==='second')extra='千刃天翔 光束爆裂 护盾痛击 三重斩 人生走马灯';
    else if(duty==='damage')extra='千刃天翔 光束爆裂 万钧强击 三重斩 人生走马灯';
    else if(driver && !ctx.g.solo && stepOf(talent)==='猛击')extra='十字冲击 光束爆裂 千刃天翔';
    else if(k==='星辉士')extra='暗影之眼';
    else if(k==='雅乐士')extra='多重爆破 人生走马灯';
    const selected=[],master=[],effects=new Set();
    let positions=0,fields=0;
    const add=(a,list)=>{
      if (!a || !fitsRoute(ctx,a) || list.some(b=>b.name===a.name))return;
      const step=stepOf(a);
      if(list===master && (step && effects.has(step) || a.faction===c.faction ||
        a.src===k || selected.some(b=>b.name===a.name)))return;
      if(list===master && c.role===1 && ['暗影之眼','夜晚狩猎','死亡禁区'].includes(a.name))return;
      if(pos(a)&&positions>=(k==='全金属猎豹'?3:2))return;
      if(field(a)&&fields>=(k==='星辉士'?2:1))return;
      if(pos(a))positions++;
      if(field(a))fields++;
      if(step)effects.add(step);
      list.push(a);
    };
    for(const n of [...side,...base.map(a=>a.name)]){
      if(selected.length===3)break;
      add(base.find(a=>a.name===n),selected);
    }
    if(stepOf(talent))effects.add(stepOf(talent));
    const order=words([extra,artOrder[dutyKey],c.role===1?'疾风刃 猛砸 光辉之环 大斩击 护盾之墙':'' ,misc].filter(Boolean).join(' '));
    for(const n of [...new Set(order)]){
      if(master.length>=ctx.slots)break;
      add(p.masters[n],master);
    }
    // Put the physical smash in the same row as a hard-hitting class art.
    if(master.some(a=>a.name==='万钧强击') && !lucky){
      row(master,'万钧强击');
      row(selected,({剑斗士:'大地之击',闪光击剑士:'抹销一闪',机械刺客:'毁灭杀戮',雅姆匠人:'延伸斩击'})[k]);
    }
    return {own:selected,master,talent,steps:lucky?[]:[...effects]};
  }

  const soulPick={
    2:['掘洞 犄角之舞 飞龙风暴 组合强打 飞龙闪击 双重噬咬 光辉战技 真空吸引','鹰飞弹 鲨鱼冲击 相扑重压 水生导弹 最终之羽 泡影之楔 战斗费洛蒙','危险尖爪 战术观 攻击者真髓 大地战士 暴戾帝王 奇袭一击 剩余动力 声援再补充'],
    1:['野兽咆哮 龙之毒气 飞龙风暴 光辉战技 真空吸引 掘洞 双重噬咬','水生导弹 英麦曼机动 鹰飞弹 甲壳防御 蝶之粉 喷射水柱','自然格挡 沉重装甲 帝王之心 防卫者真髓 双角威慑 吸收之盾 防卫时刻 空气身躯'],
    3:['培植生命 真空吸引 总攻击 蛇眼 双重噬咬 掘洞','治疗之力 龙之号令 战斗费洛蒙 吸血蝙蝠 蝶之粉 水生导弹','大地慈心 药草知识 慈悲女王 治疗者真髓 紧急加速 刚力支援 王族助手 小憩片刻']
  };
  function soulKit(ctx,p,role,duty,driver){
    const pool=ctx.hacks.filter(a=>a.t!=='a'||fitsRoute(ctx,a)), k=SOUL, c=I.cls[k],rk=realRank(ctx.s,k,p.w);
    if(!rk)return null;
    const [base,other,passives]=soulPick[role];
    const choose=(order,filter,n)=>pool.filter(filter).map(a=>({...a,name:a.n,effect:a.fx||'',soul:true}))
      .sort((a,b)=>(order.indexOf(a.n)<0?999:order.indexOf(a.n))-(order.indexOf(b.n)<0?999:order.indexOf(b.n))).slice(0,n);
    const variant=duty==='breaker'?'鹰飞弹 水生导弹 ':duty==='damage'?'鹰飞弹 英麦曼机动 ':duty==='engine'?'战斗费洛蒙 蝶之粉 ':'';
    const own=choose(words(base),a=>a.t==='a'&&a.fac==='科维斯'&&(!pos({effect:a.fx})||a.n==='掘洞'),3);
    const master=choose(words(variant+other),a=>a.t==='a'&&a.fac==='安格努斯'&&(!/侧面|背面|正面/.test(a.fx)||a.n==='鹰飞弹'),ctx.slots);
    const skills=choose(words(passives+' 声援再补充 大地能量 回避攻击 惊人的成长 反减益效果体质 野性体质 回复生命 帝王之心 空气身躯'),a=>a.t==='s'&&!/过度攻击|狂战士思想|节能构造|野狼之魂/.test(a.n)&&(!/真髓/.test(a.n)||passives.includes(a.n)),ctx.slots);
    const spirit=role===3?(duty==='engine'?'多重之魂':'治疗之魂'):role===1?'顽强之魂':driver?'力量之魂':'命中之魂';
    const talent=c.arts.find(a=>a.talent&&availableArt(a,p.w)&&fitsRoute(ctx,a));
    const steps=[...new Set([...own,...master,talent].map(stepOf).filter(Boolean))];
    return {w:p.w,k,c,rk,driver,role,duty,skills,own,master,steps,talent,spirit};
  }

  function passives(ctx,p,c,duty,driver,lucky){
    const k=c.name, heal=c.role===3, tank=c.role===1;
    const ether=['全金属猎豹','幻弓士','皇家召唤师'].includes(k);
    const choices=[];
    if(lucky) choices.push(START);
    if(driver && ctx.g.solo && !lucky)choices.push('迅猛连击','守护者的骄傲','看穿要害','必杀剑');
    if(heal){
      if(duty==='healer') choices.push('丰收大海','治疗执照','隐密治愈','悠久圆阵');
      else choices.push(START,'极光之刃','丰收大海','强化延长之计','先制强化之计','悠久圆阵');
      choices.push('守护者的骄傲','治疗执照','强化延长之计','消声屏息','隐密治愈','巨大活性细胞','防御之鬼');
    }else if(tank){
      if(['疾风士','诺彭勇者'].includes(k))choices.push('舞风','纳米机械修复','防御之鬼','逆境的守护');
      choices.push('防御天才','防御之鬼','逆境的守护','以太超格挡','舞风','纳米机械修复','迅猛连击','攻击的才器');
    }else{
      if(ctx.mass)choices.push('一骑当千');
      if(ctx.danger && !ctx.g.solo)choices.push('战斗狂');
      if(!ether && !ctx.mass) choices.push('真气功');
      choices.push('看破虚界','迅猛连击','突击要害','必杀剑',ether?'以太的才器':'攻击的才器',
        '元气爆发','闪光','天地灭杀','看穿要害','消声屏息','守护者的骄傲');
    }
    choices.push('必杀剑','防御之鬼','攻击的才器','以太的才器','以太超格挡','纳米机械修复','治疗执照');
    return [...new Set(choices)].map(n=>p.skills[n]).filter(a=>a&&a.cls!==k&&!c.skills.some(b=>b.name===a.name));
  }

  // All accessory groups are alternatives within a single slot. No assumption
  // that a particular rarity, a second copy, or a first-clear prize is owned.
  const items={
    crit:'鲜红头带 光学头带 冰纹头带',atk:'陶瓷腰带 白银腰带 蒸气腰带',hit:'碳素手套 英杰手套 虹色手套',
    air:'荣耀羽毛头带 彩虹羽毛头带 黑色羽毛头带',machine:'纤维腰带 工作腰带 工具腰带',land:'隐者面罩 暗影面罩 黑色面罩',water:'打击武器腰带 射击武器腰带 斩击武器腰带',
    lift:'纤维绷带 皮制绷带 白色绷带',smash:'豪杰护肩 黑玉护肩 钉刺护肩',fusion:'白金方块 黄金方块',
    pin:'破防别针 量子围巾',evade:'钛制支援器 翡翠支援器 齿轮支援器',hate:'幻鸟羽饰 银鸟羽饰 极彩鸟羽饰',
    hp:'钛制护颊 铁制护颊 青铜神殿护颊',block:'坚固弱点护具 重型弱点护具 轻型弱点护具',
    heal:'睿智头冠 智慧头冠 知识头冠',amount:'清净首饰 慈爱首饰 丰饶首饰',
    badge:'手足徽章 友谊徽章',fast:'疾风手环 风之手环',start:'赛勒斯足铠 疾风足铠 旋风足铠',
    revive:'急救头巾 献身首饰',rescue:'回忆吊坠 钛制护颊'
  };
  const benefits={crit:'暴击率',atk:'攻击力',hit:'命中',air:'对飞行',machine:'对机械',land:'对陆栖',water:'对水栖',lift:'对浮空',smash:'猛击',fusion:'融合增伤',
    pin:'降低破防抗性',evade:'回避',hate:'吸引仇恨',hp:'生存',block:'格挡',heal:'回复力',amount:'治疗量',
    badge:'被盯时回充',fast:'开场大师战技',start:'开局伤害',revive:'救援',rescue:'可救援'};
  function gear(ctx,m){
    const {role,k,steps,driver,lucky}=m;
    const enemy=({机械:'machine',水栖:'water',陆栖:'land',飞行:'air'})[ctx.g.tag];
    const dodge=['疾风士','诺彭勇者'].includes(k);
    const breaker=steps.includes('破防'),smash=steps.includes('猛击');
    let gems,acc;
    if(role===1){
      gems=words(dodge?'顺风而行 斗气满溢 钢之肉体':'铜墙铁壁 斗气满溢 钢之肉体');
      acc=[dodge?'evade':'block','hate',breaker?'pin':'hp'];
    }else if(role===3){
      const buff=['雅乐士','星辉士'].includes(k)||m.duty==='engine'&&m.spirit;
      gems=words(buff?'强化祝福 祝词精炼 炼气救命':'生命背负者 炼气救命 治愈熏风');
      acc=buff?['badge','fast','hp']:['heal','revive','amount'];
      if(k==='宝石巧匠')acc=['crit','heal','revive'];
    }else{
      gems=words(ctx.g.solo&&!lucky?'不懈的攻手 强化连击 弱点分析':driver?'弱点分析 强化连击 斩铁':'弱点分析 斩铁 杀气消除');
      if(ctx.danger && !ctx.g.solo)gems[2]='命中技巧';
      if(lucky)acc=['crit',enemy||'atk',ctx.burst?'fusion':ctx.mass?'start':'lift'];
      else if(ctx.g.solo)acc=['badge','crit','fusion'];
      else if(driver)acc=['crit',enemy||(smash?'lift':'atk'),smash?'smash':'fusion'];
      else acc=[breaker?'pin':'crit',enemy||'atk',ctx.danger?'hit':breaker?'crit':'fusion'];
    }
    // Heroes have no master/fusion slots. Do not consume those accessories.
    if(m.companion)acc=acc.map(key=>key==='fast'?'amount':key==='fusion'?'start':key);
    if(m.spirit && role===2 && driver)gems[2]='命中技巧';
    if(ctx.g.solo && !lucky && role===2 && k!=='全金属猎豹')gems[0]='斩铁';
    m.gems=gems.slice(0,ctx.slots);
    m.acc=acc.slice(0,ctx.accSlots).map(key=>({names:words(items[key]),note:benefits[key]}));
    return m;
  }
  function candidate(ctx,p,c,duty,driver,lucky) {
    const k=c.name,role=c.role,rk=realRank(ctx.s,k,p.w);
    if(k===SOUL) return null;
    const a=palette(ctx,p,c,duty,driver,lucky);
    if(!a)return null;
    const skills=passives(ctx,p,c,duty,driver,lucky);
    const preferred=prefs[duty], i=preferred.indexOf(k);
    let score=(roles[duty]===role?78:0)+(i<0?0:Math.max(4,36-i*5));
    score+=Math.min(10,rk)*1.6+Math.max(0,rk-10)*.95+Math.min(ctx.slots,skills.length)*2+a.master.length*2;
    score+=skills.slice(0,ctx.slots).reduce((sum,x)=>sum+(x.lv>=15?1.5:0),0);
    // Encounter-specific resistance is a preference, not a damage forecast.
    if(ctx.g.def && role===2 && !lucky){
      const gap=ctx.g.def.physical-ctx.g.def.ether;
      const attacks=a.own.concat(a.master).filter(a=>a.type==='物理攻击'||a.type==='以太攻击');
      const lean=attacks.reduce((v,a)=>v+(a.type==='以太攻击'?1:-1),0)/Math.max(1,attacks.length);
      score+=Math.max(-42,Math.min(42,gap*.56))*lean*(driver?1:.55);
    }
    if(role===1&&p.w==='兰兹' && !['诺彭勇者','疾风士'].includes(k))score+=5;
    if(role===1&&p.w==='弥央' && ['诺彭勇者','疾风士'].includes(k))score+=5;
    if(role===3&&p.w==='优妮')score+=5;
    if(role===3&&p.w==='泰恩')score+=3;
    if(duty==='breaker'&&p.w==='泰恩')score+=3;
    if(driver){
      if(!ctx.g.solo && role===2){
        if(p.w==='圣奈')score+=7;
        if(p.w===NOAH)score+=4;
        if(p.skills['一骑当千']&&ctx.mass)score+=6;
        if(p.skills['看穿要害']&&ctx.g.type==='boss')score+=9;
        if(k==='剑斗士' && p.masters['万钧强击'] && !ctx.mass && !ctx.burst)score+=7;
        if(ctx.mass && ['全金属猎豹','武术家'].includes(k))score+=10;
        if(ctx.g.type==='duo' && k===FLASH && rk>=15)score+=20;
      }
      score+=rk>=10?4:0;
      if(lucky){
        const charge=k===FLASH||realRank(ctx.s,FLASH,p.w)>=15?X.lucky.gauge(realRank(ctx.s,FLASH,p.w)):0;
        score+=charge*1.25+(k===FLASH?5:0);
      }else{
        if(ctx.g.solo)score+=a.master.concat(a.own).filter(x=>/回避( |$)/.test(x.effect)).length*12+(p.w==='优妮'?1:0);
        else if(!ctx.burst && !ctx.mass)score+=a.steps.includes('猛击')?14:0;
        if(k==='光剑士' && ctx.g.type==='fast')score+=9;
      }
    }
    if(duty==='healer' && ctx.g.type==='drain' && k==='战地医护员')score+=17;
    if(duty==='breaker' && a.steps.includes('破防'))score+=14;
    if(ctx.g.type==='link' && ['诺亚','弥央'].includes(p.w)&&driver)score+=22;
    if(ctx.g.type==='siege' && k==='皇家召唤师')score+=9;
    if(ctx.burst && k==='雅乐士')score+=8;
    const charge=lucky ? (k===FLASH||skills[0]?.name===START?X.lucky.gauge(realRank(ctx.s,FLASH,p.w)):0) : 0;
    return {w:p.w,c,k,rk,role,duty,driver,lucky,score,skills,charge,...a};
  }

  // Swap surplus inherited reactions for role-specific utility once the
  // squad can already cover that link. Never remove a required reaction.
  function refine(ctx,members,people){
    if(ctx.g.solo||ctx.g.type==='soul')return;
    const targets=[4,2,1,1];
    const counts=ctx.route.map(n=>members.filter(m=>m.steps.includes(n)).length);
    for(const m of members){
      if(!m.k||m.spirit||m.lucky)continue;
      const p=people.find(z=>z.w===m.w);
      const utility=m.role===3?'雀蜂 多重爆破 无相刃 进阶冷却 水之心灵 神工雕刻 逆浪 暗影之眼':
        m.role===1?'大斩击 猛砸 光辉之环 胡狼尖爪 疾风刃 护盾之墙 裂空斩 腾空强击':
        '十字冲击 胡狼尖爪 腾空强击 暗影之眼 火花终结 脉冲波 大地之击 无相刃 拆解';
      for(let i=0;i<m.master.length;i++){
        const step=stepOf(m.master[i]),j=ctx.route.indexOf(step);
        if(j<0||counts[j]<=targets[j]||step==='破防'&&m.duty==='breaker'||
          (m.driver&&j===3)) continue;
        const used=m.own.concat(m.master);
        const alt=words(utility).map(n=>p.masters[n]).find(a=>a&&!stepOf(a)&&a.faction!==m.c.faction&&
          !used.some(t=>t.name===a.name)&&!pos(a)&&(!field(a)||!used.some(field)));
        if(!alt)continue;
        m.master[i]=alt;
        counts[j]--;
        m.steps=m.steps.filter(n=>n!==step);
      }
    }
  }

  // Prefer a separate row for each link. Otherwise the AI can spend both
  // arts on Break and have nothing left for Topple. Keep smash finishers
  // paired with their high-damage partner, and the solo dodge loop intact.
  function arrange(m){
    if(m.lucky||!m.k||m.master.length<2)return;
    const first=m.master[0].name==='万钧强击'?1:0;
    for(let i=first;i<m.master.length;i++){
      if(!stepOf(m.master[i])||!stepOf(m.own[i]))continue;
      const j=m.master.findIndex((a,k)=>k>=first&&!stepOf(a)&&!stepOf(m.own[k]));
      if(j>=0)[m.master[i],m.master[j]]=[m.master[j],m.master[i]];
    }
  }
  function duties(ctx){
    if(ctx.g.solo)return ['solo'];
    const t=ctx.g.type;
    const lead=ctx.burst?'burst':ctx.mass?'rush':t==='fast'?'speed':'lead';
    const sustain=ctx.danger||ctx.hard||['guard','duo','boss'].includes(t);
    return [lead, t==='guard'?'wall':'tank','healer','breaker',
      (ctx.mass||t==='fast')&&!ctx.burst?'buff':'engine',sustain?'second':'damage'];
  }
  // Beam search over the six assignments. Keep multiple options per person
  // and reward the actual distinct reactors, not how many arts have a tag.
  function choose(ctx,people){
    const tasks=duties(ctx);
    let states=[{members:[],mask:0,counts:[0,0,0,0],value:0}];
    for(const [j,duty] of tasks.entries()){
      const driver=j===0;
      const options=people.map(p=>{
        const lucky=ctx.useLucky && driver;
        if(lucky && p.w!==NOAH)return [];
        const list=p.known.filter(c=>!lucky||c.role===2).map(c=>candidate(ctx,p,c,duty,driver,lucky))
          .filter(Boolean).sort((a,b)=>b.score-a.score);
        if(!list.length && !lucky && p.known.some(c=>c.name===SOUL)){
          const kit=soulKit(ctx,p,roles[duty],duty,driver);
          if(kit)list.push({...kit,score:35});
        }
        if(!list.length)return [{w:p.w,role:0,rk:0,steps:[],score:-220,driver:false,duty,blockedTalent:!!p.known.length}];
        // Keep specialists that can cover an otherwise missing link.
        const keep=list.slice(0,4);
        if(!ctx.g.solo)for(const step of ctx.route)if(!keep.some(z=>z.steps.includes(step))){
          const alt=list.find(z=>z.steps.includes(step)&&z.role===roles[duty]);
          if(alt)keep.push(alt);
        }
        return keep;
      });
      // Keep a blank row for a member with no legal class, but never let it
      // take the pilot slot when somebody else can lead.
      const canLead=driver&&options.some(list=>list.some(m=>m.k));
      const next=[];
      for(const a of states)for(let i=0;i<6;i++){
        if(a.mask&(1<<i))continue;
        for(const m of options[i]){
          if(canLead&&!m.k)continue;
          const counts=a.counts.slice();
          let value=a.value+m.score-(m.k && a.members.some(z=>z.k===m.k)?32:0);
          if(!ctx.g.solo)ctx.route.forEach((step,r)=>{
            if(!m.steps.includes(step))return;
            const v=counts[r]++;
            value+=!v?55:r===0&&v<3?24:r===0&&v===3?5:r===1&&v===1?8:0;
          });
          next.push({members:[...a.members,m],counts,mask:a.mask|(1<<i),value});
        }
      }
      next.sort((a,b)=>b.value-a.value);
      // Reserve a path per used-character set so a great healer can be saved
      // for the healer slot even when they also have the best attacker rank.
      const masks=new Set();
      states=next.filter((a,i)=>{
        const first=!masks.has(a.mask);
        masks.add(a.mask);
        return first||i<144;
      });
    }
    return states[0]?.members||[];
  }
  const heroPriority={
    damage:'亚榭菈 真白 新名 美雅 艾赛尔 玛蒂亚 冈度 迦具夜',
    heal:'尼娅 鲁迪 玛蒂亚 美雅 师道 石动 真白',
    speed:'美雅 玛蒂亚 真白 亚榭菈 艾赛尔 迦具夜 格雷',
    tank:'亚榭菈 伊诺 泽恩 莫妮卡',
    break:'伊诺 新名 里克&玛娜娜',
    burst:'美雅 师道 鲁迪',
    solo:'尼娅 鲁迪 玛蒂亚 真白 美雅 新名 亚榭菈 迦具夜 艾赛尔'
  };
  function heroes(ctx,party){
    if(ctx.g.type==='soul')return [];
    // Heroes use their own variants and cannot inherit a replacement.
    const byName=new Map(X.classes.filter(c=>ctx.s.team[c.name]&&c.hero?.name&&!MAIN6.includes(c.hero.name))
      .filter(c=>c.arts.every(a=>!combo.canUse(a,c.hero.name,true)||fitsRoute(ctx,a)))
      .map(c=>[c.hero.name,c]));
    const heal=party.filter(m=>m.role===3).length;
    const purpose=ctx.g.solo?'solo':!heal?'heal':!party.some(m=>m.role===1)?'tank':
      ctx.burst?'burst':party.filter(m=>m.steps.includes('破防')).length<3?'break':
      ctx.danger||ctx.hard?'heal':ctx.mass||ctx.g.id===19||ctx.g.type==='fast'?'speed':'damage';
    const choices=words(heroPriority[purpose]);
    if(ctx.g.solo){
      // Recruit for healing first, then buffs and damage. Avoid filling every
      // slot with healers if the preferred heroes have all joined.
      const seen=new Set();
      const add=(key,count)=>{
        for(const n of words(heroPriority[key]))if(byName.has(n)&&!seen.has(n)){
          seen.add(n);if(!--count)break;
        }
      };
      add('heal',1);add('speed',2);add('damage',3);
      for(const n of choices)if(byName.has(n))seen.add(n);
      return [...new Set([...seen,...byName.keys()])].slice(0,6).map(n=>byName.get(n));
    }
    if(purpose==='heal' && party.some(m=>m.role===3)) choices.sort((a,b)=>Number(party.some(m=>m.k===byName.get(a)?.name))-Number(party.some(m=>m.k===byName.get(b)?.name)));
    if(!party.some(m=>m.k==='宝石巧匠') && !ctx.danger && !ctx.burst && heal>=2 && purpose==='speed')choices.unshift('玛蒂亚');
    return [...new Set([...choices,...byName.keys()])].filter(n=>byName.has(n)).map(n=>byName.get(n)).slice(0,1);
  }
  function gate(s,g){
    if(g.solo)return '';
    if(g.id===19){
      const a=X.chapter()===8,b=X.store.get('fr:finished',false);
      return a&&b?'':a?'待核对《崭新的未来》通关记录':b?'需本篇通关':'需本篇与《崭新的未来》均通关';
    }
    if(g.id===18){
      const a=X.chapter()===8,b=X.store.get('uq',{})[I.enemyId[2510].h];
      return a&&b?'':a?'需击败炽天神兽赛菈提尼亚':b?'需本篇通关':'需通关并击败炽天神兽赛菈提尼亚';
    }
    if(X.chapter()<g.ch)return (g.ch===8?'本篇通关后':'第'+g.ch+'章起')+' · 预览';
    if(g.id===10&&P.cap(s,'机械刺客')<20)return '需机械刺客觉醒';
    if(g.type==='soul' && !s.team[SOUL])return '需继承灵魂骇客';
    return '';
  }
  function solve(s,g,opt={}){
    const level=X.field.level(),hard=opt.diff===2;
    const people=MAIN6.map(w=>personal(s,w));
    const soul=g.type==='soul';
    const blocked=soul?'全员限定灵魂骇客':X.chapter()<6?'第六章取得无限之剑后可用':
      !people[0].known.some(c=>c.role===2 && c.name!==SOUL)?'请先记录诺亚的攻击职阶':'';
    const burst=g.type==='burst',known=X.store.get('soul',{});
    const ctx={s,g,level,hard,danger:level+5<g.cap,burst,route:lines[burst?'burst':'smash'],
      mass:['swarm','siege','link'].includes(g.type),slots:level>=40?3:level>=20?2:1,
      accSlots:level>=50?3:level>=30?2:1,useLucky:!!opt.lucky&&!blocked,blocked,
      hacks:X.soulhack.filter(a=>a.init||known[a.k])};
    let members;
    if(soul){
      const order=people.slice().sort((a,b)=>realRank(s,SOUL,b.w)-realRank(s,SOUL,a.w));
      members=order.map((p,i)=>{
        const duty=['lead','healer','tank','breaker','engine','damage'][i];
        return soulKit(ctx,p,roles[duty],duty,!i)||{w:p.w,role:0,steps:[],missing:SOUL};
      });
    }else members=choose(ctx,people);
    refine(ctx,members,people);
    if(!g.solo)members.forEach(arrange);
    members.forEach(m=>equipLinks(ctx,m));
    const helper=heroes(ctx,members);
    // Party-wide nonstacking buffs must not cost more than one master slot.
    const reserved=new Set([...members.map(m=>m.c),...helper].filter(Boolean).flatMap(c=>c.skills.map(a=>a.name)));
    const unique=['丰收大海','极光之刃','崭新圆环'];
    for(const m of members){
      if(!m.k)continue;
      if(!m.spirit){
        m.skills=m.skills.filter(a=>!unique.includes(a.name)||!reserved.has(a.name)).slice(0,ctx.slots);
        m.skills.forEach(a=>reserved.add(a.name));
      }
      gear(ctx,m);
    }
    const main=members.find(m=>m.driver&&m.k)||members.find(m=>m.k);
    if(main)main.driver=true;
    members.sort((a,b)=>MAIN6.indexOf(a.w)-MAIN6.indexOf(b.w));
    const chain=ctx.route.map(step=>({step,users:members.filter(m=>m.steps.includes(step)).map(m=>m.w)}));
    let companion=null;
    if(opt.heroGear && !g.solo && helper[0] && X.store.get('finished',false)){
      const c=helper[0],w=c.hero.name,own=c.arts.filter(a=>combo.canUse(a,w,true));
      const steps=own.map(stepOf).filter(Boolean);
      const acceptAccessory=n=>!/大师战技|融合战技/.test(X.accessories.byName.get(n)?.best.fx||'');
      companion=gear(ctx,{c,w,k:c.name,role:c.role,own,steps,companion:true,acceptAccessory});
    }
    const equipment=X.accessories.assign(companion?members.concat(companion):members,ctx.accSlots,{
      solo:g.solo,burst,mass:ctx.mass,danger:ctx.danger,high:ctx.danger,chainOff:g.id===19,
      lift:!burst&&chain[2].users.length>0,topple:chain[1].users.length>0
    });
    const required=soul?words('鹰飞弹 水生导弹 英麦曼机动 相扑重压 治疗之力 战斗费洛蒙').filter(n=>!ctx.hacks.some(a=>a.n===n)):[];
    return {members,main,equipment,companion,hero:helper[0],heroes:helper,chain,level,required,slots:ctx.slots,accSlots:ctx.accSlots,
      using:ctx.useLucky,blocked,gate:gate(s,g),danger:ctx.danger,burst};
  }
  const search=()=>[{t:'攻略',n:'挑战之地',alias:'挑战战斗 计时挑战 大仙人大魔境',s:'主控与队伍配装',h:'#/challenge',ic:()=>X.avatar('诺亚',22)},
    ...X.challengeStages.map(g=>({t:'攻略',n:g.name,alias:'挑战之地 '+(g.solo?'大仙人大魔境':'计时挑战')+' '+g.tag,s:'挑战之地 · Lv '+g.cap,h:'#/challenge?id='+g.id,ic:()=>X.avatar('诺亚',22)}))];
  X.challenge={solve,gate,search,jobs,stepOf,accNames:Object.values(items).flatMap(words)};
})();

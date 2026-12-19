/* Main story only. Noah's loadout and companion continuity are local to this
   view. The shared class ledger changes only on an explicit rank edit. */
(function () {
  'use strict';
  const X = window.XB3;
  if (X.fr) return;
  const {idx:I, esc, enc, plan:P, store} = X;
  const NOAH = '诺亚', FLASH = '闪光击剑士', START = '随时都能上';
  const rank = (s,k) => s.team[k] ? P.rank(s,k,NOAH) : 0;
  const sheet = (k,w='诺亚') => '#/builds?rank=' + enc(k) + '&who=' + enc(w);
  const gauge = r => r >= 20 ? 100 : r >= 15 ? 90 : r >= 10 ? 80 : r >= 5 ? 70 : r ? 60 : 0;
  const grade = (s,k) => rank(s,k) + '/' + P.cap(s,k);
  const available = (s,c) => c.affinity.length && c.name !== '灵魂骇客' && rank(s,c.name) > 0;
  const prefs = () => store.get('lucky',null) || {};

  // The source tables show the maximum percentage alone. Spell out every
  // breakpoint on the class page and the tooltip as well as on this route.
  const startText = '开战时填充天赋战技。R1 / 5 / 10 / 15 / 20 分别填充 60% / 70% / 80% / 90% / 100%。R15 起可跨职阶装备。';
  for (const skill of [I.skill[START], ...I.cls[FLASH].skills, ...X.skills]) {
    if (skill?.name === START) skill.effect = startText;
  }

  // First art triggers the role action or starts a defender's threat loop.
  // Below R15, Flash Fencer can fill the last two units with side and rear hits.
  const openers = {
    剑斗士:['侧面','剑刃强袭','裂空斩','暗影之眼'],
    闪光击剑士:['侧面','抹销一闪','十字冲击','匿踪尖刺'],
    全金属猎豹:['正面','快速射击','拆解','死亡禁区'],
    破碎士:['侧面','战锤前突','巨人挥击','热情澎湃'],
    幻弓士:['侧面','迅速射击','土流坍崩','护持力量'],
    攻骑士:['侧面','闪光流动','腾空强击','神秘视觉'],
    武翔士:['正面','无双炎刃','火龙烈波','猛火乱舞'],
    武术家:['侧面','爆轰一击','胡狼尖爪','脉冲波'],
    雅姆匠人:['侧面','人生走马灯','能量榴弹','蓄劲提升'],
    机械刺客:['侧面','致命啃咬','暴君十字','毁灭杀戮'],
    皇家召唤师:['背面','暗影缝缀','召唤元素','元素射击'],
    光剑士:['侧面','双旋斩II','火花终结','光束爆裂']
  };
  const mastery = {
    攻击者:['十字冲击','腾空强击','胡狼尖爪','脉冲波','大地之击','暗影之眼','猛砸','护盾痛击','拆解','大斩击','巨人挥击','光束爆裂'],
    治疗者:['大轮花','进阶冷却','多重爆破','雀蜂','圣灵之光','共振旗帜','暗影之眼','水之心灵','溅射爆裂','护盾痛击'],
    防卫者:['猛砸','光辉之环','大斩击','护盾痛击','万钧强击','疾风刃','三重斩','高贵嘲讽','腾空强击']
  };
  // Choose from the *character's* learned masters, never hero-exclusive variants.
  function arts(s,c) {
    const own = c.arts.filter(a => !a.talent && !a.heroOnly && (!a.users || a.users.split('、').includes(NOAH)));
    const priority = a => c.role === 3 ? (/领域/.test(a.effect)?2:/回复/.test(a.effect)?1:0) :
      (/高仇恨值|挑衅/.test(a.effect)?2:/仇恨值特效|格挡|回避|倒地/.test(a.effect)?1:0);
    const [side,...picks] = openers[c.name] || [c.role === 3 ? '领域' : '拉仇恨',
      ...own.sort((a,b)=>priority(b)-priority(a)).slice(0,3).map(a=>a.name)];
    const learned = mastery[X.ROLE[c.role].name].filter(n => {
      const a = I.artSrc[n];
      return a && a.faction !== c.faction && rank(s,a.cls) >= a.lv;
    });
    if (c.name === FLASH && rank(s,FLASH)<15) picks[2]='反逆之刃';
    return {side,picks,learned};
  }

  const skillHints = {
    随时都能上:'开场填充', 必杀剑:'暴击率', 突击要害:'暴击伤害', 一骑当千:'群怪增伤',
    真气功:'物理穿防', 攻击的才器:'物理战技', 元气爆发:'高血量增伤', 看破虚界:'暴击穿防',
    迅猛连击:'暴击回充', 消声屏息:'降低仇恨', 以太的才器:'以太战技', 防御之鬼:'物防',
    守护者的骄傲:'队友被瞄准时加快填充', 防御天才:'格挡减伤', 纳米机械修复:'回避回血',
    治疗执照:'回复战技', 悠久圆阵:'领域延长', 强化延长之计:'增益延长', 隐密治愈:'治疗减仇恨',
    丰收大海:'减伤与回复', 先制强化之计:'先制时全队加攻'
  };
  const gear = {
    crit:['鲜红头带','光学头带','冰纹头带','暴击率'],
    atk:['陶瓷腰带','白银腰带','蒸气腰带','攻击力'],
    hit:['碳素手套','英杰手套','虹色手套','灵巧'],
    smash:['豪杰护肩','黑玉护肩','钉刺护肩','猛击伤害'],
    launch:['纤维绷带','皮制绷带','白色绷带','对浮空增伤'],
    block:['坚固弱点护具','重型弱点护具','轻型弱点护具','格挡率'],
    hp:['钛制护颊','铁制护颊','青铜神殿护颊','最大 HP'],
    heal:['睿智头冠','智慧头冠','知识头冠','回复力']
  };
  const gemHints = {弱点分析:'提高暴击伤害',强化连击:'取消增伤',命中技巧:'灵巧与命中',斩铁:'提高攻击',
    钢之肉体:'最大 HP',铜墙铁壁:'提升格挡',斗气满溢:'战技拉仇恨',生命背负者:'提升回复力',
    炼气救命:'更快救人',治愈熏风:'提高救起后的血量',杀气消除:'降低仇恨'};
  function loadout(s,c,boss) {
    const k = c.name, flash = rank(s,FLASH), native = k === FLASH;
    const charge = native || flash >= 15 ? gauge(flash) : 0;
    const heal = c.role === 3, def = c.role === 1, atk = c.role === 2;
    const seed = heal ? ['丰收大海','治疗执照','悠久圆阵','强化延长之计','隐密治愈'] :
      def ? ['防御之鬼','防御天才','纳米机械修复','守护者的骄傲','丰收大海'] :
      [...(boss ? [] : ['一骑当千']), '先制强化之计','必杀剑','看破虚界','突击要害',
       ...(['皇家召唤师','全金属猎豹','幻弓士'].includes(k) ? ['以太的才器'] : ['真气功','攻击的才器'])];
    const skills = [START,...seed,'迅猛连击','元气爆发','必杀剑','突击要害','防御之鬼',...(def?[]:['消声屏息'])];
    const legal = [...new Set(skills)].filter(n => {
      const m = I.skillSrc[n];
      return m && m.cls !== k && rank(s,m.cls) >= m.lv;
    });
    const gems = heal ? ['生命背负者','炼气救命','治愈熏风'] :
      def ? ['斗气满溢','铜墙铁壁','钢之肉体'] : ['弱点分析','强化连击',boss?'斩铁':'命中技巧'];
    const acc = heal ? ['heal','hp','hit'] : def ? ['hp','block','hit'] :
      boss ? ['crit','launch','smash'] : ['crit','atk','hit'];
    return {c,k,flash,native,charge,atk,heal,def,boss,skills:legal,gems,acc:acc.map(key=>gear[key]),...arts(s,c)};
  }
  function model(s, opt = {}) {
    const jobs = X.classes.filter(c=>available(s,c));
    const weight = c => {
      const k=c.name, r=rank(s,k);
      if (k === FLASH && r < P.cap(s,k)) return -1;
      return (c.role===2?0:1000) + (r < 10 ? 0 : r < P.cap(s,k) ? 100 : 200) +
        (k===s.pin[NOAH] ? 0 : k===s.cur[NOAH] ? 25 : 50) + r;
    };
    jobs.sort((a,b)=>weight(a)-weight(b));
    const selected = jobs.find(c=>c.name===opt.job), c = selected || jobs[0];
    if (!c) return null;
    const result = P.lucky(s,c.name,opt.cur);
    const r = opt.boss ? result.fill : result.main;
    const kit = loadout(s,c,!!opt.boss);
    const m={k:kit.k,role:c.role,lucky:true,driver:true,steps:[],acc:kit.acc.map(([a,b,d,note])=>({names:[a,b,d],note}))};
    kit.inventory=X.accessories.assign([m],X.accessories.slots(X.field.level()),{mass:!opt.boss,lift:!!opt.boss,topple:!!opt.boss});
    if(kit.inventory.active)kit.acc=m.acc.map(row=>[row.names[0],row.stock,row.star,row.note]);
    const goal = kit.k === FLASH && kit.flash >= 10 && kit.flash < 15 && P.cap(s,FLASH) === 20 ? 15 :
      rank(s,kit.k)<10 ? 10 : P.cap(s,kit.k);
    return {jobs,selected,r,kit,goal,stage:result.stage,level:X.field.level()};
  }
  X.lucky = {model,gauge,arts,accNames:Object.values(gear).flatMap(a=>a.slice(0,3))};

  const modeBar = boss => `<div class="lk-modes" aria-label="战斗场景">${['群怪练级','首领与珍稀种'].map((v,i)=>
    `<button data-scene="${i}" aria-pressed="${+boss===i}">${v}</button>`).join('')}</div>`;
  function rankControls(m, goal) {
    if (!m.k) return '';
    const options = Array.from({length:m.cap},(_,i)=>`<option ${i+1===m.rk?'selected':''}>${i+1}</option>`).join('');
    return `<div class="lk-rank"><label>R <select class="inp" data-rk="${m.w}" aria-label="${m.w}的${esc(m.k)}等级">${options}</select> / ${m.cap}</label>
      ${m.rk < goal ? `<button class="btn sm" data-goal="${m.w}" title="同步到职阶规划，可撤销">记到 ${goal} 级</button>` :
        '<span class="lk-done">已练满</span>'}</div>`;
  }
  function header(s,m) {
    const {jobs,selected,r,goal,kit:t,level}=m;
    const select = [2,1,3].map(i=>{
      const list=jobs.filter(c=>c.role===i);
      return list.length ? `<optgroup label="${X.ROLE[i].name}">${list.map(c=>
        `<option value="${esc(c.name)}" ${selected===c?'selected':''}>${esc(c.name)}　R${grade(s,c.name)}</option>`).join('')}</optgroup>` : '';
    }).join('');
    const action = t.atk ? `绕到${t.side}，用「${t.picks[0]}」打出站位特效` :
      t.heal ? `先放领域「${t.picks[0]}」` : `先用「${t.picks[0]}」吸引敌人，稳住仇恨`;
    const status = t.charge===100 ? '开场直接拔刀' : t.charge===90 ? '还差一格' : t.charge ? '先补天赋槽' : '靠职阶动作蓄力';
    const hint = t.native && t.flash<15 ?
      '侧面「抹销一闪」→ 背面「反逆之刃」。'+(t.charge===80?'两招打准站位，天赋亮了就拔刀。':'反复命中站位特效，天赋亮了就拔刀。') :
      t.charge===100 ? '开战就按「无限之剑」，普通战技只在收刀后备用。' :
      action + (t.charge===90 ? '，天赋亮了就拔刀。' : t.atk ? '，反复打准站位，亮了就拔刀。' : '，继续完成职阶动作直到天赋亮起。');
    const path = t.flash>=20 ? '其他职阶记得装上被动' : t.flash>=15 ? 'R15 可继承 · R20 开场满充' :
      !s.team[FLASH] ? '先解锁并勾选闪光击剑士' : !t.flash ? '先让诺亚学会这个职阶' :
      P.cap(s,FLASH)===10 ? '先觉醒，再练到 R15 跨职阶装备' : 'R15 可继承 90% · R20 满充';
    const needWake = P.cap(s,FLASH)===10 && s.team[FLASH];
    return X.ui.hdr('幸运七','手操诺亚 · '+X.ROLE[t.c.role].name+'　/　队伍 Lv '+level,`<div class="lk-row"><button class="btn sm" id="lk-down">五人练级 ↓</button>${modeBar(t.boss)}</div>`) +
    `<section class="lk-hero">
      <div class="lk-noah"><div class="lk-row"><strong>诺亚</strong>${X.ico.job(t.c,24)}<a href="${sheet(t.k)}">录入等级 ↗</a></div>
        <select class="inp" id="lk-job" aria-label="诺亚职阶"><option value="">自动 · ${esc(jobs[0].name)}</option>${select}</select>
        ${rankControls(r.mem[0],goal)}
      </div>
      <div class="lk-opener">
        <div class="lk-row">${X.ico.art(I.art['无限之剑'],30)}<b>天赋 · 无限之剑</b><span>${status}</span></div>
        <p>${hint}</p>
        <div class="lk-sub">${X.chapter()<6 ? '当前记录在第六章前，先预览配装。' : '第六章随主线习得。'}天赋栏选「无限之剑」，别选成「无限异刃」。</div>
      </div>
      <div class="lk-gauge">
        <div class="lk-row"><span>${t.native ? '本职开场充能' : t.charge ? '装被动后充能' : '被动未继承'}</span><strong>${t.charge}%</strong></div>
        <div class="lk-meter"><i style="width:${t.charge}%"></i></div>
        <a href="${sheet(FLASH)}">闪光击剑士 · ${t.flash?'R'+grade(s,FLASH):'未记录'} ↗</a>
        <div class="lk-sub">${needWake ? `<a href="${X.awake.link(FLASH)}">${path} ↗</a>` : path}</div>
      </div>
    </section>`;
  }

  function equipment(s,t,level) {
    const slots = level>=40 ? 3 : level>=20 ? 2 : 1, accSlots = level>=50 ? 3 : level>=30 ? 2 : 1;
    const made = X.gemPlan.made();
    const skills = t.skills.slice(0,slots).map(n=>{
      const src = I.skillSrc[n];
      const chip = X.chip.skill(n,22);
      return `<div class="lk-item" data-master="${n}">${chip}<div><b>${n===START?'开场充能 '+t.charge+'%':skillHints[n]}</b>
        <a href="${sheet(src.cls)}">${src.cls} R${rank(s,src.cls)} ↗</a></div></div>`;
    });
    const gems = t.gems.slice(0,slots).map(n=>`<div class="lk-item">${X.chip.gem(n,22)}
      <div><b>${gemHints[n]}</b><span class="${made[n]?'lk-done':''}">${made[n]?'已制成 Lv '+esc(made[n]):'未记录 · 查看配方'}</span></div></div>`);
    const A=X.accessories,inv=t.inventory.active;
    const items = inv?t.acc.map(([n,count,star,fx])=>`<div class="lk-item" data-equipped="${esc(n)}">${A.link(n,'chip acc')}<div><b>${esc(fx)}</b><span>${A.gradeText(star)} · 持有 ${count} 件</span></div></div>`)
      :t.acc.slice(0,accSlots).map(([name,b,c,fx])=>`<div class="lk-item">${A.link(name,'chip acc')}
      <div><b>${fx}</b><span>${[b,c].map(n=>A.link(n)).join(' / ')}</span></div></div>`);
    if(inv&&items.length<accSlots)items.push(A.empty(items.length,accSlots));
    const panel = (title,tag,rows,foot)=>`<section class="lk-card"><h3>${title}<small>${tag}</small></h3>${rows.join('')}
      <div class="lk-sub">${foot}</div></section>`;
    const skillNote = t.native ? '「随时都能上」已自带，不占大师技能栏。' :
      t.charge===100 ? '只需第一项就能开场拔刀，其余留作收刀后备用。' :
      t.charge ? '优先装第一项，其他技能只管拔刀前和收刀后。' :
      t.flash ? `R15 前可<button id="lk-flash" class="lk-link">切回闪光击剑士</button>，自带 ${gauge(t.flash)}% 开场充能。` : '「随时都能上」需诺亚的闪光击剑士达到 R15。';
    if (!skills.length) skills.push(`<p>暂无合适的可继承技能。<a href="#/builds">记录其他职阶等级 →</a></p>`);
    const gemNote = t.atk ? (t.boss ? '攻击经常落空就把斩铁换成命中技巧。' : '命中稳定后，命中技巧可换斩铁。') :
      t.heal ? '优先保住回复和救援能力。' : '格挡偏低时可换顺风而行，靠回避稳住队伍。';
    return `<div class="lk-gear">
      ${panel('大师技能','拔刀前',skills,skillNote)}
      ${panel('宝珠','点击查制作',gems,gemNote)}
      ${panel('饰品',inv?'按库存':'参考 · 右侧为替代品',items,A.guide(t.inventory)+(inv?'　点名称可查看数值。':'　每行选一件。'))}
    </div>`;
  }
  function rotation(t,level) {
    const quick = t.heal ? '强力镭射铺再生领域，迅子击闪和和声荡波边打边回。' :
      t.def ? '强力镭射保命，黑暗破碎锁住敌人，再用和声荡波拉仇恨。' :
      t.boss ? '首领与珍稀种免疫即死。正面用迅子击闪，倒地后接重力呼啸，攒满打最终幸运七。' :
      '聚怪后用和声荡波，正面接迅子击闪。多段命中争取触发「一刀两断」，残血用次元收割。';
    const moves = [
      ['迅子击闪',t.heal?'命中时治疗周围同伴':t.def?'多段拉仇恨':'七段攻击，正面命中增伤'],
      ['和声荡波',t.heal?'无视防御并治疗同伴':t.def?'无视防御并拉仇恨':'四段范围攻击，无视防御'],
      ['重力呼啸','倒地后接浮空、猛击'],
      ['次元收割','收掉 HP 低于 30% 的普通敌人'],
      ['强力镭射',t.heal?'布置再生领域':t.def?'短时间无敌':'给周围同伴随机增益'],
      ['黑暗破碎',t.heal?'降低命中和攻击':t.def?'锁定目标并降低攻击':'随机削弱周围敌人']
    ];
    const master = t.learned.slice(0,level>=40?3:level>=20?2:1);
    const masterHtml = master.map(n=>`<span>${X.chip.art(n,22)} <small>${I.artSrc[n].cls} R${I.artSrc[n].lv}</small></span>`).join('');
    const summary = t.charge===100 ? '开场可直接拔刀' : (t.charge===90 ? '留一招补槽' : '先积攒天赋')+' · '+t.side+' '+t.picks[0]+(t.native && t.flash<15?' → 背面 反逆之刃':'');
    return `<details class="lk-card lk-arts" ${t.flash<15?'open':''}>
      <summary><b>战技</b><span>${summary}</span><span class="lk-sub">${t.charge===100?'收刀备用':'起手配置'}</span></summary>
      <div class="lk-arts-list"><div class="lk-row"><b>职阶</b>${t.picks.map(n=>X.chip.art(n,22)).join('')}</div>
      <div class="lk-row"><b>大师</b>${masterHtml||'暂无合适的异阵营战技，先用职阶战技。'}</div>
      <div class="lk-sub">天赋位始终给「无限之剑」。${t.atk?'站位特效要命中并触发才能稳定补槽。':''}拔刀会切换职阶和技能，宝珠与饰品继续生效。</div></div>
    </details>
    <details class="lk-card lk-tour"><summary><b>拔刀后</b><span>${quick}</span></summary>
      <div class="lk-moves">${moves.map(([n,e])=>`<div>${X.chip.art(n,22)}<span>${e}</span></div>`).join('')}</div>
      <div class="lk-fin">${X.chip.art('最终幸运七',24)} 天赋槽满后可独立打出破防 → 倒地 → 浮空 → 猛击。${t.atk?'暴击能帮战技回充。':''}首领和珍稀种免疫即死与斩杀。</div>
    </details>`;
  }

  function member(s,m) {
    if (!m.k) return `<div class="lk-card">${X.avatar(m.w,34)} ${m.w}<p><a href="#/builds">先记录职阶等级</a></p></div>`;
    const role = X.ROLE[m.role], locked = s.pin[m.w]===m.k;
    const tip = locked ? '已锁定' : m.from ? '避免重复' : m.learn ? '练到 R'+m.goal : '已练满';
    return `<article class="lk-card lk-friend" data-person="${m.w}" style="--tint:var(--${role.key})">
      <div class="lk-row">${X.avatar(m.w,35)}<strong>${m.w}</strong><span>${tip}</span></div>
      <div class="lk-row">${X.chip.cls(m.k,23)}<small>${role.name}</small></div>
      ${rankControls(m,m.goal)}
      <div class="lk-meter"><i style="width:${100*m.rk/Math.max(m.rk,m.goal)}%"></i></div>
      <div class="lk-sub">${m.ul.length ? '解锁中 · '+m.ul.map(u=>`<a href="${sheet(u.k,m.w)}" title="${esc(u.from.join('、'))} 帮助解锁">${esc(u.k)}</a>`).join('、') :
        m.teach.length ? '带 '+esc(m.teach.join('、'))+' 解锁' : locked && !m.learn ? '<a href="#/builds">去解除锁定 ↗</a>' :
        m.learn ? '契合度 '+esc(m.apt)+' · 继续练级' : '当前职阶已满'}</div>
    </article>`;
  }
  function lineup(r) {
    const cur=Object.fromEntries(r.mem.slice(1).filter(z=>z.k).map(z=>[z.w,z.k]));
    if(r.hero) cur.hero=r.hero.n;
    return cur;
  }
  function party(s,m,opt) {
    const {r,stage,kit:t} = m, five = r.mem.slice(1), h=r.hero;
    const n = five.filter(z=>z.learn).length, unlocking = five.filter(z=>z.ul.length).length;
    const combo = r.combo;
    const current = lineup(r);
    const using = opt.cur && Object.keys(current).every(w=>opt.cur[w]===current[w]);
    const support = combo ? `<details class="lk-card lk-support">
      <summary><b>队友连击</b>${combo.steps.map(step=>`<span class="${step.arts.length?'':'lk-missing'}">${step.label} ${step.arts.length}</span>`).join(' → ')}<small>五人和英雄</small></summary>
      ${combo.steps.map(step=>`<div class="lk-row"><b>${step.label}</b>${step.arts.length?step.arts.map(a=>
        `<span>${esc(a.who)} · <a href="#/${a.soul?'soul':'arts'}?q=${enc(a.name)}">${esc(a.name)}</a> <small>${esc(a.side||'')} ${a.inherited?'来自 '+esc(a.src):a.talent?'天赋':a.hero?'英雄':'职阶'}</small></span>`).join(''):'暂无可用战技'}</div>`).join('')}
      <div class="lk-sub">沿用职阶规划的连击偏好，优先让五人练级。诺亚拔刀后可独自打出最终幸运七，未计入上方人数。</div></details>` : '';
    return `<div class="lk-section">
        <h2>五人练级</h2><span>${n} 人可练级 · ${unlocking} 人在解锁</span>
        <div class="lk-row"><button class="lk-link" id="lk-up">诺亚配装 ↑</button>${using?'已记住这组':`<button class="btn sm" id="lk-keep">记住这组</button>`}${opt.cur?'<button class="btn sm" id="lk-reset">恢复跟随</button>':''}<a href="#/builds">管理锁定 ↗</a></div>
      </div>
      <div class="lk-five">${five.map(z=>member(s,z)).join('')}
      <div class="lk-hero-pick lk-row">
        ${h?`${X.avatar(h.n,33)}<b>${s.pin.hero===h.n?'锁定英雄':'同行英雄'} · ${esc(h.n)}</b>${X.chip.cls(h.k,22)}
          <span>${h.teach.length?'帮助 '+esc(h.teach.join('、'))+' 解锁该职阶':'补充'+X.ROLE[h.role].name}</span>`:'<a href="#/builds">勾选已加入的英雄，获得同行推荐 →</a>'}
        <span class="lk-count">${h?'含诺亚与英雄':'含诺亚'}　${r.tc[2]} 攻 · ${r.tc[1]} 防 · ${r.tc[3]} 回复</span>
      </div></div>
      ${support}
      <div class="lk-sub lk-explain">${t.boss?'首领战优先补齐定位。':'群怪练级优先让更多人解锁职阶。'}${stage.goal===10?'先练到 R10，遇到重复或暂时无低级职阶可练时选已觉醒职阶。':'五人已到 R10，接着练已觉醒的职阶。'}${opt.cur?'本页优先沿用记住的职阶。':'默认沿用普通规划的锁定和保留偏好。'}只有改等级和「记到」会同步职阶等级，原配队与锁定保留。</div>`;
  }
  function huntHtml(hunt) {
    const ctx = X.field.context();
    const line = hunt ? `<b>${esc(hunt.region)} · ${esc(hunt.name)}</b>
      <a href="${X.link.enemy(hunt.enemy)}">${esc(hunt.enemy.n)} ${X.field.lvText(hunt.enemy.lv)} ↗</a>
      ${hunt.ft ? `<a href="${X.link.map(hunt.m,'loc='+enc(hunt.ft.n))}">传送至 ${esc(hunt.ft.n)} ↗</a>` : ''}` :
      '当前等级和地区内没有符合条件的点位，可检查已到达地区。';
    return `<section class="lk-card lk-hunt"><div class="lk-row"><b>练级地点</b>${line}<a href="#/grind">更多练级点 →</a></div>
      <div class="lk-sub">按已到达地区与<a href="#/field">当前地图</a>的安全设置筛选，怪物最高 Lv ${ctx.cap}。低 6 级以上的怪无法帮助解锁职阶。注意绕开沿途强敌。</div></section>`;
  }
  function notes(){
    return `<details class="lk-info"><summary>配装依据与使用说明</summary>
      <p>自动选择优先练尚可提升的闪光击剑士，再从已学的攻击者中挑选。选定职阶会保留，即使已练满也可以继续带队。灵魂骇客有独立技能系统，不能沿用这套大师技能，所以不列入诺亚的选项。</p>
      <p>「随时都能上」在闪光击剑士 R1 / 5 / 10 / 15 / 20 时提供 60% / 70% / 80% / 90% / 100% 开场填充。R15 起诺亚可以在其他常规职阶上装备它。战技详情在 R15 后默认收起。按队伍等级估算可用栏位，若游戏内栏位不同，按推荐顺序取舍。</p>
      <p>拔刀后按出战定位获得专用战技和被动，不把原职阶及大师技能的伤害加成计入。宝珠读取手册的制作记录，饰品读取同名合计件数，稀有度数值可在饰品收集中查看。技能与宝珠悬浮说明为高等级效果。记住的五人及英雄只在本页优先沿用，手动锁定仍优先。</p>
      <p>机制参考　<a href="https://xenoblade3.cn/人物/诺亚/幸运七" target="_blank" rel="noopener">幸运七</a>　<a href="https://xenoblade3.cn/技能/随时都能上" target="_blank" rel="noopener">随时都能上</a>　<a href="https://xenoblade3.cn/战斗系统/战技与天赋战技填充说明" target="_blank" rel="noopener">天赋填充</a>　<a href="https://www.reddit.com/r/Xenoblade_Chronicles/comments/1i9zmg2/" target="_blank" rel="noopener">拔刀后装备效果讨论</a></p>
    </details>`;
  }
  X.page('lucky',{title:'幸运七',render(el) {
    let m, undo, hunt;
    function draw() {
      const s=P.load(), opt=prefs();
      const expanded = [...el.querySelectorAll('details[open]')].map(d=>d.classList[1]||d.classList[0]);
      const oldRank=m?.kit.flash;
      m=model(s,opt);
      if (!m) {
        el.innerHTML = X.ui.hdr('幸运七','手操诺亚 · 五人练级')+
          '<div class="panel">还没有记录诺亚会用的常规职阶。请先在<a href="#/builds">职阶规划</a>中勾选职阶，并填入诺亚的等级。推荐从剑斗士或闪光击剑士开始。</div>'+notes();
        return;
      }
      if (hunt===undefined) hunt=X.luckyHunt();
      el.innerHTML = header(s,m) +
        `<div class="lk-toast" role="status" ${undo?'':'hidden'}>${undo?`已记录 ${undo.w} · ${esc(undo.k)} R${undo.from} → R${undo.to} <button id="lk-undo" class="btn sm">撤销</button>`:''}</div>` +
        equipment(s,m.kit,m.level)+rotation(m.kit,m.level)+party(s,m,opt)+huntHtml(hunt)+notes();
      if (oldRank!==undefined) el.querySelectorAll('details').forEach(d=>{
        if (d.classList.contains('lk-arts') && (oldRank<15)!==(m.kit.flash<15)) return;
        d.open=expanded.some(name=>d.classList.contains(name));
      });
    }
    // Validate against a fresh ledger, not the previous render in this window.
    function record(w,to) {
      const z=m.r.mem.find(a=>a.w===w), s=P.load();
      if (!z?.k || !s.team[z.k] || Number(s.rk[z.k]?.[w])!==z.rk || z.cap!==P.cap(s,z.k) ||
          !Number.isInteger(to) || to<1 || to>z.cap || to===z.rk) return draw();
      s.rk[z.k][w]=to;
      if (store.set('plan',{...store.get('plan',s),rk:s.rk})) undo={w,k:z.k,from:z.rk,to};
      draw();
    }
    function change(patch) {
      store.set('lucky',{...prefs(),...patch});
      draw();
    }
    el.addEventListener('change',e=>{
      if (e.target.id==='lk-job') change({job:e.target.value});
      else if (e.target.matches('[data-rk]')) record(e.target.dataset.rk,+e.target.value);
    });
    el.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if (!b || !m) return;
      if (b.id==='lk-down') el.querySelector('.lk-section').scrollIntoView({block:'start'});
      else if (b.id==='lk-up') document.querySelector('#main').scrollTop=0;
      else if (b.hasAttribute('data-scene')) change({boss:b.dataset.scene==='1'});
      else if (b.id==='lk-flash') change({job:FLASH});
      else if (b.id==='lk-keep') {
        change({cur:lineup(m.r)});
      } else if (b.id==='lk-reset') change({cur:null});
      else if (b.dataset.goal) {
        const w=b.dataset.goal, z=m.r.mem.find(a=>a.w===w);
        const goal=w===NOAH ? m.goal : z?.goal;
        if (z && goal>z.rk) record(w,goal);
      } else if (b.id==='lk-undo' && undo) {
        const {w,k,from,to}=undo, s=P.load();
        if (s.rk[k]?.[w]===to) {
          s.rk[k][w]=from;
          if (!store.set('plan',{...store.get('plan',s),rk:s.rk})) return;
        }
        undo=null;
        draw();
      }
    });
    draw();
  }});
})();

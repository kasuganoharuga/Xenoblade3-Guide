/* Challenge guide. Page settings and best ranks are separate from the
   training ledger, the Lucky Seven page and the expansion campaign. */
(function(){
  'use strict';
  const X=window.XB3;
  if(X.fr)return;
  const {esc,enc,idx:I,challenge:C,challengeStages:stages,store}=X;
  const rankLink=(k,w)=>'#/builds?rank='+enc(k)+'&who='+enc(w);
  const levels=['简单','普通','困难'];
  const read=()=>store.get('challenge',null)||{};
  const letter=(v)=>['S','A','B','C'].includes(v)?v:'';
  const badge=(o,g)=>letter(o.results?.[g.id+'-'+o.diff]);
  const nn=n=>String(n).padStart(2,'0');
  const wiki='https://xenoblade3.cn/挑战战斗/计时挑战';
  const external=(href,name)=>`<a href="${esc(href)}" target="_blank" rel="noopener">${name} ↗</a>`;
  const role=m=>X.ROLE[m.role]||{key:'atk',name:'待记录'};
  const dutyName={tank:'引敌防守',wall:'正面防守',second:'控制补位',healer:'主力治疗',engine:'战技循环',buff:'增益支援',breaker:'先手破防',damage:'副输出'};
  function job(m){
    if(!m.k)return '待记录';
    if(m.driver)return '主控';
    if(m.role===1 && !['tank','wall','second'].includes(m.duty))return '引敌防守';
    if(m.role===2 && !['breaker','damage'].includes(m.duty))return '副输出';
    if(m.role===3 && !['engine','healer','buff'].includes(m.duty))return '治疗支援';
    if(m.duty==='breaker'&&!m.steps.includes('破防'))return '协助输出';
    return dutyName[m.duty]||role(m).name;
  }
  function instruction(m,g,r){
    if(!m?.k)return '请先在职阶规划里勾选已解锁的职阶，并记录每人的等级。';
    if(m.lucky){
      const start=m.charge===100?'开场直接用「无限之剑」':`用${esc(m.own[0]?.name)}打站位，等天赋亮了再拔刀`;
      return start+(g.solo?'。用和声荡波清场，天赋亮起后用最终幸运七。':
        r.burst?'。留给队友打爆裂消怒，先别用重力呼啸抢走倒地。':
        g.waves===1?'。正面用迅子击闪，倒地后接重力呼啸，天赋满时用最终幸运七。':'。和声荡波清群，正面迅子击闪打多段。首领不吃即死。');
    }
    if(m.spirit){
      const first=[...m.own,...m.master].find(a=>C.stepOf(a));
      return '设为'+m.spirit+'。'+(m.role===3?'优先救人和维持队伍血量。':m.role===1?'让敌人的正面远离治疗者。':'靠范围攻击清场，优先打队友锁定的目标。')+
        (first?'用「'+first.name+'」负责'+C.stepOf(first)+'。':'');
    }
    if(g.solo){
      if(m.k==='全金属猎豹'){
        const safe=m.master.concat(m.own).filter(a=>/回避( |$)/.test(a.effect)).map(a=>a.name);
        return '把'+safe.join('、')+'错开用，靠取消衔接回避。暴力双枪留作普通战技没转好时的保险。';
      }
      return '先解决威胁最大的单体，前两轮优先招治疗者。'+C.jobs[m.k][1];
    }
    const smash=m.master.findIndex(a=>a.name==='万钧强击');
    if(m.driver&&smash>=0&&m.own[smash]){
      const attack=m.own[smash].name;
      return '先等队友浮空，立刻用「'+attack+' × 万钧强击」融合猛击。'+(m.k==='剑斗士'?'侧面剑刃强袭可先起手，保留这组做收尾。':'把这一组留给浮空窗口，其他两组负责清场。');
    }
    if(m.driver && m.talent?.name==='圣剑强袭')return '等队友打出浮空，用圣剑强袭收尾。'+(m.k==='闪光击剑士'?'提前打十字冲击，让下一击吃到补充力量。':'留住天赋战技，不要亮了就交。');
    if(m.driver && r.burst)return '用'+(m.own.concat(m.master).find(a=>C.stepOf(a)==='破防')?.name||m.own[0].name)+'起手。敌人发怒时转为集火，保留倒地给眩晕和爆裂。';
    if(m.k==='雅乐士'&&m.talent?.name!=='辉煌旋律')return '大轮花覆盖输出位，站在近战附近支援。';
    if(m.k==='光剑士'&&!m.own.some(a=>a.name==='光束爆裂'))return '侧面打双旋斩II，绕背用利刃痛击。给主队留出爆裂窗口。';
    if(m.k==='破碎士'&&m.talent?.name!=='泰山压顶')return '热情澎湃强化输出，战锤前突从侧面打。';
    if(m.k==='剑斗士'&&smash<0)return '剑刃强袭绕侧破防，大地之击覆盖敌群，仇恨过高时用暗影之眼。';
    return C.jobs[m.k][1];
  }
  function why(m,g,r){
    if(m.lucky)return m.charge===100?'开战即可拔刀':'用攻击者站位给无限之剑充能';
    if(m.spirit)return m.spirit+'打范围输出';
    if(g.solo&&m.k==='全金属猎豹')return '回避战技轮换，单人开场更稳';
    if(r.burst&&m.steps.includes('破防'))return '手控破防，留爆裂消怒';
    if(g.type==='link'&&['诺亚','弥央'].includes(m.w))return '融合蓄灵衔，变身清场';
    if(m.master.some(a=>a.name==='万钧强击'))return '保留融合猛击收尾';
    if(m.talent?.name==='圣剑强袭')return m.k==='闪光击剑士'&&m.rk===20?'开场天赋就绪，等浮空再猛击':'留天赋接浮空猛击';
    if(m.k==='全金属猎豹')return '回避正面攻击，绕背清群';
    if(m.steps.includes('猛击'))return '手控猛击时机';
    return 'R'+m.rk+' · '+role(m).name;
  }
  function chainGuide(r){
    const parts=r.chain.map(({step,users})=>{
      const links=users.map(w=>{
        const m=r.members.find(n=>n.w===w);
        const a=[...m.own,...m.master,m.talent].find(t=>C.stepOf(t)===step);
        if(!a)return '';
        const side=X.combo.reaction(a.effect).side;
        return `<button data-who="${w}">${w} · ${esc(a.name)}${side?'（'+side+'）':''}</button>`;
      });
      return `<div><b>${step}</b>${links.join('')||'暂无'}</div>`;
    });
    return `<div id="ch-chain-info" hidden>${parts.join('')}<small>点战技查看成员配装。按命中顺序接招，两步由同一人负责时分开释放。人数不含英雄和拔刀战技。</small></div>`;
  }
  function top(o,g,r){
    const list=stages.filter(t=>!!t.solo===!!g.solo), index=list.indexOf(g);
    const rank=badge(o,g),win=list.filter(z=>badge(o,z)).length;
    const selected=g.solo?'大魔境':'计时';
    const group=(on,label,id)=>`<button data-mode="${id}" aria-pressed="${on}">${label}</button>`;
    const grading=['S','A','B'].map((n,i)=>`<div class="ch-target"><b>${n}</b><strong>${g.solo?g.grades[i]+' 层':g.times[i][o.diff]}</strong></div>`).join('');
    const options=list.map((t,i)=>{
      const hidden=!t.solo&&t.ch>X.chapter()&&t!==g;
      const name=hidden ? (t.ch===8?'通关后':'第'+t.ch+'章')+' · 点击预览' : t.name;
      return `<option value="${t.id}" ${g===t?'selected':''}>${nn(i+1)}　${esc(name)}　Lv ${t.cap} ${badge(o,t)?'· '+badge(o,t):''}</option>`;
    }).join('');
    const toggle=r.blocked?'本关停用':r.using?'已开启':'已关闭';
    return `<div class="ch-head"><h1>挑战之地</h1>
      <div class="ch-seg" aria-label="挑战模式">${group(!g.solo,'计时挑战 · 19',0)}${group(!!g.solo,'大仙人大魔境 · 3',1)}</div>
      <button class="ch-switch" id="ch-seven" role="switch" aria-label="使用幸运七" aria-checked="${r.using}" ${r.blocked?'disabled':''} title="${r.blocked||'只影响挑战配装。未取得大魔境困难许可时保持关闭。'}"><i></i>幸运七 <span>${toggle}</span></button>
      <div class="ch-seg ch-diff" aria-label="难度">${levels.map((n,i)=>`<button data-diff="${i}" aria-pressed="${o.diff===i}">${n}</button>`).join('')}</div></div>
    <section class="ch-stage">
      <div class="ch-pick"><div class="ch-controls">
        <button class="btn" data-next="-1" aria-label="上一关" ${!index?'disabled':''}>‹</button>
        <select class="inp" id="ch-stage" aria-label="选择${selected}关卡">${options}</select>
        <button class="btn" data-next="1" aria-label="下一关" ${index===list.length-1?'disabled':''}>›</button>
      </div>
      <div class="ch-line"><span class="ch-stars" aria-label="${g.stars} 星">${'★'.repeat(g.stars)}<i>${'★'.repeat(5-g.stars)}</i></span>
        <span>${g.waves} ${g.solo?'层':'波'}</span><span>上限 Lv ${g.cap}</span>
        <a href="#/grind">队伍 Lv ${r.level} ↗</a>
        ${r.level<g.cap?`<span class="ch-warn">入场不补等级</span>`:''}</div></div>
      <div class="ch-scores"><div class="ch-line">${grading}</div><small>${g.solo?'B / A 服装奖励 · ':'首次 A 以上 · '}${esc(g.reward)}</small></div>
      <label class="ch-record"><select class="inp" id="ch-result" aria-label="本关最高评价"><option value="">记成绩</option>${['S','A','B','C'].map(n=>`<option ${rank===n?'selected':''} value="${n}">${n} 级</option>`).join('')}</select><small>${levels[o.diff]}　${win} / ${list.length}</small></label>
    </section>`;
  }

  // Cumulative blue stones at boss checkpoints. A result or enough
  // currency never implies that a license was actually purchased.
  const payouts=[100,400,800,1300,2000,2800,4000,5200,6500,7900,9400,11000,12700,15000];
  const balance=n=>Math.max(0,Math.min(9999999,Math.floor(+n)||0));
  const checkpoint=(g,o)=>{const v=+o.floors?.[g.id];return v>0&&v<=g.waves&&v%10===0?v:g.grades[0];};
  function estimate(g,o){
    const floor=checkpoint(g,o),prize=payouts[floor/10-1]*[1,3,6][o.diff],need=Math.max(0,60000-balance(o.blue));
    const fmt=n=>n.toLocaleString('en-US');
    return `${levels[o.diff]} ${floor} 层可得 ${fmt(prize)} 蓝水晶　${need?'还差 '+fmt(need)+'，约需 '+Math.ceil(need/prize)+' 趟':'已够兑换，购买后可手动打开幸运七'}`;
  }
  function license(g,o){
    const options=payouts.slice(0,g.waves/10).map((v,i)=>{
      const n=(i+1)*10;
      return `<option value="${n}" ${n===checkpoint(g,o)?'selected':''}>${n} 层</option>`;
    }).join('');
    return `<details class="ch-license"><summary>幸运七许可估算　<output id="ch-cost">${estimate(g,o)}</output></summary>
      <div class="ch-line"><label>现有蓝水晶 <input class="inp" id="ch-blue" type="number" step="1" min="0" max="9999999" value="${balance(o.blue)}"></label>
      <label>每趟能过 <select class="inp" id="ch-floor">${options}</select></label>
      <small>困难许可需 60,000 蓝水晶。按每趟稳定打完所选层数估算，不会自动扣款或打开开关。</small></div></details>`;
  }
  function plan(g,r,o){
    const gate=r.gate;
    const warnings=[];
    if(gate)warnings.push(gate);
    if(g.rule && !gate.includes(g.rule)) warnings.push(g.rule);
    if(o.lucky && r.blocked)warnings.push('幸运七已停用 · '+r.blocked);
    if(g.type==='soul'){
      const missing=r.members.filter(m=>!m.k).map(m=>m.w);
      if(missing.length)warnings.push(missing.join('、')+' 还需学会灵魂骇客');
    }
    const hero=r.hero;
    const assist=[...r.chain].filter(a=>!a.users.length).map(a=>a.step);
    const chain=r.chain.map(a=>`<span class="${a.users.length?'':'ch-warn'}" title="${a.users.join('、')||'暂无可用战技'}">${a.step} <b>${a.users.length}</b></span>`).join('<i>→</i>');
    const heads=r.members.filter(z=>z.k);
    const cnt=[2,1,3].map((rr,i)=>heads.filter(m=>m.role===rr).length+[' 攻',' 防',' 回复'][i]).join(' · ');
    const absent=heads.length<r.members.length||(!g.solo&&!heads.some(m=>m.role===3));
    const risks=r.danger?'队伍低于关卡上限 '+(g.cap-r.level)+' 级，优先保住治疗者。':'';
    return `<section class="ch-tactic">
      ${warnings.length?`<div class="ch-alert">${warnings.map(esc).join('　·　')}</div>`:''}
      <div class="ch-key"><span>${g.tag}</span><strong>${g.idea}</strong></div>
      <div class="ch-points"><div><b>起手</b>${g.start}</div><div><b>后程</b>${g.finish}</div></div>
      ${g.id===18?'<p>通关后先击败古岚戴普斯、龙轰、尼尔兹宾忒和安比雷欧，在都市交流「艾欧尼翁最强」，再去大剑击败赛菈提尼亚。</p>':''}
      ${g.id===10&&X.plan.cap(X.plan.load(),'机械刺客')<20?`<a href="${X.awake.link('机械刺客')}">查看机械刺客觉醒任务 ↗</a>`:''}
      ${g.solo?`<div class="ch-line ch-recruit"><b>招募优先</b>${r.heroes.map(c=>X.chip.chara(c.hero.name,21)).join('')||'<a href="#/builds">记录已加入的英雄</a>'}<small>按商店实际出现顺序取舍</small></div>
      <div class="ch-sub">${o.diff===2?'困难难度下无敌效果失效，使用幸运七需要先兑换许可。':'先独自入场，每 10 层有首领。'}靠浮空攻击控住敌群，招募上限为六位英雄。</div>${license(g,o)}`:
        `<div class="ch-line ch-party"><span>${cnt}</span><span class="ch-divider"></span>
        <button id="ch-chain" class="ch-chain" aria-controls="ch-chain-info" aria-expanded="false" title="查看六人连击分工">${chain}<small>分工 ▾</small></button>
        ${g.type==='soul'?'<b>禁用英雄</b>':hero?`<span class="ch-hero">同行英雄 ${X.chip.chara(hero.hero.name,24)}<small>${esc(hero.name)}</small></span>`:'<a href="#/builds">补记已加入的英雄</a>'}</div>`}
      ${g.solo?'':chainGuide(r)}
      ${absent?'<p class="ch-warn">个人职阶记录不足，无法凑齐完整队形。请到<a href="#/builds">职阶规划</a>补记已学职阶。</p>':''}
      ${!g.solo&&assist.length?`<p class="ch-warn">六人当前缺少${assist.join('、')}，先用已有招式控制，不必等完整连击。</p>`:''}
      ${risks?`<p class="ch-warn">${risks}</p>`:''}
      ${r.required.length?`<p>灵魂骇入清单尚缺　${r.required.map(n=>`<a href="#/soul?q=${enc(n)}">${n} ↗</a>`).join('　')}</p>`:''}
    </section>`;
  }

  function memberRow(m,focus){
    return `<button class="ch-person ${m.driver?'pilot':''}" style="--tone:var(--${role(m).key})" data-who="${m.w}" aria-pressed="${m.w===focus}">
      <span class="ch-line">${X.avatar(m.w,34)}<b>${m.w}</b>${m.driver?'<em>主控</em>':`<small>${role(m).name.slice(0,2)}</small>`}</span>
      <span class="ch-line">${m.c?X.ico.job(m.c,20):''}${esc(m.k||'未记录')}<small>${m.k?'R'+m.rk:''}</small></span>
    </button>`;
  }
  const blank = s=>`<span class="ch-empty">${s}</span>`;
  function art(a){
    if(!a)return blank('暂空');
    const fx=X.combo.reaction(a.effect);
    const info=fx?[fx.side,fx.step].join(''):a.effect?.split(' ').find(x=>/侧面|正面|背面|回避|领域|高仇恨值|回复/.test(x));
    const title=a.soul?a.fx:a.effect;
    const href=(a.soul?'#/soul?q=':'#/arts?q=')+enc(a.name);
    return `<a class="ch-art" href="${href}" ${a.soul?`title="${esc(title)}"`:`data-tip="art:${esc(a.name)}"`}>
      ${X.ico.art(a.soul?{icon:a.ic,type:a.kind}:a,26)}<span>${esc(a.name)}
      ${a.src?`<small>${esc(a.src)} R${a.lv}</small>`:''}</span>${info?`<small class="${fx?'reaction':''}">${esc(info)}</small>`:''}</a>`;
  }
  function member(m,g,r){
    if(!m?.k)return `<div class="ch-box">${m?.w||''} 暂无可用职阶。<a href="${m?.missing?rankLink(m.missing,m.w):'#/builds'}">前往记录 →</a></div>`;
    const made=X.gemPlan.made(),rows=[0,1,2].map(j=>`<div class="ch-pair">
      ${j>=r.slots?blank('栏位未开'):art(m.master[j])}<span>×</span>${art(m.own[j])}</div>`).join('');
    const skills=m.skills.map(a=>{
      if(a.soul)return `<a class="ch-skill" href="#/soul?q=${enc(a.name)}" title="${esc(a.e0||a.e1)}">${X.ico.skill(a.ic,21)}${esc(a.name)}</a>`;
      const add=a.name==='随时都能上'?' · '+X.lucky.gauge(a.rank)+'%':'';
      return `<div class="ch-skill">${X.chip.skill(a.name,20)}<a href="${rankLink(a.cls,m.w)}">${a.cls} R${a.rank}${add}</a></div>`;
    }).join('');
    const gems=m.gems.map(n=>`<div class="ch-skill">${X.chip.gem(n,20)}<small class="${made[n]?'ch-done':''}">${made[n]?'Lv '+esc(made[n]):'未记录'}</small></div>`).join('');
    const A=X.accessories, inv=r.equipment.active;
    const acc=inv ? m.acc.map(({names,note,stock,star})=>`<div class="ch-item" data-equipped="${esc(names[0])}">
      ${A.link(names[0])}<small>${esc(note)}</small><div>${A.gradeText(star)} · 已配 1 件　持有 ${stock} 件</div></div>`).join('')+A.empty(m.acc.length,r.accSlots)
      :m.acc.map(({names,note})=>`<div class="ch-item"><b>${A.link(names[0])}</b><small>${note}</small>
      <div>备选　${names.slice(1).map(n=>A.link(n)).join(' / ')}</div></div>`).join('');
    const talent=m.talent?X.chip.art(m.talent.name,23):'暂无';
    const src=m.talent?.src && m.talent.src!==m.k&&!m.lucky?' · '+m.talent.src+' R20':'';
    const source=m.spirit?'灵魂技能':'大师技能';
    const reason=m.lucky?'拔刀前充能 '+m.charge+'% · 拔刀后切换专属战技':m.spirit?'类别 · '+m.spirit:role(m).name;
    return `<article class="ch-box" data-detail="${m.w}" style="--tone:var(--${role(m).key})">
      <div class="ch-desc"><div class="ch-line">${X.avatar(m.w,38)}<b>${m.w}</b><em>${job(m)}</em>
      ${X.chip.cls(m.k,23)}<a href="${rankLink(m.k,m.w)}">R${m.rk} ↗</a><small>${reason}</small></div>
      <div class="ch-line">天赋 ${talent}${src} ${m.lucky?'<a href="#/lucky">拔刀攻略 ↗</a>':''}</div></div>
      <p class="ch-tip">${esc(instruction(m,g,r))}</p>
      <div class="ch-load"><section class="ch-fusion"><h3>${m.spirit?'灵魂战技':'融合战技'}<small>${m.spirit?'安格努斯 × 科维斯':'左侧大师 × 右侧职阶'}</small></h3>${rows}</section>
        <section><h3>${source}</h3>${skills}${m.skills.length<r.slots?blank(m.spirit?'还需灵魂骇入':'可继承技能不足'):''}</section>
        <section><h3>宝珠<small>制作记录</small></h3>${gems}</section>
        <section><h3>饰品<small>${inv?'按库存':'参考 · 每行一件'}</small></h3>${acc}</section></div>
      ${m.spirit?`<div class="ch-sub"><a href="${X.soulKit.route(m.spirit,m.w)}">${m.spirit}配装专题 ↗</a>　只列初始和<a href="#/soul">灵魂骇入清单</a>已勾选的招式。空位需先完成对应骇入。</div>`:''}
    </article>`;
  }
  function rules(g){
    return `<details class="ch-help"><summary>配队依据、幸运七许可与资料来源</summary>
      <p>读取<a href="#/builds">已勾选的职业和个人等级</a>，结合关卡目标、队伍分工、可用大师技能和连击挑选主控。挑战独立配队，不考虑练级收益，不修改原队伍或锁定。录入首件饰品后，按手册库存统一分配，全队共用件数，每人同类效果限一件。切到参考配装可查看理想目标。</p>
      <p>同一横排的两招可设为融合。需要等连击窗口时可单独释放。每个连击环节按能使用该招的成员人数统计，不含英雄或拔刀后才出现的专属战技。职阶等级看本人，栏位按记录的队伍等级估算。饰品数量不分稀有度，悬停数值仅作参考，点名称可查各档效果和获取方式。</p>
      <p>开关只控制是否安排诺亚用无限之剑。普通天赋也可以使用「随时都能上」。拿到被动与取得大魔境许可是两件事。大魔境困难难度需先在蓝色兑换处花 60,000 蓝色诺彭水晶兑换许可。这里不会花费游戏货币。</p>
      <p>关卡只在切换时显示详情。计时挑战按手册当前章节标注预览，实际开放以游戏为准。成绩按关卡和难度独立保存，选择「记成绩」清空该项。</p>
      <p>${external(wiki,'送行者的收集手册 · 计时挑战')}　${external('https://www.xenoserieswiki.org/wiki/Time_Attack_(XC3)','关卡限制')}　${external('https://www.xenoserieswiki.org/wiki/Archsage%27s_Gauntlet','大仙人大魔境')}　${external('https://www.xenoserieswiki.org/wiki/Prize_X-change_Blue','许可价格')}　${external('https://exionvault.com/xenoblade-chronicles-3-archsage-gauntlet-guide/','全金属猎豹回避思路')}</p>
    </details>`;
  }
  X.page('challenge',{title:'挑战之地',render(el,args,q){
    let opt=read(),g,r,focus='',all=false;
    opt.diff=[0,1,2].includes(opt.diff)?opt.diff:1;
    g=stages.find(t=>t.id===+(q.id||opt.id))||stages[0];
    const paint=()=>{
      const list=all?r.members:[r.members.find(m=>m.w===focus)||r.members[0]];
      el.querySelector('#ch-members').innerHTML=r.members.map(m=>memberRow(m,all?'':focus)).join('');
      el.querySelector('#ch-kits').innerHTML=list.map(m=>member(m,g,r)).join('');
      const b=el.querySelector('#ch-all');
      if(b){b.textContent=all?'只看主控':'展开六人';b.setAttribute('aria-pressed',String(all));}
    };
    function draw(){
      r=C.solve(X.plan.load(),g,opt);
      focus=r.main?.w||r.members[0]?.w;
      all=false;
      const title=g.solo?'入场配装':'六人配装';
      const note=r.main?`建议主控 <b>${r.main.w} · ${r.main.k}</b>　${esc(why(r.main,g,r))}`:'暂无主控人选';
      el.innerHTML=top(opt,g,r)+plan(g,r,opt)+`<div class="ch-line ch-caption"><h2>${title}</h2><span>${note}</span>
        ${X.accessories.guide(r.equipment,' · 已配 '+r.equipment.used+'/'+r.equipment.capacity)}
        ${g.solo?'':'<button class="btn sm" id="ch-all">展开六人</button>'}<a href="#/builds">更新职阶 ↗</a></div>
        <div id="ch-members" ${g.solo?'hidden':''}></div><div id="ch-kits"></div>`+rules(g);
      paint();
    }
    function update(patch){
      opt={...read(),diff:opt.diff,id:g.id,...patch};
      store.set('challenge',opt);
      draw();
    }
    function pick(t){
      if(!t)return;
      const previous=g;
      g=t;
      if(q.id)history.replaceState(history.state,'','#/challenge?id='+g.id);
      update({[previous.solo?'gauntlet':'time']:previous.id,[g.solo?'gauntlet':'time']:g.id});
    }
    function setEstimate(t,save){
      const patch=t.id==='ch-blue'?{blue:balance(t.value)}:{floors:{...opt.floors,[g.id]:+t.value}};
      const next={...read(),diff:opt.diff,id:g.id,...patch};
      el.querySelector('#ch-cost').textContent=estimate(g,next);
      if(save){
        if(t.id==='ch-blue')t.value=patch.blue;
        if(store.set('challenge',next))opt=next;
      }
    }
    el.addEventListener('input',e=>{if(e.target.id==='ch-blue')setEstimate(e.target,false);});
    el.addEventListener('change',e=>{
      const t=e.target;
      if(t.id==='ch-floor'||t.id==='ch-blue')setEstimate(t,true);
      if(t.id==='ch-stage')pick(stages.find(z=>z.id===+t.value));
      if(t.id==='ch-result'){
        const results={...read().results}, key=g.id+'-'+opt.diff;
        if(t.value)results[key]=letter(t.value);else delete results[key];
        const next={...read(),id:g.id,diff:opt.diff,results};
        if(store.set('challenge',next))opt=next;
        el.querySelector('.ch-stage').outerHTML=fragment(top(opt,g,r),'.ch-stage');
      }
    });
    function fragment(html,selector){
      const tmp=document.createElement('template');
      tmp.innerHTML=html;
      return tmp.content.querySelector(selector).outerHTML;
    }
    el.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b||b.disabled)return;
      const d=b.dataset;
      if(d.who){focus=d.who;all=false;paint();}
      else if(b.id==='ch-chain'){
        const detail=el.querySelector('#ch-chain-info');
        detail.hidden=!detail.hidden;
        b.setAttribute('aria-expanded',String(!detail.hidden));
        b.querySelector('small').textContent=detail.hidden?'分工 ▾':'收起 ▴';
      }
      else if(b.id==='ch-all'){all=!all;focus=r.main?.w;paint();}
      else if(b.id==='ch-seven')update({lucky:!r.using});
      else if(d.diff!==undefined)update({diff:+d.diff});
      else if(d.next)pick(stages[g.id-1+Number(d.next)]);
      else if(d.mode!==undefined&&!!+d.mode!==!!g.solo){
        const id=+d.mode?opt.gauntlet:opt.time;
        pick(stages.find(t=>t.id===id&&!!t.solo===!!+d.mode)||stages[+d.mode?19:0]);
      }
    });
    draw();
  }});
})();

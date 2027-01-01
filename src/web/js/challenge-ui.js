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
    if(m.duty==='second'&&!m.steps.length)return '副防卫';
    return dutyName[m.duty]||role(m).name;
  }
  // Keys are actual arts. An opener is only available if its art survived
  // the route filter, the slot limits and the final utility substitutions.
  const openers={
    蓄劲提升:'在近战脚下放「蓄劲提升」，让队友吃到暴击率加成。',
    神秘视觉:'先开「神秘视觉」提高暴击率。',
    九死一杀:'先开「九死一杀」提高伤害和仇恨获取量。',
    鬼斩刃:'用「鬼斩刃」拉住主目标，让敌人背对队友。',
    光谱斩击:'用「光谱斩击」回避重击并吸引仇恨。',
    火花幻象:'先开「火花幻象」稳住仇恨。',
    猛砸:'用「猛砸」吸引周围敌人。',
    彩蝶刃:'用「彩蝶刃」接住主目标。',
    高贵嘲讽:'队友被盯上时用「高贵嘲讽」拉回目标。',
    电子领域:'把「电子领域」放在前排脚下吸收伤害。',
    十字冲击:'先打「十字冲击」，把补充力量留给重击。',
    双旋斩II:'从侧面打「双旋斩II」提高暴击率。',
    反逆之刃:'绕到背后打「反逆之刃」。',
    快速射击:'从正面用「快速射击」躲开敌人的重击。',
    脉冲波:'敌人聚拢后再用「脉冲波」。',
    暴君十字:'用「暴君十字」给主目标附加减益。',
    热情澎湃:'先开「热情澎湃」强化输出。',
    召唤元素:'开场用「召唤元素」积累元素。',
    无双炎刃:'从正面用「无双炎刃」起手。',
    大地之击:'用「大地之击」打聚在一起的目标。',
    迅速射击:'从侧面用「迅速射击」打出站位加成。',
    大轮花:'把「大轮花」放在主力输出脚下，加快战技填充。',
    环绕治疗:'站在前排附近，队友掉血时用「环绕治疗」。',
    力量之环:'把「力量之环」放在主力输出脚下。',
    治疗弹:'等前排掉血后用「治疗弹」群体回复。',
    救赎:'队友一起掉血时用「救赎」群体回复。',
    棱镜之环:'把「棱镜之环」放在近战队友脚下。',
    圣灵之光:'先用「圣灵之光」获得增益。',
    破军:'靠近需要治疗的队友，用「破军」边打边回复。',
    无相刃:'用「无相刃」降低主目标的物理防御。',
    胧影:'用「胧影」为前排提供回避领域。'
  };
  function fusionPartner(m,link){
    if(link?.step!=='猛击'||link.source==='天赋')return null;
    const partner=link.source==='大师'?m.own[link.row]:m.master[link.row];
    return partner && !C.stepOf(partner) ? partner : null;
  }
  function opener(m,g){
    // Don't spend the partner of a recommended fusion finisher at the start.
    const reserved=g.solo?null:fusionPartner(m,m.links.find(a=>a.step==='猛击'));
    const arts=m.own.concat(m.master).filter(a=>a!==reserved);
    const has=n=>arts.some(a=>a.name===n);
    if(m.spirit){
      const a=arts.find(a=>!C.stepOf(a)&&/回复|高仇恨值|范围/.test(a.effect))||arts.find(a=>!C.stepOf(a));
      const roleTip=m.role===3?'贴近受伤队友，优先救人。':m.role===1?'让敌人背对队友，守住前排。':'集火当前目标。';
      return '选择「'+m.spirit+'」。'+roleTip+(a?'连击间隙用「'+a.name+'」。':'');
    }
    if(g.solo && m.k==='全金属猎豹'){
      const dodge=arts.concat(m.talent||[]).filter(a=>/(^| )回避( |$)/.test(a.effect)).map(a=>'「'+a.name+'」');
      if(dodge.length)return dodge.join('、')+(dodge.length>1?'错开使用，留一招躲重击。':'留给敌人的重击。');
    }
    if(has('九死一杀')&&has('鬼斩刃'))return '先开「九死一杀」，再用「鬼斩刃」拉稳仇恨。';
    if(has('圣灵之光')&&has('共振旗帜'))return '用「圣灵之光」叠增益，再用「共振旗帜」分享给全队。';
    if(has('召唤元素')&&has('元素射击'))return '先用「召唤元素」，攒好元素再打「元素射击」。';
    if(has('暴君十字')&&has('毁灭杀戮'))return '用「暴君十字」附加减益，再用「毁灭杀戮」扩散。';
    if(has('环绕治疗')&&has('力量之环'))return '在近战脚下放「力量之环」，用「环绕治疗」照顾前排。';
    if(has('大轮花')&&m.talent?.name==='辉煌旋律')return '在输出位放「大轮花」，队友交完战技后再用天赋「辉煌旋律」。';
    if(has('电子领域')&&m.role===1)return openers.电子领域;
    if(has('十字冲击')&&m.k==='闪光击剑士')return openers.十字冲击;
    if(has('棱镜之环'))return openers.棱镜之环;
    if(has('胧影'))return openers.胧影;
    const useful=arts.find(a=>openers[a.name]);
    if(useful)return openers[useful.name];
    const dodge=arts.find(a=>/(^| )回避( |$)/.test(a.effect));
    if(dodge)return '用「'+dodge.name+'」回避敌人的重击。';
    const a=arts.find(a=>!C.stepOf(a));
    return a?'用「'+a.name+'」起手。':'';
  }
  function linkAdvice(m,r){
    const parts=[];
    const result={破防:'破防',倒地:'接倒地',浮空:'打出浮空',眩晕:'打出眩晕',猛击:'猛击收尾',爆裂:'触发爆裂消怒'};
    for(const link of m.links){
      const {step,art,source,side,row}=link;
      const i=r.chain.findIndex(a=>a.step===step);
      const prior=r.chain[i-1]?.step;
      const gap=r.chain.slice(0,i).find(a=>!a.users.length);
      if(gap){
        parts.push('六人缺少'+gap.step+'，不用专门等「'+art.name+'」接'+step+'。');
        continue;
      }
      const fusion=fusionPartner(m,link);
      const action=fusion?'「'+m.master[row].name+' × '+m.own[row].name+'」融合':
        (source==='天赋'?'天赋':'')+'「'+art.name+'」';
      const self=prior && m.steps.includes(prior);
      const when=step==='爆裂'?'敌人发怒并眩晕后，':self?'再':prior?prior+'后，':'';
      const start=when+(side?'从'+side:'')+'用'+action+result[step];
      const next=r.chain[i+1];
      if(next?.users.length && !next.users.includes(m.w)){
        parts.push(start+'，让'+next.users.join('或')+'接'+next.step+'。');
      }else{
        parts.push(start+(next?.users.includes(m.w)&&next.step!=='爆裂'?'，':'。'));
      }
    }
    return parts.join('');
  }
  function instruction(m,g,r){
    if(!m?.k)return '';
    if(m.lucky){
      const hit=m.own.find(a=>/(侧面|正面|背面)/.test(a.effect));
      const start=m.charge===100?'开场直接用「无限之剑」。':
        (hit?'从'+hit.effect.match(/侧面|正面|背面/)[0]+'用「'+hit.name+'」补槽。':'靠职阶动作补槽。')+'天赋亮起后用「无限之剑」。';
      if(!g.solo&&r.burst)return start+'拔刀后从正面用迅子击闪集火。'+
        (r.chain.every(a=>a.users.length)?'把倒地的敌人留给队友接眩晕和爆裂。':'队友的连击还不完整，优先集中输出。');
      return start+(g.waves===1&&r.chain[1].users.length?'拔刀后从正面用迅子击闪，倒地后再用重力呼啸。':'拔刀后用和声荡波清场，天赋充满时用最终幸运七。');
    }
    const prep=opener(m,g);
    if(g.solo)return prep+'开局优先招募治疗者。';
    const combo=linkAdvice(m,r);
    const bonus=r.burst&&m.talent?.effect?.includes('浮空特效')?'天赋「'+m.talent.name+'」可以直接补伤害。':'';
    return prep+combo+bonus;
  }
  function why(m,g,r){
    if(m.lucky)return m.charge===100?'开场即可拔刀':'先给无限之剑充能';
    if(g.solo)return m.own.some(a=>/(^| )回避( |$)/.test(a.effect))?'留回避招式躲重击':'优先处理威胁最大的目标';
    if(m.spirit)return m.spirit+' · '+role(m).name;
    const last=r.chain.every(a=>a.users.length)&&m.links.find(a=>a.step===r.chain[3].step);
    if(last)return '手控「'+last.art.name+'」接'+last.step;
    if(m.steps.includes('破防')){
      const down=r.chain[1].users;
      return '手控破防'+(down.includes(m.w)?'，可自行接倒地':down.length?'，由'+down.join('或')+'接倒地':'');
    }
    const first=m.links.find(a=>r.chain.slice(0,r.chain.findIndex(t=>t.step===a.step)).every(t=>t.users.length));
    if(first)return '手控「'+first.art.name+'」接'+first.step;
    if(g.type==='link'&&['诺亚','弥央'].includes(m.w))return '融合蓄灵衔，变身清场';
    return 'R'+m.rk+' · '+role(m).name;
  }
  function chainGuide(r){
    const parts=r.chain.map(({step,users})=>{
      const links=users.map(w=>{
        const m=r.members.find(n=>n.w===w);
        const link=m.links.find(t=>t.step===step);
        if(!link)return '';
        const {side,art:a,source}=link;
        const origin=m.spirit&&source!=='天赋'?'灵魂':source;
        return `<button data-who="${w}">${w} · ${esc(a.name)}${side?'（'+side+'）':''}<small>${origin}</small></button>`;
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
    if(r.using && r.burst)warnings.push('拔刀后战技固定。重力呼啸和最终幸运七会打断爆裂路线，消怒前先别用。');
    if(g.type==='soul'){
      const missing=r.members.filter(m=>!m.k).map(m=>m.w);
      if(missing.length)warnings.push(missing.join('、')+' 还需学会灵魂骇客');
    }
    const hero=r.hero;
    if(!g.solo && g.type!=='soul' && !hero)warnings.push('暂无符合本关连击路线的同行英雄');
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
      ${g.id===18?'<p>第七章起可去都市听取情报，讨伐四只强敌后在休息地交流。<a href="#/endgame?tab=boss">核对五大强敌与墓碑 ↗</a></p>':''}
      ${g.id===19&&gate?'<p><a href="#/endgame">核对本篇 ↗</a>　<a href="?story=fr#/">核对扩展剧情 ↗</a></p>':''}
      ${g.id===10&&X.plan.cap(X.plan.load(),'机械刺客')<20?`<a href="${X.awake.link('机械刺客')}">查看机械刺客觉醒任务 ↗</a>`:''}
      ${g.solo?`<div class="ch-line ch-recruit"><b>招募优先</b>${r.heroes.map(c=>X.chip.chara(c.hero.name,21)).join('')||'<a href="#/builds">记录已加入的英雄</a>'}<small>按商店实际出现顺序取舍</small></div>
      <div class="ch-sub">${o.diff===2?'困难难度下无敌效果失效，使用幸运七需要先兑换许可。':'先独自入场，每 10 层有首领。'}靠浮空攻击控住敌群，招募上限为六位英雄。</div>${license(g,o)}`:
        `<div class="ch-line ch-party"><span>${cnt}</span><span class="ch-divider"></span>
        <button id="ch-chain" class="ch-chain" aria-controls="ch-chain-info" aria-expanded="false" title="查看六人连击分工">${chain}<small>分工 ▾</small></button>
        ${g.type==='soul'?'<b>禁用英雄</b>':hero?`<span class="ch-hero">同行英雄 ${X.chip.chara(hero.hero.name,24)}<small>${esc(hero.name)}</small></span>`:'<a href="#/builds">查看已加入的英雄</a>'}</div>`}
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
    if(m?.blockedTalent)return `<div class="ch-box">${esc(m.w)} 当前职阶的天赋与本关连击冲突，暂时没有能替换的 R20 天赋。<a href="#/builds">核对其他可用职阶 ↗</a></div>`;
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
      <p>计时挑战按关卡选择连击路线，统一检查职业战技、大师战技、天赋战技、灵魂骇入和同行英雄。爆裂队走眩晕后爆裂，猛击队走浮空后猛击。只有条件增伤的战技不会抢连击。天赋冲突时优先用本人已掌握的 R20 天赋替代。</p>
      <p>同一横排的两招可设为融合。需要等连击窗口时可单独释放。每个连击环节按能使用该招的成员人数统计，不含英雄或拔刀后才出现的专属战技。职阶等级看本人，栏位按记录的队伍等级估算。饰品数量不分稀有度，悬停数值仅作参考，点名称可查各档效果和获取方式。</p>
      <p>开关只控制是否安排诺亚用无限之剑。普通天赋也可以使用「随时都能上」。拿到被动与取得大魔境许可是两件事。大魔境困难难度需先在蓝色兑换处花 60,000 蓝色诺彭水晶兑换许可。这里不会花费游戏货币。</p>
      <p>关卡只在切换时显示详情。计时挑战按手册当前章节标注预览，实际开放以游戏为准。成绩按关卡和难度独立保存，选择「记成绩」清空该项。</p>
      <p>${external(wiki,'送行者的收集手册 · 计时挑战')}　${external('https://www.xenoserieswiki.org/wiki/Time_Attack_(XC3)','关卡限制')}　${external('https://www.xenoserieswiki.org/wiki/Archsage%27s_Gauntlet','大仙人大魔境')}　${external('https://www.xenoserieswiki.org/wiki/Prize_X-change_Blue','许可价格')}　${external('https://exionvault.com/xenoblade-chronicles-3-archsage-gauntlet-guide/','全金属猎豹回避思路')}</p>
    </details>`;
  }
  function companion(r,on){
    if(!r.hero||!store.get('finished',false))return '';
    const h=r.companion,A=X.accessories;
    const slots=h?.acc.map(a=>`<div>${A.link(a.names[0])}<small>${r.equipment.active?A.gradeText(a.star)+' · ':''}${esc(a.note)}</small></div>`).join('')||'';
    return `<div class="eg-gear"><label class="eg-check"><input type="checkbox" id="ch-hero-gear" ${on?'checked':''}>同行英雄饰品</label>
      ${h?`<span>${X.chip.chara(h.w,23)}<small>${r.equipment.active?'共用库存':'参考配装'}</small></span>${slots}${A.empty(h.acc.length,r.accSlots)}`:'<small>开启后将同行英雄纳入同一份配装计划。</small>'}</div>`;
  }
  C.kitUI={member,memberRow,chainGuide,why,companion};
  X.page('challenge',{title:'挑战之地',render(el,args,q){
    let opt=read(),g,r,focus='',all=false;
    opt.diff=/^[012]$/.test(q.diff||'')?+q.diff:[0,1,2].includes(opt.diff)?opt.diff:1;
    g=stages.find(t=>t.id===+(q.id||opt.id))||stages[0];
    const paint=()=>{
      const list=all?r.members:[r.members.find(m=>m.w===focus)||r.members[0]];
      el.querySelector('#ch-members').innerHTML=r.members.map(m=>memberRow(m,all?'':focus)).join('');
      el.querySelector('#ch-kits').innerHTML=list.map(m=>member(m,g,r)).join('');
      const b=el.querySelector('#ch-all');
      if(b){b.textContent=all?'只看主控':'展开六人';b.setAttribute('aria-pressed',String(all));}
    };
    function draw(){
      r=C.solve(X.plan.load(),g,{...opt,heroGear:opt.heroGear!==false});
      focus=r.main?.w||r.members[0]?.w;
      all=false;
      const title=g.solo?'入场配装':'六人配装';
      const note=r.main?`建议主控 <b>${r.main.w} · ${r.main.k}</b>　${esc(why(r.main,g,r))}`:'暂无主控人选';
      el.innerHTML=top(opt,g,r)+plan(g,r,opt)+(g.solo?'':companion(r,opt.heroGear!==false))+`<div class="ch-line ch-caption"><h2>${title}</h2><span>${note}</span>
        ${X.accessories.guide(r.equipment,' · 已配 '+r.equipment.used+'/'+r.equipment.capacity)}
        ${g.solo?'':'<button class="btn sm" id="ch-all">展开六人</button>'}<a href="#/builds">更新职阶 ↗</a></div>
        <div id="ch-members" ${g.solo?'hidden':''}></div><div id="ch-kits"></div>`+rules(g);
      paint();
    }
    function update(patch){
      opt={...read(),diff:opt.diff,id:g.id,...patch};
      if(!store.set('challenge',opt))opt=read();
      if(q.id||q.diff)history.replaceState(history.state,'','#/challenge?id='+g.id+(q.diff?'&diff='+opt.diff:''));
      draw();
    }
    function pick(t){
      if(!t)return;
      const previous=g;
      g=t;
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
      if(t.id==='ch-hero-gear')update({heroGear:t.checked});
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

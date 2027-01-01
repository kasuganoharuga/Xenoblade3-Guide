(function(){
  'use strict';
  const X=window.XB3;
  if(X.fr)return;
  const {idx:I,hunts:H,store,esc,enc,endgame:G,challenge:C,accessories:A}=X,{action,route,cite,sources}=G;
  const {foes,city}=X.endData,levels=['简单','普通','困难'];
  const tips=[
    ['从佛尼斯的黄樟树附近往杜玛之颚找。','把正面留给防卫者，治疗和攻击成员从侧后方站位。物理防御高，优先用以太攻击。'],
    ['亚艾提亚的克莱尔湖上空。可从卡普托柯尔山岭向南找湖。','半血后更难命中，提前备好命中技巧。能稳定浮空时，留连锁攻击在后半程集中输出。'],
    ['进入莫尔克纳大森林下层，深入遗忘大窟。战后可检查后方藤蔓。','愤怒后普攻更密集，留好救援和治疗。队伍脆弱时优先尝试爆裂消怒。'],
    ['沿嘉登西亚的艾尔提亚海寻找礁石缺口。船无法直接驶入，靠近后下船游过去。','物理防御低，以太防御高。选物理输出，留灵衔或连锁攻击应对范围攻击。'],
    ['收集五条情报并交流后，传送到大剑上层的灭光之虚，向西走。','减益持续很短，愤怒后增益更强。优先保证治疗者存活，看到破防再衔接，不要同时交完救援手段。']
  ];
  const bossLink=b=>route('boss')+'&id='+b.id;
  const floor=(v,cap)=>Math.max(0,Math.min(cap,Math.trunc(+v)||0));
  const cleared=(b,diff)=>floor(store.get('trophies',{})?.[b.id+'-'+diff],10);
  function prefs(){
    const p=store.get('huntPlan',{})||{},c=store.get('challenge',{})||{};
    return {diff:floor(p.diff??c.diff??1,2),burst:!!p.burst,lucky:!!p.lucky,heroGear:p.heroGear!==false};
  }
  function scenario(b,n,o){
    const e=I.enemyId[b.id];
    return {id:10000+b.id,type:o.burst?'burst':'boss',waves:1,tag:e.f.slice(0,2),ch:7,solo:false,cap:b.rows[n][0],def:b};
  }
  function plan(b,n,o){
    const g=scenario(b,n,o);
    return {g,r:C.solve(X.plan.load(),g,o)};
  }
  function rank(b,i){return (i?'再战 '+i:'初战')+' · Lv '+b.rows[i][0];}
  const options=(b,v)=>b.rows.map((_,j)=>`<option value="${j}" ${j===v?'selected':''}>${rank(b,j)}</option>`).join('');
  function list(d,b,o){
    const unlock=d.bossInfo===5&&d.f.discussed,complete=d.uq[d.bosses.at(-1).h];
    const note=d.bossInfo<5?'先收齐五条情报，前四战顺序不限。':!unlock?'情报已齐，去任意休息地点交流。':'已记交流，可以前往大剑。';
    const condition=complete&&d.done?'已满足手册中的两项前置':complete?'还需本篇通关':'需本篇通关并击败第五只';
    return `<section class="eg-panel sb-path">
      <h2>艾欧尼翁最强<small>情报 ${d.bossInfo} / 5　·　讨伐 ${d.defeated} / 5</small><span>${esc(note)}</span></h2>
      <div class="sb-stages">
        <div><b>01</b> ${G.check('city','都市 · 已听取情报',d.f.city)}<a href="${X.link.map(city.m,'strong=1')}">模组仓库附近 ↗</a></div>
        <div><b>02</b> ${G.check('discussed','休息地点 · 已交流',d.f.discussed,!d.f.discussed&&d.bossInfo<5)}<small>听取情报并击败前四只</small></div>
        <div><b>03</b> <a href="#/challenge?id=18">计时挑战 · 四神 ↗</a><small>${condition}</small></div>
      </div>
      <p>第七章起可去都市听匿名对话。前四只各提供一条情报。${d.ch<7?'目前为路线预览。':''}初战与珍稀种清单同步，墓碑再战按难度分别记录。</p>
    </section>
    <div class="sb-strip">${foes.map((f,i)=>{
      const e=d.bosses[i],done=d.uq[e.h],top=cleared(f,o.diff);
      return `<button data-boss="${f.id}" aria-pressed="${b===f}" class="${done?'done':''}">
        <small>0${i+1}　${i===4?'交流后':I.unique[e.h].region}</small>
        <strong>${esc(e.n)}</strong><span>Lv ${f.rows[0][0]} <i>→</i> ${f.rows.at(-1)[0]}</span>
        <small>${!done?i===4&&!unlock?'待核对前置':'未记击败':top?'✓ '+levels[o.diff]+' · 再战 '+top:'✓ 初战已过'}</small></button>`;
    }).join('')}</div>`;
  }
  function details(d,b,n,o){
    const j=foes.indexOf(b),e=d.bosses[j],u=I.unique[e.h],won=!!d.uq[e.h],top=cleared(b,o.diff);
    const [lv,hp]=b.rows[n],delta=lv-d.level;
    const a=H.hacks(u)[0],risk=delta>5?'高出队伍 '+delta+' 级，先补命中和生存。':delta>0?'高出队伍 '+delta+' 级。':'队伍等级已达到目标。';
    const needs=j===4&&(!d.f.discussed||d.bossInfo<5)&&!won;
    return `<section class="eg-panel sb-detail"><div class="sb-heading">
      <h2><a href="${X.link.enemy(e)}">${e.n} ↗</a><small>${e.f} · ${u.region}</small></h2>
      <label class="eg-check"><input type="checkbox" id="sb-defeat" ${won?'checked':''}>初战已击败</label>
      <label>${levels[o.diff]}最高记录 <select class="inp" id="sb-top" ${won?'':'disabled'}>${won?options(b,top):'<option>先记初战</option>'}</select></label></div>
      <p>${needs?'第五只需先完成上方交流。':''}${tips[j][0]} ${top&&!won?'取消初战后会保留再战历史，重新勾选后恢复显示。':''}</p>
      <div class="row">${action(H.mapLink(u),'初战位置')}${action(H.mapLink(u,true),'墓碑再战')}${j===4?action(G.loc('灭光之虚'),'灭光之虚'):''}
        ${action('#/soul?q='+enc(a.n)+'&map=1',(d.soul[a.k]?'✓ ':'')+'骇入 · '+a.n)}${X.forge.enemyLink(e)}
        ${j===2?A.link('传说咬咬'):''}</div>
      <div class="sb-numbers"><label>查看目标 <select class="inp" id="sb-aim">${options(b,n)}</select></label>
      <div>基础 HP <b>${hp.toLocaleString('en-US')}</b></div><div>物理防御 <b>${b.physical}%</b></div><div>以太防御 <b>${b.ether}%</b></div><div>破防抗性 <b>${b.resist}%</b></div></div>
      <p><b>${risk}</b> ${tips[j][1]} <small>切换目标只做试算。数值为基础数据，未计难度和战中变化。</small></p>
    </section>`;
  }
  function kits(d,b,o,g,r){
    const ui=C.kitUI,main=r.main;
    const absent=r.chain.filter(a=>!a.users.length).map(a=>a.step);
    const hint=absent.length?'六人缺少'+absent.join('、')+'，先核对已学职阶。':'点击连击条查看六人的分工。';
    const chain=r.chain.map(a=>`<span class="${a.users.length?'':'ch-warn'}">${a.step} <b>${a.users.length}</b></span>`).join('<i>→</i>');
    return `<section class="pg-challenge sb-kits">
      <div class="ch-line sb-controls">
        <h2>强敌配装</h2>
        <div class="ch-seg">${levels.map((label,j)=>`<button data-bdiff="${j}" aria-pressed="${o.diff===j}">${label}</button>`).join('')}</div>
        <div class="ch-seg">${['猛击','爆裂'].map((label,j)=>`<button data-route="${j}" aria-pressed="${+o.burst===j}">${label}</button>`).join('')}</div>
        <label class="eg-check" title="${esc(r.blocked||'安排诺亚使用无限之剑')}"><input id="sb-lucky" type="checkbox" ${r.using?'checked':''} ${r.blocked?'disabled':''}>使用幸运七</label>
        <a href="#/builds">更新职阶 ↗</a>
      </div>
      <div class="sb-line"><div class="ch-line">
        <button id="ch-chain" class="ch-chain" aria-controls="ch-chain-info" aria-expanded="false">${chain}<small>分工 ▾</small></button>
        ${r.hero?`<span class="ch-hero">同行 ${X.chip.chara(r.hero.hero.name,24)}</span>`:'<small>暂无符合连击路线的同行英雄</small>'}
        <small class="${absent.length?'ch-warn':''}">${hint}</small></div>
        ${ui.chainGuide(r)}
        ${o.burst&&r.using?'<p class="ch-warn">拔刀后战技固定。爆裂前不要用重力呼啸或最终幸运七，以免打断路线。</p>':''}
      </div>
      ${ui.companion(r,o.heroGear)}
      <div class="ch-line ch-caption"><span>${main?`建议主控 <b>${main.w} · ${main.k}</b>　${esc(ui.why(main,g,r))}`:'先在职阶规划里补齐个人记录。'}</span>
      ${A.guide(r.equipment,' · 已配 '+r.equipment.used+'/'+r.equipment.capacity)}
      <button class="btn sm" id="ch-all" aria-pressed="false">展开六人</button></div>
      <div id="ch-members"></div><div id="ch-kits"></div>
    </section>
    <p class="eg-note">按已学职阶、目标等级、物理与以太防御、种族和所选连击路线试配。优先保持连击完整，不改动原队伍与锁定。${d.done?'同行英雄按当前等级估算饰品栏。':'通关后可把英雄饰品纳入分配。'}连击人数不含英雄与拔刀后战技。</p>
    ${sources([cite('https://xenoblade3.cn/情报/艾欧尼翁最强','情报与交流'),cite('https://xenoblade3.cn/enemy/'+b.id,'各等级属性与掉落'),cite('https://www.18183.com/gonglue/202209/4152297.html','位置和战斗参考'),cite('https://xenoblade3.cn/挑战战斗/计时挑战','挑战开放条件')])}`;
  }
  function bind(host,d,q){
    let o=prefs(),b=foes.find(f=>f.id===+q.id)||foes.find(f=>!d.uq[I.enemyId[f.id].h])||foes[0],g,r,focus,all=false,n;
    const $=sel=>host.querySelector(sel);
    const next=()=>d.uq[I.enemyId[b.id].h]?Math.min(10,cleared(b,o.diff)+1):0;
    function paint(){
      const ui=C.kitUI;
      $('#ch-members').innerHTML=r.members.map(m=>ui.memberRow(m,all?'':focus)).join('');
      $('#ch-kits').innerHTML=(all?r.members:[r.members.find(m=>m.w===focus)||r.members[0]]).map(m=>ui.member(m,g,r)).join('');
      $('#ch-all').textContent=all?'只看主控':'展开六人';$('#ch-all').setAttribute('aria-pressed',String(all));
    }
    function draw(change=true){
      if(change)n=next();
      ({g,r}=plan(b,n,o));
      focus=r.main?.w||r.members[0]?.w;all=false;
      host.innerHTML=list(d,b,o)+details(d,b,n,o)+kits(d,b,o,g,r);
      paint();
    }
    function set(patch){
      const val={...o,...patch};
      if(store.set('huntPlan',val))o=val;
      draw('diff' in patch);
    }
    host.onclick=e=>{
      const btn=e.target.closest('button');if(!btn||btn.disabled)return;
      const {boss,who,bdiff,route}=btn.dataset;
      if(boss){b=foes.find(f=>f.id===+boss);history.replaceState(history.state,'',bossLink(b));draw();}
      else if(who){focus=who;all=false;paint();}
      else if(btn.id==='ch-all'){focus=r.main?.w||r.members[0]?.w;all=!all;paint();}
      else if(btn.id==='ch-chain'){
        const l=$('#ch-chain-info');l.hidden=!l.hidden;
        btn.setAttribute('aria-expanded',String(!l.hidden));btn.querySelector('small').textContent=l.hidden?'分工 ▾':'收起 ▴';
      }
      else if(bdiff!==undefined)set({diff:+bdiff});
      else if(route!==undefined)set({burst:!!+route});
    };
    host.onchange=e=>{
      const t=e.target,k=t.dataset.flag;
      if(t.id==='sb-aim'){n=floor(t.value,10);draw(false);}
      else if(t.id==='sb-defeat'){
        if(!H.setDone(I.unique[I.enemyId[b.id].h],t.checked)){t.checked=!t.checked;return;}
        history.replaceState(history.state,'',bossLink(b));d=G.read();draw();
      }else if(t.id==='sb-top'&&d.uq[I.enemyId[b.id].h]){
        const table=store.get('trophies',{})||{},key=b.id+'-'+o.diff;
        table[key]=floor(t.value,10);
        store.set('trophies',table);draw();
      }else if(t.id==='ch-hero-gear')set({heroGear:t.checked});
      else if(t.id==='sb-lucky')set({lucky:t.checked});
      else if(['city','discussed'].includes(k)){
        if(G.update({[k]:t.checked})){d=G.read();draw(false);}else t.checked=!t.checked;
      }
    };
    draw();
  }
  X.superboss={plan,cleared,bossLink};
  G.register('boss',()=>'',bind);
})();

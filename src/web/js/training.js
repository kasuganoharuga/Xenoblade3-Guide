(function(){
  'use strict';
  const X=window.XB3;
  if(X.fr)return;
  const {idx:I,esc,enc,store,endgame:G,grindTools:T,accessories:A,MAIN6:team,challengeStages:stages}=X;
  const {action,linkRank,route,cite,sources}=G;
  const link=k=>route('train')+'&part='+k;
  const tiers=['简单','普通','困难'],grade=v=>['S','A','B','C'].includes(v)?v:'';
  const gemHref=g=>'#/gems?g='+enc(g.name)+'&lv=10';
  const relics=A.catalog.filter(i=>i.sources.some(s=>s.kind==='legacy'));
  const nIf=(arr,test)=>arr.filter(test).length;
  const percent=v=>Math.round(v*100)+'%';
  const rankTargets={unlock:1,ten:10,ready:'cap',max:20};
  const needed=(row,key)=>row.lv<(key==='ready'?row.cap:rankTargets[key]);
  const limit=(v,max)=>Math.max(1,Math.min(max,Math.floor(+v)||1));
  function spot(id,no){
    const e=I.enemyId[+id],p=e?.pt?.[+no];
    if(!p||!X.field.inBounds(p))return null;
    return {m:p[0],x:p[1],z:p[2],kind:'grind',label:e.n+' · '+X.field.lvText(e.lv),href:X.link.enemy(e)};
  }
  const compare=(lv,enemy)=>{
    const d=enemy-lv;
    return {d,cp:T.mCP(d),csp:T.mCSP(d),dmg:T.mDMG(d)};
  };
  // Adjacent recommendations use actual spawns. Run trial scoring on a
  // separate settings object so the current level and area filters survive.
  function advice(lv){
    const settings=T.load(),result=T.compute({...settings,lv,risk:'safe'});
    const out=[];
    for(const area of result.list){
      const pool=area.ok.filter(p=>!p.e.c&&p.e.hp&&p.e.lv[0]>=lv-2&&p.e.lv[1]<=lv+3&&p.hpR<=3&&X.field.inBounds([p.m,p.x,p.z]));
      if(!pool.length)continue;
      pool.sort((a,b)=>b.r.v-a.r.v);
      const p=pool[0],no=p.e.pt.findIndex(t=>t[0]===p.m&&t[1]===p.x&&t[2]===p.z);
      if(no<0)continue;
      out.push({area,p,n:pool.length,ft:X.hunts.near(p),h:X.link.map(p.m,'train='+p.e.i+'&spot='+no)});
      if(out.length===3)break;
    }
    return out;
  }
  function trial(d,lv,enemy){
    const row=(title,level)=>{
      const z=compare(level,enemy);
      return `<tr><th>${title} Lv ${level}</th><td>${z.d>0?'+':''}${z.d}</td><td class="${z.csp?'eg-ok':'f-missing'}">${percent(z.csp)}</td><td>${percent(z.cp)}</td><td>${percent(z.dmg)}${Math.abs(z.d)>20?' *':''}</td></tr>`;
    };
    const a=compare(d.level,enemy),b=compare(lv,enemy);
    const tip=b.csp===0?'试调后敌人仍然低了至少 6 级，无法获得职阶学习度。':b.d>5?'等级差较大，先确认能否稳定命中并守住治疗者。':b.d<0?'等级仍高于敌人，想学会新职阶，可再往下调一点。':b.d===2?'高 2 级时，学习度和职阶点都有加成，伤害倍率仍是 100%。':'先比较倍率，再按实际清怪时间选等级。';
    const rec=advice(lv);
    return `<div class="tr-wrap"><table class="tr-table tr-level"><thead><tr><th>队伍等级</th><th>敌我差</th><th>职阶学习度</th><th>经验 / 职阶点</th><th>敌人伤害</th></tr></thead><tbody>${row('手册',d.level)}${row('试调',lv)}</tbody></table></div>
      <p>${esc(tip)}${Math.abs(a.d)>20||Math.abs(b.d)>20?'　* 对照表只到相差 20 级，超出按边界值展示。':''}</p>
      <div class="row">${[0,2,3,5].map(i=>`<button class="btn sm" data-gap="${i}" ${enemy-i<1||enemy-i>d.level?'disabled':''}>${i?'敌高 '+i+' 级':'同级'}</button>`).join('')}
      <button class="btn sm gold" id="tr-use" ${(!d.done&&!X.runs.isPlus())||lv===d.level?'disabled':''}>已在游戏调到 Lv ${lv}，更新手册</button></div>
      <h3>试调到 Lv ${lv} 后可去 <small>沿用练级页的地区选择 · 按普通遭遇估算</small></h3>
      ${rec.map(({area,p,n,ft,h})=>`<div class="tr-place"><span><b>${esc(area.an)}</b><small>${esc(area.rg)} · ${ft?'近 '+esc(ft):'未标地标'}</small></span>
        <span><a href="${X.link.enemy(p.e)}">${esc(p.e.n)}</a><small>${X.field.lvText(p.e.lv)}${p.e.el?' · 可能出精英':''}</small></span>
        <small>附近 ${n} 个候选点</small>${action(h,'定位')}</div>`).join('')||'<p>当前地区和等级没有合适的聚集点。可调整试算等级，或到练级页放宽地区限制。</p>'}
      <p>候选点只列等级在队伍 −2 到 +3 之间、没有额外出现条件的敌人。附近仍可能有其他高等级敌人。</p>
      ${action('#/grind','练级地区与筛选')} ${action(link('rank'),'查看未满职阶')}`;
  }
  function level(d){
    const enemy=Math.min(90,Math.max(1,d.level-6)),lv=Math.max(1,enemy-2);
    return `<section class="eg-panel"><h2>休息地点 · 调级试算<small>${d.done||X.runs.isPlus()?'在游戏调整完再更新手册':'通关后可降级 · 当前只试算'}</small></h2>
      <p>学习新职阶看「职阶学习度」，提高已学职阶看「职阶点」。打比自己低 6 级或更多的敌人，学习度为零。试算不会改变配装或录入的等级。</p>
      <div class="row tr-inputs"><label>目标敌人 Lv <input class="inp" type="number" id="tr-enemy" min="1" max="200" value="${enemy}"></label>
        <label>试调队伍 Lv <input class="inp" id="tr-lv" type="number" min="1" max="${d.level}" value="${lv}"></label>
        <input aria-label="试调等级" id="tr-slider" type="range" min="1" max="${d.level}" value="${lv}"></div>
      <div id="tr-trial">${trial(d,lv,enemy)}</div><div role="status" id="tr-note"></div></section>
      ${sources([cite('https://xenoblade3.cn/战斗系统/等级差修正','等级差修正表'),'表中未计精英、连锁攻击、料理、队伍构成等影响。'])}`;
  }
  function ranks(d,key,who){
    const pool=d.ranks.filter(r=>!who||r.w===who);
    const names={unlock:'未学会',ten:'未到 R10',ready:'当前可练',max:'未到 R20'};
    const picks=pool.filter(r=>needed(r,key)),order=(a,b)=>a.lv-b.lv||team.indexOf(a.w)-team.indexOf(b.w);
    const by=new Map(team.map(w=>[w,picks.filter(r=>r.w===w).sort(order)]));
    const locked=X.classes.filter(c=>c.affinity.length&&!d.s.team[c.name]&&(d.done||!['皇家召唤师','命巫女'].includes(c.name)));
    return `<section class="eg-panel"><div class="tr-title"><h2>六人职阶查漏<small>${d.classes.length} 个已解锁职阶 · 点职阶进入个人录入</small></h2>
      <select id="tr-who" aria-label="选择队员" class="inp">${['',...team].map(w=>`<option value="${w}" ${w===who?'selected':''}>${w||'全部成员'}</option>`).join('')}</select></div>
      <div class="tabs">${Object.entries(names).map(([k,n])=>`<button data-rank="${k}" class="${key===k?'on':''}" aria-pressed="${key===k}">${n} <small>${nIf(pool,r=>needed(r,k))}</small></button>`).join('')}</div>
      <p>每格代表一个人的一个职阶。当前可练只列尚未达到现有上限的格子，R10 已封顶的可先点「觉醒」。</p>
      ${picks.length?team.filter(w=>by.get(w).length).map(w=>`<div class="tr-person"><div>${X.avatar(w,34)}<b>${w}</b><small>缺 ${by.get(w).length} 格</small></div>
      <div class="tr-classes">${by.get(w).map(r=>`<div><a href="${linkRank(r.k,w)}">${X.ico.job(I.cls[r.k],19)}${esc(r.k)} <small>${r.lv?'R'+r.lv:'未学'}</small></a>
        ${r.lv===r.cap&&r.cap===10&&X.awake.byClass[r.k]?`<a class="tr-wake" href="${X.awake.link(r.k)}">觉醒</a>`:''}</div>`).join('')}</div></div>`).join(''):
      `<p>${d.classes.length?'筛选范围内没有缺口。':'先在职阶规划中记录已获得的职阶。'}</p>`}
      ${locked.length?`<h3>尚未记录解锁 <small>不计入上方六人统计</small></h3><div class="eg-inline">${locked.map(c=>`<a href="${c.hero?X.link.chara(c.hero.name):X.link.cls(c.name)}">${esc(c.name)}</a>`).join('')}</div>`:''}
      <div class="row tr-foot">${action('#/builds','职阶规划')}${action('#/awakening?st=todo&follow=1','英雄觉醒')}${action(link('level'),'调级试算')}</div></section>`;
  }
  const gemRows=g=>g.levels.find(l=>l.lv===10).mats.map(([n,qty])=>({k:X.itemByName(n)?.k,qty,key:g.name+'#10'}));
  const pending=(g,list)=>gemRows(g).filter(({k,qty,key})=>k&&(+list[k]?.src?.[key]||0)<qty);
  function batch(names){
    const before=store.get('list',{}),after=structuredClone(before),made=X.gemPlan.made(),items=new Set();
    let count=0;
    for(const g of X.gems){
      if(!names.includes(g.name)||+made[g.name]===10)continue;
      const rows=pending(g,after);
      if(rows.length)count++;
      for(const {k,key,qty} of rows){X.listSetUse(after,k,key,qty);items.add(k);}
    }
    if(!count||!store.set('list',after))return null;
    return {before,after,count,items:items.size};
  }
  function gems(d){
    const list=store.get('list',{}),groups=['防卫与仇恨','攻击与减益','治疗与增益','通用与连击'];
    return `<section class="eg-panel"><h2>宝石 X <small>按用途选目标，可直接制作最高级</small></h2>
      <p>点击名称对照 IX 和 X 的配方。选中后只补齐 X 级配方的素材需求，保留现有任务、手填和其他等级需求。新增需求的共用材料会恢复为待收集。宝珠石、以太和硬币请单独核对。</p>
      <div class="row tr-batch"><button class="btn sm gold" id="tr-add" disabled>加入需求清单</button>${action('#/list','查看清单')}${action('#/gems','制作记录')}<div role="status" id="tr-batch-note"></div></div>
      <div class="tr-groups">${groups.map((name,i)=>`<div><h3>${name}</h3>${X.gems.slice(i*5,i*5+5).map((g,j)=>{
        const n=g.name,lv=+d.made[n]||0,done=lv===10,full=!pending(g,list).length;
        return `<div class="tr-gem"><label><input type="checkbox" aria-label="计划制作${n} X" data-gem="${esc(n)}" ${done||full?'disabled':''}></label>
          <a title="${esc(X.classrec.gemfx[n])}" href="${gemHref(g)}">${X.ico.gem(i*5+j,22)}${esc(n)}</a>
          <small class="${done?'eg-ok':''}">${done?'✓ X':full?'已列清单':lv?'Lv '+lv:'未记录'}</small></div>`;
      }).join('')}</div>`).join('')}</div></section>`;
  }
  function legacy(d){
    const state=A.state(),opened=d.f.relics||{};
    return `<section class="eg-panel"><h2>七铁巨神的遗产<small>嘉登西亚 · 已开 ${nIf(relics,i=>opened[i.n])} / 7　·　持有 ${nIf(relics,i=>state.counts[i.n])} / 7 种</small></h2>
      <p>开箱和持有分开统计，勾选开箱不会改库存。点饰品名可查看效果和更新库存。</p>
      ${relics.map(i=>{
        const at=i.sources.findIndex(s=>s.kind==='legacy'),[, ,where,m]=i.sources[at].a;
        const gate=i.n==='朱比特耳环'?action(X.awake.link('战术士'),'泰恩觉醒路线'):i.n==='索尔耳环'?action(X.link.chara('七饭'),'七饭 · 场景免伤'):'';
        return `<div class="tr-relic"><label class="eg-check"><input type="checkbox" data-relic="${i.n}" aria-label="已开${i.n}宝箱" ${opened[i.n]?'checked':''}>已开</label>
          <div>${A.link(i.n)}<small>${esc(i.best.fx)}</small></div>
          <span>${esc(where)} ${gate}</span><small class="${state.counts[i.n]?'eg-ok':''}">持有 ${state.counts[i.n]||0}</small>
          ${action(X.link.map(m,'acc='+enc(i.n)+'&at='+at),'地图')}</div>`;
      }).join('')}</section>${sources([cite('https://xenoblade3.cn/七铁巨神的遗产','位置和进入条件')])}`;
  }
  const results=()=>store.get('challenge',{})?.results||{};
  const score=(g,i,r)=>grade(r[g.id+'-'+i]);
  function scores(d,filter){
    const r=results(),fr=!!store.get('fr:finished',false);
    const href=(g,i)=>'#/challenge?id='+g.id+'&diff='+i;
    const above=g=>!d.done&&!g.solo&&g.ch>d.ch;
    const columns=tiers.map((name,i)=>`<th>${name}<small>S ${nIf(stages,g=>score(g,i,r)==='S')} / ${stages.length}</small></th>`).join('');
    const rows=stages.filter(g=>filter==='all'||tiers.some((_,i)=>filter==='empty'?!score(g,i,r):score(g,i,r)!=='S'));
    return `<section class="eg-panel"><div class="tr-title"><h2>挑战成绩 <small>19 场计时 · 3 档大魔境 · 3 种难度</small></h2>
      <select class="inp" id="tr-filter" aria-label="成绩筛选">${[['all','全部关卡'],['missing','尚未全 S'],['empty','仍有空白']].map(([k,n])=>`<option value="${k}" ${filter===k?'selected':''}>${n}</option>`).join('')}</select></div>
      <p>点难度格直接进入该关，核对配装或录入最高评价。格内小字是 S 目标时间或层数。未到章节时隐藏关卡名，点击可预览内容。</p>
      <div class="row tr-gates">${action(route('boss'),'四神前置 · '+(d.done&&d.defeated===5?'已记录':'核对讨伐'))}
      ${action('?story=fr#/','扩展剧情 · '+(fr?'已通关':'核对通关'))}
      <small>最后一场计时挑战需要双篇通关。扩展剧情首页可选择是否显示联动英雄。</small></div>
      <div class="tr-wrap"><table class="tr-table tr-scores"><thead><tr><th>关卡 <small>${rows.length} / ${stages.length}</small></th>${columns}</tr></thead>
      <tbody>${rows.map(g=>{
        const hidden=above(g),gate=X.challenge.gate(d.s,g);
        const label=hidden?(g.ch===8?'通关后解锁':'第'+g.ch+'章起'):g.name;
        const note=hidden?'点击预览':gate||('Lv '+g.cap+' · '+(g.solo?g.waves+' 层':g.waves+' 波'));
        return `<tr><th><small>${g.solo?'大魔境 '+(g.id-19):'计时 '+String(g.id).padStart(2,'0')}</small>${esc(label)}<small>${esc(note)}</small></th>
          ${tiers.map((name,i)=>{
            const v=score(g,i,r);
            return `<td><a class="${v==='S'?'gold':v?'pass':''}" href="${href(g,i)}" aria-label="${esc(label)} ${name} ${v||'未记录'}">${v||'—'}<small>${g.solo?g.grades[0]+' 层':g.times[0][i]}</small></a></td>`;
          }).join('')}</tr>`;
      }).join('')}</tbody></table></div>
      ${rows.length?'':'<p>没有符合筛选的关卡。</p>'}</section>`;
  }
  function draw(d,preview,q){
    const part=['rank','gem','legacy','scores'].includes(q.part)?q.part:'level';
    const r=results(),all=nIf(d.ranks,a=>a.lv===20);
    const parts=[['level','调级试算','Lv '+d.level],['rank','六人职阶','R20　'+all+'/'+d.ranks.length],
      ['gem','满级宝石',nIf(X.gems,g=>d.made[g.name]===10)+' / '+X.gems.length],['legacy','七铁巨神',nIf(relics,i=>d.f.relics?.[i.n])+' / 7 已开'],
      ['scores','挑战成绩','S　'+stages.reduce((n,g)=>n+nIf(tiers,(_,i)=>score(g,i,r)==='S'),0)+' / '+stages.length*tiers.length]];
    return `<nav class="tr-nav" aria-label="切换养成目标">${parts.map(([k,n,t])=>`<a href="${link(k)}" ${part===k?'aria-current="page"':''}>${n}<small>${t}</small></a>`).join('')}</nav><div id="tr-view" data-part="${part}"></div>`;
  }
  function bind(host,d,q){
    const $=sel=>host.querySelector(sel),box=$('#tr-view'),part=box.dataset.part;
    let key=Object.hasOwn(rankTargets,q.rank)?q.rank:'ten',who=team.includes(q.who)?q.who:'',filter=['missing','empty'].includes(q.filter)?q.filter:'all';
    let undo,applied=false;
    const render=()=>{box.innerHTML=({level,rank:ranks,gem:gems,legacy,scores})[part](d,part==='scores'?filter:key,who);};
    function setRank(){
      history.replaceState(history.state,'',link('rank')+'&rank='+key+(who?'&who='+enc(who):''));render();
    }
    const chosen=()=>[...box.querySelectorAll('[data-gem]:checked')].map(el=>el.dataset.gem);
    function refresh(){
      const lv=limit($('#tr-lv').value,d.level),goal=limit($('#tr-enemy').value,200);
      $('#tr-slider').value=lv;
      $('#tr-trial').innerHTML=trial(d,lv,goal);
    }
    box.oninput=e=>{
      const b=e.target;
      if(b.id==='tr-slider')$('#tr-lv').value=b.value;
      if(['tr-slider','tr-lv','tr-enemy'].includes(b.id)&&b.value)refresh();
    };
    box.onchange=e=>{
      const b=e.target;
      if(b.id==='tr-who'){who=b.value;setRank();}
      else if(b.id==='tr-filter'){filter=b.value;history.replaceState(history.state,'',link('scores')+'&filter='+filter);render();}
      else if(b.id==='tr-lv'||b.id==='tr-enemy'){
        // Blur precedes click. Keep the button that received pointerdown.
        const empty=!b.value;b.value=limit(b.value,+b.max);if(empty)refresh();
      }
      else if(b.dataset.relic){
        const relics={...d.f.relics,[b.dataset.relic]:+b.checked};
        if(G.update({relics})){const pos=document.getElementById('main').scrollTop;X.render();document.getElementById('main').scrollTop=pos;}
        else b.checked=!b.checked;
      }else if(b.dataset.gem){
        const num=chosen().length,add=$('#tr-add');add.disabled=!num;add.textContent='加入需求清单'+(num?' · '+num+' 种':'');
      }
    };
    box.onclick=e=>{
      const b=e.target.closest('button');if(!b||b.disabled)return;
      if(b.dataset.gap!==undefined){$('#tr-lv').value=limit(+$('#tr-enemy').value-b.dataset.gap,d.level);refresh();}
      else if(b.id==='tr-use'&&!applied&&(d.done||X.runs.isPlus())){
        const value=limit($('#tr-lv').value,d.level);
        if(X.field.setLevel(value)){
          applied=true;
          X.render();
          document.querySelector('#tr-note').textContent='手册已更新为 Lv '+value+'。如需改回，可在练级地区页重新输入等级。';
        }
      }else if(b.dataset.rank){key=b.dataset.rank;setRank();}
      else if(b.id==='tr-add'){
        const delta=batch(chosen());if(!delta)return;
        undo=delta;render();
        $('#tr-batch-note').innerHTML=`已补齐 ${delta.count} 种配方，涉及 ${delta.items} 种素材。 <button class="btn sm" id="tr-undo">撤销本次加入</button>`;
      }else if(b.id==='tr-undo'&&undo){
        if(JSON.stringify(undo.after)!==JSON.stringify(store.get('list',{}))){
          $('#tr-batch-note').textContent='清单已另行修改，请到需求清单核对。';return;
        }
        if(store.set('list',undo.before)){undo=null;render();$('#tr-batch-note').textContent='已恢复加入前的需求清单。';}
      }
    };
    render();
  }
  X.training={compare,spot,advice,batch,link};
  G.register('train',draw,bind);
})();

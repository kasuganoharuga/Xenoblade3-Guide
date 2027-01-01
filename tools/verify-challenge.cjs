// All data is synthetic. Run against the web source or an unpacked guide.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../src/web'),'index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage({viewport:{width:1400,height:880}});
  p.setDefaultTimeout(5000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.stack));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180));});
  p.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED'))errors.push(r.url());});
  const go=async hash=>{
    await p.evaluate(h=>{location.hash='#/'+h;},hash);
    await p.waitForSelector('.pg-'+hash.split('?')[0]);
    assert.equal(await p.locator('#view .err').count(),0,hash);
  };
  const storage=()=>p.evaluate(()=>['plan','gemBook','lucky','soul','stage','grind'].map(k=>XB3.store.get(k,null)));
  const stage=id=>p.selectOption('#ch-stage',String(id));
  const using=()=>p.getAttribute('#ch-seven','aria-checked');
  await p.goto(url+'#/challenge');
  await p.waitForSelector('#ch-stage');
  assert.equal((await storage())[0],null);
  assert.equal(await using(),'false');
  assert(await p.isDisabled('#ch-seven'));
  assert.equal(await p.locator('.ch-person').count(),6);
  assert.equal(await p.locator('#ch-stage option').count(),19);
  assert(!(await p.innerText('#ch-stage')).includes('N与M'));
  assert(await p.evaluate(()=>['挑战之地','大仙人大魔境','愤怒诸兽'].every(k=>XB3.search(k).some(r=>r.h.startsWith('#/challenge')))));
  const report=await p.evaluate(()=>{
    const X=XB3,T=X.challengeStages,C=X.challenge,P=X.plan,issues=new Set();
    const check=(ok,reason)=>{if(!ok)issues.add(reason);};
    const s=P.load();
    const seed=rank=>{
      for(const c of X.classes){
        s.team[c.name]=s.wake[c.name]=1;
        s.rk[c.name]=Object.fromEntries(X.MAIN6.map((w,i)=>[w,rank(i,c)]));
      }
    };
    X.store.set('grind',{lv:79});
    X.store.set('stage','s6');
    X.store.set('soul',Object.fromEntries(X.soulhack.map(a=>[a.k,true])));
    // Inspect every equipped slot independently of the on-screen counters.
    const routeCheck=(g,r)=>{
      if(g.solo)return;
      const bad=g.type==='burst'?['浮空','猛击']:['眩晕','爆裂'];
      const illegal=a=>bad.includes(X.combo.reaction(a?.effect)?.step);
      for(const m of r.members){
        if(!m.k)continue;
        const arts=[...m.own,...m.master,m.talent];
        for(const a of arts)check(!illegal(a),'off-route #'+g.id+' '+m.w+' '+a?.name);
        for(const l of m.links){
          const actual=l.source==='天赋'?m.talent:(l.source==='大师'?m.master:m.own)[l.row];
          check(actual===l.art&&C.stepOf(actual)===l.step,'wrong slot '+m.k);
        }
        const actual=r.chain.filter(c=>!m.lucky&&arts.some(a=>C.stepOf(a)===c.step)).map(c=>c.step);
        check(JSON.stringify(m.steps)===JSON.stringify(actual),'stale actions '+m.k);
      }
      for(const c of r.heroes)for(const a of c.arts){
        if(X.combo.canUse(a,c.hero.name,true))check(!illegal(a),'hero '+c.hero.name+' '+a.name);
      }
    };
    let tested=0,persons=0;
    const assess=(g,o,full)=>{
      const before=JSON.stringify(s),r=C.solve(s,g,o),solo=g.solo,soul=g.type==='soul';
      routeCheck(g,r);
      tested++;
      const labels=' #'+g.id;
      check(JSON.stringify(s)===before,'state changed');
      check(r.members.length===(solo?1:6)&&new Set(r.members.map(m=>m.w)).size===r.members.length,'party size');
      check(r.main&&r.members.filter(m=>m.driver).length===1,'pilot'+labels);
      check(r.heroes.every(c=>s.team[c.name]&&!X.MAIN6.includes(c.hero.name)),'hero');
      if(soul)check(!r.hero&&!r.using&&r.members.every(m=>m.k==='灵魂骇客'&&m.spirit),'restricted');
      if(solo)check(r.heroes.length===6&&!r.chain.some(a=>a.users.length>1),'recruit');
      if(full&&!solo){
        check([1,2,3].every(z=>r.members.some(m=>m.role===z)),'balance'+labels);
        check(r.chain.every(a=>a.users.length),'incomplete chain'+labels+' lucky='+o.lucky);
      }
      check(r.using===(!soul&&o.lucky),'switch'+labels);
      if(r.using)check(r.main.w==='诺亚'&&r.main.role===2&&r.main.talent.name==='无限之剑'&&!r.main.steps.length&&r.main.charge===100,'sword');
      else check(!r.members.some(m=>m.lucky||m.talent?.name==='无限之剑'),'disabled');
      for(const m of r.members){
        persons++;
        const k=m.k,w=m.w,a=m.own.concat(m.master);
        check(!!s.team[k]&&m.rk>0&&m.rk===P.rank(s,k,w),'locked job '+w+k);
        check(m.own.length===3&&m.master.length<=r.slots&&m.skills.length<=r.slots&&new Set(a.map(o=>o.name)).size===a.length,'art count '+k);
        check(a.filter(z=>/侧面|背面|正面/.test(z.effect)).length<=(k==='全金属猎豹'?3:2),'position '+k);
        check(a.filter(z=>z.type==='领域设置'||/^领域 /.test(z.effect)).length<=(k==='星辉士'?2:1),'fields '+k);
        if(full)check(m.master.length===3&&m.skills.length===3,'empty '+k+' '+m.master.length+'/'+m.skills.length);
        if(soul){
          check(a.concat(m.skills).every(t=>t.soul&&X.soulhack.some(b=>b.n===t.name)),'soul mix');
        }else{
          for(const t of m.own)check(m.c.arts.some(z=>!z.talent&&!z.heroOnly&&z.name===t.name&&X.combo.canUse(z,w,false)),'base '+k+t.name);
          for(const t of m.master){
            const src=X.idx.cls[t.src];
            check(s.team[t.src]&&src.faction!==m.c.faction&&src.arts.some(z=>z.name===t.name&&!z.heroOnly&&!z.talent&&X.combo.canUse(z,w,false)&&z.mastery.includes('Lv.'))&&t.lv<=P.rank(s,t.src,w),'inherited '+k+t.name);
            if(m.role===1)check(t.name!=='暗影之眼','defender aggro');
          }
          for(const t of m.skills)check(t.cls!==k&&!!s.team[t.cls]&&P.rank(s,t.cls,w)>=t.lv&&!m.c.skills.some(z=>z.name===t.name),'skill '+k+t.name);
          const t=m.talent;
          check(t&&(m.lucky||t.src===m.k||s.team[t.src]&&t.lv===20&&P.rank(s,t.src,w)>=20),'talent '+k);
        }
        for(const step of r.chain)check(step.users.includes(w)===(!m.lucky&&[...a,m.talent].some(t=>C.stepOf(t)===step.step)),'false combo '+k+step.step);
        check(m.gems.length===r.slots&&m.gems.every(n=>X.gems.some(g=>g.name===n)),'gem '+k);
        check(m.acc.length===r.accSlots&&m.acc.every(t=>t.names.every(n=>X.idx.acc[n+'◆◆◆'])),'item '+k);
      }
    };
    seed(()=>20);
    for(const [i,g] of T.entries()){
      check(g.id===i+1&&g.idea&&g.start&&g.finish&&g.reward,'stage');
      if(!g.solo)check(g.times.length===3&&g.times.every(a=>a.length===3&&a.every(v=>/^\d+:\d\d$/.test(v))),'times');
      for(const diff of [0,1,2])for(const lucky of [false,true])assess(g,{diff,lucky},true);
    }
    check(T.length===22&&T[21].grades[0]===70&&T[21].waves===140,'mode data');
    // Deliberately sparse rosters force native arts and fallback talents.
    const narrow=(ranks,i=3,lucky=false)=>{
      const keys=Object.keys(ranks);
      const state={team:{},wake:{},rk:{}};
      for(const k of keys){
        state.team[k]=1;
        if(ranks[k]>10)state.wake[k]=1;
        state.rk[k]=Object.fromEntries(X.MAIN6.map(w=>[w,ranks[k]]));
      }
      const r=C.solve(state,T[i],{diff:2,lucky});
      routeCheck(T[i],r);
      return r;
    };
    const lone=narrow({孤独流浪者:10});
    check(!lone.hero&&lone.members.every(m=>m.own.some(a=>a.name==='九死一杀')&&m.own.length===3),'lone exile burst');
    check(narrow({雅乐士:10},0).members.every(m=>m.own.some(a=>a.name==='双月')),'remove opposite finisher');
    for(const k of ['破碎士','光剑士','闪光击剑士']){
      const blocked=narrow({[k]:10});
      check(!blocked.main&&blocked.members.length===6&&blocked.members.every(m=>m.blockedTalent),'incompatible native '+k);
      const r=narrow({[k]:10,医护铳兵:20});
      check(r.members.some(m=>m.k===k&&m.talent?.name==='治疗之环'&&m.talent.lv===20),'R20 replacement '+k);
      check(narrow({[k]:10,医护铳兵:19}).members.every(m=>m.k==='医护铳兵'),'no R19 replacement '+k);
    }
    check(narrow({攻骑士:10}).members.every(m=>m.talent.name==='权威之剑'&&!C.stepOf(m.talent)&&m.own.some(a=>a.name==='腾空强击')),'conditional bonus is not launch');
    for(const k of ['医护铳兵','武术家']){
      const r=narrow({[k]:10},0);
      check(r.members.every(m=>m.k===k&&m.own.length===3),'replace native daze '+k);
    }
    check(narrow({武术家:10},0,true).main.lucky,'daze in Lucky Seven opener');
    check(narrow({光剑士:10},3,true).main.lucky,'launch in Lucky Seven opener');
    check(!narrow({炼世士:10},0).main,'exclude burst talent');
    check(narrow({破碎士:10},0).members.every(m=>m.links.some(l=>l.source==='天赋'&&l.step==='浮空')),'native talent on matching route');
    const hacks=X.store.get('soul');
    X.store.set('soul',Object.fromEntries(X.soulhack.filter(a=>['电流之肤','精神波动','英麦曼机动','相扑重压'].includes(a.n)).map(a=>[a.k,true])));
    narrow({灵魂骇客:10},13);
    narrow({灵魂骇客:10},3);
    X.store.set('soul',hacks);
    seed((i,c)=>i===0&&c.name==='闪光击剑士'?20:[1,5,10,15,20,0][(i+X.classes.indexOf(c))%6]);
    for(const g of T)if(g.id!==14)assess(g,{diff:1,lucky:true},false);
    X.store.set('soul',{});
    seed(()=>10);
    s.rk['闪光击剑士'].诺亚=15;
    check(C.solve(s,T[1],{lucky:true}).main.charge===90,'R15');
    s.wake={};
    check(C.solve(s,T[1],{lucky:true}).main.charge<=80,'cap');
    const partial=C.solve(s,T[13]);
    check(partial.required.length&&partial.members.every(m=>!m.master.length&&!m.skills.length&&m.own.every(a=>a.init)),'unmarked');
    X.store.set('grind',{lv:18});
    check(C.solve(s,T[0]).members.every(m=>m.gems.length===1&&m.acc.length===1&&m.master.length<=1&&m.skills.length<=1),'low level');
    const one={...s,team:{剑斗士:1},rk:{剑斗士:{泰恩:10}}};
    check(!C.solve(one,T[1],{lucky:true}).using&&C.solve(one,T[1]).main.w==='泰恩','missing people');
    X.store.set('grind',{lv:79});
    seed(()=>12);
    s.rk['闪光击剑士'].诺亚=20;
    const signature=r=>r.members.map(m=>[m.w,m.k,m.driver].join('/')).join('|');
    const first=signature(C.solve(s,T[0]));
    s.pin={诺亚:1,兰兹:1};s.cur={诺亚:'战术士',兰兹:'闪光击剑士'};s.combo='off';
    check(signature(C.solve(s,T[0]))===first,'training preferences leaked');
    X.store.set('lucky',{job:'剑斗士'});
    X.store.set('gemBook',{made:{弱点分析:7}});
    X.store.set('plan',s);
    X.render();
    return {issues:[...issues],tested,persons};
  });
  assert.deepEqual(report.issues,[]);
  console.log('PASS',report.tested,'parties and',report.persons,'kits including combo, mastery, skills, roles and restrictions');
  // Advice must reference the final palette of that character, even for
  // inherited reactions, talent finishers and re-ordered fusion pairs.
  const checkTips=async()=>{
    const failures=await p.evaluate(()=>{
      const X=XB3,c=X.challenge,g=X.challengeStages[+document.querySelector('#ch-stage').value-1];
      const opt=X.store.get('challenge',{}),r=c.solve(X.plan.load(),g,opt),fail=[];
      for(const el of document.querySelectorAll('[data-detail]')){
        const m=r.members.find(z=>z.w===el.dataset.detail);
        const tip=el.querySelector('.ch-tip').textContent;
        const have=[...m.own,...m.master,m.talent].filter(Boolean).map(a=>a.name).concat(m.spirit);
        if(!tip||!have.some(n=>n&&tip.includes(n)))fail.push([m.w,'generic',tip]);
        for(const [,label] of tip.matchAll(/「([^」]+)」/g)){
          const parts=label.split(' × ');
          if(parts.some(n=>!have.includes(n)))fail.push([m.w,'missing',label]);
          if(parts.length===2&&!m.master.some((a,i)=>a.name===parts[0]&&m.own[i]?.name===parts[1]))fail.push([m.w,'wrong fusion',label]);
        }
        if(!g.solo){
          if(!m.lucky&&(r.burst?/浮空|猛击/:/眩晕|晕眩/).test(tip))fail.push([m.w,'wrong route',tip]);
          for(const link of m.links)if(!tip.includes(link.art.name))fail.push([m.w,'unmentioned',link.art.name,tip]);
        }
      }
      return fail;
    });
    assert.deepEqual(failures,[]);
  };
  const start=await storage();
  assert.equal(await using(),'false');
  assert.match(await p.innerText('#ch-kits'),/Lv 7/);
  await p.click('#ch-chain');
  await p.click('#ch-chain-info button');
  assert.equal(await p.getAttribute('[data-detail]','data-detail'),await p.getAttribute('#ch-chain-info button','data-who'));
  await p.click('#ch-all');
  assert.equal(await p.locator('[data-detail]').count(),6);
  await p.selectOption('#ch-result','A');
  await p.click('[data-diff="2"]');
  assert.equal(await p.inputValue('#ch-result'),'');
  assert.equal(await p.innerText('.ch-target:first-child strong'),'6:30');
  await p.selectOption('#ch-result','S');
  await p.click('[data-next="1"]');
  assert.equal(await p.inputValue('#ch-result'),'');
  await p.click('[data-next="-1"]');
  assert.equal(await p.inputValue('#ch-result'),'S');
  await p.click('[data-diff="1"]');
  assert.equal(await p.inputValue('#ch-result'),'A');
  await p.selectOption('#ch-result','');
  await stage(4);
  assert.match(await p.innerText('#ch-chain'),/眩晕.*爆裂/s);
  await p.click('#ch-seven');
  assert.equal(await using(),'true');
  assert.equal(await p.getAttribute('.ch-person.pilot','data-who'),'诺亚');
  assert.match(await p.innerText('.ch-box'),/无限之剑/);
  assert.match(await p.innerText('.ch-alert'),/重力呼啸和最终幸运七/);
  await p.click('#ch-all');await checkTips();
  await stage(14);
  assert(await p.isDisabled('#ch-seven'));
  assert.equal(await using(),'false');
  assert.equal(await p.locator('.ch-hero').count(),0);
  assert.match(await p.innerText('#view'),/灵魂骇入清单尚缺/);
  await stage(19);
  assert.equal(await using(),'true');
  assert.match(await p.innerText('#view'),/禁用连锁攻击/);
  await p.click('[data-mode="1"]');
  assert.equal(await p.locator('#ch-stage option').count(),3);
  assert.equal(await p.locator('.ch-person:visible').count(),0);
  await stage(22);
  await p.click('[data-diff="2"]');
  assert.match(await p.innerText('#ch-cost'),/24,000.*60,000.*3 趟/);
  await p.click('.ch-license summary');
  await p.fill('#ch-blue','12000');
  await p.locator('#ch-blue').blur();
  assert.match(await p.innerText('#ch-cost'),/48,000.*2 趟/);
  await p.selectOption('#ch-floor','120');
  assert.match(await p.innerText('#ch-cost'),/66,000.*1 趟/);
  await p.click('#ch-seven');
  assert.equal(await using(),'false');
  assert.match(await p.innerText('.ch-box'),/全金属猎豹/);
  await p.reload();
  await p.waitForSelector('#ch-stage');
  assert.equal(await using(),'false');
  assert.equal(await p.inputValue('#ch-stage'),'22');
  assert.match(await p.innerText('#ch-cost'),/120 层.*48,000/);
  await p.click('[data-mode="0"]');
  assert.equal(await p.inputValue('#ch-stage'),'19');
  await stage(1);
  assert.equal(await p.inputValue('#ch-result'),'S');
  await p.click('[data-diff="1"]');
  assert.equal(await p.inputValue('#ch-result'),'');
  console.log('PASS route filtering, hero skills, R20 substitutes, limited classes, Soul Hacker and Lucky Seven');
  console.log('PASS saved grades, modes, stages, Lucky Seven switch, rank, pilot and chain details');
  for(const i of Array.from({length:19},(_,i)=>i+1)){
    await stage(i);
    await p.click('#ch-all');
    assert.equal(await p.locator('.ch-box').count(),6);
    await checkTips();
    assert(!/undefined|NaN/.test(await p.innerText('#view')));
  }
  await p.click('#ch-chain');
  for(const width of [960,1024,1170,1280,1440,1800]){
    await p.setViewportSize({width,height:700});
    const failures=await p.evaluate(()=>{
      const v=document.querySelector('#view'),els=v.querySelectorAll('.ch-head,.ch-stage,.ch-tactic,.ch-party,.ch-person,.ch-desc,.ch-box,.ch-pair,.ch-skill,.ch-load,.ch-item,#ch-members');
      return [v,...els].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+3).map(e=>[e.className,String(e.innerText).slice(0,24),e.scrollWidth-e.clientWidth]);
    });
    assert.deepEqual(failures,[],'width '+width+' '+JSON.stringify(failures.slice(0,6)));
  }
  await p.click('.ch-desc a[href*="rank="]');
  await p.waitForSelector('.pg-builds .rank-focus');
  await p.click('.ptabs a[href="#/challenge"]');
  await p.waitForSelector('#ch-stage');
  await go('lucky');
  await go('challenge?id=4');
  assert.equal(await p.inputValue('#ch-stage'),'4');
  await stage(2);
  assert.equal(await p.evaluate(()=>XB3.parseHash().q.id),'2');
  assert.deepEqual(await storage(),start);
  await p.evaluate(()=>{const X=XB3,s=X.plan.load();s.team={};X.store.set('plan',s);X.render();});
  assert.match(await p.innerText('#view'),/暂无主控/);
  await p.click('[data-mode="1"]');
  assert.match(await p.innerText('#view'),/暂无可用职阶/);
  await p.goto(url+'?story=fr');
  assert.deepEqual(await p.evaluate(()=>[!!XB3.pages.challenge,!!document.querySelector('[data-match="challenge"]'),XB3.search('挑战之地').some(r=>r.h.startsWith('#/challenge'))]),[false,false,false]);
  assert.deepEqual(errors,[]);
  console.log('PASS 19 full rosters, six layouts, cross-links, empty states, progress preservation and expansion isolation');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

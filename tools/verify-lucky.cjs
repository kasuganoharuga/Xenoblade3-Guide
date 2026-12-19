// Isolated Edge context only. No reads from or writes to the desktop WebView.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const url = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '../src/web'), 'index.html')).href;

(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
  const p=await browser.newPage({viewport:{width:1300,height:840}});
  p.setDefaultTimeout(5000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.stack));
  p.on('console',c=>{if(c.type()==='error')errors.push(c.text().slice(0,220));});
  p.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED'))errors.push(r.url());});
  const go=async name=>{
   await p.evaluate(n=>{location.hash='#/'+n;},name);
   await p.waitForSelector('.pg-'+name.split('?')[0]);
   assert.equal(await p.locator('#view .err').count(),0,name);
  };
  const ledger=()=>p.evaluate(()=>XB3.store.get('plan',null));
  const job=k=>p.selectOption('#lk-job',k);
  const visible=async selector=>assert(await p.isVisible(selector),selector);
  await p.goto(url+'#/lucky');
  await p.waitForSelector('#lk-job');
  assert.equal(await ledger(),null);
  assert.equal(await p.locator('.lk-friend').count(),5);
  assert.equal(await p.locator('.lk-item a.gem').count(),1);
  assert.equal(await p.locator('.lk-item .acc').count(),1);
  assert.match(await p.innerText('.lk-opener'),/第六章前/);
  assert(await p.evaluate(()=>['幸运七','无限之剑','随时都能上','诺亚配装','拔刀'].every(k=>XB3.search(k).some(a=>a.h==='#/lucky'))));
  const data=await p.evaluate(()=>{
    const X=XB3, s=X.plan.load(), issues=[];
    for(const c of X.classes){
      s.team[c.name]=s.wake[c.name]=1;
      s.rk[c.name]=Object.fromEntries(X.MAIN6.map(w=>[w,20]));
    }
    X.store.set('grind',{lv:65});
    const jobs=X.lucky.model(s).jobs;
    for(const c of jobs) for(const boss of [false,true]){
      const snap=JSON.stringify(s),m=X.lucky.model(s,{job:c.name,boss}), t=m.kit;
      const check=(ok,issue)=>{if(!ok)issues.push([c.name,boss,issue]);};
      check(t.k===c.name && t.charge===100 && m.r.mem[0].k===t.k,'selected');
      check(t.picks.length===3 && new Set(t.picks).size===3,'base slot count');
      for(const n of t.picks)check(c.arts.some(a=>a.name===n&&!a.heroOnly&&!a.talent&&(!a.users||a.users.includes('诺亚'))),'base '+n);
      for(const n of t.learned){
        const src=X.idx.artSrc[n],a=X.idx.cls[src.cls].arts.find(a=>a.name===n&&a.mastery.includes('Lv.'));
        check(src.faction!==c.faction && a && !a.talent && !a.heroOnly && (!a.users||a.users.includes('诺亚')) && X.plan.rank(s,src.cls,'诺亚')>=src.lv,'master '+n);
      }
      for(const n of t.skills)check(X.idx.skillSrc[n].cls!==t.k && !c.skills.some(o=>o.name===n),'skill '+n);
      check(t.skills.includes('随时都能上')===!t.native,'native duplicates');
      check(t.acc.every(row=>row.slice(0,3).every(n=>X.idx.acc[n+'◆◆◆'])),'acc');
      check(t.gems.every(n=>X.gems.some(g=>g.name===n)),'gems');
      check(m.r.combo.members[0].length===0 && !m.r.mem.slice(1).some(z=>z.learn),'post-draw coverage');
      check(JSON.stringify(s)===snap,'mutation');
    }
    return [jobs.length,jobs.filter(c=>c.role===2).length,issues];
  });
  assert.deepEqual(data,[27,12,[]]);
  console.log('PASS 27 jobs / 12 attackers in both scenarios, native and inherited slots, accessories, gems and exclusions');
  const state=await p.evaluate(()=>{
    const X=XB3,s=X.plan.load(),F='闪光击剑士',check=(ok,m)=>{if(!ok)throw Error(m);};
    for(const c of X.classes){
      s.team[c.name]=1;
      s.rk[c.name]=Object.fromEntries(X.MAIN6.map(w=>[w,10]));
    }
    X.plan.awaken(s,F,true);
    X.plan.awaken(s,'医护铳兵',true);
    s.pin={诺亚:'剑斗士',弥央:'疾风士',hero:X.idx.cls['攻骑士'].hero.name};
    s.cur={诺亚:'破碎士',兰兹:'医护铳兵'};
    s.combo='burst';
    for(const [n,percent] of [[1,60],[4,60],[5,70],[9,70],[10,80],[14,80],[15,90],[19,90],[20,100]]){
      s.rk[F].诺亚=n;
      check(X.lucky.model(s,{job:F}).kit.charge===percent,'native '+n);
      const m=X.lucky.model(s,{job:'攻骑士'});
      check(m.kit.charge===(n<15?0:percent),'master '+n);
      check(m.kit.skills.includes('随时都能上')===(n>=15),'inherited '+n);
      check(m.r.mem[0].k==='攻骑士' && m.r.mem[1].k==='疾风士' && m.r.hero.n===s.pin.hero,'lock');
      check(m.r.combo.mode==='burst'&&!m.r.combo.members[0].length,'burst');
    }
    X.plan.awaken(s,F,false);
    check(X.lucky.model(s,{job:'攻骑士'}).kit.charge===0 && s.rk[F].诺亚===20,'lower cap');
    X.plan.awaken(s,F,true);
    s.rk[F].诺亚=10;
    s.rk['武术家'].诺亚=1;
    const m=X.lucky.model(s);
    check(m.stage.goal===20 && m.stage.people.length===5 && m.kit.k===F && m.goal===15,'five only');
    s.rk['武术家'].优妮=4;
    s.rk['武翔士'].圣奈=6;
    s.rk['光剑士'].兰兹=0;
    const a=X.lucky.model(s);
    check(a.stage.goal===10 && a.r.mem[2].goal===10 && a.r.mem[2].k==='武术家','primary');
    check(a.r.mem[3].goal===20 && a.r.mem[3].learn,'individual fallback');
    s.extra='untouched';
    X.store.set('plan',s);
    X.store.set('stage','s6');
    X.store.set('gemBook',{made:{'弱点分析':7}});
    X.store.set('awSt','todo'); X.store.set('qSt','todo'); X.store.set('soulFilter',{t:'a',st:'done'});
    X.render();
    return s;
  });
  assert.equal(await p.innerText('.lk-gauge strong'),'80%');
  assert.match(await p.innerText('.lk-opener'),/抹销一闪.*反逆之刃/);
  await visible('.lk-arts[open]');
  assert.match(await p.innerText('.lk-gear'),/已制成 Lv 7/);
  await job('攻骑士');
  assert.equal(await p.innerText('.lk-gauge strong'),'0%');
  await p.click('#lk-flash');
  assert.equal(await p.inputValue('#lk-job'),'闪光击剑士');
  await p.click('#lk-keep');
  await p.click('[data-scene="1"]');
  assert.match(await p.innerText('.lk-gear'),/纤维绷带/);
  assert.match(await p.innerText('.lk-tour'),/免疫即死/);
  await p.reload();await p.waitForSelector('#lk-reset');
  assert.equal(await p.getAttribute('[data-scene="1"]','aria-pressed'),'true');
  assert.deepEqual(await ledger(),state);
  await p.click('[data-goal="诺亚"]');
  assert.equal(await p.innerText('.lk-gauge strong'),'90%');
  assert.equal(await p.locator('.lk-arts[open]').count(),0);
  await job('剑斗士');
  assert.equal(await p.innerText('.lk-gauge strong'),'90%');
  assert.equal(await p.locator('[data-master]').first().getAttribute('data-master'),'随时都能上');
  await job('闪光击剑士');
  await p.click('#lk-undo');
  assert.deepEqual(await ledger(),state);
  await p.selectOption('[data-rk="诺亚"]','20');
  await job('攻骑士');
  assert.equal(await p.innerText('.lk-gauge strong'),'100%');
  assert.match(await p.innerText('.lk-opener'),/开场直接拔刀/);
  await p.click('#lk-undo');
  assert.deepEqual(await ledger(),state);
  await p.click('#lk-down');
  await p.click('[data-goal="优妮"]');
  const expected=structuredClone(state);
  expected.rk['武术家'].优妮=10;
  assert.deepEqual(await ledger(),expected);
  await p.click('#lk-undo');
  assert.deepEqual(await ledger(),state);
  await p.click('#lk-reset');
  await p.click('#lk-up');
  console.log('PASS rank milestones, cap toggling, five-only progression, individual fallback, pins, switching, persistence and undo');
  const bad=await p.evaluate(()=>{
    const X=XB3,issues=[];
    for(const lv of [20,45,65,90]) for(const delta of [-3,0,2]){
      X.store.set('grind',{lv});
      X.store.set('danger',delta);
      const hunt=X.luckyHunt(),ctx=X.field.context();
      if(!hunt)continue;
      if(!hunt.pts.length||hunt.pts.some(t=>ctx.reason(t.e)||t.e.lv[0]<lv-5||t.e.lv[1]>lv+delta||!ctx.clear([t.m,t.x,t.z])||!X.field.inBounds([t.m,t.x,t.z])))issues.push([lv,delta]);
    }
    X.store.set('grind',{lv:61,off:Object.fromEntries(X.maps.map(m=>[m.region,1]))});
    if(X.luckyHunt())issues.push('closed regions');
    X.store.set('grind',{lv:63});
    X.store.set('danger',0);
    X.render();
    return issues;
  });
  assert.deepEqual(bad,[]);
  for(const width of [960,1024,1170,1280,1440,1800]){
    await p.setViewportSize({width,height:650});
    await p.evaluate(()=>document.querySelectorAll('.pg-lucky details').forEach(d=>d.open=true));
    await p.click('#lk-down');
    const overflow=await p.evaluate(()=>{
      const v=document.querySelector('#view');
      const failures=[...v.querySelectorAll('.lk-card,.lk-hero,.lk-item,.lk-five,.lk-gear,.lk-row,.lk-rank,summary')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className||el.nodeName);
      if(v.scrollWidth>v.clientWidth+2)failures.push('view');
      const y=v.querySelector('.lk-section').getBoundingClientRect().top;
      if(y<document.querySelector('#top').getBoundingClientRect().bottom||y>innerHeight-50)failures.push('jump '+y);
      return failures;
    });
    assert.deepEqual(overflow,[],'layout '+width+' '+overflow.join(','));
    await p.click('#lk-up');
  }
  await p.click('.lk-item a.gem');
  await p.waitForSelector('.pg-gems');
  assert.equal(await p.evaluate(()=>XB3.parseHash().q.g),'弱点分析');
  await go('builds'); await p.click('.ptabs a[href="#/lucky"]');
  await p.waitForSelector('.pg-lucky');
  await p.click('.lk-gauge a');
  await p.waitForSelector('.pg-builds .rank-focus');
  assert.match(await p.innerText('.rank-focus'),/闪光击剑士/);
  await go('soul');
  await visible('.tabs .on[data-k="a"]'); await visible('.tabs .on[data-k="done"]');
  await go('soul?q=战技');
  assert.deepEqual(await p.evaluate(()=>XB3.store.get('soulFilter')),{t:'a',st:'done'});
  await go('quests'); await visible('.tabs .on[data-k="todo"]');
  await go('awakening'); await visible('#aw-tabs .on[data-st="todo"]');
  assert.deepEqual(await ledger(),state);
  await go('lucky');
  await p.evaluate(()=>{const X=XB3,s=X.plan.load();s.team={};X.store.set('plan',s);X.render();});
  assert.match(await p.innerText('#view'),/还没有记录/);
  await p.goto(url+'?story=fr');
  assert.deepEqual(await p.evaluate(()=>[!!XB3.pages.lucky,!!document.querySelector('[data-match="lucky"]'),XB3.search('幸运七').filter(r=>r.h==='#/lucky').length]),[false,false,0]);
  assert.deepEqual(errors,[]);
  console.log('PASS six widths, hunt safety, navigation, saved filters, empty state, main-story isolation and no page errors');
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});

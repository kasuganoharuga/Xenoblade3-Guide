// Run on a disposable Edge profile, optionally against the extracted release.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../src/web'),'index.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const context=await browser.newContext({viewport:{width:1350,height:880}});
    const p=await context.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.stack));
    p.on('console',c=>{if(c.type()==='error')errors.push(c.text().slice(0,240))});
    p.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED'))errors.push(r.url())});
    p.setDefaultTimeout(4500);
    const ready=()=>p.waitForSelector('#boot.off',{state:'attached'});
    const game=["剑斗士","疾风士","医护铳兵","战术士","重装卫士","破碎士","闪光击剑士","战地医护员","守卫指挥官","炼世士","雅姆匠人","全金属猎豹","战略士","幻弓士","孤独流浪者","攻骑士","失落尖兵","星辉士","灵魂骇客","武术家","雅乐士","武翔士","机械刺客","命巫女","皇家召唤师","诺彭勇者","宝石巧匠","光剑士"];
    const names=['诺亚','弥央','优妮','泰恩','兰兹','圣奈'];
    const saved=()=>p.evaluate(()=>XB3.plan.load());
    const chosen=()=>p.locator('.rg-people [aria-pressed=true]').getAttribute('data-person');
    const character=w=>p.click('[data-person="'+w+'"]');
    const record=(k,w)=>p.locator('#pl-rk [data-rk="'+k+'|'+w+'"]');
    const active=()=>p.evaluate(()=>document.activeElement.dataset.rk);
    const main=async()=>{await p.goto(url+'#/builds');await ready();};
    const step=k=>p.click('[data-step="'+k+'"]');
    const goal=k=>p.click('[data-goal="'+k+'"]');
    const pos=k=>p.locator('[data-job="'+k+'"]').evaluate(e=>e.getBoundingClientRect().top);
    const otherData=()=>p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>!['xb3:plan','xb3:planOrder','xb3:planPerson'].includes(k)).map(k=>[k,localStorage[k]])));
    await main();
    assert.equal(await chosen(),'诺亚');
    assert.equal(await p.evaluate(()=>localStorage.getItem('xb3:planPerson')),null);
    assert.equal(await p.locator('.rg-locked').count(),22);
    await p.evaluate(()=>{
      const X=XB3,s=X.plan.load();
      for(const [j,c] of X.classes.entries()){
        if(['命巫女','皇家召唤师'].includes(c.name))continue;
        s.team[c.name]=1;
        if(c.name!=='战术士')s.wake[c.name]=1;
        s.rk[c.name]=Object.fromEntries(X.MAIN6.map((w,i)=>[w,(j+i)%10]));
      }
      s.rk.剑斗士.诺亚=9; s.rk.疾风士.弥央=19; s.rk.医护铳兵.优妮=0;
      s.rk.战术士.泰恩=9; s.pin={诺亚:'剑斗士',hero:'格雷'}; s.cur={};
      X.store.set('plan',s); X.store.set('accessories',{counts:{鲜红头带:5}});
      X.store.set('soul',{a553:1}); X.store.set('navPins',['builds','soulkit']);
      X.render();
    });
    const before=await saved(), unrelated=await otherData();
    await p.click('#pl-quick');
    assert.deepEqual(await p.locator('.rg-card').evaluateAll(ns=>ns.map(n=>n.dataset.job)),game);
    assert.deepEqual(await p.locator('.rg-locked').evaluateAll(ns=>ns.map(n=>n.dataset.job)),['命巫女','皇家召唤师']);
    assert.equal(await p.locator('.rg-locked :is(select,[data-step],[data-goal],[data-wake])').count(),0);
    for(const width of [800,840,900,910,960,980,1060,1150,1250,1281,1395,1624,1920]){
      await p.setViewportSize({width,height:820});
      const dims=await p.evaluate(()=>{
        const grid=document.querySelector('.rg-grid'),rows=Array.from(grid.children,t=>t.offsetTop);
        const bad=[...document.querySelectorAll('.rg-name,.rg-toolbar,.rg-people button,.rg-card,.rg-values,.rg-grid,.rg-actions,.rg-links')]
          .filter(e=>e.scrollWidth-e.clientWidth>1||e.scrollHeight-e.clientHeight>1).map(n=>n.className);
        return [Array.from(new Set(rows),y=>rows.filter(s=>s===y).length),bad];
      });
      assert.deepEqual(dims,[[7,7,7,7],[]],'width '+width+' '+JSON.stringify(dims));
    }
    await p.setViewportSize({width:1450,height:830});
    for(const who of names){
      await character(who);
      assert.equal(await chosen(),who);
      assert.equal(await p.locator('#pl-rk select').count(),26);
      assert.equal(await p.locator('#pl-rk [data-rk$="|'+who+'"]').count(),26);
    }
    assert.deepEqual(await saved(),before);
    await character('诺亚');await p.click('#pl-quick');
    const y=await pos('剑斗士');
    await step('剑斗士');
    assert.equal((await saved()).rk.剑斗士.诺亚,10);
    assert.equal((await saved()).pin.诺亚,undefined);
    assert.deepEqual((await saved()).cur,{});
    assert.equal(await p.innerText('[data-goal=剑斗士]'),'到 20');
    assert.ok(Math.abs(await pos('剑斗士')-y)<2,'rank grid moved during update');
    await p.click('#rg-undo');assert.deepEqual(await saved(),before);
    for(let i=1;i<=5;i++)await step('剑斗士');
    assert.equal((await saved()).rk.剑斗士.诺亚,14);
    assert.ok(Math.abs(await pos('剑斗士')-y)<2,'grid moved on repeated clicks');
    await goal('剑斗士');assert.equal((await saved()).rk.剑斗士.诺亚,20);
    assert.equal(await p.locator('[data-job=剑斗士] .rg-actions button').count(),0);
    await record('剑斗士','诺亚').selectOption('13');
    assert.equal((await saved()).rk.剑斗士.诺亚,13);
    await record('剑斗士','诺亚').selectOption('0');
    assert.equal((await saved()).rk.剑斗士.诺亚,0);
    await p.click('#rg-undo');assert.equal((await saved()).rk.剑斗士.诺亚,13);
    await character('弥央');await step('疾风士');
    assert.equal((await saved()).rk.疾风士.弥央,20);
    assert.equal(await record('疾风士','弥央').inputValue(),'20');
    await character('优妮');await step('医护铳兵');assert.equal((await saved()).rk.医护铳兵.优妮,1);
    await goal('医护铳兵');assert.equal((await saved()).rk.医护铳兵.优妮,10);
    await goal('医护铳兵');assert.equal((await saved()).rk.医护铳兵.优妮,20);
    await character('泰恩');await step('战术士');
    assert.equal((await saved()).rk.战术士.泰恩,10);
    assert.equal(await p.locator('[data-job=战术士] .rg-actions button').count(),0);
    await p.click('[data-wake=战术士]');await step('战术士');
    assert.equal((await saved()).rk.战术士.泰恩,11);
    await p.click('[data-wake=战术士]');
    assert.equal((await saved()).rk.战术士.泰恩,11);
    assert.equal(await record('战术士','泰恩').inputValue(),'10');
    assert.equal(await p.locator('#rg-undo').count(),0);
    const changed=await saved();
    const totals=await p.locator('.rg-people .num').allTextContents();
    await p.click('[data-pl-view=all]');
    assert.equal(await p.locator('#pl-rk :is([data-wake],select,input,[data-step],[data-goal],[data-max])').count(),0);
    assert.equal(await p.locator('.rg-table tbody tr').count(),26);
    assert.equal(await p.locator('.rg-table [data-inspect]').count(),26*6);
    assert.deepEqual(await p.locator('.rg-table thead .num').allTextContents(),totals);
    const diff=await p.evaluate(()=>{
      const {load,rank}=XB3.plan,s=load();
      return [...document.querySelectorAll('[data-inspect]')].filter(el=>{
        const [k,w]=el.dataset.inspect.split('|');
        return el.querySelector('b').textContent!==String(rank(s,k,w)||'—');
      }).length;
    });
    assert.equal(diff,0);
    for(const width of [800,960,1024,1200,1624]){
      await p.setViewportSize({width,height:820});
      assert.ok(await p.evaluate(()=>document.querySelector('.rg-table').clientWidth<=document.querySelector('#pl-rk').clientWidth+1),'table width '+width);
    }
    await p.click('[data-order-area=ranks] [data-pl-order=role]');
    await p.click('[data-order-area=ranks] [data-pl-order=game]');
    await p.click('[data-inspect="光剑士|圣奈"]');
    assert.equal(await chosen(),'圣奈');assert.equal(await active(),'光剑士|圣奈');
    assert.equal(await p.locator('.rank-focus').getAttribute('data-job'),'光剑士');
    assert.deepEqual(await saved(),changed);
    await p.reload();await ready();assert.equal(await chosen(),'圣奈');
    await p.click('#pl-overview');
    await p.evaluate(()=>document.querySelector('#main').scrollTop+=570);
    const box=await p.locator('[data-pl-view=edit]').boundingBox();
    assert.ok(box.y<150);await p.mouse.click(box.x+5,box.y+6);
    assert.ok(await pos('剑斗士')>100);
    assert.deepEqual(await saved(),changed);
    await p.goto(url+'#/builds?rank='+encodeURIComponent('灵魂骇客')+'&who='+encodeURIComponent('兰兹'));
    await p.waitForSelector('.rg-card.rank-focus');
    assert.equal(await chosen(),'兰兹');assert.equal(await active(),'灵魂骇客|兰兹');
    await character('弥央');
    assert.ok(p.url().endsWith('#/builds'));
    await p.reload();await ready();assert.equal(await chosen(),'弥央');
    assert.deepEqual(await saved(),changed);
    assert.deepEqual(await otherData(),unrelated);
    await p.evaluate(()=>{XB3.store.set('plan',{team:{},rk:{}});XB3.render()});
    assert.equal(await p.locator('.rg-locked').count(),28);
    await p.click('#pl-overview');
    assert.equal(await p.locator('.rg-table .empty').count(),1);
    console.log('7 by 4, 13 widths, 6 characters, unlock slots, +1, caps, shortcuts, undo, pins, 156 read-only cells, drill-down, deep links, storage');
    assert.deepEqual(errors,[]);
    console.log('PASS');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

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
    const addons=['诺彭勇者','宝石巧匠','光剑士'];
    const main=()=>p.goto(url+'#/builds').then(ready);
    const order=(area,key)=>p.locator('[data-order-area="'+area+'"] [data-pl-order="'+key+'"]');
    const toggle=(key,area='ranks')=>order(area,key).click();
    const team=()=>p.locator('#pl-team [data-team]').evaluateAll(nodes=>nodes.map(t=>t.dataset.team));
    const ranks=()=>p.locator('#pl-rk [data-wake]').evaluateAll(nodes=>nodes.map(t=>t.dataset.wake));
    const swap=w=>p.locator('select[data-swap="'+w+'"] option').evaluateAll(nodes=>nodes.map(t=>t.value).filter(Boolean));
    const snapshot=()=>p.evaluate(()=>{
      const {stage,main,fill}=XB3.planSolve();
      const party=r=>[r.hero?.n,...r.mem.map(m=>[m.w,m.k,m.rk,m.goal]),r.combo?.steps];
      return [Object.fromEntries(Object.keys(localStorage).filter(k=>k!=='xb3:planOrder').sort().map(k=>[k,localStorage[k]])),
        stage,party(main),party(fill),Array.from(document.querySelectorAll('#pl-res [data-swap]'),n=>[n.dataset.swap,n.querySelector('option:disabled')?.value])];
    });
    const read=()=>p.evaluate(()=>XB3.plan.load());
    const checked=async key=>{
      for(const area of ['team','ranks']){
        assert.equal(await order(area,key).getAttribute('aria-pressed'),'true');
      }
      assert.equal(await p.locator('[data-pl-order][aria-pressed=true]').count(),2);
    };
    await main();
    assert.equal(await p.evaluate(()=>localStorage.getItem('xb3:planOrder')),null);
    await checked('game');
    await toggle('role','team');
    await checked('role');
    const role=await p.evaluate(()=>[2,1,3].flatMap(id=>XB3.classrec.order.map(o=>o.cls).filter(k=>XB3.idx.cls[k]?.role===id)));
    assert.deepEqual(await team(),role);
    await p.evaluate(()=>{
      const X=XB3,s=X.plan.load();
      for(const c of X.classes){
        s.team[c.name]=1;
        s.wake[c.name]=1;
        s.rk[c.name]=Object.fromEntries(X.MAIN6.map((w,i)=>[w,c.name==='机械刺客'&&i===1?1:10]));
      }
      s.pin={诺亚:'剑斗士',hero:'格雷'};
      s.cur={诺亚:'剑斗士',弥央:'机械刺客',hero:'格雷'};
      X.store.set('plan',s);X.store.set('accessories',{counts:{陶瓷腰带:2}});
      X.store.set('soul',{a553:1}); X.store.set('navPins',['builds','soulkit']);
      X.render();
    });
    const before=await snapshot();
    assert.deepEqual(await ranks(),role);
    assert.deepEqual(await swap('诺亚'),role);
    await toggle('game','team');
    await checked('game');
    assert.deepEqual(await team(),game);
    assert.deepEqual(await ranks(),game);
    for (const who of ['诺亚','弥央','优妮','泰恩','兰兹','圣奈']) assert.deepEqual(await swap(who),game);
    const expectedHeroes=await p.evaluate(names=>names.map(n=>XB3.idx.cls[n].hero?.name).filter(Boolean),game);
    assert.deepEqual(await swap('hero'),expectedHeroes);
    assert.deepEqual((await team()).slice(-3),addons);
    assert.deepEqual(await snapshot(),before);
    for(const width of [800,840,900,910,960,1001,1150,1250,1281,1395,1620,1920]){
      await p.setViewportSize({width,height:820});
      const outcome=await p.evaluate(()=>{
        const table=document.querySelector('#pl-rk'),slots=[...document.querySelectorAll('.pl-game-grid [data-team]')];
        const wrap=slots.map(b=>b.offsetTop);
        const overflow=Array.from(document.querySelectorAll('.pl-order,.pl-game-grid,.pl-chip,.pl-order-col,.pl-order-head'))
          .filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className);
        return [table.clientWidth<=table.parentNode.clientWidth+1,overflow,Array.from(new Set(wrap),y=>wrap.filter(yy=>yy===y).length)];
      });
      assert.deepEqual(outcome,[true,[],[7,7,7,7]],width+' '+JSON.stringify(outcome));
    }
    await p.setViewportSize({width:1360,height:780});
    await p.evaluate(()=>document.querySelector('#main').scrollTop+=document.querySelector('#pl-rk').getBoundingClientRect().top+350);
    const tablePos=()=>p.locator('#pl-rk').evaluate(t=>t.getBoundingClientRect().top);
    // A Playwright locator click scrolls a sticky element to its original
    // non-sticky position first. Use the visible control as a user would.
    const clickSticky=async key=>{
      const box=await order('ranks',key).boundingBox();
      assert.ok(box.y>=0&&box.y<150);
      await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
    };
    const y=await tablePos();
    await clickSticky('role');
    assert(Math.abs(y-await tablePos())<=2,'sticky header moved');
    await checked('role');
    assert.deepEqual(await team(),role);
    assert.deepEqual(await ranks(),role);
    assert.deepEqual(await snapshot(),before);
    await clickSticky('game');
    assert(Math.abs(y-await tablePos())<=2,'sticky header moved on return');
    await p.reload();await ready();await checked('game');
    assert.deepEqual(await snapshot(),before);
    assert.deepEqual(await ranks(),game);
    await p.click('#boost-find');
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.rk),'机械刺客|弥央');
    const prior=await read();
    await p.click('#boost-done');
    assert.equal((await read()).rk.机械刺客.弥央,10);
    await toggle('role');await toggle('game','team');
    await p.click('#boost-undo');assert.deepEqual(await read(),prior);
    for(const name of ['命巫女','皇家召唤师'])await p.click('[data-team="'+name+'"]');
    assert.deepEqual((await ranks()).slice(-3),addons);
    assert.deepEqual(await p.locator('.rg-card').evaluateAll(nodes=>nodes.map(n=>n.dataset.job)),game);
    await p.click('[data-pl-view=all]');
    assert.deepEqual(await p.locator('#pl-rk .pl-slot').allTextContents(),game.map((n,i)=>String(i+1).padStart(2,'0')).filter(n=>n!=='24'&&n!=='25'));
    await p.click('[data-inspect="诺彭勇者|泰恩"]');
    await p.selectOption('#pl-rk [data-rk="诺彭勇者|泰恩"]','17');
    await toggle('role');
    assert.equal(await p.locator('#pl-rk [data-rk="诺彭勇者|泰恩"]').inputValue(),'17');
    await toggle('game');
    await p.click('[data-wake="武翔士"]');
    await checked('game');
    assert.equal(await p.locator('[data-wake="闪光击剑士"]').textContent(),'10');
    await p.click('#nav a[data-match=soulkit]');await p.waitForSelector('.pg-soulkit');
    await p.click('#nav a[data-match=builds]');await p.waitForSelector('#pl-rk');
    await checked('game');assert.equal(await p.locator('#pl-rk [data-rk="诺彭勇者|泰恩"]').inputValue(),'17');
    const other=await context.newPage();
    await other.goto(url+'#/builds');
    await other.click('#pl-team [data-pl-order=role]');
    await p.waitForSelector('#pl-team [data-pl-order=role][aria-pressed=true]');await checked('role');
    await other.close();
    await p.evaluate(()=>{XB3.store.set('showBonus',true);XB3.store.set('planOrder','game')});
    await p.reload();await ready();
    assert.equal((await team()).length,30);
    assert.equal(await p.locator('.pl-game-grid [data-team]').count(),28);
    assert.equal((await ranks()).length,26);
    assert.deepEqual((await ranks()).slice(-3),addons);
    await p.evaluate(()=>{XB3.store.set('planOrder','unsupported');XB3.store.set('plan',{team:{},rk:{}})});
    await p.reload();await ready();await checked('role');
    await toggle('game');assert.deepEqual(await ranks(),[]);
    await p.goto(url+'?story=fr#/');await ready();assert.equal(await p.locator('[data-pl-order]').count(),0);
    assert.equal(await p.evaluate(()=>XB3.store.get('planOrder')),'game');
    console.log('28 positions, two linked controls, six class pickers and hero, boost and undo, sparse roster, persistence, 12 widths, campaign isolation');
    assert.deepEqual(errors,[]);
    console.log('PASS');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

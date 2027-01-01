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
    const initial='home awakening builds lucky challenge grind soul gems'.split(' ');
    const canonical={"概览":"home endgame awakening","战斗":"builds lucky challenge classes soulkit arts buffs","角色":"chara","收集":"items accessories collect list","世界":"quests tor field map grind enemies unique soul","制作":"gems cooking masterwork"};
    const pin=k=>p.locator('[data-pin="'+k+'"]');
    const toggle=k=>pin(k).click();
    const list=()=>p.evaluate(()=>Array.from(document.querySelectorAll('#nav [aria-pressed=true]'),b=>b.dataset.pin));
    const groups=()=>p.evaluate(()=>{
      const out={};let grp;
      for(const el of document.querySelector('#nav').children){
        if(el.matches('.grp'))out[grp=el.textContent]=[];
        else out[grp].push(el.querySelector('[data-pin]').dataset.pin);
      }
      return Object.fromEntries(Object.entries(out).map(([k,v])=>[k,v.join(' ')]));
    });
    await p.goto(url+'#/soulkit');await ready();
    assert.deepEqual(await list(),initial);
    assert.deepEqual(await p.evaluate(()=>XB3.store.get('navPins',null)),null);
    assert.equal(await p.locator('#nav a').count(),Object.values(canonical).join(' ').split(' ').length);
    const before=p.url(),badges=()=>p.locator('#wakeCount,#ac-badge,#tor-count').allTextContents();
    const old=await badges();
    await p.evaluate(()=>{document.querySelector('#main').scrollTop=137});
    await toggle('soulkit');assert.deepEqual(await list(),[...initial,'soulkit']);
    assert.equal(await p.locator('#nav .on').getAttribute('data-match'),'soulkit');
    assert.equal(p.url(),before);
    assert.equal(await p.evaluate(()=>document.querySelector('#main').scrollTop),137);
    assert.equal(await pin('soulkit').getAttribute('aria-label'),'取消置顶灵魂骇客配装');
    await toggle('soul');await toggle('gems');
    assert.equal((await groups()).世界,'quests tor field map enemies unique soul');
    assert.equal((await groups()).制作,'gems cooking masterwork');
    await toggle('chara');assert(!('角色' in await groups()));
    await toggle('chara');await toggle('tor');await toggle('accessories');
    const saved=await list();await p.reload();await ready();assert.deepEqual(await list(),saved);
    assert.deepEqual((await badges()).sort(),old.sort());
    for(const k of saved.reverse())await toggle(k);
    assert.deepEqual(await list(),[]);assert.equal(await p.locator('.nav-pinned').count(),0);
    await p.reload();await ready();assert.deepEqual(await groups(),canonical);
    await p.locator('.sh-stats a').click();
    await p.waitForSelector('.pg-class');
    await pin('classes').press('Space');
    assert.equal(await p.locator('#nav .on').getAttribute('data-match'),'classes,class');
    assert.deepEqual(await list(),['classes']);
    await p.evaluate(()=>XB3.store.set('navPins',['map','phantom','items','items',null,'__proto__']));
    await p.reload();await ready();
    assert.deepEqual(await list(),['map','items']);
    for(const width of [840,960,1101,1150,1280,1600]){
      await p.setViewportSize({width,height:790});
      const extra=await p.evaluate(()=>{
        document.querySelector('#wakeCount').textContent='27 / 27';
        document.querySelector('#ac-badge').textContent='399 / 399';
        document.querySelector('#tor-count').textContent='10 / 10';
        return Array.from(document.querySelectorAll('#side,#nav,.nav-line,#nav a'))
          .filter(a=>a.scrollWidth>a.clientWidth+1).map(a=>a.id||a.textContent.slice(0,12));
      });
      assert.deepEqual(extra,[],String(width)+' sidebar overflow '+extra);
    }
    // Same campaign in a second window. Simulate an external change with storage.
    const other=await p.context().newPage();
    await other.goto(url);await other.evaluate(()=>XB3.store.set('navPins',['arts']));
    await p.waitForSelector('[data-pin=arts][aria-pressed=true]');assert.deepEqual(await list(),['arts']);
    await other.close();
    await p.goto(url+'?story=fr#/');await ready();
    assert.deepEqual(await list(),[]);assert.equal(await pin('soulkit').count(),0);
    assert.equal(await pin('arts').getAttribute('aria-label'),'置顶战技');
    await toggle('map');await p.reload();await ready();assert.deepEqual(await list(),['map']);
    await p.goto(url);await ready();assert.deepEqual(await list(),['arts']);
    assert.deepEqual(await p.evaluate(()=>XB3.store.get('fr:navPins',[])),['map']);
    console.log('Pins, original categories, badges, empty list, 6 widths, second window and DLC');
    assert.deepEqual(errors,[]);
    console.log('PASS');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

// node tools/verify-gems.cjs [directory containing index.html]
// All edits to progress in these tests run inside an isolated Edge profile.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const url = require('node:url').pathToFileURL(path.resolve(process.argv[2] || 'src/web','index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
  const p=await browser.newPage({viewport:{width:1380,height:860}});
  p.setDefaultTimeout(4500);
  const failures=[];
  p.on('pageerror',e=>failures.push(e.stack));
  p.on('console',c=>{if(c.type()==='error')failures.push(c.text().slice(0,200))});
  p.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED')) failures.push(r.url())});
  const list=()=>p.evaluate(()=>XB3.store.get('list',{}));
  const owned=()=>p.evaluate(()=>XB3.gemPlan.made());
  const go=async route=>{
    await p.goto(url+'#/'+route);
    await p.waitForFunction(r=>document.querySelector('#view')?.classList.contains('pg-'+r),route.split('?')[0]);
    assert.equal(await p.locator('#view .err').count(),0);
  };
  const add=(g,lv,action='[data-batch]')=>p.click('[data-recipe="'+g+'#'+lv+'"] '+action);
  const finish=(g,lv)=>p.click('[data-gfinish="'+g+'#'+lv+'"]');
  const undo=g=>p.click('[data-gundo="'+g+'"]');
  const low='收藏道具/宝珠石◆',med='收藏道具/高纯度宝珠石◆◆',high='收藏道具/超高纯度宝珠石◆◆◆';
  const shared='收藏道具/蜘蛛的细丝◆', dlc='崭新的未来/收藏道具/修枝木◆';
  await p.goto(url);
  const original={
    [low]:{q:3,done:1,src:{'绝对反击#2':1,'顺风而行#3':1}},
    [med]:{q:1,done:0,src:{'斩铁#5':1}},
    [high]:{q:3,done:0,src:{'斩铁#9':1,'q:保留':2}},
    [shared]:{q:12,done:1,src:{'顺风而行#3':1,'绝对反击#3':1,'q:任务':2,'tor:5':3}},
    [dlc]:{q:7,done:1}
  };
  await p.evaluate(v=>{XB3.store.set('list',v);XB3.store.set('tor',{done:4,rounds:{}});},original);
  await p.reload();
  const cleaned=await list();
  assert.deepEqual(cleaned[low],{q:1,done:1});
  assert.ok(!cleaned[med]);
  assert.deepEqual(cleaned[high],{q:2,done:0,src:{'q:保留':2}});
  assert.deepEqual(cleaned[dlc],original[dlc]);
  assert.equal(await p.evaluate(()=>XB3.store.get('gemStoneBackup')['收藏道具/宝珠石◆'].q),3);
  await p.reload();
  assert.deepEqual(await list(),cleaned);
  await go('gems?g=顺风而行&lv=3');
  assert.equal(await p.inputValue('[data-side="0"]'),'3');
  assert.equal(await p.inputValue('[data-side="1"]'),'4');
  assert.equal(await p.locator('.gem-recipe').count(),2);
  await add('顺风而行',3);
  await add('顺风而行',4,'[data-mat="0"]');
  const snap=await list();
  assert.equal(snap[shared].q,12);
  assert.equal(Object.keys(snap).length,Object.keys(cleaned).length+4);
  await finish('顺风而行',3);
  const after=await list();
  assert.deepEqual(after[shared],{q:11,done:1,src:{'绝对反击#3':1,'q:任务':2,'tor:5':3}});
  assert.equal(Object.keys(after).length,Object.keys(cleaned).length+1);
  assert.equal(await p.locator('[data-recipe="顺风而行#3"] [data-mat]').count(),0);
  await p.reload();
  assert.equal((await owned())['顺风而行'],3);
  await undo('顺风而行');
  assert.deepEqual(await list(),snap);
  await finish('顺风而行',4);
  assert.equal(Object.keys(await list()).length,Object.keys(cleaned).length);
  await p.evaluate(k=>{const l=XB3.store.get('list');XB3.listSetUse(l,k,'q:追加',9);XB3.store.set('list',l)},shared);
  await undo('顺风而行');
  assert.equal((await list())[shared].q,21);
  assert.equal((await list())[shared].src['q:追加'],9);
  await go('list');
  await p.check('[data-k="'+shared+'"]');
  assert.equal((await owned())['顺风而行'],0);
  await finish('顺风而行',3);
  assert.equal((await list())[shared].q,20);
  assert.equal(await p.locator('[data-gfinish="顺风而行#4"]').count(),1);
  await p.selectOption('[data-jump="顺风而行"]','6');
  assert.equal((await owned())['顺风而行'],6);
  assert.equal(await p.locator('[data-gfinish="顺风而行#4"]').count(),0);
  await undo('顺风而行');
  assert.equal((await owned())['顺风而行'],3);
  assert.deepEqual((await list())[dlc],original[dlc]);
  console.log('PASS legacy stone conversion, shared quantities, individual/whole recipe, list completion, skip, undo');
  await p.evaluate(()=>{XB3.store.set('list',{});XB3.store.set('gemBook',{});});
  await go('gems?g=斩铁&lv=5');
  await p.selectOption('[data-side="1"]','8');
  await p.click('[data-recipe="斩铁#5"] .gr-item');
  await p.waitForSelector('#gem-item-add');
  await p.click('#gem-item-add');
  assert.equal(Object.values(await list())[0].src['斩铁#5'],2);
  await p.goBack();
  await p.waitForSelector('#gem-index');
  assert.equal(await p.inputValue('[data-side="1"]'),'8');
  await add('斩铁',8);
  await p.click('[data-n="6"]');
  await finish('斩铁',6);
  const skipped=await list();
  assert.equal(Object.keys(skipped).length,5);
  assert.ok(Object.values(skipped).every(e=>e.src['斩铁#8']));
  await p.selectOption('#gem-owned','10');
  assert.deepEqual(await list(),{});
  await undo('斩铁');
  assert.deepEqual(await list(),skipped);
  await p.click('[data-gem="0"]');
  await p.click('[data-scope="pending"]');
  assert.equal(await p.innerText('.gem-focus h2'),'斩铁');
  assert.equal(await p.locator('[data-gem]').count(),1);
  await go('gems?mode=total&g=斩铁');
  await p.waitForSelector('#addAll');
  await p.click('#addAll');
  const totals=await list();
  assert.ok(Object.keys(totals).every(k=>!k.includes('宝珠石')));
  assert.deepEqual([...new Set(Object.values(totals).flatMap(e=>Object.keys(e.src)))].sort(),['斩铁#10','斩铁#7','斩铁#8','斩铁#9']);
  assert.equal(Object.keys(totals).length,20);
  await p.click('#rmAll');
  assert.deepEqual(await list(),{});
  console.log('PASS pair memory, detail add, higher recipe retained, tier 10, in-progress filter, legacy totals');
  await p.evaluate(()=>{XB3.store.set('gemBook',{});XB3.store.set('list',{});});
  await go('gems?g=双击&lv=9');
  await p.waitForSelector('#gem-owned');
  const all = await p.evaluate(()=>{
   const X=XB3, errors=[];
   let checked=0, n=0;
   const keys=new Set();
   for (const g of X.gems) for(const l of g.levels) {
     const id=g.name+'#'+l.lv;
     history.replaceState(history.state,'','#/gems?g='+encodeURIComponent(g.name)+'&lv='+l.lv);
     X.render();
     const card=document.querySelector('[data-recipe="'+id+'"]');
     if (!card || card.querySelectorAll('[data-mat]').length!==l.mats.length) {errors.push('card '+id);continue;}
     card.querySelector('[data-batch]').click();
     const list=X.store.get('list',{});
     if(Object.keys(list).length!==l.mats.length)errors.push('length '+id);
     for(const [name,qty] of l.mats) {
       const k=X.itemByName(name)?.k;
       if(!k || list[k]?.src?.[id]!==qty || list[k]?.q!==qty)errors.push('bad item '+name);
       keys.add(k);
       n++;
     }
     document.querySelector('[data-gfinish="'+id+'"]').click();
     if(Object.keys(X.store.get('list',{})).length || X.gemPlan.made()[g.name]!==l.lv)errors.push('finish '+id);
     checked++;
   }
   return [checked,n,keys.size,errors.slice(0,3),X.tor.completed(),X.search('斩铁').some(r=>r.t==='宝石')];
  });
  assert.deepEqual(all,[200,800,649,[],4,true]);
  await p.setViewportSize({width:945,height:590});
  await p.selectOption('#gem-owned','0');
  await p.click('[data-n="9"]');
  assert.equal(await p.evaluate(()=>['#main','.gem-cards','.gr-actions','.gr-row'].every(s=>[...document.querySelectorAll(s)].every(el=>el.scrollWidth<=el.clientWidth+1))),true);
  await p.goto(url+'?story=fr#/list');
  assert.equal(await p.evaluate(()=>!!XB3.gemPlan || !!XB3.pages.gems || XB3.search('斩铁').some(r=>r.t==='宝石')),false);
  assert.equal(await p.locator('.gem-queue').count(),0);
  assert.deepEqual(failures,[]);
  console.log('PASS 200 recipes, 800 amounts, 649 distinct items, small window, main-story isolation, no page errors');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

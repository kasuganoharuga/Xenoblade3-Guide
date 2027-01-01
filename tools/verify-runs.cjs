const {run,assert}=require('./guide-test.cjs');
const fs=require('node:fs');
run(async({p,ctx,go,boot,read,seed,click})=>{
  const url='endgame?tab=runs',form='#eg-create';
  const original=await p.evaluate(()=>{
    const X=XB3,member=X.unique.find(u=>u.group).members[1],gear=X.accessories.catalog[0].n;
    const g=X.gems[0],it=X.itemByName(g.levels[4].mats[0][0]),a=X.soulhack.find(h=>!h.init);
    const plan=X.plan.load();
    plan.rk.剑斗士.诺亚=19;plan.wake.剑斗士=1;plan.pin.诺亚='剑斗士';plan.cur.诺亚='剑斗士';
    const values={stage:'s7',finished:false,grind:{lv:78,risk:'safe'},qdone:{终极之船:1},uq:{[member.h]:2,[X.unique[0].href]:1},
      soul:{[a.k]:1},soulUp:{[a.k]:1},list:{[it.k]:{q:3,done:0,src:{[g.name+'#5']:3}}},ck:{[it.k]:1},
      accessories:{started:true,active:true,counts:{[gear]:2}},gemBook:{made:{[g.name]:8},recent:g.name,undo:{}},
      challenge:{id:1,diff:2,results:{'1-2':'S'}},plan,endgame:{city:true},trophies:{'1240-2':2},
      tor:{done:4,rounds:{}},atlas:{[X.atlas.rows[0].id]:1},forge:{done:{弥央:1},stock:[1,2,3,4,5,6,7],picked:{[X.forge.parts[0][0].id]:1}},
      huntPlan:{heroGear:false,diff:2},awSt:'todo',planOrder:'game','fr:finished':true};
    for(const [k,v] of Object.entries(values))X.store.set(k,v);
    localStorage.setItem('other-program','must never appear');
    localStorage.setItem('xb3:fr:grind',JSON.stringify({lv:34}));
    return values;
  });
  await go(url);
  assert.ok(await p.isDisabled('[data-create=plus]'));
  assert.equal(await p.evaluate(()=>XB3.runs.create('plus','x')),null);
  await click('[data-create=copy]',form+':visible');
  await click('#eg-cancel');
  assert.equal(await p.locator('.eg-run-card').count(),1);
  await click('[data-create=copy]');
  await p.fill('#eg-run-name','本篇');await click(form+' [type=submit]');
  assert.match(await p.innerText('#eg-status'),/尚未使用/);
  await p.fill('#eg-run-name','战前 <甲>');
  await click(form+' [type=submit]');
  assert.equal(await p.locator('.eg-run-card').count(),2);
  assert.match(await p.innerText('.eg-run-list'),/战前 <甲>/);
  assert.equal(await p.evaluate(()=>XB3.runs.id),'');
  await click('#eg-finish');
  await click('[data-create=plus]');
  await p.fill('#eg-run-name','第二轮');
  await click(form+' [type=submit]');
  assert.equal(await p.locator('.eg-run-card').count(),3);
  const plus=await p.getAttribute('#eg-status [data-run]','data-run');
  const old=await ctx.newPage();await boot(old);
  const switchTo=async id=>{
    await click('[data-run="'+id+'"]');
    await p.waitForFunction(id=>window.XB3?.runs?.id===id&&document.querySelector('#boot.off')&&document.querySelector('.eg-run-card.active'),id);
  };
  await switchTo(plus);
  for(const k of ['qdone','uq','list','ck','challenge','atlas','trophies','endgame','tor'])assert.equal(await read(k),null,k);
  assert.equal(await read('stage'),'s1');assert.equal(await read('finished'),false);
  assert.equal((await read('grind')).lv,78);
  assert.deepEqual((await read('plan')).rk,original.plan.rk);
  assert.deepEqual((await read('plan')).wake,original.plan.wake);
  assert.ok(!(await read('plan')).pin);
  assert.deepEqual(await read('accessories'),original.accessories);
  assert.deepEqual(await read('soul'),original.soul);
  assert.deepEqual(await read('soulUp'),original.soulUp);
  assert.deepEqual(await read('gemBook'),{made:original.gemBook.made});
  assert.deepEqual(await read('forge'),{done:original.forge.done,stock:original.forge.stock});
  assert.equal(await read('fr:finished'),true);assert.equal(await read('planOrder'),'game');
  await seed({qdone:{七名诺彭:1}});
  assert.deepEqual(await old.evaluate(()=>XB3.store.get('qdone',{})),original.qdone);
  assert.equal(await old.evaluate(()=>XB3.runs.id),'');
  await old.evaluate(()=>XB3.store.set('grind',{lv:81}));
  assert.equal((await read('grind')).lv,78);
  const next=await ctx.newPage();await boot(next);
  assert.equal(await next.evaluate(()=>XB3.runs.id),plus);
  await boot(next,'?story=fr#/');
  assert.equal(await next.evaluate(()=>XB3.field.level()),34);
  assert.equal(await next.evaluate(()=>XB3.runs.id),'');
  await next.close();await old.close();
  await switchTo('');
  assert.deepEqual(await read('qdone'),original.qdone);assert.equal((await read('grind')).lv,81);
  assert.deepEqual(await read('list'),original.list);assert.equal(await read('finished'),true);
  const copyId=await p.evaluate(()=>XB3.runs.list().find(v=>v.mode==='copy').id);
  await switchTo(copyId);
  assert.deepEqual(await read('plan'),original.plan);
  assert.deepEqual(await read('qdone'),original.qdone);
  assert.deepEqual(await read('gemBook'),original.gemBook);
  assert.deepEqual(await read('atlas'),original.atlas);assert.deepEqual(await read('uq'),original.uq);
  assert.equal(await read('finished'),false);
  await switchTo('');
  const evt=p.waitForEvent('download');await click('#tr-export');
  const exported=await evt,raw=fs.readFileSync(await exported.path(),'utf8'),backup=JSON.parse(raw);
  assert.equal(backup.format,'XB3Guide.main.v1');
  assert.doesNotMatch(raw,/must never appear|战前|fr:|xb3:run|第二轮|navPins/);
  assert.deepEqual(backup.data.plan,original.plan);
  assert.deepEqual(backup.data.gemBook,{made:original.gemBook.made});
  const file=s=>p.locator('#tr-file').setInputFiles({name:'snapshot.json',mimeType:'application/json',buffer:Buffer.from(s)});
  for(const bad of ['not json','{}',raw.replace('"plan":','"__proto__":'),raw.replace('"s7"','"<b>"'),raw.replace('"lv": 81','"lv": 800')]){
    await file(bad);await p.waitForFunction(()=>document.querySelector('#tr-message').innerText.includes('未能读取'));
    assert.ok(await p.isHidden('#tr-confirm'));assert.equal(await p.locator('.eg-run-card').count(),3);
  }
  await file(raw);await p.waitForSelector('#tr-confirm:visible');
  await click('#tr-stop');
  assert.equal(await p.locator('.eg-run-card').count(),3);
  await file(raw);await p.waitForSelector('#tr-confirm:visible');
  await click('#tr-confirm [type=submit]');
  assert.equal(await p.locator('.eg-run-card').count(),4);
  const restored=await p.getAttribute('#eg-status [data-run]','data-run');
  await switchTo(restored);
  assert.deepEqual(await p.evaluate(()=>JSON.parse(XB3.transfer.encode()).data),backup.data);
  await switchTo('');
  const quota=await p.evaluate(()=>{
    const entries=()=>JSON.stringify(Object.entries(localStorage).sort());
    const before=entries(),put=Storage.prototype.setItem,alert=window.alert;
    let writes=0,created,paired,rollback;
    try{
      window.alert=()=>{};
      Storage.prototype.setItem=function(k,v){
        if(++writes===3)throw new DOMException('Full','QuotaExceededError');
        return put.call(this,k,v);
      };
      created=XB3.runs.create('copy','should fail');
      rollback=before===entries();
      writes=1;
      paired=XB3.store.commit({stage:'s6',finished:false});
    }finally{Storage.prototype.setItem=put;window.alert=alert;}
    return [created,rollback,paired,before===entries()];
  });
  assert.deepEqual(quota,[null,true,false,true]);
  console.log('PASS base / copy / New Game+ / imported profile, pinned windows, DLC isolation, failed writes, portable JSON download and restore.');
}).catch(e=>{console.error(e);process.exitCode=1});

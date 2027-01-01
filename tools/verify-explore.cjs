const {run,assert}=require('./guide-test.cjs');
run(async({p,go,click,read,seed,widths,boot})=>{
  await seed({stage:'s7',grind:{lv:85},qdone:{终极之船:1}});
  await go('endgame?tab=forge');
  const stats=await p.evaluate(()=>{
    const X=XB3,F=X.forge,I=X.idx,H=X.hunts,T=X.atlas;
    const s=F.load(),a=F.calc(s);
    const fail=[];
    for(let subset=0;subset<64;subset++){
      const goals=X.MAIN6.filter((_,i)=>subset&(1<<i)),skip=Object.fromEntries(X.MAIN6.filter(w=>!goals.includes(w)).map(w=>[w,1]));
      const x={...s,skip},cost=F.calc(x).need,exact={...x,stock:cost};
      let remaining=exact;
      for(const w of goals)remaining=F.spend(remaining,w);
      if(!remaining||remaining.stock.some(Boolean)||F.calc(exact).best.length!==goals.length)fail.push(subset);
      if(goals.length){
        const short={...exact,stock:cost.map((v,i)=>i?v:v-1)};
        if(F.calc(short).best.length>=goals.length)fail.push('short '+subset);
      }
    }
    const markers=F.parts.flat(),enemies=F.monsters.flat();
    return {need:a.need,fail,keys:new Set(markers.map(p=>p.id)).size,bad:markers.filter(p=>!F.point(p.id)||!X.field.inBounds([p.m,p.x,p.z])).length,
      index:new Set(enemies.map(r=>r.e.i)).size,repeat:F.monsters.map(g=>g.filter(r=>r.repeat===5).length),
      collect:[T.rows.length,T.byId.size,T.rows.filter(r=>r.shard).length,T.rows.filter(r=>r.m==='ma07a_02').length],
      unmapped:T.rows.filter(r=>!I.map[r.m]||!X.field.inBounds([r.m,r.x,r.z])).length,
      unknown:X.unique.filter(u=>!H.grave(u)||!H.point(u)||u.members.some(e=>I.unique[e.h]!==u||!F.enemyLink(e))).length,
      group:X.unique.filter(u=>u.group).map(u=>u.lv),multi:X.unique.reduce((n,u)=>n+u.members.length,0),
      search:['始源碎片·菱形','七名诺彭','地图查漏','墓碑','二周目'].map(v=>X.search(v,12).some(o=>o.h.startsWith('#/endgame')))};
  });
  assert.deepEqual(stats,{need:[18,18,18,18,18,18,21],fail:[],keys:70,bad:0,index:141,repeat:[1,1,1,1,1,1,1],collect:[921,921,70,4],unmapped:0,
    unknown:0,group:['64–65','82','42','43','102','66','65','66','69–70'],multi:141,search:[true,true,true,true,true]});
  await click('[data-smith="托巴利"]');
  assert.equal((await read('forge')).smiths.托巴利,1);
  const smiths=await p.locator('.f-npc a[href*="smith="]').evaluateAll(as=>as.map(a=>a.getAttribute('href').slice(2)));
  assert.equal(smiths.length,5);
  for(const h of smiths){
    await go(h);
    assert.equal(await p.evaluate(()=>XB3._mv.focus.kind),'npc');
  }
  await go('endgame?tab=forge');
  const stock=[5,5,5,5,5,5,7];
  for(let i=0;i<7;i++)await p.fill('[data-stock="'+i+'"]',String(stock[i]));
  assert.deepEqual((await read('forge')).stock,stock);
  await click('[data-done="弥央"]');
  assert.deepEqual((await read('forge')).stock,stock);
  await click('[data-goal="优妮"]');
  await click('[data-spend="诺亚"]');
  assert.deepEqual((await read('forge')).stock,[3,4,0,2,1,1,5]);
  assert.equal(await p.locator('[data-spend="诺亚"]').count(),0);
  await click('#f-back');
  assert.deepEqual((await read('forge')).stock,stock);
  assert.ok(await p.isChecked('[data-done="弥央"]'));
  assert.ok(!await p.isChecked('[data-goal="优妮"]'));
  await click('#f-all');
  await click('thead [data-shape="4"]');
  assert.match(await p.innerText('#f-sources'),/正方形/);
  const pick=await p.getAttribute('[data-pick]','data-pick');
  await click('[data-pick]');
  assert.deepEqual((await read('forge')).stock,stock);
  await go('endgame?tab=explore&kind=shard&show=done');
  assert.equal(await p.locator('.at-entry').count(),1);
  assert.equal(await p.getAttribute('#at-detail input','data-at-mark'),pick+'_precious');
  await click('#at-open','#at-map-card:not([hidden])');
  assert.ok(await p.isChecked('#at-map-card input'));
  await click('#at-map-card input');
  assert.ok(!(await read('forge')).picked[pick]);
  assert.deepEqual((await read('forge')).stock,stock);
  await go('endgame?tab=forge&shape=4');
  await click('.f-source-row:has([data-pick]) a','#fchip .chip');
  assert.match(await p.innerText('#fchip'),/始源碎片/);
  await p.waitForFunction(()=>!!XB3._mv.img);
  const center=await p.evaluate(()=>{
    const m=XB3._mv,f=m.focus,r=m.cv.getBoundingClientRect();
    return [r.x+m.ox+f.px*m.scale,r.y+m.oy+f.py*m.scale];
  });
  await p.mouse.click(...center);
  await p.waitForSelector('#at-map-card:not([hidden])');
  await click('#at-map-card input');
  assert.ok((await read('forge')).picked[pick]);
  await go('endgame?tab=explore&m=ma07a_02');
  assert.equal(await p.locator('.at-entry').count(),4);
  assert.equal(await p.evaluate(()=>XB3._mv.img.width),1024);
  await click('.at-entry input');
  assert.equal(await p.locator('.at-entry').count(),3);
  await click('#at-back');
  assert.equal(await p.locator('.at-entry').count(),4);
  await click('#at-reset');
  await p.fill('#at-search','诺彭硬币金');
  const gold=await p.locator('.at-entry').count();
  assert.ok(gold>0);
  await click('#at-reset');
  await click('[data-page="1"]');
  assert.match(await p.innerText('#at-count'),/25–48/);
  await click('.at-entry:nth-child(15) button');
  await p.reload();await p.waitForSelector('.at-entry.on');
  assert.equal(await p.locator('.at-entry:nth-child(15).on').count(),1);
  assert.ok(await p.evaluate(()=>{const a=document.querySelector('.at-entry.on').getBoundingClientRect(),b=document.querySelector('#at-list').getBoundingClientRect();return a.top>=b.top-1&&a.bottom<=b.bottom+1;}));
  await click('#at-open','#at-map-card:not([hidden])');
  await click('#at-map-hide');
  assert.ok(await p.isHidden('#at-map-card'));
  await go('unique?q=王中之王');
  assert.equal(await p.locator('.hunt-row').count(),1);
  assert.equal(await p.locator('.hunt-skill').count(),2);
  assert.doesNotMatch(await p.innerText('.hunt-level'),/102102/);
  await click('.hunt-tick input');
  assert.equal(await read('soul'),null);
  await go('unique?st=miss');
  assert.equal(await p.locator('.hunt-row').count(),1);
  await click('#hunt-map');
  await p.waitForFunction(()=>!!XB3._mv?.img);
  assert.ok(await p.evaluate(()=>XB3._mv.markers.some(m=>m.kind==='grave')));
  await click('.hunt-loc a:last-child','#fchip .chip');
  assert.match(await p.innerText('#fchip'),/墓碑/);
  await go('unique?st=miss');
  await click('.hunt-skill','.srow.on');
  assert.ok(await p.locator('.srow').count());
  const logic=await p.evaluate(()=>{
    const X=XB3,H=X.hunts,u=X.unique.find(u=>u.group==='王中之王'),[a,b]=H.hacks(u);
    const val=()=>X.store.get('uq',{})[u.href]||0,arr=[val()];
    X.soulMark(a,true);X.soulMark(b,true);arr.push(val());
    X.soulMark(a,false);arr.push(val());
    H.setDone(u,false);arr.push(val());
    X.soulMark(b,false);X.soulMark(a,true);arr.push(val());
    X.soulMark(b,true);arr.push(val());
    X.soulMark(b,false);arr.push(val());
    return arr;
  });
  assert.deepEqual(logic,[1,1,1,0,0,2,0]);
  await go('unique?st=todo&sort=near');
  const n=await p.locator('.hunt-row').count();
  await click('.hunt-tick input');
  assert.equal(await p.locator('.hunt-row').count(),n-1);
  await click('.hunt-undo button');
  assert.equal(await p.locator('.hunt-row').count(),n);
  await p.fill('#hunt-lv','15');
  assert.ok(await p.evaluate(()=>[...document.querySelectorAll('[data-u]')].every(b=>XB3.idx.unique[b.dataset.u].max<=15)));
  await widths(['unique?st=all','endgame?tab=forge','endgame?tab=forge&shape=0','endgame?tab=explore','endgame?tab=explore&m=ma07a_02','map/ma07a_02?pin=ma07a_02_189.5_-221.6_container']);
  await boot(p,'?story=fr#/unique');
  assert.equal(await p.locator('.hunt-skill').count(),0);
  assert.equal(await p.locator('.hunt-row').count(),await p.evaluate(()=>XB3.unique.length));
  assert.equal(await p.locator('.f-source').count(),0);
  console.log('PASS 64 budgets, 141 first drops, 70 shards, 921 map locations, hunt actions, map focus, unknown filters, widths and expansion.');
}).catch(e=>{console.error(e);process.exitCode=1});

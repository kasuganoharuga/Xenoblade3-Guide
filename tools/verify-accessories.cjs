// Run in a fresh, isolated Edge profile. Never connect to the desktop WebView.
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../src/web'),'index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage({viewport:{width:1390,height:855}}),errors=[];
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.stack));
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))});
  p.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED'))errors.push(r.url())});
  const go=async hash=>{
    await p.evaluate(h=>{location.hash='#/'+h;},hash);
    await p.waitForSelector('.pg-'+hash.split(/[/?]/)[0]);
    assert.equal(await p.locator('#view .err').count(),0);
  };
  const roster=()=>p.evaluate(()=>['plan','lucky','gemBook','list','challenge','soul','grind','stage'].map(k=>XB3.store.get(k,null)));
  const counts=()=>p.evaluate(()=>XB3.accessories.state().counts);
  const row=n=>p.locator('.ac-entry[data-name="'+n+'"]');
  const audit=()=>p.evaluate(()=>{
    const X=XB3,A=X.accessories,issues=[];
    let pts=0,tiers=0,sources=0;
    for(const item of A.catalog){
      const check=(ok,reason)=>{if(!ok)issues.push([item.n,reason]);};
      check(item.sources.length&&item.variants.length,'empty');
      check(new Set(item.variants.map(v=>v.stars)).size===item.variants.length,'rarity');
      for(const v of item.variants){
        tiers++;check(v.fx&&v.fx===X.idx.acc[v.k]&&X.accName(v.k)===item.n,'value');
      }
      for(const t of item.sources){
        sources++;check(t.group&&A.types[t.kind],'source');
        if(t.kind==='enemy')check(X.idx.enemyId[t.a[1]],'enemy');
        if(t.kind==='quest'&&!X.fr)check(X.quests.some(q=>q.n===t.a[1]||q.k===t.a[1]),'quest');
        if(t.kind==='battle')check(X.challengeStages.some(g=>g.name===t.a[1]),'battle');
        if(['box','relic','legacy','air'].includes(t.kind)){
          const points=A.points(t);pts+=points.length;
          check(points.length&&points.every(({m,x,z})=>X.field.inBounds([m,x,z])),'location');
        }
      }
    }
    return [A.catalog.length,tiers,sources,pts,issues.slice(0,8)];
  });
  await p.goto(url+'#/accessories');
  await p.waitForSelector('#ac-find');
  assert.deepEqual(await audit(),[290,754,1265,355,[]]);
  assert.deepEqual(await counts(),{});
  assert.equal(await p.evaluate(()=>XB3.store.get('accessories',null)),null);
  assert.equal(await p.getAttribute('#ac-mode','aria-checked'),'false');
  assert(!await p.locator('[data-name*="指南·"]').count());
  await p.evaluate(()=>{
    const X=XB3,s=X.plan.load();
    X.store.set('grind',{lv:76});X.store.set('stage','s6');
    for(const c of X.classes){s.team[c.name]=s.wake[c.name]=1;s.rk[c.name]=Object.fromEntries(X.MAIN6.map(w=>[w,20]));}
    X.store.set('plan',s);X.store.set('lucky',{job:'剑斗士'});X.store.set('gemBook',{made:{斩铁:4}});
    X.store.set('challenge',{id:1,diff:1,lucky:false,results:{'2-0':'S'}});
    X.store.set('list',{example:{q:3}});X.render();
  });
  const start=await roster();
  await p.fill('#ac-find','破防别针');
  assert.equal(await p.locator('.ac-entry').count(),1);
  assert.equal(await p.locator('.ac-effect').count(),3);
  assert.match(await p.innerText('#ac-info'),/20%.*22%.*25%/s);
  assert.match(await p.innerText('#ac-info'),/烈日的卡莱尔/);
  await row('破防别针').locator('[data-step="1"]').click();
  assert.equal(await p.getAttribute('#ac-mode','aria-checked'),'true');
  const field=row('破防别针').locator('input');
  await field.fill('5');await field.press('Enter');
  assert.deepEqual(await counts(),{破防别针:5});
  await row('破防别针').locator('[data-step="-1"]').click();
  assert.deepEqual(await counts(),{破防别针:4});
  await p.click('#ac-undo');assert.deepEqual(await counts(),{破防别针:5});
  await field.fill('0');await field.blur();
  assert.deepEqual(await counts(),{});
  assert.equal(await p.getAttribute('#ac-mode','aria-checked'),'true');
  await p.fill('#ac-find','重蹄的多尔芬');
  assert(await row('鲜红头带').count());
  await row('鲜红头带').locator('[data-step="1"]').click();
  await p.fill('#ac-find','');
  await p.click('[data-filter="have"]');
  assert.equal(await p.locator('.ac-entry').count(),1);
  await p.selectOption('#ac-from','challenge');
  assert.match(await p.innerText('#ac-info'),/蓝水晶/);
  await p.click('[data-clear-type]');
  await p.reload();await p.waitForSelector('#ac-list');
  assert.deepEqual(await counts(),{鲜红头带:1});
  await p.click('[data-source="box"] a');
  await p.waitForSelector('.pg-map #fchip');
  assert.match(await p.innerText('#fchip'),/鲜红头带/);
  await p.goBack();await p.waitForSelector('#ac-info');
  await p.click('[data-source="enemy"] a');
  await p.waitForSelector('.pg-enemy');
  assert.match(await p.innerText('#view'),/指定掉落饰品.*鲜红头带/s);
  await p.click('.pg-enemy a[href*="accessories"]');
  await p.waitForSelector('#ac-info');
  assert.match(await p.innerText('#ac-info'),/鲜红头带/);
  assert(await p.evaluate(()=>XB3.search('鲜红头带').some(o=>o.h.startsWith('#/accessories?item='))));
  console.log('PASS catalog values, sources, navigation, inventory updates, filters, undo and persistence');
  await go('challenge');
  await p.click('#ch-all');
  assert.equal(await p.locator('[data-equipped]').count(),1);
  assert.match(await p.innerText('.ch-caption'),/1\/18/);
  assert.equal(await p.locator('#ch-kits .ac-empty').count(),6);
  await go('lucky');
  assert.equal(await p.locator('.lk-gear [data-equipped]').count(),1);
  await go('class/'+encodeURIComponent('剑斗士'));
  assert.equal(await p.locator('.accs [data-equipped]').count(),1);
  await p.click('.accs [data-equipped]');await p.waitForSelector('#ac-info');
  await p.click('#ac-mode');await go('challenge');
  assert.equal(await p.locator('[data-equipped]').count(),0);
  assert.match(await p.innerText('#ch-kits'),/备选/);
  assert.deepEqual(await counts(),{鲜红头带:1});
  await go('accessories');await p.click('#ac-mode');
  assert.deepEqual(await roster(),start);
  const result=await p.evaluate(()=>{
    const X=XB3,A=X.accessories,C=X.challenge,T=X.challengeStages,s=X.plan.load(),issues=[];
    let plans=0,used=0;
    const first=A.catalog.map(o=>o.n);
    for(const counts of [{},{'鲜红头带':1},{'鲜红头带':6,'光学头带':4,'冰纹头带':3,'攻击石':2,'手足徽章':1},
       Object.fromEntries(first.map((n,i)=>[n,(i*19)%4])),Object.fromEntries(first.map(n=>[n,6]))]){
      X.store.set('accessories',{counts,active:true,started:true});
      const before=JSON.stringify(A.state());
      for(const g of T)for(const lucky of [false,true]){
        const r=C.solve(s,g,{diff:2,lucky}),sum={};plans++;
        for(const m of r.members){
          const groups=new Set();
          for(const a of m.acc){
            used++;
            const n=a.names[0],key=A.group(n);
            if(!key||groups.has(key)||a.names.length!==1||a.stock!==counts[n])issues.push(['illegal',n]);
            groups.add(key);sum[n]=(sum[n]||0)+1;
            if(!counts[n]||sum[n]>counts[n])issues.push(['too many',n]);
          }
          if(m.acc.length>r.accSlots)issues.push('slots');
        }
        if(r.equipment.used!==Object.values(sum).reduce((a,b)=>a+b,0))issues.push('used');
        if(!Object.keys(counts).length&&r.equipment.used)issues.push('empty');
        if(counts['鲜红头带']===1&&sum['鲜红头带']!==1)issues.push('one copy');
        if(Object.keys(counts).length===first.length&&r.equipment.used!==r.members.length*3)issues.push('not filled');
      }
      if(JSON.stringify(A.state())!==before)issues.push('mutated inventory');
    }
    for(const lv of [1,29,30,49,50,71]){
      const m={k:'剑斗士',role:2,acc:[],steps:['破防','猛击']};
      const inv=A.assign([m],A.slots(lv));
      if(inv.used!==(lv<30?1:lv<50?2:3))issues.push('low level');
    }
    X.store.set('accessories',{counts:{鲜红头带:1,手足徽章:1},active:true,started:true});
    X.render();
    return {issues:issues.slice(0,6),plans,used};
  });
  assert.deepEqual(result.issues,[]);
  console.log('PASS',result.plans,'teams,',result.used,'assignments, no duplicate effects or excess copies, 1/2/3 slots');
  for(const width of [960,1024,1170,1280,1440,1800]){
    await p.setViewportSize({width,height:690});
    const overflow=await p.evaluate(()=>[...document.querySelectorAll('#view,.ac-head,.ac-filters,#ac-tabs,.ac-work,.ac-qty,.ac-entry,#ac-info,.ac-effect,.ac-src')].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+2).map(n=>n.className).slice(0,4));
    assert.deepEqual(overflow,[],String(width));
  }
  await p.goto(url+'?story=fr#/accessories');
  await p.waitForSelector('#ac-find');
  assert.deepEqual(await audit(),[273,659,598,102,[]]);
  assert.deepEqual(await counts(),{});
  await p.fill('#ac-find','战术指南·第一卷');
  await p.click('.ac-entry [data-step="1"]');
  assert.deepEqual(await counts(),{'战术指南·第一卷':1});
  assert.equal(await p.locator('#ac-mode').count(),0);
  await p.goto(url+'#/accessories');
  await p.waitForSelector('#ac-find');
  assert.deepEqual(await counts(),{鲜红头带:1,手足徽章:1});
  assert.deepEqual(await roster(),start);
  assert.deepEqual(errors,[]);
  console.log('PASS six widths, campaign separation, existing records intact, no page errors');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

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
    await p.goto(url+'#/soulkit');await ready();
    const pick=v=>p.locator('[data-choice="'+v+'"]').click();
    const options=await p.locator('.sh-roles button').evaluateAll(bs=>bs.map(b=>b.dataset.choice));
    assert.deepEqual(options,['力量之魂','命中之魂','顽强之魂','闪避之魂','治疗之魂','多重之魂']);
    assert.equal(await p.locator('.sh-people button').count(),6);
    assert.equal(await p.locator('[data-hack]').count(),3);
    assert.equal(await p.locator('.sh-art .sh-miss').count(),0);
    assert.equal(await p.locator('.sh-alert').count(),1);
    await p.evaluate(()=>{XB3.store.set('soulFilter',{t:'a',st:'done',rg:'佛尼斯地区'})});
    await p.locator('.sh-empty').click();
    await p.waitForSelector('.pg-soul');
    assert.equal(await p.locator('tr.srow').count(),79);
    await p.click('.sh-open');await p.waitForSelector('.pg-soulkit');
    await p.evaluate(()=>{const X=XB3,s=X.plan.load();s.team['灵魂骇客']=1;s.wake['灵魂骇客']=1;s.rk['灵魂骇客']=Object.fromEntries(X.MAIN6.map((n,i)=>[n,[10,13,2,11,19,0][i]]));X.store.set('plan',s);X.store.set("soul",Object.fromEntries(X.soulhack.filter(a=>a.lv<=64).map(a=>[a.k,1])));X.store.set('grind',{lv:76});X.store.set('gemBook',{made:{斩铁:5,命中技巧:6,弱点分析:9,生命背负者:8,斗气满溢:4,强化祝福:7}});X.store.set("accessories",{counts:{豪杰护肩:1,墨丘利耳环:1,纤维绷带:2,鲜红头带:2,陶瓷腰带:2,破防别针:2,清净首饰:1,献身首饰:1,手足徽章:1,回忆吊坠:1,幻鸟羽饰:2,坚硬支援器:1,钛制支援器:2,钛制护颊:2},grades:{豪杰护肩:{2:1},鲜红头带:{3:1,2:1},纤维绷带:{1:2},破防别针:{1:2},陶瓷腰带:{2:2}},started:true,active:true});X.render()});
    const state=()=>p.evaluate(()=>['soul','soulFilter','plan','accessories','gemBook','uq','grind','stage','challenge','navPins'].map(k=>XB3.store.get(k,null)));
    const before=await state();
    const totals=await p.evaluate(()=>{
      const X=XB3,K=X.soulKit,A=X.accessories;
      const check=(cond,msg)=>{if(!cond)throw Error(msg)};
      let count=0;
      check(K.solve().current.w==='兰兹','highest rank');
      check(K.solve({who:'圣奈'}).preview,'unlearned class');
      check(K.profiles.every(p=>X.search(p.name).some(x=>x.h===K.route(p.name))),'search');
      const table=new Map(X.soulhack.map(a=>[a.n,a]));
      for(const m of K.profiles){
        for(const col of ['left','right','burstLeft','burstRight','skills']){
          for(const n of (m[col]||'').split(' ').filter(Boolean)){
            const a=table.get(n);
            check(a&&(col==='skills'?a.t==='s':a.t==='a'&&a.fac===(/left/i.test(col)?'安格努斯':'科维斯')),'wrong priority entry '+n);
          }
        }
        for(const n of m.gems.split(' '))check(X.gems.some(g=>g.name===n),'gem '+n);
        for(const n of m.acc.split(' '))check(A.byName.has(n)&&K.accNames.includes(n),'acc '+n);
        for(const chain of ['smash','burst'])for(const land of ['land','water'])for(const view of ['current','goal']){
          const o={spirit:m.name,chain,land,view},r=K.solve(o),k=r.kit;
          check(r.talent.name==='最终倒数'&&r.rank===(r.full?20:19),'talent or rank');
          check(k.left.length===3&&k.left.every(a=>a?.fac==='安格努斯'),'left');
          check(k.right.length===3&&k.right.every(a=>a?.fac==='科维斯'),'right');
          check(k.skills.length===3&&k.skills.every(a=>a.t==='s'),'skills');
          check(k.skills.every(a=>!(land==='water'?/大地战士|大地能量/:/流水战士|活鳃之息/).test(a.n)),'terrain');
          check(r.gaps.every(a=>!r.known(a)&&r.target.has(a)&&a.en&&a.lv&&a.e),'gaps');
          check(r.target.size===9&&r.jewels.length===3&&r.accessories.length===3,'slots '+JSON.stringify(o));
          const items=r.accessories.map(a=>A.group(a.n));
          check(new Set(items).size===3,'duplicate effect');
          check(new Set(k.arts).size===6&&new Set(k.skills).size===3,'duplicate art or skill');
          if(r.full){
            if(m.name==='命中之魂')check(k.steps.includes('破防')&&k.steps.includes('倒地'),'break topple');
            if(m.name==='力量之魂')check(k.steps.includes(chain==='burst'?'爆裂':'猛击'),'finisher');
            if(m.name==='闪避之魂')check(!k.left.some((a,i)=>a.n==='嚼食火箭'&&['光辉战技','飞龙风暴'].includes(k.right[i].n)),'double evade');
          }else{
            check([...k.arts,...k.skills].every(r.known),'unknown in current');
            check(r.useStock&&r.accessories.every(a=>r.inv.counts[a.n]&&a.count===r.inv.counts[a.n]),'stock');
            check(r.accessories.every(a=>!a.star||A.lots(r.inv,A.byName.get(a.n)).some(v=>v.star===a.star&&v.qty>0)),'rarity');
          }
          count++;
        }
      }
      return count;
    });
    assert.equal(totals,48);
    for(const [i,n] of options.entries()){
      await pick(n);
      assert.equal(await p.locator('.sh-summary h2').evaluate(a=>a.firstChild.nodeValue),n);
      assert.equal(await p.locator('[data-hack]').count(),9);
      assert.equal(await p.locator('.sh-miss').count(),0);
      assert.equal(await p.locator('[data-equipped]').count(),3);
      assert.equal(await p.locator('[data-gem]').count(),3);
      await pick('goal');
      assert.equal(await p.locator('.sh-miss').count(),await p.locator('.sh-goal').count());
      assert.equal(await p.locator('.sh-people').count(),0);
      await p.setViewportSize({width:[840,900,960,1101,1280,1550][i],height:790});
      const bad=await p.evaluate(()=>Array.from(document.querySelectorAll('#main,.sh-card,.sh-grid,.sh-row,.sh-pair,.sh-roles,.sh-summary'))
        .filter(a=>a.scrollWidth>a.clientWidth+1).map(a=>a.className||a.id));
      assert.deepEqual(bad,[],n+' overflow '+bad);
      await pick('current');
    }
    await pick('命中之魂');await pick('诺亚');await pick('burst');await pick('water');
    await p.reload();await ready();assert.match(await p.innerText('.sh-stats'),/诺亚 R10/);
    await pick('goal');assert.equal(await p.locator('.sh-chain .ready').count(),4);
    assert.match(await p.innerText('.sh-passives'),/活鳃之息/);
    await p.locator('details:not([open]) summary').first().click();
    const target=p.locator('.sh-goal').first(),id=await target.getAttribute('data-want');
    await target.locator('a').first().click();await p.waitForSelector('tr.srow[data-k="'+id+'"]');
    await p.goBack();await p.waitForSelector('.pg-soulkit');
    assert.equal(await p.locator('[data-choice=goal][aria-pressed=true]').count(),1);
    await p.locator('.sh-stats a').click();await p.waitForSelector('.sh-class');
    assert.equal(await p.locator('.sh-class a').count(),6);
    await p.locator('.sh-class a').last().click();await p.waitForSelector('.pg-soulkit');
    assert.match(await p.innerText('.sh-summary'),/多重之魂/);
    await p.click('.sh-gems [data-gem]:first-of-type');await p.waitForSelector('.pg-gems');
    await p.goBack();await p.waitForSelector('.pg-soulkit');
    await p.click('.sh-acc [data-equipped]:first-of-type');await p.waitForSelector('.pg-accessories');
    await p.goBack();await p.waitForSelector('.pg-soulkit');
    assert.deepEqual(await state(),before);
    const levels=await p.evaluate(()=>{
      const X=XB3,K=X.soulKit;
      X.store.set('soul',Object.fromEntries(X.soulhack.map(a=>[a.k,1])));
      return [1,19,20,29,30,39,40,49,50,99].map(lv=>{
        X.store.set('grind',{lv});
        const r=K.solve();
        if(r.gaps.length||r.kit.arts.length!==r.slots+3||r.kit.skills.length!==r.slots||r.jewels.length!==r.slots)throw Error('slots '+lv);
        return [r.slots,r.accessories.length];
      });
    });
    assert.deepEqual(levels,[[1,1],[1,1],[2,1],[2,1],[2,2],[2,2],[3,2],[3,2],[3,3],[3,3]]);
    await p.goto(url+'?story=fr#/');await ready();
    assert(await p.evaluate(()=>!XB3.soulKit&&!XB3.pages.soulkit&&!XB3.search('灵魂骇客配装').length));
    console.log('Six profiles, 48 cases, 10 level boundaries, slots, stock, links, campaign isolation');
    assert.deepEqual(errors,[]);
    console.log('PASS');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

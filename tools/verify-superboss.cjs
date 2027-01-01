const {run,assert}=require('./guide-test.cjs');
run(async({p,go,click,read,seed,widths})=>{
  await go('endgame?tab=boss');
  assert.equal(await p.locator('[data-boss]').count(),5);
  assert.ok(await p.isDisabled('#sb-lucky'));
  assert.equal(await p.locator('#ch-hero-gear').count(),0);
  const result=await p.evaluate(()=>{
    const X=XB3,C=X.challenge,S=X.superboss,A=X.accessories,B=X.endData.foes;
    const s=X.plan.load(),put=(k,v)=>X.store.set(k,v);
    put('grind',{lv:99});X.setFinished(true);
    for(const c of X.classes.filter(c=>c.affinity.length)){
      s.team[c.name]=s.wake[c.name]=1;
      s.rk[c.name]=Object.fromEntries(X.MAIN6.map(w=>[w,20]));
    }
    put('plan',s);
    const few={破防别针:1,睿智头冠:1},many=Object.fromEntries(A.catalog.map(i=>[i.n,2]));
    const failures=new Set(),check=(ok,msg)=>{if(!ok)failures.add(msg);};
    const bounds=B.map(b=>[b.rows.length,b.rows[0][0],b.rows[10][0]]);
    let tested=0;
    for(const stock of [few,many]){
      put('accessories',{counts:stock,started:true,active:true});
      const before=JSON.stringify(Object.entries(localStorage).sort());
      for(const b of B)for(const j of [0,10])for(const burst of [false,true])for(const lucky of [false,true]){
        const {r,g}=S.plan(b,j,{diff:2,burst,lucky,heroGear:true}),tag=' '+b.id+'/'+j+' '+g.type+' '+lucky;
        const actors=r.members.concat(r.companion||[]),used={};
        check(g.cap===b.rows[j][0]&&r.level===99,'wrong level'+tag);
        check(r.main&&r.members.length===6&&actors.length===7&&r.companion?.w===r.hero?.hero.name,'invalid party'+tag);
        check(r.chain.map(v=>v.step).join('')===(burst?'破防倒地眩晕爆裂':'破防倒地浮空猛击'),'incorrect combo'+tag);
        check(r.chain.every(v=>v.users.length>0),'missing combo stage'+tag);
        check(r.using===lucky,'ignored lucky setting'+tag);
        const illegal=burst?['浮空','猛击']:['眩晕','爆裂'];
        for(const m of actors){
          check(m.acc.length<=3,'slot count'+tag);
          for(const a of [...m.own||[],...m.master||[],m.talent])check(!illegal.includes(C.stepOf(a)),'conflicting reaction'+tag);
          const groups=new Set();
          for(const a of m.acc){
            const n=a.names[0],group=A.group(n);
            used[n]=(used[n]||0)+1;
            check(used[n]<=stock[n],'exceeded inventory '+n+tag);
            check(!groups.has(group),'duplicate effect '+m.w+tag);groups.add(group);
            if(m===r.companion)check(!/融合战技|大师战技/.test(A.byName.get(n).best.fx),'hero cannot use '+n);
          }
        }
        check(r.equipment.capacity===21&&r.equipment.used===(stock===few?2:21),'accounting error'+tag);
        tested++;
      }
      check(JSON.stringify(Object.entries(localStorage).sort())===before,'planning changed saved settings');
    }
    const six=S.plan(B[0],0,{heroGear:false}).r;
    check(!six.companion&&six.equipment.capacity===18,'opt-out ignored');
    put('finished',false);
    check(!S.plan(B[0],0,{heroGear:true}).r.companion,'hero gear too early');
    put('accessories',{counts:few,active:true,started:true});
    return {bounds,tested,failures:[...failures]};
  });
  assert.deepEqual(result.bounds,[[11,95,150],[11,100,160],[11,105,170],[11,110,180],[11,120,200]]);
  assert.equal(result.tested,80);assert.deepEqual(result.failures,[]);
  await go('endgame?tab=boss&id=1240');
  await click('[data-bdiff="2"]');
  assert.ok(await p.isDisabled('[data-flag="discussed"]'));
  await click('[data-flag="city"]');
  const ids=await p.locator('[data-boss]').evaluateAll(ns=>ns.map(b=>b.dataset.boss));
  const boss=id=>'[data-boss="'+id+'"]';
  for(const id of ids){
    await click(boss(id));
    if(id===ids[4]){
      assert.ok(await p.isEnabled('[data-flag="discussed"]'));
      await click('[data-flag="discussed"]');
    }
    assert.ok(await p.isDisabled('#sb-top'));
    await p.selectOption('#sb-aim','10');
    assert.equal(await read('trophies'),null);
    assert.equal(await p.isChecked('#sb-defeat'),false);
    await click('#sb-defeat');
    assert.equal(await p.inputValue('#sb-aim'),'1');
  }
  assert.equal(Object.keys(await read('uq')).length,5);
  assert.equal(await read('soul'),null);
  assert.equal(await p.evaluate(()=>XB3.challenge.gate(XB3.plan.load(),XB3.challengeStages[17])),'需本篇通关');
  await p.selectOption('#sb-top','9');
  assert.equal(await p.inputValue('#sb-aim'),'10');
  assert.match(await p.innerText('.sb-numbers'),/24,649,200/);
  await click('[data-bdiff="1"]');assert.equal(await p.inputValue('#sb-top'),'0');
  await click('[data-bdiff="2"]');assert.equal(await p.inputValue('#sb-top'),'9');
  await click('#sb-defeat');assert.equal(await p.isDisabled('#sb-top'),true);
  await click('#sb-defeat');assert.equal(await p.inputValue('#sb-top'),'9');
  await click('#eg-finish','.eg-gear');
  assert.equal(await p.evaluate(()=>XB3.challenge.gate(XB3.plan.load(),XB3.challengeStages[17])),'');
  await click('#sb-lucky');await click('[data-route="1"]');
  assert.match(await p.innerText('.sb-line'),/爆裂前不要/);
  await click('#ch-all');
  assert.equal(await p.locator('#ch-kits [data-detail]').count(),6);
  assert.equal(await p.locator('#ch-kits [data-equipped]').count()+await p.locator('.eg-gear>div').count(),2);
  await click('#ch-chain','#ch-chain-info:visible');
  await click('#ch-chain-info button');assert.equal(await p.locator('#ch-kits [data-detail]').count(),1);
  await click('#ch-hero-gear');
  assert.match(await p.innerText('.ch-caption'),/2\/18/);
  await click('.sb-stages a[href*="strong=1"]','#fchip .chip');
  assert.match(await p.innerText('#fchip'),/艾欧尼翁最强/);
  await go('challenge?id=18');
  assert.match(await p.innerText('.ch-caption'),/2\/21/);
  await click('#ch-hero-gear');assert.match(await p.innerText('.ch-caption'),/2\/18/);
  await go('challenge?id=20');
  assert.equal(await p.locator('#ch-hero-gear').count(),0);
  await seed({huntPlan:{heroGear:true,diff:2},accessories:{counts:{},active:false}});
  await widths(['endgame?tab=boss&id=1240','endgame?tab=boss&id=2510','challenge?id=18'],[944,1080,1250,1520]);
  console.log('PASS five bosses, all 55 levels, 80 build trials, equipment limits, actual reaction slots, records by difficulty, elite gates and widths.');
}).catch(e=>{console.error(e);process.exitCode=1});

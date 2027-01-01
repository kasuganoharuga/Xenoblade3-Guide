// Isolated throwaway Edge storage only. Pass the extracted release directory for packaging QA.
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../src/web'),'index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage({viewport:{width:1380,height:855}}),errors=[];
  p.setDefaultTimeout(4500);
  p.on('pageerror',e=>errors.push(e.stack));
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200));});
  const data=()=>p.evaluate(()=>XB3.store.get('accessories',null));
  const load=async hash=>{
    await p.goto(url+hash);
    await p.waitForSelector('#ac-find');
  };
  const seed=async s=>p.evaluate(s=>{XB3.store.set('accessories',s);XB3.render();},s);
  const grade=k=>p.locator('[data-grade="'+k+'"]');
  const row=n=>p.locator('.ac-entry[data-name="'+n+'"]');
  const choose=n=>row(n).locator('.ac-select').click();
  const click=s=>p.locator(s).click();
  const read=n=>p.evaluate(n=>{const a=XB3.accessories;return a.split(a.state(),a.byName.get(n));},n);
  const plan=()=>p.evaluate(()=>['plan','stage','grind','lucky','challenge','list','gemBook'].map(k=>XB3.store.get(k,null)));
  const auditResist=async expected=>{
    const checks=await p.evaluate(()=>{
      const A=XB3.accessories,targets=A.catalog.filter(o=>o.resist?.name===o.n);
      let combos=0,lowerNames=0;
      for(const item of targets){
        const n=item.n,lower=A.catalog.filter(o=>o.group===item.group&&o.n!==n);
        const weaker=Object.fromEntries(lower.map(o=>[o.n,3]));
        lowerNames+=lower.length;
        for(const [lo,mid,hi] of [[0,0,0],[3,1,0],[2,2,2],[5,2,1],[3,6,2],[0,6,5],[2,0,6],[1,1,8]]){
          const total=lo+mid+hi;
          const s={counts:{...weaker,[n]:total},grades:{[n]:{1:lo,2:mid,3:hi}}};
          const a=A.advice(s),r=a.rows.get(n);
          const left=[lo,mid,hi];
          for(const cut of r.cuts)left[cut.star-1]-=cut.qty;
          if(r.sell!==Math.max(total-6,0)||r.keep!==Math.min(6,total)||r.known!==hi||
              r.temporary!==Math.max(0,Math.min(6,total)-hi)||
              left[2]!==Math.min(hi,6)||left[1]!==Math.min(mid,Math.max(0,6-hi))||
              left[0]!==Math.min(lo,Math.max(0,6-mid-hi))||
              lower.some(o=>a.rows.get(o.n).sell!==3)||a.sell!==r.sell+lower.length*3)
            throw Error('resistance split '+JSON.stringify([n,lo,mid,hi,left]));
          combos++;
        }
        const locked=A.advice({counts:{...weaker,[n]:8},locks:{[n]:1,...weaker}});
        if(locked.sell!==0)throw Error('lock '+n);
        const mixed=A.advice({counts:{[n]:8},grades:{[n]:{2:4,3:3}}}).rows.get(n);
        if(mixed.sell!==2||mixed.cuts.length||A.canRecord(mixed))throw Error('mixed pending '+n);
      }
      return [targets.length,combos,lowerNames];
    });
    assert.equal(checks[0],expected);assert.equal(checks[1],expected*8);
    console.log('PASS',checks[0],'resistance goals,',checks[1],'tier mixes,',checks[2],'lower names, locks and pending grades');
  };
  const init={counts:{鲜红头带:7,墨丘利耳环:1,青金头带:2,黄金头带:8,陶瓷内甲:3,混沌存储器:1,破防别针:4,预言发夹:2,熟习首饰:2},active:true,started:true};
  await load('#/accessories');
  await p.evaluate(()=>{XB3.store.set('stage','s5');XB3.store.set('grind',{lv:61});XB3.store.set('gemBook',{made:{斩铁:5}});});
  const before=await plan();
  await auditResist(13);
  await seed(init);
  await p.reload();await p.waitForSelector('#ac-list');
  assert.deepEqual(await data(),init);
  assert.deepEqual(await read('鲜红头带'),{total:7,pending:7,grades:{}});
  assert.equal((await read('墨丘利耳环')).pending,0);
  const checkNames=async()=>{
    assert.match(await p.innerText('#ac-sort'),/按名称/);
    const names=await p.locator('.ac-entry').evaluateAll(rows=>rows.map(r=>r.dataset.name));
    assert.deepEqual(names,[...names].sort((a,b)=>a.localeCompare(b,'zh-CN')));
  };
  assert.match(await p.innerText('#ac-sort'),/常用优先/);
  await click('#ac-sell');
  await checkNames();
  await click('#ac-sort');
  await p.reload();await p.waitForSelector('#ac-sort');
  assert.match(await p.innerText('#ac-sort'),/可卖优先/);
  await click('#ac-sort');await checkNames();
  await click('#ac-book');assert.match(await p.innerText('#ac-sort'),/常用优先/);
  await click('#ac-sell');await p.reload();await p.waitForSelector('#ac-sort');
  await checkNames();assert.deepEqual(await data(),init);
  assert.match(await row('鲜红头带').innerText(),/墨丘利耳环.*可卖 5 件/s);
  assert.match(await row('青金头带').innerText(),/同效果下位饰品/);
  assert.match(await row('破防别针').innerText(),/可卖 1 件/);
  await click('[data-filter="resist"]');
  await checkNames();
  assert.equal(await p.locator('.ac-entry').count(),13);
  assert.equal(await row('破防别针').count(),0);
  await choose('黄金头带');
  assert.match(await row('黄金头带').innerText(),/0 \/ 6 件.*待确认 8 件/s);
  assert.deepEqual(await data(),init);
  await grade(1).locator('[data-delta="1"]').click();
  await grade(3).locator('[data-fill]').click();
  assert.deepEqual(await read('黄金头带'),{total:8,pending:0,grades:{1:1,3:7}});
  assert.match(await p.innerText('.ac-cuts'),/◆ × 1.*◆◆◆ × 1/);
  await click('#ac-sold');
  assert.deepEqual(await read('黄金头带'),{total:6,pending:0,grades:{3:6}});
  await click('#ac-undo');
  assert.deepEqual(await read('黄金头带'),{total:8,pending:0,grades:{1:1,3:7}});
  await choose('陶瓷内甲');
  await grade(2).locator('[data-delta="1"]').click();
  assert.match(await p.innerText('.ac-verdict'),/保留 3 件/);
  assert.equal(await p.locator('#ac-sold').count(),0);
  assert.deepEqual(await read('陶瓷内甲'),{total:3,pending:2,grades:{2:1}});
  await grade(1).locator('[data-fill]').click();
  assert.match(await row('陶瓷内甲').innerText(),/0 \/ 6 件.*暂留 3 件/s);
  assert.match(await p.innerText('#ac-advice'),/暂留同名低档 3 件.*◆◆ × 1、◆ × 2/s);
  await click('[data-action="add"]');
  await grade(3).locator('input').fill('5');await grade(3).locator('input').blur();
  assert.match(await row('陶瓷内甲').innerText(),/5 \/ 6 件.*暂留 1 件.*可卖 2/s);
  assert.match(await p.innerText('.ac-cuts'),/卖出顺序\s+◆ × 2$/);
  await click('#ac-sold');
  assert.deepEqual(await read('陶瓷内甲'),{total:6,pending:0,grades:{2:1,3:5}});
  assert.equal(await p.locator('#ac-sold').count(),0);
  await grade(3).locator('[data-delta="1"]').click();
  assert.match(await p.innerText('.ac-cuts'),/卖出顺序\s+◆◆ × 1$/);
  await click('#ac-sold');
  assert.deepEqual(await read('陶瓷内甲'),{total:6,pending:0,grades:{3:6}});
  await click('#ac-undo');
  assert.deepEqual(await read('陶瓷内甲'),{total:7,pending:0,grades:{2:1,3:6}});
  await click('[data-filter="sell"]');
  await choose('青金头带');
  assert.match(await p.innerText('.ac-verdict'),/可卖 2 件.*留 0 件/);
  assert.match(await p.innerText('#ac-advice'),/黄金头带.*补位/);
  await click('[data-filter="review"]');
  assert.equal(await row('预言发夹').count(),1);
  for(const n of ['混沌存储器','熟习首饰','青金头带','黄金头带','鲜红头带'])assert.equal(await row(n).count(),0);
  console.log('PASS read-only legacy import, 13 resistance targets, exact low-tier deductions, undo and situational list');

  await click('#ac-book');await choose('鲜红头带');
  await grade(3).locator('input').fill('2');
  await grade(3).locator('input').blur();
  await grade(1).locator('[data-fill]').click();
  assert.deepEqual(await read('鲜红头带'),{total:7,pending:0,grades:{1:5,3:2}});
  assert.equal(await grade(1).locator('[data-delta="1"]').isDisabled(),true);
  await grade(1).locator('[data-delta="-1"]').click();
  await grade(2).locator('[data-fill]').click();
  await click('[data-action="add"]');
  await grade(3).locator('[data-delta="1"]').click();
  assert.deepEqual(await read('鲜红头带'),{total:8,pending:0,grades:{1:4,2:1,3:3}});
  const f=row('鲜红头带').locator('input');
  await f.focus();await f.pressSequentially('12');await f.blur();
  assert.deepEqual(await read('鲜红头带'),{total:12,pending:4,grades:{1:4,2:1,3:3}});
  await f.fill('5');await f.blur();
  assert.deepEqual(await read('鲜红头带'),{total:5,pending:0,grades:{1:1,2:1,3:3}});
  await p.reload();await p.waitForSelector('#ac-list');
  assert.deepEqual(await read('鲜红头带'),{total:5,pending:0,grades:{1:1,2:1,3:3}});
  await click('#ac-sell');await choose('鲜红头带');
  await p.selectOption('#ac-cap','4');
  assert.match(await row('鲜红头带').innerText(),/可卖 2 件/);
  await click('#ac-lock');
  assert.equal(await row('鲜红头带').count(),0);
  await click('[data-filter="keep"]');await choose('鲜红头带');
  await click('#ac-lock');await click('[data-filter="sell"]');await choose('鲜红头带');
  await click('#ac-sold');
  assert.deepEqual(await read('鲜红头带'),{total:3,pending:0,grades:{3:3}});
  await click('#ac-undo');
  await click('[data-action="add"]');
  for(const k of [1,2,3]){await grade(k).locator('input').fill('0');await grade(k).locator('input').blur();}
  assert.equal((await read('鲜红头带')).total,0);
  console.log('PASS splitting existing vs. buying, direct entry, total edits, lock, caps, recording, persistence');

  const result=await p.evaluate(()=>{
    const A=XB3.accessories;
    const stock={active:true,counts:{鲜红头带:3,光学头带:1},grades:{鲜红头带:{1:1,3:1},光学头带:{3:1}}};
    const party=Array.from({length:6},(_,i)=>({k:'剑斗士',role:2,driver:i===0,acc:[]}));
    A.assign(party,1,{},stock);
    const rows=party.flatMap(m=>m.acc.map(r=>r.names[0]+r.star));
    const full={counts:Object.fromEntries(A.catalog.map(o=>[o.n,9]))};
    const all=A.advice(full);
    const tests=A.advice({counts:{板形腰带:3,护盾腰带:3,挑战者手套:3,胜利者手套:3,鲜红头带:2,热能头盔:3}});
    return [rows[0],rows.sort(),[...all.rows.values()].filter(r=>r.blocked&&r.amount).length,
      [...all.rows.values()].filter(r=>r.amount>r.total||r.amount+r.keep!==r.total).length,
      tests.sell,A.advice({counts:{野兽面罩:2,迷彩面罩:2}}).rows.get('野兽面罩').sell];
  });
  assert.deepEqual(result,['鲜红头带3',['鲜红头带3','鲜红头带1','鲜红头带0','光学头带3'].sort(),0,0,0,1]);
  await seed(init);await click('#ac-sell');
  for(const width of [960,1024,1170,1280,1440,1800]){
    await p.setViewportSize({width,height:735});
    for(const tab of ['resist','sell','review']){
      await click('[data-filter="'+tab+'"]');
      const overflow=await p.evaluate(()=>[...document.querySelectorAll('#view,.ac-head,.ac-filters,#ac-tabs,.ac-work,.ac-qty,.ac-entry,#ac-info,.ac-effect,.ac-card,.ac-keep,.ac-adjust,.ac-src')].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+2).map(n=>n.className).slice(0,5));
      assert.deepEqual(overflow,[],width+' '+tab);
    }
  }
  assert.deepEqual(await data(),init);
  assert.deepEqual(await plan(),before);
  await load('?story=fr#/accessories');
  assert.equal(await data(),null);
  await auditResist(4);
  await seed({counts:{混沌存储器:7,自动平衡器:8,贤者护符:4}});
  await click('#ac-sell');
  await checkNames();
  assert.equal(await p.locator('[data-filter="review"]').count(),0);
  assert.equal(await p.locator('.ac-entry').count(),0);
  await click('[data-filter="resist"]');
  assert.equal(await p.locator('.ac-entry').count(),4);
  await choose('贤者护符');await grade(3).locator('[data-fill]').click();
  await load('#/accessories');
  assert.deepEqual(await data(),init);assert.deepEqual(await plan(),before);
  assert.deepEqual(errors,[]);
  console.log('PASS grade-aware gear, exclusions, no false upgrades, six widths, campaign and progress isolation');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

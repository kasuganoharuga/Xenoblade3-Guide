// Run under Node with Playwright and Edge. Isolated origin, no live save data.
const assert=require('node:assert/strict'), path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const dir=path.resolve(process.argv[2]||'src/web');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
  const p=await browser.newPage({viewport:{width:960,height:620}});
  p.setDefaultTimeout(7500);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',c=>{if(c.type()==='error')errors.push(c.text().slice(0,120));});
  const home='https://guide.test/index.html';
  await p.route('**/*',async r=>{
    const u=new URL(r.request().url());
    const f=path.resolve(dir,'.'+decodeURIComponent(u.pathname));
    if(u.origin!=='https://guide.test'||!f.startsWith(dir+path.sep)||!fs.existsSync(f)){errors.push(u.href);return r.abort();}
    await r.fulfill({path:f});
  });
  await p.goto(home);
  await p.waitForFunction(()=>document.querySelector('.logo-mark')?.naturalWidth>0);
  const setup=await p.evaluate(()=>{
    const X=XB3,l={};X.setStage('s5');
    for(const g of X.gems)for(const [n,v] of g.levels[4].mats)X.listSetUse(l,X.itemByName(n).k,g.name+'#5',v);
    const first=X.field.level();X.store.set('grind',{lv:45,risk:'hard',goal:'cp',off:{test:1}});
    l['收藏道具/宝珠石◆']={q:1,done:0};
    X.store.set('list',l);
    const i=X.field.index(l);
    let count=0,types=new Set(),problems=[];
    const ctx=X.field.context();
    for(const [id,rows] of i.maps) for(const [k,row] of rows) for(const v of row.points){
      count++;types.add(v.kind);
      const pos=[v.m,v.x,v.z];
      if(v.m!==id||!l[k]||!X.field.inBounds(pos)||!ctx.clear(pos)||v.enemy&&ctx.reason(v.enemy))problems.push(pos);
    }
    const it=X.itemByName('巨蜂的轻薄翅膀◆◆');
    const best=X.field.best(it);
    return {first,count,types:[...types].sort(),problems:problems.length,best:best?.n,items:Object.keys(l).length};
  });
  assert.equal(setup.first,38);
  assert.ok(setup.count>100 && setup.best);
  assert.equal(setup.problems,0);
  assert.deepEqual(setup.types,['cache','field','target']);
  console.log('PASS '+setup.items+' needs, '+setup.count+' source matches including containers');
  await p.click('#nav a[data-match=field]');
  await p.waitForSelector('#field-map');
  await p.selectOption('#field-map','ma11a_01');
  const ready=async id=>p.waitForFunction(n=>XB3._mv?.map?.id===n && XB3._mv?.img && XB3._mv?._drawn?.length,id);
  await ready('ma11a_01');
  assert.equal(await p.inputValue('[data-field-lv]'),'45');
  assert.equal(await p.inputValue('[data-field-risk]'),'0');
  await p.waitForFunction(()=>XB3._mv._drawn?.some(m=>m.count));
  const point=await p.evaluate(()=>{
    const v=XB3._mv, r=v.cv.getBoundingClientRect();
    for(const m of v._drawn.filter(m=>m.count)){
      const x=v.ox+m.px*v.scale,y=v.oy+m.py*v.scale;
      if(y>70 && y<v.H-40 && x>40 && x<v.W-50 && v.pick(x,y)===m)return [x+r.left,y+r.top];
    }
  });
  assert.ok(point);await p.mouse.click(...point);
  await p.waitForFunction(()=>XB3._mv.scale>=0.85);
  await p.click('[data-source="target"]');
  await p.locator('[data-material]').first().click();
  await p.waitForSelector('#field-pop .fp-row');
  assert.ok(await p.evaluate(()=>XB3._mv.focus.kind==='target' && XB3._mv.focus.entries.every(p=>p.enemy.lv[1]<=45)));
  await p.click('[data-cycle="1"]');
  await p.click('[data-source="field"]');
  const mat=await p.locator('[data-material]').first().getAttribute('data-material');
  await p.fill('#field-find',mat.split('/')[1].replace(/◆/g,''));
  assert.ok(await p.locator('[data-material]').count());
  await p.click('#field-full');
  await ready('ma11a_01');
  await p.click('#field-from-map');
  await p.waitForSelector('#field-map');
  assert.equal(await p.inputValue('#field-map'),'ma11a_01');
  await p.click('.field-links a[href="#/list"]');
  await p.check('input[data-k="'+mat+'"]');
  await p.click('.page-hd a[href="#/field"]');
  await p.waitForSelector('#field-map');
  assert.equal(await p.inputValue('#field-map'),'ma11a_01');
  assert.equal(await p.locator('[data-material="'+mat+'"]').count(),0);
  await p.selectOption('[data-field-risk]','-3');
  await p.fill('[data-field-lv]','49');await p.press('[data-field-lv]','Enter');
  await p.waitForFunction(()=>XB3.field.level()===49 && XB3.field.context().cap===46);
  assert.deepEqual(await p.evaluate(()=>XB3.store.get('grind')),{lv:49,risk:'hard',goal:'cp',off:{test:1}});
  await p.click('#nav a[data-match=grind]');
  assert.equal(await p.inputValue('#glv'),'49');
  await p.fill('#glv','45');await p.press('#glv','Tab');
  await p.goto(home+'#/field');
  await p.selectOption('[data-field-risk]','0');
  await p.goto(home+'#/item/'+encodeURIComponent('收藏道具/巨蜂的轻薄翅膀◆◆'));
  assert.equal(await p.innerText('.drow.on b'),setup.best);
  assert.equal(await p.inputValue('[data-field-lv]'),'45');
  assert.equal(await p.locator('.drow:first-child.on').count(),1);
  await p.fill('[data-field-lv]','1'); await p.press('[data-field-lv]','Enter');
  await p.waitForFunction(()=>XB3.field.level()===1);
  assert.equal(await p.locator('.drow.on').count(),0);
  assert.match(await p.innerText('.field-rec'),/没有适合/);
  console.log('PASS map switching, clustering, focus, hidden checked items, level sync, no risky fallback');
  let maps=0, blanks=0, patches=0;
  for (const fr of [false,true]){
    await p.goto(home+(fr?'?story=fr':'')+'#/field');
    await p.waitForSelector('#field-map');
    const ids=await p.evaluate(()=>XB3.maps.map(m=>m.id));
    if(fr){
      assert.deepEqual(ids,['ma40a_01']);
      assert.equal(await p.locator('[data-material]').count(),0);
      await p.fill('[data-field-lv]','32');await p.press('[data-field-lv]','Enter');
      await p.waitForFunction(()=>XB3.field.level()===32);
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('xb3:grind')).lv),99);
    }
    for(const id of ids){
      await p.selectOption('#field-map',id);
      await p.waitForFunction(id=>XB3._mv.map.id===id && !!XB3._mv.img,id);
      const check=await p.evaluate(()=>{
        const X=XB3,v=X._mv,m=v.map,mask=X.terrain.masks[m.id],c=v.img.getContext('2d',{willReadFrequently:true});
        let blank=0,contamination=0,restored=0;
        for(let y=0;y<m.h/256;y++)for(let x=0;x<m.w/256;x++){
          if(mask[y][x]!=='.') continue;
          blank++;
          const d=c.getImageData(x*256,y*256,256,256).data;
          for(let i=0;i<d.length;i+=4)if(d[i]!==14||d[i+1]!==20||d[i+2]!==34){contamination++;break;}
        }
        for(const key of X.terrain.patches[m.id]||[]){
          const x=(+key.slice(0,2)-m.tx)*256,y=(+key.slice(2)-m.ty)*256;
          if(c.getImageData(x,y,256,256).data.some((v,i)=>!(i%4)&&v>70))restored++;
        }
        return {blank,contamination,restored,overflow:document.querySelector('#main').scrollWidth-document.querySelector('#main').clientWidth};
      });
      assert.equal(check.contamination,0,id);assert.equal(check.overflow,0,id);
      maps++;blanks+=check.blank;patches+=check.restored;
    }
    const ok=await p.evaluate(()=>{
      const X=XB3;
      for(const lv of [1,20,38,50,75,99]){
        X.store.set('grind',{lv});
        const ctx=X.field.context();
        for(const it of X.items.filter(i=>i.d)){
          const r=X.field.drops(it), b=X.field.best(it);
          if(!b)continue;
          if(b.block||!b.pts.length||b.uq||b.lv[1]>lv||r.some(d=>!d.block&&d.dist<b.dist)||b.pts.some(p=>!ctx.clear([p.m,p.x,p.z])))return [lv,it.k];
        }
      }
      return true;
    });
    assert.equal(ok,true);
  }
  assert.equal(maps,23);assert.equal(patches,20);assert.deepEqual(errors,[]);
  console.log('PASS '+maps+' maps, '+blanks+' excluded tiles, '+patches+' restored tiles, 6 levels and both campaigns');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

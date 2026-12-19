// Offline browser regression tests. Requires Node, Playwright and Edge on Windows.
// node tools/verify-guide.cjs [directory containing index.html]
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const url = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '../src/web'), 'index.html')).href;

(async () => {
  const browser = await chromium.launch({channel:'msedge', headless:true});
  try {
    const p = await browser.newPage({viewport: {width:1280, height:810}});
    const failures = [];
    p.on('pageerror',e=>failures.push(e.stack));
    p.on('console',c=>{if(c.type()==='error') failures.push(c.text().slice(0,200));});
    p.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED')) failures.push(r.url());});
    p.setDefaultTimeout(4000);
    const goto = async route => {
      await p.evaluate(hash=>{location.hash=hash;},'#/'+route);
      await p.waitForFunction(key=>document.querySelector('#view')?.classList.contains('pg-'+key),route.split(/[/?]/)[0]||'home');
      assert.equal(await p.locator('#view .err').count(), 0, route);
    };
    await p.goto(url);
    await p.locator('#boot.off').waitFor({state:'attached'});
    const base = await p.evaluate(()=>{
      const X=XB3;
      return [X.classes.length,X.awake.rows.length,Object.keys(X.awake.byClass).length,
        X.unique.length,X.maps.length,X.chara.length,X.search('马修').length,X.search('龙鹰的魔角').length,
        X.items.filter(it=>it.fr||it.d?.some(d=>d[5])).length, X.items.flatMap(it=>it.d||[]).filter(d=>d[1].some(ref=>!X.enemyOf(ref))).length];
    });
    assert.deepEqual(base,[28,27,28,125,22,28,0,0,0,0]);
    // Construction tests use only this isolated Playwright profile.
    await goto('tor');
    assert.equal(await p.innerText('#tor-count'),'0 / 10');
    const ingredients = await p.evaluate(()=>{
      const X=XB3, rows=Object.values(X.torParts).flat(), keys=new Set(rows.flatMap(r=>r[2].map(a=>a[0])));
      return [rows.length,keys.size,[...keys].every(k=>X.idx.item[k] && !X.idx.item[k].fr),
        X.search('托尔库').some(hit=>hit.h==='#/tor'),X.search('礁岩链条')[0].h];
    });
    assert.deepEqual(ingredients,[64,160,true,true,'#/tor?phase=5']);
    const recipeCheck=await p.evaluate(()=>{
      const issues=[];
      for(const r of ['1','2','3','4','5','6','7','8','9a','9b','10']){
        history.replaceState(history.state,'','#/tor?phase='+parseInt(r)+(r==='9b'?'&round=2':''));
        XB3.render();
        if(!document.querySelector('.tor-guide')) issues.push(r);
        if(!XB3.torParts[r]) continue;
        for(const qty of [0,5,35,99,100]){
          const base=document.querySelector('#tor-base');
          base.value=qty; base.dispatchEvent(new Event('change'));
          for(const plan of ['units','rare']){
            document.querySelector('[data-plan="'+plan+'"]').click();
            const counts=XB3.store.get('tor').rounds[r].counts;
            const got=counts.reduce((n,q,i)=>n+q*XB3.torParts[r][i][1],0);
            if(got+qty<100 || (qty===100 && got))issues.push([r,qty,plan,got]);
          }
        }
      }
      XB3.store.set('tor',{done:0,rounds:{}});
      return issues;
    });
    assert.deepEqual(recipeCheck,[]);
    await p.click('.tor-top a[href="#/tor?phase=4"]');
    await p.waitForSelector('#tor-row-0');
    assert.match(await p.innerText('#tor-done'),/完成至第 4 阶段/);
    await p.click('#tor-done');
    await p.reload();
    assert.equal(await p.innerText('#tor-count'),'4 / 10');
    assert.match(await p.innerText('.tor-guide'),/第 5 阶段.*查清真正的犯人/);
    await p.click('.tor-guide a[href^="#/quests"]');
    await p.waitForSelector('.qrow.on');
    assert.match(await p.innerText('.qrow.on'),/真正的犯人/);
    await p.click('.qd a[href="#/tor?phase=5"]');
    await p.waitForSelector('#tor-base');
    await p.evaluate(()=>XB3.store.set('list',{'收藏道具/蓝色链条◆◆':{q:2,done:0,src:{'q:保留':2}}}));
    await p.click('[data-plan="units"]');
    assert.match(await p.innerText('#tor-needs'),/礁岩链条 × 4[\s\S]*12 件/);
    await p.click('#tor-add');
    assert.equal(await p.isDisabled('#tor-add'),true);
    const blue=()=>p.evaluate(()=>XB3.store.get('list',{})['收藏道具/蓝色链条◆◆'].q);
    assert.equal(await blue(),10);
    await p.click('#tor-row-0 [data-delta="-1"]');
    assert.match(await p.innerText('#tor-sum'),/还差 10%/);
    await p.click('#tor-add');
    assert.equal(await blue(),8);
    await p.click('[data-plan="rare"]');
    assert.match(await p.innerText('#tor-needs'),/净海齿轮 × 7/);
    await p.click('#tor-add');
    assert.equal(await blue(),2);
    await p.click('#tor-remove');
    assert.equal(await p.evaluate(()=>Object.keys(XB3.store.get('list')).length),1);
    await p.fill('#tor-base','70');
    await p.click('[data-plan="units"]');
    assert.match(await p.innerText('#tor-needs'),/礁岩链条 × 1/);
    await p.click('#tor-add');
    assert.equal(await blue(),4);
    await p.click('#tor-done');
    assert.equal(await blue(),2);
    assert.equal(await p.innerText('#tor-count'),'5 / 10');
    assert.deepEqual(await p.evaluate(()=>[XB3.awake.count(XB3.plan.load()),XB3.store.get('qdone',{})]),[0,{}]);
    await p.click('.tor-top a[href="#/tor?phase=5"]');
    await p.waitForSelector('.tor-archive');
    await p.click('#tor-done');
    assert.equal(await p.inputValue('#tor-base'),'70');
    await p.click('.tor-top a[href="#/tor?phase=9"]');
    await p.waitForSelector('.tor-rounds');
    await p.click('[data-plan="units"]');
    await p.click('#tor-add');
    await p.click('.tor-rounds a:last-child');
    await p.waitForSelector('.tor-rounds a:last-child.gold');
    assert.match(await p.innerText('#tor-sum'),/还差 100%/);
    await p.click('[data-plan="units"]');
    await p.click('#tor-add');
    await p.reload();
    assert.match(await p.innerText('#tor-needs'),/曲面电晶体 × 4/);
    await p.click('#tor-remove');
    await p.click('.tor-rounds a:first-child');
    await p.waitForSelector('.tor-rounds a:first-child.gold');
    assert.equal(await p.isDisabled('#tor-add'),true);
    await p.click('#tor-remove');
    assert.equal(await p.evaluate(()=>Object.keys(XB3.store.get('list')).length),1);
    console.log('PASS construction: 10 stages, 64 recipes, 160 ingredients, 90 suggestions, separate rounds, quota and quest state');
    // Old plan including a single-sided shared event and an exact rank above the cap.
    await p.evaluate(()=>{
      const X=XB3, s=X.plan.load();
      s.team['守卫指挥官']=1; s.rk['守卫指挥官']={兰兹:10}; s.wake['武翔士']=1;
      s.rk['武翔士']={弥央:16}; s.team['武翔士']=1; s.team['星辉士']=1; s.rk['星辉士']={优妮:10}; s.pin['优妮']='医护铳兵';
      X.store.set('plan',s); X.setStage('s5');
      X.store.set('list',{'崭新的未来/收藏道具/修枝木◆':{q:3},'收藏道具/兔妖的肉◆':{q:6}});
    });
    await goto('builds');
    assert.equal(await p.locator('[data-wake="武翔士"]').textContent(),'20');
    await goto('awakening');
    assert.ok(await p.isChecked('[data-aw="闪光击剑士"]'));
    assert.equal(await p.locator('[data-aw="命巫女"]').count(),0);
    await p.click('#aw-max');
    assert.equal(await p.locator('.aw-entry').count(),1);
    assert.equal(await p.locator('#aw-max strong').innerText().then(parseFloat),1);
    await p.fill('#aw-text','武翔士');
    assert.equal(await p.locator('#aw-max strong').innerText().then(parseFloat),0);
    await p.fill('#aw-text',''); await p.click('#aw-max');
    await p.click('[data-expand="守卫指挥官"]');
    assert.match(await p.innerText('.aw-pre'),/待核对/);
    await p.click('.aw-pre a');
    await p.waitForSelector('.qrow.on');
    await p.check('.qrow.on [data-ck]');
    await p.goBack();
    await p.waitForSelector('.aw-pre');
    assert.match(await p.innerText('.aw-pre'),/已完成/);
    await p.check('[data-aw="守卫指挥官"]');
    assert.match(await p.innerText('.aw-entry.expanded'),/上限 20/);
    await goto('builds');
    assert.equal(await p.locator('[data-wake="守卫指挥官"]').textContent(),'20');
    await p.click('[data-person=兰兹]');
    const sel='#pl-rk [data-rk="守卫指挥官|兰兹"]';
    assert.equal(await p.inputValue(sel),'10');
    await p.selectOption(sel,'17');
    await p.click('[data-wake="守卫指挥官"]');
    assert.equal(await p.inputValue(sel),'10');
    assert.equal(await p.evaluate(()=>XB3.plan.load().rk['守卫指挥官']['兰兹']),17);
    await goto('chara/泽恩');
    assert.equal(await p.isChecked('.aw-inline input'),false);
    await p.check('.aw-inline input');
    await goto('class/守卫指挥官');
    assert.equal(await p.isChecked('.aw-inline input'),true);
    await goto('builds');
    assert.equal(await p.inputValue(sel),'17');
    assert.equal(await p.evaluate(()=>XB3.plan.load().pin['优妮']),'医护铳兵');
    await goto('awakening?k=武翔士');
    await p.uncheck('[data-aw="闪光击剑士"]');
    assert.deepEqual(await p.evaluate(()=>['武翔士','闪光击剑士'].map(k=>XB3.plan.cap(XB3.plan.load(),k))),[10,10]);
    await p.check('[data-aw="闪光击剑士"]');
    await p.reload();
    assert.deepEqual(await p.evaluate(()=>['武翔士','闪光击剑士'].map(k=>XB3.plan.cap(XB3.plan.load(),k))),[20,20]);
    assert.equal(await p.evaluate(()=>XB3.plan.load().rk['武翔士']['弥央']),16);
    await p.fill('#aw-text','神南火');
    assert.equal(await p.locator('.aw-entry').count(),1);
    await p.fill('#aw-text','');
    await p.click('[data-st="todo"]');
    const before=await p.locator('.aw-entry').count();
    await p.click('[data-aw="战地医护员"]');
    assert.equal(await p.locator('.aw-entry').count(),before-1);
    await p.click('[data-st="all"]');
    await p.click('[data-expand="战地医护员"]');
    await p.click('.aw-detail a[href*="#/map/"]');
    await p.waitForSelector('.pg-map #fchip button');
    assert.match(await p.innerText('#fchip'),/我是机械师/);
    await p.click('#fx');
    assert.equal(await p.innerText('#fchip'),'');
    await p.goBack();
    await p.waitForSelector('.aw-entry.expanded');
    assert.match(await p.innerText('.expanded'),/托尔库/);
    console.log('PASS old ranks, prerequisites, bidirectional changes, paired unlock, map and history');
    await p.evaluate(()=>{XB3.setStage('s7');});
    await goto('quests');
    assert.equal(await p.evaluate(()=>XB3.chapter()),7);
    await goto('builds/s7');
    await p.check('#finishStory');
    assert.equal(await p.evaluate(()=>XB3.chapter()),8);
    await goto('awakening');
    const all=await p.evaluate(()=>{
      const X=XB3, keys=Object.keys(X.awake.byClass);
      for(const el of document.querySelectorAll('[data-aw]')) {
        const ck=document.querySelector('[data-aw="'+el.dataset.aw+'"]');
        if(!ck.checked) ck.click();
      }
      const s=X.plan.load();
      return [X.awake.count(s),keys.filter(k=>s.team[k]&&s.wake[k]).length,
        X.awake.rows.every(w=>w.points.length&&w.points.every(p=>X.idx.map[p.m])&&(!w.pre||X.idx.quest[w.pre])),
        X.awake.rows.every(w=>X.search(w.name).some(hit=>hit.t==='觉醒'))];
    });
    assert.deepEqual(all,[27,28,true,true]);
    await goto('builds');
    assert.equal(await p.locator('#pl-rk .pl-cap.on').count(),28);
    await goto('list');
    assert.equal(await p.locator('[data-q]').count(),1);
    p.once('dialog',d=>d.accept());
    await p.click('#clr');
    await p.waitForSelector('.pg-list .empty');
    await p.click('.story-switch a:last-child');
    await p.waitForSelector('html.future #boot.off',{state:'attached'});
    const future=await p.evaluate(()=>{
      const X=XB3; return [X.maps.length,X.chara.length,X.unique.length,X.classes.length,X.frcollect.length,
        X.search('我是机械师').length,X.search('泽恩').length,X.search('龙鹰的魔角').length,
        X.idx.frCls['武术家'].hero.name, X.enemies.length,X.frcollect.every(f=>!!X.idx.item[f.href]),
        X.items.flatMap(it=>it.d||[]).every(d=>d[1].every(ref=>X.enemyOf(ref)))];
    });
    assert.equal(await p.evaluate(()=>!!XB3.tor || !!XB3.pages.tor || XB3.search('礁岩链条').length>0 || !!document.querySelector('#tor-count')),false);
    assert.deepEqual(future,[1,7,30,7,89,0,0,3,'马修',304,true,true]);
    await goto('list');
    assert.equal(await p.inputValue('[data-q]'),'3');
    await goto('item/'+encodeURIComponent('收藏道具/兔妖的肉◆'));
    await p.fill('#qty','7'); await p.click('#add');
    await goto('collect');
    await p.locator('#ct input').first().check();
    await goto('unique');
    await p.locator('[data-u]').first().check();
    await goto('map');
    assert.equal(await p.locator('.map-list button').count(),1);
    await p.click('.story-switch a:first-child');
    await p.waitForSelector('html:not(.future) #boot.off',{state:'attached'});
    await goto('list');
    assert.equal(await p.locator('[data-q]').count(),0);
    await goto('unique');
    assert.equal(await p.locator('[data-u]:checked').count(),0);
    await goto('collect');
    assert.equal(await p.locator('#ct input:checked').count(),0);
    assert.equal(await p.evaluate(()=>XB3.awake.count(XB3.plan.load())),27);
    console.log('PASS all 27 events / 28 caps, chapter gates, split campaigns and legacy lists');
    for(const fr of [false,true]){
      await p.goto(url+(fr?'?story=fr':''));
      await p.setViewportSize({width:960,height:620});
      const issues=await p.evaluate(()=>{
        const X=XB3, issues=[];
        const routes=[...Object.keys(X.pages).filter(k=>!['class','item','enemy'].includes(k)),
          ...X.classes.map(c=>'class/'+encodeURIComponent(c.name)),...X.chara.map(c=>'chara/'+encodeURIComponent(c.name)),
          ...X.builds.stages.map(st=>'builds/'+st.id), 'item/'+encodeURIComponent(X.items[0].k),'enemy/'+X.enemies[0].i];
        if(!X.fr)routes.push('awakening?k=战地医护员','quests?k=新发明','buffs','grind','builds','awakening?k=武翔士');
        for(const r of routes){
          history.replaceState(history.state,'','#/'+r);X.render();
          const view=document.querySelector('#view');
          if(view.querySelector('.err')||!view.innerText||/找不到角色|找不到职阶|找不到怪物|找不到素材/.test(view.innerText.slice(0,50)))issues.push([r,view.innerText.slice(0,50)]);
          if(!X.fr && /森托姆尼亚|崭新的未来|马修|蒙纳多剑士/.test(view.innerText))issues.push([r,'unexpected DLC data']);
          if(X.fr && [...view.querySelectorAll('a[href^="#/"]')].some(a=>!X.pages[a.getAttribute('href').split(/[/?]/)[1]||'home']))issues.push([r,'bad link']);
        }
        return {issues,checked:routes.length};
      });
      assert.deepEqual(issues.issues,[]);
      console.log('PASS '+issues.checked+' '+(fr?'DLC':'main')+' route checks');
    }
    assert.deepEqual(failures,[]);
    console.log('PASS no page or request errors');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

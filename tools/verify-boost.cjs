// Offline fixtures in an isolated browser profile. No WebView2 user data.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const url = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname,'../src/web'),'index.html')).href;

(async () => {
  const browser = await chromium.launch({channel:'msedge',headless:true});
  try {
    const p = await browser.newPage({viewport:{width:1360,height:860}});
    const errors = [];
    p.on('pageerror',e=>errors.push(e.stack));
    p.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,200));});
    p.setDefaultTimeout(6000);
    await p.goto(url+'#/builds');
    await p.waitForSelector('#pl-boost .boost-person');
    const solve = () => p.evaluate(()=>XB3.planSolve());
    const saved = () => p.evaluate(()=>XB3.plan.load());
    const set = async (ranks, wake=[], extra={}) => {
      await p.evaluate(({ranks,wake,extra})=>{
        const X=XB3;
        const keyed = names => Object.fromEntries(names.map(k=>[k,1]));
        // Isolate the original class-only objectives from optional combat swaps.
        const plan = {combo:'off',team:keyed(Object.keys(ranks)),wake:keyed(wake),rk:{},...extra};
        for(const [k,list] of Object.entries(ranks))
          plan.rk[k]=Object.fromEntries(X.MAIN6.map((w,i)=>[w,list[i]]));
        X.store.set('plan',plan);
        X.render();
      },{ranks,wake,extra});
      assert.equal(await p.locator('#view .err').count(),0);
      return solve();
    };
    const none = async () => {
      assert.equal(await p.innerText('#pl-boost .boost-none'),'暂无');
      assert.equal(await p.locator('#boost-done, .boost-target, .chosen.boost-person').count(),0);
    };
    const ten = Array(6).fill(10), max = Array(6).fill(20);
    assert.equal(await p.locator('.boost-person').count(),6);
    await none();
    const empty=await set({});
    assert.equal(empty.stage.total,0);
    await none();
    await set({剑斗士:ten});
    await none();
    assert.match(await p.innerText('#pl-boost'),/觉醒后/);
    await set({剑斗士:[3,10,10,10,10,10]});
    await none();
    let r=await set({剑斗士:[0,10,10,10,10,10],疾风士:max},['疾风士']);
    await none();
    assert.match(await p.innerText('#pl-boost'),/诺亚.*先解锁/);
    assert.equal(r.stage.goal,10);
    assert.equal(r.stage.people[0].score,20);
    assert.equal(r.stage.total,30);
    assert.equal(r.stage.median,30);
    assert.equal(r.main.learnN,0);
    assert.ok(r.main.mem[0].ul.some(u=>u.k==='剑斗士'));
    // A level 15 class kept by the old plan must no longer outrank a level 2 class.
    const ranks = {剑斗士:[15,10,10,10,10,10],破碎士:[2,10,10,10,10,10],疾风士:ten};
    const prep = {cur:{诺亚:'剑斗士'},mode:'keep'};
    r=await set(ranks,['剑斗士','破碎士'],prep);
    // R15 counts in full even while someone is below R10. The actual gap
    // is only three, though the unfinished class is eight ranks below ten.
    assert.equal(r.stage.goal,10);
    assert.equal(r.stage.people[0].done,2);
    assert.equal(r.stage.people[0].score,27);
    assert.equal(r.stage.total,50);
    assert.equal(r.stage.median,30);
    assert.equal(r.stage.people[0].gap,3);
    await none();
    assert.match(await p.innerText('.boost-rule'),/总等级.*11～20.*中位数 30 级/);
    assert.equal(await p.locator('.boost-name strong').first().textContent(),'27 / 50');
    assert.equal(await p.locator('.boost-track i').first().evaluate(el=>el.style.width),'54%');
    assert.equal(r.main.mem[0].k,'破碎士');
    // Ranks above ten must affect the median and re-enable an eligible boost.
    r=await set({...ranks,剑斗士:Array(6).fill(15)},['剑斗士','破碎士'],prep);
    assert.deepEqual(r.stage.boost,{w:'诺亚',k:'破碎士',r:2,apt:'D',goal:10,gap:8});
    assert.equal(r.stage.median,35);
    await p.selectOption('#pl-rk [data-rk="剑斗士|诺亚"]','16');
    assert.equal((await solve()).stage.people[0].score,28);
    await none();
    await p.selectOption('#pl-rk [data-rk="剑斗士|诺亚"]','15');
    assert.equal((await solve()).stage.boost.gap,8);
    for(const party of [r.main,r.fill]) {
      assert.equal(party.learnN,1);
      assert.equal(party.mem[0].k,'破碎士');
      assert.ok(party.mem.slice(1).every(m=>!m.learn));
    }
    assert.equal(await p.locator('.boost-person.chosen').count(),1);
    for (const width of [960,1280,1360,1920]) {
      await p.setViewportSize({width,height:790});
      assert.ok(await p.evaluate(()=>[...document.querySelectorAll('#pl-boost,.boost-person,.boost-name,.boost-meta,.boost-advice')].every(n=>n.scrollWidth<=n.clientWidth+1)),width);
    }
    await p.click('#boost-find');
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.rk),'破碎士|诺亚');
    await p.click('#pl-res [data-k="full"]');
    assert.equal((await solve()).main.mem[0].k,'破碎士');
    assert.equal(await p.locator('[data-max]').count(),1);
    await p.click('[data-max="破碎士|诺亚"]');
    assert.equal((await saved()).rk.破碎士.诺亚,10);
    assert.equal((await solve()).stage.goal,20);
    assert.equal((await saved()).rk.剑斗士.诺亚,15);
    // A low total can now coexist with all R10 milestones completed.
    r=await set({剑斗士:[10,9,10,10,10,10],疾风士:[10,20,20,20,20,20]},['疾风士']);
    await none();
    assert.equal(r.stage.people[0].gap,10);
    assert.match(await p.innerText('.boost-advice'),/诺亚.*已达到当前阶段目标/);
    assert.doesNotMatch(await p.innerText('.boost-advice'),/请先解锁/);
    r=await set({剑斗士:[10,1,10,10,10,10],疾风士:[10,20,20,20,20,20]},['疾风士']);
    assert.equal(r.stage.boost.w,'弥央');
    assert.equal(r.stage.boost.goal,10);
    // One recommendation, low aptitude before a faster class. Respect unlearned and inactive classes.
    r=await set({剑斗士:[1,10,10,10,10,10],破碎士:[5,10,10,10,10,10],疾风士:[0,10,10,10,10,10],医护铳兵:[0,0,0,0,0,0]},
      ['破碎士'],{team:{剑斗士:1,破碎士:1,疾风士:1},pin:{诺亚:'破碎士',弥央:'疾风士'}});
    assert.equal(r.stage.count,3);
    assert.equal(r.stage.total,40);
    assert.equal(r.stage.people[0].score,6);
    assert.equal(r.stage.boost.k,'破碎士');
    const before=await saved();
    await p.click('#boost-done');
    const after=await saved();
    assert.deepEqual(after,{...before,rk:{...before.rk,破碎士:{...before.rk.破碎士,诺亚:10}},pin:{弥央:'疾风士'}});
    assert.equal((await solve()).stage.boost.k,'剑斗士');
    await p.click('#boost-undo');
    assert.deepEqual(await saved(),before);
    // Last missing first tier -> awakened only. Cancelling wake keeps previous actual rank.
    r=await set({剑斗士:[1,20,20,20,20,20],疾风士:ten},['剑斗士']);
    assert.equal(r.stage.boost.goal,10);
    assert.equal(r.stage.people[0].score,11);
    assert.equal(r.stage.median,30);
    assert.equal(r.stage.boost.gap,19);
    await p.click('#boost-done');
    r=await solve();
    assert.equal(r.stage.count,1);
    assert.equal(r.stage.total,30);
    assert.equal(r.stage.people[0].score,20);
    assert.equal(r.stage.median,30);
    assert.equal(await p.locator('.boost-name strong').first().textContent(),'20 / 30');
    assert.equal(r.stage.goal,20);
    assert.equal(r.stage.boost.goal,20);
    assert.equal(r.stage.boost.r,10);
    assert.equal(r.stage.boost.gap,10);
    assert.equal(r.main.learnN,1);
    await p.click('#boost-undo');
    assert.equal((await solve()).stage.goal,10);
    assert.equal((await saved()).rk.剑斗士.诺亚,1);
    await p.click('#boost-done');
    await p.click('#boost-done');
    await none();
    assert.equal((await solve()).main.learnN,0);
    assert.equal((await saved()).rk.剑斗士.诺亚,20);
    await p.reload();
    await p.waitForSelector('.boost-none');
    await p.click('[data-wake="剑斗士"]');
    assert.equal((await solve()).stage.goal,10);
    assert.equal((await solve()).stage.total,20);
    assert.equal((await solve()).stage.people[0].score,20);
    assert.equal((await saved()).rk.剑斗士.诺亚,20);
    await p.click('[data-wake="剑斗士"]');
    assert.equal((await solve()).stage.goal,20);
    await p.click('[data-team="战术士"]');
    assert.equal((await solve()).stage.goal,10);
    assert.equal((await solve()).main.learnN,0);
    await p.click('[data-person=优妮]');
    await p.selectOption('#pl-rk [data-rk="战术士|优妮"]','1');
    assert.equal((await solve()).main.learnN,1);
    await p.click('[data-team="战术士"]');
    assert.equal((await solve()).stage.goal,20);
    await p.click('[data-person=诺亚]');
    // Half-level medians, tied laggards and linked awakenings.
    r=await set({剑斗士:[1,1,9,10,10,10]});
    assert.equal(r.stage.median,9.5);
    assert.equal(r.stage.boost.w,'诺亚');
    assert.equal(await p.locator('#pl-rk .boost-target').count(),1);
    r=await set({武翔士:[11,20,20,20,20,20],闪光击剑士:max,疾风士:ten},['闪光击剑士']);
    assert.equal(r.stage.count,2);
    assert.equal(r.stage.total,50);
    assert.equal(r.stage.people[0].score,41);
    assert.equal(r.stage.median,50);
    assert.equal(r.stage.boost.k,'武翔士');
    assert.equal(r.stage.boost.goal,20);
    await p.click('[data-max="武翔士|诺亚"]');
    assert.equal((await saved()).rk.武翔士.诺亚,20);
    await none();
    await p.evaluate(()=>{location.hash='#/grind';});
    await p.waitForSelector('#gplan');
    assert.match((await p.innerText('#gplan')).replace(/\s+/g,' '),/20 级目标.*0\/6 人在练级/);
    await p.evaluate(()=>{location.hash='#/builds';});
    await p.waitForSelector('#pl-boost');
    // Mixed targets in one party. The only unfilled role is covered by the
    // locked hero. Both first-tier healers have an available awakened class.
    const mixed = {
      幻弓士:[10,9,10,10,10,10], 攻骑士:ten,
      孤独流浪者:[10,6,10,7,10,6], 失落尖兵:[10,2,10,10,1,1],
      医护铳兵:[10,10,15,10,10,12], 宝石巧匠:[1,10,5,3,1,10], 星辉士:[1,1,1,1,10,1]
    };
    const full = {mode:'full',pin:{hero:'新名'},cur:{优妮:'医护铳兵',圣奈:'孤独流浪者'}};
    r=await set(mixed,['医护铳兵'],full);
    for(const team of [r.main,r.fill]) {
      assert.equal(team.variety,6);
      assert.equal(team.learnN,6);
      assert.equal(team.dT,0);
      assert.equal(team.hero.n,'新名');
      assert.deepEqual(team.mem.map(m=>m.goal),[10,10,20,10,10,10]);
      assert.equal(team.mem[0].k,'宝石巧匠');
      assert.equal(team.mem[2].from,'宝石巧匠');
      assert.equal(team.mem[2].k,'医护铳兵');
      assert.equal(team.mem[2].rk,15);
    }
    assert.equal(r.stage.goal,10);
    assert.equal(r.stage.boost,null);
    assert.equal(await p.locator('.pm-flex').count(),1);
    assert.match(await p.innerText('.pm-flex'),/宝石巧匠.*20 级/);
    assert.equal(await p.locator('[data-max]').filter({hasText:'记到 10 级'}).count(),5);
    const record='[data-max="医护铳兵|优妮"]';
    assert.equal(await p.innerText(record),'记到 20 级');
    await p.click('#pl-adopt');
    assert.equal((await solve()).main.variety,6);
    await p.click('[data-pin="优妮"]');
    await p.click('[data-person=优妮]');
    await p.selectOption('#pl-rk [data-rk="医护铳兵|优妮"]','16');
    assert.equal((await saved()).pin.优妮,'医护铳兵');
    await p.click(record);
    assert.equal((await saved()).rk.医护铳兵.优妮,20);
    assert.equal((await saved()).pin.优妮,undefined);
    assert.equal((await saved()).pin.hero,'新名');
    assert.equal((await solve()).stage.goal,10);
    assert.equal((await solve()).main.variety,6);
    r=await set(mixed,[],full);
    assert.equal(r.main.variety,5);
    assert.equal(await p.locator('.pm-flex').count(),0);
    const duplicate={mode:'keep',cur:{诺亚:'宝石巧匠',优妮:'宝石巧匠',弥央:'幻弓士',泰恩:'孤独流浪者',兰兹:'失落尖兵',圣奈:'星辉士'},pin:{hero:'新名'}};
    r=await set(mixed,['医护铳兵'],duplicate);
    assert.equal(r.main.variety,6);
    assert.equal(r.main.mem.filter(m=>m.goal===20).length,1);
    assert.equal(r.main.mem.find(m=>m.goal===20).k,'医护铳兵');
    r=await set(mixed,['医护铳兵'],{...duplicate,pin:{...duplicate.pin,优妮:'宝石巧匠'}});
    assert.equal(r.main.mem[0].k,'医护铳兵');
    assert.equal(r.main.mem[2].k,'宝石巧匠');
    r=await set(mixed,['医护铳兵'],{...duplicate,pin:{...duplicate.pin,优妮:'宝石巧匠',诺亚:'宝石巧匠'}});
    assert.equal(r.main.variety,5);
    assert.ok(r.main.mem.every(m=>m.goal===10));
    // An unused under-10 class wins over the higher-tier class, even if the
    // latter has better aptitude. No replacement with capped/unlearned ranks.
    r=await set({...mixed,战术士:[10,10,1,10,10,10]},['医护铳兵'],duplicate);
    assert.equal(r.main.variety,6);
    assert.ok(r.main.mem.every(m=>m.goal===10));
    assert.equal(r.main.mem[2].k,'战术士');
    r=await set({...mixed,医护铳兵:[20,10,0,10,10,10]},['医护铳兵'],duplicate);
    assert.equal(r.main.variety,5);
    assert.ok(r.main.mem.every(m=>m.goal===10));
    // Two duplicates competing for the only free awakened class.
    r=await set({...mixed,星辉士:ten},['医护铳兵'],duplicate);
    assert.equal(r.main.mem.filter(m=>m.k==='医护铳兵').length,1);
    assert.equal(r.main.variety,5);
    // Without repeats the planner will not replace a lower rank with an
    // awakened class. Keep the boost suggestion in the 10 tier even if a
    // flex pick is on the team.
    r=await set({...mixed,战术士:[10,10,1,10,10,10]},['医护铳兵'],full);
    assert.equal(r.main.variety,6);
    assert.ok(r.main.mem.every(m=>m.goal===10));
    const near={...mixed,剑斗士:[10,10,1,10,10,10],破碎士:[10,10,1,10,10,10]};
    r=await set(near,['医护铳兵'],duplicate);
    assert.equal(r.stage.people[2].gap,7.5);
    await none();
    r=await set({...near,宝石巧匠:[1,10,4,3,1,10]},['医护铳兵'],duplicate);
    assert.equal(r.stage.boost.gap,8.5);
    assert.equal(r.stage.boost.goal,10);
    assert.equal(r.stage.boost.w,'优妮');
    await p.click('#boost-done');
    assert.equal((await saved()).rk[r.stage.boost.k].优妮,10);
    assert.equal((await saved()).rk.医护铳兵.优妮,15);
    // Large candidate pool and a single repeated class in all six slots.
    const extreme = await p.evaluate(()=>{
      const X=XB3, s=X.plan.load();
      s.pin={}; s.mode='keep'; s.cur=Object.fromEntries(X.MAIN6.map(w=>[w,'剑斗士']));
      for(const c of X.classes){
        s.team[c.name]=1; s.wake[c.name]=1;
        s.rk[c.name]=Object.fromEntries(X.MAIN6.map(w=>[w,c.name==='剑斗士'?3:10]));
      }
      X.store.set('plan',s); const t=performance.now(), team=X.planSolve().main;
      return [team.variety,team.dm,team.mem.filter(m=>m.goal===10).length, Math.round(performance.now()-t)];
    });
    assert.deepEqual(extreme.slice(0,3),[6,0,1]);
    console.log('PASS mixed teams: diversity, pins, keeper, hero, rank 10 preference, tier 20 cap, 28 classes in '+extreme[3]+'ms');
    assert.deepEqual(errors,[]);
    console.log('PASS boost: full rank totals across both phases, active caps, six ranks, gap, median, locks, no target, layout, locate, undo, milestones, hero pair, persistence, both team modes and grinding summary');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});

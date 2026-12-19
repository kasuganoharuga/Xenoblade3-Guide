// Regression fixtures use a new Playwright profile, never the real WebView.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const url = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname,'../src/web'),'index.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try {
    const p=await browser.newPage({viewport:{width:1680,height:1040}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.stack));
    p.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,200));});
    p.setDefaultTimeout(5000);
    await p.goto(url+'#/builds');
    await p.waitForSelector('#pl-combo');
    const load=()=>p.evaluate(()=>XB3.plan.load());
    const solve=()=>p.evaluate(()=>{
      const r=XB3.planSolve();
      return [r.main,r.fill].map(t=>({
        team:t.mem.map(m=>m.k), hero:t.hero?.n, variety:t.variety, learn:t.learnN,
        deficit:t.dT, combo:t.combo, ns:t.combo?.steps.map(t=>t.arts.length)
      }));
    });
    const setup=async (rows,other={},lv=50,soul=[])=>{
      await p.evaluate(({rows,other,lv,soul})=>{
        const X=XB3, obj=keys=>Object.fromEntries(keys.map(k=>[k,1]));
        const s={team:obj(Object.keys(rows)),rk:{},mode:'full',...other};
        for(const [k,ranks] of Object.entries(rows))
          s.rk[k]=Object.fromEntries(X.MAIN6.map((w,i)=>[w,Array.isArray(ranks)?ranks[i]||0:ranks]));
        X.store.set('plan',s);
        X.store.set('grind',{lv});
        X.store.set('soul',obj(soul));
        X.render();
      },{rows,other,lv,soul});
      assert.equal(await p.locator('.err').count(),0);
      return (await solve())[0];
    };
    const all=t=>t.combo.members.flat();
    const names=t=>all(t).map(a=>a.name);
    const locked={诺亚:'宝石巧匠',弥央:'星辉士',优妮:'医护铳兵',泰恩:'孤独流浪者',兰兹:'失落尖兵',圣奈:'重装卫士',hero:'格雷'};
    assert.equal(await p.getAttribute('[data-combo="smash"]','aria-pressed'),'true');
    let t=await setup({});
    assert.deepEqual(t.ns,[0,0,0,0]);
    assert.equal(await p.locator('.cb-step.short').count(),4);
    await p.click('[data-reaction="3"]');
    assert.match(await p.innerText('.cb-ideas'),/已解锁职阶/);
    // A fully equipped six-person roster, with a locked hero. Check the
    // per-actor assignments and constraints on both branches.
    const rows={宝石巧匠:4,星辉士:3,医护铳兵:6,孤独流浪者:4,失落尖兵:1,重装卫士:8,诺彭勇者:10,
      雅姆匠人:10,守卫指挥官:10,全金属猎豹:10,雅乐士:1};
    t=await setup(rows,{pin:locked});
    assert.deepEqual(t.ns,[4,2,1,1]);
    assert.equal(t.hero,'格雷');
    assert.equal(t.team[4],'失落尖兵');
    assert.equal(t.combo.steps[3].arts[0].name,'万钧强击');
    assert.equal(t.combo.steps[3].arts[0].slot,'class');
    assert.equal(t.combo.steps[2].arts[0].name,'千刃天翔');
    assert.ok(all(t).some(a=>a.inherited && a.level===10));
    assert.equal(await p.locator('.cb-assigned .cb-art').count(),8);
    await p.click('[data-reaction="0"]');
    assert.equal(await p.locator('.cb-expanded a').count(),4);
    await p.click('.cb-step[data-reaction="0"]');
    await p.click('[data-combo="burst"]');
    t=(await solve())[0];
    assert.deepEqual(t.ns,[4,2,1,1]);
    assert.equal(t.combo.steps[2].label,'眩晕');
    assert.equal(t.combo.steps[3].label,'爆裂');
    assert.equal(t.combo.steps[3].arts[0].name,'道返');
    assert.equal(t.combo.steps[3].arts[0].level,1);
    assert.equal(t.combo.steps[2].arts[0].name,'溅射爆裂');
    assert.deepEqual((await load()).pin,locked);
    for(const width of [960,1120,1360,1720]){
      await p.setViewportSize({width,height:900});
      assert.ok(await p.evaluate(()=>[...document.querySelectorAll('#pl-combo,.cb-track,.cb-name,.cb-doers,.cb-art,.cb-head,.cb-modes')].every(el=>el.scrollWidth<=el.clientWidth+1)),width);
    }
    await p.reload();await p.waitForSelector('#pl-combo');
    assert.equal(await p.getAttribute('[data-combo="burst"]','aria-pressed'),'true');
    await p.click('[data-combo="off"]');
    assert.equal(await p.locator('.cb-step,.cb-assigned').count(),0);
    assert.equal((await load()).combo,'off');
    await p.click('[data-combo="smash"]');
    console.log('PASS combo UI: default, both routes, names, gaps, pins, 4 widths, persistence and training mode');
    // One specific member: rank 9 is too low, 10 is legal. Hero-exclusive
    // arts, same-faction master arts and mere damage bonuses never leak in.
    const only={诺亚:'全金属猎豹',hero:'格雷'};
    t=await setup({全金属猎豹:[1],失落尖兵:[9],诺彭勇者:[9],守卫指挥官:[10],孤独流浪者:[10]}, {pin:only});
    assert.deepEqual(t.ns,[0,0,0,0]);
    t=await setup({全金属猎豹:[1],失落尖兵:[10],诺彭勇者:[10],守卫指挥官:[10],孤独流浪者:[10]}, {pin:only});
    assert.deepEqual(t.ns,[1,0,0,1]);
    assert.deepEqual(names(t),['三重斩','万钧强击']);
    t=await setup({幻弓士:[2],攻骑士:[10],全金属猎豹:0},{pin:{诺亚:'幻弓士',hero:'让叶'}});
    assert.deepEqual(t.ns,[0,0,0,0]);
    t=await setup({攻骑士:[1],剑斗士:0},{pin:{诺亚:'攻骑士',hero:'新名'}});
    assert.deepEqual(names(t),['闪光流动','终结刻痕']);
    assert.ok(all(t).every(a=>a.side==='侧面'));
    assert.equal(all(t)[1].hero,true);
    // Level-dependent slot capacity. Mastered talent arts do not take
    // regular master slots, but two talents cannot share one palette.
    for(const [lv,slots] of [[19,1],[20,2],[39,2],[40,3]]){
      t=await setup({战术士:[1],雅姆匠人:[10],守卫指挥官:[10],孤独流浪者:[10],全金属猎豹:0},
        {pin:{诺亚:'战术士',hero:'格雷'}},lv);
      assert.equal(t.combo.slots,slots);
      assert.equal(all(t).length,slots);
      assert.ok(all(t).every(a=>a.slot==='master'));
    }
    t=await setup({全金属猎豹:[3],破碎士:[20],闪光击剑士:[20]}, {pin:only,wake:{破碎士:1,闪光击剑士:1}});
    assert.equal(all(t).length,1);
    assert.equal(all(t)[0].slot,'talent');
    assert.equal(all(t)[0].inherited,true);
    t=await setup({全金属猎豹:[3],闪光击剑士:[20]}, {pin:only,wake:{闪光击剑士:1}});
    assert.deepEqual(names(t),['圣剑强袭']);
    await p.uncheck('#cb-talent');
    assert.equal(all((await solve())[0]).length,0);
    await p.reload();await p.waitForSelector('#cb-talent');
    assert.equal(await p.isChecked('#cb-talent'),false);
    t=await setup({全金属猎豹:[3],闪光击剑士:[20]}, {pin:only});
    assert.deepEqual(names(t),[]);
    // Soulhacker uses only checked arts, not the regular master pool.
    const soul={灵魂骇客:[3],诺彭勇者:[10],失落尖兵:[10],全金属猎豹:0};
    const shPin={诺亚:'灵魂骇客',hero:'格雷'};
    t=await setup(soul,{pin:shPin});
    assert.deepEqual(names(t),[]);
    t=await setup(soul,{pin:shPin},55,['a553','a541','a539','a543','a568','a573']);
    assert.equal(all(t).length,3);
    assert.ok(all(t).every(a=>a.soul && a.slot==='master' && !a.name.includes('雷霆')));
    t=await setup(soul,{pin:shPin,combo:'burst'},55,['a553','a568','a548','a582']);
    assert.deepEqual(t.ns,[1,1,1,1]);
    assert.equal(t.combo.steps[3].arts[0].name,'精神波动');
    console.log('PASS legality: personal ranks, opposite faction, heroes, positional conditions, 1/2/3 slots, talent cap, soul checklist');
    // Exercise real selection, not just the display. Burst needs the hero,
    // Smash can use a master art from a trained class without changing it.
    const study={剑斗士:10,破碎士:10,闪光击剑士:10,雅姆匠人:10,全金属猎豹:10,幻弓士:10,攻骑士:10,
      灵魂骇客:[10,6,1,1,10,10],疾风士:10,重装卫士:10,诺彭勇者:[11,10,10,10,10,10],
      守卫指挥官:10,孤独流浪者:10,失落尖兵:10,医护铳兵:[13,10,20,10,10,12],战术士:10,
      战地医护员:10,炼世士:10,战略士:10,宝石巧匠:[4,10,10,10,1,10],星辉士:[1,1,8,5,10,5]};
    const plan={wake:{全金属猎豹:1,攻骑士:1,重装卫士:1,诺彭勇者:1,医护铳兵:1,战地医护员:1},
      cur:{诺亚:'诺彭勇者',弥央:'灵魂骇客',优妮:'攻骑士',泰恩:'星辉士',兰兹:'宝石巧匠',圣奈:'重装卫士',hero:'格雷'}};
    t=await setup(study,plan);
    const before=await load();
    assert.deepEqual(t.ns,[4,2,1,1]);
    assert.equal(t.learn,6);
    assert.equal(t.variety,6);
    assert.equal(t.deficit,0);
    assert.equal(t.combo.steps[3].arts[0].slot,'master');
    await p.click('[data-combo="burst"]');
    for(const part of await solve()){
      assert.deepEqual(part.ns,[4,2,1,1]);
      assert.equal(part.learn,6);
      assert.equal(part.variety,6);
      assert.equal(part.hero,'师道');
      assert.equal(part.combo.steps[3].arts[0].name,'崩突');
    }
    assert.deepEqual(await load(),{...before,combo:'burst'});
    await p.click('#pl-adopt');
    assert.equal((await load()).cur.hero,'师道');
    assert.deepEqual((await load()).rk,before.rk);
    await p.uncheck('#cb-talent');
    assert.equal((await solve())[0].ns[3],0);
    await p.click('[data-reaction="3"]');
    assert.match(await p.innerText('.cb-ideas'),/崩突/);
    assert.match(await p.innerText('.cb-ideas'),/精神波动/);
    // A class swap can supply a missing link, but a locked slot cannot be moved.
    const switchable={全金属猎豹:[1],失落尖兵:[1],战术士:[0,2]};
    for(const mode of ['keep','full']){
      const start={mode,cur:{诺亚:'全金属猎豹'},pin:{hero:'格雷'}};
      t=await setup(switchable,start);
      assert.equal(t.team[0],'失落尖兵');
      assert.equal(t.ns[3],1);
      t=await setup(switchable,{...start,pin:only});
      assert.equal(t.team[0],'全金属猎豹');
      assert.equal(t.ns[3],0);
    }
    console.log('PASS team changes: hero and class selection, cap handling, 4/2/1/1 for each branch, original levels and adoption');
    await p.evaluate(()=>{location.hash='#/grind';});
    await p.waitForSelector('#gplan');
    assert.match(await p.innerText('#gplan'),/浮空.*猛击/);
    const sample=await p.evaluate(()=>{
      const X=XB3, pool=X.classes.filter(c=>c.affinity.length), failures=[];
      let seed=2033,max=0,teams=0;
      const next=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n);
      for(let round=0;round<32;round++){
        const s={team:{},rk:{},wake:{},cur:{},pin:{},combo:round%2?'burst':'smash',mode:round%3?'keep':'full',comboTalent:round%5!==0};
        for(const c of pool){
          const k=c.name;
          if (round && next(4)===0) continue;
          s.team[k]=1;
          if (!round || next(3)===0) s.wake[k]=1;
          s.rk[k]=Object.fromEntries(X.MAIN6.map(w=>[w,!round?20:[0,1,6,10,15,20][next(6)]]));
        }
        for(const w of X.MAIN6){
          const own=Object.keys(s.rk).filter(k=>s.rk[k][w]>0);
          if(!own.length)continue;
          s.cur[w]=own[next(own.length)];
          if(next(7)===0)s.pin[w]=s.cur[w];
        }
        X.store.set('plan',s); X.store.set('grind',{lv:[18,28,55][round%3]});
        const t=performance.now(),r=X.planSolve();
        max=Math.max(max,performance.now()-t);
        for(const team of [r.main,r.fill]){
          teams++;
          const cb=team.combo;
          cb.members.forEach((list,i)=>{
            const actor=i===6?team.hero:team.mem[i], w=i===6?actor?.n:actor.w;
            const fail=msg=>failures.push([round,w,msg]);
            if(i!==6 && s.pin[w] && s.pin[w]!==actor.k) fail('pin lost');
            if(new Set(list.map(a=>a.step)).size!==list.length)fail('duplicate reaction');
            if(list.filter(a=>a.slot==='master').length>cb.slots || list.filter(a=>a.slot==='talent').length>Number(cb.talents) || list.filter(a=>a.slot==='class').length>3)fail('slot overflow');
            for(const a of list){
              if(a.who!==w || !s.team[a.src] || !cb.steps.some(t=>t.label===a.step))fail('wrong source');
              if(a.inherited){
                if(i===6 || !a.level || X.plan.rank(s,a.src,w)<a.level || a.src===actor.k)fail('invalid inheritance');
                if(a.slot==='master' && X.idx.cls[a.src].faction===actor.c.faction)fail('same faction');
              }else if (actor.k!==a.src) fail('wrong class');
            }
          });
          if(cb.steps.some(t=>t.arts.length>t.goal || new Set(t.arts.map(a=>a.who)).size!==t.arts.length))failures.push([round,'count']);
        }
      }
      return {teams,max:Math.round(max),failures};
    });
    assert.deepEqual(sample.failures,[]);
    console.log('PASS randomized level, party, mastery and pin constraints on '+sample.teams+' plans, slowest solve '+sample.max+'ms');
    await p.goto(url+'?story=fr#/builds');
    await p.waitForSelector('html.future #boot.off',{state:'attached'});
    assert.equal(await p.locator('#pl-combo').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS leveling summary, no story crossover or page errors');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

/* Keep the two campaigns separate before building any indexes or merging drops.
   Changing campaign reloads the document. Hash links stay within the active one. */
(function () {
  'use strict';
  const X = window.XB3;
  const fr = X.fr = new URLSearchParams(location.search).get('story') === 'fr';
  document.documentElement.classList.toggle('future', fr);
  const match = val => !!val === fr;
  const frMap = id => /^ma40/.test(id);
  const frZone = '森托姆尼亚地区';
  X.maps = X.maps.filter(m => match(frMap(m.id)));
  X.locations = X.locations.filter(l => match(l.region === frZone || l.pts.some(p => frMap(p.m))));
  if (!fr) {
    // The archive lacks a background for Lambda. Use the recorded X/Z
    // coordinates on a labelled grid, keeping the cave and overworld apart.
    const lambda={id:'ma07a_02',region:'潘特拉斯地区',name:'拉姆达殖民地 · 坐标示意',w:1024,h:768,ox:-76,oy:506,tx:0,ty:0,s:.4,schematic:true};
    X.maps.splice(X.maps.findIndex(m=>m.id==='ma07a_03'),0,lambda);
    const seen=new Set();
    for(const p of X.endData.extra){
      const id=[p.m,p.x,p.z,p.type].join('_');
      if(seen.has(id))continue;
      X.mapcol.push(p);seen.add(id);
    }
  }
  else delete X.endData;
  X.mapcol = X.mapcol.filter(l => match(frMap(l.m)));
  X.unique = X.unique.filter(u => match(u.region === frZone));
  // These twelve entries have no region or map. Their IDs belong to the expansion in this offline dataset.
  const unmapped = new Set([4431,4443,4447,4448,4449,4678,4719,4831,4885,4912,5009,5010]);
  const futureEnemies = new Set();
  for (const e of X.enemies) {
    if (e.rg.includes(frZone) || e.pt?.some(p => frMap(p[0])) || unmapped.has(e.i)) {
      futureEnemies.add(e.i);
      futureEnemies.add(e.h);
    }
  }
  X.enemies = X.enemies.filter(e => match(futureEnemies.has(e.i)));
  const materialKeys = new Set(X.enemies.flatMap(e => (e.mt || []).map(r => r[0])));
  const entryInFR = ([type, cells]) => {
    if (type === 'special' || type === 'extra') return futureEnemies.has('敌人/' + cells[0]);
    return cells.some(c => c === frZone || c === '崭新的未来');
  };
  // The 16 expansion-only monster materials use ordinary item paths for all
  // three rarities. Their documented drops belong exclusively to the DLC.
  const dlcMaterials = new Set(X.items.filter(it => it.d?.length && it.d.every(r => r[5])).map(it => it.n));
  X.frKeys = new Set(X.items.filter(it => it.fr || dlcMaterials.has(it.n)).map(it => it.k));
  X.items = X.items.filter(it => {
    const exclusive = X.frKeys.has(it.k);
    if (exclusive && !fr) return false;
    if (it.d) {
      it.d = it.d.filter(d => match(d[5] || d[1].every(ref => futureEnemies.has(ref))));
      if (!it.d.length) delete it.d;
    }
    if (it.s) {
      it.s = it.s.filter(r => exclusive || match(entryInFR(r)));
      if (!it.s.length) delete it.s;
    }
    if (fr && !it.fr) {
      if (!exclusive && !it.d && !it.s && !materialKeys.has(it.k)) return false;
      // Shared monster materials may also have main-story gathering points.
      delete it.g;
      it.rg = [frZone];
    }
    return true;
  });

  const crossovers = new Set(X.classrec.order.filter(o => o.fr).map(o => o.cls));
  X.showBonus = false;
  try { X.showBonus = localStorage.getItem('xb3:showBonus') === 'true'; } catch (_) {}
  const showClass = n => !crossovers.has(n) || X.showBonus;
  const heroNames = new Set([...X.heroq.map(h => h.hero), X.ns2quest.hero]);
  const futureArts = new Set(X.classes.filter(c => c.isFr || !showClass(c.name)).flatMap(c => (c.arts || []).map(a => a.name)));
  X.classes = X.classes.filter(c => match(c.isFr) && (fr || showClass(c.name)));
  X.chara = X.chara.filter(c => match(!heroNames.has(c.name)) || (!fr && X.showBonus && crossovers.has(c.cls)));
  if (fr) {
    for (const c of X.classes) {
      if (c.hero?.name === '尼克尔') c.hero.name = '尼可尔';
    }
    X.heroq = []; X.quests = []; X.questInfo = {};
    X.arts = []; X.skills = []; X.soulhack = []; X.soul = { skills: [] };
    X.gems = []; X.cooking = []; X.masterwork = [];
    X.builds = { stages: [] }; X.classrec = { order: [], cls: {}, gemfx: {} };
  } else {
    X.frcollect = [];
    X.classrec.order = X.classrec.order.filter(o => showClass(o.cls));
    X.arts = X.arts.filter(a => showClass(a.cls));
    X.skills = X.skills.filter(s => showClass(s.cls));
    X.acc = X.acc.filter(([n]) => !n.includes('(崭新的未来)'));
    const baseArts = new Set([...X.arts, ...X.classes.flatMap(c => c.arts || [])].map(a => a.name));
    const mainArt = n => !futureArts.has(n) || baseArts.has(n);
    X.buffs.reactArts = X.buffs.reactArts.filter(r => showClass(r.cls) && mainArt(r.art.replace(/（.*?）$/, '')));
    for (const f of X.buffs.fields) f.arts = (f.arts || []).filter(mainArt);
    X.buffs.fields = X.buffs.fields.filter(f => f.arts.length);
  }
})();

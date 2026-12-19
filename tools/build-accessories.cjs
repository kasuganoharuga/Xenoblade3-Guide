// Build the offline acquisition index from public numeric item pages.
// node tools/build-accessories.cjs --fetch    (caches responses, then builds)
// node tools/build-accessories.cjs            (local cache only)
// Only store structured acquisition facts. Text and effect values already live in data/acc.js.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),cache=path.join(root,'build/accessories'),data=path.join(root,'src/web/data');
global.XB3={};for(const n of ['acc','mapcol'])require(path.join(data,n+'.js'));
fs.mkdirSync(cache,{recursive:true});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const file=id=>path.join(cache,id+'.rsc');
async function acquire(id,route){
  if(fs.existsSync(file(id)))return;
  assert(process.argv.includes('--fetch'),'missing cached page '+id);
  const r=await fetch('https://xenoblade3.cn/'+route,{headers:{RSC:'1'},signal:AbortSignal.timeout(30000)});
  assert(r.ok,'failed to read '+id+' HTTP '+r.status);
  const text=await r.text();
  assert(text.includes(id==='list'?'"rows"':typeof id==='number'?'译名':id),'unexpected page '+id);
  fs.writeFileSync(file(id),text);
  await wait(420);
}
const name=n=>n.replace(/◆.*$/,'');
const list=()=>[...fs.readFileSync(file('list'),'utf8').matchAll(/"href":"item\/(\d+)","className":"mx-2 break-keep","children":"([^"]+)"/g)]
  .map(([,i,n])=>[+i,n+([885,886,888,889].includes(+i)?'(崭新的未来)':'')]);
const plain=v=>{
  if(v==null||v==='$undefined')return '';
  if(Array.isArray(v)){
    if(v[0]==='$')return plain(v[3]?.children??v[3]?.title);
    return v.map(plain).join(' ').trim();
  }
  return String(v);
};
const fr='崭新的未来',zone='森托姆尼亚地区';
function parse(id,n){
  const raw=fs.readFileSync(file(id),'utf8'),src=[[],[]];
  assert(raw.includes(name(n)),n+' mismatched page');
  const english=raw.match(/"英语".{0,105}?"children":"([^"]+)"/)?.[1];
  function add(cols,row){
    const cells=row.map(plain),hasGame=cols[0]==='游戏',j=Number(cells.includes(fr)||cells.includes(zone));
    const k=cols[hasGame?1:0];
    const c=hasGame?cells.slice(1):cells,link=row[hasGame?1:0]?.[3]?.href,p=src[j];
    switch(k){
      case 'Lv':p.push(['drop',...c]);break;
      case '附加掉落':p.push(['enemy',Number(link.split('/').pop()),...c]);break;
      case '任务报酬':p.push(['quest',...c]);break;
      case '商店':p.push(['shop',...c]);break;
      case '收集手册卡片':p.push(['card',...c]);break;
      case '物资箱':p.push(['chest',...c]);break;
      case '空投物资':p.push(['air',...c]);break;
      case '计时挑战':p.push(['battle',...c]);break;
      case '调查点':{
        const {mapid,markers}=row[1][3];
        p.push(['legacy',...c,mapid,+markers[0].X.toFixed(1),+markers[0].Z.toFixed(1)]);
        break;
      }
      default:throw Error(cols.join(','));
    }
  }
  function visit(v){
    if(!v||typeof v!=='object')return;
    if(v.columns&&v.rows)for(const r of v.rows)add(v.columns,r);
    else for(const x of Object.values(v))visit(x);
  }
  for(const line of raw.split('\n'))if(line.includes('"columns"'))visit(JSON.parse(line.slice(line.indexOf(':')+1)));
  return {id,n,english,src};
}
// Both shops sell the legendary variants. Sources:
// www.xenoserieswiki.org/wiki/Prize_X-change_Red and /Prize_X-change_Blue
const exchange={"red":[["Carbide Temple Guard",6000],["Sapphire Belt",6000],["Circlet of All-Knowing",6000],["Nanotech Gloves",6000],["Carbide Support",6000],["Soulgaze Headband",6000],["Full Weak Guard",6000],["Mighty Bangle",6000],["Silver Gauntlet",6000],["Mask of Banishing",6000],["Hero Pauldrons",2000],["Sunlight Choker",2000],["Special Foot Wraps",2000],["Circlet of Enlightenment",2000],["Ceramic Belt",2000],["Titanium Support",2000],["Strike Bangle",1600],["Adamantine Gauntlet",1600],["Hero Vambraces",1600],["Titanium Temple Guard",1200],["Circlet of Wisdom",1200],["Devotional Necklace",1200],["Detector Headgear",800],["Soldier's Headband",800],["Crystalline Chemise",800],["Iron Temple Guard",800],["Circlet of Intellect",800],["Ice Headband",800],["Gear Support",800],["Steam Belt",800],["Heavy Weak Guard",800]],"blue":[["Predator Mask",6000],["Blasting Weapon Belt",6000],["Glorious Feather Band",6000],["Engineer Belt",6000],["Brave Vambraces",6000],["Brutal Orb",6000],["Scourwind Necklace",6000],["Resplendent Armring",6000],["Flawless Crystal",6000],["Demonfang Necklace",6000],["Fiber Wraps",2000],["Strung Lapis Lazuli",2000],["Tyrant Ring",2000],["Crimson Headband",2000],["Victor Gauntlet",2000],["Shield Belt",2000],["Warped White Brooch",1600],["Warped Black Brooch",1600],["Sergeant's Headband",1600],["Optical Headband",1200],["Jade Support",1200],["Florid Armring",1200],["Engineer Gloves",800],["Lazure Vambraces",800],["Affection Necklace",800],["Warrior's Armor Vest",800],["Armored Lining",800],["Wind Leg Frame",800],["Friendship Badge",800],["Vibrant Armring",800],["Wind Bracelet",800]]};
async function compile(rows,partial){
  const byName=new Map(rows.map(o=>[o.n,o]));
  const byId=new Map(rows.map(o=>[o.id,o]));
  const missing=[];
  for(const [k,stock] of Object.entries(exchange))for(const [e,cost] of stock){
    const x=rows.find(o=>o.english===e&&o.n.endsWith('◆◆◆'));
    if(x)x.src[0].push([k,cost]);else missing.push(e);
  }
  if(!partial)assert.deepEqual(missing,[]);
  // S on the first 18 timed encounters and all 3 gauntlets.
  byId.get(242)?.src[0].push(['biter']);
  byId.get(804)?.src[0].push(['arch']);
  byId.get(805)?.src[0].push(['plus']);
  // Use local chest and relic coordinates instead of internal box IDs.
  for(const o of XB3.mapcol){
    const j=Number(o.region===zone||/^ma40/.test(o.m));
    if(!['container','relic'].includes(o.type))continue;
    for(const t of o.tip||[]){
      const hit=/^饰品\/(.+?)(?:\s+x(\d+))?$/.exec(t);
      if(!hit)continue;
      const x=j&&byName.get(hit[1]+'('+fr+')')||byName.get(hit[1]);
      if(!x){if(!partial)console.log('missing chest key',hit[1]);continue;}
      const p=x.src[j],at=p.findIndex(a=>a[0]==='chest'&&a[2]===o.region);
      if(at>=0)p.splice(at,1);
      p.push([o.type==='container'?'box':'relic',o.region,o.m,o.x,o.z,Number(hit[2])||1]);
    }
  }
  const coordinates=new Map();
  async function points(key,type){
    if(coordinates.has(key))return coordinates.get(key);
    await acquire(key,encodeURI((type==='air'?'空投物资/':'物资箱/')+key));
    const s=fs.readFileSync(file(key),'utf8'),pts=[];
    for(const m of s.matchAll(/"X":(-?[\d.]+),"Z":(-?[\d.]+),"MapID":\d+,(?:"Y":-?[\d.]+,)?"MapLevel":\{"MapId":"(\w+)"\}/g))
      pts.push([m[3],Math.round(+m[1]*10)/10,Math.round(+m[2]*10)/10]);
    coordinates.set(key,pts);
    return pts;
  }
  if(!partial)for(const r of rows)for(const src of r.src)for(const a of [...src]){
    if(!['air','chest'].includes(a[0]))continue;
    const pts=await points(a[1],a[0]);
    if(!pts.length){console.log('no position',a[1]);continue;}
    if(a[0]==='chest'&&pts.length>1&&pts.every(([m,x,z])=>src.some(b=>b[0]==='box'&&b[2]===m&&b[3]===x&&b[4]===z))){
      src.splice(src.indexOf(a),1);continue;
    }
    if(a[0]==='air')a.push(...pts);
    else if(pts.length===1)a.splice(0,a.length,'box',a[2],...pts[0],+a[3]);
  }
  const types={};for(const x of rows)for(const t of x.src.flat())types[t[0]]=(types[t[0]]||0)+1;
  console.log('variants',rows.length,types);
  const distinct=new Set(rows.map(a=>name(a.n)));
  console.log('distinct',distinct.size,'without source',[...distinct].filter(n=>!rows.some(x=>name(x.n)===n&&x.src.flat().length)));
  if(partial)return;
  const keys=XB3.acc.map(a=>a[0]);
  assert.deepEqual([...byName.keys()].sort(),keys.sort());
  const result=rows.map(o=>[o.id,o.n,...o.src]);
  fs.writeFileSync(path.join(data,'acc-sources.js'),'// Generated by tools/build-accessories.cjs. ID, variant, main story, expansion.\nXB3.accSources='+JSON.stringify(result)+';\n');
}
(async()=>{
  await acquire('list',encodeURIComponent('饰品'));
  const partial=process.argv.includes('--audit'),rows=[];
  for(const [id,n] of list()){
    if(partial&&!fs.existsSync(file(id)))continue;
    await acquire(id,'item/'+id);
    rows.push(parse(id,n));
  }
  await compile(rows,partial);
})().catch(e=>{console.error(e);process.exitCode=1});

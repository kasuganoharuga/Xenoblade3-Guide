// Refresh factual data only. The offline app never contacts the site.
// node tools/build-endgame.cjs --fetch  (empty build/aftergame cache)
// node tools/build-endgame.cjs          (rebuild and cross-check locally)
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..'), dir = path.join(root, 'src/web/data');
const cache = path.join(root,'build/aftergame');
global.XB3 = {};
for (const key of ['mapcol','enemies','soulhack','unique','acc']) require(path.join(dir,key+'.js'));
const bosses = [1240,762,1498,2266,2510];
const types = ['圆','环','三角','六角','正方形','长方形','菱形'];
const regions = ['亚艾提亚地区','佛尼斯地区','潘特拉斯地区','科维斯主堡地区','嘉登西亚地区','安格努斯主堡','大剑','始源','都市'];
const web = async (key,route) => {
  const f = path.join(cache, key+'.rsc');
  if(!fs.existsSync(f)){
    assert(process.argv.includes('--fetch'), 'Missing cached page '+route);
    const r=await fetch('https://xenoblade3.cn/'+route, {signal:AbortSignal.timeout(30000)});
    assert(r.ok,route+' HTTP '+r.status);
    const body=await r.text();
    assert(body.includes('送行者的收集手册') && body.includes('astro-island'),route);
    fs.writeFileSync(f,body);
    await new Promise(resolve=>setTimeout(resolve,460));
  }
  return fs.readFileSync(f,'utf8').replaceAll('&quot;','"');
};
const round = x => +Number(x).toFixed(1);
const text = h => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]*>/g,' ').replace(/\s+/g,' ');
async function generate(){
  fs.mkdirSync(cache,{recursive:true});
  const recipes={}, sourceOrder=['诺亚','弥央','兰兹','圣奈','优妮','泰恩'];
  const tbl = text(await web('weapons','特殊事件/异刃强化'));
  assert(tbl.includes(sourceOrder.join(' ')));
  for (const name of sourceOrder) recipes[name]=[];
  const drops=[], seen=new Set();
  for(const [i,t] of types.entries()){
    const row=tbl.match(new RegExp('不明碎片·'+t+'◆◆◆((?: \\d+){6})'));
    assert(row);
    row[1].trim().split(' ').forEach((n,j)=>recipes[sourceOrder[j]].push(+n));
    const h=await web('s'+i,'item/'+(16083+i));
    assert(h.includes('始源碎片·'+t));
    const list=[];
    for(const [,id,n,r] of h.matchAll(/"title":\[0,"enemy\/(\d+)"\],"label":\[0,"([^"]+)"\],"lv":\[0,"[^"]+"\],"prob":\[0,"(\d+)% \(初次100%\)"/g)){
      assert.equal(XB3.enemies.find(e=>e.i===+id)?.n,n);
      assert(XB3.soulhack.some(s=>s.en===n));
      assert(!seen.has(id));
      seen.add(id);
      list.push([+id,+r]);
    }
    assert.equal(list.filter(a=>a[1]===5).length,1);
    drops.push(list);
  }
  assert.equal(seen.size,141);
  const foes=[];
  for(const [j,id] of bosses.entries()){
    const e=XB3.enemies.find(e=>e.i===id), h=await web('b'+j,'enemy/'+id);
    assert(h.includes(e.n));
    const rows=Array.from(h.matchAll(/"lv":\[0,(\d+)\],"canBeElite":\[0,false\],"hp":\[0,(\d+)\]/g),m=>[+m[1],+m[2]]);
    const stats=text(h).match(/物理防御 (-?\d+)% 以太防御 (-?\d+)% 破防抗性 (\d+)%/);
    assert.equal(rows.length,11);
    assert.deepEqual([rows[0][0],rows.at(-1)[0]],e.lv);
    assert.equal(rows[0][1],e.hp);
    foes.push({id,rows,physical:+stats[1],ether:+stats[2],resist:+stats[3]});
  }
  // A missing regional export left a hole in the initial map. Keep old
  // marker indices stable for previously linked chests and accessories.
  const extra=[], conditions=[],conditional=new Set(),sourceKeys=new Set();
  const key=(m,x,z,type)=>[m,x,z,type].join('_');
  const itemNames=new Set(XB3.acc.map(a=>a[0]));
  let shardCount=0;
  for(const [i,region] of regions.entries()){
    const h=await web('m'+i,'地图收集/'+region);
    const markers=[...h.matchAll(/"mapId":\[0,"([^"]+)"\],"X":\[0,([^\]]+)\],"Z":\[0,([^\]]+)\],"type":\[0,"([^"]+)"\],"popup":\[0(?:,\{"condition":\[0(?:,(\d+))?\],"lines":\[1,\[(.*?)\]\]\})?\]/g)];
    assert.equal(markers.length,h.match(/"mapId":\[0,/g)?.length);
    for(const [,m,xx,zz,kind,condition,lines=''] of markers){
      const type=({tbox:'container',etherPoint:'ether-point'})[kind]||kind,x=round(xx),z=round(zz);
      const tip=Array.from(lines.matchAll(/\[0,"([^"]+)"\]/g),r=>
        (type==='container' && itemNames.has(r[1].split(' x')[0])?'饰品/':'')+r[1]);
      const id=key(m,x,z,type);
      sourceKeys.add(id);
      if(condition)conditional.add(id);
      if(type==='precious'&&tip[0]?.startsWith('不明碎片·')){
        shardCount++;
        if(condition)conditions.push([m,x,z]);
        if(i!==2)assert(XB3.mapcol.some(o=>o.m===m&&o.x===x&&o.z===z&&o.tip[0]===tip[0]));
      }
      if(i===2)extra.push({m,x,z,type,tip,region});
    }
  }
  assert.equal(shardCount,70);
  assert.equal(extra.length,140);
  const info=await web('strongest','情报/艾欧尼翁最强');
  const coords=info.match(/"mapId":\[0,"ma21a_01"\],"MapID":\[0,\d+\],"X":\[0,([^\]]+)\],"Z":\[0,([^\]]+)\]/);
  assert(coords);
  const city={m:'ma21a_01',x:round(coords[1]),z:round(coords[2])};
  // Two mutually conditional corpses have the very same projection and reward.
  // Keep both records, but the collection ledger counts unique locations.
  const oldOnly=XB3.mapcol.filter(p=>!p.m.startsWith('ma40')).map(p=>key(p.m,p.x,p.z,p.type)).filter(k=>!sourceKeys.has(k));
  assert.deepEqual(oldOnly,['ma04a_01_461.8_325.6_corpse']);
  assert.equal(sourceKeys.size,920);
  const data={types,recipes,drops,foes,city,conditions,extra,conditional:[...conditional],oldOnly};
  fs.writeFileSync(path.join(dir,'endgame.js'),'// Offline index generated by tools/build-endgame.cjs. Source: xenoblade3.cn.\nXB3.endData = '+JSON.stringify(data)+';\n');
  console.log({shardCount,dropRows:seen.size,foes:foes.length,mapMarkers:extra.length,city,conditions});
}
generate().catch(e=>{console.error(e);process.exitCode=1});

// Each main-story window keeps the run it opened. Original keys are never
// renamed or swapped out. Profile metadata is published last on creation.
(function(){
  'use strict';
  const X=window.XB3, prefix='xb3:', activeKey='xb3:activeRun';
  const frKeys=new Set(['list','map','layers','dropSort','grind','danger','fieldMap','accessories','huntFilter']);
  const shared=new Set(['navPins','planOrder','showBonus','fr:finished','fr:navPins']);
  const dataKeys=['stage','finished','grind','danger','map','fieldMap','layers','dropSort','plan','planPerson',
    'qdone','sideNotes','awFollow','awSt','qSt','qSort','soul','soulUp','soulFilter','soulSort','soulKit','ck','uq','huntFilter',
    'list','tor','gemBook','gemRange','gemView','gemStoneBackup','challenge','lucky','accessories','bfRules','clsSort',
    'endgame','forge','trophies','huntPlan','atlas'];
  const start = id => id ? prefix+'run:'+id+':' : prefix;
  const read=(k,d=null)=>{try{return JSON.parse(localStorage.getItem(k))??d;}catch(_){return d;}};
  const meta = id => {
    if(!id)return {name:'本篇',mode:'original',created:0};
    if(!/^[a-f0-9]{24}$/.test(id))return null;
    const v=read(start(id)+'meta');
    return v && typeof v.name==='string' && ['copy','plus','import'].includes(v.mode) ? {name:v.name,mode:v.mode,created:+v.created||0,plus:!!v.plus} : null;
  };
  const current=read(activeKey,'');
  const id=!X.fr && current && meta(current) ? current : '';
  const key=k=>X.fr ? prefix+(frKeys.has(k)?'fr:':'')+k : (shared.has(k)?prefix:start(id))+k;
  const label=()=>meta(id)?.name || '本篇';
  const isPlus=()=>!!meta(id)?.plus;
  const list=()=>{
    const rows=[{id:'',...meta('')}];
    try {
      for (const k of Object.keys(localStorage)) {
        const m=/^xb3:run:([a-f0-9]{24}):meta$/.exec(k),v=m && meta(m[1]);
        if(v)rows.push({id:m[1],...v});
      }
    }catch(_){}
    return rows.sort((a,b)=>a.created-b.created).map(r=>({
      ...r,stage:read(start(r.id)+'stage','s1'),finished:read(start(r.id)+'finished',false),
      level:read(start(r.id)+'grind')?.lv,quests:read(start(r.id)+'qdone',{}),uq:read(start(r.id)+'uq',{})
    }));
  };
  function snapshot(){
    const out={};
    for(const k of dataKeys){
      const v=localStorage.getItem(key(k));
      if(v!==null)out[k]=JSON.parse(v);
    }
    // Primary checklists include older expansion entries. Copy only base IDs.
    if(out.uq)out.uq=Object.fromEntries(Object.entries(out.uq).filter(([h])=>X.idx.unique[h]));
    if(out.ck)out.ck=Object.fromEntries(Object.entries(out.ck).filter(([h])=>X.idx.item[h]));
    if(out.list)out.list=Object.fromEntries(Object.entries(out.list).filter(([h])=>X.idx.item[h]));
    return out;
  }
  function plusData(data){
    const s=X.plan.load(), out={stage:'s1',finished:false,plan:{team:s.team,rk:s.rk,wake:s.wake}};
    for (const k of ['soul','soulUp','accessories','planPerson','danger','soulKit','awFollow','qSort','soulSort','clsSort','bfRules'])
      if(data[k]!==undefined)out[k]=data[k];
    if(data.grind?.lv)out.grind={lv:X.field.level(),off:Object.fromEntries(X.REGION_ORDER.slice(1).map(r=>[r,1]))};
    if(data.gemBook?.made)out.gemBook={made:data.gemBook.made};
    if(data.forge)out.forge={stock:data.forge.stock,done:data.forge.done};
    return out;
  }
  function publish(mode,name,data,plus){
    if(X.fr)return null;
    const newId=Array.from(crypto.getRandomValues(new Uint8Array(12)),c=>c.toString(16).padStart(2,'0')).join('');
    const base=start(newId), written=[];
    try {
      if(Object.keys(localStorage).some(k=>k.startsWith(base)))return null;
      const value=String(name||'').trim().slice(0,16);
      if(!value||list().some(r=>r.name===value))return null;
      data={...data,meta:{name:value,mode,plus,created:Date.now()}};
      for(const [k,v] of Object.entries(data)){
        localStorage.setItem(base+k,JSON.stringify(v));
        written.push(base+k);
      }
      return newId;
    }catch(_){
      for(const k of written)localStorage.removeItem(k);
      return null;
    }
  }
  function create(mode,name){
    if(X.fr||!['copy','plus'].includes(mode)||(mode==='plus'&&!X.store.get('finished',false)))return null;
    try{
      const data=snapshot();
      return publish(mode,name,mode==='plus'?plusData(data):data,mode==='plus'||isPlus());
    }catch(_){return null;}
  }
  function select(next){
    if(X.fr||!meta(next))return false;
    try{localStorage.setItem(activeKey,JSON.stringify(next));}catch(_){return false;}
    history.replaceState({xi:0},'', '#/endgame?tab=runs');
    location.reload();
    return true;
  }
  function restore(input,name){
    if(X.fr)return null;
    try{
      const value=X.transfer.decode(input);
      return publish('import',name,value.data,value.plus);
    }catch(_){return null;}
  }
  X.runs={id,key,label,isPlus,list,create,select,snapshot,restore};
})();

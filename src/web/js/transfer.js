(function(){
  'use strict';
  const X=window.XB3;
  if(X.fr)return;
  const {runs:R}=X;
  // Only portable progress. Never serialize localStorage, other runs, UI
  // history, hidden DLC data, or the contents of an imported file wholesale.
  const fields=['stage','finished','grind','plan','qdone','sideNotes','soul','soulUp','ck','uq','list','tor','accessories','gemBook','challenge','lucky','soulKit','endgame','forge','trophies','huntPlan','atlas'];
  const maxBytes=4*1024*1024,format='XB3Guide.main.v1';
  const record=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
  const flags=n=>n===0||n===1||n===true||n===false;
  const numeric=(v,max=9999999)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
  const dict=(o,p)=>record(o)&&Object.entries(o).every(([k,v])=>p(v,k));
  const maybe=(v,fn)=>v===undefined||fn(v);
  const strings=v=>typeof v==='string'&&v.length<=256&&!/[<>"`\u0000-\u001f]/.test(v);
  function plain(o,depth=0){
    if(depth>12)return false;
    if(o===null||typeof o==='boolean')return true;
    if(typeof o==='number')return Number.isFinite(o)&&Math.abs(o)<1e10;
    if(Array.isArray(o))return o.length<=2048&&o.every(a=>plain(a,depth+1));
    if(record(o))return Object.entries(o).every(([k,v])=>strings(k)&&!(k in Object.prototype)&&k!=='prototype'&&plain(v,depth+1));
    return strings(o);
  }
  function valid(a){
    if(!record(a)||!Object.keys(a).every(k=>fields.includes(k)))return false;
    if(!X.builds.stages.some(s=>s.id===a.stage)||typeof a.finished!=='boolean')return false;
    if(!fields.slice(2).every(k=>maybe(a[k],record)))return false;
    for(const k of ['qdone','sideNotes','soul','soulUp','ck','atlas'])if(!maybe(a[k],v=>dict(v,flags)))return false;
    if(!maybe(a.sideNotes,m=>dict(m,(v,k)=>X.sidePlan.keys.has(k))))return false;
    if(!maybe(a.uq,v=>dict(v,(x,k)=>!!X.idx.unique[k]&&(flags(x)||x===2))))return false;
    if(!maybe(a.list,v=>dict(v,(e,k)=>!!X.idx.item[k]&&record(e)&&numeric(e.q)&&maybe(e.done,flags)&&maybe(e.src,m=>dict(m,n=>numeric(n))))))return false;
    const p=a.plan||{},g=a.grind||{},f=a.forge||{},b=a.gemBook||{},acc=a.accessories||{},ch=a.challenge||{};
    if(!maybe(g.lv,n=>numeric(n,99)&&n>0)||!maybe(g.off,record))return false;
    if(!['team','wake'].every(k=>maybe(p[k],m=>dict(m,flags)))||!['pin','cur'].every(k=>maybe(p[k],m=>dict(m,strings))))return false;
    if(!maybe(p.rk,m=>dict(m,d=>dict(d,(v,k)=>X.MAIN6.includes(k)&&numeric(v,20)))))return false;
    if(!maybe(f.stock,v=>Array.isArray(v)&&v.length===7&&v.every(x=>numeric(x,999))))return false;
    if(!['done','skip','picked','smiths'].every(k=>maybe(f[k],m=>dict(m,flags))))return false;
    if(Object.keys(b).some(k=>k!=='made')||!maybe(b.made,m=>dict(m,n=>numeric(n,10))))return false;
    if(!maybe(acc.counts,m=>dict(m,v=>numeric(v)))||!['grades','caps','locks'].every(k=>maybe(acc[k],record)))return false;
    if(!maybe(ch.results,m=>dict(m,(v,k)=>/^(?:[1-9]|1\d|2[0-2])-[0-2]$/.test(k)&&['S','A','B','C'].includes(v))))return false;
    if(!maybe(a.trophies,m=>dict(m,v=>numeric(v,10)))||!maybe(a.endgame?.relics,record))return false;
    if(!maybe(a.tor?.done,v=>numeric(v,10))||!maybe(a.tor?.rounds,m=>dict(m,v=>record(v)&&Array.isArray(v.counts))))return false;
    return true;
  }
  function encode(){
    const current=R.snapshot(),data={stage:X.stage(),finished:!!X.store.get('finished',false)};
    for(const k of fields.slice(2))if(current[k]!=null)data[k]=k==='gemBook'?{made:current[k]?.made||{}}:current[k];
    const text=JSON.stringify({format,name:R.label(),plus:R.isPlus(),saved:new Date().toISOString(),data},null,2);
    decode(text);
    return text;
  }
  function decode(text){
    if(typeof text!=='string'||text.length>maxBytes)throw Error('文件过大或无法读取');
    let o;
    try{o=JSON.parse(text.replace(/^\uFEFF/,''));}catch(_){throw Error('文件不是有效的 JSON');}
    if(!record(o)||o.format!==format||typeof o.name!=='string'||o.name.length>16||typeof o.plus!=='boolean')throw Error('请选择本手册导出的本篇进度文件');
    if(!plain(o.data)||!valid(o.data))throw Error('进度结构或数值不符合本版格式');
    return {name:o.name,plus:o.plus,data:o.data};
  }
  function card(){
    return `<section class="eg-panel"><h2>本篇进度文件<small>离线 JSON · 换电脑或另存备份</small></h2>
      <p>导出当前周目的章节、职阶、任务、讨伐、地图、需求、库存和挑战记录。不含其他周目、扩展剧情、界面偏好和撤销历史。导入只创建新副本，不覆盖已有记录。</p>
      <div class="row"><button class="btn" id="tr-export">导出当前进度</button><button class="btn" id="tr-import">选择文件导入</button><input id="tr-file" type="file" accept=".json,application/json" hidden></div>
      <form id="tr-confirm" hidden><p></p><div class="row"><label>新副本名称 <input class="inp" maxlength="16" id="tr-name" required></label>
      <button class="btn gold" type="submit">确认导入为新副本</button><button type="button" class="btn" id="tr-stop">取消</button></div></form>
      <div class="eg-note" id="tr-message" role="status"></div></section>`;
  }
  function bind(host){
    const $=s=>host.querySelector(s),file=$('#tr-file'),form=$('#tr-confirm'),input=$('#tr-name'),msg=$('#tr-message');
    let text='',seq=0;
    function clear(){seq++;text='';file.value='';form.hidden=true;msg.textContent='';}
    $('#tr-export').onclick=()=>{
      clear();
      try{
        const json=encode(),a=document.createElement('a'),blob=new Blob([json],{type:'application/json;charset=utf-8'});
        if(blob.size>maxBytes)throw Error('进度文件过大');
        a.href=URL.createObjectURL(blob);
        a.download='XB3Guide-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'.json';
        host.append(a);a.click();a.remove();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        msg.textContent='已请求下载 '+a.download+'，请在下载位置确认文件。';
      }catch(err){msg.textContent='未能导出。'+err.message+'。原进度保留。';}
    };
    $('#tr-import').onclick=()=>{clear();file.click();};
    $('#tr-stop').onclick=clear;
    file.onchange=async()=>{
      const f=file.files[0],token=++seq;
      if(!f)return;
      form.hidden=true;msg.textContent='';text='';
      if(f.size>maxBytes){msg.textContent='这个文件过大，无法作为进度导入。';return;}
      try{
        const raw=await f.text();
        if(seq!==token||!form.isConnected)return;
        const o=decode(raw),d=o.data;
        const q=X.quests.filter(q=>d.qdone?.[q.k]).length,u=X.unique.filter(u=>d.uq?.[u.href]).length;
        const stage=X.builds.stages.find(s=>s.id===d.stage);
        form.querySelector('p').textContent='「'+o.name+'」 · '+(d.finished?'已通关':stage.id==='s7'?'第七章':stage.name)+(d.grind?.lv?' · Lv '+d.grind.lv:'')+' · 支线 '+q+' · 讨伐 '+u;
        const names=new Set(R.list().map(r=>r.name));let i=1;
        while(names.has('导入副本 '+i))i++;
        input.value='导入副本 '+i;text=raw;form.hidden=false;input.select();form.scrollIntoView({block:'nearest'});
      }catch(err){msg.textContent='未能读取。'+err.message+'。当前进度未更改。';}
    };
    form.onsubmit=e=>{
      e.preventDefault();const name=input.value.trim();
      if(!text||form.hidden)return;
      if(!name||R.list().some(r=>r.name===name)){msg.textContent='请填写一个尚未使用的记录名。';input.focus();return;}
      const id=R.restore(text,name);
      if(!id){msg.textContent='导入失败。请核对文件和本机存储空间，当前进度未改动。';return;}
      clear();X.render();X.updateStageBadge();
      const note=document.querySelector('#eg-status');
      note.innerHTML=`已导入「${X.esc(name)}」，当前周目未切换。 <button class="btn sm" data-run="${id}">切换到导入副本</button>`;
      note.scrollIntoView({block:'nearest'});
    };
  }
  X.transfer={encode,decode,card,bind};
})();

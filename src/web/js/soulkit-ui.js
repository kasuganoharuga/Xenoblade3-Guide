/* Role selector, paired action slots and the next Soul Hacks to collect. */
(function(){
  'use strict';
  const X=window.XB3;
  if(X.fr)return;
  const K=X.soulKit,{ico,esc,enc,store}=X;
  const sheet=w=>'#/builds?rank='+enc(K.job)+'&who='+enc(w);
  const hack=a=>'#/soul?q='+enc(a.n);
  const type=a=>a.t==='a'?'战技':'技能';
  const shade=id=>'var(--'+X.ROLE[id].key+')';
  const artIcon=(a,size)=>ico.art({icon:a.ic,type:a.kind},size);
  const icon=(a,size)=>a.t==='s'?ico.skill(a.ic,size):artIcon(a,size);
  const snippet=(r,a)=>(a.t==='a'?a.fx||a.kind:(r.raised(a)&&a.e1)||a.e0||a.e1||'').split('\n\n')[0].replace(/\n/g,'').replace(/\s*\[[^\]]*\]/g,'');
  const tag=(r,a)=>!r.known(a)?'<em class="sh-miss">待骇入</em>':(!r.target.has(a)?'<em>替补</em>':'')+(r.raised(a)?'<em class="sh-made">已强化</em>':'');
  const option=(key,v,label,active)=>`<button data-set="${key}" data-choice="${esc(v)}" aria-pressed="${active===v}">${label}</button>`;
  const toggle=(key,active,choices)=>`<div class="sh-seg">${choices.map(([v,label])=>option(key,v,label,active)).join('')}</div>`;
  function chooser(r){
    return `<div class="sh-roles">${[2,1,3].map(id=>`<section style="--role:${shade(id)}">
      <div>${ico.role(id,17)}${X.ROLE[id].name}</div>
      ${K.profiles.filter(p=>p.role===id).map(p=>option('spirit',p.name,`<b>${p.name}</b><small>${p.style}</small>`,r.profile.name)).join('')}
    </section>`).join('')}</div>`;
  }
  function human(r){
    return `<div class="sh-people">${r.ranks.map(t=>option('who',t.w,`${X.avatar(t.w,22)}${t.w}<small>${t.r?'R'+t.r:'未学'}</small>`,r.current.w)).join('')}
      <a href="${sheet(r.current.w)}">修改职阶等级 ↗</a></div>`;
  }
  function art(r,a,locked){
    if(!a)return `<div class="sh-blank">${locked?'等级不足 · 未开放':'暂无合适战技'}</div>`;
    return `<a class="sh-art" href="${hack(a)}" data-hack="${a.k}" title="${esc(a.n+' · '+snippet(r,a)+' · '+a.en)}">
      ${artIcon(a,33)}<span><b>${esc(a.n)}${tag(r,a)}</b><small>${esc(snippet(r,a))}</small></span></a>`;
  }
  function palette(r){
    const {kit,talent}=r;
    const keys=[['↑','X'],['→','Y'],['↓','B']];
    const chain=kit.burst?['破防','倒地','眩晕','爆裂']:['破防','倒地','浮空','猛击'];
    const mapping=step=>kit.arts.find(a=>X.combo.reaction(a.fx)?.step===step);
    return `<section class="sh-card sh-arts">
      <h3>融合战技<small>同一行配成一组，可单独释放</small></h3>
      <div class="sh-columns"><span>安格努斯 · 左栏</span><span>科维斯 · 右栏</span></div>
      ${keys.map(([l,k],i)=>`<div class="sh-pair"><i>${l}</i>${art(r,kit.left[i],i>=r.slots)}<span>＋</span><i>${k}</i>${art(r,kit.right[i])}</div>`).join('')}
      <div class="sh-talent">${X.chip.art(talent.name,22)}<span>天赋战技 · 骇入数越多，伤害越高</span></div>
      ${r.profile.role===2?`<div class="sh-chain">${chain.map(n=>{
        const a=mapping(n);
        return `<div class="${a?'ready':''}"><b>${n}</b><small>${a?esc(a.n):'队友补'}</small></div>`;
      }).join('<span>›</span>')}</div>`:''}
    </section>`;
  }
  function skills(r){
    return `<section class="sh-card sh-passives"><h3>灵魂技能<small>${r.kit.skills.length} / ${r.slots} 格</small></h3>
      ${r.kit.skills.map(a=>`<a class="sh-row" data-hack="${a.k}" href="${hack(a)}" title="查看效果、强化条件与来源">
          ${icon(a,30)}<span><b>${esc(a.n)}${tag(r,a)}</b><small>${esc(snippet(r,a))}</small></span></a>`).join('')}
      ${r.slots>r.kit.skills.length?`<a class="sh-empty" href="#/soul?t=s&st=todo">${r.slots-r.kit.skills.length} 格待补 · 查看未习得技能 ↗</a>`:''}
      <p class="sh-note">在技能设置中先选「${r.profile.name}」。上方只用灵魂骇入技能，点名称查强化条件。</p></section>`;
  }
  function gear(r){
    const A=X.accessories;
    return `<section class="sh-card sh-acc"><h3>饰品<small><a href="#/accessories">${r.useStock?'按库存配装':r.full?'成型参考':'参考配装'} ↗</a></small></h3>
      ${r.accessories.map(a=>`<a class="sh-row" href="${A.route(a.n)}" data-tip="accBook:${esc(a.n)}" ${r.useStock?'data-equipped="'+esc(a.n)+'"':''}>
          <span class="acc-ic s${a.star||1}"></span><span><b>${esc(a.n)} ${a.star?`<i class="ac-rarity s${a.star}">${A.gradeText(a.star)}</i>`:''}</b>
          <small>${esc(a.note)} · ${a.count?'持有 '+a.count+' 件'+(a.star?'':' · 待分档'):'未记录持有'}</small>
          ${a.fx?`<small class="sh-fx">${esc(a.fx)}</small>`:''}</span></a>`).join('')}
      ${A.empty(r.accessories.length,r.accSlots)}</section>
      <section class="sh-card sh-gems"><h3>宝珠<small>点名称查配方</small></h3>
      ${r.jewels.map(g=>`<a class="sh-row" data-gem="${esc(g.n)}" href="#/gems?g=${enc(g.n)}" data-tip="gem:${esc(g.n)}">
        ${ico.gem(X.gems.findIndex(x=>x.name===g.n),30)}<span><b>${esc(g.n)}<em class="${g.lv?'sh-made':''}">${g.lv?'Lv '+esc(g.lv):'未记录'}</em></b>
        <small>${esc(g.note)}</small></span></a>`).join('')}</section>`;
  }
  function missing(r){
    const active=[...r.kit.arts,...r.kit.skills].filter(Boolean),trainedNow=active.filter(r.known),raised=trainedNow.filter(r.raised);
    const order=r.gaps.filter(a=>a.lv<=r.cap).sort((a,b)=>Math.abs(a.lv-r.level)-Math.abs(b.lv-r.level));
    const later=r.gaps.filter(a=>a.lv>r.cap);
    const trained=r.ranks.filter(t=>t.r>=10).map(t=>t.w);
    const hunt=trained.length?'换职阶刷怪时，可让'+(trained.length===1?trained[0]:trained.join('、')+'中的一人')+'装备大师技能「灵魂骇入」。':'刷怪前，让一位主角使用灵魂骇客。练到 R10 后可跨职阶装备「灵魂骇入」。';
    const goal=a=>`<div class="sh-goal" data-want="${a.k}">
      <a href="${hack(a)}">${icon(a,25)}<b>${esc(a.n)}</b><small>${type(a)}</small></a>
      <a class="sh-enemy" href="${X.link.enemy(a.enemy||a.e)}"><i>Lv ${a.lv}</i>${esc(a.en)} ↗</a>
      <small>${esc(a.rg||'地区未标注')}</small></div>`;
    return `<section class="sh-card sh-goals">
      <a class="sh-raise" href="#/soul?kit=${active.map(a=>a.k).join(',')}&st=all"><span>这套配装的强化条件 ↗</span><small>已习得 ${trainedNow.length} / ${active.length}　已强化 ${raised.length} / ${active.length}</small></a>
      <h3>成型还缺哪些骇入<small>已习得 ${r.target.size-r.gaps.length} / ${r.target.size}</small></h3>
      ${!r.gaps.length?'<p class="sh-good">这套配置的战技和技能都已习得。可到清单核对强化条件。</p>':
        `<p class="sh-note">${hunt}<br>${order.length?'等级范围内按接近程度排列。':'其余目标都超过当前等级范围。'}珍稀种强度不只看等级。点招式查来源和地图，点怪物查详情。</p>
          ${order.map(goal).join('')}
          ${later.length?`<details><summary>超过设定范围 Lv ${r.cap} · ${later.length} 项</summary>${later.map(goal).join('')}</details>`:''}`}
      </section>`;
  }
  X.page('soulkit',{title:'灵魂骇客配装',render(el,args,q){
    const saved=store.get('soulKit',{})||{};
    const opts={spirit:q.spirit||saved.spirit,who:q.who||saved.who,land:q.land||saved.land,chain:q.chain||saved.chain,view:q.view};
    function draw(){
      const r=K.solve(opts),p=r.profile,up=store.get('soulUp',{});
      r.raised=a=>r.known(a)&&!!up[a.k];
      el.style.setProperty('--sh-tone',shade(p.role));
      el.innerHTML=`<div class="sh-head"><h1>灵魂骇客配装</h1><a href="#/soul">战技 ${r.artCount} / 65　技能 ${r.skillCount} / 79　骇入清单 ↗</a>
          ${toggle('view',r.full?'goal':'current',[['current','当前可用'],['goal','成型参考']])}</div>
        ${chooser(r)}
        <div class="sh-summary">
          <div class="sh-info">${ico.job(K.c,52)}<div><h2>${p.name}<span>${p.style}</span></h2>
            <p>${p.intro}</p></div></div>
          <div class="sh-tools">${p.role===2?toggle('chain',r.chain,[['smash','猛击'],['burst','爆裂']]):''}${toggle('land',r.land,[['land','陆地'],['water','水中']])}</div>
        </div>
        ${r.full?'':human(r)}
        <div class="sh-stats">${r.full?'<b>成型预览 · R20</b>':`<b>Lv ${r.level} · ${r.current.w} ${r.current.r?'R'+r.current.r:'未学'}</b>`}
          <span>${r.preview?'R1 参考':'职阶修正'}</span>${r.stats.map(([label,val])=>`<span>${label} <strong>${val}%</strong></span>`).join('')}
          <a href="${X.link.cls(K.job)}">职阶详情 ↗</a></div>
        ${r.preview?`<div class="sh-alert">${r.current.w}尚未记录学会灵魂骇客，以下只预览已骇入的配置。<a href="${sheet(r.current.w)}">核对职阶 ↗</a></div>`:
          r.full?'<div class="sh-alert">展示完整槽位和目标装备。标有「待骇入」的招式需要先习得，饰品和宝珠显示你当前的持有或制作记录。</div>':''}
        <div class="sh-grid">${palette(r)}${skills(r)}${gear(r)}</div>
        <div class="sh-bottom"><section class="sh-card sh-guide"><h3>实战用法<small>${p.style}</small></h3>
          ${r.tips.map(([n,t])=>`<div><b>${esc(n)}</b><p>${esc(t)}</p></div>`).join('')}</section>
          ${missing(r)}</div>
        <footer class="sh-foot">每套按一名主角单独计算。当前配置优先已记录的宝珠，缺项显示制作目标。切换配置不会改动队伍或消耗库存。
          <a href="https://xenoblade3.cn/职阶/灵魂骇客" target="_blank" rel="noopener">职阶资料 ↗</a>
          <a href="https://xenoblade3.cn/灵魂骇客战技" target="_blank" rel="noopener">战技 ↗</a>
          <a href="https://xenoblade3.cn/灵魂骇客技能" target="_blank" rel="noopener">技能 ↗</a></footer>`;
    }
    el.addEventListener('click',e=>{
      const b=e.target.closest('button[data-set]');
      if(!b)return;
      const {set:key,choice}=b.dataset;
      opts[key]=choice;
      if(key!=='view'){
        const pref=store.get('soulKit',{})||{};
        store.set('soulKit',{...pref,[key]:choice});
      }
      const params=Object.entries(opts).filter(([,v])=>v).map(([k,v])=>k+'='+enc(v)).join('&');
      history.replaceState(history.state,'','#/soulkit?'+params);
      draw();
      el.querySelector(`[data-set="${key}"][aria-pressed="true"]`)?.focus({preventScroll:true});
    });
    draw();
  }});
})();

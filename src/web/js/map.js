/* XB3 Guide — canvas map viewer */
(function () {
  'use strict';
  const X = window.XB3;
  const STY = {
    colony: { c: '#ffc46b', r: 7, shape: 'hex', lab: 0.3 },
    landmark: { c: '#5cc8ff', r: 6, shape: 'dia', lab: 0.7 },
    rest: { c: '#5be3a0', r: 5, shape: 'circ', lab: 1.1 },
    secret: { c: '#c79bff', r: 7, shape: 'star', lab: 0.7 },
    loc: { c: '#dfe8f7', r: 3, shape: 'circ', lab: 1.0 },
    area: { c: '#ffffff', r: 0, shape: 'text' },
    unique: { c: '#ff4d6d', r: 7, shape: 'crown' },
    enemy: { c: '#ff6b6b', r: 5, shape: 'circ' },
    gather: { c: '#7dffb0', r: 5, shape: 'leaf' },
    container: { c: '#ffb347', r: 5, shape: 'sq' },
    precious: { c: '#e78bff', r: 5, shape: 'dia' },
    corpse: { c: '#b8c4d6', r: 5, shape: 'cross' },
    grave: { c: '#c9b8ff', r: 5, shape: 'cross' },
    'ether-point': { c: '#5cc8ff', r: 4, shape: 'tri' },
    relic: { c: '#ffd36b', r: 5, shape: 'star' },
    quest: { c: '#ffe08a', r: 7, shape: 'star' },
    grind: { c: '#5be3a0', r: 5, shape: 'circ' },
    event: { c: '#7fd4ff', r: 6, shape: 'dia' },
    info: { c: '#c79bff', r: 5, shape: 'tri' },
    field: { c:'#6bf1b4',r:5,shape:'leaf' },
    target: { c:'#ff956c',r:5,shape:'dia' },
    cache: { c:'#ffda78',r:6,shape:'sq' },
    other: { c: '#9fb3d1', r: 4, shape: 'circ' }
  };
  X.MAPSTY = STY;
  STY.npc={c:'#ffc46b',r:7,shape:'star'};
  if(!X.fr)X.terrain.masks.ma07a_02=['####','####','####'];
  function grid(m){
    const cv=document.createElement('canvas');
    cv.width=m.w;cv.height=m.h;
    const c=cv.getContext('2d',{alpha:false});
    c.fillStyle='#12233a';c.fillRect(0,0,m.w,m.h);
    c.strokeStyle='#23425f';c.lineWidth=1;c.beginPath();
    for(let x=10;x<m.w;x+=50){c.moveTo(x,0);c.lineTo(x,m.h);}
    for(let y=15;y<m.h;y+=50){c.moveTo(0,y);c.lineTo(m.w,y);}
    c.stroke();
    c.fillStyle='#82b1d3';c.font='18px "Microsoft YaHei UI"';
    c.fillText('拉姆达殖民地　 /　坐标示意图',38,52);
    c.fillText('↑ 北',m.w-92,52);
    c.fillText('按相对位置标记，未表示高低差和道路。',38,m.h-36);
    return cv;
  }

  // The archive holds an atlas, including unrelated edge tiles. Only paint the
  // visible runs. World-to-pixel projection is identical for every map consumer.
  function bounds(m) {
    if (m.visible) return m.visible;
    const mask = X.terrain.masks[m.id], path = new Path2D();
    let x0 = m.w, y0 = m.h, x1 = 0, y1 = 0;
    mask.forEach((row,y)=>{
      for (const run of row.matchAll(/#+/g)) {
        const left=run.index*256, top=y*256, w=run[0].length*256;
        path.rect(left,top,w,256);
        x0=Math.min(x0,left); y0=Math.min(y0,top);
        x1=Math.max(x1,left+w); y1=Math.max(y1,top+256);
      }
    });
    return m.visible={path,x0,y0,x1,y1};
  }
  X.loadTiles = async m => Promise.all((X.terrain.patches[m.id] || []).map(async code=>{
    const img = new Image();
    img.src = 'img/maps/'+m.id+'_s2_map_'+code+'.png';
    await img.decode();
    return {img,x:(+code.slice(0,2)-m.tx)*256,y:(+code.slice(2)-m.ty)*256};
  }));
  X.paintMap = (c,img,m,patches=[]) => {
    c.save();
    c.clip(bounds(m).path);
    c.drawImage(img,0,0,m.w,m.h);
    for (const t of patches) c.drawImage(t.img,t.x,t.y,256,256);
    c.restore();
  };
  class MapView {
    constructor(host, opts) {
      this.host = host; this.opts = opts || {}; X._mv = this;
      host.classList.add('mapview');
      host.innerHTML = `<canvas></canvas><div class="mv-ctl"><button data-a="in" title="放大">+</button><button data-a="out" title="缩小">−</button><button data-a="fit" title="适应窗口">⤢</button></div><div class="mv-msg"></div>`;
      this.cv = host.querySelector('canvas'); this.ctx = this.cv.getContext('2d');
      this.msg = host.querySelector('.mv-msg');
      this.markers = []; this.scale = 1; this.ox = 0; this.oy = 0; this.hover = null; this.focus = null;
      this.dpr = window.devicePixelRatio || 1;
      host.querySelector('.mv-ctl').addEventListener('click', e => {
        const a = e.target.dataset.a; if (!a) return;
        if (a === 'fit') { this.userMoved = false; this.fit(this._lastFit); }
        else { this.userMoved = true; this.zoomAt(this.W / 2, this.H / 2, a === 'in' ? 1.5 : 1 / 1.5); }
      });
      let drag = null, moved = false;
      this.cv.addEventListener('mousedown', e => { drag = { x: e.clientX, y: e.clientY, ox: this.ox, oy: this.oy }; moved = false; this.userMoved = true; this.cv.classList.add('grab'); });
      this._mm = e => {
        if (drag) {
          const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
          if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
          this.ox = drag.ox + dx; this.oy = drag.oy + dy; this.draw(); return;
        }
      };
      this._mu = () => { drag = null; this.cv.classList.remove('grab'); };
      window.addEventListener('mousemove', this._mm); window.addEventListener('mouseup', this._mu);
      this.cv.addEventListener('mousemove', e => {
        if (drag) return;
        const r = this.cv.getBoundingClientRect();
        const m = this.pick(e.clientX - r.left, e.clientY - r.top);
        if (m !== this.hover) { this.hover = m; this.draw(); this.cv.style.cursor = m && (m.href || m.onClick) ? 'pointer' : ''; }
        if (m) X.showTip(this.tipOf(m), e.clientX, e.clientY); else X.showTip(null);
      });
      this.cv.addEventListener('mouseleave', () => { this.hover = null; X.showTip(null); this.draw(); });
      this.cv.addEventListener('click', e => {
        if (moved) return;
        const r = this.cv.getBoundingClientRect();
        const m = this.pick(e.clientX - r.left, e.clientY - r.top);
        if (!m) return;
        if (m.onClick) m.onClick(m); else if (m.href) location.hash = m.href;
      });
      this.cv.addEventListener('wheel', e => {
        e.preventDefault(); this.userMoved = true;
        const r = this.cv.getBoundingClientRect();
        this.zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.2 : 1 / 1.2);
      }, { passive: false });
      this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host);
      this.resize();
    }
    destroy() {
      this.img=null; this.ticket=null; this.afterLoad=null; X.showTip(null);
      window.removeEventListener('mousemove', this._mm);
      window.removeEventListener('mouseup', this._mu);
      this.ro.disconnect();
      if(X._mv===this)X._mv=null;
      this.cv.width=this.cv.height=0;
    }
    resize() {
      const r = this.host.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      const W = r.width, H = r.height;
      if (this.W && this.userMoved) { this.ox += (W - this.W) / 2; this.oy += (H - this.H) / 2; }
      this.W = W; this.H = H;
      this.cv.width = W * this.dpr; this.cv.height = H * this.dpr;
      this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px';
      if (this._pending) { const p = this._pending; this._pending = null; this.centerOn(p.x, p.z, p.s); }
      else if (!this.userMoved && this.map) this.fit(this._lastFit);
      else if (!isFinite(this.ox) || !isFinite(this.oy)) { this.userMoved = false; this.fit(this._lastFit); }
      else this.draw();
    }
    setMap(id, done) {
      const m = X.idx.map[id];
      const ticket = this.ticket = {};
      this._fitPts = this._pending = this.hover = null;
      this.afterLoad = null; this.map = m; this.img = null; this.markers = []; this.focus = null; this.userMoved = false; this._lastFit = null;
      if (!m) { this.msg.textContent = '该地图暂无图片'; this.msg.style.display = ''; this.draw(); return; }
      if(m.schematic){
        this.img=grid(m);this.msg.style.display='none';
        this.fit();this.draw();done?.();return;
      }
      this.msg.textContent = '加载地图…'; this.msg.style.display = '';
      const img = new Image();
      img.src = 'img/maps/' + id + '.jpg';
      Promise.all([img.decode(),X.loadTiles(m)]).then(([,patches])=>{
        if (this.ticket !== ticket) return;
        // Clip before resampling so neighboring tiles cannot bleed into the map.
        const canvas=document.createElement('canvas');
        canvas.width=m.w; canvas.height=m.h;
        const surface=canvas.getContext('2d',{alpha:false});
        surface.fillStyle='#0e1422';surface.fillRect(0,0,m.w,m.h);
        X.paintMap(surface,img,m,patches);
        this.img = canvas; this.msg.style.display = 'none';
        if (!this.userMoved) this.fit(this._fitPts);
        this._fitPts = null; this.draw();
        done && done();
        if (this.afterLoad) { this.afterLoad(); this.afterLoad = null; }
      },()=>{ if(this.ticket===ticket) this.msg.textContent='地图加载失败'; });
      this.fit();
    }
    toPx(x, z) { const m = this.map; return [(2 * x + m.ox) / m.s - m.tx * 256, (2 * z + m.oy) / m.s - m.ty * 256]; }
    setMarkers(list, fitTo) {
      if (!this.map) { this.markers = []; return; }
      this.markers = list.map(o => { const p = this.toPx(o.x, o.z); o.px = p[0]; o.py = p[1]; return o; });
      // draw order: area labels, small, then big
      const order = { area: 0, loc: 1, rest: 2, other: 2, 'ether-point': 2, corpse: 3, container: 3, precious: 3, relic: 3, gather: 4, enemy: 4, landmark: 5, secret: 5, colony: 6, unique: 7, field: 9, cache: 9, target: 9 };
      this.markers.sort((a, b) => (order[a.kind] || 2) - (order[b.kind] || 2));
      if (fitTo) { if (this.img) this.fit(fitTo); else this._fitPts = fitTo; }
      this.draw();
    }
    setFocus(m) { this.focus = m; this.draw(); }
    fit(pts) {
      this._lastFit = pts;
      if (!this.map || !this.W) return;
      const m = this.map;
      let {x0,y0,x1,y1} = bounds(m);
      if (pts && pts.length) {
        const ps = pts.map(p => this.toPx(p.x, p.z));
        x0 = Math.min(...ps.map(p => p[0])); x1 = Math.max(...ps.map(p => p[0]));
        y0 = Math.min(...ps.map(p => p[1])); y1 = Math.max(...ps.map(p => p[1]));
        const pad = 220; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
      }
      const top=this.opts.field?54:0, bottom=this.opts.field?(pts?.length?104:12):0;
      const s = Math.min(this.W / (x1 - x0), (this.H-top-bottom) / (y1 - y0));
      this.minScale = Math.min(this.W / m.w, this.H / m.h) * 0.6;
      this.scale = Math.min(Math.max(s, this.minScale), pts && pts.length ? 0.9 : 2.2);
      this.ox = this.W / 2 - (x0 + x1) / 2 * this.scale;
      this.oy = (this.H+top-bottom) / 2 - (y0 + y1) / 2 * this.scale;
      this.draw();
    }
    zoomAt(sx, sy, f) {
      const ns = Math.min(Math.max(this.scale * f, this.minScale || 0.05), 5);
      f = ns / this.scale;
      this.ox = sx - (sx - this.ox) * f; this.oy = sy - (sy - this.oy) * f; this.scale = ns; this.draw();
    }
    centerOn(x, z, s) {
      this.userMoved = true;
      if (!this.W || !this.map) { this._pending = { x, z, s }; return; }
      const p = this.toPx(x, z); if (s) this.scale = s;
      this.ox = this.W / 2 - p[0] * this.scale; this.oy = this.H / 2 - p[1] * this.scale; this.draw();
    }
    // A wide view can contain hundreds of overlapping gathering spawns.
    // Group only demand pins, never landmarks, and expand back to real points.
    visibleMarkers() {
      if(!this.opts.field || this.scale>=0.85 || this.markers.length<45) return this.markers;
      const out=[], groups=new Map(), cell=34;
      for(const m of this.markers){
        if(!m.entries || m===this.focus){out.push(m);continue;}
        const x=m.px*this.scale,y=m.py*this.scale;
        const a=Math.floor(x/cell),b=Math.floor(y/cell);
        let close=null;
        for(let i=a-1;i<=a+1 && !close;i++)for(let j=b-1;j<=b+1;j++){
          const group=groups.get(m.kind+'/'+i+'/'+j);
          if(group && Math.hypot(group[0].px*this.scale-x,group[0].py*this.scale-y)<cell){close=group;break;}
        }
        if(close)close.push(m);
        else {
          const k=m.kind+'/'+a+'/'+b;
          if(!groups.has(k))groups.set(k,[]);
          groups.get(k).push(m);
        }
      }
      for(const points of groups.values()){
        if(points.length<3){out.push(...points);continue;}
        const px=points.reduce((s,p)=>s+p.px,0)/points.length,py=points.reduce((s,p)=>s+p.py,0)/points.length;
        const names=[...new Set(points.flatMap(p=>p.entries.map(e=>X.idx.item[e.k].n)))];
        out.push({kind:points[0].kind,px,py,count:points.length,label:points.length+' 处 · 点击放大',
          sub:names.slice(0,4).join('、')+(names.length>4?' 等':''),
          onClick:()=>{this.userMoved=true;this.scale=Math.max(0.9,this.scale*2);this.ox=this.W/2-px*this.scale;this.oy=this.H/2-py*this.scale;this.hover=null;X.showTip(null);this.draw();}});
      }
      return out;
    }
    pick(sx, sy) {
      let best = null, bd = 12 * 12;
      for (const m of this._drawn || this.markers) {
        if (m.kind === 'area') continue;
        const x = this.ox + m.px * this.scale, y = this.oy + m.py * this.scale;
        const d = (x - sx) * (x - sx) + (y - sy) * (y - sy);
        if (d <= bd) { bd = d; best = m; }
      }
      return best;
    }
    tipOf(m) {
      if (m.tip) return m.tip;
      return `<div class="tt-h"><div><b>${X.esc(m.label || '')}</b>${m.sub ? `<small>${X.esc(m.sub)}</small>` : ''}</div></div>`;
    }
    draw() {
      if (this._raf) return;
      this._raf = requestAnimationFrame(() => { this._raf = null; this._draw(); });
    }
    _draw() {
      if (!this.W) return;
      const c = this.ctx, d = this.dpr;
      c.setTransform(d, 0, 0, d, 0, 0);
      c.fillStyle = '#0e1422'; c.fillRect(0, 0, this.W, this.H);
      if (!this.map) return;
      const s = this.scale;
      if (this.img) {
        c.imageSmoothingQuality = 'high';
        c.drawImage(this.img,this.ox,this.oy,this.map.w*s,this.map.h*s);
      }
      const W = this.W, H = this.H;
      // labels for areas first
      c.textAlign = 'center'; c.textBaseline = 'middle';
      this._drawn = this.visibleMarkers();
      for (const m of this._drawn) {
        const x = this.ox + m.px * s, y = this.oy + m.py * s;
        if (x < -80 || y < -40 || x > W + 80 || y > H + 40) continue;
        const st = STY[m.kind] || STY.other;
        if(m.count) {
          c.beginPath(); c.arc(x,y,11,0,Math.PI*2); c.lineWidth=1.4; c.strokeStyle=st.c;
          c.fillStyle='#0b1729'; c.fill(); c.stroke();
          c.font='600 11px "Segoe UI"'; c.fillStyle=st.c; c.fillText(m.count,x,y); continue;
        }
        if (st.shape === 'text') {
          c.font = `600 ${Math.round(13 + 4 * Math.min(s, 1.2))}px "Microsoft YaHei UI",sans-serif`;
          c.lineWidth = 3; c.strokeStyle = 'rgba(5,10,22,.75)'; c.strokeText(m.label, x, y);
          c.fillStyle = 'rgba(255,240,210,.85)'; c.fillText(m.label, x, y);
          continue;
        }
        this.shape(c, st, m.color || st.c, x, y, m === this.hover || m === this.focus);
        if (st.lab != null && (s >= st.lab || this.map.schematic) && m.label) {
          c.font = `${m.kind === 'colony' ? '600 ' : ''}12px "Microsoft YaHei UI",sans-serif`;
          const title=this.map.schematic?m.label.replace(/^拉姆达殖民地前? /,''):m.label;
          const ty=this.map.schematic&&title==='洞内食堂'?y+17:y-st.r-9;
          c.lineWidth = 3; c.strokeStyle = 'rgba(5,10,22,.85)'; c.strokeText(title,x,ty);
          c.fillStyle = m.kind === 'colony' ? '#ffe2a8' : '#e9f2ff'; c.fillText(title,x,ty);
        }
      }
      if (this.focus) {
        const x = this.ox + this.focus.px * s, y = this.oy + this.focus.py * s;
        c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 14, 0, 7); c.stroke();
        c.strokeStyle = 'rgba(92,200,255,.6)'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 19, 0, 7); c.stroke();
      }
    }
    shape(c, st, col, x, y, hi) {
      const r = st.r * (hi ? 1.45 : 1);
      c.save();
      c.shadowColor = col; c.shadowBlur = hi ? 14 : 6;
      c.fillStyle = col; c.strokeStyle = 'rgba(6,10,20,.9)'; c.lineWidth = 1.6;
      c.beginPath();
      switch (st.shape) {
        case 'hex': for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } c.closePath(); break;
        case 'dia': c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); break;
        case 'sq': c.rect(x - r * .8, y - r * .8, r * 1.6, r * 1.6); break;
        case 'tri': c.moveTo(x, y - r); c.lineTo(x + r, y + r * .8); c.lineTo(x - r, y + r * .8); c.closePath(); break;
        case 'star': for (let i = 0; i < 10; i++) { const a = Math.PI / 5 * i - Math.PI / 2, rr = i % 2 ? r * .45 : r; c.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); } c.closePath(); break;
        case 'cross': c.rect(x - r * .3, y - r, r * .6, r * 2); c.rect(x - r, y - r * .3, r * 2, r * .6); break;
        case 'leaf': c.ellipse(x, y, r, r * .7, -Math.PI / 4, 0, 7); break;
        case 'crown': c.arc(x, y, r, 0, 7); break;
        default: c.arc(x, y, r, 0, 7);
      }
      c.fill(); c.shadowBlur = 0; c.stroke();
      if (st.shape === 'crown') { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - r * .55, y + r * .35); c.lineTo(x - r * .55, y - r * .3); c.lineTo(x - r * .2, y); c.lineTo(x, y - r * .45); c.lineTo(x + r * .2, y); c.lineTo(x + r * .55, y - r * .3); c.lineTo(x + r * .55, y + r * .35); c.closePath(); c.fill(); }
      c.restore();
    }
  }
  X.MapView = MapView;

  /* ---- marker builders shared by pages ---- */
  const LOC_KIND = { 0: 'rest', 1: 'secret', 2: 'landmark', 3: 'colony', 4: 'loc', 5: 'area' };
  X.markers = {
    locations(mapId, kinds) {
      const out = [];
      for (const l of X.locations) for (const p of l.pts) {
        if (p.m !== mapId) continue;
        const kind = LOC_KIND[l.cat] || 'loc';
        if (kinds && !kinds[kind]) continue;
        out.push({ x: p.x, z: p.z, kind, label: l.name, sub: { rest: '休息点', secret: '秘境', landmark: '地标', colony: '殖民地', loc: '地点', area: '区域' }[kind] });
      }
      return out;
    },
    mapcol(mapId, types) {
      const out = [];
      for (const o of X.mapcol) {
        if (o.m !== mapId || (types && !types[o.type])) continue;
        const kind = STY[o.type] ? o.type : 'other';
        const NAMES = { container: '物资箱', precious: '贵重品', corpse: '遗体', 'ether-point': '以太矿脉', relic: '遗物', 'kizuna-event': '交流事件', elevator: '升降梯', 'ether-slide': '以太滑索', 'ether-tower': '以太塔', 'enemy-fog': '迷雾王', 'area-battle': '区域战斗', 'ether-lift': '以太电梯', ladder: '梯子', 'enemy-aff': '怪物' };
        const lines = (o.tip || []).map(t => {
          const m = /^(收藏道具|饰品|贵重品|宝石)?\/?(.*?)\s*(?:x(\d+))?$/.exec(t);
          return X.esc(m ? m[2] + (m[3] ? ' ×' + m[3] : '') : t);
        });
        out.push({ source:o, x: o.x, z: o.z, kind, label: NAMES[o.type] || o.type, tip: `<div class="tt-h"><div><b>${NAMES[o.type] || o.type}</b><small>${X.esc(o.region || '')}</small></div></div>${lines.length ? `<div class="tt-e">${lines.join('<br>')}</div>` : ''}` });
      }
      return out;
    },
    unique(mapId) {
      const out = [];
      for (const u of X.unique) for (const p of u.pts || []) {
        if (p.m !== mapId) continue;
        const e = X.idx.enemyHref[u.href];
        out.push({ x: p.x, z: p.z, kind: 'unique', label: u.name, href: X.link.enemy(e || u.href), tip: `<div class="tt-h"><div><b>${X.esc(u.name)}</b><small>珍稀种 · Lv ${X.esc(u.lv)}${u.group ? ' · ' + X.esc(u.group) : ''}</small></div></div><div class="tt-f">点击查看掉落</div>` });
      }
      return out;
    }
  };
  /* maps containing any of these points, ordered by count */
  X.mapsFor = pts => {
    const cnt = {};
    for (const p of pts) { const m = p.m || p[0]; if (X.idx.map[m]) cnt[m] = (cnt[m] || 0) + 1; }
    return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).map(id => ({ id, n: cnt[id], map: X.idx.map[id] }));
  };
})();

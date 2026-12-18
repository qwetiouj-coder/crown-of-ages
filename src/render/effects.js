function fireFrame(key,p,frame,w,h=w,dy=0){
  sprite(key,p.x*16-w/2,p.y*16-h/2+dy,frame,0,w,h);
}
function flames(){
  if(g.h.hp>0&&active(3))fireFrame('aura',g.h,F(g.time*7)%4,auraRadius()*36);
  for(const f of g.fields)if(f.i===2)fireFrame('pool',f,F(g.time*6)%4,f.r*34);
}
function fireFX(){
  const frame=F(g.time*10)%4;
  if(g.orbit&&g.h.hp>0)for(let i=0;i<orbitCount();i++){
    const size=rankOf(0)?25:18;
    fireFrame('sphere',orbitPos(g.h,i),frame,size,size,-6);
  }
  for(const b of g.balls){
    if(b.i===5)continue;
    if(b.delay>0)continue;
    C.save();C.translate(R(b.x*16),R(b.y*16-7));C.rotate(Math.atan2(b.vy,b.vx));
    if(b.i===1){
      const size=R(b.r*37);
      sprite('shot',-size*.7,-size*.3125,frame,0,size,size*.625);
    }else spellTile('arrow',0,0,frame,19);
    C.restore();
  }
  for(const o of g.columns){
    const n=min(3,F(o.age/o.life*4));
    if(o.kind==='pillar')fireFrame(o.kind,o,n,o.r*20,o.r*30,-o.r*14);
    else fireFrame(o.kind,o,n,o.r*34);
  }
  if(!prefs.low)for(const e of g.e)if(e.burn>0)fireFrame('pillar',e,frame,11,16,-7);
  for(const f of fx)if(f.chip){
    const u=.5-f.t;
    rect(f.x*16+f.vx*u,f.y*16-5-f.vy*u+76*u*u,2,2,f.color);
  }
}

function markTarget(a, over) {
  if(a?.k==='gem'&&crystalReady())return;

  if (!a) return;
  let tree = a.v != null,
    b = !!a.k,
    x = a.x * 16,
    y = a.y * 16,
    w = (a.w || 1) * 16,
    d = (a.d || 1) * 16;
  if (tree) y -= 4;
  if (!over) {
    C.fillStyle = 'rgba(255,255,255,.25)';
    C.fillRect(x - w / 2, y - d / 2, w, d);
    return;
  }
  C.save();
  C.strokeStyle = 'white';
  C.lineWidth = max(.8, 2 / scale);
  C.strokeRect(x - w / 2, y - d / 2, w, d);
  let hh = b ? {
    base: 69,
    home: 50,
    farm: 48,
    wood: 60,
    rock: 37,
    gem: 46,
    wall: 20,
    stone: 20
  }[a.k] || 42 : tree ? 39 : 19;
  let top = y + (b ? d / 2 : 0) - hh - 4 + Math.sin(clock * 4) * 1.2;
  let label = tree ? 'Добыча · дерево' : b ? types.includes(a.k) ? 'Добыча · ' + rn[types.indexOf(a.k)].toLowerCase() : defs[a.k][0] : a.guest ? 'Новый житель · ' + a.name : a.name + ' · ' + jobs[a.j];
  C.resetTransform();
  let X = (x - tx) * scale,
    Y = (top - ty) * scale,
    z = clamp(scale * 2.7, 5, 10);
  C.font = 'bold ' + clamp(R(scale * 5), 13, 18) + 'px Arial';
  C.lineJoin = 'round';
  C.textAlign = 'center';
  C.lineWidth = 3;
  C.strokeStyle = '#233126c9';
  C.fillStyle = 'white';
  let pad = C.measureText(label).width / 2 + 6;
  let xx = clamp(X, pad, c.width - pad);
  if (!b && abs(g.h.x - a.x) < 1.2 && g.h.y < a.y) Y = min(Y, (g.h.y * 16 - 27 - ty) * scale);
  // The label and arrow are drawn above the map and belong to this exact object.
  marks.push({x:(xx-pad)/scale+tx,y:(Y-z*1.6-20)/scale+ty,w:2*pad/scale,h:24/scale,target:a});
  marks.push({x:(X-z)/scale+tx,y:(Y-z*1.6)/scale+ty,w:2*z/scale,h:2*z/scale,target:a});
  C.strokeText(label, xx, Y - z * 1.6);
  C.fillText(label, xx, Y - z * 1.6);
  C.beginPath();
  C.moveTo(X - z, Y - z);
  C.lineTo(X + z, Y - z);
  C.lineTo(X, Y);
  C.closePath();
  C.stroke();
  C.fill();
  C.restore();
}

function raidEffects(){
  for(const f of g.fields)if(!f.parts)drawField(f);
  for(const b of g.balls)if(b.i===5&&!(b.delay>0)){
    spellTile('wave',b.x*16,b.y*16,F(g.time*10),b.r*32,undefined,Math.atan2(b.vy,b.vx));
  }
  for(const o of g.events){
    const angle=o.cone?Math.atan2(o.cone.y-o.y,o.cone.x-o.x):0;
    const spread=o.cone?Math.PI/6:Math.PI;
    C.beginPath();C.moveTo(o.x*16,o.y*16);
    C.arc(o.x*16,o.y*16,o.r*16,angle-spread,angle+spread);C.closePath();
    C.fillStyle=o.t>0?'#dd272753':'#ff9229bf';C.fill();C.strokeStyle='#ff5940';C.stroke();
  }
}

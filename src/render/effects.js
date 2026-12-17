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
    if(b.delay>0)continue;
    C.save();C.translate(R(b.x*16),R(b.y*16-7));C.rotate(Math.atan2(b.vy,b.vx));
    if(b.i===1){
      const size=R(b.r*37);
      sprite('shot',-size*.7,-size*.3125,frame,0,size,size*.625);
    }else if(b.i===5){
      for(const [x,color] of [[-5,'#467bad'],[0,'#68deef'],[3,'#dafff4']]){
        C.beginPath();C.arc(x-b.r*9,0,b.r*17,-1,1);
        C.strokeStyle=color;C.lineWidth=x===3?2:5;C.stroke();
      }
    }else{
      rect(-9,-2,11,4,'#53266d');rect(-7,-1,12,2,'#d59efa');
    }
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
  for(const f of g.fields){
    const x=f.x*16,y=f.y*16,r=f.r*16;
    if(f.i===2)continue;
    if(f.parts){
      for(let k=3;k>=0;k--){
        const p=f.parts[k],prev=f.parts[k-1];
        C.save();C.translate(R(p.x*16),R(p.y*16));
        C.rotate(prev?Math.atan2(prev.y-p.y,prev.x-p.x):f.angle);
        C.drawImage(A['serpent'+f.i+'_'+k],-8,-8);C.restore();
      }
      continue;
    }
    if(f.i===20){
      C.save();C.translate(x,y);C.rotate(f.angle);
      const start=f.l===5?-96:0;
      rect(start,-r,96-start,2*r,'#f3c54aa8');rect(start,-2,96-start,4,'#fffada');
      C.restore();continue;
    }
    if(f.i===4){
      const count=f.ids?16:1;
      for(let n=0;n<count;n++){
        const a=n*Math.PI/8,X=x+(f.ids?32:0)*Math.cos(a),Y=y+(f.ids?32:0)*Math.sin(a);
        for(let j=0;j<5;j++)rect(X-5+j,Y-3*j,10-2*j,4,j>2?'#e7ffff':'#68cfff');
      }
      continue;
    }
    if(f.i===23){rect(x-8,y-95,16,96,'#fff38c96');rect(x-2,y-95,4,96,'#fffbd9');}
    C.beginPath();C.arc(x,y,r,0,Math.PI*2);C.fillStyle=f.color+'33';C.fill();
    ring(x,y,r,f.color);
    if(!prefs.low)for(let k=0;k<12;k++){
      const a=k*2.4+g.time*2;
      rect(x+r*.75*Math.sin(a),y+r*.75*Math.cos(a)-4*Math.sin(k+g.time*6),2,3,f.color);
    }
  }
  for(const o of g.events){
    const angle=o.cone?Math.atan2(o.cone.y-o.y,o.cone.x-o.x):0;
    const spread=o.cone?Math.PI/6:Math.PI;
    C.beginPath();C.moveTo(o.x*16,o.y*16);
    C.arc(o.x*16,o.y*16,o.r*16,angle-spread,angle+spread);C.closePath();
    C.fillStyle=o.t>0?'#dd272753':'#ff9229bf';C.fill();C.strokeStyle='#ff5940';C.stroke();
  }
}

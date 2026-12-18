function moveField(f,dt){
  if(f.parts&&(f.turn-=dt)<=0){
    f.angle+=(rand(201)-100)*.01;f.turn=.45;
  }
  f.x+=Math.cos(f.angle)*dt*f.speed;f.y+=Math.sin(f.angle)*dt*f.speed;
  if(f.x<.5||f.x>47.5)f.angle=Math.PI-f.angle;
  if(f.y<.5||f.y>31.5)f.angle=-f.angle;
  f.x=clamp(f.x,.5,47.5);f.y=clamp(f.y,.5,31.5);
}
function dragonStep(f){
  let prev=f;
  for(const p of f.parts){
    const d=dist(prev,p),t=prev===f?1:d>.66?1-.66/d:0;
    p.x+=(prev.x-p.x)*t;p.y+=(prev.y-p.y)*t;prev=p;
  }
  for(const e of g.e)if(e.hp>0&&!(f.hits[e.uid]>g.time)&&f.parts.some(p=>dist(p,e)<=f.r)){
    hit(e,f.damage);f.hits[e.uid]=g.time+1-1e-8;
  }
}
function beamStep(f,dt){
  const h=g.h;
  f.x=h.x;f.y=h.y;f.angle=h.facing??Math.PI/2;
  const dx=Math.cos(f.angle),dy=Math.sin(f.angle);
  for(const e of targetsAt(h,6)){
    const x=e.x-h.x,y=e.y-h.y;
    if((f.l===5||x*dx+y*dy>=0)&&abs(x*dy-y*dx)<=f.r){
      const hp=e.hp;hit(e,f.damage*dt);
      if(f.l>=3)h.hp=min(h.m,h.hp+.1*(hp-max(0,e.hp)));
    }
  }
}
function tickField(f,dt){
  const i=f.i;
  f.t-=dt;
  if(f.speed)moveField(f,dt);
  if(f.parts)dragonStep(f);
  else if(i===20){
    if(g.h.hp<=0)return false;
    beamStep(f,dt);
  }else{
    if(i===6&&f.heal)for(const b of g.b){
      if(!natural(b)&&b.hp>0&&b.hp<b.m/2&&gap(f,b)<=f.r)b.hp=min(b.m/2,b.hp+dt*f.heal/4);
    }
    if(f.heal&&!prefs.low&&F(g.time)!==F(g.time-dt)){
      for(const a of [...living(),...g.allies])if(a.hp<a.m&&dist(a,f)<=f.r)spellFlash('heal',a,26,.55,-15);
    }
    if(f.heal)mend(f,f.r,dt*f.heal);
    const eclipse=i===23&&g.fields.some(u=>u.i===19);
    for(const e of targetsAt(f,f.r)){
      if(i===4&&f.ids&&abs(dist(e,f)-2)<.45&&!f.ids.includes(e.uid)){
        f.ids.push(e.uid);iceSpike(e,5,f.spike);
      }
      if(i===6)e.wet=g.time+4;
      if(i===5)e.chill=g.time+.25;
      if(i===17&&f.l===5)e.damp=g.time+.15;
      if(i===9){
        if(!isBoss(e.v))move(e,f,dt);else e.heavy=g.time+.1;
        if(active(1))ignite(e,0);
        if(f.t<=1e-8&&f.l===5){pushAway(e,f,1.5);hit(e,10*f.power);}
      }
      if(f.damage)hit(e,dt*f.damage*(eclipse?1.25:1));
      if(i===23&&f.l===5&&e.hp<=0&&!isBoss(e.v)&&g.allies.length<16){
        const [,speed,d,rate]=stats[e.v];
        g.allies.push({source:i,x:e.x,y:e.y,hp:e.m,m:e.m,speed,d,rate,cd:0,life:10,j:5+e.v});
      }
    }
  }
  return f.t>1e-8;
}
function spells(dt){
  const h=g.h;
  for(const a of [h,...g.b,...g.p,...g.allies])if(a.until&&a.until<=g.time){releaseWard(a);a.shield=0;a.until=0;}
  if(h.water&&h.water<=g.time+1e-8){
    spellFlash('splash',h,rankOf(7)===5?96:36,.4,-6);
    h.water=0;
    if(rankOf(7)===5){
      ripple(7,h,3);
      for(const e of targetsAt(h,3)){
        pushAway(e,h,1.5);hit(e,10*elementalPower('water'));e.damp=g.time+3;
      }
    }
  }
  if(h.hp>0)for(const i of g.slots){
    if(i===4&&rankOf(i)===5&&(g.iceAt??=g.time+8)<=g.time+1e-8){
      makeField(i,h,2,2.45,{ids:[],spike:46*elementalPower('water')});g.iceAt=g.time+8;
    }
    if(i<4||g.cool[i]>0)continue;
    const a=near(h,targetsAt(h,i===10?4:i===5?8:i===20?6:9));
    if(a||i===7)cast(i,a);
  }
  projectiles(dt);
  // A wall of ice can add individual spikes while its own field is ticking.
  const current=g.fields.slice();
  for(const f of current)if(!tickField(f,dt))g.fields.splice(g.fields.indexOf(f),1);
  g.allies=g.allies.filter(a=>{
    if(a.hp<=0||(a.life-=dt)<=0)return false;
    a.cd-=dt;
    const t=near(a,g.e.filter(e=>e.hp>0));
    if(t&&dist(a,t)>.85)go(a,{x:F(t.x)+.5,y:F(t.y)+.5},a.speed*dt);
    else if(t&&a.cd<=0){bolt(a,t,a.d,teal);a.cd=a.rate;}
    return true;
  });
}

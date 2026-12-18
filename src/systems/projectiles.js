function cameraBounds(){
  if(!scale||!c.width||!c.height)return [0,48,0,32];
  return [max(0,tx/16),min(48,(tx+c.width/scale)/16),max(0,ty/16),min(32,(ty+c.height/scale)/16)];
}
function shoot(i,p,angle,speed,life,r,damage,l){
  g.balls.push({i,x:p.x,y:p.y,vx:Math.cos(angle),vy:Math.sin(angle),speed,life,r,damage,l,ids:[]});
}
function launchWaves(targets,l,power){
  const h=g.h;
  for(const first of targets){
    let target=first;
    for(let depth=0;depth<8;depth++){
      const angle=Math.atan2(target.y-h.y,target.x-h.x);
      shoot(5,h,angle,l>=4?8:6,l>=4?1:1.35,l>=2?1.55:1,[22,32,37,42,47,47][l]*power,l);
      g.balls.at(-1).delay=depth*.18;
      if(l!==5||rand(2))break;
      const others=targetsAt(h,8).filter(e=>e!==target);
      target=others[rand(others.length)]||first;
    }
  }
}
function rebound(b){
  const [left,right,top,bottom]=cameraBounds();
  const x=clamp(b.x,left,right),y=clamp(b.y,top,bottom);
  if(x===b.x&&y===b.y)return true;
  if(b.l!==5||b.reflected)return false;
  if(x!==b.x)b.vx*=-1;
  if(y!==b.y)b.vy*=-1;
  Object.assign(b,{x,y,reflected:true,ids:[]});
  return true;
}
function projectiles(dt){
  const h=g.h;
  g.balls=g.balls.filter(b=>{
    if(b.delay>0){b.delay-=dt;return true;}
    const step=b.speed*dt;
    let landed=false;
    if(b.returning){
      const d=dist(h,b)||.001;
      b.vx=(h.x-b.x)/d;b.vy=(h.y-b.y)/d;landed=d<=step;
    }
    b.x+=b.vx*step;b.y+=b.vy*step;
    if(b.i===16&&!rebound(b))return false;
    for(const e of targetsAt(b,b.r)){
      if(b.ids.includes(e.uid))continue;
      b.ids.push(e.uid);
      if(b.i===1){
        ignite(e,b.damage);
        if(active(21)){mend(e,1.5,8);spellFlash('impact',e,24,.35,-7);}
      }else{
        hit(e,b.damage);
        if(b.i===5){spellFlash('drops',e,18,.3,-6);e.wet=g.time+4;pushAway(e,b,1.1);}
      }
    }
    if(landed)return false;
    if((b.life-=dt)>1e-8)return true;
    if(b.i===1&&b.l===5&&!b.returning){
      // A fresh hit list allows exactly one further hit per enemy on the return trip.
      Object.assign(b,{life:8,returning:true,ids:[]});
      return true;
    }
    return false;
  });
}

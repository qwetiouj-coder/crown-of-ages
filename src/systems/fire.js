function ignite(e,d){
  if(e.hp<=0)return;
  hit(e,d);e.burn=3;e.fire=2*elementalPower('fire');
}

const orbitCount=()=>2+(rankOf(0)>=2)+(rankOf(0)>=4);
const auraRadius=()=>2.65+.25*min(4,rankOf(3));

function orbitPos(h,i){
  const level=rankOf(0),r=level?2.1:1.65;
  const a=g.orbit.angle+i*2*Math.PI/orbitCount();
  return {x:h.x+r*Math.cos(a),y:h.y+r*Math.sin(a)};
}
function updateOrbit(h,dt,power){
  const l=rankOf(0);
  if(!g.orbit&&!g.cool[0]){
    g.cool[0]=cooldown(0);
    g.orbit={age:0,angle:0};
  }
  if(!g.orbit)return;
  g.orbit.age+=dt;
  g.orbit.angle+=dt*(l>=3?5:3.5);
  const end=g.orbit.age>=3-1e-8;
  for(let i=0;i<orbitCount();i++){
    const p=orbitPos(h,i);
    for(const e of targetsAt(p,l?.9:.7))if(!(e.orbHit>g.time)){
      ignite(e,[14,24,29,34,39,39][l]*power);
      e.orbHit=g.time+.48;
    }
    if(end&&l===5){
      fireAnim('burst',p,1,.4);
      for(const e of targetsAt(p,1))ignite(e,15*power);
    }
  }
  if(end)g.orbit=null;
}
function fireAnim(kind,p,r,life){
  g.columns.push({kind,x:p.x,y:p.y,r,age:0,life});
}
function autoFire(dt){
  const h=g.h,power=elementalPower('fire');
  if(h.hp>0){
    if(active(0))updateOrbit(h,dt,power);
    for(const i of [1,2])if(active(i)&&!g.cool[i]){
      const l=rankOf(i),list=pickTargets(1+(l>=1)+(l>=3),8,false);
      if(!list.length)continue;
      g.cool[i]=cooldown(i);
      for(const a of list){
        if(i===1){
          shoot(i,h,Math.atan2(a.y-h.y,a.x-h.x),l>=2?15:12,l===5?3:1,
            .78+.18*(l>=2)+.18*(l>=4),[23,33,38,43,48,48][l]*power,l);
        }else{
          const r=l>=2?2.5:2;
          fireAnim('pillar',a,r,.6);
          for(const e of targetsAt(a,r)){
            ignite(e,[24,34,39,39,44,44][l]*power);
            if(l>=4)stun(e,1.8);
          }
          if(l===5)makeField(2,a,5,r,{damage:5*power});
        }
      }
    }
    if(active(3)){
      const l=rankOf(3),r=auraRadius(),pulse=l===5&&(g.pulseAt??=g.time+5)<=g.time+1e-8;
      if(pulse){g.pulseAt=g.time+5;fireAnim('pulse',h,r,.5);}
      for(const e of targetsAt(h,r)){
        ignite(e,((5+3*min(l,4))*dt+(pulse?10:0))*power);
        if(pulse)pushAway(e,h,1.5);
      }
    }
  }
  g.columns=g.columns.filter(o=>(o.age+=dt)<o.life);
}

const bosses={10:4,20:5,30:6};
const isBoss=v=>v>=4&&v<=6;
en.push('Лич','Древний дракон','Скелет','Волк','Каменный громила');
stats.push([1800,.8,12,1.8,6],[3200,.6,22,2,1.5],[35,1.4,6,1.2,.9],[28,2.4,6,1,.8],[135,.7,12,2,1]);
function bossCast(e,dt){
  if(e.v!==5&&e.v!==6)return;
  const target=g.h.hp>0?g.h:base();
  const circle=(a,r,damage)=>g.events.push({x:a.x,y:a.y,r,damage,t:1.5,boss:e.uid});
  e.ritual-=dt;
  if(e.v===5){
    if(e.special<=0){
      for(let i=0;i<4&&g.e.length<80;i++){
        g.e.push({x:e.x,y:e.y,v:7,hp:35,m:35,mul:1,cd:.5,uid:++g.uid,reward:0,n:e.n,special:9});
      }
      e.special=10;
    }
    if(e.ritual<=0){circle(target,2,30);e.ritual=12;}
  }else{
    if(e.special<=0){
      g.events.push({x:e.x,y:e.y,t:1.5,life:3,r:6,boss:e.uid,cone:{x:target.x,y:target.y}});
      e.special=9;
    }
    if(e.ritual<=0){
      for(const a of [...living(),...g.b.filter(b=>!natural(b))].sort((a,b)=>dist(a,e)-dist(b,e)).slice(0,3))circle(a,1.5,25);
      e.ritual=14;
    }
  }
}
function inCone(a,t,b,r,cos=.866){
  return dist(a,b)<=r && (b.x-a.x)*(t.x-a.x)+(b.y-a.y)*(t.y-a.y)>=cos*dist(a,b)*dist(a,t);
}
function breath(o,dt){
  o.life-=dt;
  for(const a of [...living(),...g.allies,...g.b.filter(b=>!natural(b))])
    if(inCone(o,o.cone,a,o.r))hit(a,15*dt,g.e.find(e=>e.uid===o.boss));
}
function defenses(dt){
  for(const b of g.b){
    if(b.k!=='cannon'||b.hp<=0)continue;
    b.cd=(b.cd||0)-dt;
    if(b.cd>0)continue;
    const e=near(b,g.e.filter(a=>a.hp>0&&dist(a,b)<=7));
    if(e){b.angle=Math.atan2(e.y-b.y,e.x-b.x)+Math.PI/2;bolt(b,e,18+g.wave,'#ffb956');b.cd=1.2;tone(95);}
  }
}

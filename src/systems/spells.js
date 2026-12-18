const spellColors=['#ff8439','#62cbff','#8dffdc','#e9b068','#cb95ff','#ffef96'];
const combos=[
  [1,9,'Огненный смерч','Вихрь поджигает врагов'],
  [8,5,'Грозовая туча','Молния получает ещё одну цель и удваивает урон по мокрым'],
  [5,13,'Болото','Волна оставляет исцеляющую топь'],
  [13,17,'Некрополь','Смертельное землетрясение призывает скелетов'],
  [19,23,'Затмение','Дракон тьмы усиливает солнечные лучи на 25%'],
  [1,21,'Священное пламя','Сквозной шар лечит союзников']
];
const active=i=>g.slots.includes(i);
const targetsAt=(p,r)=>g.e.filter(e=>e.hp>0&&dist(e,p)<=r);
function pickTargets(n,r=9,random=true){
  const pool=targetsAt(g.h,r),out=[];
  if(!random)return pool.sort((a,b)=>dist(g.h,a)-dist(g.h,b)).slice(0,n);
  while(pool.length&&out.length<n)out.push(pool.splice(rand(pool.length),1)[0]);
  return out;
}
function mend(center,r,n){
  for(const a of [...living(),...g.allies])if(a.hp>0&&dist(a,center)<=r)a.hp=min(a.m,a.hp+n);
}
function barrier(a,n,t,ward="stone"){
  if(!a)return;
  a.ward=ward;
  if(ward==="stone")spellFlash("shell",a,a.k?a.w*16+14:34,.45);
  a.shield=max(a.shield||0,n);a.until=g.time+t;
}
function summon(i,count,life,hp,speed,d,rate){
  g.allies=g.allies.filter(a=>a.source!==i);
  while(count-->0)g.allies.push({source:i,x:g.h.x,y:g.h.y,hp,m:hp,speed,d,rate,cd:0,life,j:i===15?15:17});
}
function pushAway(e,p,d){
  if(isBoss(e.v))return;
  const a=Math.atan2(e.y-p.y,e.x-p.x);
  for(let left=d;left>1e-8;left-=.2){
    const step=min(.2,left),x=e.x+Math.cos(a)*step,y=e.y+Math.sin(a)*step;
    if(block(x,y))break;
    e.x=x;e.y=y;
  }
  e.next=null;
}
function stun(e,t){
  if(isBoss(e.v)){e.heavy=g.time+t;return false;}
  if((e.stun||-2)+1>g.time)return false;
  e.stun=g.time+t;return true;
}
function ripple(i,p,r){
  fx.push({x:p.x,y:p.y,r,t:.36,color:spellColors[F(i/4)]});
}
function makeField(i,p,t,r,data={}){
  const f={i,x:p.x,y:p.y,t,r,color:spellColors[F(i/4)],...data};
  g.fields.push(f);
  return f;
}
function iceSpike(e,l,d){
  hit(e,d);
  if(stun(e,1.4))e.airborne=g.time+1.4;
  if(l>=4)for(const t of targetsAt(e,1.2))if(t!==e)hit(t,d/2);
  makeField(4,e,.45,.45);
}
function ricochet(i,a,l,power){
  const lightning=i===8,chain=new Set();
  const maxHits=lightning?3+active(5)+(l>=2):2+(l>=2);
  const d=power*(18+5*(l>=1)+5*(l>=(lightning?4:2)));
  let from=g.h,angle=0;
  while(a&&chain.size<maxHits){
    angle=Math.atan2(a.y-from.y,a.x-from.x);
    bolt(from,a,d*(lightning?.7**chain.size*(active(5)&&a.wet>g.time?2:1):1),spellColors[F(i/4)],lightning?"lightning":"arrow");
    chain.add(a);from=a;a=near(from,targetsAt(from,3).filter(e=>!chain.has(e)));
  }
  if(lightning&&l===5){
    ripple(i,from,1);
    for(const t of targetsAt(from,1))hit(t,10*power);
  }else if(!lightning&&l>=4){
    for(const sign of [-1,1])shoot(i,from,angle+sign*.8,10,5,.55,d/2,l);
  }
}
function airStrike(l,power){
  const strike=e=>{
    hit(e,[15,25,30,30,35,40][l]*power);
    if(l>=2)pushAway(e,g.h,1);
    spellFlash('strike',e,24);
    return e.hp<=0;
  };
  const kills=pickTargets(1+(l>=1)+(l>=4)).map(strike);
  if(l===5&&kills.includes(true)){
    const [x,X,y,Y]=cameraBounds();
    for(const e of g.e)if(e.hp>0&&e.x>=x&&e.x<=X&&e.y>=y&&e.y<=Y)strike(e);
  }
}
function cast(i,a){
  const h=g.h,l=rankOf(i),school=F(i/4),power=elementalPower(ELEMENTS[school][0]);
  const multi=1+(l>=1)+(l>=3),radius=2.5+.5*(l>=2);
  g.cool[i]=cooldown(i);tone(350+school*65,.023);
  switch(i){
    case 4:for(const e of pickTargets(multi))iceSpike(e,l,[16,26,31,36,41,46][l]*power);break;
    case 5:
      launchWaves(pickTargets(multi,8,false),l,power);
      if(active(13))makeField(i,a,4,2,{heal:2});
      break;
    case 6:{
      const t=l>=4?7:5,r=l?3:2.5;
      makeField(i,h,t,r,{heal:l>=2?5:4,damage:l>=3?2*power:0});
      if(l===5)makeField(i,a,t,r,{speed:1.2,angle:rand(628)/100,damage:5*power});
      break;
    }
    case 7:h.water=g.time+(l>=4?3:l?2.5:2);break;
    case 8:ricochet(i,a,l,power);break;
    case 9:makeField(i,a,l>=3?4:3,radius-.5,{damage:(l?8:6)*power,l,power});break;
    case 10:
      for(const e of targetsAt(h,4))if(inCone(h,a,e,4)){
        pushAway(e,h,l?3:2);if(l===5)hit(e,15*power);
      }
      spellFlash('gust', {x:(h.x+a.x)/2,y:(h.y+a.y)/2},48,.4,-5,Math.atan2(a.y-h.y,a.x-h.x));
      h.wind=g.time+(l>=2?5:4);ripple(i,h,4);break;
    case 11:airStrike(l,power);break;
    case 12:
      for(const t of pickTargets(multi)){
        const r=radius-.5;
        for(const e of targetsAt(t,r)){
          hit(e,(22+5*min(l,4))*power);if(l>=4)stun(e,2);
        }
        spellFlash('meteor',t,38,.44,-12);
        ripple(i,t,r);makeField(i,t,l===5?5:.4,r,{damage:l===5?6*power:0});
      }
      break;
    case 13:{
      let killed=false;
      for(const e of targetsAt(a,radius)){
        hit(e,(28+5*(l>=1)+5*(l>=4))*power);e.chill=g.time+3;
        if(l===5)stun(e,1);
        if(e.hp<=0)killed=true;
      }
      if(killed&&active(17))summon(13,2,8,30,2,5,1);
      spellFlash('quake',a,radius*32,.65);
      ripple(i,a,radius);break;
    }
    case 14:{
      const t=l>=3?8:6,n=l?75:60;
      barrier(g.b.filter(b=>!natural(b)).sort((a,b)=>a.hp/a.m-b.hp/b.m)[0],n,t);
      h.skin=g.time+t;if(l===5)barrier(h,n,t);break;
    }
    case 15:spellFlash('summon',h,52,.65);summon(i,l===5?2:1,l>=3?20:15,l?200:160,1.5,(l>=2?16:12)*power,1.2);break;
    case 16:for(const t of pickTargets(multi,9,false))ricochet(i,t,l,power);break;
    case 17:makeField(i,a,l>=3?5:4,radius,{damage:(l?10:8)*power,l});break;
    case 18:
      for(const e of targetsAt(a,radius)){e.cursed=g.time+(l>=3?7:5);e.hex=l;spellFlash('curse',e,23,.4,-15);}
      ripple(i,a,radius);break;
    case 19:case 21:
      for(let n=0;n<(l===5?2:1);n++){
        const parts=Array.from({length:4},()=>({x:h.x,y:h.y}));
        makeField(i,h,l?8:6,.72,{parts,hits:{},damage:(22+l*5)*power,angle:rand(628)/100,speed:3.6,turn:0});
      }
      break;
    case 20:
      g.fields=g.fields.filter(f=>f.i!==20);
      makeField(i,h,l>=2?6:5,l?.6:.32,{damage:(10+2*min(l,2))*power,l});
      break;
    case 22:
      for(const t of [...living(),...g.allies,...g.b.filter(b=>!natural(b))])if(gap(h,t)<=radius){
        barrier(t,l?45:35,l>=3?8:6,'light');
        if(l===5&&!t.k){
          if(t.hp<t.m)spellFlash('heal',t,30,.6,-15);
          t.hp=min(t.m,t.hp+10);
        }
      }
      spellFlash('waveLight',h,radius*32,.45);break;
    case 23:
      for(const t of pickTargets(1+(l>=1)+(l>=4))){
        makeField(i,t,5,l>=3?2.5:2,{damage:(5+(l>=1)+(l>=4))*power,speed:l>=2?.65:0,angle:rand(628)/100,l});
      }
      break;
  }
}

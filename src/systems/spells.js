const spellColors=['#ff8439','#62cbff','#8dffdc','#e9b068','#cb95ff','#ffef96'];
const combos=[[1,9,'Огненный смерч','Вихрь поджигает врагов'],[8,5,'Грозовая туча','Молния бьёт до 4 целей и вдвое сильнее по мокрым'],[5,13,'Болото','За волной остаётся исцеляющая топь'],[13,17,'Некрополь','Смертельное землетрясение призывает скелетов'],[19,23,'Затмение','Живые тени усиливают суд'],[1,21,'Священное пламя','Сквозной шар лечит союзников']];
const active=i=>g.slots.includes(i);
for(const [name,delay,effect] of [
  ['Ледяной шип',4,'16 урона и замедление на 3 с'],
  ['Волна',10,'22 урона, отбрасывание и мокрота в конусе'],
  ['Дождь',18,'5 с лечит союзников на 4 HP/с и смачивает врагов'],
  ['Буря',32,'5 с наносит 10 урона/с и замедляет врагов'],
  ['Молния',5,'18 урона с переходом на две соседние цели'],
  ['Вихрь',12,'3 с стягивает врагов и наносит 6 урона/с'],
  ['Порыв',14,'Отбрасывает врагов и ускоряет шамана на 25% на 4 с'],
  ['Гроза',32,'5 раз бьёт до трёх врагов по 16 урона'],
  ['Валун',5,'22 урона, оглушает на 0,6 с'],
  ['Землетрясение',12,'28 урона и замедление в радиусе 2,5'],
  ['Каменная кожа',18,'60 щита на 6 с для повреждённого здания или палатки'],
  ['Голем',35,'Призывает защитника с 160 HP на 15 с'],
  ['Тёмная стрела',4,'18 урона, возвращает 20% снятых HP'],
  ['Бездна',10,'4 с наносит 8 урона/с в радиусе 2,5'],
  ['Проклятие',16,'Повышает входящий урон врагов на 20% на 5 с'],
  ['Тени',35,'Три тени с 35 HP сражаются 12 с'],
  ['Луч',5,'20 урона всем врагам на линии длиной 6'],
  ['Вспышка',12,'24 урона и лечение на 15 HP в радиусе 2,5'],
  ['Благословение',18,'35 щита союзникам и зданиям рядом на 6 с'],
  ['Суд',32,'После 1 с наносит 65 урона и лечит на 25 HP']
]){
  sk.push(name);cd.push(delay);desc.push(effect+' · каждые '+delay+' с');
}
function mend(center,r,n){
  for(const a of [...living(),...g.allies])if(a.hp>0&&dist(a,center)<=r)a.hp=min(a.m,a.hp+n);
}
function barrier(a,n){
  a.shield=max(a.shield||0,n);a.until=g.time+6;
}
function summon(i,count,life,hp,speed,d,rate){
  g.allies=g.allies.filter(a=>a.source!==i);
  while(count-->0)g.allies.push({source:i,x:g.h.x,y:g.h.y,hp,m:hp,speed,d,rate,cd:0,life,j:i===15?15:i===19?16:17});
}
function cast(i,a){
  const h=g.h,school=F(i/4),color=spellColors[school],mult=.75+.25*g.skill[i];
  const power=elementalPower(ELEMENTS[school][0])*mult;
  const nearby=(p,r)=>g.e.filter(e=>e.hp>0&&dist(e,p)<=r);
  const area=(seconds,r,center=a,id=i)=>g.fields.push({i:id,x:center.x,y:center.y,r,t:seconds,power,next:0,color});
  const ray=(t,d)=>bolt(h,t,d*power,color);
  const pulse=(p,r)=>fx.push({x:p.x,y:p.y,r,t:.36,color});
  g.cool[i]=cd[i];tone(350+school*65,.023);
  switch(i){
    case 4:ray(a,16);a.chill=g.time+3;break;
    case 5:case 10:
      for(const e of nearby(h,i===5?5:4))if(inCone(h,a,e,5)){
        if(i===5){ray(e,22);e.wet=g.time+4;}
        if(!isBoss(e.v))for(let k=0;k<(i===5?5:10);k++)move(e,{x:2*e.x-h.x,y:2*e.y-h.y},.2);
      }
      if(i===10)h.wind=g.time+4;
      if(i===5&&active(13))area(4,2,a,25);
      pulse(a,1);break;
    case 6:area(5,2.5,h);break;
    case 7:area(5,3);break;
    case 8:{
      const chain=new Set();
      let from=h;
      while(a&&chain.size<(active(5)?4:3)){
        bolt(from,a,18*power*.7**chain.size*(active(5)&&a.wet>g.time?2:1),color);
        chain.add(a);from=a;a=near(from,nearby(from,2).filter(e=>!chain.has(e)));
      }
      break;
    }
    case 9:area(3,2);break;
    case 11:area(5,3);break;
    case 12:ray(a,22);a.stun=g.time+.6;break;
    case 13:{
      let killed=false;
      for(const e of nearby(a,2.5)){hit(e,28*power);e.chill=g.time+3;if(e.hp<=0)killed=true;}
      if(killed&&active(17))summon(13,2,8,30,2,5,1);
      pulse(a,2.5);break;
    }
    case 14:barrier(g.b.filter(b=>!natural(b)).sort((a,b)=>a.hp/a.m-b.hp/b.m)[0],60*mult);break;
    case 15:summon(i,1,15,160*mult,1.5,12*power,1.2);break;
    case 16:{const hp=a.hp;ray(a,18);h.hp=min(h.m,h.hp+.2*(hp-max(0,a.hp)));break;}
    case 17:area(4,2.5);break;
    case 18:for(const e of nearby(a,2.5))e.cursed=g.time+5;pulse(a,2.5);break;
    case 19:summon(i,3,12,35*mult,3,6*power,.8);break;
    case 20:for(const e of nearby(h,6))if(inCone(h,a,e,6,0)&&abs((e.x-h.x)*(a.y-h.y)-(e.y-h.y)*(a.x-h.x))<=.25*dist(h,a))ray(e,20);break;
    case 21:for(const e of nearby(a,2.5))hit(e,24*power);mend(a,2.5,15*mult);pulse(a,2.5);break;
    case 22:for(const t of [...living(),...g.b.filter(b=>!natural(b))])if(gap(h,t)<=2.5)barrier(t,35*mult);pulse(h,2.5);break;
    case 23:area(1,3);break;
  }
}
function spells(dt){
  for(const a of [g.h,...g.b,...g.p])if(a.until&&a.until<=g.time){a.shield=0;a.until=0;}
  if(g.h.hp>0&&g.e.length)for(const i of g.slots){
    if(i<4||g.cool[i]>0)continue;
    const r=i===10?4:i===5?5:i===20?6:9;
    const a=near(g.h,g.e.filter(e=>e.hp>0&&dist(e,g.h)<=r));
    if(a)cast(i,a);
  }
  g.fields=g.fields.filter(f=>{
    const i=f.i;
    f.t-=dt;
    const eclipse=i===23&&g.allies.some(a=>a.source===19&&a.hp>0);
    const r=f.r+(eclipse?1:0);
    const targets=g.e.filter(e=>e.hp>0&&dist(e,f)<=r);
    if(i===23){
      if(f.t>1e-8)return true;
      for(const e of targets)hit(e,65*f.power*(eclipse?1.25:1));
      mend(f,r,25);fx.push({...f,t:.3,r});return false;
    }
    if(i===11){
      if((f.next-=dt)<=1e-8){
        for(const e of targets.sort((a,b)=>dist(f,a)-dist(f,b)).slice(0,3))bolt(f,e,16*f.power,f.color);
        f.next=1;
      }
    }else{
      if(i===6||i===25)mend(f,r,dt*(i===6?4:2));
      for(const e of targets){
        if(i===6||i===7)e.wet=g.time+4;
        if(i===7||i===25)e.chill=g.time+.25;
        if(i===9){
          if(!isBoss(e.v))move(e,f,dt);
          if(active(1))ignite(e,0);
        }
        hit(e,dt*f.power*(i===7?10:i===9?6:i===17?8:0));
      }
    }
    return f.t>1e-8;
  });
  g.allies=g.allies.filter(a=>{
    if(a.hp<=0||(a.life-=dt)<=0)return false;
    a.cd-=dt;
    const t=near(a,g.e.filter(e=>e.hp>0));
    if(t&&dist(a,t)>.85)go(a,{x:F(t.x)+.5,y:F(t.y)+.5},a.speed*dt);
    else if(t&&a.cd<=0){bolt(a,t,a.d,teal);a.cd=a.rate;}
    return true;
  });
}

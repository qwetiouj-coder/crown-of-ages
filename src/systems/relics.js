perk('settler',0,'Староста',36,'Дополнительная палатка на старте',1,25,1);
perk('scythe',0,'Коса','build','Добавляет косу в добычу',1,20,1);
perk('prism',0,'Боевой кристалл',28,'Добавляет взрывной кристалл в добычу',1,25,1);

function runDefaults(){
  return {abilityRev:2,seed:1+F(Math.random()*2147483645),elements:[0],allies:[],fields:[],
    bag:[],worn:Array(5).fill(null),deaths:0,lost:0,bossKills:0};
}
const qualities=['Обычный','Редкий','Эпический','Легендарный'];
const gearNames=['Шлем','Нагрудник','Перчатки','Сапоги'];
const weapons=[['Посох',10,.8,5],['Жезл',4,.28,4],['Коса',16,1,1.5],['Кристалл',22,1.6,5]];
const smithCosts=[20,30,45,65,90];
function rankText(p){
  return ['Обычный','Редкий','Легендарный'][p.rank||0]+
    (['',' · Проворный (+20% к работе)',' · Удачливый (шанс удвоения 10%)',' · Выносливый (+20 HP)'][p.talent||0]);
}
function gearValue(i,a=g.worn[i]){
  if(!a)return 0;
  const baseStat=i===4?weapons[a.type][1]*[1,1.2,1.5,1.9][a.q]:
    [[8,12,18,26],[15,22,32,45],[4,6,9,13],[3,5,7,10]][i][a.q];
  return R(baseStat*(1+a.lv*.1));
}
function updateHealth(){
  const h=g.h,m=100+bonus('hp')+15*g.buff[1]+gearValue(0)+gearValue(1);
  h.hp=max(0,h.hp*m/h.m);
  h.m=m;
}
function weaponStats(){
  const a=g.worn[4];
  return a?[gearValue(4),...weapons[a.type].slice(2)]:[8,.8,5];
}
function skinDamage(h){
  return h.skin>g.time?3+2*(rankOf(14)>=2)+5*(rankOf(14)===5):0;
}
function strike(h,b,w){
  const a=g.worn[4],d=(w[0]+skinDamage(h)+bonus('staff'))*power();
  const color=a?spellColors[a.el]:'#fff5a1';
  h.cast=g.time+.18;
  for(const e of g.e){
    if(e.hp<=0 || (e!==b && !(a?.type===2&&inCone(h,b,e,1.5,.707)&&clearLine(h,e)) &&
       !(a?.type===3&&dist(e,b)<=1)))continue;
    bolt(h,e,d,color,a?.el===5&&a.type!==2?(a.type===3?'orb':'bolt'):undefined);
    if(!a||!g.elements.includes(a.el))continue;
    if(a.el===0)ignite(e,0);
    if(a.el===1)e.chill=g.time+1;
    if(a.el===2&&rand(5)===0)hit(e,d*.6);
    if(a.el===3&&rand(6)===0)e.stun=g.time+.4;
    if(a.el===4)h.hp=min(h.m,h.hp+d*.08);
    if(a.el===5)base().hp=min(base().m,base().hp+.7);
  }
  tone(260,.025);
}
function loot(boss=false){
  if(!boss&&(!find('fire')||g.bag.length>=20||!pay([0,0,0,0,15])))return;
  const roll=rand(100),q=max(boss?2:0,roll<60?0:roll<90?1:roll<99?2:3);
  const el=rand(2)?g.elements[0]:(g.elements[0]+1+rand(5))%6;
  const pool=[0,1];
  if(bonus('scythe'))pool.push(2);
  if(bonus('prism'))pool.push(3);
  const a={slot:rand(boss?5:4),type:pool[rand(pool.length)],q,el,lv:0};
  g.bag.push(a);
  if(!boss){
    save();
    revealReward(find('fire'),gearNames[a.slot],'gear'+a.slot,qualities[a.q],statLabel(a));
  }
}
function gearLabel(a){
  const i=a.slot;
  return (i===4?weapons[a.type][0]:gearNames[i])+' +'+a.lv+' · '+ELEMENTS[a.el][1]+' · '+qualities[a.q];
}
function statLabel(a){
  return '+'+gearValue(a.slot,a)+[' HP',' HP','% урона','% скорости',' урона за удар'][a.slot];
}
function itemCell(a,i,worn){
  const name=a?gearLabel(a):worn?gearNames[i]||'Оружие':'Свободно';
  const icon=a?'gear'+a.slot:worn?'gear'+i:null;
  return '<button class="itemCell '+(a?'q'+a.q:'empty')+'" aria-label="'+name+'" title="'+name+'" '+
    (a?'onclick="inspectItem('+i+','+worn+')"':'disabled')+'>'+(icon?img(icon):'')+
    (a&&a.lv?'<b>+'+a.lv+'</b>':'')+'</button>';
}
function inventory(){
  const h=g.h,speed=walkSpeed(h);
  const damage=R((weaponStats()[0]+bonus('staff')+skinDamage(h))*power());
  const stats=[['heart',Math.ceil(h.hp)+'/'+h.m,'Здоровье'],['gear3',speed.toFixed(2),'Тайлов в секунду'],['gear4',damage,'Урон'],['shield',R(bonus('armor')*100)+'%','Броня']];
  const left='<div class="doll"><div class="wear">'+g.worn.map((a,i)=>itemCell(a,i,true)).join('')+
    '</div><div class="figure">'+img('p-1_0')+'<div class="attributes">'+stats.map(([icon,value,title])=>'<span title="'+title+'">'+img(icon)+value+'</span>').join('')+'</div></div></div>';
  const bag=Array.from({length:max(20,g.bag.length)},(_,i)=>itemCell(g.bag[i],i,false)).join('');
  menu('Снаряжение','<div class="equipment">'+left+'<div class="pack">'+bag+'</div></div>');
  $('panel').className='equipmentPanel';
}
function inspectItem(i,worn){
  const a=(worn?g.worn:g.bag)[i],p=smithCosts[a.lv],args=i+','+worn;
  const current=g.worn[a.slot];
  let s='<p>'+statLabel(a)+(current&&!worn?' · сейчас '+statLabel(current):'')+'</p>';
  if(a.slot===4)s+='<p>Интервал '+weapons[a.type][2]+' с · дальность '+weapons[a.type][3]+'. '+['Поджог','Замедление','Шанс дополнительного урона','Оглушение','Вампиризм','Ремонт палатки'][a.el]+(g.elements.includes(a.el)?' активно':' при совпадении стихии')+'</p>';
  s+=btn(worn?'Снять':'Надеть','equip('+args+')',worn&&g.bag.length>=20?'Рюкзак полон':'',worn&&g.bag.length>=20);
  if(p)s+=btn('Улучшить до +'+(a.lv+1),'forgeItem('+args+')',find('forge')?price([0,0,0,0,p]):'Нужна кузница',!find('forge')||g.r[4]<p);
  if(!worn)s+=btn('Продать '+price([0,0,0,[5,10,20,40][a.q]]),'sellItem('+i+')');
  menu(gearLabel(a),s+btn('Назад','inventory()'));
}
function equip(i,worn){
  if(worn&&g.bag.length>=20)return;
  if(worn){g.bag.push(g.worn[i]);g.worn[i]=null;}
  else{
    const a=g.bag.splice(i,1)[0];
    if(g.worn[a.slot])g.bag.push(g.worn[a.slot]);
    g.worn[a.slot]=a;
  }
  updateHealth();save();inventory();
}
function forgeItem(i,worn){
  const a=(worn?g.worn:g.bag)[i];
  if(!find('forge')||a.lv>=5||!pay([0,0,0,0,smithCosts[a.lv]]))return;
  a.lv++;updateHealth();save();inspectItem(i,worn);
}
function sellItem(i){
  const a=g.bag[i];
  menu('Продать предмет?',btn(gearLabel(a),'confirmSale('+i+')','Подтвердить продажу')+btn('Назад','inspectItem('+i+',false)'));
}
function confirmSale(i){
  const a=g.bag.splice(i,1)[0];
  g.r[3]+=[5,10,20,40][a.q];save();inventory();
}

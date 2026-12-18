import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { runInNewContext } from 'node:vm';
import '../tools/build.mjs';

// Run the code shipped to the browser. Skip animation and image decoding.
const page=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=page.split('<script>')[1].split('</script>')[0].split('Promise.all(Object.entries(src)')[0];
const elements = {map:{getContext(){return {}}}};
const context={
  assert,console,performance,window:{},innerWidth:844,innerHeight:390,
  document:{
    getElementById(id){return elements[id]??={style:{},children:[]}},
    addEventListener(){}
  },
  localStorage:{getItem(k){return this[k]},setItem(k,v){this[k]=v}}
};

function scenarios(){
  function begin(){
    screenMode='';
    start();
    g.started=true;
    paused=false;
  }
  function run(seconds){
    for(let i=0;i<Math.round(seconds*20)&&!g.end;i++) step(.05);
  }
  for(let lv=1;lv<=4;lv++){
    begin();
    const p=g.p[0], food=g.r[0];
    obj(p.home).lv=lv;
    run(6-lv-.05);
    assert.equal(g.r[0],food);
    run(.05);
    assert(g.r[0]>food);
  }
  console.log('OK: resident gathering cycles 5/4/3/2 seconds');
  begin();
  g.p=g.p.filter(p=>p.j!==0);
  run(40);
  assert.equal(g.r[0],60);
  assert.equal(cap(),3);
  hud();assert.match($("pop").innerHTML,/2 \/ <em>3/);
  invite(1);
  Object.assign(g.h,{x:24.5,y:21.5});
  const price=hirePrice(g.guest);
  g.guest.skill[1]++;
  assert.equal(hirePrice(g.guest),price+RULES.skillCost);
  g.r[0]=price;
  recruit();
  assert.equal(g.p.length,2);
  assert.equal(g.r[0],price);
  g.r[0]=price+RULES.skillCost;
  recruit();
  assert.equal(g.p.length,3);
  assert.equal(g.r[0],0);
  assert.equal(g.guest,null);
  console.log('OK: population, upkeep and atomic hiring');

  begin();
  g.p=[];
  const mage=worker(4);
  mage.x=23.5;
  mage.y=18.5;
  g.timer=4;
  economy(.05);
  assert.equal(mage.hidden,false);
  wave();
  spawn();
  const foe=g.e[0];
  Object.assign(foe,{x:21.5,y:18.5});
  g.h.cd=100;
  step(.05);
  assert.equal(mage.hidden,false);
  assert.equal(foe.hp,foe.m-mage.skill[4]);
  assert.equal(mage.state,'В бою');
  console.log('OK: mage fires during a raid');

  begin();
  g.timer=.05;
  step(.05);
  g.timer=.05;
  run(2);
  assert.equal(g.wave,1);
  assert.equal(g.q.length,0);
  g.e.forEach(e=>e.hp=0);
  step(.05);
  assert.equal(g.cleared,1);
  assert.equal(g.timer,RULES.rest);
  run(RULES.rest-.05);
  assert.equal(g.wave,1);
  step(.05);
  assert.equal(g.wave,2);
  console.log('OK: no overlapping waves, full rest after clearance');

  const payout=reward(g);
  finishRun('Матч завершён');
  finishRun('Повтор');
  assert.equal(profile.diamonds,payout);
  assert.equal(JSON.parse(localStorage[archiveKey]).run,null);
  shop();
  buyPerk('hp');
  assert.equal(profile.diamonds,payout-PERKS.hp.cost);
  assert.equal(g.h.m,100);
  profile={diamonds:0,levels:{}};
  restoreProfile();
  begin();
  assert.equal(g.h.m,110);
  assert.equal(profile.levels.hp,1);
  profile.diamonds=1000;
  showTitle();
  shop();
  for(const key of Object.keys(PERKS)){
    assert(perkPrice(key,1)>perkPrice(key,0));
    buyPerk(key);
  }
  resumeRun();
  assert.equal(g.h.m,110);
  assert.equal(bonus('armor'),0);
  begin();
  assert.equal(g.h.m,120);
  assert.equal(base().m,350);
  hit(g.h,25);
  assert.equal(g.h.hp,96);
  run(1);
  assert(Math.abs(g.h.hp-96.25)<1e-6);
  assert.equal(elementalPower('fire'),1.1);
  run(4);
  assert.equal(g.r[0],64);
  assert.equal(g.r[2],14);
  assert.equal(income(1),1);
  assert.equal(income(3),1);
  assert.equal(income(4),1);
  console.log('OK: rewards, persistence, price growth and next-run bonuses');

  begin();
  const before=profile.diamonds;
  for(let i=1;i<=RULES.maxWave;i++){
    g.timer=.05;
    step(.05); while(g.q.length) spawn();
    assert.equal(g.q.length,0);
    g.e.forEach(e=>e.hp=0);
    step(.05);
    assert.equal(g.cleared,i);
  }
  assert.equal(g.end,'Деревня спасена!');
  assert.equal(profile.diamonds,before+reward(g));
  assert.equal(JSON.parse(localStorage[archiveKey]).run,null);
  console.log('OK: thirty waves and victory bonus');
}
runInNewContext(code+'\n('+scenarios.toString()+')()',context);
function expansion(){
  const graphics=new Proxy({
    getImageData(){return {data:[100]}},
    drawImage(a,...args){assert(a,'missing image');assert(args.every(Number.isFinite));},
    createLinearGradient(){return {addColorStop(){}}},
    createRadialGradient(){return {addColorStop(){}}},
    measureText(s){return {width:String(s).length*6}}
  },{get(t,k){return t[k]??(()=>{});}});
  document.createElement=()=>({getContext:()=>graphics,toDataURL:()=>'image'});
  for(const k in ASSETS)A[k]={width:64,height:64};
  sprites();resize();restoreProfile();start();world();icons();expansionArt();skyArt();showTitle();
  for(let i=0;i<24;i++)assert(A['s'+i]);
  for(let k=0;k<6;k++){
    firstPair(k);beginRun(offers[0]);finishGuide();
    assert.equal(g.elements[0],k);
    g.seed=325+k;
    g.slots=[0,1,2,3].map(i=>4*k+i);
    for(const i of g.slots)g.skill[i]=1;
    g.wave=19;wave();while(g.q.length)spawn();
    for(const e of g.e)Object.assign(e,{x:26.5,y:18.5});
    for(let i=0;i<22;i++)step(.05);
    draw();save();
    const restored=parseArchive(localStorage[archiveKey]).run;
    assert.equal(restored.seed,g.seed);
    assert.equal(restored.elements[0],k);
    g=restored;gridSet();draw();
    magic();inventory();build();people();help();settings();waveInfo();closeMenu();
  }
  console.log('OK: six schools, 24 icons, drawing and resuming mid-raid');
  start();screenMode='';g.started=true;g.r=[200,200,200,200,1000];
  add('fire',14,16);add('forge',25,9);add('altar',21,10);add('cannon',31,13);
  gridSet();draw();g.offers=[0,1];unlockSchool();unlockSchool();
  assert.equal(RULES.rest,60);
  assert(!find('altar'));assert(!g.offers);
  assert.notEqual(g.elements[0],g.elements[1]);
  assert(availableSkills().includes(g.elements[1]*4));
  assert.equal(g.elements.length,2);assert.equal(g.r[4],970);
  loot();equip(0,false);const i=g.worn.findIndex(Boolean);
  for(let n=0;n<6;n++)forgeItem(i,true);
  assert.equal(g.worn[i].lv,5);
  equip(i,true);confirmSale(0);assert.equal(g.bag.length,0);
  save();localStorage[archiveKey]='bad';restoreProfile();
  assert(saved);assert.equal(saved.wave,0);
  console.log('OK: altar, forge cap, inventory and backup recovery');
  for(const waveNo of [10,20,30]){
    start();g.wave=waveNo-1;wave();spawn();const e=g.e[0];
    e.special=e.ritual=0;enemy(e,.05);
    assert.equal(e.v,bosses[waveNo]);assert(g.events.length);
    if(waveNo===20)assert.equal(g.e.length,5);
    if(waveNo===30)assert(g.events.some(o=>o.cone));
    draw();
  }
  console.log('OK: all three boss attacks');
  for(const k of [1,4,8,12,16,20]){
    profile={levels:{},diamonds:0};start();screenMode='';g.started=true;
    g.seed=125;g.skill[k]=1;g.slots=[k];g.timer=.05;
    for(let n=0;n<2400&&!g.end&&!g.cleared;n++)step(.05);
    assert.equal(g.cleared,1);assert.equal(g.kills,6);
  }
  console.log('OK: natural first wave, six schools, no manual kills');

  start();screenMode='';g.started=true;paused=false;g.skill[0]=1;g.slots=[0];g.r[4]=10;
  openCrystal();assert(!g.offers,'no remote purchases');
  Object.assign(g.h,entry(find('gem')));
  g.r[4]=9;openCrystal();assert(!g.offers);
  g.r[4]=10;openCrystal();
  assert.equal(new Set(g.offers).size,2);assert(g.offers.some(i=>!g.skill[i]));
  assert(!g.offers.includes(3));assert(paused);assert.equal(g.r[4],10);
  const pair=g.offers.join();
  closeMenu();assert(!paused);
  g=parseArchive(localStorage[archiveKey]).run;gridSet();openCrystal();
  assert.equal(g.offers.join(),pair);
  const next=g.offers[0];learn(next);learn(next);
  assert.equal(g.r[4],0);assert.equal(g.buys,1);assert.equal(costSkill(),18);
  assert.equal(g.skill.reduce((a,b)=>a+b),2);
  g.skill.fill(6);g.skill[1]=2;g.cool[1]=1.5;g.r[4]=100;
  openCrystal();assert.equal(g.offers.join(),'1');learn(1);assert.equal(g.cool[1],.5);
  g.skill[1]=6;assert(!crystalReady());
  const old=JSON.parse(localStorage[archiveKey]);
  delete old.run.abilityRev;old.run.orbit={age:1};old.run.balls=[{}];
  const migrated=parseArchive(JSON.stringify(old)).run;
  assert.equal(migrated.abilityRev,2);assert.equal(migrated.balls.length,0);assert(!migrated.orbit);
  console.log('OK: crystal range, price, saved offers, cooldown fraction and migration');

  start();g.started=true;screenMode="";paused=false;
  g.elements=[0,1];g.r[4]=1000;
  Object.assign(g.h,entry(find('gem')));
  for(let i=0;i<8;i++){
    g.offers=[i];openCrystal();learn(i);
    assert(active(i));
    assert.equal(g.slots.length,i+1);
  }
  save();
  const eight=JSON.parse(localStorage[archiveKey]);
  assert.equal(parseArchive(JSON.stringify(eight)).run.slots.length,8);
  eight.run.slots=[0,2];
  assert.equal(parseArchive(JSON.stringify(eight)).run.slots.length,8);
  start();g.started=true;screenMode="";paused=false;
  const resident=g.p[0],home=obj(resident.home),other=obj(g.p[1].home);
  relocate(resident.id,other.id);assert.equal(resident.home,home.id);
  other.lv=2;relocate(resident.id,other.id);assert.equal(resident.home,other.id);
  assert.equal(occupants(other.id).length,2);
  expel(resident.id);assert(obj(resident.id));
  expel(resident.id,true);assert(!obj(resident.id));assert.equal(occupants(other.id).length,1);
  add('fire',14,16);gridSet();g.r[4]=315;
  for(let i=0;i<20;i++)loot();
  loot();assert.equal(g.r[4],15);assert.equal(g.bag.length,20);
  assert(g.bag.every(a=>a.slot<4));
  loot(true);assert.equal(g.bag.length,21);
  console.log('OK: eight simultaneous abilities, restored reserves, housing and campfire capacity');
  assert.equal(Object.keys(spellFrames).length,34);
  start();g.started=true;g.skill.fill(6);g.slots=[7,14,20,22];
  barrier(g.h,10,1,'light');hit(g.h,11);
  assert(fx.some(f=>f.anim==='break'));assert(!g.h.ward);
  barrier(g.h,20,.1);g.time+=.2;spells(.05);
  assert(fx.some(f=>f.anim==='shell'));assert(!g.h.shield);
  g.h.water=g.time;spells(.05);assert(fx.some(f=>f.anim==='splash'));
  console.log('OK: elemental atlas, depleted and expired wards');
  for(let k=0;k<6;k++)for(let level=1;level<=6;level++){
    start();g.started=true;g.seed=121+k;g.elements=[k];g.slots=[0,1,2,3].map(i=>4*k+i);
    for(const i of g.slots){
      assert.equal(upgrades[i].length,5);
      g.skill[i]=level;assert(Number.isFinite(cooldown(i)));
    }
    for(let n=0;n<6;n++)g.e.push({uid:n+1,hp:5000,m:5000,x:24+n/2,y:19+n/3,v:0});
    for(let n=0;n<180;n++){
      g.time+=.05;g.cool=g.cool.map(x=>max(0,x-.05));autoFire(.05);spells(.05);
      if([2,62,165].includes(n))draw();
      if(n===62){
        g=parseArchive(JSON.stringify({profile,run:g})).run;gridSet();
      }
    }
    assert(g.e.every(e=>Number.isFinite(e.hp)));
    assert(g.e.some(e=>e.hp<5000));
  }
  console.log('OK: all 24 spells at base and five upgrade ranks, mid-cast restore');
  start();g.skill[1]=6;g.slots=[1];
  const dummy={x:g.h.x+2,y:g.h.y,hp:500,m:500,v:0,uid:1};
  g.e=[dummy];autoFire(.05);assert.equal(g.balls.length,1);
  for(let n=0;n<60;n++)projectiles(.05);
  assert.equal(dummy.hp,452);assert(g.balls[0].returning);
  for(let n=0;n<60;n++)projectiles(.05);
  assert.equal(dummy.hp,404);assert.equal(g.balls.length,0);
  g.slots=[0,2,3];g.skill.fill(6);
  for(let n=0;n<102;n++){
    g.time+=.05;autoFire(.05);
    if(n===0){assert.equal(orbitCount(),4);assert(g.fields.some(f=>f.i===2));assert(dummy.stun>g.time);}
    if(n===59)assert.equal(g.columns.filter(o=>o.kind==='burst').length,4);
  }
  assert(g.columns.some(o=>o.kind==='pulse'));
  console.log('OK: returning fireball, four blasts, stun, pool and aura pulse');
}
elements.map.getContext=()=>new Proxy({createRadialGradient(){return {addColorStop(){}}},drawImage(a){assert(a)}},{get:(t,k)=>t[k]??(()=>{})});
runInNewContext(code+'\n('+expansion.toString()+')()',{...context});

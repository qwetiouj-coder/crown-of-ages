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
  assert.equal(JSON.parse(localStorage[SAVE_KEY]).run,null);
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
    run(7);
    assert.equal(g.q.length,0);
    g.e.forEach(e=>e.hp=0);
    step(.05);
    assert.equal(g.cleared,i);
  }
  assert.equal(g.end,'Деревня спасена!');
  assert.equal(profile.diamonds,before+reward(g));
  assert.equal(JSON.parse(localStorage[SAVE_KEY]).run,null);
  console.log('OK: ten waves and victory bonus');
}
runInNewContext(code+'\n('+scenarios.toString()+')()',context);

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

function trial(){
  const graphics=new Proxy({
    getImageData(){return {data:[100]}},
    drawImage(a,...args){assert(a,'missing image');assert(args.every(Number.isFinite));},
    createLinearGradient(){return {addColorStop(){}}},
    createRadialGradient(){return {addColorStop(){}}},
    measureText(s){return {width:String(s).length*6}}
  },{get(t,k){return t[k]??(()=>{});}});
  document.createElement=()=>({getContext:()=>graphics,toDataURL:()=>'image'});
  for(const k in ASSETS)A[k]={width:64,height:64};
start();world();
 for(const stage of [0,1,2]){
  profile={diamonds:0,levels:{}};
  if(stage) for(const [k,p] of Object.entries(PERKS))profile.levels[k]=p.cap;
  start();screenMode='';g.started=true;g.easy=stage===2;
  g.seed=321;g.side=[0];g.slots=[1];g.skill[1]=1;
  let previous=-1,changed=0;
  for(let n=0;n<60000&&!g.end;n++){
    if(!fight()&&g.cleared!==previous){
      previous=g.cleared;changed=n;
      const u=upgrade(base());if(u&&can(u[0]))improve(1);
      if(base().lv>=2&&!find('fire')&&can(defs.fire[4])){place='fire';construct(19,15);}
      if(find('fire')&&!g.charm&&pay([0,0,0,0,15]))g.charm=true;
      while(base().hp<base().m&&can(repair(base())))fix(1);
      for(const b of g.b)while(b.hp<b.m&&can(repair(b)))fix(b.id);
      if(!find('gem')&&can(defs.gem[4])){place='gem';construct(28,12);}
      if(base().lv>=4)for(const [x,y] of [[22,11],[26,15],[20,16]])if(can(defs.cannon[4])){
        place='cannon';construct(x,y);
      }
      if(find('fire')&&g.r[4]>180){
        for(let l=0;l<4;l++){
          loot();const a=g.bag.at(-1);if(!a)break;
          if(!g.worn[a.slot]||gearValue(a.slot,a)>gearValue(a.slot))equip(g.bag.length-1,false);
          else confirmSale(g.bag.length-1);
        }
      }
      if(g.r[3]>=prices[0][g.buff[0]])buyBuff(0);
      closeMenu();paused=false;
    }
    if(!fight()&&crystalReady()){
      if(!inReach(find('gem'))){if(n%10===0)approach(find('gem'));}
      else{
        openCrystal();
        learn(g.offers.find(i=>!g.skill[i])??g.offers[0]);
      }
    }else if(!fight()&&g.guest&&g.guest.j===3&&!g.p.some(p=>p.j===3)&&housing()){
      if(inReach(g.guest))recruit();else if(n%10===0)approach(g.guest);
    }
    if(fight()&&n%10===0){
      const target=near(g.h,g.e.filter(e=>e.v===1||e.v===9))||near(g.h,g.e);
      if(target)walk={x:F(target.x)+.5,y:F(target.y)+.5};
    }
    step(.05);
    if(n-changed>4500)break;
  }
  assert(g.end,'Simulation stalled');if(stage)assert.equal(g.cleared,30);
  console.log(stage,g.end,g.cleared,g.kills,g.deaths,g.time,g.e.length,g.skill.slice(0,4),g.b.map(b=>b.k),base().lv);
 }
}
runInNewContext(code+'\n('+trial.toString()+')()',context);

const prefs={seen:false,music:true,sound:true,low:false,large:false};
const archiveKey='shamanVillage:1',backupKey=archiveKey+':backup';
let archiveNotice='';
function storePrefs(){
  mute=!prefs.sound;
  if(document.body)document.body.classList.toggle('large',prefs.large);
  try{localStorage.setItem('shamanVillage:prefs',JSON.stringify(prefs));}catch{storageOK=false;}
}
function parseArchive(text){
  if(!text||text.length>3000000)throw Error('Размер файла');
  const data=JSON.parse(text,(key,v)=>{
    if(['constructor','prototype','__proto__'].includes(key)||/[<>"'&]/.test(key)||
      typeof v==='string'&&(!/^[\p{L}\d .,·+_!?%№#—:()\/-]*$/u.test(v)||v.length>120)||
      typeof v==='number'&&!Number.isFinite(v))throw Error('Формат');
    return v;
  });
  if(!Number.isSafeInteger(data.profile?.diamonds)||data.profile.diamonds<0||data.version!=null&&data.version!==1)throw Error('Профиль');
  const levels={};
  for(const p of Object.values(PERKS)){
    const lv=data.profile.levels?.[p.key];
    if(Number.isInteger(lv)&&lv>0)levels[p.key]=min(lv,p.cap);
  }
  const r=data.run;
  if(r){
    if(!r.started||r.end||r.b?.[0]?.k!=='base'||!r.h||!r.levels||!r.forest||!r.open||
      !Number.isInteger(r.wave)||r.wave<0||r.wave>30||
      !['b','p','q','e','skill','cool','slots','balls','columns','events','r','side','buff'].every(k=>Array.isArray(r[k]))||
      ![r.h.x,r.h.y,r.h.hp,r.time,r.timer,r.cleared,r.buys,r.kills,...r.r,...r.skill,...r.cool].every(Number.isFinite)||
      r.b.length>1536||r.r.length!==5||r.e.length>80||r.slots.length>sk.length||
      r.b.some(b=>!Object.hasOwn(defs,b.k)||![b.l,b.t,b.id,b.w,b.d,b.lv].every(Number.isInteger)||b.w!==defs[b.k][1]||b.d!==defs[b.k][2])||
      r.p.some(p=>!Number.isInteger(p.id)||!Array.isArray(p.skill)||!jobs[p.j])||
      [...r.e,...r.q].some(e=>!Number.isInteger(e.v)||!stats[e.v]))throw Error('Матч');
    if(r.abilityRev!==2){
      // Keep owned skills, slots and currency, discard incompatible transient effects.
      Object.assign(r,{offers:null,orbit:null,balls:[],columns:[],fields:[],allies:[],abilityRev:2});
    }
    for(const [k,v] of Object.entries(runDefaults()))r[k]??=v;
    for(const k of ['skill','cool'])r[k]=Array.from({length:24},(_,i)=>r[k][i]||0);
    if(r.skill.some(n=>!Number.isInteger(n)||n<0||n>6)||
      r.offers!=null&&(!Array.isArray(r.offers)||r.offers.length>2))throw Error('Способности');
    if(![r.elements,r.worn,r.bag,r.fields,r.allies].every(Array.isArray)||r.worn.length!==5||
      [...r.worn,...r.bag].some(a=>a&&(!ELEMENTS[a.el]||!weapons[a.type]||![a.el,a.slot,a.type,a.q,a.lv].every(Number.isInteger)||a.slot<0||a.slot>4||a.q<0||a.q>3||a.lv<0||a.lv>5))||
      [...r.slots,...(r.offers||[])].some(i=>!Number.isInteger(i)||!sk[i])||
      r.elements.some(i=>!Number.isInteger(i)||!ELEMENTS[i])||!r.elements.length||r.elements.length>2)throw Error('Предметы');
    // Activate previously benched skills and preserve the HUD order on resume.
    r.slots=[...new Set([...r.slots,...r.skill.keys()])].filter(i=>r.skill[i]);
    if(!Number.isInteger(r.seed)||r.seed<=0||r.seed>=2147483647)r.seed=1;
  }
  return {version:1,profile:{diamonds:data.profile.diamonds,levels},run:r||null};
}
function writeArchive(run){
  const next=JSON.stringify({version:1,profile,run});
  try{
    const old=localStorage.getItem(archiveKey);
    if(old===next){storageOK=true;return;}
    if(old){
      let valid=false;
      try{parseArchive(old);valid=true;}catch{}
      if(valid)localStorage.setItem(backupKey,old);
    }
    localStorage.setItem(archiveKey,next);
    storageOK=true;
  }catch{storageOK=false;}
}
function loadArchive(){
  try{
    const values=JSON.parse(localStorage.getItem('shamanVillage:prefs')||'{}');
    for(const k in prefs)if(typeof values?.[k]==='boolean')prefs[k]=values[k];
    storePrefs();
  }catch{}
  for(const key of [archiveKey,backupKey,SAVE_KEY]){
    try{
      const text=localStorage.getItem(key);
      if(!text)continue;
      const data=parseArchive(text);
      profile=data.profile;saved=data.run;
      if(key===backupKey)archiveNotice='Использована резервная копия';
      if(key!==archiveKey)writeArchive(saved);
      return;
    }catch{archiveNotice='Не удалось прочитать сохранение';storageOK=false;}
  }
}
function exportGame(){
  const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,profile,run:screenMode?saved:g.end?null:g})],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;link.download='shaman-village.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function importGame(){
  const file=document.createElement('input');
  file.type='file';file.accept='.json';
  file.onchange=async()=>{
    if(!file.files[0])return;
    try{
      if(file.files[0].size>3000000)throw Error();
      const data=parseArchive(await file.files[0].text());
      if(screenMode!=='settings'||!confirm('Заменить текущий профиль и матч данными из файла?'))return;
      const prior=profile;
      profile=data.profile;writeArchive(data.run);
      if(!storageOK){profile=prior;throw Error();}
      saved=data.run;g.started=false;archiveNotice='Сохранение загружено';showTitle();
    }catch{alert('Файл не загружен. Проверьте формат и свободное место.');}
  };
  file.click();
}
function settings(){
  const home=!!screenMode;
  let s=Object.entries({sound:'Звуки',music:'Музыка',low:'Упрощённые эффекты',large:'Крупный интерфейс'}).map(([k,label])=>
    btn(label+' · '+(prefs[k]?'Вкл':'Выкл'),'prefs.'+k+'=!prefs.'+k+';storePrefs();settings()')).join('');
  s+=btn('Экспорт сохранения','exportGame()');
  if(home)chooseScreen('settings','<section class="options"><h2>Настройки</h2>'+s+btn('Загрузить из файла','importGame()')+btn('Назад','showTitle()','','','primary')+'</section>');
  else menu('Настройки',s+btn('Назад','help()'));
}

let selectedSchool=0;
function pairInfo(a,b){
  const pair=combos.find(([x,y])=>[a,b].includes(F(x/4))&&[a,b].includes(F(y/4)));
  if(!pair)return 'Без комбинации';
  const [x,y,name,detail]=pair;
  return name+' · '+sk[x]+' + '+sk[y]+' · '+detail+(active(x)&&active(y)?' ✓':'');
}
function altar(){
  if(!find('altar')||g.elements.length!==1)return magic();
  menu('Алтарь стихий','<p>Откроется случайная новая стихия до конца забега. После ритуала алтарь разрушится.</p>'+
    btn('Открыть за 30 '+img('soul'),'unlockSchool()','',g.r[4]<30,'primary'));
}
function unlockSchool(){
  const b=find('altar');
  if(!b||g.elements.length!==1||!pay([0,0,0,0,30]))return;
  const pool=ELEMENTS.map((_,i)=>i).filter(i=>i!==g.elements[0]);
  const i=pool[rand(pool.length)], [x,y]=crystalPoint(b);
  g.elements.push(i);
  g.offers=null;
  g.b=g.b.filter(v=>v!==b);
  gridSet();
  preferred=walk=null;
  save();
  menu('Вам открыта новая стихия','<div class="sigil"><i></i>'+img(ELEMENTS[i][2])+'</div><strong>'+ELEMENTS[i][1]+'</strong><p>Новые способности доступны у кристалла</p>'+btn('Продолжить','closeMenu()','','','primary'),true);
  const panel=$('panel');
  panel.className='schoolReveal';
  const box=panel.querySelector?.('.sigil')?.getBoundingClientRect();
  if(box){
    panel.style.setProperty('--sx',x-box.left-box.width/2+'px');
    panel.style.setProperty('--sy',y-box.top-box.height/2+'px');
  }
  tone(660,.1);
}
function unlearnedSchool(){
  const school=g.elements[1];
  return school!=null&&!g.skill.slice(school*4,school*4+4).some(Boolean)?school:null;
}
function availableSkills(){
  return sk.map((_,i)=>i).filter(i=>g.elements.includes(F(i/4))&&g.skill[i]<6&&
    (i%4!==3||g.skill[i]||g.skill.slice(i-3,i).every(Boolean)));
}
function crystalReady(){
  return !place&&!g.end&&g.h.hp>0&&find('gem')&&g.r[4]>=costSkill()&&availableSkills().length>0;
}
function drawOffers(){
  const pool=availableSkills(),fresh=pool.filter(i=>!g.skill[i]);
  if(!pool.length)return [];
  const school=unlearnedSchool();
  const candidates=school!=null?fresh.filter(i=>F(i/4)===school):fresh.length?fresh:pool;
  const first=candidates[rand(candidates.length)];
  const rest=pool.filter(i=>i!==first);
  if(!rest.length)return [first];
  const other=rest[rand(rest.length)];
  return rand(2)?[first,other]:[other,first];
}
function crystalPoint(b){
  return [(b.x*16-tx)*scale,((b.t+b.d)*16-23-ty)*scale];
}
function crystalPrompt(){
  const node=$('upgradePrompt');
  if(!crystalReady()||!$('modal').hidden){node.hidden=true;return;}
  const [x,y]=crystalPoint(find('gem'));
  if(x<0||x>c.width||y<0||y>c.height){node.hidden=true;return;}
  put('upgradePrompt','Улучшения <b>'+costSkill()+' '+img('soul')+'</b><i></i>');
  const top=max(46,y-17*scale);
  let left=clamp(x,78,c.width-78);
  if(top<139){
    const res=$('res').getBoundingClientRect?.();
    if(res&&top-38<res.bottom&&left+76>res.left)left=res.left-77;
    const alertBox=$('alert').getBoundingClientRect?.();
    if(alertBox?.width&&left+76>alertBox.left&&left-76<alertBox.right&&top-38<alertBox.bottom&&top>alertBox.top)
      left=alertBox.left-77;
  }
  node.style.left=left+'px';
  node.style.top=top+'px';
  node.style.setProperty?.('--point',clamp(x-left,-61,61)+'px');
  node.hidden=false;
}
let resumeAfterChoice=false;
function openCrystal(){
  const b=find('gem');
  if(!crystalReady()||!inReach(b))return;
  walk=null;
  const school=unlearnedSchool();
  if(!g.offers?.length||school!=null&&!g.offers.some(i=>F(i/4)===school))g.offers=drawOffers();
  resumeAfterChoice=!paused;
  const cards=g.offers.map(i=>{
    const level=g.skill[i],text=level?upgrades[i][level-1]:desc[i];
    return '<button class="rune" style="--school:'+spellColors[F(i/4)]+'" onclick="learn('+i+')">'+
      '<span class="orb"></span><span class="runeBody"><small>'+ELEMENTS[F(i/4)][1]+' · '+
      (level?'Улучшение '+level+'/5':'Новая')+'</small>'+img('s'+i)+'<strong>'+sk[i]+'</strong><span>'+text+'</span></span></button>';
  }).join('');
  menu('Выберите способность','<div class="runes">'+cards+'</div><div class="soulPrice">'+
    'Стоимость выбора · '+costSkill()+' '+img('soul')+'</div>');
  const panel=$('panel');
  panel.className='crystalChoice';
  const [x,y]=crystalPoint(b);
  for(const card of panel.querySelectorAll?.('.rune')||[]){
    const box=card.getBoundingClientRect();
    card.style.setProperty('--fromX',x-box.left-box.width/2+'px');
    card.style.setProperty('--fromY',y-box.top-box.height/2+'px');
  }
  tone(550,.12);
}
function visitCrystal(){
  closeMenu();
  const b=find('gem');
  if(inReach(b))openCrystal();
  else{approach(b);if(walk&&paused)toggle();}
}
function magic(){
  let s='<p>'+g.elements.map(i=>ELEMENTS[i][1]).join(' + ')+' · '+F(g.r[4])+' душ. Активно '+g.slots.length+' / 4. Смена между волнами.</p>';
  s+='<p>'+(g.elements.length===2?pairInfo(...g.elements):'Алтарь открывает вторую стихию.')+'</p>';
  if(find('altar')&&g.elements.length===1)s+=btn('Открыть случайную стихию','altar()');
  if(!find('gem'))s+='<p>Восстановите кристалл.</p>';
  else if(availableSkills().length)s+=btn(img('soul')+' К кристаллу · '+costSkill()+' душ','visitCrystal()','Подойдите и нажмите на кристалл',!crystalReady(),'primary');
  else s+='<p>Все доступные способности усилены полностью.</p>';
  if(find('gem'))s+=btn('Состояние кристалла','info('+find('gem').id+')','Прочность и ремонт');
  s+=g.skill.map((lv,i)=>lv?btn(img('s'+i)+sk[i]+' · +'+(lv-1)+'/5','slot('+i+')',
    (active(i)?'Снять':'Поставить')+' · '+desc[i]+' '+upgrades[i].slice(0,lv-1).join(' '),
    fight()||(!active(i)&&g.slots.length>=4)||(active(i)&&g.slots.length===1)):'').join('');
  menu('Способности',s);
  save();
}
function slot(i){
  if(fight()||!g.skill[i])return;
  if(active(i)){
    if(g.slots.length===1)return;
    g.slots=g.slots.filter(v=>v!==i);
    g.allies=g.allies.filter(a=>a.source!==i);
    g.fields=g.fields.filter(a=>a.i!==i);
    g.balls=g.balls.filter(a=>a.i!==i);
    if(i===3)g.pulseAt=null;
    if(i===4)g.iceAt=null;
    if(i===7)g.h.water=0;
    if(i===14)g.h.skin=0;
    if(i===0)g.orbit=null;
    if(i===10)g.h.wind=0;
  }else if(g.slots.length<4)g.slots.push(i);
  magic();
}
function learn(i){
  if($('modal').hidden||$('panel').className!=='crystalChoice'||!g.offers?.includes(i)||
     !inReach(find('gem'))||!availableSkills().includes(i)||!pay([0,0,0,0,costSkill()]))return;
  const old=cooldown(i);
  g.buys++;g.offers=null;
  if(!g.skill[i]&&g.slots.length<4)g.slots.push(i);
  g.skill[i]++;
  if(old)g.cool[i]*=cooldown(i)/old;
  tone(720);
  if(!active(i)&&!fight()){
    save();
    return menu('Изучено · '+sk[i],'<p>Все слоты заняты. Какую способность заменить?</p>'+
      g.slots.map(old=>btn(img('s'+old)+sk[old],'replaceSkill('+old+','+i+')')).join('')+btn('Оставить в запасе','closeMenu()'));
  }
  closeMenu();
  msg(sk[i]+(g.skill[i]>1?' · +'+rankOf(i):active(i)?' · изучено':' · выберите слот между волнами'));
}
function replaceSkill(old,i){
  if(fight()||!active(old)||!g.skill[i]||active(i))return;
  slot(old);
  slot(i);
  closeMenu();
}
const lessons=[
  ['Защитите деревню','Коснитесь земли или ведите пальцем слева. Шаман атакует автоматически. Следите за здоровьем центральной палатки. Её разрушение завершит матч.'],
  ['Подготовьте жильё','Нажмите «Строить» и поставьте жилую палатку за 10 дерева. Выходите из строительства кнопкой «Готово». После паузы нажмите ▶.'],
  ['Пригласите жителя','Когда придёт гость, нажмите на его имя или указатель. Подойдите к нему и выберите профессию. Еда нужна только для найма. После третьей волны придёт торговец.'],
  ['Станьте сильнее','Когда над кристаллом появится цена, нажмите на него для подхода, затем ещё раз для выбора карты. Меняйте навыки через их значки, покупайте предметы у костра. Для второй стихии улучшите палатку до уровня 4 и постройте алтарь. Боссы придут на волнах 10, 20 и 30.']
];
function guide(i=0){
  const [title,body]=lessons[i];
  menu(title,'<p>'+(i+1)+' / 4</p><p>'+body+'</p>'+btn(i===3?'В деревню':'Дальше',i===3?'finishGuide()':'guide('+(i+1)+')','','','primary')+(i<3?btn('Пропустить','finishGuide()'):''));
}
function finishGuide(){prefs.seen=true;storePrefs();closeMenu();if(paused)toggle();}
function forecast(){
  const n=min(30,g.wave+(fight()?0:1));
  return '<p>'+(bosses[n]!=null?'Босс · '+en[bosses[n]]+' · ':'')+(4+2*n)+' противников'+(n>=8?' · элита':'')+'</p>';
}

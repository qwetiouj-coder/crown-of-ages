let selectedSchool=0;
function pairInfo(a,b){
  const pair=combos.find(([x,y])=>[a,b].includes(F(x/4))&&[a,b].includes(F(y/4)));
  if(!pair)return 'Без комбинации';
  const [x,y,name,detail]=pair;
  return name+' · '+sk[x]+' + '+sk[y]+' · '+detail+(active(x)&&active(y)?' ✓':'');
}
function altar(){
  if(g.elements.length===2)return magic();
  menu('Вторая стихия','<p>Выбор до конца матча · 30 душ</p>'+ELEMENTS.map((a,i)=>i===g.elements[0]?'':btn(img(a[2])+a[1],'unlockSchool('+i+')',pairInfo(g.elements[0],i),g.r[4]<30)).join(''));
}
function unlockSchool(i){
  if(!find('altar')||g.elements.length!==1||g.elements.includes(i)||!ELEMENTS[i]||!pay([0,0,0,0,30]))return;
  g.elements.push(i);g.offers=null;save();magic();
}
function magic(){
  const price=costSkill();
  if(!g.offers){
    const pool=sk.map((_,i)=>i).filter(i=>g.elements.includes(F(i/4))&&g.skill[i]<3&&
      (i%4!==3||g.skill[i]||g.skill.slice(i-3,i).every(Boolean)));
    g.offers=[];
    while(pool.length&&g.offers.length<2)g.offers.push(pool.splice(rand(pool.length),1)[0]);
  }
  let s='<p>'+g.elements.map(i=>ELEMENTS[i][1]).join(' + ')+' · '+F(g.r[4])+' душ. Активно '+g.slots.length+' / 4. Смена между волнами.</p>';
  s+='<p>'+(g.elements.length===2?pairInfo(...g.elements):'Алтарь открывает вторую стихию.')+'</p>';
  if(find('altar')&&g.elements.length===1)s+=btn('Выбрать вторую стихию','altar()');
  if(!find('gem'))s+='<p>Восстановите кристалл.</p>';
  else if(g.offers.length)s+='<p>Изучить или усилить · '+price+' душ</p>'+g.offers.map(i=>btn(img('s'+i)+sk[i]+' · ур. '+(g.skill[i]+1),'learn('+i+')',desc[i],g.r[4]<price,'primary')).join('');
  s+=g.skill.map((lv,i)=>lv?btn(img('s'+i)+sk[i]+' · '+lv,'slot('+i+')',(active(i)?'Снять':'Поставить')+' · '+desc[i],fight()||(!active(i)&&g.slots.length>=4)||(active(i)&&g.slots.length===1)):'').join('');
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
    if(i===0)g.orbit=null;
    if(i===10)g.h.wind=0;
  }else if(g.slots.length<4)g.slots.push(i);
  magic();
}
function learn(i){
  if(!g.offers?.includes(i)||!find('gem')||!pay([0,0,0,0,costSkill()]))return;
  g.buys++;g.offers=null;
  if(!g.skill[i]&&g.slots.length<4)g.slots.push(i);
  g.skill[i]++;
  tone(720);magic();
}
const lessons=[
  ['Защитите деревню','Коснитесь земли или ведите пальцем слева. Шаман атакует автоматически. Следите за здоровьем центральной палатки. Её разрушение завершит матч.'],
  ['Подготовьте жильё','Нажмите «Строить» и поставьте жилую палатку за 10 дерева. Выходите из строительства кнопкой «Готово». После паузы нажмите ▶.'],
  ['Пригласите жителя','Когда придёт гость, нажмите на его имя или указатель. Подойдите к нему и выберите профессию. Еда нужна только для найма. После третьей волны придёт торговец.'],
  ['Станьте сильнее','Нажмите на значок способности. Тратьте души у кристалла, покупайте предметы у костра. Для второй стихии улучшите палатку до уровня 4 и постройте алтарь. Боссы придут на волнах 10, 20 и 30.']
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

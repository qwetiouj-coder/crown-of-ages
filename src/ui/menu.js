function chooseScreen(mode, html) {
  screenMode = mode;
  paused = true;
  $('ui').inert=false;
  $('ui').hidden = true;
  $('modal').hidden = true;
  $('intro').hidden = false;
  $('intro').className = mode;
  $('intro').innerHTML = html;
}

function showTitle() {
  if (g.started && !g.end) {
    pause();
    saved = g;
  }
  chooseScreen('title', '<div class="brand"><div class="rune">◆</div><h1>Деревня шамана</h1><div class="status">'+(!storageOK?'Хранилище недоступно · экспортируйте прогресс':archiveNotice||'30 волн · 6 стихий · 3 босса')+'</div><div class="actions">' + (saved ? btn('Продолжить', 'resumeRun()', '', '', 'primary') : '') + btn(saved ? 'Новая игра' : 'Начать игру', 'newMatch()', '', '', saved ? '' : 'primary') + btn('Улучшения <b>◆ ' + profile.diamonds + '</b>', 'shop()')+btn('Настройки','settings()') + '</div></div>');
}

function resumeRun() {
  g = saved;
  screenMode = '';
  $('ui').hidden = false;
  $('intro').hidden = true;
  reset();
  toggle();
}

function elementsPage(){
  chooseScreen('select','<h1>Выберите стихию</h1><div class="six">'+ELEMENTS.map(([,name,icon],i)=>
    '<button class="element" onclick="firstPair('+i+')">'+img(icon)+name+'<small>Выбрать</small></button>').join('')+'</div>'+btn('‹ Назад','showTitle()','','','back'));
}

function cards(a, first) {
  return '<div class="pair">' + a.map(i => '<button class="card" onclick="' + (first ? 'beginRun' : 'learn') + '(' + i + ')">' + img('s' + i) + '<strong>' + sk[i] + '</strong><span>' + desc[i] + '</span><small>' + (first ? 'Выбрать' : 'Уровень ' + (1 + g.skill[i])) + '</small></button>').join('') + '</div>';
}

function firstPair(school){
  if(selectedSchool!==school||!offers.length){
    selectedSchool=school;
    const a=rand(3);
    offers=[school*4+a,school*4+(a+1+rand(2))%3];
  }
  chooseScreen('select','<h1>'+ELEMENTS[school][1]+'</h1><p>Выберите первую автоматическую способность</p>'+cards(offers,true)+btn('‹ Назад','elementsPage()','','','back'));
}

function beginRun(i) {
  if (!offers.includes(i)) return;
  screenMode = '';
  saved = null;
  offers = [];
  $('intro').hidden = true;
  $('ui').hidden = false;
  start();
  g.elements=[F(i/4)];
  g.skill[i] = 1;
  g.slots = [i];
  g.started = true;
  toggle();
  save();
  msg('Защитите палатку · 30 волн');
  if(!prefs.seen)guide();
}

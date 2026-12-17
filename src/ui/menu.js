function chooseScreen(mode, html) {
  screenMode = mode;
  paused = true;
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
  chooseScreen('title', '<div class="brand"><div class="rune">◆</div><h1>Деревня шамана</h1><div class="actions">' + (saved ? btn('Продолжить', 'resumeRun()', '', '', 'primary') : '') + btn(saved ? 'Новая игра' : 'Начать игру', 'newMatch()', '', '', saved ? '' : 'primary') + btn('Улучшения <b>◆ ' + profile.diamonds + '</b>', 'shop()') + '</div></div>');
}

function resumeRun() {
  g = saved;
  screenMode = '';
  $('ui').hidden = false;
  $('intro').hidden = true;
  reset();
  toggle();
}

function elementsPage() {
  chooseScreen('select', '<h1>Выберите стихию</h1><div class="six">' + ['Огонь', 'Вода', 'Воздух', 'Земля', 'Тьма', 'Свет'].map((n, i) => '<button class="element" ' + (i ? 'disabled' : 'onclick="firstPair()"') + '>' + img(i ? 'el' + (i - 1) : 'flame') + n + (i ? '<small>Закрыто</small>' : '<small>Выбрать</small>') + '</button>').join('') + '</div>' + btn('‹ Назад', 'showTitle()', '', '', 'back'));
}

function cards(a, first) {
  return '<div class="pair">' + a.map(i => '<button class="card" onclick="' + (first ? 'beginRun' : 'learn') + '(' + i + ')">' + img('s' + i) + '<strong>' + sk[i] + '</strong><span>' + desc[i] + '</span><small>' + (first ? 'Выбрать' : 'Уровень ' + (1 + g.skill[i])) + '</small></button>').join('') + '</div>';
}

function firstPair() {
  if (!offers.length) {
    let a = rand(4);
    offers = [a, (a + 1 + rand(3)) % 4];
  }
  chooseScreen('select', '<h1>Первая способность</h1><p>Огонь срабатывает автоматически и поджигает врагов на 3 с.</p>' + cards(offers, true) + btn('‹ Назад', 'elementsPage()', '', '', 'back'));
}

function beginRun(i) {
  if (!offers.includes(i)) return;
  screenMode = '';
  saved = null;
  offers = [];
  $('intro').hidden = true;
  $('ui').hidden = false;
  start();
  g.skill[i] = 1;
  g.slots = [i];
  g.started = true;
  toggle();
  save();
  msg('Защитите палатку · 10 волн');
}

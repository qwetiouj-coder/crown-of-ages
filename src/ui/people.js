function people() {
  menu('Жители · ' + g.p.length + ' / ' + cap(), '<p>Запас еды — ' + g.r[0] + ' · свободных мест ' + housing() + '. Еда тратится только при найме. Цена зависит от навыков, редкости и таланта.</p>' + (g.guest ? btn('Подойти к гостю', 'callGuest()') : '') + g.p.map(p => btn(p.name + ' · ' + jobs[p.j], 'person(' + p.id + ')', (p.state || 'На месте') + ' · ' + Math.ceil(p.hp) + ' HP')).join('') + btn('Строительство', 'build()'));
}

function callGuest() {
  if (!g.guest) return;
  if (!$('modal').hidden) closeMenu();
  if (inReach(g.guest)) return guest();
  approach(g.guest);
  if (paused && !place && g.started) toggle();
}

function guest() {
  let a = g.guest;
  if (!a || !inReach(a)) return;
  walk = null;
  let options = a.skill.map((v, i) => v ? i : -1).filter(i => i >= 0);
  let rows = options.map(i => '<div class="stat">' + img(toolsArt[i]) + '<span>' + tasks[i] + '</span><b>' + a.skill[i] + '</b></div>').join('');
  let squares = options.map(i => '<button aria-label="' + tasks[i] + '" aria-pressed="' + (a.role === i) + '" class="job" onclick="pickRole(' + i + ')">' + img(toolsArt[i]) + '</button>').join('');
  menu(rankText(a), '<div class="bio"><div class="face">' + img('p' + a.j + '_0') + '<strong>' + a.name + '</strong></div><div>' + rows + '</div></div><div class="row jobs">' + squares + '</div><div class="chosen">' + jobs[a.role] + (g.r[0] < hirePrice(a) ? ' · не хватает ' + (hirePrice(a) - g.r[0]) + ' еды' : '') + '</div>' + (!housing() ? '<div class="nohome">Нет свободных мест. <button onclick="plan(\'home\')" ' + (g.r[1] < 10 ? 'disabled' : '') + '>Палатка · 10 дерева</button></div>' : '') + '<div class="row choices">' + btn('Взять · ' + hirePrice(a) + ' ' + img('veg'), 'recruit()', '', !housing() || g.r[0] < hirePrice(a), 'primary') + btn('Прогнать', 'confirmRefusal()') + '</div>');
}

function confirmRefusal(){
  if(!g.guest)return;
  menu('Отправить гостя домой?',btn('Вернуться','guest()')+btn('Да, прогнать','refuseGuest()'));
}

function pickRole(i) {
  if (g.guest?.skill[i]) {
    g.guest.role = i;
    guest();
  }
}

function person(id) {
  let p = obj(id);
  if (!p) return;
  menu(p.name + ' · ' + jobs[p.j], '<p>Жильё · '+(obj(p.home)?'ур. '+obj(p.home).lv:'нет')+' · '+(obj(p.site)?defs[obj(p.site).k][0]:p.j===4?'Охрана':p.j===3?'Торговля':'нет рабочего места')+'</p>'+ '<p>'+rankText(p)+' · Здоровье ' + Math.ceil(p.hp) + ' / ' + p.m + ' · ' + (p.state || 'На месте') + '</p>' + p.skill.map((n, j) => n ? btn(img(toolsArt[j]) + tasks[j], 'change(' + id + ',' + j + ')', '' + n, p.j === j) : '').join('') + btn('Все жители', 'people()'));
}

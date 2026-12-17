const img = k => '<img draggable="false" alt="" src="' + src[k] + '">',
  btn = (s, fn, sub = '', off = false, cls = '') => '<button class="' + cls + '" onclick="' + fn + '" ' + (off ? 'disabled' : '') + '>' + s + (sub ? '<small>' + sub + '</small>' : '') + '</button>',
  price = a => a.map((n, i) => n ? n + ' ' + ['еды', 'дер.', 'кам.', 'зол.', 'душ'][i] : '').filter(Boolean).join(' · '),
  can = a => a.every((n, i) => g.r[i] >= n),
  pay = a => {
    if (!can(a)) return false;
    a.forEach((n, i) => g.r[i] -= n);
    return true;
  };

function menu(title, s, lock = false) {
  pause();
  place = '';
  $('modal').hidden = false;
  $('panel').innerHTML = '<h2>' + title + (lock ? '' : btn('×', 'closeMenu()')) + '</h2>' + s;
  $('panel').scrollTop = 0;
}

function closeMenu() {
  if (g.end) return result();
  $('modal').hidden = true;
  hud();
  save();
}

function mode() {
  menu('Сложность забега', '<p>В обычном режиме действуют базовые характеристики шамана и врагов. Для знакомства с игрой можно усилить шамана.</p>' + btn('Обычный', 'g.easy=false;closeMenu()', 'Базовые параметры', false, !g.easy ? 'primary' : '') + btn('Лёгкий', 'g.easy=true;closeMenu()', 'Урон шамана ×3, входящий урон −65%', false, g.easy ? 'primary' : ''));
}

function help() {
  menu('Деревня шамана', '<p>Продержитесь 10 волн. Шаман атакует сам. После гибели он возвращается через 3 с. Пока его нет, враги атакуют постройки.</p><p>Коснитесь земли или ведите пальцем слева. На компьютере — WASD или стрелки. Пробел ставит игру на паузу.</p><p>Маги сражаются, остальные жители прячутся перед волной. После зачистки у вас 30 секунд отдыха. Подойдите к гостю и нажмите на него, когда появится белая стрелка. Под здоровьем показаны жители и общая вместимость. Срубленные деревья освобождают землю навсегда. После третьей волны придёт торговец. Подготовьте для него жильё.</p>' + btn('Способности', 'magic()') + btn('Сложность', 'mode()', g.easy ? 'Лёгкий' : 'Обычный') + btn('Звук', 'mute=!mute;help()', mute ? 'Выключен' : 'Включён') + btn('В главное меню', 'showTitle()', 'Сохранить матч') + btn('Завершить матч', 'endPrompt()', '◆ ' + reward(g)));
}

function result() {
  menu(g.end, '<p><b class="gem">◆ +' + g.earned + ' алмазов · всего ' + profile.diamonds + '</b></p><p>Волн отражено — ' + g.cleared + ' из 10<br>Повержено врагов — ' + g.kills + '<br>Осталось жителей — ' + g.p.length + '<br>Время — ' + time(g.time) + '</p>' + btn('Главное меню', 'saved=null;showTitle()', '', '', 'primary'), true);
}

function info(id) {
  let b = obj(id);
  if (!b) return;
  if (!b.k) return person(id);
  let k = b.k,
    u = upgrade(b),
    s = '<p>' + (natural(b) ? 'Не истощается' : 'Уровень ' + b.lv + ' · Прочность ' + Math.ceil(b.hp) + ' / ' + b.m) + '</p>',
    danger = g.time - b.hit < 5 || g.e.some(e => gap(e, b) <= 2);
  if (k === 'base') s += btn('Умения', 'magic()') + btn('Усилить шамана', 'boost()') + btn('Строительство', 'build()');
  if (k === 'gem') s += btn('Изучить умение', 'magic()');
  if (k === 'home') s += '<p>Мест занято — ' + g.p.filter(p => p.home === id).length + ' / ' + b.lv + '</p>' + btn('Жители', 'people()');
  if (k === 'med') s += '<p>Коек — ' + b.lv * 2 + '. После боя раненые сами придут сюда. Лечение бесплатное.</p>';
  if (k === 'fire') s += btn('Амулет огня · +25% урона', 'if(pay([0,0,0,0,15]))g.charm=true;closeMenu()', g.charm ? 'Куплено' : '15 душ', g.charm || g.r[4] < 15);
  if (types.includes(k) || plus.includes(k)) s += btn('Работники', 'people()', g.p.filter(p => p.site === id).length + ' / ' + (natural(b) ? 2 : 3)) + (types.includes(k) ? btn('Подойти для сбора', 'walk=entry(obj(' + id + '));closeMenu()', 'После паузы') : '');
  if (u) s += btn('Улучшить до ур. ' + (b.lv + 1), 'improve(' + id + ')', danger ? 'Под угрозой' : price(u[0]), danger || !can(u[0]));
  if (b.hp < b.m) s += btn('Ремонт +50', 'fix(' + id + ')', fight() ? 'После боя' : price(repair(b)), fight() || !can(repair(b)));
  if (k !== 'base' && !natural(b)) s += btn('Снести', 'removeB(' + id + ')', 'Вернуть до 50% затрат', fight() || danger);
  menu(defs[k][0], s);
}

function removeB(id) {
  let b = obj(id);
  menu('Снести здание?', btn('Подтвердить', 'demolish(' + id + ')') + btn('Отмена', 'closeMenu()'));
}

function boost() {
  menu('Шаман · ' + g.r[3] + ' золота', ['Урон +10%', 'Здоровье +15%', 'Скорость +8%'].map((n, i) => {
    let p = prices[i][g.buff[i]];
    return btn(n, 'buyBuff(' + i + ')', p ? p + ' золота' : 'Максимум', !p || g.r[3] < p);
  }).join(''));
}

function buyBuff(i) {
  g.r[3] -= prices[i][g.buff[i]++];
  let h = g.h,
    m = 100 + bonus('hp') + 15 * g.buff[1];
  h.hp *= m / h.m;
  h.m = m;
  boost();
}

function costSkill() {
  return [10, 18, 30, 45, 60][min(4, g.buys)];
}

function magic() {
  let pool = [0, 1, 2, 3].filter(i => g.skill[i] < 3),
    price = costSkill();
  if (!g.offers) {
    g.offers = [];
    while (pool.length && g.offers.length < 2) g.offers.push(pool.splice(rand(pool.length), 1)[0]);
  }
  menu('Огонь · ' + g.r[4] + ' душ', '<p>Все умения действуют автоматически. Поджог наносит 2 урона в секунду в течение 3 с. Повторное попадание обновляет эффект.</p>' + g.slots.map(i => '<p>' + img('s' + i) + ' ' + sk[i] + ' · ур. ' + g.skill[i] + '</p>').join('') + (!find('gem') ? '<p>Восстановите кристалл.</p>' : !g.offers.length ? '<p>Все умения улучшены.</p>' : '<p>Изучение или улучшение за ' + price + ' душ.</p>' + g.offers.map(i => btn(img('s' + i) + sk[i], 'learn(' + i + ')', desc[i], g.r[4] < price)).join('')));
}

function learn(i) {
  if (!g.offers?.includes(i) || !find('gem') || !pay([0, 0, 0, 0, costSkill()])) return;
  g.buys++;
  g.offers = null;
  if (!g.skill[i]) g.slots.push(i);
  g.skill[i]++;
  closeMenu();
  msg(sk[i] + ' · ур. ' + g.skill[i]);
}

function waveInfo() {
  menu('Волна ' + min(RULES.maxWave, g.wave + 1) + ' / 10', '<p>' + (fight() ? 'После боя — отдых ' + RULES.rest + ' с.' : g.wave < RULES.maxWave ? 'Направление — ' + g.side.map(i => dirs[i]).join(', ') + '. До нападения ' + time(g.timer) + '.' : 'Последняя волна.') + '</p><p>Врагов на карте — ' + g.e.length + '. В очереди — ' + g.q.length + '. Досрочный вызов даёт на 25% больше душ.</p>' + btn('Вызвать через 5 секунд', 'early()', '×1,25 душ', fight() || g.timer <= RULES.warning || g.time - g.last < 10 || g.wave >= RULES.maxWave, 'primary'));
}

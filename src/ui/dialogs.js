const img = k => '<img draggable="false" alt="" src="' + src[k] + '">',
  btn = (s, fn, sub = '', off = false, cls = '') => '<button class="' + cls + '" onclick="' + fn + '" ' + (off ? 'disabled' : '') + '>' + s + (sub ? '<small>' + sub + '</small>' : '') + '</button>',
  price = (a,showFrom=Infinity) => a.map((n,i)=>n||i>=showFrom?'<span class="cost" title="'+rn[i]+'">'+n+img(ri[i])+'</span>':'').join(''),
  can = a => a.every((n, i) => g.r[i] >= n),
  pay = a => {
    if (!can(a)) return false;
    a.forEach((n, i) => g.r[i] -= n);
    return true;
  };

function menu(title, s, lock = false) {
  pause();
  place = '';
  $('ui').inert=true;
  $('modal').hidden = false;
  $('panel').className='';
  $('panel').innerHTML = '<h2>' + title + (lock ? '' : btn('×', 'closeMenu()')) + '</h2>' + s;
  $('panel').scrollTop = 0;
}

function closeMenu() {
  if (g.end) return result();
  const resume=$('panel').className==='crystalChoice'&&resumeAfterChoice;
  resumeAfterChoice=false;
  $('panel').className='';
  $('ui').inert=false;
  $('modal').hidden = true;
  if(resume&&paused&&!document.hidden)toggle();
  hud();
  save();
}

function mode() {
  menu('Сложность забега', '<p>В обычном режиме действуют базовые характеристики шамана и врагов. Для знакомства с игрой можно усилить шамана.</p>' + btn('Обычный', 'g.easy=false;closeMenu()', 'Базовые параметры', false, !g.easy ? 'primary' : '') + btn('Лёгкий', 'g.easy=true;closeMenu()', 'Урон шамана ×3, входящий урон −65%', false, g.easy ? 'primary' : ''));
}

function help() {
  menu('Деревня шамана', '<p>Продержитесь 30 волн. Шаман атакует сам. После гибели он возвращается через 3 с. Пока его нет, враги атакуют постройки.</p><p>Коснитесь земли или ведите пальцем слева. На компьютере — WASD или стрелки. Пробел ставит игру на паузу.</p><p>Маги сражаются, остальные жители прячутся перед волной. После зачистки у вас 60 секунд отдыха. Скорость игры переключается по кругу ×1 → ×2 → ×3. Подойдите к гостю и нажмите на него, когда появится белая стрелка. Под здоровьем показаны жители и общая вместимость. Срубленные деревья освобождают землю навсегда. После третьей волны придёт торговец. Подготовьте для него жильё.</p>' + btn('Обучение','guide()')+btn('Снаряжение','inventory()')+btn('Способности', 'magic()') + btn('Сложность', 'mode()', g.easy ? 'Лёгкий' : 'Обычный') + btn('Настройки','settings()') + btn('В главное меню', 'showTitle()', 'Сохранить матч') + btn('Завершить матч', 'endPrompt()', '◆ ' + reward(g)));
}

function result() {
  menu(g.end, '<p><b class="gem">◆ +' + g.earned + ' алмазов · всего ' + profile.diamonds + '</b></p><p>Волн отражено — ' + g.cleared + ' из 30<br>Повержено врагов — ' + g.kills + '<br>Осталось жителей — ' + g.p.length + '<br>Боссов — '+g.bossKills+' · смертей шамана — '+g.deaths+' · потеряно жителей — '+g.lost+'<br>Время — ' + time(g.time) + '</p>' + btn('Главное меню', 'saved=null;showTitle()', '', '', 'primary'), true);
}

function info(id) {
  let b = obj(id);
  if (!b) return;
  if (!b.k) return person(id);
  let k = b.k,
    u = upgrade(b),
    s = '<p>' + (natural(b) ? 'Не истощается' : 'Ур. ' + b.lv + ' · '+img('shield')+' ' + Math.ceil(b.hp) + ' / ' + b.m) + '</p>',
    danger = g.time - b.hit < 5 || g.e.some(e => gap(e, b) <= 2);
  if (k === 'base') s += btn('Умения', 'magic()') + btn('Усилить шамана', 'boost()') + btn('Строительство', 'build()');
  if(k==='altar'&&g.elements.length===1)s+=btn('Открыть случайную стихию','unlockSchool()',price([0,0,0,0,30]),g.r[4]<30,'primary');
  if(k==='fire'){
    const full=g.bag.length>=20;
    s+=btn('Получить броню','loot()',full?'Рюкзак полон':price([0,0,0,0,15]),full||g.r[4]<15,'primary');
    if(full)s+=btn('Освободить место','inventory()');
  }
  if(k==='forge')s+=btn('Снаряжение','inventory()');
  if (k === 'gem') s += btn('Улучшения '+price([0,0,0,0,costSkill()]),'visitCrystal()',availableSkills().length?'Выберите одну из двух карт':'Все улучшения получены',!crystalReady());
  if(k==='cannon')s+='<p>Урон '+(18+g.wave)+' · дальность 7 · один выстрел за 1,2 с.</p>';
  if(k==='home')return tentPanel(b,u,danger);
  if (k === 'med') s += '<p>Коек — ' + b.lv * 2 + '. После боя раненые сами придут сюда. Лечение бесплатное.</p>';
  if (k === 'fire' && g.elements.includes(0)) s += btn('Амулет огня · +25% урона', 'if(pay([0,0,0,0,15]))g.charm=true;closeMenu()', g.charm ? 'Куплено' : price([0,0,0,0,15]), g.charm || g.r[4] < 15);
  if (types.includes(k) || plus.includes(k)) s += btn('Работники', 'people()', g.p.filter(p => p.site === id).length + ' / ' + (natural(b) ? 2 : 3)) + (types.includes(k) ? btn('Подойти для сбора', 'walk=entry(obj(' + id + '));closeMenu()', 'После паузы') : '');
  if(u)s+='<p>Следующий уровень · '+(u[1]+(k==='base'?bonus('tent'):0))+' HP'+(k==='med'?' · коек 4':k==='base'?' · '+Object.values(defs).filter(v=>v[5]===b.lv+1).map(v=>v[0]).join(', '):' · +2 к добыче')+'</p>';
  if (u) s += btn('Улучшить до ур. ' + (b.lv + 1), 'improve(' + id + ')', danger ? 'Под угрозой' : price(u[0]), danger || !can(u[0]));
  if (b.hp < b.m) s += btn('Ремонт +50', 'fix(' + id + ')', fight() ? 'После боя' : price(repair(b)), fight() || !can(repair(b)));
  if (k !== 'base' && !natural(b)) s += btn('Снести', 'removeB(' + id + ')', 'Вернуть до 50% затрат', fight() || danger);
  menu(defs[k][0], s);
}

function removeB(id) {
  let b = obj(id);
  const warning=b.k==='home'&&occupants(id).length?'<p>Жители займут свободные места. Без жилья они перестанут добывать ресурсы.</p>':'';
  menu('Снести здание?', warning+btn('Подтвердить', 'demolish(' + id + ')') + btn('Отмена', 'info('+id+')'));
}

function boost() {
  menu('Шаман · ' + price([0,0,0,g.r[3]]), ['Урон +10%', 'Здоровье +15%', 'Скорость +8%'].map((n, i) => {
    let p = prices[i][g.buff[i]];
    return btn(n, 'buyBuff(' + i + ')', p ? price([0,0,0,p]) : 'Максимум', !p || g.r[3] < p);
  }).join(''));
}

function buyBuff(i) {
  g.r[3] -= prices[i][g.buff[i]++];
  updateHealth();save();
  boost();
}

function costSkill() {
  return [10, 18, 30, 45, 60][min(4, g.buys)];
}

function waveInfo() {
  menu('Волна ' + min(RULES.maxWave, g.wave + (fight()?0:1)) + ' / 30', forecast()+'<p>' + (fight() ? 'После боя — отдых ' + RULES.rest + ' с.' : g.wave < RULES.maxWave ? 'Направление — ' + g.side.map(i => dirs[i]).join(', ') + '. До нападения ' + time(g.timer) + '.' : 'Последняя волна.') + '</p><p>Врагов на карте — ' + g.e.length + '. В очереди — ' + g.q.length + '. Досрочный вызов даёт на 25% больше душ.</p>' + btn('Вызвать через 5 секунд', 'early()', '×1,25 душ', fight() || g.timer <= RULES.warning || g.time - g.last < 10 || g.wave >= RULES.maxWave, 'primary'));
}

function time(t) {
  return F(t / 60) + ':' + String(F(t % 60)).padStart(2, '0');
}

function put(id, v) {
  if ($(id)._v !== v) {
    $(id)._v = v;
    $(id).innerHTML = v;
  }
}

function hud() {
  let h = g.h;
  put('life', [h, base()].map((a, i) => '<div>' + (i ? 'Палатка' : a.dead > 0 ? 'Возврат ' + Math.ceil(a.dead) : 'Шаман') + '<span>' + max(0, Math.ceil(a.hp)) + '/' + a.m + '</span></div><meter style="--c:' + (i ? '#62c59c' : '#f36850') + '" max="' + a.m + '" value="' + max(0, a.hp) + '"></meter>').join(''));
  put('wallet',price([0,0,0,F(g.r[3]),F(g.r[4])],3));
  put('res', g.r.slice(0,3).map((v, i) => '<span title="' + rn[i] + '">' + img(ri[i]) + (i === 4 ? v : F(v + 1e-6)) + '</span>').join(''));
  put('round', 'Волна ' + min(RULES.maxWave, g.wave + (fight() ? 0 : 1)) + ' / 30<small>' + (fight() ? 'Врагов · ' + (g.q.length + g.e.length) : (g.cleared ? 'Отдых · ' : 'Через ') + time(Math.ceil(g.timer))) + '</small>');
  put('speed', '×' + g.speed);
  put('main', place ? btn('Готово', 'toggle()') : btn(paused ? 'Продолжить' : 'Ⅱ', 'toggle()', '', '', paused ? 'primary' : '').replace('<button', '<button aria-label="'+(paused?'Продолжить':'Пауза')+'" id="play"'));
  put('pop', img('folk') + g.p.length + ' / <em>' + cap() + '</em>');
  put('newcomer', g.guest && !place ? btn(g.guest.j === 3 ? 'Торговец ↓' : g.guest.j===4?'Маг ↓':'Гость ↓', 'callGuest()') : '');
  put('tools', [['build', 'Строить', 'build()'],['gear1','','inventory()']].map(([i, n, f]) => btn(img(i) + '<span>' + n + '</span>', f, '', false, 'tool').replace('<button','<button aria-label="'+(n||'Снаряжение')+'"')).join(''));
  let key = g.slots.join()+':'+g.skill.join();
  if (lastUI !== key) {
    lastUI = key;
    $('skills').style.setProperty?.('--cols',min(4,g.slots.length));
    $('skills').innerHTML = g.slots.map(i => '<button title="' + sk[i] + '" onclick="magic()">' + img('s' + i) + '<span></span></button>').join('');
  }
  Array.from($('skills').children).forEach((b, i) => {
    let t = g.cool[g.slots[i]];
    b.lastElementChild.textContent = t ? Math.ceil(t) : '';
    b.style.filter = t ? 'grayscale(.7)' : '';
  });
  $('notice').textContent = performance.now() < until && note ? note : place ? defs[place][0] + ' · выберите место на сетке' : paused && g.started ? 'Игра на паузе' : !g.started ? 'Защитите палатку · 30 волн' : '';
  const boss=g.e.find(e=>isBoss(e.v));
  $('alert').textContent = boss?en[boss.v]+' · '+Math.ceil(boss.hp)+' / '+boss.m: g.wave < RULES.maxWave && g.timer <= RULES.warning ? 'Через ' + Math.ceil(g.timer) + ' с · ' + g.side.map(i => dirs[i]).join('  ') : '';
  if(!storageOK)$('notice').textContent='Ошибка сохранения · экспортируйте прогресс';
  let targetResource = resource();
  put('context', targetResource && !paused ? '<button onpointerdown="gather(event)" style="touch-action:none">' + (targetResource.v != null ? 'Рубить' : 'Сбор') + ' · держите 3 с</button>' : '');
}

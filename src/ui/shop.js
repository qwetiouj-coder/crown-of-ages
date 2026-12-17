let shopTab = 0;

function shop(tab = 0) {
  shopTab = tab;
  const scroll = screenMode === 'shop' && $('perkList') && $('perkList').scrollTop || 0;
  const rows = Object.values(PERKS).filter(p => p.group === tab).map(p => {
    const level = profile.levels[p.key] || 0;
    const cost = perkPrice(p.key, level);
    const maxed = level >= p.cap;
    const later = tab === 1 && p.key !== 'fire';
    return '<div class="perk">' + img(p.icon) + '<div><strong>' + p.title + '</strong> <i>' + level + ' / ' + p.cap + '</i><small>' + p.effect + (later ? ' · в запас' : '') + '</small></div>' + btn(maxed ? 'Макс.' : cost + ' <b>◆</b>', "buyPerk('" + p.key + "')", '', maxed || cost > profile.diamonds, 'primary') + '</div>';
  }).join('');
  chooseScreen('shop', '<section class="shopbox"><header>' + btn('‹ Меню', 'showTitle()') + '<strong>Улучшения</strong><b>◆ ' + profile.diamonds + '</b></header>' + '<nav>' + ['Шаман и деревня', 'Стихии', 'Ресурсы'].map((n, i) => btn(n, 'shop(' + i + ')', '', false, i === tab ? 'primary' : '')).join('') + '</nav>' + '<div id="perkList">' + rows + '</div><footer>' + (!storageOK ? 'Хранилище недоступно. Прогресс действует до закрытия страницы.' : tab === 1 ? 'Сейчас доступен огонь. Бонусы других стихий сохранятся до их открытия.' : 'Постоянные бонусы вступают в силу с новой игры.') + '</footer></section>');
  if (scroll) $('perkList').scrollTop = scroll;
}

function endPrompt() {
  menu('Завершить матч?', '<p>Вы получите ' + reward(g) + ' ◆. Продолжить этот матч после завершения будет нельзя.</p>' + btn('Забрать алмазы', "finishRun('Матч завершён')", '', false, 'primary') + btn('Назад', 'help()'));
}

function newMatch() {
  if (!saved) return elementsPage();
  chooseScreen('select', '<h1>Новый матч?</h1><p>Текущий матч завершится. Вы получите ' + reward(saved) + ' ◆.</p>' + btn('Завершить и начать новый', 'replaceRun()', '', '', 'primary') + btn('Назад', 'showTitle()', '', '', 'back'));
}

function replaceRun() {
  if (!saved) return;
  profile.diamonds += reward(saved);
  saved = null;
  g.started = false;
  persist(null);
  elementsPage();
}

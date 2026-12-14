import {
  clamp,
  dateOf,
  year,
  month,
  live,
  lands,
  warOf,
  borders,
  relation,
  pact,
  water,
  cost,
  obstacle,
} from './simulation.js'
import { layers } from './cartography.js'
const pathsUI = {
  crown: 'M2 5l5 5 5-7 5 7 5-5-3 13H5ZM5 21h14M8 14h8',
  menu: 'M3 5h18M3 12h18M3 19h18',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  close: 'M5 5l14 14M19 5L5 19',
  focus: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5M9 12h6m-3 3V9',
  world:
    'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20ZM2 12h20M12 2c-6 6-6 14 0 20M12 2c6 6 6 14 0 20',
  region: 'M2 21h20M4 21V10L12 3l8 7v11M9 21v-7h6v7M2 11l10-9 10 9',
  layers: 'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  power: 'M14 2 4 14h7l-1 8 10-13h-7Z',
  news: 'M12 6C8 3 4 4 2 5v15q5-2 10 0 5-2 10 0V5q-5-2-10 1v14M5 9h4m-4 4h4m6-4h4m-4 4h4',
  search: 'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14Zm5 12 6 6',
  war: 'M3 3l5 1 12 14-2 2L4 8ZM4 20l5-6m5-5 4-5 3-1-1 5-4 4M3 15l6 6m6 0 6-6',
  court: 'M3 9h18L12 3ZM5 12v6m5-6v6m4-6v6m5-6v6M3 21h18',
  faith: 'M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4Z',
  disaster: 'M12 2 1 21h22ZM12 9v5m0 3v1',
  build: 'M3 21V8h5v4h8V8h5v13ZM6 8V3h5l-1 2 1 1H6m12 2V3h4m-12 18v-5h4v5',
  pop: 'M9 4a4 4 0 1 0 0 8 4 4 0 1 0 0-8ZM2 21a7 7 0 0 1 14 0m0-16c5 0 5 6 1 7m1 3q4 1 4 6',
  pause: 'M8 5v14m8-14v14',
}
const ico = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  pathsUI[k] +
  '"/></svg>'
const by = (id) => document.getElementById(id)
const btn = (a, t, cls = '', off = false, label = '') =>
  '<button data-cmd="' +
  a +
  '" class="' +
  cls +
  '" ' +
  (off ? 'disabled ' : '') +
  (label ? 'aria-label="' + label + '"' : '') +
  '>' +
  t +
  '</button>'
const fmt = (n) => Math.round(n).toLocaleString('ru-RU')
const short = (n) =>
  n > 999999
    ? (n / 1e6).toFixed(2).replace('.', ',') + ' млн'
    : n > 9999
      ? fmt(n / 1000) + ' тыс.'
      : fmt(n)
const signed = (n) =>
  '<span class="' +
  (n < 0 ? 'danger' : 'good') +
  '">' +
  (n > 0 ? '+' : '') +
  (Math.abs(n) < 10 ? Number(n.toFixed(1)) : fmt(n)) +
  '</span>'
const row = (a, b) =>
  '<div class="row"><span>' + a + '</span><b>' + b + '</b></div>'
const meter = (name, n, color = '#5a8767') =>
  row(name, fmt(n) + '%') +
  '<div class="bar"><i style="width:' +
  clamp(n) +
  '%;background:' +
  color +
  '"></i></div>'
const small = (t) => '<small>' + t + '</small>',
  hint = (t) => '<p class="hint">' + t + '</p>'
const title = (t) => '<h3>' + t + '</h3>',
  box = (t) => '<div class="box">' + t + '</div>'
const grid = (t) => '<div class="grid">' + t + '</div>'
const stats = (items) =>
  '<div class="stats">' +
  items
    .map(([t, v]) => '<div class="stat">' + v + small(t) + '</div>')
    .join('') +
  '</div>'
const shield = (r) =>
  '<span class="shield" style="background:' +
  r.color +
  '">' +
  ['♜', '✦', '♞', '♛', '⚜', '✶'][r.root % 6] +
  '</span>'
const dropdown = (id, items) =>
  '<select id="' +
  id +
  '">' +
  items
    .map(([k, t]) => '<option value="' + k + '">' + t + '</option>')
    .join('') +
  '</select>'
const choice = (type, current, items) =>
  '<div class="flex">' +
  items
    .map((t, i) => btn(type + ':' + i, t, current === i ? 'active' : ''))
    .join('') +
  '</div>'
const toolbar = {
  world: 'Мир',
  search: 'Поиск',
  layers: 'Слои',
  power: 'Влияние',
  news: 'Летопись',
}
const tabsUI = ['Земля', 'Двор', 'Хозяйство', 'Влияние']
const crisisDetails = {
  plague: 'Смертность каждый месяц',
  fire: 'Лес выгорит, лесопилка исчезнет',
  quake: 'Разрушение стен и части города',
  drought: 'Урожай уменьшится на полгода',
  flood: 'Утрата полей и части населения',
  bounty: 'Почти двойной урожай на полгода',
}
export function dashboard(d, atlas, io) {
  const b = d.rules,
    drawer = by('drawer')
  let view = '',
    id = 0,
    tab = 0,
    filter = 'all',
    awaitTarget = false,
    section = '',
    query = '',
    limit = 35,
    toastId
  function state() {
    return io.game.state
  }
  function announce(msg) {
    clearTimeout(toastId)
    by('toast').textContent = msg
    by('toast').hidden = false
    toastId = setTimeout(() => (by('toast').hidden = true), 2900)
  }
  function bar() {
    const s = state(),
      rs = live(s)
    by('bar').innerHTML =
      '<div class="brand">' +
      ico('crown') +
      'Корона веков</div><div class="metrics"><span>' +
      ico('court') +
      rs.length +
      '</span><span>' +
      ico('pop') +
      short(rs.reduce((v, r) => v + r.total, 0)) +
      '</span><span>' +
      ico('war') +
      s.wars.length +
      '</span></div><div class="time"><strong id="date">' +
      dateOf(s.tick) +
      '</strong>' +
      [0, 1, 10, 60, 360]
        .map((v, i) =>
          btn(
            'speed:' + v,
            v ? ['', '1×', '10×', '60×', '360×'][i] : ico('pause'),
            io.game.speed === v ? 'active' : '',
            false,
            v ? v + ' дней в секунду' : 'Пауза',
          ),
        )
        .join('') +
      '</div>' +
      btn('view:menu', ico('menu'), '', false, 'Меню')
    by('camera').innerHTML =
      btn('zoom:in', ico('plus'), '', false, 'Приблизить') +
      btn('zoom:out', ico('minus'), '', false, 'Отдалить') +
      btn('fit', ico('focus'), '', false, 'Вся Европа')
    by('dock').innerHTML = Object.entries(toolbar)
      .map(([v, t]) =>
        btn(
          'view:' + v,
          ico(v) + t,
          view === v || (v === 'power' && view === 'region' && tab === 3)
            ? 'active'
            : '',
        ),
      )
      .join('')
    const top = s.news[0]
    by('caption').innerHTML = awaitTarget
      ? btn('stopTarget', ico('power') + 'Коснитесь земли на карте · отмена')
      : !io.game.speed && s.tick === 0
        ? btn('speed:10', ico('world') + 'Запустить историю · 10×')
        : btn(
            'event:' + top.id,
            ico(top.kind) + '<span>' + top.text + '</span>',
          )
    const m = atlas.mode
    by('mapKey').hidden = !m
    by('mapKey').innerHTML =
      layers[m] +
      (m > 1 && m < 8
        ? '<br>0 <i style="background:linear-gradient(90deg,' +
          [
            '',
            '',
            '#ac8057,#387d49',
            '#be9d73,#3264a1',
            '#caba84,#285b47',
            '#d6b581,#585767',
            '#f3d9a1,#9d3e39',
            '#629878,#a22f3d',
          ][m] +
          ')"></i> ' +
          (m === 6 ? '105 тыс.+' : '75%+')
        : '')
  }
  function councilBox(s, r) {
    if (!r.council) return ''
    const item = b.petitions[r.council.type]
    return box(
      '<h4>' +
        item.name +
        '</h4>' +
        small('До решения совета · ' + (r.council.until - month(s)) + ' мес.') +
        '<p>' +
        item.text +
        '</p>' +
        hint(item.result) +
        grid(
          btn(
            'decree:1',
            item.yes + (item.cost ? ' · ' + item.cost + ' зол.' : ''),
            'main',
            r.gold < item.cost,
          ) + btn('decree:0', item.no),
        ),
    )
  }
  function world(s) {
    const rs = live(s).sort((a, b) => b.total - a.total)
    return (
      stats([
        ['Державы', rs.length],
        ['Жители', short(rs.reduce((n, r) => n + r.total, 0))],
        ['Войны', s.wars.length],
      ]) +
      hint(
        'Вы наблюдаете альтернативную историю Европы. Державы сами развиваются, торгуют и меняют границы. Выберите любую землю на карте, чтобы повлиять на её судьбу.',
      ) +
      (rs.some((r) => r.council)
        ? title('Советы ждут решения') +
          rs
            .filter((r) => r.council)
            .map((r) =>
              btn(
                'council:' + r.capital,
                shield(r) +
                  '<span>' +
                  r.name +
                  small(
                    b.petitions[r.council.type].name +
                      ' · ' +
                      (r.council.until - month(s)) +
                      ' мес.',
                  ) +
                  '</span>',
                'block',
              ),
            )
            .join('')
        : '') +
      row('Городов', s.provinces.filter((p) => p.city).length) +
      row(
        'Бедствий сейчас',
        s.provinces.filter((p) => p.crisis && p.crisis !== 'bounty').length,
      ) +
      row(
        'Земель с голодом',
        s.provinces.filter((p) => s.realms[p.owner].shortage > 0).length,
      ) +
      row(
        'Действующих верований',
        new Set(s.provinces.map((p) => p.faith)).size,
      ) +
      row(
        'Культур и языков',
        new Set(s.provinces.map((p) => p.culture)).size +
          ' / ' +
          new Set(s.provinces.map((p) => p.lang)).size,
      ) +
      (s.wars.length
        ? title('Войны') +
          s.wars
            .map((w) =>
              btn(
                'go:' + s.realms[w.a].capital,
                ico('war') +
                  '<span>' +
                  s.realms[w.a].name +
                  ' и ' +
                  s.realms[w.b].name +
                  small(
                    w.age +
                      ' мес. · перевес ' +
                      fmt(w.score) +
                      ' в пользу нападающих',
                  ) +
                  '</span>',
                'block',
              ),
            )
            .join('')
        : '') +
      (s.history.length
        ? title('Последние годы') +
          s.history
            .slice(-5)
            .reverse()
            .map((v) =>
              row(
                v.year + ' год',
                short(v.pop) + ' · держав ' + v.n + ' · войн ' + v.w,
              ),
            )
            .join('')
        : '') +
      title('Державы по населению') +
      rs
        .map((r) =>
          btn(
            'go:' + r.capital,
            shield(r) +
              '<span>' +
              r.name +
              small(r.king.name + ' · ' + r.king.trait) +
              '</span><span>' +
              short(r.total) +
              '</span>',
            'block',
          ),
        )
        .join('')
    )
  }
  function territory(s, p, r, h) {
    const rival = s.faiths[p.challenger]
    return (
      stats([
        ['Жители', short(p.pop)],
        ['За месяц', signed(p.growth)],
        ['Город', p.city ? 'ур. ' + p.city : 'Село'],
      ]) +
      (p.crisis
        ? box(
            '<b>' +
              b.disasters[p.crisis] +
              '</b> · ' +
              p.months +
              ' мес.' +
              small(crisisDetails[p.crisis]),
          )
        : '') +
      (r.shortage
        ? box(
            '<strong class="danger">Голод · не хватает ' +
              fmt(r.shortage * 100) +
              '% еды</strong>',
          )
        : '') +
      row('Переселение за месяц', signed(p.migration || 0)) +
      row('Держава', r.name) +
      row('Столица', s.provinces[r.capital].name) +
      row('Культура', p.culture) +
      row('Язык', p.lang) +
      row('Вера', s.faiths[p.faith].name) +
      small('Учение · ' + b.dogmas[s.faiths[p.faith].doctrine]) +
      (rival && p.influence > 1
        ? meter('Влияние · ' + rival.name, p.influence, '#a2798e')
        : '') +
      meter('Недовольство', p.unrest, '#ad5d40') +
      title('Природа и ресурсы') +
      hint(
        [
          h.alt > 50 ? 'Горы' : h.alt > 22 ? 'Холмы' : 'Равнина',
          h.coast ? 'Морской берег' : 'Внутренние земли',
          h.river ? 'Крупная река' : '',
        ]
          .filter(Boolean)
          .join(' · '),
      ) +
      meter('Плодородие', h.soil) +
      meter('Пресная вода', water(p, h), '#487f9c') +
      meter('Лесной покров', p.forest) +
      meter('Камень и руда', h.stone, '#938578') +
      hint(
        h.soil < 30
          ? 'Поля здесь не создать. Продовольствие дают промыслы и торговля.'
          : h.water < 40
            ? 'Нехватка воды снижает урожай. Помогут каналы.'
            : 'Почва подходит для полей. Летом и осенью урожай выше.',
      ) +
      btn('tab:2', ico('build') + ' Строительство и казна', 'wide main') +
      title('Соседние земли') +
      grid(
        [...h.adj, ...h.sea]
          .map((q) =>
            btn(
              'go:' + q,
              s.provinces[q].name + (h.sea.includes(q) ? ' ⚓' : ''),
            ),
          )
          .join(''),
      )
    )
  }
  function court(s, p, r) {
    const t = b.traits[r.king.trait],
      w = warOf(s, r.id)
    return (
      councilBox(s, r) +
      box(
        '<h4>' +
          r.name +
          ' · Дом ' +
          r.house +
          '</h4>' +
          row('Правитель', r.king.name + ', ' + r.king.age) +
          row('Характер', r.king.trait) +
          small(
            'Власть ' +
              (t[0] > 0 ? '+' : '') +
              t[0] +
              ' · сила ×' +
              t[1] +
              ' · доход ×' +
              t[2] +
              (r.king.age < 16 ? ' · регентство до 16 лет' : ''),
          ) +
          row(
            'Преемник',
            r.law ? 'Совет выберет герцога' : r.heir.name + ', ' + r.heir.age,
          ) +
          row('Смена власти', r.reigns - 1),
      ) +
      meter('Легитимность', r.legitimacy) +
      meter('Поддержка знати', r.nobles) +
      meter('Поддержка духовенства', r.clerics) +
      meter('Поддержка гильдий', r.guilds) +
      (r.charter ? row('Хартия вольностей', r.charter + ' мес.') : '') +
      (r.tolerance ? row('Свобода веры', r.tolerance + ' мес.') : '') +
      title('Герцог · ' + p.name) +
      row('Имя', p.duke.name + ', ' + p.duke.age) +
      row('Способности', p.duke.skill + '/100') +
      meter('Верность', p.loyalty) +
      hint(
        'При недовольстве от 68% и верности до 27% возможен мятеж. В столице он ведёт к перевороту.',
      ) +
      title('Престолонаследие') +
      choice('law', r.law, b.laws) +
      title('Налог') +
      choice('tax', r.tax, b.tax) +
      title('Курс совета') +
      grid(
        Object.entries(b.policies)
          .map(([k, v]) =>
            btn('policy:' + k, v, k === r.policy ? 'active' : ''),
          )
          .join(''),
      ) +
      hint(
        'Совет может изменить курс в начале года. Военные сборы увеличивают армию, помощь бедным снижает недовольство, единая вера ускоряет обращение.',
      ) +
      title('Дипломатия') +
      row('Численность войска', fmt(r.army * 100)) +
      (w
        ? box(
            'Война · ' +
              s.realms[w.a === r.id ? w.b : w.a].name +
              small(
                'Идёт ' +
                  w.age +
                  ' мес. · перевес ' +
                  fmt(Math.abs(w.score)) +
                  ' · ' +
                  s.realms[w.score >= 0 ? w.a : w.b].name,
              ) +
              btn(
                'peace:' + (w.a === r.id ? w.b : w.a),
                'Заключить мир',
                'wide main',
              ),
          )
        : '') +
      borders(s, d, r)
        .map((v) => {
          const a = pact(s, r.id, v.id)
          return row(
            v.name,
            a
              ? (a.kind === 'ally' ? 'Союз' : 'Перемирие') +
                  ' · ' +
                  (a.until - month(s)) +
                  ' мес.'
              : 'Отношения ' + signed(relation(s, r, v)),
          )
        })
        .join('') +
      btn('tab:3', 'Вмешаться в политику', 'main wide')
    )
  }
  function economyView(s, p, r) {
    const f = p.flow,
      n = r.net
    return (
      title('Казна · ' + r.name) +
      hint(
        'Запас и месячный баланс до лимита хранения. Торговля включена в золото. Стройка оплачивается сразу.',
      ) +
      ['gold', 'food', 'wood', 'stone', 'iron']
        .map((k, i) =>
          row(
            ['Золото', 'Еда', 'Дерево', 'Камень', 'Железо'][i],
            fmt(r[k]) + '  ' + signed((n[k] || 0) + (i === 0 ? r.trade : 0)),
          ),
        )
        .join('') +
      row('Доходы / расходы', fmt(n.income || 0) + ' / ' + fmt(n.upkeep || 0)) +
      row('Цена зерна', r.price.toFixed(2)) +
      row('Внешняя торговля', signed(r.trade)) +
      (r.routes.length
        ? title('Торговля зерном') +
          r.routes
            .map((v) =>
              row(
                v.name,
                signed(v.grain) + ' еды · ' + signed(v.value) + ' зол.',
              ),
            )
            .join('')
        : '') +
      title('Хозяйство · ' + p.name) +
      (f.grain == null
        ? hint('Первый отчёт появится через месяц.')
        : row(
            'Производство / спрос еды',
            f.grain.toFixed(1) + ' / ' + f.consume.toFixed(1),
          ) +
          row(
            'Дерево / камень / руда',
            [f.wood, f.stone, f.iron].map((v) => v.toFixed(1)).join(' / '),
          ) +
          row('Чистый доход', signed(f.coin - f.upkeep))) +
      title('Строительство') +
      hint(
        'Списывается из казны державы. Один проект на регион. Правитель также принимает решения самостоятельно.',
      ) +
      (p.build
        ? box(
            '<b>' +
              b.buildings[p.build.key][0] +
              '</b> · осталось ' +
              p.build.left +
              ' мес.',
          )
        : '') +
      [
        'city',
        'farm',
        'well',
        'saw',
        'quarry',
        'market',
        'port',
        'walls',
        'temple',
      ]
        .map((k) => {
          const err = obstacle(p, r, k, d),
            [gold, wood, stone, time] = cost(r, k, d)
          return box(
            '<div class="row"><b>' +
              b.buildings[k][0] +
              (k === 'city' ? ' · ' + p.city + '/3' : '') +
              '</b>' +
              btn('build:' + k, err || 'Строить', err ? '' : 'main', !!err) +
              '</div>' +
              small(b.buildings[k][5]) +
              (err === 'Построено'
                ? ''
                : small(
                    gold +
                      ' зол. · ' +
                      wood +
                      ' дер. · ' +
                      stone +
                      ' кам. · ' +
                      time +
                      ' мес.',
                  )),
          )
        })
        .join('')
    )
  }
  function powers(s, p, r) {
    const targets = borders(s, d, r)
    return (
      hint(
        'Действия меняют мир сразу. Время остановлено при открытии этой вкладки. Запустите часы, чтобы увидеть последствия.',
      ) +
      title('Стихии · ' + p.name) +
      grid(
        Object.entries(b.disasters)
          .map(([k, t]) =>
            btn('crisis:' + k, t, k === 'bounty' ? 'main' : 'bad'),
          )
          .join(''),
      ) +
      (p.crisis
        ? box(
            b.disasters[p.crisis] +
              ' · ' +
              p.months +
              ' мес.' +
              small(crisisDetails[p.crisis]),
          )
        : '') +
      grid(btn('heal', 'Успокоить земли') + btn('aid', 'Пополнить казну')) +
      title('Власть · ' + r.name) +
      row('Правитель', r.king.name + ' · ' + r.king.trait) +
      row('Герцог', p.duke.name) +
      grid(
        btn('ask:king', 'Убить правителя', 'bad') +
          btn('ask:duke', 'Убить герцога', 'bad'),
      ) +
      btn('revolt', 'Поднять мятеж', 'wide bad') +
      '<label>Изменить характер правителя</label>' +
      dropdown(
        'trait',
        Object.keys(b.traits).map((t) => [t, t]),
      ) +
      btn('change', 'Назначить характер', 'wide') +
      title('Война и союз') +
      (targets.length
        ? '<label>Соседняя держава</label>' +
          dropdown(
            'target',
            targets.map((v) => [
              v.id,
              v.name + (warOf(s, v.id) ? ' · воюет' : ''),
            ]),
          ) +
          grid(
            btn('deal:war', 'Начать войну', 'bad') +
              btn('deal:ally', 'Создать союз'),
          ) +
          hint(
            'Война возможна через общую границу или морской путь. Союзники добавляют часть своей силы. Мир доступен во вкладке «Двор».',
          )
        : 'Нет соседних держав.') +
      title('Основать религию') +
      '<input id="faithName" maxlength="30" placeholder="Название или случайная вера">' +
      dropdown(
        'doctrine',
        b.dogmas.map((t, i) => [
          i,
          t +
            ' · ' +
            ['меньше смертей', 'больше камня', 'выше доход', 'сильнее войско'][
              i
            ],
        ]),
      ) +
      btn('found', 'Создать веру в регионе', 'wide main') +
      hint(
        'Новая вера получает храм. Основание в столице меняет веру двора. Торговля и соседство помогают идеям распространяться.',
      ) +
      dropdown(
        'existing',
        s.faiths.map((f, i) => [i, f.name]),
      ) +
      btn('convert', 'Обратить регион', 'wide')
    )
  }
  function results(s) {
    const matches = (s1) => s1.toLowerCase().includes(query.toLowerCase())
    return (
      live(s)
        .filter((r) => matches(r.name))
        .map((r) =>
          btn(
            'go:' + r.capital,
            shield(r) + r.name + '<span>›</span>',
            'block',
          ),
        )
        .join('') +
        s.provinces
          .filter((p) => matches(p.name))
          .map((p) =>
            btn(
              'go:' + p.id,
              p.name + '<span>' + s.realms[p.owner].name + '</span>',
              'block',
            ),
          )
          .join('') || hint('Совпадений нет')
    )
  }
  function layersView(s) {
    let m = atlas.mode,
      counts = new Map()
    if (m >= 8)
      for (const p of s.provinces) {
        const key =
          m === 8 ? s.faiths[p.faith].name : m === 9 ? p.culture : p.lang
        counts.set(key, (counts.get(key) || 0) + p.pop)
      }
    return (
      grid(
        layers
          .map((v, i) => btn('layer:' + i, v, i === m ? 'active' : ''))
          .join(''),
      ) +
      hint(
        [
          'Цвет показывает владельца. Пунктиром отмечены войны.',
          'Равнины, холмы и горы. Рельеф влияет на оборону.',
          'Менее 30% — поля недоступны.',
          'Реки, осадки, каналы и засухи определяют доступ к воде.',
          'Лес медленно восстанавливается после вырубки.',
          'Влияет на добычу камня и железа.',
          'Чем темнее, тем больше жителей.',
          'Красным отмечены неспокойные регионы.',
          'Вера большинства в регионе.',
          'Местные традиции меняются после завоеваний.',
          'Язык жителей и новые местные говоры.',
        ][m],
      ) +
      [...counts]
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => row(k, short(v)))
        .join('') +
      btn('fit', 'Показать всю Европу', 'wide main')
    )
  }
  function newsView(s) {
    const events = s.news.filter((e) => filter === 'all' || e.kind === filter)
    return (
      '<label>События · последние 240 записей</label>' +
      dropdown(
        'category',
        Object.entries({
          all: 'Все события',
          court: 'Двор и политика',
          war: 'Войны и союзы',
          build: 'Стройки',
          disaster: 'Стихийные события',
          faith: 'Вера и культура',
          world: 'Вмешательства',
        }),
      ) +
      events
        .slice(0, limit)
        .map((e) =>
          btn(
            'event:' + e.id,
            ico(e.kind) + '<div>' + small(dateOf(e.tick)) + e.text + '</div>',
            'event',
          ),
        )
        .join('') +
      (events.length > limit ? btn('more', 'Показать ещё', 'wide') : '') +
      (events.length ? '' : hint('Событий пока нет'))
    )
  }
  function menu(s) {
    return (
      title('Живая Европа') +
      hint(
        'Альтернативная история, 1000 год. География основана на современной береговой линии. Державы, ресурсы и персонажи условны.',
      ) +
      row('Ключ мира', s.seed) +
      row('Прошло лет', year(s) - 1000) +
      hint(
        '1× — день за секунду, 360× — год за секунду. Потяните карту, сведите пальцы или дважды коснитесь. Для вмешательства выберите землю.',
      ) +
      title('Сохранения') +
      hint(
        'Автосохранение в этом браузере каждый месяц. Для переноса на другое устройство экспортируйте файл.',
      ) +
      [0, 1, 2, 3]
        .map((i) =>
          box(
            '<b>' +
              (i ? 'Слот ' + i : 'Автосохранение') +
              '</b>' +
              small(io.label(i)) +
              '<div class="flex">' +
              (i ? btn('save:' + i, 'Записать') : '') +
              btn('load:' + i, 'Загрузить', '', !io.exists(i)) +
              '</div>',
          ),
        )
        .join('') +
      grid(btn('export', 'Экспорт JSON') + btn('import', 'Импорт JSON')) +
      '<input type="file" id="upload" hidden accept=".json,application/json">' +
      title('Новый мир') +
      '<input id="seed" placeholder="Случайный ключ" maxlength="48">' +
      btn('new', 'Начать заново', 'wide main') +
      hint(
        'География сохраняется. Ключ задаёт людей, население и последовательность случайных событий.',
      ) +
      (io.single
        ? ''
        : '<a href="./classic.html">Первая версия · старые сохранения</a>') +
      small('Карта · Natural Earth / world-atlas · PixiJS 8')
    )
  }
  function draw(reset = false) {
    const s = state(),
      p = s.provinces[id],
      r = s.realms[p.owner],
      h = d.geo.regions[id]
    drawer.hidden = !view
    document.body.classList.toggle('open', !!view)
    if (!view) return
    let heading = toolbar[view] || 'Корона веков',
      sub = 'Европа · ' + dateOf(s.tick),
      body,
      extra = ''
    const scroll = reset ? 0 : drawer.querySelector('.content')?.scrollTop || 0
    if (view === 'region') {
      heading = p.name
      sub = r.name + (p.id === r.capital ? ' · Столица' : ' · Герцогство')
      extra =
        '<div class="tabs">' +
        tabsUI
          .map((v, i) => btn('tab:' + i, v, tab === i ? 'active' : ''))
          .join('') +
        '</div>'
      body = [territory, court, economyView, powers][tab](s, p, r, h)
    } else if (view === 'world') body = world(s)
    else if (view === 'search')
      body =
        '<input id="query" type="search" placeholder="Держава или город"><div id="results">' +
        results(s) +
        '</div>'
    else if (view === 'layers') body = layersView(s)
    else if (view === 'news') body = newsView(s)
    else if (view === 'power')
      body =
        hint(
          'Выберите любую страну или поселение. Вы сможете менять правителей, вызывать бедствия, объявлять войны и создавать религии.',
        ) +
        btn('point', ico('focus') + 'Выбрать на карте', 'wide main') +
        title('Вмешаться в столице') +
        live(s)
          .map((o) =>
            btn(
              'power:' + o.capital,
              shield(o) +
                o.name +
                '<span>' +
                s.provinces[o.capital].name +
                '</span>',
              'block',
            ),
          )
          .join('')
    else body = menu(s)
    drawer.innerHTML =
      '<div class="head">' +
      (view === 'region' ? shield(r) : ico(view)) +
      '<div><span class="eyebrow">' +
      sub +
      '</span><h2>' +
      heading +
      '</h2></div>' +
      btn('close', ico('close'), '', false, 'Закрыть') +
      '</div>' +
      extra +
      '<div class="content">' +
      body +
      '</div>'
    drawer.querySelector('.content').scrollTop = scroll
    const head = drawer.querySelector('.head')
    head.onpointerdown = (e) => {
      if (e.target.closest('button') || innerWidth > 760) return
      const start = e.clientY,
        old = drawer.offsetHeight
      head.setPointerCapture(e.pointerId)
      head.onpointermove = (v) =>
        (drawer.style.height = Math.max(95, old + start - v.clientY) + 'px')
      head.onlostpointercapture = () => {
        head.onpointermove = null
        if (drawer.offsetHeight < 145) close()
      }
    }
    if (by('query')) {
      by('query').value = query
      by('query').oninput = (e) => {
        query = e.target.value
        by('results').innerHTML = results(s)
      }
    }
    if (by('trait')) by('trait').value = r.king.trait
    if (by('category')) {
      by('category').value = filter
      by('category').onchange = (e) => {
        filter = e.target.value
        limit = 35
        draw(true)
      }
    }
    if (by('upload'))
      by('upload').onchange = async (e) => {
        const f = e.target.files[0]
        if (!f) return
        try {
          if (f.size > 8000000) throw Error()
          io.restore(await f.text())
          close()
          atlas.home()
          announce('Мир загружен')
        } catch {
          announce('Не удалось открыть сохранение')
        }
      }
  }
  function close() {
    view = ''
    atlas.select(-1)
    drawer.style.height = ''
    bar()
    draw()
  }
  function select(n, index = 0, center = false) {
    if (n < 0) {
      close()
      return
    }
    id = n
    view = 'region'
    tab = awaitTarget ? 3 : index
    awaitTarget = false
    if (tab === 3) io.game.setSpeed(0)
    atlas.select(id)
    if (center || innerWidth < 761) {
      const side =
        innerWidth > 760 || (innerWidth > innerHeight && innerHeight <= 560)
      atlas.focus(
        id,
        center ? 1.15 : atlas.scale(),
        side ? 0.72 : 0.5,
        side ? 0.48 : 0.23,
      )
    }
    bar()
    draw(true)
  }
  function issue(type, key, more = {}) {
    const g = io.game
    if (!g.issueCommand({ type, id, key, ...more }))
      return announce(g.state.log.at(-1).error)
    atlas.paint()
    bar()
    draw()
    if (type === 'build') announce('Проект начат · ' + b.buildings[key][0])
    else if (type === 'revolt')
      announce('Мятеж подготовлен. Запустите время до следующего месяца.')
    else announce(g.state.news[0].text)
  }
  document.addEventListener('click', (e) => {
    const action = e.target.closest('button')?.dataset.cmd
    if (!action) return
    const [a, k] = action.split(':'),
      s = state(),
      g = io.game
    if (a === 'view') {
      awaitTarget = false
      if (view === k) return close()
      view = k
      drawer.style.height = ''
      query = ''
      limit = 35
      if (['menu', 'power'].includes(k)) g.setSpeed(0)
      if (view !== 'region') atlas.select(-1)
      bar()
      draw(true)
    } else if (a === 'close') close()
    else if (a === 'speed') {
      g.setSpeed(+k)
      if (view === 'menu') close()
      bar()
    } else if (a === 'tab') {
      tab = +k
      if (tab === 3) g.setSpeed(0)
      bar()
      draw(true)
    } else if (a === 'council') {
      g.setSpeed(0)
      select(+k, 1, true)
    } else if (a === 'go' || a === 'event' || a === 'power')
      select(+k, a === 'power' ? 3 : 0, true)
    else if (a === 'zoom') atlas.zoom(k === 'in' ? 1.42 : 0.704)
    else if (a === 'fit') {
      atlas.fit()
      close()
    } else if (a === 'point' || a === 'stopTarget') {
      awaitTarget = a === 'point'
      close()
    } else if (a === 'layer') {
      atlas.layer(+k)
      close()
    } else if (a === 'more') {
      limit += 40
      draw()
    } else if (a === 'ask') {
      const p = s.provinces[id],
        who = k === 'king' ? s.realms[p.owner].king.name : p.duke.name
      if (confirm('Убить персонажа «' + who + '»? Власть перейдёт преемнику.'))
        issue(k)
    } else if (a === 'deal') issue('treaty', k, { target: +by('target').value })
    else if (a === 'peace') issue('treaty', 'peace', { target: +k })
    else if (a === 'change') issue('trait', by('trait').value)
    else if (a === 'found') {
      const name = by('faithName').value.trim()
      if (name && !/^[\p{L} ʼ’-]{2,30}$/u.test(name))
        return announce('Введите название из 2–30 букв')
      issue('faith', null, { name, doctrine: +by('doctrine').value })
    } else if (a === 'convert') issue('convert', +by('existing').value)
    else if (a === 'save') {
      if (!io.exists(+k) || confirm('Заменить сохранение?')) {
        announce(
          io.save(+k)
            ? 'Игра сохранена'
            : 'Нет доступа к памяти. Используйте экспорт.',
        )
        draw()
      }
    } else if (a === 'load') {
      try {
        io.load(+k)
        atlas.home()
        close()
        announce('Мир загружен')
      } catch {
        announce('Не удалось загрузить мир')
      }
    } else if (a === 'new') {
      if (confirm('Создать новый мир? Текущий автосейв будет заменён.')) {
        io.fresh(by('seed').value)
        atlas.home()
        close()
      }
    } else if (a === 'export') io.download()
    else if (a === 'import') by('upload').click()
    else issue(a, ['law', 'tax', 'decree'].includes(a) ? +k : k)
  })
  return {
    select,
    announce,
    bar,
    refresh() {
      bar()
      if (
        view &&
        view !== 'search' &&
        view !== 'menu' &&
        view !== 'power' &&
        view !== 'news' &&
        !(view === 'region' && tab === 3) &&
        !drawer.querySelector('input:focus,select:focus')
      )
        draw()
    },
  }
}

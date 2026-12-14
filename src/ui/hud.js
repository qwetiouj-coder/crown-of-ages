import { strings } from '../core/i18n.js'
import { date, owned, forecast, check, population } from '../sim/game.js'
import { icon } from './icons.js'
export const $ = (id) => document.getElementById(id)
export const button = (act, body, cls = '', disabled = false) =>
  '<button data-act="' +
  act +
  '" class="' +
  cls +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  body +
  '</button>'
export const badge = (r) =>
  '<span class="badge" style="background:' +
  r.color +
  '">' +
  r.symbol +
  '</span>'
const fmt = (n) => n.toLocaleString('ru-RU', { maximumFractionDigits: 2 })
const line = (a, b) =>
  '<div class="line"><span>' + a + '</span><b>' + b + '</b></div>'
export function hud(g, map, data, menu) {
  const t = strings(data),
    s = g.state,
    r = s.realms[s.player],
    resources = Object.keys(data.resources)
  const panel = $('panel'),
    bar = $('hud')
  let mode = 0,
    view = '',
    id = -1,
    tab = 0,
    resource = 'food'
  const amounts = (obj, sign = '') =>
    Object.entries(obj)
      .map(
        ([k, v]) =>
          '<span class="amount">' + icon(k) + sign + fmt(v) + '</span>',
      )
      .join(' ')
  const ledger = () =>
    r.report.length ? r.report : owned(s).map((p) => forecast(p, r, data))
  function dateText() {
    const [day, m, y] = date(s.tick, data.balance.startYear)
    return day + ' ' + t.months[m] + ' ' + y
  }
  function top() {
    bar.innerHTML =
      '<header><div class="row"><strong id="date">' +
      dateText() +
      '</strong>' +
      [0, 1, 3, 10]
        .map((n) =>
          button(
            'speed:' + n,
            n
              ? '×' + n
              : icon('pause') + '<span class="sr">' + t.pause + '</span>',
            g.speed === n ? 'active' : '',
          ),
        )
        .join('') +
      '</div><div class="row stocks">' +
      resources
        .map((k) => button('stock:' + k, icon(k) + fmt(Math.floor(r.stock[k]))))
        .join('') +
      '</div></header>' +
      '<div class="camera">' +
      button('zoom:1', '+') +
      button('zoom:0', '−') +
      button('home', icon('home')) +
      '</div>' +
      '<footer>' +
      button('realm', icon('realm') + t.realm) +
      button('mode', icon('map') + t[t.modes[mode]]) +
      button('menu', icon('menu') + t.menu) +
      '</footer>'
  }
  function report(rows) {
    return resources
      .map((k) =>
        line(
          icon(k) + t[k],
          '<em>+' +
            fmt(rows.reduce((n, v) => n + (v.income[k] || 0), 0)) +
            '</em> / −' +
            fmt(rows.reduce((n, v) => n + (v.costs[k] || 0), 0)),
        ),
      )
      .join('')
  }
  function province(p) {
    const owner = s.realms[p.owner]
    let html =
      '<div class="row tabs">' +
      [t.overview, t.buildings]
        .map((v, i) => button('tab:' + i, v, tab === i ? 'active' : ''))
        .join('') +
      '</div>'
    if (!tab) {
      html +=
        line(
          badge(owner) + owner.name,
          t[p.terrain] + (p.coastal ? ' · ' + t.coast : ''),
        ) +
        line(t.peasants, fmt(p.population.peasants)) +
        line(t.burghers, fmt(p.population.burghers)) +
        line(t.unrest, p.unrest + '%')
      const row = owner.report.find((v) => v.id === p.id)
      return (
        html +
        '<h3>' +
        t.report +
        ' · ' +
        (row ? t.last : t.estimate) +
        '</h3>' +
        report([row || forecast(p, owner, data)])
      )
    }
    html += line(
      t.slots,
      p.slots -
        p.buildings.filter((k) => k !== 'hall').length -
        p.queue.filter((j) => j.key !== 'hall').length +
        ' / ' +
        p.slots,
    )
    html +=
      '<p>' + (p.buildings.map((k) => t[k]).join(' · ') || t.none) + '</p>'
    if (p.owner !== s.player) return html + t.foreign
    if (p.queue.length)
      html +=
        '<h3>' +
        t.queue +
        ' · ' +
        t.return +
        ' ' +
        data.balance.refund * 100 +
        '%</h3>' +
        p.queue
          .map((j, i) =>
            line(
              t[j.key] +
                ' · <span data-left="' +
                i +
                '">' +
                j.left +
                '</span> ' +
                t.days,
              button('cancel:' + i, t.cancel),
            ),
          )
          .join('')
    return (
      html +
      Object.entries(data.buildings)
        .map(([k, b]) => {
          const err = check(s, p, k, data)
          return (
            '<article>' +
            line(
              '<strong>' + t[k] + '</strong> · ' + b.days + ' ' + t.days,
              button('build:' + k, t[err || 'build'], 'primary', !!err),
            ) +
            amounts(b.cost) +
            '<small>' +
            t.per +
            ' ' +
            amounts(b.output, '+') +
            ' ' +
            amounts(b.upkeep, '−') +
            (b.extraSlots
              ? ' · +' + b.extraSlots + ' ' + t.slots.toLowerCase()
              : '') +
            (b.capacity ? ' · +' + b.capacity + ' ' + icon('food') : '') +
            '</small>' +
            (b.terrains.length
              ? '<small>' + b.terrains.map((v) => t[v]).join(', ') + '</small>'
              : '') +
            '</article>'
          )
        })
        .join('')
    )
  }
  function render(reset = false) {
    panel.hidden = !view
    if (!view) return
    let title, body
    const scroll = reset ? 0 : panel.querySelector('section')?.scrollTop || 0
    if (view === 'province') {
      const p = s.provinces[id]
      title =
        p.name + (s.realms[p.owner].capital === id ? ' · ' + t.capital : '')
      body = province(p)
    } else if (view === 'realm') {
      title = badge(r) + r.name
      body =
        line(t.ruler, r.ruler) +
        '<h3>' +
        t.tax +
        '</h3><div class="row tabs">' +
        Object.keys(data.balance.tax)
          .map((k) => button('tax:' + k, t[k], r.tax === k ? 'active' : ''))
          .join('') +
        '</div><small>' +
        t.taxInfo +
        ' · ×' +
        data.balance.tax[r.tax][0] +
        ' / ' +
        data.balance.tax[r.tax][1] +
        '</small><h3>' +
        t.report +
        ' · ' +
        (r.report.length ? t.last : t.estimate) +
        '</h3>' +
        report(ledger()) +
        '<h3>' +
        t.provinces +
        '</h3>' +
        owned(s)
          .map((p) =>
            button(
              'go:' + p.id,
              p.name + ' · ' + fmt(population(p)) + '  ›',
              'wide',
            ),
          )
          .join('')
    } else {
      title = icon(resource) + t[resource]
      body =
        line(t.stock, fmt(r.stock[resource])) +
        '<h3>' +
        t.report +
        ' · ' +
        (r.report.length ? t.last : t.estimate) +
        '</h3>' +
        ledger()
          .map((v) =>
            line(
              s.provinces[v.id].name,
              '+' +
                fmt(v.income[resource] || 0) +
                ' / −' +
                fmt(v.costs[resource] || 0),
            ),
          )
          .join('')
    }
    panel.innerHTML =
      '<div class="grip"><h2>' +
      title +
      '</h2>' +
      button('close', '×') +
      '</div><section>' +
      body +
      '</section>'
    panel.querySelector('section').scrollTop = scroll
    const grip = panel.querySelector('.grip')
    grip.onpointerdown = (e) => {
      if (e.target.closest('button')) return
      grip.setPointerCapture(e.pointerId)
      const start = e.clientY,
        h = panel.offsetHeight
      grip.onpointermove = (v) =>
        (panel.style.height = Math.max(60, h + start - v.clientY) + 'px')
      grip.onlostpointercapture = () => {
        grip.onpointermove = null
        if (panel.offsetHeight < 125) select(-1)
      }
    }
  }
  function select(n) {
    id = n
    view = id < 0 ? '' : 'province'
    tab = 0
    map.select(id)
    panel.style.height = ''
    render(true)
  }
  bar.onclick = panel.onclick = (e) => {
    const action = e.target.closest('button')?.dataset.act
    if (!action) return
    const [a, k] = action.split(':')
    if (a === 'speed') {
      g.setSpeed(+k)
      top()
    }
    if (a === 'zoom') map.zoom(+k ? 1.35 : 1 / 1.35)
    if (a === 'home') {
      select(-1)
      map.focus(r.capital)
    }
    if (a === 'mode') {
      mode = (mode + 1) % 3
      map.setMode(mode)
      top()
    }
    if (a === 'menu') menu()
    if (a === 'go') {
      select(+k)
      map.focus(+k, Math.max(0.7, innerWidth / 850), 0.3)
    }
    if (a === 'close') select(-1)
    if (a === 'realm' || a === 'stock') {
      select(-1)
      view = a
      resource = k
      render(true)
    }
    if (a === 'tab') {
      tab = +k
      render(true)
    }
    if (a === 'build') g.issueCommand({ type: a, id, key: k })
    if (a === 'cancel') g.issueCommand({ type: a, id, index: +k })
    if (a === 'tax') g.issueCommand({ type: a, rate: k })
  }
  g.on('dayPassed', () => {
    $('date').textContent = dateText()
    if (view === 'province' && tab)
      panel
        .querySelectorAll('[data-left]')
        .forEach(
          (el) =>
            (el.textContent =
              s.provinces[id].queue[+el.dataset.left]?.left ?? 0),
        )
  })
  g.on('provinceChanged', (n) => map.update(n))
  g.on('notification', () => {
    top()
    render()
  })
  for (const name of ['monthPassed', 'changed'])
    g.on(name, () => {
      top()
      render()
    })
  map.setMode(0)
  select(-1)
  top()
  return { select, top }
}

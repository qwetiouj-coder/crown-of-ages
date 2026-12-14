import { button, $, badge } from './hud.js'
import { newGame, owned, play, date } from '../sim/game.js'
import { save, saves, decode, encode } from '../core/save.js'
import { strings } from '../core/i18n.js'
const random = () => String(crypto.getRandomValues(new Uint32Array(1))[0])
export function menus(data, current, start, debug) {
  const t = strings(data),
    overlay = $('overlay')
  let rows = [],
    candidate
  const btn = (key, action = key, style = '') =>
    button(action, t[key], 'wide ' + style)
  function show(body) {
    overlay.hidden = false
    overlay.innerHTML =
      '<div class="card">' + body + '<p id="message" role="status"></p></div>'
  }
  function page(title, body) {
    show('<h2>' + t[title] + '</h2>' + body + btn('back'))
  }
  function close() {
    overlay.hidden = true
    overlay.replaceChildren()
  }
  async function refresh() {
    try {
      rows = (await saves()).sort((a, b) => b.time - a.time)
    } catch {
      rows = []
    }
  }
  async function open() {
    const game = current()
    game?.setSpeed(0)
    await refresh()
    show(
      (game
        ? '<h2>' + t.menu + '</h2>' + btn('resume', 'resume', 'primary')
        : '<div class="hero"><img src="./crest.svg" alt=""><h1>' +
          t.title +
          '</h1></div>') +
        (!game ? button('continue', t.continue, 'wide', !rows.length) : '') +
        btn('new', 'new', game ? '' : 'primary') +
        btn('files') +
        btn('settings'),
    )
    if (!game && document.documentElement.dataset.offline)
      $('message').textContent = t.offline
  }
  function files() {
    page(
      'files',
      [0, 1, 2, 3]
        .map((n) => {
          const row = rows.find((v) => v.slot === n)
          let label = t.empty
          if (row) {
            try {
              const s = decode(row.raw, data),
                [d, m, y] = date(s.tick, data.balance.startYear)
              label =
                s.realms[s.player].name +
                ' · ' +
                d +
                ' ' +
                t.months[m] +
                ' ' +
                y
            } catch {
              label = t.error
            }
          }
          return (
            '<article><b>' +
            (n ? t.slot + ' ' + n : t.auto) +
            '</b><small>' +
            label +
            '</small><div class="row">' +
            (n && current() ? btn('save', 'save:' + n) : '') +
            (row ? btn('load', 'load:' + n) : '') +
            '</div></article>'
          )
        })
        .join('') +
        '<div class="row">' +
        (current() ? btn('export') : '') +
        btn('import') +
        '</div><input hidden type="file" id="file" accept=".json,application/json">',
    )
    $('file').onchange = async (e) => {
      try {
        const file = e.target.files[0]
        if (!file || file.size > 16000000) throw Error()
        load(await file.text())
      } catch {
        $('message').textContent = t.error
      }
    }
  }
  function load(raw) {
    const s = decode(raw, data)
    if (current() && !confirm(t.replace)) return
    start(s)
    close()
  }
  overlay.onclick = async (e) => {
    const action = e.target.closest('button')?.dataset.act
    if (!action) return
    const [a, k] = action.split(':')
    try {
      if (a === 'resume') close()
      if (a === 'back') await open()
      if (a === 'continue') load(rows[0].raw)
      if (a === 'files') files()
      if (a === 'load') load(rows.find((v) => v.slot === +k).raw)
      if (a === 'save') {
        if (rows.some((v) => v.slot === +k) && !confirm(t.overwrite)) return
        await save(+k, current().state)
        await refresh()
        files()
        $('message').textContent = t.saved
      }
      if (a === 'import') $('file').click()
      if (a === 'export') {
        const link = document.createElement('a')
        link.href = URL.createObjectURL(
          new Blob([encode(current().state)], { type: 'application/json' }),
        )
        link.download = 'crown-' + current().state.tick + '.json'
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 3000)
      }
      if (a === 'settings')
        page(
          'settings',
          '<p>' +
            t.language +
            '</p>' +
            btn('debug', 'debug', debug.enabled ? 'primary' : '') +
            '<p>' +
            t.help +
            '</p>',
        )
      if (a === 'debug') {
        debug.enabled = !debug.enabled
        e.target.classList.toggle('primary', debug.enabled)
        localStorage.setItem('debug', Number(debug.enabled))
      }
      if (a === 'new')
        page(
          'new',
          '<label>' +
            t.seed +
            '<input id="seed" maxlength="80" value="' +
            random() +
            '"></label>' +
            btn('random') +
            btn('start', 'offers', 'primary'),
        )
      if (a === 'random') $('seed').value = random()
      if (a === 'offers') {
        candidate = newGame($('seed').value.trim() || random(), data)
        page(
          'choose',
          candidate.offers
            .map((id) => {
              const r = candidate.realms[id]
              return button(
                'choose:' + id,
                badge(r) +
                  '<span><b>' +
                  r.name +
                  '</b><small>' +
                  t.provinces +
                  ' · ' +
                  owned(candidate, id).length +
                  ' · ' +
                  r.ruler +
                  '</small></span>',
                'wide offer',
              )
            })
            .join(''),
        )
      }
      if (a === 'choose') {
        if (current() && !confirm(t.replace)) return
        play(candidate, data).issueCommand({ type: 'choose', id: +k })
        start(candidate)
        candidate = null
        close()
      }
    } catch {
      if ($('message'))
        $('message').textContent = a === 'save' ? t.failed : t.error
    }
  }
  return open
}

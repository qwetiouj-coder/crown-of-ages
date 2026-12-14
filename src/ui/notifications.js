import { button, $ } from './hud.js'
import { icon } from './icons.js'
import { strings } from '../core/i18n.js'

export function notifications(game, data, ui) {
  const t = strings(data),
    s = game.state,
    modal = $('chronicle'),
    toast = $('toast')
  const queue = []
  let timer
  function next() {
    toast.textContent = queue.shift() || ''
    if (toast.textContent) timer = setTimeout(next, 2800)
  }
  function show() {
    modal.hidden = !s.pending.length
    if (modal.hidden) return
    game.setSpeed(0)
    ui.top()
    const event = data.balance.chronicles[s.pending[0]]
    modal.innerHTML =
      '<div class="card"><h3>' +
      t.chronicle +
      '</h3><h2>' +
      t[event.key] +
      '</h2><p>' +
      t[event.key + 'Text'] +
      '</p>' +
      event.choices
        .map((choice, i) => {
          const [[k, v]] = Object.entries(choice)
          return button(String(i), icon(k) + t[k] + ' +' + v, 'wide')
        })
        .join('') +
      '</div>'
  }
  modal.onclick = (e) => {
    const action = e.target.closest('button')?.dataset.act
    if (
      action != null &&
      game.issueCommand({ type: 'resolve', choice: +action })
    )
      show()
  }
  game.on('notification', (n) => {
    if (n.chronicle) return show()
    queue.push(
      n.id == null
        ? t[n.key]
        : s.provinces[n.id].name + ' · ' + t.done + ' · ' + t[n.key],
    )
    if (!toast.textContent) next()
  })
  show()
  return () => {
    clearTimeout(timer)
    toast.textContent = ''
  }
}

import { notifications } from './ui/notifications.js'
import { createMap } from './render/map.js'
import { loadData } from './core/data.js'
import { newGame, play } from './sim/game.js'
import { hud, $ } from './ui/hud.js'
import { menus } from './ui/menu.js'
import { save } from './core/save.js'
import { strings } from './core/i18n.js'
let clearNotifications
const data = await loadData()
let ui, game
const map = await createMap($('map'), data, (id) => ui?.select(id)).catch(
  (error) => {
    $('overlay').hidden = false
    $('overlay').textContent = strings(data).fog
    throw error
  },
)
const debug = {
  enabled:
    new URLSearchParams(location.search).get('debug') === '1' ||
    localStorage.getItem('debug') === '1',
}
const open = menus(data, () => game, start, debug)
function start(s) {
  clearNotifications?.()
  game = play(s, data)
  map.draw(s)
  ui = hud(game, map, data, () => {
    game.setSpeed(0)
    ui.top()
    open()
  })
  clearNotifications = notifications(game, data, ui)
  game.on('monthPassed', () =>
    save(0, s).catch(() => ($('toast').textContent = strings(data).failed)),
  )
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game) {
    game.setSpeed(0)
    ui.top()
  }
})
map.draw(newGame('800', data))
await open()
let last = performance.now(),
  sample = last,
  frames = 0
function frame(now) {
  game?.advance(Math.min(0.5, (now - last) / 1000))
  last = now
  map.frame()
  frames++
  if (now - sample > 500) {
    $('debug').textContent =
      debug.enabled && game
        ? Math.round((frames * 1000) / (now - sample)) +
          ' FPS · tick ' +
          game.state.tick +
          ' · seed ' +
          game.state.seed +
          ' · id ' +
          map.under
        : ''
    sample = now
    frames = 0
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('./sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      document.documentElement.dataset.offline = 'ready'
      if ($('message') && document.querySelector('.hero'))
        $('message').textContent = strings(data).offline
    })
    .catch(console.warn)
}

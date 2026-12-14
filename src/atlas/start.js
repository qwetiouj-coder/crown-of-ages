import { europe, runWorld, dateOf } from './simulation.js'
import { makeAtlas } from './cartography.js'
import { dashboard } from './interface.js'
async function boot() {
  const embedded = window.ATLAS_FILE
  const file = async (name) =>
    (await fetch('./src/atlas/' + name + '.json')).json()
  const d = embedded || {
    geo: await file('europe'),
    rules: await file('rules'),
  }
  const getPixi = async () => import('../../vendor/pixi.min.mjs')
  let map,
    ui,
    game,
    changed = false,
    monthDue = false,
    saveDue = false
  const safe = (t) =>
    typeof t === 'string' && t.length < 100 && !/[<>&"\x00-\x1f]/.test(t)
  const prefix = 'crown-europe-v2-'
  function read(n) {
    try {
      return localStorage.getItem(prefix + n)
    } catch {
      return null
    }
  }
  function checkSave(raw) {
    const s = JSON.parse(raw)
    if (
      s.saveVersion !== 2 ||
      !Number.isSafeInteger(s.tick) ||
      s.tick < 0 ||
      !safe(s.seed) ||
      s.provinces.length !== d.geo.regions.length ||
      s.realms.length > 84 ||
      !Array.isArray(s.log) ||
      !Array.isArray(s.news) ||
      !Array.isArray(s.wars) ||
      !Array.isArray(s.faiths)
    )
      throw Error()
    function scan(obj) {
      if (typeof obj === 'string' && /[<>&"\x00-\x1f]/.test(obj)) throw Error()
      if (obj && typeof obj === 'object')
        for (const [k, v] of Object.entries(obj)) {
          if (!safe(k) || ['__proto__', 'constructor', 'prototype'].includes(k))
            throw Error()
          scan(v)
        }
    }
    scan(s)
    if (
      !Array.isArray(s.history) ||
      !Array.isArray(s.provinces) ||
      !Array.isArray(s.realms) ||
      !s.relations ||
      !s.pacts ||
      !Number.isInteger(s.random)
    )
      throw Error()
    for (const w of s.wars)
      if (!s.realms[w.a]?.active || !s.realms[w.b]?.active || w.a === w.b)
        throw Error()
    for (const e of s.news)
      if (!s.provinces[e.id] || typeof e.text !== 'string') throw Error()
    for (const f of s.faiths)
      if (
        !safe(f.name) ||
        !/^#[0-9a-f]{6}$/i.test(f.color) ||
        !d.rules.dogmas[f.doctrine]
      )
        throw Error()
    for (const r of s.realms) {
      if (
        !Array.isArray(r.routes) ||
        !r.heir ||
        !Array.isArray(s.log) ||
        (r.council && !Object.hasOwn(d.rules.petitions, r.council.type))
      )
        throw Error()
      for (const k of [
        'gold',
        'food',
        'iron',
        'stone',
        'wood',
        'guilds',
        'legitimacy',
        'price',
        'total',
      ])
        if (!Number.isFinite(r[k])) throw Error()
    }
    for (const p of s.provinces)
      if (
        !p.flow ||
        !safe(p.name) ||
        !Number.isFinite(p.forest) ||
        !Number.isInteger(p.city) ||
        p.city < 0 ||
        p.city > 3
      )
        throw Error()
    for (const [i, p] of s.provinces.entries())
      if (
        p.id !== i ||
        !s.realms[p.owner]?.active ||
        !s.faiths[p.faith] ||
        !Number.isFinite(p.pop) ||
        !safe(p.duke.name) ||
        (p.build && !Object.hasOwn(d.rules.buildings, p.build.key))
      )
        throw Error()
    for (const [i, r] of s.realms.entries())
      if (
        i !== r.id ||
        !/^#[0-9a-f]{6}$/i.test(r.color) ||
        !Object.hasOwn(d.rules.traits, r.king.trait) ||
        !s.provinces[r.capital] ||
        !s.faiths[r.faith]
      )
        throw Error()
    return s
  }
  function init(s) {
    game = runWorld(s, d)
    game.on('changed', () => {
      saveDue = true
    })
    game.on('monthPassed', () => {
      monthDue = saveDue = true
    })
    game.on('provinceChanged', () => (changed = true))
    if (map) {
      map.select(-1)
      map.paint(true)
    }
  }
  const io = {
    get game() {
      return game
    },
    single: !!embedded,
    save(n) {
      try {
        localStorage.setItem(prefix + n, JSON.stringify(game.state))
        return true
      } catch {
        return false
      }
    },
    label(n) {
      try {
        const s = JSON.parse(read(n))
        return s ? dateOf(s.tick) : 'Пусто'
      } catch {
        return 'Ошибка'
      }
    },
    exists(n) {
      return !!read(n)
    },
    load(n) {
      init(checkSave(read(n)))
    },
    restore(raw) {
      init(checkSave(raw))
    },
    fresh(seed) {
      init(
        europe(
          seed && safe(seed)
            ? seed
            : String(crypto.getRandomValues(new Uint32Array(1))[0]),
          d,
        ),
      )
      io.save(0)
    },
    download() {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(game.state)], { type: 'application/json' }),
      )
      a.download = 'Europe-' + game.state.tick + '.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 3000)
    },
  }
  try {
    io.load(0)
  } catch {
    init(europe('Europe-1000', d))
  }
  const pixi = await getPixi().catch(() => null)
  map = await makeAtlas(
    document.getElementById('atlas'),
    d,
    () => game.state,
    (n) => ui.select(n),
    pixi,
  )
  ui = dashboard(d, map, io)
  map.paint()
  ui.bar()
  map.frame()
  document.getElementById('splash').hidden = true
  let last = performance.now(),
    lastDraw = 0,
    lastSave = 0,
    lastTick = -1
  function frame(now) {
    const dt = Math.max(0, Math.min(0.4, (now - last) / 1000))
    last = now
    game.advance(dt)
    if (monthDue && now - lastDraw > 260) {
      if (changed || map.mode === 4 || map.mode >= 6 || map.mode === 3)
        map.paint()
      else map.redraw()
      ui.refresh()
      changed = monthDue = false
      lastDraw = now
    }
    if (lastTick !== game.state.tick) {
      document.getElementById('date').textContent = dateOf(game.state.tick)
      lastTick = game.state.tick
    }
    if (saveDue && now - lastSave > 900) {
      io.save(0)
      saveDue = false
      lastSave = now
    }
    map.frame()
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  const pause = () => {
    game.setSpeed(0)
    io.save(0)
    ui.bar()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  addEventListener('pagehide', pause)
  if (!embedded && 'serviceWorker' in navigator)
    navigator.serviceWorker.register('./sw.js').catch(console.warn)
}
boot().catch((err) => {
  document.getElementById('status').textContent =
    'Ошибка запуска · ' + err.message
  console.error(err)
})

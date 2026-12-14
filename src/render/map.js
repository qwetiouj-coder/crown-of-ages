import {
  Application,
  Container,
  Graphics,
  Text,
} from '../../vendor/pixi.min.mjs'
import { Delaunay } from '../../vendor/d3-delaunay.mjs'
import { width, height } from '../sim/world.js'

function contains(poly, x, y) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[i],
      [c, d] = poly[j]
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a)
      inside = !inside
  }
  return inside
}
export async function createMap(host, data, onSelect) {
  const app = new Application()
  await app.init({
    resizeTo: host,
    background: '#497b82',
    antialias: true,
    resolution: Math.min(devicePixelRatio, 2),
    autoDensity: true,
    autoStart: false,
  })
  host.append(app.canvas)
  const world = new Container()
  app.stage.addChild(world)
  const sea = new Graphics(),
    fills = new Container(),
    borders = new Graphics(),
    selection = new Graphics(),
    labels = new Container()
  world.addChild(sea, fills, borders, selection, labels)
  for (let y = -400; y < 2200; y += 93)
    for (let x = -600 + (y % 7) * 54; x < 3100; x += 193) {
      sea
        .moveTo(x, y)
        .quadraticCurveTo(x + 10, y + 9, x + 20, y)
        .quadraticCurveTo(x + 30, y + 9, x + 40, y)
    }
  sea.stroke({ color: 0xbadad0, width: 2, alpha: 0.22 })
  let state,
    index,
    mode = 0,
    z = 1,
    x = 0,
    y = 0,
    dirty = true,
    selected = -1,
    under = -1
  const cells = [],
    texts = [],
    pointers = new Map()
  const fit = () =>
    Math.min(app.screen.width / width, app.screen.height / height)
  const base = () =>
    Math.max(fit(), Math.min(app.screen.width / 975, app.screen.height / 725))
  const clamp = (n, a, b) => Math.max(a, Math.min(n, b))
  function position() {
    const w = app.screen.width,
      h = app.screen.height
    const padX = Math.min(w * 0.42, width * z * 0.5),
      padY = Math.min(h * 0.36, height * z * 0.5)
    x = clamp(x, padX - width * z, w - padX)
    y = clamp(y, padY - height * z, h - padY)
    dirty = true
  }
  function focus(id, scale = base(), ratio = 0.5) {
    const c = state.provinces[id]?.center || [1200, 800]
    z = scale
    x = app.screen.width / 2 - z * c[0]
    y = app.screen.height * ratio - z * c[1]
    position()
  }
  function zoom(f, a = app.screen.width / 2, b = app.screen.height / 2) {
    const next = clamp(z * f, fit() * 0.93, Math.max(1.7, base() * 4))
    x = a - ((a - x) * next) / z
    y = b - ((b - y) * next) / z
    z = next
    position()
  }
  function shade(p) {
    const color =
      mode === 0
        ? state.realms[p.owner].color
        : mode === 1
          ? data.terrains[p.terrain]
          : [0xf8e4ae, 0xeab66f, 0xcb794a, 0x9b4640, 0x603042][
              clamp(
                Math.floor(
                  (p.population.peasants + p.population.burghers - 700) / 170,
                ),
                0,
                4,
              )
            ]
    cells[p.id].tint = color
    dirty = true
  }
  function draw(s) {
    state = s
    vx = vy = 0
    index = Delaunay.from(s.provinces.map((p) => p.center))
    for (const obj of [...fills.removeChildren(), ...labels.removeChildren()])
      obj.destroy()
    cells.length = texts.length = 0
    borders.clear()
    select(-1)
    const edges = new Map()
    function label(name, center, realm) {
      const t = new Text({
        text: name,
        style: {
          fontFamily: 'Georgia, serif',
          fontSize: realm ? 38 : 20,
          fontWeight: realm ? 'bold' : 'normal',
          fill: 0xfff2ce,
          stroke: { color: 0x372d29, width: realm ? 6 : 3, join: 'round' },
        },
        resolution: 2,
      })
      t.anchor.set(0.5)
      labels.addChild(t)
      texts.push({ t, center, realm })
    }
    for (const p of s.provinces) {
      const g = new Graphics().poly(p.polygon.flat()).fill(0xffffff)
      fills.addChild(g)
      cells.push(g)
      shade(p)
      p.polygon.forEach((a, i) => {
        const b = p.polygon[(i + 1) % p.polygon.length]
        const key = [a.join(), b.join()].sort().join('/')
        if (edges.has(key)) edges.get(key).other = p.owner
        else edges.set(key, { a, b, owner: p.owner })
      })
      label(p.name, p.center, false)
    }
    for (const r of s.realms)
      label(r.name.toUpperCase(), s.provinces[r.capital].center, true)
    for (const { a, b, owner, other } of edges.values()) {
      const coast = other === undefined
      if (coast)
        borders
          .moveTo(...a)
          .lineTo(...b)
          .stroke({ color: 0xa5cec0, width: 13, alpha: 0.55 })
      borders
        .moveTo(...a)
        .lineTo(...b)
        .stroke({
          color: 0x40342e,
          width: coast ? 5 : owner === other ? 1.6 : 5,
          alpha: owner === other ? 0.55 : 0.95,
        })
      if (coast)
        borders
          .moveTo(...a)
          .lineTo(...b)
          .stroke({ color: 0xf7de9e, width: 2 })
    }
    focus(s.realms[s.player]?.capital)
  }
  function select(id) {
    selected = id
    selection.clear()
    if (id >= 0)
      selection
        .poly(state.provinces[id].polygon.flat())
        .fill({ color: 0xffffbb, alpha: 0.23 })
        .stroke({ width: 6, color: 0xffed9a })
    dirty = true
  }
  function hit(a, b) {
    if (!index) return -1
    const u = (a - x) / z,
      v = (b - y) / z,
      id = index.find(u, v)
    return contains(state.provinces[id].polygon, u, v) ? id : -1
  }
  let vx = 0,
    vy = 0,
    start,
    lastTap = 0,
    lastPoint
  const canvas = app.canvas
  function gesture() {
    const [a, b = a] = pointers.values()
    return [
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      Math.hypot(a[0] - b[0], a[1] - b[1]),
    ]
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, [e.clientX, e.clientY])
    start = pointers.size === 1 ? [e.clientX, e.clientY] : null
    under = hit(e.clientX, e.clientY)
    vx = vy = 0
  }
  canvas.onpointermove = (e) => {
    under = hit(e.clientX, e.clientY)
    if (!pointers.has(e.pointerId)) return
    const [a, b, d] = gesture()
    pointers.set(e.pointerId, [e.clientX, e.clientY])
    const [u, v, l] = gesture()
    if (start && Math.hypot(start[0] - u, start[1] - v) > 7) start = null
    if (d && l) zoom(l / d, a, b)
    x += u - a
    y += v - b
    vx = clamp(u - a, -36, 36)
    vy = clamp(v - b, -36, 36)
    position()
  }
  canvas.onpointercancel = (e) => {
    pointers.delete(e.pointerId)
    start = null
    vx = vy = 0
  }
  canvas.onpointerup = (e) => {
    pointers.delete(e.pointerId)
    if (!start) return
    vx = vy = 0
    const [a, b] = start,
      now = performance.now()
    if (
      lastPoint &&
      now - lastTap < 320 &&
      Math.hypot(lastPoint[0] - a, lastPoint[1] - b) < 34
    )
      zoom(1.65, a, b)
    else {
      select(hit(a, b))
      onSelect(selected)
    }
    lastTap = now
    lastPoint = start
    start = null
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    zoom(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY)
  }
  let oldWidth = app.screen.width,
    oldHeight = app.screen.height
  app.renderer.on('resize', () => {
    const w = app.screen.width,
      h = app.screen.height
    x += (w - oldWidth) / 2
    y += (h - oldHeight) / 2
    oldWidth = w
    oldHeight = h
    position()
  })
  function frame() {
    if (!pointers.size && Math.abs(vx) + Math.abs(vy) > 0.3) {
      x += vx
      y += vy
      vx *= 0.89
      vy *= 0.89
      position()
    }
    if (!dirty) return
    dirty = false
    world.position.set(x, y)
    world.scale.set(z)
    const occupied = []
    for (const {
      t,
      center: [u, v],
      realm,
    } of texts) {
      const a = x + z * u,
        b = y + z * v
      t.visible =
        realm === z < 0.68 &&
        a > -80 &&
        a < app.screen.width + 80 &&
        b > -20 &&
        b < app.screen.height + 20
      if (!t.visible) continue
      t.position.set(u, v)
      t.scale.set(realm ? clamp(0.42 / z, 0.75, 2.4) : 1)
      const w = (t.width * z) / 2
      if (
        occupied.some(
          ([cx, cy, r]) =>
            Math.abs(a - cx) < w + r + 6 && Math.abs(b - cy) < 24,
        )
      )
        t.visible = false
      else occupied.push([a, b, w])
    }
    app.render()
  }
  return {
    draw,
    frame,
    select,
    focus,
    zoom,
    get under() {
      return under
    },
    setMode(n) {
      mode = n
      state.provinces.forEach(shade)
    },
    update(id) {
      if (mode === 2) shade(state.provinces[id])
    },
  }
}

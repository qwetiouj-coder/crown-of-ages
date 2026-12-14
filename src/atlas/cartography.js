import { mulberry32, hash } from '../core/engine.js'
import { live, water } from './simulation.js'

export const layers = [
  'Державы',
  'Рельеф',
  'Почвы',
  'Вода',
  'Леса',
  'Камень',
  'Население',
  'Недовольство',
  'Религии',
  'Культуры',
  'Языки',
]
const W = 2800,
  H = 2260
function surface(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}
function trace(points) {
  const p = new Path2D()
  for (const [x, y] of points) p.lineTo(x, y)
  return p
}
function line(c, path, color, width = 1) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke(path)
}
function shape(c, pts, color) {
  const p = trace(pts)
  p.closePath()
  c.fillStyle = color
  c.fill(p)
}
function tree(c, x, y, u) {
  c.fillStyle = '#192e2354'
  c.beginPath()
  c.ellipse(x + u * 0.36, y, u * 0.83, u * 0.26, 0, 0, 7)
  c.fill()
  shape(
    c,
    [
      [x - u * 0.48, y],
      [x, y - u * 1.6],
      [x + u * 0.47, y],
    ],
    '#254735',
  )
  shape(
    c,
    [
      [x - u * 0.48, y],
      [x, y - u * 1.6],
      [x - 0.05 * u, y - u * 0.12],
    ],
    '#73935a',
  )
  shape(
    c,
    [
      [x - u * 0.3, y - u * 0.7],
      [x, y - u * 1.85],
      [x + u * 0.27, y - u * 0.65],
    ],
    '#396243',
  )
  shape(
    c,
    [
      [x - u * 0.3, y - u * 0.7],
      [x, y - u * 1.85],
      [x - 0.03 * u, y - u * 0.82],
    ],
    '#91a35b',
  )
}
function town(level) {
  const c = surface(180, 160)
  c.scale(2, 2)
  c.translate(45, 64)
  c.fillStyle = '#1e1a1b66'
  c.beginPath()
  c.ellipse(4, 3, 20 + level * 5, 7 + level * 2, 0.09, 0, Math.PI * 2)
  c.fill()
  function tower(x, y, w, h, roof) {
    c.save()
    c.translate(x, y)
    c.strokeStyle = '#49372b'
    c.lineWidth = 1.2
    c.fillStyle = '#f8dca0'
    c.fillRect(-w, -h, w * 2, h)
    c.strokeRect(-w, -h, w * 2, h)
    c.fillStyle = '#9f7045'
    c.fillRect(w * 0.1, -h, w * 0.9, h)
    c.fillStyle = '#49372b'
    c.fillRect(-w * 0.54, -h * 0.8, 1.8, 4)
    c.fillRect(-2, -h * 0.36, 4, h * 0.36)
    const p = trace([
      [-w - 2, -h],
      [0, -h - w * 1.5],
      [w + 2, -h],
      [-w - 2, -h],
    ])
    c.fillStyle = roof
    c.fill(p)
    line(c, p, '#49372b', 1.3)
    shape(
      c,
      [
        [0, -h - w * 1.5],
        [w + 1, -h],
        [0, -h],
      ],
      '#441e205e',
    )
    c.restore()
  }
  if (level > 1) {
    tower(-15, -4, 6, 18, '#935345')
    tower(15, -4, 6, 21, '#935345')
    c.fillStyle = '#49372b'
    c.fillRect(-1, -55, 1.5, 23)
    shape(
      c,
      [
        [0, -55],
        [15, -52],
        [0, -47],
      ],
      '#fbc55f',
    )
  }
  tower(
    0,
    -2,
    level > 1 ? 9 : 7,
    level > 1 ? 32 : 17,
    level > 1 ? '#3f596b' : '#b45336',
  )
  if (level > 0) {
    tower(-10, 3, 6, 10, '#b85c3a')
    tower(9, 4, 7, 9, '#b85c3a')
  }
  if (level >= 2) {
    tower(-20, 5, 5, 14, '#5c6872')
    tower(19, 5, 5, 14, '#5c6872')
  }
  if (level === 3) {
    tower(-28, 0, 4, 9, '#b85c3a')
    tower(28, 0, 4, 9, '#b85c3a')
    tower(0, 8, 7, 12, '#8e4432')
  }
  return c.canvas
}
function hue(s, h, p, m, d) {
  const r = s.realms[p.owner]
  let v = [
    0,
    0,
    h.soil,
    water(p, h),
    p.forest,
    h.stone,
    p.pop / 1400,
    p.unrest,
  ][m]
  if (m === 0) return r.color
  if (m === 1)
    return h.alt > 54
      ? '#99948c'
      : p.forest > 47
        ? '#5c8655'
        : h.soil < 45
          ? '#b39d6c'
          : '#a9b775'
  if (m === 8) return s.faiths[p.faith].color
  if (m > 8)
    return 'hsl(' + (hash(m === 9 ? p.culture : p.lang) % 360) + ' 43% 56%)'
  const ramps = [
    null,
    null,
    ['ac8057', 'e1c174', '8eac5e', '387d49'],
    ['be9d73', '95c2b9', '5ca1c6', '3264a1'],
    ['caba84', 'a4ac6c', '60894d', '285b47'],
    ['d6b581', 'b99a7c', '897e78', '585767'],
    ['f3d9a1', 'd7ac62', 'c87445', '9d3e39'],
    ['629878', 'd7c070', 'cb784c', 'a22f3d'],
  ]
  return '#' + ramps[m][Math.min(3, Math.floor(v / 25))]
}
async function relief(geo, paths) {
  const c = surface(W, H),
    ink = surface(W, H)
  const stream = new Blob([
    Uint8Array.from(atob(geo.height), (a) => a.charCodeAt(0)),
  ])
    .stream()
    .pipeThrough(new DecompressionStream('deflate'))
  const heights = new Uint8Array(await new Response(stream).arrayBuffer())
  const rand = mulberry32('terrain')
  const pic = c.createImageData(W, H),
    pixels = pic.data
  const noise = Float32Array.from({ length: 512 * 512 }, () => rand() - 0.5)
  function sample(x, y) {
    const u = x | 0,
      v = y | 0,
      a = x - u,
      b = y - v,
      i = (u & 511) + ((v & 511) << 9),
      j = ((u + 1) & 511) + ((v & 511) << 9)
    return (
      (noise[i] * (1 - a) + noise[j] * a) * (1 - b) +
      (noise[(i + 512) & 262143] * (1 - a) + noise[(j + 512) & 262143] * a) * b
    )
  }
  const prev = new Float32Array(W)
  for (let y = 0; y < H; y++) {
    let last = 0
    for (let x = 0; x < W; x++) {
      const k = (y >> 2) * 700 + (x >> 2),
        a = (x % 4) / 4,
        b = (y % 4) / 4
      const z =
        ((1 - a) * heights[k] + a * heights[k + 1]) * (1 - b) +
        ((1 - a) * heights[k + 700] + a * heights[k + 701]) * b
      const h =
        z *
        (1 +
          0.49 * sample(x / 12, y / 12) +
          0.28 * sample(x / 5, y / 5) +
          0.095 * sample(x / 2, y / 2))
      const shade = (h - (last + prev[x]) / 2) * 14
      last = h
      prev[x] = h
      let i = (y * W + x) * 4
      const stone = Math.min(1, Math.max(0, (h - 10) * 0.092))
      pixels[i] =
        pixels[i + 1] =
        pixels[i + 2] =
          Math.max(
            0,
            Math.min(
              255,
              131 +
                shade +
                rand() * 12 +
                20 * sample(x / 28, y / 28) +
                stone * 31,
            ),
          )
      pixels[i + 3] = 255
    }
  }
  c.putImageData(pic, 0, 0)
  for (const h of geo.regions) {
    const path = paths[h.id ?? geo.regions.indexOf(h)],
      xs = h.polys.flat().map((a) => a[0]),
      ys = h.polys.flat().map((a) => a[1])
    const a = Math.min(...xs),
      b = Math.min(...ys),
      w = Math.max(...xs) - a,
      v = Math.max(...ys) - b
    ink.save()
    ink.clip(path)
    for (let n = 0; n < Math.min(160, (w * v) / 900); n++) {
      const x = a + rand() * w,
        y = b + rand() * v,
        alt = heights[(y >> 2) * 700 + (x >> 2)]
      if (alt > 15 && rand() < 0.46) {
        const u = 5 + alt * 0.42
        shape(
          ink,
          [
            [x - u, y],
            [x, y - u * 1.26],
            [x + u * 0.93, y + 1],
          ],
          '#453d3699',
        )
        shape(
          ink,
          [
            [x - u, y],
            [x, y - u * 1.26],
            [x - u * 0.14, y - 2],
          ],
          '#f0ddbaac',
        )
        shape(
          ink,
          [
            [x - u * 0.5, y - u * 0.65],
            [x, y - u * 1.26],
            [x + u * 0.46, y - u * 0.62],
            [x + 1, y - u * 0.78],
            [x - 2, y - u * 0.55],
          ],
          '#fff9e6d9',
        )
      } else if (rand() < h.forest / 140) {
        for (let j = 0; j < 4; j++)
          tree(ink, x + rand() * 13, y + rand() * 8, 2 + rand() * 3)
      }
    }
    ink.restore()
  }
  return { shading: c.canvas, decor: ink.canvas }
}
export async function makeAtlas(host, d, getState, onPick, PIXI) {
  const geo = d.geo,
    rc = surface(W, H),
    mask = surface(W, H),
    rand = mulberry32('sea')
  const paths = geo.regions.map((h) => {
    const p = new Path2D()
    for (const points of h.polys) {
      p.addPath(trace(points))
    }
    return p
  })
  const rivers = geo.rivers.map(trace),
    towns = [0, 1, 2, 3].map(town)
  const { shading, decor } = await relief(geo, paths)
  const sea = surface(W, H)
  sea.fillStyle = '#295967'
  sea.fillRect(0, 0, W, H)
  for (let i = 0; i < 20000; i++) {
    const x = rand() * W,
      y = rand() * H
    sea.fillStyle = rand() < 0.5 ? '#b3eddb09' : '#14333d10'
    sea.fillRect(x, y, rand() * 35, rand() * 1.7)
  }
  for (let i = 0; i < 1700; i++) {
    const x = rand() * W,
      y = rand() * H
    const p = new Path2D()
    p.moveTo(x, y)
    p.quadraticCurveTo(x + 4, y - 4, x + 8, y)
    p.quadraticCurveTo(x + 12, y - 4, x + 16, y)
    line(sea, p, '#a4d5cc35', 1.2)
  }
  mask.fillStyle = '#9ad0bd'
  for (const p of paths) {
    mask.fill(p)
    line(mask, p, '#9ad0bd', 1.4)
  }
  for (const [blur, alpha] of [
    [30, 0.45],
    [12, 0.5],
    [5, 0.7],
  ]) {
    sea.filter = 'blur(' + blur + 'px)'
    sea.globalAlpha = alpha
    sea.drawImage(mask.canvas, 0, 0)
  }
  sea.filter = 'none'
  sea.globalAlpha = 1
  for (const [y, color] of [
    [8, '#143543'],
    [6, '#665643'],
    [4, '#a28058'],
    [2, '#efcd8d'],
  ]) {
    sea.save()
    sea.translate(0, y)
    for (const p of paths) {
      sea.fillStyle = color
      sea.fill(p)
      line(sea, p, color, 2)
    }
    sea.restore()
  }
  const edgeMap = new Map()
  geo.regions.forEach((g, i) => {
    for (const poly of g.polys)
      for (let k = 1; k < poly.length; k++) {
        const a = poly[k - 1],
          b = poly[k],
          id = [a.join(), b.join()].sort().join(':')
        if (edgeMap.has(id)) edgeMap.get(id).j = i
        else edgeMap.set(id, { a, b, i, j: -1 })
      }
  })
  const land = surface(W, H)
  let app, texture, body, canvas, back
  try {
    if (!PIXI) throw Error()
    app = new PIXI.Application()
    await app.init({
      width: innerWidth,
      height: innerHeight,
      background: '#295967',
      antialias: false,
      resolution: Math.min(devicePixelRatio, 1.75),
      autoDensity: true,
      autoStart: false,
    })
    texture = PIXI.Texture.from(rc.canvas)
    body = new PIXI.Sprite(texture)
    app.stage.addChild(body)
    canvas = app.canvas
  } catch {
    app = null
    back = surface(10, 10)
    canvas = back.canvas
  }
  const over = surface(10, 10),
    screen = over.canvas
  host.append(canvas, screen)
  let x = 0,
    y = 0,
    z = 1,
    w = 0,
    h = 0,
    mode = 0,
    selected = -1,
    dirty = true,
    oldKey = '',
    vx = 0,
    vy = 0
  function paint(force = false) {
    const s = getState(),
      colors = s.provinces.map((p, i) => hue(s, geo.regions[i], p, mode, d))
    const key =
      mode + '|' + colors.join() + s.provinces.map((p) => p.owner).join()
    if (!force && oldKey === key) {
      dirty = true
      return
    }
    oldKey = key
    rc.drawImage(sea.canvas, 0, 0)
    land.clearRect(0, 0, W, H)

    for (const p of s.provinces) {
      const path = paths[p.id],
        col = colors[p.id]
      land.fillStyle = col
      land.fill(path)
      line(land, path, col, 1)
    }
    land.globalCompositeOperation = 'overlay'
    land.drawImage(shading, 0, 0)
    land.globalCompositeOperation = 'destination-in'
    land.drawImage(mask.canvas, 0, 0)
    land.globalCompositeOperation = 'source-over'
    land.globalAlpha = mode === 1 ? 0.92 : mode ? 0.25 : 0.63
    land.drawImage(decor, 0, 0)
    land.globalAlpha = 1
    land.lineJoin = 'round'
    for (const p of rivers) {
      line(land, p, '#2b5b7399', 2.6)
      line(land, p, '#9fdacc', 1.3)
    }
    for (const path of paths) line(land, path, '#382b2280', 1)
    rc.drawImage(land.canvas, 0, 0)
    const borders = new Path2D(),
      shores = new Path2D()
    for (const { a, b, i, j } of edgeMap.values()) {
      if (j >= 0 && s.provinces[i].owner === s.provinces[j].owner) continue
      const dest = j < 0 ? shores : borders
      dest.moveTo(...a)
      dest.lineTo(...b)
    }
    rc.lineCap = 'round'
    line(rc, borders, '#37261e', 3.3)
    line(rc, borders, '#f1cb88', 1.05)
    line(rc, shores, '#352f29', 2)
    line(rc, shores, '#f5d69c', 0.84)
    texture?.source.update()
    dirty = true
  }
  function bounds() {
    const restrict = (v, len, size) =>
      size < len * 0.7
        ? (len - size) / 2
        : Math.min(len * 0.35, Math.max(len * 0.65 - size, v))
    x = restrict(x, w, W * z)
    y = restrict(y, h, H * z)
    dirty = true
  }
  function focus(id, scale, fx = 0.5, fy = 0.46) {
    const [a, b] = geo.regions[id]?.xy || [1320, 1190]
    z = scale ?? Math.max(0.92, z)
    x = w * fx - z * a
    y = h * fy - z * b
    vx = vy = 0
    bounds()
  }
  function home() {
    z = Math.max(0.48, Math.min(1.1, Math.min(w / 1390, h / 900)))
    x = w / 2 - z * (w < 600 ? 1030 : 1140)
    y = h / 2 - z * 1380
    bounds()
  }
  function resize() {
    const ratio = Math.min(devicePixelRatio, 2)
    x += (innerWidth - w) / 2
    y += (innerHeight - h) / 2
    w = innerWidth
    h = innerHeight
    app?.renderer.resize(w, h)
    for (const c of [over, back].filter(Boolean)) {
      c.canvas.width = Math.round(w * ratio)
      c.canvas.height = Math.round(h * ratio)
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    bounds()
  }
  resize()
  home()
  addEventListener('resize', resize)
  function zoom(f, a = w / 2, b = h / 2) {
    const nz = Math.min(3.2, Math.max(Math.min(w / 2650, h / 2330), z * f))
    x = a - ((a - x) * nz) / z
    y = b - ((b - y) * nz) / z
    z = nz
    bounds()
  }
  function hit(a, b) {
    const u = (a - x) / z,
      v = (b - y) / z
    const closest = geo.regions.findIndex(
      (g, i) =>
        Math.hypot(g.xy[0] - u, g.xy[1] - v) * z <
        (getState().realms[getState().provinces[i].owner].capital === i
          ? 12
          : 5),
    )
    if (closest >= 0) return closest
    return paths.findIndex((p) => rc.isPointInPath(p, u, v))
  }
  const fingers = new Map()
  let start,
    lastTap = 0,
    lastPoint
  const gesture = () => {
    const [a, b = a] = fingers.values()
    return [
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      Math.hypot(a[0] - b[0], a[1] - b[1]),
    ]
  }
  screen.onpointerdown = (e) => {
    screen.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, [e.clientX, e.clientY])
    start = fingers.size === 1 ? [e.clientX, e.clientY] : null
    vx = vy = 0
  }
  screen.onpointermove = (e) => {
    if (!fingers.has(e.pointerId)) return
    const [a, b, l] = gesture()
    fingers.set(e.pointerId, [e.clientX, e.clientY])
    const [u, v, n] = gesture()
    if (start && Math.hypot(u - start[0], v - start[1]) > 6) start = null
    if (l && n) zoom(n / l, a, b)
    x += u - a
    y += v - b
    vx = Math.max(-28, Math.min(28, u - a))
    vy = Math.max(-28, Math.min(28, v - b))
    bounds()
  }
  screen.onpointercancel = (e) => {
    fingers.delete(e.pointerId)
    start = null
    vx = vy = 0
  }
  screen.onpointerup = (e) => {
    fingers.delete(e.pointerId)
    if (!start) return
    vx = vy = 0
    const [a, b] = start,
      now = performance.now()
    if (
      lastPoint &&
      now - lastTap < 310 &&
      Math.hypot(lastPoint[0] - a, lastPoint[1] - b) < 30
    )
      zoom(1.7, a, b)
    else onPick(hit(a, b))
    lastPoint = start
    lastTap = now
    start = null
  }
  screen.onwheel = (e) => {
    e.preventDefault()
    zoom(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY)
  }
  function frame() {
    if (!fingers.size && Math.abs(vx) + Math.abs(vy) > 0.3) {
      x += vx
      y += vy
      vx *= 0.89
      vy *= 0.89
      bounds()
    }
    if (!dirty) return
    dirty = false
    if (app) {
      body.position.set(x, y)
      body.scale.set(z)
      app.render()
    } else {
      back.fillStyle = '#295967'
      back.fillRect(0, 0, w, h)
      back.drawImage(rc.canvas, x, y, W * z, H * z)
    }
    const c = over,
      s = getState()
    c.clearRect(0, 0, w, h)
    if (selected >= 0) {
      c.save()
      c.translate(x, y)
      c.scale(z, z)
      c.fillStyle = '#ffdc6554'
      c.fill(paths[selected])
      line(c, paths[selected], '#302115', 5 / z)
      line(c, paths[selected], '#ffda79', 3 / z)
      c.restore()
    }
    const used = []
    c.textAlign = 'center'
    c.lineJoin = 'round'
    for (const [label, u, v] of [
      ['А Т Л А Н Т И К А', 395, 1310],
      ['Северное море', 1075, 1070],
      ['Чёрное море', 2175, 1660],
      ['Средиземное море', 1000, 1960],
      ['Балтика', 1590, 1000],
    ]) {
      c.font =
        'italic ' + Math.min(19, Math.max(10, 16 * z)) + 'px Georgia,serif'
      c.fillStyle = '#c2dfdabb'
      if (z > 0.32) c.fillText(label, x + u * z, y + v * z)
    }
    for (const r of live(s)) {
      const enemies = s.wars.filter((w) => w.a === r.id)
      for (const war of enemies) {
        const route = [
          geo.regions[r.capital],
          geo.regions[s.realms[war.b].capital],
        ].map((o) => [x + o.xy[0] * z, y + o.xy[1] * z])
        c.setLineDash([6, 5])
        line(c, trace(route), '#ffdf95', 2)
        c.setLineDash([])
      }
    }
    const items = s.provinces
      .map((p) => {
        const r = s.realms[p.owner],
          capital = r.capital === p.id,
          [u, v] = geo.regions[p.id].xy
        return { p, r, capital, a: x + u * z, b: y + v * z }
      })
      .filter((o) => o.a > -100 && o.a < w + 100 && o.b > -60 && o.b < h + 60)
      .sort((a, b) => a.b - b.b)
    for (const { p, r, capital, a, b } of items) {
      if (z < 0.26 && !capital) continue
      if (capital || z > 0.95 || (p.city && z > 0.68)) {
        const size = Math.min(
          66,
          Math.max(capital ? 25 : 15, (capital ? 48 : 30) * z),
        )
        if (z <= 0.26) {
          c.beginPath()
          c.arc(a, b, 2.1, 0, Math.PI * 2)
          c.fillStyle = '#ffde9e'
          c.fill()
          c.strokeStyle = '#432a1e'
          c.lineWidth = 1
          c.stroke()
        } else if (z > 0.32 || capital)
          c.drawImage(
            towns[capital ? Math.max(2, p.city) : p.city],
            a - size * 0.5,
            b - size * 0.72,
            size,
            size * 0.89,
          )
      } else if (z > 0.36) {
        c.beginPath()
        c.arc(a, b, 1.85, 0, 7)
        c.fillStyle = '#f4ddaa'
        c.fill()
        c.strokeStyle = '#503e30'
        c.lineWidth = 1
        c.stroke()
      }
      if (p.crisis || p.build) {
        c.beginPath()
        c.arc(a + 10, b - 11, 7, 0, 7)
        c.fillStyle = p.crisis
          ? p.crisis === 'bounty'
            ? '#417248'
            : '#ac3427'
          : '#23444c'
        c.fill()
        c.font = 'bold 11px sans-serif'
        c.fillStyle = '#fff0c1'
        c.fillText(p.crisis ? '!' : '+', a + 10, b - 7)
      }
    }
    for (const { p, r, capital, a, b } of items.sort(
      (a, b) => Number(b.capital) - Number(a.capital) || b.p.pop - a.p.pop,
    )) {
      if ((!capital && z < 0.93) || z < 0.26) continue
      const regional = z > 1.3
      const label = regional || !capital ? p.name : r.name.toUpperCase()
      const size = capital ? Math.min(18, Math.max(11, 12 + z * 2)) : 12
      c.font = (capital ? 'bold ' : '') + size + 'px Georgia,serif'
      const l = c.measureText(label).width / 2 + 3
      if (
        used.some(
          ([u, v, radius]) =>
            Math.abs(a - u) < l + radius && Math.abs(b - v) < 26,
        )
      )
        continue
      used.push([a, b, l])
      c.strokeStyle = '#211c19dd'
      c.lineWidth = capital ? 3.5 : 2.7
      c.strokeText(label, a, b + size + 4)
      c.fillStyle = capital ? '#ffedbd' : '#fff9e6'
      c.fillText(label, a, b + size + 4)
    }
  }
  return {
    paint,
    scale() {
      return z
    },
    redraw() {
      dirty = true
    },
    frame,
    zoom,
    focus,
    home,
    get mode() {
      return mode
    },
    layer(n) {
      mode = n
      paint()
    },
    select(n) {
      selected = n
      dirty = true
    },
    fit() {
      focus(-1, Math.min(w / 2590, h / 2470), 0.5, 0.51)
    },
  }
}

import { Delaunay } from '../../vendor/d3-delaunay.mjs'
import { mulberry32 } from '../core/engine.js'

export const width = 2400,
  height = 1600
export function area(poly) {
  return Math.abs(
    poly.reduce((sum, [x, y], i) => {
      const [u, v] = poly[(i + 1) % poly.length]
      return sum + x * v - y * u
    }, 0) / 2,
  )
}
function centroid(poly) {
  let a = 0,
    x = 0,
    y = 0
  for (let i = 1; i < poly.length; i++) {
    const [p, q] = poly[i - 1],
      [u, v] = poly[i],
      w = p * v - q * u
    a += w
    x += w * (p + u)
    y += w * (q + v)
  }
  return [x / (3 * a), y / (3 * a)]
}
function noise(rand) {
  const grid = Array.from({ length: 4096 }, rand)
  const mix = (a, b, t) => a + (b - a) * t * t * (3 - 2 * t)
  function sample(x, y) {
    const u = Math.floor(x),
      v = Math.floor(y),
      i = v * 64 + u
    return mix(
      mix(grid[i], grid[i + 1], x - u),
      mix(grid[i + 64], grid[i + 65], x - u),
      y - v,
    )
  }
  return ([x, y]) =>
    0.56 * sample(x / 420, y / 420) +
    0.29 * sample(x / 210, y / 210) +
    0.15 * sample(x / 105, y / 105)
}
export function generate(seed, { names, balance: b }) {
  const rand = mulberry32(seed),
    pick = (a) => a[Math.floor(rand() * a.length)]
  const used = new Set()
  function name(end) {
    let n
    do n = pick(names.start) + pick(end)
    while (used.has(n))
    used.add(n)
    return n
  }
  let points = Array.from({ length: 17 * 12 }, (_, i) => [
    (((i % 17) + 0.1 + 0.8 * rand()) * width) / 17,
    ((Math.floor(i / 17) + 0.1 + 0.8 * rand()) * height) / 12,
  ])
  let delaunay, vor
  for (let pass = 0; pass <= 2; pass++) {
    delaunay = Delaunay.from(points)
    vor = delaunay.voronoi([0, 0, width, height])
    if (pass < 2) points = points.map((_, i) => centroid(vor.cellPolygon(i)))
  }
  const near = points.map((_, i) => Array.from(vor.neighbors(i)))
  const land = noise(rand),
    alt = noise(rand),
    wet = noise(rand)
  const score = points.map(
    ([x, y]) =>
      land([x, y]) * 1.15 - ((x - 1200) / 1240) ** 2 - ((y - 800) / 820) ** 2,
  )
  const mainland = new Set([delaunay.find(1200, 800)])
  const fringe = new Set()
  while (mainland.size < 82) {
    for (const i of mainland)
      for (const j of near[i]) if (!mainland.has(j)) fringe.add(j)
    const best = [...fringe].sort((a, b) => score[b] - score[a])[0]
    mainland.add(best)
    fringe.delete(best)
  }
  const landIds = new Set(mainland)
  const islands = 2 + Math.floor(rand() * 3)
  for (let k = 0; k < islands; k++) {
    const pool = points
      .map((_, i) => i)
      .filter((i) => !landIds.has(i) && near[i].every((j) => !landIds.has(j)))
    if (!pool.length) break
    const root = pick(pool)
    landIds.add(root)
    const other = near[root].filter((j) => pool.includes(j))
    if (other.length) landIds.add(pick(other))
  }
  const ids = [...landIds]
  const provinces = ids.map((i, id) => {
    const center = points[i],
      h = alt(center),
      m = wet(center)
    const terrain =
      h > 0.68
        ? 'mountains'
        : h > 0.56
          ? 'hills'
          : m > 0.55
            ? 'forest'
            : m < 0.4
              ? 'steppe'
              : 'plain'
    return {
      id,
      name: name(names.end),
      polygon: vor.cellPolygon(i).slice(0, -1),
      center,
      terrain,
      coastal:
        near[i].some((j) => !landIds.has(j)) ||
        vor
          .cellPolygon(i)
          .some(([x, y]) => !x || !y || x === width || y === height),
      neighbors: near[i].map((j) => ids.indexOf(j)).filter((j) => j >= 0),
      owner: null,
      controller: null,
      population: {
        peasants: b.peasants + Math.floor(rand() * b.variance),
        burghers: b.burghers,
      },
      buildings: [],
      queue: [],
      slots: b.slots,
      culture: null,
      religion: null,
      unrest: 0,
      development: 1,
    }
  })
  const free = () =>
    provinces.slice(0, mainland.size).filter((p) => p.owner === null)
  const realms = b.colors.map((color, id) => {
    const capital = pick(free())
    capital.owner = id
    return {
      id,
      name: name(names.realm),
      color,
      symbol: b.arms[id],
      ruler: names.rulers[id],
      capital: capital.id,
    }
  })
  while (free().length)
    for (const r of realms) {
      const next = free().filter((p) =>
        p.neighbors.some((j) => provinces[j].owner === r.id),
      )
      if (next.length) pick(next).owner = r.id
    }
  for (const p of provinces) {
    if (p.owner === null) {
      p.owner = pick(realms).id
      for (const j of p.neighbors) provinces[j].owner = p.owner
    }
    p.controller = p.owner
  }
  const offers = []
  while (offers.length < 3)
    offers.push(pick(realms.filter((r) => !offers.includes(r.id))).id)
  return {
    seed,
    saveVersion: 1,
    tick: 0,
    log: [],
    realms,
    provinces,
    offers,
    player: null,
  }
}

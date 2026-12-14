import { generate } from './world.js'
import { engine } from '../core/engine.js'

export const population = (p) => p.population.peasants + p.population.burghers
export const owned = (s, id = s.player) =>
  s.provinces.filter((p) => p.owner === id)
export function date(tick, year) {
  return [
    (tick % 30) + 1,
    Math.floor(tick / 30) % 12,
    year + Math.floor(tick / 360),
  ]
}
export function newGame(seed, data) {
  const s = generate(seed, data)
  s.pending = []
  for (const r of s.realms) {
    r.tax = 'normal'
    r.stock = Object.fromEntries(
      Object.entries(data.resources).map(([k, v]) => [k, v.start]),
    )
    r.report = []
  }
  return s
}
const round = (n) => Math.round(n * 100) / 100
function add(target, amounts, factor = 1) {
  for (const [k, v] of Object.entries(amounts))
    target[k] = round((target[k] || 0) + v * factor)
}
export function check(s, p, key, data) {
  const b = data.buildings[key]
  if (
    !p ||
    !Number.isInteger(s.player) ||
    p.owner !== s.player ||
    !Object.hasOwn(data.buildings, key)
  )
    return 'invalid'
  if (b.terrains.length && !b.terrains.includes(p.terrain)) return 'terrain'
  const levels =
    p.buildings.filter((k) => k === key).length +
    p.queue.filter((j) => j.key === key).length
  if (levels >= (b.maxLevel || 1)) return 'limit'
  if (
    !b.extraSlots &&
    p.buildings.filter((k) => !data.buildings[k].extraSlots).length +
      p.queue.filter((j) => !data.buildings[j.key].extraSlots).length >=
      p.slots
  )
    return 'full'
  if (Object.entries(b.cost).some(([k, v]) => s.realms[s.player].stock[k] < v))
    return 'poor'
}
export const commands = {
  resolve(s, c, { data }) {
    const event = data.balance.chronicles[s.pending[0]]
    if (!event || ![0, 1].includes(c.choice) || s.player === null)
      return 'invalid'
    add(s.realms[s.player].stock, event.choices[c.choice])
    s.pending.shift()
  },
  choose(s, c) {
    if (s.player !== null || !s.offers.includes(c.id)) return 'invalid'
    s.player = c.id
  },
  tax(s, c, { data }) {
    if (
      s.player === null ||
      typeof c.rate !== 'string' ||
      !Object.hasOwn(data.balance.tax, c.rate)
    )
      return 'invalid'
    s.realms[s.player].tax = c.rate
  },
  build(s, c, ctx) {
    if (!Number.isInteger(c.id) || typeof c.key !== 'string') return 'invalid'
    const p = s.provinces[c.id],
      error = check(s, p, c.key, ctx.data)
    if (error) return error
    const b = ctx.data.buildings[c.key]
    add(s.realms[s.player].stock, b.cost, -1)
    p.queue.push({ key: c.key, left: b.days })
    ctx.emit('provinceChanged', c.id)
  },
  cancel(s, c, ctx) {
    const p = s.provinces[c.id]
    if (
      !Number.isInteger(c.id) ||
      !Number.isInteger(c.index) ||
      p?.owner !== s.player ||
      !p.queue[c.index]
    )
      return 'invalid'
    const [job] = p.queue.splice(c.index, 1)
    add(
      s.realms[s.player].stock,
      ctx.data.buildings[job.key].cost,
      ctx.data.balance.refund,
    )
    ctx.emit('provinceChanged', c.id)
  },
}
function construction(s, ctx) {
  for (const p of s.provinces) {
    if (!p.queue.length || --p.queue[0].left > 0) continue
    const { key } = p.queue.shift()
    p.buildings.push(key)
    p.slots += ctx.data.buildings[key].extraSlots || 0
    ctx.emit('provinceChanged', p.id)
    ctx.emit('notification', { key, id: p.id })
  }
}
export function forecast(p, r, { balance: b, buildings }) {
  const income = {
    food: b.foodSupply,
    wood: b.wood,
    iron: b.iron,
    gold: round((population(p) / b.taxBase) * b.tax[r.tax][0]),
  }
  const costs = { food: round(population(p) / b.mouths) }
  for (const k of p.buildings) {
    add(income, buildings[k].output)
    add(costs, buildings[k].upkeep)
  }
  return { id: p.id, income, costs }
}
function month(s, ctx) {
  if (s.tick % 30) return
  const { balance: b, resources, buildings } = ctx.data
  for (const r of s.realms) {
    const list = owned(s, r.id)
    r.report = list.map((p) => forecast(p, r, ctx.data))
    const net = {}
    for (const row of r.report) {
      add(net, row.income)
      add(net, row.costs, -1)
    }
    const starving = r.stock.food + net.food < 0
    const bonus = list.reduce(
      (sum, p) =>
        sum + p.buildings.reduce((n, k) => n + (buildings[k].capacity || 0), 0),
      0,
    )
    add(r.stock, net)
    for (const k in resources) {
      const cap = resources[k].cap * list.length + (k === 'food' ? bonus : 0)
      r.stock[k] = Math.max(0, Math.min(cap, r.stock[k]))
    }
    for (const p of list) {
      const pop = p.population
      const delta = starving ? -b.decline : net.food > 0 ? b.growth : 0
      if (delta)
        for (const k in pop)
          pop[k] = Math.max(
            b.minPop,
            pop[k] +
              Math.sign(delta) *
                Math.max(1, Math.round(pop[k] * Math.abs(delta))),
          )
      p.unrest = Math.min(100, Math.max(0, p.unrest + b.tax[r.tax][1]))
      ctx.emit('provinceChanged', p.id)
    }
    if (starving && r.id === s.player)
      ctx.emit('notification', { key: 'hunger' })
  }
}
function chronicle(s, ctx) {
  ctx.data.balance.chronicles.forEach((event, i) => {
    if (s.tick === event.day) {
      s.pending.push(i)
      ctx.emit('notification', { chronicle: true })
    }
  })
}
export const systems = [construction, month, chronicle]
export const play = (state, data) => engine(state, systems, commands, data)

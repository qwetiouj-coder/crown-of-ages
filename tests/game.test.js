import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { newGame, play, owned, population } from '../src/sim/game.js'
import { hash } from '../src/core/engine.js'
const data = Object.fromEntries(
  ['resources', 'buildings', 'balance', 'names', 'terrains'].map((k) => [
    k,
    JSON.parse(readFileSync('src/data/' + k + '.json')),
  ]),
)
function setup() {
  const s = newGame('ages', data),
    g = play(s, data)
  g.issueCommand({ type: 'choose', id: s.offers[0] })
  return g
}
test('real world replay with builds and taxes, 2000 days', () => {
  function run() {
    const g = setup(),
      s = g.state,
      id = owned(s)[0].id
    assert.ok(g.issueCommand({ type: 'build', key: 'hall', id }))
    assert.ok(g.issueCommand({ type: 'tax', rate: 'high' }))
    for (let i = 0; i < 2000; i++) g.tick()
    assert.equal(s.provinces[id].slots, 5)
    assert.equal(s.provinces[id].unrest, 100)
    return hash(s)
  }
  assert.equal(run(), run())
})
test('five years with no input', () => {
  const g = setup(),
    s = g.state,
    before = s.provinces.map(population)
  for (let i = 0; i < 1800; i++) g.tick()
  s.provinces.forEach((p, i) =>
    assert.ok(
      population(p) >= before[i] * 0.85 && population(p) < before[i] * 1.4,
    ),
  )
  for (const r of s.realms)
    for (const [k, v] of Object.entries(r.stock))
      assert.ok(v >= 0 && v <= data.resources[k].cap * owned(s, r.id).length)
})
test('foreign territory, duplicate orders, cancellation and hunger', () => {
  const g = setup(),
    s = g.state,
    p = owned(s)[0],
    r = s.realms[s.player]
  const order = { type: 'build', key: 'barn', id: p.id }
  assert.ok(
    !g.issueCommand({
      ...order,
      id: s.provinces.find((v) => v.owner !== s.player).id,
    }),
  )
  assert.ok(g.issueCommand(order))
  assert.ok(!g.issueCommand(order))
  assert.ok(g.issueCommand({ type: 'cancel', id: p.id, index: 0 }))
  assert.equal(r.stock.wood, 143.75)
  r.stock.food = 0
  p.population.peasants = 50000
  for (let i = 0; i < 30; i++) g.tick()
  assert.ok(p.population.peasants < 50000)
})
import { decode, encode } from '../src/core/save.js'
test('JSON save round-trip and invalid imports', () => {
  const g = setup()
  for (let i = 0; i < 60; i++) g.tick()
  const raw = encode(g.state)
  assert.equal(hash(decode(raw, data)), hash(g.state))
  assert.throws(() => decode('{}', data))
  assert.throws(() =>
    decode(raw.replace('"saveVersion":1', '"saveVersion":3'), data),
  )
  assert.throws(() =>
    decode(raw.replace(g.state.provinces[0].name, '<img>'), data),
  )
})
test('chronicle pauses within a batch, survives saving and resolves once', () => {
  const g = setup()
  g.on('notification', (event) => {
    if (event.chronicle) g.setSpeed(0)
  })
  g.setSpeed(10)
  g.advance(4.55)
  assert.equal(g.state.tick, 45)
  assert.equal(g.speed, 0)
  const restored = play(decode(encode(g.state), data), data)
  const r = restored.state.realms[restored.state.player],
    wood = r.stock.wood
  assert.ok(restored.issueCommand({ type: 'resolve', choice: 0 }))
  assert.equal(r.stock.wood, wood + 30)
  assert.ok(!restored.issueCommand({ type: 'resolve', choice: 1 }))
})
test('500 years remain serializable with bounded resources', () => {
  const g = setup()
  for (let i = 0; i < 500 * 360; i++) g.tick()
  const s = g.state
  assert.equal(hash(decode(encode(s), data)), hash(s))
  for (const p of s.provinces)
    assert.ok(population(p) > 0 && population(p) < 5000)
  assert.equal(s.tick, 180000)
})

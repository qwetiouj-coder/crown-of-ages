import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { hash } from '../src/core/engine.js'
import {
  europe,
  runWorld,
  borders,
  lands,
  live,
  warOf,
  month,
} from '../src/atlas/simulation.js'
const read = (n) => JSON.parse(readFileSync('src/atlas/' + n + '.json'))
const data = { geo: read('europe'), rules: read('rules') }
function game(seed = 'Europe-1000') {
  return runWorld(europe(seed, data), data)
}
function days(g, n) {
  for (let i = 0; i < n; i++) g.tick()
}
function issue(g, type, id = 0, key, more = {}) {
  const ok = g.issueCommand({ type, id, key, ...more })
  assert.ok(ok, g.state.log.at(-1)?.error)
}
test('Atlas: real centres, clipped regions and reciprocal routes', () => {
  const { geo } = data
  assert.equal(geo.regions.length, 222)
  assert.equal(geo.realms.length, 36)
  for (const [id, p] of geo.regions.entries()) {
    assert.ok(p.polys.length && p.polys.every((q) => q.length >= 4))
    assert.ok(p.adj.length + p.sea.length)
    for (const key of ['adj', 'sea'])
      for (const j of p[key]) assert.ok(geo.regions[j][key].includes(id))
    for (const k of ['water', 'soil', 'forest', 'stone'])
      assert.ok(p[k] >= 0 && p[k] <= 100)
  }
})
test('Atlas: succession, ducal elections, religious founding, healing, secession', () => {
  const g = game(),
    s = g.state,
    r = s.realms[0],
    heir = r.heir
  issue(g, 'king')
  assert.equal(r.king, heir)
  const best = lands(s, r).sort((a, b) => b.duke.skill - a.duke.skill)[0].duke
  issue(g, 'law', 0, 1)
  issue(g, 'king')
  assert.equal(r.king, best)
  issue(g, 'faith', 0, null, { name: 'Заря', doctrine: 1 })
  assert.equal(s.faiths[r.faith].name, 'Заря')
  issue(g, 'crisis', 1, 'fire')
  assert.equal(s.provinces[1].saw, 0)
  issue(g, 'heal', 1)
  assert.equal(s.provinces[1].crisis, '')
  issue(g, 'revolt', 1)
  days(g, 30)
  assert.notEqual(s.provinces[1].owner, 0)
})
test('Atlas: all speeds, taxes, civic charter, project deadlines and poor soil', () => {
  const g = game(),
    s = g.state,
    r = s.realms[0]
  for (const rate of [1, 10, 60, 360, 0]) {
    const t = s.tick
    g.setSpeed(rate)
    g.advance(1)
    assert.equal(s.tick, t + rate)
  }
  const other = game(),
    a = other.state
  const id = data.geo.regions.findIndex((h) => h.soil < 30)
  assert.equal(other.issueCommand({ type: 'build', id, key: 'farm' }), false)
  issue(other, 'build', 0, 'city')
  issue(other, 'tax', 0, 2)
  const t = a.provinces[0].build.left
  days(other, 30)
  assert.ok(a.realms[0].council)
  issue(other, 'decree', 0, 1)
  assert.equal(a.realms[0].council, null)
  days(other, (t - 1) * 30)
  assert.equal(a.provinces[0].city, 3)
  assert.ok(r.total > 0)
})
test('Atlas: war through adjacent regions, treaty and deterministic restart', () => {
  const g = game(),
    s = g.state,
    r = s.realms[0],
    t = borders(s, data, r)[0]
  issue(g, 'treaty', 0, 'war', { target: t.id })
  assert.ok(warOf(s, t.id))
  days(g, 60)
  issue(g, 'treaty', 0, 'peace', { target: t.id })
  assert.ok(!warOf(s, t.id))
  const copy = runWorld(JSON.parse(JSON.stringify(s)), data)
  days(g, 2000)
  days(copy, 2000)
  assert.equal(hash(s), hash(copy.state))
})
test('Atlas: 500 years keep populations, territorial ownership and live courts consistent', () => {
  const g = game('123'),
    s = g.state
  for (let i = 0; i < 500; i++) {
    days(g, 360)
    assert.ok(
      s.provinces.every(
        (p) =>
          s.realms[p.owner].active &&
          Number.isFinite(p.pop) &&
          p.pop > 0 &&
          s.faiths[p.faith],
      ),
    )
    for (const r of live(s)) {
      assert.equal(s.provinces[r.capital].owner, r.id)
      assert.equal(
        r.total,
        lands(s, r).reduce((n, p) => n + p.pop, 0),
      )
      for (const k of ['gold', 'food', 'wood', 'iron', 'stone', 'army'])
        assert.ok(Number.isFinite(r[k]) && r[k] >= 0)
    }
  }
  assert.equal(month(s), 6000)
  assert.ok(s.foundings > 0 && s.faiths.length > 6 && s.news.length <= 240)
  assert.equal(hash(s), hash(JSON.parse(JSON.stringify(s))))
})

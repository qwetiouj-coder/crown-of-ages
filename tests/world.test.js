import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generate, area } from '../src/sim/world.js'
import names from '../src/data/names.json' with { type: 'json' }
import balance from '../src/data/balance.json' with { type: 'json' }
test('40 worlds: connected mainland, islands, areas, owners, reciprocal edges', () => {
  for (let i = 0; i < 40; i++) {
    const { provinces: p, offers } = generate(String(i), { names, balance })
    const seen = new Set(),
      sizes = []
    function walk(id) {
      if (seen.has(id)) return
      seen.add(id)
      p[id].neighbors.forEach(walk)
    }
    for (const v of p) {
      const n = seen.size
      walk(v.id)
      if (n !== seen.size) sizes.push(seen.size - n)
      assert.ok(area(v.polygon) > 7000)
      assert.ok(v.owner !== null && v.owner === v.controller)
      assert.ok(v.neighbors.every((j) => p[j].neighbors.includes(v.id)))
    }
    assert.equal(sizes[0], 82)
    assert.ok(sizes.length >= 3 && sizes.length <= 5)
    assert.equal(new Set(offers).size, 3)
  }
})

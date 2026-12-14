import { test } from 'node:test'
import assert from 'node:assert/strict'
import { engine, hash, mulberry32 } from '../src/core/engine.js'
test('2000 days, command log and reproducibility', () => {
  function run(seed) {
    const rng = mulberry32(seed)
    const game = engine(
      { tick: 0, log: [], x: 0 },
      [(s) => (s.x += rng() * (s.delta || 1))],
      {
        set(s, c) {
          s.delta = c.n
        },
      },
    )
    game.issueCommand({ type: 'set', n: 4 })
    assert.equal(game.issueCommand({ type: 'unknown' }), false)
    game.setSpeed(10)
    for (let i = 0; i < 800; i++) game.advance(0.25)
    assert.equal(game.state.tick, 2000)
    return hash(game.state)
  }
  assert.equal(run('a'), run('a'))
  assert.notEqual(run('a'), run('b'))
})

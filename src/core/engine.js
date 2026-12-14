export function hash(value) {
  let h = 2166136261
  for (const ch of JSON.stringify(value))
    h = Math.imul(h ^ ch.codePointAt(0), 16777619)
  return h >>> 0
}
export function mulberry32(seed) {
  let a = hash(seed)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let x = Math.imul(a ^ (a >>> 15), 1 | a)
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}
export function bus() {
  const listeners = new Map()
  return {
    on(event, fn) {
      if (!listeners.has(event)) listeners.set(event, new Set())
      const set = listeners.get(event)
      set.add(fn)
      return () => set.delete(fn)
    },
    emit(event, data) {
      listeners.get(event)?.forEach((fn) => fn(data))
    },
  }
}
export function engine(state, systems = [], handlers = {}, data = {}) {
  const events = bus(),
    ctx = { data, ...events }
  let elapsed = 0,
    speed = 0
  function issueCommand(command) {
    const c = JSON.parse(JSON.stringify(command ?? {}))
    const handler = Object.hasOwn(handlers, c.type) && handlers[c.type]
    const error = handler ? handler(state, c, ctx) : 'invalid'
    state.log.push({ tick: state.tick, command: c, error: error || null })
    if (!error) events.emit('changed', c)
    return !error
  }
  ctx.issueCommand = issueCommand
  function tick() {
    state.tick++
    for (const run of systems) run(state, ctx)
    events.emit('dayPassed', state.tick)
    if (state.tick % 30 === 0) events.emit('monthPassed', state.tick / 30)
  }
  return {
    state,
    issueCommand,
    tick,
    ...events,
    get speed() {
      return speed
    },
    setSpeed(n) {
      if ([0, 1, 3, 10, 60, 360].includes(n)) speed = n
    },
    advance(seconds) {
      elapsed += seconds * speed
      while (speed && elapsed >= 1) {
        elapsed--
        tick()
      }
    },
  }
}

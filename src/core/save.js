export const version = 1
export const migrations = new Map()
export function encode(state) {
  return JSON.stringify(state)
}
export function decode(raw, data) {
  let s = JSON.parse(raw)
  while (s.saveVersion < version) {
    const migrate = migrations.get(s.saveVersion)
    if (!migrate) throw Error('version')
    const old = s.saveVersion
    s = migrate(s)
    if (s.saveVersion !== old + 1) throw Error('migration')
  }
  const int = (n) => Number.isSafeInteger(n) && n >= 0
  const safe = (n) => typeof n === 'string' && /^[а-яёА-ЯЁ -]{1,48}$/u.test(n)
  const amount = (n) => Number.isFinite(n) && n >= 0
  const validKey = (k) =>
    typeof k === 'string' && Object.hasOwn(data.buildings, k)
  const point = (a) => Array.isArray(a) && a.length === 2 && a.every(amount)
  const validId = (n) => int(n) && n < s.provinces.length
  if (
    s.saveVersion !== version ||
    !int(s.tick) ||
    typeof s.seed !== 'string' ||
    s.seed.length > 80 ||
    !Array.isArray(s.log) ||
    !Array.isArray(s.realms) ||
    s.realms.length !== 8 ||
    !Array.isArray(s.provinces) ||
    s.provinces.length < 8 ||
    s.provinces.length > 204 ||
    !int(s.player) ||
    s.player >= 8
  )
    throw Error('state')
  for (const [i, r] of s.realms.entries()) {
    if (
      r.id !== i ||
      !safe(r.name) ||
      !safe(r.ruler) ||
      !validId(r.capital) ||
      r.color !== data.balance.colors[i] ||
      r.symbol !== data.balance.arms[i] ||
      !Object.hasOwn(data.balance.tax, r.tax) ||
      !Object.keys(data.resources).every((k) => amount(r.stock[k])) ||
      !Array.isArray(r.report) ||
      !r.report.every(
        (row) =>
          validId(row.id) &&
          [row.income, row.costs].every((obj) =>
            Object.values(obj).every(amount),
          ),
      )
    )
      throw Error('realm')
  }
  for (const [i, p] of s.provinces.entries()) {
    if (
      p.id !== i ||
      !safe(p.name) ||
      !point(p.center) ||
      !Array.isArray(p.polygon) ||
      p.polygon.length < 3 ||
      p.polygon.length > 32 ||
      !p.polygon.every(point) ||
      !int(p.owner) ||
      p.owner >= 8 ||
      !int(p.slots) ||
      !int(p.unrest) ||
      !int(p.population.peasants) ||
      !int(p.population.burghers) ||
      !Object.hasOwn(data.terrains, p.terrain) ||
      !Array.isArray(p.buildings) ||
      !p.buildings.every(validKey) ||
      !Array.isArray(p.queue) ||
      !p.queue.every((j) => validKey(j.key) && int(j.left) && j.left > 0) ||
      !p.neighbors.every(validId)
    )
      throw Error('province')
  }
  s.pending ??= []
  if (
    !Array.isArray(s.pending) ||
    !s.pending.every((n) => int(n) && n < data.balance.chronicles.length)
  )
    throw Error('event')
  return s
}
let db
function connect() {
  return (db ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('crown-ages', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('games')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }))
}
async function transaction(mode, fn) {
  const database = await connect()
  return new Promise((resolve, reject) => {
    const tx = database.transaction('games', mode)
    const req = fn(tx.objectStore('games'))
    tx.oncomplete = () => resolve(req.result)
    tx.onabort = () => reject(tx.error)
  })
}
export const save = (slot, s) => {
  const raw = encode(s),
    time = Date.now()
  return transaction('readwrite', (store) =>
    store.put({ slot, time, raw }, slot),
  )
}
export const saves = () => transaction('readonly', (store) => store.getAll())

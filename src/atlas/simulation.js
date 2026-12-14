import { engine, hash } from '../core/engine.js'

export const clamp = (n, a = 0, b = 100) => Math.min(b, Math.max(a, n))
const round = Math.round
const roll = (s) => {
  let x = (s.random = (s.random + 0x6d2b79f5) >>> 0)
  x = Math.imul(x ^ (x >>> 15), x | 1)
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296
}
const pick = (s, a) => a[Math.floor(roll(s) * a.length)]
export const month = (s) => Math.floor(s.tick / 30)
export const year = (s) => 1000 + Math.floor(s.tick / 360)
export const dateOf = (t) =>
  (t % 30) +
  1 +
  ' ' +
  [
    'янв',
    'фев',
    'мар',
    'апр',
    'мая',
    'июн',
    'июл',
    'авг',
    'сен',
    'окт',
    'ноя',
    'дек',
  ][Math.floor(t / 30) % 12] +
  ' ' +
  (1000 + Math.floor(t / 360))
export const lands = (s, r) => s.provinces.filter((p) => p.owner === r.id)
export const live = (s) => s.realms.filter((r) => r.active)
export const people = (r) => r.total
export const pair = (a, b) => Math.min(a, b) + '-' + Math.max(a, b)
export const adjoining = (s, g, p) =>
  [...g.regions[p.id].adj, ...g.regions[p.id].sea].map((i) => s.provinces[i])
export const seaLink = (g, a, b) => g.regions[a].sea.includes(b)
export const water = (p, h) =>
  clamp(h.water + 22 * p.well - (p.crisis === 'drought' ? 40 : 0))
export const warOf = (s, id) => s.wars.find((w) => w.a === id || w.b === id)
export const pact = (s, a, b) => s.pacts[pair(a, b)]
const attribute = (r, d) => d.rules.traits[r.king.trait]
const note = (s, ctx, kind, text, id) => {
  const event = { tick: s.tick, kind, text, id }
  s.news.unshift(event)
  if (s.news.length > 240) s.news.pop()
  ctx.emit('notification', event)
}
function person(s, r, d, age = 20 + Math.floor(roll(s) * 35)) {
  const b = d.rules,
    origin = r.root
  const names =
    (origin >= 30 && origin < 35) || [18, 19, 21, 22, 23].includes(origin)
      ? b.east
      : origin >= 26 && origin < 30
        ? b.north
        : origin === 10
          ? ['Юсуф', 'Омар', 'Зейнаб', 'Али', 'Хасан', 'Ахмад']
          : origin === 35
            ? ['Кобяк', 'Кончак', 'Аепа', 'Тугоркан']
            : b.names
  return {
    name: pick(s, names),
    age,
    trait: pick(s, Object.keys(b.traits)),
    skill: 25 + Math.floor(roll(s) * 71),
  }
}
const regalia = (s, id, base, d) => {
  const r = {
    ...base,
    id,
    root: id,
    active: true,
    gold: 380,
    wood: 165,
    stone: 130,
    food: 260,
    iron: 80,
    tax: 1,
    law: 0,
    policy: 'balance',
    legitimacy: 72,
    army: 65,
    nobles: 65,
    clerics: 60,
    guilds: 55,
    charter: 0,
    tolerance: 0,
    council: null,
    routes: [],
    total: 0,
    net: {},
    price: 1,
    shortage: 0,
    trade: 0,
    reigns: 1,
    warWins: 0,
  }
  r.king = person(s, r, d)
  r.heir = person(s, r, d, Math.max(1, r.king.age - 19))
  return r
}
function faithId(id) {
  if ([22, 23, 24, 25, 31, 32, 33, 34].includes(id)) return 1
  if (id === 10) return 2
  if ([26, 27, 28].includes(id)) return 3
  if ([29, 30].includes(id)) return 4
  return id === 35 ? 5 : 0
}
export function europe(seed, d) {
  const s = {
    saveVersion: 2,
    seed,
    random: hash(seed),
    tick: 0,
    log: [],
    realms: [],
    provinces: [],
    faiths: d.rules.faith.map((name, i) => ({
      name,
      doctrine: [1, 0, 2, 3, 0, 3][i],
      color: d.rules.colors[i],
      born: 0,
    })),
    wars: [],
    pacts: {},
    relations: {},
    news: [],
    losses: 0,
    foundings: 0,
    history: [],
  }
  s.realms = d.geo.realms.map((base, i) => ({
    ...regalia(s, i, base, d),
    faith: faithId(i),
  }))
  s.provinces = d.geo.regions.map((h, id) => {
    const r = s.realms[h.owner],
      city = r.capital === id ? 2 : roll(s) < 0.24 ? 1 : 0
    const p = {
      id,
      owner: h.owner,
      city,
      name: h.name,
      pop: round((9 + h.soil * 0.19 + city * 16 + roll(s) * 13) * 1000),
      forest: h.forest,
      duke: person(s, r, d),
      loyalty: 48 + round(roll(s) * 45),
      unrest: round(roll(s) * 22),
      culture: r.culture,
      lang: r.lang,
      faith: r.faith,
      influence: 0,
      contact: 0,
      challenger: -1,
      farm: +(h.soil > 55),
      well: 0,
      saw: +(h.forest > 57),
      quarry: +(h.stone > 50),
      market: +(city > 0),
      port: +(city > 0 && h.coast),
      walls: +(city > 1),
      temple: +(city > 1),
      crisis: '',
      months: 0,
      build: null,
      flow: {},
      growth: 0,
      peace: 0,
    }
    r.total += p.pop
    return p
  })
  for (const r of s.realms) {
    r.food = round(r.total / 1200) + 100
    r.army = round(r.total / 3800)
  }
  s.news.push({
    tick: 0,
    kind: 'world',
    text: 'Начало летописи. Европа вступает в XI век.',
    id: 0,
  })
  return s
}
export function borders(s, d, r) {
  let ids = new Set()
  for (const p of lands(s, r))
    for (const q of adjoining(s, d.geo, p))
      if (q.owner !== r.id) ids.add(q.owner)
  return [...ids].map((i) => s.realms[i])
}
export function relation(s, a, b) {
  return clamp(
    (s.relations[pair(a.id, b.id)] || 0) +
      (a.faith === b.faith ? 14 : -10) +
      (a.lang === b.lang ? 12 : 0) +
      (pact(s, a.id, b.id)?.kind === 'ally' ? 40 : 0),
    -100,
    100,
  )
}
export function cost(r, k, d) {
  const def = d.rules.buildings[k]
  return [
    def[1],
    def[2],
    def[3],
    Math.max(
      2,
      round(
        def[4] *
          (r.king.trait === 'Строитель' ? 0.72 : 1) *
          (r.nobles < 25 ? 1.3 : 1),
      ),
    ),
  ]
}
export function obstacle(p, r, k, d) {
  const h = d.geo.regions[p.id]
  if (!Object.hasOwn(d.rules.buildings, k)) return 'Неизвестный проект'
  if (p.build) return 'Уже идёт стройка'
  if (k === 'farm' && h.soil < 30) return 'Непригодная почва'
  if (k === 'port' && !h.coast && !h.river) return 'Нет выхода к воде'
  if (k === 'saw' && p.forest < 12) return 'Лес истощён'
  if (k === 'quarry' && h.stone < 24) return 'Мало камня'
  if (p[k] >= (k === 'city' ? 3 : 1)) return 'Построено'
  const [a, b, c] = cost(r, k, d)
  if (r.gold < a || r.wood < b || r.stone < c) return 'Не хватает ресурсов'
}
function construct(p, r, key, d) {
  const err = obstacle(p, r, key, d)
  if (err) return err
  const [gold, wood, stone, left] = cost(r, key, d)
  r.gold -= gold
  r.wood -= wood
  r.stone -= stone
  p.build = { key, left }
}
function calamity(s, ctx, p, key) {
  const d = ctx.data
  if (!Object.hasOwn(d.rules.disasters, key)) return 'Неизвестное событие'
  p.crisis = key
  p.months = key === 'quake' ? 3 : key === 'plague' ? 8 : 6
  if (key === 'fire') {
    p.forest *= 0.38
    p.saw = 0
  }
  if (key === 'quake') {
    p.walls = 0
    p.city = Math.max(0, p.city - 1)
    p.build = null
  }
  if (key === 'flood') p.farm = 0
  const deaths = round(
    p.pop *
      ({ quake: 0.09, fire: 0.024, flood: 0.047, plague: 0.045 }[key] || 0),
  )
  s.losses += deaths
  p.pop -= deaths
  s.realms[p.owner].total -= deaths
  p.unrest = clamp(p.unrest + (key === 'bounty' ? -18 : 16))
  note(
    s,
    ctx,
    'disaster',
    p.name +
      ' · ' +
      d.rules.disasters[key] +
      (deaths ? ' · потеряно ' + deaths + ' жителей' : ''),
    p.id,
  )
}
function replaceDuke(s, ctx, p, quiet = false) {
  const r = s.realms[p.owner]
  p.duke = person(s, r, ctx.data)
  p.loyalty = 38 + round(roll(s) * 45)
  p.unrest = clamp(p.unrest + 6)
  if (!quiet)
    note(
      s,
      ctx,
      'court',
      p.name +
        ' · Новый герцог — ' +
        p.duke.name +
        '. Верность ' +
        round(p.loyalty) +
        '%.',
      p.id,
    )
}
function succession(s, ctx, r, violent = false) {
  const before = r.king,
    domain = lands(s, r)
  if (r.law) {
    const best = domain.slice().sort((a, b) => b.duke.skill - a.duke.skill)[0]
    r.king = best.duke
    r.house = best.name
    replaceDuke(s, ctx, best, true)
  } else r.king = r.heir
  r.reigns++
  r.heir = person(s, r, ctx.data, Math.max(1, r.king.age - 21))
  r.legitimacy = clamp(
    54 +
      (r.king.skill - 50) * 0.25 -
      (violent ? 20 : 0) -
      (r.king.age < 16 ? 16 : 0),
  )
  for (const p of domain) p.loyalty = clamp(p.loyalty - (violent ? 20 : 6))
  note(
    s,
    ctx,
    'court',
    r.name +
      ' · ' +
      before.name +
      (violent ? ' убит. ' : ' умер. ') +
      'На престоле ' +
      r.king.name +
      ' · ' +
      r.king.trait +
      '.',
    r.capital,
  )
}
function religion(s, ctx, p, name, doctrine) {
  const b = ctx.data.rules
  name = name || pick(s, b.beginnings) + ' ' + pick(s, b.endings)
  if (s.faiths.length >= 150) return 'Достигнут предел верований'
  if (s.faiths.some((f) => f.name === name)) return 'Такая вера уже есть'
  if (
    !/^[\p{L} ʼ’-]{2,30}$/u.test(name) ||
    !Number.isInteger(doctrine) ||
    !b.dogmas[doctrine]
  )
    return 'Введите название из 2–30 букв'
  p.faith = s.faiths.length
  p.influence = 0
  p.temple = 1
  s.faiths.push({
    name,
    doctrine,
    color: b.colors[p.faith % b.colors.length],
    born: s.tick,
  })
  const r = s.realms[p.owner]
  if (p.id === r.capital) {
    r.faith = p.faith
    r.clerics = 25
  }
  note(
    s,
    ctx,
    'faith',
    p.name +
      ' · Возникла вера «' +
      name +
      '». Учение — ' +
      b.dogmas[doctrine].toLowerCase() +
      '.',
    p.id,
  )
}
function diplomacy(s, ctx, a, b, kind) {
  if (!a?.active || !b?.active || a === b) return 'Выберите другую державу'
  const key = pair(a.id, b.id),
    war = s.wars.find((w) => pair(w.a, w.b) === key)
  if (kind === 'war') {
    if (warOf(s, a.id) || warOf(s, b.id)) return 'Одна из сторон уже воюет'
    if (!borders(s, ctx.data, a).includes(b))
      return 'Нет общей границы или морского пути'
    delete s.pacts[key]
    s.wars.push({ a: a.id, b: b.id, age: 0, score: 0 })
    s.relations[key] = -72
    note(
      s,
      ctx,
      'war',
      a.name + ' начинает войну. Цель — земли державы ' + b.name + '.',
      b.capital,
    )
  } else {
    if (kind !== 'ally' && kind !== 'peace') return 'Неизвестный договор'
    if (war) s.wars.splice(s.wars.indexOf(war), 1)
    s.pacts[key] = { kind, until: month(s) + (kind === 'ally' ? 120 : 48) }
    s.relations[key] = kind === 'ally' ? 25 : -18
    note(
      s,
      ctx,
      'war',
      a.name +
        ' и ' +
        b.name +
        (kind === 'ally'
          ? ' заключили союз на 10 лет.'
          : ' заключили мир на 4 года.'),
      b.capital,
    )
  }
}
function decide(s, ctx, r, yes) {
  if (!r.council) return 'Совет уже завершён'
  const type = r.council.type,
    rule = ctx.data.rules.petitions[type],
    ps = lands(s, r)
  if (yes && r.gold < rule.cost) return 'Недостаточно золота в казне'
  if (yes) r.gold -= rule.cost
  if (type === 'grain') {
    if (yes) {
      r.food += (r.total / 4750) * 3
      r.guilds = clamp(r.guilds + 12)
    } else for (const p of ps) p.unrest = clamp(p.unrest + 12)
  }
  if (type === 'charter') {
    if (yes) r.charter = 60
    r.guilds = clamp(r.guilds + (yes ? 18 : -12))
    r.nobles = clamp(r.nobles + (yes ? -12 : 8))
  }
  if (type === 'dukes') {
    if (yes) r.law = 1
    for (const p of ps) p.loyalty = clamp(p.loyalty + (yes ? 19 : -15))
    r.nobles = clamp(r.nobles + (yes ? 16 : -10))
    r.legitimacy = clamp(r.legitimacy + (yes ? -7 : 9))
  }
  if (type === 'faith') {
    if (yes) r.tolerance = 60
    else r.policy = 'church'
    r.clerics = clamp(r.clerics + (yes ? -18 : 10))
  }
  r.council = null
  note(
    s,
    ctx,
    'court',
    r.name +
      ' · ' +
      rule.name +
      '. Решение — ' +
      (yes ? rule.yes : rule.no).toLowerCase() +
      '.',
    r.capital,
  )
}
function councils(s, ctx) {
  for (const r of live(s)) {
    if (r.council) {
      if (r.council.until <= month(s)) {
        const c = r.council.type,
          rule = ctx.data.rules.petitions[c]
        const yes =
          r.gold >= rule.cost &&
          (c === 'grain' ||
            (r.king.trait !== 'Тиран' &&
              roll(s) < (c === 'dukes' ? 0.3 : 0.65)))
        ctx.issueCommand({
          type: 'decree',
          id: r.capital,
          key: yes ? 1 : 0,
          actor: r.id,
        })
      }
      continue
    }
    if (
      (month(s) === 1 && r.id === 0) ||
      (month(s) % 12 === 0 && roll(s) < 0.18)
    ) {
      const type =
        month(s) === 1
          ? 'charter'
          : r.shortage
            ? 'grain'
            : r.nobles < 46
              ? 'dukes'
              : lands(s, r).some((p) => p.faith !== r.faith)
                ? 'faith'
                : r.charter || roll(s) < 0.25
                  ? 'dukes'
                  : 'charter'
      r.council = { type, until: month(s) + 6 }
      note(
        s,
        ctx,
        'court',
        r.name +
          ' · Созван совет. ' +
          ctx.data.rules.petitions[type].name +
          '.',
        r.capital,
      )
    }
  }
}
function migration(s, ctx) {
  for (const p of s.provinces) p.migration = 0
  for (const p of s.provinces) {
    const r = s.realms[p.owner]
    const pressure =
      r.shortage * 3 +
      p.unrest / 100 +
      (p.crisis && p.crisis !== 'bounty' ? 0.6 : 0)
    if (pressure < 0.5 || p.pop < 1200) continue
    let best,
      utility = 0
    for (const q of adjoining(s, ctx.data.geo, p)) {
      const v = s.realms[q.owner]
      if (
        v.shortage ||
        q.crisis ||
        q.pop > 195000 ||
        (v.id !== r.id && relation(s, r, v) < -30)
      )
        continue
      const value =
        pressure +
        q.city * 0.17 +
        q.market * 0.2 -
        q.unrest / 90 -
        (q.lang !== p.lang ? 0.45 : 0) -
        (v.id !== r.id ? 0.35 : 0)
      if (value > utility) {
        best = q
        utility = value
      }
    }
    if (!best) continue
    const n = round(p.pop * Math.min(0.024, utility * 0.005))
    p.pop -= n
    best.pop += n
    p.migration -= n
    best.migration += n
    p.growth -= n
    best.growth += n
    r.total -= n
    s.realms[best.owner].total += n
  }
}
function order(s, c, ctx) {
  if (!Number.isInteger(c.id) || !s.provinces[c.id]) return 'Укажите регион'
  const p = s.provinces[c.id],
    r = s.realms[p.owner],
    d = ctx.data,
    key = c.key
  switch (c.type) {
    case 'decree':
      return decide(s, ctx, r, !!key)
    case 'king':
      return succession(s, ctx, r, true)
    case 'duke':
      return replaceDuke(s, ctx, p)
    case 'build':
      return construct(p, r, key, d)
    case 'crisis':
      return calamity(s, ctx, p, key)
    case 'faith':
      return religion(s, ctx, p, c.name?.trim(), c.doctrine)
    case 'convert':
      if (!Number.isInteger(key) || !s.faiths[key]) return 'Неизвестная вера'
      p.faith = key
      p.influence = 0
      p.unrest = clamp(p.unrest + 9)
      if (r.capital === p.id) r.faith = key
      break
    case 'trait':
      if (!Object.hasOwn(d.rules.traits, key)) return 'Неизвестная черта'
      r.king.trait = key
      break
    case 'tax':
      if (![0, 1, 2].includes(key)) return 'Неверный налог'
      r.tax = key
      break
    case 'policy':
      if (!Object.hasOwn(d.rules.policies, key)) return 'Неверный курс'
      r.policy = key
      break
    case 'law':
      if (![0, 1].includes(key)) return 'Неверный закон'
      r.law = key
      r.nobles = clamp(r.nobles + (key ? 12 : -12))
      break
    case 'aid':
      r.gold += 200
      r.food += 240
      r.wood += 90
      r.stone += 90
      r.iron += 35
      break
    case 'heal':
      p.crisis = ''
      p.months = 0
      p.unrest = clamp(p.unrest - 30)
      break
    case 'revolt':
      p.loyalty = 0
      p.unrest = 100
      p.peace = 0
      break
    case 'treaty':
      return diplomacy(s, ctx, r, s.realms[c.target], key)
    default:
      return 'Неизвестный приказ'
  }
  const what = {
    trait: r.king.trait,
    tax: 'Налог · ' + d.rules.tax[key],
    policy: d.rules.policies[key],
    law: d.rules.laws[key],
    aid: 'Дары казне',
    heal: 'Бедствие прекращено',
    revolt: 'Подстрекательство к мятежу',
    convert: s.faiths[p.faith].name,
  }
  note(s, ctx, 'world', p.name + ' · ' + what[c.type], p.id)
}
export const atlasCommands = Object.fromEntries(
  [
    'decree',
    'king',
    'duke',
    'build',
    'crisis',
    'faith',
    'convert',
    'trait',
    'tax',
    'policy',
    'law',
    'aid',
    'heal',
    'revolt',
    'treaty',
  ].map((k) => [k, order]),
)
function production(s, ctx, p, r) {
  const d = ctx.data,
    h = d.geo.regions[p.id],
    b = d.rules
  if (p.build && --p.build.left === 0) {
    const k = p.build.key
    p[k]++
    p.build = null
    if (k === 'city') s.foundings++
    note(
      s,
      ctx,
      'build',
      p.name +
        ' · ' +
        (k === 'city'
          ? 'Город достиг уровня ' + p.city
          : b.buildings[k][0] + ' — стройка завершена'),
      p.id,
    )
  }
  const doctrine = s.faiths[p.faith].doctrine
  const labor =
    clamp(0.65 + p.pop / 70000, 0.7, 1.52) *
    (1 - p.unrest / 200) *
    (0.85 + p.duke.skill / 360)
  const moisture = water(p, h),
    season = b.seasons[(month(s) - 1) % 12]
  const grain =
    (2.7 +
      h.soil * 0.103 * (0.55 + moisture / 150) * (1 + p.farm * 0.44) +
      h.coast * 3.1 +
      h.river * 1.6) *
    labor *
    season *
    (p.crisis === 'bounty'
      ? 1.9
      : p.crisis === 'drought'
        ? p.well
          ? 0.75
          : 0.34
        : p.crisis === 'flood'
          ? 0.48
          : 1)
  const wood = labor * p.forest * (p.saw ? 0.057 : 0.018)
  p.forest = clamp(
    p.forest +
      0.0035 * (h.forest - p.forest) -
      wood * (p.saw ? 0.031 : 0.007) +
      0.013,
  )
  const stone =
    labor *
    (0.28 + h.stone * 0.019) *
    (p.quarry ? 2.45 : 1) *
    (doctrine === 1 ? 1.26 : 1)
  const iron = labor * h.stone * (p.quarry ? 0.024 : 0.008)
  const consume = p.pop / 4750
  const coin =
    ((p.pop / 12000) * [0.68, 1, 1.42][r.tax] +
      p.city * 0.9 +
      p.market * 1.75 +
      p.port * 2.3) *
    attribute(r, d)[2] *
    (1 - p.unrest * 0.005) *
    (r.policy === 'trade' ? 1.19 : 1) *
    (doctrine === 2 ? 1.13 : 1) *
    (0.9 + r.guilds / 550) *
    (r.charter ? 1.25 : 1)
  const upkeep =
    1.5 +
    p.city * 0.55 +
    (p.walls + p.temple + p.well) * 0.45 +
    (r.policy === 'support' ? 1.1 : 0)
  p.flow = { grain, consume, wood, stone, iron, coin, upkeep }
  return p.flow
}
function economy(s, ctx) {
  const d = ctx.data,
    active = live(s)
  for (const r of active) {
    const ps = lands(s, r)
    r.total = 0
    r.trade = 0
    r.shortage = 0
    r.routes = []
    r.net = {
      food: 0,
      gold: 0,
      iron: 0,
      wood: 0,
      stone: 0,
      income: 0,
      upkeep: 0,
    }
    for (const p of ps) {
      const f = production(s, ctx, p, r)
      r.total += p.pop
      r.net.food += f.grain - f.consume
      r.net.income += f.coin
      r.net.upkeep += f.upkeep
      for (const k of ['wood', 'iron', 'stone']) r.net[k] += f[k]
    }
    const mobilized = !!warOf(s, r.id),
      target = r.total / (r.policy === 'levy' ? 2400 : 3850)
    const recruits = Math.min(
      r.iron,
      Math.max(0, Math.min(target - r.army, target * 0.055)),
    )
    r.army = clamp(
      r.army + recruits - (r.gold < 1 ? r.army * 0.07 : 0),
      0,
      target * 1.2,
    )
    r.net.iron -= recruits
    r.net.upkeep += r.army * (mobilized ? 0.31 : 0.083)
    r.net.food -= r.army * (mobilized ? 0.2 : 0.032)
    r.net.gold = r.net.income - r.net.upkeep
    r.price = clamp(2.4 - (r.food / (r.total / 4750 + 1)) * 0.23, 0.42, 2.4)
    r.food += r.net.food
    r.gold += r.net.gold
    for (const k of ['wood', 'stone', 'iron'])
      r[k] = clamp(r[k] + r.net[k], 0, ps.length * 190)
  }
  for (const r of active) {
    const need = r.total / 4750
    if (r.food >= need * 3 || r.gold < 1) continue
    const partners = borders(s, d, r)
      .filter(
        (v) =>
          v.food > v.total / 850 &&
          relation(s, r, v) > -35 &&
          !s.wars.some((w) => pair(w.a, w.b) === pair(r.id, v.id)),
      )
      .sort((a, b) => a.price - b.price)
    for (const seller of partners) {
      const price =
        ((seller.price + r.price) / 2) * (r.policy === 'trade' ? 0.82 : 1)
      const units = Math.min(
        r.gold / price,
        need * 4 - r.food,
        seller.food - seller.total / 850,
      )
      if (units <= 0) break
      const value = units * price
      r.routes.push({ name: seller.name, grain: units, value: -value })
      seller.routes.push({ name: r.name, grain: -units, value })
      r.gold -= value
      r.food += units
      r.trade -= value
      seller.food -= units
      seller.gold += value
      seller.trade += value
      const key = pair(r.id, seller.id)
      s.relations[key] = clamp((s.relations[key] || 0) + 0.7, -75, 45)
    }
  }
  for (const r of active) {
    const ps = lands(s, r),
      n = ps.length
    r.shortage = clamp(-r.food / (r.total / 4750 + 1), 0, 1)
    r.food = clamp(r.food, 0, r.total / 370 + n * 45)
    r.gold = clamp(r.gold, 0, n * 2500)
    r.guilds = clamp(
      r.guilds +
        0.04 *
          (55 +
            (r.policy === 'trade' ? 21 : 0) +
            (r.charter ? 12 : 0) -
            19 * (r.tax - 1) -
            35 * r.shortage -
            r.guilds),
    )
    if (r.tolerance) r.tolerance--
    if (r.charter) r.charter--
    const legitimacy =
      64 +
      (r.clerics - 55) * 0.17 +
      (r.guilds - 55) * 0.1 +
      attribute(r, d)[0] +
      (r.king.skill - 50) / 6 -
      r.shortage * 35 -
      (r.gold < 1 ? 15 : 0) -
      (r.king.age < 16 ? 20 : 0)
    r.legitimacy = clamp(r.legitimacy + (legitimacy - r.legitimacy) * 0.035)
    r.nobles = clamp(
      r.nobles +
        0.03 *
          (55 +
            15 * r.law +
            (r.policy === 'levy' ? 11 : 0) -
            14 * (r.tax - 1) -
            r.nobles),
    )
    r.clerics = clamp(
      r.clerics +
        0.035 *
          (45 +
            30 * (r.policy === 'church') +
            (20 * ps.filter((p) => p.faith === r.faith).length) / n -
            r.clerics),
    )
    r.total = 0
    for (const p of ps) {
      const h = d.geo.regions[p.id],
        crisis = p.crisis && p.crisis !== 'bounty'
      const cap =
        17000 +
        h.soil * 410 +
        p.city * 28500 +
        water(p, h) * 150 +
        p.market * 8000
      const mortality =
        (r.shortage * 0.026 + (p.crisis === 'plague' ? 0.02 : 0)) *
        (s.faiths[p.faith].doctrine === 0 ? 0.81 : 1)
      const rate =
        0.0022 * (1 - p.pop / cap) +
        (r.policy === 'support' ? 0.00042 : 0) -
        mortality -
        p.unrest * 0.000004
      const delta = round(p.pop * rate)
      p.growth = clamp(delta, 800 - p.pop, 350000 - p.pop)
      s.losses += Math.max(0, round(p.pop * mortality))
      p.pop += p.growth
      r.total += p.pop
      const unrest =
        15 +
        17 * (r.tax - 1) +
        r.shortage * 85 +
        (crisis ? 27 : 0) +
        (p.faith !== r.faith && !r.tolerance
          ? r.policy === 'church'
            ? 32
            : 15
          : 0) +
        (p.lang !== r.lang ? 14 : 0) +
        (r.policy === 'support' ? -12 : 0) +
        (65 - r.legitimacy) * 0.46 +
        (warOf(s, r.id) ? 12 : 0)
      p.unrest = clamp(p.unrest + (unrest - p.unrest) * 0.086)
      p.loyalty = clamp(
        p.loyalty +
          0.035 *
            (0.47 * r.legitimacy +
              0.48 * r.nobles +
              25 -
              0.63 * p.unrest -
              p.loyalty),
      )
      if (p.months > 0 && !--p.months) p.crisis = ''
      if (p.peace > 0) p.peace--
    }
  }
}
function society(s, ctx) {
  const d = ctx.data
  for (const p of s.provinces) {
    const r = s.realms[p.owner]
    const neighbors = adjoining(s, d.geo, p)
    const other = pick(s, neighbors)
    if (!other) continue
    const f = r.policy === 'church' && roll(s) < 0.6 ? r.faith : other.faith
    if (f !== p.faith) {
      if (p.challenger !== f) {
        p.challenger = f
        p.influence *= 0.75
      }
      p.influence +=
        ((other.temple ? 10 : 4) + p.unrest / 10) *
        (p.temple ? 0.6 : 1) *
        (f === r.faith ? 1.5 : 1)
      if (p.influence >= 100) {
        p.faith = f
        p.influence = 0
        note(
          s,
          ctx,
          'faith',
          p.name + ' · Новая вера большинства — ' + s.faiths[f].name + '.',
          p.id,
        )
      }
    } else p.influence = Math.max(0, p.influence - 0.8)
    if (p.lang !== r.lang || p.culture !== r.culture) {
      p.contact += 1 + p.market + p.port
      if (p.contact >= 95) {
        p.contact = 0
        if (p.lang !== r.lang && p.unrest > 25) {
          p.lang = 'Говор · ' + p.name
          p.culture = 'Культура · ' + p.name
          note(
            s,
            ctx,
            'faith',
            p.name + ' · Из смешения традиций возник местный язык.',
            p.id,
          )
        } else {
          p.lang = r.lang
          p.culture = r.culture
          note(
            s,
            ctx,
            'faith',
            p.name + ' · Принята культура двора. Язык — ' + p.lang + '.',
            p.id,
          )
        }
      }
    } else p.contact = 0
  }
}
function transfer(s, ctx, p, winner) {
  const loser = s.realms[p.owner]
  loser.total -= p.pop
  winner.total += p.pop
  p.owner = winner.id
  p.unrest = 62
  p.loyalty = 34
  p.peace = 42
  p.contact = 0
  const remaining = lands(s, loser)
  if (!remaining.length) {
    loser.active = false
    for (const k of Object.keys(s.pacts))
      if (k.split('-').includes(String(loser.id))) delete s.pacts[k]
    note(s, ctx, 'war', loser.name + ' теряет последние земли.', p.id)
  } else if (p.id === loser.capital)
    loser.capital = remaining.sort((a, b) => b.pop - a.pop)[0].id
  ctx.emit('provinceChanged', p.id)
}
function politics(s, ctx) {
  const d = ctx.data
  for (const p of s.provinces) {
    if (p.peace || p.unrest < 68 || p.loyalty > 27) continue
    const r = s.realms[p.owner]
    if (r.capital === p.id || lands(s, r).length === 1) {
      r.king = p.duke
      r.house = p.name
      r.legitimacy = 49
      r.reigns++
      r.heir = person(s, r, d, Math.max(2, r.king.age - 20))
      r.tax = 1
      replaceDuke(s, ctx, p, true)
      p.peace = 60
      p.unrest = 35
      note(
        s,
        ctx,
        'court',
        r.name + ' · Переворот! Власть захватил герцог ' + r.king.name + '.',
        p.id,
      )
    } else {
      const id = s.realms.findIndex((o) => !o.active)
      if (id < 0 && s.realms.length >= 84) {
        p.peace = 60
        p.unrest = 32
        continue
      }
      const newId = id < 0 ? s.realms.length : id
      const rebel = {
        ...regalia(
          s,
          newId,
          {
            name: 'Кн. ' + p.name,
            house: p.name,
            lang: p.lang,
            culture: p.culture,
            color: d.rules.colors[(p.id + 2) % 10],
            capital: p.id,
          },
          d,
        ),
        root: r.root,
        faith: p.faith,
        king: p.duke,
        army: Math.max(4, p.pop / 4200),
      }
      for (const k in s.relations)
        if (k.split('-').includes(String(newId))) delete s.relations[k]
      s.realms[newId] = rebel
      transfer(s, ctx, p, rebel)
      replaceDuke(s, ctx, p, true)
      p.unrest = 24
      note(
        s,
        ctx,
        'court',
        p.name + ' · Герцог объявил независимость от державы ' + r.name + '.',
        p.id,
      )
    }
  }
}
function strength(s, r, d) {
  let v =
    (r.army + 1) *
    attribute(r, d)[1] *
    (0.6 + r.legitimacy / 180) *
    (r.king.age < 16 ? 0.75 : 1) *
    (s.faiths[r.faith].doctrine === 3 ? 1.12 : 1)
  for (const b of live(s))
    if (pact(s, r.id, b.id)?.kind === 'ally') v += b.army * 0.16
  return v
}
function conflict(s, ctx) {
  const d = ctx.data
  for (const key in s.pacts)
    if (s.pacts[key].until <= month(s)) delete s.pacts[key]
  for (const w of [...s.wars]) {
    const a = s.realms[w.a],
      b = s.realms[w.b]
    if (!a.active || !b.active) {
      s.wars.splice(s.wars.indexOf(w), 1)
      continue
    }
    w.age++
    const battle =
      (strength(s, a, d) * (0.65 + 0.7 * roll(s)) -
        strength(s, b, d) * (0.65 + 0.7 * roll(s))) /
      (a.army + b.army + 2)
    w.score += clamp(battle * 28, -22, 22)
    for (const r of [a, b]) r.army *= 0.955
    if (Math.abs(w.score) < 60 && w.age < 19) continue
    const [victor, defender] = w.score > 0 ? [a, b] : [b, a]
    const front = lands(s, defender).filter((p) =>
      adjoining(s, d.geo, p).some((q) => q.owner === victor.id),
    )
    const p = front.sort((x, y) => x.walls - y.walls || x.city - y.city)[0]
    s.wars.splice(s.wars.indexOf(w), 1)
    if (
      p &&
      Math.abs(w.score) > 15 + p.walls * 22 + d.geo.regions[p.id].alt * 0.18
    ) {
      transfer(s, ctx, p, victor)
      victor.warWins++
      victor.legitimacy = clamp(victor.legitimacy + 10)
      defender.legitimacy = clamp(defender.legitimacy - 14)
      note(
        s,
        ctx,
        'war',
        victor.name + ' побеждает. Под контроль переходит ' + p.name + '.',
        p.id,
      )
    } else
      note(
        s,
        ctx,
        'war',
        a.name + ' и ' + b.name + ' завершили войну без изменения границ.',
        a.capital,
      )
    if (defender.active)
      s.pacts[pair(a.id, b.id)] = { kind: 'peace', until: month(s) + 48 }
  }
}
function autonomous(s, ctx) {
  const d = ctx.data
  for (const r of live(s)) {
    const ps = lands(s, r)
    if (month(s) % 12 === 0) {
      r.king.age++
      r.heir.age++
      if (
        (r.king.age > 52 && roll(s) < (r.king.age - 52) * 0.009) ||
        r.king.age >= 90
      )
        succession(s, ctx, r)
      for (const p of ps)
        if (++p.duke.age > 67 && roll(s) < 0.22) replaceDuke(s, ctx, p, true)
      const adjacent = borders(s, d, r).filter(
        (b) => !pact(s, r.id, b.id) && !warOf(s, b.id),
      )
      if (!warOf(s, r.id) && adjacent.length) {
        const target = pick(s, adjacent)
        if (
          roll(s) < attribute(r, d)[3] &&
          r.army > target.army * 0.58 &&
          relation(s, r, target) < 25
        )
          diplomacy(s, ctx, r, target, 'war')
        else if (roll(s) < 0.08 && relation(s, r, target) > 5)
          diplomacy(s, ctx, r, target, 'ally')
      }
      if (roll(s) < 0.14) {
        r.policy = r.shortage
          ? 'support'
          : warOf(s, r.id)
            ? 'levy'
            : r.king.trait === 'Миротворец'
              ? 'trade'
              : pick(s, Object.keys(d.rules.policies))
        r.tax = r.gold < 80 ? 2 : r.nobles < 40 ? 0 : 1
        note(
          s,
          ctx,
          'court',
          r.name +
            ' · Совет утвердил курс «' +
            d.rules.policies[r.policy] +
            '».',
          r.capital,
        )
      }
    }
    if (month(s) % 6 === 0 && roll(s) < 0.39 && r.gold > 135) {
      const p = pick(
        s,
        ps.filter((p) => !p.build),
      )
      if (!p) continue
      const choices = [
        ...(r.food < r.total / 1500 ? ['farm', 'well'] : []),
        ...(p.pop > 24000 && roll(s) < 0.24 ? ['city'] : []),
        pick(s, Object.keys(d.rules.buildings)),
        'market',
        'quarry',
        'saw',
        'farm',
        'well',
        'walls',
        'port',
        'temple',
        'city',
      ]
      const k = choices.find((k) => !obstacle(p, r, k, d))
      if (k) ctx.issueCommand({ type: 'build', key: k, id: p.id, actor: r.id })
    }
  }
}
function simulate(s, ctx) {
  if (s.tick % 30) return
  economy(s, ctx)
  conflict(s, ctx)
  politics(s, ctx)
  councils(s, ctx)
  if (month(s) % 3 === 0) {
    society(s, ctx)
    migration(s, ctx)
  } else for (const p of s.provinces) p.migration = 0
  autonomous(s, ctx)
  if (roll(s) < 0.29) {
    const p = pick(s, s.provinces),
      h = ctx.data.geo.regions[p.id]
    if (!p.crisis)
      calamity(
        s,
        ctx,
        p,
        pick(s, [
          'plague',
          'drought',
          'bounty',
          ...(h.river ? ['flood'] : []),
          ...(p.forest > 35 ? ['fire'] : []),
          ...(h.alt > 25 ? ['quake'] : []),
        ]),
      )
  }
  if (month(s) % 12 === 0 && s.faiths.length < 42 && roll(s) < 0.16) {
    const p = pick(
      s,
      s.provinces.filter((p) => p.unrest > 25 || p.temple),
    )
    if (p) religion(s, ctx, p, '', Math.floor(roll(s) * 4))
  }
  if (month(s) % 12 === 0) {
    s.history.push({
      year: year(s),
      pop: live(s).reduce((n, r) => n + r.total, 0),
      n: live(s).length,
      w: s.wars.length,
      faiths: new Set(s.provinces.map((p) => p.faith)).size,
    })
    if (s.history.length > 500) s.history.shift()
  }
  if (s.log.length > 1500) s.log.splice(0, 500)
}
export const atlasSystems = [simulate]
export const runWorld = (s, d) => engine(s, atlasSystems, atlasCommands, d)

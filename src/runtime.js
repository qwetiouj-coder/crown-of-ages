const $ = id => document.getElementById(id),
  c = $('map'),
  ctx = c.getContext('2d'),
  src = ASSETS,
  A = {},
  F = Math.floor,
  R = Math.round,
  min = Math.min,
  max = Math.max,
  abs = Math.abs,
  rand = n => F((g?.seed ? (g.seed = g.seed * 16807 % 2147483647) / 2147483647 : Math.random()) * n),
  clamp = (n, a, b) => max(a, min(n, b)),
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  near = (a, list) => list.reduce((v, b) => !v || dist(a, b) < dist(a, v) ? b : v, null);
let g,
  paused = true,
  place = '',
  aim = null,
  keys = {},
  stick = null,
  hold = false,
  walk = null,
  zoom = 1,
  tx,
  ty,
  scale,
  fx = [],
  note = '',
  until = 0,
  grid = [],
  clock = 0,
  marks = [],
  lastUI = '',
  pointer = {},
  pinch = null;
const hero = () => g.h,
  base = () => g.b[0],
  find = k => g.b.find(b => b.k === k),
  obj = id => [...g.b, ...g.p].find(b => b.id === id),
  fight = () => g.e.length + g.q.length > 0,
  entry = b => ({
    x: b.l + Math.ceil(b.w / 2) - .5,
    y: b.t + b.d + .5
  }),
  natural = b => ['rock', 'wood'].includes(b.k),
  living = () => [...g.p.filter(p => !p.hidden && p.hp > 0), ...(g.h.hp > 0 ? [g.h] : [])],
  cap = () => g.b.reduce((n, b) => n + (b.k === 'home' ? b.lv : 0), 0);

function add(k, l, t) {
  let [, w, d, hp] = defs[k],
    b = {
      k,
      l,
      t,
      w,
      d,
      hp,
      m: hp,
      x: l + w / 2,
      y: t + d / 2,
      id: ++g.id,
      lv: 1,
      hit: -10
    };
  b.spent = defs[k][4].slice();
  g.b.push(b);
  return b;
}

function worker(j, a) {
  let hp = j === 4 ? 50 : 60,
    p = {
      j,
      id: ++g.id,
      name: a?.name || names[g.count++ % names.length],
      x: a?.x ?? 24.5,
      y: a?.y ?? 17.5,
      hp,
      m: hp,
      skill: a?.skill || ratings(j),
      cycle: 0,
      cd: 0
    };
  p.rank=a?.rank||0;
  p.talent=a?.talent||0;
  if(p.talent===3) p.hp=p.m+=20;
  g.p.push(p);
  return p;
}

function start() {
  g = {
    ...runDefaults(),
    levels: {
      ...profile.levels
    },
    cleared: 0,
    id: 0,
    count: 0,
    r: [...RULES.startStock],
    h: {
      x: 24.5,
      y: 18.5,
      hp: 100,
      m: 100,
      cd: 0,
      dead: 0,
      safe: 0
    },
    p: [],
    b: [],
    e: [],
    q: [],
    time: 0,
    wave: 0,
    timer: RULES.firstWave,
    spawn: 0,
    speed: 1,
    side: [rand(4)],
    skill: Array(24).fill(0),
    slots: [],
    forest: {},
    open: {},
    balls: [],
    columns: [],
    uid: 0,
    cool: Array(24).fill(0),
    buys: 0,
    visit: 50,
    events: [],
    buff: [0, 0, 0],
    kills: 0,
    last: -20
  };
  g.h.hp = g.h.m = 100 + bonus('hp');
  add('base', 23, 14);
  base().m += bonus('tent');
  base().hp = base().m;
  add('farm', 17, 10);
  add('home', 18, 18);
  add('home', 21, 19);
  add('home', 27, 18);
  add('gem', 28, 12);
  add('wood', 15, 8);
  add('rock', 30, 8);
  for (let i = 0; i < 3; i++) {
    let p = worker(i);
    Object.assign(p, entry(find(types[i])));
    p.site = find(types[i]).id;
    p.home = g.b[i + 2].id;
  }
  if(bonus('settler')) add('home',29,20);
  reset();
}

function reset() {
  preferred = focusObj = null;
  zoom = 1;
  lastUI = '';
  until = 0;
  acc = 0;
  paused = true;
  place = '';
  walk = null;
  fx = [];
  note = '';
  $('modal').hidden = true;
  gridSet();
  hud();
  save();
}

function pause() {
  paused = true;
  keys = {};
  stick = aim = null;
  hold = false;
  pointer = {};
  pinch = null;
  $('joy').hidden = true;
  save();
  hud();
}

function toggle() {
  if (g.end) return result();
  if (!$('modal').hidden) return closeMenu();
  if (place) {
    place = '';
    hud();
    return;
  }
  if (paused) {
    if (innerWidth < innerHeight) return;
    paused = false;
    g.started = true;
    note = '';
    hud();
  } else pause();
}

function msg(s) {
  note = s;
  until = performance.now() + 2600;
  hud();
}
let screenMode = 'title',
  offers = [],
  saved = null;

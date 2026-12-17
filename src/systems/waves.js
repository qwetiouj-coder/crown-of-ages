function wave() {
  let n = ++g.wave,
    N = 4 + n * 2,
    k = n < 5 ? n - 1 : rand(4);
  if (k === g.prev && k === g.prev2) k = (k + 1) % 4;
  g.prev2 = g.prev;
  g.prev = k;
  let pool = [0, 1, 2, 3].filter(i => i < min(n, 4) && i !== k),
    arr = [],
    count = n === 1 ? N : Math.ceil(N * (n < 5 ? .4 : .5));
  for (let i = 0; i < N; i++) arr.push(i < count ? k : pool[(i - count) % pool.length]);
  for (let i = N - 1; i; i--) {
    let j = rand(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (n === RULES.maxWave) arr.unshift(4);
  arr.forEach((v, i) => g.q.push({
    v,
    n,
    dir: g.side[i % g.side.length],
    early: g.early,
    elite: n >= 8 && i === 1
  }));
  g.last = g.time;
  g.early = false;
  g.timer = RULES.rest;
  g.side = [];
  while (g.side.length < (n >= 7 ? 4 : n >= 3 ? 2 : 1)) {
    let v = rand(4);
    if (!g.side.includes(v)) g.side.push(v);
  }
  if (n === 6) {
    g.pending = 4;
    if (!g.guest) invite(g.pending);
  }
  tone(145);
}

function spawn() {
  let {
      v,
      n,
      dir,
      early,
      elite
    } = g.q.shift(),
    hp = v === 4 ? 900 : Math.ceil(stats[v][0] * (1 + .1 * (n - 1)) * (elite ? 1.6 : 1)),
    x = dir === 1 ? 47 : dir === 3 ? 0 : rand(48),
    y = dir === 0 ? 0 : dir === 2 ? 31 : rand(32);
  g.e.push({
    uid: ++g.uid,
    n,
    v,
    x: x + .5,
    y: y + .5,
    hp,
    m: hp,
    cd: 0,
    special: 8,
    mul: v === 4 ? 1 : (1 + .06 * (n - 1)) * (elite ? 1.2 : 1),
    reward: (v === 4 ? 30 : elite ? 5 : 2) * (early ? 1.25 : 1),
    elite,
    shield: elite ? hp * .3 : 0
  });
}

function early() {
  if (!fight() && g.timer > RULES.warning && g.time - g.last >= 10 && g.wave < RULES.maxWave) {
    g.timer = RULES.warning;
    g.early = true;
    closeMenu();
    if (paused) toggle();
  }
}

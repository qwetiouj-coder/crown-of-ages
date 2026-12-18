function allowed(k, x, y) {
  let [, w, d] = defs[k];
  for (let i = x; i < x + w; i++) for (let j = y; j < y + d; j++) if (!zone(i, j) || treeAt(i, j) || block(i, j) || i >= 22 && i <= 26 && j >= 13 && j <= 17) return false;
  let b = {
    l: x,
    t: y,
    w,
    d,
    x: x + w / 2,
    y: y + d / 2,
    k
  };
  return ![g.h, ...g.p, ...(g.guest ? [g.guest] : [])].some(a => gap(a, b) === 0) && !g.e.some(e => gap(e, b) <= 2);
}

function construct(x, y) {
  let k = place;
  if(!defs[k] || k==='altar' && g.elements.length>1 || base().lv<defs[k][5] || ['med','fire','altar','forge','gem'].includes(k)&&find(k) || k==='cannon'&&g.b.filter(b=>b.k===k).length>=3) return;
  if (!allowed(k, x, y)) return msg('Здесь строить нельзя');
  let b = add(k, x, y);
  gridSet();
  if (!route(entry(base()), g.h) || g.guest && !route(entry(base()), g.guest) || g.b.some(a => a.w > 1 || a.k === 'gem' ? block(entry(a).x, entry(a).y) || !route(entry(base()), entry(a)) : false) || !pay(defs[k][4])) {
    g.b.pop();
    gridSet();
    return msg('Оставьте свободный проход');
  }
  assign();
  if (!['wall', 'stone'].includes(k) || !can(defs[k][4])) place = '';
  tone(420);
  msg('Построено · ' + defs[k][0]);
  save();
}

function upgrade(b) {
  let i = b.lv - 1;
  if (b.k === 'base') return [[[0, 40, 0, 30], 500], [[0, 80, 40], 800], [[0, 120, 80, 100], 1200]][i];
  if (b.k === 'home' && base().lv > b.lv) return [[[0, 25], 120], [[0, 30, 30], 250], [[0, 0, 60, 60], 450]][i];
  if (b.k === 'med' && base().lv >= 3 && i === 0) return [[0, 30, 30, 30], 300];
  if (plus.includes(b.k) && base().lv >= 4 && !i) return [[0, 30, 25, 20], 280];
}

function repair(b) {
  return ['farm', 'wall', 'fire', 'mill'].includes(b.k) || b.k === 'home' && b.lv <= 2 ? [0, 2] : [0, 0, 2];
}

function demolish(id) {
  let b = obj(id);
  b.spent.forEach((v, i) => g.r[i] += F(F(v / 2) * b.hp / b.m));
  g.b = g.b.filter(a => a !== b);
  gridSet();
  assign();
  closeMenu();
}

function improve(id) {
  let b = obj(id),
    [cost, m] = upgrade(b);
  if (pay(cost)) {
    cost.forEach((v, i) => b.spent[i] = (b.spent[i] || 0) + v);
    if (b.k === 'base') m += bonus('tent');
    b.hp *= m / b.m;
    b.m = m;
    b.lv++;
  }
  save();
  info(id);
}

function fix(id) {
  let b = obj(id);
  if (pay(repair(b))) b.hp = min(b.m, b.hp + 50);
  save();
  info(id);
}

function visibleTree(a) {
  return a.x >= 1 && a.y >= 1 && a.x < 47 && a.y < 31 && !grid[cell(a)];
}

function timber(p) {
  let i = p.tree;
  if (i != null && trees[i] && visibleTree(trees[i]) && !g.forest[i]?.cut && p.stand && !block(p.stand.x, p.stand.y)) return p.stand;
  p.tree = null;
  p.stand = null;
  p.next = null;
  let candidates = trees.filter(t => visibleTree(t) && !g.forest[t.id]?.cut && !g.p.some(n => n !== p && n.j === 1 && n.tree === t.id)).sort((a, b) => dist(p, a) - dist(p, b));
  for (let t of candidates) {
    let x = F(t.x) + .5,
      y = F(t.y) + .5;
    for (let q of [{
      x,
      y: y + 1
    }, {
      x: x + 1,
      y
    }, {
      x: x - 1,
      y
    }, {
      x: Math.ceil(t.x) - .5,
      y: F(t.y + .45) + .5
    }].sort((a, b) => abs(dist(a, t) - 1) - abs(dist(b, t) - 1))) if (!block(q.x, q.y) && route(p, q)) {
      p.tree = t.id;
      p.stand = q;
      return q;
    }
  }
  return null;
}

function chop(p) {
  let i = p.tree,
    a = trees[i],
    f = g.forest[i] ??= {
      hits: 0
    };
  p.swing = g.time + .32;
  p.flip = a.x < p.x;
  f.shake = g.time + .28;
  f.hits++;
  for (let n = 0; n < 12; n++) fx.push({
    x: a.x,
    y: a.y,
    t: .5,
    vx: rand(59) - 29,
    vy: rand(26) + 15,
    chip: true,
    color: ['#e69b4c', '#ffe094', '#975031'][n % 3]
  });
  if (f.hits >= 4) {
    f.cut = true;
    clearLot(a);
    p.tree = null;
    p.stand = null;
    p.next = null;
  }
}

function aliveTree(t) {
  return t && !g.forest[t.id]?.cut && visibleTree(t);
}

function treeAt(x, y) {
  let a = treeCells.get(F(x) + 48 * F(y));
  return a?.find(aliveTree);
}

function zone(x, y) {
  return x >= 1 && y >= 1 && x < 47 && y < 31 && (x >= 14 && x < 34 && y >= 8 && y < 24 || g.open[x + y * 48]);
}

function clearLot(t) {
  let x = clamp(F(t.x) - (t.x < 24 ? 0 : 1), 1, 45),
    y = clamp(F(t.y) - (t.y < 16 ? 0 : 1), 1, 29);
  for (let i = x; i < x + 2; i++) for (let j = y; j < y + 2; j++) g.open[i + j * 48] = true;
  pop(t, 'Земля открыта', '#fff7ad');
}

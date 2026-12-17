function gridSet() {
  for(const a of [g.h,...g.e,...g.p]) a.next=null;
  grid = Array(1536).fill(null);
  for (let b of g.b) for (let y = b.t; y < b.t + b.d; y++) for (let x = b.l; x < b.l + b.w; x++) grid[x + y * 48] = b;
}
const cell = p => F(p.y) * 48 + F(p.x),
  block = (x, y) => x < 0 || y < 0 || x >= 48 || y >= 32 || grid[F(x) + 48 * F(y)],
  gap = (p, b) => b.k ? Math.hypot(max(0, abs(p.x - b.x) - b.w / 2), max(0, abs(p.y - b.y) - b.d / 2)) : dist(p, b);

function route(a, t, breach = false) {
  if(block(t.x,t.y)&&!t.k)return;
  let s = cell(a),
    end = cell(t),
    prev = new Int16Array(1536).fill(-1),
    q = [s];
  prev[s] = s;
  for (let i = 0; i < q.length; i++) {
    let n = q[i];
    if (n === end || t.k && grid[n] === t) {
      while (prev[n] !== s) n = prev[n];
      return {
        x: n % 48 + .5,
        y: F(n / 48) + .5,
        b: grid[n]
      };
    }
    for (let m of [n - 48, n + 48, n - 1, n + 1]) if (prev[m] === -1 && abs(n % 48 - m % 48) <= 1 && (!grid[m] || grid[m] === t || breach && !natural(grid[m]))) {
      prev[m] = n;
      q.push(m);
    }
  }
}

function move(a, t, v) {
  let x = t.x - a.x,
    y = t.y - a.y,
    d = Math.hypot(x, y) || 1,
    z = min(1, v / d);
  if (!block(a.x + x * z, a.y)) a.x += x * z;
  if (!block(a.x, a.y + y * z)) a.y += y * z;
  if(x||y)a.facing=Math.atan2(y,x);
  a.walk = g.time + .13;
  if (abs(x) > .01) a.flip = x < 0;
}

function go(a, t, v) {
  if (!t) return;
  if (!a.next || dist(a, a.next) < .02 || block(a.next.x, a.next.y) || a.goal !== cell(t)) {
    a.goal = cell(t);
    let r = route(a, t);
    a.next = r && !r.b ? {
      x: r.x,
      y: r.y
    } : null;
  }
  if (a.next) move(a, a.next, v);
}

function clearLine(a, t) {
  let n = Math.ceil(dist(a, t) * 5);
  for (let i = 1; i < n; i++) {
    let b = block(a.x + (t.x - a.x) * i / n, a.y + (t.y - a.y) * i / n);
    if (b && b !== t) return false;
  }
  return true;
}

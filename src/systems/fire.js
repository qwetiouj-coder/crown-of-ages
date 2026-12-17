function ignite(e, d) {
  if (e.hp <= 0) return;
  hit(e, d);
  e.burn = 3;
  e.fire = 2 * elementalPower('fire');
}

function orbitPos(h, i, t = 0) {
  let a = (g.orbit.age - t) * 3.5 + i * Math.PI;
  return {
    x: h.x + 1.65 * Math.cos(a),
    y: h.y + 1.65 * Math.sin(a)
  };
}

function autoFire(dt) {
  let h = g.h,
    alive = h.hp > 0,
    damage = i => elementalPower('fire') * (.75 + g.skill[i] * .25);
  if (alive) {
    if (active(0) && !g.cool[0]) {
      g.cool[0] = 4;
      g.orbit = {
        age: 0
      };
    }
    if (g.orbit) {
      for (let i = 0; i < 2; i++) {
        let p = orbitPos(h, i);
        for (let e of g.e) if (e.hp > 0 && dist(e, p) < .7 && (e.orbHit ?? 0) <= g.time) {
          ignite(e, 14 * damage(0));
          e.orbHit = g.time + .48;
        }
      }
      g.orbit.age += dt;
      if (g.orbit.age >= 3 - 1e-8) g.orbit = null;
    }
    for (let k of [1, 2]) if (active(k) && !g.cool[k]) {
      let a = near(h, g.e.filter(e => e.hp > 0 && dist(h, e) <= 8));
      if (!a) continue;
      g.cool[k] = cd[k];
      let d = dist(h, a);
      if (k === 1) g.balls.push({
        x: h.x,
        y: h.y,
        vx: d ? (a.x - h.x) / d : 1,
        vy: d ? (a.y - h.y) / d : 0,
        life: 1,
        damage: 23 * damage(k),
        ids: []
      });else {
        g.columns.push({
          x: a.x,
          y: a.y,
          age: 0
        });
        for (let e of g.e) if (dist(a, e) <= 2) ignite(e, 24 * damage(k));
      }
    }
    if (active(3)) for (let e of g.e) if (dist(h, e) <= 2.65) ignite(e, 5 * damage(3) * dt);
  }
  g.balls = g.balls.filter(b => {
    b.x += b.vx * 12 * dt;
    b.y += b.vy * 12 * dt;
    for (let e of g.e) if (e.hp > 0 && !b.ids.includes(e.uid) && dist(b, e) < .78) {
      b.ids.push(e.uid);
      ignite(e, b.damage);
      if(active(21)) mend(e,1.5,8);
    }
    return (b.life -= dt) > 1e-8;
  });
  g.columns = g.columns.filter(o => (o.age += dt) < .65);
}

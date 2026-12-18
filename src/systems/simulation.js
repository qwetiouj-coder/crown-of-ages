function walkSpeed(h){
  return 3*(1+bonus('speed')+gearValue(3)/100+(h.wind>g.time?(rankOf(10)>=4?.35:.25):0)+.08*g.buff[2])*(h.slow ? .8 : 1);
}
function step(dt) {
  let h = g.h;
  g.time += dt;
  let battle = fight();
  if (h.hp > 0) h.hp = min(h.m, h.hp + bonus('regen') * dt);
  if (!battle && g.wave < RULES.maxWave && (g.timer -= dt) <= 1e-8) wave();
  if ((g.spawn -= dt) <= 1e-8 && g.q.length && g.e.length < 80) {
    spawn();
    g.spawn = .25;
  }
  economy(dt);
  g.cool = g.cool.map(x => x <= dt + 1e-8 ? 0 : x - dt);
  for (let key of ['safe', 'slow']) h[key] = max(0, (h[key] || 0) - dt);
  if (h.hp <= 0) {
    if ((h.dead -= dt) <= 1e-8) {
      Object.assign(h, entry(base()));
      h.dead = 0;
      h.hp = h.m;
      h.safe = 2;
      h.next = null;
    }
  } else {
    let x = +(keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0) + (stick?.x || 0),
      y = +(keys.KeyS || keys.ArrowDown || 0) - (keys.KeyW || keys.ArrowUp || 0) + (stick?.y || 0),
      v = dt * walkSpeed(h);
    if (x || y) {
      preferred = null;
      move(h, {
        x: h.x + x,
        y: h.y + y
      }, v);
      walk = null;
      hold = false;
      h.next = null;
    } else if (walk) {
      if (dist(h, walk) < .1) walk = null;else go(h, walk, v);
    }
    let b = hold ? resource() : null;
    if (b && hold && !fight() && !walk) {
      g.collect = (g.collect || 0) + dt;
      if (g.collect >= 3 - 1e-8) {
        let j = b.v != null ? 1 : types.indexOf(b.k),
          n = [6, 4, 3][j] + income(j);
        if (b.v != null) {
          h.tree = b.id;
          chop(h);
          if (g.forest[b.id].cut) hold = false;
        }
        g.r[j] += n;
        pop(h, '+' + n, '#fff');
        g.collect = 0;
      }
    } else g.collect = 0;
    attack(h, dt);
  }
  autoFire(dt);
  spells(dt);
  defenses(dt);
  for (let p of g.p) if (p.j === 4 && !p.hidden) attack(p, dt);
  for (let e of g.e) if (e.hp > 0) enemy(e, dt);
  g.events = g.events.filter(o => {
    if (o.boss && !g.e.some(e => (e.uid===o.boss || o.boss===true&&e.v===4) && e.hp > 0)) return false;
    if ((o.t -= dt) > 0) return true;
    if(o.cone){breath(o,dt);return o.life>0;}
    let list = [...living(),...g.allies, ...g.b.filter(b => !natural(b))].filter(a => gap(o, a) <= o.r);
    for (let a of list) hit(a, o.damage||25,g.e.find(e=>e.uid===o.boss));
    fx.push({
      ...o,
      t: .3,
      color: o.boss || o.k === 3 ? '#fa8038' : '#85ffff'
    });
    return false;
  });
  g.e = g.e.filter(e => {
    if (e.hp > 0) return true;
    if(e.hex===5&&e.cursed>g.time){
      const t=near(e,targetsAt(e,2).filter(u=>!(u.cursed>g.time)));
      if(t){t.hex=5;t.cursed=g.time+3;spellFlash('curse',t,23,.4,-15);}
    }
    if(e.trait===2)g.events.push({x:e.x,y:e.y,t:1,r:1.5,damage:15*e.mul});
    if(isBoss(e.v)){g.bossKills++;loot(true);}
    g.kills++;
    g.r[4] += e.reward + income(4);
    pop(e, '+' + (e.reward + income(4)), '#b4ffff');
    return false;
  });
  if (base().hp <= 0) {
    return finishRun('Деревня пала');
  }
  if (g.b.some(b => b.hp <= 0)) {
    msg('Разрушено · '+g.b.filter(b=>b.hp<=0).map(b=>defs[b.k][0]).join(', '));
    g.b = g.b.filter(b => b.hp > 0);
    gridSet();
  }
  g.lost+=g.p.filter(p=>p.hp<=0).length;
  g.p = g.p.filter(p => p.hp > 0);
  if (g.wave >= 3 && !g.traded && !g.e.some(e => e.n === 3) && !g.q.some(e => e.n === 3)) traderArrives();
  if (battle && !fight()) {
    g.cleared = g.wave;
    g.timer = RULES.rest;
    g.last = g.time;
    msg('Волна отражена · отдых ' + RULES.rest + ' с');
    tone(700);
    g.r[3]+=g.wave<=3?10:5;
    if (g.wave < RULES.maxWave) save();
  }
  if (g.wave === RULES.maxWave && !fight()) {
    finishRun('Деревня спасена!');
  }
  if(fx.length>180)fx.splice(0,fx.length-180);
  if (!g.end && walk && g.guest && preferred===g.guest && inReach(g.guest) && $('modal').hidden) guest();
  fx = fx.filter(f => (f.t -= dt) > 0);
}

function resource() {
  if (g.h.hp <= 0 || fight()) return null;
  let a = nearestObject();
  return a && (a.v != null || types.includes(a.k)) ? a : null;
}

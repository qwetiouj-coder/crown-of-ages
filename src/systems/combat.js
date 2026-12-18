function pop(a, str, color) {
  fx.push({
    x: a.x,
    y: a.y - 1,
    str,
    color,
    t: .8
  });
}

function hit(a, d, attacker) {
  if(a===g.h&&a.water>g.time){
    if(attacker?.v!=null&&rankOf(7)>=2)hit(attacker,5*elementalPower('water'));
    return;
  }
  if (a.hp <= 0 || a.safe > 0) return;
  if(a.cursed>g.time)d*=a.hex?1.25:1.2;
  if (a === g.h) d *= 1 - bonus('armor');
  if (g.easy && a.v == null) d *= .35;
  if (a.shield) {
    let s = min(d, a.shield);
    a.shield -= s;
    if(!a.shield)releaseWard(a);
    d -= s;
  }
  a.hp -= d;
  a.hit = g.time;
  if (d > 2) pop(a, '−' + R(d), '#ffdfad');
  if (a === g.h) {
    hold = false;
    if (a.hp <= 0) {
      g.deaths++;
      a.dead = 3;
      g.orbit = null;
      g.r[4] -= F(g.r[4] / 10);
      walk = null;
    }
  }
}

function bolt(a, b, d, color, styleKey) {
  if(styleKey==='lightning')spellFlash('zap',b,22,.3,-8);
  if(styleKey==='bolt'||styleKey==='orb')spellFlash('impact',b,18,.35,-8);
  fx.push({
    x: a.x,
    y: a.y - .6,
    X: b.x,
    Y: b.y - .55,
    color,
    styleKey,t: .19
  });
  hit(b, d, a);
}

function attack(a, dt) {
  a.cd -= dt;
  if (a.cd > 0) return;
  const weapon=weaponStats();
  let b = near(a, g.e.filter(e => e.hp > 0 && dist(a, e) <= (a === g.h ? weapon[2] : RULES.mage.range) && clearLine(a, e)));
  if (!b) return;
  let player = a === g.h;
  if(player){
    strike(a,b,weapon);
    a.cd=weapon[1];
    return;
  }
  bolt(a,b,a.skill[4]+bonus('mage'),'#89ffff');
  a.cd=RULES.mage.cooldown;
}

function enemy(e, dt) {
  let [hp, speed, d, rate, r] = stats[e.v];
  e.cd -= dt;
  e.special -= dt;
  d *= e.mul;
  if(e.trait===1)speed*=1.25;
  if(e.chill>g.time)speed*=.6;
  else if(e.damp>g.time)speed*=.7;
  else if(e.heavy>g.time)speed*=.8;
  if(e.trait===3 && (e.healAt||0)<=g.time){
    const ally=near(e,g.e.filter(u=>u!==e&&u.hp>0&&u.hp<u.m&&dist(e,u)<=3));
    if(ally)ally.hp=min(ally.m,ally.hp+ally.m*.05);
    e.healAt=g.time+5;
  }
  if (e.temp > 0 && (e.temp -= dt) <= 0) e.shield = 0;
  if (e.burn > 0) {
    e.burn -= dt;
    hit(e, e.fire * dt);
    if (e.hp <= 0) return;
  }
  if(e.stun>g.time)return;
  bossCast(e,dt);
  if (e.v === 3 && e.special <= 0) {
    let a = near(e, g.e.filter(b => b !== e && dist(b, e) <= 4));
    if (a) {
      a.shield = max(a.shield, a.m * .2);
      a.temp = 5;
      e.special = 8;
    }
  }
  if (e.v === 4 && e.special <= 0) {
    g.events.push({
      x: e.x,
      y: e.y,
      t: 1.2,
      r: 2,
      boss: e.uid
    });
    e.special = 8;
  }
  let a = priority(e);
  if (!a) return;
  let ok = gap(e, a) <= r && clearLine(e, a);
  if (!ok) {
    if (!e.next || dist(e, e.next) < .02 || block(e.next.x, e.next.y) || e.goal !== cell(a)) {
      let t = route(e, a) || route(e, a, true);
      e.goal = cell(a);
      e.next = t ? {
        x: t.x,
        y: t.y
      } : null;
    }
    if (!e.next) return;
    let obstacle = block(e.next.x, e.next.y);
    if (obstacle) {
      a = obstacle;
      ok = gap(e, a) <= r;
    }
    if (!ok) {
      move(e, e.next, dt * speed);
      return;
    }
  }
  if (e.cd <= 0) {
    bolt(e, a, d * (a.k ? e.v === 1 ? 3 : isBoss(e.v) ? 2 : 1 : 1), '#ff8065');
    e.cd = rate;
    if (e.v === 3) a.slow = 2;
  }
}

function power() {
  return (1 + gearValue(2)/100 + .1 * g.buff[0] + (g.charm ? .25 : 0)) * (g.easy ? 3 : 1);
}

function priority(e) {
  const summon=near(e,g.allies.filter(a=>a.hp>0&&dist(e,a)<3));
  if(summon)return summon;
  if(e.v===1&&g.h.hp>0&&dist(e,g.h)<4)return g.h;
  if(e.v===1||e.v===9)return near(e,g.b.filter(b=>!natural(b)&&b.hp>0))||base();
  if(e.v===0||e.v===8){
    const victim=near(e,g.p.filter(p=>p.hp>0&&!p.hidden&&dist(e,p)<6));
    if(victim)return victim;
  }
  return g.h.hp > 0 ? g.h : near(e, g.b.filter(b => b !== base() && !natural(b) && b.hp > 0)) || base();
}

function guardVillage(p, dt) {
  p.hidden = false;
  const cfg = RULES.mage;
  const enemy = near(p, g.e.filter(e => e.hp > 0 && (dist(e, p) <= cfg.pursuit || dist(e, base()) <= cfg.pursuit)));
  p.state = enemy ? 'В бою' : 'Охрана';
  if (enemy && dist(p, enemy) <= cfg.range && clearLine(p, enemy)) {
    p.next = null;
    p.flip = enemy.x < p.x;
    return;
  }
  const stand = {
    x: 22.5 + p.id % 2 * 4,
    y: 17.5
  };
  const target = enemy ? {
    x: F(enemy.x) + .5,
    y: F(enemy.y) + .5
  } : stand;
  if (dist(p, target) > .08) go(p, target, dt * cfg.speed);
}

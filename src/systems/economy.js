function assign() {
  let homes = g.b.filter(b => b.k === 'home');
  for (let p of g.p) {
    if (!obj(p.home)) p.home = homes.find(b => g.p.filter(n => n.home === b.id).length < b.lv)?.id;
    if (p.j < 3 && !obj(p.site)) p.site = g.b.find(b => [types[p.j], plus[p.j]].includes(b.k) && g.p.filter(n => n.site === b.id).length < (natural(b) ? 2 : 3))?.id;
  }
}

function invite(j) {
  g.guest = newFace(j);
  const a=g.guest,r=rand(100);
  a.rank=r<5?2:r<30?1:0;
  if(j<3){
    a.skill.fill(0);
    const pool=[0,1,2].filter(v=>v!==j);
    a.skill[j]=1+rand(5)+a.rank*2;
    for(let i=rand(3);i>0;i--) a.skill[pool.splice(rand(pool.length),1)[0]]=1+rand(5)+a.rank*2;
  }else a.skill[j]+=a.rank*2;
  a.talent=a.rank===2||a.rank===1&&!rand(4)?1+rand(3):0;
  arrivalPos(g.guest);
  g.visit = 50;
  msg('У входа ждёт ' + g.guest.name);
}

function economy(dt) {
  let cover = fight() || g.wave < RULES.maxWave && g.timer <= RULES.warning;
  assign();
  let med = find('med'),
    beds = med && !cover ? g.p.filter(p => p.hp < p.m).sort((a, b) => a.hp / a.m - b.hp / b.m).slice(0, med.lv * 2) : [];
  for (let p of g.p) {
    let home = obj(p.home),
      site = obj(p.site),
      heal = beds.includes(p),
      hide = cover && home && p.j !== 4,
      work = home && (p.j === 3 ? home : site),
      target = hide ? home : heal ? med : work || base(),
      t = entry(target);
    if (p.j === 1 && work && !hide && !heal) {
      t = timber(p);
      if (!t) {
        p.hidden = false;
        p.state = 'Ищет дерево';
        continue;
      }
    }
    if (p.j === 4 && !heal) {
      guardVillage(p, dt);
      continue;
    }
    p.hidden = false;
    p.state = 'В пути';
    if (dist(p, t) > .06) {
      go(p, t, dt * 2.5);
      continue;
    }
    if (hide || heal) {
      p.hidden = true;
      p.state = hide ? 'В укрытии' : 'Лечение';
      continue;
    }
    p.state = !home ? 'Нет жилья' : p.j === 4 ? 'Охрана' : !work ? 'Нет места' : 'Работает';
    if (!work) continue;
    p.cycle += dt * (p.talent===1?1.2:1) / ((6 - home.lv) * (p.j === 3 ? 2 : 1));
    if (p.cycle >= 1 - 1e-8) {
      p.cycle--;
      if (p.j === 1) chop(p);
      if(p.j===0||p.j===2)p.harvest=g.time+.38;
      if(p.j<3&&dist(p,g.h)<4)tone([550,127,245][p.j],.018);
      let amount = p.j === 3 ? p.skill[3]+3 : p.skill[p.j] + max(0, ...g.b.filter(b => b.k === plus[p.j]).map(b => 2 * b.lv));
      amount += income(p.j);
      if(p.talent===2 && !rand(10)) amount*=2;
      g.r[p.j] += amount;
      pop(p, '+' + amount, '#fff2a1');
    }
  }
  for (let p of beds) if (p.state === 'Лечение') p.hp = min(p.m, p.hp + dt * (med.lv === 1 ? 4 : 6));
  if (!g.guest && (g.visit -= dt) <= 1e-8) invite(g.pending ?? (g.traded && !g.p.some(p => p.j === 3) ? 3 : g.wave >= 6 && !g.p.some(p => p.j === 4) ? 4 : rand(3)));
}

function traderArrives() {
  g.traded = true;
  if (g.guest) g.waiting = g.guest;
  invite(3);
  g.guest.guaranteed = true;
  msg('Торговец ждёт у входа');
}

function nextGuest() {
  g.guest = g.waiting || null;
  g.waiting = null;
  arrivalPos(g.guest);
  preferred = null;
}

function ratings(j) {
  let s = [0, 0, 0, 0, 0];
  s[j] = j === 3 ? 2 : j === 4 ? 6 : 3;
  s[j < 3 ? (j + 1 + rand(2)) % 3 : rand(3)] = 1 + rand(2);
  return s;
}

function newFace(j) {
  return {
    guest: true,
    j,
    role: j,
    name: names[g.count++ % names.length],
    skill: ratings(j),
    x: 25.5,
    y: 21.5
  };
}

function housing() {
  return max(0, cap() - g.p.length);
}

function arrivalPos(a) {
  if (!a) return;
  let spots = [{
    x: 25.5,
    y: 21.5
  }, {
    x: 24.5,
    y: 21.5
  }, {
    x: 23.5,
    y: 21.5
  }, entry(base())];
  let t = spots.find(b => !block(b.x, b.y) && route(entry(base()), b)) || entry(base());
  Object.assign(a, t);
}

function recruit() {
  let a = g.guest;
  if (!a || !housing() || !inReach(a) || !a.skill[a.role] || !pay([hirePrice(a)])) return;
  let p = worker(a.role, a);
  if (g.pending === a.j) g.pending = null;
  nextGuest();
  assign();
  closeMenu();
  msg(p.name + ' · ' + jobs[p.j]);
}

function refuseGuest() {
  if (!g.guest || !inReach(g.guest)) return;
  nextGuest();
  closeMenu();
  msg('Гость ушёл');
}

function change(id, j) {
  let p = obj(id);
  if (!p?.skill[j] || p.j === j) return;
  p.tree = p.stand = p.next = null;
  p.j = j;
  p.cycle = 0;
  p.site = null;
  p.state = 'В пути';
  p.m = (j === 4 ? 50 : 60)+(p.talent===3?20:0);
  p.hp = min(p.hp, p.m);
  assign();
  people();
}

let focusObj = null,
  preferred = null,
  treeCells = new Map();

function inReach(a) {
  return !!a && g.h.hp > 0 && !a.hidden && gap(g.h, a) <= (a.k ? 1.4 : 1.85);
}

function nearestObject() {
  if (place || g.h.hp <= 0) return null;
  let opts = [...g.p, ...g.b];
  if (g.guest) opts.unshift(g.guest);
  for (let y = F(g.h.y) - 2; y <= F(g.h.y) + 2; y++) for (let x = F(g.h.x) - 2; x <= F(g.h.x) + 2; x++) {
    let t = treeAt(x, y);
    if (t) opts.push(t);
  }
  if (preferred && opts.includes(preferred) && inReach(preferred)) return preferred;
  if (g.guest && inReach(g.guest)) return g.guest;
  let best = null,
    v = Infinity;
  for (let a of opts) if (inReach(a)) {
    let n = gap(g.h, a) + (a.k ? .25 : 0);
    if (n < v) {
      v = n;
      best = a;
    }
  }
  return best;
}

function approach(a) {
  if (!a || g.h.hp <= 0) return;
  preferred = a;
  let cells = [];
  for (let y = F(a.y) - 4; y <= F(a.y) + 4; y++) for (let x = F(a.x) - 4; x <= F(a.x) + 4; x++) {
    let q = {
      x: x + .5,
      y: y + .5
    };
    if (!block(q.x, q.y) && gap(q, a) <= 1.32 && gap(q, a) > .25) cells.push(q);
  }
  let score = q => dist(g.h, q) + (a.guest && q.y < a.y ? 4 : 0);
  walk = cells.sort((a, b) => score(a) - score(b)).find(q => route(g.h, q));
  g.h.next = null;
  if (!walk) return msg('Нет прохода');
  if (paused) msg('Нажмите «Продолжить», чтобы подойти');
}

function interact(a) {
  if (!a) return;
  if (a.guest) return callGuest();
  if (!inReach(a)) return approach(a);
  preferred = a;
  walk = null;
  if(a.k==='gem'&&crystalReady())return openCrystal();
  if (a.v != null) return msg('Удерживайте «Рубить» · ' + (4 - (g.forest[a.id]?.hits || 0)) + ' уд.');
  info(a.id);
}

function build() {
  let s = '<div class="blueprints">';
  for (let k in defs) {
    let [name, w, d, hp, cost, lv, icon] = defs[k];
    if (k==='altar' && g.elements.length>1 || k === 'cannon' && g.b.filter(b=>b.k===k).length>=3 || !cost.length || ['med', 'fire', 'gem', 'altar','forge'].includes(k) && find(k)) continue;
    let lock = base().lv < lv;
    const preview=icon||k;
    s+=btn('<b>'+name+'</b>'+img(preview)+'<span>'+price(cost)+'</span>'+
      (lock?'<em>'+img('lock')+' '+lv+'</em>':''),"plan('"+k+"')",'',lock||!can(cost),'blueprint');
  }
  menu('Строительство',s+'</div>');
  $('panel').className='construction';
}

function plan(k) {
  place = k;
  note = '';
  pause();
  closeMenu();
}

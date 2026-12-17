function flames() {
  let h = g.h,
    x = h.x * 16,
    y = h.y * 16;
  if (h.hp > 0 && active(3)) {
    let gradient = C.createRadialGradient(x, y, 6, x, y, 43);
    gradient.addColorStop(0, '#ffb53709');
    gradient.addColorStop(1, '#ff641c55');
    C.fillStyle = gradient;
    C.beginPath();
    C.arc(x, y, 42, 0, 7);
    C.fill();
    ring(x, y, 42, '#ffac49c2');
    for (let i = 0; i < 38; i++) {
      let t = g.time * 1.6 + i * 1.618,
        a = i * 2.4 + g.time * .25;
      rect(x + 41 * Math.sin(a), y + 41 * Math.cos(a) - t % 1 * 6, 1, 2, i % 2 ? gold : '#f86c24');
    }
  }
}

function fireFX() {
  function orb(p) {
    let x = R(p.x * 16),
      y = R(p.y * 16 - 7);
    C.drawImage(A.s0, x - 8, y - 9, 16, 16);
  }
  if (g.orbit && g.h.hp > 0) for (let i = 0; i < 2; i++) {
    for (let j = 1; j <= 6; j++) {
      let p = orbitPos(g.h, i, j * .025);
      rect(p.x * 16 - 2, p.y * 16 - 9, 4 - j * .4, 4 - j * .4, j > 3 ? '#fb542f' : '#ffc23c');
    }
    orb(orbitPos(g.h, i));
  }
  for (let b of g.balls) {
    for (let j = 1; j <= 6; j++) rect(b.x * 16 - b.vx * j * 3 - 2, b.y * 16 - b.vy * j * 3 - 9, 5 - j * .6, 5 - j * .6, j > 3 ? '#e3421c' : gold);
    orb(b);
  }
  for (let o of g.columns) {
    let x = o.x * 16,
      y = o.y * 16;
    C.globalAlpha = min(1, (.65 - o.age) * 4);
    ring(x, y, 32, '#ffdb68');
    for (let j = -6; j <= 6; j++) {
      let height = (52 - abs(j) * 4 + 7 * Math.sin(g.time * 26 + j * 7)) * min(1, (o.age + .02) * 7);
      for (let k = 0; k < 3; k++) rect(x + j * 4 - 2, y - height * (1 - k * .26), 5, height * (1 - k * .26) + 3, ['#e64420', '#ff9623', '#ffe78a'][k]);
    }
    for (let j = 0; j < 20; j++) rect(x + Math.sin(j * 23) * 28, y - (j * 37 + o.age * 83) % 65, 2, 3, gold);
    C.globalAlpha = 1;
  }
  for (let e of g.e) if (e.burn > 0 && e.hp > 0) {
    for (let j = 0; j < 4; j++) {
      let t = (g.time * 2 + j * .37) % 1;
      rect(e.x * 16 + 6 * Math.cos(j * 2.4), e.y * 16 - t * 13, 2, 3, t > .4 ? gold : '#ff4720');
    }
  }
  for (let f of fx) if (f.chip) {
    let u = .5 - f.t;
    rect(f.x * 16 + f.vx * u, f.y * 16 - 5 - f.vy * u + 76 * u * u, 2, 2, f.color);
  }
}

function markTarget(a, over) {
  if (!a) return;
  let tree = a.v != null,
    b = !!a.k,
    x = a.x * 16,
    y = a.y * 16,
    w = (a.w || 1) * 16,
    d = (a.d || 1) * 16;
  if (tree) y -= 4;
  if (!over) {
    C.fillStyle = 'rgba(255,255,255,.25)';
    C.fillRect(x - w / 2, y - d / 2, w, d);
    return;
  }
  C.save();
  C.strokeStyle = 'white';
  C.lineWidth = max(.8, 2 / scale);
  C.strokeRect(x - w / 2, y - d / 2, w, d);
  let hh = b ? {
    base: 69,
    home: 50,
    farm: 48,
    wood: 60,
    rock: 37,
    gem: 46,
    wall: 20,
    stone: 20
  }[a.k] || 42 : tree ? 39 : 19;
  let top = y + (b ? d / 2 : 0) - hh - 4 + Math.sin(clock * 4) * 1.2;
  let label = tree ? 'Добыча · дерево' : b ? types.includes(a.k) ? 'Добыча · ' + rn[types.indexOf(a.k)].toLowerCase() : defs[a.k][0] : a.guest ? 'Новый житель · ' + a.name : a.name + ' · ' + jobs[a.j];
  C.resetTransform();
  let X = (x - tx) * scale,
    Y = (top - ty) * scale,
    z = clamp(scale * 2.7, 5, 10);
  C.font = 'bold ' + clamp(R(scale * 5), 13, 18) + 'px Arial';
  C.lineJoin = 'round';
  C.textAlign = 'center';
  C.lineWidth = 3;
  C.strokeStyle = '#233126c9';
  C.fillStyle = 'white';
  let pad = C.measureText(label).width / 2 + 6;
  let xx = clamp(X, pad, c.width - pad);
  if (!b && abs(g.h.x - a.x) < 1.2 && g.h.y < a.y) Y = min(Y, (g.h.y * 16 - 27 - ty) * scale);
  C.strokeText(label, xx, Y - z * 1.6);
  C.fillText(label, xx, Y - z * 1.6);
  C.beginPath();
  C.moveTo(X - z, Y - z);
  C.lineTo(X + z, Y - z);
  C.lineTo(X, Y);
  C.closePath();
  C.stroke();
  C.fill();
  C.restore();
}

function raidEffects(){
  for(const f of g.fields){
    const x=f.x*16,y=f.y*16,r=f.r*16;
    C.beginPath();C.arc(x,y,r,0,Math.PI*2);C.fillStyle=f.color+'33';C.fill();
    ring(x,y,r,f.color);
    if(!prefs.low)for(let k=0;k<12;k++){
      const a=k*2.4+g.time*2;
      rect(x+r*.75*Math.sin(a),y+r*.75*Math.cos(a)-4*Math.sin(k+g.time*6),2,3,f.color);
    }
  }
  for(const o of g.events){
    const angle=o.cone?Math.atan2(o.cone.y-o.y,o.cone.x-o.x):0;
    const spread=o.cone?Math.PI/6:Math.PI;
    C.beginPath();C.moveTo(o.x*16,o.y*16);
    C.arc(o.x*16,o.y*16,o.r*16,angle-spread,angle+spread);C.closePath();
    C.fillStyle=o.t>0?'#dd272753':'#ff9229bf';C.fill();C.strokeStyle='#ff5940';C.stroke();
  }
}

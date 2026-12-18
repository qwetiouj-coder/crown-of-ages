function gridCam(W, H) {
  let l = 14,
    r = 34,
    t = 8,
    b = 24;
  for (let key of Object.keys(g.open)) {
    let x = key % 48,
      y = F(key / 48);
    l = min(l, x);
    r = max(r, x + 1);
    t = min(t, y);
    b = max(b, y + 1);
  }
  let pad = H < 550 ? 62 : 93;
  scale = min((W - 28) / ((r - l) * 16), (H - pad * 2) / ((b - t) * 16));
  scale = max(.3, scale);
  tx = R(8 * (l + r) - W / scale / 2);
  ty = R(8 * (b + t) - H / scale / 2);
}

function draw() {
  let W = c.width,
    H = c.height,
    h = g.h;
  scale = min(W / 405, H / 274) * zoom;
  scale = max(scale, W / 768, H / 512);
  let w = W / scale,
    d = H / scale;
  tx = R(clamp(384 + (h.x - 24.5) * 16 * .82 - w / 2, min(0, (768 - w) / 2), max(768 - w, (768 - w) / 2)));
  ty = R(clamp(245 + (h.y - 18.5) * 16 * .86 - d / 2, min(0, (512 - d) / 2), max(512 - d, (512 - d) / 2)));
  if (place) gridCam(W, H);
  C.setTransform(scale, 0, 0, scale, -tx * scale, -ty * scale);
  C.imageSmoothingEnabled = false;
  if (place) rect(tx, ty, W / scale + 2, H / scale + 2, '#192e29');
  C.drawImage(terrain, 0, 0);
  focusObj = nearestObject();
  markTarget(focusObj, false);
  let list = [];
  function item(x, y, fn) {
    if (x > tx - 50 && x < tx + W / scale + 50 && y > ty - 20 && y < ty + H / scale + 80) list.push([y, fn]);
  }
  for (let b of bushes) if (!block(b.x, b.y)) C.drawImage(A[b.v], b.f * 32, 0, 32, 32, R(b.x * 16) - 8, R(b.y * 16) - 14, 16, 16);
  for (let a of trees) {
    let x = R(a.x * 16),
      y = R(a.y * 16);
    if (!visibleTree(a) || place && zone(F(a.x), F(a.y))) continue;
    let f = g.forest[a.id];
    if (f?.cut) {
      shadow(x, y, 6);
      sprite('stumps',x-8,y-14,a.id%2);
      continue;
    }
    if (f?.shake > g.time) x += R(2 * Math.sin((f.shake - g.time) * 62));
    item(x, y, () => {
      if (g.p.some(p => !p.hidden && abs(p.x - a.x) < 1 && a.y >= p.y && a.y - p.y < 2.8) || abs(h.x - a.x) < 1.2 && a.y > h.y && a.y - h.y < 3 || g.e.some(e => abs(a.x - e.x) < 1 && a.y - e.y < 2.6 && a.y > e.y)) C.globalAlpha = .35;
      shadow(x, y, 13);
      C.drawImage(A[a.v], (F(g.time * 3) + a.f) % 4 * 32, 0, 32, 48, x - 16, y - 45, 32, 48);
      C.globalAlpha = 1;
    });
  }
  crystalPrompt();
  flames();
  raidEffects();
  marks = [];
  for (let b of g.b) {
    let x = b.x * 16,
      y = (b.t + b.d) * 16,
      k = b.k,
      skin = k==='base'&&b.lv>1?k+min(4,b.lv):b.lv>1&&A[k+'2']?k+'2':defs[k][6]||k,
      a = A[skin],
      w = {
        base: 64,
        gem: 24,
        home: 40,
        farm: 48,
        wood: 46,
        rock: 44
      }[k] || a.width,
      d = R(w * a.height / a.width),
      bot = y + ({
        home: 6,
        base: b.lv===1?8:2,
        gem: 6,
        wood: 6,
        rock: 1
      }[k] || 0);
    if (k === 'farm') {
      C.drawImage(a, x - 24, y - 48, 48, 48);
      let p = g.p.find(p => p.site === b.id);
      for (let i = 0; i < 9; i++) C.drawImage(A[25], p && p.cycle > .5 || i % 3 !== 1 ? 64 : 32, F(i / 3) * 32, 32, 32, x - 24 + i % 3 * 16, y - 49 + F(i / 3) * 16, 16, 16);
      continue;
    }
    item(x, y - 2, () => {
      if(k==='wall'||k==='stone'){
        wallTile(k,x,y,wallMask(b));
        marks.push({x:x-8,y:y-21,w:16,h:20,id:b.id});
        bar(b,x,y-24,14);
        return;
      }
      if (k === 'gem') {
        let glow = C.createRadialGradient(x, y - 23, 2, x, y - 23, 22);
        glow.addColorStop(0, '#52ffffbb');
        glow.addColorStop(1, '#52ffff00');
        rect(x - 23, y - 46, 46, 46, glow);
      }
      shadow(x, y - 3, w * .42);
      if(k==='fire')sprite('fireSheet',x-24,y-46,F(g.time*7)%4);
      else C.drawImage(a,x-w/2,bot-d,w,d);
      if(k==='cannon'){
        C.save();C.translate(x,y-17);C.rotate(b.angle||0);C.drawImage(A.barrel,-16,-20);C.restore();
      }
      if(k==='mill')sprite('logs',x+2,y-14,b.lv>1?0:1);
      if(k==='gem'){
        const frame=F(clock*9)%21;
        if(frame>0&&frame<5)sprite('glint',x-8,y-37,frame);
      }
      marks.push({
        image:k==='fire'?null:a, left:x-w/2, top:bot-d, width:w, height:d,
        x: x - w * .36,
        y: bot - d * .78,
        w: w * .72,
        h: d * .74,
        id: b.id
      });
      bar(b, x, bot - d + 3, 28);
    });
  }
  for (let a of [...living(), ...g.allies,...g.e, ...(g.guest ? [g.guest] : [])]) {
    let x = R(a.x * 16),
      y = R(a.y * 16 + 5),
      player = a === h,
      j = player ? -1 : a.v != null ? 5 + a.v : a.j,
      f = a.walk>g.time?F(g.time*8)%4:1,
      key = 'walk'+([14,8,12][j-15]??j),
      row = j===13&&a.facing!=null?[2,0,1,3][(R(a.facing*2/Math.PI)+4)%4]:0,
      [,,w,d]=atlasCells[key];
    item(x, y, () => {
      if (player) {
        ring(x, y - 4, 10, '#fff6b8');
        if (g.collect) rect(x - 8, y + 3, g.collect * 5, 2, cream);
      }
      shadow(x, y - 3, w * .46);
      C.save();
      C.translate(x, y);
      if(a.hit>g.time-.12)C.translate(1,-1);
      if(a.airborne>g.time)C.translate(0,-R(12*Math.sin(Math.PI*(a.airborne-g.time)/1.4)));
      if (player && h.safe) C.globalAlpha = .65;
      if(a.harvest>g.time){
        C.save();C.translate(5,-9);C.rotate(1.1*(a.harvest-g.time));
        rect(0,-10,2,12,'#825133');rect(-3,-11,8,2,a.j===2?'#bfbec8':'#ddac64');C.restore();
      }
      if (a.swing > g.time) {
        C.save();
        C.translate(5, -9);
        C.rotate(.3 + 1.25 * (a.swing - g.time) / .32);
        rect(0, -12, 2, 12, '#60342b');
        rect(-3, -13, 7, 5, dark);
        rect(-2, -12, 5, 3, '#e1e3cc');
        C.restore();
      }
      sprite(key,-w/2,2-d,f,row);
      if(a.source!=null)rect(-3,-d,6,2,teal);
      C.restore();
      if(a.cast>g.time)ring(x+7,y-14,4,spellColors[g.elements[0]]);
      if(a.elite)popText(['◆','»','!','+'][a.trait]||'★',x,y-d-6,gold);
      if(a.rank)rect(x-2,y-d-8,4,3,a.rank===2?gold:teal);
      if(a.burn>0||a.chill>g.time||a.cursed>g.time||a.stun>g.time)
        rect(x-4,y-d-6,8,2,a.stun>g.time?gold:a.chill>g.time?'#77dfff':a.cursed>g.time?'#de6eff':'#ff733a');
      wardArt(a,x,y-d*.48,Math.max(31,d+6));
      if(a.cursed>g.time)spellTile('hex',x,y-d-11,F(g.time*7),14);
      if (a.guest && a !== focusObj) popText('!', x, y - d, cream);
      if (a.id || a.guest) marks.push({
        x: x - 8,
        y: y - d,
        w: 16,
        h: d,
        id: a.id || -1
      });
      if (player && !focusObj) {
        let yy = y - d - 5 + R(Math.sin(clock * 3));
        for (let i = 0; i < 4; i++) rect(x - 4 + i, yy + i, 9 - 2 * i, 1, cream);
      }
      if (!a.guest) bar(a, x, y - d - 3, 16);
    });
  }
  list.sort((a, b) => a[0] - b[0]).forEach(i => i[1]());

  for(const b of g.b)if(b.shield)wardArt(b,b.x*16,b.y*16,16*Math.max(b.w,b.d)+14);
  for(const f of g.fields)if(f.parts)drawField(f);
  fireFX();
  for (let f of fx) {
    if (f.chip||drawSpellEvent(f)) continue;
    if (f.str) popText(f.str, f.x * 16, f.y * 16 - 15 + 10 * f.t, f.color);else if (f.r) ring(f.x * 16, f.y * 16, f.r * 16, f.color);else {
      C.beginPath();
      C.moveTo(f.x * 16, f.y * 16);
      C.lineTo(f.X * 16, f.Y * 16);
      C.strokeStyle = f.color;
      C.stroke();
    }
  }
  markTarget(focusObj, true);
  if (place) for (let y = 1; y < 31; y++) for (let x = 1; x < 47; x++) if (zone(x, y)) {
    rect(x * 16, y * 16, 15, 15, allowed(place, x, y) ? g.open[x + y * 48] ? '#ffde72bf' : '#aaffee88' : '#75312e66');
    if (treeAt(x, y)) C.drawImage(A.log, x * 16 + 2, y * 16 + 2, 12, 12);
  }
  C.resetTransform();
  for (let e of g.e) {
    let x = (e.x * 16 - tx) * scale,
      y = (e.y * 16 - ty) * scale;
    if (x < 8 || x > W - 8 || y < 8 || y > H - 8) {
      let X = clamp(x, 12, W - 12),
        Y = clamp(y, 12, H - 12);
      C.save();
      C.translate(X, Y);
      C.rotate(Math.atan2(y - Y, x - X));
      C.fillStyle = '#ff5442';
      C.strokeStyle = dark;
      C.lineWidth = 2;
      C.beginPath();
      C.moveTo(9, 0);
      C.lineTo(-7, -7);
      C.lineTo(-7, 7);
      C.closePath();
      C.fill();
      C.stroke();
      C.restore();
    }
  }
}

function bar(a, x, y, w) {
  if (a.hp >= a.m && a.v == null) return;
  rect(x - w / 2 - 1, y - 1, w + 2, 4, dark);
  rect(x - w / 2, y, w * a.hp / a.m, 2, a.v != null ? '#ff6549' : teal);
}

function popText(s, x, y, col) {
  C.font = 'bold 8px Arial';
  C.textAlign = 'center';
  C.fillStyle = dark;
  C.fillText(s, x, y + 1);
  C.fillStyle = col;
  C.fillText(s, x, y);
}

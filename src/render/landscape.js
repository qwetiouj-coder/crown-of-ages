function skyArt() {
  art('sky', 640, 270, () => {
    let seed = 173,
      r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    let sky = C.createLinearGradient(0, 0, 0, 195);
    ['#152e40', '#354965', '#986069', '#e48b58', '#ffcd73'].forEach((col, i) => sky.addColorStop(i / 4, col));
    rect(0, 0, 640, 270, sky);
    for (let i = 0; i < 130; i++) rect(r() * 640, r() * 85, 1, 1, '#ffecb999');
    for (let i = 0; i < 35; i++) rect(r() * 640, 90 + r() * 68, r() * 94 + 5, 1 + r() * 3, '#ffb37566');
    for (let j = -22; j <= 22; j++) {
      let w = R(Math.sqrt(22 * 22 - j * j));
      rect(320 - w, 149 + j, w * 2, 1, '#ffea9c');
    }
    function pine(x, y, h, col) {
      rect(x - h * .03, y - h, h * .06, h, col);
      for (let n = 0; n < 4; n++) {
        let top = y - h + h * n * .17;
        for (let j = 0; j < h * .39; j += 2) {
          let w = R(j * (.23 + .055 * n) * (1 + r() * .26));
          rect(x - w, top + j, w * 2 + 1, 2, col);
        }
      }
    }
    for (let n = 0; n < 3; n++) for (let x = 0; x < 640; x += 2) {
      let col = ['#9d5a5a', '#604357', '#34364a'][n],
        y = R(114 + 23 * n + 18 * Math.sin(x * .021 + 1 + n) + 8 * Math.cos(x * .054 + n) + 3 * Math.cos(.17 * x) + 22 * Math.cos((x - 320) * .013));
      rect(x, y, 2, 200 - y, col);
      if (n > 0 && r() < .4) pine(x, y + 5, 6 + r() * 10, col);
    }
    rect(0, 191, 640, 80, '#364354');
    for (let i = 0; i < 330; i++) rect(320 + (r() - .5) * (i * .6 + 40), 191 + r() * 52, r() * 14 + 1, 1, r() < .25 ? '#ffcd79' : '#d38862');
    for (let n = 0; n < 2; n++) for (let x = 0; x < 640; x++) {
      let d = abs(x - 320),
        y = R(224 + 22 * n - .31 * d + 6 * Math.cos(x / 22 + n)),
        col = n ? '#11252b' : '#23333e';
      rect(x, y, 1, 270 - y, col);
      if (d > 74 && r() < .12) pine(x, y + 7, 10 + r() * min(120, d * .55), col);
    }
    for (let x = 0; x < 640; x++) rect(x, 235 + Math.sin(x * .04) * 2 + Math.cos(x * .1) * 2, 1, 45, '#0e2025');
    for (let i = 0; i < 75; i++) {
      let x = r() * 640;
      rect(x, 237 + r() * 28, 2 + r() * 13, 1, '#1d3335');
    }
    for (let s of [-1, 1]) {
      for (let j = 0; j < 7; j++) {
        let d = 100 + j * 24 + r() * 10,
          h = 64 + j * 12 + r() * 40;
        pine(320 + s * d, 242 + r() * 23, h, '#101f28');
      }
    }
    for (let i = 0; i < 260; i++) rect(320 + r() * 76 - 38, 240 + r() * 14, 1 + r() * 6, 1, r() < .5 ? '#9d5034' : '#4b3531');
    for (let j = 0; j < 9; j++) {
      rect(304 + j * 4, 239 + Math.sin(j) * 2, 6, 4, '#352932');
      rect(304 + j * 4, 238 + Math.sin(j) * 2, 5, 2, '#aa6543');
    }
    C.drawImage(A['p-1_0'], 284, 211, 23, 31);
  });
}

function landscape() {
  let w = c.width,
    h = c.height,
    s = max(w / 640, h / 270),
    ox = R((w - s * 640) / 2),
    oy = R((h - s * 270) * .74);
  C.imageSmoothingEnabled = false;
  C.setTransform(s, 0, 0, s, ox, oy);
  C.drawImage(A.sky, 0, 0);
  let t = clock;
  let glow = C.createRadialGradient(320, 232, 0, 320, 232, 41 + Math.sin(t * 7) * 4);
  glow.addColorStop(0, '#ff9b2c88');
  glow.addColorStop(1, '#f5781800');
  rect(270, 181, 100, 100, glow);
  for (let i = -1; i <= 1; i++) {
    let z = R(15 + Math.sin(i * 12 + t * 8) * 3 + (i === 0 ? 9 : 0));
    C.drawImage(A.s0, 311 + i * 6, 242 - z, 18, z);
  }
  for (let i = 0; i < 25; i++) {
    let a = (t * .51 + i * .38) % 1;
    rect(320 + Math.sin(i * 33 + t) * a * 18, 234 - a * 45, 1, 2, '#ffca57');
  }
  for (let i = 0; i < 45; i++) {
    let x = i * 89 % 640;
    C.globalAlpha = .5 + .46 * Math.cos(t * 2 + i);
    rect(x, 175 + Math.sin(i * 7) * 79 + 5 * Math.sin(t + i), 1, 1, '#ffd183');
  }
  C.globalAlpha = 1;
  C.resetTransform();
}

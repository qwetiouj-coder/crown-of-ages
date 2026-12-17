let trees = [],
  bushes = [],
  terrain;

function world() {
  let seed = 8345,
    r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  terrain = document.createElement('canvas');
  terrain.width = 768;
  terrain.height = 512;
  C = terrain.getContext('2d');
  C.imageSmoothingEnabled = false;
  for (let i = 0; i < 48; i++) for (let j = 0; j < 32; j++) C.drawImage(A[22], F(r() * 3) * 32, F(r() * 3) * 32, 32, 32, i * 16, j * 16, 16, 16);
  function path(x, y, w, h) {
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) C.drawImage(A[23], i === 0 ? 0 : i === w - 1 ? 64 : 32, j === 0 ? 0 : j === h - 1 ? 64 : 32, 32, 32, x * 16 + i * 16, y * 16 + j * 16, 16, 16);
  }
  path(23, 16, 3, 16);
  path(18, 19, 11, 2);
  path(17, 14, 6, 2);
  path(20, 12, 11, 2);
  path(15, 10, 3, 5);
  path(29, 10, 3, 5);
  path(23, 13, 3, 6);
  for (let [x, y, w, h] of [[24, 17, 1, 6], [18, 13, 1, 3], [18, 14, 5, 1], [21, 13, 2, 2], [23, 13, 2, 3], [28, 13, 3, 1], [18, 19, 10, 1], [16, 13, 2, 1], [24, 19, 1, 3]]) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) C.drawImage(A[23], 32, 32, 32, 32, (x + i) * 16, (y + j) * 16, 16, 16);
  for (let [xx, yy] of [[22.14, 16.9], [26.85, 16.9], [20.6, 20.2], [26.65, 20.2]]) {
    let x = R(xx * 16),
      y = R(yy * 16);
    shadow(x, y, 5);
    rect(x - 1, y - 22, 3, 22, dark);
    rect(x, y - 21, 1, 20, '#c4854a');
    rect(x - 1, y - 23, 3, 3, gold);
    rect(x - 5, y - 19, 11, 2, dark);
    rect(x - 4, y - 17, 9, 10, '#245449');
    rect(x - 3, y - 17, 7, 9, '#338d7b');
    rect(x - 2, y - 14, 5, 1, cream);
    rect(x, y - 16, 1, 5, cream);
    rect(x - 3, y - 8, 7, 1, gold);
    rect(x - 2, y - 7, 5, 1, '#245449');
    rect(x - 1, y - 6, 3, 1, '#245449');
  }
  for (let j = 0; j < 90; j++) {
    let x = r() * 18 + 15,
      y = r() * 12 + 9;
    if (C.getImageData(F(x * 16), F(y * 16), 1, 1).data[0] > 156 || block(x, y)) continue;
    for (let a = 0; a < 3; a++) {
      let xx = R(x * 16 + r() * 10),
        yy = R(y * 16 + r() * 5);
      rect(xx, yy, 1, 3, '#567437');
      rect(xx, yy, 2, 1, a === 2 ? '#ffbf51' : '#ffefd2');
    }
  }
  for (let i = 0; i < 2650; i++) {
    let x = r() * 48,
      y = r() * 32;
    if (x > 14 && x < 33 && y > 9 && y < 22 || x > 23 && x < 26 && y > 21) continue;
    if (r() < .13) bushes.push({
      x,
      y,
      v: r() > .32 ? 27 : 26,
      f: F(3 * r())
    });else {
      let col = r() < .5 ? '#ffe5aa' : r() < .4 ? '#ffb749' : '#f8f2d4';
      for (let j = 0; j < 3; j++) {
        let a = x * 16 + r() * 9,
          b = y * 16 + r() * 7;
        rect(a, b, 1, 3, '#55773d');
        rect(a, b, 2, 1, col);
      }
    }
  }
  for (let y = 1; y < 36; y += 1.13) for (let x = 0; x < 49; x += 1.37) {
    let xx = x + r(),
      yy = y + r() * .9;
    if (xx > 12.8 && xx < 34.7 && yy > 6.5 && yy < 25.5 || xx > 22 && xx < 27 && yy >= 24 || r() < .13) continue;
    trees.push({
      x: xx,
      y: yy,
      v: 31 + F(r() * 5),
      f: F(4 * r())
    });
  }
  for (let [x, y, v] of [[14, 13, 34], [13.6, 14.4, 32], [15, 17, 33], [16, 18, 35], [16, 20, 32], [13.8, 21, 31], [17, 22, 34], [30.7, 17, 34], [32.5, 16.3, 35], [33, 18.3, 32], [31, 21, 33], [29.8, 22, 34], [21, 10, 32], [22.6, 9, 34], [26.8, 10, 35], [28, 9, 33]]) trees.push({
    x,
    y,
    v,
    f: 0
  });
  treeCells.clear();
  trees.forEach((t, i) => {
    t.id = i;
    if (t.x >= 48 || t.y >= 32) return;
    if (!treeCells.has(cell(t))) treeCells.set(cell(t), []);
    treeCells.get(cell(t)).push(t);
  });
  for (let i = 0; i < 96; i++) {
    let x = 13 + r() * 21,
      y = 7 + r() * 16;
    if (block(x, y) || x > 17 && x < 30 && y > 11 && y < 21 || x > 23 && x < 26) continue;
    if (i % 3) bushes.push({
      x,
      y,
      v: i % 5 ? 27 : 26,
      f: i % 3
    });else for (let j = 0; j < 5; j++) {
      let a = x * 16 + r() * 14,
        b = y * 16 + r() * 9;
      rect(a, b, 1, 3, '#55773d');
      rect(a, b, 2, 1, j % 2 ? '#fff4bf' : '#ffb643');
    }
  }
  C = ctx;
}

function shadow(x, y, w) {
  C.fillStyle = '#21383159';
  C.beginPath();
  C.ellipse(R(x), R(y), w, w * .29, 0, 0, 7);
  C.fill();
}

function ring(x, y, r, col) {
  C.strokeStyle = col;
  C.lineWidth = 1;
  C.beginPath();
  C.arc(x, y, r, 0, 7);
  C.stroke();
}

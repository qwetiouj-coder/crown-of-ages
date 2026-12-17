let last = 0,
  acc = 0,
  lastHud = 0;

function loop(t) {
  clock = t / 1000;
  if (!paused) {
    acc += min(.15, (t - last) / 1000) * g.speed;
    while (acc >= .05 && !paused) {
      step(.05);
      acc -= .05;
    }
  }
  last = t;
  if (screenMode) {
    landscape();
    requestAnimationFrame(loop);
    return;
  }
  if (t - lastHud > 90) {
    hud();
    lastHud = t;
  }
  draw();
  requestAnimationFrame(loop);
}
Promise.all(Object.entries(src).map(async ([k, url]) => {
  let a = new Image();
  a.src = url;
  await a.decode();
  A[k] = a;
})).then(() => {
  sprites();
  resize();
  restoreProfile();
  start();
  world();
  icons();
  expansionArt();
  skyArt();
  showTitle();
  setInterval(save, 4000);
  setInterval(soundtrack,240);
  requestAnimationFrame(loop);
}).catch(error=>{
  console.error(error);
  $('intro').innerHTML='<p>Не удалось загрузить игру. Проверьте соединение.</p><button onclick="location.reload()">Загрузить снова</button>';
});

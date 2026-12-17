let mute = false,
  audio;

function tone(n,volume=.05,music=false) {
  try {
    if ((music?!prefs.music:mute) || !audio) return;
    let o = audio.createOscillator(),
      v = audio.createGain();
    o.frequency.value = n;
    v.gain.value = volume;
    v.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .28);
    o.connect(v);
    v.connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + .3);
  } catch {}
}
document.addEventListener('pointerdown', () => {
  try {
    audio ??= new AudioContext();
  } catch {}
}, {
  once: true
});

function point(e) {
  return {
    x: (tx + e.clientX / scale) / 16,
    y: (ty + e.clientY / scale) / 16
  };
}

function gather(e) {
  hold = true;
  walk = null;
  e.currentTarget.setPointerCapture(e.pointerId);
  e.currentTarget.onlostpointercapture = () => hold = false;
}
c.onpointerdown = e => {
  c.setPointerCapture(e.pointerId);
  pointer[e.pointerId] = {
    x: e.clientX,
    y: e.clientY,
    s: point(e)
  };
  let ps = Object.values(pointer);
  if (ps.length === 2 && !aim) {
    pinch = dist(...ps) / zoom;
    stick = null;
    $('joy').hidden = true;
    ps.forEach(p => p.used = true);
  }
};
window.onpointermove = e => {
  let p = pointer[e.pointerId];
  if (!p) return;
  if (pinch) {
    p.x = e.clientX;
    p.y = e.clientY;
    let ps = Object.values(pointer);
    if (ps.length === 2) zoom = clamp(dist(...ps) / pinch, .72, 1.8);
    return;
  }
  let x = e.clientX - p.x,
    y = e.clientY - p.y,
    d = Math.hypot(x, y);
  if (d > 7) p.used = true;
  if (!paused && p.used && p.x < innerWidth * .58 && (!stick || stick.id === e.pointerId)) {
    stick = {
      id: e.pointerId,
      x: x / max(1, d),
      y: y / max(1, d)
    };
    let j = $('joy');
    j.hidden = false;
    j.style.left = p.x - 48 + 'px';
    j.style.top = p.y - 48 + 'px';
    j.firstElementChild.style.transform = 'translate(' + stick.x * min(31, d) + 'px,' + stick.y * min(31, d) + 'px)';
  }
};
window.onpointerup = window.onpointercancel = e => {
  let p = pointer[e.pointerId];
  if (!p) return;
  delete pointer[e.pointerId];
  if (!Object.keys(pointer).length) pinch = null;
  if (stick?.id === e.pointerId) {
    stick = null;
    $('joy').hidden = true;
  }
  if (p.used || e.type === 'pointercancel') return;
  let {
    x,
    y
  } = p.s;
  if (place) return construct(F(x), F(y));
  let m = marks.slice().reverse().find(a => x * 16 >= a.x && x * 16 <= a.x + a.w && y * 16 >= a.y && y * 16 <= a.y + a.h);
  if (m) return interact(m.id === -1 ? g.guest : obj(m.id));
  if (focusObj && !focusObj.k && abs(focusObj.x - x) < .6 && abs(focusObj.y - y) < .6) return interact(focusObj);
  let b = block(x, y);
  if (b && b.id) return interact(b);
  let t = treeAt(x, y);
  if (t) return interact(t);
  if (!b) {
    preferred = null;
    walk = {
      x: F(x) + .5,
      y: F(y) + .5
    };
    if (paused) msg('Шаман пойдёт сюда после старта');
  }
};
c.onwheel = e => zoom = clamp(zoom - e.deltaY * .001, .72, 1.8);
window.onkeydown = e => {
  if (e.repeat) return;
  if (screenMode) {
    if (e.code === 'Escape') {
      if (screenMode === 'select' || screenMode === 'shop'||screenMode==='settings') showTitle();
    }
    return;
  }
  if (e.code === 'Escape') {
    place = '';
    return closeMenu();
  }
  if (!$('modal').hidden) return;
  if (e.code === 'Space') {
    e.preventDefault();
    return toggle();
  }
  if(e.code==='KeyE'&&crystalReady()&&inReach(find('gem')))return interact(find('gem'));
  if (e.code === 'KeyE') hold = true;
  keys[e.code] = 1;
};
window.onkeyup = e => {
  delete keys[e.code];
  if (e.code === 'KeyE') hold = false;
};

function resize() {
  c.width = innerWidth;
  c.height = innerHeight;
  if (innerHeight > innerWidth && g) pause();
}
window.onresize = resize;
window.onblur = () => g && pause();
document.onvisibilitychange = () => {
  if (document.hidden && g) pause();
};
window.onpagehide = () => g && save();
let beat=0;
function soundtrack(){
  if(!audio||!prefs.music||document.hidden||!g||(!screenMode&&paused))return;
  const boss=!screenMode&&g.e.some(e=>isBoss(e.v));
  const battle=!screenMode&&fight();
  const tune=boss?[0,7,3,7,-2,5,3,10]:battle?[0,7,12,10,3,7,5,2]:screenMode?[0,7,12,14,15,14,7,3]:[0,3,7,10,12,7,3,5];
  const n=beat++%32;
  if(!battle&&n%2)return;
  const root=(boss?98:battle?146.83:196)*2**([0,-2,3,-5][F(n/8)]/12);
  tone(root*2**(tune[(battle?n:n/2)%8]/12),.026,true);
  if(n%4===0)tone(root/2,.035,true);
}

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
const hitMasks=new WeakMap();
function hitsMark(a,x,y){
  if(!a.image)return x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+a.h;
  if(x<a.left||y<a.top||x>=a.left+a.width||y>=a.top+a.height)return false;
  const image=a.image;
  if(!hitMasks.has(image)){
    const mask=document.createElement('canvas');
    mask.width=image.width;
    mask.height=image.height;
    const ctx=mask.getContext('2d');
    ctx.drawImage(image,0,0);
    hitMasks.set(image,ctx.getImageData(0,0,image.width,image.height).data);
  }
  const u=F((x-a.left)*image.width/a.width),v=F((y-a.top)*image.height/a.height);
  return hitMasks.get(image)[4*(v*image.width+u)+3]>32;
}
function mapTarget({x,y}){
  const mark=marks.slice().reverse().find(a=>hitsMark(a,x*16,y*16));
  if(mark?.target)return mark.target;
  if(mark)return mark.id===-1?g.guest:obj(mark.id);
  if(focusObj&&!focusObj.k&&abs(focusObj.x-x)<.6&&abs(focusObj.y-y)<.6)return focusObj;
  const b=block(x,y);
  return b?.id?b:treeAt(x,y);
}
// A touch ending over a newly opened dialog must not activate its buttons.
const pressed=new Map();
document.addEventListener('pointerdown',e=>pressed.set(e.pointerId,e.target.closest('button')),true);
document.addEventListener('pointercancel',e=>pressed.delete(e.pointerId),true);
document.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(e.detail&&button&&pressed.has(e.pointerId)&&pressed.get(e.pointerId)!==button){
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  pressed.delete(e.pointerId);
},true);
c.onpointerdown = e => {
  c.setPointerCapture(e.pointerId);
  pointer[e.pointerId] = {
    x: e.clientX,
    y: e.clientY,
    target: place?null:mapTarget(point(e)),
    placement: place,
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
  if (p.used || e.type === 'pointercancel' || screenMode || !$('modal').hidden ||
      p.placement!==place || document.elementFromPoint(e.clientX,e.clientY)!==c) return;
  let {
    x,
    y
  } = p.s;
  if (place) return construct(F(x), F(y));
  if(p.target){
    if(p.target===g.guest||obj(p.target.id)===p.target||focusObj===p.target||treeAt(x,y)===p.target)interact(p.target);
    return;
  }
  if (!block(x,y)) {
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

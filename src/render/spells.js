// Atlas origin, frame dimensions and column count.
const spellFrames = {
  wave: [0,0,32,32,4],
  rain: [128,0,48,48,4],
  bubble: [320,0,32,32,4],
  splash: [0,48,48,48,4],
  iceRing: [192,48,48,48,4],
  lightning: [0,96,40,12,4],
  zap: [160,96,20,20,4],
  vortex: [240,96,48,48,4],
  gust: [0,144,32,20,4],
  strike: [128,144,48,48,4],
  meteor: [320,144,32,32,4],
  quake: [0,192,48,48,4],
  shell: [192,192,48,48,4],
  summon: [0,240,48,48,4],
  arrow: [192,240,24,12,4],
  abyss: [288,240,48,48,4],
  hex: [0,288,16,16,4],
  darkDragon: [64,288,16,16,4],
  sun: [128,288,32,96,4],
  orb: [256,288,16,16,4],
  flash: [320,288,48,48,4],
  shield: [0,384,32,32,4],
  waveLight: [128,384,48,48,4],
  heal: [320,384,32,32,4],
  bolt: [0,432,24,16,4],
  impact: [96,432,24,24,4],
  lightDragon: [192,432,16,16,4],
  beam: [256,432,16,8,3],
  break: [304,432,32,32,5],
  ice: [0,464,24,32,4],
  drops: [96,464,12,12,4],
  plate: [144,464,16,16,4],
  curse: [208,464,24,24,4],
  rune: [304,464,32,32,4]
};

function spellTile(key,x,y,frame,width,height,angle=0,row=0){
  const [u,v,w,h,n]=spellFrames[key];
  width=R(width??w);
  height=R(height??width*h/w);
  C.save();
  C.translate(R(x),R(y));
  if(angle)C.rotate(angle);
  C.drawImage(A.spells,u+(frame%n)*w,v+h*row,w,h,-F(width/2),-F(height/2),width,height);
  C.restore();
}

// Transient animation clocks follow the simulation, including pause and fast-forward.
function spellFlash(key,p,width,life=.4,dy=0,angle=0){
  fx.push({anim:key,x:p.x,y:p.y,width,life,t:life,dy,angle});
}
function drawSpellEvent(f){
  const x=f.x*16,y=f.y*16;
  if(f.anim){
    const frame=F((1-f.t/f.life)*spellFrames[f.anim][4]);
    spellTile(f.anim,x,y+f.dy,frame,f.width,undefined,f.angle);
    return true;
  }
  if(!f.styleKey)return false;
  const dx=f.X*16-x,dy=f.Y*16-y,a=Math.atan2(dy,dx);
  const u=clamp(1-f.t/.19,0,1),frame=F(u*4);
  if(f.styleKey==='lightning'){
    const length=Math.hypot(dx,dy),count=Math.max(1,Math.ceil(length/32));
    for(let i=0;i<count;i++){
      const t=(i+.5)/count;
      spellTile('lightning',x+t*dx,y+t*dy,frame+i,length/count+3,12,a);
    }
  }else spellTile(f.styleKey,x+dx*u,y+dy*u,frame,f.styleKey==='orb'?12:19,undefined,a);
  return true;
}

function wardArt(a,x,y,size){
  const frame=F(g.time*8)%4;
  if(a.water>g.time)spellTile('bubble',x,y,frame,size+6);
  if(!a.shield)return;
  if(a.ward==='stone'){
    for(let i=0;i<6;i++){
      const angle=i*Math.PI/3+g.time*.65;
      spellTile('plate',x+Math.cos(angle)*size*.48,y+Math.sin(angle)*size*.38,frame+i,10);
    }
  }else if(a.ward==='light')spellTile('shield',x,y,frame,size);
  else ring(x,y,13,teal);
}
function releaseWard(a){
  if(a.ward)spellFlash(a.ward==='light'?'break':'shell',a,a.k?16*Math.max(a.w,a.d)+14:34,.45,a.k?0:-6);
  delete a.ward;
}
function drawRay(f,x,y){
  const width=R(f.r*32),row=F(g.time*9)%3;
  C.save();C.translate(x,y);C.rotate(f.angle);
  for(let i=f.l===5?-6:0;i<6;i++){
    const cap=i===-6||(i===0&&f.l!==5)?0:i===5?2:1;
    spellTile('beam',8+16*i,0,cap,16,width,0,row);
  }
  C.restore();
}
function drawField(f){
  const x=f.x*16,y=f.y*16,r=f.r*16,frame=F(g.time*8)%4;
  if(f.parts){
    for(let k=3;k>=0;k--){
      const p=f.parts[k],prev=f.parts[k-1];
      const angle=prev?Math.atan2(prev.y-p.y,prev.x-p.x):f.angle;
      spellTile(f.i===19?'darkDragon':'lightDragon',p.x*16,p.y*16,f.i===19?3-k:k,18,18,angle);
    }
    return;
  }
  if(f.i===20)return drawRay(f,x,y);
  if(f.i===4){
    if(f.ids)spellTile('iceRing',x,y,f.t>1.8?1:f.t<.2?3:2,76);
    else spellTile('ice',x,y-12,clamp(F((.45-f.t)*9),0,3),20);
    return;
  }
  if(f.i===2)return;
  ring(x,y,r,f.color);
  switch(f.i){
    case 5:spellTile('splash',x,y,frame,r*2);break;
    case 6:
      spellTile('rain',x,y-r*.55,frame,r*1.6);
      if(!prefs.low)for(let i=0;i<7;i++){
        const phase=(g.time*1.8+i*.31)%1;
        spellTile('drops',x+Math.sin(i*4)*r*.72,y+(phase-.4)*r,F(phase*4),10);
      }
      break;
    case 9:spellTile('vortex',x,y,frame,r*2);break;
    case 12:if(f.damage)spellTile('quake',x,y,frame,r*2);break;
    case 17:
      spellTile('abyss',x,y,frame,r*2);
      spellTile('rune',x,y,frame,28);
      break;
    case 23:
      spellTile('sun',x,y-45,f.t>4.8?0:f.t<.25?3:1+frame%2,32,96);
      if(f.t>4.6)spellTile('flash',x,y,F((5-f.t)*10),r*1.5);
      break;
  }
}

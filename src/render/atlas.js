// x, y, frame width, frame height in village.png
const atlasCells = {
  'walk-1': [0,0,16,24],
  'walk0': [64,0,16,24],
  'walk1': [128,0,16,24],
  'walk2': [192,0,16,24],
  'walk3': [256,0,16,24],
  'walk4': [320,0,16,24],
  'walk5': [384,0,16,24],
  'walk6': [0,24,32,32],
  'walk7': [128,24,16,24],
  'walk8': [192,24,16,24],
  'walk9': [256,24,48,48],
  'walk10': [0,72,48,64],
  'walk11': [0,136,96,80],
  'walk12': [384,136,16,24],
  'walk13': [0,216,32,32],
  'walk14': [128,216,32,48],
  'base2': [256,216,64,80],
  'base3': [320,216,64,80],
  'base4': [384,216,64,80],
  'med': [448,216,64,64],
  'med2': [0,344,64,64],
  'barn': [64,344,64,64],
  'barn2': [128,344,64,64],
  'mill': [192,344,64,64],
  'mine': [256,344,64,64],
  'mine2': [320,344,64,64],
  'forge': [384,344,64,64],
  'altar': [448,344,48,64],
  'cannon': [0,408,48,48],
  'barrel': [48,408,32,32],
  'fireSheet': [80,408,48,48],
  'stumps': [272,408,16,16],
  'logs': [304,408,32,16],
  'glint': [368,408,16,24],
  'wallSheet': [0,456,16,32],
  'stoneSheet': [64,456,16,32],
  'aura': [128,456,64,64],
  'pulse': [0,584,64,64],
  'pool': [256,584,64,64],
  'pillar': [0,648,32,48],
  'shot': [128,648,32,20],
  'burst': [256,648,32,32],
  'sphere': [384,648,16,16]
};

function sprite(key,x,y,col=0,row=0,width,height){
  const [u,v,w,h]=atlasCells[key];
  C.drawImage(A.atlas,u+w*col,v+h*row,w,h,R(x),R(y),width??w,height??h);
}
function wallMask(b){
  let mask=0;
  for(const [dx,dy,bit] of [[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]]){
    if(block(b.x+dx,b.y+dy)?.k===b.k)mask|=bit;
  }
  return mask;
}
function wallTile(k,x,y,mask){
  // Reuse a consistent central post. Sample connectors from the matching mask.
  const [u,v]=atlasCells[k+'Sheet'],sx=u+mask%4*16,sy=v+F(mask/4)*32;
  const piece=(a,b,w,h,X,Y,W,H)=>C.drawImage(A.atlas,sx+a,sy+b,w,h,X,Y,W,H);
  if(k==='wall'){
    if(mask&1)piece(7,3,2,7,x-2,y-31,4,16);
    for(const dir of [-1,1])if(mask&(dir===1?2:8)){
      const dx=x+(dir===1?0:-8),ax=dir===1?11:1;
      piece(ax,13,4,4,dx,y-20,8,4);
      piece(ax,20,4,4,dx,y-13,8,4);
    }
    C.drawImage(A.atlas,u+6,v+9,5,19,x-2,y-23,5,19);
    if(mask&4)piece(7,24,2,6,x-2,y-13,4,13);
  }else{
    if(mask&1)piece(5,1,6,9,x-4,y-30,8,17);
    if(mask&2)piece(10,10,5,11,x,y-18,8,11);
    if(mask&8)piece(1,10,5,11,x-8,y-18,8,11);
    C.drawImage(A.atlas,u+3,v+10,10,11,x-5,y-18,10,11);
    if(mask&4)piece(5,20,6,10,x-4,y-11,8,11);
  }
}

import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const src=await readFile(new URL('../dress-motion.js',import.meta.url),'utf8');
const {gestureMotion,GESTURE_DURATION,bodyVertex}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
for(const [kind,duration] of Object.entries(GESTURE_DURATION)){
 const start=gestureMotion(kind,0),end=gestureMotion(kind,duration);
 assert.equal(start.mix,0);assert.equal(end.mix,0);assert.equal(start.active,false);assert.equal(end.active,false);
 let prev=start;
 for(let t=1;t<=duration;t+=10){
  const m=gestureMotion(kind,t);assert(m.mix>=0&&m.mix<=1);
  assert(Math.abs(m.x-prev.x)<3,'root translation must be continuous');
  assert(Math.abs(m.head-prev.head)<.06,'head rotation must be continuous');
  if(m.mirror!==prev.mirror)assert(m.mix<.01&&prev.mix<.01,'dance cannot mirror visible pose');
  for(const extra of [false,true])for(const posed of [false,true])for(let y=0;y<=1;y+=.1)for(let x=0;x<=1;x+=.1){
   const v=bodyVertex(x,y,m,kind,extra,posed);
   assert(v.every(Number.isFinite),'mesh coordinates finite');
   assert(Math.hypot(v[0]-x,v[1]-y)<.35,'no exploding vertices');
  }
  // Every live grid triangle retains its orientation during deformation.
  if(t%20===1)for(const extra of [false,true])for(const posed of [false,true])for(let row=0;row<12;row++)for(let col=0;col<10;col++){
    const point=(i,j)=>bodyVertex(i/10,j/12,m,kind,extra,posed);
    const a=point(col,row),b=point(col+1,row),c=point(col+1,row+1),d=point(col,row+1);
    for(const [x,y,z] of [[a,b,c],[a,c,d]])assert((y[0]-x[0])*(z[1]-x[1])-(y[1]-x[1])*(z[0]-x[0])>0,'mesh triangle cannot fold');
  }
  prev=m;
 }
}
assert(Math.abs(gestureMotion('wave',1200).hand)>.01,'wave has independent hand motion');
assert(gestureMotion('kiss',1700).blow>.7,'kiss extends hand');
assert(gestureMotion('dance',650).foot>.01,'dance has lifted-foot movement');
console.log('PASS: gesture timing, continuous root/head transforms, neutral mirror beat, independent limbs and mesh bounds.');

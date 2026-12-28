import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {batch,perspective,lookAt,mul} from '../valley-engine.js';
import {avatar,buildWorld,POND} from '../valley-art.js';
import {animalModel} from '../valley-animals.js';
import {vehicleMesh,VEHICLES} from '../valley-expansion.js';
import {RIDING} from '../valley-farm.js';
import {makeCollision,moveBody,nearestFree} from '../valley-physics.js';
import {RIDING_SCALE,SADDLE_Y,HORSE_RADIUS,HORSE_SPEED,RIDER_OFFSET_Z,riderBase,riderLeg,horseGrip,horseLocal,stirrupPoint,ponyCamera} from '../valley-horse.js';
const near=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))<.0002;
for(const side of [-1,1]){
 const l=riderLeg(side),st=stirrupPoint(side);assert(Math.abs(l.knee[0])>.45);assert(Math.abs(l.foot[0])>.35*RIDING_SCALE+.04);
 assert(Math.abs(st[0]*RIDING_SCALE-l.foot[0])<.001);assert(Math.abs(st[1]*RIDING_SCALE-(l.foot[1]+riderBase(0,0)-.09))<.001);
}
assert(Math.abs(riderBase(0,0)+.66-(SADDLE_Y*RIDING_SCALE+.055))<1e-6);
for(const walk of [0,.45,1])for(let i=0;i<48;i++){
 const phase=i/48,t=i/12,yaw=i*.31,x=4,z=-8,p=horseLocal(x,z,yaw,[0,0,RIDER_OFFSET_Z]),b=batch();
 vehicleMesh(b,'pony',x,0,z,yaw,t,walk,phase);
 assert.equal(b.farmHoof.length,4);assert.equal(b.farmLeg.length,4);assert.equal(b.storyEye.length,2);
 if(!walk)for(const hoof of b.farmHoof)assert(Math.abs(hoof.m[13]-.081*RIDING_SCALE)<1e-6);
 for(const boy of [false,true]){
  const r=batch();avatar(r,p[0],riderBase(phase,walk),p[2],yaw,{boy,skin:i%6,hair:i%5,hairColor:i%6,shoes:i%5,outfit:i%12,accessory:i%6},t,0,{horseSeat:true});
  for(const a of Object.values(r).flat())assert(a.m.every(Number.isFinite));assert.equal(r.shadow.length,0);
  for(const side of [-1,1]){
   const l=riderLeg(side).foot,foot=horseLocal(x,z,yaw,[l[0],l[1]+riderBase(phase,walk),l[2]+RIDER_OFFSET_Z]),grip=horseGrip(x,z,yaw,phase,walk,side);
   assert(r.silk.some(q=>near([...q.m.slice(12,15)],foot)),'shoe rests beside saddle');
   assert(r.silk.some(q=>near([...q.m.slice(12,15)],grip)),'hand matches rein endpoint');
  }
 }
 for(const a of Object.values(b).flat())assert(a.m.every(Number.isFinite));
}
for(const portrait of [false,true]){
 const shot=ponyCamera(0,0,Math.PI*.54,portrait),vp=mul(perspective(Math.PI/3,portrait?.46:1.75,.15,105),lookAt(shot.eye,shot.target));
 const project=(p)=>{const v=[...p,1],r=Array.from({length:4},(_,i)=>v.reduce((n,x,j)=>n+x*vp[i+4*j],0));return [r[0]/r[3],r[1]/r[3]]};
 for(const y of [0,3.5])for(const z of [-1.3,1.4]){const point=project([0,y,z]);assert(Math.abs(point[0])<.95&&Math.abs(point[1])<.95,'camera frames rider and pony')}
}
const w=buildWorld(),c=makeCollision(w.colliders,POND),spawn=nearestFree(RIDING.x,RIDING.z,c.blocked,HORSE_RADIUS,6);assert(spawn);assert(!c.blocked(spawn.x,spawn.z,HORSE_RADIUS));assert.equal(VEHICLES.find(q=>q.id==='pony').speed,HORSE_SPEED);
for(let i=0;i<240;i++){moveBody(spawn,Math.cos(i/40)*.06,Math.sin(i/40)*.06,c.blocked,HORSE_RADIUS);assert(!c.blocked(spawn.x,spawn.z,HORSE_RADIUS))}
for(const memberIndex of [0,1]){const b=batch();animalModel(b,{kind:'pony',x:0,z:0,walk:1,gaitPhase:.5,memberIndex},0);assert.equal(b.farmHoof.length,4);assert.equal(b.storyEye.length,2)}
const source=readFileSync(new URL('../valley.js',import.meta.url),'utf8');for(const marker of ["horseSeat:ride==='pony'","ride==='pony'?HORSE_RADIUS:PLAYER_RADIUS","ponyCamera(player.x,player.z","ride==='pony'?ponyWeight:player.walk"])assert(source.includes(marker));
console.log('PASS: 288 mounted wardrobe poses with matching rein/hand and stirrup/foot geometry, grounded horse hooves, clear paddock movement and portrait/landscape framing.');

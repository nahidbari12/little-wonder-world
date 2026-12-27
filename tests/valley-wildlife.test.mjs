import assert from 'node:assert/strict';
import {makePetRoam,petRoamTarget,advancePetGait,makePetGait} from '../valley-motion.js';
import {batch,butterflyWing} from '../valley-engine.js';
import {butterflyFlight,butterflyModel} from '../valley-art.js';
import {moveBody,clearLine,PET_RADIUS} from '../valley-physics.js';
import {BUTTERFLIES,butterflyPos} from '../valley-life.js';
let seed=7;const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
for(const fps of [15,30,60]){
 const owner={x:0,z:0},pet={x:1.25,z:0},r=makePetRoam(),g=makePetGait(),targets=new Set();
 const blocked=(x,z)=>Math.hypot(x,z)<.63||Math.hypot(x-1.9,z-.8)<.55;
 let paused=0,walked=0,max=0;
 for(let i=0;i<fps*60;i++){
  const result=petRoamTarget(r,owner,pet,i*1000/fps,true,q=>clearLine(pet,q,blocked,PET_RADIUS),rng);
  const target=result.target;
  if(target){targets.add(target.x.toFixed(3)+','+target.z.toFixed(3));const dx=target.x-pet.x,dz=target.z-pet.z,d=Math.hypot(dx,dz),step=Math.min(d,1.45/fps);const moved=moveBody(pet,dx/d*step,dz/d*step,blocked,PET_RADIUS);advancePetGait(g,moved.distance,1/fps);walked+=moved.distance}
  else{paused++;advancePetGait(g,0,1/fps)}
  max=Math.max(max,Math.hypot(pet.x,pet.z));assert(!blocked(pet.x,pet.z));
 }
 assert(targets.size>=5&&paused>fps*5&&walked>5&&max<3.5);
 assert.equal(petRoamTarget(r,owner,pet,61000,false,()=>true,rng),null);assert.equal(r.target,null);
 const closed=makePetRoam();for(let n=0;n<100;n++)assert.equal(petRoamTarget(closed,owner,pet,n*100,true,()=>false,rng).target,null);
}
for(const hind of [false,true]){const g=butterflyWing(hind);assert(g.ix.length>100);assert(g.p.every(Number.isFinite));assert(g.n.every(Number.isFinite));assert(Math.max(...g.ix)<g.p.length/3)}
for(let i=0;i<100;i++){
 const t=i*.1,p=butterflyFlight(5,8,t,4,1.35);assert(Object.values(p).every(Number.isFinite));assert(Math.hypot(p.x-5,p.z-8)<2);
 const b=batch();butterflyModel(b,p.x,p.y,p.z,p.yaw,'#e8a9cb',t,.4,4);
 assert.equal(b.wingUpper.length,4);assert.equal(b.wingLower.length,4);
 for(const list of Object.values(b))for(const obj of list)assert(obj.m.every(Number.isFinite));
 for(const q of BUTTERFLIES){const a=butterflyPos(q,t);assert(Math.hypot(a.x-q.x,a.z-q.z)<.8)}
}
console.log('PASS: independent 60-second roaming at 15/30/60 fps, reachable fixed targets and pauses, obstacle avoidance, immediate cancellation, sculpted four-wing butterfly rendering and flight.');

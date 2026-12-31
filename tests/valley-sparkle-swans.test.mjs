import assert from 'node:assert/strict';
import {buildWorld,POND,POND_BENCH} from '../valley-art.js';
import {lifeScenery} from '../valley-life.js';
import {treeCollision} from '../wonder-story.js';
import {rainbowTreeCollision} from '../rainbow-quest.js';
import {makeCollision} from '../valley-physics.js';
import {batch,swanNeckMesh,swanBodyMesh,swanSailMesh,swanFeatherMesh,transform} from '../valley-engine.js';
import {makeSwans,updateSwans,drawSwans,pondLevel,swanPose,swanModel} from '../valley-swans.js';
const world=buildWorld(),all=[...world.colliders,...lifeScenery().colliders,...treeCollision(),rainbowTreeCollision()];
const land=makeCollision(all,POND),water=makeCollision(all,null);
assert(land.blocked(POND.x,POND.z));assert(!land.blocked(POND_BENCH.tx,POND_BENCH.tz));
const centered=(k)=>world.b[k].filter(o=>Math.hypot(o.m[12]-POND.x,o.m[14]-POND.z)<.001);
assert.equal(centered('pondWater').length,1);assert.equal(centered('pondBank').length,1);
assert.equal(world.b.pondLily.filter(o=>pondLevel(POND,o.m[12],o.m[14])<1).length,9);
const neck=swanNeckMesh();assert(neck.p.length>1000&&neck.p.every(Number.isFinite)&&neck.n.every(Number.isFinite));
for(const fps of [15,30,60]){
 const a=makeSwans(POND),seen=a.map(()=>({land:0,water:0,walk:0,swim:0,change:0})),prev=a.map(q=>q.medium);let unsynced=0;
 assert.equal(a.length,2);assert.notEqual(a[0].seed,a[1].seed);
 for(let i=0;i<fps*240;i++){
  updateSwans(a,POND,1/fps,water.blocked);
  for(const [j,q] of a.entries()){
   assert(pondLevel(POND,q.x,q.z)<1.34);assert(!water.blocked(q.x,q.z,.42));assert(Math.hypot(a[0].x-a[1].x,a[0].z-a[1].z)>1.1);
   const v=seen[j];if(q.swim<.03){v.land++;if(q.walk>.5)v.walk++}if(q.swim>.96){v.water++;if(q.motion>.5)v.swim++}if(q.medium!==prev[j]){v.change++;prev[j]=q.medium}
  }
  if(a[0].activity!==a[1].activity)unsynced++;
  if(i%(fps*15)===0){const b=batch();drawSwans(b,a,POND,i/fps,POND);assert.equal(b.swanNeck.length,2);for(const o of Object.values(b).flat())assert(o.m.every(Number.isFinite));}
 }
 for(const v of seen){assert(v.land>fps*3&&v.water>fps*5&&v.walk>fps*2&&v.swim>fps*3&&v.change>=3,JSON.stringify(v))}
 assert(unsynced>fps*70);
}
console.log('PASS: Sparkle Pond animated water, safe bench, lily geometry, two separate swans swimming/walking/entering/exiting at 15/30/60 FPS, continuous neck mesh and clear obstacle avoidance.');

// Reference pose: raised pair of feathered sails, lowered bill, submerged feet,
// graceful continuous neck that bends back before sweeping forward to the head.
for(const mesh of [swanNeckMesh(),swanBodyMesh(),swanSailMesh(),swanFeatherMesh()]){
 assert(mesh.p.every(Number.isFinite)&&mesh.n.every(Number.isFinite));
 assert(mesh.ix.every(i=>i<mesh.p.length/3));
}
const example=makeSwans(POND)[0],walking=batch(),swimming=batch();
swanModel(walking,{...example,x:0,z:0,face:0,swim:0,walk:1,phase:.25},0);
swanModel(swimming,{...example,x:0,z:0,face:0,swim:1,walk:0},0);
assert.equal(walking.swanSail.length,2);assert.equal(swimming.swanSail.length,2);
assert.equal(swimming.swanBody.length,1);assert.equal(swimming.swanFeather.length,7); // tail and bill only; feather relief integrated in wing mesh
const wing=swanSailMesh(),maxY=(b)=>Math.max(...b.swanSail.flatMap(o=>Array.from({length:wing.p.length/3},(_,i)=>transform(o.m,wing.p.slice(i*3,i*3+3))[1])));
assert(maxY(swimming)-swanPose(1).bodySink>maxY(walking)+.25);
assert(swimming.silk.length<walking.silk.length,'feet must be tucked under while swimming');
assert(swanPose(1).headPitch>swanPose(0).headPitch+.45);
assert(swanPose(1).wingRoll<0&&swanPose(0).wingRoll>0,'swimming wings should lean in, not spread like sails');
for(let i=1;i<=100;i++){
 const a=swanPose((i-1)/100),b=swanPose(i/100);
 assert(b.wingHeight>=a.wingHeight&&b.wingHeight-a.wingHeight<.025&&Math.abs(b.headPitch-a.headPitch)<.02);
}
console.log('PASS: tall arched swimming wings, layered feathers, downward bill, submerged feet, stable continuous wading pose.');

import assert from 'node:assert/strict';
import {buildWorld,POND} from '../valley-art.js';
import {DUCK_POND,duckPondLevel,duckBankApproach,FARM,makeFarmHerd,updateFarmHerd,drawFarm} from '../valley-farm.js';
import {makeCollision,moveBody,nearestFree,PLAYER_RADIUS,PET_RADIUS,routeTo,clearLine} from '../valley-physics.js';
import {animalModel} from '../valley-animals.js';
import {batch,pondDiscMesh} from '../valley-engine.js';
const w=buildWorld(),c=makeCollision(w.colliders,POND),water=makeCollision(w.colliders,null);
const p=DUCK_POND;
for(const r of [PLAYER_RADIUS,PET_RADIUS,.58]){
 for(let i=0;i<32;i++){const a=i*Math.PI/16;assert(c.blocked(p.x+Math.cos(a)*p.rx*.98,p.z+Math.sin(a)*p.rz*.98,r));assert(water.blocked(p.x+Math.cos(a)*p.rx*.98,p.z+Math.sin(a)*p.rz*.98,r));}
 for(let i=0;i<16;i++){const a=i*Math.PI/8,body={x:p.x+Math.cos(a)*(p.rx+1.2),z:p.z+Math.sin(a)*(p.rz+1.2)};
  if(c.blocked(body.x,body.z,r))continue;moveBody(body,p.x-body.x,p.z-body.z,c.blocked,r);assert(duckPondLevel(body.x,body.z)>1);assert(!c.blocked(body.x,body.z,r));}
 const safe=nearestFree(p.x,p.z,c.blocked,r,7);assert(safe&&duckPondLevel(safe.x,safe.z)>1);
}
// Tap-to-walk routes around the water rather than crossing through it.
const a={x:p.x,z:p.z-p.rz-1.2},b={x:p.x,z:p.z+p.rz+1.2},route=routeTo(a,b,c.blocked);
assert(route.length>1);let previous=a;for(const q of route){assert(clearLine(previous,q,c.blocked));previous=q}
// Use the actual local map fixtures and separate mutable body shapes.
const shapes=w.colliders.filter(s=>s.kind==='coast'||Math.hypot(s.x-p.x,s.z-p.z)<21);
const ducks=makeFarmHerd(shapes).filter(a=>a.id==='duck');assert.equal(ducks.length,3);
const stats=ducks.map(d=>({last:d.duckMedium,in:0,out:0,walk:0,swim:0,first:null,trace:[]}));
let mixed=0;for(let i=0;i<5400;i++){
 updateFarmHerd(ducks,shapes,FARM,null,1/30);
 if(new Set(ducks.map(a=>a.duckActivity)).size>=2)mixed++;
 for(let j=0;j<ducks.length;j++){
  const d=ducks[j],s=stats[j];
  assert(Number.isFinite(d.x+d.z+d.swimBlend+d.dip));assert(d.swimBlend>=0&&d.swimBlend<=1);
  assert.equal(d.x,d.shape.x);assert.equal(d.z,d.shape.z);
  if(d.duckMedium!==s.last){s.first??=i;d.duckMedium==='water'?s.in++:s.out++;s.last=d.duckMedium;}
  if(d.swimBlend>.95&&d.duckMotion>.1)s.swim++;if(d.swimBlend<.05&&d.walk>.1)s.walk++;
  if(i%30===0)s.trace.push(d.duckActivity);
  const bank=duckBankApproach(d);assert(duckPondLevel(bank.x,bank.z)>1.15);
 }
}
for(const s of stats)assert(s.in>=2&&s.out>=2&&s.walk>90&&s.swim>90,JSON.stringify(s));
assert.equal(new Set(stats.map(s=>s.first)).size,3);assert.equal(new Set(stats.map(s=>s.trace.join(','))).size,3);assert(mixed>5400*.8);
const ground=batch(),waterBird=batch();animalModel(ground,{id:'duck',x:0,z:0,swimBlend:0,walk:1,gaitPhase:.24},0);animalModel(waterBird,{id:'duck',x:0,z:0,swimBlend:1,walk:0},0);
assert(ground.silk.length>waterBird.silk.length);for(const d of [ground,waterBird])for(const o of Object.values(d).flat())assert(o.m.every(Number.isFinite));
console.log('PASS: farm pond blocks player, pets and mounts, safe save recovery and bank routes, each duck independently walks/swims and enters/exits at least twice, articulated webbed feet and blended waterline.');

// Water, shoreline and all lily pads use actual registered curved meshes.
const farmMesh=k=>w.b[k].filter(o=>duckPondLevel(o.m[12],o.m[14])<1);
assert.equal(farmMesh('pondBank').length,1);assert.equal(farmMesh('pondWater').length,1);assert.equal(farmMesh('pondLily').length,6);
const surface=farmMesh('pondWater')[0].m;
assert(Math.abs(surface[12]-p.x)<1e-5&&Math.abs(surface[14]-p.z)<1e-5);
assert(Math.abs(surface[0]-p.rx)<1e-5&&Math.abs(surface[10]-p.rz)<1e-5);
for(const leaf of farmMesh('pondLily'))assert(duckPondLevel(leaf.m[12],leaf.m[14])<.85);
for(const notch of [false,true]){const mesh=pondDiscMesh(notch);assert.equal(mesh.ix.length,288);assert(mesh.p.every(Number.isFinite));assert(mesh.ix.every(i=>i<mesh.p.length/3));}
const swim={id:'duck',x:p.x,z:p.z,face:0,swimBlend:1,duckMotion:1,duckPhase:.4,memberIndex:0,r:.58};
const v1=batch(),v2=batch();drawFarm(v1,1,p,{},[swim]);drawFarm(v2,2,p,{},[{...swim,duckPhase:1.8}]);
assert(v1.fountainRing.length&&v2.fountainRing.length);assert.notDeepEqual(v1.fountainRing.map(o=>[...o.m]),v2.fountainRing.map(o=>[...o.m]));
console.log('PASS: precisely aligned water boundary, landscaped bank, six notched lily pads and animated wakes.');

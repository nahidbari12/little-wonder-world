import assert from 'node:assert/strict';
import {FARM,ANIMALS,HERD,normalizeFarm,feedAnimal,farmScenery,drawFarm} from '../valley-farm.js';
import {buildWorld,POND,TREASURES} from '../valley-art.js';
import {makeCollision,routeTo} from '../valley-physics.js';
import {batch} from '../valley-engine.js';
const farm=normalizeFarm();const c=makeCollision(buildWorld().colliders,POND);
assert(!c.blocked(FARM.x,FARM.z));assert(routeTo({x:0,z:3},FARM,c.blocked).length);
assert.equal(HERD.length,14);for(const a of HERD){assert(c.blocked(a.x,a.z));assert(!c.blocked(a.x,a.az),a.id+' interaction point');assert(routeTo(FARM,{x:a.x,z:a.az},c.blocked).length,a.id+' accessible');}
for(const a of ANIMALS){assert(feedAnimal(farm,a.id));assert(!feedAnimal(farm,a.id));assert.equal(farm.fed[a.id],2)}
assert.equal(farm.friends.length,6);assert.deepEqual(normalizeFarm(JSON.parse(JSON.stringify(farm))),farm);
for(const t of [0,1,4,9]){const b=batch();drawFarm(b,t,FARM);for(const v of Object.values(b))for(const p of v)assert(p.m.every(Number.isFinite))}
console.log('PASS: all fourteen farm animal paths, collision bodies, rewards, save recovery and animated models.');
// Roaming: all 14 moving bodies stay in the farm, update collisions in place,
// and avoid each other and the player. Seeded simulation is repeatable.
import {makeFarmHerd,updateFarmHerd} from '../valley-farm.js';
const shapes=buildWorld().colliders,herd=makeFarmHerd(shapes),start=herd.map(a=>({x:a.x,z:a.z}));const maxDistance=herd.map(()=>0);let seed=1287;const rng=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
for(let i=0;i<1000;i++){updateFarmHerd(herd,shapes,{x:5,z:28.5},{x:5.8,z:28.5},.1,false,rng);for(const [j,a] of herd.entries()){maxDistance[j]=Math.max(maxDistance[j],Math.hypot(a.x-start[j].x,a.z-start[j].z));assert(a.x>=-2.9+a.r&&a.x<=13-a.r&&a.z>=24.65+a.r&&a.z<=32.7-a.r);assert.equal(a.shape.x,a.x);assert.equal(a.shape.z,a.z);assert(Math.hypot(a.x-5,a.z-28.5)>=a.r+.55-.001)}}
assert(maxDistance.every(d=>d>1),'every animal wanders');
console.log('PASS: 100 simulated seconds of independent farm roaming and synchronized colliders.');

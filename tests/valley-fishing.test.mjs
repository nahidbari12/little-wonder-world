import assert from 'node:assert/strict';
import {FISH,normalizeFishing,freshCast,fishStep,recordCatch,REEL_STEPS} from '../valley-fishing.js';
const book=normalizeFishing();
assert.equal(Object.values(book.counts).reduce((a,b)=>a+b,0),0);
for(let i=0;i<FISH.length;i++){
 let cast=freshCast();assert.equal(fishStep(cast,'reel',book),cast);assert(!recordCatch(book,cast));
 cast=fishStep(cast,'cast',book,()=>0);assert.equal(cast.fish.id,FISH[i].id);assert.equal(cast.phase,'bite');
 assert.equal(fishStep(cast,'reel',book),cast);cast=fishStep(cast,'bite',book);
 for(let r=0;r<REEL_STEPS;r++){assert(!recordCatch(book,cast));cast=fishStep(cast,'reel',book)}
 assert.equal(cast.phase,'caught');assert(recordCatch(book,cast));assert(!recordCatch(book,cast));
}
assert.equal(Object.values(book.counts).filter(v=>v===1).length,6);
assert.deepEqual(normalizeFishing(JSON.parse(JSON.stringify(book))),book);
assert.equal(normalizeFishing({counts:{sun:-1,cherry:Infinity,moon:3.9}}).counts.moon,3);
let cast=fishStep(freshCast(),'cast',book,()=>.99);assert.equal(cast.fish.id,'rainbow');
console.log('PASS: all six discoveries, three-step reeling, no early or duplicate rewards, and persistent book.');
import {drawFishing,fishingRig,FISH_DOCK} from '../valley-fishing.js';
import {batch} from '../valley-engine.js';
import {buildWorld,POND} from '../valley-art.js';
import {makeCollision} from '../valley-physics.js';
assert(!makeCollision(buildWorld().colliders,POND).blocked(FISH_DOCK.x,FISH_DOCK.z));
for(const q of FISH)for(const phase of ['cast','bite','reel','recorded']){const session={phase,fish:q,reels:phase==='recorded'?3:1};const rig=fishingRig(1,session);assert(Object.values(rig).flat().every(Number.isFinite));const b=batch();drawFishing(b,2,session);for(const entries of Object.values(b))for(const part of entries)assert(part.m.every(Number.isFinite))}
console.log('PASS: accessible fishing dock and all in-world fishing poses and fish models.');

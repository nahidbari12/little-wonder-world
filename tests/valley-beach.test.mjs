import assert from 'node:assert/strict';
import {BEACH_ITEMS,makeBeach,updateBeach,drawBeach} from '../valley-beach.js';
import {BEACH} from '../valley-layout.js';
import {buildWorld,POND,LOCATIONS} from '../valley-art.js';
import {makeCollision,routeTo,overlaps} from '../valley-physics.js';
import {normalizeForest,gatherForest,FOREST_REGROW} from '../valley-forest.js';
import {batch} from '../valley-engine.js';
const w=buildWorld(),c=makeCollision(w.colliders,POND),herd=makeBeach(w.colliders),start=herd.map(q=>({...q})),moved=herd.map(()=>0);
assert(LOCATIONS.some(q=>q.id==='beach'));assert(!c.blocked(BEACH.x,BEACH.z));assert(c.blocked(-49,36));
const state=normalizeForest({materials:{wood:7}}),now=Date.now();
for(const q of BEACH_ITEMS){assert(!c.blocked(q.x,q.z));assert(routeTo(BEACH,q,c.blocked).length);assert(gatherForest(state,q.id,now));assert(!gatherForest(state,q.id,now+5));assert(gatherForest(state,q.id,now+FOREST_REGROW))}
assert.equal(state.materials.shell,12);assert.equal(normalizeForest(JSON.parse(JSON.stringify(state))).materials.wood,7);
let seed=812;const rng=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
for(let i=0;i<1300;i++){updateBeach(herd,w.colliders,BEACH,{x:-35,z:33},.1,rng);for(const [j,q] of herd.entries()){assert(q.x>=-43.5&&q.x<=-34.5&&q.z>=23&&q.z<=49);assert.equal(q.shape.x,q.x);assert.equal(q.shape.z,q.z);assert(w.colliders.every(s=>s===q.shape||!overlaps(s,q.x,q.z,q.r)),q.id);moved[j]=Math.max(moved[j],Math.hypot(q.x-start[j].x,q.z-start[j].z))}}
assert(moved.every(d=>d>1));const b=batch();drawBeach(b,2,BEACH,normalizeForest(),herd);for(const items of Object.values(b))for(const p of items)assert(p.m.every(Number.isFinite));
console.log('PASS: beach travel and shell reachability, renewable shells, ocean barrier, four independently roaming crabs and finite seagull/wave transforms.');

import assert from 'node:assert/strict';
import {FOREST_ITEMS,FOREST_REGROW,normalizeForest,gatherForest,makeWoodland,updateWoodland,drawForest} from '../valley-forest.js';
import {buildWorld,LOCATIONS,POND,TRACK,GARDEN,HOME} from '../valley-art.js';
import {WORLD_LIMIT,FOREST,FOREST_SHIFT,FARM_DZ,PLAY_DX,TRACK_DX,TRACK_DZ,GARDEN_DX} from '../valley-layout.js';
import {makeCollision,routeTo,clearLine,overlaps} from '../valley-physics.js';
import {normalizeValley} from '../valley.js';
import {FARM} from '../valley-farm.js';
import {batch} from '../valley-engine.js';
const w=buildWorld(),c=makeCollision(w.colliders,POND);
assert(WORLD_LIMIT===107);assert(!c.blocked(50,0));assert(!c.blocked(90,0));assert(c.blocked(108,0));
for(const q of LOCATIONS){assert(!c.blocked(q.x,q.z));const r=routeTo({x:0,z:3},q,c.blocked);assert(r.length,q.id)}
const forest=normalizeForest(),now=Date.now();
for(const q of FOREST_ITEMS){assert(!c.blocked(q.x,q.z),q.id);assert(routeTo(FOREST,q,c.blocked).length,q.id);assert(gatherForest(forest,q.id,now));assert(!gatherForest(forest,q.id,now+1));assert(gatherForest(forest,q.id,now+FOREST_REGROW))}
assert.deepEqual(normalizeForest(JSON.parse(JSON.stringify(forest))).materials,{wood:6,acorn:6,pinecone:4,shell:12});
const herd=makeWoodland(w.colliders),start=herd.map(q=>({...q})),moved=herd.map(()=>0);let seed=123;
const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
for(let i=0;i<1500;i++){updateWoodland(herd,w.colliders,FOREST,{x:1,z:FOREST.z},.1,rand);for(const [j,q] of herd.entries()){moved[j]=Math.max(moved[j],Math.hypot(q.x-start[j].x,q.z-start[j].z));assert(Math.abs(q.x)<15&&q.z>=-50+FOREST_SHIFT&&q.z<=-31+FOREST_SHIFT);assert.equal(q.shape.x,q.x);assert.equal(q.shape.z,q.z);assert(w.colliders.every(s=>s===q.shape||!overlaps(s,q.x,q.z,q.r)),q.id+' collision')}}
assert(moved.every(d=>d>1),'all woodland animals wander');
const b=batch();drawForest(b,2,FOREST,normalizeForest(),herd);for(const q of Object.values(b))for(const p of q)assert(p.m.every(Number.isFinite));
const legacy={x:5,z:27.5,found:[2],builds:[{type:'block',x:-22,z:16,y:0}]};const migrated=normalizeValley(legacy);assert.equal(migrated.z,27.5+FARM_DZ);assert.deepEqual(migrated.found,[2]);assert.equal(migrated.builds.length,1);assert.equal(normalizeValley(migrated).z,27.5+FARM_DZ);
assert.equal(normalizeValley({x:26.7,z:24.1}).x,26.7+TRACK_DX);
assert.equal(normalizeValley({x:23,z:12}).x,23+PLAY_DX);
assert.equal(normalizeValley({x:-22,z:-12}).x,-22+GARDEN_DX);
assert.equal(normalizeValley({x:-22,z:16}).x,-22);
console.log('PASS: expanded map, every district reachable, renewable forest materials, eight roaming animals, collision alignment, saved position migration and preserved builds.');

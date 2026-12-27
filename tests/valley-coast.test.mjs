import assert from 'node:assert/strict';
import {coastX,WORLD_LIMIT,BEACH,FOREST,SCENIC,migratePosition} from '../valley-layout.js';
import {buildWorld,POND,LOCATIONS} from '../valley-art.js';
import {makeCollision,routeTo} from '../valley-physics.js';
import {normalizeValley} from '../valley.js';
const w=buildWorld(),c=makeCollision(w.colliders,POND);
assert.equal(WORLD_LIMIT*2,214);assert.equal(w.b.terrain.length,1);assert.equal(w.colliders.filter(q=>q.kind==='coast').length,1);
for(let z=-100;z<=100;z+=2){let x=coastX(z);assert(c.blocked(x-.5,z),z);assert(!c.cameraBlocked(x-3,2,z));}
assert(!c.blocked(BEACH.x,BEACH.z));assert(!c.blocked(96,0));
for(const q of [...SCENIC,BEACH,FOREST]){assert(!c.blocked(q.x,q.z),q.id);assert(routeTo({x:0,z:3},q,c.blocked).length,q.id)}
const migrated=normalizeValley({layoutVersion:2,x:-36,z:33,found:[1,4],builds:[{type:'tree',x:-23,z:17,y:0}]});assert.equal(migrated.x,BEACH.x);assert.equal(migrated.z,BEACH.z);assert.deepEqual(migrated.found,[1,4]);assert.equal(migrated.builds.length,1);assert.deepEqual(migratePosition(migrated.x,migrated.z,3),{x:BEACH.x,z:BEACH.z});
assert(LOCATIONS.length===12);
console.log('PASS: doubled world dimensions, continuous ocean collision, scenic access, and version 45 save migration.');

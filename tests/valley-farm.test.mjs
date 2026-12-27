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

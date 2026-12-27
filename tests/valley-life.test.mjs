import assert from 'node:assert/strict';
import {batch} from '../valley-engine.js';
import {buildWorld,POND} from '../valley-art.js';
import {makeCollision,nearestFree,routeTo} from '../valley-physics.js';
import {LANDMARKS,EGGS,BUTTERFLIES,SEEDS,GIFTS,normalizeLife,nextGift,dayKey,cropProgress,lifeScenery,drawLife,makeIsland,drawIsland,butterflyPos} from '../valley-life.js';
import {roomCollision,makeRoom} from '../valley-expansion.js';
const s=normalizeLife({eggs:['peach','bad','peach'],companion:'bad',gifts:['rose'],giftDecor:'mint',seed:['carrot','bad','tulip'],cropAt:[5000,2000,5000],lights:{bedroom:false}});
assert.deepEqual(s.eggs,['peach']);assert.equal(s.companion,null);assert.equal(s.giftDecor,null);assert.deepEqual(s.seed,['carrot','sunflower','tulip']);assert.equal(s.lights.bedroom,false);
assert(cropProgress(s,0,2500)>.4);assert.equal(cropProgress(s,0,5000),1);
const today=new Date(2026,11,27);assert.equal(nextGift(s,today).id,'mint');s.giftDate=dayKey(today);assert.equal(nextGift(s,today),null);assert(nextGift(s,new Date(2026,11,28)));
const w=buildWorld(),l=lifeScenery(),c=makeCollision([...w.colliders,...l.colliders],POND);
for(const q of [...LANDMARKS,...EGGS,...BUTTERFLIES]){const p=nearestFree(q.x,q.z,c.blocked,.36,2);assert(p&&Math.hypot(p.x-q.x,p.z-q.z)<1.0,q.id);assert(routeTo({x:0,z:3},p,c.blocked).length,q.id+' reachable')}
const rail=[{x:9,z:9},{x:12,z:5},{x:21,z:-7},{x:8,z:-18},{x:-10,z:-19},{x:-22,z:-12},{x:-16,z:5},{x:9,z:9}];for(let i=1;i<rail.length;i++){const a=nearestFree(rail[i-1].x,rail[i-1].z,c.blocked),b=nearestFree(rail[i].x,rail[i].z,c.blocked);assert(routeTo(a,b,c.blocked).length,'train segment '+i)}
const island=makeIsland(s),ic=roomCollision(island);assert(ic.blocked(5.3,0));assert(!ic.blocked(0,3.1));for(const a of island.acts){const p=nearestFree(a.x,a.z,ic.blocked);assert(p&&routeTo({x:0,z:3.1},p,ic.blocked).length)}
for(const id of ['living','kitchen','bedroom'])for(let layout=0;layout<3;layout++){const r=makeRoom(id,{layout}),c=roomCollision(r);for(const a of r.acts){const p=nearestFree(a.x,a.z,c.blocked);assert(p&&routeTo({x:0,z:3.1},p,c.blocked).length, id+' '+layout+' '+a.label)}}
for(let t=0;t<12;t+=.3){const b=batch();drawLife(b,t,{...s,birdhouse:true,picnics:1,giftDecor:'rose'},{x:0,z:0},{bowFeed:true,magic:true,stars:true,fireworks:true});drawIsland(b,t);for(const q of Object.values(b))for(const item of q)assert(item.m.every(Number.isFinite));for(const q of BUTTERFLIES)assert(Object.values(butterflyPos(q,t)).every(Number.isFinite))}
assert.equal(SEEDS.length,6);assert.equal(GIFTS.length,7);assert.equal(EGGS.length,5);assert.equal(BUTTERFLIES.length,6);
console.log('PASS: life saves, crop maturity, local daily gifts, 18 accessible discovery/interaction sites, rail route, island boundaries, 9 furniture layouts and finite animation transforms.');

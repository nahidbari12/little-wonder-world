import assert from 'node:assert/strict';
import {normalizeBoy,BOY_CHOICES,selectedAvatar} from '../avatar-style.js';
import {normalizeStory,WOOD,TREE,UPGRADES,treeCollision,drawStory,buildTree,collectWood,cloudUnlocked,claimUpgrade,missionProgress,makeCloudGarden} from '../wonder-story.js';
import {buildWorld,POND,avatar,TREASURES} from '../valley-art.js';
import {lifeScenery,LANDMARKS,EGGS,BUTTERFLIES} from '../valley-life.js';
import {makeCollision,routeTo,nearestFree} from '../valley-physics.js';
import {makeRoom,roomCollision} from '../valley-expansion.js';
import {batch} from '../valley-engine.js';
assert.equal(selectedAvatar(null),'girl');assert.equal(selectedAvatar('boy'),'boy');assert.equal(normalizeBoy({hair:99,outfit:88,skin:-1}).hair,5);
const s=normalizeStory();assert(!buildTree(s));assert(!cloudUnlocked(s));assert(!claimUpgrade(s,'pet',{},{}));
for(const q of WOOD){assert(collectWood(s,q.id));assert(!collectWood(s,q.id))};for(let i=0;i<3;i++)assert(buildTree(s));assert(!buildTree(s));assert(!cloudUnlocked(s));
assert(claimUpgrade(s,'pet',{hearts:1},{}));assert(claimUpgrade(s,'garden',{harvest:1},{}));assert(cloudUnlocked(s));assert(!claimUpgrade(s,'pet',{hearts:20},{}));assert(claimUpgrade(s,'explorer',{}, {rooms:['art']}));assert.equal(missionProgress('explorer',{}, {rooms:['cloud','treehouse']}),0);
s.applied.treehouse='pet';s.cloudTreasure=true;assert.deepEqual(normalizeStory(s),s);
const w=buildWorld(),life=lifeScenery(),c=makeCollision([...w.colliders,...life.colliders,...treeCollision()],POND);
for(const q of [...WOOD,{x:TREE.tx,z:TREE.tz},...LANDMARKS,...EGGS,...BUTTERFLIES,...TREASURES.map(([x,z])=>({x,z}))]){let p=nearestFree(q.x,q.z,c.blocked,.36,1.1);assert(p&&routeTo({x:0,z:3},p,c.blocked).length,'reachable '+(q.id||q.x))}
for(const room of ['treehouse','cloud','living','bedroom','kitchen'])for(const upgrade of ['pet','garden','explorer'])for(let layout=0;layout<3;layout++){const scene=makeRoom(room,{upgrade,layout,color:2}),col=roomCollision(scene);assert(!col.blocked(0,3.1));for(const a of scene.acts){const p=nearestFree(a.x,a.z,col.blocked,.36,.8);assert(p&&routeTo({x:0,z:3.1},p,col.blocked).length,room+' '+a.label)}for(const v of Object.values(scene.b))for(const o of v)assert(o.m.every(Number.isFinite))}
for(let hair=0;hair<6;hair++)for(let outfit=0;outfit<12;outfit++){const b=batch();avatar(b,0,0,0,0,normalizeBoy({hair,outfit,accessory:hair,skin:hair}),1,.5,{crouch:.4});assert(b.face0.length+b.face1.length+b.face2.length+b.face3.length+b.face4.length+b.face5.length===1);assert.equal(b.dress.length,0);for(const v of Object.values(b))for(const o of v)assert(o.m.every(Number.isFinite))}
for(let step=0;step<=3;step++){let b=batch();drawStory(b,1,{...s,step});for(const v of Object.values(b))for(const o of v)assert(o.m.every(Number.isFinite))}
console.log('PASS: boy wardrobe 72 combinations, mission gating and rewards, saved upgrades, accessible wood and treehouse, 45 new room/furniture layouts, and pre-existing collectible reachability.');

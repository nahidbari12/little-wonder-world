import assert from 'node:assert/strict';
import {makePetGait,advancePetGait,petFollowTarget,petPaw,PET_STRIDE} from '../valley-motion.js';
import {petModel} from '../valley-art.js';
import {batch} from '../valley-engine.js';
const player={x:0,z:0,face:0},pet={x:1.3,z:0};
for(let i=0;i<3600;i++){player.face=i*.1;assert.equal(petFollowTarget(player,pet,false),null)}
for(const side of [-1,1]){player.face=0;assert.deepEqual(petFollowTarget(player,pet,true,side),{x:1.02*side,z:-.84})}
assert.deepEqual(petFollowTarget(player,{x:5,z:0},false),{x:1.35,z:0});
for(const fps of [15,30,60,120]){
 const g=makePetGait();for(let i=0;i<fps;i++)advancePetGait(g,2/fps,1/fps);
 assert(Math.abs(g.phase-(2/PET_STRIDE)%1)<1e-8);assert(g.weight>.99);
 const phase=g.phase;for(let i=0;i<fps;i++)advancePetGait(g,0,1/fps);
 assert.equal(g.phase,phase);assert(g.weight<.001);
 advancePetGait(g,20,1/fps);assert.equal(g.phase,phase);
}
for(let i=0;i<100;i++){
 const g={phase:i/100,weight:1,speed:2};
 const paws=[-1,1].flatMap(s=>[-1,1].map(f=>petPaw(g,s,f)));
 assert(paws.every(p=>Number.isFinite(p.offset)&&p.lift>=0&&p.lift<=.131));assert(paws.filter(p=>p.lift===0).length>=2);
 for(let animal=0;animal<5;animal++){const b=batch();petModel(b,0,0,0,0,{animal,style:0},i/60,1,0,0,'',g);for(const list of Object.values(b))for(const q of list)assert(q.m.every(Number.isFinite)&&q.color.every(Number.isFinite))}
}
console.log('PASS: stationary companions never orbit, both follow sides, distance-driven gait across four frame rates, teleport safety, 500 animated pet renders.');

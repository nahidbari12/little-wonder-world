import assert from 'node:assert/strict';
import {contextualWorldLabel} from '../valley-polish.js';
import {farmScenery,DUCK_POND} from '../valley-farm.js';

const player={x:0,z:0},duck={kind:'farmAnimal',q:{id:'duck',member:'duck-2'},x:1,z:0,r:1.68,label:'Duck',icon:'🦆'};
assert.equal(contextualWorldLabel(null,player),null);
assert.equal(contextualWorldLabel({...duck,x:5},player),null);
assert.equal(contextualWorldLabel({...duck,x:1.68},player),null);
assert.equal(contextualWorldLabel(duck,player,{suppressed:true}),null);
assert.deepEqual(contextualWorldLabel(duck,player),{x:1,y:1.25,z:0,name:'Duck',icon:'🦆'});
// The marker follows the exact individual that the action button selected.
assert.equal(contextualWorldLabel({...duck,x:.35,z:1.1,q:{id:'duck',member:'duck-3'}},player).z,1.1);
const gate={kind:'portal',x:0,z:1,r:2.3,label:'Enter shop',icon:'🍬',portal:{x:0,z:2.5,name:'Candy shop'}};
assert.deepEqual(contextualWorldLabel(gate,player),{x:0,z:2.5,y:3.7,name:'Candy shop',icon:'🍬'});
assert.equal(contextualWorldLabel({kind:'exit',x:0,z:1,r:2,label:'Exit',icon:'🚪'},player,{room:true}).y,.92);
assert.equal(contextualWorldLabel({kind:'dismount',label:'Stop train'},player),null);
// The actual rendered and collision bench orientation agree; its forward axis points at the pond.
const {b,colliders}=farmScenery();
const bench=colliders.filter(q=>q.name==='farm bench').sort((a,b)=>Math.hypot(a.x-DUCK_POND.x,a.z-DUCK_POND.z)-Math.hypot(b.x-DUCK_POND.x,b.z-DUCK_POND.z))[0];
const dx=DUCK_POND.x-bench.x,dz=DUCK_POND.z-bench.z,d=Math.hypot(dx,dz);
assert(Math.sin(bench.yaw)*dx/d+Math.cos(bench.yaw)*dz/d>.999);
const back=b.box.find(q=>Math.abs(q.m[13]-.85)<.0001&&Math.hypot(q.m[12]-bench.x,q.m[14]-bench.z)<.35);
assert(back);assert((back.m[12]-bench.x)*dx+(back.m[14]-bench.z)*dz<0);
console.log('PASS: proximity-only interaction labels and pond-facing bench.');

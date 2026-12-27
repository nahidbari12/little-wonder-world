import assert from 'node:assert/strict';
import {makeMotion,beginJump,advanceJump,advanceGait,jumpPose,jumpLeg,jumpHipOffset,frameScale,resetJump,JUMP_PREP,JUMP_RECOVER} from '../valley-motion.js';
import {avatar,CLOTHES} from '../valley-art.js';
import {batch} from '../valley-engine.js';
import {circle,rect,makeCollision,moveBody,followCamera,stableCamera} from '../valley-physics.js';
for(const boost of [false,true])for(const fps of [15,24,30,60,120]){
 const m=makeMotion();assert(beginJump(m,boost));assert(!beginJump(m));let max=0,land=0,steps=0,poses=[];
 while(m.jump){const r=advanceJump(m,1/fps);assert(r.height>=0);max=Math.max(max,r.height);land+=+r.landed;const p=jumpPose(m);if(p){poses.push(p);for(const side of [-1,1])assert(Object.values(jumpLeg(p,side)).every(Number.isFinite));assert(jumpHipOffset(p)>=-.25)}assert(++steps<200)}
 assert.equal(land,1);assert(Math.abs(max-(boost?1.35:.81))<.025);assert(poses.some(p=>p.hip<-.4));assert(poses.some(p=>p.arm<-1));assert(poses.some(p=>p.grounded&&p.knee>.7));assert(beginJump(m));resetJump(m);assert(!m.jump)
}
const m=makeMotion();for(let i=0;i<60;i++)advanceGait(m,2/60,1/60);assert(m.weight>.8&&m.run<.2);for(let i=0;i<60;i++)advanceGait(m,4.8/60,1/60);assert(m.run>.95);const phase=m.phase;for(let i=0;i<60;i++)advanceGait(m,0,1/60);assert(m.weight<.01);assert.equal(m.phase,phase);
for(let boy of [false,true])for(let outfit=0;outfit<CLOTHES.length;outfit++)for(let i=0;i<20;i++){
 const m=makeMotion();beginJump(m);advanceJump(m,i*.058);const b=batch();avatar(b,0,.5,0,.3,{boy,skin:2,hair:outfit%6,hairColor:4,outfit,shoes:1,accessory:3},1,0,{jump:jumpPose(m),gait:m,jumpHeight:.5});for(const list of Object.values(b))for(const q of list)assert(q.m.every(Number.isFinite)&&q.color.every(Number.isFinite));
}
const c=makeCollision([rect(0,0,.1,2,0,3,'thin fence'),circle(2,2,.8,3,'tree')],null);
for(let i=0;i<30;i++){const body={x:-2,z:-1+i*.03};moveBody(body,6,1,c.blocked);assert(!c.blocked(body.x,body.z));assert(body.x<0)}
const origin=[-2,1.45,0],desired=[4,5,5],safe=stableCamera(origin,desired,c.cameraBlocked);let current=[-2,5,9];for(let i=0;i<60;i++){current=followCamera(origin,current,safe,c.cameraBlocked,.0167);assert(!c.cameraBlocked(...current,.15));assert(Math.hypot(...current.map((x,i)=>x-origin[i]))>=5.8)}
assert(frameScale(1,50,true)<1);assert(frameScale(.68,16,true)>.68);
console.log('PASS: 10 jump timing combinations, no double jump, two landing types, walk/run/stop transitions, 480 wardrobe jump renders, swept collision and 60 safe camera transitions, adaptive quality.');

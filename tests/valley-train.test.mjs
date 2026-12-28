import assert from 'node:assert/strict';
import {planTrain,makeTrain,stepTrain,passengerPose,drawSteamTrain,trainExit,requestTrainStop,TRAIN_SPEED,BOARD_TIME,EXIT_TIME} from '../valley-train.js';
import {batch} from '../valley-engine.js';
import {buildWorld,LOCATIONS,POND} from '../valley-art.js';
import {stationFor} from '../valley-finale.js';
import {makeCollision} from '../valley-physics.js';
const open=()=>false,pet={x:-.7,z:.1},friend={x:.7,z:.1},start={x:0,z:0,face:0},dest={x:0,z:30};
const created=planTrain(start,dest,open);assert(created);
let times=[];
for(const fps of [15,30,60,120]){
 const r=makeTrain(created,start,pet,friend,dest);
 let t=0;while(r.phase!=='done'&&t<30){stepTrain(r,1/fps,open);t+=1/fps;assert(r.speed<=TRAIN_SPEED+.01);for(let i=0;i<3;i++){const p=passengerPose(r,i);assert(Object.values(p).every(Number.isFinite));assert(p.y>=0)}}
 assert(r.arrived);assert.equal(r.phase,'done');assert(t>BOARD_TIME+EXIT_TIME+30/11.5);times.push(t);assert(Math.hypot(r.x-dest.x,r.z-dest.z)<.1)
}
assert(Math.max(...times)-Math.min(...times)<.35);
let r=makeTrain(created,start,pet,friend,dest);for(let i=0;i<180;i++)stepTrain(r,1/60,open);
assert.equal(r.phase,'travel');trainExit(r,open);assert.equal(r.phase,'exit');assert.equal(r.speed,0);assert(!r.arrived);
const b=batch();drawSteamTrain(b,r,1);assert(b.cylinder.length>=15);assert(b.silk.length>=10);for(const parts of Object.values(b))for(const p of parts)assert(p.m.every(Number.isFinite));
const world=buildWorld(),collision=makeCollision(world.colliders,POND),blocked=(x,z,r)=>collision.blocked(x,z,r);
const byId=id=>LOCATIONS.find(x=>x.id===id);
for(const [a,b] of [['home','garden'],['village','farm'],['farm','forest'],['forest','beach'],['beach','village'],['garden','pond']]){
 const from=byId(a),q=stationFor(byId(b)),plan=planTrain(from,{x:q.x,z:q.z+1},blocked);
 assert(plan,a+' to '+b);const r=makeTrain(plan,from,pet,friend,b);for(let k=0;k<12000&&r.phase!=='done';k++){stepTrain(r,1/30,blocked);assert(!blocked(r.x,r.z,plan.radius),a+' '+b+' '+r.x+' '+r.z+' '+plan.radius);}assert.equal(r.phase,'done');
}
console.log('PASS: train acceleration/braking, stop, boarding and arrival poses, wheel/steam geometry, six real map routes, 15/30/60/120 FPS.');

for(const fps of [15,30,60,120]){
 const ride=makeTrain(created,start,pet,friend,dest);
 for(let i=0;i<fps*.7;i++)stepTrain(ride,1/fps,open);
 const before=[0,1,2].map(i=>passengerPose(ride,i));requestTrainStop(ride,open);
 for(let i=0;i<3;i++){const after=passengerPose(ride,i);assert(Math.hypot(after.x-before[i].x,after.y-before[i].y,after.z-before[i].z)<1e-6)}
 while(ride.phase!=='done')stepTrain(ride,1/fps,open);
 for(let i=0;i<3;i++){const p=passengerPose(ride,i);assert.equal(p.x,ride.origins[i].x);assert.equal(p.z,ride.origins[i].z);assert.equal(p.y,0)}
 const stop=makeTrain(created,start,pet,friend,dest);for(let i=0;i<fps*4;i++)stepTrain(stop,1/fps,open);const distance=stop.distance,speed=stop.speed;requestTrainStop(stop,open);assert.equal(stop.phase,'brake');assert.equal(stop.speed,speed);
 while(stop.phase==='brake')stepTrain(stop,1/fps,open);
 assert(stop.distance>distance);assert.equal(stop.speed,0);assert.equal(stop.phase,'exit');
}
console.log('PASS: boarding cancellation preserves exact passenger pose; manual stop brakes smoothly at four frame rates.');

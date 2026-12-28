import assert from 'node:assert/strict';
import {directTrainCamera,trainFramingPoints,projectTrainPoints,blendRailShot} from '../valley-train-camera.js';
import {makeTrain,stepTrain,trainExit} from '../valley-train.js';
const p={x:0,z:0,face:0},pet={x:-1.5,z:.65,face:0},friend={x:1.5,z:.5,face:0};
const route={start:{x:0,z:0},route:[{x:0,z:12},{x:9,z:12},{x:9,z:0},{x:-10,z:0}],radius:.9};
const clear=()=>false;
const verify=(train,shot,aspect,hasFriend)=>{for(const q of projectTrainPoints(trainFramingPoints(train,hasFriend),shot,aspect)){
 assert(q.depth>0);assert(q.x>=shot.rect.left-.0001&&q.x<=shot.rect.right+.0001,JSON.stringify(q));
 assert(q.y>=shot.rect.top-.0001&&q.y<=shot.rect.bottom+.0001,JSON.stringify(q));
}};
let samples=0;
for(const aspect of [.43,.462,.56,.75,1.33,1.78,2.10]){
 for(const fps of [15,30,60,120]){
  const r=makeTrain(route,p,pet,friend,{}),state={};let i=0;
  while(r.phase!=='done'&&i++<fps*30){stepTrain(r,1/fps,clear);if(i%Math.max(1,Math.floor(fps/15)))continue;
   const shot=directTrainCamera(r,state,1/fps,{aspect,top:aspect<.9?.24:.15,bottom:.82,hasFriend:true});
   verify(r,shot,aspect,true);samples++;
  }
  assert.equal(r.phase,'done');
 }
}
// Translation at speed cannot cause world-space tracking lag.
const r=makeTrain(route,p,pet,friend,{});r.phase='travel';const state={};
const a=directTrainCamera(r,state,1/60,{aspect:.462}),dx=32,dz=-23;r.x+=dx;r.z+=dz;
const b=directTrainCamera(r,state,1/60,{aspect:.462});
assert(Math.abs(b.eye[0]-a.eye[0]-dx)<.001);assert(Math.abs(b.eye[2]-a.eye[2]-dz)<.001);
// Simulated tall obstruction in the preferred camera direction.
const obstruction=(x,y,z)=>x>r.x+2&&x<r.x+6&&z>r.z-1&&z<r.z+8&&y<4.5;
const c=directTrainCamera(r,{},1/60,{aspect:.462,cameraBlocked:obstruction});verify(r,c,.462,false);assert(!obstruction(...c.eye));
console.log('PASS: '+samples+' framed train shots across seven aspect ratios, boarding, travel, four turns, disembark, tracking translation and obstruction avoidance.');

// Orbit handoff keeps safe distance and has continuous eye/target/FOV endpoints.
for(const fps of [15,30,60,120]){
 const from={eye:[-11,6,4],target:[0,1,0],fov:Math.PI/3},to={eye:[9,8,4],target:[2,1.2,1],fov:.91};
 let previous=blendRailShot(from,to,0);
 for(let j=1;j<=fps*2;j++){const q=blendRailShot(from,to,j/(fps*2));assert(Math.hypot(...q.eye.map((v,i)=>v-q.target[i]))>8);assert(Math.hypot(...q.eye.map((v,i)=>v-previous.eye[i]))<2.2);previous=q}
 assert(Math.hypot(...previous.eye.map((v,i)=>v-to.eye[i]))<1e-6);assert(Math.abs(previous.fov-to.fov)<1e-6)
}
console.log('PASS: continuous orbit and FOV handoffs at four frame rates.');

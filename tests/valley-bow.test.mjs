import {BOW_HOUSE} from '../valley-layout.js?v=79';
import assert from 'node:assert/strict';
import {batch,transform} from '../valley-engine.js?v=79';
import {bowModel,bowWingPose} from '../valley-animals.js?v=79';
import {bowFlights,bowHouseFlight,drawBow} from '../valley-expansion.js?v=79';
import {LOCATIONS} from '../valley-art.js?v=79';
const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
let total=0,glides=0,flaps=0,prev=null;
for(let n=0;n<3600;n++){
 const t=n/30,flights=bowFlights(t);assert.equal(flights.length,1);
 for(let i=0;i<flights.length;i++){
  const q=flights[i],pose=bowWingPose(t,q.seed);
  assert(Object.values(q).every(Number.isFinite));
  assert(Math.hypot(q.vx,q.vz)>.5&&Math.hypot(q.vx,q.vz)<3.2);
  assert(Math.abs(q.bank)<=.49&&Math.abs(q.pitch)<=.25);
  assert(Math.abs(angle(q.yaw,Math.atan2(q.vx,q.vz)))<1e-10);
  if(prev){const p=prev[i],dt=1/30;assert(Math.hypot(q.x-p.x,q.z-p.z)<.12);assert(Math.abs(angle(q.yaw,p.yaw))<.04);assert(Math.abs((q.x-p.x)/dt-q.vx)<.04);assert(Math.abs((q.z-p.z)/dt-q.vz)<.04)}
  assert(pose.power>=-1e-8&&pose.power<=1+1e-8);
  if(pose.power<.02)glides++;if(pose.power>.98)flaps++;
  total++;
 }
 prev=flights;
}
assert(glides>total*.15&&flaps>total*.25);
let geometryFrames=0;
for(let i=0;i<240;i++){
 const q=bowFlights(i/30)[0],b=batch();bowModel(b,q,i/30);
 const parts=Object.values(b).flat();
 assert(parts.length===36);assert(b.cone.length===1);assert(!Object.keys(b).some(k=>/^bow\d/.test(k)));
 for(const p of parts){assert(p.m.every(Number.isFinite));assert(p.color.every(Number.isFinite));assert(Math.hypot(p.m[12]-q.x,p.m[13]-q.y,p.m[14]-q.z)<1)}
 // Real 3D bird includes two wings and two leaf surfaces, not an image plane.
 const wings=[...b.pigeonFlightWing,...b.pigeonPrimary];
 assert.equal(wings.length,4);const leaf=b.silk.filter(p=>p.color[0]===168/255&&p.color[1]===206/255);assert.equal(leaf.length,2);
 geometryFrames++;
}
for(let i=0;i<200;i++){const t=i*.1,a=bowHouseFlight(t,false),b=bowHouseFlight(t,true);assert.equal(a.x,b.x);assert.equal(a.y,b.y);assert.equal(a.z,b.z);assert(Math.hypot(a.x-BOW_HOUSE.flightX,a.z-BOW_HOUSE.flightZ)>.9);}
const home=LOCATIONS.find(q=>q.id==='home');let seen=0;
for(let i=0;i<24;i++){const a=i*Math.PI/12,b=batch(),c=batch(),eye=[home.x+8*Math.sin(a),5.5,home.z+8*Math.cos(a)],target=[home.x,1.1,home.z];drawBow(b,i,eye,target,true);drawBow(c,i,eye,target,false);const count=Object.values(b).flat().length;assert(count<=36);assert.equal(count,Object.values(c).flat().length);if(count)seen++}assert(seen>0);
console.log('PASS: '+total+' continuous single Bow flight samples, articulated gliding/flapping, '+geometryFrames+' complete 3D model frames, no duplicate birdhouse Bow.');

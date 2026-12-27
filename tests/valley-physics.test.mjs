import assert from 'node:assert/strict';
import {buildWorld,PORTALS,LOCATIONS,TREASURES,POND,GARDEN,avatar,petModel} from '../valley-art.js';
import {makeCollision,moveBody,nearestFree,routeTo,clearLine,companionSpot,safeCamera,buildCollider,overlaps,PLAYER_RADIUS,PET_RADIUS,rect,circle} from '../valley-physics.js';
import {batch} from '../valley-engine.js';
const world=buildWorld(),c=makeCollision(world.colliders,POND),blocked=c.blocked;
for(const id of ['cottage','fountain','bench','lamppost','fence','garden bed','dock post','rainbow arch','trampoline','seesaw','tree trunk','hill','rock','toadstool'])assert(world.colliders.some(q=>q.name===id),'missing '+id);
for(const q of world.colliders)if(q.name!=='hill')assert(blocked(q.x,q.z),q.name);
for(const q of LOCATIONS)assert(!blocked(q.x,q.z),'blocked spawn '+q.id);
for(const q of PORTALS)assert(!blocked(q.tx,q.tz),'blocked portal '+q.id);
for(const [i,[x,z]] of TREASURES.entries()){
 const q=nearestFree(x,z,blocked,PLAYER_RADIUS,1);
 assert(q&&Math.hypot(x-q.x,z-q.z)<.75,'unreachable treasure '+i);
 const path=routeTo({x:0,z:3},q,blocked);assert(path.length,'no route to treasure '+i);
}
for(const q of LOCATIONS){const path=routeTo({x:0,z:3},q,blocked);assert(path.length,'no route '+q.id);let pos={x:0,z:3};for(const p of path){assert(clearLine(pos,p,blocked));pos=p}}
for(const q of PORTALS)assert(routeTo({x:0,z:3},{x:q.tx,z:q.tz},blocked).length,'route to '+q.id);
assert(blocked(23,-12),'pond blocked');assert(!blocked(21,-9),'dock walkable');
const b={x:0,z:2.1};moveBody(b,0,-4,blocked);assert(b.z>=1.9,'swept collision through fountain');
const fence=makeCollision([rect(0,0,2,.06,0,.64,'fence')],null);const p={x:0,z:1};moveBody(p,0,-3,fence.blocked);assert(p.z>=.40,'thin fence collision');
for(const type of ['block','wall','roof','cottage','fence','tree','bench','lamp','fountain','star'])assert(buildCollider({type,x:0,z:0,y:0,rotation:0}),'missing build collider '+type);
c.setBuilds([{type:'wall',x:-22,z:16,rotation:Math.PI/2,y:0}]);assert(blocked(-22,16));c.setBuilds([]);assert(!blocked(-22,16));
const old=nearestFree(0,0,blocked);assert(old&&!blocked(old.x,old.z));
const spot=companionSpot({x:0,z:3},{x:1,z:4},0,blocked,PET_RADIUS,1.02);assert(spot&&!blocked(spot.x,spot.z,PET_RADIUS));
const camera=safeCamera([0,1,2],[0,1,-4],c.cameraBlocked);assert(camera[2]>1.55);
const scene=batch();for(let i=0;i<12;i++){avatar(scene,0,0,0,Math.PI/2,{hair:i%6,skin:i%6,outfit:i},i,0,{crouch:1,stroke:.5});petModel(scene,1.02,0,0,-Math.PI/2,{animal:i%5,style:i%9},i,0,1,1)}
for(const arr of Object.values(scene))for(const q of arr)assert(q.m.every(Number.isFinite));
console.log('PASS: solid scenery and builds, thin fences, pond/dock, every map location, every portal, all 18 reachable stars, safe camera, cuddle pose transforms.');

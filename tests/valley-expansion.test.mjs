import assert from 'node:assert/strict';
import {ROOMS,VEHICLES,FINDS,QUESTS,makeRoom,roomCollision,normalizeExpansion,questProgress,vehicleMesh,roomAnimation,atmosphere,bowFlights,drawBow} from '../valley-expansion.js';
import {buildWorld,POND,PORTALS,BUILD_ITEMS,buildItem} from '../valley-art.js';
import {batch} from '../valley-engine.js';
import {makeCollision,stableCamera,routeTo,nearestFree,PLAYER_RADIUS} from '../valley-physics.js';
const normal=normalizeExpansion({rooms:['sweet','oops','sweet'],finds:['shell','bad'],decor:{living:{color:99,layout:1}},weather:5,season:3});
assert.deepEqual(normal.rooms,['sweet']);assert.equal(normal.decor.living.color,5);assert.equal(normal.weather,2);assert.equal(questProgress(normal,QUESTS[0]),1);
assert.equal(Object.keys(ROOMS).length,12);assert.equal(VEHICLES.length,7);
const world=buildWorld(),collision=makeCollision(world.colliders,POND);
for(const [id,q] of Object.entries(ROOMS)){
 const scene=makeRoom(id, {color:3, layout:1,style:2}),c=roomCollision(scene);
 assert(!c.blocked(0,3.1),id+' entrance blocked');assert(c.blocked(6,0));assert(c.blocked(0,-5));
 for(const a of scene.acts){const dest=nearestFree(a.x,a.z,c.blocked,PLAYER_RADIUS,.8);assert(dest,id+' inaccessible '+a.label);assert(routeTo({x:0,z:3.1},dest,c.blocked).length,id+' unroutable '+a.label)}
 assert(scene.colliders.length>0);for(const list of Object.values(scene.b))for(const o of list){assert(o.m.every(Number.isFinite));assert(o.color.every(Number.isFinite))}
}
for(const q of FINDS){const n=nearestFree(q.x,q.z,collision.blocked,PLAYER_RADIUS,.8);assert(n&&Math.hypot(n.x-q.x,n.z-q.z)<.85,q.id+' unreachable')}
const b=batch();for(const q of VEHICLES)vehicleMesh(b,q.id,0,0,0,1,1,1);atmosphere(b,2,normal,{x:0,z:0});roomAnimation(b,'bakery',1,1);for(const q of BUILD_ITEMS)buildItem(b,{type:q.id,x:-22,z:16,y:0,color:1,rotation:0});for(const list of Object.values(b))for(const o of list)assert(o.m.every(Number.isFinite));
for(const loc of [...PORTALS.map(p=>({x:p.tx,z:p.tz})),{x:0,z:2},{x:-22,z:10},{x:22,z:-7},{x:0,z:-30}]){for(let i=0;i<16;i++){const a=i*Math.PI/8,origin=[loc.x,1.45,loc.z],desired=[loc.x+Math.sin(a)*8.8,5.6,loc.z+Math.cos(a)*8.8],eye=stableCamera(origin,desired,collision.cameraBlocked);assert(Math.hypot(...eye.map((x,i)=>x-origin[i]))>=5.8,'camera too close');assert(!collision.cameraBlocked(...eye,.15),'eye inside scenery')}}
console.log('PASS: 12 room layouts and reachable activities; 7 transport modes; collectible access; expansion persistence; finite render transforms; 192 camera obstruction scenarios.');

for(let t=0;t<120;t+=.125){
 const birds=bowFlights(t);assert.equal(birds.length,8);
 for(const q of birds){assert(Math.abs(q.x)<34&&Math.abs(q.z)<34);assert(q.y>2.9&&q.y<5.5);assert(Number.isInteger(q.frame)&&q.frame>=0&&q.frame<4)}
 const frame=batch();drawBow(frame,t,[0,6,10],[0,1,0]);assert.equal([0,1,2,3].reduce((n,i)=>n+frame['bow'+i].length,0),8);
 for(let i=0;i<4;i++)for(const q of frame['bow'+i])assert(q.m.every(Number.isFinite));
}
assert.notDeepEqual(bowFlights(0),bowFlights(.25));
console.log('PASS: Bow original sprite frames, eight outdoor flight paths and finite billboard transforms.');

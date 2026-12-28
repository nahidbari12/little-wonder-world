import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildWorld,POND,LOCATIONS,PORTALS,TRACK} from '../valley-art.js';
import {lifeScenery} from '../valley-life.js';
import {treeCollision} from '../wonder-story.js';
import {makeCollision,routeTo,clearLine,PLAYER_RADIUS} from '../valley-physics.js';
import {makeRoom,roomCollision} from '../valley-expansion.js';
import {EXHIBITS,makeZooHerd,updateZoo,drawZoo,normalizeZoo,discoverZoo,zooAction} from '../valley-zoo.js';
import {ZOO,ZOO_BOUNDS,zooContains} from '../valley-layout.js';
import {stationFor} from '../valley-finale.js';
import {batch,zooStripeMesh,zooGiraffeMesh,zooTrunkMesh,zooTailMesh} from '../valley-engine.js';
import {zooAnimalModel} from '../valley-animals.js';
const w=buildWorld(),c=makeCollision([...w.colliders,...lifeScenery().colliders,...treeCollision()],POND),blocked=c.blocked;
const verify=(start,end,blocked=c.blocked)=>{assert(!blocked(start.x,start.z,PLAYER_RADIUS),JSON.stringify(start));assert(!blocked(end.x,end.z,PLAYER_RADIUS),JSON.stringify(end));const route=routeTo(start,end,blocked);assert(route.length,JSON.stringify(end));assert(Math.hypot(route.at(-1).x-end.x,route.at(-1).z-end.z)<.30,JSON.stringify(end));let prev=start;for(const q of route){assert(clearLine(prev,q,blocked));prev=q}};
assert.equal(EXHIBITS.length,11);assert.equal(new Set(EXHIBITS.map(q=>q.id)).size,11);
assert((ZOO_BOUNDS.maxX-ZOO_BOUNDS.minX)*(ZOO_BOUNDS.maxZ-ZOO_BOUNDS.minZ)>6000);
verify(LOCATIONS[0],ZOO);const station=stationFor(ZOO);verify({x:station.x,z:station.z+3.4},ZOO);
for(const q of EXHIBITS){assert(zooContains(q.x,q.z));verify(ZOO,{x:q.tx,z:q.tz});assert(blocked(q.x-q.rx,q.z,.36));assert(blocked(q.x+q.rx,q.z,.36));assert(blocked(q.x,q.z-q.rz,.36));assert(blocked(q.x,q.z+q.rz,.36))}
const saved=normalizeZoo({seen:['elephant','unknown','elephant']});assert.deepEqual(saved.seen,['elephant']);for(const q of EXHIBITS){discoverZoo(saved,q.id);assert(!discoverZoo(saved,q.id))}assert.equal(saved.seen.length,11);assert.equal(zooAction('dragon'),'dragon');
for(const q of PORTALS){const start=q.id==='ocean'?LOCATIONS.find(q=>q.id==='beach'):LOCATIONS[0];verify(start,{x:q.tx,z:q.tz})}
assert(Math.hypot(PORTALS.find(q=>q.id==='ocean').x-LOCATIONS.find(q=>q.id==='beach').x,PORTALS.find(q=>q.id==='ocean').z-LOCATIONS.find(q=>q.id==='beach').z)<18);
verify(LOCATIONS.find(q=>q.id==='home'),{x:-23,z:31.1});
const expected={sweet:['sweet'],art:['art'],bedroom:['dress'],bakery:['bakery','pet'],ocean:['ocean'],race:['race'],pet:['pet']};
for(const [id,games] of Object.entries(expected))for(const layout of [0,1,2]){
 const room=makeRoom(id,{layout}),rc=roomCollision(room);for(const game of games){const act=room.acts.find(q=>q.kind==='game'&&q.game===game);assert(act,id+': '+game);verify({x:0,z:3.1},act,rc.blocked)}
}
for(const mesh of [zooStripeMesh(),zooStripeMesh(true),zooGiraffeMesh(),zooTrunkMesh(),zooTailMesh(),zooTailMesh(true),zooTailMesh(false,true)]){assert(mesh.p.length>0&&mesh.p.every(Number.isFinite));assert(mesh.n.every(Number.isFinite));assert(mesh.ix.every(i=>i>=0&&i<mesh.p.length/3))}
const herd=makeZooHerd();assert.equal(herd.filter(a=>a.kind==='dragon').length,1);assert.equal(new Set(herd.map(a=>a.kind)).size,11);
for(const q of EXHIBITS){const residents=herd.filter(a=>a.exhibit===q.id),start=residents.map(a=>({x:a.x,z:a.z}));let moved=0;
 for(let i=0;i<1800;i++){updateZoo(residents,1/30,q);for(const a of residents){assert(Number.isFinite(a.x+a.z+a.face+a.gaitPhase));assert(Math.abs(a.x-q.x)<q.rx-1&&Math.abs(a.z-q.z)<q.rz-1);if(a.walk>.05)moved++}}
 assert(moved>80,q.id);
 for(let i=0;i<30;i++){const b=batch();zooAnimalModel(b,{...residents[0],walk:i%2,gaitPhase:i/30},i/12);const parts=Object.values(b).flat();assert(parts.length>=14,q.id);assert(parts.every(p=>p.m.every(Number.isFinite)&&p.color.every(Number.isFinite)));assert.equal(b.storyEye.length,2);if(!['penguin','flamingo'].includes(q.id))assert.equal(b.farmLeg.length,4,q.id)}
}
const v=readFileSync(new URL('../valley.js',import.meta.url),'utf8'),app=readFileSync(new URL('../app.js',import.meta.url),'utf8');assert(v.includes("launchActivity('dragon')"));assert(v.includes("launchActivity('race','competition')"));assert(v.includes('outside:outside?{...outside}:null'));assert(v.includes('relocate(player,resumed.x,resumed.z)'));assert(app.includes('valleyResume=resume||null'));assert(app.includes("returnToValley?open('valley'):home()"));
console.log('PASS: zoo entrance, railway, all 11 habitats and game doorways, 11 distinct models, natural enclosure-bounded roaming, passport saves, all eight activity routes, and return-context wiring.');

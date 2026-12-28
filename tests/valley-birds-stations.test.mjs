import assert from 'node:assert/strict';
import {buildWorld,LOCATIONS,POND} from '../valley-art.js';
import {stations} from '../valley-finale.js';
import {lifeScenery} from '../valley-life.js';
import {treeCollision} from '../wonder-story.js';
import {makeCollision,clearLine,routeTo} from '../valley-physics.js';
import {makePigeons,updatePigeons,pigeonFlightPose} from '../valley-birds.js';
import {pigeonModel} from '../valley-animals.js';
import {makeFarmHerd,updateFarmHerd,FARM} from '../valley-farm.js';
import {batch} from '../valley-engine.js';
import {railGeometry} from '../valley-polish.js';
import {readFileSync} from 'node:fs';
const w=buildWorld();w.colliders.push(...lifeScenery().colliders,...treeCollision());const c=makeCollision(w.colliders,POND);
for(const s of stations()){const front={x:s.x,z:s.z+1},end={x:s.x,z:s.z+3.4};assert(!c.blocked(front.x,front.z,.36),s.id+' front');assert(!c.blocked(end.x,end.z,.36),s.id+' end');assert(clearLine(end,front,c.blocked),s.id+' approach');}
const flock=makePigeons(c.blocked);assert.equal(flock.length,8);assert.equal(flock.filter(q=>q.fantail).length,4);
let flights=0,landings=0,pecks=0,walks=0;const previous=flock.map(q=>q.phase);
for(let i=0;i<3600;i++){for(const q of flock)updatePigeons([q],1/30,q.anchor,c.blocked,c.cameraBlocked);for(let j=0;j<flock.length;j++){const q=flock[j];assert(Number.isFinite(q.x+q.y+q.z));if(q.phase==='flight'&&previous[j]!=='flight')flights++;if(q.phase==='ground'&&previous[j]==='flight'){landings++;assert(!c.blocked(q.x,q.z,.24))}if(q.peck>.45)pecks++;if(q.walk>.2)walks++;previous[j]=q.phase}}
assert(flights>10&&landings>10&&pecks>100&&walks>100,{flights,landings,pecks,walks});
for(const fantail of [true,false])for(const air of [0,.5,1]){const b=batch();pigeonModel(b,{x:0,y:air*3,z:0,face:0,air,fantail,peck:.4,walk:.7,gaitPhase:.5},.7);assert(Object.values(b).flat().length>=30);assert.equal(b.pigeonWing.length,2);assert.equal(b.pigeonBands.length,fantail?0:2);assert.equal(b.fantail.length,fantail?1:0);assert.equal(b.storyEye.length,2);for(const p of Object.values(b).flat())assert(p.m.every(Number.isFinite))}
const herd=makeFarmHerd(w.colliders),hen=herd.find(q=>q.member==='chicken-0'),chicks=herd.filter(q=>q.kind==='chick');let idleWalk=0,chickPecks=0,spread=0;hen.wait=60;
for(let i=0;i<900;i++){updateFarmHerd(herd,w.colliders,FARM,null,1/30);for(const q of chicks){if(q.walk>.1)idleWalk++;if(q.peck>.4)chickPecks++;spread=Math.max(spread,Math.hypot(q.x-hen.x,q.z-hen.z))}}
assert(idleWalk>100&&chickPecks>10&&spread>1.65);
const b=batch();railGeometry({nodes:[{x:0,z:0},{x:0,z:25}],lengths:[0,25],total:25,distance:25},b);assert(b.box.some(p=>p.m[14]>28.5));assert(b.box.some(p=>p.m[14]<-1.5));
assert(!readFileSync(new URL('../valley-polish.js',import.meta.url),'utf8').includes('gullModel'));
console.log('PASS: 12 clear station approaches, '+flights+' pigeon takeoffs, '+landings+' landings, ground pecking and walking, independent chick roaming, both rail buffers, no inland gulls.');

import assert from 'node:assert/strict';
import {makePigeons,updatePigeons} from '../valley-birds.js';
import {buildWorld,POND} from '../valley-art.js';
import {lifeScenery} from '../valley-life.js';
import {treeCollision} from '../wonder-story.js';
import {makeCollision} from '../valley-physics.js';
const w=buildWorld(),c=makeCollision([...w.colliders,...lifeScenery().colliders,...treeCollision()],POND);
const flock=makePigeons(c.blocked);
assert.equal(flock.length,8);assert.equal(new Set(flock.map(q=>q.rng)).size,8);assert.equal(new Set(flock.map(q=>q.speed)).size,8);assert.equal(new Set(flock.map(q=>q.flapHz)).size,8);
const stats=flock.map(q=>({flight:0,land:0,walk:0,peck:0,rest:0,look:0,first:null,last:q.phase,trace:[],landingSpots:new Set()}));
let mixed=0;
for(let frame=0;frame<5400;frame++){
 updatePigeons(flock,1/30,{x:0,z:0},c.blocked,c.cameraBlocked);
 if(new Set(flock.map(q=>q.activity)).size>=3)mixed++;
 for(let j=0;j<flock.length;j++){
  const q=flock[j],s=stats[j];assert(Number.isFinite(q.x+q.y+q.z+q.wingPhase+q.look));
  if(q.phase!==s.last){if(q.phase==='flight'){s.flight++;s.first??=frame;}else{s.land++;assert(!c.blocked(q.x,q.z,.24));s.landingSpots.add(Math.round(q.x*2)+','+Math.round(q.z*2));}s.last=q.phase;}
  if(frame%30===0)s.trace.push(q.activity);
  if(q.walk>.2)s.walk++;if(q.peck>.4)s.peck++;if(q.activity==='rest')s.rest++;if(q.activity==='look')s.look++;
  assert(Math.hypot(q.x-q.anchor.x,q.z-q.anchor.z)<q.range+2);
 }
}
for(const [j,s] of stats.entries()){assert(s.flight>=3&&s.land>=3&&s.landingSpots.size>=3&&s.walk>60&&s.peck>30&&s.look>30&&s.rest>30,JSON.stringify([j,s.flight,s.land,s.walk,s.peck,s.look,s.rest]));}
assert.equal(new Set(stats.map(s=>s.first)).size,8);assert.equal(new Set(stats.map(s=>s.trace.join(','))).size,8);assert(mixed>5400*.8);
console.log('PASS: all eight individual pigeons completed separate walking, pecking, resting, looking, takeoffs and landings during a three-minute full-flock simulation, including offscreen birds.');

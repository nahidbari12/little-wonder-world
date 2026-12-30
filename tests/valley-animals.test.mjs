import assert from 'node:assert/strict';
import {animalModel,crabModel,gullModel,advanceAnimalGait} from '../valley-animals.js';
import {batch} from '../valley-engine.js';
import {HERD,makeFarmHerd,updateFarmHerd,drawFarm} from '../valley-farm.js';
import {makeWoodland,updateWoodland,drawForest,normalizeForest} from '../valley-forest.js';
import {makeBeach,drawBeach} from '../valley-beach.js';
import {FOREST,BEACH,FARM_DZ} from '../valley-layout.js';
const count=b=>Object.values(b).reduce((s,v)=>s+v.length,0);
const check=b=>{for(const list of Object.values(b))for(const p of list){assert(p.m.every(Number.isFinite));assert(p.color.every(Number.isFinite));assert(p.r>0)}};
const species=['chicken','duck','sheep','cow','pig','pony','rabbit','squirrel','deer'];
const signatures=new Set();
for(const kind of species)for(let variant=0;variant<3;variant++)for(let frame=0;frame<12;frame++){
 const b=batch();animalModel(b,{kind,x:0,z:0,face:frame*.45,memberIndex:variant,gaitPhase:frame/12,walk:frame%2,grazing:frame%3/2,r:.55},frame/6);check(b);
 assert(count(b)>16&&count(b)<100);assert.equal(kind==='pony'?b.ponyEye.length:b.storyEye.length,2);assert.equal(b.fleece.length,kind==='sheep'?2:0);if(!variant&&!frame)signatures.add(JSON.stringify(Object.values(b).flat().map(q=>[...q.m.slice(12,15),...q.color])));
}
assert.equal(signatures.size,species.length);
for(let frame=0;frame<30;frame++){const b=batch();crabModel(b,{x:0,z:0,face:frame*.1,walk:1,gaitPhase:frame/30},frame/15);gullModel(b,0,4,0,frame*.1,frame/15,1);check(b)}
for(const fps of [15,30,60,120]){const a={gaitPhase:0};for(let i=0;i<fps;i++)advanceAnimalGait(a,.46/fps,1/fps,.56);assert(Math.abs(a.gaitPhase-.46/.56)<1e-8);const phase=a.gaitPhase;advanceAnimalGait(a,0,1/fps);assert.equal(a.walk,0);assert.equal(a.gaitPhase,phase)}
const farmPlayer={x:5,z:27.5+FARM_DZ},herd=makeFarmHerd([]),farm=batch();assert.equal(herd.length,17);updateFarmHerd(herd,[],farmPlayer,null,.016);drawFarm(farm,1,farmPlayer,{},herd);check(farm);assert(count(farm)<1400);
const woods=batch(),woodland=makeWoodland([]);updateWoodland(woodland,[],FOREST,null,.016);drawForest(woods,1,FOREST,normalizeForest(),woodland);check(woods);
const coast=batch();drawBeach(coast,1,BEACH,normalizeForest(),makeBeach([]));check(coast);
console.log('PASS: nine distinct land-animal silhouettes, 324 pose/coat variants, crab/gull animation, distance-driven gait, all 17 farm animals, woodland and beach scenes.');
// Four grounded, continuous single-piece legs and hooves on both livestock.
const {farmLegPose}=await import('../valley-animals.js?v=82');
for(const cow of [false,true])for(let i=0;i<120;i++)for(const side of [-1,1])for(const front of [false,true]){
 const f=farmLegPose(i/120,side,front,1,cow),rest=farmLegPose(i/120,side,front,0,cow);
 assert.equal(f.hip[0],f.ankle[0]);assert(f.ankle[1]>=.115&&f.ankle[1]<=.225001);
 assert(Math.abs(f.ankle[2]-f.hip[2])<=.140001);assert.equal(rest.lift,0);
 assert(f.hip[1]-f.ankle[1]>.28);
}
for(const kind of ['sheep','cow']){const b=batch();animalModel(b,{kind,x:0,z:0,walk:0,r:.75},0);assert.equal(b.farmLeg.length,4);assert.equal(b.farmHoof.length,4);for(const q of b.farmHoof)assert(Math.abs(q.m[13]-.083)<1e-6);assert.equal(b.cowCoat.length,kind==='cow'?1:0);assert.equal(b.cowFaceCoat.length,kind==='cow'?1:0)}
console.log('PASS: 960 connected farm-leg poses, four grounded hooves each, surface-fitted cow markings.');

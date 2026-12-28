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
 assert(count(b)>16&&count(b)<100);assert.equal(b.storyEye.length,2);assert.equal(b.fleece.length,kind==='sheep'?2:0);if(!variant&&!frame)signatures.add(JSON.stringify(Object.values(b).flat().map(q=>[...q.m.slice(12,15),...q.color])));
}
assert.equal(signatures.size,species.length);
for(let frame=0;frame<30;frame++){const b=batch();crabModel(b,{x:0,z:0,face:frame*.1,walk:1,gaitPhase:frame/30},frame/15);gullModel(b,0,4,0,frame*.1,frame/15,1);check(b)}
for(const fps of [15,30,60,120]){const a={gaitPhase:0};for(let i=0;i<fps;i++)advanceAnimalGait(a,.46/fps,1/fps,.56);assert(Math.abs(a.gaitPhase-.46/.56)<1e-8);const phase=a.gaitPhase;advanceAnimalGait(a,0,1/fps);assert.equal(a.walk,0);assert.equal(a.gaitPhase,phase)}
const farmPlayer={x:5,z:27.5+FARM_DZ},herd=makeFarmHerd([]),farm=batch();assert.equal(herd.length,14);updateFarmHerd(herd,[],farmPlayer,null,.016);drawFarm(farm,1,farmPlayer,{},herd);check(farm);assert(count(farm)<1400);
const woods=batch(),woodland=makeWoodland([]);updateWoodland(woodland,[],FOREST,null,.016);drawForest(woods,1,FOREST,normalizeForest(),woodland);check(woods);
const coast=batch();drawBeach(coast,1,BEACH,normalizeForest(),makeBeach([]));check(coast);
console.log('PASS: nine distinct land-animal silhouettes, 324 pose/coat variants, crab/gull animation, distance-driven gait, all 14 farm animals, woodland and beach scenes.');
// Lamb feet are slim, connected to the fleece and rest at ground level.
const {lambLegPose}=await import('../valley-animals.js?v=59');
for(let i=0;i<120;i++)for(const side of [-1,1])for(const front of [false,true]){
 const f=lambLegPose(i/120,side,front,1),rest=lambLegPose(i/120,side,front,0);
 assert.equal(f.hip[0],f.ankle[0]);assert(f.ankle[1]>=.105&&f.ankle[1]<=.215001);
 assert(Math.abs(f.ankle[2]-f.hip[2])<=.115001);assert.equal(rest.lift,0);
 const lower=f.ankle[1];assert(f.hip[1]-lower>.32);
}
const lamb=batch();animalModel(lamb,{kind:'sheep',x:0,z:0,walk:0,r:.75},0);
const hooves=lamb.silk.filter(q=>q.color[0]===128/255&&q.color[1]===108/255);
assert.equal(hooves.length,12);for(const q of hooves)assert(Math.abs(q.m[13])<.10);
console.log('PASS: 480 continuous lamb leg poses and 12 compact cloven-hoof components on four feet.');

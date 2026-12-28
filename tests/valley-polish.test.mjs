import assert from 'node:assert/strict';
import {batch} from '../valley-engine.js?v=57';
import {buildWorld,LOCATIONS} from '../valley-art.js?v=57';
import {makeCollision} from '../valley-physics.js?v=57';
import {normalizePolish,discoverAnimal,ANIMAL_STICKERS,daylightAt,zoneMusic,zoneSound,labelSlots,prepareWind,swayWind,makeStorybookGarden,drawStorybook,railGeometry,chooseRailFeatures,drawRailFeatures,animalActivity,petIdle} from '../valley-polish.js';
const p=normalizePolish({animals:['duck','duck','bad']});
assert.deepEqual(p.animals,['duck']);assert(!discoverAnimal(p,'duck'));assert(discoverAnimal(p,'cow'));assert(!discoverAnimal(p,'invalid'));assert.equal(ANIMAL_STICKERS.length,10);
assert.equal(daylightAt(0).night,0);assert(daylightAt(355).night>.6);assert.equal(daylightAt(480).night,0);assert.deepEqual(daylightAt(50),daylightAt(530));
for(let n=0;n<480;n++)for(const v of Object.values(daylightAt(n)))assert(v>=0&&v<=1);
assert.notEqual(zoneMusic('forest'),zoneMusic('beach'));assert.equal(zoneSound('farm'),'farm');
for(const [width,height] of [[320,568],[393,852],[768,1024],[1366,768]]){
 const slots=labelSlots([{id:1,x:.5,y:.5,name:'Farm',distance:3},{id:2,x:.5,y:.5,name:'Sheep',distance:1},{id:3,x:.5,y:.75,name:'Chicken',distance:4}],width,height);assert.deepEqual(slots,[2,3]);
}
const w=buildWorld(),collision=makeCollision(w.colliders,null),items=prepareWind(w.b);
assert(items.length>50);const a=items[0],before=a.m[12];swayWind(items,3,{x:a.wind.cx,z:a.wind.cz});assert.notEqual(a.m[12],before);swayWind(items,3,{x:500,z:500});assert.equal(a.m[12],before);
const patches=makeStorybookGarden((x,z,r)=>collision.blocked(x,z,r));assert(patches.length>30);
for(const q of patches)assert(!collision.blocked(q.x,q.z,.72));
let checked=0;for(const q of LOCATIONS)for(const quality of [.65,1])for(let t=0;t<120;t+=17){const b=batch();drawStorybook(b,t,q,patches,quality);for(const v of Object.values(b).flat()){assert(v.m.every(Number.isFinite));checked++}}
const r={nodes:[{x:0,z:0},{x:0,z:50},{x:50,z:50}],lengths:[0,50,100],distance:23,total:100};r.features=chooseRailFeatures(r,()=>false);assert.equal(r.features.length,2);assert.equal(chooseRailFeatures(r,()=>true).length,0);
for(let d=0;d<=100;d++){r.distance=d;const b=batch();railGeometry(r,b);drawRailFeatures(b,r);assert(b.box.length>0&&b.box.length<150);for(const v of Object.values(b).flat())assert(v.m.every(Number.isFinite))}
assert(animalActivity({id:'duck',walk:0},6).dip>.5);assert.equal(animalActivity({id:'duck',walk:1},6).dip,0);assert.equal(petIdle(12),'sleep');
console.log('PASS: discovery migration, daylight bounds, district audio, four screen sizes, '+checked+' scenery instances, 101 track positions, feature clearance, animal behavior.');

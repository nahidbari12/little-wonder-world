import assert from 'node:assert/strict';
import {normalizeValley,tryPlace,inPlot,visibleViewport} from '../valley.js';
import {batch,mul,trs,lookAt,perspective,transform,inverse} from '../valley-engine.js';
import {buildWorld,avatar,petModel,buildItem,dynamicWorld,BUILD_ITEMS,PORTALS,LOCATIONS,TREASURES} from '../valley-art.js';
const s=normalizeValley({x:999,z:-999,found:[0,0,17,18,'1',-1],crops:[-1,2,99],builds:[{type:'block',x:-22,z:16,y:0,color:2,rotation:0},{type:'roof',x:-17,z:1,y:0,color:0}]});
assert.deepEqual(s.found,[0,17]);assert.equal(s.x,106.5);assert.equal(s.z,-106.5);assert.deepEqual(s.crops,[0,2,3]);assert.equal(s.builds.length,1);
assert.equal(tryPlace(s,{type:'roof',x:-22,z:16,y:1,color:1,rotation:0}),null);assert(tryPlace(s,{type:'roof',x:-22,z:16,y:1,color:1,rotation:0}));assert(tryPlace(s,{type:'roof',x:-22,z:17,y:1,color:1,rotation:0}));assert(tryPlace(s,{type:'flower',x:0,z:0,y:0,color:1,rotation:0}));assert(tryPlace(s,{type:'fountain',x:-23,z:17,y:0,color:1,rotation:0},0));assert.equal(tryPlace(s,{type:'fountain',x:-23,z:17,y:0,color:1,rotation:0},8),null);
assert.equal(normalizeValley(JSON.parse(JSON.stringify(s))).builds.length,3);
assert.equal(PORTALS.length,8);assert.equal(LOCATIONS.length,12);assert.equal(TREASURES.length,18);
const w=buildWorld(),b=batch();for(let i=0;i<12;i++)avatar(b,0,0,0,0,{hair:i%6,hairColor:i%6,skin:i%6,outfit:i,shoes:i%6,accessory:i%6,makeup:i%6,nails:i%6},i,1,1);
for(let i=0;i<9;i++)petModel(b,0,0,0,0,{animal:i%5,style:i},i,1,1);
for(let i=0;i<BUILD_ITEMS.length;i++)buildItem(b,{type:BUILD_ITEMS[i].id,x:-22,z:16,y:0,color:i%6,rotation:0});
dynamicWorld(b,s,1,{stage:2},[]);
for(const scene of [b,w.b])for(const [k,arr] of Object.entries(scene))for(const i of arr){assert(i.m.every(Number.isFinite),k+' invalid transform');assert(i.color.every(Number.isFinite),k+' invalid color')}
const vp=mul(perspective(Math.PI/3,1.8,.1,100),lookAt([0,6,12],[0,1,0])),inv=inverse(vp);assert(inv);const ret=transform(inv,transform(vp,[4,0,-3,1]));assert(Math.abs(ret[0]/ret[3]-4)<.001);assert(Math.abs(ret[2]/ret[3]+3)<.001);
console.log('PASS: 12 locations, 8 portals, 18 treasures, all 12 outfits, pet styles, all building pieces, save recovery, stack rules, camera projection and finite 3D transforms.');

// iPad visual viewport cases: landscape, portrait, standalone and pinch/pan.
const fallback={width:1194,height:834,left:0,top:0};
assert.deepEqual(visibleViewport(undefined,fallback),{left:0,top:0,width:1194,height:834});
assert.deepEqual(visibleViewport({width:834,height:1194,pageLeft:0,pageTop:0},fallback),{left:0,top:0,width:834,height:1194});
assert.deepEqual(visibleViewport({width:955.2,height:641.6,pageLeft:130,pageTop:42},fallback),{left:130,top:42,width:955.2,height:641.6});
assert.deepEqual(visibleViewport({width:740,height:520,offsetLeft:28,offsetTop:14},{width:1024,height:768,left:20,top:40}),{left:48,top:54,width:740,height:520});
assert.deepEqual(visibleViewport({width:1024,height:748,pageLeft:-7,pageTop:-12},fallback),{left:0,top:0,width:1024,height:748});
console.log('PASS: viewport geometry for iPad landscape, portrait, zoom, pan, and Safari overscroll.');

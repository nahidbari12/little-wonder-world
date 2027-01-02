import assert from 'node:assert/strict';
import {freshBake,bakeStep,restoreBake,RECIPES,MIX_TARGET,BAKE_MS,BITES,servingCount,totalBites,batterVisible} from '../bakery-flow.js';
import {readFileSync} from 'node:fs';
for(let type=0;type<RECIPES.length;type++){
 let s=freshBake(type),go=(e,v)=>s=bakeStep(s,e,v);
 go('start');assert.equal(s.stage,'add');assert.equal(batterVisible(s),false);assert.equal(go('mixStart').stage,'add');
 for(const first of RECIPES[type].ingredients){const empty=bakeStep(freshBake(type),'start'),one=bakeStep(empty,'add',first);assert(batterVisible(one));assert.equal(one.added.length,1);assert.equal(one.mix,0);assert.equal(bakeStep(one,'mixStart'),one)}
 for(const i of RECIPES[type].ingredients){go('add',i);assert(batterVisible(s));let n=s;go('add',i);assert.equal(s,n)}
 go('mixStart');assert.equal(s.stage,'mix');assert(batterVisible(s));go('mixDone');assert.equal(s.stage,'mix');
 for(let i=0;i<MIX_TARGET;i++)go('stir');go('mixDone');
 if(type===0){assert.equal(s.stage,'prepare');go('liner',{slot:1,color:2});go('linersDone');assert.equal(s.stage,'prepare');go('liner',{slot:0,color:4});go('linersDone');assert.deepEqual(s.liners,[4,2])}
 assert.equal(s.stage,'pour');assert(batterVisible(s));go('fill',1);go('pourDone');assert.equal(s.stage,'pour');go('fill',0);go('pourDone');assert.equal(s.stage,type===4?'flip':type===5?'freeze':'load');
 if(type===4){go('flip',0);assert.equal(s.stage,'flip');go('flip',0);assert.equal(s.stage,'flip');go('flip',1)}
 else{if(type===5){go('freeze',100)}else{go('load');assert.equal(s.stage,'oven');go('bake',100)}
 go('tick',100+BAKE_MS-1);assert.equal(s.stage,'baking');go('tick',100+BAKE_MS);assert.equal(s.stage,'ready');go('takeOut');
 if(type===3){assert.equal(s.stage,'assemble');go('assemble')}
 if(type===5){assert.equal(s.stage,'scoopIce');go('scoopIce',0);go('scoopIce',0);assert.equal(s.stage,'scoopIce');go('scoopIce',1)}}
 assert.equal(s.stage,'decorate');
 go('frost',{slot:0,color:3,style:'glaze'});go('frost',{slot:1,color:1,style:'swirl'});assert.deepEqual(s.treats.map(q=>q.frost),[3,1]);
 go('top',{slot:1,tool:6,x:10,y:-85,color:0,r:0});assert.equal(s.treats[0].items.length,0);assert.equal(s.treats[1].items.length,1);go('undo',0);assert.equal(s.treats[1].items.length,1);
 const restored=restoreBake(JSON.parse(JSON.stringify(s)));assert.deepEqual(restored.treats,s.treats);
 go('offer',1);assert.equal(s.serveSlot,type===3?0:1);assert.equal(s.bites,0);assert.equal(totalBites(type),3);for(let slot=0;slot<servingCount(type);slot++){for(let i=0;i<BITES;i++){go('bite',slot);assert.equal(s.biteCounts[slot],i+1)}let n=s;go('bite',slot);assert.equal(s,n)}assert.equal(s.stage,'served');assert.equal(s.bites,totalBites(type));
}
const legacy=restoreBake({type:0,frost:2,items:[{x:370,y:220,tool:0,color:3,r:0}]});assert.equal(legacy.treats[0].frost,2);assert.equal(legacy.treats[0].items[0].x,10);
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8'),html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8'),module=readFileSync(new URL('../bakery-studio.js',import.meta.url),'utf8');
assert(app.includes('cleanup=mountBakery'));for(const path of ['bakery-studio.js','bakery-studio.css','bakery-flow.js'])assert(sw.includes(path));assert(html.includes('bakery-studio.css'));
for(const marker of ['onpointermove','drawIngredient','scoop','door','restoreBake','bakery-served','reward(1)','Princess Pippa'])assert(module.includes(marker));
console.log('PASS: eight recipes with cake stacking, pancake flipping, chilled ice cream and scooping, ingredient validation, individual liners/molds, timed oven, two independent decorations, legacy recipe restore, three bites, saved rewards and mobile gesture wiring.');

assert.equal(RECIPES.length,8);for(const asset of ['bakery-desserts-atlas.webp','bakery-workshop-atlas.webp','bakery-detail-atlas.webp','bakery-cooking-atlas.webp','bakery-mix-atlas.webp','bakery-finish-atlas.webp','bakery-cookware-atlas.webp']){assert(sw.includes(asset));assert(readFileSync(new URL('../assets/'+asset,import.meta.url)).length>10000)}

import {projectTopping,biteRegions,toppingZones} from '../bakery-surfaces.js';
for(let type=0;type<8;type++){const z=toppingZones(type)[0];assert(projectTopping(type,z.x,z.y));assert.equal(projectTopping(type,900,900),null);assert.equal(biteRegions(type).length,3)}const pancake=projectTopping(4,0,-30);assert(pancake.y<=-56);const donut=projectTopping(2,0,-12);assert(Math.abs(donut.y+12)>30);

import {pancakeProjection} from '../bakery-pancake.js';
const top=pancakeProjection(0),bottom=pancakeProjection(Math.PI);assert(top.faceScale>0&&bottom.faceScale<0);assert(Math.abs(top.top[0].y-top.bottom[0].y)>5);assert(sw.includes('bakery-pancake.js?v=96'));

assert(module.includes('vesselSlots=[0,1,2,3,-1,6,4,5]'));assert(module.includes('ovenCavity'));assert(module.includes('foodSurface'));assert(module.includes('cut<BITES'));

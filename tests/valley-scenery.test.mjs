import assert from 'node:assert/strict';
import {batch,prepareScenery,hiddenScenery,blocksScenery,sceneryVisible,lookAt,perspective,mul,part,markScenery,scenerySnapshot} from '../valley-engine.js?v=64';
import {buildWorld,tree,cottage} from '../valley-art.js?v=64';
import {swayWind,prepareWind} from '../valley-polish.js?v=64';
import {layoutMark,shiftLayout} from '../valley-layout.js?v=64';
import {finaleScenery} from '../valley-finale.js?v=64';
import {trainFramingPoints,directTrainCamera} from '../valley-train-camera.js?v=64';
import {makeTrain,stepTrain} from '../valley-train.js?v=64';
const world=buildWorld(),groups=prepareScenery(world.b),trees=groups.filter(g=>g.kind==='tree'),wind=prepareWind(world.b);
assert(trees.length>150);
for(const item of wind){assert(Math.abs(item.m[12]-item.wind.x)<.0001);assert(Math.abs(item.m[14]-item.wind.z)<.0001);}
for(const g of trees){const trunk=world.b.cylinder.filter(o=>o.scenery===g),leaves=[...world.b.sphere,...world.b.silk].filter(o=>o.scenery===g);assert(trunk.length&&leaves.length);assert(g.bounds.max[1]>g.bounds.min[1]+1);
 for(const o of leaves)assert(Math.hypot(o.m[12]-trunk[0].m[12],o.m[14]-trunk[0].m[14])<3);
}
const b=batch(),colliders=[],mark=layoutMark(b,colliders);tree(b,2,3,1,1);shiftLayout(b,colliders,mark,40,-45);
const winds=prepareWind(b);swayWind(winds,5,{x:42,z:-42});for(const o of winds){assert(Math.hypot(o.m[12]-42,o.m[14]+42)<1)}
swayWind(winds,5,{x:0,z:0});for(const o of winds){assert(Math.hypot(o.m[12]-42,o.m[14]+42)<1)}
const g=prepareScenery(b)[0];assert(Math.hypot(g.center[0]-42,g.center[2]+42)<.2);
const finale=finaleScenery();assert.equal(prepareScenery(finale.b).filter(g=>g.kind==='tree').length,3);
const scene=batch();tree(scene,0,5);tree(scene,8,5);tree(scene,0,-5);cottage(scene,0,8);const [front,side,behind,house]=prepareScenery(scene).sort((a,b)=>a.kind==='building'?1:b.kind==='building'?-1:b.center[2]-a.center[2]||a.center[0]-b.center[0]);
const objects=prepareScenery(scene),occluded=hiddenScenery(objects,[0,2,12],[[0,1.5,0],[0,2.5,0]]);
assert.equal(occluded.size,2);assert(occluded.has(objects.find(g=>g.kind==='building')));assert(!occluded.has(objects.find(g=>g.center[2]<0)));assert(!occluded.has(objects.find(g=>g.center[0]>5)));
assert(!blocksScenery({min:[-1,0,-8],max:[1,4,-6]},[0,2,10],[0,1,0]));
// One common visibility decision for trunk, crown and shadow, including the far cut-off.
const vp=mul(perspective(Math.PI/3,.5,.15,105),lookAt([42,2,15],[42,2,-42]));
assert(sceneryVisible(vp,...g.center,g.radius));assert(!sceneryVisible(vp,...g.center.map((v,i)=>i===2?v-30:v),g.radius));
for(const o of Object.values(b).flat())assert.equal(o.scenery,g);
const r=makeTrain({start:{x:0,z:0},route:[{x:0,z:12},{x:10,z:12},{x:10,z:0}],radius:.9},{x:0,z:0,face:0},{x:1,z:0,face:0},null,{}),state={};let frames=0;
while(r.phase!=='done'&&frames<900){stepTrain(r,1/30,()=>false);const shot=directTrainCamera(r,state,1/30,{aspect:.46}),pts=[shot.target,...trainFramingPoints(r)];const hide=hiddenScenery(groups,shot.eye,pts);for(const q of hide)assert(pts.some(p=>blocksScenery(q.bounds,shot.eye,p)));frames++}
assert(frames>60);
console.log('PASS: '+trees.length+' complete trees, '+wind.length+' relocated wind anchors, three former stump-only trees, coherent bounds and '+frames+' train visibility frames.');

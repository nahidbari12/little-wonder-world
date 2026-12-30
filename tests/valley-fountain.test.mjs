import assert from 'node:assert/strict';
import {batch} from '../valley-engine.js?v=78';
import {fountainModel,fountainWater,buildItem} from '../valley-art.js?v=78';
const model=batch();fountainModel(model,0,0);
assert.equal(model.fountainBasin.length,2);
assert.equal(model.disc.length,3);
assert.ok(model.fountainBasin.every(p=>p.m[12]===0&&p.m[14]===0));
const mini=batch();buildItem(mini,{type:'fountain',x:5,z:-7,y:1,color:0});
assert.equal(mini.fountainBasin.length,2);
assert.ok(Math.abs(mini.fountainBasin[0].m[0]-1.53*.315)<1e-6);
assert.ok(Math.abs(mini.fountainBasin[0].m[13]-(1+.31*.315))<1e-6);
for(let frame=0;frame<180;frame++){
 const b=batch();fountainWater(b,0,0,frame/60);
 assert.equal(b.fountainJet.length,4);
 assert.equal(b.fountainSpray.length,3);
 assert.equal(b.fountainRing.length,6);
 for(const p of Object.values(b).flat())assert.ok([...p.m,...p.color].every(Number.isFinite));
 for(const jet of b.fountainJet){assert.ok(Math.abs(jet.m[13]-1.372)<1e-6);assert.ok(Math.abs(Math.hypot(jet.m[12],jet.m[14])-.58)<1e-6)}
}
const a=batch(),b=batch();fountainWater(a,0,0,0);fountainWater(b,0,0,.5);
assert.notDeepEqual(a.sphere.map(p=>[...p.m]),b.sphere.map(p=>[...p.m]));
assert.notDeepEqual(a.fountainRing.map(p=>[...p.m]),b.fountainRing.map(p=>[...p.m]));
console.log('PASS: two-tier fountain, scaled build-mode version, continuous streams and moving ripples across 180 frames.');

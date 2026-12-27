import assert from 'node:assert/strict';
import {RECIPES,INGREDIENTS,MIX_TARGET,BAKE_MS,BITES,freshBake,bakeStep} from '../bakery-flow.js';
for (let type=0;type<RECIPES.length;type++){
 let s=freshBake(type); const step=(e,v)=>s=bakeStep(s,e,v);
 assert.equal(s.type,type);assert.equal(bakeStep(s,'bake',0),s);step('start');assert.equal(s.stage,'add');
 assert.equal(bakeStep(s,'mixStart'),s);assert.equal(bakeStep(s,'add',99),s);
 for(const i of [...RECIPES[type].ingredients].reverse()){step('add',i);const old=s;step('add',i);assert.equal(s,old)}
 assert.equal(s.added.length,RECIPES[type].ingredients.length);step('mixStart');assert.equal(s.stage,'mix');
 assert.equal(bakeStep(s,'mixDone'),s);
 for(let n=0;n<MIX_TARGET+2;n++)step('stir');assert.equal(s.mix,MIX_TARGET);
 step('mixDone');assert.equal(s.stage,'pour');step('pour');assert.equal(s.stage,'oven');step('bake',1000);assert.equal(s.stage,'baking');
 step('tick',1000+BAKE_MS-1);assert.equal(s.stage,'baking');step('tick',1000+BAKE_MS);assert.equal(s.stage,'ready');
 step('takeOut');assert.equal(s.stage,'decorate');step('offer');assert.equal(s.stage,'feed');
 for(let n=0;n<BITES;n++)step('bite');assert.equal(s.stage,'served');const old=s;step('bite');assert.equal(s,old);
 assert.equal(freshBake(type,'decorate').stage,'decorate');
}
assert.equal(INGREDIENTS.length,6);
console.log('PASS: all three recipes, ingredient order, duplicates, premature actions, stirring, oven timer, decorating, three bites, replay.');

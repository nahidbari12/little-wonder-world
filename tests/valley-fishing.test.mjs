import assert from 'node:assert/strict';
import {FISH,normalizeFishing,freshCast,fishStep,recordCatch,REEL_STEPS} from '../valley-fishing.js';
const book=normalizeFishing();
assert.equal(Object.values(book.counts).reduce((a,b)=>a+b,0),0);
for(let i=0;i<FISH.length;i++){
 let cast=freshCast();assert.equal(fishStep(cast,'reel',book),cast);assert(!recordCatch(book,cast));
 cast=fishStep(cast,'cast',book,()=>0);assert.equal(cast.fish.id,FISH[i].id);assert.equal(cast.phase,'bite');
 assert.equal(fishStep(cast,'reel',book),cast);cast=fishStep(cast,'bite',book);
 for(let r=0;r<REEL_STEPS;r++){assert(!recordCatch(book,cast));cast=fishStep(cast,'reel',book)}
 assert.equal(cast.phase,'caught');assert(recordCatch(book,cast));assert(!recordCatch(book,cast));
}
assert.equal(Object.values(book.counts).filter(v=>v===1).length,6);
assert.deepEqual(normalizeFishing(JSON.parse(JSON.stringify(book))),book);
assert.equal(normalizeFishing({counts:{sun:-1,cherry:Infinity,moon:3.9}}).counts.moon,3);
let cast=fishStep(freshCast(),'cast',book,()=>.99);assert.equal(cast.fish.id,'rainbow');
console.log('PASS: all six discoveries, three-step reeling, no early or duplicate rewards, and persistent book.');

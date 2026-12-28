import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MARKET_STALLS,MARKET_GOODS,MARKET_RESTOCK,normalizeMarket,collectMarket,exchangeMarket} from '../valley-market.js';
import {buildWorld,LOCATIONS,POND,HOME} from '../valley-art.js';
import {normalizeFinal,totals,inventory,finaleScenery} from '../valley-finale.js';
import {normalizeLife,lifeScenery,SEEDS} from '../valley-life.js';
import {treeCollision} from '../wonder-story.js';
import {makeCollision,routeTo,clearLine,PLAYER_RADIUS} from '../valley-physics.js';
const world=buildWorld(),blocked=makeCollision([...world.colliders,...lifeScenery().colliders,...finaleScenery().colliders,...treeCollision()],POND).blocked;
for(const q of MARKET_STALLS){
 const start=LOCATIONS.find(s=>s.id==='village'),end={x:q.tx,z:q.tz};
 assert(!blocked(end.x,end.z,PLAYER_RADIUS),q.name);
 const route=routeTo(start,end,blocked);assert(route.length,q.name);assert(Math.hypot(route.at(-1).x-end.x,route.at(-1).z-end.z)<.3,q.name);
 let prev=start;for(const p of route){assert(clearLine(prev,p,blocked),q.name);prev=p}
 assert(blocked(q.x,q.z,PLAYER_RADIUS),q.name+' physical counter');
}
const m=normalizeMarket(),f=normalizeFinal(),life=normalizeLife(),forest={materials:{wood:3,pinecone:1,shell:3}},farm={materials:{berry:2}},total=()=>totals(forest,farm,life,{fish:0},m),now=Date.now();
for(const q of MARKET_GOODS){assert(collectMarket(m,q.id,now));assert(!collectMarket(m,q.id,now+100));assert(collectMarket(m,q.id,now+MARKET_RESTOCK))}
assert.equal(inventory(f,total()).berry,4);assert.equal(inventory(f,total()).flower,2);
assert.equal(exchangeMarket(m,f,total(),'fruit-star').stars,1);assert.equal(inventory(f,total()).apple,1);
assert(exchangeMarket(m,f,total(),'fruit-star'));assert.equal(exchangeMarket(m,f,total(),'fruit-star'),null);
assert(exchangeMarket(m,f,total(),'rose'));assert(m.plants.includes('rose'));assert.equal(exchangeMarket(m,f,total(),'rose'),null);
assert.equal(exchangeMarket(m,f,total(),'lavender'),null);
assert.equal(exchangeMarket(m,f,total(),'bench-trade',()=>false),null);assert.equal(inventory(f,total()).wood,3);
assert(exchangeMarket(m,f,total(),'bench-trade',q=>q.decor==='crafted-bench'));assert.equal(inventory(f,total()).wood,1);assert.equal(exchangeMarket(m,f,total(),'wood-star'),null);
assert.deepEqual(normalizeMarket(JSON.parse(JSON.stringify(m)),now+MARKET_RESTOCK),m);
assert(SEEDS.find(q=>q.id==='rose').market&&SEEDS.find(q=>q.id==='lavender').market);
const game=readFileSync(new URL('../valley.js',import.meta.url),'utf8');
for(const marker of ['put(MARKET_KEY,market)','showMarket(near.q)','market.plants.includes(q.id)',"finalAction:'market'",'exchangeMarket(market,finale,balance()'])assert(game.includes(marker),marker);
console.log('PASS: three walkable shop entrances, physical counters, restocking, shared backpack, atomic exchanges, persistent seeds and decorations.');

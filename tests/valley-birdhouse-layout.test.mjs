import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BOW_HOUSE} from '../valley-layout.js';
import {buildWorld,LOCATIONS,POND,PORTALS,TREASURES} from '../valley-art.js';
import {lifeScenery,LANDMARKS,normalizeLife} from '../valley-life.js';
import {treeCollision} from '../wonder-story.js';
import {stations} from '../valley-finale.js';
import {makeCollision,clearLine,routeTo,PLAYER_RADIUS} from '../valley-physics.js';
import {bowFlights,bowHouseFlight} from '../valley-expansion.js';
const world=buildWorld(),living=lifeScenery(),q=LANDMARKS.find(q=>q.id==='birdhouse'),s=stations().find(q=>q.id==='home'),approach={x:q.tx,z:q.tz},station={x:s.x,z:s.z+1};
assert.equal(q.x,BOW_HOUSE.x);assert.equal(q.z,BOW_HOUSE.z);
const separate=other=>Math.hypot(q.x-other.x,q.z-other.z);
for(const stop of stations()){assert(separate(stop)>5,'station has separate space from Bow’s house: '+stop.id)}
const houseColliders=living.colliders.filter(a=>a.name==='birdhouse');assert.equal(houseColliders.length,1);assert.equal(houseColliders[0].x,q.x);assert.equal(houseColliders[0].z,q.z);
const before=makeCollision([...world.colliders,...living.colliders.filter(a=>a.name!=='birdhouse'),...treeCollision()],POND),after=makeCollision([...world.colliders,...living.colliders,...treeCollision()],POND);
assert(!before.blocked(q.x,q.z,2.1));assert(!before.blocked(BOW_HOUSE.giftX,BOW_HOUSE.giftZ,.4));assert(after.blocked(q.x,q.z,PLAYER_RADIUS));
assert(!after.blocked(approach.x,approach.z,PLAYER_RADIUS));assert(!after.blocked(station.x,station.z,PLAYER_RADIUS));assert(Math.hypot(approach.x-q.x,approach.z-q.z)<q.r);
for(const [start,end] of [[LOCATIONS.find(q=>q.id==='home'),approach],[station,approach],[approach,station]]){
 const route=routeTo(start,end,after.blocked);assert(route.length);assert(Math.hypot(route.at(-1).x-end.x,route.at(-1).z-end.z)<.3);let prev=start;for(const p of route){assert(clearLine(prev,p,after.blocked));prev=p}
}
const saved=normalizeLife({birdhouse:true,birdColor:4,birdFeed:3,giftDecor:'rose',gifts:['rose']});assert(saved.birdhouse);assert.equal(saved.birdColor,4);assert.equal(saved.birdFeed,3);assert.equal(saved.giftDecor,'rose');
for(let i=0;i<300;i++){const t=i*.23,q=bowHouseFlight(t);assert(Math.hypot(q.x-BOW_HOUSE.flightX,q.z-BOW_HOUSE.flightZ)<1.4);assert.equal(bowFlights(t).length,1)}
const source=readFileSync(new URL('../valley.js',import.meta.url),'utf8');assert(source.includes("kind:'life',id:q.id,x:q.x,z:q.z"));assert(source.includes('contextualWorldLabel(suppressed?null:getNearest(),player'));assert(source.includes('relocate(player,q.tx??q.x,q.tz??q.z+1.0)'));
console.log('PASS: Bow’s home is physically separated from all stations, nearby gift display is clear, both station and birdhouse are walkable and independently selectable, and existing saved progress is preserved.');

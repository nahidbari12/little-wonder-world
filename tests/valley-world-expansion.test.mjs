import assert from 'node:assert/strict';
import {WORLD_LIMIT,DISTRICT_ZONES,EXPLORATION_STOPS,districtZone,migratePosition} from '../valley-layout.js';
import {buildWorld,HOME,POND,LOCATIONS,TREASURES} from '../valley-art.js';
import {lifeScenery,BUTTERFLIES,makeIsland} from '../valley-life.js';
import {FINDS,normalizeExpansion,roomCollision} from '../valley-expansion.js';
import {makeCollision,routeTo,clearLine,PLAYER_RADIUS} from '../valley-physics.js';
import {batch,pigeonFlightWingMesh,prepareScenery,partitionStatic,visibleStaticChunks,sceneryVisible,perspective,lookAt,mul} from '../valley-engine.js';
import {pigeonModel,bowModel,gullModel} from '../valley-animals.js';
assert(WORLD_LIMIT**2/107**2>2.98);
assert((HOME.maxX-HOME.minX)*(HOME.maxZ-HOME.minZ)>=810);
for(const q of DISTRICT_ZONES)assert(4*q.rx*q.rz>=q.oldArea*3,q.id);
assert.equal(EXPLORATION_STOPS.length,33);assert.equal(new Set(EXPLORATION_STOPS.map(q=>q.id)).size,33);
assert.equal(normalizeExpansion({finds:FINDS.map(q=>q.id)}).finds.length,37);
assert.deepEqual(migratePosition(0,-74,3),{x:0,z:-123});assert.deepEqual(migratePosition(0,-123,4),{x:0,z:-123});
const world=buildWorld(),living=lifeScenery(),collision=makeCollision([...world.colliders,...living.colliders],POND),blocked=collision.blocked;
for(const q of EXPLORATION_STOPS){assert.equal(districtZone(q.x,q.z).id,q.district);assert(!blocked(q.x,q.z,PLAYER_RADIUS),q.name);const start=LOCATIONS.find(l=>l.id===q.district),route=routeTo(start,q,blocked);assert(route.length,q.name);let previous=start;for(const point of route){assert(clearLine(previous,point,blocked),q.name);previous=point}}
for(const q of [...TREASURES.map(([x,z])=>({x,z})),...BUTTERFLIES,...FINDS])assert(!blocked(q.x,q.z,PLAYER_RADIUS),JSON.stringify(q));
assert(!roomCollision(makeIsland({})).blocked(7,3,.36));
prepareScenery(world.b);const chunks=partitionStatic(world.b);for(const q of LOCATIONS){const vp=mul(perspective(Math.PI/3,.48,.15,105),lookAt([q.x+8,5,q.z+8],[q.x,1,q.z])),visible=new Set(visibleStaticChunks(chunks,vp));for(const cell of chunks)if(!visible.has(cell))for(const items of Object.values(cell.items))for(const o of items){const g=o.scenery;assert(!(g?.bounds?sceneryVisible(vp,...g.center,g.radius):sceneryVisible(vp,o.m[12],o.m[13],o.m[14],o.r||1)),q.id)}}
for(const primary of [false,true]){const g=pigeonFlightWingMesh(primary);assert(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite));assert(g.ix.every(i=>i>=0&&i<g.p.length/3));assert(Math.max(...g.p.filter((_,i)=>i%3===1))<.10)}
for(const fantail of [false,true]){let last;for(let f=0;f<30;f++){const b=batch();pigeonModel(b,{x:0,y:3,z:0,air:1,fantail,seed:2},f/30);assert.equal(b.pigeonFlightWing.length,2);assert.equal(b.pigeonPrimary.length,2);const m=b.pigeonFlightWing[0].m;assert(m.every(Number.isFinite));if(last)assert(m.some((v,i)=>Math.abs(v-last[i])>1e-5));last=m}const ground=batch();pigeonModel(ground,{x:0,z:0,air:0,fantail},0);assert.equal(ground.pigeonFlightWing.length,0);assert.equal(ground.pigeonWing.length,2)}
for(const draw of [b=>bowModel(b,{x:0,y:3,z:0,yaw:0,pitch:0,bank:0},0),b=>gullModel(b,0,3,0,0,0,0)]){const b=batch();draw(b);assert.equal(b.pigeonFlightWing.length,2);assert.equal(b.pigeonPrimary.length,2)}
console.log('PASS: 11 expanded districts, 33 accessible trail treasures, prior collectibles, save migration, island, safe static culling and articulated flight geometry for all flying bird types.');

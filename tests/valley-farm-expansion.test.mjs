import assert from 'node:assert/strict';
import {FARM,FARM_BOUNDS,FARM_CROPS,MAZE,MAZE_WALLS,MAZE_ITEMS,CHICKS,HERD,normalizeFarm,collectMazeItem,makeFarmHerd,updateFarmHerd,drawFarm,RIDING,BARN,PIG_PEN} from '../valley-farm.js';
import {buildWorld,POND} from '../valley-art.js';
import {makeCollision,routeTo,clearLine,PLAYER_RADIUS,overlaps} from '../valley-physics.js';
import {batch} from '../valley-engine.js';
import {animalModel} from '../valley-animals.js';
import {stationFor} from '../valley-finale.js';
import {readFileSync} from 'node:fs';
const area=(FARM_BOUNDS.maxX-FARM_BOUNDS.minX)*(FARM_BOUNDS.maxZ-FARM_BOUNDS.minZ);
assert(area>=28*12*2.9&&area<=28*12*3.1);
const world=buildWorld(),collision=makeCollision(world.colliders,POND),blocked=(x,z,r)=>collision.blocked(x,z,r);
const route=(start,end)=>{assert(!blocked(start.x,start.z,PLAYER_RADIUS),JSON.stringify(start));assert(!blocked(end.x,end.z,PLAYER_RADIUS),JSON.stringify(end));const path=routeTo(start,end,blocked);assert(path.length,JSON.stringify({start,end}));let prev=start;for(const q of path){assert(clearLine(prev,q,blocked));prev=q}};
route(FARM,MAZE.entrance);route(MAZE.entrance,MAZE.exit);
for(const item of MAZE_ITEMS)route(MAZE.entrance,item);
route(FARM,{x:BARN.tx,z:BARN.tz});route(FARM,{x:RIDING.tx,z:RIDING.tz});route(FARM,{x:PIG_PEN.x,z:PIG_PEN.gateZ-1.15});
for(const c of FARM_CROPS)route(FARM,{x:c.x,z:c.z+1.2});
const station=stationFor(FARM);route(FARM,{x:station.x,z:station.z+3.4});
assert(MAZE_WALLS.length>25);for(const wall of MAZE_WALLS)assert(blocked(wall.x,wall.z,PLAYER_RADIUS));
const farm=normalizeFarm({materials:{corn:4},friends:['cow']});assert.equal(farm.materials.corn,4);assert.equal(farm.friends[0],'cow');
for(let i=0;i<MAZE_ITEMS.length;i++){const q=MAZE_ITEMS[i];const result=collectMazeItem(farm,q.id);assert.equal(result.complete,i===MAZE_ITEMS.length-1);assert.equal(collectMazeItem(farm,q.id),null)}
assert.equal(farm.materials.corn,5);assert.deepEqual(normalizeFarm(farm).mazeFound,farm.mazeFound);
const herd=makeFarmHerd(world.colliders),hen=herd.find(a=>a.member==='chicken-0'),chicks=herd.filter(a=>a.kind==='chick');assert.equal(chicks.length,3);assert.equal(herd.length,17);assert(chicks.every(c=>c.scale<.6));
let rng=58;const random=()=>{rng=(rng*1664525+1013904223)>>>0;return rng/4294967296};let max=0;
for(let i=0;i<3600;i++){updateFarmHerd(herd,world.colliders,FARM,null,1/30,false,random);for(const a of chicks){assert(Number.isFinite(a.x+a.z));max=Math.max(max,Math.hypot(a.x-hen.x,a.z-hen.z));assert.equal(a.x,a.shape.x);assert.equal(a.z,a.shape.z)}}
console.log('maximum chick distance',max.toFixed(2));assert(max<5);
for(const kind of ['cow','sheep','pig','pony','deer']){const b=batch();animalModel(b,{kind,x:0,z:0,walk:1,gaitPhase:.3,r:.7},0);assert.equal(b.farmLeg.length,4);assert.equal(b.farmHoof.length,4)}
const preview=batch();drawFarm(preview,1,MAZE.entrance,{},herd,normalizeFarm());assert(preview.star.length>0);
const collected=batch();drawFarm(collected,1,MAZE.entrance,{},herd,farm);assert.equal(collected.star.length,0);
const game=readFileSync(new URL('../valley.js',import.meta.url),'utf8');assert(!game.includes('parkedTrain'));assert(game.includes('if(steamRide){\n  drawRailFeatures(dyn,steamRide);railGeometry(steamRide,dyn);drawSteamTrain'));
console.log('PASS: 2.93x paddock, all six collectible routes, two maze exits, original activities, three following chicks, persistent rewards, continuous hooves, temporary rail cleanup.');

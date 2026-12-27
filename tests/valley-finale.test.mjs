import assert from 'node:assert/strict';
import {normalizeFinal,totals,inventory,spendCraft,canCraft,claimFriend,digTreasure,secretOpen,RECIPES,VILLAGERS,TREASURE_SPOTS,SECRET,stations,drawFinale,normalizePhotos} from '../valley-finale.js';
import {buildWorld,POND,HOME} from '../valley-art.js';
import {makeCollision,nearestFree,routeTo,PLAYER_RADIUS} from '../valley-physics.js';
import {makeRoom,roomCollision,normalizeExpansion,ROOMS} from '../valley-expansion.js';
import {batch} from '../valley-engine.js';
const state=normalizeFinal(),balances=totals({materials:{wood:12,acorn:5,pinecone:5,shell:5}},{materials:{wheat:2,carrot:2}},{harvests:{sunflower:2,tulip:1}},{fish:4});
for(const recipe of RECIPES){assert(canCraft(state,balances,recipe));assert(spendCraft(state,balances,recipe));assert.equal(state.crafted[recipe.id],1)}
assert.equal(inventory(state,balances).wood,4);assert(!canCraft(state,{},RECIPES[0]));assert(!spendCraft(state,{},RECIPES[0]));
for(const q of VILLAGERS){assert(claimFriend(state,balances,q));assert(!claimFriend(state,balances,q))}
assert(!secretOpen(state));for(const q of TREASURE_SPOTS.slice(0,3)){assert(digTreasure(state,q.id));assert(!digTreasure(state,q.id))}assert(secretOpen(state));assert.deepEqual(normalizeFinal(JSON.parse(JSON.stringify(state))),state);
assert.deepEqual(normalizeFinal({treasures:3,friends:{}}).treasures,[]);
assert.equal(normalizePhotos(Array.from({length:12},()=>({image:'data:image/jpeg;base64,AAAA',name:'World'}))).length,8);assert.equal(normalizePhotos([{image:'bad'}]).length,0);
assert(HOME.maxX-HOME.minX>=18);
const c=makeCollision(buildWorld().colliders,POND);
for(const q of [...stations(),...VILLAGERS,...TREASURE_SPOTS,SECRET]){const n=nearestFree(q.x,q.z+1,c.blocked,PLAYER_RADIUS,2.2);assert(n,q.name+' inaccessible');assert(routeTo({x:0,z:3},n,c.blocked).length,q.name+' unreachable')}
for(let t=0;t<15;t+=.5){const b=batch();drawFinale(b,t,{x:0,z:0},state,1,2);for(const list of Object.values(b))for(const q of list)assert(q.m.every(Number.isFinite))}
for(const id of Object.keys(ROOMS).filter(id=>ROOMS[id].home))for(let furniture=0;furniture<3;furniture++)for(let wallpaper=0;wallpaper<3;wallpaper++){const decor={furniture,wallpaper,floor:3,layout:1};const scene=makeRoom(id,decor),c=roomCollision(scene);assert(!c.blocked(0,3.1));for(const a of scene.acts){const n=nearestFree(a.x,a.z,c.blocked,PLAYER_RADIUS,1);assert(n,id+' '+a.label);assert(routeTo({x:0,z:3.1},n,c.blocked).length,id+' '+a.label+' route')}}
assert.equal(normalizeExpansion({decor:{living:{floor:3,furniture:2,wallpaper:2}}}).decor.living.furniture,2);
console.log('PASS: crafting debit and save recovery, all four friendships, treasure gating, 22 reachable new stations and activities, photos, furniture options and animated transforms.');

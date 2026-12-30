import assert from 'node:assert/strict';
import {buildWorld,POND,LOCATIONS,PORTALS} from '../valley-art.js';
import {lifeScenery,LANDMARKS} from '../valley-life.js';
import {TREE,treeCollision} from '../wonder-story.js';
import {stations} from '../valley-finale.js';
import {prepareScenery,batch,rgb,lahoreFaceWhite} from '../valley-engine.js';
import {makeCollision,clearLine,routeTo} from '../valley-physics.js';
import {solidOverlap,boundsOverlap,isTree} from '../valley-map-clearance.js';
import {pigeonModel} from '../valley-animals.js';
const w=buildWorld(),living=lifeScenery(),all=[...w.colliders,...living.colliders,...treeCollision()];
const fixed=all.filter(c=>!(/^(hill|ocean water)$|^farm (chicken|chick|duck|sheep|cow|pig|pony)-|^woodland |^beach crab /.test(c.name)));
const intentional=(a,b)=>a.name.includes('fence')&&b.name.includes('fence')||a.name===b.name&&/corn maze row|zoo habitat railing|waterfall rock/.test(a.name)||[a.name,b.name].every(n=>n.startsWith('station ')) && Math.hypot(a.x-b.x,a.z-b.z)<1.8;
for(let i=0;i<fixed.length;i++)for(let j=i+1;j<fixed.length;j++)if(!intentional(fixed[i],fixed[j]))assert(!solidOverlap(fixed[i],fixed[j]),JSON.stringify([fixed[i],fixed[j]]));
const groups=prepareScenery(w.b),trees=groups.filter(g=>g.kind==='tree'),roofs=groups.filter(g=>['building','shelter','market stall'].includes(g.kind));
assert.equal(trees.length,w.colliders.filter(isTree).length);
for(let i=0;i<trees.length;i++){for(let j=i+1;j<trees.length;j++)assert(!boundsOverlap(trees[i].bounds,trees[j].bounds));for(const r of roofs)assert(!boundsOverlap(trees[i].bounds,r.bounds));}
const c=makeCollision(all,POND),blocked=c.blocked;
for(const s of stations()){const front={x:s.x,z:s.z+1},end={x:s.x,z:s.z+3.4};assert(!blocked(front.x,front.z),s.id);assert(!blocked(end.x,end.z),s.id);assert(clearLine(front,end,blocked),s.id);}
for(const p of [...PORTALS,TREE,...LANDMARKS.filter(q=>q.tx!=null)]){assert(!blocked(p.tx,p.tz),p.name||'workspace');}
for(const fan of [true,false])for(const air of [0,.5,1]){const b=batch();pigeonModel(b,{x:0,z:0,air,fantail:fan,seed:1,walk:.5,gaitPhase:.2},.7);for(const o of Object.values(b).flat())assert(o.m.every(Number.isFinite));assert.equal(b.pigeonBands.length,0);if(!fan){assert(b.pigeonWing.every(o=>o.color.join()===rgb('#986c52').join()));for(const k of ['lahoreBody','lahoreNeck','lahoreHead']){assert.equal(b[k].length,1);assert.equal(b[k][0].color.join(),rgb('#986c52').join())}assert(b.silk.filter(o=>o.color.join()===rgb('#fffdf8').join()).length>=6)}}
console.log('PASS: '+fixed.length+' static solid footprints, '+trees.length+' complete separated trees, '+roofs.length+' roofed structures, all station corridors and entrances, and Lahore pigeon markings/foot muffs.');

// Forehead stripe runs from crown to the upper beak; both cheeks remain white.
for(const y of [-.15,0,.2,.4,.6,.8])assert(lahoreFaceWhite(0,y,Math.sqrt(1-y*y))<.02);
for(const x of [-.66,.66])for(const y of [-.15,.10,.24])assert(lahoreFaceWhite(x,y,Math.sqrt(1-x*x-y*y))>.98);
assert(lahoreFaceWhite(0,-.42,Math.sqrt(1-.42**2))>.98);
console.log('PASS: connected brown forehead stripe, white eye patches and white lower face.');

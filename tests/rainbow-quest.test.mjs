import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CHAPTERS,RAINBOW_TREE,normalizeCampaign,currentChapter,recordCampaign,chapterTasks,chapterReady,claimChapter,crystalCount,rainbowTreeCollision,drawRainbowTree} from '../rainbow-quest.js';
import {buildWorld,POND,TREASURES,LOCATIONS} from '../valley-art.js';
import {lifeScenery} from '../valley-life.js';
import {treeCollision} from '../wonder-story.js';
import {batch} from '../valley-engine.js';
import {makeCollision,routeTo,clearLine,PLAYER_RADIUS} from '../valley-physics.js';
const c=normalizeCampaign();assert.equal(c.stage,0);assert.equal(c.started,false);assert.equal(currentChapter(c).id,'village');
const full={poppy:true,sam:true,maze:6,animals:['rabbit'],wood:3,built:3,lily:true,ocean:1,race:true,zoo:11,dragon:true,island:1,furniture:2,cloud:true,atTree:true};
assert.equal(claimChapter(c,full),null);c.started=true;
assert.equal(claimChapter(c,full),null);assert(recordCampaign(c,'inspected'));assert(!recordCampaign(c,'inspected'));assert(recordCampaign(c,'metPoppy'));assert(!recordCampaign(c,'unknown'));
let stars=0;
const facts=[{}, {sam:true,maze:5}, {animals:['cow'],wood:3,built:3}, {lily:true,ocean:0}, {race:false}, {zoo:10,dragon:true}, {island:0}, {furniture:1,cloud:true}, {atTree:false}];
for(let i=0;i<CHAPTERS.length;i++){
 assert.equal(currentChapter(c).index,i);
 if(i>0){assert(!chapterReady(c,facts[i]));assert.equal(claimChapter(c,facts[i]),null)}
 const tasks=chapterTasks(c,full);assert(tasks.length&&tasks.every(q=>q.value===q.target));
 const r=claimChapter(c,full);assert.equal(r.chapter.index,i);stars+=r.stars;assert.equal(crystalCount(c),Math.min(i+1,8));assert.equal(r.complete,i===8);
 const saved=normalizeCampaign(JSON.parse(JSON.stringify(c)));assert.deepEqual(saved,c);
}
assert.equal(stars,26);assert.equal(claimChapter(c,full),null);assert.equal(currentChapter(c),null);
assert.equal(normalizeCampaign({stage:-2}).stage,0);assert.equal(normalizeCampaign({stage:Infinity}).stage,0);assert.equal(normalizeCampaign({stage:99,guide:false}).guide,false);
const w=buildWorld(),colliders=[...w.colliders,...lifeScenery().colliders,...treeCollision()],before=makeCollision(colliders,POND);
assert(!before.blocked(RAINBOW_TREE.x,RAINBOW_TREE.z,2.3));
assert(TREASURES.every(([x,z])=>Math.hypot(x-RAINBOW_TREE.x,z-RAINBOW_TREE.z)>2.7));
const after=makeCollision([...colliders,rainbowTreeCollision()],POND);
assert(after.blocked(RAINBOW_TREE.x,RAINBOW_TREE.z,PLAYER_RADIUS));assert(!after.blocked(RAINBOW_TREE.tx,RAINBOW_TREE.tz,PLAYER_RADIUS));
const village=LOCATIONS.find(q=>q.id==='village'),dest={x:RAINBOW_TREE.tx,z:RAINBOW_TREE.tz},path=routeTo(village,dest,after.blocked);assert(path.length);let prev=village;for(const p of path){assert(clearLine(prev,p,after.blocked));prev=p}
const faded=batch(),restored=batch();drawRainbowTree(faded,1,normalizeCampaign());drawRainbowTree(restored,1,c,true);
const shapes=b=>Object.values(b).flat();assert(shapes(restored).length>shapes(faded).length);assert(shapes(restored).every(p=>p.m.every(Number.isFinite)));
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8'),game=readFileSync(new URL('../valley.js',import.meta.url),'utf8'),sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
assert(app.includes('if(match.finish!==null){finished=true;started=false;put(RACE_STORY_KEY,true)'));
for(const marker of ['put(RAINBOW_KEY,campaign)','campaignGuide','rainbowStoryButton','showCampaign','rainbowTreeCollision()','gameProof.dragon','life.island','story.cloudTreasure','zoo.seen.length','recordCampaign(campaign,\'metPoppy\')','recordCampaign(campaign,\'inspected\')'])assert(game.includes(marker),marker);
assert(sw.includes('rainbow-quest.js?v=83')&&sw.includes('rainbow-quest.css?v=83'));
console.log('PASS: nine sequential chapters, actual gameplay gates, existing achievements, 8 crystals, 26 one-time reward stars, reload, reachable Rainbow Tree, final effects and offline asset registration.');

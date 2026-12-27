import {FOREST_SHIFT} from './valley-layout.js?v=48';
import {batch,part} from './valley-engine.js?v=48';
import {circle,rect} from './valley-physics.js?v=48';
export const STORY_KEY='wonder-valley-story-v1';
export const TREE={x:-8,z:19,tx:-8,tz:16.8};
export const WOOD=[{id:'village',name:'Village wood',icon:'🪵',x:-4,z:13},{id:'meadow',name:'Meadow wood',icon:'🪵',x:8,z:19},{id:'woods',name:'Woodland wood',icon:'🪵',x:-8,z:-36+FOREST_SHIFT}];
export const ROOFS=['#8db9e0','#b5a0db','#8ccda7','#efb3cb','#f4cb84','#e6dac9'];
export const UPGRADES=[{id:'pet',icon:'🐾',name:'Cloud pet bed',lead:'Care for your pet',hint:'Give your pet a snack or play together.',target:1},{id:'garden',icon:'🌻',name:'Flower furniture',lead:'Grow a plant',hint:'Plant, water and harvest a flower or crop.',target:1},{id:'explorer',icon:'⭐',name:'Starlight furniture',lead:'Visit a village shop',hint:'Walk inside any village shop.',target:1}];
export const STORY_ROOMS=['living','bedroom','kitchen','treehouse'];
export function normalizeStory(raw={}){
 const obj=raw&&typeof raw==='object'?raw:{},allowed=UPGRADES.map(q=>q.id),claimed=Array.isArray(obj.claimed)?[...new Set(obj.claimed.filter(id=>allowed.includes(id)))]:[],wood=Array.isArray(obj.wood)?[...new Set(obj.wood.filter(id=>WOOD.some(q=>q.id===id)))]:[],step=wood.length===WOOD.length?Math.min(3,Math.max(0,Math.floor(+obj.step||0))):0,applied={};
 for(const id of STORY_ROOMS)if(claimed.includes(obj.applied?.[id]))applied[id]=obj.applied[id];
 return{wood,step,roof:Math.min(ROOFS.length-1,Math.max(0,Math.floor(+obj.roof||0))),claimed,applied,cloudTreasure:!!obj.cloudTreasure&&step===3&&claimed.length>=2};
}
export function missionProgress(id,state,expansion){return id==='pet'?Math.max(expansion.care||0,state.hearts||0):id==='garden'?state.harvest||0:id==='explorer'?(expansion.rooms||[]).filter(x=>!['living','bedroom','kitchen','treehouse','cloud','island','cave'].includes(x)).length:0}
export function claimUpgrade(story,id,state,expansion){if(!UPGRADES.some(q=>q.id===id)||story.claimed.includes(id)||missionProgress(id,state,expansion)<1)return false;story.claimed.push(id);return true}
export function collectWood(story,id){if(!WOOD.some(q=>q.id===id)||story.wood.includes(id))return false;story.wood.push(id);return true}
export function buildTree(story){if(story.wood.length!==WOOD.length||story.step>=3)return false;story.step++;return true}
export const cloudUnlocked=s=>s.step===3&&s.claimed.length>=2;
const box=(b,c,x,y,z,a,h,d,yaw=0)=>part(b,'box',c,x,y,z,a,h,d,yaw);
const ball=(b,c,x,y,z,a,h,d,yaw=0,pitch=0,roll=0)=>part(b,'silk',c,x,y,z,a,h,d,yaw,pitch,roll);
const cyl=(b,c,x,y,z,a,h,d=a,yaw=0,pitch=0,roll=0)=>part(b,'cylinder',c,x,y,z,a,h,d,yaw,pitch,roll);
const star=(b,c,x,y,z,s,yaw=0)=>part(b,'star',c,x,y,z,s,s,s,yaw);
const disc=(b,c,x,z,a,d=a,y=.035)=>part(b,'disc',c,x,y,z,a,.015,d);
export function treeCollision(){return [rect(TREE.x,TREE.z,1.55,1.35,0,4.9,'treehouse trunk and platform')]}
export function drawStory(b,t,s){
 const {x,z}=TREE;disc(b,'#d8e7b0',x,z,2.45,2.2);
 cyl(b,'#b98a60',x,1.6,z,.53,1.6);cyl(b,'#d7a879',x-.13,1.45,z+.22,.12,1.4);
 for(let i=0;i<9;i++){const a=i*2.4;ball(b,i%2?'#87c69a':'#a4d7a0',x+Math.sin(a)*1.22,4.25+Math.sin(i)*.53,z+Math.cos(a)*.9,1.05,.85,1.0)}
 if(s.step>=1){for(let i=0;i<8;i++)box(b,i%2?'#d2ab7d':'#e1bc8b',x-1.57+i*.45,2.28,z,.225,.105,1.55);for(let k=0;k<2;k++){let xx=x+(k?1.40:-1.40);cyl(b,'#c69b70',xx,1.12,z,.095,1.12);cyl(b,'#e1bb88',xx,1.03,z-1.16,.09,1.03)}for(let i=0;i<6;i++)box(b,'#e7bb86',x-.90, .20+i*.36,z-1.55,.45,.065,.18);for(let dx of [-1.40,-.42])box(b,'#d3a577',x+dx,1.12,z-1.55,.055,1.12,.055)}
 if(s.step>=2){box(b,'#f2d3ae',x,3.05,z+.30,1.26,.67,1.04);for(let i=0;i<5;i++)box(b,'#e6bc94',x,2.52+i*.25,z-.76,1.25,.025,.022);box(b,'#b6ddea',x+.61,3.14,z-.77,.40,.34,.035);box(b,'#fff2d9',x+.61,3.14,z-.82,.035,.34,.03);box(b,'#fff2d9',x+.61,3.14,z-.82,.40,.035,.03);box(b,'#a8cdbb',x-.51,2.92,z-.78,.35,.52,.05);ball(b,'#f6cd82',x-.28,2.88,z-.85,.035,.035,.035);for(let i=0;i<7;i++)box(b,'#fff0d5',x-1.4+i*.46,2.59,z-1.43,.045,.25,.055);box(b,'#fff0d5',x,2.85,z-1.43,1.48,.055,.075)}
 if(s.step>=3){part(b,'roof',ROOFS[s.roof],x,3.73,z+.3,1.48,.63,1.22);star(b,'#ffe6a1',x,3.72,z-.99,.22);for(let side of [-1,1]){ball(b,'#f4d99b',x+side*1.2,2.95,z-1.30,.11,.15,.10);cyl(b,'#cba87b',x+side*1.2,2.77,z-1.30,.04,.14)}}
 for(const q of WOOD){if(s.wood.includes(q.id))continue;disc(b,'#f6dfae',q.x,q.z,.68,.5);for(let j=0;j<3;j++)cyl(b,'#b48b65',q.x+(j-1)*.20,.13+(j===1?.15:0),q.z,.12,.32,.12,0,Math.PI/2);box(b,'#e7cc91',q.x,.17,q.z,.35,.045,.05);star(b,'#ffe9a9',q.x,.67+Math.sin(t*3+q.x)*.06,q.z,.12,t)}
}
export function makeCloudGarden(story={}){
 const b=batch(),colliders=[],acts=[];
 box(b,'#b9dce9',0,-.29,0,35,.10,35);disc(b,'#e7edf1',0,0,8.2,6.6,.012);disc(b,'#faf3e5',0,0,5.55,4.68,.035);disc(b,'#cbe2bf',0,-.2,4.20,3.58,.050);
 for(let i=0;i<16;i++){const a=i*Math.PI/8,x=Math.cos(a)*5.3,z=Math.sin(a)*4.33;ball(b,'#fff5ee',x,.21,z,.85,.33,.67);if(i%2===0)ball(b,'#e4e9f4',x,.28,z,.58,.35,.55)}
 for(let i=0;i<8;i++){const a=i*2.4,x=Math.cos(a)*11,z=Math.sin(a)*11-5;ball(b,'#f9f1ef',x,.7,z,2.7,.60,1.4);ball(b,'#e6eaf5',x+.6,.9,z,1.6,.9,1.1)}
 for(let i=0;i<14;i++){const a=i*2.4,x=Math.cos(a)*3.3,z=Math.sin(a)*2.6;for(let j=0;j<5;j++){const v=j*2*Math.PI/5;ball(b,['#efb7d7','#b5b9eb','#f2d69b'][i%3],x+Math.cos(v)*.10,.18,z+Math.sin(v)*.1,.11,.09,.11)}ball(b,'#ffeab0',x,.20,z,.09,.09,.09)}
 const r=1.65;for(let k=0;k<5;k++)for(let j=0;j<=18;j++){const a=j*Math.PI/18,rr=r-k*.15;ball(b,['#eba6c4','#f7d094','#f7e5a4','#a6d8bf','#afa8e2'][k],Math.cos(a)*rr,1.0+Math.sin(a)*rr,-3,.11,.11,.12)}
 for(const dx of [-1.65,1.65]){ball(b,'#fff1de',dx,.48,-3,.36,.44,.39);colliders.push(circle(dx,-3,.36,1.5,'rainbow cloud'))}
 cyl(b,'#a9c4dc',0,.35,-1.7,.59,.35);star(b,story.cloudTreasure?'#ddcde9':'#ffe094',0,.94,-1.7,.53);colliders.push(circle(0,-1.7,.62,1.3,'cloud treasure pedestal'));
 acts.push({kind:'cloudtreasure',x:0,z:-.75,label:'Cloud treasure',icon:'⭐',r:1.5},{kind:'exit',x:0,z:3.65,label:'Return home',icon:'🏡',r:1.2});
 return {b,colliders,acts,island:true};
}

// All new progression is profile-local and independent of older save counts.
import {batch,part,group,scenerySnapshot,markScenery} from './valley-engine.js?v=78';
import {FOREST,BEACH,SCENIC,stationPosition} from './valley-layout.js?v=78';
import {FARM} from './valley-farm.js?v=78';
import {avatar,LOCATIONS,tree} from './valley-art.js?v=78';
import {circle,rect} from './valley-physics.js?v=78';
export const FINAL_KEY='wonder-valley-adventures-v1',PHOTO_KEY='wonder-valley-scrapbook-v1';
export const MATERIALS=[
 {id:'wood',name:'Wood',icon:'🪵'},{id:'acorn',name:'Acorns',icon:'🌰'},{id:'pinecone',name:'Pinecones',icon:'🌲'},{id:'shell',name:'Seashells',icon:'🐚'},{id:'flower',name:'Flowers',icon:'🌷'},
 {id:'wheat',name:'Wheat',icon:'🌾'},{id:'carrot',name:'Carrots',icon:'🥕'},{id:'corn',name:'Corn',icon:'🌽'},{id:'berry',name:'Berries',icon:'🍓'},{id:'fish',name:'Fish',icon:'🐟'},{id:'apple',name:'Apples',icon:'🍎'},{id:'orange',name:'Oranges',icon:'🍊'}];
export const RECIPES=[
 {id:'crafted-bench',name:'Rosewood bench',icon:'🪑',cost:{wood:2,pinecone:1},color:0},
 {id:'shell-lantern',name:'Seashell lantern',icon:'🏮',cost:{wood:1,shell:3},color:4},
 {id:'birdhouse',name:'Woodland birdhouse',icon:'🐦',cost:{wood:3,acorn:2},color:2},
 {id:'flower-arch',name:'Blossom arch',icon:'🌸',cost:{wood:2,flower:2},color:1}
];
export const VILLAGERS=[
 {id:'poppy',name:'Poppy',icon:'🌻',x:-3,z:7,material:'flower',target:2,style:{hair:2,hairColor:1,skin:1,outfit:5,shoes:2,accessory:2}},
 {id:'leo',name:'Leo',icon:'🌳',x:FOREST.x+2,z:FOREST.z+3,material:'wood',target:3,style:{boy:true,hair:1,hairColor:2,skin:3,outfit:7,shoes:1,accessory:0}},
 {id:'lily',name:'Lily',icon:'🐚',x:BEACH.x+2,z:BEACH.z+3,material:'shell',target:3,style:{hair:4,hairColor:3,skin:0,outfit:4,shoes:4,accessory:3}},
 {id:'sam',name:'Sam',icon:'🌾',x:FARM.x+2,z:FARM.z-8,material:'wheat',target:2,style:{boy:true,hair:3,hairColor:0,skin:2,outfit:1,shoes:3,accessory:0}}
];
export const TREASURE_SPOTS=[
 {id:'sand',name:'Pearl treasure',icon:'🐚',x:BEACH.x-3,z:BEACH.z+9},
 {id:'grove',name:'Starlight treasure',icon:'✨',x:SCENIC[2].x+3,z:SCENIC[2].z+1},
 {id:'woods',name:'Forest treasure',icon:'🌳',x:FOREST.x+4,z:FOREST.z-2},
 {id:'hill',name:'Sunset treasure',icon:'🌄',x:SCENIC[1].x+2,z:SCENIC[1].z+3},
 {id:'meadow',name:'Meadow treasure',icon:'🦋',x:SCENIC[0].x-4,z:SCENIC[0].z+1}
];
export const SECRET={x:FOREST.x-3,z:FOREST.z-7,name:'Secret crystal grotto',icon:'💎'};
const count=v=>Number.isFinite(+v)?Math.max(0,Math.min(99999,Math.floor(+v))):0;
export function normalizeFinal(raw={}){const r=raw||{};return{spent:Object.fromEntries(MATERIALS.map(q=>[q.id,count(r.spent?.[q.id])])),crafted:Object.fromEntries(RECIPES.map(q=>[q.id,count(r.crafted?.[q.id])])),treasures:TREASURE_SPOTS.filter(q=>Array.isArray(r.treasures)&&r.treasures.includes(q.id)).map(q=>q.id),friends:VILLAGERS.filter(q=>Array.isArray(r.friends)&&r.friends.includes(q.id)).map(q=>q.id),secretClaimed:!!r.secretClaimed,ambience:r.soundscape===2&&r.ambience===true,soundscape:2,brushes:count(r.brushes)}}
export function totals(forest,farm,life,state,market={}){return{...Object.fromEntries(MATERIALS.map(q=>[q.id,0])),...forest.materials,...farm.materials,flower:count(life.harvests?.sunflower)+count(life.harvests?.tulip)+count(life.harvests?.daisy)+count(life.harvests?.rose)+count(life.harvests?.lavender)+count(market.goods?.flower),berry:count(farm.materials?.berry)+count(market.goods?.berry),apple:count(market.goods?.apple),orange:count(market.goods?.orange),fish:count(state.fish)}}
export function inventory(final,balances){return Object.fromEntries(MATERIALS.map(q=>[q.id,Math.max(0,count(balances[q.id])-count(final.spent[q.id]))]))}
export const canCraft=(final,balances,recipe)=>Object.entries(recipe.cost).every(([id,n])=>inventory(final,balances)[id]>=n);
export function spendCraft(final,balances,recipe){if(!recipe||!canCraft(final,balances,recipe))return false;for(const [id,n] of Object.entries(recipe.cost))final.spent[id]+=n;final.crafted[recipe.id]++;return true}
export function claimFriend(final,balances,q){if(!q||final.friends.includes(q.id)||count(balances[q.material])<q.target)return false;final.friends.push(q.id);return true}
export function digTreasure(final,id){if(!TREASURE_SPOTS.some(q=>q.id===id)||final.treasures.includes(id))return false;final.treasures.push(id);return true}
export const secretOpen=final=>final.treasures.length>=3;
export const stationFor=q=>({id:q.id,name:q.name,icon:'🚉',...stationPosition(q)});
export const stations=()=>LOCATIONS.map(stationFor);
const S=(b,c,x,y,z,a,h,d,p=null,roll=0)=>part(b,'silk',c,x,y,z,a,h,d,0,0,roll,p);
const B=(b,c,x,y,z,a,h,d,yaw=0,pitch=0,roll=0,p=null)=>part(b,'box',c,x,y,z,a,h,d,yaw,pitch,roll,p);
const D=(b,c,x,z,a,d,y=.035)=>part(b,'disc',c,x,y,z,a,.01,d);
const WIND_TREES=[{x:FOREST.x-8,z:FOREST.z+6},{x:SCENIC[0].x+8,z:SCENIC[0].z+4},{x:SCENIC[2].x-8,z:SCENIC[2].z+4}];
export const WATERFALL={x:SCENIC[1].x-4,z:SCENIC[1].z-8};
export function finaleScenery(){
 const b=batch(),colliders=[];
 for(const q of stations()){const start=scenerySnapshot(b),p=group(null,q.x,0,q.z);D(b,'#f1deb1',q.x,q.z,1.3,.9);B(b,'#e5c6a1',0,.12,0,.91,.12,.47,0,0,0,p);for(const side of [-1,1])B(b,'#eac5a6',side*.82,.86,-.26,.07,.85,.07,0,0,0,p);B(b,'#bca9dc',0,1.68,-.1,1.03,.10,.65,0,0,0,p);B(b,'#fff8e5',0,1.33,-.25,.61,.22,.08,0,0,0,p);S(b,'#8ec9df',0,1.35,-.15,.17,.16,.05,p);markScenery(b,start,'shelter');colliders.push(rect(q.x,q.z-.10,1.03,.65,0,1.80,'station shelter'));for(const side of [-1,1])colliders.push(circle(q.x+side*.82,q.z-.26,.07,1.6,'station post'))}
 // Water pours from a rounded rocky ledge into the little pool.
 const {x,z}=WATERFALL;D(b,'#e5d7ae',x,z+1.3,3.0,2);D(b,'#86cbd9',x,z+1.3,2.7,1.7,.05);
 for(let i=0;i<5;i++){const dx=(i-2)*.64,y=1.2+(2-Math.abs(i-2))*.2;S(b,'#9eada6',x+dx,y,z-1.2,.72,y,.76);colliders.push(circle(x+dx,z-1.2,.55,y*2,'waterfall rock'))}
 colliders.push(rect(x,z+1.3,2.6,1.5,0,.12,'waterfall pool'));
 for(const q of WIND_TREES){tree(b,q.x,q.z,1.1,2);colliders.push(circle(q.x,q.z,.25,3,'wind tree'))}
 for(const q of VILLAGERS)colliders.push(circle(q.x,q.z,.40,1.8,'villager '+q.id));
 return{b,colliders}
}
export function drawFinale(b,t,player,final,night=0,season=0){
 const near=(x,z,r=26)=>Math.hypot(x-player.x,z-player.z)<r;
 for(const q of VILLAGERS){if(!near(q.x,q.z,20))continue;const face=Math.atan2(player.x-q.x,player.z-q.z),pose={wave:Math.max(0,Math.sin(t*1.3+q.x))*.25};avatar(b,q.x,Math.sin(t*2+q.z)*.015,q.z,face,{skin:1,hair:0,hairColor:0,outfit:0,shoes:0,accessory:0,...q.style},t+q.x*.2,0,pose)}
 for(const q of TREASURE_SPOTS){if(final.treasures.includes(q.id)||!near(q.x,q.z))continue;D(b,'#d7b37e',q.x,q.z,.56,.43,.08);for(let i=0;i<3;i++)S(b,'#ddbd88',q.x+(i-1)*.22,.11,q.z,.25,.13,.22);B(b,'#bf8d5d',q.x,.23,q.z,.31,.14,.22);S(b,'#e7b973',q.x,.36,q.z,.33,.14,.23);for(const side of [-1,1])B(b,'#f1d283',q.x+side*.20,.29,q.z,.026,.19,.24);B(b,'#fff0ac',q.x,.29,q.z+.23,.065,.08,.02);part(b,'star','#fff0ad',q.x,.7+Math.sin(t*2+q.x)*.12,q.z,.17,.17,.17,t)}
 if(secretOpen(final)&&near(SECRET.x,SECRET.z)){D(b,'#c9acdf',SECRET.x,SECRET.z,.65,.62,.055);for(let i=0;i<5;i++){let a=i*Math.PI/4;S(b,'#b8a2d8',SECRET.x+Math.cos(a)*.8,.55+Math.sin(a)*.7,SECRET.z,.25,.40,.26)}part(b,'star','#fff0be',SECRET.x,1.5+Math.sin(t*2)*.12,SECRET.z,.2,.2,.2,t)}
 if(near(WATERFALL.x,WATERFALL.z)){const {x,z}=WATERFALL;for(let i=0;i<8;i++){let y=2.4-((t*.8+i*.15)%1)*2.25;S(b,i%2?'#b4edf0':'#e5f9ed',x+(i%3-1)*.28,y,z-.4,.16,.33,.13);D(b,'#d3f5ee',x+Math.sin(i)*.8,z+.55+Math.cos(i)*.6,.14,.10,.075)}}
 // Fireflies at evening and a few falling leaves; anchored to the landscape.
 if(night>.35||season===2)for(let i=0;i<14;i++){let a=t*.45+i*2.4,x=player.x+Math.sin(a)*(3+i%4),z=player.z+Math.cos(a)*(3+i%5),y=.3+(i*.41+t*.25)%2.4;if(night>.35){S(b,'#fff2a0',x,y,z,.033,.038,.034);S(b,[1,.9,.45,.25],x,y,z,.09,.09,.09)}else S(b,'#e8a96c',x,y,z,.09,.026,.05,null,Math.sin(t*2+i))}
}
export function normalizePhotos(raw){return Array.isArray(raw)?raw.filter(q=>q&&typeof q.image==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(q.image)&&q.image.length<350000).slice(0,8).map(q=>({image:q.image,name:String(q.name||'Wonder Valley').slice(0,50)})):[]}

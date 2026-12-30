import {BOW_HOUSE,FOREST_SHIFT,PLAY_DX,GARDEN_DX,POND_DX} from './valley-layout.js?v=75';
// Wonder Valley living neighbourhood. All discoveries are local, untimed and replayable.
import {batch,part,group,clamp} from './valley-engine.js?v=75';
import {circle,rect} from './valley-physics.js?v=75';
import {avatar,petModel,flower,butterflyModel,butterflyFlight} from './valley-art.js?v=75';
const TAU=Math.PI*2;
export const SEEDS=[
 {id:'sunflower',name:'Sunflower',icon:'🌻',color:'#f7cd61',time:4500},
 {id:'tulip',name:'Tulip',icon:'🌷',color:'#ed9bc7',time:5200},
 {id:'strawberry',name:'Strawberry',icon:'🍓',color:'#ec7c99',time:5800},
 {id:'carrot',name:'Carrot',icon:'🥕',color:'#edab63',time:5000},
 {id:'blueberry',name:'Blueberry',icon:'🫐',color:'#9ba7e8',time:6200},
 {id:'daisy',name:'Daisy',icon:'🌼',color:'#fff4df',time:4700},
 {id:'rose',name:'Rose',icon:'🌹',color:'#e66f9d',time:5100,market:true},
 {id:'lavender',name:'Lavender',icon:'🪻',color:'#a38ad8',time:5100,market:true}
];
export const EGGS=[
 {id:'peach',animal:0,name:'Peach kitten',color:'#f5b7cb',x:-12,z:12},
 {id:'bunny',animal:2,name:'Meadow bunny',color:'#afcee9',x:-9,z:-36+FOREST_SHIFT},
 {id:'panda',animal:3,name:'Cloud panda',color:'#d6b4ed',x:12,z:-37+FOREST_SHIFT},
 {id:'puppy',animal:1,name:'Honey puppy',color:'#f5d09b',x:30+PLAY_DX-13,z:19},
 {id:'dragon',animal:4,name:'Sunny dragon',color:'#a8dfbc',x:-37+GARDEN_DX+12,z:-18}
];
export const BUTTERFLIES=[
 {id:'rose',name:'Rosewing',color:'#ec86b5',x:-18,z:-8},
 {id:'gold',name:'Sunbeam',color:'#edbf59',x:-41+GARDEN_DX+12,z:-12},
 {id:'mint',name:'Mintleaf',color:'#7dcfae',x:-4,z:-36+FOREST_SHIFT},
 {id:'blue',name:'Skybell',color:'#83bde8',x:11+POND_DX,z:-11},
 {id:'violet',name:'Lilac flutter',color:'#b39be8',x:32+PLAY_DX-13,z:9},
 {id:'pearl',name:'Pearlwing',color:'#fff2d5',x:-12,z:22}
];
export const LANDMARKS=[
 {id:'picnic',name:'Picnic meadow',icon:'🧺',x:-12,z:10,r:2.4,color:'#f4b4c8'},
 {id:'birdhouse',name:'Bow’s birdhouse',icon:'🕊️',x:BOW_HOUSE.x,z:BOW_HOUSE.z,tx:BOW_HOUSE.tx,tz:BOW_HOUSE.tz,r:2.4,color:'#b4d7a8'},
 {id:'station',name:'Rainbow railway',icon:'🚂',x:9,z:9,r:2.7,color:'#b6b0eb'},
 {id:'island',name:'Island ferry',icon:'⛵',x:27+POND_DX,z:-5,r:2.5,color:'#9cdae4'},
 {id:'festival',name:'Balloon festival',icon:'🎈',x:24,z:15,r:2.6,color:'#f4b1cb'},
 {id:'magic',name:'Magic meadow',icon:'🌈',x:-10,z:-25,r:2.5,color:'#d7b6f0'},
 {id:'gift',name:'Surprise gazebo',icon:'🎁',x:12,z:-6,r:2.3,color:'#efca87'}
];
export const GIFTS=[
 {id:'rose',name:'Rose garden lantern',icon:'🌷',color:'#ec9fbc'},
 {id:'mint',name:'Mint star lantern',icon:'⭐',color:'#8fd9c4'},
 {id:'gold',name:'Golden sun lantern',icon:'☀️',color:'#f1cb7d'},
 {id:'lilac',name:'Lilac moon lantern',icon:'🌙',color:'#b6aae8'},
 {id:'sky',name:'Sky blue lantern',icon:'💎',color:'#92c8e8'},
 {id:'pearl',name:'Pearl flower lantern',icon:'🌼',color:'#fff0d0'},
 {id:'shell',name:'Island shell lantern',icon:'🐚',color:'#a8dfdf',exclusive:true}
];
const idList=(raw,list)=>Array.isArray(raw)?[...new Set(raw.filter(id=>list.some(x=>x.id===id)))]:[];
const safeN=(n,max=9999)=>Math.floor(clamp(Number.isFinite(+n)?+n:0,0,max));
export function normalizeLife(raw={}){
 raw=raw&&typeof raw==='object'?raw:{};
 const eggs=idList(raw.eggs,EGGS),gifts=idList(raw.gifts,GIFTS);
 return {eggs,butterflies:idList(raw.butterflies,BUTTERFLIES),companion:eggs.includes(raw.companion)?raw.companion:null,gifts,giftDate:typeof raw.giftDate==='string'?raw.giftDate:'',giftDecor:gifts.includes(raw.giftDecor)?raw.giftDecor:null,seed:Array.from({length:3},(_,i)=>SEEDS.some(q=>q.id===raw.seed?.[i])?raw.seed[i]:'sunflower'),cropAt:Array.from({length:3},(_,i)=>Math.max(0,Number.isFinite(+raw.cropAt?.[i])?+raw.cropAt[i]:0)),harvests:Object.fromEntries(SEEDS.map(q=>[q.id,safeN(raw.harvests?.[q.id])])),picnics:safeN(raw.picnics),birdhouse:raw.birdhouse===true,birdColor:safeN(raw.birdColor,5),birdFeed:safeN(raw.birdFeed),festival:safeN(raw.festival),island:safeN(raw.island),train:safeN(raw.train),magic:safeN(raw.magic),lights:Object.fromEntries(['living','bedroom','kitchen'].map(k=>[k,raw.lights?.[k]!==false])),fridge:raw.fridge===true};
}
export function dayKey(date=new Date()){return [date.getFullYear(),date.getMonth()+1,date.getDate()].join('-')}
export function nextGift(life,date=new Date()){if(life.giftDate===dayKey(date))return null;const daily=GIFTS.filter(q=>!q.exclusive);return daily.find(q=>!life.gifts.includes(q.id))||daily[(date.getDate()-1)%daily.length]}
export function seedById(id){return SEEDS.find(q=>q.id===id)||SEEDS[0]}
export function cropProgress(life,i,at=Date.now()){return clamp(1-(life.cropAt[i]-at)/seedById(life.seed[i]).time,0,1)}
export function butterflyPos(q,t){return butterflyFlight(q.x,q.z,t,BUTTERFLIES.indexOf(q),.46)}
const box=(b,c,x,y,z,rx,ry,rz,yaw=0,pitch=0,roll=0,p=null)=>part(b,'box',c,x,y,z,rx,ry,rz,yaw,pitch,roll,p);
const ball=(b,c,x,y,z,rx,ry,rz,yaw=0,pitch=0,roll=0,p=null)=>part(b,'silk',c,x,y,z,rx,ry,rz,yaw,pitch,roll,p);
const cyl=(b,c,x,y,z,r,h,d=r,yaw=0,pitch=0,roll=0,p=null)=>part(b,'cylinder',c,x,y,z,r,h,d,yaw,pitch,roll,p);
const disc=(b,c,x,z,r,d=r,y=.035)=>part(b,'disc',c,x,y,z,r,.012,d);
const star=(b,c,x,y,z,r,yaw=0)=>part(b,'star',c,x,y,z,r,r,r,yaw);
const colors=['#f3b2cb','#c1afea','#a5dac3','#f7d58b','#9ad0e8','#fff0d0'];
function chest(b,x,z,col='#f6c987'){box(b,'#c99067',x,.25,z,.47,.24,.32);box(b,col,x,.54,z,.5,.11,.35);box(b,'#fff1be',x,.43,z+.34,.095,.12,.035);star(b,'#fff8db',x,.43,z+.38,.075)}
function butterfly(b,q,t){const p=butterflyPos(q,t);butterflyModel(b,p.x,p.y,p.z,p.yaw,q.color,t,.48,BUTTERFLIES.indexOf(q))}
function gift(b,x,z,col,scale=1){box(b,col,x,.30*scale,z,.31*scale,.28*scale,.32*scale);box(b,'#fff4d7',x,.31*scale,z,.068*scale,.30*scale,.331*scale);box(b,'#fff4d7',x,.31*scale,z,.331*scale,.30*scale,.068*scale);for(let s of [-1,1])ball(b,'#fff4d7',x+s*.16*scale,.66*scale,z,.19*scale,.08*scale,.075*scale,0,0,s*.45)}
export function lifeScenery(){
 const b=batch(),colliders=[];
 const p=LANDMARKS[0];disc(b,'#dbe9ad',p.x,p.z,2.1,1.65);for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)box(b,(i+j)%2?'#f7dce3':'#f1b4c9',p.x+i*.4,.05,p.z+j*.4,.199,.012,.199);
 const h=LANDMARKS[1];disc(b,'#d6eab9',h.x,h.z,1.7);disc(b,'#efdfbc',h.x,h.z+.9,.62,.70,.06);cyl(b,'#d5ad82',h.x,.63,h.z,.09,.63);colliders.push(circle(h.x,h.z,.26,1.9,'birdhouse'));
 const station=LANDMARKS[2];disc(b,'#f3d8b0',station.x,station.z,1.7,1.15);box(b,'#e9c6a0',station.x,.10,station.z,1.5,.10,.85);for(let sign of [-1,1]){cyl(b,'#d8b8e1',station.x+sign*1.35,1.12,station.z-.6,.09,1.0);colliders.push(circle(station.x+sign*1.35,station.z-.6,.09,2.1,'station post'))}box(b,'#b5a3e6',station.x,2.19,station.z-.52,1.58,.12,.85);colliders.push(rect(station.x,station.z-.52,1.58,.85,0,2.31,'station shelter'));
 const f=LANDMARKS[4];disc(b,'#f5deb8',f.x,f.z,2.05,1.8);for(let s of [-1,1]){cyl(b,'#e9bb94',f.x+s*1.55,.95,f.z-.75,.12,.95);colliders.push(circle(f.x+s*1.55,f.z-.75,.13,2.1,'festival post'))}for(let i=0;i<9;i++)ball(b,colors[i%6],f.x+(i-4)*.36,1.96-Math.sin(i*Math.PI/8)*.22,f.z-.75,.18,.10,.12);
 const g=LANDMARKS[6];disc(b,'#f1dfb9',g.x,g.z,1.25);gift(b,g.x,g.z,'#dcb7ed',1.1);colliders.push(circle(g.x,g.z,.4,.65,'gift box'));
 // Garden windmill: a handcrafted toy-like tower, trim and slowly turning sails.
 const wx=-30,wz=-18.6;cyl(b,'#ead3b4',wx,1.10,wz,.43,1.10);part(b,'cone','#b6a6e6',wx,2.47,wz,.62,.38,.62);box(b,'#ba9d80',wx,.52,wz+.41,.16,.29,.045);ball(b,'#a3d5e4',wx,1.28,wz+.43,.13,.18,.035);colliders.push(circle(wx,wz,.46,2.9,'windmill'));
 return {b,colliders};
}
export function drawLife(b,t,life,near,active={}){
 const nearEnough=q=>Math.hypot(q.x-near.x,q.z-near.z)<22;
 if(nearEnough({x:-30,z:-18.6})){const g=group(null,-30,2.13,-18.07,0,0,t*.55);for(let i=0;i<4;i++){const a=i*Math.PI/2;box(b,'#fff0d1',Math.sin(a)*.52,Math.cos(a)*.52,0,.11,.55,.035,0,0,-a,g);box(b,'#b4a7e5',Math.sin(a)*.82,Math.cos(a)*.82,.01,.12,.24,.045,0,0,-a,g)}ball(b,'#edcba5',-30,2.13,-17.99,.12,.12,.06)}
 for(const q of EGGS)if(!life.eggs.includes(q.id)&&nearEnough(q)){disc(b,'#e9ceb2',q.x,q.z,.38,.33);ball(b,q.color,q.x,.42+Math.sin(t*2)*.055,q.z,.28,.37,.27);for(let j=0;j<4;j++)ball(b,'#fff4e2',q.x+Math.sin(j*2)*.16,.42+Math.cos(j*2)*.22,q.z+.22,.065,.065,.035);star(b,'#fff1a5',q.x,.98+Math.sin(t*2)*.1,q.z,.09,t)}
 for(const q of BUTTERFLIES)if(!life.butterflies.includes(q.id)&&nearEnough(q))butterfly(b,q,t);
 const h=LANDMARKS[1],c=life.birdhouse?colors[life.birdColor]:'#e8c8ab';
 if(nearEnough(h)){box(b,'#f6dfbf',h.x,1.48,h.z,.34,.32,.30);part(b,'roof',c,h.x,1.89,h.z,.43,.24,.37);ball(b,'#9c745c',h.x,1.54,h.z+.31,.15,.15,.028);cyl(b,'#d4a77e',h.x,1.30,h.z+.39,.038,.20,.038,0,Math.PI/2);if(life.birdhouse){for(let i=0;i<3;i++)ball(b,'#e0ba78',h.x+.25+i*.10,.12,h.z+.6,.045,.026,.04);if(active.bowFeed)for(let i=0;i<4;i++)star(b,'#fff1b5',h.x+.6*Math.sin(t+i),1.4+.16*i,h.z+.4,.05,t)}}
 const p=LANDMARKS[0];if(life.picnics||active.picnic){gift(b,p.x-.65,p.z-.25,'#d5ad85',.8);for(let i=0;i<3;i++){disc(b,'#fff4dc',p.x+.05+i*.32,p.z+.12,.16,.16,.10);ball(b,colors[i],p.x+.05+i*.32,.17,p.z+.12,.12,.08,.12)}}
 const f=LANDMARKS[4];if(nearEnough(f)){for(let i=0;i<5;i++){const x=f.x+(i-2)*.48+Math.sin(t*1.3+i)*.1,y=1.25+(i%2)*.4+Math.sin(t*2+i)*.07;ball(b,colors[i],x,y,f.z+.28,.20,.27,.20);cyl(b,'#e4c4ab',x,y-.40,f.z+.28,.012,.18,.012);ball(b,colors[i],x,y-.25,f.z+.28,.045,.055,.035)}}
 const m=LANDMARKS[5];if(active.magic&&nearEnough(m)){for(let i=0;i<6;i++)for(let j=0;j<=20;j++){const a=j*Math.PI/20,r=2-i*.21;ball(b,colors[i],m.x+Math.cos(a)*r,Math.sin(a)*r+1.25,m.z,.12,.12,.17)}for(let i=0;i<8;i++){const a=t*.8+i*.78;star(b,colors[i%6],m.x+Math.cos(a)*2.1,1.2+Math.sin(t+i)*.72,m.z+Math.sin(a)*1.3,.10,t)}}
 if(active.stars){for(let i=0;i<6;i++){const phase=(t*.32+i*.17)%1;for(let j=0;j<3;j++)star(b,colors[i],m.x-2+phase*4-j*.17,4.9-phase*2+j*.12,m.z+i*.25,.12-j*.025,t)}}
 if(active.fireworks){for(let i=0;i<16;i++){const a=t*.25+i*TAU/16,phase=(t*.48+i*.073)%1,r=phase*2.2;star(b,colors[i%6],f.x+Math.cos(a)*r,4.2+Math.sin(a)*r,f.z-2,.09+.10*(1-phase),t)}}
 if(life.giftDecor){const q=GIFTS.find(q=>q.id===life.giftDecor),x=BOW_HOUSE.giftX,z=BOW_HOUSE.giftZ;cyl(b,'#d5b28c',x,.39,z,.075,.38);ball(b,q.color,x,.90,z,.26,.32,.26);star(b,'#fff2cc',x,.90,z+.24,.13)}
}
export function makeIsland(life){
 const b=batch(),colliders=[],acts=[];
 // An actual ocean horizon rather than a floating disc.
 box(b,'#8dcfdb',0,-.12,0,35,.10,35);
 for(let i=0;i<4;i++){const x=[-15,14,-21,20][i],z=[-18,-19,-5,-8][i];disc(b,'#aadbe0',x,z,3.5,2.0,.014);disc(b,'#ecd7a8',x,z,2.6,1.65,.024);disc(b,'#acd8ab',x,z-.1,1.85,1.28,.034);ball(b,'#9ccaae',x,.35,z-.2,1.7,.70,.90)}
 disc(b,'#8ed4e7',0,0,13.5,12.2);disc(b,'#aedfe7',0,0,11.9,10.8,.042);disc(b,'#f9dfac',0,0,9.65,8.25,.055);disc(b,'#d9edb6',0,-.75,6.7,5.9,.062);
 for(let i=0;i<6;i++){const a=i*TAU/6,x=Math.cos(a)*3.7,z=-.6+Math.sin(a)*2.75;for(let ring=0;ring<7;ring++)cyl(b,ring%2?'#c99e75':'#dcb38a',x,.12+ring*.22,z,.16-ring*.003,.112);for(let j=0;j<7;j++){const g=group(null,x,1.64,z,j*TAU/7);ball(b,j%2?'#84c7a4':'#a0d9b3',0,.015,.36,.18,.085,.56,0,-.30,0,g);ball(b,'#8fcaa7',0,-.08,.65,.12,.06,.29,0,.25,0,g)}for(let j=0;j<3;j++)ball(b,'#bb8c6a',x+Math.sin(j*2.1)*.13,1.45,z+Math.cos(j*2.1)*.13,.10,.13,.10);colliders.push(circle(x,z,.26,1.7,'island palm'))}
 for(let i=0;i<7;i++){const x=-4+i*1.25,z=2.8+Math.sin(i)*.35;ball(b,colors[i%6],x,.13,z,.17,.10,.12)}
 // Tiny beach pavilion, tropical flowers, shells and a moored ferry.
 for(let side of [-1,1]){const x=side*3.65,z=1.30;cyl(b,'#d6b08a',x,.58,z,.035,.58);for(let i=0;i<10;i++){const a=i*TAU/10;ball(b,i%2?'#fff4d6':'#eab3d0',x+Math.cos(a)*.29,1.14,z+Math.sin(a)*.29,.30,.08,.20,a,.10)}ball(b,'#fff1db',x,1.20,z,.11,.14,.11);colliders.push(circle(x,z,.12,1.4,'beach parasol'))}
 for(let i=0;i<15;i++){const a=i*TAU/15,x=Math.cos(a)*2.9,z=-.75+Math.sin(a)*2.2;flower(b,null,x,.13,z,colors[i%6],.12);if(i%3===0)ball(b,'#f1d6b6',x+.19,.11,z+.09,.18,.09,.13)}
 for(let i=0;i<12;i++){const a=i*TAU/12,x=Math.cos(a)*4.64,z=Math.sin(a)*3.8;ball(b,i%2?'#f6e3cb':'#e8b5c6',x,.08,z,.13,.065,.10,a);if(i%2===0)ball(b,'#fff5e3',x,.105,z,.075,.045,.075,a)}
 ball(b,'#bf9570',.95,.15,5.2,.62,.23,1.05,0);ball(b,'#fff1d6',.95,.32,5.2,.59,.075,.99);box(b,'#c5a2db',.95,.41,5.1,.48,.07,.29);cyl(b,'#e1bd93',.95,.95,5.25,.035,.65);box(b,'#e6b1cd',1.28,1.16,5.25,.31,.46,.025);
 chest(b,0,-2.6);colliders.push(rect(0,-2.6,.46,.32,0,.66,'island chest'));acts.push({kind:'islandchest',x:0,z:-1.7,r:1.6,label:'Treasure',icon:'🎁'});
 for(let i=0;i<12;i++){const a=i*TAU/12,x=Math.cos(a)*6.6,z=Math.sin(a)*5.6;flower(b,null,x,.13,z,colors[i%6],.19);if(i%3===0){cyl(b,'#c6a17d',x,.72,z,.10,.72);for(let k=0;k<6;k++){const g=group(null,x,1.45,z,k*TAU/6);ball(b,k%2?'#84c7a4':'#a0d9b3',0,.0,.39,.17,.08,.52,0,-.30,0,g)}colliders.push(circle(x,z,.16,1.6,'island palm'))}}
 for(const [x,z] of [[-6,2],[6,1],[0,-6]]){disc(b,'#ead7af',x,z,1.4,1.1,.067);for(let j=0;j<5;j++)ball(b,j%2?'#f4b7c8':'#fef0d5',x+Math.sin(j*2.4)*.65,.12,z+Math.cos(j*2.4)*.55,.14,.08,.11)}
 for(let j=0;j<4;j++)box(b,'#d8b485',0,.08,3.6+j*.29,.64,.08,.15);acts.push({kind:'exit',x:0,z:4.05,r:1.1,label:'Ferry home',icon:'⛵'});
 return{b,colliders,acts,island:true};
}
export function drawIsland(b,t){for(let j=0;j<22;j++){const a=j*2.4+t*.04,r=11.3+(j%5)*2.1;ball(b,'#b7e5e7',Math.cos(a)*r,.018,Math.sin(a)*r,.23+.12*Math.sin(t+j),.012,.055,a)}for(let i=0;i<9;i++){const a=i*TAU/9+t*.06;ball(b,'#f4fbf5',Math.cos(a)*10.1,.075,Math.sin(a)*8.7,.36,.018,.12,a)}for(let i=0;i<4;i++){const a=i*1.57+t*.48;star(b,'#fff0b7',Math.cos(a)*.48,.86+Math.sin(t*2+i)*.12,-2.6+Math.sin(a)*.32,.085,t)}}

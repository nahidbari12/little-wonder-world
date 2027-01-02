import {RIDING_SCALE,HORSE_SPEED} from './valley-horse.js?v=96';
import {animalModel,bowModel} from './valley-animals.js?v=96';
import {BOW_HOUSE,FOREST_SHIFT,FOREST,BEACH,SCENIC,FARM_DZ,GARDEN_DX,PLAY_DX,TRACK_DX,TRACK_DZ,POND_DX,EXPLORATION_STOPS} from './valley-layout.js?v=96';
import {makeBarnRoom} from './valley-farm.js?v=96';
import {makeCloudGarden} from './wonder-story.js?v=96';
// Original Wonder Valley expansion: themed walkable rooms, editable home, quests and transport.
import {batch,part,group,clamp,shade} from './valley-engine.js?v=96';
import {rect,circle,makeCollision} from './valley-physics.js?v=96';
import {flower,petModel,avatar,butterflyModel,butterflyFlight} from './valley-art.js?v=96';
import {makeIsland,drawIsland} from './valley-life.js?v=96';
const PI=Math.PI,TAU=PI*2;
const box=(b,c,x,y,z,a,h,d,yaw=0)=>part(b,'box',c,x,y,z,a,h,d,yaw);
const ball=(b,c,x,y,z,a,h,d,yaw=0,pitch=0,roll=0)=>part(b,'silk',c,x,y,z,a,h,d,yaw,pitch,roll);
const cyl=(b,c,x,y,z,a,h,d=a)=>part(b,'cylinder',c,x,y,z,a,h,d);
const disc=(b,c,x,z,a,d=a,y=.025)=>part(b,'disc',c,x,y,z,a,.01,d);
const star=(b,c,x,y,z,a,yaw=0)=>part(b,'star',c,x,y,z,a,a,a,yaw);
const shadow=(b,x,z,a,d=a)=>part(b,'shadow',[.27,.23,.38,.17],x,.015,z,a,.01,d);
export const ROOMS={
 barn:{name:'Sunnybrook Red Barn',icon:'🏠',color:'#c95852',floor:'#e1b889',activity:'Feed hay',prop:'barn'},
 sweet:{name:'Sugarbell Candy Shop',icon:'🍬',color:'#f0a7c9',floor:'#f9e2d9',activity:'Mix a candy jar',prop:'candy'},
 art:{name:'Storybook Library',icon:'📚',color:'#b6addf',floor:'#f4e5d8',activity:'Paint a rainbow',prop:'art'},
 dragon:{name:'Dragon Nursery',icon:'🐉',color:'#a2d4b7',floor:'#e5eacb',activity:'Hatch a surprise',prop:'dragon'},
 race:{name:'Rainbow Garage',icon:'🏎️',color:'#9acde4',floor:'#dfe9ed',activity:'Clean a race car',prop:'race'},
 pet:{name:'Paw & Pet Café',icon:'🐾',color:'#ebbc9f',floor:'#f7e7d9',activity:'Give a pet a treat',prop:'pet'},
 dress:{name:'Starlight Boutique',icon:'👗',color:'#c3a9e2',floor:'#f5e2ec',activity:'Style a mannequin',prop:'dress'},
 bakery:{name:'Buttercup Bakery & Pet Café',icon:'🧁',color:'#f1c58c',floor:'#f6e5d1',activity:'Decorate a cupcake',prop:'bakery'},
 ocean:{name:'Seashell Aquarium',icon:'🐠',color:'#9cd6d4',floor:'#dceee6',activity:'Feed the little fish',prop:'ocean'},
 treehouse:{name:'Whisperwood Treehouse',icon:'🌳',color:'#bbd7bc',floor:'#ecd6b9',activity:'Enjoy the treehouse',prop:'treehouse',home:true},
 cloud:{name:'Cloud Garden',icon:'☁️',color:'#c9d9f0',floor:'#f4e5d4',activity:'Find the cloud treasure',prop:'cloud'},
 living:{name:'My cozy living room',icon:'🛋️',color:'#d9bbe6',floor:'#f5e4ce',activity:'Relax on the sofa',prop:'living',home:true},
 bedroom:{name:'My dream bedroom',icon:'🛏️',color:'#e8b4d6',floor:'#f5e1e2',activity:'Tuck in your pet',prop:'bedroom',home:true},
 kitchen:{name:'My sunny kitchen',icon:'🍳',color:'#a8d8c8',floor:'#f1e7d8',activity:'Make a snack',prop:'kitchen',home:true},
 island:{name:'Whisper Shell Island',icon:'🏝️',color:'#a2d9dd',floor:'#f8dfab',activity:'Find island treasure',prop:'island'},
 secret:{name:'Secret crystal grotto',icon:'💎',color:'#afd4db',floor:'#e2d6ec',activity:'Open the secret treasure',prop:'secret'},
 cave:{name:'Crystal Cloud Cave',icon:'💎',color:'#a9a6e1',floor:'#d8d6eb',activity:'Discover a crystal',prop:'cave'}
};
export const COLORS=['#e9a8c8','#b6a3df','#9dd6c3','#f3cd88','#95c9e5','#f6e6d2'];
export const VEHICLES=[{id:'walk',name:'Walk',icon:'👟',speed:4.35},{id:'scooter',name:'Scooter',icon:'🛴',speed:6.1},{id:'bike',name:'Bicycle',icon:'🚲',speed:6.6},{id:'pony',name:'Pony',icon:'🐴',speed:HORSE_SPEED},{id:'cart',name:'Golf cart',icon:'🚙',speed:8.2},{id:'train',name:'Steam train',icon:'🚂',speed:7.0},{id:'boat',name:'Little boat',icon:'⛵',speed:3.8},{id:'swim',name:'Swim',icon:'🌊',speed:2.6}];
export const FINDS=[
 {id:'butterfly',icon:'🦋',name:'Rainbow butterfly',x:-6,z:-35+FOREST_SHIFT,col:'#eaa8d6'},
 {id:'shell',icon:'🐚',name:'Pearl shell',x:28+POND_DX,z:-5,col:'#f5dbc9'},
 {id:'chest',icon:'🎁',name:'Golden treasure',x:-10,z:26,col:'#f4cd77'},
 {id:'crystal',icon:'💎',name:'Moon crystal',x:0,z:-40+FOREST_SHIFT,col:'#bbacee'},
 ...EXPLORATION_STOPS.map(q=>({id:q.id,icon:q.icon,name:q.name+' treasure',x:q.x,z:q.z,col:q.col}))
];
export const QUESTS=[
 {id:'shop',icon:'🏪',name:'Visit a shop',target:1,key:'rooms',hint:'Let’s visit a village shop!'},
 {id:'home',icon:'🏡',name:'Decorate your home',target:1,key:'decorated',hint:'Choose a color for your cozy home.'},
 {id:'pet',icon:'🐾',name:'Care for your pet',target:3,key:'care',hint:'Feed, play or wash your pet.'},
 {id:'ride',icon:'🚲',name:'Take a little ride',target:1,key:'rides',hint:'Choose a ride and explore the village.'},
 {id:'find',icon:'🦋',name:'Find magic treasures',target:4,key:'finds',hint:'Look for the magical treasures on your map.'},
 {id:'activities',icon:'✨',name:'Try village activities',target:3,key:'activities',hint:'Visit shops and try their special activities.'}
];
export function normalizeExpansion(raw={}){
 const obj=raw&&typeof raw==='object'?raw:{},n=(v,max=9999)=>Math.floor(clamp(Number.isFinite(+v)?+v:0,0,max)),ids=(v,options)=>Array.isArray(v)?[...new Set(v.filter(x=>options.includes(x)))]:[];
 const decor={};for(const [id,q] of Object.entries(ROOMS))if(q.home){const d=obj.decor?.[id]||{};decor[id]={color:n(d.color,5),layout:n(d.layout,2),art:n(d.art,11),style:n(d.style,2),wallpaper:n(d.wallpaper,2),floor:n(d.floor,3),furniture:n(d.furniture,2)}}
 return {rooms:ids(obj.rooms,Object.keys(ROOMS)),finds:ids(obj.finds,FINDS.map(q=>q.id)),claimed:ids(obj.claimed,QUESTS.map(q=>q.id)),decor,decorated:n(obj.decorated),care:n(obj.care),rides:n(obj.rides),activities:n(obj.activities),tricks:n(obj.tricks,5),weather:n(obj.weather,2),season:n(obj.season,3),slot:n(obj.slot,2),plots:Array.from({length:3},(_,i)=>Array.isArray(obj.plots?.[i])?obj.plots[i].slice(0,140):null)};
}
export function questProgress(state,q){const v=q.id==='shop'?state.rooms.filter(id=>!ROOMS[id]?.home&&id!=='cave'&&id!=='island'&&id!=='cloud'&&id!=='barn'):state[q.key];return Math.min(q.target,Array.isArray(v)?v.length:Number(v)||0)}
export function roomCollision(scene){const c=makeCollision(scene.colliders,null);return {...c,blocked:(x,z,r=.36)=>(scene.island?((x/(9.15-r))**2+(z/(7.9-r))**2>1):Math.abs(x)>5.65-r||z<-4.45+r||z>4.8-r)||c.blocked(x,z,r),cameraBlocked:()=>false}}
function table(b,x,z,c,rx=1.1,rz=.66){shadow(b,x,z,rx+.1,rz+.1);box(b,'#e7c4a0',x,.67,z,rx,.075,rz);box(b,c,x,.77,z,rx+.06,.055,rz+.04);for(const dx of [-rx+.16,rx-.16])for(const dz of [-rz+.14,rz-.14])cyl(b,'#e4bd8f',x+dx,.32,z+dz,.07,.32)}
function shelf(b,x,z,c){shadow(b,x,z,1.2,.40);box(b,'#fff1df',x,1.13,z,1.15,1.12,.28);box(b,c,x,1.13,z+.29,1.06,1.02,.04);for(let h of [.2,.72,1.25,1.79,2.25])box(b,'#e4c69e',x,h,z+.27,1.16,.045,.39);for(let dx of [-1.12,1.12])box(b,'#f8e8d1',x+dx,1.23,z+.26,.055,1.17,.39)}
function cushion(b,x,y,z,c){ball(b,c,x,y,z,.32,.13,.27)}
function sofa(b,x,z,c){shadow(b,x,z,1.35,.69);box(b,'#d3b395',x,.17,z,1.16,.13,.5);ball(b,c,x,.42,z,1.30,.28,.57);ball(b,c,x,.79,z-.40,1.28,.55,.22);for(const dx of [-1.24,1.24])ball(b,c,x+dx,.65,z,.18,.33,.61);for(let i=-1;i<=1;i++)cushion(b,x+i*.68,.72,z-.30,i===0?'#fff0cb':'#f7e0ef')}
function bed(b,x,z,c){shadow(b,x,z,1.0,1.55);box(b,'#e5c39b',x,.25,z,.97,.19,1.48);ball(b,'#fff7ec',x,.52,z,.98,.21,1.47);box(b,c,x,.64,z+.35,.96,.13,1.03);ball(b,c,x,.83,z-1.32,1,.54,.12);for(const dx of [-.45,.45])ball(b,'#fff8ee',x+dx,.78,z-.93,.40,.13,.36);for(let i=0;i<3;i++)star(b,'#fff2bc',x-.60+i*.60,.81,z+.35,.14)}
function cupcake(b,x,y,z,col){cyl(b,'#d9a577',x,y+.13,z,.20,.13);for(let j=0;j<3;j++)ball(b,col,x,y+.30+j*.11,z,.26-j*.05,.13,.26-j*.05);ball(b,'#f0a0ae',x,y+.59,z,.07,.07,.07)}
function plant(b,x,z){cyl(b,'#e8bca5',x,.21,z,.28,.21);for(let i=0;i<5;i++)ball(b,i%2?'#80bd92':'#a6d9a8',x+Math.sin(i*2.4)*.24,.57+i*.04,z+Math.cos(i*2.4)*.24,.23,.37,.13,i,0,i%2?.55:-.4)}
function shopObject(b,prop,x,y,z,i=0,col='#e8aed0'){
 const c=COLORS[i%6];
 if(prop==='bakery'||prop==='kitchen')cupcake(b,x,y,z,c);
 else if(prop==='sweet'){cyl(b,'#fdf3e4',x,y+.16,z,.19,.16);for(let j=0;j<5;j++)ball(b,COLORS[(i+j)%6],x+Math.sin(j*2.3)*.10,y+.35+(j%2)*.09,z+Math.cos(j*2.3)*.1,.095,.09,.095);cyl(b,c,x,y+.53,z,.22,.045)}
 else if(prop==='art'){box(b,'#e5bc91',x,y+.28,z,.28,.29,.04);box(b,'#fff8ea',x,y+.31,z+.05,.25,.25,.025);for(let j=0;j<3;j++)ball(b,COLORS[(i+j)%6],x+(j-1)*.12,y+.29+(j%2)*.10,z+.09,.07,.08,.02)}
 else if(prop==='dress'){ball(b,c,x,y+.36,z,.22,.32,.14);part(b,'dress',c,x,y+.14,z,.34,.20,.23,0);ball(b,'#f7ddbd',x,y+.68,z,.10,.10,.10)}
 else if(prop==='dragon'){ball(b,c,x,y+.25,z,.23,.29,.23);for(let j=0;j<3;j++)ball(b,'#f8e8b7',x+(j-1)*.12,y+.25+j*.08,z+.19,.045,.045,.025)}
 else if(prop==='race'){ball(b,c,x,y+.14,z,.31,.13,.19);ball(b,'#a5d7e9',x,y+.28,z,.17,.09,.14);for(let dx of [-.18,.18])for(let dz of [-.16,.16])ball(b,'#6c6482',x+dx,y+.10,z+dz,.10,.10,.055)}
 else if(prop==='pet'){ball(b,c,x,y+.15,z,.28,.11,.20);ball(b,'#fff1d4',x,y+.21,z,.19,.055,.14)}
 else if(prop==='ocean'){ball(b,c,x,y+.21,z,.23,.13,.10);ball(b,c,x-.24,y+.20,z,.12,.16,.075);ball(b,'#715c83',x+.125,y+.24,z+.08,.025,.025,.02)}
 else star(b,c,x,y+.28,z,.23);
}
export function makeRoom(id,decor={}){
 if(id==='barn')return makeBarnRoom();if(id==='island')return makeIsland(decor);if(id==='cloud')return makeCloudGarden(decor);
 const q=ROOMS[id];if(!q)throw Error('Unknown room');const b=batch(),colliders=[],acts=[];
 const col=q.home?COLORS[decor.color||0]:q.color,layout=decor.layout||0,style=decor.style||0;
 const floor=q.home?([q.floor,'#c5dfe4','#e0c9df','#f2dfba'][decor.floor||0]):q.floor;
 const solid=(x,z,rx,rz,h=1)=>colliders.push(rect(x,z,rx,rz,0,h,'furniture'));
 const action=(x,z,label,icon,kind='activity')=>acts.push({kind,x,z,label,icon,r:1.65});
 // Open-front dollhouse with beveled trims, parquet and patterned wainscoting.
 box(b,'#e9d5bc',0,-.20,0,6,.17,5.0);
 for(let x=-5.5;x<6;x+=1)for(let z=-4.5;z<5;z+=1)box(b,((Math.floor(x+.5)+Math.floor(z+.5))%2===0)?floor:shade(floor,.96),x,-.02,z,.499,.021,.499);
 box(b,col,0,1.63,-4.75,6,1.62,.15);
 box(b,shade(col,.95),-5.85,1.63,-.25,.15,1.62,4.5);
 box(b,'#fff1df',0,.12,-4.57,5.7,.11,.06);box(b,'#fff1df',-5.68,.12,-.25,.07,.11,4.3);
 for(let i=-5;i<=5;i++){box(b,shade(col,1.08),i,.81,-4.56,.43,.52,.04);box(b,'#fdf0dc',i,.27,-4.50,.43,.035,.04)}
 if(q.home&&decor.wallpaper)for(let i=-5;i<=5;i++)for(let j=0;j<2;j++){if(decor.wallpaper===1)ball(b,shade(col,1.15),i+.2*j,1.35+j*.76,-4.40,.06,.06,.02);else star(b,shade(col,1.2),i+.2*j,1.35+j*.76,-4.40,.105)}
 for(let x of [-3.6,3.6]){box(b,'#e2c39c',x,2.08,-4.52,1.02,.84,.05);box(b,'#b5ddeb',x,2.08,-4.45,.92,.74,.04);box(b,'#fff5e4',x,2.08,-4.37,.04,.74,.04);box(b,'#fff5e4',x,2.08,-4.37,.92,.04,.04);for(let s of [-1,1])ball(b,shade(col,1.12),x+s*.96,2.03,-4.28,.24,.81,.11,0,0,s*.08)}
 box(b,'#fff0d6',0,3.22,-4.54,5.92,.055,.09);box(b,'#fff0d6',-5.70,3.22,-.25,.09,.055,4.45);for(let x of [-2.35,0,2.35])star(b,'#f9dc95',x,2.89,-4.53,.17);
 disc(b,shade(col,.93),0,.25,2.65,2.05);disc(b,shade(col,1.14),0,.25,2.46,1.87,.031);for(let i=0;i<18;i++){const a=i*TAU/18;disc(b,'#fff2d7',Math.cos(a)*2.23,.25+Math.sin(a)*1.67,.063,.063,.039)}
 for(const x of [-5,5])plant(b,x,-3.95);
 // Front threshold is always accessible.
 box(b,'#d9bf99',0,.055,4.55,.88,.055,.22);action(0,4.03,'Exit','🚪','exit');
 if(q.home){
   const side=layout===1?1:-1,fx=side*(layout===2?2.25:3.45),fz=[0,.65,-.55][decor.furniture||0];
   if(id==='bedroom'){box(b,'#e8d5c3',0,.76,-4.05,1.02,.75,.43);box(b,'#bda3d7',-.50,.78,-3.59,.46,.66,.035);box(b,'#e8b8cf',.50,.78,-3.59,.46,.66,.035);for(const x of [-.11,.11])ball(b,'#e3c17d',x,.76,-3.52,.05,.05,.05);solid(0,-4.05,1.05,.43,1.52);acts.push({kind:'game',game:'dress',x:0,z:-2.99,label:'Change outfits',icon:'👗',r:1.45});bed(b,fx,-2.2+fz,decor.upgrade==='garden'?'#a0cab1':decor.upgrade==='explorer'?'#a9a1d8':col);solid(fx,-2.2+fz,1,1.5);action(fx+side*-1.45,-2+fz,'Bed','🛏️','rest')}
   else if(id==='living'||id==='treehouse'){sofa(b,fx,-2.7+fz,decor.upgrade==='garden'?'#a0cab1':decor.upgrade==='explorer'?'#a9a1d8':col);solid(fx,-2.7+fz,1.35,.66);action(fx,-1.6+fz,'Sit','🛋️','sit')}
   else{table(b,fx,-2.5+fz,decor.upgrade==='garden'?'#a0cab1':decor.upgrade==='explorer'?'#a9a1d8':col,1.35,.75);solid(fx,-2.5+fz,1.4,.8);action(fx,-1.35+fz,'Cook','🍳');for(let i=0;i<4;i++)cupcake(b,fx+(i-1.5)*.6,.82,-2.5+fz,COLORS[i])}
   if(id==='kitchen'){box(b,'#f7f0e1',4.83,1.03,1.6,.53,1.03,.54);box(b,'#a4d6c9',4.83,1.03,2.17,.49,.99,.035);box(b,'#f4cf90',4.52,1.15,2.23,.048,.24,.035);solid(4.83,1.6,.60,.58,2.1);action(4.0,2.15,'Fridge','🍓','fridge')}
   cyl(b,'#d8b38f',-4.65,.61,1.3,.075,.61);ball(b,'#f9d9ac',-4.65,1.28,1.3,.33,.20,.33);solid(-4.65,1.3,.27,.27,1.5);action(-3.9,1.3,'Light','💡','light');
   shelf(b,-fx,-3.72,col);solid(-fx,-3.72,1.17,.64);for(let i=0;i<6;i++)shopObject(b,style===1?'art':'pet',-fx+((i%3)-1)*.66,.77+Math.floor(i/3)*.54,-3.38,i);
   disc(b,'#e4b7c7',side*3.8,2.25,.71,.55);ball(b,'#fff4e4',side*3.8,.15,2.25,.62,.16,.48);action(side*3.8,1.35,'Pet bed','🐾','petbed');
   if(decor.upgrade==='pet'){for(let j=0;j<7;j++)ball(b,'#e1d4f5',side*3.8+Math.cos(j*2*Math.PI/7)*.44,.23,2.25+Math.sin(j*2*Math.PI/7)*.30,.26,.15,.24);ball(b,'#fff5df',side*3.8,.22,2.25,.40,.13,.35);star(b,'#f5d68e',side*3.8,.35,2.52,.12)}
   if(decor.upgrade==='garden'){for(let i=0;i<5;i++){let xx=(i-2)*.21;flower(b,null,fx+xx,1.1,-2.2,'#eca5c7',.17);flower(b,null,-fx+xx,1.45,-3.35,COLORS[i],.16)}disc(b,'#d5e9b8',0,.25,1.8,1.35,.06)}
   if(decor.upgrade==='explorer'){for(let i=0;i<5;i++)star(b,'#f4d57f',fx+(i-2)*.29,1.12,-2.3,.13);for(let i=0;i<3;i++)star(b,'#f5df9f',-fx+(i-1)*.62,1.4,-3.35,.20);disc(b,'#d6c9ed',0,.25,1.65,1.27,.065);for(let i=0;i<8;i++)star(b,'#f5deb3',Math.sin(i*Math.PI/4)*1.25,.09,.25+Math.cos(i*Math.PI/4)*.93,.12)}
   if(id==='treehouse'){for(let i=0;i<7;i++)box(b,'#b58f68',-5.52,.15+i*.45,-.25,.06,.022,4.1);for(let s of [-1,1]){ball(b,'#9bcda3',s*4.9,2.75,-4.25,.53,.35,.14);star(b,'#f8d892',s*4.2,2.66,-4.24,.17)}action(0,-2.4,'Cloud lift','☁️','cloudlift')}
   box(b,'#d9b68a',0,1.92,-4.40,1.0,.76,.06);box(b,'#fff9ea',0,1.92,-4.32,.90,.66,.035);
   if(style===2){for(let i=0;i<3;i++)star(b,COLORS[i],(i-1)*.46,1.85,-4.24,.18)}
 }else if(id==='cave'||id==='secret'){
   for(let i=0;i<13;i++){const x=(i%2?1:-1)*(3.4+Math.sin(i)*.6),z=-3.5+(i%6)*1.1;part(b,'cone',COLORS[i%6],x,.80,z,.20+.08*(i%3),.8,.23,i,0,.15);solid(x,z,.23,.23,1.6)}
   star(b,'#e9d4ff',0,1.25,-2.7,.72);cyl(b,col,0,.32,-2.7,.64,.32);solid(0,-2.7,.65,.65);action(0,-1.7,q.activity,'💎',id==='secret'?'secretChest':'activity');
 }else{
   for(let side of [-1,1]){shelf(b,side*3.35,-3.83,col);solid(side*3.35,-3.83,1.18,.60);if(id==='art'){for(let r=0;r<4;r++)for(let j=0;j<10;j++){let x=side*3.35+(j-4.5)*.197,y=.34+r*.53;box(b,COLORS[(r+j)%6],x,y,-3.49,.085,.16+(j%3)*.022,.15);box(b,'#fff0d7',x,y+.08,-3.325,.075,.018,.014)}}else for(let i=0;i<12;i++)shopObject(b,q.prop,side*3.35+((i%3)-1)*.68,.26+Math.floor(i/3)*.53,-3.51,i,col)}
   // Each shop has its own signature display, set into the wall behind the counter.
   const wallZ=-4.28;
   if(id==='bakery'){
     box(b,'#f7e6cf',0,1.16,wallZ,1.07,1.10,.12);box(b,'#e8c49a',0,1.35,wallZ+.16,.86,.69,.06);
     ball(b,'#ab8977',0,1.40,wallZ+.23,.73,.73,.06);box(b,'#806b75',0,1.22,wallZ+.27,.60,.43,.035);
     box(b,'#eac68d',0,1.0,wallZ+.32,.72,.055,.045);for(let i=0;i<3;i++)cupcake(b,(i-1)*.38,1.03,wallZ+.36,COLORS[i]);
     for(let i=-3;i<=3;i++)box(b,i%2?'#f6c3bd':'#fff1d8',i*.32,2.68,wallZ+.18,.161,.13,.47);
   }else if(id==='sweet'){
     for(let i=-3;i<=3;i++){const x=i*.31;box(b,i%2?'#f5a9c6':'#fff1dc',x,2.69,wallZ+.20,.156,.22,.43);ball(b,'#fff2db',x,2.45,wallZ+.60,.16,.12,.07)}
     for(let i=-1;i<=1;i++){cyl(b,'#f8e8d2',i*.70,1.37,wallZ+.14,.22,.43);for(let j=0;j<6;j++)ball(b,COLORS[(j+i+6)%6],i*.70+Math.sin(j)*.11,1.1+j*.10,wallZ+.35,.105,.08,.07);cyl(b,'#e6b8d6',i*.70,1.83,wallZ+.14,.26,.055)}
   }else if(id==='art'){
     box(b,'#e0ba87',0,1.71,wallZ,.96,.79,.07);box(b,'#fff9e9',0,1.71,wallZ+.08,.88,.71,.04);
     for(let j=0;j<5;j++){const r=.58-j*.095;for(let i=0;i<=14;i++){const a=i*PI/14;ball(b,COLORS[j],Math.cos(a)*r,1.50+Math.sin(a)*r,wallZ+.15,.064,.064,.026)}}
     for(let x of [-.62,.62])ball(b,'#fff0de',x,1.49,wallZ+.19,.22,.12,.06);
   }else if(id==='dragon'){
     ball(b,'#d7b48d',0,.87,wallZ+.43,.88,.19,.43);for(let i=0;i<3;i++){ball(b,COLORS[i+2],(i-1)*.48,1.16,wallZ+.36,.25,.35,.22);for(let j=0;j<3;j++)ball(b,'#fff5c9',(i-1)*.48+(j-1)*.09,1.1+j*.09,wallZ+.57,.045,.045,.03)}
     for(let i=0;i<7;i++)ball(b,'#b2d8b6',Math.sin(i*2.4)*.91,2.0+Math.cos(i*2.4)*.42,wallZ+.16,.24,.13,.06,0,0,i*.3)
   }else if(id==='race'){
     box(b,'#c0d6df',0,1.70,wallZ,1.03,.77,.10);for(let i=0;i<5;i++)for(let j=0;j<3;j++)box(b,(i+j)%2?'#f7f3e6':'#89b7c9',(i-2)*.38,1.32+j*.28,wallZ+.12,.19,.14,.035);
     for(let i=-1;i<=1;i++){ball(b,COLORS[i+2],i*.65,2.18,wallZ+.19,.25,.24,.11);star(b,'#fff7de',i*.65,2.18,wallZ+.31,.11)}
   }else if(id==='pet'){
     ball(b,'#f7e5cc',0,1.56,wallZ,.87,.73,.14);for(let i=0;i<4;i++)ball(b,'#d29eb2',(i-1.5)*.26,1.83+(i===1||i===2?.09:0),wallZ+.18,.125,.15,.06);ball(b,'#d29eb2',0,1.36,wallZ+.18,.30,.23,.055);
     for(let i=0;i<3;i++)shopObject(b,'pet',(i-1)*.56,.54,wallZ+.30,i)
   }else if(id==='dress'){
     box(b,'#e5c38f',0,2.36,wallZ,.99,.055,.10);for(let i=0;i<3;i++){const x=(i-1)*.61;part(b,'dress',COLORS[i],x,1.56,wallZ+.19,.32,.37,.21);ball(b,COLORS[i],x,1.94,wallZ+.20,.21,.26,.10);ball(b,'#f8e8ce',x,1.63,wallZ+.37,.15,.055,.04)}
   }else if(id==='ocean'){
     box(b,'#e1c9a6',0,1.62,wallZ,1.1,.85,.13);box(b,'#80c9d9',0,1.62,wallZ+.15,.98,.73,.08);box(b,'#e3dcb7',0,.99,wallZ+.22,.94,.10,.04);
     for(let i=0;i<6;i++){ball(b,i%2?'#9fd8b7':'#f1bad5',Math.sin(i*2)*.78,1.13+Math.cos(i)*.08,wallZ+.25,.10,.21,.045,0,0,i*.2)}
   }
   table(b,0,-2.15,col,1.45,.62);solid(0,-2.15,1.52,.67);for(let i=0;i<5;i++)shopObject(b,q.prop,(i-2)*.54,.82,-2.13,i,col);action(0,-1.10,q.activity,q.icon);
   table(b,3.5,1.5,col,.75,.60);solid(3.5,1.5,.83,.66);shopObject(b,q.prop,3.5,.82,1.5,2,col);
   const gameLabels={sweet:'Sweetie Splash',art:'Magic Art Studio',dragon:'Feed the Dragon',race:'Rainbow Racers',pet:'Pet Paradise',dress:'Rainbow Dress-Up',bakery:'Bake & decorate',ocean:'Ocean Adventure'};
   acts.push({kind:'game',game:id,x:3.5,z:.40,label:gameLabels[id]||'Play',icon:q.icon,r:1.65});
   if(id==='bakery'){table(b,0,1.8,'#e1b5ce',1.10,.48);solid(0,1.8,1.14,.52);for(let i=0;i<3;i++){const x=(i-1)*.56;ball(b,'#f5d4a7',x,.84,1.8,.24,.085,.18);for(let j=0;j<4;j++)ball(b,'#d5a66a',x+(j-1.5)*.09,.91,1.83,.035,.04,.04)}acts.push({kind:'game',game:'pet',x:0,z:.83,label:'Pet Paradise',icon:'🐾',r:1.55})}
   sofa(b,-3.6,1.65,shade(col,1.06));solid(-3.6,1.65,1.34,.66);action(-3.6,.56,'Sit','🛋️','sit');
 }
 return {b,colliders,acts};
}
export function vehicleMesh(b,id,x,y,z,angle,t,walk,gaitPhase=(t*2)%1){
 if(id==='walk'||id==='swim')return;
 const p=group(null,x,y,z,angle),P=(m,c,X,Y,Z,a,h,d,r=0,pitch=0,roll=0)=>part(b,m,c,X,Y,Z,a,h,d,r,pitch,roll,p);
 if(id==='pony'){animalModel(b,{kind:'pony',x,y,z,face:angle,walk,gaitPhase,saddle:true,scale:RIDING_SCALE,r:.85},t);return}
 if(id==='boat'){P('silk','#d4a87b',0,.10,0,.65,.23,1.13);P('silk','#fff0d8',0,.29,0,.62,.08,1.03);P('box','#e5c09a',0,.37,.1,.51,.06,.25);P('cylinder','#e0bf91',.50,.59,.05,.035,.35,.035,0,0,.25);P('silk','#c2a2e6',.66,.88,.05,.07,.27,.23,0,0,.25);return}
 if(id==='cart'){P('box','#b5d9d1',0,.28,0,.57,.20,.78);P('silk','#f3d9be',0,.58,-.22,.52,.19,.35);P('box','#8dbab9',0,.61,.50,.51,.29,.15);for(let side of [-1,1]){for(let z of [-.58,.58])P('silk','#65596b',side*.58,.23,z,.13,.24,.24);P('box','#eadbc4',side*.52,.89,-.53,.04,.55,.045)}P('box','#e5b8db',0,1.45,0,.67,.06,.85);P('silk','#efcf9a',0,.9,.44,.22,.06,.20);return}
 if(id==='train')return;
 const c=id==='scooter'?'#b8a0e4':'#8dcfbe';for(let Z of [-.52,.58]){P('silk','#60566e',0,.24,Z,.08,.24,.24);P('silk','#f4dca4',0,.24,Z,.092,.15,.15)}
 P('box',c,0,.37,0,.13,.065,.47);P('cylinder',c,0,.68,.51,.035,.40,.035,0,-.12);P('cylinder','#f7d9bc',0,1.08,.48,.045,.33,.045,0,0,PI/2);if(id==='bike'){P('cylinder',c,0,.52,-.26,.045,.27,.045);P('silk','#edd3bf',0,.79,-.27,.18,.06,.19);P('cylinder',c,0,.49,.12,.05,.40,.05,0,1.05)}
}
export function atmosphere(b,t,state,player,indoor=false){
 if(indoor)return;
 const colors=[['#e8b0cf','#f7d991'],['#f5df8c','#e9afc4'],['#e8ae79','#f2cc91'],['#f7f4ff','#d3e5f8']][state.season];
 // Near-field fluttering wildlife and seasonal petals/rain; cap instances for iPads.
 // Sparse, world-anchored butterflies: they fly on their own instead of
 // moving along with the player's camera. Nearby cells stream in/out.
 const gx=Math.floor(player.x/7),gz=Math.floor(player.z/7);
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const ix=gx+i,iz=gz+j,seed=((ix*73+iz*131)%997+997)%997;
  const pos=butterflyFlight(ix*7+3.5+Math.sin(seed*1.7)*1.4,iz*7+3.5+Math.cos(seed*2.1)*1.4,t,seed,1.35);
  if(Math.hypot(pos.x-player.x,pos.z-player.z)>10)continue;
  butterflyModel(b,pos.x,pos.y,pos.z,pos.yaw,colors[seed%2],t,.34+(seed%3)*.035,seed);
 }
 if(state.weather)for(let i=0;i<30;i++){let x=player.x+Math.sin(i*139.1)*7,z=player.z+Math.cos(i*73.2)*7,y=(((i*.71-t*(state.weather===1?2.6:.6))%5)+5)%5;ball(b,state.weather===1?'#b4d9eb':'#fff8f2',x,y,z,state.weather===1?.014:.035,state.weather===1?.10:.035,.025)}
 for(const q of FINDS)if(!state.finds.includes(q.id)&&Math.hypot(player.x-q.x,player.z-q.z)<32){shadow(b,q.x,q.z,.33,.26);star(b,q.col,q.x,.7+.13*Math.sin(t*2),q.z,.26,t*.9);ball(b,'#fff9df',q.x,.98,q.z,.06,.06,.06)}

}
// Free-flying Bow birds use continuous, varied paths over the landscape.
const BOW_PATHS=[[BOW_HOUSE.flightX,BOW_HOUSE.flightZ,6,4.4]];
export function bowFlightPose(t,path,index=0){
 const [cx,cz,r,h]=path,speed=.19+index%4*.025,a=t*speed+index*2.13,k=index*.7;
 const vx=r*speed*(Math.cos(a)+.24*Math.cos(2*a+k)),vz=r*speed*(-.82*Math.sin(a)-.24*Math.sin(3*a+k));
 const ax=r*speed*speed*(-Math.sin(a)-.48*Math.sin(2*a+k)),az=r*speed*speed*(-.82*Math.cos(a)-.72*Math.cos(3*a+k));
 const vy=.43*.75*speed*Math.cos(.75*a+k)+.22*1.8*speed*Math.cos(1.8*a+k);
 const horizontal=Math.max(.25,Math.hypot(vx,vz)),turn=(vz*ax-vx*az)/(horizontal*horizontal);
 return {x:cx+r*(Math.sin(a)+.12*Math.sin(2*a+k)),z:cz+r*(.82*Math.cos(a)+.08*Math.cos(3*a+k)),y:h+.43*Math.sin(.75*a+k)+.22*Math.sin(1.8*a+k),vx,vz,vy,
  yaw:Math.atan2(vx,vz),pitch:clamp(-Math.atan2(vy,horizontal),-.25,.25),bank:clamp(-turn*.95,-.49,.49),seed:index,scale:.83+(index%3)*.055};
}
export function bowFlights(t){return BOW_PATHS.map((path,i)=>bowFlightPose(t,path,i))}
export function bowHouseFlight(t,feeding=false){
 const a=t*.62,r=1.32,rx=r,rz=.96,vy=-.24*.62*Math.sin(a),vx=rx*.62*Math.cos(a),vz=-rz*.62*Math.sin(a);
 return {x:BOW_HOUSE.flightX+rx*Math.sin(a),z:BOW_HOUSE.flightZ+rz*Math.cos(a),y:2.26+.24*Math.cos(a),vx,vz,vy,yaw:Math.atan2(vx,vz),pitch:clamp(-Math.atan2(vy,Math.hypot(vx,vz)),-.28,.28),bank:.26,seed:19,scale:.83,feeding};
}
export function drawBow(b,t,eye,target,birdhouse=false,feeding=false){
 const length=Math.hypot(...target.map((v,i)=>v-eye[i]))||1,forward=target.map((v,i)=>(v-eye[i])/length);
 const flights=bowFlights(t);if(birdhouse&&feeding)flights[0].feeding=true;
 // Only birds in the nearby camera volume are animated and submitted to the
 // GPU. They keep their real world size instead of resizing with the camera.
 const visible=flights.filter(q=>{const v=[q.x-eye[0],q.y-eye[1],q.z-eye[2]],depth=v[0]*forward[0]+v[1]*forward[1]+v[2]*forward[2];return depth>1.15&&depth<47&&Math.hypot(...v)<49}).sort((a,b)=>Math.hypot(a.x-eye[0],a.z-eye[2])-Math.hypot(b.x-eye[0],b.z-eye[2])).slice(0,7);
 for(const q of visible)bowModel(b,q,t);
}
export function roomAnimation(b,id,t,completed=0,life={}){if(!ROOMS[id])return;if(id==='island'){drawIsland(b,t);return}if(id==='kitchen'&&life.fridge){box(b,'#fff7e8',4.83,1.03,2.22,.48,.96,.035);for(let i=0;i<3;i++){box(b,'#abd4ca',4.83,.37+i*.56,2.27,.46,.035,.08);ball(b,COLORS[i],4.83,.52+i*.56,2.31,.14,.14,.06)}box(b,'#a4d6c9',5.22,1.03,2.65,.035,.99,.49)}const c=ROOMS[id].color;
 if(id==='ocean')for(let i=0;i<4;i++){const x=Math.sin(t*.6+i*1.6)*.73,y=1.39+i*.15+.09*Math.cos(t+i);shopObject(b,'ocean',x,y-.21,-4.00,i)}
 if(id==='dragon')for(let i=0;i<3;i++){star(b,'#fff2b4',(i-1)*.48,1.56+.1*Math.sin(t*2+i),-3.7,.055,t)}
 if(id==='bakery')for(let i=0;i<3;i++)ball(b,'#fff4de',.15*Math.sin(t*2+i),2.05+((t*.35+i*.24)%0.50),-3.92,.055,.055,.03);
for(let i=0;i<5;i++){const a=t*.5+i*TAU/5;star(b,shade(c,1.13),Math.cos(a)*.64,1.33+Math.sin(t*1.5+i)*.13,-2.15+Math.sin(a)*.32,.045+i*.004,a)}if(completed>0){for(let i=0;i<6;i++)star(b,'#fbe2a0',Math.cos(t*2+i)*.7,1.3+i*.13,-2.1+Math.sin(t*2+i)*.7,.065,t)}}

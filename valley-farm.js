import {animalModel,advanceAnimalGait} from './valley-animals.js?v=89';
import {FARM_DZ,layoutMark,shiftLayout,DUCK_POND} from './valley-layout.js?v=89';
import {batch,part,group,angleLerp} from './valley-engine.js?v=89';
import {scenerySnapshot,markScenery} from './valley-engine.js?v=89';
import {circle,rect,overlaps,moveBody,clearLine} from './valley-physics.js?v=89';
export const FARM_KEY='wonder-valley-farm-v1';
export const FARM={id:'farm',name:'Sunnybrook Farm',icon:'🌾',x:5,z:27.5+FARM_DZ,color:'#f5dfad'};
export const FARM_BOUNDS={minX:-17,maxX:24,minZ:18+FARM_DZ,maxZ:42+FARM_DZ};
export const RIDING={x:-22.0,z:27.5+FARM_DZ,tx:-19.0,tz:27.5+FARM_DZ};
export const BARN={x:-11.5,z:24.5+FARM_DZ,tx:-11.5,tz:28.3+FARM_DZ};
export const PIG_PEN={x:17.0,z:36+FARM_DZ,rx:5.4,rz:4.8,gateZ:31.2+FARM_DZ};
export const FARM_CROPS=[
 {id:'wheat',name:'Wheat',icon:'🌾',x:-5.4,z:20.8+FARM_DZ,color:'#e8bb60'},
 {id:'carrot',name:'Carrots',icon:'🥕',x:-1.1,z:20.8+FARM_DZ,color:'#ef9a48'},
 {id:'corn',name:'Corn',icon:'🌽',x:11.8,z:20.8+FARM_DZ,color:'#f4ce61'},
 {id:'berry',name:'Strawberries',icon:'🍓',x:18.5,z:20.8+FARM_DZ,color:'#e98596'}];
export const FARM_REGROW=18000;
export function harvestFarmCrop(farm,id,now=Date.now()){if(!FARM_CROPS.some(c=>c.id===id)||farm.cropAt[id]>now)return false;farm.materials[id]=Math.min(9999,farm.materials[id]+1);farm.cropAt[id]=now+FARM_REGROW;return true}
export {DUCK_POND};
export const duckPondLevel=(x,z)=>Math.hypot((x-DUCK_POND.x)/DUCK_POND.rx,(z-DUCK_POND.z)/DUCK_POND.rz);
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
export function duckBankApproach(a){const dx=(a.x-DUCK_POND.x)/DUCK_POND.rx,dz=(a.z-DUCK_POND.z)/DUCK_POND.rz,angle=Math.hypot(dx,dz)>.05?Math.atan2(dz,dx):-Math.PI/2;return {x:DUCK_POND.x+Math.cos(angle)*(DUCK_POND.rx+.9),z:DUCK_POND.z+Math.sin(angle)*(DUCK_POND.rz+.9)}}
// Five-by-five corn maze: four-unit corridors, connected branching paths,
 // a broad west entrance and an east exit. Coordinates are world-space.
export const MAZE={minX:27,maxX:47,minZ:17.5+FARM_DZ,maxZ:37.5+FARM_DZ,cell:4,cols:5,rows:5,entrance:{x:26,z:27.5+FARM_DZ},exit:{x:48,z:27.5+FARM_DZ}};
const cellPoint=(c,r)=>({x:MAZE.minX+(c+.5)*MAZE.cell,z:MAZE.minZ+(r+.5)*MAZE.cell});
const edge=(a,b)=>a<b?a+':'+b:b+':'+a;
const LINKS=new Set(),visited=new Set([10]);let seed=351;const rng=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
function carve(id){const c=id%5,r=Math.floor(id/5),neighbors=[[c-1,r],[c+1,r],[c,r-1],[c,r+1]].filter(([x,z])=>x>=0&&x<5&&z>=0&&z<5).map(([x,z])=>z*5+x);while(neighbors.length){const next=neighbors.splice(Math.floor(rng()*neighbors.length),1)[0];if(visited.has(next))continue;visited.add(next);LINKS.add(edge(id,next));carve(next)}}
carve(10); // a connected maze with a few alternate routes for younger players
for(const [a,b] of [[6,7],[12,17],[18,19]])LINKS.add(edge(a,b));
export const MAZE_WALLS=[];
for(let r=0;r<5;r++)for(let c=0;c<5;c++){const id=r*5+c,x=MAZE.minX+c*4,z=MAZE.minZ+r*4;
 if(r===0||!LINKS.has(edge(id,id-5)))MAZE_WALLS.push({x:x+2,z,yaw:0});
 if(c===0?r!==2:!LINKS.has(edge(id,id-1)))MAZE_WALLS.push({x,z:z+2,yaw:Math.PI/2});
 if(r===4)MAZE_WALLS.push({x:x+2,z:z+4,yaw:0});
 if(c===4&&r!==2)MAZE_WALLS.push({x:x+4,z:z+2,yaw:Math.PI/2});
}
export const MAZE_ITEMS=[
 {id:'maze-corn',name:'Golden corn',icon:'🌽',material:'corn',color:'#ffd369',...cellPoint(1,0)},
 {id:'maze-carrot',name:'Carrot',icon:'🥕',material:'carrot',color:'#f29f55',...cellPoint(4,0)},
 {id:'maze-wheat',name:'Wheat bundle',icon:'🌾',material:'wheat',color:'#e6b960',...cellPoint(2,2)},
 {id:'maze-berry',name:'Strawberry',icon:'🍓',material:'berry',color:'#ed7e90',...cellPoint(0,4)},
 {id:'maze-star',name:'Sunshine star',icon:'⭐',color:'#ffda6c',...cellPoint(3,4)},
 {id:'maze-prize',name:'Rainbow star',icon:'✨',color:'#c7a6ef',...cellPoint(4,2)}
];
export function collectMazeItem(farm,id){const item=MAZE_ITEMS.find(q=>q.id===id);if(!item||farm.mazeFound.includes(id))return null;farm.mazeFound.push(id);if(item.material)farm.materials[item.material]=Math.min(9999,farm.materials[item.material]+1);return {item,complete:farm.mazeFound.length===MAZE_ITEMS.length,stars:item.material?0:1}}
export const farmContains=(x,z)=>x>-29&&x<MAZE.maxX+3&&z>Math.min(FARM_BOUNDS.minZ,MAZE.minZ)-3&&z<FARM_BOUNDS.maxZ+3;

export function animalBounds(a,x,z,r=a.r){
 if(a.id==='duck')return x>=FARM_BOUNDS.minX+r&&x<=FARM_BOUNDS.maxX-r&&z>=FARM_BOUNDS.minZ+r&&z<=FARM_BOUNDS.maxZ-r&&Math.hypot((x-DUCK_POND.x)/8.8,(z-DUCK_POND.z)/7.2)<1;
 if(a.id==='pig')return Math.abs(x-PIG_PEN.x)<PIG_PEN.rx-r-.15&&Math.abs(z-PIG_PEN.z)<PIG_PEN.rz-r-.15;
 return x>=FARM_BOUNDS.minX+r&&x<=FARM_BOUNDS.maxX-r&&z>=FARM_BOUNDS.minZ+r&&z<=FARM_BOUNDS.maxZ-r&&((x-DUCK_POND.x)/(DUCK_POND.rx+r))**2+((z-DUCK_POND.z)/(DUCK_POND.rz+r))**2>1&&!(Math.abs(x-PIG_PEN.x)<PIG_PEN.rx+r&&Math.abs(z-PIG_PEN.z)<PIG_PEN.rz+r);
}
export const ANIMALS=[
 {id:'chicken',name:'Pip the chicken',species:'Chicken',icon:'🐤',x:0.0,z:25.3,az:26.7,r:.55,food:'Seeds',foodIcon:'🌾',sound:'Cluck cluck!',color:'#f8d879'},
 {id:'duck',name:'Daisy the duck',species:'Duck',icon:'🦆',x:-5.3,z:34.1,az:35.5,r:.58,food:'Peas',foodIcon:'🫛',sound:'Quack quack!',color:'#fff0c8'},
 {id:'sheep',name:'Cloud the sheep',species:'Sheep',icon:'🐑',x:14.0,z:24.4,az:25.8,r:.75,food:'Hay',foodIcon:'🌾',sound:'Baa baa!',color:'#fff0df'},
 {id:'cow',name:'Moo the cow',species:'Cow',icon:'🐄',x:4.7,z:38.5,az:37.0,r:.85,food:'Grass',foodIcon:'🌿',sound:'Moo moo!',color:'#f5e8df'},
 {id:'pig',name:'Rosie the pig',species:'Pig',icon:'🐷',x:16.0,z:35.5,az:34.1,r:.72,food:'Apple',foodIcon:'🍎',sound:'Oink oink!',color:'#f6b5c5'},
 {id:'pony',name:'Honey the horse',species:'Horse',icon:'🐴',x:-13.5,z:35.8,az:34.3,r:.86,food:'Carrot',foodIcon:'🥕',sound:'Neigh!',color:'#deb18b'}
].map(q=>({...q,z:q.z+FARM_DZ,az:q.az+FARM_DZ}));
// Three chickens and ducks, and two of each larger animal. Each individual
// has a collision body and an accessible interaction spot.
export const HERD=ANIMALS.flatMap((q,i)=>[0,...(i<2?[-2.0,2.0]:[2.6])].map((offset,n)=>({...q,member:q.id+'-'+n,x:q.x+offset,z:q.z+(n===2?.16:0),az:q.az+(n===2?.12:0),speciesIndex:i,memberIndex:n}))).map(q=>q.member==='duck-2'?{...q,x:-2.7,z:DUCK_POND.z-4.7,az:DUCK_POND.z-5.9}:q);
// Local-only roaming state; no save migration necessary. The bodies are the
// same mutable shape objects used by player collision, not ghost obstacles.
export const CHICKS=Array.from({length:3},(_,i)=>({...ANIMALS[0],member:'chick-'+i,kind:'chick',name:'Baby chick',r:.19,scale:.53,memberIndex:i,x:ANIMALS[0].x+(i-1)*.82,z:ANIMALS[0].z-1.55-(i%2)*.42,az:ANIMALS[0].z-1.55}));
function duckRandom(a){a.duckRng=(Math.imul(a.duckRng,1664525)+1013904223)>>>0;return a.duckRng/4294967296}
export function makeFarmHerd(shapes){
 return [...HERD,...CHICKS].map((q,i)=>{
  const a={...q,face:((i*1.7)%6.28),walk:0,gaitPhase:0,grazing:0,wait:.2+(i%5)*.38,goal:null,shape:shapes.find(s=>s.name==='farm '+q.member)};
  if(a.id==='duck'){
   a.duckRng=(0x918ee3+Math.imul(a.memberIndex+1,0x85ebca6b))>>>0;
   a.duckMedium=duckPondLevel(a.x,a.z)<1?'water':'land';a.swimBlend=a.duckMedium==='water'?1:0;
   a.duckActivity='rest';a.wait=.7+duckRandom(a)*2.6;a.duckChange=4+duckRandom(a)*13;
   a.duckWalkSpeed=.49+duckRandom(a)*.20;a.duckSwimSpeed=.55+duckRandom(a)*.25;
   a.duckPhase=duckRandom(a)*Math.PI*2;a.dip=0;a.duckMotion=0;
  }return a;
 })
}
// Target either a swimming destination or dry grass. Cross the shoreline
// only during a planned entry or exit; each duck has its own timer and route.
function duckGoal(a,herd,blocked,medium,transition){
 for(let n=0;n<26;n++){
  const angle=duckRandom(a)*Math.PI*2,r=medium==='water'?.18+duckRandom(a)*.60:1.23+duckRandom(a)*.38;
  const p={x:DUCK_POND.x+Math.cos(angle)*DUCK_POND.rx*r,z:DUCK_POND.z+Math.sin(angle)*DUCK_POND.rz*r};
  if(Math.hypot(a.x-p.x,a.z-p.z)<.8||blocked(p.x,p.z,a.r)||herd.some(q=>q!==a&&q.id==='duck'&&q.goal&&Math.hypot(q.goal.x-p.x,q.goal.z-p.z)<1.35))continue;
  const allowed=(x,z,radius)=>blocked(x,z,radius)||(!transition&&(medium==='water'?duckPondLevel(x,z)>.85:duckPondLevel(x,z)<1.13));
  if(clearLine(a,p,allowed,a.r))return p;
 }return null
}
function updateDuck(a,herd,blocked,dt,paused){
 // Smoothly lower the body into water and raise it on the grassy bank.
 const blend=1-smooth(.88,1.10,duckPondLevel(a.x,a.z));a.swimBlend=blend;
 a.duckPhase+=dt*(1.75+a.duckSwimSpeed*.5);a.duckMotion=0;
 const bank=blend>.05?duckBankApproach(a):{x:a.x,z:a.z+(a.r+.68)};
 a.approach=bank;a.az=bank.z;
 if(paused){advanceAnimalGait(a,0,dt);return}
 a.duckChange-=dt;
 if(a.wait>0){
  a.wait-=dt;advanceAnimalGait(a,0,dt);const dip=a.duckActivity==='dabble'?Math.sin(Math.PI*Math.max(0,Math.min(1,a.wait/a.duckPause)))**2:0;
  a.dip+=(dip-a.dip)*(1-Math.exp(-dt*8));return
 }
 if(!a.goal){
  const transition=a.duckChange<=0||a.duckMedium==='water'&&blend<.4||a.duckMedium==='land'&&blend>.6;
  const medium=transition?(a.duckMedium==='water'?'land':'water'):a.duckMedium;
  a.goal=duckGoal(a,herd,blocked,medium,transition);
  if(a.goal){a.duckTargetMedium=medium;a.duckActivity=transition?(medium==='water'?'enter':'exit'):(medium==='water'?'swim':'wander')}
  else{a.wait=.4+duckRandom(a)*1.1;a.duckActivity='rest';return}
 }
 const dx=a.goal.x-a.x,dz=a.goal.z-a.z,d=Math.hypot(dx,dz);
 if(d<.13){
  if(a.duckMedium!==a.duckTargetMedium){a.duckMedium=a.duckTargetMedium;a.duckChange=9+duckRandom(a)*16}
  a.goal=null;a.duckActivity=duckRandom(a)<.53?'dabble':'rest';a.duckPause=a.wait=1+duckRandom(a)*3.1;advanceAnimalGait(a,0,dt);return
 }
 a.face=angleLerp(a.face,Math.atan2(dx,dz),1-Math.exp(-dt*4));
 const speed=a.duckWalkSpeed*(1-blend)+a.duckSwimSpeed*blend,step=Math.min(d,dt*speed),transition=a.duckActivity==='enter'||a.duckActivity==='exit';
 const allowed=(x,z,r)=>blocked(x,z,r)||(!transition&&(a.duckTargetMedium==='water'?duckPondLevel(x,z)>.86:duckPondLevel(x,z)<1.12));
 const moved=moveBody(a,dx/d*step,dz/d*step,allowed,a.r).distance;
 if(a.shape){a.shape.x=a.x;a.shape.z=a.z}
 a.swimBlend=1-smooth(.88,1.10,duckPondLevel(a.x,a.z));a.duckMotion=Math.min(1,moved/Math.max(.001,dt)/speed);
 advanceAnimalGait(a,moved*(1-a.swimBlend),dt,.31);a.dip*=Math.exp(-dt*8);
 if(moved<step*.2){a.goal=null;a.wait=.35+duckRandom(a)*.85;a.duckMedium=duckPondLevel(a.x,a.z)<1?'water':'land';a.duckChange=0}
}
export function updateFarmHerd(herd,shapes,player,pet,dt,paused=false,random=Math.random){

 for(const a of herd){
  const blocked=(x,z,r)=>!animalBounds(a,x,z,r)||Math.hypot(x-player.x,z-player.z)<r+.55||(pet&&Math.hypot(x-pet.x,z-pet.z)<r+.35)||shapes.some(s=>s!==a.shape&&!(a.member==='chicken-0'&&s.name?.startsWith('farm chick-'))&&overlaps(s,x,z,r+.04));
  if(a.id==='duck'){updateDuck(a,herd,blocked,dt,paused);continue}
  a.az=a.z+(a.z<28.6+FARM_DZ?1:-1)*(a.r+.68);
  if(a.kind==='chick'){
   const hen=herd.find(q=>q.member==='chicken-0');if(!hen)continue;
   if(paused){advanceAnimalGait(a,0,dt);continue}
   // Follow in a loose family group, then independently forage during pauses.
   const following=hen.wait<=0&&!!hen.goal||Math.hypot(a.x-hen.x,a.z-hen.z)>3.1;
   let target=null,moved=0;
   if(following){
    a.roam=null;a.roamWait=0;
    const rear=1.48+.42*(a.memberIndex%2),side=(a.memberIndex-1)*.85;
    target={x:hen.x+Math.cos(hen.face)*side-Math.sin(hen.face)*rear,z:hen.z-Math.sin(hen.face)*side-Math.cos(hen.face)*rear};
    if(blocked(target.x,target.z,a.r)||!clearLine(a,target,blocked,a.r)){
     const spots=[];for(let i=0;i<12;i++){const angle=i*Math.PI/6,rad=1.55+.25*(i%2),q={x:hen.x+Math.cos(angle)*rad,z:hen.z+Math.sin(angle)*rad};if(!blocked(q.x,q.z,a.r)&&clearLine(a,q,blocked,a.r))spots.push(q)}
     spots.sort((p,q)=>Math.hypot(p.x-target.x,p.z-target.z)-Math.hypot(q.x-target.x,q.z-target.z));target=spots[0]||null;
    }
   }else{
    a.roamWait=(a.roamWait??(.3+a.memberIndex*.45))-dt;
    if(a.roam&&Math.hypot(a.roam.x-hen.x,a.roam.z-hen.z)>2.8)a.roam=null;
    if(!a.roam&&a.roamWait<=0){
     for(let n=0;n<12;n++){const angle=random()*Math.PI*2,rad=1.35+random()*1.05,q={x:hen.x+Math.sin(angle)*rad,z:hen.z+Math.cos(angle)*rad};if(Math.hypot(q.x-a.x,q.z-a.z)>.55&&!blocked(q.x,q.z,a.r)&&clearLine(a,q,blocked,a.r)&&herd.filter(q=>q.kind==='chick'&&q!==a).every(c=>Math.hypot(q.x-c.x,q.z-c.z)>.64)){a.roam=q;break}}
     if(!a.roam)a.roamWait=.65;
    }
    target=a.roam;
   }
   if(target){const dx=target.x-a.x,dz=target.z-a.z,d=Math.hypot(dx,dz);
    if(d>.13){const step=Math.min(d,dt*(following?Math.min(1.55,Math.max(.48,d*1.8)):.62));const result=moveBody(a,dx/d*step,dz/d*step,blocked,a.r);moved=result.distance;if(moved>.001)a.face=angleLerp(a.face,Math.atan2(dx,dz),1-Math.exp(-dt*8));if(moved<step*.2&&!following){a.roam=null;a.roamWait=.4}}
    else if(!following){a.roam=null;a.roamWait=.8+random()*2.1}
   }
   a.peckClock=(a.peckClock||0)+dt;const peck=!following&&moved<.001?Math.pow(Math.max(0,Math.sin(a.peckClock*4.8+a.memberIndex*2.5)),4):0;
   a.peck=(a.peck||0)+(peck-(a.peck||0))*(1-Math.exp(-dt*12));
   if(a.shape){a.shape.x=a.x;a.shape.z=a.z}advanceAnimalGait(a,moved,dt,.25);continue
  }
  if(paused){a.walk=0;continue}
  if(a.wait>0){a.wait-=dt;a.walk=Math.max(0,a.walk-dt*4);a.grazing=Math.min(1,a.grazing+dt*.8);continue}
  if(!a.goal){for(let n=0;n<12;n++){const x=a.x+(random()-.5)*9,z=a.z+(random()-.5)*8;if(!blocked(x,z,a.r)&&Math.hypot(x-a.x,z-a.z)>1){a.goal={x,z};break}}if(!a.goal){a.wait=1+random()*2;continue}}
  const dx=a.goal.x-a.x,dz=a.goal.z-a.z,d=Math.hypot(dx,dz);
  if(d<.18){a.walk=0;a.goal=null;a.wait=1.2+random()*3.5;continue}
  a.face=angleLerp(a.face,Math.atan2(dx,dz),Math.min(1,dt*3.4));const step=Math.min(d,dt*(a.speciesIndex<2?.65:.46));
  const result=moveBody(a,dx/d*step,dz/d*step,blocked,a.r);
  if(a.shape){a.shape.x=a.x;a.shape.z=a.z}
  a.grazing=Math.max(0,a.grazing-dt*2);advanceAnimalGait(a,result.distance,dt,a.speciesIndex<2?.39:.56);
  if(result.distance<step*.2){a.goal=null;a.wait=.5+random()*1.8}
 }
}
export function normalizeFarm(raw={}){return {mazeFound:MAZE_ITEMS.filter(q=>raw?.mazeFound?.includes?.(q.id)).map(q=>q.id),materials:Object.fromEntries(FARM_CROPS.map(c=>[c.id,Math.max(0,Math.min(9999,Math.floor(Number(raw?.materials?.[c.id])||0)))])),cropAt:Object.fromEntries(FARM_CROPS.map(c=>[c.id,Math.max(0,Math.min(Date.now()+FARM_REGROW,Number(raw?.cropAt?.[c.id])||0))])),friends:ANIMALS.filter(q=>raw?.friends?.includes?.(q.id)).map(q=>q.id),fed:Object.fromEntries(ANIMALS.map(q=>[q.id,Math.max(0,Math.min(9999,Math.floor(Number(raw?.fed?.[q.id])||0)))]))}}
export function feedAnimal(farm,id){if(!ANIMALS.some(q=>q.id===id))return false;farm.fed[id]=Math.min(9999,farm.fed[id]+1);const first=!farm.friends.includes(id);if(first)farm.friends.push(id);return first}
const TAU=Math.PI*2;
const S=(b,p,c,x,y,z,a,d,e,yaw=0,pitch=0,roll=0)=>part(b,'silk',c,x,y,z,a,d,e,yaw,pitch,roll,p);
const B=(b,p,c,x,y,z,a,d,e,yaw=0)=>part(b,'box',c,x,y,z,a,d,e,yaw,0,0,p);
const C=(b,p,c,x,y,z,a,d,e=a)=>part(b,'cylinder',c,x,y,z,a,d,e,0,0,0,p);
const D=(b,c,x,z,rx,rz,y=.065)=>part(b,'disc',c,x,y,z,rx,.01,rz);
function hay(b,x,z,colliders=null){B(b,null,'#e8be68',x,.29,z,.47,.29,.36);for(let dx of [-.32,.32])B(b,null,'#b99450',x+dx,.30,z,.035,.30,.37);for(let j=0;j<5;j++)B(b,null,'#f3d184',x,.09+j*.10,z+.365,.43,.017,.012);if(colliders)colliders.push(rect(x,z,.48,.38,0,.62,'hay bale'))}
export function farmScenery(){
 const b=batch(),colliders=[],mark=layoutMark(b,colliders);
 const fence=(x,z,half,yaw=0,name='farm fence')=>{B(b,null,'#fff1d7',x,.67,z,half,.085,.075,yaw);B(b,null,'#d1a578',x,.32,z,half,.075,.075,yaw);const n=Math.max(1,Math.ceil(half/1.25));for(let i=0;i<=n;i++){const d=-half+i*2*half/n,px=x+Math.cos(yaw)*d,pz=z-Math.sin(yaw)*d;B(b,null,'#e8c89e',px,.45,pz,.09,.45,.09);S(b,null,'#fff1d7',px,.92,pz,.105,.075,.105)}colliders.push(rect(x,z,half,.10,yaw,1,name))};
 // Three times the original paddock area, with broad paths and separate activity zones.
 B(b,null,'#c5e4a1',3.5,.027,30,20.5,.025,12);
 B(b,null,'#f1d9a5',3.5,.059,27.5,20.5,.012,1.55);
 B(b,null,'#f1d9a5',5,.055,30,1.65,.012,12);
 B(b,null,'#f1d9a5',25.5,.059,27.5,1.6,.012,1.55);
 // All perimeter sides have a usable opening, including the entrance and maze.
 for(const [x,h] of [[-7.5,9.5],[15.5,8.5]])fence(x,18,h);
 for(const [x,h] of [[-8,9],[16,8]])fence(x,42,h);
 fence(24,21.6,3.6,Math.PI/2);fence(24,36.1,5.9,Math.PI/2);
 fence(-17,21.9,3.9,Math.PI/2);fence(-17,35.8,6.2,Math.PI/2);
 // Spacious riding ring with an open farm-side entrance.
 B(b,null,'#e9ca95',-22,.035,28,5,.025,7);D(b,'#f2d7a1',-22,28,4.6,6.6,.067);
 fence(-27,28,7,Math.PI/2,'riding fence');fence(-22,21,5,0,'riding fence');fence(-22,35,5,0,'riding fence');
 for(const z of [23.7,32.3]){B(b,null,'#bca3db',-22,.13,z,1.4,.10,.09);for(const side of [-1,1])B(b,null,'#fff1d6',-22+side*1.4,.25,z,.065,.25,.09)}
 // A couple of comfortable picnic spots well away from the main paths.
 for(const [xx,zz] of [[-1.8,39],[21.3,22.4]]){
  // The pond-side bench faces the center of the water; its backrest is on the far side.
  const yaw=xx===-1.8?Math.atan2(DUCK_POND.x-xx,DUCK_POND.z-FARM_DZ-zz):0,g=group(null,xx,0,zz,yaw);
  B(b,g,'#c69f7c',0,.50,0,.85,.09,.30);for(const side of [-1,1])B(b,g,'#b88f70',side*.62,.26,0,.085,.24,.27);B(b,g,'#e9c8a3',0,.85,-.29,.86,.23,.065);colliders.push(rect(xx,zz,.89,.36,yaw,1.1,'farm bench'))
 }
 // Red board-and-batten barn, charcoal shingled gable, cream trim and open doors.
 const barnStart=scenerySnapshot(b),x=BARN.x,z=BARN.z-FARM_DZ;const g=group(null,x,0,z);
 B(b,g,'#bb4148',0,1.65,0,2.65,1.65,2.45);
 for(let k=-12;k<=12;k++){const xx=k*.205;if(Math.abs(xx)>1.07)B(b,g,'#d45957',xx,1.63,2.465,.025,1.61,.025);B(b,g,'#d65b59',xx,1.63,-2.465,.025,1.61,.025)}
 for(let k=-11;k<=11;k++)for(const side of [-1,1])B(b,g,'#d65b59',side*2.665,1.63,k*.21,.025,1.61,.025);
 part(b,'roof','#593f43',x,4.02,z,2.9,.78,2.72);
 for(const side of [-1,1]){B(b,g,'#fff0d8',side*2.65,1.65,2.5,.09,1.65,.07);B(b,g,'#fff0d8',side*2.65,3.29,0,.07,.075,2.62);B(b,g,'#f9e6ce',side*1.12,1.12,2.51,.085,1.12,.07);B(b,g,'#f9e6ce',side*1.78,2.05,2.51,.43,.51,.07);B(b,g,'#a8d7df',side*1.78,2.05,2.60,.35,.43,.03);B(b,g,'#fff3dc',side*1.78,2.05,2.64,.035,.43,.025);B(b,g,'#fff3dc',side*1.78,2.05,2.64,.35,.035,.025);
 // Classic X-braced open doors, folded against the red facade.
 B(b,g,'#a83b41',side*1.76,.84,2.57,.54,.82,.075);for(const yy of [.1,1.58])B(b,g,'#fff0d6',side*1.76,yy,2.66,.55,.055,.035);for(const roll of [-.60,.60])part(b,'box','#fff0d6',side*1.76,.84,2.66,.055,.88,.035,0,0,roll,g)}
 B(b,g,'#65433b',0,1.06,2.49,1.04,1.06,.05);B(b,g,'#fff0d6',0,2.19,2.56,1.18,.10,.065);B(b,g,'#fff0d6',0,3.17,2.50,.58,.42,.09);B(b,g,'#8d5450',0,3.17,2.60,.46,.31,.035);part(b,'star','#f2d6a1',x,3.18,z+2.65,.23,.23,.045);
 B(b,g,'#d4ae7e',0,.075,2.87,1.21,.07,.43);markScenery(b,barnStart,'building');colliders.push(rect(x,z,2.7,2.54,0,4.9,'red barn'));
 hay(b,-15.2,25.7,colliders);hay(b,-8.2,24.7,colliders);
 // A landscaped duck habitat. One softly shaded, animated water surface
 // stays aligned to the actual pond boundary. Wide gaps separate reed beds.
 const p={...DUCK_POND,z:DUCK_POND.z-FARM_DZ};
 part(b,'pondBank','#e5d4a9',p.x,.066,p.z,p.rx+.57,.01,p.rz+.57);
 part(b,'pondWater','#8ad1ca',p.x,.084,p.z,p.rx,.01,p.rz);
 for(const [i,a] of [.64,1.98,3.32,4.62,5.77].entries()){
  const xx=p.x+Math.cos(a)*(p.rx+.28),zz=p.z+Math.sin(a)*(p.rz+.28),g=group(null,xx,0,zz,a);
  // A few smooth pebbles in asymmetrical groups, not a hard stone wall.
  S(b,g,'#b7b5a0',0,.13,0,.30,.17,.22,.3);
  S(b,g,'#d2c6a7',.28,.10,.12,.16,.11,.14,-.4);
  S(b,g,'#9da995',-.23,.075,.10,.14,.09,.11,.7);
  colliders.push(circle(xx,zz,.39,.31,'farm pond rock'));
  for(let k=0;k<4;k++){
   const sx=(k-1.5)*.11,sz=.20+.06*Math.sin(k),h=.38+.10*(k%3);
   S(b,g,k%2?'#83b874':'#5e9c6c',sx,h*.49,sz,.042,h*.53,.07,0,0,(k-1.5)*-.18);
   if(k===0||k===3){C(b,g,'#75995d',sx,h*.62,sz,.018,h*.62);S(b,g,'#b88555',sx,h*1.15,sz,.044,.122,.048)}
  }
 }
 // Floating lily pads have a real notch, pale midrib, and sculpted blossoms.
 for(const [i,[ang,rad,size]] of [[.24,.70,.44],[.53,.79,.31],[1.72,.68,.39],[2.85,.72,.46],[3.17,.78,.28],[4.57,.70,.41]].entries()){
  const xx=p.x+Math.cos(ang)*p.rx*rad,zz=p.z+Math.sin(ang)*p.rz*rad,g=group(null,xx,.093,zz,ang*1.7);
  part(b,'pondLily',i%2?'#78ad78':'#74b587',0,0,0,size,.01,size*.83,0,0,0,g);
  for(let j=0;j<3;j++){const a=1.10+j*1.40;S(b,g,'#a7cf91',Math.cos(a)*size*.30,.008,Math.sin(a)*size*.26,.025,.009,size*.24,Math.PI/2-a);}
  if(i%2===0){
   for(let j=0;j<7;j++){const a=j*TAU/7;S(b,g,j%2?'#f2b6cf':'#f8d0e1',Math.sin(a)*.105,.064,Math.cos(a)*.105,.062,.060,.13,a,-.35)}
   for(let j=0;j<5;j++){const a=j*TAU/5+.4;S(b,g,'#fff2d9',Math.sin(a)*.060,.105,Math.cos(a)*.060,.044,.062,.076,a,-.45)}
   S(b,g,'#eac86f',0,.13,0,.065,.048,.065);
  }
 }
 // Muddy fenced pig yard. The north gate is a genuine 2.5-unit opening.
 const m={...PIG_PEN,z:PIG_PEN.z-FARM_DZ,gateZ:PIG_PEN.gateZ-FARM_DZ};D(b,'#bc926d',m.x,m.z,m.rx-.18,m.rz-.18,.069);D(b,'#a77959',m.x+.35,m.z+.2,4.4,3.3,.076);
 for(let i=0;i<8;i++){const a=i*2.4;D(b,i%2?'#c79b76':'#b38a65',m.x+Math.cos(a)*2.2,m.z+Math.sin(a)*1.5,.68,.30,.084)}
 fence(m.x,m.z+m.rz,m.rx,0,'pig fence');for(const side of [-1,1]){fence(m.x+side*m.rx,m.z,m.rz,Math.PI/2,'pig fence');fence(m.x+side*(m.rx+1.25)/2,m.gateZ,(m.rx-1.25)/2,0,'pig fence');B(b,null,'#fff0d6',m.x+side*1.25,.68,m.gateZ,.13,.68,.13)}
 B(b,null,'#b98b61',m.x,.06,m.gateZ,1.20,.025,.35);
 for(const [xx,zz] of [[9.0,40.3],[22.0,24.4],[-14.8,39.7]])hay(b,xx,zz,colliders);
 for(const c of FARM_CROPS.map(q=>({...q,z:q.z-FARM_DZ}))){B(b,null,'#b88e67',c.x,.07,c.z,.92,.07,.68);B(b,null,'#8f6b50',c.x,.151,c.z,.84,.025,.60);for(const side of [-1,1]){B(b,null,'#e6bd8a',c.x+side*.89,.16,c.z,.05,.14,.68);B(b,null,'#e6bd8a',c.x,.16,c.z+side*.65,.92,.14,.05)}colliders.push(rect(c.x,c.z,.93,.69,0,.30,'farm crop bed'))}
 // Corn rows are genuinely solid to walking, with generous clear corridors.
 const mz=MAZE.minZ-FARM_DZ,midZ=mz+10;
 B(b,null,'#ebd4a1',37,.035,midZ,10.35,.025,10.35);
 for(const [i,w] of MAZE_WALLS.entries()){
  const z=w.z-FARM_DZ,p=group(null,w.x,0,z,w.yaw),start=scenerySnapshot(b);
  B(b,p,'#a98559',0,.10,0,2.02,.08,.34);
  for(let j=0;j<7;j++){const x=(j-3)*.55,h=1.34+.21*Math.sin(i*1.9+j*2.1);
   C(b,p,'#76a553',x,h*.49,0,.045,h*.49);
   for(const side of [-1,1]){part(b,'sphere',side===1?'#79b85d':'#91c86b',x+side*.14,h*.52,0,.32,.07,.13,0,0,side*.45,p);part(b,'sphere','#6eb363',x,h*.72,side*.14,.14,.07,.30,0,side*.42,0,p)}
   part(b,'sphere','#f5cb68',x+.04,h*.68,.04,.086,.185,.083,0,0,-.12,p);
   part(b,'cone','#aecc70',x,h,0,.075,.16,.075,0,0,0,p);
  }
  markScenery(b,start,'corn row');colliders.push(rect(w.x,z,2.02,.34,w.yaw,1.65,'corn maze row'));
 }
 for(const xx of [MAZE.minX,MAZE.maxX]){const z=midZ;for(const side of [-1,1]){C(b,null,'#b99568',xx,1.0,z+side*1.62,.12,1.0);S(b,null,'#f5d26e',xx,2.03,z+side*1.62,.18,.18,.18)}B(b,null,'#e7b973',xx,2.05,z,.17,.15,1.8);B(b,null,'#fbdf95',xx,2.21,z,.18,.085,1.88);part(b,'star','#fff1ad',xx,2.42,z,.25,.25,.25,Math.PI/2)}
 for(const q of [...HERD,...CHICKS])colliders.push(circle(q.x,q.z-FARM_DZ,q.r,q.kind==='chick'?.55:1.4,'farm '+q.member));
 shiftLayout(b,colliders,mark,0,FARM_DZ);
 return {b,colliders}
}
export function makeBarnRoom(){
 const b=batch(),colliders=[],acts=[{kind:'exit',x:0,z:4.03,label:'Exit',icon:'🚪',r:1.65},{kind:'barnHay',x:-3.3,z:-.65,label:'Feed hay',icon:'🌾',r:1.3},{kind:'barnBell',x:3.7,z:1.2,label:'Ring bell',icon:'🔔',r:1.4}];
 B(b,null,'#c69c73',0,-.12,0,6,.12,5);
 for(let i=0;i<12;i++)B(b,null,i%2?'#e1b889':'#d8ae81',-5.5+i,.015,0,.49,.02,4.95);
 B(b,null,'#ad4546',0,1.6,-4.75,6,1.6,.14);B(b,null,'#bd5350',-5.85,1.6,-.25,.15,1.6,4.5);
 for(let i=-5;i<=5;i++)B(b,null,'#d46d64',i,.1+1.45,-4.57,.035,1.52,.045);
 for(let x of [-4.1,0,4.1]){B(b,null,'#fbe6c6',x,2.13,-4.53,.65,.65,.075);B(b,null,'#a7d8df',x,2.13,-4.43,.55,.54,.04);B(b,null,'#fff0d6',x,2.13,-4.37,.035,.55,.03);B(b,null,'#fff0d6',x,2.13,-4.37,.55,.035,.03)}
 for(const x of [-4.4,4.4]){B(b,null,'#9b7052',x,.12,-2.8,1.1,.10,1.45);for(let i=0;i<4;i++)B(b,null,'#e6c18b',x+(i-1.5)*.5,.25,-2.8,.24,.05,1.4);for(let z of [-4,-1.65]){B(b,null,'#b58460',x,.75,z,1.1,.075,.07);for(let dx of [-1,1])B(b,null,'#c69a70',x+dx,.5,z,.09,.5,.09)}colliders.push(rect(x,-2.8,1.15,1.55,0,1.2,'stall'))}
 for(const [x,z] of [[-4.6,.35],[-4.6,1.25],[3.9,-.8],[4.9,-.8]])hay(b,x,z,colliders);
 C(b,null,'#b58a60',4.75,.52,1.25,.42,.52);C(b,null,'#f5ce74',4.75,1.18,1.25,.30,.18);S(b,null,'#e5b559',4.75,.99,1.25,.10,.11,.10);colliders.push(circle(4.75,1.25,.45,1.5,'bell stand'));
 return {b,colliders,acts};
}
export function drawFarm(b,t,player,happy={},herd=HERD,farm=null){
 if(farm&&Math.hypot(player.x-FARM.x,player.z-FARM.z)<40){for(const c of FARM_CROPS){const g=Math.min(1,Math.max(.15,1-(farm.cropAt[c.id]-Date.now())/FARM_REGROW));for(let j=0;j<6;j++){const xx=c.x+(j%3-1)*.50,zz=c.z+(j<3?-.29:.29),h=.18+.40*g;if(c.id==='carrot'){S(b,null,c.color,xx,.23,zz,.085*g,.08*g,.085*g)}else C(b,null,'#83b76b',xx,.18+h*.45,zz,.025,h*.45);for(const side of [-1,1])S(b,null,'#7db66e',xx+side*.08*g,.23+h*.43,zz,.11*g,.035,.045,0,0,side*.4);if(c.id==='wheat'||c.id==='corn')S(b,null,c.color,xx,.21+h,zz,.065*g,.16*g,.065*g,0,0,Math.sin(t+j)*.10);if(c.id==='berry')for(let k=0;k<2;k++)S(b,null,c.color,xx+(k-.5)*.09,.25+h*.5,zz,.062*g,.07*g,.062*g)}}}

 if(farm)for(const q of MAZE_ITEMS){if(farm.mazeFound?.includes(q.id)||Math.hypot(player.x-q.x,player.z-q.z)>24)continue;
  const y=.55+.10*Math.sin(t*2.2+q.x);D(b,'#f8e6a8',q.x,q.z,.36,.29,.09);
  const p=group(null,q.x,y,q.z,t*.8);
  if(!q.material){part(b,'star',q.color,0,0,0,.35,.35,.35,0,0,0,p)}
  else if(q.material==='corn'){S(b,p,q.color,0,0,0,.15,.31,.14);for(const side of [-1,1])S(b,p,'#89bd6b',side*.10,-.10,0,.10,.23,.10,0,0,-side*.32)}
  else if(q.material==='carrot'){part(b,'cone',q.color,0,0,0,.16,.27,.16,0,Math.PI,0,p);for(let i=-1;i<=1;i++)S(b,p,'#77ba6c',i*.08,.28,0,.065,.15,.06,0,0,-i*.35)}
  else if(q.material==='berry'){S(b,p,q.color,0,0,0,.22,.25,.20);for(let i=0;i<5;i++)S(b,p,'#81b96b',Math.cos(i*1.26)*.10,.21,Math.sin(i*1.26)*.10,.13,.055,.07,i*1.26)}
  else{for(let i=-1;i<=1;i++){C(b,p,'#ba9a57',i*.11,-.06,0,.022,.23);S(b,p,q.color,i*.11,.15,0,.085,.23,.085,0,0,-i*.12)}}
  part(b,'star','#fff4be',q.x+.24,y+.35,q.z,.08,.08,.08,t);
 }
 for(const a of herd){
  if(Math.hypot(player.x-a.x,player.z-a.z)>20)continue;
  const tick=t+a.memberIndex*.71,yaw=a.face??Math.atan2(player.x-a.x,player.z-a.z),opt=Math.max(happy[a.member]||0,happy[a.id]||0)>performance.now();
  animalModel(b,{...a,face:yaw},tick);
  if(a.id==='duck'&&(a.swimBlend??1)>.80){
   const motion=a.duckMotion??0;
   for(let j=0;j<2;j++){
    const u=((a.duckPhase||t*1.8)*.38+j*.5)%1,d=.18+u*.62*motion,xx=a.x-Math.sin(yaw)*d,zz=a.z-Math.cos(yaw)*d,rr=.31+u*.46;
    // A subtle expanding wake, clipped to the water instead of spilling onto grass.
    if(duckPondLevel(xx,zz)+rr/DUCK_POND.rz<.98)part(b,'fountainRing',[.79,.96,.92,(1-u)*(.34+.24*motion)],xx,.105,zz,rr,.004,rr*.65,yaw);
   }
  }
  if(opt)part(b,'star','#ffdf94',a.x,a.id==='pony'?2.04:1.70,a.z,.10,.10,.10,t);
 }
}

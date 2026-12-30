import {part,group,clamp} from './valley-engine.js?v=75';
import {rect,circle} from './valley-physics.js?v=75';
import {zooAnimalModel,advanceAnimalGait} from './valley-animals.js?v=75';
import {ZOO,ZOO_BOUNDS} from './valley-layout.js?v=75';
const TAU=Math.PI*2;
export const ZOO_KEY='wonder-zoo-discoveries-v1';
const specs=[
 ['elephant','Elephant','🐘','Elephant Springs','savanna','#b5d49c',1.7,'Elephants use their trunks to drink and greet each other.'],
 ['giraffe','Giraffe','🦒','Acacia Heights','savanna','#d8d69e',1.60,'A giraffe’s long neck helps it reach leaves high in trees.'],
 ['zebra','Zebra','🦓','Striped Savannah','savanna','#ddd3a0',1.45,'Every zebra has its own unique stripe pattern.'],
 ['lion','Lion','🦁','Golden Rock Reserve','rocks','#dbc18a',1.40,'Lions love resting in the sun with their family.'],
 ['tiger','Tiger','🐯','Bamboo Tiger Trail','bamboo','#afd09a',1.40,'Tigers have striped fur that helps them hide among tall plants.'],
 ['hippo','Hippo','🦛','Hippo Lagoon','lagoon','#a7d8c9',1.55,'Hippos spend much of the day cooling off in water.'],
 ['redpanda','Red panda','🦊','Red Panda Forest','bamboo','#b6d7ae',1.23,'Red pandas use their fluffy tails for warmth and balance.'],
 ['penguin','Penguin','🐧','Polar Cove','ice','#d7efec',1.18,'Penguins have flippers for swimming instead of flying.'],
 ['flamingo','Flamingo','🦩','Pink Flamingo Lake','lagoon','#ebd5bd',1.32,'Flamingos often rest on one leg and live near shallow water.'],
 ['koala','Koala','🐨','Eucalyptus Garden','forest','#c9dcaa',1.26,'Koalas spend much of their time resting and eating eucalyptus leaves.'],
 ['dragon','Dragon','🐉','Enchanted Dragon Sanctuary','magic','#d3c9eb',1.60,'Our friendly magical dragon loves fruit. Can you help feed it?']
];
export const EXHIBITS=specs.map(([id,name,icon,habitat,theme,color,scale,fact],i)=>{
 const side=i<5?-1:1,row=i%5,dragon=id==='dragon',x=dragon?-76:-76+side*17,z=dragon?145:66+row*16,rx=dragon?11:11,rz=dragon?5.5:6.4;
 return {id,name,icon,habitat,theme,color,scale,fact,x,z,rx,rz,side,tx:dragon?x:x-side*(rx+1.25),tz:dragon?z-rz-1.25:z};
});
export const normalizeZoo=raw=>({seen:EXHIBITS.filter(q=>Array.isArray(raw?.seen)&&raw.seen.includes(q.id)).map(q=>q.id)});
export function discoverZoo(state,id){if(!EXHIBITS.some(q=>q.id===id)||state.seen.includes(id))return false;state.seen.push(id);return true}
export function zooAction(id){return id==='dragon'?'dragon':null}
const box=(b,c,x,y,z,rx,ry,rz,yaw=0)=>part(b,'box',c,x,y,z,rx,ry,rz,yaw);
const ball=(b,c,x,y,z,rx,ry,rz,yaw=0,pitch=0,roll=0)=>part(b,'silk',c,x,y,z,rx,ry,rz,yaw,pitch,roll);
const cyl=(b,c,x,y,z,r,h)=>part(b,'cylinder',c,x,y,z,r,h,r);
const disc=(b,c,x,z,rx,rz=rx,y=.04)=>part(b,'disc',c,x,y,z,rx,.012,rz);
function rock(b,x,z,s=1,c='#bcb6a4'){ball(b,c,x,s*.35,z,s*.72,s*.44,s*.52,.4);ball(b,'#d0c8b6',x-.22*s,s*.53,z+.12*s,s*.42,s*.30,s*.40,.8)}
function foliage(b,x,z,s=1,kind='tree'){
 if(kind==='bamboo'){for(let j=0;j<4;j++){const X=x+(j-1.5)*.22*s,Z=z+Math.sin(j)*.30*s,h=(1.5+j*.26)*s;cyl(b,'#81ac71',X,h/2,Z,.045*s,h/2);for(let k=0;k<4;k++){const y=h*(.48+k*.13);ball(b,k%2?'#a5cf83':'#73ab69',X+Math.sin(k*2)*.19*s,y,Z,.30*s,.065*s,.10*s,k,0,k*.4)}}return}
 cyl(b,'#ab8766',x,.8*s,z,.16*s,.8*s);
 const acacia=kind==='savanna';for(let k=0;k<4;k++){const a=k*TAU/4;ball(b,k%2?'#89ba80':'#a3cc8d',x+Math.cos(a)*.43*s,(acacia?1.64:1.74)*s,z+Math.sin(a)*.40*s,(acacia?.80:.60)*s,(acacia?.30:.59)*s,.65*s)}
}
function rail(b,colliders,x,z,len,yaw){
 const dx=Math.cos(yaw),dz=-Math.sin(yaw);box(b,'#e2d0b0',x,.17,z,len/2,.17,.15,yaw);box(b,'#7b8471',x,.66,z,len/2,.045,.045,yaw);box(b,'#cbb17b',x,.91,z,len/2,.045,.065,yaw);
 for(let i=0;i<=Math.ceil(len/2);i++){const u=(i/Math.ceil(len/2)-.5)*len,X=x+dx*u,Z=z+dz*u;cyl(b,'#eae1cd',X,.51,Z,.095,.51);ball(b,'#d0b985',X,1.02,Z,.13,.12,.13)}
 // Low, continuous collision barrier. Camera can look over the rail.
 colliders.push(rect(x,z,len/2,.13,yaw,1.02,'zoo habitat railing'));
}
function planter(b,colliders,x,z,s=1){cyl(b,'#e5d5bd',x,.15*s,z,.46*s,.15*s);cyl(b,'#8caa77',x,.34*s,z,.39*s,.16*s);for(let i=0;i<5;i++){const a=i*TAU/5;ball(b,i%2?'#f1c0ce':'#f9e3ae',x+Math.cos(a)*.25*s,.56*s,z+Math.sin(a)*.25*s,.16*s,.15*s,.16*s)}colliders.push(circle(x,z,.48*s,.65*s,'zoo planter'))}
function lamp(b,colliders,x,z){cyl(b,'#8a8d80',x,.85,z,.055,.85);cyl(b,'#ddc9a4',x,.11,z,.16,.11);ball(b,'#fff3cc',x,1.82,z,.16,.22,.16);part(b,'cone','#9aa58b',x,2.04,z,.21,.18,.21);colliders.push(circle(x,z,.16,2.2,'zoo lamp'))}
export function zooScenery(b,colliders){
 const {minX,maxX,minZ,maxZ}=ZOO_BOUNDS,cx=ZOO.x;
 box(b,'#d0dfb6',cx,.023,(minZ+maxZ)/2,(maxX-minX)/2,.018,(maxZ-minZ)/2);
 part(b,'ground','#eee0c5',cx,.055,103,5.2,.017,51);
 // Symmetric stone-and-brass entrance, with a large pediment and animal emblems.
 for(const side of [-1,1]){
  const x=cx+side*4.4;box(b,'#e4d9c7',x,.27,54,.88,.27,.88);box(b,'#faf1dd',x,1.90,54,.68,1.50,.62);box(b,'#c9ae7c',x,3.38,54,.90,.16,.79);
  ball(b,'#d8bf8f',x,3.64,54,.32,.29,.32);colliders.push(rect(x,54,.88,.88,0,3.9,'zoo entrance pillar'));
  planter(b,colliders,x+side*2.2,53,1.35);
 }
 box(b,'#ece0c9',cx,3.42,54,4.50,.34,.43);
 box(b,'#7b9a88',cx,3.66,54,3.92,.34,.32);
 box(b,'#d2b77a',cx,4.02,54,4.15,.11,.40);
 for(let i=-2;i<=2;i++)part(b,'star','#f5e2a4',cx+i*1.28,3.66,53.61,.19,.19,.08);
 for(const side of [-1,1])rail(b,colliders,cx+side*18.1,54,25.4,0);
 rail(b,colliders,minX,(minZ+maxZ)/2,maxZ-minZ,Math.PI/2);rail(b,colliders,maxX,(minZ+maxZ)/2,maxZ-minZ,Math.PI/2);rail(b,colliders,cx,maxZ,maxX-minX,0);
 for(let z=60;z<139;z+=8){for(const side of [-1,1]){lamp(b,colliders,cx+side*4.45,z+3.5);if(z%16===12)planter(b,colliders,cx+side*3.9,z+.9,.85)}}
 for(let z=56;z<139;z+=2.2)for(const s of [-1,1])box(b,'#d6c4a7',cx+s*4.85,.078,z,.10,.018,.95);
 for(const q of EXHIBITS){
  const {x,z,rx,rz,theme,side}=q,dragon=q.id==='dragon';
  box(b,'#f3e9d4',x,.055,z,rx+.32,.02,rz+.32);box(b,q.color,x,.082,z,rx,.018,rz);
  // Continuous enclosure, at least two metres of generously spaced viewing apron.
  rail(b,colliders,x,z-rz,rx*2,0);rail(b,colliders,x,z+rz,rx*2,0);rail(b,colliders,x-rx,z,rz*2,Math.PI/2);rail(b,colliders,x+rx,z,rz*2,Math.PI/2);
  const vx=q.tx,vz=q.tz;disc(b,'#f8eddd',vx,vz,dragon?3.3:1.45,dragon?1.25:2.5,.096);
  // The display pedestal has a colored enamel face; world labels carry readable text.
  const px=dragon?vx+3.8:vx,pz=dragon?vz:vz+2.9;box(b,'#d8c09c',px,.30,pz,.32,.29,.32);box(b,'#78988b',px,.76,pz,.44,.31,.09,dragon?Math.PI:side*Math.PI/2);colliders.push(circle(px,pz,.36,1.1,'zoo exhibit plaque'));
  const back=dragon?0:side,farX=dragon?x:x+back*6.0;
  if(theme==='lagoon'||theme==='ice'){disc(b,theme==='ice'?'#b3e5ec':'#7fcbd2',farX,z,dragon?4.5:3.95,3.55,.114);disc(b,'#a4dce0',farX,z,3.4,2.97,.119);for(let k=0;k<8;k++){const a=k*TAU/8;rock(b,farX+Math.cos(a)*4.05,z+Math.sin(a)*3.3,.70,theme==='ice'?'#f3f7f0':'#b8bfac')}if(theme==='ice'){for(let j=0;j<4;j++)rock(b,x+side*(5.3+j*.9),z-3.5,.95,'#f6fbfa')}else for(let j=0;j<6;j++)foliage(b,farX+Math.sin(j)*2,z+3.6,.40,'bamboo')}
  else if(theme==='rocks'||theme==='magic'){for(let j=0;j<6;j++)rock(b,dragon?x+(j-2.5)*2:farX+Math.sin(j)*1.7,dragon?z+3.3:z+(j-2.5)*1.58,1.2+(j%3)*.35,theme==='magic'?'#b1a7ce':'#c4b49d');if(theme==='magic')for(let j=0;j<7;j++){part(b,'cone',['#b7c7e7','#d7b8e8','#9ed8c7'][j%3],x-8+j*2.45,.68,z+3.4,.22,.76,.22,0,0,Math.sin(j)*.18)}}
  else for(let j=0;j<5;j++)foliage(b,farX+Math.sin(j*2)*1.65,z+(j-2)*2.25,theme==='savanna'?1.2:1.1,theme);
  // Small water dish/food, shaded refuge, grasses outside animals' main walking lanes.
  if(theme!=='ice'&&theme!=='lagoon'){disc(b,'#8fcdd1',x+(dragon?4:side*3.8),z-4.3,1.5,.85,.12);for(let j=0;j<4;j++)rock(b,x+(dragon?4:side*3.8)+Math.cos(j*TAU/4)*1.5,z-4.3+Math.sin(j*TAU/4)*.85,.35)}
  for(let j=0;j<8;j++){const xx=x+(dragon?(j-3.5)*2:(side*7.9+Math.sin(j)*.9)),zz=z+(dragon?4.0:(j-3.5)*1.25);for(let k=0;k<3;k++)ball(b,k%2?'#92b879':'#a6c88c',xx+(k-1)*.15,.20,zz,.09,.24,.09,0,0,(k-1)*.30)}
 }
 // Rest plazas on the central path, with wide detours and flower beds.
 for(const z of [74,106,142])for(const s of [-1,1]){
  const x=cx+s*3.7;box(b,'#c2a27b',x,.46,z,.54,.09,1.12);box(b,'#dbb78d',x+s*.48,.82,z,.07,.34,1.12);for(const k of [-1,1])box(b,'#a5a08a',x,.24,z+k*.82,.12,.24,.12);colliders.push(rect(x,z,.64,1.12,0,1.2,'zoo bench'));
 }
}
export function makeZooHerd(){return EXHIBITS.flatMap((q,i)=>Array.from({length:q.id==='dragon'?1:q.id==='elephant'||q.id==='giraffe'||q.id==='hippo'?1:2},(_,j)=>{
 const dragon=q.id==='dragon',x=dragon?q.x+(j-.5)*1.6:q.x-q.side*(5.8-j*2.4),z=q.z+(j-.5)*2.4;
 return {id:q.id+'-'+j,kind:q.id,exhibit:q.id,index:j,seed:i*97+j*211+13,x,z,face:dragon?Math.PI:-q.side*Math.PI/2,scale:q.scale*(j?.83:1),walk:0,gaitPhase:j*.4,speed:0,wait:1+j,goal:null,alert:0};
}))}
function random(a){a.seed=(Math.imul(a.seed,1664525)+1013904223)>>>0;return a.seed/4294967296}
export function updateZoo(herd,dt,viewer){for(const a of herd){
 const q=EXHIBITS.find(q=>q.id===a.exhibit);if(Math.hypot(viewer.x-q.x,viewer.z-q.z)>43){a.walk=0;continue}
 const dragon=q.id==='dragon',near=Math.hypot(viewer.x-q.tx,viewer.z-q.tz)<3.0;
 if(near&&a.wait>0){const angle=Math.atan2(viewer.x-a.x,viewer.z-a.z);a.face+=Math.atan2(Math.sin(angle-a.face),Math.cos(angle-a.face))*Math.min(1,dt*2.6);a.alert=Math.min(1,a.alert+dt*2)}else a.alert=Math.max(0,a.alert-dt);
 if(a.wait>0){a.wait-=dt;a.speed=Math.max(0,a.speed-dt*2);a.walk=0;continue}
 if(!a.goal){a.goal={x:dragon?q.x+(random(a)-.5)*7:q.x-q.side*(3.0+random(a)*5.4),z:dragon?q.z-2.0+random(a)*2:q.z+(random(a)-.5)*6.4};a.wait=random(a)*.35;continue}
 let dx=a.goal.x-a.x,dz=a.goal.z-a.z,d=Math.hypot(dx,dz);if(d<.11){a.goal=null;a.wait=2+random(a)*4;a.speed=0;a.walk=0;continue}
 const angle=Math.atan2(dx,dz);a.face+=Math.atan2(Math.sin(angle-a.face),Math.cos(angle-a.face))*Math.min(1,dt*3.4);
 const turning=Math.abs(Math.atan2(Math.sin(angle-a.face),Math.cos(angle-a.face))),pace=dragon?.72:a.kind==='giraffe'||a.kind==='elephant'?.78:a.kind==='penguin'?.68:1.0;
 a.speed+= (Math.min(pace,d*2)*Math.max(.0,Math.cos(turning))-a.speed)*Math.min(1,dt*3);
 const step=Math.min(d,a.speed*dt),nx=a.x+dx/d*step,nz=a.z+dz/d*step;
 if(herd.some(b=>b!==a&&b.exhibit===a.exhibit&&Math.hypot(nx-b.x,nz-b.z)<(a.scale+b.scale)*.46&&Math.hypot(nx-b.x,nz-b.z)<Math.hypot(a.x-b.x,a.z-b.z))){a.goal=null;a.wait=.8+random(a)*1.3;a.speed=0;a.walk=0;continue}
 a.x=nx;a.z=nz;advanceAnimalGait(a,step,dt,.63*a.scale)
}}
export function drawZoo(b,herd,t,viewer){for(const a of herd)if(Math.hypot(a.x-viewer.x,a.z-viewer.z)<38)zooAnimalModel(b,a,t+a.index*.8)}

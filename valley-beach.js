import {crabModel,gullModel,advanceAnimalGait} from './valley-animals.js?v=66';
import {batch,part,group,angleLerp,scenerySnapshot,markScenery} from './valley-engine.js?v=66';
import {circle,rect,overlaps,moveBody} from './valley-physics.js?v=66';
import {BEACH,BEACH_DX,BEACH_DZ,coastX,layoutMark,shiftLayout} from './valley-layout.js?v=66';
export const BEACH_ITEMS=[[-37,26],[-40,30],[-36,36],[-41,39],[-37,44],[-42,46]].map(([x,z],i)=>({id:'shell'+i,kind:'shell',name:'Seashell',icon:'🐚',x:x+BEACH_DX,z:z+BEACH_DZ,district:'beach'}));
export const beachContains=(x,z)=>x<coastX(z)+23&&z>19+BEACH_DZ&&z<53+BEACH_DZ;
const S=(b,c,x,y,z,a,h,d,p=null,roll=0)=>part(b,'silk',c,x,y,z,a,h,d,0,0,roll,p);
const B=(b,c,x,y,z,a,h,d,yaw=0,pitch=0,roll=0,p=null)=>part(b,'box',c,x,y,z,a,h,d,yaw,pitch,roll,p);
const D=(b,c,x,z,a,d,y=.045)=>part(b,'disc',c,x,y,z,a,.012,d);
const crabs=[[-42,27],[-39,34],[-41,43],[-37,48]].map(([x,z],i)=>({id:'beach crab '+i,x:x+BEACH_DX,z:z+BEACH_DZ,r:.34,face:i*1.5,wait:i*.6,walk:0,goal:null}));
export function beachScenery(){const b=batch(),colliders=[],mark=layoutMark(b,colliders);
 for(const [x,z,i] of [[-32,23,0],[-32,42,1],[-36,50,2]]){const palette=['#efb9c9','#a4cce8','#e6b7eb'];part(b,'cylinder','#bd966a',x,.96,z,.065,.96,.065);for(let n=0;n<8;n++){const a=n*Math.PI/4;part(b,'silk',n%2?palette[i]:'#fff5dc',x+Math.sin(a)*.57,1.96,z+Math.cos(a)*.57,.40,.16,.65,a,0,0)}S(b,palette[i],x,2.16,z,.14,.09,.14);B(b,'#f5efe1',x+.65,.29,z,.48,.075,.97,0,-.2);B(b,palette[i],x+.65,.38,z-.47,.43,.05,.38,0,-.5);colliders.push(circle(x,z,.13,2.15,'beach umbrella'),rect(x+.65,z,.48,.97,0,.6,'beach lounger'))}
 for(const [x,z] of [[-33,28],[-35,47]]){const start=scenerySnapshot(b);part(b,'cylinder','#b58a65',x,1.4,z,.16,1.4,.16,0,0,.12);for(let i=0;i<6;i++){const a=i*Math.PI/3;part(b,'silk',i%2?'#82c698':'#a4d7a1',x+Math.sin(a)*.72,2.83,z+Math.cos(a)*.72,.27,.12,1.04,a,0,.15)}S(b,'#b18b65',x,2.63,z,.23,.23,.23);markScenery(b,start,'tree');colliders.push(circle(x,z,.35,3,'palm tree'))}
 shiftLayout(b,colliders,mark,BEACH_DX,BEACH_DZ);for(const q of crabs)colliders.push(circle(q.x,q.z,q.r,.45,q.id));return{b,colliders}}
export const makeBeach=shapes=>crabs.map(q=>({...q,shape:shapes.find(s=>s.name===q.id)}));
export function updateBeach(herd,shapes,player,pet,dt,random=Math.random){for(const a of herd){const blocked=(x,z,r)=>x<Math.max(-43.5+BEACH_DX,coastX(z)+.65)||x>-34.5+BEACH_DX||z<23+BEACH_DZ||z>49+BEACH_DZ||Math.hypot(x-player.x,z-player.z)<r+.6||(pet&&Math.hypot(x-pet.x,z-pet.z)<r+.4)||shapes.some(s=>s!==a.shape&&overlaps(s,x,z,r+.02));if(a.wait>0){a.wait-=dt;a.walk=0;continue}if(!a.goal){for(let i=0;i<12;i++){let x=a.x+(random()-.5)*6,z=a.z+(random()-.5)*9;if(!blocked(x,z,a.r)&&Math.hypot(x-a.x,z-a.z)>1){a.goal={x,z};break}}if(!a.goal){a.wait=1;continue}}const dx=a.goal.x-a.x,dz=a.goal.z-a.z,d=Math.hypot(dx,dz);if(d<.17){a.walk=0;a.goal=null;a.wait=1+random()*3;continue}a.face=angleLerp(a.face,Math.atan2(dx,dz)+Math.PI/2,Math.min(1,dt*5));const step=Math.min(.73*dt,d),m=moveBody(a,dx/d*step,dz/d*step,blocked,a.r);if(a.shape){a.shape.x=a.x;a.shape.z=a.z}advanceAnimalGait(a,m.distance,dt,.35);if(m.distance<step*.15){a.goal=null;a.wait=1}}}
export function drawBeach(b,t,player,state,herd){if(Math.hypot(player.x-BEACH.x,player.z-BEACH.z)>29)return;
 for(const q of BEACH_ITEMS){if(state.ready[q.id]>Date.now())continue;D(b,'#f0c98a',q.x,q.z,.55,.43,.079);const p=group(null,q.x,.15,q.z,.4+q.z);for(let i=0;i<7;i++){let a=(i-3)*.23;S(b,i%2?'#efadab':'#fbd3ba',Math.sin(a)*.21,.12+Math.cos(a)*.08,0,.10,.22,.075,p,-a)}S(b,'#fff2d9',0,.04,.06,.16,.08,.09,p);part(b,'star','#fff0ad',q.x,.64+Math.sin(t*2+q.z)*.08,q.z,.12,.12,.12,t)}
 for(const a of herd){part(b,'shadow',[.31,.21,.14,.20],a.x,.08,a.z,.44,.01,.29);crabModel(b,a,t)}
 for(let i=0;i<5;i++){const a=t*.27+i*1.26,x=-43+BEACH_DX+Math.sin(a)*7,z=36+BEACH_DZ+Math.cos(a)*13,y=4.1+Math.sin(a*2+i)*.65;gullModel(b,x,y,z,Math.atan2(Math.cos(a)*7,-Math.sin(a)*13),t,i)}
}

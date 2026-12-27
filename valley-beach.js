import {batch,part,group,angleLerp} from './valley-engine.js?v=34';
import {circle,rect,overlaps,moveBody} from './valley-physics.js?v=45';
import {BEACH} from './valley-layout.js?v=45';
export const BEACH_ITEMS=[[-37,26],[-40,30],[-36,36],[-41,39],[-37,44],[-42,46]].map(([x,z],i)=>({id:'shell'+i,kind:'shell',name:'Seashell',icon:'🐚',x,z,district:'beach'}));
export const beachContains=(x,z)=>x<-30&&z>19&&z<53;
const S=(b,c,x,y,z,a,h,d,p=null,roll=0)=>part(b,'silk',c,x,y,z,a,h,d,0,0,roll,p);
const B=(b,c,x,y,z,a,h,d,yaw=0,pitch=0,roll=0,p=null)=>part(b,'box',c,x,y,z,a,h,d,yaw,pitch,roll,p);
const D=(b,c,x,z,a,d,y=.045)=>part(b,'disc',c,x,y,z,a,.012,d);
const crabs=[[-42,27],[-39,34],[-41,43],[-37,48]].map(([x,z],i)=>({id:'beach crab '+i,x,z,r:.34,face:i*1.5,wait:i*.6,walk:0,goal:null}));
export function beachScenery(){const b=batch(),colliders=[];
 B(b,'#f6dda5',-42,.035,36,12,.019,16);
 B(b,'#d8f1df',-46.8,.066,36,7.2,.021,16);
 B(b,'#75d2d9',-50,.094,36,6.2,.024,16);
 B(b,'#69bfd7',-60,.105,36,11.4,.025,16);
 colliders.push(rect(-49.5,36,5.4,16.1,0,.13,'ocean water'));
 for(let j=0;j<6;j++){const z=22+j*5.2;D(b,'#fdf5cb',-43.6,z,.55,2.3,.085)}
 for(const [x,z,i] of [[-34,23,0],[-34,42,1],[-40,50,2]]){const palette=['#efb9c9','#a4cce8','#e6b7eb'];part(b,'cylinder','#bd966a',x,1.13,z,.09,1.13,.09);for(let n=0;n<8;n++){const a=n*Math.PI/4;part(b,'silk',n%2?palette[i]:'#fff5dc',x+Math.sin(a)*.57,2.27,z+Math.cos(a)*.57,.43,.21,.72,a,0,0)}S(b,palette[i],x,2.5,z,.19,.12,.19);B(b,'#f5efe1',x+.65,.29,z,.48,.075,.97,0,-.2);B(b,palette[i],x+.65,.38,z-.47,.43,.05,.38,0,-.5);colliders.push(circle(x,z,.13,2.3,'beach umbrella'),rect(x+.65,z,.48,.97,0,.6,'beach lounger'))}
 for(const [x,z] of [[-33,28],[-35,47]]){part(b,'cylinder','#b58a65',x,1.4,z,.16,1.4,.16,0,0,.12);for(let i=0;i<6;i++){const a=i*Math.PI/3;part(b,'silk',i%2?'#82c698':'#a4d7a1',x+Math.sin(a)*.72,2.83,z+Math.cos(a)*.72,.27,.12,1.04,a,0,.15)}S(b,'#b18b65',x,2.63,z,.23,.23,.23);colliders.push(circle(x,z,.35,3,'palm tree'))}
 for(const q of crabs)colliders.push(circle(q.x,q.z,q.r,.45,q.id));return{b,colliders}}
export const makeBeach=shapes=>crabs.map(q=>({...q,shape:shapes.find(s=>s.name===q.id)}));
export function updateBeach(herd,shapes,player,pet,dt,random=Math.random){for(const a of herd){const blocked=(x,z,r)=>x<-43.5||x>-34.5||z<23||z>49||Math.hypot(x-player.x,z-player.z)<r+.6||(pet&&Math.hypot(x-pet.x,z-pet.z)<r+.4)||shapes.some(s=>s!==a.shape&&overlaps(s,x,z,r+.02));if(a.wait>0){a.wait-=dt;a.walk=0;continue}if(!a.goal){for(let i=0;i<12;i++){let x=a.x+(random()-.5)*6,z=a.z+(random()-.5)*9;if(!blocked(x,z,a.r)&&Math.hypot(x-a.x,z-a.z)>1){a.goal={x,z};break}}if(!a.goal){a.wait=1;continue}}const dx=a.goal.x-a.x,dz=a.goal.z-a.z,d=Math.hypot(dx,dz);if(d<.17){a.goal=null;a.wait=1+random()*3;continue}a.face=angleLerp(a.face,Math.atan2(dx,dz)+Math.PI/2,Math.min(1,dt*5));const step=Math.min(.73*dt,d),m=moveBody(a,dx/d*step,dz/d*step,blocked,a.r);if(a.shape){a.shape.x=a.x;a.shape.z=a.z}a.walk=1;if(m.distance<step*.15){a.goal=null;a.wait=1}}}
export function drawBeach(b,t,player,state,herd){if(Math.hypot(player.x-BEACH.x,player.z-BEACH.z)>29)return;
 for(let i=0;i<8;i++){let z=22+i*4.1;D(b,'#e9fff4',-44.9+Math.sin(t*1.2+i*.4)*.34,z,.14,1.6,.116);D(b,'#a8e4e2',-47.2+Math.cos(t*.65+i)*.4,z+.5,.18,1.05,.13)}
 for(const q of BEACH_ITEMS){if(state.ready[q.id]>Date.now())continue;D(b,'#f0c98a',q.x,q.z,.55,.43,.079);const p=group(null,q.x,.15,q.z,.4+q.z);for(let i=0;i<7;i++){let a=(i-3)*.23;S(b,i%2?'#efadab':'#fbd3ba',Math.sin(a)*.21,.12+Math.cos(a)*.08,0,.10,.22,.075,p,-a)}S(b,'#fff2d9',0,.04,.06,.16,.08,.09,p);part(b,'star','#fff0ad',q.x,.64+Math.sin(t*2+q.z)*.08,q.z,.12,.12,.12,t)}
 for(const a of herd){const p=group(null,a.x,0,a.z,a.face);D(b,'#ddb57e',a.x,a.z,.43,.29,.08);const red='#eaa18b',dark='#c86c65';S(b,red,0,.28,0,.31,.23,.24,p);for(let s of [-1,1]){for(let i=0;i<3;i++){let swing=Math.sin(t*9+i)*.06*a.walk;S(b,dark,s*(.27+i*.04),.13,-.14+i*.14+swing,.15,.065,.07,p,s*.3)}S(b,red,s*.34,.29,.22,.17,.12,.105,p);S(b,red,s*.43,.38,.29,.145,.15,.11,p);S(b,'#fff5e6',s*.13,.49,.13,.08,.12,.08,p);S(b,'#493a45',s*.13,.51,.195,.045,.067,.035,p);S(b,'#fff',s*.13-.014,.54,.225,.018,.02,.009,p)}}
 for(let i=0;i<5;i++){let a=t*.27+i*1.26,x=-43+Math.sin(a)*7,z=36+Math.cos(a)*13,y=4.1+Math.sin(a*2+i)*.65,p=group(null,x,y,z,Math.atan2(Math.cos(a)*7,-Math.sin(a)*13));S(b,'#fffaf0',0,0,0,.18,.14,.38,p);S(b,'#fff9ef',0,.10,.26,.15,.15,.17,p);S(b,'#efc077',0,.08,.43,.07,.05,.13,p);for(let s of [-1,1]){const wing=group(p,s*.12,.03,-.02,0,0,s*(.12+Math.sin(t*5+i)*.6));S(b,'#e6edf0',s*.38,0,-.07,.41,.055,.19,wing);S(b,'#a8b5be',s*.64,0,-.13,.19,.044,.12,wing);S(b,'#474654',s*.095,.16,.35,.032,.04,.025,p)}}}

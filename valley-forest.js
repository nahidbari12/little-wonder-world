import {FOREST_SHIFT,FOREST,layoutMark,shiftLayout} from './valley-layout.js?v=51';
import {BEACH_ITEMS} from './valley-beach.js?v=51';
import {batch,part,group,angleLerp} from './valley-engine.js?v=51';
import {circle,overlaps,moveBody} from './valley-physics.js?v=51';
import {tree,flowers,petModel} from './valley-art.js?v=51';
export const FOREST_KEY='wonder-valley-forest-v1';
export const FOREST_ITEMS=[
 {id:'wood1',kind:'wood',name:'Wood',icon:'🪵',x:-5,z:-34},
 {id:'wood2',kind:'wood',name:'Wood',icon:'🪵',x:8,z:-42},
 {id:'wood3',kind:'wood',name:'Wood',icon:'🪵',x:-10,z:-44},
 {id:'acorn1',kind:'acorn',name:'Acorns',icon:'🌰',x:5,z:-35},
 {id:'acorn2',kind:'acorn',name:'Acorns',icon:'🌰',x:-6,z:-40},
 {id:'acorn3',kind:'acorn',name:'Acorns',icon:'🌰',x:11,z:-36},
 {id:'pine1',kind:'pinecone',name:'Pinecones',icon:'🌲',x:6,z:-47},
 {id:'pine2',kind:'pinecone',name:'Pinecones',icon:'🌲',x:-12,z:-38}
].map(q=>({...q,z:q.z+FOREST_SHIFT})).concat(BEACH_ITEMS);
export const FOREST_REGROW=24000;
export const normalizeForest=(raw={})=>({materials:Object.fromEntries(['wood','acorn','pinecone','shell'].map(k=>[k,Math.max(0,Math.min(9999,Math.floor(Number(raw?.materials?.[k])||0)))])),ready:Object.fromEntries(FOREST_ITEMS.map(q=>[q.id,Math.max(0,Math.min(Date.now()+FOREST_REGROW,Number(raw?.ready?.[q.id])||0))]))});
export function gatherForest(state,id,now=Date.now()){const q=FOREST_ITEMS.find(q=>q.id===id);if(!q||state.ready[id]>now)return false;state.materials[q.kind]=Math.min(9999,state.materials[q.kind]+1);state.ready[id]=now+FOREST_REGROW;return true}
const critters=[
 {kind:'rabbit',x:-3,z:-36,r:.4},{kind:'rabbit',x:3,z:-43,r:.4},{kind:'rabbit',x:-10.1,z:-42,r:.4},
 {kind:'squirrel',x:8,z:-36,r:.34},{kind:'squirrel',x:-8,z:-46,r:.34},{kind:'squirrel',x:11,z:-46,r:.34},
 {kind:'deer',x:-8,z:-34,r:.68},{kind:'deer',x:10,z:-40,r:.68}
].map((q,i)=>({...q,z:q.z+FOREST_SHIFT,id:'woodland '+q.kind+' '+i}));
const B=(b,c,x,y,z,a,h,d,yaw=0,pitch=0,roll=0,p=null)=>part(b,'box',c,x,y,z,a,h,d,yaw,pitch,roll,p);
const S=(b,c,x,y,z,a,h,d,p=null,roll=0)=>part(b,'silk',c,x,y,z,a,h,d,0,0,roll,p);
const D=(b,c,x,z,a,d,y=.025)=>part(b,'disc',c,x,y,z,a,.012,d);
export function forestScenery(){
 const b=batch(),colliders=[],mark=layoutMark(b,colliders);
 // Mossy clearings and a branching gravel trail, with the trees set well back.
 D(b,'#a0d2a0',0,-39,15,12,.014);D(b,'#cbe2ad',0,-38,5.2,4.05,.024);
 B(b,'#eed5a3',0,.036,-38,1.35,.012,8.7);
 B(b,'#eed5a3',0,.038,-38,12,.012,1.03);
 for(const x of [-12,-7,7,12])D(b,'#e9d1a3',x,-38,1.15,1.1,.046);
 let seed=637;const rng=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 const reserved=[...FOREST_ITEMS.filter(q=>!q.district).map(q=>({...q,z:q.z-FOREST_SHIFT})),...critters.map(q=>({...q,z:q.z-FOREST_SHIFT})),{x:0,z:-38},{x:0,z:-42},{x:-6,z:-38},{x:7,z:-39},{x:0,z:-45}];
 for(let row=0;row<5;row++)for(let col=0;col<8;col++){const x=-15+col*4.25+(rng()-.5)*1.3,z=-30-row*4.8+(rng()-.5)*1.3;if(Math.abs(x)<2.3||Math.abs(z+38)<2.1||reserved.some(q=>Math.hypot(x-q.x,z-q.z)<2.1))continue;const size=1.15+rng()*.65;tree(b,x,z,size,col%5===0?1:col%3===0?2:0);colliders.push(circle(x,z,.7*size,3.3*size,'forest tree'));flowers(b,x+.9,z+.75,.85,col);for(let j=0;j<2;j++){S(b,'#f6c1b2',x+.9+j*.4,.22,z-.8,.20,.15,.20);S(b,'#fff0cd',x+.9+j*.4,.1,z-.8,.07,.1,.07)}}
 for(const [x,z] of [[-4,-32],[5,-32],[-13,-47],[13,-49]]){D(b,'#d6e5b1',x,z,1.1,.75);S(b,'#a5b9a2',x,.19,z,.52,.26,.42);flowers(b,x+.6,z,.82,2);colliders.push(circle(x,z,.48,.45,'forest rock'))}
 shiftLayout(b,colliders,mark,0,FOREST_SHIFT);for(const q of critters)colliders.push(circle(q.x,q.z,q.r,1.4,q.id));
 return{b,colliders}
}
export const makeWoodland=shapes=>critters.map((q,i)=>({...q,face:i*.7,walk:0,wait:.6+i*.31,goal:null,shape:shapes.find(s=>s.name===q.id)}));
export function updateWoodland(herd,shapes,player,pet,dt,random=Math.random){
 for(const a of herd){const blocked=(x,z,r)=>Math.abs(x)>14.8-r||z<-50+FOREST_SHIFT+r||z>-31+FOREST_SHIFT-r||Math.hypot(x-player.x,z-player.z)<r+.6||(pet&&Math.hypot(x-pet.x,z-pet.z)<r+.4)||shapes.some(s=>s!==a.shape&&overlaps(s,x,z,r+.02));
  if(a.wait>0){a.wait-=dt;a.walk=Math.max(0,a.walk-dt*3);continue}
  if(!a.goal){for(let i=0;i<15;i++){const x=a.x+(random()-.5)*10,z=a.z+(random()-.5)*7;if(!blocked(x,z,a.r)&&Math.hypot(x-a.x,z-a.z)>1){a.goal={x,z};break}}if(!a.goal){a.wait=.8;continue}}
  const dx=a.goal.x-a.x,dz=a.goal.z-a.z,d=Math.hypot(dx,dz);if(d<.15){a.goal=null;a.wait=.8+random()*3;continue}
  a.face=angleLerp(a.face,Math.atan2(dx,dz),Math.min(1,dt*4));const step=Math.min(d,dt*(a.kind==='deer'?.65:.85));const m=moveBody(a,dx/d*step,dz/d*step,blocked,a.r);if(a.shape){a.shape.x=a.x;a.shape.z=a.z}a.walk=Math.min(1,a.walk+dt*3);if(m.distance<step*.2){a.goal=null;a.wait=.5+random()*1.7}
 }
}
function eyes(b,p,y,z,r){for(let s of [-1,1]){S(b,'#fff9e8',s*r,y,z,.095,.12,.06,p);S(b,'#4b3533',s*r,y,z+.05,.065,.085,.035,p);S(b,'#fff',s*r-.016,y+.035,z+.077,.023,.025,.012,p)}}
function woodlandAnimal(b,a,t){
 const bounce=Math.abs(Math.sin(t*7))*a.walk*(a.kind==='rabbit'?.12:.045);D(b,[.25,.39,.24,.14],a.x,a.z,a.r,a.r*.7,.065);
 if(a.kind==='rabbit'){petModel(b,a.x,bounce,a.z,a.face,{animal:2,style:5},t,a.walk,0,0);return}
 const p=group(null,a.x,bounce,a.z,a.face),deer=a.kind==='deer',col=deer?'#c99d76':'#c68b63',cream='#f7e1bd';
 if(deer){
  S(b,col,0,.65,-.14,.38,.33,.57,p);S(b,cream,0,.55,.15,.31,.22,.29,p);
  for(const side of [-1,1])for(const z of [-.38,.29]){let k=Math.sin(t*7+side+z*5)*a.walk*.10;S(b,col,side*.23,.29,z+k,.10,.28,.10,p);S(b,'#90664f',side*.23,.083,z+k,.107,.075,.12,p)}
  S(b,col,0,1.00,.31,.22,.36,.24,p);S(b,col,0,1.26,.47,.30,.30,.29,p);S(b,cream,0,1.12,.69,.20,.13,.12,p);
  for(const s of [-1,1]){S(b,col,s*.29,1.49,.42,.16,.25,.10,p,-s*.65);S(b,'#efbcab',s*.29,1.50,.49,.08,.15,.04,p,-s*.65);for(let j=0;j<3;j++)S(b,'#f9e7ca',s*.31,.75+(j%2)*.09,-.35+j*.22,.055,.05,.035,p)}
  eyes(b,p,1.32,.72,.13);S(b,'#704b40',0,1.16,.79,.065,.05,.046,p);S(b,cream,0,.74,-.65,.13,.17,.12,p);
 }else{
  S(b,col,0,.43,-.05,.26,.34,.32,p);S(b,cream,0,.39,.19,.18,.24,.14,p);
  const tail=group(p,0,.35,-.27,Math.sin(t*2)*.16,0,Math.sin(t*2)*.1);S(b,'#b57950',0,.28,-.14,.23,.40,.24,tail);S(b,'#d7a374',0,.48,-.20,.21,.32,.21,tail);
  for(const s of [-1,1]){S(b,col,s*.17,.12,.1+Math.sin(t*7+s)*a.walk*.09,.11,.12,.15,p);S(b,col,s*.19,.47,.15,.10,.19,.10,p);S(b,col,s*.20,.99,.04,.10,.17,.085,p);S(b,'#efb8a9',s*.20,.99,.10,.055,.08,.04,p)}
  S(b,col,0,.79,.15,.30,.29,.27,p);S(b,cream,0,.67,.33,.23,.14,.12,p);eyes(b,p,.82,.38,.12);S(b,'#825744',0,.70,.46,.053,.045,.042,p);
 }
}
export function drawForest(b,t,player,state,herd){if(Math.hypot(player.x-FOREST.x,player.z-FOREST.z)>30)return;for(const q of FOREST_ITEMS){if(q.district==='beach'||state.ready[q.id]>Date.now())continue;D(b,'#e8dda6',q.x,q.z,.52,.40,.064);if(q.kind==='wood'){for(let j=0;j<3;j++){part(b,'cylinder','#b88658',q.x+(j-1)*.19,.18+(j===1?.10:0),q.z,.12,.28,.12,0,Math.PI/2);S(b,'#e6c393',q.x+(j-1)*.19,.18+(j===1?.10:0),q.z+.28,.10,.10,.025)}}else for(let j=0;j<4;j++){let x=q.x+Math.sin(j*2.4)*.23,z=q.z+Math.cos(j*2.4)*.18;S(b,q.kind==='acorn'?'#b57f52':'#967350',x,.16,z,.10,.13,.10);S(b,'#d4ae78',x,.23,z,.11,.065,.11)}part(b,'star','#ffe7a1',q.x,.65+Math.sin(t*2+q.x)*.08,q.z,.12,.12,.12,t)}
 for(const a of herd)if(Math.hypot(a.x-player.x,a.z-player.z)<23)woodlandAnimal(b,a,t);
}

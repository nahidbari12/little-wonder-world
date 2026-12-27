import {FARM_DZ,layoutMark,shiftLayout} from './valley-layout.js?v=45';
import {batch,part,group,angleLerp} from './valley-engine.js?v=34';
import {circle,rect,overlaps,moveBody} from './valley-physics.js?v=45';
export const FARM_KEY='wonder-valley-farm-v1';
export const FARM={id:'farm',name:'Sunnybrook Farm',icon:'🌾',x:5,z:27.5+FARM_DZ,color:'#f5dfad'};
export const FARM_BOUNDS={minX:-9,maxX:19,minZ:21+FARM_DZ,maxZ:33+FARM_DZ};
export const RIDING={x:-12.0,z:27.5+FARM_DZ,tx:-10.8,tz:27.5+FARM_DZ};
export const BARN={x:-5.6,z:24.5+FARM_DZ,tx:-5.6,tz:28.3+FARM_DZ};
export const PIG_PEN={x:14.1,z:29.5+FARM_DZ,rx:4.1,rz:3.25,gateZ:26.25+FARM_DZ};
export const FARM_CROPS=[
 {id:'wheat',name:'Wheat',icon:'🌾',x:-1.8,z:21.9+FARM_DZ,color:'#e8bb60'},
 {id:'carrot',name:'Carrots',icon:'🥕',x:.6,z:21.9+FARM_DZ,color:'#ef9a48'},
 {id:'corn',name:'Corn',icon:'🌽',x:7.3,z:21.9+FARM_DZ,color:'#f4ce61'},
 {id:'berry',name:'Strawberries',icon:'🍓',x:13.5,z:21.9+FARM_DZ,color:'#e98596'}];
export const FARM_REGROW=18000;
export function harvestFarmCrop(farm,id,now=Date.now()){if(!FARM_CROPS.some(c=>c.id===id)||farm.cropAt[id]>now)return false;farm.materials[id]=Math.min(9999,farm.materials[id]+1);farm.cropAt[id]=now+FARM_REGROW;return true}
export const DUCK_POND={x:-.3,z:29.5+FARM_DZ,rx:3.4,rz:2.45};
export const farmContains=(x,z)=>x>-16&&x<FARM_BOUNDS.maxX+1&&z>FARM_BOUNDS.minZ-1&&z<FARM_BOUNDS.maxZ+1;
export function animalBounds(a,x,z,r=a.r){
 if(a.id==='duck')return ((x-DUCK_POND.x)/(DUCK_POND.rx-r))**2+((z-DUCK_POND.z)/(DUCK_POND.rz-r))**2<=1;
 if(a.id==='pig')return Math.abs(x-PIG_PEN.x)<PIG_PEN.rx-r-.15&&Math.abs(z-PIG_PEN.z)<PIG_PEN.rz-r-.15;
 return x>=FARM_BOUNDS.minX+r&&x<=FARM_BOUNDS.maxX-r&&z>=FARM_BOUNDS.minZ+r&&z<=FARM_BOUNDS.maxZ-r&&((x-DUCK_POND.x)/(DUCK_POND.rx+r))**2+((z-DUCK_POND.z)/(DUCK_POND.rz+r))**2>1&&!(Math.abs(x-PIG_PEN.x)<PIG_PEN.rx+r&&Math.abs(z-PIG_PEN.z)<PIG_PEN.rz+r);
}
export const ANIMALS=[
 {id:'chicken',name:'Pip the chicken',species:'Chicken',icon:'🐤',x:3.7,z:23.5,az:24.9,r:.55,food:'Seeds',foodIcon:'🌾',sound:'Cluck cluck!',color:'#f8d879'},
 {id:'duck',name:'Daisy the duck',species:'Duck',icon:'🦆',x:-.3,z:29.1,az:30.5,r:.58,food:'Peas',foodIcon:'🫛',sound:'Quack quack!',color:'#fff0c8'},
 {id:'sheep',name:'Cloud the sheep',species:'Sheep',icon:'🐑',x:10.1,z:23.3,az:24.7,r:.75,food:'Hay',foodIcon:'🌾',sound:'Baa baa!',color:'#fff0df'},
 {id:'cow',name:'Moo the cow',species:'Cow',icon:'🐄',x:5.1,z:31.1,az:29.5,r:.85,food:'Grass',foodIcon:'🌿',sound:'Moo moo!',color:'#f5e8df'},
 {id:'pig',name:'Rosie the pig',species:'Pig',icon:'🐷',x:13.3,z:29.4,az:28.0,r:.72,food:'Apple',foodIcon:'🍎',sound:'Oink oink!',color:'#f6b5c5'},
 {id:'pony',name:'Honey the horse',species:'Horse',icon:'🐴',x:-6.6,z:31,az:29.5,r:.86,food:'Carrot',foodIcon:'🥕',sound:'Neigh!',color:'#deb18b'}
].map(q=>({...q,z:q.z+FARM_DZ,az:q.az+FARM_DZ}));
// Three chickens and ducks, and two of each larger animal. Each individual
// has a collision body and an accessible interaction spot.
export const HERD=ANIMALS.flatMap((q,i)=>[0,...(i<2?[-1.45,1.45]:[1.9])].map((offset,n)=>({...q,member:q.id+'-'+n,x:q.x+offset,z:q.z+(n===2?.16:0),az:q.az+(n===2?.12:0),speciesIndex:i,memberIndex:n})));
// Local-only roaming state; no save migration necessary. The bodies are the
// same mutable shape objects used by player collision, not ghost obstacles.
export function makeFarmHerd(shapes){
 return HERD.map((q,i)=>({...q,face:((i*1.7)%6.28),walk:0,grazing:0,wait:.2+(i%5)*.38,goal:null,shape:shapes.find(s=>s.name==='farm '+q.member)}))
}
export function updateFarmHerd(herd,shapes,player,pet,dt,paused=false,random=Math.random){

 for(const a of herd){
  const blocked=(x,z,r)=>!animalBounds(a,x,z,r)||Math.hypot(x-player.x,z-player.z)<r+.55||(pet&&Math.hypot(x-pet.x,z-pet.z)<r+.35)||shapes.some(s=>s!==a.shape&&overlaps(s,x,z,r+.04));
  a.az=a.z+(a.z<28.6+FARM_DZ?1:-1)*(a.r+.68);
  if(paused){a.walk=0;continue}
  if(a.wait>0){a.wait-=dt;a.walk=Math.max(0,a.walk-dt*4);a.grazing=Math.min(1,a.grazing+dt*.8);continue}
  if(!a.goal){for(let n=0;n<12;n++){const x=a.x+(random()-.5)*8,z=a.z+(random()-.5)*6;if(!blocked(x,z,a.r)&&Math.hypot(x-a.x,z-a.z)>1){a.goal={x,z};break}}if(!a.goal){a.wait=1+random()*2;continue}}
  const dx=a.goal.x-a.x,dz=a.goal.z-a.z,d=Math.hypot(dx,dz);
  if(d<.18){a.goal=null;a.wait=1.2+random()*3.5;continue}
  a.face=angleLerp(a.face,Math.atan2(dx,dz),Math.min(1,dt*3.4));const step=Math.min(d,dt*(a.speciesIndex<2?.65:.46));
  const result=moveBody(a,dx/d*step,dz/d*step,blocked,a.r);
  if(a.shape){a.shape.x=a.x;a.shape.z=a.z}
  a.grazing=Math.max(0,a.grazing-dt*2);a.walk=Math.min(1,a.walk+dt*2);
  if(result.distance<step*.2){a.goal=null;a.wait=.5+random()*1.8}
 }
}
export function normalizeFarm(raw={}){return {materials:Object.fromEntries(FARM_CROPS.map(c=>[c.id,Math.max(0,Math.min(9999,Math.floor(Number(raw?.materials?.[c.id])||0)))])),cropAt:Object.fromEntries(FARM_CROPS.map(c=>[c.id,Math.max(0,Math.min(Date.now()+FARM_REGROW,Number(raw?.cropAt?.[c.id])||0))])),friends:ANIMALS.filter(q=>raw?.friends?.includes?.(q.id)).map(q=>q.id),fed:Object.fromEntries(ANIMALS.map(q=>[q.id,Math.max(0,Math.min(9999,Math.floor(Number(raw?.fed?.[q.id])||0)))]))}}
export function feedAnimal(farm,id){if(!ANIMALS.some(q=>q.id===id))return false;farm.fed[id]=Math.min(9999,farm.fed[id]+1);const first=!farm.friends.includes(id);if(first)farm.friends.push(id);return first}
const S=(b,p,c,x,y,z,a,d,e,yaw=0,pitch=0,roll=0)=>part(b,'silk',c,x,y,z,a,d,e,yaw,pitch,roll,p);
const B=(b,p,c,x,y,z,a,d,e,yaw=0)=>part(b,'box',c,x,y,z,a,d,e,yaw,0,0,p);
const C=(b,p,c,x,y,z,a,d,e=a)=>part(b,'cylinder',c,x,y,z,a,d,e,0,0,0,p);
const D=(b,c,x,z,rx,rz,y=.065)=>part(b,'disc',c,x,y,z,rx,.01,rz);
function hay(b,x,z,colliders=null){B(b,null,'#e8be68',x,.29,z,.47,.29,.36);for(let dx of [-.32,.32])B(b,null,'#b99450',x+dx,.30,z,.035,.30,.37);for(let j=0;j<5;j++)B(b,null,'#f3d184',x,.09+j*.10,z+.365,.43,.017,.012);if(colliders)colliders.push(rect(x,z,.48,.38,0,.62,'hay bale'))}
export function farmScenery(){
 const b=batch(),colliders=[],mark=layoutMark(b,colliders);
 const fence=(x,z,half,yaw=0,name='farm fence')=>{B(b,null,'#fff1d7',x,.67,z,half,.085,.075,yaw);B(b,null,'#d1a578',x,.32,z,half,.075,.075,yaw);const n=Math.max(1,Math.ceil(half/1.25));for(let i=0;i<=n;i++){const d=-half+i*2*half/n,px=x+Math.cos(yaw)*d,pz=z-Math.sin(yaw)*d;B(b,null,'#e8c89e',px,.45,pz,.09,.45,.09);S(b,null,'#fff1d7',px,.92,pz,.105,.075,.105)}colliders.push(rect(x,z,half,.10,yaw,1,name))};
 // Large green paddock, broad entrance and paths.
 B(b,null,'#c5e4a1',5,.027,27,14,.025,6);B(b,null,'#f1d9a5',5,.059,27.5,4.5,.012,.86);B(b,null,'#f1d9a5',5,.055,23.7,.95,.012,3.8);
 for(let x of [-5.5,14])fence(x,21,3.5*(x<0?1:1.45));
 for(let x of [-5.5,2,10,16.5])fence(x,33,x===16.5?2.5:3.5);
 fence(19,27,6,Math.PI/2);fence(-9,23.4,2.4,Math.PI/2);fence(-9,30.65,2.35,Math.PI/2);
 // Sandy horse riding ring, open gate on the farm side.
 B(b,null,'#e9ca95',-12, .035,28,3, .025,4.6);D(b,'#f2d7a1',-12,28,2.6,4.2,.067);
 fence(-15,28,4.7,Math.PI/2,'riding fence');fence(-12,23.3,3,0,'riding fence');fence(-12,32.7,3,0,'riding fence');
 for(const z of [25.1,30.9]){B(b,null,'#bca3db',-12,.13,z,1.1,.10,.09);for(const side of [-1,1])B(b,null,'#fff1d6',-12+side*1.1,.25,z,.065,.25,.09)}
 
 // Red board-and-batten barn, charcoal shingled gable, cream trim and open doors.
 const x=BARN.x,z=BARN.z-FARM_DZ;const g=group(null,x,0,z);
 B(b,g,'#bb4148',0,1.65,0,2.65,1.65,2.45);
 for(let k=-12;k<=12;k++){const xx=k*.205;if(Math.abs(xx)>1.07)B(b,g,'#d45957',xx,1.63,2.465,.025,1.61,.025);B(b,g,'#d65b59',xx,1.63,-2.465,.025,1.61,.025)}
 for(let k=-11;k<=11;k++)for(const side of [-1,1])B(b,g,'#d65b59',side*2.665,1.63,k*.21,.025,1.61,.025);
 part(b,'roof','#593f43',x,4.02,z,2.9,.78,2.72);
 for(const side of [-1,1]){B(b,g,'#fff0d8',side*2.65,1.65,2.5,.09,1.65,.07);B(b,g,'#fff0d8',side*2.65,3.29,0,.07,.075,2.62);B(b,g,'#f9e6ce',side*1.12,1.12,2.51,.085,1.12,.07);B(b,g,'#f9e6ce',side*1.78,2.05,2.51,.43,.51,.07);B(b,g,'#a8d7df',side*1.78,2.05,2.60,.35,.43,.03);B(b,g,'#fff3dc',side*1.78,2.05,2.64,.035,.43,.025);B(b,g,'#fff3dc',side*1.78,2.05,2.64,.35,.035,.025);
 // Classic X-braced open doors, folded against the red facade.
 B(b,g,'#a83b41',side*1.76,.84,2.57,.54,.82,.075);for(const yy of [.1,1.58])B(b,g,'#fff0d6',side*1.76,yy,2.66,.55,.055,.035);for(const roll of [-.60,.60])part(b,'box','#fff0d6',side*1.76,.84,2.66,.055,.88,.035,0,0,roll,g)}
 B(b,g,'#65433b',0,1.06,2.49,1.04,1.06,.05);B(b,g,'#fff0d6',0,2.19,2.56,1.18,.10,.065);B(b,g,'#fff0d6',0,3.17,2.50,.58,.42,.09);B(b,g,'#8d5450',0,3.17,2.60,.46,.31,.035);part(b,'star','#f2d6a1',x,3.18,z+2.65,.23,.23,.045);
 B(b,g,'#d4ae7e',0,.075,2.87,1.21,.07,.43);colliders.push(rect(x,z,2.7,2.54,0,4.9,'red barn'));
 hay(b,-8,28.7,colliders);hay(b,-2.3,25.7,colliders);
 // Shallow duck pond: smooth turquoise water, stones, reeds and lily pads.
 const p={...DUCK_POND,z:DUCK_POND.z-FARM_DZ};D(b,'#e5d4a9',p.x,p.z,p.rx+.35,p.rz+.35,.067);D(b,'#71b8c5',p.x,p.z,p.rx,p.rz,.073);D(b,'#9bdad6',p.x,p.z,p.rx*.91,p.rz*.88,.08);
 for(let i=0;i<10;i++){let a=i*2.4,xx=p.x+Math.cos(a)*(p.rx+.04),zz=p.z+Math.sin(a)*(p.rz+.04);S(b,null,'#c6bfa5',xx,.12,zz,.18,.12,.14);if(i%2===0)for(let j=0;j<3;j++)S(b,null,'#79ac78',xx+(j-1)*.12,.31,zz,.045,.30,.07,0,0,(j-1)*.17)}
 for(const [xx,zz] of [[-2.3,30.3],[1.6,28.8]]){D(b,'#78bb84',xx,zz,.36,.26,.093);S(b,null,'#eda9c7',xx,.15,zz,.13,.08,.13)}
 // Muddy fenced pig yard. The north gate is a genuine 2.5-unit opening.
 const m={...PIG_PEN,z:PIG_PEN.z-FARM_DZ,gateZ:PIG_PEN.gateZ-FARM_DZ};D(b,'#bc926d',m.x,m.z,m.rx-.18,m.rz-.18,.069);D(b,'#a77959',m.x+.35,m.z+.2,3.0,2.14,.076);
 for(let i=0;i<8;i++){const a=i*2.4;D(b,i%2?'#c79b76':'#b38a65',m.x+Math.cos(a)*2.2,m.z+Math.sin(a)*1.5,.68,.30,.084)}
 fence(m.x,m.z+m.rz,m.rx,0,'pig fence');for(const side of [-1,1]){fence(m.x+side*m.rx,m.z,m.rz,Math.PI/2,'pig fence');fence(m.x+side*(m.rx+1.25)/2,m.gateZ,(m.rx-1.25)/2,0,'pig fence');B(b,null,'#fff0d6',m.x+side*1.25,.68,m.gateZ,.13,.68,.13)}
 B(b,null,'#b98b61',m.x,.06,m.gateZ,1.20,.025,.35);
 for(const [xx,zz] of [[8.4,32.3],[18,24],[-8,31.7]])hay(b,xx,zz,colliders);
 for(const c of FARM_CROPS.map(q=>({...q,z:q.z-FARM_DZ}))){B(b,null,'#b88e67',c.x,.07,c.z,.92,.07,.68);B(b,null,'#8f6b50',c.x,.151,c.z,.84,.025,.60);for(const side of [-1,1]){B(b,null,'#e6bd8a',c.x+side*.89,.16,c.z,.05,.14,.68);B(b,null,'#e6bd8a',c.x,.16,c.z+side*.65,.92,.14,.05)}colliders.push(rect(c.x,c.z,.93,.69,0,.30,'farm crop bed'))}
 for(const q of HERD)colliders.push(circle(q.x,q.z-FARM_DZ,q.r,1.4,'farm '+q.member));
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
function eyes(b,p,y,z,spread,t,s=1){let blink=Math.sin(t*1.53)>.985?.15:1;for(const side of [-1,1]){S(b,p,'#fff9ed',side*spread,y,z,.14*s,.17*s*blink,.072*s);S(b,p,'#5b3c35',side*spread,y,z+.052*s,.10*s,.12*s*blink,.047*s);S(b,p,'#28222a',side*spread,y,z+.083*s,.064*s,.087*s*blink,.025*s);S(b,p,'#fff',side*spread-.03*s,y+.045*s*blink,z+.105*s,.025*s,.028*s*blink,.012*s);S(b,p,'#f5aeb1',side*spread*1.38,y-.17*s,z-.04,.085*s,.043*s,.028*s)}}
export function drawFarm(b,t,player,happy={},herd=HERD,farm=null){
 if(farm&&Math.hypot(player.x-FARM.x,player.z-FARM.z)<28){for(const c of FARM_CROPS){const g=Math.min(1,Math.max(.15,1-(farm.cropAt[c.id]-Date.now())/FARM_REGROW));for(let j=0;j<6;j++){const xx=c.x+(j%3-1)*.50,zz=c.z+(j<3?-.29:.29),h=.18+.40*g;if(c.id==='carrot'){S(b,null,c.color,xx,.23,zz,.085*g,.08*g,.085*g)}else C(b,null,'#83b76b',xx,.18+h*.45,zz,.025,h*.45);for(const side of [-1,1])S(b,null,'#7db66e',xx+side*.08*g,.23+h*.43,zz,.11*g,.035,.045,0,0,side*.4);if(c.id==='wheat'||c.id==='corn')S(b,null,c.color,xx,.21+h,zz,.065*g,.16*g,.065*g,0,0,Math.sin(t+j)*.10);if(c.id==='berry')for(let k=0;k<2;k++)S(b,null,c.color,xx+(k-.5)*.09,.25+h*.5,zz,.062*g,.07*g,.062*g)}}}

 for(const a of herd){const i=a.speciesIndex;const tick=t+a.memberIndex*.71;if(Math.hypot(player.x-a.x,player.z-a.z)>20)continue;const yaw=a.face??Math.atan2(player.x-a.x,player.z-a.z);const opt=Math.max(happy[a.member]||0,happy[a.id]||0)>performance.now(),bounce=opt?Math.abs(Math.sin(t*6))*.07:Math.abs(Math.sin(tick*6))*(a.walk||0)*.035,base=group(null,a.x,bounce-(i===1?.16:0),a.z,yaw,0,Math.sin(tick*1.8+i)*.018);part(b,'shadow',[.2,.4,.23,.15],a.x,i===1?.094:.073,a.z,a.r,.01,a.r*.8);if(i===1){for(let j=0;j<2;j++)D(b,'#b6e6dc',a.x-Math.sin(yaw)*(.55+j*.26),a.z-Math.cos(yaw)*(.55+j*.26),.22+j*.07,.10,.10)}
 const bird=i<2,head=group(base,0,0,0,0,Math.sin(tick*1.7+i)*.035+(a.grazing||0)*.11);if(bird){const col=i===0?(a.memberIndex===1?'#ffe9a4':'#f6d77a'):(a.memberIndex===1?'#ffdfa1':'#fff5db');S(b,base,col,0,.43,-.11,.40,.38,.54);S(b,head,col,0,.93,.24,.37,.39,.35);for(let side of [-1,1]){S(b,base,col,side*.34,.46,-.15,.115,.22,.32,0,0,side*(.2+Math.sin(t*2)*.12));S(b,base,'#edaa59',side*.16,.09+Math.max(0,Math.sin(tick*7+side*1.6))*(a.walk||0)*.08,.14+Math.sin(tick*7+side*1.6)*(a.walk||0)*.13,.13,.075,.22)}S(b,head,'#e9a14f',0,.79,.56,i===1?.21:.13,.085,.16);eyes(b,head,1.01,.52,.16,tick+i,.73);if(i===0){for(let j=0;j<3;j++)S(b,head,'#efad58',0,1.30-j*.035,-.05+j*.095,.075,.12,.075)}else S(b,base,col,0,.53,-.55,.23,.19,.19);continue}
 const col=i===2?(a.memberIndex?'#e5e0d3':'#f7ead8'):i===3?'#fff3e3':i===4?(a.memberIndex?'#f7b8c5':'#ec9fb5'):(a.memberIndex?'#aa7756':'#c68b61'),dark=i===3?'#584a4b':i===5?'#8e5d46':'#ac7e78';const h=i===5?1.18:.88;S(b,base,col,0,.61,-.21,.52,.47,.69);
 for(const side of [-1,1])for(const z of [-.48,.27]){const stride=Math.sin(tick*6+side*(z<0?1.6:-1.6))*(a.walk||0)*.15;S(b,base,col,side*.31,.28,z+stride,.16,.28,.17);S(b,base,dark,side*.31,.10,z+.04+stride,.163,.095,.18)}
 if(i===2){for(let n=0;n<13;n++){const ang=n*2.4;S(b,base,'#fff4df',Math.cos(ang)*.38,.69+Math.sin(n*1.7)*.17,-.22+Math.sin(ang)*.49,.26,.26,.27)}}
 if(i===3){S(b,base,dark,-.39,.69,-.32,.145,.30,.36);S(b,base,dark,.34,.69,.12,.20,.25,.20)}
 if(i===4){for(let j=0;j<3;j++)S(b,base,'#bd8c76',Math.cos(j*2.4)*.38,.45+(j%2)*.11,-.32+Math.sin(j*2.4)*.32,.12,.075,.10)}const headY=h+.15;S(b,head,col,0,headY,.44,.43,.42,.39);for(const side of [-1,1]){S(b,head,col,side*.37,headY+.14,.32,.18,.25,.12,0,0,-side*(i===2?1.10:.5));S(b,head,'#efb4b4',side*.38,headY+.16,.405,.092,.15,.048,0,0,-side*.5)}
 if(i===3){for(const side of [-1,1])S(b,head,'#e4c59c',side*.25,headY+.36,.39,.083,.15,.085,0,0,-side*.24)}
 if(i===5){for(let k=0;k<5;k++)S(b,head,'#f1cc8f',Math.sin(k*.6)*.11,headY+.36-k*.08,.43,.15,.18,.14);S(b,base,'#e5bd86',0,.48,-.87,.16,.39,.16,0,.2,Math.sin(t*2)*.19)}
 if(i===2)for(let k=0;k<5;k++)S(b,head,'#fff4e5',Math.cos(k*1.4)*.21,headY+.31,Math.sin(k*1.4)*.21+.39,.16,.16,.15);
 const muzzle=i===2?'#e1baa8':i===3?'#eeb3bb':i===4?'#f6bac9':'#e7b990';S(b,head,muzzle,0,headY-.16,.77,i===4?.25:.29,.17,.16);for(const side of [-1,1])S(b,head,'#a47471',side*.085,headY-.13,.91,.033,.039,.017);eyes(b,head,headY+.08,.746,.19,tick+i,.82);
 if(opt){S(b,null,'#f9bdd0',a.x,headY+.8+Math.sin(t*3)*.08,a.z,.10,.10,.10)}
 }
}

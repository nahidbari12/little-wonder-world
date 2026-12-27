import {batch,part,group} from './valley-engine.js?v=34';
import {circle,rect} from './valley-physics.js?v=34';
export const FARM_KEY='wonder-valley-farm-v1';
export const FARM={id:'farm',name:'Sunnybrook Farm',icon:'🌾',x:5,z:28.5,color:'#f5dfad'};
export const ANIMALS=[
 {id:'chicken',name:'Pip the chicken',species:'Chicken',icon:'🐤',x:0,z:26.3,az:27.55,r:.55,food:'Seeds',foodIcon:'🌾',sound:'Cluck cluck!',color:'#f8d879'},
 {id:'duck',name:'Daisy the duck',species:'Duck',icon:'🦆',x:5,z:26.3,az:27.55,r:.58,food:'Peas',foodIcon:'🫛',sound:'Quack quack!',color:'#fff0c8'},
 {id:'sheep',name:'Cloud the sheep',species:'Sheep',icon:'🐑',x:10,z:26.3,az:27.7,r:.75,food:'Hay',foodIcon:'🌾',sound:'Baa baa!',color:'#fff0df'},
 {id:'cow',name:'Moo the cow',species:'Cow',icon:'🐄',x:0,z:31.1,az:29.5,r:.85,food:'Grass',foodIcon:'🌿',sound:'Moo moo!',color:'#f5e8df'},
 {id:'pig',name:'Rosie the pig',species:'Pig',icon:'🐷',x:5,z:31.1,az:29.7,r:.72,food:'Apple',foodIcon:'🍎',sound:'Oink oink!',color:'#f6b5c5'},
 {id:'pony',name:'Honey the horse',species:'Horse',icon:'🐴',x:10,z:31.1,az:29.5,r:.86,food:'Carrot',foodIcon:'🥕',sound:'Neigh!',color:'#deb18b'}
];
// Three chickens and ducks, and two of each larger animal. Each individual
// has a collision body and an accessible interaction spot.
export const HERD=ANIMALS.flatMap((q,i)=>[0,...(i<2?[-1.45,1.45]:[1.9])].map((offset,n)=>({...q,member:q.id+'-'+n,x:q.x+offset,z:q.z+(n===2?.16:0),az:q.az+(n===2?.12:0),speciesIndex:i,memberIndex:n})));
export function normalizeFarm(raw={}){return {friends:ANIMALS.filter(q=>raw?.friends?.includes?.(q.id)).map(q=>q.id),fed:Object.fromEntries(ANIMALS.map(q=>[q.id,Math.max(0,Math.min(9999,Math.floor(Number(raw?.fed?.[q.id])||0)))]))}}
export function feedAnimal(farm,id){if(!ANIMALS.some(q=>q.id===id))return false;farm.fed[id]=Math.min(9999,farm.fed[id]+1);const first=!farm.friends.includes(id);if(first)farm.friends.push(id);return first}
const S=(b,p,c,x,y,z,a,d,e,yaw=0,pitch=0,roll=0)=>part(b,'silk',c,x,y,z,a,d,e,yaw,pitch,roll,p);
const B=(b,p,c,x,y,z,a,d,e,yaw=0)=>part(b,'box',c,x,y,z,a,d,e,yaw,0,0,p);
const C=(b,p,c,x,y,z,a,d,e=a)=>part(b,'cylinder',c,x,y,z,a,d,e,0,0,0,p);
export function farmScenery(){
 const b=batch(),colliders=[];const fence=(x,z,half,yaw=0)=>{B(b,null,'#fff1d7',x,.48,z,half,.075,.09,yaw);B(b,null,'#e7b88a',x,.23,z,half,.065,.075,yaw);for(let i of [-1,1]){const px=x+Math.cos(yaw)*half*i,pz=z-Math.sin(yaw)*half*i;B(b,null,'#f2d4ac',px,.34,pz,.075,.34,.075);S(b,null,'#fff1d7',px,.71,pz,.09,.07,.09)}colliders.push(rect(x,z,half,.10,yaw,.78,'farm fence'))};
 B(b,null,'#c9e5a1',5,.024,28.7,8.3,.023,4.6);B(b,null,'#f7dfad',5,.053,28.6,8.2,.012,.70);B(b,null,'#f7dfad',5,.04,24.3,.95,.012,3.5);
 // Fences surround the outer perimeter; openings and central aisle remain walkable.
 for(let x of [-2,2,7,12])fence(x,32.75,1.65);
 for(let x of [-2,12])fence(x,24.3,1.5);
 for(let z of [26,30.8]){fence(-3.1,z,1.35,Math.PI/2);fence(13.1,z,1.35,Math.PI/2)}
 // A tiny barn with a rounded red roof, hay bales, and water trough.
 const barn=group(null,-5.1,0,30.2);B(b,barn,'#dd8f7d',0,.9,0,1.32,.9,1.3);part(b,'roof','#b9736c',-5.1,1.8,30.2,1.5,.65,1.5);B(b,barn,'#fff2d1',0,.72,1.31,.48,.72,.05);B(b,barn,'#ae685b',0,.68,1.38,.37,.62,.05);for(let x of [-.86,.86])B(b,barn,'#fff1d8',x,1.05,1.32,.23,.29,.04);colliders.push(rect(-5.1,30.2,1.45,1.4,0,2.5,'barn'));
 for(let x of [-2,7.5,12]){B(b,null,'#ebc672',x,.25,31.9,.37,.25,.26);B(b,null,'#d5aa61',x,.25,31.9,.04,.26,.27);colliders.push(rect(x,31.9,.38,.27,0,.5,'hay bale'))}
 for(const q of HERD){colliders.push(circle(q.x,q.z,q.r,1.4,'farm '+q.member));}for(const q of ANIMALS){const s=q.z<28?1:-1;C(b,null,'#d6a976',q.x+.95,.08,q.z+s*.6,.23,.08,.23);C(b,null,'#a6d6d3',q.x+.95,.17,q.z+s*.6,.19,.025,.19)}
 return {b,colliders}
}
function eyes(b,p,y,z,spread,t,s=1){let blink=Math.sin(t*1.53)>.985?.15:1;for(const side of [-1,1]){S(b,p,'#fff9ed',side*spread,y,z,.14*s,.17*s*blink,.072*s);S(b,p,'#5b3c35',side*spread,y,z+.052*s,.10*s,.12*s*blink,.047*s);S(b,p,'#28222a',side*spread,y,z+.083*s,.064*s,.087*s*blink,.025*s);S(b,p,'#fff',side*spread-.03*s,y+.045*s*blink,z+.105*s,.025*s,.028*s*blink,.012*s);S(b,p,'#f5aeb1',side*spread*1.38,y-.17*s,z-.04,.085*s,.043*s,.028*s)}}
export function drawFarm(b,t,player,happy={}){
 for(const a of HERD){const i=a.speciesIndex;const tick=t+a.memberIndex*.71;if(Math.hypot(player.x-a.x,player.z-a.z)>20)continue;const yaw=Math.atan2(player.x-a.x,player.z-a.z);const opt=Math.max(happy[a.member]||0,happy[a.id]||0)>performance.now(),bounce=opt?Math.abs(Math.sin(t*6))*.07:0,base=group(null,a.x,bounce,a.z,yaw,0,Math.sin(tick*1.8+i)*.018);part(b,'shadow',[.2,.4,.23,.15],a.x,.073,a.z,a.r,.01,a.r*.8);
 const bird=i<2,head=group(base,0,0,0,0,Math.sin(tick*1.7+i)*.035);if(bird){const col=i===0?(a.memberIndex===1?'#ffe9a4':'#f6d77a'):(a.memberIndex===1?'#ffdfa1':'#fff5db');S(b,base,col,0,.43,-.11,.40,.38,.54);S(b,head,col,0,.93,.24,.37,.39,.35);for(let side of [-1,1]){S(b,base,col,side*.34,.46,-.15,.115,.22,.32,0,0,side*(.2+Math.sin(t*2)*.12));S(b,base,'#edaa59',side*.16,.09,.14,.13,.075,.22)}S(b,head,'#e9a14f',0,.79,.56,i===1?.21:.13,.085,.16);eyes(b,head,1.01,.52,.16,tick+i,.73);if(i===0){for(let j=0;j<3;j++)S(b,head,'#efad58',0,1.30-j*.035,-.05+j*.095,.075,.12,.075)}else S(b,base,col,0,.53,-.55,.23,.19,.19);continue}
 const col=i===2?(a.memberIndex?'#e5e0d3':'#f7ead8'):i===3?'#fff3e3':i===4?(a.memberIndex?'#f7b8c5':'#ec9fb5'):(a.memberIndex?'#aa7756':'#c68b61'),dark=i===3?'#584a4b':i===5?'#8e5d46':'#ac7e78';const h=i===5?1.18:.88;S(b,base,col,0,.61,-.21,.52,.47,.69);
 for(const side of [-1,1])for(const z of [-.48,.27]){S(b,base,col,side*.31,.28,z,.16,.28,.17);S(b,base,dark,side*.31,.10,z+.04,.163,.095,.18)}
 if(i===2){for(let n=0;n<13;n++){const ang=n*2.4;S(b,base,'#fff4df',Math.cos(ang)*.38,.69+Math.sin(n*1.7)*.17,-.22+Math.sin(ang)*.49,.26,.26,.27)}}
 if(i===3){S(b,base,dark,-.39,.69,-.32,.145,.30,.36);S(b,base,dark,.34,.69,.12,.20,.25,.20)}
 const headY=h+.15;S(b,head,col,0,headY,.44,.43,.42,.39);for(const side of [-1,1]){S(b,head,col,side*.37,headY+.14,.32,.18,.25,.12,0,0,-side*(i===2?1.10:.5));S(b,head,'#efb4b4',side*.38,headY+.16,.405,.092,.15,.048,0,0,-side*.5)}
 if(i===3){for(const side of [-1,1])S(b,head,'#e4c59c',side*.25,headY+.36,.39,.083,.15,.085,0,0,-side*.24)}
 if(i===5){for(let k=0;k<5;k++)S(b,head,'#f1cc8f',Math.sin(k*.6)*.11,headY+.36-k*.08,.43,.15,.18,.14);S(b,base,'#e5bd86',0,.48,-.87,.16,.39,.16,0,.2,Math.sin(t*2)*.19)}
 if(i===2)for(let k=0;k<5;k++)S(b,head,'#fff4e5',Math.cos(k*1.4)*.21,headY+.31,Math.sin(k*1.4)*.21+.39,.16,.16,.15);
 const muzzle=i===2?'#e1baa8':i===3?'#eeb3bb':i===4?'#f6bac9':'#e7b990';S(b,head,muzzle,0,headY-.16,.77,i===4?.25:.29,.17,.16);for(const side of [-1,1])S(b,head,'#a47471',side*.085,headY-.13,.91,.033,.039,.017);eyes(b,head,headY+.08,.746,.19,tick+i,.82);
 if(opt){S(b,null,'#f9bdd0',a.x,headY+.8+Math.sin(t*3)*.08,a.z,.10,.10,.10)}
 }
}

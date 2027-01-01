// Storybook polish: bounded, deterministic scenery, discovery and presentation helpers.
import {part,group,clamp} from './valley-engine.js?v=89';
import {LOCATIONS,flower,butterflyModel,POND,HOME} from './valley-art.js?v=89';
import {DUCK_POND,farmContains} from './valley-farm.js?v=89';
import {coastX,districtZone,zooContains} from './valley-layout.js?v=89';
const TAU=Math.PI*2,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export const POLISH_KEY='wonder-valley-storybook-v1';
export const ANIMAL_STICKERS=[['chicken','🐤','Chicken'],['duck','🦆','Duck'],['sheep','🐑','Sheep'],['cow','🐄','Cow'],['pig','🐷','Pig'],['pony','🐴','Horse'],['rabbit','🐇','Rabbit'],['squirrel','🐿️','Squirrel'],['deer','🦌','Deer'],['crab','🦀','Crab']].map(([id,icon,name])=>({id,icon,name}));
export function normalizePolish(raw={}){return {animals:ANIMAL_STICKERS.filter(q=>Array.isArray(raw?.animals)&&raw.animals.includes(q.id)).map(q=>q.id),cycle:raw?.cycle!==false}}
export function discoverAnimal(state,id){if(!ANIMAL_STICKERS.some(q=>q.id===id)||state.animals.includes(id))return false;state.animals.push(id);return true}
export function district(x,z){if(zooContains(x,z))return 'zoo';if(farmContains(x,z))return 'farm';if(x>=HOME.minX&&x<=HOME.maxX&&z>=HOME.minZ&&z<=HOME.maxZ)return 'home';const zone=districtZone(x,z);if(zone)return zone.id;return LOCATIONS.reduce((a,q)=>dist({x,z},q)<dist({x,z},a)?q:a,LOCATIONS[0]).id}
export const zoneSound=id=>id==='beach'?'coast':id==='farm'?'farm':'woods';
export const zoneMusic=id=>({forest:'woods',grove:'woods',hill:'woods',beach:'coast',pond:'coast',farm:'farm',garden:'farm',meadow:'farm',play:'play',track:'play'})[id]||'home';
export function daylightAt(seconds){ // Eight-minute, softly blended storybook day cycle.
 const p=((seconds%480)+480)%480;
 const dusk=smooth((p-270)/55),dawn=smooth((p-410)/55);
 return {night:.68*dusk*(1-dawn),sunset:Math.max(Math.sin(Math.PI*smooth((p-248)/90)),Math.sin(Math.PI*smooth((p-385)/90)))};
}
export function idleGesture(t,seed=0){const v=((t+seed)%13+13)%13;return {wave:v>8&&v<10?Math.sin((v-8)*Math.PI/2)*(.60+.15*Math.sin(v*12)):0,look:Math.sin(t*.75+seed)*.09,stretch:v>3&&v<5?Math.sin((v-3)*Math.PI/2):0}}
export function petIdle(t,seed=0){const p=((t+seed)%17+17)%17;return p>11&&p<15?'sleep':p>6&&p<8?'stretch':p>2&&p<4?'curious':''}
export function animalActivity(a,t){const p=((t+(a.memberIndex||0)*3.7+(a.speciesIndex||0)*1.2)%11+11)%11;return {dip:a.dip??(!a.walk&&(a.kind||a.id)==='duck'?smooth((p-5)/.65)*(1-smooth((p-6.6)/.65)):0),alert:!a.walk?Math.sin(t*1.25+(a.memberIndex||0))*.10:0}}
export function labelSlots(items,width,height){const taken=[];return items.slice().sort((a,b)=>a.distance-b.distance).filter(q=>{const w=Math.min(170,Math.max(72,26+q.name.length*7.8))/width,h=40/height;if(taken.some(p=>Math.abs(p.x-q.x)<(p.w+w)/2+.012&&Math.abs(p.y-q.y)<(p.h+h)/2+.008))return false;taken.push({...q,w,h});return true}).map(q=>q.id)}
// Only the same target currently reachable by the interaction button can have a world label.
export function contextualWorldLabel(near,player,{room=false,suppressed=false}={}){
 if(suppressed||!near||!near.label||!Number.isFinite(near.r)||dist(near,player)>=near.r||!Number.isFinite(dist(near,player)))return null;
 let x=near.x,z=near.z,y=room ? .92 : 1.25,name=near.label;
 if(!room){
  const heights={rainbowTree:2.3,home:2.8,portal:3.7,barn:3.5,railStation:2.0,neighbor:2.25,villager:2.25,cave:2.4,swing:2.3,slide:2.2,climb:1.3,treehouse:2.8,raceTrack:2.8,horseRide:1.4,maze:2.4,market:2.8,zooPassport:3.6,zooExhibit:1.55,fish:1,life:1.8};
  y=heights[near.kind]??y;
  if(near.kind==='portal'&&near.portal){x=near.portal.x;z=near.portal.z;name=near.portal.name||name}
  if(near.kind==='farmAnimal'){y=near.q?.id==='pony'?2.15:near.q?.id==='duck'?1.25:1.7}
  if(near.kind==='forestAnimal')y=near.q?.kind==='deer'?1.8:1.1;
 }
 return {x,y,z,name,icon:near.icon||''};
}
export function markWind(b,center,start,strength){for(const [k,items] of Object.entries(b))for(let i=start[k]||0;i<items.length;i++){const item=items[i];if(k==='shadow'||k==='ground'||k==='terrain')continue;item.wind={x:item.m[12],z:item.m[14],cx:center.x,cz:center.z,strength}}}
export const windSnapshot=b=>Object.fromEntries(Object.entries(b).map(([k,v])=>[k,v.length]));
export function prepareWind(b){const items=Object.values(b).flat().filter(q=>q.wind);items.cells=new Map();items.active=new Set();for(const q of items){const w=q.wind,key=Math.floor(w.cx/24)+','+Math.floor(w.cz/24);if(!items.cells.has(key))items.cells.set(key,[]);items.cells.get(key).push(q)}return items}
export function swayWind(items,t,player){const next=new Set(),move=q=>{const w=q.wind;if(Math.abs(w.cx-player.x)<28&&Math.abs(w.cz-player.z)<28){q.m[12]=w.x+Math.sin(t*1.1+w.cx*.31+w.cz*.17)*w.strength;q.m[14]=w.z+Math.cos(t*.83+w.cz*.22)*w.strength*.55;w.active=true;next.add(q)}};if(items.cells){for(let x=Math.floor((player.x-28)/24);x<=Math.floor((player.x+28)/24);x++)for(let z=Math.floor((player.z-28)/24);z<=Math.floor((player.z+28)/24);z++)for(const q of items.cells.get(x+','+z)||[])move(q)}else for(const q of items)move(q);for(const q of items.active||items){if(q.wind.active&&!next.has(q)){q.m[12]=q.wind.x;q.m[14]=q.wind.z;q.wind.active=false}}items.active=next}
const P=(b,c,x,y,z,rx,ry,rz,yaw=0,pitch=0,roll=0,p=null,mesh='sphere')=>part(b,mesh,c,x,y,z,rx,ry,rz,yaw,pitch,roll,p);
const colors=['#f3b1c7','#f5d68d','#c4afea','#f8edc9','#9edacb'];
// Fixed district-specific flower beds, reeds, clover, pebbles and woodland mushrooms.
// Only place on clear ground outside player-built home plot and existing obstacles.
export function makeStorybookGarden(blocked){
 const patches=[];
 for(const [i,q] of LOCATIONS.entries()){
  for(let j=0;j<22;j++){const a=j*2.399963+i*.68,r=5.0+(j%6)*2.9,x=q.x+Math.sin(a)*r,z=q.z+Math.cos(a)*r;
   if(x<coastX(z)+1.5||x>=HOME.minX-1&&x<=HOME.maxX+1&&z>=HOME.minZ-1&&z<=HOME.maxZ+1||blocked(x,z,.72))continue;
   patches.push({x,z,id:q.id,seed:i*19+j});
  }
 }
 return patches;
}
export function drawStorybook(b,t,player,patches,quality=1){
 const near=(q,r)=>dist(q,player)<r;
 const visible=patches.filter(q=>near(q,17)).sort((a,b)=>dist(a,player)-dist(b,player)).slice(0,quality<.8?8:14);
 for(const q of visible){
  const {x,z,seed}=q,coast=q.id==='beach',forest=['forest','grove','hill'].includes(q.id);
  if(coast){for(let i=0;i<3;i++)P(b,i%2?'#e4caa5':'#f8ede0',x+Math.sin(seed+i)*.36,.06,z+Math.cos(i)*.38,.15,.06,.09,seed+i);continue}
  if(forest){for(let i=0;i<3;i++){let a=i*2.4+seed,xx=x+Math.cos(a)*.48,zz=z+Math.sin(a)*.48,h=.16+i*.06;P(b,'#f0dbbb',xx,h/2,zz,.042,h/2,.042,0,0,0,null,'cylinder');P(b,i%2?'#d89bb5':'#d3af8c',xx,h,zz,.145,.08,.145);P(b,'#fff0d1',xx-.04,h+.06,zz+.03,.03,.018,.03)}}
  for(let i=0;i<3;i++){const a=i*2.4+seed,xx=x+Math.sin(a)*.34,zz=z+Math.cos(a)*.34,h=.20+(i%2)*.10,g=group(null,xx,0,zz,0,Math.sin(t*1.2+seed)*.13,Math.sin(t*1.4+i)*.14);P(b,'#78ad77',0,h/2,0,.018,h/2,.018,0,0,0,g,'cylinder');P(b,'#8dc28a',.065,h*.47,0,.092,.027,.046,0,0,.45,g);flower(b,g,0,h,0,colors[(seed+i)%colors.length],.105)}
  if(seed%4===0){const u=((t*.13+seed*.19)%1+1)%1,land=smooth((u-.50)/.12)*(1-smooth((u-.85)/.12)),a=t*.9+seed;butterflyModel(b,x+Math.cos(a)*.75*(1-land),.33+(1-land)*(.6+.16*Math.sin(a)),z+Math.sin(a)*.75*(1-land),a,colors[seed%5],lerpTime(t,seed,land),.29,seed)}
 }
 // Clouds and small birds are anchored to streamed world cells, not the camera.
 const cx=Math.floor(player.x/32),cz=Math.floor(player.z/32);
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const seed=(cx+i)*31+(cz+j)*57,x=(cx+i)*32+16+Math.sin(seed)*8+Math.sin(t*.025+seed)*4,z=(cz+j)*32+16+Math.cos(seed)*7;
  for(let k=0;k<3;k++)P(b,'#fff8e8',x+(k-1)*1.9,12+Math.sin(seed)*1.1+(k===1?.45:0),z,2.2,1.05,1.45);
 }
 // Small expanding wakes behind ducks, and ripples in the fishing pond.
 for(const [p,y] of [[DUCK_POND,.092],[POND,.066]])if(near(p,23))for(let i=0;i<5;i++){const u=(t*.25+i*.19)%1,a=i*2.4,x=p.x+Math.sin(a)*p.rx*.53,z=p.z+Math.cos(a)*p.rz*.53;for(let j=0;j<5;j++){const ang=a+j*.36;P(b,'#c9efec',x+Math.cos(ang)*(.1+u*.46),y,z+Math.sin(ang)*(.1+u*.46),.095,.004,.023,Math.PI/2-ang,0,0,null,'sphere')}}
}
function lerpTime(t,seed,land){return t*(1-land)+(seed*.13+.1)*land}
// Rails follow the collision-checked journey rather than an unrelated fixed line.
// Generate near-field segments only; rails are flush with ground and walkable.
export function railGeometry(r,b){
 if(!r?.nodes?.length)return;
 // Complete rail bed beneath the entire vehicle, including both overhangs.
 // A generous draw range prevents a visible cutoff in either viewport.
 const begin=r.distance-74,end=r.distance+92;
 for(let i=1;i<r.nodes.length;i++){
  const start=r.lengths[i-1],stop=r.lengths[i],a=r.nodes[i-1],z=r.nodes[i],len=stop-start;if(len<.02)continue;
  const ux=(z.x-a.x)/len,uz=(z.z-a.z)/len,angle=Math.atan2(ux,uz),lo=Math.max(i===1?start-2.0:start,begin),hi=Math.min(i===r.nodes.length-1?stop+4.1:stop,end);
  if(hi<=lo)continue;
  const point=d=>({x:a.x+ux*(d-start),z:a.z+uz*(d-start)}),mid=point((lo+hi)/2);
  P(b,'#c9ad86',mid.x,.023,mid.z,1.0,.018,(hi-lo)/2,angle,0,0,null,'box');
  for(const side of [-1,1])P(b,'#796c70',mid.x+uz*side*.64,.067,mid.z-ux*side*.64,.043,.037,(hi-lo)/2+.035,angle,0,0,null,'box');
  for(let d=Math.ceil(lo/.67)*.67;d<hi;d+=.67){const p=point(d);P(b,'#9c7861',p.x,.042,p.z,.85,.022,.085,angle,0,0,null,'box')}
  // Rounded ballast ends, last sleeper and cheerful timber buffer stop.
  for(const d of [i===1?start-2:null,i===r.nodes.length-1?stop+4.1:null])if(d!==null&&d>=lo-.001&&d<=hi+.001){const p=point(d);
   P(b,'#c9ad86',p.x,.024,p.z,1,.017,.40,angle,0,0,null,'disc');
   P(b,'#926a53',p.x,.13,p.z,.77,.12,.13,angle,0,0,null,'box');
   for(const side of [-1,1])P(b,'#b47e57',p.x+uz*side*.60,.31,p.z-ux*side*.60,.11,.29,.13,angle,0,0,null,'box');
   P(b,'#aa6a56',p.x,.53,p.z,.81,.10,.13,angle,0,0,null,'box');
   P(b,'#f3cd86',p.x,.55,p.z,.43,.06,.14,angle,0,0,null,'box');
  }
 }

}
// A journey can cross a tiny ornamental creek and pass through an open stone
// tunnel portal on wide, straight, collision-free sections. The tracks remain
// level; no teleportation or changes to the established rail camera envelope.
export function chooseRailFeatures(r,blocked){
 const features=[];if(!r?.nodes?.length)return features;
 for(let i=1;i<r.nodes.length;i++){
  const a=r.nodes[i-1],b=r.nodes[i],len=r.lengths[i]-r.lengths[i-1];
  if(len<14)continue;const ux=(b.x-a.x)/len,uz=(b.z-a.z)/len;
  for(const fraction of [.35,.65]){
   const d=r.lengths[i-1]+len*fraction,x=a.x+ux*len*fraction,z=a.z+uz*len*fraction;
   if(d<8||r.total-d<8||features.some(q=>Math.abs(q.distance-d)<12)||x<coastX(z)+3)continue;
   if([-3,-1.8,0,1.8,3].some(side=>[-2,0,2].some(forward=>blocked(x+uz*side+ux*forward,z-ux*side+uz*forward,.48))))continue;
   features.push({kind:features.length?'tunnel':'bridge',x,z,distance:d,face:Math.atan2(ux,uz)});
   if(features.length>=2)return features;
  }
 }return features;
}
export function drawRailFeatures(b,r){
 for(const q of r?.features||[]){if(Math.abs(q.distance-r.distance)>29)continue;const g=group(null,q.x,0,q.z,q.face);
  if(q.kind==='bridge'){
   // A shallow decorative creek and low timber deck: passing train stays on the same plane.
   P(b,'#8bcfd2',0,.025,0,3.0,.01,.78,0,0,0,g,'box');
   P(b,'#c69b70',0,.034,0,1.03,.015,1.15,0,0,0,g,'box');
   for(const s of [-1,1]){P(b,'#b18260',s*1.05,.18,0,.065,.10,1.20,0,0,0,g,'box');for(const z of [-1,0,1])P(b,'#e9c59a',s*1.05,.17,z,.08,.17,.08,0,0,0,g,'box')}
  }else{
   // Open, rounded stone portal framing a short cut through the woodland.
   // No roof extending along the route, so the cinematic camera has clear views.
   for(const side of [-1,1])for(let j=0;j<4;j++)P(b,j%2?'#aca9b3':'#bcb6bf',side*1.65,.36+j*.66,0,.39,.36,.34,0,0,0,g);
   for(let j=0;j<=8;j++){const a=j*Math.PI/8;P(b,j%2?'#ada9b3':'#c2bbc6',1.65*Math.cos(a),2.38+1.46*Math.sin(a),0,.39,.40,.36,0,0,0,g)}
  }
 }
}

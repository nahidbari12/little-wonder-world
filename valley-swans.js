// Sparkle Pond: lightweight landscape and two independent resident mute swans.
import {part,group,clamp,angleLerp} from './valley-engine.js?v=89';
import {clearLine,moveBody} from './valley-physics.js?v=89';
const TAU=Math.PI*2,white='#fffdf7',shade='#e8e8e5';
const S=(b,p,c,x,y,z,rx,ry,rz,yaw=0,pitch=0,roll=0)=>part(b,'silk',c,x,y,z,rx,ry,rz,yaw,pitch,roll,p);
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u)};
export const pondLevel=(p,x,z)=>Math.hypot((x-p.x)/p.rx,(z-p.z)/p.rz);
const point=(p,a,r)=>({x:p.x+Math.cos(a)*p.rx*r,z:p.z+Math.sin(a)*p.rz*r});
export function sparklePondScenery(b,p){
 part(b,'pondBank','#e5d4a9',p.x,.066,p.z,p.rx+.65,.01,p.rz+.65);
 part(b,'pondWater','#83cde8',p.x,.084,p.z,p.rx,.01,p.rz);
 // Keep the dock, bench and walking paths open: plants sit within the shallow water.
 for(const [i,a] of [.16,.93,2.7,3.65,4.45,5.5].entries()){
  const q=point(p,a,.975),g=group(null,q.x,.07,q.z,a);
  for(let j=0;j<3;j++)S(b,g,['#a8b5a1','#c7baa1','#b5bcb0'][j],(j-1)*.24,.09,.04*Math.cos(j),.23,.14,.19);
  for(let j=0;j<5;j++){const x=(j-2)*.105,h=.34+.11*((i+j)%3);S(b,g,j%2?'#8bb780':'#619d78',x,h*.47,-.06,.046,h*.54,.073,0,0,(j-2)*-.13);if(j===1||j===4){S(b,g,'#759b66',x,h*.78,-.06,.021,h*.42,.021);S(b,g,'#ac8157',x,h*1.19,-.06,.047,.115,.049)}}
 }
 for(const [i,[a,r,size]] of [[.44,.71,.48],[.88,.81,.33],[1.88,.72,.43],[2.29,.66,.32],[3.08,.77,.49],[3.89,.70,.38],[4.25,.82,.30],[4.97,.65,.45],[5.7,.76,.39]].entries()){
  const q=point(p,a,r),g=group(null,q.x,.098,q.z,a*1.7);
  part(b,'pondLily',i%2?'#78ad78':'#74b587',0,0,0,size,.01,size*.83,0,0,0,g);
  for(let j=0;j<3;j++){const ang=1.10+j*1.4;S(b,g,'#a7cf91',Math.cos(ang)*size*.3,.009,Math.sin(ang)*size*.26,.022,.009,size*.22,Math.PI/2-ang)}
  if(i%2===0){for(let j=0;j<8;j++){const ang=j*TAU/8;S(b,g,j%2?'#efafd0':'#f8d0e1',Math.sin(ang)*.117,.063,Math.cos(ang)*.117,.062,.055,.145,ang,-.32)}for(let j=0;j<5;j++){const ang=j*TAU/5+.4;S(b,g,'#fff4e9',Math.sin(ang)*.058,.11,Math.cos(ang)*.058,.044,.064,.076,ang,-.45)}S(b,g,'#eac86f',0,.135,0,.068,.047,.068)}
 }
}
function random(a){a.seed=(Math.imul(a.seed,1664525)+1013904223)>>>0;return a.seed/4294967296}
export function makeSwans(p){return [0,1].map(i=>({...point(p,i?3.8:.55,i?.79:.40),id:'swan-'+i,seed:i?132764:82921,face:i?1.2:-.9,medium:'water',targetMedium:'water',activity:'rest',goal:null,wait:i?1.2:3.8,change:i?3:10,speed:i?.88:.77,walkSpeed:i?.62:.68,phase:i*.5,swim:1,motion:0,walk:0,clock:i*1.67}))}
// Dock spans the south bank: avoid the whole platform, not only its posts.
const dockBlocked=(p,x,z,r)=>Math.abs(x-(p.x-2))<.85+r&&z>p.z+5-r&&z<p.z+8.1+r;
function chooseGoal(a,all,p,blocked,medium,transition){
 const currentAngle=Math.atan2((a.z-p.z)/p.rz,(a.x-p.x)/p.rx);
 for(let n=0;n<45;n++){
  const angle=(medium==='land'||a.medium==='land')?currentAngle+(random(a)-.5)*(transition?2.2:1.35):random(a)*TAU;
  const rad=medium==='water'?.23+random(a)*.53:1.09+random(a)*.17,q=point(p,angle,rad);
  if(Math.hypot(q.x-a.x,q.z-a.z)<.8||all.some(o=>o!==a&&o.goal&&Math.hypot(o.goal.x-q.x,o.goal.z-q.z)<1.5))continue;
  const safe=(x,z,r)=>blocked(x,z,r)||(!transition&&(medium==='water'?pondLevel(p,x,z)>.92:pondLevel(p,x,z)<1.035));
  if(!safe(q.x,q.z,.43)&&clearLine(a,q,safe,.43))return q;
 }return null
}
export function updateSwans(all,p,dt,obstacle,player=null,pet=null){
 for(const a of all){
  a.clock+=dt;a.swim=1-smooth(.90,1.095,pondLevel(p,a.x,a.z));a.change-=dt;
  const blocked=(x,z,r)=>pondLevel(p,x,z)>1.34||dockBlocked(p,x,z,r)||obstacle(x,z,r)||[player,pet].some(q=>q&&Math.hypot(q.x-x,q.z-z)<r+.34)||all.some(q=>q!==a&&Math.hypot(q.x-x,q.z-z)<1.16);
  if(a.wait>0){a.wait-=dt;a.motion*=Math.exp(-dt*5);a.walk*=Math.exp(-dt*7);continue}
  if(!a.goal){const transition=a.change<=0,medium=transition?(a.medium==='water'?'land':'water'):a.medium;
   a.goal=chooseGoal(a,all,p,blocked,medium,transition);if(!a.goal){a.wait=.65+random(a)*1.0;continue}
   a.targetMedium=medium;a.activity=transition?(medium==='land'?'exit':'enter'):(medium==='water'?'swim':'walk');
  }
  const dx=a.goal.x-a.x,dz=a.goal.z-a.z,d=Math.hypot(dx,dz);
  if(d<.12){if(a.medium!==a.targetMedium){a.medium=a.targetMedium;a.change=8+random(a)*9}a.activity=random(a)<.46?'preen':'rest';a.goal=null;a.wait=1.2+random(a)*3.3;continue}
  a.face=angleLerp(a.face,Math.atan2(dx,dz),1-Math.exp(-dt*4.6));
  const speed=a.speed*a.swim+a.walkSpeed*(1-a.swim),step=Math.min(d,dt*speed),transition=a.activity==='enter'||a.activity==='exit';
  const allowed=(x,z,r)=>blocked(x,z,r)||(!transition&&(a.targetMedium==='water'?pondLevel(p,x,z)>.92:pondLevel(p,x,z)<1.035));
  const moved=moveBody(a,dx/d*step,dz/d*step,allowed,.43).distance;
  a.swim=1-smooth(.90,1.095,pondLevel(p,a.x,a.z));a.motion=clamp(moved/(dt*speed),0,1);a.walk=a.motion*(1-a.swim);a.phase=(a.phase+moved*(1-a.swim)/.48)%1;
  if(moved<step*.2){a.goal=null;a.medium=pondLevel(p,a.x,a.z)<1?'water':'land';a.change=0;a.wait=.45+random(a)}
 }
}
// The raised, tent-like wing display is characteristic of a swimming mute
// swan. Both wings remain attached at their shoulders; they fold down on land.
export function swanPose(swim,clock=0){
 const raise=smooth(.28,.94,swim);
 return {raise,wingHeight:.34+.52*raise,wingRoll:.06-.29*raise,headPitch:.08+.49*raise,bodySink:-.18*swim,wingBreath:.006*Math.sin(clock*1.8)};
}
export function swanModel(b,a,t){
 const swim=a.swim,walk=a.walk,phase=a.phase,preen=a.activity==='preen'?.035*Math.sin(a.clock*2.5):0,pose=swanPose(swim,a.clock);
 const y=.017+pose.bodySink+swim*.014*Math.sin(a.clock*2.1)+(1-swim)*.037*Math.abs(Math.sin(phase*TAU))*walk;
 const g=group(null,a.x,y,a.z,a.face,0,(1-swim)*.036*Math.sin(phase*TAU)*walk);
 if(swim<.8)part(b,'shadow',[.18,.30,.22,.20*(1-swim)],a.x,.055,a.z,.48,.01,.72,a.face);
 // Plump continuous hull, gently tapered tail and wings tucked into the
 // back. On water the two raised wing tops lean toward one another.
 part(b,'swanBody',white,0,0,0,1,1,1,0,0,0,g);
 for(let i=0;i<5;i++)part(b,'swanFeather',i%2?'#faf9f6':white,(i-2)*.059,.51+Math.abs(i-2)*.008,-.91,.078,.035,.19,(i-2)*-.06+Math.PI,-.10,0,g);
 for(const side of [-1,1]){
  const w=group(g,side*.270,.475,-.16,0,-.015,-side*(pose.wingRoll+pose.wingBreath));
  part(b,'swanSail',white,0,0,0,1,pose.wingHeight,1.04,0,0,0,w);
 }
 // The curved neck and head stay continuously joined while the head nods.
 const neck=group(g,0,0,0,0,preen,Math.sin(a.clock*1.1)*.015,.94);
 part(b,'swanNeck',white,0,0,0,1,1,1,0,0,0,neck);
 const h=group(neck,0,1.49,.40,Math.sin(a.clock*.73)*.045,pose.headPitch);
 S(b,h,white,0,.014,.032,.176,.166,.205);
 // Mute swan: black facial wedge and orange pointed bill angled downward.
 S(b,h,'#292b2d',0,-.018,.182,.102,.077,.092);
 part(b,'swanFeather','#ed9950',0,-.038,.279,.077,.050,.156,0,.12,0,h);
 part(b,'swanFeather','#c87135',0,-.060,.270,.067,.018,.140,0,.12,0,h);
 S(b,h,'#292b2d',0,.031,.207,.048,.039,.043);
 for(const side of [-1,1]){
  const eye=group(h,side*.151,.048,.098,side*1.02),blink=(a.clock+side*.012)%5.6,open=blink<.15?Math.max(.07,Math.abs(blink-.075)/.075):1;
  S(b,h,'#373436',side*.133,.023,.151,.032,.044,.045,side*.55);
  part(b,'storyEye','#614936',0,0,0,.050,.057*open,.017,0,0,0,eye);
 }
 // Land feet take alternating steps; gently tuck up into the plumage in water.
 if(swim<.985)for(const side of [-1,1]){
  const u=(phase+(side===1?.5:0))%1,lift=walk*Math.max(0,Math.sin(u*TAU))*.105,z=.03+walk*Math.cos(u*TAU)*.19,fy=.075+lift+swim*.31;
  const ax=side*.17,SY=(.34+fy)*.5;
  S(b,g,'#716664',ax,SY,z*.5,.044,Math.max(.025,(.34-fy)*.5),.046,0,-.15*walk*Math.cos(u*TAU));
  S(b,g,'#716664',ax,fy,z+.055,.105,.037,.16);
  for(let j=-1;j<=1;j++)S(b,g,'#81736d',ax+j*.047,fy,z+.153,.036,.025,.072,j*.2);
 }
}
export function drawSwans(b,all,p,t,player){
 if(Math.hypot(player.x-p.x,player.z-p.z)>40)return;
 // Sparse, low-contrast surface rings evoke tiny disturbances in still water.
 for(let i=0;i<5;i++){
  const q=point(p,i*2.399,.48+.13*(i%2)),u=(t*.24+i*.37)%1,r=.22+u*.82;
  if(pondLevel(p,q.x,q.z)+r/p.rz<.96)part(b,'fountainRing',[.84,.97,.93,.28*(1-u)],q.x,.101,q.z,r,.003,r*.83);
 }
 for(const a of all){swanModel(b,a,t);
  if(a.swim>.85)for(let j=0;j<3;j++){
   const u=(a.clock*.41+j/3)%1,d=.23+u*.9*a.motion,r=.38+u*.65,xx=a.x-Math.sin(a.face)*d,zz=a.z-Math.cos(a.face)*d;
   if(pondLevel(p,xx,zz)+r/p.rz<.98)part(b,'fountainRing',[.83,.97,.94,(1-u)*(.25+.31*a.motion)],xx,.104,zz,r,.004,r*.76,a.face);
  }
 }
}

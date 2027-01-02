// Original miniature steam railway. Distances in world units, time in seconds.
import {part,group,clamp,angleLerp} from './valley-engine.js?v=96';
import {nearestFree,routeTo,clearLine,PLAYER_RADIUS} from './valley-physics.js?v=96';
export const TRAIN_SPEED=7.0, BOARD_TIME=1.85, EXIT_TIME=1.65;
const PI=Math.PI,TAU=PI*2;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
export function trainPoint(p,x,z){return {x:p.x+Math.cos(p.face)*x+Math.sin(p.face)*z,z:p.z-Math.sin(p.face)*x+Math.cos(p.face)*z}}
export function planTrain(player,dest,blocked){
 const heading=Math.atan2(dest.x-player.x,dest.z-player.z);
 for(const radius of [.90,.68,.43,.31]){
  const margin=radius+.12;
  const end=nearestFree(dest.x,dest.z,blocked,margin,3.4);if(!end)continue;
  for(const side of [-1,1,0]){
   const near=trainPoint({...player,face:heading},side*1.16,0),start=nearestFree(near.x,near.z,blocked,margin,1.8);
   if(!start||dist(player,start)>3.4||!clearLine(player,start,blocked,PLAYER_RADIUS))continue;
   const route=routeTo(start,end,blocked,margin);
   if(route.length&&dist(start,end)>.3)return {start,route,radius};
  }
 }
 return null;
}
export function makeTrain(plan,player,pet,friend,destination){
 const nodes=[plan.start,...plan.route].filter((q,i,a)=>!i||dist(q,a[i-1])>.02),lengths=[0];
 for(let i=1;i<nodes.length;i++)lengths.push(lengths[i-1]+dist(nodes[i-1],nodes[i]));
 return {phase:'board',elapsed:0,distance:0,speed:0,nodes,lengths,total:lengths.at(-1)||0,
  x:nodes[0].x,z:nodes[0].z,face:Math.atan2(nodes[1].x-nodes[0].x,nodes[1].z-nodes[0].z),
  origins:[{...player},{...pet},{...friend}],destination,exit:null};
}
function sample(r,d){
 const q=clamp(d,0,r.total);let i=1;while(i<r.lengths.length-1&&r.lengths[i]<q)i++;
 const a=r.nodes[i-1],b=r.nodes[i],len=r.lengths[i]-r.lengths[i-1],u=(q-r.lengths[i-1])/len;
 return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,face:Math.atan2(b.x-a.x,b.z-a.z)};
}
export function trainExit(r,blocked){
 if(r.phase==='exit'||r.phase==='done')return;
 // Find a safe landing on either side. Never put a child inside a station post.
 const candidates=[trainPoint(r,-1.25,0),trainPoint(r,1.25,0),{x:r.x,z:r.z}];
 let point=candidates.find(q=>!blocked(q.x,q.z,PLAYER_RADIUS)&&clearLine(r,q,blocked,PLAYER_RADIUS));
 point=point||nearestFree(r.x,r.z,blocked,PLAYER_RADIUS,3)||{x:r.x,z:r.z};
 r.exit=point;r.landings=[point];for(const side of [1,-1]){const q=trainPoint({...point,face:r.face},side*.65,-.38);r.landings.push(nearestFree(q.x,q.z,blocked,.28,1.5)||point)}r.phase='exit';r.elapsed=0;r.speed=0;
}
export function requestTrainStop(r,blocked){
 if(r.phase==='board'){
  r.cancelPoses=[0,1,2].map(i=>passengerPose(r,i));r.exit=r.origins[0];r.landings=r.origins;r.phase='exit';r.elapsed=0;r.speed=0;
 }else if(r.phase==='travel'){r.phase='brake';r.elapsed=0}
}
export function stepTrain(r,dt,blocked){
 r.elapsed+=dt;
 if(r.phase==='board'){
  if(r.elapsed>=BOARD_TIME){r.phase='travel';r.elapsed=0}
 }else if(r.phase==='travel'||r.phase==='brake'){
  // Gentle launch and braking at each destination; progress is frame-rate independent.
  const remaining=r.total-r.distance,desired=r.phase==='brake'?0:Math.min(TRAIN_SPEED,Math.sqrt(2*3.4*remaining));
  r.speed+=clamp(desired-r.speed,-3.4*dt,3.4*dt);
  r.distance=Math.min(r.total,r.distance+Math.max(.12,r.speed)*dt);
  const p=sample(r,r.distance);r.x=p.x;r.z=p.z;
  const ahead=sample(r,Math.min(r.total,r.distance+.65));
  const behind=sample(r,Math.max(0,r.distance-.65));
  r.face=angleLerp(r.face,Math.atan2(ahead.x-behind.x,ahead.z-behind.z),1-Math.exp(-dt*6));
  if(r.total-r.distance<.025){r.arrived=true;trainExit(r,blocked)}else if(r.phase==='brake'&&r.speed<.02)trainExit(r,blocked)
 }else if(r.phase==='exit'&&r.elapsed>=EXIT_TIME){r.phase='done'}
 return r;
}
const SEATS=[[0,.25],[.37,-.49],[-.37,-.49]];
export function passengerPose(r,index){
 const [sx,sz]=SEATS[index],seat=trainPoint(r,sx,sz),base=index===0?.42:.64;
 const origin=r.origins[index]||r.origins[0];
 if(r.phase==='board'){
  const u=clamp((r.elapsed-(index? .15+index*.13:0))/(BOARD_TIME-(index?.15+index*.13:0)),0,1),v=smooth(u);
  const x=origin.x+(seat.x-origin.x)*v,z=origin.z+(seat.z-origin.z)*v;
  return {x,z,y:base*smooth((u-.26)/.61)+Math.sin(PI*u)*.22,face:angleLerp(Math.atan2(seat.x-origin.x,seat.z-origin.z),r.face,smooth((u-.56)/.44)),walk:u<.68?Math.sin(PI*u/.68):0,sit:smooth((u-.58)/.42)*.76};
 }
 if(r.phase==='exit'||r.phase==='done'){
  const u=clamp((r.elapsed-(index?index*.12:0))/(EXIT_TIME-(index?index*.12:0)),0,1),v=smooth(u),end=r.landings?.[index]||(index?{x:r.exit.x+(index===1?.55:-.55),z:r.exit.z+.47}:r.exit),start=r.cancelPoses?.[index]||{...seat,y:base,face:r.face,sit:.76};
  if(u===1)return {...end,y:0,face:Math.atan2(end.x-start.x,end.z-start.z),walk:0,sit:0};
  return {x:start.x+(end.x-start.x)*v,z:start.z+(end.z-start.z)*v,y:start.y*(1-v)+.18*Math.sin(PI*u),face:angleLerp(start.face,Math.atan2(end.x-start.x,end.z-start.z),v),walk:Math.sin(PI*u),sit:start.sit*(1-v)};
 }
 return {...seat,y:base,face:r.face,walk:0,sit:.76};
}
export function drawSteamTrain(b,r,t){
 const p=group(null,r.x,0,r.z,r.face),P=(m,c,x,y,z,a,h,d,yaw=0,pitch=0,roll=0,parent=p)=>part(b,m,c,x,y,z,a,h,d,yaw,pitch,roll,parent);
 const red='#cf414b',redLight='#e75c57',black='#33313a',steel='#625761',gold='#efc36b',cream='#ffefd1',wood='#b4774c';
 // Carriage, with open doorway, steps and padded bench seats.
 P('shadow',[.16,.20,.20,.24],0,.035,.60,1.0,.01,2.35);
 P('box',black,0,.28,0,.76,.13,.99);P('box',red,0,.41,0,.79,.13,1.02);P('box',wood,0,.54,0,.73,.055,.94);
 for(const side of [-1,1]){
  P('box',gold,side*.78,.44,0,.022,.028,1.01);
  for(const z of [-.78,.70]){P('box',red,side*.76,.86,z,.048,.31,.27);P('box',gold,side*.78,1.13,z,.025,.038,.28)}
  P('box',red,side*.78,.57,0,.12,.058,.29);P('box',black,side*.87,.37,0,.17,.055,.29);
  for(const z of [-.73,.73])P('box',gold,side*.77,.96,z,.04,.15,.035);
 }
 for(const z of [-.94,.94]){P('box',red,0,.85,z,.76,.30,.065);P('box',gold,0,1.16,z,.76,.035,.072)}
 P('box',cream,0,.88,.24,.63,.075,.25);P('box',redLight,0,1.05,-.05,.65,.19,.065);
 P('box',cream,0,.63,-.50,.65,.07,.34);P('box',redLight,0,.94,-.84,.65,.19,.06);
 P('box',black,0,.30,1.21,.14,.075,.29);
 // Red-and-black live steam locomotive, in front of the open passenger carriage.
 const z=2.10;
 P('box',black,0,.38,z,.64,.13,1.01);P('box',red,0,.51,z,.67,.075,1.04);
 P('cylinder',black,0,.96,z+.17,.46,.78,.46,0,PI/2);
 P('cylinder',red,0,.96,z+.00,.47,.09,.47,0,PI/2);
 P('cylinder',gold,0,.96,z+.51,.47,.045,.47,0,PI/2);
 P('cylinder',black,0,.96,z+.95,.43,.065,.43,0,PI/2);
 P('cylinder',gold,0,.96,z+1.025,.22,.045,.22,0,PI/2);P('silk','#fff3a1',0,.96,z+1.08,.15,.15,.045);
 P('box',red,0,.94,z-.61,.56,.48,.39);P('box','#8dccdc',0,1.22,z-.62,.574,.21,.23);
 P('box',black,0,1.50,z-.60,.65,.085,.47);P('box',redLight,0,1.58,z-.60,.58,.035,.40);
 P('cylinder',black,0,1.57,z+.67,.13,.34,.13);P('cylinder',black,0,1.87,z+.67,.21,.07,.21);P('cylinder',gold,0,1.79,z+.67,.145,.035,.145);
 P('silk',gold,0,1.43,z+.08,.18,.19,.18);P('cylinder',red,0,1.40,z-.14,.13,.14,.13);
 P('box',red,0,.43,z+1.09,.67,.15,.13);for(let i=-3;i<=3;i++)P('box',gold,i*.17,.39,z+1.20,.036,.13,.045,0,-.28);
 // Wheels with rotating spokes, brass hubs and a moving connecting rod.
 const spin=r.distance/.29;
 for(const side of [-1,1]){
  for(const [wz,rad,x] of [[-.72,.23,.67],[.72,.23,.67],[z-.65,.30,.62],[z+.12,.30,.62],[z+.77,.24,.62]]){
   const q=group(p,side*x,rad+.02,wz,0,spin);
   P('cylinder',black,0,0,0,rad,.075,rad,0,0,PI/2,q);P('cylinder',red,side*.077,0,0,rad*.78,.018,rad*.78,0,0,PI/2,q);
   for(let k=0;k<6;k++)P('box',gold,side*.10,0,0,.012,rad*.75,.018,0,k*PI/3,0,q);
   P('silk',gold,side*.115,0,0,.025,rad*.2,rad*.2,0,0,0,q);
  }
  P('box',steel,side*.745,.32+Math.cos(spin)*.13,z-.25+Math.sin(spin)*.13,.045,.038,.51);
 }
 // Continuous soft steam puffs, smaller while waiting, drifting back as it rolls.
 for(let i=0;i<7;i++){const u=(t*(r.phase==='travel'?.68:.43)+i/7)%1,size=.075+u*.20;
  P('silk',i%2?'#fdf4e9':'#e7eaec',Math.sin(i*1.7+t*.7)*u*.15,1.99+u*1.25,z+.67-u*(.36+r.speed*.115),size,size*.80,size*.88);
 }
}

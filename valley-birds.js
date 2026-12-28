import {pigeonModel,advanceAnimalGait} from './valley-animals.js?v=70';
import {clamp,angleLerp} from './valley-engine.js?v=70';
import {moveBody,clearLine,nearestFree} from './valley-physics.js?v=70';
import {DUCK_POND} from './valley-farm.js?v=70';
const TAU=Math.PI*2,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
import {GARDEN_DX} from './valley-layout.js?v=70';
const sites=[[7,7,false],[-7,5,true],[-20,8,true],[-24,5,false],[5,70,true],[9,72,false],[-20+GARDEN_DX,-10,false],[-22+GARDEN_DX,-8,true]];
function rand(q){q.rng=(q.rng*1664525+1013904223)>>>0;return q.rng/4294967296}
function dry(blocked,x,z,r){return blocked(x,z,r)||((x-DUCK_POND.x)/(DUCK_POND.rx+r))**2+((z-DUCK_POND.z)/(DUCK_POND.rz+r))**2<1}
export function makePigeons(blocked){
 return sites.map(([x,z,fantail],i)=>{const q={seed:i,rng:81231+i*413,anchor:{x,z},fantail,scale:.96+(i%3)*.08,phase:'ground',air:0,y:0,face:i*1.3,peck:0,walk:0,gaitPhase:0,age:0,wait:.3+i*.19,stay:4+i*.63,goal:null};
  const p=nearestFree(x,z,(x,z,r)=>dry(blocked,x,z,r),.38,6);return p?{...q,...p}:null}).filter(Boolean);
}
export function pigeonFlightPose(f,u){
 u=clamp(u,0,1);const w=smooth(u),arc=Math.sin(Math.PI*u),s=f.start,e=f.end;
 return {x:s.x+(e.x-s.x)*w+f.sx*arc,z:s.z+(e.z-s.z)*w+f.sz*arc,y:f.height*smooth(u/.25)*smooth((1-u)/.26),air:smooth(u/.11)*smooth((1-u)/.13)};
}
function chooseFlight(q,flock,blocked,cameraBlocked){
 for(let i=0;i<18;i++){
  const a=rand(q)*TAU,rad=2.5+rand(q)*5,end={x:q.anchor.x+Math.sin(a)*rad,z:q.anchor.z+Math.cos(a)*rad};
  if(dist(q,end)<3||dry(blocked,end.x,end.z,.42)||flock.some(v=>v!==q&&dist(v.flight?.end||v,end)<1.05))continue;
  const dx=end.x-q.x,dz=end.z-q.z,d=Math.hypot(dx,dz),side=(rand(q)-.5)*2.5;
  const f={start:{x:q.x,z:q.z},end,sx:dz/d*side,sz:-dx/d*side,height:3.2+rand(q)*1.7,duration:4.2+d*.35,elapsed:0};
  let good=true;for(let j=1;j<32;j++){const p=pigeonFlightPose(f,j/32);if(cameraBlocked(p.x,p.y+.35,p.z,.35)||(p.y<.8&&dry(blocked,p.x,p.z,.23))){good=false;break}}
  if(good)return f;
 }return null;
}
export function updatePigeons(flock,dt,player,blocked,cameraBlocked){
 for(const q of flock){
  if(dist(player,q.anchor)>42)continue;
  q.age+=dt;
  if(q.phase==='flight'){
   const f=q.flight;f.elapsed+=dt;const u=Math.min(1,f.elapsed/f.duration),p=pigeonFlightPose(f,u),next=pigeonFlightPose(f,Math.min(1,u+.01)),prev=pigeonFlightPose(f,Math.max(0,u-.01));
   const dx=next.x-prev.x,dz=next.z-prev.z,dy=next.y-prev.y;
   if(Math.hypot(dx,dz)>.001)q.face=angleLerp(q.face,Math.atan2(dx,dz),1-Math.exp(-dt*6));
   q.pitch=clamp(-Math.atan2(dy,Math.max(.03,Math.hypot(dx,dz))),-.35,.35);q.bank=Math.sin(u*TAU)*.14;
   Object.assign(q,p);q.peck=0;q.walk=0;
   if(u>=1){q.phase='ground';q.flight=null;q.y=q.air=q.pitch=q.bank=0;q.stay=6+rand(q)*6;q.wait=.6+rand(q);q.goal=null}
   continue;
  }
  const free=(x,z,r)=>dry(blocked,x,z,r)||Math.hypot(x-player.x,z-player.z)<r+.45||flock.some(v=>v!==q&&v.phase==='ground'&&Math.hypot(v.x-x,v.z-z)<r+.24);
  q.stay-=dt;q.wait-=dt;
  if(q.stay<=0||dist(q,player)<.85){const f=chooseFlight(q,flock,blocked,cameraBlocked);if(f){q.flight=f;q.phase='flight';q.peck=0;continue}q.stay=2+rand(q)*2}
  if(!q.goal&&q.wait<=0){for(let i=0;i<10;i++){const a=rand(q)*TAU,r=.6+rand(q)*1.7,p={x:q.x+Math.sin(a)*r,z:q.z+Math.cos(a)*r};if(dist(p,q.anchor)<7&&!free(p.x,p.z,.24)&&clearLine(q,p,free,.24)){q.goal=p;break}}if(!q.goal)q.wait=.9}
  let moved=0;
  if(q.goal){const dx=q.goal.x-q.x,dz=q.goal.z-q.z,d=Math.hypot(dx,dz);if(d>.10){const step=Math.min(d,.48*dt);moved=moveBody(q,dx/d*step,dz/d*step,free,.24).distance;if(moved>.001)q.face=angleLerp(q.face,Math.atan2(dx,dz),1-Math.exp(-dt*7));if(moved<step*.2){q.goal=null;q.wait=.8}}else{q.goal=null;q.wait=1.3+rand(q)*2.2}}
  advanceAnimalGait(q,moved,dt,.17);
  const peck=q.goal?0:Math.pow(Math.max(0,Math.sin(q.age*5+q.seed)),5);q.peck+=(peck-q.peck)*(1-Math.exp(-dt*13));
 }
}
export function drawPigeons(b,flock,t,player,quality=1){
 for(const q of flock.filter(q=>dist(q,player)<28).sort((a,b)=>dist(a,player)-dist(b,player)).slice(0,quality>.72?6:4))pigeonModel(b,q,t);
}

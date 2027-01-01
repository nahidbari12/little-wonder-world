import {pigeonModel,advanceAnimalGait} from './valley-animals.js?v=91';
import {clamp,angleLerp} from './valley-engine.js?v=91';
import {moveBody,clearLine,nearestFree} from './valley-physics.js?v=91';
import {DUCK_POND} from './valley-farm.js?v=91';
const TAU=Math.PI*2,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
import {GARDEN_DX} from './valley-layout.js?v=91';
const sites=[[7,7,false],[-7,5,true],[-20,8,true],[-24,5,false],[5,70,true],[9,72,false],[-20+GARDEN_DX,-10,false],[-22+GARDEN_DX,-8,true]];
function seedFor(i){let x=(81231+Math.imul(i+1,0x9e3779b9))>>>0;x=Math.imul(x^(x>>>16),0x85ebca6b);x=Math.imul(x^(x>>>13),0xc2b2ae35);return (x^(x>>>16))>>>0;}
function rand(q){q.rng=(q.rng*1664525+1013904223)>>>0;return q.rng/4294967296}
function dry(blocked,x,z,r){return blocked(x,z,r)||((x-DUCK_POND.x)/(DUCK_POND.rx+r))**2+((z-DUCK_POND.z)/(DUCK_POND.rz+r))**2<1}
// Each bird has a persistent personality and its own seeded decision stream,
// activity clock, walking pace, home range and wingbeat phase.
export function makePigeons(blocked){
 return sites.map(([x,z,fantail],i)=>{
  const q={seed:i,rng:seedFor(i),anchor:{x,z},fantail,scale:.96+(i%3)*.08,phase:'ground',air:0,y:0,face:i*1.3,peck:0,walk:0,gaitPhase:0,age:0,goal:null,look:0,lookTarget:0,wingPhase:i*.83,glide:0};
  q.speed=.36+rand(q)*.31;q.range=8.3+rand(q)*4.2;q.flightRate=.85+rand(q)*.4;q.flapHz=2.55+rand(q)*1.05;
  q.curiosity=.25+rand(q)*.5;q.stay=5+rand(q)*12;
  setActivity(q,['rest','forage','look','forage','rest','look','forage','rest'][i],.7+rand(q)*2.8);
  const p=nearestFree(x,z,(x,z,r)=>dry(blocked,x,z,r),.38,6);return p?{...q,...p}:null
 }).filter(Boolean);
}
function setActivity(q,name,seconds){
 q.activity=name;q.activityLeft=seconds;q.goal=null;q.peckTimer=0;q.peckDelay=.15+rand(q)*.6;
 q.lookTarget=name==='look'?(rand(q)-.5)*.85:0;
}
export function pigeonFlightPose(f,u){
 u=clamp(u,0,1);const w=smooth(u),arc=Math.sin(Math.PI*u),s=f.start,e=f.end;
 return {x:s.x+(e.x-s.x)*w+f.sx*arc,z:s.z+(e.z-s.z)*w+f.sz*arc,y:f.height*smooth(u/.25)*smooth((1-u)/.26),air:smooth(u/.11)*smooth((1-u)/.13)};
}
function chooseFlight(q,flock,blocked,cameraBlocked){
 for(let i=0;i<24;i++){
  const a=rand(q)*TAU,rad=2.6+rand(q)*(q.range-2.6),end={x:q.anchor.x+Math.sin(a)*rad,z:q.anchor.z+Math.cos(a)*rad};
  if(dist(q,end)<3||dry(blocked,end.x,end.z,.42)||flock.some(v=>v!==q&&dist(v.flight?.end||v.goal||v,end)<1.15))continue;
  const dx=end.x-q.x,dz=end.z-q.z,d=Math.hypot(dx,dz),side=(rand(q)-.5)*3.4;
  const f={start:{x:q.x,z:q.z},end,sx:dz/d*side,sz:-dx/d*side,height:2.8+rand(q)*2.3,duration:(3.5+d*.36)*q.flightRate*(.85+rand(q)*.3),elapsed:0,glideAt:.30+rand(q)*.20,glideLength:.12+rand(q)*.16};
  let good=true;for(let j=1;j<40;j++){const p=pigeonFlightPose(f,j/40);if(cameraBlocked(p.x,p.y+.35,p.z,.35)||(p.y<.8&&dry(blocked,p.x,p.z,.23))){good=false;break}
   if(flock.some(v=>v!==q&&v.flight&&Math.hypot(v.x-p.x,v.z-p.z,(v.y||0)-p.y)<.8)){good=false;break}}
  if(good)return f;
 }return null;
}
function chooseGroundActivity(q,free){
 const r=rand(q);
 if(r<.42+q.curiosity*.16){
  for(let i=0;i<16;i++){
   const a=rand(q)*TAU,d=.55+rand(q)*2.75,p={x:q.x+Math.sin(a)*d,z:q.z+Math.cos(a)*d};
   if(dist(p,q.anchor)<q.range&&!free(p.x,p.z,.24)&&clearLine(q,p,free,.24)){
    setActivity(q,'walk',d/q.speed+1);q.goal=p;return
   }
  }
 }
 if(r<.73)setActivity(q,'forage',1.8+rand(q)*3.1);
 else if(r<.88)setActivity(q,'look',.8+rand(q)*2.2);
 else setActivity(q,'rest',1.4+rand(q)*4.3);
}
function stepPigeon(q,flock,dt,player,blocked,cameraBlocked){
 q.age+=dt;
 q.wingPhase+=dt*q.flapHz*TAU;
 if(q.phase==='flight'){
  const f=q.flight;f.elapsed+=dt;const u=Math.min(1,f.elapsed/f.duration),p=pigeonFlightPose(f,u),next=pigeonFlightPose(f,Math.min(1,u+.01)),prev=pigeonFlightPose(f,Math.max(0,u-.01));
  const dx=next.x-prev.x,dz=next.z-prev.z,dy=next.y-prev.y;
  if(Math.hypot(dx,dz)>.001)q.face=angleLerp(q.face,Math.atan2(dx,dz),1-Math.exp(-dt*6));
  q.pitch=clamp(-Math.atan2(dy,Math.max(.03,Math.hypot(dx,dz))),-.35,.35);q.bank=Math.sin(u*TAU)*.14;
  q.glide=smooth((u-f.glideAt)/.07)*smooth((f.glideAt+f.glideLength-u)/.07)*.82;
  Object.assign(q,p);q.peck=0;q.walk=0;q.look*=Math.exp(-dt*7);
  if(u>=1){q.phase='ground';q.flight=null;q.y=q.air=q.pitch=q.bank=q.glide=0;q.stay=9+rand(q)*20;setActivity(q,rand(q)<.62?'look':'rest',.8+rand(q)*2.4)}
  return;
 }
 const free=(x,z,r)=>dry(blocked,x,z,r)||Math.hypot(x-player.x,z-player.z)<r+.45||flock.some(v=>v!==q&&((v.phase==='ground'&&Math.hypot(v.x-x,v.z-z)<r+.24)||(v.flight&&dist(v.flight.end,{x,z})<r+.38)));
 q.stay-=dt;q.activityLeft-=dt;
 if(q.stay<=0||dist(q,player)<.85){
  const f=chooseFlight(q,flock,blocked,cameraBlocked);
  if(f){q.flight=f;q.phase='flight';q.activity='flight';q.goal=null;q.peck=0;return}
  q.stay=2+rand(q)*3;
 }
 if(q.activityLeft<=0)chooseGroundActivity(q,free);
 let moved=0;
 if(q.activity==='walk'&&q.goal){
  const dx=q.goal.x-q.x,dz=q.goal.z-q.z,d=Math.hypot(dx,dz);
  if(d>.10){
   const step=Math.min(d,q.speed*dt);moved=moveBody(q,dx/d*step,dz/d*step,free,.24).distance;
   if(moved>.001)q.face=angleLerp(q.face,Math.atan2(dx,dz),1-Math.exp(-dt*7));
   if(moved<step*.2)setActivity(q,'look',.65+rand(q)*1.4);
  }else setActivity(q,rand(q)<.75?'forage':'rest',1.1+rand(q)*3.4);
 }
 advanceAnimalGait(q,moved,dt,.17);
 let targetPeck=0;
 if(q.activity==='forage'){
  if(q.peckTimer>0){
   q.peckTimer=Math.max(0,q.peckTimer-dt);targetPeck=Math.sin(Math.PI*(1-q.peckTimer/q.peckLength))**2;
   if(q.peckTimer===0)q.peckDelay=.14+rand(q)*.92;
  }else{
   q.peckDelay-=dt;if(q.peckDelay<=0){q.peckLength=.28+rand(q)*.27;q.peckTimer=q.peckLength}
  }
 }
 q.peck+=(targetPeck-q.peck)*(1-Math.exp(-dt*13));
 q.look+=(q.lookTarget-q.look)*(1-Math.exp(-dt*4));
}
export function updatePigeons(flock,dt,player,blocked,cameraBlocked){
 // Nearby birds update every frame. Distant birds keep their own clock even
 // while offscreen, using a 6 Hz simulation rather than freezing into a pose.
 for(const q of flock){
  q.offscreenTime=(q.offscreenTime||0)+dt;
  const near=dist(player,q)<34;if(!near&&q.offscreenTime<1/6)continue;
  const elapsed=q.offscreenTime;q.offscreenTime=0;
  const steps=Math.max(1,Math.ceil(elapsed/.05));for(let i=0;i<steps;i++)stepPigeon(q,flock,elapsed/steps,player,blocked,cameraBlocked);
 }
}
export function drawPigeons(b,flock,t,player,quality=1){
 for(const q of flock.filter(q=>dist(q,player)<28).sort((a,b)=>dist(a,player)-dist(b,player)).slice(0,quality>.72?6:4))pigeonModel(b,q,t);
}

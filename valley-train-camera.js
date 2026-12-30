// A camera director for the steam railway. Frame the actual vehicle rather than
// the player pivot, with dolly tracking in moving train space, not world lag.
import {clamp,angleLerp,lookAt,perspective,mul,transform} from './valley-engine.js?v=80';
import {trainPoint,passengerPose} from './valley-train.js?v=80';
const PI=Math.PI, dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const delta=(a,b)=>a.map((v,i)=>v-b[i]);
const at=(r,x,y,z)=>{const p=trainPoint(r,x,z);return [p.x,y,p.z]};
export function trainFramingPoints(r,hasFriend=false){
 const pts=[];
 // Chassis and carriage, cab and boiler, chimney and drifting steam; include
 // the visible silhouette rather than an unnecessarily enormous bounding box.
 for(const x of [-.94,.94])for(const z of [-1.08,3.34])pts.push(at(r,x,.04,z),at(r,x,1.18,z));
 for(const x of [-.69,.69])pts.push(at(r,x,1.64,1.48),at(r,x,1.64,2.02));
 for(const z of [1.46,2.91])for(const x of [-.31,.31])pts.push(at(r,x,3.51,z));
 for(let i=0;i<(hasFriend?3:2);i++){
  const p=passengerPose(r,i),radius=i===0?.52:.46,top=p.y+(i===0?2.28:1.48);
  for(const x of [-radius,radius])for(const z of [-radius,radius])pts.push([p.x+x,p.y+.04,p.z+z],[p.x+x,top,p.z+z]);
 }
 return pts;
}
export function projectTrainPoints(points,shot,aspect){
 const vp=mul(perspective(shot.fov,aspect,.15,105),lookAt(shot.eye,shot.target));
 return points.map(p=>{const q=transform(vp,[...p,1]);return {x:(q[0]/q[3]+1)*.5,y:(1-q[1]/q[3])*.5,depth:q[3]}});
}
// Perspective-correct framing: solve the minimum dolly distance for every
// silhouette point, including foreground depth, at the actual viewport aspect.
function fitted(points,target,az,elev,aspect,fov,rect,minDistance=0){
 const dir=[Math.sin(az)*Math.cos(elev),Math.sin(elev),Math.cos(az)*Math.cos(elev)];
 const right=[Math.cos(az),0,-Math.sin(az)],up=[-Math.sin(az)*Math.sin(elev),Math.cos(elev),-Math.cos(az)*Math.sin(elev)];
 const tan=Math.tan(fov/2);
 let distance=Math.max(minDistance,aspect<.85?7.8:5.0);
 for(const p of points){const v=delta(p,target),depth=dot(v,dir),h=dot(v,right),y=dot(v,up);
  const xLimit=(h>=0?2*rect.right-1:1-2*rect.left)*aspect*tan;
  const yLimit=(y>=0?1-2*rect.top:2*rect.bottom-1)*tan;
  distance=Math.max(distance,depth+Math.abs(h)/xLimit,depth+Math.abs(y)/yLimit);
 }
 distance+=.08;
 return {eye:target.map((v,i)=>v+dir[i]*distance),target,fov,distance,az,elev,rect};
}
function lineVisible(a,b,blocked){
 const v=delta(b,a),len=Math.hypot(...v),n=Math.max(1,Math.ceil(len/.45));
 // Ignore a very short near-subject segment (small shrubs may be next to a
 // wheel), but never allow the camera itself inside a tree or building.
 for(let i=1;i<=n;i++){const u=i/n;if(u*len<.62)continue;if(blocked(a[0]+v[0]*u,a[1]+v[1]*u,a[2]+v[2]*u,.17))return false}
 return true;
}
export function directTrainCamera(r,state,dt,{aspect=1,top=.24,bottom=.84,hasFriend=false,cameraBlocked=()=>false}={}){
 aspect=clamp(aspect,.33,3.2);const portrait=aspect<.90;
 // The HUD and touch buttons occupy the top/bottom; horizontal margins
 // deliberately leave breathing room around the cowcatcher and rear carriage.
 const rect={left:portrait?.09:.13,right:portrait?.91:.87,top:portrait?clamp(top+.035,.18,.40):.27,bottom:portrait?clamp(bottom-.025,.67,.86):.83};
 const center=at(r,0,1.64,1.11),points=trainFramingPoints(r,hasFriend);
 // Board/arrival: slightly wider profile. Travel: front-three-quarter tracking,
 // with the character's face and the smoke stack both visible.
 const desired=r.face+(r.phase==='travel'||r.phase==='brake'?.92:1.04);
 const az=state.az===undefined?desired:angleLerp(state.az,desired,1-Math.exp(-dt*3.0));
 const idealPitch=portrait?.38:.35,pitch=state.elev===undefined?idealPitch:state.elev+(idealPitch-state.elev)*(1-Math.exp(-dt*2.5)), fov=portrait?PI/3.02:PI/3.7;
 // If the needed distance grows on a turn, expand immediately to prevent
 // clipping; ease inward slowly. Translation stays locked to the train.
 const check=shot=>!cameraBlocked(...shot.eye,.30);
 let shot=null;
 const candidates=[[0,pitch],[0,pitch+.10],[0,pitch+.18],[0,pitch+.36],[.36,pitch+.12],[-.36,pitch+.12],[.72,pitch+.20],[-.72,pitch+.20],[0,pitch+.60],[1.3,pitch+.4],[-1.3,pitch+.4],[0,1.29]];
 for(const [offset,elev] of candidates){
  const a=az+offset,e=clamp(elev,.29,1.35),needed=fitted(points,center,a,e,aspect,fov,rect);
  const d=state.distance===undefined?needed.distance:Math.max(needed.distance,state.distance+(needed.distance-state.distance)*(1-Math.exp(-dt*2.6)));
  const q=fitted(points,center,a,e,aspect,fov,rect,d-.08);
  if(check(q)){shot=q;break}
 }
 // In congested scenery, prefer a high, fully framed overview to an
 // obstructed or close-in view. Neither mode uses world-space lerp lag.
 if(!shot)shot=fitted(points,center,az,1.30,aspect,fov,rect,Math.max(17,state.distance||0));
 state.az=shot.az;state.elev=shot.elev;state.distance=shot.distance;return shot;
}

// Interpolate a camera as an orbit rather than taking a straight line through
// the character. Eased FOV, target and radius have zero velocity at either end.
export function blendRailShot(from,to,progress){
 const u=clamp(progress,0,1),w=u*u*(3-2*u),mix=(a,b)=>a+(b-a)*w,offset=q=>q.eye.map((v,i)=>v-q.target[i]),a=offset(from),b=offset(to);
 const az=angleLerp(Math.atan2(a[0],a[2]),Math.atan2(b[0],b[2]),w),el=mix(Math.atan2(a[1],Math.hypot(a[0],a[2])),Math.atan2(b[1],Math.hypot(b[0],b[2]))),radius=mix(Math.hypot(...a),Math.hypot(...b)),target=from.target.map((v,i)=>mix(v,to.target[i]));
 return {target,eye:[target[0]+Math.sin(az)*Math.cos(el)*radius,target[1]+Math.sin(el)*radius,target[2]+Math.cos(az)*Math.cos(el)*radius],fov:mix(from.fov,to.fov)};
}

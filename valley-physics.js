// Collision and movement for Wonder Valley. Coordinates are in world units.
// Low decorations and paths are intentionally passable; solid scenery is not.
import {WORLD_LIMIT,coastX,POND_DX,DUCK_POND} from './valley-layout.js?v=94';
export {WORLD_LIMIT};
export const PLAYER_RADIUS=.36, PET_RADIUS=.27;
export const circle=(x,z,r,h=2,name='object')=>({kind:'ellipse',x,z,rx:r,rz:r,h,name});
export const rect=(x,z,rx,rz,yaw=0,h=2,name='object')=>({kind:'box',x,z,rx,rz,yaw,h,name});
export const ellipse=(x,z,rx,rz,h,name='object',cy=0,ry=0)=>({kind:'ellipse',x,z,rx,rz,h,name,cy,ry});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function overlaps(c,x,z,r=0){
 if(c.kind==='coast')return x-r<coastX(z);
 let dx=x-c.x,dz=z-c.z;
 if(c.kind==='box'){const co=Math.cos(c.yaw||0),si=Math.sin(c.yaw||0),u=Math.abs(dx*co-dz*si),v=Math.abs(dx*si+dz*co);return Math.hypot(Math.max(0,u-c.rx),Math.max(0,v-c.rz))<r||u<c.rx&&v<c.rz}
 return (dx/(c.rx+r))**2+(dz/(c.rz+r))**2<1;
}
export function buildCollider(item){
 const {type,x,z,rotation=0,y=0}=item;
 // Building roofs remain solid at the child's head height, even stacked.
 if(y>2)return null;
 if(type==='block')return rect(x,z,.48,.48,rotation,y+.94,type);
 if(type==='window')return rect(x,z,.48,.17,rotation,y+1.26,type);
 if(type==='planter')return circle(x,z,.38,.65,type);
 if(type==='wall')return rect(x,z,.50,.17,rotation,y+1.26,type);
 if(type==='roof')return rect(x,z,.58,.57,rotation,y+1.04,type);
 if(type==='cottage')return rect(x,z,.75,.64,rotation,1.50,type);
 if(type==='fence')return rect(x,z,.50,.08,rotation,.64,type);
 if(type==='tree')return circle(x,z,.49,1.8,type);
 if(type==='crafted-bench')return rect(x,z,.66,.30,rotation,.95,'bench');
 if(type==='shell-lantern'||type==='birdhouse')return circle(x,z,.25,1.95,type);
 if(type==='flower-arch')return rect(x,z,.50,.15,rotation,1.70,type);
 if(type==='bench')return rect(x,z,.66,.30,rotation,.95,type);
 if(type==='lamp')return circle(x,z,.23,1.9,type);
 if(type==='fountain')return circle(x,z,.49,.9,type);
 if(type==='star')return circle(x,z,.37,1.35,type);
 return null;
}
export function makeCollision(colliders,pond){
 const staticShapes=colliders.slice();let dynamicShapes=[];const cell=5,buckets=new Map(),moving=[];
 for(const c of staticShapes){if(c.kind==='coast'||/^(farm (chicken|chick|duck|sheep|cow|pig|pony)-|woodland |beach crab )/.test(c.name||'')){moving.push(c);continue}const r=Math.hypot(c.rx,c.rz)+2;for(let i=Math.floor((c.x-r)/cell);i<=Math.floor((c.x+r)/cell);i++)for(let j=Math.floor((c.z-r)/cell);j<=Math.floor((c.z+r)/cell);j++){const k=i+','+j;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(c)}}
 const nearby=(x,z)=>buckets.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[];
 function setBuilds(items){dynamicShapes=items.map(buildCollider).filter(Boolean)}
 function blocked(x,z,r=PLAYER_RADIUS){
  if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>WORLD_LIMIT-r||Math.abs(z)>WORLD_LIMIT-r)return true;
  // The farm duck pond is always closed to player, pet and mount movement.
  if(((x-DUCK_POND.x)/(DUCK_POND.rx+r))**2+((z-DUCK_POND.z)/(DUCK_POND.rz+r))**2<1)return true;
  // Dock is a deliberately walkable exception to the water boundary.
  if(pond&&((x-pond.x)/(pond.rx+r))**2+((z-pond.z)/(pond.rz+r))**2<1&&!(Math.abs(x-21-POND_DX)<.75-r*.6&&z>=-10.30))return true;
  for(const c of nearby(x,z))if(overlaps(c,x,z,r))return true;for(const c of moving)if(overlaps(c,x,z,r))return true;
  for(const c of dynamicShapes)if(overlaps(c,x,z,r))return true;
  return false;
 }
 function cameraBlocked(x,y,z,r=.15){
  for(const shapes of [nearby(x,z),moving,dynamicShapes])for(const c of shapes){
   if(c.kind==='coast'||c.name==='corn maze row'&&y>1.7||y<-.1||y>c.h+r||/^(farm (chicken|chick|duck|sheep|cow|pig|pony)-|woodland |beach crab )/.test(c.name||''))continue;
   if(c.ry){if(((x-c.x)/(c.rx+r))**2+((z-c.z)/(c.rz+r))**2+((y-c.cy)/(c.ry+r))**2<1)return true}
   else if(overlaps(c,x,z,r))return true;
  }return false;
 }
 return {blocked,cameraBlocked,setBuilds,staticShapes,get dynamicShapes(){return dynamicShapes}};
}
export function nearestFree(x,z,blocked,r=PLAYER_RADIUS,max=5){
 x=clamp(x,-WORLD_LIMIT+r,WORLD_LIMIT-r);z=clamp(z,-WORLD_LIMIT+r,WORLD_LIMIT-r);
 if(!blocked(x,z,r))return {x,z};
 for(let d=.22;d<=max;d+=.22)for(let i=0;i<24;i++){const a=i*Math.PI/12,xx=x+Math.cos(a)*d,zz=z+Math.sin(a)*d;if(!blocked(xx,zz,r))return {x:xx,z:zz}}
 return null;
}
// Small swept steps prevent tunnelling through thin fences on slow frames.
// Axis sliding keeps joystick movement smooth around corners.
export function moveBody(body,dx,dz,blocked,r=PLAYER_RADIUS){
 const ox=body.x,oz=body.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.11));
 dx/=n;dz/=n;
 for(let i=0;i<n;i++){const x=body.x+dx,z=body.z+dz;if(!blocked(x,z,r)){body.x=x;body.z=z}
 else{const canX=!blocked(x,body.z,r),canZ=!blocked(body.x,z,r);
  if(canX&&canZ){if(Math.abs(dx)>=Math.abs(dz))body.x=x;else body.z=z}
  else if(canX)body.x=x;else if(canZ)body.z=z;
  else{
   // Refine the remaining safe fraction rather than stopping a full step
   // away from a corner. This reduces visible bumps at shallow angles.
   let lo=0,hi=1;for(let j=0;j<4;j++){const f=(lo+hi)*.5;if(blocked(body.x+dx*f,body.z+dz*f,r))hi=f;else lo=f}
   if(lo>0){body.x+=dx*lo;body.z+=dz*lo}
  }
 }}
 return {distance:Math.hypot(body.x-ox,body.z-oz),blocked:Math.hypot(body.x-ox,body.z-oz)<.0001};
}
export function clearLine(a,b,blocked,r=PLAYER_RADIUS){
 const n=Math.max(1,Math.ceil(distance(a,b)/.22));for(let i=1;i<=n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,r))return false;return true;
}
// Obstacle-aware click-to-walk and pet following. Grid A* runs only when needed,
// never during every render frame. Slightly larger probe avoids corner clipping.
export function routeTo(start,end,blocked,r=PLAYER_RADIUS){
 const dest=nearestFree(end.x,end.z,blocked,r,2.2);if(!dest)return [];
 if(clearLine(start,dest,blocked,r))return [dest];
 const step=.55,lo=-WORLD_LIMIT+.5,hi=Math.floor((WORLD_LIMIT-.5-lo)/step),encode=(i,j)=>j*(hi+1)+i,decode=k=>({i:k%(hi+1),j:Math.floor(k/(hi+1))}),point=k=>{const {i,j}=decode(k);return{x:lo+i*step,z:lo+j*step}};
 const grid=(p)=>({i:clamp(Math.round((p.x-lo)/step),0,hi),j:clamp(Math.round((p.z-lo)/step),0,hi)});
 function anchor(p){const {i,j}=grid(p);let best=null,bd=99;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){let u=i+a,v=j+b;if(u<0||v<0||u>hi||v>hi)continue;const k=encode(u,v),q=point(k),d=distance(p,q);if(d<bd&&!blocked(q.x,q.z,r)&&clearLine(p,q,blocked,r)){best=k;bd=d}}return best}
 const from=anchor(start),to=anchor(dest);if(from===null||to===null)return [];
 const heap=[],scores=new Map([[from,0]]),prev=new Map(),closed=new Set();
 function push(k,f){let i=heap.length;heap.push({k,f});while(i>0){let p=(i-1)>>1;if(heap[p].f<=f)break;heap[i]=heap[p];i=p}heap[i]={k,f}}
 function pop(){const root=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let a=i*2+1;if(a+1<heap.length&&heap[a+1].f<heap[a].f)a++;if(heap[a].f>=last.f)break;heap[i]=heap[a];i=a}heap[i]=last}return root.k}
 const target=point(to),heuristic=k=>distance(point(k),target);push(from,heuristic(from));
 let count=0;
 while(heap.length&&count++<95000){const k=pop();if(closed.has(k))continue;if(k===to){let path=[dest],cur=to;while(cur!==from){path.unshift(point(cur));cur=prev.get(cur)}path.unshift(point(from));let out=[],pos=start;while(path.length){let index=0;for(let j=path.length-1;j>=0;j--)if(clearLine(pos,path[j],blocked,r)){index=j;break}const q=path[index];out.push(q);pos=q;path=path.slice(index+1)}return out}
  closed.add(k);const {i,j}=decode(k),p=point(k),g=scores.get(k);
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const u=i+a,v=j+b;if(u<0||v<0||u>hi||v>hi)continue;const n=encode(u,v);if(closed.has(n))continue;const q=point(n);if(blocked(q.x,q.z,r)||!clearLine(p,q,blocked,r))continue;const cost=g+Math.hypot(a,b)*step;if(cost<(scores.get(n)??Infinity)){scores.set(n,cost);prev.set(n,k);push(n,cost+heuristic(n))}}
 }return [];
}
// Choose an accessible companion spot, preferably beside the player's camera.
export function companionSpot(player,pet,yaw,blocked,r=PET_RADIUS,reach=1.05){
 const candidates=[];
 for(let i=0;i<16;i++){const a=yaw+Math.PI/2+i*Math.PI/8,q={x:player.x+Math.sin(a)*reach,z:player.z+Math.cos(a)*reach};if(!blocked(q.x,q.z,r)&&clearLine(player,q,blocked,r))candidates.push({q,score:distance(pet,q)+Math.abs(Math.cos(a-yaw))*.40})}
 candidates.sort((a,b)=>a.score-b.score);return candidates[0]?.q||null;
}
export function safeCamera(origin,desired,cameraBlocked){
 const dx=desired[0]-origin[0],dy=desired[1]-origin[1],dz=desired[2]-origin[2],len=Math.hypot(dx,dy,dz),n=Math.max(1,Math.ceil(len/.20));
 let last=1;for(let i=1;i<=n;i++){const f=i/n;if(cameraBlocked(origin[0]+dx*f,origin[1]+dy*f,origin[2]+dz*f)){last=Math.max(.05,(i-2)/n);break}}
 return [origin[0]+dx*last,origin[1]+dy*last,origin[2]+dz*last];
}

// Never pull the camera into the child's head. Prefer an elevated third-person
// camera to a short ray when a building or tree occludes the normal view.
export function stableCamera(origin,desired,cameraBlocked){
 const horizontal=Math.hypot(desired[0]-origin[0],desired[2]-origin[2]);
 const dx=(desired[0]-origin[0])/(horizontal||1),dz=(desired[2]-origin[2])/(horizontal||1);
 const valid=q=>{
  if(Math.hypot(q[0]-origin[0],q[1]-origin[1],q[2]-origin[2])<5.8||cameraBlocked(q[0],q[1],q[2],.35))return false;
  const safe=safeCamera(origin,q,cameraBlocked);
  return Math.hypot(safe[0]-q[0],safe[1]-q[1],safe[2]-q[2])<.05
 };
 if(valid(desired))return desired;
 for(const [rise,range] of [[2.2,1],[4.4,1],[6,1],[8,.8],[10,.65],[12,.50],[15,.36],[18,.24]]){const q=[origin[0]+dx*Math.max(2.2,horizontal*range),desired[1]+rise,origin[2]+dz*Math.max(2.2,horizontal*range)];if(valid(q))return q}
 // If the child is in an awkward corner, look down from well above rather
 // than allowing a near-zero camera distance. This is outside all village roofs.
 return [origin[0]+dx*2.2,Math.max(24,origin[1]+18),origin[2]+dz*2.2];
}

// Ease along collision-safe points rather than snapping through scenery. If
// the existing view is obstructed, prefer the nearest safe elevated fallback.
export function followCamera(origin,previous,desired,cameraBlocked,dt){
 const valid=q=>Math.hypot(...q.map((v,i)=>v-origin[i]))>=5.8&&!cameraBlocked(...q,.25)&&Math.hypot(...safeCamera(origin,q,cameraBlocked).map((v,i)=>v-q[i]))<.07;
 const next=previous.map((v,i)=>v+(desired[i]-v)*(1-Math.exp(-dt*(i===1?3.4:5.2))));
 if(valid(next))return next;
 // Search a few points along the transition, preferring the closest safe one.
 for(const f of [.25,.5,.75,1]){const q=next.map((v,i)=>v+(desired[i]-v)*f);if(valid(q))return q}
 if(valid(previous))return previous;
 return stableCamera(origin,desired,cameraBlocked)
}

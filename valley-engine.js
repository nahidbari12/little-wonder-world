import {ponyHeadMesh} from './valley-pony-face.js?v=86';
// Original miniature-world renderer. No external network resources or libraries.
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export function angleLerp(a,b,t){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t}
const TAU=Math.PI*2;
export function mul(a,b){const out=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)out[j*4+i]=a[i]*b[j*4]+a[4+i]*b[j*4+1]+a[8+i]*b[j*4+2]+a[12+i]*b[j*4+3];return out}
export function trs(x=0,y=0,z=0,sx=1,sy=1,sz=1,yaw=0,pitch=0,roll=0){
 const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch),e=Math.cos(roll),f=Math.sin(roll);
 return new Float32Array([(a*e+b*d*f)*sx,c*f*sx,(-b*e+a*d*f)*sx,0,(-a*f+b*d*e)*sy,c*e*sy,(b*f+a*d*e)*sy,0,b*c*sz,-d*sz,a*c*sz,0,x,y,z,1])
}
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
export function lookAt(eye,target){const z=norm(eye.map((x,i)=>x-target[i])),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
export function perspective(fov,a,n,f){const q=1/Math.tan(fov/2);return new Float32Array([q/a,0,0,0,0,q,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])}
export function transform(m,v){return [0,1,2,3].map(i=>m[i]*v[0]+m[i+4]*v[1]+m[i+8]*v[2]+m[i+12]*(v[3]??1))}
export function inverse(m){const a=Array.from({length:4},(_,r)=>[...Array.from({length:4},(_,c)=>m[c*4+r]),...Array.from({length:4},(_,c)=>+(r===c))]);for(let i=0;i<4;i++){let k=i;for(let j=i+1;j<4;j++)if(Math.abs(a[j][i])>Math.abs(a[k][i]))k=j;[a[i],a[k]]=[a[k],a[i]];const d=a[i][i];if(Math.abs(d)<1e-8)return null;for(let j=0;j<8;j++)a[i][j]/=d;for(let j=0;j<4;j++)if(j!==i){const f=a[j][i];for(let h=0;h<8;h++)a[j][h]-=f*a[i][h]}}return new Float32Array(Array.from({length:16},(_,i)=>a[i%4][4+Math.floor(i/4)]))}
const colors=new Map();
export function rgb(hex){if(Array.isArray(hex))return hex;if(!colors.has(hex)){let h=hex.replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');colors.set(hex,[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).concat(1))}return colors.get(hex)}
export function shade(hex,f){const q=rgb(hex);return [clamp(q[0]*f,0,1),clamp(q[1]*f,0,1),clamp(q[2]*f,0,1),1]}
function geometry(){const p=[],n=[],ix=[];return {p,n,ix,vertex(v,no){p.push(...v);n.push(...no);return p.length/3-1},tri(a,b,c){ix.push(a,b,c)},quad(a,b,c,d){ix.push(a,b,c,a,c,d)}}}
function sphere(lat=10,lon=14){const g=geometry();for(let j=0;j<=lat;j++){let phi=j/lat*Math.PI;for(let i=0;i<=lon;i++){const t=i/lon*TAU,v=[Math.sin(phi)*Math.cos(t),Math.cos(phi),Math.sin(phi)*Math.sin(t)];g.vertex(v,v)}}for(let j=0;j<lat;j++)for(let i=0;i<lon;i++){let a=j*(lon+1)+i;g.quad(a,a+lon+1,a+lon+2,a+1)}return g}
// Continuous lamb fleece: small overlapping soft scallops carved into one surface.
function fleeceGeometry(){
 const centers=[];for(let i=0;i<48;i++){const y=1-2*(i+.5)/48,r=Math.sqrt(1-y*y),a=i*2.399963;centers.push([Math.cos(a)*r,y,Math.sin(a)*r])}
 function surface(phi,t){const n=[Math.sin(phi)*Math.cos(t),Math.cos(phi),Math.sin(phi)*Math.sin(t)];let q=0;for(const c of centers)q+=Math.exp((dot(n,c)-1)*44);const r=.975+.065*q;return n.map(v=>v*r)}
 const g=geometry(),N=32,M=48;for(let j=0;j<=N;j++)for(let i=0;i<=M;i++){const phi=j/N*Math.PI,t=i/M*TAU,v=surface(phi,t),a=surface(phi+.001,t),b=surface(phi,t+.001);let no=norm(cross(a.map((x,k)=>x-v[k]),b.map((x,k)=>x-v[k])));if(dot(no,v)<0)no=no.map(x=>-x);if(j===0||j===N)no=norm(v);g.vertex(v,no)}
 for(let j=0;j<N;j++)for(let i=0;i<M;i++){const a=j*(M+1)+i;g.quad(a,a+M+1,a+M+2,a+1)}return g
}
// Tapered uninterrupted swan neck, sweeping back from the breast and then
// curving forward into the crown. The head overlaps the last ring.
export function swanNeckMesh(){
 const g=geometry(),N=40,M=20;
 const bez=(a,b,c,d,u)=>a*(1-u)**3+3*b*u*(1-u)**2+3*c*u*u*(1-u)+d*u**3;
 const center=u=>[0,bez(.46,.92,1.70,1.49,u),bez(.50,.12,.10,.40,u)];
 const deriv=(a,b,c,d,u)=>3*((b-a)*(1-u)**2+2*(c-b)*u*(1-u)+(d-c)*u*u);
 for(let j=0;j<=N;j++){const u=j/N,c=center(u),dy=deriv(.46,.92,1.70,1.49,u),dz=deriv(.50,.12,.10,.40,u),len=Math.hypot(dy,dz),r=.173-.077*u+.012*Math.sin(u*Math.PI);
  for(let i=0;i<=M;i++){const a=i/M*TAU,x=Math.cos(a),s=Math.sin(a),no=[x,-s*dz/len,s*dy/len];g.vertex(c.map((v,k)=>v+r*no[k]),no)}}
 for(let j=0;j<N;j++)for(let i=0;i<M;i++){const a=j*(M+1)+i;g.quad(a,a+M+1,a+M+2,a+1)}return g
}
export function swanBodyMesh(){
 const g=geometry(),N=40,M=32;
 const surf=(u,a)=>{
  const span=Math.max(.001,Math.sin(Math.PI*u))**.63;
  const y=.435+.065*Math.cos(Math.PI*u)+.16*u**5;
  const rx=(.42+.085*Math.sin(Math.PI*u))*span,ry=(.315+.055*Math.cos(Math.PI*u))*span;
  return [rx*Math.cos(a),y+ry*Math.sin(a),.77-1.86*u];
 };
 for(let j=0;j<=N;j++)for(let i=0;i<=M;i++){
  const u=j/N,a=i/M*TAU,v=surf(u,a),p=surf(Math.max(0,u-.001),a),q=surf(Math.min(1,u+.001),a),r=surf(u,a+.001),s=surf(u,a-.001);
  g.vertex(v,norm(cross(q.map((x,k)=>x-p[k]),r.map((x,k)=>x-s[k]))));
 }
 for(let j=0;j<N;j++)for(let i=0;i<M;i++){const a=j*(M+1)+i;g.quad(a,a+M+1,a+M+2,a+1)}return g
}
// One sculpted, cupped wing, with fine feather scallops along the upper
// trailing margin. Its vertical scale changes continuously as the swan wades.
export function swanSailMesh(){
 const g=geometry(),N=64,M=40;
 const surf=(u,a)=>{
  const h=Math.max(.001,Math.sin(Math.PI*u)),span=h**.63;
  const top=.045+.72*span*(.75+.46*u)+.14*u,bot=-.145+.14*u;
  const feather=.012*Math.sin(u*TAU*7)*Math.max(0,Math.sin(a))**5*h;
  // Broad, shallow feather relief carved into the closed wing itself.
  // No tiny disconnected ovals or exposed floating feather tips.
  const contour=u+.10*Math.sin(a)-.055*Math.sin(2*a);
  const row=Math.sin(a),band=.50+.50*Math.cos((row+.10)*TAU*1.65);
  const relief=.0052*Math.cos(contour*TAU*8+band*.8)*h*Math.abs(Math.cos(a))**3*(.36+.64*band);
  const taper=Math.max(.005,Math.min(1,h*8));
  return [(.018+.155*h**.61+relief)*Math.cos(a)*taper, (top+bot)/2+((top-bot)/2+feather)*Math.sin(a)*taper,.47-1.17*u];
 };
 for(let j=0;j<=N;j++)for(let i=0;i<=M;i++){
  const u=j/N,a=i/M*TAU,v=surf(u,a),p=surf(Math.max(0,u-.001),a),q=surf(Math.min(1,u+.001),a),r=surf(u,a+.001),s=surf(u,a-.001);
  const n=norm(cross(q.map((x,k)=>x-p[k]),r.map((x,k)=>x-s[k])));g.vertex(v,n);
 }
 for(let j=0;j<N;j++)for(let i=0;i<M;i++){const a=j*(M+1)+i;g.quad(a,a+M+1,a+M+2,a+1)}return g
}
// Soft tapered, flattened feather; local +Z is the pointed tip.
export function swanFeatherMesh(){
 const g=geometry(),N=14,M=12;
 const surface=(u,a)=>{const h=Math.max(.001,Math.sin(Math.PI*u))**(.60+.50*u);return [h*Math.cos(a),.92*h*Math.sin(a),2*u-1]};
 for(let j=0;j<=N;j++)for(let i=0;i<=M;i++){const u=j/N,a=i/M*TAU,v=surface(u,a),q=surface(Math.min(1,u+.001),a),p=surface(Math.max(0,u-.001),a),s=surface(u,a+.001),r=surface(u,a-.001),n=norm(cross(s.map((x,k)=>x-r[k]),q.map((x,k)=>x-p[k])));g.vertex(v,n)}
 for(let j=0;j<N;j++)for(let i=0;i<M;i++){const a=j*(M+1)+i;g.quad(a,a+1,a+M+2,a+M+1)}return g
}
function box(){const g=geometry();for(const [no,u,v] of [[[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]]){const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>g.vertex(no.map((x,i)=>x+u[i]*a+v[i]*b),no));g.quad(...q)}return g}
function cylinder(top=1,bot=1,segments=18){const g=geometry();for(let i=0;i<=segments;i++){let t=i/segments*TAU,c=Math.cos(t),s=Math.sin(t),no=norm([c,(bot-top)/2,s]);g.vertex([bot*c,-1,bot*s],no);g.vertex([top*c,1,top*s],no)}for(let i=0;i<segments;i++){let a=i*2;g.quad(a,a+1,a+3,a+2)}for(const [radius,y,no] of [[bot,-1,[0,-1,0]],[top,1,[0,1,0]]]){if(radius<=0)continue;let a=g.vertex([0,y,0],no);for(let i=0;i<=segments;i++){const t=i/segments*TAU;g.vertex([Math.cos(t)*radius,y,Math.sin(t)*radius],no)}for(let i=0;i<segments;i++)g.tri(a,a+i+1,a+i+2)}return g}
function roof(){const g=geometry();const A=[-1,-1,-1],B=[1,-1,-1],C=[1,-1,1],D=[-1,-1,1],E=[0,1,-1],F=[0,1,1];for(const [pts,no] of [[[A,B,E],[0,0,-1]],[[D,F,C],[0,0,1]],[[A,E,F,D],norm([-2,1,0])],[[E,B,C,F],norm([2,1,0])],[[A,D,C,B],[0,-1,0]]]){let q=pts.map(v=>g.vertex(v,no));q.length===3?g.tri(...q):g.quad(...q)}return g}
function star(){const g=geometry(),pts=[];for(let i=0;i<10;i++){const a=Math.PI/2+i*TAU/10,r=i%2?.46:1;pts.push([Math.cos(a)*r,Math.sin(a)*r])}for(const z of [-.24,.24]){const no=[0,0,Math.sign(z)],a=g.vertex([0,0,z],no),q=pts.map(p=>g.vertex([...p,z],no));for(let i=0;i<10;i++)g.tri(a,q[i],q[(i+1)%10])}for(let i=0;i<10;i++){let a=pts[i],b=pts[(i+1)%10],no=norm([b[1]-a[1],a[0]-b[0],0]),q=[[...a,-.24],[...b,-.24],[...b,.24],[...a,.24]].map(v=>g.vertex(v,no));g.quad(...q)}return g}
function disc(){const g=geometry(),a=g.vertex([0,0,0],[0,1,0]);for(let i=0;i<=32;i++){let t=i/32*TAU;g.vertex([Math.cos(t),0,Math.sin(t)],[0,1,0])}for(let i=0;i<32;i++)g.tri(a,i+1,i+2);return g}
// High-resolution round water and a notched leaf, both in the horizontal plane.
export function pondDiscMesh(notched=false){
 const g=geometry(),no=[0,1,0],a=g.vertex([0,0,0],no),N=96;
 const gap=notched?.22:0;
 for(let i=0;i<=N;i++){const t=gap+(TAU-2*gap)*i/N;
  const r=notched?1-.026*Math.sin(t*5):1;g.vertex([Math.cos(t)*r,0,Math.sin(t)*r],no)}
 for(let i=0;i<N;i++)g.tri(a,i+2,i+1);return g;
}
// Smooth, single-piece farm legs and rounded hooves, rather than stacked balls.
function farmLimb(hoof=false){
 const g=geometry(),N=20,profile=hoof?[[.01,-1],[.66,-1],[.88,-.87],[1,-.40],[.96,.30],[.77,.80],[.38,1],[.01,1]]:[[.01,-1],[.70,-.99],[.79,-.78],[.68,-.20],[.74,.28],[1,.72],[.82,.94],[.01,1]];
 for(let j=0;j<profile.length;j++){let [r,y]=profile[j],a=profile[Math.max(0,j-1)],b=profile[Math.min(profile.length-1,j+1)];for(let i=0;i<=N;i++){let t=i/N*TAU,c=Math.cos(t),q=Math.sin(t);g.vertex([r*c,y,r*q],norm([(b[1]-a[1])*c,a[0]-b[0],(b[1]-a[1])*q]))}}
 for(let j=0;j<profile.length-1;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i;g.quad(a,a+1,a+N+2,a+N+1)}return g
}
// Irregular spots follow the actual curved hide, with no raised black bulbs.
function cowCoat(face=false){const g=geometry(),spots=face?[[[-.54,.44,.72],.34,.40,1]]:[[[.94,.13,-.30],.47,.45,1],[[.65,.55,.53],.38,.32,2],[[-.93,.25,.28],.42,.52,3],[[-.65,.42,-.63],.32,.36,4],[[.02,.76,-.65],.37,.33,5]];
 for(const [center,rx,ry,seed] of spots){const n=norm(center),u=norm(cross([0,1,0],n)),v=cross(n,u),N=32,M=6,start=g.p.length/3;
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){let a=i/N*TAU,r=j/M*(1+.15*Math.sin(a*3+seed)+.10*Math.cos(a*5-seed)),q=norm(n.map((e,k)=>e+r*(u[k]*rx*Math.cos(a)+v[k]*ry*Math.sin(a))));g.vertex(q.map(x=>1.008*x),q)}
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=start+j*(N+1)+i;g.quad(a,a+1,a+N+2,a+N+1)}
 }return g
}
// Surface-fitted zoo markings: stripes conform to the torso rather than
// floating above the fur as separate blobs.
export function zooStripeMesh(tiger=false){
 const g=geometry(),N=28,M=5;
 for(const center of [-.76,-.45,-.12,.20,.51,.77]){
  const start=g.p.length/3;
  for(let j=0;j<=N;j++)for(let k=0;k<=M;k++){
   const a=(tiger?-1.25:0)+(tiger?Math.PI*1.8:TAU)*j/N,u=j/N;
   const z=clamp(center+.065*Math.sin(a*2+center*3)+(k/M-.5)*(tiger?.13:.15)*(tiger?(.35+.65*Math.sin(Math.PI*u)):(.8+.20*Math.cos(a*2))),-.98,.98),r=Math.sqrt(1-z*z),v=[r*Math.cos(a),r*Math.sin(a),z];
   g.vertex(v.map(x=>x*1.009),v);
  }for(let j=0;j<N;j++)for(let k=0;k<M;k++){const a=start+j*(M+1)+k;g.quad(a,a+M+1,a+M+2,a+1)}
 }return g;
}
export function zooGiraffeMesh(){
 const g=geometry(),N=8,M=3;
 for(let r=0;r<5;r++)for(let j=0;j<7;j++){const phi=.32+r*.60,theta=(j+(r%2)*.5)*TAU/7,n=[Math.sin(phi)*Math.cos(theta),Math.cos(phi),Math.sin(phi)*Math.sin(theta)],u=norm(cross([0,1,0],n)),v=cross(n,u),start=g.p.length/3;
  for(let k=0;k<=M;k++)for(let i=0;i<=N;i++){const a=i/N*TAU,d=k/M*(.23+.035*Math.cos(a*5+r+j)),q=norm(n.map((x,l)=>x+d*(u[l]*Math.cos(a)+v[l]*Math.sin(a))));g.vertex(q.map(x=>1.009*x),q)}for(let k=0;k<M;k++)for(let i=0;i<N;i++){const a=start+k*(N+1)+i;g.quad(a,a+1,a+N+2,a+N+1)}
 }return g
}
// Continuous tapered, curved tails. Colored bands are a thin overlay on
// exactly the same surface, so the silhouette stays smooth at every angle.
export function zooTailMesh(bands=false,cat=false){
 const g=geometry(),N=28,M=16;
 const surface=(t,a,offset=1)=>{const y=cat?-.12*t+.43*t*t:.06+.36*t*t,z=-.07-(cat?.57:.82)*t,dy=cat?-.12+.86*t:.72*t,dz=cat?-.57:-.82,axis=norm([0,-dz,dy]),r=(cat?.060:.155)*(1-(cat?.18:.54)*t)*Math.min(1,Math.sqrt(Math.max(.001,(1-t)*18))),v=[Math.cos(a),axis[1]*Math.sin(a),axis[2]*Math.sin(a)];return {p:[v[0]*r*offset,y+v[1]*r*offset,z+v[2]*r*offset],v}}
 const patch=(lo,hi)=>{const start=g.p.length/3;for(let j=0;j<=N;j++)for(let k=0;k<=M;k++){const {p,v}=surface(lo+(hi-lo)*j/N,k/M*TAU,bands?1.010:1);g.vertex(p,v)}for(let j=0;j<N;j++)for(let k=0;k<M;k++){const a=start+j*(M+1)+k;g.quad(a,a+M+1,a+M+2,a+1)}};
 if(bands)for(const t of [.17,.39,.61,.83])patch(t,t+.095);else patch(0,1);return g
}
export function zooTrunkMesh(){const g=geometry(),N=24,M=16;for(let j=0;j<=N;j++){const t=j/N,y=-.78*t+.20*t**4,z=.14+.48*t*t,r=.17*(1-.55*t),dy=-.78+.80*t**3,dz=.96*t,no=norm([0,dz,-dy]);for(let k=0;k<=M;k++){const a=k/M*TAU,v=[Math.cos(a),no[1]*Math.sin(a),no[2]*Math.sin(a)];g.vertex([v[0]*r,y+v[1]*r,z+v[2]*r],v)}}for(let j=0;j<N;j++)for(let k=0;k<M;k++){const a=j*(M+1)+k;g.quad(a,a+M+1,a+M+2,a+1)}return g}
// Rounded, recessed stone basin with smooth lathed surface and a rolled lip.
function fountainBasin(){
 const g=geometry(),profile=[[.05,-1],[.69,-1],[.78,-.91],[.88,-.60],[.95,-.16],[.98,.48],[1,.72],[.99,.90],[.95,1],[.90,.96],[.87,.75],[.85,.35],[.78,-.14],[.64,-.42],[.05,-.42]],N=48;
 for(let j=0;j<profile.length;j++){const [r,y]=profile[j],a=profile[Math.max(0,j-1)],b=profile[Math.min(profile.length-1,j+1)],dr=b[0]-a[0],dy=b[1]-a[1];for(let k=0;k<=N;k++){const t=k/N*TAU,c=Math.cos(t),q=Math.sin(t);g.vertex([r*c,y,r*q],norm([dy*c,-dr,dy*q]))}}
 for(let j=0;j<profile.length-1;j++)for(let k=0;k<N;k++){const a=j*(N+1)+k;g.quad(a,a+1,a+N+2,a+N+1)}return g
}
function fountainRing(thickness=.025){const g=geometry(),N=48,M=8;for(let i=0;i<=N;i++){const a=i/N*TAU,c=Math.cos(a),s=Math.sin(a);for(let j=0;j<=M;j++){let t=j/M*TAU,r=1-thickness+thickness*Math.cos(t);g.vertex([r*c,Math.sin(t),r*s],norm([Math.cos(t)*c,Math.sin(t),Math.cos(t)*s]))}}for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j;g.quad(a,a+1,a+M+2,a+M+1)}return g}
// Tube along a continuous parabolic arc, tapered toward the landing point.
function fountainJet(spray=false){const g=geometry(),N=18,M=8;for(let i=0;i<=N;i++){const u=i/N,y=spray?3.8*u-4.8*u*u:1.10*u-2.10*u*u,dy=spray?3.8-9.6*u:1.10-4.20*u,nn=norm([0,1,-dy]),r=.050*(1-.38*u);for(let j=0;j<=M;j++){const a=j/M*TAU,v=[Math.cos(a),nn[1]*Math.sin(a),nn[2]*Math.sin(a)];g.vertex([r*v[0],y+r*v[1],u+r*v[2]],v)}}for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j;g.quad(a,a+1,a+M+2,a+M+1)}return g}
// Face materials use existing original studio portraits projected onto curved
// three-dimensional heads. The x/y mapping stays attached to the model as it turns.
export const FACE_MATERIALS={
 ...Object.fromEntries(Array.from({length:6},(_,i)=>['face'+i,{src:'assets/doll-face-'+i+'.webp',uv:[.105,.025,.79,.93],eye:[.300,.607,.700,.607],radius:[.102,.099]}])),
 petface0:{src:'assets/pet-mascot-0.webp',uv:[.145,.128,.72,.536],eye:[.371,.407,.668,.382],radius:[.086,.088]},
 petface1:{src:'assets/pet-mascot-1.webp',uv:[.230,.075,.55,.545],eye:[.369,.382,.646,.364],radius:[.081,.082]},
 petface2:{src:'assets/pet-mascot-2.webp',uv:[.220,.104,.565,.515],eye:[.363,.374,.640,.361],radius:[.081,.085]},
 petface3:{src:'assets/pet-mascot-3.webp',uv:[.151,.101,.70,.544],eye:[.368,.400,.654,.399],radius:[.096,.093]},
 petface4:{src:'assets/pet-mascot-4.webp',uv:[.192,.125,.62,.492],eye:[.357,.377,.672,.369],radius:[.083,.083]}
};
function sculptedHead(pet=false){const g=sphere(24,32);for(let i=0;i<g.p.length;i+=3){const y=g.p[i+1],z=g.p[i+2],x=g.p[i];const cheek=1+(pet?.13:.055)*Math.exp(-(((y+.30)*3)**2));g.p[i]=x*cheek;g.p[i+2]=z*(1+(pet?.06:.03)*Math.exp(-(((y+.25)*3)**2)));}return g}
// Silky continuous locks: a gently curled strand with a smooth tapered tube.
function hairLock(){const g=geometry(),N=24,M=12;for(let j=0;j<=N;j++){let t=j/N,a=t*Math.PI*1.45-.8,cx=Math.sin(a)*.44,cy=1-2*t,cz=Math.cos(a)*.21,r=.31*(.65+.35*Math.sin(Math.PI*t));for(let i=0;i<=M;i++){let q=i/M*TAU;g.vertex([cx+r*Math.cos(q),cy,cz+r*Math.sin(q)],[Math.cos(q),.12*Math.cos(t*Math.PI),Math.sin(q)])}}for(let j=0;j<N;j++)for(let i=0;i<M;i++){let a=j*(M+1)+i;g.quad(a,a+M+1,a+M+2,a+1)}return g}
function kittenEar(){const g=sphere(18,24);for(let i=0;i<g.p.length;i+=3){const y=g.p[i+1];g.p[i]*=.79-.36*y;g.p[i+2]*=.83-.29*y;}return g}
function curledTail(){const g=geometry(),N=26,M=14;for(let j=0;j<=N;j++){const t=j/N,a=t*1.8,cx=.18*Math.sin(a),cy=t*1.65,cz=-.60*Math.sin(a),r=.43*(1-.48*t)*Math.min(1,Math.sqrt((1-t)*12));for(let i=0;i<=M;i++){const q=i/M*TAU;g.vertex([cx+r*Math.cos(q),cy,cz+r*Math.sin(q)],[Math.cos(q),.10,Math.sin(q)])}}for(let j=0;j<N;j++)for(let i=0;i<M;i++){let a=j*(M+1)+i;g.quad(a,a+M+1,a+M+2,a+1)}return g}
function dressShape(){const g=geometry(),N=20,M=48;for(let j=0;j<=N;j++){let t=j/N,y=1-2*t,r=.47+.53*Math.pow(t,.76);for(let i=0;i<=M;i++){let a=i/M*TAU,fold=1+.065*Math.cos(a*10)*t,rr=r*fold;g.vertex([Math.cos(a)*rr,y+.055*Math.cos(a*10)*t**3,Math.sin(a)*rr],norm([Math.cos(a),.40+.16*Math.cos(a*10)*t,Math.sin(a)]))}}for(let j=0;j<N;j++)for(let i=0;i<M;i++){let a=j*(M+1)+i;g.quad(a,a+M+1,a+M+2,a+1)}return g}
// Thin sculpted forewing / hindwing meshes with a softly rounded silhouette.
// Each is rooted at the thorax (x=0), so flapping uses a real shared hinge.
export function butterflyWing(hind=false){
 const g=geometry(),pts=hind?[[0,0],[.18,-.06],[.47,-.03],[.71,-.15],[.78,-.36],[.66,-.56],[.47,-.60],[.27,-.46],[.09,-.18]]:[[0,0],[.15,.27],[.40,.49],[.70,.52],[.91,.39],[.98,.16],[.84,-.06],[.60,-.19],[.32,-.15]];
 const outline=[];for(let i=0;i<pts.length;i++){const A=pts[(i+pts.length-1)%pts.length],B=pts[i],C=pts[(i+1)%pts.length],D=pts[(i+2)%pts.length];for(let j=0;j<4;j++){const t=j/4;outline.push(B.map((v,k)=>.5*((2*v)+(-A[k]+C[k])*t+(2*A[k]-5*v+4*C[k]-D[k])*t*t+(-A[k]+3*v-3*C[k]+D[k])*t*t*t)))}}
 for(const side of [-1,1]){const center=g.vertex([hind?.38:.44,side*.012,hind?-.27:.15],[0,side,0]),ring=outline.map(([x,z])=>g.vertex([Math.max(0,x),side*.012,z],[0,side,0]));for(let i=0;i<ring.length;i++)g.tri(center,ring[i],ring[(i+1)%ring.length])}
 return g;
}
// Original pigeon sculpt: one tapered feathered wing, with bands conforming
// exactly to its curved surface, and a continuous rounded fantail.
function pigeonWingSurface(phi,a){
 const y=Math.cos(phi),r=Math.sin(phi),t=(y+1)*.5;
 return [r*Math.cos(a)*(.84+.16*t),y,r*Math.sin(a)*(.74+.26*t)+.14*y];
}
function pigeonWingMesh(bands=false){
 const g=geometry(),surface=(phi,a,raised=1)=>pigeonWingSurface(phi,a).map(v=>v*raised);
 const sample=(phi,a,raised)=>{const v=surface(phi,a,raised),u=surface(phi+.001,a,raised),w=surface(phi,a+.001,raised);let n=norm(cross(u.map((x,i)=>x-v[i]),w.map((x,i)=>x-v[i])));if(dot(n,v)<0)n=n.map(x=>-x);if(Math.sin(phi)<.00001)n=[0,1,0];g.vertex(v,n)};
 if(!bands){const N=30,M=36;for(let j=0;j<=N;j++)for(let i=0;i<=M;i++)sample(j/N*Math.PI,i/M*TAU,1);for(let j=0;j<N;j++)for(let i=0;i<M;i++){const a=j*(M+1)+i;g.quad(a,a+M+1,a+M+2,a+1)}}
 else for(const center of [1.72,2.12]){const start=g.p.length/3,N=5,M=28;for(let j=0;j<=N;j++)for(let i=0;i<=M;i++){const a=-1.43+2.86*i/M,phi=center+(j/N-.5)*.18+.10*Math.sin(a)**2;sample(phi,a,1.013)}for(let j=0;j<N;j++)for(let i=0;i<M;i++){const a=start+j*(M+1)+i;g.quad(a,a+M+1,a+M+2,a+1)}}
 return g;
}
function fanTailMesh(){
 const g=geometry(),N=20,M=88;
 const surface=(r,u,side)=>{const angle=(u-.5)*2.57,scallop=.5+.5*Math.cos(u*11*TAU),rim=1-.045*scallop*r**5;
  return [Math.sin(angle)*r*rim,Math.cos(angle)*r*rim+.10*r, -.22*r-.12*r*r+.07*Math.cos(angle)*r+.024*side*Math.sin(Math.PI*r)+.012*Math.cos(u*11*TAU)*r*r];};
 for(const side of [-1,1]){const start=g.p.length/3;for(let j=0;j<=N;j++)for(let i=0;i<=M;i++){const r=Math.max(.003,j/N),u=i/M,v=surface(r,u,side),a=surface(r+.001,u,side),b=surface(r,u+.001,side);let n=norm(cross(a.map((x,k)=>x-v[k]),b.map((x,k)=>x-v[k])));if(n[2]*side<0)n=n.map(x=>-x);g.vertex(v,n)}for(let j=0;j<N;j++)for(let i=0;i<M;i++){const a=start+j*(M+1)+i;g.quad(a,a+M+1,a+M+2,a+1)}}
 return g;
}
// A bird's open wing is a thin cambered feather surface, not an elongated ball.
export function pigeonFlightWingMesh(primary=false){
 const g=geometry(),N=24,M=24;
 function surface(u,v,side){
  const span=Math.max(.01,Math.sin(Math.PI*(.11+.89*u))**.60),leading=primary?.10-.36*u:.25-.18*u;
  const trailing=(primary?-.49:-.47)-.06*Math.sin(Math.PI*u)+.055*Math.cos(u*5*TAU)*Math.sin(Math.PI*u)**.75;
  const z=(leading*(1-v)+trailing*v)*span-.08*u;
  const camber=.055*Math.sin(Math.PI*v)*span,thickness=.036*Math.sin(Math.PI*v)*span;
  return[u,camber+side*thickness,z];
 }
 for(const side of [-1,1]){const start=g.p.length/3;for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
  const u=i/N,v=j/M,p=surface(u,v,side),a=surface(Math.min(.99999,u+.001),v,side),c=surface(u,Math.min(.99999,v+.001),side);let no=norm(cross(a.map((x,k)=>x-p[k]),c.map((x,k)=>x-p[k])));if(no[1]*side<0)no=no.map(x=>-x);if(!Math.hypot(...no))no=[0,side,0];g.vertex(p,no);
 }for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=start+i*(M+1)+j;g.quad(a,a+M+1,a+M+2,a+1)}}
 return g;
}
export function batch(){return {terrain:[],ground:[],shadow:[],sphere:[],silk:[],fleece:[],storyEye:[],ponyHead:[],ponyEye:[],lock:[],ear:[],tail:[],dress:[],box:[],cylinder:[],cone:[],skirt:[],roof:[],wingUpper:[],wingLower:[],star:[],disc:[],fountainBasin:[],fountainRing:[],fountainJet:[],fountainSpray:[],farmLeg:[],farmHoof:[],cowCoat:[],cowFaceCoat:[],lahoreBody:[],pondBank:[],pondWater:[],pondLily:[],swanNeck:[],swanBody:[],swanSail:[],swanFeather:[],pigeonWing:[],pigeonBands:[],fantail:[],pigeonFlightWing:[],pigeonPrimary:[],zooZebra:[],zooTiger:[],zooGiraffe:[],zooTrunk:[],zooTail:[],zooTailBands:[],zooCatTail:[],zooCatBands:[],...Object.fromEntries(Object.keys(FACE_MATERIALS).map(k=>[k,[]]))}}
export function part(b,mesh,color,x,y,z,sx=1,sy=1,sz=1,yaw=0,pitch=0,roll=0,parent=null){const m=trs(x,y,z,sx,sy,sz,yaw,pitch,roll);const matrix=parent?mul(parent,m):m;b[mesh].push({m:matrix,color:rgb(color),r:Math.max(Math.hypot(matrix[0],matrix[1],matrix[2]),Math.hypot(matrix[4],matrix[5],matrix[6]),Math.hypot(matrix[8],matrix[9],matrix[10]))*1.8})}
export function group(parent,x=0,y=0,z=0,yaw=0,pitch=0,roll=0,scale=1){const m=trs(x,y,z,scale,scale,scale,yaw,pitch,roll);return parent?mul(parent,m):m}
// Keep a multi-part model visible or hidden as one unit. Bounds are computed
// from its final world transforms, after any district relocation.
export const scenerySnapshot=b=>Object.fromEntries(Object.entries(b).map(([k,v])=>[k,v.length]));
export function markScenery(b,start,kind){
 const scenery={kind};
 for(const [k,items] of Object.entries(b))for(let i=start[k]||0;i<items.length;i++)items[i].scenery=scenery;
 return scenery;
}
export function prepareScenery(b){
 const groups=new Map();
 for(const [k,items] of Object.entries(b))for(const o of items){
  if(!o.scenery||k==='shadow'||k==='ground'||k==='terrain')continue;
  let bounds=groups.get(o.scenery);
  if(!bounds){bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};groups.set(o.scenery,bounds)}
  const m=o.m,pad=o.wind?o.wind.strength+.03:.03;
  for(let i=0;i<3;i++){const span=Math.abs(m[i])+Math.abs(m[i+4])+Math.abs(m[i+8])+pad;
   bounds.min[i]=Math.min(bounds.min[i],m[12+i]-span);bounds.max[i]=Math.max(bounds.max[i],m[12+i]+span)}
 }
 for(const [g,bounds] of groups){g.bounds=bounds;g.center=bounds.min.map((v,i)=>(v+bounds.max[i])/2);g.radius=Math.hypot(...bounds.max.map((v,i)=>v-g.center[i]))+.4;}
 return [...groups.keys()];
}
export function sceneryVisible(vp,x,y,z,r){
 const w=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];if(w<-r||w>56+r)return false;
 const px=vp[0]*x+vp[4]*y+vp[8]*z+vp[12],py=vp[1]*x+vp[5]*y+vp[9]*z+vp[13];
 return Math.abs(px)<w+r*2.6&&Math.abs(py)<w+r*2.6;
}
// Static geometry is indexed once by locality. The enlarged valley need not
// traverse every distant flower, tree or fence component every video frame.
export function partitionStatic(b,size=24){
 const cells=new Map();
 for(const [mesh,items] of Object.entries(b)){
  if(mesh==='ground'||mesh==='terrain')continue;
  for(const o of items){const g=o.scenery,pt=g?.bounds?g.center:[o.m[12],o.m[13],o.m[14]],r=g?.bounds?g.radius:o.r||1;
   const ix=Math.floor(pt[0]/size),iz=Math.floor(pt[2]/size),key=ix+','+iz;
   if(!cells.has(key))cells.set(key,{center:[(ix+.5)*size,2,(iz+.5)*size],radius:0,items:{}});
   const cell=cells.get(key);cell.radius=Math.max(cell.radius,Math.hypot(...pt.map((v,i)=>v-cell.center[i]))*2+r+.4);(cell.items[mesh]??=[]).push(o);
  }
 }return [...cells.values()];
}
export function visibleStaticChunks(chunks,vp){return chunks.filter(q=>sceneryVisible(vp,...q.center,q.radius))}
// Ray segment / box intersection. Only scenery between the camera and a
// subject point is concealed, never objects merely behind the train.
export function blocksScenery(bounds,eye,point,pad=.12){
 let lo=0,hi=.995;
 for(let i=0;i<3;i++){const d=point[i]-eye[i],a=bounds.min[i]-pad,b=bounds.max[i]+pad;
  if(Math.abs(d)<1e-7){if(eye[i]<a||eye[i]>b)return false;continue}
  const u=(a-eye[i])/d,v=(b-eye[i])/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(lo>hi)return false;
 }
 return hi>=lo;
}
export function hiddenScenery(groups,eye,points){
 const hidden=new Set(),min=eye.slice(),max=eye.slice();
 for(const p of points)for(let i=0;i<3;i++){min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i])}
 for(const g of groups){const b=g.bounds;if(!b||b.min.some((v,i)=>v>max[i]+.12||b.max[i]<min[i]-.12))continue;
  if(points.some(p=>blocksScenery(b,eye,p)))hidden.add(g);
 }
 return hidden;
}
// White cheek patches frame the tapered brown Lahore forehead stripe.
const LAHORE_FACE={tipY:-.28,tipFade:-.18,minWidth:.23,extraWidth:.33,edge:.06,startY:-.15,endY:.78};
export function lahoreFaceWhite(x,y,z){
 const smooth=(a,b,v)=>{const u=clamp((v-a)/(b-a),0,1);return u*u*(3-2*u)};
 const m=LAHORE_FACE, width=m.minWidth+m.extraWidth*smooth(m.startY,m.endY,y);
 const stripe=(1-smooth(width,width+m.edge,Math.abs(x)))*smooth(m.tipY,m.tipFade,y);
 return smooth(.18,.25,z-.48*y)*(1-stripe);
}
// A single closed pigeon sculpt, with a gently tapered breast, neck and crown.
const LAHORE_PROFILE=[
 [.055,0,-.055,0],[.085,.105,-.055,.16],[.16,.18,-.05,.28],[.25,.225,-.05,.344],
 [.34,.235,-.045,.365],[.42,.224,-.012,.342],[.49,.185,.055,.277],[.54,.163,.129,.225],
 [.59,.18,.177,.205],[.65,.209,.20,.198],[.72,.188,.20,.178],[.79,.133,.20,.126],[.85,0,.20,0]
];
function lahoreProfile(y){
 const i=Math.max(0,Math.min(LAHORE_PROFILE.length-2,(y>=LAHORE_PROFILE.at(-1)[0]?LAHORE_PROFILE.length-1:LAHORE_PROFILE.findIndex(p=>p[0]>y))-1)),a=LAHORE_PROFILE[i],b=LAHORE_PROFILE[i+1],p=LAHORE_PROFILE[Math.max(0,i-1)],q=LAHORE_PROFILE[Math.min(LAHORE_PROFILE.length-1,i+2)],d=b[0]-a[0],t=clamp((y-a[0])/d,0,1);
 return [1,2,3].map(k=>{const m=(b[k]-p[k])/(b[0]-p[0])*d,n=(q[k]-a[k])/(q[0]-a[0])*d;return (2*t*t*t-3*t*t+1)*a[k]+(t*t*t-2*t*t+t)*m+(-2*t*t*t+3*t*t)*b[k]+(t*t*t-t*t)*n});
}
const lahoreSurface=(y,a)=>{let [rx,zc,rz]=lahoreProfile(y);
 // The upper crown is round, not a conical tip from a linearly shrinking ring.
 if(y>.73){const u=clamp((y-.73)/.055,0,1),w=u*u*(3-2*u),dome=Math.sqrt(Math.max(0,1-((y-.65)/.20)**2));rx=lerp(rx,.205*dome,w);rz=lerp(rz,.198*dome,w)}
 return [Math.max(0,rx)*Math.sin(a),y,zc+Math.max(0,rz)*Math.cos(a)]};
export function lahoreBodyMesh(){
 const g=geometry(),N=56,M=40,lo=LAHORE_PROFILE[0][0],hi=LAHORE_PROFILE.at(-1)[0];
 // Single shared ring indices, with exactly two pole vertices. No overlapping meshes.
 const bottom=g.vertex([0,lo,-.055],[0,-1,0]);
 for(let j=1;j<N;j++){const y=lo+(hi-lo)*j/N;for(let i=0;i<M;i++){const a=i/M*TAU,v=lahoreSurface(y,a),u=lahoreSurface(y+.0001,a),w=lahoreSurface(y,a+.0001),no=norm(cross(w.map((x,k)=>x-v[k]),u.map((x,k)=>x-v[k])));g.vertex(v,no)}}
 const top=g.vertex([0,hi,.20],[0,1,0]);
 // +Z is the front. Winding agrees with the outward-facing analytic normals.
 for(let i=0;i<M;i++){const next=(i+1)%M;g.tri(bottom,1+next,1+i);for(let j=0;j<N-2;j++){const a=1+j*M+i,b=1+j*M+next;g.quad(a,b,b+M,a+M)}const a=1+(N-2)*M+i,b=1+(N-2)*M+next;g.tri(a,b,top)}
 return g;
}
const LAHORE_HEAD=[0,.22,.12];
const soft=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
export function lahoreNeckPose(q,t){
 const air=clamp(q.air||0,0,1),peck=clamp(q.peck||0,0,1)*(1-air),walk=clamp(q.walk||0,0,1)*(1-air),wave=Math.sin((q.gaitPhase||0)*TAU*2),bob=walk*.028*wave;
 return {pitch:peck*1.13+air*.32+walk*.055*wave,yaw:clamp((q.look||0)+.055*Math.sin(t*.75+(q.seed||0)),-.32,.32)*(1-peck*.8),dy:-peck*.045-air*.045+walk*.008*wave,dz:air*.035+peck*.05+bob};
}
// CPU and shader use the same pivot, weights and rigid head attachment.
export function lahoreDeform(v,pose){
 const w=soft(.32-.22*soft(.35,1.13,pose.pitch),.66,v[1]+.40*v[2]),p=pose.pitch*w,y=pose.yaw*w,cp=Math.cos(p),sp=Math.sin(p),cy=Math.cos(y),sy=Math.sin(y),x=v[0],a=v[1]-.43,b=v[2]-.08,ry=cp*a-sp*b,rz=sp*a+cp*b;
 return [cy*x+sy*rz,.43+ry+pose.dy*w,.08-sy*x+cy*rz+pose.dz*w];
}
export function lahoreHeadFrame(parent,pose){
 return group(group(parent,0,.43+pose.dy,.08+pose.dz,pose.yaw,pose.pitch),...LAHORE_HEAD);
}
export function lahorePlumageWhite(x,y,z){
 const breast=soft(.065,.11,z-(.08+.40*(y-.34))),belly=1-soft(.19,.27,y);
 const face=lahoreFaceWhite(x/.209,(y-.65)/.199,(z-.20)/.198);
 return lerp(Math.max(breast,belly),face,soft(.52,.63,y));
}
export function createRenderer(canvas,{transparent=false}={}){
 const gl=canvas.getContext('webgl',{alpha:transparent,antialias:true,depth:true,powerPreference:'default',preserveDrawingBuffer:false});if(!gl)throw Error('3D graphics are unavailable');
 const ext=gl.getExtension('ANGLE_instanced_arrays'),matLoc=[2,3,4,5],hasInst=!!ext;
 const vs=`attribute vec3 aPosition,aNormal;attribute vec4 m0,m1,m2,m3,aColor;uniform mat4 vp;uniform mediump float materialMode;varying vec4 color;varying vec3 normal,world,local;
 vec3 bendLahore(vec3 v){
  float w=smoothstep(.32-.22*smoothstep(.35,1.13,m0.w),.66,v.y+.40*v.z),p=m0.w*w,y=m1.w*w,cp=cos(p),sp=sin(p),cy=cos(y),sy=sin(y);
  vec3 r=v-vec3(0.,.43,.08);float ry=cp*r.y-sp*r.z,rz=sp*r.y+cp*r.z;
  return vec3(cy*r.x+sy*rz,.43+ry+m2.w*w,.08-sy*r.x+cy*rz+m3.w*w);
 }
 void main(){local=aPosition;vec3 v=aPosition,n=aNormal;mat4 m=mat4(m0,m1,m2,m3);
  if(materialMode>5.5&&materialMode<6.5){
   v=bendLahore(v);vec3 u=normalize(cross(n,abs(n.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),w=cross(n,u);
   n=normalize(cross(bendLahore(aPosition+u*.001)-v,bendLahore(aPosition+w*.001)-v));
   m=mat4(vec4(m0.xyz,0.),vec4(m1.xyz,0.),vec4(m2.xyz,0.),vec4(m3.xyz,1.));
  }
  vec4 p=m*vec4(v,1.);vec3 lens=vec3(dot(m0.xyz,m0.xyz),dot(m1.xyz,m1.xyz),dot(m2.xyz,m2.xyz));normal=normalize(mat3(m0.xyz,m1.xyz,m2.xyz)*(n/max(lens,vec3(.0001))));color=aColor;world=p.xyz;gl_Position=vp*p;}`;
 const fs=`precision mediump float;
 varying vec4 color;varying vec3 normal,world,local;
 uniform vec3 eye,fog;uniform float daylight,faceMode,season,surfaceTime,materialMode,sunset;uniform sampler2D faceTexture;uniform vec4 faceUV,eyeCenters;uniform vec2 eyeRadius;
 void main(){
 if(materialMode>4.5&&materialMode<5.5){
  vec2 p=local.xy;float r=length(p);
  vec3 base=mix(vec3(.23,.125,.085),color.rgb,1.0-smoothstep(.73,.98,r));
  float iris=length((p-vec2(.025,-.035))/vec2(.85,.93));
  base=mix(base,color.rgb*(.77+.35*clamp(.55-p.y,0.,1.)),1.-smoothstep(.87,1.,iris));
  base=mix(base,vec3(.085,.041,.032),1.-smoothstep(.56,.67,iris));
  base=mix(base,vec3(.16,.075,.053),smoothstep(.84,.99,r)*(.52+.48*smoothstep(.0,.5,p.y)));
  float hi=1.-smoothstep(.12,.19,length((p-vec2(-.24,.34))/vec2(1.,1.15)));
  float hi2=1.-smoothstep(.045,.085,length(p-vec2(.25,-.22)));
  base=mix(base,vec3(1.,.97,.91),max(hi,hi2*.75));
  gl_FragColor=vec4(mix(base*mix(vec3(.75,.78,.91),vec3(1.),daylight),fog,smoothstep(25.,82.,length(eye-world))),1.);return;
 }
 if(materialMode>2.5&&materialMode<3.5){
  // Hand-painted glossy eye on a shallow curved lens, with iris, pupil,
  // upper lash and two catchlights. The entire expression stays on the head.
  vec2 p=local.xy;float edge=length(p);
  vec2 iris=(p-vec2(-.025,.035))/vec2(.82,.89);float r=length(iris);
  vec3 base=vec3(.99,.94,.86);
  vec3 brown=mix(color.rgb*.43,color.rgb*1.35,clamp((.55-p.y)*.7,0.0,1.0));
  brown*=.94+.06*sin(atan(iris.y,iris.x)*27.0+r*9.0);
  base=mix(base,brown,1.0-smoothstep(.92,1.0,r));
  base=mix(base,vec3(.105,.055,.055),1.0-smoothstep(.63,.72,r));
  base=mix(base,vec3(.20,.10,.095),smoothstep(.88,.99,edge)*(.68+.32*smoothstep(-.1,.45,p.y)));
  float shine=1.0-smoothstep(.14,.19,length((p-vec2(-.28,.34))/vec2(1.,1.15)));
  float sparkle=1.0-smoothstep(.07,.11,length(p-vec2(.27,-.27)));
  base=mix(base,vec3(1.,.98,.94),max(shine,sparkle*.9));
  base*=mix(vec3(.75,.78,.91),vec3(1.),daylight);
  gl_FragColor=vec4(mix(base,fog,smoothstep(25.,82.,length(eye-world))),1.);return;
 }
 if(materialMode>1.5&&materialMode<2.5){
  float r=length(local.xz);float a=(1.0-smoothstep(.25,1.0,r))*color.a;
  gl_FragColor=vec4(color.rgb,a);return;
 }
 vec3 n=normalize(normal),l=normalize(vec3(-.50,1.0,.62)),v=normalize(eye-world);
 float lam=max(0.0,dot(n,l));float hemi=.15+.16*(n.y*.5+.5);
 float spec=pow(max(0.0,dot(n,normalize(l+v))),32.0)*.092;
 vec3 warm=mix(vec3(.71,.77,1.0),vec3(1.0,.97,.90),daylight);
 float rim=pow(1.0-max(0.0,dot(n,v)),3.0)*.045; vec3 fill=mix(vec3(.90,.93,1.0),vec3(1.0),max(0.0,n.y));
 vec3 lit=color.rgb*(.45+hemi+lam*.37)*warm*fill+(spec+rim)*daylight;lit*=mix(vec3(1.),vec3(1.10,.94,.87),sunset*.6);
 if(materialMode>3.5&&materialMode<4.5){
  // A soft muzzle tint and a tapered cream blaze painted onto the continuous skin.
  float nose=smoothstep(.34,.60,local.z);
  vec3 fur=mix(color.rgb,vec3(.78,.57,.40),nose*.55);
  float width=.045+.022*sin(local.z*10.);
  float dorsal=smoothstep(.05,.22,local.y+local.z*.49);
  float blaze=(1.-smoothstep(width,width+.012,abs(local.x+.009*sin(local.z*15.))))*dorsal*smoothstep(-.10,.015,local.z)*(1.-smoothstep(.33,.46,local.z));
  fur=mix(fur,vec3(.93,.79,.60),blaze*.87);
  lit=fur*(.45+hemi+lam*.37)*warm*fill+(spec+rim)*daylight;
 }
 // Paint a single flowing Lahore pattern on the continuous rest-pose skin.
 if(materialMode>5.5&&materialMode<6.5){
  float breast=smoothstep(.065,.11,local.z-(.08+.40*(local.y-.34)));
  float belly=1.0-smoothstep(.19,.27,local.y);
  vec3 h=(local-vec3(0.,.65,.20))/vec3(.209,.199,.198);
  float stripeWidth=${LAHORE_FACE.minWidth}+${LAHORE_FACE.extraWidth}*smoothstep(${LAHORE_FACE.startY},${LAHORE_FACE.endY},h.y);
  float stripe=(1.0-smoothstep(stripeWidth,stripeWidth+${LAHORE_FACE.edge},abs(h.x)))*smoothstep(${LAHORE_FACE.tipY},${LAHORE_FACE.tipFade},h.y);
  float headWhite=smoothstep(.18,.25,h.z-.48*h.y)*(1.0-stripe);
  float white=mix(max(breast,belly),headWhite,smoothstep(.52,.63,local.y));
  vec3 fur=mix(color.rgb,vec3(1.0,.98,.94),white);
  lit=fur*(.45+hemi+lam*.37)*warm*fill+(spec+rim)*daylight;
  lit*=mix(vec3(1.),vec3(1.10,.94,.87),sunset*.6);
 }
 // Water depth and gently drifting reflections, without a noisy texture.
 // The same inexpensive material is used across the entire single pond disc.
 if(materialMode>8.5&&materialMode<9.5){
  vec2 uv=local.xz;
  float edge=length(uv);
  float shallows=smoothstep(.52,.98,edge);
  float wave1=sin(world.x*2.7+world.z*1.4+surfaceTime*.72);
  float wave2=sin(world.z*3.6-world.x*.86-surfaceTime*.51);
  float drift=sin(world.x*.90-world.z*.68+surfaceTime*.31);
  float shimmer=pow(max(0.0,wave1*wave2),7.0)*(.43+.57*shallows);
  vec3 water=mix(vec3(.24,.65,.69),vec3(.55,.84,.77),shallows);
  water+=.022*drift+.019*(wave1+wave2);
  // Larger Sparkle Pond carries a deeper blue center and a subtle sky reflection.
  float sparkle=step(.86,color.b);
  vec3 deep=mix(vec3(.17,.49,.62),vec3(.55,.84,.77),shallows);
  float sky=pow(1.0-clamp(normalize(eye-world).y,0.,1.),2.0);
  float glint=pow(max(0.,sin(world.x*1.7+world.z*4.1+surfaceTime*.62)*sin(world.z*.92-world.x*.77-surfaceTime*.27)),8.0);
  water=mix(water,deep+.024*drift+.012*(wave1+wave2),sparkle*.72);
  water=mix(water,vec3(.73,.88,.91),sparkle*(sky*.22+glint*.12));
  water=mix(water,vec3(.83,.96,.91),shimmer*.19);
  float rim=smoothstep(.965,.998,edge);
  water=mix(water,vec3(.74,.89,.78),rim*.55);
  lit=water*warm*fill*mix(.65,1.,daylight);
 }
 if(materialMode>9.5&&materialMode<10.5){
  float r=length(local.xz),a=atan(local.z,local.x);
  float edge=r+.017*sin(a*9.0)+.011*sin(a*17.0);
  float grass=smoothstep(.93,.995,edge);
  vec3 wet=vec3(.67,.72,.53),sand=vec3(.91,.84,.66);
  vec3 bank=mix(wet,sand,smoothstep(.79,.91,edge));
  bank=mix(bank,vec3(.78,.89,.63),grass);
  bank+=.015*sin(world.x*19.0)*sin(world.z*17.0);
  lit=bank*warm*fill*mix(.65,1.,daylight);
 }
 // Low-frequency terrain variation and fine, distance-faded detail. No large
 // image textures or extra draw calls needed on mobile.
 if(materialMode>.5&&materialMode<1.5&&faceMode<.5&&n.y>.75){
  float distanceFade=1.0-smoothstep(10.0,37.0,length(eye-world));
  float detail=sin(world.x*8.6+sin(world.z*3.1))*sin(world.z*10.8+world.x*4.6);
  float patch=sin(world.x*.64+sin(world.z*.42))*sin(world.z*.53);
  lit*=1.0+.032*patch+.026*detail*distanceFade;
  if(color.g>color.r*1.10&&color.g>color.b*1.08){
   float blade=pow(max(0.0,sin(world.x*17.2+sin(world.z*12.4))*sin(world.z*15.7)),5.0);
   lit*=1.0-.045*blade*distanceFade;
  }
 }
 if(faceMode>2.5){
  float shore=-151.0+2.0*sin(world.z*.07)+1.5*sin(world.z*.16);
  float d=world.x-shore;
  float wave=sin(d*2.1+surfaceTime*1.45+sin(world.z*.34)*.9);
  float ripple=sin(world.z*.82+d*.42+surfaceTime*.85)*sin(world.z*.37-d*.65-surfaceTime*.52);
  vec3 sea=mix(vec3(.19,.51,.69),vec3(.32,.78,.82),exp(min(d,0.0)*.095));
  sea=mix(sea,vec3(.62,.91,.87),exp(min(d,0.0)*.36)*.58);
  sea+=.023*wave+.018*ripple;
  float foamDist=(d+.3+sin(world.z*.57+surfaceTime*.9)*.25)/.24;
  float foam=exp(-foamDist*foamDist);
  float waveFoam=pow(max(0.0,wave),10.0)*exp(min(d,0.0)*.16)*.17;
  sea=mix(sea,vec3(.93,.99,.94),clamp(foam*.84+waveFoam,0.0,1.0));
  vec3 sand=mix(vec3(.87,.72,.48),vec3(.99,.89,.67),smoothstep(.1,3.8,d));
  sand+=.012*sin(world.x*11.0+world.z*5.0)*sin(world.z*9.0);
  vec3 grass=color.rgb*(.95+.025*sin(world.z*.25)*sin(world.x*.21));
  if(season>.5)grass=mix(grass,season<1.5?vec3(.82,.84,.53):season<2.5?vec3(.94,.70,.38):vec3(.84,.89,.96),.58);
  vec3 beach=mix(sand,grass,smoothstep(19.0,26.0,d));
  vec3 surface=mix(sea,beach,smoothstep(-.15,.5,d))*warm;
  float haze=smoothstep(25.0,100.0,length(eye-world));
  gl_FragColor=vec4(mix(surface,fog,haze),1.0);return;
 }
 if(faceMode>.5){
  vec2 co=faceUV.xy+vec2(local.x*.5+.5,.5-local.y*.5)*faceUV.zw;
  // Smooth eyelid closure on the original art, not a hard black line.
  float blink=clamp(color.a,.10,1.0);
  vec2 ec=co.x<(eyeCenters.x+eyeCenters.z)*.5?eyeCenters.xy:eyeCenters.zw;
  vec2 d=(co-ec)/eyeRadius;
  float eyeMask=(1.0-smoothstep(.76,1.16,abs(d.x)))*(1.0-smoothstep(.86,1.23,abs(d.y)));
  vec2 sampleUV=co;
  if(blink<.99&&eyeMask>.001){
   float warped=clamp(d.y/max(blink,.10),-1.45,1.45);
   sampleUV.y=mix(co.y,ec.y+warped*eyeRadius.y,eyeMask);
  }
  vec4 art=texture2D(faceTexture,sampleUV);
  float front=smoothstep(.22,.65,local.z)*art.a;
  // Portrait already includes fine soft lighting; retain its original details.
  vec3 printed=art.rgb*mix(vec3(.64,.69,.89),vec3(1.0),daylight)*(.86+.14*max(0.0,dot(n,l)));
  lit=mix(lit,printed,front);
 }
 if(faceMode<.5&&season>.5&&color.g>color.r*1.12&&color.g>color.b*1.06){
 float green=smoothstep(.025,.18,color.g-max(color.r,color.b));
 vec3 seasonal=season<1.5?vec3(.98,.91,.61):season<2.5?vec3(1.0,.73,.39):vec3(.84,.89,.96);
 lit=mix(lit,lit*.38+seasonal*.62,green*.74);
 }
 float mist=smoothstep(25.0,82.0,length(eye-world));
 gl_FragColor=vec4(mix(lit,fog,mist),faceMode>.5?1.0:color.a);
 }`;

 function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));['aPosition','aNormal','m0','m1','m2','m3','aColor'].forEach((n,i)=>gl.bindAttribLocation(prog,i,n));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
 const U=Object.fromEntries(['vp','eye','fog','daylight','season','faceMode','faceTexture','faceUV','eyeCenters','eyeRadius','surfaceTime','materialMode','sunset'].map(k=>[k,gl.getUniformLocation(prog,k)])),instance=gl.createBuffer(),shapes={sphere:sphere(),silk:sphere(20,28),fleece:fleeceGeometry(),storyEye:sphere(20,28),ponyHead:ponyHeadMesh(),ponyEye:sphere(20,28),lock:hairLock(),ear:kittenEar(),tail:curledTail(),dress:dressShape(),box:box(),cylinder:cylinder(),cone:cylinder(.06,1),skirt:cylinder(.42,1),roof:roof(),wingUpper:butterflyWing(),wingLower:butterflyWing(true),star:star(),disc:disc(),fountainBasin:fountainBasin(),fountainRing:fountainRing(),fountainJet:fountainJet(),fountainSpray:fountainJet(true),farmLeg:farmLimb(),farmHoof:farmLimb(true),cowCoat:cowCoat(),cowFaceCoat:cowCoat(true),lahoreBody:lahoreBodyMesh(),pondBank:pondDiscMesh(),pondWater:pondDiscMesh(),pondLily:pondDiscMesh(true),swanNeck:swanNeckMesh(),swanBody:swanBodyMesh(),swanSail:swanSailMesh(),swanFeather:swanFeatherMesh(),pigeonWing:pigeonWingMesh(),pigeonBands:pigeonWingMesh(true),fantail:fanTailMesh(),pigeonFlightWing:pigeonFlightWingMesh(),pigeonPrimary:pigeonFlightWingMesh(true),zooZebra:zooStripeMesh(),zooTiger:zooStripeMesh(true),zooGiraffe:zooGiraffeMesh(),zooTrunk:zooTrunkMesh(),zooTail:zooTailMesh(),zooTailBands:zooTailMesh(true),zooCatTail:zooTailMesh(false,true),zooCatBands:zooTailMesh(true,true)};shapes.ground=shapes.box;shapes.terrain=shapes.box;shapes.shadow=shapes.disc;const humanHead=sculptedHead(),animalHead=sculptedHead(true);for(const key of Object.keys(FACE_MATERIALS))shapes[key]=key.startsWith('pet')?animalHead:humanHead;
 const textures={},faceStatus={};for(const [key,info] of Object.entries(FACE_MATERIALS)){const texture=gl.createTexture();textures[key]=texture;gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);const im=new Image();faceStatus[key]='loading';im.onload=()=>{if(gl.isContextLost())return;gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);faceStatus[key]='ready'};im.onerror=()=>faceStatus[key]='error';im.src=info.src;}gl.uniform1i(U.faceTexture,0);

 const buffers={};for(const [k,g] of Object.entries(shapes)){const v=gl.createBuffer(),n=gl.createBuffer(),i=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.p),gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,n);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g.n),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(g.ix),gl.STATIC_DRAW);buffers[k]={v,n,i,count:g.ix.length}}
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 const staticIndex=new WeakMap();let hidden=new Set(),visibleGroups=new Map();let vp,ivp,eye=[0,0,0],width=0,height=0,disposed=false,quality=1,instanceData=new Float32Array(0);
 let viewSize=null,resizeObserver=null;if(typeof ResizeObserver!=='undefined'){resizeObserver=new ResizeObserver(entries=>{const r=entries[0]?.contentRect;if(r)viewSize={width:r.width,height:r.height}});resizeObserver.observe(canvas)}
 function resize(){const r=viewSize||canvas.getBoundingClientRect(),d=Math.min(1.55,window.devicePixelRatio||1,Math.sqrt(1450000/Math.max(1,r.width*r.height)))*quality;const w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(w!==width||h!==height){width=canvas.width=w;height=canvas.height=h;gl.viewport(0,0,w,h)}}
 function draw(mesh,data){if(mesh!=='ground'&&mesh!=='terrain'&&vp){data=data.filter(o=>{const g=o.scenery;if(g?.bounds){if(hidden.has(g))return false;if(!visibleGroups.has(g))visibleGroups.set(g,sceneryVisible(vp,...g.center,g.radius));return visibleGroups.get(g)}return sceneryVisible(vp,o.m[12],o.m[13],o.m[14],o.r||1)})}if(!data.length)return;const material=FACE_MATERIALS[mesh];gl.uniform1f(U.faceMode,mesh==='terrain'?3:material?1:0);gl.uniform1f(U.materialMode,mesh==='pondWater'?9:mesh==='pondBank'?10:mesh==='lahoreBody'?6:mesh==='ponyHead'?4:mesh==='ponyEye'?5:mesh==='storyEye'?3:mesh==='shadow'?2:mesh==='ground'?1:0);if(material){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,textures[mesh]);gl.uniform4fv(U.faceUV,material.uv);gl.uniform4fv(U.eyeCenters,material.eye);gl.uniform2fv(U.eyeRadius,material.radius)}const shape=buffers[mesh];gl.bindBuffer(gl.ARRAY_BUFFER,shape.v);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,shape.n);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,shape.i);
  if(hasInst){const count=data.length*20;if(instanceData.length<count)instanceData=new Float32Array(Math.max(count,Math.ceil(instanceData.length*1.5),1024));const flat=instanceData.subarray(0,count);for(let j=0;j<data.length;j++){flat.set(data[j].m,j*20);flat.set(data[j].color,j*20+16)}gl.bindBuffer(gl.ARRAY_BUFFER,instance);gl.bufferData(gl.ARRAY_BUFFER,flat,gl.DYNAMIC_DRAW);for(let i=0;i<5;i++){let l=i+2;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,80,i*16);ext.vertexAttribDivisorANGLE(l,1)}ext.drawElementsInstancedANGLE(gl.TRIANGLES,shape.count,gl.UNSIGNED_SHORT,0,data.length)}
  else{for(let i=2;i<7;i++)gl.disableVertexAttribArray(i);for(const item of data){for(let i=0;i<4;i++)gl.vertexAttrib4fv(i+2,item.m.subarray(i*4,i*4+4));gl.vertexAttrib4fv(6,item.color);gl.drawElements(gl.TRIANGLES,shape.count,gl.UNSIGNED_SHORT,0)}}
 }
 return {setQuality(value){quality=clamp(Math.round(value*20)/20,.65,1)},faceState(key){return faceStatus[key]},render(staticB,dynamicB,camera,night=0){if(disposed||gl.isContextLost())return;resize();eye=camera.eye;hidden=camera.hideScenery||new Set();visibleGroups.clear();const dusk=camera.indoor?0:clamp(camera.sunset||0,0,1);const fog=camera.indoor?[.94,.89,.96]:[lerp(lerp(.72,.98,dusk*.48),.39,night),lerp(lerp(.87,.72,dusk*.46),.51,night),lerp(lerp(.98,.69,dusk*.42),.77,night)];vp=mul(perspective(camera.fov||Math.PI/3,width/height,.15,105),lookAt(eye,camera.target));ivp=inverse(vp);gl.clearColor(...fog,transparent?0:1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(U.vp,false,vp);gl.uniform3fv(U.eye,eye);gl.uniform3fv(U.fog,fog);gl.uniform1f(U.daylight,1-night*.6);gl.uniform1f(U.sunset,dusk);gl.uniform1f(U.season,camera.indoor?0:(camera.season||0));
  gl.uniform1f(U.surfaceTime,performance.now()/1000%4096);draw('terrain',staticB.terrain.concat(dynamicB.terrain));draw('ground',staticB.ground.concat(dynamicB.ground));if(!staticIndex.has(staticB))staticIndex.set(staticB,partitionStatic(staticB));const local=batch();for(const q of visibleStaticChunks(staticIndex.get(staticB),vp))for(const [k,items] of Object.entries(q.items))for(const item of items)local[k].push(item);gl.depthMask(false);draw('shadow',local.shadow.concat(dynamicB.shadow));gl.depthMask(true);
  for(const k of ['disc','pondBank','pondWater','pondLily','swanNeck','swanBody','swanSail','swanFeather','box','cylinder','cone','skirt','dress','roof','sphere','silk','fleece','storyEye','ponyHead','ponyEye','lock','ear','tail','wingUpper','wingLower','star','fountainBasin','fountainRing','fountainJet','fountainSpray','farmLeg','farmHoof','cowCoat','cowFaceCoat','lahoreBody','pigeonWing','pigeonBands','fantail','pigeonFlightWing','pigeonPrimary','zooZebra','zooTiger','zooGiraffe','zooTrunk','zooTail','zooTailBands','zooCatTail','zooCatBands',...Object.keys(FACE_MATERIALS)])draw(k,dynamicB[k].length?local[k].concat(dynamicB[k]):local[k]);
 },project(x,y,z){if(!vp)return null;let q=transform(vp,[x,y,z,1]);if(q[3]<=0)return null;return {x:(q[0]/q[3]+1)/2,y:(1-q[1]/q[3])/2,depth:q[3]}},groundAt(nx,ny){if(!ivp)return null;const point=z=>{const q=transform(ivp,[nx*2-1,1-ny*2,z,1]);return q.slice(0,3).map(v=>v/q[3])},a=point(-1),b=point(1),t=-a[1]/(b[1]-a[1]);return t>=0&&t<=1?{x:a[0]+(b[0]-a[0])*t,z:a[2]+(b[2]-a[2])*t}:null},dispose(){disposed=true;resizeObserver?.disconnect();for(const q of Object.values(buffers)){gl.deleteBuffer(q.v);gl.deleteBuffer(q.n);gl.deleteBuffer(q.i)}for(const tex of Object.values(textures))gl.deleteTexture(tex);gl.deleteBuffer(instance);gl.deleteProgram(prog);try{gl.getExtension('WEBGL_lose_context')?.loseContext()}catch{}}};
}

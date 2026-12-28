// Smooth longitudinal head profile for a friendly, recognizable original pony.
// Rows: z, center height, cheek half-width, height. +Z is forward.
const PROFILE=[
 [-.38,.025,.002,.002],[-.34,.035,.145,.17],[-.25,.055,.247,.269],
 [-.12,.065,.303,.324],[.015,.052,.320,.326],[.14,.018,.284,.290],
 [.27,-.048,.242,.234],[.40,-.126,.215,.171],[.50,-.172,.207,.146],
 [.565,-.183,.166,.119],[.61,-.188,.086,.070],[.625,-.189,.002,.002]
];
const TAU=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function profile(z){
 z=Math.max(PROFILE[0][0],Math.min(PROFILE.at(-1)[0],z));
 let i=PROFILE.findIndex((p,j)=>j<PROFILE.length-1&&z<=PROFILE[j+1][0]);if(i<0)i=PROFILE.length-2;
 const a=PROFILE[i],b=PROFILE[i+1],prev=PROFILE[Math.max(0,i-1)],next=PROFILE[Math.min(PROFILE.length-1,i+2)],d=b[0]-a[0],u=(z-a[0])/d;
 return [z,...[1,2,3].map(k=>{const m0=(b[k]-prev[k])/(b[0]-prev[0]),m1=(next[k]-a[k])/(next[0]-a[0]),v=(2*u**3-3*u*u+1)*a[k]+(u**3-2*u*u+u)*d*m0+(-2*u**3+3*u*u)*b[k]+(u**3-u*u)*d*m1;return k===1?v:Math.max(.001,v)})];
}
function point(z,a){const [,y,rx,ry]=profile(z);return [rx*Math.cos(a),y+ry*Math.sin(a),z]}
export function ponyFaceSurface(z,a,offset=0){
 const p=point(z,a),l=point(Math.max(-.3799,z-.001),a),r=point(Math.min(.6249,z+.001),a),t=point(z,a+.001),s=point(z,a-.001),normal=unit(cross(t.map((v,i)=>v-s[i]),r.map((v,i)=>v-l[i])));
 return {p:p.map((v,i)=>v+normal[i]*offset),normal};
}
export const ponyFaceAnchor=(z,angle,offset=0)=>{const {p,normal}=ponyFaceSurface(z,angle,offset);return {p,yaw:Math.atan2(normal[0],normal[2]),pitch:-Math.asin(Math.max(-1,Math.min(1,normal[1]))),normal}};
export function ponyHeadMesh(){
 const p=[],n=[],ix=[],N=52,M=40;
 for(let j=0;j<=N;j++)for(let i=0;i<=M;i++){const z=mix(-.3799,.6249,j/N),q=ponyFaceSurface(z,i/M*TAU);p.push(...q.p);n.push(...q.normal)}
 for(let j=0;j<N;j++)for(let i=0;i<M;i++){const a=j*(M+1)+i;ix.push(a,a+1,a+M+2,a,a+M+2,a+M+1)}
 // Close the two sub-pixel tip rings.
 const ends=[[-.38,0],[.625,N*(M+1)]];
 for(const [z,start] of ends){const center=p.length/3;p.push(0,profile(z)[1],z);n.push(0,0,Math.sign(z));for(let i=0;i<M;i++)ix.push(center,start+i,start+i+1)}
 return {p,n,ix};
}

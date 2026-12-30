import assert from 'node:assert/strict';
import {batch,lahoreBodyMesh,lahoreDeform,lahoreNeckPose,lahoreHeadFrame,lahorePlumageWhite,group,transform} from '../valley-engine.js';
import {pigeonModel} from '../valley-animals.js';
const mesh=lahoreBodyMesh(),n=mesh.p.length/3,edges=new Map(),vertices=Array.from({length:n},(_,i)=>mesh.p.slice(i*3,i*3+3));
assert(n<65535&&n>1000);assert(mesh.n.every(Number.isFinite));
const edge=(a,b)=>{const k=a<b?a+':'+b:b+':'+a;edges.set(k,(edges.get(k)||0)+1)};
for(let i=0;i<mesh.ix.length;i+=3){const [a,b,c]=mesh.ix.slice(i,i+3);assert(a<n&&b<n&&c<n);edge(a,b);edge(b,c);edge(c,a)}
assert([...edges.values()].every(n=>n===2),'one closed manifold, not overlapping neck shells');
assert.equal(n-edges.size+mesh.ix.length/3,2);
const det=(a,b,c)=>a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]);
function jacobian(v,pose){const p=lahoreDeform(v,pose);return det(...[0,1,2].map(j=>lahoreDeform(v.map((n,k)=>n+(j===k?.0001:0)),pose).map((n,k)=>(n-p[k])/.0001)))}
let poses=0;
for(const [air,peck,walk] of [[0,0,0],[0,0,1],[0,1,0],[0,.5,0],[.25,0,.7],[.5,0,0],[.75,0,0],[1,0,0]])for(let i=0;i<12;i++){
 const q={x:0,z:0,air,peck,walk,gaitPhase:i/12,look:.30*Math.sin(i),seed:1,fantail:false},pose=lahoreNeckPose(q,i*.21);
 const b=batch();pigeonModel(b,q,i*.21);assert.equal(b.lahoreBody.length,1);assert.equal(b.storyEye.length,2);assert(!b.lahoreHead&&!b.lahoreNeck);
 const m=b.lahoreBody[0].m;for(const [k,v] of [[3,pose.pitch],[7,pose.yaw],[11,pose.dy],[15,pose.dz]])assert(Math.abs(m[k]-v)<1e-6);
 for(const v of vertices)assert(jacobian(v,pose)>.015,'no folded or inverted surface under motion');
 const frame=lahoreHeadFrame(group(null),pose),rest=[.137,.026,.139];
 const expected=lahoreDeform([rest[0],rest[1]+.65,rest[2]+.20],pose),actual=transform(frame,[...rest,1]);
 assert(Math.hypot(...expected.map((v,j)=>v-actual[j]))<1e-6,'face stays attached to skin');
 assert(Object.values(b).flat().every(o=>o.m.every(Number.isFinite)));poses++;
}
for(const y of [.34,.42,.49,.54,.59,.65,.72,.79])assert(lahorePlumageWhite(0,y,-.05)<.02,'unbroken brown back of neck');
assert(lahorePlumageWhite(0,.37,.30)>.98);assert(lahorePlumageWhite(.14,.676,.34)>.9);assert(lahorePlumageWhite(0,.676,.39)<.02);
console.log('PASS: one closed seamless Lahore surface, '+poses+' animated poses without inverted skin, rigid face anchors and continuous brown dorsal marking.');

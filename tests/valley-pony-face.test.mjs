import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ponyHeadMesh,ponyFaceSurface,ponyFaceAnchor} from '../valley-pony-face.js';
import {animalModel} from '../valley-animals.js';
import {batch,transform} from '../valley-engine.js';
const mesh=ponyHeadMesh();assert(mesh.p.length>6000);assert(mesh.p.every(Number.isFinite)&&mesh.n.every(Number.isFinite));assert(mesh.ix.every(i=>i>=0&&i<mesh.p.length/3));
for(let j=0;j<30;j++)for(let i=0;i<48;i++){const z=-.35+j*.96/29,a=i*Math.PI/24,q=ponyFaceSurface(z,a);assert(Math.abs(Math.hypot(...q.normal)-1)<.00001);assert(q.normal[0]*Math.cos(a)+q.normal[1]*Math.sin(a)>0,'skin normal points out');const offset=ponyFaceSurface(z,a,.012);assert(Math.abs(Math.hypot(...offset.p.map((v,i)=>v-q.p[i]))-.012)<1e-7)}
for(const z of [.113,.397,.547])for(const a of [.28,Math.PI-.28]){const q=ponyFaceAnchor(z,a);assert(Number.isFinite(q.yaw+q.pitch));assert(q.normal.every(Number.isFinite))}
for(const saddle of [false,true])for(const memberIndex of [0,1])for(let i=0;i<48;i++){const b=batch();animalModel(b,{kind:'pony',x:0,z:0,face:i*.13,walk:i%2,saddle,memberIndex,gaitPhase:i/48,scale:1.38},i/10);assert.equal(b.ponyHead.length,1);assert.equal(b.ponyEye.length,2);assert.equal(b.storyEye.length,0);assert.equal(b.farmHoof.length,4);for(const q of Object.values(b).flat())assert(q.m.every(Number.isFinite));const face=b.ponyHead[0],eyes=b.ponyEye;assert(Math.hypot(...eyes[0].m.slice(12,15).map((v,j)=>v-eyes[1].m[12+j]))>.65,'eyes placed on opposite sides');assert(eyes.every(e=>Math.hypot(e.m[0],e.m[1],e.m[2])<.15),'eye proportions');assert(Math.abs(transform(face.m,[0,-.189,.625])[1]-face.m[13])<.5)}
const engine=readFileSync(new URL('../valley-engine.js',import.meta.url),'utf8');for(const s of ['ponyHead:ponyHeadMesh()','ponyEye:sphere(20,28)',"'ponyHead','ponyEye'", "mesh==='ponyHead'?4:mesh==='ponyEye'?5"])assert(engine.includes(s));
console.log('PASS: smooth closed head geometry, outward normals and surface anchors, 192 horse faces across coat colors, motion and saddle variants, and renderer registration.');

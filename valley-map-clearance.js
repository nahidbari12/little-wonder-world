// One-time static world clearance check. Whole trees are removed, never just
// crowns or trunks. Collision shape, shadow and wind anchors disappear together.
import {prepareScenery} from './valley-engine.js?v=86';
export const isTree=c=>/^(tree trunk|forest tree|trail tree|palm tree|wind tree)$/.test(c.name);
const moving=c=>/^(farm (chicken|chick|duck|sheep|cow|pig|pony)-|woodland |beach crab )/.test(c.name);
const polygon=c=>{
 const a=c.yaw||0,co=Math.cos(a),si=Math.sin(a);
 return (c.kind==='box'?[[-1,-1],[1,-1],[1,1],[-1,1]]:Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12),Math.sin(i*Math.PI/12)])).map(([x,z])=>[c.x+x*c.rx*co+z*c.rz*si,c.z-x*c.rx*si+z*c.rz*co]);
};
export function solidOverlap(a,b,tolerance=.04){
 if(Math.hypot(a.x-b.x,a.z-b.z)>Math.hypot(a.rx,a.rz)+Math.hypot(b.rx,b.rz))return false;
 const p=polygon(a),q=polygon(b);
 return [p,q].every(v=>v.every((x,i)=>{const y=v[(i+1)%v.length],dx=y[0]-x[0],dz=y[1]-x[1],l=Math.hypot(dx,dz);const r=p.map(t=>(t[0]*dz-t[1]*dx)/l),s=q.map(t=>(t[0]*dz-t[1]*dx)/l);return Math.min(Math.max(...r),Math.max(...s))-Math.max(Math.min(...r),Math.min(...s))>tolerance}));
}
export const boundsOverlap=(a,b,margin=.12)=>a.max.every((v,k)=>Math.min(v,b.max[k])-Math.max(a.min[k],b.min[k])>margin);
export function clearTreeConflicts(b,colliders,extra=[]){
 const groups=prepareScenery(b),trees=groups.filter(g=>g.kind==='tree'),structures=groups.filter(g=>['building','shelter','market stall'].includes(g.kind));
 const fixed=[...colliders,...extra].filter(c=>!isTree(c)&&!moving(c)&&c.kind!=='coast'&&c.name!=='hill');
 const treeShapes=colliders.filter(isTree),used=new Set(),removed=new Set(),removedShapes=new Set(),kept=[];
 const trunkByGroup=new Map();for(const o of b.cylinder)if(o.scenery?.kind==='tree'&&!trunkByGroup.has(o.scenery))trunkByGroup.set(o.scenery,o);
 for(const g of trees){
  const trunk=trunkByGroup.get(g);if(!trunk)continue;
  const c=treeShapes.find(c=>!used.has(c)&&Math.hypot(c.x-trunk.m[12],c.z-trunk.m[14])<.02);
  if(!c)throw Error('Tree missing its collision shape');used.add(c);
  // The full crown must clear other trees and roofed structures, not just the trunk.
  const collision=fixed.some(f=>solidOverlap(c,f))||structures.some(s=>boundsOverlap(g.bounds,s.bounds))||kept.some(s=>boundsOverlap(g.bounds,s.bounds))||
   fixed.some(f=>f.h>1.4&&Math.abs(f.x-g.center[0])<4&&Math.abs(f.z-g.center[2])<4&&solidOverlap({kind:'box',x:g.center[0],z:g.center[2],rx:(g.bounds.max[0]-g.bounds.min[0])/2,rz:(g.bounds.max[2]-g.bounds.min[2])/2},f,.18));
  if(collision){removed.add(g);removedShapes.add(c)}else kept.push(g);
 }
 for(const items of Object.values(b)){let n=0;for(const o of items)if(!removed.has(o.scenery))items[n++]=o;items.length=n}
 let n=0;for(const c of colliders)if(!removedShapes.has(c))colliders[n++]=c;colliders.length=n;
 return removed.size;
}

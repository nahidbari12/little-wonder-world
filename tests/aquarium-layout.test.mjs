import assert from 'node:assert/strict';
import {tankPosition,tankHome,glassEdge,AQUARIUM_SCALE} from '../aquarium-layout.js';
for(const aspect of [1.7,16/9,1.85]){
 for(let i=0;i<6;i++){
  const [x,y]=tankHome(i,6);
  for(let t=0;t<60;t+=.2)for(let size of [.15,.17,.19,.21]){
   const p=tankPosition(x+Math.sin(t)*.065,y+Math.cos(t)*.1,size*AQUARIUM_SCALE,aspect);
   for(const yy of [p.y-p.ry,p.y,p.y+p.ry]){assert(p.x-p.rx>=glassEdge(yy));assert(p.x+p.rx<=1-glassEdge(yy))}
   assert(p.y-p.ry>=.06&&p.y+p.ry<=.94)
  }
 }
}
for(let i=0;i<5;i++){let p=tankPosition(.24+i*.13,.83,.15,16/9,false);assert(p.x-p.rx>=glassEdge(p.y+p.ry));assert(p.x+p.rx<=1-glassEdge(p.y+p.ry))}
console.log('PASS: 21,600 aquarium swimmer and decoration containment cases.');

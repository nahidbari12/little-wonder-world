// Recipe-specific edible surfaces in the same local coordinate space as the food art.
const ellipse=(x,y,rx,ry)=>({x,y,rx,ry});
export function toppingZones(type,frosted=false){
 switch(type){
 case 0:return frosted?[ellipse(0,-106,63,60)]:[ellipse(0,-66,76,40)];
 case 1:return [ellipse(0,-12,82,62)];
 case 2:return [ellipse(0,-12,78,55)];
 case 3:return [ellipse(0,-125,54,23),ellipse(-66,-26,22,15),ellipse(66,-26,22,15)];
 case 4:return [ellipse(0,-84,85,28)];
 case 5:return [ellipse(-4,-88,62,49)];
 case 6:return [ellipse(2,-78,79,35)];
 case 7:return [ellipse(0,-71,77,37)];
 default:return [];
 }
}
export function projectTopping(type,x,y,frosted=false){
 if(!Number.isFinite(x+y))return null;
 const zones=toppingZones(type,frosted);let best=null,dist=Infinity;
 for(const z of zones){const dx=(x-z.x)/z.rx,dy=(y-z.y)/z.ry,d=Math.hypot(dx,dy),k=d>1?1/d:1;let px=z.x+dx*z.rx*k,py=z.y+dy*z.ry*k;
  if(type===2&&d<.66){const a=d>0?Math.atan2(dy,dx):-Math.PI/2;px=z.x+Math.cos(a)*z.rx*.70;py=z.y+Math.sin(a)*z.ry*.70}
  const error=Math.hypot(x-px,y-py);if(error<dist){dist=error;best={x:px,y:py}}
 }
 return dist<=62?best:null;
}
// Three distinct scalloped notches, starting at the dessert's edible edge.
export function biteRegions(type,frosted=false){
 switch(type){
 case 0:return frosted?[[73,-124,40],[-68,-105,42],[53,-45,46]]:[[91,-73,39],[-76,-91,43],[56,-115,38]];
 case 1:return [[98,-43,42],[-54,-75,42],[98,35,45]];
 case 2:return [[99,-43,39],[-68,-65,40],[90,45,42]];
 case 3:return [[72,-128,44],[-57,-132,43],[112,-20,49]];
 case 4:return [[97,-83,44],[-55,-109,43],[105,0,49]];
 case 5:return [[50,-120,49],[-46,-124,50],[0,-88,44]];
 case 6:return [[105,-73,46],[-59,-112,45],[114,13,50]];
 case 7:return [[81,-80,43],[-62,-87,42],[105,-3,43]];
 default:return [];
 }
}

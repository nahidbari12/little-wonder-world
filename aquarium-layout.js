// Measured inner glass silhouette of aquarium.webp, in normalized coordinates.
// Keep every animated sprite's complete bounding rectangle in the water,
// with room for its reaction bounce and rotation.
const GLASS=[[.035,.16],[.08,.13],[.15,.09],[.25,.068],[.4,.057],[.55,.06],[.7,.09],[.82,.13],[.91,.18],[.965,.23]];
export const AQUARIUM_SCALE=.79;
export function glassEdge(y){
 if(y<=GLASS[0][0])return GLASS[0][1];
 for(let i=1;i<GLASS.length;i++){const [b,edge]=GLASS[i],[a,old]=GLASS[i-1];if(y<=b)return old+(edge-old)*(y-a)/(b-a)}
 return GLASS.at(-1)[1];
}
export function tankPosition(x,y,width,aspect=16/9,animated=true){
 const rx=width*.5*(animated?1.25:1.08)+.008,ry=rx*aspect;
 const cy=Math.max(.065+ry,Math.min(.935-ry,y));
 const edge=Math.max(glassEdge(cy-ry),glassEdge(cy+ry),glassEdge(cy))+rx+.012;
 return {x:Math.max(edge,Math.min(1-edge,x)),y:cy,rx,ry};
}
export function tankHome(index,total){
 const cols=Math.min(3,total),row=Math.floor(index/cols),col=index%cols;
 return [cols===1?.5:.25+col*.5/(cols-1), total<=3?.45:row===0?.31:.67];
}

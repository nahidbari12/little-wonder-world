// Keep scenery at its original scale while moving entire districts.
export const WORLD_LIMIT=53.5;
export const FARM_DZ=15, PLAY_DX=13, TRACK_DX=13, TRACK_DZ=12, GARDEN_DX=-12, WOODS_DZ=-13;
export const FOREST={id:'forest',name:'Magic Woods',icon:'🌳',x:0,z:-38,color:'#94caaa'};
export const layoutMark=(b,colliders)=>({counts:Object.fromEntries(Object.entries(b).map(([k,v])=>[k,v.length])),colliders:colliders.length});
export function shiftLayout(b,colliders,mark,dx,dz){
 for(const [k,items] of Object.entries(b))for(let i=mark.counts[k]||0;i<items.length;i++){items[i].m[12]+=dx;items[i].m[14]+=dz;}
 for(let i=mark.colliders;i<colliders.length;i++){colliders[i].x+=dx;colliders[i].z+=dz;}
}
export const BEACH={id:'beach',name:'Seashell Beach',icon:'🏖️',x:-36,z:33,color:'#f7dca5'};

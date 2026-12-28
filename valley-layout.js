// Districts retain the same model scale, but the world is twice as wide and long.
export const WORLD_LIMIT=107;
export const FARM_DZ=48, PLAY_DX=43, TRACK_DX=53, TRACK_DZ=39, GARDEN_DX=-43, WOODS_DZ=-49;
export const FOREST_SHIFT=-36, BEACH_DX=-40, BEACH_DZ=23;
export const FOREST={id:'forest',name:'Magic Woods',icon:'🌳',x:0,z:-38+FOREST_SHIFT,color:'#94caaa'};
export const BEACH={id:'beach',name:'Seashell Beach',icon:'🏖️',x:-36+BEACH_DX,z:33+BEACH_DZ,color:'#f7dca5'};
export const coastX=z=>-88+2*Math.sin(z*.07)+1.5*Math.sin(z*.16);
export const SCENIC=[
 {id:'meadow',name:'Butterfly Meadow',icon:'🦋',x:43,z:-57,color:'#e6b6e4'},
 {id:'hill',name:'Sunset Hills',icon:'🌄',x:-53,z:-69,color:'#f4c99d'},
 {id:'grove',name:'Starlight Grove',icon:'✨',x:80,z:-29,color:'#b5d3ce'}
];
export const layoutMark=(b,colliders)=>({counts:Object.fromEntries(Object.entries(b).map(([k,v])=>[k,v.length])),colliders:colliders.length});
export function shiftLayout(b,colliders,mark,dx,dz){
 for(const [k,items] of Object.entries(b))for(let i=mark.counts[k]||0;i<items.length;i++){const item=items[i];item.m[12]+=dx;item.m[14]+=dz;if(item.wind){item.wind.x+=dx;item.wind.z+=dz;item.wind.cx+=dx;item.wind.cz+=dz;}}
 for(let i=mark.colliders;i<colliders.length;i++){colliders[i].x+=dx;colliders[i].z+=dz;}
}
export function migratePosition(x,z,version){
 if(version===3)return{x,z};
 if(version!==2&&Math.abs(x)<=33.5&&Math.abs(z)<=33.5){
  if(x>20&&z>=23){x+=13;z+=12}else if(x>=19&&z>=6&&z<23)x+=13;else if(x>-16&&x<20&&z>=21)z+=15;else if(x<-16&&z<-9&&z>-24)x-=12;else if(z<-24)z-=13;
 }
 if(x<-30&&z>19){x+=BEACH_DX;z+=BEACH_DZ}
 else if(x>32&&z>=30){x+=TRACK_DX-13;z+=TRACK_DZ-12}
 else if(x>28&&z>=5&&z<30)x+=PLAY_DX-13;
 else if(x>-16&&x<20&&z>=35)z+=FARM_DZ-15;
 else if(x<-28&&z>-26&&z<-8)x+=GARDEN_DX+12;
 else if(Math.abs(x)<18&&z<-28)z+=FOREST_SHIFT;
 return{x,z};
}

export const stationPosition=q=>q.id==='garden'?{x:-59,z:-11}:q.id==='pond'?{x:26,z:-5}:({x:q.x+(q.id==='farm'?1:2),z:q.z-(q.id==='farm'?11.5:2.5)});

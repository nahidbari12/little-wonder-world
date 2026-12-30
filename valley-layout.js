// Districts retain the same model scale, but the world has roughly triple the previous ground area.
export const WORLD_LIMIT=185;
export const FARM_DZ=48, PLAY_DX=83, TRACK_DX=106, TRACK_DZ=82, GARDEN_DX=-90, WOODS_DZ=-98;
export const DUCK_POND={x:-5.3,z:34+FARM_DZ,rx:4.8,rz:3.6};
export const FOREST_SHIFT=-85, BEACH_DX=-103, BEACH_DZ=40, POND_DX=32;
export const FOREST={id:'forest',name:'Magic Woods',icon:'🌳',x:0,z:-38+FOREST_SHIFT,color:'#94caaa'};
export const BEACH={id:'beach',name:'Seashell Beach',icon:'🏖️',x:-36+BEACH_DX,z:33+BEACH_DZ,color:'#f7dca5'};
export const coastX=z=>-151+2*Math.sin(z*.07)+1.5*Math.sin(z*.16);
export const ZOO={id:'zoo',name:'Royal Wonder Zoo',icon:'🦒',x:-76,z:51,color:'#d6c49b'};
export const ZOO_BOUNDS={minX:-108,maxX:-44,minZ:54,maxZ:152};
export const zooContains=(x,z)=>x>=ZOO_BOUNDS.minX-3&&x<=ZOO_BOUNDS.maxX+3&&z>=ZOO_BOUNDS.minZ-8&&z<=ZOO_BOUNDS.maxZ+3;
export const SCENIC=[
 {id:'meadow',name:'Butterfly Meadow',icon:'🦋',x:69,z:-88,color:'#e6b6e4'},
 {id:'hill',name:'Sunset Hills',icon:'🌄',x:-85,z:-115,color:'#f4c99d'},
 {id:'grove',name:'Starlight Grove',icon:'✨',x:139,z:-51,color:'#b5d3ce'}
];
export const layoutMark=(b,colliders)=>({counts:Object.fromEntries(Object.entries(b).map(([k,v])=>[k,v.length])),colliders:colliders.length});
export function shiftLayout(b,colliders,mark,dx,dz){
 for(const [k,items] of Object.entries(b))for(let i=mark.counts[k]||0;i<items.length;i++){const item=items[i];item.m[12]+=dx;item.m[14]+=dz;if(item.wind){item.wind.x+=dx;item.wind.z+=dz;item.wind.cx+=dx;item.wind.cz+=dz;}}
 for(let i=mark.colliders;i<colliders.length;i++){colliders[i].x+=dx;colliders[i].z+=dz;}
}
export function migratePosition(x,z,version){
 if(version===4)return{x,z};
 if(version===3)return migrateV3(x,z);
 if(version!==2&&Math.abs(x)<=33.5&&Math.abs(z)<=33.5){
  if(x>20&&z>=23){x+=13;z+=12}else if(x>=19&&z>=6&&z<23)x+=13;else if(x>-16&&x<20&&z>=21)z+=15;else if(x<-16&&z<-9&&z>-24)x-=12;else if(z<-24)z-=13;
 }
 if(x<-30&&z>19){x+=-40;z+=23}
 else if(x>32&&z>=30){x+=53-13;z+=39-12}
 else if(x>28&&z>=5&&z<30)x+=43-13;
 else if(x>-16&&x<20&&z>=35)z+=48-15;
 else if(x<-28&&z>-26&&z<-8)x+=-43+12;
 else if(Math.abs(x)<18&&z<-28)z+=-36;
 return migrateV3(x,z);
}
function migrateV3(x,z){
 const zones=[[-76,56,[-63,17],28,30],[-65,-12,[-47,0],22,22],[0,-74,[0,-49],24,24],[66,12,[40,0],20,22],[79.7,63.1,[53,43],24,24],[21,-7,[32,0],14,13],[43,-57,[26,-31],19,19],[-53,-69,[-32,-46],19,19],[80,-29,[59,-22],19,19]];
 const zone=zones.filter(q=>Math.abs(x-q[0])<q[3]&&Math.abs(z-q[1])<q[4]).sort((a,b)=>Math.hypot(x-a[0],z-a[1])-Math.hypot(x-b[0],z-b[1]))[0];return zone?{x:x+zone[2][0],z:z+zone[2][1]}:{x,z};
}

// One source of truth for Bow's home, accessible approach, gift display and flight.
export const BOW_HOUSE={x:-28,z:7,tx:-28,tz:8.6,flightX:-28,flightZ:7.15,giftX:-29.4,giftZ:7.6};
export const stationPosition=q=>q.id==='village'?{x:4,z:-1.5}:q.id==='zoo'?{x:-67,z:49}:q.id==='garden'?{x:-106,z:-11}:q.id==='pond'?{x:58,z:-5}:({x:q.x+(q.id==='farm'?1:2),z:q.z-(q.id==='farm'?11.5:2.5)});

// Walkable district envelopes and three named discoveries per enlarged district.
export const DISTRICT_ZONES=[
 {id:'village',x:0,z:0,rx:31,rz:30,oldArea:28*28},
 {id:'home',x:-40,z:22,rx:25,rz:22,oldArea:18*15},
 {id:'garden',x:-112,z:-12,rx:22,rz:20,oldArea:24*19},
 {id:'pond',x:55,z:-15,rx:24,rz:23,oldArea:16*20},
 {id:'forest',x:FOREST.x,z:FOREST.z,rx:32,rz:26,oldArea:34*32},
 {id:'play',x:106,z:12,rx:24,rz:23,oldArea:24*20},
 {id:'track',x:132.7,z:106.1,rx:24,rz:24,oldArea:26*26},
 {id:'beach',x:BEACH.x+3,z:BEACH.z,rx:17,rz:38,oldArea:23*34},
 {id:'meadow',x:SCENIC[0].x,z:SCENIC[0].z,rx:19,rz:19,oldArea:20*20},
 {id:'hill',x:SCENIC[1].x,z:SCENIC[1].z,rx:19,rz:19,oldArea:20*20},
 {id:'grove',x:SCENIC[2].x,z:SCENIC[2].z,rx:19,rz:19,oldArea:20*20}
];
export function districtZone(x,z){return DISTRICT_ZONES.filter(q=>Math.abs(x-q.x)<=q.rx&&Math.abs(z-q.z)<=q.rz).sort((a,b)=>Math.hypot((x-a.x)/a.rx,(z-a.z)/a.rz)-Math.hypot((x-b.x)/b.rx,(z-b.z)/b.rz))[0]||null}
export const EXPLORATION_STOPS=[
 ['village','Rose plaza','🌷',-24,-18,'flowers'],['village','Market garden','🧺',24,-22,'market'],['village','Storybook park','📚',20,24,'park'],
 ['home','Apple orchard','🍎',-60,6,'orchard'],['home','Quiet garden','🌼',-62,30,'flowers'],['home','Stargazing lawn','⭐',-41,38,'stars'],
 ['garden','Sunflower field','🌻',-128,-26,'sunflowers'],['garden','Blossom walk','🌸',-96,-28,'flowers'],['garden','Little orchard','🍎',-113,6,'orchard'],
 ['pond','Reed lagoon','🪷',39,-27,'reeds'],['pond','Lakeside lookout','🐟',70,-21,'lookout'],['pond','Picnic cove','🧺',66,3,'park'],
 ['forest','Fern hollow','🌿',-22,-135,'forest'],['forest','Mushroom glade','🍄',21,-137,'mushroom'],['forest','Moonlit clearing','🌙',-19,-106,'stars'],
 ['play','Rainbow picnic','🌈',87,29,'park'],['play','Hopscotch square','🟪',120,-4,'hopscotch'],['play','Bubble garden','🫧',125,30,'bubbles'],
 ['track','Practice loop','🏁',116,90,'practice'],['track','Pit-stop plaza','🚗',148,92,'pit'],['track','Victory garden','🏆',146,123,'flowers'],
 ['beach','Seashell cove','🐚',-140,43,'shells'],['beach','Sandcastle shore','🏖️',-138,91,'sandcastle'],['beach','Palm picnic','🌴',-128,110,'palms'],
 ['meadow','Butterfly glade','🦋',55,-100,'flowers'],['meadow','Clover field','🍀',81,-103,'flowers'],['meadow','Rainbow grove','🌈',80,-73,'park'],
 ['hill','Sunset lookout','🌄',-99,-105,'lookout'],['hill','Golden garden','🌻',-98,-130,'sunflowers'],['hill','Hilltop picnic','🧺',-69,-128,'park'],
 ['grove','Moon garden','🌙',126,-64,'stars'],['grove','Crystal glade','💎',153,-63,'crystals'],['grove','Starlight picnic','✨',152,-37,'park']
].map(([district,name,icon,x,z,kind],i)=>({id:'explore-'+i,district,name,icon,x,z,kind,col:['#f4c979','#e6a7cf','#a8ccdf'][i%3]}));

// Original child-friendly pretend bakery: no timers to rush the player.
export const INGREDIENTS=[
 {name:'Flour',icon:'🌾',color:'#fff1dc'}, {name:'Egg',icon:'🥚',color:'#f9c65f'},
 {name:'Milk',icon:'🥛',color:'#fffdf5'}, {name:'Butter',icon:'🧈',color:'#ffe29a'},
 {name:'Sugar',icon:'🫙',color:'#fff6e7'}, {name:'Vanilla',icon:'🍶',color:'#e6b98b'}
];
export const RECIPES=[
 {name:'Cupcakes',singular:'Cupcake',ingredients:[0,1,2,3,4,5],mold:'liners'},
 {name:'Cookies',singular:'Cookie',ingredients:[0,3,4,1,5],mold:'tray'},
 {name:'Donuts',singular:'Donut',ingredients:[0,1,2,4,3],mold:'tray'}
];
export const MIX_TARGET=8,BAKE_MS=6500,BITES=3,BATCH_SIZE=2;
export const LINER_COLORS=['#e99ebc','#ab9be0','#80c5b1','#f2cb73','#9cc9ef','#dbb6e8'];
export const FROST_COLORS=['#f1a6c4','#a7c9f2','#c7aaf0','#f8d987','#a2ddbc','#fff0d7'];
export const FROST_NAMES=['Strawberry','Blueberry','Lilac','Lemon','Mint','Vanilla'];
export const TOPPINGS=[['🌈','Sprinkles'],['⭐','Stars'],['💗','Hearts'],['🍓','Berries'],['🍫','Chocolate'],['🍒','Cherries'],['🧇','Wafer'],['✨','Sparkles']];
const validSlot=i=>Number.isInteger(i)&&i>=0&&i<BATCH_SIZE;
const validColor=i=>Number.isInteger(i)&&i>=0&&i<6;
export function freshBake(type=0,stage='choose'){
 return {type:RECIPES[type]?type:0,stage,added:[],mix:0,bites:0,bakeAt:0,liners:[-1,-1],filled:[false,false],treats:Array.from({length:2},()=>({frost:-1,style:'swirl',items:[]}))};
}
export function bakeStep(s,event,value){
 const next=(patch)=>({...s,...patch});
 switch(event){
 case 'choose':return s.stage==='choose'&&RECIPES[value]?freshBake(value):s;
 case 'start':return s.stage==='choose'?next({stage:'add'}):s;
 case 'add':return s.stage==='add'&&RECIPES[s.type].ingredients.includes(value)&&!s.added.includes(value)?next({added:[...s.added,value]}):s;
 case 'mixStart':return s.stage==='add'&&s.added.length===RECIPES[s.type].ingredients.length?next({stage:'mix'}):s;
 case 'stir':return s.stage==='mix'&&s.mix<MIX_TARGET?next({mix:s.mix+1}):s;
 case 'mixDone':return s.stage==='mix'&&s.mix>=MIX_TARGET?next({stage:s.type===0?'prepare':'pour'}):s;
 case 'liner':{if(s.stage!=='prepare'||!validSlot(value?.slot)||!validColor(value.color))return s;const liners=s.liners.slice();liners[value.slot]=value.color;return next({liners})}
 case 'linersDone':return s.stage==='prepare'&&s.liners.every(validColor)?next({stage:'pour'}):s;
 case 'fill':{if(s.stage!=='pour'||!validSlot(value)||s.filled[value])return s;let filled=s.filled.slice();filled[value]=true;return next({filled})}
 case 'pourDone':return s.stage==='pour'&&s.filled.every(Boolean)?next({stage:'load'}):s;
 case 'load':return s.stage==='load'?next({stage:'oven'}):s;
 case 'bake':return s.stage==='oven'&&Number.isFinite(value)?next({stage:'baking',bakeAt:value}):s;
 case 'tick':return s.stage==='baking'&&value-s.bakeAt>=BAKE_MS?next({stage:'ready'}):s;
 case 'takeOut':return s.stage==='ready'?next({stage:'decorate'}):s;
 case 'frost':{if(s.stage!=='decorate'||!validSlot(value?.slot)||!validColor(value.color)||!['swirl','glaze'].includes(value.style))return s;
  return next({treats:s.treats.map((q,i)=>i===value.slot?{...q,frost:value.color,style:value.style}:q)})}
 case 'top':{if(s.stage!=='decorate'||!validSlot(value?.slot)||!Number.isInteger(value.tool)||!TOPPINGS[value.tool]||!Number.isFinite(value.x+value.y)||Math.abs(value.x)>130||Math.abs(value.y)>205)return s;
  return next({treats:s.treats.map((q,i)=>i===value.slot&&q.items.length<64?{...q,items:[...q.items,{tool:value.tool,x:value.x,y:value.y,color:validColor(value.color)?value.color:0,r:Number.isFinite(value.r)?value.r:0}]}:q)})}
 case 'undo':return s.stage==='decorate'&&validSlot(value)?next({treats:s.treats.map((q,i)=>i===value?{...q,items:q.items.slice(0,-1)}:q)}):s;
 case 'offer':return s.stage==='decorate'?next({stage:'feed'}):s;
 case 'bite':return s.stage==='feed'&&s.bites<BITES?next({bites:s.bites+1,stage:s.bites+1===BITES?'served':'feed'}):s;
 default:return s;
 }
}
// Preserve old recipe collection and sanitize new decorations before restoring.
export function restoreBake(record){
 const s=freshBake(record?.type,'decorate');
 if(Array.isArray(record?.liners))s.liners=s.liners.map((v,i)=>validColor(record.liners[i])?record.liners[i]:i);
 else s.liners=[0,1];
 const oldItems=Array.isArray(record?.items)?record.items.map(q=>({...q,x:q.x-360,y:q.y-318})):[],old={frost:record?.frost,style:'swirl',items:oldItems};
 const arr=Array.isArray(record?.treats)?record.treats:[old,old];
 s.treats=s.treats.map((_,i)=>{const q=arr[i]||{};return {frost:validColor(q.frost)?q.frost:-1,style:q.style==='glaze'?'glaze':'swirl',items:(Array.isArray(q.items)?q.items:[]).filter(v=>TOPPINGS[v?.tool]&&Number.isFinite(v.x+v.y)&&Math.abs(v.x)<130&&Math.abs(v.y)<205).slice(0,64).map(v=>({x:v.x,y:v.y,tool:v.tool,color:validColor(v.color)?v.color:0,r:Number.isFinite(v.r)?v.r:0}))}});
 return s;
}

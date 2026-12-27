// Pure recipe state machine. All recipes are forgiving pretend-play, not cooking instructions.
export const INGREDIENTS=[
 {name:'Flour',icon:'🌾',color:'#fff1dc'},
 {name:'Egg',icon:'🥚',color:'#f9c65f'},
 {name:'Milk',icon:'🥛',color:'#fffdf5'},
 {name:'Butter',icon:'🧈',color:'#ffe29a'},
 {name:'Sugar',icon:'🫙',color:'#fff6e7'},
 {name:'Vanilla',icon:'🍶',color:'#e6b98b'}
];
export const RECIPES=[
 {name:'Cupcake',ingredients:[0,1,2,3,4,5]},
 {name:'Cookie',ingredients:[0,3,4,1,5]},
 {name:'Donut',ingredients:[0,1,2,4,3]}
];
export const MIX_TARGET=6, BAKE_MS=4300, BITES=3;
export function freshBake(type=0,stage='choose'){
 return {type:RECIPES[type]?type:0,stage,added:[],mix:0,bites:0,bakeAt:0};
}
export function bakeStep(s,event,value){
 const next=(patch)=>({...s,...patch});
 switch(event){
 case 'choose':return s.stage==='choose'&&RECIPES[value]?freshBake(value):s;
 case 'start':return s.stage==='choose'?next({stage:'add'}):s;
 case 'add':{
  if(s.stage!=='add'||!RECIPES[s.type].ingredients.includes(value)||s.added.includes(value))return s;
  const added=[...s.added,value];return next({added});
 }
 case 'mixStart':return s.stage==='add'&&s.added.length===RECIPES[s.type].ingredients.length?next({stage:'mix'}):s;
 case 'stir':return s.stage==='mix'?next({mix:Math.min(MIX_TARGET,s.mix+1)}):s;
 case 'mixDone':return s.stage==='mix'&&s.mix>=MIX_TARGET?next({stage:'pour'}):s;
 case 'pour':return s.stage==='pour'?next({stage:'oven'}):s;
 case 'bake':return s.stage==='oven'&&Number.isFinite(value)?next({stage:'baking',bakeAt:value}):s;
 case 'tick':return s.stage==='baking'&&value-s.bakeAt>=BAKE_MS?next({stage:'ready'}):s;
 case 'takeOut':return s.stage==='ready'?next({stage:'decorate'}):s;
 case 'offer':return s.stage==='decorate'?next({stage:'feed'}):s;
 case 'bite':return s.stage==='feed'&&s.bites<BITES?next({bites:s.bites+1,stage:s.bites+1===BITES?'served':'feed'}):s;
 default:return s;
 }
}

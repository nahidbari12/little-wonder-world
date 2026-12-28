// Market goods and rewards are stored per player profile.
export const MARKET_KEY='wonder-valley-market-v1';
export const MARKET_STALLS=[
 {id:'flowers',name:'Flower shop',keeper:'Rosie',icon:'🌷',color:'#eab5c9',x:21,z:-19,tx:21,tz:-21,style:{hair:2,hairColor:3,skin:0,outfit:5,shoes:2,accessory:2}},
 {id:'trade',name:'Trading stall',keeper:'Oliver',icon:'⭐',color:'#b5c5e6',x:24,z:-19,tx:24,tz:-21,style:{boy:true,hair:1,hairColor:2,skin:2,outfit:7,shoes:1,accessory:0}},
 {id:'fruit',name:'Fruit market',keeper:'Honey',icon:'🍎',color:'#f2d69c',x:27,z:-19,tx:27,tz:-21,style:{hair:4,hairColor:1,skin:1,outfit:1,shoes:3,accessory:3}}
];
export const MARKET_GOODS=[
 {id:'apple',stall:'fruit',name:'Apple',icon:'🍎',amount:1},
 {id:'orange',stall:'fruit',name:'Orange',icon:'🍊',amount:1},
 {id:'berry',stall:'fruit',name:'Strawberries',icon:'🍓',amount:1},
 {id:'flower',stall:'flowers',name:'Flower bouquet',icon:'💐',amount:1}
];
export const MARKET_TRADES=[
 {id:'wood-star',name:'Wood for a star',icon:'⭐',cost:{wood:3},stars:1},
 {id:'shell-star',name:'Shells for a star',icon:'⭐',cost:{shell:3},stars:1},
 {id:'fruit-star',name:'Fruit basket for a star',icon:'⭐',cost:{apple:1,orange:1,berry:1},stars:1},
 {id:'bench-trade',name:'Rosewood garden bench',icon:'🪑',cost:{wood:2,pinecone:1},decor:'crafted-bench',color:0},
 {id:'lantern-trade',name:'Seashell lantern',icon:'🏮',cost:{wood:1,shell:3},decor:'shell-lantern',color:4}
];
export const MARKET_PLANTS=[
 {id:'rose',name:'Rose seeds',icon:'🌹',cost:{flower:2}},
 {id:'lavender',name:'Lavender seeds',icon:'🪻',cost:{flower:2}}
];
export const MARKET_RESTOCK=120000;
const count=v=>Number.isFinite(+v)?Math.max(0,Math.min(99999,Math.floor(+v))):0;
export function normalizeMarket(raw={},now=Date.now()){
 return {goods:Object.fromEntries(MARKET_GOODS.map(q=>[q.id,count(raw?.goods?.[q.id])])),ready:Object.fromEntries(MARKET_GOODS.map(q=>[q.id,Math.max(0,Math.min(now+MARKET_RESTOCK,Number(raw?.ready?.[q.id])||0))])),plants:MARKET_PLANTS.filter(q=>Array.isArray(raw?.plants)&&raw.plants.includes(q.id)).map(q=>q.id)};
}
export function collectMarket(m,id,now=Date.now()){
 const q=MARKET_GOODS.find(q=>q.id===id);if(!q||m.ready[id]>now||m.goods[id]>=99999)return false;
 m.goods[id]+=q.amount;m.ready[id]=now+MARKET_RESTOCK;return true;
}
export const canExchange=(inv,q)=>!!q&&Object.entries(q.cost).every(([id,n])=>(inv[id]||0)>=n);
export function exchangeMarket(m,final,totals,id,place=()=>false){
 const q=[...MARKET_TRADES,...MARKET_PLANTS].find(q=>q.id===id);if(!q||m.plants.includes(id))return null;
 const inv=Object.fromEntries(Object.entries(totals).map(([k,v])=>[k,Math.max(0,v-(final.spent[k]||0))]));
 if(!canExchange(inv,q)||q.decor&&!place(q))return null;
 for(const [k,n] of Object.entries(q.cost))final.spent[k]=(final.spent[k]||0)+n;
 if(MARKET_PLANTS.includes(q))m.plants.push(id);
 return q;
}

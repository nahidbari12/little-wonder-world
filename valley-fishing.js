// Local, profile-specific catch book. No timers, misses, or lost fish.
export const FISH_KEY='wonder-valley-fishing-v1';
export const FISH=[
 {id:'sun',name:'Sunshine Goldfish',color:'#ffd78c',note:'A little ray of sunshine!'},
 {id:'cherry',name:'Cherry Fish',color:'#ffc0d8',note:'Pink as a cherry blossom!'},
 {id:'moon',name:'Blue Moon Fish',color:'#a8dff5',note:'Shiny blue fins!'},
 {id:'mint',name:'Mint Stripe Fish',color:'#b9eed1',note:'Lovely little green stripes!'},
 {id:'star',name:'Lavender Star Fish',color:'#d9c2fa',note:'A sprinkle of purple magic!'},
 {id:'rainbow',name:'Rainbow Fish',color:'#ffe2b5',note:'All the colors of the rainbow!'}
];
export const REEL_STEPS=3;
export function normalizeFishing(raw={}){
 const counts=Object.fromEntries(FISH.map(q=>[q.id,Math.max(0,Math.min(9999,Math.floor(Number(raw?.counts?.[q.id])||0))) ]));
 return {counts};
}
export function nextFish(book,random=Math.random){
 const unseen=FISH.filter(q=>!book.counts[q.id]),pool=unseen.length?unseen:FISH;
 return pool[Math.min(pool.length-1,Math.max(0,Math.floor(random()*pool.length)))];
}
export function freshCast(){return {phase:'cast',reels:0,fish:null}}
export function fishStep(session,action,book,random=Math.random){
 if(action==='cast'&&session.phase==='cast')return {...session,phase:'bite',fish:nextFish(book,random)};
 if(action==='bite'&&session.phase==='bite')return {...session,phase:'reel'};
 if(action==='reel'&&session.phase==='reel'){const reels=session.reels+1;return {...session,reels,phase:reels===REEL_STEPS?'caught':'reel'};}
 return session;
}
export function recordCatch(book,session){
 if(session.phase!=='caught'||!FISH.some(q=>q.id===session.fish?.id))return false;
 const id=session.fish.id;book.counts[id]=Math.min(9999,book.counts[id]+1);session.phase='recorded';return true;
}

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

// Actual dock activity geometry. A flexible-looking rod, taut line, ripples and
// a little color-matched fish all live in the same 3D scene as the avatar.
import {part,group} from './valley-engine.js?v=68';
import {POND_DX} from './valley-layout.js?v=68';
export const FISH_DOCK={x:21+POND_DX,z:-8.05};
export function fishingRig(t,session){
 const p=Math.min(1,(session.reels||0)/REEL_STEPS),caught=session.phase==='recorded';
 const splash=session.phase==='reel',lift=caught?1:p*.26;
 return {grip:[21.34+POND_DX,1.26,-8.42],tip:[21.54+POND_DX,1.88+lift*.36,-9.49+lift*.30],
 bob:[21.55+POND_DX,caught?1.40+Math.sin(t*3)*.045:.145+Math.sin(t*(splash?9:2.5))*(splash?.055:.025),caught?-8.89:-11.6+p*2.0]};
}
function segment(b,color,a,c,r){const dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2],l=Math.hypot(dx,dy,dz);if(l>.001)part(b,'box',color,(a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2,r,r,l/2,Math.atan2(dx,dz),-Math.atan2(dy,Math.hypot(dx,dz)))}
export function drawFishing(b,t,session){
 const {grip,tip,bob}=fishingRig(t,session),mid=grip.map((v,i)=>(v+tip[i])/2);mid[1]+=.08;
 segment(b,'#b88b66',grip,mid,.037);segment(b,'#d5b37c',mid,tip,.023);if(session.phase==='cast')return;segment(b,'#fff1cf',tip,bob,.009);
 const [x,y,z]=bob;
 if(session.phase!=='recorded'){
  part(b,'silk','#fff7e9',x,y,z,.102,.098,.102);part(b,'silk','#ea8eaa',x,y+.065,z,.104,.057,.104);
  for(let i=0;i<2;i++){const a=(t*.53+i*.5)%1,r=.10+a*.35;for(let j=0;j<18;j++){const ang=j*Math.PI/9;part(b,'silk','#d1f7eb',x+Math.sin(ang)*r,.064,z+Math.cos(ang)*r,.023,.008,.023)}}return;
 }
 const q=session.fish;if(!q)return;const h=group(null,x,y-.18,z,Math.PI*.45+Math.sin(t*2)*.16,0,Math.sin(t*3)*.12),S=(c,xx,yy,zz,a,d,e,roll=0)=>part(b,'silk',c,xx,yy,zz,a,d,e,0,0,roll,h),idx=FISH.indexOf(q),col=['#ffc76a','#f5a8c8','#8ccbe6','#96ddbf','#bda2e9','#a9d9cb'][idx];
 S(col,0,0,0,.24,.21,.34);S(q.color,0,.16,-.03,.12,.15,.20);S(q.color,0,.04,-.37,.11,.22,.12);for(const side of [-1,1]){S(q.color,side*.20,-.07,0,.10,.12,.17,side*.5);S('#fff8ef',side*.16,.07,.20,.085,.102,.065);S('#382a3b',side*.17,.07,.244,.052,.070,.032);S('#fff',side*.17-.014,.10,.271,.015,.019,.012)}
 if(idx===5){for(let j=0;j<4;j++)S(['#f8b6cc','#fbd489','#a7d9b0','#b4a5eb'][j],0,0,-.18+j*.09,.242,.20,.045)}else if(idx===1||idx===3){for(let j of [-1,1])S('#fff2dc',0,0,j*.09,.244,.204,.025)}else if(idx===4)part(b,'star','#ffe8a2',.215,.03,.02,.07,.07,.07,Math.PI/2,0,0,h)
 S('#ee9caa',0,-.078,.302,.065,.035,.025);
}

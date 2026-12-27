// Original rope-puzzle engine: deterministic fixed-step physics, one-way
// rope constraints, tap/swipe cutting, spring pads and gentle moving goals.
export const DT=1/90;
const W=900,H=506;
const L=(name,start,anchors,target,extra={})=>({name,start,anchors,target,...extra});
const levels=[
 L('First snack',[450,166],[[450,45]],[450,408]),
 L('Swing time',[250,170],[[450,45]],[465,408]),
 L('Two ropes',[450,174],[[255,48],[645,48]],[645,408]),
 L('Swing the other way',[650,165],[[470,48]],[455,408]),
 L('Springy mushroom',[220,166],[[220,45]],[585,408],{pads:[{x:220,y:340,w:150,vx:250}]}),
 L('Choose a side',[450,174],[[245,48],[660,48]],[245,408]),
 L('Rainbow ride',[660,166],[[660,45]],[315,408],{pads:[{x:660,y:340,w:150,vx:-235}]}),
 L('Wiggly dragon',[420,165],[[420,45]],[460,408],{moving:75}),
 L('Triple ribbons',[450,175],[[245,45],[450,45],[655,45]],[655,408]),
 L('Mushroom magic',[300,160],[[240,50],[480,50]],[630,408],{pads:[{x:240,y:341,w:160,vx:265}]}),
 L('A long swing',[150,190],[[440,50]],[570,408]),
 L('Follow the dragon',[650,173],[[480,48]],[450,408],{moving:95}),
 L('Double spring',[185,160],[[185,45]],[735,408],{pads:[{x:185,y:315,w:145,vx:250},{x:540,y:315,w:150,vx:145}]}),
 L('Three little ropes',[455,170],[[250,45],[455,45],[665,45]],[250,408],{moving:48}),
 L('Rainbow finale',[650,175],[[440,40],[650,45]],[260,408],{pads:[{x:650,y:340,w:150,vx:-265}],moving:45})
];
export const LEVEL_COUNT=levels.length;
export function levelFor(n){
 const i=n<=levels.length?Math.max(0,n-1):5+(n-levels.length-1)%10, src=levels[i];
 if(n<=levels.length||Math.floor((n-levels.length-1)/10)%2===0)return src;
 return {...src,start:[W-src.start[0],src.start[1]],anchors:src.anchors.map(([x,y])=>[W-x,y]),target:[W-src.target[0],src.target[1]],pads:src.pads?.map(p=>({...p,x:W-p.x,vx:-p.vx}))};
}
export function createState(level){
 return {x:level.start[0],y:level.start[1],vx:0,vy:0,time:0,active:level.anchors.map(()=>true),lengths:level.anchors.map(([x,y])=>Math.hypot(level.start[0]-x,level.start[1]-y)),won:false,missed:false,bounced:0,padCooldown:0};
}
export function targetAt(level,time){return {x:level.target[0]+(level.moving||0)*Math.sin(time*1.5),y:level.target[1]}}
export function cutRope(state,i){if(state.active[i]&&!state.won&&!state.missed){state.active[i]=false;return true}return false}
export function step(level,s,dt=DT){
 if(s.won||s.missed)return;
 const ox=s.x,oy=s.y;s.time+=dt;s.padCooldown=Math.max(0,s.padCooldown-dt);
 s.vy+=540*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
 for(let pass=0;pass<5;pass++)for(let i=0;i<s.active.length;i++)if(s.active[i]){
  const [ax,ay]=level.anchors[i],dx=s.x-ax,dy=s.y-ay,d=Math.hypot(dx,dy),len=s.lengths[i];
  if(d>len){s.x=ax+dx*len/d;s.y=ay+dy*len/d}
 }
 s.vx=(s.x-ox)/dt*.9996;s.vy=(s.y-oy)/dt*.9996;
 if(!s.active.some(Boolean)){
  if(!s.padCooldown&&s.vy>0)for(const pad of level.pads||[])if(oy+23<=pad.y+3&&s.y+23>=pad.y&&Math.abs(s.x-pad.x)<=pad.w/2+12){
   s.y=pad.y-24;s.vy=-365;s.vx=pad.vx;s.padCooldown=.15;s.bounced++;break;
  }
  const target=targetAt(level,s.time);
  if(Math.hypot(s.x-target.x,s.y-target.y)<52&&s.vy>-65){s.won=true}
  else if(s.y>H+65||s.x<-85||s.x>W+85)s.missed=true;
 }
}
export function solve(level){
 // Generate a reproducible hint sequence from the same physics used in play.
 // Try every possible first rope, then sample release timing for the last rope.
 const n=level.anchors.length;
 let orders=[];function perm(a,rest){if(!rest.length)orders.push(a);else for(const x of rest)perm([...a,x],rest.filter(y=>y!==x))}perm([],Array.from({length:n},(_,i)=>i));
 const run=(order,delay)=>{let s=createState(level),schedule=[];for(let i=0;i<n;i++){let when=i===n-1?delay:i*.09;while(s.time+DT/2<when)step(level,s);cutRope(s,order[i]);schedule.push({time:s.time,index:order[i]})}
  const trail=[];for(let j=0;j<430&&!s.won&&!s.missed;j++){step(level,s);if(j%5===0)trail.push([s.x,s.y])}
  return s.won?{schedule,trail,bounced:s.bounced}:null};
 let best=null;for(const order of orders)for(let k=0;k<40;k++){
  const result=run(order,Math.max((n-1)*.09,k*.10));if(result&&(!best||result.bounced>best.bounced||result.schedule.at(-1).time<best.schedule.at(-1).time-.001&&result.bounced===best.bounced))best=result;
 }
 return best;
}
export function starsFor(level,solution){
 const path=solution?.trail||[];if(path.length<3)return [[level.start[0],240],[level.target[0],320],[level.target[0],375]];
 return [.22,.50,.78].map(f=>path[Math.min(path.length-1,Math.floor(path.length*f))]);
}

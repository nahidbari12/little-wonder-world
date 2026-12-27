// Original character animation timing. All motion is in simulation seconds;
// the same jump arc and land recovery work at 30, 60 or slower frame rates.
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
export const JUMP_PREP=.14,JUMP_RECOVER=.25;
export const makeMotion=()=>({phase:0,run:0,weight:0,speed:0,jump:null,land:0,side:1});
export function beginJump(m,boost=false){
 if(m.jump)return false;
 m.side*=-1;m.jump={time:0,flight:boost?1.01:.79,height:boost?1.35:.81,side:m.side};m.land=0;return true
}
export function resetJump(m){m.jump=null;m.land=0}
export function advanceJump(m,dt){
 m.land=Math.max(0,m.land-dt);const j=m.jump;
 if(!j)return{height:0,velocity:0,landed:false};
 const previous=j.time;j.time+=dt;
 const f=(j.time-JUMP_PREP)/j.flight,ground=JUMP_PREP+j.flight;
 const landed=previous<ground&&j.time>=ground;if(landed)m.land=.30;
 if(j.time>=ground+JUMP_RECOVER){m.jump=null;return{height:0,velocity:0,landed}}
 return{height:f>0&&f<1?4*j.height*f*(1-f):0,velocity:f>=0&&f<1?4*j.height*(1-2*f)/j.flight:0,landed}
}
// Distance-driven stride avoids feet cycling at standstill or when pushing into walls.
export function advanceGait(m,distance,dt,walking=true){
 const v=walking?distance/Math.max(dt,.001):0;
 const alpha=1-Math.exp(-dt*11);
 m.speed=mix(m.speed,v,alpha);
 m.run=mix(m.run,smooth((m.speed-2.3)/2.0),alpha);
 m.weight=mix(m.weight,clamp(m.speed/.95),alpha);
 m.phase=(m.phase+distance/ mix(.98,1.44,m.run)*Math.PI*2)%(Math.PI*2);
 return m
}
// Keyframes: anticipation, extension, relaxed midair tuck, reach for the
// ground, impact, settle. The two legs and arms have subtle follow-through.
const rest=[0,0,0,0,0,0,0,0];
const prep=[-.63,1.05,.66,-.15,.14,-.12,.03,.05];
const launch=[.09,.10,-1.55,-.40,-.035,.10,.12,.06];
const apex=[-.72,1.15,-1.05,-.80,.095,-.07,.24,.18];
const fall=[-.10,.30,-.58,-.30,.06,.02,.12,.08];
const contact=[-.13,.31,-.50,-.28,.08,-.04,.08,.04];
const impact=[-.62,1.09,-.18,-.63,.18,-.09,.04,.05];
function blend(a,b,t){return a.map((x,i)=>mix(x,b[i],smooth(t)))}
export function jumpPose(m){
 const j=m.jump;if(!j)return null;
 let k,flight=0,grounded=true;
 if(j.time<JUMP_PREP){const u=j.time/JUMP_PREP;k=u<.68?blend(rest,prep,u/.68):blend(prep,launch,(u-.68)/.32)}
 else if(j.time<JUMP_PREP+j.flight){flight=clamp((j.time-JUMP_PREP)/j.flight);grounded=false;
 k=flight<.43?blend(launch,apex,flight/.43):flight<.78?blend(apex,fall,(flight-.43)/.35):blend(fall,contact,(flight-.78)/.22)}
 else{const u=clamp((j.time-JUMP_PREP-j.flight)/JUMP_RECOVER);k=u<.33?blend(contact,impact,u/.33):blend(impact,rest,(u-.33)/.67)}
 const [hip,knee,arm,elbow,lean,head,spread,asym]=k;
 return{hip,knee,arm,elbow,lean,head,spread,asym:asym*j.side,grounded,flight,weight:grounded?0:Math.sin(Math.PI*flight),side:j.side}
}
export function jumpLeg(p,side){
 const thigh=p.hip+side*p.asym*.58,knee=Math.max(0,p.knee-side*p.asym*.42);
 // Sole contact estimated from the actual joint lengths. The grounded pose
 // lowers the hips as the knees bend, without sinking through the floor.
 const ankle=-(thigh+knee)* (p.grounded?1:.72);
 const reach=.24*Math.cos(thigh)+.24*Math.cos(thigh+knee)+.165;
 return{thigh,knee,ankle,reach}
}
export function jumpHipOffset(p){
 const reach=Math.max(jumpLeg(p,-1).reach,jumpLeg(p,1).reach);
 return p.grounded?clamp(reach-.645,-.25,.025):-.055*p.weight;
}
export function frameScale(current,averageMs,active){
 let target=averageMs>48?.68:averageMs>35?.78:averageMs>25?.88:1;
 if(!active)target=Math.min(target,.92);
 return clamp(current+(target-current)*(target<current?.27:.08),.65,1)
}

import {clearTreeConflicts} from './valley-map-clearance.js?v=83';
import {lifeScenery} from './valley-life.js?v=83';
import {treeCollision} from './wonder-story.js?v=83';
import {riderLeg,riderArm} from './valley-horse.js?v=83';
import {MARKET_STALLS} from './valley-market.js?v=83';
import {zooScenery} from './valley-zoo.js?v=83';
import {ZOO,zooContains} from './valley-layout.js?v=83';
import {markWind,windSnapshot} from './valley-polish.js?v=83';
import {jumpLeg,jumpHipOffset,petPaw} from './valley-motion.js?v=83';
import {finaleScenery} from './valley-finale.js?v=83';
import {beachScenery,beachContains} from './valley-beach.js?v=83';
import {forestScenery} from './valley-forest.js?v=83';
import {BOW_HOUSE,WORLD_LIMIT,FARM_DZ,PLAY_DX,TRACK_DX,TRACK_DZ,GARDEN_DX,WOODS_DZ,FOREST,BEACH,SCENIC,coastX,layoutMark,shiftLayout,stationPosition,POND_DX,districtZone,EXPLORATION_STOPS} from './valley-layout.js?v=83';
import {FARM,farmScenery,farmContains} from './valley-farm.js?v=83';
import {circle,rect,ellipse as colliderEllipse,makeCollision,routeTo,overlaps} from './valley-physics.js?v=83';
import {part,group,shade,rgb,batch,clamp,markScenery,scenerySnapshot} from './valley-engine.js?v=83';
const PI=Math.PI,TAU=PI*2;
const S=(b,p,c,x,y,z,a,d,e,yaw=0,pitch=0,roll=0)=>part(b,'sphere',c,x,y,z,a,d,e,yaw,pitch,roll,p);
const H=(b,p,c,x,y,z,a,d,e,yaw=0,pitch=0,roll=0)=>part(b,'silk',c,x,y,z,a,d,e,yaw,pitch,roll,p);
const L=(b,p,c,x,y,z,a,d,e,yaw=0,pitch=0,roll=0)=>part(b,'lock',c,x,y,z,a,d,e,yaw,pitch,roll,p);
const B=(b,p,c,x,y,z,a,d,e,yaw=0,pitch=0,roll=0)=>part(b,'box',c,x,y,z,a,d,e,yaw,pitch,roll,p);
const C=(b,p,c,x,y,z,a,d,e=a,yaw=0,pitch=0,roll=0)=>part(b,'cylinder',c,x,y,z,a,d,e,yaw,pitch,roll,p);
const K=(b,p,c,x,y,z,a,d,e=a,yaw=0,pitch=0,roll=0)=>part(b,'cone',c,x,y,z,a,d,e,yaw,pitch,roll,p);
const D=(b,p,c,x,y,z,a,e=a)=>part(b,'disc',c,x,y,z,a,.01,e,0,0,0,p);
const star=(b,p,c,x,y,z,a,yaw=0)=>part(b,'star',c,x,y,z,a,a,a,yaw,0,0,p);
const shadow=(b,x,z,a,e=a,opacity=.28,y=.036)=>part(b,'shadow',[.18,.30,.23,opacity],x,y,z,a,.01,e);
const palettes={grass:'#9dd69a',grass2:'#a5db9e',path:'#f6d9aa',wood:'#b98560',cream:'#fff0d7',leaf:'#72bd83',leaf2:'#9bd59b',deep:'#54a86b'};
export const SKINS=['#f8c7a5','#efb88e','#e5a16f','#c8895f','#ad704d','#895638'];
export const HAIRS=['#49303a','#995e43','#e9bc65','#b75c43','#af8bdb','#e884b4'];
export const CLOTHES=['#b69bed','#f7cc6b','#86c5ec','#f09fc0','#83c9ae','#d6b1ea','#f0a6be','#7798e6','#bda1ee','#f7ce72','#f5a4bb','#d6a8ee'];
export const SHOES=['#ed9cb8','#b59ae7','#fff0cf','#83c6ed','#e8bd63','#92ceac'];
const OUTFIT_ACCENTS=['#f4dfff','#fff1b2','#e1f6ff','#ffe5e9','#f7e5a4','#f7e8fc','#ffe9bb','#e4ddff','#fff3bd','#fff3da','#e5f4fb','#fceab4'];
export const PET_NAMES=['Kitten','Puppy','Bunny','Panda','Dragon'];
const PET_COLORS=['#f6cdab','#e7b487','#e0e4c9','#f5e9df','#a8d7b9'];
const PET_PALE=['#fff0d8','#fff0d7','#f4edd5','#fff3e6','#f5d8a6'];
export const STYLE_NAMES=['Bow','Crown','Cap','Flower','Scarf','None','Rainbow bow','Butterfly','Royal tiara'];
export function bow(b,p,col,x,y,z,s=.2){const q=group(p,x,y,z);S(b,q,col,-s*.68,0,0,s*.78,s*.57,s*.29,0,0,-.2);S(b,q,col,s*.68,0,0,s*.78,s*.57,s*.29,0,0,.2);S(b,q,'#ffe4a4',0,0,.05,s*.35,s*.35,s*.35)}
export function flower(b,p,x,y,z,col='#f7a4c8',size=.18){const q=group(p,x,y,z);for(let i=0;i<5;i++){let a=i*TAU/5;S(b,q,col,Math.cos(a)*size*.60,Math.sin(a)*size*.60,0,size*.48,size*.48,size*.20)}S(b,q,'#ffe284',0,0,size*.13,size*.36,size*.36,size*.28)}
function crown(b,p,x,y,z,s=.26){const q=group(p,x,y,z);C(b,q,'#f2c66a',0,0,0,s,.065,s);for(let i=0;i<5;i++){let a=i*TAU/5;K(b,q,'#ffdb79',Math.sin(a)*s*.79,.13,Math.cos(a)*s*.79,.075,.15,.075);S(b,q,'#f8ecff',Math.sin(a)*s*.79,.28,Math.cos(a)*s*.79,.055,.055,.055)}}
function smile(b,p,x,y,z,s=.16,col='#683b42'){for(let i=0;i<9;i++){const t=(i-4)/4;S(b,p,col,x+t*s,y+Math.abs(t)**1.8*s*.39,z-.025*Math.abs(t),s*.14,s*.115,s*.085)}}
function eye(b,p,x,y,z,blink,iris='#51352e',s=1){S(b,p,'#fffbf3',x,y,z,.122*s,.148*s*blink,.058*s);S(b,p,iris,x,y,z+.041*s,.082*s,.103*s*blink,.045*s);S(b,p,'#241e25',x,y,z+.073*s,.052*s,.067*s*blink,.023*s);if(blink>.35){S(b,p,'#fff',x-.024*s,y+.033*s*blink,z+.092*s,.024*s,.027*s,.012*s);S(b,p,'#fff6df',x+.028*s,y-.027*s,z+.09*s,.011*s,.012*s,.01*s)}}
function limb(b,p,skin,cloth,x,y,z,angle,side,nail,t,walk,cuddle=0,stroke=0,jump=null){
 const q=group(p,x,y,z,0,angle,side*(.15+.035*Math.sin(t*2.4)+(jump?jump.spread:0))-(side===1?cuddle*.69:0));H(b,q,cloth,0,-.025,0,.137,.136,.153);
 const elbow=group(q,0,-.16,0,0,jump?jump.elbow-side*jump.asym*.45:-.10-Math.abs(Math.sin(t*8))*walk*.18-(side===1?cuddle*.28:0));
 H(b,q,skin,0,-.139,0,.068,.15,.077);H(b,elbow,skin,0,-.123,.012,.063,.139,.067);
 H(b,elbow,skin,0,-.25,.018,.079,.085,.06);H(b,elbow,skin,side*.059,-.237,.041,.026,.045,.031,0,0,-side*.38);
 for(let j=0;j<3;j++)H(b,elbow,nail,(j-1)*.032,-.281,.065,.013,.020,.008);
}
function hairStyle(b,h,hair,hs,accent,t,walk){
 // Whole masses and long continuous sculpted locks, rather than rows of balls.
 H(b,h,hair,0,.10,-.16,.493,.526,.415);
 H(b,h,shade(hair,1.035),0,.35,-.04,.465,.258,.382);
 // Side-swept bangs leave the brows, cheeks and ears uncovered.
 for(let i=0;i<5;i++){const u=(i-2)/2;H(b,h,shade(hair,1.025+(i%2)*.035),u*.185,.35+u*.052,.205,.185,.104,.183,0,.17,-.36)}
 for(const side of [-1,1]){
  if(hs===0){
   for(let i=0;i<4;i++){let yy=.20-i*.146;L(b,h,shade(hair,1.02+(i%2)*.055),side*(.425+.018*Math.sin(i)),yy,-.045,.23,.17,.205,side*.23,0,side*(.2+i*.04))}
   for(let i=0;i<3;i++)L(b,h,shade(hair,1.04),side*(.23+i*.09),.37-i*.02,-.26,.21,.18,.20,side*.7,0,.55);
  }else if(hs===3||hs===4){
   const count=hs===3?4:3;for(let i=0;i<count;i++){const u=(i-1.4)/2;L(b,h,shade(hair,1.02+i*.025),side*(.38+.055*u),-.03-(hs===3?.10:0),-.13+u*.10,.22,hs===3?.43:.30,.25,side*.22,0,-side*.15+Math.sin(t*3+i)*walk*.035)}
   H(b,h,hair,side*.36,-.03,.04,.12,.28,.17,0,0,-side*.13);
  }else{
   H(b,h,hair,side*.404,.155,.02,.125,.254,.16,0,0,side*.19);
   if(hs===5){for(let i=0;i<4;i++){const u=i*.13;H(b,h,shade(hair,1.02),side*(.435+.022*(i%2)),.035-u,-.055,.093,.095,.102,0,0,side*.31);H(b,h,shade(hair,1.12),side*(.415-.018*(i%2)),.013-u,.012,.066,.086,.063,0,0,-side*.28)}bow(b,h,accent,side*.44,-.47,.02,.075)}
  }
 }
 if(hs===1){H(b,h,hair,.10,.24,-.43,.24,.21,.24);const q=group(h,.14,.20,-.48,0,Math.sin(t*4)*walk*.13,.14);L(b,q,shade(hair,1.04),0,-.23,0,.41,.38,.33);L(b,q,hair,.10,-.28,-.04,.32,.35,.27);bow(b,h,accent,.13,.32,-.38,.115)}
 if(hs===2){H(b,h,hair,0,.55,-.10,.285,.246,.29);for(let i=0;i<6;i++){let a=i*TAU/6;H(b,h,shade(hair,1.02+i%2*.055),Math.sin(a)*.13,.59+Math.cos(a)*.025,-.10+Math.cos(a)*.10,.17,.20,.12,a,.20,.38)}H(b,h,accent,0,.46,-.10,.29,.036,.28)}
}
function boyHair(b,h,hair,hs){
 // Sculpted short hairstyle volume and continuous, tapered locks above the ears.
 H(b,h,hair,0,.18,-.13,.455,.40,.385);
 H(b,h,shade(hair,1.04),0,.35,-.035,.432,.245,.355);
 for(const side of [-1,1])H(b,h,hair,side*.375,.19,-.075,.13,.23,.19,0,0,side*.17);
 if(hs===2){for(let i=0;i<8;i++){const a=i*TAU/8;L(b,h,shade(hair,1.04+(i%2)*.07),Math.sin(a)*.22,.44+Math.cos(a)*.06,Math.cos(a)*.19,.19,.175,.18,a,0,.34)}}
 else if(hs===3){for(let i=0;i<5;i++){let u=i-2;L(b,h,shade(hair,1.06),u*.145,.43-Math.abs(u)*.035,.13,.135,.22,.16,0,.22,u*.16)}}
 else if(hs===4){H(b,h,shade(hair,1.05),0,.34,.05,.417,.18,.35);for(let i=0;i<5;i++)H(b,h,shade(hair,1.015),i*.13-.26,.32,.25,.105,.08,.098)}
 else{for(let i=0;i<5;i++){let u=(i-2)/2;L(b,h,shade(hair,1.04+i%2*.055),u*.15,.37+u*(hs===1?.095:.04),.215,.19,hs===5?.185:.125,.165,0,.1,hs===1?-.63:-.32)}
 if(hs===0||hs===5)L(b,h,shade(hair,1.12),-.08,.53,.04,.20,.13,.22,0,.17,-.30)}
}
// Mounted limbs use explicit shoulder/elbow and hip/knee/ankle joints.
function mountedSegment(b,p,col,a,z,r,width=r){const dx=z[0]-a[0],dy=z[1]-a[1],dz=z[2]-a[2];H(b,p,col,(a[0]+z[0])/2,(a[1]+z[1])/2,(a[2]+z[2])/2,width,Math.hypot(dx,dy,dz)/2+r*.33,r,Math.atan2(dx,dz),Math.atan2(Math.hypot(dx,dz),dy))}
export function avatar(b,x,y,z,yaw,style,t,walk=0,action=0){
 const boy=style.boy===true,skin=SKINS[style.skin]||SKINS[2],hair=HAIRS[style.hairColor]||HAIRS[0],cloth=CLOTHES[style.outfit]||CLOTHES[0],accent=OUTFIT_ACCENTS[style.outfit]||OUTFIT_ACCENTS[0],shoe=SHOES[style.shoes]||SHOES[0],nail=['#ed88ad','#b69aea','#78c8bb','#f7ce64','#72b9e1','#f2b2d3'][style.nails]||'#ed88ad';
 const pose=typeof action==='object'?action:{crouch:action?1:0,stroke:0},jump=pose.jump||null,gait=pose.gait,cuddle=jump?0:clamp(pose.crouch||0,0,1),stroke=pose.stroke||0,run=gait?.run||0,railSeat=clamp(pose.railSeat||0,0,1),mounted=pose.horseSeat===true;
 if(gait&&!jump)walk=gait.weight;const step=gait?.phase??t*8.6,walkBob=jump?0:walk*(.022+.025*run)*(1-Math.cos(step*2))*.5,hipDrop=jump?jumpHipOffset(jump):0;
 const p=group(null,x,y+walkBob+(!jump&&!mounted?Math.sin(t*2.3)*.007:0),z,yaw,pose.sleep?-Math.PI/2:pose.swim?-.20:0,0);
 const height=pose.jumpHeight||0,shadowSize=1+height*.25,ground=pose.groundY??.036;if(!mounted)shadow(b,x,z,.66*shadowSize,.46*shadowSize,.32/(1+height*.85),ground);if(!mounted&&height<.12)shadow(b,x,z,.38,.27,.13*(1-height/.12),ground+.001);
 const pants=mounted||boy||[4,8,10].includes(style.outfit),hip=group(p,0,.66-.19*cuddle+hipDrop,-.05*cuddle,0,0,jump?0:Math.sin(step)*walk*.025);
 for(const side of [-1,1]){
  if(mounted){const l=riderLeg(side),trouser=boy?'#7696b8':shade(cloth,.94);mountedSegment(b,p,trouser,l.hip,l.knee,.105,.109);H(b,p,trouser,...l.knee,.102,.115,.104);mountedSegment(b,p,trouser,l.knee,l.ankle,.086);H(b,p,'#fff2dc',l.ankle[0],l.ankle[1],l.ankle[2],.10,.041,.105);H(b,p,shoe,...l.foot,.119,.09,.15);H(b,p,'#fff5eb',l.foot[0],l.foot[1]-.072,l.foot[2],.12,.026,.151);continue}
  const leg=jump?jumpLeg(jump,side):null,cycle=Math.sin(step)*side,thigh=leg?leg.thigh:cycle*walk*(.36+.21*run)-.79*cuddle-.76*railSeat,bend=leg?leg.knee:Math.max(0,cycle)*walk*(.42+.35*run)+1.34*cuddle+.47*railSeat;
  const q=group(hip,side*.133,0,0,0,thigh),knee=group(q,0,-.24,0,0,bend),foot=group(knee,0,-.24,0,0,leg?leg.ankle:-(thigh+bend)*walk*.65);
  const shorts=boy&&[0,1,2,9,10,11].includes(style.outfit),trouser=boy?([4,8].includes(style.outfit)?cloth:'#7696b8'):cloth;H(b,q,pants?trouser:skin,0,-.10,0,.103,.17,.10);H(b,knee,pants&&!shorts?trouser:skin,0,-.095,0,.088,.16,.09);
  if(pants&&!shorts)H(b,knee,shade(trouser,1.10),0,-.22,0,.103,.039,.106);
  H(b,foot,'#fff6ed',0,.008,0,.100,.053,.105);H(b,foot,shoe,0,-.08,.055,.135,.105,.18);
  H(b,foot,'#fff5ef',0,-.125,.061,.137,.04,.186);H(b,foot,accent,0,-.04,.162,.084,.033,.035);H(b,foot,shade(shoe,1.13),0,-.01,.024,.116,.025,.10);
 }
 const body=group(p,0,-.22*cuddle+hipDrop,.02*cuddle,0,.13*cuddle-.09*railSeat+(jump?jump.lean:walk*(.035+.105*run)),jump?jump.asym*.18:Math.sin(step)*walk*.035);
 H(b,body,skin,0,1.29,0,.112,.151,.115);
 H(b,body,cloth,0,.94,0,.267,.317,.193);
 // Tailored neckline, layered fabric, satin waistband, and matching trim.
 H(b,body,accent,0,1.174,.093,.154,.048,.103);H(b,body,cloth,0,1.16,.12,.12,.027,.088);
 if(!pants){
  const dressWidth=[.45,.46,.43,.45,.42,.49,.45,.41,.42,.46,.43,.48][style.outfit]||.45;
  part(b,'dress',cloth,0,.65,0,dressWidth,.265,.335,0,0,0,body);
  part(b,'dress',shade(cloth,1.12),0,.51,0,dressWidth*1.04,.165,.35,0,0,0,body);
  for(let i=0;i<12;i++){let a=i*TAU/12;H(b,body,shade(accent,1.04),Math.cos(a)*dressWidth*.98,.34,Math.sin(a)*.345,.092,.039,.047,a,0,Math.cos(a)*.20);if(i%2===0)star(b,body,accent,Math.sin(a)*dressWidth*.75,.58,Math.cos(a)*.30,.043,a)}
 }else{
  H(b,body,cloth,0,.70,0,.29,.21,.193);
  if(style.outfit===4||boy&&style.outfit===8){for(const side of [-1,1]){H(b,body,accent,side*.132,1.085,.155,.034,.153,.032,0,0,side*.10);H(b,body,'#f5d37c',side*.128,.97,.182,.030,.030,.018)}star(b,body,accent,0,.89,.209,.08)}
 }
 if(boy){H(b,body,accent,0,.83,0,.277,.034,.20);if([0,6,7,11].includes(style.outfit)){H(b,body,'#fff2d7',0,.98,.19,.148,.215,.029);for(const side of [-1,1])H(b,body,shade(cloth,.87),side*.137,.98,.197,.045,.20,.023);star(b,body,accent,0,1.01,.23,.076)}else if(style.outfit===3){H(b,body,shade(cloth,.9),0,1.2,-.06,.20,.09,.16);H(b,body,accent,0,.9,.199,.118,.072,.027)}else if(![4,8].includes(style.outfit)){star(b,body,accent,0,1.0,.203,.09);if(style.outfit===2)for(let j=0;j<3;j++)H(b,body,'#fff5e6',0,.87+j*.07,.19,.20,.018,.026)}}else{H(b,body,accent,0,.83,0,.277,.046,.20);bow(b,body,accent,0,.83,.222,.078);}
 if(!boy&&[0,5,11].includes(style.outfit)){for(let side of [-1,1]){const q=group(body,side*.12,1.00,-.15,side*.13,0,-side*(.48+Math.sin(t*3)*walk*.05));H(b,q,shade(cloth,1.17),side*.30,.12,-.04,.25,.39,.052);H(b,q,accent,side*.32,.11,-.075,.13,.28,.025);H(b,q,cloth,side*.25,-.17,-.04,.20,.23,.05)}}
 if(mounted){for(const side of [-1,1]){const a=riderArm(side);H(b,p,cloth,...a.shoulder,.14,.14,.15);mountedSegment(b,p,skin,a.shoulder,a.elbow,.071);mountedSegment(b,p,skin,a.elbow,a.hand,.062);H(b,p,skin,...a.hand,.079,.072,.066);H(b,p,skin,a.hand[0]-side*.043,a.hand[1]+.01,a.hand[2]+.042,.028,.043,.03)}}else for(const side of [-1,1])limb(b,body,skin,cloth,side*.27,1.10,0,jump?jump.arm+side*jump.asym:-Math.sin(step)*walk*(.36+.28*run)*side-(side===1?cuddle*(1.27+.12*stroke):cuddle*.24)*(1-railSeat)-railSeat*.23-(pose.carry?.86:0)+(pose.swim?Math.sin(t*5+side)*.60:0)+(pose.dance?-.65+Math.sin(t*5+side)*.75:0)+(pose.fishing&&side===-1?-1.05:0)-(side===1?(pose.wave||0)*3.8:0)-(pose.stretch||0)*2.5,side,boy?skin:nail,t,walk,cuddle,stroke,jump);
 const h=group(body,0,1.66,0,Math.sin(t*.9)*.025+(pose.look||0),-.29+Math.sin(t*1.5)*.012+(jump?jump.head:walk*.14)+ .39*cuddle*(1-railSeat),Math.sin(t*2.4)*(.015+walk*.025));
 if(boy)boyHair(b,h,hair,style.hair||0);else hairStyle(b,h,hair,style.hair||0,accent,t,jump?.weight||walk);
 const cyc=(t+.4)%4.6,blink=pose.sleep?.10:cyc<.17?Math.max(.10,Math.abs(cyc-.085)/.085):1,faceColor=[...rgb(skin).slice(0,3),blink];
 // Actual facial art is curved over a sculpted 3D mesh. Skin tone is still chosen live.
 part(b,'face'+clamp(style.skin|0,0,5),faceColor,0,-.025,.055,.449,.469,.373,0,0,0,h);
 for(const side of [-1,1]){H(b,h,skin,side*.436,-.070,.044,.064,.092,.072);H(b,h,shade(skin,.88),side*.456,-.072,.095,.025,.042,.025)}
 if(style.makeup===2||style.makeup===4)for(const side of [-1,1])star(b,h,'#fff1b7',side*.29,-.18,.35,.032);
 if(boy&&style.accessory===1){H(b,h,'#8fb8e3',0,.44,-.04,.47,.22,.38);H(b,h,'#6c98c7',0,.36,.36,.32,.045,.24);star(b,h,'#ffe5aa',0,.47,.329,.075)}else if(boy&&style.accessory===3){H(b,h,'#95c6bb',0,.36,.12,.45,.055,.35)}else if(boy&&style.accessory===4){for(const side of [-1,1]){const q=group(h,side*.18,-.065,.366);for(let j=0;j<14;j++){let a=j*TAU/14;S(b,q,'#78608a',Math.cos(a)*.14,Math.sin(a)*.13,0,.027,.027,.025)}}H(b,h,'#78608a',0,-.048,.4,.045,.018,.02)}else if(style.accessory===1)bow(b,h,'#efa9cf',-.31,.38,.285,.11);if(style.accessory===2)crown(b,h,0,.63,.05,.21);if(!boy&&style.accessory===3)flower(b,h,.35,.37,.27,'#f5abc7',.12);if(!boy&&style.accessory===4){bow(b,h,'#ac89e7',.35,.36,.28,.11);H(b,h,'#ffe7ac',.35,.36,.33,.022,.087,.022)}
 if(style.accessory===5){const q=group(body,.47,.62,.17,0,0,-.32);C(b,q,'#e3b26d',0,.22,0,.025,.24,.025);star(b,q,'#ffdf76',0,.49,0,.14)}
}
export function petModel(b,x,y,z,yaw,pet,t,walk=0,happy=0,beingPet=0,pose='',gait=null){
 const a=clamp(pet.animal|0,0,4),col=PET_COLORS[a],pale=PET_PALE[a],dark=a===3?'#574b51':shade(col,.91),hop=(gait?Math.abs(Math.sin(gait.phase*TAU*2))*gait.weight*.025:Math.abs(Math.sin(t*9))*walk*.058)+(happy&&!beingPet?Math.abs(Math.sin(t*8))*.13:0),p=group(null,x,y+hop+(pose==='sleep'?-.14:pose==='stretch'?-.045:0),z,yaw+(pose==='trick'?Math.sin(t*4)*.38:0),pose==='sleep'?.14:0,pose==='sleep'?.19:0);
 shadow(b,x,z,.43,.31);H(b,p,col,0,.30,-.12,.28,.28,.36);H(b,p,pale,0,.35,.16,.209,.233,.155);
 for(const side of [-1,1])for(const d of [-1,1]){
  const step=gait?petPaw(gait,side,d):null;
  const q=step?group(p,side*.17,.19+step.lift,d*.20-.08+step.offset):group(p,side*.17,.19,d*.20-.08,0,Math.sin(t*8+side*d*PI/2)*walk*.40);
  if(step)H(b,p,a===3?dark:col,side*.17,.19+step.lift*.5,d*.20-.08+step.offset*.5,.115,.14+Math.abs(step.offset)*.18,.12,0,-Math.atan2(step.offset,.19));
  else H(b,q,a===3?dark:col,0,-.02,0,.123,.14,.12);
  H(b,q,a===3?dark:pale,0,-.11,.038,.131,.082,.135);
  if(d===1)for(let i=0;i<2;i++)H(b,q,shade(a===3?dark:pale,.86),(i-.5)*.041,-.105,.144,.008,.027,.008)
 }
 const h=group(p,0,.72,.12,Math.sin(t*1.65)*.04,-.32+Math.sin(t*1.9)*.035+walk*.18-.14*beingPet+(pose==='curious'?.22:pose==='stretch'?.14:0),Math.sin(t*2.2)*(.025+(happy?.08:0))+beingPet*.08);
 const cyc=(t+.8)%4.8,blink=pose==='sleep'?.10:beingPet>.65?(.24+.76*Math.abs(Math.sin(t*2.5))):cyc<.16?Math.max(.10,Math.abs(cyc-.08)/.08):1;
 part(b,'petface'+a,[...rgb(col).slice(0,3),blink],0,0,.025,.422,.353,.323,0,0,0,h);
 for(const side of [-1,1]){
  if(a===0){
   const q=group(h,side*.285,.255,-.055,0,0,-side*.30+Math.sin(t*2+side)*.04);
   part(b,'ear',col,0,.116,0,.191,.237,.139,0,0,0,q);part(b,'ear','#e9a9a8',0,.116,.105,.119,.161,.053,0,0,0,q);H(b,q,pale,-side*.045,-.02,.09,.061,.066,.048);
  }
  if(a===1){const q=group(h,side*.344,.087,-.055,0,Math.sin(t*4)*walk*.09,side*.37);H(b,q,shade(col,.83),0,-.079,0,.149,.25,.14);H(b,q,shade(col,.98),0,-.05,.052,.10,.18,.08)}
  if(a===2){const q=group(h,side*.292,.22,-.035,0,0,side*.43+Math.sin(t*4+side)*walk*.08);H(b,q,col,0,-.13,0,.122,.35,.104);H(b,q,'#eeb5bb',0,-.155,.08,.076,.248,.038)}
  if(a===3)H(b,h,dark,side*.283,.276,-.035,.15,.152,.12);
  if(a===4){for(let i=0;i<2;i++)H(b,h,'#f5ce99',side*(.298+i*.08),.20-i*.16,-.035,.096,.148,.099,0,0,side*.50);H(b,h,'#f6d09c',side*.20,.32,-.04,.091,.123,.093,0,0,side*.33);}
 }
 if(a===0||a===1){const q=group(p,0,.32,-.42,Math.sin(t*3.2)*(pose==='curious'?.63:.28),0,Math.sin(t*3)*.13);part(b,'tail',col,0,0,0,.26,.245,.30,0,0,-.16,q)}
 if(a===2||a===3)H(b,p,pale,0,.31,-.42,.14,.13,.13);
 if(a===4){for(const side of [-1,1]){const q=group(p,side*.22,.42,-.17,side*Math.sin(t*3)*.15,0,-side*.47);H(b,q,col,side*.20,.09,0,.24,.18,.055);H(b,q,'#f2baac',side*.22,.09,.041,.18,.13,.026);H(b,q,col,side*.15,.18,.02,.17,.034,.043,0,0,-side*.37)}for(let i=0;i<3;i++)H(b,p,'#f4cd99',0,.54-i*.045,-.30-i*.12,.06,.078,.065);H(b,p,col,0,.27,-.48,.125,.112,.23);H(b,h,'#f5cd9b',0,.32,-.025,.079,.12,.084)}
 const st=pet.style??5;
 if(st===0||st===6||st===7)bow(b,h,st===6?'#bba2eb':st===7?'#90d9d0':'#f5a3cb',-.235,.30,.18,.13);
 if(st===1||st===8)crown(b,h,0,.37,.02,.245);
 if(st===2){H(b,h,'#8cb8e7',0,.295,.035,.31,.125,.265);H(b,h,'#80a9df',0,.251,.24,.29,.038,.19)}
 if(st===3)flower(b,h,.26,.27,.17,'#ed9fbf',.13);
 if(st===4){C(b,p,'#eba3b6',0,.47,.16,.248,.06,.24);H(b,p,'#eba3b6',.12,.32,.32,.09,.14,.036,0,0,-.25)}
 if(happy)for(let i=0;i<3;i++)star(b,p,'#ffe4a2',Math.sin(t*3+i*2)*.48,1.20+Math.sin(t*3+i)*.16,Math.cos(t*3+i*2)*.35,.065,t);
}
export function tree(b,x,z,s=1,kind=0){const start=scenerySnapshot(b),p=group(null,x,0,z,0,0,0,s);shadow(b,x,z,.87*s,.65*s);C(b,p,'#b58d66',0,.69,0,.19,.71,.20);C(b,p,'#c8a177',.08,1.03,.06,.12,.49,.12,0,0,-.35);const wind=windSnapshot(b);const colors=kind===1?['#efb6c9','#f4c8da','#db9cc2']:kind===2?['#86cb99','#95d9a7','#6db683']:['#70bc84','#96d398','#83c98c'];for(let i=0;i<5;i++){let a=i*TAU/5;S(b,p,colors[i%3],Math.cos(a)*.40,1.58+(i%2)*.16,Math.sin(a)*.37,.65,.66,.61)}S(b,p,colors[1],0,2.13,0,.68,.64,.66);if(kind===2)for(let i=0;i<5;i++){let a=i*TAU/5;S(b,p,'#f6a0a8',Math.cos(a)*.69,1.7,Math.sin(a)*.69,.12,.13,.12)}markWind(b,{x,z},wind,.065*s);markScenery(b,start,"tree")}
export function flowers(b,x,z,s=1,seed=0){const wind=windSnapshot(b),p=group(null,x,0,z,0,0,0,s),cols=['#ffb6d0','#f9d979','#b6a4ed','#f9e6e0','#93d9d5'];for(let i=0;i<4;i++){let a=i*2.4,xx=Math.cos(a)*.28,zz=Math.sin(a)*.28,h=.20+(i%2)*.15;C(b,p,'#75b879',xx,h/2,zz,.022,h/2,.022);S(b,p,'#83c78e',xx+.07,h*.4,zz,.10,.035,.06,0,0,.4);const q=group(p,xx,h,zz,a,Math.PI/2);flower(b,q,0,0,0,cols[(seed+i)%5],.12)}markWind(b,{x,z},wind,.025*s)}
export function fence(b,p,x,y,z,color='#f9e6c7',yaw=0){let q=group(p,x,y,z,yaw);for(let i of [-1,0,1]){B(b,q,color,i*.41,.25,0,.055,.25,.055);K(b,q,color,i*.41,.54,0,.08,.09,.08)}for(let h of [.17,.38])B(b,q,color,0,h,0,.5,.04,.04)}
export function bench(b,p,x,y,z,col='#e6b181',yaw=0){const q=group(p,x,y,z,yaw);B(b,q,col,0,.42,0,.66,.08,.29);B(b,q,col,0,.74,-.23,.66,.20,.055);for(let s of [-1,1]){B(b,q,'#b9a58f',s*.47,.21,0,.06,.21,.21);B(b,q,col,s*.60,.60,0,.05,.06,.28)}}
export function lamp(b,p,x,y,z){const q=group(p,x,y,z);C(b,q,'#a898ba',0,.75,0,.045,.75,.045);C(b,q,'#a898ba',0,.03,0,.23,.04,.23);S(b,q,'#fff2b6',0,1.51,0,.18,.22,.18);K(b,q,'#987caa',0,1.77,0,.25,.15,.25);C(b,q,'#987caa',0,1.31,0,.20,.05,.20)}
export function cottage(b,x,z,opts={}){
 const start=scenerySnapshot(b),s=opts.s||1,wall=opts.wall||'#fff0dc',roof=opts.roof||'#c59ce7',door=opts.door||'#a5c9ca',yaw=opts.yaw||0,p=group(null,x,0,z,yaw,0,0,s);shadow(b,x,z,2.2*s,1.9*s);
 B(b,p,'#e3caa8',0,.11,0,1.65,.11,1.38);B(b,p,wall,0,1.10,0,1.55,1.03,1.24);
 // Layered roof, contrasting gable trim and tiny shingle ridges.
 part(b,'roof',roof,0,2.58,0,1.79,.73,1.48,0,0,0,p);
 for(let i=0;i<6;i++)for(let side of [-1,1]){const xx=side*(.21+i*.26);B(b,p,shade(roof,i%2?1.04:.94),xx,3.29-Math.abs(xx)*.80,0,.039,.026,1.49,0,0,-side*.68)}
 B(b,p,shade(roof,.92),0,2.04,0,1.83,.08,1.51);B(b,p,'#f4dbbd',-.95,2.83,-.5,.18,.56,.18);B(b,p,'#d8b594',-.95,3.40,-.5,.24,.075,.24);
 B(b,p,door,0,.65,1.255,.38,.65,.055);S(b,p,door,0,1.26,1.26,.38,.25,.072);S(b,p,'#f5d78b',.25,.63,1.33,.055,.055,.04);B(b,p,'#edc8a0',0,.08,1.57,.58,.08,.32);
 for(let side of [-1,1]){
  B(b,p,'#e1bc94',side*.93,1.33,1.26,.38,.39,.05);B(b,p,'#9bd2e8',side*.93,1.33,1.32,.32,.33,.04);
  B(b,p,'#fff2dc',side*.93,1.33,1.37,.025,.34,.03);B(b,p,'#fff2dc',side*.93,1.33,1.37,.33,.025,.03);
  B(b,p,roof,side*.93,.91,1.33,.46,.08,.13);
  for(let i=0;i<3;i++){const q=group(p,side*.93+(i-1)*.22,1.03,1.39);flower(b,q,0,0,0,['#f4a2b6','#ffdea1','#d5b3ef'][i],.09)}
 }
 for(const side of [-1,1]){B(b,p,'#e2c3a4',side*1.56,1.25,-.25,.035,.39,.39);B(b,p,'#a9d5e8',side*1.60,1.25,-.25,.04,.33,.33);B(b,p,'#fff2dc',side*1.65,1.25,-.25,.03,.34,.025);B(b,p,'#fff2dc',side*1.65,1.25,-.25,.03,.025,.34)}
 S(b,p,shade(roof,1.10),0,3.32,0,.16,.15,.16);
 if(opts.emblem){const q=group(p,0,2.47,1.51);S(b,q,'#fff3d8',0,0,0,.31,.31,.055);star(b,q,opts.emblem,0,0,.07,.21)}
 markScenery(b,start,'building');
}
export const BUILD_ITEMS=[
 {id:'crafted-bench',name:'Rosewood bench',icon:'🪑',crafted:true},{id:'shell-lantern',name:'Seashell lantern',icon:'🏮',crafted:true},{id:'birdhouse',name:'Woodland birdhouse',icon:'🐦',crafted:true},{id:'flower-arch',name:'Blossom arch',icon:'🌸',crafted:true},{id:'block',name:'Building block',icon:'🧱'},{id:'wall',name:'Wall',icon:'🪵'},{id:'door',name:'Doorway',icon:'🚪'},{id:'window',name:'Window wall',icon:'🪟'},{id:'floor',name:'Floor',icon:'🟫'},{id:'planter',name:'Planter',icon:'🪴'},{id:'roof',name:'Roof',icon:'🏠'},{id:'cottage',name:'Mini cottage',icon:'🏡'},{id:'fence',name:'Fence',icon:'🪧'},{id:'flower',name:'Flowers',icon:'🌷'},{id:'tree',name:'Tree',icon:'🌳'},{id:'bench',name:'Bench',icon:'🪑'},{id:'lamp',name:'Lantern',icon:'💡'},{id:'tile',name:'Path tile',icon:'🔶'},{id:'fountain',name:'Fountain',icon:'⛲',unlock:8},{id:'star',name:'Magic statue',icon:'⭐',unlock:15}
];
export const BUILD_COLORS=['#efb6ce','#b9a4e8','#9bd8cb','#f7d38e','#a3cce9','#f6e1c9'];
// A sculpted two-tier storybook fountain, shared by the plaza and build mode.
export function fountainModel(b,x,z,scale=1,y=0,accent='#d9c4e8'){
 const p=group(null,x,y,z,0,0,0,scale),stone='#f0dfc9',edge='#fff0d9',gold='#e4bc85';
 C(b,p,'#cbb4b0',0,.075,0,1.55,.075);
 C(b,p,stone,0,.14,0,1.48,.065);
 part(b,'fountainBasin',stone,0,.31,0,1.53,.22,1.53,0,0,0,p);
 part(b,'fountainRing',edge,0,.515,0,1.51,.035,1.51,0,0,0,p);
 part(b,'fountainRing',accent,0,.21,0,1.28,.025,1.28,0,0,0,p);
 D(b,p,'#83cddc',0,.455,0,1.34);
 D(b,p,'#9ddde3',0,.458,0,1.22);
 C(b,p,gold,0,.48,0,.43,.07);H(b,p,stone,0,.60,0,.35,.19,.35);
 H(b,p,stone,0,.88,0,.19,.34,.19);H(b,p,edge,0,1.10,0,.30,.13,.30);
 part(b,'fountainRing',accent,0,.64,0,.31,.028,.31,0,0,0,p);
 part(b,'fountainBasin',stone,0,1.21,0,.65,.17,.65,0,0,0,p);
 part(b,'fountainRing',edge,0,1.378,0,.64,.025,.64,0,0,0,p);
 D(b,p,'#9ddde3',0,1.333,0,.55);
 H(b,p,gold,0,1.38,0,.15,.09,.15);C(b,p,edge,0,1.45,0,.07,.045);
 for(let i=0;i<8;i++){const a=i*TAU/8;H(b,p,accent,Math.sin(a)*1.445,.357,Math.cos(a)*1.445,.052,.073,.052)}
}
export function fountainWater(b,x,z,t,scale=1,y=0){
 const p=group(null,x,y,z,0,0,0,scale);
 const ripple=(x,y,z,r,col)=>part(b,'fountainRing',col,x,y,z,r,.006,r,0,0,0,p);
 // Four continuous arcs pour over the upper rim into the lower pool.
 for(let i=0;i<4;i++){const a=i*TAU/4+PI/4,sn=Math.sin(a),cs=Math.cos(a),r=.58,reach=.56;
  part(b,'fountainJet','#b5e9f1',sn*r,1.372,cs*r,.62,.91,reach,a,0,0,p);
  for(let j=0;j<3;j++){const u=(t*.9+j/3+i*.13)%1,rr=r+reach*u;
   S(b,p,'#e0f7f6',sn*rr,1.372+.91*(1.10*u-2.10*u*u),cs*rr,.014,.026,.014)}
  const u=(t*.66+i*.23)%1,rr=r+reach;
  ripple(sn*rr,.469,cs*rr,.04+.16*u,u<.58?'#d1f2ed':'#abe3e6');
 }
 // A delicate crown of smaller jets splashes back into the upper bowl.
 for(let i=0;i<3;i++){const a=i*TAU/3+.25;part(b,'fountainSpray','#c4f1f3',0,1.49,0,.48,.15,.43,a,0,0,p)}
 for(let i=0;i<2;i++){const u=(t*.45+i*.5)%1;ripple(0,1.341,0,.14+.38*u,u<.6?'#d7f5f1':'#b7e7e7')}
}
export function buildItem(b,item){const {type,x,z,y=0,rotation=0}=item,col=BUILD_COLORS[item.color]||BUILD_COLORS[0],p=group(null,x,y,z,rotation);
 if(type==='block')B(b,p,col,0,.46,0,.48,.46,.48);
 if(type==='wall'){B(b,p,col,0,.59,0,.48,.59,.14);B(b,p,shade(col,1.12),0,1.21,0,.50,.04,.17)}
 if(type==='door'){for(const side of [-1,1])B(b,p,col,side*.455,.63,0,.045,.63,.12);B(b,p,col,0,1.23,0,.50,.13,.12);B(b,p,'#f2d7a8',0,.03,0,.43,.03,.15)}
 if(type==='window'){B(b,p,col,0,.32,0,.48,.32,.13);B(b,p,col,0,1.10,0,.48,.14,.13);for(const side of [-1,1])B(b,p,col,side*.42,.81,0,.065,.30,.13);B(b,p,'#a5d3e7',0,.81,0,.34,.26,.055);B(b,p,'#f9e8ca',0,.81,.075,.03,.26,.02);B(b,p,'#f9e8ca',0,.81,.075,.34,.03,.02)}
 if(type==='floor')B(b,p,col,0,.06,0,.49,.06,.49);
 if(type==='planter'){C(b,p,col,0,.17,0,.38,.17,.38);flowers(b,x,z,.75,item.color||0)}
 if(type==='roof')part(b,'roof',col,0,.52,0,.58,.52,.57,0,0,0,p);
 if(type==='cottage')cottage(b,x,z,{s:.44,wall:'#fff0dd',roof:col,yaw:rotation});
 if(type==='fence')fence(b,p,0,0,0,col);
 if(type==='flower')flowers(b,x,z,.95,item.color||0);
 if(type==='tree')tree(b,x,z,.65,item.color%3);
 if(type==='bench')bench(b,p,0,0,0,col);
 if(type==='crafted-bench'){bench(b,p,0,0,0,'#f0b4ca');for(let side of [-1,1])S(b,p,'#ffe4cd',side*.52,.70,-.12,.17,.12,.13)}
 if(type==='shell-lantern'){lamp(b,p,0,0,0);S(b,p,'#8bd5d9',0,1.46,0,.27,.32,.27);for(let j=0;j<6;j++)S(b,p,'#ffe4c6',Math.sin(j)*.20,1.48+Math.cos(j)*.20,.24,.07,.09,.035)}
 if(type==='birdhouse'){C(b,p,'#ba9676',0,.62,0,.075,.62,.075);B(b,p,col,0,1.36,0,.29,.28,.24);part(b,'roof','#edb4cf',0,1.78,0,.36,.19,.30,0,0,0,p);S(b,p,'#785b61',0,1.42,.25,.105,.10,.025);B(b,p,'#e8c59d',0,1.18,.34,.19,.045,.13)}
 if(type==='flower-arch'){for(let side of [-1,1])C(b,p,'#9dc4a0',side*.42,.62,0,.075,.62,.075);for(let j=0;j<9;j++){let a=j*Math.PI/8;S(b,p,'#9cd0a4',Math.cos(a)*.42,1.23+Math.sin(a)*.42,0,.12,.13,.11);flower(b,p,Math.cos(a)*.42,1.23+Math.sin(a)*.42,.085,j%2?'#efb7de':'#ffdf9f',.14)}}

 if(type==='lamp')lamp(b,p,0,0,0);
 if(type==='tile')B(b,p,col,0,.047,0,.485,.047,.485);
 if(type==='fountain')fountainModel(b,x,z,.315,y,col);
 if(type==='star'){C(b,p,col,0,.18,0,.37,.18,.37);star(b,p,'#f7d377',0,.83,0,.47,rotation)}
}
export const PORTALS=[
 {id:'sweet',name:'Candy shop',icon:'🍬',x:-9,z:-8,yaw:.45,roof:'#f3a0c2',wall:'#fff0dc'},
 {id:'art',name:'Storybook Library',icon:'📚',x:-4,z:-12,yaw:.20,roof:'#a7a1eb',wall:'#fce8f5'},
 {id:'dragon',name:'Nature discovery center',icon:'🐉',x:3,z:-12,yaw:-.18,roof:'#91c9a1',wall:'#f7edce'},
 {id:'race',name:'Racetrack',icon:'🏎️',x:9,z:-8,yaw:-.50,roof:'#92c9e9',wall:'#f0e5ff'},
 {id:'pet',name:'Pet shop',icon:'🐾',x:-11,z:1,yaw:1.25,roof:'#eeb5cf',wall:'#ffeddb'},
 {id:'dress',name:'Boutique',icon:'👗',x:11,z:1,yaw:-1.25,roof:'#b597dd',wall:'#ffe5f1'},
 {id:'bakery',name:'Buttercup Bakery & Pet Café',icon:'🧁',x:-7,z:10,yaw:2.70,roof:'#f4ce87',wall:'#fff0d8'},
 {id:'ocean',name:'Seashell Aquarium',icon:'🐠',x:7,z:10,yaw:-2.70,roof:'#8dcfce',wall:'#e8f7f1'}
].filter(p=>p.id!=='dragon').map(p=>p.id==='ocean'?{...p,x:BEACH.x+9,z:BEACH.z-11,yaw:0}:({...p,x:p.x*1.78,z:p.z*1.78})).map(p=>({...p,tx:p.x+Math.sin(p.yaw)*2.25*(p.id==='art'?1.38:p.id==='bakery'?1.25:p.id==='ocean'?1.45:1),tz:p.z+Math.cos(p.yaw)*2.25*(p.id==='art'?1.38:p.id==='bakery'?1.25:p.id==='ocean'?1.45:1)}));
export const TRACK={id:'track',name:'Rainbow Speedway',icon:'🏁',x:26.7+TRACK_DX,z:24.1+TRACK_DZ,color:'#a6bedf'};
export const LOCATIONS=[
 {id:'village',name:'Wonder Village',icon:'🏘️',x:0,z:3,color:'#f8d1a6'},
 {id:'home',name:'My home',icon:'🏡',x:-22,z:10,color:'#ddb5e8'},
 {id:'garden',name:'Sunny garden',icon:'🌻',x:-22+GARDEN_DX,z:-12,color:'#f7d487'},
 {id:'pond',name:'Sparkle pond',icon:'🎣',x:21+POND_DX,z:-7,color:'#a6dce8'},
 FOREST,
 {id:'play',name:'Rainbow playground',icon:'🌈',x:23+PLAY_DX,z:12,color:'#b8a3e8'},FARM,TRACK,BEACH,...SCENIC,ZOO
];
export const GARDEN=[{x:-30,z:-17},{x:-22,z:-14},{x:-14,z:-17}].map(q=>({...q,x:q.x+GARDEN_DX}));
export const HOME={minX:-55,maxX:-16,minZ:12,maxZ:33};
export const POND={x:23+POND_DX,z:-15.4,rx:10.4,rz:8.2};
const pondBenchX=28+POND_DX,pondBenchZ=-7;
const pondBenchYaw=Math.atan2(POND.x-pondBenchX,POND.z-pondBenchZ);
// Bench front is local +Z. Keep the dry-side interaction and seated view aligned with the model.
export const POND_BENCH={x:pondBenchX,z:pondBenchZ,yaw:pondBenchYaw,tx:pondBenchX-Math.sin(pondBenchYaw)*.85,tz:pondBenchZ-Math.cos(pondBenchYaw)*.85};
export const TREASURES=[[-2,0],[4,-7],[-10,-3],[12,5],[-18,6],[-48,26],[-27,-10],[-17,-19],[18+POND_DX,-6],[35+POND_DX,-17],[24+PLAY_DX,8],[29+TRACK_DX,20+TRACK_DZ],[-6,-25+WOODS_DZ],[7,-26+WOODS_DZ],[0,-32+WOODS_DZ],[12,-27+WOODS_DZ],[-12,22],[10,27.5+FARM_DZ]];
export function buildWorld(){
 const b=batch(),colliders=[];const add=(x,z,r,h=2,name='object')=>colliders.push(circle(x,z,r,h,name));const box=(x,z,rx,rz,yaw=0,h=2,name='object')=>colliders.push(rect(x,z,rx,rz,yaw,h,name));const house=(x,z,s=1,yaw=0)=>box(x,z,1.68*s,1.43*s,yaw,3.5*s,'cottage');let seed=221;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 // Rich watercolor-like pastel grass, with a wide navigable, gently curved plaza.
 part(b,'terrain',palettes.grass,0,-.14,0,WORLD_LIMIT+15,.14,WORLD_LIMIT+15);
 for(let i=0;i<350;i++){const x=rand()*(WORLD_LIMIT*2-6)-WORLD_LIMIT+3,z=rand()*(WORLD_LIMIT*2-6)-WORLD_LIMIT+3;if(x<coastX(z)+20)continue;D(b,null,i%2?'#a6dba1':'#93d099',x,.006,z,1.3+rand()*2.7,.7+rand()*1.8)}
 const path=(x1,z1,x2,z2,w=1.4)=>{const dx=x2-x1,dz=z2-z1,l=Math.hypot(dx,dz);part(b,'ground',palettes.path,(x1+x2)/2,.009,(z1+z2)/2,w,.014,l/2,Math.atan2(dx,dz));D(b,null,palettes.path,x1,.026,z1,w);D(b,null,palettes.path,x2,.026,z2,w)};
 D(b,null,'#f5d9b1',0,.025,0,11.6);for(let i=0;i<24;i++){const a=i*TAU/24;D(b,null,'#edd1a5',Math.cos(a)*10.7,.038,Math.sin(a)*10.7,.26)}
 for(const p of PORTALS){path(p.id==='ocean'?BEACH.x:0,p.id==='ocean'?BEACH.z:0,p.tx,p.tz,1.06);const size=p.id==='art'?1.38:p.id==='bakery'?1.25:p.id==='ocean'?1.45:1;cottage(b,p.x,p.z,{roof:p.roof,wall:p.wall,yaw:p.yaw,emblem:p.roof,s:size});house(p.x,p.z,size,p.yaw);if(p.id==='sweet'||p.id==='bakery'||p.id==='art'||p.id==='ocean'){const g=group(null,p.x,0,p.z,p.yaw,0,0,size);for(const side of [-1,1]){C(b,g,'#ead6af',side*1.12,1.05,1.57,.095,.97,.095)}B(b,g,p.roof,0,2.05,1.62,1.32,.12,.48);B(b,g,'#f7e8d0',0,1.94,1.94,1.32,.055,.10);for(let j=0;j<7;j++)B(b,g,j%2?p.roof:'#fff1dc',(j-3)*.35,2.06,1.74,.174,.055,.34);}}
 for(const q of LOCATIONS)if(q.id!=='village')path(0,0,q.x,q.z,1.7);path(27,12,23+PLAY_DX,12,1.5);path(23+PLAY_DX,12,TRACK.x,TRACK.z,1.45);path(5,34,5,21+FARM_DZ,1.4);
 // Central fountain, colorful paving, picnic benches and ornate lampposts.
 fountainModel(b,0,0);add(0,0,1.55,1.49,"fountain");
 for(let i=0;i<4;i++){const a=i*TAU/4+.55,x=Math.cos(a)*5.5,z=Math.sin(a)*5.5;lamp(b,null,x,0,z);add(x,z,.23,1.92,'lamppost');const bx=x+Math.cos(a+.7)*1.2,bz=z+Math.sin(a+.7)*1.2;bench(b,null,bx,0,bz,'#ddb58d',-a);box(bx,bz,.66,.30,-a,.95,'bench');flowers(b,x-.4,z+.5,1, i)}
 // Home plot with a ready-made cottage and protected, free-build grid.
 part(b,'ground','#c3dca5',(HOME.minX+HOME.maxX)/2,.016,(HOME.minZ+HOME.maxZ)/2,20,.018,11);cottage(b,-23,34.2,{roof:'#d3a7e8',s:1.20,yaw:Math.PI});house(-23,34.2,1.20,Math.PI);
 for(let x=HOME.minX;x<=HOME.maxX;x++)for(const z of [11.6,33.4])if(!(x>=-24&&x<=-21)&&!(z===33.4&&x>=-26&&x<=-20)){fence(b,null,x,0,z,'#f9e7cb');box(x,z,.50,.08,0,.64,'fence')}
 for(let z=HOME.minZ;z<=HOME.maxZ;z++)for(const x of [HOME.minX-.5,HOME.maxX+.5]){fence(b,null,x,0,z,'#f9e7cb',PI/2);box(x,z,.50,.08,PI/2,.64,'fence')}
 path(-22,8,-22,15,.8);path(-22,30,-22,34,.8);
 // Garden cottage, tilled soil and three plots.
 cottage(b,-26+GARDEN_DX,-21,{roof:'#e9c778',s:.85,yaw:.25});house(-26+GARDEN_DX,-21,.85,.25);
 for(const q of GARDEN){box(q.x,q.z,1.70,1.42,0,.48,'garden bed');B(b,null,'#cfa77e',q.x,.13,q.z,1.7,.13,1.42);B(b,null,'#a87f5b',q.x,.27,q.z,1.52,.035,1.24);for(const dx of [-1.48,1.48])B(b,null,'#e2bb8c',q.x+dx,.37,q.z,.065,.11,1.38);for(const dz of [-1.35,1.35])B(b,null,'#e2bb8c',q.x,.37,q.z+dz,1.62,.11,.07)}
 for(let i=0;i<5;i++)flowers(b,-27+GARDEN_DX+i*2.25,-16.5,1,i);
 // Lake with sandy bank, floating stepping lily pads and a timber fishing dock.
 D(b,null,'#f5deae',POND.x,.026,POND.z,POND.rx+.65,POND.rz+.65);D(b,null,'#80cadf',POND.x,.035,POND.z,POND.rx,POND.rz);D(b,null,'#a3e2e8',POND.x-.6,.038,POND.z+.6,POND.rx*.84,POND.rz*.80);
 for(let i=0;i<14;i++){let x=POND.x+Math.cos(i*2.4)*7.6,z=POND.z+Math.sin(i*2.4)*5.8;D(b,null,'#81c69d',x,.055,z,.42,.32);if(i%2===0)S(b,null,'#f4b3d0',x,.12,z,.15,.10,.15)}
 for(let i=0;i<9;i++)B(b,null,'#d5ac80',21+POND_DX,.15,-7.5-i*.32,.72,.12,.15);for(let side of [-1,1])for(let i=0;i<3;i++){C(b,null,'#bb8f63',21+POND_DX+side*.77,.26,-8.2-i*.95,.07,.26,.07);add(21+POND_DX+side*.77,-8.2-i*.95,.09,.52,'dock post')}
 bench(b,null,POND_BENCH.x,0,POND_BENCH.z,'#e9b997',POND_BENCH.yaw);box(POND_BENCH.x,POND_BENCH.z,.66,.30,POND_BENCH.yaw,.95,'bench');lamp(b,null,19+POND_DX,0,-6);add(19+POND_DX,-6,.23,1.92,'lamppost');
 // Playground: rainbow arch, trampoline, seesaw and bright playhouse.
 const playMark=layoutMark(b,colliders);const arch=group(null,24,0,12);for(let band=0;band<5;band++){const col=['#efa6ba','#f9c98a','#f7e6a5','#9ad5ba','#b0b5e9'][band],r=1.95-band*.21;for(let i=0;i<=20;i++){let a=i*PI/20;S(b,arch,col,Math.cos(a)*r,Math.sin(a)*r+1.12,0,.145,.145,.21)}}
 for(let side of [-1,1]){S(b,arch,'#fff7ed',side*1.90,.59,0,.52,.63,.45);add(24+side*1.90,12,.52,2.4,'rainbow arch')}
 add(25,16,1.35,.5,'trampoline');C(b,null,'#a797d6',25,.21,16,1.32,.21,1.32);C(b,null,'#6c9dc0',25,.44,16,1.13,.044,1.13);for(let i=0;i<8;i++){let a=i*TAU/8;S(b,null,'#d6c2ed',25+Math.cos(a)*1.22,.43,16+Math.sin(a)*1.22,.15,.075,.15)}
 box(20,15,1.47,.27,0,1.21,'seesaw');C(b,null,'#b3a1dc',20,.45,15,.22,.45,.22);B(b,null,'#efbc8b',20,.83,15,1.45,.08,.21,0,0,.18);for(let s of [-1,1])S(b,null,'#f2acd0',20+s*1.17,.90+s*.2,15,.29,.09,.24);
 cottage(b,29,16,{s:.75,roof:'#eac692',wall:'#f9e3e7',yaw:-.7});house(29,16,.75,-.7);
 // A crystal cavern entrance and two original playground attractions.
 shiftLayout(b,colliders,playMark,PLAY_DX,0);const caveMark=layoutMark(b,colliders);const cave=group(null,0,0,-31.6);for(let i=0;i<9;i++){const a=Math.PI*i/8;S(b,cave,i%2?'#adaacc':'#c6bee1',Math.cos(a)*1.35,Math.sin(a)*1.65+.28,0,.48,.64,.57)}B(b,cave,'#77729b',0,.82,-.30,.91,.82,.12);for(let side of [-1,1]){K(b,cave,'#c7b4f0',side*1.75,.68,.22,.22,.68,.22);add(side*1.65,-31.6,.37,1.6,'cave crystal')}
 shiftLayout(b,colliders,caveMark,0,WOODS_DZ);const playMark2=layoutMark(b,colliders);for(const side of [-1,1]){C(b,null,'#bda6db',20+side*1.0,1.15,18,.085,1.15,.085);add(20+side*1,18,.10,2.3,'swing post')}
 B(b,null,'#f4cc91',20,2.27,18,1.08,.085,.10);
 for(const side of [-1,1]){C(b,null,'#c4b3db',23+side*.62,.84,21.4,.065,.84,.065);add(23+side*.62,21.4,.10,1.7,'slide post')}
 B(b,null,'#a4d5c4',23,.90,20.8,.54,.085,1.08,0,-.55);B(b,null,'#f3b8c9',23,1.53,21.65,.60,.10,.40);
 for(let i=0;i<4;i++)B(b,null,'#f0d1a0',23,.28+i*.34,22.1,.50,.065,.12);
 // Walkable speedway plaza, oval circuit with striped curbs, pennants and a starting arch.
 shiftLayout(b,colliders,playMark2,PLAY_DX,0);const trackMark=layoutMark(b,colliders);D(b,null,'#e9d7ad',26.7,.028,28.3,5.95,4.7);D(b,null,'#827f96',26.7,.04,28.3,5.6,4.35);D(b,null,'#f6e2aa',26.7,.048,28.3,3.33,2.35);D(b,null,'#a9d3a0',26.7,.055,28.3,3.12,2.12);
 for(let i=0;i<44;i++){const a=i*TAU/44;B(b,null,i%2?'#f8f1dd':'#ef9eaf',26.7+Math.sin(a)*5.50,.08,28.3+Math.cos(a)*4.23,.37,.035,.12,-a+PI/2);B(b,null,'#fff2c2',26.7+Math.sin(a)*4.42,.068,28.3+Math.cos(a)*3.30,.17,.01,.035,-a+PI/2)}
 for(let i=0;i<6;i++)for(let j=0;j<2;j++)B(b,null,(i+j)%2?'#fff5df':'#4d4b64',26.7+(i-2.5)*.31,.084,24.6+j*.31,.153,.015,.153);
 for(const side of [-1,1]){C(b,null,'#8dadda',26.7+side*1.45,1.25,24.0,.10,1.25,.10);add(26.7+side*1.45,24,.12,2.5,'race arch post')}
 B(b,null,'#af9bdd',26.7,2.5,24,1.62,.18,.15);for(let j=0;j<7;j++)B(b,null,['#f9b7c9','#f7d18e','#a7d5a7','#9fcee8'][j%4],26.7+(j-3)*.40,2.18,24,.16,.18,.055);
 for(let j=0;j<4;j++)flowers(b,26.7+(j-1.5)*.9,28.3,.85,j);
 shiftLayout(b,colliders,trackMark,TRACK_DX,TRACK_DZ);
 // Magical woodland and scenic hills. Clear paths and all landmark names remain accessible.
 const inDistrict=(x,z)=>zooContains(x,z)||x<coastX(z)+30||beachContains(x,z)||farmContains(x,z)||!!districtZone(x,z);
 const nearStation=(x,z)=>LOCATIONS.some(q=>{const p=stationPosition(q);return Math.hypot(x-p.x,z-p.z-1.3)<5.2});
 const onPath=(x,z)=>LOCATIONS.some(q=>{const den=q.x*q.x+q.z*q.z,t=Math.max(0,Math.min(1,(x*q.x+z*q.z)/(den||1)));return Math.hypot(x-t*q.x,z-t*q.z)<3.1});
 for(let i=0;i<530;i++){let x=rand()*(WORLD_LIMIT*2-6)-WORLD_LIMIT+3,z=rand()*(WORLD_LIMIT*2-6)-WORLD_LIMIT+3;if(inDistrict(x,z)||onPath(x,z)||nearStation(x,z)||Math.hypot(x-BOW_HOUSE.x,z-BOW_HOUSE.z)<3.5||TREASURES.some(q=>Math.hypot(x-q[0],z-q[1])<2.6))continue;const size=.85+rand()*.80;tree(b,x,z,size,i%4===0?1:i%3===0?2:0);add(x,z,.73*size,2.8*size,'tree trunk')}
 // Scenic resting spots and flower fields, connected by the larger trail network.
 for(const [j,q] of SCENIC.entries()){
  D(b,null,['#d9e7ad','#efdfb5','#c4e0c1'][j],q.x,.025,q.z,13.6,11.2);
  for(let i=0;i<24;i++){const a=i*TAU/24,r=8.3+(i%3)*1.12;flowers(b,q.x+Math.cos(a)*r,q.z+Math.sin(a)*r,1.1,(i+j)%4)}
  for(let i=0;i<5;i++){const a=(i+.4)*TAU/5,x=q.x+Math.cos(a)*9,z=q.z+Math.sin(a)*9;tree(b,x,z,1.25,i%2);add(x,z,.95,3.5,'tree trunk')}
  bench(b,null,q.x-3,0,q.z+3,'#ddb58d',.5);box(q.x-3,q.z+3,.66,.30,.5,.95,'bench');lamp(b,null,q.x+3,0,q.z+3);add(q.x+3,q.z+3,.23,1.92,'lamppost');
  if(j===1)for(let i=0;i<3;i++){const x=q.x-4+i*4,z=q.z-12;S(b,null,'#a2ceb0',x,0,z,4.5,3.0,3.3);colliders.push(colliderEllipse(x,z,4.5,3.3,3,'hill',0,3))}
 }
 for(let i=0;i<32;i++){let a=i*TAU/32,x=Math.cos(a)*(WORLD_LIMIT+22),z=Math.sin(a)*(WORLD_LIMIT+22),rx=13+rand()*10,ry=8+rand()*8,rz=12+rand()*10;if(x<coastX(z)+18)continue;S(b,null,i%2?'#9fd2b4':'#87c8af',x,-1,z,rx,ry,rz);colliders.push(colliderEllipse(x,z,rx,rz,ry-1,'hill',-1,ry))}
 for(let i=0;i<420;i++){let x=rand()*(WORLD_LIMIT*2-6)-WORLD_LIMIT+3,z=rand()*(WORLD_LIMIT*2-6)-WORLD_LIMIT+3;if(inDistrict(x,z)||onPath(x,z))continue;flowers(b,x,z,.70+rand()*.45,i)}
 // Hillside rocks, toadstools and magical woodland lanterns.
 for(let i=0;i<9;i++){let x=-12+i*3,z=-28+WOODS_DZ-Math.sin(i*1.9)*3;if(nearStation(x,z))continue;S(b,null,'#b7c1b7',x,.19,z,.52,.30,.41);colliders.push(colliderEllipse(x,z,.52,.41,.49,'rock'));C(b,null,'#f2d9bc',x+.65,.21,z+.2,.08,.21,.08);S(b,null,i%2?'#eaaccf':'#edb18e',x+.65,.43,z+.2,.23,.13,.23);add(x+.65,z+.2,.20,.56,'toadstool')}
 for(let i=0;i<8;i++){let a=i*TAU/8;S(b,null,'#f4f2ed',Math.cos(a)*(WORLD_LIMIT-3),9+Math.sin(i)*1.5,Math.sin(a)*(WORLD_LIMIT-3),2.9,.70,1.25);S(b,null,'#fff7f1',Math.cos(a)*(WORLD_LIMIT-3)+1.5,9.25+Math.sin(i)*1.5,Math.sin(a)*(WORLD_LIMIT-3),.12+2,.86,1.40)}
 colliders.push({kind:"coast",name:"ocean water",x:0,z:0,rx:0,rz:0,h:0});const farm=farmScenery(),forest=forestScenery(),beach=beachScenery(),finale=finaleScenery();for(const k of Object.keys(b))b[k].push(...farm.b[k],...forest.b[k],...beach.b[k],...finale.b[k]);colliders.push(...farm.colliders,...forest.colliders,...beach.colliders,...finale.colliders);
 addExplorationScenery(b,colliders,path);zooScenery(b,colliders);
 clearTreeConflicts(b,colliders,[...lifeScenery().colliders,...treeCollision()]);
 return {b,colliders};
}
// Distinct walkable subareas rather than scaled-up copies of the old plaza.
function addExplorationScenery(b,colliders,path){
 const base=makeCollision(colliders,POND),added=[],near=(p,x,z,r)=>Math.hypot(p.x-x,p.z-z)<r;
 const reserved=[BOW_HOUSE,{x:BOW_HOUSE.tx,z:BOW_HOUSE.tz},...EXPLORATION_STOPS,...LOCATIONS,...LOCATIONS.map(stationPosition),...PORTALS.map(p=>({x:p.tx,z:p.tz})),...GARDEN.map(p=>({x:p.x,z:p.z+1.9})),...TREASURES.map(([x,z])=>({x,z}))];
 const safe=(x,z,r=.6)=>!base.blocked(x,z,r)&&!added.some(c=>overlaps(c,x,z,r))&&!reserved.some(p=>near(p,x,z,r+1.55))&&!(x>HOME.minX-.55&&x<HOME.maxX+.55&&z>HOME.minZ-.55&&z<HOME.maxZ+.55);
 const solid=(x,z,r,h,name)=>{const c=circle(x,z,r,h,name);added.push(c);colliders.push(c)};
 const rock=(x,z,size=1)=>{if(!safe(x,z,.5*size))return;H(b,null,'#a9b2ad',x,.25*size,z,.55*size,.31*size,.46*size);solid(x,z,.48*size,.6*size,'trail rock')};
 const smallTree=(x,z,index,fruit=false)=>{if(!safe(x,z,1.15))return;tree(b,x,z,1.15,index%3);solid(x,z,.74,3.5,'trail tree');if(fruit){const treeGroup=b.sphere.at(-1).scenery;for(let k=0;k<5;k++){const a=k*TAU/5;H(b,null,'#f28f88',x+Math.sin(a)*.65,1.78+Math.sin(k)*.15,z+Math.cos(a)*.65,.115,.115,.10);b.silk.at(-1).scenery=treeGroup}}};
 const flowerbed=(x,z,kind,seed)=>{if(!safe(x,z,.25))return;
  if(kind==='sunflowers'){for(let j=0;j<3;j++){const a=j*2.4,xx=x+Math.sin(a)*.33,zz=z+Math.cos(a)*.33;C(b,null,'#7bb878',xx,.39,zz,.032,.39,.032);H(b,null,'#7fc489',xx+.09,.35,zz,.14,.048,.09,0,0,.4);flower(b,null,xx,.79,zz,'#f8d269',.22);H(b,null,'#b38347',xx,.79,zz+.04,.084,.084,.035)}}
  else if(kind==='mushroom'){for(let j=0;j<3;j++){const xx=x+Math.sin(j*2.4)*.38,zz=z+Math.cos(j*2.4)*.38,h=.22+j*.10;C(b,null,'#e7d9b9',xx,h*.48,zz,.065,h*.5,.065);H(b,null,j%2?'#e4b5ce':'#e9a891',xx,h,zz,.21,.12,.21);H(b,null,'#fff2dc',xx+.045,h+.08,zz,.045,.035,.045)}}
  else if(kind==='crystals'){for(let j=0;j<3;j++){const xx=x+Math.sin(j*2.4)*.30,zz=z+Math.cos(j*2.4)*.30;part(b,'cone',j%2?'#b0d8e6':'#c3b5ed',xx,.25+j*.12,zz,.15,.32+j*.09,.15,0,0,(j-1)*.19)}}
  else flowers(b,x,z,.85+(seed%3)*.2,seed);
 };
 const pad=(q,color,rx=4.8,rz=4.2)=>D(b,null,color,q.x,.058,q.z,rx,rz);
 const seat=(x,z,yaw=0)=>{if(!safe(x,z,.82))return;bench(b,null,x,0,z,'#e3c4a0',yaw);const c=rect(x,z,.66,.30,yaw,.95,'trail bench');added.push(c);colliders.push(c)};
 const parasol=(x,z,i)=>{if(!safe(x,z,.70))return;const p=group(null,x,0,z),color=['#f3b5c6','#b7b7eb','#f4d395'][i%3];C(b,p,'#c4a584',0,.85,0,.055,.85,.055);for(let j=0;j<10;j++){const a=j*TAU/10;H(b,p,j%2?color:'#fff4de',Math.cos(a)*.44,1.68,Math.sin(a)*.44,.34,.12,.48,a)}H(b,p,color,0,1.84,0,.12,.08,.12);solid(x,z,.12,1.9,'trail parasol')};
 for(const [i,q] of EXPLORATION_STOPS.entries()){
  const {x,z,kind}=q;
  // Each stop has its own landscape identity, room for the player to stand,
  // and a treasure at the middle; no obstacle is generated at that position.
  const palette={flowers:'#dcecb9',sunflowers:'#e8e6a9',orchard:'#c9e2b1',forest:'#a9d7a7',mushroom:'#bcdea7',crystals:'#d9d2ea',stars:'#c4d5db',reeds:'#c1e5d0',shells:'#f3d9a7',palms:'#f0d8a7',sandcastle:'#f3dbad',lookout:'#ead8b2',hopscotch:'#e4d8ed',practice:'#e9dbc1',pit:'#e6d7cf',market:'#f1d8bb'};
  pad(q,palette[kind]||'#d4e7b3',5.4,4.7);
  if(kind==='practice'){
   D(b,null,'#8f91a1',x,.067,z,5.5,4.1);D(b,null,'#cbe0a9',x,.074,z,3.6,2.35);
   for(let j=0;j<36;j++){const a=j*TAU/36;B(b,null,j%2?'#f3a7b7':'#fff3df',x+Math.sin(a)*5.15,.086,z+Math.cos(a)*3.9,.32,.025,.10,-a+PI/2)}
   for(let a=0;a<5;a++)for(let k=0;k<2;k++)B(b,null,(a+k)%2?'#fff4de':'#6c637a',x+(a-2)*.31,.088,z+3.05+k*.31,.15,.017,.15);
  }else if(kind==='hopscotch'){
   const cols=['#eeb6d4','#b4cde9','#b7dcb2','#e8d092','#cbb9ed'];
   for(let j=0;j<7;j++){const zz=z-3+j*.79;for(let k=0;k<(j%3===1?2:1);k++)B(b,null,cols[j%5],x+(j%3===1?(k-.5)*.82:0),.076,zz,.37,.014,.37)}
  }else if(kind==='sandcastle'){
   for(let j=0;j<3;j++){let xx=x+4,zz=z+(j-1)*.95;if(!safe(xx,zz,.65))continue;C(b,null,'#e5bd82',xx,.38,zz,.43,.38,.43);C(b,null,'#f5d29c',xx,.80,zz,.51,.11,.51);for(let k=0;k<6;k++){const a=k*TAU/6;B(b,null,'#f2d3a2',xx+Math.sin(a)*.39,.94,zz+Math.cos(a)*.39,.10,.09,.10)}solid(xx,zz,.5,1.05,'sandcastle')}
  }else if(kind==='market'){
   for(const q of MARKET_STALLS){
    const {x:xx,z:zz,color}=q,p=group(null,xx,0,zz),start=scenerySnapshot(b);
    B(b,p,'#c59e74',0,.39,0,1.04,.39,.48);B(b,p,'#f8e3c0',0,.83,0,1.14,.09,.56);
    B(b,p,color,0,.43,-.50,.95,.29,.035);for(let j=0;j<6;j++)B(b,p,'#fff1d8',(j-2.5)*.32,.43,-.545,.12,.24,.012);
    for(const side of [-1,1]){B(b,p,'#ba9776',side*.99,1.47,.35,.065,1.47,.065);B(b,p,'#ba9776',side*.99,1.54,-.45,.065,.85,.065)}
    // Tall striped awning, scalloped front hem and sculpted emblem.
    for(let j=0;j<9;j++){let col=j%2?'#fff5df':color;B(b,p,col,(j-4)*.255,2.68,-.03,.128,.07,.86,0,-.12);H(b,p,col,(j-4)*.255,2.53,-.88,.128,.15,.055)}
    B(b,p,'#fff4dc',0,2.37,-.88,.45,.16,.06);B(b,p,color,0,2.37,-.95,.39,.12,.018);
    if(q.id==='trade'){star(b,p,'#f7d175',0,2.37,-1,.13);for(let j=0;j<3;j++){B(b,p,'#b98d63',(j-1)*.62,.96,-.22,.26,.09,.22);if(j===0){for(let i=0;i<3;i++)C(b,p,'#b48258',-.62+(i-1)*.12,1.12,-.22,.073,.16,.073)}else if(j===1){for(let i=0;i<3;i++)H(b,p,'#f2d6bd',(i-1)*.13,1.08,-.22,.10,.08,.10)}else{star(b,p,'#f6d371',.62,1.12,-.22,.16)}}}
    else if(q.id==='fruit'){
      H(b,p,'#e96d77',0,2.37,-1,.12,.11,.04);
      for(let j=0;j<3;j++){const ax=(j-1)*.62;B(b,p,'#e1b782',ax,.95,-.22,.26,.09,.23);for(let k=0;k<5;k++){const a=k*2.4;H(b,p,['#e97870','#f3b35a','#e95f84'][j],ax+Math.sin(a)*.15,1.08,-.22+Math.cos(a)*.12,.095,.10,.092);H(b,p,'#89b978',ax+Math.sin(a)*.15+.035,1.17,-.22+Math.cos(a)*.12,.05,.023,.032)}}}
    else{flower(b,p,0,2.37,-1,'#fff1d7',.12);for(let j=0;j<3;j++){const ax=(j-1)*.62;C(b,p,['#e6a7bd','#b9a9df','#a6d2bd'][j],ax,1.0,-.18,.16,.13,.16);for(let k=0;k<3;k++){let a=k*2.1,fx=ax+Math.sin(a)*.11,fz=-.18+Math.cos(a)*.1;C(b,p,'#74aa75',fx,1.20,fz,.018,.14,.018);flower(b,p,fx,1.35,fz,['#ee86ab','#b99add','#f9d57b'][j],.12)}}}
    markScenery(b,start,'market stall');const c=rect(xx,zz,1.13,.57,0,2.8,'market stall '+q.id);added.push(c);colliders.push(c);solid(xx,zz+.95,.34,1.8,'market shopkeeper '+q.id);
   }
  }else if(kind==='pit'){
   for(let j=0;j<3;j++){const xx=x-3+j*3,zz=z+3;if(!safe(xx,zz,1.05))continue;B(b,null,'#e8c29a',xx,.42,zz,.91,.41,.47);for(const side of [-1,1])C(b,null,'#c4a987',xx+side*.83,1.13,zz,.06,.9,.06);B(b,null,['#eab5c9','#b5c5e6','#f2d69c'][j],xx,2.03,zz,.99,.12,.65);solid(xx,zz,1.0,2.2,'market stall')}
  }else if(kind==='lookout'){
   B(b,null,'#dcc098',x,.082,z,3.9,.06,2.5);for(let j=0;j<9;j++)B(b,null,'#ecd5ad',x-3.5+j*.86,.159,z,.395,.016,2.4);seat(x-2.5,z-1.5,.25);seat(x+2.5,z-1.5,-.25);
  }else if(kind==='park'||kind==='palms'){
   for(let j=0;j<3;j++){const a=2.2+j*2.15,xx=x+Math.sin(a)*3.4,zz=z+Math.cos(a)*3.4;parasol(xx,zz,j);seat(xx+.8,zz+.2,a)}
  }else if(kind==='bubbles'){
   for(let j=0;j<6;j++){const a=j*TAU/6,xx=x+Math.sin(a)*3.2,zz=z+Math.cos(a)*3.2;if(!safe(xx,zz,.4))continue;D(b,null,'#c2e4e9',xx,.084,zz,.55,.55);H(b,null,['#e8b5d7','#b1dce4','#e9d296'][j%3],xx,.54+(j%2)*.25,zz,.35,.35,.35);solid(xx,zz,.36,1.15,'bubble sculpture')}
  }else if(kind==='shells'){
   for(let j=0;j<9;j++){const a=j*2.4,xx=x+Math.sin(a)*(2+j%3),zz=z+Math.cos(a)*(2+j%3);if(!safe(xx,zz,.25))continue;for(let k=0;k<5;k++)H(b,null,j%2?'#f6d3ce':'#fff0d9',xx+(k-2)*.05,.11,zz,.08,.13,.06,0,0,(k-2)*.2)}
  }else if(kind==='reeds'){
   // Small ornamental lagoon and a broad dry trail around its bank.
   const xx=x-3.4,zz=z-1.7;if(safe(xx,zz,1.7)){D(b,null,'#92d0d5',xx,.070,zz,1.65,1.15);for(let j=0;j<7;j++){const a=j*TAU/7;H(b,null,'#75b893',xx+Math.sin(a)*1.35,.21,zz+Math.cos(a)*.95,.075,.23,.09,0,0,.15);D(b,null,'#a4d9a0',xx+Math.sin(a)*.85,.076,zz+Math.cos(a)*.7,.18,.13)}}
  }else if(kind==='stars'){
   for(let j=0;j<7;j++){const a=j*TAU/7,xx=x+Math.sin(a)*3.6,zz=z+Math.cos(a)*3.6;if(!safe(xx,zz,.30))continue;C(b,null,'#c3b3cd',xx,.30,zz,.075,.30,.075);star(b,null,'#f5d690',xx,.78,zz,.24,a);solid(xx,zz,.15,1.05,'star lantern')}
  }else{
   for(let j=0;j<20;j++){const a=j*2.399963,r=2.5+(j%4)*.63;flowerbed(x+Math.sin(a)*r,z+Math.cos(a)*r,kind,i+j)}
   if(kind==='orchard'||kind==='forest')for(let j=0;j<7;j++){const a=j*TAU/7+.4;smallTree(x+Math.sin(a)*5.7,z+Math.cos(a)*4.9,j,kind==='orchard')}
  }
  // Each clearing has a loose peripheral planting and a resting place,
  // leaving the central discovery and all route entrances open.
  for(let j=0;j<5;j++){const a=j*TAU/5+i*.32,r=7.1+(j%2)*1.0,xx=x+Math.sin(a)*r,zz=z+Math.cos(a)*r;
   if(kind==='shells'||kind==='sandcastle'||kind==='palms')rock(xx,zz,.75);
   else if(j%2===0&&kind!=='practice'&&kind!=='hopscotch')smallTree(xx,zz,i+j,kind==='orchard');
   else flowerbed(xx,zz,kind,i+j);
  }
  if(kind!=='practice'&&kind!=='market'&&kind!=='pit')seat(x+4.6,z+2.8,-.25);
 }
 // Draw branching walkable paths, routing around water, fences and scenery.
 const c=makeCollision(colliders,POND);
 for(const q of LOCATIONS.filter(p=>p.id!=='farm')){
  const stops=EXPLORATION_STOPS.filter(p=>p.district===q.id);let from=q;
  for(const p of stops){if(c.blocked(p.x,p.z,.36))continue;const route=routeTo(from,p,c.blocked,.72);if(route.length){let prev=from;for(const item of route){if(Math.hypot(item.x-prev.x,item.z-prev.z)>.10)path(prev.x,prev.z,item.x,item.z,1.16);prev=item}from=p}}
 }
}
// Original four-wing butterfly, with a slender body and paired hinged wings.
// All wildlife shares this model, including collectible species and ambient insects.
export function butterflyFlight(x,z,t,seed=0,range=1.5){
 const a=t*(.43+(seed%3)*.045)+seed*1.91,b=t*.77+seed*.83,dx=Math.cos(a)*(.43+(seed%3)*.045)*range+.18*Math.cos(b)*.77,dz=-Math.sin(a)*(.43+(seed%3)*.045)*range*.72+.17*Math.cos(b*.82)*.6314;
 return {x:x+Math.sin(a)*range+.18*Math.sin(b),z:z+Math.cos(a)*range*.72+.17*Math.sin(b*.82),y:1.02+.24*Math.sin(b)+.13*Math.sin(t*2.1+seed),yaw:Math.atan2(dx,dz)};
}
export function butterflyModel(b,x,y,z,yaw,col,t,size=.40,seed=0){
 const g=group(null,x,y,z,yaw,.10+.10*Math.sin(t*2+seed),Math.sin(t*2.5+seed)*.12,size),flap=.44+.68*Math.sin(t*10+seed*2.4),edge='#654868',body='#51415c';
 for(const side of [-1,1]){
  const w=group(g,0,0,0,0,0,side*flap);
  for(const [mesh,isHind] of [['wingLower',true],['wingUpper',false]]){
   part(b,mesh,edge,0,-.004,0,side,1,1,0,0,0,w);
   part(b,mesh,isHind?shade(col,.84):col,side*.045,.019,isHind?-.025:.024,side*.87,1,.87,0,0,0,w);
  }
  S(b,w,'#fff4de',side*.69,.037,.25,.105,.016,.078);
  S(b,w,'#fff4de',side*.47,.037,-.35,.085,.016,.075);
  S(b,w,edge,side*.69,.054,.25,.043,.012,.035);
  const antenna=group(g,side*.04,.055,.22,0,-.85,-side*.38);
  C(b,antenna,body,0,.105,0,.016,.105,.016);S(b,antenna,body,0,.22,0,.031,.03,.031);
 }
 S(b,g,body,0,.035,-.07,.063,.06,.25);S(b,g,body,0,.045,.19,.079,.073,.080);
}
export function dynamicWorld(b,state,t,fish,particles,visual=[]){
 // Garden progression is visible even when no menu is open.
 GARDEN.forEach((q,i)=>{const stage=state.crops[i]||0;if(!stage)return;const spec=visual[i]||{id:'sunflower',color:'#f3bf76',progress:1};const growth=stage===1?.24:stage===2?.27+spec.progress*.65:1;for(let j=0;j<6;j++){const x=q.x+(j%3-1)*.92,z=q.z+(j<3?-.55:.55),h=.38+growth*.38,sway=Math.sin(t*2+j)*.045*growth;C(b,null,'#6ebd75',x,.32+growth*.21,z,.027,growth*.22,.027);S(b,null,'#87c984',x-.10*growth,h-.15,z,.15*growth,.045,.09*growth,0,0,.5);S(b,null,'#8dd391',x+.10*growth,h-.12,z,.15*growth,.045,.09*growth,0,0,-.35);if(stage>=2){const a=.12*growth;if(spec.id==='carrot'){K(b,null,spec.color,x,.37,z,.13*growth,.18*growth,.13*growth,0,Math.PI,0)}else if(spec.id==='strawberry'||spec.id==='blueberry'){for(let k=0;k<3;k++)S(b,null,spec.color,x+(k-1)*.095*growth,h-.06,z+.08,a,a*1.1,a)}else if(spec.id==='lavender'){for(let k=0;k<4;k++)H(b,null,spec.color,x+sway,h+k*.065*growth,z,.067*growth,.06*growth,.067*growth)}else if(spec.id==='rose'){for(let k=0;k<5;k++){let a=k*TAU/5;H(b,null,spec.color,x+sway+Math.cos(a)*.055*growth,h+.03,z+Math.sin(a)*.055*growth,.076*growth,.068*growth,.076*growth)}}else if(spec.id==='tulip'){for(let k=0;k<3;k++)H(b,null,spec.color,x+sway+Math.sin(k*2.1)*a*.5,h,z+Math.cos(k*2.1)*a*.5,a*.66,a*1.2,a*.66)}else if(stage===3)flower(b,null,x+sway,h+.08,z,spec.color,.16);else H(b,null,spec.color,x+sway,h,z,a*.7,a*.8,a*.7)}}});

 for(let i=0;i<TREASURES.length;i++){if(state.found.includes(i))continue;const [x,z]=TREASURES[i],y=.65+Math.sin(t*2.6+i)*.13;shadow(b,x,z,.30,.23);star(b,null,'#ffdd71',x,y,z,.32,t*1.8+i);S(b,null,'#fff2b1',x,y+.42,z,.045,.045,.045)}
 const swing=group(null,20+PLAY_DX,2.2,18,0,Math.sin(t*1.4)*.13);
 for(const side of [-1,1])C(b,swing,'#f5dfbd',side*.38,-.81,0,.025,.81,.025);
 B(b,swing,'#efafd0',0,-1.65,0,.48,.075,.27);
 // Continuous flowing fountain jets and surface ripples.
 fountainWater(b,0,0,t);
 for(const item of state.builds||[])if(item.type==='fountain')fountainWater(b,item.x,item.z,t,.315,item.y||0);
 for(let i=0;i<5;i++){const a=t*.27+i*2.2,x=POND.x+Math.sin(a)*6.7,z=POND.z+Math.cos(a)*5.3;S(b,null,'#c2ecf0',x,.065,z,.20,.015,.065)}
 // Ambient butterflies are rendered by atmosphere() in world-space patches.
 if(fish.stage){const bob=fish.stage===2?.18+Math.sin(t*15)*.10:.12+Math.sin(t*3)*.04;C(b,null,'#fff2d5',21+POND_DX,bob,-10.7,.10,.10,.10);S(b,null,'#f5a0a9',21+POND_DX,bob+.095,-10.7,.11,.09,.11)}
 for(const a of particles)star(b,null,a.col,a.x,a.y,a.z,a.size,a.spin+t*2);
}

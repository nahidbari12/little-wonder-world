import {ponyFaceAnchor,ponyFaceSurface} from './valley-pony-face.js?v=80';
import {riderBob,horseGrip,stirrupPoint,RIDING_SCALE} from './valley-horse.js?v=80';
import {animalActivity} from './valley-polish.js?v=80';
// Original low-poly animal models for Wonder Valley: species-specific silhouettes,
// articulated limbs, side-set eyes and carefully fitted markings. +Z is forward.
import {part,group,shade,clamp} from './valley-engine.js?v=80';
const PI=Math.PI,TAU=PI*2;
const S=(b,p,c,x,y,z,rx,ry,rz,yaw=0,pitch=0,roll=0)=>part(b,'silk',c,x,y,z,rx,ry,rz,yaw,pitch,roll,p);
const D=(b,p,c,x,y,z,rx,ry,rz,yaw=0,pitch=0,roll=0)=>part(b,'sphere',c,x,y,z,rx,ry,rz,yaw,pitch,roll,p);
const E=(b,p,c,x,y,z,rx,ry,rz,yaw=0,pitch=0,roll=0)=>part(b,'ear',c,x,y,z,rx,ry,rz,yaw,pitch,roll,p);
function rod(b,p,c,a,z,r,mesh='silk',width=r){
 const dx=z[0]-a[0],dy=z[1]-a[1],dz=z[2]-a[2],h=Math.hypot(dx,dy,dz);
 part(b,mesh,c,(a[0]+z[0])/2,(a[1]+z[1])/2,(a[2]+z[2])/2,width,h/2+r*.45,r,Math.atan2(dx,dz),Math.atan2(Math.hypot(dx,dz),dy),0,p);
}
// Broad oval eyes fit into the face instead of sitting on top like beads.
function eye(b,p,s,x,y,z,t,size=.088,turn=.55,iris='#8e5736',brows=true){
 const q=group(p,s*x,y,z,s*turn,-.10,s*.08),cycle=(t+s*.035+7)%5.3,blink=cycle<.17?Math.max(.08,Math.abs(cycle-.085)/.085):1;
 part(b,'storyEye',iris,0,0,0,size*1.04,size*1.22*blink,.026,0,0,0,q);
 if(brows){
  for(let i=0;i<5;i++){const u=(i-2)/2;S(b,q,'#8d6454',u*size*.72,size*(1.55-.21*u*u),-.018-u*u*.007,size*.23,size*.095,.012,0,0,-u*.26)}
 }
}
function pairEyes(b,p,x,y,z,t,s=.088,turn=.55,iris='#8e5736'){for(const side of [-1,1])eye(b,p,side,x,y,z,t,s,turn,iris)}
function cheeks(b,p,x,y,z,s=.065,turn=.6){for(const side of [-1,1])S(b,p,'#eaa1a0',side*x,y,z,s,s*.48,.014,side*turn)}
function mouth(b,p,c,y,z,width=.08){for(let i=0;i<9;i++){const n=(i-4)/4;S(b,p,c,n*width,y+Math.abs(n)**1.65*width*.47,z-Math.abs(n)**2*.018,width*.19,width*.13,.009)}}
function ear(b,p,col,inner,x,y,z,w,h,d,side,tilt=.45){
 const e=group(p,x,y,z,side*.25,0,-side*tilt);
 E(b,e,col,0,0,0,w,h,d);E(b,e,inner,0,.015,d*.68,w*.53,h*.70,d*.39);
}
function stride(phase,side,front,walk,reach=.16){
 const u=((phase+(side===1?.5:0)+(front?.25:0))%1+1)%1,stance=.62;
 if(u<stance)return {dz:(1-2*u/stance)*reach*walk,lift:0};
 const f=(u-stance)/(1-stance);return {dz:(-1+2*f)*reach*walk,lift:Math.sin(f*PI)*.11*walk};
}
function legs(b,p,col,hoof,phase,walk,{x=.27,front=.37,back=-.45,top=.64,r=.105,reach=.16}={}){
 for(const s of [-1,1])for(const f of [false,true]){
  const z=f?front:back,{dz,lift}=stride(phase,s,f,walk,reach),hip=[s*x,top,z],knee=[s*x,top*.50+lift*.45,z+dz*.45+(f?.025:-.04)],ankle=[s*x,.135+lift,z+dz];
  rod(b,p,col,hip,knee,r*1.14);rod(b,p,shade(col,.92),knee,ankle,r*.75);
  S(b,p,hoof,s*x,.105+lift,z+dz+.031,r*.99,.105,r*1.27);
 }
}
export function advanceAnimalGait(a,distance,dt,strideLength=.55){
 a.gaitPhase=((a.gaitPhase||0)+distance/strideLength)%1;
 a.walk=clamp(distance/Math.max(.001,dt)/.35,0,1);
}
// Smooth poultry silhouettes, compact feather layers, species-specific bills
// and feet; the head follows the neck during natural pecking and dabbling.
function bird(b,p,a,t,phase,walk,duck){
 const v=a.memberIndex||0,mallard=duck&&v===0,body=duck?(mallard?'#a49a8b':v===1?'#f1d38e':'#fff5e5'):(v===0?'#eab96a':v===1?'#fff4e5':'#bc8155'),wing=mallard?'#8f8c87':shade(body,.94),headCol=mallard?'#37886e':body,beak=duck?'#ecb14f':'#e0a24e';
 S(b,p,body,0,.40,-.10,duck?.405:.405,duck?.30:.365,duck?.53:.45);
 S(b,p,mallard?'#a76549':shade(body,1.04),0,.46,.18,.34,.30,.29);
 for(const side of [-1,1]){
  const w=group(p,side*.30,.43,-.09,0,-.10,side*.10);
  S(b,w,wing,side*.025,0,0,.153,.237,.37,0,-.08);
  // Folded primary feathers curve along the wing rather than pointing outward.
  for(let j=0;j<3;j++)S(b,w,shade(wing,.90+j*.045),side*(.086-j*.007),-.087+j*.063,-.16-j*.033,.075,.082,.25,0,-.13);
  if(mallard){S(b,w,'#e9e3cf',side*.15,-.014,-.125,.018,.076,.18);S(b,w,'#667daa',side*.169,-.014,-.125,.017,.053,.151)}
  if(!duck){const q=stride(phase,side,true,walk,.135);rod(b,p,'#d6a054',[side*.15,.31,.065],[side*.15,.10+q.lift,.11+q.dz],.035);
   for(let j=-1;j<=1;j++)S(b,p,'#e6ad58',side*.15+j*.047,.045+q.lift,.18+q.dz,.028,.034,.11,j*.27)}
  else if((a.swimBlend??1)<.98){
   const land=1-(a.swimBlend??1),q=stride(phase,side,true,walk,.12),fy=.038+q.lift;
   rod(b,p,'#d6a054',[side*.155,.26,.025],[side*.155,fy+.035,.085+q.dz],.037*land);
   S(b,p,'#efb957',side*.155,fy,.15+q.dz,.10*land,.027*land,.122*land,side*.13);
   for(let j=-1;j<=1;j++)S(b,p,'#e6ad58',side*.155+j*.044*land,fy,.185+q.dz,.036*land,.023*land,.075*land,j*.22);
  }
 }
 for(let j=-2;j<=2;j++){const u=j/2;S(b,p,shade(body,.91+Math.abs(u)*.035),u*.105,duck?.48:.61-Math.abs(u)*.045,duck?-.50:-.445,.081,.064,.235,0,duck?.16:-.65,u*.20)}
 const peck=duck?(a.dip||0):((a.grazing||0)*Math.pow(Math.max(0,Math.sin(t*4.5+v)),4));
 const neck=group(p,0,.51,.21,0,Math.sin(t*2)*.028+peck*(duck?1.12:1.18));
 S(b,neck,headCol,0,.106,.055,.216,.268,.231);
 if(mallard)S(b,neck,'#fff1e5',0,.005,.03,.219,.044,.223);
 const h=group(neck,0,.31,.13,0,-.13+Math.sin(t*2)*.028,Math.sin(t*1.3)*.03);
 S(b,h,headCol,0,0,0,.342,.315,.30);
 if(duck){
  S(b,h,beak,0,-.10,.313,.201,.075,.202);
  S(b,h,shade(beak,.83),0,-.14,.329,.185,.027,.175);
  S(b,h,shade(beak,1.09),0,-.085,.365,.168,.047,.151);
  for(const side of [-1,1])D(b,h,'#ad7641',side*.067,-.041,.379,.020,.011,.023);
 }else{
  S(b,h,beak,0,-.073,.305,.105,.074,.115);
  part(b,'cone',beak,0,-.075,.375,.075,.091,.058,0,Math.PI/2,0,h);
  S(b,h,'#c86855',0,-.173,.231,.077,.084,.065);
  S(b,h,'#ca5b54',0,.29,-.012,.073,.092,.15);
  for(let j=0;j<3;j++)S(b,h,'#dc6e5b',0,.332-j*.018,-.095+j*.087,.065,.077-j*.01,.069);
 }
 for(const side of [-1,1])eye(b,h,side,.172,.035,.254,t,.100,.63,mallard?'#926c48':'#93603f',false);
 if(!mallard)cheeks(b,h,.230,-.10,.224,.058,.74);
}
// Four short sturdy legs are rooted inside the torso; their feet share the
// same footfall solver, and a single tapered mesh replaces the joint balls.
export function farmLegPose(phase,side,front,walk,cow=false){
 const q=stride(phase,side,front,walk,cow?.14:.105),z=front?(cow?.40:.30):(cow?-.47:-.38),x=side*(cow?.295:.255);
 return {hip:[x,cow?.62:.52,z],ankle:[x,.115+q.lift,z+q.dz],lift:q.lift,z:z+q.dz,x};
}
export const lambLegPose=(phase,side,front,walk)=>farmLegPose(phase,side,front,walk);
function farmFeet(b,p,phase,walk,cow,skin,hoof){
 for(const side of [-1,1])for(const front of [false,true]){
  const f=farmLegPose(phase,side,front,walk,cow),{hip,ankle,x,z,lift}=f,dy=hip[1]-ankle[1],dz=hip[2]-ankle[2],r=cow?.104:.091;
  part(b,'farmLeg',skin,x,(hip[1]+ankle[1])/2,(hip[2]+ankle[2])/2,r,Math.hypot(dy,dz)/2+.035,r,Math.atan2(0,dz),Math.atan2(Math.abs(dz),dy),0,p);
  part(b,'farmHoof',hoof,x,.083+lift,z+.018,r*1.01,.083,r*1.26,0,0,0,p);
  // Recessed-looking cloven seam; no separated toes or knee spheres.
  D(b,p,shade(hoof,.76),x,.082+lift,z+.018+r*1.18,.009,.045,.012);
 }
}
function lamb(b,p,a,t,phase,walk){
 const wool=a.memberIndex?'#f0e4d5':'#fff2e2',skin='#dcc6ac',hoof='#806c64';
 part(b,'fleece',wool,0,.655,-.065,.46,.405,.57,0,0,0,p);
 // A little matching chest and compact tail, all connected into the silhouette.
 S(b,p,wool,0,.70,.31,.31,.30,.27);
 S(b,p,wool,0,.76,-.59,.13,.115,.15,0,Math.sin(t*2.2)*.15);
 farmFeet(b,p,phase,walk,false,skin,hoof);
 const neck=group(p,0,.79,.35,0,(a.grazing||0)*.28+Math.sin(t*1.5)*.028);
 S(b,neck,wool,0,.095,.06,.25,.25,.25);
 const h=group(neck,0,.23,.20,Math.sin(t*.90)*.075+(a.alert||0),-.10,Math.sin(t*1.25)*.045);
 S(b,h,skin,0,0,0,.39,.36,.345);
 S(b,h,'#f6e3ce',0,-.12,.246,.273,.166,.135);
 for(const side of [-1,1]){
  const e=group(h,side*.33,.11,-.02,side*.15,0,-side*(1.73+Math.sin(t*2+side)*.07));
  E(b,e,skin,0,.065,0,.14,.23,.087);
  E(b,e,'#eeb5b1',0,.065,.06,.089,.16,.033);
 }
 part(b,'fleece',wool,0,.26,-.035,.357,.182,.30,0,0,0,h);
 pairEyes(b,h,.194,.035,.304,t,.139,.43,'#98613f');
 cheeks(b,h,.249,-.11,.278,.071,.65);
 S(b,h,'#97716a',0,-.097,.383,.056,.032,.018);
 S(b,h,'#99716a',0,-.130,.382,.009,.029,.008);
 mouth(b,h,'#9d6d64',-.158,.378,.080);
}
function calf(b,p,a,t,phase,walk){
 const cream='#fff3e4',spot=a.memberIndex?'#856252':'#554848',hoof='#635554',pink='#efb8b6';
 // A single uninterrupted calf body; spots are exactly projected onto its surface.
 const bodyY=.74,rx=.50,ry=.44,rz=.69;
 S(b,p,cream,0,bodyY,-.075,rx,ry,rz);
 part(b,'cowCoat',spot,0,bodyY,-.075,rx,ry,rz,a.memberIndex?PI:0,0,0,p);
 S(b,p,cream,0,.76,.39,.35,.34,.29);
 farmFeet(b,p,phase,walk,true,cream,hoof);
 const tail=group(p,0,.87,-.69,0,.20,Math.sin(t*2)*.24);
 rod(b,tail,cream,[0,0,0],[.025,-.34,-.07],.041);
 S(b,tail,spot,.025,-.36,-.07,.064,.105,.066);
 const neck=group(p,0,.85,.39,Math.sin(t*.8)*.06,(a.grazing||0)*.29);
 S(b,neck,cream,0,.10,.09,.30,.30,.25);
 const h=group(neck,0,.25,.20,Math.sin(t*.85)*.07+(a.alert||0),-.09,Math.sin(t*1.34)*.045);
 S(b,h,cream,0,0,0,.432,.355,.352);
 part(b,'cowFaceCoat',spot,0,0,0,.432,.355,.352,0,0,0,h);
 for(const side of [-1,1]){
  const e=group(h,side*.38,.15,-.02,side*.18,0,-side*(1.50+Math.sin(t*1.9+side)*.09));
  E(b,e,cream,0,.07,0,.15,.255,.095);
  E(b,e,'#e7aaa5',0,.07,.066,.095,.176,.035);
  {const q=group(h,side*.235,.29,-.08,0,0,-side*.30);S(b,q,'#e2c497',0,.065,0,.074,.126,.066)}
 }
 S(b,h,pink,0,-.142,.307,.317,.158,.172);
 S(b,h,'#f8d1c7',0,-.103,.39,.23,.102,.092);
 pairEyes(b,h,.224,.065,.298,t,.136,.46,'#95613f');
 cheeks(b,h,.29,-.107,.285,.067,.72);
 for(const side of [-1,1])S(b,h,'#a36c6b',side*.142,-.102,.449,.038,.025,.014,side*.22);
 mouth(b,h,'#a56c6b',-.196,.445,.113);
}
function chick(b,p,a,t,phase,walk){
 const col='#f7d16f',pale='#ffe79a',beak='#e9a24f';
 S(b,p,col,0,.34,-.08,.37,.30,.39);
 S(b,p,pale,0,.39,.16,.29,.27,.27);
 for(const side of [-1,1]){
  const q=stride(phase,side,true,walk,.11);
  rod(b,p,'#dfaa53',[side*.13,.25,.04],[side*.13,.087+q.lift,.09+q.dz],.035);
  for(let j=-1;j<=1;j++)S(b,p,beak,side*.13+j*.047,.055+q.lift,.14+q.dz,.032,.055,.10,j*.20);
  S(b,p,'#eac163',side*.29,.40,-.11,.11,.19,.23,0,-.15,side*.09*Math.sin(t*5));
 }
 const peck=(a.peck||0),h=group(p,0,.73-.40*peck,.21+.18*peck,Math.sin(t*2)*.06,.84*peck-.05,Math.sin(t*1.4)*.045);
 S(b,h,col,0,0,0,.37,.34,.32);
 for(let j=-1;j<=1;j++)S(b,h,pale,j*.070,.30,-.04,.068,.105,.08,0,0,-j*.25);
 S(b,h,beak,0,-.102,.33,.115,.070,.12);
 for(const side of [-1,1])eye(b,h,side,.174,.018,.275,t,.112,.49,'#8f603f',false);
 cheeks(b,h,.235,-.105,.248,.069,.65);
}
function shapedHoofLegs(b,p,col,hoof,phase,walk,kind){
 const horse=kind==='pony',deer=kind==='deer',pig=kind==='pig';
 const x=horse?.245:deer?.215:.285,top=horse?.89:deer?.77:.53,r=horse?.096:deer?.077:.104, reach=horse?.17:deer?.16:.106,front=horse?.36:deer?.30:.36,back=horse?-.49:deer?-.43:-.46;
 for(const side of [-1,1])for(const f of [false,true]){
  const q=stride(phase,side,f,walk,reach),z=f?front:back,delta=-q.dz,dy=top-(.11+q.lift),yaw=delta<0?Math.PI:0;
  part(b,'farmLeg',col,side*x,(top+.11+q.lift)/2,z+q.dz/2,r,Math.hypot(dy,delta)/2+.04,r,yaw,Math.atan2(Math.abs(delta),dy),0,p);
  part(b,'farmHoof',hoof,side*x,.081+q.lift,z+q.dz+.019,r*1.03,.081,r*1.23,0,0,0,p);
  if(pig||deer)D(b,p,shade(hoof,.78),side*x,.08+q.lift,z+q.dz+.019+r*1.18,.008,.04,.011);
 }
}
function ponyLegs(b,p,col,hoof,phase,walk){
 for(const side of [-1,1])for(const front of [false,true]){
  const x=side*.254,z=front?.37:-.49,q=stride(phase,side,front,walk,.26),hip=[x,.94,z],joint=[x,.50+q.lift*.34,z+q.dz*.42+(front?.05:-.085)],ankle=[x,.13+q.lift,z+q.dz];
  rod(b,p,col,hip,joint,front?.117:.135,'silk');S(b,p,col,...joint,.098,.115,.10);rod(b,p,shade(col,.96),joint,ankle,.076,'farmLeg');
  S(b,p,shade(col,1.07),x,.155+q.lift,z+q.dz,.081,.095,.082);part(b,'farmHoof',hoof,x,.081+q.lift,z+q.dz+.023,.098,.081,.125,0,0,0,p)
 }
}
// The whole face is a single sculpt. Eyes, nostrils, lips and tack attach
// to positions sampled on exactly that surface rather than floating in space.
function sculptPonyFace(b,h,neck,a,t,phase,walk,col,v){
 const mane=v?'#573c35':'#78503b';
 part(b,'ponyHead',col,0,0,0,1,1,1,0,0,0,h);
 S(b,neck,mane,0,.28,-.16,.145,.43,.16,0,-.20);
 for(let j=0;j<4;j++)S(b,neck,shade(mane,1.07+j*.014),.105,.44-j*.105,-.17-j*.022,.105,.19,.11,0,-.20,-.16);
 // A close-fitting, swept forelock with tapered strands, not a separate ball.
 S(b,h,mane,-.032,.327,-.055,.232,.083,.23,0,-.10,-.12);
 for(let j=0;j<4;j++){const x=-.14+j*.078;part(b,'lock',shade(mane,1.03+j*.021),x,.305-j*.015,.115+j*.014,.089,.162,.089,0,-.71,-.43,h)}
 const blink=((t+7)%5.3),open=blink<.16?Math.max(.075,Math.abs(blink-.08)/.08):1;
 for(const side of [-1,1]){
  // Pointed ears and recessed inner ear are rooted behind the brow.
  ear(b,h,col,'#d8a08e',side*.206,.315,-.15,.098,.193,.074,side,.23+Math.sin(t*1.9+side)*.045);
  const aEye=side===1?.28:Math.PI-.28,q=ponyFaceAnchor(.113,aEye,-.001),e=group(h,...q.p,q.yaw,q.pitch,-side*.09);
  // Softer warm-brown eyes with no thick white ring or separate painted brows.
  S(b,e,shade(col,.76),0,0,0,.104,.103,.020);
  part(b,'ponyEye','#9c6540',0,.001,.012,.094,.096*open,.026,0,0,0,e);
  // upper eyelid follows the eye's top curve, giving a gentle expression.
  for(let j=0;j<5;j++){const u=(j-2)/2;S(b,e,shade(col,.64),u*.073,.075*Math.sqrt(Math.max(0,1-u*u))+.005,.022,.024,.010,.012,0,0,-u*.46)}
  const nostril=ponyFaceAnchor(.547,side===1?.39:Math.PI-.39,.001);
  S(b,h,'#76513f',...nostril.p,.032,.021,.010,nostril.yaw,nostril.pitch,side*.38);
  // A subtle mouth crease on each side, no wide grin.
  let previous=null;for(let j=0;j<=8;j++){const u=j/8,z=.47+.097*u,angle=side===1?-.82-.15*u:Math.PI+.82+.15*u,q=ponyFaceSurface(z,angle,.001).p;if(previous)rod(b,h,shade(col,.78),previous,q,.0045);previous=q}
 }
 if(a.saddle){
  // Slim leather noseband follows the skin rather than forming a bulbous lip.
  for(let j=0;j<40;j++){const rad=j/40*TAU,next=(j+1)/40*TAU,p1=ponyFaceSurface(.405,rad,.009).p,p2=ponyFaceSurface(.405,next,.009).p;rod(b,h,'#805943',p1,p2,.012)}
  for(const side of [-1,1]){
   const points=[[side*.192,.28,-.211],ponyFaceSurface(-.16,side===1?.25:Math.PI-.25,.014).p,ponyFaceSurface(-.095,side===1?-.58:Math.PI+.58,.014).p,ponyFaceSurface(.11,side===1?-.78:Math.PI+.78,.014).p,ponyFaceSurface(.24,side===1?-.57:Math.PI+.57,.014).p,ponyFaceSurface(.397,side===1?-.32:Math.PI+.32,.021).p];
   for(let i=1;i<points.length;i++)rod(b,h,'#805943',points[i-1],points[i],.013);
   const bit=points.at(-1);S(b,h,'#d8bf8e',...bit,.028,.03,.026);
   const point=[h[0]*bit[0]+h[4]*bit[1]+h[8]*bit[2]+h[12],h[1]*bit[0]+h[5]*bit[1]+h[9]*bit[2]+h[13],h[2]*bit[0]+h[6]*bit[1]+h[10]*bit[2]+h[14]],grip=horseGrip(a.x,a.z,a.face||0,phase,walk,side),mid=point.map((v,i)=>(v+grip[i])*.5-(i===1?.07:0));rod(b,null,'#805943',point,mid,.012);rod(b,null,'#805943',mid,grip,.012);
  }
 }
}
function mammal(b,p,a,t,phase,walk,kind){
 const v=a.memberIndex||0,horse=kind==='pony',cow=kind==='cow',sheep=kind==='sheep',pig=kind==='pig',deer=kind==='deer';
 const col=horse?(v?'#a66b49':'#cd9765'):cow?'#f6efe1':sheep?(v?'#e5dace':'#f4e8d6'):pig?(v?'#e8a1b0':'#f2b0bb'):v?'#b78459':'#c79a68', cream=horse?'#e6bc8f':deer?'#f0d6ae':sheep?'#c7b3a0':pig?'#f8c0c7':'#f3cabd';
 const hoof=horse?'#5c453b':pig?'#a97477':cow?'#544648':sheep?'#6d5e56':'#745140';
 const top=horse?.81:deer?.69:.57,bodyY=horse?.89:deer?.73:.66,bodyRx=horse?.35:deer?.32:pig?.46:.48,bodyRz=horse?.60:deer?.48:.58;
 // A continuous torso with a chest/shoulder transition. Longer legs and
 // narrower shoulders distinguish horses and deer from rounded livestock.
 if(sheep)part(b,'fleece',col,0,bodyY+.02,-.10,bodyRx*1.02,.44,.60,0,0,0,p);else S(b,p,col,0,bodyY,-.10,bodyRx,horse?.34:deer?.32:.41,bodyRz);
 if(!sheep)S(b,p,col,0,bodyY+.015,.21,bodyRx*.88,horse?.34:deer?.29:.37,.32);
 if(horse){S(b,p,col,0,.91,-.44,.34,.35,.32);S(b,p,shade(col,1.04),0,.97,.28,.31,.35,.27);ponyLegs(b,p,col,hoof,phase,walk)}else shapedHoofLegs(b,p,col,hoof,phase,walk,kind);
 if(horse&&a.saddle)p=group(p,0,riderBob(phase,walk)/RIDING_SCALE,0);
 
 if(deer){S(b,p,cream,0,.70,.27,.24,.19,.19);for(const side of [-1,1])for(let j=0;j<4;j++){const zz=-.39+j*.15,yy=.79+(j%2)*.07,xx=bodyRx*Math.sqrt(Math.max(.02,1-((yy-bodyY)/.32)**2-((zz+.10)/bodyRz)**2));D(b,p,'#f9e6bf',side*(xx+.003),yy,zz,.013,.039,.052,0,0,side*.20)}}
 const sway=Math.sin(t*2.1)*.12;
 if(horse){const mane=v?'#573c35':'#78503b',tail=group(p,0,1.02,-.65,0,.30,sway);S(b,tail,mane,0,-.24,-.11,.15,.36,.15,0,.15);S(b,tail,mane,.025,-.48,-.16,.108,.22,.13,0,-.2);for(const side of [-1,1])S(b,tail,shade(mane,1.12),side*.07,-.28,-.19,.045,.26,.065,0,.1,side*.07)}
 else if(pig){const q=group(p,0,.78,-.65,0,0,sway);let prev=[0,0,0];for(let i=1;i<=12;i++){const ang=i*.48,next=[Math.sin(ang)*.095,.084+Math.cos(ang)*.095,-.045-i*.01];rod(b,q,col,prev,next,.027,'sphere');prev=next}}
 else if(cow){const q=group(p,0,.74,-.72,0,.18,sway*2);rod(b,q,col,[0,0,0],[.03,-.38,-.04],.037);S(b,q,'#52423d',.03,-.41,-.04,.07,.10,.07)}
 else S(b,p,sheep?col:cream,0,bodyY+.06,-bodyRz-.13,.115,.14,.15,0,-.38,sway);
 // Mount the head on a visible neck; grazing pivots at the shoulder.
 const neck=group(p,0,horse?.86:deer?.77:.73,.32,0,(a.grazing||0)*(horse?.38:deer?.22:.20)+Math.sin(t*1.7)*.035);
 const hy=horse?.54:deer?.39:sheep?.25:.22,hz=horse?.22:deer?.21:.19;
 S(b,neck,col,0,hy*.56,.064,horse?.22:deer?.18:.28,horse?.44:deer?.36:.28,horse?.26:.28,0,-.26);
 const h=group(neck,0,hy,hz,Math.sin(t*.85)*.065+(a.alert||0),-.13,Math.sin(t*1.34)*.045);
 const headRx=horse?.36:deer?.34:sheep?.37:pig?.41:.43,headRy=horse?.39:deer?.32:sheep?.34:.36,headRz=horse?.34:deer?.30:.35;
 if(horse)sculptPonyFace(b,h,neck,a,t,phase,walk,col,v);
 else{
 S(b,h,sheep?'#d7c3ad':col,0,0,0,headRx,headRy,headRz,0,horse?.13:0);
 if(horse||deer){
  S(b,h,col,0,-.155,.208,headRx*.76,horse?.23:.195,horse?.29:.25,0,.26);
  S(b,h,cream,0,-.21,.361,headRx*.73,.133,.14);
  
  for(const side of [-1,1])ear(b,h,col,'#d69e8f',side*(horse?.22:.27),horse?.33:.27,-.04,horse?.118:.185,horse?.21:.26,.092,side,horse?.24:.90);
  if(deer){S(b,h,'#f6dfbb',0,-.11,.229,.235,.18,.092);for(const side of [-1,1])S(b,h,'#f7e0b9',side*.19,.095,.238,.118,.17,.018,side*.55);for(let j=0;j<3;j++)S(b,h,shade(col,1.11),-.07+j*.067,.286,.16,.084,.065,.14,0,.28,-.26+j*.13)}
  pairEyes(b,h,headRx*.57,.042,.285,t,.135,.52);cheeks(b,h,headRx*.69,-.109,.252,.069,.82);
 }else{
  for(const side of [-1,1])ear(b,h,col,pig?'#d88498':'#daaa9e',side*(sheep?.37:.38),sheep?.10:.26,-.01,pig?.18:.16,sheep?.23:.21,.105,side,sheep?1.72:cow?1.15:.39);
  if(cow)for(const side of [-1,1]){const horn=group(h,side*.21,.27,-.04,0,0,-side*.29);part(b,'cone','#e5c995',0,.06,0,.065,.13,.066,0,0,0,horn)}
  if(sheep)part(b,'fleece',col,0,.245,-.036,.348,.168,.279,0,0,0,h);
  if(cow)S(b,h,v?'#745647':'#4c4140',-.29,.15,.153,.14,.18,.12,0,0,-.3);
  S(b,h,pig?'#e599a6':cream,0,-.145,.302,pig?.237:cow?.30:.205,pig?.135:.135,pig?.14:.125);
  pairEyes(b,h,headRx*.54,.048,.286,t,.138,.44,pig?'#78534d':'#936340');cheeks(b,h,headRx*.72,-.107,.246,.080,.68);
 }
 const muzzleZ=horse||deer?.496:pig?.438:cow?.425:.427,muzzleY=horse||deer?-.195:-.126;
 if(deer){S(b,h,'#765049',0,-.164,.498,.072,.046,.019);S(b,h,'#b08a70',-.019,-.151,.515,.024,.012,.007)}else for(const s of [-1,1])D(b,h,pig?'#a76272':'#80564b',s*(cow?.105:.075),muzzleY,muzzleZ,.027,.019,.009);
 mouth(b,h,'#8f5556',muzzleY-.080,muzzleZ-.018,pig?.09:.108);
 }
 if(a.saddle){
  S(b,p,'#bfa4e3',0,1.15,-.12,.39,.105,.43);S(b,p,'#fff1dc',0,1.20,-.12,.35,.045,.40);S(b,p,'#92694d',0,1.25,-.12,.32,.066,.34);S(b,p,'#79513e',0,1.30,-.40,.29,.09,.105);S(b,p,'#a77d59',0,1.30,.18,.22,.09,.10);
  for(const side of [-1,1]){const st=stirrupPoint(side);rod(b,p,'#86604c',[side*.30,1.21,-.10],[st[0],st[1]+.04,st[2]],.028);for(const zz of [-.085,.085])rod(b,p,'#d7b779',[st[0],st[1]+.09,st[2]+zz],[st[0],st[1],st[2]+zz],.023);rod(b,p,'#d7b779',[st[0],st[1],st[2]-.085],[st[0],st[1],st[2]+.085],.024)}
 }
}
function smallMammal(b,p,a,t,phase,walk,squirrel){
 const v=a.memberIndex||0,col=squirrel?'#b77b50':v%2?'#bca795':'#e8d8c2',cream=squirrel?'#f2dbad':'#fff1df';
 S(b,p,col,0,.35,-.13,.245,.30,.34);S(b,p,cream,0,.30,.13,.185,.22,.17);
 for(const s of [-1,1]){
  let q=stride(phase,s,false,walk,.105);
  S(b,p,col,s*.195,.16+q.lift*.5,-.19+q.dz*.5,.12,.16,.19);
  S(b,p,cream,s*.18,.075+q.lift,-.10+q.dz,.105,.073,.17);
  q=stride(phase,s,true,walk,.095);const dy=.37-(.10+q.lift),dz=.17-(.19+q.dz);part(b,'farmLeg',col,s*.14,(.37+.10+q.lift)/2,(.17+.19+q.dz)/2,.065,Math.hypot(dy,dz)/2+.025,.065,dz<0?PI:0,Math.atan2(Math.abs(dz),dy),0,p);S(b,p,cream,s*.14,.06+q.lift,.24+q.dz,.076,.065,.115);
 }
 if(squirrel){const tail=group(p,0,.34,-.32,0,.08,Math.sin(t*2.3)*.17);S(b,tail,'#a76b45',0,.27,-.12,.20,.38,.20,0,-.35);S(b,tail,col,0,.53,-.16,.185,.30,.18,0,.28);S(b,tail,'#d59d65',0,.52,-.04,.13,.28,.09)}
 else S(b,p,'#fff2dd',0,.32,-.45,.13,.13,.11);
 const h=group(p,0,.67,.13,Math.sin(t*1.2)*.09,-.15+Math.sin(t*1.6)*.055,Math.sin(t*1.6)*.05);
 S(b,h,col,0,0,0,.354,.31,.285);S(b,h,cream,0,-.135,.176,.26,.137,.13);
 for(const s of [-1,1]){ear(b,h,col,'#dda7a3',s*.224,squirrel?.28:.39,-.033,squirrel?.115:.136,squirrel?.145:.32,squirrel?.071:.087,s,squirrel?.22:.24+Math.sin(t*2+s)*.05)}
 pairEyes(b,h,.175,.029,.239,t,.117,.55);cheeks(b,h,.233,-.103,.225,.072,.69);S(b,h,squirrel?'#78513d':'#c27f8a',0,-.073,.288,.047,.033,.020);
 mouth(b,h,'#915b5b',-.161,.30,.078);
 if(!squirrel)for(const s of [-1,1])for(let j=0;j<2;j++)rod(b,h,'#9c8b81',[s*.15,-.126,.26],[s*.28,-.106-j*.052,.266],.006,'sphere');
}
export function animalModel(b,a,t){
 a={...a,...animalActivity(a,t)};const kind=a.kind||a.id,walk=a.walk||0,phase=a.gaitPhase??((t*.8)%1),isDuck=kind==='duck',small=kind==='rabbit'||kind==='squirrel';
 const swim=isDuck?(a.swimBlend??1):0,duckBeat=a.duckPhase??t*2.8;
 const lift=isDuck?(swim*.018*Math.sin(duckBeat)+(1-swim)*Math.abs(Math.sin(phase*Math.PI))*walk*.027):Math.abs(Math.sin(phase*Math.PI))*walk*(kind==='rabbit'?.145:['cow','sheep','pony','deer','pig'].includes(kind)?0:.018),base=group(null,a.x,(a.y||0)+lift-(isDuck?.09*swim:0),a.z,a.face||0,0,isDuck?Math.sin(duckBeat)*(.025*swim+.065*(1-swim)*walk):0,a.scale||1);
 if(a.saddle)part(b,'shadow',[.18,.30,.22,.26],a.x,.046,a.z,.61,.01,1.00,a.face||0);else part(b,'shadow',[.18,.30,.22,.23],a.x,isDuck?.069+.025*swim:.069,a.z,a.r||.55,.01,(a.r||.55)*.78);
 if(kind==='chick')chick(b,base,a,t,phase,walk);
 else if(kind==='chicken'||isDuck)bird(b,base,a,t,phase,walk,isDuck);
 else if(small)smallMammal(b,base,a,t,phase,walk,kind==='squirrel');
 else if(kind==='sheep')lamb(b,base,a,t,phase,walk);
 else if(kind==='cow')calf(b,base,a,t,phase,walk);
 else mammal(b,base,a,t,phase,walk,kind);
}
export function crabModel(b,a,t){
 const p=group(null,a.x,.02,a.z,a.face||0),col='#d98469',dark='#ae5d50',walk=a.walk||0,phase=a.gaitPhase??((t*1.3)%1);
 S(b,p,col,0,.23,0,.31,.16,.235);S(b,p,'#e6a185',0,.29,.005,.27,.10,.20);
 for(const s of [-1,1]){
  for(let j=0;j<4;j++){const q=stride(phase,s,j%2,walk,.055),z=-.15+j*.10;rod(b,p,dark,[s*.22,.20,z],[s*.36,.16+q.lift*.4,z+q.dz],.037);rod(b,p,col,[s*.36,.16+q.lift*.4,z+q.dz],[s*.45,.035+q.lift,z+q.dz+.03],.031)}
  rod(b,p,col,[s*.22,.23,.11],[s*.37,.26,.24],.079);
  const claw=group(p,s*.40,.30,.28,s*.28,0,s*.18);S(b,claw,col,0,0,0,.12,.083,.13);
  for(const k of [-1,1])S(b,claw,col,k*.065,.012,.108,.063,.057,.14,0,0,-k*.24);
  rod(b,p,col,[s*.115,.34,.11],[s*.14,.44,.12],.037);S(b,p,col,s*.14,.46,.13,.085,.10,.080);eye(b,p,s,.14,.466,.194,t,.065,.19,'#98613f',false);
 }
 mouth(b,p,'#a45e51',.25,.232,.05);
}
// Bow is a round, little white dove with a green sprig in its beak.
// Every piece is real lit geometry. The wing tips articulate from the
// shoulder, so their shape is consistent from the side, front and behind.
export function bowWingPose(t,seed=0){
 const cycle=((t+seed*1.37)%5.6+5.6)%5.6;
 const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 const power=1-smooth((cycle-2.65)/.7)+smooth((cycle-4.85)/.75);
 const phase=t*TAU*2.65+seed*1.2;
 return {power,shoulder:.13+Math.sin(phase)*.83*power,tip:-.07+Math.sin(phase-.68)*.42*power,sweep:.10+.16*power*(.5+.5*Math.cos(phase-.35)),
  bob:.043*power*Math.sin(phase-.48)};
}
export function bowModel(b,q,t){
 const seed=q.seed||0,w=bowWingPose(t,seed),p=group(null,q.x,q.y+w.bob,q.z,q.yaw,q.pitch+w.power*Math.cos(t*TAU*2.65+seed*1.2)*.035,q.bank,q.scale||1);
 const white='#fffaf0',wing='#e4e3e1',feather='#f4f0eb',yellow='#f6c95d',green='#a8ce4e';
 // The round belly, fitted neck and head form one friendly silhouette.
 S(b,p,white,0,-.012,-.07,.212,.198,.305);S(b,p,'#fffdf6',0,-.042,.102,.188,.18,.192);
 const h=group(p,0,.113,.19,0,q.feeding?.09:0);
 S(b,h,white,0,0,0,.184,.184,.178);
 // The short golden beak keeps its original rounded, tapered shape.
 S(b,h,yellow,0,-.047,.16,.076,.058,.082);
 part(b,'cone',yellow,0,-.043,.214,.072,.092,.052,0,PI/2,0,h);
 for(const side of [-1,1]){
  const eyeBase=group(h,side*.136,.037,.101,side*.91,-.10);
  // Signature happy crescent eye, built as a smooth line on the head.
  for(let i=0;i<7;i++){const u=(i-3)/3;D(b,eyeBase,'#514a46',u*.049,.024*(1-u*u),.013,.0135,.014,.014)}
  S(b,h,'#f2dcd5',side*.162,-.054,.077,.014,.030,.039,side*.72);
 }
 // A tiny leafy sprig is held between the beak tips; it bends gently in flight.
 const twig=group(h,.019,-.055,.268,0,.16+Math.sin(t*2+seed)*.08,.20+Math.sin(t*3+seed)*.08);
 rod(b,twig,'#88b74a',[0,-.065,0],[0,.11,.015],.013,'silk');
 rod(b,twig,'#88b74a',[0,.09,.015],[0,.245,.012],.010,'silk');
 for(const side of [-1,1]){
  const leaf=group(twig,side*.072,.231,.012,0,.08,-side*.79);
  S(b,leaf,green,0,.055,0,.052,.105,.017);
  S(b,leaf,'#91bb42',0,.045,.016,.007,.070,.008,0,0,.04);
 }
 // Soft, fanned tail feathers and discreet feet tucked under the body.
 for(let i=-1;i<=1;i++)S(b,p,i===0?white:feather,i*.055,.007,-.335,.075,.038,.185,i*.21,-.045);
 for(const side of [-1,1])S(b,p,'#e8bc6b',side*.086,-.179,-.015,.036,.019,.059);
 for(const side of [-1,1]){
  const shoulder=group(p,side*.158,.024,-.005,side*.11,0,side*w.shoulder);
  part(b,'pigeonFlightWing',wing,0,0,0,side*.35,.88,.46,0,0,0,shoulder);
  const wrist=group(shoulder,side*.294,0,-.035,side*w.sweep,0,side*w.tip);
  part(b,'pigeonPrimary',feather,0,0,0,side*.32,.78,.40,0,0,0,wrist);
 }
}
export function gullModel(b,x,y,z,yaw,t,seed){
 const p=group(null,x,y,z,yaw,.08*Math.sin(t*2+seed)),white='#fff8e9',grey='#bfc7cb';
 S(b,p,white,0,0,-.03,.17,.13,.40);S(b,p,white,0,.075,.285,.142,.143,.16);S(b,p,'#e8b85c',0,.05,.435,.075,.047,.16);
 for(let j=-1;j<=1;j++)S(b,p,white,j*.045,.02,-.39,.065,.028,.19,0,.10,j*.10);
 for(const s of [-1,1]){
  const w=group(p,s*.13,.015,.04,0,0,s*(.14+Math.sin(t*5.8+seed)*.68));
  part(b,'pigeonFlightWing',grey,0,0,0,s*.52,.72,.53,0,0,0,w);
  const tip=group(w,s*.46,0,-.085,-s*.24,0,s*.15*Math.sin(t*5.8+seed-.4));
  part(b,'pigeonPrimary','#818d99',0,0,0,s*.44,.65,.36,0,0,0,tip);
  eye(b,p,s,.101,.082,.366,t,.045,.75,'#795338',false);
 }
}

// Soft storybook pigeons. The head and neck overlap the plump chest naturally,
// folded wings have a continuous feather surface and color bands are painted on
// that surface. The fantail has a single scalloped rose-shaped fan.
export function pigeonModel(b,q,t){
 const air=clamp(q.air||0,0,1),fan=q.fantail,peck=q.peck||0,walk=q.walk||0,phase=q.gaitPhase||0,seed=q.seed||0,v=seed%3;
 const coat=fan?(v===1?'#fff3df':'#fff8ef'):'#fffaf0';
 const head=fan?coat:v===1?'#9e7158':'#aa795c',wing=fan?(v===1?'#f3e8d7':'#f1ede8'):v===1?'#986c52':'#b08365',bar=fan?'#e5d9ce':'#f5eee3';
 const neck=fan?coat:'#fff8ee',bib=fan?'#fffaf0':'#fffdf7';
 const p=group(null,q.x,(q.y||0)+(1-air)*walk*.012*Math.sin(phase*TAU*2),q.z,q.face||0,air*(q.pitch||0),air*(q.bank||0),q.scale||1);
 if(air<.12)part(b,'shadow',[.23,.30,.26,.18*(1-air)],q.x,.025,q.z,.28,.01,.32);
 // A single broad teardrop silhouette, breast comes forward, tucked belly.
 if(fan){
  S(b,p,coat,0,.32,-.065,.235,.255,.355,0,-.12);
  S(b,p,bib,0,.36,.102,.218,.234,.229,0,.12);
 }else{
  part(b,'lahoreBody',wing,0,.34,-.045,.235,.278,.365,0,-.12,0,p);
 }
 // Pigeon head follows the gait (hold phase then gentle forward bob) and pecks
 // toward ground by bending the entire neck, never separating from the chest.
 const gaitBob=walk*.034*Math.sin(phase*TAU*2),n=group(p,0,.414-peck*.095-air*.105,.105+gaitBob+air*.08,.018*Math.sin(t+seed),peck*1.24-.13);
 if(fan)S(b,n,neck,0,.079,.040,.159,.205,.169,0,-.08);
 else part(b,'lahoreNeck',wing,0,.062,.024,.173,.238,.177,0,-.08,0,n);
 const h=group(n,0,.217,.089,.06*Math.sin(t*.75+seed)+(q.look||0),-.08+peck*.24+walk*.035*Math.sin(phase*TAU*2));
 if(fan){
  S(b,h,head,0,-.009,0,.209,.199,.198);
  S(b,h,'#fffaf3',0,-.046,.089,.187,.148,.135);
 }else part(b,'lahoreHead',wing,0,-.009,0,.209,.199,.198,0,0,0,h);
 // A short tapered pigeon bill and tiny waxy cere; round warm eyes and soft
 // facial markings, placed far enough to the front to read from the camera.
 const bill=fan?'#dbb2a0':'#e1b5a4',tip=fan?'#cba08f':'#cb9e8d';
 S(b,h,bill,0,-.058,.197,.056,.039,.085);
 S(b,h,tip,0,-.069,.240,.043,.026,.056);
 S(b,h,fan?'#fff2e6':'#e9e0dc',0,-.036,.184,.047,.025,.045);
 for(const side of [-1,1]){
  eye(b,h,side,.143,.026,.145,t+seed*.22,.075,.76,fan?'#8e654e':'#a66d46',false);
  S(b,h,fan?'#f3c9ba':'#eed3bf',side*.173,-.077,.120,.047,.025,.022,side*.75);
 }
 // The rump tapers into one overlapping tail, not separate round paddles.
 for(let j=-2;j<=2;j++){
  const u=j/2;S(b,p,fan?shade(coat,.96+Math.abs(u)*.025):bar,u*.049,.315,fan?-.386:-.414,.058,.036,fan?.184:.205,0,.10,u*.12);
 }
 if(fan){
  // An upright fantail with a continuous scalloped outline. It folds smoothly
  // down into the swept rump silhouette during flight.
  const tail=group(p,0,.29,-.30,0,-.20-air*1.12);
  part(b,'fantail',fan&&v===1?'#f1e1cf':'#eee9e1',0,0,-.045,.46-.29*air,.59-.13*air,.38,0,0,0,tail);
 }
 for(const side of [-1,1]){
  // The folded wing stays close to the body. As the bird takes off,
  // a different aerodynamic feather mesh unfolds from the shoulder.
  const beat=q.wingPhase??(t*TAU*3.05+seed*1.7),wingEffort=1-(q.glide||0),flap=Math.sin(beat)*wingEffort;
  const folded=group(p,side*.204,.346,-.083,0,1.17,side*-.08),foldScale=Math.max(.015,1-air);
  part(b,'pigeonWing',wing,0,0,0,.091*foldScale,.29*foldScale,.166*foldScale,0,0,0,folded);
  // Lahore wings have solid brown coverts rather than rock-pigeon wing bars.
  if(air>.002){
   const shoulder=group(p,side*.165,.425,-.036,0,0,side*air*(.10+flap*.76));
   part(b,'pigeonFlightWing',wing,0,0,0,side*.39*air,1.0,.52*air,0,0,0,shoulder);
   const wrist=group(shoulder,side*.32*air,.008,-.037,-side*.14,0,side*air*Math.sin(beat-.75)*.36*wingEffort);
   part(b,'pigeonPrimary',fan?shade(coat,.95):bar,0,0,0,side*.38*air,.86,.43*air,0,0,0,wrist);
  }
  // Tapered rose feet under the belly, three tiny forward toes and a heel.
  const step=stride(phase,side,true,walk,.08),footY=.035+air*.23+(1-air)*step.lift,dz=step.dz*(1-air);
  rod(b,p,'#c88b88',[side*.089,.185,.037],[side*.092,footY+.023,.067+dz-air*.09],.019,'sphere');
  for(let j=-1;j<=1;j++)S(b,p,'#d79a93',side*.092+j*.023,footY,.097+dz-air*.09,.013,.014,.060,j*.27);
  S(b,p,'#c88b88',side*.091,footY,.030+dz-air*.09,.017,.012,.029);
  if(!fan){
   const muff=group(p,side*.092,footY+.035,.065+dz-air*.09,0,-air*.45);
   S(b,muff,'#fff8ef',0,.040,0,.069,.083,.075);
   for(let j=0;j<6;j++){const a=(j-2.5)*.31+side*.17,len=(.105+.025*(1-Math.abs(j-2.5)/3))*(1-air*.45);S(b,muff,j%2?'#fffdf8':'#eee8dd',Math.sin(a)*len*.52,.005,Math.cos(a)*len*.48,.026,.021,len,a,-.08);}
  }
 }
}

// Royal Wonder Zoo. A shared footfall rig, but every species has a separately
// sculpted body/head, surface-fitted markings and a species-specific idle.
function zooLegs(b,p,a,t,col,foot,{x=.29,top=.69,front=.39,back=-.50,r=.105,len=.13,reach=.17}={}){
 for(const side of [-1,1])for(const f of [false,true]){
  const z=f?front:back,st=stride(a.gaitPhase||0,side,f,a.walk||0,reach),dy=top-len-st.lift,dz=-st.dz,xx=side*x;
  part(b,'farmLeg',col,xx,(top+len+st.lift)/2,z+st.dz/2,r,Math.hypot(dy,dz)/2+.048,r,dz<0?PI:0,Math.atan2(Math.abs(dz),dy),0,p);
  part(b,'farmHoof',foot,xx,len*.69+st.lift,z+st.dz+r*.19,r*1.1,len*.69,r*1.27,0,0,0,p);if(a.kind==='elephant')for(let j=-1;j<=1;j++)D(b,p,'#d7d6d2',xx+j*.075,.065+st.lift,z+st.dz+r*1.34,.031,.032,.017);
 }
}
function zooEyes(b,h,t,x,y,z,size=.13,turn=.45,iris='#9a673f'){pairEyes(b,h,x,y,z,t,size,turn,iris);cheeks(b,h,x*1.34,y-.15,z*.95,size*.49,turn+.15)}
function zooCat(b,p,a,t){
 const tiger=a.kind==='tiger',col=tiger?'#e6a35b':'#e4b16f',cream='#fff0d3',dark=tiger?'#69514b':'#9c6442',y=.70;
 S(b,p,col,0,y,-.07,.39,.35,.64);if(tiger)part(b,'zooTiger',dark,0,y,-.07,.39,.35,.64,0,0,0,p);
 S(b,p,cream,0,.51,.10,.28,.17,.44);
 zooLegs(b,p,a,t,col,tiger?'#e9c5a0':'#d8a375',{x:.25,top:.56,r:.102,front:.37,back:-.50});
 const tail=group(p,0,.69,-.64,Math.sin(t*1.7)*.45,0,.18*Math.sin(t*2));part(b,'zooCatTail',col,0,0,0,1,1,1,0,0,0,tail);if(tiger)part(b,'zooCatBands',dark,0,0,0,1,1,1,0,0,0,tail);else S(b,tail,dark,0,.295,-.62,.10,.115,.13);
 const h=group(p,0,1.08,.39,Math.sin(t*.7)*.09,-.07,Math.sin(t*.91)*.035);
 if(!tiger){S(b,h,'#aa7448',0,-.015,-.105,.49,.48,.29);S(b,h,'#be874f',0,-.06,-.005,.47,.43,.25);for(let j=0;j<8;j++){const a=j*TAU/8;S(b,h,j%2?'#b9824e':'#c28b53',Math.sin(a)*.34,Math.cos(a)*.34,-.08,.16,.16,.20,0,0,a)}}
 S(b,h,col,0,0,.055,.403,.35,.32);if(tiger)part(b,'zooTiger',dark,0,0,.055,.403,.35,.32,PI/2,0,0,h);
 for(const s of [-1,1]){S(b,h,col,s*.295,.28,-.025,.14,.145,.094);S(b,h,tiger?'#82615a':'#c8896f',s*.295,.28,.038,.087,.094,.041)}
 S(b,h,cream,0,-.14,.29,.29,.17,.17);for(const s of [-1,1])S(b,h,cream,s*.12,-.115,.34,.16,.10,.10);
 zooEyes(b,h,t,.205,.04,.30,.124,.45);S(b,h,'#8d5b51',0,-.09,.438,.087,.054,.034);mouth(b,h,'#795348',-.19,.425,.091);
 for(const s of [-1,1])for(let j=0;j<3;j++)D(b,h,'#a67d65',s*(.12+j*.045),-.135-(j%2)*.035,.423-j*.014,.010,.010,.010);
}
function zooElephant(b,p,a,t){
 const col='#aab6bf',pale='#c1c8cc',inner='#d6aeb7';
 S(b,p,col,0,.80,-.12,.57,.54,.72);S(b,p,pale,0,.72,.31,.40,.41,.34);zooLegs(b,p,a,t,col,'#95a4ad',{x:.37,top:.69,front:.39,back:-.49,r:.17,len:.15,reach:.12});
 
 const h=group(p,0,1.17,.46,Math.sin(t*.7)*.085,.045*Math.sin(t*.9));
 S(b,h,col,0,0,0,.46,.43,.385);
 for(const s of [-1,1]){const e=group(h,s*.36,.035,-.04,s*.26,0,s*(.17+.09*Math.sin(t*1.5+s)));S(b,e,col,s*.15,0,0,.30,.39,.105);S(b,e,inner,s*.16,0,.064,.235,.30,.055)}
 zooEyes(b,h,t,.223,.067,.31,.114,.48,'#826b59');
 const trunk=group(h,0,-.10,.265,Math.sin(t*.9)*.12,Math.sin(t*1.2)*.14);part(b,'zooTrunk',col,0,0,0,1,1,1,0,0,0,trunk);S(b,trunk,pale,0,-.58,.62,.080,.064,.086);
 for(const s of [-1,1])D(b,trunk,'#8b969e',s*.032,-.574,.686,.021,.019,.010);
 for(const s of [-1,1])S(b,h,'#fff6e5',s*.24,-.20,.38,.055,.14,.064,0,-.30,-s*.24);
 const tail=group(p,0,.78,-.76,Math.sin(t*2)*.23);rod(b,tail,col,[0,0,0],[0,-.36,-.12],.045);S(b,tail,'#8797a1',0,-.38,-.12,.075,.085,.074);
}
function zooHoof(b,p,a,t){
 const giraffe=a.kind==='giraffe',col=giraffe?'#e7bd80':'#f6efe1',dark=giraffe?'#a77446':'#585158',y=giraffe?1.04:.91,mesh=giraffe?'zooGiraffe':'zooZebra';
 const rx=giraffe?.30:.35,ry=giraffe?.34:.36,rz=.62;
 S(b,p,col,0,y,-.10,rx,ry,rz);part(b,mesh,dark,0,y,-.10,rx,ry,rz,0,0,0,p);
 zooLegs(b,p,a,t,col,dark,{x:giraffe?.22:.26,top:y-.14,front:.36,back:-.49,r:giraffe?.077:.092,len:.11,reach:.15});
 const neck=group(p,0,y+.04,.32,0,-.16+Math.sin(t*.9)*.027);
 const nh=giraffe?.81:.34;S(b,neck,col,0,nh*.78,.02,giraffe?.16:.21,nh,.21);part(b,mesh,dark,0,nh*.78,.02,giraffe?.16:.21,nh,.21,0,0,0,neck);
 if(!giraffe){for(let i=0;i<7;i++)S(b,neck,dark,0,nh*1.5-i*.075,-.15,.087,.09,.095)}
 const h=group(neck,0,nh*1.65,.16,Math.sin(t*.82)*.09,-.13);
 S(b,h,col,0,0,0,.32,.28,.34);part(b,mesh,dark,0,0,0,.32,.28,.34,PI/2,0,0,h);
 S(b,h,giraffe?'#f7dbaa':'#c1b7b1',0,-.15,.28,.25,.15,.19);
 for(const s of [-1,1]){ear(b,h,col,giraffe?'#c78e72':'#c3a7a8',s*.25,.23,-.02,.093,.17,.068,s,.68);if(giraffe){rod(b,h,col,[s*.13,.21,-.03],[s*.14,.40,-.03],.044);S(b,h,dark,s*.14,.42,-.03,.066,.072,.061)}}
 zooEyes(b,h,t,.18,.04,.25,.108,.5);for(const s of [-1,1])S(b,h,dark,s*.105,-.132,.435,.030,.027,.013);mouth(b,h,'#a07866',-.213,.42,.088);
 const tail=group(p,0,y,-.69,Math.sin(t*2)*.37);rod(b,tail,col,[0,0,0],[0,-.40,-.12],.037);S(b,tail,dark,0,-.43,-.12,.062,.13,.061)
}
function zooHippo(b,p,a,t){
 const col='#b5acb5',pale='#c9b6bd';S(b,p,col,0,.66,-.10,.57,.48,.72);zooLegs(b,p,a,t,col,'#998c98',{x:.35,top:.54,r:.16,front:.36,back:-.50,len:.13,reach:.10});S(b,p,col,0,.76,-.76,.11,.095,.13);
 const h=group(p,0,.95,.48,Math.sin(t*.78)*.08,-.04);S(b,h,col,0,0,0,.46,.36,.40);S(b,h,pale,0,-.19,.31,.44,.24,.32);S(b,h,'#ddbdc3',0,-.17,.44,.37,.18,.21);
 for(const s of [-1,1]){S(b,h,col,s*.34,.29,-.09,.12,.13,.078);S(b,h,'#c18d9e',s*.34,.29,-.032,.073,.087,.03);S(b,h,'#8b7585',s*.19,-.105,.63,.065,.027,.018)}
 zooEyes(b,h,t,.247,.113,.30,.121,.47);mouth(b,h,'#996f80',-.30,.580,.17);for(const s of [-1,1])S(b,h,'#fff3dc',s*.16,-.276,.59,.044,.058,.025);
}
function zooRedPanda(b,p,a,t){
 const col='#c88c61',cream='#fff1d7',dark='#6f5750';S(b,p,col,0,.51,-.08,.35,.30,.48);S(b,p,dark,0,.35,.13,.31,.18,.34);zooLegs(b,p,a,t,dark,'#6a5851',{x:.22,top:.42,r:.088,front:.28,back:-.35,reach:.12,len:.09});
 const tail=group(p,0,.50,-.44,Math.sin(t*1.5)*.34,0,.10);part(b,'zooTail','#dfad7d',0,0,0,1,1,1,0,0,0,tail);part(b,'zooTailBands','#af7251',0,0,0,1,1,1,0,0,0,tail);
 const h=group(p,0,.83,.31,Math.sin(t)*.08,-.07);S(b,h,col,0,0,0,.37,.32,.28);for(const s of [-1,1]){S(b,h,cream,s*.22,-.013,.18,.158,.20,.12,s*.38);ear(b,h,col,cream,s*.26,.26,-.04,.13,.17,.09,s,.30);S(b,h,dark,s*.17,-.037,.267,.09,.125,.026,s*.48)}
 S(b,h,cream,0,-.12,.24,.23,.13,.11);zooEyes(b,h,t,.169,.002,.265,.108,.50);S(b,h,dark,0,-.086,.354,.060,.043,.024);mouth(b,h,'#80554b',-.17,.345,.078)
}
function zooPenguin(b,p,a,t){
 const col='#667d8c',cream='#fff6e5',beak='#e7ac62';S(b,p,col,0,.52,-.04,.32,.48,.32);S(b,p,cream,0,.49,.18,.25,.36,.17);
 for(const s of [-1,1]){const st=stride(a.gaitPhase||0,s,true,a.walk||0,.11);S(b,p,beak,s*.13,.08+st.lift,.10+st.dz,.13,.08,.20);const w=group(p,s*.27,.61,-.025,0,0,s*(.39+.18*Math.sin(t*2+s)));S(b,w,col,0,-.16,0,.077,.26,.15);S(b,w,'#9aaeb6',0,-.15,.055,.055,.21,.075)}
 const h=group(p,0,.98,.07,Math.sin(t*.8)*.12,-.06);S(b,h,col,0,0,0,.32,.30,.30);S(b,h,cream,0,-.095,.195,.245,.185,.145);
 zooEyes(b,h,t,.154,.028,.263,.108,.43);S(b,h,beak,0,-.105,.326,.094,.057,.112);S(b,h,'#d29855',0,-.137,.36,.077,.028,.078);
 S(b,p,col,0,.17,-.36,.125,.084,.17)
}
function zooFlamingo(b,p,a,t){
 const col='#e9a3b1',pale='#f7c1c8',leg='#c98793';
 S(b,p,col,0,.94,-.04,.27,.32,.40);
 for(const s of [-1,1]){const st=stride(a.gaitPhase||0,s,true,a.walk||0,.16),rest=a.walk<.05&&s===1&&Math.sin(t*.24)>.45,foot=[s*.105,rest?.35:.072+st.lift,.10+st.dz];rod(b,p,leg,[s*.10,.70,.02],[s*.10,.39+(rest?.08:0),-.027],.035);rod(b,p,leg,[s*.10,.39+(rest?.08:0),-.027],foot,.027);S(b,p,leg,...foot,.075,.042,.13)}
 for(const s of [-1,1]){S(b,p,pale,s*.205,.99,-.085,.12,.23,.32,s*.13,-.10);for(let j=0;j<3;j++)S(b,p,j%2?col:'#d994a7',s*.26,.94+j*.048,-.22-j*.035,.048,.073,.17)}
 const n=group(p,0,1.08,.19,Math.sin(t*.7)*.1,-.045+Math.sin(t*.82)*.06);
 rod(b,n,col,[0,0,0],[0,.33,.03],.10);rod(b,n,pale,[0,.30,.03],[0,.60,.13],.077);S(b,n,col,0,.46,.08,.084,.19,.11);
 const h=group(n,0,.65,.18);S(b,h,pale,0,0,0,.207,.197,.188);zooEyes(b,h,t,.10,.024,.16,.071,.55);S(b,h,'#f5d3c4',0,-.065,.183,.084,.052,.13);S(b,h,'#6a5962',0,-.105,.273,.061,.065,.077,0,.52)
}
function zooKoala(b,p,a,t){
 const col='#adb9b6',cream='#f4eee0',dark='#6f7777';S(b,p,col,0,.47,-.09,.37,.37,.42);S(b,p,cream,0,.43,.16,.26,.28,.19);zooLegs(b,p,a,t,col,dark,{x:.23,top:.42,r:.106,front:.25,back:-.32,reach:.10,len:.10});
 const h=group(p,0,.92,.22,Math.sin(t*.72)*.09,-.06);S(b,h,col,0,0,0,.39,.35,.30);for(const s of [-1,1]){part(b,'fleece',col,s*.31,.20,-.035,.228,.22,.125,0,0,0,h);S(b,h,cream,s*.32,.20,.064,.15,.15,.048)}
 S(b,h,cream,0,-.15,.23,.23,.13,.13);zooEyes(b,h,t,.192,.05,.26,.118,.46);S(b,h,dark,0,-.025,.321,.090,.12,.060);mouth(b,h,'#7c6b68',-.17,.337,.077)
}
function zooDragon(b,p,a,t){
 const col='#9bc9a5',pale='#f2dba5',wing='#d6a8cb',dark='#77a990';S(b,p,col,0,.59,-.13,.44,.40,.56);S(b,p,pale,0,.51,.24,.30,.31,.23);
 zooLegs(b,p,a,t,col,pale,{x:.28,top:.52,r:.13,front:.32,back:-.42,len:.13,reach:.13});
 const tail=group(p,0,.57,-.54,Math.sin(t*1.65)*.30,0,.10);for(let j=0;j<6;j++){const u=j/5;S(b,tail,col,0,-.16*u,-.13-.65*u,.14*(1-.58*u),.15*(1-.58*u),.15,0,-.13);S(b,tail,pale,0,.075-.16*u,-.12-.65*u,.048,.079*(1-.4*u),.045)}
 const h=group(p,0,.99,.32,Math.sin(t*.8)*.09,-.06);S(b,h,col,0,0,0,.45,.40,.36);S(b,h,pale,0,-.15,.26,.31,.17,.18);for(const s of [-1,1]){ear(b,h,col,wing,s*.34,.17,-.01,.11,.22,.10,s,.65);S(b,h,pale,s*.22,.33,-.09,.075,.14,.073,0,0,-s*.22)}
 zooEyes(b,h,t,.224,.047,.30,.142,.47);for(const s of [-1,1])D(b,h,dark,s*.105,-.103,.426,.027,.024,.012);mouth(b,h,'#789376',-.218,.413,.10);
 for(let j=0;j<3;j++)S(b,h,'#e4c38d',0,.30+j*.035,-.12-j*.07,.066,.13,.069);
 for(const s of [-1,1]){const w=group(p,s*.33,.79,-.14,0,-.05,s*(.50+.13*Math.sin(t*2+s)));part(b,'pigeonFlightWing',wing,0,0,0,s*.54,.54,.68,0,0,0,w);const tip=group(w,s*.45,.015,-.04,-s*.21,0,s*.14*Math.sin(t*2-.4));part(b,'pigeonPrimary','#c996bf',0,0,0,s*.36,.50,.48,0,0,0,tip);rod(b,w,col,[0,.012,.045],[s*.38,.014,.04],.034)}
}
export function zooAnimalModel(b,a,t){
 const walk=a.walk||0,phase=a.gaitPhase||0,scale=a.scale||1,kind=a.kind,p=group(null,a.x,.10,a.z,a.face||0,0,kind==='penguin'?Math.sin(phase*TAU)*walk*.065:0,scale);
 part(b,'shadow',[.19,.26,.20,.20],a.x,.108,a.z,.48*scale,.012,.61*scale);
 const models={elephant:zooElephant,giraffe:zooHoof,zebra:zooHoof,lion:zooCat,tiger:zooCat,hippo:zooHippo,redpanda:zooRedPanda,penguin:zooPenguin,flamingo:zooFlamingo,koala:zooKoala,dragon:zooDragon};
 models[kind]?.(b,p,a,t);
}

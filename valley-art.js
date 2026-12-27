import {part,group,shade,rgb,batch,clamp} from './valley-engine.js?v=22';
const PI=Math.PI,TAU=PI*2;
const S=(b,p,c,x,y,z,a,d,e,yaw=0,pitch=0,roll=0)=>part(b,'sphere',c,x,y,z,a,d,e,yaw,pitch,roll,p);
const B=(b,p,c,x,y,z,a,d,e,yaw=0,pitch=0,roll=0)=>part(b,'box',c,x,y,z,a,d,e,yaw,pitch,roll,p);
const C=(b,p,c,x,y,z,a,d,e=a,yaw=0,pitch=0,roll=0)=>part(b,'cylinder',c,x,y,z,a,d,e,yaw,pitch,roll,p);
const K=(b,p,c,x,y,z,a,d,e=a,yaw=0,pitch=0,roll=0)=>part(b,'cone',c,x,y,z,a,d,e,yaw,pitch,roll,p);
const D=(b,p,c,x,y,z,a,e=a)=>part(b,'disc',c,x,y,z,a,.01,e,0,0,0,p);
const star=(b,p,c,x,y,z,a,yaw=0)=>part(b,'star',c,x,y,z,a,a,a,yaw,0,0,p);
const shadow=(b,x,z,a,e=a)=>part(b,'shadow',[.23,.43,.31,.16],x,.036,z,a,.01,e);
const palettes={grass:'#9dd69a',grass2:'#a5db9e',path:'#f6d9aa',wood:'#b98560',cream:'#fff0d7',leaf:'#72bd83',leaf2:'#9bd59b',deep:'#54a86b'};
export const SKINS=['#f8ccaa','#edb58d','#d89160','#ae704d','#85513d','#57352b'];
export const HAIRS=['#49303a','#995e43','#e9bc65','#b75c43','#af8bdb','#e884b4'];
export const CLOTHES=['#b69bed','#f7cc6b','#86c5ec','#f09fc0','#83c9ae','#d6b1ea','#f0a6be','#7798e6','#bda1ee','#f7ce72','#f5a4bb','#d6a8ee'];
export const SHOES=['#ed9cb8','#b59ae7','#fff0cf','#83c6ed','#e8bd63','#92ceac'];
const OUTFIT_ACCENTS=['#f4dfff','#fff1b2','#e1f6ff','#ffe5e9','#f7e5a4','#f7e8fc','#ffe9bb','#e4ddff','#fff3bd','#fff3da','#e5f4fb','#fceab4'];
export const PET_NAMES=['Kitten','Puppy','Bunny','Panda','Dragon'];
const PET_COLORS=['#e7af7e','#c99976','#c2ddd3','#f4f0f4','#80cda5'];
const PET_PALE=['#fff0d4','#ffe8ca','#f4fff7','#fff','#d9f2be'];
export const STYLE_NAMES=['Bow','Crown','Cap','Flower','Scarf','None','Rainbow bow','Butterfly','Royal tiara'];
export function bow(b,p,col,x,y,z,s=.2){const q=group(p,x,y,z);S(b,q,col,-s*.68,0,0,s*.78,s*.57,s*.29,0,0,-.2);S(b,q,col,s*.68,0,0,s*.78,s*.57,s*.29,0,0,.2);S(b,q,'#ffe4a4',0,0,.05,s*.35,s*.35,s*.35)}
export function flower(b,p,x,y,z,col='#f7a4c8',size=.18){const q=group(p,x,y,z);for(let i=0;i<5;i++){let a=i*TAU/5;S(b,q,col,Math.cos(a)*size*.60,Math.sin(a)*size*.60,0,size*.48,size*.48,size*.20)}S(b,q,'#ffe284',0,0,size*.13,size*.36,size*.36,size*.28)}
function crown(b,p,x,y,z,s=.26){const q=group(p,x,y,z);C(b,q,'#f2c66a',0,0,0,s,.065,s);for(let i=0;i<5;i++){let a=i*TAU/5;K(b,q,'#ffdb79',Math.sin(a)*s*.79,.13,Math.cos(a)*s*.79,.075,.15,.075);S(b,q,'#f8ecff',Math.sin(a)*s*.79,.28,Math.cos(a)*s*.79,.055,.055,.055)}}
function smile(b,p,x,y,z,s=.16,col='#683b42'){for(let i=0;i<9;i++){const t=(i-4)/4;S(b,p,col,x+t*s,y+Math.abs(t)**1.8*s*.39,z-.025*Math.abs(t),s*.14,s*.115,s*.085)}}
function eye(b,p,x,y,z,blink,iris='#51352e',s=1){S(b,p,'#fffbf3',x,y,z,.122*s,.148*s*blink,.058*s);S(b,p,iris,x,y,z+.041*s,.082*s,.103*s*blink,.045*s);S(b,p,'#241e25',x,y,z+.073*s,.052*s,.067*s*blink,.023*s);if(blink>.35){S(b,p,'#fff',x-.024*s,y+.033*s*blink,z+.092*s,.024*s,.027*s,.012*s);S(b,p,'#fff6df',x+.028*s,y-.027*s,z+.09*s,.011*s,.012*s,.01*s)}}
function limb(b,p,skin,cloth,x,y,z,ang,side,nail){const q=group(p,x,y,z,0,ang,side*.20);S(b,q,cloth,0,-.05,0,.155,.16,.165);S(b,q,skin,0,-.23,0,.082,.19,.085);S(b,q,skin,0,-.42,.015,.095,.115,.085);for(let j=0;j<3;j++)S(b,q,nail,(j-1)*.04,-.47,.069,.018,.03,.014)}
export function avatar(b,x,y,z,yaw,style,t,walk=0,action=0){
 const skin=SKINS[style.skin]||SKINS[2],hair=HAIRS[style.hairColor]||HAIRS[0],cloth=CLOTHES[style.outfit]||CLOTHES[0],accent=OUTFIT_ACCENTS[style.outfit]||OUTFIT_ACCENTS[0],shoe=SHOES[style.shoes]||SHOES[0],nail=['#ed88ad','#b69aea','#78c8bb','#f7ce64','#72b9e1','#f2b2d3'][style.nails]||'#ed88ad';
 const step=t*9,walkBob=Math.abs(Math.sin(step))*walk*.055,p=group(null,x,y+walkBob,z,yaw,0,Math.sin(step)*walk*.025);
 shadow(b,x,z,.53,.39);
 const hip=group(p,0,.59,0);
 for(const side of [-1,1]){const q=group(hip,side*.135,0,0,0,Math.sin(step)*walk*.55*side);S(b,q,skin,0,-.19,0,.095,.22,.10);if([4,8,10].includes(style.outfit))B(b,q,cloth,0,-.04,0,.118,.14,.12);S(b,q,shoe,0,-.42,.055,.14,.105,.205);S(b,q,'#fff5ef',0,-.465,.062,.143,.045,.21);S(b,q,accent,0,-.39,.17,.075,.045,.045)}
 S(b,p,cloth,0,.91,0,.30,.37,.208);S(b,p,skin,0,1.24,0,.13,.17,.13);
 const pants=[4,8,10].includes(style.outfit);
 if(!pants){
  part(b,'skirt',cloth,0,.61,0,.47,.28,.36,0,0,0,p);part(b,'skirt',shade(cloth,1.07),0,.46,0,.51,.13,.40,0,0,0,p);
  for(let i=0;i<12;i++){let a=i*TAU/12;S(b,p,accent,Math.cos(a)*.44,.38,Math.sin(a)*.34,.105,.085,.08,a);if(i%2===0)star(b,p,accent,Math.cos(a)*.35,.62,Math.sin(a)*.28,.065,a)}
 }else{S(b,p,cloth,0,.68,0,.32,.24,.21);if(style.outfit===4){B(b,p,accent,-.13,1.02,.16,.043,.22,.042);B(b,p,accent,.13,1.02,.16,.043,.22,.042);star(b,p,accent,0,.86,.235,.105)}}
 B(b,p,accent,0,.82,.205,.22,.037,.035);bow(b,p,accent,0,.83,.25,.09);
 if(style.outfit===0||style.outfit===5||style.outfit===11){for(let side of [-1,1]){S(b,p,shade(cloth,1.1),side*.35,1.01,-.18,.29,.39,.07,0,0,-side*.50);S(b,p,accent,side*.35,1.08,-.235,.14,.23,.04,0,0,-side*.50);S(b,p,cloth,side*.28,.76,-.18,.23,.23,.06,0,0,side*.35)}}
 for(const side of [-1,1])limb(b,p,skin,cloth,side*.29,1.09,0,-Math.sin(step)*walk*.5*side-(action>0&&side===1?1.12:0),side,nail);
 const h=group(p,0,1.55,0,Math.sin(t*.9)*.025,0,Math.sin(t*3)*walk*.035);
 // Sculpted large face, back hair and individual hair locks. The face uses
 // actual 3D geometric eyes and cheeks, not an image billboard.
 S(b,h,hair,0,.02,-.13,.475,.52,.39);
 S(b,h,skin,0,-.014,.045,.425,.453,.382);
 for(const side of [-1,1]){S(b,h,skin,side*.42,-.035,.035,.075,.108,.078);S(b,h,shade(skin,.88),side*.45,-.035,.09,.035,.06,.035)}
 const hs=style.hair||0;
 S(b,h,hair,0,.30,-.025,.455,.28,.34);
 for(let i=0;i<7;i++){let a=(i-3)*.135;S(b,h,shade(hair,i%3===0?1.12:1.02),a,.29-.50*Math.abs(a),.22,.127,.16,.17,0,0,-a*.7)}
 for(const side of [-1,1]){
  if(hs===0||hs===3||hs===4){for(let i=0;i<(hs===3?5:4);i++){let yy=.28-i*.15;S(b,h,shade(hair,1+(i%2)*.09),side*(.39+(i%2)*.024),yy,-.02,.145,hs===3?.20:.15,.19,0,0,side*.15)}}
  else{S(b,h,hair,side*.405,.16,.02,.10,.23,.14,0,0,side*.25);if(hs===5){for(let i=0;i<4;i++)S(b,h,shade(hair,1+(i%2)*.08),side*.43,-.08-i*.12,-.02,.097,.116,.095,0,0,side*.15);bow(b,h,accent,side*.44,-.46,.07,.075)}}
 }
 if(hs===1){S(b,h,hair,.25,.24,-.35,.22,.22,.24);S(b,h,hair,.32,-.03,-.42,.18,.35,.20,0,0,.15);bow(b,h,accent,.24,.29,-.25,.10)}
 if(hs===2){S(b,h,hair,0,.55,-.10,.25,.235,.25);S(b,h,shade(hair,1.1),-.07,.62,.02,.19,.17,.16)}
 const blinkCycle=(t+.4)%4.6,blink=blinkCycle<.14?Math.max(.06,Math.abs(blinkCycle-.07)/.07):1;
 for(const side of [-1,1]){eye(b,h,side*.157,-.015,.341,blink,'#56372d',1.05);S(b,h,shade(hair,.85),side*.157,.15,.306,.109,.026,.035,0,0,side*-.08);S(b,h,['#f0a38e','#f5a0b9','#d6b3ee','#f49ab7','#f3d494','#a7dedf'][style.makeup]||'#f0a38e',side*.265,-.13,.304,.078,.044,.021)}
 S(b,h,shade(skin,1.07),0,-.12,.401,.058,.055,.053);smile(b,h,0,-.222,.356,.117);S(b,h,'#f8c2bc',0,-.248,.361,.045,.013,.017);
 if(style.accessory===1)bow(b,h,'#efa9cf',-.29,.37,.24,.115);if(style.accessory===2)crown(b,h,0,.62,.06,.21);if(style.accessory===3)flower(b,h,.34,.35,.22,'#f5abc7',.12);if(style.accessory===4){bow(b,h,'#ac89e7',.35,.35,.22,.115);S(b,h,'#ffe7ac',.35,.35,.29,.027,.095,.027)}
 if(style.accessory===5){const q=group(p,.52,.62,.17,0,0,-.32);C(b,q,'#e3b26d',0,.22,0,.025,.24,.025);star(b,q,'#ffdf76',0,.49,0,.14)}
}
export function petModel(b,x,y,z,yaw,pet,t,walk=0,happy=0){
 const a=clamp(pet.animal|0,0,4),col=PET_COLORS[a],pale=PET_PALE[a],dark=a===3?'#514b60':shade(col,.84),hop=Math.abs(Math.sin(t*10))*walk*.065+(happy?Math.abs(Math.sin(t*9))*.22:0),p=group(null,x,y+hop,z,yaw);
 shadow(b,x,z,.35,.28);S(b,p,col,0,.33,-.10,.29,.29,.43);S(b,p,pale,0,.34,.14,.23,.22,.19);
 for(const s of [-1,1])for(const d of [-1,1]){const q=group(p,s*.17,.19,d*.21-.08,0,Math.sin(t*9+s*d*PI/2)*walk*.48);S(b,q,a===3?dark:col,0,-.06,0,.11,.14,.105);S(b,q,pale,0,-.12,.04,.119,.07,.13)}
 const h=group(p,0,.66,.14,0,Math.sin(t*2)*.035,Math.sin(t*2.2)*.025);
 S(b,h,col,0,0,0,.34,.31,.30);
 for(const side of [-1,1]){
  if(a===0||a===4){K(b,h,dark,side*.23,.23,-.015,.14,.23,.12,0,0,-side*.27);K(b,h,a===0?'#f4b5b9':'#ffe5a3',side*.23,.26,.055,.086,.14,.06,0,0,-side*.27)}
  if(a===1){S(b,h,dark,side*.28,.01,-.055,.127,.25,.12,0,0,side*.4)}
  if(a===2){S(b,h,col,side*.16,.37,-.03,.105,.28,.09,0,0,-side*.16);S(b,h,'#f4b6ce',side*.16,.38,.045,.058,.21,.035,0,0,-side*.16)}
  if(a===3)S(b,h,dark,side*.24,.23,0,.13,.13,.11);
  if(a===3)S(b,h,dark,side*.128,-.01,.257,.14,.155,.067,0,0,-side*.25);
  eye(b,h,side*.125,.025,.264,(t%4.38<.11?.12:1),'#523d3a',.80);S(b,h,'#f6b9b2',side*.20,-.096,.248,.06,.028,.024);
 }
 S(b,h,pale,0,-.10,.25,.17,.115,.105);S(b,h,'#9c6170',0,-.058,.344,.053,.036,.026);smile(b,h,0,-.137,.33,.072);
 if(a===0||a===1){for(let i=0;i<4;i++)S(b,p,col,Math.sin(t*4+i*.4)*.09,.40+i*.085,-.46-i*.044,.075,.12,.075,0,0,Math.sin(t*3+i)*.24)}
 if(a===2||a===3)S(b,p,pale,0,.30,-.48,.14,.14,.14);
 if(a===4){for(let s of [-1,1]){S(b,p,shade(col,1.12),s*.28,.47,-.22,.25,.21,.055,0,0,-s*.55);S(b,p,'#d6f2b4',s*.31,.51,-.20,.13,.14,.04,0,0,-s*.55)}for(let i=0;i<3;i++)K(b,p,'#f6d888',0,.56-i*.055,-.30-i*.13,.065,.10,.065);S(b,p,col,0,.29,-.52,.125,.12,.28)}
 const st=pet.style??5;
 if(st===0||st===6||st===7)bow(b,h,st===6?'#bba2eb':st===7?'#90d9d0':'#f5a3cb',-.19,.24,.15,.105);
 if(st===1||st===8)crown(b,h,0,.33,.02,.19);
 if(st===2){S(b,h,'#8cb8e7',0,.24,.04,.25,.13,.23);S(b,h,'#80a9df',0,.19,.24,.23,.035,.17)}
 if(st===3)flower(b,h,.21,.22,.17,'#ed9fbf',.10);
 if(st===4){C(b,p,'#eba3b6',0,.46,.16,.24,.06,.23);B(b,p,'#eba3b6',.12,.32,.32,.09,.14,.036,0,0,-.25)}
 if(happy)for(let i=0;i<3;i++)star(b,p,'#ffe4a2',Math.sin(t*3+i*2)*.42,1.1+Math.sin(t*3+i)*.15,Math.cos(t*3+i*2)*.35,.065,t);
}
export function tree(b,x,z,s=1,kind=0){const p=group(null,x,0,z,0,0,0,s);shadow(b,x,z,.87*s,.65*s);C(b,p,'#b58d66',0,.69,0,.19,.71,.20);C(b,p,'#c8a177',.08,1.03,.06,.12,.49,.12,0,0,-.35);const colors=kind===1?['#efb6c9','#f4c8da','#db9cc2']:kind===2?['#86cb99','#95d9a7','#6db683']:['#70bc84','#96d398','#83c98c'];for(let i=0;i<5;i++){let a=i*TAU/5;S(b,p,colors[i%3],Math.cos(a)*.40,1.58+(i%2)*.16,Math.sin(a)*.37,.65,.66,.61)}S(b,p,colors[1],0,2.13,0,.68,.64,.66);if(kind===2)for(let i=0;i<5;i++){let a=i*TAU/5;S(b,p,'#f6a0a8',Math.cos(a)*.69,1.7,Math.sin(a)*.69,.12,.13,.12)}}
export function flowers(b,x,z,s=1,seed=0){const p=group(null,x,0,z,0,0,0,s),cols=['#ffb6d0','#f9d979','#b6a4ed','#f9e6e0','#93d9d5'];for(let i=0;i<4;i++){let a=i*2.4,xx=Math.cos(a)*.28,zz=Math.sin(a)*.28,h=.20+(i%2)*.15;C(b,p,'#75b879',xx,h/2,zz,.022,h/2,.022);S(b,p,'#83c78e',xx+.07,h*.4,zz,.10,.035,.06,0,0,.4);const q=group(p,xx,h,zz,a,Math.PI/2);flower(b,q,0,0,0,cols[(seed+i)%5],.12)}}
export function fence(b,p,x,y,z,color='#f9e6c7',yaw=0){let q=group(p,x,y,z,yaw);for(let i of [-1,0,1]){B(b,q,color,i*.41,.25,0,.055,.25,.055);K(b,q,color,i*.41,.54,0,.08,.09,.08)}for(let h of [.17,.38])B(b,q,color,0,h,0,.5,.04,.04)}
export function bench(b,p,x,y,z,col='#e6b181',yaw=0){const q=group(p,x,y,z,yaw);B(b,q,col,0,.42,0,.66,.08,.29);B(b,q,col,0,.74,-.23,.66,.20,.055);for(let s of [-1,1]){B(b,q,'#b9a58f',s*.47,.21,0,.06,.21,.21);B(b,q,col,s*.60,.60,0,.05,.06,.28)}}
export function lamp(b,p,x,y,z){const q=group(p,x,y,z);C(b,q,'#a898ba',0,.75,0,.045,.75,.045);C(b,q,'#a898ba',0,.03,0,.23,.04,.23);S(b,q,'#fff2b6',0,1.51,0,.18,.22,.18);K(b,q,'#987caa',0,1.77,0,.25,.15,.25);C(b,q,'#987caa',0,1.31,0,.20,.05,.20)}
export function cottage(b,x,z,opts={}){
 const s=opts.s||1,wall=opts.wall||'#fff0dc',roof=opts.roof||'#c59ce7',door=opts.door||'#a5c9ca',yaw=opts.yaw||0,p=group(null,x,0,z,yaw,0,0,s);shadow(b,x,z,2.2*s,1.9*s);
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
}
export const BUILD_ITEMS=[
 {id:'block',name:'Building block',icon:'🧱'},{id:'wall',name:'Wall',icon:'🪵'},{id:'roof',name:'Roof',icon:'🏠'},{id:'cottage',name:'Mini cottage',icon:'🏡'},{id:'fence',name:'Fence',icon:'🪧'},{id:'flower',name:'Flowers',icon:'🌷'},{id:'tree',name:'Tree',icon:'🌳'},{id:'bench',name:'Bench',icon:'🪑'},{id:'lamp',name:'Lantern',icon:'💡'},{id:'tile',name:'Path tile',icon:'🔶'},{id:'fountain',name:'Fountain',icon:'⛲',unlock:8},{id:'star',name:'Magic statue',icon:'⭐',unlock:15}
];
export const BUILD_COLORS=['#efb6ce','#b9a4e8','#9bd8cb','#f7d38e','#a3cce9','#f6e1c9'];
export function buildItem(b,item){const {type,x,z,y=0,rotation=0}=item,col=BUILD_COLORS[item.color]||BUILD_COLORS[0],p=group(null,x,y,z,rotation);
 if(type==='block')B(b,p,col,0,.46,0,.48,.46,.48);
 if(type==='wall'){B(b,p,col,0,.59,0,.48,.59,.14);B(b,p,shade(col,1.12),0,1.21,0,.50,.04,.17)}
 if(type==='roof')part(b,'roof',col,0,.52,0,.58,.52,.57,0,0,0,p);
 if(type==='cottage')cottage(b,x,z,{s:.44,wall:'#fff0dd',roof:col,yaw:rotation});
 if(type==='fence')fence(b,p,0,0,0,col);
 if(type==='flower')flowers(b,x,z,.95,item.color||0);
 if(type==='tree')tree(b,x,z,.65,item.color%3);
 if(type==='bench')bench(b,p,0,0,0,col);
 if(type==='lamp')lamp(b,p,0,0,0);
 if(type==='tile')B(b,p,col,0,.047,0,.485,.047,.485);
 if(type==='fountain'){C(b,p,col,0,.16,0,.49,.16,.49);C(b,p,'#80d1e3',0,.34,0,.40,.04,.40);C(b,p,col,0,.55,0,.12,.22,.12);S(b,p,'#b0eaf1',0,.82,0,.14,.20,.14)}
 if(type==='star'){C(b,p,col,0,.18,0,.37,.18,.37);star(b,p,'#f7d377',0,.83,0,.47,rotation)}
}
export const PORTALS=[
 {id:'sweet',name:'Candy shop',icon:'🍬',x:-9,z:-8,yaw:.45,roof:'#f3a0c2',wall:'#fff0dc'},
 {id:'art',name:'Art studio',icon:'🎨',x:-4,z:-12,yaw:.20,roof:'#a7a1eb',wall:'#fce8f5'},
 {id:'dragon',name:'Dragon garden',icon:'🐉',x:3,z:-12,yaw:-.18,roof:'#91c9a1',wall:'#f7edce'},
 {id:'race',name:'Racetrack',icon:'🏎️',x:9,z:-8,yaw:-.50,roof:'#92c9e9',wall:'#f0e5ff'},
 {id:'pet',name:'Pet shop',icon:'🐾',x:-11,z:1,yaw:1.25,roof:'#eeb5cf',wall:'#ffeddb'},
 {id:'dress',name:'Boutique',icon:'👗',x:11,z:1,yaw:-1.25,roof:'#b597dd',wall:'#ffe5f1'},
 {id:'bakery',name:'Bakery',icon:'🧁',x:-7,z:10,yaw:2.70,roof:'#f4ce87',wall:'#fff0d8'},
 {id:'ocean',name:'Ocean adventure',icon:'🐠',x:7,z:10,yaw:-2.70,roof:'#8dcfce',wall:'#e8f7f1'}
].map(p=>({...p,tx:p.x+Math.sin(p.yaw)*2.25,tz:p.z+Math.cos(p.yaw)*2.25}));
export const LOCATIONS=[
 {id:'village',name:'Wonder Village',icon:'🏘️',x:0,z:3,color:'#f8d1a6'},
 {id:'home',name:'My home',icon:'🏡',x:-22,z:10,color:'#ddb5e8'},
 {id:'garden',name:'Sunny garden',icon:'🌻',x:-22,z:-12,color:'#f7d487'},
 {id:'pond',name:'Sparkle pond',icon:'🎣',x:21,z:-7,color:'#a6dce8'},
 {id:'forest',name:'Magic woods',icon:'🌳',x:0,z:-25,color:'#a9d9ae'},
 {id:'play',name:'Rainbow playground',icon:'🌈',x:23,z:12,color:'#b8a3e8'}
];
export const GARDEN=[{x:-26,z:-14},{x:-22,z:-14},{x:-18,z:-14}];
export const HOME={minX:-29,maxX:-16,minZ:12,maxZ:24};
export const POND={x:23,z:-12,rx:6,rz:4.7};
export const TREASURES=[[-2,0],[4,-5],[-10,-3],[12,5],[-18,6],[-24,25],[-27,-10],[-17,-19],[18,-6],[29,-16],[24,8],[29,20],[-6,-25],[7,-26],[0,-32],[12,-27],[-12,22],[10,25]];
export function buildWorld(){
 const b=batch(),colliders=[];const add=(x,z,r)=>colliders.push({x,z,r});let seed=221;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 // Rich watercolor-like pastel grass, with a wide navigable, gently curved plaza.
 part(b,'ground',palettes.grass,0,-.14,0,38,.14,38);
 for(let i=0;i<34;i++){const x=rand()*66-33,z=rand()*66-33;D(b,null,i%2?'#a6dba1':'#93d099',x,.006,z,1.3+rand()*2.7,.7+rand()*1.8)}
 const path=(x1,z1,x2,z2,w=1.4)=>{const dx=x2-x1,dz=z2-z1,l=Math.hypot(dx,dz);part(b,'ground',palettes.path,(x1+x2)/2,.009,(z1+z2)/2,w,.014,l/2,Math.atan2(dx,dz));D(b,null,palettes.path,x1,.026,z1,w);D(b,null,palettes.path,x2,.026,z2,w)};
 D(b,null,'#f5d9b1',0,.025,0,7.3);for(let i=0;i<24;i++){const a=i*TAU/24;D(b,null,'#edd1a5',Math.cos(a)*6.68,.038,Math.sin(a)*6.68,.26)}
 for(const p of PORTALS){path(0,0,p.tx,p.tz,1.06);cottage(b,p.x,p.z,{roof:p.roof,wall:p.wall,yaw:p.yaw,emblem:p.roof});add(p.x,p.z,1.9)}
 for(const [x,z] of [[-22,9],[-22,-12],[21,-7],[0,-25],[23,12],[0,24]])path(0,0,x,z,1.3);
 // Central fountain, colorful paving, picnic benches and ornate lampposts.
 C(b,null,'#d8bdaf',0,.19,0,1.55,.19,1.55);C(b,null,'#8ed2e5',0,.41,0,1.34,.045,1.34);C(b,null,'#ead3bf',0,.66,0,.29,.45,.29);C(b,null,'#ead3bf',0,1.12,0,.62,.12,.62);S(b,null,'#b4ebf2',0,1.28,0,.29,.16,.29);add(0,0,1.55);
 for(let i=0;i<4;i++){const a=i*TAU/4+.55,x=Math.cos(a)*5.5,z=Math.sin(a)*5.5;lamp(b,null,x,0,z);bench(b,null,x+Math.cos(a+.7)*1.2,0,z+Math.sin(a+.7)*1.2,'#ddb58d',-a);flowers(b,x-.4,z+.5,1, i)}
 // Home plot with a ready-made cottage and protected, free-build grid.
 part(b,'ground','#c3dca5',-22.5,.016,18,7,.018,6.5);cottage(b,-23,24.7,{roof:'#d3a7e8',s:1.20});add(-23,24.7,2.2);
 for(let x=-29;x<=-16;x++)for(const z of [11.6,24.2])if(!(z<12&&x>=-24&&x<=-21))fence(b,null,x,0,z,'#f9e7cb');
 for(let z=12;z<=24;z++)for(const x of [-29.5,-15.5])fence(b,null,x,0,z,'#f9e7cb',PI/2);
 path(-22,8,-22,15,.8);
 // Garden cottage, tilled soil and three plots.
 cottage(b,-26,-21,{roof:'#e9c778',s:.85,yaw:.25});add(-26,-21,1.65);
 for(const q of GARDEN){B(b,null,'#cfa77e',q.x,.13,q.z,1.7,.13,1.42);B(b,null,'#a87f5b',q.x,.27,q.z,1.52,.035,1.24);for(const dx of [-1.48,1.48])B(b,null,'#e2bb8c',q.x+dx,.37,q.z,.065,.11,1.38);for(const dz of [-1.35,1.35])B(b,null,'#e2bb8c',q.x,.37,q.z+dz,1.62,.11,.07)}
 for(let i=0;i<5;i++)flowers(b,-27+i*2.25,-16.5,1,i);
 // Lake with sandy bank, floating stepping lily pads and a timber fishing dock.
 D(b,null,'#f5deae',POND.x,.026,POND.z,POND.rx+.65,POND.rz+.65);D(b,null,'#80cadf',POND.x,.035,POND.z,POND.rx,POND.rz);D(b,null,'#a3e2e8',POND.x-.6,.038,POND.z+.6,POND.rx*.84,POND.rz*.80);
 for(let i=0;i<7;i++){let x=POND.x+Math.cos(i*2.4)*3.7,z=POND.z+Math.sin(i*2.4)*2.6;D(b,null,'#81c69d',x,.055,z,.42,.32);if(i%2===0)S(b,null,'#f4b3d0',x,.12,z,.15,.10,.15)}
 for(let i=0;i<9;i++)B(b,null,'#d5ac80',21,.15,-7.5-i*.32,.72,.12,.15);for(let side of [-1,1])for(let i=0;i<3;i++)C(b,null,'#bb8f63',21+side*.77,.26,-8.2-i*.95,.07,.26,.07);
 bench(b,null,26,0,-6,'#e9b997',.4);lamp(b,null,19,0,-6);
 // Playground: rainbow arch, trampoline, seesaw and bright playhouse.
 const arch=group(null,24,0,12);for(let band=0;band<5;band++){const col=['#efa6ba','#f9c98a','#f7e6a5','#9ad5ba','#b0b5e9'][band],r=1.95-band*.21;for(let i=0;i<=20;i++){let a=i*PI/20;S(b,arch,col,Math.cos(a)*r,Math.sin(a)*r+1.12,0,.145,.145,.21)}}
 for(let side of [-1,1])S(b,arch,'#fff7ed',side*1.90,.59,0,.52,.63,.45);
 C(b,null,'#a797d6',25,.21,16,1.32,.21,1.32);C(b,null,'#6c9dc0',25,.44,16,1.13,.044,1.13);for(let i=0;i<8;i++){let a=i*TAU/8;S(b,null,'#d6c2ed',25+Math.cos(a)*1.22,.43,16+Math.sin(a)*1.22,.15,.075,.15)}
 C(b,null,'#b3a1dc',20,.45,15,.22,.45,.22);B(b,null,'#efbc8b',20,.83,15,1.45,.08,.21,0,0,.18);for(let s of [-1,1])S(b,null,'#f2acd0',20+s*1.17,.90+s*.2,15,.29,.09,.24);
 cottage(b,29,16,{s:.75,roof:'#eac692',wall:'#f9e3e7',yaw:-.7});add(29,16,1.45);
 // Magical woodland and scenic hills. Clear paths and all landmark names remain accessible.
 for(let i=0;i<45;i++){let x=rand()*68-34,z=rand()*68-34;if(Math.hypot(x,z)<17||x<-15&&z>6&&z<27||x<-15&&z<-9&&z>-23||x>15&&z>-19&&z<22||Math.abs(x)<2&&z<-17)continue;tree(b,x,z,.75+rand()*.7,i%4===0?1:i%3===0?2:0);add(x,z,.35)}
 for(let i=0;i<18;i++){let a=i*TAU/18,x=Math.cos(a)*39,z=Math.sin(a)*39;S(b,null,i%2?'#9fd2b4':'#87c8af',x,-1,z,5.5+rand()*5,3+rand()*4,5+rand()*3)}
 for(let i=0;i<64;i++){let x=rand()*66-33,z=rand()*66-33;if(Math.hypot(x,z)<8||x<-15&&z>=11&&z<=25||x>16&&z<-5&&z>-18)continue;flowers(b,x,z,.70+rand()*.45,i)}
 // Hillside rocks, toadstools and magical woodland lanterns.
 for(let i=0;i<9;i++){let x=-12+i*3,z=-28-Math.sin(i*1.9)*3;S(b,null,'#b7c1b7',x,.19,z,.52,.30,.41);C(b,null,'#f2d9bc',x+.65,.21,z+.2,.08,.21,.08);S(b,null,i%2?'#eaaccf':'#edb18e',x+.65,.43,z+.2,.23,.13,.23)}
 for(let i=0;i<8;i++){let a=i*TAU/8;S(b,null,'#f4f2ed',Math.cos(a)*32,9+Math.sin(i)*1.5,Math.sin(a)*32,2.9,.70,1.25);S(b,null,'#fff7f1',Math.cos(a)*32+1.5,9.25+Math.sin(i)*1.5,Math.sin(a)*32,.12+2,.86,1.40)}
 return {b,colliders};
}
export function dynamicWorld(b,state,t,fish,particles){
 // Garden progression is visible even when no menu is open.
 GARDEN.forEach((q,i)=>{const stage=state.crops[i]||0;if(stage)for(let j=0;j<6;j++){const x=q.x+(j%3-1)*.92,z=q.z+(j<3?-.55:.55);C(b,null,'#6ebd75',x,.36+stage*.06,z,.035,.13+stage*.07,.035);S(b,null,'#87c984',x-.09,.49+stage*.12,z,.15,.05,.09,0,0,.5);S(b,null,'#8dd391',x+.10,.48+stage*.12,z,.15,.055,.09,0,0,-.5);if(stage>=2){S(b,null,'#efaa68',x,.38,z,.13,.18,.12);S(b,null,'#f8b4ca',x,.64,z,.09,.08,.09)}if(stage===3)flower(b,null,x,.68,z,'#f3bf76',.16)}});
 for(let i=0;i<TREASURES.length;i++){if(state.found.includes(i))continue;const [x,z]=TREASURES[i],y=.65+Math.sin(t*2.6+i)*.13;shadow(b,x,z,.30,.23);star(b,null,'#ffdd71',x,y,z,.32,t*1.8+i);S(b,null,'#fff2b1',x,y+.42,z,.045,.045,.045)}
 // Little fountain droplets, pond ripples and floating butterflies.
 for(let i=0;i<6;i++){const a=i*TAU/6,r=.40+.08*Math.sin(t*4+i);S(b,null,'#b0e6ee',Math.cos(a)*r,1.28+Math.abs(Math.sin(t*3+i))*.40,Math.sin(a)*r,.052,.085,.052)}
 for(let i=0;i<5;i++){const a=t*.27+i*2.2,x=20+Math.sin(a)*2.7,z=-12+Math.cos(a)*2.3;S(b,null,'#c2ecf0',x,.065,z,.20,.015,.065)}
 for(let i=0;i<6;i++){const x=Math.sin(t*.58+i*2)*5-19,z=Math.cos(t*.48+i*1.9)*5-12,y=.85+Math.sin(t*2+i)*.20;const q=group(null,x,y,z,t*.8+i);for(let s of [-1,1])S(b,q,i%2?'#e8a9cb':'#f4d990',s*.115,0,0,.13,.055,.10,0,0,s*Math.sin(t*12)*.6);S(b,q,'#a9869d',0,0,0,.035,.055,.10)}
 if(fish.stage){const bob=fish.stage===2?.18+Math.sin(t*15)*.10:.12+Math.sin(t*3)*.04;C(b,null,'#fff2d5',21,bob,-10.7,.10,.10,.10);S(b,null,'#f5a0a9',21,bob+.095,-10.7,.11,.09,.11)}
 for(const a of particles)star(b,null,a.col,a.x,a.y,a.z,a.size,a.spin+t*2);
}

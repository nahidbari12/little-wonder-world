import {INGREDIENTS,RECIPES,MIX_TARGET,BAKE_MS,BITES,servingCount,totalBites,batterVisible,LINER_COLORS,FROST_COLORS,FROST_NAMES,TOPPINGS,freshBake,bakeStep,restoreBake} from './bakery-flow.js?v=96';
import {projectTopping,biteRegions} from './bakery-surfaces.js?v=96';
import {drawPancake3D} from './bakery-pancake.js?v=96';
const W=900,H=500,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
const labels={choose:'Choose a treat',add:'Add the ingredients',mix:'Mix the batter',prepare:'Pick two cupcake liners',pour:'Fill each mold',load:'Put the tray in the oven',oven:'Close the oven and bake',baking:'Watch your treats rise',ready:'Take out your treats',decorate:'Decorate your treats',feed:'Share with Princess Pippa',served:'Wonderful baking!',flip:'Flip the pancakes',freeze:'Chill the ice cream',scoopIce:'Scoop into the cones',assemble:'Stack your cake'};
const instructions={choose:'Choose what you would like to bake.',add:'Tap or drag each ingredient into the bowl.',mix:'Swirl your finger around the bowl to stir.',prepare:'Choose a liner color, then tap each empty mold.',pour:'Drag the spoon from the bowl to a mold, or tap a mold.',load:'Tap the tray or slide it into the oven.',oven:'Tap the oven door to begin baking.',baking:'Watch the batter turn golden.',ready:'Open the oven and take out the tray.',decorate:'Choose frosting or toppings, then decorate either treat.',feed:'Tap a treat or drag it to Pippa for a little bite.',served:'Pippa loved your treats. They are saved in your recipe book!',flip:'Tap or swipe up on each pancake to flip it.',freeze:'Tap the freezer to chill your ice cream.',scoopIce:'Drag the scoop to each cone, or tap a cone.',assemble:'Tap the top tier or drag it onto the cake.'};
const steps=['Recipe','Ingredients','Mix','Tray','Oven','Decorate','Share'];
const stepIndex={choose:0,add:1,mix:2,prepare:3,pour:3,load:4,oven:4,baking:4,ready:4,decorate:5,feed:6,served:6,flip:4,freeze:4,scoopIce:4,assemble:4};
export function mountBakery(p,services){
 const {get,put,reward,sound,speak,studioArt,artReady,studioPainter,drawAtlas,paintBackdrop,exit=()=>{}}=services;
 const scene=studioArt('bakery-scene'),ingredients=studioArt('bakery-ingredients'),fairy=studioArt('bakery-fairy'),art=studioArt('bakery-workshop-atlas'),desserts=studioArt('bakery-desserts-atlas'),detailArt=studioArt('bakery-detail-atlas'),cookingArt=studioArt('bakery-cooking-atlas'),mixArt=studioArt('bakery-mix-atlas'),cookware=studioArt('bakery-cookware-atlas'),pastries=studioArt('bakery-sprites'),tintCache=new Map();
 let s=freshBake(),alive=true,raf=0,last=performance.now(),angle=0,stirTravel=0,selectedLiner=0,frostColor=0,style='swirl',tool=-1,active=0,drag=null,pending=null,parts=[],recipeModal=null,ghost=null,tipUntil=0,auto=null,view={scale:1,x:0,y:0,w:W,h:H},orientationLocked=false;
 let served=Number(get('bakery-served',0))||0,book=get('bakery-recipes',[]);if(!Array.isArray(book))book=[];
 p.classList.add('bakery-workshop');document.body.classList.add('bakery-active');
 try{const lock=screen.orientation?.lock?.('landscape');lock?.then(()=>{if(alive)orientationLocked=true;else screen.orientation?.unlock?.()}).catch(()=>{})}catch{}
 p.innerHTML='<div class="bk-shell"><div class="bk-top"><button id="bkBack" class="bk-circle" aria-label="Leave bakery">‹</button><div class="bk-heading"><h2 id="bkTitle"></h2><p id="bkHint" role="status" aria-live="polite"></p></div><div class="bk-book"><button id="bkBook" type="button">📖 <b id="bkServed"></b></button><button id="bkNew" type="button" aria-label="Start a new recipe" class="bk-circle">↺</button></div></div><div id="bkSteps" class="bk-steps" aria-label="Recipe progress"></div><div class="bk-stage"><canvas width="900" height="500" aria-label="Interactive bakery worktop"></canvas><div id="bkMeter" class="bk-meter" hidden><div><i></i></div><span></span></div></div><div class="bk-tools"><div id="bkChoices" class="bk-choices"></div><button type="button" id="bkAction" class="bk-action"></button></div></div>';
 const $=id=>p.querySelector('#'+id),cv=p.querySelector('canvas');let {c,gradient,ellipse,rounded,shape,line,star,text}=studioPainter(cv);const biteCache=new Map();
 const stage=()=>s.stage,required=()=>RECIPES[s.type].ingredients;
 const shell=p.querySelector('.bk-shell');
 $('bkBack').onclick=exit;
 function nextSoon(event,delay=430){auto={event,from:stage(),at:performance.now()+delay}}
 function chooseRecipe(i){go('choose',i);go('start');sound('pop')}
 function tryAuto(){if(auto&&stage()===auto.from&&!pending&&performance.now()>=auto.at){const a=auto;auto=null;go(a.event)}else if(auto&&stage()!==auto.from)auto=null}

 const instruction=()=>s.type===5&&stage()==='pour'?'Spoon the creamy mixture into both tubs.':s.type===5&&stage()==='baking'?'Watch the ice cream chill!':s.type===5&&stage()==='ready'?'Tap the freezer to take out your ice cream.':s.type===4&&stage()==='pour'?'Spoon batter into both pans.':instructions[stage()];
 const hint=x=>{$('bkHint').textContent=x;tipUntil=performance.now()+2600};
 const go=(event,value)=>{const old=s.stage,n=bakeStep(s,event,value);if(n===s)return false;s=n;if(old!==s.stage){auto=null;drag=null;hint(instruction());if(s.stage==='ready'){sound('bake');burst(465,230,18);speak(s.type===5?'Your ice cream is chilled!':'Ding! Your treats are ready.')}if(s.stage==='mix')speak('Let’s stir the batter!');if(s.stage==='feed')speak('May I try your delicious treats?')}render();return true};
 function tile(label,icon,attr,sel=false,disabled=false,extra=''){return '<button type="button" class="bk-tile'+(sel?' selected':'')+'" '+attr+(disabled?' disabled':'')+'>'+extra+'<span class="bk-tile-icon">'+icon+'</span><small>'+label+'</small></button>'}
 function colorTile(color,label,attr,sel){return '<button type="button" class="bk-tile bk-swatch'+(sel?' selected':'')+'" '+attr+' aria-label="'+label+'"><span style="--swatch:'+color+'"></span><small>'+label+'</small></button>'}
 function render(){
  if(shell)shell.dataset.stage=stage();
  $('bkTitle').textContent=s.type===5&&stage()==='baking'?'Chilling the ice cream':s.type===5&&stage()==='ready'?'Your ice cream is ready!':s.type===5&&stage()==='pour'?'Fill the ice cream tubs':stage()==='pour'?['Fill the cupcake liners','Add cookie dough','Fill the donut molds','Fill the cake tins','Fill the pans','Fill the ice cream tubs','Fill the brownie pans','Fill the tart tins'][s.type]:labels[stage()];$('bkServed').textContent=served;
  $('bkSteps').innerHTML=steps.map((v,i)=>'<i aria-label="'+v+'" class="'+(i===stepIndex[stage()]?'now':i<stepIndex[stage()]?'done':'')+'"></i>').join('');
  let html='',action='',disabled=!!pending;
  switch(stage()){
   case 'choose':html=RECIPES.map((q,i)=>tile(q.name,q.icon,'data-recipe="'+i+'"',s.type===i)).join('');action='Start baking ›';break;
   case 'add':html=required().map(i=>tile(INGREDIENTS[i].name,s.added.includes(i)?'✓':INGREDIENTS[i].icon,'data-ingredient="'+i+'"',false,s.added.includes(i)||!!pending,(i<6&&artReady(ingredients)&&!s.added.includes(i)?'<span class="bk-ingredient-art" style="--ix:'+((i%3)*50)+'%;--iy:'+((i/3|0)*100)+'%"></span>':''))).join('');action='Mix batter ›';disabled||=s.added.length!==required().length;break;
   case 'mix':html=tile('Stir','🥄','data-stir')+'<span class="bk-note">Make it nice and smooth!</span>';action='Batter ready ›';disabled||=s.mix<MIX_TARGET;break;
   case 'prepare':html=LINER_COLORS.map((q,i)=>colorTile(q,['Rose','Lavender','Mint','Honey','Sky','Lilac'][i],'data-liner="'+i+'"',selectedLiner===i)).join('');action='Fill molds ›';disabled||=s.liners.some(v=>v<0);break;
   case 'pour':html=tile('Scoop batter','🥄','data-fill')+'<span class="bk-note">'+s.filled.filter(Boolean).length+' of 2 molds filled</span>';action='Ready for oven ›';disabled||=s.filled.some(v=>!v);break;
   case 'load':html=tile('Move tray','🧤','data-load')+'<span class="bk-note">Slide the tray into the oven.</span>';action='Put tray in';break;
   case 'oven':html=tile('Start oven','⌛','data-oven')+'<span class="bk-note">The tray is safely inside.</span>';action='Close & bake';break;
   case 'baking':html='<span class="bk-note">Your treats are rising!</span>';action='Baking…';disabled=true;break;
   case 'ready':html=tile('Take out tray','🧤','data-out')+'<span class="bk-note">Ding! They are golden and ready.</span>';action='Take out tray ›';break;
   case 'freeze':case 'flip':case 'assemble':case 'scoopIce':break;
   case 'decorate':html='<div class="bk-deco-switch"><button data-mode="frost" class="'+(tool<0?'selected':'')+'">Frosting</button><button data-mode="top" class="'+(tool>=0?'selected':'')+'">Toppings</button><button data-undo>↶ Undo</button></div><div class="bk-deco-row">'+(tool<0?FROST_COLORS.map((q,i)=>colorTile(q,FROST_NAMES[i],'data-frost="'+i+'"',i===frostColor)).join('')+tile(style==='swirl'?'Swirl':'Glaze',style==='swirl'?'🌀':'💧','data-style'):TOPPINGS.map(([i,n],j)=>{const a=[2,4,3,5,6,7,8,-1][j];return tile(n,i,'data-top="'+j+'"',tool===j,false,a>=0&&artReady(detailArt)?'<span class="bk-topping-art" style="--ix:'+(a%3*50)+'%;--iy:'+(Math.floor(a/3)*50)+'%"></span>':'')}).join(''))+'</div>';action='✓ Share';break;
   case 'feed':html=tile('Give a bite','💗','data-bite')+'<span class="bk-note">'+s.bites+' of '+BITES+' bites</span>';action='Give a bite';break;
   case 'served':html='<span class="bk-note">⭐ Your recipe is saved!</span>';action='Bake another ›';break;
  }
  $('bkChoices').innerHTML=html;$('bkAction').textContent=action;$('bkAction').disabled=disabled;updateMeter(performance.now());
  p.querySelectorAll('[data-recipe]').forEach(b=>b.onclick=()=>chooseRecipe(+b.dataset.recipe));
  p.querySelectorAll('[data-ingredient]').forEach(bindIngredient);
  p.querySelectorAll('[data-liner]').forEach(b=>bindTool(b,()=>{selectedLiner=+b.dataset.liner},q=>placeLiner(q),()=>{selectedLiner=+b.dataset.liner;render();hint('Tap an empty mold to place your liner.');sound('pop')}));
  p.querySelectorAll('[data-frost]').forEach(b=>bindTool(b,()=>{frostColor=+b.dataset.frost;tool=-1},q=>decorate(q)));
  p.querySelectorAll('[data-top]').forEach(b=>bindTool(b,()=>{tool=+b.dataset.top},q=>decorate(q)));
  p.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{tool=b.dataset.mode==='frost'?-1:0;render()});
  for(const [key,fn] of Object.entries({stir,fill:()=>fill(s.filled.findIndex(v=>!v)),load:()=>load(),oven:()=>startOven(),out:()=>takeOut(),bite:()=>bite(),style:()=>{style=style==='swirl'?'glaze':'swirl';render()},undo:()=>{go('undo',active);sound('pop')}})){const b=p.querySelector('[data-'+key+']');if(b)b.onclick=fn}
 }
 function portrait(){return !!globalThis.matchMedia?.('(orientation: portrait)').matches}
 function point(e){const r=cv.getBoundingClientRect(),rotated=portrait();const px=rotated?(e.clientY-r.top)*view.w/r.height:(e.clientX-r.left)*view.w/r.width,py=rotated?(r.right-e.clientX)*view.h/r.width:(e.clientY-r.top)*view.h/r.height;return{x:(px-view.x)/view.scale,y:(py-view.y)/view.scale}}
 function fit(){const w=cv.clientWidth||W,h=cv.clientHeight||H,dpr=Math.min(globalThis.devicePixelRatio||1,1.75,Math.sqrt(1450000/(w*h)));const ww=Math.max(1,Math.round(w*dpr)),hh=Math.max(1,Math.round(h*dpr));if(cv.width!==ww||cv.height!==hh){cv.width=ww;cv.height=hh}const scale=Math.min(ww/W,hh/H);view={w:ww,h:hh,scale,x:(ww-W*scale)/2,y:(hh-H*scale)/2}}

 function clearGhost(){ghost?.remove();ghost=null;cv.classList.remove('bk-drop')}
 function bindTool(b,select,drop,click){
  let start=null,moving=false;b.onclick=()=>{if(!moving){if(click)click();else{select();render();sound('pop')}}moving=false};
  b.onpointerdown=e=>{start={x:e.clientX,y:e.clientY};moving=false;b.setPointerCapture(e.pointerId)};
  b.onpointermove=e=>{if(!start||Math.hypot(e.clientX-start.x,e.clientY-start.y)<8&&!moving)return;if(!moving){moving=true;select();ghost=b.cloneNode(true);ghost.className='bk-ghost';document.body.append(ghost);cv.classList.add('bk-drop')}ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px'};
  b.onpointerup=e=>{if(!start)return;start=null;if(moving){const q=point(e);clearGhost();if(q.x>=0&&q.x<=W&&q.y>=0&&q.y<=H)drop(q);render()}};
  b.onpointercancel=()=>{start=null;moving=false;clearGhost()};
 }
 function bindIngredient(b){bindTool(b,()=>{},q=>{if(Math.hypot((q.x-450)/190,(q.y-305)/130)<1.2)add(+b.dataset.ingredient);else hint('Drop the ingredient into the mixing bowl!')},()=>add(+b.dataset.ingredient))}
 // Motion is serialized so ingredients and tray contents cannot be counted twice.
 function animate(kind,value,duration,onDone){if(pending)return false;pending={kind,value,start:performance.now(),duration,onDone};render();return true}
 function finishAnimation(t){if(pending&&t-pending.start>=pending.duration){const a=pending;pending=null;a.onDone();render()}}
 function add(i){if(stage()!=='add'||s.added.includes(i)||pending)return;animate('ingredient',i,i===1?1100:900,()=>{go('add',i);sound('pop');hint(s.added.length===required().length?'All ingredients are in! Time to stir.':INGREDIENTS[i].name+' added!');speak(INGREDIENTS[i].name);if(s.added.length===required().length)nextSoon('mixStart',650)})}
 function stir(){if(stage()!=='mix'||s.mix>=MIX_TARGET)return;angle+=.8;go('stir');sound('bubble');if(s.mix===MIX_TARGET){hint('Perfect! Smooth and creamy.');nextSoon('mixDone',650)}}
 function fill(i){if(stage()!=='pour'||i<0||s.filled[i]||pending)return;animate('scoop',i,850,()=>{go('fill',i);sound('bubble');if(s.filled.every(Boolean))nextSoon('pourDone',570)})}
 function load(){if(stage()!=='load'||pending)return;animate('load',0,750,()=>{go('load');sound('pop')})}
 function startOven(){if(stage()!=='oven'||pending)return;animate('door',0,480,()=>{go('bake',performance.now());sound('bake')})}
 function takeOut(){if(stage()!=='ready'||pending)return;animate('out',0,820,()=>{go('takeOut');sound('pop');burst(450,260,15)})}
 function bite(slot=s.biteCounts.findIndex((n,i)=>i<servingCount(s.type)&&n<BITES)){if(stage()!=='feed'||pending||slot<0||slot>=servingCount(s.type)||s.biteCounts[slot]>=BITES)return;animate('bite',slot,1250,()=>{go('bite',slot);sound('pop');if(stage()==='served'){served++;put('bakery-served',served);book=[{type:s.type,liners:s.liners,treats:s.treats,id:Date.now()},...book].slice(0,20);put('bakery-recipes',book);reward(1);speak('Yummy! Thank you, little baker!')}})}
 function decorate(q){if(stage()!=='decorate'||pending)return;const i=s.type===3?0:q.x<450?0:1,x=(q.x-(s.type===3?450:i?650:250))/.95,y=(q.y-330)/.95;if(tool<0&&!hitTreat(s.type,x,y))return;active=i;
  if(tool<0){const color=frostColor,kind=style;animate('frost',{slot:i,color,style:kind},600,()=>{if(go('frost',{slot:i,color,style:kind})){sound('sprinkle');burst(q.x,q.y,8)}})}
  else{const pos=projectTopping(s.type,x,y,s.treats[i].frost>=0);if(!pos)return;const hit=go('top',{slot:i,tool,...pos,color:Math.floor(Math.random()*6),r:(Math.random()-.5)*.9});if(hit){sound('sprinkle');burst(q.x,q.y,3)}}
 }
 function hitTreat(type,x,y){if(type===0||type===3||type===5)return Math.abs(x)<115&&y>-198&&y<92;if(type>=4)return Math.abs(x)<124&&y>-125&&y<95;const d=Math.hypot(x,y+12);return d<126}
 function slotAt(q){return q.x<670?0:1}
 function placeLiner(q){if(stage()!=='prepare'||q.x<240||q.x>660||q.y<160||q.y>445)return;go('liner',{slot:q.x<450?0:1,color:selectedLiner});sound('pop');if(s.liners.every(v=>v>=0))nextSoon('linersDone',550)}

 function restart(){biteCache.clear();auto=null;pending=null;drag=null;clearGhost();s=freshBake();active=0;tool=-1;angle=stirTravel=0;parts=[];hint(instructions.choose);render()}
 $('bkNew').onclick=restart;
 $('bkAction').onclick=()=>{if(pending)return;switch(stage()){
 case 'choose':go('start');break;case 'add':go('mixStart');break;case 'mix':go('mixDone');break;case 'prepare':go('linersDone');break;case 'pour':go('pourDone');break;case 'load':load();break;case 'oven':startOven();break;case 'ready':takeOut();break;case 'decorate':go('offer',active);break;case 'feed':bite();break;case 'served':restart();break}};
 $('bkBook').onclick=()=>{if(recipeModal)return;const m=recipeModal=document.createElement('div');m.className='modal bk-dialog';m.innerHTML='<div class="modal-card"><h2>My treats</h2><p>'+(book.length?'Choose a batch to decorate again.':'Your baked treats will appear here.')+'</p><div class="bk-recipe-book">'+book.map((r,i)=>'<button class="bk-tile" data-saved="'+i+'"><span class="bk-tile-icon">'+(RECIPES[r.type]?.icon||'🧁')+'</span><small>'+(RECIPES[r.type]?.name||'Treats')+'</small></button>').join('')+'</div><button class="primary" data-close>Done</button></div>';p.append(m);m.querySelector('[data-close]').onclick=()=>{m.remove();recipeModal=null};m.querySelectorAll('[data-saved]').forEach(b=>b.onclick=()=>{pending=null;drag=null;s=restoreBake(book[+b.dataset.saved]);tool=-1;hint(instructions.decorate);m.remove();recipeModal=null;render()})};
 function updateMeter(t){let value=0,label='';switch(stage()){case 'add':value=s.added.length/required().length;label=s.added.length+' / '+required().length+' added';break;case 'mix':value=s.mix/MIX_TARGET;label='Batter '+Math.round(value*100)+'%';break;case 'prepare':value=s.liners.filter(v=>v>=0).length/2;label=s.liners.filter(v=>v>=0).length+' / 2 liners';break;case 'pour':value=s.filled.filter(Boolean).length/2;label=s.filled.filter(Boolean).length+' / 2 filled';break;case 'baking':value=clamp((t-s.bakeAt)/BAKE_MS);label=Math.max(1,Math.ceil((BAKE_MS-(t-s.bakeAt))/1000))+' seconds';break;case 'feed':value=s.bites/totalBites(s.type);label=s.bites+' / '+totalBites(s.type)+' bites';break}const m=$('bkMeter');m.hidden=!label;m.querySelector('i').style.width=(value*100)+'%';m.querySelector('span').textContent=label}
 cv.onpointerdown=e=>{if(pending)return;const q=point(e);cv.setPointerCapture(e.pointerId);drag={start:q,last:q,kind:stage(),angle:Math.atan2(q.y-305,q.x-450),travel:0};if(stage()==='decorate')decorate(q);if(stage()==='mix'&&Math.hypot((q.x-450)/210,(q.y-305)/150)<1.2)stir()};
 cv.onpointermove=e=>{if(!drag||pending)return;const q=point(e),d=Math.hypot(q.x-drag.last.x,q.y-drag.last.y);if(stage()==='mix'&&Math.hypot((q.x-450)/205,(q.y-305)/145)<1.2){let a=Math.atan2(q.y-305,q.x-450),delta=Math.atan2(Math.sin(a-drag.angle),Math.cos(a-drag.angle));angle+=delta;drag.angle=a;stirTravel+=Math.abs(delta)*.8+d/220;if(stirTravel>.70){stirTravel=0;stir()}}else if(stage()==='decorate'&&tool>=0&&d>26)decorate(q);if(d>7){drag.travel+=d;drag.last=q}};
 cv.onpointerup=e=>{if(!drag)return;const q=point(e),a=drag;drag=null;if(pending)return;switch(stage()){
 case 'choose':if(q.y>66&&q.y<480&&q.x>30&&q.x<870){const i=Math.floor((q.x-30)/210)+(q.y>=275?4:0);if(RECIPES[i])chooseRecipe(i)}break;
 case 'prepare':placeLiner(q);break;
 case 'pour':if(q.x>480&&q.x<870&&q.y>165&&q.y<465)fill(slotAt(q));else if(q.x>80&&q.x<440&&q.y>145&&q.y<425&&Math.hypot(q.x-a.start.x,q.y-a.start.y)<25)fill(s.filled.findIndex(v=>!v));break;
 case 'load':if(q.x>470&&q.y>105&&q.y<440||Math.hypot(q.x-a.start.x,q.y-a.start.y)<18&&q.x<440)load();break;
 case 'oven':if(q.x>230&&q.x<660&&q.y>95&&q.y<440)startOven();break;
 case 'flip':if(q.y>150&&q.y<470){const i=(a.start.x<450?0:1);if(!s.flipped[i])animate('flip',i,950,()=>{go('flip',i);sound('pop');burst(i?650:250,250,12)})}break;
 case 'freeze':if(q.y>100&&q.y<460){go('freeze',performance.now());sound('pop')}break;
 case 'scoopIce':if(q.x>450&&q.y>125&&q.y<465){const i=q.x<665?0:1;if(!s.scooped[i])animate('ice',i,740,()=>{go('scoopIce',i);sound('pop')})}break;
 case 'assemble':if(q.y>120&&q.y<465&&(q.x>420||q.x>130&&q.x<400)){animate('stack',0,750,()=>{go('assemble');sound('pop');burst(450,200,16)})}break;
 case 'ready':if(q.x>230&&q.x<660&&q.y>95&&q.y<440)takeOut();break;
 case 'feed':{if(q.x>260&&q.x<640&&q.y>100&&q.y<485)bite(0)}break;case 'served':break;
 }};
 cv.onpointercancel=()=>{drag=null};
 function burst(x,y,n){for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()-.5)*130,vy:-25-Math.random()*97,age:0,life:.55+Math.random()*.45,color:FROST_COLORS[i%6]})}
 function backdrop(){
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,view.w,view.h);
  if(!paintBackdrop(c,scene,view.w,view.h)){c.fillStyle=gradient(0,0,0,view.h,'#f7dfe9','#fff2d5');c.fillRect(0,0,view.w,view.h)}
  c.setTransform(view.scale,0,0,view.scale,view.x,view.y);
 }
 function sprite(slot,x,y,w,h=w){if(!artReady(art))return false;const sw=art.naturalWidth/3,sh=art.naturalHeight/3;c.drawImage(art,(slot%3)*sw,Math.floor(slot/3)*sh,sw,sh,x-w/2,y-h/2,w,h);return true}
 function dessertArt(slot,x,y,w,h=w){if(!artReady(desserts))return false;const sw=desserts.naturalWidth/3,sh=desserts.naturalHeight/3;c.drawImage(desserts,slot%3*sw,Math.floor(slot/3)*sh,sw,sh,x-w/2,y-h/2,w,h);return true}
 function detail(slot,x,y,w,h=w){if(!artReady(detailArt))return false;const sw=detailArt.naturalWidth/3,sh=detailArt.naturalHeight/3;c.drawImage(detailArt,slot%3*sw,Math.floor(slot/3)*sh,sw,sh,x-w/2,y-h/2,w,h);return true}
 function glazeSurface(x,y,rx,ry,col,drips=true){c.save();c.translate(x,y);const g=c.createRadialGradient(-rx*.23,-ry*.45,3,0,0,rx);g.addColorStop(0,'#fff9eb');g.addColorStop(.36,col);g.addColorStop(1,col);c.fillStyle=g;c.beginPath();for(let j=0;j<=100;j++){const a=j/100*TAU,w=1+.035*Math.sin(a*7)+.025*Math.cos(a*11),xx=Math.cos(a)*rx*w,yy=Math.sin(a)*ry*w+(drips&&a>0&&a<Math.PI?Math.pow(Math.max(0,Math.sin(a*5)),4)*9:0);j?c.lineTo(xx,yy):c.moveTo(xx,yy)}c.closePath();c.globalAlpha=.77;c.fill();c.globalAlpha=.6;c.strokeStyle='#fff9ec';c.lineWidth=2.5;c.beginPath();c.ellipse(-5,-3,rx*.78,ry*.76,0,Math.PI*1.10,Math.PI*1.68);c.stroke();c.restore()}
 function tintedDessert(slot,color){const key='dessert'+slot+color;if(tintCache.has(key))return tintCache.get(key);if(!artReady(desserts))return null;const cell=document.createElement('canvas');cell.width=cell.height=300;const g=cell.getContext('2d'),sw=desserts.naturalWidth/3,sh=desserts.naturalHeight/3;g.drawImage(desserts,slot%3*sw,Math.floor(slot/3)*sh,sw,sh,0,0,300,300);const im=g.getImageData(0,0,300,300),d=im.data,target=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const y=Math.floor(i/4/300),r=d[i],gg=d[i+1],b=d[i+2],lum=.299*r+.587*gg+.114*b;const cream=slot===2?y<165&&r-gg<68&&lum>65:slot===4?y>132&&y<211&&r-gg<62&&gg-b>28&&lum>151:r-gg<50&&gg-b<86&&lum>120;if(!cream)continue;const fade=slot===2?clamp((68-(r-gg))/13)*clamp((165-y)/9):slot===4?clamp((62-(r-gg))/12)*clamp((211-y)/15)*clamp((y-132)/15):clamp((50-(r-gg))/15)*clamp((86-(gg-b))/17)*clamp((lum-120)/25),delta=(lum-213)*.91;for(let j=0;j<3;j++)d[i+j]=lerp(d[i+j],clamp(target[j]+delta,0,255),fade)}g.putImageData(im,0,0);tintCache.set(key,cell);return cell}
 function cutBites(recipe,n,frosted){for(const [x,y,r] of biteRegions(recipe,frosted).slice(0,n)){c.beginPath();c.rect(-600,-600,1200,1200);c.moveTo(x+r,y);for(let j=0;j<=100;j++){const a=j/100*TAU,rr=r*(1+.08*Math.cos(a*7));c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}c.closePath();c.clip('evenodd')}}
 function radial(x,y,r,a,b){const g=c.createRadialGradient(x-r*.26,y-r*.40,r*.08,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);return g}
 function tint(slot,col,source='art',linerOnly=false){
  const key=source+slot+col+linerOnly;if(tintCache.has(key))return tintCache.get(key);
  const image=source==='art'?art:pastries;if(!artReady(image))return null;
  const cell=document.createElement('canvas');cell.width=cell.height=300;const g=cell.getContext('2d',{willReadFrequently:true}),sw=image.naturalWidth/3,sh=image.naturalHeight/(source==='art'?3:2);
  g.drawImage(image,(slot%3)*sw,Math.floor(slot/3)*sh,sw,sh,0,0,300,300);
  const im=g.getImageData(0,0,300,300),d=im.data,target=[1,3,5].map(i=>parseInt(col.slice(i,i+2),16));
  for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const y=Math.floor(i/4/300),r=d[i],gr=d[i+1],b=d[i+2];
   if(linerOnly&&(y<175||r-gr>76||gr-b>74))continue;
   const lum=.299*r+.587*gr+.114*b,delta=(lum-(linerOnly?180:172))*.83;
   for(let j=0;j<3;j++)d[i+j]=Math.max(0,Math.min(255,target[j]+delta));
  }g.putImageData(im,0,0);tintCache.set(key,cell);return cell
 }
 function shadow(x,y,rx,ry){ellipse(x,y,rx,ry,'#81516a24');ellipse(x,y+1,rx*.8,ry*.75,'#82556625')}
 // The same wooden spoon is used throughout. Its bowl is the pivot and
 // the batter is drawn inside the concave spoon, not on a second oversized sprite.
 function spoon(x,y,rot=0,filled=0,k=1){c.save();c.translate(x,y);c.rotate(rot);c.scale(k,k);
 const amount=clamp(Number(filled));
 if(!sprite(8,38,-38,156)){rounded(-8,-110,16,103,8,gradient(-8,0,8,0,'#be8058','#efd0a1'));ellipse(0,0,27,35,gradient(-28,-15,28,42,'#f5d2a3','#a76d48'))}
 if(amount>.01){c.save();c.translate(2,-8);c.rotate(-Math.PI/4);const rx=28,ry=18*amount;
 c.beginPath();c.ellipse(0,(1-amount)*7,rx,Math.max(1,ry),0,0,TAU);c.clip();
 ellipse(0,0,rx,21,radial(-3,-5,32,batterPalette()[0],batterPalette()[1]));
 line('#fff5d48c',2.2,q=>{q.ellipse(-2,-2,17,9,0,3.5,5.4)});
 c.restore()}c.restore()
 }
 function mixDetail(slot,x,y,w,h=w){if(!artReady(mixArt))return false;const sw=mixArt.naturalWidth/3,sh=mixArt.naturalHeight/2;c.drawImage(mixArt,slot%3*sw,Math.floor(slot/3)*sh,sw,sh,x-w/2,y-h/2,w,h);return true}
 function butterPiece(x,y,k=1){c.save();c.translate(x,y);c.scale(k,k);rounded(-18,-14,36,25,5,gradient(-15,-15,20,20,'#fff2a8','#d7a24c'),'#edc369',1);shape('#fff5bc',q=>{q.moveTo(-18,-12);q.lineTo(-6,-19);q.lineTo(19,-14);q.lineTo(7,-5);q.closePath()});c.restore()}
 // Match spoon and tray fill colors to the selected recipe.
 function batterPalette(){return s.type===6?['#c58b64','#865038']:s.type===5?['#fff8e8','#e6d1b2']:s.type===7?['#f9dfb4','#d1a36a']:['#ffe5a0','#d89a48']}
 function contact(x,y,rx,ry,strength=.28){c.save();c.translate(x,y);c.scale(1,ry/rx);const g=c.createRadialGradient(0,0,1,0,0,rx);g.addColorStop(0,'rgba(68,38,48,'+strength+')');g.addColorStop(.64,'rgba(68,38,48,'+(strength*.55)+')');g.addColorStop(1,'rgba(68,38,48,0)');ellipse(0,0,rx,rx,g);c.restore()}
 function mixedBowl(){const color=s.type===6?'#9d6446':s.type===5?'#fff5e0':s.type===7?'#f1c997':null;if(!color)return sprite(4,0,-10,396);const key='mix'+color;let cell=tintCache.get(key);if(!cell&&artReady(art)){cell=document.createElement('canvas');cell.width=cell.height=320;const g=cell.getContext('2d'),sw=art.naturalWidth/3,sh=art.naturalHeight/3;g.drawImage(art,sw,sh,sw,sh,0,0,320,320);const im=g.getImageData(0,0,320,320),d=im.data,target=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));for(let i=0;i<d.length;i+=4){const r=d[i],gg=d[i+1],b=d[i+2],y=Math.floor(i/4/320);if(y<35||y>184||r<gg||gg-b<25||r-b<38)continue;const strength=clamp((gg-b-18)/20),lum=.299*r+.587*gg+.114*b,delta=(lum-196)*.86;for(let j=0;j<3;j++)d[i+j]=lerp(d[i+j],clamp(target[j]+delta,0,255),strength)}g.putImageData(im,0,0);tintCache.set(key,cell)}if(cell){c.drawImage(cell,-198,-208,396,396);return true}return sprite(4,0,-10,396)}
 // Once the first ingredient lands, use the complete filled-bowl artwork.
 // This is a visual choice only: adding the other ingredients and stirring are still required.
 function bowl(x,y,scale=1){c.save();c.translate(x,y);c.scale(scale,scale);shadow(0,115,170,22);
 const smooth=batterVisible(s),mix=s.mix/MIX_TARGET,stirring=stage()==='mix';
 const drawn=smooth?mixedBowl():sprite(3,0,-10,396);
 if(!drawn){rounded(-165,-55,330,165,55,'#b39bcf');ellipse(0,-60,165,61,'#c5a9dd','#f7f0ff',4);if(smooth){const [hi,lo]=batterPalette();ellipse(0,-59,137,47,radial(-17,-66,139,hi,lo))}}
 if(stirring){
  if(mix>0){c.save();c.beginPath();c.ellipse(0,-66,122,44,0,0,TAU);c.clip();c.translate(0,-67);c.scale(1,.39);c.rotate(angle*.8);line('#fff5ca88',3,q=>q.arc(0,0,79,.3,2.7));line('#be884c55',2,q=>q.arc(0,0,52,3.1,5.7));c.restore()}
  const px=Math.cos(angle)*57,py=-61+Math.sin(angle)*19;contact(px,py+7,29,10,.19);spoon(px,py,.33+Math.sin(angle)*.38,.65+mix*.23,.92)
 }else if(stage()==='add'&&smooth&&!pending){
  // Let the same filled wooden spoon rest near the rim between ingredient actions.
  spoon(60,-61,.50,1,.92)
 }
 c.restore()
 }
 function liner(x,y,col,scale=1){c.save();c.translate(x,y);c.scale(scale,scale);shape(gradient(-49,-20,49,67,col,'#8f689e'),q=>{q.moveTo(-48,-6);q.lineTo(-35,48);q.quadraticCurveTo(0,65,35,48);q.lineTo(48,-6)},'#fff3ed',2);for(let i=0;i<8;i++)line('#ffffff40',2,q=>{let z=-38+i*11;q.moveTo(z,-3);q.lineTo(z*.75,48)});ellipse(0,-7,47,18,col,'#fff5fc',3);ellipse(0,-5,37,12,'#a886a9');c.restore()}
 function makePanBatterTexture(){const key='raw-pan-material-v94';if(tintCache.has(key))return tintCache.get(key);
 const tile=document.createElement('canvas');tile.width=320;tile.height=180;const g=tile.getContext('2d'),im=g.createImageData(tile.width,tile.height),d=im.data;
 const rand=(x,y)=>{const q=Math.sin(x*127.1+y*311.7+54.17)*43758.5453;return q-Math.floor(q)};
 for(let y=0;y<180;y++)for(let x=0;x<320;x++){const nx=(x-160)/160,ny=(y-90)/90,r=Math.hypot(nx,ny),idx=(y*320+x)*4;
 const low=Math.sin(x*.042+Math.sin(y*.071)*1.6)*1.8+Math.cos(y*.062+x*.019)*1.7,
 grain=(rand(x,y)-.5)*4+(rand(x>>2,y>>2)-.5)*2,
 shade=15*Math.exp(-((nx+.30)**2+(ny+.42)**2)*4.2)-19*Math.max(0,(r-.60)/.40)-4*ny;
 const v=low+grain+shade;d[idx]=clamp(239+v,0,255);d[idx+1]=clamp(207+v,0,255);d[idx+2]=clamp(151+v*.94,0,255);d[idx+3]=255}
 g.putImageData(im,0,0);
 // Small bubbles have a shaded dimple and a highlight, not flat dots.
 for(let i=0;i<42;i++){const a=i*2.39996323,r=Math.sqrt((i+.7)/42)*.86,x=160+Math.cos(a)*r*148,y=90+Math.sin(a)*r*78,rad=1.8+rand(i,22)*3.6;
 g.save();g.translate(x,y);g.scale(1,.66);const b=g.createRadialGradient(-rad*.3,-rad*.28,.25,0,0,rad*1.25);b.addColorStop(0,'#aa773f94');b.addColorStop(.58,'#c9975f77');b.addColorStop(.8,'#fff0c3ae');b.addColorStop(1,'#eac99100');g.fillStyle=b;g.beginPath();g.arc(0,0,rad*1.25,0,TAU);g.fill();g.restore()}
 tintCache.set(key,tile);return tile
 }
 function panBatter(amount){const f=Math.sqrt(clamp(amount));if(f<.025)return;const cx=-15,cy=47-3*f,rx=116*f,ry=56*f;
 c.save();
 // The pan floor is slightly smaller than its mouth, leaving the inner ceramic wall visible.
 c.beginPath();c.ellipse(-15,45,120,61,0,0,TAU);c.clip();
 contact(cx,cy+ry*.48,rx+5,ry*.67,.34);
 c.beginPath();for(let i=0;i<=96;i++){const a=i/96*TAU,r=1+.018*Math.sin(a*7+1.2)+.010*Math.cos(a*13);const x=cx+Math.cos(a)*rx*r,y=cy+Math.sin(a)*ry*r;i?c.lineTo(x,y):c.moveTo(x,y)}c.closePath();c.clip();
 const texture=makePanBatterTexture();c.drawImage(texture,cx-rx-2,cy-ry-2,rx*2+4,ry*2+4);
 // A glossy meniscus catches the kitchen light; the contact edge darkens naturally.
 const g=c.createLinearGradient(0,cy-ry,0,cy+ry);g.addColorStop(0,'#b8894a35');g.addColorStop(.19,'#fff8d42a');g.addColorStop(.55,'#ffffff00');g.addColorStop(1,'#a46d3827');ellipse(cx,cy,rx,ry,g);
 c.save();c.translate(cx-rx*.28,cy-ry*.26);c.scale(1,.31);const gloss=c.createRadialGradient(0,0,1,0,0,rx*.55);gloss.addColorStop(0,'#fff7df65');gloss.addColorStop(.55,'#fff7df2a');gloss.addColorStop(1,'#fff7df00');ellipse(0,0,rx*.55,rx*.55,gloss);c.restore();
 line('#fff6d68c',1.8,q=>{q.ellipse(cx-1,cy-1,rx*.91,ry*.88,0,3.27,4.65)});
 c.restore()
 }
 function pan(x,y,size,food='empty',flip=0,turned=false,amount=1){c.save();c.translate(x,y);const k=size/350;c.scale(k,k);if(!detail(0,0,0,350)){rounded(-136,-52,258,184,70,'#da98bc');rounded(90,-74,104,27,13,'#d897b7')}if(food==='raw'){panBatter(amount)}
 else if(food==='cooked'||food==='golden'){const lift=Math.sin(flip*Math.PI)*137,theta=(turned?Math.PI:0)+flip*Math.PI;c.save();if(lift>2)ellipse(-27,72,85*(1-lift/240),24*(1-lift/220),'#6e3c4b38');c.translate(-27,46-lift);drawPancake3D(c,artReady(cookingArt)?cookingArt:null,theta,99,11);c.restore()}c.restore()}
 // Independent cookware cells, with authentic interior geometry for each sweet.
 function vesselArt(slot,x,y,w,h=w*.914,color=null){if(!artReady(cookware))return false;
 // The source art has uneven row gutters. Crop measured rows independently,
 // avoiding the next row's pixels and preserving the entire freezer/tub mouth.
 const sw=cookware.naturalWidth/3,H=cookware.naturalHeight,row=Math.floor(slot/3),edges=[0,.336,.633,1],sy=H*edges[row],sh=H*(edges[row+1]-edges[row]),m=.012,sx=slot%3*sw;
 if(!color){c.drawImage(cookware,sx+sw*m,sy+sh*m,sw*(1-2*m),sh*(1-2*m),x-w/2+w*m,y-h/2+h*m,w*(1-2*m),h*(1-2*m));return true}
 const key='linerCookware:'+color;let cell=tintCache.get(key);
 if(!cell){cell=document.createElement('canvas');cell.width=cell.height=280;const g=cell.getContext('2d');g.drawImage(cookware,sx+sw*m,sy+sh*m,sw*(1-2*m),sh*(1-2*m),0,0,280,280);const im=g.getImageData(0,0,280,280),d=im.data,rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const lum=.299*d[i]+.587*d[i+1]+.114*d[i+2],delta=(lum-174)*.9;for(let j=0;j<3;j++)d[i+j]=clamp(rgb[j]+delta,0,255)}g.putImageData(im,0,0);tintCache.set(key,cell)}
 c.drawImage(cell,x-w/2+w*m,y-h/2+h*m,w*(1-2*m),h*(1-2*m));return true
 }
 const vesselSlots=[0,1,2,3,-1,6,4,5];
 function foodSurface(type,amount,progress=0){const f=Math.sqrt(clamp(amount));if(f<.02)return;const spec=[{x:0,y:12,rx:59,ry:24},{x:0,y:2,rx:71,ry:34},{x:0,y:12,rx:79,ry:42},{x:0,y:3,rx:75,ry:34},null,{x:0,y:-34,rx:70,ry:24},{x:0,y:-13,rx:71,ry:36},{x:0,y:0,rx:77,ry:34}][type];if(!spec)return;
 const {x,y,rx,ry}=spec,xx=rx*f,yy=ry*f,centerY=y-7*progress;
 c.save();
 // An additional interior silhouette clips both batter and contact shadows.
 c.beginPath();if(type===6){c.moveTo(-85,-20);c.lineTo(57,-48);c.lineTo(87,26);c.lineTo(-66,52);c.closePath()}
 else if(type===1){c.moveTo(-92,-22);c.lineTo(79,-55);c.lineTo(96,28);c.lineTo(-77,52);c.closePath()}
 else {const limits={0:[0,4,79,43],2:[0,2,94,62],3:[0,-2,91,52],5:[0,-37,89,38],7:[0,-1,94,51]}[type];c.ellipse(...limits,0,0,TAU)}
 c.clip();contact(x,centerY+yy*.52,xx+3,Math.max(3,yy*.53),.28);
 // Ring shapes have a real clipped hole and square cakes conform to their tin.
 c.beginPath();
 if(type===6){const z=f;c.moveTo(-64*z,-3*z+centerY);c.quadraticCurveTo(-72*z,-14*z+centerY,-58*z,-19*z+centerY);c.lineTo(42*z,-34*z+centerY);c.quadraticCurveTo(53*z,-35*z+centerY,60*z,-21*z+centerY);c.lineTo(67*z,15*z+centerY);c.quadraticCurveTo(67*z,22*z+centerY,54*z,25*z+centerY);c.lineTo(-44*z,34*z+centerY);c.quadraticCurveTo(-57*z,34*z+centerY,-62*z,24*z+centerY);c.closePath()}
 else{c.ellipse(x,centerY,xx,yy,0,0,TAU);if(type===2){c.moveTo(x+26,centerY-9);c.ellipse(x,centerY-9,26,22,0,0,TAU)}}
 c.clip(type===2?'evenodd':'nonzero');
 c.drawImage(makePanBatterTexture(),x-xx-4,centerY-yy-4,xx*2+8,yy*2+8);
 if(type===6||type===5){c.save();c.globalCompositeOperation=type===6?'multiply':'screen';c.fillStyle=type===6?'#a87858':'#fff4d9bf';c.fillRect(x-xx-5,centerY-yy-5,xx*2+10,yy*2+10);c.restore()}
 const [hi,lo]=batterPalette(),grad=c.createLinearGradient(0,centerY-yy,0,centerY+yy);grad.addColorStop(0,type===6?'#3a211c44':'#c1925530');grad.addColorStop(.35,'#fff4d940');grad.addColorStop(1,type===6?'#2f1a1544':'#bc864b3c');ellipse(x,centerY,xx+2,yy+2,grad);
 if(type===1){for(let j=0;j<6;j++){const a=j*2.4,r=xx*(.31+(j%3)*.16);ellipse(x+Math.cos(a)*r,centerY+Math.sin(a)*r*.49,5*f,3.6*f,'#835139')}}
 c.restore();
 // Restore the actual metal center post over the donut batter. The post isn't a painted hole.
 if(type===2){c.save();c.beginPath();c.moveTo(-25,9);c.bezierCurveTo(-36,-3,-26,-42,0,-42);c.bezierCurveTo(26,-42,36,-3,25,9);c.bezierCurveTo(20,27,-20,27,-25,9);c.closePath();c.clip();vesselArt(2,0,0,240);c.restore()}
 }
 function bakedInVessel(type,slot,progress){if(progress<.22)return;const u=clamp((progress-.22)/.78),alpha=clamp(u*2.6),rise=lerp(.77,1,u);c.save();c.globalAlpha=alpha;
 // Show actual baked texture rising from the mold, rather than coloring a flat ellipse.
 const sizes=[142,161,165,169,0,0,167,167],size=sizes[type]*rise,cy=[-14,-3,-4,-9,0,0,-9,-7][type]-11*u;
 if(type<=2){if(type===0){const colored=tint(0,LINER_COLORS[s.liners[slot]>=0?s.liners[slot]:slot],'art',true);if(colored)c.drawImage(colored,-size/2,cy-size/2,size,size);else sprite(type,0,cy,size)}else sprite(type,0,cy,size,size*.88)}
 else{dessertArt(type===3?8:type===6?3:4,0,cy,size,size*.93)}
 c.restore()
 }
 function mold(type,slot,x,y,k,amount,progress=0,linerOnly=false){c.save();c.translate(x,y);c.scale(k,k);
 shadow(0,80,91,10);const m=vesselSlots[type];
 if(type===4){pan(0,0,240,amount>0?'raw':'empty',0,false,amount);c.restore();return}
 if(type===5&&progress>=1){dessertArt(6,0,0,225);c.restore();return}
 if(!vesselArt(m,0,0,240,240*.914,type===0&&s.liners[slot]>=0?LINER_COLORS[s.liners[slot]]:null)){rounded(-108,-56,216,128,30,'#c3acd5','#f8eafa',3);ellipse(0,8,89,51,'#957aaa')}

 if(amount>0&&!linerOnly){if(progress<.9){c.save();c.globalAlpha=1-clamp((progress-.5)/.4);foodSurface(type,amount,progress);c.restore()}if(progress>0)bakedInVessel(type,slot,progress)}
 c.restore()
 }
 function tray(x,y,scale=1,progress=0,showBatter=true,fillSlot=-1,fillAmount=0){c.save();c.translate(x,y);c.scale(scale,scale);
 const type=s.type,spacing=111;
 // The flat transport board stays behind the cases and is omitted for pans and tubs.
 if(type!==4&&type!==5){shadow(0,92,218,18);rounded(-221,-64,442,151,24,gradient(0,-70,0,90,'#cdbce6','#876eaa'),'#e6d9f2',3);rounded(-213,-58,426,134,19,gradient(-200,-50,210,90,'#c3afd9','#a58fc6'),'#ebdff4',2)}
 for(let i=0;i<2;i++){const xx=i?spacing:-spacing,k=type===3?(i?.73:.90):type===4?.89:.87,amount=showBatter?(s.filled[i]?1:fillSlot===i?fillAmount:0):0;
 mold(type,i,xx,type===3&&i?5:0,k,amount,progress,!showBatter);
 if((stage()==='pour'&&!s.filled[i]&&fillSlot!==i||stage()==='prepare'&&s.liners[i]<0)&&!pending){const glow=.35+.15*Math.sin(performance.now()/400);c.save();c.globalAlpha=glow;ellipse(xx,35,23,13,'#fffbf4');c.restore();text('+',xx,35,26,'#fffdf5')}
 }
 c.restore()
 }
 function plate(x,y){ellipse(x,y+16,157,27,'#86677b38');ellipse(x,y,158,33,gradient(x,y-33,x,y+32,'#fffdfb','#bbaedc'),'#fff9ed',3);ellipse(x,y-5,134,23,'#fffdf5','#e6dced',2)}
 function frosting(x,y,rad,col,mode,progress=1){if(mode==='glaze'){shape(gradient(x-rad,y-40,x+rad,y+50,'#fff2ef',col),q=>{q.moveTo(x-rad,y);q.bezierCurveTo(x-rad,y-55,x+rad,y-55,x+rad,y);for(let i=0;i<7;i++){let xx=x+rad-i*(2*rad/7);q.quadraticCurveTo(xx-8,y+27,xx-(2*rad/7),y+8)}},'#fff8f4',2);return}
  for(let i=0;i<5;i++){if(progress*5<i)break;const rr=rad*(1-i*.17),yy=y-i*22;ellipse(x+(i%2?2:-2),yy,rr,24-i*1.8,gradient(x-rr,yy-30,x+rr,yy+28,'#fff3ee',col),'#ffffff47',2)}if(progress>.9)shape(col,q=>{q.moveTo(x-13,y-97);q.bezierCurveTo(x-15,y-106,x+7,y-115,x+1,y-133);q.bezierCurveTo(x+27,y-114,x+24,y-97,x+10,y-93)});
 }
 function topping(v){c.save();c.translate(v.x,v.y);c.rotate(v.r||0);const sz=[66,56,56,68,57,65,72,58][v.tool]||56;ellipse(1,4,sz*.21,sz*.07,'#613e3638');const slot=[2,4,3,5,6,7,8,-1][v.tool];if(slot>=0&&detail(slot,0,-sz*.20,sz)){c.restore();return}c.scale(1.7,1.7);let color=FROST_COLORS[v.color%6]||'#f4c1d5';switch(v.tool){case 0:for(let j=0;j<3;j++)rounded(-11+j*8,-3+j%2*7,13,5,2,FROST_COLORS[(j+v.color)%6]);break;case 1:star(0,0,11,'#f5c951');break;case 2:text('♥',0,0,24,'#df739f');break;case 3:if(drawAtlas(c,pastries,4,0,0,36))break;ellipse(0,0,9,12,'#dd676e');shape('#76b37d',q=>{q.moveTo(-10,-9);q.lineTo(0,-16);q.lineTo(10,-9);q.lineTo(0,-5)});for(let j=0;j<4;j++)ellipse((j%2)*7-3,j*4-5,1.4,2,'#ffe4ac');break;case 4:rounded(-10,-9,20,18,4,'#85523d','#b98565');break;case 5:ellipse(0,0,10,10,'#cd475d');line('#6c9b65',3,q=>{q.moveTo(0,-7);q.quadraticCurveTo(3,-21,12,-17)});break;case 6:rounded(-7,-21,14,41,3,'#e8bd80','#a9704c');for(let j=0;j<4;j++)line('#ab7956',2,q=>{q.moveTo(-5,-15+j*9);q.lineTo(5,-19+j*9)});break;case 7:star(0,0,13,'#ffedaa');star(9,-9,5,'#fffdf3');break}c.restore()}
 function treat(i,x,y,scale=1,preview=false,recipe=s.type,bitten=0){
  const anim=pending?.kind==='frost'&&pending.value.slot===i?pending:null,q=preview?{frost:-1,items:[],style:'swirl'}:anim?{...s.treats[i],frost:anim.value.color,style:anim.value.style}:s.treats[i]||s.treats[0],icing=q.frost>=0?FROST_COLORS[q.frost]:null,progress=anim?clamp((performance.now()-anim.start)/anim.duration):1;
  c.save();c.translate(x,y);c.scale(scale,scale);shadow(0,72,110,18);if(bitten)cutBites(recipe,bitten,!!icing);
  if(recipe===0){
   const colored=tint(0,LINER_COLORS[s.liners[i]>=0?s.liners[i]:i],'art',true);
   if(colored)c.drawImage(colored,-137,-168,274,274);else if(!sprite(0,0,-31,274))drawAtlas(c,pastries,0,0,-31,274);
   if(icing){
    if(q.style==='glaze'){shape(radial(0,-72,103,'#fff8ee',icing),a=>{a.moveTo(-95,-42);a.bezierCurveTo(-97,-115,90,-115,95,-42);for(let j=0;j<7;j++){const xx=95-j*27;a.quadraticCurveTo(xx-11,-9,xx-27,-38)}});ellipse(-30,-86,30,7,'#ffffff55')}
    else{const frost=tint(3,icing,'old');if(frost){const height=220*progress;c.save();c.beginPath();c.rect(-127,-195+220-height,254,height);c.clip();c.drawImage(frost,-127,-204,254,235);c.restore()}else frosting(0,-55,76,icing,q.style,progress)}
   }
  }else if(recipe>=3){
   const slot=[0,1,2,3,4][recipe-3],size=recipe===3?300:280;
   const colored=icing&&(recipe===3||recipe===5||recipe===7)?tintedDessert(slot,icing):null;
   if(colored)c.drawImage(colored,-size/2,-24-size/2,size,size);
   else if(!dessertArt(slot,0,-24,size)) {rounded(-95,-75,190,145,32,radial(0,0,140,'#ffdda6','#b77b40'));text(RECIPES[recipe].icon,0,-5,82)}
   if(icing){if(recipe===4)glazeSurface(0,-84,91,31,icing,true);else if(recipe===6){c.save();c.globalAlpha=.79;shape(gradient(0,-116,0,-12,'#fff4e9',icing),q=>{q.moveTo(-88,-66);q.quadraticCurveTo(-64,-99,-4,-111);q.quadraticCurveTo(52,-99,92,-65);q.quadraticCurveTo(77,-48,48,-35);q.quadraticCurveTo(15,-11,-4,-18);q.quadraticCurveTo(-28,-35,-58,-39);q.quadraticCurveTo(-65,-49,-88,-66)});c.restore();line('#fff8e65c',3,q=>{q.moveTo(-65,-68);q.quadraticCurveTo(-40,-95,-5,-100)})}}
  }else{
   if(!sprite(recipe,0,-10,260,230))drawAtlas(c,pastries,recipe,0,-10,260,230);
   if(icing){const r=97;
    if(recipe===1)glazeSurface(-2,-18,89,64,icing,true);
    else{c.save();c.globalAlpha=.84;c.lineWidth=38;c.strokeStyle=radial(0,-20,114,'#fff5e7',icing);c.beginPath();c.ellipse(0,-15,76,59,0,0,TAU);c.stroke();c.globalAlpha=.60;c.lineWidth=4;c.strokeStyle='#ffffffaa';c.beginPath();c.ellipse(-3,-22,85,67,0,Math.PI*1.12,Math.PI*1.70);c.stroke();c.restore()}

   }
  }
  for(const v of [...q.items].sort((a,b)=>a.y-b.y)){const pos=projectTopping(recipe,v.x,v.y,!!icing);if(pos)topping({...v,...pos})}c.restore()
 }
 function bitePath(ctx,x,y,r){ctx.beginPath();for(let j=0;j<=100;j++){const a=j/100*TAU,rr=r*(1+.08*Math.cos(a*7));j?ctx.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr):ctx.moveTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}ctx.closePath()}
 function bittenFood(slot,x,y,k,cut){
 const key=s.type+'|'+slot+'|'+JSON.stringify(s.treats[slot])+'|'+s.liners[slot]+'|'+cut;
 let layer=biteCache.get(key);
 if(!layer){layer=document.createElement('canvas');layer.width=380;layer.height=400;
 const old={c,gradient,ellipse,rounded,shape,line,star,text};({c,gradient,ellipse,rounded,shape,line,star,text}=studioPainter(layer));
 try{treat(slot,190,230,1,false,s.type,0);const regions=biteRegions(s.type,s.treats[slot].frost>=0).slice(0,cut);c.globalCompositeOperation='destination-out';
 for(const [bx,by,br] of regions){bitePath(c,190+bx,230+by,br);c.fillStyle='#000';c.fill()}
 c.globalCompositeOperation='source-atop';
 for(const [bx,by,br] of regions){bitePath(c,190+bx,230+by,br);c.lineWidth=7;c.strokeStyle=s.type===5?'#74638b50':s.type===6?'#6b3b2399':'#bc804b99';c.stroke();c.lineWidth=2;c.strokeStyle='#fff2c4b0';c.stroke();for(let j=0;j<34;j++){const a=j/34*TAU,r=br+3+(j%3)*1.2;ellipse(190+bx+Math.cos(a)*r,230+by+Math.sin(a)*r,1.3,1,j%2?'#fff1d07f':'#794b3775')}}c.globalCompositeOperation='source-over';
 }finally{({c,gradient,ellipse,rounded,shape,line,star,text}=old)}
 if(biteCache.size>12)biteCache.clear();biteCache.set(key,layer)}
 c.drawImage(layer,x-190*k,y-230*k,380*k,400*k)
 }
 function ovenCavity(open,drawContents,heat=0){c.save();const win=open?[-128,-71,262,124]:[-109,-30,260,105];
 c.beginPath();
 if(open)c.roundRect(...win,10);
 else{c.moveTo(-109,-15);c.quadraticCurveTo(-110,-25,-94,-26);c.lineTo(134,-33);c.quadraticCurveTo(151,-33,151,-16);c.lineTo(151,51);c.quadraticCurveTo(151,66,134,66);c.lineTo(-94,74);c.quadraticCurveTo(-109,74,-109,59);c.closePath()}
 c.clip();
 if(heat>0){const glow=c.createRadialGradient(12,win[1]+16,3,12,win[1]+45,155);glow.addColorStop(0,'#ffd47f60');glow.addColorStop(1,'#8a462015');c.fillStyle=glow;c.fillRect(...win)}
 line('#a391a170',2,q=>{q.moveTo(win[0],win[1]+win[3]-14);q.lineTo(win[0]+win[2],win[1]+win[3]-14)});
 drawContents();if(!open){c.fillStyle='#4c314b30';c.fillRect(...win);line('#fff5df24',3,q=>{q.moveTo(win[0]+16,win[1]+17);q.lineTo(win[0]+62,win[1]+15)})}c.restore()
 }
 function oven(x,y,t,phase,door,inside=true){c.save();c.translate(x,y);shadow(0,178,205,17);
 if(!sprite(door?7:6,0,1,480,415)){rounded(-232,-150,464,315,36,gradient(-230,-145,230,150,'#f2c6db','#aa82b3'),'#fff8f9');rounded(-184,-42,368,172,20,'#76566f')}
 if(inside)ovenCavity(door,()=>{c.save();c.translate(door?4:15,door?12:25);c.scale(1,door?.74:.63);tray(0,0,door?.52:.46,phase);c.restore()},stage()==='baking'?phase*.8+.25:stage()==='ready'?.5:0);
 // The existing progress meter gives the timer; the oven's three indicator lights glow rather than covering its knobs.
 if(stage()==='baking'||stage()==='ready'){const done=stage()==='ready';for(let i=0;i<3;i++)ellipse(-7+i*19,-117,4,4,done?'#9ed3a4':'#ffd294')}
 c.restore()
 }
 function ingredientArt(i,x,y,size,rot=0){c.save();c.translate(x,y);c.rotate(rot);if(i>=6||!drawAtlas(c,ingredients,i,0,0,size))text(INGREDIENTS[i].icon,0,0,size*.62);c.restore()}
 function drawIngredient(t){const a=pending,v=clamp((t-a.start)/a.duration),i=a.value,approach=clamp(v*3),x=lerp(650,485,approach),y=lerp(116,168,approach),pour=clamp((v-.30)/.63);
 const liquid=[2,5,6].includes(i),dry=[0,4,7].includes(i),col=i===5?'#b5783d':i===7?'#956345':INGREDIENTS[i].color;
 if(i===1){if(v<.36)ingredientArt(1,x-30,y,105,Math.sin(v*19)*.15);else{const u=clamp((v-.36)/.58);for(const side of [-1,1]){c.save();c.translate(x-30+side*u*47,y);c.rotate(side*u*.61);shape('#f7daaa',q=>{q.moveTo(0,-27);q.bezierCurveTo(side*38,-26,side*39,34,0,29);q.lineTo(side*8,18);q.lineTo(0,6);q.lineTo(side*8,-8);q.lineTo(0,-27)},'#e5bc85',2);c.restore()}
 const yy=lerp(y+22,240,u);shape('#fff8d9aa',q=>{q.moveTo(447,y+17);q.bezierCurveTo(434,yy-10,462,yy-8,451,yy+7);q.quadraticCurveTo(436,yy+10,447,y+17)});ellipse(450,yy,13,10,radial(450,yy,14,'#ffdb6a','#e7a943'))}}
 else if(liquid){ingredientArt(i===6?2:i,x,y,112,-.45-pour*.58);if(pour>0){const reach=clamp(pour*3),yy=lerp(y+12,244,reach);shape(gradient(x-20,y,450,yy,'#fffaf0',col),q=>{q.moveTo(x-28,y+2);q.bezierCurveTo(x-45,y+25,454,yy-24,450,yy);q.lineTo(459,yy);q.bezierCurveTo(457,yy-28,x-32,y+22,x-20,y+2)});if(reach>.8)ellipse(451,244,15+pour*13,4,col)}}
 else if(dry){ingredientArt(i,x,y,112,-.4-pour*.65);for(let j=0;j<48&&pour>0;j++){const u=(pour*2.8+j*.073)%1,xx=lerp(x-30,450,u)+Math.sin(j*12.3)*12*u,yy=lerp(y+12,244,u);ellipse(xx,yy,1.5+(j%4)*.55,1.4,j%4===0?'#fff6d5':col)}}
 else if(i===3){if(v<.4)ingredientArt(3,x,y,102,-.12);else if(!mixDetail(3,lerp(x-12,450,pour),lerp(y+12,238,pour),120,86))butterPiece(lerp(x-12,450,pour),lerp(y+12,238,pour),1.1)}
 else if(i===8){for(let j=0;j<3;j++){const u=clamp(pour*1.3-j*.14);detail(5,lerp(x+j*14,442+j*10,u),lerp(y,244,u),32)}}
 }
 function princess(t){const u=pending?.kind==='bite'?(t-pending.start)/pending.duration:-1,open=u>=.17&&u<.54,pose=stage()==='served'||u>=.54?2:open?1:0;if(artReady(fairy)){const sw=fairy.naturalWidth/3,sh=fairy.naturalHeight,k=Math.min(420/sw,335/sh),w=sw*k,h=sh*k;c.drawImage(fairy,pose*sw,0,sw,sh,450-w/2,10+Math.sin(t/700)*3,w,h)}else{text('👑',450,95,60);text(open?'😋':'😊',450,191,135)}}
 function draw(t){if(!alive)return;const dt=Math.min(.05,(t-last)/1000);last=t;finishAnimation(t);tryAuto();fit();if(stage()==='baking'&&t-s.bakeAt>=BAKE_MS)go('tick',t);backdrop();
  switch(stage()){
   case 'choose':for(let i=0;i<RECIPES.length;i++){const x=135+i%4*210,y=185+Math.floor(i/4)*205;c.save();c.translate(x,y+50);c.scale(.62,.62);plate(0,0);c.restore();treat(0,x,y,.60,true,i);rounded(x-90,y+64,180,30,14,'#fff8eee8');text(RECIPES[i].name,x,y+79,18,'#76527e')}break;
   case 'add':case 'mix':bowl(450,320,1.14);if(pending?.kind==='ingredient')drawIngredient(t);break;
   case 'prepare':tray(450,310,1.22,0,false);break;
   case 'pour':{const taking=pending?.kind==='scoop',u=taking?clamp((t-pending.start)/pending.duration):0,flow=taking?clamp((u-.61)/.28):0;
    bowl(235,306,.78);tray(670,320,.87,0,true,taking?pending.value:-1,flow);
    if(drag?.kind==='pour')spoon(drag.last.x,drag.last.y,.45,1,.76);
    else if(taking){const target=670+(pending.value?1:-1)*111*.87+(s.type===4?-12:0),base=s.type===4?344:337;
      const travel=clamp((u-.18)/.42),ease=travel*travel*(3-2*travel),dip=clamp(u/.18);
      const sx=lerp(235,target,ease),sy=lerp(254,base-77,ease)-Math.sin(travel*Math.PI)*36+Math.sin(dip*Math.PI)*9;
      const tip=clamp((u-.59)/.19),rot=.47+tip*1.08;
      if(flow>0&&u<.91){const [hi,lo]=batterPalette(),fromX=sx-5,fromY=sy+10,reach=clamp(flow*4);const yy=lerp(fromY,base,reach),width=7*(1-flow*.63);
        shape(gradient(fromX-width,fromY,fromX+width,yy,hi,lo),q=>{q.moveTo(fromX-width,fromY);q.quadraticCurveTo(fromX-3,yy-15,target-width*.65,yy);q.quadraticCurveTo(target,yy+3,target+width*.65,yy);q.quadraticCurveTo(fromX+7,yy-14,fromX+width,fromY);q.closePath()})}
      spoon(sx,sy,rot,(u<.18?dip:1)*(1-flow),.76);
    }else spoon(280,252,.49,1,.76);break}
   case 'load':{const moving=pending?.kind==='load',u=moving?clamp((t-pending.start)/pending.duration):0,ease=u*u*(3-2*u),d=drag?.kind==='load'&&drag.travel>10;
    const xx=d?drag.last.x:lerp(225,650,ease),yy=d?drag.last.y:lerp(335,286,ease),size=lerp(.93,.52,ease);
    oven(650,274,t,0,true,false);
    if(u>.78){c.save();c.translate(650,274);ovenCavity(true,()=>{c.save();c.translate(xx-650,yy-274);c.scale(1,lerp(1,.74,ease));tray(0,0,size);c.restore()});c.restore()}else tray(xx,yy,size);
    break}
   case 'flip':for(let i=0;i<2;i++){let x=i?650:250,u=pending?.kind==='flip'&&pending.value===i?clamp((t-pending.start)/pending.duration):0;pan(x,305,350,'cooked',u,s.flipped[i]);if(s.flipped[i])text('✓',x,435,34,'#4c947a');else text('↟',x,435,33,'#805b97')}break;
   case 'freeze':{vesselArt(8,592,270,346);for(let i=0;i<2;i++)mold(5,i,185+i*139,340,.65,1,0);break}
   case 'scoopIce':{dessertArt(6,220,300,282);const u=pending?.kind==='ice'?clamp((t-pending.start)/pending.duration):0;
    if(!pending)dessertArt(7,355,202,133);
    for(let i=0;i<2;i++){const x=550+i*208;if(s.scooped[i])treat(i,x,316,.72,true,5);else{vesselArt(7,x,315,211);text('+',x,264,27,'#fff9e2')}}
    if(pending?.kind==='ice'){const xx=lerp(235,550+208*pending.value,u),yy=lerp(216,244,u)-Math.sin(u*Math.PI)*43;dessertArt(7,xx,yy,140);ellipse(xx-35,yy+25,34,24,radial(xx-36,yy+15,36,'#fff9e4','#e6cda0'))}break}
   case 'assemble':{let u=pending?.kind==='stack'?clamp((t-pending.start)/pending.duration):0,e=u*u*(3-2*u);plate(590,409);dessertArt(8,590,314,326);dessertArt(8,lerp(245,590,e),lerp(315,201,e)-Math.sin(u*Math.PI)*47,212);break}
   case 'oven':case 'baking':case 'ready':{
    const v=stage()==='baking'?clamp((t-s.bakeAt)/BAKE_MS):stage()==='ready'?1:0;
    if(s.type===5){vesselArt(8,450,270,380);if(v>0&&v<1){for(let j=0;j<6;j++)text('✧',450+Math.cos(j*2.4+t/1500)*92,275+Math.sin(j*2.4+t/1500)*65,14,'#e4fbff')}if(v===1){mold(5,0,244,370,.56,1,1);mold(5,1,656,370,.56,1,1)}break}
    const out=pending?.kind==='out',closing=pending?.kind==='door',u=out?clamp((t-pending.start)/pending.duration):0;
    if(out){oven(450,270,t,v,true,u<.23);if(u>=.23){const f=clamp((u-.23)/.77);c.save();c.translate(lerp(450,650,f),lerp(286,370,f));c.scale(1,lerp(.74,1,f));tray(0,0,lerp(.52,.82,f),1);c.restore()}}
    else oven(450,270,t,v,stage()==='oven'&&(!closing||(t-pending.start)/pending.duration<.55));
    break}
   case 'decorate':for(let i=0;i<(s.type===3?1:2);i++){let x=s.type===3?450:i?650:250;if(i===active)ellipse(x,400,164,40,'#efdce7','#d8b3cf',3);plate(x,400);treat(i,x,330,.95);if(pending?.kind==='frost'&&pending.value.slot===i){const u=clamp((t-pending.start)/pending.duration);c.save();c.translate(x+Math.sin(u*TAU)*19,260-u*105);c.rotate(.36);shape(gradient(-25,-85,25,-8,'#fff8f0',FROST_COLORS[pending.value.color]),q=>{q.moveTo(-29,-80);q.quadraticCurveTo(0,-94,29,-80);q.lineTo(7,-10);q.lineTo(-7,-10)},'#fffafa',2);rounded(-6,-13,12,22,3,'#b8a6d0','#f9f1ff');c.restore()}}break;
   case 'feed':case 'served':{princess(t);const n=servingCount(s.type);for(let i=0;i<n;i++){const foodSlot=s.serveSlot||0,px=450; c.save();c.translate(px,420);c.scale(.72,.72);plate(0,0);c.restore();
    const taking=pending?.kind==='bite'&&pending.value===i,u=taking?clamp((t-pending.start)/pending.duration):0,cut=Math.min(BITES,s.biteCounts[i]+(taking&&u>=.18?1:0));let xx=px,yy=383,scale=n===1?.64:.59;
    if(stage()==='feed'&&drag?.kind==='feed'&&(n===1||i===(drag.start.x<450?0:1))){xx=drag.last.x;yy=drag.last.y}
    if(cut<BITES)bittenFood(foodSlot,xx,yy,scale,cut);
    if(taking&&u>=.18&&u<.55&&s.biteCounts[i]===BITES-1){const f=clamp((u-.18)/.37),ease=f*f*(3-2*f),k=scale*(1-.78*ease);bittenFood(foodSlot,lerp(px,469,ease),lerp(383,193,ease)-Math.sin(f*Math.PI)*14,k,BITES-1)}
    else if(taking&&u>=.18&&u<.55){const [bx,by,br]=biteRegions(s.type,s.treats[foodSlot].frost>=0)[s.biteCounts[i]],f=clamp((u-.18)/.37),ease=f*f*(3-2*f),cx=lerp(px+bx*scale,469,ease),cy=lerp(383+by*scale,193,ease)-Math.sin(f*Math.PI)*18,k=scale*(1-.35*f);
     c.save();c.translate(cx,cy);c.rotate(Math.sin(f*Math.PI)*.22);c.beginPath();for(let j=0;j<=80;j++){const a=j/80*TAU,r=br*k*(1+.08*Math.cos(a*7));j?c.lineTo(Math.cos(a)*r,Math.sin(a)*r):c.moveTo(Math.cos(a)*r,Math.sin(a)*r)}c.closePath();c.clip();bittenFood(foodSlot,-bx*k,-by*k,k,s.biteCounts[i]);c.restore()
    }
    if(taking&&u>=.55&&u<.75){for(let j=0;j<6;j++){const f=(u-.55)/.20;ellipse(468+Math.cos(j*2.4)*25*f,193+Math.sin(j*2.4)*17*f+25*f*f,3,2,'#d4aa6d')}}

   }if(stage()==='served'){rounded(573,214,220,48,22,'#fff9efee');text('Thank you!',683,238,26,'#885e9b');for(let i=0;i<5;i++)star(290+i*80,100+Math.sin(t/450+i)*10,12,'#ffdb82')}break}

  }
  if(tipUntil&&t>tipUntil){tipUntil=0;$('bkHint').textContent=instruction()}
  for(const v of parts){v.age+=dt;v.x+=v.vx*dt;v.y+=v.vy*dt;v.vy+=100*dt;c.globalAlpha=clamp(1-v.age/v.life);star(v.x,v.y,5,v.color);c.globalAlpha=1}parts=parts.filter(v=>v.age<v.life);if(stage()==='baking')updateMeter(t);raf=requestAnimationFrame(draw)
 }
 hint(instructions.choose);render();raf=requestAnimationFrame(draw);
 return ()=>{alive=false;cancelAnimationFrame(raf);clearGhost();recipeModal?.remove();pending=null;p.classList.remove('bakery-workshop');document.body.classList.remove('bakery-active');if(orientationLocked)try{screen.orientation?.unlock?.()}catch{}};
}

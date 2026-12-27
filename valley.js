import {makeCollision,moveBody,nearestFree,routeTo,clearLine,companionSpot,safeCamera,buildCollider,overlaps,PLAYER_RADIUS,PET_RADIUS} from './valley-physics.js?v=26';
import {batch,part,createRenderer,clamp,lerp,angleLerp} from './valley-engine.js?v=26';
import {avatar,petModel,buildWorld,dynamicWorld,buildItem,PORTALS,LOCATIONS,GARDEN,HOME,POND,TREASURES,BUILD_ITEMS,BUILD_COLORS,PET_NAMES,STYLE_NAMES} from './valley-art.js?v=26';
const UI_CUDDLE_DURATION=2330,TAU=Math.PI*2,dist=(x,z,a,b)=>Math.hypot(x-a,z-b),int=(x,a,b)=>clamp(Number.isFinite(+x)?Math.floor(+x):a,a,b);
const finite=(n,d)=>Number.isFinite(+n)?+n:d;
export const SAVE_KEY='wonder-valley-v1';
export function normalizeValley(raw={}){
 if(!raw||typeof raw!=='object')raw={};
 const found=Array.isArray(raw.found)?[...new Set(raw.found.filter(i=>Number.isInteger(i)&&i>=0&&i<TREASURES.length))]:[];
 const builds=Array.isArray(raw.builds)?raw.builds.filter(v=>v&&BUILD_ITEMS.some(b=>b.id===v.type)&&Number.isFinite(v.x)&&Number.isFinite(v.z)&&v.x>=HOME.minX&&v.x<=HOME.maxX&&v.z>=HOME.minZ&&v.z<=HOME.maxZ).slice(0,140).map(v=>({type:v.type,x:Math.round(v.x),z:Math.round(v.z),y:int(v.y,0,2),color:int(v.color,0,5),rotation:(Math.round(finite(v.rotation,0)/(Math.PI/2))%4)*Math.PI/2})):[]; 
 const seen=new Set();const unique=builds.filter(v=>{let k=v.x+':'+v.y+':'+v.z;if(seen.has(k))return false;seen.add(k);return true});
 return {x:clamp(finite(raw.x,0),-33,33),z:clamp(finite(raw.z,5),-33,33),yaw:finite(raw.yaw,0)%TAU,camera:finite(raw.camera,0)%TAU,found,builds:unique,crops:[0,1,2].map(i=>{let n=int(raw.crops?.[i],0,3);return n===2?3:n}),fish:int(raw.fish,0,9999),harvest:int(raw.harvest,0,9999),hearts:int(raw.hearts,0,9999),jumps:int(raw.jumps,0,9999),visited:Array.isArray(raw.visited)?[...new Set(raw.visited.filter(id=>LOCATIONS.some(l=>l.id===id)))]:[],night:!!raw.night};
}
export function inPlot(x,z){return x>=HOME.minX&&x<=HOME.maxX&&z>=HOME.minZ&&z<=HOME.maxZ}
export function tryPlace(state,item,stars=0){
 const type=BUILD_ITEMS.find(q=>q.id===item.type);if(!type)return 'Choose a building piece.';
 if(!inPlot(item.x,item.z))return 'Build inside your home garden.';
 if(type.unlock&&stars<type.unlock)return 'Collect '+type.unlock+' arcade stars to unlock this piece.';
 if(state.builds.length>=140)return 'Your garden is full! Remove a piece to make room.';
 if(state.builds.some(q=>q.x===item.x&&q.z===item.z&&q.y===item.y))return 'There is already a piece here. Try another spot!';
 if(item.y>0){if(!['block','wall','roof'].includes(item.type))return 'Put this decoration on the ground.';if(!state.builds.some(q=>q.x===item.x&&q.z===item.z&&q.y===item.y-1&&['block','wall'].includes(q.type)))return 'Put a block or wall underneath first.'}
 state.builds.push({...item});return null;
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function mountValley(p,api){
 const {get,put,reward,sound,speak,toast,openGame,getStars}=api;
 let state=normalizeValley(get(SAVE_KEY,{})),alive=true,raf,last=performance.now(),dirty=false,lastSave=0;
 const style={hair:0,hairColor:0,skin:2,makeup:0,nails:0,outfit:0,shoes:0,accessory:1,...get('rainbow-dress',{})};
 for(const [k,max] of Object.entries({hair:5,hairColor:5,skin:5,makeup:5,nails:5,outfit:11,shoes:5,accessory:5}))style[k]=int(style[k],0,max);
 const pet={animal:0,style:5,names:{},...get('pet-paradise',{})};pet.animal=int(pet.animal,0,4);pet.style=int(pet.style,0,8);const unlock={6:5,7:12,8:20};if(unlock[pet.style]&&getStars()<unlock[pet.style])pet.style=5;
 const petName=String(pet.names?.[pet.animal]||PET_NAMES[pet.animal]).slice(0,20);
 p.classList.add('valley-panel');
 p.innerHTML='<div class="valley-stage" id="valleyStage"><canvas class="valley-canvas" id="valleyCanvas" aria-label="Three-dimensional Wonder Valley adventure"></canvas><div id="valleyLabels" class="valley-labels"></div><div class="valley-top" id="valleyHud"><div class="valley-hud-main"><button id="valleyMenuButton" class="valley-menu-button" aria-label="Open Wonder Valley menu" aria-expanded="false" aria-controls="valleyMenu"><span aria-hidden="true">☰</span><b>Menu</b></button><div class="valley-location"><span class="valley-location-icon" id="valleyLocIcon">🏘️</span><div><strong id="valleyLoc">Wonder Village</strong><small id="valleyHint" role="status" aria-live="polite">Explore with your very own pet!</small></div></div><button class="valley-map-btn valley-map-control" id="valleyMap" aria-label="Open map"><span class="valley-minimap" id="miniMap" aria-hidden="true"><canvas width="146" height="106"></canvas></span><b>Map</b></button></div><div class="valley-hud-bottom"><div class="valley-stats"><span title="Hidden stars"><b>⭐</b> <strong id="valleyFound">0/18</strong></span><span title="Fish caught"><b>🐟</b> <strong id="valleyFish">0</strong></span><span title="Crops harvested"><b>🌻</b> <strong id="valleyHarvest">0</strong></span></div><div class="valley-pet-badge"><img src="assets/pet-mascot-'+pet.animal+'.webp" alt=""><span>'+esc(petName)+'</span><button aria-label="Cuddle '+esc(petName)+'" id="valleyPet">♥</button></div></div></div><div class="valley-joystick" id="valleyJoystick" role="group" aria-label="Move character"><span class="joystick-ring"><i>▲</i><i>◀</i><i>▶</i><i>▼</i></span><button id="valleyStick" aria-label="Touch and drag to move">✥</button></div><div class="valley-actions"><button id="valleyJump" class="valley-round"><span>⬆</span><small>Jump</small></button><button id="valleyAction" class="valley-round action-big"><span id="valleyActionIcon">♥</span><small id="valleyActionLabel">Pet</small></button></div><div class="valley-loading" id="valleyLoading">✨ Opening your world…</div><div class="valley-error" id="valleyError" hidden></div><div id="valleyMenu" class="valley-menu-layer" hidden><div class="valley-menu-sheet" role="dialog" aria-modal="true" aria-label="Wonder Valley menu"><div class="valley-menu-title"><div><strong>Wonder Valley</strong><small>What shall we do?</small></div><button id="valleyCloseMenu" class="valley-menu-close" aria-label="Close menu">✕</button></div><div class="valley-toolbar valley-menu-grid"><button id="valleyBuild" class="valley-tool"><span>🧱</span><b>Build</b></button><button id="valleyHome" class="valley-tool"><span>🏡</span><b>My home</b></button><button id="valleyDay" class="valley-tool"><span>☀️</span><b>Day & night</b></button><button id="valleyJournal" class="valley-tool"><span>📖</span><b>Discoveries</b></button><button id="valleyLook" class="valley-tool"><span>👗</span><b>My style</b></button></div><div class="valley-menu-divider"></div><div class="valley-menu-grid valley-menu-settings"><button id="valleyViewport" class="valley-tool"><span>⛶</span><b>Window view</b></button><button id="valleyNativeFull" class="valley-tool" hidden><span>⛶</span><b>Full screen</b></button><button class="valley-tool" data-header-action="profileButton"><span>👤</span><b>Player</b></button><button class="valley-tool" data-header-action="stickers"><span>⭐</span><b>Stickers</b><small class="stars"></small></button><button class="valley-tool" data-header-action="music"><span>🎵</span><b>Music</b><small></small></button><button class="valley-tool" data-header-action="fx"><span>🔊</span><b>Sounds</b><small></small></button><button class="valley-tool" data-header-action="voice"><span>💬</span><b>Voice</b><small></small></button><button class="valley-tool valley-exit" data-header-action="home"><span>🏠</span><b>Game home</b></button></div><p class="valley-menu-help">Drag to walk · Swipe to look around · Tap the ground to explore</p></div></div></div><div class="valley-build-panel" id="valleyBuildPanel" hidden><div class="valley-build-title"><strong>Build your dream garden!</strong><small>Tap the grass to place a piece.</small><button id="valleyDoneBuild" class="primary">✓ Done</button></div><div class="valley-build-items" id="valleyBuildItems"></div><div class="valley-build-options"><div id="valleyColors" class="valley-color-list"></div><button id="valleyRotate" class="secondary">↻ Rotate</button><button id="valleyLevel" class="secondary">⬆ Ground</button><button id="valleyErase" class="secondary">✕ Remove</button><button id="valleyUndo" class="secondary">↶ Undo</button><button id="valleyPlace" class="primary">＋ Place</button></div><div class="valley-build-note" id="valleyBuildNote"></div></div>';
 const $=id=>p.querySelector('#'+id),stage=$('valleyStage'),canvas=$('valleyCanvas'),loading=$('valleyLoading'),hint=text=>{$('valleyHint').textContent=text};
 const shell=p.closest('.shell'),menu=$('valleyMenu'),menuButton=$('valleyMenuButton'),viewportButton=$('valleyViewport'),nativeButton=$('valleyNativeFull');
 shell?.classList.add('valley-shell');
 let immersive=get('valley-immersive',true)!==false,ownedNative=false;
 function syncViewport(){
  p.classList.toggle('valley-immersive',immersive);shell?.classList.toggle('valley-immersive-shell',immersive);
  document.documentElement.classList.toggle('valley-viewport-lock',immersive);document.body.classList.toggle('valley-viewport-lock',immersive);
  viewportButton.querySelector('b').textContent=immersive?'Window view':'Full screen';
  viewportButton.querySelector('span').textContent=immersive?'▣':'⛶';
  viewportButton.setAttribute('aria-label',immersive?'Switch to window view':'Enter full screen view');
  const native=!!(document.fullscreenElement||document.webkitFullscreenElement);
  nativeButton.hidden=!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)||!immersive;
  nativeButton.querySelector('b').textContent=native?'Exit device full screen':'Hide browser bars';
  nativeButton.setAttribute('aria-label',native?'Exit device full screen':'Hide browser bars');
 }
 function closeMenu(restore=false){menu.hidden=true;menuButton.setAttribute('aria-expanded','false');if(restore)menuButton.focus({preventScroll:true})}
 function updateMenu(){
  menu.querySelectorAll('[data-header-action]').forEach(b=>{const id=b.dataset.headerAction;if(id==='stickers'){b.querySelector('small').textContent=getStars();return}if(!['music','fx','voice'].includes(id))return;const target=document.getElementById(id),on=target?.getAttribute('aria-pressed')==='true';b.setAttribute('aria-pressed',String(on));b.querySelector('span').textContent=target?.textContent||'';b.querySelector('small').textContent=on?'On':'Off';b.classList.toggle('is-off',!on)});
  syncViewport();
 }
 function toggleMenu(){if(!menu.hidden){closeMenu(true);return}stop();updateMenu();menu.hidden=false;menuButton.setAttribute('aria-expanded','true');$('valleyCloseMenu').focus({preventScroll:true})}
 menuButton.onclick=toggleMenu;$('valleyCloseMenu').onclick=()=>closeMenu(true);
 menu.onclick=e=>{if(e.target===menu)closeMenu(true)};
 menu.querySelectorAll('.valley-menu-grid:not(.valley-menu-settings) .valley-tool').forEach(b=>b.addEventListener('click',()=>closeMenu(),{capture:true}));
 menu.querySelectorAll('[data-header-action]').forEach(b=>b.onclick=()=>{const id=b.dataset.headerAction,target=id==='stickers'?document.querySelector('.game-header [aria-label="Open sticker book"]'):document.getElementById(id);if(['music','fx','voice'].includes(id)){target?.click();updateMenu()}else{closeMenu();target?.click()}});
 async function exitNative(){if(!ownedNative)return;try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.webkitFullscreenElement)document.webkitExitFullscreen?.()}catch{}ownedNative=false}
 viewportButton.onclick=()=>{immersive=!immersive;put('valley-immersive',immersive);if(!immersive)exitNative();syncViewport();closeMenu(true);sound('pop')};
 nativeButton.onclick=async()=>{closeMenu();try{if(document.fullscreenElement||document.webkitFullscreenElement){if(document.fullscreenElement)await document.exitFullscreen();else document.webkitExitFullscreen?.();ownedNative=false}else{const request=document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen;if(request){await request.call(document.documentElement);ownedNative=true}}}catch{toast('For a full iPad screen, add Wonder World to Home Screen.')}syncViewport()};
 const nativeChanged=()=>syncViewport();document.addEventListener('fullscreenchange',nativeChanged);document.addEventListener('webkitfullscreenchange',nativeChanged);
 syncViewport();
 function cleanupViewport(){closeMenu();document.removeEventListener('fullscreenchange',nativeChanged);document.removeEventListener('webkitfullscreenchange',nativeChanged);document.documentElement.classList.remove('valley-viewport-lock');document.body.classList.remove('valley-viewport-lock');shell?.classList.remove('valley-shell','valley-immersive-shell');exitNative()}
 let renderer;
 try{renderer=createRenderer(canvas)}catch(e){loading.hidden=true;$('valleyError').hidden=false;$('valleyError').innerHTML='<strong>3D mode isn’t available here.</strong><p>Try Safari on your iPad or another browser with 3D graphics enabled.</p><button class="primary" id="valleyRetry">Try again</button>';$('valleyRetry').onclick=()=>openGame('valley');return cleanupViewport}
 const world=buildWorld(),staticB=world.b,collision=makeCollision(world.colliders,POND);collision.setBuilds(state.builds);let construction=batch(),constructionDirty=true;
 const player={x:state.x,z:state.z,y:0,vy:0,face:state.yaw,walk:0,action:0};
 const petPlayer={x:player.x+1.25,z:player.z+.75,face:player.face,walk:0,happy:0};
 let displayFace=state.camera,displayPetFace=state.camera,lastWalking=0,cuddleState=null,cuddlePose=0,cuddleStroke=0,petRoute=[],petPlanAt=0;
 let yaw=state.camera,desiredYaw=yaw,cameraDist=7.4,eye=[player.x,4.4,player.z+7.4],target=[player.x,1,player.z],night=state.night?1:0,goal=null,keys=new Set(),joystick={x:0,y:0,id:null},pointer=null,near=null,fish={stage:0,ready:0},cropReady=[0,0,0],particles=[],build=false,chosen='block',color=0,rotation=0,level=0,erasing=false,preview={x:-22,z:16},history=[],modal=null,lastLoc='',lastLabel=0,lastMini=0,lastAct='',saveFailed=false;
 if(!state.visited.includes('village'))state.visited.push('village');
 // Correct old saves that placed a child inside scenery, without dropping progress.
 const blocked=collision.blocked,petBlocked=(x,z,r=PET_RADIUS)=>blocked(x,z,r)||dist(x,z,player.x,player.z)<.63;
 function relocate(body,x,z,r=PLAYER_RADIUS){const q=nearestFree(x,z,blocked,r,7)||{x:0,z:3};body.x=q.x;body.z=q.z}
 function resetPet(){const q=companionSpot(player,petPlayer,yaw,blocked,PET_RADIUS,1.20)||nearestFree(player.x+1.1,player.z+.65,petBlocked,PET_RADIUS,5);if(q){petPlayer.x=q.x;petPlayer.z=q.z}else{petPlayer.x=player.x;petPlayer.z=player.z}petRoute=[];petPlanAt=0;petPlayer.walk=0}
 if(blocked(player.x,player.z)){relocate(player,player.x,player.z);state.x=player.x;state.z=player.z}
 resetPet();
 const dockHeight=(x,z)=>Math.abs(x-21)<.72&&z<=-7.35&&z>=-10.22?.27:0;
 const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 function cancelCuddle(){if(cuddleState){cuddleState=null;petRoute=[];petPlanAt=0;lastAct=''} }
 function mark(){dirty=true}
 function save(force=false){if(!dirty&&!force)return;state.x=player.x;state.z=player.z;state.yaw=player.face;state.camera=yaw;const ok=put(SAVE_KEY,state);if(ok===false&&!saveFailed){saveFailed=true;toast('Your device storage is full. New changes may not be saved.')}dirty=false;lastSave=performance.now()}
 function hud(){$('valleyFound').textContent=state.found.length+'/'+TREASURES.length;$('valleyFish').textContent=state.fish;$('valleyHarvest').textContent=state.harvest}
 function confetti(x,z,col='#ffe29a',n=13){for(let i=0;i<n;i++){let a=i*TAU/n;particles.push({x,z,y:.9,vx:Math.cos(a)*1.1,vz:Math.sin(a)*1.1,vy:1.9+Math.random()*1.3,life:.7+Math.random()*.45,size:.055+Math.random()*.06,spin:a,col})}if(particles.length>70)particles.splice(0,particles.length-70)}
 function cheer(text,x=player.x,z=player.z){hint(text);sound('win');speak(text);confetti(x,z);mark();save();hud()}
 function buildGeometry(){construction=batch();for(const item of state.builds)buildItem(construction,item);constructionDirty=false;collision.setBuilds(state.builds)}
 function moveTo(x,z,wish=null){cancelCuddle();const route=routeTo(player,{x,z},blocked);if(!route.length){hint('Try another spot.');return}goal={route,wish};hint(wish?'Let’s go to '+wish+'!':'Let’s explore!')}
 function stop(){cancelCuddle();goal=null;keys.clear();joystick.x=joystick.y=0;joystick.id=null;$('valleyStick').style.transform='translate(-50%,-50%)'}
 function travel(id){const q=LOCATIONS.find(q=>q.id===id);if(!q)return;stop();relocate(player,q.x,q.z);player.y=player.vy=0;resetPet();eye=[q.x+Math.sin(yaw)*cameraDist,4.4,q.z+Math.cos(yaw)*cameraDist];target=[q.x,1,q.z];if(!state.visited.includes(id))state.visited.push(id);lastLoc='';hint('Welcome to '+q.name+'!');sound('whoosh');confetti(player.x,player.z,'#d9c5f5',6);mark();save()}
 function getNearest(){const choices=PORTALS.map(q=>({kind:'portal',x:q.tx,z:q.tz,label:'Play',icon:q.icon,portal:q,r:2.3}));
  choices.push({kind:'home',x:-22,z:10,label:'Build',icon:'🧱',r:2.6},{kind:'fish',x:21,z:-6.6,label:fish.stage===0?'Fish':fish.stage===2?'Reel in':'Waiting',icon:'🎣',r:3.0},{kind:'play',x:25,z:16,label:'Bounce',icon:'🌈',r:2.1});
  GARDEN.forEach((q,i)=>choices.push({kind:'crop',i,x:q.x,z:q.z+1.92,label:['Plant','Water','Growing','Harvest'][state.crops[i]],icon:['🌱','💧','🌿','🌻'][state.crops[i]],r:2.1}));
  return choices.filter(q=>dist(player.x,player.z,q.x,q.z)<q.r).sort((a,b)=>dist(player.x,player.z,a.x,a.z)-dist(player.x,player.z,b.x,b.z))[0]||null
 }
 function cuddle(){
  if(build||modal||cuddleState)return;
  if(player.y>.05){hint('Land first, then cuddle your pet!');return}
  stop();const q=companionSpot(player,petPlayer,yaw,blocked,PET_RADIUS,1.02);
  if(!q){hint('Find a little open space to cuddle '+petName+'.');return}
  const route=routeTo(petPlayer,q,petBlocked,PET_RADIUS);
  if(!route.length&&dist(petPlayer.x,petPlayer.z,q.x,q.z)>.22){hint('Let your pet catch up, then try again!');return}
  cuddleState={phase:'approach',x:q.x,z:q.z,route,started:performance.now(),contact:false};hint('Come here, '+petName+'!');lastAct='';
 }
 function cuddleUpdate(now,dt){
  const c=cuddleState;if(!c)return false;
  if(c.phase==='approach'){
   if(now-c.started>4500){cancelCuddle();hint('Let’s try a little closer!');return false}
   const dest=c.route[0]||c,d=dist(petPlayer.x,petPlayer.z,dest.x,dest.z);
   if(d<.12){if(c.route.length)c.route.shift();else{c.phase='touch';c.started=now;petPlayer.walk=0;return true}}
   else{const dx=(dest.x-petPlayer.x)/d,dz=(dest.z-petPlayer.z)/d,speed=Math.min(d,3.4*dt);moveBody(petPlayer,dx*speed,dz*speed,petBlocked,PET_RADIUS);petPlayer.face=angleLerp(petPlayer.face,Math.atan2(dx,dz),Math.min(1,dt*9));petPlayer.walk=lerp(petPlayer.walk,1,dt*7)}
   return true;
  }
  const elapsed=now-c.started;
  cuddlePose=ease((elapsed-180)/430)*(1-ease((elapsed-1720)/470));cuddleStroke=Math.sin((elapsed-600)*.013)*ease((elapsed-600)/180);
  if(elapsed>700&&!c.contact){c.contact=true;state.hearts++;sound('giggle');hint(petName+' loves you!');speak('A little cuddle!');confetti(petPlayer.x,petPlayer.z,'#f5a6ce',8);if(state.hearts%5===0)reward(1);mark();save();hud()}
  if(elapsed> UI_CUDDLE_DURATION){petPlayer.happy=now+450;cancelCuddle();return false}
  return true;
 }
 function jump(boost=false){if(player.y>.035)return;cancelCuddle();player.vy=boost?5.9:4.3;player.y=.025;sound('pop');state.jumps++;mark()}
 function interact(){if(cuddleState)return;if(build){place(preview.x,preview.z);return}near=getNearest();if(!near){cuddle();return}
  if(near.kind==='portal'){state.visited.includes('village')||state.visited.push('village');save(true);sound('whoosh');openGame(near.portal.id);return}
  if(near.kind==='home'){startBuild();return}
  if(near.kind==='play'){jump(true);cheer('Super bounce!',25,16);if(state.jumps%4===0)reward(1);return}
  if(near.kind==='fish'){
   if(fish.stage===0){fish.stage=1;fish.ready=performance.now()+1800;hint('Your bobber is floating…');sound('pop')}
   else if(fish.stage===2){fish.stage=0;state.fish++;reward(1);cheer('You caught a sparkling fish!',21,-8)}
   else hint('Wait for the little splash!');lastAct='';return;
  }
  if(near.kind==='crop'){let i=near.i,n=state.crops[i];if(n===0){state.crops[i]=1;hint('A little seed is planted!');sound('pop')}
   else if(n===1){state.crops[i]=2;cropReady[i]=performance.now()+4500;hint('Yum, fresh water! Watch it grow.');sound('bubble')}
   else if(n===2){hint('Your plant is growing!')}
   else{state.crops[i]=0;state.harvest++;reward(1);cheer('You grew a beautiful flower!',GARDEN[i].x,GARDEN[i].z)}mark();save();lastAct='';return}
 }
 function selectModal(title,body,bind){if(modal)modal.remove();const m=document.createElement('div');m.className='modal valley-modal';m.setAttribute('role','dialog');m.setAttribute('aria-label',title);m.innerHTML='<div class="modal-card valley-modal-card"><div class="valley-modal-title"><h2>'+title+'</h2><button class="secondary" id="valleyCloseModal" aria-label="Close">✕</button></div>'+body+'</div>';document.body.append(m);modal=m;stop();m.querySelector('#valleyCloseModal').onclick=()=>{m.remove();modal=null};bind(m)}
 function showMap(){closeMenu();selectModal('🗺️ Explore Wonder Valley','<p>Pick a place to visit right away.</p><div class="valley-map-grid">'+LOCATIONS.map(q=>'<button class="valley-destination" data-dest="'+q.id+'" style="--dest:'+q.color+'"><span>'+q.icon+'</span><strong>'+q.name+'</strong><small>'+(state.visited.includes(q.id)?'Visited':'Explore')+'</small></button>').join('')+'</div><h3>Visit a game</h3><div class="valley-map-games">'+PORTALS.map(q=>'<button class="valley-destination" data-portal-travel="'+q.id+'" style="--dest:'+q.roof+'"><span>'+q.icon+'</span><strong>'+q.name+'</strong></button>').join('')+'</div>',m=>{function close(){m.remove();modal=null;if(build)endBuild()}m.querySelectorAll('[data-dest]').forEach(b=>b.onclick=()=>{const id=b.dataset.dest;close();travel(id)});m.querySelectorAll('[data-portal-travel]').forEach(b=>b.onclick=()=>{const q=PORTALS.find(p=>p.id===b.dataset.portalTravel);if(!q)return;close();stop();relocate(player,q.tx,q.tz);player.y=player.vy=0;player.face=q.yaw+Math.PI;desiredYaw=q.yaw;yaw=q.yaw;resetPet();eye=[q.tx+Math.sin(yaw)*cameraDist,4.4,q.tz+Math.cos(yaw)*cameraDist];target=[q.tx,1.12,q.tz];lastAct='';lastLoc='';hint('Tap Play to visit '+q.name+'!');sound('whoosh');mark();save()})})}
 function showJournal(){selectModal('📖 My discoveries','<div class="valley-journal-grid"><div><span>⭐</span><strong>'+state.found.length+' / '+TREASURES.length+'</strong><small>Hidden stars</small></div><div><span>🐟</span><strong>'+state.fish+'</strong><small>Fish caught</small></div><div><span>🌻</span><strong>'+state.harvest+'</strong><small>Flowers grown</small></div><div><span>💗</span><strong>'+state.hearts+'</strong><small>Pet cuddles</small></div><div><span>🏡</span><strong>'+state.builds.length+'</strong><small>Pieces built</small></div><div><span>🗺️</span><strong>'+state.visited.length+' / 6</strong><small>Places visited</small></div></div><div class="valley-journal-stars">'+TREASURES.map((_,i)=>'<span class="'+(state.found.includes(i)?'found':'')+'">'+(state.found.includes(i)?'★':'☆')+'</span>').join('')+'</div>',()=>{})}
 function showLook(){selectModal('✨ Your adventure friends','<div class="valley-look-grid"><button data-look="dress"><img alt="" src="assets/dress.webp"><strong>Rainbow Dress-Up</strong><small>Change your outfit and hair</small></button><button data-look="pet"><img alt="" src="assets/pet-mascot-'+pet.animal+'.webp"><strong>'+esc(petName)+'</strong><small>'+PET_NAMES[pet.animal]+' · '+STYLE_NAMES[pet.style]+'</small></button></div><p>Your new look will appear next time you return to the valley.</p>',m=>m.querySelectorAll('[data-look]').forEach(b=>b.onclick=()=>{const id=b.dataset.look;m.remove();modal=null;save(true);openGame(id)}))}
 function renderBuild(){const host=$('valleyBuildItems');host.innerHTML=BUILD_ITEMS.map(q=>'<button data-build="'+q.id+'" class="valley-piece '+(q.id===chosen&&!erasing?'selected':'')+'" '+(q.unlock&&getStars()<q.unlock?'disabled':'')+'><span>'+q.icon+'</span><small>'+q.name+(q.unlock&&getStars()<q.unlock?' · '+q.unlock+' ⭐':'')+'</small></button>').join('');host.querySelectorAll('[data-build]').forEach(el=>el.onclick=()=>{chosen=el.dataset.build;erasing=false;if(!['block','wall','roof'].includes(chosen))level=0;renderBuild()});$('valleyColors').innerHTML=BUILD_COLORS.map((c,i)=>'<button data-color="'+i+'" aria-label="Building color '+(i+1)+'" class="'+(i===color?'selected':'')+'" style="--swatch:'+c+'"></button>').join('');$('valleyColors').querySelectorAll('button').forEach(b=>b.onclick=()=>{color=+b.dataset.color;renderBuild()});$('valleyLevel').textContent=['⬆ Ground','⬆ Level 2','⬆ Level 3'][level];$('valleyErase').classList.toggle('selected',erasing);$('valleyBuildNote').textContent=state.builds.length+' / 140 pieces · '+(erasing?'Tap a piece to remove it.':'Tap a grid square to place a piece.');$('valleyActionIcon').textContent=erasing?'✕':'＋';$('valleyActionLabel').textContent=erasing?'Remove':'Place';$('valleyRotate').textContent='↻ Rotate '+Math.round(rotation*180/Math.PI)%360+'°'}
 function startBuild(){if(build)return;travel('home');build=true;stage.classList.add('building');$('valleyBuildPanel').hidden=false;$('valleyBuild').classList.add('selected');preview={x:-22,z:16};desiredYaw=0;goal=null;renderBuild();hint('Your home garden is ready to build!')}
 function endBuild(){if(!build)return;build=false;stage.classList.remove('building');$('valleyBuildPanel').hidden=true;$('valleyBuild').classList.remove('selected');hint('Your garden is saved!');save(true);lastAct=''}
 function place(x,z){if(!build)return;x=Math.round(x);z=Math.round(z);if(!inPlot(x,z)){toast('Choose a square inside your home garden.');return}preview={x,z};if(erasing){const stack=state.builds.filter(q=>q.x===x&&q.z===z).sort((a,b)=>b.y-a.y);if(!stack.length){hint('There is nothing to remove here.');return}const piece=stack[0],idx=state.builds.indexOf(piece);state.builds.splice(idx,1);history.push({kind:'remove',piece});hint('Piece removed!')}
  else{const item={type:chosen,x,z,y:level,color,rotation},solid=buildCollider(item);if(solid&&overlaps(solid,player.x,player.z,PLAYER_RADIUS)){toast('Move away from this square before building.');return}const err=tryPlace(state,item,getStars());if(err){toast(err);return}history.push({kind:'place',piece:item});hint('Beautiful building!');confetti(x,z,'#ffe4ac',5)}
  if(history.length>40)history.shift();constructionDirty=true;collision.setBuilds(state.builds);if(blocked(player.x,player.z))relocate(player,player.x,player.z);if(petBlocked(petPlayer.x,petPlayer.z))resetPet();mark();save();renderBuild();sound('pop')
 }
 $('valleyBuild').onclick=()=>build?endBuild():startBuild();$('valleyDoneBuild').onclick=endBuild;$('valleyHome').onclick=()=>{if(build)endBuild();travel('home')};$('valleyMap').onclick=showMap;$('valleyJournal').onclick=showJournal;$('valleyLook').onclick=showLook;$('valleyDay').onclick=()=>{state.night=!state.night;$('valleyDay').querySelector('span').textContent=state.night?'🌙':'☀️';hint(state.night?'A quiet magical evening!':'Good morning, Wonder Valley!');sound('pop');mark();save()};if(state.night)$('valleyDay').querySelector('span').textContent='🌙';
 $('valleyPet').onclick=cuddle;$('valleyJump').onclick=()=>jump();$('valleyAction').onclick=interact;$('valleyRotate').onclick=()=>{rotation=(rotation+Math.PI/2)%TAU;renderBuild()};$('valleyLevel').onclick=()=>{level=(level+1)%3;renderBuild()};$('valleyErase').onclick=()=>{erasing=!erasing;renderBuild()};$('valleyPlace').onclick=()=>place(preview.x,preview.z);$('valleyUndo').onclick=()=>{const h=history.pop();if(!h){hint('Nothing to undo yet.');return}if(h.kind==='place'){const i=state.builds.findIndex(q=>q.x===h.piece.x&&q.z===h.piece.z&&q.y===h.piece.y);if(i>=0)state.builds.splice(i,1)}else if(!state.builds.some(q=>q.x===h.piece.x&&q.z===h.piece.z&&q.y===h.piece.y))state.builds.push(h.piece);constructionDirty=true;collision.setBuilds(state.builds);if(blocked(player.x,player.z))relocate(player,player.x,player.z);if(petBlocked(petPlayer.x,petPlayer.z))resetPet();mark();save();renderBuild();sound('pop')};
 // Joystick works with finger, mouse or stylus; the canvas independently accepts look swipes.
 const joy=$('valleyJoystick'),stick=$('valleyStick');
 function joyMove(e){const r=joy.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,limit=r.width*.31,l=Math.hypot(dx,dy)||1,k=Math.min(1,limit/l);joystick.x=dx*k/limit;joystick.y=dy*k/limit;cancelCuddle();stick.style.transform='translate(calc(-50% + '+dx*k+'px),calc(-50% + '+dy*k+'px))';goal=null}
 joy.onpointerdown=e=>{e.preventDefault();joystick.id=e.pointerId;joy.setPointerCapture(e.pointerId);joyMove(e)};joy.onpointermove=e=>{if(joystick.id===e.pointerId)joyMove(e)};function joyEnd(e){if(e.pointerId!==joystick.id)return;joystick.id=null;joystick.x=joystick.y=0;stick.style.transform='translate(-50%,-50%)'}joy.onpointerup=joyEnd;joy.onpointercancel=joyEnd;joy.onlostpointercapture=joyEnd;
 canvas.onpointerdown=e=>{e.preventDefault();pointer={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId)};canvas.onpointermove=e=>{if(pointer?.id!==e.pointerId)return;let dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;if(Math.hypot(e.clientX-pointer.startX,e.clientY-pointer.startY)>8)pointer.moved=true;if(pointer.moved&&!build){desiredYaw-=dx*.008;cameraDist=clamp(cameraDist+dy*.016,5.8,12)}pointer.x=e.clientX;pointer.y=e.clientY};canvas.onpointerup=e=>{if(pointer?.id!==e.pointerId)return;const tap=!pointer.moved;pointer=null;if(!tap)return;const r=canvas.getBoundingClientRect(),q=renderer.groundAt((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);if(q){if(build)place(q.x,q.z);else if(!blocked(q.x,q.z))moveTo(q.x,q.z);else hint('Try walking around that spot.')}};canvas.onpointercancel=()=>{pointer=null};
 function onKey(e){const k=e.key.toLowerCase();if(k==='escape'&&!menu.hidden){e.preventDefault();closeMenu(true);return}if(modal||!menu.hidden)return;if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d',' ','e'].includes(k)){e.preventDefault();if(k===' '){if(!e.repeat)jump()}else if(k==='e'){if(!e.repeat)interact()}else{cancelCuddle();keys.add(k);goal=null}}}
 const onKeyUp=e=>keys.delete(e.key.toLowerCase());window.addEventListener('keydown',onKey);window.addEventListener('keyup',onKeyUp);window.addEventListener('blur',stop);const visibility=()=>{if(document.hidden){stop();save(true)}};document.addEventListener('visibilitychange',visibility);
 const labels=$('valleyLabels'),labelObjects=PORTALS.map(q=>({x:q.x,z:q.z,y:3.75,tx:q.tx,tz:q.tz,name:q.name,icon:q.icon,portal:q.id})).concat([{x:-23,z:24.5,y:4.2,tx:-22,tz:10,name:'My home',icon:'🏡',dest:'home'},{x:-22,z:-14,y:1.1,tx:-22,tz:-12.15,name:'Garden',icon:'🌻',dest:'garden'},{x:21,z:-8,y:.9,tx:21,tz:-6.5,name:'Fishing',icon:'🎣',dest:'pond'},{x:25,z:16,y:1.2,tx:25,tz:16,name:'Trampoline',icon:'🌈',dest:'play'}]);
 for(const q of labelObjects){let el=document.createElement('button');el.className='valley-world-label';el.innerHTML='<span>'+q.icon+'</span>'+q.name;el.setAttribute('aria-label','Walk to '+q.name);el.onclick=()=>{if(build)return;moveTo(q.tx,q.tz,q.name)};labels.append(el);q.el=el}
 const mini=$('miniMap').querySelector('canvas'),mc=mini.getContext('2d');function drawMap(){const W=mini.width,H=mini.height,px=x=>(x+35)/70*W,pz=z=>(z+35)/70*H;mc.clearRect(0,0,W,H);mc.fillStyle='#e3f1d7';mc.fillRect(0,0,W,H);mc.lineWidth=5;mc.strokeStyle='#fce6c0';for(const q of LOCATIONS){mc.beginPath();mc.moveTo(px(0),pz(0));mc.lineTo(px(q.x),pz(q.z));mc.stroke()}mc.fillStyle='#a0d9e4';mc.beginPath();mc.ellipse(px(POND.x),pz(POND.z),13,8,0,0,TAU);mc.fill();for(const q of LOCATIONS){mc.fillStyle=q.color;mc.beginPath();mc.arc(px(q.x),pz(q.z),5,0,TAU);mc.fill();mc.strokeStyle='#fff';mc.lineWidth=1.5;mc.stroke()}mc.fillStyle='#7252b6';mc.beginPath();mc.arc(px(player.x),pz(player.z),4.7,0,TAU);mc.fill();mc.strokeStyle='#fff';mc.lineWidth=2;mc.stroke()}
 function updateLocation(){const loc=LOCATIONS.reduce((a,q)=>dist(player.x,player.z,q.x,q.z)<dist(player.x,player.z,a.x,a.z)?q:a,LOCATIONS[0]);if(loc.id!==lastLoc){lastLoc=loc.id;$('valleyLoc').textContent=loc.name;$('valleyLocIcon').textContent=loc.icon;if(!state.visited.includes(loc.id)){state.visited.push(loc.id);hint('You discovered '+loc.name+'!');sound('pop');mark()}}}
 function update(now,dt){
  if(modal||!menu.hidden)stop();let ix=joystick.x,iz=joystick.y;if(keys.has('a')||keys.has('arrowleft'))ix-=1;if(keys.has('d')||keys.has('arrowright'))ix+=1;if(keys.has('w')||keys.has('arrowup'))iz-=1;if(keys.has('s')||keys.has('arrowdown'))iz+=1;
  let l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;l=1}let dx=Math.cos(yaw)*ix+Math.sin(yaw)*iz,dz=-Math.sin(yaw)*ix+Math.cos(yaw)*iz;
  if(l>.08)cancelCuddle();
  if(goal&&!l&&!cuddleState){let q=goal.route[0];if(q&&dist(player.x,player.z,q.x,q.z)<.19){goal.route.shift();q=goal.route[0]}if(!q){goal=null;dx=dz=0}else{let gx=q.x-player.x,gz=q.z-player.z,g=Math.hypot(gx,gz);dx=gx/g;dz=gz/g;l=Math.min(1,g*3)}}
  const speed=4.35*(build?.75:1);if(l&&!modal&&menu.hidden&&!cuddleState){const moved=moveBody(player,dx*speed*l*dt,dz*speed*l*dt,blocked);player.face=angleLerp(player.face,Math.atan2(dx,dz),Math.min(1,dt*10));if(moved.distance>.001)mark();else{l=0;if(goal){goal=null;hint('Try another way around.')}}}else l=0;player.walk=lerp(player.walk,l,Math.min(1,dt*8));if(l>.1)lastWalking=now;
  if(player.y>0||player.vy>0){player.y+=player.vy*dt;player.vy-=10.8*dt;if(player.y<0){player.y=0;player.vy=0}}
  if(!cuddleUpdate(now,dt)){
   if(petBlocked(petPlayer.x,petPlayer.z)){const q=nearestFree(petPlayer.x,petPlayer.z,petBlocked,PET_RADIUS,1.8);if(q){petPlayer.x=q.x;petPlayer.z=q.z;petRoute=[]}else resetPet()}
   cuddlePose=lerp(cuddlePose,0,Math.min(1,dt*9));cuddleStroke=0;
   const trail={x:player.x-Math.sin(player.face)*.84+Math.cos(player.face)*1.02,z:player.z-Math.cos(player.face)*.84-Math.sin(player.face)*1.02};
   const pl=dist(petPlayer.x,petPlayer.z,trail.x,trail.z);
   if(dist(petPlayer.x,petPlayer.z,player.x,player.z)>9){resetPet()}
   else if(pl>.22){
    let dest=trail;if(petBlocked(trail.x,trail.z))dest=companionSpot(player,petPlayer,yaw,blocked,PET_RADIUS,1.27)||nearestFree(trail.x,trail.z,petBlocked,PET_RADIUS,1.8)||petPlayer;
    if(clearLine(petPlayer,dest,petBlocked,PET_RADIUS)){petRoute=[]}
    else if(now>=petPlanAt){petRoute=routeTo(petPlayer,dest,petBlocked,PET_RADIUS);petPlanAt=now+800}
    while(petRoute.length&&dist(petPlayer.x,petPlayer.z,petRoute[0].x,petRoute[0].z)<.19)petRoute.shift();
    let q=petRoute[0]||dest,d=dist(petPlayer.x,petPlayer.z,q.x,q.z);if(d>.12){let dx=(q.x-petPlayer.x)/d,dz=(q.z-petPlayer.z)/d,v=Math.min(d,(pl>2?5.1:3.7)*dt),moved=moveBody(petPlayer,dx*v,dz*v,petBlocked,PET_RADIUS);petPlayer.face=angleLerp(petPlayer.face,Math.atan2(dx,dz),Math.min(1,dt*8));petPlayer.walk=lerp(petPlayer.walk,moved.distance>.001?Math.min(1,pl):0,dt*6)}
    else petPlayer.walk=lerp(petPlayer.walk,0,dt*6)
   }else petPlayer.walk=lerp(petPlayer.walk,0,dt*6)
  }
  if(!build){for(let i=0;i<TREASURES.length;i++){if(!state.found.includes(i)&&dist(player.x,player.z,...TREASURES[i])<.75){state.found.push(i);reward(1);cheer(state.found.length===TREASURES.length?'You found every hidden star!':'A hidden star! Wonderful!',...TREASURES[i])}}}
  if(fish.stage===1&&now>=fish.ready){fish.stage=2;hint('A fish is here! Tap Reel in.');sound('bubble');lastAct=''}
  for(let i=0;i<3;i++)if(state.crops[i]===2&&now>=cropReady[i]){state.crops[i]=3;hint('Your flower is ready to harvest!');mark();lastAct=''}
  for(const q of particles){q.life-=dt;q.x+=q.vx*dt;q.z+=q.vz*dt;q.y+=q.vy*dt;q.vy-=3.4*dt}particles=particles.filter(q=>q.life>0&&q.y>0);
  if(!build){near=getNearest();let act=cuddleState?'Petting…':near?near.label:'Pet';if(act!==lastAct){lastAct=act;$('valleyActionIcon').textContent=cuddleState?'♥':near?near.icon:'♥';$('valleyActionLabel').textContent=act;$('valleyAction').classList.toggle('ready',!!near)}}
  updateLocation();night=lerp(night,state.night?1:0,Math.min(1,dt*2));yaw=angleLerp(yaw,desiredYaw,Math.min(1,dt*7));if(dirty&&now-lastSave>1800)save();
 }
 function draw(now){if(!alive)return;const dt=Math.min(.05,Math.max(.001,(now-last)/1000));last=now;const t=now/1000;update(now,dt);const portrait=canvas.clientHeight>canvas.clientWidth*.87,distCam=build?(portrait?15:16.5):cameraDist+(portrait?.9:0),height=build?16.3:4.4+(portrait?.6:0);
  let tx=build?-22.5:player.x-Math.sin(yaw)*1.2,tz=build?17.7:player.z-Math.cos(yaw)*1.2;
  let nextEye=[tx+Math.sin(yaw)*distCam,height,tz+Math.cos(yaw)*distCam];const origin=[player.x,1.45+player.y,player.z];if(!build){const safe=safeCamera(origin,nextEye,collision.cameraBlocked);if(Math.hypot(safe[0]-origin[0],safe[2]-origin[2])<3.2){const raised=safeCamera(origin,[nextEye[0],height+3.1,nextEye[2]],collision.cameraBlocked);nextEye=Math.hypot(raised[0]-origin[0],raised[2]-origin[2])>Math.hypot(safe[0]-origin[0],safe[2]-origin[2])?raised:safe}else nextEye=safe}const nextTarget=[tx,build?0:1.12,tz];for(let i=0;i<3;i++){eye[i]=lerp(eye[i],nextEye[i],Math.min(1,dt*6));target[i]=lerp(target[i],nextTarget[i],Math.min(1,dt*7))}if(!build)eye=safeCamera(origin,eye,collision.cameraBlocked);
  if(constructionDirty)buildGeometry();const dyn=batch();for(const k of Object.keys(dyn))dyn[k].push(...construction[k]);dynamicWorld(dyn,state,t,fish,particles);
  if(build){for(let x=HOME.minX;x<=HOME.maxX+1;x++)part(dyn,'ground','#e8efcf',x-.5,.065,(HOME.minZ+HOME.maxZ)/2,.018,.007,(HOME.maxZ-HOME.minZ+1)/2);for(let z=HOME.minZ;z<=HOME.maxZ+1;z++)part(dyn,'ground','#e8efcf',(HOME.minX+HOME.maxX)/2,.065,z-.5,(HOME.maxX-HOME.minX+1)/2,.007,.018);part(dyn,'ground',erasing?'#f6b8ba':'#d5b7ee',preview.x,.079,preview.z,.48,.014,.48)}
  const idle=now-lastWalking>650&&!build,lookAtCamera=Math.atan2(eye[0]-player.x,eye[2]-player.z),petLook=Math.atan2(eye[0]-petPlayer.x,eye[2]-petPlayer.z),petAngle=Math.atan2(petPlayer.x-player.x,petPlayer.z-player.z),touching=cuddleState?.phase==='touch';
  displayFace=angleLerp(displayFace,cuddleState?petAngle:idle?lookAtCamera:player.face,Math.min(1,dt*8));
  displayPetFace=angleLerp(displayPetFace,touching?petAngle+Math.PI:idle&&!cuddleState&&petPlayer.walk<.35?petLook:petPlayer.face,Math.min(1,dt*9));
  avatar(dyn,player.x,player.y+dockHeight(player.x,player.z),player.z,displayFace,style,t,player.walk,{crouch:cuddlePose,stroke:cuddleStroke});
  petModel(dyn,petPlayer.x,dockHeight(petPlayer.x,petPlayer.z),petPlayer.z,displayPetFace,pet,t,petPlayer.walk,now<petPlayer.happy||touching?1:0,cuddlePose);

  renderer.render(staticB,dyn,{eye,target,fov:build?Math.PI/3:portrait?Math.PI/2.9:Math.PI/3.15},night);
  if(now-lastLabel>80){lastLabel=now;const hudLimit=Math.min(.42,($("valleyHud").offsetHeight+24)/Math.max(1,canvas.clientHeight));for(const q of labelObjects){const pp=renderer.project(q.x,q.y,q.z),visible=!build&&pp&&pp.x>.07&&pp.x<.93&&pp.y>hudLimit&&pp.y<.82&&dist(q.x,q.z,player.x,player.z)<23&&dist(q.tx,q.tz,player.x,player.z)>2.2;q.el.hidden=!visible;if(visible){q.el.style.left=pp.x*100+'%';q.el.style.top=pp.y*100+'%'}}}
  if(now-lastMini>180){lastMini=now;drawMap()}if(!loading.hidden){const fs=renderer.faceState('face'+clamp(style.skin|0,0,5)),ps=renderer.faceState('petface'+clamp(pet.animal|0,0,4));if(fs==='ready'&&ps==='ready')loading.hidden=true;else if(fs==='error'||ps==='error'){loading.hidden=true;$('valleyError').hidden=false;$('valleyError').innerHTML='<strong>Character artwork couldn’t load.</strong><p>Reconnect briefly to download your character.</p><button class="primary" id="valleyReloadArt">Try again</button>';$('valleyReloadArt').onclick=()=>openGame('valley')}}raf=requestAnimationFrame(draw)
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();hint('3D graphics paused. Reopen the game to continue.');save(true);$('valleyError').hidden=false;$('valleyError').innerHTML='<strong>3D graphics paused</strong><button class="primary" id="valleyRestore">Reopen world</button>';$('valleyRestore').onclick=()=>openGame('valley')});
 hud();raf=requestAnimationFrame(draw);
 return ()=>{if(!alive)return;alive=false;save(true);cleanupViewport();cancelAnimationFrame(raf);window.removeEventListener('keydown',onKey);window.removeEventListener('keyup',onKeyUp);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',visibility);modal?.remove();renderer.dispose()};
}

import {RACE_STORY_KEY} from './rainbow-quest.js?v=84';
import {createMusicPlayer,createBufferedMusic,installMusicGestures} from './music-player.js?v=84';
import {newCompetition,advanceCompetition,raceRank,RACE_LAP,RACE_LENGTH} from './valley-race.js?v=84';
import {AVATAR_KEY,BOY_KEY,BOY_CHOICES,normalizeBoy,selectedAvatar} from './avatar-style.js?v=37';
import {batch as avatarBatch,part as avatarPart,createRenderer as createAvatarRenderer} from './valley-engine.js?v=84';
import {avatar as drawAvatar,CLOTHES as BOY_COLORS,HAIRS as BOY_HAIRS,SKINS as BOY_SKINS,SHOES as BOY_SHOES} from './valley-art.js?v=84';
import {installInteractionGuard} from './interaction-guard.js?v=36';
import {tankPosition,tankHome,AQUARIUM_SCALE} from './aquarium-layout.js?v=35';
import {INGREDIENTS,RECIPES,MIX_TARGET,BAKE_MS,BITES,freshBake,bakeStep} from './bakery-flow.js?v=35';
import {mountValley} from './valley.js?v=84';
import {gestureMotion,GESTURE_DURATION,createBodyMesh,smooth as motionEase} from './dress-motion.js?v=20';
import {DT,levelFor,createState,step,cutRope,targetAt,solve,starsFor} from './dragon-physics.js?v=9';
const app=document.querySelector('#app');
installInteractionGuard(document);
// Profile 1 retains the legacy storage keys so existing artwork, stars and looks stay intact.
const rawGet=(k,d)=>{try{return JSON.parse(localStorage.getItem('lww-'+k))??d}catch{return d}};
const rawPut=(k,v)=>{try{localStorage.setItem('lww-'+k,JSON.stringify(v));return true}catch{return false}};
let profiles=rawGet('profiles-v1',[{id:'legacy',name:'Little explorer',avatar:0}]);
if(!Array.isArray(profiles)||!profiles.length)profiles=[{id:'legacy',name:'Little explorer',avatar:0}];
let profileId=rawGet('active-profile','legacy');if(!profiles.some(p=>p.id===profileId))profileId=profiles[0].id;
const profile=()=>profiles.find(p=>p.id===profileId)||profiles[0],globalKeys=new Set(['music','fx','voice']);
const keyFor=k=>profileId==='legacy'||globalKeys.has(k)?k:'profile-'+profileId+'-'+k;
const get=(k,d)=>rawGet(keyFor(k),d),put=(k,v)=>rawPut(keyFor(k),v);
let stars=get('stars',0),musicOn=get('music',true),fxOn=get('fx',true),cleanup=()=>{},current='',toastTimer;
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const avatars=['Kitten','Puppy','Bunny','Panda','Dragon'];
const avatarSrc=i=>'assets/pet-mascot-'+Math.max(0,Math.min(4,i|0))+'.webp';
const characterSprites={pets:Array.from({length:5},(_,i)=>{const im=new Image();im.src='assets/pet-mascot-'+i+'.webp';return im}),faces:Array.from({length:6},(_,i)=>{const im=new Image();im.src='assets/doll-face-'+i+'.webp';return im})};
// Short, irregular blinks on original rendered assets. The eyelid patch is
// generated from surrounding skin/fur once; eye positions are in sprite pixels.
const petEyes=[[[162,173,36,34],[279,162,35,34]],[[156,159,35,33],[273,151,34,33]],[[156,158,36,34],[267,156,35,34]],[[158,170,35,34],[281,170,35,34]],[[157,161,36,35],[286,157,35,35]]];
const dollEyes=[[[183,253,42,39],[293,252,42,39]],[[140,255,42,38],[242,253,42,38]],[[154,258,42,38],[252,255,42,38]],[[175,224,42,38],[280,224,42,38]],[[156,229,42,38],[268,228,42,38]],[[156,227,42,38],[267,223,42,38]]];
const closedEyeCache=new WeakMap();
function blinkAmount(t,seed=0){let v=(t+seed*731)%4910;const wave=(v>0&&v<230)?Math.sin(Math.PI*v/230):0;let q=(t+seed*1171)%9570;return Math.max(wave,(q>9300&&q<9490)?Math.sin(Math.PI*(q-9300)/190):0)}
function closedEyes(source,eyes){
 if(closedEyeCache.has(source))return closedEyeCache.get(source);
 const cv=document.createElement('canvas');cv.width=source.naturalWidth||source.width;cv.height=source.naturalHeight||source.height;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(source,0,0);const base=g.getImageData(0,0,cv.width,cv.height),im=g.getImageData(0,0,cv.width,cv.height),w=cv.width,h=cv.height;
 for(const [cx,cy,rx,ry] of eyes){
  const sample=(x,y,j)=>base.data[(Math.max(0,Math.min(h-1,y|0))*w+Math.max(0,Math.min(w-1,x|0)))*4+j];
  for(let y=Math.max(0,cy-ry);y<Math.min(h,cy+ry+1);y++)for(let x=Math.max(0,cx-rx);x<Math.min(w,cx+rx+1);x++){
   const z=((x-cx)/rx)**2+((y-cy)/ry)**2;if(z>1)continue;
   const blend=Math.min(1,(1-z)*5),i=(y*w+x)*4,v=(y-cy+ry)/(2*ry),fromY=cy-ry-3,toY=cy+ry+4;
   for(let j=0;j<3;j++){const top=(sample(x,fromY,j)+sample(cx,fromY,j)*2)/3,bottom=(sample(x,toY,j)+sample(cx,toY,j)*2)/3;im.data[i+j]=base.data[i+j]*(1-blend)+(top*(1-v)+bottom*v)*blend}
  }
 }
 g.putImageData(im,0,0);for(const [cx,cy,rx,ry] of eyes){g.strokeStyle='#65433c';g.lineWidth=4.5;g.lineCap='round';g.beginPath();g.moveTo(cx-rx*.67,cy+3);g.quadraticCurveTo(cx,cy+14,cx+rx*.67,cy+3);g.stroke()}
 closedEyeCache.set(source,cv);return cv;
}
function drawBlinking(c,source,eyes,amount,x,y,w,h,motion=null){
 const paint=art=>{if(!motion){c.drawImage(art,x,y,w,h);return}
  // Bend outer silhouette strips very gently; face/center remains stable.
  const iw=art.naturalWidth||art.width,ih=art.naturalHeight||art.height,n=22;
  for(let i=0;i<n;i++){const f=(i+.5)/n,edge=Math.pow(Math.abs(f-.5)*2,3.3),v=Math.sin(motion.t/140+i*.18)*edge*motion.amount;const sx=i*iw/n;
   c.drawImage(art,sx,0,iw/n,ih,x+i*w/n,y+v,w/n+.6,h-v*.62);
  }
 };
 paint(source);if(amount>.24){c.globalAlpha=Math.min(1,(amount-.24)*1.8);paint(closedEyes(source,eyes));c.globalAlpha=1}
}

function gazeEyes(c,source,eyes,gaze,x,y,w,h){
 if(!gaze||!source?.naturalWidth)return;
 const sw=source.naturalWidth,sh=source.naturalHeight;
 for(const [ex,ey,rx,ry] of eyes){const ax=x+ex/sw*w,ay=y+ey/sh*h,rxx=rx/sw*w,ryy=ry/sh*h;const dx=Math.max(-3,Math.min(3,gaze.x*3)),dy=Math.max(-2.5,Math.min(2.5,gaze.y*2.5));
 c.save();c.beginPath();c.ellipse(ax,ay,rxx*.70,ryy*.72,0,0,Math.PI*2);c.clip();c.drawImage(source,ex-rx,ey-ry,rx*2,ry*2,ax-rxx+dx,ay-ryy+dy,rxx*2,ryy*2);c.restore()}
}
// Keep the same audio element between the home screen and every game.
const music=document.createElement('audio');music.id='backgroundMusic';music.hidden=true;music.setAttribute('aria-hidden','true');document.body.append(music);
let audioCtx;
const sharedAudioContext=()=>audioCtx??=new (window.AudioContext||window.webkitAudioContext)();
const valleyAudio=createBufferedMusic(sharedAudioContext);
const musicPlayer=createMusicPlayer(music,{valleyAudio,enabled:()=>musicOn,visible:()=>!document.hidden,onStatus:status=>{music.dataset.playback=status;const b=document.querySelector('#music');if(b)b.dataset.playback=status;const menu=document.querySelector('[data-header-action=music] small');if(menu&&musicOn)menu.textContent=status==='playing'?'On':status==='loading'?'Starting…':'Tap to play'}});
const playMusic=()=>musicPlayer.play();
const setMusic=game=>musicPlayer.setGame(game);
installMusicGestures(musicPlayer,document,window);
function sound(kind='tap'){if(!fxOn)return;try{audioCtx=sharedAudioContext();audioCtx.resume().catch(()=>{});if(current==='valley'&&musicOn&&(musicPlayer.status!=='playing'||!valleyAudio.active))musicPlayer.play(audioCtx.state==='running');let t=audioCtx.currentTime;
 const textures={grass:[.09,650,.009],sand:[.13,1150,.008],wood:[.055,350,.013],stone:[.06,1700,.010],chug:[.14,260,.021],hoof:[.055,460,.019]};
 if(textures[kind]){const [duration,frequency,gain]=textures[kind],buf=audioCtx.createBuffer(1,Math.ceil(audioCtx.sampleRate*duration),audioCtx.sampleRate),samples=buf.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*(1-i/samples.length);const src=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),amp=audioCtx.createGain();src.buffer=buf;filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.7;amp.gain.value=gain;src.connect(filter);filter.connect(amp);amp.connect(audioCtx.destination);src.start();return}
 const calls={whistle:[660,810,.65],chicken:[750,370,.13],duck:[430,185,.22],cow:[160,90,.55],sheep:[310,170,.45],pig:[180,95,.17],pony:[550,205,.48]};
 if(calls[kind]){const [start,end,duration]=calls[kind],o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=kind==='whistle'?'sine':'triangle';o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(end,t+duration*.86);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.04,t+.025);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(t+duration+.02);return}
 const cues={tap:[520],pop:[660,920],win:[523,659,784,1047],bubble:[780,460,980],sprinkle:[950,1250,1530],giggle:[650,820,700,980],whoosh:[380,510,680],kiss:[720,980],bake:[440,660,880]};
 const notes=cues[kind]||cues.tap;for(const [i,f] of notes.entries()){const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=kind==='bubble'?'sine':kind==='bake'?'triangle':'sine';o.frequency.setValueAtTime(f,t+i*.08);if(kind==='bubble'||kind==='whoosh')o.frequency.exponentialRampToValueAtTime(f*.65,t+i*.08+.13);o.connect(g);g.connect(audioCtx.destination);g.gain.setValueAtTime(.001,t+i*.08);g.gain.linearRampToValueAtTime(.052,t+i*.08+.018);g.gain.exponentialRampToValueAtTime(.001,t+i*.08+.19);o.start(t+i*.08);o.stop(t+i*.08+.21)}}catch{}}
let voiceOn=get('voice',true),lastVoice=0;
function speak(words,force=false){if(!voiceOn||!fxOn||!('speechSynthesis' in window)||(!force&&performance.now()-lastVoice<1800))return;try{const u=new SpeechSynthesisUtterance(words);u.lang='en-US';const available=speechSynthesis.getVoices().filter(v=>v.localService&&/^en/i.test(v.lang));const cast=({pet:1,dragon:2,dress:3,ocean:4,bakery:5}[current]||0);if(available.length)u.voice=available[cast%available.length];u.rate=({dragon:.93,pet:.91,dress:.85,bakery:.88,ocean:.83}[current]||.88);u.pitch=({pet:1.35,dragon:1.45,dress:1.18,ocean:1.28,bakery:1.12}[current]||1.18);u.volume=.55;lastVoice=performance.now();speechSynthesis.cancel();speechSynthesis.speak(u)}catch{}}
const stickers=[['🌟','Little explorer',1],['🍓','Sweetie star',3],['🦋','Rainbow artist',6],['🐉','Dragon friend',10],['🐾','Pet pal',15],['🎀','Style superstar',22],['🏎️','Rainbow racer',30],['🌈','Wonder champion',45],['👑','Superstar',70],['🧁','Little baker',85],['🐚','Ocean explorer',100]];
function stickerBook(){let m=document.createElement('div');m.className='modal';m.innerHTML='<div class="modal-card"><div class="big">⭐</div><h2>My sticker book</h2><p>Collect stars by playing!</p><div class="sticker-grid">'+stickers.map(([emoji,name,goal])=>'<div class="sticker-card '+(stars<goal?'locked':'')+'"><span>'+emoji+'</span>'+name+'<small>'+ (stars>=goal?'Collected!':goal+' stars')+'</small></div>').join('')+'</div>'+btn('Done','closeStickers','primary')+'</div>';document.body.append(m);m.querySelector('#closeStickers').onclick=()=>m.remove()}
const btn=(t,id,cls='secondary')=>'<button id="'+id+'" class="'+cls+'">'+t+'</button>';
function toast(s){const el=document.querySelector('#toast');el.textContent=s;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2000)}
function reward(n,{quiet=false}={}){stars+=n;put('stars',stars);document.querySelectorAll('.stars').forEach(e=>e.textContent=stars);if(quiet)return;sound('win');speak('Wonderful job!');for(let i=0;i<30;i++){const e=document.createElement('span');e.className='confetti';e.textContent=['⭐','✨','●','♥'][i%4];e.style.left=Math.random()*100+'vw';e.style.color=['#f46aad','#ffc846','#64d2ac','#8f76f1'][i%4];e.style.animationDelay=Math.random()*.4+'s';document.body.append(e);setTimeout(()=>e.remove(),1900)}}
const games=[['valley','🏡','🌈','Little Wonder Valley','Explore, build & play with your pet'],['sweet','🍓','🍬','Sweetie Splash','Match & sparkle'],['art','🎨','🦋','Magic Art Studio','Dream & create'],['dragon','🌿','🍎','Feed the Dragon','Swipe & solve'],['race','🏎️','⭐','Rainbow Racers','Tilt & zoom'],['pet','🐱','🫧','Little Pet Paradise','Cuddle & care'],['dress','👗','🎀','Rainbow Dress-Up','Create & sparkle'],['bakery','🧁','🍓','Little Wonder Bakery','Bake & decorate'],['ocean','🐠','🐚','Little Ocean Adventure','Explore & discover']];
function controls(){return '<button id="profileButton" class="profile-pill" aria-label="Switch player profile"><img alt="" src="'+avatarSrc(profile().avatar)+'"><span>'+escapeHTML(profile().name)+'</span></button><button id="fullscreen" class="iconbtn full-btn" aria-label="Full screen" title="Full screen">⛶</button><button class="pill" aria-label="Open sticker book">⭐ <span class="stars">'+stars+'</span></button><button id="music" class="iconbtn" aria-label="Music" aria-pressed="'+musicOn+'">'+(musicOn?'🎵':'🔇')+'</button><button id="fx" class="iconbtn" aria-label="Sound effects" aria-pressed="'+fxOn+'">'+(fxOn?'🔊':'🔈')+'</button><button id="voice" class="iconbtn" aria-label="Voice encouragement" aria-pressed="'+voiceOn+'">'+(voiceOn?'💬':'🤫')+'</button>'}
function bindControls(){const pb=document.querySelector('#profileButton');pb.onclick=profilePicker;const full=document.querySelector('#fullscreen');full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else toast('Add to Home Screen for full screen on iPad')}catch{toast('Add to Home Screen for full screen on iPad')}};const voice=document.querySelector('#voice');if(voice)voice.onclick=()=>{voiceOn=!voiceOn;put('voice',voiceOn);voice.textContent=voiceOn?'💬':'🤫';voice.setAttribute('aria-pressed',voiceOn);if(!voiceOn&&'speechSynthesis' in window)speechSynthesis.cancel();sound()};document.querySelector('#music').onclick=e=>{if(current==='valley'&&musicOn&&musicPlayer.status!=='playing'&&musicPlayer.status!=='loading'){musicPlayer.play(true);return}musicOn=!musicOn;put('music',musicOn);e.currentTarget.textContent=musicOn?'🎵':'🔇';e.currentTarget.setAttribute('aria-pressed',musicOn);musicPlayer.play(true)};document.querySelector('[aria-label="Open sticker book"]').onclick=stickerBook;document.querySelector('#fx').onclick=e=>{fxOn=!fxOn;put('fx',fxOn);e.currentTarget.textContent=fxOn?'🔊':'🔈';e.currentTarget.setAttribute('aria-pressed',fxOn);if(!fxOn&&'speechSynthesis' in window)speechSynthesis.cancel();sound()}}
function profilePicker(){
 const modal=document.createElement('div');modal.className='modal profile-modal';modal.setAttribute('role','dialog');modal.setAttribute('aria-label','Choose your player');
 let editing=null,selectedAvatar=0;
 function render(){
  modal.innerHTML='<div class="modal-card profile-card"><h2>Who’s playing?</h2><p>Keep each explorer’s creations and stars separate.</p><div class="profile-list">'+profiles.map((p,i)=>'<div class="profile-item"><button class="profile-choice '+(p.id===profileId?'selected':'')+'" data-profile="'+i+'"><img alt="" src="'+avatarSrc(p.avatar)+'"><strong>'+escapeHTML(p.name)+'</strong><small>⭐ '+(p.id==='legacy'?rawGet('stars',0):rawGet('profile-'+p.id+'-stars',0))+'</small></button><button class="secondary profile-edit" data-edit="'+i+'" aria-label="Edit '+escapeHTML(p.name)+'">✎</button></div>').join('')+(profiles.length<6?'<button class="profile-choice profile-add" id="newProfile"><span>＋</span><strong>New player</strong></button>':'')+'</div><button class="secondary" id="closeProfile">Done</button></div>';
  modal.querySelector('#closeProfile').onclick=()=>modal.remove();
  modal.querySelectorAll('[data-profile]').forEach(b=>b.onclick=()=>{let next=profiles[+b.dataset.profile];modal.remove();if(next.id===profileId)return;cleanup();cleanup=()=>{};profileId=next.id;rawPut('active-profile',profileId);stars=get('stars',0);home();sound('pop');toast('Welcome, '+next.name+'!')});
  modal.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{editing=profiles[+b.dataset.edit];selectedAvatar=editing.avatar;form()});
  const add=modal.querySelector('#newProfile');if(add)add.onclick=()=>{editing=null;selectedAvatar=profiles.length%5;form()};
 }
 function form(){
  modal.innerHTML='<div class="modal-card profile-card"><h2>'+(editing?'Edit player':'New little explorer')+'</h2><label class="profile-label" for="playerName">Nickname</label><input id="playerName" maxlength="20" type="text" autocomplete="off" placeholder="Your nickname" value="'+escapeHTML(editing?.name||'')+'"><p>Pick a friend</p><div class="profile-avatars">'+avatars.map((a,i)=>'<button class="profile-avatar '+(i===selectedAvatar?'selected':'')+'" data-avatar="'+i+'" aria-label="'+a+'"><img src="'+avatarSrc(i)+'" alt=""><small>'+a+'</small></button>').join('')+'</div><div class="photo-actions"><button id="cancelProfile" class="secondary">Back</button><button id="saveProfile" class="primary">Save player</button></div></div>';
  modal.querySelectorAll('[data-avatar]').forEach(b=>b.onclick=()=>{selectedAvatar=+b.dataset.avatar;modal.querySelectorAll('[data-avatar]').forEach(x=>x.classList.toggle('selected',+x.dataset.avatar===selectedAvatar));sound()});
  modal.querySelector('#cancelProfile').onclick=render;
  modal.querySelector('#saveProfile').onclick=()=>{const name=modal.querySelector('#playerName').value.trim().slice(0,20)||'Explorer '+(profiles.length+1),next=editing?{...editing,name,avatar:selectedAvatar}:{id:'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name,avatar:selectedAvatar};const updated=editing?profiles.map(p=>p.id===editing.id?next:p):[...profiles,next];if(!rawPut('profiles-v1',updated)){toast('Couldn’t save player. Try freeing storage.');return}profiles=updated;modal.remove();cleanup();cleanup=()=>{};profileId=next.id;rawPut('active-profile',profileId);stars=get('stars',0);home();sound('pop');toast('Welcome, '+name+'!')};
 }
 document.body.append(modal);render();
}
let returnToValley=false,raceCompetition=false,valleyResume=null;
function home(){valleyResume=null;returnToValley=false;cleanup();cleanup=()=>{};current='home';setMusic('home');app.innerHTML='<main class="shell"><header class="top"><div class="brand"><span class="brandmark">⭐</span>Little Wonder World</div><div class="spacer"></div>'+controls()+'</header><section class="hero has-art"><div class="hero-copy"><h1>Big smiles.<br>Little adventures.</h1><p>Pick a game and let’s play!</p></div><div class="hero-wonders" aria-hidden="true"><span class="hero-cloud cloud-one"></span><span class="hero-cloud cloud-two"></span><span class="hero-float float-one">✦</span><span class="hero-float float-two">✧</span><span class="hero-float float-three">✦</span><span class="hero-butterfly">🦋</span><span class="hero-balloon">🎈</span></div><button class="hero-friend" aria-label="Say hello to your pet" id="heroFriend"><img src="assets/pet-mascot-'+profile().avatar+'.webp" alt=""><span id="heroGreeting">Hi, '+escapeHTML(profile().name)+'!</span></button></section><h2 class="section-title">Choose your adventure</h2><div class="games">'+games.map(([id,a,b,title,desc])=>'<button class="game-card" data-game="'+id+'"><div class="card-art '+id+'"><span>'+a+'</span><small>'+b+'</small></div><div class="card-info"><strong>'+title+'</strong><small>'+desc+'</small><div class="play">▶ Play</div></div></button>').join('')+'</div><p class="foot">Made for little explorers ❤️ · No ads, no timers, just fun.</p></main>';bindControls();document.querySelector('#heroFriend').onclick=()=>{const f=document.querySelector('#heroFriend');f.classList.remove('friend-jump');void f.offsetWidth;f.classList.add('friend-jump');document.querySelector('#heroGreeting').textContent='Let’s play!';speak('Hello, little explorer! Let’s play!');sound('giggle')};document.querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>{sound();open(b.dataset.game)})}
function open(id,mode){raceCompetition=id==='race'&&mode==='competition';cleanup();cleanup=()=>{};current=id;setMusic(id);const g=games.find(x=>x[0]===id);if(!g){home();return}if(id==='valley')returnToValley=false;app.innerHTML='<main class="shell"><header class="game-header"><button id="home" class="iconbtn" aria-label="Go home">🏠</button><h1>'+g[1]+' '+g[3]+'</h1><div class="spacer"></div>'+(returnToValley&&id!=='valley'?'<button id="backValley" class="secondary valley-return" aria-label="Return to Wonder Valley">🌳 Back to world</button>':'')+controls()+'</header><section class="game-panel" id="panel"></section></main>';document.querySelector('#home').onclick=()=>returnToValley?open('valley'):home();const back=document.querySelector('#backValley');if(back)back.onclick=()=>open('valley');bindControls();({sweet,art,dragon,race,pet,dress,bakery,ocean,valley})[id](document.querySelector('#panel'))}
function valley(p){const resume=valleyResume;valleyResume=null;cleanup=mountValley(p,{resume,get,put,reward,sound,speak,toast,getStars:()=>stars,setZoneMusic:zone=>{if(current==='valley')musicPlayer.setGame('valley:'+zone)},openGame:(id,mode,resume)=>{returnToValley=id!=='valley';valleyResume=resume||null;open(id,mode)}})}

function celebrate(title,desc,next){const m=document.createElement('div');m.className='modal';m.innerHTML='<div class="modal-card"><div class="big">🌟</div><h2>'+title+'</h2><p>'+desc+'</p>'+btn('▶ Play again','again','primary')+' '+btn(returnToValley?'🌳 Back to world':'🏠 Home','modalhome')+'</div>';document.body.append(m);m.querySelector('#again').onclick=()=>{m.remove();next()};m.querySelector('#modalhome').onclick=()=>{m.remove();returnToValley?open('valley'):home()}}
function sweet(p){
 const N=6,fruit=['Strawberry','Lemon','Blueberry','Apple','Orange','Grape'],colors=['#f37ca3','#f5c659','#8db5fb','#91d876','#ffa365','#bf91ef'];let board=[],pick=-1,busy=false,score=Math.max(0,Math.min(17,+get('sweet-score',0)||0)),level=Math.max(1,+get('sweet-level',1)||1),hintTimer,alive=true,down=null,combo=0;
 cleanup=()=>{alive=false;clearTimeout(hintTimer)};const rand=()=>Math.floor(Math.random()*fruit.length);
 function matches(b){const hit=new Set();for(let i=0;i<N*N;i++){if(i%N<N-2&&b[i]===b[i+1]&&b[i]===b[i+2])for(let j=0;j<3;j++)hit.add(i+j);if(i<N*(N-2)&&b[i]===b[i+N]&&b[i]===b[i+N*2])for(let j=0;j<3;j++)hit.add(i+j*N)}return [...hit]}
 function adjacent(a,b){return a>=0&&b>=0&&a<N*N&&b<N*N&&(Math.abs(a-b)===N||(Math.floor(a/N)===Math.floor(b/N)&&Math.abs(a-b)===1))}
 function swap(b,a,c){[b[a],b[c]]=[b[c],b[a]]}
 function hint(){for(let a=0;a<N*N;a++)for(const b of [a+1,a+N])if(adjacent(a,b)){swap(board,a,b);const yes=matches(board).length;swap(board,a,b);if(yes)return[a,b]}return null}
 function init(){do{board=[];for(let i=0;i<N*N;i++){let q;do{q=rand()}while((i%N>=2&&board[i-1]===q&&board[i-2]===q)||(i>=2*N&&board[i-N]===q&&board[i-2*N]===q));board.push(q)}}while(!hint())}
 p.classList.add('sweet-panel');
 p.innerHTML='<div class="sweet-stage"><div class="sweet-layout"><div class="sweet-quest"><div class="sweet-level"><span>Level</span><strong id="level">'+level+'</strong></div><div class="sweet-goal"><div class="sweet-fruit-row" aria-hidden="true"><img src="assets/sweet-fruit-0.webp" alt=""><img src="assets/sweet-fruit-1.webp" alt=""><img src="assets/sweet-fruit-3.webp" alt=""></div><h2>Collect fruit!</h2><div class="sweet-count"><strong id="score">'+score+'</strong><span> / 18</span></div><div class="sweet-meter" role="progressbar" aria-label="Fruit collected" aria-valuemin="0" aria-valuemax="18" aria-valuenow="'+score+'"><i id="bar"></i></div><div class="sweet-goal-stars" aria-hidden="true"><span>★</span><span>★</span><span>★</span></div></div><div class="sweet-actions">'+btn('✨ Hint','hint')+btn('↻ New board','shuffle')+'</div></div><div class="sweet-play"><div class="sweet-instruction">Match three or more!</div><div class="sweet-board-wrap"><div class="board sweet-board" id="board" aria-label="Six by six fruit matching board"></div><div class="sweet-effects" aria-hidden="true"></div></div><div id="sweetStatus" class="sweet-status" role="status" aria-live="polite">Tap or swipe two fruit to swap.</div></div></div></div>';
 const el=p.querySelector('#board'),fx=p.querySelector('.sweet-effects'),status=p.querySelector('#sweetStatus'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const wait=ms=>new Promise(r=>setTimeout(r,reduced?Math.min(25,ms):ms));
 function updateHUD(){p.querySelector('#score').textContent=Math.min(18,score);p.querySelector('#level').textContent=level;p.querySelector('#bar').style.width=Math.min(100,score/18*100)+'%';p.querySelector('.sweet-meter').setAttribute('aria-valuenow',Math.min(18,score));p.querySelectorAll('.sweet-goal-stars span').forEach((s,i)=>s.classList.toggle('earned',score>=(i+1)*6))}
 function render(falls=null){if(!alive)return;el.innerHTML=board.map((v,i)=>'<button aria-label="'+fruit[v]+' tile '+(i+1)+'" aria-pressed="'+(pick===i)+'" data-fruit="'+v+'" data-i="'+i+'" class="tile sweet-tile '+(pick===i?'pick':'')+'"><img draggable="false" alt="" class="sweet-piece '+(falls?.[i]?'sweet-drop':'')+'" style="--fall:'+(-(falls?.[i]||0)*100)+'%;--drop-time:'+Math.min(410,220+(falls?.[i]||0)*35)+'ms" src="assets/sweet-fruit-'+v+'.webp"></button>').join('');updateHUD();clearTimeout(hintTimer);hintTimer=setTimeout(()=>{if(!busy)showHint()},5200)}
 function showHint(){if(!alive||busy)return;const h=hint();el.querySelectorAll('.hint').forEach(e=>e.classList.remove('hint'));if(h){h.forEach(i=>el.children[i]?.classList.add('hint'));status.textContent='Try the glowing fruit!';sound()}}
 function select(i){pick=pick===i?-1:i;el.querySelectorAll('.hint').forEach(e=>e.classList.remove('hint'));Array.from(el.children).forEach((node,j)=>{node.classList.toggle('pick',j===pick);node.setAttribute('aria-pressed',j===pick)});sound();clearTimeout(hintTimer);hintTimer=setTimeout(showHint,5300)}
 function burst(hits){if(reduced)return;let r=fx.getBoundingClientRect();for(const i of hits){const t=el.children[i],tr=t.getBoundingClientRect(),v=board[i],x=tr.x+tr.width/2-r.x,y=tr.y+tr.height/2-r.y;for(let j=0;j<7;j++){const particle=document.createElement('i');particle.className='sweet-particle';const a=j*2*Math.PI/7+Math.random()*.25,dist=25+Math.random()*38;particle.style.cssText='left:'+x+'px;top:'+y+'px;--dx:'+Math.cos(a)*dist+'px;--dy:'+Math.sin(a)*dist+'px;--spark:'+colors[v]+';--rot:'+Math.floor(Math.random()*200)+'deg';particle.textContent=j%3===0?'✦':'•';fx.append(particle);setTimeout(()=>particle.remove(),620)}}}
 async function slide(a,b){if(reduced)return;const ta=el.children[a],tb=el.children[b],ia=ta?.querySelector('img'),ib=tb?.querySelector('img');if(!ia||!ib)return;let ra=ta.getBoundingClientRect(),rb=tb.getBoundingClientRect(),dx=rb.x-ra.x,dy=rb.y-ra.y;ta.classList.add('moving');tb.classList.add('moving');if(ia.animate&&ib.animate){let opts={duration:205,easing:'cubic-bezier(.2,.7,.3,1)',fill:'forwards'},a1=ia.animate([{transform:'translate(0,0) scale(1)'},{transform:'translate('+dx+'px,'+dy+'px) scale(1.08)'}],opts),a2=ib.animate([{transform:'translate(0,0) scale(1)'},{transform:'translate('+(-dx)+'px,'+(-dy)+'px) scale(1.08)'}],opts);await Promise.allSettled([a1.finished,a2.finished])}else await wait(190)}
 function setBusy(v){busy=v;p.querySelector('#hint').disabled=v;p.querySelector('#shuffle').disabled=v;el.classList.toggle('busy',v)}
 async function move(a,b){
  if(busy||!adjacent(a,b))return;setBusy(true);pick=-1;clearTimeout(hintTimer);el.querySelectorAll('.hint,.pick').forEach(e=>e.classList.remove('hint','pick'));await slide(a,b);if(!alive)return;swap(board,a,b);render();let hit=matches(board);
  if(!hit.length){status.textContent='Almost! Try another pair.';await wait(100);if(!alive)return;await slide(a,b);if(!alive)return;swap(board,a,b);setBusy(false);render();sound();return}
  combo=0;
  while(hit.length&&alive){combo++;status.textContent=combo>1?'✨ Sweet combo ×'+combo+'!':hit.length>=5?'🌟 Super splash! +'+hit.length:'Lovely match! +'+hit.length;burst(hit);hit.forEach(i=>el.children[i]?.classList.add('pop'));score+=hit.length;updateHUD();sound(combo>1?'win':'pop');await wait(300);if(!alive)return;
   const falls=Array(N*N).fill(0);for(let col=0;col<N;col++){let remain=[];for(let r=N-1;r>=0;r--)if(!hit.includes(r*N+col))remain.push({v:board[r*N+col],r});let missing=N-remain.length;for(let r=N-1;r>=0;r--){const old=remain.shift();board[r*N+col]=old?.v??rand();falls[r*N+col]=old?r-old.r:missing}}
   render(falls);await wait(430);if(!alive)return;hit=matches(board);
  }
  if(!alive)return;setBusy(false);
  if(score>=18){score=0;level++;put('sweet-level',level);put('sweet-score',0);reward(3);status.textContent='🌟 Sweet success! Next level!';p.querySelector('.sweet-level').classList.add('sweet-win');setTimeout(()=>{if(alive)p.querySelector('.sweet-level').classList.remove('sweet-win')},800);init()}else{put('sweet-score',score);if(!hint()){init();status.textContent='A fresh board for you!'}}
  render();
 }
 el.addEventListener('pointerdown',e=>{const t=e.target.closest('[data-i]');if(t&&!busy){e.preventDefault();down={i:+t.dataset.i,x:e.clientX,y:e.clientY};el.setPointerCapture(e.pointerId)}});
 el.addEventListener('pointerup',e=>{if(!down||busy)return;const {i,x,y}=down;down=null;const dx=e.clientX-x,dy=e.clientY-y;if(Math.max(Math.abs(dx),Math.abs(dy))>15){let j=i+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*N);if(adjacent(i,j))move(i,j);return}if(pick>=0&&adjacent(pick,i))move(pick,i);else select(i)});
 el.addEventListener('pointercancel',()=>down=null);
 el.addEventListener('keydown',e=>{if(!busy&&(e.key==='Enter'||e.key===' ')){e.preventDefault();const i=+e.target.dataset.i;if(pick>=0&&adjacent(pick,i))move(pick,i);else select(i)}});
 p.querySelector('#hint').onclick=showHint;p.querySelector('#shuffle').onclick=()=>{if(!busy){init();pick=-1;render();status.textContent='A fresh board for you!';sound('pop')}};init();render();
}
function art(p){
 const categories=[
  {id:'animals',name:'Cute animals',icon:'🐾',color:'#ffdfd6',old:[[1,'Kitty']],names:['Playful puppy','Little bunny','Baby panda','Baby elephant','Baby giraffe','Sleepy koala','Baby lion','Little fox','Penguin']},
  {id:'magic',name:'Magic & fairytales',icon:'🪄',color:'#e8d9ff',old:[[0,'Unicorn'],[4,'Rainbow']],names:['Little fairy','Fairytale castle','Baby dragon','Princess','Mermaid','Magic potion','Flying horse','Fairy house','Moon and stars']},
  {id:'travel',name:'Things that go',icon:'🚗',color:'#d7eaff',old:[[2,'Rocket'],[6,'Car']],names:['Airplane','Steam train','Sailboat','School bus','Tractor','Hot air balloon','Helicopter','Fire truck','Submarine']},
  {id:'nature',name:'Nature & ocean',icon:'🌼',color:'#d6f3e0',old:[[3,'Turtle'],[5,'Butterfly']],names:['Dolphin','Octopus','Seahorse','Bumblebee','Ladybug','Frog','Owl','Snail','Tropical fish']},
  {id:'dinos',name:'Dinosaur world',icon:'🦕',color:'#f1e4bc',old:[[7,'Dinosaur']],names:['Triceratops','Stegosaurus','Baby T. rex','Long-neck dinosaur','Flying dinosaur','Ankylosaurus','Hatching dinosaur','Parasaurolophus','Spinosaurus']},
  {id:'treats',name:'Sweet treats',icon:'🧁',color:'#ffdaec',old:[],names:['Cupcake','Ice cream','Donut','Strawberry','Birthday cake','Popsicle','Waffle','Cookie','Watermelon']}
 ];
 const pages=categories.flatMap(cat=>[...cat.old.map(([i,name])=>({id:'classic-'+i,name,category:cat.id,src:'assets/color-'+i+'.webp'})),...cat.names.map((name,i)=>({id:cat.id+'-'+i,name,category:cat.id,src:'assets/art-book-'+cat.id+'.webp',slot:i}))]);
 const blank={id:'blank',name:'Blank canvas',category:'blank'};
 const palette=['#f46999','#e94372','#ff885f','#ffd550','#fff0a1','#97d36d','#3dbb88','#62d8d6','#4eb4ef','#467bdc','#9376f4','#c784e4','#a463bf','#dcac75','#8c5a42','#5f456e','#323340','#ffffff'];
 const drawingTools=[['fill','🪣','Fill'],['pencil','✏️','Pencil'],['paint','🖌️','Paint'],['marker','🖍️','Crayon'],['rainbow','🌈','Rainbow'],['glitter','✨','Glitter'],['sticker','🌟','Stickers'],['eraser','🧽','Eraser']];
 const stickers=['🌟','💖','🦋','🌈','🌸','🍓','🎀','🐾','🍄','💎','🧁','☀️'];
 p.classList.add('premium-art');
 p.innerHTML='<div class="art-library" id="artLibrary"><div class="art-library-top"><div><h2>Pick a picture</h2><p>'+pages.length+' coloring pages to discover</p></div><div class="art-top-actions"><button class="secondary" id="myArt">🖼 My creations</button><button class="secondary" id="resumeArt" hidden>↩ Keep coloring</button></div></div><div id="artCategories" class="art-categories" aria-label="Picture categories"></div><div class="art-book-heading"><div><h3 id="artCategoryName"></h3><span id="artCount"></span></div><button id="surpriseArt" class="secondary">🎲 Surprise me</button></div><div id="pictures" class="art-books"></div><button class="art-blank secondary" id="blankArt"><span>＋</span> Draw your own picture</button></div><div class="art-editor" id="artEditor" hidden><header class="art-editor-top"><button id="chooseArt" class="secondary">‹ Pictures</button><div><strong id="artTitle"></strong><span id="artStatus" aria-live="polite"></span></div><button id="save" class="primary">💾 Save</button></header><div class="art-workspace"><div class="art-paper-wrap"><canvas id="paper" class="artwork" width="720" height="540" aria-label="Coloring canvas"></canvas><div class="art-paper-actions"><button id="undo" class="secondary">↩ Undo</button><button id="clear" class="secondary">↻ Start over</button></div></div><aside class="art-supplies"><h3>Art supplies</h3><div id="tools" class="art-tools"></div><h3>Colors</h3><div id="colors" class="art-palette"></div><div id="stickerTray" class="art-sticker-tray" hidden><h3>Pick a sticker</h3><div id="stickerChoices"></div></div><label class="art-size">Brush size <input id="size" type="range" min="3" max="45" value="14" aria-label="Brush size"><span id="brushSize"></span></label></aside></div></div><div class="art-own" id="artOwn" hidden><div class="art-library-top"><div><h2>My creations</h2><p>Your saved masterpieces</p></div><button id="backToArt" class="secondary">‹ Pictures</button></div><div class="gallery art-saved" id="saved"></div><p id="emptyArt" class="art-empty">Your masterpieces will appear here when you save a picture!</p></div>';
 const cv=p.querySelector('canvas'),ctx=cv.getContext('2d',{willReadFrequently:true});
 // Keep an untouched template behind the editable drawing. The eraser samples it directly.
 const original=document.createElement('canvas');original.width=cv.width;original.height=cv.height;const originalCtx=original.getContext('2d');
 let color=palette[0],tool='fill',pic=null,cat=categories[0].id,history=[],drawing=false,last,changed=false,sticker=0,loadingPage=false,loadToken=0,alive=true,savedSource=null;
 const $=id=>p.querySelector('#'+id),pageArt=new Map();
 function imageFor(src){if(!pageArt.has(src)){const im=new Image();im.src=src;pageArt.set(src,im)}return pageArt.get(src)}
 function show(view){$('artLibrary').hidden=view!=='library';$('artEditor').hidden=view!=='editor';$('artOwn').hidden=view!=='own';$('resumeArt').hidden=!pic;window.scrollTo({top:0,behavior:'instant'})}
 function select(){p.querySelectorAll('[data-color]').forEach(b=>b.classList.toggle('selected',b.dataset.color===color));p.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('selected',b.dataset.tool===tool));p.querySelectorAll('[data-sticker]').forEach(b=>b.classList.toggle('selected',+b.dataset.sticker===sticker));$('stickerTray').hidden=tool!=='sticker';$('brushSize').style.setProperty('--brush',Math.min(32,+$('size').value)+'px')}
 function thumb(page){if(page.slot===undefined)return '<img loading="lazy" src="'+page.src+'" alt="">';return '<span class="art-book-thumb" aria-hidden="true" style="background-image:url('+page.src+');background-position:'+(page.slot%3*50)+'% '+(Math.floor(page.slot/3)*50)+'%"></span>'}
 function renderLibrary(){const category=categories.find(x=>x.id===cat),list=pages.filter(x=>x.category===cat);$('artCategories').innerHTML=categories.map(item=>'<button class="art-category '+(item.id===cat?'active':'')+'" style="--category:'+item.color+'" data-category="'+item.id+'" aria-pressed="'+(cat===item.id)+'"><span>'+item.icon+'</span><strong>'+item.name+'</strong><small>'+pages.filter(x=>x.category===item.id).length+' pictures</small></button>').join('');$('artCategoryName').textContent=category.name;$('artCount').textContent=list.length+' pictures';$('pictures').style.setProperty('--category',category.color);$('pictures').innerHTML=list.map(page=>'<button class="art-book" data-page="'+page.id+'">'+thumb(page)+'<strong>'+page.name+'</strong><span class="art-book-play">Color it ›</span></button>').join('');p.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{cat=b.dataset.category;renderLibrary();sound()});p.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>openPicture(pages.find(x=>x.id===b.dataset.page)))}
 function storedArt(){const list=get('gallery',[]);return Array.isArray(list)?list.map(entry=>typeof entry==='string'?{image:entry,page:null}:entry).filter(entry=>entry&&typeof entry.image==='string'):[]}
 function saveArt(announce=true){
  if(loadingPage||!pic)return false;const list=storedArt(),src=cv.toDataURL('image/jpeg',.84),entry={image:src,page:pic.id==='blank'||pic.src?pic.id:null};
  if(list[0]?.image!==src)list.unshift(entry);
  if(put('gallery',list.slice(0,12))){if(changed&&announce)reward(1);changed=false;if(announce){$('artStatus').textContent='Saved!';toast('Saved to your creations!');sound('pop')}return true}if(announce)toast('Gallery is full');return false
 }
 function openPicture(page){if(pic?.id===page.id&&!savedSource){show('editor');return}if(changed&&!saveArt(false)){toast('Please save your picture before choosing another.');show('editor');return}pic=page;savedSource=null;history=[];changed=false;$('artTitle').textContent=pic.name;show('editor');drawPic();sound('pop')}
 function drawPic(useSaved=true){
  const token=++loadToken;loadingPage=false;originalCtx.fillStyle='white';originalCtx.fillRect(0,0,720,540);ctx.drawImage(original,0,0);$('artStatus').textContent='';
  if(!pic)return;
  const baseSource=pic.src||(!pages.some(x=>x.id===pic.id)&&pic.id!=='blank'?savedSource:null);
  const overlay=useSaved?savedSource:null;
  const valid=()=>alive&&token===loadToken;
  function ready(src,callback){if(!src){callback(null);return}const im=imageFor(src);if(im.complete)callback(im.naturalWidth?im:null);else{loadingPage=true;$('artStatus').textContent='Getting your picture ready…';im.addEventListener('load',()=>{if(valid())callback(im)},{once:true});im.addEventListener('error',()=>{if(valid())callback(null)},{once:true})}}
  function finish(){if(!valid())return;loadingPage=false;$('artStatus').textContent=''}
  ready(baseSource,im=>{
   if(!valid())return;
   if(im){if(pic.slot===undefined)originalCtx.drawImage(im,0,0,720,540);else{const w=im.naturalWidth/3,h=im.naturalHeight/3,x=pic.slot%3*w,y=Math.floor(pic.slot/3)*h;const scale=Math.min(720/w,540/h),dw=w*scale,dh=h*scale;originalCtx.drawImage(im,x,y,w,h,(720-dw)/2,(540-dh)/2,dw,dh)}}
   ctx.drawImage(original,0,0);
   if(baseSource&&!im){loadingPage=false;$('artStatus').textContent='Picture unavailable. Try another.';return}
   if(overlay&&overlay!==baseSource)ready(overlay,saved=>{if(!valid())return;if(saved)ctx.drawImage(saved,0,0,720,540);finish()});else finish();
  });
 }
 function renderSaved(){const list=storedArt();$('saved').replaceChildren(...list.map((entry,i)=>{const b=document.createElement('button');b.className='art-saved-card';const im=document.createElement('img');im.src=entry.image;im.alt='Saved drawing '+(i+1);b.append(im);b.onclick=()=>{if(changed&&!saveArt(false)){toast('Please save your picture first.');return}pic=entry.page==='blank'?blank:pages.find(x=>x.id===entry.page)||{id:'saved-'+i,name:'My creation'};savedSource=entry.image;history=[];changed=false;$('artTitle').textContent=pic.name;show('editor');drawPic()};return b}));$('emptyArt').hidden=list.length>0;show('own')}
 $('colors').innerHTML=palette.map(c=>'<button class="swatch" aria-label="Color '+c+'" style="background:'+c+'" data-color="'+c+'"></button>').join('');
 $('tools').innerHTML=drawingTools.map(([v,icon,name])=>'<button class="art-tool" data-tool="'+v+'"><span>'+icon+'</span>'+name+'</button>').join('');
 $('stickerChoices').innerHTML=stickers.map((s,i)=>'<button class="secondary" data-sticker="'+i+'" aria-label="Sticker '+s+'">'+s+'</button>').join('');
 $('size').oninput=select;
 $('chooseArt').onclick=()=>{renderLibrary();show('library');sound()};
 $('resumeArt').onclick=()=>show('editor');
 $('myArt').onclick=renderSaved;$('backToArt').onclick=()=>show('library');
 $('blankArt').onclick=()=>openPicture(blank);
 $('surpriseArt').onclick=()=>{const list=pages.filter(x=>x.category===cat&&x.id!==pic?.id);openPicture(list[Math.floor(Math.random()*list.length)])};
 p.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{color=b.dataset.color;select();sound()});
 p.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{tool=b.dataset.tool;select();sound()});
 p.querySelectorAll('[data-sticker]').forEach(b=>b.onclick=()=>{sticker=+b.dataset.sticker;select();sound()});
function snapshot(){history.push(ctx.getImageData(0,0,720,540));if(history.length>10)history.shift()}
function pos(e){const r=cv.getBoundingClientRect();return{x:Math.max(0,Math.min(719,Math.floor((e.clientX-r.left)*720/r.width))),y:Math.max(0,Math.min(539,Math.floor((e.clientY-r.top)*540/r.height)))}}
function fill(x,y){const im=ctx.getImageData(0,0,720,540),d=im.data,start=(y*720+x)*4,old=[d[start],d[start+1],d[start+2]],val=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));if(old.every((v,i)=>Math.abs(v-val[i])<5)||old.every(v=>v<85))return;let stack=[y*720+x],seen=new Uint8Array(720*540);seen[stack[0]]=1;while(stack.length){let i=stack.pop(),j=i*4;if(Math.max(...old.map((v,k)=>Math.abs(v-d[j+k])))>48)continue;d[j]=val[0];d[j+1]=val[1];d[j+2]=val[2];for(const n of [i%720?i-1:-1,i%720<719?i+1:-1,i-720,i+720])if(n>=0&&n<seen.length&&!seen[n]){seen[n]=1;stack.push(n)}}ctx.putImageData(im,0,0)}
function stroke(a,b){const size=+p.querySelector('#size').value;ctx.lineCap='round';ctx.lineJoin='round';ctx.globalAlpha=tool==='paint'?.7:tool==='marker'?.65:1;ctx.strokeStyle=tool==='rainbow'?'hsl('+((Date.now()/8)%360)+' 90% 60%)':tool==='eraser'?ctx.createPattern(original,'no-repeat'):color;ctx.lineWidth=tool==='pencil'?Math.max(2,size/3):size;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x+.01,b.y+.01);ctx.stroke();ctx.globalAlpha=1;if(tool==='glitter'){for(let i=0;i<8;i++){ctx.fillStyle=['#ffd64d','#fff','#e7a1ff','#6edcff'][i%4];ctx.beginPath();ctx.arc(b.x+(Math.random()-.5)*size*1.8,b.y+(Math.random()-.5)*size*1.8,1+Math.random()*3,0,7);ctx.fill()}}}
cv.onpointerdown=e=>{if(loadingPage)return;cv.setPointerCapture(e.pointerId);snapshot();const q=pos(e);changed=true;$('artStatus').textContent='';if(tool==='fill'){fill(q.x,q.y);sound('pop')}else if(tool==='sticker'){ctx.font='48px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(stickers[sticker],q.x,q.y);sound('pop')}else{drawing=true;last=q;stroke(q,q)}};cv.onpointermove=e=>{if(drawing){let q=pos(e);stroke(last,q);last=q}};cv.onpointerup=cv.onpointercancel=()=>drawing=false;
 $('undo').onclick=()=>{if(loadingPage)return;const im=history.pop();if(im){ctx.putImageData(im,0,0);changed=true}};
 $('clear').onclick=()=>{if(loadingPage)return;snapshot();changed=true;drawPic(false)};
 $('save').onclick=()=>saveArt();
 renderLibrary();select();show('library');cleanup=()=>{alive=false;loadToken++;if(changed)saveArt(false)};
}
function dragon(p){
 p.classList.add('premium-puzzle');const dragonScenery=studioArt('dragon-landscapes'),dragonTreat=studioArt('sweet-fruit-3');
 const W=900,H=506;let unlocked=Math.max(1,Math.min(999,+get('dragon-level',1)||1)),level=unlocked,config,state,solution,starsAt,got,frame,alive=true,last=performance.now(),acc=0,prev=null,guide=false,guideIndex=0,particles=[],result='',voiceDone=false,dragonTickle=0;
 p.innerHTML='<div class="dragon-top"><div><strong id="dragonTitle"></strong><span id="dragonTip"></span></div><label class="dragon-level-label">Level <select id="levelPicker" aria-label="Choose unlocked level"></select></label></div><canvas class="canvas-game dragon-stage" width="'+W+'" height="'+H+'" aria-label="Cut the ribbons to feed the dragon. Tap or swipe a ribbon."></canvas><div class="dragon-controls"><span class="pill" id="dlevel">☆ ☆ ☆</span>'+btn('✂️ Cut ribbon','cut','primary')+btn('💡 Show me','guide')+btn('↻ Try again','reset')+btn('Next →','next','primary')+'</div><p class="creative-hint" id="dragonStatus" aria-live="polite"></p>';
 const cv=p.querySelector('canvas'),{c,shape,ellipse,line,rounded,gradient,star,text}=studioPainter(cv);
 const themes=[['#bcecff','#e9fbd6','#86c9aa','#7196d2'],['#e9dfff','#fce5f6','#b4d9c1','#ac8ad6'],['#fff0ca','#e4f9ec','#a3d7ab','#e6ab79']];
 const colors=['#a967d8','#ed91a4','#68b9c8'];
 const setStatus=s=>{p.querySelector('#dragonStatus').textContent=s};
 function picker(){p.querySelector('#levelPicker').innerHTML=Array.from({length:unlocked},(_,i)=>'<option value="'+(i+1)+'" '+(i+1===level?'selected':'')+'>'+(i+1)+'</option>').join('')}
 function reset(useGuide=false){config=levelFor(level);state=createState(config);solution=solve(config);starsAt=starsFor(config,solution);got=new Set();particles=[];result='';voiceDone=false;guide=useGuide&&!!solution;guideIndex=0;acc=0;last=performance.now();p.querySelector('#dragonTitle').textContent=config.name;p.querySelector('#dragonTip').textContent=config.pads?.length?'Bounce the treat off the mushroom!':config.moving?'Watch where the dragon moves!':config.anchors.length>1?'Choose which ribbon to cut first.':level===1?'Tap or swipe the ribbon!':'Let the treat swing, then cut!';p.querySelector('#dlevel').textContent='☆ ☆ ☆';p.querySelector('#next').hidden=true;p.querySelector('#cut').disabled=false;p.querySelector('#guide').disabled=false;setStatus(guide?'Follow the glowing ribbon. Watch how it works!':'Feed the little dragon and collect the stars.');picker()}
 function puff(x,y,icon='✦',n=10){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*135,vy:-35-Math.random()*120,age:0,life:.5+Math.random()*.6,icon})}
 function cut(i){if(cutRope(state,i)){const a=config.anchors[i];puff((a[0]+state.x)/2,(a[1]+state.y)/2,'✦',8);sound('pop');if(!state.active.some(Boolean))p.querySelector('#cut').disabled=true}}
 function update(dt){if(state.won||state.missed)return;
  if(guide&&solution){while(guideIndex<solution.schedule.length&&state.time+DT/2>=solution.schedule[guideIndex].time){cut(solution.schedule[guideIndex].index);guideIndex++}}
  step(config,state,dt);
  starsAt.forEach((q,i)=>{if(!got.has(i)&&Math.hypot(q[0]-state.x,q[1]-state.y)<49){got.add(i);puff(q[0],q[1]);sound('pop');p.querySelector('#dlevel').textContent=Array.from({length:3},(_,j)=>j<got.size?'⭐':'☆').join(' ')}});
  if(state.won&&!voiceDone){voiceDone=true;result='won';let newLevel=level>=unlocked;if(newLevel){unlocked=Math.min(999,level+1);put('dragon-level',unlocked);reward(Math.max(1,got.size));}else sound('win');const t=targetAt(config,state.time);puff(t.x,t.y-20,'♥',20);sound('giggle');speak('Yummy! Wonderful job!');setStatus('Yummy! You did it! '+got.size+' of 3 stars');p.querySelector('#next').hidden=false;p.querySelector('#guide').disabled=true;picker()}
  if(state.missed&&!voiceDone){voiceDone=true;result='miss';setStatus('That was close! Try another way, or tap Show me.');speak('Try again! You can do it.');p.querySelector('#cut').disabled=true}
 }
 function draw(now,dt){let world=Math.floor((level-1)/4)%themes.length,theme=themes[world];if(!paintSceneRow(c,dragonScenery,world,W,H)){c.fillStyle=gradient(0,0,0,H,theme[0],theme[1]);c.fillRect(0,0,W,H);
  for(let i=0;i<5;i++){const x=((i*235+now/125)%1100)-100,y=65+(i%3)*47;ellipse(x,y,60,20,'#fff9');ellipse(x-24,y-8,24,27,'#fff9');ellipse(x+10,y-13,31,33,'#fff9')}
  for(let i=0;i<7;i++)ellipse(i*152,461,134,82,i%2?theme[2]:'#b9e4c0');
  c.fillStyle=gradient(0,443,0,H,'#98dbad','#65b998');c.fillRect(0,456,W,50);
  for(let i=0;i<10;i++){let x=35+i*95;ellipse(x,473,3.5,14,'#e3f8c8');ellipse(x+6,478,3,8,'#e3f8c8');if(i%2===0){for(let k=0;k<5;k++)ellipse(x+Math.cos(k*1.256)*7,465+Math.sin(k*1.256)*7,5,5,'#ffe6f1');ellipse(x,465,4,4,'#ffd76e')}}
  }
  // Quiet magical ambience, kept away from the interactive ropes.
  for(let i=0;i<12;i++){let x=(i*83+Math.sin(now/1900+i)*18)%W,y=38+(i%4)*96+Math.cos(now/1200+i)*6;c.globalAlpha=.25+Math.sin(now/470+i)*.13;star(x,y,3.5,'#fff7c8');c.globalAlpha=1}
  for(const pad of config.pads||[]){ellipse(pad.x,pad.y+39,pad.w*.46,10,'#508c6e2b');rounded(pad.x-15,pad.y+3,30,44,12,gradient(pad.x-15,pad.y,pad.x+15,pad.y+47,'#fff3c2','#e5b67a'));ellipse(pad.x,pad.y,pad.w/2,22,gradient(pad.x,pad.y-22,pad.x,pad.y+20,'#ffc2d4','#e982af'),'#fff4',2);for(let j=-1;j<=1;j++)ellipse(pad.x+j*pad.w*.24,pad.y-6,8,5,'#fff7e7');text(pad.vx>0?'➜':'⬅',pad.x,pad.y+25,19,'#835da2')}
  for(let i=0;i<starsAt.length;i++)if(!got.has(i)){const [x,y]=starsAt[i];ellipse(x,y,24+Math.sin(now/260+i)*3,24+Math.sin(now/260+i)*3,'#ffeb9866');star(x,y,17,'#ffe076');star(x-3,y-4,8,'#fff9ce')}
  const target=targetAt(config,state.time);drawBabyDragon(c,target.x,target.y+33,now,state.won||now<dragonTickle,state.won||Math.hypot(target.x-state.x,target.y-state.y)<155);
  const recommended=solution?.schedule.find(q=>state.active[q.index])?.index;
  config.anchors.forEach(([x,y],i)=>{if(state.active[i]){const activeHint=guide&&solution?.schedule[guideIndex]?.index===i;line(activeHint?'#fff6ad':'#fff9',activeHint?17:13,q=>{q.moveTo(x,y);q.lineTo(state.x,state.y)});line(colors[i],7,q=>{q.moveTo(x,y);q.lineTo(state.x,state.y)});for(let f=.12;f<.95;f+=.10){let dx=state.x-x,dy=state.y-y,len=Math.hypot(dx,dy)||1;let px=x+dx*f,py=y+dy*f;line('#ffffff77',2,q=>{q.moveTo(px-dy/len*4,py+dx/len*4);q.lineTo(px+dy/len*4,py-dx/len*4)})}ellipse(x,y,16,16,'#fff9','#fff',2);ellipse(x,y,9,9,colors[i]);if((guide&&activeHint)||(!guide&&level===1))text('✂',x+(state.x-x)*.53+22,y+(state.y-y)*.53,28,'#7752a7')}else{ellipse(x,y,12,12,'#fff8');line(colors[i]+'77',5,q=>{q.moveTo(x,y);q.lineTo(x,y+20)})}});
  if(!state.won&&!state.missed){if(artReady(dragonTreat)){ellipse(state.x,state.y+22,17,5,'#513c6a25');c.drawImage(dragonTreat,state.x-32,state.y-32,64,64)}else{ellipse(state.x,state.y+4,25,23,'#79507d26');ellipse(state.x,state.y,23,23,gradient(state.x-18,state.y-20,state.x+19,state.y+24,'#ffb274','#ee687d'),'#fff9',2);ellipse(state.x-8,state.y-9,8,6,'#fff8');shape('#65b68d',q=>{q.moveTo(state.x,state.y-19);q.quadraticCurveTo(state.x+4,state.y-37,state.x+19,state.y-28);q.quadraticCurveTo(state.x+9,state.y-18,state.x,state.y-19)});line('#855c5c',3,q=>{q.moveTo(state.x,state.y-18);q.lineTo(state.x-3,state.y-30)})}}
  if(state.won){text('Yum!',target.x,target.y-102,39,'#7859a1');star(target.x-72,target.y-85,13,'#ffda65');star(target.x+72,target.y-85,13,'#ffda65')}
  if(state.missed){rounded(310,95,280,70,27,'#fff9ed','#fff');text('Let’s try again! 💗',450,131,26,'#8b69a9')}
  particles=particles.filter(q=>q.age<q.life);for(const q of particles){q.age+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=90*dt;c.globalAlpha=Math.max(0,1-q.age/q.life);text(q.icon,q.x,q.y,24,q.icon==='♥'?'#ec88ad':'#fff1b0');c.globalAlpha=1}
 }
 function animate(now){if(!alive)return;const dt=Math.min(.08,(now-last)/1000);last=now;acc+=dt;while(acc>=DT){update(DT);acc-=DT}draw(now,dt);frame=requestAnimationFrame(animate)}
 function point(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
 function distance(q,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(q.x-a.x-dx*t,q.y-a.y-dy*t)}
 function crossed(a,b,d,e){const cross=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);return Math.max(Math.min(a.x,b.x),Math.min(d.x,e.x))<=Math.min(Math.max(a.x,b.x),Math.max(d.x,e.x))&&Math.max(Math.min(a.y,b.y),Math.min(d.y,e.y))<=Math.min(Math.max(a.y,b.y),Math.max(d.y,e.y))&&cross(a,b,d)*cross(a,b,e)<=0&&cross(d,e,a)*cross(d,e,b)<=0}
 function touch(q,old){let hit=-1,best=23;config.anchors.forEach(([x,y],i)=>{if(!state.active[i])return;let a={x,y},d=distance(q,a,state);if(old&&crossed(old,q,a,state))d=0;if(d<best){best=d;hit=i}});if(hit>=0){guide=false;cut(hit)}}
 cv.onpointerdown=e=>{prev=point(e);cv.setPointerCapture(e.pointerId);touch(prev,null);if(Math.hypot(prev.x-targetAt(config,state.time).x,prev.y-config.target[1])<80){dragonTickle=performance.now()+950;puff(prev.x,prev.y,'♥',10);sound('giggle');speak('Hee hee!')}};cv.onpointermove=e=>{if(prev){let q=point(e);touch(q,prev);prev=q}};cv.onpointerup=cv.onpointercancel=()=>prev=null;
 p.querySelector('#cut').onclick=()=>{guide=false;let i=solution?.schedule.find(q=>state.active[q.index])?.index??state.active.findIndex(Boolean);if(i>=0)cut(i)};
 p.querySelector('#reset').onclick=()=>reset();p.querySelector('#guide').onclick=()=>reset(true);p.querySelector('#next').onclick=()=>{if(state.won){level=Math.min(unlocked,level+1);reset()}};p.querySelector('#levelPicker').onchange=e=>{level=+e.target.value;reset()};
 reset();frame=requestAnimationFrame(animate);cleanup=()=>{alive=false;cancelAnimationFrame(frame)}
}
// Reusable soft, painted cartoon shapes for the two creative playrooms.
function studioPainter(canvas){
 const c=canvas.getContext('2d');
 function gradient(x,y,x2,y2,a,b){const g=c.createLinearGradient(x,y,x2,y2);g.addColorStop(0,a);g.addColorStop(1,b);return g}
 function ellipse(x,y,rx,ry,fill,stroke=null,lw=3){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
 function rounded(x,y,w,h,r,fill,stroke=null){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=3;c.stroke()}}
 function shape(fill,fn,stroke=null,lw=3){c.beginPath();fn(c);c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
 function line(color,lw,fn){c.beginPath();fn(c);c.strokeStyle=color;c.lineWidth=lw;c.lineCap='round';c.lineJoin='round';c.stroke()}
 function text(value,x,y,size=25,color='#51426e'){c.font='900 '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(value,x,y)}
 function star(x,y,r,color='#ffd35c'){shape(color,p=>{for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;let xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr;i?p.lineTo(xx,yy):p.moveTo(xx,yy)}})}
 return {c,gradient,ellipse,rounded,shape,line,text,star};
}
// Premium studio art, shared between the two character games.
const studioArtCache=new Map();
function studioArt(name){if(!studioArtCache.has(name)){let im=new Image();im.src='assets/'+name+'.webp';studioArtCache.set(name,im)}return studioArtCache.get(name)}
function artReady(im){return !!(im?.complete&&im.naturalWidth)}
function studioIcon(slot,cls='studio-prop'){return '<span aria-hidden="true" class="'+cls+'" style="background-position:'+(slot%4*100/3)+'% '+(Math.floor(slot/4)*100/3)+'%"></span>'}
function studioAccessory(slot){return '<span aria-hidden="true" class="studio-accessory" style="background-position:'+(slot%3*50)+'% '+(Math.floor(slot/3)*100)+'%"></span>'}
function roomIcon(name){return '<span aria-hidden="true" class="studio-room-thumb" style="background-image:url(assets/'+name+'.webp)"></span>'}
function paintProp(c,slot,x,y,size){const im=studioArt('studio-props');if(!artReady(im))return false;const w=im.naturalWidth/4,h=im.naturalHeight/4;c.drawImage(im,slot%4*w,Math.floor(slot/4)*h,w,h,x-size/2,y-size/2,size,size);return true}
function paintAccessory(c,slot,x,y,w,h=w){const im=studioArt('style-accessory-atlas');if(!artReady(im))return false;const sw=im.naturalWidth/3,sh=im.naturalHeight/2;c.drawImage(im,slot%3*sw,Math.floor(slot/3)*sh,sw,sh,x-w/2,y-h/2,w,h);return true}
function paintSceneRow(c,im,row,w,h,shift=0){if(!artReady(im))return false;const sw=im.naturalWidth,sh=im.naturalHeight/3;const scale=Math.max((w+Math.abs(shift)*2)/sw,h/sh),dw=sw*scale,dh=sh*scale;c.drawImage(im,0,row*sh,sw,sh,(w-dw)/2+shift,(h-dh)/2,dw,dh);return true}
function paintGridProp(c,im,slot,x,y,w,h=w){if(!artReady(im))return false;const sw=im.naturalWidth/2,sh=im.naturalHeight/2;c.drawImage(im,slot%2*sw,Math.floor(slot/2)*sh,sw,sh,x-w/2,y-h,w,h);return true}
function paintBackdrop(c,im,w=720,h=540){if(!artReady(im))return false;const z=Math.max(w/im.naturalWidth,h/im.naturalHeight),sw=w/z,sh=h/z;c.drawImage(im,(im.naturalWidth-sw)/2,(im.naturalHeight-sh)/2,sw,sh,0,0,w,h);return true}

function pet(p){
 const animals=[['Kitten','🐱','#eab78b','#f5d8bb'],['Puppy','🐶','#c79571','#f6dfbd'],['Bunny','🐰','#b4d9ca','#e7f9ec'],['Panda','🐼','#e9e7f2','#fff'],['Dragon','🐲','#84d0af','#ceefc6']];
 const rooms=[['Kitchen','🍓','#ffdfd8','#efd6fb','pet-room-0'],['Pet spa','🫧','#dcf6e6','#b3dfdc','pet-room-1'],['Play garden','🌼','#dbf1ff','#b4d7f6','pet-room-2'],['Bedroom','🌙','#e4deff','#c6b8f4','pet-room-3']];
 const roomArt=rooms.map(r=>studioArt(r[4]));const styleSlots=[0,1,-1,2,-1,-1,0,3,1];const unlocks={6:5,7:12,8:20};
 const petToolSlots={feed:0,bath:4,play:8};studioArt('studio-props');studioArt('style-accessory-atlas');
 const categories=[['feed','🍓','Feed'],['bath','🫧','Bath'],['play','🧸','Play'],['style','🎀','Dress'],['sleep','🌙','Sleep'],['room','🏡','Room']];
 const opts={feed:[['🍓','Berry'],['🥕','Carrot'],['🍎','Apple'],['🥛','Pet drink']],bath:[['🧼','Soap'],['🚿','Rinse'],['🧴','Bubbles'],['🧽','Dry']],play:[['⚽','Ball'],['🧸','Teddy'],['🪶','Feather'],['💖','Cuddle']],style:[['🎀','Bow'],['👑','Crown'],['🧢','Cap'],['🌸','Flower'],['🧣','Scarf'],['✨','None'],['🌈','Rainbow bow'],['🦋','Butterfly clip'],['👑','Royal tiara']],sleep:[['🌙','Bedtime'],['☀️','Wake up']],room:rooms.map(x=>[x[1],x[0]])};
 const defaults={animal:0,room:0,style:5,sleep:false,names:{}};let state={...defaults,...get('pet-paradise',{})};state.animal=Math.max(0,Math.min(4,state.animal|0));state.room=state.sleep?3:0;state.style=Math.max(0,Math.min(8,state.style|0));if(unlocks[state.style]&&stars<unlocks[state.style])state.style=5;let tab=state.sleep?'sleep':'feed',selected=0,particles=[],action='',actionUntil=0,care=Math.max(0,Math.min(3,+get('pet-care-step',0)||0)),soap=false,drag=null,frame,alive=true,ball=null,toolFx=null,bubbles=[],hint='Pick a treat, then tap your pet!',gaze={x:0,y:0},gazeTarget={x:0,y:0},lookUntil=0;
 p.classList.add('creative-panel','premium-studio','premium-pet');p.innerHTML='<div class="pet-picker" id="animals"></div><div class="pet-name-row"><label for="petName">Pet name</label><input id="petName" maxlength="20" placeholder="Name your pet" autocomplete="off"></div><div class="creative-grid"><div class="studio-main"><div class="studio-scene-label"><span id="petScene"></span><span class="care-meter" id="careMeter" aria-label="Care progress"></span></div><canvas width="720" height="540" class="creative-stage" aria-label="Interactive pet playroom"></canvas><p class="creative-hint" id="petHint"></p></div><aside class="creative-side"><h2 class="creative-title">Care & play</h2><div class="creative-tabs" id="petTabs"></div><div class="creative-options" id="petOptions"></div><div class="pet-actions">'+btn('💗 Pet cuddle','cuddle','primary')+'</div></aside></div>';
 const cv=p.querySelector('canvas'),P=studioPainter(cv),{c,gradient,ellipse,rounded,shape,line,text,star}=P;
 function save(){put('pet-paradise',state)}
 function setRoom(i){state.room=i;soap=false;bubbles=[];ball=null;toolFx=null;if(i!==3)state.sleep=false;save()}
 function careHUD(){p.querySelector('#careMeter').innerHTML='Care '+Array.from({length:4},(_,i)=>'<span class="'+(i<care?'filled':'')+'">♥</span>').join('');p.querySelector('#petScene').textContent=rooms[state.room][0]}
 function petOptionArt(i,ic){if(tab in petToolSlots)return studioIcon(petToolSlots[tab]+i);if(tab==='room')return roomIcon(rooms[i][4]);if(tab==='style'&&styleSlots[i]>=0)return studioAccessory(styleSlots[i]);return '<span>'+ic+'</span>'}
 state.names=state.names&&typeof state.names==='object'?state.names:{};function petName(){return state.names[state.animal]||animals[state.animal][0]}
 p.querySelector('#petName').oninput=e=>{state.names[state.animal]=e.target.value.slice(0,20);save()};
 function renderControls(){
  p.querySelector('#animals').innerHTML=animals.map(([name,icon],i)=>'<button class="secondary pet-portrait '+(i===state.animal?'selected':'')+'" data-animal="'+i+'"><img src="assets/pet-mascot-'+i+'.webp" alt="">'+name+'</button>').join('');
  p.querySelector('#petTabs').innerHTML=categories.map(([id,icon,name])=>'<button class="secondary '+(id===tab?'selected':'')+'" data-pet-tab="'+id+'">'+(id in petToolSlots?studioIcon(petToolSlots[id],'studio-prop studio-tab-icon'):id==='style'?studioAccessory(0):id==='sleep'?roomIcon(rooms[3][4]):roomIcon(rooms[state.room][4]))+name+'</button>').join('');
  p.querySelector('#petOptions').innerHTML=opts[tab].map(([ic,name],i)=>{const lock=tab==='style'&&unlocks[i]&&stars<unlocks[i];return '<button class="creative-choice '+(i===selected?'selected':'')+(lock?' studio-locked':'')+'" data-pet-option="'+i+'" '+(lock?'aria-label="'+name+', unlocks at '+unlocks[i]+' stars"':'')+'>'+petOptionArt(i,ic)+name+(lock?'<small>🔒 '+unlocks[i]+' ⭐</small>':'')+'</button>'}).join('');
  p.querySelector('#petHint').textContent=hint;careHUD();p.querySelector('#petName').value=state.names[state.animal]||'';
  p.querySelectorAll('[data-animal]').forEach(b=>b.onclick=()=>{state.animal=+b.dataset.animal;state.sleep=false;soap=false;bubbles=[];save();sound();burst('♡',360,230,7);renderControls()});
  p.querySelectorAll('[data-pet-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.petTab;if(tab==='feed')setRoom(0);else if(tab==='bath')setRoom(1);else if(tab==='play')setRoom(2);else if(tab==='sleep')setRoom(3);selected=tab==='style'?state.style:tab==='room'?state.room:0;hint=({feed:'Pick a treat, then tap your pet!',bath:'Pick soap or rinse and rub your pet!',play:'Pick a toy and tap or swipe the playroom!',style:'Try on a cute accessory!',sleep:'Tuck your pet in or wake them up!',room:'Choose a cozy room!'})[tab];sound();renderControls()});
  p.querySelectorAll('[data-pet-option]').forEach(b=>b.onclick=()=>{const next=+b.dataset.petOption;if(tab==='style'&&unlocks[next]&&stars<unlocks[next]){toast('Collect '+unlocks[next]+' stars to unlock!');sound();return}selected=next;if(tab==='room'){setRoom(selected);hint='Welcome to the '+rooms[selected][0].toLowerCase()+'!';burst('✦',360,220,10)}else if(tab==='style'){state.style=selected;save();burst('♡',360,180,8)}else if(tab==='sleep'){state.sleep=selected===0;save();burst(state.sleep?'Z':'✦',360,180,7);hint=state.sleep?'Sweet dreams!':'Good morning!'}else hint=tab==='feed'?'Tap your pet to feed '+opts[tab][selected][1]+'!':tab==='bath'?'Swipe on your pet!':'Tap or swipe to play!';sound();renderControls()});
 }
 function burst(symbol,x,y,n=10){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*180,vy:-40-Math.random()*150,age:0,life:.6+Math.random()*.7,symbol,size:16+Math.random()*12})}
 function careReward(){care++;if(care===4){care=0;reward(1);toast('Wonderful caring! ⭐');if(tab==='style')renderControls()}else sound('pop');put('pet-care-step',care);careHUD()}
 function interact(q){
  state.sleep=false;save();actionUntil=performance.now()+1100;
  if(tab==='feed'){action='yum';toolFx={slot:selected,x:q.x,y:q.y,t:performance.now(),feed:true};burst('♡',360,200,7);hint='Yummy! '+petName()+' loves it!';speak('Yummy!');careReward()}
  else if(tab==='bath'){if(selected===0||selected===2){soap=true;action='bath';toolFx={slot:4+selected,x:q.x,y:q.y,t:performance.now()};for(let i=0;i<8;i++)bubbles.push({x:q.x+(Math.random()-.5)*120,y:q.y+(Math.random()-.5)*90,r:10+Math.random()*16,phase:Math.random()*6});burst('○',q.x,q.y,8);hint='So many bubbles! Try rinsing.'}else if(selected===1){soap=false;bubbles=[];action='bath';toolFx={slot:5,x:q.x,y:q.y,t:performance.now()};burst('💧',q.x,q.y,13);hint='Fresh and clean!';careReward()}else{soap=false;bubbles=[];toolFx={slot:7,x:q.x,y:q.y,t:performance.now()};burst('✦',q.x,q.y,10);hint='Snug and dry!';careReward()}}
  else if(tab==='play'){action='happy';if(selected===0){ball={x:q.x,y:q.y,t:performance.now()};hint='Whee! Catch the ball!'}else{toolFx={slot:8+selected,x:q.x,y:q.y,t:performance.now()};burst('♡',q.x,q.y,7);hint='So much fun!'}careReward()}
  else{action='happy';burst('♡',360,225,8);hint='Lots of love!';careReward()}
  p.querySelector('#petHint').textContent=hint
 }
 function pt(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*720/r.width,y:(e.clientY-r.top)*540/r.height}}
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=pt(e);gazeTarget={x:Math.max(-1,Math.min(1,(drag.x-360)/160)),y:Math.max(-1,Math.min(1,(drag.y-270)/160))};lookUntil=performance.now()+1700;if(tab==='bath'){let i=bubbles.findIndex(b=>Math.hypot(b.x-drag.x,b.y-drag.y)<b.r+9);if(i>=0){bubbles.splice(i,1);burst('✦',drag.x,drag.y,4);sound('pop');return}}interact(drag)};
 cv.onpointermove=e=>{let q=pt(e);gazeTarget={x:Math.max(-1,Math.min(1,(q.x-360)/160)),y:Math.max(-1,Math.min(1,(q.y-270)/160))};lookUntil=performance.now()+1800;if(!drag)return;if(Math.hypot(q.x-drag.x,q.y-drag.y)<18)return;drag=q;
  if(tab==='bath'){toolFx={slot:4+selected,x:q.x,y:q.y,t:performance.now()};burst(selected===1?'💧':'○',q.x,q.y,3);if(soap&&bubbles.length<35)bubbles.push({x:q.x,y:q.y,r:10+Math.random()*12,phase:Math.random()*6})}
  if(tab==='play'){action='happy';actionUntil=performance.now()+650;if(selected===0)ball={x:q.x,y:q.y,t:performance.now()};else if(selected===2||selected===1){toolFx={slot:8+selected,x:q.x,y:q.y,t:performance.now()};burst('♡',q.x,q.y,2)}}
 };
 cv.onpointerup=cv.onpointercancel=()=>drag=null;
 p.querySelector('#cuddle').onclick=()=>{action='happy';actionUntil=performance.now()+1100;burst('♡',360,215,12);hint='Big cuddles!';p.querySelector('#petHint').textContent=hint;speak('Big cuddles!');sound('giggle');careReward()};
 // Coordinates are on the 350px reference sprite, calibrated to each pet's head.
 // The accessory is drawn within the pet's own transform so it follows every hop and sway.
 const petFit=[
  {head:[182,65,150],bow:[226,65,120,-.16],clip:[239,91,99,-.18],neck:[184,221,136]},
  {head:[183,55,156],bow:[225,66,123,-.14],clip:[240,88,99,-.15],neck:[184,213,139]},
  {head:[178,59,143],bow:[217,59,114,-.13],clip:[230,84,94,-.17],neck:[178,216,126]},
  {head:[175,59,156],bow:[222,59,120,-.12],clip:[238,88,98,-.18],neck:[176,223,140]},
  {head:[185,74,150],bow:[233,73,121,-.14],clip:[245,96,98,-.16],neck:[184,211,135]}
 ];
 function drawPetWear(animal,style,side){
  if(style===5)return;
  const fit=petFit[animal],isCrown=style===1||style===8,headwear=isCrown||style===2;
  const [x,y,w,angle=0]=headwear?fit.head:style===4?fit.neck:style===0||style===6?fit.bow:fit.clip;
  c.save();c.translate((x-175)*side/350,(y-335)*side/350);c.scale(side/350,side/350);c.rotate(angle);
  // A broad, curved base makes the crown sit against the fur, not hover above it.
  if(isCrown){
   const size=w*(style===8?1.08:1);
   c.save();c.shadowColor='#50302455';c.shadowBlur=5;c.shadowOffsetY=3;
   paintAccessory(c,1,0,-size*.245,size,size);c.restore();
  }else if(style===2){
   // Soft baseball cap with a curved fitted band and dimensional visor.
   const k=w/140;c.scale(k,k);
   ellipse(0,-2,61,11,'#55336c48');
   shape(gradient(-45,-65,45,4,'#bda0ff','#7353bf'),q=>{q.moveTo(-66,-4);q.bezierCurveTo(-67,-44,-43,-77,1,-77);q.bezierCurveTo(44,-77,67,-47,65,-4);q.quadraticCurveTo(0,12,-66,-4)});
   line('#e8ddff90',2.8,q=>{q.moveTo(1,-72);q.quadraticCurveTo(-24,-49,-21,-8)});
   line('#6849ae70',2.4,q=>{q.moveTo(1,-72);q.quadraticCurveTo(28,-50,28,-8)});
   ellipse(0,-76,7,4.5,'#7556c5');
   shape(gradient(0,-8,0,24,'#a48aef','#5d40a8'),q=>{q.moveTo(-66,-5);q.quadraticCurveTo(1,-19,65,-5);q.quadraticCurveTo(88,9,69,19);q.quadraticCurveTo(7,30,-64,11);q.quadraticCurveTo(-80,4,-66,-5)});
   line('#dacbff',2.4,q=>{q.moveTo(-60,5);q.quadraticCurveTo(0,20,65,12)});
   star(0,-40,13,'#ffe393');
  }else if(style===4){
   const k=w/140;c.scale(k,k);
   shape(gradient(-60,-13,60,32,'#fcb9d8','#d95c9f'),q=>{q.moveTo(-69,-6);q.quadraticCurveTo(0,23,69,-6);q.lineTo(64,16);q.quadraticCurveTo(0,43,-64,16);q.closePath()});
   shape(gradient(0,17,12,80,'#eca0cf','#b94f91'),q=>{q.moveTo(26,19);q.lineTo(52,16);q.quadraticCurveTo(72,44,57,75);q.lineTo(41,65);q.lineTo(30,75);q.quadraticCurveTo(41,45,26,19)});
   rounded(20,15,31,25,10,gradient(20,15,51,40,'#ffc5dd','#d16c9f'));
   line('#ffdef0',3,q=>{q.moveTo(-58,7);q.quadraticCurveTo(-15,27,17,24)});
  }else{
   const slot=styleSlots[style],size=w*(style===6?1.13:1);
   c.save();c.shadowColor='#50302444';c.shadowBlur=4;c.shadowOffsetY=2;
   paintAccessory(c,slot,0,0,size,size);c.restore();
  }
  c.restore();
 }
 function drawPet(t){
  const sprite=characterSprites.pets[state.animal];
  if(sprite?.complete&&sprite.naturalWidth){
   const reacting=t<actionUntil, happy=reacting&&(action==='happy'||action==='yum');
   if(t>lookUntil)gazeTarget={x:Math.sin(t/2100)*.2,y:0};gaze.x+=(gazeTarget.x-gaze.x)*.09;gaze.y+=(gazeTarget.y-gaze.y)*.09;const jump=happy?-Math.abs(Math.sin((actionUntil-t)/115))*(action==='yum'?9:26):0, bob=state.sleep?0:Math.sin(t/480)*3.5+jump;
   ellipse(360,466,127,12,'#85628432');
   c.save();c.translate(360,469+bob);c.rotate(state.sleep?-.11:Math.sin(t/850)*(happy?.045:.012));const breathe=1+Math.sin(t/450)*.012;
   c.scale(breathe,1/breathe);const side=350;const blink=state.sleep?1:blinkAmount(t,state.animal);drawBlinking(c,sprite,petEyes[state.animal],blink,-side/2,-side+15,side,side,state.sleep?null:{t,amount:happy?11:3});if(blink<.15&&!state.sleep)gazeEyes(c,sprite,petEyes[state.animal],gaze,-side/2,-side+15,side,side);
   if(soap){for(let i=0;i<21;i++){let x=Math.sin(i*2.68)*120,y=-60+Math.cos(i*3.1)*78;let r=10+(i%4)*5;ellipse(x,y,r,r,'#eaf9ffd4','#a8dce6',1.8);ellipse(x-r*.32,y-r*.38,r*.22,r*.22,'#fff');ellipse(x+r*.32,y+r*.27,r*.12,r*.12,'#f5cfff')}}
   drawPetWear(state.animal,state.style,side);
   if(reacting&&action==='yum'){text('♥',95,-208,30,'#f3a3c3')}
   if(state.sleep){rounded(-114,-110,228,112,36,gradient(0,-110,0,2,'#d8c4ff','#a88cdf'));for(let i=0;i<6;i++)star(-85+i*34,-54,10,'#fff2b6');for(let j=0;j<3;j++)text('Z',103+j*18,-245-j*22-Math.sin(t/500+j)*10,20+j*5,'#8871c0')}
   c.restore();return;
  }
  const a=animals[state.animal],fur=a[2],light=a[3],dark=state.animal===3?'#6e627e':'#8d6b79';const y=state.sleep?35:Math.sin(t/470)*3+(action==='happy'&&t<actionUntil?Math.sin(t/80)*7:0);
  c.save();c.translate(360,315+y);
  ellipse(0,151,150,21,'#78619c29');
  const body=gradient(-90,-40,90,150,light,fur),head=gradient(-100,-120,100,45,light,fur);
  if(state.animal!==2)shape(fur,q=>{q.moveTo(70,89);q.bezierCurveTo(168,115,179,-7,124,10);q.bezierCurveTo(105,17,153,55,67,51)});
  ellipse(0,63,98,108,body);ellipse(0,91,62,65,light);
  ellipse(-64,142,44,27,fur);ellipse(64,142,44,27,fur);ellipse(-76,70,29,42,fur);ellipse(76,70,29,42,fur);
  if(state.animal===2){ellipse(-53,-143,27,79,fur);ellipse(53,-143,27,79,fur);ellipse(-53,-145,15,60,'#f3a5bc');ellipse(53,-145,15,60,'#f3a5bc')}
  else if(state.animal===0){for(let side of [-1,1]){shape(fur,q=>{q.moveTo(side*87,-60);q.lineTo(side*96,-155);q.quadraticCurveTo(side*53,-145,side*34,-92)});shape('#f2a9b8',q=>{q.moveTo(side*77,-73);q.lineTo(side*84,-132);q.lineTo(side*45,-90)})}}
  else if(state.animal===1){ellipse(-91,-64,32,73,'#95674e');ellipse(91,-64,32,73,'#95674e')}
  else if(state.animal===3){ellipse(-80,-110,41,40,dark);ellipse(80,-110,41,40,dark)}
  else{for(let side of [-1,1]){shape('#f4c88e',q=>{q.moveTo(side*34,-96);q.lineTo(side*49,-157);q.quadraticCurveTo(side*77,-137,side*76,-92)});shape('#60b8a5',q=>{q.moveTo(side*84,70);q.quadraticCurveTo(side*153,9,side*150,101);q.lineTo(side*98,106)})}}
  ellipse(0,-34,113,95,head);ellipse(-58,0,25,12,'#ef91aa88');ellipse(58,0,25,12,'#ef91aa88');
  const blink=state.sleep||Math.sin(t/1270)>.985;if(state.animal===3){ellipse(-43,-35,32,38,'#6e627e');ellipse(43,-35,32,38,'#6e627e')}
  for(let side of [-1,1]){let x=side*44;if(blink)line('#4e3d5b',5,q=>{q.moveTo(x-14,-35);q.quadraticCurveTo(x,-20,x+14,-35)});else{ellipse(x,-37,20,27,'#fff');ellipse(x,-34,14,20,'#554052');ellipse(x-4,-40,5,6,'#fff');ellipse(x+5,-28,2,2,'#fff')}}
  ellipse(0,-8,34,25,state.animal===3?'#fff':light);ellipse(0,-13,10,7,dark);
  if(action==='yum'&&t<actionUntil){ellipse(0,10,16,13,'#694153');ellipse(0,17,10,6,'#f38caf')}else line('#68485d',4,q=>{q.moveTo(-15,6);q.quadraticCurveTo(0,20,15,6)});
  if(state.animal===0)for(let side of [-1,1])for(let i=0;i<3;i++)line('#ac7d8588',2,q=>{q.moveTo(side*65,1+i*9);q.lineTo(side*105,-4+i*15)});
  if(soap){for(let i=0;i<15;i++){let x=Math.sin(i*2.7)*85,z=35+Math.cos(i*3.1)*85;ellipse(x,z,13+(i%4)*4,13+(i%4)*4,'#ffffffb9','#b5dbe7',2);ellipse(x-4,z-5,4,4,'#fff')}}
  if(state.style!==5){let v=opts.style[state.style]?.[0];if(v)text(v,state.style===4?0:52,state.style===4?45:-105,60)}
  if(state.sleep){rounded(-115,48,230,103,28,'#b9a0ec');for(let i=0;i<7;i++)star(-90+i*29,87,8,'#fff6cf');text('Z z',100,-110,30,'#8871c0')}
  c.restore();
 }
 let last=performance.now();function draw(t){if(!alive)return;let dt=Math.min(.12,(t-last)/1000);last=t;const room=rooms[state.room];if(!paintBackdrop(c,roomArt[state.room])){c.fillStyle=gradient(0,0,720,540,room[2],room[3]);c.fillRect(0,0,720,540)}
  if(!state.sleep){for(let i=0;i<7;i++){let x=70+i*95+Math.sin(t/1450+i)*16,y=50+i%3*52+Math.cos(t/1150+i)*9;star(x,y,3+Math.sin(t/600+i)*2,'#fff8ca')}}
  if(state.room===2){for(let i=0;i<2;i++){let x=75+i*570+Math.sin(t/1500+i)*43,y=120+i*80+Math.cos(t/900+i)*30,r=5+Math.abs(Math.sin(t/140))*6;ellipse(x-r,y,r,7,'#f5b2dcbb');ellipse(x+r,y,r,7,'#e1b9f5bb');ellipse(x,y,2,8,'#8b69a6')}}
  drawPet(t);
  // Set the selected 3D tool nearby, and animate it through the action.
  if(tab in petToolSlots&&!state.sleep){const slot=petToolSlots[tab]+selected;ellipse(103,474,47,11,'#84618e28');paintProp(c,slot,103,446,100)}
  if(ball){let elapsed=(t-ball.t)/1000;if(elapsed<2){let yy=ball.y-Math.abs(Math.sin(elapsed*6))*85;paintProp(c,8,ball.x+(360-ball.x)*Math.min(1,elapsed),yy,73)}else ball=null}
  if(toolFx){const elapsed=(t-toolFx.t)/1000;if(elapsed<1.1){const f=Math.min(1,elapsed/.65);let x=toolFx.feed?toolFx.x+(360-toolFx.x)*f:toolFx.x,y=toolFx.feed?toolFx.y+(281-toolFx.y)*f:toolFx.y;paintProp(c,toolFx.slot,x,y,toolFx.feed?77*(1-Math.max(0,f-.5)*1.6):85)}else toolFx=null}
  for(const b of bubbles){b.y-=dt*12;b.x+=Math.sin(t/550+b.phase)*dt*11;ellipse(b.x,b.y,b.r,b.r,'#edfaff8c','#c0e7ef',1.8);ellipse(b.x-b.r*.3,b.y-b.r*.35,b.r*.24,b.r*.22,'#fff')}bubbles=bubbles.filter(b=>b.y>15);
  for(const q of particles){q.age+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;c.globalAlpha=Math.max(0,1-q.age/q.life);text(q.symbol,q.x,q.y,q.size,q.symbol==='♡'?'#e95e9e':'#fff');c.globalAlpha=1}particles=particles.filter(q=>q.age<q.life);frame=requestAnimationFrame(draw)
 }
 renderControls();frame=requestAnimationFrame(draw);cleanup=()=>{alive=false;cancelAnimationFrame(frame)}
}
function dress(p){
 const person=selectedAvatar(get(AVATAR_KEY,'girl'));if(person==='boy')boyDress(p);else girlDress(p);
 const switcher=document.createElement('div');switcher.className='avatar-switch';switcher.innerHTML='<button data-avatar-kind="girl" aria-pressed="'+(person==='girl')+'"><img src="assets/dress.webp" alt=""> <span>Girl</span></button><button data-avatar-kind="boy" aria-pressed="'+(person==='boy')+'"><img src="assets/boy-portrait.webp" alt=""> <span>Boy</span></button>';
 p.prepend(switcher);switcher.querySelectorAll('[data-avatar-kind]').forEach(b=>b.onclick=()=>{const kind=b.dataset.avatarKind;if(kind===person)return;put(AVATAR_KEY,kind);cleanup();cleanup=()=>{};p.classList.remove('premium-boy');p.replaceChildren();dress(p);sound('pop')});
}
function boyDress(p){
 let style=normalizeBoy(get(BOY_KEY,{})),cat='outfit',spin=0,targetSpin=0,animation=0,alive=true,raf,renderer;let drag=null;
 const tabs=[['hair','💇','Hair'],['hairColor','🎨','Hair color'],['skin','🧸','Skin tone'],['outfit','👕','Outfit'],['shoes','👟','Shoes'],['accessory','🧢','Accessories']];
 const palette={hairColor:BOY_HAIRS,skin:BOY_SKINS,outfit:BOY_COLORS,shoes:BOY_SHOES},symbols={hair:['🌟','〰️','🌀','⚡','✂️','☁️'],outfit:['🧥','☀️','⚓','🧢','⭐','🌙','🧥','🚀','🌊','🌞','⚽','🌈'],accessory:['✨','🧢','👑','🎵','👓','⭐']};
 p.classList.add('premium-studio','premium-dress','premium-boy');p.innerHTML='<div class="creative-grid"><div class="studio-main"><div class="studio-scene-label"><span>Explorer boutique</span><span class="studio-scene-note">12 outfits</span></div><div class="boy-stage"><canvas class="creative-stage" aria-label="3D boy character preview"></canvas><img id="boyFallback" src="assets/boy-portrait.webp" alt="Boy explorer" hidden></div><p class="creative-hint" id="boyHint">Swipe to turn your character around!</p><div class="photo-actions"><button id="boySpin" class="secondary">↻ Spin</button><button id="boyDance" class="secondary">🎵 Dance</button></div></div><aside class="creative-side"><h2 class="creative-title">Explorer closet</h2><div class="creative-tabs" id="boyTabs"></div><div class="creative-options" id="boyChoices"></div><div class="pet-actions"><button id="boyRandom" class="secondary">🎲 Surprise</button><button id="boySave" class="primary">💖 Save look</button><button id="boyReset" class="secondary">↺ Reset</button></div></aside></div>';
 const $=id=>p.querySelector('#'+id),cv=p.querySelector('canvas'),save=()=>put(BOY_KEY,style);
 function render(){ $('boyTabs').innerHTML=tabs.map(([id,ic,name])=>'<button class="secondary creative-tab '+(cat===id?'selected':'')+'" data-boy-cat="'+id+'"><span>'+ic+'</span>'+name+'</button>').join('');$('boyChoices').innerHTML=BOY_CHOICES[cat].map((name,i)=>'<button class="creative-choice '+(style[cat]===i?'selected':'')+'" data-boy-option="'+i+'">'+(palette[cat]?'<span class="boy-swatch" style="--swatch:'+palette[cat][i]+'">'+(symbols[cat]?.[i]||'')+'</span>':'<span class="boy-symbol">'+symbols[cat][i]+'</span>')+name+'</button>').join('');p.querySelectorAll('[data-boy-cat]').forEach(b=>b.onclick=()=>{cat=b.dataset.boyCat;render()});p.querySelectorAll('[data-boy-option]').forEach(b=>b.onclick=()=>{style[cat]=+b.dataset.boyOption;save();$('boyHint').textContent=BOY_CHOICES[cat][style[cat]]+' — lovely choice!';sound('pop');render()})}
 try{renderer=createAvatarRenderer(cv,{transparent:true})}catch{cv.hidden=true;$('boyFallback').hidden=false;$('boyHint').textContent='3D preview unavailable; you can still save your look.'}
 const stage=avatarBatch();avatarPart(stage,'cylinder','#c8b6d5',0,.02,0,1.35,.04,1.35);avatarPart(stage,'disc','#f7e9df',0,.07,0,1.2,.02,1.2);
 cv.onpointerdown=e=>{drag=e.clientX;cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(drag===null)return;targetSpin+=(e.clientX-drag)*.012;drag=e.clientX};cv.onpointerup=cv.onpointercancel=()=>{drag=null};
 $('boySpin').onclick=()=>{targetSpin+=Math.PI*2;sound('whoosh')};$('boyDance').onclick=()=>{animation=performance.now()+4200;sound('giggle')};$('boyRandom').onclick=()=>{for(const [k,v] of Object.entries(BOY_CHOICES))style[k]=Math.floor(Math.random()*v.length);save();render();sound('pop')};$('boyReset').onclick=()=>{style=normalizeBoy();save();render()};$('boySave').onclick=()=>{save();put(AVATAR_KEY,'boy');toast('Your explorer look is saved!');sound('win')};
 function draw(now){if(!alive||!renderer)return;spin+=(targetSpin-spin)*.10;const t=now/1000,b=avatarBatch(),dancing=now<animation;drawAvatar(b,0,dancing?Math.abs(Math.sin(t*5))*.07:0,0,spin+(dancing?Math.sin(t*2)*.14:0),style,t,0,{dance:dancing});renderer.render(stage,b,{eye:[0,2.06,5.05],target:[0,1.15,0],indoor:true,fov:.62},0);raf=requestAnimationFrame(draw)}render();if(renderer)raf=requestAnimationFrame(draw);cleanup=()=>{alive=false;cancelAnimationFrame(raf);renderer?.dispose()}
}
function girlDress(p){
 const cats=[['hair','💇','Hairstyle'],['hairColor','🎨','Hair color'],['skin','🧸','Skin tone'],['makeup','💄','Makeup'],['nails','💅','Nail polish'],['outfit','👗','Outfit'],['shoes','👟','Shoes'],['accessory','🎀','Accessories'],['scene','🌈','Room']];
 const choices={
 hair:[['✨','Bouncy curls'],['🎀','Ponytail'],['🌸','Flower bun'],['💫','Long waves'],['🧸','Cute bob'],['🌈','Twin braids']],
 hairColor:[['#453041','Deep brown'],['#925d46','Chestnut'],['#efc171','Golden'],['#b96647','Auburn'],['#ac84df','Lavender'],['#e885b2','Rose']],
 skin:[['#f6cfb0','Peach'],['#edb58b','Warm'],['#ce8c65','Honey'],['#ac6b50','Bronze'],['#85513e','Cocoa'],['#593a35','Deep']],
 makeup:[['✨','None'],['#f4a2af','Rosy cheeks'],['#b1a0eb','Lilac sparkle'],['#e66b91','Pink shimmer'],['#e6b95d','Golden glow'],['#76c8cb','Ocean magic']],
 nails:[['#ed88ad','Bubblegum'],['#b69aea','Lilac'],['#78c8bb','Mint'],['#f7ce64','Sunshine'],['#72b9e1','Sky'],['🌈','Rainbow']],
 outfit:[['👗','Fairy dress','#b699ef'],['🌼','Flower dress','#fac66c'],['🦋','Sky dress','#8ac6ec'],['💖','Party dress','#ef9fc6'],['⭐','Star overalls','#83c9aa'],['🦄','Rainbow skirt','#d8b0ed'],['👑','Rose princess','#edb1c7'],['✨','Starlight princess','#7794e9'],['🌙','Cozy pajamas','#bf9aef'],['🌞','Sunshine sundress','#f6ce75'],['💗','Playday outfit','#f4a4bd'],['🌈','Rainbow party','#dca9ef']],
 shoes:[['#ed9cb8','Pink flats'],['#b59ae7','Purple shoes'],['#fff0cf','Cream sneakers'],['#83c6ed','Blue sneakers'],['#e8bd63','Golden boots'],['#92ceac','Mint flats']],
 accessory:[['✨','None'],['🎀','Bow'],['👑','Crown'],['🌸','Flower'],['🦋','Butterfly'],['⭐','Star wand']],
 scene:[['#f4d3f0','Pink boutique'],['#d6e6ff','Sky boutique'],['#d5f3e0','Mint boutique'],['#ffe4c8','Peach boutique']]
 };
 let style={hair:0,hairColor:0,skin:2,makeup:0,nails:0,outfit:0,shoes:0,accessory:1,scene:0,...get('rainbow-dress',{})};
 for(const key of Object.keys(choices))style[key]=Math.max(0,Math.min(choices[key].length-1,style[key]|0));
 let cat='hair',alive=true,frame,spark=[],last=performance.now(),changed=false,reactUntil=performance.now()+1000,twirlUntil=0,runway=false,gesture='',gestureUntil=0,gestureStart=0;
 p.classList.add('creative-panel','premium-studio','premium-dress');p.innerHTML='<div class="tip">Mix, match, and make your own magical look!</div><div class="creative-grid"><div class="studio-main"><div class="studio-scene-label"><span id="dressScene">Magic boutique</span><span class="studio-scene-note">12 outfits</span></div><canvas width="720" height="540" class="creative-stage" aria-label="Dress-up doll and nail preview"></canvas><p class="creative-hint" id="dressHint">Pick a style to try it on!</p><div class="photo-actions">'+btn('📷 Photo booth','dressPhoto')+' '+btn('💃 Twirl','twirl')+' '+btn('✨ Runway','runway')+' '+btn('👋 Wave','wave')+' '+btn('💗 Kiss','kiss')+' '+btn('🎵 Dance','dance')+'</div></div><aside class="creative-side"><h2 class="creative-title">Style closet</h2><div class="creative-tabs" id="dressTabs"></div><div class="creative-options" id="dressOptions"></div><div class="pet-actions">'+btn('🎲 Surprise','random')+btn('💖 Save look','saveLook','primary')+btn('↺ Reset','resetLook')+'</div></aside></div>';
 const cv=p.querySelector('canvas'),{c,gradient,ellipse,rounded,shape,line,text,star}=studioPainter(cv);
 const makeSprite=(kind,n)=>Array(n).fill(studioArt('style-'+kind+'-atlas'));
 const rendered={head:makeSprite('head',6),outfit:[...makeSprite('outfit',6),...makeSprite('extra',6)],accessory:makeSprite('accessory',5)};
 const boutique=studioArt('dress-boutique'),runwayArt=studioArt('dress-runway');studioArt('studio-props');
 const spriteCache=new Map(),hairMaskCache=new Map();
 const handSprite=studioArt('style-hand');
 const handCache=new Map();
 function save(){put('rainbow-dress',style)}
 function optionArt(category,i,icon){
  if(category==='hair'||category==='outfit'||(category==='accessory'&&i>0)){const slot=category==='accessory'?i-1:i%6;const atlas=category==='hair'?'head':category==='outfit'&&i>=6?'extra':category;return '<span class="style-thumb style-atlas" style="background-image:url(assets/style-'+atlas+'-atlas.webp);background-position:'+(slot%3*50)+'% '+(Math.floor(slot/3)*100)+'%"></span>'}
  if(category==='scene')return '<span class="studio-scene-swatch" style="--scene-color:'+icon+'"></span>';if(category==='shoes'||category==='nails'||category==='makeup'){const prop=category==='shoes'?14:category==='nails'?13:12;return '<span class="studio-option-icon">'+studioIcon(prop)+(icon.startsWith('#')?'<i style="background:'+icon+'"></i>':'<i class="rainbow-swatch"></i>')+'</span>'}return icon.startsWith('#')?'<span class="color-dot" style="background:'+icon+'"></span>':'<span>'+icon+'</span>';
 }
 // Flood the original brunette pixels from the crown of the head. This reaches
 // connected front locks and bangs without picking up isolated face details.
 function connectedHairMask(data,w,h,styleIndex){
  if(hairMaskCache.has(styleIndex))return hairMaskCache.get(styleIndex);
  const n=w*h,valid=new Uint8Array(n),mask=new Uint8Array(n),queue=new Int32Array(n);let start=0,end=0;
  const eyes=dollEyes[styleIndex];
  // Three side-swept hairstyles have a brow touching the hairline. Separate
  // those tiny details explicitly so the front curls change color, not brows.
  const browPolygons={
   1:[[115,210],[118,202],[130,196],[145,191],[158,190],[162,194],[157,200],[142,201],[129,207],[120,216]],
   3:[[150,177],[154,167],[166,159],[181,153],[192,153],[197,157],[198,163],[192,166],[179,167],[165,171],[155,177]],
   4:[[132,185],[136,175],[147,166],[160,160],[173,158],[180,162],[180,167],[174,171],[161,173],[147,178],[137,185]]
  };
  const brow=browPolygons[styleIndex];
  function inBrow(x,y){
   if(!brow)return false;let inside=false;
   for(let i=0,j=brow.length-1;i<brow.length;j=i++){const [xi,yi]=brow[i],[xj,yj]=brow[j];if((yi>y)!=(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside}
   return inside;
  }
  for(let k=0;k<n;k++){
   const i=k*4,x=k%w,y=Math.floor(k/w),r=data[i],g=data[i+1],b=data[i+2],lum=.299*r+.587*g+.114*b;
   if(data[i+3]<20||r<g*1.02||g<b-4||r-g>72||g-b>48||lum>182)continue;
   // Restrict the pupil/lash zones, which have a similar brown color to the hair.
   if(eyes.some(([ex,ey])=>((x-ex)/45)**2+((y-ey)/49)**2<1)||inBrow(x,y))continue;
   valid[k]=1;if(y<h*.32){mask[k]=1;queue[end++]=k}
  }
  while(start<end){const k=queue[start++],x=k%w;for(const j of [x>0?k-1:-1,x<w-1?k+1:-1,k-w,k+w]){
   if(j>=0&&j<n&&valid[j]&&!mask[j]){mask[j]=1;queue[end++]=j}
  }}
  hairMaskCache.set(styleIndex,mask);return mask;
 }
 // Recolor the rendered art only when a choice changes, preserving the fabric and skin texture.
 function tintSprite(img,kind){
  const key=kind+'|'+(kind==='head'?style.hair+'|'+style.hairColor:style.outfit+'|'+style.shoes)+'|'+style.skin;
  if(spriteCache.has(key))return spriteCache.get(key);
  const canvas=document.createElement('canvas');canvas.width=img.naturalWidth/3;canvas.height=img.naturalHeight/2;const g=canvas.getContext('2d',{willReadFrequently:true});const slot=kind==='head'?style.hair:style.outfit%6;g.drawImage(img,slot%3*canvas.width,Math.floor(slot/3)*canvas.height,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
  const im=g.getImageData(0,0,canvas.width,canvas.height),d=im.data,w=canvas.width,h=canvas.height;
  const hairMask=kind==='head'?connectedHairMask(d,w,h,style.hair):null;
  const targetSkin=[[248,204,173],[237,181,142],[216,145,96],[174,111,78],[133,80,60],[95,58,47]][style.skin];
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  const hairRGB=rgb(choices.hairColor[style.hairColor][0]),shoeRGB=rgb(choices.shoes[style.shoes][0]),clamp=v=>Math.max(0,Math.min(255,v));
  for(let i=0;i<d.length;i+=4){
   if(d[i+3]<12)continue;
   const idx=i/4,x=(idx%w)/w,y=Math.floor(idx/w)/h,r=d[i],gg=d[i+1],b=d[i+2],lum=.299*r+.587*gg+.114*b;
   const fx=[.56,.48,.50,.55,.48,.50][style.hair],fy=[.59,.58,.58,.57,.55,.58][style.hair];
   const facial=Math.pow((x-fx)/.28,2)+Math.pow((y-fy)/.30,2)<1.13;
   const bodyRegion=(y<.16&&x>.37&&x<.63)||(y>.15&&y<.49&&(x<.34||x>.66))||(y>.56&&y<.84&&x>.28&&x<.72);
   const isSkin=r>105&&r-gg>26&&gg-b>10&&r-b>48&&r>gg*1.10;
   const isHair=kind==='head'&&(hairMask[idx]||(!facial&&r>gg*1.05&&gg>=b&&lum<150));
   if(isHair){
    if(style.hairColor!==0){const strength=hairMask[idx]?Math.max(.38,Math.min(1,(78-(r-gg))/17)):1;for(let j=0;j<3;j++)d[i+j]=clamp(d[i+j]*(1-strength)+(hairRGB[j]+(lum-83)*.95)*strength)}
   }else if(style.skin!==2&&isSkin&&((kind==='head'&&facial)||(kind==='body'&&bodyRegion))){
    const base=[216,145,96];for(let j=0;j<3;j++)d[i+j]=clamp(targetSkin[j]+(d[i+j]-base[j])*.8);
   }else if(kind==='body'&&y>.815&&!(style.outfit===0&&style.shoes===1)&&!(style.outfit>=6&&style.shoes===0)&&Math.max(r,gg,b)-Math.min(r,gg,b)>27&&!(isSkin&&y<.855)){
    for(let j=0;j<3;j++)d[i+j]=clamp(shoeRGB[j]+(lum-168)*.83);
   }
  }
  g.putImageData(im,0,0);spriteCache.set(key,canvas);if(spriteCache.size>18)spriteCache.delete(spriteCache.keys().next().value);return canvas;
 }
 // Rendered manicure close-up: preserve the sculpted shading and specular highlights.
 function manicureArt(){
  if(!handSprite.complete||!handSprite.naturalWidth)return null;
  const key=style.skin+'|'+style.nails;if(handCache.has(key))return handCache.get(key);
  const canvas=document.createElement('canvas');canvas.width=handSprite.naturalWidth;canvas.height=handSprite.naturalHeight;
  const g=canvas.getContext('2d',{willReadFrequently:true});g.drawImage(handSprite,0,0);
  const im=g.getImageData(0,0,canvas.width,canvas.height),d=im.data;
  const skinTargets=[[248,204,173],[237,181,142],[216,145,96],[174,111,78],[133,80,60],[95,58,47]],skinBase=[216,145,96],target=skinTargets[style.skin];
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),clamp=v=>Math.max(0,Math.min(255,v));
  const rainbow=['#83c9aa','#ed88ad','#f7ce64','#83c6ed','#b69aea'].map(rgb),polish=style.nails===5?null:rgb(choices.nails[style.nails][0]);
  for(let i=0;i<d.length;i+=4){
   if(d[i+3]<8)continue;
   const [r,gg,b]=[d[i],d[i+1],d[i+2]],x=((i/4)%canvas.width)/canvas.width;
   if(r-gg>30&&b-gg>10){
    const color=polish||rainbow[x<.24?0:x<.43?1:x<.62?2:x<.79?3:4];
    const highlight=Math.max(0,Math.min(.85,(gg-24)/200)),shade=Math.max(.5,Math.min(1,(r+20)/245));
    for(let j=0;j<3;j++)d[i+j]=clamp(color[j]*shade*(1-highlight)+255*highlight);
   }else if(style.skin!==2){for(let j=0;j<3;j++)d[i+j]=clamp(d[i+j]+(target[j]-skinBase[j])*.95)}
  }
  g.putImageData(im,0,0);handCache.set(key,canvas);if(handCache.size>12)handCache.delete(handCache.keys().next().value);return canvas;
 }
 // Eight-view illustrated turntable. The view library is shared by all
 // customizable outfits and hairstyles, rather than flattening the front view.
 const TURN_TIME=1900,turnArt={heads:studioArt('twirl-heads'),body:studioArt('twirl-body'),extra:studioArt('twirl-extra'),quarterHeads:studioArt('twirl-quarter-heads'),quarterBody:studioArt('twirl-quarter-body'),quarterExtra:studioArt('twirl-quarter-extra')};
 const turnCache=new Map(),turnTintCache=new Map(),turnBlend=document.createElement('canvas');turnBlend.width=420;turnBlend.height=540;
 function turnTint(img,kind,pose,gesturePose=''){
  const slot=kind==='head'?style.hair:style.outfit%6,key=[kind,pose,gesturePose,style.hair,style.outfit,style.skin,style.hairColor,style.shoes].join('|');
  if(turnTintCache.has(key))return turnTintCache.get(key);
  const tile=document.createElement('canvas'),w=tile.width=420,h=tile.height=420,g=tile.getContext('2d',{willReadFrequently:true}),row=gesturePose==='kiss'?Math.floor(slot/3):Math.floor(slot/3)*2+(gesturePose==='dance'||(!gesturePose&&pose>=3)?1:0);
  g.drawImage(img,(slot%3)*w,row*h,w,h,0,0,w,h);
  const im=g.getImageData(0,0,w,h),d=im.data,n=w*h,mask=new Uint8Array(n);
  if(kind==='head'){
   const valid=new Uint8Array(n),q=new Int32Array(n);let a=0,z=0;
   for(let k=0;k<n;k++){let i=k*4,r=d[i],gg=d[i+1],b=d[i+2],l=.299*r+.587*gg+.114*b;if(d[i+3]<20||r<gg*1.02||gg<b-4||r-gg>72||gg-b>48||l>182)continue;valid[k]=1;if(k<w*h*.28){mask[k]=1;q[z++]=k}}
   while(a<z){let k=q[a++],x=k%w;for(const j of [x?k-1:-1,x<w-1?k+1:-1,k-w,k+w])if(j>=0&&j<n&&valid[j]&&!mask[j]){mask[j]=1;q[z++]=j}}
  }
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),hair=rgb(choices.hairColor[style.hairColor][0]),shoe=rgb(choices.shoes[style.shoes][0]),skin=[[248,204,173],[237,181,142],[216,145,96],[174,111,78],[133,80,60],[95,58,47]][style.skin],base=[216,145,96],clamp=v=>Math.max(0,Math.min(255,v));
  for(let k=0;k<n;k++){let i=k*4;if(d[i+3]<12)continue;let r=d[i],gg=d[i+1],b=d[i+2],l=.299*r+.587*gg+.114*b,y=Math.floor(k/w)/h,x=(k%w)/w;
   const isSkin=r>105&&r-gg>26&&gg-b>10&&r-b>48&&r>gg*1.1;
   const bodyRegion=(y<.16)||(y>.16&&y<.53&&(x<.38||x>.62||pose===2||gesturePose==='kiss'))||(y>.55&&y<.86);
   if(kind==='head'&&mask[k]){if(style.hairColor!==0){let strength=Math.max(.5,Math.min(1,(78-r+gg)/17));for(let j=0;j<3;j++)d[i+j]=clamp(d[i+j]*(1-strength)+(hair[j]+(l-83)*.95)*strength)}}
   else if(style.skin!==2&&isSkin&&(kind==='head'||(bodyRegion&&r-gg>39))){for(let j=0;j<3;j++)d[i+j]=clamp(skin[j]+(d[i+j]-base[j])*.8)}
   else if(kind==='body'&&y>.815&&Math.max(r,gg,b)-Math.min(r,gg,b)>27&&!(isSkin&&y<.855)){for(let j=0;j<3;j++)d[i+j]=clamp(shoe[j]+(l-168)*.83)}
  }
  g.putImageData(im,0,0);turnTintCache.set(key,tile);if(turnTintCache.size>20)turnTintCache.delete(turnTintCache.keys().next().value);return tile;
 }
 let turnLook='';
 function turnFrame(angle,headArt,bodyArt){
  angle%=8;const key=[style.hair,style.outfit,style.hairColor,style.skin,style.shoes,style.makeup,style.accessory].join('|');if(key!==turnLook){turnLook=key;turnCache.clear()}
  if(turnCache.has(angle))return turnCache.get(angle);
  const mirrored=angle>4,pose=mirrored?8-angle:angle,quarter=pose===1||pose===3;
  let h=headArt,b=bodyArt;
  if(pose){const hi=quarter?turnArt.quarterHeads:turnArt.heads,bi=style.outfit>=6?(quarter?turnArt.quarterExtra:turnArt.extra):(quarter?turnArt.quarterBody:turnArt.body);if(!artReady(hi)||!artReady(bi))return null;h=turnTint(hi,'head',pose);b=turnTint(bi,'body',pose)}
  const tile=document.createElement('canvas');tile.width=420;tile.height=540;const g=tile.getContext('2d');g.translate(210,0);if(mirrored)g.scale(-1,1);
  g.drawImage(b,-158,208,316,304);
  const ox=pose?0:[-15,6,0,-12,6,0][style.hair],oy=pose?-12:[0,0,0,12,13,8][style.hair]-12;
  g.drawImage(h,-139+ox,5+oy,278,278);
  if(!pose){const chinY=[227,230,230,222,222,222][style.hair];g.save();g.beginPath();g.moveTo(-29,chinY);g.quadraticCurveTo(0,chinY+5,29,chinY);g.lineTo(38,263);g.lineTo(-38,263);g.closePath();g.clip();g.drawImage(b,-158,208,316,304);g.restore()}
  const makeup=choices.makeup[style.makeup][0];if(makeup.startsWith('#')&&pose<2){g.fillStyle=makeup;g.globalAlpha=.29;for(let x of pose?[21,72]:[-46,47]){g.beginPath();g.ellipse(x,184,14,7,0,0,Math.PI*2);g.fill()}g.globalAlpha=1}
  if(style.accessory){const a=rendered.accessory[style.accessory-1];if(artReady(a)){const slot=style.accessory-1,aw=a.naturalWidth/3,ah=a.naturalHeight/2,acc=(x,y,w,h)=>g.drawImage(a,slot%3*aw,Math.floor(slot/3)*ah,aw,ah,x,y,w,h);
   if(style.accessory===1)acc([-116,-107,-102,-65,17][pose],17,99,99);
   else if(style.accessory===2)acc(-54,-8,108,108);
   else if(style.accessory===3||style.accessory===4){if(pose!==2)acc([42,49,0,-92,-115][pose],40,73,73)}
   else{g.save();g.translate(pose===2?35:pose>=3?-100:117,320);g.rotate(.32);acc(-40,-86,80,122);g.restore()}
  }}
  turnCache.set(angle,tile);return tile;
 }
 function startTwirl(){if(performance.now()<twirlUntil)return;gestureUntil=0;twirlUntil=performance.now()+TURN_TIME}
 function drawTurn(t,sway,headArt,bodyArt){
  if(!Object.values(turnArt).every(artReady))return false;
  let p=Math.max(0,Math.min(1,1-(twirlUntil-t)/TURN_TIME)),e=p*p*(3-2*p),v=e*8,from=Math.floor(v),f=v-from,angle=e*Math.PI*2,env=Math.sin(p*Math.PI);
  const a=turnFrame(from,headArt,bodyArt),b=turnFrame(from+1,headArt,bodyArt);if(!a||!b)return false;
  f=Math.max(0,Math.min(1,(f-.13)/.74));f=f*f*(3-2*f);
  const g=turnBlend.getContext('2d');g.clearRect(0,0,420,540);g.globalAlpha=1-f;g.drawImage(a,0,0);g.globalCompositeOperation='lighter';g.globalAlpha=f;g.drawImage(b,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;
  c.save();c.translate(335,sway-env*7);c.rotate(Math.sin(angle)*.026);
  for(let y=0;y<540;y+=12){const wave=Math.exp(-(((y-352)/92)**2)),extra=env*wave*10,dx=Math.sin(angle-y*.013)*env*(y<200?3:5)*wave;c.drawImage(turnBlend,0,y,420,12,-210+dx-extra/2,y,420+extra,12.3)}
  c.restore();
  for(let i=0;i<8;i++){let q=angle+i*.76;c.globalAlpha=env*(.35+.65*Math.max(0,Math.sin(q)));star(335+Math.cos(q)*145,354+Math.sin(q)*38,5+i%3*2,'#ffe499')}c.globalAlpha=1;
  return true;
 }
 const poseArt={body:studioArt('gesture-body'),extra:studioArt('gesture-extra'),kissBody:studioArt('gesture-kiss-body'),kissExtra:studioArt('gesture-kiss-extra'),kissHeads:studioArt('gesture-kiss-heads')};
 const bodyMesh=createBodyMesh(),motionBody=document.createElement('canvas'),motionHead=document.createElement('canvas');motionBody.width=420;motionBody.height=432;motionHead.width=motionHead.height=420;
 const bodyMixCtx=motionBody.getContext('2d'),headMixCtx=motionHead.getContext('2d');
 const motionReduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 function drawRenderedDoll(t){
  const head=rendered.head[style.hair],outfit=rendered.outfit[style.outfit];if(!artReady(head)||!artReady(outfit))return false;
  const headArt=tintSprite(head,'head'),bodyArt=tintSprite(outfit,'body');
  const gesturing=t<gestureUntil,reacting=t<reactUntil,spinning=t<twirlUntil,elapsed=t-gestureStart;
  const m=gestureMotion(gesturing?gesture:'',gesturing?elapsed:0);
  if(motionReduced){m.x*=.25;m.y*=.25;m.torso*=.3;m.head*=.4;m.hair*=.25;m.hand*=.4;m.other*=.4;m.foot*=.4;m.cloth*=.25}
  const poseImg=gesture==='kiss'?(style.outfit>=6?poseArt.kissExtra:poseArt.kissBody):(style.outfit>=6?poseArt.extra:poseArt.body);
  const pose=gesturing&&m.mix>.006&&artReady(poseImg)?turnTint(poseImg,'body',0,gesture):null;
  const kissHead=gesturing&&gesture==='kiss'&&m.face>.01&&artReady(poseArt.kissHeads)?turnTint(poseArt.kissHeads,'head',0,'kiss'):null;
  const dancing=gesturing&&gesture==='dance',waving=gesturing&&gesture==='wave',kissing=gesturing&&gesture==='kiss';
  const idle=Math.sin(t/680)*1.4,sway=idle+m.y+(!gesturing&&reacting?-Math.abs(Math.sin(t/145))*3:0);
  // Shadow stays on the floor while the dancer rises and settles.
  ellipse(335+m.x*.65,505,125-Math.max(0,-m.y)*.75,17-Math.max(0,-m.y)*.15,'#8e639b32');
  if(spinning&&drawTurn(t,sway,headArt,bodyArt))return true;
  c.save();c.translate(335+m.x,0);c.translate(0,505+sway);c.rotate(m.torso+(spinning?Math.sin(t/120)*.025:0));c.translate(0,-505);
  // The pose textures share an articulated mesh. Render once, then reuse the
  // same deformation for the neck/hand foreground clips (no doubled limb).
  let body=bodyArt,bodyY=208,bodyH=304;
  if(pose){
   const g=bodyMixCtx,blend=motionEase((m.mix-.15)/.70);g.clearRect(0,0,420,432);g.globalCompositeOperation='source-over';
   if(blend<.999){g.globalAlpha=1-blend;const idleBody=bodyMesh.draw(bodyArt,m,gesture,style.outfit>=6,false);g.drawImage(idleBody,0,12)}
   if(blend>.001){g.globalCompositeOperation='lighter';g.globalAlpha=blend;const posedBody=bodyMesh.draw(pose,m,gesture,style.outfit>=6,true);g.save();if(m.mirror){g.translate(420,0);g.scale(-1,1)}g.drawImage(posedBody,0,0);g.restore()}
   g.globalAlpha=1;g.globalCompositeOperation='source-over';body=motionBody;bodyY=199;bodyH=304*432/420;
  }
  function drawPoseBody(){c.drawImage(body,-158,bodyY,316,bodyH)}
  drawPoseBody();
  const offX=[-15,6,0,-12,6,0][style.hair],offY=[0,0,0,12,13,8][style.hair]-12,chinY=[227,230,230,222,222,222][style.hair];
  function headTransform(){c.translate(m.headX,chinY+m.headY);c.rotate(m.head);c.translate(0,-chinY)}
  c.save();headTransform();
  let face=headArt;
  if(kissHead){
   const g=headMixCtx,q=motionEase((m.face-.28)/.48);g.clearRect(0,0,420,420);g.globalCompositeOperation='source-over';g.globalAlpha=1-q;g.drawImage(headArt,0,0);g.globalCompositeOperation='lighter';g.globalAlpha=q;g.drawImage(kissHead,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;face=motionHead;
  }
  const hairMotion=gesturing&&Math.abs(m.hair)>.05?{t:t-70,amount:Math.abs(m.hair)}:null;
  drawBlinking(c,face,kissHead?[]:dollEyes[style.hair],kissHead?0:blinkAmount(t,style.hair+1),-139+offX,5+offY,278,278,hairMotion);
  const makeup=choices.makeup[style.makeup][0];
  if(makeup.startsWith('#')){
   c.globalAlpha=.30;ellipse(-46,184,15,7,makeup);ellipse(47,184,15,7,makeup);c.globalAlpha=1;
   if(style.makeup===2||style.makeup===4){star(-50,188,6,'#fff2a1');star(51,188,6,'#fff2a1')}
   if(style.makeup===3&&!kissing)line('#e86b9988',3,q=>{q.moveTo(-12,208);q.quadraticCurveTo(0,215,11,208)})
  }
  if(style.accessory>0&&style.accessory<5){const a=rendered.accessory[style.accessory-1];if(artReady(a)){
   const slot=style.accessory-1,aw=a.naturalWidth/3,ah=a.naturalHeight/2,acc=(x,y,w,h)=>c.drawImage(a,slot%3*aw,Math.floor(slot/3)*ah,aw,ah,x,y,w,h);
   if(style.accessory===1)acc(-116,17,99,99);else if(style.accessory===2)acc(-54,-8,108,108);else acc(42,40,73,73);
  }}
  c.restore();
  // Foreground neck seam uses the independently tilted chin so the neck
  // remains connected and the curls stay behind it throughout each gesture.
  c.save();c.beginPath();c.moveTo(-30+m.headX,chinY+m.headY);c.quadraticCurveTo(m.headX,chinY+5+m.headY,30+m.headX,chinY+m.headY);c.lineTo(38,263);c.lineTo(-38,263);c.closePath();c.clip();drawPoseBody();c.restore();
  if(pose&&m.mix>.12){
   c.save();c.beginPath();
   if(kissing)c.rect(-118,187,109,90);
   else if(waving){if(style.outfit<6)c.rect(-158,183,131,100);else c.rect(27,183,131,100);}
   else{c.rect(-158,183,122,113);c.rect(36,183,122,113)}
   c.clip();drawPoseBody();c.restore();
  }
  if(style.accessory===5){const a=rendered.accessory[4];if(artReady(a)){const aw=a.naturalWidth/3,ah=a.naturalHeight/2;c.save();c.translate(117+m.other*22,320+m.other*25);c.rotate(.32+m.other);c.drawImage(a,aw,ah,aw,ah,-40,-86,80,122);c.restore()}}
  // Effects follow the action instead of throwing stars over her face.
  if(kissing){for(let i=0;i<3;i++){const q=(m.p-.38-i*.075)/.35;if(q>0&&q<1){c.globalAlpha=Math.sin(q*Math.PI);text('♥',-12-q*114-i*9,207-q*101-8*Math.sin(q*Math.PI),16+q*18,['#ee87ad','#f7bcda','#f9d393'][i]);c.globalAlpha=1}}}
  if(waving&&pose){const side=style.outfit<6?-1:1;for(let i=0;i<2;i++){const q=(m.p-.24-i*.12)/.50;if(q>0&&q<1){c.globalAlpha=Math.sin(q*Math.PI)*.82;star(side*(110+i*14+m.hand*25),202-i*22-8*Math.sin(q*Math.PI),5+i,'#fff2c4');c.globalAlpha=1}}}
  if(dancing){for(let i=0;i<4;i++){const q=(m.p*2.6+i/4)%1;c.globalAlpha=Math.sin(q*Math.PI)*.7*m.mix;text(i%2?'♪':'♫',(i%2?-1:1)*(112+i*20),315-q*105,21,'#d29bea');c.globalAlpha=1}}
  c.restore();return true;
 }

 function renderControls(){p.querySelector('#dressTabs').innerHTML=cats.map(([k,icon,name])=>'<button class="secondary '+(k===cat?'selected':'')+'" data-dress-tab="'+k+'">'+(k==='hair'?studioIcon(15,'studio-prop studio-tab-icon'):k==='makeup'?studioIcon(12,'studio-prop studio-tab-icon'):k==='nails'?studioIcon(13,'studio-prop studio-tab-icon'):k==='shoes'?studioIcon(14,'studio-prop studio-tab-icon'):k==='accessory'?studioAccessory(0):k==='scene'?roomIcon('dress-boutique'):k==='outfit'?'<span class="style-thumb style-atlas studio-tab-outfit" style="background-image:url(assets/style-extra-atlas.webp);background-position:0 0"></span>':'<span>'+icon+'</span>')+name+'</button>').join('');p.querySelector('#dressOptions').classList.toggle('studio-many',cat==='outfit');p.querySelector('#dressOptions').innerHTML=choices[cat].map(([icon,name],i)=>'<button class="creative-choice '+(i===style[cat]?'selected':'')+'" data-dress-option="'+i+'">'+optionArt(cat,i,icon)+name+'</button>').join('');p.querySelectorAll('[data-dress-tab]').forEach(b=>b.onclick=()=>{cat=b.dataset.dressTab;renderControls();sound()});p.querySelectorAll('[data-dress-option]').forEach(b=>b.onclick=()=>{style[cat]=+b.dataset.dressOption;changed=true;save();reactUntil=performance.now()+650;sound('pop');burst(cat==='nails'?565:360,cat==='nails'?336:175);p.querySelector('#dressHint').textContent=choices[cat][style[cat]][1]+' — lovely choice!';renderControls()})}
 function burst(x,y){for(let i=0;i<12;i++)spark.push({x,y,vx:(Math.random()-.5)*230,vy:-50-Math.random()*170,age:0,life:.8+Math.random()*.6})}
 function doll(t){
  if(drawRenderedDoll(t))return;
  if(!rendered.head[style.hair].complete||!rendered.outfit[style.outfit].complete){rounded(235,215,250,63,24,'#fff9f3e8','#fff');text('Getting ready…',360,246,22,'#9a77b3');return}
  const hair=choices.hairColor[style.hairColor][0],skin=choices.skin[style.skin][0],dressColor=choices.outfit[style.outfit][2],shoe=choices.shoes[style.shoes][0],nail=choices.nails[style.nails][0],makeup=choices.makeup[style.makeup][0],eye='#4d3648';
  c.save();c.translate(335,Math.sin(t/620)*1.8);
  const hairInk=gradient(-92,45,99,260,hair+'e8',hair),skinInk=gradient(-80,210,85,505,skin,skin+'ce'),dressInk=gradient(-78,240,70,430,dressColor+'cc',dressColor);
  ellipse(0,503,112,18,'#8e639b25');
  // Back hair shapes; each hairstyle has a distinct silhouette.
  if(style.hair===3){rounded(-98,73,196,282,75,hairInk);for(let i=0;i<5;i++){ellipse(-68,164+i*35,30,39,hair);ellipse(68,164+i*35,30,39,hair)}}
  else if(style.hair===1){ellipse(85,127,52,78,hairInk);shape(hair,q=>{q.moveTo(88,113);q.bezierCurveTo(155,125,110,258,83,256);q.quadraticCurveTo(120,178,67,144)})}
  else if(style.hair===2){ellipse(0,47,53,42,hairInk);ellipse(-12,34,26,19,'#ffffff29')}
  else if(style.hair===5){for(let s of [-1,1])for(let j=0;j<6;j++)ellipse(s*(73+(j%2)*7),149+j*26,23,27,hair);for(let s of [-1,1])rounded(s*80-14,272,28,16,6,'#f3a5c6')}
  else if(style.hair===0){for(let i=0;i<13;i++){let a=Math.PI+i*Math.PI/12;ellipse(Math.cos(a)*92,145+Math.sin(a)*90,38,38,hairInk)}for(let s of [-1,1])for(let k=0;k<4;k++)ellipse(s*86,145+k*29,33,35,hairInk)}
  else rounded(-103,79,206,170,80,hairInk);
  // Shoes, legs and arms.
  rounded(-48,383,35,99,17,skinInk);rounded(13,383,35,99,17,skinInk);
  rounded(-62,470,53,30,12,shoe);rounded(9,470,53,30,12,shoe);rounded(-58,472,43,9,4,'#ffffff40');rounded(15,472,43,9,4,'#ffffff40');if(style.shoes===4){rounded(-49,453,36,25,8,shoe);rounded(13,453,36,25,8,shoe)}
  for(let side of [-1,1]){c.save();c.translate(side*66,278);c.rotate(side*-.24);rounded(-17,-6,34,116,17,skinInk);ellipse(0,108,21,22,skin);for(let i=0;i<3;i++)ellipse(-9+i*9,117,3.8,5,nail.startsWith('#')?nail:['#ed88ad','#f7ce64','#83c6ed'][i]);c.restore()}
  rounded(-23,204,46,62,16,skinInk);rounded(-63,242,126,106,35,dressInk);
  if(style.outfit===4){rounded(-51,259,11,54,6,'#f9f1d5');rounded(40,259,11,54,6,'#f9f1d5');rounded(-61,322,56,102,18,dressColor);rounded(5,322,56,102,18,dressColor);star(0,317,19,'#fff5bd')}
  else{const skirt=gradient(-110,255,110,440,dressColor,choices.scene[style.scene][0]);shape(skirt,q=>{q.moveTo(-52,304);q.quadraticCurveTo(-76,348,-104,420);q.quadraticCurveTo(0,459,104,420);q.quadraticCurveTo(76,348,52,304)});rounded(-56,306,112,16,7,'#fff3e3');
   for(let i=0;i<12;i++){const x=-74+(i%4)*50,y=345+Math.floor(i/4)*30;if(style.outfit===1){for(let a=0;a<5;a++)ellipse(x+Math.cos(a*1.26)*6,y+Math.sin(a*1.26)*6,4,4,'#fff6cc');ellipse(x,y,4,4,'#f6ad55')}else if(style.outfit===2)text('🦋',x,y,15);else if(style.outfit===3)text('♡',x,y,20,'#fff7eb');else if(style.outfit===5){line(['#f7a7bf','#fff2a0','#9be1bb','#9ecbf8'][i%4],7,q=>{q.moveTo(-90,y);q.quadraticCurveTo(0,y+30,90,y)})}else star(x,y,8,'#fff8da')}
  }
  ellipse(-65,262,24,27,dressInk);ellipse(65,262,24,27,dressInk);
  // The original sculpted doll face is separate from hair, makeup and clothes.
  const face=characterSprites.faces[style.skin];
  if(face?.complete&&face.naturalWidth){
   c.drawImage(face,-118,32,236,236);
   const shine='#ffffff25', hairShadow='#2d214b24';
   // Full fringe and side pieces are redrawn for every hairstyle and hair color.
   shape(hairInk,q=>{q.moveTo(-100,151);q.bezierCurveTo(-119,49,93,6,108,116);q.quadraticCurveTo(106,137,96,157);q.quadraticCurveTo(77,103,36,91);q.bezierCurveTo(12,134,-59,111,-91,145);q.closePath()});
   if(style.hair===0){for(let i=0;i<8;i++){let x=-79+i*22,y=78+Math.abs(i-3.5)*4;ellipse(x,y,25,23,hairInk);line(shine,3,q=>{q.arc(x-3,y-2,15,Math.PI*1.12,Math.PI*1.71)})}for(let z of [-1,1]){ellipse(z*93,151,21,39,hairInk);ellipse(z*93,180,20,24,hairInk)}}
   else if(style.hair===4){for(let z of [-1,1]){ellipse(z*96,157,19,47,hairInk);line(shine,4,q=>{q.moveTo(z*93,132);q.quadraticCurveTo(z*108,161,z*93,185)})}}
   else if(style.hair===3){for(let z of [-1,1]){shape(hairInk,q=>{q.moveTo(z*88,106);q.bezierCurveTo(z*126,156,z*85,214,z*107,278);q.quadraticCurveTo(z*62,261,z*73,184);q.lineTo(z*71,114)});line(shine,3,q=>{q.moveTo(z*92,132);q.bezierCurveTo(z*112,166,z*81,220,z*100,259)})}}
   else if(style.hair===5){for(let z of [-1,1])for(let j=0;j<5;j++){ellipse(z*(96+(j%2)*6),157+j*23,18,22,hairInk);line(shine,2.5,q=>{q.arc(z*(96+(j%2)*6),155+j*23,10,Math.PI,Math.PI*1.7)})}}
   else if(style.hair===2){line('#f5b8d6',8,q=>{q.moveTo(-35,58);q.quadraticCurveTo(0,68,35,58)});line(shine,3,q=>{q.arc(0,44,29,Math.PI*1.12,Math.PI*1.85)})}
   else{ellipse(92,130,22,38,hairInk);text('🎀',106,105,31)}
   for(let i=0;i<3;i++)line(shine,2.8,q=>{q.moveTo(-76+i*12,101+i*3);q.quadraticCurveTo(-35+i*12,60+i*6,17+i*12,65+i*6)});
   if(makeup.startsWith('#')){ellipse(-45,205,16,9,makeup+'66');ellipse(45,205,16,9,makeup+'66');line(makeup+'a8',5,q=>{q.arc(-43,175,19,Math.PI*1.1,Math.PI*1.84)});line(makeup+'a8',5,q=>{q.arc(43,175,19,Math.PI*1.16,Math.PI*1.9)})}
   if(style.makeup===2||style.makeup===4){star(-55,202,6,'#fff3a1');star(55,202,6,'#fff3a1')}
   if(style.makeup===3)line('#e66b918c',3,q=>{q.moveTo(-11,220);q.quadraticCurveTo(0,228,11,220)});
  }else{
  // Face and hair fringe.
  ellipse(-82,152,19,24,skin);ellipse(82,152,19,24,skin);ellipse(0,143,85,91,skin);
  shape(hair,q=>{q.moveTo(-84,153);q.bezierCurveTo(-110,35,85,29,88,133);q.quadraticCurveTo(56,117,37,83);q.quadraticCurveTo(-12,131,-80,118);q.closePath()});
  if(style.hair===0)for(let i=0;i<7;i++)ellipse(-66+i*22,80+Math.abs(i-3)*3,22,22,hair);
  if(style.hair===4)for(let s of [-1,1])ellipse(s*78,167,15,49,hair);
  if(style.hair===2){line('#f5b8d6',7,q=>{q.moveTo(-30,62);q.quadraticCurveTo(0,68,30,62)})}
  for(let s of [-1,1]){const x=s*34;const blinking=Math.sin(t/1500)>.989;if(makeup.startsWith('#')){ellipse(s*49,174,16,8,makeup+'99');ellipse(x,134,19,8,makeup+'80')}else ellipse(s*49,174,12,6,'#f59aa754');line(hair,4,q=>{q.moveTo(x-12,119);q.quadraticCurveTo(x,115,x+12,119)});
   if(blinking)line(eye,4,q=>{q.moveTo(x-13,142);q.quadraticCurveTo(x,153,x+13,142)});else{ellipse(x,143,16,20,'#fff');ellipse(x,145,11,15,eye);ellipse(x-4,139,4,5,'#fff');line(eye,2,q=>{q.moveTo(x-13,135);q.lineTo(x-19,130)})}}
  ellipse(0,161,4,3,'#92574455');line(style.makeup===3?'#e66b91':'#925568',4,q=>{q.moveTo(-13,185);q.quadraticCurveTo(0,199,13,185)});
  if(style.makeup===2||style.makeup===4){star(-48,169,5,'#fff2a1');star(50,170,5,'#fff2a1')}
 }
  if(style.accessory===1)text('🎀',56,80,47);else if(style.accessory===2)text('👑',0,52,54);else if(style.accessory===3)text('🌸',63,83,43);else if(style.accessory===4)text('🦋',67,88,43);else if(style.accessory===5){line('#a987d8',8,q=>{q.moveTo(104,355);q.lineTo(151,262)});star(155,251,26,'#ffda67')}
  c.restore();
 }
 function draw(t){if(!alive)return;const dt=Math.min(.1,(t-last)/1000);last=t;const room=choices.scene[style.scene][0];
  if(!paintBackdrop(c,runway?runwayArt:boutique)){c.fillStyle=gradient(0,0,720,540,room,'#fff6e6');c.fillRect(0,0,720,540);ellipse(335,491,174,38,'#f9e7f2')}
  else if(!runway&&style.scene!==0){c.globalAlpha=.18;c.fillStyle=room;c.fillRect(0,0,720,540);c.globalAlpha=1}
  for(let i=0;i<8;i++){let x=58+i*86+Math.sin(t/1500+i)*9,y=36+(i%3)*48+Math.cos(t/950+i)*7;star(x,y,3+Math.abs(Math.sin(t/570+i))*5,'#fff4c8')}
  if(runway){ellipse(335,496,140,23,'#fff6df25');for(let i=0;i<4;i++){let x=85+i*174,y=488;ellipse(x,y,13,5,'#fff5c6aa')}}
  c.save();c.translate(runway?82:34,runway?34:48);c.scale(runway?.83:.9,runway?.83:.9);doll(t);c.restore();
  // Visible manicure close-up, so every color choice is easy to see.
  if(!runway){rounded(510,255,188,215,26,gradient(510,255,698,470,'#fffcf5','#f9eaf9'),'#fff0c8');text('Nails',604,280,20,'#8c6fa9');
  const hand=manicureArt();if(hand){
   const h=151,w=h*hand.width/hand.height;ellipse(605,444,46,7,'#aa79961a');c.drawImage(hand,604-w/2,292,w,h);
  }else{ellipse(604,373,42,42,'#f8e6ef');star(604,373,18,'#f4cb77')}
  star(672,426,13,'#f5cb65');paintProp(c,13,668,295,38)}
  for(let q of spark){q.age+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;c.globalAlpha=Math.max(0,1-q.age/q.life);star(q.x,q.y,9,'#ffda65');c.globalAlpha=1}spark=spark.filter(q=>q.age<q.life);frame=requestAnimationFrame(draw)
 }
 cv.onpointerdown=e=>{const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*720/r.width,y=(e.clientY-r.top)*540/r.height;if(!runway&&x>510&&y>255){cat='nails'}else if(y<220){cat=y<100?'hair':'makeup'}else if(y>450){cat='shoes'}else cat='outfit';reactUntil=performance.now()+700;renderControls();burst(x,y);sound()};
 p.querySelector('#random').onclick=()=>{for(const k of Object.keys(choices))style[k]=Math.floor(Math.random()*choices[k].length);changed=true;save();renderControls();burst(335,175);sound('pop');p.querySelector('#dressHint').textContent='A magical surprise!'};
 p.querySelector('#runway').onclick=()=>{runway=!runway;p.querySelector('#runway').textContent=runway?'↩ Boutique':'✨ Runway';p.querySelector('#dressScene').textContent=runway?'Starlight runway':'Magic boutique';p.querySelector('#dressHint').textContent=runway?'Show off your magical look!':'Pick a style to try it on!';startTwirl();burst(335,270);sound('pop')};
 for(const [id,word] of [['wave','Hello, friend!'],['kiss','A little love!'],['dance','Let’s dance!']])p.querySelector('#'+id).onclick=()=>{if(gesture===id&&performance.now()<gestureUntil)return;twirlUntil=0;gesture=id;gestureStart=performance.now();gestureUntil=gestureStart+GESTURE_DURATION[id];reactUntil=0;spark=[];speak(word);sound(id==='kiss'?'kiss':'giggle');p.querySelector('#dressHint').textContent=word};
 p.querySelector('#twirl').onclick=()=>{startTwirl();burst(335,270);speak('Beautiful!');sound('pop')};
 p.querySelector('#dressPhoto').onclick=()=>{const m=document.createElement('div');m.className='modal';const img=cv.toDataURL('image/png');m.innerHTML='<div class="modal-card"><h2>My magical look</h2><img style="max-width:100%;border-radius:18px" alt="Your dress-up creation" src="'+img+'"><div class="photo-actions"><a class="primary photo-download" download="my-magical-look.png" href="'+img+'">📷 Save photo</a>'+btn('Done','closePhoto')+'</div></div>';document.body.append(m);m.querySelector('#closePhoto').onclick=()=>m.remove();sound('pop')};
 p.querySelector('#saveLook').onclick=()=>{save();startTwirl();if(changed){reward(1);changed=false}else sound('win');toast('Your look is saved! 💖')};
 p.querySelector('#resetLook').onclick=()=>{style={hair:0,hairColor:0,skin:2,makeup:0,nails:0,outfit:0,shoes:0,accessory:1,scene:0};changed=true;save();renderControls();sound()};
 renderControls();frame=requestAnimationFrame(draw);cleanup=()=>{alive=false;cancelAnimationFrame(frame);bodyMesh.dispose()}
}
function textDragonHeart(c,x,y,t){c.font='24px system-ui';c.textAlign='center';c.fillStyle='#ee90b7';c.fillText('♥',x+Math.sin(t/330)*6,y-Math.sin(t/420)*5)}
function drawBabyDragon(c,x,y,t,happy,hungry){
 const {gradient,ellipse,shape,line,star}=studioPainter(c.canvas);const bob=Math.sin(t/320)*3+(happy?-Math.abs(Math.sin(t/125))*22:0),blink=Math.sin(t/1400)>.988,wing=Math.sin(t/145)*.19;const mint='#83cfb0',dark='#56ad94',belly='#f6d9ad',ink='#4b4054';
 const sprite=characterSprites.pets[4];if(sprite?.complete&&sprite.naturalWidth){const hop=happy?-Math.abs(Math.sin(t/115))*24:0;ellipse(x,y+48,54,8,'#527b6e30');c.save();c.translate(x,y+hop+Math.sin(t/300)*2);c.rotate(Math.sin(t/280)*(happy?.065:.018));const breathe=1+Math.sin(t/370)*.018;c.scale(breathe,1/breathe);drawBlinking(c,sprite,petEyes[4],blinkAmount(t,4),-76,-102,152,152,{t,amount:happy?15:7});if(happy||hungry)textDragonHeart(c,0,-100,t);if(happy){star(-64,-74,14,'#ffd962');star(64,-74,14,'#ffd962')}c.restore();return;}
 c.save();c.translate(x,y+bob-20);c.scale(.61,.61);
 ellipse(0,96,99,15,'#507e732a');
 shape(dark,q=>{q.moveTo(44,63);q.bezierCurveTo(142,102,146,-10,99,20);q.quadraticCurveTo(123,52,46,36)});
 for(let side of [-1,1]){c.save();c.translate(side*52,25);c.rotate(side*wing);shape('#79bde0',q=>{q.moveTo(0,4);q.quadraticCurveTo(side*42,-55,side*67,-21);q.quadraticCurveTo(side*31,-8,side*50,20);q.quadraticCurveTo(side*25,6,0,33)},'#65a9c8',2);c.restore()}
 ellipse(0,46,64,55,gradient(-50,5,65,90,'#b2e7c6',mint));ellipse(0,54,38,43,belly);ellipse(-43,87,28,15,mint);ellipse(43,87,28,15,mint);
 for(let side of [-1,1]){ellipse(side*43,39,19,27,mint);shape('#f1c382',q=>{q.moveTo(side*37,-60);q.quadraticCurveTo(side*37,-112,side*57,-88);q.lineTo(side*67,-56)});shape(dark,q=>{q.moveTo(side*70,-35);q.quadraticCurveTo(side*103,-70,side*103,-35);q.quadraticCurveTo(side*90,-17,side*67,-20)})}
 ellipse(0,-22,78,65,gradient(-60,-80,65,36,'#c4efd2','#78c7a7'));ellipse(-49,4,17,8,'#eea6ae');ellipse(49,4,17,8,'#eea6ae');for(let side of [-1,1]){let xx=side*29;if(blink||happy){line(ink,5,q=>{q.moveTo(xx-10,-24);q.quadraticCurveTo(xx,-37,xx+10,-24)})}else{ellipse(xx,-25,15,22,'#fffdf4');ellipse(xx,-22,10,15,'#514052');ellipse(xx-3,-28,4,5,'#fff');ellipse(xx+3,-17,2,2,'#fff')}}
 ellipse(0,8,29,23,belly);ellipse(-7,3,3,2.5,'#7f655c');ellipse(7,3,3,2.5,'#7f655c');
 if(happy||hungry){ellipse(0,18,17,13,'#71465c');ellipse(0,24,10,5,'#f7a4ba')}else line('#795165',4,q=>{q.moveTo(-12,17);q.quadraticCurveTo(0,27,12,17)});
 if(happy){star(-100,-55,14,'#ffd962');star(97,-55,12,'#ffd962')}
 c.restore();
}
function race(p){
 const competitive=raceCompetition;let match=newCompetition(),started=!competitive,finished=false;
 p.classList.add('premium-race');const raceScenery=studioArt('race-landscapes'),raceProps=studioArt('race-props');
 const W=960,H=540, horizon=181; p.innerHTML='<div class="race-hud"><div class="race-destination"><span id="raceLand">🌈 Rainbow Valley</span><small>Collect stars & find rainbow gates</small></div><div class="race-rewards"><strong>⭐ <span id="raceScore">0</span>/10</strong><div class="race-meter"><i id="raceMeter"></i></div></div><span class="pill">🏁 Lap <span id="raceLap">1</span></span></div><canvas width="'+W+'" height="'+H+'" class="canvas-game race-stage" aria-label="First-person rainbow racing track"></canvas><div class="game-tools race-controls">'+btn('⬅ Left','left','primary')+btn('📱 Enable tilt','tilt')+btn('⚡ Boost','boost','primary')+btn('➡ Right','right','primary')+btn('⏸ Pause','pause')+'</div><div class="creative-hint">No crashes — just stars, sunshine and speed!</div>';
 if(competitive){p.querySelector('.race-hud').insertAdjacentHTML('beforeend','<span class="pill" id="racePlace">🏁 4 / 4</span>');p.querySelector('.race-destination small').textContent='Race 3 friendly drivers · 2 laps';p.querySelector('.race-rewards').innerHTML='<strong>🏁 <span id="raceProgress">0%</span></strong><div class="race-meter"><i id="raceMeter"></i></div>';p.querySelector('.race-controls').insertAdjacentHTML('beforeend',btn('🏁 Start race','raceStart','primary'));p.querySelector('.creative-hint').textContent='Race at your own pace. Everyone earns a prize!';}
 const cv=p.querySelector('canvas'),{c,gradient,ellipse,rounded,shape,line,text,star}=studioPainter(cv);
 const lands=[{name:'🌈 Rainbow Valley',sky:'#84d9ff',haze:'#e6fbff',hill:'#87dabe',hill2:'#bae9be',grass:['#a4e4ae','#96d9a0'],tree:'#69cdb0',road:'#726c91',rim:'#f3a4cc',decor:'flower'},{name:'🍭 Candy Hills',sky:'#fbc3e4',haze:'#fff0e5',hill:'#d7a9ef',hill2:'#f9d0b5',grass:['#f7d4e6','#f4c2d8'],tree:'#f3a3c8',road:'#8771aa',rim:'#ffd76c',decor:'candy'},{name:'✨ Starry Meadow',sky:'#a8b1f8',haze:'#f2e3ff',hill:'#9ca9da',hill2:'#ccb8ed',grass:['#c4cbef','#b3bfe7'],tree:'#9e91d8',road:'#625d91',rim:'#91e1e4',decor:'star'}];
 let alive=true,frame,last=performance.now(),position=0,steer=0,tilt=0,zero=null,tilting=false,dist=0,score=0,lap=1,paused=false,objects=[],next=1.4,boostUntil=0,speed=70,particles=[],lastPointer=null,landIndex=-1;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 if(competitive)p.querySelector('#raceStart').onclick=()=>{match=newCompetition();started=true;finished=false;paused=false;dist=0;position=0;speed=70;boostUntil=0;particles=[];objects=[];next=1.4;p.querySelector('#raceStart').hidden=true;p.querySelector('#pause').textContent='⏸ Pause';sound('pop');};
 function rivalCar(o){let q=project(o.z,o.lane),k=q.s;c.save();c.translate(q.x,q.y);c.scale(k,k);ellipse(0,-4,77,14,'#4b435b50');rounded(-65,-47,130,45,17,gradient(0,-47,0,0,o.color,'#6d6385'));for(let side of [-1,1]){rounded(side*45-11,-18,23,23,6,'#494355');rounded(side*47-13,-34,26,12,4,'#ffe8ad')}rounded(-44,-83,88,44,18,o.color);rounded(-34,-75,68,28,11,'#a6d9ef');ellipse(0,-87,18,18,'#ffe1b8');ellipse(0,-96,18,12,o.color);rounded(-30,-28,60,11,5,'#fff1c7');c.restore();if(k>.11){rounded(q.x-45*k,q.y-118*k,90*k,26*k,8*k,'#fff9ee');text(o.name,q.x,q.y-105*k,Math.max(9,20*k),'#514b73')}}
 function orientation(e){if(!tilting||e.gamma==null)return;let ang=screen.orientation?.angle??window.orientation??0;let v=Math.abs(ang)===90?(e.beta||0)*(ang===90?1:-1):e.gamma;if(zero===null)zero=v;tilt=clamp((v-zero)/22,-1,1)}
 p.querySelector('#tilt').onclick=async()=>{try{if(typeof DeviceOrientationEvent==='undefined')throw Error();if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error();if(!alive)return;tilting=true;zero=null;window.addEventListener('deviceorientation',orientation);p.querySelector('#tilt').textContent='📱 Recenter';toast('Hold your iPad comfortably to steer')}catch{toast('Steering arrows work too!')}};
 for(const [id,val] of [['left',-1],['right',1]]){let b=p.querySelector('#'+id);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);steer=val};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>steer=0;b.onkeydown=e=>{if(e.code==='Space'||e.code==='Enter')steer=val};b.onkeyup=()=>steer=0}
 const key=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();steer=e.type==='keyup'?0:e.key==='ArrowLeft'?-1:1}};window.addEventListener('keydown',key);window.addEventListener('keyup',key);
 p.querySelector('#pause').onclick=e=>{paused=!paused;e.target.textContent=paused?'▶ Drive':'⏸ Pause'};
 function boost(){boostUntil=performance.now()+3800;sound('pop');toast('Rainbow boost! ⚡')};p.querySelector('#boost').onclick=boost;
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);lastPointer=e.clientX;steer=0};cv.onpointermove=e=>{if(lastPointer!==null)steer=clamp((e.clientX-lastPointer)/80,-1,1)};cv.onpointerup=cv.onpointercancel=()=>{lastPointer=null;steer=0};
 function poly(points,fill){shape(fill,q=>{points.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y))})}
 function project(z,lane=0){let k=1/z;let far=1-k;let curve=Math.sin(dist*.003+z*.09)*.7+Math.sin(dist*.0013)*.36;return{x:W/2+curve*215*far-(position*260*k)+lane*410*k,y:horizon+346*k,s:k}}
 function drawCloud(x,y,s){c.save();c.translate(x,y);c.scale(s,s);ellipse(-31,5,37,19,'#fff9');ellipse(-5,-9,30,26,'#fff');ellipse(24,5,39,21,'#fff');ellipse(4,10,62,19,'#fff');c.restore()}
 function tree(x,y,s,side,land){if(s<.02)return;c.save();c.translate(x,y);c.scale(s,s);rounded(-10,-94,20,99,8,'#b78b78');if(land.decor==='candy'){ellipse(0,-118,47,49,land.tree);line('#fff2ef',8,q=>{q.arc(0,-118,28,0,Math.PI*1.8)});ellipse(-15,-133,9,11,'#fff9')}else if(land.decor==='star'){star(0,-127,53,'#f8d8ff');star(-10,-139,13,'#fff8de')}else{ellipse(-23,-113,35,41,land.tree);ellipse(25,-116,40,49,land.tree);ellipse(0,-149,41,45,'#89ddbf');ellipse(-12,-156,12,15,'#ddf6d7');for(let j=0;j<3;j++)ellipse([-29,15,38][j],[-119,-98,-128][j],8,8,'#f4a8bc')}c.restore()}
 function gate(z){let left=project(z,-1.04),right=project(z,1.04),mid=project(z,0),r=(right.x-left.x)/2,yy=mid.y-29*mid.s; if(r<3)return;for(let i=0;i<6;i++){c.strokeStyle=['#f19ab5','#ffc278','#fce58d','#9bdfb8','#9bd5f7','#ae9fe9'][i];c.lineWidth=Math.max(1,12*mid.s);c.beginPath();c.arc(mid.x,yy,r-i*11*mid.s,Math.PI,Math.PI*2);c.stroke()}ellipse(left.x,mid.y,15*mid.s,10*mid.s,'#fff');ellipse(right.x,mid.y,15*mid.s,10*mid.s,'#fff')}
 function draw(t){
  let world=competitive?0:Math.floor(dist/1600)%lands.length,land=lands[world];if(landIndex!==world){landIndex=world;p.querySelector('#raceLand').textContent=competitive?'🏁 Rainbow Speedway':land.name}
  const painted=artReady(raceScenery);if(painted){const sh=raceScenery.naturalHeight/3,dx=Math.sin(dist*.0014)*20;const sw=raceScenery.naturalWidth,skyH=Math.round(sh*.60);c.drawImage(raceScenery,0,world*sh,sw,skyH,-26+dx,0,W+52,horizon+1);c.drawImage(raceScenery,0,world*sh+skyH,sw,sh-skyH,-26+dx,horizon,W+52,H-horizon)};if(!painted){c.fillStyle=gradient(0,0,0,H,land.sky,land.haze);c.fillRect(0,0,W,H);ellipse(830,64,42,42,'#fff1af');for(let i=0;i<5;i++)drawCloud(((i*243-dist*.027)%1250+1250)%1250-90,45+(i%2)*42,.65+i%3*.18);
  for(let i=0;i<7;i++){let x=i*185-80-Math.sin(dist*.0015)*55;ellipse(x,190,135,92,land.hill2);ellipse(x+70,208,142,75,land.hill)}
  c.fillStyle=land.grass[0];c.fillRect(0,horizon,W,H-horizon)}const slices=80;for(let i=slices;i>=1;i--){let z=1+i*.32,z2=z-.32,a=project(z),b=project(z2);let band=Math.floor((dist*.02+z)*1.1)%2;c.fillStyle=land.grass[band];c.globalAlpha=painted?.12:1;c.fillRect(0,a.y,W,b.y-a.y+1);c.globalAlpha=1;
   const l1=project(z,-1.12),r1=project(z,1.12),l2=project(z2,-1.12),r2=project(z2,1.12),al=project(z,-.98),ar=project(z,.98),bl=project(z2,-.98),br=project(z2,.98);
   poly([[l1.x,l1.y],[r1.x,r1.y],[r2.x,r2.y],[l2.x,l2.y]],band?land.rim:'#fff2e5');poly([[al.x,al.y],[ar.x,ar.y],[br.x,br.y],[bl.x,bl.y]],band?land.road:land.road+'f4');
   if(Math.floor(dist*.035+z*1.6)%3!==0){for(let lane of [-.33,.33]){let q1=project(z,lane),q2=project(z2,lane);poly([[q1.x-4*q1.s,q1.y],[q1.x+4*q1.s,q1.y],[q2.x+4*q2.s,q2.y],[q2.x-4*q2.s,q2.y]],'#fff1be')}}
  }
  let things=[];for(let i=0;i<18;i++){let z=1+((i*1.65-dist*.018)%29+29)%29;for(let side of [-1,1])things.push({z,kind:'tree',side,lane:side*(1.45+(i%3)*.12)})}for(let o of objects)things.push(o);if(competitive)for(let q of match.rivals){const z=1+(q.distance-match.distance)*.029;if(z>1.04&&z<30)things.push({...q,z,kind:'rival'})}things.sort((a,b)=>b.z-a.z);
  for(let o of things){if(o.kind==='tree'){let q=project(o.z,o.lane);(()=>{ellipse(q.x,q.y,42*q.s,9*q.s,'#4f436b30');if(!paintGridProp(c,raceProps,world,q.x,q.y,220*q.s,220*q.s))tree(q.x,q.y,q.s,o.side,land)})()}else if(o.kind==='rival')rivalCar(o);else if(o.kind==='gate')gate(o.z);else{let q=project(o.z,o.lane);let yy=q.y-45*q.s+Math.sin(t/180+o.z)*5*q.s;ellipse(q.x,q.y,25*q.s,7*q.s,'#57496c40');if(!paintGridProp(c,raceProps,3,q.x,yy+39*q.s,Math.max(13,84*q.s))){star(q.x,yy,Math.max(5,36*q.s),'#ffdb69');star(q.x-8*q.s,yy-9*q.s,Math.max(2,8*q.s),'#fff6bd')}}}
  const boosting=t<boostUntil;if(boosting){for(let i=0;i<10;i++){let q=(i*83+t*.7)%H;line('#ffffffae',3,v=>{v.moveTo(i%2?16:W-16,q);v.lineTo(i%2?65:W-65,q+40)})}}
  shape(gradient(0,H-102,0,H,'#d9c0ff','#7d58c3'),q=>{q.moveTo(0,H);q.lineTo(0,H-65);q.quadraticCurveTo(95,H-119,230,H-80);q.quadraticCurveTo(480,H-33,730,H-80);q.quadraticCurveTo(865,H-119,960,H-65);q.lineTo(960,H)});
  line('#f6e4ffbb',5,q=>{q.moveTo(0,H-64);q.quadraticCurveTo(95,H-115,230,H-78);q.quadraticCurveTo(480,H-30,730,H-78);q.quadraticCurveTo(865,H-115,960,H-64)});
  rounded(82,H-65,130,46,18,gradient(82,H-65,212,H-19,'#57457f','#382958'),'#e7cbff');text('⚡ '+Math.round(speed),147,H-42,20,'#fff4c8');rounded(744,H-65,132,46,18,gradient(744,H-65,876,H-19,'#57457f','#382958'),'#e7cbff');text(boosting?'BOOST!':'GO!',810,H-42,19,'#fff');ellipse(480,H-10,139,105,gradient(0,H-115,0,H,'#e6cfff','#9170ce'));
  c.save();c.translate(480,H-5);c.rotate((steer||(tilting?tilt:0))*.7);c.strokeStyle=gradient(-85,-80,85,95,'#ad8ce1','#3a285f');c.lineWidth=25;c.beginPath();c.arc(0,0,87,0,7);c.stroke();line('#58418b',19,q=>{q.moveTo(-78,-18);q.lineTo(78,-18);q.moveTo(0,-18);q.lineTo(0,67)});ellipse(0,-16,33,28,gradient(-24,-38,24,10,'#fff0a6','#d59b3d'),'#fff4c2',2);star(0,-16,18,'#fff6c0');c.restore();
  for(let q of particles){let age=(t-q.start)/850;if(age<1){c.globalAlpha=1-age;star(q.x+q.vx*age,q.y-95*age,12+8*age,'#fff0a0');c.globalAlpha=1}}particles=particles.filter(q=>(t-q.start)<850);
  if(competitive&&!started){rounded(284,205,392,112,25,'#fffaf3ed');text(finished?'🏅 You finished!':'Ready, little racer?',480,242,26,'#62538d');text(finished?'Great driving! Race again.':'Tap Start race to begin',480,282,20,'#62538d')}else if(paused){rounded(393,207,174,87,27,'#ffffffdf');text('⏸ Paused',480,250,27,'#62538d')}
 }
 function loop(t){if(!alive)return;let dt=Math.min(.12,(t-last)/1000);last=t;if(!paused&&started){let accel=t<boostUntil?122:72;speed+=(accel-speed)*Math.min(1,dt*3);position=clamp(position+(steer||(tilting?tilt:0))*dt*1.35,-1,1);dist+=dt*speed;if(competitive){advanceCompetition(match,dt,speed);dist=match.distance;p.querySelector('#racePlace').textContent='🏁 '+raceRank(match)+' / 4';p.querySelector('#raceLap').textContent=Math.min(2,1+Math.floor(dist/RACE_LAP));const progress=Math.floor(dist/RACE_LENGTH*100);p.querySelector('#raceProgress').textContent=progress+'%';p.querySelector('#raceMeter').style.width=progress+'%';if(match.finish!==null){finished=true;started=false;put(RACE_STORY_KEY,true);reward(raceRank(match)===1?3:1);p.querySelector('#raceStart').hidden=false;p.querySelector('#raceStart').textContent='↻ Race again';toast('Wonderful driving! You finished!');}}next-=dt;if(next<=0){let lane=[-.65,0,.65][Math.floor(Math.random()*3)];if(!competitive)objects.push({kind:'star',z:12,lane},{kind:'star',z:13.5,lane},{kind:'star',z:15,lane});if(Math.random()<.35)objects.push({kind:'gate',z:19,lane:0});next=2.8}for(let o of objects){o.z-=dt*speed*.029;if(o.z<1.3&&!o.checked){o.checked=true;if(o.kind==='gate'){boost();continue}if(!competitive&&Math.abs(position-o.lane)<.69){score++;sound('pop');for(let i=0;i<8;i++)particles.push({x:480,y:350,start:t,vx:(Math.random()-.5)*250});if(score>=10){reward(3);score=0;lap++;p.querySelector('#raceLap').textContent=lap;boostUntil=t+4000;toast('Rainbow champion! ⭐')}p.querySelector('#raceScore').textContent=score;p.querySelector('#raceMeter').style.width=(score*10)+'%'}}}objects=objects.filter(o=>o.z>1)}draw(t);frame=requestAnimationFrame(loop)}
 frame=requestAnimationFrame(loop);cleanup=()=>{alive=false;cancelAnimationFrame(frame);window.removeEventListener('deviceorientation',orientation);window.removeEventListener('keydown',key);window.removeEventListener('keyup',key)}
}

function atlasIcon(name,slot,cls='treat-thumb'){return '<span aria-hidden="true" class="'+cls+'" style="background-image:url(assets/'+name+'.webp);background-position:'+((slot%3)*50)+'% '+(Math.floor(slot/3)*100)+'%"></span>'}
function drawAtlas(c,art,slot,x,y,w,h=w){if(!artReady(art))return false;const sw=art.naturalWidth/3,sh=art.naturalHeight/2;c.drawImage(art,slot%3*sw,Math.floor(slot/3)*sh,sw,sh,x-w/2,y-h/2,w,h);return true}
function bakery(p){
 const types=RECIPES.map(r=>r.name),frostings=['Strawberry','Blueberry','Lilac','Lemon','Mint','Vanilla'],colors=['#f5a0c9','#9fcbfa','#c6a5f4','#ffdc81','#8bdcc0','#fff0db'],decorations=[['🌈','Sprinkles'],['⭐','Stars'],['💗','Hearts'],['🍓','Berries'],['✨','Glitter'],['🍫','Chocolate']];
 const scene=studioArt('bakery-scene'),atlas=studioArt('bakery-sprites'),ingredientsArt=studioArt('bakery-ingredients'),fairy=studioArt('bakery-fairy'),tintCache=new Map();
 let flow=freshBake(),frost=-1,items=[],tool=0,alive=true,frame,particles=[],last=performance.now(),drag=false,ptr=null,stirDistance=0,stirAngle=0,pourFX=[],biteAt=-10000,bitePending=false,spoonAt=0,feedDrag=false,feedPoint=null,ghost=null,recipeModal=null;
 let recipes=get('bakery-recipes',[]);if(!Array.isArray(recipes))recipes=[];let served=+get('bakery-served',0)||0;
 p.classList.add('premium-studio','premium-bakery','hands-on-bakery');
 p.innerHTML='<div class="creative-grid bakery-grid"><div class="studio-main"><div class="studio-scene-label"><span>Little Wonder Bakery</span><span class="studio-scene-note" id="servedCount">🧁 '+served+' served</span></div><div class="bakery-stage-wrap"><canvas class="creative-stage" width="720" height="540" aria-label="Interactive baking worktop"></canvas><div id="bakeStatus" class="stage-toast" hidden></div><div id="bakeMeter" class="bake-meter" hidden><div><i></i></div><span></span></div></div><p id="bakeHint" class="creative-hint" role="status">Choose a treat to make!</p><div class="photo-actions"><button id="undoBake" class="secondary" hidden>↶ Undo topping</button><button id="recipeBook" class="secondary">📖 My treats</button><button id="newBake" class="secondary">↺ New treat</button></div></div><aside class="creative-side"><h2 id="bakeTitle" class="creative-title">Choose a recipe</h2><div id="bakeSteps" class="bake-steps"></div><div id="bakeOptions" class="bake-options"></div><div class="pet-actions"><button id="bakeAction" class="primary">Start baking</button></div></aside></div>';
 const cv=p.querySelector('canvas'),{c,gradient,ellipse,rounded,shape,line,star,text}=studioPainter(cv),$=id=>p.querySelector('#'+id);
 const stage=()=>flow.stage, type=()=>flow.type, required=()=>RECIPES[type()].ingredients;
 const titles={choose:'Choose a recipe',add:'Add your ingredients',mix:'Mix the batter',pour:'Fill the baking tray',oven:'Time to bake',baking:'In the oven',ready:'Fresh from the oven',decorate:'Make it beautiful',feed:'Tea with Princess Pippa',served:'Lovely baking!'};
 const hints={choose:'Choose a treat to make!',add:'Drag each ingredient into the bowl, or tap it to pour.',mix:'Swirl your finger around the bowl, or tap Stir!',pour:'Tap the tray to pour in the batter.',oven:'Tap the oven to start baking.',baking:'Watch your treat turn golden!',ready:'Ding! Take your treat out of the oven.',decorate:'Pick frosting, then tap or swipe to add toppings.',feed:'Drag your treat to Pippa’s mouth, or tap Give a bite.',served:'Pippa loved your treat! Your recipe is saved.'};
 function go(event,value){let n=bakeStep(flow,event,value);if(n===flow)return false;let old=stage();flow=n;if(old!==stage()){$('bakeHint').textContent=hints[stage()];if(stage()==='mix')speak('Let’s mix it!');if(stage()==='ready'){sound('bake');confetti(360,280,18)}if(stage()==='feed')speak('May I try your delicious treat?');}render();return true}
 function meter(){let max=1,v=0,label='';if(stage()==='add'){max=required().length;v=flow.added.length;label=v+' / '+max+' ingredients'}else if(stage()==='mix'){max=MIX_TARGET;v=flow.mix;label=v+' / '+max+' stirs'}else if(stage()==='baking'){v=Math.max(0,Math.min(1,(performance.now()-flow.bakeAt)/BAKE_MS));label='Baking…'}else if(stage()==='feed'){max=BITES;v=flow.bites;label=v+' / '+max+' bites'}let m=$('bakeMeter');m.hidden=!label;m.querySelector('i').style.width=(v/max*100)+'%';m.querySelector('span').textContent=label}
 function render(){
  const steps=[['choose','Recipe','📖'],['add','Add','🥚'],['mix','Mix','🥄'],['pour','Bake','🔥'],['decorate','Decorate','🧁'],['feed','Share','💗']],idx=({choose:0,add:1,mix:2,pour:3,oven:3,baking:3,ready:3,decorate:4,feed:5,served:5})[stage()];
  $('bakeSteps').innerHTML=steps.map(([id,name,icon],i)=>'<span class="'+(i===idx?'active':i<idx?'complete':'')+'">'+(i<idx?'✓':icon)+' '+name+'</span>').join('');
  $('bakeTitle').textContent=titles[stage()];$('undoBake').hidden=stage()!=='decorate';
  let markup='', action='',disabled=false;
  if(stage()==='choose'){markup=types.map((name,i)=>'<button class="creative-choice '+(i===type()?'selected':'')+'" data-treat="'+i+'">'+atlasIcon('bakery-sprites',i)+name+'</button>').join('');action='👩‍🍳 Start baking'}
  else if(stage()==='add'){markup=required().map(i=>'<button class="ingredient-card '+(flow.added.includes(i)?'added':'')+'" data-ingredient="'+i+'" '+(flow.added.includes(i)?'disabled':'')+'><span class="ingredient-art" style="--ix:'+((i%3)*50)+'%;--iy:'+(Math.floor(i/3)*100)+'%"><span>'+INGREDIENTS[i].icon+'</span></span><strong>'+INGREDIENTS[i].name+'</strong><small>'+(flow.added.includes(i)?'✓ Added':'Tap or drag')+'</small></button>').join('');action='🥄 Mix ingredients';disabled=flow.added.length!==required().length}
  else if(stage()==='mix'){markup='<div class="bake-instruction"><span>🥄</span><strong>Stir, stir, stir!</strong><p>Make the batter nice and smooth.</p><button id="stirTap" class="secondary">↻ Stir</button></div>';action='✓ Batter ready';disabled=flow.mix<MIX_TARGET}
  else if(stage()==='pour'){markup='<div class="bake-instruction"><span>🧁</span><strong>Fill your tray</strong><p>Pour your smooth batter into the '+(type()===0?'cupcake cases':type()===1?'cookie tray':'donut mold')+'.</p></div>';action='Pour batter'}
  else if(stage()==='oven'||stage()==='baking'||stage()==='ready'){markup='<div class="bake-instruction"><span>'+(stage()==='ready'?'🔔':'⏲️')+'</span><strong>'+(stage()==='ready'?'Ding! All done!':stage()==='baking'?'Smells delicious!':'Into the oven')+'</strong><p>'+(stage()==='ready'?'Your treat is ready to decorate.':'Watch the batter turn into a golden treat.')+'</p></div>';action=stage()==='ready'?'Take it out':stage()==='oven'?'🔥 Start oven':'Baking…';disabled=stage()==='baking'}
  else if(stage()==='decorate'){markup='<h3>Frosting</h3><div class="bake-colors">'+colors.map((color,i)=>'<button aria-label="'+frostings[i]+'" class="bake-color '+(i===frost?'selected':'')+'" style="--icing:'+color+'" data-frost="'+i+'"><span></span><small>'+frostings[i]+'</small></button>').join('')+'</div><h3>Toppings</h3><div class="bake-toppings">'+decorations.map(([icon,name],i)=>'<button class="creative-choice '+(tool===i?'selected':'')+'" data-topping="'+i+'"><span>'+icon+'</span>'+name+'</button>').join('')+'</div>';action='💗 Share with Pippa'}
  else if(stage()==='feed'){markup='<div class="bake-instruction"><span>💗</span><strong>Princess Pippa</strong><p>She can’t wait to taste your creation!</p></div>';action='Give a bite'}
  else{markup='<div class="served-message"><span>⭐</span><strong>Yummy!</strong><p>Pippa loved it! Find your creation in My treats.</p></div>';action='🧁 Bake another'}
  $('bakeOptions').innerHTML=markup;$('bakeAction').textContent=action;$('bakeAction').disabled=disabled;meter();
  p.querySelectorAll('[data-treat]').forEach(b=>b.onclick=()=>{go('choose',+b.dataset.treat);sound()});
  p.querySelectorAll('[data-frost]').forEach(b=>b.onclick=()=>{frost=+b.dataset.frost;sound('sprinkle');render()});
  p.querySelectorAll('[data-topping]').forEach(b=>b.onclick=()=>{tool=+b.dataset.topping;if(frost<0)frost=0;render();$('bakeHint').textContent='Tap your treat to add '+decorations[tool][1].toLowerCase()+'!';sound()});
  p.querySelectorAll('[data-ingredient]').forEach(bindIngredient);
  if($('stirTap'))$('stirTap').onclick=stir;
 }
 function restart(){flow=freshBake();frost=-1;items=[];particles=[];pourFX=[];stirDistance=0;biteAt=-10000;bitePending=false;feedDrag=false;$('bakeHint').textContent=hints.choose;render()}
 function add(i){if(!go('add',i))return;pourFX.push({i,t:performance.now()});sound('pop');confetti(360,255,5);$('bakeHint').textContent=flow.added.length===required().length?'Everything is in! Let’s mix.':INGREDIENTS[i].name+' is in the bowl!';speak(INGREDIENTS[i].name)}
 function bindIngredient(b){
  if(b.disabled)return;let start=null,moving=false;
  b.onclick=()=>{if(!moving)add(+b.dataset.ingredient);moving=false};
  b.onpointerdown=e=>{if(e.button!==0&&e.pointerType==='mouse')return;start={x:e.clientX,y:e.clientY};moving=false;b.setPointerCapture(e.pointerId)};
  b.onpointermove=e=>{if(!start)return;if(!moving&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<9)return;moving=true;if(!ghost){ghost=document.createElement('div');ghost.className='ingredient-ghost';ghost.append(b.querySelector('.ingredient-art').cloneNode(true));document.body.append(ghost)}ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';cv.classList.add('bowl-target')};
  const end=(e,commit)=>{if(!start)return;start=null;ghost?.remove();ghost=null;cv.classList.remove('bowl-target');if(moving&&commit){const q=point(e);if(q.x>=125&&q.x<=595&&q.y>=135&&q.y<=480)add(+b.dataset.ingredient);else $('bakeHint').textContent='Drop the ingredient into the bowl, or tap it.'}};
  b.onpointerup=e=>end(e,true);b.onpointercancel=e=>end(e,false);
 }
 function stir(){if(flow.mix>=MIX_TARGET)return;if(go('stir')){spoonAt=performance.now();stirAngle+=Math.PI*.8;sound('bubble');confetti(360,275,3);if(flow.mix===MIX_TARGET)$('bakeHint').textContent='Perfect! Your batter is smooth.'}}
 function frostingArt(index){if(index<0||!artReady(atlas))return null;if(tintCache.has(index))return tintCache.get(index);const tile=document.createElement('canvas'),w=tile.width=240,h=tile.height=240,g=tile.getContext('2d',{willReadFrequently:true});drawAtlas(g,atlas,3,w/2,h/2,w);const im=g.getImageData(0,0,w,h),d=im.data,hex=colors[index],rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const l=.299*d[i]+.587*d[i+1]+.114*d[i+2];for(let j=0;j<3;j++)d[i+j]=Math.max(0,Math.min(255,rgb[j]+(l-180)*.94))}g.putImageData(im,0,0);tintCache.set(index,tile);return tile}
 function confetti(x,y,n=10){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*175,vy:-40-Math.random()*130,age:0,life:.65+Math.random()*.5,color:colors[i%6]})}
 function place(q){if(stage()!=='decorate')return;if(type()===0){if(q.y<138||q.y>335||Math.abs(q.x-360)>110)return}else{const radius=Math.hypot(q.x-360,q.y-318);if(radius>111||(type()===2&&radius<45))return}if(frost<0)frost=0;if(items.length>=100)return;items.push({x:q.x,y:q.y,tool,color:Math.floor(Math.random()*6),r:Math.random()*6.28});confetti(q.x,q.y,4);sound('sprinkle')}
 function point(e){let r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*720/r.width,y:(e.clientY-r.top)*540/r.height}}
 function bite(){if(stage()!=='feed'||bitePending||performance.now()-biteAt<650)return;biteAt=performance.now();bitePending=true;sound('pop');$('bakeAction').disabled=true;$('bakeHint').textContent='Pippa is tasting your treat…'}
 function completeBite(){bitePending=false;go('bite');confetti(360,225,12);if(stage()==='served'){served++;put('bakery-served',served);recipes=[{type:type(),frost,items:items.slice(),id:Date.now()},...recipes].slice(0,12);put('bakery-recipes',recipes);$('servedCount').textContent='🧁 '+served+' served';reward(1);speak('Yummy! Thank you, little baker!')}else{$('bakeHint').textContent=['','Mmm! Another bite?','One last delicious bite!'][flow.bites]}}
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=true;ptr=point(e);if(stage()==='decorate')place(ptr);else if(stage()==='mix'){if(ptr.x>125&&ptr.x<595&&ptr.y>140&&ptr.y<465){stirDistance=0;stir()}}else if(stage()==='pour'||stage()==='oven'||stage()==='ready')$('bakeAction').click();else if(stage()==='feed'){feedDrag=true;feedPoint=ptr}};
 cv.onpointermove=e=>{if(!drag||!ptr)return;let q=point(e),d=Math.hypot(q.x-ptr.x,q.y-ptr.y);if(stage()==='mix'&&q.x>125&&q.x<595&&q.y>140&&q.y<465){stirDistance+=Math.min(d,100);stirAngle+=d/90;if(stirDistance>90){stirDistance=0;stir()}}else if(stage()==='decorate'&&d>24)place(q);else if(stage()==='feed'&&feedDrag)feedPoint=q;if(d>8)ptr=q};
 cv.onpointerup=e=>{if(stage()==='feed'&&feedDrag){let q=point(e);if(q.x>235&&q.x<490&&q.y>95&&q.y<350)bite()}feedDrag=false;feedPoint=null;drag=false};cv.onpointercancel=()=>{drag=false;feedDrag=false;feedPoint=null};
 $('undoBake').onclick=()=>{if(stage()==='decorate')items.pop();sound()};$('newBake').onclick=restart;
 $('bakeAction').onclick=()=>{switch(stage()){case 'choose':go('start');break;case 'add':go('mixStart');break;case 'mix':go('mixDone');break;case 'pour':go('pour');sound('bubble');break;case 'oven':go('bake',performance.now());sound('bake');break;case 'ready':go('takeOut');break;case 'decorate':go('offer');break;case 'feed':bite();break;case 'served':restart();break}};
 $('recipeBook').onclick=()=>{const m=recipeModal=document.createElement('div');m.className='modal';m.innerHTML='<div class="modal-card profile-card"><h2>My treats</h2><p>'+ (recipes.length?'Tap a treat to decorate it again.':'Bake and share your first treat!')+'</p><div class="recipe-grid">'+recipes.map((r,i)=>'<button class="creative-choice" data-recipe="'+i+'">'+atlasIcon('bakery-sprites',r.type)+'<strong>'+types[r.type]+'</strong><small>'+ (r.frost>=0?frostings[r.frost]:'Plain')+' · '+r.items.length+' toppings</small></button>').join('')+'</div><button class="primary" id="closeRecipes">Done</button></div>';document.body.append(m);m.querySelector('#closeRecipes').onclick=()=>{m.remove();recipeModal=null};m.querySelectorAll('[data-recipe]').forEach(b=>b.onclick=()=>{let r=recipes[+b.dataset.recipe];flow=freshBake(r.type,'decorate');bitePending=false;biteAt=-10000;frost=r.frost;items=r.items.map(x=>({...x}));$('bakeHint').textContent=hints.decorate;render();m.remove();recipeModal=null})};
 function plate(x=360,y=407){ellipse(x,y+20,226,38,'#8f698c3d');ellipse(x,y,225,36,gradient(0,y-33,0,y+43,'#fefbff','#c7a6df'),'#fff5dc',3);ellipse(x,y-5,192,25,'#fffdf3')}
 function treat(x=360,y=318,scale=1){c.save();c.translate(x,y);c.scale(scale,scale);c.translate(-360,-318);let yy=type()===0?327:318;const size=type()===0?263:276;if(!drawAtlas(c,atlas,type(),360,yy,size))ellipse(360,yy,118,85,gradient(260,240,450,400,'#ffe0a6','#d39854'));
  if(frost>=0){if(type()===0){const art=frostingArt(frost);if(art)c.drawImage(art,225,80,270,260);else ellipse(360,231,112,72,colors[frost])}else{const icing=gradient(245,220,475,390,'#fffaf4',colors[frost]);if(type()===2){c.save();c.strokeStyle=icing;c.lineWidth=56;c.beginPath();c.ellipse(360,318,86,86,0,0,Math.PI*2);c.stroke();c.restore()}else ellipse(360,318,105,105,icing,'#fff3e6',2)}}
  for(const q of items){c.save();c.translate(q.x,q.y);c.rotate(q.r);if(q.tool===0)rounded(-11,-3,22,6,3,colors[q.color]);else if(q.tool===1)star(0,0,10,'#ffe278');else if(q.tool===2)text('♥',0,0,21,'#ed74a6');else if(q.tool===3){if(!drawAtlas(c,atlas,4,0,0,39))text('🍓',0,0,27)}else if(q.tool===4){star(0,0,11,'#fff7ce');star(8,-9,4,'#fff')}else ellipse(0,0,9,8,gradient(-8,-8,9,9,'#b47658','#6b392e'));c.restore()}c.restore()
 }
 function ingredient(i,x,y,size){if(!drawAtlas(c,ingredientsArt,i,x,y,size))text(INGREDIENTS[i].icon,x,y,size*.65)}
 function bowl(t,small=false){c.save();if(small){c.translate(102,115);c.scale(.58,.58)}ellipse(360,414,204,33,'#7a527b38');shape(gradient(175,245,545,440,'#fae8ff','#a675c1'),q=>{q.moveTo(175,267);q.bezierCurveTo(186,450,260,461,360,461);q.bezierCurveTo(460,461,534,450,545,267);q.closePath()},'#fff2fc',4);ellipse(360,265,186,75,gradient(190,190,530,325,'#fffdfb','#b383c1'),'#fdf3ff',8);ellipse(360,271,167,58,gradient(220,222,490,315,'#a475a8','#e1b6db'));
  if(flow.added.length){let smooth=flow.mix/MIX_TARGET;ellipse(360,281,151,48,gradient(215,235,500,320,'#fff2bc','#e8b875'));if(smooth<1)for(let j=0;j<flow.added.length;j++){let a=j*2.4+stirAngle,r=70+12*(j%2);ellipse(360+Math.cos(a)*r,278+Math.sin(a)*27,25*(1-smooth)+5,13*(1-smooth)+3,INGREDIENTS[flow.added[j]].color)}if(stage()==='mix'||small){c.save();c.translate(360+Math.cos(stirAngle)*66,274+Math.sin(stirAngle)*22);c.rotate(-.5+Math.cos(stirAngle)*.4);rounded(-10,-145,20,155,10,gradient(-10,0,10,0,'#bc825e','#f6c48c'));ellipse(0,8,22,36,gradient(-22,-12,22,33,'#a66e4a','#e4af7d'));c.restore()}}
  shape('#fff6ff56',q=>{q.moveTo(208,327);q.quadraticCurveTo(229,410,281,426);q.quadraticCurveTo(236,360,232,320)});c.restore()
 }
 function tray(x,y,filled){rounded(x-153,y-65,306,130,31,gradient(x-153,y-60,x+153,y+60,'#ede6f9','#b99bcb'),'#fff9ff');for(let i=0;i<3;i++){let xx=x+(i-1)*87;ellipse(xx,y,37,44,'#9779b1','#dcd0eb',3);if(filled){ellipse(xx,y,32,35,gradient(xx-30,y-30,xx+30,y+30,'#fff0bf','#ebba70'));if(type()===2)ellipse(xx,y,10,12,'#a98ab5')}}}
 function oven(t){const baking=stage()==='baking',ready=stage()==='ready',prog=baking?Math.min(1,(t-flow.bakeAt)/BAKE_MS):ready?1:0;rounded(151,115,418,326,34,gradient(151,115,569,441,'#f9d2e2','#cf87b6'),'#fff9f5');rounded(175,137,370,62,20,'#fff7ef');for(let i=0;i<3;i++)ellipse(210+i*48,168,15,15,gradient(0,151,0,184,'#fff','#c5a4c0'),'#e9d4ea',2);rounded(404,150,120,36,12,'#855875');text(ready?'DING!':baking?'WARM':'READY',464,169,16,'#fff8c3');rounded(175,209,370,187,18,gradient(175,209,545,396,baking?'#a65e4f':'#69445c',baking?'#f1ad66':'#a97991'),'#fff3e8');rounded(195,227,330,12,6,'#fff5db');if(ready||baking){for(let j=0;j<3;j++){let xx=360+(j-1)*88;ellipse(xx,333,37,12,'#6c463c70');ellipse(xx,315-prog*9,31,17+prog*13,gradient(xx-20,285,xx+20,338,'#fff0aa',prog>.6?'#c98a4e':'#e6b574'));if(type()===2)ellipse(xx,309,9,7,'#9e694d')}}else tray(360,324,true);rounded(282,414,156,11,5,'#fff4ed');if(baking)rounded(282,414,156*prog,11,5,'#f9d77d');if(ready)star(555,117,22,'#ffe699')}
 function princess(t){let since=t-biteAt,open=stage()==='feed'&&(feedDrag||bitePending&&since<320),pose=stage()==='served'||bitePending&&since>=320?2:open?1:0;let wobble=Math.sin(t/760)*3+(bitePending&&since>=320?Math.sin(since/60)*2:0);if(artReady(fairy)){const sw=fairy.naturalWidth/3,sh=fairy.naturalHeight,scale=Math.min(490/sw,365/sh),w=sw*scale,h=sh*scale;c.drawImage(fairy,pose*sw,0,sw,sh,360-w/2,18+wobble,w,h)}else if(artReady(characterSprites.faces[0])){drawBlinking(c,characterSprites.faces[0],dollEyes[0],blinkAmount(t),215,25+wobble,290,290)}else{text('👑',360,140,100);text('😊',360,215,100)}}
 function draw(t){if(!alive)return;let dt=Math.min(.08,(t-last)/1000);last=t;if(!paintBackdrop(c,scene,720,540)){c.fillStyle=gradient(0,0,0,540,'#fce3ee','#ffedc6');c.fillRect(0,0,720,540)}
  switch(stage()){
   case 'choose':plate();treat(360,318);break;
   case 'add':case 'mix':bowl(t);for(const q of pourFX){let a=(t-q.t)/650;if(a>=0&&a<1){let x=360+160*(1-a),y=125+135*a;c.save();c.translate(x,y);c.rotate(-a*1.1);ingredient(q.i,0,0,92);c.restore();for(let j=0;j<6;j++)ellipse(x-15-j*5,y+35+j*8,4,5,INGREDIENTS[q.i].color)}}pourFX=pourFX.filter(q=>t-q.t<650);break;
   case 'pour':bowl(t,true);tray(443,377,false);text('↓',390,220,43,'#9b6eb0');break;
   case 'oven':case 'baking':case 'ready':oven(t);if(stage()==='baking'){meter();go('tick',t)}break;
   case 'decorate':plate();treat();break;
   case 'feed':case 'served':if(bitePending&&t-biteAt>=850)completeBite();princess(t);plate(360,453);if(stage()==='feed'){let q=feedDrag&&feedPoint?feedPoint:{x:360,y:385};let s=.64*(1-flow.bites*.24);if(bitePending){let f=Math.min(1,(t-biteAt)/320);q={x:360,y:385-192*f};s*=1-f*.65}if(!bitePending||t-biteAt<320)treat(q.x,q.y,s)}else{for(let i=0;i<5;i++)star(240+i*60,95+Math.sin(t/500+i)*12,10,'#fff0a5');text('Thank you!',360,439,32,'#82528c')}break;
  }
  for(const q of particles){q.age+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=120*dt;c.globalAlpha=Math.max(0,1-q.age/q.life);star(q.x,q.y,5,q.color);c.globalAlpha=1}particles=particles.filter(q=>q.age<q.life);frame=requestAnimationFrame(draw)
 }
 render();frame=requestAnimationFrame(draw);cleanup=()=>{alive=false;cancelAnimationFrame(frame);ghost?.remove();recipeModal?.remove()}
}
function ocean(p){
 const species=['Baby turtle','Sunshine fish','Little octopus','Pink axolotl','Seahorse','Starfish','Little dolphin','Jellybean jellyfish','Baby shark','Coral crab','Puffy pufferfish','Magic narwhal'];
 const worlds=[
  {name:'Coral Kingdom',art:'coral-kingdom',icon:'🐚',ids:[0,1,2,9],color:'#b5eee6',treasures:[0,2,5]},
  {name:'Mermaid Lagoon',art:'mermaid-lagoon',icon:'🪸',ids:[3,4,6,11],color:'#f4d4f2',treasures:[0,2,3]},
  {name:'Glitter Cove',art:'glitter-cove',icon:'💎',ids:[5,7,8,10],color:'#dbd5ff',treasures:[0,4,3]}
 ];
 const names=['Pearl shell','Golden sea star','Magic crystal','Spiral shell'],prizeTypes={2:'pearl',3:'gold',4:'gem',5:'shell'};
 const decorNames=['Pink coral','Mermaid castle','Seaweed garden','Treasure chest','Crystal garden','Pearl shell'];
 let found=get('ocean-found',[]);if(!Array.isArray(found))found=[];found=[...new Set(found.filter(i=>Number.isInteger(i)&&i>=0&&i<species.length))];
 let shells=Math.max(0,+get('ocean-shells',0)||0),treasure=get('ocean-adventure-treasure',{pearls:0,gems:0,gold:0,opened:0});if(!treasure||typeof treasure!=='object')treasure={pearls:0,gems:0,gold:0,opened:0};for(const k of ['pearls','gems','gold','opened'])treasure[k]=Math.max(0,+treasure[k]||0);
 let tank=get('ocean-aquarium',null);if(!tank||typeof tank!=='object')tank={friends:found.slice(0,4),decor:[]};tank.friends=Array.isArray(tank.friends)?[...new Set(tank.friends.filter(i=>found.includes(i)))].slice(0,6):[];tank.decor=Array.isArray(tank.decor)?tank.decor.filter(i=>Number.isInteger(i)&&i>=0&&i<6).slice(0,5):[];
 const firstAtlas=studioArt('ocean-sprites-clean'),secondAtlas=studioArt('ocean-friends-new'),treasureArt=studioArt('ocean-treasures'),decorArt=studioArt('ocean-decor');
 const icon=(i,cls='adventure-thumb')=>atlasIcon(i<6?'ocean-sprites-clean':'ocean-friends-new',i%6,cls);
 const modes=[['meet','👋','Say hello'],['feed','🍓','Feed'],['tickle','🫧','Tickle'],['play','💗','Play']];
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 let alive=true,raf,last=performance.now(),world=0,inTank=false,camera=0,targetCam=0,mode='meet',creatures=[],treasures=[],decor=[],activeFX=[],gesture=null,dragging=false,lastMove=0,treasureRound=0,rounds=[null,null,null],sceneW=720,sceneH=420,fishCache=new Map(),timerList=[],ambience=null,tankPanel='friends';
 p.classList.add('premium-ocean-adventure','premium-studio');
 p.innerHTML='<div class="ocean-travel" id="oceanTravel"></div><div class="adventure-hud"><div><strong id="adventureTitle">Coral Kingdom</strong><small id="adventureHint" aria-live="polite">Tap a swimming friend or swipe to explore!</small></div><div class="adventure-counters"><span title="Seashells">🐚 <b id="shells"></b></span><span title="Pearls">🦪 <b id="pearls"></b></span><span title="Gems">💎 <b id="gems"></b></span><button id="friendBook" class="adventure-book" aria-label="Open ocean friend collection">🐠 <b id="friendCount"></b></button></div></div><div class="adventure-seascape" id="adventureStage" aria-label="Explore the ocean. Tap sea creatures and treasures, swipe the water to travel."><div class="adventure-panorama" id="panorama"></div><div class="adventure-light" aria-hidden="true"></div><div class="adventure-ambient" aria-hidden="true" id="ambient"></div><div id="adventureDecor" class="adventure-layer"></div><div id="adventureTreasures" class="adventure-layer"></div><div id="adventureAnimals" class="adventure-layer"></div><div id="adventureFX" class="adventure-layer fx-layer" aria-hidden="true"></div><button class="ocean-nav ocean-left" id="oceanLeft" aria-label="Explore left">‹</button><button class="ocean-nav ocean-right" id="oceanRight" aria-label="Explore right">›</button><div class="sea-map" id="seaMap" aria-hidden="true"><i id="seaMapMarker"></i></div><div class="treasure-progress" id="treasureProgress"></div></div><div class="adventure-tools" id="adventureTools"></div><div id="aquariumControls" hidden></div>';
 const $=id=>p.querySelector('#'+id),stage=$('adventureStage');
 function save(){put('ocean-found',found);put('ocean-shells',shells);put('ocean-adventure-treasure',treasure);put('ocean-aquarium',tank)}
 function counters(){$('shells').textContent=shells;$('pearls').textContent=treasure.pearls;$('gems').textContent=treasure.gems;$('friendCount').textContent=found.length+'/'+species.length}
 function hint(v){$('adventureHint').textContent=v}
 function underwater(key){if(!fxOn)return;try{const a=new Audio('assets/ocean-fx-'+key+'.mp3');a.volume=key==='treasure'?.40:.34;a.play().catch(()=>{});if(key==='splash')sound('bubble')}catch{sound('pop')}}
 function startAmbience(){if(!fxOn||ambience)return;try{ambience=new Audio('assets/ocean-fx-ambience.mp3');ambience.loop=true;ambience.volume=.055;ambience.play().catch(()=>{})}catch{}}
 const wake=()=>startAmbience();stage.addEventListener('pointerdown',wake,{once:true});p.addEventListener('pointerdown',wake,{once:true});
 function syncAmbience(){if(ambience){if(fxOn&&!document.hidden)ambience.play().catch(()=>{});else ambience.pause()}}
 document.addEventListener('visibilitychange',syncAmbience);
 function later(fn,ms){const id=setTimeout(()=>{if(alive)fn()},ms);timerList.push(id)}
 function travelControls(){$('oceanTravel').innerHTML=worlds.map((w,i)=>'<button class="ocean-location '+(!inTank&&world===i?'selected':'')+'" data-world="'+i+'" aria-pressed="'+(!inTank&&world===i)+'"><span class="location-art" style="background-image:url(assets/'+w.art+'.webp)"></span><span>'+w.icon+' '+w.name+'</span></button>').join('')+'<button class="ocean-location aquarium-location '+(inTank?'selected':'')+'" id="visitTank" aria-pressed="'+inTank+'"><span class="location-art" style="background-image:url(assets/aquarium.webp)"></span><span>🏡 My aquarium</span></button>';p.querySelectorAll('[data-world]').forEach(b=>b.onclick=()=>go(+b.dataset.world,false));$('visitTank').onclick=()=>go(world,true)}
 function toolControls(){$('adventureTools').innerHTML=modes.map(([id,ic,name])=>'<button class="adventure-tool '+(mode===id?'selected':'')+'" data-mode="'+id+'" aria-pressed="'+(mode===id)+'"><span>'+ic+'</span><strong>'+name+'</strong></button>').join('')+(inTank?'':'<button class="adventure-tool treasure-tool" id="seekTreasure"><span>🔎</span><strong>Find treasure</strong></button>');p.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;const words={meet:'Tap a friend to say hello!',feed:'Tap a friend to give them a yummy treat!',tickle:'Tap a friend for a little tickle!',play:'Tap a friend to play together!'};hint(words[mode]);toolControls();sound()});const seek=$('seekTreasure');if(seek)seek.onclick=()=>{const next=treasures.find(t=>!t.open);if(next){targetCam=clamp(next.x-.55,0,.78);next.el.classList.add('treasure-pulse');later(()=>next.el.classList.remove('treasure-pulse'),2500);hint('Look for the glowing treasure on the sand!');sound('pop')}else{rounds[world]=null;go(world,false);hint('More treasures have washed into the reef!')}}}
 function updateTreasureProgress(){let box=$('treasureProgress');if(inTank){box.hidden=true;return}box.hidden=false;const n=treasures.filter(t=>t.open).length;box.innerHTML='<span>Treasure hunt</span><div>'+treasures.map(t=>'<i class="'+(t.open?'found':'')+'">'+(t.open?'★':'☆')+'</i>').join('')+'</div>';if(n===treasures.length&&n>0)hint('You found every treasure! Tap Find treasure for a new hunt.')}
 function makeCreature(id,index,total){
  const a=document.createElement('button');a.className='adventure-creature';a.setAttribute('aria-label',species[id]);a.innerHTML='<span class="adventure-swimmer">'+icon(id,'swimmer-art')+'<canvas width="320" height="320" aria-hidden="true"></canvas></span><span class="swimmer-name">'+species[id]+'</span>';const canvas=a.querySelector('canvas'),size=[.19,.17,.18,.18,.15,.16,.20,.16,.20,.17,.17,.21][id];a.style.setProperty('--creature-size',(size*100)+'%');
  const place=inTank?tankHome(index,total):[.22+index*.43,.29+(index%2)*.32];
  const obj={id,index,el:a,inner:a.querySelector('.adventure-swimmer'),canvas,ctx:canvas.getContext('2d'),source:null,size,baseX:place[0],baseY:place[1],x:place[0],y:place[1],face:1,phase:index*1.87+id*.37,speed:.13+(id%4)*.019,react:0,behavior:'',lastBlink:false,eyes:null};
  a.onclick=e=>{e.stopPropagation();interact(obj)};$('adventureAnimals').append(a);creatures.push(obj)
 }
 // Atlas tiles have calibrated eye positions in their 320px square. A short
 // illustrated eyelid patch is reused for each blink, rather than shrinking the animal.
 const eyesById=[
 [[170,124,28,29],[269,106,23,27]],[[187,166,29,30],[272,150,15,22]],[[115,121,25,26],[210,132,26,27]],
 [[166,154,21,23],[246,140,17,22]],[[155,98,20,20]],[[113,163,21,23],[200,165,21,23]],
 [[213,142,27,28]],[[151,130,28,28],[241,110,21,25]],[[212,150,28,28]],[[135,94,24,26],[210,82,23,26]],[[199,145,29,29],[281,134,15,23]],[[210,170,28,31],[286,150,12,22]]
 ];
 function prepareCreature(a){
  if(a.source)return true;const sheet=a.id<6?firstAtlas:secondAtlas;if(!artReady(sheet))return false;
  let pair=fishCache.get(a.id);if(!pair){const tile=document.createElement('canvas');tile.width=tile.height=320;const c=tile.getContext('2d');drawAtlas(c,sheet,a.id%6,160,160,320);pair={tile,eyes:eyesById[a.id]};fishCache.set(a.id,pair)}
  a.source=pair.tile;a.eyes=pair.eyes;a.ctx.drawImage(a.source,0,0);a.canvas.classList.add('ready');return true
 }
 function createTreasure(slot,x,kind,opened=false){
  const el=document.createElement('button');el.className='adventure-treasure'+(opened?' collected':'');el.setAttribute('aria-label',kind===0?'Hidden treasure chest':kind===2?'Pearl shell':kind===3?'Golden sea star':kind===4?'Crystal treasure':'Spiral seashell');el.innerHTML=atlasIcon('ocean-treasures',opened&&kind===0?1:kind,'treasure-art')+'<span class="treasure-glow"></span>';const t={slot,x,y:.82+(slot%2)*.07,kind,open:opened,el};if(opened)el.disabled=true;el.onclick=e=>{e.stopPropagation();findTreasure(t)};$('adventureTreasures').append(el);treasures.push(t)
 }
 function placeDecor(id,index,tankMode){const el=document.createElement('div');el.className='adventure-plant';el.innerHTML=atlasIcon('ocean-decor',id,'plant-art');el.style.setProperty('--plant-rotation',(index%2?2:-2)+'deg');$('adventureDecor').append(el);decor.push({el,x:tankMode?.24+index*.52/Math.max(1,Math.max(4,tank.decor.length-1)):.09+index*.43,y:tankMode?.83:.88+(index%2)*.04,size:tankMode?(id===1?.15:.11):(id===1?.18:.13)})}
 function ambient(){const el=$('ambient');el.replaceChildren();for(let i=0;i<17;i++){let b=document.createElement('i');b.style.setProperty('--x',(5+(i*23)%92)+'%');b.style.setProperty('--sz',(4+(i*7)%17)+'px');b.style.setProperty('--delay',(-i*1.2)+'s');b.style.setProperty('--duration',(7+i%6)+'s');el.append(b)}}
 function go(w,tankMode){
  if(!alive)return;world=w;inTank=tankMode;camera=targetCam=0;gesture=null;dragging=false;creatures=[];treasures=[];decor=[];activeFX=[];$('adventureAnimals').replaceChildren();$('adventureTreasures').replaceChildren();$('adventureDecor').replaceChildren();$('adventureFX').replaceChildren();stage.classList.toggle('aquarium-mode',inTank);
  const art=inTank?'aquarium':worlds[world].art;$('panorama').style.backgroundImage='url(assets/'+art+'.webp)';$('adventureTitle').textContent=inTank?'My aquarium':worlds[world].name;hint(inTank?'Choose your friends and decorate your own aquarium!':'Tap a swimming friend or swipe to explore!');
  $('oceanLeft').hidden=inTank;$('oceanRight').hidden=inTank;$('seaMap').hidden=inTank;travelControls();toolControls();ambient();
  const ids=inTank?tank.friends:worlds[world].ids;ids.forEach((id,i)=>makeCreature(id,i,ids.length));
  if(inTank){tank.decor.forEach((id,i)=>placeDecor(id,i,true));renderTank()}
  else{if(!rounds[world])rounds[world]=worlds[world].treasures.map((kind,i)=>({kind,x:[.35,.91,1.53][i]+(Math.random()-.5)*.13,open:false}));rounds[world].forEach((t,i)=>createTreasure(i,t.x,t.kind,t.open));[0,2,world===2?4:0,2].forEach((id,i)=>placeDecor(id,i,false));$('aquariumControls').hidden=true}
  updateTreasureProgress();counters();sound('whoosh')
 }
 function actionFX(x,y,type,id){const host=$('adventureFX'),group=document.createElement('div');group.className='adventure-reaction '+type;group.style.left=(x*100)+'%';group.style.top=(y*100)+'%';group.innerHTML=type==='feed'?'<span class="food-pellet">🍓</span><span class="reaction-note">Yum!</span>':type==='tickle'?'<span class="reaction-note">Hee hee!</span>':type==='play'?'<span class="reaction-note">Whee!</span>':type==='treasure'?'<span class="reaction-note treasure-note">Treasure!</span>':'<span class="reaction-note">Hi!</span>';
  for(let i=0;i<8;i++){let b=document.createElement('i');b.textContent=type==='play'?'♥':type==='treasure'?'✦':type==='feed'?'○':'○';b.style.setProperty('--dx',(Math.cos(i*Math.PI/4)*65)+'px');b.style.setProperty('--dy',(Math.sin(i*Math.PI/4)*52-25)+'px');b.style.setProperty('--delay',(i*.025)+'s');group.append(b)}
  host.append(group);later(()=>group.remove(),1500)
 }
 function interact(a){
  const now=performance.now();if(now<a.react-500)return;a.react=now+1300;a.behavior=mode;a.el.classList.add('reacting');let newFriend=!found.includes(a.id);if(newFriend){found.push(a.id);if(tank.friends.length<6&&!tank.friends.includes(a.id))tank.friends.push(a.id);save();counters();reward(1);hint('You met '+species[a.id]+'! Added to your ocean friends.');speak('Hello, '+species[a.id]+'!')}
  else{const messages={meet:species[a.id]+' says hello!',feed:species[a.id]+' loves that treat!',tickle:'Hee hee! '+species[a.id]+' is ticklish!',play:'Whee! '+species[a.id]+' loves to play!'};hint(messages[mode]);speak(mode==='feed'?'Yummy!':mode==='tickle'?'Hee hee!':mode==='play'?'Whee!':'Hello, friend!')}
  actionFX(a.x-camera,a.y,mode,a.id);underwater(mode==='feed'?'feed':'splash');if(inTank)renderTank()
 }
 function findTreasure(t){
  if(t.open||inTank)return;t.open=true;rounds[world][t.slot].open=true;t.el.disabled=true;t.el.classList.add('collected','treasure-opening');let prize=t.kind===0?[2,3,4,5][(world+t.slot+treasure.opened)%4]:t.kind;
  if(t.kind===0)t.el.querySelector('.treasure-art').style.backgroundPosition='50% 0%';
  treasure.opened++;shells+=prize===5?3:1;if(prize===2)treasure.pearls++;else if(prize===4)treasure.gems++;else if(prize===3)treasure.gold++;save();counters();actionFX(t.x-camera,t.y-.14,'treasure');
  const label=names[prize-2]||'A treasure';hint('You found '+label.toLowerCase()+'!');underwater('treasure');speak('You found a treasure!');later(()=>{t.el.classList.remove('treasure-opening');t.el.classList.add('treasure-rest')},900);
  updateTreasureProgress();if(treasures.every(x=>x.open)){reward(2);toast('Treasure explorer! ⭐');hint('You found all three treasures! Find more when you’re ready.')}
 }
 function collection(){
  const m=document.createElement('div');m.className='modal ocean-book-modal';m.innerHTML='<div class="modal-card profile-card adventure-book-card"><h2>Ocean discoveries</h2><p>'+found.length+' of '+species.length+' friends · '+treasure.opened+' treasures found</p><div class="ocean-book-grid">'+species.map((name,i)=>'<div class="ocean-book-item '+(found.includes(i)?'':'undiscovered')+'">'+icon(i)+'<strong>'+(found.includes(i)?name:'Mystery friend')+'</strong><small>'+worlds.find(w=>w.ids.includes(i)).name+'</small></div>').join('')+'</div><div class="photo-actions"><button id="bookAquarium" class="primary">🏡 My aquarium</button><button id="closeOceanBook" class="secondary">Done</button></div></div>';document.body.append(m);m.querySelector('#closeOceanBook').onclick=()=>m.remove();m.querySelector('#bookAquarium').onclick=()=>{m.remove();go(world,true)}
 }
 $('friendBook').onclick=collection;
 function renderTank(){
  const host=$('aquariumControls');host.hidden=false;host.innerHTML='<div class="tank-tool-header"><button class="secondary '+(tankPanel==='friends'?'selected':'')+'" id="tankFriends">🐠 Add friends</button><button class="secondary '+(tankPanel==='decor'?'selected':'')+'" id="tankDecor">🪸 Decorate</button><span id="tankCount">'+tank.friends.length+'/6 friends · '+tank.decor.length+'/5 decorations</span></div><div class="tank-options">'+(tankPanel==='friends'?species.map((name,i)=>'<button class="tank-choice '+(tank.friends.includes(i)?'selected':'')+'" data-tank-friend="'+i+'" '+(!found.includes(i)?'disabled':'')+'>'+icon(i)+'<small>'+(found.includes(i)?name:'Discover first')+'</small>'+(tank.friends.includes(i)?'<b>✓</b>':'')+'</button>').join(''):decorNames.map((name,i)=>'<button class="tank-choice" data-tank-decor="'+i+'">'+atlasIcon('ocean-decor',i,'adventure-thumb')+'<small>'+name+'</small></button>').join('')+(tank.decor.length?'<button class="tank-choice" id="removeDecor"><span class="remove-decor">↶</span><small>Undo decoration</small></button>':''))+'</div>';
  $('tankFriends').onclick=()=>{tankPanel='friends';renderTank()};$('tankDecor').onclick=()=>{tankPanel='decor';renderTank()};
  p.querySelectorAll('[data-tank-friend]').forEach(b=>b.onclick=()=>{let id=+b.dataset.tankFriend;if(tank.friends.includes(id))tank.friends=tank.friends.filter(x=>x!==id);else if(tank.friends.length<6)tank.friends.push(id);else{toast('Your aquarium has six friends. Remove one to make room.');return}save();go(world,true)});
  p.querySelectorAll('[data-tank-decor]').forEach(b=>b.onclick=()=>{let id=+b.dataset.tankDecor;if(tank.decor.length>=5){toast('Your aquarium is full. Tap undo to make room.');return}tank.decor.push(id);save();go(world,true);hint('Your aquarium looks wonderful!');sound('pop')});const remove=$('removeDecor');if(remove)remove.onclick=()=>{tank.decor.pop();save();go(world,true)};
 }
 function steer(dir){targetCam=clamp(targetCam+dir*.43,0,.78);sound('whoosh');hint('Look around the reef for more friends and treasures!')}
 $('oceanLeft').onclick=()=>steer(-1);$('oceanRight').onclick=()=>steer(1);
 stage.onpointerdown=e=>{if(e.target.closest('button'))return;gesture={px:e.clientX,py:e.clientY,cam:targetCam,id:e.pointerId};dragging=false;stage.setPointerCapture(e.pointerId)};
 stage.onpointermove=e=>{if(!gesture||inTank)return;const dx=e.clientX-gesture.px;if(Math.abs(dx)>9){dragging=true;targetCam=clamp(gesture.cam-dx/Math.max(100,sceneW),0,.78)}};
 stage.onpointerup=e=>{if(!gesture)return;if(!dragging){const r=stage.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;actionFX(x,y,'tickle');underwater('splash')}gesture=null;dragging=false};
 stage.onpointercancel=()=>{gesture=null;dragging=false};
 const onKey=e=>{if(inTank)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();steer(e.key==='ArrowLeft'?-1:1)}};window.addEventListener('keydown',onKey);
 function layout(el,x,y){el.style.left=(x*100)+'%';el.style.top=(y*100)+'%';const visible=x>-.14&&x<1.14;el.style.visibility=visible?'visible':'hidden';if(el.tagName==='BUTTON')el.tabIndex=visible?0:-1}
 function draw(now){
  if(!alive)return;const dt=Math.min(.08,(now-last)/1000);last=now;const r=stage.getBoundingClientRect();sceneW=r.width||sceneW;sceneH=r.height||sceneH;camera+=(targetCam-camera)*(dragging?.38:.11);if(Math.abs(camera-targetCam)<.001)camera=targetCam;
  $('panorama').style.transform='translateX('+(-camera*sceneW)+'px)';$('panorama').style.width=inTank?'100%':'178%';$('seaMapMarker').style.left=(camera/.78*44)+'%';$('oceanLeft').disabled=camera<.015;$('oceanRight').disabled=camera>.765;
  for(const a of creatures){
   const reacting=now<a.react,elapsed=1-(a.react-now)/1300,phase=now*.001*a.speed+a.phase;
   const range=inTank?.055:.16,targetX=a.baseX+Math.sin(phase*1.5)*range;const targetY=a.baseY+Math.sin(phase*3)*.064;
   const v=targetX-a.x;if(!reacting){a.x+=v*Math.min(1,dt*1.33);a.y+=(targetY-a.y)*Math.min(1,dt*1.8);if(Math.abs(v)>.006)a.face=v>0?1:-1}else if(a.behavior==='play'){a.y+=Math.sin(elapsed*Math.PI*2)*dt*.12}
   if(inTank){const safe=tankPosition(a.x,a.y,a.size*AQUARIUM_SCALE,sceneW/sceneH);a.x=safe.x;a.y=safe.y}const visible=a.x-camera>-.16&&a.x-camera<1.16;layout(a.el,a.x-camera,a.y);a.el.classList.toggle('reacting',reacting);const shake=reacting?(a.behavior==='tickle'?Math.sin(now/48)*7:a.behavior==='play'?Math.sin(now/105)*9:Math.sin(now/130)*3):0,scale=reacting?1+.085*Math.sin(Math.PI*clamp(elapsed,0,1)):1;
   const facing=a.id===2||a.id===5||a.id===7||a.id===9?1:a.face;const swim=reduced?0:Math.sin(now*.004+a.phase)*3;const squash=reduced?1:1+Math.sin(now*.003+a.phase)*.025;
   a.inner.style.transform='translateY('+(-Math.sin(now*.003+a.phase)*3)+'px) rotate('+(swim+shake)+'deg) scale('+(facing*scale*squash)+','+(scale/squash)+')';
   if(visible&&prepareCreature(a)){const blink=blinkAmount(now,a.id+8)>.50;if(blink!==a.lastBlink){a.ctx.clearRect(0,0,320,320);a.ctx.drawImage(blink?closedEyes(a.source,a.eyes):a.source,0,0);a.lastBlink=blink}}
  }
  for(const t of treasures)layout(t.el,t.x-camera,t.y);
  for(const d of decor){d.el.style.width=(d.size*100)+'%';const pos=inTank?tankPosition(d.x,d.y,d.size,sceneW/sceneH,false):d;layout(d.el,pos.x-camera,pos.y)}
  if(ambience){if(!fxOn&&!ambience.paused)ambience.pause();else if(fxOn&&!document.hidden&&ambience.paused&&now-lastMove>2000){lastMove=now;ambience.play().catch(()=>{})}}
  raf=requestAnimationFrame(draw)
 }
 go(0,false);raf=requestAnimationFrame(draw);cleanup=()=>{alive=false;cancelAnimationFrame(raf);timerList.forEach(clearTimeout);if(ambience)ambience.pause();document.removeEventListener('visibilitychange',syncAmbience);window.removeEventListener('keydown',onKey)}
}

home();
const warmStudio=()=>['style-head-atlas','style-outfit-atlas','style-extra-atlas','style-accessory-atlas','style-hand','studio-props','dress-boutique','dress-runway','gesture-body','gesture-extra','gesture-kiss-heads','gesture-kiss-body','gesture-kiss-extra','pet-room-0','pet-room-1','pet-room-2','pet-room-3'].forEach(studioArt);if('requestIdleCallback' in window)requestIdleCallback(warmStudio,{timeout:1800});else setTimeout(warmStudio,600);
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});

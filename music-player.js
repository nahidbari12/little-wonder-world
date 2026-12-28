// One reusable media element is important on iOS: permissions are per element.
// Never start sound without a real user gesture; preserve the stored music toggle.
const GAMES=new Set(['sweet','art','dragon','race','pet','dress','bakery','ocean']);
const VALLEY_MUSIC=['assets/music-valley-gentle.mp3','assets/music-valley-balanced.mp3'];
const canonicalGame=game=>game.startsWith('valley:')?'valley':game;
export function musicSources(game){
 game=canonicalGame(game);
 return game==='valley'?[...VALLEY_MUSIC]:GAMES.has(game)?['assets/music-'+game+'.mp3','assets/theme.mp3']:['assets/theme.mp3'];
}
// Valley music shares the exact Web Audio context used by footsteps. Once
// iOS permits a footstep, it can also play a decoded, gapless music loop.
export function createBufferedMusic(getContext,{fetchAudio=async url=>{
 const res=await fetch(url);if(!res.ok)throw Error('Soundtrack unavailable');return res.arrayBuffer();
},volume=.84}={}){
 const buffers=new Map();
 let context=null,source=null,gain=null,wanted=false,url='',offset=0,startedAt=0,revision=0;
 function pause(reset=false){
  wanted=false;revision++;
  if(source){if(!reset)offset=(offset+Math.max(0,context.currentTime-startedAt))%source.buffer.duration;
   try{source.stop()}catch{}try{source.disconnect();gain.disconnect()}catch{}source=null;gain=null}
  if(reset){offset=0;url=''}
 }
 function decoded(ctx,track){
  if(!buffers.has(track)){
   const work=Promise.resolve().then(()=>fetchAudio(track)).then(data=>new Promise((resolve,reject)=>{
    const result=ctx.decodeAudioData(data,resolve,reject);result?.then(resolve,reject);
   }));
   buffers.set(track,work);work.catch(()=>{if(buffers.get(track)===work)buffers.delete(track)});
  }
  return buffers.get(track)
 }
 function play(track,gesture=false){
  try{context=getContext();if(!context)throw Error('Web Audio unavailable');
   // Resume inside the actual interaction. Do not await resume: on iOS it
   // may remain pending until a later gesture, so a previously blocked play
   // must never prevent a fresh resume attempt.
   if(context.state!=='running'){const p=context.resume();p?.catch(()=>{})}
  }catch(e){return Promise.reject(e)}
  if(url!==track){pause(true);url=track}
  wanted=true;
  if(source)return Promise.resolve(context.state==='running'?'playing':'waiting');
  const token=revision,ctx=context;
  return decoded(ctx,track).then(buffer=>{
   if(!wanted||token!==revision||url!==track)return 'waiting';
   if(!source){
    gain=ctx.createGain();gain.gain.value=volume;gain.connect(ctx.destination);
    const node=ctx.createBufferSource();node.buffer=buffer;node.loop=true;node.connect(gain);
    node.start(0,offset%buffer.duration);source=node;startedAt=ctx.currentTime;
   }
   return ctx.state==='running'?'playing':'waiting';
  });
 }
 return {play,pause,get active(){return !!source&&context?.state==='running'}};
}
export function createMusicPlayer(media,{enabled=()=>true,visible=()=>true,onStatus=()=>{},valleyAudio=null}={}){
 let game='home',sources=musicSources(game),index=0,unlocked=false,pending=null,epoch=0,status='waiting',bufferFailed=false,bufferPending=null;
 const report=s=>{status=s;onStatus(s)};
 media.loop=true;media.preload='auto';media.volume=.45;media.src=sources[0];
 function pause(s){epoch++;pending=null;bufferPending=null;valleyAudio?.pause();media.pause();report(s)}
 function play(gesture=false){
  if(gesture)unlocked=true;
  if(!enabled()){pause('off');return}
  if(!visible()){pause('hidden');return}
  if(!unlocked){report('waiting');return}
  if(game==='valley'&&valleyAudio&&!bufferFailed){
   // Every real gesture renews a suspended context, even during preload.
   if(bufferPending&&!gesture)return;
   const request=epoch;
   if(!valleyAudio.active)report('loading');
   const current=valleyAudio.play(sources[index],gesture);
   bufferPending=current;
   current.then(s=>{if(epoch===request&&game==='valley'&&bufferPending===current){bufferPending=null;report(s)}}).catch(()=>{
    if(epoch!==request||game!=='valley'||bufferPending!==current)return;
    bufferPending=null;
    if(index+1<sources.length){index++;play();return}
    // The native media element is a last resort on devices lacking Web Audio.
    bufferFailed=true;valleyAudio.pause(true);index=0;media.src=sources[0];play();
   });
   return;
  }
  if(pending||!media.paused)return;
  media.muted=false;
  const request=++epoch;report('loading');
  try{
   // This must happen directly in the gesture handler, before any await.
   const result=media.play();
   pending=Promise.resolve(result);
   pending.then(()=>{if(epoch===request){pending=null;report('playing')}}).catch(error=>{
    if(epoch!==request)return;pending=null;
    if(error?.name==='NotSupportedError')fallback();
    else report(error?.name==='NotAllowedError'?'blocked':'waiting');
   });
  }catch(error){pending=null;if(error?.name==='NotSupportedError')fallback();else report('blocked')}
 }
 function fallback(){
  if(index+1>=sources.length){report('unavailable');return}
  epoch++;pending=null;media.pause();media.src=sources[++index];play();
 }
 function setGame(next){
  next=canonicalGame(next);
  if(game===next){play();return}
  game=next;sources=musicSources(next);index=0;epoch++;pending=null;bufferPending=null;bufferFailed=false;valleyAudio?.pause(true);
  media.pause();if(!(next==='valley'&&valleyAudio))media.src=sources[0];media.volume=next==='valley'?.84:.45;play();
 }
 media.addEventListener('error',()=>{if(game!=='valley'||!valleyAudio||bufferFailed)fallback()});
 media.addEventListener('playing',()=>{if(enabled()&&visible()&&(game!=='valley'||!valleyAudio||bufferFailed))report('playing')});
 media.addEventListener('pause',()=>{if(status==='playing'&&enabled()&&visible()&&(game!=='valley'||!valleyAudio||bufferFailed))report('waiting')});
 return {setGame,play,suspend:()=>pause('hidden'),get status(){return status},get game(){return game}};
}
// iOS Safari permits touchend / click / keydown, while pointerdown alone may
// be too early for touch input. Capture before game handlers stop propagation.
export function installMusicGestures(player,doc,win){
 const gesture=e=>{if(e.isTrusted!==false)player.play(true)};
 const resume=()=>player.play(),suspend=()=>player.suspend?.();
 for(const type of ['pointerdown','pointerup','touchend','click','keydown'])doc.addEventListener(type,gesture,{capture:true,passive:true});
 doc.addEventListener('visibilitychange',resume);
 win.addEventListener('pageshow',resume);
 win.addEventListener('focus',resume);
 win.addEventListener('pagehide',suspend);
 return ()=>{for(const type of ['pointerdown','pointerup','touchend','click','keydown'])doc.removeEventListener(type,gesture,true);doc.removeEventListener('visibilitychange',resume);for(const type of ['pageshow','focus'])win.removeEventListener(type,resume);win.removeEventListener('pagehide',suspend)};
}

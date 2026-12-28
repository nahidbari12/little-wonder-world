// One reusable media element is important on iOS: permissions are per element.
// Never start sound without a real user gesture; preserve the stored music toggle.
const GAMES=new Set(['sweet','art','dragon','race','pet','dress','bakery','ocean']);
const VALLEY_ZONES={home:'music-valley-balanced',woods:'music-valley-calm',farm:'music-valley',coast:'music-ocean',play:'music-pet'};
export function musicSources(game){
 return game.startsWith('valley:')?['assets/'+(VALLEY_ZONES[game.slice(7)]||VALLEY_ZONES.home)+'.mp3','assets/music-valley-balanced.mp3','assets/theme.mp3']:game==='valley'?['assets/music-valley-balanced.mp3','assets/music-valley-calm.mp3','assets/theme.mp3']:GAMES.has(game)?['assets/music-'+game+'.mp3','assets/theme.mp3']:['assets/theme.mp3'];
}
export function createMusicPlayer(media,{enabled=()=>true,visible=()=>true,onStatus=()=>{}}={}){
 let game='home',sources=musicSources(game),index=0,unlocked=false,pending=null,epoch=0,status='waiting';
 const report=s=>{status=s;onStatus(s)};
 media.loop=true;media.preload='auto';media.volume=.45;media.src=sources[0];
 function pause(s){epoch++;pending=null;media.pause();report(s)}
 function play(gesture=false){
  if(gesture)unlocked=true;
  if(!enabled()){pause('off');return}
  if(!visible()){pause('hidden');return}
  if(!unlocked){report('waiting');return}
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
  if(game===next){play();return}
  game=next;sources=musicSources(next);index=0;epoch++;pending=null;
  media.pause();media.src=sources[0];media.volume=next.startsWith('valley')?.78:.45;play();
 }
 media.addEventListener('error',fallback);
 media.addEventListener('playing',()=>{if(enabled()&&visible())report('playing')});
 media.addEventListener('pause',()=>{if(status==='playing'&&enabled()&&visible())report('waiting')});
 return {setGame,play,suspend:()=>pause('hidden'),get status(){return status},get game(){return game}};
}
// iOS Safari permits touchend / click / keydown, while pointerdown alone may
// be too early for touch input. Capture before game handlers stop propagation.
export function installMusicGestures(player,doc,win){
 const gesture=e=>{if(e.isTrusted!==false)player.play(true)};
 const resume=()=>player.play(),suspend=()=>player.suspend?.();
 for(const type of ['pointerup','touchend','click','keydown'])doc.addEventListener(type,gesture,{capture:true,passive:true});
 doc.addEventListener('visibilitychange',resume);
 win.addEventListener('pageshow',resume);
 win.addEventListener('focus',resume);
 win.addEventListener('pagehide',suspend);
 return ()=>{for(const type of ['pointerup','touchend','click','keydown'])doc.removeEventListener(type,gesture,true);doc.removeEventListener('visibilitychange',resume);for(const type of ['pageshow','focus'])win.removeEventListener(type,resume);win.removeEventListener('pagehide',suspend)};
}

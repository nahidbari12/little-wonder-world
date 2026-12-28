import assert from 'node:assert/strict';
import {createMusicPlayer,musicSources,installMusicGestures} from '../music-player.js';
class AudioMock extends EventTarget{
 constructor(){super();this.paused=true;this.calls=0;this.fail=null;this.muted=true}
 play(){this.calls++;if(this.fail)return Promise.reject(Object.assign(new Error(),{name:this.fail}));this.paused=false;return Promise.resolve()}
 pause(){this.paused=true}
}
const flush=()=>new Promise(resolve=>setImmediate(resolve)),media=new AudioMock();
let enabled=true,visible=true;
const player=createMusicPlayer(media,{enabled:()=>enabled,visible:()=>visible});
player.setGame('valley');assert.equal(media.calls,0);assert.equal(media.src,musicSources('valley')[0]);
media.fail='NotAllowedError';player.play(true);await flush();assert.equal(player.status,'blocked');
media.fail=null;player.play(true);await flush();assert.equal(player.status,'playing');assert(!media.muted);
enabled=false;player.play();assert(media.paused);assert.equal(player.status,'off');
enabled=true;player.play(true);await flush();assert(!media.paused);
visible=false;player.play();assert(media.paused);assert.equal(player.status,'hidden');
visible=true;player.play();await flush();assert(!media.paused);
const beforeZone=media.calls;for(const zone of ['woods','farm','coast','play','home'])player.setGame('valley:'+zone);await flush();assert.equal(media.calls,beforeZone);assert.equal(media.src,'assets/music-valley-gentle.mp3');
player.setGame('sweet');await flush();assert.equal(media.src,'assets/music-sweet.mp3');assert(!media.paused);
player.setGame('valley');await flush();media.dispatchEvent(new Event('error'));await flush();assert.equal(media.src,'assets/music-valley-balanced.mp3');assert(!media.paused);
let doc=new EventTarget(),win=new EventTarget(),taps=0,resumes=0;
const remove=installMusicGestures({play(gesture){gesture?taps++:resumes++}},doc,win);
// EventTarget synthetic events are untrusted, so verify registration separately.
assert.equal(taps,0);win.dispatchEvent(new Event('pageshow'));assert.equal(resumes,1);remove();
console.log('PASS: first-gesture gate, retry after Safari rejects playback, mute toggle, visibility resume, game transitions, fallback soundtrack and page restore.');
// iOS-style audio: native media may be blocked, but the same AudioContext
// used by game effects must play the soundtrack without a second permission.
const {createBufferedMusic}=await import('../music-player.js?v=63');
const nodes=[],gains=[];let fetches=0,decodes=0,contextResumes=0;
const ctx={state:'suspended',currentTime:0,destination:{},resume(){contextResumes++;return Promise.resolve()},decodeAudioData(data,ok){decodes++;ok({duration:44.75})},createGain(){const g={gain:{value:0},connect(){},disconnect(){}};gains.push(g);return g},createBufferSource(){const node={connect(){},disconnect(){},start(when,offset){this.offset=offset;this.started=true},stop(){this.stopped=true}};nodes.push(node);return node}};
const backend=createBufferedMusic(()=>ctx,{fetchAudio:async()=>{fetches++;return new ArrayBuffer(4)}});
const ios=new AudioMock();ios.fail='NotAllowedError';let on=true,shown=true;
const shared=createMusicPlayer(ios,{enabled:()=>on,visible:()=>shown,valleyAudio:backend});
shared.setGame('valley');assert.equal(fetches,0);shared.play(true);await flush();
assert.equal(shared.status,'waiting');assert.equal(nodes.length,1);assert.equal(ios.calls,0);assert(nodes[0].loop);assert(contextResumes>0);
ctx.state='running';shared.play(true);await flush();assert.equal(shared.status,'playing');assert(backend.active);assert.equal(nodes.length,1);
for(const zone of ['home','farm','coast','play','woods'])shared.setGame('valley:'+zone);
await flush();assert.equal(nodes.length,1);assert.equal(fetches,1);assert.equal(decodes,1);
ctx.currentTime=6;shown=false;shared.play();assert(nodes[0].stopped);assert.equal(shared.status,'hidden');
shown=true;shared.play(true);await flush();assert.equal(nodes.length,2);assert.equal(nodes[1].offset,6);assert.equal(shared.status,'playing');
on=false;shared.play();assert(nodes[1].stopped);assert.equal(shared.status,'off');on=true;shared.play(true);await flush();assert.equal(nodes.length,3);
shared.setGame('sweet');await flush();assert(nodes[2].stopped);assert.equal(ios.src,'assets/music-sweet.mp3');
let release;const late=createBufferedMusic(()=>ctx,{fetchAudio:()=>new Promise(resolve=>{release=resolve})});
const lateStart=late.play('music');await flush();late.pause();release(new ArrayBuffer(2));await lateStart;assert(!late.active);
const failed=new AudioMock(),bad=createMusicPlayer(failed,{valleyAudio:createBufferedMusic(()=>ctx,{fetchAudio:async()=>{throw Error('offline')}})});
bad.setGame('valley');bad.play(true);await flush();await flush();assert.equal(failed.src,'assets/music-valley-gentle.mp3');assert.equal(bad.status,'playing');
console.log('PASS: shared iOS AudioContext loop, rejected native-media path, muted state, zone transitions, suspended audio resume, stale fetch cancellation, and decode fallback.');

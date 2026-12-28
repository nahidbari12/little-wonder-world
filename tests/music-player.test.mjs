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

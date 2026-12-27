const CACHE='wonder-world-v9';const ASSETS=['./','./index.html','./style.css','./app.js','./style.css?v=9','./app.js?v=9','./manifest.webmanifest','./assets/icon.svg','./assets/wonder-icon-180.png','./assets/wonder-icon-192.png','./assets/wonder-icon-512.png','./assets/hero.webp','./assets/theme.mp3','./assets/sweet.webp','./assets/art.webp','./assets/dragon.webp','./assets/race.webp','./assets/pet.webp','./assets/dress.webp','./assets/color-0.webp','./assets/color-1.webp','./assets/color-2.webp','./assets/color-3.webp','./assets/color-4.webp','./assets/color-5.webp','./assets/color-6.webp','./assets/color-7.webp','./assets/pet-mascot-0.webp','./assets/pet-mascot-1.webp','./assets/pet-mascot-2.webp','./assets/pet-mascot-3.webp','./assets/pet-mascot-4.webp','./assets/doll-face-0.webp','./assets/doll-face-1.webp','./assets/doll-face-2.webp','./assets/doll-face-3.webp','./assets/doll-face-4.webp','./assets/doll-face-5.webp','./assets/style-head-atlas.webp','./assets/style-outfit-atlas.webp','./assets/style-accessory-atlas.webp','./assets/style-hand.webp','./dragon-physics.js?v=9'];

self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('wonder-world-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 if(e.request.mode==='navigate'){
  e.respondWith(fetch(e.request,{cache:'no-cache'}).catch(async()=>await caches.match(e.request)||await caches.match('./index.html')));return;
 }
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});

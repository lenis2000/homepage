const version='factor-fort-v8';
const assets=['./','./index.html','./towers.js','./art.js','./game.js','./manifest.webmanifest','./fort.svg'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(version);
  await cache.addAll(assets.map(path=>new Request(path,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  await self.clients.claim();
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('factor-fort-')&&k!==version).map(k=>caches.delete(k)));
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))
    e.respondWith(caches.open(version).then(async c=>(await c.match(e.request))||fetch(e.request)));
});

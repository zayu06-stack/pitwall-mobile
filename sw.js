const CACHE='pitwall-mobile-v1-20261211-4';
const ASSETS=['./','./index.html','./style.css','./core.js','./app.js','./manifest.webmanifest','./assets/icon-180.png','./assets/icon-192.png','./assets/icon-512.png'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('pitwall-mobile-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
// Network first so updates show on the first online open; cached copy when offline,
// on a weak connection (3 s) or when the server refuses (e.g. a 401 from site protection).
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
 const cached=()=>caches.match(req,{ignoreSearch:true});
 const net=fetch(req).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy));return res;}return cached().then(hit=>hit||res);});
 const slow=new Promise(r=>setTimeout(r,3000)).then(()=>cached()).then(hit=>hit||net);
 event.respondWith(Promise.race([net.catch(()=>cached()),slow]).then(r=>r||net));
});

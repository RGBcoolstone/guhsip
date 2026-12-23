// GUHSIP installability worker. Network stays authoritative; no stale pages are cached.
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",(event)=>event.waitUntil(self.clients.claim()));
self.addEventListener("fetch",()=>{});

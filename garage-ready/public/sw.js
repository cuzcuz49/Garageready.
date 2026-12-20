const scope=self.registration.scope;
const prefix='garage-ready-shell:'+scope+':';
const cache=prefix+'v4';
const assets=['./','index.html','style.css','app.mjs','engine.mjs','smartfile.mjs','intelligence.mjs','manifest.webmanifest','icon.svg','mechanic.mjs','mechanic-worker.mjs','mechanic-ui.mjs'].map(x=>new URL(x,scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(assets))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith(prefix)&&k!==cache)||(new URL(scope).pathname==='/'&&k==='garage-ready-shell-v2')).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!assets.includes(e.request.url))return;e.respondWith(caches.open(cache).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))});

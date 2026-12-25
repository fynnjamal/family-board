/* Salinan luar talian untuk fail app sahaja. Data keluarga tak pernah disimpan di sini. VERSION ditukar oleh build.py. */
const VERSION='dash-74a729f3',LIB='dash-lib-13.5.1',SDK=['app','auth','firestore'].map(m=>'https://www.gstatic.com/firebasejs/13.5.1/firebase-'+m+'.js');
const FILES=['./','index.html','hafazan.html','nilam.html','cloud.js','config.js','jspdf.umd.min.js','manifest.webmanifest','icon-180.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(Promise.all([caches.open(VERSION).then(c=>c.addAll(FILES)),caches.open(LIB).then(c=>c.addAll(SDK))]).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('dash-')&&x!==VERSION&&x!==LIB).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)||(u.hostname==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/')))return e.respondWith(caches.open(LIB).then(c=>c.match(r.url).then(m=>m||fetch(r).then(x=>{if(x.ok||x.type==='opaque')c.put(r.url,x.clone());return x}))));
if(u.origin!==location.origin)return;
e.respondWith(fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(VERSION).then(c=>c.put(r,y))}return x}).catch(()=>caches.open(VERSION).then(c=>c.match(r,{ignoreSearch:true}).then(m=>m||c.match('index.html')))))});

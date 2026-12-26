// Seite und Texte: zuerst frisch aus dem Netz, sonst gespeicherte Version. Fotos und Schriften: zuerst gespeichert.
const C="mamasissi-annee-21",S=["./","tage.js","bilder.js","uhrzeit.js","manifest.webmanifest","icon-192.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(S.map(x=>new Request(x,{cache:"reload"})))).then(()=>self.skipWaiting())));
// Neue Version: alte Kopien löschen und die offene App gleich selbst neu laden
self.addEventListener("activate",e=>e.waitUntil((async()=>{
 const alt=(await caches.keys()).filter(x=>x.startsWith("mamasissi-annee-")&&x!==C);
 await Promise.all(alt.map(x=>caches.delete(x)));await self.clients.claim();
 if(alt.length)self.clients.matchAll({type:"window"}).then(w=>w.forEach(c=>c.navigate(c.url).catch(()=>{})));
})()));
self.addEventListener("fetch",e=>{
 const r=e.request;if(r.method!=="GET")return;
 const u=new URL(r.url),fest=/\/(photos|blumen|img)\//.test(u.pathname)||/fonts\.(googleapis|gstatic)\.com$/.test(u.host);
 if(!fest&&u.origin!==location.origin)return;
 e.respondWith(caches.open(C).then(async c=>{
  const alt=await c.match(r,{ignoreSearch:!fest});
  if(fest&&alt)return alt;
  const netz=(fest?fetch(r):fetch(r.url,{cache:"no-cache"})).then(x=>{if(x.ok||x.type==="opaque")c.put(r,x.clone());return x});
  if(!alt)return netz;
  netz.catch(()=>{});
  return Promise.race([netz.catch(()=>alt),new Promise(z=>setTimeout(()=>z(alt),3000))]);
 }));
});
// Tägliche Erinnerung
self.addEventListener("push",e=>{let d={};try{d=e.data.json()}catch(x){}
 e.waitUntil(self.registration.showNotification(d.titel||"Bonjour, Mama Sissi !",{body:d.text||"Ta petite fenêtre du jour t'attend.",icon:"icon-192.png",tag:"rappel",renotify:true,vibrate:[200,100,200],lang:"fr"}))});
self.addEventListener("notificationclick",e=>{e.notification.close();
 e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(w=>{const f=w.find(x=>x.url.startsWith(self.registration.scope));return f?f.focus():clients.openWindow("./")}))});

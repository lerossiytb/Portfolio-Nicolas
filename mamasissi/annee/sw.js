// Seite und Texte: zuerst frisch aus dem Netz, sonst gespeicherte Version. Fotos und Schriften: zuerst gespeichert.
const C="mamasissi-annee-1",S=["./","tage.js","manifest.webmanifest","icon-192.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(S)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("mamasissi-annee-")&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 const r=e.request;if(r.method!=="GET")return;
 const u=new URL(r.url),fest=/\/photos\//.test(u.pathname)||/fonts\.(googleapis|gstatic)\.com$/.test(u.host);
 if(!fest&&u.origin!==location.origin)return;
 e.respondWith(caches.open(C).then(async c=>{
  const alt=await c.match(r,{ignoreSearch:!fest});
  if(fest&&alt)return alt;
  const netz=fetch(r).then(x=>{if(x.ok||x.type==="opaque")c.put(r,x.clone());return x});
  if(!alt)return netz;
  netz.catch(()=>{});
  return Promise.race([netz.catch(()=>alt),new Promise(z=>setTimeout(()=>z(alt),3000))]);
 }));
});

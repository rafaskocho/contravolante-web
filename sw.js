/* Guarda el juego en el aparato para que la aplicacion instalada abra al momento, tambien sin conexion.
   La pagina sale siempre de lo guardado y se renueva por detras; si hay version nueva, la propia pagina se cambia con ?v=.
   Lo que lleva ?v=version no cambia nunca: se guarda una vez y se tira al llegar otra version. */
const AQUI=new URL('./',self.location).pathname,CAJA='rally'+AQUI,PAG=AQUI,FIJO=/\.(js|png|webmanifest)$/;
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil((async()=>{const c=await caches.open(CAJA),r=await fetch(PAG,{cache:'no-store'});if(r.ok)await c.put(PAG,r)})().catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const guarda=async(c,k,r)=>{try{await c.put(k,r);const u=new URL(k,self.location.origin);if(u.search)for(const q of await c.keys()){const o=new URL(q.url);if(o.pathname===u.pathname&&o.search!==u.search)await c.delete(q)}}catch(e){}};
self.addEventListener('fetch',e=>{
 const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==self.location.origin||!u.pathname.startsWith(AQUI))return;
 const n=u.pathname.slice(AQUI.length);if(n.includes('/')||q.headers.has('range'))return;
 if(q.mode==='navigate'){if(n!==''&&n!=='index.html')return;
  const red=()=>fetch(u.pathname+u.search,{cache:'no-store'}).then(async r=>{if(r.ok)await guarda(await caches.open(CAJA),PAG,r.clone());return r});
  e.respondWith((async()=>{const c=await caches.open(CAJA),v=await c.match(PAG);
   if(u.searchParams.has('v')){try{return await red()}catch(x){return v||Response.error()}}
   if(v){e.waitUntil(red().catch(()=>{}));return v}return red()})());return}
 if(u.searchParams.has('v')){
  e.respondWith((async()=>{const c=await caches.open(CAJA),k=u.pathname+u.search,v=await c.match(k);if(v)return v;const r=await fetch(q);if(r.status===200)e.waitUntil(guarda(c,k,r.clone()));return r})());return}
 if(!u.search&&FIJO.test(n)&&n!=='sw.js')e.respondWith((async()=>{const c=await caches.open(CAJA),v=await c.match(u.pathname),p=fetch(q).then(async r=>{if(r.ok)await guarda(c,u.pathname,r.clone());return r});if(v){e.waitUntil(p.catch(()=>{}));return v}return p})());
});

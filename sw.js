const ROOT=self.registration.scope
const PREFIX='tempo-offline-'+new URL(ROOT).pathname+'-'
const CACHE=PREFIX+'4886c480ec8b2d13'
const shell=new URL('index.html',ROOT).href
const urls=['index.html','manifest.webmanifest','tempo.png','tempo-192.png','touch.png'].map(x=>new URL(x,ROOT).href)
async function fill(){
 const cache=await caches.open(CACHE)
 await cache.addAll(urls.map(url=>new Request(url,{cache:'reload',credentials:'omit'})))
}
self.addEventListener('install',e=>e.waitUntil(fill().then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key!==CACHE&&key.startsWith(PREFIX))await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('message',e=>{
 const port=e.ports[0]
 if(!port)return
 e.waitUntil((async()=>{
  try{
   if(e.data?.type==='restore-shell')await fill()
   const cache=await caches.open(CACHE)
   const all=await Promise.all(urls.map(x=>cache.match(x)))
   port.postMessage({ready:all.every(r=>r?.ok)})
  }catch{port.postMessage({ready:false})}
 })())
})
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||!u.href.startsWith(ROOT))return
 u.search='';u.hash=''
 const key=u.href===ROOT?shell:u.href
 if(!urls.includes(key))return
 e.respondWith((async()=>{
   const cache=await caches.open(CACHE)
   const hit=await cache.match(key)
   if(hit)return hit
   const response=await fetch(key,{credentials:'omit'})
   if(response.ok)await cache.put(key,response.clone())
   return response
 })())
})

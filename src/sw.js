/* Keeps the published game playable without a connection once it has been opened.
   The page itself is always fetched fresh when the network answers; hashed artwork never changes. */
const RELEASE=@@release@@;
const SHELL='boncho-shell',ART='boncho-art';
const scope=new URL(self.registration.scope).pathname;

self.addEventListener('install',event=>{
  // Usually served from the HTTP cache of the visit that registered this worker.
  event.waitUntil((async()=>{
    await (await caches.open(SHELL)).add('./');
    // CSS asks for the heading font and the ginger icon by itself, outside the page's download list, so store them here.
    const art=await caches.open(ART);
    await Promise.all(RELEASE.assets.filter(name=>name.endsWith('.woff2')||name.startsWith('assets/herbs/')).map(name=>art.add(name).catch(()=>{})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keep=new Set(RELEASE.assets.map(name=>new URL(name,self.registration.scope).href));
    const art=await caches.open(ART);
    for(const request of await art.keys())if(!keep.has(request.url))await art.delete(request);
    await self.clients.claim();
  })());
});

async function picture(request){
  const art=await caches.open(ART),held=await art.match(request.url);
  if(held)return held;
  const fresh=await fetch(request);
  if(fresh.status===200&&fresh.type==='basic')await art.put(request.url,fresh.clone());
  return fresh;
}
async function page(event){
  const shell=await caches.open(SHELL),held=await shell.match('./');
  // On a computer the page opens itself again in a phone-sized frame; the outer visit has just refreshed the copy.
  if(held&&event.request.destination==='iframe')return held;
  const fresh=fetch(event.request).then(async response=>{
    if(response.status===200&&response.type==='basic')await shell.put('./',response.clone());
    return response;
  });
  if(!held)return fresh;
  // A dead or crawling connection must not hold the game hostage; the next visit gets the update.
  event.waitUntil(fresh.catch(()=>{}));
  const slow=new Promise(resolve=>setTimeout(resolve,3000,held));
  return Promise.race([fresh.then(response=>response.status===200?response:held,()=>held),slow]);
}
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(scope)||request.headers.has('range'))return;
  const name=url.pathname.slice(scope.length);
  if(name.startsWith('assets/'))event.respondWith(picture(request));
  else if(request.mode==='navigate'&&(name===''||name==='index.html'))event.respondWith(page(event));
});

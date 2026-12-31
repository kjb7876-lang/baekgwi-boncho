/* Keeps the published game playable without a connection once it has been opened.
   The page itself is always fetched fresh when the network answers; hashed artwork never changes. */
const RELEASE={"version":"3e1adae16853","assets":["assets/app-icon.3b2d5e7d92.png","assets/baekdu-outpost.98f17dc50d.webp","assets/battle-landscape.89a1bbe019.webp","assets/coastal-outpost.fd5da5e41d.webp","assets/fields/baekdu-1.e67d66ff3d.webp","assets/fields/baekdu-2.e79dd1aff3.webp","assets/fields/baekdu-3.28aabb82bf.webp","assets/fields/ferry-2.2c5a725aa2.webp","assets/fields/ferry-3.fa84fea26d.webp","assets/fields/ferry-4.9af975aa48.webp","assets/fields/hanyang-1.c5c68c3906.webp","assets/fields/hanyang-2.c327ba7cbf.webp","assets/fields/hanyang-3.04d1c467df.webp","assets/fields/hanyang-4.71e16e8a3e.webp","assets/fields/hwanghae-1.9a96ee7376.webp","assets/fields/hwanghae-2.81ea790495.webp","assets/fields/hwanghae-3.177684fe75.webp","assets/fields/hwanghae-4.eaccb37efc.webp","assets/fields/japan-1.bdb103650a.webp","assets/fields/japan-2.2b42218fcb.webp","assets/fields/japan-3.cb90360212.webp","assets/fields/japan-4.d3203425f0.webp","assets/fields/peninsula-1.cdcbe8b24c.webp","assets/fields/peninsula-2.829ffad76e.webp","assets/fields/peninsula-3.4f05b393b6.webp","assets/fields/peninsula-4.48d2d759f2.webp","assets/fields/pyeongyang-1.60d5ce3ec6.webp","assets/fields/pyeongyang-2.d636dde4f2.webp","assets/fields/pyeongyang-3.86a4d7cb91.webp","assets/fields/qing-1.d6c19e575c.webp","assets/fields/qing-2.75432cb58c.webp","assets/fields/qing-3.6b7266547c.webp","assets/fields/qing-4.7a98d3b33c.webp","assets/fields/ryukyu-1.8d610801ba.webp","assets/fields/ryukyu-2.92121405a1.webp","assets/fields/ryukyu-3.94e5c4bfbe.webp","assets/fields/ryukyu-4.5e43aad818.webp","assets/fields/soljae-2.550dd5f3d6.webp","assets/fields/soljae-3.d1442a725e.webp","assets/fields/soljae-4.a284b7093b.webp","assets/fields/vietnam-1.fe8347de77.webp","assets/fields/vietnam-2.75f6bbff82.webp","assets/fields/vietnam-3.8146135883.webp","assets/fields/vietnam-4.b8483ca2aa.webp","assets/fortress-outpost.dbefe642a5.webp","assets/harvest/valley.be3b18f0fe.webp","assets/herb-efficacy.40d40e75f1.js","assets/herbs/saenggang.14794aaefd.webp","assets/homeward.588901e9d5.js","assets/portraits/gwiyaksu-danggwi.487ff86bb5.webp","assets/portraits/gwiyaksu-hwangryeon.adad742739.webp","assets/portraits/gwiyaksu-insam.1798dae002.webp","assets/portraits/h04-giheo.b100ac9089.webp","assets/portraits/h05-hyeolheo.6806fe385b.webp","assets/portraits/h06-dameum.6d4e98fd0e.webp","assets/portraits/h08-hwayeol.fa578f11c3.webp","assets/portraits/h09-bulmyeon.3e9fbbfe24.webp","assets/portraits/h10-hanri.d5c75d4df7.webp","assets/portraits/h20-geomeun-sangyeo.f76d97bfb7.webp","assets/portraits/h21-hyeolgoe-daejang.97c822b1a6.webp","assets/portraits/h22-hanbing-goewang.734fa4b451.webp","assets/portraits/h23-gudam-gwimo.9df62d5c7e.webp","assets/portraits/h24-sinsa-goejil-daegwi.05c2defb13.webp","assets/portraits/mudang-1.2933f1a2f8.webp","assets/portraits/mudang-2.846320687e.webp","assets/portraits/mudang-3.8d17476c44.webp","assets/portraits/sigeun-gwi.8594cc1b26.webp","assets/portraits/yunghap-gwi.315218e44e.webp","assets/seogwan.8c5761817e.woff2","assets/sound/air.5cd0deb030.pack","assets/sound/fx.7b36dbcef8.pack","assets/sound/music.6f70e409db.pack","assets/sprites/boss/mudang-1.018beec9b3.webp","assets/sprites/boss/mudang-2.8466a8fab0.webp","assets/sprites/boss/mudang-3.e2d6fa68ef.webp","assets/sprites/campaign/gwiyaksu-danggwi.33deb8ca89.webp","assets/sprites/campaign/gwiyaksu-hwangryeon.6a887a2556.webp","assets/sprites/campaign/gwiyaksu-insam.767f2f7a43.webp","assets/sprites/campaign/sigeun-gwi.c4fef47d70.webp","assets/sprites/campaign/yunghap-gwi.8e81ee1edd.webp","assets/sprites/foes/h01-eohyeol.2f25efa9cf.webp","assets/sprites/foes/h02-heoro.7a03409d5e.webp","assets/sprites/foes/h03-punghan.92ae5c0968.webp","assets/sprites/foes/h04-giheo.0baab0d96a.webp","assets/sprites/foes/h05-hyeolheo.b3bda1909f.webp","assets/sprites/foes/h06-dameum.29601264f9.webp","assets/sprites/foes/h07-seupche.50dd55f97b.webp","assets/sprites/foes/h08-hwayeol.a44c16490d.webp","assets/sprites/foes/h09-bulmyeon.3b72bdca5d.webp","assets/sprites/foes/h10-hanri.1f4c7f1132.webp","assets/sprites/foes/h11-angae-dorong.e3c35f1428.webp","assets/sprites/foes/h12-deungjan-dokkaebi.eeea4716a0.webp","assets/sprites/foes/h13-gyeoptal.b66128974a.webp","assets/sprites/foes/h14-maedeup.a63fd6f494.webp","assets/sprites/foes/h15-binseom.91f34eb54d.webp","assets/sprites/foes/h16-munteok.fe211cfba2.webp","assets/sprites/foes/h17-gitbal.1419a1ba93.webp","assets/sprites/foes/h18-wolsik.66e6347574.webp","assets/sprites/foes/h20-geomeun-sangyeo.1a83916538.webp","assets/sprites/foes/h21-hyeolgoe-daejang.cb6d31c0b6.webp","assets/sprites/foes/h22-hanbing-goewang.5c01c84980.webp","assets/sprites/foes/h23-gudam-gwimo.953c947edb.webp","assets/sprites/foes/h24-sinsa-goejil-daegwi.f768e6d39d.webp","assets/sprites/foes/seo-cheongpung.82758f46bc.webp","assets/sprites/foes/seo-cheonrang.43ba6d378d.webp","assets/sprites/foes/seo-geumseong.ace50e83b7.webp","assets/sprites/foes/seo-hobyeok.f88b1dffd1.webp","assets/sprites/foes/seo-nakseong.5d332f3f7c.webp","assets/sprites/foes/seo-yeonwol.d8a051232a.webp","assets/sprites/units/cannon.7b34cbd49c.webp","assets/sprites/units/exorcist.c36b2e41b5.webp","assets/sprites/units/guard.4812ce44bf.webp","assets/sprites/units/gunner.d10c55a67f.webp","assets/sprites/units/healer.c182825c19.webp","assets/sprites/units/hunter.f0ad00cefa.webp","assets/sprites/units/marksman.8e003ae45c.webp","assets/sprites/units/missionary.bd04bb1639.webp","assets/sprites/units/pastor.62b761dcb9.webp","assets/sprites/units/swordsman.a1f5bf6c91.webp","assets/title/back.4ca5a56ee1.webp","assets/title/front.290c1909f8.webp","assets/title/gate.b144d0bc27.webp","assets/title/ghost.841182b2d4.webp","assets/title/logo.4f0f565c2d.webp","assets/title/mist.36362f0db2.webp","assets/title/sky.441db420a0.webp"]};
const SHELL='boncho-shell',ART='boncho-art';
const scope=new URL(self.registration.scope).pathname;

self.addEventListener('install',event=>{
  // Usually served from the HTTP cache of the visit that registered this worker.
  event.waitUntil((async()=>{
    await (await caches.open(SHELL)).add('./');
    // The page asks for the heading font, the ginger icon and the late script by itself, outside its download list, so store them here.
    const art=await caches.open(ART);
    await Promise.all(RELEASE.assets.filter(name=>/\.(woff2|js)$/.test(name)||name.startsWith('assets/herbs/')).map(name=>art.add(name).catch(()=>{})));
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

/* Web build: artwork is separate files, fetched when first shown. This warms the cache in the
   background so later regions and a lost connection still have their pictures. Appearance only:
   the simulation, saves and seeded rolls never wait for or depend on a download. */
const OfflineArt=(()=>{
  let queue=[],running=false;
  const remote=source=>typeof source==='string'&&source&&!source.startsWith('data:');
  function wanted(){
    // Units and foes first (small, seen on the first night), then the title, then battlefields in campaign order and the large faces of the leaders.
    const all=[...Object.values(window.ACTOR_SPRITES||{}),...(typeof BossActs==='undefined'?[]:BossActs.sheets),window.BATTLE_LANDSCAPE,...SoundBank.sources,...TitleScreen.pictures,...HarvestStage.pictures,
      ...Object.values(window.FIELD_LANDSCAPES||{}),...Object.values(window.CAMPAIGN_LANDSCAPES||{}),...Object.values(window.BOSS_PORTRAITS||{})];
    return [...new Set(all)].filter(remote);
  }
  async function pump(){
    if(running)return;
    running=true;
    while(queue.length){
      const source=queue.shift();
      try{await (await fetch(source)).arrayBuffer();}catch{queue=[];break;}
      // Leave the line free between pictures for anything the player just asked for.
      await new Promise(next=>setTimeout(next,120));
    }
    running=false;
  }
  function now(source){if(remote(source)&&typeof fetch==='function')fetch(source).then(r=>r.arrayBuffer()).catch(()=>{});}
  function start(){
    if(typeof location==='undefined'||!/^https?:$/.test(location.protocol))return false;
    // The current battlefield is needed as soon as the foreword closes.
    now(CampaignScenery.profile(Campaign.nodeId()).source);
    const workers=navigator.serviceWorker;
    if(!workers)return false;
    const begin=()=>workers.register('sw.js').then(()=>workers.ready).then(()=>{
      const link=navigator.connection;
      if(link&&(link.saveData||/2g/.test(link.effectiveType||'')))return;
      const fill=()=>{queue=wanted();pump();};
      // Only a controlling worker stores what we fetch.
      if(workers.controller)fill();else workers.addEventListener('controllerchange',fill,{once:true});
    }).catch(()=>{});
    if(document.readyState==='complete')begin();else window.addEventListener('load',begin,{once:true});
    return true;
  }
  return {start,wanted};
})();
OfflineArt.start();

const path=require('path'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
 for(const [tag,dir] of [['before','old'],['after','new']])for(const [w,h,mob] of [[390,844,true],[360,640,true],[320,568,true],[1280,860,false]]){
  if(tag==='before'&&![390,1280].includes(w))continue;
  const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:mob?2:1,isMobile:mob,hasTouch:mob});const errs=[],net=[];
  p.on('pageerror',e=>errs.push(String(e)));p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url());});
  await p.goto('file://'+path.resolve(dir,'dist/index.html'));await p.waitForTimeout(700);
  for(const plate of ['land','sea']){
   await p.evaluate(pl=>{try{if(!document.getElementById('chronicleWrap')?.hidden)closeChronicle();}catch{}
     S.meta.campaign.record=pl==='land'?['soljae','ferry','pyeongyang','hwanghae']:['soljae','ferry','pyeongyang','hwanghae','hanyang','peninsula','qing'];S.meta.campaign.node=pl==='land'?'hanyang':'japan';Campaign.init(true);
     if(activePanel)closePanel();openPanel('atlas');CampaignAtlas.home();CampaignAtlas.showPlate(pl);},plate);
   await p.waitForTimeout(400);
   const info=await p.evaluate(()=>{const box=document.querySelector('.at-mapbox').getBoundingClientRect(),pins=[...document.querySelectorAll('.at-pin')].map(e=>{const r=e.getBoundingClientRect(),s=e.querySelector('span:last-child').getBoundingClientRect();const c=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return [e.dataset.atPin,Math.round(r.width),Math.round(r.height),r.left>=box.left-1&&r.right<=box.right+1&&s.top>=box.top&&s.bottom<=box.bottom,c?.closest('.at-pin')===e];});return {box:[box.top,box.width,box.height].map(Math.round),vh:innerHeight,wide:document.documentElement.scrollWidth,pins};});
   const t0=await p.evaluate(()=>{const t=performance.now();for(let i=0;i<20;i++)CampaignAtlas.home();return (performance.now()-t)/20;});
   await p.evaluate(pl=>CampaignAtlas.showPlate(pl),plate);await p.waitForTimeout(200);
   console.log('@@INFO '+JSON.stringify({tag,w,plate,ms:+t0.toFixed(1),errs,net:net.length,...info}));
   const buf=await p.screenshot({type:'jpeg',quality:mob?72:80});console.log('@@IMG '+tag+'-'+w+'-'+plate+' '+buf.toString('base64'));
  }
  // A real tap on a pin must select it.
  if(tag==='after'){await p.evaluate(()=>CampaignAtlas.showPlate('land'));await p.locator('[data-at-pin=pyeongyang]').click();console.log('@@TAP '+w+' '+await p.evaluate(()=>document.querySelector('.at-pin[aria-pressed=true]').dataset.atPin+' '+document.querySelector('.at-cardhead h3').textContent));}
  await p.close();}
 await b.close();})().catch(e=>{console.error(e);process.exit(1);});

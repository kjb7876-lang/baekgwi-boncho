// Real-browser playthrough bot: phone viewport (LAND=1 for landscape), real mouse taps checked with elementFromPoint,
// Playwright fake clock to fast-forward. Serve dist/ first: (cd dist && python3 -m http.server 8765)
// usage: node scripts/playtest/bot.cjs <story|standard|hard> <manual|semi|unlock|idle> <maxNights> <out.json> [seed]
// PC=1 plays on a computer-sized window, where the game sits in its phone-sized frame (src/phone-frame.js).
// ECO=1 plays with power-saving graphics, which also makes the run faster.
// idle = full auto with no taps; unlock = full auto plus big-button taps. Reports errors, covered taps, stuck states, odd numbers, nights.
const {chromium}=require('playwright');
const fs=require('fs');
const [diff='standard',mode='manual',maxN='31',out='playtest-run.json',seedArg]=process.argv.slice(2);
const MAXN=+maxN;
(async()=>{
  const browser=await chromium.launch();
  const PC=!!process.env.PC;
  const ctx=await browser.newContext(PC?{viewport:{width:1366,height:680}}:{viewport:process.env.LAND?{width:844,height:390}:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const page=await ctx.newPage();
  // Where the game runs, and a click at one of its own points.
  let game=page;
  const enter=async()=>{if(!PC)return;const el=await page.waitForSelector('#phoneFrame');game=await el.contentFrame();await game.waitForFunction(()=>typeof MobilePlay!=='undefined'&&typeof TitleScreen!=='undefined');};
  const click=async(x,y)=>{if(!PC)return page.mouse.click(x,y);const at=await page.evaluate(()=>{const r=document.getElementById('phoneFrame').getBoundingClientRect();return {x:r.left,y:r.top,k:phoneScale};});return page.mouse.click(at.x+x*at.k,at.y+y*at.k);};
  const log={diff,mode,errors:[],covered:{},stuck:[],nights:[],anomalies:[],events:[],actions:{}};
  const err=(k,m)=>{if(log.errors.length<60)log.errors.push(k+' '+m);};
  page.on('pageerror',e=>err('PAGE',e.message+' @'+(e.stack||'').split('\n')[1]));
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')err(m.type(),m.text().slice(0,300));});
  page.on('dialog',d=>{log.events.push('dialog '+d.message());d.accept();});
  if(seedArg)await page.addInitScript(s=>{const o=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=a=>{a[0]=+s;return a;};},seedArg);
  await page.clock.install();
  await page.goto((process.env.GAME_URL||'http://localhost:8765/index.html'));
  await page.clock.runFor(1500);await enter();await page.clock.runFor(1500);
  await game.addScriptTag({path:require('path').join(__dirname,'brain.js')});
  await game.evaluate(([d,m,e])=>__bot.setup(d,m,e),[diff,mode,!!process.env.ECO]);
  const t0=Date.now();let steps=0,lastKey='',sameFor=0,endlessDone=0;
  while(true){
    steps++;
    const act=await game.evaluate(()=>__bot.decide());
    if(act.night)log.nights.push(act.night);
    if(act.anomaly)for(const a of act.anomaly)if(log.anomalies.length<80)log.anomalies.push(a);
    if(act.event)log.events.push(act.event);
    if(act.kind==='done'){log.end=act.why;break;}
    if(act.kind==='tap'){
      log.actions[act.label]=(log.actions[act.label]||0)+1;
      if(act.cover){log.covered[act.label+' <- '+act.cover]=(log.covered[act.label+' <- '+act.cover]||0)+1;await game.evaluate(()=>__bot.forceClick());}
      else await click(act.x,act.y);
      await page.clock.runFor(act.wait||300);
    }else await page.clock.runFor(act.wait||500);
    // stuck: game-state key unchanged too long (in game-ish real ms of fake clock)
    const key=await game.evaluate(()=>__bot.key());
    if(key===lastKey)sameFor+=(act.wait||500);else{lastKey=key;sameFor=0;}
    if(sameFor>180000){log.stuck.push({key,info:await game.evaluate(()=>__bot.info())});sameFor=0;await game.evaluate(()=>__bot.unstick());if(log.stuck.length>4){log.end='stuck';break;}}
    if(act.cleared===12&&!log.reloaded){log.reloaded=await game.evaluate(()=>__bot.info());await page.reload();await page.clock.runFor(1500);await enter();await page.clock.runFor(1500);await game.addScriptTag({path:require('path').join(__dirname,'brain.js')});await game.evaluate(([d,m])=>{__bot.setup(d,m);__bot.resume&&__bot.resume();},[diff,mode]);log.afterReload=await game.evaluate(()=>__bot.info());}
    if(act.cleared>=MAXN){log.end='maxNights';break;}
    if(Date.now()-t0>(+process.env.WALL_MIN||90)*60000){log.end='walltime';break;}
    if(steps%200===0){log.summary=await game.evaluate(()=>__bot.info());fs.writeFileSync(out,JSON.stringify(log,null,1));}
  }
  log.summary=await game.evaluate(()=>__bot.info());
  log.wallSec=Math.round((Date.now()-t0)/1000);
  await page.screenshot({path:out.replace('.json','.png')});
  fs.writeFileSync(out,JSON.stringify(log,null,1));
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});

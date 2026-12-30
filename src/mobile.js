/* Mobile controls share the same actions and simulation clock as the play field. */
const MobilePlay=(()=>{
  const catalog=[['atlas','순행 지도'],['heroes','상인 고용'],['formation','편성'],['fusion','합성'],['farm','약밭'],['store','약장'],['brew','전탕실'],['market','약재 장터'],['agency','맡기기'],['research','시설·연구'],['books','의서 서고'],['catalogue','처방 총람'],['learning','약방 배움첩'],['auto','자동화'],['journey','장정·유물'],['saves','저장·불러오기'],['settings','게임 설정']];
  const utility=new Set(['atlas','operations','settings','saves','help','journey','catalogue','learning']);
  // The coloured pictures from the stages stand for the same rooms in the menu and on the sheet's brass medal.
  const painted={atlas:'map',heroes:'hire',soldier:'hire',brew:'dose',books:'books',learning:'study',journey:'trip',operations:'menu'};
  function picture(k){
    if(painted[k])return DayStage.art[painted[k]];
    if(NightStage.art[{orders:'orders',masonry:'repair',result:'repair'}[k]])return NightStage.art[{orders:'orders',masonry:'repair',result:'repair'}[k]];
    return RelicArt.svg({store:'cabinet',codex:'dongui',climate:'farm',difficulty:'elite',relics:'pendant',help:'folio',about:'folio',saves:'roll'}[k]||k);
  }
  let lastStage='',lastPress=-Infinity,origin=null,fieldVisible=true,lastPaint=-Infinity,paintInvalid=true;
  let panelPath=[],pendingBack=false,motion=null,phone=null,observer=null;
  /* 저사양 휴대폰(개도국 무료 광고판 목표, 12-11): 메모리 2GB 이하 기기는 처음부터, 전투나 낮 무대가 3초 넘게 25프레임 밑으로 떨어지면 그때 절전 화면으로 바꾼다.
     절전을 직접 켜고 끈 사람(meta.graphicsChosen)은 건드리지 않는다. 바꾼 값은 meta에 남아 다음 실행·새 판에도 이어진다. */
  let slowMs=16,slowSeen=0,lastDraw=0;
  function weakDevice(){const mem=Number(typeof navigator!=='undefined'&&navigator?.deviceMemory);return mem>0&&mem<=2;}
  function autoThrift(note){
    if(!S?.meta||S.meta.graphicsChosen||S.meta.graphics==='economy')return false;
    S.meta.graphics='economy';S.meta.graphicsAuto=true;paintInvalid=true;
    if(note&&!S.meta.thriftNoted&&typeof toast==='function')S.meta.thriftNoted=true,toast('화면이 느려 절전 모드(30프레임)로 낮췄습니다. 설정에서 언제든 되돌릴 수 있습니다.');
    return true;
  }
  // Scenes that fill the screen and keep moving; the old pages barely animate.
  const staged=()=>S.phase==='combat'||typeof DayStage!=='undefined'&&!!DayStage.active()||typeof HarvestStage!=='undefined'&&HarvestStage.active();
  function watchSpeed(ms){
    const gap=lastDraw?ms-lastDraw:0;lastDraw=ms;
    if(!(gap>0)||gap>250||!staged()||paused()||S.meta.graphicsChosen||S.meta.graphics==='economy')return;
    slowMs+=(Math.min(80,gap)-slowMs)*.05;slowSeen+=gap;
    if(slowSeen>=3000&&slowMs>40&&autoThrift(true)){slowMs=16;slowSeen=0;if(typeof saveGame==='function')saveGame();}
  }
  function compact(){return phone?.matches??false;}
  // Rooms for reading rather than playing: herb cabinet, brewing room, books, formula index and study book.
  // They stay one tap away on a folded shelf so the menu shows the field-and-gate game first.
  const shelf=new Set(['store','brew','books','catalogue','learning']);
  let shelfOpen=false;
  function panelMarkup(){
    const soon=Unlocks.upcoming(),open=catalog.filter(([k])=>Unlocks.open(k));
    const door=([k,n])=>'<button type="button" class="op-'+k+'" onclick="openPanel(&quot;'+k+'&quot;)"><i>'+picture(k)+'</i><span>'+n+'</span></button>';
    const main=open.filter(([k])=>!shelf.has(k)),more=open.filter(([k])=>shelf.has(k));
    return '<div class="mobileOpsGrid">'+main.map(door).join('')+'</div>'+(soon?'<p class="opsSoon">'+soon+'</p>':'')+
      (more.length?'<details class="opsShelf"'+(shelfOpen?' open':'')+' ontoggle="MobilePlay.shelf(this.open)"><summary><b>약방 서재</b><small>'+more.map(([,n])=>n).join(' · ')+' · 자세히 보고 싶을 때</small></summary><div class="mobileOpsGrid">'+more.map(door).join('')+'</div></details>':'');
  }
  // Before the first answer the thumb asks the free question, so the coach and the big button agree.
  function freeAsk(){
    if(Object.keys(S.day.scoutNotes||{}).length)return null;
    return [...document.querySelectorAll('#dayWorkbench .rx-scoutbutton')].find(b=>!b.disabled&&/묻기|확인/.test(b.textContent)&&/무료/.test(b.textContent))||null;
  }
  function primary(){
    if(userPaused)return ['게임 재개','play',false];
    if(S.phase==='loss'||S.phase==='victory')return ['방어 기록','gate',false];
    if(S.phase==='relic')return ['유물 선택','relics',false];
    if(S.phase==='combat')return ['군령 지휘','formation',false];
    switch(S.day.stage){
      case 'intel':{
        if(Rx.hasDraft())return ['이 처방으로 결정','research',false];
        if(Rx.untouched())return ['처방 맡기고 밭으로','research',false];
        const ask=freeAsk();if(ask)return [ask.textContent.replace(/\s*·.*$/,''),'research',false];
        return [document.querySelector('#dayWorkbench .rx-compare')?'후보에서 처방 고르기':'처방 고르기','research',false];
      }
      case 'weather':return !S.day.sky?.tier?['윷 던지기','sprout',false]:S.day.sky.rolling>0?['결과 바로 보기','sprout',false]:['밭으로 가기','sprout',false];
      case 'harvest':return Weather.preparing()?['수확 준비','sprout',true]:['수확 힌트','hint',false];
      case 'camp':return Captain.running()?['한꺼번에 마치기','gate',false]:campNudge()?['알아서 채비하기','fusion',false]:['야간 방어 시작','gate',false];
      default:return ['진행','play',true];
    }
  }
  // From day 8 herbs cost coins. Following the big button alone must not send an undosed line into the night
  // (half damage, +30% taken) while the purse is full. One offer at a time, in the order it helps tonight; the
  // big button takes them all in a row (Captain.prepare), and only then starts the night.
  function campNudge(){
    if(S.phase!=='prep'||S.day?.stage!=='camp')return null;
    const seen=S.day.nudged||(S.day.nudged={}),open=k=>Unlocks.open(k);
    const line=S.units.filter(u=>u.slot>=0&&u.slot<9).length;
    // Work handed over for a fee (src/agency.js). Selling comes first: its coins pay for the rest.
    if(Agency.on('sell')&&!seen.sell){
      const lot=Economy.spare();
      if(lot.count)return {kind:'sell',label:'남는 약재 팔기 · +'+(lot.sum-Agency.cut(lot.sum))+'냥',act(){seen.sell=true;Agency.sell();}};
    }
    const job=Agency.errand();
    if(job&&S.gold>=Math.ceil(job.cost*1.5))return {kind:'town',label:job.name+' · '+job.cost+'냥',act(){Agency.run(job);}};
    // Asked again only when somebody has joined the line since.
    if(Agency.on('buy')&&seen.herbs!==true&&!(seen.herbs>=line)){
      const p=Dosing.plan();
      if(p.list.length&&!p.aid&&p.cost>0&&S.gold>=Math.min(...p.list.map(r=>Dosing.priceOf(r.id,r.n))))
        return {kind:'herbs',label:'약재 사기 · '+Math.min(p.cost+Agency.cut(p.cost),Math.floor(S.gold))+'냥',act(){seen.herbs=line;Dosing.buy(Infinity,true);}};
    }
    if(!seen.wall&&S.wall<S.maxWall*.6&&Purse.canRepair()&&S.gold>=Purse.repairCost())
      return {kind:'wall',label:'성벽 수리 · '+Purse.repairCost()+'냥',act(){seen.wall=true;Purse.repair();}};
    // Coins piling up while the line stays at one star is the quiet way runs die at the first boss.
    // Three of a kind merge for free into a stronger star: offered every time a set is ready.
    if(open('fusion')){
      const set=Roster.fusible()[0];
      if(set)return {kind:'fusion',label:'영웅 합성 · '+Roster.heroes[set[0].type].name+' '+(set[0].star+1)+'성',act(){Roster.fuse(set[0].type,set[0].star);}};
    }
    // Hiring only helps when the recruit can stand in an open seat or completes a set of three.
    if(open('heroes')){
      const pair=t=>S.units.filter(u=>!u.contractEnd&&u.type===t&&u.star===1).length===2;
      const room=line<Roster.cap()&&Roster.roomForHire();
      const o=(S.recruitOffers||[]).map(t=>({t,combine:pair(t),price:Roster.recruitPrice(t,true)}))
        .filter(o=>(o.combine||room)&&S.gold>=Math.ceil(o.price*1.5)).sort((a,b)=>b.combine-a.combine||a.price-b.price)[0];
      if(o)return {kind:o.combine?'fusion':'hire',label:'영웅 모집 · '+Roster.heroes[o.t].name+(o.combine?' 2성':'')+' · '+o.price+'냥',act(){seen.heroes=true;Roster.recruit(o.t,true,o.combine);}};
    }
    if(Agency.wants()&&S.gold>=Math.ceil(Agency.masonFee()*1.5))
      return {kind:'mason',label:'성벽 쌓기 맡기기 · '+Agency.masonFee()+'냥',act(){Agency.mason();}};
    // Later the coins go into permanent facilities, the long-term sink that also carries into the next run.
    // The press builds the cheapest one itself while half again its price stays in the purse.
    if(open('research')){
      const c=Economy.cheapestFacility();
      if(c&&S.gold>=Math.ceil(c.cost*1.5))return {kind:'build',label:'시설 증축 · '+c.name+' · '+c.cost+'냥',act(){seen.build=true;Economy.act('up:'+c.id);}};
    }
    return null;
  }
  function reveal(el){return typeof Pager!=='undefined'&&Pager.reveal(el);}
  function scrollTop(){
    if(typeof Pager!=='undefined'&&Pager.active())return;
    if(!compact()||typeof window.scrollTo!=='function')return;
    window.scrollTo({top:0,left:0,behavior:'instant'});
  }
  // Seven rows must stay above the thumb bar on short phones; a timed harvest cannot rely on scrolling.
  let boardFit='';
  function fitBoard(){
    const board=$('board'),wrap=board?.parentElement;if(!wrap?.style)return;
    if(typeof HarvestStage!=='undefined'&&HarvestStage.active())return;
    let next='';
    // Page mode: the harvest is the whole page, so the board takes every pixel the rows around it leave.
    if(typeof Pager!=='undefined'&&Pager.active()&&S.day?.stage==='harvest'&&S.phase==='prep'){
      const grid=document.querySelector('.playGrid'),frame=$('dailyWorkspace');
      if(grid&&frame&&board.getBoundingClientRect){
        const g=grid.getBoundingClientRect(),f=frame.getBoundingClientRect(),h=board.getBoundingClientRect().height;
        const fit=Math.floor(Math.min(h+(g.bottom-f.bottom)-3,board.getBoundingClientRect().width*1.45));
        next=fit>200?fit+'px':'';
        if(Math.abs(parseFloat(boardFit)-fit)<2)return;
      }
      if(next===boardFit)return;
      boardFit=next;if(next)wrap.style.setProperty('--board-h',next);else wrap.style.removeProperty('--board-h');
      return;
    }
    if(wrap.style.getPropertyValue?.('--board-h'))wrap.style.removeProperty('--board-h');
    if(compact()&&S.day?.stage==='harvest'&&S.phase==='prep'&&window.innerHeight>window.innerWidth){
      const nav=document.querySelector('.opsNav'),top=board.getBoundingClientRect().top+(window.scrollY||0);
      const room=Math.floor(window.innerHeight-top-(nav?nav.getBoundingClientRect().height:0)-4);
      if(room>0&&room<wrap.clientWidth)next=Math.max(216,room)+'px';
    }
    if(next===boardFit)return;
    boardFit=next;
    if(next)wrap.style.setProperty('--board-fit',next);else wrap.style.removeProperty('--board-fit');
  }
  function hud(){
    const key=S.wave+'|'+S.phase+'|'+S.day.stage;
    if(key!==lastStage){
      if(lastStage&&!activePanel)scrollTop();
      lastStage=key;paintInvalid=true;
      if(typeof Pager!=='undefined')Pager.update(true);
    }else if(typeof Pager!=='undefined')Pager.update(false);
    const [label,glyph,locked]=primary();
    fitBoard();
    setText('thumbLabel',label);setHTML('thumbIcon',icon(glyph));$('thumbAction').disabled=locked;
    if(activePanel&&utility.has(activePanel))setText('sheetClimate','시간 멈춤');
  }
  function press(){
    const now=performance.now();
    if(now-lastPress<340||activePanel||document.hidden||!$('chronicleWrap').hidden||(typeof Pacing!=='undefined'&&Pacing.isOpen()))return;
    lastPress=now;
    if(userPaused){togglePause();return;}
    if(S.phase==='relic'){offerRelic();return;}
    if(S.phase==='loss'||S.phase==='victory'){openPanel('result');return;}
    if(S.phase==='combat'){openPanel('orders');return;}
    switch(S.day.stage){
      case 'intel':{
        if(Rx.hasDraft()){Rx.lockFormula();break;}
        if(Rx.untouched()){Rx.entrust();break;}
        const ask=freeAsk();if(ask){ask.click();break;}
        const pick=document.querySelector('#dayWorkbench .rx-comparisons');
        if(pick){if(!reveal(pick))pick.scrollIntoView({block:'center',behavior:'smooth'});pick.classList.remove('pulse');void pick.offsetWidth;pick.classList.add('pulse');break;}
        RxLibrary.open('base');
        break;
      }
      case 'weather':!S.day.sky?.tier?Weather.spin():S.day.sky.rolling>0?Weather.skip():Weather.beginHarvest();break;
      case 'harvest':showHint();break;
      case 'camp':{
        if(!campNudge()){startWave();break;}
        const done=Captain.prepare(DayStage.show());if(done?.tally)toast(Captain.summary(done)+' · 전투력 '+Captain.might());
        break;
      }
    }
  }
  function opening(next){
    const first=!activePanel;
    if(first){origin=document.activeElement;panelPath=[];}
    else if(next!==activePanel&&activePanel==='operations')panelPath=['operations'];
    const wrap=$('sheetWrap');
    if(compact()&&first&&window.history?.pushState){
      try{if(!history.state?.hanyakSheet)history.pushState({hanyakSheet:true},'');}catch{}
    }
    if(first)wrap.classList.remove('pulled');
    document.body.dataset.panelOpen='yes';wrap.dataset.layer=compact()?'modal':'dock';
    $('sheet').setAttribute('aria-modal',compact()?'true':'false');
    const shell=document.querySelector('.shell');if(shell&&compact()&&'inert' in shell)shell.inert=true;
    const back=$('sheetBack');if(back)back.hidden=!panelPath.length||next==='operations';
  }
  function returnPanel(){
    if(panelPath.length){const prev=panelPath.pop();openPanel(prev);return;}
    closePanel();
  }
  function closed(skipHistory=false){
    const wasOpen=!!document.body.dataset.panelOpen;
    delete document.body.dataset.panelOpen;
    const shell=document.querySelector('.shell');if(shell&&'inert' in shell)shell.inert=false;
    panelPath=[];
    if(!wasOpen)return;
    // One step back is enough: a sheet reopened and closed again before the first step lands must not leave the game.
    if(!skipHistory&&!pendingBack&&window.history?.state?.hanyakSheet){try{pendingBack=true;history.back();}catch{pendingBack=false;}}
    if(origin?.isConnected&&typeof origin.focus==='function')origin.focus({preventScroll:true});origin=null;
    lastPaint=-Infinity;
  }
  function relayout(){
    paintInvalid=true;if(typeof Battle!=='undefined')Battle.dropLayer?.();
    if(activePanel){
      const modal=compact(),shell=document.querySelector('.shell');
      $('sheetWrap').dataset.layer=modal?'modal':'dock';$('sheet').setAttribute('aria-modal',String(modal));
      if(shell&&'inert' in shell)shell.inert=modal;
    }
  }
  function draw(ms){
    if(document.hidden){lastDraw=0;return;}
    watchSpeed(ms);
    if(!fieldVisible||!$('chronicleWrap').hidden)return;
    const halted=paused(),mode=S.meta.graphics||'auto';
    const camp=typeof DayStage!=='undefined'&&DayStage.active()==='camp';
    const fps=halted?0:S.phase==='combat'?(mode==='economy'||motion?.matches?30:60):(mode==='economy'||motion?.matches?6:15)*(camp?2:1);
    if(!paintInvalid&&Number.isFinite(lastPaint)&&(!fps||ms-lastPaint+1<1000/fps))return;
    const interval=fps?1000/fps:0;
    if(!paintInvalid&&interval&&Number.isFinite(lastPaint)){
      const frames=Math.max(1,Math.floor((ms-lastPaint+1)/interval));
      lastPaint+=frames*interval;
    }else lastPaint=ms;
    paintInvalid=false;Battle.draw($('battle'),scenicClock);
  }
  function init(){
    phone=window.matchMedia?.('(max-width:820px), (orientation:landscape) and (max-width:960px) and (max-height:500px)');motion=window.matchMedia?.('(prefers-reduced-motion:reduce)');
    if(window.IntersectionObserver){
      observer=new IntersectionObserver(entries=>{for(const e of entries){fieldVisible=e.isIntersecting;if(fieldVisible)paintInvalid=true;}});
      observer.observe($('battle'));
    }
    window.addEventListener('popstate',()=>{
      if(pendingBack){
        pendingBack=false;
        if(activePanel&&compact()&&!history.state?.hanyakSheet){try{history.pushState({hanyakSheet:true},'');}catch{}}
        return;
      }
      if(activePanel&&!window.history.state?.hanyakSheet)closePanel(true,true);
    });
    const dismiss=$('sheetClose');
    let touchStart=null;
    dismiss.addEventListener('touchstart',e=>{
      const p=e.changedTouches[0];
      touchStart=e.touches.length===1?[p.identifier,p.clientX,p.clientY]:null;
    },{passive:true});
    dismiss.addEventListener('touchcancel',()=>{touchStart=null;},{passive:true});
    dismiss.addEventListener('touchend',e=>{
      const p=e.changedTouches[0],start=touchStart;
      touchStart=null;
      if(!p||!start||p.identifier!==start[0]||Math.hypot(p.clientX-start[1],p.clientY-start[2])>12)return;
      e.preventDefault();
      if(activePanel)closePanel();
    },{passive:false});
    $('sheetWrap').addEventListener('click',e=>{if(e.target===$('sheetWrap')&&compact())closePanel();});
    // The sheet follows a finger pulling its head down, and closes once it is clearly on its way.
    const head=document.querySelector('.sheetHead'),sheet=$('sheet');let pull=null;
    const settle=away=>{if(!pull)return;pull=null;sheet.style.transform='';if(away)closePanel();};
    head?.addEventListener('pointerdown',e=>{if(compact()&&e.isPrimary!==false&&!e.target.closest('button')){pull={y:e.clientY,t:e.timeStamp,d:0};try{head.setPointerCapture(e.pointerId);}catch{/* a mouse, unlike a finger, can leave the head before it lets go */}}});
    head?.addEventListener('pointermove',e=>{if(!pull)return;pull.d=Math.max(0,e.clientY-pull.y);$('sheetWrap').classList.add('pulled');sheet.style.transform=pull.d?'translateY('+pull.d+'px)':'';});
    head?.addEventListener('pointerup',e=>{if(pull)settle(pull.d>96||pull.d>34&&pull.d/Math.max(1,e.timeStamp-pull.t)>.6);});
    head?.addEventListener('pointercancel',()=>settle(false));
    document.addEventListener('keydown',e=>{
      if(e.key!=='Tab'||!activePanel||!compact())return;
      const focusable=[...$('sheet').querySelectorAll('button:not(:disabled),select:not(:disabled),input:not(:disabled),a[href],summary')].filter(el=>el.getClientRects().length);
      if(!focusable.length)return;
      const first=focusable[0],last=focusable[focusable.length-1];
      if(e.shiftKey&&(document.activeElement===first||document.activeElement===$('sheetTitle'))){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    });
    window.addEventListener('resize',relayout);
  }
  function focusPanel(){if(compact())$('sheetTitle').focus?.({preventScroll:true});}
  function hideTimers(){lastPress=-Infinity;lastPaint=-Infinity;lastDraw=0;}
  function setGraphics(){S.meta.graphics=S.meta.graphics==='economy'?'auto':'economy';S.meta.graphicsChosen=true;delete S.meta.graphicsAuto;paintInvalid=true;refresh();saveGame();}
  // A slow spell (a hot phone, a busy tab) used to keep the 30-frame field forever. Each new visit
  // starts at full speed again; the frame watch drops back quietly if the device is still slow.
  function freshSession(){
    if(!S?.meta?.graphicsAuto||S.meta.graphicsChosen||weakDevice())return;
    S.meta.graphics='auto';delete S.meta.graphicsAuto;paintInvalid=true;
  }
  function reset(){lastStage='';paintInvalid=true;lastPress=-Infinity;slowMs=16;slowSeen=0;lastDraw=0;if(weakDevice())autoThrift(false);}
  return {init,draw,compact,reveal,hud,primary,press,opening,closed,returnPanel,focusPanel,reset,freshSession,hideTimers,relayout,setGraphics,panelMarkup,shelf:v=>{shelfOpen=!!v;},picture,campNudge,utilityPaused:()=>utility.has(activePanel)};
})();
function haptic(kind='tap'){
  if(!S?.meta?.haptics||document.hidden||typeof navigator.vibrate!=='function')return;
  const patterns={tap:8,match:12,combo:[14,24,20],invalid:6,cast:[12,25,12],success:22};
  try{navigator.vibrate(patterns[kind]||patterns.tap);}catch{}
}
function hapticSwitch(){S.meta.haptics=!S.meta.haptics;haptic('match');refresh();saveGame();}

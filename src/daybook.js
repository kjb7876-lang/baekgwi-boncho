const Daybook=(()=>{
  const stages=['intel','weather','harvest','camp','night'];
  const labels={intel:'정찰',weather:'날씨',harvest:'수확',camp:'야영',night:'방어'};
  const hours={intel:'새벽',weather:'아침',harvest:'한낮',camp:'해질녘',night:'밤'};
  const names=['첫째 날','둘째 날','셋째 날','넷째 날','다섯째 날','여섯째 날','일곱째 날','여덟째 날','아홉째 날','열째 날'];
  const dayName=n=>names[n-1]||'제'+n+'일';
  let last='';
  // Every report and the night's first enemy use the same committed outbreak.
  // The local shuffle consumes no state from the harvest, market or combat random stream.
  function outbreak(seed,day){
    const total=Battle.foes.length;
    // Bosses occupy their own dates. They must not consume a regular case from the deck.
    const ordinary=day-1-Math.floor((day-1)/10),cycle=Math.floor(ordinary/total);
    const i=ordinary%total;
    if(day%10===0)return i;
    const shuffle=(list,salt)=>{
      let state=(seed^Math.imul(cycle+1,0x9e3779b1)^Math.imul(salt,0x85ebca6b))>>>0;
      for(let j=list.length-1;j>0;j--){
        state=(state+0x6d2b79f5)>>>0;
        let n=Math.imul(state^(state>>>15),state|1);
        n^=n+Math.imul(n^(n>>>7),n|61);
        const k=Math.floor(((n^(n>>>14))>>>0)/4294967296*(j+1));
        [list[j],list[k]]=[list[k],list[j]];
      }
      return list;
    };
    const ids=Battle.foes.map((_,index)=>index);
    if(cycle)return shuffle(ids,1)[i];
    const veterans=shuffle(ids.slice(0,2),1), newer=shuffle(ids.slice(10,18),11);
    const clinical=[veterans.shift(),newer.shift(),...shuffle([...veterans,...newer,...ids.slice(2,10)],3)];
    const registry=shuffle(ids.slice(18),21), deck=clinical.splice(0,2);
    while(clinical.length||registry.length){deck.push(...registry.splice(0,4));if(clinical.length)deck.push(clinical.shift());}
    return deck[i];
  }
  function fresh(stage='intel',legacy=false){return {number:S.wave,stage,caseIndex:legacy?(S.wave-1)%10:outbreak(S.seed,S.wave),nightVolley:0,nightBarrage:0,autoClock:0};}
  function init(legacy=false,legacyDeck=false,legacy18=false){
    if(!S.day||S.day.number!==S.wave||!stages.includes(S.day.stage))S.day=fresh(S.phase==='prep'?'intel':'night',legacy);
    if(S.day.cohortSize===undefined&&(legacyDeck||legacy18))S.day.cohortSize=legacyDeck?10:18;
    if(!Number.isInteger(S.day.caseIndex)||S.day.caseIndex<0||S.day.caseIndex>=Battle.foes.length)S.day.caseIndex=legacy?(S.wave-1)%10:outbreak(S.seed,S.wave);
    if(S.phase!=='prep')S.day.stage='night';
    S.day.autoClock=Number(S.day.autoClock)||0;
    last='';DayClimate.init();
  }
  function reset(){S.day=fresh();last='';Weather.initDay();}
  function total(){return Object.values(S.day.harvest?.byHerb||{}).reduce((a,b)=>a+b,0);}
  function stage(){return S.day?.stage||'intel';}
  function begin(stageID){
    S.day.stage=stageID;S.day.autoClock=0;S.rosterSelected=null;
    if(activePanel)closePanel(true);
    if(ready){refresh();saveGame();}
  }
  function intro(title,glyph,hour){
    return '<header class="workHead"><span class="daySeal">'+glyph+'</span><div><small>솔재현 · '+dayName(S.wave)+' '+hour+'</small><h2>'+title+'</h2></div></header>';
  }
  function comparison(){
    const f=S.day?.formula;
    if(!f||!Number.isFinite(f.low)||!Number.isFinite(f.high))return null;
    const record=Rx.clinicalDebrief();
    if(!record)return null;
    return {name:f.base,archive:record.archive,pattern:record.pattern,summary:record.summary,reference:record.name,studyClues:f.studyClues,studyCommission:f.studyCommission,score:f.score,low:f.low,high:f.high};
  }
  function menuButton(menu,name,tip){
    if(typeof Unlocks!=='undefined'&&!Unlocks.open(menu))return '';
    return '<button class="campAction" onclick="openPanel(\''+menu+'\')">'+icon(menu)+'<span><b>'+name+'</b><small>'+tip+'</small></span><i>›</i></button>';
  }
  function yieldList(){
    const rows=Object.entries(S.day.harvest?.byHerb||{}).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]);
    return rows.length?rows.map(([id,n])=>'<span>'+id+' <b>'+n+'</b></span>').join(''):'<small>오늘 약초밭에서 거둔 약재가 없습니다.</small>';
  }
  function camp(){
    return intro('저녁 장시와 군영','營','해질녘')+'<div class="workBody"><div class="yieldLine"><span>오늘 거둔 약재 <b>'+total()+'개</b></span><div>'+yieldList()+'</div></div><div id="journeyBrief" class="rbRouteSpot"></div><div id="clDose"></div><div id="campMedicine"></div>'+(typeof Muster!=='undefined'?Muster.campCard():'')+'<div class="campActions">'+
      menuButton('market','약재 사고팔기',Economy.tradeSummary())+menuButton('heroes','상인에게 고용','엽전으로 병종을 골라 고용 · 용병 계약')+menuButton('formation','진형 손보기','자동 진형을 직접 바꾸고 싶을 때')+(typeof Masonry!=='undefined'?Masonry.campButton():'')+'</div><div class="nightOrders"><span id="campRxBrief"></span><button class="dayPrimary" onclick="startWave()">성문을 닫고 밤 맞기 <b>→</b></button></div></div>';
  }
  function night(){
    return intro('야간 수비 일지','守','밤')+'<div class="workBody"><div id="journeyBrief" class="rbRouteSpot"></div><div class="nightHero"><span id="nightMark">夜</span><div><small>'+Battlefields.current().name+' 방어선</small><h3 id="nightEnemy"></h3><p id="nightOrder"></p><p class="nightSaid" id="nightSaid"></p></div></div><div class="nightStats"><div><small>주술귀 퇴치</small><b id="nightKills"></b></div><div><small>성벽 피해</small><b id="nightDamage"></b></div><div><small>전장 기상</small><b id="nightWeather"></b></div></div><p class="nightWeatherMods" id="nightMods"></p><button class="dayPrimary" id="campaignExorcism" type="button" hidden onclick="Battle.exorcise()">목사의 축귀</button>'+menuButton('brew','남은 약첩 적용','약방에서 약첩 대상 변경')+'</div>';
  }
  function recent(){
    const l=S.lastNight;if(!l||l.number!==S.wave-1)return '';
    const f=l.comparison;
    const caseResult=f?'<div class="caseReview"><b>지난 첩보의 대조 결과</b><p>봉인한 원방 '+f.name+' · 예상 '+f.low+'–'+f.high+'점 · 실제 조응 '+f.score+'점</p><p>'+(f.archive?'서고의 대조 기록은 ':'주술귀의 바탕이 된 문헌 증후는 ')+f.pattern+'입니다. '+f.reference+' 항목에서 대조할 수 있습니다.</p>'+StudyBridge.recap(f)+'</div>':'';
    return '<details class="nightReturn"><summary>전날 밤 방어 기록 · '+l.kills+'마리 퇴치 · 성벽 '+(l.damage?'−'+l.damage:'무피해')+'</summary><p>'+dayName(l.number)+' 수확 '+l.harvest+'개 · 방어 보상 '+l.reward+'냥'+(l.shipment?' · '+l.shipment.name+'에서 '+l.shipment.herb+' 1개 도착':'')+' · 새벽 성벽 '+l.wall+'/'+S.maxWall+'</p>'+caseResult+'</details>';
  }
  function board(force=false){
    if(!ready)return;
    const st=stage(),key=S.wave+'|'+st+'|'+S.phase;
    if(!force&&key===last)return;
    last=key;document.body.dataset.stage=st;document.body.dataset.phase=S.phase;
    $('harvestWorkspace').hidden=st!=='harvest';$('dayWorkbench').hidden=st==='harvest';
    
    if(st==='intel'){
      const alert=Battle.status();
      const raid=alert.label==='잠행 첩보'?'<div class="raidDispatch"><b>잠행 첩보</b> '+alert.detail+'</div>':'';
      setHTML('dayWorkbench','<div class="dispatchTitle">'+intro('정보원의 새벽 첩보','探','새벽')+'<button class="bookShortcut" onclick="openPanel(&quot;books&quot;)">'+icon('research')+'의서 '+Object.keys(Rx.bookDefs).filter(Rx.ownsBook).length+'권</button><button class="bookShortcut studyDoor" type="button" onclick="StudyUI.open()">배움첩</button></div>'+recent()+raid+Journey.panel()+Rx.intelPanel());
    }
    else if(st==='weather')setHTML('dayWorkbench',intro('날씨 윷을 던지다','天','아침')+(S.day.formula?'<div class="sealedNote">봉인한 원방 <b>'+S.day.formula.base+'</b> · '+S.day.formula.stance+' · '+Rx.forecastLabel(S.day.formula)+'</div>':'')+Weather.panel());
    else if(st==='harvest')setHTML('harvestStatus',Weather.harvestPanel());
    else if(st==='camp')setHTML('dayWorkbench',camp());
    else if(st==='night')setHTML('dayWorkbench',night());
    setHTML('dayTrail',stages.map(id=>'<li '+(id===st?'aria-current="step"':'')+' class="'+(stages.indexOf(id)<stages.indexOf(st)?'done':'')+'">'+labels[id]+'</li>').join(''));
    setText('dayCounter',dayName(S.wave)+' · '+hours[st]);setText('fieldTitle',st==='night'?'솔재현 야간 방어':'솔재현 방어선');
  }
  function hud(){
    board();DayClimate.hud();Weather.live();
    if(typeof FirstDay!=='undefined')FirstDay.hud();
    const st=stage();
    if((st==='camp'||st==='night')&&$('journeyBrief'))setHTML('journeyBrief',Journey.brief());
    if(activePanel)setText('sheetClimate',DayClimate.current().label+(DayClimate.remaining()?' '+DayClimate.format(DayClimate.remaining()):''));
    if(st==='harvest'){
      const n=S.day.formula?.base||Rx.current(),needs=Object.entries(Rx.materialCost(n));
      const items=IngredientView.fieldList(needs);
      $('harvestHintBtn').disabled=Weather.preparing();
      const herb=S.day.harvest?.lastHerb;
      const studyLink='<button type="button" class="harvest-study" onclick="StudyBridge.harvest()">'+(Object.hasOwn(StudyHerbs,herb)?herb+' 본초 보기':IngredientStock.known(herb)?IngredientStock.shortName(herb)+' 보기':'본초 보기')+'</button>';
      setHTML('harvestOrder',studyLink+'<b>'+n+'</b>'+items+(typeof Muster!=='undefined'?Muster.fieldLine():''));
    }
    if(st==='camp'){
      setHTML('campMedicine',Rx.campPanel());
      const n=S.day.formula?.base||Rx.current(),buffs=S.units.filter(u=>u.slot<9&&u.rxBuff?.left>0).length,j=S.rx.jobs[0];
      setText('campRxBrief',j?j.name+' '+Rx.verbs(j.name).make+' 중 · '+Math.ceil(j.left)+'초':n+' · '+(buffs?'미리 먹인 영웅 '+buffs+'명':'밤이 오면 출전 영웅에게 자동으로 먹입니다'));
    }
    if(st==='night'){
      const b=S.battle||{},w=DayClimate.current(),z=Battle.info(),d=Battle.status();
      const riteButton=$('campaignExorcism');
      if(riteButton){const rite=Battle.riteStatus();riteButton.hidden=!rite.visible;riteButton.disabled=!rite.ready;riteButton.textContent=rite.label;}
      setText('nightEnemy',z.name||'주술귀');setText('nightSaid',BossLines.logLine(b));setText('nightOrder',d.label+' · '+d.detail);
      setText('nightKills',(b.killsThisWave||0)+'마리');setText('nightDamage',Math.ceil(b.wallDamage||0));setText('nightWeather',w.label);
      setText('nightMods','아군 공격속도 '+DayClimate.delta(w.ally)+'  ·  적 이동속도 '+DayClimate.delta(w.enemy));
    }
  }
  function auto(dt){
    if(S.phase!=='prep'||S.mode!=='auto')return;
    S.day.autoClock+=dt;
    if(stage()==='intel'&&S.day.autoClock>2.5)Rx.lockFormula(true);
    else if(stage()==='camp'&&S.day.autoClock>3&&!S.day.autoSpent){S.day.autoSpent=true;autoCamp();}
    else if(stage()==='camp'&&S.day.autoClock>8&&(!S.rx.jobs.length||S.day.autoClock>14))startWave();
  }
  // Full auto must also turn the coins into strength, as the big button advises a thumb player:
  // a purse that only fills sends an undosed one-star line into the boss nights.
  // Order matches the camp nudges: herbs for tonight, a badly broken wall, free fusions, a hire for an empty seat,
  // then the cheapest facility once twice its price is in hand. Each runs once a camp.
  function autoCamp(){
    try{
      if(typeof Dosing!=='undefined'&&(typeof Unlocks==='undefined'||Unlocks.open('market'))){const p=Dosing.plan();if(p.list.length&&!p.aid&&p.cost>0)Dosing.buy(Math.floor(S.gold*.6));}
      if(typeof Purse!=='undefined'&&S.wall<S.maxWall*.7&&Purse.canRepair()&&S.gold>=Purse.repairCost()*3)Purse.repair();
      if(typeof Roster!=='undefined'&&(typeof Unlocks==='undefined'||Unlocks.open('fusion'))){for(let i=0;i<6;i++){const set=Roster.fusible()[0];if(!set||!Roster.fuse(set[0].type,set[0].star))break;}}
      if(typeof Roster!=='undefined'&&(typeof Unlocks==='undefined'||Unlocks.open('heroes'))){
        const seated=()=>S.units.filter(u=>u.slot>=0&&u.slot<9).length;
        const pair=t=>S.units.filter(u=>!u.contractEnd&&u.type===t&&u.star===1).length===2;
        for(const t of (S.recruitOffers||[]).slice()){
          const combine=pair(t),price=Roster.recruitPrice(t,true);
          if((combine||seated()<Roster.cap()&&Roster.roomForHire())&&S.gold>=price*2)Roster.recruit(t,true,combine);
        }
      }
      if(typeof Economy!=='undefined'&&Economy.cheapestFacility&&(typeof Unlocks==='undefined'||Unlocks.open('research'))){const c=Economy.cheapestFacility();if(c&&S.gold>=c.cost*2)Economy.act('up:'+c.id);}
    }catch(e){if(typeof console!=='undefined')console.warn('auto camp',e);}
  }
  return {init,reset,stage,begin,board,hud,auto,total,comparison,outbreak,dayName,labels,hours};
})();
function enterWeather(){if(S.phase==='prep'&&S.day.stage==='intel'&&S.day.formula){dismissToast();Daybook.begin('weather');}}
function enterCamp(){
  if(S.phase!=='prep'||S.day.stage!=='harvest')return false;
  S.day.stage='camp';Economy.enterCamp();Economy.autoSupplies();if(typeof Muster!=='undefined')Muster.muster();Daybook.begin('camp');if(!Ceremony.harvest())fieldMessage('수확 종료 · 약방으로 귀환');return true;
}
function openChronicle(replay=true){
  if(!ready)return;
  closePanel(true);$('chronicleBook').innerHTML=Chronicle.panel(replay);$('chronicleWrap').hidden=false;
  const book=$('chronicleBook');book.scrollTop=0;book.querySelector('button')?.focus({preventScroll:true});
}
function closeChronicle(){
  $('chronicleWrap').hidden=true;S.meta.readChronicle=true;lastTick=0;refresh();saveGame();
}

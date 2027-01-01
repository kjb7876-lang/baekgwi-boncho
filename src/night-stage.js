/* 폰 세로 화면의 밤 전투 화면. 전장이 화면을 가득 채우고, 계기판은 위에, 지휘대는 엄지 밑에 놓인다.
   여기서는 이미 있는 명령(화포·방패·징집·수리·북·군령·축귀)을 부를 뿐, 값과 판정은 각 모듈이 정한다.
   데스크톱·가로 화면·접은 폰의 넓은 화면은 예전 배치를 그대로 쓴다. */
const NightStage=(()=>{
  const TALL=1.3;
  let hudEl=null,deckEl=null,on=false,phase='',battle=null,wallSeen=NaN,goldShown=0,goldHold=0,streakTimer=0,introTimer=0,heroKey='',signalKey='',pipKey='',bossId=null,size='';
  const el=id=>document.getElementById(id);
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

  /* ── 그림: 단추 다섯 개는 작은 삽화, 병사 얼굴은 전장 그림에서 오려 쓴다 ── */
  const svg=body=>Ink.svg(body,0);
  const art={
    cannon:svg('<g transform="rotate(-20 17 21)"><path d="M7 15.5h19.5l5-2.4v12.6l-5-2.4H7q-4.4-3.9 0-7.8z" fill="#56615c" stroke="#120e0a" stroke-width="1.8"/><path d="M8 17.4h22" stroke="#93a19a" stroke-width="1.5"/><path d="M11 15.8v7.4M18 15.7v7.6M25.4 15.4v8.2" stroke="#dcae5b" stroke-width="2.3" fill="none"/></g><circle cx="15" cy="29" r="7" fill="#8a5730" stroke="#120e0a" stroke-width="1.8"/><path d="M15 22.6v12.8M8.6 29h12.8M10.5 24.5l9 9M19.5 24.5l-9 9" stroke="#2b1a0e" stroke-width="1.5"/><circle cx="15" cy="29" r="2.1" fill="#f0c674"/><path d="M32.500 12.500q-1.500-4.500 2-5.500 .5-3.500 3.500-2.500 1.500 2.500 0 4 1 3-1.800 3.800-1.200 1.700-3.700.2z" fill="#d9cdb2" stroke="#120e0a" stroke-width="1.2"/><path d="M31 13.500l4.500-3.200-1.300 3.700 3.300.500-4 1.500z" fill="#e8923c" stroke="none"/>'),
    ward:svg('<circle cx="20" cy="20" r="16.500" fill="#8d6a3c" stroke="#120e0a" stroke-width="2"/><circle cx="20" cy="20" r="12.800" fill="none" stroke="#4d3517" stroke-width="1.200"/><path d="M20 3.700v32.600M3.700 20h32.600M8.500 8.500l23 23M31.500 8.500l-23 23" fill="none" stroke="#5b4120" stroke-width="1.100"/><circle cx="20" cy="20" r="9.400" fill="#2f6a5a" stroke="#120e0a" stroke-width="1.600"/><path d="M20 11.500c1 4 5.200 6 5.200 10.200a5.200 5.200 0 0 1-10.400 0c0-4.200 4.200-6.200 5.200-10.200z" fill="#ffe3a0" stroke="#120e0a" stroke-width="1.200"/><path d="M20 19c.5 1.600 2.300 2.300 2.300 4a2.300 2.300 0 0 1-4.600 0c0-1.700 1.800-2.400 2.300-4z" fill="#e8923c"/>'),
    rush:svg('<path d="M10.5 37V4" stroke="#120e0a" stroke-width="4"/><path d="M10.5 36.5V4.5" stroke="#b9854a" stroke-width="1.9"/><path d="M12 5.5h22l-5 6.7 5 6.8H12z" fill="#bd4631" stroke="#2a100b" stroke-width="1.7"/><circle cx="20.5" cy="12.2" r="3.9" fill="#f7dd95"/><path d="M15.5 32.2q8.5-4.4 17 0l4.5.9q-1.2 2.6-5 2.6H16q-3.8 0-5-2.6z" fill="#2b3a3d" stroke="#0c1212" stroke-width="1.5"/><path d="M19.5 31.2v-4q0-3.7 4.5-3.7t4.5 3.7v4" fill="#3d5054" stroke="#0c1212" stroke-width="1.5"/><path d="M19.7 29.8h8.6" stroke="#dcae5b" stroke-width="1.7"/>'),
    repair:svg('<path d="M4 25h13v5.6H4zM19 25h17v5.6H19zM4 32h8v5H4zM14 32h13v5H14zM29 32h7v5h-7z" fill="#bda27a" stroke="#2a2118" stroke-width="1.5"/><path d="M5 26.2h10M20 26.2h14" stroke="#e6d2a8" stroke-width="1.1"/><g transform="rotate(34 23 14)"><path d="M21.2 9h3.6v17h-3.6z" fill="#99652f" stroke="#2a1a0e" stroke-width="1.4"/><path d="M13 2.5h19v7.6H13z" fill="#8f9e9b" stroke="#141a1b" stroke-width="1.7"/><path d="M14 3.5h4.2v5.6H14z" fill="#dbe4df"/></g>'),
    orders:svg('<path d="M12 4h16l4 6v26H8V10z" fill="#8a3b2b" stroke="#230e08" stroke-width="1.9"/><circle cx="20" cy="8" r="1.7" fill="#230e08"/><path d="M12 12.5h16v20H12z" fill="#efdcac" stroke="#5e2a1c" stroke-width="1"/><text x="20" y="28" text-anchor="middle" font-family="Seogwan,serif" font-weight="800" font-size="14.5" fill="#5b2115">令</text>'),
    drum:svg('<path d="M8 12c0-4 24-4 24 0v15c0 5-24 5-24 0z" fill="#a43f2d" stroke="#1c0c08" stroke-width="2"/><path d="M8.5 25q11.5 5.5 23 0" stroke="#dcae5b" stroke-width="2" fill="none"/><ellipse cx="20" cy="12" rx="12" ry="4.8" fill="#f1e0b6" stroke="#1c0c08" stroke-width="1.8"/><path d="M16.4 12a3.6 1.7 0 0 1 7.2 0 1.8.85 0 0 1-3.6 0 1.8.85 0 0 0-3.6 0z" fill="#b9432e"/>')
  };
  // Where the head sits in each 192px soldier picture.
  const HEAD={cannon:[84,58],exorcist:[94,66],guard:[79,61],gunner:[81,61],healer:[89,56],hunter:[88,58],marksman:[66,54],pastor:[93,51],swordsman:[84,51]};
  function face(type,zoom=.56,w=60,h=46){
    const src=window.ACTOR_SPRITES?.[type],p=HEAD[type]||[88,58];
    return src?'background-image:url('+src+');background-size:'+(192*zoom).toFixed(1)+'px;background-position:'+(w/2-p[0]*zoom).toFixed(1)+'px '+(h*.52-p[1]*zoom).toFixed(1)+'px':'';
  }

  // The same head for a square of any size: percentages instead of pixels. `c` is how much of the picture shows.
  function crop(type,c=84){
    const src=window.ACTOR_SPRITES?.[type],p=HEAD[type]||[88,58];
    return src?'background-image:url('+src+');background-size:'+(19200/c).toFixed(1)+'%;background-position:'+(100*(p[0]-c/2)/(192-c)).toFixed(1)+'% '+(100*(p[1]-c*.54)/(192-c)).toFixed(1)+'%':'';
  }

  /* ── 밤 지원 단추 ── */
  const SKILLS=[
    {id:'cannon',name:'화포',full:'화포 지원',cost:()=>Purse.cannonCost(),use:()=>Purse.cannon(),run:b=>(b.gunStock||0)>0?(b.gunTime||0)/6:0},
    {id:'ward',name:'방패',full:'빛의 방패',cost:()=>Muster.wardCost(),use:()=>Muster.ward(),run:b=>(b.wardHP||0)>0?(b.wardTime||0)/8:0},
    {id:'rush',name:'징집',full:'긴급 징집',cost:()=>Muster.rushCost(),use:()=>Muster.rush()},
    {id:'repair',name:'수리',full:'긴급 수리',cost:()=>Purse.repairCost(),use:()=>Purse.repair(),idle:()=>S.wall>=S.maxWall?'온전':''}
  ];
  function use(id){
    const s=SKILLS.find(o=>o.id===id),b=S.battle;
    if(!s||S.phase!=='combat'||paused())return false;
    if(s.idle?.()){toast('성벽이 아직 온전합니다.');return false;}
    const ok=s.use();if(ok)kick(el('nsAct-'+id),'fired',620);
    if(!ok&&S.gold<s.cost())kick(el('nsPurse'),'short',420);
    if(b)paint();
    return !!ok;
  }
  function drum(lane){
    if(Tactics.signal(lane)){kick(el('nsLane'+lane),'fired',620);paint();return true;}
    return false;
  }
  function rite(){if(Battle.exorcise()){kick(el('nsRite'),'fired',620);paint();return true;}return false;}
  // Pressed once a jar is in hand and the next tap on the field throws it; pressed again it goes into the thickest crowd.
  function jar(){const had=Jars.left();Jars.press();if(Jars.left()<had)kick(el('nsJar'),'fired',620);paint();}
  function jars(){
    const n=el('nsJar'),k=Jars.left(),any=Jars.made()>0;if(n.hidden===any)n.hidden=!any;if(!any)return;
    const held=Jars.holding(),tip=held?'던질 곳을 누르세요':S.meta.jarThrown||!k?'':'눌러서 던지기';
    const b=n.querySelector('em');if(b._t!==k){b._t=k;b.textContent=k?k+'개':'없음';n.setAttribute('aria-label','탕약 단지 '+k+'개 던지기');}
    text('nsJarTip',tip);flag(n,'held',held);flag(n,'idle',!k);flag(n,'hot',k>0&&!held);flag(n,'fresh',k>0&&!S.meta.jarThrown&&!held);
  }
  // While the night is left to the helper, the drums and the cards it handles make room for the four paid calls.
  const drumsOpen=()=>!Captain.free()&&(S.wave>=2||!Unlocks.enabled());
  function help(){Captain.toggle();if(typeof sfx==='function')sfx('paper');size='';paint();}

  /* ── 뼈대 ── */
  function mount(){
    if(hudEl)return true;
    const frame=document.querySelector('.fieldFrame');if(!frame?.append)return false;
    hudEl=document.createElement('div');hudEl.id='nightHud';
    hudEl.innerHTML='<div class="nsTop"><button type="button" class="nsBtn" id="nsPauseBtn" onclick="togglePause()" aria-label="일시정지"><i></i><i></i></button>'+
      '<div class="nsTitle"><b id="nsDay"></b><small id="nsPlace"></small></div>'+
      '<span class="nsPurse" id="nsPurse" aria-label="보유 엽전"><i class="nsCoin"></i><b id="nsGold"></b></span>'+
      '<button type="button" class="nsBtn nsSpeed" id="nsSpeed" onclick="toggleSpeed()" aria-label="전투 배속 변경"></button></div>'+
      '<div class="nsWave" id="nsWave"><div class="nsTrack"><i id="nsOut"></i><i id="nsDone"></i><span id="nsPips"></span></div><b id="nsLeft"></b></div>'+
      '<div class="nsBoss" id="nsBoss" hidden><i class="nsBossFace" id="nsBossFace"></i><div><span class="nsBossName"><i id="nsBossRank"></i><b id="nsBossName"></b><small id="nsBossNote"></small></span><span class="nsBossBar"><i class="lag" id="nsBossLag"></i><i class="hp" id="nsBossHp"></i><i class="sh" id="nsBossSh"></i></span></div></div>'+
      '<div class="nsSignal" id="nsSignal"><b id="nsSigTitle"></b><span id="nsSigText"></span><em id="nsSigClock"></em></div>'+
      '<div class="nsIntro" id="nsIntro" aria-hidden="true"></div>'+
      '<div class="nsStreak" id="nsStreak" aria-hidden="true"><b></b><span>연속 퇴치</span></div><div class="nsSurge" id="nsSurge" aria-hidden="true"><b>기세!</b><span>공격 +30%</span></div>'+
      '<div class="nsLanes" id="nsLanes">'+['윗길','가운뎃길','아랫길'].map((n,i)=>'<button type="button" id="nsLane'+i+'" onclick="NightStage.drum('+i+')" aria-label="'+n+' 집중 공격 북"><span>'+art.drum+'</span></button>').join('')+'</div>'+
      '<div class="nsRest" id="nsRest" hidden><div class="nsRestCard"><h2>잠시 멈춤</h2><p id="nsRestInfo"></p><button type="button" class="nsGo" onclick="togglePause()">계속 지키기</button>'+
      '<div class="nsRestRow"><button type="button" id="nsSnd" onclick="NightStage.sound(\'sound\')"></button><button type="button" id="nsMus" onclick="NightStage.sound(\'music\')"></button></div>'+
      '<div class="nsRestRow"><button type="button" onclick="openPanel(\'settings\')">설정</button><button type="button" onclick="openPanel(\'help\')">도움말</button></div>'+SaveRoom.rest()+'</div></div>';
    deckEl=document.createElement('div');deckEl.id='nightDeck';
    deckEl.innerHTML='<div class="nsGateRow"><span class="nsGateIcon">'+icon('gate')+'</span><div class="nsGate" id="nsGate"><i class="lag" id="nsWallLag"></i><i class="hp" id="nsWallHp"></i><i class="ward" id="nsWallWard"></i><b id="nsWallNum"></b></div>'+
      '<div class="nsCharms" id="nsCharms" aria-label="남은 등불"><small>등불</small><i></i><i></i><i></i></div></div>'+
      '<div class="nsHeroes" id="nsHeroes"></div>'+
      '<div class="nsActs" id="nsActs"><button type="button" class="nsAct" id="nsJar" onclick="NightStage.jar()" hidden><span class="nsArt">'+Jars.icon+'</span><b>탕약</b><small><em></em></small><i id="nsJarTip"></i></button>'+SKILLS.map(s=>'<button type="button" class="nsAct" id="nsAct-'+s.id+'" onclick="NightStage.use(\''+s.id+'\')"><span class="nsArt">'+art[s.id]+'</span><b>'+s.name+'</b><small><i class="nsCoin"></i><em></em></small></button>').join('')+
      '<button type="button" class="nsAct" id="nsAct-orders" onclick="openPanel(\'orders\')"><span class="nsArt">'+art.orders+'</span><b>군령</b><small><em></em></small></button>'+
      '<button type="button" class="nsAct" id="nsRite" onclick="NightStage.rite()" hidden><span class="nsArt nsPastor" style="'+face('pastor',.5,46,38)+'"></span><b>축귀</b><small><em></em></small></button>'+
      '<button type="button" class="nsAct" id="nsHelp" onclick="NightStage.help()"><span class="nsArt nsPastor" style="'+face('healer',.5,46,38)+'"></span><b>맡기기</b><small><em></em></small></button></div>';
    frame.append(hudEl,deckEl);
    return true;
  }

  /* ── 언제 이 화면을 쓰는가 ── */
  function wanted(){
    if(typeof S==='undefined'||S?.day?.stage!=='night'||typeof MobilePlay==='undefined'||!MobilePlay.compact())return false;
    return typeof window!=='undefined'&&window.innerHeight>=window.innerWidth*TALL;
  }
  function setPhase(p){if(p===phase)return;phase=p;if(p)document.body.dataset.nightstage=p;else delete document.body.dataset.nightstage;}
  function toggle(next){
    if(next&&!mount())return;
    on=next;setPhase(on?(S.phase==='combat'?'fight':'after'):'');
    if(on){heroKey=signalKey=pipKey=size='';bossId=null;wallSeen=S.wall;goldShown=S.gold;}
    else{CombatFX.setPurse(null);battle=null;hideStreak();el('nsIntro').className='nsIntro';}
    if(typeof MobilePlay!=='undefined')MobilePlay.relayout();
  }
  // The painted field leaves room for the gauges above and ends just under the edge of the deck.
  function layout(){
    const field=el('fieldArt').getBoundingClientRect();
    const key=[window.innerWidth,window.innerHeight,deckEl.offsetHeight,phase].join();
    if(key===size)return;
    document.body.style.setProperty('--deck',deckEl.offsetHeight+'px');
    const box=el('fieldArt').getBoundingClientRect(),deck=deckEl.getBoundingClientRect(),bar=el('nsWave').getBoundingClientRect();
    if(!(box.height>0))return;
    size=[window.innerWidth,window.innerHeight,deckEl.offsetHeight,phase].join();
    NightScene.setInset(bar.bottom-box.top+6,Math.max(14,box.bottom-deck.top+4));
    const f=NightScene.lens(box.width,box.height).f,coin=el('nsPurse').querySelector('.nsCoin').getBoundingClientRect();
    CombatFX.setPurse(coin.left+coin.width/2-box.left,coin.top+coin.height/2-box.top);
    [0,1,2].forEach(i=>{el('nsLane'+i).style.top=Math.round(f.first+i*f.gap-26)+'px';});
    if(field.height!==box.height&&typeof MobilePlay!=='undefined')MobilePlay.relayout();
  }

  /* ── 매 순간 바뀌는 값 ── */
  const width=(id,k)=>{const n=el(id),v=(100*clamp(k,0,1)).toFixed(1)+'%';if(n._w!==v){n._w=v;n.style.width=v;}};
  function text(id,v){const n=el(id);v=String(v);if(n._t!==v){n._t=v;n.textContent=v;}}
  function flag(node,name,value){value=!!value;const k='_f'+name;if(node[k]!==value){node[k]=value;node.classList.toggle(name,value);}}
  function kick(node,name,ms){
    if(!node?.classList)return;node.classList.remove(name);void node.offsetWidth;node.classList.add(name);
    clearTimeout(node['_k'+name]);node['_k'+name]=setTimeout(()=>node.classList.remove(name),ms);
  }
  const living=b=>(b.enemies||[]).filter(e=>e.hp>0&&!e.gone);
  const kindOf=()=>S.wave%10===0||CampaignEnemies.leadBoss();
  function wave(b){
    const total=Math.max(1,b.total||1),alive=living(b).length,left=Math.max(0,total-(b.spawned||0))+alive;
    const done=clamp(1-left/total,0,1);
    width('nsDone',done);width('nsOut',clamp((b.spawned||0)/total,done,1));
    const watch=Battle.WATCH[Battle.watches()],at=(b.plan||[])[Math.max(0,(b.spawned||1)-1)]?.group||0;
    text('nsLeft',left?(kindOf()?'':(watch[at]||'')+' · ')+'남은 적 '+left:'모두 물리침');
    const key=S.wave+'|'+total+'|'+(b.plan||[]).length;
    if(key!==pipKey){
      pipKey=key;
      el('nsPips').innerHTML=(b.plan||[]).map((p,i)=>p.first&&i?'<i class="'+(p.near?'near':'')+'" data-i="'+i+'" style="left:'+(100*i/total).toFixed(1)+'%"></i>':'').join('')+
        (S.wave%10===0||typeof CampaignEnemies!=='undefined'&&CampaignEnemies.leadBoss()?'<i class="boss" style="left:0">鬼</i>':'');
    }
    for(const p of el('nsPips').children||[])if(p.dataset?.i)flag(p,'gone',(b.spawned||0)>+p.dataset.i);
  }
  function boss(b){
    // The highest rank on the field holds the gauge; of two alike, the one that is casting, then the nearer.
    const e=living(b).filter(o=>Arts.grade(o)&&(o.boss||o.x<640)).sort((a,c)=>Arts.grade(c)-Arts.grade(a)||(c.channel>0)-(a.channel>0)||a.x-c.x)[0],box=el('nsBoss');
    if(!e){if(!box.hidden)box.hidden=true;bossId=null;return;}
    if(bossId!==e.id+'|'+e.phase){
      const same=String(bossId).split('|')[0]===String(e.id);
      bossId=e.id+'|'+e.phase;box.hidden=false;const cuts=e.boss?Duel.cuts(e):e.grade===2?[.67,.34]:[.5,.5];box.dataset.rank=Arts.grade(e);text('nsBossRank',Arts.label(e));box.style.setProperty('--cut1',cuts[0]*100+'%');box.style.setProperty('--cut2',cuts[1]*100+'%');box.style.setProperty('--boss',e.color||'#c57e69');
      const src=window.ACTOR_SPRITES?.[CombatSprites.enemyKey(e)];el('nsBossFace').style.backgroundImage=src?'url('+src+')':'';
      if(!same)kick(box,'enter',700);
    }
    text('nsBossName',e.name);
    // The lower ranks have a narrow gauge; the ribbon beneath it carries the count.
    text('nsBossNote',e.channel>0?Arts.title(e)+(e.boss?' '+Math.ceil(e.channel)+'초 · '+(e.breakHits||0)+'/'+(e.need||2):''):(e.boss?Duel.open(e):Arts.open(e))?(e.boss?'빈틈 · 지금 몰아치세요':'빈틈!'):e.campaignFinal&&e.phase===2&&e.seals>0?'계약 '+e.seals+'겹':'대응 '+e.rx);
    flag(box,'channel',e.channel>0);flag(box,'open',e.boss?Duel.open(e):Arts.open(e));flag(box,'turn',e.boss&&Duel.turning(e));
    const k=e.hp/e.maxHp;width('nsBossHp',k);width('nsBossLag',k);width('nsBossSh',(e.shield||0)/e.maxHp);
  }
  // Coming-up notices stay small; only what needs a hand grows into a red ribbon.
  function signal(){
    const s=Battle.status(),box=el('nsSignal'),secs=Number.isFinite(s.seconds)?Math.max(0,Math.ceil(s.seconds)):'';
    const quiet=!s.alert&&secs==='';
    // The art's own name stands over the one who casts it; here is only what to do about it.
    text('nsSigTitle',s.chant?'지금 끊으세요':s.label);text('nsSigText',quiet?'':s.chant?s.brief:s.detail);text('nsSigClock',secs===''?'':secs);
    flag(box,'alert',s.alert);flag(box,'quiet',quiet);
    // A boss is speaking, or its next stand is being named, where this ribbon hangs; its own gauge still counts the blow down.
    flag(hudEl,'naming',CombatFX.naming());flag(hudEl,'speech',CombatFX.naming()||!!el('fieldVfx').querySelector('.bossLine'));
    flag(el('fieldArt'),'coach',!el('firstDayGuideNight').hidden);
    const key=s.alert?s.label:'';
    if(key!==signalKey){signalKey=key;if(key)kick(box,'pop',420);}
  }
  function gate(b){
    const k=S.wall/Math.max(1,S.maxWall),box=el('nsGate');
    width('nsWallHp',k);width('nsWallLag',k);
    const ward=(b.wardTime||0)>0?(b.wardHP||0):0;
    width('nsWallWard',ward/S.maxWall*1.6);
    text('nsWallNum',Math.ceil(S.wall)+' / '+S.maxWall+(ward?'  +'+Math.ceil(ward):''));
    flag(box,'mid',k<=.6&&k>.3);flag(box,'low',k<=.3);flag(hudEl,'peril',k<=.3&&S.phase==='combat');
    if(S.wall<wallSeen-.5){kick(box,'hit',360);kick(hudEl,'hurt',420);}
    wallSeen=S.wall;
  }
  function charms(){
    const c=Battle.charms(),box=el('nsCharms');
    // A vigil card adds flames beside the usual three.
    while(box.children.length-1<c.max)box.append(document.createElement('i'));while(box.children.length-1>c.max)box.lastChild.remove();flag(box,'many',c.max>4);
    const list=box.querySelectorAll('i');
    list.forEach((n,i)=>{flag(n,'on',i<c.n);const v=i===c.n?Math.round(c.next*100)+'%':i<c.n?'100%':'0%';if(n._v!==v){n._v=v;n.style.setProperty('--fill',v);}});
  }
  function heroes(){
    const list=S.units.filter(u=>u.slot>=0&&u.slot<9).sort((a,b)=>Battle.home(a)-Battle.home(b)),host=el('nsHeroes');
    const key=list.map(u=>u.uid+u.type+u.star).join();
    if(key!==heroKey){
      heroKey=key;host.dataset.n=list.length>6?'many':'few';
      host.innerHTML=list.map(u=>'<button type="button" class="nsHero" id="nsHero'+u.uid+'" onclick="Roster.inspect('+u.uid+')"><span class="nsFace" style="'+face(u.type)+'"></span><span class="nsStars">'+'★'.repeat(u.star)+'</span><span class="nsName">'+Annals.name(u)+'</span><span class="nsBars"><i class="hp"></i><i class="en"></i></span></button>').join('');
    }
    for(const u of list){
      const n=el('nsHero'+u.uid);if(!n?.querySelector)continue;
      const s=Roster.combatStats(u),hp=clamp(u.hp/Math.max(1,s.hp),0,1),en=clamp((s.energy||0)/Math.max(1,s.energyMax||1),0,1),dose=Dosing.state(u);
      const v=(hp*100).toFixed(0)+'|'+(en*100).toFixed(0)+'|'+dose;
      if(n._v!==v){
        n._v=v;n.style.setProperty('--hp',(hp*100).toFixed(1)+'%');n.style.setProperty('--en',(en*100).toFixed(1)+'%');
        n.dataset.dose=dose;n.dataset.life=u.hp<=0?'down':hp<.35?'low':'ok';
        n.setAttribute('aria-label',Annals.name(u)+' · '+Roster.heroes[u.type].name+' '+u.star+'성 · 체력 '+Math.ceil(hp*100)+'% · 기력 '+Math.floor(en*100)+'%'+(dose==='hungry'?' · 미복용':''));
      }
      flag(n,'full',en>=.98&&u.hp>0);flag(n,'bound',u._bound>0&&u.hp>0);const ail=u.hp<=0?'':u._blaze>0?'fire':u._blank>0?'blank':u._hush>0?'hush':u._numb>0?'numb':'';if(n.dataset.ail!==ail)n.dataset.ail=ail;
      if(n._c===undefined)n._c=u.skillCasts||0;
      if((u.skillCasts||0)>n._c){n._c=u.skillCasts;kick(n,'cast',700);}
    }
  }
  let tip='',tipAt=-1;
  function skills(b){
    const free=Captain.free();
    if(!(Math.abs(b.elapsed-tipAt)<.4)){tipAt=b.elapsed;tip=Captain.advice();}
    for(const s of SKILLS){
      const n=el('nsAct-'+s.id),idle=s.idle?.(),cost=idle?0:s.cost(),em=n.querySelector('em');
      const label=idle||cost;if(em._t!==label){em._t=label;em.textContent=label;n.setAttribute('aria-label',s.full+(idle?' · '+idle:' '+cost+'냥'));}
      flag(n,'poor',!idle&&S.gold<cost);flag(n,'idle',idle);flag(n,'now',tip===s.id);if(s.id==='repair'){const whole=free&&idle;if(n.hidden!==!!whole)n.hidden=!!whole;}
      const run=clamp(s.run?.(b)||0,0,1);flag(n,'run',run>0);
      const v=Math.round(run*100);if(n._r!==v){n._r=v;n.style.setProperty('--run',v+'%');}
    }
    const t=S.tactics||{},ready=(t.reserve||[]).length,cards=Math.max(0,Math.min(3,1+(t.earned||0))-(t.draws||0))+(t.offer?1:0),o=el('nsAct-orders'),em=o.querySelector('em');
    const label=ready?'발령 '+ready:cards?'패 '+cards+'장':'없음';if(em._t!==label){em._t=label;em.textContent=label;o.setAttribute('aria-label','군령 지휘 · '+label);}
    flag(o,'hot',ready>0);flag(o,'idle',!ready&&!cards);if(o.hidden!==free)o.hidden=free;
    const h=el('nsHelp'),hm=h.querySelector('em');if(hm._t!==free){hm._t=free;hm.textContent=free?'켜짐':'꺼짐';h.setAttribute('aria-pressed',String(free));h.setAttribute('aria-label','등불 · 북 · 탕약 맡기기 '+(free?'켜짐':'꺼짐'));}flag(h,'lit',free);
    const r=Battle.riteStatus(),rn=el('nsRite'),rv=r.visible&&!free;if(rn.hidden===rv)rn.hidden=!rv;
    if(r.visible){const e=rn.querySelector('em'),v=r.ready?'사용':r.wait>0?Math.ceil(r.wait)+'초':'대기';if(e._t!==v){e._t=v;e.textContent=v;}rn.disabled=!r.ready;flag(rn,'hot',r.ready);}
  }
  function drums(b){
    const host=el('nsLanes'),open=drumsOpen();if(host.hidden===open)host.hidden=!open;
    if(!open)return;
    const wait=Math.max(0,(b.drumReady||0)-b.elapsed),focus=(b.focusUntil||0)>b.elapsed?b.focusLane:-1,raid=Battle.raidStatus();
    [0,1,2].forEach(i=>{
      const n=el('nsLane'+i);flag(n,'wait',wait>0&&focus!==i);flag(n,'focus',focus===i);flag(n,'raid',raid?.lane===i);
      const v=Math.round(100*(1-wait/8))+'%';if(n._v!==v){n._v=v;n.style.setProperty('--fill',v);}
    });
  }
  function purse(){
    const now=Math.floor(S.gold);
    // Coins still in the air are added when they land; spending shows at once.
    if(now<goldShown||performance.now()>goldHold)goldShown=now;
    text('nsGold',goldShown.toLocaleString('ko-KR'));
  }
  function rest(){
    const r=el('nsRest'),show=userPaused&&S.phase==='combat';if(r.hidden===show){r.hidden=!show;hudEl.classList.toggle('resting',show);}
    if(!show)return;
    const b=S.battle;text('nsRestInfo',Daybook.dayName(S.wave).replace(/날$/,'밤')+' · 남은 적 '+(Math.max(0,b.total-b.spawned)+living(b).length)+' · 성벽 '+Math.ceil(S.wall)+' / '+S.maxWall);
    text('nsSnd',S.meta.mute||S.meta.sound===false?'효과음 꺼짐':'효과음 켜짐');text('nsMus',S.meta.mute||S.meta.music===false?'음악 꺼짐':'음악 켜짐');
  }
  function sound(key){if(S.meta.mute)Sound.flip('mute');else Sound.flip(key);paint();if(typeof saveGame==='function')saveGame();}
  function intro(b){
    const n=el('nsIntro'),boss=S.wave%10===0||CampaignEnemies.leadBoss();
    if((b.elapsed||0)>.8||boss)return;
    const judge=S.wave%10===5,beats=(b.plan||[]).filter(p=>p.first).length;
    n.innerHTML='<b>'+Daybook.dayName(S.wave).replace(/날$/,'밤')+'</b><span>'+Battlefields.current().name+'</span><small>'+(judge?'심판의 밤 · '+Battle.tune.verdict+'초 안에 선봉장을 쓰러뜨리세요':beats+'차례 습격 · 주술귀 '+b.total+'마리 · '+[1,2].map(n=>[Arts.NAMES[n],(b.plan||[]).filter(p=>p.rank===n).length]).filter(r=>r[1]).map(r=>r[0]+' '+r[1]).join(' · '))+'</small>'+(Dosing.lack()>0?'<em>약첩 '+b.doses.hungry+'명분 모자람 · '+Dosing.toll(Dosing.lack())+'</em>':'');
    clearTimeout(introTimer);n.className='nsIntro';void n.offsetWidth;n.className='nsIntro show';
    introTimer=setTimeout(()=>{n.className='nsIntro';},2500);
  }
  function paint(){
    if(!on)return;
    const b=S.battle||{};
    setPhase(S.phase==='combat'?'fight':'after');
    // The scene before the night covers the field; the greeting waits until it is gone.
    if(S.phase==='combat'&&battle!==b&&!Ceremony.open()){battle=b;wallSeen=S.wall;goldShown=S.gold;intro(b);}
    layout();
    text('nsDay',Daybook.dayName(S.wave).replace(/날$/,'밤'));supply(b);
    text('nsSpeed',S.speed+'×');flag(el('nsSpeed'),'fast',S.speed===2);
    purse();wave(b);boss(b);gate(b);rest();
    flag(hudEl,'naming',CombatFX.naming());
    if(S.phase!=='combat')return;
    signal();charms();heroes();skills(b);drums(b);jars();
  }
  // Under the day's name: where the night is fought, or how much the short brew costs the line.
  function supply(b){
    const lack=S.phase==='combat'?Dosing.lack():0,rot=Dosing.spoiled(),weak=Battle.tired(),bad=lack>0||rot||weak;
    text('nsPlace',weak?'무거운 팔 · 공격력 −40% · '+Math.ceil(b.tiredUntil-b.elapsed)+'초':rot?'약기 끊김 '+Math.ceil(b.spoilUntil-b.elapsed)+'초':lack>0?'약기 부족 · 공격 속도 −'+Math.round(100*(1-Dosing.drag(lack).rate))+'%':Battlefields.current().name+' · '+(DayClimate.current()?.label||'맑음'));
    flag(el('nsPlace'),'short',bad);flag(hudEl,'short',bad);
  }
  function hud(){
    const next=wanted();
    if(next!==on)toggle(next);
    if(on)paint();
  }

  /* ── 전장에서 온 소식 ── */
  function coin(){
    if(!on)return;
    const now=Math.floor(S.gold);
    if(goldShown<now)goldShown=Math.min(now,goldShown+Math.max(1,Math.ceil((now-goldShown)/4)));
    text('nsGold',goldShown.toLocaleString('ko-KR'));kick(el('nsPurse'),'got',260);
  }
  // Called when coins leave a fallen foe, so the counter waits for them.
  function expect(){if(on)goldHold=performance.now()+1500;}
  function hideStreak(){clearTimeout(streakTimer);if(hudEl)el('nsStreak').className='nsStreak';}
  function streak(n){
    if(!on||n<3)return;
    const box=el('nsStreak');box.children[0].textContent=n;
    box.className='nsStreak';void box.offsetWidth;box.className='nsStreak show '+(n>=30?'t3':n>=15?'t2':n>=7?'t1':'t0');
    ember(box);clearTimeout(streakTimer);streakTimer=setTimeout(hideStreak,2300);
  }
  // While the surge lasts the count itself burns: one place on the screen says it, for as long as it is true.
  let hotUntil=0;
  function ember(box){const hot=performance.now()<hotUntil;box.classList.toggle('hot',hot);box.children[1].textContent=hot?'기세 · 공격 +30%':'연속 퇴치';}
  // 기세: seconds of harder shots that a run of kills has brought. The great shout is kept for the first nights, when it has to be
  // learned, and for the longest run. Shouted three times a night it was only noise over the leader's words.
  let surgeTimer=0;
  function surge(sec){
    if(typeof sfx==='function')sfx('streak',sec>5?2:sec>3?1:0);if(typeof haptic==='function')haptic('combo');
    if(!on)return;
    const last=sec*1000/(S.speed||1),n=el('nsSurge'),shout=sec>=7||S.wave<=3&&(S.battle?.surges||0)<=1;
    hotUntil=performance.now()+last;ember(el('nsStreak'));
    n.className='nsSurge';if(shout){void n.offsetWidth;n.className='nsSurge show';flag(hudEl,'surge',true);}
    clearTimeout(surgeTimer);surgeTimer=setTimeout(()=>{n.className='nsSurge';flag(hudEl,'surge',false);hotUntil=0;ember(el('nsStreak'));},last);
  }
  // A leader's name or the great shout is on the screen: a passing note would only be printed through it.
  const busy=()=>on&&(!!CombatFX.state().banner||!!hudEl?.classList.contains('surge'));
  return {hud,active:()=>on,busy,wanted,use,drum,rite,jar,help,surge,sound,coin,expect,streak,face,crop,head:HEAD,art,resize(){size='';if(on)paint();}};
})();

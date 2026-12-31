/* 폰 세로 화면의 낮 장면. 새벽 정찰은 약방 책상, 아침 날씨는 윷 던지는 앞마당, 저녁 야영은 해 질 녘 전장이 화면을 채운다.
   값과 판정은 prescription.js·weather.js·muster.js·core-loops.js가 정하고, 여기서는 그 명령을 부르고 보여 주기만 한다.
   예전 화면(#dayWorkbench)은 아래에 그대로 살아 있어 '장부' 단추로 언제든 펼쳐 볼 수 있다. */
const DayStage=(()=>{
  const TALL=1.3,KINDS=['intel','weather','camp'];
  const TRAIL=[['intel','정찰'],['weather','날씨'],['harvest','수확'],['camp','야영'],['night','방어']];
  let root=null,on='',ledger='',size='',drawnAt=0,lastMs=0,slamTimer=0,crackle=0;
  const el=id=>document.getElementById(id);
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const still=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const thrifty=()=>typeof CombatFX!=='undefined'&&CombatFX.thrifty();
  const svg=body=>Ink.svg(body);
  // A bank of cloud as old screens paint it: a flat foot and curled heads.
  const CLOUD='<path d="M4 17.5q-3-4.500 2-6.500 0-5 5.500-5.200Q14 1.500 19 2.500q4-1.500 6.500 2.300 5.500-.8 6.500 4.200 5.500 1.500 3.500 7-1.500 2.500-5 1.700-3.500 2-6.500.2-3.500 2-7 .2-3 1.700-6 0-4 1.200-7-.6z"';
  const cord=(d,c,w=1.6)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
  const CURL=cord('M9.500 14q-2.500-.5-1.800-2.800t3-1.400M17.500 12.500q-3-1-2-4t4.500-2M27 14q-3 0-3-2.800t3.500-2','#22140a',1.2);
  const flake=(x,y,r)=>cord('M'+(x-r)+' '+y+'h'+2*r+'M'+(x-r*.5)+' '+(y-r*.87)+'l'+r+' '+r*1.74+'M'+(x+r*.5)+' '+(y-r*.87)+'l'+-r+' '+r*1.74,'#fbf7ea',1.5);

  /* ── 그림: 일곱 날씨와 작은 표식 ── */
  const SKY={
    clear:svg('<circle cx="20" cy="14.500" r="10.500" fill="#d8452b"/>'+cord('M13 13.500a7.500 7.500 0 0 1 4.500-5.500','#f4a07c',2)+'<path d="M2 36.500q2-9 6.500-14.500 2.500-3 4.500.5 2.500 5 5 9 2.500-7.500 6-12.500 2.500-3 5 .5 5.500 8 9 17z" fill="#3f7a63"/>'+cord('M9.500 24.500q-1 5-4 9M26.500 22q1.500 6-1 11M29.500 25q2.500 4 3.500 8','#a9cbb0',1.4)+'<path d="M1.500 32q3.500-3.500 7 0 3.500-3 7 0 3.500-3.500 7 0 3.500-3 7 0 4-3.500 9 0l-.5 5.500H2z" fill="#f1e6cb" stroke-width="1.4"/>'),
    rain:svg(cord('M9 20l-3.500 9M15.500 20.500l-3.500 9M22 20.500l-3.500 9M28.500 20.500l-3.500 9M35 19.500l-3 8','#3f7fa8',1.9)+CLOUD+' fill="#8fa3b1"/>'+CURL+cord('M20 37.500q-.5-3 0-5.500','#22140a',2)+'<path d="M20 33.500q-6.500.5-8-4.500 6.500-.8 8 4.500zM20 32.500q1-5.500 8-5 -1 5.500-8 5z" fill="#6ea653" stroke-width="1.3"/>'),
    frost:svg('<path d="M8 36.500q3-3.500 6.500-7.500" fill="none" stroke-width="3"/><path d="M12 31.500Q5 24 8.500 14.500 14.500 5 34.500 3.500 36.500 22 27.500 29.500 20 35.500 12 31.500z" fill="#5f9a7c"/>'+cord('M12.500 31Q20 20 32 6.500M17.500 24q-4-3.500-4.500-9M22.500 18q-3-3-3-7.500M18.500 23q5 2.500 10 1M24 16.500q4 2 8.500.8','#dcebdc',1.5)+cord('M9 22q-.5-5 2.500-8.500M16 9q5-3 10-3.700M33.500 9q0 5-1.700 10M28 27q-3 3.500-7 4.200','#fbf7ea',2.5)+flake(15,18.500,2.7)+flake(26,11.500,2.500)+flake(24.500,24,2.700)),
    snow:svg('<path d="M18 37.500q1.500-6-2-10.500-2-4 2-8.500 2.500-4-.5-8.500l4.500-.8q3 5 .5 9.800-3 4-1.500 7.500 3.500 5 2.500 11z" fill="#9a5638"/>'+cord('M19 25q6-1 9.500-4.500M17.500 20q-5-.5-7-3','#22140a',2.2)+'<path d="M20.500 24.500q0-4 4-4.300 1.500-3 5-2 4-.8 5 2.300 3 .8 2 4z" fill="#3f7a63"/><path d="M2.500 20.500q0-3.500 3.500-3.800 1.500-3 5-2 3.500-.5 4.500 2.300 2.500.8 1.500 3.500z" fill="#3f7a63"/><path d="M8.500 11.500q0-3.500 4-4 2-3.500 6.500-2.800 4-1.500 6.500 1.800 4.500.5 4.500 5z" fill="#3f7a63"/>'+'<path d="M8 9.500q.5-4 5-4.500Q15 1.500 19 2q4.500-1.500 7 2 4.500 1 4.500 5.500-3-2-5 .2-2.500-2-5 0-3-2-5.500 0-3.500-2.200-7-.2zM2 18.500q.5-3 3.500-3.500 2-3 5.500-2 3.500-.5 5 2.500 2 .8 1.500 3-2.500-1.500-4.500.2-3-1.700-5 0-3-1.700-6-.2zM20 22.500q.5-3.500 4-4 2-3 5.500-2 4-.5 5.500 2.500 2.500 1 2.300 3.500-3-1.500-5 .2-3-1.700-5.500 0-3.500-2-6.800-.2zM5 37.500q5-4 11-3 7-2.500 12 .5 5-.5 8 2.500z" fill="#fbf7ea" stroke-width="1.3"/>'),
    drought:svg('<circle cx="21" cy="10.500" r="8.500" fill="#d8452b"/>'+cord('M15.500 9.500a6 6 0 0 1 3.500-4','#f4a07c',1.9)+'<path d="M2 24q18-3.500 36 0v13q-18 1-36 0z" fill="#c79257"/>'+cord('M11 23l2.500 5-5 3.500 1.500 5.500M13.500 28l7.500 1.500 4-6.500M21 29.500l2.500 7.500M32 23.500l-2 5.500 6 3.500M30 29l-7 2.500','#4a2814',1.5)+cord('M6.500 23.500q.5-6 3-8.500 2.500 0 3 3.500','#22140a',1.7)+'<path d="M9 15.500q-4-1.500-5.500 2.500 4 1.500 5.500-2.500z" fill="#a98a4a" stroke-width="1.2"/>'),
    flood:svg('<path d="M10.500 19h19v9h-19z" fill="#e8d9b2"/><path d="M17.500 20.500h5V28h-5z" fill="#6d4526" stroke-width="1.2"/><path d="M3 20.500q3-2.500 5-7.500 1-4.500 6-5h12q5 .5 6 5 2 5 5 7.500-3.500 1.500-6.500-.3-3.500 2-7 .2-3.500 1.800-7 0-3.500 1.800-7-.2-3 1.800-6.500.3z" fill="#c09a56"/>'+cord('M9.500 17.500q1-4 3.500-6M16 18q.3-4 1.300-7M24 18q-.3-4-1.300-7M30.500 17.500q-1-4-3.500-6','#7b5a2e',1.3)+cord('M12 8h16','#7b5a2e',2.400)+'<path d="M1.500 26.500q3.500-5.500 8-1.500 1 1.500-.5 3 4-6 9.500-2 1 1.500-.5 3 4-6 9.500-2 1 1.500-.5 3 4.500-6.500 11.500-2.500V38h-37z" fill="#3d7396"/>'+cord('M3 33.500q4-4 8.500 0 4-4 8.500 0 4-4 8.500 0 4-4 8.500 0','#cfe0dc',1.8)),
    bumper:svg(cord('M19 37q-1.500-14-9-20.500-3.500-2-6 1.500M20 37q-1.500-16-3.500-24-1-5-5-6M21 37q.5-15 4-23.500 1.500-4.500 5-5.500M22 37q2-12 8.500-18 3.500-2.500 6 .5','#a8792c',1.9)+'<g fill="#e0ab3c" stroke-width="1.1">'+[[8,16,-70],[4.8,17.500,-20],[3.8,21.500,0],[4.500,25.200,14],[15.500,9.500,-28],[12.500,6.500,-60],[8.800,6.800,-110],[6.800,10,10],[26.800,10.500,30],[29.800,7.500,62],[33.500,8,110],[35.300,11.300,-12],[32.500,17.300,70],[35.700,19,20],[36.500,22.800,0],[35.600,26.500,-14]].map(v=>'<ellipse cx="'+v[0]+'" cy="'+v[1]+'" rx="1.900" ry="2.900" transform="rotate('+v[2]+' '+v[0]+' '+v[1]+')"/>').join('')+'</g><path d="M14.500 27.500q6 2 12 0l.5 4.500q-6.500 2-13 0z" fill="#9c3b26"/>'+cord('M16 34l-2.500 4.500M20.500 34.500v4.500M25 34l2.500 4.500','#a8792c',2))
  };
  const MARK={
    harvest:svg('<path d="M10 17a10 11 0 0 1 20 0" fill="none" stroke-width="4.4"/><path d="M10 17a10 11 0 0 1 20 0" fill="none" stroke="#b77a3c" stroke-width="2"/><path d="M11 17c0-6 4-8 7-7M19 16c0-6 4-9 8-8 1 4-1 8-4 9" fill="#6cb04c"/><path d="M4.5 17h31L32 35H8z" fill="#d79c55"/><path d="M6 23h28M7 29h26M14 17l1.5 18M20 17v18M26 17l-1.5 18" fill="none" stroke="#8a5526" stroke-width="1.5"/>'),
    foe:svg('<path d="M20 3c7.5 4.5 12.5 10.5 12.5 19 0 7-4 9.5-4 14-3 .5-4-2-6-2s-3 2.5-5 2-3-2.5-5.5-1.5c0-4.5-4.5-6-4.5-12.5 0-4 2-6.5 3-9.5 2 1 3 2 4 4 1.5-5 2-9 5.5-13.5z" fill="#7f6cc4"/><path d="M12.5 21l5.5 2.5M27.5 21L22 23.5" stroke-width="2.2"/><circle cx="16" cy="25.5" r="1.9" fill="#ffe27a" stroke="none"/><circle cx="24" cy="25.5" r="1.9" fill="#ffe27a" stroke="none"/>'),
    trade:svg('<circle cx="20" cy="20" r="15" fill="#e9b64e"/><circle cx="20" cy="20" r="11.5" fill="none" stroke="#a9722a" stroke-width="1.5"/><path d="M15.5 15.5h9v9h-9z" fill="#5a3812"/><path d="M9.5 15a12 12 0 0 1 6-6" fill="none" stroke="#fff3c4" stroke-width="2.2"/>')
  };
  // 야영 단추 그림. 수리와 군령은 밤 지휘대 그림을 같이 쓴다.
  const TILE={
    dose:svg('<path d="M9 33.5h22l3 4H6z" fill="#4a3a30"/><path d="M12 33c-3-5 1-6 1-10 3 1 3 4 3 5 2-2 2-6 5-8 0 4 4 5 3 9 2-1 2-3 2-4 3 3 3 6 1 8z" fill="#ff9a35"/><path d="M29 16l7-3 .8 4-6.3 4z" fill="#6d3a24"/><ellipse cx="19.5" cy="18" rx="12" ry="10" fill="#8a4c2d"/><path d="M10.5 17a9 8 0 0 1 4-6" fill="none" stroke="#e0a071" stroke-width="2.2"/><path d="M9 12.5Q19.5 3.5 30 12.5l1 2.5Q19.5 8 8 15z" fill="#fbf0d6"/><path d="M8.8 13.5Q19.5 6.5 30.2 13.5" fill="none" stroke="#c23a22" stroke-width="1.8"/>'),
    levy:NightStage.art.rush,wall:NightStage.art.repair,market:RelicArt.svg('market'),orders:NightStage.art.orders,
    hire:svg('<path d="M6 38q1-12 14-12t14 12z" fill="#3f6f8f"/><path d="M15 27l5 6 5-6" fill="#f4e8cc"/><circle cx="20" cy="19" r="7.5" fill="#f0c69a"/><path d="M4 16.5q16-5.5 32 0-1.5 2.8-16 2.8T4 16.5z" fill="#2c2a30"/><path d="M12.5 15.2L14 4.5q6-2 12 0l1.5 10.7q-7.5-2-15 0z" fill="#3b3942"/><path d="M13.5 12q6.5-1.8 13 0" fill="none" stroke="#c9a24f" stroke-width="1.7"/><path d="M16 23q4 3.5 8 0" fill="none" stroke-width="1.5"/><circle cx="32" cy="31" r="6" fill="#e9b64e"/><path d="M29.8 28.8h4.4v4.4h-4.4z" fill="#5a3812" stroke="none"/>'),
    map:svg('<path d="M4 9l10-4 12 4 10-4v27l-10 4-12-4-10 4z" fill="#f3e2b4"/><path d="M14 5v27M26 9v27" fill="none" stroke="#a8804a" stroke-width="1.4"/><path d="M7 27l5-10 4 6 3-4 5 9z" fill="#5f9270" stroke-width="1.3"/><path d="M8 32q7-4 11-1t7-6 5-8" fill="none" stroke="#c8402e" stroke-width="2.4" stroke-dasharray="3 3.4"/><path d="M31.5 17V8.5l5 2.2-5 2.6" fill="#c8402e" stroke-width="1.3"/>'),
    trip:svg('<path d="M7 37L32 5" fill="none" stroke-width="5"/><path d="M7 37L32 5" fill="none" stroke="#b98a4e" stroke-width="2.6"/><path d="M11 14q9-6 18 0 7 9-1 18-8 5-16 0-8-9-1-18z" fill="#3f719c"/><path d="M12 15.5q8 5 16 0M10 24q10 6 20 0" fill="none" stroke="#a5cbe6" stroke-width="1.7"/><path d="M15 12q2-7 9-5.5 0 5-6 6.5z" fill="#6ea0c8"/>'),
    books:svg('<path d="M4 28.5h31V36H4z" fill="#a3402c"/><path d="M7 20.5h29v8H7z" fill="#2f6a5a"/><path d="M4 12.5h29v8H4z" fill="#c08a3a"/><path d="M9 12.5v8M12 20.5v8M9 28.5V36" fill="none" stroke="#fff3cf" stroke-width="1.8"/><path d="M15 4l15 2.2-2.4 6.3H12.4z" fill="#fbf0d6"/><path d="M17 7.4l8.4 1.2M16 9.8l7 1" fill="none" stroke-width="1.2"/>'),
    study:svg('<path d="M5 7h22v29H5z" fill="#fbf0d6"/><path d="M10.500 12v19M16 12v13M21.500 12v9" fill="none" stroke="#a8804a" stroke-width="1.7"/><path d="M35 3l3 2.200L24.500 26 20.500 23z" fill="#c08a4a"/><path d="M20.500 23l4 3q-1 5.500-7.500 7.500.500-7 3.500-10.500z" fill="#22140a"/>'),
    menu:svg('<path d="M5 13L20 4l15 9v3H5z" fill="#4c5f60"/><path d="M8 16h24v20H8z" fill="#c99252"/><path d="M8 22.5h24M8 29h24M16 16v20M24 16v20" stroke="#4a2a12" stroke-width="1.5"/><g fill="#5a3416" stroke="none"><circle cx="12" cy="19.3" r="1.3"/><circle cx="20" cy="19.3" r="1.3"/><circle cx="28" cy="19.3" r="1.3"/><circle cx="12" cy="25.8" r="1.3"/><circle cx="20" cy="25.8" r="1.3"/><circle cx="28" cy="25.8" r="1.3"/><circle cx="12" cy="32.5" r="1.3"/><circle cx="20" cy="32.5" r="1.3"/><circle cx="28" cy="32.5" r="1.3"/></g>')
  };

  /* ── 뼈대 ── */
  function mount(){
    if(root)return true;
    const shell=document.querySelector('.shell');if(!shell?.append)return false;
    root=document.createElement('section');root.id='dayStage';root.setAttribute('aria-label','하루 일과');
    root.innerHTML='<div class="dsBack" aria-hidden="true"><i class="dsSky"></i><i class="dsSky2"></i><i class="dsSun"></i><i class="dsCloud c1"></i><i class="dsCloud c2"></i><i class="dsHills" id="dsHills"></i><i class="dsCloud c3"></i><i class="dsCloud c4"></i></div><canvas id="dsCanvas" aria-hidden="true"></canvas><canvas id="dsDesk" aria-hidden="true"></canvas>'+
      '<div class="nsTop dsTop"><button type="button" class="nsBtn" onclick="togglePause()" aria-label="일시정지"><i></i><i></i></button><div class="nsTitle"><b id="dsDay"></b><small id="dsPlace"></small></div><button type="button" class="nsPurse" id="dsPurse" onclick="Unlocks.door(\'market\')" aria-label="보유 엽전과 약재 장터"><i class="nsCoin"></i><b id="dsGold"></b></button></div>'+
      '<div class="dsPath"><ol class="dsTrail" id="dsTrail" aria-label="하루의 순서"></ol><button type="button" class="dsBook" onclick="DayStage.ledger(true)">장부</button></div>'+
      '<div class="dsMain" id="dsMain"></div><div class="dsCoach" id="dsCoach" hidden></div>'+
      '<div class="dsBench" id="dsBench" hidden></div>'+
      '<div class="dsDeck" id="dsDeck"><div class="dsMight" id="dsMight" hidden><div class="dsTug"><p><b id="dsOurs"></b><strong id="dsMood"></strong><b class="foe" id="dsFoe"></b></p><span><i id="dsRope"></i></span><small id="dsChance"></small></div><button type="button" id="dsHand" onclick="DayStage.hand()"><b></b><small></small></button></div><div class="dsSlot"><div class="dsRow" id="dsRow"></div><div class="dsSide" id="dsSide"></div></div><div class="dsGoRow"><button type="button" class="dsSkip" id="dsSkip" onclick="DayStage.aside()" hidden></button><button type="button" class="dsGo" id="dsGo" onclick="DayStage.press()"><b id="dsGoLabel"></b><small id="dsGoNote" hidden></small></button></div></div>'+
      '<div class="nsRest" id="dsOpen" onclick="if(event.target===this)DawnDesk.read(\'\')" hidden><article class="dsSheet" id="dsSheet"></article></div>'+
      '<div class="nsRest" id="dsRest" hidden><div class="nsRestCard"><h2>잠시 멈춤</h2><p id="dsRestInfo"></p><button type="button" class="nsGo" onclick="togglePause()">계속하기</button><div class="nsRestRow"><button type="button" onclick="openPanel(\'settings\')">설정</button><button type="button" onclick="openPanel(\'help\')">도움말</button></div>'+SaveRoom.rest()+'</div></div>';
    const back=document.createElement('button');back.type='button';back.id='dsReturn';back.innerHTML='<i>‹</i> 그림 화면';back.setAttribute('onclick','DayStage.ledger(false)');
    shell.append(root,back);
    el('dsHills').style.backgroundImage='url('+HarvestStage.pictures[0]+')';
    YutScene.mount(el('dsCanvas'),slam);DeskScene.mount(el('dsDesk'));
    el('dsCanvas').addEventListener('click',()=>{if(on==='weather'&&!paused()&&(!S.day.sky?.tier||YutScene.busy()))press();});
    grabbing(el('battle'));
    return true;
  }
  const able=()=>typeof S!=='undefined'&&S?.phase==='prep'&&KINDS.includes(S.day?.stage)&&typeof MobilePlay!=='undefined'&&MobilePlay.compact()&&!!window.CanvasRenderingContext2D&&window.innerHeight>=window.innerWidth*TALL;
  const page=()=>S.wave+S.day.stage;
  function wanted(){return able()&&ledger!==page()?S.day.stage:'';}
  function toggle(next){
    if(next&&!mount())return;
    const was=on;on=next;size='';
    if(on){document.body.dataset.daystage=on;root.dataset.kind=on;el('dsMain').className='dsMain';el('dsMain').style.transform='';if(on==='weather')YutScene.reset();
      if(on!=='camp'){el('dsBench').hidden=el('dsMight').hidden=true;flag(root,'picking',false);flag(root,'busy',false);}
      if(on!=='intel'){DawnDesk.close();DeskScene.rest();if(was==='intel'&&on==='weather')DawnDesk.seal(root);}
    }
    else delete document.body.dataset.daystage;
    if(on!==was&&typeof MobilePlay!=='undefined')MobilePlay.relayout();
  }
  // The ledger is the old page for the same part of the day; it closes itself when the day moves on.
  function openLedger(open){
    ledger=open?page():'';if(typeof sfx==='function')sfx('paper');
    hud();if(typeof Pager!=='undefined')Pager.update(true);
  }

  /* ── 값 옮겨 적기 ── */
  function text(id,v){const n=el(id);v=String(v);if(n._t!==v){n._t=v;n.textContent=v;return true;}return false;}
  function flag(node,name,value){value=!!value;const k='_f'+name;if(node&&node[k]!==value){node[k]=value;node.classList.toggle(name,value);}}
  function text2(n,v){if(n._t!==v){n._t=v;n.textContent=v;}}
  function kick(node,name,ms){
    if(!node?.classList)return;node.classList.remove(name);void node.offsetWidth;node.classList.add(name);
    clearTimeout(node['_k'+name]);node['_k'+name]=setTimeout(()=>node.classList.remove(name),ms);
  }
  function goNote(v){text('dsGoNote',v);const n=el('dsGoNote');if(n.hidden===!!v)n.hidden=!v;}
  function trail(){
    const now=TRAIL.findIndex(t=>t[0]===on);
    setHTML('dsTrail',TRAIL.map(([id,n],i)=>'<li class="'+(i<now?'done':i===now?'now':'')+'"'+(i===now?' aria-current="step"':'')+'><i></i><span>'+n+'</span></li>').join(''));
  }
  function coach(){
    const box=el('dsCoach'),show=on!=='intel'&&FirstDay.visible()&&!(on==='weather'&&S.day.sky?.tier);
    if(box.hidden===show)box.hidden=!show;
    flag(root,'coached',show);
    if(show)setHTML('dsCoach',advice());
  }
  const advice=()=>'<span class="dsGuide" style="'+NightStage.face('healer',.62,56,56)+'"></span><p>'+FirstDay.step().todo+'</p><button type="button" onclick="FirstDay.dismiss();DayStage.hud()" aria-label="길잡이 끄기">×</button>';
  // A second, quieter way forward beside the gold button.
  let other=null;
  function skip(label,act){const b=el('dsSkip');other=act;if(b.hidden===!!label)b.hidden=!label;if(label)text('dsSkip',label);}
  function rest(){
    const r=el('dsRest');if(r.hidden===userPaused)r.hidden=!userPaused;
    if(userPaused)text('dsRestInfo',Daybook.dayName(S.wave)+' '+Daybook.hours[on]+' · '+Daybook.labels[on]);
  }
  const pct=n=>(n>0&&n<1?n.toFixed(1):Math.round(n))+'%';

  const tile=(id,name,note,act,o={})=>'<button type="button" class="nsAct dsT-'+id+(o.hot?' hot':'')+(o.idle?' idle':'')+(o.poor?' poor':'')+(o.short?' short':'')+'" onclick="'+act+'" aria-label="'+(o.full||name)+' '+note+(o.cost?'냥':'')+'"><span class="nsArt">'+TILE[o.art||id]+'</span><b>'+name+'</b><small>'+(o.cost?'<i class="nsCoin"></i>':'')+'<em>'+note+'</em></small></button>';

  /* ── 정찰: 동트는 창가의 서안. 서찰과 카드는 dawn-desk.js, 배경은 desk-scene.js가 맡는다 ── */
  function doors(){
    const list=[],cue=CampaignAtlas.cue(),trip=Journey.options().find(o=>o.on);
    list.push(tile('map','지도',cue?cue.kind==='go'?'출정 가능':cue.kind==='wait'?'내일 출정':cue.text.replace(' ›',''):'순행',"openPanel('atlas')",{hot:cue&&cue.kind!=='wait',full:'순행 지도'}));
    if(trip)list.push(tile('trip','장정',trip.name,"DawnDesk.read('journey')",{hot:trip.id==='home',full:'사흘 장정 고르기'}));
    // The library, the study book and the formula index live in the menu's study shelf, not on the morning desk.
    list.push(tile('menu','운영','모두 보기',"openPanel('operations')",{full:'약방 운영'}));
    return '<div class="dsTiles">'+list.join('')+'</div>';
  }
  function intel(){
    const first=FirstDay.visible(),alert=Battle.status();
    root.dataset.sky='dawn';root.dataset.step='';text('dsPlace',Battlefields.current().name+' · 오늘의 전갈');
    const v=DawnDesk.paint(el('dsMain'),first?'<div class="dsCoach">'+advice()+'</div>':alert.label==='잠행 첩보'?'<div class="dsRibbon boss"><i>探</i><div><b>'+alert.label+'</b><small>'+alert.detail+'</small></div></div>':'');
    setHTML('dsRow',first&&S.wave===1?'':doors());setHTML('dsSide',DawnDesk.manual()?'<p class="dsHint">문헌의 증후를 각색한 가상 사례입니다. 점수는 주술귀 전투용입니다.</p>':'');
    const [label,note]=DawnDesk.gold(v);text('dsGoLabel',label);goNote(note);flag(el('dsGo'),'calm',false);
    const go=!v.asked&&!v.chosen&&CampaignAtlas.cue()?.kind==='go';skip(go?'출정':'',()=>openPanel('atlas'));
  }

  /* ── 날씨: 윷 던지는 앞마당 ── */
  function weather(){
    const s=Weather.initDay();YutScene.sync(s);
    const done=!!s.tier&&YutScene.revealed(),tier=done?Weather.tiers.find(t=>t.id===s.tier):null,first=S.wave===1;
    root.dataset.sky=done?s.weather:'morning';root.dataset.step=done?'done':s.tier?'roll':'ask';
    text('dsPlace',S.day.formula?'오늘 처방 · '+S.day.formula.base:'날씨 윷');
    if(done)setHTML('dsMain','<div class="dsWord"><i class="dsBurst"></i><span class="dsEmblem">'+SKY[s.weather]+'</span><b>'+Weather.specs[s.weather].name+'</b><em>'+tier.name+'</em></div><p class="dsNote">'+Weather.specs[s.weather].note+'</p>'+Plans.chip('h'));
    else setHTML('dsMain','<div class="dsAsk"><b>오늘 하늘은?</b><span>'+(Plans.note('w')?Plans.note('w'):first?'첫날은 하늘이 돕습니다. 좋은 끗만 나옵니다.':'윷가락 넷이 오늘 날씨를 정합니다.')+'</span></div>');
    if(done){
      const w=DayClimate.preview(s.weather),chip=(key,name,value,good)=>{
        const n=Math.round((value-1)*100),kind=!n?'even':(n>0)===good?'up':'down';
        return '<li class="'+kind+'"><span>'+MARK[key]+'</span><div><small>'+name+'</small><b>'+(n>0?'+':n<0?'−':'')+Math.abs(n)+'%</b></div></li>';
      };
      setHTML('dsRow','<ol class="dsChips">'+chip('harvest','수확량',w.harvest,true)+chip('foe','적 걸음',w.enemy,false)+chip('trade','약재값',w.trade,false)+'</ol>');
      const o=Weather.rethrowOdds(s.tier);
      if(Weather.canRethrow(s)&&o.up>0){
        setHTML('dsSide','<button type="button" class="dsAgain" onclick="DayStage.again()"><b>다시 던지기</b><span class="dsOddsBar"><i class="up" style="width:'+o.up+'%"></i><i class="same" style="width:'+o.same+'%"></i><i class="down" style="width:'+o.down+'%"></i></span><small><em class="up">좋아짐 '+pct(o.up)+'</em><em>그대로 '+pct(o.same)+'</em><em class="down">나빠짐 '+pct(o.down)+'</em></small></button>');
      }else setHTML('dsSide',s.throws>1||!o.up?'<p class="dsHint">'+(o.up>0?'다시 던진 결과로 정해졌습니다':'이보다 좋은 하늘은 없습니다')+'</p>':'');
    }else{
      const odds=Weather.oddsToday();
      setHTML('dsRow','<ol class="dsOdds" aria-label="끗마다 나올 확률">'+Weather.tiers.map(t=>'<li data-rank="'+t.rank+'" class="'+(odds[t.id]?'':'off')+(t.weathers.length>1?' two':'')+'"><b>'+t.name+'</b><span>'+t.weathers.map(id=>SKY[id]).join('')+'</span><small>'+t.weathers.map(id=>Weather.specs[id].name).join('·')+'</small><em>'+(odds[t.id]?pct(odds[t.id]):'–')+'</em></li>').join('')+'</ol>');
      setHTML('dsSide','<p class="dsHint">평평한 배 하나 도 · 둘 개 · 셋 걸 · 넷 윷 · 없으면 모</p>');
    }
    text('dsGoLabel',done?'밭으로 가기':s.tier?'바로 보기':'윷 던지기');goNote('');
    flag(el('dsGo'),'calm',!!s.tier&&!done);skip('');
  }
  /* ── 야영: 해 질 녘 전장. 그림은 battle.js와 camp-scene.js가 그리고 여기는 카드와 단추만 얹는다 ── */
  let levy={m:null,from:0,n:0};
  // The harvest screen has already shown the first two; anyone paid for after that turns over here.
  function deal(m){
    if(!m)return -1;
    if(levy.m!==m)levy={m,from:m.draws.length,n:m.draws.length};
    if(m.draws.length>levy.n){
      levy.from=levy.n;levy.n=m.draws.length;
      m.draws.slice(levy.from).forEach((d,i)=>{
        setTimeout(()=>{if(on==='camp'&&typeof sfx==='function')sfx('paper');},90+i*430);
        setTimeout(()=>{if(on!=='camp')return;if(typeof sfx==='function')sfx({legend:'fever',elite:'relic'}[d.tier]||'recruit');if(typeof haptic==='function')haptic(d.tier==='common'?'match':'success');},330+i*430);
      });
    }
    return levy.from;
  }
  function cards(m){
    const from=deal(m);if(from<0)return '';
    return '<div class="dsLevy"><p><b>저녁 징집</b> 운수 '+m.score+'/10'+(m.merged?' · <em>합치기 '+m.merged+'번</em>':'')+leavers(m)+'</p><ol class="dsCards" data-n="'+m.draws.length+'">'+m.draws.map((d,i)=>{
      const t=Muster.TIERS[d.tier];
      return '<li class="'+d.tier+(i>=from?' deal':'')+'" style="--i:'+Math.max(0,i-from)+'"><div><span class="bk" aria-hidden="true">徵</span><span class="ft"><i style="'+NightStage.face(d.type,.5,60,50)+'"></i><small>'+t.name+(d.refund?'':' '+'★'.repeat(t.star))+'</small><b>'+(d.refund?'+'+d.refund+'냥':Roster.heroes[d.type].name.split(' ').pop())+'</b></span></div></li>';
    }).join('')+'</ol></div>';
  }
  function leavers(m){const gone=m.draws.filter(d=>d.left);return gone.length?' · 귀향 '+gone.length+'명 +'+gone.reduce((a,d)=>a+d.left.pay,0)+'냥':'';}
  const line=()=>S.units.filter(u=>u.slot>=0&&u.slot<9&&u.hp>0).length;
  function tiles(){
    const list=[],add=(...a)=>list.push(tile(...a));
    const p=Dosing.plan(),n=line(),lack=p.want-p.have,able=n-lack,shop=lack>0&&p.list.length&&!p.aid&&Unlocks.open('market');
    if(shop)add('dose','약 '+able+'/'+n,p.cost,'Dosing.buy()',{cost:1,short:1,poor:S.gold<p.cost,full:'약첩 '+able+'명분, 모자란 약재 사기'});
    else if(Unlocks.open('market')){
      const lot=Economy.spare();
      add('market','팔기',lot.count?'+'+lot.sum:'장터',lot.count?'DayStage.vend()':"openPanel('market')",{cost:lot.count,hot:lot.count,full:lot.count?'남는 약재 '+lot.count+'개 직접 팔기, 수수료 없음':'약재 장터'});
    }
    else add('dose','약첩',able+'/'+n+'명',"openPanel('brew')",{short:lack>0,full:'오늘 밤 약첩'});
    const more=Muster.canExtra(),price=Muster.extraCost();
    add('levy','징집',more?price:'마침','DayStage.levy()',{cost:more,idle:!more,poor:more&&S.gold<price,full:'한 번 더 징집'});
    if(Unlocks.open('heroes'))add('hire','고용',(S.recruitOffers||[]).length?(S.recruitOffers||[]).length+'명 옴':'빈 명단',"openPanel('heroes')",{full:'상인에게 영웅 고용'});
    const hurt=S.wall<S.maxWall,build=typeof Masonry!=='undefined'&&Masonry.available();
    if(hurt||!build)add('wall','성벽',hurt?Purse.repairCost():'온전','DayStage.mend()',{cost:hurt,idle:!hurt,poor:hurt&&S.gold<Purse.repairCost(),full:hurt?'성벽 수리':'성벽'});
    else add('wall','성벽','쌓기',"openPanel('masonry')",{hot:!S.day.masonry,full:'성벽 쌓기'});
    const k=S.tactics||{},ready=(k.reserve||[]).length,left=Math.max(0,Math.min(3,1+(k.earned||0))-(k.draws||0))+(k.offer?1:0);
    add('orders','군령',left?'패 '+left+'장':ready?'준비 '+ready:'없음',"openPanel('orders')",{hot:left>0,idle:!left&&!ready});
    add('menu','운영','모두 보기',"openPanel('operations')",{full:'약방 운영'});
    return '<div class="dsTiles">'+list.join('')+'</div>';
  }
  function chosen(){
    const u=Number.isInteger(S.rosterSelected)?S.units.find(x=>x.slot===S.rosterSelected):null;if(!u)return '';
    const h=Roster.heroes[u.type],k=Roster.skills[u.type],rested=u.slot>=9;
    return '<div class="dsPick"><span class="dsGuide" style="'+NightStage.face(u.type,.66,62,62)+'"></span><div><b>'+Annals.name(u)+' <em>'+'★'.repeat(u.star)+(u.contractEnd?' 용병':'')+'</em></b><small>'+h.name+' · '+k.name+'</small><strong>'+(rested?'세울 자리를 누르세요':'옮길 자리를 누르세요')+'</strong></div><button type="button" onclick="Roster.inspect('+u.uid+')">능력치</button>'+
      (rested?'<button type="button" onclick="Roster.slot('+u.slot+')">취소</button>':'<button type="button" onclick="DayStage.rest()">쉬게</button>')+'</div>';
  }
  function bench(){
    const box=el('dsBench'),list=S.units.filter(u=>u.slot>=9).sort((a,b)=>a.slot-b.slot);
    if(box.hidden===!!list.length)box.hidden=!list.length;
    const pair=u=>!u.contractEnd&&u.star<3&&Captain.kin(u)>0;
    setHTML('dsBench',list.length?'<small>대기</small>'+list.map(u=>'<button type="button" class="'+(S.rosterSelected===u.slot?'on':'')+(pair(u)?' pair':'')+'" onclick="Roster.slot('+u.slot+')" aria-label="대기석 '+Roster.heroes[u.type].name+' '+u.star+'성'+(pair(u)?' · 한 명 더 오면 합치기':'')+'" style="'+NightStage.face(u.type,.42,40,40)+'"><em>'+'★'.repeat(u.star)+'</em></button>').join('')+(Captain.held()?'<button type="button" class="auto" onclick="DayStage.line()" aria-label="자동 배치로 되돌리기">자동</button>':''):'');
  }
  /* 줄다리기: 우리 힘과 오늘 밤 주술귀의 힘. 줄이 넘어간 만큼이 오늘 밤 승산이다. */
  const MOODS=[[.9,'든든함','safe'],[.7,'버틸 만함','good'],[.5,'위태로움','close'],[0,'풍전등화','risk']];
  let ours={day:null,at:0,to:0,odds:.5};
  function might(){
    const now=Captain.might(),them=Captain.foe(),p=Captain.odds(now,them),mood=MOODS.find(m=>p>=m[0]);
    if(ours.day!==S.day)ours={day:S.day,at:now,to:now};
    ours.to=now;ours.odds=p;const plan=Dosing.plan(),lack=plan.want-plan.have;
    text('dsFoe',them.toLocaleString('ko-KR'));text('dsMood',mood[1]);
    text('dsChance',lack>0?'승산 '+Math.round(p*100)+'% · 약 '+lack+'명분 모자라 온 진영이 느려짐':'오늘 밤 승산 '+Math.round(p*100)+'%');
    const box=el('dsMight');if(box._m!==mood[2]){box._m=mood[2];box.dataset.mood=mood[2];}
    const rope=(p*100).toFixed(1)+'%',n=el('dsRope');if(n._w!==rope){n._w=rope;n.style.width=rope;}
    if(still()||thrifty())ours.at=now;
    text('dsOurs',Math.round(ours.at).toLocaleString('ko-KR'));
  }
  // The number runs up to its new value instead of jumping there.
  function climb(dt){
    if(ours.at===ours.to||ours.day!==S.day)return;
    const gap=ours.to-ours.at;ours.at=Math.abs(gap)<1?ours.to:ours.at+gap*Math.min(1,dt*9)+Math.sign(gap)*.5;
    if((ours.to-ours.at)*gap<0)ours.at=ours.to;
    text('dsOurs',Math.round(ours.at).toLocaleString('ko-KR'));
  }
  const handy=()=>!!S.meta.campHand;
  function hand(){if(handy())delete S.meta.campHand;else S.meta.campHand=true;if(typeof sfx==='function')sfx('paper');hud();saveGame();}
  function redo(){Captain.arrange();if(typeof sfx==='function')sfx('move');refresh();saveGame();}

  /* 알아서 채비: 한 일이 하늘에 하나씩 찍히고 힘이 오른다 */
  const FEAT={sell:['market','약재 팔기'],town:['map','고을 심부름'],mason:['wall','성벽 쌓기'],hire:['hire','고용'],fusion:['hire','합치기'],herbs:['dose','약재'],wall:['wall','성벽 수리'],build:['menu','시설 증축']};
  let feats={day:null,list:[],gain:0,done:false,draws:0};
  function feat(got,done){
    if(on!=='camp')return;
    if(feats.day!==S.day||feats.done)feats={day:S.day,list:[],gain:0,done:false,draws:S.day.muster?.draws.length||0};
    if(got){
      const last=feats.list.find(f=>f.kind===got.kind);if(last)last.n++;else feats.list.push({kind:got.kind,n:1});
      feats.gain+=got.gain;
      if(typeof sfx==='function')sfx(got.kind==='fusion'?'streak':got.kind==='build'?'match':'recruit',Math.min(7,got.times));
      if(typeof haptic==='function')haptic(got.kind==='fusion'?'combo':'match');
    }
    if(done){
      for(const [kind,n] of Object.entries(done.tally)){const f=feats.list.find(o=>o.kind===kind);if(f)f.n=n;else feats.list.push({kind,n});}
      feats.gain=done.gain;feats.done=true;
      if(typeof sfx==='function')sfx('fusion');if(typeof haptic==='function')haptic('success');
    }
    hud();if(got?.gain>0||done)kick(el('dsMight'),'up',420);
  }
  function deeds(){
    return '<div class="dsFeats'+(feats.done?' done':'')+'"><b>'+(feats.done?'채비 끝':'채비하는 중')+'</b><ol>'+feats.list.map(f=>'<li class="'+f.kind+'"><span>'+TILE[FEAT[f.kind][0]]+'</span>'+FEAT[f.kind][1]+(f.n>1?' <em>×'+f.n+'</em>':'')+'</li>').join('')+'</ol>'+(feats.done&&feats.gain>Captain.might()*.02?'<strong>전투력 +'+feats.gain.toLocaleString('ko-KR')+'</strong>':'')+(feats.done&&S.day.agency?.fee?'<small>맡긴 수수료 '+S.day.agency.fee+'냥 · 직접 하면 0냥</small>':'')+'</div>';
  }
  function camp(){
    const s=Battle.status(),nudge=MobilePlay.campNudge(),boss=/보스|결전/.test(s.label);
    root.dataset.sky='dusk';root.dataset.step='';
    text('dsPlace',Battlefields.current().name+' · '+(DayClimate.current()?.label||'맑음'));
    // The deeds hang in the sky until another card is drawn.
    const busy=feats.day===S.day&&feats.list.length>0&&feats.draws===(S.day.muster?.draws.length||0);flag(root,'busy',busy);
    setHTML('dsMain',busy?deeds():'<div class="dsRibbon'+(boss?' boss':'')+'"><i>'+(boss?'鬼':/심판/.test(s.label)?'判':'夜')+'</i><div><b>'+s.label+'</b><small>'+s.detail+'</small></div></div>'+(Plans.chip('n')||Plans.chip('c'))+cards(S.day.muster));
    const pick=chosen(),open=handy();flag(root,'picking',!!pick);
    el('dsMight').hidden=!!pick&&!open;might();
    const wall=Unlocks.open('masonry')&&Masonry.available()&&!S.day.masonry;
    const h=el('dsHand'),shop=Unlocks.open('market'),fee=!Captain.running()&&nudge?Agency.quote():0;text2(h.children[0],open?'접기':'직접');text2(h.children[1],open?'맡길게요':shop?'수수료 0':wall?'성벽 쌓기':'꾸미기');h.setAttribute('aria-expanded',String(open));flag(h,'hot',wall&&!open);
    setHTML('dsRow',pick||(open?tiles():''));setHTML('dsSide','');bench();
    const run=Captain.running(),price=Muster.extraCost();
    text('dsGoLabel',run?'한꺼번에 마치기':nudge?'알아서 채비하기':'야간 방어 시작');goNote(run||!nudge?'':fee?'모두 맡기기 · 수수료 '+fee+'냥쯤':'고용 · 합치기 · 약재 · 수리까지');flag(el('dsGo'),'calm',run);
    // Beside it: straight into the night while there is something to prepare, one more card once there is not.
    if(run)skip('');else if(nudge)skip('바로\n밤으로',startWave);
    else skip(Muster.canExtra()&&S.gold>=price?'한 명 더\n'+price+'냥':'',recruit);
  }
  const short=()=>kick(el('dsPurse'),'short',420);
  function recruit(){if(paused())return;if(Muster.canExtra()&&S.gold<Muster.extraCost())short();if(Muster.extra())hud();}
  function vend(){if(paused())return;Economy.act('lots');hud();}
  function mend(){if(paused())return;if(S.wall>=S.maxWall){toast('성벽이 아직 온전합니다.');return;}if(!Purse.repair())short();hud();}
  function sendRest(){
    const free=[9,10,11,12,13,14].find(i=>!S.units.some(u=>u.slot===i));
    if(free===undefined){toast('대기석이 가득 찼습니다.');return;}
    if(line()<2){toast('밤을 지킬 병사 한 명은 반드시 남겨야 합니다.');return;}
    Roster.slot(free);
  }
  // Drag a soldier straight to another mat, or behind the wall to rest.
  let start=null;
  // The feet hang a little below the finger, so the soldier stays in sight.
  function feet(e){const r=el('battle').getBoundingClientRect(),l=NightScene.lens(r.width,r.height),[x,y]=l.field(e.clientX-r.left,e.clientY-r.top);return {l,x,y:y+18*l.k};}
  function grabbing(canvas){
    canvas.addEventListener('pointerdown',e=>{
      start=null;if(on!=='camp'||paused()||e.isPrimary===false)return;
      const slot=Battle.pick(canvas,e);if(slot>=0&&S.units.some(u=>u.slot===slot))start={slot,x:e.clientX,y:e.clientY,moved:false};
    });
    canvas.addEventListener('pointermove',e=>{
      if(!start)return;
      if(!start.moved){
        if(Math.hypot(e.clientX-start.x,e.clientY-start.y)<12)return;
        start.moved=true;if(S.rosterSelected!==start.slot){S.rosterSelected=null;Roster.slot(start.slot);}
        try{canvas.setPointerCapture(e.pointerId);}catch{}
      }
      const p=feet(e);CampScene.carry({slot:start.slot,x:p.x,y:p.y});
    });
    canvas.addEventListener('pointercancel',()=>{if(start?.moved&&S.rosterSelected===start.slot)Roster.slot(start.slot);start=null;CampScene.carry(null);});
  }
  // main.js asks first: true means this finger was carrying somebody and the matter is settled here.
  function setDown(e){
    const held=start;start=null;if(!held)return false;
    CampScene.carry(null);if(!held.moved)return false;
    const {l,x,y}=feet(e),pad=[0,1,2,3,4,5,6,7,8].map(i=>{const p=Battle.cell(i);return {i,dx:Math.abs(x-p.x),dy:Math.abs(y-l.gy(p.y))};}).filter(p=>p.dx<46&&p.dy<l.f.gap/l.f.s*.62).sort((a,b)=>Math.hypot(a.dx,a.dy)-Math.hypot(b.dx,b.dy))[0];
    if(pad&&pad.i!==held.slot)Roster.slot(pad.i);
    else if(!pad&&x<NightScene.wallX(l.f,y)+14)sendRest();
    if(S.rosterSelected===held.slot)Roster.slot(held.slot);
    hud();return true;
  }

  // The sticks have been read out: the word comes down and the sky changes.
  function slam(){
    if(on!=='weather')return;
    const s=S.day.sky,rank=Weather.tiers.find(t=>t.id===s.tier)?.rank??3;
    hud();const m=el('dsMain');m.className='dsMain slam r'+rank;clearTimeout(slamTimer);slamTimer=setTimeout(()=>{m.className='dsMain';},1500);
    if(typeof sfx==='function'){sfx('stamp');sfx(rank>=5?'fever':rank>=3?'streak':'gust',rank>=4?2:0);}
    if(typeof haptic==='function')haptic(rank>=3?'success':'invalid');
  }
  function again(){if(Weather.rethrow())hud();}

  /* ── 매 순간 ── */
  function layout(){
    const deck=el('dsDeck'),key=[window.innerWidth,window.innerHeight,deck.offsetHeight,on,on==='camp'?S.units.filter(u=>u.slot>=9).length:on==='intel'?el('dsAdvice')?.offsetHeight:0].join();
    if(key===size)return;
    const W=window.innerWidth,H=window.innerHeight,top=el('dsTrail').getBoundingClientRect().bottom,foot=H-deck.offsetHeight;
    if(!(foot>top))return;
    size=key;let line=Math.round(top+clamp((foot-top)*.43,96,270));const st=root.style;
    if(on==='camp'){
      document.body.style.setProperty('--camp',deck.offsetHeight+'px');
      const box=el('fieldArt').getBoundingClientRect();if(!(box.height>0)){size='';return;}
      NightScene.setInset(top-box.top+30,box.bottom-foot+4);
      const f=NightScene.lens(box.width,box.height).f;line=Math.round(box.top+f.first-f.gap*.62);
      MobilePlay.relayout();
    }
    if(on==='intel'){
      // The letters and cards need a fixed height; whatever is left over is the window.
      const need=[...el('dsMain').children].reduce((sum,n)=>n.offsetHeight?sum+n.offsetHeight+9:sum,0);
      line=Math.round(clamp(foot-need-20,top+6,top+(foot-top)*.42));const fit=Math.min(1,(foot-line-16)/need);el('dsMain').style.transform=fit<1?'scale('+fit.toFixed(3)+')':'';DeskScene.size(W,foot+12,line,Math.round(top));
    }
    if(on==='camp'){const seats=el('dsBench');seats.style.transform='';const tall=seats.offsetHeight;if(tall)seats.style.transform='scale('+Math.min(1,(foot-line-6)/tall).toFixed(3)+')';}
    st.setProperty('--foot',deck.offsetHeight+'px');st.setProperty('--line',line+'px');st.setProperty('--top',Math.round(top)+'px');
    if(on==='weather')YutScene.size(W,foot+12,line,foot);
  }
  function paint(){
    if(!on)return;
    text('dsDay',Daybook.dayName(S.wave)+' '+Daybook.hours[on]);text('dsGold',Math.floor(S.gold).toLocaleString('ko-KR'));
    trail();
    if(on==='intel')intel();else if(on==='weather')weather();else if(on==='camp')camp();
    coach();rest();layout();
  }
  function hud(){
    const next=wanted();
    if(next!==on)toggle(next);
    if(on)paint();
    const back=el('dsReturn');if(back){const show=!on&&able();if(back.hidden===show)back.hidden=!show;}
  }
  function draw(ms){
    if(!on||document.hidden)return;
    const gap=ms-drawnAt,want=thrifty()?48:YutScene.busy()?0:30;
    if(gap<want-2)return;
    const dt=lastMs?Math.min(.08,(ms-lastMs)/1000):0;lastMs=drawnAt=ms;
    if(paused())return;
    if(on==='camp')climb(dt);
    if(on==='weather')YutScene.draw(dt,ms/1000);else if(on==='intel')DeskScene.draw(dt,ms/1000);
    else if(on==='camp'&&ms>crackle){crackle=ms+260+Math.random()*1500;if(typeof sfx==='function'&&typeof Ceremony!=='undefined'&&!Ceremony.open())sfx('crackle');}
  }
  function press(){
    if(paused()&&!userPaused)return;
    if(on==='weather'&&YutScene.busy()){if(S.day.sky.rolling>0)Weather.skip();YutScene.finish();return;}
    if(on==='intel'&&!userPaused&&DawnDesk.press())return;
    MobilePlay.press();
  }
  return {art:TILE,sky:SKY,hud,draw,press,again,short,aside:()=>{if(!paused())other?.();},levy:recruit,vend,mend,hand,line:redo,show:()=>on==='camp'?feat:null,rest:sendRest,drop:setDown,ledger:openLedger,active:()=>on,wanted,resize(){size='';if(on)paint();}};
})();

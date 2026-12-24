/* 폰 세로 화면의 낮 장면. 새벽 정찰은 약방 책상, 아침 날씨는 윷 던지는 앞마당, 저녁 야영은 해 질 녘 전장이 화면을 채운다.
   값과 판정은 prescription.js·weather.js·muster.js·core-loops.js가 정하고, 여기서는 그 명령을 부르고 보여 주기만 한다.
   예전 화면(#dayWorkbench)은 아래에 그대로 살아 있어 '장부' 단추로 언제든 펼쳐 볼 수 있다. */
const DayStage=(()=>{
  const TALL=1.3,KINDS=['weather'];
  const TRAIL=[['intel','정찰'],['weather','날씨'],['harvest','수확'],['camp','야영'],['night','방어']];
  let root=null,on='',ledger='',size='',drawnAt=0,lastMs=0,slamTimer=0;
  const el=id=>document.getElementById(id);
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const still=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const thrifty=()=>typeof CombatFX!=='undefined'&&CombatFX.thrifty();
  const svg=body=>'<svg viewBox="0 0 40 40" aria-hidden="true"><g stroke-linejoin="round" stroke-linecap="round" stroke="#22140a" stroke-width="1.7">'+body+'</g></svg>';
  const CLOUD='<path d="M10 23.500a5.800 5.800 0 0 1-.5-11.500 8.500 8.500 0 0 1 16-2.200 6.800 6.800 0 0 1 8 6.700 3.600 3.600 0 0 1-1.500 7z"';
  const drop=(x,y,f)=>'<path d="M'+x+' '+y+'c2.200 3.300 3 4.700 3 6.200a3 3 0 0 1-6 0c0-1.500.8-2.900 3-6.200z" fill="'+f+'" stroke-width="1.4"/>';

  /* ── 그림: 일곱 날씨와 작은 표식 ── */
  const SKY={
    clear:svg('<path d="M20 2.500l3 6 6-3.200.4 6.800 6.800.4-3.200 6 6 3-6 3 3.200 6-6.800.4-.4 6.800-6-3.200-3 6-3-6-6 3.200-.4-6.800-6.800-.4 3.200-6-6-3 6-3-3.200-6 6.800-.4.4-6.800 6 3.200z" fill="#ffb02e"/><circle cx="20" cy="21.500" r="9" fill="#ffe26a"/><path d="M14 20a7 7 0 0 1 5-5.500" fill="none" stroke="#fffbe0" stroke-width="2.4"/>'),
    rain:svg(CLOUD+' fill="#d5e5f0"/><path d="M12.500 19.500a4 4 0 0 1 1.500-4.500M18.500 12a6 6 0 0 1 4-1.500" fill="none" stroke="#fff" stroke-width="2"/>'+drop(12.500,25,'#4fb0e6')+drop(21,28,'#3b97d6')+drop(29,25,'#4fb0e6')),
    frost:svg('<path d="M20 4c9 4 14 11 14 19-6 5-12 9-14 13-2-4-8-8-14-13C6 15 11 8 20 4z" fill="#5fae9a"/><g fill="none" stroke-width="5"><path d="M20 9v20M11.300 14l17.400 10M28.700 14l-17.400 10"/></g><g fill="none" stroke="#effcff" stroke-width="2.500"><path d="M20 9v20M11.300 14l17.400 10M28.700 14l-17.400 10M17 11.500l3 3 3-3M17 26.500l3-3 3 3"/></g>'),
    snow:svg('<path d="M17.500 31h5v7h-5z" fill="#7a4c26"/><path d="M20 2.500L29 13.500h-4L33 23h-5l7.500 9.500h-31L12 23H7l8-9.500h-4z" fill="#2f7f63"/><path d="M20 2.500l6.200 7.600c-2 2.200-4-.2-6.200 1.700-2.200-1.900-4.200.5-6.200-1.700zM13.500 15.500h13l3.700 4.500c-2.700 2.400-5-.5-7 1.500-2-2-4.300-2-6.400 0-2-2-4.300.9-7-1.500zM11 25.500h18l4.200 5.300c-3 2-5-.8-7.400 1-2-1.800-3.800-1.800-5.800 0-2-1.800-3.800-1.800-5.800 0-2.400-1.800-4.400 1-7.400-1z" fill="#fbfeff" stroke-width="1.200"/>'),
    drought:svg('<circle cx="20" cy="14" r="9" fill="#ff7b39"/><path d="M15 12a6 6 0 0 1 4-3.500" fill="none" stroke="#ffd9a8" stroke-width="2.200"/><path d="M3 9l4 1.500M37 9l-4 1.500M8 1.500l2.600 3.300M32 1.500l-2.600 3.300" fill="none" stroke="#e8542a" stroke-width="2.600"/><path d="M3 25.500h34V37H3z" fill="#d79a58"/><path d="M12 25.500l3 4.500-4 3 2 4M15 30l7 1 3-5.500M22 31l3 6M31 25.500l-2 5 4.500 3" fill="none" stroke="#6d3613" stroke-width="1.600"/>'),
    flood:svg('<path d="M12 17h16v9H12z" fill="#f2ddad"/><path d="M18 19h4.500v7H18z" fill="#6d4526" stroke-width="1.200"/><path d="M6.500 17.500L20 6l13.500 11.500q-3-1-4.500 1-4.500-1.500-9 0-4.500-1.500-9 0-1.500-2-4.500-1z" fill="#4c5f60"/><path d="M2 24q4.500-4.500 9 0t9 0 9 0 9 0v13.500H2z" fill="#3286c0"/><path d="M2 31q4.500-4 9 0t9 0 9 0 9 0" fill="none" stroke="#bfe8fb" stroke-width="2.200"/>'),
    bumper:svg('<path d="M20 38C19 27 14 19 8 13M20 38c0-12 0-20 0-28M20 38c1-11 6-19 12-25" fill="none" stroke="#a8741d" stroke-width="2.200"/><g fill="#ffcf3e" stroke-width="1.300"><path d="M20 2c2.600 2 2.600 5 0 7-2.600-2-2.600-5 0-7zM15.500 8c3 .4 4.300 2.600 4 5.500-3-.4-4.300-2.600-4-5.500zM24.500 8c-3 .4-4.300 2.600-4 5.500 3-.4 4.300-2.600 4-5.500zM15.500 14c3 .4 4.300 2.600 4 5.500-3-.4-4.300-2.600-4-5.500zM24.500 14c-3 .4-4.300 2.600-4 5.500 3-.4 4.300-2.600 4-5.500zM4 7c3.300.2 5 2.400 4.700 5.700C5.400 12.500 3.700 10.300 4 7zM12 14c.2 3-1.500 5-4.500 5.200-.2-3 1.500-5 4.500-5.200zM36 7c-3.300.2-5 2.400-4.700 5.700 3.300-.2 5-2.400 4.700-5.700zM28 14c-.2 3 1.500 5 4.500 5.200.2-3-1.500-5-4.500-5.200z"/></g><path d="M15 28.500h10v4.500H15z" fill="#c2412d"/>')
  };
  const MARK={
    harvest:svg('<path d="M10 17a10 11 0 0 1 20 0" fill="none" stroke-width="4.400"/><path d="M10 17a10 11 0 0 1 20 0" fill="none" stroke="#b77a3c" stroke-width="2"/><path d="M11 17c0-6 4-8 7-7M19 16c0-6 4-9 8-8 1 4-1 8-4 9" fill="#6cb04c"/><path d="M4.500 17h31L32 35H8z" fill="#d79c55"/><path d="M6 23h28M7 29h26M14 17l1.500 18M20 17v18M26 17l-1.500 18" fill="none" stroke="#8a5526" stroke-width="1.500"/>'),
    foe:svg('<path d="M20 3c7.500 4.500 12.500 10.500 12.500 19 0 7-4 9.500-4 14-3 .5-4-2-6-2s-3 2.500-5 2-3-2.500-5.500-1.500c0-4.500-4.500-6-4.500-12.500 0-4 2-6.500 3-9.500 2 1 3 2 4 4 1.500-5 2-9 5.500-13.500z" fill="#7f6cc4"/><path d="M12.500 21l5.500 2.500M27.500 21L22 23.500" stroke-width="2.200"/><circle cx="16" cy="25.500" r="1.900" fill="#ffe27a" stroke="none"/><circle cx="24" cy="25.500" r="1.900" fill="#ffe27a" stroke="none"/>'),
    trade:svg('<circle cx="20" cy="20" r="15" fill="#e9b64e"/><circle cx="20" cy="20" r="11.500" fill="none" stroke="#a9722a" stroke-width="1.500"/><path d="M15.500 15.500h9v9h-9z" fill="#5a3812"/><path d="M9.500 15a12 12 0 0 1 6-6" fill="none" stroke="#fff3c4" stroke-width="2.200"/>')
  };

  /* ── 뼈대 ── */
  function mount(){
    if(root)return true;
    const shell=document.querySelector('.shell');if(!shell?.append)return false;
    root=document.createElement('section');root.id='dayStage';root.setAttribute('aria-label','하루 일과');
    root.innerHTML='<div class="dsBack" aria-hidden="true"><i class="dsSky"></i><i class="dsSky2"></i><i class="dsSun"></i><i class="dsCloud c1"></i><i class="dsCloud c2"></i><i class="dsHills" id="dsHills"></i><i class="dsCloud c3"></i><i class="dsCloud c4"></i></div><canvas id="dsCanvas" aria-hidden="true"></canvas>'+
      '<div class="nsTop dsTop"><button type="button" class="nsBtn" onclick="togglePause()" aria-label="일시정지"><i></i><i></i></button><div class="nsTitle"><b id="dsDay"></b><small id="dsPlace"></small></div><button type="button" class="nsPurse" id="dsPurse" onclick="Unlocks.door(\'market\')" aria-label="보유 엽전과 약재 장터"><i class="nsCoin"></i><b id="dsGold"></b></button></div>'+
      '<div class="dsPath"><ol class="dsTrail" id="dsTrail" aria-label="하루의 순서"></ol><button type="button" class="dsBook" onclick="DayStage.ledger(true)">장부</button></div>'+
      '<div class="dsMain" id="dsMain"></div><div class="dsCoach" id="dsCoach" hidden></div>'+
      '<div class="dsDeck" id="dsDeck"><div class="dsSlot"><div class="dsRow" id="dsRow"></div><div class="dsSide" id="dsSide"></div></div><button type="button" class="dsGo" id="dsGo" onclick="DayStage.press()"><b id="dsGoLabel"></b></button></div>'+
      '<div class="nsRest" id="dsRest" hidden><div class="nsRestCard"><h2>잠시 멈춤</h2><p id="dsRestInfo"></p><button type="button" class="nsGo" onclick="togglePause()">계속하기</button><div class="nsRestRow"><button type="button" onclick="openPanel(\'settings\')">설정</button><button type="button" onclick="openPanel(\'help\')">도움말</button></div></div></div>';
    const back=document.createElement('button');back.type='button';back.id='dsReturn';back.innerHTML='<i>‹</i> 그림 화면';back.setAttribute('onclick','DayStage.ledger(false)');
    shell.append(root,back);
    el('dsHills').style.backgroundImage='url('+HarvestStage.pictures[0]+')';
    YutScene.mount(el('dsCanvas'),slam);
    el('dsCanvas').addEventListener('click',()=>{if(on==='weather'&&!paused()&&(!S.day.sky?.tier||YutScene.busy()))press();});
    return true;
  }
  const able=()=>typeof S!=='undefined'&&S?.phase==='prep'&&KINDS.includes(S.day?.stage)&&typeof MobilePlay!=='undefined'&&MobilePlay.compact()&&!!window.CanvasRenderingContext2D&&window.innerHeight>=window.innerWidth*TALL;
  const page=()=>S.wave+S.day.stage;
  function wanted(){return able()&&ledger!==page()?S.day.stage:'';}
  function toggle(next){
    if(next&&!mount())return;
    const was=on;on=next;size='';
    if(on){document.body.dataset.daystage=on;root.dataset.kind=on;el('dsMain').className='dsMain';if(on==='weather')YutScene.reset();}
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
  function kick(node,name,ms){
    if(!node?.classList)return;node.classList.remove(name);void node.offsetWidth;node.classList.add(name);
    clearTimeout(node['_k'+name]);node['_k'+name]=setTimeout(()=>node.classList.remove(name),ms);
  }
  function trail(){
    const now=TRAIL.findIndex(t=>t[0]===on);
    setHTML('dsTrail',TRAIL.map(([id,n],i)=>'<li class="'+(i<now?'done':i===now?'now':'')+'"'+(i===now?' aria-current="step"':'')+'><i></i><span>'+n+'</span></li>').join(''));
  }
  function coach(){
    const box=el('dsCoach'),show=FirstDay.visible()&&!(on==='weather'&&S.day.sky?.tier);
    if(box.hidden===show)box.hidden=!show;
    flag(root,'coached',show);
    if(show)setHTML('dsCoach','<span class="dsGuide" style="'+NightStage.face('healer',.62,56,56)+'"></span><p>'+FirstDay.step().todo+'</p><button type="button" onclick="FirstDay.dismiss();DayStage.hud()" aria-label="길잡이 끄기">×</button>');
  }
  function rest(){
    const r=el('dsRest');if(r.hidden===userPaused)r.hidden=!userPaused;
    if(userPaused)text('dsRestInfo',Daybook.dayName(S.wave)+' '+Daybook.hours[on]+' · '+Daybook.labels[on]);
  }
  const pct=n=>(n>0&&n<1?n.toFixed(1):Math.round(n))+'%';

  /* ── 날씨: 윷 던지는 앞마당 ── */
  function weather(){
    const s=Weather.initDay();YutScene.sync(s);
    const done=!!s.tier&&YutScene.revealed(),tier=done?Weather.tiers.find(t=>t.id===s.tier):null,first=S.wave===1;
    root.dataset.sky=done?s.weather:'morning';root.dataset.step=done?'done':s.tier?'roll':'ask';
    text('dsPlace',S.day.formula?'오늘 처방 · '+S.day.formula.base:'날씨 윷');
    if(done)setHTML('dsMain','<div class="dsWord"><i class="dsBurst"></i><span class="dsEmblem">'+SKY[s.weather]+'</span><b>'+Weather.specs[s.weather].name+'</b><em>'+tier.name+'</em></div><p class="dsNote">'+Weather.specs[s.weather].note+'</p>');
    else setHTML('dsMain','<div class="dsAsk"><b>오늘 하늘은?</b><span>'+(first?'첫날은 하늘이 돕습니다. 좋은 끗만 나옵니다.':'윷가락 넷이 오늘 날씨를 정합니다.')+'</span></div>');
    if(done){
      const w=DayClimate.preview(s.weather),chip=(key,name,value,good)=>{
        const n=Math.round((value-1)*100),kind=!n?'even':(n>0)===good?'up':'down';
        return '<li class="'+kind+'"><span>'+MARK[key]+'</span><div><small>'+name+'</small><b>'+(n>0?'+':n<0?'−':'')+Math.abs(n)+'%</b></div></li>';
      };
      setHTML('dsRow','<ol class="dsChips">'+chip('harvest','수확량',w.harvest,true)+chip('foe','적 걸음',w.enemy,false)+chip('trade','약재값',w.trade,false)+'</ol>');
      const o=Weather.rethrowOdds(s.tier);
      if(Weather.canRethrow(s)&&o.up>0){
        setHTML('dsSide','<button type="button" class="dsAgain" onclick="DayStage.again()"><b>다시 던지기</b><span class="dsOddsBar"><i class="up" style="width:'+o.up+'%"></i><i class="same" style="width:'+o.same+'%"></i><i class="down" style="width:'+o.down+'%"></i></span><small><em class="up">좋아짐 '+pct(o.up)+'</em><em>그대로 '+pct(o.same)+'</em><em class="down">나빠짐 '+pct(o.down)+'</em></small></button>');
      }else setHTML('dsSide','<p class="dsHint">'+(o.up>0?'다시 던진 결과로 정해졌습니다':'이보다 좋은 하늘은 없습니다')+'</p>');
    }else{
      const odds=Weather.oddsToday();
      setHTML('dsRow','<ol class="dsOdds" aria-label="끗마다 나올 확률">'+Weather.tiers.map(t=>'<li data-rank="'+t.rank+'" class="'+(odds[t.id]?'':'off')+(t.weathers.length>1?' two':'')+'"><b>'+t.name+'</b><span>'+t.weathers.map(id=>SKY[id]).join('')+'</span><small>'+t.weathers.map(id=>Weather.specs[id].name).join('·')+'</small><em>'+(odds[t.id]?pct(odds[t.id]):'–')+'</em></li>').join('')+'</ol>');
      setHTML('dsSide','<p class="dsHint">평평한 배 하나 도 · 둘 개 · 셋 걸 · 넷 윷 · 없으면 모</p>');
    }
    text('dsGoLabel',done?'밭으로 가기':s.tier?'바로 보기':'윷 던지기');
    flag(el('dsGo'),'calm',!!s.tier&&!done);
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
    const deck=el('dsDeck'),key=[window.innerWidth,window.innerHeight,deck.offsetHeight,on].join();
    if(key===size)return;
    const W=window.innerWidth,H=window.innerHeight,top=el('dsTrail').getBoundingClientRect().bottom,foot=H-deck.offsetHeight;
    if(!(foot>top))return;
    size=key;const line=Math.round(top+clamp((foot-top)*.43,96,270)),st=root.style;
    st.setProperty('--foot',deck.offsetHeight+'px');st.setProperty('--line',line+'px');st.setProperty('--top',Math.round(top)+'px');
    if(on==='weather')YutScene.size(W,foot+12,line,foot);
  }
  function paint(){
    if(!on)return;
    text('dsDay',Daybook.dayName(S.wave)+' '+Daybook.hours[on]);text('dsGold',Math.floor(S.gold).toLocaleString('ko-KR'));
    trail();
    if(on==='weather')weather();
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
    if(on==='weather')YutScene.draw(dt,ms/1000);
  }
  function press(){
    if(paused()&&!userPaused)return;
    if(on==='weather'&&YutScene.busy()){if(S.day.sky.rolling>0)Weather.skip();YutScene.finish();return;}
    MobilePlay.press();
  }
  return {hud,draw,press,again,ledger:openLedger,active:()=>on,wanted,resize(){size='';if(on)paint();}};
})();

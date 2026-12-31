/* 폰 세로 화면의 수확 화면. 판이 화면을 채우고, 남은 시간은 산을 넘어가는 해로, 필요한 약재는 판 위 일곱 칸으로 보인다.
   규칙과 값은 puzzle.js·weather.js·muster.js가 정하고 여기서는 보여 주기와 단추만 맡는다.
   데스크톱·가로 화면은 예전 배치에 새 판 그림만 얹어 쓴다. */
const HarvestStage=(()=>{
  const TALL=1.3,VALLEY="@@asset(src/assets/harvest/valley.webp)@@";
  // The sunset feast by the number of lanterns, and what each further round of it is called.
  const FEASTS=['조촐한 잔치','반딧불 잔치','쥐불놀이','줄불놀이','불꽃 잔치','대풍 잔치'],ROUNDS=['','한 판 더!','또 터진다!','마지막이다!'],TURN=['첫째','둘째','셋째','넷째'];
  const BIG=[[49,'밭이 들썩!',4],[35,'푸짐하다!',3],[25,'시원하다!',2]];
  const CALLS=['','','좋다!','얼쑤!','얼씨구!','지화자!','지화자!','대풍이로다!'];
  let planUntil=0,scene=null,hud=null,deck=null,call=null,on=false,size='',chipKey='',shown={},held={},goldShown=0,goldHold=0,secs=-1,callTimer=0,noteTimer=0,flying=0,air=[],airAt=0,airSize='',lastBingo=0,turnWish=0,told='',loudUntil=0,duskTold=null,bigTold=0,sum=null,festSum=null,planTold=null,taught=null,seenBoard=null;
  const el=id=>document.getElementById(id);
  // 청사초롱: red silk over blue, lit from below as the herbs come in.
  const LANTERN='<svg viewBox="0 0 22 26" aria-hidden="true"><path d="M11 0v4M11 21v5" stroke="#e9c26a" stroke-width="1.6"/><path d="M4 5h14v7H4z" fill="#e8432f"/><path d="M4 12h14v8H4z" fill="#2f6fd6"/><path d="M3 4h16v2.400H3zM3 19h16v2.400H3z" fill="#f2cf73"/></svg>';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const thrifty=()=>typeof CombatFX!=='undefined'&&CombatFX.thrifty();
  const still=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const svg=body=>Ink.svg(body,1.8);
  const art={
    hint:svg('<path d="M20 3.500c7 0 12 5 12 11.5 0 5-3 7.6-5 10.5-.8 1.2-1 2.5-1 3.500H14c0-1-.2-2.3-1-3.5-2-2.9-5-5.5-5-10.500C8 8.5 13 3.5 20 3.500z" fill="#ffd95e"/><path d="M13 13c.4-3.2 3-5.3 6-5.5" stroke="#fff8d8" stroke-width="2.6" fill="none"/><path d="M16.5 28v-7.500l-3-3.500M23.5 28v-7.500l3-3.5" fill="none" stroke="#b56a12" stroke-width="1.6"/><path d="M14 29.500h12v3H14zM15.5 33h9l-1.5 4h-6z" fill="#a9b6ae"/>'),
    help:svg('<path d="M6 36L25 12" stroke-width="5.6"/><path d="M6 36L25 12" stroke="#c98f4e" stroke-width="2.6"/><path d="M19 6l15 9.500c-1.5 4.5-6 6.5-9.5 5L15 13.500C14.5 10 16 7 19 6z" fill="#9fb0ac"/><path d="M20 8.500l11.5 7.3" stroke="#eef6f2" stroke-width="1.8"/><circle cx="9" cy="10" r="5" fill="#ffce4a"/><path d="M9 7.500v5M6.5 10h5" stroke="#7d3d08" stroke-width="1.8"/>'),
    turn:svg('<path d="M3 34q17-7 34 0" fill="none" stroke-width="5"/><path d="M3 34q17-7 34 0" fill="none" stroke="#9b663a" stroke-width="2.6"/><path d="M20 30V15" stroke-width="4.2"/><path d="M20 30V15" stroke="#6fb04a" stroke-width="2"/><path d="M20 18C11 19 7 13 7 7c8-.5 13 3 13 11zM20 16c0-8 5-12 13-12 0 7-4 12-13 12z" fill="#8fd05c"/><path d="M29 22c3 1 5 3 5 6M36 25l-1.8 3.6-3.6-1.6" fill="none" stroke="#fff0b8" stroke-width="2.2"/>'),
  };

  /* ── 뼈대 ── */
  function mount(){
    if(hud)return true;
    const wrap=document.querySelector('.boardWrap'),home=el('harvestWorkspace');if(!wrap?.append||!home?.append)return false;
    scene=document.createElement('div');scene.id='hvScene';scene.setAttribute('aria-hidden','true');
    scene.innerHTML='<i class="hvSky dawn"></i><i class="hvSky noon"></i><i class="hvSky dusk"></i><i class="hvSky eve"></i><i class="hvSun" id="hvSun"></i><i class="hvValley" id="hvValley"></i><i class="hvTint"></i><i class="hvField"></i><canvas id="hvAir"></canvas>';
    hud=document.createElement('div');hud.id='harvestHud';
    hud.innerHTML='<div class="hvTop"><button type="button" class="nsBtn" onclick="togglePause()" aria-label="일시정지"><i></i><i></i></button><div class="nsTitle"><b id="hvTitle"></b><small id="hvNote"></small></div>'+
      '<span class="nsPurse" id="hvPurse" aria-label="보유 엽전"><i class="nsCoin"></i><b id="hvGold"></b><em aria-hidden="true">×2</em></span></div>'+
      '<div class="hvClock" id="hvClock" role="timer" aria-label="남은 수확 시간"><b id="hvSecs"></b></div><ol class="hvNeeds" id="hvNeeds" aria-label="오늘 밭의 약재"></ol>';
    deck=document.createElement('div');deck.id='harvestDeck';
    deck.innerHTML='<div class="hvFeast" id="hvFeast" role="img"><small>해넘이 잔치</small><span>'+Joy.FEAST.map(()=>'<i>'+LANTERN+'</i>').join('')+'</span><b id="hvFeastName"></b></div><div class="hvRow"><div class="hvJoy" id="hvJoy" role="progressbar" aria-label="신명"><b>신명</b><span><u></u></span><em id="hvJoyNote"></em></div><div class="hvChance" id="hvChance"><small>밤 승산</small><b id="hvChanceNum"></b></div></div><div class="hvMeters"><div class="hvDoses" id="hvDoses"><small id="hvDoseName">약첩</small><span id="hvPacks"></span><b id="hvDoseNum"></b></div>'+
      '<div class="hvLink" id="hvLink"><small>속수확</small><i></i><i></i><i></i></div><div class="hvBingo" id="hvBingo" aria-label="저녁에 모병 판을 돌리는 횟수"><small>모병</small><b id="hvBingoNum">1</b><small>번</small><u id="hvBingoWay"></u></div></div>'+
      '<div class="hvTools"><button type="button" id="hvHint" onclick="HarvestStage.hint()"><span>'+art.hint+'</span><b>힌트</b></button><button type="button" id="hvHelp" onclick="HarvestStage.help()"><span>'+art.help+'</span><b>두레 +'+Weather.HELP+'초</b></button>'+
      '<button type="button" id="hvTurn" onclick="HarvestStage.turn()"><span>'+art.turn+'</span><b>다음 이랑</b></button></div>'+
      '<div class="nsRest" id="hvRest" hidden><div class="nsRestCard"><h2>잠시 멈춤</h2><p id="hvRestInfo"></p><button type="button" class="nsGo" onclick="togglePause()">계속 거두기</button><button type="button" class="hvLeave" id="hvLeave" onclick="HarvestStage.finish()">오늘은 여기까지 · 해넘이로</button><div class="nsRestRow"><button type="button" onclick="openPanel(\'settings\')">설정</button><button type="button" onclick="openPanel(\'help\')">도움말</button></div>'+SaveRoom.rest()+'</div></div>';
    boom.mount(wrap);tallyBox=document.createElement('div');tallyBox.className='hvTally';tallyBox.setAttribute('aria-hidden','true');tallyBox.innerHTML='<small></small><b></b><span></span>';wrap.append(tallyBox);
    call=document.createElement('div');call.className='hvCall';call.id='hvCall';call.setAttribute('aria-hidden','true');call.innerHTML='<b></b><span></span>';
    const ribbon=document.createElement('div');ribbon.className='hvRibbon';ribbon.id='hvRibbon';ribbon.setAttribute('aria-hidden','true');
    home.prepend(scene);home.append(hud,deck);hud.append(ribbon);wrap.append(call);
    el('hvValley').style.backgroundImage='url('+VALLEY+')';
    return true;
  }
  function wanted(){
    if(typeof S==='undefined'||S?.phase!=='prep'||S.day?.stage!=='harvest'||!S.day.harvest||typeof MobilePlay==='undefined'||!MobilePlay.compact()||!FieldBoard.on())return false;
    return window.innerHeight>=window.innerWidth*TALL;
  }
  function toggle(next){
    if(next&&!mount())return;
    on=next;
    if(on){
      document.body.dataset.harveststage=S.day.harvest?.weather||'clear';size=chipKey=airSize='';secs=-1;air=[];lastBingo=Muster.bingo();goldShown=S.gold;held={};turnWish=0;told='';loudUntil=0;duskTold=taught=null;seenBoard=null;chips();layout();
    }else{
      delete document.body.dataset.harveststage;document.body.classList.remove('hvLow','hvFest','hvNight');sum=festSum=null;tallyBox.className='hvTally';boom.stop();hideCall();document.querySelectorAll('.hvFly').forEach(n=>n.remove());flying=0;
    }
    if(typeof MobilePlay!=='undefined')MobilePlay.relayout();
  }
  // Board first: it takes the full width and up to 1.32 times that in height; the sky gets what is left above,
  // at least the 66px the sun needs to cross under the title. Where that would squeeze the board,
  // the sun climbs into the title row and the board takes its place.
  function layout(){
    const W=window.innerWidth,H=window.innerHeight,key=W+'x'+H+'|'+deck.offsetHeight;
    if(key===size)return;
    const row=hud.querySelector('.hvTop').getBoundingClientRect(),top=row.bottom,chips=el('hvNeeds').offsetHeight,foot=deck.offsetHeight,w=Math.min(W-14,560);
    const room=H-foot-top-chips-18,low=room-66<w*1.16;document.body.classList.toggle('hvLow',low);
    const h=Math.floor(Math.min(w*1.32,room-(low?8:66))),y=Math.floor(H-foot-h-9),st=document.body.style,set=(k,v)=>st.setProperty('--hv-'+k,v+'px');
    set('w',w);set('h',h);set('y',y);set('chips',y-chips-10);set('sky',y-chips*.45);
    // The sun's low and high points: just over the chips, and just under the title row.
    const sink=low?row.top+row.height/2+1:y-chips-10-36,rise=low?sink-3:Math.min(sink-3,top+30);set('low',sink);set('amp',sink-rise);
    if(low){const a=el('hvTitle').parentElement.getBoundingClientRect(),end=el('hvPurse').getBoundingClientRect().left-34,x=Math.min(end,Math.max(a.left+el('hvTitle').offsetWidth+30,W*.5));set('from',x);set('to',end);}
    FieldBoard.measure();FieldBoard.redraw();
    size=W+'x'+H+'|'+deck.offsetHeight;
  }

  /* ── 값 옮겨 적기 ── */
  function text(id,v){const n=el(id);v=String(v);if(n._t!==v){n._t=v;n.textContent=v;return true;}return false;}
  function flag(node,name,value){value=!!value;const k='_f'+name;if(node&&node[k]!==value){node[k]=value;node.classList.toggle(name,value);}}
  function kick(node,name,ms){
    if(!node?.classList)return;node.classList.remove(name);void node.offsetWidth;node.classList.add(name);
    clearTimeout(node['_k'+name]);node['_k'+name]=setTimeout(()=>node.classList.remove(name),ms);
  }
  const pool=()=>S.day?.harvest?.pool||Puzzle.keys;
  const goals=()=>Dosing.fieldCost(Rx.materialCost(S.day?.formula?.base||Rx.current())||{}).cost;
  function snap(){for(const h of pool())if(!(held[h]>0))shown[h]=S.inventory[h]||0;}
  function chips(){
    const list=pool(),need=goals(),key=list.join();
    if(key!==chipKey){
      chipKey=key;shown={};held={};snap();
      el('hvNeeds').innerHTML=list.map((h,k)=>'<li data-h="'+k+'" style="--hi:'+FieldBoard.BODY[k][0]+';--face:'+FieldBoard.BODY[k][1]+';--lo:'+FieldBoard.BODY[k][2]+'"><i class="hvSeed">'+HerbArt.svg(h)+'</i><b></b><em></em></li>').join('');
      el('hvTitle').textContent=(S.day.formula?.base||Rx.current())+' 약초밭';
    }
    snap();
    const day=S.day.harvest,growing=Joy.growing();
    [...el('hvNeeds').children].forEach((n,k)=>{
      const h=list[k],want=need[h]||0,have=Math.floor(shown[h]||0),v=want?Math.min(have,99)+'/'+want:'×'+have;
      // Two herbs of the seven wait underground until one of the five above is full.
      const asleep=!!day.sown&&!day.sown.includes(h);if(n._s&&!asleep){kick(n,'sprout',900);sfx('star',1);}n._s=asleep;flag(n,'asleep',asleep);flag(n,'resting',!asleep&&!growing.includes(h));
      // Several tiles make one root, so the chip also fills in between.
      const full=want?clamp((have+(held[h]>0?.9:S.harvestCarry?.[h]||0))/want,0,1).toFixed(3):'0';if(n._w!==full){n._w=full;n.style.setProperty('--full',full);}
      if(n._v!==v){
        n._v=v;n.children[1].textContent=v;
        n.setAttribute('aria-label',h+' '+(want?'필요 '+want+'개 중 '+have+'개':have+'개'));
        const done=want>0&&have>=want;if(done&&n._f!==true&&n._f!==undefined){kick(n,'fill',760);sfx('star',2);}
        if(n._f!==done){n._f=done;n.classList.toggle('done',done);}
        n.classList.toggle('spare',!want);
      }
    });
  }
  function clock(){
    const h=S.day.harvest;if(!h)return;
    const left=Weather.remaining(),k=clamp(1-h.work/Math.max(1,h.base),0,1),ready=Weather.preparing(),n=Math.ceil(left);
    const st=scene.style,box=el('hvClock');
    if(scene._k!==k){scene._k=k;st.setProperty('--sun',k.toFixed(4));hud.style.setProperty('--sun',k.toFixed(4));st.setProperty('--rise',Math.sin(k*Math.PI).toFixed(4));hud.style.setProperty('--rise',Math.sin(k*Math.PI).toFixed(4));}
    flag(scene,'late',k>.62);flag(box,'late',k>.62);const held=Joy.fever()||Puzzle.still();flag(box,'held',held&&!h.closed);flag(box,'hurry',!ready&&!h.closed&&!held&&left<=5.2);
    text('hvSecs',h.closed?'':n);
    if(secs!==n){
      if(!ready&&secs>0&&n<=5&&n>0&&n<secs&&!paused()){sfx('tick',5-n);kick(box,'beat',420);kick(el('board')?.parentElement,'hvAlarm',420);}
      secs=n;
    }
  }
  // The five lanterns: how grand tonight's feast will be, and how far the next one is.
  function lanterns(){
    const f=Joy.feast(),box=el('hvFeast');
    [...box.children[1].children].forEach((n,i)=>{flag(n,'on',i<f.n);const v=i<f.n?1:i===f.n?f.k.toFixed(2):0;if(n._v!==v){n._v=v;n.style.setProperty('--k',v);}});
    if(text('hvFeastName',FEASTS[f.n]))box.setAttribute('aria-label','해넘이 잔치 등롱 '+f.of+'개 중 '+f.n+'개 · '+FEASTS[f.n]);
  }
  function lantern(n){
    if(!on)return;
    const node=el('hvFeast').children[1].children[n-1];kick(node,'lit',900);kick(el('hvFeast'),'got',500);sfx('star',Math.min(2,n-1));ribbon('등롱 '+n+'개 · 해넘이가 '+FEASTS[n]+'로 커집니다',1900);
    const r=node.getBoundingClientRect();boom.launch(r.left+r.width/2,r.top,1+(n>3));
  }
  /* 해넘이: the sky goes dark, every power that goes off sends a rocket up, and the takings are counted out loud. */
  function nightfall(){
    if(!on)return;const n=Joy.feast().n;
    document.body.classList.add('hvNight');festSum=null;tallyBox.className='hvTally';sum={coins:0,herbs:0,n};boom.dusk(1);shout(FEASTS[n],'해넘이 잔치 · 등롱 '+n+'개',Math.min(4,1+n));loudUntil=performance.now()+1300;
  }
  function round(frame){
    if(!on||!sum)return;
    shout(frame.all?'온 밭 풍년!':ROUNDS[Math.min(3,frame.wave)],frame.all?'밭이 통째로 터집니다':TURN[Math.min(3,frame.wave)]+' 판',2+Math.min(2,frame.wave));sfx(frame.all?'festival':'merge');if(typeof haptic==='function')haptic('combo');
  }
  function toast(frame){
    if(!on||!sum)return;
    sum.coins+=frame.coins||0;for(const v of Object.values(frame.gains||{}))sum.herbs+=v;
    tally('해넘이 잔치','+'+sum.coins+'냥','약재 +'+Math.floor(sum.herbs)+'개','t'+sum.n);
    const from=frame.triggered.length?frame.triggered:frame.removed.slice(0,1),many=frame.all?7:Math.min(from.length,1+Math.ceil(sum.n/2));
    for(let j=0;j<many;j++){const at=FieldBoard.spot(from[j%from.length]);if(at)boom.launch(at[0],at[1],frame.all||sum.n>3&&j%2===0?2:1,j*70);}
    if(frame.all){boom.flash(1);sfx('blast',1);if(typeof haptic==='function')haptic('success');}else if(frame.triggered.length)sfx('crackle');
  }
  // The last word: what tonight's feast was called and what it brought in.
  function curtain(){
    if(!on||!sum)return;
    const {n,coins,herbs}=sum,W=window.innerWidth;hideCall();shoutNow(n===5?'대풍이로다!':FEASTS[n],'엽전 +'+coins+'냥 · 약재 +'+Math.floor(herbs)+'개',Math.min(4,1+n),2200);tallyBox.className='hvTally';
    for(let j=0;j<1+2*n;j++)boom.launch(W*(.12+.76*Math.random()),window.innerHeight*.5,n>2&&j%3===0?2:1,j*(n>3?70:110));
    if(n>3)boom.flash(.7);sfx(n>2?'clear':'star',2);if(typeof haptic==='function')haptic('success');
  }
  let tallyBox=null;
  function tally(head,big,small,tier){
    const b=tallyBox;b.children[0].textContent=head;b.children[1].textContent=big;b.children[2].textContent=small;b.className='hvTally on '+tier;kick(b,'hop',220);
  }
  // During 신명 the herbs brought in are counted up in one figure, and the figure stays a moment when it ends.
  function feverSum(frame){
    if(frame.festival){festSum={n:0,last:0};return;}
    if(!festSum||sum)return;
    if(Joy.fever()||performance.now()<festSum.last+400){festSum.n+=frame.removed.length;festSum.last=performance.now();tally('','신명 '+festSum.n+'알','','fest'+(festSum.n>=177?' t5':festSum.n>=77?' t3':''));}
  }
  function feverOver(){
    if(!festSum||sum||Joy.fever()||Puzzle.busy()||!festSum.last)return;
    const n=festSum.n;festSum=null;setTimeout(()=>{if(!sum&&!festSum)tallyBox.className='hvTally';},700);if(n>=77)boom.volley(n>=177?5:3);
  }

  /* ── 불꽃: one sheet over the whole screen, drawn only while something burns ── */
  const boom=(()=>{
    const TINT=['#ffd35c','#ff7a5a','#8fd0ff','#b8ff9a','#fff3b0','#ff9de0'],rnd=(a,b)=>a+Math.random()*(b-a);
    let c=null,g=null,sparks=[],rockets=[],cores=[],white=0,dim=0,dark=0,at=0,live=false;
    function mount(home){c=document.createElement('canvas');c.id='hvBoom';c.setAttribute('aria-hidden','true');home.append(c);g=c.getContext('2d');}
    const room=()=>(thrifty()?90:420)-sparks.length;
    function launch(x,y,size=1,wait=0){
      if(still()||rockets.length>(thrifty()?4:24))return;
      const H=window.innerHeight,W=window.innerWidth;live=true;
      rockets.push({x,y,tx:Math.max(24,Math.min(W-24,x+rnd(-70,70))),ty:rnd(H*.06,Math.max(H*.14,Math.min(y-60,H*(dark?.5:.36)))),t:-wait/1000,d:rnd(.26,.4),size,c:TINT[Math.floor(Math.random()*TINT.length)]});
    }
    function volley(n,size=1){const W=window.innerWidth,y=parseFloat(document.body.style.getPropertyValue('--hv-y'))||160;for(let j=0;j<n;j++)launch(W*rnd(.1,.9),y+60,j===0?size:1,j*80);}
    function burst(r){
      const kind=r.size>1?2:Math.random()<.4?1:0,n=Math.min(room(),Math.round([30,26,46][kind]*(thrifty()?.4:1))),power=r.size>1?1.45:1;
      for(let j=0;j<n;j++){
        const a=j/n*6.283+rnd(-.08,.08),v=(kind===1?250:kind?rnd(90,330):rnd(70,290))*power;
        sparks.push({x:r.tx,y:r.ty,vx:Math.cos(a)*v,vy:Math.sin(a)*v-20,g:kind===2?150:90,q:kind===2?1.7:2.3,t:0,d:rnd(.6,.95)*(kind===2?1.5:1),w:rnd(2,3.8)*(r.size>1?1.25:1),c:kind===2?(j%3?'#ffdf80':r.c):j%4?r.c:'#fffbe0'});
      }
      cores.push({x:r.tx,y:r.ty,r:r.size>1?170:115,c:r.c,t:0});
    }
    function draw(t){
      if(!live)return;
      const W=window.innerWidth,H=window.innerHeight,dt=Math.min(.05,(t-at)/1000||0);at=t;
      if(c.width!==W||c.height!==H){c.width=W;c.height=H;}
      g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,W,H);
      dim+=(dark-dim)*Math.min(1,dt*4);if(dim>.02){g.globalAlpha=.32*dim;g.fillStyle='#070a20';g.fillRect(0,0,W,H);}
      if(white>.02){g.globalAlpha=Math.min(1,white);g.fillStyle='#fff3c8';g.fillRect(0,0,W,H);white*=Math.exp(-dt*7);}
      g.globalCompositeOperation='lighter';g.lineCap='round';
      for(let j=rockets.length-1;j>=0;j--){
        const r=rockets[j];r.t+=dt;if(r.t<0)continue;const k=Math.min(1,r.t/r.d),e=1-(1-k)*(1-k),e0=Math.max(0,e-.16),px=q=>r.x+(r.tx-r.x)*q,py=q=>r.y+(r.ty-r.y)*q;
        g.globalAlpha=.95;g.strokeStyle=r.c;g.lineWidth=3.2;g.beginPath();g.moveTo(px(e0),py(e0));g.lineTo(px(e),py(e));g.stroke();
        if(k>=1){rockets.splice(j,1);burst(r);}
      }
      for(let j=cores.length-1;j>=0;j--){
        const o=cores[j];o.t+=dt;const k=o.t/.34;if(k>=1){cores.splice(j,1);continue;}
        const r=o.r*(.35+.65*Math.sqrt(k)),q=g.createRadialGradient(o.x,o.y,0,o.x,o.y,r);q.addColorStop(0,'#fffbe6');q.addColorStop(.25,o.c);q.addColorStop(1,o.c+'00');g.globalAlpha=(1-k)*.85;g.fillStyle=q;g.fillRect(o.x-r,o.y-r,2*r,2*r);
      }
      for(let j=sparks.length-1;j>=0;j--){
        const s=sparks[j];s.t+=dt;const k=s.t/s.d;if(k>=1){sparks[j]=sparks[sparks.length-1];sparks.pop();continue;}
        const f=Math.exp(-s.q*dt);s.vx*=f;s.vy=s.vy*f+s.g*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
        g.globalAlpha=k<.55?1:(1-k)/.45*(.6+.4*Math.random());g.strokeStyle=s.c;g.lineWidth=s.w;g.beginPath();g.moveTo(s.x,s.y);g.lineTo(s.x-s.vx*.085,s.y-s.vy*.085-1);g.stroke();
      }
      g.globalAlpha=1;
      if(!rockets.length&&!sparks.length&&!cores.length&&white<=.02&&!dark&&dim<=.02){live=false;white=0;g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);}
    }
    return {mount,launch,volley,draw,dusk(k){dark=k;live=true;},flash(k){if(!still()){white=Math.max(white,k*.7);live=true;}},stop(){sparks=[];rockets=[];cores=[];white=dim=dark=0;if(live)g.clearRect(0,0,c.width,c.height);live=false;},count:()=>sparks.length};
  })();
  // The festival drum: how full it is, or how much of the festival is left.
  function joy(){
    const h=S.day.harvest,box=el('hvJoy'),fest=Joy.fever(),k=Joy.progress(),v=(k*100).toFixed(1)+'%';
    if(box._v!==v){box._v=v;box.style.setProperty('--k',v);box.setAttribute('aria-valuenow',Math.round(k*100));}
    if(document.body.classList.contains('hvFest')!==fest)document.body.classList.toggle('hvFest',fest);
    flag(box,'near',!fest&&k>.8);text('hvJoyNote',fest?'해가 멈춤 '+Math.ceil(h.fever)+'초':'');
    const dusk=!h.closed&&Joy.dusk();flag(el('hvPurse'),'twice',dusk);
    if(dusk&&duskTold!==h){duskTold=h;ribbon('해 질 녘 · 엽전이 두 배');}
  }
  // Until the player has merged two powers once, say so the first time two of them are out on the field.
  function teach(){
    if(planTold!==S.day.harvest&&!Weather.preparing()){planTold=S.day.harvest;const n=Plans.note('h');if(n){ribbon(n,2600);planUntil=performance.now()+2800;}}
    if(performance.now()<planUntil)return;
    if(S.meta.powersMerged||taught===S.day.harvest||Puzzle.busy()||S.puzzle===seenBoard||Weather.preparing())return;
    seenBoard=S.puzzle;if(S.puzzle.filter(p=>p.s).length<2)return;
    taught=S.day.harvest;ribbon('빛나는 약재끼리 맞바꾸면 힘이 합쳐집니다',2600);
  }
  // Tonight's chances with nothing but what lies in the cabinet now: every finished dose makes the number jump.
  let chanceKey='',chanceNow=0;
  function chance(have){
    const key=S.wave+'|'+have+'|'+S.units.length;
    if(key!==chanceKey){const rose=chanceKey.startsWith(S.wave+'|');chanceKey=key;const was=chanceNow;chanceNow=Math.round(100*Captain.odds(Captain.might(have)));if(rose&&chanceNow>was)kick(el('hvChance'),'got',900);}
    const b=el('hvChance');b.dataset.mood=chanceNow>=80?'safe':chanceNow>=50?'close':'risk';b.style.setProperty('--k',chanceNow+'%');text('hvChanceNum',chanceNow+'%');
  }
  function meters(){
    const h=S.day.harvest,need=Math.max(1,S.units.filter(u=>u.slot>=0&&u.slot<9&&u.hp>0).length),have=Math.min(need,Dosing.grown());
    const key=have+'/'+need;chance(have);
    if(el('hvPacks')._v!==key&&!(have>=need&&el('hvDoses')._j)){
      const was=el('hvPacks')._h;el('hvPacks')._v=key;el('hvPacks')._h=have;
      el('hvPacks').innerHTML=Array.from({length:Math.min(need,9)},(_,i)=>'<i class="'+(i<have?'on':'')+'"></i>').join('');text('hvDoseNum',key);
      flag(el('hvDoses'),'done',have>=need);if(was!==undefined&&have>was){kick(el('hvDoses'),'got',700);sfx('stamp');ribbon('약첩 '+have+'명분 완성 · 승산 '+chanceNow+'%');}
    }
    // With every dose ready the same gauge turns to the jars that the rest of the day fills.
    const jar=have>=need,box=el('hvDoses');flag(box,'jars',jar);
    if(jar){
      const p=Jars.progress(),key='j'+p.n+'|'+p.have;
      if(box._j!==key){
        if(box._n!==undefined&&p.n>box._n)kick(box,'got',700);box._n=p.n;box._j=key;
        el('hvPacks').innerHTML=Jars.icon+'<u style="--k:'+Math.round(100*p.have/p.need)+'%"></u>';el('hvPacks')._v='';text('hvDoseNum',p.n+(p.full?' 가득':'개'));
      }
    }else if(box._j){box._j='';box._n=undefined;el('hvDoseNum')._t='';el('hvPacks')._v='';}
    text('hvDoseName',jar?'탕약':'약첩');
    const link=el('hvLink'),count=h.linkCount||0;
    if(link._n!==count){link._n=count;[...link.querySelectorAll('i')].forEach((n,i)=>n.classList.toggle('on',i<count));if(count)kick(link,'got',300);}
    const v=count?Math.round(clamp((h.linkLeft||0)/5,0,1)*100)+'%':'0%';if(link._v!==v){link._v=v;link.style.setProperty('--left',v);}
    const b=Muster.bingo(),turns=Math.max(1,Muster.turnsOf(b)+Plans.mod('draw'));if(text('hvBingoNum',turns)&&b>lastBingo)kick(el('hvBingo'),'got',900);lastBingo=b;
    const way=Math.round(Muster.toward(b)*100),bar=el('hvBingoWay');if(bar._w!==way){bar._w=way;bar.style.setProperty('--way',way+'%');}
    const help=el('hvHelp'),used=h.skillUsed,turn=el('hvTurn');
    if(help.disabled!==!!(used||Weather.preparing()))help.disabled=!!(used||Weather.preparing());
    flag(help,'hot',!used&&!Weather.preparing()&&Weather.remaining()<8);
    const label=used?'두레 완료':'두레 +'+Weather.HELP+'초';if(help.children[1].textContent!==label)help.children[1].textContent=label;
    const can=!!Weather.canRotate(true),want=goals(),full=can&&pool().every(x=>(S.inventory[x]||0)>=(want[x]||0));if(turn.disabled===can)turn.disabled=!can;flag(turn,'hot',full);
    if(full&&told!==chipKey){told=chipKey;ribbon('이 이랑은 다 찼습니다 · 다음 이랑으로');}
    if(turnWish&&performance.now()>turnWish)turnWish=0;if(turnWish&&Weather.canRotate())openFurrow();
    const t2=h.turned?'이랑 완료':'다음 이랑';if(turn.children[1].textContent!==t2)turn.children[1].textContent=t2;
    if(el('hvHint').disabled!==Weather.preparing())el('hvHint').disabled=Weather.preparing();
  }
  function purse(){
    const now=Math.floor(S.gold);if(now<goldShown||performance.now()>goldHold)goldShown=now;
    text('hvGold',goldShown.toLocaleString('ko-KR'));
  }
  function rest(){
    const r=el('hvRest');if(r.hidden===userPaused)r.hidden=!userPaused;
    const leave=!Weather.preparing()&&!S.day.harvest.closed;if(el('hvLeave').hidden===leave)el('hvLeave').hidden=!leave;
    if(userPaused)text('hvRestInfo',Daybook.dayName(S.wave)+' 수확 · 해 지기까지 '+Math.ceil(Weather.remaining())+'초');
  }
  function paint(){
    if(!on||!S.day?.harvest)return;
    const spec=Weather.dayspec(S.day.harvest?.weather);
    layout();chips();clock();joy();lanterns();feverOver();meters();purse();rest();teach();
    text('hvNote',spec.name+' · '+Weather.tip(S.day.harvest.weather));
  }
  function hudTick(){
    const next=wanted();
    if(next!==on)toggle(next);
    if(on)paint();
  }

  /* ── 하늘: 비·눈·꽃가루가 산자락 위에서만 흩날린다 ── */
  function drawAir(t){
    const c=el('hvAir'),kind=S.day.harvest?.weather||'clear',w=window.innerWidth,h=Math.round(parseFloat(document.body.style.getPropertyValue('--hv-y'))||0);
    if(!h)return;
    const key=w+'x'+h+kind;if(key!==airSize){airSize=key;c.width=w;c.height=h;air=[];}
    if(still()){return;}
    if(t-airAt<(thrifty()?66:32))return;const dt=Math.min(.08,(t-airAt)/1000||0);airAt=t;
    const g=c.getContext('2d'),want=Math.round({rain:34,flood:46,snow:44,bumper:20,frost:20,drought:14}[kind]||12)*(thrifty()?.4:1);
    while(air.length<want)air.push({x:Math.random()*w,y:Math.random()*h,s:.5+Math.random(),p:Math.random()*6.3});
    g.clearRect(0,0,w,h);
    for(const p of air){
      if(kind==='rain'||kind==='flood'){p.y+=dt*(420+p.s*260);p.x-=dt*90;g.strokeStyle='rgba(226,246,255,'+(.3+p.s*.22)+')';g.lineWidth=.9;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x+2.6,p.y-11*p.s-5);g.stroke();}
      else if(kind==='snow'){p.y+=dt*(26+p.s*30);p.x+=Math.sin(t/900+p.p)*.5;g.fillStyle='rgba(255,255,255,'+(.55+p.s*.3)+')';g.beginPath();g.arc(p.x,p.y,1+p.s*1.3,0,6.3);g.fill();}
      else{
        const gold=kind==='bumper',cold=kind==='frost',dust=kind==='drought';p.y+=dt*(gold?20:cold?8:dust?-6:-7)*p.s;p.x+=dt*(dust?34:10)*p.s;
        g.globalAlpha=(gold?.95:.75)*(.45+.55*Math.sin(t/520+p.p));g.fillStyle=gold?'#ffd95e':cold?'#e8fbff':dust?'#d9a763':'#fff3bf';
        if(gold){g.save();g.translate(p.x,p.y);g.rotate(t/700+p.p);g.beginPath();g.ellipse(0,0,3.4*p.s+1,1.5*p.s+.6,0,0,6.3);g.fill();g.restore();}else{g.beginPath();g.arc(p.x,p.y,.8+p.s,0,6.3);g.fill();}
        g.globalAlpha=1;
      }
      if(p.y>h+12){p.y=-10;p.x=Math.random()*(w+60);}if(p.y<-14){p.y=h;p.x=Math.random()*w;}if(p.x<-12)p.x=w+8;if(p.x>w+14)p.x=-8;
    }
  }
  function draw(t){if(on&&!document.hidden){if(!paused()){drawAir(t);boom.draw(t);}}}

  /* ── 거둔 약재가 판에서 위 칸으로, 엽전은 주머니로 ── */
  function fly(img,from,to,ms,delay,done,cls=''){
    const n=document.createElement('i');n.className='hvFly '+cls;if(img)n.append(img);document.body.append(n);flying++;
    const end=()=>{if(!n.isConnected)return;n.remove();flying=Math.max(0,flying-1);done?.();};
    const bend=(from[0]<to[0]?-1:1)*(18+Math.random()*34),mx=(from[0]+to[0])/2+bend,my=(from[1]+to[1])/2-10;
    const at=(x,y,s,r)=>'translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) scale('+s+') rotate('+r+'deg)';
    n.style.transform=at(from[0],from[1],1,0);
    if(typeof n.animate!=='function'){end();return;}
    n.animate([{transform:at(from[0],from[1],1,0),opacity:0},{transform:at(from[0]+bend*.25,from[1]-16,1.25,-8),opacity:1,offset:.18},{transform:at(mx,my,1.05,12),offset:.55},{transform:at(to[0],to[1],.52,0),opacity:1}],{duration:ms,delay,easing:'cubic-bezier(.42,.02,.6,1)',fill:'both'});
    setTimeout(end,ms+delay+20);
  }
  // One cascade step: its herbs leave the board together and are counted when they land.
  function reap(frame,prev){
    if(!on)return;
    const list=pool(),slow=thrifty()||still(),gains=frame.gains||{};feverSum(frame);
    // Several tiles make one root: the herbs always fly, and the count moves when a whole root has come in.
    for(const h of Object.keys(frame.picked||gains)){
      const n=gains[h]||0;
      const k=list.indexOf(h),chip=el('hvNeeds').children[k];if(!chip)continue;
      const cells=frame.removed.filter(i=>prev[i].h===h);if(!cells.length)continue;
      const count=slow?1:Math.min(cells.length,flying>16?1:3),r=chip.children[0].getBoundingClientRect(),to=[r.left+r.width/2,r.top+r.height/2];
      let rest=n;held[h]=(held[h]||0)+n;
      for(let j=0;j<count;j++){
        const part=j===count-1?rest:Math.max(0,Math.round(n/count));rest-=part;
        const from=FieldBoard.spot(cells[Math.floor(j*cells.length/count)]);if(!from){held[h]-=part;continue;}
        const img=FieldBoard.icon(h).cloneNode();
        fly(img,from,to,still()?200:470+Math.random()*90,j*55,()=>{
          held[h]=Math.max(0,(held[h]||0)-part);shown[h]=Math.min(S.inventory[h]||0,(shown[h]||0)+part);kick(chip,'got',240);if(on)chips();
        });
      }
    }
    const coins=frame.coins||0;
    if(coins>0){
      goldHold=performance.now()+900;const mid=FieldBoard.spot(frame.removed[Math.floor(frame.removed.length/2)])||[window.innerWidth/2,window.innerHeight/2],c=el('hvPurse').querySelector('.nsCoin').getBoundingClientRect();
      const n=slow?1:Math.min(5,1+Math.floor(coins/2));let left=coins;
      for(let j=0;j<n;j++){const part=j===n-1?left:Math.floor(coins/n);left-=part;fly(null,[mid[0]+(Math.random()-.5)*30,mid[1]],[c.left+c.width/2,c.top+c.height/2],still()?200:560,70+j*60,()=>{goldShown=Math.min(Math.floor(S.gold),goldShown+part);if(!on)return;text('hvGold',goldShown.toLocaleString('ko-KR'));kick(el('hvPurse'),'got',240);sfx('chink',j);},'coin');}
    }
  }
  function hideCall(){clearTimeout(callTimer);clearTimeout(noteTimer);if(call)call.className='hvCall';const r=el('hvRibbon');if(r)r.className='hvRibbon';}
  // The crowd's shouts of a farm song answer each cascade.
  // One move that clears a great part of the field gets its own shout, whatever set it off.
  function cheer(depth,ids,total=0){
    if(!call)return;
    if(depth===1)bigTold=0;
    const big=BIG.find(([n])=>total>=n);
    if(big&&big[0]>bigTold){bigTold=big[0];boom.volley(big[2]-1,big[2]>3?2:1);if(performance.now()>=loudUntil){shoutNow(big[1],total+'알 한꺼번에',big[2],900);if(big[2]>2)sfx('fever');return;}}
    if(depth<2)return;
    const tier=depth>=7?4:depth>=5?3:depth>=4?2:depth>=3?1:0;
    // Two in a row happens all the time: a small word by the herbs is enough, and the board stays clear.
    if(!tier){FieldBoard.word(ids,'좋다!',true,-.62);return;}
    // A named event (a merge, the festival, the last light) is not talked over by the next cascade.
    if(performance.now()<loudUntil){FieldBoard.word(ids,depth+'연쇄',true,-.62);return;}
    shoutNow(CALLS[Math.min(CALLS.length-1,depth)],depth+'연쇄 · '+total+'알',tier,950+tier*120);
    if(depth===4||depth===6)sfx('fever');
  }
  function shoutNow(head,sub,tier,ms){
    call.children[0].textContent=head;call.children[1].textContent=sub;
    call.className='hvCall';void call.offsetWidth;call.className='hvCall show t'+tier+(head.length>4?' long':'');
    clearTimeout(callTimer);callTimer=setTimeout(()=>{call.className='hvCall';},ms);
  }
  function shout(head,sub,tier=3,sky=0){if(!on||!call)return;if(sky)boom.volley(sky,sky>3?2:1);loudUntil=performance.now()+800;shoutNow(head,sub,tier,1300);}
  // A midday bowl flies up to the sun and holds it there a little longer.
  function fed(seconds,i){
    if(!on)return;
    const from=FieldBoard.spot(i)||[window.innerWidth/2,window.innerHeight/2],r=el('hvClock').getBoundingClientRect();
    fly(FieldBoard.bowlPicture(),from,[r.left+r.width/2,r.top+r.height/2],still()?200:620,0,()=>{if(on)plus(seconds);},'meal');
    ribbon('새참 · 해가 '+seconds+'초 더 머뭅니다');
  }
  function plus(seconds){el('hvClock').dataset.plus='+'+seconds;kick(el('hvClock'),'plus',900);}
  function ribbon(msg,ms=1700){
    const r=el('hvRibbon');if(!r)return false;r.textContent=msg;r.style.animationDuration=ms+'ms';r.className='hvRibbon';void r.offsetWidth;r.className='hvRibbon show';
    clearTimeout(noteTimer);noteTimer=setTimeout(()=>{r.className='hvRibbon';},ms);return true;
  }
  function note(msg){return on?ribbon(msg):false;}

  /* ── 단추 ── */
  function hint(){if(paused())return;if(Puzzle.hint())kick(el('hvHint'),'fired',420);}
  function help(){
    if(!Weather.skill()){return;}
    kick(el('hvHelp'),'fired',620);plus(Weather.HELP);ribbon('두레꾼이 왔습니다 · 해가 '+Weather.HELP+'초 더 머뭅니다');sfx('drum');paint();
  }
  function openFurrow(){turnWish=0;if(Weather.rotateField()){kick(el('hvTurn'),'fired',620);chipKey='';ribbon('새 이랑을 열었습니다');sfx('whoosh');paint();}}
  // Leaving early from the pause card: the sun goes down now, and the last light still plays.
  function finish(){if(userPaused)togglePause();Weather.finish();}
  // Pressed in the middle of a cascade, the next furrow opens as soon as the board is still.
  function turn(){if(Weather.canRotate())openFurrow();else if(Weather.canRotate(true)){turnWish=performance.now()+2500;kick(el('hvTurn'),'fired',420);}}
  return {hud:hudTick,draw,active:()=>on,wanted,lantern,nightfall,round,toast,curtain,FEASTS,sparks:()=>boom.count(),reap,cheer,shout,fed,note,hint,help,turn,finish,pictures:[VALLEY],resize(){size='';if(on)paint();}};
})();

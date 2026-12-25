/* 첫 화면과 짧은 서막.
   그림은 scripts/title_art.py가 저장소에 있는 전장 그림과 인물 그림으로 만든 층이고, 여기서는 그 층을 겹쳐 움직인다.
   게임 상태는 읽기만 한다. 시작을 누르면 화면에서 통째로 치워 이후에는 아무 일도 하지 않는다. */
const TitleScreen=(()=>{
  const ART={sky:"@@asset(src/assets/title/sky.webp)@@",ghost:"@@asset(src/assets/title/ghost.webp)@@",gate:"@@asset(src/assets/title/gate.webp)@@",back:"@@asset(src/assets/title/back.webp)@@",front:"@@asset(src/assets/title/front.webp)@@",mist:"@@asset(src/assets/title/mist.webp)@@",logo:"@@asset(src/assets/title/logo.webp)@@"};
  // The layers share a 1440 x 2340 stage. The soldiers' feet stand on row FEET; a phone shows the middle 1080 columns.
  const FEET=1830,HEAD=735;
  let root=null,stage=null,live=false,busy=false,done=null,scene=-1,raf=0,fx=null,geo=null,shotAt=0;
  const tilt={x:0,y:0,tx:0,ty:0};
  const el=id=>document.getElementById(id);
  const still=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const thrifty=()=>typeof CombatFX!=='undefined'&&CombatFX.thrifty();
  const play=(key,n)=>{if(typeof sfx==='function')sfx(key,n);};

  /* ── 서막: 같은 무대에서 카메라만 옮긴다. at은 무대 좌표, zoom은 배율, y는 화면에서 놓일 높이 ── */
  const SCENES=[
    {at:[720,1420],zoom:1.55,y:.40,mood:'calm',who:'실록에 남은 일',text:['순조 21년 가을,','서쪽 변방의 괴질이 도성에 번지고','여러 도로 퍼졌다.']},
    {at:[640,900],zoom:1.36,y:.36,mood:'dread',sound:'boss',who:'지어낸 이야기',text:['사또와 관원들을 묻은 밤,','무덤 쪽에서 다시','북소리가 났다.']},
    {at:[720,1500],zoom:1.6,y:.42,mood:'home',who:'솔재현 약방',text:['열병에 쓰러진 서양인 선교사를','탕약으로 살린 뒤, 나는 조선에서','처음 믿는 의원이 되었다.']},
    {at:[700,1560],zoom:1.72,y:.42,mood:'home',who:'1821년, 솔재현 약방',text:['“나리, 죽은 이들이','나루를 건넙니다.”','빈 관아의 인장이 약방으로 왔다.']},
    {at:[720,1400],zoom:1,y:null,mood:'all',sound:'stamp',who:'할 일',text:['낮에는 약재를 거두고','밤에는 주술귀를 막는다.']}
  ];

  function markup(first){
    const layer=(name,extra='')=>'<i class="tsLayer ts-'+name+'" style="background-image:url('+(ART[name]||ART.mist)+')'+extra+'"></i>';
    return '<div class="tsWide" style="background-image:url('+(window.CAMPAIGN_LANDSCAPES?.fortress||'')+')"></div>'+
      '<div class="tsStage" id="tsStage">'+layer('sky')+layer('mistA')+layer('ghost')+'<i class="tsEyes"></i>'+layer('mistB')+layer('gate')+layer('back')+layer('front')+'</div>'+
      '<canvas id="tsSparks" aria-hidden="true"></canvas><div class="tsShade"></div>'+
      '<img class="tsLogo" id="tsLogo" alt="한약BANG!" src="'+ART.logo+'">'+
      '<div class="tsMenu" id="tsMenu"><p class="tsSub"><span>백귀본초</span><i></i><b>신사괴질</b></p>'+
      '<button type="button" class="tsGo" id="tsGo" onclick="TitleScreen.go()"><b>'+(first?'시작하기':'이어하기')+'</b><small>'+(first?'첫날 밤부터 약방을 지킵니다':SaveRoom.where(S))+'</small></button>'+
      '<div class="tsRow tsMain">'+(first?'':'<button type="button" onclick="SaveRoom.fresh()">처음부터 하기</button>')+'<button type="button" onclick="SaveRoom.open()">불러오기</button></div>'+
      '<div class="tsRow"><button type="button" id="tsSound" onclick="TitleScreen.sound()"></button>'+(first?'':'<button type="button" onclick="TitleScreen.tale()">서막 다시 보기</button>')+'</div></div>'+
      '<section class="tsRoom" id="tsRoom" role="dialog" aria-labelledby="tsRoomName" hidden></section>'+
      '<div class="tsTale" id="tsTale" hidden><button type="button" class="tsSkip" onclick="TitleScreen.finish()">건너뛰기</button>'+
      '<button type="button" class="tsNext" onclick="TitleScreen.next()" aria-label="다음 장면"><span class="tsWords" id="tsWords" aria-live="polite"></span><span class="tsDots" id="tsDots"></span><em id="tsMore">화면을 누르면 넘어갑니다</em></button></div>';
  }
  function mark(){
    const off=typeof Sound!=='undefined'&&Sound.muted();
    el('tsSound').innerHTML=(off?'소리 꺼짐':'소리 켜짐');el('tsSound').classList.toggle('off',off);
  }
  function sound(){soundSwitch('mute');mark();}

  /* ── 배치 ── */
  function place(){
    if(!root)return;
    const w=innerWidth,h=innerHeight,wide=w>h*.95;
    let k,left,top;
    root.classList.toggle('wide',wide);
    if(wide){k=h/1500;left=w*.69-720*k;top=h-1935*k;}
    else{const menu=Math.min(266,h*.33);k=Math.max(w/1440,Math.min(w/1080,(h-menu)/1540));left=w/2-720*k;top=h-menu-FEET*k;}
    geo={w,h,k,left,top,wide};
    stage.style.left=left+'px';stage.style.top=top+'px';root.style.setProperty('--k',k+'px');
    const logo=el('tsLogo');
    if(!wide){const safe=parseFloat(getComputedStyle(root).paddingTop)||0,room=top+HEAD*k-safe-8;logo.style.width=Math.round(Math.max(170,Math.min(w*.86,room*1040/600)))+'px';}
    else logo.style.width='';
    fx?.size();camera(scene,true);
  }
  // Moves the whole stage so that one of its points sits in the upper middle of the screen.
  function camera(n,cut=false){
    if(!geo)return;
    const c=SCENES[n],{w,h,k,left,top}=geo;let s=1,x=0,y=0;
    if(c&&c.zoom>1){
      s=c.zoom;x=(geo.wide?w*.5:w/2)-left-c.at[0]*k*s;y=h*c.y-top-c.at[1]*k*s;
      x=Math.min(-left,Math.max(w-left-1440*k*s,x));
    }
    if(cut)stage.style.transition='none';
    stage.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) scale('+s+')';
    if(cut){void stage.offsetWidth;stage.style.transition='';}
  }

  /* ── 불티와 떠도는 불빛 ── */
  function sparks(){
    const canvas=el('tsSparks'),g=canvas.getContext?.('2d');if(!g)return null;
    let w=0,h=0,last=0;const list=[],bursts=[];
    const dot=(rgb,core)=>{const c=document.createElement('canvas');c.width=c.height=64;const p=c.getContext('2d'),r=p.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,core);r.addColorStop(.18,'rgba('+rgb+',.85)');r.addColorStop(.5,'rgba('+rgb+',.22)');r.addColorStop(1,'rgba('+rgb+',0)');p.fillStyle=r;p.fillRect(0,0,64,64);return c;};
    const ember=dot('255,138,60','#fff3cf'),wisp=dot('96,196,255','#eafcff'),R=Math.random;
    const seed=(p,fresh)=>{p.x=R()*w;p.y=fresh?R()*h:h*(.62+.45*R());p.s=(.7+R()*R()*2.6);p.v=16+R()*34;p.a=R()*6.3;p.life=fresh?R():0;p.pace=.10+R()*.14;return p;};
    function size(){const d=Math.min(1.5,window.devicePixelRatio||1);w=innerWidth;h=innerHeight;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);g.setTransform(d,0,0,d,0,0);}
    size();for(let i=0;i<(thrifty()?16:44);i++)list.push(seed({},true));
    const wisps=[0,1,2,3].map(i=>({x:.14+.25*i,y:.52+.07*(i%2),a:i*1.9}));
    function draw(t){
      const dt=Math.min(.05,(t-last)/1000||0);last=t;g.clearRect(0,0,w,h);g.globalCompositeOperation='lighter';
      for(const p of list){
        p.life+=dt*p.pace;if(p.life>=1)seed(p);
        p.a+=dt*1.6;p.y-=p.v*dt;p.x+=Math.sin(p.a)*9*dt+5*dt;
        g.globalAlpha=Math.sin(Math.PI*p.life)*(.55+.45*Math.sin(p.a*3.1));if(!(g.globalAlpha>.02))continue;
        const r=p.s*4.4;g.drawImage(ember,p.x-r,p.y-r,r*2,r*2);
      }
      const s=t/1000;
      for(const p of wisps){
        const x=(p.x+.055*Math.sin(s*.31+p.a))*w,y=(p.y+.022*Math.sin(s*.7+p.a*2))*h,r=(9+2.4*Math.sin(s*5.3+p.a))*2.1;
        g.globalAlpha=.34+.2*Math.sin(s*1.3+p.a*3);g.drawImage(wisp,x-r,y-r*1.25,r*2,r*2.5);
      }
      for(let i=bursts.length-1;i>=0;i--){
        const b=bursts[i];b.t+=dt;if(b.t>.7){bursts.splice(i,1);continue;}
        b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=240*dt;g.globalAlpha=1-b.t/.7;const r=b.r*(1-b.t*.7);g.drawImage(ember,b.x-r,b.y-r,r*2,r*2);
      }
      g.globalAlpha=1;g.globalCompositeOperation='source-over';
    }
    const burst=(x,y)=>{for(let i=0;i<22;i++){const a=R()*6.3,v=60+R()*220;bursts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,r:6+R()*9,t:0});}};
    return {size,draw,burst};
  }
  function loop(t){
    if(!root||!live)return;
    raf=requestAnimationFrame(loop);
    if(document.hidden)return;
    fx?.draw(t);
    tilt.x+=(tilt.tx-tilt.x)*.06;tilt.y+=(tilt.ty-tilt.y)*.06;
    if(Math.abs(tilt.tx-tilt.x)+Math.abs(tilt.ty-tilt.y)>.004){stage.style.setProperty('--tx',tilt.x.toFixed(3));stage.style.setProperty('--ty',tilt.y.toFixed(3));}
  }
  const lean=(x,y)=>{tilt.tx=Math.max(-1,Math.min(1,x));tilt.ty=Math.max(-1,Math.min(1,y));};
  const sway=e=>{if(e.gamma!=null)lean(e.gamma/24,((e.beta||0)-42)/30);};
  const hover=e=>{if(e.pointerType==='mouse')lean(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1);};
  // Touching the picture scatters small sparks; it changes nothing.
  const poke=e=>{
    if(e.target.closest?.('button,.tsRoom'))return;
    const now=Date.now();if(now-shotAt<160||scene>=0)return;shotAt=now;
    fx?.burst(e.clientX,e.clientY);play('glint');root.classList.remove('hit');void root.offsetWidth;root.classList.add('hit');
  };

  /* ── 흐름 ── */
  function show(options={}){
    const next=options.done||(()=>{});
    // Old engines and test doubles have no layout to show it on.
    if(live||!window.matchMedia?.('(min-width: 1px)').matches||!document.body?.append){next();return false;}
    done=next;live=true;busy=false;scene=-1;
    root=document.createElement('div');root.id='titleScreen';root.className='ts'+(still()?' still':'')+(thrifty()?' thrifty':'');
    root.tabIndex=-1;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','한약BANG! 첫 화면');
    root.innerHTML=markup(!S.meta.readChronicle);document.body.append(root);stage=el('tsStage');mark();
    if(!still())fx=sparks();
    place();
    addEventListener('resize',place);
    if(!still()){addEventListener('deviceorientation',sway);root.addEventListener('pointermove',hover);}
    root.addEventListener('pointerdown',poke);
    const ready=Object.values(ART).map(src=>{const im=new Image();im.src=src;return im.decode?im.decode().catch(()=>{}):Promise.resolve();});
    const began=Date.now();
    Promise.race([Promise.all(ready),new Promise(ok=>setTimeout(ok,4500))]).then(()=>setTimeout(()=>{
      if(!root)return;root.classList.add('on');document.getElementById('splash')?.remove();
      if(!still())raf=requestAnimationFrame(loop);
      root.focus({preventScroll:true});if(options.story)tale();
    },Math.max(0,120-(Date.now()-began))));
    return true;
  }
  // The room for loading and beginning again lies over the menu; called without markup it closes.
  function room(name,html){
    if(!root||busy)return;
    const box=el('tsRoom'),was=!box.hidden,from=box.querySelector('.tsRoomBody')?.scrollTop||0;
    box.hidden=!html;el('tsMenu').inert=!!html;root.classList.toggle('roomy',!!html);
    if(!html){box.innerHTML='';root.focus({preventScroll:true});return;}
    box.innerHTML='<header><h2 id="tsRoomName" tabindex="-1">'+name+'</h2><button type="button" onclick="SaveRoom.reset();TitleScreen.room()" aria-label="닫기">'+icon('close')+'</button></header><div class="tsRoomBody">'+html+'</div>';
    if(was)box.querySelector('.tsRoomBody').scrollTop=from;else el('tsRoomName').focus({preventScroll:true});
  }
  // The phone's back button and Escape close the room first.
  function back(){if(!root||el('tsRoom').hidden)return false;SaveRoom.reset();room();return true;}
  function go(){
    if(!root||busy)return;busy=true;
    // The first touch wakes the sound engine, so the entrance waits a moment for it.
    setTimeout(()=>play('enter'),130);if(typeof haptic==='function')haptic('success');
    if(!S.meta.readChronicle)tale();else finish();
  }
  function tale(){
    // While the picture sinks away the screen is still live but its root is gone; a second tap must not start the tale twice.
    if(!root||root.classList.contains('story'))return;room();busy=true;
    root.classList.add('story');el('tsMenu').inert=true;el('tsTale').hidden=false;scene=-1;
    el('tsDots').innerHTML=SCENES.map(()=>'<i></i>').join('');
    setTimeout(next,still()?0:380);
  }
  function next(){
    if(!root)return;
    if(++scene>=SCENES.length){finish();return;}
    const c=SCENES[scene],last=scene===SCENES.length-1;
    root.dataset.mood=c.mood;camera(scene);
    el('tsWords').innerHTML='<small>'+c.who+'</small>'+c.text.map((line,i)=>'<span style="--i:'+i+'">'+line+'</span>').join('');
    [...el('tsDots').children].forEach((d,i)=>d.classList.toggle('on',i<=scene));
    el('tsMore').textContent=last?'첫날 새벽으로':'화면을 누르면 넘어갑니다';el('tsTale').classList.toggle('last',last);
    if(c.sound)setTimeout(()=>play(c.sound),scene?180:0);
  }
  function finish(now=false){
    if(!root||!live)return;
    // The picture sinks into the dark first, and the game comes up from it, so the two never show through each other.
    const old=root;busy=true;root=null;old.inert=true;old.classList.add('dim');play('whoosh');
    S.meta.readChronicle=true;
    if(now||still())part(old,0);else setTimeout(part,430,old,620);
  }
  function part(old,fade){
    if(!live)return;live=false;
    cancelAnimationFrame(raf);removeEventListener('resize',place);removeEventListener('deviceorientation',sway);
    const call=done;stage=null;fx=null;done=null;scene=-1;
    if(typeof saveGame==='function')saveGame();
    call?.();old.classList.add('leave');setTimeout(()=>old.remove(),fade);
  }
  // For automated play and layout checks: straight to the game.
  function skip(){if(root){const old=root;finish(true);old.remove();}document.getElementById('splash')?.remove();}
  return {show,room,back,go,next,tale,finish,skip,sound,open:()=>live,art:ART,pictures:Object.values(ART)};
})();

/* 윷 날씨의 앞마당. 멍석 위에서 가락 네 개를 입체로 굴려 보여 준다.
   어느 면이 나왔는지는 weather.js가 이미 정해 저장했고, 여기서는 그 면이 위로 오도록 눕힐 뿐이다.
   저장값과 시드 난수는 건드리지 않는다. 폰 세로 화면(src/day-stage.js)에서만 쓴다. */
const YutScene=(()=>{
  const TAU=Math.PI*2,TILT=.96,DIST=7.4,SIN=Math.sin(TILT),COS=Math.cos(TILT);
  const HALF=1.04,FAT=.235,DEEP=.92,MATX=2.5,MATZ=1.9;
  // Flight, then a short hop, then the flat ones are counted aloud, then the word.
  const GRAB=.14,LAND=[.66,.76,.71,.83],HOP=.17,CALM=1.12,BEAT=.12;
  const COUNT=['하나','둘','셋','넷'];
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,k)=>a+(b-a)*k;
  const smooth=k=>k*k*(3-2*k);
  let c=null,g=null,W=0,H=0,dpr=1,horizon=0,floor=0,unit=70,cx=0,cy=0;
  let yard=null,yardKey='',clock=0,playing=false,shown=false,seen='',rest=[],from=[],pose=[],heard=[],dust=[],drops=[],jolt=0,mood='',moodAt=0,slamAt=0,onSlam=null;

  const eco=()=>typeof CombatFX!=='undefined'&&CombatFX.thrifty();
  const still=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function dice(seed){let n=seed>>>0;return()=>{n=(n+0x6d2b79f5)>>>0;let t=Math.imul(n^n>>>15,n|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}

  /* ── 카메라: 마당을 비스듬히 내려다본다. x 오른쪽, y 위, z 보는 사람 쪽 ── */
  function at(x,y,z){const k=unit*DIST/(DIST-y*SIN-z*COS);return [cx+x*k,cy-(y*COS-z*SIN)*k,k];}
  const EYE=[0,DIST*SIN,DIST*COS],LIGHT=(()=>{const v=[-.52,.76,.39],n=Math.hypot(...v);return v.map(a=>a/n);})();

  /* ── 가락 하나: 반달꼴 단면을 길이로 뽑은 나무. 평평한 쪽이 배, 둥근 쪽이 등 ── */
  const RAILS=11,RIBS=[-1,-.93,-.7,-.3,.3,.7,.93,1];
  const girth=u=>FAT*(1-.07*u*u-.2*u**10);
  function frameOf(p){
    const cr=Math.cos(p.roll),sr=Math.sin(p.roll),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch),ca=Math.cos(p.yaw),sa=Math.sin(p.yaw);
    return (a,b,h)=>{const b1=b*cr-h*sr,h1=b*sr+h*cr,a2=a*cp-h1*sp,h2=a*sp+h1*cp;return [a2*ca-b1*sa,h2,a2*sa+b1*ca];};
  }
  function paintOf(n,v,base,shine){
    const d=Math.max(0,n[0]*LIGHT[0]+n[1]*LIGHT[1]+n[2]*LIGHT[2]);
    const h=[LIGHT[0]+v[0],LIGHT[1]+v[1],LIGHT[2]+v[2]],m=Math.hypot(...h)||1,s=Math.pow(Math.max(0,(n[0]*h[0]+n[1]*h[1]+n[2]*h[2])/m),26)*shine;
    const k=.5+.1*n[1]+.56*d;
    return 'rgb('+base.map(x=>Math.round(clamp(x*k+255*s,0,255))).join()+')';
  }
  function trace(points,close=true){g.beginPath();points.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));if(close)g.closePath();}
  function stick(p,i,glow){
    const turn=frameOf(p),place=v=>[p.x+v[0],p.y+v[1],p.z+v[2]],spot=(a,b,h)=>at(...place(turn(a,b,h)));
    const sight=(a,b,h)=>{const q=place(turn(a,b,h)),v=[EYE[0]-q[0],EYE[1]-q[1],EYE[2]-q[2]],m=Math.hypot(...v)||1;return v.map(x=>x/m);};
    const faces=[],facing=(n,v)=>n[0]*v[0]+n[1]*v[1]+n[2]*v[2]>0;
    const rail=q=>RIBS.map(u=>{const r=girth(u);return spot(u*HALF,r*Math.cos(q),-r*DEEP*Math.sin(q));});
    const rails=Array.from({length:RAILS+1},(_,j)=>rail(Math.PI*j/RAILS));
    for(let j=0;j<RAILS;j++){
      const q=Math.PI*(j+.5)/RAILS,n=turn(0,Math.cos(q),-Math.sin(q)),v=sight(0,FAT*Math.cos(q),-FAT*Math.sin(q));
      if(facing(n,v))faces.push([[...rails[j],...rails[j+1].slice().reverse()],paintOf(n,v,[134,78,40],.42)]);
    }
    const up=turn(0,0,1),upSight=sight(0,0,0),belly=facing(up,upSight);
    if(belly)faces.push([[...rails[0],...rails[RAILS].slice().reverse()],paintOf(up,upSight,[250,221,166],.12)]);
    const ends=[];
    for(const s of [-1,1]){
      const n=turn(s,0,0),v=sight(s*HALF,0,-FAT*.4);
      if(facing(n,v)){const tip=rails.map(r=>r[s<0?0:RIBS.length-1]);ends.push([tip,paintOf(n,v,[222,174,112],.05),s]);}
    }
    g.lineJoin='round';g.lineCap='round';
    const all=[...faces,...ends],scale=at(p.x,p.y,p.z)[2]/70;
    if(glow>0){g.save();g.globalAlpha=glow;g.strokeStyle='#ffe58a';g.lineWidth=11*scale;for(const f of all){trace(f[0]);g.stroke();}g.restore();}
    g.strokeStyle='#26140a';g.lineWidth=3.6*scale;for(const f of all){trace(f[0]);g.stroke();}
    for(const f of faces){trace(f[0]);g.fillStyle=g.strokeStyle=f[1];g.lineWidth=.7;g.fill();g.stroke();}
    for(const [tip,fill,s] of ends){
      trace(tip);g.fillStyle=fill;g.fill();g.strokeStyle='rgba(96,56,24,.55)';g.lineWidth=.9*scale;
      for(const k of [.68,.38]){trace(Array.from({length:7},(_,j)=>{const q=Math.PI*j/6,r=girth(1)*k;return spot(s*HALF,r*Math.cos(q),-r*DEEP*Math.sin(q)-FAT*.06);}),false);g.stroke();}
    }
    if(belly){
      // Grain, a bright near edge and, on the marked stick, the red cross that makes a 백도.
      g.strokeStyle='rgba(154,100,46,.34)';g.lineWidth=1*scale;
      for(const [b,w] of [[-.52,.05],[-.16,-.04],[.2,.05],[.56,-.03]]){trace(RIBS.map((u,j)=>spot(u*HALF*.94,girth(u)*(b+w*Math.sin(j*1.7+i)),0)),false);g.stroke();}
      g.strokeStyle='rgba(255,249,222,.75)';g.lineWidth=1.3*scale;trace(rails[0].slice(1,-1),false);g.stroke();
      if(i===0){
        g.strokeStyle='#b3261a';g.lineWidth=4.4*scale;const r=FAT*.56,a=.17;
        trace([spot(-a,-r,0),spot(a,r,0)],false);g.stroke();trace([spot(-a,r,0),spot(a,-r,0)],false);g.stroke();
        for(const u of [-.62,.62]){const o=spot(u*HALF,0,0);g.fillStyle='#b3261a';g.beginPath();g.arc(o[0],o[1],2.5*scale,0,TAU);g.fill();}
      }
    }
    // The three crosses burnt into the round back.
    g.strokeStyle='#ffdf9f';g.lineWidth=2.7*scale;
    const groove=(u0,q0,u1,q1)=>{
      let open=false;g.beginPath();
      for(let j=0;j<=6;j++){
        const k=j/6,u=mix(u0,u1,k),q=Math.PI*mix(q0,q1,k),r=girth(u)*1.01,n=turn(0,Math.cos(q),-Math.sin(q));
        if(!facing(n,sight(u*HALF,r*Math.cos(q),-r*Math.sin(q)))){open=false;continue;}
        const o=spot(u*HALF,r*Math.cos(q),-r*DEEP*Math.sin(q));open?g.lineTo(o[0],o[1]):g.moveTo(o[0],o[1]);open=true;
      }
      g.stroke();
    };
    for(const u of [-.5,0,.5]){groove(u-.13,.24,u+.13,.76);groove(u-.13,.76,u+.13,.24);}
    for(const u of [-.82,.82])groove(u,.1,u,.9);
  }
  function shade(p){
    const v=frameOf(p)(HALF*.94,0,0),k=1/LIGHT[1];
    const foot=s=>{const x=p.x+s*v[0],y=Math.max(0,p.y+s*v[1]),z=p.z+s*v[2];return at(x-LIGHT[0]*k*y,0,z-LIGHT[2]*k*y);};
    const a=foot(-1),b=foot(1),high=clamp(p.y/3,0,1),wide=FAT*1.8*(a[2]+b[2])/2;
    g.lineCap='round';
    for(const [w,o] of [[1.55+high,.12],[1.2+high*.5,.17],[.92,.24]]){
      g.strokeStyle='rgba(48,24,6,'+(o*(1-high*.62)).toFixed(3)+')';g.lineWidth=wide*w;
      g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();
    }
  }

  /* ── 던지기: 손에서 솟아 돌다가 멍석에 떨어지고, 한 번 튀며 뒤집힌다 ── */
  function settle(sticks,salt){
    const r=dice(salt);
    return [0,1,2,3].map(i=>({x:(i-1.5)*1.06+(r()-.5)*.2,z:(r()-.5)*.62+.06,yaw:Math.PI/2+(r()-.5)*.62,flat:!!sticks[i],turns:(3+Math.floor(r()*2))*(r()<.5?-1:1),tumble:r()<.5?-1:1,flip:r()<.6?(r()<.5?-1:1):0,peak:2.9+r()*.9}));
  }
  const lying=o=>({x:o.x,z:o.z,yaw:o.yaw,pitch:0,roll:o.flat?0:Math.PI,y:o.flat?FAT*DEEP:.012});
  // Before the throw the four sticks hover over the mat, turning slowly, asking to be picked up.
  function waiting(i,t){
    const calm=still(),k=calm?0:t;
    return {x:(i-1.5)*.66,y:.62+(calm?0:.09*Math.sin(k*1.9+i*.9)),z:.12-Math.abs(i-1.5)*.1,yaw:Math.PI/2+(i-1.5)*.17,pitch:calm?0:.07*Math.sin(k*1.4+i),roll:(i%2?Math.PI:0)+(calm?0:k*.75+i*.4)};
  }
  function flying(i,t){
    const o=rest[i],end=lying(o),t0=GRAB,t1=LAND[i],hand={x:(i-1.5)*.24,y:.35,z:2.95,yaw:Math.PI/2,pitch:0,roll:0};
    if(t<t0){const k=smooth(clamp(t/t0,0,1)),f=from[i]||hand,q={};for(const n in hand)q[n]=mix(f[n],hand[n],k);return q;}
    if(t<t1){
      const p=(t-t0)/(t1-t0),left=1-p;
      return {x:mix(hand.x,o.x,p)*(1-1.5*p*left),z:mix(hand.z,o.z,Math.pow(p,.8)),y:mix(hand.y,end.y,p)+4*o.peak*p*left,yaw:end.yaw+o.tumble*TAU*.8*left,pitch:o.tumble*TAU*left,roll:end.roll+o.flip*Math.PI+o.turns*TAU*left};
    }
    const u=t-t1;
    if(u<HOP){const q=u/HOP;return {...end,y:end.y+4*(o.flip?.62:.36)*q*(1-q),pitch:.2*o.tumble*Math.sin(q*Math.PI),yaw:end.yaw+.14*o.tumble*Math.sin(q*Math.PI),roll:end.roll+o.flip*Math.PI*(1-smooth(q))};}
    // A belly-up stick rests on its round back and rocks itself still.
    const w=u-HOP;return {...end,y:end.y+(w<.09?.32*w*(1-w/.09):0),roll:end.roll+(o.flat?.3*Math.exp(-6.5*w)*Math.sin(w*19):0)};
  }
  function bang(i,hop){
    const o=rest[i],spot=at(o.x,0,o.z);
    if(typeof sfx==='function')sfx('clack',i+(hop?4:0));
    jolt=Math.max(jolt,hop?1.4:3);
    if(eco()||hop)return;
    for(let j=0;j<9;j++){const a=j/9*TAU+i;dust.push({x:spot[0]+Math.cos(a)*unit*.35,y:spot[1]+Math.sin(a)*unit*.2,vx:Math.cos(a)*(40+j%3*22),vy:Math.sin(a)*22-14,age:0,life:.42+j%4*.07,r:unit*(.12+.05*(j%3))});}
  }
  const flats=()=>rest.map((o,i)=>o.flat?i:-1).filter(i=>i>=0);
  function begin(sky,quick){
    rest=settle(sky.sticks,(S.seed^Math.imul(S.wave*16+sky.throws,0x9e3779b1))>>>0);
    from=pose.length?pose.map(p=>({...p,roll:p.roll%TAU,pitch:0})):[];
    heard=[];dust=[];slamAt=CALM+BEAT*(flats().length+.6);
    if(quick||still()){clock=slamAt+9;playing=false;shown=true;mood=sky.weather;moodAt=-9;return;}
    clock=0;playing=true;shown=false;mood='';
    if(typeof haptic==='function')haptic('combo');
  }
  // Follow the saved sky: a new throw starts the sticks flying; an old one is simply lying there.
  function sync(sky){
    const key=S.wave+'|'+(sky?.throws||0)+'|'+(sky?.tier||'');
    if(key===seen)return;
    const first=seen===''||!seen.startsWith(S.wave+'|');seen=key;
    if(!sky?.tier){rest=[];shown=false;playing=false;mood='';clock=0;return;}
    begin(sky,first&&!(sky.rolling>0));
  }
  function finish(){
    if(!playing)return false;
    for(const i of [0,1,2,3])for(const k of ['a','b'])heard[i+k]=true;for(const n of flats().keys())heard['c'+n]=true;
    if(typeof sfx==='function')sfx('clack',1);clock=slamAt;return true;
  }
  function step(dt){
    clock+=dt;jolt=Math.max(0,jolt-dt*16);
    if(playing){
      for(const i of [0,1,2,3]){
        if(clock>=LAND[i]&&!heard[i+'a']){heard[i+'a']=true;bang(i,false);}
        if(clock>=LAND[i]+HOP&&!heard[i+'b']){heard[i+'b']=true;bang(i,true);}
      }
      flats().forEach((_,n)=>{if(clock>=CALM+n*BEAT&&!heard['c'+n]){heard['c'+n]=true;if(typeof sfx==='function')sfx('star',n);}});
      if(clock>=slamAt){playing=false;shown=true;mood=S.day.sky?.weather||'';moodAt=clock;jolt=5;onSlam?.();}
    }
    for(const d of dust){d.age+=dt;d.x+=d.vx*dt*(1-d.age/d.life);d.y+=d.vy*dt;}
    if(dust.length)dust=dust.filter(d=>d.age<d.life);
  }

  let puff=null;
  function puffOf(){
    if(puff)return puff;
    puff=document.createElement('canvas');puff.width=puff.height=48;const k=puff.getContext('2d'),a=k.createRadialGradient(24,24,0,24,24,24);
    a.addColorStop(0,'rgba(244,224,180,.95)');a.addColorStop(.5,'rgba(236,212,164,.45)');a.addColorStop(1,'rgba(236,212,164,0)');k.fillStyle=a;k.fillRect(0,0,48,48);return puff;
  }

  /* ── 마당: 돌담, 장독, 비질한 흙, 멍석. 한 번 그려 두고 쓴다 ── */
  function paintYard(k){
    const r=dice(1821),run=(x0,y0,x1,y1,stops)=>{const a=k.createLinearGradient(x0,y0,x1,y1);stops.forEach(([p,v])=>a.addColorStop(p,v));return a;};
    const tall=clamp(H*.052,24,46),y0=horizon;
    k.fillStyle=run(0,y0,0,H,[[0,'#d5bb8f'],[.3,'#c09b6b'],[1,'#8c6840']]);k.fillRect(0,y0,W,H-y0);
    // Broom marks: fans of fine arcs, the way a yard is swept at dawn.
    k.lineWidth=1.1;
    for(let i=0;i<26;i++){
      const x=r()*W,y=y0+tall*.3+Math.pow(r(),1.4)*(H-y0),s=.4+(y-y0)/(H-y0)*1.2,d=r()<.5?-1:1;
      for(let j=0;j<7;j++){k.strokeStyle=j%2?'rgba(255,240,205,.17)':'rgba(92,58,24,.13)';k.beginPath();k.ellipse(x,y+j*4*s,64*s,16*s,0,d>0?Math.PI*1.1:Math.PI*1.4,d>0?Math.PI*1.6:Math.PI*1.9);k.stroke();}
    }
    for(let i=0;i<60;i++){const q=Math.pow(r(),1.3),y=y0+8+q*(H-y0),s=.7+q*2.2;k.fillStyle='rgba(74,46,20,.3)';k.beginPath();k.ellipse(r()*W,y,s*1.4,s*.6,0,0,TAU);k.fill();}
    // Shade at the foot of the wall.
    k.fillStyle=run(0,y0,0,y0+tall*.7,[[0,'rgba(60,34,12,.55)'],[1,'rgba(60,34,12,0)']]);k.fillRect(0,y0,W,tall*.7);
    // Field-stone wall under a tiled cap.
    k.fillStyle='#6d5c47';k.fillRect(0,y0-tall,W,tall+3);
    const lines=tall>34?3:2,lh=tall/lines;
    for(let i=0;i<lines;i++)for(let x=-r()*20;x<W;){
      const w=lh*(1.1+r()*1.25),y=y0-tall+i*lh,q=r(),b=[[176,160,134],[151,139,122],[190,170,138],[139,124,108]][Math.floor(q*4)];
      const a=k.createLinearGradient(0,y,0,y+lh);a.addColorStop(0,'rgb('+b.map(v=>Math.min(255,v+30))+')');a.addColorStop(1,'rgb('+b.map(v=>v-42)+')');
      k.fillStyle=a;k.strokeStyle='#3f3224';k.lineWidth=1.1;k.beginPath();
      if(k.roundRect)k.roundRect(x+1,y+1+r()*1.5,w-2,lh-2,lh*.36);else k.rect(x+1,y+1,w-2,lh-2);
      k.fill();k.stroke();x+=w;
    }
    const cap=tall*.52,cy0=y0-tall-cap*.55,tw=tall*.46;
    k.fillStyle='#1f292a';k.fillRect(0,cy0-cap*.35,W,cap*.6);
    k.fillStyle=run(0,cy0,0,cy0+cap,[[0,'#4b5c5b'],[1,'#273334']]);k.fillRect(0,cy0,W,cap*.75);
    for(let x=-tw/2;x<W+tw;x+=tw){
      k.fillStyle=run(x-tw*.3,0,x+tw*.3,0,[[0,'#2b3738'],[.4,'#6e817e'],[1,'#2a3536']]);k.fillRect(x-tw*.27,cy0-cap*.3,tw*.54,cap*1.02);
      k.fillStyle='#7f918d';k.strokeStyle='#121a1b';k.lineWidth=1;k.beginPath();k.arc(x,cy0+cap*.74,tw*.3,0,TAU);k.fill();k.stroke();
      k.fillStyle='#2f3c3d';k.beginPath();k.arc(x,cy0+cap*.74,tw*.13,0,TAU);k.fill();
    }
    k.fillStyle='rgba(255,236,190,.5)';k.fillRect(0,cy0-cap*.36,W,1.4);
    // Earthenware jars in the morning sun.
    const jar=(x,foot,s)=>{
      const w=s*.5,h=s;k.fillStyle='rgba(48,26,8,.34)';k.beginPath();k.ellipse(x+w*.5,foot+1,w*1.5,s*.1,0,0,TAU);k.fill();
      k.beginPath();k.moveTo(x-w*.42,foot);k.bezierCurveTo(x-w*1.25,foot-h*.34,x-w*1.2,foot-h*.74,x-w*.52,foot-h*.86);k.lineTo(x+w*.52,foot-h*.86);k.bezierCurveTo(x+w*1.2,foot-h*.74,x+w*1.25,foot-h*.34,x+w*.42,foot);k.closePath();
      k.fillStyle=run(x-w,0,x+w,0,[[0,'#5a2f18'],[.26,'#b06a3a'],[.5,'#7c4526'],[1,'#301708']]);k.fill();k.strokeStyle='#1f0f06';k.lineWidth=1.5;k.stroke();
      k.strokeStyle='rgba(255,220,170,.35)';k.lineWidth=1.1;for(const q of [.6,.52]){k.beginPath();k.ellipse(x,foot-h*q,w*.98,h*.06,0,.15,Math.PI-.15);k.stroke();}
      k.fillStyle='rgba(255,240,214,.62)';k.beginPath();k.ellipse(x-w*.5,foot-h*.6,w*.1,h*.16,.18,0,TAU);k.fill();
      k.fillStyle=run(x-w*.7,0,x+w*.7,0,[[0,'#7d4a2b'],[.35,'#c98a56'],[1,'#472410']]);k.strokeStyle='#1f0f06';k.beginPath();k.ellipse(x,foot-h*.9,w*.72,h*.1,0,0,TAU);k.fill();k.stroke();
      k.beginPath();k.ellipse(x,foot-h*.97,w*.2,h*.055,0,0,TAU);k.fill();k.stroke();
    };
    const j=clamp(W*.17,44,84);jar(W-j*.36,y0+tall*.3,j*1.04);jar(W-j*1.06,y0+tall*.2,j*.76);jar(W-j*1.6,y0+tall*.34,j*.5);
    paintMat(k,r);
  }
  function paintMat(k,r){
    const quad=(x0,z0,x1,z1)=>{const p=[at(x0,0,z0),at(x1,0,z0),at(x1,0,z1),at(x0,0,z1)];k.beginPath();p.forEach((o,i)=>i?k.lineTo(o[0],o[1]):k.moveTo(o[0],o[1]));k.closePath();};
    const line=(a,b)=>{k.beginPath();k.moveTo(a[0],a[1]);k.lineTo(b[0],b[1]);k.stroke();};
    for(const [d,a] of [[.2,.12],[.11,.18],[.04,.24]]){k.fillStyle='rgba(44,22,4,'+a+')';quad(-MATX,-MATZ,MATX+d*1.4,MATZ+d);k.fill();}
    const rows=30,step=2*MATZ/rows,wide=.19;k.lineCap='round';
    for(let i=0;i<rows;i++){
      const z=-MATZ+i*step,s=.9+r()*.17,tone=[222,184,110].map(v=>Math.round(v*s));
      quad(-MATX,z,MATX,z+step*1.06);k.fillStyle='rgb('+tone+')';k.fill();
      // Each row is a rope of straw: slanted twists, lit above and dark below.
      for(let x=-MATX+(i%2?.06:0);x<MATX-.05;x+=wide){
        const a=at(x,0,z+step*.86),b=at(Math.min(MATX,x+wide*.82),0,z+step*.14);
        k.lineWidth=Math.max(1,a[2]*.026);k.strokeStyle=r()<.5?'rgba(134,88,28,.62)':'rgba(120,76,22,.42)';line(a,b);
        k.strokeStyle='rgba(255,238,184,'+(.24+r()*.3).toFixed(2)+')';line([a[0]+a[2]*.045,a[1]],[b[0]+b[2]*.045,b[1]]);
      }
      const a=at(-MATX,0,z+step),b=at(MATX,0,z+step);k.lineWidth=1;k.strokeStyle='rgba(92,56,14,.38)';line(a,b);
    }
    // Bound edge.
    const rim=[at(-MATX,0,-MATZ),at(MATX,0,-MATZ),at(MATX,0,MATZ),at(-MATX,0,MATZ)];
    k.lineJoin='round';k.strokeStyle='#4a2c10';k.lineWidth=unit*.15;k.beginPath();rim.forEach((o,i)=>i?k.lineTo(o[0],o[1]):k.moveTo(o[0],o[1]));k.closePath();k.stroke();
    k.strokeStyle='#a9712f';k.lineWidth=unit*.1;k.stroke();
    const edge=(x0,z0,x1,z1,n)=>{for(let i=0;i<n;i++){const u=(i+.5)/n,o=at(mix(x0,x1,u),0,mix(z0,z1,u)),d=o[2]*.055;k.strokeStyle=i%2?'rgba(255,226,160,.6)':'rgba(74,42,12,.7)';k.lineWidth=o[2]*.03;line([o[0]-d,o[1]+d],[o[0]+d,o[1]-d]);}};
    edge(-MATX,-MATZ,MATX,-MATZ,44);edge(-MATX,MATZ,MATX,MATZ,44);edge(-MATX,-MATZ,-MATX,MATZ,30);edge(MATX,-MATZ,MATX,MATZ,30);
    // Morning light falls from the upper left; the near corners stay in shade.
    const m=at(-1,0,-.7),a=k.createRadialGradient(m[0],m[1],8,m[0],m[1],W*.8);a.addColorStop(0,'rgba(255,244,200,.36)');a.addColorStop(.5,'rgba(255,240,190,.08)');a.addColorStop(1,'rgba(64,32,6,.3)');
    k.fillStyle=a;k.fillRect(0,horizon,W,H-horizon);
  }
  function size(w,h,groundY,floorY){
    const q=Math.min(window.devicePixelRatio||1,eco()?1.25:2,Math.sqrt(1.15e6/Math.max(1,w*h))),key=[w,h,groundY,floorY,q.toFixed(2)].join();
    if(key===yardKey||!c)return;
    yardKey=key;W=w;H=h;dpr=q;horizon=groundY;floor=floorY;c.width=Math.round(w*q);c.height=Math.round(h*q);c.style.width=w+'px';c.style.height=h+'px';
    const room=floor-horizon,gap=clamp(room*.12,16,44);unit=Math.min(w/5.45,(room-gap-8)/3.24);cx=w/2;cy=horizon+gap+1.36*unit+Math.max(0,(room-gap-8-3.24*unit)*.4);
    yard=document.createElement('canvas');yard.width=c.width;yard.height=c.height;const k=yard.getContext('2d');k.setTransform(q,0,0,q,0,0);paintYard(k);
  }

  /* ── 날씨가 마당에 내려앉는다 ── */
  const WASH={clear:['screen','#6d5a2a',.5],rain:['multiply','#8398ad',.72],flood:['multiply','#6f889f',.85],snow:['screen','#8fa6b8',.8],frost:['screen','#4f7f96',.5],drought:['multiply','#ffae68',.62],bumper:['screen','#8a6a16',.55]};
  function ground(k){
    const w=WASH[mood];if(!w||k<=0)return;
    g.save();g.globalCompositeOperation=w[0];g.globalAlpha=w[2]*k;g.fillStyle=w[1];g.fillRect(0,horizon-H*.08,W,H);g.restore();
    const r=dice(404);
    if(mood==='rain'||mood==='flood'){
      const pools=Array.from({length:mood==='flood'?9:5},()=>{const y=horizon+(floor-horizon)*(.12+r()*.95),s=.4+(y-horizon)/(floor-horizon);return [r()*W,y,(26+r()*46)*s*(mood==='flood'?1.7:1)];});
      g.fillStyle='#86adc2';g.globalAlpha=.55*k;g.beginPath();for(const [x,y,q] of pools){g.moveTo(x+q,y);g.ellipse(x,y,q,q*.24,0,0,TAU);}g.fill();
      g.strokeStyle='#e8f7ff';g.lineWidth=1.1;g.globalAlpha=.6*k;for(const [x,y,q] of pools){g.beginPath();g.ellipse(x,y-q*.03,q*.8,q*.17,0,Math.PI*1.05,Math.PI*1.6);g.stroke();}
    }
    if(mood==='snow'||mood==='frost')for(let i=0;i<(mood==='snow'?46:20);i++){
      const y=horizon+(floor-horizon)*Math.pow(r(),1.1),s=.35+(y-horizon)/(floor-horizon);g.globalAlpha=(mood==='snow'?.62:.3)*k;g.fillStyle='#fbfeff';g.beginPath();g.ellipse(r()*W,y,(16+r()*40)*s,(4+r()*8)*s,0,0,TAU);g.fill();
    }
    if(mood==='drought'){g.strokeStyle='#5d2e0e';for(let i=0;i<16;i++){let x=r()*W,y=horizon+20+r()*(floor-horizon-10);g.globalAlpha=.5*k;g.lineWidth=1+r()*1.4;g.beginPath();g.moveTo(x,y);for(let j=0;j<4;j++){x+=(r()-.4)*40;y+=(r()-.35)*18;g.lineTo(x,y);}g.stroke();}}
    g.globalAlpha=1;
  }
  function air(dt,k,t){
    if(!mood||still())return;
    const want=Math.round(({rain:80,flood:130,snow:90,bumper:34,frost:26,drought:22}[mood]||16)*(eco()?.4:1)*k);
    while(drops.length<want)drops.push({x:Math.random()*W,y:Math.random()*H,s:.45+Math.random(),p:Math.random()*TAU});
    drops.length=Math.min(drops.length,want);g.lineCap='round';
    for(const p of drops){
      if(mood==='rain'||mood==='flood'){p.y+=dt*(620+p.s*380);p.x-=dt*120*p.s;g.strokeStyle='rgba(224,244,255,'+(.22+p.s*.24).toFixed(2)+')';g.lineWidth=.8+p.s*.6;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x+4*p.s,p.y-21*p.s);g.stroke();if(p.y>horizon+p.p/TAU*(floor-horizon)){g.strokeStyle='rgba(236,249,255,.6)';g.lineWidth=1;g.beginPath();g.ellipse(p.x,p.y,5*p.s,1.8*p.s,0,0,TAU);g.stroke();p.y=-20;p.x=Math.random()*(W+80);}}
      else if(mood==='snow'){p.y+=dt*(34+p.s*46);p.x+=Math.sin(t*1.1+p.p)*.6;g.globalAlpha=.6+p.s*.3;g.fillStyle='#fff';g.beginPath();g.arc(p.x,p.y,1.1+p.s*1.9,0,TAU);g.fill();}
      else if(mood==='bumper'){p.y+=dt*38*p.s;p.x+=dt*14*Math.sin(t+p.p);g.save();g.translate(p.x,p.y);g.rotate(t*1.4+p.p);g.globalAlpha=.95;g.fillStyle='#ffd75a';g.beginPath();g.ellipse(0,0,4.6*p.s+1,2*p.s+.8,0,0,TAU);g.fill();g.restore();}
      else{const cold=mood==='frost',dry=mood==='drought';p.y+=dt*(cold?12:-13)*p.s;p.x+=dt*(dry?46:12)*p.s;g.globalAlpha=.35+.55*Math.abs(Math.sin(t*1.7+p.p));g.fillStyle=cold?'#effcff':dry?'#e6b070':'#fff4bd';g.beginPath();g.arc(p.x,p.y,1+p.s*(dry?1.6:1.2),0,TAU);g.fill();}
      g.globalAlpha=1;
      if(p.y>H+12){p.y=-10;p.x=Math.random()*W;}if(p.y<-16){p.y=H;p.x=Math.random()*W;}if(p.x>W+14)p.x=-8;if(p.x<-14)p.x=W+8;
    }
  }
  function draw(dt,t){
    if(!g||!yard)return;
    step(dt);
    const shake=jolt>0&&!still()?[Math.sin(t*71)*jolt*.7,Math.cos(t*57)*jolt]:[0,0],k=mood?clamp((clock-moodAt)/.9,0,1):0;
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);g.setTransform(dpr,0,0,dpr,shake[0]*dpr,shake[1]*dpr);
    g.drawImage(yard,0,0,W,H);ground(k);
    pose=[0,1,2,3].map(i=>rest.length?flying(i,clock):waiting(i,t));
    if(!rest.length){const o=at(0,0,.1),q=.55+.2*Math.sin(t*2.4);NightScene.glow(g,o[0],o[1],unit*2.2,'#ffe7a0',still()?.5:q,unit*1.15);}
    pose.forEach(shade);
    const order=[0,1,2,3].sort((a,b)=>(pose[a].y*SIN+pose[a].z*COS)-(pose[b].y*SIN+pose[b].z*COS)),list=flats();
    for(const i of order){
      const n=list.indexOf(i),since=rest.length&&n>=0?clock-(CALM+n*BEAT):-1;
      stick(pose[i],i,since<0?0:Math.max(.62,1.15-since*1.6)*(since<.05?since/.05:1));
    }
    if(playing||shown&&clock<slamAt+1.1)list.forEach((i,n)=>{
      const u=clock-(CALM+n*BEAT);if(u<0)return;
      const o=at(pose[i].x,pose[i].y,pose[i].z),s=u<.12?mix(1.9,1,u/.12):1,fade=clamp((slamAt+1.1-clock)/.3,0,1);
      g.save();g.globalAlpha=fade*Math.min(1,u*14);g.translate(o[0],o[1]-unit*1.02);g.scale(s,s);g.font='800 '+Math.round(unit*.36)+'px Seogwan,serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
      g.strokeStyle='#5d1c06';g.lineWidth=unit*.1;g.strokeText(COUNT[n],0,0);g.fillStyle='#ffe9a6';g.fillText(COUNT[n],0,0);g.restore();
    });
    const cloud=dust.length?puffOf():null;
    if(cloud){for(const d of dust){const q=d.age/d.life,r=d.r*(1.1+q*2.2);g.globalAlpha=(1-q)*.8;g.drawImage(cloud,d.x-r,d.y-r*.8,r*2,r*1.6);}g.globalAlpha=1;}
    air(dt,k,t);
  }
  function mount(canvas,slam){c=canvas;g=canvas.getContext('2d');onSlam=slam;yardKey='';}
  return {mount,size,sync,draw,finish,busy:()=>playing,revealed:()=>shown,mood:()=>mood,reset(){seen='';pose=[];drops=[];}};
})();

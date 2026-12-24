/* 새벽 정찰의 배경. 동트기 전 하늘이 보이는 열린 창, 촛불 켠 서안, 담장 위의 수탉, 산길을 내려오는 파발꾼의 등불.
   묻고 고르는 동안 하늘이 조금씩 밝아진다. 그리기 전용이라 저장값과 시드 난수는 건드리지 않는다. 폰 세로 화면에서만 쓴다. */
const DeskScene=(()=>{
  const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const eco=()=>typeof CombatFX!=='undefined'&&CombatFX.thrifty();
  const calm=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function dice(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
  let c=null,g=null,W=0,H=0,dpr=1,line=0,eye=0,u=1,key='',dark=null,bright=null,room=null,far=null,light=0,goal=0,clock=0,stars=[];

  const run=(k,x0,y0,x1,y1,stops)=>{const a=k.createLinearGradient(x0,y0,x1,y1);for(const [p,v] of stops)a.addColorStop(p,v);return a;};
  const orb=(k,x,y,r,stops)=>{const a=k.createRadialGradient(x,y,0,x,y,r);for(const [p,v] of stops)a.addColorStop(p,v);k.fillStyle=a;k.beginPath();k.arc(x,y,r,0,TAU);k.fill();};
  function sheet(h){const s=document.createElement('canvas');s.width=c.width;s.height=Math.max(1,Math.round(h*dpr));const k=s.getContext('2d');k.setTransform(dpr,0,0,dpr,0,0);return [s,k];}

  /* ── 창밖: 어두운 하늘과 동튼 하늘 두 장을 겹쳐 밝기를 옮긴다 ── */
  const SKY=[
    {sky:[[0,'#0e1233'],[.36,'#272a66'],[.6,'#6a4687'],[.8,'#c56a7b'],[1,'#ffb074']],hill:[[0,'rgba(38,30,78,.86)'],[.6,'rgba(96,58,104,.74)'],[1,'rgba(214,124,116,.62)']],cloud:'rgba(44,32,86,.62)',rim:'rgba(255,150,120,.75)',sun:'rgba(255,170,110,'},
    {sky:[[0,'#3f86cf'],[.34,'#86bfe6'],[.58,'#ffd0a4'],[.8,'#ffc56e'],[1,'#fff0b0']],hill:[[0,'rgba(120,84,122,.42)'],[.55,'rgba(214,128,96,.34)'],[1,'rgba(255,204,120,.5)']],cloud:'rgba(255,248,236,.86)',rim:'rgba(255,164,110,.95)',sun:'rgba(255,214,120,'}
  ];
  function wisp(k,x,y,w,h,look){
    k.fillStyle=look.cloud;k.beginPath();
    for(const [a,b,p,q] of [[0,0,.5,.34],[-.28,.12,.3,.26],[.3,.1,.32,.28],[.06,-.24,.26,.3],[-.52,.2,.2,.14],[.56,.2,.22,.13]]){k.moveTo(x+(a+p)*w,y+b*h);k.ellipse(x+a*w,y+b*h,p*w,q*h,0,0,TAU);}
    k.fill();k.strokeStyle=look.rim;k.lineWidth=1.3*u;k.lineCap='round';
    for(const [a,b,p] of [[-.3,.34,.24],[.26,.36,.28]]){k.beginPath();k.ellipse(x+a*w,y+b*h-h*.16,p*w,h*.18,0,.25,Math.PI-.25);k.stroke();}
  }
  function paintSky(look){
    // Everything worth seeing hangs between the day's path (eye) and the sill (line).
    const [s,k]=sheet(line),r=dice(77),gap=line-eye,hh=clamp(gap*.86,56*u,150*u),base=line-20*u,sx=W*.6,sy=base-hh*.7,y=q=>eye+gap*q;
    k.fillStyle=run(k,0,0,0,line,look.sky);k.fillRect(0,0,W,line);
    orb(k,sx,sy,W*.66,[[0,look.sun+'.85)'],[.3,look.sun+'.34)'],[1,look.sun+'0)']]);
    if(look===SKY[1]){k.fillStyle=look.sun+'.16)';for(let i=0;i<11;i++){const a=-Math.PI*(.06+.88*i/10);k.beginPath();k.moveTo(sx,sy);k.lineTo(sx+Math.cos(a-.045)*W,sy+Math.sin(a-.045)*W);k.lineTo(sx+Math.cos(a+.045)*W,sy+Math.sin(a+.045)*W);k.fill();}orb(k,sx,sy,30*u,[[0,'#fffef2'],[.62,'#fff0b0'],[.74,'rgba(255,214,120,.55)'],[1,'rgba(255,200,110,0)']]);}
    wisp(k,W*.36,y(.12),W*.28,15*u,look);wisp(k,W*.7,y(-.3),W*.24,12*u,look);wisp(k,W*.84,y(.3),W*.22,12*u,look);wisp(k,W*.24,y(.4),W*.18,9*u,look);
    if(far){
      const w=hh*far.width/far.height,m=document.createElement('canvas');m.width=Math.round(w*dpr);m.height=Math.round(hh*dpr);
      const q=m.getContext('2d');q.drawImage(far,0,0,m.width,m.height);q.globalCompositeOperation='source-atop';q.fillStyle=run(q,0,0,0,m.height,look.hill);q.fillRect(0,0,m.width,m.height);
      k.drawImage(m,W*.5-w*.42,base-hh,w,hh);
    }
    k.fillStyle=run(k,0,base-30*u,0,line,[[0,look.sun+'0)'],[.7,look.sun+'.42)'],[1,look.sun+'.1)']]);k.fillRect(0,base-30*u,W,line);
    if(look===SKY[0]){
      const mx=W*.24,my=y(.2);orb(k,mx,my,34*u,[[0,'rgba(255,240,200,.4)'],[1,'rgba(255,240,200,0)']]);
      k.fillStyle='#fff3cd';k.beginPath();k.arc(mx,my,12*u,.6,.6+Math.PI);k.quadraticCurveTo(mx+2*u,my-3*u,mx+Math.cos(.6)*12*u,my+Math.sin(.6)*12*u);k.fill();
      stars=Array.from({length:24},()=>[r()*W,r()*y(.46),.6+r()*1.1,r()*6]);stars.push([W*.79,y(.13),2.3,1]);
    }
    return s;
  }

  /* ── 방 안: 창호 문짝, 담장 기와, 옻칠한 서안과 문방구 ── */
  function leaf(k,x,w,lit){
    const y=line-9*u;
    k.fillStyle=run(k,x,0,x+w,0,lit?[[0,'#ffdf9e'],[1,'#dca863']]:[[0,'#b88859'],[1,'#e2b67a']]);k.fillRect(x,0,w,y);
    k.fillStyle=run(k,0,0,0,y,[[0,'rgba(30,16,38,.7)'],[.6,'rgba(62,28,34,.32)'],[1,'rgba(90,36,10,.04)']]);k.fillRect(x,0,w,y);
    k.strokeStyle='#4a2916';k.lineWidth=2.1*u;k.beginPath();
    for(let i=1;i<4;i++){k.moveTo(x+w*i/4,0);k.lineTo(x+w*i/4,y);}
    for(let q=y-16*u,n=0;q>0;q-=(n%5?6.4:42)*u,n++){k.moveTo(x,q);k.lineTo(x+w,q);}
    k.stroke();k.strokeStyle='rgba(255,214,150,.28)';k.lineWidth=.8*u;k.beginPath();for(let i=1;i<4;i++){k.moveTo(x+w*i/4-1.4*u,0);k.lineTo(x+w*i/4-1.4*u,y);}k.stroke();
  }
  function beam(k,x,w,flip){
    k.fillStyle=run(k,x,0,x+w,0,flip?[[0,'#7a4c2c'],[.35,'#4c2b18'],[1,'#23120b']]:[[0,'#2c170d'],[.6,'#6b4126'],[1,'#a8744a']]);k.fillRect(x,0,w,line);
    k.fillStyle='#190c07';k.fillRect(flip?x+w-1.4*u:x,0,1.4*u,line);k.fillRect(flip?x-1.2*u:x+w,0,1.2*u,line);
  }
  function eaves(k,x0,x1){
    const y=line-24*u,step=15*u;
    k.fillStyle=run(k,0,y,0,line,[[0,'#5a4a5c'],[1,'#2c2232']]);k.fillRect(x0,y+5*u,x1-x0,24*u);
    k.fillStyle='#231a2b';k.fillRect(x0,y-1.5*u,x1-x0,8*u);
    k.fillStyle='rgba(255,176,120,.75)';k.fillRect(x0,y-2.2*u,x1-x0,1.5*u);
    for(let x=x0+step*.4;x<x1;x+=step){
      k.fillStyle='#3b3044';k.beginPath();k.arc(x,y+7*u,4.7*u,0,TAU);k.fill();k.strokeStyle='#150e1b';k.lineWidth=1.1*u;k.stroke();
      k.fillStyle='rgba(255,170,120,.5)';k.beginPath();k.arc(x-1.2*u,y+5.4*u,1.7*u,0,TAU);k.fill();
    }
  }
  function desk(k){
    const r=dice(31),h=H-line;
    k.fillStyle=run(k,0,line,0,H,[[0,'#7d4827'],[.34,'#5f331b'],[1,'#371a0d']]);k.fillRect(0,line,W,h);
    k.lineWidth=1.1*u;
    for(let i=0;i<34;i++){
      const y=line+12*u+Math.pow(r(),1.1)*h,a=(r()-.5)*9*u,b=(r()-.5)*9*u;k.strokeStyle=i%3?'rgba(38,14,4,.26)':'rgba(255,196,128,.13)';
      k.beginPath();k.moveTo(-4,y);k.bezierCurveTo(W*.3,y+a,W*.66,y+b,W+4,y+(a+b)*.4);k.stroke();
    }
    for(const [x,q] of [[W*.24,.52],[W*.8,.8]]){const y=line+h*q;for(let i=1;i<5;i++){k.strokeStyle='rgba(34,12,3,.24)';k.beginPath();k.ellipse(x,y,i*5*u,i*2.1*u,.04,0,TAU);k.stroke();}}
    // The lipped far edge of a scholar's desk, catching the candle.
    k.fillStyle=run(k,0,line-9*u,0,line+5*u,[[0,'#c98b52'],[.34,'#8f5730'],[1,'#4c2814']]);k.fillRect(0,line-9*u,W,13*u);
    k.fillStyle='#2a120a';k.fillRect(0,line-10.4*u,W,1.5*u);k.fillRect(0,line+4*u,W,1.6*u);
    k.fillStyle='rgba(255,226,170,.7)';k.fillRect(0,line-8.8*u,W,1.2*u);
    k.fillStyle=run(k,0,line+5*u,0,line+26*u,[[0,'rgba(20,6,2,.5)'],[1,'rgba(20,6,2,0)']]);k.fillRect(0,line+5*u,W,21*u);
    const glow=k.createRadialGradient(38*u,line-14*u,6,38*u,line-14*u,W*1.02);glow.addColorStop(0,'rgba(255,190,96,.62)');glow.addColorStop(.36,'rgba(255,150,64,.22)');glow.addColorStop(1,'rgba(12,2,6,.5)');
    k.fillStyle=glow;k.fillRect(0,line-9*u,W,h+9*u);
  }
  const FIRE=()=>[33*u,line-47*u];
  function tools(k){
    k.lineJoin='round';k.lineCap='round';const ink='#1c0d07';
    // Candle on a brass stand.
    k.save();k.translate(33*u,line+7*u);k.scale(u,u);
    k.fillStyle='rgba(16,4,2,.5)';k.beginPath();k.ellipse(5,4,25,6,0,0,TAU);k.fill();
    k.strokeStyle=ink;k.lineWidth=1.8;k.fillStyle=run(k,-19,0,19,0,[[0,'#8a5a1c'],[.32,'#ffdf8a'],[.6,'#c08a30'],[1,'#5d3a10']]);
    k.beginPath();k.ellipse(0,0,19,5.4,0,0,TAU);k.fill();k.stroke();
    k.beginPath();k.moveTo(-4,-1);k.quadraticCurveTo(-1.6,-7,-3.4,-12);k.lineTo(3.4,-12);k.quadraticCurveTo(1.6,-7,4,-1);k.closePath();k.fill();k.stroke();
    k.beginPath();k.ellipse(0,-13,12,3.8,0,0,TAU);k.fill();k.stroke();
    k.fillStyle=run(k,-6,0,6,0,[[0,'#ffe9bf'],[.4,'#fffaf0'],[1,'#d9a975']]);
    k.beginPath();k.moveTo(-6,-14);k.lineTo(-6,-43);k.quadraticCurveTo(-3,-45.5,0,-43.6);k.quadraticCurveTo(4,-46,6,-42);k.lineTo(6,-31);k.quadraticCurveTo(8.6,-29,7.4,-24);k.quadraticCurveTo(6.4,-22,6,-25);k.lineTo(6,-14);k.quadraticCurveTo(0,-11.6,-6,-14);k.closePath();k.fill();k.stroke();
    k.strokeStyle='#3a1c0c';k.lineWidth=1.5;k.beginPath();k.moveTo(0,-44);k.lineTo(.4,-48);k.stroke();k.restore();
    // Inkstone with a wet pool, and a stick of ink leaning on it.
    k.save();k.translate(W-98*u,line+9*u);k.scale(u,u);
    k.fillStyle='rgba(16,4,2,.5)';k.beginPath();k.ellipse(4,3,31,6.5,0,0,TAU);k.fill();
    k.strokeStyle='#0c0709';k.lineWidth=1.8;k.fillStyle='#2a2330';k.beginPath();k.moveTo(-23,-11);k.lineTo(23,-11);k.lineTo(28,0);k.lineTo(28,4);k.lineTo(-28,4);k.lineTo(-28,0);k.closePath();k.fill();k.stroke();
    k.fillStyle='#4a4152';k.beginPath();k.moveTo(-22,-10);k.lineTo(22,-10);k.lineTo(26.4,0);k.lineTo(-26.4,0);k.closePath();k.fill();
    k.fillStyle='#0f0b14';k.beginPath();k.ellipse(-2,-5,18,3.9,0,0,TAU);k.fill();k.strokeStyle='rgba(255,206,140,.75)';k.lineWidth=1.1;k.beginPath();k.ellipse(-4,-5.4,13,2.4,0,3.3,4.9);k.stroke();
    k.translate(15,-9);k.rotate(-.5);k.fillStyle='#17111b';k.strokeStyle='#0c0709';k.lineWidth=1.4;k.fillRect(-4,-17,8,21);k.strokeRect(-4,-17,8,21);k.fillStyle='#d8a94c';k.fillRect(-1.4,-14,2.8,10);k.restore();
    // White porcelain brush jar with blue bamboo.
    k.save();k.translate(W-32*u,line+8*u);k.scale(u,u);
    k.fillStyle='rgba(16,4,2,.5)';k.beginPath();k.ellipse(5,3,21,5.4,0,0,TAU);k.fill();
    for(const [x,a,h,tone] of [[-5,-.2,60,'#a9713a'],[2,.05,68,'#7c4a28'],[7,.26,57,'#c08a4a']]){
      k.save();k.translate(x,-30);k.rotate(a);k.strokeStyle=ink;k.lineWidth=5.2;k.beginPath();k.moveTo(0,0);k.lineTo(0,-h+30);k.stroke();k.strokeStyle=tone;k.lineWidth=3;k.stroke();
      k.fillStyle='#f3e4c4';k.strokeStyle=ink;k.lineWidth=1.4;k.beginPath();k.moveTo(-3.4,-h+30);k.quadraticCurveTo(-5,-h+20,0,-h+11);k.quadraticCurveTo(5,-h+20,3.4,-h+30);k.closePath();k.fill();k.stroke();
      k.fillStyle='#221620';k.beginPath();k.moveTo(-3.6,-h+22);k.quadraticCurveTo(-3,-h+17,0,-h+11);k.quadraticCurveTo(3,-h+17,3.6,-h+22);k.closePath();k.fill();k.restore();
    }
    k.strokeStyle=ink;k.lineWidth=1.8;k.fillStyle=run(k,-15,0,15,0,[[0,'#ffeccd'],[.36,'#fffdf6'],[1,'#a99c96']]);
    k.beginPath();k.moveTo(-14,-33);k.lineTo(-13,-2);k.quadraticCurveTo(0,4,13,-2);k.lineTo(14,-33);k.closePath();k.fill();k.stroke();
    k.fillStyle='#5a4a44';k.beginPath();k.ellipse(0,-33,14,3.6,0,0,TAU);k.fill();k.stroke();
    k.strokeStyle='#33579a';k.lineWidth=1.7;k.beginPath();k.moveTo(-3,-3);k.quadraticCurveTo(-5,-16,0,-27);k.stroke();
    k.fillStyle='#33579a';for(const [x,y,a] of [[-2,-21,.5],[1,-15,-.6],[-6,-13,.9],[3,-24,-.3]]){k.save();k.translate(x,y);k.rotate(a);k.beginPath();k.ellipse(5,0,5.6,1.5,0,0,TAU);k.fill();k.restore();}
    k.restore();
  }
  function paintRoom(){
    const [s,k]=sheet(H),w=44*u,p=8*u;
    eaves(k,w,W-w);leaf(k,0,w,true);leaf(k,W-w,w,false);beam(k,w,p,false);beam(k,W-w-p,p,true);desk(k);tools(k);
    return s;
  }

  /* ── 살아 움직이는 것 ── */
  // A rooster on the wall, black against the sunrise. Every few seconds it throws back its head.
  function rooster(t){
    const cycle=t%7.4,cry=calm()?0:clamp(Math.min(cycle-.6,2.1-cycle)*5,0,1);
    g.save();g.translate(W*.72,line-26*u);g.scale(u*1.06,u*1.06);g.lineJoin='round';
    const ink='#1d1226',edge='rgba(255,186,120,'+(.55+.4*light).toFixed(2)+')';
    g.strokeStyle=edge;g.lineWidth=1.3;g.fillStyle=ink;
    for(const [a,b,q,e] of [[24,-30,17,-21],[28,-23,20,-15],[27,-15,19,-9]]){g.beginPath();g.moveTo(8,-12);g.quadraticCurveTo(q*.7,b-4,a,b);g.quadraticCurveTo(q+3,e,10,-7);g.closePath();g.fill();g.stroke();}
    g.beginPath();g.moveTo(-3,-16);g.quadraticCurveTo(4,-14,10,-16);g.quadraticCurveTo(15,-8,7,-3);g.quadraticCurveTo(-3,1,-8,-6);g.quadraticCurveTo(-9,-12,-3,-16);g.fill();g.stroke();
    g.strokeStyle='#c98a3a';g.lineWidth=1.7;for(const x of [-1,4]){g.beginPath();g.moveTo(x,-3);g.lineTo(x-.6,3.6);g.lineTo(x-4,4.4);g.moveTo(x-.6,3.6);g.lineTo(x+2.6,4.4);g.stroke();}
    g.translate(-4,-11);g.rotate(cry*.42);
    g.strokeStyle=edge;g.lineWidth=1.3;g.fillStyle=ink;g.beginPath();g.moveTo(5,1);g.quadraticCurveTo(1,-10,-2,-17);g.quadraticCurveTo(-8,-20,-10,-14);g.quadraticCurveTo(-9,-4,-5,3);g.closePath();g.fill();g.stroke();
    g.fillStyle='#d23c2a';g.beginPath();g.moveTo(-10,-16);for(const [x,y] of [[-10,-21],[-7.6,-18.6],[-6,-22.4],[-4,-19],[-1.4,-21],[-1.6,-16]])g.lineTo(x,y);g.closePath();g.fill();
    g.beginPath();g.ellipse(-8.6,-9.4,1.9,3,.2,0,TAU);g.fill();
    g.fillStyle='#ffc04a';g.beginPath();g.moveTo(-9.6,-15);g.lineTo(-15.4,-13.6-cry*2.4);g.lineTo(-9.8,-12.9);g.closePath();g.fill();
    if(cry>.2){g.beginPath();g.moveTo(-9.8,-12.7);g.lineTo(-14,-10.6+cry);g.lineTo(-9.4,-11);g.closePath();g.fill();}
    g.fillStyle='#fff0c0';g.beginPath();g.arc(-6.6,-14.6,1.15,0,TAU);g.fill();g.restore();
    if(cry>.35){
      g.save();g.strokeStyle='rgba(255,240,200,'+(.8*cry).toFixed(2)+')';g.lineWidth=1.7*u;g.lineCap='round';
      for(let i=0;i<3;i++){const a=Math.PI+.62-i*.34,r0=(19+Math.sin(t*16+i)*1.4)*u,x=W*.72-11*u,y=line-50*u;g.beginPath();g.moveTo(x+Math.cos(a)*r0,y+Math.sin(a)*r0);g.lineTo(x+Math.cos(a)*(r0+8*u),y+Math.sin(a)*(r0+8*u));g.stroke();}
      g.restore();
    }
  }
  function flame(t){
    const [x,y]=FIRE(),still=calm(),q=still?1:t,a=still?.4:Math.sin(q*7.7)*1.3+Math.sin(q*12.1)*.8,h=19+(still?0:Math.sin(q*9.3)*1.6),beat=1+(still?0:.05*Math.sin(q*8.3)+.03*Math.sin(q*13.7));
    NightScene.glow(g,x,y-6*u,150*u*beat,'#ff9a3c',.34);NightScene.glow(g,x,y-6*u,54*u*beat,'#ffd27a',.75);
    g.save();g.translate(x,y);g.scale(u,u);
    for(const [w,k,f] of [[5.6,1,'#ff8a24'],[4,.76,'#ffc845'],[2.2,.5,'#fffbe0']]){g.fillStyle=f;g.beginPath();g.moveTo(0,1.5);g.bezierCurveTo(-w*1.25,0,-w,-h*k*.5,a*k,-h*k);g.bezierCurveTo(w,-h*k*.45,w*1.25,0,0,1.5);g.fill();}
    g.fillStyle='rgba(86,120,220,.55)';g.beginPath();g.ellipse(0,0,2.6,2,0,0,TAU);g.fill();g.restore();
  }
  function draw(dt,t){
    if(!g||!room)return;
    clock+=dt;light+=(goal-light)*(calm()?1:Math.min(1,dt*1.7));if(Math.abs(goal-light)<.004)light=goal;
    const time=calm()?2.6:t,win=line;
    g.setTransform(dpr,0,0,dpr,0,0);g.drawImage(dark,0,0,W,win);
    if(light<.98)for(const [x,y,s,p] of stars){g.globalAlpha=(1-light)*(.45+.55*Math.abs(Math.sin(time*.9+p)));g.fillStyle='#fff6da';g.beginPath();g.arc(x,y,s*u,0,TAU);g.fill();}
    g.globalAlpha=1;
    if(light<1){const [x,y]=stars[stars.length-1]||[0,0],a=(1-light)*(.7+.3*Math.sin(time*1.7));NightScene.glow(g,x,y,16*u,'#fff2c8',.8*a);g.strokeStyle='rgba(255,250,224,'+(.85*a).toFixed(2)+')';g.lineWidth=1*u;g.beginPath();g.moveTo(x-9*u,y);g.lineTo(x+9*u,y);g.moveTo(x,y-9*u);g.lineTo(x,y+9*u);g.stroke();}
    if(light>0){g.globalAlpha=light;g.drawImage(bright,0,0,W,win);g.globalAlpha=1;}
    // The runner's lantern comes down the valley road before the letters arrive.
    const way=(time*.045)%1.25;if(way<1&&light<.9){const x=W*(.9-.52*way),y=win-(44-13*way+Math.sin(way*17)*3)*u+Math.abs(Math.sin(time*7))*-1.2*u;NightScene.glow(g,x,y,(9+5*way)*u,'#ffb347',.95*Math.min(1,way*9,(1-way)*9)*(1-light));}
    if(!eco())for(const [p,w,h,q] of [[.02,.55,15,.3],[.55,.7,12,.24]]){const x=((time*.012+p)%1.6-.3)*W;NightScene.glow(g,x,win-34*u,W*w*.5,light>.5?'#ffe9c4':'#d8a6c0',q,h*u);}
    g.drawImage(room,0,0,W,H);rooster(time);flame(time);
  }
  function size(w,h,y,top){
    if(!c)return;
    const q=Math.min(window.devicePixelRatio||1,eco()?1.25:2,Math.sqrt(1.15e6/Math.max(1,w*h))),next=[w,h,y,top,q.toFixed(2),!!far].join();
    if(next===key)return;
    key=next;W=w;H=h;line=y;eye=top;dpr=q;u=clamp(w/390,.8,1.5);c.width=Math.round(w*q);c.height=Math.round(h*q);c.style.width=w+'px';c.style.height=h+'px';
    dark=paintSky(SKY[0]);bright=paintSky(SKY[1]);room=paintRoom();
  }
  function mount(canvas){
    c=canvas;g=canvas.getContext('2d');key='';
    const img=new Image();img.onload=()=>{far=img;if(W){key='';size(W,H,line,eye);}};img.src=HarvestStage.pictures[0];
  }
  // The pictures are large; let them go while another part of the day is on screen.
  function rest(){if(!c)return;key='';dark=bright=room=null;c.width=c.height=1;}
  return {mount,size,draw,rest,sunrise(k,now){goal=k;if(now)light=k;}};
})();

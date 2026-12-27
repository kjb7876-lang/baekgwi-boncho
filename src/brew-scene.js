/* 밭과 밤 사이의 한 장면: 약방 앞마당에서 오늘 처방을 달여 병사들이 한 사발씩 마시고 밤을 맞는다.
   누가 약을 받았는지는 Dosing.nightfall()이 이미 정했고 여기서는 그 결과를 보여 주기만 한다. 저장 값과 난수에는 손대지 않는다.
   바깥 틀과 글자는 ceremony.js가, 불꽃과 김은 camp-scene.js가 맡는다. */
const BrewScene=(()=>{
  const TAU=Math.PI*2,R=Math.random,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,k)=>a+(b-a)*k,soft=k=>k*k*(3-2*k);
  const calm=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const thrifty=()=>typeof CombatFX!=='undefined'&&CombatFX.thrifty();
  const play=(key,n)=>{if(typeof sfx==='function')sfx(key,n);};
  const FLY=.5,POUR=.4,SIP=.55,HOLD=1.7;
  let on=false,cv=null,g=null,W=0,H=0,q=1,wide=false,back=null,yard=null,o=null,hook=null,herbs=[],crew=[],plan=null,cues=[],age=0,last=0,over=false,bits=[],tint='';

  /* ── 차례: 약재 넣기, 달이기, 나누기, 마무리. 시각은 모두 초 ── */
  function schedule(){
    const fed=crew.filter(c=>c.state!=='hungry');cues=[];
    const cue=(at,fn)=>cues.push({at,fn});
    herbs.forEach((h,i)=>{h.at=.45+i*.17;cue(h.at+FLY,()=>{play('match',i);splash(9,tint);});});
    const boil=herbs.length?.45+(herbs.length-1)*.17+FLY+.15:.5,ready=fed.length?boil+1.25:boil;
    const gap=Math.min(.3,1.6/Math.max(1,fed.length));
    fed.forEach((c,i)=>{c.at=ready+.2+i*gap;cue(c.at+POUR+SIP*.6,()=>drunk(c,i));});
    const end=fed.length?fed[fed.length-1].at+POUR+SIP+.15:ready+.5;
    plan={boil,ready,end,out:end+HOLD};
    if(fed.length){
      cue(.2,()=>hook.say(0));cue(boil,()=>{hook.say(1);play('brew');});cue(boil+.55,()=>play('crackle'));
      cue(ready,()=>{hook.say(2);play('chest');splash(26,'#ffe9a0');});
    }
    cue(end,()=>{hook.result();if(fed.length===crew.length)play('amen');});
    cues.sort((a,b)=>a.at-b.at);
  }
  function drunk(c,i){
    c.done=true;hook.count(crew.filter(m=>m.done).length);
    if(i>=0){play('star',Math.min(3,i));if(typeof haptic==='function')haptic('match');}
  }
  // One tap: everybody drinks at once. Another tap goes on to the night.
  function hurry(){
    if(!on||over)return false;
    if(age>=plan.end)return finish();
    const wait=crew.filter(c=>c.state!=='hungry'&&!c.done);cues=[];
    herbs.forEach(h=>{h.at=-9;});wait.forEach(c=>{c.at=Math.min(c.at,age-POUR*.5);cues.push({at:age+.3,fn:()=>drunk(c,-1)});});
    if(wait.length)play('fever');
    const end=age+(wait.length?.75:.05);plan={boil:-9,ready:Math.min(plan.ready,age),end,out:end+HOLD*.75};
    cues.push({at:end,fn:()=>hook.result()});return true;
  }
  function finish(){if(!on||over)return false;over=true;hook.done();return true;}

  /* options.team [{type,state}], options.herbs [약재 이름], options.name 처방, options.drink 마시는 약인지 */
  function begin(canvas,options,callbacks){
    stop();on=true;cv=canvas;g=cv.getContext('2d');o=options;hook=callbacks;age=last=0;over=false;W=0;bits=[];
    tint='hsl('+(16+IngredientStock.hash(o.name)%30)+',82%,46%)';
    herbs=o.herbs.map((id,i)=>({img:FieldBoard.icon(id),side:i%2?1:-1,spin:R()*4-2,at:0}));
    crew=o.team.map((u,i)=>({...u,i,beat:R()*TAU,at:99,done:false}));
    yard=new Image();yard.onload=()=>{W=0;};yard.src=window.FIELD_LANDSCAPES?.['soljae-2']||'';
    schedule();
    if(calm()){cues=[];for(const c of crew)if(c.state!=='hungry'){c.at=-9;c.done=true;}herbs=[];plan={boil:-9,ready:-9,end:0,out:3};cues=[{at:0,fn:()=>{hook.count(crew.filter(c=>c.done).length);hook.result();}}];}
  }
  function stop(){on=false;cv=g=back=yard=hook=o=null;herbs=[];crew=[];bits=[];cues=[];}

  /* ── 자리 ── */
  let P={};
  function layout(){
    W=cv.clientWidth;H=cv.clientHeight;if(!W||!H)return;
    q=Math.min(1.6,window.devicePixelRatio||1)*(thrifty()?.66:1);cv.width=Math.round(W*q);cv.height=Math.round(H*q);wide=W>H;
    const r=wide?Math.min(H*.17,W*.08):Math.min(W*.19,H*.092),n=crew.length,rows=n>4?2:1,front=rows>1?Math.ceil(n/2):n;
    P={r,x:wide?W*.27:W/2,y:wide?H*.52:H*.462,ground:wide?H*.5:H*.43};
    const size=wide?Math.min(H*.33,W*.13):Math.min(W*(n<4?.37:.32),H*(n<4?.175:.15)),left=wide?W*.5:0,room=wide?W*.48:W;
    // The front rank stands just above the result card, however tall that is.
    const card=cv.parentElement?.querySelector('footer')?.offsetTop,foot=Math.min(H*(wide?.8:.875),(card||H)-H*.012);
    crew.forEach((c,i)=>{
      const f=i<front,k=f?i:i-front,m=f?front:n-front,gap=Math.min(size*.92,(room-size*.75)/Math.max(1,m-1));
      c.x=left+room/2+(k-(m-1)/2)*gap;c.y=foot-(f?0:size*.72);c.size=size*(f?1:.94);
    });
    paintYard();
  }
  // The pharmacy's own front yard after sundown, painted once.
  function paintYard(){
    back=document.createElement('canvas');back.width=cv.width;back.height=cv.height;
    const b=back.getContext('2d');b.scale(q,q);b.fillStyle='#120d18';b.fillRect(0,0,W,H);
    if(yard?.naturalWidth){
      const s=P.ground/196,w=1050*s;b.imageSmoothingQuality='high';b.drawImage(yard,0,0,1050,350,-10*s,0,w,350*s);
      const dirt=350*s;if(dirt<H)b.drawImage(yard,0,230,1050,118,-10*s,dirt-2,w,H-dirt+2);
    }
    b.globalCompositeOperation='multiply';let f=b.createLinearGradient(0,0,0,H);
    f.addColorStop(0,'#3b3a72');f.addColorStop(P.ground/H*.8,'#8a6a92');f.addColorStop(P.ground/H,'#8f6f78');f.addColorStop(1,'#77596a');b.fillStyle=f;b.fillRect(0,0,W,H);
    b.globalCompositeOperation='source-over';f=b.createRadialGradient(P.x,P.y,P.r,P.x,P.y,Math.max(W,H)*.72);
    f.addColorStop(0,'rgba(14,6,14,0)');f.addColorStop(1,'rgba(14,6,14,.5)');b.fillStyle=f;b.fillRect(0,0,W,H);
  }

  /* ── 그리기 ── */
  const oval=(x,y,rx,ry,fill,line=0,ink='#1c100a')=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fillStyle=fill;g.fill();if(line){g.lineWidth=line;g.strokeStyle=ink;g.stroke();}};
  const shape=(d,fill,line=4)=>{const p=paths[d]||(paths[d]=new Path2D(d));g.fillStyle=fill;g.fill(p);if(line){g.lineWidth=line;g.strokeStyle='#1c100a';g.stroke(p);}};
  const paths={};
  const flash=(x,y,r,c,a,ry)=>NightScene.glow(g,x,y,r,c,a,ry);
  function splash(n,color){if(calm())return;for(let i=thrifty()?n>>1:n;i>0;i--)bits.push({x:P.x+(R()-.5)*P.r*1.1,y:P.y-P.r*.75,vx:(R()-.5)*P.r*3.4,vy:-P.r*(2+R()*3.2),l:.45+R()*.45,s:P.r*(.03+R()*.05),c:color});}
  // The clay pot in units of a hundred to the radius; its mouth is at y -72.
  function pot(t){
    const heat=plan.ready<0||age>=plan.ready?1:clamp((age-plan.boil)/1.1,0,1),lit=crew.some(c=>c.state!=='hungry'),open=age<plan.boil||age>=plan.ready;
    const shake=heat>0&&heat<1?Math.sin(t*46)*2.4*heat:0,hop=calm()?0:Math.max(0,...herbs.map(h=>1-Math.abs(age-h.at-FLY-.08)/.09))*.05,flick=1+.07*Math.sin(t*9.1)+.05*Math.sin(t*15.7);
    g.save();g.translate(P.x,P.y);g.scale(P.r/100,P.r/100);g.lineJoin=g.lineCap='round';
    oval(0,196,150,30,'rgba(10,4,8,.55)');
    if(lit)flash(0,70,330*flick,'#ff8a34',.3+.3*heat,250*flick);
    // Brazier: a clay ring with a mouth full of coals.
    shape('M-92 84H92L78 190Q0 212-78 190Z','#6b4433',5);shape('M-92 84H92L89 104H-89Z','#8a5a42',5);
    shape('M-34 188V152Q0 116 34 152V188Q0 196-34 188Z','#1d0d0a',4);
    if(lit){oval(0,180,26,11,'#ff6a22');flash(0,168,60*flick,'#ffb04a',.9,44);}
    if(lit){
      // One broad fire behind the pot; its edges lick up the sides once it is fanned.
      const k=.7+.75*heat,fire=(x,w,h,n,c)=>{g.save();g.translate(x,96);CampScene.flame(g,w,h*k,t,n,c);g.restore();};
      for(const side of [-1,1])fire(side*84,46,118,side+2,'#c9391a');
      fire(0,204,120,0,'#e2521f');fire(0,168,100,1.9,'#ff8a24');fire(0,118,84,3.7,'#ffc845');fire(0,60,60,5.2,'#fff2b0');
    }
    g.save();g.translate(shake,86);g.scale(1+hop,1-hop);g.translate(0,-86);
    shape('M84-22L168-62Q184-60 180-42L92 10Z','#5d3220',5);
    shape('M-92-30L-128-58Q-134-48-126-34L-90 4Z','#6d3b26',5);
    const clay=g.createRadialGradient(-34,-26,8,0,8,112);clay.addColorStop(0,'#c98359');clay.addColorStop(.55,'#8a4c2d');clay.addColorStop(1,'#4d2618');
    shape('M-66-70Q-112-34-104 14Q-92 86 0 88Q92 86 104 14Q112-34 66-70Z',clay,5);
    if(lit){g.globalAlpha=(.35+.4*heat)*flick;flash(0,72,96,'#ff9a45',1,34);g.globalAlpha=1;}
    shape('M-88 6Q0 34 88 6L89 16Q0 45-89 16Z','#5a2d1b',0);
    g.globalAlpha=.4;oval(-52,-18,12,24,'#ffe0b8');g.globalAlpha=1;
    oval(0,-72,68,18,'#7c4429',5);oval(0,-71,56,12,'#2a140c');
    if(open){
      if(lit&&(age>herbs[0]?.at+FLY||heat)){oval(0,-69,52,10,tint);oval(-14,-71,20,3,'rgba(255,240,200,.45)');}
      if(age>=plan.ready&&lit){
        const k=clamp((age-plan.ready)/.25,0,1),beam=g.createLinearGradient(0,-72,0,-330);beam.addColorStop(0,'rgba(255,226,130,'+(.42*k).toFixed(2)+')');beam.addColorStop(1,'rgba(255,210,100,0)');
        g.fillStyle=beam;g.beginPath();g.moveTo(-52,-72);g.lineTo(-118,-330);g.lineTo(118,-330);g.lineTo(52,-72);g.fill();flash(0,-76,120,'#ffe08a',.8*k,60);
      }
    }else{
      const lift=calm()?0:Math.abs(Math.sin(t*21))*9*heat;g.save();g.translate(0,-lift);
      shape('M-76-66Q-70-104 0-108Q70-104 76-66Q80-54 70-52Q0-74-70-52Q-80-54-76-66Z','#f6ead0',5);
      shape('M-73-70Q0-94 73-70L74-62Q0-86-74-62Z','#c8402e',0);g.restore();
    }
    g.restore();
    if(lit&&!thrifty()){
      const m=CampScene.steam();
      if(m)for(let i=0;i<7;i++){const p=(t*.42+i/7)%1,s=mix(26,84,p),a=(.2+.5*heat)*Math.sin(Math.PI*p);g.globalAlpha=a;g.drawImage(m,Math.sin(t*1.2+i*2.1)*26*p+(i-3)*13-s,-96-190*p-s,s*2,s*2);}
      g.globalAlpha=1;
      for(let i=0;i<10;i++){const p=(t*(.4+i%3*.1)+i*.137)%1;flash(Math.sin(i*2.7+t*1.9)*(60+50*p),90-240*p,9*(1-p*.5),i%3?'#ffb347':'#ff7a35',.9*Math.sin(Math.PI*p)*(.4+.6*heat));}
    }
    g.restore();
  }
  function falling(){
    for(const h of herbs){
      const k=(age-h.at)/FLY;if(k<=0||k>=1||!h.img.ready)continue;
      const s=P.r*mix(1.15,.66,k),x=mix(P.x+h.side*P.r*2.5,P.x,k),y=mix(P.y-P.r*.5,P.y-P.r*.8,k)-Math.sin(Math.PI*k)*P.r*1.35;
      flash(x,y,s*.85,'#ffe9a8',.45);g.save();g.translate(x,y);g.rotate(h.spin*(1-k)*1.6);g.drawImage(h.img,-s/2,-s/2,s,s);g.restore();
    }
  }
  function bowl(x,y,s,turn,full){
    g.save();g.translate(x,y);g.rotate(turn);g.scale(s/40,s/40);g.lineJoin='round';
    shape('M-19-6Q-16 12-7 13V17H7V13Q16 12 19-6Z','#f3ead6',2.6);oval(0,-6,19,5.5,'#d8c8a6',2.4);if(full)oval(0,-5.6,15,3.8,tint);
    g.restore();
  }
  function word(text,x,y,size,fill){g.font='900 '+size.toFixed(1)+'px Seogwan,serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=size*.3;g.strokeStyle='#3a1208';g.strokeText(text,x,y);g.fillStyle=fill;g.fillText(text,x,y);}
  // Head positions are pixels of the 192px picture, as on the night deck.
  function soldier(c,t){
    // Everyone looks to the pot, then turns to the road the ghosts will come by.
    const s=c.size,face=age<plan.end-.12&&c.x>P.x+2?-1:1,hungry=c.state==='hungry',bad=c.state==='backlash';
    const sip=clamp((age-c.at-POUR)/SIP,0,1),since=age-c.at-POUR-SIP*.6,joy=c.done&&age>plan.end?soft(clamp((age-plan.end)/.22,0,1)):0;
    const hop=c.done&&!calm()&&!bad?Math.max(0,Math.sin(clamp(since/.34,0,1)*Math.PI))*s*.1+joy*Math.abs(Math.sin(t*7+c.i*.5))*s*.05:0;
    const lean=sip>0&&sip<1?-.17*Math.sin(Math.PI*sip):bad&&c.done?Math.sin(t*30)*.03:hungry&&age>plan.end?.13:0;
    oval(c.x,c.y+1,s*.25,s*.055,'rgba(14,6,8,.5)');
    if(c.done){flash(c.x,c.y-s*.4,s*.62,bad?'#a8d05a':'#ffcf5a',.42+.12*Math.sin(t*5+c.beat),s*.7);flash(c.x,c.y,s*.42,bad?'#8fb84a':'#ffe08a',.7,s*.13);}
    g.save();g.translate(c.x,c.y-hop);if(face<0)g.scale(-1,1);
    CombatSprites.draw(g,c.type,s,0,{lean:lean+joy*.03,breath:calm()?0:.012*Math.sin(t*2.2+c.beat),reach:-.32*joy,stance:joy*.5});
    if(o.drink&&!joy&&(hungry||age<c.at+POUR+SIP*1.15)){
      const h=NightStage.head[c.type]||[88,58],fx=window.ACTOR_FOOT_X?.[c.type]??.5,mx=(h[0]/192-fx+.1)*s,my=(h[1]/192-.9)*s,up=sip>0?Math.sin(Math.PI*Math.min(1,sip*1.1)):0;
      bowl(mix(mx+s*.05,mx,up),mix(my+s*.23,my,up),s*.27,-1.05*up,!hungry&&age>c.at+POUR*.8&&sip<.75);
    }
    g.restore();
    if(age>c.at&&age<c.at+POUR&&!hungry){
      // Its share leaps out of the pot and lands in the bowl.
      for(let i=thrifty()?2:5;i>=0;i--){const k=clamp((age-c.at)/POUR-i*.05,0,1),x=mix(P.x,c.x+face*s*.08,k),y=mix(P.y-P.r*.8,c.y-s*.38,k)-Math.sin(Math.PI*k)*P.r*1.3;flash(x,y,P.r*(.36-i*.045),i?'#ffc24a':'#fff0b8',1-i*.13);}
    }
    if(c.done&&since>0&&since<.5&&!calm()){const k=since/.5;g.globalAlpha=1-k;g.lineWidth=s*.05*(1-k)+1;g.strokeStyle=bad?'#c8e080':'#fff0b0';g.beginPath();g.ellipse(c.x,c.y-s*.35,s*(.2+.5*k),s*(.2+.5*k),0,0,TAU);g.stroke();g.globalAlpha=1;}
  }
  function words(){
    for(const c of crew){
      const s=c.size,hungry=c.state==='hungry',k=hungry?(age-plan.end-.1-c.i*.05)/1.4:(age-c.at-POUR-SIP*.6)/.85;if(!(c.done||hungry)||k<=0||k>=1||calm())continue;
      const pop=k<.16?mix(.4,1.18,k/.16):k<.28?mix(1.18,1,(k-.16)/.12):1;g.globalAlpha=clamp((1-k)*4,0,1);
      word(hungry?'꼬르륵':c.state==='backlash'?'써!':o.drink?'꿀꺽!':'불끈!',c.x,c.y-s*.98-s*.16*k,s*.2*pop,hungry?'#c9c2d8':c.state==='backlash'?'#d6ec9c':'#ffe585');g.globalAlpha=1;
    }
  }
  function keeper(key,x,y,s,face,t,reach){
    oval(x,y+1,s*.25,s*.055,'rgba(14,6,8,.5)');g.save();g.translate(x,y);if(face<0)g.scale(-1,1);
    CombatSprites.draw(g,key,s,0,{breath:calm()?0:.012*Math.sin(t*2+face),reach});g.restore();
  }
  function draw(now){
    if(!on)return;if(cv.clientWidth!==W||cv.clientHeight!==H)layout();if(!W||!H||!back)return;
    const dt=last?clamp((now-last)/1000,0,.06):0,t=now/1000;last=now;age+=dt*(calm()||S.wave<3?1:1.5)*(S.speed===2?1.25:1);
    while(cues.length&&cues[0].at<=age&&!over)cues.shift().fn();
    if(!on)return;
    g.setTransform(q,0,0,q,0,0);g.drawImage(back,0,0,W,H);CombatSprites.frame(1000);
    const ks=wide?H*.32:Math.min(W*.3,H*.14),ky=P.y+P.r*1.55,off=wide?P.r*2.5:Math.min(P.r*2.15,W*.385);
    keeper('healer',P.x-off,ky,ks,1,t,0);keeper('missionary',P.x+off,ky,ks*1.06,-1,t,calm()?0:.05*Math.sin(t*1.7));
    flash(P.x+off-ks*.42,ky-ks*.62,ks*.6,'#ffd98a',.4+.07*Math.sin(t*3.1));
    pot(t);falling();
    for(const c of crew.slice().sort((a,b)=>a.y-b.y))soldier(c,t);
    for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.l-=dt;if(b.l<=0){bits.splice(i,1);continue;}b.vy+=P.r*13*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;g.globalAlpha=clamp(b.l*4,0,1);oval(b.x,b.y,b.s,b.s,b.c);}
    g.globalAlpha=1;words();
    if(age>=plan.out)finish();
  }
  return {begin,draw,hurry,finish,stop,state:()=>({age,...plan,done:crew.filter(c=>c.done).length})};
})();

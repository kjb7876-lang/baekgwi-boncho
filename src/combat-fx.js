/* Battle staging: camera shake, falling foes, ink spatter, boss banners and heavy-hit numbers.
   Everything here is presentation. It is never saved, never read back by the simulation and
   never draws from the seeded rng, so a night plays out the same with or without a screen. */
const CombatFX=(()=>{
  const W=900,H=350,TAU=Math.PI*2;
  const MAX_GHOSTS=20,MAX_SPLATS=64,MAX_NUMBERS=8,MAX_TICKS=9,MAX_LOOT=44;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const motion=typeof window!=='undefined'&&window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
  let ghosts=[],splats=[],numbers=[],ticks=[],loot=[],hurt=new Map(),streak=0,streakLeft=0,purse=null;
  let trauma=0,clock=0,last=NaN,flash=0,wallGlow=0,slow=0,drag=.3,banner=null,lastBuzz=-Infinity,seed=1821,blows=new WeakMap();
  const spare={};
  const calm=()=>!!motion?.matches;
  const thrifty=()=>typeof S!=='undefined'&&S?.meta?.graphics==='economy';
  // Spatter directions only need to look irregular.
  function scatter(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function reset(){
    reels=[];sweep={n:0,left:0};feat=null;ghosts=[];splats=[];numbers=[];ticks=[];loot=[];hurt=new Map();trauma=0;flash=0;wallGlow=0;slow=0;banner=null;streak=0;streakLeft=0;blows=new WeakMap();delete spare.tale;if(typeof S!=='undefined'&&S?.battle)delete S.battle.tale;
  }
  function buzz(pattern){
    if(typeof S==='undefined'||!S?.meta?.haptics||typeof navigator==='undefined'||typeof navigator.vibrate!=='function')return;
    if(typeof document!=='undefined'&&document.hidden)return;
    const now=typeof performance!=='undefined'?performance.now():0;
    if(now-lastBuzz<140)return;
    lastBuzz=now;
    try{navigator.vibrate(pattern);}catch{}
  }
  function shake(amount){if(!calm())trauma=Math.min(1,trauma+amount);}
  // A foot coming down: felt, but it never piles up on a shake already running.
  function thump(amount){if(!calm())trauma=Math.max(trauma,amount);}
  // The moment of contact is held: the fight runs at `rate` for this many real seconds.
  function hold(seconds,rate=.3){if(!calm()&&seconds>slow){slow=seconds;drag=rate;}}
  function spatter(x,y,color,count,force=1){
    const n=thrifty()?Math.ceil(count/2):count;
    for(let i=0;i<n;i++){
      if(splats.length>=MAX_SPLATS)splats.shift();
      const a=-Math.PI*(.08+.84*scatter()),v=(45+85*scatter())*force,life=.3+.3*scatter();
      splats.push({x,y,x0:x,y0:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:1.4+2.3*scatter(),life,max:life,color:i%3?color:'#262d29'});
    }
  }
  function number(x,y,value,color='#a6eed3',size=1){
    if(!(value>=1))return;
    // Heavy hits on the same foe pile onto one figure that grows, instead of printing over each other.
    const same=numbers.find(n=>n.age<1.1&&Math.abs(n.x-x)<34&&Math.abs(n.y-y)<26);
    if(same){same.sum+=value;same.text=String(Math.round(same.sum));same.life=same.max;same.size=Math.min(1.7,Math.max(same.size,size)+.09);same.color=size>=same.top?color:same.color;same.top=Math.max(same.top,size);return;}
    if(numbers.length>=MAX_NUMBERS)numbers.shift();
    numbers.push({x:x+(scatter()-.5)*16,y,sum:value,text:String(Math.round(value)),color,size,top:size,age:0,life:.8,max:.8});
  }
  // Every ordinary hit leaves a small pale figure, so a line of soldiers visibly wears a foe down.
  // For the dawn report and the book of names (annals.js): who did how much, whose last blows, who fell, which chief.
  // It lives in the night itself, so a night picked up again after a reload still knows its beginning. No rule reads it.
  const tale=()=>(typeof S!=='undefined'&&S?.battle||spare).tale||=({sum:{},k:{},f:{},boss:null});
  // Reading never writes; the dawn report hands in the night it was given, since the next battle may already be set.
  const told=t=>t||(typeof S!=='undefined'&&S?.battle||spare).tale||{sum:{},k:{},f:{},boss:null};
  const add=(list,uid,n)=>{list[uid]=(list[uid]||0)+n;};
  function credit(uid,value){if(uid!=null&&value>0)add(tale().sum,uid,Math.round(value*10)/10);}
  function blow(e,uid){if(uid!=null&&!blows.has(e)){blows.set(e,uid);add(tale().k,uid,1);}}
  const credits=t=>Object.entries(told(t).sum).map(([uid,sum])=>({uid:+uid,sum})).sort((a,b)=>b.sum-a.sum);
  function tally(x,y,value){
    if(!(value>=1)||thrifty())return;
    if(ticks.length>=MAX_TICKS)ticks.shift();
    const under=numbers.some(n=>Math.abs(n.x-x)<34&&Math.abs(n.y-y)<30)?26:0;
    ticks.push({x:x+(scatter()-.5)*26,y:y+under+(scatter()-.5)*10,dx:(scatter()-.5)*26,text:String(Math.round(value)),life:.55,max:.55});
  }
  // Coins spring from the fallen and fly to the purse. The purse itself was already paid by the simulation.
  function drop(e){
    const n=thrifty()?1:e.boss?14:e.elite?7:e.pack?(e.coin?1:0):e.tiny?1:3;
    if(!n)return;
    if(typeof NightStage!=='undefined')NightStage.expect();
    for(let i=0;i<n;i++){
      if(loot.length>=MAX_LOOT)loot.shift();
      const a=-Math.PI*(.2+.6*scatter()),v=60+90*scatter();
      loot.push({x:e.x,y:e.y-20,dx:0,dy:0,vx:Math.cos(a)*v,vy:Math.sin(a)*v*1.25,age:-i*.03,wait:.34+.2*scatter(),spin:scatter()*6,from:null});
    }
  }
  /* 전리품 패: 이름 있는 적이 떨군 것을 도는 엽전으로 보인다. 무엇인지는 전투가 이미 정했고 여기서는 멈출 때까지 가릴 뿐이다. */
  const SPOIL={jar:['약','탕약 단지 +1','#ffb765'],lamp:['등','등불 가득','#ffe08a'],wall:['성','성문 수리','#a9dfaa']},SPIN=.62;
  let reels=[];
  function spoil(e,got){
    if(reels.length>=4)reels.shift();
    reels.push({x:e.x,y:e.y,got,age:e.boss?-1.1:-.12,rung:false});
  }
  /* 한꺼번에 쓰러진 수. 잇따라 넘어지는 동안 숫자가 자라고, 많을수록 손맛이 무거워진다. */
  const SWEEP=[[5,'한꺼번에'],[9,'일망타진'],[15,'싹쓸이']];
  let sweep={n:0,left:0},feat=null;
  function mow(e){
    if(sweep.left<=0)sweep={n:0,x:0,y:0,left:0};
    sweep.n++;sweep.x+=e.x;sweep.y+=e.y;sweep.left=.45;
    const n=sweep.n,step=SWEEP.findIndex(s=>s[0]===n);if(n<5)return;
    if(step>=0){shake(.3+.2*step);hold([.09,.14,.24][step],.08);buzz([14,24,44][step]);if(typeof sfx==='function')sfx('streak',step);if(step===2)flash=Math.max(flash,.22);}
    feat={n,x:sweep.x/n,y:sweep.y/n,title:SWEEP.filter(s=>s[0]<=n).pop()[1],life:1.25,pop:step>=0?1:.45,top:n>=15?2:n>=9?1:0};
  }
  // The last of the night goes down slowly.
  function finale(){hold(.85,.16);shake(.55);flash=Math.max(flash,.16);if(typeof sfx==='function')sfx('sunder');}
  const STREAK=2.6;
  function chain(){
    streak=streakLeft>0?streak+1:1;streakLeft=STREAK;
    if(typeof NightStage!=='undefined')NightStage.streak(streak);
  }
  function kill(e){
    if(ghosts.length>=MAX_GHOSTS)ghosts.shift();
    const life=e.boss?2.3:e.grade===2?1.3:e.elite?.95:.7;
    ghosts.push({e:{...e,hit:0,shield:0},life,max:life,burst:.16});
    spatter(e.x,e.y-26,e.color||'#af6b57',e.boss?16:e.elite?9:e.tiny?3:5,e.boss?1.5:1);
    if(!e.boss&&typeof sfx==='function')sfx('kill',e.key,(e.x-450)/450);
    drop(e);Fray.fall(e);if(!e.tiny||e.pack){chain();mow(e);}
    if(e.boss){tale().boss={key:CombatSprites.enemyKey(e),name:e.name||'',by:blows.get(e)};shake(.95);flash=.5;slow=0;hold(.8);buzz([40,50,90]);}
    else if(e.elite){
      // One with a name falls inside a held breath: longer for a boss than for a mid-boss.
      const big=e.grade===2;shake(big?.85:.6);hold(big?.5:.26,.12);buzz(big?[30,30,60]:26);if(big)flash=Math.max(flash,.26);if(typeof sfx==='function')sfx(big?'bossdown':'sunder',e.move,0,e.id);
      if(typeof DuelScene!=='undefined'){DuelScene.brush.add({what:'ring',x:e.x,y:e.y,color:'#ffe3ad',r:big?230:150,life:.8});DuelScene.brush.add({what:'shards',x:e.x,y:e.y,life:.8});}
    }
  }
  function wall(lost,y=250){
    if(!(lost>0))return;
    shake(Math.min(.85,.45+lost/45));wallGlow=.42;
    spatter(146,y-20,'#b98e62',6,1.1);buzz(18);
  }
  function allyHit(u,lost,down){
    if(lost>0)hurt.set(u.uid,.22);
    if(down){if(typeof sfx==='function')sfx('fallen');tale().f[u.uid]=1;shake(.4);buzz([20,30,20]);}
  }
  function hurtOf(u){const left=hurt.get(u.uid)||0;return left>0?left/.22:0;}
  function announce(title,detail,color='#c88573',seconds=2.3){
    banner={title,detail,color,life:seconds,max:seconds,landed:false};
  }
  // A great foe calls its art: the band opens wide on its face while the fight holds its breath.
  const faces=new Map();
  function cutIn(e,title,detail){
    announce(title,detail,e.color,1.7);const key=CombatSprites.enemyKey(e);let img=faces.get(key);
    if(!img&&typeof Image==='function'){img=new Image();img.src=Tableau.source('face:'+key);faces.set(key,img);}
    banner.face=img;hold(1.1,.16);buzz([20,30,20,30,90]);
  }
  function bossEnter(e,label){
    announce(e.name,label+' · '+e.trait,e.color);buzz([30,40,60]);
  }
  const hush=()=>{banner=null;},naming=()=>!!banner;
  function phaseShift(e){
    shake(.6);flash=Math.max(flash,.3);spatter(e.x,e.y-34,e.color||'#c88573',10,1.3);buzz([24,30,24]);
  }
  // Called from the frame loop, so slow motion ends even while the field is scrolled away.
  function pace(dt){
    // The fight stands still while a leader is being shown.
    if(typeof BossScene!=='undefined'&&!BossScene.pace())return 0;
    if(slow<=0)return 1;
    slow-=dt;return drag;
  }
  function step(t){
    const dt=Number.isFinite(last)?clamp(t-last,0,.1):0;last=t;
    if(!dt)return;
    clock+=dt;
    const speed=typeof S!=='undefined'&&S?.speed===2?2:1,gdt=dt*speed*(slow>0?drag:1);
    if(typeof DuelScene!=='undefined'){DuelScene.step(gdt);ArtsScene.step(gdt);}
    trauma=Math.max(0,trauma-dt*1.9);flash=Math.max(0,flash-dt);wallGlow=Math.max(0,wallGlow-dt);
    for(const [uid,left] of hurt){if(left<=dt)hurt.delete(uid);else hurt.set(uid,left-dt);}
    for(const gh of ghosts){
      gh.life-=gdt;
      if(gh.e.boss&&gh.life<.95&&!gh.down){gh.down=true;if(typeof DuelScene!=='undefined')DuelScene.show('fall',gh.e);}
      if(gh.e.boss&&gh.life>.95){
        gh.burst-=gdt;
        if(gh.burst<=0){gh.burst=.16;spatter(gh.e.x+(scatter()-.5)*44,gh.e.y-20-scatter()*60,gh.e.color||'#c88573',4,1.2);}
      }
    }
    ghosts=ghosts.filter(gh=>gh.life>0);
    for(const p of splats){p.life-=gdt;p.x+=p.vx*gdt;p.y+=p.vy*gdt;p.vy+=260*gdt;}
    splats=splats.filter(p=>p.life>0);
    for(const n of numbers){n.life-=gdt;n.age+=gdt;}
    numbers=numbers.filter(n=>n.life>0);
    for(const n of ticks)n.life-=gdt;
    ticks=ticks.filter(n=>n.life>0);
    streakLeft=Math.max(0,streakLeft-gdt);
    sweep.left-=gdt;if(feat){feat.life-=dt;feat.pop=Math.max(0,feat.pop-dt*5);if(feat.life<=0)feat=null;}
    for(const r of reels){r.age+=dt;if(!r.rung&&r.age>=SPIN){r.rung=true;if(typeof sfx==='function')sfx('glint');buzz(18);}}
    reels=reels.filter(r=>r.age<2.1);
    for(const c of loot){
      c.age+=dt;if(c.age<0)continue;
      if(c.age<c.wait){c.dx+=c.vx*dt;c.dy+=c.vy*dt;c.vy+=430*dt;if(c.dy>19){c.dy=19;c.vy*=-.35;c.vx*=.5;}}
    }
    loot=loot.filter(c=>!c.done&&c.age<1.6);
    if(banner&&!(typeof BossScene!=='undefined'&&BossScene.open())){
      banner.life-=dt;
      if(!banner.landed&&banner.max-banner.life>=.34){banner.landed=true;shake(.7);}
      if(banner.life<=0)banner=null;
    }
  }
  // The field is drawn slightly enlarged while it shakes, so no edge of the canvas is uncovered.
  function camera(g,scale=1){
    if(trauma<=.01)return;
    const reach=clamp(6/Math.max(.2,scale),7,14),a=reach*trauma*trauma;
    const dx=a*(Math.sin(clock*71)+.5*Math.sin(clock*113+1))/1.5;
    const dy=a*.6*(Math.sin(clock*89+2)+.5*Math.sin(clock*127))/1.5;
    const k=1+2*a/H;
    g.translate(W/2+dx,H/2+dy);g.scale(k,k);g.translate(-W/2,-H/2);
  }
  // The same shake as an offset in screen pixels, for the tall night whose own camera places it.
  function jolt(){
    if(trauma<=.01)return null;
    const a=11*trauma*trauma;
    return {x:a*(Math.sin(clock*71)+.5*Math.sin(clock*113+1))/1.5,y:a*.7*(Math.sin(clock*89+2)+.5*Math.sin(clock*127))/1.5,k:1+.02*trauma*trauma};
  }
  const ease=k=>1-(1-k)*(1-k)*(1-k);
  function paintBanner(g,v){
    const b=banner,age=b.max-b.life,arrive=clamp(age/.24,0,1),leave=clamp(b.life/.36,0,1),env=Math.min(arrive,leave);
    const s=v.scale||1,size=v.tall?clamp(v.w*.092,42,62):clamp(24/s,36,54),small=size*(v.tall?.34:.4),face=b.face?.naturalWidth?b.face:null,band=size*(face?3.1:1.86);
    // On the tall screen the band hangs clear of the boss's gauge, however short the phone.
    const cy=v.y+Math.max(v.tall?(NightScene.inset().top+74)/s+band*.5:band*.6,v.h*(v.tall?.34:.27)),x1=v.x+v.w+40,x0=x1-(v.w+80)*ease(arrive);
    g.save();
    g.fillStyle='rgba(8,12,10,'+(.3*env).toFixed(3)+')';g.fillRect(v.x-40,v.y-40,v.w+80,v.h+80);
    g.globalAlpha=leave;
    // One loaded brush stroke swept in from the side the enemy marches from.
    g.beginPath();g.moveTo(x1,cy-band/2);g.lineTo(x0+22,cy-band/2+2);g.lineTo(x0+7,cy-band*.2);g.lineTo(x0+16,cy-band*.06);
    g.lineTo(x0,cy+band*.12);g.lineTo(x0+30,cy+band/2-3);g.lineTo(x1,cy+band/2);g.closePath();
    g.fillStyle='rgba(13,18,16,.86)';g.fill();
    if(face){
      // The face looks out of the right half and sinks into the ink on the left.
      const w=v.w*.62,x=v.x+v.w-w+(1-ease(arrive))*150-age*7,h=w*face.naturalHeight/face.naturalWidth;
      g.save();g.clip();g.drawImage(face,x,cy-h*.44,w,h);
      const veil=g.createLinearGradient(x,0,x+w,0);veil.addColorStop(0,'rgba(13,18,16,1)');veil.addColorStop(.5,'rgba(13,18,16,.42)');veil.addColorStop(1,'rgba(13,18,16,0)');
      g.fillStyle=veil;g.fillRect(x-2,cy-band,w+60,band*2);g.restore();
    }
    g.strokeStyle=b.color;g.lineWidth=Math.max(1.2,size*.045);
    g.beginPath();g.moveTo(x0+34,cy-band/2+size*.13);g.lineTo(x1,cy-band/2+size*.11);
    g.moveTo(x0+42,cy+band/2-size*.13);g.lineTo(x1,cy+band/2-size*.11);g.stroke();
    g.globalAlpha=env;g.textAlign='center';g.textBaseline='alphabetic';
    const cx=face?v.x+v.w*.045:v.x+v.w/2+(1-ease(arrive))*70;if(face)g.textAlign='left';
    g.font='700 '+small.toFixed(1)+'px Seogwan, serif';g.fillStyle='#dc9a78';g.fillText(b.detail,cx,cy-size*.36,v.w*.92);
    g.font='800 '+size.toFixed(1)+'px Seogwan, serif';
    g.lineWidth=size*.1;g.strokeStyle='rgba(8,10,9,.8)';g.strokeText(b.title,cx,cy+size*.56,v.w*.92);
    g.fillStyle='#f3dfae';g.fillText(b.title,cx,cy+size*.56,v.w*.92);
    g.restore();
  }
  function paintReels(g,v,up,k){
    const R=v.tall?17:13,keys=Object.keys(SPOIL);g.save();g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
    for(const r of reels){
      if(r.age<0)continue;const done=r.age>=SPIN,since=r.age-SPIN,leave=clamp((2.1-r.age)/.3,0,1),n=r.got.length,gap=R*(n>1?5.7:0);
      const mid=clamp(r.x,v.x+gap*(n-1)/2+R*3,v.x+v.w-gap*(n-1)/2-R*3);
      r.got.forEach((what,i)=>{
        const x=mid+(i-(n-1)/2)*gap,y=up(r.y)-58*k-26*ease(clamp(r.age/.3,0,1))*k-(done?8*ease(clamp(since/.8,0,1)):0),pop=done?1+.5*Math.max(0,1-since/.16):1,spin=done?0:r.age*21+i;
        const [glyph,text,color]=SPOIL[done?what:keys[Math.floor(r.age*15+i)%3]];g.globalAlpha=leave;
        if(done&&typeof NightScene!=='undefined')NightScene.glow(g,x,y,R*(2.4+1.6*Math.max(0,1-since/.4)),color,.8*leave);
        g.save();g.translate(x,y);g.scale(pop*(Math.abs(Math.cos(spin))*.8+.2),pop);
        g.fillStyle='#4a2410';g.beginPath();g.arc(0,1.5,R+2,0,TAU);g.fill();g.fillStyle=done?color:'#d9a24a';g.beginPath();g.arc(0,0,R,0,TAU);g.fill();g.strokeStyle='#fff2c8';g.lineWidth=2;g.beginPath();g.arc(0,0,R*.82,0,TAU);g.stroke();
        g.fillStyle='#3b1a0a';g.font='900 '+(R*1.15).toFixed(1)+'px Seogwan, serif';g.fillText(glyph,0,1);g.restore();
        if(done){g.font='800 '+(v.tall?15.5:12)+'px Seogwan, serif';g.lineWidth=4;g.strokeStyle='rgba(20,12,8,.9)';g.strokeText(text,x,y+R*1.75);g.fillStyle='#ffeec2';g.fillText(text,x,y+R*1.75);}
      });
    }
    g.restore();
  }
  function paintFeat(g,v,up,k){
    const f=feat,px=(v.tall?[34,44,56]:[22,28,36])[f.top]*(1+.7*f.pop),a=clamp(f.life/.35,0,1),x=clamp(f.x,v.x+px*2.6,v.x+v.w-px*2.6);
    let y=up(f.y)-(74+26*(1.25-f.life))*k;
    // A name or a clock already stands over a ranked foe: the count goes above it.
    for(const e of S.battle?.enemies||[])if(Arts.grade(e)&&e.hp>0&&Math.abs(e.x-f.x)<120&&Math.abs(e.y-f.y)<90)y=Math.min(y,Math.max(up(e.y)-((e.boss?236:e.grade===2?214:196)+(e.channel>0?34:0))*k,up(180)-150*k));
    g.save();g.globalAlpha=a;g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round';
    if(typeof NightScene!=='undefined'&&f.top)NightScene.glow(g,x,y-px*.3,px*2.6,'#ff9a3c',.55*a,px*1.3);
    g.font='900 '+px.toFixed(1)+'px Seogwan, serif';g.lineWidth=px*.2;g.strokeStyle='#5a1a08';const n=f.n+'마리!';g.strokeText(n,x,y);g.fillStyle=['#ffe9b8','#ffd765','#fff2a8'][f.top];g.fillText(n,x,y);
    g.font='800 '+(px*.42).toFixed(1)+'px Seogwan, serif';g.lineWidth=px*.1;g.strokeText(f.title,x,y-px*1.12);g.fillStyle='#ffbf7a';g.fillText(f.title,x,y-px*1.12);g.restore();
  }
  function coin(g,x,y,r,spin){
    const w=Math.abs(Math.cos(spin))*.82+.18;
    g.save();g.translate(x,y);g.scale(w,1);
    g.fillStyle='#8a5c1f';g.beginPath();g.arc(0,.9,r,0,TAU);g.fill();
    g.fillStyle='#efc05a';g.beginPath();g.arc(0,0,r,0,TAU);g.fill();
    g.strokeStyle='#fff0bd';g.lineWidth=r*.16;g.beginPath();g.arc(0,0,r*.74,0,TAU);g.stroke();
    g.fillStyle='#5b3d17';g.fillRect(-r*.27,-r*.27,r*.54,r*.54);g.restore();
  }
  function overlay(g,v){
    const s=v.scale||1,l=v.lens,k=l?.k||1,up=y=>l?l.ay(y):y;
    if(splats.length){
      for(const p of splats){
        const q=p.life/p.max;
        g.globalAlpha=Math.min(1,q*1.7);g.fillStyle=p.color;
        g.beginPath();g.ellipse(p.x0+(p.x-p.x0)*k,up(p.y0)+(p.y-p.y0)*k,p.r*(.55+.45*q)*k,p.r*k,0,0,TAU);g.fill();
      }
      g.globalAlpha=1;
    }
    if(wallGlow>0){
      const glow=g.createLinearGradient(v.x,0,v.x+230,0);
      glow.addColorStop(0,'rgba(222,104,74,'+(.5*wallGlow/.42).toFixed(3)+')');glow.addColorStop(1,'rgba(222,104,74,0)');
      g.fillStyle=glow;g.fillRect(v.x-40,v.y-40,270,v.h+80);
    }
    if(loot.length){
      const home=v.tall&&purse&&l?l.field(purse[0],purse[1]):null,r=v.tall?6.2*k*.8:4.6;
      for(const c of loot){
        if(c.age<0)continue;
        const x=c.x+c.dx*k,y=up(c.y)+c.dy*k;
        if(c.age<c.wait||!home){g.globalAlpha=home?1:clamp((1.1-c.age)/.4,0,1);coin(g,x,y,r,c.spin+c.age*13);continue;}
        const q=(c.age-c.wait)/.52;
        if(q>=1){if(!c.done){c.done=true;if(typeof NightStage!=='undefined')NightStage.coin();}continue;}
        // Slow to leave, quick to arrive, swinging wide on the way.
        const e=q*q*(1.6-.6*q),bend=Math.sin(Math.PI*e)*(c.spin>3?62:-46);
        g.globalAlpha=1;
        const px=x+(home[0]-x)*e+bend,py=y+(home[1]-y)*e;
        if(typeof NightScene!=='undefined')NightScene.glow(g,px,py,r*2.6,'#ffcf6a',.6);
        coin(g,px,py,r*(1-.25*e),c.spin+c.age*17);
      }
      g.globalAlpha=1;
    }
    if(ticks.length){
      const px=v.tall?13.5:clamp(8.5/s,9,17);
      g.save();g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round';g.font='800 '+px.toFixed(1)+'px sans-serif';g.lineWidth=px*.24;
      for(const n of ticks){
        const q=1-n.life/n.max;g.globalAlpha=clamp(n.life/.2,0,1)*.92;
        const x=n.x+n.dx*q*k,y=up(n.y)-(26*q-20*q*q)*k;
        g.strokeStyle='rgba(12,18,16,.8)';g.strokeText(n.text,x,y);g.fillStyle='#f2ead0';g.fillText(n.text,x,y);
      }
      g.restore();
    }
    if(numbers.length){
      const base=v.tall?21:clamp(12/s,14,28);
      g.save();g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round';
      for(const n of numbers){
        const q=1-n.life/n.max,pop=1+.62*clamp(1-q/.15,0,1),px=base*(n.size||1);
        g.globalAlpha=clamp(n.life/.25,0,1);
        g.font='900 '+(px*pop).toFixed(1)+'px Seogwan, sans-serif';
        g.lineWidth=px*.24;g.strokeStyle='rgba(20,14,10,.9)';
        const y=up(n.y)-30*ease(Math.min(1,n.age/n.max))*k;
        g.strokeText(n.text,n.x,y);g.fillStyle=n.color;g.fillText(n.text,n.x,y);
      }
      g.restore();
    }
    if(reels.length)paintReels(g,v,up,k);
    if(feat)paintFeat(g,v,up,k);
    if(flash>0){g.fillStyle='rgba(255,243,214,'+(.4*Math.min(1,flash/.5)).toFixed(3)+')';g.fillRect(v.x-40,v.y-40,v.w+80,v.h+80);}
    if(banner)paintBanner(g,v);
  }
  return {spoil,finale,reset,calm,shake,thump,hold,buzz,spatter,number,tally,credit,credits,blow,deeds:()=>told(),tolls:()=>told().k,downs:()=>told().f,felled:t=>told(t).boss,kill,wall,allyHit,hurtOf,announce,cutIn,hush,naming,bossEnter,phaseShift,pace,step,camera,jolt,overlay,
    thrifty,ghosts:()=>ghosts,setPurse(x,y){purse=x==null?null:[x,y];},state:()=>({ghosts:ghosts.length,splats:splats.length,numbers:numbers.length,trauma,flash,slow,banner:banner?{title:banner.title,detail:banner.detail}:null})};
})();

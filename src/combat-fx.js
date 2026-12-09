/* Battle staging: camera shake, falling foes, ink spatter, boss banners and heavy-hit numbers.
   Everything here is presentation. It is never saved, never read back by the simulation and
   never draws from the seeded rng, so a night plays out the same with or without a screen. */
const CombatFX=(()=>{
  const W=900,H=350,TAU=Math.PI*2;
  const MAX_GHOSTS=20,MAX_SPLATS=64,MAX_NUMBERS=14;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const motion=typeof window!=='undefined'&&window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
  let ghosts=[],splats=[],numbers=[],hurt=new Map();
  let trauma=0,clock=0,last=NaN,flash=0,wallGlow=0,slow=0,banner=null,lastBuzz=-Infinity,seed=1821;
  const calm=()=>!!motion?.matches;
  const thrifty=()=>typeof S!=='undefined'&&S?.meta?.graphics==='economy';
  // Spatter directions only need to look irregular.
  function scatter(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function reset(){
    ghosts=[];splats=[];numbers=[];hurt=new Map();trauma=0;flash=0;wallGlow=0;slow=0;banner=null;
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
  function spatter(x,y,color,count,force=1){
    const n=thrifty()?Math.ceil(count/2):count;
    for(let i=0;i<n;i++){
      if(splats.length>=MAX_SPLATS)splats.shift();
      const a=-Math.PI*(.08+.84*scatter()),v=(45+85*scatter())*force,life=.3+.3*scatter();
      splats.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:1.4+2.3*scatter(),life,max:life,color:i%3?color:'#262d29'});
    }
  }
  function number(x,y,value,color='#a6eed3'){
    if(!(value>=1))return;
    if(numbers.length>=MAX_NUMBERS)numbers.shift();
    numbers.push({x:x+(scatter()-.5)*16,y,text:String(Math.round(value)),color,life:.8,max:.8});
  }
  function kill(e){
    if(ghosts.length>=MAX_GHOSTS)ghosts.shift();
    const life=e.boss?1.25:e.elite?.7:e.tiny?.3:.44;
    ghosts.push({e:{...e,hit:0,shield:0},life,max:life,burst:.16});
    spatter(e.x,e.y-26,e.color||'#af6b57',e.boss?16:e.elite?9:e.tiny?3:5,e.boss?1.5:1);
    if(e.boss){shake(.95);flash=.5;if(!calm())slow=.5;buzz([40,50,90]);}
    else if(e.elite){shake(.5);buzz(26);}
  }
  function wall(lost,y=250){
    if(!(lost>0))return;
    shake(Math.min(.85,.45+lost/45));wallGlow=.42;
    spatter(146,y-20,'#b98e62',6,1.1);buzz(18);
  }
  function allyHit(u,lost,down){
    if(lost>0)hurt.set(u.uid,.22);
    if(down){shake(.4);buzz([20,30,20]);}
  }
  function hurtOf(u){const left=hurt.get(u.uid)||0;return left>0?left/.22:0;}
  function announce(title,detail,color='#c88573',seconds=2.3){
    banner={title,detail,color,life:seconds,max:seconds,landed:false};
  }
  function bossEnter(e,label){
    announce(e.name,label+' · '+e.trait,e.color);buzz([30,40,60]);
  }
  function phaseShift(e){
    shake(.6);flash=Math.max(flash,.3);spatter(e.x,e.y-34,e.color||'#c88573',10,1.3);buzz([24,30,24]);
  }
  // Called from the frame loop, so slow motion ends even while the field is scrolled away.
  function pace(dt){
    if(slow<=0)return 1;
    slow-=dt;return .3;
  }
  function step(t){
    const dt=Number.isFinite(last)?clamp(t-last,0,.1):0;last=t;
    if(!dt)return;
    clock+=dt;
    const speed=typeof S!=='undefined'&&S?.speed===2?2:1,gdt=dt*speed*(slow>0?.3:1);
    trauma=Math.max(0,trauma-dt*1.9);flash=Math.max(0,flash-dt);wallGlow=Math.max(0,wallGlow-dt);
    for(const [uid,left] of hurt){if(left<=dt)hurt.delete(uid);else hurt.set(uid,left-dt);}
    for(const gh of ghosts){
      gh.life-=gdt;
      if(gh.e.boss&&gh.life>.25){
        gh.burst-=gdt;
        if(gh.burst<=0){gh.burst=.16;spatter(gh.e.x+(scatter()-.5)*44,gh.e.y-20-scatter()*60,gh.e.color||'#c88573',4,1.2);}
      }
    }
    ghosts=ghosts.filter(gh=>gh.life>0);
    for(const p of splats){p.life-=gdt;p.x+=p.vx*gdt;p.y+=p.vy*gdt;p.vy+=260*gdt;}
    splats=splats.filter(p=>p.life>0);
    for(const n of numbers)n.life-=gdt;
    numbers=numbers.filter(n=>n.life>0);
    if(banner){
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
  const ease=k=>1-(1-k)*(1-k)*(1-k);
  function paintBanner(g,v){
    const b=banner,age=b.max-b.life,arrive=clamp(age/.24,0,1),leave=clamp(b.life/.36,0,1),env=Math.min(arrive,leave);
    const s=v.scale||1,size=clamp(24/s,36,54),small=size*.4,band=size*1.86;
    const cy=v.y+Math.max(band*.6,v.h*.27),x1=v.x+v.w+40,x0=x1-(v.w+80)*ease(arrive);
    g.save();
    g.fillStyle='rgba(8,12,10,'+(.3*env).toFixed(3)+')';g.fillRect(v.x-40,v.y-40,v.w+80,v.h+80);
    g.globalAlpha=leave;
    // One loaded brush stroke swept in from the side the enemy marches from.
    g.beginPath();g.moveTo(x1,cy-band/2);g.lineTo(x0+22,cy-band/2+2);g.lineTo(x0+7,cy-band*.2);g.lineTo(x0+16,cy-band*.06);
    g.lineTo(x0,cy+band*.12);g.lineTo(x0+30,cy+band/2-3);g.lineTo(x1,cy+band/2);g.closePath();
    g.fillStyle='rgba(13,18,16,.86)';g.fill();
    g.strokeStyle=b.color;g.lineWidth=Math.max(1.2,size*.045);
    g.beginPath();g.moveTo(x0+34,cy-band/2+size*.13);g.lineTo(x1,cy-band/2+size*.11);
    g.moveTo(x0+42,cy+band/2-size*.13);g.lineTo(x1,cy+band/2-size*.11);g.stroke();
    g.globalAlpha=env;g.textAlign='center';g.textBaseline='alphabetic';
    const cx=v.x+v.w/2+(1-ease(arrive))*70;
    g.font='700 '+small.toFixed(1)+'px Seogwan, serif';g.fillStyle='#dc9a78';g.fillText(b.detail,cx,cy-size*.36,v.w*.92);
    g.font='800 '+size.toFixed(1)+'px Seogwan, serif';
    g.lineWidth=size*.1;g.strokeStyle='rgba(8,10,9,.8)';g.strokeText(b.title,cx,cy+size*.56,v.w*.92);
    g.fillStyle='#f3dfae';g.fillText(b.title,cx,cy+size*.56,v.w*.92);
    g.restore();
  }
  function overlay(g,v){
    const s=v.scale||1;
    if(splats.length){
      for(const p of splats){
        const k=p.life/p.max;
        g.globalAlpha=Math.min(1,k*1.7);g.fillStyle=p.color;
        g.beginPath();g.ellipse(p.x,p.y,p.r*(.55+.45*k),p.r,0,0,TAU);g.fill();
      }
      g.globalAlpha=1;
    }
    if(wallGlow>0){
      const glow=g.createLinearGradient(v.x,0,v.x+230,0);
      glow.addColorStop(0,'rgba(222,104,74,'+(.5*wallGlow/.42).toFixed(3)+')');glow.addColorStop(1,'rgba(222,104,74,0)');
      g.fillStyle=glow;g.fillRect(v.x-40,v.y-40,270,v.h+80);
    }
    if(numbers.length){
      const px=clamp(12/s,14,28);
      g.save();g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round';
      for(const n of numbers){
        const k=1-n.life/n.max,pop=1+.45*clamp(1-k/.16,0,1);
        g.globalAlpha=clamp(n.life/.25,0,1);
        g.font='800 '+(px*pop).toFixed(1)+'px sans-serif';
        g.lineWidth=px*.22;g.strokeStyle='rgba(15,21,18,.86)';
        const y=n.y-30*ease(k);
        g.strokeText(n.text,n.x,y);g.fillStyle=n.color;g.fillText(n.text,n.x,y);
      }
      g.restore();
    }
    if(flash>0){g.fillStyle='rgba(255,243,214,'+(.4*Math.min(1,flash/.5)).toFixed(3)+')';g.fillRect(v.x-40,v.y-40,v.w+80,v.h+80);}
    if(banner)paintBanner(g,v);
  }
  return {reset,shake,spatter,number,kill,wall,allyHit,hurtOf,announce,bossEnter,phaseShift,pace,step,camera,overlay,
    thrifty,ghosts:()=>ghosts,state:()=>({ghosts:ghosts.length,splats:splats.length,numbers:numbers.length,trauma,flash,slow,banner:banner?{title:banner.title,detail:banner.detail}:null})};
})();

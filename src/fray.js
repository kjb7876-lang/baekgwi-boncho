/* The fray around the fight on a tall phone: the ghosts still waiting on the horizon under burning beacons, fire arrows from the
   village answered by ghost fire, powder smoke, dust, and what a night of fighting leaves on the ground.
   Decoration only, like combat-fx.js: it reads the battle, never writes to it, is never saved and never draws from the seeded rng.
   The crowd on the horizon follows the count of foes left on the gauge, so it thins as the night is won. */
const Fray=(()=>{
  const TAU=Math.PI*2,ROW=207,HORDE=30,MAX_PUFFS=14,MAX_SCARS=34,MAX_FIRES=7,MAX_ARROWS=17;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const motion=typeof window!=='undefined'&&window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
  const calm=()=>!!motion?.matches;
  let battle=null,last=NaN,heat=0,crowd=0,volley=1.2,seen=new WeakSet(),puffs=[],scars=[],fires=[],arrows=[],kinds=[];
  let dice=77;
  function rnd(){dice=(Math.imul(dice,1664525)+1013904223)>>>0;return dice/4294967296;}
  const push=(list,max,item)=>{if(list.length>=max)list.shift();list.push(item);};
  function reset(b=null){battle=b;last=NaN;heat=0;crowd=0;volley=1.2;seen=new WeakSet();puffs=[];scars=[];fires=[];arrows=[];kinds=[];}

  /* ── What happens: positions are field units; `up` is height above the ground row ── */
  function puff(x,y,up,r,dark,life=1.5){push(puffs,MAX_PUFFS,{x,y,up,r,dark,life,max:life,vx:(rnd()-.35)*14,vy:9+rnd()*10});}
  function fire(x,y,size,life,cold){push(fires,MAX_FIRES,{x,y,size,life,cold,n:rnd()*9});}
  function scar(x,y,kind){push(scars,MAX_SCARS,{x,y,kind,a:(rnd()-.5)*1.3,s:.8+rnd()*.4});}
  // A fallen foe leaves a broken blade, a paper charm or a rag where it stood.
  function fall(e){
    if(CombatFX.thrifty()||e.pack&&rnd()<.45)return;
    scar(e.x+(rnd()-.5)*22,e.y+(rnd()-.3)*9,2+Math.floor(rnd()*3));
  }
  function loose(l){
    const f=l.f,n=7+Math.round(4*heat),hy=horizon(f),far=f.left+f.span;
    if(typeof Sound!=='undefined')Sound.play('arrow',.6+.5*heat,-.5);
    for(let i=0;i<n;i++){
      // One of each volley drops short and stays standing in the road.
      const short=!i,y=203+rnd()*104;
      push(arrows,MAX_ARROWS,{x0:f.left-26-rnd()*24,y0:l.gy(212+rnd()*86)-60*l.k,x1:f.left+f.span*(short?.62+.36*rnd():.46+.54*rnd()),y1:short?l.gy(y):hy-2+rnd()*5,y:short?y:null,age:-i*.06-rnd()*.05,time:1.05+rnd()*.25,high:160+rnd()*110});
    }
    // The other side throws ghost fire back. It burns out on the road, short of the line and the gate.
    for(let i=0;i<Math.round(1+4*heat);i++){
      const y=212+rnd()*96;
      push(arrows,MAX_ARROWS,{cold:true,x0:far-rnd()*f.span*.3,y0:hy-22,x1:f.left+f.span*(.56+.3*rnd()),y1:l.gy(y),y,age:-1-i*.17,time:1.15+rnd()*.3,high:110+rnd()*90});
    }
  }
  function watch(b){
    for(const f of b.fx||[]){
      if(seen.has(f))continue;seen.add(f);
      if(f.kind==='muzzle')puff(f.x+12,f.y+22,22,9*(f.size||1),false);
      else if(f.kind==='slash')CombatFX.spatter(f.x2,f.y2,'#ffdf9a',3,1.25);
      else if(f.kind==='explosion'||f.kind==='brew'){
        const y=f.y+(f.kind==='brew'?0:22);
        scar(f.x,y,0);if(f.x>170){fire(f.x+(rnd()-.5)*30,y+3,.8+.3*rnd(),2.6+2*rnd());puff(f.x,y,20,15,true,2);}
      }
    }
  }
  function step(l,t,b){
    if(b!==battle)reset(b);
    const real=Number.isFinite(last)?clamp(t-last,0,.1):0;last=t;if(!real)return;
    const dt=real*(S.speed===2?2:1),live=(b.enemies||[]).filter(e=>e.hp>0&&!e.gone),near=live.filter(e=>e.x<623);
    const left=Math.max(0,(b.total||0)-(b.spawned||0))+live.length;
    crowd+=(Math.min(HORDE,left*.6)-crowd)*Math.min(1,dt*1.6);
    heat+=(clamp(near.length/9+(b.shots||[]).length/14,0,1)-heat)*Math.min(1,dt*1.3);
    for(const e of live)if(kinds.length<3&&!e.boss){const key=CombatSprites.enemyKey(e);if(key&&!kinds.includes(key))kinds.push(key);}
    watch(b);
    if(!calm()){
      for(const e of near)if(!(e.stun>0)&&rnd()<dt)puff(e.x+10,e.y+3,2,e.tiny?6:9,false,.8);
      volley-=dt*(1+heat);if(volley<=0&&left){volley=2.8+.7*rnd();loose(l);}
    }
    for(const p of puffs){p.life-=dt;p.x+=p.vx*dt;p.up+=p.vy*dt;}
    for(const f of fires)f.life-=dt;
    for(const a of arrows){
      a.age+=dt;if(a.age<a.time)continue;a.done=true;
      if(a.cold){fire(a.x1,a.y,.75,1.1,true);}else if(a.y!=null)scar(a.x1,a.y,1);else fire(a.x1,null,.6,.9+rnd());
    }
    puffs=puffs.filter(p=>p.life>0);fires=fires.filter(f=>f.life>0);arrows=arrows.filter(a=>!a.done);
  }

  /* ── How it looks ── */
  const horizon=f=>ROW-(f.first-f.horizon)/f.s;
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const shades=new Map(),blobs={};
  // A foe's own picture, sunk into the dark: whoever waits out there is who will come.
  function shade(key){
    if(shades.has(key))return shades.get(key);
    const c=canvas(96,96),g=c.getContext('2d');if(!g)return null;
    g.translate(48,88);if(!CombatSprites.draw(g,key,76))return null;
    g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-atop';g.globalAlpha=.66;g.fillStyle='#101c2a';g.fillRect(0,0,96,96);
    if(shades.size>8)shades.clear();shades.set(key,c);return c;
  }
  function blob(dark){
    if(blobs[dark])return blobs[dark];
    const c=canvas(32,32),g=c.getContext('2d'),grad=g.createRadialGradient(16,16,0,16,16,16),rgb=dark?'104,82,74':'206,200,184';
    grad.addColorStop(0,'rgba('+rgb+',.8)');grad.addColorStop(.5,'rgba('+rgb+',.42)');grad.addColorStop(1,'rgba('+rgb+',0)');
    g.fillStyle=grad;g.fillRect(0,0,32,32);return blobs[dark]=c;
  }
  const line=(g,color,w,...p)=>{g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke();};
  function flame(g,x,y,s,t,n,a=1,cold=false){
    const lick=calm()?1:1+.22*Math.sin(t*13+n)+.12*Math.sin(t*23+n*2);
    if(s>1)NightScene.glow(g,x,y-4*s,22*s,cold?'#3f8cff':'#ff7a2c',.45*a,15*s);
    NightScene.glow(g,x,y-8*s*lick,7*s,cold?'#6fc4ff':'#ff9440',a,14*s*lick);NightScene.glow(g,x,y-5*s,4*s,cold?'#e4fbff':'#ffeeb0',a,8*s*lick);
  }
  function horde(g,f,t){
    const y0=horizon(f),right=f.left+f.span+16,move=calm()?0:1,here=clamp(crowd/5,0,1);
    // Far fires: two beacons, their smoke leaning with the wind and sparks going up in it.
    NightScene.glow(g,f.left+f.span*.8,y0-14,f.span*.48,'#ff4f22',(.3+.36*heat)*here,120);
    for(let i=0;i<14&&here;i++){
      const n=i%2,q=(i/14+t*.055*move)%1,x=f.left+f.span*(n?.94:.63)-q*q*70+Math.sin(q*9+n*2)*7,r=(n?11:8)+q*42;
      g.globalAlpha=here*.85*(1-q)*Math.min(1,q*9);g.drawImage(blob(true),x-r,y0-18-q*(n?215:165)-r,r*2,r*2);
    }
    g.globalAlpha=1;
    if(here)for(const n of [0,1])flame(g,f.left+f.span*(n?.94:.63),y0-4,(n?1.5:1.1)*f.k,t,n*4,here);
    for(let i=0;i<Math.round(4+8*heat)&&here&&move;i++){
      const q=(i*.137+t*(.16+i%3*.05))%1;NightScene.glow(g,f.left+f.span*(.55+(i*.31)%.45)-q*50+Math.sin(t*2+i)*6,y0-10-q*(110+i%4*32),2.6,'#ffab58',(1-q)*here);
    }
    if(!kinds.length)return;
    for(let row=0;row<3;row++)for(let i=row;i<HORDE;i+=3){
      const show=clamp(crowd-i,0,1);if(!show)continue;
      const c=shade(kinds[i%kinds.length]);if(!c)continue;
      const x=right-i*f.span*.0205-(i*37%17),y=y0+row*7-7-Math.abs(Math.sin(t*4.2+i*1.7))*2.4*move,s=(41+row*7)*f.k*.9;
      g.globalAlpha=show;
      if(i%6===1){
        const w=3*Math.sin(t*3+i)*move;line(g,'#0c1218',1.6,x+5,y,x+5,y-s*1.25);
        g.fillStyle='#5d2520';g.beginPath();g.moveTo(x+5,y-s*1.25);g.quadraticCurveTo(x+13,y-s*1.3+w,x+21,y-s*1.16+w);g.lineTo(x+16,y-s*1.05+w);g.lineTo(x+20,y-s*.92+w);g.quadraticCurveTo(x+12,y-s*.98,x+5,y-s*.88);g.fill();
      }
      g.drawImage(c,x-s/2,y-s*.92,s,s);
      if(i%3)NightScene.glow(g,x-2,y-s*.56,6,'#ff5a38',(.8+.3*Math.sin(t*2.3+i))*show);
      if(i%7===3)NightScene.glow(g,x+7,y-s*.78,13,'#86d6ff',(.75+.2*Math.sin(t*9+i))*show,17);
    }
    g.globalAlpha=1;
  }
  // All of that is far away and small, so it is painted ten times a second on a small canvas and copied in between.
  let far=null,farAt=NaN;
  function distance(g,f,t){
    if(crowd<.02)return;
    const x=f.left+f.span*.3,y=horizon(f)-238,w=f.span*.74,h=300,q=f.s*1.1;
    if(!far){far=canvas(1,1);farAt=NaN;}
    if(!(Math.abs(t-farAt)<.1)){
      farAt=t;const W=Math.round(w*q),H=Math.round(h*q);
      if(far.width!==W||far.height!==H){far.width=W;far.height=H;}
      const c=far.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.setTransform(q,0,0,q,-x*q,-y*q);c.lineCap='round';
      horde(c,f,t);
    }
    g.drawImage(far,x,y,w,h);
  }
  function mark(g,l,s){
    g.save();g.translate(s.x,l.gy(s.y));g.scale(l.k*s.s,l.k*s.s);
    if(s.kind===0){g.fillStyle='rgba(12,10,8,.17)';for(let i=0;i<4;i++){g.beginPath();g.ellipse(Math.sin(i*2.6+s.a*4)*9,Math.cos(i*1.9)*2.6,19-i*3.6,6.4-i,0,0,TAU);g.fill();}}
    else if(s.kind===1){g.rotate(.35+s.a*.3);line(g,'#1a130c',2.6,0,0,-3,-19);line(g,'#b98f55',1.2,0,0,-3,-19);line(g,'#e9dcc0',1.8,-5,-19,-2.4,-14,-.4,-19.6);}
    else if(s.kind===2){g.rotate(s.a);line(g,'#17120d',3.4,-12,0,3,-1);line(g,'#7c5c38',1.6,-12,0,3,-1);line(g,'#9aa8a6',2.4,5,-1,13,-3);}
    else if(s.kind===3){g.rotate(s.a);g.scale(1,.6);g.fillStyle='#b99a50';g.fillRect(-3.6,-6.5,7.2,13);line(g,'#8e2a20',1.1,-1.8,-4,1.8,-4,0,-4,0,4);}
    else{g.rotate(s.a);g.fillStyle='rgba(58,48,46,.9)';g.beginPath();g.moveTo(-11,1);g.quadraticCurveTo(-4,-6,3,-2);g.lineTo(12,-3);g.lineTo(8,2);g.lineTo(11,4);g.quadraticCurveTo(-1,5,-11,1);g.fill();}
    g.restore();
  }
  // Called once the ground is painted and before anyone stands on it, so nobody is hidden by smoke.
  function paint(g,l,t,b){
    if(CombatFX.thrifty()||typeof document==='undefined')return;
    step(l,t,b);
    const f=l.f,hy=horizon(f);
    g.save();g.lineCap='round';g.lineJoin='round';
    distance(g,f,t);
    for(const s of scars)mark(g,l,s);
    for(const p of puffs){
      const q=1-p.life/p.max,r=p.r*(1+1.7*q)*l.k;
      g.globalAlpha=(p.dark?.62:.5)*(1-q)*Math.min(1,q*7);g.drawImage(blob(p.dark),p.x-r,l.gy(p.y)-p.up*l.k-r*.8,r*2,r*1.6);
    }
    g.globalAlpha=1;
    for(const o of fires)flame(g,o.x,o.y==null?hy+3:l.gy(o.y),o.size*l.k,t,o.n,clamp(o.life/.7,0,1),o.cold);
    // The gate itself burns once it has taken a beating.
    const hurt=1-S.wall/Math.max(1,S.maxWall);
    for(let i=0;i<3;i++)if(hurt>.35+i*.18){const y=l.gy(ROW+[62,16,96][i]);flame(g,NightScene.wallX(f,y)+4,y-4*l.k,1.25*l.k,t,i*3);}
    for(const a of arrows){
      if(a.age<0)continue;
      const at=q=>[a.x0+(a.x1-a.x0)*q,a.y0+(a.y1-a.y0)*q-Math.sin(Math.PI*q)*a.high],q=a.age/a.time,s=l.k*(a.cold?.7+.5*q:a.y!=null?1:1-.4*q),[x,y]=at(q);
      for(let i=3;i>0;i--){g.globalAlpha=.7-.18*i;line(g,a.cold?'#5aa8ff':i>1?'#ff7a34':'#ffd58a',(3.8-.7*i)*s,...at(Math.max(0,q-i*.045)),...at(Math.max(0,q-(i-1)*.045)));}
      g.globalAlpha=1;NightScene.glow(g,x,y,(a.cold?13:10)*s,a.cold?'#7fd0ff':'#ffb04e',1);
    }
    g.restore();
  }
  return {paint,fall,reset,state:()=>({heat,crowd,puffs:puffs.length,scars:scars.length,fires:fires.length,arrows:arrows.length})};
})();

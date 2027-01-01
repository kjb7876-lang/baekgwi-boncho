/* 우두머리전의 연출. 규칙은 duel.js에 있고 여기는 그리고 울리기만 한다: 저장하지 않고, 규칙이 읽지 않으며, 씨앗 난수를 쓰지 않는다.
   채비는 땅 위의 띠로 차오르고, 떨어지면 땅이 갈라지며, 끊기면 우두머리가 앞으로 무너져 등불 빛을 뒤집어쓴다. */
const DuelScene=(()=>{
  'use strict';
  const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),out=k=>1-(1-k)*(1-k)*(1-k);
  // What each blow throws up from the ground.
  const matter={summon:'rock',charge:'rock',iceking:'ice',ooze:'slime',plague:'fog',mudang:'bell'};
  const tint={blood:'#d8434a',root:'#a58352',rock:'#c4a17d',ice:'#c3e7f0',slime:'#b3c97c',fog:'#c99a86',bell:'#dcb0d2'};
  const chance=i=>{const n=Math.sin(i*127.1+11.7)*43758.5453;return n-Math.floor(n);};
  let clock=0,acts=[],scars=[],dim=0,marks=new WeakMap(),seen=null;
  const mark=e=>{let m=marks.get(e);if(!m){m={grow:1,squash:1,at:clock};marks.set(e,m);}return m;};
  const since=(e,k)=>{const m=marks.get(e);return m&&m[k]!==undefined?clock-m[k]:99;};
  const sound=(key,n,e)=>{if(typeof sfx==='function')sfx(key,n,0,e?.id);};
  function add(a){if(acts.length>=26)acts.shift();acts.push({age:0,seed:acts.length*7+Math.floor(clock*10),...a});}
  function reset(){acts=[];scars=[];dim=0;marks=new WeakMap();}
  // Runs on the clock of the falling dead, so a held breath holds the dust as well.
  function step(dt){
    clock+=dt;
    for(const a of acts)a.age+=dt;acts=acts.filter(a=>a.age<a.life);
    for(const s of scars)s.left-=dt;scars=scars.filter(s=>s.left>0);
  }
  // By this name src/foe-sounds.js knows what the blow is made of.
  const voice=e=>e.boss?e.key+':'+e.move:e.move;
  function show(what,e,o={}){
    const m=mark(e),kind=matter[e.key]||'rock';m[what]=clock;
    if(what==='wind'&&e.move==='art'){
      sound('roar');sound('windup',voice(e),e);add({what:'ring',x:e.x,y:e.y,color:e.color||'#c88573',r:210,life:.9});
      CombatFX.cutIn(e,Duel.title(e),'등불 '+e.need+'번으로 끊으세요');return;
    }
    if(what==='wind'){m.struck=undefined;sound('windup',voice(e),e);return;}
    if(what==='land'){
      m.blow=o.how||e.move||'slam';
      const art=o.how==='art',last=o.how==='last'||art;
      if(o.how==='curse'){CombatFX.shake(.5);sound('slam',voice(e),e);return;}
      const rows=e.aim===3?[0,1,2]:[e.aim];
      CombatFX.shake(last?1:.86);CombatFX.hold(last?.16:.1,.05);CombatFX.buzz(last?[40,30,90]:[30,20,60]);sound('slam',voice(e),e);
      if(art){add({what:'tide',color:e.color||tint[kind],x:e.x,life:1.1});add({what:'ring',x:e.x-60,y:e.y,color:'#ffe9c6',r:300,life:.8});}
      add({what:'blow',kind,rows,x:e.x-20,life:1.25});add({what:'ring',x:e.x-26,y:e.y,color:tint[kind],r:last?190:120,life:.6});
      if(kind!=='fog'&&kind!=='bell')for(const n of rows){if(scars.length>5)scars.shift();scars.push({x:o.front??240,row:n,kind,left:9,seed:n*13+scars.length*5+1});}
    }else if(what==='broken'){
      CombatFX.shake(.62);CombatFX.hold(.2,.07);CombatFX.buzz([24,20,24]);sound('sunder',voice(e),e);
      add({what:'shards',x:e.x-14,y:e.y,life:.8});add({what:'ring',x:e.x-10,y:e.y,color:'#ffdf9a',r:104,life:.55});
    }else if(what==='turn'){
      CombatFX.hold(.55,.35);CombatFX.shake(.8);sound('roar');
      add({what:'ring',x:e.x,y:e.y,color:e.color||'#c88573',r:240,life:.95});add({what:'ring',x:e.x,y:e.y,color:'#ffe9c6',r:150,life:.6});add({what:'dust',x:e.x,y:e.y,n:9,life:.9});
    }else if(what==='fall'){
      CombatFX.shake(.95);sound('crumble');add({what:'ring',x:e.x,y:e.y,color:'#ffe3ad',r:260,life:1});add({what:'dust',x:e.x,y:e.y,n:13,life:1.2});
    }
  }
  // A heavy foot comes down.
  function tread(e,gait){
    const m=mark(e),n=Math.floor((gait.phase||0)/Math.PI);
    if(m.foot===undefined){m.foot=n;return;}
    if(m.foot===n)return;m.foot=n;
    if(gait.move<.6||(e.age||0)<.4)return;
    CombatFX.thump(.36);add({what:'dust',x:e.x-8,y:e.y,n:3,life:.55});sound('tread');
  }
  /* How it carries itself: rears up over its blow, falls into it, sags when the blow is broken, rears again at a turn. */
  function pose(e){
    const m=mark(e),p={lean:0,x:0,y:0},jitter=CombatFX.calm()?0:1.5;let grow=1,squash=1;
    if(e.channel>0){
      const w=clamp(1-e.channel/(e.windup||4),0,1),up=out(Math.min(1,w*2)),late=clamp((w-.55)/.45,0,1),curse=e.move==='curse';
      p.lean=(curse?-.1:-.27)*up;p.x=(curse?0:13)*up+Math.sin(clock*46)*jitter*late;p.y=-(curse?9:5)*up;
      grow=1+(e.move==='last'||e.move==='art'?.17:curse?.06:.11)*up;
    }
    const hit=since(e,'land');
    if(hit<.85){const q=1-hit/.85,f=q*q;p.lean+=.5*f;p.x-=40*f;p.y+=4*f;squash=1-.13*f;grow=1+.07*f;}
    if(e.boss?Duel.open(e):Arts.open(e)){
      const b=clamp(since(e,'broken')/.4,0,1);
      p.lean=-.32*(1-b)+.29*b;p.x=15*(1-b);p.y=5*b+Math.sin(clock*2.6)*1.2;squash=1-.07*b;
    }else if(e.boss&&Duel.turning(e)){
      const q=since(e,'turn'),down=q<.5?Math.sin(Math.PI*q):0,roar=q>=.5?Math.sin(Math.PI*clamp((q-.5)/1.2,0,1)):0;
      p.lean=.24*down-.24*roar;p.y=5*down-6*roar;squash=1-.12*down;grow=1+.13*roar;p.x=Math.sin(clock*52)*jitter*roar;
    }
    const k=1-Math.exp(-clamp(clock-m.at,0,.1)*15);m.at=clock;
    // A blow meant for another row is struck there: it springs across just before the blow lands and walks back after it.
    const row=e.aim>=0&&e.aim<3&&['slam','last','rush','rime','root'].includes(e.move)?207+e.aim*47-e.y:0,near=e.channel>0?clamp((1-e.channel/(e.windup||4)-.88)/.1,0,1):hit<.6?1:0;
    m.leap=(m.leap||0)+(row*near-(m.leap||0))*(near?Math.min(1,k*1.7):k*.6);p.hop=Math.abs(m.leap)>1&&e.channel>0?Math.sin(Math.PI*clamp(m.leap/(row||1),0,1))*26:0;
    m.grow+=(grow-m.grow)*k;m.squash+=(squash-m.squash)*k;p.grow=m.grow;p.squash=m.squash;
    return p;
  }
  // What its body is doing, for the jointed figures: which movement, and how far into it.
  function act(e,gait){
    const w=clamp(1-e.channel/(e.windup||4),0,1),m=mark(e),o={t:clock,id:e,calm:CombatFX.calm(),step:gait.phase,walk:gait.move,draw:gait.windup,jab:gait.lunge,state:'idle',tremble:0};
    if(e.boss?Duel.open(e):Arts.open(e))o.state='open',o.q=since(e,'broken');
    else if(e.boss&&Duel.turning(e))o.state='turn',o.q=since(e,'turn'),o.tremble=o.q>.6&&o.q<1.4?1:0;
    else if(e.channel>0&&e.move)o.state='wind',o.move=e.move,o.q=w,o.tremble=clamp((w-.5)/.4,0,1);
    else if(since(e,'land')<1.6)o.state='hit',o.move=m.blow,o.q=since(e,'land');
    if(o.state!=='idle')o.walk=o.draw=o.jab=0;
    return o;
  }
  // How much of the stage it holds: rises with its warning, stands while the blow lands, and is given back.
  function limelight(e){
    if(!(e.hp>0)||e.gone)return 0;
    if(e.channel>0)return clamp((1-e.channel/(e.windup||4))*2.4,0,1);
    return clamp(1.5-since(e,'land')*2.1,0,1);
  }
  const chief=b=>(b?.enemies||[]).filter(e=>e.boss&&e.hp>0&&!e.gone&&e.channel>0&&e.move).sort((a,c)=>a.channel-c.channel)[0];
  function trail(g,pts,color,width){g.strokeStyle=color;g.lineWidth=width;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();}
  function oval(g,x,y,rx,ry,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);g.fill();}
  // Smoke is soft at its edge and lies over what is behind it; it is painted once in each colour.
  const puffs=new Map();
  function smoke(g,x,y,rx,ry,color,alpha){
    if(!(alpha>.01))return;
    let c=puffs.get(color);
    if(!c&&typeof document!=='undefined'&&document.createElement){
      c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext?.('2d'),grad=q?.createRadialGradient?.(32,32,2,32,32,31);
      if(!grad)return oval(g,x,y,rx,ry,'rgba('+color+','+(alpha*.6).toFixed(3)+')');
      [[0,1],[.45,.72],[.75,.24],[1,0]].forEach(([at,a])=>grad.addColorStop(at,'rgba('+color+','+a+')'));q.fillStyle=grad;q.fillRect(0,0,64,64);puffs.set(color,c);
    }
    if(!c)return;const was=g.globalAlpha;g.globalAlpha=was*Math.min(1,alpha);g.drawImage(c,x-rx,y-ry,rx*2,ry*2);g.globalAlpha=was;
  }
  // The lamps of the field sink while something great is on its way. Drawn under the figures, so they stand out.
  function ground(g,l,b,v,t){
    if(seen!==b){seen=b;reset();}
    const k=l.k,row=n=>l.gy(207+n*47),gap=row(1)-row(0),e=chief(b),w=e?clamp(1-e.channel/(e.windup||4),0,1):0;
    const want=e?(e.move==='last'?.46:e.move==='art'?.4:.24)*Math.min(1,w*3):0;dim+=(want-dim)*.09;
    if(dim>.012){g.fillStyle='rgba(7,8,12,'+dim.toFixed(3)+')';g.fillRect(v.x-40,v.y-40,v.w+80,v.h+80);}
    for(const s of scars){
      const y=row(s.row)+4,a=clamp(s.left/3,0,1),hot=clamp((s.left-7.4)/1.6,0,1),ink=s.kind==='ice'?'rgba(188,226,236,':s.kind==='slime'?'rgba(116,140,72,':'rgba(12,10,9,';
      for(let i=0;i<7;i++){
        const q=(i+.6*chance(s.seed+i))/7*TAU,r=(26+30*chance(s.seed+i*3))*k,cx=Math.cos(q),cy=Math.sin(q)*.4*l.flat*.75,b1=(chance(s.seed+i*5)-.5)*.5;
        const pts=[[s.x+cx*4,y+cy*4],[s.x+Math.cos(q+b1)*r*.5,y+Math.sin(q+b1)*r*.5*.4*l.flat*.75],[s.x+cx*r,y+cy*r]];
        trail(g,pts,ink+(.62*a).toFixed(3)+')',3.2*k);if(hot>0)trail(g,pts,'rgba(255,150,96,'+(.7*hot).toFixed(3)+')',1.4*k);
      }
    }
    if(!e)return;
    const gate=l.tall?NightScene.wallX(l.f,l.gy(247))+24*k:147,by=l.gy(e.y),beat=.5+.5*Math.sin(t*(6+8*w));
    if(e.move!=='curse')for(const n of e.aim===3?[0,1,2]:[e.aim]){
      // The strip that will be struck, filling from the foe towards the line.
      const y=row(n)+3,h=Math.min(gap*.36,24*k),x0=e.move==='last'||e.move==='art'?gate-8:l.tall?NightScene.wallX(l.f,y)+34*k:176,x1=e.x-14,edge=x1-(x1-x0)*w;
      if(x1-x0<20)continue;
      const strip=(from,to)=>{g.beginPath();g.moveTo(to,y-h*.55);g.quadraticCurveTo((from+to)/2,y-h*1.06,from+10,y-h*.86);g.quadraticCurveTo(from-9,y,from+6,y+h*.86);g.quadraticCurveTo((from+to)/2,y+h*1.06,to,y+h*.55);g.closePath();};
      strip(x0,x1);g.fillStyle='rgba(120,34,24,.2)';g.fill();g.strokeStyle='rgba(255,170,130,'+(.34+.3*w*beat).toFixed(3)+')';g.lineWidth=1.8;g.stroke();
      strip(edge,x1);const fill=g.createLinearGradient(edge,0,x1,0);
      fill.addColorStop(0,'rgba(255,122,78,'+(.36+.24*w).toFixed(3)+')');fill.addColorStop(1,'rgba(196,58,38,.13)');g.fillStyle=fill;g.fill();
    }
    if(e.move!=='slam'){
      // Its other half goes to the gate, so the mark lies there and not under a soldier.
      g.save();g.globalAlpha=.4+.35*w;g.setLineDash([8,8]);g.lineDashOffset=-t*46;trail(g,[[e.x,by-6],[gate,l.gy(247)]],'#ffb98c',2.5+2*w);g.setLineDash([]);
      if(!CombatFX.thrifty())NightScene.glow(g,gate,l.gy(247),(34+20*w)*k,'#ff7a4d',.6*w+.2,16*l.flat);
      g.strokeStyle='#ffd3a0';g.lineWidth=2.5;g.beginPath();g.ellipse(gate,l.gy(247),25*k,11*l.flat*k*.7,0,0,TAU);g.stroke();g.restore();
    }
    if(!CombatFX.thrifty())NightScene.glow(g,e.x,by-66*k,(48+46*w)*k,'#ff6a4d',.45+.4*w*beat);
  }
  function stone(g,x,y,r,turn,color){g.save();g.translate(x,y);g.rotate(turn);g.fillStyle=color;g.beginPath();g.moveTo(-r,-r*.4);g.lineTo(-r*.1,-r);g.lineTo(r,-r*.2);g.lineTo(r*.5,r*.8);g.lineTo(-r*.7,r*.6);g.closePath();g.fill();g.restore();}
  // Dust, ice, mire, breath or bells running down the row from the foe to the line.
  function blow(g,a,l){
    if(a.age<.16)for(const r of a.rows){const y=l.gy(207+r*47)-14*l.k;NightScene.glow(g,(a.x+196)/2,y,(a.x-196)*.62+60,'#ffd9a8',(.72-.12*a.rows.length)*(1-a.age/.16),46*l.k);}
    const k=l.k*1.35,n=CombatFX.thrifty()?4:8,color=tint[a.kind];
    for(const r of a.rows){
      const y=l.gy(207+r*47)+4;
      for(let i=0;i<n;i++){
        const s=a.seed+r*31+i*7,x=a.x-(a.x-196)*(i+.5)/n,q=clamp((a.age-i*.035)/(.62+.3*chance(s)),0,1);if(q<=0||q>=1)continue;
        const fade=1-q,up=out(q);
        if(a.kind==='ice'||a.kind==='root'){
          const deep=a.kind==='root';
          const h=(34+26*chance(s))*k*(q<.18?q/.18:q>.6?(1-q)/.4:1),w=7*k,tilt=(chance(s+1)-.5)*13;
          g.fillStyle=deep?'rgba(70,50,30,.95)':'rgba(150,205,222,.86)';g.beginPath();g.moveTo(x-w,y);g.lineTo(x+tilt,y-h);g.lineTo(x+w,y+2);g.closePath();g.fill();
          g.fillStyle=deep?'rgba(150,120,70,.9)':'rgba(238,251,255,.85)';g.beginPath();g.moveTo(x-w*.1,y);g.lineTo(x+tilt,y-h);g.lineTo(x+w*.5,y+1);g.closePath();g.fill();
        }else if(a.kind==='bell'){
          g.strokeStyle='rgba(224,178,214,'+(.75*fade).toFixed(3)+')';g.lineWidth=2.4;g.beginPath();g.ellipse(x,y-20*k,(8+26*up)*k*.55,(8+26*up)*k,0,0,TAU);g.stroke();
        }else if(a.kind==='fog'){
          smoke(g,x-34*q,y-(14+14*up)*k,(34+34*up)*k,(20+14*up)*k,'150,92,78',.8*fade);
          smoke(g,x-24*q+9,y-(22+17*up)*k,(20+20*up)*k,(13+10*up)*k,'226,182,152',.55*fade);
        }else{
          const slime=a.kind==='slime'||a.kind==='blood';
          smoke(g,x+(chance(s+2)-.5)*16*up,y-(8+24*up)*k,(20+30*up)*k,(15+20*up)*k,a.kind==='blood'?'134,28,34':slime?'96,122,58':'150,122,94',.85*fade);
          if(!slime)smoke(g,x+(chance(s+5)-.5)*22,y-(14+30*up)*k,(11+18*up)*k,(9+13*up)*k,'214,188,152',.6*fade);
          for(let j=0;j<3;j++){
            const c=chance(s+j*3+4),px=x+(c-.6)*58*q,py=y-(Math.sin(Math.PI*Math.min(1,q*1.15))*(28+34*chance(s+j)))*k,rr=(2.6+3.8*c)*k;
            g.globalAlpha=Math.min(1,fade*2.4);if(slime)trail(g,[[px,py],[px+(c-.6)*13*k*(1-q),py-(9-20*q)*k*.8]],j?color:a.kind==='blood'?'#8f1c26':'#6d8440',rr*.8);else stone(g,px,py,rr,q*7+c*5,j?'#51443a':'#8b745c');g.globalAlpha=1;
          }
        }
      }
    }
  }
  // Over the figures: what the blow threw up, and the hand of the clock above the one who winds up.
  function over(g,l,b,t){
    const k=l.k;g.save();g.lineCap='round';
    for(const a of acts){
      const q=a.age/a.life,fade=1-q,y=a.y===undefined?0:l.gy(a.y);
      if(a.what==='blow')blow(g,a,l);
      else if(a.what==='tide'){
        // Its art rolls over the whole field from where it stands.
        const reach=a.x-(a.x-170)*out(Math.min(1,q*1.7));
        for(const n of [0,1,2])NightScene.glow(g,reach+n*26,l.gy(207+n*47)-18*k,150,a.color,Math.min(1,fade*1.4)*.85,62*k);
      }
      else if(a.what==='ring'){
        const r=a.r*out(q)*(l.tall?1:.8);g.globalAlpha=fade*.8;g.strokeStyle=a.color;g.lineWidth=(1+3.4*fade)*k*.8;
        g.beginPath();g.ellipse(a.x,y,r,r*.3*l.flat*.8,0,0,TAU);g.stroke();g.globalAlpha=1;
      }else if(a.what==='dust')for(let i=0;i<a.n;i++){
        const c=chance(a.seed+i),wide=a.n>10?1.7:1,d=(c-.5)*2*(20+46*out(q))*(a.n>4?1.5:.7);
        smoke(g,a.x+d,y-(3+15*q*wide*chance(a.seed+i*3))*k,(12+20*q)*k*wide,(7+11*q)*k*wide,'178,152,120',(.38+.17*wide)*fade);
      }else if(a.what==='shards')for(let i=0;i<11;i++){
        const h=-Math.PI*(1.12*chance(a.seed+i)-.06),r=(18+74*chance(a.seed+i*3))*out(q)*k;g.globalAlpha=Math.min(1,fade*1.8);
        stone(g,a.x+Math.cos(h)*r,y-46*k+Math.sin(h)*r*.8+60*q*q*k,(3+4*chance(a.seed+i*5))*k,q*8+i,i%3?'#ffdc92':'#fff6dc');g.globalAlpha=1;
      }
    }
    const e=chief(b);
    if(e){const y=dial(g,l,e,l.tall?160*k:112,l.tall?20:14);if(e.move!=='art'||e.channel<3.2)ArtsScene.label(g,l,e.x,y-(l.tall?40:28),Duel.title(e),'#ff8a5c');}
    g.restore();
  }
  // The hand of the clock over one who winds up, and one small flame for every hit it takes. Returns where it stands.
  function dial(g,l,e,up,r){
      const w=clamp(1-e.channel/(e.windup||4),0,1),x=l.tall?Math.min(e.x,l.f.left+l.f.span-r-14):e.x,y=l.gy(e.y+(marks.get(e)?.leap||0))-up,need=e.need||2,got=e.breakHits||0;
      oval(g,x,y,r+3.5,r+3.5,'rgba(16,12,11,.78)');
      g.strokeStyle='rgba(255,190,150,.25)';g.lineWidth=4;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();
      g.strokeStyle=w>.7?'#ff7650':'#ffab7e';g.beginPath();g.arc(x,y,r,-Math.PI/2,-Math.PI/2+TAU*Math.max(.003,1-w));g.stroke();
      // One small flame for every hit it takes to break the blow; a lit one has been struck.
      for(let i=0;i<need;i++){
        // Up to three stand inside the ring; an art asks for more, and they go round it.
        const turn=-Math.PI/2+(i-(need-1)/2)*.62,many=need>3,fx=many?x+Math.cos(turn)*(r+13):x+(i-(need-1)/2)*(need>2?10.6:12.6),fy=many?y+Math.sin(turn)*(r+13):y,lit=i<got,s=need>2?.7:.9;
        if(lit)NightScene.glow(g,fx,fy,11,'#ffd37a',.8);
        g.save();g.translate(fx,fy);g.scale(s,s);g.beginPath();g.moveTo(0,-9);g.bezierCurveTo(1,-4,6,-1,5,4);g.bezierCurveTo(4,8,-4,8,-5,4);g.bezierCurveTo(-6,-1,-1,-4,0,-9);g.closePath();
        if(lit){g.fillStyle='#ffe6a3';g.fill();}else{g.strokeStyle='rgba(255,222,176,.85)';g.lineWidth=1.8;g.stroke();}g.restore();
      }
      if(e.need>3){g.fillStyle='#ffe6bd';g.font='800 '+(r*1.1).toFixed(0)+'px Seogwan, serif';g.textAlign='center';g.textBaseline='middle';g.fillText(Math.max(0,need-got),x,y+1);}
      return y;
  }
  // The colour of the fire round it: its own, or lamplight while it stands open.
  const aura=e=>Duel.open(e)?'#ffd27a':e.color||'#af6b57';
  const note=(what,e)=>{const m=mark(e);m[what]=clock;if(what==='land')m.blow=e.move;};
  return {dial,note,brush:{clamp,out,chance,oval,trail,smoke,add},step,show,tread,pose,act,limelight,leap:e=>marks.get(e)?.leap||0,front:e=>(e.boss||e.grade)&&since(e,'land')<.6?20:0,ground,over,aura,reset,since,state:()=>({acts:acts.length,scars:scars.length,dim})};
})();

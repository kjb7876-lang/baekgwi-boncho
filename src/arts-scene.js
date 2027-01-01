/* 중간보스와 보스의 술법 연출. 규칙은 arts.js에 있고 여기는 그리고 울리기만 한다: 저장하지 않고, 규칙이 읽지 않으며, 씨앗 난수를 쓰지 않는다.
   예고는 술법마다 모양이 다르다. 길을 달릴 것은 길이 차오르고, 사람을 노리는 것은 그 사람에게 줄이 닿고, 온 진영을 덮는 것은 땅이 울린다.
   무엇이 어디에 떨어지는지 글을 읽지 않고도 알아보게 하려는 것이다. */
Object.assign(ArtsScene,(()=>{
  'use strict';
  const TAU=Math.PI*2,{clamp,out,chance,oval,trail,smoke,add}=DuelScene.brush;
  const LIGHT={rush:'#ff8a4e',bolt:'#b9a2ff',rally:'#ff6a5a',brood:'#9cc06a',gate:'#ff7a4d',burst:'#ff4545',famine:'#a98aff',dash:'#a9e4ff',drain:'#ff5470',thread:'#ff3f52',
    rope:'#e0b878',sleep:'#93abff',rime:'#b2eaff',root:'#93bd62',rain:'#bd97ff',inferno:'#ff7f2e',mire:'#8fb062',clone:'#b1d076',
    flank:'#a4f0d6',mend:'#9fe57c',veil:'#ff4a66',hush:'#b08cff',chain:'#a6ecff',weary:'#e0b35c',link:'#ff3450',stroll:'#8fa6ff',fence:'#b4bf62',blaze:'#ff7428',numb:'#9fe6ff',erase:'#e6dcc4'};
  const FIELD=['burst','famine','rain','mire','weary','numb'],MARK=['bolt','thread','rope','sleep','drain','flank','hush','link','blaze'];
  const hue=e=>LIGHT[e.move]||e.color||'#ff8a4e',row=(l,n)=>l.gy(207+n*47),glow=(...a)=>{if(!CombatFX.thrifty())NightScene.glow(...a);};
  const seat=u=>Battle.stand(u),men=ids=>S.units.filter(u=>u.slot>=0&&u.slot<9&&u.hp>0&&(!ids||ids.includes(u.uid)));
  // In the order they were picked out, and the pairs sleepwalkers will make: the first of the line with the last.
  const called=e=>(e.prey||[]).map(id=>S.units.find(u=>u.uid===id&&u.slot<9&&u.hp>0)).filter(Boolean);
  const pairs=()=>{const a=men().sort((u,w)=>seat(w).x-seat(u).x);return a.slice(0,Math.min(3,a.length>>1)).map((u,i)=>[u,a[a.length-1-i]]);};
  const sound=(key,n,e)=>{if(typeof sfx==='function')sfx(key,n,0,e?.id);};
  let acts=[],met=new WeakMap(),seen=null,clock=0;
  function push(a){if(acts.length>=30)acts.shift();acts.push({age:0,seed:acts.length*5+Math.floor(clock*10),...a});}
  function step(dt){clock+=dt;for(const a of acts)a.age+=dt;acts=acts.filter(a=>a.age<a.life);}
  function reset(){acts=[];met=new WeakMap();}
  function enter(e){
    met.set(e,clock);add({what:'ring',x:e.x-20,y:e.y,color:e.color||'#c88573',r:e.grade===2?210:130,life:.8});add({what:'dust',x:e.x-20,y:e.y,n:e.grade===2?9:5,life:.8});
    if(e.grade===2){sound('roar');CombatFX.shake(.5);}else CombatFX.thump(.5);
  }
  function show(what,e,o={}){
    const kind=e.move,color=hue(e),big=Arts.grade(e)===2;
    if(what==='broken'){DuelScene.show('broken',e);return;}
    if(what==='wind'){
      DuelScene.note('wind',e);
      sound('windup',kind,e);if(big&&e.artNo===1)sound('roar');
      add({what:'ring',x:e.x,y:e.y,color,r:big?150:110,life:.6});return;
    }
    DuelScene.note('land',e);const here=men(e.prey),rows=FIELD.includes(kind)?[0,1,2]:[e.aim];
    CombatFX.shake(big?.85:.62);CombatFX.hold(big?.14:.09,.06);CombatFX.buzz(big?[30,24,70]:[24,16,40]);sound('slam',kind,e);
    // Whatever it does, some of it reaches the gate.
    if(kind!=='gate')push({what:'lash',from:e,gate:true,color,wide:.7,life:.34,age:-.06});
    const blow=(kind,rows,x=e.x-20)=>add({what:'blow',kind,rows,x,life:1.25});
    if(kind==='rush'){blow('rock',rows,Math.max(o.was||e.x,e.x+60));add({what:'ring',x:e.x-20,y:e.y,color,r:130,life:.6});}
    else if(kind==='dash')[0,1,2].forEach((n,i)=>push({what:'cut',row:n,x:Math.max(o.was||0,e.x+90),color,life:.5,age:-.1*i}));
    else if(kind==='flank')called(e).forEach((u,i)=>push({what:'behind',from:e,to:u.uid,color,life:.62,age:-.14*i}));
    else if(kind==='hush')called(e).forEach((u,i)=>push({what:'press',to:u.uid,color,life:.7,age:-.08*i}));
    else if(kind==='chain')called(e).forEach((u,i,a)=>push({what:'hop',from:i?a[i-1].uid:e,to:u.uid,color,life:.8,age:-.13*i}));
    else if(kind==='link')called(e).forEach((u,i)=>push({what:'lash',from:e,to:u.uid,color,wide:1.3,wave:true,life:.6,age:-.06*i}));
    else if(kind==='blaze')called(e).forEach((u,i)=>push({what:'breath',from:e,to:u.uid,color,life:.85,age:-.1*i}));
    else if(kind==='weary'){add({what:'tide',color,x:e.x,life:1.1});men().forEach((u,i)=>push({what:'press',to:u.uid,color,life:.6,age:-.03*i}));}
    else if(kind==='numb'){add({what:'tide',color,x:e.x,life:1.1});men().forEach((u,i)=>push({what:'thorn',x:seat(u).x,y:seat(u).y,color,life:.5,age:-.04*i}));}
    else if(kind==='erase')men().forEach((u,i)=>push({what:'strike',to:u.uid,color,life:.95,age:-.07*i}));
    else if(kind==='stroll'){for(let i=0;i<3;i++)push({what:'call',x:e.x-16,y:e.y,color,life:1.3,age:-.22*i});}
    else if(kind==='mend'||kind==='veil'){add({what:'ring',x:e.x,y:e.y,color,r:270,life:.9});for(const f of S.battle.enemies)if(f.hp>0&&(kind==='mend'?f.mend>4:f.veil>1))push({what:'rise',x:f.x,y:f.y,color,life:.9,age:-.0009*Math.abs(f.x-e.x)});}
    else if(kind==='fence'){const at=S.battle.enemies.filter(f=>f.fence);for(const f of at)add({what:'dust',x:f.x,y:f.y,n:8,life:.9});blow('root',[0,1,2],Math.max(...at.map(f=>f.x),300)+40);}
    else if(kind==='bolt')here.forEach(u=>push({what:'lash',from:e,to:u.uid,color,wide:1.6,life:.42}));
    else if(MARK.includes(kind)){here.forEach((u,i)=>push({what:kind==='drain'?'sip':'lash',from:e,to:u.uid,color,wide:kind==='rope'?1.3:.8,wave:kind!=='rope',life:kind==='drain'?.95:.6,age:-.05*i}));}
    else if(kind==='rally'){add({what:'ring',x:e.x,y:e.y,color,r:260,life:.8});for(const f of S.battle.enemies)if(f.tempo>3&&f.hp>0)push({what:'rise',x:f.x,y:f.y,color,life:.8,age:-.0006*Math.abs(f.x-e.x)});}
    else if(kind==='gate')push({what:'lash',from:e,gate:true,color,wide:2,life:.5});
    else if(kind==='burst'){add({what:'tide',color,x:e.x,life:1.1});blow('blood',[0,1,2],Math.min(e.x-20,560));}
    else if(kind==='famine')men().forEach((u,i)=>push({what:'sip',from:e,to:u.uid,color,life:1.1,age:-.04*i}));
    else if(kind==='rime')blow('ice',rows);else if(kind==='root')blow('root',rows);else if(kind==='mire'){add({what:'tide',color,x:e.x,life:1.1});blow('slime',[0,1,2]);}
    else if(kind==='rain'||kind==='inferno')add({what:'tide',color,x:e.x,life:1});
    else{add({what:'ring',x:e.x-20,y:e.y,color,r:170,life:.7});add({what:'dust',x:e.x-20,y:e.y,n:11,life:1});add({what:'shards',x:e.x-14,y:e.y,life:.7});}
  }
  // A tick of something that goes on: a thorn from the sky, a tongue of fire.
  function drop(kind,p,color){const hot=kind==='fire'||kind==='blaze',what=hot?'lick':'thorn';sound(what);push({what,x:p.x,y:p.y,color:LIGHT[hot?'inferno':'rain'],life:hot?.5:.36});}

  const casters=b=>(b?.enemies||[]).filter(e=>Arts.mine(e)&&e.channel>0&&e.hp>0&&!e.gone).sort((a,c)=>Arts.grade(c)-Arts.grade(a)||a.channel-c.channel).slice(0,3);
  const fade=(c,a)=>NightScene.fade(c,a);
  // The ring of sorcery under whoever is casting: two rims and an eight-pointed star turning against each other.
  function sigil(g,l,x,y,r,turn,color,a){
    g.save();g.translate(x,y);g.scale(1,.36*l.flat*.8);g.globalAlpha=a;g.strokeStyle=color;g.lineWidth=2.6;
    g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();g.lineWidth=1.5;g.beginPath();g.arc(0,0,r*.78,0,TAU);g.stroke();
    g.rotate(turn);g.beginPath();for(let i=0;i<8;i++){const q=i*3*TAU/8;g[i?'lineTo':'moveTo'](Math.cos(q)*r*.77,Math.sin(q)*r*.77);}g.closePath();g.stroke();g.restore();
  }
  // A lane filling from the foe towards the line, with arrows running down it.
  function lane(g,l,n,x0,x1,w,color,t,beat){
    if(x1-x0<20)return;const y=row(l,n)+3,h=Math.min((row(l,1)-row(l,0))*.36,24*l.k),edge=x1-(x1-x0)*w;
    const band=(a,b,fill)=>{g.beginPath();g.moveTo(b,y-h*.6);g.quadraticCurveTo((a+b)/2,y-h*1.05,a+10,y-h*.86);g.quadraticCurveTo(a-9,y,a+6,y+h*.86);g.quadraticCurveTo((a+b)/2,y+h*1.05,b,y+h*.6);g.closePath();g.fillStyle=fill;g.fill();};
    band(x0,x1,fade(color,.13));g.strokeStyle=fade(color,.4+.35*w*beat);g.lineWidth=1.8;g.stroke();
    const run=g.createLinearGradient(edge,0,x1,0);run.addColorStop(0,fade(color,.42+.2*w));run.addColorStop(1,fade(color,.08));band(edge,x1,run);
    for(let i=0;i<4;i++){const q=(t*1.1+i/4)%1,x=x1-(x1-x0)*q;g.globalAlpha=.75*Math.sin(Math.PI*q);trail(g,[[x+8,y-h*.42],[x-3,y],[x+8,y+h*.42]],'#fff0d4',2.4);}g.globalAlpha=1;
  }
  // Corners closing round the one it means.
  function aim(g,l,x,y,w,color,t){
    const r=(33-11*w)*l.k*.8;g.save();g.translate(x,y);g.scale(1,.42*l.flat*.8);g.rotate(t*1.4);g.strokeStyle=color;g.lineWidth=3.4;
    for(let i=0;i<4;i++){g.beginPath();g.arc(0,0,r,i*TAU/4+.25,i*TAU/4+1.15);g.stroke();}g.restore();glow(g,x,y,30*l.k,color,.35+.4*w,12*l.flat*l.k*.7);
  }
  const curve=(g,x0,y0,x1,y1,sag,color,w)=>{g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo((x0+x1)/2,(y0+y1)/2+sag,x1,y1);g.stroke();};
  // A crooked line: frost leaping from one to the next.
  function jag(g,x0,y0,x1,y1,w,seed,color,width){
    const n=6,at=i=>{const q=i/n,s=i&&i<n?(chance(seed+i)-.5)*w*3.4:0;return [x0+(x1-x0)*q-s*.3,y0+(y1-y0)*q+s];},pts=Array.from({length:n+1},(_,i)=>at(i));
    trail(g,pts,color,width*2.2);trail(g,pts,'#f4fdff',width*.8);
  }
  // One tongue of flame, thin at the tip.
  function tongue(g,x,y,h,w,bend,tone){
    for(const [c,m,a] of [[['#8e1d10','#a92a12','#7c160e'][tone],1,.5],['#f0641c',.7,.66],['#ffd67c',.34,.85]]){g.globalAlpha=a;g.fillStyle=c;g.beginPath();g.moveTo(x-w*m,y);g.bezierCurveTo(x-w*1.5*m,y-h*.4*m,x+bend*.2-w*.2,y-h*.55*m,x+bend*m,y-h*m);g.bezierCurveTo(x+bend*.4+w*.9*m,y-h*.5*m,x+w*1.5*m,y-h*.3*m,x+w*m,y);g.quadraticCurveTo(x,y+w*.9*m,x-w*m,y);g.fill();}
    g.globalAlpha=1;
  }
  /* 그림말: 글자를 읽지 않고도 알아보게 하는 작은 그림들. 머리 위의 병(병사)과 예고(귀신)가 같은 그림을 쓴다. 한 변 20 안에 그린다. */
  const LINE=(g,pts,close)=>{g.beginPath();pts.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x,y));if(close)g.closePath();};
  const GLYPH={
    claw(g){for(const x of [-6,0,6]){g.beginPath();g.moveTo(x+3,-8);g.quadraticCurveTo(x+2,0,x-3,8);g.quadraticCurveTo(x-2,-1,x+3,-8);g.fill();g.stroke();}},
    bolt(g){LINE(g,[[2,-9],[-6,1],[-1,1],[-3,9],[6,-2],[1,-2]],1);g.fill();},
    up(g){for(const y of [-3,4]){LINE(g,[[-7,y+3],[0,y-5],[7,y+3]]);g.stroke();}},
    down(g){for(const y of [-4,3]){LINE(g,[[-7,y-3],[0,y+5],[7,y-3]]);g.stroke();}},
    skull(g,ink){g.beginPath();g.arc(0,-2,7.4,Math.PI*.86,Math.PI*.14);g.lineTo(4,8);g.lineTo(-4,8);g.closePath();g.fill();g.fillStyle=ink;for(const x of [-3,3]){g.beginPath();g.arc(x,-1,2.1,0,TAU);g.fill();}g.fillRect(-.7,4.4,1.4,3.6);},
    gate(g,ink){LINE(g,[[-9,-3],[0,-9],[9,-3]],1);g.fill();g.fillRect(-7,-2,14,10);g.fillStyle=ink;g.fillRect(-3.4,1,6.8,7);},
    burst(g){g.beginPath();for(let i=0;i<16;i++){const a=i*TAU/16,r=i%2?4:9.4;g[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}g.closePath();g.fill();},
    drop(g){g.beginPath();g.moveTo(0,-9);g.bezierCurveTo(3,-3,7,0,6,4);g.bezierCurveTo(5,10,-5,10,-6,4);g.bezierCurveTo(-7,0,-3,-3,0,-9);g.fill();},
    knot(g){for(const y of [-5,0,5]){LINE(g,[[-8,y+2],[8,y-2]]);g.stroke();}LINE(g,[[-4,-8],[-4,8]]);g.stroke();LINE(g,[[4,-8],[4,8]]);g.stroke();},
    moon(g){g.beginPath();g.arc(0,0,8,-.9,Math.PI+.9);g.quadraticCurveTo(2,3,5,-6.3);g.fill();},
    ice(g){for(let i=0;i<3;i++){const a=i*Math.PI/3+.52,c=Math.cos(a),q=Math.sin(a);LINE(g,[[-c*8.6,-q*8.6],[c*8.6,q*8.6]]);g.stroke();for(const m of [-1,1]){LINE(g,[[m*c*5-q*3,m*q*5+c*3],[m*c*3.2,m*q*3.2],[m*c*5+q*3,m*q*5-c*3]]);g.stroke();}}},
    flame(g,ink){g.beginPath();g.moveTo(1,-9);g.bezierCurveTo(3,-4,8,-1,6,5);g.bezierCurveTo(4,10,-4,10,-6,5);g.bezierCurveTo(-7,1,-4,-1,-3,-4);g.bezierCurveTo(-1,-3,0,-5,1,-9);g.fill();g.fillStyle=ink;g.beginPath();g.moveTo(.5,0);g.bezierCurveTo(4,4,2,8,0,8);g.bezierCurveTo(-3,8,-3,4,.5,0);g.fill();},
    plus(g){g.fillRect(-2.6,-8,5.2,16);g.fillRect(-8,-2.6,16,5.2);},
    shield(g){g.beginPath();g.moveTo(0,-9);g.quadraticCurveTo(4,-6,8,-6);g.quadraticCurveTo(8,5,0,9);g.quadraticCurveTo(-8,5,-8,-6);g.quadraticCurveTo(-4,-6,0,-9);g.fill();},
    mute(g){g.beginPath();g.arc(0,0,7.6,0,TAU);g.stroke();LINE(g,[[-5.2,-5.2],[5.2,5.2]]);g.stroke();},
    link(g){for(const x of [-3.6,3.6]){g.beginPath();g.ellipse(x,0,5,3.6,-.5,0,TAU);g.stroke();}},
    swap(g){for(const m of [-1,1]){LINE(g,[[-7*m,3.6*m],[6*m,3.6*m]]);g.stroke();LINE(g,[[2.5*m,.2*m],[7.5*m,3.6*m],[2.5*m,7*m]],1);g.fill();}},
    fence(g){for(const x of [-6,0,6]){LINE(g,[[x-2,8],[x-2,-5],[x,-9],[x+2,-5],[x+2,8]],1);g.fill();}g.fillRect(-9,-1.4,18,2.8);},
    jar(g){LINE(g,[[-3,-8],[3,-8],[3,-5],[7.5,0],[6,8],[-6,8],[-7.5,0],[-3,-5]],1);g.fill();},
    vial(g){LINE(g,[[-2.4,-8],[2.4,-8],[2.4,-3],[6,3],[6,8],[-6,8],[-6,3],[-2.4,-3]],1);g.stroke();LINE(g,[[-8.5,-7],[8.5,8]]);g.stroke();}
  };
  // Which little picture stands for which art.
  const SIGN={rush:'claw',dash:'claw',flank:'claw',slam:'claw',bolt:'bolt',rally:'up',brood:'skull',clone:'skull',gate:'gate',curse:'gate',burst:'burst',last:'burst',art:'burst',famine:'down',drain:'drop',thread:'knot',rope:'knot',root:'knot',
    sleep:'moon',rime:'ice',chain:'ice',numb:'ice',rain:'bolt',inferno:'flame',blaze:'flame',mire:'down',mend:'plus',veil:'shield',hush:'mute',weary:'down',link:'link',stroll:'swap',fence:'fence',erase:'vial'};
  function glyph(g,what,x,y,r,tone,ink='#170d0b'){
    g.save();g.translate(x,y);g.scale(r/12,r/12);g.lineCap='round';g.lineJoin='round';g.fillStyle=g.strokeStyle=tone;g.lineWidth=2.5;GLYPH[what](g,ink);g.restore();
  }
  // Something heavy coming down on a head: two bars and no face.
  function press(g,x,y,k,a,color){
    g.save();g.translate(x,y);g.scale(k,k);g.globalAlpha=a;trail(g,[[-15,-5],[0,5],[15,-5]],'#1a1216',8);trail(g,[[-15,-5],[0,5],[15,-5]],color,4);trail(g,[[-10,-14],[0,-7],[10,-14]],color,2.6);g.restore();
  }
  function ground(g,l,b,v,t){
    if(seen!==b){seen=b;reset();}
    const k=l.k,gate=l.tall?NightScene.wallX(l.f,l.gy(247))+24*k:147;
    for(const s of b.storms||[]){
      if(s.kind==='blaze')continue; // drawn on the soldiers it holds (`lasting`)
      if(s.kind==='fire'){
        // A burning lane keeps burning for as long as it hurts.
        const y=row(l,s.lane)+4,a=clamp(s.left/2,0,1);glow(g,330,y-8*k,250,'#ff5a1e',.5*a,40*k);
        for(let i=0;i<9;i++){const x=196+i*46+9*Math.sin(i*5.1),h=(17+9*Math.sin(t*9+i*2.3)+8*chance(i))*k;glow(g,x,y-h*.7,11*k,'#ff7a2c',.95*a,h*1.25);glow(g,x,y-h*.35,6*k,'#ffe6a0',a,h*.7);}
      }else for(let i=0;i<10;i++){
        const q=(t*2.6+i*.37)%1,x=214+(i*137+Math.floor(t*2.6+i*.37)*61)%250,y=row(l,i%3)+4;
        g.globalAlpha=.8*q;trail(g,[[x+46*(1-q)*k,y-190*(1-q)*k-26*k],[x+40*(1-q)*k,y-190*(1-q)*k]],'#d9c3ff',2.4);g.globalAlpha=.5*(1-q);oval(g,x,y,3+9*(1-q),2+3*(1-q),'#6b4f9c');
      }
      g.globalAlpha=1;
    }
    for(const e of casters(b)){
      const w=clamp(1-e.channel/(e.windup||3),0,1),color=hue(e),beat=.5+.5*Math.sin(t*(7+9*w)),kind=e.move,y=l.gy(e.y),big=Arts.grade(e)===2;
      glow(g,e.x,y-40*k,(56+34*w)*k,color,.5+.35*w*beat);sigil(g,l,e.x,y+3,(big?44:35)*k*(.7+.3*out(Math.min(1,w*3))),t*1.6,color,.55+.4*w);
      if(kind==='rush')lane(g,l,e.aim,l.tall?NightScene.wallX(l.f,row(l,e.aim))+34*k:176,e.x-14,w,color,t,beat);
      else if(kind==='dash')for(const n of [0,1,2])lane(g,l,n,186,Math.max(e.x-14,470),clamp(w*3-n*.8,0,1),color,t+n*.3,beat);
      else if(kind==='rime'||kind==='root'||kind==='inferno'){
        const a=e.aim,here=clamp(Math.round((e.y-210)/47),0,2),rows=kind==='inferno'?[here,here===1?(e.cast%4?2:0):1]:[a];
        for(const n of rows){lane(g,l,n,176,e.x-14,w,color,t,beat);if(kind!=='inferno')for(let i=0;i<7;i++){const x=e.x-14-(e.x-190)*(i+.5)/7;if((e.x-x)/(e.x-190)>w)continue;const h=(9+8*chance(i))*k;g.fillStyle=fade(color,.6);g.beginPath();g.moveTo(x-5*k,row(l,n)+5);g.lineTo(x+4*(chance(i+4)-.5)*k,row(l,n)+5-h);g.lineTo(x+5*k,row(l,n)+6);g.fill();}}
      }else if(kind==='chain'){
        // The way the frost will take: from one to the next, drawn as far as it has come.
        let x0=e.x-10,y0=y-44*k;called(e).forEach((u,i)=>{const p=seat(u),x1=p.x,y1=l.gy(p.y)-26*k,q=clamp(w*4.6-i,0,1);if(q>0){aim(g,l,x1,l.gy(p.y)+2,q*w,color,t);g.globalAlpha=.4+.5*w;jag(g,x0,y0,x0+(x1-x0)*q,y0+(y1-y0)*q,5*k,i*3+Math.floor(t*9),color,2.2+1.6*w*beat);g.globalAlpha=1;}x0=x1;y0=y1;});
      }else if(kind==='fence')for(const n of [0,1,2]){
        // The ground splits where the hedge will stand.
        const x=Math.max(202,...men().filter(u=>Math.floor(u.slot/3)===n).map(u=>Battle.cell(u.slot).x))+72,py=row(l,n)+4;glow(g,x,py,54*k,color,.3+.5*w*beat,16*k);
        for(let i=0;i<6;i++){const s=(i-2.5)*9*k*w,h=(5+20*w*chance(i+n*7))*k;trail(g,[[x+s*.6,py+5],[x+s,py-h*.5],[x+s*1.5,py-h]],'#2b2212',5*k);trail(g,[[x+s*.6,py+4],[x+s,py-h*.5],[x+s*1.5,py-h]],'#a58a4e',1.8*k);}
      }else if(kind==='stroll'){
        // Who will change places with whom.
        for(const [a,c] of pairs()){
          const p=seat(a),q=seat(c),ax=p.x,ay=l.gy(p.y),cx=q.x,cy=l.gy(q.y),lift=46*k;g.globalAlpha=.3+.6*w;g.setLineDash([7,7]);g.lineDashOffset=-t*34;
          curve(g,ax,ay-8*k,cx,cy-8*k,-lift,color,2.6);g.setLineDash([]);
          for(const v of [0,.5]){const s=(t*.5+v)%1,m=1-s,bx=m*m*ax+2*m*s*(ax+cx)/2+s*s*cx,by=m*m*(ay-8*k)+2*m*s*((ay+cy)/2-8*k-lift)+s*s*(cy-8*k);glow(g,bx,by,11*k,'#e2e8ff',Math.sin(Math.PI*s));}
          g.globalAlpha=1;aim(g,l,ax,ay+2,w,color,t);aim(g,l,cx,cy+2,w,color,-t);
        }
      }else if(kind==='erase'){
        // Ink gathers over every head it is about to strike out.
        for(const u of men()){const p=seat(u),h=l.gy(p.y)-84*k,r=(6+15*w)*k;g.globalAlpha=.85*out(clamp(w*3,0,1));oval(g,p.x,h,r,r*.62,'#0c090b');g.globalAlpha=1;for(let i=0;i<3;i++)oval(g,p.x+(i-1)*r*.6,h+r*(.5+.9*((t*.8+i*.31)%1)),2.2*k,3.4*k,'#0c090b');}
      }else if(kind==='mend'||kind==='veil'){
        const r=270*(kind==='mend'?.35+.65*w:1.25-.25*w);g.globalAlpha=.3+.4*w*beat;g.strokeStyle=color;g.lineWidth=2.6;g.beginPath();g.ellipse(e.x,y,r,r*.3*l.flat*.8,0,0,TAU);g.stroke();g.globalAlpha=1;
        for(const f of b.enemies)if(f!==e&&f.hp>0&&Math.hypot(f.x-e.x,f.y-e.y)<270){const fy=l.gy(f.y)-24*k,q=(t*.9+chance(f.id))%1,m=kind==='mend'?q:1-q;glow(g,e.x+(f.x-e.x)*m,y-40*k+(fy-y+40*k)*m-18*k*Math.sin(Math.PI*m),9*k,color,Math.sin(Math.PI*q)*(.4+.6*w));}
      }else if(MARK.includes(kind))for(const u of men(e.prey)){
        const p=seat(u),x=p.x,py=l.gy(p.y),x0=e.x-10,y0=y-44*k,y1=py-26*k,reach=clamp(w*1.8,0,1),tx=x0+(x-x0)*reach,ty=y0+(y1-y0)*reach;
        aim(g,l,x,py+2,w,color,t);
        if(kind==='bolt'){g.globalAlpha=.35+.5*w;trail(g,[[x0,y0],[tx,ty]],color,1.4+3.4*w*beat);}
        else if(kind==='flank'){
          // The wind goes round behind him and turns.
          const bx=x-46*k;g.globalAlpha=.35+.5*w;g.setLineDash([12,9]);g.lineDashOffset=-t*90;g.strokeStyle=color;g.lineWidth=2.4+1.6*w;g.beginPath();g.moveTo(x0,y0);g.bezierCurveTo((x0+x)/2,y0-70*k,bx-34*k,y1-64*k,bx,y1);g.stroke();g.setLineDash([]);
          trail(g,[[bx-9*k,y1-9*k],[bx+8*k,y1+2*k],[bx-9*k,y1+11*k]],'#effff9',2.6);glow(g,bx,y1,22*k,color,w*beat);
        }else if(kind==='hush')press(g,x,py-(112-30*w)*k,k,.35+.6*w,color);
        else if(kind==='link'){const q=(t*1.3)%1,sag=(40*(1-w)+6*Math.sin(t*4))*k;curve(g,x0,y0,tx,ty,sag,'rgba(70,4,14,.8)',4.6);curve(g,x0,y0,tx,ty,sag,color,2);glow(g,x0+(tx-x0)*q,y0+(ty-y0)*q+2*q*(1-q)*sag,12*k,'#ffc2c8',Math.sin(Math.PI*q));}
        else if(kind==='blaze')for(let i=0;i<6;i++){const q=(t*1.1+i/6)%1,mx=x0+(x-x0)*q*clamp(w*1.5,0,1),my=y0+(y1-y0)*q-Math.sin(Math.PI*q)*(16+10*chance(i))*k;glow(g,mx,my,(6+7*w)*k,i%2?color:'#ffd27a',Math.sin(Math.PI*q)*(.5+.5*w));}
        else if(kind==='rope')curve(g,x0,y0,tx,ty,34*(1-w)*k,'#7a5a34',4.4),curve(g,x0,y0,tx,ty,34*(1-w)*k,'#dcb982',1.8);
        else if(kind==='thread')for(const s of [-1,1])curve(g,x0,y0+s*5,tx,ty+s*4,(26*(1-w)+7*Math.sin(t*6+s))*s*k,color,1.9);
        else for(let i=0;i<4;i++){const q=(t*.9+i/4)%1,a=kind==='drain'?q:1-q,mx=x0+(x-x0)*(1-a),my=y0+(y1-y0)*(1-a)-Math.sin(Math.PI*a)*22*k;glow(g,mx,my,8*k,color,(.4+.6*w)*Math.sin(Math.PI*q));if(kind==='sleep'){g.save();g.translate(mx,my);g.rotate(.4*Math.sin(t*3+i));g.globalAlpha=.85*Math.sin(Math.PI*q);g.fillStyle='#ece5cc';g.fillRect(-3*k,-5.5*k,6*k,11*k);trail(g,[[0,-3.6*k],[0,3.8*k]],'#46507a',1.4*k);g.restore();}}
        g.globalAlpha=1;
      }else if(kind==='gate'){
        const gy=l.gy(247);g.globalAlpha=.45+.35*w;g.setLineDash([8,8]);g.lineDashOffset=-t*46;trail(g,[[e.x,y-30*k],[gate,gy]],color,2.5+2*w);g.setLineDash([]);g.globalAlpha=1;aim(g,l,gate,gy,w,'#ffd3a0',t);
      }else if(kind==='rally')for(let i=0;i<3;i++){const q=(t*.8+i/3)%1,r=260*q*(.55+.45*w);g.globalAlpha=.6*(1-q);g.strokeStyle=color;g.lineWidth=3;g.beginPath();g.ellipse(e.x,y,r,r*.3*l.flat*.8,0,0,TAU);g.stroke();g.globalAlpha=1;}
      else if(FIELD.includes(kind)){
        // The whole ground answers: rings run out over it, or are drawn in when it feeds.
        const cx=290,cy=row(l,1);for(let i=0;i<4;i++){const q=(t*(.5+.5*w)+i/4)%1,p=kind==='famine'?1-q:q,r=(40+230*p);g.globalAlpha=(.25+.45*w)*Math.sin(Math.PI*q);g.strokeStyle=color;g.lineWidth=2+3*w;g.beginPath();g.ellipse(cx,cy,r,r*.34*l.flat*.8,0,0,TAU);g.stroke();}
        g.globalAlpha=1;
        if(kind==='weary')for(const u of men()){const p=seat(u);press(g,p.x,l.gy(p.y)-(118-28*w)*k,k*.85,.25+.6*w,color);}
        if(kind==='numb')for(const u of men()){const p=seat(u),py=l.gy(p.y)+3;for(let i=0;i<5;i++){const a=i*TAU/5+p.x,h=(4+17*w*(.6+.6*chance(i+u.uid%7)))*k,x=p.x+Math.cos(a)*22*k,q=py+Math.sin(a)*7*k;g.fillStyle='rgba(214,246,255,.85)';g.beginPath();g.moveTo(x-3.4*k,q);g.lineTo(x+1.2*k,q-h);g.lineTo(x+3.4*k,q);g.fill();}}
        g.globalAlpha=1;glow(g,cx,cy,270,color,(.16+.4*w)*(.7+.3*beat),(row(l,2)-row(l,0))*.8);
      }else for(let i=0;i<(kind==='clone'?2:4);i++){const a=i*2.1+.6,x=e.x-20-24*i*(kind==='clone'?.6:1),py=y+(i%2?17:-15)*k;oval(g,x,py,(6+15*w)*k,(2.4+5*w)*l.flat*k*.7,'rgba(9,12,9,.75)');glow(g,x,py,(12+16*w)*k,color,.55*(.6+.4*Math.sin(t*8+a)),9*k);}
    }
  }
  // How high its head and its lozenges stand above the ground.
  const crown=(l,e)=>(Arts.grade(e)===2?1.44:1.24)*(.91+(e.y-180)/420)*(l.tall?l.k:1)*92;
  function over(g,l,b,t){
    const k=l.k;g.save();g.lineCap='round';
    for(const a of acts){
      if(a.age<0)continue;const q=a.age/a.life,f=1-q;
      if(a.what==='cut'){
        const y=row(l,a.row)-18*k,x1=a.x-(a.x-150)*out(Math.min(1,q*1.6)),x0=a.x-(a.x-150)*q*q;g.globalAlpha=f;
        g.fillStyle=a.color;g.beginPath();g.moveTo(x0,y);g.quadraticCurveTo((x0+x1)/2,y-40*k*f,x1,y+4);g.quadraticCurveTo((x0+x1)/2,y+12*k,x0,y);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(x0,y);g.quadraticCurveTo((x0+x1)/2,y-22*k*f,x1,y+4);g.quadraticCurveTo((x0+x1)/2,y,x0,y);g.fill();glow(g,x1,y,64*k,a.color,f);glow(g,(x0+x1)/2,y,Math.max(20,(x0-x1)*.6),a.color,.8*f,34*k);
      }else if(a.what==='lash'||a.what==='sip'){
        const u=a.gate?null:S.units.find(u=>u.uid===a.to);if(!a.gate&&!(u?.slot<9))continue;
        const p=u&&seat(u),x1=p?p.x:l.tall?NightScene.wallX(l.f,l.gy(247))+24*k:147,y1=p?l.gy(p.y)-26*k:l.gy(247),x0=a.from.x-10,y0=l.gy(a.from.y)-44*k;
        if(a.what==='sip')for(let i=0;i<7;i++){const s=clamp(q*1.6-i*.085,0,1);if(s<=0||s>=1)continue;const x=x1+(x0-x1)*s*s,y=y1+(y0-y1)*s*s-Math.sin(Math.PI*s)*(24+i*7)*k;glow(g,x,y,(24-2*i)*k,a.color,1);glow(g,x,y,8*k,'#fff2ea',1);}
        if(a.what==='sip'){glow(g,x1,y1,46*k*(1-q),a.color,1.2*f);if(q>.55)glow(g,x0,y0,70*k*Math.sin(Math.PI*(q-.55)/.45),a.color,.7);}
        else{g.globalAlpha=f;if(a.wave)for(const s of [-1,1])curve(g,x0,y0,x1,y1,s*18*Math.sin(q*14)*f*k,a.color,2.4*a.wide*k);else{trail(g,[[x0,y0],[x1,y1]],fade(a.color,.4),9*a.wide*f*k);trail(g,[[x0,y0],[x1,y1]],a.color,4*a.wide*f*k);}trail(g,[[x0,y0],[x1,y1]],'#fffbe9',1.3*a.wide*k);glow(g,x1,y1,(40+26*q)*k,a.color,f);}
      }else if(['behind','press','hop','breath','strike'].includes(a.what)){
        const u=S.units.find(u=>u.uid===a.to);if(!(u?.slot<9))continue;const p=seat(u),x=p.x,y=l.gy(p.y)-26*k;
        if(a.what==='behind'){
          // Two crescents from the blind side, and a shade that slips off to the right.
          for(const [d,turn] of [[0,-.5],[.22,.45]]){const s=clamp((q-d)/.5,0,1);if(s<=0||s>=1)continue;const r=46*k,o=out(s);g.save();g.translate(x,y);g.rotate(turn);g.globalAlpha=1-s*s;g.fillStyle=a.color;g.beginPath();g.moveTo(-r*1.2,-7*k);g.quadraticCurveTo(0,-30*k*(1-s*.6),-r*1.2+r*2.6*o,2*k);g.quadraticCurveTo(0,13*k,-r*1.2,-7*k);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(-r*1.2,-6*k);g.quadraticCurveTo(0,-17*k*(1-s*.6),-r*1.2+r*2.6*o,2*k);g.quadraticCurveTo(0,3*k,-r*1.2,-6*k);g.fill();g.restore();}
          glow(g,x,y,56*k,a.color,f);g.globalAlpha=.6*f;smokeTrail(g,x-50*k+200*k*q*q,y+14*k,k,q);
        }else if(a.what==='press'){
          const s=Math.min(1,q*4),h=(96*(1-s*s)+30)*k;press(g,x,y-h,k*1.1,Math.min(1,f*1.2),a.color);
          if(s>=1){const m=(q-.25)/.75;g.globalAlpha=1-m;g.strokeStyle=a.color;g.lineWidth=3*k;g.beginPath();g.ellipse(x,y+28*k,(18+44*m)*k,(6+13*m)*k,0,0,TAU);g.stroke();glow(g,x,y+20*k,44*k,a.color,1-m,16*k);}
        }else if(a.what==='hop'){
          const o=typeof a.from==='object'?[a.from.x-10,l.gy(a.from.y)-44*k]:(()=>{const w=S.units.find(u=>u.uid===a.from);if(!w)return [x,y];const c=seat(w);return [c.x,l.gy(c.y)-26*k];})(),s=clamp(q*5,0,1);
          g.globalAlpha=f;jag(g,o[0],o[1],o[0]+(x-o[0])*s,o[1]+(y-o[1])*s,9*k,a.seed+Math.floor(q*9),a.color,3.6*k*f+1);
          if(s>=1){glow(g,x,y,(44+20*q)*k,a.color,f);for(let i=0;i<6;i++){const h=i*TAU/6+a.seed,r=(12+40*q)*k;g.fillStyle='rgba(226,249,255,'+(f*.95).toFixed(2)+')';g.beginPath();g.moveTo(x+Math.cos(h)*r,y+Math.sin(h)*r*.8);g.lineTo(x+Math.cos(h+.25)*r*.66,y+Math.sin(h+.25)*r*.53);g.lineTo(x+Math.cos(h-.25)*r*.66,y+Math.sin(h-.25)*r*.53);g.fill();}}
        }else if(a.what==='breath'){
          const x0=a.from.x-22*k,y0=l.gy(a.from.y)-54*k;for(let i=0;i<13;i++){const s=clamp(q*2-i*.07,0,1);if(s<=0||s>=1)continue;const r=(8+26*s)*k,mx=x0+(x-x0)*s,my=y0+(y-y0)*s-Math.sin(Math.PI*s)*(10*chance(i+a.seed)-2)*k+(chance(i*3)-.5)*26*s*k;glow(g,mx,my,r*1.3,i%3?a.color:'#ffdf8c',1.1*(1-s*.5));if(CombatFX.thrifty())oval(g,mx,my,r*.5,r*.4,i%3?a.color:'#ffdf8c');}
          if(q>.45)glow(g,x,y,54*k*Math.sin(Math.PI*(q-.45)/.55),a.color,1);
        }else{
          // One stroke of the brush across the name, and the slip goes up in flakes.
          const s=clamp(q*3.4,0,1),h=y-62*k;g.globalAlpha=f*1.5>1?1:f*1.5;g.strokeStyle='#0b080a';g.lineWidth=(15-7*q)*k;g.lineCap='round';g.beginPath();g.moveTo(x-34*k,h+9*k);g.quadraticCurveTo(x,h-15*k,x-34*k+72*k*out(s),h-3*k);g.stroke();
          g.strokeStyle=a.color;g.lineWidth=1.8*k;g.beginPath();g.moveTo(x-32*k,h+3*k);g.quadraticCurveTo(x,h-21*k,x-34*k+70*k*out(s),h-9*k);g.stroke();for(let i=0;i<5;i++)oval(g,x+(30+20*chance(i+a.seed))*k*s,h+(chance(i*5)-.5)*34*k+18*k*q,(1.4+2.6*chance(i+2))*k,(1.2+2*chance(i+4))*k,'#0b080a');
        }
      }else if(a.what==='call'){
        // Her voice goes out over the whole line in slow rings.
        const r=(30+430*out(q)),y=l.gy(a.y);g.globalAlpha=.8*f;g.strokeStyle=a.color;g.lineWidth=(5-3*q)*k;g.beginPath();g.ellipse(a.x-40*q,y-20*k,r,r*.34*l.flat*.8,0,Math.PI*.55,Math.PI*1.45);g.stroke();
      }else if(a.what==='rise'){glow(g,a.x,l.gy(a.y)-(20+34*q)*k,18*k,a.color,f,46*k);}
      else if(a.what==='thorn'){const y=l.gy(a.y)-24*k,s=1-Math.min(1,q*2.4);if(s>0)trail(g,[[a.x+34*s*k,y-150*s*k-34*k],[a.x+26*s*k,y-150*s*k]],'#e6d6ff',3.4*k);else{glow(g,a.x,y,30*k,a.color,f*1.4);for(let i=0;i<5;i++){const h=-Math.PI*(.1+.2*i),r=26*q*k;trail(g,[[a.x+Math.cos(h)*r*.5,y+Math.sin(h)*r*.5],[a.x+Math.cos(h)*r,y+Math.sin(h)*r]],a.color,2);}}}
      else if(a.what==='lick'){const y=l.gy(a.y);glow(g,a.x,y-(16+20*q)*k,15*k,a.color,f,38*k);glow(g,a.x,y-(10+14*q)*k,8*k,'#ffe9a8',f,20*k);}
      g.globalAlpha=1;
    }
    lasting(g,l,b,t);
    for(const e of casters(b))warn(g,l,e,crown(l,e)+(l.tall?17:13),t);
    g.restore();
  }
  /* 예고: 무엇이 오는지(그림), 언제 오는지(차오르는 테), 몇 번 막으면 끊기는지(불꽃). 글자는 없다.
     약한 술법은 호박색 작은 판, 센 술법은 붉고 큰 판에 느낌표가 붙는다. */
  function warn(g,l,e,up,t){
    const own=e.boss?e.move!=='slam':e.artNo===1,r=(l.tall?own?25:19:own?17:13),w=clamp(1-e.channel/(e.windup||3),0,1),hot=own||w>.72,color=hot?'#ff4a32':'#ffab4a',need=e.need||2,got=Math.min(need,e.breakHits||0);
    const x=l.tall?clamp(e.x,l.f.left+r+12,l.f.left+l.f.span-r-16):e.x,y=Math.max(l.gy(e.y+(DuelScene.leap(e)||0))-up,l.tall?l.ay(160)-60*l.k:0)-r*.4,beat=.5+.5*Math.sin(t*(6+12*w)),big=r*(1+.07*beat*(w>.72?1.6:.6));
    glow(g,x,y,big*2.5,color,.45+.45*w*beat);
    oval(g,x,y,big+4,big+4,'rgba(18,8,7,.92)');g.fillStyle=own?'#7a1710':'#6b3a12';g.beginPath();g.arc(x,y,big-2,0,TAU);g.fill();
    // The rim fills; when it closes, the blow falls.
    g.lineWidth=5;g.strokeStyle='rgba(255,220,190,.2)';g.beginPath();g.arc(x,y,big+1,0,TAU);g.stroke();g.strokeStyle=color;g.beginPath();g.arc(x,y,big+1,-Math.PI/2,-Math.PI/2+TAU*Math.max(.01,w));g.stroke();
    glyph(g,SIGN[e.move]||'burst',x,y,big*.74,'#fff1d8',own?'#7a1710':'#6b3a12');
    if(own){const bx=x+big*.86,by=y-big*.8,q=r*.44;oval(g,bx,by,q+1.6,q+1.6,'#2a0805');oval(g,bx,by,q,q,'#ffdf6a');g.fillStyle='#7a1710';g.fillRect(bx-q*.16,by-q*.62,q*.32,q*.74);g.fillRect(bx-q*.16,by+q*.28,q*.32,q*.32);}
    // One flame for every lamp it takes. A lit one has already struck.
    const gap=Math.min(14,(l.tall?84:60)/need),s=need>4?.72:.86,fy=y+big+11;oval(g,x,fy,gap*need*.5+5,8.5,'rgba(16,10,9,.78)');
    for(let i=0;i<need;i++){const fx=x+(i-(need-1)/2)*gap,lit=i<got;if(lit)glow(g,fx,fy,10,'#ffd37a',.9);g.save();g.translate(fx,fy);g.scale(s*.62,s*.62);g.globalAlpha=lit?1:.5;glyph(g,'flame',0,0,12,lit?'#ffe28a':'#c9b596',lit?'#ff8a2c':'#3a2a20');g.restore();}
  }
  const smokeTrail=(g,x,y,k,q)=>{for(let i=0;i<4;i++)oval(g,x-i*11*k,y-Math.abs(Math.sin(i*2+q*6))*13*k,(12-2*i)*k,(6-i)*k,'rgba(22,44,40,.75)');};
  /* 머리 위의 병 하나: 지금 가장 무거운 것 하나만, 그림 하나로. 테두리가 줄어들어 다 사라지면 풀린다. */
  const HELD={ice:['ice','#9fe6ff'],sleep:['moon','#b9c8ff'],coffin:['skull','#e0b98a'],thrall:['skull','#f0a0dc'],thread:['knot','#ff6a78'],rope:['knot','#e6c184'],root:['knot','#b4cc76']};
  function ailment(u,b,weak){
    if(u._bound>0)return HELD[u._bondage]?[...HELD[u._bondage],u._bound]:null;
    if(u._blaze>0)return ['flame','#ff8a3c',u._blaze];
    if(u._blank>0)return ['vial','#f0e4c4',u._blank];
    if(u._hush>0)return ['mute','#c8a8ff',u._hush];
    if(u._numb>0)return ['ice','#9fe6ff',u._numb,u._stiff||0];
    if((b.enemies||[]).some(e=>e.hp>0&&e.link?.ids.includes(u.uid)))return ['link','#ff5a70',1];
    return weak?['down','#f0c060',b.tiredUntil-b.elapsed]:null;
  }
  const spells=new WeakMap();
  function badge(g,l,u,x,y,t,b,weak){
    const a=ailment(u,b,weak);if(!a){spells.delete(u);return;}
    const [sign,color,left,pips]=a,k=l.k,r=12.5*k*(l.tall?1:.8);let m=spells.get(u);if(!m||m.sign!==sign||left>m.full){m={sign,full:left,at:m?.sign===sign?m.at:clock};spells.set(u,m);}
    const pop=1+.55*Math.max(0,1-(clock-m.at)/.18),yy=y-90*k-(l.tall?3:0),q=clamp(left/m.full,0,1);g.globalAlpha=left<.5?.5+.5*Math.sin(t*22):1;
    oval(g,x,yy,(r+3)*pop,(r+3)*pop,'rgba(12,12,16,.94)');g.strokeStyle=color;g.lineWidth=2.6*k;g.beginPath();g.arc(x,yy,(r+.6*k)*pop,-Math.PI/2,-Math.PI/2+TAU*q);g.stroke();glyph(g,sign,x,yy,r*.74*pop,color,'#0c0c10');
    // Struck twice more and his hands are gone: the count stands under the sign.
    if(pips!==undefined)for(let i=0;i<3;i++)oval(g,x+(i-1)*8*k,yy+r+6*k,3*k,3*k,i<pips?'#e9fbff':'rgba(40,70,84,.95)');
    g.globalAlpha=1;
  }
  // What an art has left behind, for as long as the rules say it is there.
  function lasting(g,l,b,t){
    const k=l.k,line=men(),weak=Battle.tired();
    for(const e of b.enemies||[]){
      if(e.hp<=0||e.gone)continue;const y=l.gy(e.y),big=Arts.grade(e)?1.35:e.tiny?.72:1;
      if(e.boss?Duel.open(e):Arts.open(e)){
        // It stands open: three gold heads point down at it.
        const top=y-crown(l,e)-12*k;for(let i=0;i<3;i++){const q=(t*1.9+i/3)%1;g.globalAlpha=Math.sin(Math.PI*q);const yy=top-34*k+34*q*k;trail(g,[[e.x-13*k,yy-9*k],[e.x,yy],[e.x+13*k,yy-9*k]],'#6a2a08',8*k);trail(g,[[e.x-13*k,yy-9*k],[e.x,yy],[e.x+13*k,yy-9*k]],'#ffe27a',4*k);}g.globalAlpha=1;
      }
      if(e.veil>0)for(let i=0,n=Math.min(9,e.veil);i<n;i++){
        // One petal for each blow it will still turn aside.
        const a=t*1.9+i*TAU/n,d=Math.sin(a),x=e.x+Math.cos(a)*25*k*big,py=y-(28+7*d)*k*big;g.save();g.translate(x,py);g.scale(k*big*(.8+.2*d),k*big*(.8+.2*d));g.rotate(a*.3);g.globalAlpha=.6+.35*d;g.fillStyle='#c81f3c';g.strokeStyle='#ffc0c6';g.lineWidth=1.2;g.beginPath();g.moveTo(0,-11);g.quadraticCurveTo(9,-2,0,11);g.quadraticCurveTo(-9,-2,0,-11);g.fill();g.stroke();g.restore();
      }
      if(e.mend>0)for(let i=0;i<(Arts.grade(e)?4:2);i++){const q=(t*.8+i/3+chance(e.id))%1,x=e.x+(chance(e.id+i*3)-.5)*34*k*big,py=y-(6+46*q)*k*big;g.globalAlpha=Math.sin(Math.PI*q);trail(g,[[x-4*k,py],[x+4*k,py]],LIGHT.mend,2.4*k);trail(g,[[x,py-4*k],[x,py+4*k]],LIGHT.mend,2.4*k);glow(g,x,py,10*k,LIGHT.mend,.7);}
      if(e.link)for(const id of e.link.ids){
        const u=line.find(u=>u.uid===id);if(!u)continue;const p=seat(u),x0=e.x-8,y0=y-46*k,x1=p.x,y1=l.gy(p.y)-28*k,sag=(26+9*Math.sin(t*3+id))*k,q=(t*.9+(id%5)/5)%1,m=1-q,end=clamp(e.link.left,0,1),hurt=e.hit>0?1:0;g.globalAlpha=end;
        curve(g,x0,y0,x1,y1,sag,'rgba(58,2,12,.85)',5.4);curve(g,x0,y0,x1,y1,sag,LIGHT.link,2.2+1.8*hurt);
        glow(g,m*m*x0+2*m*q*(x0+x1)/2+q*q*x1,m*m*y0+2*m*q*((y0+y1)/2+sag)+q*q*y1,(12+8*hurt)*k,'#ffb9c0',end);for(const s of [-7,0,7])curve(g,x1-15*k,y1+s*k,x1+15*k,y1+(s-3)*k,6*k,LIGHT.link,2.2);glow(g,x1,y1,34*k,LIGHT.link,(.35+.5*hurt)*end);
      }
      g.globalAlpha=1;
    }
    for(const u of line){
      const p=seat(u),x=p.x,y=l.gy(p.y),top=y-84*k;
      if(u._blaze>0){
        glow(g,x,y-34*k,58*k,'#ff5a1a',.9,66*k);
        for(let i=0;i<9;i++){const a=(i*.618)%1-.5,low=Math.abs(a);tongue(g,x+a*44*k,y+(2-26*chance(i+u.uid%7)*(1-low))*k,(30+26*(1-2*low)+9*Math.sin(t*11+i*2.1))*k,(4.6+2.2*chance(i))*k,Math.sin(t*7+i*1.7)*7*k,i%3);}
        for(let i=0;i<4;i++){const q=(t*1.1+i/4+chance(u.uid+i))%1;glow(g,x+(chance(i*3+u.uid%9)-.5)*46*k+8*Math.sin(q*7+i)*k,y-(20+78*q)*k,4.5*k,'#ffd083',1-q);}
      }
      g.globalAlpha=1;
      badge(g,l,u,x,y,t,b,weak);
    }
    // Where the sleepwalkers belong: a dotted way home.
    const way=b.stroll?.home;if(way)for(const u of line)if(way[u.uid]!==undefined&&way[u.uid]!==u.slot){const p=seat(u),h=Battle.cell(way[u.uid]),y0=l.gy(p.y)+4,y1=l.gy(h.y)+4;for(let i=1;i<7;i++){const q=i/7,a=.25+.6*Math.max(0,Math.sin(t*4-i));g.globalAlpha=a;oval(g,p.x+(h.x-p.x)*q,y0+(y1-y0)*q+(i%2?3:-3)*k,4.4*k,2.2*k,LIGHT.stroll);}g.globalAlpha=1;if(!(u._bound>0)&&!CombatFX.thrifty())glow(g,p.x,y0-50*k,30*k,LIGHT.stroll,.35);}
  }
  // The hedge itself stands among the figures, so the battle draws it in its turn.
  function fence(g,l,e,t,ghost){
    const k=l.k*(.9+(e.y-180)/420),age=e.age||0,rise=out(clamp(age/.34,0,1)),gone=ghost?clamp(ghost.life/ghost.max,0,1):clamp((e.fence-age)/.9,0,1),shake=e.hit>0?Math.sin(t*90)*2.4:0;
    g.save();g.translate(e.x+shake,l.gy(e.y));g.scale(k,k);g.lineCap='round';g.globalAlpha=ghost?gone:.25+.75*gone;oval(g,0,3,34,7*l.flat,'rgba(9,12,7,.6)');
    glow(g,0,-26,54,'#9fae4a',.32*gone,40);
    for(let i=0;i<11;i++){
      // From the back to the front: each root twists up out of the ground, black inside, with the ember rim of the one that called it.
      const s=((i*4)%11-5)*6.6,h=(46+40*chance(e.id+i*3))*rise*(.35+.65*gone),bend=(i%2?1:-1)*(8+13*chance(i+e.id)),top=s+bend*.9+1.5*Math.sin(t*1.7+i)*gone,y0=(i%4)*2.2,w=12.5-i%3*2;
      // Thick at the foot and thin at the tip, drawn as a shape and not as a line.
      const pts=Array.from({length:8},(_,j)=>{const q=j/7,m=1-q,b1=3*m*m*q,b2=3*m*q*q,b3=q*q*q;return [m*m*m*s+b1*(s+bend)+b2*(s-bend*1.2)+b3*top,m*m*m*y0-h*(b1*.3+b2*.62+b3),w*(.62*m**.8+.07)];});
      const limb=(c,f,o=0)=>{g.fillStyle=c;g.beginPath();pts.forEach(([x,y,r],j)=>g[j?'lineTo':'moveTo'](x-r*f+o,y));for(let j=7;j>=0;j--)g.lineTo(pts[j][0]+pts[j][2]*f+o,pts[j][1]);g.closePath();g.fill();},edge=(c,f,lw)=>{g.strokeStyle=c;g.lineWidth=lw;g.beginPath();pts.forEach(([x,y,r],j)=>g[j?'lineTo':'moveTo'](x+r*f,y));g.stroke();};
      g.fillStyle='#120e0a';for(const d of [-1,1]){g.beginPath();g.moveTo(s+d*w*.3,y0-5);g.quadraticCurveTo(s+d*w*1.1,y0-1,s+d*w*1.9,y0+5);g.lineTo(s,y0+4);g.fill();}
      limb('#120e0a',1.12);limb(i%3?'#3d3324':'#54462f',.72);edge('#8f9a5c',-.5,1.1);edge('#d8763a',.66,1);
      for(const [z,d] of [[.42,1],[.68,-1]]){if((i+Math.round(z*10))%3===0)continue;const x0=s+bend*(z<.5?.3:-.25),q=d*(i%2?1:-1);trail(g,[[x0,-h*z],[x0+q*9,-h*z-7],[x0+q*12,-h*z-16]],'#120e0a',4.2);trail(g,[[x0,-h*z],[x0+q*9,-h*z-7],[x0+q*12,-h*z-16]],'#8c7a4a',1.5);}
    }
    if(!ghost&&e.hp<e.maxHp){g.globalAlpha=gone;g.fillStyle='rgba(10,13,10,.85)';g.fillRect(-23,9,46,6);g.fillStyle='#b9c45e';g.fillRect(-22,10,44*clamp(e.hp/e.maxHp,0,1),4);}
    g.restore();
  }
  return {signs:SIGN,glyphs:Object.keys(GLYPH),ailment,fence,warn,glyph,show,enter,drop,step,reset,ground,over,casters,light:hue,state:()=>({acts:acts.length})};
})());

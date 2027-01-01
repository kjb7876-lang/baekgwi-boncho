/* 중간보스와 보스의 술법 연출. 규칙은 arts.js에 있고 여기는 그리고 울리기만 한다: 저장하지 않고, 규칙이 읽지 않으며, 씨앗 난수를 쓰지 않는다.
   예고는 술법마다 모양이 다르다. 길을 달릴 것은 길이 차오르고, 사람을 노리는 것은 그 사람에게 줄이 닿고, 온 진영을 덮는 것은 땅이 울린다.
   무엇이 어디에 떨어지는지 글을 읽지 않고도 알아보게 하려는 것이다. */
const ArtsScene=(()=>{
  'use strict';
  const TAU=Math.PI*2,{clamp,out,chance,oval,trail,smoke,add}=DuelScene.brush;
  const LIGHT={rush:'#ff8a4e',bolt:'#b9a2ff',rally:'#ff6a5a',brood:'#9cc06a',gate:'#ff7a4d',burst:'#ff4545',famine:'#a98aff',dash:'#a9e4ff',drain:'#ff5470',thread:'#ff3f52',
    rope:'#e0b878',sleep:'#93abff',rime:'#b2eaff',root:'#93bd62',rain:'#bd97ff',inferno:'#ff7f2e',mire:'#8fb062',clone:'#b1d076'};
  const FIELD=['burst','famine','rain','mire'],MARK=['bolt','thread','rope','sleep','drain'];
  const hue=e=>LIGHT[e.move]||e.color||'#ff8a4e',row=(l,n)=>l.gy(207+n*47),glow=(...a)=>{if(!CombatFX.thrifty())NightScene.glow(...a);};
  const seat=u=>Battle.cell(u.slot),men=ids=>S.units.filter(u=>u.slot>=0&&u.slot<9&&u.hp>0&&(!ids||ids.includes(u.uid)));
  const sound=(key,n)=>{if(typeof sfx==='function')sfx(key,n);};
  let acts=[],met=new WeakMap(),seen=null,clock=0;
  function push(a){if(acts.length>=30)acts.shift();acts.push({age:0,seed:acts.length*5+Math.floor(clock*10),...a});}
  function step(dt){clock+=dt;for(const a of acts)a.age+=dt;acts=acts.filter(a=>a.age<a.life);}
  function reset(){acts=[];met=new WeakMap();}
  function enter(e){
    met.set(e,clock);add({what:'ring',x:e.x-20,y:e.y,color:e.color||'#c88573',r:e.grade===2?210:130,life:.8});add({what:'dust',x:e.x-20,y:e.y,n:e.grade===2?9:5,life:.8});
    if(e.grade===2){CombatFX.cutIn(e,e.name,'보스 · 술법 둘');sound('roar');CombatFX.shake(.6);}else{sound('drum');CombatFX.thump(.5);}
  }
  function show(what,e,o={}){
    const kind=e.move,color=hue(e),big=Arts.grade(e)===2;
    if(what==='broken'){DuelScene.show('broken',e);return;}
    if(what==='wind'){
      DuelScene.note('wind',e);
      // Only the first showing of a boss's own art stops the fight for its name. After that everyone knows the face.
      sound('windup',kind);if(big&&e.artNo===1&&e.cast===2){sound('roar');CombatFX.cutIn(e,Arts.title(e),'등불 '+e.need+'번으로 끊으세요');}
      add({what:'ring',x:e.x,y:e.y,color,r:big?150:110,life:.6});return;
    }
    DuelScene.note('land',e);const here=men(e.prey),rows=FIELD.includes(kind)?[0,1,2]:[e.aim];
    CombatFX.shake(big?.85:.62);CombatFX.hold(big?.14:.09,.06);CombatFX.buzz(big?[30,24,70]:[24,16,40]);sound('slam',kind);
    const blow=(kind,rows,x=e.x-20)=>add({what:'blow',kind,rows,x,life:1.25});
    if(kind==='rush'){blow('rock',rows,Math.max(o.was||e.x,e.x+60));add({what:'ring',x:e.x-20,y:e.y,color,r:130,life:.6});}
    else if(kind==='dash')[0,1,2].forEach((n,i)=>push({what:'cut',row:n,x:Math.max(o.was||0,e.x+90),color,life:.5,age:-.1*i}));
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
  function drop(kind,p,color){sound(kind==='fire'?'lick':'thorn');push({what:kind==='fire'?'lick':'thorn',x:p.x,y:p.y,color:LIGHT[kind==='fire'?'inferno':'rain'],life:kind==='fire'?.5:.36});}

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
  function ground(g,l,b,v,t){
    if(seen!==b){seen=b;reset();}
    const k=l.k,gate=l.tall?NightScene.wallX(l.f,l.gy(247))+24*k:147;
    for(const s of b.storms||[]){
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
      }else if(MARK.includes(kind))for(const u of men(e.prey)){
        const p=seat(u),x=p.x,py=l.gy(p.y),x0=e.x-10,y0=y-44*k,y1=py-26*k,reach=clamp(w*1.8,0,1),tx=x0+(x-x0)*reach,ty=y0+(y1-y0)*reach;
        aim(g,l,x,py+2,w,color,t);
        if(kind==='bolt'){g.globalAlpha=.35+.5*w;trail(g,[[x0,y0],[tx,ty]],color,1.4+3.4*w*beat);}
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
      }else if(a.what==='rise'){glow(g,a.x,l.gy(a.y)-(20+34*q)*k,18*k,a.color,f,46*k);}
      else if(a.what==='thorn'){const y=l.gy(a.y)-24*k,s=1-Math.min(1,q*2.4);if(s>0)trail(g,[[a.x+34*s*k,y-150*s*k-34*k],[a.x+26*s*k,y-150*s*k]],'#e6d6ff',3.4*k);else{glow(g,a.x,y,30*k,a.color,f*1.4);for(let i=0;i<5;i++){const h=-Math.PI*(.1+.2*i),r=26*q*k;trail(g,[[a.x+Math.cos(h)*r*.5,y+Math.sin(h)*r*.5],[a.x+Math.cos(h)*r,y+Math.sin(h)*r]],a.color,2);}}}
      else if(a.what==='lick'){const y=l.gy(a.y);glow(g,a.x,y-(16+20*q)*k,15*k,a.color,f,38*k);glow(g,a.x,y-(10+14*q)*k,8*k,'#ffe9a8',f,20*k);}
      g.globalAlpha=1;
    }
    for(const e of casters(b)){
      const y=DuelScene.dial(g,l,e,crown(l,e)+(l.tall?21:13),l.tall?20:12);
      // Its name stands over the clock, where the eye already is.
      label(g,l,e.x,y-(l.tall?38:25),Arts.title(e),hue(e));
    }
    for(const e of b.enemies||[])if(Arts.mine(e)&&!(e.channel>0)&&met.has(e)&&e.hp>0){
      const age=clock-met.get(e);if(age<3.4)label(g,l,Math.min(e.x,l.tall?l.f.left+l.f.span-52:840),l.gy(e.y)-crown(l,e)-4,Arts.label(e),e.color||'#ffb27d',clamp(Math.min(age*4,(3.4-age)*2),0,1));
    }
    g.restore();
  }
  function label(g,l,x,y,text,color,a=1){
    const px=l.tall?18:13;g.save();g.globalAlpha=a;g.font='800 '+px+'px Seogwan, serif';g.textAlign='center';g.textBaseline='middle';
    const w=g.measureText(text)?.width||text.length*px*.9;if(l.tall)x=clamp(x,l.f.left+w/2+12,l.f.left+l.f.span-w/2-12);
    g.fillStyle='rgba(16,11,10,.8)';g.beginPath();g.moveTo(x-w/2-12,y-px*.72);g.lineTo(x+w/2+9,y-px*.8);g.lineTo(x+w/2+14,y+px*.62);g.lineTo(x-w/2-7,y+px*.78);g.closePath();g.fill();
    g.fillStyle=color;g.fillRect(x-w/2-6,y+px*.6,w+12,2);g.fillStyle='#ffeccb';g.fillText(text,x,y);g.restore();
  }
  return {label,show,enter,drop,step,reset,ground,over,casters,light:hue,state:()=>({acts:acts.length})};
})();

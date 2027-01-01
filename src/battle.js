/* Hand-painted vector scenery is cached separately from the simulation. */
const Battle = (() => {
  const W=900, H=350, TAU=Math.PI*2;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  let scenery=null;
  // How the field is projected this frame. Flat views draw field units as they are; the portrait phone's
  // night (night-scene.js) spreads the ground rows and enlarges the figures. Set at the top of draw().
  const FLAT={tall:false,k:1,flat:1,gy:y=>y,ay:y=>y};
  let lens=FLAT;
  function localRandom(seed) {
    return () => { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
  }
  const brushPaths=new Map();
  function path(g,d,fill,stroke,width=1) {
    let p=brushPaths.get(d);
    if(!p){p=new Path2D(d);if(brushPaths.size<384)brushPaths.set(d,p);}
    if(fill){g.fillStyle=fill;g.fill(p);}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p);}
  }
  function ellipse(g,x,y,rx,ry,color,rot=0) {
    g.beginPath();g.ellipse(x,y,rx,ry,rot,0,TAU);g.fillStyle=color;g.fill();
  }
  function line(g,points,color,w=1) {
    g.beginPath();g.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++)g.lineTo(points[i][0],points[i][1]);
    g.strokeStyle=color;g.lineWidth=w;g.stroke();
  }
  function glow(g,x,y,r,color) {
    const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,color);gr.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);
  }
  function pine(g,x,y,scale,rnd,dark,light) {
    g.save();g.translate(x,y);g.scale(scale,scale);
    path(g,'M-5 0 Q0 -28 -8 -51 Q-13 -73 -7 -105 Q-9 -117 -5 -128 Q-2 -108 -3 -94 Q-5 -77 -2 -63 Q5 -45 4 -32 L5 0Z',dark);
    const branches=[[-4,-103,-24,-121],[-5,-92,22,-110],[-7,-77,-37,-96],[-6,-65,35,-85],[-2,-44,-44,-68],[-2,-53,43,-70],[-3,-109,3,-125]];
    for(const [ax,ay,bx,by] of branches) {
      g.strokeStyle=dark;g.lineWidth=2.5;g.beginPath();g.moveTo(ax,ay);g.quadraticCurveTo(bx*.76,ay+2,bx,by);g.stroke();
      for(let j=0;j<5;j++){
        const cx=bx+(rnd()-.5)*23,cy=by+(rnd()-.5)*9,nw=9+rnd()*13;
        g.beginPath();g.moveTo(cx-nw,cy+2);
        for(let k=0;k<=13;k++){const t=k/13;g.lineTo(cx-nw+2*nw*t,cy-Math.sin(t*Math.PI)*(3+rnd()*6)-rnd()*3);}
        for(let k=10;k>=0;k--)g.lineTo(cx-nw+2*nw*k/10,cy+1+rnd()*3);
        g.closePath();g.fillStyle=dark;g.fill();
        if(j===0){for(let k=0;k<9;k++)line(g,[[cx-nw+rnd()*nw*2,cy-2-rnd()*2],[cx-nw+rnd()*nw*2,cy-3-rnd()*3]],light,.65);}
      }
    }
    g.restore();
  }
  function roof(g) {
    path(g,'M-25 31 Q-6 30 15 18 L66 0 Q95 4 115 -2 Q141 14 169 22 Q185 25 199 17 L193 25 Q172 37 139 35 L44 39 Q15 42 -23 41Z','#172b2b','#718177',1.7);
    path(g,'M-27 37 Q5 40 37 34 L128 30 Q165 34 198 20 L194 26 Q169 42 135 40 L39 45 Q4 50 -23 47Z','#4b5b50','#182e2c',1.4);
    path(g,'M-22 47 Q11 50 42 44 L136 40 Q170 41 194 28 L191 33 Q164 48 135 46 L43 51 Q4 55 -22 52Z','#8a8670','#13292a',1);
    for(let i=-10;i<133;i+=5) {
      const t=(i+15)/150;
      const top=clamp(20-22*t,0,26), bottom=40-7*t;
      const xx=clamp(i+22,-3,116);
      g.beginPath();g.moveTo(xx,top);g.quadraticCurveTo(i+10,top+12,i,bottom);g.strokeStyle='#54665e';g.lineWidth=1.5;g.stroke();
    }
    for(let i=134;i<191;i+=5)line(g,[[110,-1],[i-8,21],[i,32-(i-138)*.16]],'#55665c',1.15);
    path(g,'M-27 36 Q-5 36 16 23 Q44 7 70 0 Q93 3 114 -4 Q139 13 166 19 Q185 24 199 15',null,'#abb09a',2);
    for(let i=-14;i<190;i+=6) ellipse(g,i,47-4*clamp(i/130,0,1)-Math.max(0,i-148)*.28,2.3,1.5,'#233936');
  }
  function house(g) {
    g.save();g.translate(0,125);
    path(g,'M-10 119 L131 115 165 103 163 123 135 135 -10 138Z','#293a36','#121e1e',2);
    path(g,'M-8 52 L137 45 164 34 163 108 134 120 -6 123Z','#584b3b','#27332c',2);
    path(g,'M-7 57 L120 52 118 108 -6 113Z','#b29b72');
    path(g,'M129 53 L157 40 157 104 129 115Z','#5c5b47');
    for(const wx of [5,36,67,98]){
      path(g,'M'+wx+' 62l24 -1v39l-24 2Z','#c9aa6d','#423e33',2.5);
      for(let k=1;k<5;k++)line(g,[[wx+k*4.9,62],[wx+k*4.9,100]],'#66563b',1.2);
      for(let k=1;k<6;k++)line(g,[[wx,62+k*6.4],[wx+24,61+k*6.4]],'#66563b',1.2);
    }
    for(const x of [-1,31,62,93,123,161])path(g,'M'+x+' 51l5 -1v65l-5 3Z','#4b3d30','#2a3029',1);
    line(g,[[0,115],[127,110],[162,99]],'#9e8d6c',3.5);
    g.save();g.translate(-4,-2);roof(g);g.restore();
    path(g,'M22 48 L82 45 82 62 22 65Z','#282e29','#a18a61',1.7);
    g.save();g.translate(52,57);g.transform(1,-.04,0,1,0,0);g.font='bold 11px serif';g.textAlign='center';g.fillStyle='#e5ca96';g.fillText('本 草 堂',0,3);g.restore();
    for(const [x,y] of [[100,48],[153,36]]) {
      line(g,[[x,y],[x,y+12]],'#b7a487',1);glow(g,x,y+19,21,'rgba(233,156,60,.35)');
      path(g,'M'+(x-4)+' '+(y+11)+'q4 -3 8 0l3 8 -2 8q-5 3 -10 0l-2 -7Z','#e8b760','#5e4b33',1);
      line(g,[[x,y+12],[x,y+26]],'#a37442',.8);
      line(g,[[x-5,y+11],[x+5,y+11]],'#413d31',2);line(g,[[x-4,y+27],[x+4,y+27]],'#544231',2);
      line(g,[[x,y+29],[x,y+34]],'#bc6043',1.7);
    }
    for(const [x,y,s] of [[9,123,.8],[133,121,.65],[146,117,.72]]) {
      g.save();g.translate(x,y);g.scale(s,s);
      path(g,'M-8 -18q8 -3 16 0l-2 4q11 12 0 18q-7 3 -14 -2q-7 -7 2 -16Z','#504332','#9a876a',1.3);
      line(g,[[-9,-18],[8,-18]],'#332e27',2);g.restore();
    }
    g.restore();
  }
  function buildScenery() {
    const c=document.createElement('canvas');c.width=1350;c.height=525;
    const g=c.getContext('2d');g.scale(1.5,1.5);g.lineJoin='round';g.lineCap='round';
    const r=localRandom(18210313),sky=g.createLinearGradient(0,0,0,239);
    sky.addColorStop(0,'#1e3437');sky.addColorStop(.47,'#52685f');sky.addColorStop(.87,'#a7ae91');sky.addColorStop(1,'#b0b296');
    g.fillStyle=sky;g.fillRect(0,0,W,H);
    for(let i=0;i<1500;i++){ellipse(g,r()*W,r()*200,.25+r()*.7,.2+r()*.4,'rgba(213,219,190,'+(r()*.17)+')');}
    glow(g,613,63,72,'rgba(224,212,157,.24)');
    ellipse(g,613,63,26,26,'#d9d3af');
    g.save();g.beginPath();g.arc(613,63,25,0,TAU);g.clip();
    for(let i=0;i<125;i++){ellipse(g,586+r()*55,35+r()*55,1+r()*5,.5+r()*1.7,'rgba(102,120,106,.085)');}g.restore();
    const layers=[
      {p:[[0,113],[86,89],[147,96],[209,54],[265,73],[303,55],[341,84],[405,57],[459,94],[537,60],[600,83],[688,51],[750,77],[798,66],[871,92],[900,83]],col:'#788c7e',shade:'#617b70',base:176},
      {p:[[0,106],[52,94],[110,117],[167,78],[220,100],[259,136],[317,113],[378,146],[456,100],[479,113],[549,71],[575,60],[608,99],[646,117],[706,86],[752,114],[824,69],[868,97],[900,88]],col:'#5b746b',shade:'#415e58',base:190},
      {p:[[0,129],[47,97],[80,120],[138,146],[188,124],[242,150],[305,119],[367,140],[407,151],[449,126],[488,117],[533,144],[626,163],[708,133],[782,104],[825,119],[867,102],[900,119]],col:'#425e57',shade:'#304e49',base:196}
    ];
    for(const l of layers) {
      const pp=[];
      for(let i=0;i<l.p.length-1;i++){
        const [ax,ay]=l.p[i],[bx,by]=l.p[i+1],n=Math.ceil((bx-ax)/6);
        for(let k=0;k<n;k++){const t=k/n;pp.push([ax+t*(bx-ax),ay+(by-ay)*t+Math.sin(t*Math.PI)*(r()-.47)*6]);}
      }
      pp.push(l.p[l.p.length-1]);g.beginPath();g.moveTo(0,l.base);for(const [x,y] of pp)g.lineTo(x,y);g.lineTo(W,l.base);g.closePath();g.fillStyle=l.col;g.fill();
      g.save();g.clip();
      for(let i=0;i<pp.length;i+=2){
        const [x,y]=pp[i],length=5+r()*40;
        path(g,'M'+x+' '+y+'q-3 9 -9 14l-'+(length*.35)+' '+(length*.75),null,l.shade,.5+r()*2.5);
        if(i%6===0) path(g,'M'+x+' '+(y+1)+'l-8 19 -15 16 16 -10 12 -22Z',l.shade);
      }g.restore();
    }
    const haze=g.createLinearGradient(0,123,0,209);haze.addColorStop(0,'rgba(159,177,153,0)');haze.addColorStop(.6,'rgba(168,181,151,.56)');haze.addColorStop(1,'rgba(91,115,90,.22)');g.fillStyle=haze;g.fillRect(0,123,W,86);
    for(let i=0;i<55;i++){
      const x=r()*W,y=93+r()*80;
      ellipse(g,x,y,14+r()*63,.4+r()*1.7,'rgba(213,222,192,'+(.02+r()*.1)+')');
    }
    for(let i=0;i<115;i++){const x=i*8+r()*6;const y=180+Math.sin(x*.012)*5;const h=4+r()*12;path(g,'M'+(x-h*.25)+' '+y+'l'+(h*.23)+' -'+h+'l'+(h*.27)+' '+h+'Z','#516e60');}
    for(const [x,y,k] of [[17,194,.98],[53,194,.55],[874,201,.78],[829,196,.35],[889,201,1.05],[665,187,.27],[690,188,.22]])pine(g,x,y,k,r,'#324e44','#748974');
    const ground=g.createLinearGradient(0,179,0,H);ground.addColorStop(0,'#73866d');ground.addColorStop(.4,'#6b7b62');ground.addColorStop(1,'#394e43');
    g.fillStyle=ground;g.beginPath();g.moveTo(0,181);g.bezierCurveTo(152,188,273,167,393,182);g.bezierCurveTo(564,192,687,169,900,183);g.lineTo(900,H);g.lineTo(0,H);g.fill();
    path(g,'M0 304 Q213 255 401 235 Q631 195 900 189 L900 231 Q638 228 478 267 Q261 323 220 350 L0 350Z','#8b8e70');
    path(g,'M0 316 Q237 253 401 240 Q647 199 900 194',null,'#a6a186',1.6);
    path(g,'M0 330 Q235 276 490 249 Q716 218 900 212',null,'rgba(164,163,136,.65)',2);
    for(let i=0;i<940;i++){
      const x=r()*W,y=183+r()*170,w=.6+r()*(1+(y-180)*.06);
      if(i%4===0){line(g,[[x,y],[x-r()*3,y-r()*3],[x+w*.3,y-1]],'rgba(47,67,51,.4)',.75);}
      else line(g,[[x,y],[x+w,y-r()*1.6]],i%3?'rgba(38,58,43,.13)':'rgba(201,199,156,.24)',.7+r()*.8);
    }
    for(const [x,y,k] of [[185,223,.48],[16,192,.65],[859,218,.6]])pine(g,x,y,k,r,'#304b3f','#82927b');
    house(g);
    // The split-rail fence recedes into the mist at the meadow's edge.
    for(let i=0;i<15;i++){const x=477+i*23,y=185+Math.sin(i*.7)*2;line(g,[[x,y],[x+1,y-10]],'#505d46',2.5);if(i<14)line(g,[[x,y-6],[x+24,y-5]],'#647259',1.7);}
    for(let i=0;i<28;i++) {
      const x=r()*W,y=322+r()*35,sz=.5+r()*1.2;
      for(let j=0;j<4;j++)path(g,'M'+x+' '+y+'q'+(r()*8-5)+' -5 '+(r()*15-7)+' -'+(r()*9*sz+2),null,'rgba(37,59,43,.8)',1);
    }
    pine(g,918,330,1.18,r,'#263b32','#40574a');
    path(g,'M0 318q47 -1 99 32H0Z','#334639');path(g,'M827 350q43 -26 73 -28v28Z','#304739');
    for(let i=0;i<4100;i++){const x=r()*W,y=r()*H;g.fillStyle=i%2?'rgba(27,34,26,.04)':'rgba(230,219,172,.045)';g.fillRect(x,y,.45+r()*1.8,.5+r()*.7);}
    return c;
  }
  const coat={gunner:'#497e7b',marksman:'#687f76',cannon:'#9b6c40',hunter:'#9d7950',guard:'#627c93',swordsman:'#43816f',healer:'#a39874',exorcist:'#96604f'};
  const closeTypes=['guard','swordsman'];
  function cell(slot){
    const row=Math.floor(slot/3),col=slot%3;return {x:202+col*80+row*15,y:210+row*48-col*3};
  }
  // Where a soldier is seen: on the way, while sleepwalkers change places or walk home (`stroll` below).
  function stand(u){
    const c=cell(u.slot),w=S.battle?.stroll,from=w?.from[u.uid],q=w?clamp(w.age,0,1):1;if(from===undefined||q>=1||S.phase!=='combat')return c;
    const f=cell(from),k=q*q*(3-2*q);return {x:f.x+(c.x-f.x)*k,y:f.y+(c.y-f.y)*k};
  }
  // Render-only: where each soldier's weapon tip was last drawn, so shots and flashes leave the barrel.
  const tips=new Map();
  // A soldier's body language from the simulation's own clocks: _fire jumps to .32 on each attack and
  // runs down; the reload clock tells how close the next attack is, for the wind-up.
  // Render-only count of each soldier's blows: a new blow is when the _fire clock jumps back up.
  const blows=new Map();
  function blowOf(u){
    const b=blows.get(u.uid)||{n:0,fire:0},fire=u._fire||0;
    if(fire>b.fire+.05)b.n++;
    b.fire=fire;blows.set(u.uid,b);return b.n;
  }
  // Claw and weapon trails of the enemy: the last tenth of a second of each point, drawn as a fading ribbon.
  const trails=new Map(),TRAIL=.12;
  // Soldiers' blades: one brush stroke per blow, a long lens for a stab and a crescent for a swing.
  const BLADE={guard:'#bcd8f2',swordsman:'#a9f0d3',exorcist:'#ffd488'},cuts=new Map(),CUT=.2;
  function drawCuts(g,t){
    if(cuts.size>24)cuts.clear();
    for(const c of cuts.values()){
      const q=(t-c.t)/CUT;if(!(q>=0&&q<1))continue;
      const a=Math.atan2(c.y-c.cy,c.x-c.cx),R=Math.hypot(c.x-c.cx,c.y-c.cy),o=(1-q*q)*hush(c.x,c.y),k=c.k;
      g.save();g.translate(c.cx,c.cy);g.rotate(a);
      if(c.stab){
        const tip=R+(8+12*q)*k,tail=R-(62-34*q)*k,mid=tail+(tip-tail)*.68;
        for(const [h,alpha,tone] of [[8,.38,c.color],[3.2,.95,'#fffdf2']]){
          g.globalAlpha=alpha*o;g.fillStyle=tone;g.beginPath();g.moveTo(tail,0);g.quadraticCurveTo(mid,-h*k*(1-q*.6),tip,0);g.quadraticCurveTo(mid,h*k*(1-q*.6),tail,0);g.fill();
        }
        g.globalAlpha=.55*o;for(const s of [-1,1])line(g,[[R-(30-20*q)*k,s*(8+3*q)*k],[R-(4-22*q)*k,s*(9+5*q)*k]],c.color,1.3*k);
      }else{
        const r=R+5*k;g.rotate(-.62+.42*q);
        for(const [back,alpha,tone] of [[.95,.34,c.color],[.42,.72,c.color],[.16,1,'#fffdf2']]){
          const w=1.02-.25*q,cx=r*(Math.cos(w)+back),cy=r*Math.sin(w),big=Math.hypot(cx,cy),phi=Math.atan2(cy,cx);
          g.globalAlpha=alpha*o;g.fillStyle=tone;g.beginPath();g.arc(0,0,r,-w,w);g.arc(-r*back,0,big,phi,-phi,true);g.closePath();g.fill();
        }
      }
      g.restore();
    }
  }
  function trace(who,x,y,t,live){
    let list=trails.get(who);
    if(!list){if(!live)return;list=[];trails.set(who,list);}
    if(live)list.push({x,y,t});
    while(list.length&&(t-list[0].t>TRAIL||t<list[0].t))list.shift();
    if(!list.length)trails.delete(who);
  }
  function drawTrails(g,t,tint){
    g.save();g.lineCap='round';
    for(const [who,list] of trails){
      while(list.length&&t-list[0].t>TRAIL)list.shift();
      if(list.length<2){if(!list.length)trails.delete(who);continue;}
      let length=0;for(let i=1;i<list.length;i++)length+=Math.hypot(list[i].x-list[i-1].x,list[i].y-list[i-1].y);
      if(length<9)continue;
      const n=list.length,fresh=1-(t-list[n-1].t)/TRAIL;
      // One ribbon, nothing at the tail and widest at the blade, so a cut reads as a sweep and not as a rod.
      for(const [thick,alpha,tone] of [[6.5,.34,tint],[2.6,.85,'#fffdf0']]){
        const left=[],right=[];
        for(let i=0;i<n;i++){
          const a=list[Math.max(0,i-1)],b=list[Math.min(n-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,m=Math.hypot(dx,dy)||1,w=thick*lens.k*.5*Math.sin(Math.PI*(.06+.8*i/(n-1)));
          left.push([list[i].x-dy/m*w,list[i].y+dx/m*w]);right.unshift([list[i].x+dy/m*w,list[i].y-dx/m*w]);
        }
        g.globalAlpha=alpha*clamp(fresh*1.4,0,1);g.fillStyle=tone;g.beginPath();
        [...left,...right].forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();
      }
    }
    g.restore();
  }
  // Every joint of a figure follows its pose on a spring, so nothing starts or stops dead: the trunk is heavy, the weapon arm is
  // quick and runs a little past its mark, the head comes last. Render-only memory, keyed by the unit or foe object itself.
  const JOINTS={lean:[27,.68],shiftX:[31,.72],shiftY:[31,.8],reach:[40,.58],thrust:[46,.62],stance:[25,.85],push:[34,.6]},limbs=new WeakMap();
  function follow(owner,pose,t,push=0){
    let m=limbs.get(owner);
    const goal={lean:pose.lean||0,shiftX:pose.shift?.[0]||0,shiftY:pose.shift?.[1]||0,reach:pose.reach||0,thrust:pose.thrust||0,stance:pose.stance||0,push};
    if(!m||t<m.t||t-m.t>.5){m={t,at:{...goal},v:{},drag:0};for(const k in goal)m.v[k]=0;limbs.set(owner,m);}
    let left=Math.min(.1,t-m.t);m.t=t;
    while(left>1e-4){
      const h=Math.min(left,.012);left-=h;
      for(const k in goal){const [w,z]=JOINTS[k];m.v[k]+=((goal[k]-m.at[k])*w*w-2*z*w*m.v[k])*h;m.at[k]+=m.v[k]*h;}
      const haul=clamp(-(m.v.lean*.02+(m.v.shiftX+m.v.push)*.00055),-.13,.13);m.drag+=(haul-m.drag)*Math.min(1,h*17);
    }
    pose.lean=m.at.lean;pose.shift=[m.at.shiftX,m.at.shiftY];pose.reach=m.at.reach;pose.thrust=m.at.thrust;pose.stance=m.at.stance;pose.drag=m.drag;pose.push=m.at.push;
    return pose;
  }
  // Now and then a soldier with nothing to do shifts his weight or lets the weapon sink, each in his own time.
  function idle(n,t){
    const every=7+n%5*1.3,q=((t+n*2.7)%every)/1.9,k=q<1?Math.sin(Math.PI*q)**2:0,sway=Math.sin(t*.83+n*1.9);
    return {k,sway,side:Math.floor((t+n*2.7)/every)%2};
  }
  const tag=u=>[...String(u.uid??u.id??0)].reduce((n,c)=>(n*31+c.charCodeAt(0))%9973,7);
  function heroPose(u,t){
    const f=clamp((u._fire||0)/.32,0,1),kick=f*f,ready=clamp((1-(u._cd||0)/(u._reload||1)-.62)/.38,0,1),w=ready*(1-f);
    const n=tag(u),rest=idle(n,t),calmly=CombatFX.calm()?0:S.phase==='combat'?.35:1;
    const pose={face:1,breath:.018*Math.sin(t*2.1+n),lean:0,shift:[0,0],reach:0,thrust:0,wave:t*.62+n*.137};
    if(u.type==='gunner'||u.type==='marksman'||u.type==='hunter'){
      pose.lean=-.1*kick+.02*w;pose.shift=[-6*kick,-1*kick];pose.thrust=-8*kick;pose.reach=-.13*kick;
    }else if(u.type==='cannon'){
      pose.thrust=-12*kick;pose.reach=-.05*kick;pose.lean=-.05*kick;pose.shift=[-2*kick,0];
    }else if(closeTypes.includes(u.type)||u.type==='exorcist'){
      // Close fighters take turns between a thrust and a swing, counted from their own blows.
      // Each winds up as the next blow comes due, steps into it on a lunge, then recovers.
      const thrust=blowOf(u)%2===1;
      pose.stance=Math.max(f,.45*w);
      if(u.type==='guard'){
        if(thrust){pose.thrust=-10*w+30*f;pose.lean=-.05*w+.16*f;pose.shift=[-3*w+14*f,2*pose.stance];}
        else{pose.reach=-.32*w+.34*f;pose.thrust=8*f;pose.lean=-.1*w+.2*f;pose.shift=[-2*w+10*f,2*pose.stance];}
      }else if(u.type==='swordsman'){
        if(thrust){pose.reach=.3*w+.36*f;pose.thrust=-10*w+26*f;pose.lean=-.04*w+.18*f;pose.shift=[-3*w+16*f,2*pose.stance];}
        else{pose.reach=-.9*w+.62*f;pose.thrust=8*f;pose.lean=-.08*w+.16*f;pose.shift=[-2*w+12*f,2*pose.stance];}
      }else{
        if(thrust){pose.thrust=-10*w+28*f;pose.reach=.04*f;pose.lean=-.04*w+.15*f;pose.shift=[-3*w+12*f,2*pose.stance];}
        else{pose.reach=-.75*w+.5*f;pose.thrust=8*f;pose.lean=-.07*w+.14*f;pose.shift=[-2*w+10*f,2*pose.stance];}
      }
    }else if(u.type==='healer'){
      pose.reach=-.22*f-.06*w;pose.thrust=5*f;pose.lean=.04*f;
    }
    pose.lean+=calmly*(.011*rest.sway+(rest.side?.045:-.03)*rest.k);pose.shift[0]+=calmly*(1.1*rest.sway+(rest.side?2.4:-1.6)*rest.k);
    pose.reach+=calmly*(1-f)*(rest.side?.12:-.06)*rest.k;
    return follow(u,pose,t,-9*CombatFX.hurtOf(u)**2);
  }
  // Bars under the feet: a dark cradle, the value, and a lit upper edge.
  function meter(g,x,y,w,h,v,color,edge='rgba(255,255,255,.28)'){
    g.fillStyle='rgba(9,15,14,.82)';g.fillRect(x-1,y-1,w+2,h+2);
    v=clamp(v,0,1);if(!(v>0))return;
    g.fillStyle=color;g.fillRect(x,y,w*v,h);
    g.fillStyle=edge;g.fillRect(x,y,w*v,h*.36);
  }
  // Rank stars over a soldier's head, outlined so they read against sky, straw and snow alike.
  function rank(g,x,y,r){
    g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.46:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}g.closePath();
    g.lineJoin='round';g.lineWidth=2.2;g.strokeStyle='#2a1608';g.stroke();g.fillStyle='#ffd95e';g.fill();
  }
  // What holds a soldier caught by a great foe's art: ice, a coffin, a spell from above, or a ringing head. The ring overhead runs out with it.
  function snare(g,u,t){
    const how=u._bondage,left=clamp(u._bound,0,1),y=-34,bright=CombatFX.thrifty()?()=>{}:(r,color,a)=>NightScene.glow(g,0,y,r,color,a);
    // Drawn fresh every frame, so it stays out of the store of brush paths.
    const strand=(x0,y0,cx,cy,x1,y1,color,w)=>{g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(cx,cy,x1,y1);g.stroke();};
    g.save();g.globalAlpha=Math.min(1,.35+left);g.lineJoin='round';g.lineCap='round';
    if(how==='ice'){
      bright(46,'#9fe4ff',.4);
      path(g,'M-20 3L-25 -22L-15 -52L-3 -69L11 -57L22 -30L19 3Z','rgba(142,212,238,.5)','rgba(232,250,255,.95)',1.8);
      path(g,'M-15 -52L-7 -26L-20 3M11 -57L4 -30L19 3M-7 -26L4 -30',null,'rgba(238,252,255,.75)',1.3);
      path(g,'M-13 -46L-7 -56L-3 -36L-9 -26Z','rgba(255,255,255,.6)');
    }else if(how==='coffin'){
      path(g,'M-15 5L-21 -34L-10 -62L10 -62L21 -34L15 5Z','rgba(33,20,16,.72)','#a98254',2.4);
      path(g,'M-19 -22L18 -31M-17 -9L17 -17M-20 -36L18 -46',null,'#d9c79c',2.6);
      path(g,'M0 -62V5',null,'rgba(20,11,9,.9)',1.6);
      for(let i=0;i<3;i++){const x=(i-1)*12;strand(x,-62,x+4*Math.sin(t*2+i),-71,x+6*Math.sin(t*1.7+i),-79,'#efe7d2',2.4);}
    }else if(how==='thread'||how==='rope'){
      const rope=how==='rope';if(!rope)bright(44,'#ff3f52',.5);
      for(let i=0;i<4;i++){const y0=-14-i*13;strand(-17,y0,0,y0+(i%2?9:-7)+1.5*Math.sin(t*5+i),17,y0-3,rope?'#5a4023':'rgba(120,10,26,.9)',rope?5.4:4);strand(-17,y0,0,y0+(i%2?9:-7)+1.5*Math.sin(t*5+i),17,y0-3,rope?'#d9b77e':'#ff5a68',rope?2.4:1.8);}
    }else if(how==='root'){
      for(let i=0;i<5;i++){const x=-18+i*9,s=i%2?1:-1;strand(x,4,x+s*15,-22,x*.3+s*3,-46-i%2*9,'#2f2413',5.4);strand(x,4,x+s*15,-22,x*.3+s*3,-46-i%2*9,'#8d9c58',2.4);}
    }else if(how==='sleep'){
      bright(38,'#93abff',.4);
      for(let i=0;i<3;i++){const q=(t*.55+i/3)%1;g.globalAlpha=Math.min(1,.35+left)*Math.sin(Math.PI*q);ellipse(g,9+q*15,-60-q*26,2+3.4*q,2+3.4*q,'rgba(214,224,255,.85)');}
    }else if(how==='thrall'){
      bright(40,'#d77cc0',.45);
      for(const [x,h] of [[-13,-30],[0,-52],[13,-30]])strand(x,h,x+5*Math.sin(t*3+x),-84,x*.35,-128,'rgba(232,150,212,.85)',1.5);
      ellipse(g,-3,-50,1.9,1.5,'#ff9be6');ellipse(g,4,-50,1.9,1.5,'#ff9be6');
    }else for(let i=0;i<3;i++){
      const a=t*5+i*TAU/3;g.save();g.translate(Math.cos(a)*15,-70+Math.sin(a)*4);path(g,'M0 -5.5L1.6 -1.8L5.5 -1.5L2.5 1.1L3.5 5L0 2.9L-3.5 5L-2.5 1.1L-5.5 -1.5L-1.6 -1.8Z','#ffe08a','#5b3a12',.8);g.restore();
    }
    g.restore();
  }
  const girth=u=>(.92+Math.floor(u.slot/3)*.055+Math.min(2,(u.star||1)-1)*.095)*lens.k;
  // Over a fight rank is told without a word: a taller figure and the light at his feet, pale, blue, gold.
  const AURA=['#c3ccb8','#62c4ff','#ffd04f'];
  function heroArt(g,u,p,t) {
    const star=u.star||1,tall=lens.tall;
    const fired=(u._fire||0)>.08,stunned=u.hp<=0,fight=S.phase==='combat';
    const scale=girth(u);
    g.save();g.translate(p.x,p.y);g.scale(scale,scale);
    ellipse(g,0,1,21,5*lens.flat,'rgba(10,18,15,.42)');
    if(stunned){g.globalAlpha=.5;g.rotate(-.79);g.translate(-2,3);}
    // Night dose: a warm ring under a dosed soldier, a broken red ring under one who went without.
    // On a tall phone the fed ring is only said once, at the start; the hungry one stays, because it is a warning.
    const dose=fight&&typeof Dosing!=='undefined'?Dosing.state(u):'',said=tall&&dose==='fed'?clamp((3.4-(S.battle?.elapsed||0))/.9,0,1):1;
    if((dose==='fed'||dose==='hungry')&&said>0){
      g.save();g.globalAlpha*=said;g.strokeStyle=dose==='fed'?'rgba(150,226,140,.85)':'rgba(224,92,78,.95)';g.lineWidth=tall?1.7:2.2;
      if(dose==='fed'&&!CombatFX.thrifty())NightScene.glow(g,0,0,30,'#8fdc7c',.3+.07*Math.sin(t*2.6+u.slot),30*.42*lens.flat*.8);
      if(dose==='hungry')g.setLineDash([3,3]);
      g.beginPath();g.ellipse(0,1,23,5.8*lens.flat,0,0,TAU);g.stroke();g.restore();
      if(dose==='hungry'&&!stunned)g.globalAlpha=.8;
    }
    if(tall&&fight&&!stunned){
      const n=Math.min(3,star)-1,ry=5.8*lens.flat;
      if(n&&!CombatFX.thrifty())NightScene.glow(g,0,1,23+3*n,AURA[n],.26+.1*n,ry*1.4);
      g.strokeStyle=AURA[n];g.lineWidth=1.1+.3*n;const was=g.globalAlpha;g.globalAlpha*=n?.72:.45;g.beginPath();g.ellipse(0,1,20+n*1.5,ry*(.86+.07*n),0,0,TAU);g.stroke();g.globalAlpha=was;
    }else if(star>=2||u.rxShield>0||u.skillShield>0){
      g.strokeStyle=u.skillShield>0?'#9edfd2':u.rxShield>0?'#b9e8bd':'#ccb464';g.lineWidth=1.45;g.beginPath();g.ellipse(0,0,18+star,4.6*lens.flat,0,0,TAU);g.stroke();
    }
    if(!stunned&&u._skillGlow>0&&!CombatFX.thrifty()){
      const k=clamp(u._skillGlow/.8,0,1);
      NightScene.glow(g,0,-30,52,'#ffe39a',.75*k);NightScene.glow(g,0,0,46,'#8ef0d2',.55*k,16*lens.flat*.7);
    }
    // Blades step into the cut, guns kick back, and a struck soldier is knocked toward the wall.
    // The soles stay where they are; only the body breathes, sways and gives way.
    const pain=stunned?0:CombatFX.hurtOf(u),pose=stunned?null:heroPose(u,t),knock=pose?.push*.4||0;
    if(pose)pose.lean+=pose.push*.013;
    g.translate(knock,0);
    const painted=CombatSprites.draw(g,u.type,76,0,pose);
    if(painted&&pose){const tip=CombatSprites.weaponTip();if(tip){
      const at={x:p.x+scale*(knock+tip[0]),y:p.y+scale*tip[1]};tips.set(u.uid,at);
      if(fight&&BLADE[u.type]){
        // The blow lands the moment _fire jumps, so the stroke is painted from where the point then is.
        const n=blowOf(u),c=cuts.get(u.uid);
        if(!c||c.n!==n)cuts.set(u.uid,{n,t:c?t:-9,x:at.x,y:at.y,cx:p.x-3*scale,cy:p.y-31*scale,k:scale,stab:n%2===1,color:BLADE[u.type]});
      }
    }}
    if(!painted)heroInk(g,u,star,fired);
    if(painted&&pain>0&&!CombatFX.thrifty())glare(g,u.type,pain*.6,0,pose);
    const crown=painted?-CombatSprites.top-3:-64;
    // Rank is told in camp and on the cards below. Over a fight it was twenty-seven gold stars competing with the blades.
    if(star>=2&&painted&&tall){if(!fight)for(let i=0;i<star;i++)rank(g,(i-(star-1)/2)*8.6,crown+7,4.1);}
    else if(star===3){g.fillStyle='#f0ce71';for(let i=0;i<3;i++)ellipse(g,-7+i*7,crown,1.7,1.7,'#f0ce71');}
    if(!stunned){
      const stats=Roster.stats(u),tech=fight&&Roster.skills?.[u.type],life=u.hp/stats.hp,charge=tech?energyOf(u,tech)/tech.cost:0;
      if(tall){
        const y=7*lens.flat*.78;
        // Only the wounded show a bar; spirit is on the cards.
        if(life<.995)meter(g,-14,y,28,3.4,life,life<.32?'#e0644a':life<.6?'#e3b85c':'#8fd07f');
        const guard=(u.rxShield||0)+(u.skillShield||0);if(guard>0){g.fillStyle='rgba(168,222,255,.9)';g.fillRect(-14,y-2.6,28*clamp(guard/(stats.hp*.5),.12,1),1.8);}
      }else{
        g.fillStyle='rgba(18,34,31,.68)';g.fillRect(-11,5,22,2.5);
        g.fillStyle=life<.32?'#cb765a':'#a4ce9b';g.fillRect(-11,5,22*clamp(life,0,1),2.5);
        if(tech){
          g.fillStyle='#294139';g.fillRect(-11,11,22,2.3);
          g.fillStyle=u._skillGlow>0?'#f1d691':'#7ed2bd';g.fillRect(-11,11,22*charge,2.3);
        }
        if(fight&&!closeTypes.includes(u.type)&&(u._cd||0)>.12){
          g.fillStyle='rgba(45,44,32,.62)';g.fillRect(-11,8.2,22,1.7);g.fillStyle='#d4bc82';
          g.fillRect(-11,8.2,22*clamp(1-u._cd/(u._reload||stats.period),0,1),1.7);
        }
      }
    }
    g.restore();
  }
  function heroInk(g,u,star,fired){
    const ink='#192a26',gold=star>=2?'#f0d282':'#b7a079';
    path(g,'M-9 -18 L-9 -4 -13 -1Q-12 1 -5 0L-2 -13 1 -14 5 -3 3 0 12 0 10 -4 10 -18Z','#353c32',ink,1.6);
    path(g,'M-9 -39Q-2 -43 6 -38L11 -27 9 -23 14 -12Q8 -7 3 -11L-1 -17 -4 -9Q-10 -8 -15 -12L-10 -25Z',coat[u.type]||'#687d67',ink,1.7);
    path(g,'M-6 -38l5 6 4 -7 3 1 -6 12 -8 -10Z','#d1c39b',ink,.65);
    path(g,'M-9 -26q7 2 17 -1l2 4q-12 3 -20 0Z','#493d2f',ink,.8);
    line(g,[[-5,-24],[-9,-12]],'#c4b384',1.1);
    path(g,'M-5 -41q-3 -5 -1 -9q3 -6 9 -4q5 1 5 6l3 3 -3 1 -1 4 -4 1 -1 3Z','#c6a87c',ink,1.15);
    ellipse(g,5.2,-46,1.05,.8,'#312e25');
    if(u.type==='healer') {
      path(g,'M-7 -49q-1 -7 2 -9l7 1 4 7 -7 1Z','#d9c69f',ink,1.15);
      path(g,'M-10 -39l-5 16 -8 -2 3 -13Z','#877455',ink,1.4);
      path(g,'M8 -34l4 8 8 -2 1 3 -12 4 -7 -10Z','#cab98e',ink,1.2);
      path(g,'M16 -29h8l-1 4q5 7 -1 9q-4 2 -7 -1q-3 -5 2 -9Z','#a7773f',ink,1.1);
    } else {
      if(u.type==='guard'||u.type==='exorcist'){
        path(g,'M-10 -49q2 -10 9 -10q8 1 9 9l3 2 -6 1 -12 -1 -5 1Z','#47544d',ink,1.5);
        path(g,'M-1 -57q-3 -7 -7 -8q8 -1 11 6Z','#af5c43',ink,.65);
      }else{
        path(g,'M-14 -50q5 .8 8 -2l2 -7q4 -2 7 1l2 7 8 2q-11 4 -26 -.1Z','#35453b',ink,1.4);
        line(g,[[-6,-52],[5,-52]],gold,1.1);
        path(g,'M-1 -59q-1 -5 -4 -6q5 0 6 5','#ae6550',null);
      }
      if(['gunner','marksman','hunter'].includes(u.type)){
        const reach=u.type==='marksman'?39:u.type==='hunter'?22:32;
        const reload=clamp((u._cd||0)/(u._reload||1),0,1);
        const tilt=fired?-.055:Math.sin(Math.PI*reload)*.13;
        g.save();g.rotate(tilt);
        path(g,'M-12 -22l7 -1 5 -7 7 1 1 -1h'+reach+'v3H12l-8 2 -11 8 -5 0Z','#76553b',ink,1.4);
        line(g,[[1,-28],[reach+8,-30]],'#a8a995',2.4);
        line(g,[[reach+4,-30],[reach+8,-30]],'#413d32',2.8);
        path(g,'M-7 -36l4 2 4 5 5 -2 3 3 -9 5 -7 -7Z',coat[u.type],ink,1.1);
        line(g,[[7,-28],[13,-30]],'#d1b38a',2.7);
        g.restore();
      }else if(u.type==='guard'){
        path(g,'M-12 -34q9 -4 12 0l-2 13 -6 6 -6 -7Z','#776548',ink,1.6);
        path(g,'M-8 -32l0 12m-3 -8 6 -2',null,'#c4ad76',1.5);
        line(g,[[4,-29],[34,-46]],'#866c4e',3);
        path(g,'M29 -45l12 -6 -7 8Z','#d3c5a1',ink,.7);
        line(g,[[5,-32],[11,-34]],'#d0b088',2.8);
      }else if(u.type==='swordsman'||u.type==='exorcist'){
        path(g,'M3 -32l9 1 3 -4 3 2 -4 7 -13 -1Z',coat[u.type],ink,1.1);
        path(g,'M15 -34q11 -4 18 -16q1 10 -16 20Z',u.type==='exorcist'?'#d5b978':'#c4d2c0',ink,.95);
        line(g,[[10,-29],[19,-36]],gold,2.3);
        if(u.type==='exorcist'){path(g,'M-8 -35l5 -2 4 11 -4 4Z','#d7bd78',ink,.8);line(g,[[-5,-32],[-2,-27]],'#a04434',1);}
      }else if(u.type==='cannon'){
        line(g,[[-1,-24],[16,-17]],'#d3b17c',2.5);
        path(g,'M2 -6l4 -9 18 -4 13 -5 3 5 -14 8 -14 3Z','#59635a',ink,1.8);
        line(g,[[8,-14],[33,-22]],'#9a9e88',1.6);
        ellipse(g,12,-6,6,6,'#483f31');ellipse(g,12,-6,2.5,2.5,'#a58c63');line(g,[[30,-22],[32,-17]],'#3c463e',2);
      }
    }
  }
  const FOES=[
    {name:'어혈귀',rx:'당귀수산',trait:'응혈 갑피 · 높은 방어',key:'armor',color:'#aa604f',horn:1},
    {name:'허로귀',rx:'쌍화탕',trait:'허기 · 주변 주술귀를 강화',key:'aura',color:'#a68b68',horn:2},
    {name:'풍한귀',rx:'갈근탕',trait:'삭풍 · 빠른 이동',key:'fast',color:'#81a99b',horn:3},
    {name:'기허귀',rx:'보중익기탕',trait:'기력 흡수 · 재생',key:'regen',color:'#9b986e',horn:4},
    {name:'혈허귀',rx:'사물탕',trait:'혈막 · 방어막',key:'ward',color:'#a2768b',horn:5},
    {name:'담음귀',rx:'이진탕',trait:'담무 · 원거리 공격',key:'ranged',color:'#8a9e78',horn:6},
    {name:'습체귀',rx:'평위산',trait:'점액 · 분열',key:'split',color:'#86a573',horn:7},
    {name:'화열귀',rx:'황련해독탕',trait:'열화 · 약방 집중 돌격',key:'siege',color:'#c57f53',horn:8},
    {name:'불면귀',rx:'산조인탕',trait:'몽압 · 원거리 둔화',key:'slow',color:'#9a85ab',horn:9},
    {name:'한리귀',rx:'이중탕',trait:'한무 · 근접 냉기',key:'frost',color:'#88b1b0',horn:10},
    {name:'안개도롱귀',rx:'곽향정기산',trait:'안개 바늘 · 원거리 둔화',key:'slow',color:'#7d9e7c',horn:11},
    {name:'등잔도깨비',rx:'귀비탕',trait:'등불 행렬 · 주변 귀 강화',key:'aura',color:'#c39c59',horn:12},
    {name:'겹탈귀',rx:'반하사심탕',trait:'겹탈 가호 · 방어막',key:'ward',color:'#b27c63',horn:13},
    {name:'매듭귀',rx:'반하후박탕',trait:'갈대 매복 · 빠른 접근',key:'fast',color:'#85946f',horn:14},
    {name:'빈섬귀',rx:'삼령백출산',trait:'빈 곡식섬 · 재생',key:'regen',color:'#b6a166',horn:15},
    {name:'문턱귀',rx:'소건중탕',trait:'문짝 갑옷 · 높은 방어',key:'armor',color:'#ad8257',horn:16},
    {name:'깃발귀',rx:'육군자탕',trait:'출진 깃발 · 성벽 돌격',key:'siege',color:'#739f97',horn:17},
    {name:'월식귀',rx:'황련아교탕',trait:'반월 결계 · 방어막',key:'ward',color:'#9a8cb3',horn:18}
  ];
  const familiarKeys=new Set(FOES.map(f=>f.rx));
  for(const name of ArchivePlay.officialKeys)if(!familiarKeys.has(name))FOES.push(ArchivePlay.foe(name));
  const caseEmblems=[
    'M-20 -56L-4 -71 14 -56 5 -57 2 -54Z',
    'M13 -40h8l4 4v12l-4 3h-8l-4 -3v-12Z M14 -42v-3h6v3',
    'M3 -46q3 -9 12 -9l4 2q0 10 -9 15Z M9 -49l2 2 4 -4',
    'M-9 -55q-13 -11 -3 -13q8 -1 8 10q7 -16 13 -12q3 7 -6 12Z',
    'M8 -25q6 -5 8 -8l-3 -3h9l-3 4q9 6 8 16q-11 6 -21 0Z',
    'M5 -34l17 -5 4 25 -17 5Z M9 -31l7 -2 2 13 -7 2Z',
    'M8 -28l-3 -43 21 1 -6 6 7 6 -18 1 3 29Z',
    'M-11 -58q-7 -14 10 -20q-7 12 8 17q-9 10 -18 3Z'
  ];
  const BOSSES=[
    {name:'검은 상여',base:0,key:'summon',trait:'곡성 · 시귀 소환',color:'#c08164',horn:20},
    {name:'혈괴대장',base:4,key:'charge',trait:'혈갑 · 방어와 돌진',color:'#b95449',horn:21},
    {name:'한빙괴왕',base:2,key:'iceking',trait:'빙결 안개 · 아군 둔화',color:'#a1cbce',horn:22},
    {name:'구담귀모',base:6,key:'ooze',trait:'점액 장판 · 새끼귀 분열',color:'#a4b472',horn:23},
    {name:'신사괴질대귀',base:7,key:'plague',trait:'다단계 변이 · 열화와 한기',color:'#c88573',horn:24}
  ];
  function bossOf(w){if(w%10)return null;return BOSSES[[0,1,4,2,3][(Math.floor(w/10)-1)%5]];}
  // A second additive pass of the same sprite whitens only its painted pixels.
  function glare(g,key,strength,tilt=0,pose=null){
    const alpha=g.globalAlpha;
    g.globalCompositeOperation='lighter';g.globalAlpha=alpha*strength;
    // The light falls on the body only; what it conjures up shines by itself.
    if(pose?.act)pose.act.bare=true;CombatSprites.draw(g,key,76,tilt,pose);if(pose?.act)pose.act.bare=false;
    g.globalCompositeOperation='source-over';g.globalAlpha=alpha;
  }
  // Render-only gait memory: how fast each foe is moving on screen and when it last swung.
  // Never saved and never read by the simulation, so replays and seeded rolls are untouched.
  const gaits=new WeakMap();
  function stride(e,t){
    let m=gaits.get(e);
    if(!m){m={x:e.x,t,move:0,cool:e.cool||0,swing:-9};gaits.set(e,m);return m;}
    const dt=t-m.t;
    if(dt>0){
      const speed=Math.abs(e.x-m.x)/dt,goal=speed>4?1:0;
      m.move+=(goal-m.move)*Math.min(1,dt*8);
      if((e.cool||0)>m.cool+.3)m.swing=t;
      m.x=e.x;m.t=t;m.cool=e.cool||0;
    }else if(dt<0){m.t=t;m.x=e.x;}
    // One pace for every stretch of road a leg of this length can cover, so soles do not slide.
    m.phase=-e.x/((e.boss?24:e.elite?17:e.tiny?9.5:14.5)*lens.k)*Math.PI;
    // A foe standing to fight draws back while its next blow comes up.
    m.windup=(1-m.move)*clamp(1-(e.cool||0)/.6,0,1)*((e.cool||0)>0?1:0);
    const k=(t-m.swing)/.4;
    m.lunge=k>=0&&k<1?Math.sin(Math.PI*Math.min(1,k*1.6))*(1-k):0;
    return m;
  }
  // The one at work on its art this frame. What our side lands on it meanwhile is drawn smaller, so the movement can be read.
  let star=null;
  const hush=(x,y)=>star&&Math.hypot(x-star.x,y-star.y)<star.r?1-.5*star.shine:1;
  function foeArt(g,e,t,preview=false,ghost=null){
    if(e.fence){ArtsScene.fence(g,lens,e,t,ghost);return;}
    const h=e.horn||1,boss=!!e.boss,col=e.color||'#af6b57';
    const fall=ghost?clamp(1-ghost.life/ghost.max,0,1):0;
    const born=preview||ghost?1:clamp((e.age||0)/(boss?.5:lens.tall?.62:.26),0,1);
    const scale=(boss?1.56:e.grade===2?1.44:e.elite?1.24:e.tiny?.65:1)*(0.91+((e.y||230)-180)/420)*lens.k*(boss&&lens.tall?1.08:1);
    const drift=Math.sin(t*2+(e.id||0)*1.8),flutter=Math.sin(t*4.2+(e.id||0));
    const gait=preview||ghost?null:stride(e,t),ranked=Arts.mine(e),great=(boss||ranked)&&gait?DuelScene.pose(e):null,key=CombatSprites.enemyKey(e);if(great&&(boss||e.grade===2))DuelScene.tread(e,gait);
    // The trunk rolls once a pace, leans into the walk, and is thrown back by a blow.
    const jolt=clamp((e.hit||0)/.17,0,1),wade=gait?gait.move:0;
    let pose=gait?follow(e,{face:-1,step:gait.phase,move:wade,breath:.016*Math.sin(t*2.2+(e.id||0)),wave:t*(.7+.55*wade)+(e.id||0)*.29,
      lean:.07*wade+.028*wade*Math.sin(gait.phase*2)+.018*(1-wade)*drift+.42*gait.lunge-.18*gait.windup-(boss?.05:.17)*jolt+(great?.lean||0),stance:Math.max(gait.lunge,.5*gait.windup),
      shift:[-24*gait.lunge+7*gait.windup+(great?.x||0),-3*gait.lunge+3*gait.windup+(great?.y||0)]},t,(boss?4:9)*jolt*jolt):null;
    if((boss||ranked)&&typeof BossActs!=='undefined'&&BossActs.ready(key)){
      // It moves by its own joints; the push and the lean of a flat figure stay out of it.
      if(pose)pose.act={...DuelScene.act(e,gait),jolt};else if(ghost)pose=BossActs.fallen(e,fall);
    }
    const at=lens.gy(e.y+(great?DuelScene.leap(e):0)),shine=great&&!preview&&!ghost?DuelScene.limelight(e):0;if(shine>.2&&(!star||star.shine<shine))star={x:e.x,y:at-34*scale,r:58*scale,shine};
    g.save();g.translate(e.x,at-(great?.hop||0));g.scale(scale,scale);
    // Spirit fire marks the ones that decide the night.
    if((boss||e.elite)&&!preview&&!ghost&&!CombatFX.thrifty()){
      const beat=.5+.12*Math.sin(t*3.1+(e.id||0));
      const fire=boss?DuelScene.aura(e):ranked&&Arts.open(e)?'#ffd27a':ranked&&e.channel>0?ArtsScene.light(e):col;
      // At its art it stands against a light of its own, or a dark body would be lost on a dark field.
      if(shine>0)NightScene.glow(g,6,-40,(62+26*shine),fire,.62*shine,(56+20*shine));
     NightScene.glow(g,0,-34,boss?74:52,fire,beat*(boss?.62:.5));NightScene.glow(g,0,0,boss?52:38,fire,beat*.55,(boss?18:13)*lens.flat*.72);
    }
    if(ghost)g.globalAlpha=boss?clamp((1-fall)/.17,0,1):clamp((1-fall)/.34,0,1);
    else if(born<1)g.globalAlpha=born;
    ellipse(g,0,1,23+(boss?8:0),5.5*lens.flat,'rgba(10,17,15,.42)');
    g.lineJoin='round';g.lineCap='round';
    if(ghost){
      // Common foes are thrown onto their backs. A boss shudders in place and sinks into the ground.
      if(boss){
        // It stands a moment as if nothing had happened, goes down on its knees, and only then falls apart.
        const knees=clamp((fall-.12)/.3,0,1),end=clamp((fall-.55)/.25,0,1);
        g.translate(Math.sin(t*64)*2.8*(1-end)*(fall>.06?1:0),13*knees*knees+8*end);g.rotate(-.15*knees*knees-.2*end*end);g.scale(1+.05*knees+.24*end*end,(1-.2*knees*knees)*(1-.5*end*end));
      }
      // Small ones are swept off their feet and tumble through the air.
      else{
        // Up and over, down on the back, one short bounce, and only then does the body thin into the dark.
        const far=CombatFX.calm()?17:e.tiny?58:34,air=clamp(fall/.56,0,1),after=clamp((fall-.56)/.2,0,1);
        g.translate(far*(1-(1-air)**1.7)+4*after,3*air-Math.sin(Math.PI*air)*(far-8)*.72-Math.sin(Math.PI*after)*3.4);
        g.rotate((e.tiny?2.1:1.32)*air**1.25-.07*Math.sin(Math.PI*after));
      }
    }else{
      if(gait){
        // The whole body rises a little on each step; legs, lean and the lunge are posed on the sprite.
        // Highest as the legs pass each other, lowest at full stride.
        const m=gait.move,up=Math.abs(Math.cos(gait.phase));
        g.translate(0,-up*(boss?1.6:2.4)*m);
      }else g.translate(0,drift*2);
      if(born<1){const rest=(1-born)*(1-born);if(boss)g.translate(0,-48*rest);else g.translate(15*rest,0);}
      else if(pose&&!preview)g.translate(pose.push*.55,0);
      if(great)g.scale(great.grow*(2-great.squash),great.grow*great.squash);
    }
    // Ink trails are tapered brush marks, offset from the mask to preserve its silhouette.
    // The small ones run as a mass and go without, which keeps a swarm cheap to draw.
    if(!e.pack){
      path(g,'M-10 -13Q1 -25 16 -19q19 4 28 -7q-4 12 -22 14q14 2 24 -3q-11 12 -33 10q11 5 20 2q-10 11 -31 2Z','rgba(37,42,39,.48)');
      path(g,'M-2 -37Q7 -50 23 -48q19 -2 22 -14q4 14 -13 21q5 0 15 -4q-7 11 -23 12Z','rgba(42,45,42,.45)');
    }
    if(e.shield>0){g.strokeStyle='rgba(164,208,189,.66)';g.lineWidth=1.8;g.beginPath();g.ellipse(0,-27,23,30,-.12,0,TAU);g.stroke();}
    g.save();if(!pose)g.rotate(flutter*.025);
    const painted=CombatSprites.draw(g,key,76,0,pose);
    if(painted&&gait){const tip=CombatSprites.weaponTip();if(tip){
      // The foe's transform here is translate, scale and a small bob; read the point back from the canvas.
      const m=g.getTransform?.(),inv=m&&typeof m.a==="number"&&fieldInverse;if(inv){const dx=m.a*tip[0]+m.c*tip[1]+m.e,dy=m.b*tip[0]+m.d*tip[1]+m.f;
        trace(e,inv.a*dx+inv.c*dy+inv.e,inv.b*dx+inv.d*dy+inv.f,t,gait.lunge>.05);}}}
    if(!painted)foeInk(g,e,t,h,col);else if(shine>0&&!CombatFX.thrifty())glare(g,key,.42*shine,0,pose);
    const white=ghost?.6*clamp(1-fall*5,0,1):preview?0:Math.min(.42,(e.hit||0)*2.6);
    if(painted&&white>0&&!CombatFX.thrifty())glare(g,key,white,0,pose);
    const lift=painted?Math.max(0,CombatSprites.top-71.25):0;
    if(e.campaignFinal&&e.phase===2)CampaignEnemies.contractArt(g,e,path,line);
    g.restore();
    if(e.hit>0&&!ghost){const alpha=g.globalAlpha;g.globalAlpha=alpha*Math.min(.8,e.hit*5);path(g,'M-18 -37l10 2 -2 -7 5 6 7 -9 -3 10 14 -2 -11 6 4 5 -10 -4 -5 8 1 -8 -10 1Z','#fff1be');g.globalAlpha=alpha;}
    if(e.elite&&!ghost){
      // One lozenge for a mid-boss, two for a boss.
      g.save();g.translate(0,-lift);const two=e.grade===2;
      for(const x of two?[-7.5,7.5]:[0]){path(g,'M'+(x-6.5)+' -74l6.5 -8 6.5 8-6.5 8Z',two?'#e2603f':'#d3a654','#2b1a12',1.5);path(g,'M'+(x-2.5)+' -74l2.5 -3.500 2.5 3.500-2.5 3.500Z','#fff0c4');}
      g.restore();
    }
    if(!preview){
      const v=clamp(e.hp/e.maxHp,0,1);
      if(lens.tall){
        // A bar appears with the first wound. The leader's life is on the great gauge above.
        const y=7*lens.flat*.78,w=e.tiny?20:30;
        if(v<.995&&!boss)meter(g,-w/2,y,w,3.4,v,boss?'#ff9a55':e.elite?'#f0a44d':'#d8604c');
        if(e.shield>0){g.fillStyle='rgba(168,222,255,.85)';g.fillRect(-w/2,y-2.4,w*clamp(e.shield/(e.maxHp*.32),0,1),1.6);}
      }else{g.fillStyle='#353b30';g.fillRect(-13,6,26,2.7);g.fillStyle=boss?'#e99a64':'#c57e69';g.fillRect(-13,6,26*v,2.7);}
    }
    g.restore();
  }
  function foeInk(g,e,t,h,col){
    if(CampaignEnemies.enemyArt(g,e,t,path,line,ellipse))return;
    if(h===20){
      path(g,'M-32 -34L-8 -40 25 -37 31 -32 30 -10 -32 -12Z','#352c29','#191f1c',1.8);
      path(g,'M-36 -39q10 2 13 -5l21 -5 22 4q5 5 13 4l4 6 -40 -3 -33 5Z','#363e36','#c09869',1.4);
      for(let i=-25;i<27;i+=8){line(g,[[i,-34],[i,-13]],i%2?'#753f3c':'#b39573',2);ellipse(g,i,-12,1.5,2,'#bda176');}
      line(g,[[-40,-8],[43,-9]],'#8c7457',3);for(const a of [-17,16])path(g,'M'+a+' -8l-3 11 -9 -2 7 -13Z','#282c28');
      path(g,'M-10 -30q10 -7 17 0l-4 12 -8 1Z','#c5be9f','#181e1c',1);ellipse(g,-5,-26,1.8,1.4,col);ellipse(g,1,-26,1.8,1.4,col);
    }else{
      const wide=h===7||h===23||h===21||h===4;
      g.scale(wide?1.19:1, h===7?.86:1);
      path(g,'M-11 -36q2 -7 10 -9q12 -3 18 6l4 13 9 12 -11 -2q1 7 11 10q-9 4 -19 -3l5 10q-10 -1 -17 -9q-2 8 -12 9l2 -9 -12 5q6 -7 8 -17Z','#313937','#242c2a',1.5);
      path(g,'M0 -39q8 3 10 13l3 12 8 10q-13 -5 -17 -19l-2 11 -5 6 1 -21Z',col);
      path(g,'M-7 -31l-7 4 -7 -4 -3 2 6 8 9 -1 4 -5Z','#464b40','#262e29',1.2);
      path(g,'M-20 -30l-3 -5 -1 5 -3 -3 1 6 5 1Z','#b7b69f','#28322c',.8);
      path(g,'M3 -32q7 11 14 10l6 -4 -3 6 -7 3 -12 -8Z','#454b40','#252e29',1.2);
      // Torn paper charms and cloth folds.
      path(g,'M3 -30l4 -2 4 10 -4 3Z','#e2c069','#5a5646',.9);
      line(g,[[6,-30],[7,-26],[9,-27],[8,-24]],'#9e3a2c',.9);
      path(g,'M-12 -41q-4 -7 0 -13q4 -9 13 -8q11 0 14 10q2 7 -5 13l-8 3Z','#303936','#242c29',1.4);
      if([1,4,8,21,24].includes(h)){
        path(g,'M-9 -52q-10 -3 -10 -14q6 8 14 7Z','#c5b89a','#353b32',1);
        path(g,'M4 -58q8 -4 9 -13q5 13 -4 18Z','#c3b394','#353b32',1);
      }else if([3,9,10,22].includes(h)){
        path(g,'M-12 -51q-4 -8 -2 -16q3 5 9 9l6 -11 3 10 7 -6 -1 11Z',col,'#35443b',1.1);
      }else {
        path(g,'M-15 -53q-2 -8 7 -12l4 6 6 -7 3 8 9 -2 -4 9Z','#52564a','#2a342d',1);
      }
      path(g,'M-12 -51q3 -7 10 -6l9 3 -2 10 -8 8 -7 -5Z','#cbc5a6','#363d34',1.35);
      path(g,'M-12 -50l8 2 -2 4 -5 -2Z','#393933');path(g,'M-1 -48l6 -4 -1 6 -6 3Z','#363c35');
      ellipse(g,-8,-47,1.9,.95,'#de795c',-.25);ellipse(g,1,-48,1.9,1,'#e88d67',-.42);
      path(g,'M-6 -43l1 -2 1 3m-4 3 3 -1 2 1',null,'#655a48',1);
      if(h>=11&&h<=18){
        // Distinct hats and carried emblems stay visible at phone scale.
        const emblem=caseEmblems[h-11];
        path(g,emblem,'#473e37','#dfcda5',1.2);
      }
      if(h===24||h===22){for(let j=0;j<3;j++)path(g,'M'+(-9+j*7)+' -62q-3 -9 2 -14q-1 7 5 11Z',col);}
    }
  }
  const MAX_ENEMIES=48,MAX_SHOTS=135,MAX_FX=180;
  function fresh(){return {elapsed:0,enemies:[],shots:[],fx:[],fields:[],nextSpawn:1.7,spawned:0,total:5,seq:0,finished:false};}
  // One row per difficulty, laid over `tune`, which is set for 표준 first.
  // vitality: enemy health, pace: their walk, count: extra leaders, crowd: extra foes in every pack, harm: blows on soldiers,
  // impact: blows on the gate, hunger: a soldier who went without a dose, mercy: gate damage taken off per defeat in a row,
  // brace: past this share of the gate lost in one night the rest lands at this fraction, so a whole gate rarely falls at once,
  // grudge: extra enemy health for every night in a row the gate was left whole, how many such nights add up and the first
  // night that counts (the first week stays easy everywhere but 악몽).
  // 2026-12-27: one press now places, merges and builds as well as a patient hand did, so 표준 and 악몽 were set again
  // (docs/easy-camp-2026-12-27.md).
  const curves={
    story:{mids:0,vitality:.85,swell:1,pace:.90,count:-1,crowd:0,harm:1.3,impact:.76,hunger:{damage:.77,incoming:1.13,line:.5},mercy:.07,brace:{from:.2,share:.3},grudge:{step:.06,max:4,from:7}},
    standard:{mids:0,vitality:1.25,swell:2.2,pace:1,count:0,crowd:0,harm:1.8,impact:1,hunger:{damage:.5,incoming:1.3,line:1},mercy:.07,brace:{from:.3,share:.35},grudge:{step:.3,max:6,from:3}},
    hard:{mids:1,vitality:1.3,swell:1.25,pace:1.2,count:2,crowd:1,harm:1.9,impact:1.1,hunger:{damage:.5,incoming:1.3,line:1},mercy:0,brace:{from:.5,share:.7},grudge:{step:.28,max:6,from:3}}
  };
  const MERCY_CAP=5;
  // Falling again and again makes the gate a little sturdier, until a run is won. 악몽 gives nothing away.
  function mercy(){return curve().mercy*Math.min(MERCY_CAP,Math.max(0,Math.floor(Number(S.meta?.falls)||0)));}
  // What a blow on the gate really costs, after the help for a run of defeats and the brace of a bad night.
  function gateHarm(n){
    const {from,share}=curve().brace,room=Math.max(0,S.maxWall*from-(S.battle?.wallDamage||0));
    n*=(1-mercy())*(1-Math.min(.7,Plans.mod('gate')))*Dosing.drag().gate;return n<=room?n:room+(n-room)*share;
  }
  const laneName=['윗길','가운뎃길','아랫길'];
  const fairWeather={id:'clear',label:'맑음',ally:1,enemy:1};
  function climate(){
    return typeof DayClimate==='undefined'?fairWeather:DayClimate.current()||fairWeather;
  }
  function laneOf(e){return clamp(Math.round((e.y-210)/47),0,2);}
  function activeLane(b){return (b.focusUntil||0)>b.elapsed?b.focusLane:-1;}
  function shadowLane(){
    if(S.difficulty!=='hard'||S.wave<10||(S.wave%5!==0&&S.wave%4!==0))return -1;
    const hash=Math.imul((S.seed||1821)^Math.imul(S.wave,0x9e3779b9),0x85ebca6b)>>>0;
    return hash%3;
  }
  function raidStatus(){
    const b=S.battle,raid=b?.shadowRaid;
    if(!raid||S.phase!=='combat'||raid.done)return null;
    return {lane:raid.lane,open:b.elapsed>=raid.open,seconds:Math.max(0,(b.elapsed>=raid.open?raid.end:raid.open)-b.elapsed)};
  }
  function shadowTurn(b){
    const r=b.shadowRaid;if(!r||r.done||b.elapsed<r.open)return;
    const onDuty=S.units.some(u=>u.slot>=0&&u.slot<9&&Math.floor(u.slot/3)===r.lane&&u.hp>0&&holdsCounter(u,r.rx));
    if(activeLane(b)===r.lane||onDuty){
      r.done='broken';fx(161,206+r.lane*47,'grace','#f5d69e',1.8);
      notify(b,'잠행 차단',laneName[r.lane]+(onDuty?' · 대응 처방 복용 수비병':' · 지휘 북으로 매복 격퇴'));return;
    }
    if(b.elapsed<r.end)return;
    r.done='breach';const before=S.wall;
    strikeWall(r.power);fx(150,206+r.lane*47,'explosion','#c38c93',1.4);
    notify(b,'잠행 습격',before===S.wall?'빛의 방패가 성문을 감싸 안았습니다.':laneName[r.lane]+' · 성문 내구 −'+Math.ceil(before-S.wall));
  }
  function commandLane(lane){
    const b=S.battle;
    if(S.phase!=='combat'||!b||!(Number.isInteger(lane)&&lane>=0&&lane<3)||(typeof paused==='function'&&paused())||b.elapsed<(b.drumReady||0))return false;
    b.focusLane=lane;b.focusUntil=b.elapsed+4;b.drumReady=b.elapsed+8;
    fx(165,205+lane*47,'surge','#e6c17a',1.4);
    if(typeof fieldMessage==='function')fieldMessage(laneName[lane]+' 집중 공격');
    if(typeof sfx==='function')sfx('drum');
    if(typeof saveGame==='function')saveGame();
    return true;
  }
  function holdsCounter(u,name){
    return typeof Rx.validCounter==='function'?Rx.validCounter(u,name):u.rxBuff?.left>0&&u.rxBuff.name===name;
  }
  // Campaign threat follows the battlefields already recovered, so a restarted run cannot
  // reach later regions against first-night enemies. The value is fixed when a night starts.
  const threatFloor={story:0,standard:.55,hard:.65};
  // Every number that shapes the difficulty curve sits here so a sweep can vary one at a time.
  // scripts/balance_sim.cjs reads the same table through Battle.tune.
  const tune={
    // Enemy-side numbers lean on 4 and 6; the player's side uses 3 and 7.
    hpBase:20,hpScale:24,hpPower:.6,                // ordinary enemy health = hpBase + hpScale*threat^hpPower
    countBase:6,countGrow:.8,countCap:24,           // enemies in an ordinary night
    finalShare:.75,                                 // share of the campaign floor the declared final battle is fought at
    rampStart:.2,rampRate:1.25,                     // after a restart: share of the campaign floor on the first night, then threat gained per night
    bossHp:13.2,                                     // a boss's health, in ordinary foes. It has to outlast three stands (duel.js)
    bossWeigh:5.7,                                  // what it counts for in the camp's odds, which were fitted on nights of win or loss
    beats:[0,10.5,22.5,35.5,48],trialBeats:[0,13,25,37,49], // latest arrival of each watch; an empty field calls the next one sooner
    bossRank:.44,                                   // extra health for every boss met before this one in the run
    bossBeats:[0,26,52],                            // latest arrival of the three beats of a boss night; each turn of the fight calls the next one sooner
    siegeBase:5,siegeGrow:.15,siegeCap:9,siegeBeat:1.6,siegeRise:.06, // a boss at the gate
    leak:4,leakElite:10,leakChief:16,leakTiny:3,leakSiege:3,
    // Every beat brings a pack of small foes behind its leaders. They fall to a stray blow but come in numbers.
    packBase:6,packBoss:4,packGrow:.4,packCap:8,packLast:2,packHp:.13,packHarm:.22,packLeak:1,packPay:7,packEdge:596,packRush:1.4, // packPay: every 7th pays a coin
    // More packs run in on the heels of the first, each on another lane, so a watch keeps coming: [day, [[seconds after, how many], …]].
    wake:[[1,[[1.7,9],[5.2,8],[8.8,7]]],[3,[[1.7,8],[4.9,8],[8.2,7]]]],
    // Mid-bosses lead the watches in the middle of a night, a mid-boss or a boss the last one. [day, how many before the last watch]
    bossWake:[[6,4],[12,4],[18,4]],                         // on a boss night the tides stay thin, for the same reason as packBoss
    mids:[[1,0],[3,1],[5,2],[13,3]],midHp:3,chiefHp:6.2,earlyRank:[[1,.7],[3,.55],[6,.7],[10,.9],[14,1]],midWeigh:3,chiefWeigh:6.2,verdict:24,
    cock:88,cockBoss:104,cockEvery:16,              // the first cock: seconds into a night after which every blow on both sides grows, doubling each so many
    chiefs:[[1,1.17],[3,1.33],[11,1.67]],           // leaders of a whole night, against the three watches countBase was set for
    // [day of this run, share of health]: a squad that eats and hires outgrows plain growth between the first and the third
    // boss, so the middle nights carry more than the ends. It follows the day, not the threat: after a restart the threat
    // runs ahead of the days, and a ten-day squad must not meet the weight meant for a twenty-day one.
    // The morning cards (plans.js) add up over a run, so the weight grows with them: without cards it peaked at 1.3.
    swell:[[1,1],[2,1.05],[3,1.32],[6,1.52],[10,1.62],[13,1.72],[21,1.82],[30,2],[45,2.6]],
    grudgePay:3,                                    // coins each step of the grudge pays at dawn
    leadHp:.7,                                      // leaders carry a little less now that they do not come alone
    jarPower:.37,jarBoss:.5,jarWide:97,jarDeep:37,jarSlow:.7,jarSoak:3, // a thrown jar: share of an ordinary foe's health, at bosses, half width along the lane and across it, pace, seconds
    veteranLevels:1,veteranCap:7,                   // owner levels kept per recovered region after a restart
    repair:0                                        // gate repaired for free after each night (repairs now cost coins: Purse.repair)
  };
  function campaignThreat(){
    const w=Math.max(1,S.wave||1),factor=threatFloor[S.difficulty]??threatFloor.standard;
    if(!factor||typeof Battlefields==='undefined'||typeof Campaign==='undefined'||!Campaign.isJourneyDay?.())return w;
    // After a restart the floor is reached over several nights while the new muster grows.
    // The declared final battle never drops below a set share of the floor: losing must not be the cheap way in.
    const floor=1+Math.floor(Battlefields.total()*factor);
    let ramped=Math.min(floor,floor*tune.rampStart+tune.rampRate*(w-1));
    if(CampaignEnemies.leadBoss())ramped=Math.max(ramped,floor*tune.finalShare);
    return Math.max(w,Math.round(ramped));
  }
  // 경(更): the night is kept in watches: four on the first two nights, five from the third, with a lull before the last and
  // heaviest one. A boss night has three.
  // The watches of the middle that a mid-boss leads, the third first.
  const MIDWAY=[2,1,3];
  function watches(){return kind()==='boss'?3:S.wave<3?4:5;}
  const since=(points,day=S.wave)=>points.reduce((v,[from,n])=>day>=from?n:v,points[0][1]);
  const WATCH={3:['초경','삼경','오경'],4:['초경','이경','삼경','오경'],5:['초경','이경','삼경','사경','오경']};
  const SHARE={3:[.33,.32,.35],4:[.24,.25,.2,.31],5:[.19,.21,.16,.2,.24]};
  function threatWave(){const t=Number(S.battle?.threat);return Number.isFinite(t)&&t>=1?t:campaignThreat();}
  function kind(){return CampaignEnemies.leadBoss()||S.wave%10===0?'boss':S.wave%10===5?'judgment':'normal';}
  function curve(){return curves[S.difficulty]||curves.standard;}
  function rngn(){return rng();}
  function leaders(threat){
    const total=(threat===1?6:tune.countBase+Math.floor(threat*tune.countGrow))+(kind()==='judgment'?4:0)+curve().count;
    return Math.round(Math.min(tune.countCap,Math.max(4,total))*(kind()==='boss'?1:since(tune.chiefs)));
  }
  function packSize(threat,last,lull){
    // A boss brings only a guard: a wall of small foes would keep every shot off it.
    return kind()==='boss'?tune.packBoss:Math.min(tune.packCap,tune.packBase+Math.floor(threat*tune.packGrow))+(last?tune.packLast:lull?-tune.packLast:0)+curve().crowd;
  }
  const wake=()=>kind()==='boss'?tune.bossWake:since(tune.wake).map(([at,n])=>[at,Math.max(0,n+curve().crowd)]);
  // Small foes of the whole night, before the last watch's extra and the lull's rest, which cancel out.
  const packs=threat=>watches()*(packSize(threat)+wake().reduce((n,t)=>n+t[1],0));
  // One small foe in so many leaves a coin, so that a night pays the same however many of them it brings.
  function packPay(){const t=threatWave();return Math.max(1,Math.round(tune.packPay*packs(t)/(3*packSize(t))));}
  // The health that will march tonight, for the camp's odds. Nothing is drawn from the seeded rng.
  function forecast(){
    const threat=campaignThreat(),n=leaders(threat),weigh=[1,tune.midWeigh/tune.midHp,tune.chiefWeigh/tune.chiefHp,tune.bossWeigh/tune.bossHp];let hp=0;
    const add=spec=>{hp+=foeHealth(spec,false,threat)*weigh[Arts.grade(spec)];};
    for(let i=0;i<n;i++)add(wavespec(S.wave,common(i,n)));
    for(const r of ranks())add(rankSpec(r));
    return {hp:hp+packs(threat)*foeHealth({pack:true},true,threat),kind:kind(),threat};
  }
  // Telegraphed beats, one for each watch. Spawn positions and lanes are committed before the player sees the warning.
  function planWave(){
    const w=S.wave,trials=kind()==='judgment',threat=threatWave(),count=leaders(threat);
    const n=watches(),lanes=Array.from({length:n},()=>Math.floor(rngn()*3));
    const groups=SHARE[n].slice(0,-1).map(k=>Math.max(2,Math.floor(count*k)));
    groups.push(Math.max(2,count-groups.reduce((a,b)=>a+b,0)));
    const beats=kind()==='boss'?tune.bossBeats:(trials?tune.trialBeats:tune.beats).slice(0,n);
    const events=[],heads=ranks();let index=0;
    for(let group=0;group<n;group++){
      const near=w>=2&&(group===1||group===3&&n>4);
      const advance=S.difficulty==='hard'&&w>=10?Math.min(76,32+(w-10)*2):0;
      const x=near?(w>=3?544-advance:639):group===0?644:646; // just past the edge of a phone's view
      // A stage boss and a vanguard open the night; every other rank walks in once its watch has begun.
      for(const r of heads.filter(r=>r.group===group)){
        const opens=group===0;
        events.push({at:beats[group]+(opens?0:1.4),lane:opens?lanes[group]:(lanes[group]+1)%3,group,first:opens,near:false,x:646+rngn()*8,rank:r.rank,k:r.k||0});
      }
      const led=heads.some(r=>r.group===0)&&group===0;
      for(let i=0;i<groups[group];i++){
        const lane=i<2?lanes[group]:(lanes[group]+i-1)%3;
        const at=beats[group]+Math.min(.70,2.4/groups[group])*i;
        events.push({at:led?at+.5:at,lane,group,first:i===0&&!led,near,x:x+Math.min(3,i)*19+rngn()*24,n:common(index++,count)});
      }
    }
    return addPacks(Battlefields.plan(events),threat);
  }
  // The leaders keep their number, order and lanes. A pack breaks out of the mist at the edge of a phone's view
  // (x about 620): further out it would be shot down before anyone had seen it.
  function addPacks(leaders,threat){
    const out=[...leaders],n=watches();
    for(const head of leaders.filter(ev=>ev.first)){
      const size=packSize(threat,head.group===n-1,n>3&&head.group===2);
      const side=head.lane===1?(rngn()<.5?0:2):1;
      for(let i=0;i<size;i++)out.push({at:head.at+.35+.06*i,lane:i<6?head.lane:side,group:head.group,first:false,near:head.near,
        x:Math.min(head.x+16,tune.packEdge)+(i%6>>1)*21+rngn()*12,dy:(i%2?15:-7)+rngn()*7,pack:true});
      wake().forEach(([late,many],tide)=>{for(let i=0;i<many;i++)out.push({at:head.at+late+.07*i,lane:(side+tide+(i>3?1:0))%3,group:head.group,first:false,near:false,
        x:tune.packEdge+(i%6>>1)*21+rngn()*12,dy:(i%2?15:-7)+rngn()*7,pack:true});});
    }
    return out.map((ev,i)=>[ev,i]).sort((a,b)=>a[0].at-b[0].at||a[1]-b[1]).map(p=>p[0]);
  }
  function cohortSize(w){
    const size=S.day?.number===w?S.day.cohortSize:null;
    return Number.isInteger(size)&&size>0&&size<=FOES.length?size:FOES.length;
  }
  /* 네 등급. 졸개와 여느 적 위에 중간보스(술법 하나), 보스(둘), 스테이지 보스(셋)가 선다. 누가 언제 오는지는 날짜와 전장이
     정하므로 정찰, 승산, 전투가 모두 같은 이름을 읽는다. */
  // The second rank: a region's commander, the last guard of a stronghold, the vanguard of a judgment, or a chief every third night.
  function chief(w=S.wave){
    const lead=wavespec(w,0);if(lead.boss)return null;
    if(lead.elite)return {...lead,grade:2,vanguard:kind()==='judgment'};
    return w%3||w<3?null:{...lead,name:lead.name+' 두령',elite:true,grade:2};
  }
  // The first rank: one of the handmade ghosts at the head of its pack. The first of a night is tonight's own, so tonight's formula answers it.
  function captain(w,k){
    const base=k?FOES[(w*5+k*7+(S.seed||0)%11)%FOES.length]:baseSpec(w,1);
    return {...base,name:base.name+' 대장',elite:true,boss:false,grade:1};
  }
  // Which of them come tonight, and with which watch.
  function ranks(){
    const n=watches(),k=kind(),top=chief(),out=[];
    if(k==='boss')return [{rank:3,group:0},{rank:1,group:1,k:0},{rank:1,group:2,k:1}];
    if(k==='judgment')out.push({rank:2,group:0});
    for(let i=0;i<Math.min(since(tune.mids)+curve().mids,n-2);i++)out.push({rank:1,group:MIDWAY[i],k:i+1});
    out.push(top&&k!=='judgment'?{rank:2,group:n-1}:{rank:1,group:n-1,k:0});
    return out;
  }
  const rankSpec=ev=>ev.rank===3?wavespec(S.wave,0):ev.rank===2?chief():captain(S.wave,ev.k||0);
  // Whoever leads the night comes as one of the ranks; an ordinary foe takes the place it left at the head of the line.
  const common=(i,count)=>i===0&&(wavespec(S.wave,0).boss||wavespec(S.wave,0).elite)?count:i;
  function wavespec(w,index=0){return Battlefields.decorate(CampaignEnemies.decorate(baseSpec(w,index),w,index,FOES),w,index);}
  function baseSpec(w,index=0){
    const boss=bossOf(w);
    if(boss && index===0) return {...FOES[boss.base],...boss,boss:true};
    const today=S.day;
    const outbreak=today?.number===w&&Number.isInteger(today.caseIndex)?today.caseIndex:w-1;
    if(today?.number===w&&today.catalogueCommission&&MateriaCatalogue.get(today.catalogueCommission)&&(index%3!==2||w<3)){
      return FOES.find(f=>f.rx===today.catalogueCommission)||ArchivePlay.foe(today.catalogueCommission);
    }
    const base=FOES[(outbreak+((index%3===2&&w>=3)?2:0))%cohortSize(w)];
    return !boss&&w%5===0&&index===0?{...base,name:base.name+' 선봉장',elite:true}:base;
  }
  // One of a pack: the night's own foe without its art, so tonight's formula still answers it.
  function packSpec(w){const base=baseSpec(w,1);return {...base,name:base.name+' 졸개',key:'',trait:'떼로 몰려오는 졸개',boss:false,elite:false,pack:true};}
  // 앙심: a gate left whole night after night angers the ghosts. Each such night hardens the next ones a step and pays a
  // little more; one blow on the gate and they are satisfied. Skilled and careless players meet their own weight this way.
  // A boss keeps its own health: its night is hard enough, and a heavier one takes the gate in a single visit.
  function grudge(){return Math.min(curve().grudge.max,Math.max(0,Math.floor(Number(S.grudge)||0)));}
  function settle(){
    const pay=grudge()*tune.grudgePay;
    if(S.wave>=curve().grudge.from)S.grudge=(S.battle?.wallDamage||0)>0?0:Math.min(curve().grudge.max,grudge()+1);
    return pay;
  }
  function between(points,x){
    const i=points.findIndex(p=>p[0]>=x);if(i<0)return points[points.length-1][1];if(!i)return points[0][1];
    const [ax,ay]=points[i-1],[bx,by]=points[i];return ay+(by-ay)*(x-ax)/(bx-ax);
  }
  // How many great foes this run has met, this one counted: each comes with more health, heavier blows and shorter rests.
  function bossRank(spec){return clamp(Math.floor((S.wave||1)/10)+(spec.campaignFinal?1:0),1,5);}
  function foeHealth(spec,small,w){
    const stage=Math.min(w,100000),hardened=S.difficulty==='hard'&&w>=10&&(spec.boss||spec.elite)?1.16:1;
    return hardened*(tune.hpBase+tune.hpScale*Math.pow(stage,tune.hpPower))*(spec.boss?tune.bossHp*(1+tune.bossRank*(bossRank(spec)-1)):spec.grade===2?tune.chiefHp*between(tune.earlyRank,S.wave||1):spec.elite?tune.midHp*between(tune.earlyRank,S.wave||1):1)*(spec.pack?tune.packHp:small?.42:spec.boss||spec.elite?1:tune.leadHp)*(w===1?1:1.05+Math.min(.18,stage*.016))*curve().vitality*(spec.boss?1:1+curve().grudge.step*grudge())*(1+(between(tune.swell,Math.max(1,S.wave||1))-1)*curve().swell)*(1+Plans.mod('foe'));
  }
  function makeEnemy(spec,x,y,small=false){
    const b=S.battle,w=threatWave(),hp=foeHealth(spec,small,w);
    const secondary=w>=16&&!small&&!spec.pack?FOES[(w+Math.floor(y/20)+3)%cohortSize(w)]:null;
    const rxs=[spec.rx];if(secondary&&!rxs.includes(secondary.rx))rxs.push(secondary.rx);
    const e={...spec,id:++b.seq,x,y,hp,maxHp:hp,tiny:small,rxs,secondaryKey:secondary?.key||'',shield:0,age:0,
      phase:1,hit:0,cool:1.3+rngn(),skillClock:4,tempo:0,stun:0,
      armor:(spec.key==='armor'||spec.key==='charge'?4.6:spec.boss?3:1.4)+Math.min(12,w*.095),
      speed:(spec.key==='fast'?55:spec.key==='siege'?46:spec.boss?30:36)*(1+Math.min(.3,w*.007))*(w===1?1.06:1.27)*curve().pace*(small&&!spec.pack?1.13:1)};
    if(spec.fieldTrait){e.secondaryKey=spec.fieldTrait;if(spec.fieldTrait==='armor')e.armor+=3;if(spec.fieldTrait==='fast')e.speed*=1.14;}
    if(spec.boss){e.rank=bossRank(spec);Duel.enter(e);}else if(e.grade)Arts.enter(e);
    if(has(e,'ward'))e.shield=hp*.32;
    return e;
  }
  function has(e,key){return e.key===key||e.secondaryKey===key;}
  function spawn(spec,x,y,small=false){
    const b=S.battle;if(!b||b.enemies.length>=MAX_ENEMIES&&!Arts.grade(spec))return null;
    const e=makeEnemy(spec,x,y,small);b.enemies.push(e);
    if(e.boss)CombatFX.bossEnter(e,e.campaignFinal?'백두산 결전':'스테이지 보스');else if(Arts.mine(e)){ArtsScene.enter(e);if(e.grade===1&&b.spawned)notify(b,e.name,NightStage.active()?'중간보스':'중간보스 출현 · 대응 약첩 '+e.rx);}
    return e;
  }
  function spawnWave(index){
    const event=S.battle.plan[index];
    if(!event)return null;
    // The drum is beaten for one thing only: the next watch is coming in.
    if(event.first&&index&&typeof sfx==='function')sfx('wave');
    const y=207+event.lane*47;
    if(event.pack){const e=spawn(packSpec(S.wave),event.x,y+event.dy,true);if(e)e.tempo=threatWave()===1?0:event.near?.65:tune.packRush;return e;}
    const e=spawn(event.rank?rankSpec(event):wavespec(S.wave,event.n??index),event.x,y+rngn()*7);
    if(e&&event.near)e.tempo=threatWave()===1?0:.65;
    BossLines.enter(S.battle,e);
    return e;
  }
  function start(){
    CombatFX.reset();S.battle=fresh();const b=S.battle;b.fieldId=Battlefields.current().id;b.threat=campaignThreat();
    b.plan=planWave();b.total=b.plan.length;b.verdict=kind()==='judgment'?'pending':'none';
    const lane=shadowLane();
    if(lane>=0)b.shadowRaid={lane,rx:wavespec(S.wave,0).rx,open:4.8,end:8.8,power:8+Math.min(9,Math.floor(S.wave/4)),done:''};
    for(const u of S.units){
      u._cd=.12+rngn()*.28;u._fire=0;u._slow=0;u._support=0;u._bound=u._hush=u._numb=u._blank=u._blaze=u._stiff=0;
      u.energy=Roster.skills?.[u.type]?.start||0;u.skillCasts=0;u.skillShield=0;u._skillGlow=0;
    }
    b.pastor=CampaignEnemies.active()&&Campaign.stageIndex()>=1;
    b.charms=charmMax();b.charmClock=0;
    b.riteAt=1.2;spawnWave(0);b.spawned=1;
  }
  // A live v2 wave keeps its existing enemies, pending count and next spawn on first load.
  function restorePlan(b){
    if(Array.isArray(b.plan))return;
    b.plan=Array.from({length:b.total},(_,i)=>({at:b.elapsed+Math.max(0,b.nextSpawn||0)+(i-b.spawned)*1.3,lane:i%3,group:0,first:false,near:false,x:825}));
    b.verdict='none';
  }
  function riteStatus(){
    const b=S.battle||{},visible=S.phase==='combat'&&!!b.pastor;
    const wait=Math.max(0,(b.riteAt||0)-(b.elapsed||0));
    const target=visible&&(b.enemies||[]).some(e=>!e.gone&&e.hp>0);
    const ready=!!target&&wait<=0;
    return {visible,ready,wait,label:!target?'축귀 대상 대기':wait>0?'축귀 준비 · '+Math.ceil(wait)+'초':'축귀'};
  }
  function advanceMudang(e){
    const next=e.shown?CampaignEnemies.nextPhase(e):0;if(!next)return;
    const name=CampaignEnemies.phase(e,next);Duel.begin(e);Duel.pause(e,kit);
    if(next===2)S.battle.riteAt=Math.min(S.battle.riteAt||0,S.battle.elapsed+.4);
    fx(e.x,e.y-35,'hex',e.color,2.2);DuelScene.show('turn',e);CombatFX.phaseShift(e);CombatFX.announce(name,e.name+' '+next+'단계',e.color,1.9);
    BossLines.phase(S.battle,e,next,name);
    notify(S.battle,name,next===2?'계약이 두 겹 남아 있습니다. 축귀로 끊어 내세요.':'계약이 산산조각 났습니다. 재에 휩싸인 노파를 막아 내세요.');
  }
  // Of all who are working at an art, the one that matters most: the higher rank, then the nearer blow.
  const casting=list=>list.filter(e=>e.channel>0&&e.hp>0&&!e.gone).sort((a,c)=>Arts.grade(c)-Arts.grade(a)||a.channel-c.channel)[0];
  function exorcise(automatic=false){
    const b=S.battle;
    if(!riteStatus().ready||(!automatic&&paused()))return false;
    const living=b.enemies.filter(e=>e.hp>0&&!e.gone);
    const e=living.find(e=>e.campaignFinal)||living.find(e=>e.boss)||casting(living)||living.reduce((a,c)=>c.x<a.x?c:a);
    const supported=S.units.some(u=>u.slot>=0&&u.slot<9&&u.hp>0&&holdsCounter(u,e.rx));
    const altar=e.campaignFinal&&e.phase===2;
    b.riteAt=b.elapsed+(altar?3.2:6.5);b.riteGlow=b.elapsed+.9;b.prayers=(b.prayers||0)+1;
    if(altar){e.seals=Math.max(0,(e.seals??2)-(supported?2:1));e.stun=Math.max(e.stun||0,.65);}
    if(e.channel>0)chip(e,e.move==='art'?2:9,automatic?'help':'hand');
    CombatFX.number(e.x,e.y-62,damage(e,(11+Math.min(threatWave(),200)*.8)*(supported?1.6:1),.85),'#f1e2b0');
    if(e.campaignFinal)advanceMudang(e);
    fx(155,202,'ray','#e6d5aa',2.5,e.x,e.y-36);fx(e.x,e.y-34,'grace','#fff0bd',1.7);
    if(altar&&e.phase===2)notify(b,'계약에 금이 가다','남은 계약 '+e.seals+'겹 · '+(supported?'대응 약첩으로 축귀 지속':'약방 수비대가 남은 저주를 버팁니다.'));
    if(!automatic){sfx('amen');if(typeof saveGame==='function')saveGame();}
    return true;
  }
  function status(){
    const k=kind(),b=S.battle||{},make=(label,detail,seconds=null,alert=false,plain=!alert)=>({kind:k,label,detail,seconds,alert,plain});
    if(S.phase!=='combat'){
      const lane=shadowLane();
      if(CampaignEnemies.leadBoss())return make('백두산 결전','시근귀 소환 → 축귀로 계약 두 겹 해제 → 재의 한기. 대응 약첩을 품은 영웅이 축귀를 거듭니다.');
      if(lane>=0)return make('잠행 첩보',laneName[lane]+' · 담장 너머에서 발자국을 찾아냈습니다. 해당 길에 수비병을 세우거나 밤에 지휘 북을 울리세요.');
      if(k==='judgment')return make('심판 예고',tune.verdict+'초 안에 선봉장을 쓰러뜨려 총돌격을 끊어 내세요.');
      if(k==='boss')return make('보스 예고','대응 처방으로 주술을 끊거나 빛의 방패를 세울 채비를 하세요.');
      return make('행군 예고',S.wave===1?'오늘 밤 네 차례 몰려옵니다.':'두 번째 습격은 진형 가까이에서 나타납니다.');
    }
    const raid=raidStatus();
    const enemies=(b.enemies||[]).filter(e=>e.hp>0&&!e.gone),boss=enemies.find(e=>e.boss);
    const chanting=casting(enemies);
    if(chanting)return {...make(Arts.title(chanting),'등불 · '+(b.pastor?'축귀 · ':'')+chanting.castRx+'으로 끊기 '+chanting.breakHits+'/'+(chanting.need||2),chanting.channel,true),chant:true,brief:'등불이나 탕약을 던져 막기 '+chanting.breakHits+'/'+(chanting.need||2)};
    if(raid?.open)return make('성문 잠행',laneName[raid.lane]+' 지휘 북 · 제한시간에 차단',raid.seconds,true);
    if(!enemies.length&&b.spawned>=b.total)return make('방어 성공','');
    if(b.message&&b.messageUntil>b.elapsed)return make(b.message,b.messageDetail||'',null,true);
    if(k==='judgment'&&b.verdict==='pending')return make('심판 · 선봉장','선봉장을 처치하면 총돌격 해제',Math.max(0,tune.verdict-b.elapsed),tune.verdict-b.elapsed<=5);
    const incoming=(b.plan||[]).slice(b.spawned).find(ev=>ev.first);
    if(incoming&&incoming.at-b.elapsed<=3)return make(incoming.near?'매복 출현':'증원 도착',laneName[incoming.lane]+(incoming.near?' · 전방 안개':' · 주술귀 집결'),Math.max(0,incoming.at-b.elapsed),true,!incoming.near);
    if(boss?.campaignFinal&&boss.phase===2&&(boss.seals||0)>0)return make('악령의 계약 '+boss.seals+'겹','축귀로 계약 해제 · 사물탕 지원 영웅이 있으면 두 겹 해제',null,true);
    if(boss?.campaignFinal)return make('백귀무당 '+boss.phase+'단계 · '+CampaignEnemies.phases[boss.phase].label,boss.trait+' · 대응 약첩 '+boss.rx,null,true);
    const nearest=enemies.reduce((a,e)=>!a||e.x<a.x?e:a,null);
    if(nearest&&nearest.x<337)return make('방어선 접근',nearest.name+' · '+laneName[clamp(Math.round((nearest.y-210)/47),0,2)],null,true,true);
    if(boss&&boss.castAt>boss.age)return make('보스 주술 예고',boss.rx+' 준비',boss.castAt-boss.age);
    if(incoming)return make(incoming.near?'다음 매복':'다음 공세',laneName[incoming.lane]+' · '+(incoming.near?'진형 앞에서 출현':'후속 병력 도착'),Math.max(0,incoming.at-b.elapsed));
    return make(k==='judgment'?'심판 잔당':'잔여 병력',enemies.length+'마리를 저지하세요.');
  }
  function notify(b,title,detail){
    b.message=title;b.messageDetail=detail;b.messageUntil=b.elapsed+1.6;
  }
  // A share of the gate as the blow that takes it. Hunger and a hard campaign make it heavier, but never past `top`.
  function curseBlow(share,top){const more=Dosing.drag().gate;return S.maxWall*Math.min(top,share*curve().impact*more)/curve().impact/more;}
  const gateBlow=amount=>Math.max(1,Math.round(amount*curve().impact)),shield=(b,n)=>(b.wardTime||0)>0?Math.min(b.wardHP||0,n):0;
  // What the blows now being wound up will take from the gate if nobody breaks them, as a share of it: counted exactly as they will land,
  // through the ward and everything that makes the gate sturdier or weaker.
  function omen(){
    const b=S.battle;if(!b)return 0;let n=0;
    for(const e of b.enemies){
      if(!(e.hp>0&&e.channel>0))continue;
      const share=(e.boss?Duel:Arts).bite(e);if(share>0)n+=gateBlow(curseBlow(share,e.boss?Duel.rule.top[e.move]:Arts.rule.bite.top));
    }
    n-=shield(b,n);return n>0?gateHarm(n*(typeof Masonry!=='undefined'?Masonry.guard():1))/S.maxWall:0;
  }
  function strikeWall(amount){
    const b=S.battle,damage=gateBlow(amount),absorbed=shield(b,damage);
    b.wardHP=Math.max(0,(b.wardHP||0)-absorbed);
    if(absorbed){b.blocked=(b.blocked||0)+absorbed;fx(150,227,'grace','#a9deb0',1.5);}
    if(damage>absorbed){hurtWall(damage-absorbed);CombatFX.wall(damage-absorbed);}
  }
  function support(type,lines=1){
    const b=S.battle;
    if(S.phase!=='combat'||!b||!['gun','ward','brew'].includes(type))return false;
    const n=clamp(Math.floor(Number(lines)||1),1,3);
    if(type==='brew'){
      if(typeof sfx==='function')sfx('heal');
      for(const u of S.units){
        if(u.slot<0||u.slot>8||u.hp<=0)continue;
        const p=cell(u.slot);
        heal(u,3+2*n);
        fx(p.x,p.y-26,'grace','#b9d9a2',1.15);
      }
    }else if(type==='ward'){
      b.wardTime=8;b.wardHP=Math.min(36,(b.wardHP||0)+10+4*n);
      fx(153,226,'grace','#c2e8a9',1.7);
    }else{
      b.gunTime=6;b.gunStock=Math.min(8,(b.gunStock||0)+2+n);
      b.gunPower=Math.max(n,b.gunPower||0);b.gunClock=0;
      fx(169,266,'surge','#f0c47d',1.6);
    }
    return true;
  }
  function supportTurn(b,dt){
    b.wardTime=Math.max(0,(b.wardTime||0)-dt);
    if(!b.wardTime)b.wardHP=0;
    b.gunTime=Math.max(0,(b.gunTime||0)-dt);
    if(!b.gunTime){b.gunStock=0;b.gunPower=0;return;}
    b.gunClock=(b.gunClock||0)-dt;
    if(b.gunClock>0||!b.gunStock)return;
    const live=b.enemies.filter(e=>e.hp>0&&!e.gone);
    const target=live.reduce((a,e)=>!a||e.x<a.x?e:a,null);
    if(!target)return;
    b.gunStock--;b.gunClock=1.1;
    const raw=(17+Math.min(threatWave(),150)*1.25)*(1+.20*(b.gunPower-1));
    damage(target,raw,.35);area(target.x,target.y,69,raw*.6,target,.2);
    fx(182,237,'ray','#edc48a',2.6,target.x,target.y-21);fx(target.x,target.y-19,'explosion','#d5ac6c',1);CombatFX.shake(.22);
  }
  /* 던진 탕약 단지. 난 뒤 .42초에 떨어지고, 그때 둘레의 적이 데고 젖어 느려진다. */
  const JAR_FLIGHT=.42;
  // The puddle is an ellipse: about one lane deep, so the choice of lane matters.
  const inJar=(e,j,k=1)=>Math.hypot((e.x-j.x)/(tune.jarWide*k),(e.y-j.y)/(tune.jarDeep*k))<=1;
  function hurl(x,y,auto=false){
    const b=S.battle;if(S.phase!=='combat'||!b||!Number.isFinite(x)||!Number.isFinite(y))return false;
    x=clamp(x,150,880);y=clamp(y,196,316);
    (b.jars=b.jars||[]).push({x,y,at:b.elapsed+JAR_FLIGHT,...(auto?{auto}:{})});
    fx(160,300,'jar','#c8844e',1,x,y);const last=b.fx[b.fx.length-1];if(last?.kind==='jar')last.hand=1;
    return true;
  }
  function jarTurn(b){
    if(!b.jars?.length)return;
    const due=b.jars.filter(j=>j.at<=b.elapsed);if(!due.length)return;
    b.jars=b.jars.filter(j=>j.at>b.elapsed);
    const t=threatWave(),raw=tune.jarPower*(tune.hpBase+tune.hpScale*Math.pow(t,tune.hpPower))*(1+.07*Math.min(10,S.level-1));
    for(const j of due){
      let hits=0;
      for(const e of b.enemies){
        if(e.hp<=0||e.gone||!inJar(e,j))continue;
        const dealt=damage(e,raw*(e.boss?tune.jarBoss:1),.7);hits++;
        if(e.channel>0)chip(e,1,j.auto?'help':'hand');
        if(!e.boss){e.soaked=tune.jarSoak;e.stun=Math.max(e.stun,.3);}
        CombatFX.number(e.x,e.y-(e.tiny?40:58),dealt,'#ffd9a0',e.tiny?.8:1.1);
      }
      b.jarHits=(b.jarHits||0)+hits;
      fx(j.x,j.y,'brew','#ffb765',1);CombatFX.shake(hits>=5?.42:.26);CombatFX.spatter(j.x,j.y-10,'#d98d4a',10,1.3);
      if(typeof sfx==='function')sfx('jar',hits>=5?2:1,side(j.x));
    }
  }
  // Where a jar would soak the most foes, led by the ground they cover while it flies.
  function crowd(){
    const live=(S.battle?.enemies||[]).filter(e=>e.hp>0&&!e.gone&&e.x<650);let best=null;
    for(const a of live){
      const near=live.filter(e=>inJar(e,a,.8)),n=near.length+near.filter(e=>e.boss||e.elite).length+(near.some(e=>e.channel>0)?3:0);
      if(!best||n>best.n||n===best.n&&a.x<best.a.x)best={n,a,near};
    }
    if(!best)return null;
    const mean=k=>best.near.reduce((s,e)=>s+e[k],0)/best.near.length;
    return {n:best.n,x:Math.max(152,mean('x')-(best.a.stun>0?0:best.a.speed*JAR_FLIGHT)),y:mean('y')};
  }
  // A counted hit on one that is winding up. Enough of them and the blow never falls (Duel.step, Arts.step); the rite counts for all.
  // The formula that answers it wears the art thin by itself, but the last hit has to come from a hand: a lamp, a jar or the rite.
  // The night's helper (Captain) may finish only some of them by itself (`helped`, settled when the art begins), so arts are seen and a finger counts.
  function chip(e,n=1,by='hand'){const need=e.need||2,was=e.breakHits||0,all=by==='hand'||by==='help'&&e.helped!==false;e.breakHits=Math.max(was,Math.min(all?need:need-1,was+n));}
  const row=u=>Math.floor(u.slot/3);
  // Something that goes on after the art that began it: thorns from the sky, a burning lane. Kept in the night itself, so it survives a reload.
  function storm(e,s){
    const b=S.battle;(b.storms=b.storms||[]).push({clock:s.every,n:0,...s,foe:{rx:e.rx,rxs:e.rxs,key:e.key,secondaryKey:e.secondaryKey,color:e.color,elite:true}});
  }
  function stormTurn(b,dt){
    if(!b.storms?.length)return;
    for(const s of b.storms){
      s.clock-=dt;if(s.clock>0)continue;s.clock+=s.every;s.left--;
      const line=kit.line(),hit=s.kind==='blaze'?spread(line,s):s.kind==='fire'?line.filter(u=>row(u)===s.lane):line.length?[line[(s.n*4)%line.length]]:[];s.n++;
      for(const u of hit){harmUnit(u,might(s.foe)*s.power,s.foe);ArtsScene.drop(s.kind,cell(u.slot),s.foe.color);}
    }
    b.storms=b.storms.filter(s=>s.left>0);
  }
  // Fire on the soldiers themselves: every third tick it leaps to the nearest one it has not touched yet. None left burning, and it is over.
  function spread(line,s){
    const hot=line.filter(u=>u._blaze>0);if(!hot.length){s.left=0;return hot;}
    if(s.n%3===2){
      const near=u=>Math.min(...hot.map(h=>dist(cell(h.slot),cell(u.slot)))),next=line.filter(u=>!u._blaze).sort((a,c)=>near(a)-near(c))[0];
      if(next)next._blaze=1;
    }
    if(s.left<1)for(const u of line)u._blaze=0;
    return hot;
  }
  /* 꿈결 걸음: 앞줄과 뒷줄이 자리를 맞바꾼다. 진짜 자리(home)를 기억해 두었다가 깨거나 밤이 끝나면 돌려보낸다. */
  const AILS=['_hush','_numb','_blank'];
  function stroll(e,sec){
    const b=S.battle;rouse();const line=kit.line().sort((a,c)=>cell(c.slot).x-cell(a.slot).x),home={};
    for(const u of line)bind(u,e,1.1,'sleep');
    for(let i=0;i<Math.min(3,line.length>>1);i++){const a=line[i],c=line[line.length-1-i];home[a.uid]=a.slot;home[c.uid]=c.slot;[a.slot,c.slot]=[c.slot,a.slot];}
    b.stroll={left:sec,age:0,home,from:{...home}};
  }
  // Everyone back to his own place. A recruit who has taken it meanwhile gets the other's.
  function rouse(){
    const w=S.battle?.stroll;if(!w?.home)return;const from={};
    for(const [uid,slot] of Object.entries(w.home)){
      const u=S.units.find(u=>String(u.uid)===uid);if(!u||u.slot===slot)continue;from[uid]=u.slot;
      const other=S.units.find(o=>o.slot===slot);if(other)other.slot=u.slot;u.slot=slot;
    }
    S.battle.stroll={left:0,age:0,home:null,from};
  }
  const home=u=>S.battle?.stroll?.home?.[u.uid]??u.slot;
  // What an art has left on the soldiers wears off by itself; a lamp takes two seconds of it at once, and puts out the fire on one.
  function wane(dt){
    const b=S.battle,w=b.stroll;for(const u of S.units)for(const k of AILS)if(u[k]>0)u[k]=Math.max(0,u[k]-dt);
    if(w){w.age+=dt;if(w.home){w.left-=dt;if(w.left<=0)rouse();}else if(w.age>1)b.stroll=null;}
  }
  function relieve(all){
    const b=S.battle,sec=all?99:2;
    for(const u of S.units){if(u._bound>0)u._bound=all?0:Math.max(.01,u._bound-1);for(const k of AILS)if(u[k]>0)u[k]=Math.max(0,u[k]-sec);if(u._numb>0||all)u._stiff=0;}
    for(const u of S.units.filter(u=>u._blaze>0).sort((a,c)=>a.hp-c.hp).slice(0,all?9:1))u._blaze=-1;
    if(b.tiredUntil>b.elapsed)b.tiredUntil-=all?99:1.5;if(b.stroll?.home)b.stroll.left-=sec;
    for(const e of b.enemies)if(e.link)e.link.left-=sec;
  }
  // The night is over, won or lost: everyone is in his own place and nothing of the arts follows him into the day.
  function daybreak(){
    rouse();if(S.battle)S.battle.tiredUntil=0;for(const u of S.units)u._hush=u._numb=u._blank=u._blaze=u._stiff=0;
  }
  const tired=()=>(S.battle?.tiredUntil||0)>(S.battle?.elapsed||0);
  // No cure and no dose reaches a soldier whose name has been struck out.
  function heal(u,n){if(!(u._blank>0))u.hp=Math.min(Roster.stats(u).hp,u.hp+n);}
  // What the rules of the great fight (duel.js) may do to the field.
  const kit={
    day:()=>S.wave||1,luck:()=>rngn(),late,
    line:()=>S.units.filter(u=>u.slot>=0&&u.slot<9&&u.hp>0),rowOf:row,laneOf:e=>laneOf(e),
    front(lane=3){return Math.max(202,...kit.line().filter(u=>lane===3||row(u)===lane).map(u=>cell(u.slot).x));},
    row:n=>kit.line().filter(u=>row(u)===n),those:ids=>kit.line().filter(u=>(ids||[]).includes(u.uid)),
    worth:u=>Captain.strength([u]),close:u=>closeTypes.includes(u.type),
    foes:()=>S.battle.enemies.filter(e=>e.hp>0&&!e.gone),bind:(u,e,sec,how)=>bind(u,e,sec,how),storm:(e,s)=>storm(e,s),
    swamp(n){if(S.battle.fields.length<12)S.battle.fields.push({x:290,y:210+n*48,r:92,life:6});},
    call(e,i){const o=spawn(packSpec(S.wave),e.x-18-(i%3)*20,clamp(e.y+(i%2?17:-13),200,308),true);if(o)o.tempo=2;},
    twin(e,off){const o=spawn({...FOES[6],name:'갈라진 몸',rx:e.rx,color:e.color,campaignFamily:e.campaignFamily},e.x-14,clamp(e.y+off*2,200,308));if(o)o.tempo=2;},
    strike(u,e,share){harmUnit(u,might(e)*share,e);},
    ail(u,e,key,sec){u[key]=Math.max(u[key]||0,sec*(1-.4*Math.min(1,outcomes(u,e).resist||0)));},
    tire(sec){S.battle.tiredUntil=S.battle.elapsed+sec;},stroll:(e,sec)=>stroll(e,sec),
    hurt:()=>kit.line().sort((a,c)=>a.hp/Roster.stats(a).hp-c.hp/Roster.stats(c).hp),
    // From whoever stands nearest, always on to the next nearest.
    hops(e){const left=kit.line(),out=[];for(let at=e;left.length;){left.sort((a,c)=>dist(cell(a.slot),at)-dist(cell(c.slot),at));const u=left.shift();out.push(u);at=cell(u.slot);}return out;},
    ignite(e,power){S.battle.storms=(S.battle.storms||[]).filter(s=>s.kind!=='blaze');for(const u of S.units)u._blaze=0;for(const u of kit.those(e.prey))u._blaze=1;storm(e,{kind:'blaze',left:12,every:.6,power});},
    // A hedge of roots before the line: the soldiers strike whatever stands nearest, so it takes their blows until it is cut or withers.
    fence(e,n){const o=spawn({...FOES[6],name:'뿌리 울타리',key:'',rx:e.rx,color:'#8d9c58',fence:9},kit.front(n)+72,210+n*47,true);if(o)o.hp=o.maxHp=Math.max(1,e.maxHp*.1);},
    chill(u,e,sec){u._slow=Math.max(u._slow||0,sec*(1-(outcomes(u,e).resist||0)));},
    pool(e){const lane=e.aim>=0&&e.aim<3?e.aim:laneOf(e);if(S.battle.fields.length<12)S.battle.fields.push({x:300,y:210+lane*48,r:84,life:5});},
    brood(e,i){spawn(e.campaignFinal?{...FOES[2],name:'무당의 시근귀',key:'fast',campaignFamily:'시근귀'}:e.key==='ooze'?FOES[6]:{...FOES[0],name:'상여 시귀'},e.x-26-i*20,e.y+(i%2?-13:11),true);},
    // A share of the whole gate, and never more than `top` of it on any difficulty.
    curse(share,top){if(!(share>0))return 0;const before=S.wall;strikeWall(curseBlow(share,top));return before-S.wall;},
    breath(share){for(const u of kit.line())heal(u,Roster.stats(u).hp*share);},
    // Its second form answers to another formula; in the last one it falls back on the first, and both still count.
    change(e){
      if(e.phase===2){
        const next=FOES[e.key==='plague'?9:e.key==='iceking'?4:e.key==='ooze'?5:e.key==='charge'?0:1];
        e.firstRx=e.rx;e.rx=next.rx;e.rxs=[next.rx,...e.rxs.filter(s=>s!==next.rx)];e.trait=next.trait;e.secondaryKey=next.key;
        if(next.key==='ward')e.shield+=e.maxHp*.06;
        if(next.key==='armor')e.armor+=3;
      }else if(e.firstRx)e.rx=e.firstRx;
      e.cool=.6;
    },
    show(what,e,o={}){stage_(what,e,o);},
    /* 필살기: 우두머리마다 하나씩 있는 큰 재주. 셋 이상 맞혀 끊지 못하면 진영 전체가 겪는다. */
    art(e,power){
      const line=kit.line(),b=S.battle,best=[...line].sort((a,c)=>Captain.strength([c])-Captain.strength([a]))[0];
      const all=(share,sec,how)=>{for(const u of line){if(share)kit.strike(u,e,share*power);if(sec&&u.hp>0)bind(u,e,sec,how);}};
      if(e.key==='charge'){all(1.15,1.4,'stun');return;}
      if(e.key==='iceking'){all(.45,2.2+.3*(e.rank||1),'ice');return;}
      if(e.key==='plague'){b.spoilUntil=b.elapsed+6+(e.rank||1)*.6;all(.6);return;}
      if(e.key==='ooze'){
        for(const lane of [0,1,2])b.fields.push({x:290,y:210+lane*48,r:92,life:6});
        for(const u of line)kit.chill(u,e,5);
        e.hp=Math.min(e.maxHp*Duel.roof(e),e.hp+e.maxHp*.06);kit.brood(e,0);kit.brood(e,1);return;
      }
      if(e.key==='mudang'){if(best)bind(best,e,6.5,'thrall');all(.35);kit.brood(e,0);return;}
      if(best)bind(best,e,7,'coffin');all(.4);kit.brood(e,0);kit.brood(e,1);
    }
  };
  // The dose that answers this foe halves the time a soldier is held.
  function bind(u,e,sec,how){u._bound=Math.max(u._bound||0,sec*(1-.5*Math.min(1,outcomes(u,e).resist||0)));u._bondage=how;}
  function stage_(what,e,o){
    if(!e.boss){tell(what,e,o);return;}
    const b=S.battle,name=Duel.title(e),line=kit.line().filter(u=>e.aim===3||row(u)===e.aim).map(u=>cell(u.slot).x);
    DuelScene.show(what,e,{...o,front:line.length?Math.max(...line)+6:236});
    if(what==='broken'){
      b.interrupts=(b.interrupts||0)+1;fx(e.x,e.y-32,'explosion','#9ec89a',1.3);CombatFX.spatter(e.x,e.y-40,'#9ec89a',9,1.3);
      // In its second form the news is how many contracts are left, and the rite has just told it.
      if(!(e.campaignFinal&&e.phase===2))notify(b,'빈틈!','몰아치세요');
    }else if(what==='land'){
      if(o.how==='slam')return;
      if(o.how==='art'){fx(e.x,e.y-38,'hex',e.color,2.4);notify(b,name,Duel.style(e).harm);return;}
      fx(e.x,e.y-38,'ray','#e1987b',1.4,146,219);fx(146,219,'impact','#ff9a6a',3.2);
      notify(b,name,o.lost?'성문 −'+Math.ceil(o.lost):'방패가 막음');
    }else if(what==='turn'){
      fx(e.x,e.y-30,'hex',e.color,2);CombatFX.phaseShift(e);CombatFX.announce(e.phase===3?'마지막 고비':'둘째 고비',e.name+' · '+e.trait,e.color,1.8);
      // The tall night's own gauge already names the new formula.
      if(typeof toast==='function'&&!NightStage.active())toast(e.name+' '+e.phase+'단계 · '+e.rx);
    }
  }
  // The same news from the two lower ranks.
  function tell(what,e,o){
    const b=S.battle,name=Arts.title(e);ArtsScene.show(what,e,o);
    if(what==='broken'){b.interrupts=(b.interrupts||0)+1;notify(b,'빈틈!','몰아치세요');}
    else if(what==='land'){b.suffered=(b.suffered||0)+1;notify(b,name,o.how==='gate'?(o.lost?'성문 −'+Math.ceil(o.lost):'방패가 막음'):Arts.harm(e));}
  }
  function info(){
    const b=S.battle,list=S.phase==='combat'&&b?b.enemies.filter(e=>e.hp>0&&!e.fence):[];
    if(list.length) return list.reduce((best,e)=>e.boss&&!best.boss?e:e.boss===best.boss&&e.x<best.x?e:best,list[0]);
    return wavespec(S.wave||1,0);
  }
  // Flashes and cuts remember who made them; the drawing moves them to that soldier's weapon tip.
  function tagFx(u){const f=S.battle?.fx,last=f?.[f.length-1];if(last&&!last.from)last.from=u.uid;}
  function fx(x,y,kind,color,size=1,x2=x,y2=y){
    const f=S.battle?.fx;if(!f||f.length>=MAX_FX)return;
    // Gone again before the next blow falls: the field must stay open to the eye.
    const life=kind==='jar'?JAR_FLIGHT:kind==='brew'||kind==='ash'?.6:kind==='prayer'?.55:kind==='slash'?.2:kind==='explosion'||kind==='hex'?.38:.3;
    f.push({x,y,x2,y2,kind,color,size,life,max:life});
  }
  function outcomes(u,e) {return Rx.effects(u._blank>0?{...u,rxBuff:null}:u,e);}
  function energyOf(u,tech){
    if(!tech||u._hush>0)return 0;
    return Number.isFinite(u.energy)?clamp(u.energy,0,tech.cost):tech.start;
  }
  function charge(u,tech,amount){
    if(tech&&!(u._hush>0))u.energy=Math.min(tech.cost,energyOf(u,tech)+amount);
  }
  function haste(u,ex,weatherRate){
    const slow=u._slow>0?1+.48*(1-(ex.resist||0)):1;
    return Math.max(.05,weatherRate*(ex.rate||1)/slow*Dosing.drag().rate);
  }
  function profile(u,enemy=null,s=Roster.stats(u)){
    const tech=Roster.skills?.[u.type],ex=outcomes(u,enemy);
    const combat=S.phase==='combat',b=S.battle;
    const focused=combat&&b&&enemy&&Number.isFinite(enemy.y)&&activeLane(b)===laneOf(enemy);
    const isGun=['gunner','marksman','hunter','cannon'].includes(u.type);
    const gun=isGun&&typeof Economy!=='undefined'&&typeof Economy.gunBonus==='function'?1+Economy.gunBonus():1;
    const ground=Battlefields.bonus(u);
    const dose=typeof Dosing!=='undefined'?Dosing.factor(u):null;
    const damageFactor=ground.damage*(ex.damage??1)*gun*(combat&&S.volleyBoost>0?1.3:1)*(focused?1.12:1)*
      (enemy?.boss||enemy?.elite?(s.eliteDamage||1):1)*(dose?dose.damage:1)*(tired()?.6:1);
    const incomingFactor=ground.incoming*35/(35+s.def)*(ex.defense??1)*(dose?dose.incoming:1);
    const speed=haste(combat?u:{},ex,climate().ally||1);
    return {attack:s.atk*damageFactor,attackSpeed:speed/Math.max(.12,s.period),damageFactor,
      defense:s.def,reduction:1-incomingFactor,incomingFactor,hp:s.hp,health:Math.min(s.hp,u.hp??s.hp),range:s.range*ground.range,
      energy:combat?energyOf(u,tech):(tech?.start||0),energyStart:tech?.start||0,energyMax:tech?.cost||0,
      skillPower:(s.skillPower||0)*(tech?.kind==='damage'?damageFactor:1),ex};
  }
  function invoke(u,tech){
    u.energy=Math.max(0,energyOf(u,tech)-tech.cost);u.skillCasts=(u.skillCasts||0)+1;u._skillGlow=.8;
    const c=cell(u.slot);fx(c.x,c.y-40,'grace','#9ce5cd',1.15);
  }
  function aid(u,p,tech,stats){
    if(energyOf(u,tech)<tech.cost)return false;
    const injured=S.units.filter(a=>a.slot>=0&&a.slot<9&&a.hp>0&&!(a._blank>0)&&
      a.hp<Roster.stats(a).hp-.05&&dist(p,cell(a.slot))<=stats.range);
    if(!injured.length)return false;
    const ally=lowest(injured),q=cell(ally.slot);
    ally.hp=Math.min(Roster.stats(ally).hp,ally.hp+stats.skillPower);
    if(typeof sfx==='function')sfx('heal',0,side(q.x));
    invoke(u,tech);fx(p.x,p.y-29,'ray','#a9dfaa',1,q.x,q.y-28);fx(q.x,q.y-28,'grace','#b5e8b8',1.25);
    return true;
  }
  function dist(p,q){return Math.hypot(p.x-q.x,(p.y-q.y)*1.02);}
  function lowest(units){return units.reduce((a,u)=>u.hp/Roster.stats(u).hp<a.hp/Roster.stats(a).hp?u:a,units[0]);}
  function harmUnit(u,amount,e){
    const stats=Roster.stats(u),ex=outcomes(u,e);
    const dose=typeof Dosing!=='undefined'?Dosing.factor(u):null;
    let dmg=Math.max(.8,amount*35/(35+stats.def)*(ex.defense??1)*Battlefields.bonus(u).incoming*(dose?dose.incoming:1));
    const guard=Math.min(u.skillShield||0,dmg);u.skillShield=(u.skillShield||0)-guard;dmg-=guard;
    const shield=u._blank>0?0:Math.min(u.rxShield||0,dmg);u.rxShield=(u.rxShield||0)-shield;dmg-=shield;
    const lost=Math.min(u.hp,dmg);u.hp-=lost;
    const tech=Roster.skills?.[u.type];if(tech&&lost>0)charge(u,tech,Math.min(tech.taken,lost*.45));
    const c=cell(u.slot);fx(c.x,c.y-31,'impact',(guard||shield)?'#c0e4af':'#cb8b72',.7);
    CombatFX.allyHit(u,lost,lost>0&&u.hp<=0);
    if(lost>0&&u.hp<=0)CombatFX.spatter(c.x,c.y-24,'#cb8b72',7);
    return dmg;
  }
  function damage(e,raw,armorPierce=0){
    if(e.hp<=0)return 0;
    if(e.veil>0){e.veil--;e.hit=.17;return 0;}
    const mine=Arts.mine(e);raw*=late();
    if(e.boss){const through=Duel.taken(e);if(!through)return 0;raw*=through;}else if(mine)raw*=Arts.taken(e);
    let dmg=Math.max(.5,raw*20/(20+Math.max(0,e.armor)*(1-clamp(armorPierce,0,1))));
    const dealt=dmg;
    if(e.shield>0){const used=Math.min(e.shield,dmg);e.shield-=used;dmg-=used;}
    if(e.link)dmg=shared(e,dmg);
    const was=e.hp;e.hp=Math.max(e.boss?Math.min(e.hp,Duel.floor(e)):mine?Math.min(e.hp,Arts.floor(e)):0,e.hp-dmg);e.hit=.17;if(e.boss)Duel.worn(e,was-e.hp);else if(mine)Arts.worn(e,was-e.hp);
    if(e.campaignFinal)advanceMudang(e);
    if(e.hp<=0)CombatFX.blow(e,hand);
    return dealt;
  }
  // The two at the other end of the thread bear nearly half of what it suffers. It does not kill them.
  function shared(e,dmg){
    const part=Math.min(dmg,e.hp)*.45;
    for(const u of kit.those(e.link.ids)){const full=Roster.stats(u).hp,low=full*.12;if(u.hp>low)u.hp=Math.max(low,u.hp-full*part/e.maxHp*2.4);}
    return dmg-part;
  }
  function area(x,y,r,raw,e0,pierce){
    let sum=0;S.battle.enemies.forEach(e=>{if(e!==e0&&dist(e,{x,y})<=r&&e.hp>0)sum+=damage(e,raw,pierce);});return sum;
  }
  // Left or right in the headphones: where on the 900 wide field something happens, from -1 to 1.
  const side=x=>(x-450)/450;
  // Who is striking right now. Only the book of names asks.
  let hand=null;
  function hitShot(p,e){hand=p.from;try{landShot(p,e);}finally{hand=null;}}
  function landShot(p,e){
    if(typeof sfx==='function'){if(p.kind==='shell')sfx('blast',p.heavy?1:0,side(e.x));else if(p.kind==='sigil')sfx('ward',0,side(e.x));}
    const dealt=damage(e,p.raw,p.pierce);CombatFX.credit(p.from,dealt);
    // A soldier's great shot is felt: a dull crack, two frames of stillness, a nudge of the camera.
    if(p.heavy&&dealt>=1)CombatFX.crit(side(e.x));
    // Over one who is casting stands its clock; no figure may cover that.
    if(p.heavy){if(!(e.channel>0))CombatFX.number(e.x,e.y-58,dealt,p.color);}else CombatFX.tally(e.x,e.y-52,dealt);
    if(e.hp>0&&e.channel>0&&p.counterName===e.castRx){
      chip(e,1,'shot');
    }
    if(p.aoe>0) {
      CombatFX.credit(p.from,area(e.x,e.y,p.aoe,p.raw*(p.areaFactor||1)*.73,e,p.pierce));
      fx(e.x,e.y-24,'explosion',p.color,p.aoe/73);
      if(p.aoe>=60)CombatFX.thump(p.heavy?.36:.2);
    }else fx(e.x,e.y-28,'impact',p.color,Math.min(1.55,.85+p.star*.15));
    if(p.pierceCount>0){
      const others=S.battle.enemies.filter(o=>o!==e&&o.hp>0&&o.x>=e.x-5&&o.x<=e.x+190&&Math.abs(o.y-e.y)<24).sort((a,b)=>a.x-b.x).slice(0,p.pierceCount);
      for(const other of others){CombatFX.credit(p.from,damage(other,p.raw*.78,p.pierce));fx(e.x,e.y-28,'ray',p.color,.8,other.x,other.y-28);}
    }
  }
  function attack(u,targets,p,stats){
    const e=targets[0],m=profile(u,e,stats),ex=m.ex,skill=stats.skill||u.star||1;
    const tech=Roster.skills?.[u.type],boosted=(S.volleyBoost||0)>0;
    const cast=tech&&tech.kind!=='heal'&&energyOf(u,tech)>=tech.cost&&
      (tech.kind!=='shield'||(u.skillShield||0)<m.skillPower*.5);
    if(cast){invoke(u,tech);if(tech.kind==='shield')u.skillShield=m.skillPower;}
    const empowered=cast&&tech.kind==='damage';
    const raw=m.attack+(empowered?m.skillPower:0);
    if(ex.purge||u.type==='exorcist'){
      e.tempo=0;if(e.veil>1)e.veil--;
      if(e.shield>0)e.shield=Math.max(0,e.shield-raw*(ex.purge?.35:.12*skill)-(empowered&&u.type==='exorcist'?m.skillPower:0));
      if(u.type==='exorcist'&&skill>1)e.stun=Math.max(e.stun,.06*skill);
    }
    const color=ex.color||(empowered?'#a6eed3':boosted?'#ffd679':u.type==='exorcist'?'#d9c689':u.type==='healer'?'#b6d59c':u.type==='cannon'?'#edb371':'#f5d39b');
    const speed=u.type==='cannon'?420:780;
    const innateAOE=u.type==='cannon'?66+(skill-1)*18+(empowered?28:0):u.type==='swordsman'?48+(skill-1)*13+(empowered?24:0):0;
    const shot={raw,from:u.uid,counterName:u.rxBuff?.name&&holdsCounter(u,u.rxBuff.name)?u.rxBuff.name:null,pierce:Math.max(ex.pierce||0,u.type==='marksman'?.12*skill:u.type==='gunner'?.12*(skill-1):0),aoe:innateAOE+(ex.splash||0),areaFactor:stats.areaDamage||1,color,star:skill,heavy:empowered,pierceCount:(ex.pierceTargets||0)+(u.type==='marksman'?(skill-1)+(empowered?1:0):0)};
    u._fire=.32;
    if(closeTypes.includes(u.type)){
      hitShot(shot,e);fx(p.x+5,p.y-24,'slash',color,skill,e.x,e.y-28);tagFx(u);
      if(typeof sfx==='function')sfx('sword',0,side(e.x));
      if(u.type==='guard')e.stun=Math.max(e.stun,.16*skill);
    }else{
      const list=u.type==='hunter'?targets.slice(0,2+skill-1+(empowered?1:0)):[e];
      list.forEach((target,i)=>{
        if(S.battle.shots.length>=MAX_SHOTS)return;
        const alt=i?profile(u,target,stats):m;
        const hit=(alt.attack+(empowered?alt.skillPower:0))*(i?.73:1);
        S.battle.shots.push({...shot,raw:hit,target:target.id,x:p.x+19,y:p.y-29,ox:p.x+19,oy:p.y-29,
          speed,kind:u.type==='cannon'?'shell':u.type==='exorcist'||u.type==='healer'?'sigil':'shot',life:2.7,from:u.uid});
      });
      fx(p.x+(u.type==='cannon'?36:35),p.y-31,'muzzle',color,boosted?1.7:1+(skill-1)*.18);tagFx(u);
      if(typeof sfx==='function'){if(u.type==='cannon')sfx('cannon',0,side(p.x));else if(['gunner','marksman','hunter'].includes(u.type))sfx('shot',0,side(p.x));}
    }
    u._cd=Math.max(.12,stats.period);u._reload=u._cd;
    // Frost climbs from the fingertips with every blow he deals: the third one freezes him.
    if(u._numb>0&&(u._stiff=(u._stiff||0)+1)>2){u._stiff=0;u._bound=Math.max(u._bound||0,2.2);u._bondage='ice';}
    // Special attacks spend energy instead of charging themselves.
    if(!cast)charge(u,tech,tech?.gain||0);
  }
  // Caught by a great foe's art: the soldier does nothing until it lets go. One under its spell strikes at our own gate.
  function held(u,dt,b){
    u._bound=Math.max(0,u._bound-dt);if(u._bondage!=='thrall')return;
    u._cd=Math.max(0,(u._cd||0)-dt);if(u._cd>0)return;
    const p=cell(u.slot);u._cd=1.4;u._fire=.2;strikeWall(4);fx(p.x-6,p.y-26,'slash','#dcb0d2',.9,150,p.y-22);
  }
  function updateHeroes(dt,b,allyRate){
    const focus=activeLane(b);
    for(const u of S.units){
      if(u.slot<0||u.slot>8||u.hp<=0)continue;
      if(u._bound>0){held(u,dt,b);continue;}
      const tech=Roster.skills?.[u.type];
      charge(u,tech,(tech?.regen||0)*dt);
      const speed=haste(u,u.rxBuff?.left>0?outcomes(u,null):{},allyRate);
      u._cd=Math.max(0,(u._cd||0)-dt*speed);u._fire=Math.max(0,(u._fire||0)-dt);
      u._skillGlow=Math.max(0,(u._skillGlow||0)-dt);u._slow=Math.max(0,(u._slow||0)-dt);
      if(u._cd>0&&!(tech?.kind==='heal'&&u.energy>=tech.cost))continue;
      const p=cell(u.slot),stats=Roster.stats(u),reach=stats.range*Battlefields.bonus(u).range;
      if(tech?.kind==='heal'&&u.energy>=tech.cost)aid(u,p,tech,{...stats,range:reach});
      if(u._cd>0)continue;
      const targets=b.enemies.filter(e=>e.hp>0&&dist(e,p)<=reach&&(e.x>=p.x-48||!closeTypes.includes(u.type))).sort((a,c)=>a.x-c.x);
      if(focus>=0)targets.sort((a,c)=>Number(laneOf(c)===focus)-Number(laneOf(a)===focus));
      const charged=targets.findIndex(e=>e.channel>0&&holdsCounter(u,e.castRx));
      if(charged>0)targets.unshift(targets.splice(charged,1)[0]);
      if(targets.length)attack(u,targets,p,stats);
    }
  }
  function updateShots(dt,b){
    const active=[];
    for(const p of b.shots){
      p.life-=dt;if(p.life<=0)continue;
      const e=b.enemies.find(e=>e.id===p.target&&e.hp>0);if(!e)continue;
      const dx=e.x-p.x,dy=e.y-28-p.y,d=Math.hypot(dx,dy),move=p.speed*dt;
      if(d<=move+3){hitShot(p,e);continue;}
      p.ox=p.x;p.oy=p.y;p.x+=dx/d*move;p.y+=dy/d*move;active.push(p);
    }b.shots=active;
  }
  /* 첫닭. 밤이 길어지면 날이 새기 전에 끝을 본다: 그때부터 양쪽의 타격이 함께 커지고 보호막과 재생은 옅어진다.
     고치는 이와 막는 이만 남은 진영이 되살아나는 보호막 앞에서 끝없이 버티는 밤을 막는다. */
  function late(){return 1+Math.max(0,(S.battle?.elapsed||0)-(kind()==='boss'?tune.cockBoss:tune.cock))/tune.cockEvery;}
  // One ordinary blow of this foe.
  function might(e){return late()*(6+Math.min(500,threatWave()*.62)+(e.boss?8:e.grade===2?6:e.elite?3:0))*(e.pack?tune.packHarm:1)*curve().harm;}
  function foeTurn(e,dt,units,weatherPace){
    if(e.fence){e.hit=Math.max(0,e.hit-dt);if((e.age+=dt)>e.fence)e.gone=true;return;}
    if(e.soaked>0)e.soaked=Math.max(0,e.soaked-dt);
    if(e.mend>0){e.mend-=dt;e.hp=Math.min(e.maxHp,e.hp+e.maxHp*(Arts.grade(e)?.018:.16)*dt/late());}
    e.age+=dt;e.hit=Math.max(0,e.hit-dt);e.tempo=Math.max(0,e.tempo-dt);e.cool-=dt;e.skillClock-=dt;e.stun=Math.max(0,e.stun-dt);
    if(e.boss&&Duel.step(e,dt,kit)){if(e.campaignFinal)advanceMudang(e);return;}
    if(Arts.mine(e)&&Arts.step(e,dt,kit))return;
    if(e.stun>0)return;
    const threat=might(e);
    if(has(e,'regen'))e.hp=Math.min(e.maxHp,e.hp+e.maxHp*.012*dt/late());
    const nearby=units.filter(u=>u.hp>0).map(u=>({u,p:cell(u.slot)})).sort((a,b)=>dist(a.p,e)-dist(b.p,e));
    const target=nearby[0];
    if(e.skillClock<=0){
      e.skillClock=e.boss?Duel.skill(e):4.2;
      if(has(e,'aura'))for(const o of S.battle.enemies){if(o!==e&&dist(o,e)<125)o.tempo=3.1;}
      if(e.campaignFinal){
        if(e.phase===1){
          spawn({...FOES[2],name:'무당의 시근귀',key:'fast',campaignFamily:'시근귀'},e.x+24,e.y+7,true);
          fx(e.x,e.y-38,'hex',e.color,1.3);
        }else if(e.phase===2){
          for(const o of S.battle.enemies)if(o!==e&&dist(o,e)<150)o.tempo=2.4;
          fx(e.x,e.y-27,'hex','#cbafca',1.4);
        }else{
          for(const row of nearby.slice(0,2))if(dist(row.p,e)<485){row.u._slow=Math.max(row.u._slow||0,2.7*(1-(outcomes(row.u,e).resist||0)));fx(row.p.x,row.p.y-30,'slow','#b4c5b4',.9);}
        }
      }
      if(e.key==='summon'){spawn({...FOES[0],name:'상여 시귀'},e.x+34,e.y+10,true);fx(e.x,e.y-30,'hex',e.color,1);}
      if(e.key==='ooze'&&S.battle.fields.length<12){S.battle.fields.push({x:e.x-90,y:e.y,r:72,life:6});spawn(FOES[6],e.x+18,e.y-7,true);}
      if(e.key==='iceking'||e.key==='plague'){
        nearby.filter(x=>dist(x.p,e)<440).forEach(x=>{x.u._slow=3.2*(1-(outcomes(x.u,e).resist||0));fx(x.p.x,x.p.y-30,'slow','#a4d2ca',.72);});
      }
      if(e.key==='charge'||has(e,'siege'))e.tempo=2;
    }
    if(e.boss&&Duel.stands(e)){
      // It has planted its feet: small blows at whoever stands nearest while the next great one is on its way.
      if(target&&e.cool<=0){harmUnit(target.u,threat*Duel.rule.jabShare,e);fx(e.x,e.y-36,'ray',e.color,1,target.p.x,target.p.y-29);e.cool=Duel.rule.jab;}
      return;
    }
    const block=nearby.find(n=>closeTypes.includes(n.u.type)&&Math.abs(n.p.y-e.y)<32&&e.x>=n.p.x-9&&e.x<=n.p.x+39);
    const isRange=has(e,'ranged')||has(e,'slow');
    if(target && isRange && dist(target.p,e)<245 && e.cool<=0){
      harmUnit(target.u,threat,e);fx(e.x,e.y-36,'ray',e.color,1,target.p.x,target.p.y-29);
      if(has(e,'slow'))target.u._slow=3*(1-(outcomes(target.u,e).resist||0));e.cool=2.9;
    }
    if(block && !has(e,'siege') && e.key!=='charge'){
      if(e.cool<=0){
        harmUnit(block.u,threat,e);
        if(has(e,'frost'))block.u._slow=2.4*(1-(outcomes(block.u,e).resist||0));
        fx(e.x-8,e.y-26,'slash',e.color,.7,block.p.x,block.p.y-26);e.cool=1.15;
      }
    }else{
      const pace=(S.battle.verdict==='failed'?1.32:1)*((S.battle.wardTime||0)>0&&e.x<405?.60:1);
      e.x-=e.speed*(e.tempo>0?1.55:1)*(e.soaked>0?tune.jarSlow:1)*pace*Dosing.drag().foes*weatherPace*Battlefields.pace(e)*dt;
      if(target && dist(target.p,e)<29 && e.cool<=0){harmUnit(target.u,threat,e);e.cool=1.4;}
    }
    if(e.x<=142){
      if(e.boss){
        e.x=142;e.siegeClock=(e.siegeClock||0)-dt;
        if(e.siegeClock<=0){e.siegeClock=tune.siegeBeat;e.sieged=(e.sieged||0)+1;
          // Every blow lands harder than the last: a night that cannot be won does not drag on.
          strikeWall((tune.siegeBase+Math.min(tune.siegeCap,Math.round(threatWave()*tune.siegeGrow)))*(1+tune.siegeRise*(e.sieged-1)));fx(142,e.y-26,'explosion','#cc925f',1.3);}
      }else{
        e.gone=true;strikeWall((e.grade===2?tune.leakChief:e.elite?tune.leakElite:e.pack?tune.packLeak:e.tiny?tune.leakTiny:tune.leak)+(has(e,'siege')?tune.leakSiege:0));
        fx(142,e.y-26,'explosion','#cc925f',1);
      }
    }
  }
  // 기세: foes felled in quick succession lift the whole line. The 7th, 17th and 37th in a row bring golden, harder shots for a while.
  const MOMENTUM=[[7,3],[17,5],[37,7],[77,7]],LULL=2.6;
  function momentum(b){
    b.chain=b.elapsed-(b.chainAt??-9)<=LULL?(b.chain||0)+1:1;b.chainAt=b.elapsed;
    const step=MOMENTUM.find(m=>m[0]===b.chain)||(b.chain>77&&(b.chain-77)%40===0?[b.chain,7]:null);if(!step||Dosing.drag().spent)return;
    S.volleyBoost=Math.max(S.volleyBoost||0,step[1]);b.surges=(b.surges||0)+1;
    for(const u of S.units)if(u.slot>=0&&u.slot<9&&u.hp>0){const p=cell(u.slot);fx(p.x,p.y-20,'surge','#ffd679',1.2);}
    NightStage.surge(step[1]);
    // From the 37th on the whole village answers: every bow and gun on the wall goes off at once.
    if(step[0]>=37)b.volleyAt=b.elapsed+.35;
  }
  /* 전리품: 이름 있는 적은 쓰러지며 무언가를 떨군다. 무엇인지는 그때그때 다르고, 높은 자일수록 많이 떨군다. */
  const SPOILS=[['jar',37],['lamp',33],['wall',23],['all',7]];
  function spoils(b,e){
    const n=[0,1,2,3][Arts.grade(e)];if(!n)return;const got=new Set();
    for(let i=0;i<n;i++){let roll=rngn()*100;const [what]=SPOILS.find(([,k])=>(roll-=k)<0)||SPOILS[0];for(const w of what==='all'?['jar','lamp','wall']:[what])got.add(w);}
    // Seven jars in hand already: the lamps are filled instead, so what the reel shows is always what was given.
    if(got.has('jar')&&!Jars.gift(1)){got.delete('jar');got.add('lamp');}
    if(got.has('lamp')){b.charms=Math.max(b.charms??0,charmMax());b.charmClock=0;}
    if(got.has('wall'))S.wall=Math.min(S.maxWall,S.wall+S.maxWall*.07);
    CombatFX.spoil(e,[...got]);
  }
  function reap(b){
    const dead=b.enemies.filter(e=>e.hp<=0&&!e.gone);b.enemies=b.enemies.filter(e=>e.hp>0&&!e.gone);
    for(const e of dead){
      if((e.vanguard||e.elite&&!e.grade)&&b.verdict==='pending'){
        b.verdict='broken';notify(b,'총돌격 저지','선봉장 처치 · 후속 병력 가속 해제');
      }
      if(e.commanderNode){S.meta.commanderRecord=S.meta.commanderRecord||{};S.meta.commanderRecord[e.commanderNode]=S.wave;}
      if(e.campaignFinal)for(let j=0;j<8;j++)fx(e.x-16+j*4,e.y-10-j*7,'ash','#c3beb0',1.4);
      BossLines.fall(b,e);
      onKill(e);fx(e.x,e.y-25,'dissolve',e.color,1.1);CombatFX.kill(e);spoils(b,e);if(!e.tiny||e.pack)momentum(b);
      if(e.boss)b.bossFell=true;
      if((has(e,'split')||e.key==='ooze')&&!e.tiny){
        for(const off of [-11,11])spawn({...FOES[6],name:'작은 습체귀'},e.x+8,e.y+off,true);
      }
    }
  }
  function step(dt){
    const b=S.battle;if(!b||b.finished||S.phase!=='combat')return false;
    restorePlan(b);b.elapsed+=dt;
    if(!b.cock&&late()>1&&b.enemies.length){b.cock=true;notify(b,'첫닭이 웁니다','날이 새기 전에 끝을 봅니다 · 양쪽의 타격이 점점 커집니다');if(typeof sfx==='function')sfx('drum');}
    if(b.volleyAt&&b.elapsed>=b.volleyAt){b.volleyAt=0;barrage(1);if(typeof sfx==='function')sfx('cannon');}
    shadowTurn(b);
    if(S.phase!=='combat')return false;
    while(b.spawned<b.total&&b.plan[b.spawned].at<=b.elapsed)spawnWave(b.spawned++);
    const weather=climate();
    if((b.charms??CHARM_MAX)<charmMax()){b.charmClock=(b.charmClock||0)+dt;if(b.charmClock>=CHARM_TIME){b.charmClock=0;b.charms=(b.charms??0)+1;}}
    Captain.night();
    Battlefields.step(dt);wane(dt);supportTurn(b,dt);jarTurn(b);stormTurn(b,dt);Plans.salvo(b);updateHeroes(dt,b,weather.ally||1);updateShots(dt,b);reap(b);
    const next=b.plan[b.spawned];
    const signaled=b.plan.slice(b.spawned).find(ev=>ev.first);
    if(signaled&&signaled.at-b.elapsed<=4.5&&signaled.noticeAt==null)signaled.noticeAt=b.elapsed;
    // Each turn of a boss fight brings its next beat along; once the boss is down the rest come at once.
    if(kind()==='boss'&&next?.first&&!next.advanced){
      const chief=b.enemies.find(e=>e.boss),due=chief?Duel.act(chief)>next.group:!!b.bossFell;
      if(due){const shift=next.at-b.elapsed-1.5;if(shift>0)for(let i=b.spawned;i<b.total;i++)b.plan[i].at-=shift;next.advanced=true;}
    }
    if(kind()==='normal'&&next?.first&&!next.advanced&&!b.enemies.length){
      if(next.noticeAt==null)next.noticeAt=b.elapsed;
      // The warning is visible for at least 1.45 seconds in all; time already displayed counts.
      const wait=Math.max(.70,1.45-(b.elapsed-next.noticeAt));
      const shift=Math.max(0,next.at-b.elapsed-wait);
      for(let i=b.spawned;i<b.total;i++)b.plan[i].at-=shift;
      next.advanced=true;
    }
    if(b.verdict==='pending'&&b.elapsed>=tune.verdict){
      b.verdict='failed';
      notify(b,'총돌격 발동','선봉장 지휘 · 남은 주술귀 이동속도 +32%');
    }
    if(watches()>3&&!b.lastWatch&&b.spawned>0&&b.plan[b.spawned-1].group===watches()-1){
      b.lastWatch=true;notify(b,'오경 · 총공격','동트기 전 마지막 습격입니다. 버텨 내세요.');CombatFX.shake(.4);if(typeof sfx==='function')sfx('drum');
    }
    const alive=S.units.filter(u=>u.slot>=0&&u.slot<9&&u.hp>0);
    for(const e of [...b.enemies]){foeTurn(e,dt,alive,weather.enemy||1);if(S.phase!=='combat')break;}
    b.enemies=b.enemies.filter(e=>!e.gone);
    if(S.phase!=='combat')return false;
    for(const f of b.fields){f.life-=dt;for(const u of alive)if(dist(cell(u.slot),f)<f.r)u._slow=Math.max(u._slow,.45*(1-(outcomes(u,{rx:'평위산'}).resist||0)));}
    b.fields=b.fields.filter(f=>f.life>0);
    for(const f of b.fx)f.life-=dt;b.fx=b.fx.filter(f=>f.life>0);
    if(b.spawned>=b.total && !b.enemies.length && S.phase==='combat'){
      // The last foe is allowed to fall before the night closes and dawn replaces the field.
      if(!Number.isFinite(b.clearAt)){b.clearAt=b.elapsed+(b.bossFell?2.1:.9);if(!b.bossFell)CombatFX.finale();}
      if(b.elapsed>=b.clearAt){daybreak();b.finished=true;return true;}
    }
    return false;
  }
  // 벼랑 끝: the first time in a night that the gate is nearly gone, every lamp is lit again and the line strikes harder for a while.
  function rally(){
    const b=S.battle;if(b.rallied||S.phase!=='combat')return;
    b.rallied=true;b.charms=charmMax();b.charmClock=0;S.volleyBoost=Math.max(S.volleyBoost||0,7);
    relieve(true);
    for(const u of kit.line()){const p=cell(u.slot);heal(u,Roster.stats(u).hp*.17);fx(p.x,p.y-20,'surge','#ffd679',1.4);}
    CombatFX.announce('벼랑 끝','등불이 모두 켜지고 7초 동안 공격 +30%','#ffcf73',1.7);NightStage.surge(7);
  }
  function barrage(strength=1){
    const b=S.battle;if(!b||S.phase!=='combat')return;
    const raw=(22+threatWave()*2)*Math.max(1,Number(strength)||1);
    for(const e of b.enemies){damage(e,raw,.6);fx(e.x,e.y-20,'explosion','#f7cf7c',1.1);}
    if(b.enemies.length)CombatFX.shake(.55);
    reap(b);
  }
  function drawGrid(g,t){
    // The tall night shows no board lines: rings under the soldiers already mark who stands where.
    if(lens.tall)return;
    const isPrep=S.phase==='prep'&&(!S.day||S.day.stage==='camp');g.save();
    for(let slot=0;slot<9;slot++){
      const p=cell(slot),placed=S.units.find(u=>u.slot===slot);
      g.beginPath();g.moveTo(p.x-36,p.y-13);g.lineTo(p.x+26,p.y-16);g.lineTo(p.x+36,p.y+12);g.lineTo(p.x-25,p.y+16);g.closePath();
      const selected=isPrep&&S.rosterSelected===slot;
      g.fillStyle=selected?'rgba(244,206,115,.35)':placed?'rgba(184,201,148,.14)':'rgba(216,219,173,.06)';g.fill();
      g.lineWidth=selected?2.4:isPrep?1.4:.95;g.strokeStyle=selected?'#ffe5a5':placed?'rgba(211,218,166,.69)':isPrep?'rgba(210,218,182,.39)':'rgba(188,203,169,.2)';
      g.setLineDash(placed?[]:[3,4]);g.stroke();g.setLineDash([]);
      if(isPrep&&!placed){
        line(g,[[p.x-3,p.y],[p.x+3,p.y-1]],'rgba(226,224,177,.56)',1.2);line(g,[[p.x,p.y-3],[p.x+1,p.y+3]],'rgba(226,224,177,.56)',1.2);
      }
    }
    g.restore();
  }
  const light=(g,x,y,r,color,a,ry)=>{if(!CombatFX.thrifty())NightScene.glow(g,x,y,r,color,a,ry);};
  // A lamp flame in flight: a warm drop with a white heart.
  function gleam(g,color='#ffe9a8'){
    path(g,'M0 -9Q1 -4 4.2 -.6 6.6 5.6 0 6.4 -6.6 5.6 -4.2 -.6 -1 -4 0 -9Z',color);
    path(g,'M0 -4Q.6 -1 2.4 1 3.6 4.8 0 5.2 -3.6 4.8 -2.4 1 -.6 -1 0 -4Z','#fffdf0');
  }
  let blasts=1;
  // x,y and x2,y2 arrive in drawing coordinates; a flash is ink shapes with light added on top.
  function drawFX(g,f,x,y,x2,y2){
    const k=lens.k,dx=x2-x,dy=y2-y;let t=clamp(1-f.life/f.max,0,1),s=Math.min(f.size||1,lens.tall?f.kind==='slash'?1.05:f.kind==='brew'?9:1.5:9)*k*(f.hand?1:hush(x2??x,y2??y));
    // A salvo walks across the field from the wall outward, no two bursts alike, instead of a dozen flashes in one frame.
    if(f.kind==='explosion'&&blasts>3){const odd=(f.x*.137+f.y*.311)%1,late=clamp((f.x-280)/560,0,1)*.3+odd*.1;if(t<late)return;t=(t-late)/(1-late);s*=.7+.66*((f.x*.071+f.y*.193)%1);}
    const out=1-t;
    g.save();g.globalAlpha=out;g.translate(x,y);
    if(f.kind==='muzzle'){
      light(g,8*s,0,(34+26*t)*s,f.color,.95*out*out);
      g.save();g.scale(s*(.75+.7*t)*1.75,s*(.75+.7*t)*.82);
      path(g,'M-2 -3L-7 -9 0 -5 2 -13 5 -4 14 -7 8 -1 17 1 7 3 10 8 3 5 0 12 -2 4 -7 6 -4 1 -11 -2Z',f.color);
      ellipse(g,3,0,5,3,'#fff6da');g.restore();
      for(let i=0;i<3;i++){
        g.globalAlpha=out*.34;ellipse(g,(10+i*7+t*(18+i*9))*s,(-2-i*3-t*(9+i*5))*s,(3.4+7*t+i)*s,(2.8+5.4*t+i*.7)*s,i%2?'#cfc7ae':'#8f9084');
      }
      g.globalAlpha=out;for(let i=0;i<4;i++){const a=(i-1.5)*.26,r=(15+30*t)*s;line(g,[[Math.cos(a)*r*.6,Math.sin(a)*r*.6],[Math.cos(a)*r,Math.sin(a)*r]],'#ffe9b0',1.2);}
    }else if(f.kind==='impact'){
      light(g,0,0,(20+16*t)*s,f.color,.9*out);
      g.save();g.scale(s*(.6+t*.9),s*(.6+t*.9));
      path(g,'M-2 -3L-7 -9 0 -5 2 -13 5 -4 14 -7 8 -1 17 1 7 3 10 8 3 5 0 12 -2 4 -7 6 -4 1 -11 -2Z',f.color);ellipse(g,1,0,4,3,'#fff6da');g.restore();
      for(let i=0;i<6;i++){const a=i*TAU/6+(f.x%7),r=(8+26*t)*s;line(g,[[Math.cos(a)*r*.62,Math.sin(a)*r*.62],[Math.cos(a)*r,Math.sin(a)*r+t*t*9*s]],i%2?'#fff0c4':f.color,1.5*out+.4);}
    }else if(f.kind==='explosion'){
      // Drawn like the figures: a torn burst with an ink edge, then rolling smoke. Light is shared out, so ten at once do not bleach the field.
      const n=Math.max(1,blasts),dim=1/Math.sqrt(n),seed=(f.x*7+f.y*3)%97,rough=i=>.5+.5*Math.sin(seed+i*12.9898+Math.sin(i*78.2));
      light(g,0,-4*s,(50+30*t)*s,f.color,.95*out*out*dim);light(g,0,2*s,(62+26*t)*s,'#ff8a3a',.42*out*dim,(22+9*t)*s);
      const grow=1-(1-t)**3;
      // Smoke is one cloud, not seven discs: all the ink first, then all the bodies. It thins by shrinking, never by going glassy.
      const puffs=[];for(let j=0,m=n>3?5:8;j<m;j++){const a=j*TAU/m+seed,r=(4+19*grow)*s,q=(5+7*grow*(.6+.7*rough(j+9)))*s*clamp((1-t)/.62,0,1)**.8;puffs.push([Math.cos(a)*r,Math.sin(a)*r*.56-(4+26*t)*s*(.4+.7*rough(j)),q,j]);}
      // Under a salvo the smoke is only dust in the air, or the field turns into a heap of balls.
      if(n>3){g.globalAlpha=clamp(out*2,0,1)*.3;for(const [px,py,q,j] of puffs)ellipse(g,px*1.25,py,q*1.5,q*1.05,j%2?'#6b5c4b':'#3a322b');}
      else{
        g.globalAlpha=clamp(out*2.6,0,1)*.94;
        for(const [px,py,q] of puffs)ellipse(g,px,py+.6*s,q+1.7*k,q*.9+1.7*k,'#120e0c');
        for(const [px,py,q,j] of puffs)ellipse(g,px,py,q,q*.9,j%2?'#4b433b':'#40392f');
        for(const [px,py,q] of puffs)ellipse(g,px-q*.2,py-q*.28,q*.56,q*.42,t<.34?'#b8703a':'#6d6358');
      }
      const hot=clamp(1-t/.46,0,1);
      if(hot>0){
        const m=2*(7+Math.floor(rough(50)*5)),burst=(size,fill,edge)=>{g.beginPath();for(let i=0;i<m;i++){const a=(i+(rough(i+20)-.5)*.7)*TAU/m+seed,r=size*(i%2?.5+.2*rough(i):.66+.72*rough(i)**1.6);g.lineTo(Math.cos(a)*r*1.12,Math.sin(a)*r*.86-5*s);}g.closePath();g.fillStyle=fill;g.fill();if(edge){g.lineWidth=1.7*k;g.strokeStyle=edge;g.stroke();}};
        const size=(13+17*grow)*s*(.45+.55*hot);g.globalAlpha=clamp(hot*2.4,0,1);
        if(n>3){
          // Each shell of a salvo throws up fire and earth, widest at the ground.
          const up=(w,h,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(-w,5*s);for(let i=1;i<9;i++){const x=i/9*2-1;g.lineTo(x*w*(.9+.3*rough(i+30)),5*s-h*(1-x*x)*(i%2?.45+.3*rough(i):.75+.45*rough(i)));}g.lineTo(w,5*s);g.quadraticCurveTo(0,9*s,-w,5*s);g.fill();};
          light(g,0,-6*s,size*1.7,'#ff8a3a',.55*hot);up(size*.92,size*1.9,'#5a2f1a');up(size*.7,size*1.45,'#e0622a');up(size*.44,size*.95,'#ffc25a');up(size*.2,size*.5,'#fff3cf');
        }else{burst(size,'#e4652a','#2a120a');burst(size*.7,'#ffb443');burst(size*.4,'#fff0c4');}
      }
      g.globalAlpha=out;
      for(let j=0;j<9;j++){const a=-Math.PI*(.04+.115*j),r=(11+(44+24*rough(j))*grow)*s,fall=t*t*52*s;line(g,[[Math.cos(a)*r*.82,Math.sin(a)*r*.82+fall*.8],[Math.cos(a)*r,Math.sin(a)*r+fall]],j%3?'#ffcf86':f.color,1.9*out+.4);}
    }else if(f.kind==='slash'){
      // The cut itself: a crescent left hanging in the air where the blade passed.
      const a=Math.atan2(dy,dx),r=(20+9*t)*s;
      g.translate(dx,dy);light(g,0,0,32*s,f.color,.75*out);g.rotate(a-.5+t*.5);g.scale(1,.86);
      for(const [back,alpha,tone] of [[1.4,.3,f.color],[.6,.75,f.color],[.22,1,'#fffbe8']]){
        // Both arcs share their end points, so each crescent closes to a sharp tip.
        const cx=r*(Math.cos(1.32)+back),cy=r*Math.sin(1.32),R=Math.hypot(cx,cy),phi=Math.atan2(cy,cx);
        g.globalAlpha=out*alpha;g.fillStyle=tone;g.beginPath();g.arc(0,0,r,-1.32,1.32);g.arc(-r*back,0,R,phi,-phi,true);g.closePath();g.fill();
      }
    }else if(f.kind==='ray'){
      g.lineCap='round';
      line(g,[[0,0],[dx,dy]],NightScene.fade(f.color,.22),7*s);line(g,[[0,0],[dx,dy]],NightScene.fade(f.color,.6),2.8*s);line(g,[[0,0],[dx,dy]],'#fffbe6',1.05*s);
      light(g,dx,dy,24*s,f.color,.9*out);light(g,0,0,16*s,f.color,.6*out);
    }else if(f.kind==='prayer'){
      // A flame rises from the viewer's hand; where it lands, lamplight spreads and the dark thins overhead.
      const fly=clamp(t/.3,0,1),e=1-(1-fly)*(1-fly);
      if(fly<1){
        g.globalAlpha=1;const px=dx*e,py=dy*e-Math.sin(Math.PI*e)*26*k;
        for(let i=1;i<4;i++){const b=Math.max(0,e-i*.08);light(g,dx*b,dy*b-Math.sin(Math.PI*b)*26*k,(13-i*2)*k,'#ffcf6a',.5-.1*i);}
        g.translate(px,py);const z=(1.9-.7*e)*k;g.scale(z,z);gleam(g);
      }else{
        const q=(t-.3)/.7,o=1-q;g.translate(dx,dy);
        light(g,0,0,(46+22*q)*s,'#ffc65c',1.1*o*o);
        shaft(g,(12+5*q)*s,(26+8*q)*s,-150*s,22*s,.55*o);
        radiance(g,(17+15*q)*s,q*.5,'#ffe08f',Math.min(1,1.5*o));
        for(let i=0;i<5;i++){const a=i*2.4,r=(2.2-1.2*q)*s;light(g,Math.cos(a)*(8+22*q)*s,(12+Math.sin(a)*8-34*q)*s,r*3,'#fff1c0',o);}
      }
    }else if(f.kind==='jar'){
      // A clay jar tumbles over in a high arc, steam streaming from its cloth lid.
      const at=q=>[dx*q,dy*q-Math.sin(Math.PI*q)*(lens.tall?92:64)*k],[px,py]=at(t);g.globalAlpha=1;
      ellipse(g,dx,dy,(10+16*t)*k,(4+6*t)*lens.flat*k,'rgba(8,12,11,'+(.2+.25*t)+')');
      for(let i=1;i<6;i++){const [qx,qy]=at(Math.max(0,t-i*.06));g.globalAlpha=.42-.06*i;ellipse(g,qx,qy,(6.4-i*.8)*k,(5.4-i*.7)*k,'#d8ccb0');}
      g.globalAlpha=1;light(g,px,py,26*k,'#ffb765',.6);g.translate(px,py);g.rotate(t*7.3);pot(g,(1.55-.35*t)*k);
    }else if(f.kind==='brew'){
      // It bursts: hot broth on the ground, a ring of steam and shards of clay thrown out of it.
      const e=1-(1-t)*(1-t),R=tune.jarWide,flat=(lens.gy(207+tune.jarDeep)-lens.gy(207))/R;
      light(g,0,-6*s,(86+30*t)*s,'#ff9d4a',1.2*out*out);
      g.globalAlpha=.55*out;ellipse(g,0,2*s,R*(.45+.55*e),R*flat*(.45+.55*e),'#8a4a22');g.globalAlpha=.5*out;ellipse(g,-4*s,0,R*.7*e,R*.7*flat*e,'#d98d4a');
      g.globalAlpha=out;g.strokeStyle='#ffe9bf';g.lineWidth=(4*out+.6)*k;g.beginPath();g.ellipse(0,0,R*e,R*flat*e,0,0,TAU);g.stroke();
      for(let i=0;i<9;i++){const a=i*TAU/9+.4,r=R*(.2+.62*e);g.globalAlpha=out*.6;ellipse(g,Math.cos(a)*r,Math.sin(a)*r*flat-(16+34*t+i%3*7)*t*s,(8+13*t)*s,(7+11*t)*s,i%2?'#fbf1d8':'#dccfb0');}
      g.globalAlpha=Math.min(1,out*1.6);
      for(let i=0;i<7;i++){const a=-Math.PI*(.06+.147*i),r=(12+62*e)*s,fall=t*t*58*s;g.save();g.translate(Math.cos(a)*r,Math.sin(a)*r*.9+fall);g.rotate(i*2+t*9);path(g,'M-4 -3L3 -4 5 2 -2 4Z',i%2?'#a55c34':'#7c4024','#24120a',1);g.restore();}
      if(t<.3){const q=1-t/.3;ellipse(g,0,-8*s,17*q*s,13*q*s,'#fff0cc');}
    }else if(f.kind==='grace'){
      light(g,0,0,(24+22*t)*s,f.color,.7*out);radiance(g,(11+13*t)*s,t*.5,f.color,out);
    }else if(f.kind==='hex'){
      // The sorcerers' side: a turning octagram with paper charms flung out of it.
      light(g,0,0,(24+22*t)*s,f.color,.7*out);octagram(g,(11+17*t)*s,t*1.9,f.color,out);
      for(let i=0;i<4;i++){const a=i*TAU/4+.5+t*1.6,r=(8+20*t)*s;g.save();g.globalAlpha=out;g.translate(Math.cos(a)*r,Math.sin(a)*r*.8);g.rotate(a*.4+t*2);g.scale(.62*s,.62*s);charm(g);g.restore();}
    }else if(f.kind==='surge'){
      light(g,0,0,(24+22*t)*s,f.color,.7*out);ripple(g,(9+17*t)*s,t*1.9,f.color,out);
      for(let i=0;i<4;i++)line(g,[[(i*7-10)*s,(3-i*2)*s],[(i*7-10)*s,(3-i*2-16*t)*s]],f.color,1.2);
    }else if(f.kind==='ash'){
      for(let i=0;i<6;i++){
        const px=(Math.sin(i*9.3)*4+t*(12+i*3))*k,py=-t*(16+i*4)*k;
        ellipse(g,px,py,(1.1+.9*out)*k,(1.5+.9*out)*k,i%2?f.color:'#585b50',i*1.3);
      }
    }else if(f.kind==='dissolve'){
      // The sickness leaves as smoke; what was a person's breath rises out of it.
      for(let i=0;i<7;i++){const a=i*2.9;g.globalAlpha=out*.75;ellipse(g,Math.cos(a)*t*22*s,(-t*24+Math.sin(a)*t*10)*s,(4+7*t)*s,(3+5*t)*s,i%2?'#23302b':NightScene.fade('#3c4a43',.9));}
      g.globalAlpha=out;light(g,0,-34*t*s,(17+9*t)*s,f.color,.8*out);
      for(let i=0;i<3;i++){const a=t*5+i*2.1;light(g,Math.sin(a)*(9+7*t)*s,(-14-46*t-i*6)*s,(7-2*t)*s,'#c8ffe6',.9*out);}
    }else{
      g.strokeStyle=f.color;g.lineWidth=1.6*k;g.beginPath();g.ellipse(0,0,(5+16*t)*s,(6+20*t)*s,0,0,TAU);g.stroke();
      for(let i=0;i<3;i++)line(g,[[(i*6-8)*k,(2-i*3)*k],[(i*6-8)*k,(2-i*3-t*12)*k]],f.color,1.1);
    }
    g.restore();
  }
  // The jar in flight: brown clay, a cloth lid tied with a red cord.
  function pot(g,z){
    // An earthen jar in the figures' own hand: heavy ink, two flat browns, a few dry strokes, a cloth lid tied with cord.
    g.scale(z,z);path(g,'M-6.4 -6Q-12.4 -2.6 -11.6 3.4Q-10.6 11.4 -.6 11.8Q10.8 11.8 11.7 3Q12 -3 6.2 -6Z','#6a4c36','#100a07',1.9);
    path(g,'M3 -5.4Q8.8 -1 7.4 5.4Q5.6 10.4 -1.6 11Q10.2 11.6 11 3Q11.2 -2.6 6 -5.6Z','#46301f');
    path(g,'M-8.8 -.6Q-9.6 4 -6.6 7.4M-6.2 -2.2Q-7.2 1.4 -5.8 4.4M-2 8.8Q1 9.8 4 8.6',null,'#9a7a58',.9);
    path(g,'M-7.4 -9.4Q-3 -11.6 1 -10.4Q5 -11.4 7.6 -9.2L8.8 -4.4Q5.6 -5.6 3.2 -3.9Q0 -5 -3 -3.8Q-5.8 -5.2 -8.8 -4.2Z','#bfb08c','#100a07',1.5);
    path(g,'M-4 -9.4L-4.8 -5.4M.6 -9.6L.6 -5M4.8 -9L5.6 -5.6',null,'#6f6248',.7);line(g,[[-7.8,-6.4],[-2,-5.6],[3,-6],[8.2,-6.5]],'#7b3524',1.5);
  }
  // Lamplight: a small flame in a soft ring with twelve short rays. Every help the defenders receive wears it.
  function radiance(g,r,turn,color,alpha){
    g.save();g.globalAlpha=alpha;g.lineCap='round';
    g.save();g.scale(r*.075,r*.075);gleam(g,color);g.restore();
    g.globalAlpha=alpha*.5;g.strokeStyle=color;g.lineWidth=Math.max(.7,r*.05);g.beginPath();g.arc(0,0,r*.76,0,TAU);g.stroke();
    g.globalAlpha=alpha*.8;g.rotate(turn);
    for(let i=0;i<12;i++){const a=(i+.5)*TAU/12,far=i%2?1.12:1.3;line(g,[[Math.cos(a)*r*.92,Math.sin(a)*r*.92],[Math.cos(a)*r*far,Math.sin(a)*r*far]],color,Math.max(.7,r*.06));}
    g.restore();
  }
  // A shaft of light from above: a soft cone with a bright core.
  function shaft(g,top,foot,up,down,alpha){
    if(CombatFX.thrifty()||typeof g.createLinearGradient!=='function')return;
    g.save();g.globalAlpha=1;
    for(const [k,a] of [[1,.34],[.45,.5]]){
      const w=g.createLinearGradient(0,up,0,down);w.addColorStop(0,'rgba(255,236,178,0)');w.addColorStop(.45,'rgba(255,236,178,'+a*alpha*.7+')');w.addColorStop(.86,'rgba(255,244,208,'+a*alpha+')');w.addColorStop(1,'rgba(255,244,208,0)');
      g.fillStyle=w;g.beginPath();g.moveTo(-top*k,up);g.lineTo(top*k,up);g.lineTo(foot*k,down);g.lineTo(-foot*k,down);g.closePath();g.fill();
    }
    g.restore();
  }
  // A sorcerer's paper charm: yellow slip, red brush marks that are no real letters.
  function charm(g){
    path(g,'M-4 -7.5L4 -7.5 4 7.5 -4 7.5Z','#ecc868','#4a3014',1);
    line(g,[[-2,-5],[2,-5],[0,-5],[0,-1],[-2.2,1],[2.2,1]],'#b22c22',1.1);line(g,[[0,1],[0,5.4]],'#b22c22',1.1);line(g,[[-1.8,3],[1.8,3.6]],'#b22c22',1);
  }
  // Two rings around an eight-pointed star, turning against each other. Only foes cast it.
  function octagram(g,r,turn,color,alpha){
    g.save();g.globalAlpha=alpha;g.strokeStyle=color;g.lineWidth=Math.max(.8,r*.07);
    g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();g.lineWidth*=.6;g.beginPath();g.arc(0,0,r*.76,0,TAU);g.stroke();
    g.rotate(turn);g.beginPath();
    for(let i=0;i<8;i++){const a=i*3*TAU/8,px=Math.cos(a)*r*.74,py=Math.sin(a)*r*.74;i?g.lineTo(px,py):g.moveTo(px,py);}
    g.closePath();g.stroke();g.restore();
  }
  // Two rings and eight ticks: a drum order.
  function ripple(g,r,turn,color,alpha){
    g.save();g.globalAlpha=alpha;g.strokeStyle=color;g.lineWidth=Math.max(.8,r*.07);
    g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();g.lineWidth*=.6;g.beginPath();g.arc(0,0,r*.72,0,TAU);g.stroke();
    g.rotate(-turn);
    for(let i=0;i<8;i++){const a=i*TAU/8;g.beginPath();g.moveTo(Math.cos(a)*r*.8,Math.sin(a)*r*.8);g.lineTo(Math.cos(a)*r*.94,Math.sin(a)*r*.94);g.stroke();}
    g.restore();
  }
  function drawSignals(g,b,t){
    const since=b.elapsed,near=(b.plan||[]).slice(b.spawned).find(ev=>ev.first),row=n=>lens.gy(207+n*47),k=lens.k,fl=lens.flat,right=lens.tall?lens.f.left+lens.f.span:869;
    g.save();
    const raid=raidStatus();
    if(raid){
      const ry=row(raid.lane);
      g.globalAlpha=(raid.open?.78:.38)+.12*Math.sin(t*5);
      ellipse(g,167,ry,22*k,7*fl*k,'#774254');light(g,167,ry,46*k,'#e0607a',.5+.2*Math.sin(t*5),20*fl);
      g.strokeStyle='#e4a6a2';g.lineWidth=2;g.beginPath();g.ellipse(167,ry,24*k,8*fl*k,0,0,TAU);g.stroke();
      line(g,[[166,ry+2],[158,ry-8],[166,ry-17],[174,ry-8],[166,ry+2]],'#f1c4ac',2);
      g.globalAlpha=1;
    }
    const lane=activeLane(b);
    if(lane>=0){
      const y=row(lane)+3,h=lens.tall?26:0;
      g.globalAlpha=.34+.09*Math.sin(t*5);
      const fade=g.createLinearGradient(170,0,right,0);fade.addColorStop(0,'#ffcf7a');fade.addColorStop(1,'rgba(231,196,121,0)');
      g.fillStyle=fade;g.beginPath();g.moveTo(164,y+7-h);g.lineTo(right,y-4-h);g.lineTo(right-21,y+11+h*.6);g.lineTo(151,y+21+h*.6);g.closePath();g.fill();
      g.globalAlpha=.9;
      for(let i=0;i<4;i++){const x=230+((t*95+i*90)%360);g.globalAlpha=.85*(1-(x-230)/360);line(g,[[x,y-6],[x+11,y+4],[x,y+14]],'#ffe2a0',2.4);}
      g.globalAlpha=1;
    }
    if(near&&(near.noticeAt!=null||near.at-since<=3)){
      const y=row(near.lane),x=lens.tall?Math.min(near.x,right-34):near.x,breath=.5+.3*Math.sin(t*7),hot=near.near?'#ff7c5c':'#f0b566';
      light(g,x,y,64*k,hot,.55*breath,24*fl);
      g.globalAlpha=breath;
      g.strokeStyle=near.near?'#ff9977':'#e5bb7c';g.lineWidth=2.4;
      g.beginPath();g.ellipse(x,y,(23+clamp(3-near.at+since,0,3)*6)*k,9*fl*k*.8,0,0,TAU);g.stroke();
      for(let i=0;i<3;i++){const q=(t*1.7+i*.33)%1,ax=x-20*k-q*46;g.globalAlpha=breath*(1-q);line(g,[[ax+9,y-10],[ax,y],[ax+9,y+10]],'#ffd29e',2.6);}
      g.globalAlpha=1;
    }
    if(b.wardTime>0){
      // A curtain of light stands along the wall while the ward holds.
      const y0=lens.gy(188),y1=lens.gy(312),x=y=>lens.tall?NightScene.wallX(lens.f,y)+22*k:148,flare=.75+.2*Math.sin(t*4),fadeOut=clamp(b.wardTime/1.2,0,1);
      g.globalAlpha=fadeOut;
      light(g,(x(y0)+x(y1))/2,(y0+y1)/2,70*k,'#8fe6a4',.5*flare,(y1-y0)*.62);
      g.globalAlpha=.65*flare*fadeOut;
      const mid=(y0+y1)/2,bow=26*k;
      g.beginPath();g.moveTo(x(y0)-4,y0);g.quadraticCurveTo(x(mid)-4+bow,mid,x(y1)-4,y1);g.quadraticCurveTo(x(mid)+bow+15*k,mid,x(y0)-4,y0);g.closePath();
      g.fillStyle='rgba(158,232,180,.34)';g.fill();g.strokeStyle='#d6f7cf';g.lineWidth=1.8;g.stroke();
      for(let i=0;i<3;i++){const y=lens.gy(216+i*32),cx=x(y)+bow*.62;g.save();g.translate(cx,y);radiance(g,(lens.tall?12:8)*k,t*(i%2?-.4:.4),'#dcf5c0',.9*fadeOut);g.restore();}
      g.globalAlpha=1;
    }
    if(b.gunTime>0&&b.gunStock>0){
      g.save();g.translate(lens.tall?NightScene.wallX(lens.f,lens.gy(281))+30*k:170,lens.gy(265)+(lens.tall?10:0));g.scale(k*1.1,k*1.1);g.globalAlpha=.95;
      ellipse(g,1,0,19,5*fl*.7,'rgba(8,14,13,.5)');light(g,14,-18,34,'#ffb757',.28+.12*Math.sin(t*6));
      path(g,'M-14 -9l8-12 5 1 12-5 2 6-17 8-4 5Z','#d5b984','#756c4c',1.4);
      path(g,'M-7 -15l23-11 4 5-24 12Z','#495b4e','#e7cc9b',1.6);
      ellipse(g,-2,-6,5,5,'#9b865f');ellipse(g,-2,-6,2,2,'#3f4438');
      line(g,[[-13,-6],[-13,-32]],'#c9a66d',1.5);
      path(g,'M-12 -32l11 2-3 7-8-1Z','#b36b49','#e0c798',.75);g.restore();
    }
    if(Jars.holding()){
      // With a jar in hand, the ground under the thickest crowd is marked.
      const c=crowd();
      if(c){const y=lens.gy(c.y),r=tune.jarWide*(1+.04*Math.sin(t*6)),flat=(lens.gy(c.y+tune.jarDeep)-y)/tune.jarWide;
        g.save();g.translate(c.x,y);g.globalAlpha=.2;ellipse(g,0,0,r,r*flat,'#ffb765');g.globalAlpha=.95;g.strokeStyle='#ffe3a6';g.lineWidth=2.6;g.setLineDash([11,8]);g.lineDashOffset=-t*30;
        g.beginPath();g.ellipse(0,0,r,r*flat,0,0,TAU);g.stroke();g.setLineDash([]);g.restore();}
    }
    g.restore();
  }
  function skyWash(g,weather,stage){
    if(stage){
      g.save();g.globalCompositeOperation='screen';
      const dawn=stage==='intel'||stage==='weather';
      const grad=g.createLinearGradient(0,0,100,H);
      grad.addColorStop(0,stage==='camp'?'rgba(219,132,80,.34)':dawn?'rgba(224,192,137,.32)':'rgba(181,199,153,.33)');
      grad.addColorStop(1,'rgba(176,173,126,.10)');
      g.fillStyle=grad;g.fillRect(0,0,W,H);g.restore();
    }else{
      // Only the landscape is washed in indigo. People, tracers and warnings retain their contrast.
      g.save();g.globalCompositeOperation='multiply';
      const shade=g.createLinearGradient(0,0,0,H);
      shade.addColorStop(0,'#586d84');shade.addColorStop(.62,'#829899');shade.addColorStop(1,'#9ba9a3');
      g.fillStyle=shade;g.fillRect(0,0,W,H);g.restore();
      if(CampaignScenery.profile(Campaign.nodeId()).key==='rural'){
      const mx=W*.704,my=H*.176;
      glow(g,mx,my,43,'rgba(209,220,187,.22)');
      ellipse(g,mx,my,26.1,24.6,'#c2cbb8');
      ellipse(g,mx-3,my-1,23.9,22.6,'#d7d9be');
      line(g,[[mx-29,my+5],[mx-3,my+4],[mx+24,my+5]],'rgba(107,136,144,.55)',1.9);
      line(g,[[mx-23,my+12],[mx-4,my+11],[mx+18,my+12]],'rgba(115,142,149,.5)',1.4);
      }
      for(const x of [16,154]){glow(g,x,154,19,'rgba(223,175,95,.55)');ellipse(g,x,154,2.3,3.1,'#f4cd89');}
    }
    const washes={snow:'rgba(140,177,191,.13)',flood:'rgba(59,106,122,.18)',drought:'rgba(198,122,69,.12)',rain:'rgba(66,116,132,.13)',frost:'rgba(171,207,208,.10)',bumper:'rgba(208,175,90,.06)'};
    if(washes[weather.id]){g.fillStyle=washes[weather.id];g.fillRect(0,0,W,H);}
  }
  function drawWeather(g,id,t,box=null){
    if(id==='clear'||!id)return;
    // The flat field covers itself; the tall night covers whatever its camera shows, with larger drops.
    const X=box?box.x:0,Y=box?box.y:0,w=box?box.w:W,h=box?box.h:H,more=box?2.1:1,k=box?1.7:1;
    g.save();
    if(id==='rain'||id==='flood'){
      const heavy=id==='flood',n=Math.round((heavy?39:22)*more),fall=(heavy?158:125)*(box?3.4:1);
      g.strokeStyle=heavy?'rgba(190,218,217,.38)':'rgba(202,221,212,.36)';g.lineWidth=(heavy?1.5:1)*(box?1.3:1);g.beginPath();
      for(let i=0;i<n;i++){
        const x=((i*142.7-t*36)%(w+45)+w+45)%(w+45)-12+X,y=(i*77.3+t*(fall+i%6*4))%(h+14)-7+Y;
        g.moveTo(x,y);g.lineTo(x-(heavy?5:3)*k,y+(heavy?13:9)*k*(box?1.8:1));
      }
      g.stroke();
      if(heavy||box){for(let i=0;i<(box?9:6);i++){const q=(t*1.3+i*.37)%1;g.strokeStyle='rgba(174,206,210,'+(.34*(1-q)).toFixed(3)+')';g.lineWidth=1.1;g.beginPath();
        if(box)g.ellipse(X+((i*211+Math.floor(t*1.3+i*.37)*97)%w),lens.gy(214+(i*53+Math.floor(t*1.3+i*.37)*31)%104),4+13*q,(4+13*q)*.5,0,0,TAU);
        else g.ellipse(282+i*106,318+i%3*7,17+6*Math.sin(t*2+i),2,0,0,TAU);g.stroke();}}
    }else if(id==='snow'||id==='frost'){
      const n=Math.round((id==='snow'?30:14)*more);
      for(let i=0;i<n;i++){
        const x=(i*143.6+18*Math.sin(t*.6+i))%w+X,y=(39+i*89+t*(id==='snow'?26:9)*(box?1.7+i%3*.5:1))%(h+12)+Y;
        ellipse(g,x,y,(1+i%3*.5)*k,(1+i%2*.4)*k,'rgba(224,239,229,.68)');
      }
    }else if(id==='drought'||id==='bumper'){
      g.strokeStyle=id==='drought'?'rgba(216,176,124,.34)':'rgba(229,206,134,.58)';g.lineWidth=1.6;g.beginPath();
      for(let i=0;i<Math.round(12*more);i++){
        const x=(i*84.3+t*19)%(w+20)-10+X,y=Y+(box?h*.3:92)+(i*44)%(box?h*.6:222)+4*Math.sin(t+i);
        g.moveTo(x,y);g.quadraticCurveTo(x+3*k,y-3*k,x+7*k,y-2*k);
      }
      g.stroke();
    }
    g.restore();
  }
  function back(g){
    CampaignScenery.background(g,Campaign.nodeId(),()=>{
      if(!scenery)scenery=buildScenery();g.drawImage(scenery,0,0,W,H);
    });
  }
  const motionPreference=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  // CSS px per field unit and the visible window of the 900x350 field.
  // Near 900:350 the field fills the box exactly. Wider strips (phone dawn stages are ~4:1) keep one
  // scale (within a barely visible 10% squeeze) so the pharmacy, sun and figures stay round,
  // and crop sky above the formation instead.
  const FIELD_FLOOR=328,SQUEEZE=1.1;
  function view(w,h){
    const sx=w/W,sy=h/H,ratio=sx/sy;
    if(!(w>0&&h>0)||(ratio<=SQUEEZE&&ratio>=1/SQUEEZE))return {sx,sy,x:0,y:0};
    if(ratio>1){const ky=sx/SQUEEZE,shown=h/ky;return {sx,sy:ky,x:0,y:clamp(FIELD_FLOOR-shown,0,H-shown)};}
    // Tall boxes (the phone night field) crop the sides, keeping more of the pharmacy wall than of the
    // spawn edge: foes walk in from off screen, but the fight at the wall stays in view.
    const kx=sy/SQUEEZE,shown=w/kx;return {sx:kx,sy,x:(W-shown)*.4,y:0};
  }
  // Phones are 2.6x-3.5x screens: a 2x buffer is stretched by the browser and the ink art goes soft.
  // Draw at the real density up to 3x, inside a pixel budget (a full 3x phone night field) so big tablets do not pay for it.
  const PIXEL_BUDGET=6.6e5;
  function fieldDpr(rect){
    const device=window.devicePixelRatio||1,cap=S.meta.graphics==='economy'?1.75:3;
    const fit=Math.sqrt(PIXEL_BUDGET/Math.max(1,rect.width*rect.height));
    return Math.max(1,Math.min(cap,device,Math.max(2,fit)));
  }
  // The painted landscape, its scenery and the sky wash only change with the region, weather, stage or
  // screen size, yet filling them cost about two thirds of each phone frame. They are painted once into
  // a layer at screen resolution and copied every frame; figures, shots and effects stay live on top.
  let layer=null,layerKey='';
  function stage(cw,ch,dpr,v,weather,wash){
    if(typeof document==='undefined'||!document.createElement)return null;
    const key=[cw,ch,dpr,v.x,v.y,v.sx,v.sy,Campaign.nodeId(),CampaignScenery.profile(Campaign.nodeId()).key,weather.id,wash||'',S.phase].join();
    if(layer&&key===layerKey)return layer;
    if(!layer)layer=document.createElement('canvas');
    if(!layer.getContext)return null;
    layer.width=cw;layer.height=ch;
    const g=layer.getContext('2d');if(!g)return null;
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.setTransform(v.sx*dpr,0,0,v.sy*dpr,-v.x*v.sx*dpr,-v.y*v.sy*dpr);
    g.lineCap='round';g.lineJoin='round';
    back(g);CampaignScenery.paint(g,Campaign.nodeId(),path,line);skyWash(g,weather,wash);
    layerKey=key;
    return layer;
  }
  // Pictures that finish loading, and region changes, repaint the layer on the next frame.
  function dropLayer(){layerKey='';if(typeof NightScene!=='undefined')NightScene.drop();}
  let fieldInverse=null;
  // Render-only memory of each shot: the barrel it left and how much of its way is behind it. The
  // simulation flies from a fixed point; on screen the shot runs from the drawn barrel to the drawn foe.
  const flights=new WeakMap();
  function flight(shot,b){
    const e=(b.enemies||[]).find(o=>o.id===shot.target);
    let m=flights.get(shot);
    if(!m){
      const tip=shot.from!=null&&tips.get(shot.from);
      m={sx:shot.ox,sy:shot.oy,x:tip?tip.x:shot.ox,y:tip?tip.y:lens.ay(shot.oy),done:0};flights.set(shot,m);
    }
    const tx=e?e.x:shot.x,ty=e?e.y-28:shot.y,ey=e?lens.gy(e.y)-28*lens.k:lens.ay(shot.y);
    const gone=Math.hypot(shot.x-m.sx,shot.y-m.sy),left=Math.hypot(tx-shot.x,ty-shot.y);
    m.done=Math.max(m.done,gone/Math.max(1,gone+left));
    const length=Math.hypot(tx-m.x,ey-m.y)||1,arc=shot.kind==='shell'?Math.min(46,length*.15)*lens.k:0;
    return {q:m.done,length,at:q=>[m.x+(tx-m.x)*q,m.y+(ey-m.y)*q-Math.sin(Math.PI*q)*arc]};
  }
  function drawShot(g,shot,b,t){
    const k=lens.k,{q,length,at}=flight(shot,b),[x,y]=at(q),big=shot.heavy?1.55:1;
    const back=n=>at(Math.max(0,q-n*k/length));
    g.save();g.lineCap='round';
    if(shot.kind==='shell'){
      for(let i=5;i>0;i--){const [px,py]=back(i*9);g.globalAlpha=.32-.05*i;ellipse(g,px,py-i*.8,(2.4+i*.9)*k,(2.2+i*.8)*k,'#b9b2a0');light(g,px,py,(11-i)*k,'#ff9b45',.6-.09*i);}
      g.globalAlpha=1;light(g,x,y,20*k*big,shot.color,.85);ellipse(g,x,y,5*k*big,4.6*k*big,'#20281f');ellipse(g,x-1.4*k,y-1.5*k,1.6*k,1.3*k,'#c9b48a');
    }else if(shot.kind==='sigil'){
      for(let i=1;i<5;i++){const [px,py]=back(i*9);light(g,px,py,(11-1.6*i)*k,shot.color,.55-.1*i);}
      light(g,x,y,21*k*big,shot.color,.85);g.translate(x,y);g.scale(k*big*1.05,k*big*1.05);gleam(g,shot.color);
    }else{
      const tail=back((shot.heavy?66:46)),mid=back(shot.heavy?34:22);
      line(g,[tail,[x,y]],NightScene.fade(shot.color,.26),5.2*k*big);line(g,[mid,[x,y]],NightScene.fade(shot.color,.75),2.8*k*big);line(g,[back(13),[x,y]],'#fffbe4',1.7*k*big);
      light(g,x,y,14*k*big,shot.color,.95);
    }
    g.restore();
  }
  const TALL_BUDGET=1.25e6;
  // The portrait phone sees the field from above both while setting the camp and through the night.
  const raised=(w,h)=>(S.day?.stage==='night'||S.phase==='prep'&&S.day?.stage==='camp')&&NightScene.tall(w,h);
  function draw(canvas,t=0){
    if(!canvas)return;
    const rect=canvas.getBoundingClientRect();
    if(rect.width<1||rect.height<1)return;
    const tall=raised(rect.width,rect.height),camp=tall&&S.phase==='prep';
    const dpr=tall?Math.max(1,Math.min(S.meta.graphics==='economy'?1.3:3,window.devicePixelRatio||1,Math.sqrt(TALL_BUDGET/(rect.width*rect.height)))):fieldDpr(rect);
    const cw=Math.round(rect.width*dpr),ch=Math.round(rect.height*dpr);
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
    const g=canvas.getContext('2d'),b=S.battle,live=S.phase==='combat'||S.phase==='loss';g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    const weather=climate(),wash=S.phase==='prep'?S.day?.stage:null;
    let v,jolt=null;
    CombatFX.step(t);
    if(tall){
      NightScene.setHour(camp?'dusk':'night');lens=NightScene.lens(rect.width,rect.height);CombatSprites.frame(390,true);
      NightScene.direct(lens,t,b,live);jolt=CombatFX.jolt();
      NightScene.back(g,lens,dpr,t,CampaignScenery.picture(Campaign.nodeId()),weather,jolt);
      NightScene.apply(g,lens,dpr,jolt);v=NightScene.view(lens);
      fieldInverse=g.getTransform?.()?.inverse?.()||null;g.lineCap='round';g.lineJoin='round';
      Battlefields.relief(g,path,line,lens.gy(207+Battlefields.current().lane*47),lens.k,lens.f.left+lens.f.span);
      if(camp)CampScene.under(g,lens,t);else if(live&&b)Fray.paint(g,lens,t,b);
    }else{
      lens=FLAT;const w=view(rect.width,rect.height);
      v={x:w.x,y:w.y,w:rect.width/w.sx,h:rect.height/w.sy,scale:w.sx};
      g.setTransform(w.sx*dpr,0,0,w.sy*dpr,-w.x*w.sx*dpr,-w.y*w.sy*dpr);
      CombatSprites.frame(rect.width);
      const scene=stage(cw,ch,dpr,w,weather,wash);
      if(live)CombatFX.camera(g,w.sx);
      fieldInverse=g.getTransform?.()?.inverse?.()||null;
      g.lineCap='round';g.lineJoin='round';
      if(scene)g.drawImage(scene,w.x,w.y,cw/(w.sx*dpr),ch/(w.sy*dpr));
      else{back(g);CampaignScenery.paint(g,Campaign.nodeId(),path,line);skyWash(g,weather,wash);}
      drawGrid(g,t);
      Battlefields.paint(g,path,line);
      CampaignScenery.atmosphere(g,Campaign.nodeId(),t,S.meta.graphics==='economy',motionPreference?.matches);
    }
    if(live&&b){DuelScene.ground(g,lens,b,v,t);ArtsScene.ground(g,lens,b,v,t);drawSignals(g,b,t);}
    if(live&&b?.pastor){g.save();if(tall){const y=lens.gy(231);g.translate(NightScene.wallX(lens.f,y)+40*lens.k,y);g.scale(lens.k,lens.k);g.translate(-156,-235);}CampaignEnemies.pastorArt(g,t,path,line,ellipse,(b.riteGlow||0)>b.elapsed);g.restore();}
    // The missionary keeps the lamp from the first night: on the shop's porch behind the line on a tall phone, below it on a wide field. It flares while a prayer is falling.
    if(live&&b){
      const flare=b.fx?.some(f=>f.kind==='prayer')?1:0;g.save();
      if(tall){const y=lens.gy(207)-47*lens.k;g.translate(NightScene.wallX(lens.f,y)+34*lens.k,y);g.scale(.96*lens.k,.96*lens.k);}else g.translate(168,337);
      light(g,22,-34,30+16*flare,'#ffd37a',.4+.3*flare+.05*Math.sin(t*7.3));CampaignEnemies.missionaryArt(g,path,line,ellipse);g.restore();
    }
    if(live && b?.fields)for(const f of b.fields){const y=lens.gy(f.y);ellipse(g,f.x,y,f.r,12*lens.flat,'rgba(127,162,103,.32)');if(tall)for(let i=0;i<4;i++)ellipse(g,f.x+Math.sin(i*2.3+t*.6)*f.r*.6,y+Math.cos(i*1.7)*9,7+3*Math.sin(t*2+i),4,'rgba(178,206,140,.34)');}
    const actors=S.units.filter(u=>u.slot>=0&&u.slot<9).map(u=>{const c=stand(u);return {p:camp&&CampScene.held(u.slot)||{x:c.x,y:lens.gy(c.y)},u};});
    if(live)for(const e of b?.enemies||[])actors.push({p:{x:e.x,y:lens.gy(e.y+DuelScene.leap(e)+DuelScene.front(e))},e});
    if(live)for(const ghost of CombatFX.ghosts())actors.push({p:{x:ghost.e.x,y:lens.gy(ghost.e.y)},e:ghost.e,ghost});
    actors.sort((a,c)=>a.p.y-c.p.y);star=null;
    for(const item of actors){
      if(item.u)heroArt(g,item.u,item.p,t);else foeArt(g,item.e,t,!live||!!item.ghost,item.ghost);
    }
    // What holds a soldier is seen over whoever stands in front of him.
    if(live)for(const {u,p} of actors)if(u?._bound>0&&u.hp>0){const k=girth(u);g.save();g.translate(p.x,p.y);g.scale(k,k);snare(g,u,t);g.restore();}
    if(camp)CampScene.over(g,lens,t);
    if(live&&b){drawTrails(g,t,'#f2b3a0');drawCuts(g,t);}
    if(live&&b){
      for(const shot of b.shots||[])drawShot(g,shot,b,t);
      blasts=(b.fx||[]).filter(f=>f.kind==='explosion').length;
      for(const f of b.fx||[]){
        const tip=f.from!=null&&(f.kind==='muzzle'||f.kind==='slash')&&tips.get(f.from),hand=f.hand&&tall;
        const x=tip?tip.x:hand?v.x+v.w*.5:f.x,y=tip?tip.y:hand?v.y+v.h*.9:lens.ay(f.y);
        drawFX(g,f,x,y,f.x2,lens.ay(f.y2));
      }
      ArtsScene.over(g,lens,b,t);DuelScene.over(g,lens,b,t);
    }
    drawWeather(g,weather.id,t,tall?v:null);
    // Fireflies over the night path, with daylight carried by the sky wash.
    for(let i=0;live&&!tall&&i<8;i++){
      const x=(i*121.6+79+Math.sin(i+t*.54)*9)%W,
        y=166+((i*37)%103)+Math.sin(t*.73+i*1.7)*6,
        alpha=.25+.2*Math.sin(t*1.6+i);
      ellipse(g,x,y,1.1,.9,'rgba(241,216,151,'+alpha+')');
    }
    if(tall){NightScene.front(g,lens,dpr,t,jolt);NightScene.apply(g,lens,dpr,jolt);}
    if(live)CombatFX.overlay(g,{...v,lens,tall});
  }
  // Where a tap lands, in the coordinates the figures were last drawn in.
  function tapPoint(canvas,ev){
    const r=canvas.getBoundingClientRect(),px=ev.clientX-r.left,py=ev.clientY-r.top;
    if(raised(r.width,r.height)){const l=NightScene.lens(r.width,r.height),[x,y]=l.field(px,py);return {l,x,y};}
    const v=view(r.width,r.height);return {l:FLAT,x:v.x+px/v.sx,y:v.y+py/v.sy};
  }
  // The same tap as a place on the ground, in the coordinates the simulation walks in.
  function spot(canvas,ev){
    const {l,x,y}=tapPoint(canvas,ev),top=l.gy(207),step=(l.gy(301)-top)/94;
    return {x,y:207+(y-top)/step};
  }
  // Prayer: tap a foe on the field and light falls on it. Three charges, one back every 1.4 seconds.
  const CHARM_MAX=3,CHARM_TIME=1.4,charmMax=()=>CHARM_MAX+Plans.mod('charm');
  function charms(){const b=S.battle,max=charmMax();return {n:S.phase==='combat'&&b?(b.charms??max):max,max,next:b?.charmClock?b.charmClock/CHARM_TIME:0};}
  function strike(canvas,ev){
    const b=S.battle;if(S.phase!=='combat'||!b)return false;
    const {l,x,y}=tapPoint(canvas,ev);
    let best=null,score=l.tall?66:44;
    for(const e of b.enemies){
      if(e.hp<=0||e.gone)continue;
      // One that is working at an art pulls a near tap towards it: that is the one the finger means.
      // A foe in the middle of a leap can be touched where it is seen as well as on the row it left.
      const off=at=>Math.abs(l.gy(at)-(l.tall?34*l.k*(e.boss?1.5:1):24)-y),leap=DuelScene.leap(e);
      const d=Math.hypot(e.x-x,Math.min(off(e.y),leap?off(e.y+leap):Infinity)*.9)/(l.tall&&e.boss?1.5:1)/(e.channel>0?1.7:1);
      if(d<score){score=d;best=e;}
    }
    if(!best)return false;
    if(!((b.charms??CHARM_MAX)>0)){fx(best.x,best.y-30,'impact','#8d8a7a',.6);return 'empty';}
    bless(best);if(typeof haptic==='function')haptic('match');
    return true;
  }
  // A lamp for this one foe, if one is lit.
  function shine(e){if(!e||e.hp<=0||!((S.battle?.charms??CHARM_MAX)>0))return false;bless(e);return true;}
  function bless(best,by='hand'){
    const b=S.battle;b.charms=(b.charms??CHARM_MAX)-1;
    const raw=(12+Math.min(threatWave(),150)*1.4)*(1+.08*Math.min(10,S.level-1));
    const dealt=damage(best,raw,.5);best.stun=Math.max(best.stun||0,.3);
    if(best.hp>0&&best.channel>0)chip(best,1,by);
    relieve();
    fx(160,226,'prayer','#f3d27a',1.25,best.x,best.y-26);const thrown=b.fx[b.fx.length-1];if(thrown?.kind==='prayer')thrown.hand=1;
    CombatFX.number(best.x,best.y-58,dealt,'#ffdf8a',1.25);CombatFX.shake(.16);
    if(typeof sfx==='function')sfx('prayer');
    b.charmHits=(b.charmHits||0)+1;
  }
  // The delegate prays only from a full hand, so the charges stay ready for a finger. A chanting boss comes first, then whoever is nearest the gate.
  function pray(){
    const b=S.battle;if(S.phase!=='combat'||!b||(b.charms??CHARM_MAX)<CHARM_MAX)return false;
    const live=b.enemies.filter(e=>e.hp>0&&!e.gone&&!e.fence&&e.x<623);if(!live.length)return false;
    bless(casting(live)||live.reduce((a,e)=>e.x<a.x?e:a),'help');return true;
  }
  function pick(canvas,ev){
    const {l,x,y}=tapPoint(canvas,ev),k=l.tall?l.k:1;
    let best=-1,score=Infinity;
    for(let i=0;i<9;i++){
      const p=cell(i),u=S.units.find(u=>u.slot===i);
      const dx=x-p.x,dy=y-l.gy(p.y);
      // An empty mat in the dusk camp takes the whole space a soldier would fill.
      const room=l.tall&&!u&&S.phase==='prep'?30:16,onFloor=Math.abs(dx)<=37&&dy>=-room*k&&dy<=17*k;
      const onHero=u&&Math.abs(dx)<=17*k&&dy<0&&dy>=-61*k;
      if(onFloor||onHero){const d=Math.hypot(dx,dy+(onHero?26*k:0));if(d<score){score=d;best=i;}}
    }
    return best;
  }
  return {curse:(share,top)=>kit.curse(share,top),stand,home,daybreak,tired,ranks,rankSpec,casting,shine,rally,packPay,chiefs:()=>kind()==='boss'?1:since(tune.chiefs),watches,WATCH,tune,curves,curve,mercy,omen,gateHarm,grudge,settle,hurl,crowd,spot,charms,strike,pray,forecast,fresh,start,dropLayer,threat:threatWave,nightThreat:campaignThreat,step,info,status,profile,support,barrage,commandLane,raidStatus,riteStatus,exorcise,draw,pick,view,cell,foes:FOES,bosses:BOSSES};
})();

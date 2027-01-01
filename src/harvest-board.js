/* 밭 팡팡의 판 그림. 퍼즐 규칙(puzzle.js)이 정한 결과를 받아 약재 알을 캔버스에 그리고 움직인다.
   단추 49개는 그 위에 투명하게 남아 누르기·읽어 주기·키보드를 맡는다. 저장 값과 난수에는 손대지 않으며,
   캔버스를 쓸 수 없는 환경에서는 켜지지 않고 단추 그림이 그대로 보인다. */
const FieldBoard=(()=>{
  const N=7,SIZE=N*N,TAU=Math.PI*2;
  // Seven bodies: light, face, shade, rim. The order is the herb's place in today's field.
  const BODY=[
    ['#a6f7c8','#2fb67c','#0e6f48','#07402a'],
    ['#fff6b4','#ffc82e','#cd8407','#7d4c04'],
    ['#ffbdad','#f2514b','#a81c28','#650c16'],
    ['#b8e4ff','#3d96f2','#174fae','#0b2e6b'],
    ['#ead0ff','#a263ee','#5b2aa8','#36146d'],
    ['#ffdfab','#ff8d2a','#c04e06','#742c03'],
    ['#ffffff','#f3ecd9','#b5a98a','#756b51']
  ];
  const INK='#1d120a';
  let host=null,canvas=null,ctx=null,on=false,dpr=1,geo=null,bed=null,bedKey='';
  let tiles=[],dying=[],bits=[],beams=[],rings=[],bolts=[],texts=[],lines=[],selected=-1,pressed=-1,pressAt=0,pull=null,hinted=[];
  let party=false,shake=0,punch=0,heat=0,last=0,busyUntil=0,dirty=true,lastIdle=0,intro=false;
  const sprites=new Map(),icons=new Map(),glows=new Map();
  const thrifty=()=>typeof CombatFX!=='undefined'&&CombatFX.thrifty();
  let quiet=false;
  const now=()=>performance.now();
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const mix=(a,b,k)=>a+(b-a)*k;
  // Visual noise only: it never touches the game's own dice.
  const wild=(a=1,b=0)=>b+Math.random()*(a-b);
  const easeOut=k=>1-(1-k)*(1-k),easeInOut=k=>k<.5?2*k*k:1-2*(1-k)*(1-k);
  const back=k=>1+2.4*Math.pow(k-1,3)+1.4*Math.pow(k-1,2);

  /* ── 알 모양: 떡살처럼 찍어 낸 일곱 가지 ── */
  function soft(c,pts,r){
    const n=pts.length,mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const m=mid(pts[n-1],pts[0]);c.moveTo(m[0],m[1]);
    for(let i=0;i<n;i++){const p=pts[i],q=mid(p,pts[(i+1)%n]);c.arcTo(p[0],p[1],q[0],q[1],r);c.lineTo(q[0],q[1]);}
    c.closePath();
  }
  const ngon=(n,R,turn=0)=>Array.from({length:n},(_,i)=>{const a=turn+i/n*TAU;return [Math.sin(a)*R,-Math.cos(a)*R];});
  function petals(c,n,R,depth,turn=0){
    for(let i=0;i<=n*16;i++){
      const a=i/(n*16)*TAU,r=R*(1-depth+depth*Math.pow(Math.abs(Math.cos((a-turn)*n/2)),.7));
      if(i)c.lineTo(Math.sin(a)*r,-Math.cos(a)*r);else c.moveTo(Math.sin(a)*r,-Math.cos(a)*r);
    }
    c.closePath();
  }
  const SHAPE=[
    c=>soft(c,[[-.93,-.93],[.93,-.93],[.93,.93],[-.93,.93]],.44),
    c=>c.arc(0,0,1,0,TAU),
    c=>soft(c,ngon(6,1.13),.36),
    c=>soft(c,[[0,-1.24],[1.24,0],[0,1.24],[-1.24,0]],.62),
    c=>petals(c,8,1.04,.12),
    c=>soft(c,ngon(8,1.09,TAU/16),.2),
    c=>petals(c,4,1.07,.16,TAU/8)
  ];
  function outline(c,k,s,x=0,y=0){c.save();c.translate(x,y);c.scale(s,s);c.beginPath();SHAPE[k%7](c);c.restore();}

  /* ── 약재 그림을 한 번만 구워 둔다 ── */
  function icon(h){
    let img=icons.get(h);
    if(!img){
      img=new Image();icons.set(h,img);
      const [x,y,s]=HerbArt.box(h);
      img.onload=()=>{img.ready=true;for(const key of [...sprites.keys()])if(key.startsWith(h+'|'))sprites.delete(key);dirty=true;};
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="'+[x,y,s,s].join(' ')+'">'+HerbArt.markup(h)+'</svg>');
    }
    return img;
  }
  const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c;};
  function body(c,k,R,special){
    const [hi,face,lo,rim]=BODY[k%7];
    if(special==='burst'||special==='wild'){
      // A crown of rays behind the token: sparks for the bursting flower, five colours for the wild one.
      const five=['#3f97f0','#f2514b','#ffc82e','#ffffff','#2fb67c'];
      for(let i=0;i<16;i++){
        c.save();c.rotate(i/16*TAU);c.beginPath();c.moveTo(-R*.17,-R*.86);c.lineTo(0,-R*1.24);c.lineTo(R*.17,-R*.86);c.closePath();
        c.fillStyle=special==='wild'?five[i%5]:i%2?'#fff3b0':'#ffb52e';c.fill();c.lineWidth=R*.05;c.strokeStyle='#4b2606';c.stroke();c.restore();
      }
    }
    c.save();c.shadowColor='rgba(8,4,1,.62)';c.shadowBlur=R*.2;c.shadowOffsetY=R*.13;outline(c,k,R*.99,0,R*.02);c.fillStyle=rim;c.fill();c.restore();
    outline(c,k,R*.95,0,R*.01);let g=c.createLinearGradient(0,-R*.2,0,R);g.addColorStop(0,face);g.addColorStop(1,lo);c.fillStyle=g;c.fill();
    outline(c,k,R*.9,0,-R*.055);g=c.createLinearGradient(0,-R*.95,0,R*.85);g.addColorStop(0,hi);g.addColorStop(.34,face);g.addColorStop(1,lo);c.fillStyle=g;c.fill();
    c.save();outline(c,k,R*.9,0,-R*.055);c.clip();
    g=c.createRadialGradient(0,-R*.08,0,0,-R*.08,R*.86);g.addColorStop(0,'rgba(255,255,255,.62)');g.addColorStop(.55,'rgba(255,255,255,.26)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(-R,-R,2*R,2*R);
    g=c.createRadialGradient(0,R*.95,0,0,R*.95,R*.8);g.addColorStop(0,hi);g.addColorStop(1,'rgba(255,255,255,0)');c.globalAlpha=.4;c.fillStyle=g;c.fillRect(-R,-R,2*R,2*R);c.globalAlpha=1;
    if(special==='row'||special==='col'){
      c.save();if(special==='col')c.rotate(Math.PI/2);
      g=c.createLinearGradient(0,-R*.42,0,R*.42);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,240,.95)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(-R,-R*.42,2*R,R*.84);c.restore();
    }
    c.restore();
    // The ring pressed by a wooden mould.
    outline(c,k,R*.745,0,-R*.055);c.lineWidth=R*.045;c.strokeStyle='rgba(255,255,255,.38)';c.stroke();
    outline(c,k,R*.9,0,-R*.055);g=c.createLinearGradient(0,-R,0,R*.5);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.5,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(0,0,0,.18)');c.lineWidth=R*.055;c.strokeStyle=g;c.stroke();
  }
  function arrows(c,R,special){
    c.save();if(special==='col')c.rotate(Math.PI/2);
    for(const s of [-1,1])for(let j=0;j<2;j++){
      c.save();c.scale(s,1);c.translate(R*(.74+j*.2),0);c.beginPath();c.moveTo(-R*.09,-R*.2);c.lineTo(R*.1,0);c.lineTo(-R*.09,R*.2);
      c.lineJoin=c.lineCap='round';c.lineWidth=R*.2;c.strokeStyle='#3a1c04';c.stroke();c.lineWidth=R*.11;c.strokeStyle='#fff6c4';c.stroke();c.restore();
    }
    c.restore();
  }
  function gloss(c,k,R){
    c.save();outline(c,k,R*.88,0,-R*.055);c.clip();
    const g=c.createLinearGradient(0,-R*.95,0,-R*.18);g.addColorStop(0,'rgba(255,255,255,.72)');g.addColorStop(1,'rgba(255,255,255,.04)');
    c.beginPath();c.ellipse(0,-R*.72,R*.78,R*.44,0,0,TAU);c.fillStyle=g;c.fill();c.restore();
  }
  // 새참: a brass bowl heaped with rice, riding on the corner of a token.
  function bowl(){
    let o=sprites.get('#meal');if(o)return o;
    const R=geo.R*dpr*.62,c0=sheet(R*2.3,R*2.3),c=c0.getContext('2d');c.translate(R*1.15,R*1.2);c.lineJoin=c.lineCap='round';
    c.save();c.shadowColor='rgba(20,8,2,.7)';c.shadowBlur=R*.22;c.shadowOffsetY=R*.1;
    const heap=[[-.52,-.2,.27],[-.3,-.46,.27],[.02,-.6,.3],[.32,-.44,.27],[.52,-.2,.27],[0,-.2,.45]],rice=(grow,fill)=>{c.fillStyle=fill;c.beginPath();for(const [x,y,r] of heap){c.moveTo((x+r+grow)*R,y*R);c.arc(x*R,y*R,(r+grow)*R,0,TAU);}c.fill();};
    rice(.1,'#4b2606');c.restore();rice(0,'#fffdf2');
    c.lineWidth=R*.1;c.strokeStyle='#4b2606';
    c.fillStyle='#d9cfae';for(const [x,y] of [[-.46,-.24],[-.2,-.5],[.12,-.72],[.38,-.42],[-.04,-.3],[.2,-.22]]){c.beginPath();c.ellipse(x*R,y*R,R*.1,R*.045,x*3,0,TAU);c.fill();}
    c.beginPath();c.moveTo(-R*.96,-R*.06);c.lineTo(R*.96,-R*.06);c.bezierCurveTo(R*.92,R*.6,R*.5,R*.86,0,R*.86);c.bezierCurveTo(-R*.5,R*.86,-R*.92,R*.6,-R*.96,-R*.06);c.closePath();
    const g=c.createLinearGradient(-R,0,R,0);g.addColorStop(0,'#c88a1e');g.addColorStop(.3,'#ffe98f');g.addColorStop(.6,'#efb22f');g.addColorStop(1,'#a2640f');c.fillStyle=g;c.fill();c.stroke();
    c.beginPath();c.moveTo(-R*.7,R*.2);c.quadraticCurveTo(0,R*.42,R*.7,R*.2);c.lineWidth=R*.07;c.strokeStyle='rgba(90,48,6,.55)';c.stroke();
    sprites.set('#meal',o=c0);return o;
  }
  function bowlPicture(){if(!geo&&!measure())return null;const img=new Image();img.src=bowl().toDataURL();return img;}
  // One picture per herb, place and power, baked at the size it is shown.
  function sprite(h,k,s,white=false){
    const key=h+'|'+k+'|'+(s||'')+(white?'|w':'');
    let o=sprites.get(key);if(o)return o;
    const R=geo.R*dpr,side=Math.ceil(R*2.7),c0=sheet(side,side),c=c0.getContext('2d');
    if(white){
      c.drawImage(sprite(h,k,s),0,0);c.globalCompositeOperation='source-atop';c.fillStyle='rgba(255,253,236,.9)';c.fillRect(0,0,side,side);
    }else{
      c.translate(side/2,side/2);body(c,k,R,s);
      const img=icon(h),w=R*1.54;
      if(img.ready){
        // A thin cream edge keeps dark roots readable on dark bodies.
        const a=sheet(side,side),ac=a.getContext('2d');ac.drawImage(img,side/2-w/2,side/2-w/2-R*.05,w,w);
        const e=sheet(side,side),ec=e.getContext('2d'),d=Math.max(1,R*.05);
        for(let i=0;i<8;i++)ec.drawImage(a,Math.cos(i/8*TAU)*d,Math.sin(i/8*TAU)*d);
        ec.globalCompositeOperation='source-in';ec.fillStyle='rgba(255,250,232,.92)';ec.fillRect(0,0,side,side);
        c.save();c.shadowColor='rgba(20,8,2,.55)';c.shadowBlur=R*.1;c.shadowOffsetY=R*.07;c.drawImage(e,-side/2,-side/2);c.restore();
        c.drawImage(a,-side/2,-side/2);
      }
      gloss(c,k,R);
      if(s==='row'||s==='col')arrows(c,R,s);
    }
    o=c0;sprites.set(key,o);
    if(sprites.size>220)sprites.delete(sprites.keys().next().value);
    return o;
  }
  // The name sits on its own little tag, so it stays level while the token squashes and spins.
  function tag(h){
    const key='#'+h;let o=sprites.get(key);if(o)return o;
    const t=IngredientStock.shortName(h).replace(/\(.*$/,''),f=geo.font*dpr,c0=sheet(geo.cw*dpr*1.02,geo.tagH*dpr+4),c=c0.getContext('2d');
    c.font='800 '+f+'px '+getComputedStyle(document.body).fontFamily;
    let w=c.measureText(t).width,room=geo.cw*dpr*.94-f*.7;const squeeze=Math.min(1,room/w);w*=squeeze;
    const H=geo.tagH*dpr,x=(c0.width-w-f*.7)/2;
    c.beginPath();c.roundRect?c.roundRect(x,1,w+f*.7,H,H*.42):c.rect(x,1,w+f*.7,H);
    c.fillStyle='rgba(28,17,9,.9)';c.fill();c.lineWidth=dpr*.8;c.strokeStyle='rgba(255,226,160,.42)';c.stroke();
    c.fillStyle='#fff6dc';c.textAlign='center';c.textBaseline='middle';c.save();c.translate(c0.width/2,1+H*.54);c.scale(squeeze,1);c.fillText(t,0,0);c.restore();
    sprites.set(key,o=c0);return o;
  }
  function glow(color){
    let o=glows.get(color);if(o)return o;
    o=sheet(64,64);const c=o.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'#ffffff');g.addColorStop(.22,color);g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(0,0,64,64);
    glows.set(color,o);return o;
  }

  /* ── 자리 재기 ── */
  function visible(){return !!host&&typeof S!=='undefined'&&S.phase==='prep'&&S.day?.stage==='harvest';}
  function measure(){
    if(!on||!visible())return false;
    const r=host.getBoundingClientRect(),w=host.clientWidth||r.width,h=host.clientHeight||r.height;
    if(w<120||h<120)return false;
    const cap=thrifty()?1.6:3,want=Math.min(window.devicePixelRatio||1,cap);
    const cw=w/N,ch=h/N,pad=Math.round(cw*.62),full=(w+pad*2)*(h+pad*2);
    const ratio=Math.min(want,Math.sqrt((thrifty()?6e5:1.9e6)/full));
    if(geo&&geo.w===w&&geo.h===h&&dpr===ratio){place(pad);return true;}
    dpr=ratio;
    const tall=ch/cw,tagH=clamp(cw*.27,12.5,17),font=clamp(cw*.215,10,13.5);
    const R=Math.min(cw*.485,(ch-tagH*.55)*.5);
    geo={w,h,cw,ch,pad,tagH,font,R,cy:Math.min(R+ch*.02,ch/2-tagH*.32)+(tall>1.3?ch*.03:0),tagY:Math.min(ch-tagH*.56,R*2+tagH*.36+(tall>1.3?ch*.05:0))};
    canvas.width=Math.round((w+pad*2)*dpr);canvas.height=Math.round((h+pad*2)*dpr);
    canvas.style.width=(w+pad*2)+'px';canvas.style.height=(h+pad*2)+'px';
    sprites.clear();bedKey='';place(pad);dirty=true;return true;
  }
  function place(pad){
    const l=(host.offsetLeft-pad)+'px',t=(host.offsetTop-pad)+'px';
    if(canvas.style.left!==l)canvas.style.left=l;if(canvas.style.top!==t)canvas.style.top=t;
  }
  const at=i=>[geo.pad+(i%N+.5)*geo.cw,geo.pad+Math.floor(i/N)*geo.ch+geo.cy];
  const slotOf=h=>{const k=(S.day?.harvest?.pool||Puzzle.keys).indexOf(h);return k<0?6:k;};
  const terrainAt=i=>typeof Weather!=='undefined'?Weather.terrain(i):'';

  /* ── 흙밭: 고랑, 도장 찍힌 칸, 날씨 자국 ── */
  function drawBed(){
    let key=geo.w+'x'+geo.h+'|'+dpr+'|';
    for(let i=0;i<SIZE;i++)key+=(terrainAt(i)||'-')[0]+(Muster.stamped(i)?1:0);
    if(key===bedKey&&bed)return bed;
    bedKey=key;bed=bed||sheet(1,1);bed.width=canvas.width;bed.height=canvas.height;
    const c=bed.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
    const {pad,cw,ch,w,h}=geo,box=(x,y,a,b,r)=>{c.beginPath();c.roundRect?c.roundRect(x,y,a,b,r):c.rect(x,y,a,b);};
    // Planter: a plank frame round a bed of dark earth.
    c.save();c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=16;c.shadowOffsetY=6;box(pad-5,pad-5,w+10,h+10,11);c.fillStyle='#53321b';c.fill();c.restore();
    let g=c.createLinearGradient(0,pad-5,0,pad+h+5);g.addColorStop(0,'#c08a52');g.addColorStop(.5,'#94602f');g.addColorStop(1,'#63391b');box(pad-5,pad-5,w+10,h+10,11);c.fillStyle=g;c.fill();
    c.lineWidth=1;c.strokeStyle='rgba(255,226,170,.55)';box(pad-4.5,pad-4.5,w+9,h+9,10.5);c.stroke();
    box(pad-2,pad-2,w+4,h+4,8);g=c.createLinearGradient(0,pad,0,pad+h);g.addColorStop(0,'#2a190f');g.addColorStop(1,'#38231a');c.fillStyle=g;c.fill();
    c.save();box(pad-1,pad-1,w+2,h+2,7);c.clip();
    for(let i=0;i<SIZE;i++){
      const x=pad+i%N*cw,y=pad+Math.floor(i/N)*ch,odd=(i%N+Math.floor(i/N))%2,done=Muster.stamped(i),land=terrainAt(i);
      box(x+1.2,y+1.2,cw-2.4,ch-2.4,7);
      g=c.createLinearGradient(0,y,0,y+ch);
      const soil={dew:['#3f5a4a','#2c4a42'],ice:['#7d9aa8','#506c7c'],dry:['#a97b4c','#7d5230'],mud:['#3c5a66','#27414c']}[land]||(done?['#6f5426','#4e3817']:odd?['#523724','#43291a']:['#49301f','#3a2417']);
      g.addColorStop(0,soil[0]);g.addColorStop(1,soil[1]);c.fillStyle=g;c.fill();
      c.lineWidth=1;c.strokeStyle='rgba(0,0,0,.34)';c.stroke();
      // Furrow strokes, laid by a small fixed pattern so the soil does not shimmer.
      c.strokeStyle=land==='dry'?'rgba(70,36,14,.55)':'rgba(0,0,0,.16)';c.lineWidth=1.1;
      for(let j=0;j<3;j++){const yy=y+ch*(.26+j*.26)+((i*7+j*5)%4)-2;c.beginPath();c.moveTo(x+cw*.14,yy);c.quadraticCurveTo(x+cw*.5,yy+3-((i+j)%3)*2,x+cw*.86,yy);c.stroke();}
      c.strokeStyle='rgba(255,220,170,.09)';c.beginPath();c.moveTo(x+6,y+2.6);c.lineTo(x+cw-6,y+2.6);c.stroke();
      if(done){
        c.strokeStyle='rgba(255,214,120,.75)';c.lineWidth=1.3;box(x+2.4,y+2.4,cw-4.8,ch-4.8,6);c.stroke();
        c.fillStyle='#ffd878';for(const [a,b] of [[7,7],[cw-7,7],[7,ch-7],[cw-7,ch-7]]){c.beginPath();c.arc(x+a,y+b,1.5,0,TAU);c.fill();}
      }
    }
    c.restore();
    g=c.createLinearGradient(0,pad,0,pad+16);g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;box(pad-1,pad-1,w+2,17,7);c.fill();
    return bed;
  }
  // What the weather lays over a token: beads of dew, frost, dust, standing water.
  function weatherOver(land,i,t){
    const key='~'+land;let o=sprites.get(key);
    if(!o){
      const w=geo.cw*dpr,h=geo.ch*dpr;o=sheet(w,h);const c=o.getContext('2d');c.scale(dpr,dpr);
      const W=geo.cw,H=geo.ch,box=()=>{c.beginPath();c.roundRect?c.roundRect(2,2,W-4,H-4,8):c.rect(2,2,W-4,H-4);};
      if(land==='dew'){
        for(const [x,y,r] of [[.2,.16,.075],[.79,.3,.095],[.27,.66,.06],[.7,.7,.05]]){
          const X=W*x,Y=H*y,q=W*r,g=c.createRadialGradient(X-q*.3,Y-q*.4,0,X,Y,q*1.25);g.addColorStop(0,'#ffffff');g.addColorStop(.35,'#bdf3ff');g.addColorStop(1,'rgba(40,140,190,.9)');
          c.beginPath();c.moveTo(X,Y-q*1.9);c.quadraticCurveTo(X+q*1.2,Y-q*.2,X+q*.9,Y+q*.35);c.arc(X,Y+q*.2,q*.95,.2,Math.PI-.2);c.quadraticCurveTo(X-q*1.2,Y-q*.2,X,Y-q*1.9);c.fillStyle=g;c.fill();c.lineWidth=.8;c.strokeStyle='rgba(8,60,90,.7)';c.stroke();
        }
        c.lineWidth=2;c.strokeStyle='rgba(150,240,255,.75)';box();c.stroke();
      }else if(land==='ice'){
        box();const g=c.createLinearGradient(0,0,W*.6,H);g.addColorStop(0,'rgba(240,252,255,.8)');g.addColorStop(.5,'rgba(186,226,244,.42)');g.addColorStop(1,'rgba(214,240,252,.7)');c.fillStyle=g;c.fill();c.lineWidth=1.8;c.strokeStyle='rgba(255,255,255,.95)';c.stroke();
        c.lineWidth=1.2;c.strokeStyle='rgba(255,255,255,.9)';for(const p of [[.1,.3,.34,.42,.3,.62],[.9,.2,.64,.36,.72,.56],[.4,.95,.5,.7,.42,.56]]){c.beginPath();c.moveTo(W*p[0],H*p[1]);c.lineTo(W*p[2],H*p[3]);c.lineTo(W*p[4],H*p[5]);c.stroke();}
        c.beginPath();c.moveTo(3,4);for(let j=0;j<=6;j++)c.quadraticCurveTo(3+(W-6)*(j-.5)/6,H*(.1+(j%3)*.045),3+(W-6)*j/6,H*.1);c.lineTo(W-3,4);c.closePath();c.fillStyle='rgba(255,255,255,.95)';c.fill();
      }else if(land==='dry'){
        box();c.fillStyle='rgba(188,130,70,.36)';c.fill();c.lineWidth=1.5;c.strokeStyle='rgba(74,36,12,.8)';
        for(const p of [[0,.36,.2,.44,.16,.7,.3,1],[1,.28,.8,.4,.86,.66,.7,.86],[.5,0,.44,.13,.56,.2,.5,.3]]){c.beginPath();c.moveTo(W*p[0],H*p[1]);for(let j=2;j<p.length;j+=2)c.lineTo(W*p[j],H*p[j+1]);c.stroke();}
      }else if(land==='mud'){
        c.save();box();c.clip();const y=H*.5,g=c.createLinearGradient(0,y,0,H);g.addColorStop(0,'rgba(120,200,220,.72)');g.addColorStop(1,'rgba(38,92,116,.8)');
        c.beginPath();c.moveTo(0,y);c.bezierCurveTo(W*.25,y-5,W*.3,y+5,W*.5,y);c.bezierCurveTo(W*.72,y-5,W*.78,y+5,W,y);c.lineTo(W,H);c.lineTo(0,H);c.closePath();c.fillStyle=g;c.fill();c.lineWidth=1.8;c.strokeStyle='rgba(228,252,255,.9)';c.stroke();c.restore();
      }
      sprites.set(key,o);
    }
    const x=geo.pad+i%N*geo.cw,y=geo.pad+Math.floor(i/N)*geo.ch;
    ctx.globalAlpha=land==='dew'?.86+.14*Math.sin(t/420+i):1;
    ctx.drawImage(o,x,y+(land==='mud'?Math.sin(t/500+i)*1:0),geo.cw,geo.ch);ctx.globalAlpha=1;
  }

  /* ── 알 하나의 움직임 ── */
  const make=(p,i)=>({h:p.h,s:p.s||'',m:p.t||'',k:slotOf(p.h),i,x:0,y:0,a:null});
  function pose(o,t){
    const p={x:o.x,y:o.y,sx:1,sy:1,r:0,al:1,w:0};
    const a=o.a;if(!a)return p;
    const k=clamp((t-a.t)/a.d,0,1);
    if(t<a.t){if(a.kind==='fall'){p.y=a.from;}else if(a.kind==='slide'){p.x=a.fx;p.y=a.fy;}else if(a.kind==='born')p.al=1;return p;}
    switch(a.kind){
      case 'slide':{const e=easeInOut(k);p.x=a.fx*(1-e);p.y=a.fy*(1-e);const l=Math.sin(k*Math.PI)*(a.lift||0);p.sx=p.sy=1+l;if(k>=1)o.a=null;break;}
      case 'refuse':{const e=Math.sin(k*Math.PI)*.36;p.x=a.fx*e+(k>.5?Math.sin(k*38)*.04*(1-k)*2:0);p.y=a.fy*e;if(k>=1)o.a=null;break;}
      case 'fall':{
        const e=k*k*(.35+.65*k)/1;p.y=a.from*(1-e);const v=Math.min(1,k*1.4);p.sy=1+.1*v;p.sx=1-.06*v;
        if(k>=1){land(o,a);p.y=0;p.sx=p.sy=1;}
        break;}
      case 'land':{const q=Math.sin(k*Math.PI*2.2)*Math.exp(-3*k)*a.f;p.sx=1+q;p.sy=1-q;p.y=q*.35;if(k>=1)o.a=null;break;}
      case 'born':{const e=k<.55?mix(.3,1.34,easeOut(k/.55)):mix(1.34,1,easeInOut((k-.55)/.45));p.sx=p.sy=e;p.w=Math.max(0,1-k*1.5);p.r=(1-k)*.5;if(k>=1)o.a=null;break;}
      case 'prize':{const e=1+.3*Math.sin(k*Math.PI);p.sx=p.sy=e;p.w=Math.max(0,.9-k*1.3);if(k>=1)o.a=null;break;}
    }
    return p;
  }
  function land(o,a){
    o.a={kind:'land',t:now(),d:230,f:clamp(.05+Math.abs(a.from)*.035,.06,.2)};
    if(!quiet&&!thrifty()&&Math.abs(a.from)>=2&&bits.length<150){
      const [x,y]=at(o.i);for(let j=0;j<2;j++)bits.push({x:x+wild(1,-1)*geo.R*.7,y:y+geo.R*.8,vx:wild(60,-60),vy:wild(-20,-70),g:420,life:0,max:.32,size:wild(2.4,1.2),c:'#8b5f3c',kind:'soil',r:0,vr:0});
    }
  }
  function drawToken(o,t){
    const p=pose(o,t);if(p.al<=0)return;
    const [x0,y0]=at(o.i);let x=x0+p.x*geo.cw,y=y0+p.y*geo.ch;
    if(o.i===pressed&&pull){x+=pull[0];y+=pull[1];p.sx*=1.06;p.sy*=1.06;}
    else if(o.i===pressed){const q=Math.min(1,(t-pressAt)/80),e=1-(1-q)*(1-q);p.sx*=1+.09*e;p.sy*=1-.17*e;y+=geo.ch*.05*e;}
    if(o.i===selected&&!o.a){const q=Math.sin(t/170);p.sx*=1.07+q*.025;p.sy*=1.07-q*.025;y-=2+q*1.2;p.r+=Math.sin(t/240)*.05;}
    // While the festival lasts the whole field steps to the drum.
    if(party&&!o.a&&!quiet){const q=Math.sin(t/118+(o.i%N)*.9+Math.floor(o.i/N)*.5);y-=Math.abs(q)*3.2;p.sx*=1+q*.022;p.sy*=1-q*.022;}
    const h=hinted.indexOf(o.i);
    if(h>=0&&!o.a){
      const mate=hinted[1-h],q=Math.max(0,Math.sin(t/190))*.16;x+=((mate%N)-(o.i%N))*geo.cw*q;y+=(Math.floor(mate/N)-Math.floor(o.i/N))*geo.ch*q;p.w=Math.max(p.w,.12+.12*Math.sin(t/190));
    }
    const img=sprite(o.h,o.k,o.s),size=img.width/dpr;
    if(o.s&&!quiet&&!thrifty()){
      ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.4+.2*Math.sin(t/260+o.i);const g=glow('#ffc24a'),r=geo.R*1.6;ctx.drawImage(g,x-r,y-r,r*2,r*2);ctx.globalCompositeOperation='source-over';
    }
    ctx.save();ctx.translate(x,y);if(p.r)ctx.rotate(p.r);ctx.scale(p.sx,p.sy);ctx.globalAlpha=p.al;
    ctx.drawImage(img,-size/2,-size/2,size,size);
    if(p.w>0){ctx.globalAlpha=p.al*clamp(p.w,0,1);ctx.drawImage(sprite(o.h,o.k,o.s,true),-size/2,-size/2,size,size);}
    if(o.s&&!quiet){
      // A light keeps running along the power the token holds.
      const q=(t/900+o.i*.13)%1;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.9*Math.sin(q*Math.PI);
      const g=glow('#fff0b0'),R=geo.R;
      if(o.s==='row')ctx.drawImage(g,(q*2-1)*R-R*.35,-R*.3,R*.7,R*.6);
      else if(o.s==='col')ctx.drawImage(g,-R*.3,(q*2-1)*R-R*.35,R*.6,R*.7);
      else{const a=q*TAU;ctx.drawImage(g,Math.cos(a)*R*.86-R*.3,Math.sin(a)*R*.86-R*.3,R*.6,R*.6);ctx.drawImage(g,-Math.cos(a)*R*.86-R*.3,-Math.sin(a)*R*.86-R*.3,R*.6,R*.6);}
    }
    ctx.restore();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    if(o.m){
      const b=bowl(),q=Math.sin(t/230),bw=b.width/dpr*(1+.06*q),bx=x+geo.R*.5,by=y-geo.R*.52-q*1.4;
      if(!quiet&&!thrifty()){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.55+.25*q;const r=geo.R*1.05;ctx.drawImage(glow('#ffd76a'),bx-r,by-r,r*2,r*2);ctx.globalCompositeOperation='source-over';}
      ctx.globalAlpha=p.al;ctx.drawImage(b,bx-bw/2,by-bw/2,bw,bw);ctx.globalAlpha=1;
    }
    const name=tag(o.h),nw=name.width/dpr,nh=name.height/dpr,ny=y-geo.cy+geo.tagY-nh/2;
    ctx.globalAlpha=p.al;ctx.drawImage(name,x-nw/2,ny,nw,nh);ctx.globalAlpha=1;
    if(o.i===selected||h>=0){
      ctx.lineWidth=2.4;ctx.strokeStyle=h>=0?'rgba(255,240,170,'+(.55+.4*Math.sin(t/190))+')':'#fff3bd';
      ctx.beginPath();const bx=geo.pad+o.i%N*geo.cw+1.6,by=geo.pad+Math.floor(o.i/N)*geo.ch+1.6;ctx.roundRect?ctx.roundRect(bx,by,geo.cw-3.2,geo.ch-3.2,8):ctx.rect(bx,by,geo.cw-3.2,geo.ch-3.2);ctx.stroke();
    }
  }
  // Matched tokens swell, flash and either burst or run together into the new power.
  function drawDying(o,t){
    const k=(t-o.t)/o.d;if(k<0){drawToken({...o,a:null},t);return true;}if(k>=1)return false;
    const [x0,y0]=at(o.i),img=sprite(o.h,o.k,o.s),lit=sprite(o.h,o.k,o.s,true),size=img.width/dpr;
    let x=x0,y=y0,s,al=1,w;
    if(o.power&&k>.3){shatter(o,o.power);o.power=0;}
    if(o.into!=null){const [tx,ty]=at(o.into),e=k*k;x=mix(x0,tx,e);y=mix(y0,ty,e);s=1.1-.5*e;w=.35+.6*k;al=1-.3*k;}
    else{s=k<.38?mix(1,1.2,easeOut(k/.38)):mix(1.2,.25,Math.pow((k-.38)/.62,1.6));w=k<.38?k/.38*.95:.95;al=k<.5?1:1-(k-.5)/.5;}
    ctx.save();ctx.translate(x,y);ctx.rotate((o.i%2?1:-1)*k*.35);ctx.scale(s,s);ctx.globalAlpha=al;ctx.drawImage(img,-size/2,-size/2,size,size);
    ctx.globalAlpha=al*w;ctx.drawImage(lit,-size/2,-size/2,size,size);ctx.restore();ctx.globalAlpha=1;
    return true;
  }

  /* ── 파편·빛줄기 ── */
  function shatter(o,power=1){
    if(quiet)return;
    const [x,y]=at(o.i),[hi,face,lo]=BODY[o.k%7],n=Math.round((thrifty()?3:8)*power);
    for(let j=0;j<n&&bits.length<(thrifty()?60:340);j++){
      const a=wild(TAU),v=wild(250,90)*(.8+power*.2);
      bits.push({x:x+Math.cos(a)*geo.R*.4,y:y+Math.sin(a)*geo.R*.4,vx:Math.cos(a)*v,vy:Math.sin(a)*v-90,g:620,life:0,max:wild(.62,.36),size:wild(geo.R*.27,geo.R*.12),c:j%3===0?hi:j%3===1?face:lo,kind:j%4===3?'leaf':'shard',r:wild(TAU),vr:wild(14,-14)});
    }
    if(thrifty())return;
    for(let j=0;j<3*power;j++){const a=wild(TAU),v=wild(190,60);bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:-40,drag:2.4,life:0,max:wild(.6,.35),size:wild(geo.R*.42,geo.R*.2),c:hi,kind:'spark',r:0,vr:0});}
    rings.push({x,y,t:now(),d:260,r0:geo.R*.5,r1:geo.R*1.35,c:hi,w:3});
  }
  function drawBits(dt){
    for(let j=bits.length-1;j>=0;j--){
      const b=bits[j];b.life+=dt;if(b.life>=b.max){bits[j]=bits[bits.length-1];bits.pop();continue;}
      if(b.drag){const q=Math.exp(-b.drag*dt);b.vx*=q;b.vy*=q;}
      b.vy+=b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.r+=b.vr*dt;
      const k=b.life/b.max;
      if(b.kind==='spark'){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=1-k;const s=b.size*(1.2-k*.6);ctx.drawImage(glow(b.c),b.x-s,b.y-s,s*2,s*2);ctx.globalCompositeOperation='source-over';continue;}
      ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.r);ctx.globalAlpha=k>.6?1-(k-.6)/.4:1;ctx.fillStyle=b.kind==='leaf'?'#9ad05e':b.c;ctx.beginPath();
      const s=b.size*(1-k*.35);
      if(b.kind==='leaf'){ctx.moveTo(-s,0);ctx.quadraticCurveTo(0,-s*.9,s,0);ctx.quadraticCurveTo(0,s*.9,-s,0);}
      else if(b.kind==='soil')ctx.arc(0,0,s,0,TAU);
      else{ctx.moveTo(-s*.6,-s*.4);ctx.lineTo(s*.5,-s*.6);ctx.lineTo(s*.7,s*.3);ctx.lineTo(-s*.3,s*.6);ctx.closePath();}
      ctx.fill();if(b.kind==='shard'){ctx.lineWidth=.8;ctx.strokeStyle='rgba(40,16,4,.45)';ctx.stroke();}
      ctx.restore();
    }
    ctx.globalAlpha=1;
  }
  function drawBeams(t){
    ctx.globalCompositeOperation='lighter';
    for(let j=beams.length-1;j>=0;j--){
      const b=beams[j],k=(t-b.t)/b.d;if(k>=1){beams.splice(j,1);continue;}if(k<0)continue;
      const [x,y]=at(b.i),reach=easeOut(clamp(k*2.4,0,1)),thin=Math.sin(Math.min(1,k*1.05)*Math.PI)*geo.R*(b.wide||1.5),g=glow(b.c),q=glow('#fff7cf');
      if(b.kind==='row'||b.kind==='col'){
        const row=b.kind==='row',a=row?geo.pad:geo.pad,z=row?geo.pad+geo.w:geo.pad+geo.h,m=row?x:y,p0=mix(m,a-geo.pad,reach),p1=mix(m,z+geo.pad,reach);
        ctx.globalAlpha=1-k*k;
        if(row){ctx.drawImage(g,p0,y-thin,p1-p0,thin*2);ctx.drawImage(q,p0,y-thin*.42,p1-p0,thin*.84);ctx.drawImage(q,p0,y-thin*.16,p1-p0,thin*.32);}
        else{ctx.drawImage(g,x-thin,p0,thin*2,p1-p0);ctx.drawImage(q,x-thin*.42,p0,thin*.84,p1-p0);ctx.drawImage(q,x-thin*.16,p0,thin*.32,p1-p0);}
      }else{
        const r=geo.cw*(b.reach||1.6)*easeOut(k);ctx.globalAlpha=(1-k)*.95;ctx.drawImage(q,x-r,y-r,r*2,r*2);ctx.globalAlpha=(1-k)*.8;ctx.drawImage(g,x-r*1.35,y-r*1.35,r*2.7,r*2.7);
      }
    }
    for(let j=bolts.length-1;j>=0;j--){
      const b=bolts[j],k=(t-b.t)/b.d;if(k>=1){bolts.splice(j,1);continue;}if(k<0)continue;
      const [x0,y0]=at(b.a),[x1,y1]=at(b.b),n=6;ctx.globalAlpha=1-k;
      for(const [w,c] of [[5,b.c],[2,'#fffbe0']]){
        ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(x0,y0);
        for(let q=1;q<n;q++)ctx.lineTo(mix(x0,x1,q/n)+wild(9,-9),mix(y0,y1,q/n)+wild(9,-9));
        ctx.lineTo(x1,y1);ctx.stroke();
      }
    }
    for(let j=lines.length-1;j>=0;j--){
      const l=lines[j],k=(t-l.t)/l.d;if(k>=1){lines.splice(j,1);continue;}if(k<0)continue;
      const g=glow('#ffd35c');
      l.ids.forEach((i,q)=>{const p=clamp(k*2.2-q*.13,0,1);if(p<=0||p>=1)return;const [x,y]=at(i),r=geo.cw*.95;ctx.globalAlpha=Math.sin(p*Math.PI);ctx.drawImage(g,x-r,y-r,r*2,r*2);});
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    for(let j=rings.length-1;j>=0;j--){
      const r=rings[j],k=(t-r.t)/r.d;if(k>=1){rings.splice(j,1);continue;}if(k<0)continue;
      ctx.globalAlpha=(1-k)*.8;ctx.lineWidth=r.w*(1-k)+.4;ctx.strokeStyle=r.c;ctx.beginPath();ctx.arc(r.x,r.y,mix(r.r0,r.r1,easeOut(k)),0,TAU);ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  // A rope of light runs round the frame for as long as the sun stands still, and sparks rise from the furrows.
  function festoon(t){
    const {pad,w,h}=geo,x=pad-4,y=pad-4,W=w+8,H=h+8,round=2*(W+H),left=Joy.progress();
    ctx.save();ctx.globalAlpha=.9;ctx.lineWidth=6;ctx.strokeStyle='#ffb52e';ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y,W,H,11):ctx.rect(x,y,W,H);ctx.stroke();
    ctx.lineWidth=3;ctx.strokeStyle='#fffbe0';ctx.setLineDash([16,20]);ctx.lineDashOffset=quiet?0:-t/14;ctx.stroke();ctx.setLineDash([]);ctx.restore();
    if(quiet||thrifty())return;
    ctx.globalCompositeOperation='lighter';
    for(let j=0;j<10;j++){
      let d=((t/2600+j/10)%1)*round,px,py;if(d<W){px=x+d;py=y;}else if((d-=W)<H){px=x+W;py=y+d;}else if((d-=H)<W){px=x+W-d;py=y+H;}else{px=x;py=y+H-(d-W);}
      const r=14+4*Math.sin(t/90+j);ctx.globalAlpha=.9;ctx.drawImage(glow(j%2?'#ffd35c':'#ff7a5a'),px-r,py-r,r*2,r*2);
    }
    ctx.globalAlpha=.16+.08*Math.sin(t/118);ctx.drawImage(glow('#ffc24a'),pad-w*.2,pad+h*(1-left)*.4,w*1.4,h*1.3);
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    if(bits.length<120&&Math.random()<.5)bits.push({x:pad+wild(w),y:pad+h,vx:wild(24,-24),vy:wild(-120,-300),g:60,drag:.5,life:0,max:wild(1.3,.7),size:wild(geo.R*.3,geo.R*.13),c:['#ffd35c','#ff9d5a','#fff3b0'][Math.floor(wild(3))],kind:'spark',r:0,vr:0});
  }
  function drawTexts(t){
    for(let j=texts.length-1;j>=0;j--){
      const q=texts[j],k=(t-q.t)/q.d;if(k>=1){texts.splice(j,1);continue;}if(k<0)continue;
      const s=k<.2?back(k/.2):1,f=q.size*s;
      ctx.globalAlpha=k<.65?1:1-(k-.65)/.35;ctx.font='800 '+f.toFixed(1)+'px "Seogwan",serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
      const y=q.y-geo.ch*.55*easeOut(k);ctx.lineWidth=f*.24;ctx.strokeStyle='#3b1c06';ctx.strokeText(q.text,q.x,y);
      const g=ctx.createLinearGradient(0,y-f*.5,0,y+f*.5);g.addColorStop(0,'#fffbe0');g.addColorStop(.55,'#ffd65a');g.addColorStop(1,'#f08a1c');ctx.fillStyle=g;ctx.fillText(q.text,q.x,y);
    }
    ctx.globalAlpha=1;
  }

  /* ── 매 프레임 ── */
  const lively=t=>t<busyUntil||dying.length||bits.length||beams.length||rings.length||bolts.length||texts.length||lines.length||shake>.2||punch||tiles.some(o=>o?.a);
  function draw(t){
    if(!on)return;
    if(!visible()){if(canvas.style.visibility!=='hidden')canvas.style.visibility='hidden';last=0;return;}
    if(canvas.style.visibility==='hidden')canvas.style.visibility='';
    if(!geo&&!measure())return;
    if(!tiles.length){if(S.puzzle)settle(S.puzzle);else return;}
    if(intro&&(typeof HarvestStage==='undefined'||HarvestStage.wanted()===HarvestStage.active()))rain();
    const fest=Joy.fever();if(fest!==party){party=fest;dirty=true;}
    const active=lively(t)||party&&!quiet&&!thrifty(),pulse=selected>=0||hinted.length||pull,powers=tiles.some(o=>o?.s||o?.m);
    // Between moves only what glows needs another frame.
    if(!active&&!dirty){
      const gap=pulse?33:powers&&!quiet&&!thrifty()?50:quiet||thrifty()?1e9:90;
      if(t-lastIdle<gap)return;
    }
    const dt=last?clamp((t-last)/1000,0,.05):0;last=t;lastIdle=t;dirty=false;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,geo.w+geo.pad*2,geo.h+geo.pad*2);
    if(shake>.2){ctx.translate(wild(shake,-shake),wild(shake,-shake));shake*=Math.exp(-dt*13);}else shake=0;
    // A great effect knocks the whole field towards the player for a moment.
    if(punch>.004){const k=1+punch,X=geo.pad+geo.w/2,Y=geo.pad+geo.h/2;ctx.translate(X*(1-k),Y*(1-k));ctx.scale(k,k);punch*=Math.exp(-dt*11);}else punch=0;
    ctx.drawImage(drawBed(),0,0,geo.w+geo.pad*2,geo.h+geo.pad*2);
    ctx.save();ctx.beginPath();ctx.rect(geo.pad-geo.cw*.1,geo.pad-2,geo.w+geo.cw*.2,geo.h+geo.pad);ctx.clip();
    let top=null;
    for(let i=0;i<SIZE;i++){const o=tiles[i];if(!o)continue;if(o.a?.lift||i===pressed&&pull||i===selected){top=[...(top||[]),o];continue;}drawToken(o,t);}
    for(let j=0;j<dying.length;){if(drawDying(dying[j],t))j++;else dying.splice(j,1);}
    for(let i=0;i<SIZE;i++){const land=terrainAt(i);if(land&&tiles[i]&&!tiles[i].a)weatherOver(land,i,t);}
    if(top)for(const o of top)drawToken(o,t);
    ctx.restore();
    if(party)festoon(t);
    drawBeams(t);drawBits(dt);drawTexts(t);
    // Once in a while a slant of sunlight crosses the glaze.
    if(!quiet&&!thrifty()&&!active&&!pulse){
      const q=(t/5200)%1;if(q<.16){const x=geo.pad+(q/.16*1.5-.25)*geo.w;ctx.save();ctx.beginPath();ctx.rect(geo.pad,geo.pad,geo.w,geo.h);ctx.clip();ctx.translate(x,geo.pad+geo.h/2);ctx.rotate(.42);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.2;ctx.drawImage(glow('#fff2c0'),-geo.cw*.8,-geo.h,geo.cw*1.6,geo.h*2);ctx.restore();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}
    }
    heat=Math.max(0,heat-dt*.8);
  }

  /* ── 퍼즐이 부르는 순서: 바꾸기 → 거두기 → 내려앉기 → 자리잡기 ── */
  function hold(ms){busyUntil=Math.max(busyUntil,now()+ms);}
  function ready(){return on&&visible()&&!!(geo||measure());}
  function swap(a,b,ok,ms){
    if(!ready())return;const t=now(),dx=b%N-a%N,dy=Math.floor(b/N)-Math.floor(a/N),A=tiles[a],B=tiles[b];if(!A||!B)return;
    selected=-1;pull=null;pressed=-1;hinted=[];hold(ms+40);
    if(!ok){A.a={kind:'refuse',t,d:ms,fx:dx,fy:dy,lift:.0001};B.a={kind:'refuse',t,d:ms,fx:-dx,fy:-dy};return;}
    tiles[a]=B;tiles[b]=A;A.i=b;B.i=a;
    A.a={kind:'slide',t,d:ms,fx:-dx,fy:-dy,lift:.14};B.a={kind:'slide',t,d:ms,fx:dx,fy:dy};
  }
  // Where every token of the next board came from: a row above, the same place, or above the frame.
  const origin=(falls,i)=>i-falls[i]*N;
  function clear(prev,frame,ms){
    if(!ready())return;
    const t=now(),gone=new Set(frame.removed),reborn=new Set();
    for(let i=0;i<SIZE;i++){const from=origin(frame.falls,i);if(from>=0&&gone.has(from))reborn.add(from);}
    // Tokens that made a power run into it; the rest burst where they stand.
    const into=new Map();
    for(const b of reborn){
      const queue=[b],seen=new Set([b]);
      while(queue.length){const i=queue.pop();for(const d of [-1,1,-N,N]){const j=i+d;if(j<0||j>=SIZE||seen.has(j)||!gone.has(j)||Math.abs(d)===1&&Math.floor(i/N)!==Math.floor(j/N)||prev[j].h!==prev[b].h||prev[j].s)continue;seen.add(j);into.set(j,b);queue.push(j);}}
    }
    const depth=frame.depth;
    for(const {k:s,i,r} of frame.fx||[]){
      const c=BODY[slotOf(prev[i].h)][1],big=!!frame.merged;
      if(s==='row'||s==='col'){beams.push({kind:s,i,t,d:big?430:330,c,wide:big?1.9:1.5});shake=Math.max(shake,quiet?0:big?5:3.2);}
      else if(s==='pop'){const [x,y]=at(i);beams.push({kind:'ball',i,t,d:300,c:'#ff9d3a',reach:1.25});rings.push({x,y,t,d:300,r0:geo.R*.4,r1:geo.cw*1.7,c:'#ffe48a',w:6});shake=Math.max(shake,quiet?0:3);}
      else if(s==='burst'){const q=(r||1)+.7;beams.push({kind:'ball',i,t,d:360+90*(r-1||0),c:'#ffb02e',reach:q});const [x,y]=at(i);rings.push({x,y,t,d:360,r0:geo.R*.4,r1:geo.cw*(q+.6),c:'#fff0b8',w:7});shake=Math.max(shake,quiet?0:r>1?8:5);}
      else if(s==='wild'){beams.push({kind:'ball',i,t,d:420,c:'#d59bff',reach:1.3});for(const j of frame.removed)if(j!==i)bolts.push({a:i,b:j,t:t+wild(60),d:300,c:BODY[slotOf(prev[j].h)][0]});shake=Math.max(shake,quiet?0:4.5);}
      else if(s==='all'){const [x,y]=at(i);beams.push({kind:'ball',i,t,d:620,c:'#fff0b0',reach:6});for(let j=0;j<3;j++)rings.push({x,y,t:t+j*90,d:560,r0:geo.R*.4,r1:geo.w*.95,c:['#fffbe0','#ffce54','#ff8d5a'][j],w:12});shake=Math.max(shake,quiet?0:10);}
    }
    const far=i=>frame.triggered.length?Math.min(...frame.triggered.map(j=>Math.abs(j%N-i%N)+Math.abs(Math.floor(j/N)-Math.floor(i/N)))):0;
    for(const i of frame.removed){
      const o=tiles[i]||make(prev[i],i);if(reborn.has(i)){tiles[i]=o;continue;}
      const wait=Math.min(ms*.45,far(i)*14);
      dying.push({...o,i,t:t+wait,d:ms*1.25,into:into.get(i),power:into.has(i)?0:depth>=4?1.5:depth>=2?1.2:1});tiles[i]=null;
    }
    for(const b of reborn){const o=tiles[b];if(o)o.a={kind:'prize',t:t+ms*.5,d:240};}
    if(!quiet){punch=Math.max(punch,Math.min(.045,frame.removed.length>8?.0013*frame.removed.length:0));shake=Math.max(shake,Math.min(5.5,(depth-1)*1.1));heat=Math.min(1,heat+.12*depth);}
    hold(ms*1.4);
  }
  function drop(frame,ms){
    if(!ready())return;
    const t=now(),next=Array(SIZE),most=Math.max(1,...frame.falls);
    for(let i=0;i<SIZE;i++){
      const p=frame.board[i],d=frame.falls[i],from=origin(frame.falls,i);
      let o=from>=0?tiles[from]:null;
      const powered=o&&(o.s||'')!==(p.s||'')&&p.s;
      if(!o)o=make(p,i);
      if(o.h!==p.h||(o.s||'')!==(p.s||'')){o.h=p.h;o.s=p.s||'';o.k=slotOf(p.h);}
      o.m=p.t||'';o.i=i;next[i]=o;
      if(d>0){
        const span=ms*(.55+.45*Math.sqrt(d/most)),wait=(ms-span)*.6*((i%N)%2?.6:.2);
        o.a={kind:'fall',t:t+wait,d:span-wait*.5,from:-d};
      }else if(powered)o.a={kind:'born',t,d:Math.max(260,ms*1.3)};
      if(powered){const [x,y]=at(i);rings.push({x,y,t,d:420,r0:geo.R*.3,r1:geo.R*2.2,c:'#ffe48a',w:6});}
    }
    tiles=next;hold(ms+260);
  }
  // Whatever happened on the way, the picture ends as the puzzle's own board.
  function settle(board,o={}){
    if(!on||!board)return;
    const was=tiles;tiles=board.map((p,i)=>{const q=was[i];if(q&&q.h===p.h&&(q.s||'')===(p.s||'')){q.i=i;q.m=p.t||'';q.k=slotOf(p.h);return q;}return make(p,i);});
    if(geo&&o.shuffled){const t=now();tiles.forEach((q,i)=>{q.a={kind:'born',t:t+(i%N+Math.floor(i/N))*22,d:300};});hold(700);}
    if(geo&&o.linkAt!=null&&tiles[o.linkAt]){const [x,y]=at(o.linkAt),t=now();tiles[o.linkAt].a={kind:'born',t,d:420};rings.push({x,y,t,d:520,r0:geo.R*.3,r1:geo.R*2.8,c:'#fff0ac',w:8});beams.push({kind:'ball',i:o.linkAt,t,d:420,c:'#ffce54',reach:1.2});hold(560);}
    dirty=true;
  }
  // Herbs about to go off take on their power one after another, so the eye can follow what is coming.
  function arm(ids,board,ms){
    if(!ready())return;
    const t=now(),gap=Math.min(46,ms*.55/Math.max(1,ids.length));
    ids.forEach((i,n)=>{
      const o=tiles[i];if(!o)return;o.s=board[i].s||'';o.a={kind:'born',t:t+n*gap,d:250};
      const [x,y]=at(i);rings.push({x,y,t:t+n*gap,d:320,r0:geo.R*.3,r1:geo.R*2,c:'#ffe48a',w:5});
    });
    hold(ms+120);
  }
  // A new field: every row drops in from above, the bottom row first. The rows wait for the first
  // frame that has a place for them, because a field is sown while its page is still hidden.
  function sow(board){
    dying=[];bits=[];beams=[];rings=[];bolts=[];texts=[];lines=[];shake=punch=0;tiles=board.map(make);
    for(const p of board)if(on)icon(p.h);
    intro=on&&!quiet;dirty=true;
  }
  function rain(){
    intro=false;const t=now();
    tiles.forEach((o,i)=>{const row=Math.floor(i/N);o.a={kind:'fall',t:t+(N-1-row)*70+(i%N)*26+60,d:330,from:-(row+1.6)};});hold(1200);
  }
  function sync(board,o={}){
    if(!on)return;
    selected=o.selected??-1;hinted=o.hinted||[];
    if(!intro&&(!lively(now())||!tiles.length))settle(board);
    dirty=true;
  }
  function touch(i,dx=0,dy=0){
    // It gives under the finger at once and springs back when let go.
    if(i!==pressed){if(pressed>=0&&!quiet){const o=tiles[pressed];if(o&&!o.a)o.a={kind:'land',t:now(),d:300,f:.3};}if(i>=0)pressAt=now();}
    pressed=i;pull=null;
    if(i>=0&&geo&&(dx||dy)){
      // The token follows the finger along the one line it can move on.
      if(Math.abs(dx)>Math.abs(dy))pull=[clamp(dx,-geo.cw*.55,geo.cw*.55),0];else pull=[0,clamp(dy,-geo.ch*.55,geo.ch*.55)];
    }
    dirty=true;
  }
  function word(ids,text,big,lift=0){
    if(!ready()||!ids.length)return;
    let x=0,y=0;for(const i of ids){const p=at(i);x+=p[0];y+=p[1];}
    texts.push({x:clamp(x/ids.length,geo.pad+34,geo.pad+geo.w-34),y:clamp(y/ids.length+geo.ch*lift,geo.pad+30,geo.pad+geo.h),text,size:big?25:19,t:now(),d:900});
  }
  function bingo(ids){if(ready()&&!quiet)lines.push({ids,t:now(),d:900});}
  // Screen place of a token, for herbs that fly out of the board.
  function spot(i){const r=host.getBoundingClientRect(),k=r.width/(geo?.w||r.width||1);return geo?[r.left+(i%N+.5)*geo.cw*k,r.top+(Math.floor(i/N)*geo.ch+geo.cy)*k]:null;}
  function attach(el){
    if(on&&host===el)return;
    host=el;on=false;
    if(typeof window==='undefined'||typeof window.CanvasRenderingContext2D!=='function'||typeof Image!=='function'||!el.parentElement?.append)return;
    canvas=canvas||document.createElement('canvas');canvas.id='fieldCanvas';canvas.setAttribute('aria-hidden','true');
    ctx=canvas.getContext('2d');if(!ctx?.setTransform)return;
    el.parentElement.append(canvas);on=true;geo=null;
    quiet=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.classList.add('hb-canvas');
    if(window.ResizeObserver)new ResizeObserver(()=>{if(visible()){measure();dirty=true;}}).observe(el);
    window.addEventListener('resize',()=>{measure();dirty=true;});
    document.fonts?.ready?.then(()=>{sprites.clear();dirty=true;});
  }
  return {attach,draw,measure,swap,arm,clear,drop,settle,sow,sync,touch,word,bingo,spot,icon,bowlPicture,sprite,BODY,SHAPE,live:()=>ready(),on:()=>on,heat:()=>heat,redraw(){dirty=true;},
    state:()=>({bits:bits.length,dying:dying.length,beams:beams.length,sprites:sprites.size,geo,dpr})};
})();

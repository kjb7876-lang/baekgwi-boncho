/* 이야기 그림판: 서막 다섯 장면, 우두머리의 등장, 거점의 장(도착·수복)을 캔버스 한 장에 그린다.
   그림은 이미 있는 전장 그림, 목판 지도, 인물 그림이고 여기서는 밤빛과 먹, 불빛과 물을 얹는다.
   보여 주기만 하므로 저장 값과 시드 난수에는 손대지 않는다. 글은 title.js, boss-scene.js, ceremony.js가 놓는다. */
const Tableau=(()=>{
  const TAU=Math.PI*2,R=Math.random,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,k)=>a+(b-a)*k,soft=k=>k*k*(3-2*k),ramp=(t,a,b)=>soft(clamp((t-a)/(b-a),0,1));
  const calm=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const thrifty=()=>typeof CombatFX!=='undefined'&&CombatFX.thrifty();
  const play=(key,n)=>{if(typeof sfx==='function')sfx(key,n);};
  let cv=null,g=null,W=0,H=0,q=1,on=false,scene=null,born=0,last=0,raf=0,drawn=0,shake=0,bits=[],plates=new Map(),dark=new Map(),pics=new Map(),cues=[],leaving=0;

  /* ── 그림 불러오기 ── */
  const source=art=>art==='map'?mapSheet():art.startsWith('face:')?window.BOSS_PORTRAITS?.[art.slice(5)]||window.ACTOR_SPRITES?.[art.slice(5)]:window.ACTOR_SPRITES?.[art]||window.FIELD_LANDSCAPES?.[art]||window.CAMPAIGN_LANDSCAPES?.[art]||(art==='rural'?window.BATTLE_LANDSCAPE:'')||TitleScreen.art[art]||'';
  function mapSheet(){return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="960" height="1056" viewBox="0 0 320 352">'+CampaignAtlas.sheet('land')+'</svg>');}
  function fetch(list){
    return Promise.all(list.map(art=>{
      if(pics.has(art))return pics.get(art).wait;
      const im=new Image(),item={im,ok:false};pics.set(art,item);im.src=source(art);
      return item.wait=(im.decode?im.decode():Promise.resolve()).then(()=>{item.ok=true;}).catch(()=>{});
    }));
  }
  const pic=art=>pics.get(art)?.ok?pics.get(art).im:null;
  const canvasOf=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c;};

  /* ── 붓 ── */
  const glows=new Map();
  function glow(x,y,r,rgb,a){
    if(!(a>.004))return;
    let c=glows.get(rgb);
    if(!c){c=canvasOf(64,64);const p=c.getContext('2d'),s=p.createRadialGradient(32,32,0,32,32,32);s.addColorStop(0,'rgba('+rgb+',1)');s.addColorStop(.3,'rgba('+rgb+',.5)');s.addColorStop(.65,'rgba('+rgb+',.14)');s.addColorStop(1,'rgba('+rgb+',0)');p.fillStyle=s;p.fillRect(0,0,64,64);glows.set(rgb,c);}
    const op=g.globalCompositeOperation;g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(1,a);g.drawImage(c,x-r,y-r,r*2,r*2);g.globalAlpha=1;g.globalCompositeOperation=op;
  }
  const shade=(x0,y0,x1,y1,stops)=>{const s=g.createLinearGradient(x0,y0,x1,y1);stops.forEach(([k,c])=>s.addColorStop(k,c));return s;};
  const wash=(fill,op='source-over',a=1)=>{g.globalCompositeOperation=op;g.globalAlpha=a;g.fillStyle=fill;g.fillRect(-60,-60,W+120,H+120);g.globalAlpha=1;g.globalCompositeOperation='source-over';};
  // A shape with a torn, wet edge: used for spreading ink and for the front of the plague.
  function blot(x,y,r,seed,t=0,p=g){
    p.beginPath();
    for(let i=0;i<=56;i++){
      const a=i/56*TAU,k=r*(1+.13*Math.sin(3*a+seed)+.085*Math.sin(7*a+seed*2.3+t*.5)+.05*Math.sin(15*a+seed*5.1-t*.4)+.026*Math.sin(29*a+seed*9));
      i?p.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k):p.moveTo(x+Math.cos(a)*k,y+Math.sin(a)*k);
    }
    p.closePath();
  }
  /* A landscape painting stood on row `hy` of the screen. Above its top edge the painting runs on, turned upward and sunk into the dark.
     o: art, x (which part is in the middle, 0..1), u (screen px per painting px), base (row where the ground begins, of 350). */
  function plate(key,o,paint){
    const old=plates.get(key);if(old)return old;
    const im=pic(o.art);if(!im)return null;
    const pan=o.pan||0,w=W+pan*2,h=o.h||H,d=Math.min(1.35,q),c=canvasOf(w*d,h*d),p=c.getContext('2d'),k=im.naturalHeight/350,wide=im.naturalWidth/k;
    p.setTransform(d,0,0,d,0,0);p.imageSmoothingQuality='high';
    const u=o.u,left=clamp(o.x*wide-w/2/u,0,Math.max(0,wide-w/u)),top=o.hy-o.base*u;
    p.drawImage(im,left*k,0,w/u*k,350*k,0,top,w,350*u);
    if(top>0){p.save();p.translate(0,top);p.scale(1,-1);p.drawImage(im,left*k,2*k,w/u*k,Math.min(150,top/u+2)*k,0,-1,w,Math.min(150,top/u+2)*u);p.restore();}
    paint?.(p,w,h,{u,left,top});
    const out={c,w,h,pan,u,left,top};plates.set(key,out);return out;
  }
  const lay=(pl,x=0,y=0,a=1)=>{if(!pl)return;g.globalAlpha=a;g.drawImage(pl.c,x-pl.pan,y,pl.w,pl.h);g.globalAlpha=1;};
  // Where a point of the painting stands on the screen.
  const spot=(pl,px,py)=>[(px-pl.left)*pl.u-pl.pan,pl.top+py*pl.u];
  // The same figure as a flat shadow of one colour.
  function shadow(art,color,keep=0){
    const key=art+color+keep;if(dark.has(key))return dark.get(key);
    const im=pic(art);if(!im)return null;
    const c=canvasOf(im.naturalWidth,im.naturalHeight),p=c.getContext('2d');p.drawImage(im,0,0);p.globalCompositeOperation='source-atop';p.globalAlpha=1-keep;p.fillStyle=color;p.fillRect(0,0,c.width,c.height);
    dark.set(key,c);return c;
  }
  function person(key,x,y,size,flip,breath){
    if(typeof CombatSprites==='undefined'||!pic(key))return;
    g.fillStyle='rgba(6,4,8,.5)';g.beginPath();g.ellipse(x,y+1,size*.26,size*.055,0,0,TAU);g.fill();
    g.save();g.translate(x,y);if(flip)g.scale(-1,1);CombatSprites.draw(g,key,size,0,{step:0,move:0,lean:0,breath:breath||0,reach:0});g.restore();
  }
  function mist(y,h,speed,a,t,tint){
    const own=pic('mist'),im=own&&(tint?shadow('mist',tint,.12):own);if(!im)return;const w=Math.round(h*own.naturalWidth/own.naturalHeight*q)/q,x=Math.round(-((t*speed)%w+w)%w*q)/q;g.globalAlpha=a;for(let i=x;i<W;i+=w)g.drawImage(im,i,y,w,h);g.globalAlpha=1;
  }
  // Loose pieces in the air. Each scene names its own kind.
  function air(n,make,move,paint,dt){
    n=Math.round(n*(thrifty()?.45:1));while(bits.length<n)bits.push(make(true));
    for(const b of bits){if(move(b,dt)===false)Object.assign(b,make(false));paint(b);}
    g.globalAlpha=1;
  }
  // The official seal of 솔재현, pressed hard.
  function seal(x,y,s,k,tilt=-.05){
    if(k<=0)return;const z=mix(2.1,1,Math.min(1,k));
    g.save();g.translate(x,y);g.rotate(tilt);g.scale(z,z);g.globalAlpha=Math.min(1,k*1.4)*.95;g.lineJoin='round';
    g.fillStyle='#b8291a';g.beginPath();if(g.roundRect)g.roundRect(-s/2,-s/2,s,s,s*.07);else g.rect(-s/2,-s/2,s,s);g.fill();
    g.strokeStyle='#fbe9cb';g.lineWidth=s*.035;g.strokeRect(-s*.425,-s*.425,s*.85,s*.85);
    g.fillStyle='#fdeed2';g.textAlign='center';g.textBaseline='middle';g.font='900 '+(s*.38).toFixed(1)+'px Seogwan,serif';
    [['솔',1,-1],['재',1,1],['현',-1,-1],['인',-1,1]].forEach(([c,a,b])=>g.fillText(c,a*s*.2,b*s*.195));
    g.restore();
  }

  /* ── 장면 1. 실록에 남은 일: 옛 지도 위로 서쪽 변방에서부터 땅이 타들어 간다 ── */
  const TOWNS=[[95,104,.5],[112.5,121,1.0],[127.3,143.8,1.5],[126.2,176.5,2.0],[160.2,193.1,2.5,1],[150,78,3.0],[205,186,3.3],[189,220,3.5],[150,236,3.7],[205,262,3.9],[152,280,4.1]];
  /* The scorched land, in the map's own coordinates. Cutting along the coastline is dear, so it is painted
     on its own sheet twelve times a second and cut with a ready-made mask; the camera still moves every frame. */
  const burn={};
  function stain(t){
    if(typeof Path2D==='undefined')return null;
    const r=thrifty()?1.5:2.4;
    if(burn.r!==r){
      burn.r=r;burn.at=-9;burn.c=canvasOf(320*r,352*r);burn.mask=canvasOf(320*r,352*r);burn.roads=new Path2D(AtlasMaps.land.roads);
      const m=burn.mask.getContext('2d');m.scale(r,r);m.fill(new Path2D(AtlasMaps.land.coast));
    }
    if(t>=burn.at&&t-burn.at<.08)return burn.c;
    burn.at=t;const p=burn.c.getContext('2d'),front=8+ramp(t,.4,4.9)*250;
    p.setTransform(r,0,0,r,0,0);p.globalCompositeOperation='source-over';p.clearRect(0,0,320,352);
    blot(95,104,front,2.1,t,p);const s=p.createRadialGradient(95,104,0,95,104,front);s.addColorStop(0,'rgba(12,1,2,.93)');s.addColorStop(.7,'rgba(35,5,4,.92)');s.addColorStop(1,'rgba(62,15,9,.9)');p.fillStyle=s;p.fill();
    p.globalCompositeOperation='source-atop';p.strokeStyle='rgba(255,92,40,'+(.42+.14*Math.sin(t*5)).toFixed(3)+')';p.lineWidth=1.1;p.stroke(burn.roads);
    p.globalCompositeOperation='source-over';blot(95,104,front,2.1,t,p);p.strokeStyle='rgba(255,120,50,.34)';p.lineWidth=7;p.stroke();p.strokeStyle='rgba(255,206,130,.85)';p.lineWidth=1.3;p.stroke();
    p.globalCompositeOperation='destination-in';p.drawImage(burn.mask,0,0,320,352);
    return burn.c;
  }
  // The map is a vector drawing: left as it is, the browser would trace it anew at every step of the zoom.
  function paper(im){
    const r=thrifty()?3:4;if(burn.paper&&burn.k===r)return burn.paper;
    burn.k=r;burn.paper=canvasOf(320*r,352*r);burn.paper.getContext('2d').drawImage(im,0,0,320*r,352*r);return burn.paper;
  }
  const plagueMap={
    art:['map'],
    cues:[[.5,()=>play('crackle')],[2.55,()=>{play('boss');shake=.7;}]],
    draw(t,dt){
      const im=pic('map');wash('#0a0706');if(!im)return;
      // From the border town back to the whole country.
      const k=ramp(t,.2,5.2),full=Math.min(W/312,H*.62/330),z=mix(full*2.5,full,k),fx=mix(108,157,k),fy=mix(116,170,k),x0=W/2-fx*z,y0=H*mix(.33,.35,k)-fy*z;
      g.save();g.translate(W/2,H*.34);g.rotate(mix(-.045,-.012,k));g.translate(-W/2,-H*.34);g.translate(x0,y0);g.scale(z,z);
      g.drawImage(paper(im),0,0,320,352);
      const st=stain(t);if(st)g.drawImage(st,0,0,320,352);
      for(const [x,y,at,big] of TOWNS){
        const a=t-at;if(a<0)continue;const pop=1-clamp(a/.7,0,1);
        blot(x,y,(big?11:5.6)*ramp(a,0,.8),x,t*.8);g.globalCompositeOperation='multiply';g.fillStyle='rgba(24,5,9,.82)';g.fill();g.globalCompositeOperation='source-over';
        glow(x,y,(big?22:10)*(1+pop*.8),'255,84,40',.34+.5*pop+.1*Math.sin(t*4+x));
        if(big&&a<1.3){g.strokeStyle='rgba(255,190,120,'+(.8*(1-a/1.3)).toFixed(3)+')';g.lineWidth=1.6;g.beginPath();g.arc(x,y,8+a*58,0,TAU);g.stroke();}
      }
      g.restore();
      wash(shade(0,0,0,H,[[0,'rgba(8,5,5,.86)'],[.13,'rgba(8,5,5,.1)'],[.5,'rgba(8,5,5,0)'],[.7,'rgba(8,5,5,.94)'],[1,'#080505']]));
      if(!thrifty())wash('#ff9a50','overlay',.05+.03*Math.sin(t*9)*Math.sin(t*3.1));
      air(46,f=>({x:R()*W,y:f?R()*H*.7:H*.66,v:12+R()*26,a:R()*TAU,s:.7+R()*1.7,l:f?R():1}),(b,d)=>{b.y-=b.v*d;b.a+=d*2;b.x+=Math.sin(b.a)*8*d;b.l-=d*.16;return b.l>0;},b=>{g.globalAlpha=clamp(b.l,0,1)*.8;g.fillStyle=b.s>1.6?'#ffc37a':'#e8683a';g.fillRect(b.x,b.y,b.s,b.s);},dt);
    }
  };

  /* ── 장면 2. 지어낸 이야기: 새로 덮은 무덤 너머에서 북이 울린다 ── */
  const BEATS=[1.35,1.8,3.0,3.45,5.2,5.65,7.6,8.05];
  const MOUNDS=[[.16,.455,.19],[.52,.44,.17],[.86,.452,.2],[.31,.51,.27],[.74,.52,.29]];
  const graves={
    art:['hwanghae-2','ghost','mist'],
    cues:BEATS.map((at,i)=>[at,()=>{if(i<4)play('drum');shake=i%2?.55:.36;graves.beat=at;for(let n=0;n<14;n++)dust.push({x:R()*W,y:H*(.5+.06*R()),vy:-60-R()*110,vx:(R()-.5)*40,s:1+R()*2.2,l:.8});}]),
    draw(t,dt){
      const pl=plate('graves',{art:'hwanghae-2',x:.66,u:Math.max(1.5,H*.0021),base:210,hy:H*.47,pan:26},(p,w,h)=>{
        p.globalCompositeOperation='multiply';const s=p.createLinearGradient(0,0,0,h*.55);s.addColorStop(0,'#20283c');s.addColorStop(.6,'#5c6070');s.addColorStop(1,'#4a4650');p.fillStyle=s;p.fillRect(0,0,w,h);p.globalCompositeOperation='source-over';
      });
      wash('#07080c');lay(pl,-t*2.2);
      const since=t-(this.beat||-9),thump=since>=0&&since<.5?1-since/.5:0;if(t<1)this.beat=-9;
      // It stands behind the hill long before it is seen.
      const gh=shadow('ghost','#0b0710',.16),up=ramp(t,.6,4.6),gs=W*1.12,gx=W*.5-gs/2+Math.sin(t*.7)*4,gy=H*mix(.21,.03,up);
      glow(W*.52,H*.2,W*.62,'150,38,32',.42+.3*thump);
      if(gh){g.globalAlpha=mix(.3,.96,up);g.drawImage(gh,gx,gy,gs,gs*1.097);g.globalAlpha=1;}
      // With every beat of the drum the fire runs through its cracks; at the third line the eyes open.
      const eye=ramp(t,2.9,3.5),whole=pic('ghost');if(whole&&eye>0){g.globalAlpha=eye*(.2+.62*thump);g.drawImage(whole,gx,gy,gs,gs*1.097);g.globalAlpha=1;}
      for(const [x,y,r] of [[.21,.238,.085],[.288,.177,.05],[.341,.168,.05],[.405,.171,.036],[.443,.191,.036]]){const ex=gx+gs*x,ey=gy+gs*1.097*y,k=eye*(.7+.2*Math.sin(t*3+x*9)+.4*thump);glow(ex,ey,W*r*(1+.6*thump),'255,122,48',k*.8);glow(ex,ey,W*r*.34,'255,238,170',k);}
      mist(H*.37,H*.12,14,.5,t);
      g.fillStyle=shade(0,H*.44,0,H*.66,[[0,'#15141a'],[.5,'#0f0e12'],[1,'#080709']]);g.beginPath();g.moveTo(-60,H*.47);for(let x=-60;x<=W+60;x+=20)g.lineTo(x,H*(.468+.009*Math.sin(x*.021+1)));g.lineTo(W+60,H+60);g.lineTo(-60,H+60);g.fill();
      banners(t);
      for(const [x,y,s] of MOUNDS){
        const cx=x*W,cy=y*H,r=s*W*.7,h=r*.52,edge=k=>-h*Math.pow(Math.max(0,1-Math.pow(Math.abs(k),2.3)),.72);
        g.fillStyle='rgba(0,0,0,.6)';g.beginPath();g.ellipse(cx,cy+3,r*1.2,r*.15,0,0,TAU);g.fill();
        // Loose, freshly dug earth: an uneven outline with torn turf standing on it.
        g.beginPath();g.moveTo(cx-r,cy);for(let i=0;i<=40;i++){const k=i/20-1;g.lineTo(cx+k*r,cy+edge(k)+Math.sin(i*2.7+x*20)*r*.012);}g.quadraticCurveTo(cx,cy+r*.15,cx-r,cy);
        g.fillStyle=(()=>{const f=g.createLinearGradient(cx-r*.2,cy-h,cx+r*.2,cy+2);f.addColorStop(0,'#5a3a2c');f.addColorStop(.3,'#38231c');f.addColorStop(1,'#120c0c');return f;})();g.fill();
        g.lineWidth=1.3;for(let i=0;i<34;i++){const k=((i*61+x*90)%100)/50-1,d=((i*37)%100)/100,bx=cx+k*r*.95,by=cy+edge(k*.95)*(1-d*d*.86),l=r*(.05+.07*((i*29%10)/10));g.strokeStyle=d<.3?'rgba(214,118,76,'+(.34+.5*thump).toFixed(3)+')':'rgba(24,17,15,.85)';g.beginPath();g.moveTo(bx,by+2);g.quadraticCurveTo(bx+1,by-l*.6,bx+l*(.5+.3*Math.sin(t*2+i)),by-l);g.stroke();}
        g.strokeStyle='rgba(255,128,74,'+(.18+.55*thump).toFixed(3)+')';g.lineWidth=1.3;g.beginPath();for(let i=5;i<=35;i++){const k=i/20-1,px=cx+k*r,py=cy+edge(k)+Math.sin(i*2.7+x*20)*r*.012;i===5?g.moveTo(px,py):g.lineTo(px,py);}g.stroke();
      }
      if(since>=0&&since<1.1)for(let i=0;i<2;i++){const a=since-i*.14;if(a<0)continue;g.strokeStyle='rgba(255,170,110,'+(.55*(1-a/1.1)).toFixed(3)+')';g.lineWidth=2.4*(1-a/1.1);g.beginPath();g.ellipse(W*.5,H*.47,W*(.1+a*.85),H*(.012+a*.062),0,0,TAU);g.stroke();}
      crumbs(dt,'#8d6249');
      mist(H*.47,H*.14,-22,.62,t);
      wash(shade(0,0,0,H,[[0,'rgba(6,5,9,.5)'],[.2,'rgba(6,5,9,0)'],[.52,'rgba(8,7,10,0)'],[.7,'rgba(8,7,10,.95)'],[1,'#080709']]));
    }
  };
  // Burial banners: long cloth on poles, pulled by one wind.
  function banners(t){
    for(const [x,y,h,c] of [[.05,.45,.2,'#c9bfae'],[.41,.43,.17,'#8b2f2a'],[.95,.452,.22,'#b7ab98']]){
      const bx=x*W,by=y*H,bh=h*H;g.strokeStyle='#1c1411';g.lineWidth=2.4;g.beginPath();g.moveTo(bx,by);g.lineTo(bx+2,by-bh);g.stroke();
      g.fillStyle=c;g.globalAlpha=.6;g.beginPath();const n=9,w=W*.036;
      const off=k=>Math.sin(t*2.1+k*2.6+x*7)*9*k+k*13;
      for(let i=0;i<=n;i++){const k=i/n;g.lineTo(bx+3+off(k),by-bh+6+k*bh*.68);}for(let i=n;i>=0;i--){const k=i/n;g.lineTo(bx+3+w+off(k)*1.1,by-bh+6+k*bh*.68);}g.closePath();g.fill();g.globalAlpha=1;
    }
  }
  let dust=[];
  function crumbs(dt,color){
    for(let i=dust.length-1;i>=0;i--){const b=dust[i];b.l-=dt;if(b.l<=0){dust.splice(i,1);continue;}b.vy+=420*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;g.globalAlpha=clamp(b.l*2,0,1);g.fillStyle=b.c||color;g.fillRect(b.x,b.y,b.s,b.s);}
    g.globalAlpha=1;
  }

  /* ── 장면 3. 솔재현 약방: 처마에 등불이 하나 더 걸린다 ── */
  function lantern(x,y,s,lit,sway){
    g.save();g.translate(x,y);g.rotate(sway);
    g.strokeStyle='#120b08';g.lineWidth=1.4;g.beginPath();g.moveTo(0,-s*1.5);g.lineTo(0,0);g.stroke();
    if(lit>0)glow(0,s*.6,s*4.6,'255,166,74',.5*lit);
    g.fillStyle='#24150c';g.fillRect(-s*.42,-s*.04,s*.84,s*.13);g.fillRect(-s*.36,s*1.06,s*.72,s*.12);
    const f=g.createLinearGradient(-s*.5,0,s*.5,0);const c=lit>0?['#e07a2c','#fff0b8','#d86a24']:['#3a2a20','#6a5340','#2c1f18'];f.addColorStop(0,c[0]);f.addColorStop(.5,c[1]);f.addColorStop(1,c[2]);
    g.fillStyle=f;g.beginPath();g.moveTo(-s*.36,s*.08);g.quadraticCurveTo(-s*.62,s*.56,-s*.34,s*1.07);g.lineTo(s*.34,s*1.07);g.quadraticCurveTo(s*.62,s*.56,s*.36,s*.08);g.closePath();g.fill();
    g.strokeStyle='rgba(60,28,10,.7)';g.lineWidth=1;for(const k of [.3,.55,.8]){g.beginPath();g.moveTo(-s*.5,s*k);g.lineTo(s*.5,s*k);g.stroke();}
    g.strokeStyle='#8f2413';g.lineWidth=2;g.beginPath();g.moveTo(0,s*1.18);g.lineTo(0,s*1.62);g.stroke();
    if(lit>0)glow(0,s*.56,s*1.3,'255,236,180',.85*lit);
    g.restore();
  }
  const LIT=3.1;
  const shop={
    art:['coast','missionary','healer','mist'],
    cues:[[2.35,()=>play('chest')],[LIT,()=>{play('star',2);play('amen');}]],
    draw(t,dt){
      const u=Math.max(W/232,H*.0021),hy=H*.545,pl=plate('shop',{art:'coast',x:.13,u,base:226,hy,pan:8},(p,w,h,at)=>{
        p.globalCompositeOperation='multiply';const s=p.createLinearGradient(0,0,0,h*.7);s.addColorStop(0,'#1f2c4c');s.addColorStop(.5,'#46557a');s.addColorStop(1,'#39435c');p.fillStyle=s;p.fillRect(0,0,w,h);p.globalCompositeOperation='source-over';
      });
      wash('#070a10');const push=ramp(t,0,7);g.save();g.translate(W*.55,H*.4);g.scale(1+.06*push,1+.06*push);g.translate(-W*.55,-H*.4);
      lay(pl);
      if(pl){
        const at=(x,y)=>spot(pl,x,y),flick=1+.05*Math.sin(t*11)+.05*Math.sin(t*7.3),warm=ramp(t,LIT,LIT+.7);
        for(const [x,y,r,a] of [[40,190,46,.42],[191,193,34,.4],[118,196,60,.26]]){const [sx,sy]=at(x,y);glow(sx,sy,r*u,'255,168,80',a*flick);}
        const [ax,ay]=at(94,161),[bx,by]=at(232,158),drop=ramp(t,2.2,LIT-.05),ls=u*13;
        lantern(ax,ay,ls,1,Math.sin(t*1.3)*.05);
        if(t>2.2){lantern(bx,by-(1-drop)*H*.07,ls,warm,Math.sin(t*1.5+1)*(.05+.16*(1-warm)));}
        glow(bx,by+ls,W*1.1,'255,150,70',.36*warm*flick);
        if(warm>0&&warm<1)glow(bx,by+ls*.6,W*.6*warm,'255,240,200',1-warm);
        const fy=H*(H<700?.565:.6),size=Math.min(H*.215,W*.46);
        // The keeper has the bowl ready; the stranger only comes into the light when the lamp is lit.
        person('healer',W*.33,fy,size,false,.012*Math.sin(t*2.1));
        person('missionary',W*.69,fy+4,size*1.06,true,.012*Math.sin(t*1.9+1));
        const cold=shadow('missionary','#101a30',.2),k=1-ramp(t,1.2,LIT+.5),z=size*1.06;
        if(cold&&k>0){g.save();g.translate(W*.69,fy+4);g.scale(-1,1);g.globalAlpha=k*.92;g.drawImage(cold,-z*(window.ACTOR_FOOT_X?.missionary??.5),-z*.9375,z,z);g.restore();g.globalAlpha=1;}
        glow(W*.33,fy-size*.45,size*.8,'255,190,120',.2+.14*warm);
        for(let i=0;i<5;i++){const a=(t*.42+i*.2)%1;g.globalAlpha=.24*Math.sin(Math.PI*a);g.fillStyle='#fff6e2';g.beginPath();g.ellipse(W*.33+size*.2+Math.sin(t*2+i*2)*5,fy-size*.52-a*size*.5,4+a*9,3+a*7,0,0,TAU);g.fill();}
        g.globalAlpha=1;
      }
      g.restore();
      mist(H*.52,H*.13,9,.3,t,'#8c9ab8');
      air(16,f=>({x:R()*W,y:H*(.2+R()*.4),a:R()*TAU,v:R(),l:f?R()*6:6}),(b,d)=>{b.a+=d*(1+b.v);b.x+=Math.cos(b.a)*10*d;b.y+=Math.sin(b.a*.8)*8*d;b.l-=d;return b.l>0;},b=>glow(b.x,b.y,5+b.v*3,'255,210,120',(.35+.35*Math.sin(b.a*3))*ramp(t,LIT,LIT+1.4)),dt);
      wash(shade(0,0,0,H,[[0,'rgba(7,10,16,.6)'],[.24,'rgba(7,10,16,0)'],[.58,'rgba(7,10,16,0)'],[.72,'rgba(7,10,16,.95)'],[1,'#070a10']]));
    }
  };

  /* ── 장면 4. 죽은 이들이 나루를 건너온다. 그리고 주인 잃은 인장이 찍힌다 ── */
  const DEAD=[['sigeun-gwi',.80,.445,.15,0],['h02-heoro',.60,.452,.16,.4],['h16-munteok',.98,.47,.2,.9],['sigeun-gwi',.40,.485,.22,1.3],['h01-eohyeol',.75,.515,.27,1.7],['h02-heoro',.17,.53,.29,2.3],['sigeun-gwi',.50,.565,.35,2.8]];
  const STAMP=3.05;
  const ferry={
    art:['ferry-4','mist','sigeun-gwi','h02-heoro','h16-munteok','h01-eohyeol'],
    cues:[[.25,()=>play('wave')],[STAMP,()=>{play('stamp');shake=1;for(let i=0;i<34;i++){const a=R()*TAU,v=90+R()*260;dust.push({x:W*.73+Math.cos(a)*40,y:H*.2+Math.sin(a)*40,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,s:1.5+R()*4,l:.5+R()*.5,c:'#b8291a'});}}]],
    draw(t,dt){
      const u=Math.max(1.55,H*.0021),hy=H*.44,pl=plate('ferry',{art:'ferry-4',x:.36,u,base:198,hy,pan:30},(p,w,h)=>{
        p.globalCompositeOperation='multiply';const s=p.createLinearGradient(0,0,0,h*.5);s.addColorStop(0,'#5d6f8f');s.addColorStop(1,'#6d8a96');p.fillStyle=s;p.fillRect(0,0,w,h);p.globalCompositeOperation='source-over';
      });
      wash('#04090c');lay(pl,-18+t*3.4);
      const top=hy-3;
      g.fillStyle=shade(0,top,0,H*.7,[[0,'#123039'],[.25,'#0a1c23'],[1,'#04090c']]);g.fillRect(-60,top,W+120,H);
      if(pl){const m=W*.62-18+t*3.4;for(let i=0;i<15;i++){const y=top+3+i*i*.95,w=(16+i*2.4)*(1+.4*Math.sin(t*2.4+i*1.7));glow(m+Math.sin(t*1.6+i)*6,y,w,'240,214,150',.13);}}
      g.lineWidth=1;for(let i=0;i<26;i++){const k=i/26,y=top+4+k*k*H*.24,x=((i*97+t*(8+k*24))%(W+160))-80,w=14+k*64;g.strokeStyle='rgba(150,196,200,'+(.07+.13*k).toFixed(3)+')';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+w/2,y-1.6-k*2,x+w,y);g.stroke();}
      glow(W*.55,H*.4,W*.75,'96,150,160',.34);
      DEAD.forEach(([key,x,y,s,at],i)=>{
        const a=ramp(t,at,at+1.3);if(a<=0)return;
        const im=shadow(key,i<4?'#0a1a20':'#050c10',.06),rim=shadow(key,i<4?'#5f8f97':'#8fc3c6',0);if(!im)return;
        const size=s*H*.92,cx=(x-.018*(t-at))*W,cy=y*H+Math.sin(t*1.7+i)*2,wade=size*.3;
        // They walk on the bed of the river, so the water closes at the knee.
        g.save();g.beginPath();g.rect(cx-size,cy-size*1.3,size*2,size*1.3-wade*.35+3);g.clip();g.globalAlpha=a;g.translate(cx,cy);g.rotate(Math.sin(t*1.7+i*2)*.03);g.globalAlpha=a*.62;g.drawImage(rim,-size/2-size*.008,-size*.95-size*.011,size,size);g.globalAlpha=a;g.drawImage(im,-size/2,-size*.95,size,size);g.restore();
        g.save();g.globalAlpha=a*.3;g.translate(cx,cy-wade*.35+3);g.scale(1,-.42);g.drawImage(im,-size/2+Math.sin(t*3+i)*2,-size*.72,size,size);g.restore();
        g.strokeStyle='rgba(170,220,220,'+(.34*a).toFixed(3)+')';g.lineWidth=1.2;g.beginPath();g.ellipse(cx,cy-wade*.35+3,size*(.24+.02*Math.sin(t*3+i)),size*.035,0,0,TAU);g.stroke();
        const [ex,ey]={'sigeun-gwi':[-.33,-.63],'h02-heoro':[-.19,-.66],'h16-munteok':[-.12,-.72],'h01-eohyeol':[-.25,-.67]}[key];
        glow(cx+ex*size,cy+ey*size,size*.085,'110,232,206',a*(.7+.3*Math.sin(t*2.6+i*2)));glow(cx+ex*size,cy+ey*size,size*.026,'235,255,246',a);
      });
      mist(H*.41,H*.1,-10,.5*ramp(t,0,1),t,'#9fc0c4');mist(H*.53,H*.15,17,.42,t,'#7ea4aa');
      crumbs(dt,'#b8291a');
      wash(shade(0,0,0,H,[[0,'rgba(4,9,12,.55)'],[.2,'rgba(4,9,12,0)'],[.55,'rgba(4,9,12,0)'],[.7,'rgba(4,9,12,.95)'],[1,'#04090c']]));
      if(t>STAMP-.13){const k=clamp((t-STAMP+.13)/.13,0,1);if(k>=1)glow(W*.73,H*.2,W*.5,'255,90,50',.34*clamp(1-(t-STAMP)/.9,0,1));seal(W*.73,H*.2,Math.min(W*.35,H*.17),k);}
    }
  };

  /* ── 장면 5. 해가 뜨면 약초를 캐고, 해가 지면 귀신을 막는다: 낮이 지고 나면 첫 화면의 성문이 드러난다 ── */
  const FALL=1.9;
  const daily={
    art:['soljae-2','healer','missionary'],
    cues:[[.1,()=>play('glint')],[FALL+.15,()=>play('sunset')],[FALL+1.5,()=>play('stamp')]],
    draw(t,dt){
      const u=Math.max(1.7,H*.0022),pl=plate('daily',{art:'soljae-2',x:.36,u,base:212,hy:H*.5,pan:34});
      const down=ramp(t,FALL,FALL+1.25),sx=W*.72,sy=mix(H*.11,H*.47,down);
      wash('#100c08');lay(pl,20-t*8);
      wash(shade(0,0,0,H*.5,[[0,'#fff1c4'],[1,'#ffd9a0']]),'multiply',1);
      glow(sx,sy,W*.7,down>.5?'255,120,60':'255,226,150',.62*(1-down*.4));glow(sx,sy,W*.13,'255,250,225',1);
      if(down>0)wash(shade(0,0,0,H*.6,[[0,'#2b2350'],[.6,'#a8485a'],[1,'#e8803c']]),'multiply',down);
      const size=H*.17;person('healer',W*.3,H*.565,size,false,.014*Math.sin(t*2.2));person('missionary',W*.6,H*.575,size*1.04,true,.014*Math.sin(t*2+1));
      if(down>0)wash(shade(0,H*.3,0,H*.62,[[0,'rgba(26,15,28,0)'],[1,'#1a0f1c']]),'source-over',down*.7);
      air(22,f=>({x:f?R()*W:-10,y:R()*H*.55,v:20+R()*26,a:R()*TAU,s:2+R()*2.6}),(b,d)=>{b.x+=b.v*d;b.a+=d*2.4;b.y+=(8+Math.sin(b.a)*22)*d;return b.x<W+12&&b.y<H*.62;},b=>{g.globalAlpha=.85*(1-down);g.fillStyle='#ffd6da';g.beginPath();g.ellipse(b.x,b.y,b.s,b.s*.5*Math.abs(Math.cos(b.a))+.6,b.a*.6,0,TAU);g.fill();},dt);
      wash(shade(0,0,0,H,[[0,'rgba(16,10,6,0)'],[.54,'rgba(16,10,6,0)'],[.7,'rgba(12,9,8,.94)'],[1,'#0a0908']]));
      cv.style.opacity=1-ramp(t,FALL+1.0,FALL+1.9);
    }
  };
  const PROLOGUE=[plagueMap,graves,shop,ferry,daily];

  /* ── 거점의 장. mode가 'arrive'면 안개가 걷히고 'mend'면 잿빛 고을에 빛이 돌아온다 ── */
  const TONE={soljae:'255,206,130',ferry:'170,220,214',pyeongyang:'214,226,160',hwanghae:'255,176,120',hanyang:'255,214,150',peninsula:'200,216,226',qing:'255,150,96',japan:'176,222,255',ryukyu:'150,236,220',vietnam:'255,170,90',baekdu:'214,190,255'};
  function region(o){
    const tone=TONE[o.node]||'255,206,130';
    return {
      art:[o.art,'mist',...(o.shade?[o.shade]:[])],cues:o.mode==='mend'?[[.15,()=>play('amen')],[2.3,()=>{play('stamp');shake=.6;}]]:o.shade&&o.big?[[.2,()=>play('boss')]]:[[.1,()=>play('whoosh')]],
      draw(t,dt){
        const u=H/350*1.38,opt={art:o.art,x:o.x??.42,u,base:215,hy:H*.86,pan:W*.12,h:H},pl=plate(o.node+o.art,opt),k=1-Math.exp(-t*.16);
        wash('#0b0a0b');lay(pl,W*.1-W*.2*k);
        if(o.mode==='mend'){
          // The colour comes back from the side the road leaves by.
          const grey=plate(o.node+o.art+'ash',opt,(p,w,h)=>{p.globalCompositeOperation='saturation';p.fillStyle='#777';p.fillRect(0,0,w,h);p.globalCompositeOperation='multiply';p.fillStyle='#4b4a58';p.fillRect(0,0,w,h);}),edge=mix(-W*.3,W*1.35,ramp(t,.35,2.9));
          // Several torn edges one behind the other read as wet colour soaking in.
          if(grey&&edge<W*1.3){for(let i=0;i<5;i++){g.save();g.beginPath();g.moveTo(W+80,-60);for(let y=-60;y<=H+60;y+=12)g.lineTo(edge+i*15+(15+i*3)*Math.sin(y*.027+t+i*.8)+8*Math.sin(y*.083-t*2+i*2.1)+4*Math.sin(y*.21+i),y);g.lineTo(W+80,H+60);g.clip();lay(grey,W*.1-W*.2*k,0,i===4?1:.34);g.restore();}glow(edge,H*.45,H*.7,tone,.4);}
          glow(W*.5,H*.1,W*.8,tone,.24*ramp(t,1.5,3.2));
        }else{
          if(o.shade){const sh=shadow(o.shade,'#0a0609',o.big?.5:.1),a=ramp(t,1.1,2.8),s=H*(o.big?.98:.74);glow(W*.74,H*.5,H*.62,o.big?'214,60,60':'160,44,40',.4*a);if(sh){g.globalAlpha=a*(o.big?1:.86);g.drawImage(sh,W*.74-s/2+(1-a)*30,H*.96-s*.96+Math.sin(t*1.3)*2,s,s);g.globalAlpha=1;}}
          const clear=1-ramp(t,.1,2.6);
          if(clear>0){wash('rgba(206,214,216,1)','source-over',.5*clear);mist(H*.1,H*.6,46,clear,t);mist(H*.4,H*.7,-58,clear,t);}
        }
        mist(H*.66,H*.36,12,.42,t);
        air(o.node==='baekdu'?40:18,f=>({x:R()*W,y:f?R()*H:-6,v:.4+R(),a:R()*TAU}),(b,d)=>{b.a+=d*1.6;b.y+=(10+b.v*26)*d*(o.node==='baekdu'?1.6:1);b.x+=Math.sin(b.a)*14*d-7*d;return b.y<H+8;},b=>{g.globalAlpha=.6;g.fillStyle='rgb('+tone+')';g.fillRect(b.x,b.y,1.2+b.v*1.5,1.2+b.v*1.5);},dt);
        wash(shade(0,0,0,H,[[0,'rgba(9,8,9,.55)'],[.25,'rgba(9,8,9,0)'],[.7,'rgba(9,8,9,.12)'],[1,'rgba(11,10,11,1)']]));
      }
    };
  }

  /* ── 우두머리의 등장. 그림자가 먼저 밀려들고, 북이 떨어지는 순간 얼굴이 드러난다. 저마다 부리는 술법이 다르다 ── */
  const BLOW=.62;
  const SIGN={
    ash:{n:34,c:['#8d8a83','#c9c3b4','#ff9a5e'],vy:-26,vx:-18,s:2.2},fire:{n:60,c:['#ffcf7a','#ff8b3a','#e2461f'],vy:-95,vx:-14,s:2.4,glow:'255,120,40'},snow:{n:64,c:['#ffffff','#cfeef6','#9fd3e2'],vy:58,vx:-46,s:2.2},
    sleep:{n:26,c:['#c9a6ec','#9a78cf'],vy:-20,vx:-26,s:3,glow:'170,120,230'},breath:{n:20,c:['#c9d3cc','#8ea398'],vy:-9,vx:-52,s:2.6},blood:{n:40,c:['#e0402f','#8d1712','#ff7a5c'],vy:44,vx:-70,s:3.2},
    ooze:{n:22,c:['#c5d36a','#8ea13c'],vy:70,vx:0,s:3},soil:{n:30,c:['#a97b52','#6e4a30','#d9a46b'],vy:30,vx:-16,s:2.4},paper:{n:26,c:['#efe6d2','#cfc2a6'],vy:46,vx:-24,s:5,slip:true}
  };
  // Which arts belong to whom, by the name of the figure's picture.
  const ARTS={'h04-giheo':['breath'],'h05-hyeolheo':['blood','threads'],'h06-dameum':['ooze','drips'],'h08-hwayeol':['fire'],'h09-bulmyeon':['sleep'],'h10-hanri':['snow','frost'],'h20-geomeun-sangyeo':['paper'],'h21-hyeolgoe-daejang':['blood'],'h22-hanbing-goewang':['snow','frost'],'h23-gudam-gwimo':['ooze','drips'],'h24-sinsa-goejil-daegwi':['fire'],
    'gwiyaksu-danggwi':['soil','roots'],'sigeun-gwi':['soil','roots'],'yunghap-gwi':['soil','roots'],'mudang-1':['paper','names'],'mudang-2':['sleep','names'],'mudang-3':['ash']};
  // Names of plain people, as they would be written on a slip.
  const PLEDGED=['돌쇠','순이','막동','복순','언년','만석','점례','칠성','분이','덕배'];
  function slip(p,i,w,h,ink='rgba(48,22,14,.9)'){const name=PLEDGED[i%PLEDGED.length];p.fillStyle=ink;p.textAlign='center';p.textBaseline='middle';p.font='800 '+(w*.72).toFixed(1)+'px Seogwan,serif';[...name].forEach((c,j)=>p.fillText(c,0,h*(.27+j*.36)));}
  const veils={
    // Blood-red threads drawn tight across the dark, humming.
    threads(t){for(let i=0;i<11;i++){const k=ramp(t,.1+i*.06,.7+i*.06),y0=H*(.02+.06*i),y1=H*(.5-.035*i+.1*Math.sin(i*2.1)),hum=Math.sin(t*26+i)*1.6*Math.exp(-Math.max(0,t-BLOW)*2);g.strokeStyle='rgba(226,48,58,'+(.75-.045*i).toFixed(2)+')';g.lineWidth=i%3?1:2;g.beginPath();g.moveTo(-10,y0);g.quadraticCurveTo(W*.5,(y0+y1)/2+hum*4,mix(-10,W+10,k),mix(y0,y1,k));g.stroke();}},
    // Roots feel their way in from both edges.
    roots(t){
      for(let i=0;i<9;i++){
        const left=i%2,k=ramp(t,.1+i*.07,2.4+i*.12),x0=left?-12:W+12,y0=H*(.12+.055*i),dir=left?1:-1,len=W*(.2+.05*(i%4))*k;
        for(const w of [1,.45]){g.strokeStyle=w===1?'#1c110c':'#7b5335';g.lineCap='round';let px=x0,py=y0;for(let j=1;j<=9;j++){const a=j/9,x=x0+dir*len*a,y=y0+Math.sin(a*5+i*1.7)*13*a+Math.sin(t*1.6+i+a*4)*3*a+a*18*(i%3-1);g.lineWidth=Math.max(.8,(10-i*.5)*(1-a*.88)*w);g.beginPath();g.moveTo(px,py);g.lineTo(x,y);g.stroke();px=x;py=y;}}
      }
    },
    // Ice needles grow in from the corners.
    frost(t){
      g.lineCap='round';for(let c=0;c<4;c++){const cx=c%2?W:0,cy=c>1?H*.6:0,sx=c%2?-1:1,sy=c>1?-1:1;
        for(let i=0;i<7;i++){const a=(.08+i*.235),l=W*(.2+.13*((i*5+c)%4)/3)*ramp(t,.05+i*.05,1.5+i*.12);g.strokeStyle='rgba(214,244,252,'+(.75-.05*i).toFixed(2)+')';g.lineWidth=1.6;const dx=Math.cos(a)*sx,dy=Math.sin(a)*sy;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+dx*l,cy+dy*l);
          for(let j=1;j<6;j++){const m=l*j/6,b=l*.17*(1-j/7);for(const s of [.8,-.8]){const q=Math.atan2(dy,dx)+s;g.moveTo(cx+dx*m,cy+dy*m);g.lineTo(cx+dx*m+Math.cos(q)*b,cy+dy*m+Math.sin(q)*b);}}g.stroke();}}
    },
    // Thick slime runs down from the top of the picture.
    drips(t){const s=shade(0,0,0,H*.3,[[0,'#2c3312'],[.6,'#6b7c2b'],[1,'#b3c457']]);g.fillStyle=s;g.beginPath();g.moveTo(-5,-5);const n=11;for(let i=0;i<=n;i++){const x=W*i/n,l=H*(.03+.13*((i*7)%5)/4)*ramp(t,.1,3+i%3)+Math.sin(t+i)*2,w=W/n*.33;g.lineTo(x-w*1.5,H*.012);g.bezierCurveTo(x-w,H*.014,x-w,l*.7,x-w*.8,l);g.arc(x,l,w*.8,Math.PI,0,true);g.bezierCurveTo(x+w,l*.7,x+w,H*.014,x+w*1.5,H*.012);}g.lineTo(W+5,-5);g.fill();},
    // The names it was given hang on cords in the dark and turn slowly.
    names(t){for(let i=0;i<10;i++){const near=i%3===0,x=W*(((i*.37)+.04)%1),l=H*(.05+.045*((i*3)%5)),s=near?1:.66,k=ramp(t,.05+i*.05,.9+i*.05),turn=Math.cos(t*.9+i*1.9);g.save();g.translate(x,-H*.3*(1-k));g.rotate(Math.sin(t*.8+i)*.035);g.strokeStyle='rgba(210,190,170,.4)';g.lineWidth=1;g.beginPath();g.moveTo(0,-5);g.lineTo(0,l);g.stroke();g.translate(0,l);g.scale(turn*s,s);g.globalAlpha=near?.92:.5;g.fillStyle=turn>0?'#e6d8bb':'#b7a486';g.fillRect(-10,0,20,56);if(turn>0)slip(g,i,20,56);g.restore();}g.globalAlpha=1;}
  };
  const rgbOf=hex=>{const n=parseInt(String(hex||'').replace('#',''),16);return Number.isFinite(n)?[n>>16&255,n>>8&255,n&255]:[200,133,115];};
  function foe(o){
    const c=rgbOf(o.color),tone=c.join(','),deep=c.map(v=>Math.round(v*.34)).join(','),[name,...more]=ARTS[o.foe]||['ash'],sign=SIGN[name],face='face:'+o.foe,both=o.foe==='h24-sinsa-goejil-daegwi';
    return {
      art:[o.art,face,'mist'],cues:[[.02,()=>play('whoosh')],[BLOW,()=>{play(o.phase?'crumble':'boss');shake=1;for(let i=0;i<26;i++){const a=R()*TAU,v=120+R()*380;dust.push({x:W*.42,y:H*.3,vx:Math.cos(a)*v,vy:Math.sin(a)*v-80,s:1.5+R()*3.4,l:.4+R()*.6,c:'rgb('+tone+')'});}}]],
      draw(t,dt){
        const pl=plate('foe'+o.art,{art:o.art,x:.62,u:H*.64/270,base:215,hy:H*.52,pan:30},(p,w,h)=>{
          p.globalCompositeOperation='saturation';p.fillStyle='rgba(110,110,110,.55)';p.fillRect(0,0,w,h);p.globalCompositeOperation='multiply';const s=p.createLinearGradient(0,0,0,h*.6);s.addColorStop(0,'rgb('+deep+')');s.addColorStop(1,'#241b1c');p.fillStyle=s;p.fillRect(0,0,w,h);
        });
        wash('#070606');lay(pl,20-t*7);
        const hit=t-BLOW,out=hit<0?0:1-Math.exp(-hit*9),flare=hit<0?0:Math.exp(-hit*3.2);
        glow(W*.55,H*.27,W*(.75+.12*Math.sin(t*1.7)),tone,.14+.24*out+.4*flare);
        // Rays of the blow run out behind it.
        if(hit>=0&&!thrifty()){g.save();g.translate(W*.52,H*.28);g.globalCompositeOperation='lighter';for(let i=0;i<22;i++){const a=i/22*TAU+i*i*.13,r0=W*(.2+hit*1.5),r1=r0+W*(.25+.5*((i*7%5)/5)),w=.016+.018*(i%3);g.fillStyle='rgba('+tone+','+(.34*Math.exp(-hit*1.9)).toFixed(3)+')';g.beginPath();g.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);g.lineTo(Math.cos(a-w)*r1,Math.sin(a-w)*r1);g.lineTo(Math.cos(a+w)*r1,Math.sin(a+w)*r1);g.fill();}g.restore();}
        if(more.includes('names'))veils.names(t);
        mist(H*.36,H*.2,-26,.5,t,'rgb('+c.map(v=>Math.round(v*.5+60)).join(',')+')');
        const im=pic(face),black=shadow(face,'#050404',0),rim=shadow(face,'rgb('+c.map(v=>Math.min(255,v+50)).join(',')+')',0);
        if(im){
          const iw=im.naturalWidth,ih=im.naturalHeight,z=Math.min(H*.6/ih,W*1.16/iw)*(1+.012*t+.07*flare),w=iw*z,h=ih*z,slide=1-(1-clamp(t/.5,0,1))**3;
          const x=W*.5-w*.44+(1-slide)*W*.8,y=Math.max(H*.075-h*.04*flare,H*.58-h)+Math.sin(t*1.6)*3,d=Math.max(2,w*.007);
          g.globalAlpha=slide*(.5+.5*out);g.drawImage(rim,x-d,y-d*.7,w,h);g.globalAlpha=1;g.drawImage(black,x,y,w,h);
          if(hit>=0){g.globalAlpha=Math.min(1,out*1.1);g.drawImage(im,x,y,w,h);g.globalAlpha=1;if(flare>.03){g.globalCompositeOperation='lighter';g.globalAlpha=flare*.7;g.drawImage(im,x,y,w,h);g.globalAlpha=1;g.globalCompositeOperation='source-over';}}
        }
        for(const v of more)if(v!=='names')veils[v](t);
        air(sign.n,f=>({x:R()*W*1.2,y:f?R()*H*.66:sign.vy<0?H*.66:-10,v:.5+R(),a:R()*TAU,c:both&&R()<.5?'#cfeef6':sign.c[Math.floor(R()*sign.c.length)],s:.5+R()}),(b,d)=>{b.a+=d*(1.4+b.v);b.x+=(sign.vx*b.v+Math.sin(b.a)*14)*d;b.y+=sign.vy*b.v*d;return b.x>-14&&b.y>-14&&b.y<H*.7;},b=>{
          const s=sign.s*b.s*1.5;if(sign.glow&&!thrifty()&&b.s>.8)glow(b.x,b.y,s*4,sign.glow,.3);g.globalAlpha=.85;g.fillStyle=b.c;
          if(sign.slip){g.save();g.translate(b.x,b.y);g.rotate(b.a*.5);g.scale(Math.cos(b.a*1.3),1);g.beginPath();g.arc(0,0,s,0,TAU);g.moveTo(s*.34,-s*.34);g.lineTo(-s*.34,-s*.34);g.lineTo(-s*.34,s*.34);g.lineTo(s*.34,s*.34);g.closePath();g.fill();g.restore();}
          else{g.beginPath();g.arc(b.x,b.y,s,0,TAU);g.fill();}
        },dt);
        crumbs(dt,'#fff');mist(H*.5,H*.16,34,.55,t,'#20191a');
        wash(shade(0,0,0,H,[[0,'rgba(7,6,6,.72)'],[.16,'rgba(7,6,6,0)'],[.42,'rgba(7,6,6,0)'],[.6,'rgba(7,6,6,.93)'],[.68,'#070606'],[1,'#070606']]));
        if(hit>=0&&hit<.2)wash('#fff4dc','source-over',.72*(1-hit/.2));
      }
    };
  }

  /* ── 돌리기 ── */
  function fit(){
    const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return false;
    const d=Math.min(1.8,window.devicePixelRatio||1)*(thrifty()?.62:1);
    if(w!==W||h!==H||d!==q||cv.width!==Math.round(w*d)){W=w;H=h;q=d;cv.width=Math.round(w*d);cv.height=Math.round(h*d);plates.clear();}
    return true;
  }
  function frame(now){
    if(!on)return;raf=requestAnimationFrame(frame);
    if(document.hidden||thrifty()&&now-drawn<30||!fit())return;drawn=now;
    const dt=last?clamp((now-last)/1000,0,.06):0;last=now;
    if(!scene)return;scene.t+=dt;
    while(cues.length&&cues[0][0]<=scene.t){const c=cues.shift();if(scene.t-c[0]<.6)c[1]();}
    render(dt);
  }
  function render(dt){
    shake=Math.max(0,shake-dt*2.4);const a=calm()?0:13*shake*shake;
    g.setTransform(q,0,0,q,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);
    g.translate(a*Math.sin(scene.t*61),a*.8*Math.sin(scene.t*83+2));if(a>0)g.scale(1+a/500,1+a/500);
    if(typeof CombatSprites!=='undefined')CombatSprites.frame(1000);scene.draw(scene.t,dt);
  }
  /* Shows one picture on a canvas. The last picture sinks into the dark first, so the two never lie over each other. */
  function show(canvas,which,then){
    if(!canvas?.getContext)return false;
    const s=typeof which==='number'?PROLOGUE[which]:which.foe?foe(which):region(which),first=cv!==canvas||!scene;
    clearTimeout(leaving);if(cv!==canvas){W=0;cv=canvas;g=cv.getContext('2d');}
    on=true;cv.classList.toggle('out',!first);
    const ready=fetch(s.art),began=performance.now();
    ready.then(()=>{if(cv!==canvas)return;leaving=setTimeout(()=>{
      if(cv!==canvas||!on)return;
      bits=[];dust=[];shake=0;s.t=0;s.beat=-9;scene=s;cues=(s.cues||[]).slice();last=0;cv.style.opacity='';cv.classList.remove('out');then?.();
      cancelAnimationFrame(raf);
      if(calm()){s.t=which===4?1.2:7;cues=[];if(fit())render(0);}else raf=requestAnimationFrame(frame);
    },first?0:Math.max(0,300-(performance.now()-began)));});
    return true;
  }
  // Brings the picture to the moment its last line speaks of.
  function hasten(to){if(scene&&scene.t<to){for(const c of cues.splice(0))if(c[0]>scene.t&&c[0]<=to)c[1]();else if(c[0]>to)cues.push(c);scene.t=to;}}
  function stop(){on=false;cancelAnimationFrame(raf);clearTimeout(leaving);cv=g=scene=null;W=0;cues=[];bits=[];dust=[];plates.clear();dark.clear();pics.clear();burn.r=0;burn.c=burn.mask=burn.paper=null;}
  return {show,fetch,hasten,stop,slip,redraw(){if(on&&scene&&calm()&&fit())render(0);},prologue:()=>PROLOGUE.map(s=>s.art),source,playing:()=>on,time:()=>scene?.t||0};
})();

/* The portrait phone's field, at dusk and by night: the same battle seen from a higher camera, filling the whole screen.
   World x is kept as it is, the three ground rows are spread apart, and anything above the ground keeps
   its own height, so figures stay round and shots still leave the barrel.
   Presentation only: nothing here is saved, read by the simulation or drawn from the seeded rng.
   Desktop, landscape and the daytime strip keep the flat 900x350 view in battle.js. */
const NightScene=(()=>{
  const TAU=Math.PI*2,ROW=207,STEP=47,WALL=142;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,k)=>a+(b-a)*k;
  // The painting row where open ground begins; everything above it is scenery.
  const GROUND={'hanyang-1':214,'hanyang-2':213,'hanyang-3':217,'hanyang-4':216,'hwanghae-3':225,'hwanghae-4':212,'japan-1':228,'japan-2':212,
    'japan-3':246,'peninsula-1':245,'peninsula-3':234,'peninsula-4':221,'pyeongyang-3':221,'qing-1':236,'qing-2':215,'qing-3':241,'qing-4':237,
    'soljae-3':196,rural:221,baekdu:232,coast:200,fortress:203};
  const motion=typeof window!=='undefined'&&window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
  const calm=()=>!!motion?.matches;
  const thrifty=()=>typeof CombatFX!=='undefined'&&CombatFX.thrifty();
  const inset={top:104,bottom:40};
  // 'dusk' while the camp is being set, 'night' once the gate is shut.
  let hour='night';
  function setHour(h){hour=h;}
  function setInset(top,bottom){
    top=Math.round(top);bottom=Math.round(bottom);
    if(Math.abs(top-inset.top)<2&&Math.abs(bottom-inset.bottom)<2)return;
    inset.top=top;inset.bottom=bottom;frameKey='';
  }
  const canvasOf=(w,h)=>{
    if(typeof document==='undefined'||!document.createElement)return null;
    const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));
    return c.getContext?c:null;
  };

  /* ── Lens: how field units land on the screen ───────────────────────────── */
  const tall=(w,h)=>w>0&&h>w*1.05;
  let frameKey='',frame=null;
  function layout(w,h){
    const key=[w,h,inset.top,inset.bottom].join();
    if(frame&&key===frameKey)return frame;
    frameKey=key;
    const span=clamp(w/.7,520,620),s=w/span;
    const floor=h-inset.bottom,room=Math.max(200,floor-inset.top);
    const gap=clamp(room*.163,46,112);
    const last=floor-clamp(room*.085,26,58),first=last-2*gap;
    const horizon=first-clamp(gap*.34,14,34);
    const spread=gap/(STEP*s);
    // A soldier stands a little under one lane tall, whatever the screen.
    const k=clamp(gap*.95/(76*1.18*s),.92,1.62);
    frame={w,h,s,span,gap,first,last,horizon,floor,spread,k,left:66,cx:66+span/2,cy:ROW+STEP*spread,row:first+gap};
    return frame;
  }
  const camera={x:0,y:0,z:1,vx:0,at:NaN,ready:false};
  const CAMP=1.16,campLeft=58;
  // Everything the drawing code asks for: ground rows, heights above ground, and the way back from a tap.
  function lens(w,h){
    const f=layout(w,h);
    if(!camera.ready){camera.x=f.cx;camera.y=f.cy;camera.z=1;camera.ready=true;}
    const gy=y=>ROW+(y-ROW)*f.spread;
    return {tall:true,k:f.k,f,gy,
      // A point carried about a chest above the ground row it belongs to.
      ay:y=>gy(y+22)-22*f.k,
      flat:1.7,
      screen(x,y){const z=f.s*camera.z;return [f.w/2+(x-camera.x)*z,f.row+(y-camera.y)*z];},
      field(px,py){const z=f.s*camera.z;return [camera.x+(px-f.w/2)/z,camera.y+(py-f.row)/z];}};
  }
  function apply(g,l,dpr,jolt){
    const f=l.f,z=f.s*camera.z*(jolt?.k||1);
    g.setTransform(z*dpr,0,0,z*dpr,(f.w/2+(jolt?.x||0)-camera.x*z)*dpr,(f.row+(jolt?.y||0)-camera.y*z)*dpr);
  }
  function window_(l){
    const [x,y]=l.field(0,0),z=l.f.s*camera.z;
    return {x,y,w:l.f.w/z,h:l.f.h/z,scale:z};
  }

  /* ── Camera: a slow, readable operator. It only ever moves the picture. ── */
  let scene={night:-1,start:0},afar=true;
  // The hindmost soldier, who must not slip under the command drums on the left.
  const rear=()=>Math.min(...S.units.filter(u=>u.slot>=0&&u.slot<9&&u.hp>0).map(u=>Battle.cell(u.slot).x),392);
  function direct(l,t,b,live){
    const f=l.f,dt=Number.isFinite(camera.at)?clamp(t-camera.at,0,.1):0;camera.at=t;
    let x=f.cx,y=f.cy,z=1,ease=2.6;
    // At dusk nobody is on the road yet, so the picture leans in on the yard, the line and the fire.
    if(!live&&hour==='dusk'){z=CAMP;x=campLeft+f.span/z/2;ease=1.7;}
    const night=typeof S!=='undefined'?S.wave:0;
    if(live&&b&&(scene.battle!==b)){
      scene={battle:b,night,start:t};
      // A night just begun opens on the dark road the enemy comes from and settles on the gate.
      if((b.elapsed||0)<.6&&!calm()){camera.x=f.cx+230;camera.y=f.cy-26;camera.z=1.1;}
      else{camera.x=f.cx;camera.y=f.cy;camera.z=1;}
    }
    if(calm()){camera.x=x;camera.y=y;camera.z=live?1:z;return;}
    if(live&&b){
      const foes=(b.enemies||[]).filter(e=>e.hp>0&&!e.gone),boss=foes.find(e=>e.boss);
      const age=t-scene.start;
      if(age<1.5)ease=2.1;
      // First the boss alone, then a step back that keeps both it and the line in sight until it has walked in.
      if(boss&&(boss.age||0)<2.1){x=f.cx+clamp(boss.x-f.cx-168,0,230);y=mix(f.cy,l.gy(boss.y)-34,.4);z=1.1;ease=3.4;}
      else if(boss&&boss.x>575){x=f.cx+clamp(rear()+173-f.cx,66,112);z=.94;}
      // At a turn the picture closes on the boss; while it winds up it leans in slowly, and stays close as long as it is open.
      else if(boss&&Duel.turning(boss)){x=f.cx+clamp((boss.x-f.cx)*.55,-40,90);y=mix(f.cy,l.gy(boss.y)-34,.45);z=1.15;ease=4.2;}
      else if(boss&&boss.channel>0){x=f.cx+clamp((boss.x-f.cx)*.24,-30,60);z=boss.move==='last'?1.09:1.06;ease=1.5;}
      else if(boss&&Duel.open(boss)){x=f.cx+clamp((boss.x-f.cx)*.3,-30,70);z=1.075;ease=4;}
      else{
        const lead=foes.reduce((a,e)=>!a||e.x<a.x?e:a,null);
        // While they are still coming the picture leans up the road, so the shooting happens in the middle of the screen
        // and not against its right edge. Two resting places, not a glide: a resting camera costs half as much to draw.
        if(!lead)afar=true;else if(lead.x<352)afar=false;else if(lead.x>470)afar=true;
        if(lead&&lead.x<250){x=f.cx-16;z=1.035;}
        // Blades are crossed: the operator steps in and stays there.
        else if(!afar&&foes.length>=5){x=f.cx+4;z=1.045;}
        else if(afar&&age>1.1)x=f.cx+clamp(rear()+187-f.cx,0,74);
      }
      // A boss of the second rank gets a lean of the camera, never a pan: the line may be fighting at the gate while it casts.
      const second=!boss&&foes.find(e=>e.grade===2&&(e.age<1.8||e.channel>0&&e.artNo===1||Arts.open(e)));
      if(second){x=f.cx+clamp((second.x-f.cx)*.24,-30,62);z=second.channel>0?1.055:1.07;ease=second.channel>0?1.7:3.4;}
      if(Number.isFinite(b.clearAt)){z=1.12;x=f.cx-8;ease=2;}
      const fallen=typeof CombatFX!=='undefined'?CombatFX.ghosts().find(gh=>gh.e.boss||gh.e.grade===2):null;
      if(fallen){const all=fallen.e.boss;x=f.cx+clamp((fallen.e.x-f.cx)*.5,-60,all?110:70);y=mix(f.cy,l.gy(fallen.e.y)-30,all?.5:.3);z=all?1.17:1.1;ease=5;}
    }
    const k=1-Math.exp(-dt*ease);
    // Close enough counts as arrived, so a resting camera really rests (see plate below).
    const near_=(a,b,e)=>Math.abs(b-a)<e?b:a+(b-a)*k;
    camera.x=near_(camera.x,x,.05);camera.y=near_(camera.y,y,.05);camera.z=near_(camera.z,z,.0004);
  }

  /* ── Small painted pieces, made once ───────────────────────────────────── */
  const glows=new Map();
  function glowSprite(color){
    let c=glows.get(color);if(c)return c;
    c=canvasOf(64,64);if(!c)return null;
    const g=c.getContext('2d');if(!g?.createRadialGradient)return null;
    const grad=g.createRadialGradient(32,32,0,32,32,32);
    if(!grad)return null;
    grad.addColorStop(0,color);grad.addColorStop(.28,fade(color,.55));grad.addColorStop(.62,fade(color,.16));grad.addColorStop(1,fade(color,0));
    g.fillStyle=grad;g.fillRect(0,0,64,64);
    if(glows.size>48)glows.delete(glows.keys().next().value);
    glows.set(color,c);return c;
  }
  function fade(color,a){
    const m=/^#([0-9a-f]{6})$/i.exec(color);
    if(!m)return color.replace(/rgba?\(([^)]+)\)/,(_,v)=>{const p=v.split(',').map(x=>x.trim());return 'rgba('+p[0]+','+p[1]+','+p[2]+','+a*(p[3]===undefined?1:Number(p[3]))+')';});
    const n=parseInt(m[1],16);return 'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')';
  }
  // Light is added, never painted over: lanterns, muzzle flashes, spirit fire.
  function glow(g,x,y,rx,color,alpha=1,ry=rx){
    if(!(alpha>.004))return;
    const c=glowSprite(color);if(!c)return;
    const was=g.globalAlpha,op=g.globalCompositeOperation;
    g.globalCompositeOperation='lighter';g.globalAlpha=was*Math.min(1,alpha);
    g.drawImage(c,x-rx,y-ry,rx*2,ry*2);
    g.globalAlpha=was;g.globalCompositeOperation=op||'source-over';
  }
  let puff=null;
  function mist(){
    if(puff)return puff;
    const c=canvasOf(128,48),g=c?.getContext('2d');if(!g?.createRadialGradient)return null;
    // A handful of overlapping soft blots reads as a drifting bank, not as one ellipse.
    for(const [x,y,r,a] of [[36,27,26,.5],[62,22,22,.55],[88,28,25,.45],[52,31,20,.4],[74,33,19,.35]]){
      const grad=g.createRadialGradient(x,y,0,x,y,r);if(!grad)return null;
      grad.addColorStop(0,'rgba(196,214,220,'+a+')');grad.addColorStop(1,'rgba(196,214,220,0)');
      g.fillStyle=grad;g.fillRect(0,0,128,48);
    }
    puff=c;return c;
  }
  // Layout dice for pebbles and grass; separate from the game's seeded stream.
  function dice(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}

  /* ── Painted layers ────────────────────────────────────────────────────── */
  let far=null,near=null,rim=null,farKey='',nearKey='';
  const plate={c:null,key:'',seen:'',rest:0};
  function drop(){farKey='';nearKey='';plate.key='';}
  function brightness(image){
    const c=canvasOf(12,6),g=c?.getContext('2d');
    try{g.drawImage(image,0,0,12,6);const d=g.getImageData(0,0,12,6).data;let n=0;for(let i=0;i<d.length;i+=4)n+=d[i]*.3+d[i+1]*.59+d[i+2]*.11;return n/(d.length/4);}
    catch{return 120;}
  }
  // The landscape painting, grown to a backdrop. The sky above its top edge is the painting's own first
  // rows turned upward and sunk into the night, so trees and cloud run on behind the status bar.
  function buildFar(f,pic,key,weather,q,dusk){
    const base=GROUND[key]??206,scale=clamp((f.horizon-inset.top*.62)/base,1.22*f.s,2.05*f.s);
    const pad=26,shift=130,x0=Math.max(0,40-pad/scale),x1=Math.min(900,x0+(f.w+pad*2+shift)/scale);
    const lip=22,height=f.horizon+lip*scale+pad;
    const c=canvasOf((x1-x0)*scale*q,height*q),g=c?.getContext('2d');if(!g)return null;
    const iw=pic.naturalWidth/900,ih=pic.naturalHeight/350;
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.setTransform(q*scale,0,0,q*scale,-x0*scale*q,(f.horizon-base*scale+pad)*q);
    const top=(f.horizon-base*scale+pad)/scale;
    if(top>0){
      const rows=Math.min(top,150);
      g.save();g.scale(1,-1);g.drawImage(pic,x0*iw,1.5*ih,(x1-x0)*iw,rows*ih,x0,0,x1-x0,rows);g.restore();
      if(top>rows){g.fillStyle='#0d151b';g.fillRect(x0,-top,x1-x0,top-rows+1);}
    }
    g.drawImage(pic,x0*iw,0,(x1-x0)*iw,(base+lip)*ih,x0,0,x1-x0,base+lip);
    // Night falls on the landscape only; the brighter the painting, the deeper the wash.
    const lum=brightness(pic),deep=clamp((lum-62)/95,0,1);
    g.globalCompositeOperation='multiply';
    const wash=g.createLinearGradient(0,-top,0,base+lip);
    if(dusk){wash.addColorStop(0,'#6a5aa6');wash.addColorStop(.4,tint('#d08cb0','#b0709a',deep));wash.addColorStop(.7,tint('#ffb48a','#ee9a70',deep));wash.addColorStop(1,tint('#ffc79c','#dca07c',deep));}
    else{wash.addColorStop(0,'#36485f');wash.addColorStop(.55,tint('#93a5b4','#566b84',deep));wash.addColorStop(1,tint('#a9b0ac','#6d7f8c',deep));}
    g.fillStyle=wash;g.fillRect(x0,-top,x1-x0,top+base+lip);
    if(dusk)sunset(g,x0,x1,-top,base,lip);
    g.globalCompositeOperation='source-over';
    // Air between the far hills and the field.
    const haze=g.createLinearGradient(0,base*.5,0,base+6);
    haze.addColorStop(0,dusk?'rgba(255,190,130,0)':'rgba(120,146,160,0)');haze.addColorStop(1,dusk?'rgba(255,196,140,.26)':'rgba(126,150,160,.2)');
    g.fillStyle=haze;g.fillRect(x0,base*.5,x1-x0,base*.5+lip);
    weatherWash(g,weather,x0,-top,x1-x0,top+base+lip);if(!dusk)recede(g,x0,-top,x1-x0,top+base+lip,'#8792a8');
    const crown=g.createLinearGradient(0,-top,0,base*.42);
    crown.addColorStop(0,dusk?'rgba(36,20,50,.94)':'rgba(7,12,17,.96)');crown.addColorStop(clamp((inset.top*.8)/(top*scale+base*.42*scale),.1,.7),dusk?'rgba(60,30,66,.5)':'rgba(8,14,20,.62)');crown.addColorStop(1,dusk?'rgba(90,40,70,0)':'rgba(10,17,24,0)');
    g.fillStyle=crown;g.fillRect(x0,-top,x1-x0,top+base*.42);
    // The painting's foot melts into the field painted under it.
    g.globalCompositeOperation='destination-out';
    const foot=g.createLinearGradient(0,base-4,0,base+lip);
    foot.addColorStop(0,'rgba(0,0,0,0)');foot.addColorStop(1,'rgba(0,0,0,1)');
    g.fillStyle=foot;g.fillRect(x0,base-4,x1-x0,lip+8);
    g.globalCompositeOperation='source-over';
    return {c,scale,x:(x0-40)*scale,y:-pad,w:(x1-x0)*scale,h:height};
  }
  // At night the picture steps back: half its colour and a share of its light are taken, so whoever moves on it is the brightest thing there.
  function recede(g,x,y,w,h,shade){
    g.save();g.globalCompositeOperation='saturation';g.globalAlpha=.55;g.fillStyle='#808080';g.fillRect(x,y,w,h);
    g.globalCompositeOperation='multiply';g.globalAlpha=1;g.fillStyle=shade;g.fillRect(x,y,w,h);g.restore();
  }
  // The sun goes down behind the gate side; the dark comes from the road the enemy will take.
  function sunset(g,x0,x1,y0,base,lip){
    const w=x1-x0,h=base+lip-y0,cx=x0+w*.27,cy=base*.66,wash=(op,fill)=>{g.globalCompositeOperation=op;g.fillStyle=fill;g.fillRect(x0,y0,w,h);};
    const hue=g.createLinearGradient(x0,base,x0+w*.8,y0);
    hue.addColorStop(0,'rgba(255,132,40,.62)');hue.addColorStop(.38,'rgba(250,84,74,.46)');hue.addColorStop(.72,'rgba(138,52,132,.5)');hue.addColorStop(1,'rgba(54,40,140,.6)');
    wash('overlay',hue);
    const sun=g.createRadialGradient(cx,cy,0,cx,cy,w*.4);
    sun.addColorStop(0,'rgba(255,236,180,.86)');sun.addColorStop(.075,'rgba(255,210,124,.8)');sun.addColorStop(.17,'rgba(255,164,80,.6)');sun.addColorStop(.5,'rgba(240,92,58,.24)');sun.addColorStop(1,'rgba(200,60,60,0)');
    wash('screen',sun);
    const dark=g.createLinearGradient(x0+w*.34,0,x0+w*.72,0);
    dark.addColorStop(0,'rgba(74,44,110,0)');dark.addColorStop(1,'rgba(60,38,104,.8)');
    wash('multiply',dark);
  }
  function tint(a,b,k){
    const p=parseInt(a.slice(1),16),q=parseInt(b.slice(1),16),m=s=>Math.round(mix(p>>s&255,q>>s&255,k));
    return 'rgb('+m(16)+','+m(8)+','+m(0)+')';
  }
  function weatherWash(g,weather,x,y,w,h){
    const c={snow:'rgba(160,190,206,.16)',flood:'rgba(52,98,116,.22)',drought:'rgba(190,110,58,.14)',rain:'rgba(58,104,124,.17)',frost:'rgba(170,206,214,.13)',bumper:'rgba(208,175,90,.07)'}[weather?.id];
    if(c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  }
  // Open ground: the painting's own soil, laid in overlapping bands that grow toward the viewer.
  function buildNear(f,pic,key,weather,q,dusk){
    const x0=f.left-46,x1=f.left+f.span+300,y0=ROW-(f.first-f.horizon)/f.s-10,y1=ROW+(f.h-f.first)/f.s+32;
    const W=x1-x0,H=y1-y0,c=canvasOf(W*f.s*q,H*f.s*q),g=c?.getContext('2d');if(!g)return null;
    const u=f.s*q;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.setTransform(u,0,0,u,-x0*u,-y0*u);
    g.fillStyle='#39423d';g.fillRect(x0,y0,W,H);
    const deep=pic?clamp((brightness(pic)-62)/95,0,1):.4;
    if(pic){
      const iw=pic.naturalWidth/900,ih=pic.naturalHeight/350,from=Math.max((GROUND[key]??206)+16,238),rows=332-from;
      const bands=[[0,.16,1],[.12,.36,1.32],[.3,.62,1.75],[.54,1,2.3]];
      bands.forEach(([a,b,grow],i)=>{
        const yy=y0+H*a,hh=H*(b-a),t=canvasOf(W*u*.6,hh*u*.6),k=t?.getContext('2d');if(!k)return;
        const sw=Math.min(820,W/(grow*1.25)),sx=36+((i*173)%Math.max(1,828-sw));
        k.imageSmoothingEnabled=true;k.imageSmoothingQuality='high';
        if(i%2){k.translate(0,t.height);k.scale(1,-1);}
        k.drawImage(pic,sx*iw,from*ih,sw*iw,rows*ih,0,0,t.width,t.height);
        k.setTransform(1,0,0,1,0,0);
        if(i){
          k.globalCompositeOperation='destination-in';
          const m=k.createLinearGradient(0,0,0,t.height*.34);m.addColorStop(0,'rgba(0,0,0,0)');m.addColorStop(1,'rgba(0,0,0,1)');
          k.fillStyle=m;k.fillRect(0,0,t.width,t.height);
        }
        g.drawImage(t,x0,yy,W,hh);
      });
    }
    g.globalCompositeOperation='multiply';
    const wash=g.createLinearGradient(0,y0,0,y1);
    if(dusk){wash.addColorStop(0,tint('#eec09a','#d29a78',deep));wash.addColorStop(.45,tint('#e6bd9e','#c69a82',deep));wash.addColorStop(1,tint('#8a6470','#6d4c5c',deep));}
    else{wash.addColorStop(0,tint('#8b979c','#66767f',deep));wash.addColorStop(.45,tint('#98a09b','#727f83',deep));wash.addColorStop(1,tint('#4c5654','#323d41',deep));}
    g.fillStyle=wash;g.fillRect(x0,y0,W,H);
    if(!dusk){
      // The lanterns on the wall light our half of the field. The road the enemy walks in on lies in the dark, so figures read against it.
      const road=g.createLinearGradient(WALL+20,0,f.left+f.span+70,0);
      road.addColorStop(0,'#fff3dc');road.addColorStop(.36,'#e3dccb');road.addColorStop(.66,'#8f9ba6');road.addColorStop(1,'#57636f');
      g.fillStyle=road;g.fillRect(x0,y0,W,H);
    }
    g.globalCompositeOperation='source-over';
    // A thin even veil takes the busy grain out of the soil under the fighters.
    if(!dusk){g.fillStyle='rgba(24,34,36,.3)';g.fillRect(x0,y0,W,H);}
    weatherWash(g,weather,x0,y0,W,H);if(!dusk)recede(g,x0,y0,W,H,'#a3adbd');
    dress(g,f,x0,x1,y0,y1,key,weather);
    paintWall(g,f);
    if(dusk){
      // The last sun lies along the tiles; the far end of the road is already dark.
      g.globalCompositeOperation='overlay';g.fillStyle='rgba(255,138,58,.34)';g.fillRect(x0,y0,W,H);
      g.globalCompositeOperation='multiply';
      const road=g.createLinearGradient(x0+W*.42,0,x0+W*.8,0);road.addColorStop(0,'rgba(74,44,110,0)');road.addColorStop(1,'rgba(62,40,108,.78)');
      g.fillStyle=road;g.fillRect(x0,y0,W,H);g.globalCompositeOperation='source-over';
    }
    const low=g.createLinearGradient(0,y1-150,0,y1);
    low.addColorStop(0,dusk?'rgba(34,14,22,0)':'rgba(6,11,12,0)');low.addColorStop(1,dusk?'rgba(34,14,22,.8)':'rgba(6,11,12,.86)');
    g.fillStyle=low;g.fillRect(x0,y1-150,W,152);
    return {c,x:x0,y:y0,w:W,h:H};
  }
  // Trodden lanes, pebbles, tufts and the pools of lantern light.
  function dress(g,f,x0,x1,y0,y1,key,weather){
    const gy=y=>ROW+(y-ROW)*f.spread,rnd=dice(key.split('').reduce((n,ch)=>Math.imul(n^ch.charCodeAt(0),16777619)>>>0,2166136261));
    const snow=weather?.id==='snow'||weather?.id==='frost'||/baekdu/.test(key);
    g.save();
    for(let lane=0;lane<3;lane++){
      const y=gy(ROW+lane*STEP)+5;
      for(let i=0;i<5;i++){
        const h=13+i*5,grad=g.createLinearGradient(x0+90,0,x1,0);
        grad.addColorStop(0,'rgba(222,205,168,0)');grad.addColorStop(.2,'rgba(222,205,168,.045)');grad.addColorStop(.75,'rgba(222,205,168,.035)');grad.addColorStop(1,'rgba(222,205,168,0)');
        g.fillStyle=grad;g.beginPath();g.ellipse((x0+x1)/2+40,y,(x1-x0)*.52,h,0,0,TAU);g.fill();
      }
      // Worn ruts between the lanes keep the three rows apart without drawing lines.
      if(lane<2){
        const yy=y+f.gap/f.s*.5;
        for(let i=0;i<26;i++){
          const x=x0+120+rnd()*(x1-x0-140),w=10+rnd()*34;
          g.fillStyle='rgba(14,20,18,'+(.10+rnd()*.12).toFixed(3)+')';
          g.beginPath();g.ellipse(x,yy+(rnd()-.5)*18,w,1.2+rnd()*1.7,0,0,TAU);g.fill();
        }
      }
    }
    for(let i=0;i<74;i++){
      const x=x0+70+rnd()*(x1-x0-80),d=rnd(),y=y0+16+d*(y1-y0-20),r=(1.2+rnd()*3.2)*(.6+d*.9);
      g.fillStyle='rgba(12,17,16,.42)';g.beginPath();g.ellipse(x+1,y+r*.55,r*1.25,r*.5,0,0,TAU);g.fill();
      g.fillStyle=snow?'rgba(206,220,226,.5)':'rgba(140,136,118,.5)';g.beginPath();g.ellipse(x,y,r,r*.72,0,0,TAU);g.fill();
      g.fillStyle='rgba(226,222,200,.22)';g.beginPath();g.ellipse(x-r*.25,y-r*.3,r*.5,r*.24,0,0,TAU);g.fill();
    }
    const lanes=[0,1,2].map(n=>gy(ROW+n*STEP));
    g.lineCap='round';
    for(let i=0;i<46;i++){
      const x=x0+60+rnd()*(x1-x0-70),d=rnd(),y=y0+14+d*(y1-y0-16),size=(5+rnd()*7)*(.6+d*.95);
      // Tufts keep off the walking rows.
      if(lanes.some(l=>Math.abs(l+4-y)<16)&&x>180)continue;
      const blades=3+Math.floor(rnd()*4);
      for(let j=0;j<blades;j++){
        const a=(j/(blades-1)-.5)*1.5+(rnd()-.5)*.3;
        g.strokeStyle=snow?(j%2?'rgba(188,204,210,.55)':'rgba(96,112,118,.6)'):(j%2?'rgba(116,128,84,.62)':'rgba(44,58,40,.75)');
        g.lineWidth=.8+d*.9;g.beginPath();g.moveTo(x+j-blades/2,y);
        g.quadraticCurveTo(x+Math.sin(a)*size*.4,y-size*.6,x+Math.sin(a)*size,y-size*Math.cos(a*.7));g.stroke();
      }
    }
    g.restore();
  }
  // The gate wall runs toward the viewer along the row the enemy has to reach.
  const wallX=(f,y)=>WALL-4+(y-ROW)*(22/(94*f.spread));
  const lantern=(f,n)=>{const y=ROW+[.42,1.46,2.5][n]*STEP*f.spread;return [wallX(f,y)+17*f.k,y-20*f.k];};
  function paintWall(g,f){
    const k=f.k*1.04,y0=ROW-(f.first-f.horizon)/f.s-6,y1=ROW+(f.h-f.first)/f.s+30,step=12.5*k,half=19*k;
    g.save();
    // Shade the wall throws on the field, and the dark yard behind it.
    for(let i=0;i<4;i++){
      g.fillStyle='rgba(6,11,11,'+(.2-i*.035)+')';g.beginPath();
      g.moveTo(wallX(f,y0)+half,y0+10);g.lineTo(wallX(f,y1)+half,y1);g.lineTo(wallX(f,y1)+half+(14+i*12)*k,y1);g.lineTo(wallX(f,y0)+half+(8+i*7)*k,y0+14);g.closePath();g.fill();
    }
    const yard=g.createLinearGradient(wallX(f,ROW)-half-70,0,wallX(f,ROW)-half+16,0);
    yard.addColorStop(0,'rgba(7,12,13,.9)');yard.addColorStop(1,'rgba(7,12,13,.45)');
    g.fillStyle=yard;g.beginPath();g.moveTo(-40,y0+6);g.lineTo(wallX(f,y0)-half+4,y0+6);g.lineTo(wallX(f,y1)-half+4,y1);g.lineTo(-40,y1);g.closePath();g.fill();
    // Plastered face below the eaves.
    g.beginPath();g.moveTo(wallX(f,y0)+half-3,y0+4);g.lineTo(wallX(f,y1)+half-3,y1);g.lineTo(wallX(f,y1)+half+8*k,y1);g.lineTo(wallX(f,y0)+half+6*k,y0+10);g.closePath();
    g.fillStyle='#6d6250';g.fill();g.strokeStyle='#1b211d';g.lineWidth=1.2;g.stroke();
    // Rows of roof tiles, far to near; the ridge is highest, both eaves fall away.
    const rows=Math.ceil((y1-y0)/step);
    for(let i=0;i<=rows;i++){
      const y=y0+i*step,x=wallX(f,y),lit=.5+.5*Math.sin(i*2.1)*.3;
      const band=(sx,drop,fill)=>{
        g.beginPath();g.moveTo(x,y-9*k);g.lineTo(x+sx*half,y+drop);g.lineTo(x+sx*half,y+drop+step+1.5);g.lineTo(x,y-9*k+step+1.5);g.closePath();g.fillStyle=fill;g.fill();
      };
      band(-1,1.5*k,i%2?'#252f30':'#222b2c');band(1,1.5*k,i%2?'#3a4746':'#354140');
      for(const sx of [-1,1])for(let j=1;j<=3;j++){
        // Round tile ends along each row.
        const px=x+sx*half*j/3.05,py=y-9*k+(10.5*k)*j/3.05+step*.55;
        g.fillStyle=sx>0?'rgba(126,146,144,'+(.5*lit).toFixed(3)+')':'rgba(78,96,98,.4)';
        g.beginPath();g.ellipse(px-sx*half*.14,py,half*.15,step*.36,0,0,TAU);g.fill();
        g.fillStyle='rgba(10,15,15,.6)';g.beginPath();g.ellipse(px-sx*half*.14,py+step*.3,half*.15,step*.16,0,0,TAU);g.fill();
      }
      g.strokeStyle='rgba(9,14,14,.75)';g.lineWidth=1;g.beginPath();g.moveTo(x-half,y+1.5*k+step);g.lineTo(x,y-9*k+step);g.lineTo(x+half,y+1.5*k+step);g.stroke();
    }
    // Ridge cap.
    g.lineCap='butt';g.strokeStyle='#161d1d';g.lineWidth=8.5*k;g.beginPath();g.moveTo(wallX(f,y0),y0-9*k);g.lineTo(wallX(f,y1),y1-9*k);g.stroke();
    g.strokeStyle='#55635f';g.lineWidth=5.6*k;g.stroke();g.strokeStyle='rgba(178,196,184,.42)';g.lineWidth=1.5*k;
    g.beginPath();g.moveTo(wallX(f,y0)-1.6*k,y0-9.6*k);g.lineTo(wallX(f,y1)-1.6*k,y1-9.6*k);g.stroke();
    for(let y=y0+8;y<y1;y+=step*2){g.strokeStyle='rgba(14,20,20,.65)';g.lineWidth=1.1;g.beginPath();g.moveTo(wallX(f,y)-3*k,y-9*k);g.lineTo(wallX(f,y)+3*k,y-9*k);g.stroke();}
    // Lamp posts between the rows.
    for(let n=0;n<3;n++){
      const [x,y]=lantern(f,n);
      g.strokeStyle='#1d1812';g.lineWidth=3*k;g.beginPath();g.moveTo(x-9*k,y+26*k);g.lineTo(x-9*k,y-9*k);g.lineTo(x+2*k,y-11*k);g.stroke();
      g.strokeStyle='#6d5334';g.lineWidth=1.5*k;g.stroke();
      g.fillStyle='#7c2f20';g.strokeStyle='#2a1510';g.lineWidth=1;
      g.beginPath();g.ellipse(x,y,6.4*k,8.2*k,0,0,TAU);g.fill();g.stroke();
      g.fillStyle='#f3b45c';g.beginPath();g.ellipse(x,y+.5*k,4*k,6*k,0,0,TAU);g.fill();
      g.fillStyle='#ffe9b4';g.beginPath();g.ellipse(x,y+1*k,2*k,3.5*k,0,0,TAU);g.fill();
      g.fillStyle='#201a14';g.fillRect(x-3.6*k,y-9.4*k,7.2*k,2.2*k);g.fillRect(x-3*k,y+7*k,6*k,1.9*k);
      g.strokeStyle='#8d3a27';g.lineWidth=1.3*k;g.beginPath();g.moveTo(x,y+9*k);g.lineTo(x,y+15*k);g.stroke();
    }
    g.restore();
  }
  function buildRim(f){
    // Grass at the viewer's feet, out of the light.
    const w=f.w*1.5,h=64,c=canvasOf(w,h),g=c?.getContext('2d');if(!g)return null;
    const rnd=dice(90210);g.lineCap='round';
    for(let i=0;i<150;i++){
      const x=rnd()*w,tall=14+rnd()*34*(.5+.5*Math.sin(x*.021+1.2)**2),bend=(rnd()-.4)*18;
      g.strokeStyle=i%5?'rgba(7,12,11,.94)':'rgba(24,36,30,.9)';g.lineWidth=1.4+rnd()*2.4;
      g.beginPath();g.moveTo(x,h+2);g.quadraticCurveTo(x+bend*.25,h-tall*.6,x+bend,h-tall);g.stroke();
    }
    return {c,w,h};
  }
  function layers(l,picture,weather){
    const f=l.f,eco=thrifty(),q=Math.min(typeof window!=='undefined'?window.devicePixelRatio||1:1,eco?1.2:1.7);
    const dusk=hour==='dusk',key=[f.w,f.h,inset.top,inset.bottom,picture?.key,!!picture?.image,weather?.id,eco,hour].join();
    if(key!==farKey){farKey=key;far=picture?.image?buildFar(f,picture.image,picture.key,weather,q,dusk):null;rim=eco?null:buildRim(f);}
    if(key!==nearKey){nearKey=key;near=buildNear(f,picture?.image,picture?.key||'rural',weather,q,dusk);}
  }
  // Scenery, field and wall. The far painting drifts at half the camera's pace.
  function paintings(g,l,dpr,jolt){
    const f=l.f,z=camera.z,slow=1+(z-1)*.5;
    g.setTransform(dpr,0,0,dpr,0,0);g.globalAlpha=1;
    g.fillStyle='#101a20';g.fillRect(0,0,f.w,f.h);
    apply(g,l,dpr,jolt);
    if(near)g.drawImage(near.c,near.x,near.y,near.w,near.h);
    if(far){
      const dx=-(camera.x-f.cx)*f.s*.45+(jolt?.x||0)*.4,ground=f.row+(ROW-(f.first-f.horizon)/f.s-camera.y)*f.s*z+(jolt?.y||0);
      g.setTransform(dpr*slow,0,0,dpr*slow,(f.w/2+(dx-f.w/2)*slow)*dpr,(ground-f.horizon*slow)*dpr);
      g.drawImage(far.c,far.x,far.y,far.w,far.h);
    }
  }
  // Three screen-sized pictures are laid over each other on every frame. While the camera rests they
  // never change, so they are joined once into a plate and copied as one: half the pixels, less heat.
  function back(g,l,dpr,t,picture,weather,jolt){
    layers(l,picture,weather);
    const f=l.f,steady=!jolt||!jolt.x&&!jolt.y&&(jolt.k||1)===1,key=[farKey,dpr,camera.x,camera.y,camera.z].join();
    plate.rest=steady&&key===plate.seen?plate.rest+1:0;plate.seen=key;
    if(plate.rest>3){
      const c=g.canvas;
      if(plate.key!==key||plate.c.width!==c.width||plate.c.height!==c.height){
        plate.c??=document.createElement('canvas');plate.c.width=c.width;plate.c.height=c.height;
        paintings(plate.c.getContext('2d',{alpha:false}),l,dpr,null);plate.key=key;
      }
      g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.drawImage(plate.c,0,0);
    }else paintings(g,l,dpr,jolt);
    // Lamp light and the bank of mist that lies along the foot of the hills.
    apply(g,l,dpr,jolt);
    const eco=thrifty();
    for(let n=0;n<3;n++){
      const [x,y]=lantern(f,n),flick=calm()?1:1+.09*Math.sin(t*9.1+n*2.2)+.06*Math.sin(t*15.7+n);
      glow(g,x,y,52*f.k*flick,'#ffb45a',hour==='dusk'?.45:.62);
      if(!eco)glow(g,x+26*f.k,y+34*f.k,120*f.k,'#d98a3c',.2*flick,56*f.k);
    }
    const m=eco?null:mist();
    if(m){
      const y=ROW-(f.first-f.horizon)/f.s;
      for(let i=0;i<4;i++){
        const span=360,x=((i*233+(calm()?0:t*(5+i*2.2)))%(f.span+span*1.4))+f.left-span;
        g.globalAlpha=.17+.05*Math.sin(t*.4+i*1.7);g.drawImage(m,x,y-30+i*6,span,54);
      }
      g.globalAlpha=1;
    }
  }
  // Mist in front of the feet, drifting embers and the dark grass nearest the viewer.
  function front(g,l,dpr,t,jolt){
    const f=l.f;apply(g,l,dpr,jolt);
    const m=thrifty()?null:mist();
    if(m){
      for(let i=0;i<3;i++){
        const span=420,x=((i*331+(calm()?0:t*(9+i*3)))%(f.span+span*1.5))+f.left-span,y=l.gy(ROW+(i+.55)*STEP);
        g.globalAlpha=.07+.03*Math.sin(t*.5+i*2.1);g.drawImage(m,x,y-34,span,70);
      }
      g.globalAlpha=1;
      for(let i=0;i<11;i++){
        const p=(i*.173+t*(.018+.006*(i%4)))%1,x=f.left+((i*97.3)%f.span)+Math.sin(t*.7+i)*16,y=l.gy(330)-p*(f.gap/f.s)*3.9;
        glow(g,x,y,4.6+i%3*1.5,i%4?'#f2c46f':'#9fe0c8',(.55+.4*Math.sin(t*2.1+i*1.9))*Math.sin(Math.PI*p));
      }
    }
    if(rim){
      g.setTransform(dpr,0,0,dpr,0,0);
      const dx=-(camera.x-f.cx)*f.s*1.25-f.w*.2+(jolt?.x||0);
      g.drawImage(rim.c,dx,f.floor-rim.h+14+(jolt?.y||0),rim.w,rim.h);
    }
  }
  function reset(){camera.ready=false;scene={night:-1,start:0};afar=true;}
  return {tall,lens,apply,view:window_,direct,back,front,glow,fade,wallX,setInset,setHour,drop,reset,camera:()=>({x:camera.x,y:camera.y,z:camera.z}),inset:()=>({...inset})};
})();

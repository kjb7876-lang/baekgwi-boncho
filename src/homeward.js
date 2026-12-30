/* 귀향: 백두산 결전을 이긴 뒤 한 번 펼쳐지는 두루마리.
   무당이 재가 되는 백두산 무당터에서 시작해, 되찾은 고을들을 거꾸로 지나 솔재현 약방 앞에서 멈춘다.
   그림은 이미 있는 전장 그림과 인물 그림이고 글은 chapters.js의 것만 쓴다. 보여 주기만 하므로 저장 값과 난수에는 손대지 않는다. */
const Homeward=(()=>{
  const TAU=Math.PI*2,R=Math.random,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,k)=>a+(b-a)*k,soft=k=>k*k*(3-2*k);
  const calm=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const thrifty=()=>typeof CombatFX!=='undefined'&&CombatFX.thrifty();
  const play=(key,n)=>{if(typeof sfx==='function')sfx(key,n);};
  const node=id=>CampaignBook.nodes.find(n=>n.id===id)||{};
  // The road from the summit down to the pharmacy door. x0..x1 is the part of each painting it passes.
  const ROAD=[
    {art:'baekdu-3',x0:.4,x1:.85},
    {art:'baekdu',x0:.32,x1:.82,snow:true},
    {id:'pyeongyang',art:'pyeongyang-2',x0:.3,x1:.8},
    {id:'hwanghae',art:'hwanghae-1',x0:.4,x1:.92},
    {id:'hanyang',art:'hanyang-1',x0:.3,x1:.84},
    {id:'ferry',art:'coast',x0:.24,x1:.78},
    {id:'soljae',art:'soljae-2',x0:0,x1:.6,home:true}
  ];
  const SUMMIT=8.4,HOME=5.8,WRITE=5.6,PACE=.37;
  let on=false,cv=null,g=null,W=0,H=0,q=1,pics={},tiles=[],crew=[],hook=null;
  let phase='wait',age=0,last=0,d=0,D=0,v=0,next=0,gait=0,rush=false,bed=-9,seal=-9,motes=[],witch=null;

  /* ── 준비 ── */
  const source=art=>window.FIELD_LANDSCAPES?.[art]||window.CAMPAIGN_LANDSCAPES?.[art]||'';
  // Called as soon as the last fight is won, so the scroll does not have to wait for its paintings.
  function fetchAll(){
    return Promise.all(ROAD.map(r=>{
      if(pics[r.art]?.naturalWidth)return null;
      const im=new Image();im.src=source(r.art);
      return im.decode().then(()=>{pics[r.art]=im;}).catch(()=>{});
    }));
  }
  function begin(canvas,options){
    stop();on=true;cv=canvas;g=cv.getContext('2d');hook=options;
    phase='wait';age=0;last=0;d=0;D=0;v=0;next=2;gait=0;rush=false;bed=seal=-9;
    const names=options.team.map(u=>u.type);names.splice(Math.min(1,names.length),0,'pastor','missionary');
    crew=names.map((key,i)=>({key,i,beat:R()*TAU,x:0,y:0,face:1}));
    witch={img:null,c:null,cells:null,ash:[],t:0};
    const src=window.ACTOR_SPRITES?.['mudang-3'];if(src){const im=new Image();im.onload=()=>{if(witch)witch.img=im;};im.src=src;}
    // A painting that will not come in time is left out of the road.
    Promise.race([fetchAll(),new Promise(ok=>setTimeout(ok,3000))]).then(()=>{if(on&&cv===canvas&&phase==='wait'){layout();unroll();}});
  }
  function stop(){on=false;tiles=[];motes=[];witch=null;cv=g=null;hook=null;}
  function release(){stop();pics={};}

  function layout(){
    const w=cv.clientWidth,h=cv.clientHeight,far=D>0?d/D:0;if(!w||!h)return;
    // The paintings and figures have no more detail than this to give.
    W=w;H=h;q=Math.min(1.6,window.devicePixelRatio||1)*(thrifty()?.66:1);
    cv.width=Math.round(W*q);cv.height=Math.round(H*q);
    const pw=H*3,blend=H*.24;let at=0;
    tiles=ROAD.filter(r=>pics[r.art]).map((r,i)=>{
      const im=pics[r.art],need=(W+blend)/pw;let {x0,x1}=r;
      // A wide screen shows more of the painting than the road needs.
      if(x1-x0<need){if(r.home)x1=Math.min(1,x0+need);else{x0=Math.max(0,x1-need);x1=Math.min(1,x0+need);}}
      const tw=(x1-x0)*pw,c=document.createElement('canvas');c.width=Math.ceil(tw*q);c.height=cv.height;
      const p=c.getContext('2d');p.imageSmoothingQuality='high';
      p.drawImage(im,x0*im.naturalWidth,0,(x1-x0)*im.naturalWidth,im.naturalHeight,0,0,c.width,c.height);
      if(i){
        // Each painting melts into the one before it at its right edge.
        const fade=p.createLinearGradient(c.width,0,c.width-blend*q,0);fade.addColorStop(0,'rgba(0,0,0,0)');fade.addColorStop(1,'#000');
        p.globalCompositeOperation='destination-in';p.fillStyle=fade;p.fillRect(0,0,c.width,c.height);
      }
      const tile={...r,c,tw,x0,pw,at};at+=tw-blend;return tile;
    });
    const end=tiles[tiles.length-1];D=end?Math.max(0,end.at+end.tw-W):0;d=far*D;
  }
  function unroll(){
    phase='summit';age=0;hook?.open?.();play('paper');
    if(!tiles.length){finish();return;}
    hook?.say(node('baekdu').name,CampaignBook.summit);
  }

  /* ── 흐름 ── */
  const tale=()=>CampaignBook.ending.match(/[^.]+\./g).map(s=>s.trim());
  function step(dt){
    if(phase==='wait')return;
    age+=dt;
    if(phase==='summit'){
      if(age<SUMMIT&&!rush)return;
      // Hurried along, the company leaves while the ash is still in the air.
      if(witch)witch.t=Math.max(witch.t,4.3);
      phase='walk';age=0;rush=false;const [year,...rest]=tale()[0].split(', ');
      hook.say(year,rest.join(', ')+' '+tale()[1]);
      if(calm())leap(1);
    }else if(phase==='walk'){
      if(calm()){if(age>5.4||rush){rush=false;age=0;leap(next);}return;}
      const top=H*PACE*(rush?7:1),want=Math.min(top,(D-d)*1.5+9);
      v+=(want-v)*Math.min(1,dt*(rush?7:1.7));d=Math.min(D,d+v*dt);gait+=dt*Math.min(13,v/(H*.04));
      const t=tiles[next];
      if(t&&!t.home&&W-t.at+d>W*.62){remember(t);next++;}
      if(D-d<.9)arrive();
    }else if(phase==='home'){
      if(age>.55&&seal===-9){seal=age;play('stamp');hook.thud?.();}
      if(age>2.5&&bed===-9){bed=age;play('drum');}
      if(age>HOME||rush){phase='write';age=0;rush=false;seal=bed=-1;hook.say(node('soljae').name,tale()[3]);}
    }else if(phase==='write'&&(age>WRITE||rush))finish();
  }
  function remember(t){const n=node(t.id);rush=false;hook.say(n.name+' · 되찾던 날',n.success.match(/[^.]+\./)[0]);}
  // Without motion the road is a row of still pictures.
  function leap(i){
    const t=tiles[i];if(!t||t.home){d=D;arrive();return;}
    d=clamp(t.at+t.tw/2-W/2,0,D);next=i+1;if(t.id)remember(t);
  }
  function arrive(){d=D;v=0;phase='home';age=0;rush=false;hook.say(node('soljae').name,tale()[2]);}
  function finish(){
    if(phase==='end')return;
    d=D;v=0;phase='end';age=0;seal=bed=-1;hook?.say('','');hook?.done();
  }
  function hurry(){
    if(!on||phase==='wait'||phase==='end')return false;
    rush=true;return true;
  }

  /* ── 그리기 ── */
  const oval=(x,y,rx,ry,fill)=>{g.fillStyle=fill;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill();};
  // The witch stands still, her hair goes white, and then the wind takes her from the top down.
  const CELL=36,SIDE=216;
  // Only the hair turns: the dark strands behind the face and down the back, light and shade kept.
  function whiten(img){
    const c=document.createElement('canvas');c.width=c.height=SIDE;const p=c.getContext('2d');p.drawImage(img,0,0,SIDE,SIDE);
    try{
      const im=p.getImageData(0,0,SIDE,SIDE),a=im.data;
      for(let y=0;y<SIDE;y++)for(let x=0;x<SIDE;x++){
        const i=(y*SIDE+x)*4,u=x/SIDE,v=y/SIDE,l=(a[i]*3+a[i+1]*6+a[i+2])/10,edge=v<.3?.345-(v-.16)*.12+.012*Math.sin(v*90):.4+(v-.3)*.6+.01*Math.sin(v*70),k=v>.17&&v<.6?clamp((u-edge)/.05,0,1)*clamp((.6-v)/.06,0,1)*clamp((96-l)/22,0,1):0;
        const s=158+l*.95;a[i]=s+4;a[i+1]=s+2;a[i+2]=s-3;a[i+3]*=k;
      }
      p.putImageData(im,0,0);return c;
    }catch{return null;}
  }
  // The names she had pledged hang over the summit. The cords part one after another and the slips rise into the light.
  function names(dt,t){
    const w=witch,n=9;if(calm())return;
    w.names=w.names||Array.from({length:n},(_,i)=>({x:.36+.62*((i*.37+.06)%1),l:.1+.055*((i*4)%5),at:2.1+i*.36,a:i*1.9,y:0,vy:0,dx:0}));
    for(const [i,s] of w.names.entries()){
      const free=t-s.at;if(free>0){s.vy-=dt*H*(.05+.05*free);s.y+=s.vy*dt;s.dx+=dt*H*.05*Math.sin(s.a+t*1.7);}
      const x=s.x*W+s.dx+d,y=H*s.l+s.y,h=H*.19,wd=h*.36,k=free>0?clamp(1-free/2.6,0,1):1;if(y+h<-10||k<=0||x-20>W)continue;
      g.save();g.translate(x,y);g.globalAlpha=clamp(t/.8,0,1)*(free>0?k:.92);
      if(free<=0){g.strokeStyle='rgba(230,212,190,.55)';g.lineWidth=1;g.beginPath();g.moveTo(0,-y);g.lineTo(0,0);g.stroke();}
      else{const r=h*1.1,glow=g.createRadialGradient(0,h/2,0,0,h/2,r);glow.addColorStop(0,'rgba(255,232,170,.55)');glow.addColorStop(1,'rgba(255,232,170,0)');g.fillStyle=glow;g.fillRect(-r,h/2-r,r*2,r*2);}
      g.rotate(Math.sin(t*1.1+s.a)*(free>0?.3:.06));const turn=Math.cos(t*(free>0?1.5:.6)+s.a*.5);g.scale(turn,1);
      g.fillStyle=free>0?'#fff6da':'#dccdac';g.fillRect(-wd/2,0,wd,h);if(turn>0)Tableau.slip(g,i,wd,h);
      g.restore();
    }
    g.globalAlpha=1;
  }
  function sorceress(dt){
    const w=witch;if(!w?.img||phase==='wait')return;
    const x=W*.735+d,y=H*.875,size=H*.47,t=w.t+=dt,white=soft(clamp((t-1.2)/2.2,0,1)),k=calm()?0:clamp((t-4.3)/2.9,0,1);
    names(dt,t);
    if(x-size<W&&k<1&&(phase==='summit'||!calm())){
      if(!w.c){w.c=document.createElement('canvas');w.c.width=w.c.height=SIDE;w.p=w.c.getContext('2d');}
      const p=w.p;
      if(!w.cells){
        p.globalCompositeOperation='source-over';p.clearRect(0,0,SIDE,SIDE);p.drawImage(w.img,0,0,SIDE,SIDE);
        if(w.hair===undefined)w.hair=whiten(w.img);
        // The white runs from the roots to the tips.
        if(w.hair&&white>0){for(let i=0;i<4;i++){p.globalAlpha=white*(i===3?1:.4);p.drawImage(w.hair,0,0,Math.max(1,SIDE*(.3+white*.86-i*.05)),SIDE,0,0,Math.max(1,SIDE*(.3+white*.86-i*.05)),SIDE);}p.globalAlpha=1;}
        else if(!w.hair){p.globalCompositeOperation='source-atop';p.fillStyle='rgba(238,234,226,'+(.6*white).toFixed(3)+')';p.fillRect(0,0,SIDE,SIDE);}
        if(k>0){
          let alpha=null;try{alpha=p.getImageData(0,0,SIDE,SIDE).data;}catch{}
          const s=SIDE/CELL;w.cells=[];
          for(let r=0;r<CELL;r++)for(let c=0;c<CELL;c++){
            const mid=((Math.floor((r+.5)*s)*SIDE)+Math.floor((c+.5)*s))*4+3;
            if(alpha&&alpha[mid]<60)continue;
            w.cells.push({r,c,at:r/CELL*.74+R()*.26});
          }
          w.cells.sort((a,b)=>a.at-b.at);
        }
      }
      if(w.cells){
        const s=SIDE/CELL,unit=size/CELL,left=x-size/2-d,topY=y-size*.94;
        while(w.cells.length&&w.cells[0].at<=k){
          const c=w.cells.shift();p.clearRect(c.c*s-1,c.r*s-1,s+2,s+2);
          for(let i=thrifty()?1:2;i>0;i--)w.ash.push({x:left+(c.c+R())*unit,y:topY+(c.r+R())*unit,vx:14+R()*46,vy:-18-R()*52,s:1.1+R()*2.3,l:1.3+R()*1.7,m:3,tone:R()<.09?'#ffab6a':R()<.5?'#f1ece2':R()<.6?'#b9b1a6':'#857c74'});
        }
      }
      oval(x,y,size*.2*(1-k*.8),size*.04,'rgba(20,6,6,'+(.5*(1-k)).toFixed(3)+')');
      g.drawImage(w.c,x-size/2,y-size*.94,size,size);
    }
    for(let i=w.ash.length-1;i>=0;i--){
      const a=w.ash[i];a.l-=dt;if(a.l<=0){w.ash.splice(i,1);continue;}
      a.vx+=dt*36;a.vy+=dt*(8+Math.sin(a.x*.06+a.l*4)*46);a.x+=a.vx*dt;a.y+=a.vy*dt;
      g.globalAlpha=clamp(a.l/1.1,0,1);g.fillStyle=a.tone;g.fillRect(a.x+d,a.y,a.s,a.s);
    }
    g.globalAlpha=1;
  }
  // The company: a knot of people facing the witch, then a column on the road, then a row before the door.
  function people(t){
    const n=crew.length,gap=Math.min(H*.105,(W-H*.24)/Math.max(1,n-1)),march=phase==='wait'||phase==='summit'?0:phase==='walk'&&!calm()?clamp(age/1.5,0,1):1;
    const home=phase==='home'?soft(clamp(age/1.1,0,1)):phase==='write'||phase==='end'?1:0,go=calm()?0:clamp(v/(H*PACE),0,1);
    const row=(k,i)=>k==='x'?W/2+(i-(n-1)/2)*gap:H*(mix(.875,.935,home)+.052*(i%2));
    for(const c of crew){
      const k=soft(clamp(march*1.35-c.i*.03,0,1)),col=c.i%4,line=Math.floor(c.i/4);
      const sx=W*.5-H*(.12+.118*col)+line*H*.045,sy=H*(.8+.062*line+.012*(col%2));
      c.x=mix(Math.max(H*.09,sx),row('x',c.i),k);c.y=mix(sy,row('y',c.i),k);
      c.face=phase==='end'&&age>.35+c.i*.08?1:march*1.5-c.i*.08>.12?-1:1;
    }
    const size=H*mix(.272,.292,home);
    for(const c of crew.slice().sort((a,b)=>a.y-b.y)){
      const beat=c.beat,walk=Math.min(1,go*1.3),ph=gait+beat;
      oval(c.x,c.y+1,size*.25,size*.055,'rgba(24,12,6,.42)');
      g.save();g.translate(c.x,c.y-(thrifty()?Math.abs(Math.sin(ph))*2.4*walk:Math.abs(Math.cos(ph))*1.6*walk));if(c.face<0)g.scale(-1,1);
      const writing=c.key==='pastor'&&phase==='write'?Math.sin(t*9)*.05-.1:0;
      CombatSprites.draw(g,c.key,size,0,{step:ph,move:walk,lean:.035*walk,breath:calm()?0:.011*Math.sin(t*2.1+beat)*(1-walk),reach:writing});
      g.restore();
    }
  }
  // A name slip hangs over each place, as on an old map scroll.
  function slip(t){
    const x=t.home?W-t.at-t.tw+d+H*.12:W-t.at+d-H*.3,n=node(t.id);if(x<-60||x>W+60)return;
    const letters=[...n.name.replace(/ /g,'')],f=clamp(H*.046,11,20),w=f*1.86,h=f*1.17*letters.length+f*2.35,y=H*.045;
    g.save();g.translate(x,y);
    g.fillStyle='rgba(30,14,6,.36)';g.fillRect(-w/2+2,3,w,h);
    g.fillStyle='#f8edd2';g.fillRect(-w/2,0,w,h);g.strokeStyle='#8f3a22';g.lineWidth=1.2;g.strokeRect(-w/2+2.5,2.5,w-5,h-5);
    g.fillStyle='#b23822';g.fillRect(-f*.62,f*.42,f*1.24,f*1.24);
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff3da';g.font='900 '+(f*.94).toFixed(1)+'px Seogwan,serif';g.fillText(n.seal||'',0,f*1.06);
    g.fillStyle='#3a1f10';g.font='800 '+f.toFixed(1)+'px Seogwan,serif';
    letters.forEach((c,i)=>g.fillText(c,0,f*2.45+i*f*1.17));
    g.restore();
  }
  // Low wooden beds with a white quilt, set under the eaves. The last one arrives while the text says so.
  function cot(x,y,s,k){
    if(k<=0)return;
    g.save();g.translate(x,y-(1-soft(k))*30*s);g.globalAlpha=clamp(k*3,0,1);g.scale(s,s);g.lineJoin='round';g.lineWidth=1.8;g.strokeStyle='#2b160b';
    oval(0,3,40,6,'rgba(24,12,6,.4)');
    g.fillStyle='#5b3419';for(const a of [-32,25]){g.fillRect(a,-9,7,12);g.strokeRect(a,-9,7,12);}
    const slab=(pts,fill)=>{g.fillStyle=fill;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();g.stroke();};
    slab([[-36,-20],[30,-20],[37,-9],[-41,-9]],'#a56b36');slab([[-41,-9],[37,-9],[37,-3],[-41,-3]],'#74441f');
    slab([[-18,-23],[29,-23],[35,-11],[-22,-11]],'#f7f1e2');slab([[-18,-23],[-9,-23],[-12,-11],[-22,-11]],'#41618c');
    slab([[-33,-26],[-21,-26],[-23,-17],[-37,-17]],'#fdf6e4');
    g.restore();
  }
  // The owner's seal is pressed on the finished painting before it is handed over.
  function stamp(){
    if(seal===-9)return;
    const k=seal<0?1:clamp((age-seal)/.16,0,1),s=H*.165,x=W-s*.86,y=H*.2;
    g.save();g.translate(x,y);g.rotate(-.05);g.scale(mix(1.9,1,k),mix(1.9,1,k));g.globalAlpha=.94*k;
    g.fillStyle='#b32b1b';g.beginPath();g.roundRect?.(-s/2,-s/2,s,s,s*.09);if(!g.roundRect)g.rect(-s/2,-s/2,s,s);g.fill();
    g.strokeStyle='#f8e7c8';g.lineWidth=s*.032;g.strokeRect(-s*.42,-s*.42,s*.84,s*.84);
    g.fillStyle='#fbecd0';g.textAlign='center';g.textBaseline='middle';g.font='900 '+(s*.37).toFixed(1)+'px Seogwan,serif';
    [['솔',1,-1],['재',1,1],['현',-1,-1],['인',-1,1]].forEach(([c,a,b])=>g.fillText(c,a*s*.195,b*s*.19));
    g.restore();
  }
  // Snow on the summit road, blossom at home.
  function weather(dt,shift){
    if(calm())return;
    const mid=t=>t?clamp(1.25-Math.abs(W-t.at+d-t.tw/2-W/2)/(t.tw*.5),0,1):0;
    const cold=mid(tiles.find(t=>t.snow)),bloom=clamp((d-(D-W*1.1))/(W*.8),0,1),want=Math.round((cold>0?54:bloom>0?34:0)*(thrifty()?.5:1)),kind=cold>0?'snow':'petal';
    if(!want){motes=[];return;}
    if(motes.kind!==kind){motes=[];motes.kind=kind;}
    while(motes.length<want)motes.push({x:R()*W,y:R()*H,s:R(),a:R()*TAU});
    g.fillStyle=kind==='snow'?'#eef4ff':'#ffd3d6';
    for(const p of motes){
      p.a+=dt*(1.4+p.s*2);p.x+=shift+(kind==='snow'?-26-p.s*30:-9+Math.sin(p.a)*22)*dt;p.y+=(kind==='snow'?52+p.s*60:20+p.s*22)*dt;
      if(p.y>H+6){p.y=-6;p.x=R()*W;}if(p.x<-8)p.x=W+6;if(p.x>W+8)p.x=-6;
      g.globalAlpha=(kind==='snow'?cold*.85:bloom*.95);
      if(kind==='snow'){g.beginPath();g.arc(p.x,p.y,1+p.s*1.7,0,TAU);g.fill();}
      else{g.beginPath();g.ellipse(p.x,p.y,2.3+p.s*2,(1.2+p.s)*Math.abs(Math.cos(p.a))+.5,p.a*.7,0,TAU);g.fill();}
    }
    g.globalAlpha=1;
  }
  function draw(now){
    if(!on||!tiles.length)return;
    if(cv.clientWidth!==W||cv.clientHeight!==H)layout();
    const dt=last?clamp((now-last)/1000,0,.06):0,was=d;last=now;step(dt);
    if(!on||!tiles.length)return;
    g.setTransform(q,0,0,q,0,0);CombatSprites.frame(1000);
    for(const t of tiles){const x=W-t.at-t.tw+d;if(x<W&&x+t.tw>0)g.drawImage(t.c,x,0,t.tw,H);}
    for(const t of tiles)if(t.id)slip(t);
    const door=tiles[tiles.length-1];
    if(door.home){
      const x=W-door.at-door.tw+d,k=bed===-9?0:bed<0||phase!=='home'?1:clamp((age-bed)/.42,0,1);
      if(x>-W){const first=door.pw*.15,gap=Math.min(H*.19,(W-first-H*.11)/2);for(let i=0;i<3;i++)cot(x+first+i*gap,H*.665,H/490,i<2?1:k);}
    }
    sorceress(dt);people(now/1000);weather(dt,d-was);stamp();
    // The paper curves away toward the two rods.
    for(const [a,b] of [[0,H*.1],[W,W-H*.1]]){const s=g.createLinearGradient(a,0,b,0);s.addColorStop(0,'rgba(38,16,6,.62)');s.addColorStop(1,'rgba(38,16,6,0)');g.fillStyle=s;g.fillRect(Math.min(a,b),0,H*.1,H);}
  }
  return {begin,draw,hurry,finish,stop:release,fetch:fetchAll,road:()=>ROAD.map(r=>({id:r.id||'',picture:source(r.art)})),state:()=>({phase,age,d,D,next})};
})();

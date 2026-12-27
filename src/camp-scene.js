/* 폰 세로 야영 화면에서 전장 위에 얹는 것들: 자리마다 깔린 멍석, 약탕기를 건 모닥불, 어두워지는 길 쪽에서 번득이는 눈,
   보스가 오는 밤이면 산 너머로 일어서는 그림자. 그리기 전용이라 저장값과 시드 난수는 건드리지 않는다. */
const CampScene=(()=>{
  const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const calm=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const thrifty=()=>typeof CombatFX!=='undefined'&&CombatFX.thrifty();
  function dice(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
  const oval=(g,x,y,rx,ry,fill,turn=0)=>{g.fillStyle=fill;g.beginPath();g.ellipse(x,y,rx,ry,turn,0,TAU);g.fill();};
  const FIRE={x:474,y:207+47*1.36};

  /* ── 자리 ── */
  function mat(g,k,w,h){
    g.beginPath();g.moveTo(-w*.9,-h);g.lineTo(w*.9,-h);g.lineTo(w,h);g.lineTo(-w,h);g.closePath();
  }
  function pads(g,l,t){
    const at=Number.isInteger(S.rosterSelected)?S.rosterSelected:-1,picked=S.units.find(u=>u.slot===at);
    const line=S.units.filter(u=>u.slot>=0&&u.slot<9).length,full=line>=Roster.cap(),k=l.k,beat=calm()?.7:.6+.4*Math.sin(t*4.2);
    for(let slot=0;slot<9;slot++){
      const p=Battle.cell(slot),unit=S.units.find(u=>u.slot===slot),mine=picked&&at===slot;
      const target=picked&&!mine&&(unit||at<9||!full),w=33,h=11.5*k;
      g.save();g.translate(p.x,l.gy(p.y)+3*k);
      if(mine)NightScene.glow(g,0,0,58,'#ffcf6a',.75,30);
      else if(target)NightScene.glow(g,0,0,46,'#9fe08a',.32*beat,24);
      mat(g,k,w,h);
      g.fillStyle=mine?'rgba(255,214,120,.62)':target?'rgba(168,214,132,'+(.2+.16*beat).toFixed(3)+')':unit?'rgba(226,190,128,.34)':full&&!picked?'rgba(40,24,30,.16)':'rgba(40,24,30,.26)';g.fill();
      if(unit&&!mine){
        // Woven straw under the feet of whoever stands here.
        g.save();g.clip();g.strokeStyle='rgba(110,70,34,.34)';g.lineWidth=1;
        for(let x=-w;x<=w;x+=5.5){g.beginPath();g.moveTo(x*.9,-h);g.lineTo(x,h);g.stroke();}
        g.restore();mat(g,k,w,h);
      }
      g.lineWidth=mine?2.6:target?2:1.5;g.lineJoin='round';
      g.strokeStyle=mine?'#fff0b8':target?'rgba(196,240,160,'+(.55+.4*beat).toFixed(3)+')':unit?'rgba(255,226,166,.62)':full?'rgba(255,232,190,.2)':'rgba(255,232,190,.5)';
      if(!unit&&!target)g.setLineDash([5,5]);g.stroke();g.setLineDash([]);
      if(!unit&&(target||!full&&!picked)){
        g.strokeStyle=target?'#e6ffd0':'rgba(255,238,200,.6)';g.lineWidth=2.2;g.lineCap='round';
        g.beginPath();g.moveTo(-6,0);g.lineTo(6,0);g.moveTo(0,-4.5*k);g.lineTo(0,4.5*k);g.stroke();
      }
      g.restore();
    }
    if(picked&&l.f.gap>62){
      // Names of the three files, only while somebody is being moved.
      g.save();g.textAlign='center';g.textBaseline='middle';g.font='800 14px Seogwan,serif';g.lineJoin='round';
      ['뒷줄','가운데','앞줄'].forEach((name,i)=>{
        const p=Battle.cell(i),y=l.gy(p.y)-108*k;
        g.lineWidth=4;g.strokeStyle='rgba(46,20,20,.85)';g.strokeText(name,p.x,y);g.fillStyle='#ffe9b8';g.fillText(name,p.x,y);
      });
      g.restore();
    }
  }

  /* ── 어둠 쪽 ── */
  let shade=null,shadeKey='',portrait=null;
  function silhouette(key){
    if(key!==shadeKey){
      shadeKey=key;shade=null;portrait=null;
      const src=window.ACTOR_SPRITES?.[key];
      if(src){const img=new Image();img.onload=()=>{if(shadeKey===key)portrait=img;};img.src=src;}
    }
    if(!shade&&portrait){
      const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d');if(!g)return null;
      g.drawImage(portrait,0,0,192,192);
      g.globalCompositeOperation='source-in';
      const ink=g.createLinearGradient(0,0,0,192);ink.addColorStop(0,'rgba(38,12,40,.98)');ink.addColorStop(.62,'rgba(52,18,52,.86)');ink.addColorStop(1,'rgba(70,26,60,0)');
      g.fillStyle=ink;g.fillRect(0,0,192,192);shade=c;
    }
    return shade;
  }
  function lurkers(g,l,t){
    const f=l.f,foot=207-(f.first-f.horizon)/f.s,foe=Battle.info(),still=calm();
    const boss=!!foe?.boss,rnd=dice(S.wave*7919+13),count=Math.min(9,4+Math.floor(S.wave/4));
    if(boss){
      const img=silhouette(CombatSprites.enemyKey(foe)),size=236,sway=still?0:Math.sin(t*.7)*4;
      NightScene.glow(g,476,foot-92,170,'#d8402c',.5+.08*Math.sin(t*1.7),150);
      if(img)g.drawImage(img,476-size/2+sway,foot-size*.86+(still?0:Math.sin(t*.9)*3),size,size);
    }
    for(let i=0;i<count;i++){
      const x=398+rnd()*150,y=foot+2-rnd()*30,s=.95+rnd()*.7,pace=.45+rnd()*.5,wink=Math.sin(t*pace+i*2.3);
      const open=still?1:clamp((.93-wink)*9,0,1);
      if(open<.05)continue;
      NightScene.glow(g,x,y,13*s,boss?'#ff5a3c':'#ffcf4a',.5*open,8*s);
      for(const side of [-1,1])oval(g,x+side*3.5*s,y,2.3*s,1.5*s*open,boss?'#ffb09a':'#fff0a6',side*.32);
    }
  }

  /* ── 모닥불과 약탕기 ── */
  function flame(g,w,h,t,n,fill){
    const a=Math.sin(t*8.3+n)*w*.16,b=Math.sin(t*12.7+n*1.7)*w*.13,top=h*(1+.1*Math.sin(t*10.3+n*2.1));
    g.fillStyle=fill;g.beginPath();g.moveTo(-w/2,0);
    g.bezierCurveTo(-w*.66,-top*.34,-w*.2+a,-top*.46,-w*.16+a,-top*.7);
    g.quadraticCurveTo(-w*.05+a,-top*.84,a+b,-top);
    g.quadraticCurveTo(w*.12+a,-top*.76,w*.22+a,-top*.6);
    g.bezierCurveTo(w*.3,-top*.44,w*.68,-top*.34,w/2,0);
    g.quadraticCurveTo(0,w*.2,-w/2,0);g.fill();
  }
  function fire(g,l,t){
    const k=l.k*1.06,time=calm()?1.3:t,flick=1+.07*Math.sin(time*9.1)+.05*Math.sin(time*15.7);
    g.save();g.translate(FIRE.x,l.gy(FIRE.y));g.scale(k,k);g.lineCap='round';g.lineJoin='round';
    NightScene.glow(g,0,2,150*flick,'#ff8a34',.42,74*flick);
    oval(g,0,5,34,13,'rgba(34,16,14,.55)');
    // Stones round the hearth, the near ones drawn after the flames.
    const stone=(i)=>{const a=i/11*TAU,x=Math.cos(a)*25,y=5+Math.sin(a)*9.5,r=5.2+(i*7%3)*.8;oval(g,x,y+1.5,r+1,r*.74+1,'#1d1212');oval(g,x,y,r,r*.74,i%2?'#7a6a64':'#94817a');oval(g,x+(x<0?1.6:-1.6),y-1,r*.5,r*.26,'rgba(255,196,130,.6)');};
    for(let i=0;i<11;i++)if(Math.sin(i/11*TAU)<.05)stone(i);
    const log=(x1,y1,x2,y2)=>{g.strokeStyle='#1f110b';g.lineWidth=8.5;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.strokeStyle='#6a3d22';g.lineWidth=6;g.stroke();g.strokeStyle='#a8683a';g.lineWidth=1.6;g.stroke();};
    log(-17,8,13,-1);log(17,8,-12,-1);
    flame(g,33,40,time,0,'#d8421c');flame(g,25,33,time,1.9,'#ff8a24');flame(g,17,24,time,3.7,'#ffc845');flame(g,9,14,time,5.2,'#fff2b0');
    log(-9,10,10,9);
    // Tripod, hook and the clay medicine pot with its paper lid.
    const pole=(x,y)=>{g.strokeStyle='#1c110b';g.lineWidth=5;g.beginPath();g.moveTo(x,y);g.lineTo(x*-.06,-74);g.stroke();g.strokeStyle='#8a5c33';g.lineWidth=3;g.stroke();};
    pole(-31,9);pole(31,9);
    g.strokeStyle='#1c110b';g.lineWidth=2;g.beginPath();g.moveTo(0,-72);g.lineTo(0,-55);g.stroke();
    g.beginPath();g.moveTo(-12,-43);g.quadraticCurveTo(0,-64,12,-43);g.stroke();
    g.save();g.translate(0,-32);if(!calm())g.rotate(Math.sin(t*1.3)*.03);
    g.strokeStyle='#1c100a';g.lineWidth=2;
    g.fillStyle='#5d3220';g.beginPath();g.moveTo(14,-4);g.lineTo(27,-9);g.lineTo(28,-4);g.lineTo(15,3);g.closePath();g.fill();g.stroke();
    g.fillStyle='#7c4429';g.beginPath();g.ellipse(0,0,17,13.5,0,0,TAU);g.fill();g.stroke();
    oval(g,0,7.5,12,4.5,'rgba(255,150,60,'+(.62*flick).toFixed(3)+')');oval(g,-6.5,-3,4,5.5,'rgba(255,214,160,.34)',.5);
    g.fillStyle='#f6ead0';g.beginPath();g.moveTo(-14,-8);g.quadraticCurveTo(0,-19,14,-8);g.lineTo(16,-4.5);g.quadraticCurveTo(0,-10.5,-16,-4.5);g.closePath();g.fill();g.stroke();
    g.strokeStyle='#b3341d';g.lineWidth=1.8;g.beginPath();g.moveTo(-14.5,-7);g.quadraticCurveTo(0,-13.5,14.5,-7);g.stroke();
    g.restore();
    for(let i=0;i<11;i++)if(Math.sin(i/11*TAU)>=.05)stone(i);
    if(!thrifty()){
      // Steam off the lid, sparks off the logs.
      for(let i=0;i<4;i++){const p=(time*.26+i*.25)%1,x=Math.sin(time*1.1+i*2.4)*7*p+(i-1.5)*3;g.globalAlpha=.34*Math.sin(Math.PI*p);const s=9+17*p,m=steam();if(m)g.drawImage(m,x-s,-50-46*p-s,s*2,s*2);}
      g.globalAlpha=1;
      for(let i=0;i<9;i++){const p=(time*(.34+i%3*.09)+i*.137)%1;NightScene.glow(g,Math.sin(i*2.7+time*1.9)*(8+20*p)+p*10,-16-96*p,3.4*(1-p*.5),i%3?'#ffb347':'#ff7a35',.95*Math.sin(Math.PI*p));}
    }
    g.restore();
  }
  let puff=null;
  function steam(){
    if(puff)return puff;
    const c=document.createElement('canvas');c.width=c.height=48;const g=c.getContext?.('2d');if(!g?.createRadialGradient)return null;
    const r=g.createRadialGradient(24,24,0,24,24,24);r.addColorStop(0,'rgba(255,244,228,.9)');r.addColorStop(.5,'rgba(255,236,214,.4)');r.addColorStop(1,'rgba(255,236,214,0)');
    g.fillStyle=r;g.fillRect(0,0,48,48);puff=c;return c;
  }

  // A soldier being dragged follows the finger until the finger lifts. Anybody the captain seats walks to the new mat,
  // a newcomer steps out from behind the wall, and a merged soldier flares up.
  let hold=null,men=new Map(),day=null;
  const WALK=.36,FLARE=.85,ease=q=>1-(1-q)*(1-q)*(1-q);
  function track(l,t){
    if(day!==S.day){day=S.day;men=new Map();}
    const fresh=!men.size;
    for(const u of S.units){
      const home=u.slot<9?Battle.cell(u.slot):null,m=men.get(u.uid);
      if(!m){men.set(u.uid,{slot:u.slot,star:u.star,from:fresh?null:{x:150,y:home?.y||254},at:t,flare:fresh?-9:t});continue;}
      if(m.slot!==u.slot){const old=m.slot<9?Battle.cell(m.slot):{x:150,y:home?.y||254};m.from=hold?null:old;m.slot=u.slot;m.at=t;}
      if(m.star!==u.star){m.star=u.star;m.flare=t+.05;m.merged=true;}
    }
  }
  function walking(u,l,t){
    const m=men.get(u?.uid),q=m?.from?(t-m.at)/WALK:1;if(!(q<1)||calm())return null;
    const p=Battle.cell(u.slot),e=ease(Math.max(0,q)),y0=l.gy(m.from.y),y1=l.gy(p.y);
    return {x:m.from.x+(p.x-m.from.x)*e,y:y0+(y1-y0)*e-Math.sin(Math.PI*e)*16*l.k};
  }
  let view=null,now=0;
  const held=slot=>hold&&hold.slot===slot?{x:hold.x,y:hold.y}:view?walking(S.units.find(u=>u.slot===slot),view,now):null;
  function flares(g,l,t){
    for(const u of S.units){
      if(u.slot>8)continue;
      const m=men.get(u.uid),q=(t-(m?.flare??-9))/FLARE,p=Battle.cell(u.slot),y=l.gy(p.y),k=l.k;
      if(q>=0&&q<1){
        const big=m.merged?1.5:1,a=1-q;
        NightScene.glow(g,p.x,y-34*k,90*big*(.5+.5*q),m.merged?'#ffd45e':'#ffe9b0',.85*a,96*big*k);
        g.save();g.globalAlpha=a;g.strokeStyle=m.merged?'#fff0b0':'#ffe2a0';g.lineWidth=3*a+1;
        g.beginPath();g.ellipse(p.x,y+2*k,(16+46*ease(q))*big,(7+17*ease(q))*big*k,0,0,TAU);g.stroke();
        if(m.merged)for(let i=0;i<10;i++){const s=i/10*TAU,r=(14+58*ease(q))*big;NightScene.glow(g,p.x+Math.cos(s)*r,y-36*k+Math.sin(s)*r*.8,7*a+2,'#ffe27a',a);}
        g.restore();
      }else if(m?.merged&&q>=1)m.merged=false;
      // Two of a kind are one short of a merge: say so under their feet.
      if(u.contractEnd||u.star>2||!(Captain.kin(u)>0)||walking(u,l,t))continue;
      g.save();g.textAlign='center';g.textBaseline='middle';g.font='800 12px sans-serif';
      const x=p.x-29,yy=y+7*k;g.fillStyle='#17300f';g.beginPath();g.ellipse(x,yy,15,9.5,0,0,TAU);g.fill();g.fillStyle='#4d8a35';g.beginPath();g.ellipse(x,yy,13.5,8,0,0,TAU);g.fill();
      g.fillStyle='#f1ffe2';g.fillText('2/3',x,yy+.5);g.restore();
    }
  }
  function carry(next){hold=next;}

  function under(g,l,t){view=l;now=t;track(l,t);lurkers(g,l,t);pads(g,l,t);}
  // The hearth stands in front of the line, so its light falls over the soldiers too.
  function over(g,l,t){
    fire(g,l,t);flares(g,l,t);
    if(!thrifty())NightScene.glow(g,FIRE.x-86,l.gy(FIRE.y)-30,150,'#ff8c3c',.17+.03*Math.sin(t*9.1),110);
  }
  return {under,over,held,carry,flame,steam,FIRE};
})();

/* Sprite selection only describes appearance. Combat, saves and seeded rolls never depend on decoding. */
const CombatSprites=(()=>{
  const horns=[
    null,'h01-eohyeol','h02-heoro','h03-punghan','h04-giheo','h05-hyeolheo','h06-dameum',
    'h07-seupche','h08-hwayeol','h09-bulmyeon','h10-hanri','h11-angae-dorong',
    'h12-deungjan-dokkaebi','h13-gyeoptal','h14-maedeup','h15-binseom','h16-munteok',
    'h17-gitbal','h18-wolsik',null,'h20-geomeun-sangyeo','h21-hyeolgoe-daejang',
    'h22-hanbing-goewang','h23-gudam-gwimo','h24-sinsa-goejil-daegwi'
  ];
  const plants={'인삼':'gwiyaksu-insam','당귀':'gwiyaksu-danggwi','황련':'gwiyaksu-hwangryeon'};
  const seals={
    '청풍 서귀':'seo-cheongpung','호벽 서귀':'seo-hobyeok','천랑 서귀':'seo-cheonrang',
    '연월 서귀':'seo-yeonwol','낙성 서귀':'seo-nakseong','금성 서귀':'seo-geumseong'
  };
  let sealsByFormula;
  function enemyKey(enemy){
    if(enemy.campaignFinal)return 'mudang-'+(enemy.phase||1);
    if(enemy.campaignFamily==='귀약수')return plants[enemy.campaignHerb];
    if(enemy.campaignFamily==='시근귀')return 'sigeun-gwi';
    if(enemy.campaignFamily==='융합귀')return 'yunghap-gwi';
    if(enemy.boss)return horns[enemy.horn];
    // Commissions from later books can create a new foe outside the regular wave roster.
    if(seals[enemy.name])return seals[enemy.name];
    // Titles change for vanguards and regional commanders. Their source formula survives in old saves, too.
    if(!sealsByFormula)sealsByFormula=new Map(Battle.foes.filter(f=>seals[f.name]).map(f=>[f.rx,seals[f.name]]));
    return sealsByFormula.get(enemy.rx)||horns[enemy.horn];
  }

  // A deployed formation plus a mixed wave fits in this cache. Evicted art stays in the offline bundle.
  const limit=24,pictures=new Map(),failed=new Set();
  function request(key,source){
    if(pictures.size===limit){
      const oldest=pictures.keys().next().value,image=pictures.get(oldest);
      image.onload=image.onerror=null;
      pictures.delete(oldest);
    }
    const image=new Image();
    pictures.set(key,image);
    image.decoding='async';
    image.onload=()=>{
      image.onload=image.onerror=null;
      if(typeof MobilePlay!=='undefined')MobilePlay.relayout();
    };
    image.onerror=()=>{
      image.onload=image.onerror=null;
      pictures.delete(key);
      failed.add(key);
    };
    image.src=source;
    return image;
  }
  // Phones show the 900-unit field at ~0.42x, so figures get a modest boost there.
  // Some stages squeeze the strip vertically; sprites keep their own proportions instead of stretching.
  let boost=1,top=0,dark=false;
  function frame(cssWidth,night=false){boost=cssWidth>0&&cssWidth<560?1.18:1;dark=night;bake();}
  function aspect(g){
    const m=typeof g.getTransform==='function'?g.getTransform():null;
    if(!m)return 1;
    const sx=Math.hypot(m.a,m.b),sy=Math.hypot(m.c,m.d);
    return sx>0&&sy>0?Math.min(1.8,Math.max(.6,sx/sy)):1;
  }
  // Puppet rigs. Each picture is cut once into an upper body, two legs and (for most soldiers) a weapon
  // arm, so figures can step, lean, thrust and kick back instead of sliding as one flat card.
  // Coordinates are pixels of the 192px source art; boss art is scaled from the same numbers.
  //   hip: the row the upper body turns about. arm: the weapon polygon and the shoulder it pivots on.
  //   tip: where shots, flashes and cuts leave the weapon.
  const RIGS={
    gunner:{hip:118,tip:[175,71],arm:{poly:[[100,62],[178,62],[178,80],[142,96],[118,100],[100,94]],pivot:[100,84]}},
    marksman:{hip:112,tip:[177,64],arm:{poly:[[104,56],[180,56],[180,72],[124,82],[104,80]],pivot:[104,74]}},
    hunter:{hip:114,tip:[173,68],arm:{poly:[[108,60],[176,60],[176,76],[150,90],[120,92],[108,86]],pivot:[110,82]}},
    cannon:{hip:140,tip:[176,130],arm:{poly:[[102,128],[124,118],[180,116],[180,178],[102,178]],pivot:[136,170]}},
    swordsman:{hip:112,tip:[178,54],arm:{poly:[[86,74],[150,58],[182,44],[184,66],[124,92],[94,102],[84,92]],pivot:[92,86]}},
    exorcist:{hip:120,tip:[176,104],arm:{poly:[[92,98],[182,94],[182,122],[106,128],[92,126]],pivot:[96,112]}},
    // The spear slides through the rear hand. Only the part past the shield is lifted out of the body
    // picture; the shaft over the shield stays drawn, so a thrust never leaves a hole in the shield.
    guard:{hip:124,tip:[178,82],arm:{poly:[[52,103],[128,86],[140,75],[182,76],[182,87],[140,93],[128,98],[52,115]],
      cut:[[124,86],[140,75],[182,76],[182,87],[140,93],[124,99]],pivot:[45,110]}},
    healer:{hip:118,tip:[120,88],arm:{poly:[[98,84],[124,52],[176,52],[176,112],[112,120],[98,114]],pivot:[104,110]}},
    pastor:{hip:120,tip:[142,38],arm:{poly:[[118,40],[124,6],[184,6],[184,84],[136,94],[118,86]],pivot:[124,88]}}
  };
  // Shapeless foes (a blood bubble, a slime heap, the ooze mother) wobble as a whole instead of walking.
  const BLOBS=new Set(['h05-hyeolheo','h07-seupche','h23-gudam-gwimo']);
  // Foes face left; their reach (claws, sleeves, weapons) is taken a hand ahead of the feet at chest height.
  const rigOf=key=>RIGS[key]||{hip:123,blob:BLOBS.has(key),tip:[Math.max(12,(window.ACTOR_FOOT_X?.[key]??.5)*192-60),82]};
  // Night light. Every figure was painted under the same flat daylight, so on a dark field friend and foe melted into one grey.
  // Each picture is lit once: ours by the lanterns on the wall behind them, theirs from behind by the fires on the horizon.
  // A dark contour goes under both, so a figure keeps its shape on any ground.
  const lit=new Map();
  const LAMP={ours:{tone:'#ffffff',lift:.16,rim:'#ffe09a',from:[-1,-.55],glow:1},theirs:{tone:'#a3a9c0',lift:.05,rim:'#ff6a3c',from:[1,-.6],glow:1}};
  const ourSide=key=>!!RIGS[key]||key==='missionary';
  function lamplight(key,image){
    if(!dark||typeof CombatFX!=='undefined'&&CombatFX.thrifty())return image;
    if(lit.has(key))return lit.get(key)||image;
    let out=null;
    try{
      const n=image.naturalWidth,k=n/192,to=LAMP[ourSide(key)?'ours':'theirs'];
      const sheet=paint=>{const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');if(!x)throw 0;paint(x);return c;};
      const flat=color=>sheet(x=>{x.drawImage(image,0,0);x.globalCompositeOperation='source-in';x.fillStyle=color;x.fillRect(0,0,n,n);});
      const body=sheet(x=>{
        x.drawImage(image,0,0);
        x.globalCompositeOperation='multiply';x.fillStyle=to.tone;x.fillRect(0,0,n,n);
        if(to.lift){x.globalCompositeOperation='soft-light';x.globalAlpha=to.lift*2;x.fillStyle='#fff0cf';x.fillRect(0,0,n,n);x.globalAlpha=1;}
        x.globalCompositeOperation='destination-in';x.drawImage(image,0,0);
      });
      // The rim is what is left of the silhouette after the same silhouette, moved away from the light, is taken out of it.
      // It fades across the figure: hair and torn cloth on the far side would otherwise light up strand by strand.
      const rim=w=>sheet(x=>{
        x.drawImage(flat(to.rim),0,0);x.globalCompositeOperation='destination-out';x.drawImage(image,-to.from[0]*w*k,-to.from[1]*w*k);
        const side=x.createLinearGradient(to.from[0]<0?0:n,n*.1,to.from[0]<0?n*.8:n*.2,n*.5);side.addColorStop(0,'rgba(0,0,0,0)');side.addColorStop(.35,'rgba(0,0,0,.25)');side.addColorStop(1,'rgba(0,0,0,.96)');
        x.fillStyle=side;x.fillRect(0,0,n,n);
      });
      out=sheet(x=>{
        const ink=flat('#070b0d'),r=2.1*k;
        for(let i=0;i<8;i++)x.drawImage(ink,Math.cos(i*Math.PI/4)*r,Math.sin(i*Math.PI/4)*r);
        x.drawImage(body,0,0);
        x.globalAlpha=.36*to.glow;x.drawImage(rim(6),0,0);
        x.globalAlpha=to.glow;x.drawImage(rim(2.6),0,0);
      });
    }catch{out=null;}
    lit.set(key,out);
    return out||image;
  }
  // Hair, sashes, plumes and torn hems hang behind the figure and move on their own. Each picture gets a loop of drawings in
  // which only those parts wave: nothing near the spine, the face, the weapon or the soles is moved.
  const BEATS=12,LIMP={'h20-geomeun-sangyeo':.45,cannon:.7,'h07-seupche':1,'h05-hyeolheo':1,'h23-gudam-gwimo':1};
  const still=typeof window!=='undefined'&&window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
  const ease01=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
  // How far a point of the 1x1 picture is pushed at one beat of the loop, in the same units.
  function drift(rig,ours,fx,x,y,beat){
    const p=beat/BEATS*Math.PI*2;
    if(rig.blob){
      // Jelly: the crown trails the base, and the sides breathe in and out.
      const up=ease01((.9-y)/.75);return [.022*up*Math.sin(p-y*3.2)+.02*up*(x-fx)*Math.sin(p),.014*up*Math.cos(p-y*2)];
    }
    const behind=(ours?fx-x:x-fx),w=ease01((behind-.09)/.34)*(1-ease01((y-(ours?.72:.8))/.14));
    if(!w)return [0,0];
    const turn=p-behind*(ours?9:11)-y*2.4;
    return [.012*w*Math.cos(turn),(ours?.026:.034)*w*Math.sin(turn)];
  }
  const parts=new Map(),queue=[];
  function cut(key,image){
    const id=lit.get(key)===image?key+'*':key;
    if(parts.has(id))return parts.get(id);
    let out=null;
    try{
      if(typeof document!=='undefined'&&document.createElement){
        const n=image.naturalWidth||image.width,k=n/192,rig=rigOf(key),fx=(window.ACTOR_FOOT_X?.[key]??.5)*n,hip=rig.hip*k,pad=6*k;
        const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);const x=c.getContext('2d');if(!x)throw 0;return [c,x];};
        const poly=(x,pts)=>{x.beginPath();x.moveTo(pts[0][0]*k,pts[0][1]*k);for(const q of pts.slice(1))x.lineTo(q[0]*k,q[1]*k);x.closePath();};
        // One sheet per figure. A cell holds the upper body, its weapon arm lifted out, and under it the two legs.
        const high=Math.ceil(hip+pad),low=Math.ceil(n-hip+pad),cell=high+low;
        out={n,k,fx,hip,rig,pad,high,low,cell,beats:1,left:Math.min(n,Math.ceil(fx+3*k)),right:Math.max(0,Math.floor(fx-3*k))};
        out.lay=(x,i,picture)=>{
          const cx=i%4*n,cy=Math.floor(i/4)*cell;
          x.save();x.beginPath();x.rect(cx,cy,n,high);x.clip();x.translate(cx,cy);x.drawImage(picture,0,0);
          if(rig.arm){x.globalCompositeOperation='destination-out';poly(x,rig.arm.cut||rig.arm.poly);x.fill();}
          x.restore();x.save();x.beginPath();x.rect(cx,cy+high,n,low);x.clip();x.drawImage(picture,cx,cy+high-(n-low));x.restore();
        };
        [out.c,out.x]=sheet(n,cell);out.lay(out.x,0,image);
        if(rig.arm){
          const xs=rig.arm.poly.map(q=>q[0]*k),ys=rig.arm.poly.map(q=>q[1]*k),x0=Math.floor(Math.min(...xs)),y0=Math.floor(Math.min(...ys));
          const [c,x]=sheet(Math.max(...xs)-x0,Math.max(...ys)-y0);x.translate(-x0,-y0);poly(x,rig.arm.poly);x.clip();x.drawImage(image,0,0);out.arm={c,x:x0,y:y0};
        }
        if(!still?.matches)queue.push({id,key,image,out,at:0});
      }
    }catch{out=null;}
    if(parts.size>=28)parts.delete(parts.keys().next().value);
    parts.set(id,out);
    return out;
  }
  // One drawing of one loop per frame, so a new kind of foe never costs a stutter. Until its loop is whole a figure stands still.
  function bake(){
    const job=queue[0];if(!job)return;
    const {out,key,image}=job,n=out.n;
    if(parts.get(job.id)!==out){queue.shift();return;}
    try{
      const ours=ourSide(key),fx=out.fx/n,loose=LIMP[key]??1;
      if(!job.src){
        const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(image,0,0);
        job.src=x.getImageData(0,0,n,n).data;job.to=x;job.put=x.createImageData(n,n);
        job.big=document.createElement('canvas');job.big.width=n*4;job.big.height=out.cell*Math.ceil(BEATS/4);job.bx=job.big.getContext('2d');
        const pole=out.rig.arm?.poly;
        // The weapon arm is cut from the still picture, so the cloth keeps clear of the place it is cut from.
        job.guard=pole?[Math.min(...pole.map(q=>q[0]))/192,Math.min(...pole.map(q=>q[1]))/192,Math.max(...pole.map(q=>q[1]))/192]:null;
      }
      const s=job.src,d=job.put.data,step=4;
      // The push is worked out on a coarse net and read in between; the picture itself is sampled per pixel.
      const m=Math.ceil(n/step)+2,net=new Float32Array(m*m*2);
      for(let j=0;j<m;j++)for(let i=0;i<m;i++){
        const x=i*step/n,y=j*step/n,hold=job.guard&&y>job.guard[1]-.03&&y<job.guard[2]+.03?ease01((job.guard[0]-x)/.1):1,v=drift(out.rig,ours,fx,x,y,job.at);
        net[(j*m+i)*2]=v[0]*loose*hold*n;net[(j*m+i)*2+1]=v[1]*loose*hold*n;
      }
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const o=(y*n+x)*4,gi=x/step,gj=y/step,i=gi|0,j=gj|0,a=gi-i,b=gj-j,q=(j*m+i)*2,r=q+m*2;
        const dx=(net[q]*(1-a)+net[q+2]*a)*(1-b)+(net[r]*(1-a)+net[r+2]*a)*b,dy=(net[q+1]*(1-a)+net[q+3]*a)*(1-b)+(net[r+1]*(1-a)+net[r+3]*a)*b;
        if(dx===0&&dy===0){d[o]=s[o];d[o+1]=s[o+1];d[o+2]=s[o+2];d[o+3]=s[o+3];continue;}
        const u=x-dx,v=y-dy,ui=Math.floor(u),vi=Math.floor(v),uf=u-ui,vf=v-vi;
        let cr=0,cg=0,cb=0,ca=0;
        for(let c=0;c<4;c++){
          const px=ui+(c&1),py=vi+(c>>1);if(px<0||py<0||px>=n||py>=n)continue;
          const w=(c&1?uf:1-uf)*(c>>1?vf:1-vf),z=(py*n+px)*4,al=s[z+3]*w;
          cr+=s[z]*al;cg+=s[z+1]*al;cb+=s[z+2]*al;ca+=al;
        }
        if(ca>0){d[o]=cr/ca;d[o+1]=cg/ca;d[o+2]=cb/ca;}d[o+3]=ca;
      }
      job.to.putImageData(job.put,0,0);out.lay(job.bx,job.at,job.to.canvas);
      if(++job.at>=BEATS){out.c=job.big;out.beats=BEATS;queue.shift();}
    }catch{queue.shift();}
  }
  // 2D affine helpers for following a point (the muzzle) through the pose.
  const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
  const turn=(r,x,y)=>{const c=Math.cos(r),s=Math.sin(r);return [c,s,-s,c,x-c*x+s*y,y-s*x-c*y];};
  const move=(x,y)=>[1,0,0,1,x,y];
  const apply=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
  const put=(g,m,part)=>{g.save();g.transform(m[0],m[1],m[2],m[3],m[4],m[5]);g.drawImage(part.c,part.x,part.y);g.restore();};
  const patch=(g,m,c,sx,sy,w,h,x,y)=>{g.save();g.transform(m[0],m[1],m[2],m[3],m[4],m[5]);g.drawImage(c,sx,sy,w,h,x,y,w,h);g.restore();};
  let tip=null;
  // pose: {step (walk phase, growing as the figure advances), move 0..1, lean (radians, + leans forward), shift [x,y] upper body,
  //        reach (arm turn), thrust (arm push along its own axis), breath, face (+1 right, -1 left),
  //        drag (how far the head and hat trail the hips), wave (place in the loop of moving cloth, 1 = once round)}
  function draw(g,key,size,tilt=0,pose=null){
    const source=window.ACTOR_SPRITES?.[key];tip=null;
    if(!source||failed.has(key)||typeof Image==='undefined')return false;
    let image=pictures.get(key);
    if(image){
      pictures.delete(key);
      pictures.set(key,image);
    }else image=request(key,source);
    if(!image.complete||!image.naturalWidth)return false;
    image=lamplight(key,image);
    const ratio=aspect(g),side=size*boost,reshape=tilt||ratio!==1;
    if(reshape){g.save();if(ratio!==1)g.scale(1,ratio);if(tilt)g.rotate(tilt);}
    const footX=window.ACTOR_FOOT_X?.[key]??.5;
    // Power-saving graphics keep one flat picture per figure; the weapon tip is still reported.
    const thrifty=typeof CombatFX!=='undefined'&&CombatFX.thrifty();
    // The great foes have bodies of their own (boss-acts.js), once their sheet has arrived. Slow phones get every movement too,
    // with the cloth in one piece and nothing hanging in the air behind a blow.
    const own=pose?.act&&BossActs.draw(g,key,side,thrifty?{...pose.act,plain:true}:pose.act);
    if(own)tip=own.tip&&[own.tip[0],own.tip[1]*ratio];
    else{
    const rig=pose&&!thrifty&&cut(key,image);
    if(!rig){
      g.drawImage(image,-side*footX,-side*(960/1024),side,side);
      const t0=pose&&rigOf(key).tip;
      if(t0&&!tilt)tip=[-side*footX+t0[0]/192*side,(-side*(960/1024)+t0[1]/192*side)*ratio];
    }
    else{
      const k=rig.k,face=pose.face||1,s=side/rig.n,hx=rig.fx,hy=rig.hip;
      const base=[s,0,0,s,-side*footX,-side*(960/1024)];
      g.save();g.transform(...base);
      const m=pose.move||0,ph=pose.step||0;
      const beat=rig.beats>1?Math.floor((((pose.wave??performance.now()/1250)%1)+1)%1*rig.beats)%rig.beats:0;
      const cx=beat%4*rig.n,cy=Math.floor(beat/4)*rig.cell,ly=cy+rig.high;
      if(rig.rig.blob){const q=.05*m*Math.abs(Math.cos(ph));patch(g,[1,0,0,1-q,0,hy*q],rig.c,cx,ly,rig.n,rig.low,0,rig.n-rig.low);}
      else{
        // Legs swing about the hip in turn; the leg in the air lifts a little.
        // stance 0..1: a fighting lunge, front foot forward and back leg pushed out.
        const a=Math.sin(ph)*.25*m,lift=6*k*m,st=pose.stance||0;
        const leg=(rear,mat)=>{if(rear===face>0)patch(g,mat,rig.c,cx,ly,rig.left,rig.low,0,rig.n-rig.low);else patch(g,mat,rig.c,cx+rig.right,ly,rig.n-rig.right,rig.low,rig.right,rig.n-rig.low);};
        // The foot leaves the ground while its leg is on the way forward.
        leg(true,mul(move(0,-Math.max(0,Math.cos(ph))*lift),turn((-a+.2*st)*face,hx,hy)));
        leg(false,mul(move(0,-Math.max(0,-Math.cos(ph))*lift),turn((a-.26*st)*face,hx,hy)));
      }
      const br=pose.breath||0,sh=pose.shift||[0,0];
      let up=mul(move(sh[0]*k,sh[1]*k),turn((pose.lean||0)*face,hx,hy));
      up=mul(up,[1,0,0,1+br,0,-br*hy]);
      // Top-heavy hats and hair come along a moment late.
      if(pose.drag)up=mul(up,[1,0,pose.drag*face,1,-pose.drag*face*hy,0]);
      patch(g,up,rig.c,cx,cy,rig.n,rig.high,0,0);
      let tipAt=rig.rig.tip?[rig.rig.tip[0]*k,rig.rig.tip[1]*k]:null,tipM=up;
      if(rig.arm){
        const pv=rig.rig.arm.pivot,px=pv[0]*k,py=pv[1]*k,tp=rig.rig.tip||pv;
        const dx=tp[0]-pv[0],dy=tp[1]-pv[1],d=Math.hypot(dx,dy)||1,push=(pose.thrust||0)*k;
        const arm=mul(up,mul(move(dx/d*push,dy/d*push),turn((pose.reach||0)*face,px,py)));
        put(g,arm,rig.arm);tipM=arm;
      }
      if(tipAt){const q=apply(mul(base,tipM),tipAt[0],tipAt[1]);tip=[q[0],q[1]*ratio];}
      g.restore();
    }
    }
    if(reshape)g.restore();
    top=side*(960/1024)*ratio;
    return true;
  }
  // Where the last posed figure's weapon tip ended up, in the coordinates the figure was drawn in.
  function weaponTip(){return tip;}
  return {enemyKey,draw,frame,weaponTip,rigs:RIGS,get top(){return top;}};
})();

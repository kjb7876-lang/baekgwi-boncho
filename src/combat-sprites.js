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
  let boost=1,top=0;
  function frame(cssWidth){boost=cssWidth>0&&cssWidth<560?1.18:1;}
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
  const parts=new Map();
  function cut(key,image){
    if(parts.has(key))return parts.get(key);
    let out=null;
    try{
      if(typeof document!=='undefined'&&document.createElement){
        const n=image.naturalWidth,k=n/192,rig=rigOf(key),fx=(window.ACTOR_FOOT_X?.[key]??.5)*n,hip=rig.hip*k;
        // Each part is stored cropped to its own box, so drawing four parts costs about one whole picture.
        const box=(x0,y0,x1,y1,paint)=>{
          x0=Math.max(0,Math.floor(x0));y0=Math.max(0,Math.floor(y0));x1=Math.min(n,Math.ceil(x1));y1=Math.min(n,Math.ceil(y1));
          const c=document.createElement('canvas');c.width=Math.max(1,x1-x0);c.height=Math.max(1,y1-y0);
          const x=c.getContext('2d');if(!x)throw 0;x.translate(-x0,-y0);paint(x);return {c,x:x0,y:y0};
        };
        const layer=(x0,y0,x1,y1,clip)=>box(x0,y0,x1,y1,x=>{x.save();x.beginPath();clip(x);x.clip();x.drawImage(image,0,0);x.restore();});
        const poly=(x,pts)=>{x.moveTo(pts[0][0]*k,pts[0][1]*k);for(const q of pts.slice(1))x.lineTo(q[0]*k,q[1]*k);x.closePath();};
        const pad=6*k;
        out={n,k,fx,hip,rig};
        // Upper body: everything above the hip band, with the weapon arm (if any) cut out of it.
        out.upper=box(0,0,n,hip+pad,u=>{
          u.drawImage(image,0,0);
          if(rig.arm){u.globalCompositeOperation='destination-out';u.beginPath();poly(u,rig.arm.cut||rig.arm.poly);u.fill();}
        });
        if(rig.arm){
          const xs=rig.arm.poly.map(q=>q[0]*k),ys=rig.arm.poly.map(q=>q[1]*k);
          out.arm=layer(Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys),x=>poly(x,rig.arm.poly));
        }
        if(rig.blob)out.lower=layer(0,hip-pad,n,n,x=>x.rect(0,hip-pad,n,n));
        else{out.left=layer(0,hip-pad,fx+3*k,n,x=>x.rect(0,hip-pad,fx+3*k,n));out.right=layer(fx-3*k,hip-pad,n,n,x=>x.rect(fx-3*k,hip-pad,n,n));}
      }
    }catch{out=null;}
    parts.set(key,out);
    return out;
  }
  // 2D affine helpers for following a point (the muzzle) through the pose.
  const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
  const turn=(r,x,y)=>{const c=Math.cos(r),s=Math.sin(r);return [c,s,-s,c,x-c*x+s*y,y-s*x-c*y];};
  const move=(x,y)=>[1,0,0,1,x,y];
  const apply=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
  const put=(g,m,part)=>{g.save();g.transform(m[0],m[1],m[2],m[3],m[4],m[5]);g.drawImage(part.c,part.x,part.y);g.restore();};
  let tip=null;
  // pose: {step (walk phase), move 0..1, lean (radians, + leans forward), shift [x,y] upper body,
  //        reach (arm turn), thrust (arm push along its own axis), breath, face (+1 right, -1 left)}
  function draw(g,key,size,tilt=0,pose=null){
    const source=window.ACTOR_SPRITES?.[key];tip=null;
    if(!source||failed.has(key)||typeof Image==='undefined')return false;
    let image=pictures.get(key);
    if(image){
      pictures.delete(key);
      pictures.set(key,image);
    }else image=request(key,source);
    if(!image.complete||!image.naturalWidth)return false;
    const ratio=aspect(g),side=size*boost,reshape=tilt||ratio!==1;
    if(reshape){g.save();if(ratio!==1)g.scale(1,ratio);if(tilt)g.rotate(tilt);}
    const footX=window.ACTOR_FOOT_X?.[key]??.5;
    // Power-saving graphics keep one flat picture per figure; the weapon tip is still reported.
    const thrifty=typeof CombatFX!=='undefined'&&CombatFX.thrifty();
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
      if(rig.lower)put(g,mul(move(0,0),[1,0,0,1-.05*m*Math.abs(Math.cos(ph)),0,hy*.05*m*Math.abs(Math.cos(ph))]),rig.lower);
      else{
        // Legs swing about the hip in turn; the leg in the air lifts a little.
        // stance 0..1: a fighting lunge, front foot forward and back leg pushed out.
        const a=Math.sin(ph)*.2*m,lift=6*k*m,st=pose.stance||0;
        const back=face>0?rig.left:rig.right,front=face>0?rig.right:rig.left;
        put(g,mul(move(0,-Math.max(0,-Math.sin(ph))*lift),turn((-a+.2*st)*face,hx,hy)),back);
        put(g,mul(move(0,-Math.max(0,Math.sin(ph))*lift),turn((a-.26*st)*face,hx,hy)),front);
      }
      const br=pose.breath||0,sh=pose.shift||[0,0];
      let up=mul(move(sh[0]*k,sh[1]*k),turn((pose.lean||0)*face,hx,hy));
      up=mul(up,[1,0,0,1+br,0,-br*hy]);
      put(g,up,rig.upper);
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
    if(reshape)g.restore();
    top=side*(960/1024)*ratio;
    return true;
  }
  // Where the last posed figure's weapon tip ended up, in the coordinates the figure was drawn in.
  function weaponTip(){return tip;}
  return {enemyKey,draw,frame,weaponTip,rigs:RIGS,get top(){return top;}};
})();

/* The great foes' bodies in motion. Every one is cut into jointed parts (scripts/boss_puppets.py), and each of its skills has
   movements of its own: how it gathers itself, how it strikes and how it comes back. Render only: nothing here is saved,
   read by the rules or drawn from the seeded rolls. Until a sheet has arrived the battle shows the still picture. */
const BossActs=(()=>{
  'use strict';
  const DATA=@@puppets(src/data/puppets.json)@@;
  const N=1024,FOOT=960,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),soft=v=>v*v*(3-2*v),out=v=>1-(1-v)*(1-v)*(1-v);
  const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
  const at=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
  // Turn and stretch about a point, then carry it.
  const joint=(x,y,p)=>{const c=Math.cos(p[0]),s=Math.sin(p[0]),a=p[3],b=p[4];return [c*a,s*a,-s*b,c*b,x+p[1]-c*a*x+s*b*y,y+p[2]-s*a*x-c*b*y];};
  const REST=[0,0,0,1,1,1],NONE=[0,0,0,1,1,0];

  /* A pose names only the parts that leave their rest: [turn, x, y, width, height, shown]. A foe faces left, so a turn
     below zero throws a hanging arm back and up. A skill has a w line (0..1 through its warning) and an h line (seconds since
     it came down). The key at w 1 is the moment before the blow lands and h 0 the moment it does. */
  const ACTS=@@json(src/data/boss-acts.json)@@;
  // The lesser ranks share one book, written for the kind of art and not for the body: arm is whatever it strikes with, crown
  // what it carries on top, spit what comes out of its mouth. How far each of them goes is in its own joints (gain, give).
  const KINDS=@@json(src/data/foe-acts.json)@@;

  const named=(b,k)=>typeof b[k]==='string'?b[b[k]]:b[k],book=key=>named(ACTS,key)||KINDS;
  const sheets=new Map(),memory=new WeakMap();
  function sheet(key){
    const d=DATA[key];if(!d||typeof Image==='undefined')return null;
    let s=sheets.get(key);
    if(!s){s={ok:false};sheets.set(key,s);const im=new Image();im.decoding='async';im.onload=()=>{s.ok=true;};im.onerror=()=>{};im.src=d.src;s.im=im;}
    return s.ok?s:null;
  }
  const ready=key=>!!sheet(key);
  const full=(p,prop)=>{const d=prop?NONE:REST,v=p||d;return [v[0]||0,v[1]||0,v[2]||0,v[3]??1,v[4]??v[3]??1,v[5]??(p?1:d[5])];};
  function between(d,a,b,k){
    const o={};
    for(const n of new Set([...Object.keys(a),...Object.keys(b)])){
      const prop=!!d.bones[n]?.prop;let x=full(a[n],prop),y=full(b[n],prop);
      // A piece that was not there grows out of the place it belongs to; one that goes fades where it is.
      if(prop&&!a[n])x=[y[0],y[1],y[2],y[3]*.3,y[4]*.2,0];else if(prop&&!b[n])y=[x[0],x[1],x[2],x[3],x[4],0];
      o[n]=x.map((v,i)=>v+(y[i]-v)*k);
    }
    return o;
  }
  // One line of keys: [when, pose, how it is reached ('snap' for a blow, else eased)].
  function along(d,line,v){
    if(!line||!line.length)return {};
    if(v<=line[0][0])return line[0][1];
    for(let i=1;i<line.length;i++)if(v<=line[i][0]){
      const [t0,a]=line[i-1],[t1,b,how]=line[i],k=(v-t0)/Math.max(1e-6,t1-t0);return between(d,a,b,how==='snap'?out(k):how==='fall'?k*k:soft(k));
    }
    return line[line.length-1][1];
  }
  const add=(d,o,p,k)=>{for(const n of Object.keys(p||{})){const f=full(p[n],!!d.bones[n]?.prop),w=o[n]?full(o[n],!!d.bones[n]?.prop):full(null,!!d.bones[n]?.prop),r=d.bones[n]?.prop?NONE:REST;o[n]=w.map((v,i)=>v+(f[i]-r[i])*k);}return o;};

  /* act: {state:'idle'|'wind'|'hit'|'open'|'turn'|'fall', move, q, t, step, walk, jab, draw, jolt, calm, bare, plain} */
  function figure(key,act){
    const d=DATA[key],A=book(key),m=named(A,act.move)||A.slam||{};
    let p={};
    if(act.state==='wind')p=along(d,m.w,act.q);
    else if(act.state==='hit')p=along(d,m.h,act.q);
    else if(act.state==='open')p=along(d,A.open,act.q);
    else if(act.state==='turn')p=along(d,A.turn,act.q);
    else if(act.state==='fall')p=along(d,A.fall||A.open,act.q);
    p={...p};
    if(act.draw)add(d,p,A.jab?.[0],act.draw);
    if(act.jab)add(d,p,A.jab?.[1],act.jab);
    return p;
  }
  // Two poses in a row never cut: the last drawn pose runs into the next one.
  function follow(id,key,act,t){
    const d=DATA[key],now=figure(key,act),tag=act.state+(act.move||'');if(!id)return now;
    let m=memory.get(id);if(!m||m.key!==key){m={key,tag,last:now,from:null,at:t};memory.set(id,m);}
    if(m.tag!==tag){m.from=act.state==='hit'?null:m.last;m.at=t;m.tag=tag;}
    let p=now;
    if(m.from){const k=(t-m.at)/(act.state==='open'?.2:.32);if(k>=1||k<0)m.from=null;else p=between(d,m.from,now,soft(k));}
    m.last=p;return p;
  }
  const WHOLE=384;
  function whole(s,key){
    if(s.whole!==undefined)return s.whole;
    const c=typeof document==='undefined'?null:document.createElement('canvas'),g=c?.getContext?.('2d');s.whole=null;if(!g)return null;
    c.width=c.height=WHOLE;g.translate(WHOLE*(window.ACTOR_FOOT_X?.[key]??.5),WHOLE*FOOT/N);paint(g,s,key,WHOLE,{state:'idle',calm:true,plain:true},{});
    return s.whole=c;
  }
  /* A blow is quicker than the eye: for its first moment the way it came hangs in the air behind it. */
  const SMEAR=.24;
  function draw(g,key,side,act){
    const s=sheet(key);if(!s)return false;
    // On a slow phone it stands between its movements as one picture, put together once from the same parts.
    if(act.plain&&act.state==='idle'&&!(act.jab>.01)&&!(act.draw>.01)){
      const m=memory.get(act.id);
      if(!m||m.tag==='idle'&&!m.from){const im=whole(s,key),x=window.ACTOR_FOOT_X?.[key]??.5;if(im){g.drawImage(im,-side*x,-side*FOOT/N,side,side);return {tip:null};}}
    }
    const p=follow(act.id,key,act,act.t||0);
    if(act.state==='hit'&&act.q<SMEAR&&!act.calm&&!act.bare&&!act.plain){
      const d=DATA[key],from=figure(key,{...act,state:'wind',q:.97}),a=g.globalAlpha,f=1-act.q/SMEAR;
      for(const [k,v] of [[.42,.2],[.74,.34]]){g.globalAlpha=a*v*f;paint(g,s,key,side,act,between(d,from,p,k));}
      g.globalAlpha=a;
    }
    return paint(g,s,key,side,act,p);
  }
  function paint(g,s,key,side,act,p){
    const d=DATA[key],t=act.t||0,bones=d.bones,u=side/N,footX=window.ACTOR_FOOT_X?.[key]??.5,world={},still=act.calm?0:1;
    const pose=n=>{
      const b=bones[n]||{},q=full(p[n],!!b.prop);
      if(b.gain)q[0]*=q[0]<0&&b.back!==undefined?b.back:b.gain;
      if(b.give){q[3]=1+(q[3]-1)*b.give;q[4]=1+(q[4]-1)*b.give;}
      return q;
    },base=[u,0,0,u,-side*footX,-side*FOOT/N];
    const root=mul(base,joint(N*footX,FOOT,pose('root'))),walk=act.walk||0,step=act.step||0,breath=Math.sin(t*2.1)*still;
    const tremble=(act.tremble||0)*still;
    const solve=n=>{
      if(world[n])return world[n];
      const b=bones[n],q=pose(n);
      if(b.leg){
        // A leg is stretched between the hip it hangs from and the foot it stands on.
        const [hx,hy,fx,fy]=b.leg,h=at(solve('body'),hx,hy),ph=step+(b.rear?Math.PI:0),f=at(root,fx+q[1]-Math.cos(ph)*46*walk,fy+q[2]-Math.max(0,Math.sin(ph))*34*walk);
        const ax=fx-hx,ay=fy-hy,bx=f[0]-h[0],by=f[1]-h[1],la=Math.hypot(ax,ay),lb=Math.hypot(bx,by)/u,r=Math.atan2(by,bx)-Math.atan2(ay,ax),c=Math.cos(r)*u,z=Math.sin(r)*u,k=lb/la;
        // Stretch runs along the leg, its width stays.
        const ex=ax/la,ey=ay/la,m0=1+(k-1)*ex*ex,m1=(k-1)*ex*ey,m3=1+(k-1)*ey*ey,rot=[c,z,-z,c,0,0],st=[m0,m1,m1,m3,0,0],mm=mul(rot,st),o=at(mm,hx,hy);
        return world[n]=[mm[0],mm[1],mm[2],mm[3],h[0]-o[0],h[1]-o[1]];
      }
      const turn=q.slice();
      if(n==='body'){turn[4]*=1+.012*breath;turn[2]-=Math.abs(Math.cos(step))*10*walk;turn[0]+=.03*walk*Math.sin(step*2)-.05*walk+.05*(act.jolt||0);turn[1]+=Math.sin(t*57)*5*tremble;turn[2]+=Math.sin(t*71)*3*tremble;}
      else if(b.idle){turn[0]+=b.idle*Math.sin(t*2.1-(b.late||.6))*still+(b.swing||0)*Math.sin(step+(b.rear?Math.PI:0))*walk;}
      if(b.shake)turn[0]+=b.shake*Math.sin(t*41+(b.late||0)*3)*tremble;
      if(b.float){turn[2]+=b.float*Math.sin(t*(b.pace||1.7)+(b.late||0))*still;turn[1]+=b.float*.5*Math.cos(t*(b.pace||1.7)*.7+(b.late||0))*still;}
      return world[n]=mul(b.on==='root'?root:solve(b.on||'body'),joint(b.at[0],b.at[1],turn));
    };
    const alpha=g.globalAlpha;
    for(const n of d.order){
      const b=bones[n]||{at:[N/2,700]},a=d.parts[b.art||n],q=pose(n);if(!a||q[5]<=.01||b.prop&&act.bare)continue;
      const m=solve(n),[sx,sy,w,h,x,y]=a,k=1/d.scale,px=b.prop?b.at[0]:0,py=b.prop?b.at[1]:0;
      g.save();g.transform(m[0],m[1],m[2],m[3],m[4],m[5]);g.globalAlpha=alpha*Math.min(1,q[5]);
      if(b.wave&&still&&!act.plain){
        // Cloth and hair: drawn in slices that ripple away from where they are tied.
        // With a fourth number only what lies behind that line moves; the rest is drawn in one piece.
        const [axis,amp,pace=3.2,from]=b.wave,wide=axis==='x',still0=from===undefined?0:clamp((from-(wide?x:y))/k,0,wide?w:h),len=(wide?w:h)-still0,slices=Math.ceil(len/(from===undefined?13:16)),tie=from===undefined?wide?b.at[0]:b.at[1]:from;
        if(still0>0){if(wide)g.drawImage(s.im,sx,sy,still0,h,x+px,y+py,still0*k,h*k);else g.drawImage(s.im,sx,sy,w,still0,x+px,y+py,w*k,still0*k);}
        for(let i=0;i<slices;i++){
          const o=still0+i*len/slices,bit=Math.min(still0+len-o,len/slices+.8),mid=(o+bit/2)*k+(wide?x:y)-tie,r=clamp(Math.abs(mid)/260,0,1.4),off=amp*Math.sin(t*pace-Math.abs(mid)*.011)*r*r;
          if(wide)g.drawImage(s.im,sx+o,sy,bit,h,x+px+o*k,y+py+off,bit*k,h*k);else g.drawImage(s.im,sx,sy+o,w,bit,x+px+off,y+py+o*k,w*k,bit*k);
        }
      }else g.drawImage(s.im,sx,sy,w,h,x+px,y+py,w*k,h*k);
      g.restore();
    }
    g.globalAlpha=alpha;
    const tip=d.tip&&at(solve(d.tip[0]),d.tip[1],d.tip[2]);
    return {tip};
  }
  // A fallen one goes through its last movement on the time its body has left.
  const fallen=(e,q)=>({act:{state:'fall',q,t:q*3,id:null}});
  return {draw,ready,fallen,has:key=>!!DATA[key],get sheets(){return Object.values(DATA).map(d=>d.src);},data:DATA,acts:ACTS,kinds:KINDS};
})();

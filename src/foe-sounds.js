/* What the great foes sound like. Every art is made of a matter (ice, fire, roots, chains...) that is heard twice: gathering
   while the blow is drawn up, and striking when it falls. src/audio.js calls 'windup' and 'slam' with the name of the art:
   a kind from src/arts.js, or "foe:move" for the stage bosses of src/duel.js. Nothing here touches the rules. */
Sound.extend(({hit,bass,duck,bell,clang,gong,drone,hiss,DARK,was})=>{
  // g swells out of nothing and is at its loudest at `end`.
  const swell=(o,g,end,gain,len=1.5,rate=1)=>hit(o,g,end,{back:1,gain,len,rate,must:1});
  const at=(list,t,fn)=>list.forEach((d,i)=>fn(t+d,i));
  // omen(o, t, L): gathering for L seconds. land(o, t, w): the strike, w from about .6 to 1.2.
  const M={
    ice:{omen(o,t,L){at([.08,.4,.62,.78,.88].map(k=>k*L),t,(s,i)=>hit(o,'rime',s,{gain:.3+.07*i,rate:.75+.1*i}));swell(o,'frost',t+L,.5);},
      land(o,t,w){hit(o,'frost',t,{gain:.95*w,must:1});hit(o,'rime',t+.03,{gain:.6*w,rate:.8,must:1});at([.28,.5,.8],t,(s,i)=>hit(o,'rime',s,{gain:(.36-.08*i)*w,rate:1.1+.15*i}));}},
    fire:{omen(o,t,L){hit(o,'flare',t,{gain:.5,rate:.8});at([.35,.6,.8].map(k=>k*L),t,(s,i)=>{hit(o,'flare',s,{gain:.3+.08*i,rate:.9+.1*i});hit(o,'pop',s+.1,{gain:.3});});swell(o,'flame',t+L,.55,1.6);},
      land(o,t,w){hit(o,'flame',t,{gain:1*w,must:1});hit(o,'flare',t,{gain:.6*w,rate:.8,must:1});hit(o,'flame',t+.34,{gain:.45*w,rate:1.2});}},
    mire:{omen(o,t,L){at([.05,.25,.43,.58,.72,.84].map(k=>k*L),t,(s,i)=>{hit(o,'mire',s,{gain:.34+.05*i,rate:.66});hit(o,'bubble',s+.12,{gain:.3,rate:.6,loose:.2});});swell(o,'surge',t+L,.5);},
      land(o,t,w){hit(o,'surge',t,{gain:.9*w,rate:.84,must:1});at([0,.16,.37],t,(s,i)=>hit(o,'mire',s,{gain:(.8-.2*i)*w,rate:.72,must:1}));hit(o,'bubble',t+.6,{gain:.4*w,rate:.6});}},
    blood:{omen(o,t,L){for(let s=.05,gap=.86;s<L-.1;s+=gap,gap=Math.max(.3,gap*.84)){bass(o,t+s,.34,74,42,.16);bass(o,t+s+.15,.22,66,40,.14);}hit(o,'gore',t+L*.5,{gain:.3,rate:.6});swell(o,'surge',t+L,.5,1.3,.8);},
      land(o,t,w){hit(o,'surge',t,{gain:.7*w,rate:.72,must:1});at([0,.07,.2],t,(s,i)=>hit(o,'gore',s,{gain:(.9-.2*i)*w,rate:.72,must:1}));hit(o,'quake',t,{gain:.5*w,rate:.9});}},
    root:{omen(o,t,L){at([.04,.3,.52,.7,.84].map(k=>k*L),t,(s,i)=>{hit(o,'creak',s,{gain:.42+.05*i,rate:.8+.08*i,loose:.1});if(i>1)hit(o,'snap',s+.14,{gain:.28,rate:.8});});swell(o,'vine',t+L,.5);},
      land(o,t,w){hit(o,'vine',t,{gain:1*w,must:1});hit(o,'timber',t,{gain:.5*w,rate:.8});at([.1,.27,.46],t,(s,i)=>hit(o,'snap',s,{gain:(.55-.12*i)*w,rate:.85}));}},
    rope:{omen(o,t,L){at([.05,.34,.58,.76].map(k=>k*L),t,(s,i)=>{hit(o,'chain',s,{gain:.45+.05*i,rate:.7+.06*i,must:1});hit(o,'creak',s+.1,{gain:.36,rate:1.1});});swell(o,'squall',t+L,.34,1);},
      land(o,t,w){hit(o,'swing',t,{gain:.8*w,rate:.55,must:1});at([.03,.2,.42],t,(s,i)=>hit(o,'chain',s,{gain:(1-.2*i)*w,rate:.72,must:1}));hit(o,'snap',t+.06,{gain:.7*w});hit(o,'quake',t+.05,{gain:.5*w});}},
    thread:{omen(o,t,L){hit(o,'hum',t,{gain:.5,rate:1.5,len:L,release:.3,must:1});at([.2,.45,.65,.8,.9].map(k=>k*L),t,(s,i)=>hit(o,'creak',s,{gain:.24+.04*i,rate:1.7+.2*i}));swell(o,'draw',t+L,.3,.7,.8);},
      land(o,t,w){hit(o,'draw',t,{gain:.6*w,rate:1.1,must:1});hit(o,'snap',t+.02,{gain:.7*w,rate:1.2});hit(o,'hex',t,{gain:.45*w,rate:1.2});hit(o,'hum',t,{gain:.5*w,rate:2,len:1.2,release:.9});}},
    wind:{omen(o,t,L){at([.1,.4,.62,.8].map(k=>k*L),t,(s,i)=>hit(o,'swing',s,{gain:.36+.08*i,rate:.42+.08*i}));swell(o,'squall',t+L,.6,1.6);},
      land(o,t,w){hit(o,'squall',t,{gain:.95*w,must:1});at([0,.1,.2],t,s=>hit(o,'swing',s,{gain:.7*w,rate:.8,must:1}));}},
    steel:{omen(o,t,L){hit(o,'draw',t+.1,{gain:.5,rate:.72,must:1});at([.5,.75].map(k=>k*L),t,s=>hit(o,'clash',s,{gain:.2,rate:.7}));swell(o,'squall',t+L,.4,1);},
      land(o,t,w){at([0,.1,.2],t,(s,i)=>{hit(o,'swing',s,{gain:.7*w,rate:.85+.1*i,must:1});hit(o,'clash',s+.05,{gain:.4*w,rate:.72+.1*i,must:1});hit(o,'steel',s+.05,{gain:.4*w,rate:.8+.1*i,must:1});});hit(o,'quake',t+.2,{gain:.45*w});}},
    hex:{omen(o,t,L){hit(o,'hum',t,{gain:.6,rate:.5,len:L,release:.3,must:1});at([.15,.5,.78].map(k=>k*L),t,(s,i)=>hit(o,'wraith',s,{gain:.2+.06*i,rate:.6}));swell(o,'hex',t+L,.45,1.6,.85);},
      land(o,t,w){hit(o,'hex',t,{gain:.9*w,rate:.8,must:1});hit(o,'wraith',t+.06,{gain:.34*w,rate:.62});hit(o,'dread',t,{gain:.5*w});}},
    sleep:{omen(o,t,L){hit(o,'hum',t,{gain:.7,rate:.75,len:L,release:.4,must:1});at([.1,.38,.66].map(k=>k*L),t,(s,i)=>bell(o,DARK[[9,8,5][i]],s,.11));hit(o,'wail',t+L*.3,{gain:.3,rate:.7,len:L*.65,release:.6});},
      land(o,t,w){hit(o,'hum',t,{gain:.9*w,rate:.56,must:1});hit(o,'balm',t,{gain:.6*w,rate:.5,must:1});at([0,.22,.5],t,(s,i)=>bell(o,DARK[[7,6,3][i]],s,.13*w));hit(o,'wail',t+.1,{gain:.5*w,rate:.6});}},
    bells:{omen(o,t,L){for(let s=0,i=0;s<L-.05;s+=Math.max(.11,.4-.04*i),i++)hit(o,'jingle',t+s,{gain:.24+.3*s/L,rate:.84+.2*s/L,must:1});gong(o,t,.1,82);swell(o,'hex',t+L,.36,1.4,.9);},
      land(o,t,w){at([0,.09,.2],t,(s,i)=>hit(o,'jingle',s,{gain:(1.1-.2*i)*w,rate:.72,must:1}));gong(o,t,.2*w,73);hit(o,'hex',t,{gain:.75*w,rate:.9,must:1});}},
    rot:{omen(o,t,L){for(let s=.05,i=0;s<L-.1;s+=.22-.02*Math.min(6,i),i++)hit(o,'bugs',t+s,{gain:.2+.28*s/L,rate:.7,loose:.25});hit(o,'wail',t,{gain:.34,rate:.55,len:L,release:.3});swell(o,'steam',t+L,.5,1.2,.7);},
      land(o,t,w){hit(o,'steam',t,{gain:1*w,rate:.6,must:1});hit(o,'squall',t,{gain:.6*w,rate:.75,must:1});hit(o,'gore',t+.05,{gain:.55*w,rate:.6});for(let i=0;i<7;i++)hit(o,'bugs',t+.1+i*.09,{gain:(.5-.05*i)*w,rate:.75,loose:.25});}},
    breath:{omen(o,t,L){hit(o,'drain',t+.1,{gain:.55,rate:Math.max(.8,2.8/L),must:1});swell(o,'balm',t+L,.4,1.5,.7);},
      land(o,t,w){hit(o,'balm',t,{gain:.9*w,rate:.66,must:1});hit(o,'drain',t,{gain:.55*w,rate:1.3});hit(o,'wail',t+.05,{gain:.34*w,rate:.8});}},
    beast:{omen(o,t,L){hit(o,'growl',t,{gain:.75,rate:.8,must:1});hit(o,'growl',t+L*.45,{gain:.85,rate:.95,must:1});at([.55,.68,.79,.88,.95].map(k=>k*L),t,(s,i)=>hit(o,'thud',s,{gain:.4+.06*i,rate:.5}));},
      land(o,t,w){hit(o,'quake',t,{gain:1*w,must:1});hit(o,'howl',t+.02,{gain:.5*w,rate:1.05});hit(o,'thud',t,{gain:.8*w,rate:.6,must:1});}},
    stone:{omen(o,t,L){at([.05,.36,.62,.82].map(k=>k*L),t,(s,i)=>{hit(o,'creak',s,{gain:.45,rate:.55+.05*i});hit(o,'timber',s,{gain:.2+.06*i,rate:.6});});swell(o,'quake',t+L,.5);},
      land(o,t,w){hit(o,'quake',t,{gain:1*w,rate:.9,must:1});hit(o,'timber',t,{gain:.8*w,rate:.66,must:1});hit(o,'rubble',t+.1,{gain:.5*w,rate:.85});hit(o,'rubble',t+.36,{gain:.34*w,rate:.8});}},
    paper:{omen(o,t,L){at([.05,.3,.5,.66,.8,.9].map(k=>k*L),t,(s,i)=>hit(o,'page',s,{gain:.5+.06*i,rate:.7+.06*i,must:1}));hit(o,'wail',t,{gain:.3,rate:.7,len:L,release:.3});swell(o,'hex',t+L,.3,1.3,1.1);},
      land(o,t,w){at([0,.08,.17,.3],t,(s,i)=>hit(o,'page',s,{gain:(1.3-.2*i)*w,rate:.62,must:1}));hit(o,'splash',t+.02,{gain:.6*w,rate:.7});hit(o,'hex',t,{gain:.5*w,rate:.9,must:1});}},
    brood:{omen(o,t,L){at([.05,.28,.45,.6,.72,.83,.92].map(k=>k*L),t,(s,i)=>{hit(o,'gore',s,{gain:.36,rate:.7});if(i%2)hit(o,'imp',s+.05,{gain:.3+.05*i,rate:1.15,loose:.15});});},
      land(o,t,w){hit(o,'gore',t,{gain:.9*w,rate:.66,must:1});at([.03,.13,.24,.36,.5],t,s=>hit(o,'imp',s,{gain:.5*w,rate:1.2,loose:.2,must:1}));hit(o,'mire',t+.05,{gain:.6*w,rate:.8});}},
    drums:{omen(o,t,L){at([.1,.34,.46,.58,.7,.76,.82,.88,.94].map(k=>k*L),t,(s,i)=>hit(o,'drum',s,{gain:.5+.05*i,must:1}));hit(o,'growl',t+L*.4,{gain:.6});},
      land(o,t,w){hit(o,'howl',t,{gain:.9*w,must:1});at([.16,.3,.45],t,s=>{hit(o,'imp',s,{gain:.5*w,rate:.8,loose:.15});hit(o,'drum',s,{gain:.9*w,must:1});});}}
  };
  // kind: [what it is made of, weight, seconds of warning, an extra for the strike]. The warnings follow src/arts.js and src/duel.js.
  const KIND={
    rush:['beast',.85,2.6],bolt:['hex',.7,2.6,(o,t)=>{hit(o,'arrow',t,{gain:.9,rate:.7,must:1});hit(o,'swing',t,{gain:.7});}],rally:['drums',.75,2.6],brood:['brood',.85,2.6],
    gate:['fire',.75,2.6,(o,t)=>hit(o,'timber',t+.05,{gain:.6})],burst:['blood',1.15,3.4,(o,t)=>hit(o,'blast',t,{gain:.6,rate:.8,must:1})],famine:['breath',1.05,3.4,(o,t)=>hit(o,'dread',t,{gain:.5})],
    dash:['steel',1,3.4,(o,t)=>hit(o,'squall',t,{gain:.5,must:1})],drain:['breath',.9,3.4,(o,t)=>hit(o,'gore',t,{gain:.6,rate:.7})],thread:['thread',1,3.4],rope:['rope',1,3.4],sleep:['sleep',1,3.4],
    rime:['ice',1,3.4],root:['root',1,3.4],rain:['wind',.85,3.4,(o,t)=>{for(let i=0;i<9;i++)hit(o,'arrow',t+.1+i*.13,{gain:.6,rate:.8,loose:.2});}],inferno:['fire',1.15,3.4],
    mire:['mire',1.1,3.4],clone:['brood',1,3.4,(o,t)=>swell(o,'squall',t+.5,.5,.5)],
    flank:['wind',.8,2.6,(o,t)=>hit(o,'clash',t+.16,{gain:.6,rate:.8,must:1})],mend:['breath',.7,2.6],
    veil:['blood',.65,2.6,(o,t)=>{hit(o,'hum',t,{gain:.7,rate:1,len:1.6,release:1});clang(o,t+.04,.06);}],hush:['sleep',.8,2.6,(o,t)=>duck(t,.15,2.4)],
    chain:['ice',.75,2.6,(o,t)=>at([.12,.24,.36,.48,.6],t,(s,i)=>hit(o,'rime',s,{gain:.7,rate:.8+.16*i,must:1}))],weary:['stone',1,3.4,(o,t)=>{hit(o,'hum',t,{gain:.8,rate:.45});gong(o,t+.04,.16,60);}],
    link:['thread',1.05,3.4,(o,t)=>hit(o,'gore',t+.05,{gain:.5,rate:.7})],stroll:['sleep',.95,3.4,(o,t)=>at([.1,.32,.54,.76],t,s=>hit(o,'jingle',s,{gain:.6,rate:.9,must:1}))],
    fence:['root',1.05,3.4,(o,t)=>at([.16,.34,.52],t,s=>hit(o,'vine',s,{gain:.45,rate:1.15}))],blaze:['fire',1,3.4,(o,t)=>swell(o,'flare',t+.6,.5,.6)],
    numb:['ice',.85,3.4,(o,t)=>at([.3,.6,.9,1.2],t,(s,i)=>hit(o,'rime',s,{gain:.5,rate:1.5-.15*i}))],erase:['paper',1.05,3.4]
  };
  // The stage bosses: what each of them is made of, and what it turns to for its curse.
  const LORD={summon:['stone','hex'],charge:['beast','blood'],iceking:['ice','ice'],ooze:['mire','mire'],plague:['rot','rot'],mudang:['bells','hex']};
  const OWN={summon:(o,t)=>{gong(o,t,.2,60);hit(o,'wail',t+.1,{gain:.6,rate:.7});},charge:(o,t)=>{M.blood.land(o,t+.05,.9);hit(o,'blast',t,{gain:.7,rate:.75,must:1});},iceking:(o,t)=>{hit(o,'squall',t,{gain:.7,rate:.8});at([.2,.5,.9],t,s=>hit(o,'frost',s,{gain:.4,rate:1.25}));},
    ooze:(o,t)=>at([.25,.6],t,s=>hit(o,'surge',s,{gain:.55,rate:.7})),plague:(o,t)=>hit(o,'howl',t+.1,{gain:.5,rate:.55}),mudang:(o,t)=>{hit(o,'wail',t,{gain:.7,rate:1.2});at([.3,.55,.8],t,s=>hit(o,'jingle',s,{gain:.7,rate:.66,must:1}));}};
  const MOVE={slam:[.95,2.8],curse:[.7,4.2],last:[1.2,4.4],art:[1.2,5.2]};
  function read(n){
    const [who,move]=String(n).split(':');
    if(LORD[who]){const [w,len]=MOVE[move]||MOVE.slam;return {m:M[LORD[who][move==='curse'?1:0]],w,len,more:move==='art'||move==='last'?OWN[who]:null,lord:true,last:move==='last'};}
    const [m,w,len,more]=KIND[who]||['stone',n===1?1.1:.9,n===1?3.4:2.6];return {m:M[m],w,len,more};
  }
  // The last breath of a small foe, by its trait in src/battle.js: [clips, loudness, pitch] laid over the ghost that leaves every one of them.
  const VOICE={armor:[['clatter',.34,.92],['bellow',.26,1.1]],siege:[['bellow',.4,1]],aura:[['moan',.4,.92]],regen:[['moan',.4,1.06]],ward:[['wraith',.3,.82],['rime',.16,.8]],
    fast:[['shriek',.3,1.06]],ranged:[['spit',.36,.95]],split:[['slime',.46,.95]],slow:[['murmur',.42,.9]],frost:[['rime',.3,.9],['moan',.26,1.2]]};
  let breath=-9;
  const NEEDS=['frost','hex','hum','taiko','boom'];
  return {
    windup:[NEEDS,(o,t,n)=>{
      const k=read(n),L=k.len-.06;
      hit(o,'dread',t,{gain:.3*k.w,rate:.9,len:L,release:.3,must:1});
      // The drum quickens under every one of them: that is how long there is left to break it.
      for(let i=0,s=.1;s<L;i++,s+=Math.max(.15,.52-.05*i))hit(o,'taiko',t+s,{gain:(.1+.26*s/L)*(k.lord?1.2:1),rate:.84+.16*s/L,must:1});
      if(k.last)hit(o,'howl',t,{gain:.6,rate:.7,must:1});
      k.m.omen(o,t+.02,L);
    }],
    slam:[NEEDS,(o,t,n)=>{
      const k=read(n),w=k.w;
      hit(o,'taiko',t,{gain:.62*w,rate:.72,must:1});bass(o,t,.3*w,118,31,.35+.25*w);
      if(w>.9){hit(o,'boom',t,{gain:.5*w,rate:.8,must:1});hit(o,'rubble',t+.14,{gain:.26*w,rate:.85});}
      if(w>1.1)hit(o,'collapse',t+.05,{gain:.4,rate:.85,must:1});
      k.m.land(o,t,w);if(k.more)k.more(o,t);
      duck(t,w>.9?.3:.5,w>1.1?1.9:1.1);
    }],
    // Breaking the blow off: steel, splintering, and what had gathered runs out backwards.
    sunder:[['frost','snap','clash','balm','steel'],(o,t)=>{was('sunder')(o,t);hit(o,'snap',t,{gain:.7,must:1});hit(o,'steel',t,{gain:.5,rate:.74,must:1});hit(o,'quake',t+.02,{gain:.5,rate:1.2});hit(o,'balm',t+.05,{gain:.5,rate:1.1,must:1});}],
    roar:[['howl','taiko','dread'],(o,t)=>{hit(o,'howl',t+.1,{gain:1,rate:.72,must:1});hit(o,'roar',t+.14,{gain:.4,rate:.55,must:1});hit(o,'dread',t,{gain:.45,rate:.8,must:1});at([0,.34,.68],t,(s,i)=>hit(o,'taiko',s,{gain:.5+.12*i,rate:.8,must:1}));duck(t,.35,1.8);}],
    boss:[['howl','quake','dread'],(o,t)=>{was('boss')(o,t);hit(o,'howl',t+.3,{gain:.7,rate:.62,must:1});hit(o,'quake',t,{gain:.5,rate:.8,must:1});}],
    bossdown:[['howl','quake','balm'],(o,t)=>{was('bossdown')(o,t);hit(o,'howl',t,{gain:.8,rate:.58,must:1});hit(o,'quake',t+.5,{gain:.8,rate:.8,must:1});hit(o,'balm',t+1,{gain:.6,must:1});}],
    cannon:[['flame','boom'],(o,t)=>{was('cannon')(o,t);hit(o,'flame',t+.02,{gain:.2,rate:1.25,len:.9,release:.6});}],
    blast:[['flame','quake'],(o,t,n)=>{was('blast')(o,t,n);hit(o,n?'quake':'flame',t,{gain:n?.45:.22,rate:n?1:1.3});if(n)hit(o,'flame',t+.03,{gain:.42});}],
    jar:[['balm','surge'],(o,t,n)=>{was('jar')(o,t,n);if(n)hit(o,'surge',t,{gain:n>1?.5:.28,rate:1.2});if(n>1)hit(o,'flame',t,{gain:.4});}],
    hit:[['quake','timber','gate'],(o,t)=>{was('hit')(o,t);hit(o,'gate',t,{gain:.42,loose:.09,must:1});hit(o,'quake',t,{gain:.24,rate:1.25,len:.8,release:.5});}],
    // A soldier's great shot finds its mark: dull and short, under everything else.
    crit:[['thud','snap'],(o,t)=>{hit(o,'thud',t,{gain:.62,rate:.62,must:1});hit(o,'snap',t,{gain:.3,rate:.8});bass(o,t,.14,150,60,.12);},[.16,(o,t)=>{hiss(o,t,{gain:.16,decay:.06,filter:'lowpass',cut:900});bass(o,t,.16,150,60,.12);}]],
    crumble:[['quake','collapse'],(o,t)=>{was('crumble')(o,t);hit(o,'quake',t,{gain:.7,rate:.75,must:1});hit(o,'quake',t+.6,{gain:.5,rate:.9,must:1});}],
    kill:[['wraith','thud','moan'],(o,t,n)=>{
      const own=VOICE[n];if(!own){was('kill')(o,t,n);return;}
      if(t-breath>.13){breath=t;for(const [g,gain,rate] of own)hit(o,g,t,{gain,rate,loose:.13});hit(o,'wraith',t+.03,{gain:.17,rate:.95,loose:.18});}
      hit(o,'thud',t,{gain:.28,rate:.9});hit(o,'steam',t+.02,{gain:.2,rate:1.25,len:.45,release:.35});
    }],
    // Steel on steel, a blade dragged along another, or a body.
    sword:[['steel','edge','swing','thud','clash'],(o,t)=>{const r=Math.random();hit(o,'swing',t,{gain:.38});
      if(r<.3)hit(o,'steel',t+.05,{gain:.3,loose:.09});else if(r<.45)hit(o,'clash',t+.05,{gain:.24,loose:.07});else if(r<.62)hit(o,'edge',t+.02,{gain:.3,loose:.09});else hit(o,'thud',t+.05,{gain:.32,rate:1.1});}],
    recruit:[['edge','draw'],(o,t)=>{was('recruit')(o,t);hit(o,'edge',t+.05,{gain:.2});}],
    chest:[['keys','latch'],(o,t)=>{hit(o,'keys',t,{gain:.4,must:1});was('chest')(o,t+.16);}],
    prayer:[['cure','glitter'],(o,t)=>{was('prayer')(o,t);hit(o,'cure',t+.02,{gain:.17,loose:0});hit(o,'glitter',t+.06,{gain:.3,len:1,release:.6});}],
    amen:[['cure','glitter'],(o,t)=>{was('amen')(o,t);hit(o,'cure',t+.5,{gain:.34,loose:0,must:1});}],
    // A wound closes under a healer's hand.
    heal:[['cure','balm'],(o,t)=>{hit(o,'cure',t,{gain:.24,loose:0});hit(o,'balm',t,{gain:.14,rate:1.3,len:1,release:.6});},[.9,(o,t)=>{bell(o,587.33,t,.05);bell(o,880,t+.1,.05);}]],
    // One of ours goes down, armour and all.
    fallen:[['clatter','moan','thud'],(o,t)=>{hit(o,'moan',t,{gain:.42,rate:1.28,must:1});hit(o,'clatter',t+.16,{gain:.6,rate:.95,must:1});hit(o,'thud',t+.14,{gain:.5,rate:.7,must:1});},[.25,(o,t)=>{bass(o,t,.2);hiss(o,t,{gain:.1,decay:.12,cut:900});}]],
    // By day: stones are laid (n when a course is closed), posts are driven.
    brick:[['brick','hammer'],(o,t,n)=>{hit(o,'brick',t,{gain:.6,must:1});hit(o,'hammer',t+.12,{gain:.36,rate:.9});if(n)at([.3,.44],t,(s,i)=>hit(o,'hammer',s,{gain:.5,rate:1+.08*i}));},[.06,(o,t)=>{bass(o,t,.14,150,70,.1);hiss(o,t,{gain:.1,decay:.04,cut:1500});}]],
    build:[['hammer'],(o,t,n)=>{at([0,.13,.26],t,(s,i)=>hit(o,'hammer',s,{gain:.42+.08*i,rate:.92+.06*i,loose:.06}));was('match')(o,t+.26,n);},[.06,(o,t,n)=>was('match')(o,t,n)]],
    // The little rush of air under cards and doors is a real one as well.
    whoosh:[['squall','swing'],(o,t)=>{hit(o,'swing',t,{gain:.5,rate:.6});hit(o,'squall',t,{gain:.16,rate:1.5,len:.5,release:.35});}],
    gust:[['squall','wail'],(o,t)=>{hit(o,'squall',t,{gain:.5,rate:.8});hit(o,'wail',t+.05,{gain:.35,rate:.8,len:1.6,release:.8});hit(o,'swing',t,{gain:.4,rate:.42});}],
    fusion:[['balm','draw'],(o,t)=>{was('fusion')(o,t);swell(o,'balm',t+.28,.22,.28,1.2);hit(o,'balm',t+.28,{gain:.5,must:1});}],
    relic:[['balm','glitter'],(o,t)=>{was('relic')(o,t);hit(o,'balm',t,{gain:.4,must:1});}],
    // Things that go on after an art has landed: a tongue of fire, a thorn out of the sky.
    lick:[['flare','pop'],(o,t)=>{hit(o,'flare',t,{gain:.24,rate:1.25,len:.5,release:.3,loose:.15});hit(o,'pop',t+.05,{gain:.3,loose:.3});},[.16,(o,t)=>hiss(o,t,{attack:.03,gain:.06,decay:.22,cut:1200,sweep:400})]],
    thorn:[['arrow','thud'],(o,t)=>{hit(o,'arrow',t,{gain:.34,rate:.9,loose:.2});hit(o,'thud',t+.1,{gain:.2,rate:1.3,loose:.15});},[.12,(o,t)=>hiss(o,t,{attack:.02,gain:.05,decay:.1,cut:3200,sweep:1300,q:2})]]
  };
});

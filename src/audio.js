// Every effect and all background music is synthesised at run time with WebAudio.
// No recording or sample is shipped: the tunes below are original and written for this game,
// over traditional rhythm cycles (중중모리, 자진모리) that are common heritage.
const Sound=(()=>{
  let ctx=null,master=null,sfxBus=null,musicBus=null,grain=null,timer=null,seen=null;
  let scene=null,sceneOut=null,barAt=0,barNo=0,lastPlay=0,lastClear=-9,warmth=0;
  const recent={},clip=(n,a,b)=>Math.max(a,Math.min(b,n));
  const meta=()=>(typeof S!=='undefined'&&S&&S.meta)||{};
  const sfxOn=()=>!meta().mute&&meta().sound!==false;
  const musicOn=()=>!meta().mute&&meta().music!==false;
  const level=()=>meta().mute?0:[.42,.72,1][(meta().volume??2)-1]??.72;
  const MUSIC=.85,VOLUME_NAMES=['작게','보통','크게'];
  // 평조(솔 선법)와 계면조(라 선법) 다섯 음을 두 옥타브 남짓 펼친 음계.
  const ladder=(root,steps)=>Array.from({length:13},(_,i)=>root*2**((steps[i%5]+12*Math.floor(i/5))/12));
  const BRIGHT=ladder(196,[0,2,5,7,9]),DARK=ladder(164.81,[0,3,5,7,10]);

  function graph(target){
    ctx=target;master=ctx.createGain();master.gain.value=level();
    const squash=ctx.createDynamicsCompressor();squash.threshold.value=-12;squash.ratio.value=6;squash.knee.value=8;squash.attack.value=.004;squash.release.value=.2;
    // The compressor adds make-up gain, so a fixed trim after it keeps the loudest setting clear of clipping.
    const trim=ctx.createGain();trim.gain.value=.68;master.connect(squash);squash.connect(trim);trim.connect(ctx.destination);
    sfxBus=ctx.createGain();sfxBus.gain.value=1.5;sfxBus.connect(master);
    musicBus=ctx.createGain();musicBus.gain.value=MUSIC;musicBus.connect(master);
    // A single damped echo stands in for a room; it costs far less than a convolution reverb on phones.
    const echo=ctx.createDelay(.5),damp=ctx.createBiquadFilter(),back=ctx.createGain(),wet=ctx.createGain();
    echo.delayTime.value=.27;damp.type='lowpass';damp.frequency.value=1700;back.gain.value=.3;wet.gain.value=.2;
    musicBus.connect(echo);echo.connect(damp);damp.connect(back);back.connect(echo);damp.connect(wet);wet.connect(master);
    // Phones with cores to spare also get the real thing: a short wooden hall, a little different in each ear.
    if((navigator.hardwareConcurrency||2)>=4&&ctx.createConvolver)try{
      const hall=ctx.createConvolver(),send=ctx.createGain(),air=ctx.createGain();
      hall.buffer=room();send.gain.value=.22;air.gain.value=1;wet.gain.value=.1;
      musicBus.connect(air);sfxBus.connect(send);send.connect(air);air.connect(hall);
      const back2=ctx.createGain();back2.gain.value=.34;hall.connect(back2);back2.connect(master);
    }catch{}
    grain=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const d=grain.getChannelData(0);let x=20231207;
    for(let i=0;i<d.length;i++){x=(x*1664525+1013904223)>>>0;d[i]=x/2147483648-1;}
    scene=null;sceneOut=null;
  }
  // The hall: a few early slaps off the walls, then noise that dies away and darkens over a second.
  function room(){
    const rate=ctx.sampleRate,len=Math.floor(rate*1.15),b=ctx.createBuffer(2,len,rate);
    for(let side=0;side<2;side++){
      const d=b.getChannelData(side);let x=20240115+side*977,low=0;
      for(let i=0;i<len;i++){
        x=(x*1664525+1013904223)>>>0;const s=i/len;
        low+=((x/2147483648-1)-low)*(.62-.5*s);d[i]=low*(i<rate*.014?0:Math.exp(-6.2*s));
      }
      [.011,.019,.027,.041].forEach((at,i)=>{d[Math.floor(rate*(at+side*.0023*(i%2?1:-1)))]+=(.9-.17*i)*(i%2?-1:1);});
    }
    return b;
  }
  // 가야금 줄. A pinch of noise runs round a loop one period long and loses its upper notes lap by lap
  // (Karplus-Strong), then rings through a paulownia board. Each pitch is worked out once and kept.
  const strings=new Map(),RATE=24000;
  function string(f){
    const key=Math.round(f*20);let made=strings.get(key);
    if(!made){const wave=ringing(f);made=ctx.createBuffer(1,wave.length,RATE);made.getChannelData(0).set(wave);strings.set(key,made);}
    return made;
  }
  function ringing(f){
    // ring: seconds for the ground note to fall 60 dB. soft: how fast the upper notes go; it also wears the ground note, so keep makes up for that.
    const ring=clip(300/f+1.5,1.7,4),soft=clip(.5-(f-180)/2000,.12,.5),len=Math.floor(RATE*Math.min(2.6,ring*.8));
    const whole=RATE/f-soft,n=Math.floor(whole-.1),part=whole-n,c=(1-part)/(1+part),turn=2*Math.PI*f/RATE;
    const keep=Math.min(.99995,10**(-3/(f*ring))/Math.sqrt(1-2*soft*(1-soft)*(1-Math.cos(turn))));
    const pinch=new Float32Array(n),loop=new Float32Array(n);let x=Math.round(f*20)*7919+31,tip=0,mean=0;
    for(let i=0;i<n;i++){x=(x*1664525+1013904223)>>>0;tip+=((x/2147483648-1)-tip)*.6;pinch[i]=tip;}
    const at=Math.max(1,Math.round(n*.19));                       // where along the string the finger is
    for(let i=0;i<n;i++){loop[i]=pinch[i]-pinch[(i-at+n)%n];mean+=loop[i]/n;}
    for(let i=0;i<n;i++)loop[i]-=mean;
    const out=new Float32Array(len),body=[[225,.045,.55],[480,.05,.4]].map(([hz,r,g])=>({a:2*(1-r)*Math.cos(2*Math.PI*hz/RATE),b:-((1-r)**2),g:g*r*2,y:0,z:0}));
    const strike=Math.floor(RATE*.07);let p=0,last=0,inn=0,was=0,power=0;
    for(let i=0;i<len;i++){
      const s=loop[p],low=keep*((1-soft)*s+soft*last),fine=c*low+inn-c*was;last=s;inn=low;was=fine;loop[p]=fine;p=p+1===n?0:p+1;
      let v=s;for(const m of body){const y=m.g*s+m.a*m.y+m.b*m.z;m.z=m.y;m.y=y;v+=y;}
      out[i]=v;if(i<strike)power+=v*v;
    }
    // Equal loudness for every pitch, measured over the first moment of the note.
    const tail=Math.floor(RATE*.1),even=.3/Math.sqrt(power/strike);for(let i=0;i<len;i++)out[i]*=Math.min(1,(len-i)/tail)*even;
    return out;
  }
  function release(node,...rest){node.onended=()=>{try{node.disconnect();rest.forEach(n=>n.disconnect())}catch{}}}
  // tone: one oscillator with a struck (attack → decay) or held (attack → hold → release) envelope.
  function tone(out,type,freq,t,o={}){
    const a=o.attack??.006,peak=o.gain??.1,hold=o.hold||0,d=o.decay??.2,end=t+a+hold+d;
    const osc=ctx.createOscillator(),amp=ctx.createGain(),extra=[amp];
    osc.type=type;osc.frequency.setValueAtTime(o.from||freq,t);
    if(o.from)osc.frequency.exponentialRampToValueAtTime(freq,t+(o.glide||.05));
    if(o.to)osc.frequency.exponentialRampToValueAtTime(o.to,t+(o.glide||a+hold+d));
    if(o.vibrato){
      const lfo=ctx.createOscillator(),depth=ctx.createGain();lfo.frequency.value=o.rate||5.2;
      depth.gain.setValueAtTime(0,t);depth.gain.linearRampToValueAtTime(freq*o.vibrato,t+a+.25);
      lfo.connect(depth);depth.connect(osc.frequency);lfo.start(t);lfo.stop(end+.05);extra.push(lfo,depth);
    }
    amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(peak,t+a);
    if(hold)amp.gain.setValueAtTime(peak,t+a+hold);
    amp.gain.exponentialRampToValueAtTime(.0001,end);
    let tail=amp;
    if(o.filter){const f=ctx.createBiquadFilter();f.type=o.filter;f.frequency.value=o.cut;f.Q.value=o.q||.7;amp.connect(f);tail=f;extra.push(f);}
    osc.connect(amp);tail.connect(out);osc.start(t);osc.stop(end+.05);release(osc,...extra);
  }
  function hiss(out,t,o={}){
    const a=o.attack??.003,d=o.decay??.08,src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),amp=ctx.createGain();
    src.buffer=grain;src.loop=true;f.type=o.filter||'bandpass';f.frequency.setValueAtTime(o.cut||1800,t);f.Q.value=o.q||1;
    if(o.sweep)f.frequency.exponentialRampToValueAtTime(o.sweep,t+a+d);
    amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(o.gain??.1,t+a);amp.gain.exponentialRampToValueAtTime(.0001,t+a+d);
    src.connect(f);f.connect(amp);amp.connect(out);src.start(t,(t*7.3)%.9);src.stop(t+a+d+.03);release(src,f,amp);
  }
  // Instruments. Names say which sound each one imitates; none uses a recording.
  const STRING=1.2;
  const pluck=(out,f,t,v=.14,len=1.1)=>{ // 가야금: a plucked string that settles a touch flat
    const src=ctx.createBufferSource(),amp=ctx.createGain(),bend=src.playbackRate,extra=[amp],loud=v*STRING;
    src.buffer=string(f);const end=t+Math.min(src.buffer.duration-.02,len*1.7+.15);
    bend.setValueAtTime(1.013,t);bend.exponentialRampToValueAtTime(1,t+.075);
    if(len>1.2){ // 농현: the left hand presses the string behind the bridge
      const lfo=ctx.createOscillator(),depth=ctx.createGain();lfo.frequency.value=5;
      depth.gain.setValueAtTime(0,t+.18);depth.gain.linearRampToValueAtTime(.0075,t+.5);
      lfo.connect(depth);depth.connect(bend);lfo.start(t);lfo.stop(end);extra.push(lfo,depth);
    }
    amp.gain.setValueAtTime(loud,t);amp.gain.setValueAtTime(loud,Math.max(t,end-.22));amp.gain.linearRampToValueAtTime(.0001,end);
    src.connect(amp);amp.connect(out);src.start(t);src.stop(end+.02);release(src,...extra);
  };
  const flute=(out,f,t,dur,v=.07)=>{ // 대금: breathy held note with slow vibrato
    tone(out,'sine',f,t,{attack:.11,hold:dur,decay:.34,gain:v,vibrato:.007,from:f*.985,glide:.12});
    tone(out,'triangle',f*2,t,{attack:.14,hold:dur,decay:.25,gain:v*.16});
    hiss(out,t,{attack:.08,decay:dur+.2,gain:v*.1,cut:f*2.5,q:1.4});
  };
  const reed=(out,f,t,dur,v=.06)=>tone(out,'sawtooth',f,t,{attack:.035,hold:dur,decay:.12,gain:v,vibrato:.011,rate:6,from:f*.97,glide:.05,filter:'bandpass',cut:f*2.6,q:1.6}); // 피리
  const drone=(out,f,t,dur,v=.07)=>{tone(out,'sawtooth',f,t,{attack:.2,hold:dur,decay:.4,gain:v,filter:'lowpass',cut:330});tone(out,'sine',f/2,t,{attack:.2,hold:dur,decay:.4,gain:v*.8});}; // 아쟁
  const kung=(out,t,v=.3)=>{tone(out,'sine',52,t,{from:128,glide:.13,gain:v,decay:.3});hiss(out,t,{gain:v*.35,decay:.05,filter:'lowpass',cut:260});}; // 장구 북편
  const deok=(out,t,v=.12)=>{hiss(out,t,{gain:v,decay:.055,cut:2300,q:1.6});tone(out,'triangle',310,t,{from:440,glide:.04,gain:v*.5,decay:.05});}; // 장구 채편
  const gong=(out,t,v=.2,f=98)=>[[1,3.4],[2.01,2.5],[2.76,1.7],[3.93,1.1],[5.2,.7]].forEach(([m,d],i)=>tone(out,'sine',f*m,t,{from:f*m*.985,glide:.5,gain:v/(1+i*.7),decay:d,attack:.012})); // 징
  const clang=(out,t,v=.08)=>{[1180,1765,2540,3410].forEach((f,i)=>tone(out,'square',f,t,{gain:v/(1+i),decay:.11,filter:'highpass',cut:900}));hiss(out,t,{gain:v*.6,decay:.03,filter:'highpass',cut:5000});}; // small hand gong (kkwaenggwari)
  const bell=(out,f,t,v=.1)=>[[1,1.1],[2.76,.55],[5.4,.28]].forEach(([m,d],i)=>tone(out,'sine',f*m,t,{gain:v/(1+i*1.4),decay:d}));
  const organ=(out,f,t,dur,v=.04)=>[[1,1],[2,.5],[3,.18],[4,.12]].forEach(([m,g])=>tone(out,'sine',f*m,t,{attack:.05,hold:dur,decay:.28,gain:v*g})); // 풍금
  const run=(out,notes,t,gap,v,len)=>notes.forEach((f,i)=>pluck(out,f,t+i*gap,v,len));

  // Sound effects. The second value is the shortest gap, in seconds, before the same effect may repeat.
  const FX={
    tap:[.05,(o,t)=>{hiss(o,t,{gain:.12,decay:.025,cut:3200,q:2});tone(o,'sine',880,t,{gain:.05,decay:.035})}],
    move:[.05,(o,t)=>{tone(o,'sine',620,t,{from:760,glide:.03,gain:.14,decay:.08});hiss(o,t,{gain:.1,decay:.03,cut:1500,q:2})}],
    // n is the step of the cascade: each one answers a note higher, and from the third the drum joins in.
    match:[.05,(o,t,n)=>{const step=clip((n??(typeof S!=='undefined'&&S.chain)??0),0,7);pluck(o,BRIGHT[5+step],t,.17,.5);if(step>1)pluck(o,BRIGHT[Math.min(12,7+step)],t+.06,.1,.4);if(step>2)kung(o,t,.14+.02*step);if(step>4)bell(o,BRIGHT[Math.min(12,5+step)]*2,t+.09,.045)}],
    beam:[.12,(o,t,n)=>{hiss(o,t,{attack:.03,gain:.11,decay:.26,cut:700,sweep:4200,q:1.5});run(o,[5,7,8,10,12].slice(0,3+clip(n||0,0,2)).map(i=>BRIGHT[i]),t+.02,.035,.1,.35);tone(o,'sine',70,t+.03,{from:180,glide:.12,gain:.18,decay:.2})}],
    fever:[1,(o,t)=>{kung(o,t,.3);kung(o,t+.14,.3);deok(o,t+.14,.12);run(o,[7,8,10,12].map(i=>BRIGHT[i]),t+.02,.06,.15,.6);clang(o,t+.28,.04)}],
    // 신명: 장단이 몰아치고 꽹과리가 받는다.
    festival:[1,(o,t)=>{[0,.13,.26,.33,.4].forEach((d,i)=>kung(o,t+d,.2+.03*i));[.2,.46,.53].forEach(d=>deok(o,t+d,.12));run(o,[5,7,8,10,12].map(i=>BRIGHT[i]),t+.05,.07,.15,.7);[.4,.53,.66].forEach(d=>clang(o,t+d,.055));reed(o,BRIGHT[10],t+.42,.4,.045)}],
    // 두 힘이 합쳐질 때: 빨려드는 바람 끝에 북과 종.
    merge:[.2,(o,t)=>{hiss(o,t,{attack:.14,gain:.16,decay:.1,cut:500,sweep:4600,q:1.2});kung(o,t+.17,.38);tone(o,'sine',48,t+.17,{from:190,glide:.14,gain:.26,decay:.36});[7,10,12].forEach((k,i)=>bell(o,BRIGHT[k]*2,t+.19+i*.05,.075))}],
    // 새참: 놋그릇에 숟가락이 닿는 소리.
    meal:[.2,(o,t)=>{bell(o,1174.66,t,.12);bell(o,1567.98,t+.1,.1);bell(o,2349.32,t+.2,.07)}],
    // 해넘이: 징이 한 번 울고 가야금이 내려온다.
    sunset:[1,(o,t)=>{gong(o,t,.2,98);kung(o,t+.05,.3);run(o,[12,10,8,7,5].map(i=>BRIGHT[i]),t+.12,.085,.15,.9)}],
    refuse:[.12,(o,t)=>{tone(o,'triangle',150,t,{from:215,glide:.06,gain:.13,decay:.09});tone(o,'triangle',128,t+.08,{from:170,glide:.05,gain:.1,decay:.09});hiss(o,t,{gain:.06,decay:.03,filter:'lowpass',cut:900})}],
    brew:[.12,(o,t)=>{[0,.07,.15].forEach((d,i)=>tone(o,'sine',[300,380,520][i],t+d,{from:[210,260,330][i],glide:.05,gain:.12,decay:.08}));hiss(o,t,{attack:.05,gain:.05,decay:.3,filter:'highpass',cut:4200})}],
    // 0 a jar is tied shut, 1 a jar breaks in steam, 2 it breaks in the middle of a crowd.
    jar:[.08,(o,t,n)=>{if(!n){tone(o,'sine',300,t,{from:390,glide:.05,gain:.16,decay:.12});bell(o,1318.5,t+.05,.07);bell(o,1760,t+.12,.06);return;}tone(o,'sine',52,t,{from:170,glide:.09,gain:n>1?.34:.24,decay:.26});[0,.03,.07].forEach((d,i)=>tone(o,'triangle',[1480,1130,1760][i],t+d,{gain:.08,decay:.05}));hiss(o,t,{gain:.24,decay:.07,cut:2600,sweep:900});hiss(o,t+.04,{attack:.05,gain:.16,decay:.6,filter:'highpass',cut:3400})}],
    coin:[.08,(o,t)=>{bell(o,2093,t,.07);bell(o,2637,t+.07,.06)}],
    chink:[.045,(o,t,n)=>bell(o,[2093,2349,2637,3136,3520][clip(n||0,0,4)],t,.04)],
    tick:[.035,(o,t)=>{hiss(o,t,{gain:.17,decay:.018,cut:3200,q:2});tone(o,'triangle',1250,t,{gain:.028,decay:.02})}],
    stamp:[.12,(o,t)=>{tone(o,'sine',46,t,{from:150,glide:.07,gain:.34,decay:.22});hiss(o,t,{gain:.2,decay:.06,filter:'lowpass',cut:1500,sweep:260});hiss(o,t+.03,{gain:.05,decay:.12,cut:2600,q:.8})}],
    star:[.09,(o,t,n)=>{bell(o,BRIGHT[clip(7+(n||0)*2,0,12)]*2,t,.11);tone(o,'sine',90,t,{from:200,glide:.06,gain:.16,decay:.1})}],
    // 윷가락 넷은 굵기가 조금씩 달라 소리도 다르다.
    clack:[.02,(o,t,n)=>{const k=n||0,f=[1010,1130,900,1240][k%4],v=k>3?.55:1;tone(o,'sine',f,t,{from:f*1.22,glide:.012,gain:.2*v,decay:.055});tone(o,'triangle',f*2.31,t,{gain:.06*v,decay:.028});hiss(o,t,{gain:.17*v,decay:.022,cut:2700,q:1.1});tone(o,'sine',165,t,{from:240,glide:.03,gain:.15*v,decay:.07})}],
    yut:[.4,(o,t)=>{hiss(o,t,{attack:.12,gain:.2,decay:.3,cut:420,sweep:2100,q:.8});[.62,.7,.76,.86,.98].forEach((d,i)=>{const f=[1010,1130,900,1240,1060][i],v=i>3?.5:1;tone(o,'sine',f,t+d,{from:f*1.22,glide:.012,gain:.18*v,decay:.055});hiss(o,t+d,{gain:.15*v,decay:.022,cut:2700,q:1.1});tone(o,'sine',165,t+d,{from:240,glide:.03,gain:.13*v,decay:.07})})}],
    crackle:[.05,(o,t)=>{const n=1+Math.floor(Math.random()*3);for(let i=0;i<n;i++){const d=i*(.03+Math.random()*.06);hiss(o,t+d,{attack:.001,gain:.035+Math.random()*.035,decay:.012+Math.random()*.02,cut:1500+Math.random()*2600,q:1.6})}}],
    gust:[.5,(o,t)=>{hiss(o,t,{attack:.3,gain:.17,decay:.75,cut:300,sweep:900,q:1.4});tone(o,'sine',61,t,{from:92,glide:.4,gain:.2,decay:.6});[7,6,5].forEach((k,i)=>pluck(o,DARK[k],t+.06+i*.13,.13,.7))}],
    paper:[.12,(o,t)=>{hiss(o,t,{attack:.02,gain:.13,decay:.09,filter:'highpass',cut:2600});hiss(o,t+.07,{attack:.03,gain:.1,decay:.13,cut:3400,sweep:1500,q:.9})}],
    whoosh:[.2,(o,t)=>{hiss(o,t,{attack:.12,gain:.3,decay:.36,cut:420,sweep:2300,q:.8})}],
    streak:[.3,(o,t,n)=>{const k=clip(n||0,0,2);run(o,[5,7,8,10,12].slice(k,k+3).map(i=>BRIGHT[i]),t,.055,.13,.45);deok(o,t+.11,.1);if(k>1)clang(o,t+.13,.04)}],
    glint:[.12,(o,t)=>{hiss(o,t,{attack:.02,gain:.11,decay:.12,cut:1400,sweep:5200,q:1.4});bell(o,1567.98,t+.05,.055)}],
    // 등불 비추기: 가야금 두 음과 작은 종. 여러 번 눌러도 귀에 거슬리지 않게 짧고 여리다.
    prayer:[.12,(o,t)=>{pluck(o,587.33,t,.09,.6);pluck(o,880,t+.05,.08,.7);bell(o,1760,t+.09,.045)}],
    // 축귀와 약 마시기: 옛 노래의 끝 두 화음을 가야금으로 뜯고, 풍금은 뒤에서 여리게 받친다.
    amen:[1,(o,t)=>{[196,293.66,392,493.88].forEach((f,i)=>{pluck(o,f,t+i*.045,.075,1);organ(o,f,t,.4,.008)});[146.83,293.66,369.99,440].forEach((f,i)=>{pluck(o,f,t+.55+i*.06,.08,1.6);organ(o,f,t+.55,.8,.009)});bell(o,1174.66,t+.72,.04)}],
    drum:[.15,(o,t)=>{kung(o,t,.34);kung(o,t+.13,.24);deok(o,t+.13,.1)}],
    sword:[.13,(o,t)=>{hiss(o,t,{attack:.012,gain:.13,decay:.08,cut:5200,sweep:1700,q:1.1});tone(o,'triangle',1450,t+.03,{from:2100,glide:.05,gain:.034,decay:.09})}],
    shot:[.1,(o,t)=>{hiss(o,t,{gain:.075,decay:.055,filter:'lowpass',cut:3200,sweep:500});tone(o,'sine',95,t,{from:260,glide:.05,gain:.09,decay:.07})}],
    crumble:[1,(o,t)=>{[0,.11,.19,.34,.52,.61,.8].forEach((d,i)=>{tone(o,'sine',42+i*3,t+d,{from:130-i*6,glide:.1,gain:.26-.025*i,decay:.24});hiss(o,t+d,{gain:.17-.015*i,decay:.2,filter:'lowpass',cut:1100,sweep:180})});hiss(o,t,{attack:.2,gain:.07,decay:1.5,filter:'lowpass',cut:700,sweep:120})}],
    enter:[1,(o,t)=>{gong(o,t,.22,98);kung(o,t,.3);run(o,[5,7,8,10,12].map(i=>BRIGHT[i]),t+.12,.09,.13,1.1)}],
    recruit:[.1,(o,t)=>{kung(o,t,.22);run(o,[BRIGHT[5],BRIGHT[8]],t+.03,.1,.14,.6)}],
    fusion:[.2,(o,t)=>{run(o,[5,6,8,10].map(i=>BRIGHT[i]),t,.075,.14,.7);bell(o,BRIGHT[10]*2,t+.3,.06)}],
    relic:[.15,(o,t)=>{bell(o,1318.5,t,.1);bell(o,1975.5,t+.12,.07)}],
    // 유물함: 빗장이 풀리고 뚜껑이 열리면 빛이 쏟아진다.
    chest:[.5,(o,t)=>{kung(o,t,.32);hiss(o,t+.02,{attack:.07,gain:.15,decay:.42,cut:480,sweep:5200,q:.9});[5,7,8,10,12].forEach((k,i)=>bell(o,BRIGHT[k]*2,t+.1+i*.065,.06))}],
    stage:[.5,(o,t)=>run(o,[BRIGHT[5],BRIGHT[7],BRIGHT[8]],t,.11,.11,.8)],
    wave:[.5,(o,t)=>{kung(o,t,.34);kung(o,t+.22,.26);kung(o,t+.38,.36);deok(o,t+.38,.12);tone(o,'sawtooth',146.8,t+.05,{attack:.08,hold:.5,decay:.25,gain:.06,from:138,glide:.2,filter:'lowpass',cut:700})}],
    alarm:[.6,(o,t)=>[0,.12,.24].forEach(d=>clang(o,t+d,.07))],
    cannon:[.14,(o,t)=>{tone(o,'sine',38,t,{from:118,glide:.2,gain:.3,decay:.34});hiss(o,t,{gain:.2,decay:.22,filter:'lowpass',cut:900,sweep:140})}],
    hit:[.18,(o,t)=>{tone(o,'triangle',62,t,{from:150,glide:.1,gain:.24,decay:.18});hiss(o,t,{gain:.14,decay:.09,filter:'lowpass',cut:1200})}],
    kill:[.07,(o,t)=>{hiss(o,t,{gain:.14,decay:.13,cut:2600,sweep:500,q:1.2});tone(o,'sine',170,t,{from:520,glide:.12,gain:.11,decay:.13})}],
    boss:[2,(o,t)=>{gong(o,t,.26,82);drone(o,61.7,t,1.6,.09);[0,.3,.6].forEach((d,i)=>reed(o,DARK[[7,6,5][i]],t+.5+d,.22,.05))}],
    bossdown:[2,(o,t)=>{gong(o,t,.1,98);run(o,[5,7,8,10].map(i=>BRIGHT[i]),t+.15,.1,.15,.9)}],
    clear:[1,(o,t)=>{kung(o,t,.3);deok(o,t,.1);run(o,[5,6,8,7,8,10].map(i=>BRIGHT[i]),t+.04,.105,.16,.75);flute(o,BRIGHT[10],t+.62,.5,.06)}],
    victory:[3,(o,t)=>{gong(o,t,.2,98);[5,7,8,10,8,10,12].forEach((n,i)=>{pluck(o,BRIGHT[n],t+.2+i*.15,.16,1);if(i%2===0)kung(o,t+.2+i*.15,.2)});flute(o,BRIGHT[12],t+1.3,1.1,.07)}],
    loss:[3,(o,t)=>{gong(o,t,.24,73.4);[8,7,6,5].forEach((n,i)=>flute(o,DARK[n],t+.3+i*.55,.42,.06));drone(o,82.4,t+.2,2.4,.06)}]
  };
  const ALIAS={fire:'cannon',gun:'cannon'};

  function play(key,n){
    key=ALIAS[key]||key;const fx=FX[key];
    if(!fx||!ctx||ctx.state!=='running'||!sfxOn()||document.hidden)return false;
    const t=ctx.currentTime;if(t-(recent[key]??-9)<fx[0])return false;
    recent[key]=t;lastPlay=t;if(key==='clear')lastClear=t;
    try{fx[1](sfxBus,t+.005,n)}catch{}
    return true;
  }

  // Background music. A bar is twelve pulses; each tune is a short list of bars of [pulse, scale step, length].
  const TUNES={
    // 첫 화면: 징 하나를 길게 울리고 대금이 가야금과 묻고 답한다.
    title:{pulse:.31,scale:DARK,open:1,drum:[[0,1,.5],[6,1,.2],[9,0,.12]],bass:[0,2],
      lead:[[[0,5,3],[3,7,3],[6,8,5]],[[0,9,2],[2,8,1],[3,7,3],[6,5,5]],[[0,7,3],[3,8,2],[5,9,1],[6,10,5]],[[0,9,2],[2,8,1],[3,7,2],[5,6,1],[6,5,6]]],
      air:[[[3,10,7]],[[0,8,4],[6,7,5]],[[3,12,7]],[[0,10,3],[4,9,2],[7,8,4]]]},
    day:{pulse:.27,scale:BRIGHT,loud:1.25,drum:[[0,1,.5],[2,0,.3],[4,1,.3],[5,0,.2],[6,1,.4],[8,0,.3],[10,1,.3],[11,0,.2]],bass:[0,3],
      lead:[[[0,5,3],[3,6,2],[5,5,1],[6,4,3],[9,3,3]],[[0,4,2],[2,5,1],[3,6,3],[6,7,2],[8,6,1],[9,5,3]],[[0,5,3],[3,6,2],[5,8,1],[6,7,3],[9,6,3]],[[0,6,2],[2,5,1],[3,4,3],[6,3,2],[8,4,1],[9,5,3]]],
      air:[[[0,8,5],[6,7,5]],[[0,9,5],[6,8,5]],[[0,10,5],[6,9,5]],[[0,8,5],[6,5,5]]]},
    harvest:{pulse:.17,scale:BRIGHT,drum:[[0,1,.6],[0,0,.3],[3,1,.4],[6,1,.5],[8,0,.4],[9,1,.4],[11,0,.2]],bass:[0,3],
      lead:[[[0,5,2],[2,6,1],[3,7,2],[5,6,1],[6,5,2],[8,4,1],[9,5,3]],[[0,7,2],[2,8,1],[3,7,2],[5,6,1],[6,7,3],[9,6,2],[11,5,1]],[[0,5,2],[2,6,1],[3,7,2],[5,8,1],[6,10,2],[8,8,1],[9,7,3]],[[0,8,2],[2,7,1],[3,6,2],[5,5,1],[6,4,2],[8,3,1],[9,5,3]]],
      air:[[[0,10,10]],[[0,8,10]],[[0,10,10]],[[0,7,4],[6,5,5]]]},
    dusk:{pulse:.3,scale:DARK,loud:1.6,drum:[[0,1,.3],[6,0,.15]],bass:[0,3],
      lead:[[[0,5,4],[4,6,2],[6,7,6]],[[0,8,3],[3,7,3],[6,6,2],[8,5,4]],[[0,7,4],[4,8,2],[6,9,6]],[[0,8,3],[3,7,1],[4,6,2],[6,5,6]]],
      air:[[[6,10,5]],[[8,7,3]],[[6,12,5]],[[6,8,5]]]},
    night:{pulse:.14,scale:DARK,battle:1,drum:[[0,1,.7],[2,0,.3],[3,1,.45],[5,0,.3],[6,1,.6],[8,0,.4],[9,1,.45],[10,0,.25],[11,0,.35]],
      vamp:[[0,0],[3,2],[6,3],[9,2]],
      lead:[[[0,5,3],[3,7,2],[5,6,1],[6,5,3],[9,4,3]],[[0,7,2],[2,8,1],[3,9,3],[6,8,2],[8,7,1],[9,5,3]],[[0,9,3],[3,10,3],[6,9,2],[8,8,1],[9,7,3]],[[0,8,2],[2,7,1],[3,5,3],[6,4,2],[8,3,1],[9,5,3]]]},
    boss:{pulse:.118,scale:DARK,battle:2,drum:[[0,1,.8],[1,0,.25],[2,0,.35],[3,1,.5],[5,0,.35],[6,1,.7],[7,0,.25],[8,0,.4],[9,1,.5],[10,0,.3],[11,0,.4]],
      vamp:[[0,0],[2,0],[3,2],[6,3],[8,3],[9,1]],
      lead:[[[0,10,3],[3,9,2],[5,8,1],[6,7,3],[9,8,3]],[[0,7,2],[2,8,1],[3,10,3],[6,12,5]],[[0,12,2],[2,10,1],[3,9,3],[6,8,2],[8,7,1],[9,5,3]],[[0,7,3],[3,6,3],[6,5,6]]]}
  };
  // How much is going on, from 0 (quiet) to 1. The music follows it bar by bar: foes at the gate, a cracked
  // wall, a full field; by day, the festival and the last seconds before the sun goes down.
  function heat(){
    if(S.phase==='combat'){
      const live=(S.battle?.enemies||[]).filter(e=>e.hp>0&&!e.gone),near=live.reduce((m,e)=>Math.max(m,clip((640-e.x)/330,0,1)),0);
      return clip(.5*near+.35*clip(live.length/9,0,1)+.5*clip(1.3-1.9*(S.wall||0)/(S.maxWall||1),0,1),0,1);
    }
    if(S.phase!=='prep'||S.day.stage!=='harvest'||Weather.preparing())return 0;
    return Joy.fever()?1:clip((Joy.DUSK+4-Weather.remaining())/11,0,1);
  }
  // Drums stay in the middle; strings sit a little to the left and the wind instruments to the right.
  function bar(tune,n,t,centre,hot=0,p=tune.pulse){
    const sc=tune.scale,part=n%4,pass=Math.floor(n/4),at=k=>t+k*p,out=centre.left||centre,wind=centre.right||centre;
    const push=tune.battle?.62+.6*hot:1;
    tune.drum.forEach(([k,low,v])=>{if(tune.battle===1&&hot<.18&&v<.4)return;low?kung(centre,at(k),v*push*(tune.battle?.27:.2)):deok(centre,at(k),v*push*(tune.battle?.2:.12));});
    if(!tune.battle&&hot>.35){
      [0,3,6,9].forEach(k=>kung(centre,at(k),.07+.08*hot));[1,2,4,5,7,8,10,11].forEach(k=>deok(centre,at(k),.02+.05*hot));
      if(hot>.8)clang(centre,t,.022);
    }
    if(tune.battle){
      drone(centre,sc[0]/2,t,p*11,.075);
      if(tune.battle>1&&part%2)drone(centre,sc[0]/2*1.0595,at(6),p*5,.05);
      tune.vamp.forEach(([k,s])=>pluck(out,sc[s],at(k),.085+.04*hot,.35));
      if(n%8===0)gong(centre,t,tune.battle>1?.16:.11,sc[0]/2);
      if(tune.battle>1&&part===0||hot>.75&&part%2===0)clang(centre,t,.035);
      // The reed answers every other bar on a quiet night, every bar once the gate is in danger, and never rests
      // against a boss. At the worst of it a flute doubles the line an octave up.
      if(tune.battle>1||n%2===0||hot>.55)tune.lead[tune.battle>1?part:Math.floor(n/2)%4].forEach(([k,s,len])=>{
        reed(wind,sc[s],at(k),len*p*.8,.05);if(hot>.7&&s+5<sc.length)flute(wind,sc[s+5],at(k),len*p*.6,.026);
      });
      return;
    }
    tune.bass.forEach((s,i)=>pluck(out,sc[s]/2,at(i*6),.1,1.4));
    if(tune.open){if(part===0)gong(centre,t,.1,sc[0]/2);drone(centre,sc[0]/2,t,p*10,.035);}
    tune.lead[part].forEach(([k,s,len],i)=>{
      // Every other pass, the phrase is answered a step higher on its last note, so the loop does not sound mechanical.
      const lift=pass%2&&part===1&&i===tune.lead[part].length-1?1:0;
      pluck(out,sc[s+lift],at(k),.15,Math.max(.6,len*p*1.5));
    });
    if(pass%2||tune.open)tune.air[part].forEach(([k,s,len])=>flute(wind,sc[s],at(k),len*p,.05));
  }
  function wanted(){
    if(typeof S==='undefined'||!S||!S.day||!musicOn())return null;
    if(typeof TitleScreen!=='undefined'&&TitleScreen.open()||typeof Ceremony!=='undefined'&&Ceremony.kind()==='home')return 'title';
    if(S.phase==='loss')return null;
    if(typeof Ceremony!=='undefined'&&Ceremony.kind()==='brew')return 'dusk';
    if(S.phase==='combat')return (S.battle?.enemies||[]).some(e=>e.boss&&e.hp>0&&!e.gone)?'boss':'night';
    if(S.phase==='prep')return S.day.stage==='harvest'?'harvest':S.day.stage==='camp'?'dusk':'day';
    return 'day';
  }
  function fade(node,to,time){const t=ctx.currentTime;node.gain.cancelScheduledValues(t);node.gain.setTargetAtTime(to,t,time);}
  function conduct(){
    const next=wanted();
    if(next!==scene){
      if(sceneOut){const old=sceneOut;fade(old,0,.25);setTimeout(()=>{try{old.disconnect()}catch{}},5000);}
      scene=next;sceneOut=null;
      if(next){
        sceneOut=ctx.createGain();sceneOut.gain.value=0;fade(sceneOut,TUNES[next].loud||1,.35);sceneOut.connect(musicBus);barAt=ctx.currentTime+.12;barNo=0;warmth=0;
        if(ctx.createStereoPanner)for(const [side,at] of [['left',-.3],['right',.34]]){const pan=ctx.createStereoPanner();pan.pan.value=at;pan.connect(sceneOut);sceneOut[side]=pan;}
      }
    }
    if(!scene)return;
    const tune=TUNES[scene];
    while(barAt<ctx.currentTime+.3){
      const now=heat();warmth=now>warmth?now:warmth+(now-warmth)*.35;
      const p=tune.pulse*(tune.battle?1-.06*warmth:1-.12*warmth);
      try{bar(tune,barNo,barAt,sceneOut,warmth,p)}catch{}barNo++;barAt+=p*12;
    }
  }
  // Events the game does not announce through sfx() are read from the state, so game logic stays untouched.
  function watch(){
    if(typeof S==='undefined'||!S||!S.day)return;
    if(typeof TitleScreen!=='undefined'&&TitleScreen.open()){seen=null;return;}
    const boss=S.phase==='combat'&&(S.battle?.enemies||[]).some(e=>e.boss&&e.hp>0&&!e.gone);
    const now={wave:S.wave,phase:S.phase,stage:S.day.stage,kills:S.kills,wall:S.wall,gold:S.gold,boss},was=seen;seen=now;
    if(!was||now.kills<was.kills||now.wave<was.wave)return;
    if(now.phase!==was.phase){if(now.phase==='loss')play('loss');else if(now.phase==='victory')play('victory');}
    if(boss&&!was.boss)play('boss');
    if(now.kills>was.kills)play(was.boss&&!boss?'bossdown':'kill');
    if(was.phase==='combat'&&now.wall<was.wall)play('hit');
    const quiet=ctx.currentTime-lastClear>1.5;
    if(now.phase==='prep'&&was.phase==='prep'){
      if(now.stage!==was.stage&&quiet)play('stage');
      else if(now.gold-was.gold>=3&&quiet)play('coin');
    }
  }
  function beat(){
    if(!ctx||ctx.state!=='running')return;
    try{
      master.gain.setTargetAtTime(level(),ctx.currentTime,.05);
      // Music steps back while the game is paused or a sheet covers the field.
      musicBus.gain.setTargetAtTime(typeof paused==='function'&&paused()?MUSIC*.45:MUSIC,ctx.currentTime,.3);
      watch();conduct();
    }catch{}
  }
  // Browsers only allow sound after a touch or key press, so the first one starts the engine.
  function unlock(){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC||meta().mute||(!sfxOn()&&!musicOn()))return;
    try{
      if(!ctx){graph(new AC());timer=setInterval(beat,110);}
      if(ctx.state!=='running'&&!document.hidden)ctx.resume().catch(()=>{});
    }catch{}
  }
  function rest(){if(!ctx)return;if(document.hidden)ctx.suspend().catch(()=>{});else if(!meta().mute)ctx.resume().catch(()=>{});}
  function tapped(e){
    unlock();
    if(!ctx||ctx.currentTime-lastPlay<.06||!e.target?.closest?.('button,[role=button],summary'))return;
    play('tap');
  }
  function init(){
    document.addEventListener('pointerdown',unlock,{passive:true});
    document.addEventListener('keydown',unlock);
    document.addEventListener('click',tapped);
    document.addEventListener('visibilitychange',rest);
  }
  function flip(key){
    const m=meta();
    if(key==='volume')m.volume=(m.volume??2)%3+1;
    else if(key==='mute')m.mute=!m.mute;
    else m[key]=m[key]===false;
    unlock();if(ctx&&m.mute)beat();
    if(key!=='music')play('coin');
  }
  function settings(){
    const m=meta(),row=(name,call,text)=>'<div class="settingsRow"><b>'+name+'</b><button onclick="'+call+'">'+text+'</button></div>';
    return row('모든 소리',"soundSwitch('mute')",m.mute?'소리 꺼짐':'소리 켜짐')+row('효과음',"soundSwitch('sound')",m.sound!==false?'소리 켜짐':'소리 꺼짐')+row('배경음',"soundSwitch('music')",m.music!==false?'음악 켜짐':'음악 꺼짐')+row('음량',"soundSwitch('volume')",VOLUME_NAMES[(m.volume??2)-1]||'보통');
  }
  // Renders a tune or an effect without speakers, for automated level checks.
  async function preview(name,seconds=8,hot=0){
    const live=[ctx,master,sfxBus,musicBus,grain,scene,sceneOut];
    const off=new OfflineAudioContext(1,Math.ceil(seconds*44100),44100);
    graph(off);master.gain.value=1;
    if(TUNES[name])for(let n=0,t=.05;t<seconds;n++,t+=TUNES[name].pulse*12)bar(TUNES[name],n,t,musicBus,hot);
    else FX[name][1](sfxBus,.05);
    [ctx,master,sfxBus,musicBus,grain,scene,sceneOut]=live;
    return (await off.startRendering()).getChannelData(0);
  }
  return {init,play,unlock,flip,settings,preview,muted:()=>!!meta().mute,effects:Object.keys(FX),tunes:Object.keys(TUNES),wave:ringing,RATE};
})();

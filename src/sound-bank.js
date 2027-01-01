/* The recordings behind src/audio.js: real instruments, foley and beds of air, all CC0 (docs/sound-sources.json).
   scripts/sound_pack.py cuts and packs them. Nothing here is needed to play: until a pack has arrived, or if it
   never does, src/audio.js synthesises the same sounds. */
const SoundBank=(()=>{
  const PACKS={fx:'@@asset(src/assets/sound/fx.pack)@@',foes:'@@asset(src/assets/sound/foes.pack)@@',music:'@@asset(src/assets/sound/music.pack)@@',air:'@@asset(src/assets/sound/air.pack)@@'};
  const files={},bank={},last={},tries={},settled={};
  let voices=0;
  const MOST=30;
  async function bytes(source){
    if(source.startsWith('data:')){
      const text=atob(source.slice(source.indexOf(',')+1)),out=new Uint8Array(text.length);
      for(let i=0;i<text.length;i++)out[i]=text.charCodeAt(i);
      return out.buffer;
    }
    const answer=await fetch(source);if(!answer.ok)throw Error('sound pack '+answer.status);
    return answer.arrayBuffer();
  }
  function fetchPack(name){
    if(!files[name]){
      files[name]=bytes(PACKS[name]).then(data=>{
        const view=new DataView(data),size=view.getUint32(4,true);
        if(view.getUint32(0)!==0x42535031)throw Error('not a sound pack');
        return {data,from:8+size,clips:JSON.parse(new TextDecoder().decode(new Uint8Array(data,8,size))).clips};
      });
      files[name].catch(()=>{files[name]=null;});
    }
    return files[name];
  }
  // Older Safari only knows the callback form, newer browsers only need the promise.
  const decode=(ctx,data)=>new Promise((done,fail)=>{const p=ctx.decodeAudioData(data,done,fail);if(p&&p.catch)p.then(done,fail);});
  async function clip(ctx,pack,[at,size,hz]){
    const buffer=await decode(ctx,pack.data.slice(pack.from+at,pack.from+at+size));
    // MP3 puts about 25 ms of silence in front of every clip, and browsers differ in how much of it they remove.
    const d=buffer.getChannelData(0),span=Math.min(d.length,Math.floor(buffer.sampleRate*.12));let top=0,first=0;
    for(let i=0;i<d.length;i+=3)top=Math.max(top,Math.abs(d[i]));
    while(first<span&&Math.abs(d[first])<top*.03)first++;
    return {buffer,hz,start:first<span?Math.max(0,first/buffer.sampleRate-.003):0};
  }
  // Decodes a whole pack in the background, one clip after another. Resolves to true once everything is in.
  async function load(ctx,name){
    if(settled[name]===true)return true;
    if((tries[name]||0)>2)return false;
    tries[name]=(tries[name]||0)+1;
    try{
      const pack=await fetchPack(name),small=(navigator.deviceMemory||4)<=2&&window.OfflineAudioContext?new OfflineAudioContext(1,1,24000):ctx;
      for(const [group,list] of Object.entries(pack.clips)){
        if(bank[group])continue;
        const made=[];for(const entry of list)made.push(await clip(small,pack,entry));
        bank[group]=made;
      }
      files[name]=null;settled[name]=true;return true;
    }catch{settled[name]=false;return false;}
  }
  // A bed of air is half a minute of stereo sound, so only the ones in use are kept decoded.
  async function bed(ctx,name){
    if(bank[name])return bank[name][0];
    try{const pack=await fetchPack('air'),made=await clip(ctx,pack,pack.clips[name][0]);bank[name]=[made];return made;}catch{return null;}
  }
  function drop(name){delete bank[name];}
  const has=(...groups)=>groups.every(g=>bank[g]);
  function start(ctx,out,item,t,rate,gain,o){
    const src=ctx.createBufferSource(),amp=ctx.createGain(),whole=(item.buffer.duration-item.start)/rate,rest=[amp];
    src.buffer=item.buffer;src.playbackRate.setValueAtTime(rate,t);
    const len=Math.min(whole-.005,o.len||whole),out2=Math.min(o.release??.08,len*.6);
    if(o.attack){amp.gain.setValueAtTime(.0001,t);amp.gain.linearRampToValueAtTime(gain,t+o.attack);}else amp.gain.setValueAtTime(gain,t);
    if(len<whole-.01){amp.gain.setValueAtTime(gain,t+Math.max(o.attack||0,len-out2));amp.gain.linearRampToValueAtTime(.0001,t+len);}
    if(o.sway){ // a hand that presses or a breath that swells: the pitch moves a little, late in the note
      const lfo=ctx.createOscillator(),depth=ctx.createGain();lfo.frequency.value=o.swayRate||5;
      depth.gain.setValueAtTime(0,t+.18);depth.gain.linearRampToValueAtTime(rate*o.sway,t+.55);
      lfo.connect(depth);depth.connect(src.playbackRate);lfo.start(t);lfo.stop(t+len+.03);rest.push(lfo,depth);
    }
    let tail=amp;
    if(o.cut){tail=ctx.createBiquadFilter();tail.type=o.filter||'lowpass';tail.frequency.value=o.cut;amp.connect(tail);rest.push(tail);}
    src.connect(amp);tail.connect(out);src.start(t,item.start);src.stop(t+len+.02);
    // What is only booked for later does not take a place from what sounds now.
    const now=t-ctx.currentTime<.4;if(now)voices++;
    src.onended=()=>{if(now)voices=Math.max(0,voices-1);try{src.disconnect();rest.forEach(n=>n.disconnect());}catch{}};
  }
  // The same take played backwards swells instead of fading: it ends at t, where the blow falls.
  function swell(ctx,out,item,t,rate,gain,o){
    const b=item.buffer,end=b.duration-item.start,len=Math.min(o.len||end,end/rate-.01);
    if(!item.back){
      item.back=ctx.createBuffer(b.numberOfChannels,b.length,b.sampleRate);
      for(let c=0;c<b.numberOfChannels;c++)item.back.getChannelData(c).set(b.getChannelData(c).slice().reverse());
    }
    start(ctx,out,{buffer:item.back,start:end-len*rate},Math.max(0,t-len),rate,gain,{...o,len,attack:len*.6,release:.03});
  }
  // One take out of several, never the same twice running, each time a touch different in pitch and weight.
  function hit(ctx,out,group,t,o={}){
    const list=bank[group];if(!list)return false;
    if(voices>MOST&&!o.must)return true;
    let k=Math.floor(Math.random()*list.length);if(list.length>1&&k===last[group])k=(k+1)%list.length;last[group]=k;
    const loose=o.loose??.05,rate=(o.rate||1)*(1+(Math.random()*2-1)*loose);
    (o.back?swell:start)(ctx,out,list[k],t,rate,(o.gain??.5)*(.88+Math.random()*.24),o);
    return true;
  }
  // A note: the recording nearest in pitch, played a little faster or slower to land exactly on f.
  function note(ctx,out,group,f,t,o={}){
    const list=bank[group];if(!list)return false;
    let best=list[0],far=99;for(const item of list){const d=Math.abs(Math.log2(f/item.hz))+Math.random()*.001;if(d<far){far=d;best=item;}}
    start(ctx,out,best,t,f/best.hz,o.gain??.5,o);
    return true;
  }
  return {load,bed,drop,has,hit,note,fetch:name=>fetchPack(name).catch(()=>null),settled:name=>name in settled,sources:Object.values(PACKS),
    groups:()=>Object.keys(bank),voices:()=>voices,quiet(run){const kept=voices;voices=0;try{return run();}finally{voices=kept;}}};
})();

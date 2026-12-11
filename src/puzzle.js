/* 한약BANG! 2 · 약재 퍼즐. Stable state and animation frames are kept separate. */
globalThis.Puzzle = (() => {
  'use strict';
  const N = 7, SIZE = N*N, LIMIT = 16;
  const cell = (h,s='') => ({h,s});
  const copy = board => board.map(p=>cell(p.h,p.s));
  const adjacent = (a,b) => Number.isInteger(a) && Number.isInteger(b) && a>=0 && b>=0 && a<SIZE && b<SIZE && Math.abs(a%N-b%N)+Math.abs(Math.floor(a/N)-Math.floor(b/N))===1;
  function probabilities(keys, weights={}) {
    const values=keys.map(k=>Math.max(.001,Number(weights[k])||1));
    const low=Math.min(.08,1/keys.length), high=Math.max(.30,1/keys.length);
    let left=0, right=1;
    const total=m=>values.reduce((n,v)=>n+Math.max(low,Math.min(high,v*m)),0);
    while(total(right)<.999999999 && right<1e9) right*=2;
    for(let i=0;i<37;i++) {const mid=(left+right)/2;if(total(mid)<1)left=mid;else right=mid;}
    const scale=(left+right)/2;
    return Object.fromEntries(keys.map((k,i)=>[k,Math.max(low,Math.min(high,values[i]*scale))]));
  }
  function pick(choices, odds, random) {
    let roll=random()*choices.reduce((n,k)=>n+odds[k],0);
    for(const k of choices) {roll-=odds[k]; if(roll<0)return k;}
    return choices[choices.length-1];
  }
  function groups(board) {
    const lines=[];
    function sweep(start,step) {
      for(let i=0;i<N;) {
        let end=i+1;
        while(end<N && board[start+i*step].h===board[start+end*step].h)end++;
        if(end-i>=3)lines.push({direction:step===1?'row':'col', ids:Array.from({length:end-i},(_,j)=>start+(j+i)*step)});
        i=end;
      }
    }
    for(let i=0;i<N;i++){sweep(i*N,1);sweep(i,N);}
    const out=[];
    for(const line of lines) {
      const connected=out.filter(g=>line.ids.some(i=>g.ids.has(i)));
      const g={ids:new Set(line.ids), dirs:new Set([line.direction]), longest:line.ids.length};
      for(const old of connected) {
        for(const i of old.ids)g.ids.add(i);
        for(const d of old.dirs)g.dirs.add(d);
        g.longest=Math.max(g.longest,old.longest);
        out.splice(out.indexOf(old),1);
      }
      out.push(g);
    }
    return out;
  }
  function lineLength(board,i,dx,dy) {
    const h=board[i].h;
    let n=1;
    for(const sign of [-1,1]) {
      let x=i%N+sign*dx,y=Math.floor(i/N)+sign*dy;
      while(x>=0 && x<N && y>=0 && y<N && board[y*N+x].h===h){n++;x+=sign*dx;y+=sign*dy;}
    }
    return n;
  }
  function moveValue(board,a,b) {
    if(!adjacent(a,b))return 0;
    if(board[a].s || board[b].s)return 10;
    if(board[a].h===board[b].h)return 0;
    [board[a],board[b]]=[board[b],board[a]];
    const result=Math.max(lineLength(board,a,1,0),lineLength(board,a,0,1),lineLength(board,b,1,0),lineLength(board,b,0,1));
    [board[a],board[b]]=[board[b],board[a]];
    return result>=3?result:0;
  }
  function moves(board) {
    const out=[];
    for(let a=0;a<SIZE;a++) for(const b of [a+1,a+N]) if(adjacent(a,b)) {
      const value=moveValue(board,a,b);
      if(value)out.push({a,b,value});
    }
    return out;
  }
  function fresh(keys,odds,random) {
    // A corner motif guarantees a legal move even for adversarial or constant RNG.
    const ordered=[...keys];
    for(let i=ordered.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[ordered[i],ordered[j]]=[ordered[j],ordered[i]];}
    const pattern={0:ordered[0],1:ordered[1],2:ordered[0],7:ordered[2],8:ordered[0],9:ordered[3]};
    const board=[];
    for(let i=0;i<SIZE;i++) {
      const choices=keys.filter(k=>(i%N<2 || board[i-1].h!==k || board[i-2].h!==k) && (i<N*2 || board[i-N].h!==k || board[i-N*2].h!==k));
      board.push(cell(pattern[i] || pick(choices,odds,random)));
    }
    // Reflect/rotate the motif so that its position does not give away every first move.
    const t=Math.floor(random()*8);
    return board.map((_,i)=>{let x=i%N,y=Math.floor(i/N);if(t&1)x=N-1-x;if(t&2)y=N-1-y;if(t&4)[x,y]=[y,x];return board[y*N+x];});
  }
  const stable=board=>!groups(board).length && !!moves(board).length;
  // A hint uses only the visible board. It never samples the next falling tiles.
  function clearSpecials(board,removed,forced,a,b,radius) {
    const triggers=new Set(),queue=[...removed];
    for(let j=0;j<queue.length && j<SIZE;j++){
      const i=queue[j],s=board[i].s;
      if(!s||triggers.has(i))continue;
      triggers.add(i);
      const wildKind=forced.includes(i)?board[i===a?b:a].h:board[i].h;
      for(let t=0;t<SIZE;t++){
        const dx=Math.abs(t%N-i%N),dy=Math.abs(Math.floor(t/N)-Math.floor(i/N));
        if((s==='row'&&dy===0)||(s==='col'&&dx===0)||(s==='wild'&&board[t].h===wildKind)||(s==='burst'&&Math.max(dx,dy)<=radius)){
          if(!removed.has(t)){removed.add(t);queue.push(t);}
        }
      }
    }
    return triggers;
  }
  function rankMoves(board,needs={},radius=1) {
    return moves(board).map(m=>{
      const {a,b}=m;
      [board[a],board[b]]=[board[b],board[a]];
      const lines=groups(board),forced=[a,b].filter(i=>board[i].s),removed=new Set(forced);
      for(const line of lines)for(const id of line.ids)removed.add(id);
      clearSpecials(board,removed,forced,a,b,radius);
      const yields={};
      for(const i of removed){const id=board[i].h;yields[id]=(yields[id]||0)+1;}
      [board[a],board[b]]=[board[b],board[a]];
      const supplied=Object.entries(yields).reduce((n,[id,k])=>n+Math.min(k,needs[id]||0),0);
      const longest=Math.max(0,...lines.map(g=>g.longest));
      const merit=7*supplied+removed.size+(longest>=5?6:longest===4?3:0);
      return {...m,merit,supplied};
    }).sort((a,b)=>b.merit-a.merit);
  }
  function reshuffle(board,keys,odds,random) {
    const temp=copy(board);
    for(let tries=0;tries<36;tries++){
      for(let i=SIZE-1;i>0;i--){const j=Math.floor(random()*(i+1));[temp[i],temp[j]]=[temp[j],temp[i]];}
      if(stable(temp))return temp;
    }
    const next=fresh(keys,odds,random);
    let at=0;
    for(const p of board)if(p.s){next[at].s=p.s;at++;}
    return next;
  }
  function settleMove(board,a,b,opts) {
    const {keys,random}=opts, odds=probabilities(keys,opts.weights);
    if(!moveValue(board,a,b))return {valid:false,board:copy(board),steps:[]};
    let cur=copy(board);
    [cur[a],cur[b]]=[cur[b],cur[a]];
    const swapped=copy(cur), steps=[], totals={};
    let forced=[a,b].filter(i=>cur[i].s), reshuffled=false;
    for(let depth=1;depth<=LIMIT;depth++){
      const found=groups(cur);
      if(!found.length && !forced.length)break;
      const removed=new Set(forced), born=new Map();
      for(const g of found) {
        g.ids.forEach(i=>removed.add(i));
        let special=g.dirs.size>1?'burst':g.longest>=5?'wild':g.longest===4?[...g.dirs][0]:'';
        if(!special && opts.bonusSpecialChance>0 && random()<Math.min(.65,opts.bonusSpecialChance))special=[...g.dirs][0];
        if(special) {
          const order=[...(depth===1?[b,a]:[]),[...g.ids][Math.floor(g.ids.size/2)],...g.ids];
          const at=order.find(i=>g.ids.has(i) && !cur[i].s);
          if(at!==undefined)born.set(at,special);
        }
      }
      const radius=1+Math.min(2,Math.max(0,Number(opts.specialRadius)||0));
      const triggers=clearSpecials(cur,removed,forced,a,b,radius);
      const harvested={};
      for(const i of removed) {const k=cur[i].h;harvested[k]=(harvested[k]||0)+1;totals[k]=(totals[k]||0)+1;}
      const next=Array(SIZE), falls=Array(SIZE).fill(0);
      for(let x=0;x<N;x++) {
        let y=N-1;
        for(let old=N-1;old>=0;old--) {
          const i=old*N+x;
          if(removed.has(i) && !born.has(i))continue;
          next[y*N+x]=cell(cur[i].h,born.get(i)||cur[i].s);
          falls[y*N+x]=y-old;y--;
        }
        const drop=y+1;
        for(;y>=0;y--){next[y*N+x]=cell(pick(keys,odds,random));falls[y*N+x]=drop;}
      }
      steps.push({depth,longest:found.reduce((n,g)=>Math.max(n,g.longest),0),removed:[...removed],triggered:[...triggers],harvested,board:copy(next),falls});
      cur=next;forced=[];
    }
    if(!stable(cur)){cur=reshuffle(cur,keys,odds,random);reshuffled=true;}
    return {valid:true,swapped,board:cur,steps,totals,reshuffled};
  }
  const KEYS=['당귀','황기','홍화','감초','작약','진피','생강'];
  const specialNames={row:'가로 풍년',col:'세로 풍년',burst:'꽃폭죽',wild:'만약채집'};
  const face=(x,y,space=12)=>'<g transform="translate('+x+' '+y+')" stroke="#352d29" stroke-width="2.15" stroke-linecap="round" fill="#352d29"><ellipse cx="'+(-space/2)+'" cy="0" rx="1" ry="1.9"/><ellipse cx="'+(space/2)+'" cy="0" rx="1" ry="1.9"/><path d="M-2 3.2 Q0 5.7 2.3 3.1" fill="none" stroke-width="1.4"/><path d="M-'+(space/2+5)+' 3 l3 0 M'+(space/2+2)+' 3 l3 0" stroke="#cf7a66" stroke-width="2.7"/></g>';
  const art=[
    // 당귀: branching ivory roots and broad ink-purple leaves.
    '<path d="M43 27 Q41 13 45 6 Q48 17 46 25 M43 20 Q35 9 28 10 Q28 18 40 22 M47 19 Q49 7 61 5 L59 12 Q56 19 47 21" fill="#a6aa80" stroke="#455340" stroke-width="2"/><path d="M30 11 q2 8 10 10 M59 7 q-5 7-10 11" fill="none" stroke="#e1ce9d" stroke-width="1"/><path d="M40 22 Q40 18 45 18 Q50 19 51 25 Q58 29 58 36 Q57 42 62 48 L69 56 Q61 54 56 49 L49 42 Q46 45 44 51 L42 62 Q38 59 39 50 L40 44 Q35 44 30 51 L22 57 Q21 54 26 47 L31 39 Q25 39 22 43 L16 45 Q17 41 24 35 Q29 31 34 31 Q34 25 40 22Z" fill="#e3c498"/><path d="M39 24 q5-3 10 0 M36 27 q4-2 6-2 M25 37 l5-2 M53 43 l5 9 M43 48 l-2 8" fill="none" stroke="#99775b" stroke-width="1.05"/><path d="M38 29 Q40 25 45 26" fill="none" stroke="#fff0c7" stroke-width="2.5"/>'+face(44,34,12),
    // 황기: golden root with a papery cross-section, tiny leaflets.
    '<path d="M51 26 Q63 19 68 9 M57 19 Q62 18 66 18 M61 16 Q61 9 63 7" fill="none" stroke="#76865a" stroke-width="2.3"/><path d="M56 20 Q51 10 52 8 Q60 9 60 17 M63 17 Q67 11 75 11 Q72 17 64 18 M65 12 Q66 6 69 4 Q72 9 68 13" fill="#a1af68" stroke="#4a6043" stroke-width="1.3"/><path d="M18 54 Q23 50 29 43 L43 22 Q49 14 57 18 Q64 21 62 29 Q58 38 42 46 L32 51 L29 55 L23 55 L18 59 L20 55Z" fill="#ddb268"/><path d="M46 22 Q50 15 57 18 Q64 21 61 27 Q58 33 50 31 Q44 29 46 22Z" fill="#ecd092"/><path d="M50 24 q1-5 6-3 q5 2 2 6 q-3 3-7 0z" fill="#c3904f" stroke="#ac814e" stroke-width="1"/><path d="M25 51 l10-6 M31 44 l8-10 M43 43 l9-6 M38 45 l4-3" fill="none" stroke="#a97d50" stroke-width="1.2"/><path d="M47 22 l3-3" stroke="#fff0b6" stroke-width="2.2"/>'+face(41,35,10),
    // 홍화: serrated safflower, dark bracts and an orange-red flower crown.
    '<path d="M45 52 q0 5 4 10 M45 53 Q35 56 28 52 Q28 48 39 49" fill="#a1a476" stroke="#53634a" stroke-width="2"/><path d="M30 39 Q24 35 23 27 L31 30 Q23 20 27 14 L35 20 Q29 10 34 8 L40 18 Q40 9 43 4 L47 17 Q51 8 55 7 L53 20 Q58 12 65 13 L60 24 L67 20 Q65 30 56 37Z" fill="#d76c4d"/><path d="M33 29 Q29 23 30 19 L38 25 L35 15 Q40 18 43 27 Q43 16 46 14 L48 26 Q54 17 57 18 L55 29 L61 25 L56 35 L37 37Z" fill="#ee9b54" stroke="#a4503c" stroke-width="1.3"/><path d="M38 32 l-6-9 m11 9 l-3-10 m8 11 l1-11 m2 12 l6-8" fill="none" stroke="#ffca78" stroke-width="1.45"/><path d="M29 30 Q33 34 36 34 L36 30 L43 36 L48 31 L50 34 L57 29 L57 34 L64 30 Q60 39 58 45 Q56 53 48 55 Q39 56 34 49 Q30 43 29 30Z" fill="#8a9b65"/><path d="M33 39 l4 4 M55 46 l-3 4 M39 50 l3 3" fill="none" stroke="#65724b" stroke-width="1.15"/>'+face(45,42,12),
    // 감초: cross-cut licorice roots, ringed bark and a tiny two-leaf sprig.
    '<path d="M53 25 Q55 15 64 9 M58 18 Q65 16 69 18 M57 19 Q53 16 53 11" fill="none" stroke="#cad29b" stroke-width="1.8"/><path d="M60 16 Q60 7 69 5 Q70 12 61 17 M57 18 Q49 15 48 8 Q55 8 58 15" fill="#9caf79" stroke="#516a49" stroke-width="1.5"/><path d="M38 34 Q41 22 53 20 Q62 17 68 25 Q71 30 66 35 L53 45Z" fill="#946344"/><ellipse cx="55" cy="28" rx="11.5" ry="8.7" transform="rotate(-20 55 28)" fill="#ddad6a"/><path d="M48 29 Q50 22 56 23 Q64 23 62 28 Q60 32 55 32Z" fill="none" stroke="#b37c4e" stroke-width="1.2"/><path d="M24 37 Q29 28 39 28 Q48 27 52 34 Q56 41 50 49 Q43 58 33 58 Q23 57 20 49 Q18 45 24 37Z" fill="#a67551"/><ellipse cx="35" cy="44" rx="14.9" ry="12.5" transform="rotate(-22 35 44)" fill="#e3b778"/><path d="M25 43 Q26 37 33 35 Q39 32 43 35 M24 49 l4 3 M38 54 l5-3 M51 39 l1-3 M48 49 l3-4" fill="none" stroke="#b98655" stroke-width="1.25"/><path d="M25 40 l4-4" stroke="#ffe0a2" stroke-width="2.15"/>'+face(36,44,12),
    // 작약: layered peony bloom, with a curved root and two green leaves.
    '<path d="M46 47 Q45 56 39 62 Q48 61 52 49 M43 53 Q33 57 24 50 Q33 47 42 50 M53 49 Q57 39 66 38 Q64 46 55 51" fill="#90a478" stroke="#53694e" stroke-width="1.8"/><path d="M28 41 Q18 36 24 27 Q20 20 29 17 Q28 9 36 10 Q41 4 48 10 Q54 4 59 12 Q69 12 65 22 Q73 27 65 35 Q65 45 53 45 Q42 52 33 44Z" fill="#c78696"/><path d="M27 28 Q28 21 36 23 Q31 14 38 13 Q44 14 46 22 Q47 12 53 13 Q59 14 56 22 Q65 18 64 25 Q64 33 56 36 L36 37Z" fill="#e9a8ac" stroke="#a76d7c" stroke-width="1.5"/><path d="M29 33 Q33 29 39 32 Q38 23 43 22 Q48 20 51 28 Q58 23 60 29 Q62 39 53 43 Q47 48 39 44 Q30 45 29 33Z" fill="#f2bdba" stroke="#ad7984" stroke-width="1.45"/><path d="M27 24 q0-4 4-4 M35 15 q1-2 3-2 M59 16 l2 2" fill="none" stroke="#fbd4c5" stroke-width="2"/>'+face(46,34,11),
    // 진피: a bright, continuous spiral of tangerine peel.
    '<path d="M52 17 Q56 10 64 6 M56 13 Q55 7 60 5 Q63 9 59 13 M59 12 Q66 8 72 11 Q67 17 59 14" fill="#90a16c" stroke="#4b644c" stroke-width="1.7"/><path d="M25 31 Q22 20 36 16 Q50 11 59 18 Q70 26 63 35 Q60 39 53 40 Q64 46 58 53 Q52 62 35 58 Q27 55 29 51 Q40 56 47 50 Q51 47 44 45 L33 42 Q17 38 19 32 Q20 29 25 31Z" fill="#e9a459"/><path d="M28 29 Q26 23 36 20 Q50 15 57 22 Q61 25 59 29 Q55 33 48 34 Q35 35 28 29Z" fill="#eecb97"/><path d="M34 28 Q31 24 39 22 Q49 19 55 24 Q57 27 52 28 Q43 31 34 28Z" fill="#967455" stroke="#875e3f" stroke-width="1.3"/><path d="M24 35 Q29 38 37 39 M48 43 Q54 44 54 48 M34 55 q7 3 12 0" fill="none" stroke="#bb7948" stroke-width="1.2"/><path d="M25 24 q2-4 6-5 M56 19 l3 2" stroke="#ffe4a7" stroke-width="2.1"/>'+face(44,36,11),
    // 생강: jointed ginger rhizome, pale young bud and a teal leaf.
    '<path d="M54 24 Q55 16 60 12 Q62 6 57 6 Q50 7 50 16Z" fill="#b7b18b"/><path d="M53 18 Q46 12 46 6 Q51 7 54 13 M56 15 Q58 7 66 6 Q65 13 57 17" fill="#98ad87" stroke="#4e694d" stroke-width="1.4"/><path d="M21 37 Q16 32 21 26 Q26 20 31 25 L36 31 Q40 31 42 26 Q44 19 49 18 Q53 16 57 20 Q61 24 57 30 Q55 34 59 34 Q66 32 68 38 Q71 44 65 48 Q61 50 57 48 L53 47 Q51 49 53 54 Q53 61 47 61 Q42 60 41 55 Q41 50 38 48 Q36 49 32 53 Q25 57 20 53 Q15 49 19 44 L26 39Z" fill="#d6b28b"/><path d="M21 26 Q25 22 29 26 Q26 30 21 30Z M47 21 Q50 18 54 20" fill="#edcfa5" stroke="#a78364" stroke-width="1.15"/><path d="M27 37 q2-2 5-3 M29 40 q2-3 5-4 M48 29 l6 3 M47 31 l5 3 M53 43 l2-4 M23 48 q2 2 4 2 M43 53 l6-1" fill="none" stroke="#ac8968" stroke-width="1.05"/><path d="M18 47 l3-3 M44 25 l2-3" stroke="#f6d9af" stroke-width="2"/>'+face(41,41,12)
  ];
  const fallbackArt='<path d="M20 48 Q19 15 67 10 Q65 43 33 50 L24 55Z" fill="#a1ad7c"/><path d="M22 51 Q40 37 60 18 M34 41 l-1-12 M42 36 l13-3" fill="none" stroke="#647553" stroke-width="2"/>';
  function injectSymbols() {
    if(typeof document==='undefined' || !document.body || document.getElementById('hb-herb-symbols'))return;
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.id='hb-herb-symbols';svg.setAttribute('aria-hidden','true');
    svg.style.cssText='position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    svg.innerHTML='<defs>'+[...art,fallbackArt].map((d,i)=>'<symbol id="hb-herb-'+i+'" viewBox="13 1 63 63"><g stroke="#42382e" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round">'+d+'</g></symbol>').join('')+'</defs>';
    document.body.prepend(svg);
  }
  function icon(id) {
    const k=KEYS.indexOf(id);
    if(id==='생강'||(k<0&&IngredientStock.known(id)))return IngredientView.icon(id);
    injectSymbols();
    return '<svg class="herb-illustration" viewBox="13 1 63 63" aria-hidden="true" focusable="false"><use href="#hb-herb-'+(k<0?art.length:k)+'"/></svg>';
  }
  const randomUnit=()=>typeof rng==='function'?rng():Math.random();
  const liveKeys=()=>S.day?.harvest?.pool||KEYS;
  const liveWeights=()=>typeof Economy!=='undefined' && Economy.weights?Economy.weights():{};
  function rules(){
    const r=typeof puzzleRules==='function'?(puzzleRules()||{}):{};
    return {...r,bonusSpecialChance:(r.bonusSpecialChance||0)+(typeof Weather!=='undefined'?Weather.rules():0)};
  }
  const validBoard=board=>Array.isArray(board)&&board.length===SIZE&&board.every(p=>p&&IngredientStock.known(p.h)&&(S.day?.stage!=='harvest'||liveKeys().includes(p.h))&&(!p.s||specialNames[p.s]));
  const LINK_WINDOW=5;
  let mount=null,boundState=null,slots=[],selected=-1,hinted=[],hintToken=0,busy=null,timers=new Set(),shown=null,gesture=null;
  let meter=null,meterKey='',idle=0;
  function later(fn,ms) {const id=setTimeout(()=>{timers.delete(id);fn();},ms);timers.add(id);}
  function releaseGesture(){
    if(gesture){slots[gesture.i]?.classList.remove('hb-pressed');gesture=null;}
  }
  function stopVisuals() {
    for(const id of timers)clearTimeout(id);
    timers.clear();busy=null;shown=null;hinted=[];hintToken++;selected=-1;releaseGesture();idle=0;meterKey='';
    if(mount){mount.removeAttribute('data-note');mount.classList.remove('hb-chain','hb-shuffle');}
  }
  function ensureState() {
    if(!validBoard(S.puzzle)){S.puzzle=fresh(liveKeys(),probabilities(liveKeys(),liveWeights()),randomUnit);return;}
    if(S.puzzle!==shown && (!busy || busy.board!==S.puzzle) && !stable(S.puzzle)){
      S.puzzle=reshuffle(S.puzzle,liveKeys(),probabilities(liveKeys(),liveWeights()),randomUnit);
    }
  }
  function playing(){return S.phase==='prep' && S.day?.stage==='harvest' && S.day.harvest?.work>0 && !Weather.preparing() && (typeof paused!=='function'||!paused());}
  function allowed(){return !busy&&playing();}
  function needsForRecipe(wanted){
    const name=S.day?.formula?.base,cost=typeof Rx!=='undefined'?Rx.materialCost(name):null;
    const needs={};
    if(cost)for(const [herb,amount] of Object.entries(cost))needs[herb]=Math.max(0,amount-(S.inventory[herb]||0));
    if(Array.isArray(wanted))return Object.fromEntries(wanted.map(h=>[h,needs[h]||1]));
    return wanted||needs;
  }
  function paintMeter(){
    const h=S.day?.harvest;if(!h||S.day.stage!=='harvest')return;
    if(!meter){
      meter=document.querySelector('.puzzleFoot > span');if(!meter)return;
      meter.classList.add('hb-rhythm');meter.innerHTML='<b>속수확</b><i aria-hidden="true"><s></s><s></s><s></s></i><span></span>';
    }
    const count=h.linkCount||0,time=Math.ceil(h.linkLeft||0);
    const key=[count,time,h.linkNote||''].join('|');if(meterKey===key)return;meterKey=key;
    meter.dataset.count=String(count);
    const msg=count?'다음 성공까지 '+time+'초':h.linkNote||'5초 내 3수 → 줄 수확';
    meter.lastElementChild.textContent=msg;
    meter.setAttribute('aria-label','속수확 '+count+'회. '+msg+'. 세 번 이으면 교환 방향으로 줄 수확 약재가 생깁니다.');
  }
  function updateLink(result,a,b,automatic){
    const h=S.day.harvest;
    if(automatic||!result.valid){
      h.linkCount=0;h.linkLeft=0;
      h.linkNote=automatic?'손으로 3수 이으면 줄 수확':'다시 3수 이으면 줄 수확';
      paintMeter();return;
    }
    h.linkCount=(h.linkLeft>0?h.linkCount||0:0)+1;h.linkLeft=LINK_WINDOW;h.linkNote='';
    if(h.linkCount===3){
      h.linkCount=0;h.linkLeft=0;
      // Prefer the destination, then the source, then the nearest ordinary herb.
      const dist=i=>Math.abs(i%N-b%N)+Math.abs(Math.floor(i/N)-Math.floor(b/N));
      const ids=[b,a,...Array.from({length:SIZE},(_,i)=>i).sort((x,y)=>dist(x)-dist(y))];
      const at=ids.find(i=>!result.board[i].s);
      if(at!==undefined){
        const special=Math.floor(a/N)===Math.floor(b/N)?'row':'col';
        result.board[at]=cell(result.board[at].h,special);
        result.linkAt=at;h.linkNote=(special==='row'?'가로':'세로')+' 약재 생성';
        h.linkAwards=(h.linkAwards||0)+1;
      }
    }
    paintMeter();
  }
  function tick(dt){
    if(!allowed()||!(dt>0))return;
    const h=S.day.harvest;
    if(h.linkLeft>0){
      h.linkLeft=Math.max(0,h.linkLeft-dt);
      if(!h.linkLeft){h.linkCount=0;h.linkNote='다시 3수 이으면 줄 수확';}
    }
    paintMeter();
    if(S.mode!=='auto'&&selected<0&&!gesture){
      idle+=dt;
      if(idle>=5.5&&!hinted.length){idle=0;hint();}
    }
  }
  function paint(board,classes={},falls) {
    if(!mount||!board)return;
    for(let i=0;i<SIZE;i++){
      const tile=slots[i],p=board[i],k=liveKeys().indexOf(p.h);
      if(S.day?.harvest?.pool)tile.dataset.palette=String(k);
      else delete tile.dataset.palette;
      const key=p.h+p.s;
      const displayChanged=tile.dataset.key!==key;
      if(displayChanged){
        tile.dataset.key=key;
        tile.dataset.crop=p.h;
        const glyph={row:'↔',col:'↕',wild:'✧',burst:'✳'}[p.s]||'';
        tile.innerHTML=icon(p.h)+'<span class="hb-name">' +IngredientStock.shortName(p.h)+'</span>'+(glyph?'<span class="hb-special" aria-hidden="true">'+glyph+'</span>':'');
      }
      const terrain=typeof Weather!=='undefined'?Weather.terrain(i):'';
      if(displayChanged||tile.dataset.terrain!==terrain){
        tile.dataset.terrain=terrain;
        tile.title=terrain?(Weather.terrainNames[terrain]+' · '+p.h):p.h;
        tile.setAttribute('aria-label',(Math.floor(i/N)+1)+'행 '+(i%N+1)+'열 '+p.h+(p.s?' · '+specialNames[p.s]:'')+(terrain?' · '+Weather.terrainNames[terrain]:''));
      }
      const cls='hb-tile hb-k'+k+(p.s?' hb-powered':'')+(i===selected?' hb-chosen':'')+(hinted.includes(i)?' hb-hinted':'')+(classes[i]?' '+classes[i]:'')+(falls&&falls[i]?' hb-falling':'')+(typeof Muster!=='undefined'&&Muster.stamped(i)?' hb-stamp':'');
      if(tile.className!==cls)tile.className=cls;
      if(falls)tile.style.setProperty('--hb-distance',String(-Math.min(3,falls[i])*72)+'%');
      const isSelected=String(i===selected);
      if(tile.dataset.selected!==isSelected){tile.dataset.selected=isSelected;tile.setAttribute('aria-selected',isSelected);}
    }
  }
  function status(note,css) {
    if(!mount)return;
    if(note)mount.dataset.note=note;else mount.removeAttribute('data-note');
    mount.classList.toggle('hb-chain',css==='chain');mount.classList.toggle('hb-shuffle',css==='shuffle');
  }
  function flight(i,kind,depth) {
    if(!slots[i] || (typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches))return;
    const visible=r=>r&&r.height>=1&&r.bottom>0&&r.top<window.innerHeight;
    const bag=document.getElementById('harvestOrder')?.getBoundingClientRect();
    const hero=document.querySelector('#battleCanvas,#battle canvas,canvas')?.getBoundingClientRect();
    const end=depth>=3&&visible(hero)?hero:visible(bag)?bag:hero;
    if(!visible(end))return;
    const rect=slots[i].getBoundingClientRect();
    if(end.height<1 || rect.width<1)return;
    const e=document.createElement('span');e.className='hb-flight';e.setAttribute('aria-hidden','true');e.innerHTML=icon(kind);
    const x=rect.left+rect.width*.5,y=rect.top+rect.height*.45;
    Object.assign(e.style,{left:x+'px',top:y+'px'});
    e.style.setProperty('--hx',(end.left+end.width*(.21+(depth%3)*.08)-x)+'px');
    e.style.setProperty('--hy',(end.top+end.height*.70-y)+'px');
    document.body.append(e);
    e.addEventListener('animationend',()=>e.remove(),{once:true});
    setTimeout(()=>e.remove(),1000);
  }
  // A coin count rises from the middle of the cleared tiles, larger for deeper cascades.
  function coinPop(ids,n,depth){
    if(!mount||!ids.length)return;
    let x=0,y=0;for(const i of ids){x+=i%N;y+=Math.floor(i/N);}
    x=(x/ids.length+.5)/N*100;y=(y/ids.length+.5)/N*100;
    const e=document.createElement('span');e.className='hb-coin'+(depth>=3?' big':'');e.setAttribute('aria-hidden','true');
    e.textContent='+'+n+'냥';e.style.left=x+'%';e.style.top=y+'%';
    mount.append(e);e.addEventListener('animationend',()=>e.remove(),{once:true});setTimeout(()=>e.remove(),1400);
  }
  function present(result,a,b) {
    if(!mount)return;
    const active={board:S.puzzle,queue:null,landing:false};busy=active;
    const same=()=>busy===active && S.puzzle===active.board;
    const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    const v=(reduced ? .45 : 1)*(Number(S.speed)===2 ? .65 : 1)*(typeof Weather!=='undefined'?Weather.speed():1);
    mount.style.setProperty('--hb-tempo',String(v));
    const delay=(fn,ms)=>later(()=>{if(same())fn();},Math.round(ms*v));
    const ax=(b%N-a%N), ay=Math.floor(b/N)-Math.floor(a/N);
    for(const [i,m] of [[a,1],[b,-1]]){slots[i].style.setProperty('--hb-x',(100*ax*m)+'%');slots[i].style.setProperty('--hb-y',(100*ay*m)+'%');}
    if(!result.valid){
      paint(S.puzzle,{[a]:'hb-bounce',[b]:'hb-bounce'});
      delay(()=>{busy=null;paint(S.puzzle);},210);
      return;
    }
    const before=copy(result.swapped);[before[a],before[b]]=[before[b],before[a]];
    paint(before,{[a]:'hb-trade',[b]:'hb-trade'});
    function step(n) {
      if(n>=result.steps.length) {
        busy=null;shown=S.puzzle;paint(S.puzzle);
        if(active.queue&&playing()){
          const [from,to]=active.queue;exchange(from,to);return;
        }
        if(result.linkAt!==undefined){
          paint(S.puzzle,{[result.linkAt]:'hb-golden'});
          if(typeof haptic==='function')haptic('success');
          status('속수확 · 줄 약재','chain');later(()=>{if(!busy){status('');paint(S.puzzle);}},590);
        }else if(result.reshuffled){status('새 약재판','shuffle');later(()=>{if(!busy)status('');},650);}
        else status('');
        return;
      }
      const frame=result.steps[n], prev=n?result.steps[n-1].board:result.swapped;
      if(frame.depth>1)status(frame.depth+' 연쇄','chain');
      const cls={};for(const i of frame.removed)cls[i]='hb-harvest';
      paint(prev,cls);
      const first=frame.triggered[0]??frame.removed[0]; if(first!==undefined)flight(first,prev[first].h,frame.depth);
      if(frame.coins>0)coinPop(frame.removed,frame.coins,frame.depth);
      if(typeof sfx==='function')sfx('match');
      delay(()=>{
        active.landing=n===result.steps.length-1&&!result.reshuffled;
        // The final drop already shows the next playable board and can accept one new swipe.
        paint(active.landing?S.puzzle:frame.board,{},frame.falls);
        delay(()=>step(n+1),n<4?120:72);
      },n<4?115:70);
    }
    delay(()=>step(0),90);
  }
  function exchange(a,b,automatic=false) {
    if(!allowed() || !adjacent(a,b))return false;
    const result=settleMove(S.puzzle,a,b,{keys:liveKeys(),random:randomUnit,weights:liveWeights(),...rules()});
    selected=-1;hinted=[];hintToken++;idle=0;status('');
    updateLink(result,a,b,automatic);
    if(!automatic&&typeof haptic==='function')haptic(!result.valid?'invalid':result.steps.length>1?'combo':'match');
    if(result.valid){
      S.puzzle=result.board;shown=result.board;
      if(typeof Tactics!=='undefined')Tactics.onMove();
      if(typeof Weather!=='undefined')Weather.onMove();
      let momentBoard=result.swapped;
      for(const stage of result.steps){
        const amounts=typeof Weather!=='undefined'?Weather.resolveStage(stage,momentBoard):stage.harvested;
        momentBoard=stage.board;
        const bonus=stage.triggered.length && typeof Roster!=='undefined' && typeof Roster.mod==='function'?Number(Roster.mod('specialYield'))||0:0;
        for(const [id,n] of Object.entries(amounts))if(typeof harvest==='function'){
          const stored=harvest(id,n*(1+Math.max(0,bonus)));
          if(typeof Weather!=='undefined')Weather.record(id,stored);
        }
        if(typeof Purse!=='undefined')stage.coins=Purse.field(stage,automatic);
        if(typeof onCombo==='function')onCombo(stage.depth,stage.removed.length,automatic);
        Roster.relicHarvest(stage.depth,stage.triggered.length);
        if(typeof Muster!=='undefined')Muster.stamp(stage.removed);
      }
    }
    present(result,a,b);
    return result.valid;
  }
  function choose(i) {
    if(!playing()||(busy&&(!busy.landing||busy.queue)))return;
    idle=0;
    if(adjacent(selected,i)){
      if(busy){busy.queue=[selected,i];selected=-1;}
      else exchange(selected,i);
      return;
    }
    if(selected===i)selected=-1;
    else {selected=i;hinted=[];}
    // Keep the fall animation playing. Its final repaint preserves this selection.
    if(!busy)paint(S.puzzle);
  }
  function newBoard() {
    stopVisuals();
    S.puzzle=fresh(liveKeys(),probabilities(liveKeys(),liveWeights()),randomUnit);
    shown=S.puzzle;paint(S.puzzle);return S.puzzle;
  }
  function attach(host) {
    mount=host;host.classList.add('hb-board');host.setAttribute('role','grid');
    host.setAttribute('aria-label','약재 채집판. 두 이웃 약재를 차례로 누르거나 밀어서 교환합니다.');
    host.setAttribute('aria-rowcount',N);host.setAttribute('aria-colcount',N);
    const frag=document.createDocumentFragment();slots=[];
    for(let r=0;r<N;r++){
      const row=document.createElement('div');row.className='hb-row';row.setAttribute('role','row');
      for(let c=0;c<N;c++){
        const i=r*N+c,tile=document.createElement('button');
        tile.type='button';tile.dataset.index=i;tile.tabIndex=i?-1:0;tile.setAttribute('role','gridcell');tile.setAttribute('aria-rowindex',r+1);tile.setAttribute('aria-colindex',c+1);
        slots.push(tile);row.append(tile);
      }
      frag.append(row);
    }
    if(host.replaceChildren)host.replaceChildren(frag);else{host.textContent='';host.appendChild(frag);}
    const tileOf=e=>e.target.closest('button[data-index]');
    // During a deliberate tile swipe, keep legacy touch engines from consuming the next UI tap.
    host.addEventListener('touchmove',e=>{
      if(!gesture||e.touches.length!==1)return;
      const t=e.touches[0];
      if(Math.hypot(t.clientX-gesture.x,t.clientY-gesture.y)>=9&&e.cancelable)e.preventDefault();
    },{passive:false});
    host.addEventListener('pointerdown',e=>{
      const tile=tileOf(e);
      if(!tile||!playing()||(busy&&(!busy.landing||busy.queue))||e.button!==0||e.isPrimary===false)return;
      releaseGesture();idle=0;
      const rect=tile.getBoundingClientRect();
      gesture={i:Number(tile.dataset.index),x:e.clientX,y:e.clientY,pointer:e.pointerId,w:rect.width,h:rect.height,board:S.puzzle};
      tile.classList.add('hb-pressed');
      if(tile.setPointerCapture){try{tile.setPointerCapture(e.pointerId)}catch{/* A canceled pointer can no longer be captured. */}}
    });
    host.addEventListener('pointerup',e=>{
      const g=gesture;if(!g || e.pointerId!==g.pointer)return;releaseGesture();
      if(!playing()||g.board!==S.puzzle)return;
      const dx=e.clientX-g.x,dy=e.clientY-g.y;
      if(Math.abs(dx)>Math.max(8,g.w*.21)||Math.abs(dy)>Math.max(8,g.h*.21)){
        const target=g.i+(Math.abs(dx)/(g.w||1)>Math.abs(dy)/(g.h||1)?Math.sign(dx):Math.sign(dy)*N);
        if(!adjacent(g.i,target))return;
        if(busy){if(busy.landing&&!busy.queue)busy.queue=[g.i,target];}
        else exchange(g.i,target);
      }else choose(g.i);
    });
    const cancel=e=>{if(gesture?.pointer===e.pointerId)releaseGesture();};
    host.addEventListener('pointercancel',cancel);
    host.addEventListener('lostpointercapture',cancel);
    host.addEventListener('click',e=>{const tile=tileOf(e);if(tile && e.detail===0)choose(Number(tile.dataset.index));});
    host.addEventListener('keydown',e=>{
      const tile=tileOf(e);if(!tile)return;
      const i=Number(tile.dataset.index),off={ArrowLeft:-1,ArrowRight:1,ArrowUp:-N,ArrowDown:N}[e.key];
      if(off!==undefined){e.preventDefault();if(adjacent(i,i+off)){tile.tabIndex=-1;slots[i+off].tabIndex=0;slots[i+off].focus();}}
      if(e.key==='Escape'){selected=-1;paint(S.puzzle);}
    });
  }
  function init() {
    const host=document.getElementById('board');if(!host)return;
    if(boundState!==S){stopVisuals();boundState=S;}
    if(mount!==host){stopVisuals();attach(host);}
    ensureState();render();
  }
  function render() {
    if(!mount){if(document.getElementById('board'))init();return;}
    if(S.day?.stage!=='harvest'&&(busy||gesture||selected>=0||hinted.length||timers.size)){stopVisuals();}
    paintMeter();
    if(busy && busy.board===S.puzzle)return;
    if(busy)stopVisuals();
    ensureState();
    if(shown===S.puzzle && slots[0]?.dataset.key)return;
    shown=S.puzzle;paint(S.puzzle);
  }
  function hint() {
    if(!allowed())return false;
    const opts=rules(),options=rankMoves(S.puzzle,needsForRecipe(),1+Math.min(2,Math.max(0,Number(opts.specialRadius)||0)));
    if(!options.length){S.puzzle=reshuffle(S.puzzle,liveKeys(),probabilities(liveKeys(),liveWeights()),randomUnit);render();return false;}
    const move=options[0];hinted=[move.a,move.b];selected=-1;idle=0;
    const token=++hintToken;paint(S.puzzle);
    later(()=>{if(hintToken===token){hinted=[];if(!busy)paint(S.puzzle);}},2300);
    return true;
  }
  function auto(wanted) {
    if(!allowed())return false;
    const opts=rules(),options=rankMoves(S.puzzle,needsForRecipe(wanted),1+Math.min(2,Math.max(0,Number(opts.specialRadius)||0)));
    if(!options.length){S.puzzle=reshuffle(S.puzzle,liveKeys(),probabilities(liveKeys(),liveWeights()),randomUnit);render();return false;}
    const best=options[0].merit,equal=options.filter(o=>o.merit===best);
    const move=equal[Math.floor(randomUnit()*equal.length)];return exchange(move.a,move.b,true);
  }
  function terrainPaint(){if(mount&&!busy&&S.puzzle)paint(S.puzzle);}
  return {init,newBoard,auto,hint,icon,render,exchange,terrainPaint,tick,busy:()=>!!busy,keys:KEYS.slice(),engine:{fresh,probabilities,settleMove,reshuffle,groups,moves,rankMoves,stable,adjacent}};
})();

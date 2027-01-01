/* 한약BANG! · 약재 퍼즐. Stable state and animation frames are kept separate. */
globalThis.Puzzle = (() => {
  'use strict';
  const N = 7, SIZE = N*N, LIMIT = 16;
  // h: herb, s: the power it holds, t: something it carries (a midday meal).
  const cell = (h,s='',t='') => t?{h,s,t}:{h,s};
  const copy = board => board.map(p=>cell(p.h,p.s,p.t));
  const isLine = s => s==='row' || s==='col';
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
  /* Two powers swapped into each other melt into one larger harvest round the place they meet.
     Lines cross, a line and a burst sweep three rows and three columns, two bursts clear five by five,
     and the wild herb hands its partner's power to every herb of that kind. */
  const mergeNames={cross:'십자 풍년',sweep:'큰 십자 풍년',blast:'쌍꽃폭죽',spread:'줄줄이 풍년',shower:'꽃폭죽 잔치',all:'온 밭 풍년'};
  function merge(board,a,b) {
    const p=board[a],q=board[b];
    if(!p.s||!q.s)return null;
    const x=b%N,y=Math.floor(b/N),ids=new Set([a,b]),armed=new Map(),fx=[],wild=(p.s==='wild')+(q.s==='wild');
    const row=r=>{if(r<0||r>=N)return;for(let i=0;i<N;i++)ids.add(r*N+i);fx.push({k:'row',i:r*N+x});};
    const col=c=>{if(c<0||c>=N)return;for(let i=0;i<N;i++)ids.add(i*N+c);fx.push({k:'col',i:y*N+c});};
    let kind;
    if(wild===2){kind='all';for(let i=0;i<SIZE;i++)ids.add(i);fx.push({k:'all',i:b});}
    else if(wild){
      const mate=p.s==='wild'?q:p;kind=mate.s==='burst'?'shower':'spread';
      for(let i=0;i<SIZE;i++)if(i!==a&&i!==b&&board[i].h===mate.h&&!board[i].s){
        const s=mate.s==='burst'?'burst':(i%N+Math.floor(i/N))%2?'row':'col';
        armed.set(i,s);ids.add(i);
      }
      fx.push({k:'wild',i:b});
    }
    else if(isLine(p.s)&&isLine(q.s)){kind='cross';row(y);col(x);}
    else if(p.s==='burst'&&q.s==='burst'){
      kind='blast';for(let i=0;i<SIZE;i++)if(Math.max(Math.abs(i%N-x),Math.abs(Math.floor(i/N)-y))<=2)ids.add(i);
      fx.push({k:'burst',i:b,r:2});
    }
    else{kind='sweep';for(let d=-1;d<=1;d++){row(y+d);col(x+d);}}
    return {kind,ids,armed,fx};
  }
  function clearSpecials(board,removed,forced,a,b,radius,joined) {
    // Merged powers have already spent themselves; everything they reach still goes off in turn.
    const triggers=new Set(joined?[a,b]:[]),queue=[...removed];
    for(let j=0;j<queue.length && j<SIZE;j++){
      const i=queue[j],s=joined?.armed.get(i)||board[i].s;
      if(!s||triggers.has(i))continue;
      triggers.add(i);
      const wildKind=forced.includes(i)&&Number.isInteger(b)?board[i===a?b:a].h:board[i].h;
      for(let t=0;t<SIZE;t++){
        const dx=Math.abs(t%N-i%N),dy=Math.abs(Math.floor(t/N)-Math.floor(i/N));
        if((s==='row'&&dy===0)||(s==='col'&&dx===0)||(s==='wild'&&board[t].h===wildKind)||(s==='burst'&&Math.max(dx,dy)<=radius)){
          if(!removed.has(t)){removed.add(t);queue.push(t);}
        }
      }
    }
    return triggers;
  }
  // Everything one step takes from the board: the matches, the powers set off, and what those reach.
  function reach(board,{found=[],forced=[],a,b,radius=1,first=false,fever=false}) {
    const joined=first&&forced.length===2?merge(board,a,b):null;
    const removed=new Set(joined?joined.ids:forced),pops=[];
    for(const g of found){
      g.ids.forEach(i=>removed.add(i));
      if(!first||!fever)continue;
      // During the festival every match made by hand bursts like a flower cracker.
      const c=[b,a].find(i=>g.ids.has(i))??[...g.ids][Math.floor(g.ids.size/2)];pops.push(c);
      for(let i=0;i<SIZE;i++)if(Math.max(Math.abs(i%N-c%N),Math.abs(Math.floor(i/N)-Math.floor(c/N)))<=1)removed.add(i);
    }
    const triggers=clearSpecials(board,removed,forced,a,b,radius,joined);
    const power=i=>joined?.armed.get(i)||board[i].s;
    const fx=[...(joined?.fx||[]),...pops.map(i=>({k:'pop',i})),...[...triggers].filter(i=>!joined||i!==a&&i!==b).map(i=>({k:power(i),i,...(power(i)==='burst'?{r:radius}:{})}))];
    return {removed,triggers,fx,joined};
  }
  // A hint uses only the visible board. It never samples the next falling tiles.
  function rankMoves(board,needs={},radius=1,fever=false) {
    return moves(board).map(m=>{
      const {a,b}=m;
      [board[a],board[b]]=[board[b],board[a]];
      const lines=groups(board),forced=[a,b].filter(i=>board[i].s);
      const {removed,joined}=reach(board,{found:lines,forced,a,b,radius,first:true,fever});
      const yields={};let meals=0;
      for(const i of removed){const id=board[i].h;yields[id]=(yields[id]||0)+1;if(board[i].t)meals++;}
      [board[a],board[b]]=[board[b],board[a]];
      const supplied=Object.entries(yields).reduce((n,[id,k])=>n+Math.min(k,needs[id]||0),0);
      const longest=Math.max(0,...lines.map(g=>g.longest));
      const merit=7*supplied+removed.size+(longest>=5?6:longest===4?3:0)+(joined?14:0)+7*meals;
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
    for(const p of board)if(p.s||p.t){next[at]=cell(next[at].h,p.s,p.t);at++;}
    return next;
  }
  // Takes one step's herbs off, lets the rest fall and fills the top from the herbs now growing.
  function advance(cur,cut,born,{keys,odds,random,meal}) {
    const {removed,triggers}=cut,harvested={},next=Array(SIZE),falls=Array(SIZE).fill(0);
    let meals=0,served=false;
    for(const i of removed){const k=cur[i].h;harvested[k]=(harvested[k]||0)+1;if(cur[i].t)meals++;}
    for(let x=0;x<N;x++) {
      let y=N-1;
      for(let old=N-1;old>=0;old--) {
        const i=old*N+x;
        if(removed.has(i) && !born.has(i))continue;
        next[y*N+x]=cell(cur[i].h,born.get(i)||cur[i].s,born.has(i)?'':cur[i].t);
        falls[y*N+x]=y-old;y--;
      }
      const drop=y+1;
      for(;y>=0;y--){
        next[y*N+x]=cell(pick(keys,odds,random),'',meal&&!served&&y===0?'meal':'');
        if(next[y*N+x].t)served=true;
        falls[y*N+x]=drop;
      }
    }
    return {next,served,frame:{removed:[...removed],triggered:[...triggers],harvested,meals,fx:cut.fx,falls}};
  }
  function settleMove(board,a,b,opts) {
    const {keys,random}=opts, odds=probabilities(keys,opts.weights);
    if(!moveValue(board,a,b))return {valid:false,board:copy(board),steps:[]};
    let cur=copy(board);
    [cur[a],cur[b]]=[cur[b],cur[a]];
    const swapped=copy(cur), steps=[], totals={};
    let forced=[a,b].filter(i=>cur[i].s), reshuffled=false, joined=null, meal=!!opts.meal;
    const radius=1+Math.min(2,Math.max(0,Number(opts.specialRadius)||0));
    for(let depth=1;depth<=LIMIT;depth++){
      const found=groups(cur);
      if(!found.length && !forced.length)break;
      const born=new Map();let left=false;
      for(const g of found) {
        let special=g.dirs.size>1?'burst':g.longest>=5?'wild':g.longest===4?[...g.dirs][0]:'';
        // A cascade always leaves something behind: a line where it goes on, a bursting flower from the third step.
        if(!special && depth>1 && !left)special=depth>2?'burst':[...g.dirs][0];
        if(special && depth>1)left=true;
        if(!special && opts.bonusSpecialChance>0 && random()<Math.min(.65,opts.bonusSpecialChance))special=[...g.dirs][0];
        if(special) {
          const order=[...(depth===1?[b,a]:[]),[...g.ids][Math.floor(g.ids.size/2)],...g.ids];
          const at=order.find(i=>g.ids.has(i) && !cur[i].s);
          if(at!==undefined)born.set(at,special);
        }
      }
      const cut=reach(cur,{found,forced,a,b,radius,first:depth===1,fever:!!opts.fever});
      if(cut.joined){joined=cut.joined;born.clear();for(const [i,s] of joined.armed)swapped[i].s=s;}
      const {next,served,frame}=advance(cur,cut,born,{keys,odds,random,meal});
      if(served)meal=false;
      for(const [k,n] of Object.entries(frame.harvested))totals[k]=(totals[k]||0)+n;
      steps.push({depth,longest:found.reduce((n,g)=>Math.max(n,g.longest),0),...frame,...(cut.joined?{merged:cut.joined.kind}:{}),board:copy(next)});
      cur=next;forced=[];
    }
    if(!stable(cur)){cur=reshuffle(cur,keys,odds,random);reshuffled=true;}
    return {valid:true,swapped,board:cur,steps,totals,reshuffled,served:!!opts.meal&&!meal,...(joined?{merged:joined.kind,armed:[...joined.armed.keys()]}:{})};
  }
  /* The sun is down: the last light settles on some herbs as powers, and everything left on the board goes off,
     a few at a time, until nothing holds a power any more. Each number in `waves` is one such round, and `all` takes
     the whole field at the end. A step that opens a later round carries the herbs it lights (`arm`) and the board they stand on (`from`). */
  function lastLight(board,{keys,random,weights,specialRadius,waves=[5],all=false}) {
    const odds=probabilities(keys,weights),radius=1+Math.min(2,Math.max(0,Number(specialRadius)||0)),steps=[];
    let cur=copy(board),first=[],swapped=null;
    const burn=(cut,more={})=>{const {next,frame}=advance(cur,cut,new Map(),{keys,odds,random});steps.push({depth:1,longest:0,...frame,...more,board:copy(next)});cur=next;};
    waves.forEach((count,wave)=>{
      const plain=cur.map((p,i)=>i).filter(i=>!cur[i].s),armed=[];
      for(let k=0;k<count&&plain.length;k++){
        const i=plain.splice(Math.floor(random()*plain.length),1)[0];
        cur[i].s=['burst','row','col'][k%3];armed.push(i);
      }
      let open={arm:armed,from:copy(cur)};
      if(!swapped){swapped=open.from;first=armed;open={};}
      // The first round goes off one by one, the later ones in greater and greater handfuls.
      for(let depth=1;depth<=LIMIT;depth++){
        const found=groups(cur),held=cur.map((p,i)=>i).filter(i=>cur[i].s);
        if(!found.length&&!held.length)break;
        const forced=held.slice(0,!wave&&depth<=2?1:Math.ceil(held.length/(wave>1?1.5:3)));
        burn(reach(cur,{found,forced,radius}),{depth,wave,...open});open={};
      }
    });
    if(all){
      const from=copy(cur),cut=reach(cur,{forced:from.map((p,i)=>i),radius});
      burn({...cut,fx:[{k:'all',i:Math.floor(SIZE/2)}]},{wave:waves.length,arm:[],from,all:true});
      for(let depth=2;depth<=LIMIT;depth++){const found=groups(cur);if(!found.length)break;burn(reach(cur,{found,radius}),{depth,wave:waves.length});}
    }
    if(!stable(cur))cur=reshuffle(cur,keys,odds,random);
    return {valid:true,swapped,board:cur,steps,armed:first,reshuffled:false};
  }
  const KEYS=['당귀','황기','홍화','감초','작약','진피','생강'];
  const specialNames={row:'가로 풍년',col:'세로 풍년',burst:'꽃폭죽',wild:'만약채집'};
  const icon=id=>HerbArt.svg(id);
  const randomUnit=()=>typeof rng==='function'?rng():Math.random();
  // Seven herbs have a colour of their own today; the ones that fall from above are those now growing.
  const liveKeys=()=>S.day?.harvest?.pool||KEYS;
  const growing=()=>Joy.growing();
  const sow=()=>fresh(growing(),probabilities(growing(),liveWeights()),randomUnit);
  const mix=board=>reshuffle(board,growing(),probabilities(growing(),liveWeights()),randomUnit);
  const liveWeights=()=>typeof Economy!=='undefined' && Economy.weights?Economy.weights():{};
  function rules(){
    const r=typeof puzzleRules==='function'?(puzzleRules()||{}):{};
    return {...r,bonusSpecialChance:(r.bonusSpecialChance||0)+(typeof Weather!=='undefined'?Weather.rules():0)};
  }
  const validBoard=board=>Array.isArray(board)&&board.length===SIZE&&board.every(p=>p&&IngredientStock.known(p.h)&&(S.day?.stage!=='harvest'||liveKeys().includes(p.h))&&(!p.s||specialNames[p.s])&&(!p.t||p.t==='meal'));
  const LINK_WINDOW=5;
  // The painted board shows each step a little longer than the plain buttons do. The harvest clock
  // slows by the same share while an ordinary move plays out (flow), so a cascade never eats the day.
  const PLAIN={swap:90,clear:115,fall:120,lateClear:70,lateFall:72},PAINTED={swap:100,clear:130,fall:170,lateClear:90,lateFall:120,arm:360,lastClear:150,lastFall:205};
  const painted=()=>typeof FieldBoard!=='undefined'&&FieldBoard.on();
  const beat=()=>painted()?PAINTED:PLAIN;
  /* A great effect stops the day: a power or a merge going off, a cascade of three, the festival's opening.
     Sun and festival wait until it has played out and its herbs and words are gone (`hush`), or until the next move.
     In the festival every match goes off, so one festival waits ENCORE seconds at most and cannot go on for ever.
     Great effects bring on more great effects, so after CALM seconds of waiting in one day the sun only slows for them. */
  const SETTLE=.2,FANFARE=.5,ENCORE=3,CALM=27,SLOW=.4,CODA=[.7,.8,.9,1.1,1.3,1.7];
  let hush=0,encore=ENCORE;
  const grandeur=r=>!r.valid?0:r.merged||r.steps.some(s=>s.festival)||r.armed?.length?2:r.steps.some(s=>s.triggered.length||s.depth>=3)?1:0;
  const calm=()=>(S.day?.harvest?.waited||0)>=CALM;
  const still=()=>painted()&&!calm()&&(hush>0||!!busy?.great&&(busy.opening||!Joy.fever()||encore>0));
  // How much of a step the sun and the festival really get to use.
  function flow(dt){
    if(!painted())return dt;
    const h=S.day?.harvest,wait=n=>{if(h)h.waited=(h.waited||0)+n;};
    if(calm()&&!busy?.opening){hush=Math.max(0,hush-dt);return dt*(busy?SLOW:1);}
    if(busy?.great){
      if(busy.opening||!Joy.fever()){wait(dt);return 0;}
      const held=Math.min(encore,dt);encore-=held;dt-=held;wait(held);
    }
    const rest=Math.min(hush,dt);hush-=rest;wait(rest);
    return (dt-rest)*(busy?.8:1);
  }
  let mount=null,boundState=null,slots=[],selected=-1,hinted=[],hintToken=0,busy=null,timers=new Set(),shown=null,gesture=null;
  let meter=null,meterKey='',idle=0;
  function later(fn,ms) {const id=setTimeout(()=>{timers.delete(id);fn();},ms);timers.add(id);}
  function releaseGesture(){
    if(gesture){slots[gesture.i]?.classList.remove('hb-pressed');gesture=null;if(painted())FieldBoard.touch(-1);}
  }
  function stopVisuals() {
    for(const id of timers)clearTimeout(id);
    timers.clear();busy=null;hush=0;shown=null;hinted=[];hintToken++;selected=-1;releaseGesture();idle=0;meterKey='';
    if(mount){mount.removeAttribute('data-note');mount.classList.remove('hb-chain','hb-shuffle');}
  }
  function ensureState() {
    if(!validBoard(S.puzzle)){S.puzzle=sow();return;}
    if(S.puzzle!==shown && (!busy || busy.board!==S.puzzle) && !stable(S.puzzle)){
      S.puzzle=mix(S.puzzle);
    }
  }
  // A cell can be played while herbs still fall elsewhere, as soon as it shows what it will hold in the end.
  const rested=i=>!busy||busy.landing||!!busy.view&&busy.view[i].h===S.puzzle[i].h&&busy.view[i].s===S.puzzle[i].s;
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
    const count=h.linkCount||0,time=Math.ceil(h.linkLeft||0),drum=Joy.fever()?Math.ceil(h.fever):-1-Math.floor(Joy.progress()*10);
    const key=[count,time,h.linkNote||'',drum].join('|');if(meterKey===key)return;meterKey=key;
    meter.dataset.count=String(count);
    const msg=drum>0?'신명 '+drum+'초 · 맞출 때마다 꽃폭죽':count?'다음 성공까지 '+time+'초':(h.linkNote||'5초 내 3수 → 줄 수확')+' · 신명 '+(-1-drum)*10+'%';
    meter.lastElementChild.textContent=msg;
    meter.setAttribute('aria-label','속수확 '+count+'회. '+msg+'. 세 번 이으면 교환 방향으로 줄 수확 약재가 생깁니다. 신명이 가득 차면 '+Joy.LAST+'초 동안 해가 멈춥니다.');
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
      const key=p.h+p.s+(p.t||'');
      const displayChanged=tile.dataset.key!==key;
      if(displayChanged){
        tile.dataset.key=key;
        tile.dataset.crop=p.h;
        const glyph={row:'↔',col:'↕',wild:'✧',burst:'✳'}[p.s]||'';
        tile.innerHTML=painted()?'':icon(p.h)+'<span class="hb-name">' +IngredientStock.shortName(p.h)+'</span>'+(glyph?'<span class="hb-special" aria-hidden="true">'+glyph+'</span>':'')+(p.t?'<span class="hb-meal" aria-hidden="true">참</span>':'');
      }
      const terrain=typeof Weather!=='undefined'?Weather.terrain(i):'';
      if(displayChanged||tile.dataset.terrain!==terrain){
        tile.dataset.terrain=terrain;
        tile.title=terrain?(Weather.terrainNames[terrain]+' · '+p.h):p.h;
        tile.setAttribute('aria-label',(Math.floor(i/N)+1)+'행 '+(i%N+1)+'열 '+p.h+(p.s?' · '+specialNames[p.s]:'')+(p.t?' · 새참':'')+(terrain?' · '+Weather.terrainNames[terrain]:''));
      }
      const cls='hb-tile hb-k'+k+(p.s?' hb-powered':'')+(i===selected?' hb-chosen':'')+(hinted.includes(i)?' hb-hinted':'')+(classes[i]?' '+classes[i]:'')+(falls&&falls[i]?' hb-falling':'')+(typeof Muster!=='undefined'&&Muster.stamped(i)?' hb-stamp':'');
      if(tile.className!==cls)tile.className=cls;
      if(falls)tile.style.setProperty('--hb-distance',String(-Math.min(3,falls[i])*72)+'%');
      const isSelected=String(i===selected);
      if(tile.dataset.selected!==isSelected){tile.dataset.selected=isSelected;tile.setAttribute('aria-selected',isSelected);}
    }
    if(painted()&&!busy)FieldBoard.sync(board,{selected,hinted});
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
    const swapped=Number.isInteger(a);
    const active={board:S.puzzle,queue:null,landing:false,view:swapped?null:result.swapped,rush:false,great:grandeur(result),opening:result.steps.some(s=>s.festival)};busy=active;hush=0;
    const same=()=>busy===active && S.puzzle===active.board;
    const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    const slow=(reduced ? .45 : 1)*(Number(S.speed)===2 ? .65 : 1)*(typeof Weather!=='undefined'?Weather.speed():1);
    // A move already waiting hurries the rest of this one along.
    const pace=()=>slow*(active.rush?.5:1);
    const T=beat(),art=painted(),stage=art&&typeof HarvestStage!=='undefined'&&HarvestStage.active();
    mount.style.setProperty('--hb-tempo',String(slow));
    const delay=(fn,ms)=>later(()=>{if(same())fn();},Math.round(ms*pace()));
    if(swapped){
      const ax=(b%N-a%N), ay=Math.floor(b/N)-Math.floor(a/N);
      for(const [i,m] of [[a,1],[b,-1]]){slots[i].style.setProperty('--hb-x',(100*ax*m)+'%');slots[i].style.setProperty('--hb-y',(100*ay*m)+'%');}
    }
    if(!result.valid){
      if(art)FieldBoard.swap(a,b,false,210*slow);
      if(typeof sfx==='function')sfx('refuse');
      paint(S.puzzle,{[a]:'hb-bounce',[b]:'hb-bounce'});
      delay(()=>{busy=null;paint(S.puzzle);},210);
      return;
    }
    if(swapped){
      const before=copy(result.swapped);[before[a],before[b]]=[before[b],before[a]];
      if(art)FieldBoard.swap(a,b,true,T.swap*slow);
      paint(before,{[a]:'hb-trade',[b]:'hb-trade'});
    }
    let total=0;
    function done(){
      if(result.last&&stage)HarvestStage.curtain();
      busy=null;hush=result.last?CODA[Joy.feast().n]:!active.great?0:active.opening?FANFARE:Joy.fever()?0:active.great>1?FANFARE:SETTLE;shown=S.puzzle;paint(S.puzzle);
      if(art)FieldBoard.settle(S.puzzle,{linkAt:result.linkAt,shuffled:result.reshuffled});
      if(active.queue&&playing()){
        const {from,to,sure}=active.queue;
        // A move made into falling herbs may find nothing left to match; it is dropped without a scolding.
        if(sure||moveValue(S.puzzle,from,to)){exchange(from,to);return;}
      }
      if(result.linkAt!==undefined){
        paint(S.puzzle,{[result.linkAt]:'hb-golden'});
        if(typeof haptic==='function')haptic('success');
        if(typeof sfx==='function')sfx('star',1);
        if(stage)FieldBoard.word([result.linkAt],'속수확!',true,-.5);
        status('속수확 · 줄 약재','chain');later(()=>{if(!busy){status('');paint(S.puzzle);}},590);
      }else if(result.reshuffled){status('새 약재판','shuffle');if(stage)HarvestStage.note('거둘 자리가 없어 밭을 새로 갈았습니다.');later(()=>{if(!busy)status('');},650);}
      else status('');
    }
    function step(n) {
      if(n>=result.steps.length){done();return;}
      const frame=result.steps[n];
      if(!frame.from){strike(n);return;}
      // Another round of the sunset feast: the field lights up again before it goes off.
      if(stage)HarvestStage.round(frame);
      if(art)FieldBoard.arm(frame.arm,frame.from,T.arm*pace());
      paint(frame.from);delay(()=>strike(n),T.arm||160);
    }
    function strike(n) {
      const frame=result.steps[n], prev=frame.from||(n?result.steps[n-1].board:result.swapped),late=n>=4&&swapped;
      if(frame.depth>1&&swapped)status(frame.depth+' 연쇄','chain');
      const cls={};for(const i of frame.removed)cls[i]='hb-harvest';total+=frame.removed.length;
      paint(prev,cls);
      const clearing=!swapped?T.lastClear||T.lateClear:late?T.lateClear:T.clear,falling=!swapped?T.lastFall||T.lateFall:late?T.lateFall:T.fall;
      if(art)FieldBoard.clear(prev,frame,clearing*pace());
      if(stage){
        HarvestStage.reap(frame,prev);if(swapped&&!frame.merged)HarvestStage.cheer(frame.depth,frame.removed,total);if(result.last)HarvestStage.toast(frame);
        if(frame.coins>0&&!result.last)FieldBoard.word(frame.removed,'+'+frame.coins+'냥',frame.depth>=3);
        if(frame.ate)HarvestStage.fed(frame.ate,frame.removed.find(i=>prev[i].t));
      }
      else{
        const first=frame.triggered[0]??frame.removed[0]; if(first!==undefined)flight(first,prev[first].h,frame.depth);
        if(frame.coins>0)coinPop(frame.removed,frame.coins,frame.depth);
      }
      if(frame.lantern){if(stage)HarvestStage.lantern(frame.lantern);else fieldMessage('등롱 '+frame.lantern+'개 · 해넘이 잔치가 커집니다');}
      if(swapped&&!frame.festival&&frame.triggered.length&&typeof haptic==='function')haptic('combo');
      if(frame.festival){if(typeof haptic==='function')haptic('success');if(stage)HarvestStage.shout('신명 난다!','해가 멈추고 맞출 때마다 꽃폭죽이 터집니다.',4,5);if(typeof sfx==='function')sfx('festival');}
      if(art)for(const line of frame.bingo||[])FieldBoard.bingo(line);
      if(typeof sfx==='function'){sfx('match',Math.min(7,frame.depth)+8*rise.n);rise.at=performance.now();if(frame.triggered.length)sfx('beam',Math.min(4,frame.triggered.length));if(frame.ate)sfx('meal');}
      delay(()=>{
        active.landing=n===result.steps.length-1&&!result.reshuffled;
        // The final drop already shows the next playable board and can accept one new swipe.
        active.view=frame.board;paint(active.landing?S.puzzle:frame.board,{},frame.falls);
        if(art)FieldBoard.drop(frame,falling*pace());
        delay(()=>step(n+1),falling);
      },clearing);
    }
    // Merged powers and the last light first show what they are about to set off.
    function begin(){
      if(result.merged){if(stage)HarvestStage.shout(mergeNames[result.merged],'합치기',2+(result.merged==='all'?2:1),3);else status(mergeNames[result.merged],'chain');if(typeof sfx==='function')sfx('merge');if(typeof haptic==='function')haptic('combo');}
      if(!result.armed?.length){step(0);return;}
      if(art)FieldBoard.arm(result.armed,result.swapped,(T.arm||0)*pace());
      paint(result.swapped);delay(()=>step(0),T.arm||160);
    }
    delay(begin,swapped?T.swap:T.arm||160);
  }
  // Everything a presented result brings in: herbs, coins, stamps and the festival's drum. The picture follows afterwards.
  function gather(result,{automatic=false,last=false}={}){
    const bonus=typeof Roster!=='undefined'&&typeof Roster.mod==='function'?Math.max(0,Number(Roster.mod('specialYield'))||0):0;
    let momentBoard=result.swapped;
    for(const stage of result.steps){
      const amounts=Weather.resolveStage(stage,momentBoard);stage.picked=amounts;
      momentBoard=stage.board;stage.gains={};
      for(const [id,n] of Object.entries(amounts))if(typeof harvest==='function'){
        const stored=harvest(id,n*(last?Joy.bounty(stage):Joy.root(S.day.harvest))*(1+(stage.triggered.length?bonus:0)));stage.gains[id]=stored;Weather.record(id,stored);
      }
      // The last light goes off in many small steps; it pays by the power, not like one endless chain,
      // and brings in several times the herbs (Joy.bounty), so that a slow day still ends with a full basket.
      stage.coins=Purse.field(last?{...stage,depth:1}:stage,automatic,last);
      if(!last&&typeof onCombo==='function')onCombo(stage.depth,stage.removed.length,automatic);
      if(!last)Roster.relicHarvest(stage.depth,stage.triggered.length);
      stage.ate=Joy.eat(stage.meals);
      if(Muster.stamp(stage.removed)>0)stage.bingo=Muster.fresh();
      if(Joy.fill(stage,automatic)){stage.festival=true;encore=ENCORE;if(!painted())fieldMessage('신명 난다! 해가 멈추고 맞출 때마다 꽃폭죽이 터집니다.');}
    }
  }
  const RISE=3700,rise={n:0,at:-RISE};
  function exchange(a,b,automatic=false) {
    if(!allowed() || !adjacent(a,b))return false;
    const h=S.day.harvest,result=settleMove(S.puzzle,a,b,{keys:growing(),random:randomUnit,weights:liveWeights(),fever:Joy.fever(),meal:!automatic&&Joy.mealDue()&&!S.puzzle.some(p=>p.t),...rules()});
    selected=-1;hinted=[];hintToken++;idle=0;status('');
    updateLink(result,a,b,automatic);
    // Harvests that follow each other closely climb a semitone each; the fifth and the tenth ring out.
    if(!automatic){rise.n=result.valid&&performance.now()-rise.at<RISE?rise.n+1:0;if(rise.n&&rise.n%5===0&&typeof sfx==='function')sfx('streak',Math.min(2,rise.n/5-1));}
    if(!automatic&&typeof haptic==='function')haptic(!result.valid?'invalid':result.merged||result.steps.length>1?'combo':'match');
    if(result.valid){
      S.puzzle=result.board;shown=result.board;
      if(typeof Tactics!=='undefined')Tactics.onMove();
      if(typeof Weather!=='undefined')Weather.onMove();
      if(result.served)h.served=(h.served||0)+1;
      if(result.merged){h.merged=(h.merged||0)+1;if(!automatic)S.meta.powersMerged=true;}
      gather(result,{automatic});
      const next=Joy.sprout();if(next)fieldMessage(IngredientStock.shortName(next)+' 돋아남 · 새 약재가 내려옵니다');
    }
    present(result,a,b);
    return result.valid;
  }
  /* The end of the day. Returns true while there is still something to watch: the running cascade first,
     then the last light over the field. A field nobody touched ends quietly. */
  function sunset(){
    const h=S.day?.harvest;if(!h)return false;
    if(painted()&&(busy||hush>0))return true;
    if(h.closed||!h.moves)return false;
    h.closed=true;selected=-1;hinted=[];hintToken++;releaseGesture();status('');
    const result=lastLight(S.puzzle,{keys:growing(),random:randomUnit,weights:liveWeights(),specialRadius:rules().specialRadius,...Joy.show()});
    result.last=true;S.puzzle=result.board;shown=result.board;gather(result,{last:true});
    if(!painted())return false;
    if(typeof HarvestStage!=='undefined'&&HarvestStage.active())HarvestStage.nightfall();
    if(typeof sfx==='function')sfx('sunset');
    present(result);return true;
  }
  // The next move, made while this one still plays out. The latest wish counts.
  function wait(from,to){if(rested(from)&&rested(to)){busy.queue={from,to,sure:busy.landing};busy.rush=true;}}
  function choose(i) {
    if(!playing()||!rested(i))return;
    idle=0;
    if(adjacent(selected,i)){
      if(busy){wait(selected,i);selected=-1;}
      else exchange(selected,i);
      return;
    }
    if(selected===i)selected=-1;
    else {selected=i;hinted=[];}
    // Keep the fall animation playing. Its final repaint preserves this selection.
    if(!busy)paint(S.puzzle);
  }
  function newBoard(kept) {
    stopVisuals();
    S.puzzle=sow();
    // A new furrow keeps the powers and the meal that were already waiting on the old one.
    if(kept)S.puzzle.forEach((p,i)=>{S.puzzle[i]=cell(p.h,kept[i].s,kept[i].t);});
    // Every day opens with a few powers already glowing, so the first moves go off with a bang.
    else for(let n=Math.min(SIZE,Joy.GIFT+Plans.mod('power'));n>0;){const i=Math.floor(randomUnit()*SIZE),p=S.puzzle[i];if(p.s)continue;S.puzzle[i]=cell(p.h,['burst','row','col'][n--%3],p.t);}
    shown=S.puzzle;if(painted())FieldBoard.sow(S.puzzle);paint(S.puzzle);return S.puzzle;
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
    if(typeof FieldBoard!=='undefined')FieldBoard.attach(host);
    const tileOf=e=>e.target.closest('button[data-index]');
    // During a deliberate tile swipe, keep legacy touch engines from consuming the next UI tap.
    host.addEventListener('touchmove',e=>{
      if(!gesture||e.touches.length!==1)return;
      const t=e.touches[0];
      if(Math.hypot(t.clientX-gesture.x,t.clientY-gesture.y)>=9&&e.cancelable)e.preventDefault();
    },{passive:false});
    host.addEventListener('pointerdown',e=>{
      const tile=tileOf(e);
      if(S.day?.harvest?.closed&&busy)busy.rush=true;
      if(!tile||!playing()||!rested(Number(tile.dataset.index))||e.button!==0||e.isPrimary===false)return;
      releaseGesture();idle=0;
      const rect=tile.getBoundingClientRect();
      gesture={i:Number(tile.dataset.index),x:e.clientX,y:e.clientY,pointer:e.pointerId,w:rect.width,h:rect.height,board:S.puzzle};
      tile.classList.add('hb-pressed');if(painted())FieldBoard.touch(gesture.i);
      if(tile.setPointerCapture){try{tile.setPointerCapture(e.pointerId)}catch{/* A canceled pointer can no longer be captured. */}}
    });
    const swipe=(g,dx,dy)=>{
      const target=g.i+(Math.abs(dx)/(g.w||1)>Math.abs(dy)/(g.h||1)?Math.sign(dx):Math.sign(dy)*N);
      if(!adjacent(g.i,target))return;
      if(busy)wait(g.i,target);
      else exchange(g.i,target);
    };
    // The swap answers as soon as the drag is long enough, without waiting for the finger to lift.
    host.addEventListener('pointermove',e=>{
      const g=gesture;if(!g||e.pointerId!==g.pointer||!painted())return;
      const dx=e.clientX-g.x,dy=e.clientY-g.y;
      if(Math.max(Math.abs(dx)/(g.w||1),Math.abs(dy)/(g.h||1))<.44){if(!busy)FieldBoard.touch(g.i,dx,dy);return;}
      releaseGesture();if(playing()&&g.board===S.puzzle)swipe(g,dx,dy);
    });
    host.addEventListener('pointerup',e=>{
      const g=gesture;if(!g || e.pointerId!==g.pointer)return;releaseGesture();
      if(!playing()||g.board!==S.puzzle)return;
      const dx=e.clientX-g.x,dy=e.clientY-g.y;
      if(Math.abs(dx)>Math.max(8,g.w*.21)||Math.abs(dy)>Math.max(8,g.h*.21))swipe(g,dx,dy);
      else choose(g.i);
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
    const opts=rules(),options=rankMoves(S.puzzle,needsForRecipe(),1+Math.min(2,Math.max(0,Number(opts.specialRadius)||0)),Joy.fever());
    if(!options.length){S.puzzle=mix(S.puzzle);render();return false;}
    const move=options[0];hinted=[move.a,move.b];selected=-1;idle=0;
    const token=++hintToken;paint(S.puzzle);
    later(()=>{if(hintToken===token){hinted=[];if(!busy)paint(S.puzzle);}},2300);
    return true;
  }
  function auto(wanted) {
    if(!allowed())return false;
    const opts=rules(),options=rankMoves(S.puzzle,needsForRecipe(wanted),1+Math.min(2,Math.max(0,Number(opts.specialRadius)||0)),Joy.fever());
    if(!options.length){S.puzzle=mix(S.puzzle);render();return false;}
    const best=options[0].merit,equal=options.filter(o=>o.merit===best);
    const move=equal[Math.floor(randomUnit()*equal.length)];return exchange(move.a,move.b,true);
  }
  function terrainPaint(){if(mount&&!busy&&S.puzzle)paint(S.puzzle);}
  return {init,newBoard,auto,hint,icon,render,exchange,sunset,terrainPaint,tick,flow,still,mergeNames,busy:()=>!!busy,keys:KEYS.slice(),engine:{fresh,probabilities,settleMove,reshuffle,groups,moves,rankMoves,stable,adjacent,lastLight}};
})();

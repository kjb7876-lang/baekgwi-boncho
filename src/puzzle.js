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
  const icon=id=>HerbArt.svg(id);
  const randomUnit=()=>typeof rng==='function'?rng():Math.random();
  const liveKeys=()=>S.day?.harvest?.pool||KEYS;
  const liveWeights=()=>typeof Economy!=='undefined' && Economy.weights?Economy.weights():{};
  function rules(){
    const r=typeof puzzleRules==='function'?(puzzleRules()||{}):{};
    return {...r,bonusSpecialChance:(r.bonusSpecialChance||0)+(typeof Weather!=='undefined'?Weather.rules():0)};
  }
  const validBoard=board=>Array.isArray(board)&&board.length===SIZE&&board.every(p=>p&&IngredientStock.known(p.h)&&(S.day?.stage!=='harvest'||liveKeys().includes(p.h))&&(!p.s||specialNames[p.s]));
  const LINK_WINDOW=5;
  // The painted board shows each step a little longer than the plain buttons do. The harvest clock
  // slows by the same share while a move plays out (Weather.tick), so a cascade never eats the day.
  const PLAIN={swap:90,clear:115,fall:120,lateClear:70,lateFall:72},PAINTED={swap:115,clear:150,fall:205,lateClear:105,lateFall:140};
  const painted=()=>typeof FieldBoard!=='undefined'&&FieldBoard.on();
  const beat=()=>painted()?PAINTED:PLAIN;
  const pace=()=>busy&&painted()?.68:1;
  let mount=null,boundState=null,slots=[],selected=-1,hinted=[],hintToken=0,busy=null,timers=new Set(),shown=null,gesture=null;
  let meter=null,meterKey='',idle=0;
  function later(fn,ms) {const id=setTimeout(()=>{timers.delete(id);fn();},ms);timers.add(id);}
  function releaseGesture(){
    if(gesture){slots[gesture.i]?.classList.remove('hb-pressed');gesture=null;if(painted())FieldBoard.touch(-1);}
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
        tile.innerHTML=painted()?'':icon(p.h)+'<span class="hb-name">' +IngredientStock.shortName(p.h)+'</span>'+(glyph?'<span class="hb-special" aria-hidden="true">'+glyph+'</span>':'');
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
    const active={board:S.puzzle,queue:null,landing:false};busy=active;
    const same=()=>busy===active && S.puzzle===active.board;
    const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    const v=(reduced ? .45 : 1)*(Number(S.speed)===2 ? .65 : 1)*(typeof Weather!=='undefined'?Weather.speed():1);
    const T=beat(),art=painted(),stage=art&&typeof HarvestStage!=='undefined'&&HarvestStage.active();
    mount.style.setProperty('--hb-tempo',String(v));
    const delay=(fn,ms)=>later(()=>{if(same())fn();},Math.round(ms*v));
    const ax=(b%N-a%N), ay=Math.floor(b/N)-Math.floor(a/N);
    for(const [i,m] of [[a,1],[b,-1]]){slots[i].style.setProperty('--hb-x',(100*ax*m)+'%');slots[i].style.setProperty('--hb-y',(100*ay*m)+'%');}
    if(!result.valid){
      if(art)FieldBoard.swap(a,b,false,210*v);
      if(typeof sfx==='function')sfx('refuse');
      paint(S.puzzle,{[a]:'hb-bounce',[b]:'hb-bounce'});
      delay(()=>{busy=null;paint(S.puzzle);},210);
      return;
    }
    const before=copy(result.swapped);[before[a],before[b]]=[before[b],before[a]];
    if(art)FieldBoard.swap(a,b,true,T.swap*v);
    paint(before,{[a]:'hb-trade',[b]:'hb-trade'});
    function step(n) {
      if(n>=result.steps.length) {
        busy=null;shown=S.puzzle;paint(S.puzzle);
        if(art)FieldBoard.settle(S.puzzle,{linkAt:result.linkAt,shuffled:result.reshuffled});
        if(active.queue&&playing()){
          const [from,to]=active.queue;exchange(from,to);return;
        }
        if(result.linkAt!==undefined){
          paint(S.puzzle,{[result.linkAt]:'hb-golden'});
          if(typeof haptic==='function')haptic('success');
          if(typeof sfx==='function')sfx('star',1);
          status('속수확 · 줄 약재','chain');later(()=>{if(!busy){status('');paint(S.puzzle);}},590);
        }else if(result.reshuffled){status('새 약재판','shuffle');later(()=>{if(!busy)status('');},650);}
        else status('');
        return;
      }
      const frame=result.steps[n], prev=n?result.steps[n-1].board:result.swapped,late=n>=4;
      if(frame.depth>1)status(frame.depth+' 연쇄','chain');
      const cls={};for(const i of frame.removed)cls[i]='hb-harvest';
      paint(prev,cls);
      const clearing=late?T.lateClear:T.clear,falling=late?T.lateFall:T.fall;
      if(art)FieldBoard.clear(prev,frame,clearing*v);
      if(stage){HarvestStage.reap(frame,prev);HarvestStage.cheer(frame.depth,frame.removed);if(frame.coins>0)FieldBoard.word(frame.removed,'+'+frame.coins+'냥',frame.depth>=3);}
      else{
        const first=frame.triggered[0]??frame.removed[0]; if(first!==undefined)flight(first,prev[first].h,frame.depth);
        if(frame.coins>0)coinPop(frame.removed,frame.coins,frame.depth);
      }
      if(art)for(const line of frame.bingo||[])FieldBoard.bingo(line);
      if(typeof sfx==='function'){sfx('match',frame.depth);if(frame.triggered.length)sfx('beam',Math.min(4,frame.triggered.length));}
      delay(()=>{
        active.landing=n===result.steps.length-1&&!result.reshuffled;
        // The final drop already shows the next playable board and can accept one new swipe.
        paint(active.landing?S.puzzle:frame.board,{},frame.falls);
        if(art)FieldBoard.drop(frame,falling*v);
        delay(()=>step(n+1),falling);
      },clearing);
    }
    delay(()=>step(0),T.swap);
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
        stage.gains={};
        for(const [id,n] of Object.entries(amounts))if(typeof harvest==='function'){
          const stored=harvest(id,n*(1+Math.max(0,bonus)));stage.gains[id]=stored;
          if(typeof Weather!=='undefined')Weather.record(id,stored);
        }
        if(typeof Purse!=='undefined')stage.coins=Purse.field(stage,automatic);
        if(typeof onCombo==='function')onCombo(stage.depth,stage.removed.length,automatic);
        Roster.relicHarvest(stage.depth,stage.triggered.length);
        if(typeof Muster!=='undefined'){const had=Muster.lines();if(Muster.stamp(stage.removed)>0)stage.bingo=Muster.lines().filter(l=>!had.includes(l));}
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
      if(!tile||!playing()||(busy&&(!busy.landing||busy.queue))||e.button!==0||e.isPrimary===false)return;
      releaseGesture();idle=0;
      const rect=tile.getBoundingClientRect();
      gesture={i:Number(tile.dataset.index),x:e.clientX,y:e.clientY,pointer:e.pointerId,w:rect.width,h:rect.height,board:S.puzzle};
      tile.classList.add('hb-pressed');if(painted())FieldBoard.touch(gesture.i);
      if(tile.setPointerCapture){try{tile.setPointerCapture(e.pointerId)}catch{/* A canceled pointer can no longer be captured. */}}
    });
    const swipe=(g,dx,dy)=>{
      const target=g.i+(Math.abs(dx)/(g.w||1)>Math.abs(dy)/(g.h||1)?Math.sign(dx):Math.sign(dy)*N);
      if(!adjacent(g.i,target))return;
      if(busy){if(busy.landing&&!busy.queue)busy.queue=[g.i,target];}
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
  return {init,newBoard,auto,hint,icon,render,exchange,terrainPaint,tick,pace,busy:()=>!!busy,keys:KEYS.slice(),engine:{fresh,probabilities,settleMove,reshuffle,groups,moves,rankMoves,stable,adjacent}};
})();

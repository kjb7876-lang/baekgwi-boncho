/* 저장·불러오기와 처음부터 하기(2026-12-25). 첫 화면과 게임 안 '저장·불러오기' 창이 같은 내용을 쓴다.
   지금 판은 예전처럼 저절로 저장되고, 여기서는 칸 셋에 따로 남기거나 되돌린다. 첫째 칸은 예전 '수동 저장'과 같은 열쇠라 그대로 읽힌다.
   판을 통째로 바꾸는 일(불러오기, 저장 코드, 처음부터 하기) 앞에서는 하던 판을 '바로 전 판' 칸에 남겨 되돌릴 수 있게 한다. */
const SaveRoom=(()=>{
  const NAMES=['첫째 칸','둘째 칸','셋째 칸'];
  // What a player set for the device, not what was earned; a new beginning keeps these.
  const HABITS=['sound','music','volume','mute','haptics','graphics','graphicsChosen','graphicsAuto','thriftNoted','stepUnlock','defaultDifficulty'];
  let asked=null,direct=false,filed='',news='';
  const key=n=>n==='before'?BACKUP_KEY:MANUAL_KEY+(n?'_'+(n+1):'');
  const label=n=>n==='before'?'바로 전 판':NAMES[n];

  /* ── 판 읽기 ── */
  function where(s){
    const day=Daybook.dayName(s.wave);
    if(s.phase==='loss')return day+' 밤 · 무너진 자리에서';
    if(s.phase==='victory')return '지켜 낸 고을에서';
    if(s.phase==='relic')return day+' 밤을 지킨 뒤 · 유물 고르기';
    if(s.phase==='combat')return day+' 밤 · 방어 중';
    return day+' · '+(Daybook.labels[s.day?.stage]||'새벽');
  }
  function detail(s){
    const towns=Array.isArray(s.meta.campaign?.record)?s.meta.campaign.record.length:0;
    return [difficultyNames[s.difficulty]||'',towns?'되찾은 고을 '+towns+'곳':'',Math.floor(s.gold).toLocaleString('ko-KR')+'냥'].filter(Boolean).join(' · ');
  }
  function when(s){
    if(!Number.isFinite(s.savedAt))return '';
    return new Date(s.savedAt).toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'numeric',minute:'2-digit'});
  }
  const grown=s=>s.cleared>0||(s.meta.best||0)>0||(s.meta.campaign?.record?.length||0)>0;
  const print=s=>JSON.stringify([s.seed,s.wave,s.phase,s.day?.stage,s.kills,s.cleared,s.gold,s.xp,s.meta.best]);
  const untouched=()=>!S.meta.readChronicle;

  /* ── 하던 판 남기기 ── */
  // A run that already sits in a slot, or a first morning nobody has played, must not push out the run kept earlier.
  function keeps(){
    if(untouched()||print(S)===filed)return false;
    const old=readSave(BACKUP_KEY);
    return grown(S)||!old||!grown(old);
  }
  function write(k){
    try{localStorage.setItem(k,JSON.stringify({...S,savedAt:Date.now()}));return true;}
    catch{toast('이 기기의 저장 공간을 쓸 수 없습니다.');return false;}
  }
  function keep(){return !keeps()||write(BACKUP_KEY);}
  function promise(){
    if(keeps())return '하던 판('+where(S)+')은 ‘바로 전 판’ 칸에 남아 다시 불러올 수 있습니다.';
    if(untouched())return '';
    return print(S)===filed?'하던 판은 이미 칸에 저장되어 있습니다.':'하던 판은 막 시작한 판이라 따로 남기지 않습니다.';
  }

  /* ── 저장과 불러오기 ── */
  function store(n){
    asked=null;
    if(!write(key(n)))return false;
    filed=print(S);sfx('stamp');paint();toast(label(n)+'에 저장했습니다 · '+where(S));
    return true;
  }
  // Everything that swaps the running game ends here, whether it began on the title or inside the game.
  function adopt(state,message){
    if(!keep())return false;
    delete state.savedAt;
    // A night or a timed harvest waits behind the pause card until the player has looked around.
    state.userPaused=state.phase==='combat'||state.phase==='prep'&&state.day?.stage==='harvest';
    initState(state);
    enter(message);return true;
  }
  function enter(message){
    asked=null;activePanel='';closePanel(true);
    if(TitleScreen.open()){news=message;saveGame();TitleScreen.finish();return;}
    restoreSpecial();refresh();saveGame();toast(message);
  }
  function arrive(){if(news){toast(news);news='';}}
  function load(n){
    const state=readSave(key(n));
    if(!state){asked=null;paint();toast('이 칸에는 불러올 판이 없습니다.');return false;}
    if(!adopt(state,label(n)+'에서 불러왔습니다 · '+where(state)))return false;
    // The kept run is the only copy once it is taken back, so it still counts as unsaved.
    filed=n==='before'?'':print(S);return true;
  }
  function take(text){
    const state=SaveCode.decode(text);
    if(!state||!validateSave(state)){toast('저장 코드를 읽을 수 없습니다. 처음부터 끝까지 그대로 붙여 넣었는지 확인하세요.');return false;}
    if(!adopt(state,'저장 코드로 진행을 이어받았습니다.'))return false;
    filed='';return true;
  }

  /* ── 처음부터 하기 ── */
  // growth: facilities, research, training and records stay, as after a fallen night. Otherwise only the device settings stay.
  function begin(growth){
    if(!keep())return false;
    asked=null;filed='';
    if(growth){
      pendingSeed=String(freshSeed());restart();
      if(TitleScreen.open()){news='성장을 이어 첫날 새벽으로 돌아왔습니다.';TitleScreen.finish();}
      return true;
    }
    const habits=Object.fromEntries(HABITS.filter(k=>k in S.meta).map(k=>[k,S.meta[k]]));
    initState(null,freshSeed(),habits);activePanel='';closePanel(true);saveGame();
    if(TitleScreen.open())TitleScreen.tale();else toTitle(true);
    return true;
  }

  /* ── 화면 ── */
  const button=(text,call,extra='')=>'<button type="button"'+(extra?' class="'+extra+'"':'')+' onclick="SaveRoom.'+call+'">'+text+'</button>';
  const ref=n=>n==='before'?'&quot;before&quot;':n;
  function card(n){
    const s=readSave(key(n)),title=TitleScreen.open();if(!s&&n==='before')return '';
    const mine=asked&&asked.n===n?asked.act:'';
    let foot='';
    if(mine==='save')foot='<span class="svAsk">이 칸의 판을 지우고 지금 판을 저장할까요?</span><span class="svDo">'+button('그만두기','ask()')+button('덮어쓰기','store('+n+')','svGo')+'</span>';
    else if(mine==='load')foot='<span class="svAsk">'+(promise()||'이 판을 엽니다.')+'</span><span class="svDo">'+button('그만두기','ask()')+button('이 판 열기','load('+ref(n)+')','svGo')+'</span>';
    else{
      const put=title||n==='before'?'':button('여기에 저장',s?'ask(&quot;save&quot;,'+n+')':'store('+n+')');
      const get=s?button('불러오기',title&&untouched()?'load('+ref(n)+')':'ask(&quot;load&quot;,'+ref(n)+')','svGo'):'';
      foot=put||get?'<span class="svDo">'+put+get+'</span>':'';
    }
    return '<li class="svCard'+(s?'':' empty')+(mine?' asking':'')+'"><b>'+label(n)+(s&&when(s)?'<time>'+when(s)+'</time>':'')+'</b>'+
      (s?'<strong>'+where(s)+'</strong><span>'+detail(s)+'</span>':'<span>비어 있습니다</span>')+foot+'</li>';
  }
  function beginning(){
    const s=promise();
    return '<div class="svRoom svBegin"><button type="button" class="svWay svAll" onclick="SaveRoom.begin(false)"><b>모두 비우고 처음부터</b><span>시설, 연구, 영웅 수련, 도감, 되찾은 고을까지 비우고 서막부터 다시 봅니다.</span></button>'+
      '<button type="button" class="svWay" onclick="SaveRoom.begin(true)"><b>성장은 남기고 첫날부터</b><span>시설, 연구, 영웅 수련, 도감, 되찾은 고을은 이어 가고 편성, 약재, 엽전, 유물만 첫날로 돌립니다.</span></button>'+
      (s?'<span class="svNote">'+s+'</span>':'')+'<span class="svDo">'+button('그만두기','back()')+'</span></div>';
  }
  function code(){
    const title=TitleScreen.open();
    return '<details class="svCode"><summary>다른 기기로 옮기기 · 저장 코드</summary><p>게임을 지우거나 기기를 바꾸면 저장이 사라집니다. 저장 코드를 복사해 두었다가 새 기기에 붙여 넣으면 이어서 할 수 있습니다.</p>'+
      (title&&untouched()?'':'<div class="actions"><button type="button" onclick="showSaveCode()">저장 코드 복사</button></div><textarea id="saveCodeOut" readonly rows="3" hidden aria-label="저장 코드"></textarea>')+
      '<textarea id="saveCodeIn" rows="3" placeholder="HYB2. 로 시작하는 저장 코드를 붙여 넣으세요" aria-label="붙여 넣을 저장 코드"></textarea><div class="actions"><button type="button" onclick="SaveRoom.take(saveCodeBox())">코드로 이어받기</button></div><p>이어받으면 지금 판 대신 코드의 판이 열립니다.</p></details>';
  }
  function view(){
    if(asked?.act==='begin')return beginning();
    const title=TitleScreen.open();
    return '<div class="svRoom">'+(title?'':'<div class="svNow"><b>지금 판<time>저절로 저장됨</time></b><strong>'+where(S)+'</strong><span>'+detail(S)+'</span></div>')+
      '<ol class="svList">'+[0,1,2,'before'].map(card).join('')+'</ol>'+
      (title?'':'<span class="svDo svEnd">'+button('처음부터 하기','fresh()')+'<button type="button" onclick="toTitle()">첫 화면으로</button></span>')+code()+'</div>';
  }
  // The same doors on the pause card of every full-screen scene, where the header's gear is out of sight.
  function rest(){
    return '<div class="nsRestRow">'+button('저장 · 불러오기','open()')+button('처음부터 하기','fresh()')+'</div><button type="button" onclick="toTitle()">첫 화면으로</button>';
  }
  function paint(){
    if(TitleScreen.open())TitleScreen.room(asked?.act==='begin'?'처음부터 하기':'불러오기',view());
    else if(activePanel==='saves')renderPanel();
  }
  function ask(act,n){asked=act?{act,n}:null;paint();}
  function reset(){asked=null;direct=false;}
  // Opened from the title's own button the choice stands alone, so stepping back leaves the room.
  function fresh(){
    direct=TitleScreen.open()||activePanel!=='saves';
    if(!TitleScreen.open()&&activePanel!=='saves'){openPanel('saves');direct=true;}
    asked={act:'begin'};paint();
  }
  function open(){reset();if(TitleScreen.open())paint();else openPanel('saves');}
  function back(){
    const leave=direct;reset();
    if(!leave)paint();else if(TitleScreen.open())TitleScreen.room();else MobilePlay.returnPanel();
  }
  return {where,rest,store,load,take,keep,begin,fresh,open,back,ask,view,reset,arrive};
})();

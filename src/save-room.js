/* 저장·불러오기와 처음부터 하기(2026-12-25). 첫 화면과 게임 안 '저장·불러오기' 창이 같은 내용을 쓴다.
   지금 판은 예전처럼 저절로 저장되고, 여기서는 칸 셋에 따로 남기거나 되돌린다. 첫째 칸은 예전 '수동 저장'과 같은 열쇠라 그대로 읽힌다.
   판을 통째로 바꾸는 일(불러오기, 저장 코드, 처음부터 하기) 앞에서는 하던 판을 '바로 전 판' 칸에 남겨 되돌릴 수 있게 한다. */
const SaveRoom=(()=>{
  const NAMES=['첫째 칸','둘째 칸','셋째 칸'];
  // What a player set for the device, not what was earned; a new beginning keeps these.
  const HABITS=['sound','music','volume','mute','haptics','graphics','graphicsChosen','graphicsAuto','thriftNoted','stepUnlock','defaultDifficulty','jarThrown','powersMerged','delegate','campHand','byMyself','agencyTold'];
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
    catch{toast('이 기기의 저장 공간을 열 수 없습니다.');return false;}
  }
  function keep(){return !keeps()||write(BACKUP_KEY);}
  function promise(){
    if(keeps())return '하던 판('+where(S)+')은 ‘바로 전 판’ 칸에 고스란히 남겨 두었습니다. 언제든 다시 불러올 수 있습니다.';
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
  // A file can come from anywhere: if its contents cannot be opened, the run in hand goes on untouched.
  function adopt(state,message){
    const was=JSON.stringify(S),spare=keeps()?JSON.stringify({...S,savedAt:Date.now()}):'';
    delete state.savedAt;
    // A night or a timed harvest waits behind the pause card until the player has looked around.
    state.userPaused=state.phase==='combat'||state.phase==='prep'&&state.day?.stage==='harvest';
    try{initState(state);refresh();if(spare)localStorage.setItem(BACKUP_KEY,spare);}
    catch{initState(JSON.parse(was));refresh();toast('이 판을 열 수 없습니다. 하던 판은 그대로 있습니다.');return false;}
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
  // Text that holds a save code, pasted or read from a file, becomes a run or a reason why not.
  function parse(text,what){
    const state=SaveCode.decode(text);
    if(!state||!validateSave(state)){toast(what);return null;}
    if(state.revision>base(0).revision){toast('더 최신 판본에서 저장한 기록입니다. 게임을 새로 고친 뒤 다시 열어 주세요.');return null;}
    return state;
  }
  function take(text){
    const state=parse(text,'저장 코드를 읽을 수 없습니다. 처음부터 끝까지 빠짐없이 붙여 넣었는지 살펴 주세요.');
    if(!state||!adopt(state,'저장 코드로 지난 여정을 이어받았습니다.'))return false;
    filed='';return true;
  }

  /* ── 세이브 파일: 저장 코드를 담은 글 파일이라, 어느 기기의 파일 앱이나 메신저로도 옮길 수 있다 ── */
  // Plain letters only: some browsers and messengers drop a Korean file name altogether.
  function fileName(){
    const d=new Date(),two=n=>String(n).padStart(2,'0');
    return 'hanyakbang-day'+S.wave+'-'+d.getFullYear()+two(d.getMonth()+1)+two(d.getDate())+'-'+two(d.getHours())+two(d.getMinutes())+'.txt';
  }
  // The code stands last, because the reader takes everything after its mark.
  const fileText=()=>'한약BANG! 세이브 파일 · '+where(S)+'\n게임의 저장·불러오기에서 ‘파일 불러오기’로 여세요.\n\n'+SaveCode.encode({...S,savedAt:Date.now()})+'\n';
  const asFile=()=>new File([fileText()],fileName(),{type:'text/plain'});
  function sendable(){try{return !About.isApp()&&!!navigator.canShare?.({files:[new File(['.'],'a.txt',{type:'text/plain'})]});}catch{return false;}}
  async function download(){
    const name=fileName();
    // The Android shell has no download manager for the page; its own plugin asks where to put the file.
    if(About.isApp()){
      try{const r=await window.Capacitor.nativePromise('SaveFile','save',{name,text:fileText()});if(r?.saved)toast('세이브 파일을 만들었습니다.');}
      catch{toast('파일을 만들지 못했습니다. 아래 저장 코드를 복사해 옮겨 주세요.');}
      return;
    }
    const a=document.createElement('a'),url=URL.createObjectURL(asFile());
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
    toast('세이브 파일을 내려받습니다 · '+name);
  }
  async function send(){
    try{await navigator.share({files:[asFile()]});}
    catch(e){if(e?.name!=='AbortError')toast('보내지 못했습니다. 세이브 파일을 만들어 직접 옮겨 주세요.');}
  }
  function pick(){
    const box=document.createElement('input');box.type='file';box.hidden=true;
    box.addEventListener('change',()=>{const f=box.files?.[0];box.remove();if(f)read(f);});
    box.addEventListener('cancel',()=>box.remove());
    document.body.append(box);box.click();
  }
  async function read(file){
    let text='';
    // A save is a few dozen kilobytes; a photo or a film picked by mistake is not worth reading.
    if(file.size<4e6)try{text=await file.text();}catch{}
    return receive(text);
  }
  function receive(text){
    const state=parse(text,'세이브 파일이 아니거나 내용이 깨졌습니다. 이 게임에서 만든 파일인지 확인해 주세요.');
    if(!state)return false;
    asked={act:'file',state};
    if(untouched())return openFile();
    paint();return true;
  }
  function openFile(){
    const state=asked?.state;
    if(!state||!adopt(state,'세이브 파일에서 이어 합니다 · '+where(state)))return false;
    filed='';return true;
  }

  /* ── 처음부터 하기 ── */
  // growth: facilities, research, training and records stay, as after a fallen night. Otherwise only the device settings stay.
  function begin(growth){
    if(!keep())return false;
    asked=null;filed='';
    if(growth){
      pendingSeed=String(freshSeed());restart();
      if(TitleScreen.open()){news='영구 성장은 고스란히 품은 채 첫날 새벽으로 돌아왔습니다.';TitleScreen.finish();}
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
    if(mine==='save')foot='<span class="svAsk">이 칸의 기록을 지우고 지금 판으로 덮어쓸까요?</span><span class="svDo">'+button('그만두기','ask()')+button('덮어쓰기','store('+n+')','svGo')+'</span>';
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
    return '<div class="svRoom svBegin"><button type="button" class="svWay svAll" onclick="SaveRoom.begin(false)"><b>모두 비우고 처음부터</b><span>시설, 연구, 영웅 수련, 도감, 되찾은 고을까지 말끔히 비우고 서막부터 다시 엽니다.</span></button>'+
      '<button type="button" class="svWay" onclick="SaveRoom.begin(true)"><b>성장은 남기고 첫날부터</b><span>시설, 연구, 영웅 수련, 도감, 되찾은 고을은 그대로 품고, 편성과 약재·엽전·유물만 첫날로 되돌립니다.</span></button>'+
      (s?'<span class="svNote">'+s+'</span>':'')+'<span class="svDo">'+button('그만두기','back()')+'</span></div>';
  }
  function files(){
    if(asked?.act==='file'){
      const s=asked.state;
      return '<div class="svCard asking svFile"><b>세이브 파일'+(when(s)?'<time>'+when(s)+'</time>':'')+'</b><strong>'+where(s)+'</strong><span>'+detail(s)+'</span><span class="svAsk">'+(promise()||'이 판을 엽니다.')+'</span><span class="svDo">'+button('그만두기','ask()')+button('이 판 열기','openFile()','svGo')+'</span></div>';
    }
    const bare=TitleScreen.open()&&untouched();
    return '<div class="svNow svFile"><b>세이브 파일</b><span>'+(bare?'다른 기기에서 만든 세이브 파일을 열면 그 판을 이어서 합니다.':'지금 판을 파일로 만들어 두면 폰이든 PC든 다른 기기에서 열어 이어서 할 수 있습니다.')+'</span><span class="svDo">'+
      (bare?'':button('파일로 저장','download()'))+button('파일 불러오기','pick()','svGo')+'</span>'+(!bare&&sendable()?'<span class="svDo">'+button('파일을 다른 앱으로 보내기','send()')+'</span>':'')+'</div>';
  }
  function code(){
    const title=TitleScreen.open();
    return '<details class="svCode"><summary>파일을 쓸 수 없을 때 · 저장 코드</summary><p>저장 코드를 복사해 두었다가 다른 기기에 붙여 넣어도 이어서 할 수 있습니다.</p>'+
      (title&&untouched()?'':'<div class="actions"><button type="button" onclick="showSaveCode()">저장 코드 복사</button></div><textarea id="saveCodeOut" readonly rows="3" hidden aria-label="저장 코드"></textarea>')+
      '<textarea id="saveCodeIn" rows="3" placeholder="HYB2. 로 시작하는 저장 코드를 붙여 넣으세요" aria-label="붙여 넣을 저장 코드"></textarea><div class="actions"><button type="button" onclick="SaveRoom.take(saveCodeBox())">코드로 이어받기</button></div><p>이어받으면 지금 판 대신 코드의 판이 열립니다.</p></details>';
  }
  function view(){
    if(asked?.act==='begin')return beginning();
    const title=TitleScreen.open();
    return '<div class="svRoom">'+(title?'':'<div class="svNow"><b>지금 판<time>저절로 저장됨</time></b><strong>'+where(S)+'</strong><span>'+detail(S)+'</span></div>')+
      '<ol class="svList">'+[0,1,2,'before'].map(card).join('')+'</ol>'+
      (title?'':'<span class="svDo svEnd">'+button('처음부터 하기','fresh()')+'<button type="button" onclick="toTitle()">첫 화면으로</button></span>')+files()+code()+'</div>';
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
  return {where,rest,store,load,take,fileName,fileText,download,send,pick,read,receive,openFile,keep,begin,fresh,open,back,ask,view,reset,arrive};
})();

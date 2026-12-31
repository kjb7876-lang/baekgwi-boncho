/* 날씨 윷: 아침마다 윷가락 네 개를 던져 그날 날씨를 정한다. 던진 결과는 저장된다. */
const Weather = (() => {
  'use strict';
  /* 가락 하나가 평평한 배를 위로 보일 확률. 둥근 등보다 평평한 배가 잘 나온다는 놀이판 감각을 따른다. */
  const FLAT = .6;
  /* 0번 가락이 뒷도 표시 가락. 그 가락 하나만 배가 나오면 백도. */
  const tiers = [
    {id:'backdo',name:'백도',rank:0,weathers:['drought'],mood:'최악'},
    {id:'do',name:'도',rank:1,weathers:['snow','flood'],mood:'나쁨'},
    {id:'gae',name:'개',rank:2,weathers:['frost'],mood:'조금 나쁨'},
    {id:'geol',name:'걸',rank:3,weathers:['clear'],mood:'조금 좋음'},
    {id:'yut',name:'윷',rank:4,weathers:['rain'],mood:'좋음'},
    {id:'mo',name:'모',rank:5,weathers:['bumper'],mood:'최상'}
  ];
  const tierOf = Object.fromEntries(tiers.map(t=>[t.id,t]));
  const specs={
    clear:{name:'맑음',rate:1,mark:'',count:0,note:'밭 구석구석 따스한 햇살이 듭니다.'},
    rain:{name:'단비',rate:.94,mark:'dew',count:6,note:'이슬 맺힌 칸을 거두면 수확량이 두 배로 뜁니다.'},
    frost:{name:'서리',rate:1.06,mark:'ice',count:4,note:'서리 낀 칸의 첫 수확은 절반입니다. 바로 옆에서 맞추면 서리가 녹습니다.'},
    snow:{name:'폭설',rate:1.13,mark:'ice',count:9,note:'눈 덮인 아홉 칸의 첫 수확은 절반입니다. 이웃 칸을 맞춰 눈부터 녹이세요.'},
    drought:{name:'가뭄',rate:1.17,mark:'dry',count:8,note:'메마른 칸의 수확은 절반입니다. 한 줄로 네 칸 이상 맞추면 물꼬가 트입니다.'},
    flood:{name:'홍수',rate:1.10,mark:'mud',count:7,note:'물에 잠긴 이랑은 수확이 절반입니다. 특수 약재를 터뜨리면 물이 빠집니다.'},
    bumper:{name:'풍년',rate:.91,mark:'',count:0,note:'일반 매치에도 15% 확률로 줄 수확 약재가 돋아납니다.'}
  };
  // One short line for the field itself, where nobody stops to read a paragraph.
  const tips={clear:'이웃한 약재를 밀어 셋을 맞추기',rain:'이슬 칸은 두 배',frost:'서리 칸은 옆에서 녹이기',snow:'눈 칸은 옆에서 녹이기',drought:'넷 이상 맞추면 물꼬 트임',flood:'특수 약재로 물 빼기',bumper:'줄 약재가 저절로 자람'};
  const fallbackYield={clear:1.08,rain:1.2,frost:.95,snow:.88,drought:.8,flood:.9,bumper:1.4};
  // Seconds of sunlight on a clear day. The field is the heart of the day, so it gets a round's worth;
  // with the waits for great effects a round lasts about two minutes (docs/harvest-shorter-2026-12-30.md).
  const SUN={story:29,standard:21,hard:17}, HELP=7;
  const prepSeconds = 3, startCueSeconds = .65, rollSeconds = .9;
  let beat = 1;
  const terrainNames={dew:'이슬',ice:'서리',dry:'마른 흙',mud:'침수'};
  const day=()=>S.day;
  function fresh(){return {v:2,sticks:null,tier:null,weather:null,throws:0,rolling:0,idle:.95};}
  function initDay(){
    const d=day();if(!d)return null;
    if(!d.sky||d.sky.v!==2)d.sky=fresh();
    const s=d.sky;
    if(s.tier&&!tierOf[s.tier])Object.assign(s,fresh());
    return s;
  }
  function usable(stage){return S.phase==='prep' && day()?.stage===stage && !(typeof paused==='function'&&paused());}
  function notify(){if(typeof refresh==='function')refresh();if(typeof saveGame==='function')saveGame();}
  function moment(){
    if(typeof DayClimate!=='undefined')return DayClimate.current()||{id:'clear',harvest:1};
    const id=day()?.weather||'clear';return {id,harvest:fallbackYield[id]||1};
  }
  function dayspec(id){return specs[id||moment().id]||specs.clear;}
  /* 배(평평한 면)가 나온 가락 수로 끗을 읽는다. 배 하나가 표시 가락이면 백도. */
  function outcome(sticks){
    const flats=sticks.filter(Boolean).length;
    if(flats===0)return 'mo';
    if(flats===1)return sticks[0]?'backdo':'do';
    return ['','','gae','geol','yut'][flats];
  }
  /* 첫날은 기본 흐름을 끝까지 겪어 보도록 걸·윷·모(맑음·단비·풍년)만 나온다. */
  const gentle=()=>typeof S!=='undefined'&&(S.wave===1||Plans.mod('gentle')>0);
  const GENTLE_RANK=3;
  function oddsToday(){
    const o=odds();if(!gentle())return o;
    let sum=0;for(const t of tiers)if(t.rank>=GENTLE_RANK)sum+=o[t.id];
    return Object.fromEntries(tiers.map(t=>[t.id,t.rank>=GENTLE_RANK?o[t.id]/sum*100:0]));
  }
  function odds(p=FLAT){
    const q=1-p,c=[1,4,6,4,1],out={};
    out.mo=q**4;
    out.backdo=p*q**3;
    out.do=3*p*q**3;
    out.gae=c[2]*p**2*q**2;
    out.geol=c[3]*p**3*q;
    out.yut=p**4;
    return Object.fromEntries(tiers.map(t=>[t.id,out[t.id]*100]));
  }
  function rethrowOdds(tier){
    const o=oddsToday(),rank=tierOf[tier].rank;let up=0,same=0,down=0;
    for(const t of tiers){const n=o[t.id];if(t.rank>rank)up+=n;else if(t.rank<rank)down+=n;else same+=n;}
    return {up,same,down};
  }
  function canRethrow(s){return !!s?.tier&&s.throws<2&&s.rolling<=0;}
  function roll(s){
    let tries=0;
    do{s.sticks=Array.from({length:4},()=>rng()<FLAT);s.tier=outcome(s.sticks);}
    while(gentle()&&tierOf[s.tier].rank<GENTLE_RANK&&++tries<60);
    if(gentle()&&tierOf[s.tier].rank<GENTLE_RANK){s.sticks=[true,true,true,false];s.tier='geol';}
    const pool=tierOf[s.tier].weathers;
    s.weather=pool[pool.length>1?Math.floor(rng()*pool.length):0];
    s.throws++;s.rolling=rollSeconds;s.idle=.9;
    // The phone's yard plays each stick as it lands; elsewhere one sound carries the whole throw.
    if(typeof sfx==='function')sfx(typeof DayStage!=='undefined'&&DayStage.active()?'whoosh':'yut');
  }
  function spin(){
    if(!usable('weather'))return false;
    const s=initDay();if(s.tier)return false;
    roll(s);notify();return true;
  }
  function rethrow(){
    if(!usable('weather'))return false;
    const s=initDay();if(!canRethrow(s))return false;
    roll(s);notify();return true;
  }
  function skip(){
    const s=initDay();if(!s||!(s.rolling>0))return false;
    s.rolling=0;notify();return true;
  }
  function farmSkill(){
    const farm=Number(S.meta?.facilities?.farm)||0, hunting=typeof Roster!=='undefined'&&Roster.synergies?Roster.synergies()['수렵']||0:0;
    return Math.min(5,farm)+Math.min(3,Math.floor(hunting/2));
  }
  function marks(id){
    const spec=dayspec(id);if(!spec.count)return [];
    if(id==='flood'){const row=Math.floor(rng()*7)*7;return Array.from({length:7},(_,i)=>row+i);}
    const choices=Array.from({length:49},(_,i)=>i);
    for(let i=0;i<spec.count;i++){const j=i+Math.floor(rng()*(49-i));[choices[i],choices[j]]=[choices[j],choices[i]];}
    return choices.slice(0,spec.count);
  }
  function beginHarvest(){
    if(!usable('weather'))return false;
    const s=initDay();if(!s.tier||s.rolling>0)return false;
    const d=day(),id=s.weather;
    d.weather=id;
    const skill=farmSkill(),base=(SUN[S.difficulty]||SUN.standard)+(S.wave===1?7:0)+skill+Plans.mod('sun');
    d.stage='harvest';d.harvest={base,work:base,readyLeft:prepSeconds,moves:0,stored:0,byHerb:{},marks:marks(id),skillUsed:false,skillBonus:skill,weather:id,tier:s.tier};
    d.harvest.pool=IngredientStock.fieldPool(Rx.materialCost(d.formula.base),S.inventory,S.meta.garden.crop);
    d.harvest.turned=false;Joy.begin(d.harvest);
    if(typeof Puzzle!=='undefined')Puzzle.newBoard();
    if(typeof DayClimate!=='undefined')DayClimate.activate(id);
    notify();
    // The curtain hides the first second, so the three counts share the two seconds and a bit that can be seen.
    beat=Ceremony.curtain('field',specs[id].name+' · '+tips[id])?.75:1;return true;
  }
  function preparing() {
    return day()?.stage === 'harvest' && day().harvest?.readyLeft > 0;
  }
  function drawCountdown() {
    const cue = $('harvestCue'), board = $('board');
    const left = day()?.stage === 'harvest' ? day().harvest?.readyLeft : undefined;
    const mode = left > 0 ? 'ready' : left > -startCueSeconds ? 'go' : '';
    const label = mode === 'ready' ? String(Math.min(prepSeconds, Math.ceil(left / beat - 1e-9))) : mode ? '시작!' : '';
    if (cue.dataset.mode !== mode) {
      cue.dataset.mode = mode;
      cue.hidden = !mode;
      if (mode === 'ready') board.setAttribute('aria-disabled', 'true');
      else board.removeAttribute('aria-disabled');
    }
    setText('harvestCueNumber', label);
    setText('harvestAnnouncement', mode === 'ready' ? '수확 준비 ' + label : label);
  }
  function stepCountdown(dt) {
    const harvest = day()?.harvest;
    if (day()?.stage !== 'harvest' || !Number.isFinite(harvest?.readyLeft) ||
        harvest.readyLeft <= -startCueSeconds) return dt;
    const before = harvest.readyLeft;
    const left = before - dt;
    harvest.readyLeft = Math.abs(left) < 1e-9 ? 0 : Math.max(-startCueSeconds, left);
    drawCountdown();
    if (before > 0 && harvest.readyLeft <= 0) notify();
    const playableSeconds = dt - Math.max(0, before);
    return playableSeconds > 1e-9 ? playableSeconds : 0;
  }
  function remaining(){
    const h=day()?.harvest;return h?Math.max(0,h.work/dayspec().rate):0;
  }
  function rotateField(){
    const h=day()?.harvest;
    if(!canRotate())return false;
    h.pool=IngredientStock.fieldPool(Rx.materialCost(day().formula.base),S.inventory,S.meta.garden.crop,h.pool);
    h.turned=true;Joy.plant(h);
    h.work=Math.max(0,h.work-2*dayspec().rate);
    Puzzle.newBoard(S.puzzle);
    notify();return true;
  }
  // What tonight's line still lacks of a herb that does not grow in this furrow.
  function missing(h){
    const want=Dosing.fieldCost(Rx.materialCost(day().formula.base)||{}).cost;
    return Object.keys(want).filter(id=>!h.pool.includes(id)&&(S.inventory[id]||0)<want[id]);
  }
  // `soon` leaves out the move still playing on the board: the button stays lit and waits its turn.
  function canRotate(soon){
    const h=day()?.harvest;
    return usable('harvest')&&!preparing()&&h?.pool&&!h.turned&&remaining()>3&&(soon||!Puzzle.busy())&&missing(h).length>0;
  }
  function bonusSupply(h){
    if(!h.pool||h.moves%2)return;
    // The scarcest first, so what is sent up from the next furrow adds up to whole doses.
    const id=missing(h).sort((a,b)=>(S.inventory[a]||0)-(S.inventory[b]||0))[0];
    if(id)record(id,Economy.add(id,1));
  }
  function skill(){
    if(!usable('harvest') || preparing())return false;
    const h=day().harvest;if(!h||h.skillUsed||h.work<=0)return false;
    h.skillUsed=true;h.work+=HELP*dayspec().rate;
    if(['ice','dry','mud'].includes(dayspec().mark))h.marks=[];
    if(typeof sfx==='function')sfx('move');
    if(typeof Puzzle!=='undefined')Puzzle.terrainPaint();
    notify();return true;
  }
  // Goes home early: the sun drops at once and the last light still has its turn.
  function finish(){
    const h=day()?.harvest;if(S.phase!=='prep'||day()?.stage!=='harvest'||!h||preparing()||h.work<=0)return false;
    h.fever=0;h.work=0;notify();return true;
  }
  function terrain(i){
    const d=day(),h=d?.harvest;
    return d?.stage==='harvest'&&h&&h.weather===moment().id&&h.marks.includes(i)?dayspec(h.weather).mark:'';
  }
  function rules(){
    return usable('harvest') && moment().id==='bumper' ? .15 : 0;
  }
  function speed(){
    const id=moment().id;return id==='snow'?1.27:id==='frost'?1.12:id==='bumper'?.88:1;
  }
  function onMove(){const h=day()?.harvest;if(h){h.moves++;bonusSupply(h);}}
  function resolveStage(stage,board){
    const d=day(),h=d?.harvest;
    if(d?.stage!=='harvest'||!h)return {};
    const climate=moment(),id=climate.id,marks=id===h.weather?h.marks:[],marked=new Set(marks);
    const rates=Number(climate.harvest)>0?climate.harvest:1;
    const yieldByHerb={};
    for(const i of stage.removed){
      const herb=board[i].h,amt=marked.has(i)?(id==='rain'?2:.5):1;
      yieldByHerb[herb]=(yieldByHerb[herb]||0)+amt*rates;
    }
    if(!marks.length)return yieldByHerb;
    const cleared=new Set(stage.removed);
    if(id==='rain'){h.marks=marks.filter(i=>!cleared.has(i));}
    if(id==='snow'||id==='frost')h.marks=marks.filter(i=>!stage.removed.some(j=>Math.abs(i%7-j%7)+Math.abs(Math.floor(i/7)-Math.floor(j/7))<=1));
    if((id==='drought'&&stage.longest>=4)||(id==='flood'&&stage.triggered.length))h.marks=[];
    return yieldByHerb;
  }
  function record(herb,n){const h=day()?.harvest;if(h&&n>0){h.lastHerb=herb;h.stored+=n;h.byHerb[herb]=(h.byHerb[herb]||0)+n;}}
  function summary(){
    const h=day()?.harvest;if(!h)return '아직 거둔 약재가 없습니다.';
    return '교환 '+h.moves+'회 · 약장 입고 '+h.stored+'개';
  }
  const pct=n=>Number(n.toFixed(1))+'%';
  function stickCells(s){
    const shown=s.sticks||[null,null,null,null],busy=s.rolling>0;
    return shown.map((flat,i)=>{
      const face=busy||flat===null?'idle':flat?'flat':'round';
      const label=(i===0?'뒷도 표시 가락 · ':'')+(face==='flat'?'배':face==='round'?'등':'아직');
      return '<i class="yutStick'+(i===0?' yutMarked':'')+'" data-face="'+face+'" style="--i:'+i+'" role="img" aria-label="'+label+'"><i></i></i>';
    }).join('');
  }
  function drawForecast(id){
    const w=DayClimate.preview(id);
    return '<div class="wxImpacts"><span>수확량 <b>'+DayClimate.delta(w.harvest)+'</b></span><span>적 이동 <b>'+DayClimate.delta(w.enemy)+'</b></span><span>시세 <b>'+DayClimate.delta(w.trade)+'</b></span></div><details class="wxForecast"><summary>고을 전체 효과 · '+DayClimate.format(w.duration)+'</summary><p>재배 '+DayClimate.delta(w.farm)+' · 전탕 '+DayClimate.delta(w.brew)+' · 아군 공속 '+DayClimate.delta(w.ally)+'</p><p>고용비 '+DayClimate.delta(w.hire)+' · 희귀 상단 '+DayClimate.delta(w.rare)+' · 정찰 '+DayClimate.delta(w.scout,true)+'</p></details>';
  }
  function weatherNames(t){return t.weathers.map(id=>specs[id].name).join('·');}
  function oddsTable(current){
    const o=oddsToday();
    return (gentle()?'<p class="wxNudge">'+(S.wave===1?'첫날은':'오늘은')+' 하늘이 돕습니다. 걸·윷·모만 나와 맑음·단비·풍년 가운데 하나입니다.</p>':'')+'<ol class="yutOdds" aria-label="끗별 확률">'+tiers.map(t=>'<li'+(t.id===current?' aria-current="true"':'')+' data-rank="'+t.rank+'"><b>'+t.name+'</b><span>'+weatherNames(t)+'</span><small>'+pct(o[t.id])+'</small></li>').join('')+'</ol>';
  }
  function rethrowPanel(s){
    if(s.throws>=2)return '<p class="wxNudge">오늘 다시 던지기를 썼습니다. 이 날씨로 갑니다.</p>';
    const r=rethrowOdds(s.tier);
    return '<section class="wxReview"><div><b>한 번 더 던지면</b><small>하루 한 번 · 새 결과를 따라야 함</small></div><p class="yutSplit"><span class="up">더 좋아짐 <b>'+pct(r.up)+'</b></span><span>같은 끗 <b>'+pct(r.same)+'</b></span><span class="down">더 나빠짐 <b>'+pct(r.down)+'</b></span></p><button type="button" onclick="Weather.rethrow()">윷 다시 던지기 · 무료 1회</button></section>';
  }
  function rulesPanel(){
    return '<details class="wxRulebook"><summary>윷 끗과 확률 계산</summary><p>가락 넷을 던집니다. 가락마다 평평한 배가 위로 올 확률을 '+Math.round(FLAT*100)+'%로 잡았습니다. 배가 하나면 도, 둘이면 개, 셋이면 걸, 넷이면 윷, 하나도 없으면 모입니다. 표시가 있는 가락 하나만 배가 나오면 백도입니다.</p><p>그래서 개와 걸이 가장 흔하고, 백도와 모는 드뭅니다. 도가 나오면 폭설과 홍수 가운데 하나가 반반으로 옵니다. 결과를 본 뒤 하루 한 번 다시 던질 수 있지만, 다시 던진 결과는 되돌릴 수 없습니다.</p></details>';
  }
  function panel(){
    const s=initDay();if(!s)return '';
    const busy=s.rolling>0,done=s.tier&&!busy,t=done?tierOf[s.tier]:null,id=done?s.weather:null;
    const head='<div class="wxDial yutDial" '+(busy?'onclick="Weather.skip()" ':'')+'data-rolling="'+busy+'"><div class="yutSticks" aria-hidden="'+busy+'">'+stickCells(s)+'</div><div class="wxResult" aria-live="polite">'+(busy?'<small>윷가락이 구르는 중</small><b>···</b><small>눌러서 바로 보기</small>':t?'<small>'+t.name+' · '+t.mood+'</small><b>'+specs[id].name+'</b><small>오늘의 날씨</small>':'<small>아침 날씨 윷</small><b>오늘 날씨는?</b><small>백도 최악 · 모 최상</small>')+'</div></div>';
    const go=!s.tier?'<button type="button" class="wxGo" onclick="Weather.spin()">윷 던지기 ▸</button>':busy?'<button type="button" class="wxGo" onclick="Weather.skip()">결과 바로 보기 ▸</button>':'<button type="button" class="wxGo" onclick="Weather.beginHarvest()">'+specs[id].name+' · 밭으로 가기 ▸</button>';
    const body=done?'<p class="wxNote">'+specs[id].note+'</p>'+drawForecast(id)+rethrowPanel(s):'';
    return '<div class="wxPanel wxScry">'+head+body+go+oddsTable(done?s.tier:null)+rulesPanel()+'</div>';
  }
  function harvestPanel(){
    const h=day()?.harvest;if(!h)return '';
    const climate=moment(),id=climate.id,w=dayspec(id);
    const advice=id==='clear'?'이웃 약재를 밀어 같은 약재 셋을 맞추세요.':w.note;
    return '<div class="wxHarvest"><div class="wxFieldTop"><span><b>'+(climate.label||w.name)+'</b>'+(tierOf[h.tier]?' · 윷 '+tierOf[h.tier].name:'')+(h.skillBonus?' · 농사 숙련 +'+h.skillBonus+'초':'')+'</span><span class="wxClock">남은 <strong data-wx-time>'+Math.ceil(remaining())+'</strong>초</span></div><div class="wxTimeTrack"><i data-wx-bar></i></div><div class="wxFieldTools"><span>'+advice+' <b data-wx-crop>입고 '+h.stored+'개</b></span><button type="button" title="하루 한 번, 남은 시간 '+HELP+'초 연장과 피해 칸 복구" '+(h.skillUsed || preparing()?'disabled':'onclick="Weather.skill()"')+'>'+ (h.skillUsed?'두레 사용':'두레 +'+HELP+'초')+'</button></div>'+IngredientView.fieldControls(h)+'</div>';
  }
  function live(){
    if(typeof document==='undefined'||!day())return;
    drawCountdown();
    const rotate=document.getElementById('rotateFurrow');
    if(rotate)rotate.disabled=!canRotate();
    const h=day().harvest,board=document.getElementById('board');
    const currentId=day().stage==='harvest'?moment().id:'rest';
    if(board&&board.dataset.weather!==currentId){
      board.dataset.weather=currentId;
      if(typeof Puzzle!=='undefined')Puzzle.terrainPaint();
    }
    if(!h||day().stage!=='harvest')return;
    const left=remaining();
    const n=document.querySelector('[data-wx-time]'),bar=document.querySelector('[data-wx-bar]'),crop=document.querySelector('[data-wx-crop]');
    if(n)n.textContent=Math.ceil(left);if(crop)crop.textContent='입고 '+h.stored+'개';
    if(bar){bar.style.width=Math.min(100,Math.max(0,h.work/h.base*100))+'%';bar.classList.toggle('wxUrgent',left<=6);}
  }
  function tick(dt){
    if(!(dt>0)||!day()||S.phase!=='prep')return;
    const d=day();
    if(d.stage==='weather'){
      const s=initDay();
      if(s.rolling>0){s.rolling=Math.max(0,s.rolling-dt);if(s.rolling===0)notify();return;}
      if(S.mode==='auto'){
        s.idle-=dt;if(s.idle<=0){if(!s.tier)spin();else if(tierOf[s.tier].rank<=1&&canRethrow(s))rethrow();else beginHarvest();}
      }
    }else if(d.stage==='harvest'&&d.harvest&&!preparing()){
      const h=d.harvest;h.work=Math.max(0,h.work-Joy.run(Puzzle.flow(dt))*dayspec().rate);
      if(h.work===0){if(!Puzzle.sunset())enterCamp();return;}
      if(S.mode==='auto'&&!h.skillUsed&&remaining()<5)skill();
    }
  }
  return {initDay,spin,rethrow,skip,canRethrow,rethrowOdds,oddsToday,tiers,beginHarvest,rotateField,canRotate,skill,finish,SUN,HELP,tick,panel,harvestPanel,live,summary,remaining,preparing,stepCountdown,
    terrain,terrainNames,resolveStage,onMove,record,rules,speed,dayspec,tip:id=>tips[id]||'',specs,odds,outcome};
})();

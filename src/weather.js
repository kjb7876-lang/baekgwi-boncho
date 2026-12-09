/* 풍후패: 미리 심어 둔 밭에서 쓰는 날씨 패. 동작·결과 모두 저장된다. */
const Weather = (() => {
  'use strict';
  const fields = {
    plain:{name:'들녘',hint:'고른 무늬',weights:[34,33,33]}, bank:{name:'강변',hint:'물 48%',weights:[26,48,26]}, slope:{name:'양지',hint:'해 48%',weights:[48,26,26]}
  };
  const signs = ['해','물','바람'];
  const art = [
    '<circle cx="23" cy="17" r="7" fill="#b66b43"/><path d="M23 4v3m0 20v3m13-13h-3M13 17h-3m4-9 2 2m14 14 2 2m1-17-2 2M14 26l2-2" fill="none" stroke="#b68452" stroke-width="1.6" stroke-linecap="round"/><path d="M3 34q14-9 22-6-13 1-15 6m8 0q11-5 23-5-8 2-10 5" fill="#8d8563"/>',
    '<path d="M23 3c-2 8-9 13-9 19a9 9 0 0 0 18 0c0-5-6-13-9-19z" fill="#698f91"/><path d="M18 21q0 6 4 7" fill="none" stroke="#d3dddd" stroke-width="1.7" stroke-linecap="round"/><path d="M3 33q6-4 12-2t11 0q7-2 16 0M8 37q6-3 12-1t15-1" fill="none" stroke="#748b7a" stroke-width="1.4" stroke-linecap="round"/>',
    '<path d="M3 22q11-1 16-7t13-6q8 1 4 6-2 3-6 2m-23 9q12 0 17-4t14-3m-21 13q6-1 10-5t11-3" fill="none" stroke="#6c8278" stroke-width="2.3" stroke-linecap="round"/><path d="M12 13q2-8 13-10-3 8-13 10" fill="#819274"/>'
  ];
  const specs={
    clear:{name:'맑음',rate:1,mark:'',count:0,note:'밭 전체에 햇살이 듭니다.'},
    rain:{name:'단비',rate:.94,mark:'dew',count:6,note:'이슬 맺힌 칸을 거두면 그 칸 수확량이 두 배입니다.'},
    frost:{name:'서리',rate:1.06,mark:'ice',count:4,note:'서리 칸 첫 수확은 절반. 바로 옆에서 맞추면 서리가 녹습니다.'},
    snow:{name:'폭설',rate:1.13,mark:'ice',count:9,note:'눈 덮인 아홉 칸 첫 수확은 절반. 이웃 매치로 먼저 녹이세요.'},
    drought:{name:'가뭄',rate:1.17,mark:'dry',count:8,note:'마른 칸 수확은 절반. 한 줄 네 칸 이상 맞추면 물꼬가 열립니다.'},
    flood:{name:'홍수',rate:1.10,mark:'mud',count:7,note:'잠긴 이랑은 수확량이 절반. 특수 약재를 발동하면 물이 빠집니다.'},
    bumper:{name:'풍년',rate:.91,mark:'',count:0,note:'일반 매치에도 15% 확률로 줄 수확 약재가 자랍니다.'}
  };
  const fallbackYield={clear:1.08,rain:1.2,frost:.95,snow:.88,drought:.8,flood:.9,bumper:1.4};
  const prepSeconds = 3, startCueSeconds = .65;
  const terrainNames={dew:'이슬',ice:'서리',dry:'마른 흙',mud:'침수'};
  const day=()=>S.day;
  function initDay(){
    const d=day();if(!d)return null;
    if(!d.sky)d.sky={field:'plain',faces:null,spent:false,rolling:0,rollCol:-1,idle:.95};
    const s=d.sky;
    if(!Object.prototype.hasOwnProperty.call(fields,s.field))s.field='plain';
    if(s.stamp===undefined){
      const last=S.skyImprint;
      s.stamp=last?.day===S.wave-1&&validSign(last.sign)?last.sign:null;
    }
    if(!validSign(s.stamp))s.hold=false;
    if(!Number.isInteger(s.review))s.review=-1;
    return s;
  }
  function usable(stage){return S.phase==='prep' && day()?.stage===stage && !(typeof paused==='function'&&paused());}
  function notify(){if(typeof refresh==='function')refresh();if(typeof saveGame==='function')saveGame();}
  function moment(){
    if(typeof DayClimate!=='undefined')return DayClimate.current()||{id:'clear',harvest:1};
    const id=day()?.weather||'clear';return {id,harvest:fallbackYield[id]||1};
  }
  function dayspec(id){return specs[id||moment().id]||specs.clear;}
  function glyph(sign){
    return '<svg viewBox="0 0 45 40" aria-hidden="true" focusable="false">'+art[sign]+'</svg>';
  }
  function pickSign(weights){
    const x=rng()*100;return x<weights[0]?0:x<weights[0]+weights[1]?1:2;
  }
  function outcome(faces){
    const freq=[0,0,0];faces.forEach(id=>freq[id]++);
    if(freq.includes(3))return ['drought','flood','snow'][freq.indexOf(3)];
    if(freq.includes(2))return ['clear','rain','frost'][freq.indexOf(2)];
    return 'bumper';
  }
  function validSign(value){return Number.isInteger(value)&&value>=0&&value<3;}
  function fixed(s){return s.hold&&validSign(s.stamp);}
  function odds(field,known=[]){
    const weights=fields[field].weights;
    const result=Object.fromEntries(Object.keys(specs).map(id=>[id,0]));
    const faces=[0,0,0];
    function distribute(column,chance){
      if(column===3){result[outcome(faces)]+=chance;return;}
      if(validSign(known[column])){
        faces[column]=known[column];distribute(column+1,chance);return;
      }
      for(let i=0;i<3;i++){
        faces[column]=i;distribute(column+1,chance*weights[i]/100);
      }
    }
    distribute(0,100);
    return result;
  }
  function canReroll(s,i){
    return Number.isInteger(i)&&i>=0&&i<3&&s.faces&&!s.spent&&s.rolling<=0&&!(fixed(s)&&i===0);
  }
  function reviewOdds(s,i){
    const kept=s.faces.slice();
    kept[i]=null;
    return odds(s.field,kept);
  }
  function keep(s){return s.faces.includes(s.keep)?s.keep:s.faces[0];}
  function toggleStamp(){
    const s=initDay();
    if(!usable('weather')||!s||s.faces||!validSign(s.stamp))return false;
    s.hold=!s.hold;notify();return true;
  }
  function chooseKeep(sign){
    const s=initDay();
    if(!usable('weather')||!s?.faces||s.rolling>0||!s.faces.includes(sign))return false;
    s.keep=sign;notify();return true;
  }
  function inspect(i){
    const s=initDay();
    if(!usable('weather')||!s||!canReroll(s,i))return false;
    s.review=s.review===i?-1:i;notify();return true;
  }
  function selectField(id){
    if(!usable('weather')||!Object.prototype.hasOwnProperty.call(fields,id))return false;
    const s=initDay();if(s.faces)return false;
    s.field=id;notify();return true;
  }
  function spin(){
    if(!usable('weather'))return false;
    const s=initDay();if(s.faces)return false;
    s.faces=Array.from({length:3},(_,i)=>i===0&&fixed(s)?s.stamp:pickSign(fields[s.field].weights));
    s.review=-1;s.rolling=.58;s.rollCol=-1;s.idle=.9;
    if(typeof sfx==='function')sfx('move');notify();return true;
  }
  function reroll(i){
    if(!usable('weather'))return false;
    const s=initDay();
    if(!canReroll(s,i))return false;
    s.faces[i]=pickSign(fields[s.field].weights);s.spent=true;s.review=-1;s.rolling=.42;s.rollCol=i;s.idle=.8;
    if(typeof sfx==='function')sfx('move');notify();return true;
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
    const s=initDay();if(!s.faces||s.rolling>0)return false;
    const d=day(),id=outcome(s.faces);
    d.weather=id;
    S.skyImprint={day:S.wave,sign:keep(s)};
    const skill=farmSkill(),base=({story:32,standard:24,hard:18}[S.difficulty]||24)+(S.wave===1?4:0)+skill;
    d.stage='harvest';d.harvest={base,work:base,readyLeft:prepSeconds,moves:0,stored:0,byHerb:{},marks:marks(id),skillUsed:false,skillBonus:skill,weather:id};
    d.harvest.pool=IngredientStock.fieldPool(Rx.materialCost(d.formula.base),S.inventory,S.meta.garden.crop);
    d.harvest.turned=false;
    if(typeof Puzzle!=='undefined')Puzzle.newBoard();
    if(typeof DayClimate!=='undefined')DayClimate.activate(id);
    notify();return true;
  }
  function preparing() {
    return day()?.stage === 'harvest' && day().harvest?.readyLeft > 0;
  }
  function drawCountdown() {
    const cue = $('harvestCue'), board = $('board');
    const left = day()?.stage === 'harvest' ? day().harvest?.readyLeft : undefined;
    const mode = left > 0 ? 'ready' : left > -startCueSeconds ? 'go' : '';
    const label = mode === 'ready' ? String(Math.ceil(left - 1e-9)) : mode ? '시작!' : '';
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
    h.turned=true;
    h.work=Math.max(0,h.work-2*dayspec().rate);
    Puzzle.newBoard();
    notify();return true;
  }
  function canRotate(){
    const h=day()?.harvest;
    return usable('harvest')&&!preparing()&&h?.pool&&!h.turned&&remaining()>3&&!Puzzle.busy()&&
      Object.entries(Rx.materialCost(day().formula.base)).some(([id,n])=>!h.pool.includes(id)&&(S.inventory[id]||0)<n);
  }
  function bonusSupply(h){
    if(!h.pool||h.moves%2)return;
    const cost=Rx.materialCost(day().formula.base);
    const id=Object.keys(cost).find(id=>!h.pool.includes(id)&&(S.inventory[id]||0)<cost[id]);
    if(id)record(id,Economy.add(id,1));
  }
  function skill(){
    if(!usable('harvest') || preparing())return false;
    const h=day().harvest;if(!h||h.skillUsed||h.work<=0)return false;
    h.skillUsed=true;h.work+=4*dayspec().rate;
    if(['ice','dry','mud'].includes(dayspec().mark))h.marks=[];
    if(typeof sfx==='function')sfx('move');
    if(typeof Puzzle!=='undefined')Puzzle.terrainPaint();
    notify();return true;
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
  const disasterIds=['drought','flood','snow'];
  const pct=n=>Number(n.toFixed(1))+'%';
  const namesKR=['첫째','둘째','셋째'];
  function routePanel(s){
    const buttons=Object.entries(fields).map(([id,f])=>'<button type="button" aria-pressed="'+(s.field===id)+'" onclick="Weather.selectField(&quot;'+id+'&quot;)"><b>'+f.name+'</b><small>'+f.hint+'</small></button>').join('');
    let stamp='';
    if(validSign(s.stamp)){
      stamp='<button type="button" class="wxHold" aria-pressed="'+!!s.hold+'" onclick="Weather.toggleStamp()"><b>어제 뜬 '+signs[s.stamp]+' 탁본</b><span>'+(fixed(s)?'첫 패 고정 중 ✓':'첫 패에 고정하기')+'</span></button>';
    }
    return '<div class="wxRoutes" role="group" aria-label="약밭 터">'+buttons+'</div>'+stamp;
  }
  function reelCells(s){
    const shown=s.faces||[fixed(s)?s.stamp:null,null,null];
    return shown.map((val,i)=>{
      const chosen=s.review===i,locked=i===0&&fixed(s),can=canReroll(s,i);
      const turning=s.rolling>0&&(s.rollCol===-1||s.rollCol===i)&&!locked;
      const drawing=turning?'<i class="wxReelWindow"><i class="wxReelTape">'+[val,(val+1)%3,(val+2)%3,val].map(glyph).join('')+'</i></i>':validSign(val)?glyph(val):'<i class="wxBack" aria-hidden="true">天</i>';
      const caption=locked?'고정 · '+signs[val]:turning?'···':validSign(val)?signs[val]:namesKR[i]+' 패';
      return '<button type="button" class="wxReel'+(turning?' wxTurning':'')+'" '+(can?'onclick="Weather.inspect('+i+')" aria-pressed="'+chosen+'"':'disabled')+' aria-label="'+namesKR[i]+' 패 · '+caption+(can?' · 다시 뽑을 경우의 수':'')+'">'+drawing+'<span>'+caption+'</span></button>';
    }).join('');
  }
  function drawForecast(id){
    const w=DayClimate.preview(id);
    return '<div class="wxImpacts"><span>수확량 <b>'+DayClimate.delta(w.harvest)+'</b></span><span>적 이동 <b>'+DayClimate.delta(w.enemy)+'</b></span><span>시세 <b>'+DayClimate.delta(w.trade)+'</b></span></div><details class="wxForecast"><summary>고을 전체 효과 · '+DayClimate.format(w.duration)+'</summary><p>재배 '+DayClimate.delta(w.farm)+' · 전탕 '+DayClimate.delta(w.brew)+' · 아군 공속 '+DayClimate.delta(w.ally)+'</p><p>고용비 '+DayClimate.delta(w.hire)+' · 희귀 상단 '+DayClimate.delta(w.rare)+' · 정찰 '+DayClimate.delta(w.scout,true)+'</p></details>';
  }
  function reviewPanel(s){
    if(s.spent)return '<p class="wxNudge">오늘의 다시 뽑기를 사용했습니다.</p>';
    const i=s.review;
    if(!canReroll(s,i))return '<p class="wxNudge">바꿀 패를 눌러 결과별 확률을 살펴보세요. 한 번 무료입니다.</p>';
    const o=reviewOdds(s,i),current=outcome(s.faces);
    const possible=Object.entries(o).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).map(([id,n])=>{
      const w=DayClimate.preview(id);
      return '<li><span>'+specs[id].name+(id===current?' · 유지':'')+'</span><b>'+pct(n)+'</b><small>수확 '+DayClimate.delta(w.harvest)+' · 적 이동 '+DayClimate.delta(w.enemy)+' · 시세 '+DayClimate.delta(w.trade)+'</small></li>';
    }).join('');
    return '<section class="wxReview"><div><b>'+namesKR[i]+' 패를 바꾸면</b><small>나머지 두 패 유지</small></div><ul>'+possible+'</ul><button type="button" onclick="Weather.reroll('+i+')">이 패 다시 뽑기 · 무료 1회</button></section>';
  }
  function archiveChoice(s){
    const options=[...new Set(s.faces)],chosen=keep(s);
    const buttons=options.map(sign=>'<button type="button" aria-pressed="'+(sign===chosen)+'" onclick="Weather.chooseKeep('+sign+')">'+signs[sign]+(sign===chosen?' ✓':'')+'</button>').join('');
    return '<div class="wxKeep"><div><b>내일의 탁본</b><small>다음 첫 패에 쓸 무늬</small></div>'+(options.length===1?'<strong>'+signs[chosen]+'</strong>':'<div role="group" aria-label="내일 남길 무늬">'+buttons+'</div>')+'</div>';
  }
  function rulesPanel(s,initial){
    const w=fields[s.field].weights;
    return '<details class="wxRulebook"><summary>무늬 조합과 첫 추첨 확률</summary><p>추첨하는 패마다 해 '+w[0]+'% · 물 '+w[1]+'% · 바람 '+w[2]+'%입니다. '+(fixed(s)?'첫 패는 탁본으로 고정합니다.':'세 패를 독립적으로 뽑습니다.')+'</p><p>해·물·바람이 모두 다르면 풍년입니다. 해·물·바람이 둘씩 같으면 차례로 맑음·단비·서리, 셋이 같으면 가뭄·홍수·폭설입니다.</p><p>'+Object.entries(initial).map(([id,n])=>specs[id].name+' '+pct(n)).join(' · ')+'</p><p>밭에 들어갈 때 확정한 무늬 하나를 탁본으로 남깁니다. 내일 첫 패에 고정하면 나머지 두 패를 뽑습니다. 고정한 패는 그날 다시 뽑을 수 없습니다.</p></details>';
  }
  function panel(){
    const s=initDay();if(!s)return '';
    const rolled=!!s.faces,busy=s.rolling>0;
    const id=rolled&&!busy?outcome(s.faces):null;
    const initial=odds(s.field,fixed(s)?[s.stamp]:[]);
    const benefit=id?'<p class="wxNote">'+specs[id].note+'</p>'+drawForecast(id):'';
    const head='<div class="wxDial"><div class="wxReels">'+reelCells(s)+'</div><div class="wxResult" aria-live="polite"><small>'+fields[s.field].name+' 약밭</small><b>'+(busy?'패를 펼치는 중':id?specs[id].name:'천기패 세 장')+'</b><small>'+(busy?'잠시 후 공개':id?'확정 전 기상':'무늬로 정하는 날씨')+'</small></div></div>';
    const initialOdds='<div class="wxImpacts"><span>풍년 <b>'+pct(initial.bumper)+'</b></span><span>재해 <b>'+pct(disasterIds.reduce((sum,k)=>sum+initial[k],0))+'</b></span><span>그 밖의 날씨 <b>'+pct(initial.clear+initial.rain+initial.frost)+'</b></span></div>';
    const go=rolled?'<button type="button" class="wxGo" onclick="Weather.beginHarvest()" '+(busy?'disabled':'')+'>'+(id?specs[id].name+' · 밭으로 가기':'추첨 중')+' ▸</button>':'<button type="button" class="wxGo" onclick="Weather.spin()">오늘 날씨 뽑기 ▸</button>';
    return '<div class="wxPanel wxScry">'+head+(rolled?benefit:routePanel(s)+initialOdds)+(id?reviewPanel(s):'')+go+(id?archiveChoice(s):'')+rulesPanel(s,initial)+'</div>';
  }
  function harvestPanel(){
    const h=day()?.harvest;if(!h)return '';
    const climate=moment(),id=climate.id,w=dayspec(id);
    const advice=id==='clear'?'이웃 약재를 밀어 같은 약재 셋을 맞추세요.':w.note;
    return '<div class="wxHarvest"><div class="wxFieldTop"><span><b>'+(climate.label||w.name)+'</b> · '+fields[initDay().field].name+' 약밭'+(h.skillBonus?' · 농사 숙련 +'+h.skillBonus+'초':'')+'</span><span class="wxClock">남은 <strong data-wx-time>'+Math.ceil(remaining())+'</strong>초</span></div><div class="wxTimeTrack"><i data-wx-bar></i></div><div class="wxFieldTools"><span>'+advice+' <b data-wx-crop>입고 '+h.stored+'개</b></span><button type="button" title="하루 한 번, 남은 시간 4초 연장과 피해 칸 복구" '+(h.skillUsed || preparing()?'disabled':'onclick="Weather.skill()"')+'>'+ (h.skillUsed?'두레 사용':'두레 +4초')+'</button></div>'+IngredientView.fieldControls(h)+'</div>';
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
        s.idle-=dt;if(s.idle<=0){if(!s.faces)spin();else beginHarvest();}
      }
    }else if(d.stage==='harvest'&&d.harvest&&!preparing()){
      const h=d.harvest;h.work=Math.max(0,h.work-dt*dayspec().rate);
      if(h.work===0){enterCamp();return;}
      if(S.mode==='auto'&&!h.skillUsed&&remaining()<5)skill();
    }
  }
  return {initDay,selectField,spin,reroll,toggleStamp,chooseKeep,inspect,reviewOdds,beginHarvest,rotateField,skill,tick,panel,harvestPanel,live,summary,remaining,preparing,stepCountdown,
    terrain,terrainNames,resolveStage,onMove,record,rules,speed,dayspec,specs,odds,outcome};
})();

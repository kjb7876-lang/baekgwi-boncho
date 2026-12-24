'use strict';
const Tactics = (() => {
  const symbols = ['gun','ward','brew'];
  const labels = {gun:'포격',ward:'수호',brew:'약탕'};
  const seals = {gun:'火',ward:'守',brew:'湯'};
  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const cropFocus = {당귀:'gun',홍화:'gun',갈근:'gun',황련:'gun',황기:'ward',작약:'ward',인삼:'ward',복령:'ward'};
  const maxDraws=3, movesPerDraw=3;
  let host=null, lastMarkup='', rulesOpen=false, dealt=false;
  function fresh(wave){
    return {wave,draws:0,earned:0,moves:0,shiftUsed:false,offer:null,selected:-1,
      reserve:[],opened:false,autoWait:.7,last:''};
  }
  function enterWave(wave){
    if(!Number.isInteger(wave)||wave!==S.wave)return null;
    if(!S.tactics||S.tactics.wave!==wave)S.tactics=fresh(wave);
    const t=S.tactics;
    if(!Array.isArray(t.reserve))t.reserve=t.queued?[t.queued]:[];
    if(t.queued)delete t.queued;
    return t;
  }
  function init(){
    host=null;lastMarkup='';rulesOpen=false;
    return enterWave(S.wave);
  }
  function available(){
    return S.phase==='combat'||(S.phase==='prep'&&['harvest','camp'].includes(S.day?.stage));
  }
  function active(){return available()&&!(typeof paused==='function'&&paused());}
  function stock(t){return Math.max(0,Math.min(maxDraws,1+t.earned)-t.draws);}
  function cultivation(){
    const crop=S.meta?.garden?.crop||'mixed';
    return {crop,focus:crop==='mixed'?'':cropFocus[crop]||'brew'};
  }
  function makeOffer(){
    const {crop,focus}=cultivation();
    const weights=focus?symbols.map(s=>s===focus?46:27):[1,1,1];
    const total=weights[0]+weights[1]+weights[2];
    const cells=Array.from({length:9},()=>{
      const n=rng()*total;
      return n<weights[0]?'gun':n<weights[0]+weights[1]?'ward':'brew';
    });
    return {cells,crop,focus};
  }
  function rotated(cells,col){
    const out=cells.slice();
    if(col>=0){out[col]=cells[col+6];out[col+3]=cells[col];out[col+6]=cells[col+3];}
    return out;
  }
  function evaluate(cells){
    const results={gun:0,ward:0,brew:0,blank:true},lit=new Set();
    for(const line of lines){
      const [a,b,c]=line,role=cells[a];
      if(role===cells[b]&&role===cells[c]){
        results[role]++;results.blank=false;
        for(const i of line)lit.add(i);
      }
    }
    return {results,lit};
  }
  function count(r){return r.gun+r.ward+r.brew;}
  function summary(r){return r.blank?'대응 약재 1개':symbols.filter(s=>r[s]).map(s=>labels[s]+' '+r[s]+'줄').join(' · ');}
  function playSound(key){if(typeof sfx==='function')sfx(key);}
  function persist(){if(typeof saveGame==='function')saveGame();}
  function draw(){
    if(!active())return false;
    const t=enterWave(S.wave);
    if(t.offer||stock(t)<=0)return false;
    rulesOpen=false;dealt=true;t.draws++;t.offer=makeOffer();t.selected=-1;t.opened=true;t.autoWait=.8;
    playSound('move');render();persist();return true;
  }
  function preview(column){
    const t=enterWave(S.wave);
    if(!active()||!t.offer||!Number.isInteger(column)||column< -1||column>2||t.shiftUsed)return false;
    t.selected=t.selected===column?-1:column;
    if(evaluate(rotated(t.offer.cells,t.selected)).lit.size)playSound('move');
    dealt=false;t.opened=true;render();persist();return true;
  }
  function use(index){
    if(S.phase!=='combat'||!active())return false;
    const t=enterWave(S.wave);
    if(!Number.isInteger(index)||index<0||index>=t.reserve.length)return false;
    const r=t.reserve.splice(index,1)[0];
    Journey.signal('order');
    if(r.brew)Battle.support('brew',r.brew);
    resolveTactics(r);t.last=summary(r);t.autoWait=1.7;
    render();persist();return true;
  }
  function activate(){
    const t=enterWave(S.wave);
    if(!active()||!t.offer)return false;
    const col=t.shiftUsed?-1:t.selected;
    const {results}=evaluate(rotated(t.offer.cells,col));
    if(col>=0)t.shiftUsed=true;
    t.offer=null;t.selected=-1;t.opened=false;t.reserve.push(results);
    t.last=summary(results);t.autoWait=.65;
    if(S.phase==='combat')return use(t.reserve.length-1);
    if(typeof toast==='function')toast('밤 군령고에 보관 · '+t.last);
    playSound(results.blank?'move':'relic');render();persist();return true;
  }
  function showRules(){
    rulesOpen=!rulesOpen;render();
  }
  function peek(){
    const t=enterWave(S.wave);
    if(!active()||!t.offer)return false;
    rulesOpen=false;t.opened=!t.opened;render();return true;
  }
  function onMove(){
    if(S.phase!=='prep'||S.day?.stage!=='harvest'||!active())return false;
    const t=enterWave(S.wave);
    if(t.earned>=maxDraws-1)return false;
    t.moves++;
    if(t.moves<movesPerDraw){render();return false;}
    t.moves=0;t.earned++;
    if(typeof fieldMessage==='function')fieldMessage('밤 군령패 한 장 추가');
    render();return true;
  }
  function bestShift(t){
    let best=-1,bestScore=-1;
    const ward=(S.wall||0)<(S.maxWall||100)*.65?1.5:1.05;
    const brew=S.rx?.jobs?.length?1.35:1;
    for(const col of (t.shiftUsed?[-1]:[-1,0,1,2])){
      const r=evaluate(rotated(t.offer.cells,col)).results;
      const score=1.45*Math.min(r.gun,3)+ward*Math.min(r.ward,3)+brew*Math.min(r.brew,3);
      if(score>bestScore){best=col;bestScore=score;}
    }
    return best;
  }
  function step(dt){
    if(!active()||!(dt>0)||S.mode!=='auto')return;
    const t=enterWave(S.wave),b=S.battle;
    if(S.phase==='combat'&&b&&b.elapsed>=(b.drumReady||0)){
      const raid=Battle.raidStatus(),lead=b.enemies.filter(e=>e.hp>0&&!e.gone).sort((a,c)=>a.x-c.x)[0];
      if(raid&&raid.open)Battle.commandLane(raid.lane);
      else if(!raid&&lead&&lead.x<590)Battle.commandLane(Math.max(0,Math.min(2,Math.round((lead.y-210)/47))));
    }
    t.autoWait-=dt;
    if(t.autoWait>0)return;
    if(S.phase==='combat'&&t.reserve.length){
      const live=b?.enemies?.filter(e=>e.hp>0&&!e.gone)||[];
      if(!live.length)return;
      // Hold reserves while the gate is quiet, but don't let the final attack pass unused.
      const pressured=live.some(e=>e.channel>0||e.x<535)||b.spawned>=b.total||live.length>=3;
      if(!pressured)return;
      const chooseWard=live.some(e=>e.channel>0||e.x<350);
      const best=t.reserve.findIndex(r=>chooseWard?r.ward:r.gun);
      use(Math.max(0,best));return;
    }
    if(!t.offer){if(stock(t)>0)draw();return;}
    t.selected=bestShift(t);activate();
  }
  function odds(o){
    return !o.focus?'혼합밭 · 칸마다 세 무늬 각 ⅓':o.crop+'밭 · '+labels[o.focus]+' 46%, 나머지 각 27%';
  }
  // In the sheet each tile shows its picture; the narrow dock keeps the single character.
  const picture=role=>role==='brew'?DayStage.art.dose:NightStage.art[role==='gun'?'cannon':'ward'];
  function choice(t){
    const o=t.offer,col=t.shiftUsed?-1:t.selected,view=rotated(o.cells,col),{results,lit}=evaluate(view);
    const cells=view.map((role,i)=>'<span role="img" aria-label="'+labels[role]+(lit.has(i)?' 연결':'')+'" class="tacCell tac-'+role+(lit.has(i)?' lined':'')+(col===i%3?' shifted':'')+'"><i class="tacPic" aria-hidden="true">'+picture(role)+'</i><b aria-hidden="true">'+seals[role]+'</b><small>'+labels[role]+'</small></span>').join('');
    const controls=t.shiftUsed?'<span class="tacExhaust">오늘 열 이동 사용</span>':[0,1,2].map(c=>'<button type="button" aria-label="'+(c+1)+'열 한 칸 내리기 미리보기" aria-pressed="'+(col===c)+'" class="tacShift'+(col===c?' selected':'')+'" onclick="Tactics.preview('+c+')">'+(c+1)+' ↓</button>').join('');
    const n=count(results);
    const effect=results.blank?'가장 부족한 대응 약재 1개':[
      results.gun?'포격 지원':null,results.ward?'수호 지원':null,results.brew?'전군 회복·전탕 가속':null
    ].filter(Boolean).join(' / ');
    return '<div class="tacChoice'+(dealt?' dealt':'')+'" role="group" aria-label="전술패 발동 결정"><div class="tacTable"><div class="tacCells">'+cells+'</div><div class="tacShifts">'+controls+'</div></div><div class="tacDecision"><div class="tacResult">'+(n?summary(results):'완성선 없음')+'</div><span class="tacEffect">'+effect+'</span><small>'+(t.shiftUsed?'여덟 방향의 완성선이 함께 발동합니다.':col>=0?(col+1)+'열 이동 미리보기 · 확정할 때 사용':'열 하나를 내려 결과를 비교하세요.')+'</small><button type="button" class="tacConfirm" onclick="Tactics.activate()">'+(S.phase==='prep'?'군령고에 보관':'지금 발령')+'</button></div><div class="tacOdds">'+odds(o)+' · 무늬당 최대 3줄 효과</div></div>';
  }
  function drumBar(){
    const b=S.battle;if(!b)return '';
    const wait=Math.max(0,Math.ceil((b.drumReady||0)-b.elapsed)),left=Math.max(0,Math.ceil((b.focusUntil||0)-b.elapsed));
    const laneNames=['윗길','가운뎃길','아랫길'];
    const raid=Battle.raidStatus();
    const caption=raid?(raid.open?'차단 기한 ':'잠행까지 ')+Math.ceil(raid.seconds)+'초 · '+laneNames[raid.lane]:left?laneNames[b.focusLane]+' 집중 '+left+'초':wait?'다음 지휘 '+wait+'초':'공격을 집중할 길 선택';
    const lanes=laneNames.map((name,index)=>{
      const on=left&&index===b.focusLane;
      return '<button type="button" class="tacLane'+(on?' active':'')+(raid?.lane===index?' threatened':'')+'" '+(wait||!active()?'disabled':'onclick="Tactics.signal('+index+')"')+' title="4초간 해당 길의 적 우선 공격 · 피해 +12%">'+name+'</button>';
    }).join('');
    return '<div class="tacDrum"><span class="tacDrumText"><strong>지휘 북</strong><small>'+caption+'</small></span><div class="tacLanes">'+lanes+'</div></div>';
  }
  function signal(lane){const ok=Battle.commandLane(lane);if(ok){playSound('drum');render();}return ok;}
  function reserves(t,night){
    if(!t.reserve.length)return '';
    return '<div class="tacReserve"><b>군령고</b>'+t.reserve.map((r,i)=>{
      const label=summary(r);
      return night?'<button type="button" '+(active()?'onclick="Tactics.use('+i+')"':'disabled')+' aria-label="'+label+' 발령">'+label+' <strong>발령</strong></button>':'<span>'+label+'</span>';
    }).join('')+'</div>';
  }
  function render(){
    if(typeof document==='undefined'||!S)return;
    const node=document.getElementById('tacticDock');
    if(!node)return;
    if(!available()){
      if(host!==node||lastMarkup!==''){host=node;lastMarkup='';node.innerHTML='';}
      return;
    }
    const t=enterWave(S.wave),night=S.phase==='combat',stocked=stock(t),locked=!active();
    let caption,action,handler='';
    if(t.offer){caption=t.shiftUsed?'무늬를 확인하고 확정하세요':'한 열을 내려 완성선을 만들 수 있습니다';action=t.opened?'접기':'패 확인';handler='Tactics.peek()';}
    else if(stocked){caption=night?'남은 패를 펴서 지원을 요청하세요':'같은 무늬 셋을 맞춰 밤의 지원을 준비하세요';action='패 펼치기 ×'+stocked;handler='Tactics.draw()';}
    else if(!night&&S.day?.stage==='harvest'&&t.earned<maxDraws-1){caption='다음 패까지 수확 교환 '+t.moves+'/'+movesPerDraw;action='수확 중';}
    else {caption=night?(t.reserve.length?'아래에서 군령을 골라 발령하세요':'지휘 북으로 각 길의 공격을 지시하세요'):'저녁에 군령을 직접 발령할 수 있습니다';action=night?'야간':'보관';}
    const help=rulesOpen?'<div class="tacHelp" role="note"><strong>군령패와 지휘 북</strong><p>첫 패 한 장에 낮 수확 교환 3회마다 한 장을 더해 하루 최대 세 장을 받습니다. 가로·세로·대각선에 같은 무늬 셋을 맞추세요. 하루 한 번 한 열을 내릴 수 있습니다.</p><p>밤에 포격은 선두를 타격하고, 수호는 8초 동안 성문을 지킵니다. 약탕은 전군 체력과 전탕을 지원합니다. 지휘 북은 4초간 해당 길을 우선 공격하고 피해가 12% 증가합니다. 북은 8초마다 다시 칠 수 있습니다.</p><small>'+odds(cultivation())+' · 완성선이 없으면 대응 약재 1개</small></div>':'';
    const markup='<div class="tacBar"><span class="tacSeal" aria-hidden="true">令</span><div class="tacCopy"><strong><button type="button" class="tacHelpBtn" aria-label="군령패 규칙과 출현 확률" aria-expanded="'+rulesOpen+'" onclick="Tactics.showRules()">군령패 <span>ⓘ</span></button> <i>받은 패 '+Math.min(maxDraws,1+t.earned)+'/3</i></strong><small>'+caption+'</small></div><button type="button" class="tacOpen" '+(!handler||locked?'disabled':'onclick="'+handler+'"')+' aria-expanded="'+!!(t.offer&&t.opened)+'">'+action+'</button></div>'+(help||(t.offer&&t.opened?choice(t):''))+reserves(t,night)+(night?drumBar():'');
    if(host!==node||lastMarkup!==markup){host=node;lastMarkup=markup;node.innerHTML=markup;}
    if(typeof activePanel!=='undefined'&&activePanel==='orders'){const dock=document.getElementById('ordersDock');if(dock&&dock._markup!==markup){dock.innerHTML=markup;dock._markup=markup;}}
  }
  return {init,enterWave,onMove,step,hud:render,draw,preview,activate,peek,showRules,bestShift,evaluate,use,signal};
})();

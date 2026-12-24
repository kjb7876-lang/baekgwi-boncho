/* Each three-day commission lives inside the current run. Offers never advance the simulation RNG. */
const Journey=(()=>{
  const families={field:'약초밭',brew:'제생원',gun:'군기시',camp:'군영'};
  const jobs={
    gather:{name:'산등성이 채약',family:'field',seal:'採',fee:5,pay:16,unit:'개',
      goal:start=>Math.min(36,24+Math.floor((start-1)/9)*3),describe:n=>'약초밭에서 약장으로 약재 '+n+'개 들이기'},
    weather:{name:'절기 채집첩',family:'field',seal:'候',fee:5,pay:17,unit:'종',goal:()=>2,
      describe:()=>'서로 다른 날씨 2종에서 교환을 각각 2회 이상 성공하기'},
    clinic:{name:'나루의 약솥',family:'brew',seal:'湯',fee:5,pay:16,unit:'일',goal:()=>2,
      describe:()=>'서로 다른 이틀에 출전 병사에게 탕약 한 첩 이상 먹이기'},
    casebook:{name:'군진 약첩',family:'brew',seal:'方',fee:7,pay:22,unit:'종',goal:()=>2,
      describe:()=>'조응 65점 이상인 그날의 봉인방을 출전 병사에게 먹이기 · 서로 다른 처방 2종'},
    beacon:{name:'봉수대 군령',family:'gun',seal:'烽',fee:6,pay:19,unit:'회',goal:()=>4,
      describe:()=>'밤 전투에서 군령패 4장 발령하기 · 낮 교환 3회로 추가 패 확보'},
    watch:{name:'성문 파수',family:'camp',seal:'守',fee:8,pay:23,unit:'밤',goal:()=>2,
      describe:()=>'성벽이 피해를 입지 않은 밤을 두 번 마치기'}
  };
  const home={name:'마을 지킴',seal:'邑',fee:0,pay:0};
  const def=id=>jobs[id]||home;
  const begin=wave=>wave-((wave-1)%3);
  const finiteCount=n=>Number.isFinite(n)?Math.max(0,Math.floor(n)):0;
  const safeText=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let expanded='';
  function choices(seed,start){
    let state=((seed>>>0)^Math.imul(start,0x9e3779b1)^0x975d7f83)>>>0;
    function draw(n){
      state=(state+0x6d2b79f5)>>>0;
      let x=Math.imul(state^(state>>>15),state|1);
      x^=x+Math.imul(x^(x>>>7),x|61);
      return Math.floor(((x^(x>>>14))>>>0)/4294967296*n);
    }
    const pool=Object.keys(jobs).filter(id=>id!=='casebook'||start>=4);
    const first=pool[draw(pool.length)],other=pool.filter(id=>jobs[id].family!==jobs[first].family);
    return [first,other[draw(other.length)]];
  }
  function init(legacy=false){
    const start=begin(S.wave);
    if(!S.journey||S.journey.schema!==1){
      S.journey={schema:1,current:null,history:[],attempted:0,succeeded:0};
      expanded='';
    }
    const journal=S.journey;
    if(journal.current?.start===start)return journal.current;
    // A pre-update save halfway through a tour starts participating at the next dawn.
    const mid=S.wave!==start||S.phase!=='prep'||S.day?.stage!=='intel'||!!S.day?.formula;
    const grandfathered=legacy&&mid;
    journal.current={start,end:start+2,offers:choices(S.seed,start),draft:'home',chosen:'home',
      locked:mid,legacy:grandfathered,settled:false,paid:0,progress:0,distinct:[],lastNight:start-1,reason:''};
    expanded='';
    return journal.current;
  }
  function current(){return S.journey?.current;}
  function available(){
    const c=current();
    return !!c&&!c.locked&&!c.settled&&S.phase==='prep'&&S.day?.stage==='intel'&&S.wave===c.start&&!S.day.formula;
  }
  function select(id){
    const c=current();
    if(!available()||id!=='home'&&!c.offers.includes(id))return false;
    if(S.gold<def(id).fee){toast('출발 경비 '+def(id).fee+'냥이 필요합니다.');return false;}
    if(c.draft===id)return true;
    c.draft=id;expanded=String(S.seed)+'/'+c.start;
    if(typeof refresh==='function')refresh();
    if(typeof saveGame==='function')saveGame();
    return true;
  }
  function remember(el){
    if(!el?.isConnected||!available())return;
    expanded=el.open?String(S.seed)+'/'+current().start:'';
  }
  function lock(){
    const c=current();
    if(!c||c.locked||S.phase!=='prep'||S.wave!==c.start||S.day?.stage!=='intel'||!S.day.formula)return false;
    const selected=c.offers.includes(c.draft)?c.draft:'home',fee=def(selected).fee;
    c.locked=true;c.chosen=selected;
    if(S.gold<fee){
      c.chosen='home';c.reason='경비 부족';toast('출발 경비 '+fee+'냥이 부족해 마을 지킴으로 출발합니다.');
    }else{
      c.paid=fee;S.gold-=fee;
    }
    return true;
  }
  function running(c){return !!(c&&c.locked&&!c.settled&&!c.legacy&&jobs[c.chosen]&&S.wave>=c.start&&S.wave<=c.end&&c.lastNight<S.wave);}
  function signal(kind,payload){
    const c=current();if(!running(c))return;
    if(kind==='order'&&c.chosen==='beacon'&&S.phase==='combat'){
      c.progress=Math.min(jobs.beacon.goal(c.start),c.progress+1);
    }
    if(kind==='dose'&&c.chosen==='casebook'&&(S.phase==='combat'||S.phase==='prep'&&S.day?.stage==='camp')&&payload?.day===S.wave&&payload.score>=65&&payload.name===S.day?.formula?.base&&!c.distinct.includes(payload.name)){
      c.distinct.push(payload.name);c.progress=c.distinct.length;
    }
  }
  function weatherEarned(c){
    const h=S.day?.harvest,w=h?.weather;
    return !!(w&&h.moves>=2&&!c.distinct.includes(w));
  }
  function increment(c,final){
    if(!running(c))return 0;
    const h=S.day?.harvest;
    switch(c.chosen){
      case 'gather':return finiteCount(h?.stored);
      case 'weather':return Number(weatherEarned(c));
      case 'clinic':return Number(S.day?.dosesFed>0);
      case 'watch':return Number(final&&!(S.battle?.wallDamage>0));
      default:return 0;
    }
  }
  function achieved(c){return jobs[c.chosen]?Math.min(jobs[c.chosen].goal(c.start),c.progress+increment(c,false)):0;}
  function finishNight(){
    const c=current();
    if(!c||S.phase!=='combat'||c.settled||S.wave<c.start||S.wave>c.end||c.lastNight>=S.wave)return false;
    if(!c.locked){c.locked=true;c.chosen='home';}
    const nightly=increment(c,true),defn=jobs[c.chosen];
    if(c.chosen==='weather'&&nightly)c.distinct.push(S.day.harvest.weather);
    if(defn)c.progress=Math.min(defn.goal(c.start),c.progress+nightly);
    c.lastNight=S.wave;
    if(S.wave<c.end)return true;
    c.settled=true;
    const contracted=!!defn&&!c.legacy,goal=contracted?defn.goal(c.start):0,success=contracted&&c.progress>=goal;
    const record={start:c.start,end:c.end,chosen:c.chosen,paid:c.paid,progress:c.progress,goal,success,
      result:c.legacy?'legacy':contracted?(success?'success':'miss'):'home',payout:success?defn.pay:0,relicName:''};
    addRecord(record,contracted);
    return true;
  }
  function addRecord(record,contracted){
    const journal=S.journey;
    if(contracted){journal.attempted++;if(record.success)journal.succeeded++;}
    S.gold+=record.payout;
    journal.history.push(record);
    if(journal.history.length>8)journal.history.shift();
  }
  function endRun(reason){
    const c=current();
    if(!running(c)||!['loss','restart'].includes(reason)||reason==='loss'&&S.phase!=='loss')return false;
    c.progress=achieved(c);
    c.settled=true;
    addRecord({start:c.start,end:c.end,endedOn:S.wave,chosen:c.chosen,paid:c.paid,progress:c.progress,
      goal:jobs[c.chosen].goal(c.start),success:false,result:reason,payout:0,relicName:''},true);
    return true;
  }
  function receipt(){
    const c=current(),h=S.journey?.history;
    return c?.settled&&h?.length&&h[h.length-1].start===c.start?h[h.length-1]:null;
  }
  function rewardFamily(){
    const r=receipt();
    return r?.success&&r.end===S.wave&&S.phase==='relic'?jobs[r.chosen].family:null;
  }
  function noteRelic(id,name){
    const r=receipt();
    if(!r||r.end!==S.wave||S.phase!=='relic'||r.relicName||typeof name!=='string'||!name)return false;
    r.relicName=name.slice(0,60);return true;
  }
  function totals(){return {success:S.journey?.succeeded||0,attempted:S.journey?.attempted||0};}
  function outcome(r){
    if(r.result==='loss')return '고을 함락 · 보상 없음';
    if(r.result==='restart')return '새 도전으로 중단';
    if(r.result==='legacy')return '이어 하던 장정';
    if(r.result==='home')return '마을 지킴 완료';
    return r.success?'완수 · '+r.payout+'냥 수령':'미달 · 보상 없음';
  }
  function brief(){
    const c=current();if(!c)return '';
    const r=receipt();
    if(r){
      const m=def(r.chosen),numbers=r.goal?' · '+r.progress+'/'+r.goal+m.unit:'';
      return '<p class="jrBrief"><b>'+m.name+'</b> '+outcome(r)+numbers+(r.success?' · '+families[m.family]+' 유물 후보 1장':'')+'</p>';
    }
    if(c.legacy)return '<p class="jrBrief">마을 지킴 · 제'+(c.end+1)+'일 새벽에 새 장정</p>';
    const id=c.locked?c.chosen:c.draft,m=def(id);
    if(id==='home')return '<p class="jrBrief"><b>마을 지킴</b> '+(c.reason?c.reason+' · ':'')+c.start+'–'+c.end+'일 · 출발 경비 없음</p>';
    return '<p class="jrBrief"><b>'+m.name+'</b> '+achieved(c)+'/'+m.goal(c.start)+m.unit+' · 제'+c.end+'일 밤 결산</p>';
  }
  function card(c,id){
    const m=def(id),on=c.draft===id,isHome=id==='home';
    const cost=isHome?'경비 없음':'경비 '+m.fee+'냥 → 완수 '+m.pay+'냥';
    const details=isHome?'추가 과업 없이 사흘을 방어합니다.':m.describe(m.goal(c.start));
    const insufficient=!isHome&&S.gold<m.fee;
    const next=!isHome&&typeof Roster!=='undefined'&&Roster.journeyNext?Roster.journeyNext(m.family):null;
    const setInfo=next?(next.threshold?'<span class="jrSet">'+families[m.family]+' 유물 '+next.count+'/'+next.threshold+'종'+(on?' · '+safeText(next.effect):'')+'</span>':'<span class="jrSet">'+families[m.family]+' 유물 계통 완성</span>'):'';

    return '<button type="button" class="jrChoice" aria-pressed="'+on+'" '+(insufficient?'disabled':'')+' onclick="Journey.select(\''+id+'\')"><span class="jrSeal" aria-hidden="true">'+m.seal+'</span><span class="jrChoiceText"><b>'+m.name+' <i>'+(on?'선택':isHome?'기본':families[m.family])+'</i></b><span>'+details+'</span><small>'+cost+(insufficient?' · 금고 부족':'')+(!isHome?' · '+families[m.family]+' 유물 1장 제시':'')+'</small>'+setInfo+'</span></button>';
  }
  function panel(){
    const c=current();if(!available())return '';
    const open=expanded===String(S.seed)+'/'+c.start;
    return '<details class="jrSelect" '+(open?'open':'')+' ontoggle="Journey.remember(this)"><summary><span><b>사흘 장정</b> '+c.start+'–'+c.end+'일</span><strong>'+def(c.draft).name+' <i>변경</i></strong></summary><div class="jrPick"><p>봉인할 때 출발 경비를 한 번 씁니다. 셋째 밤에 완수하면 사례금과 해당 계통 유물 후보를 받습니다. 미달이면 경비는 돌아오지 않습니다.</p>'+['home',...c.offers].map(id=>card(c,id)).join('')+'</div></details>';
  }
  // The same three choices as plain data, for a screen that draws its own cards.
  function options(){
    const c=current();if(!available())return [];
    return ['home',...c.offers].map(id=>{const m=def(id);return {id,name:m.name,seal:m.seal,fee:m.fee,pay:m.pay,kind:families[m.family]||'',goal:m.describe?m.describe(m.goal(c.start)):'추가 과업 없이 사흘을 방어합니다.',on:c.draft===id};});
  }
  function ledger(){
    const c=current();if(!c)return '';
    const journal=S.journey,id=c.locked?c.chosen:c.draft,m=jobs[id],total=totals();
    const desc=m?'<p>'+m.describe(m.goal(c.start))+'</p><p>출발 경비 '+m.fee+'냥 · 완수 사례금 '+m.pay+'냥 · '+families[m.family]+' 유물 후보 1장</p>':'<p>원방 봉인 전, 사흘마다 새 의뢰가 도착합니다. 마을 지킴으로 보내도 밤 방어와 유물 선택은 이어집니다.</p>';
    const history=journal.history.slice().reverse().map(r=>{
      const j=def(r.chosen);
      return '<li><small>'+r.start+'–'+(r.endedOn||r.end)+'일</small><div><b>'+j.name+'</b><span>'+outcome(r)+(r.goal?' · '+r.progress+'/'+r.goal+j.unit+' · 경비 '+r.paid+'냥':'')+'</span>'+(r.relicName?'<span>고른 유물 · '+safeText(r.relicName)+'</span>':'')+'</div></li>';
    }).join('');
    return '<section class="jrLedger"><h3>이번 판의 장정</h3>'+brief()+desc+
      '<h3>지난 장정 <small>의뢰 '+total.success+'/'+total.attempted+'회 완수</small></h3>'+
      (history?'<ol>'+history+'</ol>':'<p>첫 결산은 제'+c.end+'일 방어 뒤에 기록됩니다.</p>')+'</section>';
  }
  return {init,select,lock,signal,finishNight,endRun,rewardFamily,noteRelic,totals,panel,brief,ledger,remember,options};
})();

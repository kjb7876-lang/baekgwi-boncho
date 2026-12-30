const RunBook=(()=>{
  const families={field:'약초밭',brew:'제생원',gun:'군기시',camp:'군영'};
  const isDecision=()=>S.phase==='prep'&&S.day.stage==='intel'&&(S.wave-1)%3===0;
  function overview(){
    const first=S.wave-((S.wave-1)%3);
    return '<section class="rbAtlas" aria-label="이번 장정 야간 일정"><header><b>제'+(1+Math.floor((S.wave-1)/3))+'장</b><span>'+first+'일부터 '+(first+2)+'일까지</span></header><ol>'+
      [first,first+1,first+2].map(day=>{
        const done=day<=S.cleared,active=day===S.wave&&!done;
        const enemy=day%10===0?'보스':day%5===0?'심판 군세':'야간 수비';
        return '<li class="'+(done?'passed':active?'current':'upcoming')+'" '+(active?'aria-current="step"':'')+'><i aria-hidden="true">'+(done?'✓':day%10===0?'鬼':day%5===0?'陣':'守')+'</i><b>'+day+'일</b><span>'+enemy+(day===first+2?' · 유물':'')+'</span></li>';
      }).join('')+'</ol></section>';
  }
  const number=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  function familyLine(counts){
    return Object.entries(families).filter(([key])=>number(counts[key])>0)
      .map(([id,title])=>title+' '+counts[id]+'종').join(' · ')||'보유 유물 없음';
  }
  function previous(){
    const a=S.meta.previousExpedition;
    if(!a)return '';
    return '<details class="rbPrev"><summary>지난 도전 기록</summary><p>'+number(a.cleared)+'일 방어 · '+number(a.kills)+'마리 퇴치 · 의뢰 성공 '+number(a.success)+'/'+number(a.attempted)+'건</p><p>'+familyLine(a.families||{})+'</p></details>';
  }
  function panel(){
    return '<div class="rbBook">'+overview()+Annals.ledger()+(isDecision()?Journey.panel():'')+Journey.ledger()+Plans.recap()+
      '<button class="rbCollection" onclick="openPanel(&quot;relics&quot;)">'+icon('relics')+'<span>'+(S.phase==='relic'?'이번 유물 선택':'보유 유물과 조합')+'</span></button>'+previous()+'</div>';
  }
  function result(){
    const t=Journey.totals();
    return '<div class="rbEnd"><p><b>이번 판의 유물</b> '+familyLine(Roster.journeyCounts())+'</p>'+Plans.recap()+'<p>완료한 의뢰 '+t.success+' / '+t.attempted+'건</p>'+Journey.brief()+'<button onclick="openPanel(&quot;journey&quot;)">장정 기록 펼치기</button></div>';
  }
  function remember(){
    if(!S.launched&&!S.day.formula&&!S.cleared)return;
    const t=Journey.totals();
    S.meta.previousExpedition={seed:S.seed,cleared:S.cleared,kills:S.kills,success:t.success,attempted:t.attempted,families:Roster.journeyCounts()};
  }
  function retry(same){
    if(S.phase!=='loss')return false;
    let next=same?S.seed:freshSeed();
    if(!same&&next===S.seed)next=(next+0x9e3779b9)>>>0;
    pendingSeed=String(next);
    restart();return true;
  }
  return {panel,result,remember,retry};
})();

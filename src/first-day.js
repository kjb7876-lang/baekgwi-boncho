/* A first-day coach: one card above the day's work that names the next button and why it matters.
   It reads the day state only; it never advances the game or changes a choice. */
const FirstDay=(()=>{
  const order=['intel','weather','harvest','camp','night'];
  // Returning players who already defended a night keep a quiet screen unless they ask for the coach.
  function mode(){
    const m=S?.meta?.guide;
    if(m==='on'||m==='off')return m;
    if(S?.meta?.guideDone||S?.meta?.previousExpedition)return 'off';
    return S?.wave===1&&(S?.meta?.best||0)>0?'off':'on';
  }
  function farewell(){return S.wave===2&&S.phase==='prep'&&S.day?.stage==='intel'&&!S.meta.guideDone;}
  function visible(){
    if(!S||!S.day||mode()==='off'||!['prep','combat'].includes(S.phase))return false;
    return S.wave===1||farewell();
  }
  function step(){
    const d=S.day,st=d.stage;
    if(S.wave===2)return {id:'next',label:'첫 밤을 넘겼습니다',
      todo:'날마다 <b>정찰 · 날씨 · 수확 · 야영 · 방어</b> 순서입니다. 할 일은 늘 아래 큰 버튼에 있습니다.',
      why:'해질녘마다 병사 둘이 저절로 징집되고 진형도 저절로 섭니다. 오늘부터 <b>편성</b>이 운영 메뉴에 열려 진형을 직접 손볼 수 있습니다. 솔재현의 네 전장을 지키고 지도에서 격리 표본을 정화하면 나루로 떠날 수 있습니다. 화면 위 <b>지도</b>에서 목표를 확인하세요. 사흘째 밤을 넘기면 유물 하나를 고릅니다.',
      last:true};
    if(st==='intel'){
      if(d.draft?.base)return {id:'intel',label:'정찰',
        todo:'<b>이 처방으로 결정</b>을 누르세요.',
        why:'낮에는 이 처방의 약재를 밭에서 거두고, 저녁에 달여 영웅에게 먹입니다. 봉인한 뒤에는 바꿀 수 없습니다.'};
      if(Object.keys(d.scoutNotes||{}).length)return {id:'intel',label:'정찰',
        todo:'<b>처방 후보</b> 가운데 위쪽 숫자가 큰 것을 고르세요.',
        why:'점수는 그 처방이 오늘 밤 질병귀에게 얼마나 잘 듣는지를 나타냅니다. 다른 곳에 한 번 더 물으면 후보를 더 가릴 수 있지만 돈이 듭니다.'};
      return {id:'intel',label:'정찰',
        todo:'<b>고을에 묻기</b>를 누르세요. 첫 질문은 무료입니다.',
        why:'오늘 밤 어떤 질병귀가 오는지 알아내는 단계입니다. 증상을 알아야 맞는 처방을 고를 수 있습니다.'};
    }
    if(st==='weather'){
      if(d.sky?.tier)return {id:'weather',label:'날씨',
        todo:'<b>밭으로 가기</b>를 눌러 수확하세요.',
        why:'밭에서는 이웃한 약재 두 칸을 맞바꿔 <b>같은 약재 셋</b>을 한 줄로 맞춥니다. 시간이 정해져 있습니다. 날씨가 마음에 들지 않으면 하루에 한 번 윷을 다시 던질 수 있습니다. 다만 다시 던진 결과를 따라야 합니다.'};
      return {id:'weather',label:'날씨',
        todo:'<b>윷 던지기</b>로 오늘 날씨를 정하세요.',
        why:'날씨는 낮 수확과 밤 전투에 함께 영향을 줍니다. 첫날은 걸·윷·모만 나와 날씨가 좋습니다. 둘째 날부터는 백도(가장 나쁨)부터 모(가장 좋음)까지 다 나옵니다.'};
    }
    if(st==='harvest')return {id:'harvest',label:'수확',
      todo:'이웃한 두 칸을 바꿔 <b>같은 약재 셋</b>을 한 줄로 맞추세요.',
      why:'맞출 때마다 <b>엽전</b>도 들어옵니다. 밭 위의 <b>약첩 ○/○명분</b>이 오늘 밤 약을 먹을 수 있는 병사 수입니다. 손으로 빨리 이어 맞출수록 엽전이 더 붙습니다.'};
    if(st==='camp')return {id:'camp',label:'야영',
      todo:'<b>오늘 밤 약첩</b>을 보고 <b>야간 방어 시작</b>을 누르세요.',
      why:'밤이 오면 약을 저절로 달여 먹입니다. 약을 먹은 병사는 공격이 세지고, 못 먹은 병사는 크게 약해집니다. 약재가 모자라면 엽전으로 사 오세요.'};
    return {id:'night',label:'방어',
      todo:'<b>질병귀를 눌러</b> 퇴마 부적을 던지세요.',
      why:'영웅들은 스스로 싸웁니다. 부적은 세 장이고 조금씩 다시 찹니다. 급할 때는 엽전으로 <b>화포 지원</b>이나 <b>긴급 수리</b>를 부를 수 있습니다. 약방 내구도가 0이 되면 집니다.'};
  }
  function markup(){
    if(!visible())return '';
    const s=step(),n=order.indexOf(s.id)+1;
    const dots=s.last?'':'<ol class="fdDots" aria-hidden="true">'+order.map((id,i)=>'<li class="'+(i+1<n?'done':i+1===n?'now':'')+'"></li>').join('')+'</ol>';
    return '<aside class="fdCard" aria-label="첫날 길잡이"><header><span class="fdSeal" aria-hidden="true">導</span><b>'+(s.last?s.label:'첫날 길잡이')+'</b>'+
      (s.last?'':'<span class="fdCount">'+n+' / 5 · '+s.label+'</span>')+dots+
      '<button type="button" class="fdOff" onclick="FirstDay.dismiss()">'+(s.last?'길잡이 마치기':'끄기')+'</button></header>'+
      '<p class="fdTodo">'+s.todo+'</p><details class="fdWhy"'+(s.last?' open':'')+'><summary>'+(s.last?'오늘부터 달라지는 점':'왜 하나요?')+'</summary><p>'+s.why+'</p></details></aside>';
  }
  // By night the card sits under the battlefield, beside the command drum it points to.
  function hud(){
    const html=markup(),night=S?.phase==='combat';
    for(const [id,mine] of [['firstDayGuide',!night],['firstDayGuideNight',night]]){
      const host=document.getElementById(id);
      if(!host)continue;
      const own=mine?html:'';
      if(host._markup===own)continue;
      host._markup=own;host.innerHTML=own;host.hidden=!own;
    }
  }
  function dismiss(){
    S.meta.guide='off';S.meta.guideDone=true;hud();
    if(typeof saveGame==='function')saveGame();
    if(S.wave===1&&typeof toast==='function')toast('길잡이를 껐습니다. 설정에서 다시 켤 수 있습니다.');
  }
  function toggle(){
    S.meta.guide=mode()==='on'?'off':'on';
    if(S.meta.guide==='on')S.meta.guideDone=false;
    hud();if(typeof refresh==='function')refresh();if(typeof saveGame==='function')saveGame();
  }
  function settingsRow(){
    return '<div class="settingsRow"><b>첫날 길잡이</b><button onclick="FirstDay.toggle()">'+(mode()==='on'?'켜짐 · 첫째 날에 표시':'꺼짐')+'</button></div>';
  }
  return {hud,dismiss,toggle,settingsRow,step,visible,markup,mode};
})();

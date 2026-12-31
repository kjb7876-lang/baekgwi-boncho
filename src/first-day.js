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
      todo:'오늘부터도 <b>정찰 · 날씨 · 수확 · 야영 · 방어</b>가 같은 순서로 돌고 돕니다. 지금 할 일은 언제나 아래 큰 버튼에 떠 있습니다.',
      why:'해 질 녘마다 병사 둘이 저절로 모여들고 진형도 알아서 섭니다. 오늘부터 운영 메뉴에 <b>편성</b>이 열려 진형을 직접 손볼 수 있습니다. 솔재현의 네 전장을 지켜 내고 지도에서 격리 표본을 정화하면 나루로 떠날 길이 열립니다. 사흘째 밤을 넘기면 유물 하나를 고릅니다.',
      last:true};
    if(st==='intel'){
      if(typeof DayStage!=='undefined'&&DayStage.active()==='intel'&&!DawnDesk.manual())return {id:'intel',label:'정찰',
        todo:'카드 <b>한 장</b>을 누르고 큰 버튼을 누르세요. 오늘 고른 금빛 카드는 <b>이번 판 끝까지</b> 힘이 됩니다.',
        why:'처방은 약방 의원이 맡습니다. 증후를 직접 읽고 고르고 싶을 때만 <b>처방</b> 단추를 누르면 됩니다.'};
      if(d.draft?.base)return {id:'intel',label:'정찰',
        todo:'아래 큰 버튼 <b>이 처방으로 결정</b>을 누르면 오늘 쓸 처방이 정해집니다.',
        why:'낮에는 이 처방의 약재를 밭에서 거두고, 저녁에 달여 영웅에게 먹입니다. 봉인한 뒤에는 바꿀 수 없습니다.'};
      if(Object.keys(d.scoutNotes||{}).length)return {id:'intel',label:'정찰',
        todo:'아래에 나온 <b>처방 후보</b> 가운데 하나를 누르세요. 처음이라면 점수 범위의 위쪽 숫자가 큰 처방이 무난합니다.',
        why:'점수는 그 처방이 오늘 밤 주술귀에게 얼마나 잘 듣는지를 나타냅니다. 다른 곳에 한 번 더 물으면 후보를 더 가릴 수 있지만 돈이 듭니다.'};
      if(!(typeof DayStage!=='undefined'&&DayStage.active()==='intel'))return {id:'intel',label:'정찰',
        todo:'아래 큰 버튼 <b>처방 맡기고 밭으로</b>를 누르세요. 약방 의원이 오늘 밤 주술귀에 맞는 처방을 골라 줍니다.',
        why:'처방은 밤에 영웅이 먹을 약입니다. 증후를 직접 읽고 고르고 싶을 때만 서찰을 펼치면 됩니다.'};
      return {id:'intel',label:'정찰',
        todo:'아래 큰 버튼 <b>고을에 묻기</b>를 누르세요. 첫 질문은 무료입니다.',
        why:'오늘 밤 어떤 주술귀가 오는지 알아내는 단계입니다. 증상을 알아야 맞는 처방을 고를 수 있습니다.'};
    }
    if(st==='weather'){
      if(d.sky?.tier)return {id:'weather',label:'날씨',
        todo:'날씨가 나왔습니다. <b>밭으로 가기</b>를 누르면 바로 수확이 시작됩니다.',
        why:'밭에서는 이웃한 약재 두 칸을 맞바꿔 <b>같은 약재 셋</b>을 한 줄로 맞춥니다. 시간이 정해져 있습니다. 날씨가 마음에 들지 않으면 하루에 한 번 윷을 다시 던질 수 있습니다. 다만 다시 던진 결과를 따라야 합니다.'};
      return {id:'weather',label:'날씨',
        todo:'<b>윷 던지기</b>를 누르세요. 백도가 가장 나쁜 날씨, 모가 가장 좋은 날씨입니다.',
        why:'날씨는 낮의 수확량과 밤 전투에 함께 영향을 줍니다. 끗마다 나올 확률이 아래에 적혀 있습니다.'};
    }
    if(st==='harvest')return {id:'harvest',label:'수확',
      todo:'이웃한 약재 두 칸을 맞바꿔 <b>같은 약재 셋</b>을 한 줄로 맞추세요. 맞출 때마다 <b>엽전</b>도 들어옵니다.',
      why:'밭 위의 <b>약첩 ○/○명분</b>이 오늘 밤 약을 먹을 수 있는 병사 수입니다. 아래 <b>신명</b> 막대가 가득 차면 해가 잠시 멈추고, 맞출 때마다 꽃폭죽이 터집니다. 많이 거둘수록 <b>등롱</b>이 켜지고, 켜진 만큼 해 질 때 <b>해넘이 잔치</b>가 커집니다.'};
    if(st==='camp')return {id:'camp',label:'야영',
      todo:'<b>오늘 밤 약첩</b>도 병사 자리도 알아서 갖춰집니다. <b>아래 큰 단추</b>만 누르세요.',
      why:'약을 먹은 병사는 공격이 세지고, 못 먹은 병사는 크게 약해집니다. 약재가 모자라면 엽전으로 사 오세요.'};
    return {id:'night',label:'방어',
      todo:'병사들이 알아서 싸웁니다. <b>주술귀를 눌러</b> 등불을 비추면 더 빨리 물리칩니다.',
      why:'등불은 세 번까지 켤 수 있고 조금씩 다시 찹니다. 급할 때는 엽전으로 <b>화포 지원</b>이나 <b>긴급 수리</b>를 부를 수 있습니다. 약방 내구도가 0이 되면 집니다.'};
  }
  function markup(){
    if(!visible())return '';
    const s=step(),n=order.indexOf(s.id)+1;
    const dots=s.last?'':'<ol class="fdDots" aria-hidden="true">'+order.map((id,i)=>'<li class="'+(i+1<n?'done':i+1===n?'now':'')+'"></li>').join('')+'</ol>';
    return '<aside class="fdCard" aria-label="첫날 길잡이"><header><span class="fdSeal" aria-hidden="true">導</span><b>'+(s.last?s.label:'첫날 길잡이')+'</b>'+
      (s.last?'':'<span class="fdCount">'+n+' / 5 · '+s.label+'</span>')+dots+
      '<button type="button" class="fdOff" onclick="FirstDay.dismiss()">'+(s.last?'길잡이 마치기':'끄기')+'</button></header>'+
      '<p class="fdTodo">'+s.todo+'</p><p class="fdWhy">'+s.why+'</p></aside>';
  }
  // By night the card sits under the battlefield, beside the command drum it points to.
  function hud(){
    // By night it has said its piece after a while and leaves the sky to the fight.
    const night=S?.phase==='combat',html=night&&S.battle?.elapsed>15?'':markup();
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

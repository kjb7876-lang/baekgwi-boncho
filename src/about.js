/* 게임 정보 · 개인정보 · 출처, 그리고 안드로이드판의 뒤로 버튼.
 * 표시와 안드로이드 껍데기 연결만 한다. 저장·난수·전투에는 손대지 않는다. */
const About=(()=>{
  const VERSION='1.0.0';
  const isApp=()=>{try{return !!(window.Capacitor&&typeof window.Capacitor.isNativePlatform==='function'&&window.Capacitor.isNativePlatform());}catch{return false;}};
  function panel(){
    return '<h3>한약BANG! · 백귀본초 — 신사괴질</h3>'+
      '<p>판 '+VERSION+(isApp()?' · 안드로이드판':' · 브라우저판')+' · 제작 몽세기록소</p>'+
      '<h3>개인정보</h3>'+
      '<p>이 게임은 이름, 연락처, 기기 식별값, 위치 같은 개인정보를 모으거나 서버로 보내지 않습니다. 진행 저장은 이 기기의 브라우저 저장소에만 남고, 세이브 파일과 저장 코드는 직접 만들거나 복사할 때만 나옵니다. 게임을 지우면 저장도 함께 지워집니다.</p>'+
      '<p>광고가 들어간 판이 나오면, 그 광고 회사가 받는 정보와 끄는 방법을 이 화면과 공개 개인정보처리방침에 먼저 적고 나서 올립니다.</p>'+
      '<h3>약에 관한 안내</h3>'+
      '<p>처방 이름과 약재 자료는 공개 문헌과 식약처 공개 자료에서 가져왔으나, 게임 속 조응과 전투 효과는 모두 창작 설정입니다. 실제 약을 고르거나 복용하는 데 쓰지 마시고, 몸이 불편할 땐 반드시 의사·한의사·약사·한약사와 상의하세요.</p>'+
      '<h3>출처와 권리</h3>'+
      '<ul class="aboutCredits">'+
      '<li>제목 글꼴: Noto Serif KR (Google), SIL Open Font License 1.1. 부분집합으로 줄여 넣었습니다.</li>'+
      '<li>처방·약재 목록: 대한민국 식품의약품안전처 공개 자료, 고시 처방, 공개 약전·규격집. 카드마다 출전을 붙였습니다. 실제 제품명과 제조사 이름은 싣지 않습니다.</li>'+
      '<li>방약합편: 황도연·황필수의 19세기 한문 원문을 싣고, 한글 풀이는 몽세기록소가 원문에서 새로 옮겼습니다. 원문은 한국한의학연구원 한의학고전DB에서 대조했습니다.</li>'+
      '<li>본초 전통 효능: 제작자가 여러 본초학 자료를 모아 전통 용어로 간추린 학습 요약입니다.</li>'+
      '<li>평양 괴질 기록: 『순조실록』 순조 21년 기사(국사편찬위원회 조선왕조실록 누리집).</li>'+
      '<li>참고한 옛 지도: 조선 육로는 「해좌전도」(19세기 목판본, 국립중앙도서관 등 소장), 동방 해로는 「천하여지도」(17세기, 서울역사박물관 소장 보물). 표현 방식만 따라 새로 그렸고 원본 그림은 넣지 않았습니다. 해안선은 Natural Earth 공개 자료입니다.</li>'+
      '<li>효과음과 악기 소리: 누구나 상업적으로도 쓸 수 있게 공개된 CC0 녹음을 다듬어 썼습니다. 악기는 Versilian Community Sample Library와 pattingthestar, 효과음은 OpenGameArt의 MedicineStorm, rubberduck, qubodup, StarNinjas, lentikula, Someoneman 등 스물세 분의 녹음입니다. 전체 이름은 아래 사용권 전문에 있습니다. 배경음악의 곡은 이 게임을 위해 새로 지었습니다.</li>'+
      '<li>인물·지역 원화와 전투 그림: 몽세기록소가 생성형 그림 도구로 만들고 고른 창작 그림입니다.</li>'+
      '<li>조총·천보총·화포는 역사적 시각 모티브이고, 등불의 빛·귀약·주술귀·축귀는 창작 설정입니다.</li>'+
      '</ul>'+
      '<h3>공개 소프트웨어 사용권</h3>'+
      '<ul class="aboutCredits">'+
      '<li>Capacitor 8.6.2: MIT License, © Drifty Co. (안드로이드판)</li>'+
      '<li>Apache Cordova Android 14.0.1: Apache License 2.0, © The Apache Software Foundation (안드로이드판)</li>'+
      '<li>AndroidX: Apache License 2.0, © The Android Open Source Project (안드로이드판)</li>'+
      '<li>Kotlin 표준 라이브러리: Apache License 2.0, © JetBrains s.r.o. (안드로이드판)</li>'+
      '</ul>'+
      '<div id="aboutLicenses"><button type="button" onclick="About.licenses()">글꼴과 소프트웨어 사용권 전문 보기</button></div>'+
      '<p>© 2026 몽세기록소. 게임 속 글과 그림을 허락 없이 다시 배포하지 마세요.</p>';
  }
  /* 사용권 전문(약 17KB)은 첫 화면을 무겁게 하지 않도록 따로 두고, 누를 때 읽는다. 앱판에는 파일이 함께 들어 있다. */
  async function licenses(){
    const box=document.getElementById('aboutLicenses');if(!box)return false;
    let text='';
    try{const r=await fetch('licenses.txt');if(r.ok)text=await r.text();}catch{}
    const view=document.createElement('pre');
    view.className='aboutLicenseText';view.tabIndex=0;
    view.textContent=text||'지금은 사용권 전문을 불러오지 못했습니다. 연결된 상태에서 다시 열어 주세요.';
    box.replaceChildren(view);
    return !!text;
  }
  let lastBack=0;
  /* 안드로이드 껍데기가 뒤로 버튼마다 부른다. true면 게임이 처리했고, false면 게임을 닫아도 된다. */
  function back(){
    try{
      if(typeof TitleScreen!=='undefined'&&TitleScreen.open()){if(TitleScreen.back())return true;if(typeof saveGame==='function')saveGame();return false;}
      if(typeof $==='function'&&$('chronicleWrap')&&!$('chronicleWrap').hidden&&typeof closeChronicle==='function'){closeChronicle();return true;}
      if(typeof activePanel!=='undefined'&&activePanel&&typeof closePanel==='function'){closePanel();return true;}
      if(typeof saveGame==='function')saveGame();
      const now=Date.now();
      if(now-lastBack<2000){lastBack=0;return false;}
      lastBack=now;
      if(typeof toast==='function')toast('뒤로 버튼을 한 번 더 누르면 약방 문을 닫습니다. 지금 진행은 안전하게 저장되었습니다.');
      return true;
    }catch{return false;}
  }
  return {VERSION,isApp,panel,licenses,back};
})();
window.HanyakBack=()=>About.back();

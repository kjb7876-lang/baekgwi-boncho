/* The chronicle distinguishes the surviving historical record from a fictional local gazetteer. */
const Chronicle = (() => {
  const annals = 'https://sillok.history.go.kr/id/kwa_12108022_001';

  function townWoodcut() {
    return `<svg class="chronicleWoodcut" viewBox="0 0 560 124" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="chronMountain" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#667264" stop-opacity=".88"/><stop offset="1" stop-color="#b9b69e" stop-opacity="0"/></linearGradient>
        <linearGradient id="chronBank" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#5b6556"/><stop offset="1" stop-color="#b8b399" stop-opacity=".22"/></linearGradient>
        <g id="chronPine" fill="#394b42" stroke="#394b42" stroke-linecap="round" stroke-linejoin="round">
          <path fill="none" stroke-width="2.1" d="M0 0q2-12 0-26l2-13m-2 24-7-7m7 3 9-7m-8 0-7-5m7 2 6-5"/>
          <path stroke-width=".4" d="m2-42-5 8 4-2-7 5q6 0 10-3l-2-3 5 2zm-6 8-9 7 5-1-5 3q6 0 12-5zm9 2 5 5 3-1 4 2-8-8zm-14 8-10 5 5-1-4 3q8 1 15-5zm17-2 8 4 4 1-4-4q-3-2-8-3z"/>
        </g>
        <g id="chronHouse">
          <path d="m-19-10 20-4 16 6-1 10-34-1z" fill="#b3aa8c" stroke="#475247" stroke-width="1"/>
          <path d="m-25-9 10-6 7-6 15 1q5 7 18 10-6 1-15 0l-6-1-16 5z" fill="#424e43"/>
          <path d="m-17-11q9-2 17-9m-11 10q9-3 14-9m-8 9q8-3 12-8m0 4 9 3" fill="none" stroke="#9b9e84" stroke-width=".8"/>
          <path d="m-11-7 1 7m5-8v8m3-7 11 2v6H-3z" fill="#626b57" stroke="#626b57" stroke-width="1"/>
          <path d="m-20 2 37 2" fill="none" stroke="#525b4f"/>
        </g>
      </defs>
      <circle cx="405" cy="23" r="11" fill="#a45845" opacity=".8"/>
      <path d="M-6 77 18 52 28 59 49 39 58 43 78 24 88 31 101 16l12 11 11-5 19 18 23-8 12 7 18-12 22 15 13-6 25 15 29-15 12 8 15-11 21 9 14-4 29 16 11-3 23 12 15-4 15 9 4 18z" fill="#9da58f" opacity=".56"/>
      <path d="M-16 89 0 53 17 35l9 4L56 9l12 13 8-5 15 23 11-8 20 27 11-9 22 16 10-3 17 13 13-4 18 12zM237 78l28-13 14-14 8 3 16-18 10 10 12-9 18 16 11-7 13 12 9-2 25 14 14-3 15 7 21 2v10z" fill="url(#chronMountain)"/>
      <path d="m10 64 16-18 5 1 23-29-16 26-11 7-10 13m39-48-1 14-11 13m14-24 5 10-5 7m16-11 6 14-3-3m24 6 7 13m187 4 9-14-3 9m14-4 10 12" stroke="#788473" stroke-linecap="round" opacity=".65" fill="none"/>
      <path d="M0 90q56-13 118-11t100-4m-16 10q28-5 79-3m85-6q38 1 86-1m-116 10 39-2" stroke="#8c967f" opacity=".5" fill="none"/>
      <path d="M-4 89q23-9 53-6l19-4 22 4 17-5 13 3 18-6 11 3 24-7 13 2 19-5 18 7 29-1 17 7 24 1 16 7q-54-4-90 1l-76-4q-55 10-100 7z" fill="url(#chronBank)"/>
      <g opacity=".92"><use href="#chronPine" transform="translate(144 81) scale(.65)"/><use href="#chronPine" transform="translate(134 82) scale(.43)"/><use href="#chronPine" transform="translate(127 82) scale(.48)"/><use href="#chronHouse" transform="translate(180 82) scale(.77)"/><use href="#chronHouse" transform="translate(214 80) scale(.46)"/><use href="#chronHouse" transform="translate(238 83) scale(.57)"/><use href="#chronHouse" transform="translate(262 84) scale(.42)"/></g>
      <path d="M310 124q46-16 74-13t49-10q20-8 32-9l31-12 24 3 26-11 17 1v52z" fill="url(#chronBank)"/>
      <g opacity=".86"><use href="#chronPine" transform="translate(545 87) scale(1.9) rotate(8)"/><use href="#chronPine" transform="translate(518 88) scale(1.1) rotate(-8)"/><use href="#chronPine" transform="translate(498 92) scale(.72)"/></g>
      <g stroke="#657563" stroke-linecap="round" fill="none"><path opacity=".6" d="m39 96 82-2m-14 2 37-1m45-4 27 1m17-1 51 1m-75 18q29-2 60-1m-33 4 39-1m43-13 24-1m-270 8 46-2"/><path d="m324 36q3-2 5 1 2-4 5-4m10 7q2-2 4 1 2-3 4-3"/></g>
      <g transform="translate(312 103)" fill="#49574c"><path d="M-16-2q11 4 27-2l5-1-5 5-20 1z"/><path d="M-3-2v-9l1-3 2 3-1 9zm3-4 7 4 .4-1-7-5z"/><path d="m6-3 9 9" stroke="#566252"/></g>
    </svg>`;
  }

  function panel(replay = false) {
    return `<article class="chroniclePage" aria-label="신사년 솔재현 읍지 서문">
      <div class="chronicleScroll"><header class="chronicleHeader"><div><div class="chronicleSeries">백귀본초</div><h2>솔재현 읍지</h2></div><span class="chronicleFolio" aria-hidden="true">辛巳<br>邑誌</span></header>
      <div class="chronicleLandscape">${townWoodcut()}</div>
      <section class="chronicleRecord"><div class="chronicleDate">실록 <i></i> 순조 21년 음력 8월 22일</div>
      <p>서쪽 변방에서 시작된 괴질이 도성에 번지고 여러 도에 퍼졌다고 실록은 전한다.</p>
      <a href="${annals}" target="_blank" rel="noopener noreferrer">국사편찬위원회 · 『순조실록』 24권 ↗</a></section>
      <section class="chronicleStory"><div class="chronicleDate">창작 읍지 <i></i> 신사년, 솔재현</div>
      <h3>사또의 인장이 약방으로 찾아왔다.</h3>
      <p>사또와 윗관원들을 묻은 밤, 무덤 너머로 다시 북소리가 울려 퍼졌다. 이튿날 형방은 텅 빈 관아의 인장을 약장 위에 올려 두고 말없이 돌아섰다.</p>
      <p>선조께서 폐위된 임금을 섬기다 누명을 쓰신 뒤로, 가문은 중인으로 내려앉았다. 나는 이 궁벽한 고을에서 묵묵히 약이나 달이며 살아왔다. 다섯 해 전, 열병을 앓던 서양인 선교사를 탕약으로 살려 낸 것이 인연이 되어, 그가 건넨 낡은 서책을 밤마다 몰래 펼치곤 하였다. 이 땅에서 그 글귀를 믿는 이는 아직 나 하나뿐일 테다.</p>
      <p>허나 이제 고을에 남은 이 중 내 신분이 가장 높은 상황이다. 새 수령이 당도할 때까지, 이곳은 내가 지켜야만 한다.</p>
      <p class="chronicleLastLine">“나리, 죽은 이들이 나루를 건너옵니다.”<br>약밭을 돌아온 정보원의 짚신에서 시커먼 물이 뚝뚝 떨어졌다. 선교사가 말없이 등불을 치켜들고 내 곁에 섰다.</p>
      <p>문간에 떨어진 약포엔 읽을 수 없는 인장이 찍혀 있었다. 훗날 광저우의 파도를 넘어온 목사가 내 손에 쥐여 줄, 바로 그 인장이었다.</p>
      <p class="chronicleGoal"><b>할 일</b> 밤마다 약방을 지키고, 약포에 찍힌 인장의 주인을 찾아보자.</p></section></div>
      <button class="chronicleBegin" onclick="closeChronicle()">${replay ? '읍지 덮기' : '첫날 정찰 보고 듣기'} <span aria-hidden="true">→</span></button>
    </article>`;
  }
  return { panel };
})();

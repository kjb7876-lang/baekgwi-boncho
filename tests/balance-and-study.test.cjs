'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {openGame}=require('./game-runtime.cjs');
const {beginHarvest,enterCamp,beginNight,advanceNight}=require('./support.cjs');

// Mark recovered battlefields the way a finished region stores them, then start a fresh run there.
function recovered(game,fields){
  game.run(`{const c=S.meta.campaign;c.fields=c.fields||{};let left=${fields};
    for(const n of CampaignBook.nodes){if(left<=0)break;const k=Math.min(4,left);c.fields[n.id]=k;left-=k;}}`);
}

test('패배 후 재도전해도 수복한 전장 수에 맞춰 밤의 위협도가 오르고 여드레에 걸쳐 하한에 닿는다',()=>{
  const fresh=openGame();
  beginNight(fresh);
  assert.equal(fresh.run('S.battle.threat'),1,'첫 출전의 첫 밤은 기존 1일차 위협을 유지한다');
  const firstHp=fresh.run('Math.max(...S.battle.enemies.map(e=>e.maxHp))');

  const game=openGame();
  recovered(game,20);
  assert.equal(game.run('Battlefields.total()'),20);
  beginNight(game);
  const floor=1+Math.floor(20*.55);
  assert.equal(game.run('S.battle.threat'),Math.round(floor*.25));
  assert.ok(game.run('Math.max(...S.battle.enemies.map(e=>e.maxHp))')>firstHp*1.4,'후반 전장의 첫 적이 1일차 적보다 단단하다');
  // The night keeps the value it started with even if the ledger changes mid-battle.
  recovered(game,40);
  assert.equal(game.run('Battle.threat()'),Math.round(floor*.25));
  advanceNight(game);
  // Past the ramp the floor holds, and the day count still wins when it is higher.
  assert.equal(game.run('S.wave=8;S.battle=Battle.fresh();Battle.threat()'),1+Math.floor(40*.55));
  assert.equal(game.run('S.wave=30;Battle.threat()'),30);
});

test('입문 난이도는 위협도 하한과 재도전 군자금을 쓰지 않고 악몽은 더 높은 하한을 쓴다',()=>{
  const story=openGame();story.run("setDifficulty('story')");recovered(story,24);
  assert.equal(story.run('Battle.threat()'),1);
  const hard=openGame();hard.run("setDifficulty('hard')");recovered(hard,24);
  hard.run('S.wave=9');
  assert.equal(hard.run('Battle.threat()'),1+Math.floor(24*.7));
});

test('재도전 군자금은 수복 지역 수에 비례해 한 번만 지급되고 상한을 넘지 않는다',()=>{
  const game=openGame();
  game.run("S.meta.campaign.record=['soljae','ferry','pyeongyang'];S.gold=999");
  game.run('restart()');
  assert.equal(game.run('S.gold'),90+3*18);
  game.run('S.meta.campaign.record=CampaignBook.nodes.map(n=>n.id).slice(0,10)');
  game.run('restart()');
  assert.equal(game.run('S.gold'),90+180);
  const story=openGame();story.run("setDifficulty('story');S.meta.campaign.record=['soljae','ferry']");
  story.run('restart()');
  assert.equal(story.run('S.gold'),90);
});

test('처방 봉인 뒤 앞 단계의 안내가 천기 단계 조작부를 덮지 않는다',()=>{
  const game=openGame();
  game.run('toast("당귀수산 원방 선택 · 확인 후 봉인하세요.")');
  assert.ok(game.run("$('toast').classList.contains('show')"));
  assert.ok(game.run('Rx.writeDraft("base","쌍화탕")'));
  assert.ok(game.run('Rx.lockFormula()'));
  assert.equal(game.run('S.day.stage'),'weather');
  assert.equal(game.run("$('toast').classList.contains('show')"),false);
});

test('작은 화면의 새벽 내구도 표시는 지형 줄과 같은 행에 놓여 지형 이름을 가리지 않는다',()=>{
  const css=fs.readFileSync('src/game.css','utf8');
  assert.match(css,/\[data-stage=intel\],\[data-stage=weather\]\) \.fieldFrame\{display:grid/);
  assert.match(css,/\.fieldFrame>\.fieldFoot\{position:static;grid-column:1/);
  assert.match(css,/\.fieldFrame>#terrainBrief\{grid-column:2/);
});

test('새 본초 카드 22종은 약전 개별 원문에 연결되고 재고·부위 문제와 이어진다',()=>{
  const game=openGame();
  const added=['천궁','인삼','육계','시호','황금','길경','아출','대추','방풍','창출','맥문동','마황','방기','지황','숙지황','강활','독활','오미자','목단피','산약','승마','백지'];
  const cards=game.read(`${JSON.stringify(added)}.map(n=>({n,h:StudyHerbs[n],known:IngredientStock.known(n)}))`);
  for(const {n,h,known} of cards){
    assert.ok(h,n);assert.ok(known,n+' 재고 연결');
    assert.match(h.refs[0].url,/^https:\/\/www\.mfds\.go\.kr\/files\/upload\/herbmed\/photo_data\/KP_\d+\.pdf$/,n);
    assert.ok(h.origin.includes('('),n+' 학명');
    assert.match(h.checked,/기원·약용 부위/);
  }
  // A card without a separately read term says so rather than inventing one.
  assert.match(game.run('StudyHerbs.천궁.traditional'),/아직 별도 문헌으로 검수하지 않았습니다/);
  assert.match(game.run('StudyHerbs.길경.traditional'),/선폐거담\(宣肺祛痰\)/);
  const quiz=game.read(`StudyCore.cards().filter(c=>c.type==='herb').map(c=>c.id)`);
  for(const n of added)assert.ok(quiz.includes('herb:부위:'+n),n+' 약용 부위 문제');
});

test('본초 카드는 100종을 넘고 새 카드마다 공개 원문 출처·검수 범위·부위 문제를 갖는다',()=>{
  const game=openGame();
  const cards=game.read(`Object.entries(StudyHerbs).map(([n,h])=>({n,checked:h.checked||'',url:(h.refs[0]||{}).url||'',known:IngredientStock.known(n),traditional:h.traditional}))`);
  assert.ok(cards.length>=100,'본초 카드 '+cards.length+'종');
  const sourced=cards.filter(c=>/관능검사지침|홍콩중약재표준|규격집|대한민국약전/.test(c.checked));
  assert.ok(sourced.length>=86,'출처 대조 카드 '+sourced.length);
  const allowed=/^https:\/\/(www\.mfds\.go\.kr\/files\/upload\/herbmed\/photo_data\/|m\.korea\.kr\/expertWeb\/|(www\.)?cmro\.gov\.hk\/hkcmms\/vol\d+\/pdf_e\/)/;
  for(const c of sourced){
    assert.match(c.url,allowed,c.n+' 출처');
    assert.ok(c.known,c.n+' 재고 연결');
  }
  // Foreign standards are labelled as possibly differing from the Korean compendia.
  const hk=game.read(`StudyHerbs.석창포`);
  assert.match(hk.checked,/홍콩중약재표준.*다를 수 있음/);
  assert.match(hk.refs[0].title,/한국 약전 기원과 다를 수 있음/);
  // New cards never carry made-up efficacy wording.
  for(const n of ['감국','형개','향부자','소자'])assert.match(game.run(`StudyHerbs.${n}.traditional`),/아직 별도 문헌으로 검수하지 않았습니다/);
  const quiz=game.read(`StudyCore.cards().filter(c=>c.type==='herb').map(c=>c.id)`);
  for(const c of sourced)assert.ok(quiz.includes('herb:부위:'+c.n),c.n+' 약용 부위 문제');
});

test('전탕실의 약첩 설명은 창작 전투 효과임을 실제 약효와 구분해 표시한다',()=>{
  const game=openGame();enterCamp(game);
  const html=game.run("Rx.panel?Rx.panel('brew'):panelContent('brew')");
  assert.match(String(html),/창작 전투 효과 · 실제 약효·복용 정보 아님/);
});

test('표준 캠페인은 일반 행동만으로 완주되고 백두산의 밤은 첫날 수준의 적으로 열리지 않는다',()=>{
  const game=openGame();
  assert.equal(game.run('S.difficulty'),'standard');
  let days=0,losses=0;const baekdu=[];
  while(days++<160&&!game.run('S.meta.campaign.finished')){
    if(game.run('S.phase')==='loss'){losses++;game.run('restart()');}
    if(game.run('S.phase')==='relic')game.run('Roster.takeRelic(Roster.chooseAutoRelic())');
    if(game.run('S.phase')==='victory')game.run('enterEndless()');
    game.run(`for(const s of Campaign.view().stock){for(let n=0;n<Math.min(4,s.qty);n++)Campaign.act('purify',s.id,s.id);}
      Campaign.act('supply');if(Campaign.view().canAdvance)Campaign.act('advance');`);
    beginHarvest(game);
    game.run('tick(1);tick(1);tick(1)');
    for(let i=0;i<4;i++){
      if(!game.run(`(()=>{const m=Puzzle.engine.moves(S.puzzle)[0];return Puzzle.exchange(m.a,m.b);})()`))break;
      game.elapse(6000);game.run('Weather.tick(1)');
    }
    game.run('Weather.tick(200)');
    game.run(`{Economy.act('herb:감초');Economy.act('buy');Campaign.act('supply');
      const dose=Campaign.goals().find(g=>g.key==='doses');
      if(dose&&dose.have<dose.need){Economy.act('fillKit');if(Rx.start('쌍화탕',false)){Rx.step(30);Rx.give('쌍화탕',S.units[0],false);}}
      for(const type of ['marksman','gunner','guard']){const n=S.units.filter(u=>u.type===type&&u.star===1).length;if(n>0&&n<=2&&S.gold>=68)Roster.recruit(type,false,n===2);}
      if(S.units.filter(u=>u.slot<9).length<Roster.cap()){const r=S.units.find(u=>u.slot>=9);const cell=[4,1,6,3,2,8].find(i=>!S.units.some(u=>u.slot===i));if(r&&cell!==undefined){Roster.slot(r.slot);Roster.slot(cell);}}}`);
    assert.ok(game.run('startWave()'));
    if(game.run('Campaign.nodeId()')==='baekdu')baekdu.push(game.run('S.battle.threat'));
    game.run(`for(let t=0;t<3000&&S.phase==='combat';t++){if(Battle.riteStatus().ready)Battle.exorcise();tick(.05);}`);
    assert.notEqual(game.run('S.phase'),'combat');
  }
  assert.equal(game.run('S.meta.campaign.finished'),true,'표준 난이도 완주');
  assert.ok(baekdu.length>0);
  assert.ok(Math.min(...baekdu)>=6,'백두산 최저 위협도 '+Math.min(...baekdu));
  assert.ok(losses<=12,'패배 '+losses);
});

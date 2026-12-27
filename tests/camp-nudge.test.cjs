'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {enterCamp}=require('./support.cjs');

// A player who only presses the big button must still be offered the purchases that keep the line alive.
test('여덟째 날부터 큰 버튼은 출전 전에 부족 약재 구매, 무너진 성벽 수리, 영웅 모집을 한 번씩 권한다',()=>{
  const game=openGame();
  enterCamp(game);
  game.run("S.wave=8;S.day.number=8;S.gold=900;S.wall=S.maxWall*.4;for(const k of Object.keys(S.inventory))S.inventory[k]=0;S.rx.stock={};for(const u of S.units)u.rxBuff=null");
  assert.match(game.run('MobilePlay.campNudge()?.label||""'),/약재 사기/);
  const before=game.run('S.gold');
  game.run('MobilePlay.campNudge().act()');
  assert.ok(game.run('S.gold')<before,'약재를 산다');
  assert.match(game.run('MobilePlay.campNudge()?.label||""'),/성벽 수리/);
  const wall=game.run('S.wall');
  game.run('MobilePlay.campNudge().act()');
  assert.ok(game.run('S.wall')>wall,'성벽을 고친다');
  // Then each press hires or builds directly until the purse keeps no spare half; the run of offers must end.
  const labels=game.run('(()=>{const seen=[];for(let i=0;i<30;i++){const n=MobilePlay.campNudge();if(!n)break;seen.push(n.label);n.act();}return seen.join("|")})()');
  for(const l of labels.split('|').filter(Boolean))assert.match(l,/영웅 (모집|합성)|시설 증축|성벽 쌓기 맡기기/);
  assert.equal(game.run('MobilePlay.campNudge()'),null,'권유는 끝나고 그다음엔 출전한다');
  assert.ok(game.run('S.gold')>=0);
});

test('첫 이레에는 약재가 무상이라 큰 버튼이 바로 야간 방어를 시작한다',()=>{
  const game=openGame();
  enterCamp(game);
  assert.equal(game.run('MobilePlay.campNudge()'),null);
});

// Full auto plays without the big button, so its camp must spend the purse the way the nudges advise.
test('완전 자동은 저녁에 스스로 약재를 사고, 무너진 성벽을 고치고, 같은 영웅 셋을 합성하고, 남는 엽전으로 시설을 증축한다',()=>{
  const game=openGame();
  enterCamp(game);
  game.run("S.meta.automationDebug=true;S.mode='auto';S.wave=12;S.day.number=12;S.gold=2000;S.wall=S.maxWall*.4;for(const k of Object.keys(S.inventory))S.inventory[k]=0;S.rx.stock={};for(const u of S.units)u.rxBuff=null");
  game.run("const t=S.units[0].type;S.units=S.units.filter(u=>u.type!==t||u===S.units[0]);S.units[0].star=1;for(let i=0;i<2;i++)Roster.give?Roster.give(t):null");
  const levels=game.run('Object.values(S.meta.facilities||{}).reduce((a,b)=>a+b,0)'),wall=game.run('S.wall'),gold=game.run('S.gold');
  game.run('S.day.autoClock=0;Daybook.auto(4)');
  assert.ok(game.run('S.day.autoSpent'),'저녁 지출은 한 번 실행된다');
  assert.ok(game.run('S.gold')<gold,'엽전을 쓴다');
  assert.ok(game.run('S.wall')>wall,'성벽을 고친다');
  assert.ok(game.run('Object.values(S.meta.facilities||{}).reduce((a,b)=>a+b,0)')>levels,'시설을 증축한다');
  assert.equal(game.run('Roster.fusible().length'),0,'합성할 셋을 남기지 않는다');
  const after=game.run('S.gold');game.run('Daybook.auto(1)');
  assert.equal(game.run('S.gold'),after,'같은 저녁에 두 번 쓰지 않는다');
});

test('운용 화면의 테스트용 전체 해금 단추는 출시판에서 보이지 않는다',()=>{
  const game=openGame();
  assert.doesNotMatch(game.run("Economy.panel('auto')"),/테스트용 전체 모드 해금/);
});

test('큰 버튼은 엽전이 넉넉하면 패널을 열지 않고 가장 싼 시설을 바로 증축한다',()=>{
  const game=openGame();
  enterCamp(game);
  game.run("S.wave=12;S.day.number=12;S.gold=5000;S.recruitOffers=[];S.day.nudged={herbs:true,wall:true};S.meta.byMyself={sell:true,wall:true}");
  const levels=()=>game.run('Object.values(S.meta.facilities||{}).reduce((a,b)=>a+b,0)');
  const before=levels(),label=game.run('MobilePlay.campNudge()?.label||""');
  assert.match(label,/시설 증축/);
  game.run('MobilePlay.campNudge().act()');
  assert.equal(levels(),before+1);
  assert.equal(game.run('activePanel'),'','패널을 열지 않는다');
});

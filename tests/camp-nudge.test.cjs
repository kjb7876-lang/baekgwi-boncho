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
  const next=game.run('MobilePlay.campNudge()?.label||""');
  if(next){assert.match(next,/영웅 모집/);game.run('MobilePlay.campNudge().act();closePanel()');}
  assert.equal(game.run('MobilePlay.campNudge()'),null,'권유는 저녁마다 한 번씩만 하고 그다음엔 출전한다');
});

test('첫 이레에는 약재가 무상이라 큰 버튼이 바로 야간 방어를 시작한다',()=>{
  const game=openGame();
  enterCamp(game);
  assert.equal(game.run('MobilePlay.campNudge()'),null);
});

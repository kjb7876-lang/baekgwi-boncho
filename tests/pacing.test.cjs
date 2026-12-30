'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginNight,advanceNight}=require('./support.cjs');

test('첫 밤을 지키면 사냥꾼이 합류하고 둘째 밤에는 사례금 37냥을 받으며 선물은 한 번만 온다',()=>{
  const game=openGame();
  beginNight(game);game.run('for(const e of S.battle.enemies)e.hp=0');advanceNight(game);
  const units=game.run('S.units.length');
  assert.ok(game.run("S.units.some(u=>u.type==='hunter')"),'사냥꾼 합류');
  assert.match(game.run('S.pacingQueue.map(c=>[c.when,c.title]).join()'),/첫 밤을 지킨 뒤,사냥꾼 합류/);
  game.run('Pacing.afterNight(1)');
  assert.equal(game.run('S.units.length'),units,'같은 밤 선물은 다시 오지 않는다');
  const gold=game.run('S.gold');game.run('Pacing.afterNight(2)');
  assert.equal(game.run('S.gold'),gold+37);
});

test('메뉴는 열이틀 동안 하루이틀 간격으로 열리고 여는 날 카드와 전날 예고가 나온다',()=>{
  const game=openGame();
  const days=game.read('[...new Set(Object.values(Unlocks.at))].sort((a,b)=>a-b)');
  assert.ok(days.length>=8,'새 문이 여러 날에 나뉜다');
  for(let i=1;i<days.length;i++)assert.ok(days[i]-days[i-1]<=2,'두 날 넘게 비지 않는다: '+days);
  assert.ok(days.at(-1)>=11,'후반까지 새 요소가 남는다');
  assert.match(game.run('Pacing.teaser(8)'),/시설·연구/);
  game.run("S.meta.agencyTold=true;S.wave=9;S.phase='prep';S.pacingQueue=[];Pacing.dawn()");
  assert.match(game.run('S.pacingQueue.map(c=>c.title).join()'),/시설·연구/);
  game.run('Pacing.dawn()');
  assert.equal(game.run('S.pacingQueue.length'),1,'같은 날은 한 번만');
});

test('맡기기가 생기기 전에 이레를 지난 판에는 다음 새벽에 한 번만 알려 준다',()=>{
  const game=openGame();
  const cards=()=>game.run("S.pacingQueue=[];S.phase='prep';Pacing.dawn();S.pacingQueue.filter(c=>/맡기기/.test(c.title)).length");
  game.run('S.wave=15');assert.equal(cards(),1);
  game.run('S.wave=16');assert.equal(cards(),0);
});

test('시설·연구가 열린 뒤 엽전이 쌓이면 큰 버튼이 시설 증축을 권한다',()=>{
  const game=openGame();
  game.run("S.wave=12;S.phase='prep';S.day.stage='camp';S.gold=5000;S.day.nudged={herbs:true,wall:true,heroes:true};S.meta.byMyself={sell:true,wall:true}");
  assert.match(game.run('MobilePlay.campNudge()?.label||""'),/시설 증축/);
});

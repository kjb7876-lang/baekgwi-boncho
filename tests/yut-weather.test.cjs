'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');

test('날씨 윷은 배 개수로 끗을 읽고 표시 가락 하나만 배면 백도다',()=>{
  const game=openGame();
  const read=s=>game.run('Weather.outcome('+JSON.stringify(s)+')');
  assert.equal(read([false,false,false,false]),'mo');
  assert.equal(read([true,false,false,false]),'backdo');
  assert.equal(read([false,false,true,false]),'do');
  assert.equal(read([true,true,false,false]),'gae');
  assert.equal(read([true,true,true,false]),'geol');
  assert.equal(read([true,true,true,true]),'yut');
  const odds=game.run('Weather.odds()');
  const total=Object.values(odds).reduce((a,b)=>a+b,0);
  assert.ok(Math.abs(total-100)<1e-9,'확률 합 '+total);
  assert.ok(Math.abs(odds.backdo-3.84)<1e-9&&Math.abs(odds.mo-2.56)<1e-9);
  assert.ok(Math.abs(game.run('Weather.odds(.5)').gae-37.5)<1e-9,'가락이 반반이면 개 37.5%');
});

test('윷은 하루 한 번만 다시 던지고 끗에 맞는 날씨로 수확을 시작한다',()=>{
  const game=openGame();
  assert.ok(game.run('Rx.writeDraft("base","쌍화탕")'));
  assert.ok(game.run('Rx.lockFormula()'));
  assert.ok(game.run('Weather.spin()'));
  assert.equal(game.run('Weather.beginHarvest()'),false,'구르는 동안에는 밭으로 못 간다');
  assert.ok(game.run('Weather.skip()'));
  assert.ok(game.run('Weather.rethrow()'));
  game.run('Weather.tick(2)');
  assert.equal(game.run('Weather.rethrow()'),false,'두 번째 다시 던지기는 없다');
  const sky=game.run('S.day.sky');
  const tier=game.run('Weather.tiers').find(t=>t.id===sky.tier);
  assert.ok(tier.weathers.includes(sky.weather));
  assert.ok(game.run('Weather.beginHarvest()'));
  assert.equal(game.run('S.day.weather'),sky.weather);
  assert.equal(game.run('DayClimate.current().id'),sky.weather);
});

test('첫날 윷은 걸 이상(맑음·단비·풍년)만 나오고 둘째 날부터는 원래 확률로 돌아간다',()=>{
  const game=openGame();
  assert.equal(game.run('S.wave'),1);
  const today=game.run('Weather.oddsToday()');
  assert.equal(today.backdo+today.do+today.gae,0);
  assert.ok(Math.abs(today.geol+today.yut+today.mo-100)<1e-9);
  assert.ok(game.run('Rx.writeDraft("base","쌍화탕")'));
  assert.ok(game.run('Rx.lockFormula()'));
  for(let i=0;i<40;i++){
    game.run('S.day.sky=null');
    assert.ok(game.run('Weather.spin()'));
    const sky=game.run('S.day.sky');
    assert.ok(['geol','yut','mo'].includes(sky.tier),'첫날 끗 '+sky.tier);
    assert.ok(['clear','rain','bumper'].includes(sky.weather));
    assert.equal(game.run('Weather.outcome(S.day.sky.sticks)'),sky.tier,'보이는 가락과 끗이 맞아야 한다');
  }
  assert.equal(game.run('Weather.rethrowOdds("geol")').down,0);
  assert.match(game.run('Weather.panel()'),/첫날은 하늘이 돕습니다/);
  game.run('S.wave=2');
  assert.ok(Math.abs(game.run('Weather.oddsToday()').backdo-3.84)<1e-9);
  assert.doesNotMatch(game.run('Weather.panel()'),/첫날은 하늘이 돕습니다/);
});

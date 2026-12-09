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

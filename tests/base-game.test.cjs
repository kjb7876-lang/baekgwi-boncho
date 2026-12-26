'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {openGame}=require('./game-runtime.cjs');
const {beginHarvest,enterCamp,beginNight,advanceNight}=require('./support.cjs');

test('기존 12판 실제 수확 저장을 이어서 읽고 남은 준비 시간과 원방 재료를 보존',()=>{
  const serialized=fs.readFileSync(path.join(__dirname,'fixtures/revision12-harvest.json'),'utf8');
  const old=JSON.parse(serialized),storage=new Map([['hanyakbang2_sinsa_auto_v2',serialized]]);
  const game=openGame({storage});
  assert.equal(game.run('S.day.stage'),'harvest');
  assert.equal(game.run('S.day.harvest.readyLeft'),2);
  assert.deepEqual(game.read('S.day.formula'),old.day.formula);
  assert.deepEqual(game.read('S.puzzle'),old.puzzle);
  assert.deepEqual(game.read('S.inventory'),old.inventory);
  assert.equal(game.run('S.gold'),old.gold);
  game.run('tick(1);togglePause();tick(1);togglePause()');
  assert.equal(game.run('S.day.harvest.readyLeft'),1);
  assert.ok(game.run('SaveRoom.store(0)'));
  game.run('tick(1)');
  assert.equal(game.run('Weather.preparing()'),false);
  assert.ok(game.run('SaveRoom.load(0)'));
  assert.equal(game.run('S.day.harvest.readyLeft'),1);
});
test('수확 준비 3초는 2배속에서도 보존되고 유효한 교환만 약장과 수확량을 늘린다',()=>{
  const game=openGame();
  beginHarvest(game);
  const board=game.read('S.puzzle');
  const move=game.read('Puzzle.engine.moves(S.puzzle)[0]');
  game.run('toggleSpeed()');
  assert.equal(game.run('S.speed'),2);
  assert.equal(game.run('Puzzle.exchange('+move.a+','+move.b+')'),false);
  game.run('tick(1);tick(1)');
  assert.equal(game.run('S.day.harvest.readyLeft'),1);
  assert.equal(game.run('S.day.harvest.work'),game.run('S.day.harvest.base'));
  game.run('tick(1)');
  const invalid=game.read(`(()=>{const e=Puzzle.engine,legal=e.moves(S.puzzle);for(let a=0;a<49;a++)for(const b of [a+1,a+7])if(e.adjacent(a,b)&&!legal.some(m=>m.a===a&&m.b===b))return [a,b]})()`);
  // The invalid visual animation temporarily locks the board, so reload before the valid swap.
  assert.equal(game.run('Puzzle.exchange('+invalid.join(',')+')'),false);
  assert.deepEqual(game.read('S.puzzle'),board);
  assert.equal(game.run('S.day.harvest.moves'),0);
  game.run('saveGame()');
  const replay=openGame({storage:game.storage});
  const start=replay.run('Object.values(S.inventory).reduce((a,b)=>a+b,0)');
  assert.ok(replay.run('Puzzle.exchange('+move.a+','+move.b+')'));
  assert.equal(replay.run('S.day.harvest.moves'),1);
  // Seven cleared tiles make one root, so the first few matches together fill the drawer.
  for(let i=0;i<7;i++){replay.elapse(6000);replay.run('{const m=Puzzle.engine.moves(S.puzzle)[0];Puzzle.exchange(m.a,m.b);}');}
  const stored=replay.run('S.day.harvest.stored');
  assert.ok(stored>0);
  assert.equal(replay.run('Object.values(S.inventory).reduce((a,b)=>a+b,0)')-start,stored);
  assert.ok(replay.run('Puzzle.engine.stable(S.puzzle)'));
});
test('막힌 7×7 약재판을 재배열하면 초기 매치 없이 유효한 수가 생긴다',()=>{
  const game=openGame();
  assert.deepEqual(game.read(`(()=>{const e=Puzzle.engine,ks=Puzzle.keys;const dead=Array.from({length:49},(_,i)=>({h:ks[(i%7+Math.floor(i/7))%7],s:''}));const after=e.reshuffle(dead,ks,e.probabilities(ks),rng);return [e.groups(dead).length,e.moves(dead).length,after.length,e.stable(after)];})()`),[0,0,49,true]);
});
test('아홉 약재 원방의 부족분은 전탕을 막고 장터 조달 후 조제·복용·버프가 실제로 이어진다',()=>{
  const game=openGame();enterCamp(game);
  const recipe='쌍화탕';
  const cost=game.read('Rx.materialCost("쌍화탕")');
  assert.equal(Object.keys(cost).length,9);
  assert.equal(game.run('Rx.start("쌍화탕",false)'),false);
  const startGold=game.run('S.gold');
  game.run('Economy.act("fillKit")');
  const inventory=game.read('S.inventory');
  assert.ok(game.run('S.gold')<startGold);
  assert.ok(game.run('Rx.start("쌍화탕",false)'));
  for(const [id,n] of Object.entries(cost))assert.equal(game.read('S.inventory')[id],inventory[id]-n,id);
  game.run('Rx.step(120)');
  const stock=game.run('S.rx.stock["쌍화탕"]');
  assert.ok(stock>0);
  // 저녁 자동 징집이 진형을 다시 세우므로 출전 중인 첫 병사에게 먹인다.
  game.run('globalThis.__fed=S.units.find(u=>u.slot<9)');
  assert.ok(game.run('Rx.give("쌍화탕",__fed,false)'));
  assert.equal(game.run('__fed.rxBuff.name'),recipe);
  assert.equal(game.run('S.rx.stock["쌍화탕"]'),stock-1);
  assert.ok(game.run('__fed.rxBuff.left>0'));
  assert.notEqual(game.run('Rx.effects(__fed,{rx:"쌍화탕"}).damage'),1);
});
test('첫 밤 실시간 전투에서 실제 적이 처치되고 다음 새벽이 열린다',()=>{
  const game=openGame();beginNight(game);
  const [phase,wall,cleared]=advanceNight(game);
  assert.equal(phase,'prep');assert.ok(wall>0);assert.equal(cleared,1);
  assert.ok(game.run('S.kills')>0);assert.equal(game.run('S.wave'),2);
});

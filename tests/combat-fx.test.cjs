'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginNight,advanceNight}=require('./support.cjs');

function night(mute,wave=10){
  const game=openGame();
  beginNight(game);
  if(mute)game.run("for(const k of ['reset','shake','spatter','number','kill','wall','allyHit','announce','bossEnter','phaseShift'])CombatFX[k]=()=>{}");
  game.run('S.wave='+wave+';S.wall=S.maxWall=100000;Battle.start()');
  // Day-one stock brews no dose; a boss night against a weakened line would not end in the test window.
  game.run("for(const u of S.units)if(u.slot<9)u.rxBuff={name:'쌍화탕',left:900,total:900,batch:null}");
  const result=advanceNight(game);
  return {game,result,rng:game.run('S.rngState'),kills:game.run('S.kills'),gold:game.run('S.gold'),wall:game.run('S.wall')};
}

test('전투 연출은 난수·전과·성벽 피해를 바꾸지 않고 저장에도 남지 않는다',()=>{
  const staged=night(false),plain=night(true);
  assert.deepEqual(staged.result,plain.result);
  assert.deepEqual([staged.rng,staged.kills,staged.gold,staged.wall],[plain.rng,plain.kills,plain.gold,plain.wall]);
  const saved=[...staged.game.storage.values()].join('');
  assert.ok(saved.length>1000);
  assert.ok(!/ghost|splat|trauma/.test(saved));
});

test('보스가 나타나면 이름 현판이 걸리고 쓰러지면 잔상·느린 화면·흔들림이 남는다',()=>{
  const game=openGame();
  beginNight(game);
  game.run('S.wave=10;S.wall=S.maxWall=100000;Battle.start()');
  const boss=game.read('S.battle.enemies.find(e=>e.boss)');
  assert.deepEqual(game.read('CombatFX.state().banner'),{title:boss.name,detail:'보스 출현 · '+boss.trait});
  game.run('tick(.05);S.battle.enemies.find(e=>e.boss).hp=0;tick(.05)');
  const after=game.read('CombatFX.state()');
  assert.equal(after.ghosts,1);
  assert.ok(after.splats>0&&after.trauma>.8&&after.flash>0&&after.slow>0);
  assert.equal(game.run('CombatFX.ghosts()[0].e.name'),boss.name);
  // Slow motion is measured in real time by the frame loop and always runs out.
  assert.equal(game.run('CombatFX.pace(.3)'),.3);
  assert.equal(game.run('CombatFX.pace(.3)'),.3);
  assert.equal(game.run('CombatFX.pace(.3)'),1);
});

test('마지막 적이 쓰러진 뒤 잔상이 사라질 짧은 시간 동안 밤이 이어진다',()=>{
  const game=openGame();
  beginNight(game);
  game.run('S.wall=S.maxWall=100000;const b=S.battle;b.spawned=b.total;for(const e of b.enemies)e.hp=0;tick(.05)');
  assert.equal(game.run('S.phase'),'combat');
  assert.equal(game.run('S.battle.enemies.length'),0);
  assert.equal(game.run('Battle.status().label'),'방어 성공');
  game.run('for(let i=0;i<8;i++)tick(.05)');
  assert.equal(game.run('S.phase'),'combat');
  game.run('for(let i=0;i<4;i++)tick(.05)');
  assert.notEqual(game.run('S.phase'),'combat');
  assert.equal(game.run('S.cleared'),1);
});

test('화면 없이 긴 전투를 돌려도 연출 목록은 상한을 넘지 않는다',()=>{
  const game=openGame();
  beginNight(game);
  game.run(`for(let i=0;i<400;i++){
    const e={id:i,x:400,y:240,name:'x',color:'#fff',boss:i%9===0,elite:i%4===0};
    CombatFX.kill(e);CombatFX.number(e.x,e.y,12);CombatFX.wall(9);CombatFX.spatter(1,1,'#000',9);
  }`);
  const state=game.read('CombatFX.state()');
  assert.ok(state.ghosts<=20&&state.splats<=64&&state.numbers<=14&&state.trauma<=1,JSON.stringify(state));
  game.run('Battle.start()');
  assert.deepEqual(game.read('[CombatFX.state().ghosts,CombatFX.state().splats,CombatFX.state().numbers]'),[0,0,0]);
});

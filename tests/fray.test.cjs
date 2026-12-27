'use strict';
// 전장 둘레의 연출(src/fray.js): 지평선의 적 무리, 불화살, 포연, 싸움 자국. 화면만 바꾸고 전투와 저장에는 손대지 않는다.
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginNight}=require('./support.cjs');

// A stand-in for the canvas: swallows every call and counts them.
const CANVAS=`
  globalThis.__calls=0;
  globalThis.__g=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:(...a)=>{__calls++;return {addColorStop(){}};},set:(o,k,v)=>{o[k]=v;return true;}});
  {const make=document.createElement;document.createElement=t=>Object.assign(make(t),{getContext:()=>__g});}
  globalThis.__play=seconds=>{for(let i=0,t=globalThis.__at||1;i<seconds*20&&S.phase==='combat';i++){t+=.05;globalThis.__at=t;Battle.step(.05);Fray.paint(__g,NightScene.lens(390,660),t,S.battle);}};
`;
function night(){
  const game=openGame();beginNight(game);
  game.run('S.wave=8;S.wall=S.maxWall=100000;Battle.start();for(const u of S.units)if(u.slot<9)u.rxBuff={name:"쌍화탕",left:900,total:900,batch:null}');
  game.run(CANVAS);return game;
}

test('전장 둘레를 그려도 전투 결과와 저장 내용은 그대로다',()=>{
  const drawn=night(),plain=night();plain.run('Fray.paint=()=>{};Fray.fall=()=>{}');
  for(const g of [drawn,plain])g.run('__play(9)');
  assert.ok(drawn.run('__calls')>500);
  // The farm keeps a wall-clock time; everything else must match to the last digit.
  const state=g=>g.run('JSON.stringify(S)').replace(/"lastFarmAt":\d+/,'');
  assert.ok(state(drawn)===state(plain),'the painted night and the unpainted one end alike');
});

test('지평선의 무리는 남은 적을 따라 줄고, 쌓이는 것은 모두 상한 안이다',()=>{
  const game=night();game.run('__play(3)');
  const early=game.read('Fray.state()');
  assert.ok(early.crowd>8,JSON.stringify(early));
  game.run('for(let i=0;i<300;i++)Fray.fall({x:400,y:240})');
  let most={};
  for(let i=0;i<20;i++){game.run('__play(.5)');for(const [k,v] of Object.entries(game.read('Fray.state()')))most[k]=Math.max(most[k]||0,v);}
  assert.ok(most.scars<=34&&most.puffs<=14&&most.fires<=7&&most.arrows<=17&&most.heat<=1,JSON.stringify(most));
  game.run('S.battle.spawned=S.battle.total;S.battle.enemies=[];for(let i=0;i<80;i++){__at+=.05;Fray.paint(__g,NightScene.lens(390,660),__at,S.battle);}');
  assert.ok(game.run('Fray.state().crowd')<.1);
  game.run('Battle.start();__play(.1)');
  assert.equal(game.run('Fray.state().scars'),0,'a new night starts on clean ground');
});

test('절전 화면은 전장 둘레를 그리지 않는다',()=>{
  const game=night();game.run("S.meta.graphics='economy';__calls=0;__play(2)");
  assert.equal(game.run('__calls'),0);assert.equal(game.run('Fray.state().scars'),0);
});

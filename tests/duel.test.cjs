'use strict';
// 우두머리전(src/duel.js, src/duel-scene.js): 세 고비, 끊을 수 있는 큰 공격, 빈틈. 연출은 결과와 저장에 손대지 않는다.
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginNight}=require('./support.cjs');

const DAYS={summon:10,charge:20,plague:30,iceking:40,ooze:50};
function meet(day=10){
  const game=openGame();beginNight(game);
  game.run('S.wave='+day+';S.wall=S.maxWall=100000;Battle.start();globalThis.boss=S.battle.enemies.find(e=>e.boss);globalThis.saw=[]');
  // Follows the fight without a hand in it: every blow with its answer, every turn.
  game.run("{const was=DuelScene.show;DuelScene.show=(what,e,o)=>{saw.push([what,e.move,e.phase]);return was(what,e,o);}}");
  return game;
}
// Nothing else in the field: the line holds its fire, lamps and rite rest.
const HUSH="Captain.night=()=>{};S.battle.riteAt=1e9;for(const u of S.units){u._cd=1e9;u.hp=u.maxHp=1e9;}S.battle.enemies=S.battle.enemies.filter(e=>e.boss);S.battle.spawned=S.battle.total;";
const wait=(game,until,most=60)=>{for(let i=0;i<most*20&&!game.run(until);i++)game.run('S.wall=S.maxWall;tick(.05)');assert.ok(game.run(until),until);};

for(const [key,day] of Object.entries(DAYS))test('아무리 센 군영도 고비를 건너뛰지 못한다: '+key,()=>{
  const game=meet(day);assert.equal(game.run('boss.key'),key);
  game.run("for(let i=0;i<4000&&boss.hp>0&&S.phase==='combat';i++){S.wall=S.maxWall;Battle.barrage(1e6);tick(.05);}");
  assert.ok(game.run('boss.hp<=0'),'it does fall');
  const saw=game.read('saw'),turns=saw.filter(s=>s[0]==='turn').map(s=>s[2]);
  assert.deepEqual(turns,[2,3]);
  for(const act of [1,2,3])assert.ok(saw.some(s=>s[0]==='wind'&&s[2]===act),'a great blow in stand '+act);
  assert.equal(saw.filter(s=>s[0]==='wind').at(-1)[1],'last');
  assert.ok(game.run('boss.age')>9,'lasted '+game.run('boss.age'));
});

test('채비는 보일 만큼 보인 뒤에만 끊기고, 끊기면 빈틈에 더 깊이 베인다',()=>{
  const game=meet();game.run(HUSH);
  const cut=()=>game.run('(()=>{const was=[boss.hp,boss.wear,boss.shield];boss.shield=0;boss.wear=0;const h=boss.hp;Battle.barrage(1);const lost=h-boss.hp;[boss.hp,boss.wear,boss.shield]=was;return lost;})()');
  wait(game,'boss.channel>0');const guarded=cut();assert.ok(guarded>0);
  game.run('boss.breakHits=boss.need;tick(.05)');
  assert.ok(game.run('boss.channel>0'),'it is still seen to rear up');
  wait(game,'!boss.channel',3);
  assert.deepEqual(game.read('saw.map(s=>s[0])'),['wind','broken']);
  assert.ok(game.run('Duel.open(boss)'));assert.equal(game.run('Battle.status().label'),'빈틈!');
  assert.ok(cut()>guarded*1.4,cut()+' > '+guarded);
  wait(game,'!Duel.open(boss)',5);assert.ok(cut()<guarded*1.1);
});

test('빈틈에 고비를 넘기면 숨을 고른 뒤에는 다시 버티고 선다',()=>{
  const game=meet();game.run(HUSH);
  wait(game,'boss.channel>0');game.run('boss.breakHits=boss.need');wait(game,'Duel.open(boss)',3);
  game.run('boss.wear=0;Battle.barrage(1e6)');wait(game,'Duel.turning(boss)',2);
  wait(game,'!Duel.turning(boss)',3);assert.equal(game.run('boss.phase'),2);
  assert.equal(game.run('Duel.open(boss)'),false);
});

test('끊지 못한 내려찍기는 예고한 줄만 때리고 성문은 그대로다',()=>{
  const game=meet();game.run(HUSH);
  wait(game,'boss.channel>0');assert.equal(game.run('boss.move'),'slam');
  // One soldier on every row, all within reach.
  game.run('S.units.forEach(u=>u.slot=-1);while(S.units.length<3)S.units.push({...S.units[0],uid:9000+S.units.length});S.units.slice(0,3).forEach((u,i)=>{u.slot=i*3+1;u.hp=1e9;});globalThis.aim=boss.aim;S.wall=S.maxWall');
  // Small foes that wander in behind the boss are sent away: only the blow itself may land.
  wait(game,'(S.battle.enemies=S.battle.enemies.filter(e=>e.boss),!boss.channel)',4);
  const hurt=game.read('S.units.slice(0,3).map(u=>1e9-u.hp>1)');
  assert.deepEqual(hurt,[0,1,2].map(n=>n===game.run('aim')));
  assert.equal(game.run('S.wall'),game.run('S.maxWall'));
});

test('숨을 고르는 동안에는 다치지 않고, 약한 군영 앞에서도 제풀에 다음 고비로 넘어간다',()=>{
  const game=meet();game.run(HUSH);
  wait(game,'boss.phase===2',30);
  assert.ok(game.run('Duel.turning(boss)'));
  assert.ok(game.run('boss.hp<=boss.maxHp*Duel.rule.marks[0]+1e-6'),'it leaves strength behind');
  const before=game.run('boss.hp');game.run('Battle.barrage(1e6)');assert.equal(game.run('boss.hp'),before);
  wait(game,'boss.phase===3',30);
  assert.ok(game.run('boss.age')<60);
});

test('우두머리전 도중에 저장하고 다시 열어도, 예전 판의 저장을 열어도 싸움이 이어진다',()=>{
  const game=meet();wait(game,'boss.channel>0');
  assert.ok(game.run('saveGame()'));
  const again=openGame({storage:game.storage});
  again.run('globalThis.boss=S.battle.enemies.find(e=>e.boss)');
  assert.equal(again.run('boss.move'),game.run('boss.move'));assert.ok(again.run('boss.channel>0'));
  // An earlier build kept none of the new fields and could be in the middle of its curse.
  const save=[...game.storage.entries()].find(([,v])=>v.includes('"actAt"'));
  const old=JSON.parse(save[1]),e=old.battle.enemies.find(e=>e.boss);
  for(const k of ['actAt','shown','finale','move','windup','need','aim','blows','settleAt','openUntil','turnUntil','wear'])delete e[k];
  e.channel=2.2;e.phase=2;e.hp=e.maxHp*.2;
  const store=new Map(game.storage);store.set(save[0],JSON.stringify(old));
  const late=openGame({storage:store});
  late.run('userPaused=S.userPaused=false;globalThis.boss=S.battle.enemies.find(e=>e.boss)');
  assert.equal(late.run('boss.windup'),undefined);
  late.run(CANVAS+'paint(1)');
  late.run("for(let i=0;i<4000&&boss.hp>0&&S.phase==='combat';i++){S.wall=S.maxWall;Battle.barrage(1e6);tick(.05)}");
  assert.ok(late.run('boss.hp<=0'));
});

const CANVAS=`
  globalThis.__calls=0;
  globalThis.__g=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:(...a)=>{__calls++;for(const n of a)if(typeof n==='number'&&!Number.isFinite(n))throw Error(String(k)+' got '+a);return {addColorStop(){}};},set:(o,k,v)=>{o[k]=v;return true;}});
  {const make=document.createElement;document.createElement=t=>Object.assign(make(t),{getContext:()=>__g});}
  globalThis.paint=t=>{const l=NightScene.lens(390,660);CombatFX.step(t);DuelScene.ground(__g,l,S.battle,NightScene.view(l),t);for(const e of S.battle.enemies)if(e.boss)DuelScene.pose(e);DuelScene.over(__g,l,S.battle,t);};
`;
test('연출을 그려도 전투 결과와 저장 내용은 그대로이고, 쌓이는 것은 상한 안이다',()=>{
  for(const day of Object.values(DAYS)){
    const drawn=meet(day),plain=meet(day);drawn.run(CANVAS+'globalThis.most=0');plain.run("DuelScene.show=()=>{}");
    const play=draw=>`for(let i=0;i<700&&S.phase==='combat';i++){S.wall=S.maxWall;if(i%4===0)Battle.barrage(3);tick(.05);${draw}}`;
    drawn.run(play('paint(1+i*.05);most=Math.max(most,DuelScene.state().acts,DuelScene.state().scars)'));plain.run(play(''));
    const state=g=>g.run('JSON.stringify(S)').replace(/"lastFarmAt":\d+/,'');
    assert.ok(state(drawn)===state(plain),'day '+day);
    assert.ok(drawn.run('__calls')>300);assert.ok(drawn.run('most')<=26);
  }
});

test('간부귀와 여느 적은 새 규칙을 받지 않고, 맷집을 바꿔도 군영의 확률은 그대로다',()=>{
  const game=openGame();beginNight(game);
  assert.ok(game.read('S.battle.enemies').every(e=>e.boss||e.actAt===undefined&&e.move===undefined));
  game.run('S.wave=10');const was=game.run('Battle.forecast().hp');
  game.run('Battle.tune.bossHp*=2');assert.ok(Math.abs(game.run('Battle.forecast().hp')-was)<1e-6);
});

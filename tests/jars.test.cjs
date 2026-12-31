'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginNight}=require('./support.cjs');

const jars=(game,spare)=>game.run('S.day.jars={spare:'+spare+',used:0}');

test('약첩에 모자란 몫은 빼고 넘친 약재만 단지가 되며 약장 재고는 그대로 쌓인다',()=>{
  const game=openGame();
  game.run("S.day.stage='harvest'");
  const id=game.run('Object.keys(Dosing.fieldCost(Rx.materialCost(Rx.current())).cost)[0]');
  game.run(`S.inventory[${JSON.stringify(id)}]=0;S.harvestCarry={}`);
  const lack=game.run(`Jars.lack(${JSON.stringify(id)})`);
  assert.ok(lack>0);
  const got=game.run(`harvest(${JSON.stringify(id)},${lack+5})`);
  assert.equal(got,lack+5,'거둔 약재는 모두 약장으로 간다');
  assert.equal(game.run('S.day.jars.spare'),5);
  assert.equal(game.run('Jars.made()'),0);
  game.run(`harvest(${JSON.stringify(id)},2)`);
  assert.equal(game.run('Jars.made()'),1,'일곱 개가 넘치면 첫 단지');
  game.run("S.day.stage='camp'");
  game.run(`harvest(${JSON.stringify(id)},50)`);
  assert.equal(game.run('S.day.jars.spare'),7,'밭이 아닌 곳에서 얻은 약재는 세지 않는다');
});

test('이미 달여 둔 약첩이 있으면 그 몫의 약재는 남겨 두지 않고 단지로 간다',()=>{
  const game=openGame();
  game.run("S.day.stage='harvest'");
  const id=JSON.stringify(game.run('Object.keys(Dosing.fieldCost(Rx.materialCost(Rx.current())).cost)[0]'));
  game.run(`S.inventory[${id}]=0;S.harvestCarry={}`);
  const per=game.run(`Rx.materialCost(Rx.current())[${id}]`),full=game.run(`Jars.lack(${id})`);
  game.run('S.rx.stock[Rx.current()]=1');
  assert.equal(game.run(`Jars.lack(${id})`),full-per);
  game.run('S.rx.stock[Rx.current()]=9');
  assert.equal(game.run(`Jars.lack(${id})`),0);
  game.run(`harvest(${id},7)`);
  assert.equal(game.run('Jars.made()'),1);
});

test('단지는 갈수록 더 많은 약재가 들고 하루 일곱 개를 넘지 않는다',()=>{
  const game=openGame(),made=n=>{jars(game,n);return game.run('Jars.made()');};
  assert.deepEqual([0,6,7,20,21,41,42,196,9999].map(made),[0,0,1,1,2,2,3,7,7]);
  assert.equal(game.run('Jars.progress().full'),true);
});

test('던진 단지는 떨어진 자리의 졸개를 쓰러뜨리고 다른 길의 적은 그대로 둔다',()=>{
  const game=openGame();
  beginNight(game);jars(game,21);
  game.run("S.units.forEach(u=>u._cd=99);S.battle.enemies=[];S.battle.shots=[];S.battle.plan.forEach(e=>e.at=999)");
  game.run(`for(const [x,y] of [[500,210],[530,220],[500,304]]){S.battle.enemies.push({...S.battle.plan&&Battle.foes[0],id:900+S.battle.enemies.length,x,y,hp:5,maxHp:5,armor:1,shield:0,speed:0,age:1,hit:0,cool:9,skillClock:9,tempo:0,stun:0,rxs:[],tiny:true,pack:true,horn:1})}`);
  assert.equal(game.run('Battle.crowd().n'),2);
  assert.equal(game.run('Jars.toss(510,214)'),true);
  assert.equal(game.run('Jars.toss(510,214)'),false,'잇따라 던지려면 잠깐 쉬어야 한다');
  assert.equal(game.run('Jars.left()'),1);
  assert.equal(game.run('S.battle.enemies.length'),3,'날아가는 동안에는 아직 맞지 않는다');
  game.run('for(let i=0;i<12;i++)Battle.step(.05)');
  assert.deepEqual(game.read('S.battle.enemies.map(e=>e.y)'),[304]);
});

test('첫 누름은 단지를 들고 둘째 누름은 몰린 곳에 던지며 저장을 다시 열어도 개수가 남는다',()=>{
  const game=openGame();
  beginNight(game);jars(game,42);
  game.run('S.battle.enemies[0].x=500');
  assert.equal(game.run('Jars.press()'),true);
  assert.equal(game.run('Jars.holding()'),true);
  assert.equal(game.run('Jars.left()'),3);
  assert.equal(game.run('Jars.press()'),true);
  assert.equal(game.run('Jars.holding()'),false);
  assert.equal(game.run('Jars.left()'),2);
  game.run('initState(JSON.parse(JSON.stringify(S)))');
  assert.equal(game.run('Jars.left()'),2);
  game.run("for(let i=0;i<20&&S.phase==='combat';i++)tick(.05)");
  assert.equal(game.run('(S.battle.jars||[]).length'),0,'날던 단지는 이어서 떨어진다');
});

test('단지 기록이 없는 옛 저장도 밤을 끝까지 치르고 남은 단지는 아침에 병사를 돌본다',()=>{
  const game=openGame();
  beginNight(game);
  game.run('delete S.day.jars;S.battle.plan=S.battle.plan.map(({n,pack,dy,...e})=>e)');
  game.run("for(let i=0;i<4000&&S.phase==='combat';i++)tick(.05)");
  assert.notEqual(game.run('S.phase'),'combat');
  const day=openGame();
  beginNight(day);jars(day,21);
  day.run("const u=S.units.find(u=>u.slot<9);u.hp=Roster.stats(u).hp*.5;globalThis.__hp=u.hp");
  assert.equal(day.run('Jars.dawn()'),2);
  assert.ok(day.run("S.units.find(u=>u.slot<9).hp>__hp"));
  assert.equal(day.run('Jars.dawn()'),0,'한 번만 나눠 마신다');
});

test('자동 운용과 밤 맡기기는 적이 몰리면 스스로 던지고, 맡기기를 끈 밤에는 던지지 않는다',()=>{
  for(const [mode,used,delegate] of [['auto',true,true],['manual',true,true],['manual',false,false]]){
    const game=openGame();
    game.run('S.cleared=5;nextWave()');beginNight(game);jars(game,42);
    game.run(`S.mode='${mode}';S.meta.delegate=${delegate};S.wall=S.maxWall=1e6`);
    game.run("globalThis.__d=S.day;for(let i=0;i<300&&S.phase==='combat'&&S.day===__d;i++)tick(.05)");
    assert.equal(game.run('__d.jars.used>0&&__d.jars.used<=3&&!!(S.battle.jarHits||S.phase!=="combat")'),used,mode);
  }
});

test('졸개는 엽전을 찍어 내지 않는다',()=>{
  const game=openGame();
  beginNight(game);
  const before=game.run('S.gold');
  // 첫날 밤의 떼를 모두 잡아도 두 닢이다.
  const packs=game.run('S.battle.plan.filter(e=>e.pack).length');assert.ok(packs>=50,'떼 '+packs);
  game.run("for(let i=0;i<"+packs+";i++)onKill({pack:true,tiny:true})");
  assert.equal(game.run('S.gold')-before,2);
});

test('단지가 없던 저장과 값이 망가진 저장도 열리고, 남은 단지는 다시 열어도 이어진다',()=>{
  const game=openGame(),load=jar=>game.run(`{const old=JSON.parse(JSON.stringify(S));old.revision=14;delete old.day.jars;const j=${jar};if(j)old.day.jars=j;initState(old)}`);
  load('null');
  assert.deepEqual(game.read('S.day.jars'),{spare:0,used:0});
  load("{spare:'많이',used:-3}");
  assert.deepEqual(game.read('S.day.jars'),{spare:0,used:0});
  load('{spare:21,used:1}');
  assert.equal(game.run('Jars.left()'),1);
  assert.equal(game.run('S.revision'),16);
});

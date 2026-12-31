'use strict';
// 거둔 만큼 싸운다(src/core-loops.js), 늘어난 밤(src/battle.js), 우두머리의 필살기(src/duel.js, battle.js), 벼랑 끝.
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginNight,enterCamp}=require('./support.cjs');

const EMPTY='for(const k of Object.keys(S.inventory))S.inventory[k]=0;for(const k of Object.keys(S.rx.stock))S.rx.stock[k]=0;for(const u of S.units)u.rxBuff=null;';
const FULL="for(const [k,v] of Object.entries(Rx.materialCost(S.day.formula?.base||Rx.current())))S.inventory[k]=v*20;";

test('약첩이 모자란 만큼 온 진영이 느려지고 성문이 더 상하며, 다 채우면 아무 벌도 없다',()=>{
  const night=herbs=>{const g=openGame();enterCamp(g);g.run('S.wave=S.day.number=9;S.wall=S.maxWall;'+EMPTY+herbs);assert.ok(g.run('startWave()'));return g;};
  const full=night(FULL),none=night('');
  assert.equal(full.run('Dosing.lack()'),0);assert.deepEqual(full.read('Dosing.drag()'),{rate:1,gate:1,foes:1,spent:false});
  assert.equal(none.run('Dosing.lack()'),1);
  const d=none.read('Dosing.drag()');assert.ok(d.rate<=.7&&d.gate>=1.9&&d.foes>=1.2&&d.spent,JSON.stringify(d));
  const hurt=g=>g.run('(()=>{const w=S.wall;hurtWall(5);return w-S.wall;})()');
  assert.ok(Math.abs(hurt(none)/hurt(full)-d.gate)<.01);
  // 반만 모자라면 벌도 반이다.
  const half=none.read('Dosing.drag(.5)');assert.ok(Math.abs((1-half.rate)*2-(1-d.rate))<1e-9&&half.spent);
  assert.ok(none.run("setDifficulty.length>=0&&(S.difficulty='story',Dosing.drag(1).rate)")>d.rate,'입문은 덜 아프다');
});

test('첫 이틀은 고을이 모자란 약재를 대 주고, 셋째 날부터는 승산이 거둔 약첩을 따라 오른다',()=>{
  const g=openGame();enterCamp(g);g.run(EMPTY+'S.gold=0');
  assert.equal(g.run('Dosing.lack()'),0,'배우는 날');assert.ok(g.run('startWave()'));assert.equal(g.run('S.battle.doses.hungry'),0);
  const c=openGame();enterCamp(c);c.run('S.wave=S.day.number=3;'+EMPTY);
  const line=c.run('S.units.filter(u=>u.slot>=0&&u.slot<9&&u.hp>0).length'),odds=[];
  for(let n=0;n<=line;n++)odds.push(c.run('Captain.odds(Captain.might('+n+'))'));
  for(let n=1;n<=line;n++)assert.ok(odds[n]>odds[n-1],n+'명분 '+odds);
});

test('약재상의 하루 몫은 산 약을 달이거나 먹여도 다시 차지 않는다',()=>{
  const g=openGame();enterCamp(g);g.run('S.wave=S.day.number=6;S.gold=5000;'+EMPTY);
  const n=g.run('Dosing.plan().want'),share=Math.ceil(n/3);assert.ok(n>share);
  assert.equal(g.run('Dosing.buy()'),share);assert.equal(g.run('Dosing.buy()'),0);
  // 달여서 약재 칸을 비워도, 병사에게 먹여도 더 팔지 않는다.
  const name=g.run('Rx.current()');
  for(let i=0;i<share;i++)g.run(`Rx.instant(${JSON.stringify(name)})`);
  assert.equal(g.run(`S.rx.stock[${JSON.stringify(name)}]`),share);
  assert.equal(g.run('Dosing.buy()'),0);
  g.run(`Rx.give(${JSON.stringify(name)},S.units.find(u=>u.slot<9),false)`);
  assert.equal(g.run('Dosing.buy()'),0);assert.equal(g.run('Dosing.plan().have'),share-1);
});

test('밤은 첫날부터 네 경, 셋째 날부터 다섯 경이고 마지막 경이 가장 크다',()=>{
  const plan=day=>{const g=openGame();g.run('S.cleared='+(day-1)+';nextWave()');beginNight(g);return g.read('S.battle.plan.map(e=>[e.group,e.at,!!e.pack])');};
  for(const [day,n] of [[1,4],[2,4],[3,5],[9,5],[11,5],[10,3]]){
    const p=plan(day),size=Array.from({length:n},(_,i)=>p.filter(e=>e[0]===i).length);
    assert.equal(new Set(p.map(e=>e[0])).size,n,day+'일째');
    if(day>2&&day!==10)assert.equal(Math.max(...size),size.at(-1),day+'일째 '+size);
  }
  assert.ok(Math.max(...plan(1).map(e=>e[1]))>17,'첫날 밤도 길다');
});

test('첫날부터 경마다 두 번째 떼가 다른 길로 뒤따라 몰려오고, 한 밤의 엽전은 떼가 늘어도 그대로다',()=>{
  const g=openGame();beginNight(g);
  const plan=g.read('S.battle.plan.map(e=>({group:e.group,at:e.at,lane:e.lane,pack:!!e.pack,first:!!e.first}))');
  for(let i=0;i<4;i++){
    const watch=plan.filter(e=>e.group===i),head=watch.find(e=>e.first),late=watch.filter(e=>e.pack&&e.at>head.at+1.6);
    assert.ok(watch.filter(e=>e.pack).length>=12,i+'번째 경 '+watch.length);
    assert.ok(late.length>=7,'뒤따르는 떼 '+late.length);assert.ok(late.some(e=>e.lane!==head.lane),'다른 길');
  }
  assert.ok(plan.length>=50,'첫날 '+plan.length);
  // 우두머리 밤에는 큰 떼가 우두머리를 가리므로 뒤따르는 떼가 옅다.
  const pay=day=>{const c=openGame();c.run('S.cleared='+(day-1)+';nextWave()');beginNight(c);return c.read('({packs:S.battle.plan.filter(e=>e.pack).length,per:Battle.packPay()})');};
  const boss=pay(10);assert.ok(boss.packs<=3*16+2,JSON.stringify(boss));
  for(const day of [1,3,9,12]){const p=pay(day),coins=p.packs/p.per;assert.ok(coins>=2&&coins<=5,day+'일째 '+JSON.stringify(p));}
});

const HUSH="Captain.night=()=>{};S.battle.riteAt=1e9;for(const u of S.units){u._cd=1e9;u.hp=u.maxHp=1e9;}S.battle.enemies=S.battle.enemies.filter(e=>e.boss);S.battle.spawned=S.battle.total;";
function art(day){
  const g=openGame();beginNight(g);
  g.run('S.wave='+day+';S.wall=S.maxWall=100000;Battle.start();globalThis.boss=S.battle.enemies.find(e=>e.boss);'+HUSH);
  for(let i=0;i<4000&&g.run("boss.move!=='art'");i++)g.run("S.wall=S.maxWall;if(boss.hp>boss.maxHp*.5)boss.hp-=boss.maxHp*.004;tick(.05)");
  assert.equal(g.run('boss.move'),'art','day '+day);return g;
}
const DAYS={summon:10,charge:20,plague:30,iceking:40,ooze:50};
for(const [key,day] of Object.entries(DAYS))test('우두머리의 필살기는 진영을 묶거나 약을 썩히고, 등불로 끊으면 아무 일도 없다: '+key,()=>{
  const felt="({bound:S.units.filter(u=>u._bound>0).length,rot:(S.battle.spoilUntil||0)>S.battle.elapsed,foes:S.battle.enemies.length,pools:S.battle.fields.length,wall:S.wall})";
  const land=art(day);assert.equal(land.run('boss.key'),key);
  const was=land.read(felt);land.run("S.wall=1e5;for(let i=0;i<140&&boss.move==='art'&&boss.channel>0;i++)tick(.05)");const is=land.read(felt);
  assert.ok(is.bound>was.bound||is.rot||is.pools>was.pools||is.foes>was.foes,JSON.stringify([was,is]));
  const cut=art(day),need=cut.run('boss.need');
  cut.run("for(let i=0;i<30;i++)tick(.05);for(let i=0;i<"+need+";i++){S.battle.charms=6;Battle.shine(boss);}tick(.05)");
  assert.equal(cut.run('boss.channel'),0);
  const calm=cut.read(felt);assert.equal(calm.bound,0);assert.equal(calm.rot,false);assert.ok(cut.run('boss.openUntil>boss.age'),'빈틈');
});

test('우두머리는 뒤로 갈수록 필살기를 끊기 어렵고 맷집이 는다',()=>{
  const need=day=>{const g=art(day);return g.read('({need:boss.need,rank:boss.rank,hp:boss.maxHp})');};
  const a=need(10),b=need(20),c=need(30);
  assert.ok(a.need<b.need&&b.need<c.need,JSON.stringify([a,b,c]));assert.ok(a.hp<b.hp&&b.hp<c.hp);assert.deepEqual([a.rank,b.rank,c.rank],[1,2,3]);
});

test('벼랑 끝의 힘은 성문이 셋에 하나도 남지 않을 때 하룻밤에 한 번만 온다',()=>{
  const g=openGame();beginNight(g);g.run('S.wall=S.maxWall;S.volleyBoost=0');
  g.run('hurtWall(S.maxWall*.1)');assert.equal(g.run('S.volleyBoost'),0);
  g.run('S.wall=S.maxWall*.31;hurtWall(S.maxWall*.04)');assert.ok(g.run('S.volleyBoost')>=7);
  g.run('S.volleyBoost=0;hurtWall(1)');assert.equal(g.run('S.volleyBoost'),0,'두 번은 없다');
});

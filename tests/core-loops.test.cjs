'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginHarvest,enterCamp}=require('./support.cjs');

test('밭에서 손으로 맞추면 엽전이 들어오고 자동 교환은 절반만 받는다',()=>{
  const game=openGame();beginHarvest(game);game.run('tick(1);tick(1);tick(1)');
  const before=game.run('S.gold');
  // The hand takes the same good matches the helper would, so only the pay differs.
  for(let i=0;i<42;i++){game.run('{const m=Puzzle.engine.rankMoves(S.puzzle,{},1,Joy.fever())[0];Puzzle.exchange(m.a,m.b);}');game.elapse(6000);}
  const hand=game.run('S.gold')-before;
  assert.ok(hand>=6,'손 교환 42번 엽전 '+hand);
  // 삼연쇄 덤은 밭 엽전 장부 밖에서 하루 세 번까지만 붙는다.
  const chains=game.run('S.day.harvest.chains||0');assert.ok(chains<=3);
  assert.equal(game.run('S.day.purse.in.field')+3*chains,hand);
  const auto=openGame();beginHarvest(auto);auto.run('tick(1);tick(1);tick(1)');
  const b2=auto.run('S.gold');for(let i=0;i<42;i++){auto.run('Puzzle.auto()');auto.elapse(6000);}
  assert.ok(auto.run('S.gold')-b2<hand,'자동 교환은 덜 번다');
});

test('밤이 오면 자동으로 달여 먹이고, 못 먹은 병사는 크게 약해진다',()=>{
  const game=openGame();enterCamp(game);
  game.run("for(const k of Object.keys(Rx.materialCost('쌍화탕')))S.inventory[k]=1");
  assert.ok(game.run('startWave()'));
  // Day one: the town tops up the missing herbs, so the whole line is dosed.
  const doses=game.read('S.battle.doses');assert.deepEqual([doses.fed,doses.hungry],[3,0]);
  game.run('S.units.find(u=>u.slot<9).rxBuff=null');
  const [hungry,fed]=game.read("(()=>{const h=S.units.find(u=>u.slot<9&&Dosing.state(u)==='hungry');const a=Battle.profile(h).damageFactor;h.rxBuff={name:'쌍화탕',left:900,total:900,batch:null};return [a,Battle.profile(h).damageFactor/Battle.profile(h).ex.damage]})()");
  assert.ok(fed/hungry>2,'복용 '+fed+' / 미복용 '+hungry);
  // The night dose ends with the night.
  game.run("for(let i=0;i<4000&&S.phase==='combat';i++)tick(.05)");
  assert.equal(game.run('S.units.filter(u=>u.rxBuff).length'),0);
});

test('특수약재는 날이 갈수록 늘고 밭에는 나지 않으며 엽전으로 산다',()=>{
  const game=openGame();
  assert.equal(game.run('Dosing.specialCount(1)'),0);
  assert.equal(game.run('Dosing.specialCount(7)'),0,'첫 이레는 특수약재 없음');
  assert.ok(game.run('Dosing.specialCount(8)')>=1&&game.run('Dosing.specialCount(14)')>game.run('Dosing.specialCount(8)'));
  game.run('S.wave=11;Daybook.reset()');
  beginHarvest(game);
  const sp=game.read('Dosing.specials()');
  assert.ok(sp.length>=2);
  assert.ok(sp.every(id=>!game.read('S.day.harvest.pool').includes(id)),'밭에 특수약재가 없다');
  game.run('tick(1);tick(1);tick(1);Weather.tick(200)');
  assert.equal(game.run('S.day.stage'),'camp');
  game.run("for(const k of Object.keys(Rx.materialCost('쌍화탕')))S.inventory[k]=0;S.gold=500");
  const plan=game.read('Dosing.plan()');
  assert.ok(plan.list.some(r=>r.special));
  const bought=game.run('Dosing.buy()');
  // 약재상은 하룻밤에 병사 셋 가운데 한 명 몫까지만 대 준다. 나머지는 밭에서 거두어야 한다.
  assert.equal(plan.reach,Math.min(plan.brew,Math.ceil(game.run('S.units.filter(u=>u.slot>=0&&u.slot<9&&u.hp>0).length')/3)));assert.ok(plan.short>0);
  assert.equal(bought,plan.reach);
  assert.equal(game.run('Dosing.ready()'),plan.reach);
  assert.ok(game.run('S.gold')<500&&game.run('S.day.purse.out.herbs')>0);
  game.run('S.gold=0');
  assert.equal(game.run('Purse.repair()'),false,'엽전이 없으면 수리도 없다');
});

test('배움첩 문제는 처음 맞힐 때만 하루 일곱 문제까지 엽전을 준다',()=>{
  const game=openGame();
  const g0=game.run('S.gold');
  assert.equal(game.run("Purse.quiz('a',true)"),3);
  assert.equal(game.run("Purse.quiz('a',true)"),0);
  assert.equal(game.run("Purse.quiz('b',false)"),0);
  for(const id of 'cdefghi')game.run("Purse.quiz('"+id+"',true)");
  assert.equal(game.run('S.gold')-g0,21);
});

test('주술귀를 누르면 등불이 비치고 세 번을 쓰면 잠시 기다려야 한다',()=>{
  const game=openGame();enterCamp(game);game.run('startWave();tick(.05)');
  const canvas="{getBoundingClientRect:()=>({left:0,top:0,width:900,height:350})}";
  const target=game.read("(()=>{const v=Battle.view(900,350),e=S.battle.enemies[0];return {x:(e.x-v.x)*v.sx,y:(e.y-24-v.y)*v.sy,hp:e.hp,id:e.id}})()");
  const ev='{clientX:'+target.x+',clientY:'+target.y+'}';
  assert.equal(game.run('Battle.strike('+canvas+','+ev+')'),true);
  assert.ok(game.run('S.battle.enemies.find(e=>e.id==='+target.id+')?.hp??0')<target.hp);
  // Three prayers can fell an early foe, so keep this one standing to reach the empty hand.
  game.run('{const e=S.battle.enemies.find(e=>e.id==='+target.id+');e.hp=e.maxHp=9999}');
  game.run('Battle.strike('+canvas+','+ev+');Battle.strike('+canvas+','+ev+')');
  assert.equal(game.run('Battle.strike('+canvas+','+ev+')'),'empty');
  game.run('tick(1.5)');
  assert.ok(game.run('Battle.charms().n')>=1);
});

test('첫 이레는 약재를 사지 않아도 모자란 약재를 고을이 채워 전원 복용하고, 약재 거래는 일곱째 날 열린다',()=>{
  const game=openGame();enterCamp(game);
  assert.equal(game.run("Unlocks.open('market')"),false);
  game.run("for(const k of Object.keys(Rx.materialCost('쌍화탕')))S.inventory[k]=0;S.gold=0");
  assert.equal(game.run('Dosing.buy()'),0);
  assert.ok(game.run('startWave()'));
  const d=game.read('S.battle.doses');assert.equal(d.hungry,0);
  game.run('S.wave=7');assert.equal(game.run("Unlocks.open('market')"),true);
});

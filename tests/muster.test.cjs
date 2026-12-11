'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginHarvest,enterCamp,beginNight}=require('./support.cjs');

test('징집 확률은 운 점수마다 합이 1이고 운이 오를수록 정예·명장이 늘어난다',()=>{
  const game=openGame();
  const table=game.read('[0,1,2,3,4,5,6,7,8,9,10].map(L=>Muster.odds(L))');
  for(const o of table){
    assert.ok(Math.abs(o.legend+o.elite+o.merc+o.common-1)<1e-9);
    for(const v of Object.values(o))assert.ok(v>=0);
  }
  assert.deepEqual(table[0],{legend:0,elite:.06,merc:.12,common:.82});
  assert.equal(table[7].legend,0);
  assert.ok(Math.abs(table[10].legend-.03)<1e-9&&Math.abs(table[10].elite-.31)<1e-9);
  for(let L=1;L<=10;L++)assert.ok(table[L].elite>table[L-1].elite&&table[L].common<table[L-1].common);
});

test('밭 빙고는 일곱 칸을 모두 거둔 가로·세로·대각선만 센다',()=>{
  const game=openGame();
  assert.equal(game.run('Muster.LINES.length'),16);
  const row='1'.repeat(7)+'0'.repeat(42);
  assert.equal(game.run(`Muster.countLines(${JSON.stringify(row)})`),1);
  const diag=Array.from({length:49},(_,i)=>i%8===0?'1':'0').join('');
  assert.equal(game.run(`Muster.countLines(${JSON.stringify(diag)})`),1);
  assert.equal(game.run(`Muster.countLines(${JSON.stringify('1'.repeat(49))})`),16);
  assert.equal(game.run(`Muster.countLines(${JSON.stringify('1'.repeat(6)+'0'.repeat(43))})`),0);
});

test('수확 교환으로 거둔 칸에 도장이 찍히고 해질녘에 두 명이 저절로 징집된다',()=>{
  const game=openGame();
  beginHarvest(game);
  game.run('tick(1);tick(1);tick(1)');
  const move=game.read('Puzzle.engine.moves(S.puzzle)[0]');
  assert.ok(game.run(`Puzzle.exchange(${move.a},${move.b})`));
  const stamps=game.run('S.day.harvest.stamps');
  assert.equal(stamps.length,49);
  assert.ok(stamps.split('').filter(c=>c==='1').length>=3,'거둔 칸 도장');
  const before=game.run('S.units.length');
  game.run('Weather.tick(200)');
  assert.equal(game.run('S.day.stage'),'camp');
  const m=game.read('S.day.muster');
  assert.equal(m.draws.length,2);
  assert.ok(m.score>=0&&m.score<=10);
  assert.equal(m.score,(m.yut??2)+m.field);
  // 같은 날 다시 들어와도 한 번만 뽑는다.
  game.run('Muster.muster()');
  assert.equal(game.read('S.day.muster.draws').length,2);
  const after=game.run('S.units.length');
  const refunded=m.draws.filter(d=>d.refund).length;
  assert.ok(after>=before+2-refunded-2*m.merged,'징집 인원');
  // 자동 진형: 출전 한도까지 채우고, 근접병은 앞줄에 선다.
  const field=game.read('S.units.filter(u=>u.slot<9).map(u=>({type:u.type,slot:u.slot}))');
  assert.equal(field.length,Math.min(game.run('Roster.cap()'),game.run('S.units.length')));
  for(const u of field)if(['guard','swordsman'].includes(u.type))assert.equal(u.slot%3,2,'근접병 앞줄');
  assert.match(game.run('Muster.campCard()'),/저녁 징집/);
});

test('한 번 더 징집은 엽전을 내고 쓸수록 값이 오르며 하루 네 번까지다',()=>{
  const game=openGame();enterCamp(game);
  game.run('S.gold=500');
  const first=game.run('Muster.extraCost()');
  assert.ok(game.run('Muster.extra()'));
  assert.equal(game.run('S.gold'),500-first);
  assert.ok(game.run('Muster.extraCost()')>first);
  // 대기석이 차면 멈추므로 자리를 비워 가며 네 번까지 확인한다.
  for(let i=0;i<5;i++){game.run('S.units=S.units.filter(u=>u.slot<9)');game.run('Muster.extra()');}
  assert.equal(game.run('S.day.muster.extra'),4);
  assert.equal(game.run('Muster.canExtra()'),false);
});

test('상인이 열리기 전에는 엽전 고용이 막히고 일곱째 날부터 열린다',()=>{
  const game=openGame();enterCamp(game);
  game.run('S.gold=500');
  const offer=game.run('S.recruitOffers[0]');
  assert.equal(game.run(`Roster.recruit(${JSON.stringify(offer)})`),false);
  assert.equal(game.run('Roster.draft("guard")'),false);
  assert.equal(game.run('Roster.hireMerc()'),false);
  assert.equal(game.run('S.gold'),500);
  game.run('S.wave=7');
  assert.equal(game.run('Unlocks.open("heroes")'),true);
  assert.equal(game.run(`Roster.recruit(${JSON.stringify(offer)})`),true);
});

test('밤에는 엽전으로 수호 방패와 긴급 징집을 부르고 쓸수록 값이 오른다',()=>{
  const game=openGame();beginNight(game);
  game.run('S.gold=300');
  const ward=game.run('Muster.wardCost()');
  assert.ok(game.run('Muster.ward()'));
  assert.equal(game.run('S.gold'),300-ward);
  assert.ok(game.run('Muster.wardCost()')>ward);
  game.run('S.units.filter(u=>u.slot<9).slice(1).forEach((u,i)=>u.slot=9+i)');
  const fieldBefore=game.run('S.units.filter(u=>u.slot<9).length');
  const rush=game.run('Muster.rushCost()'),gold=game.run('S.gold');
  const got=game.read('Muster.rush()');
  assert.ok(got&&got.tier);
  assert.equal(game.run('S.gold'),gold-rush+(got.refund||0));
  if(!got.refund)assert.equal(game.run('S.units.filter(u=>u.slot<9).length'),fieldBefore+1,'빈 출전 자리로 바로 참전');
  assert.ok(game.run('Muster.rushCost()')>rush);
  game.run('S.gold=0');
  assert.equal(game.run('Muster.ward()'),false);
});

'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginHarvest}=require('./support.cjs');
const {field:lived}=require('../scripts/field_time.cjs');

const field=(options={})=>{const game=openGame(options);beginHarvest(game);game.run('tick(1);tick(1);tick(1)');return game;};
// A board with no match and no power, written as rows of herb numbers.
const board=`globalThis.plain=()=>Array.from({length:49},(_,i)=>({h:Joy.growing()[(i%7*2+Math.floor(i/7))%5],s:''}))`;
const swap=(game,a,b,s,t)=>game.read(`(()=>{const b=plain();b[${a}].s='${s}';b[${b}].s='${t}';
  const r=Puzzle.engine.settleMove(b,${a},${b},{keys:Joy.growing(),random:rng});return {merged:r.merged,armed:r.armed,first:r.steps[0].removed.length,fx:r.steps[0].fx.map(f=>f.k)};})()`);

test('수확 시간은 난이도마다 전보다 30%쯤 짧고 첫날에는 7초를 더 준다',()=>{
  for(const [difficulty,old] of [['story',77],['standard',63],['hard',53]]){
    const game=openGame();game.run(`setDifficulty('${difficulty}')`);beginHarvest(game);
    const base=game.run('S.day.harvest.base');
    assert.equal(base,game.run(`Weather.SUN.${difficulty}`)+7);assert.ok(Math.abs((base-7)/old-.7)<.03,difficulty+' '+base);
  }
});

test('빛나는 약재 둘을 맞바꾸면 짝마다 다른 모양으로 합쳐진다',()=>{
  const game=field();game.run(board);
  // 24는 판 한가운데, 25는 그 오른쪽이다.
  const line=swap(game,24,25,'row','col');assert.equal(line.merged,'cross');assert.equal(line.first,13);
  const wide=swap(game,24,25,'row','burst');assert.equal(wide.merged,'sweep');assert.ok(wide.first>=33);
  const blast=swap(game,24,25,'burst','burst');assert.equal(blast.merged,'blast');assert.equal(blast.first,25);
  const spread=swap(game,24,25,'wild','row');assert.equal(spread.merged,'spread');assert.ok(spread.armed.length>=7);assert.ok(spread.first>line.first);
  assert.equal(swap(game,24,25,'burst','wild').merged,'shower');
  assert.equal(swap(game,24,25,'wild','wild').first,49);
});

test('힘 하나와 보통 약재를 맞바꾸면 합치기가 아니다',()=>{
  const game=field();game.run(board);
  const one=swap(game,24,25,'row','');assert.equal(one.merged,undefined);assert.equal(one.first,7);
});

test('한 번에 다섯 약재가 자라고, 하나가 다 차면 기다리던 약재가 돋는다',()=>{
  const game=field();
  assert.equal(game.run('S.day.harvest.pool.length'),7);
  assert.equal(game.run('new Set(S.puzzle.map(p=>p.h)).size'),5);
  game.run(`for(const h of Joy.growing())S.inventory[h]=999;S.day.harvest.moves=5`);
  const next=game.run('Joy.sprout()');assert.ok(next);
  assert.ok(game.run(`Joy.growing().includes('${next}')`));assert.equal(game.run('Joy.growing().length'),5);
  // 방금 돋았으니 다섯 수가 지나야 다음 약재 차례다.
  assert.equal(game.run('Joy.sprout()'),'');
});

test('신명이 가득 차면 해가 7초 멈추고, 그동안 손으로 맞춘 자리가 터진다',()=>{
  const game=field();
  game.run(`S.day.harvest.joy=Joy.need(S.day.harvest)-1`);
  game.run(`{const m=Puzzle.engine.moves(S.puzzle)[0];Puzzle.exchange(m.a,m.b);}`);game.elapse(6000);
  assert.ok(game.run('Joy.fever()'));assert.equal(game.run('S.day.harvest.joys'),1);
  const work=game.run('S.day.harvest.work');
  game.run('Weather.tick(6)');assert.equal(game.run('S.day.harvest.work'),work);
  const popped=game.read(`(()=>{const r=Puzzle.engine.rankMoves(S.puzzle,{},1,false).find(m=>m.value===3);
    const go=fever=>Puzzle.engine.settleMove(S.puzzle,r.a,r.b,{keys:Joy.growing(),random:rng,fever}).steps[0].removed.length;return [go(false),go(true)];})()`);
  assert.ok(popped[1]>popped[0],popped.join(' < '));
  // 남은 1초가 지나면 나머지 2초만큼 해가 다시 움직인다.
  game.run('Weather.tick(3)');assert.ok(!game.run('Joy.fever()'));
  assert.ok(Math.abs(work-game.run('S.day.harvest.work')-2*game.run("Weather.dayspec().rate"))<1e-6);
  assert.ok(game.run('Joy.need(S.day.harvest)')>137);
});

// The VM has no canvas, so the painted board is stood in for by calls that draw nothing.
const paintedField=()=>{
  const game=field();
  game.run(`FieldBoard.on=()=>true;for(const k of ['swap','arm','clear','drop','settle','sync','word','bingo','touch','sow'])FieldBoard[k]=()=>{};`);
  game.run(board);return game;
};
// Lets the day run in steps of a twentieth of a second and tells when the board came to rest and when the sun moved again.
const watch=(game,ms=6000)=>{
  let rest=-1,moved=-1;const work=game.run('S.day.harvest.work');
  for(let t=0;t<ms&&moved<0;t+=50){
    game.elapse(50);game.run('Weather.tick(.05)');
    if(rest<0&&!game.run('Puzzle.busy()'))rest=t+50;
    if(game.run('S.day.harvest.work')<work)moved=t+50;
  }
  return {rest,moved};
};
const play=(game,a,b,s,t)=>game.run(`{S.puzzle=plain();S.puzzle[${a}].s='${s}';S.puzzle[${b}].s='${t}';S.day.harvest.joy=0;Puzzle.render();Puzzle.exchange(${a},${b});}`);

test('큰 효과가 터지는 동안 해가 멈추고, 연출이 끝난 뒤에 다시 흐른다',()=>{
  const game=paintedField();play(game,24,25,'row','col');
  assert.ok(game.run('Puzzle.still()'));
  const {rest,moved}=watch(game);
  assert.ok(rest>0&&moved>rest,`판이 멎은 때 ${rest}, 해가 다시 간 때 ${moved}`);assert.ok(!game.run('Puzzle.still()'));
});

test('신명을 여는 연출이 끝나야 7초를 세기 시작하고, 신명 동안의 멈춤은 7초까지다',()=>{
  const game=paintedField();
  game.run('{S.puzzle=plain();S.puzzle[24].s="row";S.puzzle[25].s="col";S.day.harvest.joy=Joy.need(S.day.harvest)-1;Puzzle.render();Puzzle.exchange(24,25);}');
  assert.equal(game.run('S.day.harvest.fever'),7);
  while(game.run('Puzzle.busy()')){game.elapse(50);game.run('Weather.tick(.05)');assert.equal(game.run('S.day.harvest.fever'),7);}
  game.run('Weather.tick(1);Weather.tick(1)');assert.ok(game.run('S.day.harvest.fever')<7);
  // 한 수가 끝없이 이어진다고 쳐도 신명은 언젠가 끝난다.
  play(game,24,25,'burst','burst');const left=game.run('S.day.harvest.fever');
  game.run('Weather.tick(6.5)');assert.equal(game.run('S.day.harvest.fever'),left);
  game.run('Weather.tick(20)');assert.ok(!game.run('Joy.fever()'));
});

test('작은 짝 하나는 해를 멈추지 않고, 해넘이 잔치는 다 보인 뒤에 야영으로 넘어간다',()=>{
  const game=paintedField();
  assert.equal(game.run('Puzzle.still()'),false);
  const work=game.run('S.day.harvest.work');game.run('Weather.tick(1)');assert.ok(game.run('S.day.harvest.work')<work);
  play(game,24,25,'row','');watch(game);
  assert.ok(game.run('Weather.finish()'));game.run('Weather.tick(.05)');
  assert.equal(game.run('S.day.harvest.closed'),true);
  let rest=-1,t=0;for(;t<30000&&game.run("S.day.stage==='harvest'");t+=50){game.elapse(50);game.run('Weather.tick(.05)');if(rest<0&&!game.run('Puzzle.busy()'))rest=t;}
  assert.equal(game.run('S.day.stage'),'camp');assert.ok(rest>0&&t-rest>=400,`${rest} ${t}`);
});

test('새참은 하루 세 번까지 오고 거두면 해가 3초 더 머문다',()=>{
  const game=field();
  assert.ok(!game.run('Joy.mealDue()'));
  game.run('S.day.harvest.work=S.day.harvest.base*.7');assert.ok(game.run('Joy.mealDue()'));
  game.run('{const m=Puzzle.engine.moves(S.puzzle).find(m=>m.b===m.a+7)||Puzzle.engine.moves(S.puzzle)[0];Puzzle.exchange(m.a,m.b);}');game.elapse(6000);
  assert.equal(game.run('S.day.harvest.served'),1);
  const before=game.run('Weather.remaining()');assert.equal(game.run('Joy.eat(1)'),3);
  assert.ok(Math.abs(game.run('Weather.remaining()')-before-3)<1e-6);
  game.run('S.day.harvest.served=3;S.day.harvest.work=1');assert.ok(!game.run('Joy.mealDue()'));
});

test('해가 지면 남은 힘이 모두 터진 뒤 야영으로 넘어가고, 손대지 않은 밭은 조용히 끝난다',()=>{
  const game=field();
  game.run('{const m=Puzzle.engine.moves(S.puzzle)[0];Puzzle.exchange(m.a,m.b);}');game.elapse(6000);
  game.run("S.puzzle[3].s='burst';S.puzzle[40].s='row'");
  const stored=game.run('S.day.jars.spare+S.day.harvest.stored');
  assert.ok(game.run('Weather.finish()'));game.run('Weather.tick(.1)');
  assert.equal(game.run('S.day.stage'),'camp');assert.equal(game.run('S.day.harvest.closed'),true);
  assert.equal(game.run('S.puzzle.filter(p=>p.s).length'),0);
  assert.ok(game.run('S.day.jars.spare+S.day.harvest.stored')>=stored);
  const quiet=field();quiet.run('Weather.tick(500)');
  assert.equal(quiet.run('S.day.stage'),'camp');assert.ok(!quiet.run('S.day.harvest.closed'));assert.equal(quiet.run('S.day.harvest.stored'),0);
});

test('온 밭을 거두면 새 바퀴가 시작되고 앞 바퀴의 빙고 줄은 그대로 남는다',()=>{
  const game=field(),gold=game.run('S.gold');
  game.run('Muster.stamp(Array.from({length:48},(_,i)=>i))');const part=game.run('Muster.bingo()');
  game.run('Muster.stamp([48])');
  assert.equal(game.run('Muster.bingo()'),16);assert.ok(part<16);
  assert.equal(game.run('S.gold')-gold,3);assert.equal(game.run('Muster.stamped(0)'),false);
  assert.equal(game.run('Muster.fieldLuck(14)'),4);assert.equal(game.run('Muster.fieldLuck(500)'),5);
});

test('새 이랑을 열어도 모아 둔 힘과 새참은 판에 남는다',()=>{
  const game=field();
  game.run("S.puzzle[10].s='wild';S.puzzle[20].t='meal';for(const h of S.day.harvest.pool)S.inventory[h]=999");
  if(!game.run('Weather.canRotate()'))return;
  assert.ok(game.run('Weather.rotateField()'));
  assert.equal(game.run('S.puzzle[10].s'),'wild');assert.equal(game.run('S.puzzle[20].t'),'meal');
});

test('예전 저장의 밭도 그대로 이어진다',()=>{
  const game=field();
  game.run("for(const k of ['joy','joys','fever','served','merged','laps','grow','sown','sproutAt'])delete S.day.harvest[k];S.puzzle=null;Puzzle.render()");
  assert.equal(game.run('Joy.growing().length'),7);
  const pool=game.read('S.day.harvest.pool');game.run('delete S.day.harvest.pool');
  assert.equal(game.run('Joy.growing().length'),7);game.run(`S.day.harvest.pool=${JSON.stringify(pool)}`);
  game.run('{const m=Puzzle.engine.moves(S.puzzle)[0];Puzzle.exchange(m.a,m.b);}');game.elapse(6000);
  game.run('Weather.tick(500)');assert.equal(game.run('S.day.stage'),'camp');
  assert.ok(Number.isFinite(game.run('S.gold')));assert.ok(Number.isFinite(game.run('S.day.harvest.joy')));
});

test('하루 최고 수확은 기록으로 남고, 넘어선 날에만 신기록이다',()=>{
  const game=field();
  game.run('S.day.harvest.byHerb={당귀:21};Joy.record()');assert.equal(game.run('S.meta.fieldBest'),21);assert.equal(game.run('S.day.harvest.newBest'),false);
  game.run('delete S.day.harvest.haul;S.day.harvest.byHerb={당귀:33};Joy.record()');assert.equal(game.run('S.meta.fieldBest'),33);assert.equal(game.run('S.day.harvest.newBest'),true);
});

// The sun's seconds are only part of it: the waits for great effects count for the player too. It was about 180 seconds before 2026-12-30.
test('보통 빠르기로 두는 한 판은 연출까지 합쳐 두 분 남짓이다',()=>{
  const runs=[1,2,3,4,5,6].map(k=>lived({day:12,seed:18210321+k*7919,think:1.1,difficulty:'standard'}));
  const mean=runs.reduce((n,r)=>n+r.t,0)/runs.length;
  assert.ok(mean>100&&mean<145,mean.toFixed(1)+'초');
});

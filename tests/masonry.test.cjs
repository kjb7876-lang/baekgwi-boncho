'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {enterCamp,beginNight}=require('./support.cjs');

test('성돌은 네 가지이고 돌려도 칸 수가 같으며 떨어뜨리면 처음 닿는 곳에 걸린다',()=>{
  const game=openGame();
  const kinds=game.read('Object.keys(Masonry.KINDS)');
  assert.deepEqual(kinds,['block','long','beam','corner']);
  for(const k of kinds)for(let r=0;r<4;r++){
    const cells=game.read(`Masonry.shape(${JSON.stringify(k)},${r})`);
    assert.equal(cells.length,game.read(`Masonry.KINDS[${JSON.stringify(k)}].cells.length`));
    assert.ok(cells.every(([x,y])=>x>=0&&y>=0));
  }
  const empty='0'.repeat(48);
  assert.equal(game.run(`Masonry.landing(${JSON.stringify(empty)},Masonry.shape('beam',0),0)`),0);
  // 바닥 0~2칸에 돌이 있으면 긴 장대석은 그 위(1단)에 걸린다. 밑의 빈칸 3~5는 막힌 빈칸이 된다.
  const step='111000'+'0'.repeat(42);
  assert.equal(game.run(`Masonry.landing(${JSON.stringify(step)},Masonry.shape('beam',0),1)`),1);
  assert.equal(game.run(`Masonry.holes(${JSON.stringify('111000'+'000111'+'0'.repeat(36))})`),3);
  assert.equal(game.run(`Masonry.courses(${JSON.stringify('111111'+'111111'+'0'.repeat(36))})`),2);
});

test('성과에 따라 즉시 보수하고 4단·6단에서 밤 성벽 피해가 줄며 막힌 빈칸이 많으면 한 단계 내려간다',()=>{
  const game=openGame();
  assert.deepEqual(game.read('Masonry.grade(3,0)'),{courses:3,holes:0,repairPct:.02*3,guard:1});
  assert.equal(game.read('Masonry.grade(4,0)').guard,.92);
  assert.equal(game.read('Masonry.grade(6,5)').guard,.85);
  assert.equal(game.read('Masonry.grade(6,6)').guard,.92);
  assert.equal(game.read('Masonry.grade(4,6)').guard,1);
});

test('성벽 쌓기는 다섯째 날 야영 때 하루 한 번 열리고 성돌을 다 쓰면 끝난다',()=>{
  const game=openGame();enterCamp(game);
  assert.equal(game.run('Masonry.start()'),false,'첫날에는 닫힘');
  assert.equal(game.run('Masonry.campButton()'),'');
  game.run('S.wave=5');
  assert.match(game.run('Masonry.campButton()'),/성벽 쌓기/);
  assert.ok(game.run('Masonry.start()'));
  assert.equal(game.run('S.day.masonry.left'),16);
  for(let i=0;i<16&&!game.run('S.day.masonry.done');i++)game.run('Masonry.drop()');
  assert.equal(game.run('S.day.masonry.done'),true);
  assert.equal(game.run('Masonry.available()'),false,'하루 한 번');
  assert.equal(game.run('Masonry.drop()'),false);
  assert.match(game.run('Masonry.panel()'),/오늘 성벽/);
});

test('완성한 단만큼 성벽을 보수하고 그날 밤 성벽 피해를 줄인다',()=>{
  const game=openGame();enterCamp(game);
  game.run('S.wave=5;Masonry.start();S.wall=Math.round(S.maxWall/2)');
  // 4단을 채운 판으로 마친다.
  game.run(`S.day.masonry.grid=${JSON.stringify('1'.repeat(24)+'0'.repeat(24))}`);
  const half=game.run('S.wall'),max=game.run('S.maxWall');
  const r=game.read('Masonry.stop()');
  assert.equal(r.courses,4);
  assert.equal(game.run('S.wall'),Math.min(max,half+Math.round(max*.08)));
  assert.equal(game.run('Masonry.guard()'),.92);
  assert.ok(game.run('startWave()'));
  const before=game.run('S.wall');
  game.run('hurtWall(10)');
  // 약첩이 모자란 밤은 성문이 더 깊이 상한다. 그 몫을 빼고 견준다.
  assert.ok(Math.abs((before-game.run('S.wall'))/game.run('Dosing.drag().gate')-9.2)<.01);
});

test('쌓지 않은 날의 밤은 성벽 피해가 그대로다',()=>{
  const game=openGame();beginNight(game);
  assert.equal(game.run('Masonry.guard()'),1);
  const before=game.run('S.wall');game.run('hurtWall(10)');
  assert.equal(before-game.run('S.wall'),10);
});

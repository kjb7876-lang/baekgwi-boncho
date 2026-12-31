'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginHarvest,enterCamp,beginNight}=require('./support.cjs');

// The three evenings of a board are fixed by hand here, so that the rules can be read off them.
const board=(game,cells)=>game.read(`Muster.prizes(Muster.wins(${JSON.stringify(cells)}))`);

test('모병 판 한 칸의 확률은 합이 1이고, 운이 오를수록 깃발과 한 줄 확률이 오른다',()=>{
  const game=openGame(),types=['guard','gunner','healer','hunter','cannon'];
  const table=[0,2,5,8,10].map(L=>{
    const bag=game.read(`Muster.bag(${JSON.stringify(types)},${L})`);
    assert.ok(Math.abs(bag.reduce((a,[,p])=>a+p,0)-1)<1e-9);assert.ok(bag.every(([,p])=>p>0));
    return {flag:bag[0][1],...game.read(`Muster.odds(${L})`)};
  });
  for(let i=1;i<table.length;i++)assert.ok(table[i].flag>table[i-1].flag&&table[i].row>table[i-1].row);
  assert.ok(table[0].row>.12&&table[0].row<.2);assert.ok(table[4].legend<.05);
});

test('화면에 적힌 한 줄 확률은 게임의 난수로 실제 돌린 결과와 맞는다',()=>{
  const game=openGame();enterCamp(game);
  const seen=game.read(`(()=>{const m=S.day.muster,b=Muster.bag(m.types,m.score);let hit=0;const N=12000;
    const one=()=>{let r=rng();for(const [id,p] of b){if(r<p)return id;r-=p;}return b[b.length-1][0];};
    for(let i=0;i<N;i++)if(Muster.prizes(Muster.wins(Array.from({length:9},one))).some(p=>p.tier))hit++;
    return {real:hit/N,said:Muster.odds(m.score,m.types).row};})()`);
  assert.ok(Math.abs(seen.real-seen.said)<.02,`${seen.real} ${seen.said}`);
});

test('한 줄은 정예, 같은 병종 두 줄과 깃발 셋은 명장, 엽전 줄은 엽전이다',()=>{
  const game=openGame();
  assert.deepEqual(board(game,['guard','guard','guard','hunter','coin','healer','cannon','hunter','gunner']),[{tier:'elite',type:'guard'}]);
  assert.deepEqual(board(game,['guard','flag','guard','hunter','coin','healer','cannon','hunter','gunner']),[{tier:'elite',type:'guard'}]);
  assert.deepEqual(board(game,['guard','hunter','guard','coin','guard','healer','guard','hunter','guard']),[{tier:'legend',type:'guard'}]);
  assert.deepEqual(board(game,['flag','flag','flag','hunter','coin','healer','cannon','hunter','gunner']),[{tier:'legend',type:null}]);
  assert.equal(board(game,['coin','coin','coin','hunter','guard','healer','cannon','hunter','gunner'])[0].coins,17);
  assert.deepEqual(board(game,['guard','hunter','guard','hunter','coin','healer','cannon','hunter','gunner']),[]);
});

test('판의 줄은 모두 왼쪽 세로줄부터 적혀 있어, 멈추지 않은 칸을 미리 알려 주지 않는다',()=>{
  const rows=openGame().read('Muster.ROWS');
  assert.equal(rows.length,5);for(const r of rows)assert.deepEqual(r.map(c=>c%3),[0,1,2]);
});

test('낮 밭의 빙고 줄이 저녁에 돌리는 횟수를 정한다',()=>{
  const game=openGame(),marks=game.read('Muster.TURNS');
  assert.equal(game.run('Muster.turnsOf(0)'),1);
  marks.forEach((k,i)=>{assert.equal(game.run(`Muster.turnsOf(${k-1})`),1+i);assert.equal(game.run(`Muster.turnsOf(${k})`),2+i);});
  assert.equal(game.run('Muster.turnsOf(500)'),1+marks.length);assert.equal(game.run('Muster.toward(500)'),1);
  assert.ok(game.run(`Muster.toward(${marks[0]-1})`)<1);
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

test('수확 교환으로 거둔 칸에 도장이 찍히고 해 질 녘에 모병 판이 돌아 병사가 온다',()=>{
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
  assert.equal(m.turns.length,m.free);assert.equal(m.free,game.run('Muster.turnsOf(S.day.harvest.bingo)'));
  for(const t of m.turns){assert.equal(t.cells.length,9);assert.ok(t.got.length||t.coins,'빈손은 없다');}
  assert.equal(m.types.length,5);assert.equal(new Set(m.types).size,5);
  assert.ok(m.score>=0&&m.score<=10);
  assert.equal(m.score,Math.min(10,(m.yut??2)+m.plan));
  // 같은 날 다시 들어와도 한 번만 뽑는다.
  game.run('Muster.muster()');
  assert.equal(game.read('S.day.muster.turns').length,m.free);
  const after=game.run('S.units.length'),came=game.read('Muster.drawn()'),gone=came.filter(d=>d.refund||d.left).length;
  assert.ok(after>=before+came.length-gone-2*m.merged,'모병 인원');
  // 자동 진형: 출전 한도까지 채우고, 근접병은 앞줄에 선다.
  const field=game.read('S.units.filter(u=>u.slot<9).map(u=>({type:u.type,slot:u.slot}))');
  assert.equal(field.length,Math.min(game.run('Roster.cap()'),game.run('S.units.length')));
  for(const u of field)if(['guard','swordsman'].includes(u.type))assert.equal(u.slot%3,2,'근접병 앞줄');
  assert.match(game.run('Muster.campCard()'),/저녁 모병/);
});

test('모병 판 한 번 더는 엽전을 내고 쓸수록 값이 오르며 하루 세 번까지다',()=>{
  const game=openGame();enterCamp(game);
  game.run('S.gold=500');
  const first=game.run('Muster.extraCost()'),turn=game.read('Muster.extra()');
  assert.equal(turn.cells.length,9);
  assert.equal(game.run('S.gold'),500-first+turn.coins+turn.got.reduce((a,d)=>a+(d.refund||0)+(d.left?.pay||0),0));
  assert.ok(game.run('Muster.extraCost()')>first);
  for(let i=0;i<5;i++){game.run('S.units=S.units.filter(u=>u.slot<9)');game.run('Muster.extra()');}
  assert.equal(game.run('S.day.muster.extra'),3);
  assert.equal(game.run('Muster.canExtra()'),false);
});

test('하나가 모자란 줄은 그 칸만 판마다 한 번 다시 돌리고, 적힌 확률이 그대로 맞는다',()=>{
  const game=openGame();enterCamp(game);
  game.run(`S.gold=500;S.day.muster.types=['guard','gunner','healer','hunter','cannon'];S.day.muster.turns[0]={cells:['guard','guard','coin','hunter','healer','cannon','gunner','hunter','coin'],rows:[],got:[],coins:0}`);
  const near=game.read('Muster.near(0)'),bag=game.read('Muster.bag(S.day.muster.types,S.day.muster.score)'),p=k=>bag.find(b=>b[0]===k)[1];
  assert.equal(near.cell,2);assert.deepEqual(near.rows,[0]);
  assert.ok(Math.abs(near.p-(p('guard')+p('flag')))<1e-9);
  const cells=game.read('S.day.muster.turns[0].cells');
  const t=game.read('Muster.again(0)');
  assert.equal(t.cells.filter((c,i)=>c!==cells[i]&&i!==2).length,0,'다른 칸은 그대로');
  assert.ok(game.run('S.gold')<500);
  assert.equal(game.run('Muster.near(0)'),null);assert.equal(game.run('Muster.again(0)'),false);
});

test('한 칸 다시로 같은 병종의 둘째 줄이 서면 정예가 아니라 명장이 온다',()=>{
  const game=openGame();enterCamp(game);
  // 가운데 가로줄은 이미 섰고, 내려가는 대각선은 오른쪽 아래 한 칸만 비었다. 다음 칸은 꼭 별무사가 나오게 난수를 고정한다.
  game.run(`S.gold=500;S.day.muster.types=['guard','gunner','healer','hunter','cannon'];S.day.muster.turns[0]={cells:['guard','hunter','healer','guard','guard','guard','cannon','healer','coin'],rows:[{row:1,kind:'guard'}],got:[],coins:0};
    const b=Muster.bag(S.day.muster.types,S.day.muster.score),real=rng;let first=true;rng=()=>first?(first=false,b[0][1]+b[1][1]+b[2][1]/2):real();`);
  assert.equal(game.run('Muster.near(0).cell'),8);
  const t=game.read('Muster.again(0)');
  assert.equal(t.cells[8],'guard');assert.deepEqual(t.got.map(d=>[d.tier,d.type]),[['legend','guard']]);
});

test('수확 중에 보이는 한 줄 확률도 오늘 방책까지 더한 값이다',()=>{
  const game=openGame(),plain=game.read('Muster.odds(2)');
  game.run("Plans.mod=(old=>k=>k==='flag'?.07:old(k))(Plans.mod)");
  const lifted=game.read('Muster.odds(2)'),board=game.read("Muster.odds(2,['guard','gunner','healer','hunter','cannon'])");
  assert.ok(lifted.row>plain.row+.08);assert.ok(Math.abs(lifted.row-board.row)<1e-9);assert.ok(Math.abs(lifted.flag-plain.flag-.07)<1e-9);
});

test('모병 판이 없던 저장도 저녁에 온 사람을 그대로 읽는다',()=>{
  const game=openGame();enterCamp(game);
  game.run("S.day.muster={score:5,draws:[{tier:'common',type:'guard'},{tier:'elite',type:'healer'}],merged:0,extra:1}");
  assert.equal(game.run('Muster.drawn().length'),2);assert.equal(game.run('Muster.canExtra()'),false);assert.equal(game.run('Muster.extra()'),false);
  assert.equal(game.run('Muster.near(0)'),null);assert.equal(game.run('MusterScene.left()'),0);
  game.run('hud()');
});

test('상인이 열리기 전에는 엽전 고용이 막히고 셋째 날부터 열린다',()=>{
  const game=openGame();enterCamp(game);
  game.run('S.gold=500');
  const offer=game.run('S.recruitOffers[0]');
  assert.equal(game.run(`Roster.recruit(${JSON.stringify(offer)})`),false);
  assert.equal(game.run('Roster.draft("guard")'),false);
  assert.equal(game.run('Roster.hireMerc()'),false);
  assert.equal(game.run('S.gold'),500);
  game.run('S.wave=3');
  assert.equal(game.run('Unlocks.open("heroes")'),true);
  assert.equal(game.run(`Roster.recruit(${JSON.stringify(offer)})`),true);
});

test('밤에는 엽전으로 빛의 방패와 긴급 징집을 부르고 쓸수록 값이 오른다',()=>{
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

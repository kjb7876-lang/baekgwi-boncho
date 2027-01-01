'use strict';
// 낮과 밤을 잇는 방책, 그리고 일곱 밤째에는 반드시 오는 명장.
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginNight}=require('./support.cjs');

const keep=(g,...ids)=>g.run(`S.plans.kept.push(${ids.map(i=>`'${i}'`).join()});S.plans={...S.plans}`);

test('낮에 거둔 만큼만 밤이 세지고, 상한을 넘지 않는다',()=>{
  const g=openGame();keep(g,'lamps','ridge','drumfire','smoke');
  g.run('S.day.harvest={feast:0,bingo:0,joys:0}');
  for(const k of ['charm','gate','barrage','smoke'])assert.equal(g.run(`Plans.mod('${k}')`),0,k);
  assert.equal(g.run("Plans.bonds('n')"),'');
  g.run('S.day.harvest={feast:3,bingo:23,joys:2}');
  assert.equal(g.run("Plans.mod('charm')"),3);assert.ok(Math.abs(g.run("Plans.mod('gate')")-.06)<1e-9);
  assert.equal(g.run("Plans.mod('barrage')"),2);assert.equal(g.run("Plans.mod('smoke')"),9);
  assert.match(g.run("Plans.bonds('n')"),/낮에 얻은 힘.*등불 \+3번/);
  g.run('S.day.harvest={feast:5,bingo:999,joys:99}');
  for(const [k,top] of [['charm',7],['gate',.37],['barrage',4],['smoke',17]])assert.ok(g.run(`Plans.mod('${k}')`)<=top+1e-9,k);
});

test('밤에 끊은 술법과 멀쩡한 성문은 바로 다음 날 밭에만 닿는다',()=>{
  const g=openGame();keep(g,'regain','calm');
  g.run('S.wave=6;S.lastNight={number:5,breaks:4,damage:0}');
  assert.equal(g.run("Plans.mod('power')"),4);assert.equal(g.run("Plans.mod('sun')"),7);
  g.run('S.lastNight={number:5,breaks:40,damage:3}');
  assert.equal(g.run("Plans.mod('power')"),7);assert.equal(g.run("Plans.mod('sun')"),0);
  g.run('S.lastNight={number:3,breaks:4,damage:0}');
  assert.equal(g.run("Plans.mod('power')"),0);assert.equal(g.run("Plans.mod('sun')"),0);
  g.run('S.lastNight=null');assert.equal(g.run("Plans.mod('power')"),0);
});

test('쑥 연기는 첫 습격만 늦추고 보스는 늦추지 않는다',()=>{
  const g=openGame();g.run('S.cleared=16;nextWave()');keep(g,'smoke');beginNight(g);
  g.run('S.day.harvest={...S.day.harvest,feast:2}');
  const soaked=at=>g.run(`(()=>{const b=S.battle;b.elapsed=${at};b.enemies=[{hp:9,maxHp:9,x:500,y:250},{hp:9,maxHp:9,x:500,y:250,boss:true}];Plans.salvo(b);return b.enemies.map(e=>e.soaked||0).join();})()`);
  assert.equal(soaked(3),'0.3,0');assert.equal(soaked(7),'0,0');
});

test('명장 없이 일곱 밤째가 되면 거저 도는 마지막 판에 반드시 오고, 오면 다시 센다',()=>{
  const g=openGame();g.run('S.cleared=11;nextWave()');
  const evening=dry=>g.read(`(()=>{S.masterDry=${dry};S.phase='prep';S.day.stage='camp';delete S.day.muster;S.day.harvest={bingo:20};const m=Muster.muster();return {dry:m.dry,left:S.masterDry,got:m.turns.map(t=>t.got.map(d=>d.tier)),rows:m.turns.at(-1).rows.length};})()`);
  const last=evening(6);assert.equal(last.dry,7);assert.equal(last.left,0);assert.ok(last.got.flat().includes('legend'));
  if(!last.got.slice(0,-1).flat().includes('legend'))assert.ok(last.rows>=2,'판에도 두 줄이 서 있다');
  for(const odd of ["'x'",'-3','null','99'])assert.ok(evening(odd).dry>=1&&evening(odd).dry<=7,odd);
  // 어떤 운으로도 명장 없는 밤이 일곱을 넘지 않는다.
  let run=0,worst=0;g.run('S.masterDry=0');
  for(let i=0;i<60;i++){const e=evening(g.run('S.masterDry||0'));run=e.got.flat().includes('legend')?0:run+1;worst=Math.max(worst,run);}
  assert.ok(worst<=6,String(worst));
});

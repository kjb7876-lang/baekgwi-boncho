'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {enterCamp,beginNight}=require('./support.cjs');

const FRONT=[2,5,8];
const squad=(game,list)=>game.run(`S.units=${JSON.stringify(list)}.map(([type,star,slot])=>{const u={uid:S.nextHeroId++,type,star,slot,hp:1,energy:0,skillCasts:0};u.hp=Roster.stats(u).hp;return u;})`);

test('저절로 서는 자리: 가장 센 줄이 나가고, 칼과 방패는 앞줄, 나머지는 뒤에 선다',()=>{
  const game=openGame();
  enterCamp(game);
  squad(game,[['guard',1,9],['guard',2,10],['hunter',2,0],['healer',1,11],['marksman',1,8],['cannon',2,12]]);
  const cap=game.run('Roster.cap()');
  game.run('Captain.arrange()');
  const line=game.read('S.units.filter(u=>u.slot<9).map(u=>[u.type,u.star,u.slot])');
  assert.equal(line.length,Math.min(6,cap));
  assert.equal(new Set(game.read('S.units.map(u=>u.slot)')).size,6,'한 자리에 한 명');
  const front=line.filter(u=>['guard','swordsman'].includes(u[0]));
  assert.ok(front.length>=1&&front.every(u=>FRONT.includes(u[2])));
  assert.equal(front[0][1],2,'별이 높은 방패가 나간다');
  assert.ok(line.filter(u=>!['guard','swordsman'].includes(u[0])).every(u=>!FRONT.includes(u[2])));
  // Doing it again must not shuffle anybody.
  const before=game.read('S.units.map(u=>u.slot)');
  game.run('Captain.arrange()');
  assert.deepEqual(game.read('S.units.map(u=>u.slot)'),before);
});

test('직접 옮긴 날에는 그 자리를 지키고, 다시 맡기거나 새 저녁이 오면 자동으로 선다',()=>{
  const game=openGame();
  enterCamp(game);
  assert.equal(game.run('Captain.held()'),false);
  const [from,to]=game.read('(()=>{const u=S.units.find(u=>u.slot<9);return [u.slot,[0,1,2,3,4,5,6,7,8].find(i=>!S.units.some(o=>o.slot===i))]})()');
  const uid=game.run(`S.units.find(u=>u.slot===${from}).uid`);
  game.run(`Roster.slot(${from});Roster.slot(${to})`);
  assert.equal(game.run('Captain.held()'),true);
  game.run('S.gold=500;Muster.extra()');
  assert.equal(game.run(`S.units.find(u=>u.uid===${uid}).slot`),to,'새 병사가 와도 옮긴 자리는 그대로');
  game.run('Captain.arrange()');
  assert.equal(game.run('Captain.held()'),false);
});

test('대기석이 가득 차면 합칠 가망이 가장 낮은 병사가 품삯을 남기고 떠나, 고용이 막히지 않는다',()=>{
  const game=openGame();
  enterCamp(game);
  squad(game,[['guard',2,5],['hunter',2,4],['healer',2,1],['marksman',1,9],['marksman',1,10],['cannon',2,11],['gunner',1,12],['swordsman',2,13],['swordsman',2,14]]);
  game.run('S.day.byHand=true');
  const gold=game.run('S.gold'),left=game.read('Captain.makeRoom()');
  assert.equal(left.type,'gunner','짝이 없는 별 하나짜리');
  assert.ok(left.pay>=2);
  assert.equal(game.run('S.gold'),gold+left.pay);
  assert.equal(game.run('S.units.length'),8);
  assert.equal(game.run('Captain.makeRoom()'),null,'빈자리가 있으면 아무도 보내지 않는다');
});

test('알아서 채비하기 한 번이면 권유가 모두 끝나고 전투력이 줄지 않으며, 다음 누름은 밤이다',()=>{
  for(const [wave,gold] of [[4,120],[9,600],[14,1500]]){
    const game=openGame();
    enterCamp(game);
    game.run(`S.wave=${wave};S.day.number=${wave};S.gold=${gold};S.wall=S.maxWall*.4;for(const k of Object.keys(S.inventory))S.inventory[k]=0;S.rx.stock={}`);
    const before=game.run('Captain.might()');
    const done=game.read('Captain.prepare()');
    assert.ok(done.count>0);
    assert.equal(game.run('MobilePlay.campNudge()'),null);
    assert.equal(game.run('Roster.fusible().length'),0,'셋이 모인 병사는 모두 합쳐진다');
    assert.ok(game.run('Captain.might()')>=before,wave+'일째 전투력');
    assert.ok(game.run('S.gold')>=0);
    assert.equal(game.run('S.phase'),'prep','밤은 저절로 시작하지 않는다');
    assert.equal(game.run('Captain.prepare()'),null);
  }
});

test('성문이 무사할 확률은 우리 전투력이 오르면 오르고 적이 세지면 내린다',()=>{
  const game=openGame();
  enterCamp(game);
  const p=game.read('[.25,.5,1,2,4].map(k=>Captain.odds(1000*k,1000))');
  assert.equal(p[2],.5);
  for(let i=1;i<p.length;i++)assert.ok(p[i]>p[i-1]);
  const seed=game.run('S.rngState');
  const early=game.run('Battle.forecast().hp');
  game.run('S.wave=12;S.day.number=12');
  assert.ok(game.run('Battle.forecast().hp')>early);
  assert.equal(game.run('S.rngState'),seed,'예측은 난수를 쓰지 않는다');
});

test('밤 맡기기: 등불과 북을 알아서 쓰되 엽전은 쓰지 않고, 끄면 아무것도 대신하지 않는다',()=>{
  for(const on of [true,false]){
    const game=openGame();
    if(!on)game.run('S.meta.delegate=false');
    beginNight(game);
    game.run('S.gold=500;globalThis.__spent=0;globalThis.__used={pray:0,drum:0};S.wall=S.maxWall=1e6');
    game.run(`for(let i=0;i<500&&S.phase==='combat';i++){const g=S.gold;tick(.05);if(S.gold<g)__spent+=g-S.gold;if(S.battle?.prayAt>0)__used.pray=1;if(S.battle?.drumReady>0)__used.drum=1;}`);
    assert.equal(game.run('__spent'),0,'엽전은 사람이 쓴다');
    assert.deepEqual(game.read('__used'),{pray:on?1:0,drum:on?1:0});
  }
});

test('기세: 일곱, 열일곱, 서른일곱을 끊기지 않고 물리치면 잠깐 공격이 세진다',()=>{
  const game=openGame();
  beginNight(game);
  game.run('S.wall=S.maxWall=1e6;globalThis.__max=0;globalThis.__boost=0;for(let i=0;i<1200&&S.phase==="combat";i++){tick(.05);__max=Math.max(__max,S.battle?.surges||0);__boost=Math.max(__boost,S.volleyBoost||0);}');
  assert.ok(game.run('__max')>=1,'첫날 밤에도 기세가 한 번은 오른다');
  assert.ok(game.run('__boost')>0);
});

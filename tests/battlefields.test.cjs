'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginNight,advanceNight,enterCamp}=require('./support.cjs');

function fieldAt(game,node,index){
  // Tactical unit fixtures bypass route gates; campaign-route covers normal progression.
  game.run(`S.meta.campaign.node=${JSON.stringify(node)};Campaign.init(true);S.meta.campaign.fields[${JSON.stringify(node)}]=${index}`);
}
test('11개 지역 × 네 전장의 ID·원화·지형·증원·진입 조합이 모두 유일하게 연결된다',()=>{
  const game=openGame(),fields=game.read('Battlefields.all');
  assert.equal(fields.length,44);
  assert.equal(new Set(fields.map(f=>f.id)).size,44);
  assert.equal(new Set(fields.map(f=>f.art)).size,44);
  assert.equal(new Set(fields.map(f=>[f.terrain,f.lane,f.trait,f.approach].join(':'))).size,44);
  for(const node of game.read('CampaignBook.nodes.map(n=>n.id)')){
    assert.deepEqual(fields.filter(f=>f.node===node).map(f=>f.index),[0,1,2,3]);
  }
  for(const f of fields){
    assert.ok(game.run(`Battlefields.terrain[${JSON.stringify(f.terrain)}]`));
    assert.ok(game.run(`Battlefields.traitNames[${JSON.stringify(f.trait)}]`));
    assert.ok(game.run(`Battlefields.approachNames[${JSON.stringify(f.approach)}]`));
  }
});
test('밤 승리만 다음 전장을 열며 저장·재접속·패배는 같은 전장을 건너뛰지 않는다',()=>{
  const game=openGame();
  assert.equal(game.run('Battlefields.current().id'),'soljae-1');
  assert.ok(!game.run("Campaign.act('advance')"));
  beginNight(game);advanceNight(game);
  assert.equal(game.run('Battlefields.cleared("soljae")'),1);
  assert.equal(game.run('Battlefields.current().id'),'soljae-2');
  game.run('Campaign.onWin();saveGame()');
  const replay=openGame({storage:game.storage});
  assert.equal(replay.run('Battlefields.cleared("soljae")'),1);
  assert.ok(!replay.run("Campaign.act('advance')"));
  beginNight(replay);
  assert.equal(replay.run('S.battle.fieldId'),'soljae-2');
  replay.run('hurtWall(1e6);restart()');
  assert.equal(replay.run('Battlefields.current().id'),'soljae-2');
});
test('구판의 완료 거점·현 거점 승수와 진행 중 수확을 유지하며 다음 새벽부터 지형을 적용한다',()=>{
  const game=openGame();enterCamp(game);
  game.run(`delete S.meta.campaign.fieldsVersion;delete S.meta.campaign.fields;
    S.meta.campaign.record=['soljae'];S.meta.campaign.node='ferry';
    S.meta.campaign.progress.ferry={wins:2};saveGame()`);
  const before=game.read('[S.inventory,S.day.formula,S.puzzle,S.gold]');
  const replay=openGame({storage:game.storage});
  assert.equal(replay.run('Battlefields.cleared("soljae")'),4);
  assert.equal(replay.run('Battlefields.cleared("ferry")'),2);
  assert.equal(replay.run('S.day.fieldLegacy'),true);
  assert.equal(replay.run('Battlefields.active()'),false);
  assert.deepEqual(replay.read('[S.inventory,S.day.formula,S.puzzle,S.gold]'),before);
  assert.ok(replay.run('startWave()'));advanceNight(replay);
  assert.equal(replay.run('Battlefields.cleared("ferry")'),2);
  assert.equal(replay.run('Battlefields.active()'),true);
});
test('진입로는 전투 계획을 바꾸되 난수를 소모하거나 원본 계획을 변형하지 않는다',()=>{
  const game=openGame();fieldAt(game,'ferry',0);
  const before=game.run('S.rngState');
  game.run(`window.events=[{lane:0,group:0,x:800},{lane:2,group:0,x:800},{lane:1,group:1,x:500}];window.savedEvents=JSON.stringify(events)`);
  assert.deepEqual(game.read('Battlefields.plan(events).slice(0,2).map(e=>e.lane)'),[1,1]);
  fieldAt(game,'soljae',2);
  const ambush=game.read('Battlefields.plan(events)[2]');
  assert.equal(ambush.x,475);assert.equal(ambush.near,true);
  fieldAt(game,'soljae',3);
  assert.deepEqual(game.read('Battlefields.plan(events).map(e=>e.lane)'),[0,0,2]);
  assert.equal(game.run('JSON.stringify(events)'),game.run('savedEvents'));
  assert.equal(game.run('S.rngState'),before);
});
test('지형의 실제 사거리·받는 피해·재생은 해당 행에만 적용되며 죽은 영웅은 부활하지 않는다',()=>{
  // A ranged enemy is forced to fire once against one otherwise identical defender.
  function incoming(slot){
    const g=openGame();g.run('S.meta.delegate=false');beginNight(g);
    return g.run(`(()=>{const u=S.units[0];u.slot=${slot};u.hp=Roster.stats(u).hp;u._cd=99;S.units=[u];
      const e=S.battle.enemies[0],p=Battle.cell(u.slot);Object.assign(e,{key:'ranged',secondaryKey:'',x:p.x+100,y:p.y,cool:0,skillClock:99,speed:0,boss:false});S.battle.enemies=[e];
      const hp=u.hp;Battle.step(.05);return hp-u.hp;})()`);
  }
  assert.ok(Math.abs(incoming(3)/incoming(0)-.84)<1e-8,'wall effect must reduce actual HP loss');
  // Put the enemy beyond ordinary gun range but inside the ridge extension.
  function shot(fieldIndex){
    const g=openGame();fieldAt(g,'ferry',fieldIndex);beginNight(g);
    return g.run(`(()=>{const u=S.units.find(u=>u.type==='gunner');u.slot=0;u._cd=0;S.units=[u];
      const p=Battle.cell(0),s=Roster.stats(u),e=S.battle.enemies[0];Object.assign(e,{x:p.x+s.range*1.08,y:p.y,speed:0,cool:99,skillClock:99});S.battle.enemies=[e];
      Battle.step(.01);return S.battle.shots.length;})()`);
  }
  assert.equal(shot(0),0);assert.ok(shot(1)>0,'ridge must change the actual target search');
  const game=openGame();fieldAt(game,'pyeongyang',0);
  game.run('S.units[0].slot=3;S.units[0].hp=30;S.units[1].slot=4;S.units[1].hp=0;S.units[2].slot=0;S.units[2].hp=30;Battlefields.step(2)');
  assert.deepEqual(game.read('S.units.map(u=>u.hp)'),[32,0,30]);
  fieldAt(game,'soljae',1);
  assert.deepEqual(game.read('[Battlefields.pace({y:304}),Battlefields.pace({y:210})]'),[.82,1]);
});
test('지도에서 모든 전장 미리보기를 눌러도 실제 군세·난수·진행 기록은 변하지 않는다',()=>{
  const game=openGame();game.run("openPanel('atlas')");
  const before=game.read('[S.meta.campaign,S.day,S.rngState]');
  for(const f of game.read('Battlefields.all')){
    game.run(`CampaignAtlas.inspect(${JSON.stringify(f.node)});CampaignAtlas.field(${JSON.stringify(f.id)})`);
    assert.ok(game.run('CampaignAtlas.panel()').includes(f.name));
  }
  assert.deepEqual(game.read('[S.meta.campaign,S.day,S.rngState]'),before);
});

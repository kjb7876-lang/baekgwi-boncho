'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginHarvest}=require('./support.cjs');

test('입문 캠페인 완주 · 일반 수확과 장시 수입으로 군영을 꾸려 11개 지역의 44개 전장을 실제 순서대로 복구',()=>{
  const game=openGame();
  game.run("setDifficulty('story')");
  const reached=new Set(),fields=new Set();
  let days=0;

  // This scenario uses ordinary game actions, including recovery from a lost run.
  // It never assigns to an inventory, a hero, an enemy, or the campaign ledger.
  while(days++<140&&!game.run('S.meta.campaign.finished')){
    if(game.run('S.phase')==='loss')game.run('restart()');
    if(game.run('S.phase')==='relic')game.run('Roster.takeRelic(Roster.chooseAutoRelic())');
    if(game.run('S.phase')==='victory')game.run('enterEndless()');
    assert.equal(game.run('S.day.stage'),'intel');
    game.run(`for(const specimen of Campaign.view().stock){
      for(let n=0;n<Math.min(4,specimen.qty);n++)Campaign.act('purify',specimen.id,specimen.id);
    }
    Campaign.act('supply');
    if(Campaign.view().canAdvance)Campaign.act('advance');`);
    reached.add(game.run('Campaign.nodeId()'));
    beginHarvest(game);
    game.run('tick(1);tick(1);tick(1)');
    for(let i=0;i<4;i++){
      const valid=game.run(`(()=>{const m=Puzzle.engine.moves(S.puzzle)[0];return Puzzle.exchange(m.a,m.b);})()`);
      if(!valid)break;
      game.elapse(6000);
      game.run('Weather.tick(1)');
    }
    game.run('Weather.tick(200)');
    assert.equal(game.run('S.day.stage'),'camp');
    game.run(`{
      Economy.act('herb:감초');Economy.act('buy');Campaign.act('supply');
      const dose=Campaign.goals().find(g=>g.key==='doses');
      if(dose&&dose.have<dose.need){
        Economy.act('fillKit');
        if(Rx.start('쌍화탕',false)){Rx.step(30);Rx.give('쌍화탕',S.units[0],false);}
      }
      for(const type of ['marksman','gunner','guard']){
        const available=S.units.filter(u=>u.type===type&&u.star===1).length;
        if(available>0&&available<=2&&S.gold>=68)Roster.recruit(type,false,available===2);
      }
      if(S.units.filter(u=>u.slot<9).length<Roster.cap()){
        const reserve=S.units.find(u=>u.slot>=9);
        const cell=[4,1,6,3,2,8].find(i=>!S.units.some(u=>u.slot===i));
        if(reserve&&cell!==undefined){Roster.slot(reserve.slot);Roster.slot(cell);}
      }
    }`);
    fields.add(game.run('Battlefields.current().id'));
    assert.ok(game.run('startWave()'));
    game.run(`for(let t=0;t<2000&&S.phase==='combat';t++){
      if(Battle.riteStatus().ready)Battle.exorcise();
      tick(.05);
    }`);
    assert.notEqual(game.run('S.phase'),'combat');
  }
  assert.equal(game.run('S.meta.campaign.finished'),true);
  const expected=game.read('CampaignBook.nodes.map(n=>n.id)');
  assert.deepEqual([...reached],expected);
  assert.deepEqual(game.read('S.meta.campaign.record'),expected);
  assert.equal(fields.size,44);
  assert.equal(game.run('Battlefields.total()'),44);
});

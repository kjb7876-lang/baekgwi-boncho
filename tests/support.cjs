'use strict';
const assert = require('node:assert/strict');

function beginHarvest(game, recipe='쌍화탕'){
  const name=JSON.stringify(recipe);
  assert.ok(game.run('Rx.writeDraft("base",'+name+')'));
  assert.ok(game.run('Rx.lockFormula()'));
  assert.ok(game.run('Weather.spin()'));
  game.run('Weather.tick(4)');
  assert.ok(game.run('Weather.beginHarvest()'));
}
function enterCamp(game){
  beginHarvest(game);
  game.run('tick(1);tick(1);tick(1);Weather.tick(200)');
  assert.equal(game.run('S.day.stage'),'camp');
}
function beginNight(game){
  enterCamp(game);
  assert.ok(game.run('startWave()'));
  assert.equal(game.run('S.phase'),'combat');
}
function advanceNight(game){
  const result=game.read(`(()=>{for(let i=0;i<2000 && S.phase==='combat';i++){tick(.05);}return [S.phase,S.wall,S.cleared]})()`);
  assert.notEqual(result[0],'combat','night simulation must reach a terminal state');
  return result;
}
module.exports={beginHarvest,enterCamp,beginNight,advanceNight};

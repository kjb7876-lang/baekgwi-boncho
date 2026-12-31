'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Artwork is a hashed file beside the web page, or a data: URI in the single-file offline build.
function artBytes(source){
  assert.equal(typeof source,'string');
  if(source.startsWith('data:'))return Buffer.from(source.split(',')[1],'base64');
  assert.match(source,/^assets\/[a-z0-9/-]+\.[0-9a-f]{10}\.(webp|woff2|pack)$/,'artwork must be a same-site hashed file');
  return fs.readFileSync(path.join(path.dirname(process.env.GAME_HTML||path.resolve('dist/index.html')),source));
}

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
  const result=game.read(`(()=>{for(let i=0;i<6000 && S.phase==='combat';i++){tick(.05);}return [S.phase,S.wall,S.cleared]})()`);
  assert.notEqual(result[0],'combat','night simulation must reach a terminal state');
  return result;
}
module.exports={artBytes,beginHarvest,enterCamp,beginNight,advanceNight};

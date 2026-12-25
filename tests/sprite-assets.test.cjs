'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const {openGame} = require('./game-runtime.cjs');
const {artBytes} = require('./support.cjs');
const catalog = require('../src/data/sprite-art.json');

test('PR 4 지정 경로의 원화와 게임 이미지 48개가 규격에 맞는다', () => {
  const prompts = fs.readFileSync('docs/art-prompts-2026-12-07.md','utf8');
  const required = [...prompts.matchAll(/파일: `(src\/assets\/sprites\/[^\x60]+)\x60 · 내보내기 (\d+)×(\d+)/g)];
  const actors = catalog.filter(entry=>entry.group!=='herb');
  assert.equal(required.length, 47);
  assert.equal(catalog.length, 48);
  assert.equal(new Set(catalog.map(entry=>entry.id)).size, 48);
  assert.deepEqual(actors.map(entry=>[entry.path,entry.size]), required.map(match=>[match[1],Number(match[2])]));
  for (const entry of catalog) {
    const master=fs.readFileSync(path.join('art-source','sprites',entry.group,entry.id+'.png'));
    assert.deepEqual([...master.subarray(0,8)], [137,80,78,71,13,10,26,10], entry.id);
    assert.deepEqual([master.readUInt32BE(16),master.readUInt32BE(20),master[25]], [1024,1024,6], entry.id);
    const webp=fs.readFileSync(entry.path);
    assert.equal(webp.toString('ascii',0,4),'RIFF',entry.id);
    assert.equal(webp.toString('ascii',8,16),'WEBPVP8X',entry.id);
    assert.ok(webp[20]&16,'알파 채널 '+entry.id);
    assert.deepEqual([webp.readUIntLE(24,3)+1,webp.readUIntLE(27,3)+1],[entry.size,entry.size],entry.id);
  }
});

test('전투 원화와 생강이 배포본에 들어가며 건강은 별도 아이콘을 쓴다', () => {
  const game=openGame();
  const docs=fs.readFileSync(process.env.GAME_HTML||'dist/index.html','utf8');
  for(const entry of catalog){
    const master=fs.readFileSync(entry.path);
    if (entry.group==='herb'){
      assert.ok(artBytes(docs.match(/\.ginger-art\{[^}]*url\("([^"]+)"\)/)[1]).equals(master));
      assert.match(game.run("IngredientView.icon('생강')"),/ginger-art/);
      assert.doesNotMatch(game.run("IngredientView.icon('건강')"),/ginger-art/);
    } else {
      assert.ok(artBytes(game.run('window.ACTOR_SPRITES['+JSON.stringify(entry.id)+']')).equals(master),entry.id);
      assert.ok(game.run('window.ACTOR_FOOT_X['+JSON.stringify(entry.id)+'] > 0 && window.ACTOR_FOOT_X['+JSON.stringify(entry.id)+'] < 1'),entry.id);
    }
  }
});

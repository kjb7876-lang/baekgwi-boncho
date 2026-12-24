'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {openGame} = require('./game-runtime.cjs');

test('소리를 낼 수 없는 환경에서도 효과음 호출이 게임을 멈추지 않는다', () => {
  const game = openGame();
  assert.equal(game.run("sfx('match')"), false);
  assert.equal(game.run("sfx('없는 소리')"), false);
  game.run('enableAudio()');
});

test('게임이 부르는 모든 효과음 이름에 합성 소리가 있다', () => {
  const game = openGame();
  const known = new Set([...game.read('Sound.effects'), 'shot', 'fire', 'gun']);
  const called = new Set();
  const walk = dir => fs.readdirSync(dir, {withFileTypes: true}).forEach(entry => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(file);
    if (!file.endsWith('.js')) return;
    for (const m of fs.readFileSync(file, 'utf8').matchAll(/\b(?:sfx|sound|playSound|play)\('([a-z]+)'\)/g)) called.add(m[1]);
  });
  walk(path.resolve('src'));
  assert.ok(called.size >= 10);
  assert.deepEqual([...called].filter(key => !known.has(key)), []);
});

test('소리 설정은 처음부터 켜져 있고 각 단추가 저장되는 값을 바꾼다', () => {
  const game = openGame();
  const rows = game.run('Sound.settings()');
  for (const label of ['모든 소리', '효과음', '배경음', '음량']) assert.ok(rows.includes(label), label);
  assert.ok(rows.includes('소리 켜짐') && rows.includes('음악 켜짐') && rows.includes('보통'));
  game.run("soundSwitch('music');soundSwitch('sound');soundSwitch('volume');soundSwitch('mute')");
  assert.deepEqual(game.read('[S.meta.music,S.meta.sound,S.meta.volume,S.meta.mute,Sound.muted()]'), [false, false, 3, true, true]);
  game.run("soundSwitch('music');soundSwitch('volume');soundSwitch('mute')");
  assert.deepEqual(game.read('[S.meta.music,S.meta.volume,S.meta.mute]'), [true, 1, false]);
});

test('배경음과 효과음은 녹음 파일 없이 합성으로만 들어 있다', () => {
  const source = fs.readFileSync(path.resolve('src/audio.js'), 'utf8');
  assert.doesNotMatch(source, /\.(mp3|ogg|wav|m4a)\b|new Audio\(|data:audio/);
  const game = openGame();
  assert.deepEqual(game.read('Sound.tunes'), ['title', 'day', 'harvest', 'dusk', 'night', 'boss']);
});

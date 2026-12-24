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

test('가야금 줄 소리는 악보의 음높이와 3센트 안으로 맞고 1초 가까이 울린다', () => {
  const game = openGame();
  const rate = game.run('Sound.RATE');
  for (const note of [82.41, 98, 196, 329.63, 587.33, 880, 1046.5]) {
    const wave = Float64Array.from(game.read('Array.from(Sound.wave(' + note + '))'));
    const from = Math.floor(rate * .12), span = Math.floor(rate * .5);
    const strength = hz => {
      let c = 0, s = 0;
      for (let i = 0; i < span; i++) {
        const w = .5 - .5 * Math.cos(2 * Math.PI * i / span), turn = 2 * Math.PI * hz * i / rate;
        c += wave[from + i] * w * Math.cos(turn); s += wave[from + i] * w * Math.sin(turn);
      }
      return Math.hypot(c, s);
    };
    let best = 0, cents = 99;
    for (let k = -30; k <= 30; k++) { const v = strength(note * 2 ** (k / 1200)); if (v > best) { best = v; cents = k; } }
    assert.ok(Math.abs(cents) <= 3, note + 'Hz is off by ' + cents + ' cents');
    assert.ok(wave.length / rate > 1.3 && wave.every(Number.isFinite), note + 'Hz rings');
  }
});

test('배경음과 효과음은 녹음 파일 없이 합성으로만 들어 있다', () => {
  const source = fs.readFileSync(path.resolve('src/audio.js'), 'utf8');
  assert.doesNotMatch(source, /\.(mp3|ogg|wav|m4a)\b|new Audio\(|data:audio/);
  const game = openGame();
  assert.deepEqual(game.read('Sound.tunes'), ['title', 'day', 'harvest', 'dusk', 'night', 'boss']);
});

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
    for (const m of fs.readFileSync(file, 'utf8').matchAll(/\b(?:sfx|sound|playSound|play)\('([a-z]+)'[,)]/g)) called.add(m[1]);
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

const pack = name => {
  const data = fs.readFileSync(path.resolve('src/assets/sound/' + name + '.pack'));
  assert.equal(data.toString('latin1', 0, 4), 'BSP1');
  const size = data.readUInt32LE(4);
  return {clips: JSON.parse(data.toString('utf8', 8, 8 + size)).clips, body: data.subarray(8 + size)};
};

test('녹음 묶음은 빈틈없이 이어지고 모든 조각이 MP3로 시작한다', () => {
  for (const name of ['fx', 'foes', 'music', 'air']) {
    const {clips, body} = pack(name);
    let end = 0;
    for (const [group, list] of Object.entries(clips)) for (const [at, size, hz] of list) {
      assert.equal(at, end, name + '/' + group);
      assert.ok(size > 400 && body[at] === 0xff && (body[at + 1] & 0xe0) === 0xe0, name + '/' + group);
      if (hz !== undefined) assert.ok(hz > 60 && hz < 2500, group + ' ' + hz);
      end = at + size;
    }
    assert.equal(end, body.length, name);
  }
});

test('녹음을 쓰는 효과음은 묶음에 있는 소리만 찾고 합성 소리도 함께 갖는다', () => {
  const game = openGame(), recorded = game.read('Sound.recorded'), effects = game.read('Sound.effects');
  const have = new Set(['fx', 'foes', 'music'].flatMap(name => Object.keys(pack(name).clips)));
  const source = fs.readFileSync(path.resolve('src/audio.js'), 'utf8'), foes = fs.readFileSync(path.resolve('src/foe-sounds.js'), 'utf8');
  for (const [key, needs] of Object.entries(recorded)) {
    assert.ok(effects.includes(key), key);
    for (const group of needs) assert.ok(have.has(group), key + ' needs ' + group);
  }
  const used = [...(source + foes).matchAll(/\b(?:(?:hit|swell)\((?:o|out)|note\(out),'([a-z]+)'/g)].map(m => m[1]);
  assert.ok(used.length > 80);
  assert.deepEqual([...new Set(used)].filter(group => !have.has(group)), []);
  const beds = Object.keys(pack('air').clips), sky = source.slice(source.indexOf('function sky()'), source.indexOf('const LAP'));
  for (const m of sky.matchAll(/\b([a-z]+):\.\d/g)) assert.ok(beds.includes(m[1]), m[1]);
  assert.deepEqual(game.read('Sound.tunes'), ['title', 'day', 'harvest', 'dusk', 'night', 'boss']);
});

test('게임에 든 녹음은 하나도 빠짐없이 CC0 출처가 적혀 있다', () => {
  const ledger = JSON.parse(fs.readFileSync(path.resolve('docs/sound-sources.json'), 'utf8'));
  const named = new Set(ledger.flatMap(entry => entry.used));
  for (const name of ['fx', 'foes', 'music', 'air']) for (const group of Object.keys(pack(name).clips)) assert.ok(named.has(name + '/' + group), name + '/' + group);
  const credits = fs.readFileSync(path.resolve('src/licenses.txt'), 'utf8');
  for (const entry of ledger) {
    assert.equal(entry.licence, 'CC0-1.0', entry.file);
    assert.match(entry.sha256, /^[0-9a-f]{64}$/);
    assert.match(entry.page, /^https:\/\/(opengameart\.org\/content\/|github\.com\/sgossner\/VCSL)/);
    assert.ok(credits.includes(entry.author), entry.author + ' in src/licenses.txt');
  }
});

test('모든 술법과 우두머리의 큰 공격에 저마다의 소리가 있다', () => {
  const foes = fs.readFileSync(path.resolve('src/foe-sounds.js'), 'utf8'), arts = fs.readFileSync(path.resolve('src/arts.js'), 'utf8'), duel = fs.readFileSync(path.resolve('src/duel.js'), 'utf8');
  const part = (text, from, to) => { const a = text.indexOf(from); assert.ok(a >= 0, from); return text.slice(a, text.indexOf(to, a)); };
  const keys = (text, shape) => [...text.matchAll(shape)].map(m => m[1]);
  const matter = new Set(keys(part(foes, 'const M={', 'const KIND={'), /^    ([a-z]+):\{omen/gm));
  const kinds = Object.fromEntries([...part(foes, 'const KIND={', 'const LORD=').matchAll(/\b([a-z]+):\['([a-z]+)',/g)].map(m => [m[1], m[2]]));
  const lords = Object.fromEntries([...part(foes, 'const LORD={', '};').matchAll(/\b([a-z]+):\['([a-z]+)','([a-z]+)'\]/g)].map(m => [m[1], [m[2], m[3]]]));
  const casts = keys(part(arts, 'const LAND={', '\n  };'), /^    ([a-z]+)\(/gm), chiefs = keys(part(duel, 'const styles={', '\n  };'), /^    ([a-z]+):\{/gm);
  assert.ok(casts.length >= 18 && chiefs.length === 6);
  assert.deepEqual(casts.filter(kind => !kinds[kind]), []);
  assert.deepEqual(chiefs.filter(key => !lords[key]), []);
  for (const name of [...Object.values(kinds), ...Object.values(lords).flat()]) assert.ok(matter.has(name), name);
});

test('작은 귀신은 성질마다 다른 소리로 스러진다', () => {
  const foes = fs.readFileSync(path.resolve('src/foe-sounds.js'), 'utf8'), battle = fs.readFileSync(path.resolve('src/battle.js'), 'utf8');
  const from = foes.indexOf('const VOICE={'), voices = foes.slice(from, foes.indexOf('};', from));
  const traits = new Set([...battle.matchAll(/\{name:'[^']+',rx:'[^']+',trait:'[^']+',key:'([a-z]+)'/g)].map(m => m[1]));
  assert.ok(traits.size >= 10);
  for (const key of traits) assert.match(voices, new RegExp('\\b' + key + ':\\[\\['), key);
});

test('이름이 다른 큰 공격은 서로의 소리를 막지 않는다', () => {
  const source = fs.readFileSync(path.resolve('src/audio.js'), 'utf8');
  assert.match(source, /id=typeof n==='string'\?key\+n:key/);
});

test('같은 술법을 둘이 함께 모으면, 하나를 끊어도 다른 하나의 예고만 남는다', () => {
  const game = openGame();
  game.run(`{
    globalThis.faded=[];globalThis.now=10;let made=0;
    const param=who=>({value:0,setTargetAtTime(v){if(v===0)faded.push(who);},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){}});
    const node=()=>{const id=++made;return new Proxy({connect(x){return x;},disconnect(){},start(){},stop(){},addEventListener(){}},{get(o,k){return k in o?o[k]:o[k]=param(id);},set(o,k,v){o[k]=v;return true;}});};
    window.AudioContext=function(){return new Proxy({state:'running',sampleRate:8000,resume:()=>Promise.resolve(),createBuffer:(c,n)=>({duration:n/8000,getChannelData:()=>new Float32Array(n)})},{get(o,k){return k==='currentTime'?now:k in o?o[k]:k==='then'?undefined:String(k).startsWith('create')?node:k==='destination'?node():undefined;}});};
    document.hidden=false;Sound.unlock();
  }`);
  const cut = code => { game.run('faded=[];now+=1'); const played = game.run(code); return [played, game.read('faded').length]; };
  assert.deepEqual(cut("sfx('windup','veil',0,7)"), [true, 0]);
  assert.deepEqual(cut("sfx('windup','veil',0,8)"), [true, 0], 'the second must not silence the first');
  assert.deepEqual(cut("sfx('sunder','veil',0,8)"), [true, 1]);
  assert.deepEqual(cut("sfx('slam','veil',0,8)"), [true, 0], 'already silent');
  assert.deepEqual(cut("sfx('slam','veil',0,7)"), [true, 1]);
});

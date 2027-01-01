'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const zlib=require('node:zlib');
const {execFileSync}=require('node:child_process');
const {openGame}=require('./game-runtime.cjs');
const {artBytes}=require('./support.cjs');

const page=process.env.GAME_HTML||path.resolve('dist/index.html');
// 한 파일 오프라인판에는 assets 폴더가 없다. 앱판(app/www)은 원화 폴더가 있고 sw.js 만 뺀다.
const single=!!process.env.GAME_HTML&&!fs.existsSync(path.join(path.dirname(page),'assets'));
const noWorker=!!process.env.GAME_HTML&&!fs.existsSync(path.join(path.dirname(page),'sw.js'));

test('웹 배포본은 원화를 따로 두어 첫 전송량이 700KB를 넘지 않는다',{skip:single},()=>{
  const html=fs.readFileSync(page);
  const sent=zlib.gzipSync(html,{level:6}).length;
  assert.ok(sent<700*1024,'gzip '+sent+' bytes');
  // Small icons stay inline; a battlefield or sprite must not slip back into the page.
  const inline=[...html.toString('utf8').matchAll(/data:(?:image|font|audio)\/[a-z0-9+.-]+;base64,([A-Za-z0-9+/=]+)/g)].map(m=>m[1].length);
  assert.ok(Math.max(...inline)<16*1024,'largest inline file '+Math.max(...inline)+' base64 bytes');
});

test('서비스 워커 목록과 게임이 가리키는 원화 파일이 배포 폴더와 일치한다',{skip:noWorker},()=>{
  const root=path.dirname(page),worker=fs.readFileSync(path.join(root,'sw.js'),'utf8');
  const release=JSON.parse(/const RELEASE=(\{.*?\});/.exec(worker)[1]);
  const onDisk=[];
  (function walk(dir){for(const n of fs.readdirSync(dir)){const f=path.join(dir,n);fs.statSync(f).isDirectory()?walk(f):onDisk.push(path.relative(root,f).split(path.sep).join('/'));}})(path.join(root,'assets'));
  assert.deepEqual(release.assets,onDisk.sort());
  const game=openGame(),wanted=game.read('OfflineArt.wanted()');
  // 46 actors, 40 authored fields, the shared first field, three regional fallbacks, seven title layers, 19 large faces of the leaders, three packs of recordings
  // and 37 jointed bodies of the great foes.
  assert.equal(wanted.length,159);
  for(const source of wanted){assert.ok(release.assets.includes(source),source);assert.ok(artBytes(source).length>0);}
  // Besides the artwork there are only the home-screen icon, the heading font and the five scripts that run after the page (the staging of the skills, the bodies in motion, the sounds of the great foes, the study text, the closing scroll).
  assert.deepEqual(release.assets.filter(name=>!wanted.includes(name)).map(name=>name.replace(/\.[0-9a-f]{10}/,'')),['assets/app-icon.png','assets/arts-scene.js','assets/boss-acts.js','assets/foe-sounds.js','assets/herb-efficacy.js','assets/herbs/saenggang.webp','assets/homeward.js','assets/seogwan.woff2']);
  // The worker must at least parse and register its three handlers.
  const heard=[];
  vm.runInNewContext(worker,{self:{registration:{scope:'https://example.test/game/'},location:{origin:'https://example.test'},addEventListener:type=>heard.push(type)},URL,caches:{},fetch(){},setTimeout});
  assert.deepEqual(heard,['install','activate','fetch']);
});

test('파일로 열거나 서비스 워커가 없는 환경에서는 내려받기를 시작하지 않는다',()=>{
  const game=openGame();
  assert.equal(game.run('OfflineArt.start()'),false);
  game.run("window.location={protocol:'file:'};window.fetched=0;window.fetch=()=>{fetched++;return Promise.resolve({arrayBuffer(){}})}");
  assert.equal(game.run('OfflineArt.start()'),false);
  assert.equal(game.run('fetched'),0);
  // Pages without worker support still warm the battlefield in view, and nothing else.
  game.run("window.location={protocol:'https:'}");
  assert.equal(game.run('OfflineArt.start()'),false);
  assert.equal(game.run('fetched'),single?0:1);
});

test('한 파일 오프라인판은 원화를 모두 품고 같은 게임으로 실행된다',{skip:noWorker},()=>{
  const out=path.join(fs.mkdtempSync(path.join(require('node:os').tmpdir(),'boncho-')),'offline.html');
  execFileSync('python3',['scripts/build.py','--single',out]);
  const html=fs.readFileSync(out,'utf8');
  assert.doesNotMatch(html,/["(]assets\/[a-z0-9/-]+\.[0-9a-f]{10}\./);
  const field=fs.readFileSync('src/assets/fields/baekdu-3.webp').toString('base64');
  assert.ok(html.includes('data:image/webp;base64,'+field));
  assert.ok(html.includes('data:font/woff2;base64,'));
  fs.rmSync(path.dirname(out),{recursive:true});
});

test('글로 묶어 보낸 처방 재료표는 게임이 읽지 않는 번호만 빼고 원본 기록과 똑같이 풀린다',{skip:noWorker&&!single},()=>{
  const html=fs.readFileSync(page,'utf8');
  const block=/id="hanyak-reference-data">([\s\S]*?)<\/script>/.exec(html)[1],reader=/<script>(const HanyakReferenceData=[\s\S]*?)<\/script>/.exec(html)[1];
  const entries=vm.runInNewContext(reader+';JSON.stringify(HanyakReferenceData.entries)',{document:{getElementById:()=>({textContent:block})}});
  assert.deepEqual(JSON.parse(entries),JSON.parse(fs.readFileSync('src/data/formulas.json','utf8')).map(({id,...entry})=>entry));
});

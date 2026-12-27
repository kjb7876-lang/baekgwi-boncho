'use strict';
// The everyday screens show the field and the gate; reading rooms wait on a folded shelf.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {openGame}=require('./game-runtime.cjs');

test('처방 맡기기 한 번이면 무료로 묻고 유력한 처방을 봉인해 날씨로 넘어간다',()=>{
  const game=openGame();
  const gold=game.run('S.gold');
  assert.equal(game.run('Rx.entrust()'),true);
  assert.equal(game.run('S.day.stage'),'weather');
  assert.ok(game.run('!!S.day.formula&&!!Rx.data[S.day.formula.base]'));
  assert.equal(game.run('S.gold'),gold,'첫 질문은 무료');
  assert.equal(game.run('Rx.entrust()'),false,'봉인한 뒤에는 다시 하지 않는다');
});

test('직접 고른 처방이 있으면 맡기기는 그 처방을 그대로 봉인한다',()=>{
  const game=openGame();
  const pick=game.run("Object.keys(Rx.data).find(n=>!Rx.data[n].referenceOnly)");
  game.run("Rx.writeDraft('base','"+pick+"')");
  assert.equal(game.run('Rx.entrust()'),true);
  assert.equal(game.run('S.day.formula.base'),pick);
});

test('운영 메뉴는 놀이 방을 먼저 보이고 약장·전탕실·의서·총람·배움첩은 접힌 서재에 둔다',()=>{
  const game=openGame();
  game.run('S.meta.stepUnlock=false');
  const html=game.run('MobilePlay.panelMarkup()');
  const [main,shelf]=html.split('<details');
  assert.ok(shelf,'서재가 있다');
  for(const k of ['atlas','heroes','fusion','market','research'])assert.match(main,new RegExp('op-'+k),k);
  for(const k of ['store','brew','books','catalogue','learning']){assert.doesNotMatch(main,new RegExp('op-'+k),k);assert.match(shelf,new RegExp('op-'+k),k);}
});

test('서재 방이 열리는 날에는 새로 열림 카드와 내일 열림 예고를 띄우지 않는다',()=>{
  const game=openGame();
  for(const k of ['store','books','catalogue'])assert.equal(game.run("Unlocks.quiet('"+k+"')"),true,k);
  game.run('S.wave=5');
  assert.doesNotMatch(game.run('Unlocks.upcoming()'),/약장|의서/);
  assert.equal(game.run("Unlocks.open('books')"),false);
  game.run('S.wave=6');
  assert.equal(game.run("Unlocks.open('books')"),true,'날이 되면 문은 그대로 열린다');
});

test('게임 이름은 원작 한약BANG!이고 속편 숫자가 붙지 않는다',()=>{
  const read=f=>fs.readFileSync(path.resolve(f),'utf8');
  for(const f of ['src/shell.html','src/title.js','src/about.js','src/privacy.html','app/capacitor.config.json','app/android/app/src/main/res/values-ko/strings.xml','README.md']){
    assert.doesNotMatch(read(f),/BANG!(<\/span>)? ?2|외전/,f);
  }
  assert.match(read('dist/index.html'),/<title>[^<]*한약BANG![^<2]*<\/title>/);
});

test('스토어와 기기에 보이는 앱 이름은 백귀본초이고 게임 안 로고만 한약BANG!이다',()=>{
  const read=f=>fs.readFileSync(path.resolve(f),'utf8');
  assert.equal(JSON.parse(read('app/capacitor.config.json')).appName,'백귀본초');
  assert.match(read('app/android/app/src/main/res/values-ko/strings.xml'),/"app_name">백귀본초</);
  for(const f of ['app/android/app/src/main/res/values/strings.xml','app/android/app/src/main/res/values-ko/strings.xml'])assert.doesNotMatch(read(f),/BANG/,f);
  assert.match(read('dist/index.html'),/name="application-name" content="백귀본초"/);
  assert.match(read('dist/privacy.html'),/<h1>백귀본초 개인정보처리방침/);
  assert.match(read('src/title.js'),/alt="한약BANG!"/);
});

test('넓은 화면의 새벽도 맡기기 단추가 먼저이고 서찰은 접혀 있다가 한 번 물으면 펼쳐진다',()=>{
  const game=openGame();
  game.run('Daybook.board(true)');
  const bench=()=>game.run("document.getElementById('dayWorkbench').innerHTML");
  assert.match(bench(),/Rx\.entrust\(\)[\s\S]*<details class="rx-byhand">/);
  assert.doesNotMatch(bench(),/배움첩/);
  assert.match(game.run('FirstDay.step().todo'),/처방 맡기고 밭으로/);
  assert.match(game.run("document.getElementById('navButtons').innerHTML"),/data-menu="operations"[\s\S]*약방 서재/);
  game.run('Rx.reconfirm()');game.run('Daybook.board(true)');
  assert.doesNotMatch(bench(),/rx-byhand/);
});

test('맡기기는 스무 판 열닷새 동안 막히지 않고 엽전을 쓰지 않으며 대부분 65점을 넘긴다',()=>{
  const game=openGame();
  const r=JSON.parse(game.run(`(()=>{let n=0,sealed=0,paid=0,good=0;
    for(let s=1;s<=20;s++)for(let w=1;w<=15;w++){n++;S.seed=s*7919;S.wave=w;S.phase='prep';S.gold=500;Daybook.reset();
      if(Rx.entrust()&&S.day.formula){sealed++;if(S.day.formula.score>=65)good++;}if(S.gold<500)paid++;}
    return JSON.stringify({n,sealed,paid,good});})()`));
  assert.equal(r.sealed,r.n);assert.equal(r.paid,0);
  assert.ok(r.good/r.n>.85,'65점 이상 '+r.good+'/'+r.n);
});

'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {openGame}=require('./game-runtime.cjs');

test('게임 정보 화면은 개인정보를 모으지 않는다는 안내와 출처를 보여 준다',()=>{
  const game=openGame();
  game.run("openPanel('about')");
  assert.equal(game.read('activePanel'),'about');
  const html=game.read("panelContent('about')");
  assert.ok(html.includes('개인정보'));
  assert.ok(html.includes('서버로 보내지 않습니다'));
  assert.ok(html.includes('SIL Open Font License'));
  assert.ok(html.includes('창작 설정'));
  assert.ok(game.read("describeSettings()").includes("openPanel('about')"));
});

test('시험용 자동화 해금 버튼은 브라우저판에만 있고 안드로이드판에서는 숨는다',()=>{
  const web=openGame();
  assert.ok(web.read('describeSettings()').includes('시험용 자동화 해금'));
  const app=openGame();
  app.run('window.Capacitor={isNativePlatform:()=>true}');
  assert.equal(app.read('About.isApp()'),true);
  assert.ok(!app.read('describeSettings()').includes('시험용 자동화 해금'));
});

test('안드로이드 뒤로 버튼: 열린 창을 먼저 닫고, 첫 화면에서는 두 번 눌러야 닫힌다',()=>{
  const game=openGame();
  game.run("openPanel('settings')");
  assert.equal(game.read('HanyakBack()'),true);
  assert.equal(game.read('activePanel'),'');
  game.run('Date.now=()=>10000');
  assert.equal(game.read('HanyakBack()'),true,'first press only warns');
  game.run('Date.now=()=>11000');
  assert.equal(game.read('HanyakBack()'),false,'second press within two seconds closes');
  game.run('Date.now=()=>20000');
  assert.equal(game.read('HanyakBack()'),true,'a late press warns again');
});

test('배포 폴더에 스토어용 공개 개인정보처리방침이 함께 나간다',()=>{
  const html=fs.readFileSync('dist/privacy.html','utf8');
  assert.ok(html.includes('개인정보처리방침'));
  assert.ok(html.includes('모으지 않고'));
  assert.ok(!/<script/i.test(html));
});

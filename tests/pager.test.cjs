'use strict';
const test=require('node:test');
const assert=require('node:assert');
const fs=require('node:fs');
const {openGame}=require('./game-runtime.cjs');

test('쪽 넘김은 폰 세로 화면에서만 켜지고, 넓은 화면에서는 예전처럼 스크롤한다',()=>{
  const game=openGame();
  assert.strictEqual(game.run('Pager.active()'),false);
  // Without page mode a coach pointing at a card falls back to scrolling to it.
  assert.strictEqual(game.run('MobilePlay.reveal(document.getElementById("dailyWorkspace"))'),false);
  game.run("Daybook.begin('camp');refresh()");
  assert.strictEqual(game.run('Pager.count()'),1);
});

test('밭 수확 쪽은 달력 줄을 접고 판이 남는 높이를 모두 쓴다',()=>{
  const css=fs.readFileSync('src/pager.css','utf8'),js=fs.readFileSync('src/mobile.js','utf8');
  assert.match(css,/body\[data-pager\]\[data-stage=harvest\] \.dayBanner\{display:none\}/);
  assert.match(css,/#board\{aspect-ratio:auto;[^}]*height:var\(--board-h/);
  assert.match(js,/--board-h/);
});

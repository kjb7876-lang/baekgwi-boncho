'use strict';
// 저사양 휴대폰(사용자 12-11 "개도국 저사양폰 무료광고겜"): 오래된 WebView 안내, 메모리 2GB 이하·느린 전투에서 절전 화면 자동, 직접 고른 설정은 그대로.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {openGame}=require('./game-runtime.cjs');
const page=process.env.GAME_HTML||path.resolve('dist/index.html');

function combat(game,gapMs,seconds){
  game.run("Battle.draw=()=>{};S.phase='combat';userPaused=false");
  for(let t=0;t<=seconds*1000;t+=gapMs)game.run('MobilePlay.draw('+(1000+t)+')');
  return game.read('({graphics:S.meta.graphics,auto:!!S.meta.graphicsAuto})');
}

test('메모리 2GB 이하 기기는 처음부터 절전 화면이고, 설정 줄에 기기에 맞춘 것이라고 보인다',()=>{
  const weak=openGame({navigator:{deviceMemory:2}});
  assert.equal(weak.read('S.meta.graphics'),'economy');assert.equal(weak.read('S.meta.graphicsAuto'),true);
  assert.match(weak.read('describeSettings()'),/절전 · 30프레임 \(기기에 맞춤\)/);
  const big=openGame({navigator:{deviceMemory:8}});assert.notEqual(big.read('S.meta.graphics'),'economy');
});

test('전투가 3초 넘게 25프레임 밑으로 떨어지면 절전 화면으로 바꾸고, 60프레임이면 그대로 둔다',()=>{
  assert.deepEqual(combat(openGame(),60,4),{graphics:'economy',auto:true});
  assert.notEqual(combat(openGame(),16,4).graphics,'economy');
});

test('낮 무대가 화면을 채우고 움직일 때도 느리면 절전 화면으로 바꾼다',()=>{
  const game=openGame();
  game.run("Battle.draw=()=>{};userPaused=false;S.phase='prep'");
  let ms=1000;const run=()=>{for(const end=ms+4000;ms<=end;ms+=60)game.run('MobilePlay.draw('+ms+')');return game.read('S.meta.graphics');};
  assert.notEqual(run(),'economy','the old page is left alone');
  game.run("DayStage.active=()=>'camp'");
  assert.equal(run(),'economy');
});

test('절전을 직접 고른 사람은 느린 기기에서도 그대로 둔다',()=>{
  const game=openGame({navigator:{deviceMemory:8}});
  game.run('MobilePlay.setGraphics();MobilePlay.setGraphics()');
  assert.equal(game.read('S.meta.graphicsChosen'),true);
  assert.notEqual(combat(game,60,4).graphics,'economy');
  const weak=openGame({navigator:{deviceMemory:1}});weak.run('MobilePlay.setGraphics()');
  assert.equal(weak.read('S.meta.graphics'),'auto');weak.run('MobilePlay.reset()');assert.equal(weak.read('S.meta.graphics'),'auto','a later reset keeps the choice');
});

test('배포본은 게임 코드보다 먼저 오래된 WebView를 검사해 빈 화면 대신 업데이트 안내를 띄운다',()=>{
  const html=fs.readFileSync(page,'utf8'),i=html.indexOf('<script id="old-webview-guard">');
  assert.ok(i>0&&i<html.indexOf('<script',i+10),'the guard is the first script');
  const code=html.slice(i,html.indexOf('</script>',i)).replace(/^<script[^>]*>/,'');
  const run=fn=>{const kids=[];const doc={body:{appendChild:n=>kids.push(n)},getElementById:()=>null,
    createElement:t=>({tagName:t,style:{},setAttribute(){},appendChild(c){(this.kids||(this.kids=[])).push(c);}}),addEventListener:(k,f)=>{if(k==='DOMContentLoaded')f();}};
    const w={navigator:{language:'ko-KR'},addEventListener(){},Function:fn};vm.runInNewContext(code,{window:w,document:doc,Object});return {w,kids};};
  const modern=run(Function);assert.equal(modern.w.HANYAK_OLD_WEBVIEW,false);assert.equal(modern.kids.length,0);
  const old=run(function(){throw new SyntaxError('Unexpected token ?');});assert.equal(old.w.HANYAK_OLD_WEBVIEW,true);
  assert.match(old.kids[0].kids[0].textContent,/WebView/);assert.equal(old.kids[0].kids[1].href,'https://play.google.com/store/apps/details?id=com.google.android.webview');
});

test('처방·품목 자료(약 1.7MB)는 JS로 컴파일하지 않고 JSON 블록에서 한 번 읽는다',()=>{
  const html=fs.readFileSync(page,'utf8'),open='<script type="application/json" id="hanyak-reference-data">';
  const at=html.indexOf(open);assert.ok(at>0,'data block present');assert.equal(html.indexOf(open,at+1),-1,'only once');
  const data=JSON.parse(html.slice(at+open.length,html.indexOf('</script>',at)));
  assert.ok(data.entries.rows.length>100&&data.productIndex.rows>100&&data.base18.length>0);
  assert.doesNotMatch(html,/<script>const HanyakReferenceData=\{/,'no JavaScript object literal copy');
  const reader=html.indexOf("const HanyakReferenceData=JSON.parse(document.getElementById('hanyak-reference-data').textContent);");
  assert.ok(reader>at&&reader<html.indexOf('const MateriaCatalogue='),'parsed after the block and before the catalogue');
});

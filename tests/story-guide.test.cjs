'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginNight,advanceNight}=require('./support.cjs');

test('첫날 길잡이는 단계마다 다음에 누를 곳을 알려 주고 둘째 날 새벽에 끝난다',()=>{
  const game=openGame();
  assert.equal(game.run('FirstDay.visible()'),true);
  assert.match(game.run('FirstDay.step().todo'),/묻기/);
  game.run("S.day.scoutNotes={neighbor:'복통'}");
  assert.match(game.run('FirstDay.step().todo'),/처방 후보/);
  game.run("S.day.draft={base:'당귀수산'}");
  assert.match(game.run('FirstDay.step().todo'),/이 처방으로 결정/);
  const stages={weather:/윷 던지기/,harvest:/같은 약재 셋/,camp:/오늘 밤 약첩/,night:/질병귀를 눌러/};
  for(const [stage,want] of Object.entries(stages)){
    game.run("S.day.stage='"+stage+"'");
    assert.match(game.run('FirstDay.step().todo'),want,stage);
  }
  game.run("S.day.stage='intel';S.wave=2;S.cleared=1;S.meta.best=1");
  assert.equal(game.run('FirstDay.step().last'),true);
  game.run('FirstDay.dismiss()');
  assert.equal(game.run('FirstDay.visible()'),false);
  game.run('S.wave=1;FirstDay.toggle()');
  assert.equal(game.run('FirstDay.visible()'),true,'설정에서 다시 켤 수 있다');
});

test('첫날 길잡이의 할 일은 한 줄로 짧고 이유는 접혀 있다',()=>{
  const game=openGame();
  for(const stage of ['intel','weather','harvest','camp','night']){
    game.run("S.day.stage='"+stage+"'");
    const todo=game.run('FirstDay.step().todo').replace(/<[^>]+>/g,'');
    assert.ok(todo.length<=34,stage+' 할 일이 깁니다: '+todo);
    const html=game.run('FirstDay.markup()');
    assert.match(html,/<details class="fdWhy"><summary>왜 하나요\?<\/summary>/,stage);
  }
});

test('이미 밤을 넘겨 본 사람이 새 도전을 시작하면 길잡이가 저절로 뜨지 않는다',()=>{
  const game=openGame();
  game.run('S.meta.best=7');
  assert.equal(game.run('FirstDay.visible()'),false);
  assert.equal(game.run('FirstDay.markup()'),'');
});

test('열한 지역의 우두머리와 열흘 보스는 모두 등장 대사와 퇴장 기록을 가진다',()=>{
  const game=openGame();
  const names=game.read('[...CampaignBook.nodes.map(n=>n.boss),...Battle.bosses.map(b=>b.name)]');
  assert.equal(names.length,16);
  for(const name of names){
    const line=game.read('BossLines.lines['+JSON.stringify(name)+']');
    assert.ok(line?.enter&&line?.fall,name+' 대사');
  }
  assert.deepEqual(Object.keys(game.read("BossLines.lines['백귀무당'].phase")),['2','3']);
});

test('솔재현의 첫 밤에는 귀약수가 한 번 말하고 쓰러지면 수비 일지에 기록이 남는다',()=>{
  const game=openGame();
  beginNight(game);
  game.run('S.wall=S.maxWall=100000');
  const heard=[];
  for(let i=0;i<400&&game.run('S.phase')==='combat';i++){
    game.run('tick(.25)');
    const said=game.read('S.battle?.said||null');
    if(said&&!heard.some(h=>h.kind===said.kind))heard.push(said);
  }
  assert.deepEqual(heard.map(h=>h.kind),['enter','fall']);
  assert.match(heard[0].name,/귀약수$/);
  assert.equal(heard[0].text,game.run("BossLines.lines['당귀 귀약수'].enter"));
  const banners=game.read("$('fieldVfx').children.filter(e=>String(e.className).startsWith('bossLine')).length");
  assert.equal(banners,2);
});

test('본초 카드는 첫 줄에 쓰는 부위와 분류를 조사에 맞춰 풀어 쓴다',()=>{
  const game=openGame();
  const page=name=>game.run("StudyUI.open();StudyUI.herbChoice(Object.keys(StudyHerbs).indexOf('"+name+"'));StudyUI.panel()");
  assert.match(page('당귀'),/당귀는 뿌리를 약으로 씁니다\. 학습자료에서는 보익약 가운데 보혈로 분류합니다\./);
  assert.match(page('홍화'),/홍화는 관상화\(통 모양의 낱꽃\)를 약으로 씁니다\./);
  assert.match(page('진피'),/진피는 잘 익은 열매의 껍질을 약으로 씁니다\. 학습자료에서는 이기약으로 분류합니다\./);
});

test('운영 메뉴는 날마다 차례로 열리고 설정에서 한 번에 열 수 있다',()=>{
  const game=openGame();
  const doors=()=>game.read("MobilePlay.panelMarkup().match(/openPanel\\(&quot;(\\w+)/g).map(s=>s.split(';')[1])");
  const day1=doors();
  for(const k of ['heroes','market','fusion','research','auto','store','farm'])assert.ok(!day1.includes(k),k+' 첫날에는 닫힘');
  for(const k of ['atlas','brew','learning','settings'])assert.ok(day1.includes(k),k+' 첫날부터 열림');
  assert.match(game.run('MobilePlay.panelMarkup()'),/둘째 날에 열림/);
  game.run('S.wave=2');
  assert.ok(doors().includes('formation')&&!doors().includes('market'),'약재 거래는 일곱째 날');
  // 엽전으로 고르는 고용은 상인(장터)과 같은 날 열린다. 그 전에는 저녁 자동 징집만 있다.
  assert.ok(!doors().includes('heroes'),'상인 고용은 일곱째 날');
  game.run('S.wave=7');assert.ok(doors().includes('market')&&doors().includes('heroes'));game.run('S.wave=2');
  assert.equal(game.run('Unlocks.open("auto")'),false);
  game.run('Unlocks.toggle()');
  assert.equal(game.run('Unlocks.open("auto")'),true);
  assert.equal(doors().length,15);
  // The day's own flow still reaches the formula shelf on the first day.
  game.run('S.wave=1;Unlocks.toggle();RxLibrary.open("base")');
  assert.equal(game.run('activePanel'),'catalogue');
});

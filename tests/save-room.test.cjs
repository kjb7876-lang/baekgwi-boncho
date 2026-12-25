'use strict';
// 저장 칸 셋, 바로 전 판, 처음부터 하기: 판을 바꾸는 일은 언제나 되돌릴 수 있어야 한다.
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginHarvest,beginNight}=require('./support.cjs');
const AUTO='hanyakbang2_sinsa_auto_v2',SLOT='hanyakbang2_sinsa_slot_v2',BEFORE='hanyakbang2_sinsa_before_import_v2';
const saved=(game,key)=>JSON.parse(game.storage.get(key)??'null');
const played=(day,gold)=>`S.wave=${day};S.cleared=${day-1};S.meta.best=${day-1};S.gold=${gold};refresh()`;

test('예전 수동 저장은 첫째 칸에 그대로 보이고 불러와진다',()=>{
  const old=openGame();old.run(played(9,321));
  const storage=new Map([[SLOT,JSON.stringify(old.read('S'))]]);
  const game=openGame({storage,seed:5});
  assert.match(game.run('SaveRoom.view()'),/첫째 칸[\s\S]*아홉째 날[\s\S]*321냥/);
  assert.equal(game.run('SaveRoom.load(0)'),true);
  assert.equal(game.run('S.gold'),321);assert.equal(saved(game,AUTO).gold,321);
});

test('칸 셋은 서로 덮어쓰지 않고, 불러온 판에는 저장 시각이 섞이지 않는다',()=>{
  const game=openGame();
  for(let n=0;n<3;n++){game.run(played(n+4,100*(n+1)));assert.equal(game.run('SaveRoom.store('+n+')'),true);}
  for(let n=0;n<3;n++){
    assert.equal(game.run('SaveRoom.load('+n+')'),true);
    assert.equal(game.run('S.gold'),100*(n+1));assert.equal(game.run('S.wave'),n+4);assert.equal(game.run('"savedAt" in S'),false);
  }
  assert.ok(Number.isFinite(saved(game,SLOT).savedAt));
  assert.equal(game.run('SaveRoom.load("before")'),false,'저장된 판만 오갔으니 남길 판이 없었다');
});

test('찬 칸에 저장하거나 판을 바꿀 때는 한 번 묻는다',()=>{
  const game=openGame();game.run(played(4,50)+';SaveRoom.store(0);openPanel("saves")');
  const view=()=>game.run('SaveRoom.view()');
  assert.match(view(),/ask\(&quot;save&quot;,0\)/);assert.match(view(),/store\(1\)/,'빈 칸은 바로 저장한다');
  game.run('S.gold=60;SaveRoom.ask("save",0)');assert.match(view(),/덮어쓰기/);assert.equal(saved(game,SLOT).gold,50);
  game.run('SaveRoom.ask("load",0)');assert.match(view(),/바로 전 판/);assert.match(view(),/이 판 열기/);
  game.run('closePanel();openPanel("saves")');assert.doesNotMatch(view(),/덮어쓰기|이 판 열기/);
});

test('저장하지 않은 판은 불러오기 뒤에도 바로 전 판에서 되찾고, 다시 맞바꿀 수 있다',()=>{
  const game=openGame();game.run(played(5,500)+';SaveRoom.store(0);'+played(8,800));
  game.run('SaveRoom.load(0)');assert.equal(saved(game,BEFORE).gold,800);
  game.run('SaveRoom.load("before")');assert.equal(game.run('S.gold'),800);
  game.run('SaveRoom.load(0)');assert.equal(saved(game,BEFORE).gold,800,'되찾은 판은 다른 칸에 없으니 또 남긴다');
});

test('모두 비우고 처음부터 하면 성장까지 비우고 기기 설정과 전 판만 남는다',()=>{
  const game=openGame();
  game.run(played(12,1200)+";S.meta.facilities={wall:3};S.meta.campaign.record=['soljae','ferry'];S.meta.mute=true;S.meta.graphics='economy';S.meta.graphicsChosen=true");
  assert.equal(game.run('SaveRoom.begin(false)'),true);
  assert.deepEqual(game.read('[S.wave,S.cleared,S.gold,S.meta.best,S.maxWall]'),[1,0,90,0,100]);
  assert.equal(game.run('S.meta.campaign.record.length'),0);
  assert.deepEqual(game.read('[S.meta.mute,S.meta.graphics,S.meta.graphicsChosen]'),[true,'economy',true]);
  assert.equal(saved(game,AUTO).wave,1);assert.equal(saved(game,BEFORE).wave,12);
  // A first morning that nobody played must not push the twelfth day off the shelf.
  game.run("if(!$('chronicleWrap').hidden)closeChronicle()");
  game.run('SaveRoom.begin(false)');assert.equal(saved(game,BEFORE).wave,12);
  game.run('SaveRoom.load("before")');
  assert.deepEqual(game.read('[S.wave,S.gold,S.meta.facilities.wall,S.meta.campaign.record.length]'),[12,1200,3,2]);
});

test('성장은 남기고 첫날부터 하면 시설과 되찾은 고을을 이어 간다',()=>{
  const game=openGame();game.run(played(12,1200)+";S.meta.facilities={wall:3};S.meta.campaign.record=['soljae','ferry']");
  assert.equal(game.run('SaveRoom.begin(true)'),true);
  assert.deepEqual(game.read('[S.wave,S.meta.facilities.wall,S.meta.campaign.record.length,S.meta.best]'),[1,3,2,11]);
  assert.equal(saved(game,BEFORE).wave,12);
});

test('밤과 수확을 불러오면 멈춘 채로 열리고, 그 밖의 때는 바로 이어진다',()=>{
  const night=openGame();beginNight(night);night.run('SaveRoom.store(0);SaveRoom.load(0)');
  assert.deepEqual(night.read('[S.phase,userPaused]'),['combat',true]);
  const field=openGame();beginHarvest(field);field.run('SaveRoom.store(0);SaveRoom.load(0)');
  assert.deepEqual(field.read('[S.day.stage,userPaused]'),['harvest',true]);
  const dawn=openGame();dawn.run('SaveRoom.store(0);SaveRoom.load(0)');assert.equal(dawn.run('userPaused'),false);
});

test('저장 공간이 막히면 하던 판을 지우지 않는다',()=>{
  const game=openGame();game.run(played(6,600));
  game.run("localStorage.setItem=()=>{throw Error('full')}");
  assert.equal(game.run('SaveRoom.store(0)'),false);
  assert.equal(game.run('SaveRoom.begin(false)'),false);assert.equal(game.run('S.gold'),600);
});

test('운영 메뉴, 설정, 멈춤 화면에서 저장과 처음부터 하기로 갈 수 있다',()=>{
  const game=openGame();
  assert.match(game.run('MobilePlay.panelMarkup()'),/op-saves/);
  for(const html of [game.run('describeSettings()'),game.run('SaveRoom.rest()')]){
    assert.match(html,/SaveRoom\.open\(\)/);assert.match(html,/SaveRoom\.fresh\(\)/);assert.match(html,/toTitle\(\)/);
  }
  game.run('SaveRoom.fresh()');assert.equal(game.run('activePanel'),'saves');
  assert.match(game.run('SaveRoom.view()'),/모두 비우고 처음부터[\s\S]*성장은 남기고 첫날부터/);
  game.run('SaveRoom.back()');assert.equal(game.run('activePanel'),'');
});

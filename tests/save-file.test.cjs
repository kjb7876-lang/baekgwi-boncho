'use strict';
// 세이브 파일: 한 기기에서 만든 글 파일을 다른 기기에서 열면 같은 판이 이어진다.
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginHarvest,beginNight}=require('./support.cjs');
const BEFORE='hanyakbang2_sinsa_before_import_v2';

test('파일로 저장한 판은 다른 기기에서 그대로 이어지고, 하던 판은 바로 전 판에 남는다',()=>{
  const pc=openGame();beginHarvest(pc);pc.run('S.gold=1234;S.inventory["당귀"]=9');
  assert.match(pc.run('SaveRoom.fileName()'),/^hanyakbang-day1-\d{8}-\d{4}\.txt$/);
  const text=pc.run('SaveRoom.fileText()'),was=pc.read('S');
  const phone=openGame({seed:7});phone.run('S.gold=55');
  // Windows editors may add a byte order mark and carriage returns.
  assert.equal(phone.run('SaveRoom.receive('+JSON.stringify('\ufeff'+text.replace(/\n/g,'\r\n'))+')'),true);
  assert.equal(phone.run('S.gold'),55,'열기 전에 먼저 묻는다');
  assert.match(phone.run('SaveRoom.view()'),/세이브 파일[\s\S]*1,234냥[\s\S]*이 판 열기/);
  assert.equal(phone.run('SaveRoom.openFile()'),true);
  assert.deepEqual(phone.read('[S.gold,S.inventory["당귀"],S.day.stage,"savedAt" in S]'),[1234,9,'harvest',false]);
  assert.deepEqual(phone.read('S.puzzle'),was.puzzle);
  assert.equal(JSON.parse(phone.storage.get(BEFORE)).gold,55);
});

test('밤 전투 중에 만든 파일도 이어진다',()=>{
  const pc=openGame();beginNight(pc);pc.run('for(let i=0;i<40;i++)tick(.05)');
  const foes=pc.run('S.battle.enemies.length'),phone=openGame({seed:3});
  phone.run('SaveRoom.receive('+JSON.stringify(pc.run('SaveRoom.fileText()'))+');SaveRoom.openFile()');
  assert.deepEqual(phone.read('[S.phase,S.battle.enemies.length,userPaused]'),['combat',foes,true]);
});

test('다른 파일, 잘린 파일, 더 새로운 게임의 파일은 하던 판을 건드리지 않는다',()=>{
  const game=openGame();game.run('S.gold=77');
  const good=game.run('SaveRoom.fileText()');
  const newer=game.run('SaveCode.encode({...S,revision:S.revision+1})');
  for(const bad of ['','사진이 아닌 글',good.slice(0,-400),newer])assert.equal(game.run('SaveRoom.receive('+JSON.stringify(bad)+')'),false);
  assert.equal(game.run('S.gold'),77);assert.equal(game.run('SaveRoom.openFile()'),false);
});

test('겉은 맞지만 속이 깨진 파일을 열면 하던 판으로 되돌아온다',()=>{
  const game=openGame();game.run('S.gold=77');
  const broken=game.run('SaveCode.encode({...S,gold:5})');
  game.run('SaveRoom.receive('+JSON.stringify(broken)+');const real=Journey.init;Journey.init=()=>{Journey.init=real;throw Error("broken")}');
  assert.equal(game.run('SaveRoom.openFile()'),false);
  assert.equal(game.run('S.gold'),77);
});

test('안드로이드판은 시스템 저장 창에 이름과 내용을 넘긴다',async()=>{
  const game=openGame();
  game.run("window.Capacitor={isNativePlatform:()=>true,nativePromise:(...a)=>{window.sent=a;return Promise.resolve({saved:true})}}");
  await game.run('SaveRoom.download()');
  const [plugin,method,data]=game.read('sent');
  assert.deepEqual([plugin,method],['SaveFile','save']);assert.match(data.name,/\.txt$/);assert.match(data.text,/HYB2\./);
});

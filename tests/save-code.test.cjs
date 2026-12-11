'use strict';
// 저장 코드(2026-12-11): 게임을 지우거나 기기를 바꿔도 진행을 글자 한 줄로 옮긴다.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {openGame}=require('./game-runtime.cjs');
const {beginHarvest}=require('./support.cjs');

test('저장 코드는 한글 약재 이름까지 그대로 옮기고, 새 기기에서 같은 판으로 이어진다',()=>{
  const from=openGame();beginHarvest(from);from.run('S.gold=1234;S.inventory["당귀"]=9');
  const code=from.run('SaveCode.encode(S)');
  assert.match(code,/^HYB2\.[A-Za-z0-9+/=]+$/);
  const snapshot=from.read('S');
  const to=openGame({seed:7});
  assert.notEqual(to.run('S.gold'),1234);
  // 메신저에 붙였다 가져오면 줄이 바뀌거나 앞뒤에 글이 붙는다
  const pasted='내 저장\n'+code.slice(0,40)+'\n'+code.slice(40)+'  ';
  assert.equal(to.run('importSaveCode('+JSON.stringify(pasted)+')'),true);
  assert.equal(to.run('S.gold'),1234);
  assert.equal(to.run('S.inventory["당귀"]'),9);
  assert.equal(to.run('S.day.stage'),'harvest');
  assert.deepEqual(to.read('S.puzzle'),snapshot.puzzle);
});
test('틀린 코드는 지금 판을 건드리지 않고, 바꾸기 전 판은 한 번 보관한다',()=>{
  const storage=new Map();const game=openGame({storage});game.run('S.gold=77;saveGame()');
  for(const bad of ['','HYB2.','HYB2.!!!!','아무 글','HYB2.'+Buffer.from('{"version":2}').toString('base64')])
    assert.equal(game.run('importSaveCode('+JSON.stringify(bad)+')'),false,bad);
  assert.equal(game.run('S.gold'),77);
  const other=openGame({seed:9});other.run('S.gold=500');const code=other.run('SaveCode.encode(S)');
  assert.equal(game.run('importSaveCode('+JSON.stringify(code)+')'),true);
  assert.equal(game.run('S.gold'),500);
  assert.equal(JSON.parse(storage.get('hanyakbang2_sinsa_before_import_v2')).gold,77);
  assert.equal(JSON.parse(storage.get('hanyakbang2_sinsa_auto_v2')).gold,500,'the new game is saved at once');
});
test('설정 화면에 저장 코드 복사와 붙여 넣기 칸이 있다',()=>{
  const game=openGame();const html=game.run('describeSettings()');
  assert.match(html,/showSaveCode\(\)/);assert.match(html,/id="saveCodeIn"/);assert.match(html,/importSaveCode\(saveCodeBox\(\)\)/);
  const shell=fs.readFileSync(path.join(__dirname,'../src/shell.html'),'utf8');
  assert.ok(shell.indexOf('src/save-code.js')<shell.indexOf('src/main.js'));
});

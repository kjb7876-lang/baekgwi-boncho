'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const {openGame}=require('./game-runtime.cjs');

// Reference data and study cards quote real formularies and product names, so they are left out.
const skip=new Set(['data','study','assets']);
function sources(dir){
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(f=>f.isDirectory()?skip.has(f.name)?[]:sources(path.join(dir,f.name)):/\.(js|css|html)$/.test(f.name)?[path.join(dir,f.name)]:[]);
}

test('부적·굿·무당 같은 주술 낱말이 게임 글에 남아 있지 않다',()=>{
  for(const file of sources('src')){
    const found=fs.readFileSync(file,'utf8').match(/부적|주술|무당|퇴마|결계|제단|저주|호신옥|봉인단/g);
    assert.equal(found,null,file+' '+found);
  }
  const labels=require('../src/data/sprite-art.json').map(e=>e.label).join();
  assert.doesNotMatch(labels,/무당|퇴마/);
});

test('말씀군관은 믿음 직업으로 묶이고, 예전 저장의 병사도 그대로 쓴다',()=>{
  const game=openGame();
  assert.deepEqual(game.read("Roster.heroes.exorcist.tags"),['믿음','약방','군관']);
  assert.ok(game.run("Roster.stats({type:'exorcist',star:1,slot:0,hp:1}).hp>0"));
});

test('옛 이름으로 저장된 결전의 밤을 이어도 귀약당주의 이름과 대사가 나온다',()=>{
  const game=openGame();
  game.run("S.battle.enemies=[{id:9,campaignFinal:true,boss:true,phase:2,name:'백귀무당',speaks:'백귀무당',trait:'계약 두 겹',hp:5,maxHp:9}];Campaign.init(true)");
  const e=game.read('S.battle.enemies[0]');
  assert.equal(e.name,'귀약당주');assert.equal(e.speaks,'귀약당주');
  assert.match(e.trait,/축귀/);
  game.run('S.battle.said=null;BossLines.fall(S.battle,S.battle.enemies[0])');
  assert.match(game.run('S.battle.said.text'),/당주의 머리가/);
});

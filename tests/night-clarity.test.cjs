'use strict';
// 밤을 글자 없이 읽기(그림말 예고, 병 하나, 한 줄 안내)와 공정한 보스 술법(피해 상한, 3초 예고, 어느 술법이든 같은 크기의 값).
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {openGame}=require('./game-runtime.cjs');
const {beginNight}=require('./support.cjs');

const on=day=>{const g=openGame();g.run('S.cleared='+(day-1)+';nextWave()');beginNight(g);return g;};
const source=f=>fs.readFileSync(path.resolve('src',f),'utf8');

test('성문을 치는 술법은 여느 것이 성문의 12%, 가장 센 것도 25%를 넘지 않는다',()=>{
  const g=openGame();
  for(const key of Object.keys(g.read('Duel.styles')))for(let rank=1;rank<=5;rank++){
    const bite=m=>g.run(`Duel.bite({boss:true,key:'${key}',rank:${rank},move:'${m}'})`);
    assert.ok(bite('curse')>=.08&&bite('curse')<=.12+1e-9,key+rank+' curse '+bite('curse'));
    assert.ok(bite('last')>=.2&&bite('last')<=.25+1e-9,key+rank+' last '+bite('last'));
    assert.ok(bite('art')>=.08&&bite('art')<=.12+1e-9,key+rank+' art '+bite('art'));
    assert.equal(bite('slam'),0,'병사를 치는 것은 성문을 건드리지 않는다');
  }
  for(const how of ['common','own','gate'])assert.ok(g.run(`Arts.rule.bite.${how}`)<=g.run('Arts.rule.bite.top'));
});

test('약첩이 모자란 밤에도, 어느 난이도에서도 상한은 지켜진다',()=>{
  for(const tier of ['story','standard','hard']){
    const g=on(20);g.run(`S.difficulty='${tier}';S.wall=S.maxWall=1000;S.battle.wardHP=0;S.battle.wardTime=0;S.battle.wallDamage=0;S.battle.doses={fed:0,hungry:9}`);
    const e="{boss:true,key:'charge',rank:5,move:'last',phase:3,x:600,y:250,hp:1,maxHp:1,id:9}";
    const lost=g.run(`(()=>{const was=S.wall;Battle.curse(Duel.bite(${e}),Duel.rule.top.last);return was-S.wall;})()`);
    assert.ok(lost>0&&lost<=250+1,tier+' '+lost);
  }
});

test('끊지 못한 술법은 무엇이든 성문을 조금 깎고, 그 값은 정해진 하나뿐이다',()=>{
  const g=openGame(),kinds=[...new Set([...Object.values(g.read('Arts.SKIN')),...Object.values(g.read('Arts.LORDS'))].flat().map(a=>a[0]))];
  assert.equal(kinds.length,30);
  const first=kinds.map(k=>g.run(`Arts.bite({grade:1,artNo:0,move:'${k}'})`));
  assert.deepEqual([...new Set(first)].sort(),[g.run('Arts.rule.bite.common'),g.run('Arts.rule.bite.gate')].sort());
  // 가장 비싼 것도 가장 싼 것의 세 배까지다.
  assert.ok(g.run('Arts.rule.bite.gate/Arts.rule.bite.common')<=3+1e-9);
});

test('모든 예고는 3초를 넘게 보이고, 성문 막대는 그동안 깎일 몫을 미리 보여 준다',()=>{
  const g=on(17);
  for(const w of [...Object.values(g.read('Arts.rule.wind')),...Object.values(g.read('Duel.rule.wind'))])assert.ok(w>=3,String(w));
  g.run(`S.battle.enemies.length=0;globalThis.e={hp:10,maxHp:10,grade:1,artNo:0,move:'rush',channel:2,x:500,y:250};S.battle.enemies.push(e)`);
  assert.ok(g.run('Battle.omen()')>0);
  g.run('e.channel=0');assert.equal(g.run('Battle.omen()'),0);
});

test('성문 막대의 예고는 막지 못했을 때 실제로 깎이는 몫과 같다',()=>{
  for(const tier of ['story','standard','hard'])for(const hungry of [0,9])for(const ward of [0,40,900])for(const [hurt,falls] of [[0,0],[700,3]]){
    const g=on(17),where=[tier,hungry,ward,hurt].join();
    g.run(`S.difficulty='${tier}';S.meta.falls=${falls};S.maxWall=1000;S.wall=1000-${hurt}/2;Object.assign(S.battle,{wallDamage:${hurt},wardHP:${ward},wardTime:${ward?9:0},doses:{fed:9-${hungry},hungry:${hungry}}})`);
    g.run(`S.battle.enemies.length=0;globalThis.e={boss:true,key:'charge',rank:2,move:'last',phase:3,hp:9,maxHp:9,channel:2,x:500,y:250};S.battle.enemies.push(e)`);
    const told=g.run('Battle.omen()*S.maxWall'),lost=g.run('Battle.curse(Duel.bite(e),Duel.rule.top.last)');
    assert.ok(Math.abs(told-lost)<1e-6,where+' 예고 '+told+' 실제 '+lost);
  }
});

test('성문을 깎지 않는 공격은 한 점도 깎지 않는다',()=>{
  const g=on(17);g.run('S.battle.wardHP=0;S.battle.wardTime=0');assert.equal(g.run('Battle.curse(0,.12)'),0);
});

test('술법마다 그림말이 있고, 병사 머리 위에는 가장 무거운 병 하나만 뜬다',()=>{
  const g=openGame(),signs=g.read('ArtsScene.signs'),glyphs=g.read('ArtsScene.glyphs');
  for(const [kind] of [...Object.values(g.read('Arts.SKIN')),...Object.values(g.read('Arts.LORDS'))].flat())assert.ok(glyphs.includes(signs[kind]),kind);
  for(const m of Object.keys(g.read('Duel.rule.wind')))assert.ok(glyphs.includes(signs[m]),m);
  const ail=u=>g.run(`(ArtsScene.ailment(${JSON.stringify(u)},{enemies:[],elapsed:0,tiredUntil:5},true)||[])[0]`);
  assert.equal(ail({uid:1,_bound:2,_bondage:'ice',_blaze:1,_hush:3}),'ice');assert.equal(ail({uid:1,_blaze:1,_hush:3}),'flame');
  assert.equal(ail({uid:1,_hush:3,_numb:3}),'mute');assert.equal(ail({uid:1}),'down');
});

test('밤 화면에는 병사 이름표와 긴 설명이 없고, 이름은 새벽 사초에 남는다',()=>{
  assert.ok(!/nsName/.test(source('night-stage.js')+source('night-stage.css')));
  assert.ok(!/fillText\(/.test(source('arts-scene.js')),'예고와 병은 글자를 쓰지 않는다');
  const g=openGame();
  for(const [kind,name,harm] of [...Object.values(g.read('Arts.SKIN')),...Object.values(g.read('Arts.LORDS'))].flat())assert.ok(kind==='gate'||harm.length<=9,name+': '+harm);
  for(const s of Object.values(g.read('Duel.styles')))assert.ok(s.harm.length<=9,s.harm);
  assert.match(source('annals.js'),/사초/);
});

test('이어서 거두면 음이 반음씩 오르고, 쉬면 처음으로 돌아온다',()=>{
  const g=openGame();
  const lift=n=>g.run(`Sound.lift(${n})`);
  assert.equal(lift(0),1);assert.equal(lift(7),1);assert.ok(Math.abs(lift(8)-2**(1/12))<1e-9);assert.ok(Math.abs(lift(8*12+3)-2)<1e-9);assert.ok(Math.abs(lift(8*40)-2)<1e-9,'한 옥타브까지만 오른다');
});

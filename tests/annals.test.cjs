'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginNight}=require('./support.cjs');

test('이름은 판의 씨앗에서 나온다: 다시 열어도 같고, 다른 판에서는 다르고, 처음 서른 명은 겹치지 않는다',()=>{
  const roll=game=>game.read('Array.from({length:30},(_,i)=>Annals.person({uid:i+1,type:"gunner"}))');
  const a=openGame(),b=openGame(),c=openGame();
  a.run('S.seed=77');b.run('S.seed=77');c.run('S.seed=78');
  const people=roll(a);
  assert.deepEqual(people,roll(b));assert.notDeepEqual(people,roll(c));
  assert.equal(new Set(people.map(p=>p.name)).size,30);
  for(const p of people){assert.match(p.name,/^[가-힣]{3}$/);assert.ok(p.home&&p.past);}
  assert.equal(a.run('Annals.name({type:"gunner"})'),'','번호가 없는 진열용 병사에게는 이름을 지어내지 않는다');
});

test('사초의 모든 문장은 조사까지 맞게 채워진다',()=>{
  const game=openGame();
  assert.equal(game.run("Annals.say('{a:이} {b:을} {n:으로} {a:은}',{a:'김바우',b:'남성만',n:'서울'})"),'김바우가 남성만을 서울로 김바우는');
  const out=game.read(`Object.values(Annals.lines).flat().flatMap(t=>[['김바우','남성만'],['남성만','김바우']].map(([a,b])=>Annals.say(t,{a,b,x:b,foe:a,n:'마흔둘',home:'의주 장터'})))`);
  for(const line of out){assert.doesNotMatch(line,/[{}]|undefined/,line);assert.match(line,/[.!?]$/,line);assert.doesNotMatch(line,/바우(이|은|을|과) |성만(가|는|를|와) /,line);}
});

test('이름과 사초는 전투의 난수도 결과도 건드리지 않는다',()=>{
  const night=write=>{
    const game=openGame();beginNight(game);
    if(!write)game.run('Annals.write=()=>"";Annals.person=()=>({name:"",given:"",home:"",past:""})');
    game.run('for(let i=0;i<4000&&S.phase==="combat";i++)tick(.05)');
    return {game,sum:game.read('({rng:rng(),wall:S.wall,gold:S.gold,kills:S.kills,phase:S.phase,units:S.units.map(u=>[u.uid,u.type,u.star,u.slot])})')};
  };
  const on=night(true),off=night(false);
  assert.deepEqual(on.sum,off.sum);
  assert.equal(on.game.run('S.annals.log.length'),1);
  assert.equal(on.game.run('S.annals.log[0][0]'),on.game.run('S.lastNight.number'));
  assert.ok(on.game.run('Annals.line(S.lastNight.number)').length>10);
});

test('싸우는 도중에 저장하고 다시 열어도 그 밤의 공이 사라지지 않는다',()=>{
  const storage=new Map(),game=openGame({storage});beginNight(game);
  game.run('for(let i=0;i<2000&&S.phase==="combat"&&((S.battle.killsThisWave||0)<3||!Object.keys(CombatFX.tolls()).length);i++)tick(.05);saveGame()');
  assert.equal(game.run('S.phase'),'combat');
  const before=game.read('({k:CombatFX.tolls(),sum:CombatFX.credits()})');
  assert.ok(Object.values(before.k).reduce((a,n)=>a+n,0)>0,'먼저 쓰러뜨린 적이 있어야 한다');
  const again=openGame({storage:new Map(storage)});
  assert.equal(again.run('S.phase'),'combat');
  assert.deepEqual(again.read('({k:CombatFX.tolls(),sum:CombatFX.credits()})'),before);
  const end='for(let i=0;i<4000&&S.phase==="combat";i++)tick(.05)';game.run(end);again.run(end);
  assert.deepEqual(again.read('S.annals.men'),game.read('S.annals.men'));
});

test('다음 밤이 이미 차려진 뒤에도 새벽 화면은 지난밤의 수훈과 우두머리를 안다',()=>{
  const game=openGame();beginNight(game);
  game.run(`this.seen=[];for(const k of ['credits','felled']){const real=CombatFX[k];CombatFX[k]=t=>{const r=real(t);seen.push([k,S.phase,k==='credits'?r.length:r?.name]);return r;};}
    for(let i=0;i<4000&&S.phase==='combat'&&!S.battle.tale;i++)tick(.05);S.battle.tale.boss={key:'x',name:'시험 우두머리',by:null};
    for(let i=0;i<4000&&S.phase==='combat';i++)tick(.05)`);
  const dawn=game.read('seen').filter(e=>e[1]==='prep');
  assert.equal(dawn.length,2,'새벽 화면은 다음 밤이 차려진 뒤에 만들어진다');
  assert.ok(dawn.find(e=>e[0]==='credits')[2]>0);
  assert.equal(dawn.find(e=>e[0]==='felled')[2],'시험 우두머리');
});

test('사초가 없는 옛 저장도 그대로 이어지고 장부는 빈 채로 열린다',()=>{
  const game=openGame();game.run('delete S.annals;delete S.meta.stood');
  assert.match(game.run('Annals.ledger()'),/첫 밤이 지나면/);
  assert.equal(game.run('Annals.line(1)'),'');assert.equal(game.run('Annals.past()'),'');
});

test('작은 그림은 모두 붓으로 다시 그려지고 뜻이 보이는 그림이 남는다',()=>{
  const game=openGame(),art=game.read('({...DayStage.sky,...DayStage.art,...NightStage.art,jar:Jars.icon,stock:RelicArt.svg("stock")})');
  for(const [id,svg] of Object.entries(art)){
    assert.match(svg,/^<svg viewBox="0 0 40 40"/,id);
    assert.doesNotMatch(svg,/NaN|undefined|Infinity/,id);
    assert.ok((svg.match(/<path/g)||[]).length>3,id);
    assert.equal((svg.match(/<g/g)||[]).length,(svg.match(/<\/g>/g)||[]).length,id);
  }
  assert.equal(game.run('Ink.svg(\'<path d="M4 4h32v32H4z" fill="#fff"/>\')'),game.run('Ink.svg(\'<path d="M4 4h32v32H4z" fill="#fff"/>\')'));
});

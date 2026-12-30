'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginHarvest,enterCamp,beginNight,advanceNight}=require('./support.cjs');

// Puts one card in the player's hand for today, as if it had been dealt.
const deal=(game,id)=>game.run(`S.day.plan.offer[0]=${JSON.stringify(id)};Plans.choose(${JSON.stringify(id)})`);
const seals=(game,o)=>game.run(`Object.assign(S.plans.seals,${JSON.stringify(o)});S.plans.log.push({day:1,id:'hill'})`);
// A run some days in: the first morning's golden trio is over.
const later=(game,day)=>game.run(`S.plans.log.push({day:1,id:'hill'});S.wave=${day};S.cleared=${day-1};Daybook.reset();Plans.dawn()`);

test('새벽마다 서로 다른 갈래의 카드 석 장이 나오고, 뽑기는 게임의 난수를 건드리지 않는다',()=>{
  const game=openGame(),same=openGame();
  assert.deepEqual(game.read('S.day.plan.offer'),same.read('S.day.plan.offer'));
  const days=game.read(`(()=>{const out=[];const at=S.rngState;
    for(let d=2;d<60;d++){S.plans.log.push({day:d-1,id:'hill'});S.wave=d;S.cleared=d-1;Daybook.reset();Plans.dawn();const o=S.day.plan.offer;S.plans.last=o.slice();
      out.push({d,o,fam:new Set(o.map(id=>Plans.deck[id].fam[0])).size,risk:o.some(id=>Plans.deck[id].kind==='risk')});}
    return {out,still:S.rngState===at};})()`);
  assert.equal(days.still,true);
  days.out.forEach((x,i)=>{
    assert.equal(new Set(x.o).size,3,'제'+x.d+'일');
    if(x.d<4)assert.equal(x.risk,false,'험한 길은 제4일부터');
    if(i)assert.ok(!x.o.some(id=>days.out[i-1].o.includes(id)),'어제 본 카드는 바로 다시 나오지 않는다');
  });
  assert.ok(days.out.filter(x=>x.fam===3).length>=days.out.length*.9);
  assert.ok(new Set(days.out.flatMap(x=>x.o)).size>=24,'카드가 고루 돌아야 한다');
});

test('첫 새벽은 판의 길을 정하는 금빛 카드 석 장이고, 씨앗이 다르면 길도 다르다',()=>{
  const offers=[18210321,7,777,37373].map(seed=>openGame({seed}).read('S.day.plan.offer.map(id=>[id,Plans.deck[id].kind,Plans.deck[id].fam])'));
  for(const o of offers){
    assert.ok(o.every(c=>c[1]==='gold'&&c[2].length===1));
    assert.equal(new Set(o.map(c=>c[2][0])).size,3);
  }
  assert.ok(new Set(offers.map(o=>o.map(c=>c[0]).join())).size>1);
});

test('카드를 고르지 않고 큰 단추만 눌러도 추천 카드가 함께 봉인된다',()=>{
  const game=openGame(),advice=game.run('Plans.advice()');
  assert.ok(game.run('Rx.entrust()'));
  const t=game.read('S.day.plan'),family=game.run(`Plans.deck[${JSON.stringify(advice)}].fam[0]`);
  assert.equal(t.pick,advice);assert.equal(t.done,true);
  assert.equal(game.run(`Plans.seals(${JSON.stringify(family)})`),1);
  assert.equal(game.run('Plans.choose(S.day.plan.offer[1])'),false,'봉인한 뒤에는 바꿀 수 없다');
});

test('고른 카드는 그날의 밭과 야영과 밤을 바꾼다',()=>{
  const sun=pick=>{const g=openGame();later(g,2);deal(g,pick);beginHarvest(g);return g;};
  const none=sun('horn'),long=sun('sunup');
  assert.equal(long.run('Plans.mod("sun")'),13);
  assert.equal(long.run('S.day.harvest.work')-none.run('S.day.harvest.work'),13);
  const dew=sun('dew');
  assert.ok(dew.run('S.puzzle.filter(p=>p.s).length')>=7);
  const drum=sun('pungmul');
  assert.ok(drum.run('S.day.harvest.joy')>0);

  const camp=pick=>{const g=openGame();later(g,2);deal(g,pick);enterCamp(g);return g;};
  const plain=camp('horn'),pot=camp('pot'),notice=camp('notice');
  assert.equal(pot.run('Jars.made()'),Math.min(7,plain.run('Jars.made()')+3));
  assert.equal(notice.run('S.day.muster.draws.length'),plain.run('S.day.muster.draws.length')+1);
  assert.equal(notice.run('S.day.muster.score'),Math.min(10,plain.run('S.day.muster.score')+1));

  const night=pick=>{const g=openGame();later(g,2);deal(g,pick);beginNight(g);return g;};
  assert.ok(night('horn').run('S.volleyBoost')>=17);
  assert.equal(night('vigil').run('Battle.charms().n'),7);
  const guns=night('salvo');advanceNight(guns);
  assert.ok(guns.run('S.battle.planned||0')<=3);
});

test('약초밭의 금빛 카드는 저녁마다 엽전을 벌어 오고 장부에 적힌다',()=>{
  const game=openGame();later(game,2);game.run("S.plans.kept=['hill','heir']");deal(game,'horn');enterCamp(game);
  assert.equal(game.run('S.day.purse.in.plan'),6);
  assert.ok(game.run('Purse.ledgerLine()').includes('방책 6'));
});

test('포격 카드는 밤마다 정한 수만큼만 저절로 쏜다',()=>{
  const game=openGame();later(game,2);deal(game,'salvo');beginNight(game);
  const shots=game.read(`(()=>{const b=S.battle,real=Battle.barrage;let n=0;Battle.barrage=x=>{n+=1;};
    b.enemies=[{hp:9,gone:false}];const out=[];for(const at of [1,7.1,8,14.1,21.1,28.1,40]){b.elapsed=at;Plans.salvo(b);out.push(n);}Battle.barrage=real;return out;})()`);
  assert.deepEqual(shots,[0,1,1,2,3,3,3]);
});

test('험한 길은 주술귀를 단단하게 하고 인장을 두 개 준다',()=>{
  const hp=pick=>{const g=openGame();later(g,5);deal(g,pick);beginNight(g);g.run('for(let i=0;i<80&&!S.battle.enemies.length;i++)tick(.05)');return [g.run('S.battle.enemies[0].maxHp'),g.run("Plans.seals('gun')")];};
  const [soft,one]=hp('oil'),[hard,two]=hp('ambush');
  assert.ok(hard>soft*1.2,hard+' > '+soft);
  assert.equal(two-one,1);
});

test('심은 카드는 사흘 뒤 새벽에 한 번 돌아온다',()=>{
  const game=openGame();later(game,2);deal(game,'sow');
  assert.ok(game.run('Rx.entrust()'));
  assert.equal(game.run('Plans.mod("sun")'),-3);
  const seen=game.read(`[3,4,5,6].map(d=>{S.wave=d;S.cleared=d-1;Daybook.reset();Plans.dawn();return [d,S.day.plan.back.join(),Plans.mod('sun'),Plans.mod('power')];})`);
  assert.deepEqual(seen,[[3,'',0,0],[4,'',0,0],[5,'sow',13,7],[6,'',0,0]]);
});

test('인장이 셋·일곱·열넷이면 갈래의 힘이 판 끝까지 이어진다',()=>{
  const game=openGame();later(game,2);
  const at=n=>{seals(game,{gun:n});return game.read("[Plans.level('gun'),+Plans.mod('gunPower').toFixed(2),Plans.mod('barrage'),+Plans.mod('areaDamage').toFixed(2)]");};
  assert.deepEqual(at(2),[0,0,0,0]);
  assert.deepEqual(at(3),[1,.07,0,0]);
  assert.deepEqual(at(7),[2,.07,1,0]);
  assert.deepEqual(at(14),[3,.07,1,.17]);
  assert.ok(game.run("Plans.chance('gun')>Plans.chance('camp')"),'걸어온 갈래가 더 자주 온다');
});

test('두 갈래가 셋씩 모여야 합친 카드가 섞이고, 금빛 카드는 한 번만 얻는다',()=>{
  const find=(setup)=>{const g=openGame();later(g,2);seals(g,setup);return g.read(`(()=>{const out=new Set();S.plans.dry=99;S.plans.kept=['hill'];
    for(let d=5;d<400;d++){S.wave=d;S.cleared=d-1;Daybook.reset();S.plans.dry=99;S.plans.last=[];Plans.dawn();S.day.plan.offer.filter(id=>Plans.deck[id].kind==='gold').forEach(id=>out.add(id));}return [...out];})()`);};
  const joined=ids=>ids.filter(id=>['fb','fg','fc','bg','bc','gc'].includes(id)).sort();
  const few=find({field:3,gun:2}),both=find({field:3,gun:3});
  assert.deepEqual(joined(few),[]);
  assert.deepEqual(joined(both),['fg']);
  assert.ok(!both.includes('hill'));
});

test('다시 뽑기는 하루 한 번 일곱 냥이고 석 장을 모두 바꾼다',()=>{
  const game=openGame();
  assert.equal(game.run('Plans.reroll()'),false,'첫 새벽의 금빛 카드는 다시 뽑지 않는다');
  later(game,3);
  const gold=game.run('S.gold'),was=game.read('S.day.plan.offer');
  assert.ok(game.run('Plans.reroll()'));
  assert.equal(game.run('S.gold'),gold-7);
  assert.ok(!game.read('S.day.plan.offer').some(id=>was.includes(id)));
  assert.equal(game.run('Plans.reroll()'),false);
});

test('병사는 체력 카드가 붙고 떨어져도 남은 체력의 비율을 지킨다',()=>{
  const game=openGame();later(game,2);
  game.run('S.units.forEach(u=>{u.hp=Roster.stats(u).hp*.5})');
  deal(game,'quilt');assert.ok(game.run('Rx.entrust()'));
  const share=()=>game.read('S.units.map(u=>Math.round(100*u.hp/Roster.stats(u).hp))');
  assert.ok(share().every(n=>n===50),share().join());
  game.run('S.cleared=2;nextWave()');
  assert.ok(share().every(n=>n===50),share().join());
});

test('방책이 없던 저장과 값이 망가진 저장도 열리고, 고른 길은 저장에 남는다',()=>{
  const game=openGame();later(game,2);deal(game,'pot');assert.ok(game.run('Rx.entrust()'));
  game.run('S.plans.kept=["spring"];initState(JSON.parse(JSON.stringify(S)))');
  assert.deepEqual(game.read("[Plans.seals('brew'),S.day.plan.pick,S.day.plan.done,Plans.mod('jar'),S.plans.kept]"),[1,'pot',true,4,['spring']]);
  for(const bad of ['undefined','7','{seals:{field:"x",brew:-3,none:4},kept:["없음","pot","hill","hill"],due:[{id:"sow"},null],log:"글",last:3,dry:"many"}']){
    game.run(`{const old=JSON.parse(JSON.stringify(S));old.revision=15;delete old.day.plan;delete old.day.formula;old.day.stage='intel';old.phase='prep';old.plans=${bad};initState(old)}`);
    assert.equal(game.run('S.day.plan.offer.length'),3);
    assert.deepEqual(game.read('S.plans.seals'),{});
    assert.ok(Number.isFinite(game.run('S.plans.dry')));
  }
  assert.deepEqual(game.read('S.plans.kept'),['hill']);
  game.run('S.day.plan={offer:["없음"],pick:"없음",back:[9],done:true};initState(JSON.parse(JSON.stringify(S)))');
  assert.equal(game.run('S.day.plan.offer.length'),3);
});

test('방책이 생기기 전에 시작한 판은 지나온 날만큼 인장을 받고 이어진다',()=>{
  const game=openGame();
  game.run("S.cleared=20;nextWave();{const old=JSON.parse(JSON.stringify(S));old.revision=15;delete old.plans;delete old.day.plan;initState(old)}");
  assert.deepEqual(game.read('S.plans.seals'),{field:5,brew:5,gun:5,camp:5});
  assert.ok(game.run("S.day.plan.offer.every(id=>Plans.deck[id].kind==='gold')"));
  assert.equal(game.run("Plans.mod('jar')"),1);
});

test('카드의 수는 행운의 셋과 일곱으로만 적고, 모든 카드가 말로 읽힌다',()=>{
  const game=openGame(),cards=game.read('Object.values(Plans.deck).map(c=>[c.id,c.kind,Plans.words(c.mods).concat(c.later?Plans.words(c.later):[]),Plans.face(c.id,0)])');
  assert.equal(cards.length,38);
  for(const [id,kind,words,face] of cards){
    assert.ok(words.length&&words.every(w=>!/[#%]$|undefined|NaN/.test(w.replace(/\d%$/,''))),id+' '+words);
    assert.ok(!/undefined|NaN/.test(face),id);
    for(const n of words.join(' ').match(/\d+/g)||[])assert.ok(/^(1|2|3|4|7|13|17|24|27|37)$/.test(n),id+' '+n+' '+kind);
  }
});

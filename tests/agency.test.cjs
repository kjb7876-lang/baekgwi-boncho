'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {enterCamp}=require('./support.cjs');

// Day 12, camp, a full cabinet and nothing asked of anybody yet.
function evening(setup=''){
  const game=openGame();
  enterCamp(game);
  game.run("S.wave=12;S.day.number=12;S.gold=300;S.day.nudged={};S.day.agency=null;S.recruitOffers=[];S.econ.stall=null;S.meta.byMyself={town:true};for(const k of Object.keys(S.inventory))S.inventory[k]=40;S.day.purse=null;"+setup);
  return game;
}
const nudge=(game,kind)=>game.run('(()=>{const n=MobilePlay.campNudge();if(n?.kind!==\''+kind+'\')return false;n.act();return true;})()');

test('남는 약재는 큰 단추가 시세대로 팔고 수수료를 떼며, 직접 팔면 같은 값을 다 받는다',()=>{
  const hand=evening(),agent=evening();
  const due=hand.read('Economy.spare()');
  assert.ok(due.count>0);
  assert.equal(due.sum,due.lines.reduce((a,r)=>a+r.sum,0));
  hand.run("Economy.act('lots')");
  assert.equal(hand.run('S.gold'),300+due.sum,'직접 팔면 수수료가 없다');
  assert.equal(hand.run('S.day.agency?.fee||0'),0);
  assert.ok(nudge(agent,'sell'));
  const fee=agent.run('S.day.agency.fee');
  assert.equal(fee,Math.ceil(due.sum*.13));
  assert.equal(agent.run('S.gold'),300+due.sum-fee);
  assert.equal(agent.run("Purse.book().out.fee"),fee,'장부에 수수료가 남는다');
  assert.ok(!nudge(agent,'sell'),'하루에 한 번만 맡긴다');
});

test('장꾼은 주머니에 있는 만큼만 사고 오늘 밤 약첩 몫과 일곱 개는 남긴다',()=>{
  const game=evening();
  const cost=game.read('Rx.materialCost(S.day.formula.base,S)'),cap=game.run('Roster.cap()'),purse=game.run('Economy.spare().sum');
  assert.ok(purse<=40,'하루 장사가 밭 수입을 넘지 않는다: '+purse);
  const doses=Object.entries(cost).map(([id,n])=>[id,Math.min(game.run('S.inventory['+JSON.stringify(id)+']||0'),n*cap)]);
  game.run("Economy.act('lots');Economy.act('lots')");
  for(const [id,n] of doses)assert.ok(game.run('S.inventory['+JSON.stringify(id)+']||0')>=n,id+' 약첩 몫');
  assert.ok(Object.values(game.read('S.inventory')).every(n=>n>=7));
  assert.ok(game.run('S.gold')<=300+purse+1);
  game.run("for(const k of Object.keys(S.inventory))S.inventory[k]=7");
  assert.equal(game.run('Economy.spare().count'),0);
});

test('모자란 약재는 직접 사면 시세대로, 맡기면 수수료를 얹어 산다',()=>{
  const bare="S.meta.byMyself={town:true,sell:true,wall:true};for(const k of Object.keys(S.inventory))S.inventory[k]=0;S.rx.stock={};for(const u of S.units)u.rxBuff=null;S.gold=5000;";
  const hand=evening(bare),agent=evening(bare);
  assert.ok(hand.run('Dosing.plan().cost')>0);
  hand.run('Dosing.buy()');
  const cost=5000-hand.run('S.gold');
  assert.equal(cost,hand.run('Purse.book().out.herbs'));
  assert.ok(nudge(agent,'herbs'));
  assert.equal(agent.run('S.gold'),5000-cost-Math.ceil(cost*.13));
  assert.equal(agent.run('Dosing.plan().list.length'),0);
});

test('같은 저녁에 샀다가 되팔아 남는 장사는 없다',()=>{
  const game=evening('S.gold=9000;S.econ.travel.brokerUntil=99;');
  for(const id of game.read('IngredientStock.core'))for(const n of [1,3,7]){
    const gain=game.run('(()=>{const g=S.gold;const q=Economy.quote('+JSON.stringify(id)+','+n+');return q.sell-q.buy;})()');
    assert.ok(gain<=0,id+' '+n);
  }
  const before=game.run('S.gold');
  game.run("Economy.act('qty:5');Economy.act('buy');Economy.act('sell')");
  assert.ok(game.run('S.gold')<=before);
});

test('석수는 삯을 받고 넉 단을 쌓고, 직접 쌓는 성벽은 삯이 없고 더 단단해질 수 있다',()=>{
  const game=evening('S.meta.byMyself={town:true,sell:true};');
  game.run('S.wall=S.maxWall');
  // Hiring comes first; the mason is asked once nobody else is left to pay.
  game.run('S.day.nudged={sell:true,herbs:true,wall:true,heroes:true}');
  assert.ok(nudge(game,'mason'),game.run("MobilePlay.campNudge()?.label||'없음'"));
  assert.equal(game.run('S.gold'),300-11,'일곱 냥에 사흘마다 한 냥');
  assert.ok(game.run('S.day.masonry.done&&S.day.masonry.hired'));
  const hired=game.run('Masonry.guard()');
  assert.ok(hired<1&&hired>.88,'넉 단: '+hired);
  const hand=evening();
  hand.run('Masonry.hire(6)');
  assert.ok(hand.run('Masonry.guard()')<hired,'여섯 단이 더 단단하다');
});

test('직접 하기로 돌린 일은 누구도 대신하지 않고 밤으로 바로 나가도 팔리지 않는다',()=>{
  const game=evening();
  game.run("Agency.toggle('sell');Agency.toggle('wall');Agency.toggle('buy')");
  const kinds=game.run('(()=>{const k=[];for(let i=0;i<40;i++){const n=MobilePlay.campNudge();if(!n)break;k.push(n.kind);n.act();}return k.join()})()');
  assert.doesNotMatch(kinds,/sell|mason|herbs|town/);
  const stock=JSON.stringify(game.read('S.inventory'));
  game.run('Agency.dusk()');
  assert.equal(JSON.stringify(game.read('S.inventory')),stock);
  assert.equal(game.run('Agency.quote()'),0);
  game.run("Agency.toggle('sell')");
  const gold=game.run('S.gold');
  game.run('Agency.dusk()');
  assert.ok(game.run('S.gold')>gold,'맡겨 두면 밤으로 바로 나가도 팔려 있다');
  const night=evening();
  assert.ok(night.run('startWave()'));
  assert.ok(night.run('S.day.agency.sold')>0,'밤으로 나가는 길에 팔린다');
  assert.ok(night.run('S.gold')>300);
});

test('심부름꾼은 이 고을 과업에 드는 납품을 삯 석 냥에 대신한다',()=>{
  const game=evening('S.meta.byMyself={sell:true,buy:true,wall:true};');
  game.run("S.gold=900;S.inventory['당귀']=9;S.meta.campaign.raw['당귀']=1");
  const job=game.read('(()=>{const e=Agency.errand();return e&&{name:e.name,fee:e.fee}})()');
  assert.equal(job?.name,'표본 감별');
  assert.equal(job.fee,3);
  assert.ok(nudge(game,'town'));
  assert.equal(game.run('S.gold'),897);
  assert.equal(game.run("Campaign.view().requirements.find(r=>r.key==='purified').have"),1);
  assert.ok(!nudge(game,'town'),'과업에 필요한 만큼만 한다');
});

test('장터가 열리기 전에는 아무 일도 맡기지 않고, 본디 공짜인 일에는 수수료가 없다',()=>{
  const game=evening('S.meta.byMyself={};');
  game.run('S.wave=2;S.day.number=2');
  assert.equal(game.run("Agency.on('sell')||Agency.on('wall')||Agency.on('town')||Agency.on('buy')"),false);
  game.run('S.wave=6;S.day.number=6');
  assert.equal(game.run("Agency.on('sell')||Agency.on('wall')||Agency.on('town')"),false);
  assert.equal(game.run("Agency.on('buy')"),true,'약재 사기는 장터가 열리면 바로 맡길 수 있다');
  assert.equal((game.run('Agency.panel()').match(/ag-switch/g)||[]).length,1,'일곱째 날까지는 약재 사기만 보인다');
  game.run('S.wave=2;S.day.number=2');assert.match(game.run('Agency.panel()'),/셋째 날/);
  game.run("S.wave=12;S.day.number=12;S.meta.byMyself={sell:true,buy:true,wall:true,town:true};S.gold=2000;S.wall=S.maxWall*.4;S.recruitOffers=[]");
  game.run('(()=>{for(let i=0;i<40;i++){const n=MobilePlay.campNudge();if(!n)break;n.act();}})()');
  assert.equal(game.run('Purse.book().out.fee||0'),0);
  assert.ok(game.run('S.wall')>game.run('S.maxWall*.4'),'수리는 그대로 해 준다');
});

test('예전 저장의 장꾼 주머니는 쓴 만큼만 옮겨 온다',()=>{
  const game=evening();
  const whole=game.run('Economy.spare().sum');
  game.run('S.econ.stall={day:12,initial:60,left:0,sold:{}}');
  assert.equal(game.run('Economy.spare().count'),0,'오늘 다 쓴 주머니는 빈 채로');
  game.run('S.econ.stall={day:11,initial:60,left:0,sold:{}}');
  assert.equal(game.run('Economy.spare().sum'),whole);
});

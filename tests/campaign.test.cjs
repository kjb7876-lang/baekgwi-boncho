'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {enterCamp,beginNight,advanceNight}=require('./support.cjs');

test('여덟 통솔 단계의 모든 거점은 출발지에서 닿고 백두산에는 네 해외 증표가 필요하다',()=>{
  const game=openGame(),{scales,nodes}=game.read('({scales:CampaignBook.scales,nodes:CampaignBook.nodes})');
  assert.equal(scales.length,8);
  assert.deepEqual([...new Set(nodes.map(n=>n.scale))].sort(),[0,1,2,3,4,5,6,7]);
  const seen=new Set();
  for(let pass=0;pass<nodes.length;pass++){
    for(const n of nodes)if(n.prereqs.every(id=>seen.has(id)))seen.add(n.id);
  }
  assert.equal(seen.size,nodes.length);
  assert.deepEqual([...nodes.find(n=>n.id==='baekdu').prereqs].sort(),['japan','qing','ryukyu','vietnam']);
  assert.equal(game.run('Campaign.nodeId()'),'soljae');
  assert.equal(game.run('Campaign.finalReady()'),false);
  assert.ok(!game.run("Campaign.act('route','vietnam')"));
  assert.ok(!game.run("Campaign.act('advance')"));
  assert.equal(game.run('Campaign.stageIndex()'),0);
  assert.ok(game.run('CampaignBook.nodes.every(n=>IngredientStock.known(n.herb))'));
});
test('저녁 장시에서 실제 매매만 기록되고 같은 날 재거래와 저장 재개로 실적을 중복할 수 없다',()=>{
  const game=openGame();beginNight(game);advanceNight(game);
  // Market-ledger unit fixture; the complete 44-field route is exercised separately.
  game.run("S.meta.campaign.fields.soljae=4");
  const raw=game.read('S.meta.campaign.raw'), id=JSON.stringify(Object.keys(raw).find(k=>raw[k]>0));
  assert.ok(game.run('Campaign.act("purify",'+id+','+id+')'));
  assert.ok(game.run('Campaign.act("advance")'));assert.equal(game.run('Campaign.nodeId()'),'ferry');
  enterCamp(game);
  const trades=()=>game.run('S.meta.campaign.progress.ferry.trades');
  const start=trades();
  game.run("Economy.act('herb:당귀');S.gold=0;Economy.act('buy')");
  assert.equal(trades(),start);
  game.run("S.gold=90;Economy.act('buy')");
  assert.equal(trades(),start+1);
  const inv=game.run('S.inventory.당귀');
  game.run("Economy.act('buy')");
  assert.equal(game.run('S.inventory.당귀'),inv+1);
  assert.equal(trades(),start+1);
  game.run('saveGame()');
  const replay=openGame({storage:game.storage});
  replay.run("Economy.act('herb:당귀');Economy.act('buy')");
  assert.equal(replay.run('S.meta.campaign.progress.ferry.trades'),start+1);
});
test('전장에서 얻은 귀약을 식별·정화해야 약장에 들어가고 한 표본은 한 번만 지급된다',()=>{
  const game=openGame();beginNight(game);
  advanceNight(game);
  const raw=game.read('S.meta.campaign.raw');
  const id=Object.keys(raw).find(k=>raw[k]>0);
  assert.ok(id,'첫 거점 실제 전투에서 귀약 표본 획득');
  const key=JSON.stringify(id),act=guess=>"Campaign.act('purify',"+key+","+JSON.stringify(guess)+")";
  const clean=() => game.run("S.inventory["+key+"]||0");
  const before=clean();
  assert.ok(!game.run(act(id==='황련'?'당귀':'황련')));
  assert.equal(clean(),before);
  assert.equal(game.run("S.meta.campaign.raw["+key+"]"),raw[id]);
  assert.ok(game.run(act(id)));
  assert.equal(clean(),before+1);
  assert.equal(game.run("S.meta.campaign.raw["+key+"]||0"),raw[id]-1);
  for(let i=1;i<raw[id];i++)game.run(act(id));
  assert.ok(!game.run(act(id)));
  assert.equal(clean(),before+raw[id]);
});
test('성벽 함락은 승전 실적을 주지 않으며 새 도전에는 장부가 남는다',()=>{
  const game=openGame();beginNight(game);
  const prior=game.read('S.meta.campaign');
  game.run('hurtWall(1e6)');
  assert.equal(game.run('S.phase'),'loss');
  assert.equal(game.run('S.meta.campaign.progress.soljae.wins'),prior.progress.soljae.wins);
  game.run('restart()');
  assert.equal(game.run('S.wave'),1);assert.equal(game.run('S.phase'),'prep');
  assert.equal(game.run('Campaign.nodeId()'),prior.node);
  assert.deepEqual(game.read('S.meta.campaign.progress.soljae'),prior.progress.soljae);
  assert.ok(!game.run('S.meta.campaign.finished'));
});

test('구휼 인계는 봉인된 한 첩을 보존하며 거점·운임·보급품을 정확히 한 번 정산한다',()=>{
  const game=openGame();
  // Isolate the ferry's contract; unlocking the first ferry follows the normal route in the market test.
  game.run("S.meta.campaign.record=['soljae'];S.meta.campaign.node='ferry';Campaign.init(true)");
  enterCamp(game);
  game.run("for(const id of Object.keys(S.inventory))S.inventory[id]=0;for(const [id,n] of Object.entries(Rx.materialCost('쌍화탕')))S.inventory[id]=n");
  const start=game.read('S.inventory'),money=game.run('S.gold');
  assert.ok(!game.run("Campaign.act('supply')"));
  assert.deepEqual(game.read('S.inventory'),start);
  assert.equal(game.run('S.gold'),money);
  game.run("Economy.add('감초',5)");
  const quote=game.read('Campaign.view().supply'),before=game.read('S.inventory');
  assert.equal(quote.can,true);
  assert.ok(game.run("Campaign.act('supply')"));
  assert.equal(game.run('S.gold'),money-quote.cash);
  const after=game.read('S.inventory');
  assert.equal(Object.keys(before).reduce((sum,id)=>sum+before[id]-(after[id]||0),0),quote.herbs);
  for(const id of Object.keys(start))assert.ok(after[id]>=start[id]);
  assert.ok(!game.run("Campaign.act('supply')"));
  assert.deepEqual(game.read('S.inventory'),after);
});
test('해외 항로 간 이동은 정보 확인 전 새벽에만 진행되고 미완성 선행 거점을 건너뛸 수 없다',()=>{
  const game=openGame();
  game.run("S.meta.campaign.record=['soljae','ferry','pyeongyang','hwanghae','hanyang','peninsula'];S.meta.campaign.node='qing';Campaign.init(true)");
  assert.equal(game.run("Campaign.act('route','ryukyu')"),false);
  assert.ok(game.run("Campaign.act('route','japan')"));
  assert.equal(game.run('Campaign.stageIndex()'),6);
  assert.ok(game.run("Rx.writeDraft('base','쌍화탕')"));
  assert.equal(game.run("Campaign.act('route','qing')"),false);
  assert.equal(game.run('Campaign.nodeId()'),'japan');
  assert.ok(game.run('SaveRoom.store(0)'));
  game.run('restart()');
  assert.equal(game.run('Campaign.nodeId()'),'japan');
  assert.ok(game.run("Campaign.act('route','qing')"));
});
function armFinal(game){
  game.run(`Object.assign(S.meta.campaign,{
    record:CampaignBook.nodes.filter(n=>n.id!=='baekdu').map(n=>n.id),node:'baekdu',
    progress:{baekdu:{wins:1,purified:2,supply:1}}
  });Campaign.init(true);S.meta.campaign.fields.baekdu=3`);
  assert.equal(game.run('Campaign.finalReady()'),false);
  assert.ok(game.run("Campaign.act('advance')"));
  assert.ok(game.run('Campaign.finalReady()'));
  assert.ok(!game.run("Campaign.act('advance')"));
}
test('백두산의 세 단계·축귀·계약 해제는 별도 조건이며 보스가 쓰러진 뒤 밤을 지켜야 결말이 열린다',()=>{
  const game=openGame();armFinal(game);beginNight(game);
  const currentBoss='S.battle.enemies.find(e=>e.campaignFinal)';
  const boss=()=>game.read(currentBoss);
  // However hard it is struck, a form gives way only after its great blow has been seen (duel.js).
  const press=(g,until)=>{for(let i=0;i<500&&!g.run(until);i++)g.run('S.wall=S.maxWall;Battle.barrage(100000);tick(.05)');assert.ok(g.run(until),until);};
  assert.equal(boss().phase,1);
  assert.equal(boss().name,'백귀무당');
  game.run('tick(.05);Battle.barrage(100000);tick(.05)');
  assert.equal(boss().phase,1);
  game.run('S.battle.riteAt=1e9');
  press(game,currentBoss+'.phase===2');
  assert.equal(boss().seals,2);
  // Without the rite the contract holds, blow or no blow.
  game.run('S.battle.riteAt=1e9');
  press(game,currentBoss+'.shown');
  game.run('for(let i=0;i<40;i++){S.wall=S.maxWall;S.battle.riteAt=1e9;Battle.barrage(100000);tick(.05)}');
  assert.equal(boss().phase,2);
  game.run('S.battle.riteAt=0');
  assert.ok(boss().hp>0);
  assert.ok(game.run('Battle.exorcise()'));
  assert.equal(boss().seals,1);
  assert.ok(!game.run('Battle.exorcise()'));
  const wait=game.run('Battle.riteStatus().wait');
  assert.ok(wait>0);
  game.run('saveGame()');const replay=openGame({storage:game.storage});
  assert.equal(replay.run(currentBoss+'.seals'),1);
  replay.run('for(let i=0;i<300&&!Battle.riteStatus().ready;i++)tick(.05)');
  assert.ok(replay.run('Battle.exorcise()'));
  press(replay,currentBoss+'.phase===3');
  press(replay,'!!S.day.campaign.finalSlain');
  assert.equal(replay.run('S.day.campaign.finalSlain'),true);
  assert.equal(replay.run('S.meta.campaign.finished'),false);
  replay.run('for(let i=0;i<1500&&S.phase==="combat";i++){Battle.barrage(100000);tick(.05)}');
  assert.equal(replay.run('S.meta.campaign.finished'),true);
  assert.deepEqual(replay.read("S.meta.campaign.record.filter(id=>id==='baekdu')"),['baekdu']);
  assert.equal(replay.run('activePanel'),'atlas');
  assert.match(replay.run('CampaignAtlas.panel()'),/귀향/);
  replay.run('restart()');
  assert.equal(replay.run('S.meta.campaign.finished'),true);
  assert.equal(replay.run('Campaign.finalReady()'),false);
});
test('백두산 결전의 성벽 함락은 재도전을 열고 봉인 승리로 기록되지 않는다',()=>{
  const game=openGame();armFinal(game);beginNight(game);
  assert.ok(game.run('S.battle.enemies.some(e=>e.campaignFinal)'));
  game.run('hurtWall(1e6)');
  assert.equal(game.run('S.phase'),'loss');
  assert.equal(game.run('S.meta.campaign.finished'),false);
  game.run('restart()');
  assert.equal(game.run('Campaign.nodeId()'),'baekdu');
  assert.equal(game.run('Campaign.finalReady()'),false);
  assert.ok(game.run('Campaign.view().canAdvance'));
});

test('순행첩의 연안·해외 지도와 두 주인공 기록은 시간을 멈추고 잠긴 행선지를 살펴볼 수 있다',()=>{
  const game=openGame();
  game.run("openPanel('atlas')");
  assert.ok(game.run('paused()'));
  assert.equal(game.run("activePanel"),'atlas');
  const markup=()=>game.run("$('sheetContent').innerHTML");
  assert.match(markup(),/솔재현 약방/);
  game.run("CampaignAtlas.showPlate('sea');CampaignAtlas.inspect('baekdu')");
  assert.match(markup(),/백두산 무당터/);
  assert.equal(game.run('Campaign.nodeId()'),'soljae');
  game.run("CampaignAtlas.tab('lore')");
  assert.match(markup(),/고려 향약 수기를 지닌 목사/);
  assert.match(markup(),/솔재현 약방 주인/);
  game.run("closePanel()");
  assert.equal(game.run('paused()'),false);
});

test('해외 수복은 보부상 확률과 실제 약장 배송에 반영되고 같은 밤에 다시 지급되지 않는다',()=>{
  const game=openGame();
  const initial=game.read('Economy.visitorChances()');
  game.run("S.meta.campaign.record=['qing','japan','ryukyu','vietnam']");
  const changed=game.read('Economy.visitorChances()');
  assert.equal(game.run('Campaign.visitorBonus()'),.06);
  for(const id of Object.keys(changed)) assert.ok(changed[id]>initial[id]);
  const herb=game.run('Campaign.view().shipment.herb');
  const amount=()=>game.run('S.inventory['+JSON.stringify(herb)+']||0');
  beginNight(game);
  const stock=amount(), cash=game.run('S.gold');
  assert.equal(game.run('Campaign.onWin()'),4);
  assert.equal(game.run('S.gold'),cash+4);
  assert.equal(amount(),stock+1);
  assert.equal(game.run('Campaign.onWin()'),0);
  assert.equal(amount(),stock+1);
});

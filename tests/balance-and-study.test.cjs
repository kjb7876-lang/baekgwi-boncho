'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {openGame}=require('./game-runtime.cjs');
const {beginHarvest,enterCamp,beginNight,advanceNight}=require('./support.cjs');

// Mark recovered battlefields the way a finished region stores them, then start a fresh run there.
function recovered(game,fields){
  game.run(`{const c=S.meta.campaign;c.fields=c.fields||{};let left=${fields};
    for(const n of CampaignBook.nodes){if(left<=0)break;const k=Math.min(4,left);c.fields[n.id]=k;left-=k;}}`);
}

test('패배 후 재도전해도 수복한 전장 수에 맞춰 밤의 위협도가 오르고 밤마다 일정하게 하한에 다가간다',()=>{
  const fresh=openGame();
  beginNight(fresh);
  assert.equal(fresh.run('S.battle.threat'),1,'첫 출전의 첫 밤은 기존 1일차 위협을 유지한다');
  const firstHp=fresh.run('Math.max(...S.battle.enemies.map(e=>e.maxHp))');

  const game=openGame();
  recovered(game,32);
  assert.equal(game.run('Battlefields.total()'),32);
  const floor=1+Math.floor(32*.55),t=game.read('Battle.tune');
  beginNight(game);
  assert.equal(game.run('S.battle.threat'),Math.round(floor*t.rampStart));
  assert.ok(game.run('Math.max(...S.battle.enemies.map(e=>e.maxHp))')>firstHp*1.4,'후반 전장의 첫 적이 1일차 적보다 단단하다');
  // The night keeps the value it started with even if the ledger changes mid-battle.
  recovered(game,40);
  assert.equal(game.run('Battle.threat()'),Math.round(floor*t.rampStart));
  advanceNight(game);
  // The floor is approached by a fixed step each night, so a deep campaign takes longer to catch up.
  const deep=1+Math.floor(40*.55);
  const at=w=>game.run('S.wave='+w+';S.battle=Battle.fresh();Battle.threat()');
  assert.equal(at(5),Math.round(deep*t.rampStart+t.rampRate*4));
  assert.ok(at(8)<deep,'여드레째에도 하한에 닿지 않는다');
  assert.equal(at(18),deep);
  assert.equal(at(30),30,'날짜가 하한보다 높으면 날짜를 따른다');
});

test('입문 난이도는 위협도 하한과 재도전 군자금을 쓰지 않고 악몽은 더 높은 하한을 쓴다',()=>{
  const story=openGame();story.run("setDifficulty('story')");recovered(story,24);
  assert.equal(story.run('Battle.threat()'),1);
  const hard=openGame();hard.run("setDifficulty('hard')");recovered(hard,24);
  hard.run('S.wave=16');
  assert.equal(hard.run('Battle.threat()'),1+Math.floor(24*.65));
  const standard=openGame();recovered(standard,24);standard.run('S.wave=13');
  assert.ok(standard.run('Battle.threat()')<hard.run('Battle.threat()'));
});

test('선포한 백두산 결전은 재도전 직후에도 하한의 정해진 몫 아래로 내려가지 않는다',()=>{
  const game=openGame();
  recovered(game,43);
  game.run("{const c=S.meta.campaign;c.record=CampaignBook.nodes.map(n=>n.id).filter(id=>id!=='baekdu');c.node='baekdu';c.fields.baekdu=3;}");
  const floor=1+Math.floor(43*.55),t=game.read('Battle.tune');
  const ordinary=game.run('Battle.nightThreat()');
  assert.equal(ordinary,Math.round(floor*t.rampStart));
  game.run('S.meta.campaign.armed=true');
  assert.equal(game.run('CampaignEnemies.leadBoss()'),true);
  assert.equal(game.run('Battle.nightThreat()'),Math.round(floor*t.finalShare));
  assert.ok(game.run('Battle.nightThreat()')>=ordinary*3,'패배 직후 첫 밤의 결전이 평소 밤보다 훨씬 무겁다');
});

test('재도전하면 수복한 지역만큼 약방 주인 레벨과 출전 한도가 이어진다',()=>{
  const game=openGame();
  assert.equal(game.run('Roster.cap()'),3);
  game.run("S.meta.campaign.record=['soljae','ferry','pyeongyang','hwanghae'];restart()");
  assert.equal(game.run('S.level'),5);
  assert.equal(game.run('Roster.cap()'),5);
  game.run('S.meta.campaign.record=CampaignBook.nodes.map(n=>n.id).slice(0,10);restart()');
  assert.equal(game.run('S.level'),1+game.run('Battle.tune.veteranCap'));
  const story=openGame();story.run("setDifficulty('story');S.meta.campaign.record=['soljae','ferry'];restart()");
  assert.equal(story.run('S.level'),1);
});

test('적의 수는 후반에 멈추고 체력은 끝까지 오른다',()=>{
  const game=openGame();
  const hp=t=>{const k=game.read('Battle.tune');return k.hpBase+k.hpScale*Math.pow(t,k.hpPower);};
  // Concave: each ten days adds less than the ten before.
  assert.ok(hp(10)-hp(1)>hp(20)-hp(10)&&hp(20)-hp(10)>hp(30)-hp(20)&&hp(30)-hp(20)>hp(40)-hp(30));
  const night=day=>{const g=openGame();g.run('S.cleared='+(day-1)+';nextWave()');beginNight(g);return g.read('({n:S.battle.plan.filter(e=>!e.pack&&!e.rank).length,pack:S.battle.plan.filter(e=>e.pack).length,hp:S.battle.enemies[0].maxHp})');};
  const d2=night(2),d12=night(12),d32=night(32),d42=night(42);
  // 앞장서는 적은 세 경짜리 밤을 기준으로 정하고, 경이 늘면 그만큼 더 온다.
  const many=(n,day)=>Math.round(n*(day<3?3:day<11?4:5)/3);
  assert.equal(d12.n,many(6+Math.floor(12*.8),12));
  assert.equal(d32.n,many(24,32));assert.equal(d42.n,d32.n,'앞장서는 적은 더 늘지 않는다');
  // The pack behind them at least doubles every night, and stops growing too.
  for(const d of [d2,d12,d32])assert.ok(d.pack>=d.n,d.n+'마리에 졸개 '+d.pack);
  assert.equal(d42.pack,d32.pack);
  assert.ok(d12.hp>d2.hp*1.8&&d42.hp>d32.hp*1.2&&d42.hp<d32.hp*1.6);
});

test('성벽은 엽전으로 수리하고 성문에 닿은 보스는 한 번에 성벽을 무너뜨리지 못한다',()=>{
  const game=openGame();
  beginNight(game);
  game.run('S.wall=50');
  game.run("for(let i=0;i<4000&&S.phase==='combat';i++){globalThis.dusk=S.wall;tick(.05);}");
  assert.notEqual(game.run('S.phase'),'loss');
  const left=game.run('dusk');assert.ok(left<50);
  assert.equal(game.run('S.wall'),left,'밤이 지나도 성벽은 저절로 고쳐지지 않는다');
  // Repairs cost coins at the camp: 15% of the wall per repair, the price rising each time that day.
  game.run("Rx.writeDraft('base','쌍화탕');Rx.lockFormula();Weather.spin();Weather.tick(4);Weather.beginHarvest();tick(1);tick(1);tick(1);Weather.tick(200)");
  game.run('S.gold=100');const cost=game.run('Purse.repairCost()');
  assert.ok(game.run('Purse.repair()'));
  assert.ok(Math.abs(game.run('S.wall')-(left+15))<1e-9);assert.equal(game.run('S.gold'),100-cost);
  assert.ok(game.run('Purse.repairCost()')>cost);
  const t=game.read('Battle.tune');
  const perSecond=day=>(t.siegeBase+Math.min(t.siegeCap,Math.round(day*t.siegeGrow)))/t.siegeBeat;
  assert.ok(perSecond(40)*6<100,'제40일 보스가 성문을 여섯 초 두드려도 온전한 성벽은 남는다');
  assert.ok(perSecond(40)>perSecond(10));
});

test('난이도 셋은 적의 체력·걸음·수·타격과 굶은 병사의 약화에서 차례로 무거워진다',()=>{
  const {story,standard,hard}=openGame().read('Battle.curves');
  for(const k of ['vitality','pace','count','harm','impact'])assert.ok(story[k]<standard[k]&&standard[k]<hard[k],k);
  assert.ok(story.hunger.damage>standard.hunger.damage&&story.hunger.incoming<standard.hunger.incoming);
  assert.deepEqual(hard.hunger,standard.hunger,'굶은 병사의 약화는 표준에서 이미 충분히 아프다');
  // The dose panel quotes the numbers of the difficulty being played.
  for(const [id,text] of [['story','공격 −23% · 받는 피해 +13%'],['standard','공격 −50% · 받는 피해 +30%']]){
    const game=openGame();game.run(`setDifficulty('${id}')`);enterCamp(game);
    game.run("S.wave=9;S.day.number=9;for(const k of Object.keys(S.inventory))S.inventory[k]=0;for(const k of Object.keys(S.rx.stock))S.rx.stock[k]=0;for(const u of S.units)u.rxBuff=null");
    assert.ok(game.run('Dosing.campPanel()').includes(text),id);
  }
});

test('가운데 날들의 적은 더 단단해지고 입문은 그 몫을 조금만 받는다',()=>{
  // The first enemy of the same night, without the difficulty's own health multiplier.
  const hp=(id,day)=>{const g=openGame();g.run(`setDifficulty('${id}');S.cleared=${day-1};nextWave()`);beginNight(g);return g.run('S.battle.enemies[0].maxHp/Battle.curve().vitality');};
  const plain=day=>{const g=openGame();g.run(`Battle.tune.swell=[[1,1]];S.cleared=${day-1};nextWave()`);beginNight(g);return g.run('S.battle.enemies[0].maxHp/Battle.curve().vitality');};
  const push=(id,day)=>hp(id,day)/plain(day);
  assert.ok(Math.abs(push('standard',1)-1)<.001,'첫 밤은 그대로다');
  assert.ok(push('standard',17)>push('standard',7)&&push('standard',7)>1);
  for(const [a,b] of [[2,3],[3,6],[6,17],[17,29],[29,44]])assert.ok(push('standard',b)>push('standard',a),b+'일째는 '+a+'일째보다 무겁다');
  assert.ok(push('standard',2)<1.2&&push('standard',3)>1.5,'첫 이틀만 배우는 밤이고 셋째 날부터 제 난이도다');
  assert.ok(push('story',17)>1&&push('story',17)-1<(push('standard',17)-1)*.5);
  // After a restart the threat runs ahead of the days; a ten-day squad still meets only the tenth day's share.
  const again=flat=>{const g=openGame();if(flat)g.run('Battle.tune.swell=[[1,1]]');g.run('Battlefields.total=()=>43;S.cleared=9;nextWave()');beginNight(g);
    assert.ok(g.run('S.battle.threat')>=13);return g.run('S.battle.enemies[0].maxHp');};
  assert.ok(Math.abs(again(false)/again(true)-push('standard',10))<.001);
});

test('무너질 때마다 다음 도전의 성문 피해가 7%씩 다섯 번까지 줄고, 악몽에는 없으며, 이기면 처음으로 돌아간다',()=>{
  const game=openGame();
  const hit=()=>{beginNight(game);const lost=game.run('(()=>{const a=S.wall;hurtWall(10);return a-S.wall})()');return Math.round(lost*100)/100;};
  assert.equal(hit(),10);
  for(let n=1;n<=6;n++){
    game.run('hurtWall(1e6)');assert.equal(game.run('S.phase'),'loss');assert.equal(game.run('S.meta.falls'),n);
    assert.ok(game.run('resultPanel()').includes('성문 피해 −'+Math.min(35,7*n)+'%'));
    game.run('restart()');assert.equal(hit(),Math.round(1000*(1-.07*Math.min(5,n)))/100);
  }
  game.run("S.difficulty='hard'");assert.equal(game.run('Battle.mercy()'),0);
  game.run("S.difficulty='standard';S.phase='relic';S.cleared=30;finishRelic()");
  assert.equal(game.run('S.phase'),'victory');assert.equal(game.run('Battle.mercy()'),0);
  // Whatever an old or damaged save carries, the gate never takes more than its full share.
  for(const v of ['undefined','null','-4','"x"','1e9']){const m=game.run('S.meta.falls='+v+';Battle.mercy()');assert.ok(m>=0&&m<=.35+1e-9,v);}
});

test('온전한 성문은 웬만한 하룻밤에 통째로 무너지지 않고, 난이도가 오를수록 그 버팀이 약해진다',()=>{
  // One hundred raw damage against a whole gate of one hundred, in blows of five.
  const left=id=>{const g=openGame();g.run(`setDifficulty('${id}')`);beginNight(g);g.run('S.wall=S.maxWall=100;S.battle.wallDamage=0;for(let i=0;i<20;i++)hurtWall(5)');return g.read('[S.phase,S.wall]');};
  const [story,standard,hard]=['story','standard','hard'].map(left);
  for(const [phase] of [story,standard,hard])assert.equal(phase,'combat');
  assert.ok(story[1]>standard[1]&&standard[1]>hard[1]&&hard[1]>0,[story,standard,hard].map(a=>a[1]).join(' > '));
  // A big single blow is cut only for the part past the line.
  const g=openGame();beginNight(g);g.run('S.wall=S.maxWall=100;S.battle.wallDamage=0;hurtWall(60)');
  const {from,share}=g.read('Battle.curve().brace');
  assert.equal(Math.round(g.run('S.wall')),Math.round(100-100*from-(60-100*from)*share));
  // A gate that was already broken down gets no such promise.
  const worn=openGame();beginNight(worn);worn.run('S.maxWall=100;S.wall=30;S.battle.wallDamage=0;hurtWall(30)');
  assert.equal(worn.run('S.phase'),'loss');
});

test('성문이 멀쩡한 밤이 이어지면 앙심이 쌓여 적이 단단해지고 보상이 늘며, 한 대 맞으면 풀린다',()=>{
  const game=openGame(),{step,max,from}=game.read('Battle.curve().grudge');
  beginNight(game);
  const hold=(day,blow)=>{game.run(`S.wave=${day};S.battle.wallDamage=0`);if(blow)game.run('hurtWall(4)');return game.run('Battle.settle()');};
  hold(from-1,false);assert.equal(game.run('Battle.grudge()'),0,'첫 이틀은 앙심 없이 치른다');
  for(let n=1;n<=max+2;n++){const pay=hold(from-1+n,false);assert.equal(pay,3*Math.min(max,n-1));assert.equal(game.run('Battle.grudge()'),Math.min(max,n));}
  assert.ok(game.run('grudgeNews()').includes('앙심 '+max+'단'));
  hold(17,true);assert.equal(game.run('Battle.grudge()'),0);
  // The same night, with and without the grudge: only health changes.
  const foe=n=>{const g=openGame();g.run(`S.cleared=8;nextWave();S.grudge=${n}`);beginNight(g);return g.read('(({maxHp,speed,armor})=>({maxHp,speed,armor}))(S.battle.enemies[0])');};
  const calm=foe(0),angry=foe(3);
  assert.ok(Math.abs(angry.maxHp/calm.maxHp-(1+3*step))<.001);assert.equal(angry.speed,calm.speed);assert.equal(angry.armor,calm.armor);
  for(const v of ['undefined','null','-4','"x"','1e9']){const n=game.run('S.grudge='+v+';Battle.grudge()');assert.ok(n>=0&&n<=max,v);}
  // A new run starts calm, and 입문 carries the least.
  game.run('S.grudge=5;restart()');assert.equal(game.run('Battle.grudge()'),0);
  const c=game.read('Battle.curves');assert.ok(c.story.grudge.step*c.story.grudge.max<c.standard.grudge.step*c.standard.grudge.max);
  assert.ok(c.story.grudge.from===7&&c.standard.grudge.from===3&&c.hard.grudge.from===3,'입문은 첫 이레, 나머지는 첫 이틀에 앙심이 쌓이지 않는다');
});

test('약재도 수리도 사지 않는 사람은 악몽, 표준, 입문 순으로 더 오래 버틴다',()=>{
  const {campaign}=require('../scripts/balance_sim.cjs');
  // Nights held on the first attempt, up to twenty, as the mean of several boards. One board swings by five nights either way,
  // so the two tiers that lie close together are played on eight; 입문 holds all twenty on every board and needs only three.
  const held=(difficulty,boards)=>Array.from({length:boards},(_,i)=>campaign({seed:18210321+i*7919,difficulty,policy:'idle',first:20}).nights.filter(n=>n.won).length).reduce((a,b)=>a+b,0)/boards;
  const story=held('story',3),standard=held('standard',8),hard=held('hard',8);
  assert.ok(hard<standard&&standard<story,[hard,standard,story].join(' < '));
  assert.ok(story>=15,'입문은 살림을 몰라도 보름 안팎을 지킨다: '+story);
});

test('재도전 군자금은 수복 지역 수에 비례해 한 번만 지급되고 상한을 넘지 않는다',()=>{
  const game=openGame();
  game.run("S.meta.campaign.record=['soljae','ferry','pyeongyang'];S.gold=999");
  game.run('restart()');
  assert.equal(game.run('S.gold'),90+3*18);
  game.run('S.meta.campaign.record=CampaignBook.nodes.map(n=>n.id).slice(0,10)');
  game.run('restart()');
  assert.equal(game.run('S.gold'),90+180);
  const story=openGame();story.run("setDifficulty('story');S.meta.campaign.record=['soljae','ferry']");
  story.run('restart()');
  assert.equal(story.run('S.gold'),90);
});

test('처방 봉인 뒤 앞 단계의 안내가 천기 단계 조작부를 덮지 않는다',()=>{
  const game=openGame();
  game.run('toast("당귀수산 원방 선택 · 확인 후 봉인하세요.")');
  assert.ok(game.run("$('toast').classList.contains('show')"));
  assert.ok(game.run('Rx.writeDraft("base","쌍화탕")'));
  assert.ok(game.run('Rx.lockFormula()'));
  assert.equal(game.run('S.day.stage'),'weather');
  assert.equal(game.run("$('toast').classList.contains('show')"),false);
});

test('작은 화면의 새벽 내구도 표시는 지형 줄과 같은 행에 놓여 지형 이름을 가리지 않는다',()=>{
  const css=fs.readFileSync('src/game.css','utf8');
  assert.match(css,/\[data-stage=intel\],\[data-stage=weather\]\) \.fieldFrame\{display:grid/);
  assert.match(css,/\.fieldFrame>\.fieldFoot\{position:static;grid-column:1/);
  assert.match(css,/\.fieldFrame>#terrainBrief\{grid-column:2/);
});

test('새 본초 카드 22종은 약전 개별 원문에 연결되고 재고·부위 문제와 이어진다',()=>{
  const game=openGame();
  const added=['천궁','인삼','육계','시호','황금','길경','아출','대추','방풍','창출','맥문동','마황','방기','지황','숙지황','강활','독활','오미자','목단피','산약','승마','백지'];
  const cards=game.read(`${JSON.stringify(added)}.map(n=>({n,h:StudyHerbs[n],known:IngredientStock.known(n)}))`);
  for(const {n,h,known} of cards){
    assert.ok(h,n);assert.ok(known,n+' 재고 연결');
    assert.match(h.refs[0].url,/^https:\/\/www\.mfds\.go\.kr\/files\/upload\/herbmed\/photo_data\/KP_\d+\.pdf$/,n);
    assert.ok(h.origin.includes('('),n+' 학명');
    assert.match(h.checked,/기원·약용 부위/);
  }
  // A card without a separately read term says so rather than inventing one.
  assert.match(game.run('StudyHerbs.천궁.traditional'),/아직 별도 문헌으로 검수하지 않았습니다/);
  assert.match(game.run('StudyHerbs.길경.traditional'),/선폐거담\(宣肺祛痰\)/);
  const quiz=game.read(`StudyCore.cards().filter(c=>c.type==='herb').map(c=>c.id)`);
  for(const n of added)assert.ok(quiz.includes('herb:부위:'+n),n+' 약용 부위 문제');
});

test('본초 카드는 100종을 넘고 새 카드마다 공개 원문 출처·검수 범위·부위 문제를 갖는다',()=>{
  const game=openGame();
  const cards=game.read(`Object.entries(StudyHerbs).map(([n,h])=>({n,checked:h.checked||'',url:(h.refs[0]||{}).url||'',known:IngredientStock.known(n),traditional:h.traditional}))`);
  assert.ok(cards.length>=100,'본초 카드 '+cards.length+'종');
  const sourced=cards.filter(c=>/관능검사지침|홍콩중약재표준|규격집|대한민국약전/.test(c.checked));
  assert.ok(sourced.length>=86,'출처 대조 카드 '+sourced.length);
  const allowed=/^https:\/\/(www\.mfds\.go\.kr\/files\/upload\/herbmed\/photo_data\/|m\.korea\.kr\/expertWeb\/|(www\.)?cmro\.gov\.hk\/hkcmms\/vol\d+\/pdf_e\/)/;
  for(const c of sourced){
    assert.match(c.url,allowed,c.n+' 출처');
    assert.ok(c.known,c.n+' 재고 연결');
  }
  // Foreign standards are labelled as possibly differing from the Korean compendia.
  const hk=game.read(`StudyHerbs.석창포`);
  assert.match(hk.checked,/홍콩중약재표준.*다를 수 있음/);
  assert.match(hk.refs[0].title,/한국 약전 기원과 다를 수 있음/);
  // New cards never carry made-up efficacy wording.
  for(const n of ['감국','형개','향부자','소자'])assert.match(game.run(`StudyHerbs.${n}.traditional`),/아직 별도 문헌으로 검수하지 않았습니다/);
  const quiz=game.read(`StudyCore.cards().filter(c=>c.type==='herb').map(c=>c.id)`);
  for(const c of sourced)assert.ok(quiz.includes('herb:부위:'+c.n),c.n+' 약용 부위 문제');
});

test('전탕실의 약첩 설명은 창작 전투 효과임을 실제 약효와 구분해 표시한다',()=>{
  const game=openGame();enterCamp(game);
  const html=game.run("Rx.panel?Rx.panel('brew'):panelContent('brew')");
  assert.match(String(html),/창작 전투 효과 · 실제 약효·복용 정보 아님/);
});

test('표준 캠페인은 버튼으로 할 수 있는 행동만으로 완주되고 백두산 결전은 약해진 적으로 치르지 않는다',()=>{
  // scripts/balance_sim.cjs plays through the same calls as the buttons; it never edits the ledger.
  const {campaign}=require('../scripts/balance_sim.cjs');
  const run=campaign({seed:18210321,difficulty:'standard',policy:'steady',maxDays:120});
  assert.equal(run.finished,true,'표준 난이도 완주');
  // Since the nights grew twice as long and harder (docs/four-ranks-2026-12-31.md) a plain hand loses 2-6 nights on the way
  // (mean 3.7, 16 whole campaigns, every one finished). It was 1-4 before.
  assert.ok(run.losses<=6,'패배 '+run.losses);
  const last=run.nights.at(-1),floor=1+Math.floor(43*.55);
  assert.equal(last.kind,'boss');
  assert.ok(last.threat>=Math.round(floor*.75),'결전 위협도 '+last.threat);
  // Pressure is spread out: no defended night takes most of the wall. Over 12 standard/steady
  // seeds the worst defended night ranged 18-74 (mean 46) while the gate was rarely in danger. Since a short harvest
  // weighs on the whole camp and the nights are longer it is 49-94 (mean 73, 11 seeds, 1-4 lost nights each). The gate no longer mends itself; coins buy repairs.
  const worst=Math.max(...run.nights.filter(n=>n.won).map(n=>n.wallLost));
  assert.ok(worst<=105,'하룻밤 최대 성벽 손실 '+worst);
  // Coins stay scarce: the steady player never sits on a large hoard.
  assert.ok(Math.max(...run.nights.map(n=>n.gold))<400,'엽전 최고치');
});

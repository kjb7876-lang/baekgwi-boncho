'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginNight}=require('./support.cjs');

test('지역 배경은 로딩·실패 중 대체 그림을 그리고 해독한 네 장만 보관하며 게임 난수를 소비하지 않는다',()=>{
  const game=openGame(),seed=game.run('S.rngState');
  game.run(`window.loadedArt=[];window.drawn=[];window.fallbacks=0;
    window.Image=class {constructor(){this.complete=false;this.naturalWidth=0;loadedArt.push(this);}};
    window.paintTest={drawImage(image){drawn.push(image.src);}};
    window.paintFallback=()=>{fallbacks++};`);
  game.run(`for(let i=0;i<8;i++)CampaignScenery.background(paintTest,'ferry',paintFallback)`);
  assert.equal(game.run('loadedArt.length'),1);
  assert.equal(game.run('fallbacks'),8);
  game.run(`window.repaintCount=0;window.originalRelayout=MobilePlay.relayout;
    MobilePlay.relayout=()=>{repaintCount++;originalRelayout();};
    loadedArt[0].complete=true;loadedArt[0].naturalWidth=1350;loadedArt[0].onload();
    CampaignScenery.background(paintTest,'ferry',paintFallback)`);
  assert.equal(game.run('repaintCount'),1,'an image finishing during pause must invalidate the cached frame');
  assert.equal(game.run('drawn.length'),1);
  assert.ok(game.run("drawn[0]===CampaignScenery.profile('ferry').source"));
  game.run(`for(const n of CampaignBook.nodes)CampaignScenery.background(paintTest,n.id,paintFallback)`);
  assert.equal(game.run('CampaignScenery.cacheSize()'),4);
  // Decode failure must not create an Image every animation frame or draw broken pixels.
  game.run(`CampaignScenery.background(paintTest,'soljae',paintFallback);loadedArt.at(-1).onerror();window.made=loadedArt.length;for(let i=0;i<600;i++)CampaignScenery.background(paintTest,'soljae',paintFallback)`);
  assert.equal(game.run('loadedArt.length'),game.run('made'));
  assert.equal(game.run('CampaignScenery.cacheSize()'),4);
  assert.equal(game.run('S.rngState'),seed);
  const encoded=game.run("CampaignScenery.profile('baekdu').source.split(',')[1]");
  const binary=Buffer.from(encoded,'base64');
  assert.equal(binary.toString('ascii',0,4),'RIFF');
  assert.equal(binary.toString('ascii',8,12),'WEBP');
});

test('백귀무당 단계 설명보다 실제 성문 저주와 차단 직후 결과가 먼저 표시된다',()=>{
  const game=openGame();
  game.run(`Object.assign(S.meta.campaign,{record:CampaignBook.nodes.filter(n=>n.id!=='baekdu').map(n=>n.id),node:'baekdu',progress:{baekdu:{wins:1,purified:2,supply:1}}});Campaign.init(true);S.meta.campaign.fields.baekdu=3;Campaign.act('advance')`);
  beginNight(game);
  game.run('for(let i=0;i<150&&!Battle.riteStatus().ready;i++)tick(.05)');
  game.run(`window.finalEnemy=S.battle.enemies.find(e=>e.campaignFinal);
    CampaignEnemies.phase(finalEnemy,2);finalEnemy.channel=2.7;finalEnemy.castRx='사물탕';finalEnemy.breakHits=1;`);
  const warning=game.read('Battle.status()');
  assert.equal(warning.label,'성문 저주');
  assert.equal(warning.seconds,2.7);
  assert.match(warning.detail,/사물탕 명중 1\/2/);
  assert.match(warning.detail,/축귀/);
  assert.ok(game.run('Battle.exorcise()'));
  assert.equal(game.run('finalEnemy.channel'),0);
  assert.notEqual(game.run('Battle.status().label'),'성문 저주');
  assert.match(game.run('Battle.status().label'),/계약에 금|주술 차단/);
  game.run('finalEnemy.channel=1;finalEnemy.gone=true');
  assert.notEqual(game.run('Battle.status().label'),'성문 저주');
});

test('지도에서 미개척 백두산 풍경을 살펴봐도 실제 전장과 날씨는 바뀌지 않는다',()=>{
  const game=openGame(),before=game.read('[Campaign.nodeId(),S.day.weather,S.rngState]');
  game.run("openPanel('atlas');CampaignAtlas.showPlate('sea');CampaignAtlas.inspect('baekdu');CampaignAtlas.field('baekdu-4')");
  const panel=game.run("$('sheetContent').innerHTML");
  assert.match(panel,/백두산 봉인단 전장 풍경/);
  assert.match(panel,/data:image\/webp;base64,/);
  assert.deepEqual(game.read('[Campaign.nodeId(),S.day.weather,S.rngState]'),before);
  assert.ok(game.run('paused()'));
});

test('44개 전장의 독립 원화가 오프라인 HTML에 포함되고 원본 파일과 정확히 일치한다',()=>{
  const fs=require('node:fs'),crypto=require('node:crypto');
  const game=openGame(),hashes=new Set();
  for(const f of game.read('Battlefields.all')){
    const source=game.run(`CampaignScenery.profile(${JSON.stringify(f.node)},${JSON.stringify(f.id)}).source`);
    assert.ok(source?.startsWith('data:image/'),f.id+' must work offline');
    const bytes=Buffer.from(source.split(',')[1],'base64');
    const path=f.art==='rural'?'src/assets/battle-landscape.png':f.art==='coast'?'src/assets/coastal-outpost.webp':f.art==='fortress'?'src/assets/fortress-outpost.webp':f.art==='baekdu'?'src/assets/baekdu-outpost.webp':'src/assets/fields/'+f.id+'.webp';
    assert.ok(bytes.equals(fs.readFileSync(path)),f.id+' must not silently fall back to another field');
    hashes.add(crypto.createHash('sha256').update(bytes).digest('hex'));
  }
  assert.equal(hashes.size,44);
});

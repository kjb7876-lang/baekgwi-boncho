'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {openGame}=require('./game-runtime.cjs');
const {artBytes,beginNight}=require('./support.cjs');

// A canvas that accepts every drawing call. The scroll's clock is what is under test, not its paint.
function stage({calm=false}={}){
  const brush=()=>new Proxy({},{get:(t,k)=>k in t?t[k]:k==='getImageData'?()=>({data:new Uint8ClampedArray(216*216*4).fill(255)}):()=>({addColorStop(){}}),set:(t,k,v)=>{t[k]=v;return true;}});
  const canvas=()=>({width:0,height:0,clientWidth:390,clientHeight:447,getContext:brush});
  const landscapes=new Proxy({},{get:(_,k)=>String(k)});
  const context=vm.createContext({console,Math,Promise,setTimeout:()=>1,document:{createElement:canvas},
    CombatSprites:{draw(){},frame(){}},ACTOR_SPRITES:{'mudang-3':'mudang'},FIELD_LANDSCAPES:landscapes,
    matchMedia:()=>({matches:calm}),devicePixelRatio:2,
    Image:class{constructor(){this.naturalWidth=1050;this.naturalHeight=350;}set src(v){this.onload?.();}decode(){return Promise.resolve();}}});
  context.window=context;
  vm.runInContext(fs.readFileSync('src/campaign/chapters.js','utf8')+fs.readFileSync('src/homeward.js','utf8')+';this.Homeward=Homeward;this.CampaignBook=CampaignBook;',context);
  return {context,canvas:canvas()};
}
async function walk(options={},press=()=>false){
  const {context:{Homeward,CampaignBook},canvas}=stage(options),said=[];let ended=0,at=0,opened=false;
  Homeward.begin(canvas,{team:['gunner','guard','healer'].map(type=>({type})),open(){opened=true;},say:(who,text)=>{if(text)said.push([who,text]);},done(){ended++;}});
  await new Promise(ok=>setImmediate(ok));
  assert.ok(opened,'그림이 오면 두루마리가 펼쳐진다');
  for(let ms=0;ms<120000&&!ended;ms+=50){at=ms;if(press(ms,Homeward))Homeward.hurry();Homeward.draw(1000+ms);}
  return {said,ended,seconds:at/1000,book:CampaignBook,Homeward};
}

test('귀향길의 그림은 모두 있는 그림이고 지나는 곳은 모두 되찾은 고을이다',()=>{
  const game=openGame(),road=game.read('Homeward.road()'),nodes=game.read('CampaignBook.nodes.map(n=>[n.id,!!n.success,!!n.seal])');
  assert.equal(road.length,7);
  for(const stop of road){
    assert.ok(artBytes(stop.picture).length>10000,stop.id||'산길');
    if(stop.id)assert.deepEqual(nodes.find(n=>n[0]===stop.id),[stop.id,true,true]);
  }
  assert.equal(road.at(-1).id,'soljae');
});

test('두루마리는 봉인단에서 약방까지 쓰인 결말을 차례로 읽고 한 번만 끝난다',async()=>{
  const {said,ended,seconds,book}=await walk();
  assert.equal(ended,1);
  assert.ok(seconds>25&&seconds<60,'걸린 시간 '+seconds+'초');
  assert.deepEqual(said.map(s=>s[0].split(' · ')[0]),['백두산 봉인단','1823년','평양부 성밖','황해도 감영','한양 활인서','세 마을 나루','솔재현 약방','솔재현 약방']);
  // Nothing is told that is not already written in the campaign book.
  const written=book.ending+book.nodes.map(n=>n.success).join('');
  for(const [,text] of said)for(const line of text.match(/[^.]+\./g))assert.ok(written.includes(line.trim()),line);
});

test('두루마리는 누를 때마다 다음 대목으로 넘어가고 움직임을 줄인 화면에서도 끝까지 간다',async()=>{
  const hurried=await walk({},ms=>ms>1000&&ms%1200===0);
  assert.equal(hurried.ended,1);assert.equal(hurried.said.length,8);
  assert.ok(hurried.seconds<14,'서둘러도 '+hurried.seconds+'초');
  const still=await walk({calm:true});
  assert.equal(still.ended,1);assert.equal(still.said.length,8);
  const skipped=await walk({},(ms,h)=>{if(ms===2000)h.finish();return false;});
  assert.equal(skipped.ended,1);assert.equal(skipped.seconds,2);
  assert.equal(skipped.Homeward.hurry(),false,'끝난 뒤에는 누름이 단추로 간다');
});

test('결전에서 이기면 새벽 화면의 단추가 귀향으로 이어지고, 닫고 다시 열어도 결말을 잃지 않는다',()=>{
  const game=openGame();beginNight(game);
  game.run(`Object.assign(S.meta.campaign,{node:'baekdu',record:CampaignBook.nodes.filter(n=>n.id!=='baekdu').map(n=>n.id),armed:true});
    this.shown=[];Ceremony.open=()=>shown.at(-1)==='night';Ceremony.night=(n,f,finale)=>{shown.push('night');this.finale=finale;return true;};Ceremony.home=()=>{shown.push('home');return true;};
    Campaign.onWin=()=>{S.meta.campaign.record.push('baekdu');S.meta.campaign.finished=true;S.day.campaign={...S.day.campaign,ending:true};return 0;};S.wave=20;endWave();`);
  assert.deepEqual(game.read('[shown,finale]'),[['night'],true],'새벽 화면이 먼저 선다');
  assert.equal(game.run('S.meta.campaign.epiloguePending'),true);
  assert.equal(game.run('activePanel'),'');
  const again=openGame({storage:game.storage});
  assert.equal(again.run('activePanel'),'atlas','그림을 띄울 수 없는 곳에서는 순행첩의 글이 결말이다');
  assert.match(again.run('CampaignAtlas.panel()'),/귀향/);
  game.run("shown.push('left');showCampaignEnding()");
  assert.deepEqual(game.read('shown'),['night','left','home']);
  assert.ok(!game.run('S.meta.campaign.epiloguePending'));
  assert.equal(game.run('showCampaignEnding()'),false,'결말은 한 번만 열린다');
});

test('캔버스가 없는 곳에서는 장면이 서지 않고 예전 흐름이 그대로 돈다',()=>{
  const game=openGame();
  assert.deepEqual(game.read("['night','harvest','relic','loss','victory','home'].map(k=>Ceremony[k]({number:1,damage:0,kills:0,reward:0},false))"),[false,false,false,false,false,false]);
  assert.equal(game.run("Ceremony.curtain('night')"),false);
  assert.equal(game.run('Ceremony.open()||Ceremony.covers()'),false);
});

test('장면을 그리는 모듈은 시드 난수를 쓰지 않는다',()=>{
  for(const name of ['title','ceremony','homeward','night-scene','night-stage','camp-scene','day-stage','desk-scene','dawn-desk','yut-scene','harvest-board','harvest-stage','combat-fx','combat-sprites','herb-art','relic-art']){
    const code=fs.readFileSync('src/'+name+'.js','utf8').replace(/\/\*[\s\S]*?\*\//g,'').replace(/^\s*\/\/.*$/gm,'');
    assert.ok(!/\brngn?\(|rngState/.test(code),name);
  }
});

test('a sheet reopened and closed in a hurry takes one step back, never two, so a phone stays in the game',()=>{
  const game=openGame();
  const steps=game.read(`(()=>{
    let back=0;window.history={state:null,pushState(s){this.state=s;},back(){back++;}};
    window.matchMedia=()=>({matches:true,addEventListener(){},addListener(){}});MobilePlay.init();
    // The browser takes the step later, so both closings happen before the state changes.
    openPanel('settings');closePanel();openPanel('settings');closePanel();return back;
  })()`);
  assert.equal(steps,1);
});

'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {openGame}=require('./game-runtime.cjs');
const {artBytes}=require('./support.cjs');

const LEADERS=`[...Battle.bosses.map(b=>CombatSprites.enemyKey({boss:true,horn:b.horn})),...CampaignBook.nodes.filter(n=>n.rx).map(n=>CombatSprites.enemyKey({...Battle.foes.find(f=>f.rx===n.rx),name:n.boss})),
  ...['인삼','당귀','황련'].map(h=>CombatSprites.enemyKey({campaignFamily:'귀약수',campaignHerb:h})),CombatSprites.enemyKey({campaignFamily:'시근귀'}),CombatSprites.enemyKey({campaignFamily:'융합귀'}),...[1,2,3].map(phase=>CombatSprites.enemyKey({campaignFinal:true,phase}))]`;

// The painter on a brush that accepts every call but refuses a number that is not one.
function easel(){
  const bad=[],paint={};
  const brush=()=>new Proxy({},{get:(t,k)=>k in t?t[k]:(...a)=>{if(a.some(v=>typeof v==='number'&&!Number.isFinite(v)))bad.push(String(k)+' '+a.join());return {addColorStop(){}};},set:(t,k,v)=>{if(typeof v==='number'&&!Number.isFinite(v))bad.push(String(k)+'='+v);t[k]=v;return true;}});
  const canvas=()=>({width:0,height:0,clientWidth:390,clientHeight:844,style:{},classList:{toggle(){},remove(){}},getContext:brush});
  const any=new Proxy({},{get:(_,k)=>String(k)}),frames=[];
  const context=vm.createContext({console,Math,Promise,Map,performance:{now:()=>0},document:{hidden:false,createElement:canvas},setTimeout:fn=>{fn();return 1;},clearTimeout(){},cancelAnimationFrame(){},requestAnimationFrame:fn=>{frames.push(fn);return 1;},
    CombatSprites:{draw(){},frame(){}},CombatFX:{thrifty:()=>false},TitleScreen:{art:any},CampaignAtlas:{sheet:()=>''},AtlasMaps:{land:{coast:'',roads:''}},Path2D:class{},sfx:key=>{(paint.heard=paint.heard||[]).push(key);},
    ACTOR_SPRITES:any,FIELD_LANDSCAPES:any,CAMPAIGN_LANDSCAPES:any,BOSS_PORTRAITS:any,matchMedia:()=>({matches:false}),devicePixelRatio:2,
    Image:class{constructor(){this.naturalWidth=1050;this.naturalHeight=350;}decode(){return Promise.resolve();}}});
  context.window=context;vm.runInContext(fs.readFileSync('src/tableau.js','utf8')+';this.Tableau=Tableau;',context);
  return {bad,paint,async play(which,seconds=9){
    let up=false;frames.length=0;paint.heard=[];context.Tableau.show(canvas(),which,()=>{up=true;});
    for(let i=0;i<4;i++)await new Promise(ok=>setImmediate(ok));
    assert.ok(up,'그림이 선다');
    for(let ms=0;ms<seconds*1000;ms+=50){const f=frames.pop();assert.ok(f,'다음 장이 이어진다');frames.length=0;f(1000+ms);}
    assert.ok(context.Tableau.time()>seconds*.8);
    return paint.heard;
  }};
}

test('말하는 우두머리마다 화면을 채울 큰 얼굴 그림이 있다',()=>{
  const game=openGame(),keys=game.read(LEADERS),art=game.read('BOSS_PORTRAITS');
  for(const key of keys){assert.ok(art[key],key);assert.ok(artBytes(art[key]).length>10000,key);}
  assert.deepEqual(Object.keys(art).sort(),[...new Set(keys)].sort(),'쓰지 않는 그림은 싣지 않는다');
});

test('서막 다섯 장면은 끝까지 그려지고 북과 인장은 대사에 맞춰 울린다',async()=>{
  const stand=easel(),heard=[];
  for(let i=0;i<5;i++)heard.push(await stand.play(i));
  assert.deepEqual(stand.bad,[]);
  assert.ok(heard[1].filter(k=>k==='drum').length>=2,'무덤 너머의 북소리');
  assert.ok(heard[3].includes('stamp'),'주인 잃은 인장');
});

test('우두머리 열아홉과 열한 거점의 그림이 모두 끝까지 그려진다',async()=>{
  const game=openGame(),stand=easel();
  for(const key of new Set(game.read(LEADERS)))await stand.play({foe:key,art:'soljae-2',color:'#c57e69',phase:0},3);
  for(const node of game.read('CampaignBook.nodes.map(n=>n.id)'))for(const mode of ['mend','arrive'])await stand.play({node,art:node+'-2',mode,shade:mode==='mend'?'':'sigeun-gwi',big:node==='baekdu'},4);
  assert.deepEqual(stand.bad.slice(0,3),[]);
});

test('한 글자씩 번지는 글은 원문을 그대로 품고, 낭독기에는 온전한 문장이 간다',()=>{
  const game=openGame(),line='“나리, 죽은 이들이 나루를 건너옵니다.”';
  const html=game.run('TitleScreen.soak('+JSON.stringify(line)+',.5)');
  assert.equal(html.replace(/<[^>]+>/g,''),line);
  assert.match(html,/aria-hidden="true"/);
});

test('무너진 밤은 우리말 차례로 센다',()=>{
  const game=openGame();
  assert.deepEqual(game.read('[1,2,3,10,11,20,21,34,99,100].map(Ceremony.nth)'),['첫 번째','두 번째','세 번째','열 번째','열한 번째','스무 번째','스물한 번째','서른네 번째','아흔아홉 번째','100번째']);
});

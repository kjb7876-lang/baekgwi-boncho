'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginNight}=require('./support.cjs');

test('처방 장부·순행·보스 단계·아군의 실제 데이터가 서로 다른 원화 47장에 연결된다',()=>{
  const game=openGame();
  const keys=game.read(`(()=>{
    const ordinary=Battle.foes.slice(0,18).map(CombatSprites.enemyKey);
    const seals=new Map();
    for(const f of Battle.foes.slice(18)){
      const key=CombatSprites.enemyKey(f);
      if(key!==CombatSprites.enemyKey({...f,name:f.name+' 선봉장',elite:true})||
         key!==CombatSprites.enemyKey({...f,name:'지역 간부',campaignFamily:'간부귀'}))throw Error(f.name);
      seals.set(f.name,key);
    }
    const ghosts=[1,4,7,2].map(i=>CampaignEnemies.decorate(Battle.foes[0],S.wave,i,Battle.foes));
    const stage=Campaign.stageIndex;
    Campaign.stageIndex=()=>3;
    ghosts.push(CampaignEnemies.decorate(Battle.foes[0],S.wave,5,Battle.foes));
    Campaign.stageIndex=stage;
    const final={campaignFinal:true,horn:25,age:4};
    const phases=[1,2,3].map(p=>{CampaignEnemies.phase(final,p);return CombatSprites.enemyKey(final);});
    return {ordinary,seals:Object.fromEntries(seals),ghosts:ghosts.map(CombatSprites.enemyKey),
      bosses:Battle.bosses.map(CombatSprites.enemyKey),phases,units:Object.keys(Roster.heroes).concat('pastor','missionary')};
  })()`);
  assert.deepEqual(keys.ordinary.map(k=>k.slice(0,3)),Array.from({length:18},(_,i)=>'h'+String(i+1).padStart(2,'0')));
  assert.deepEqual(keys.seals,{'청풍 서귀':'seo-cheongpung','호벽 서귀':'seo-hobyeok','천랑 서귀':'seo-cheonrang',
    '연월 서귀':'seo-yeonwol','낙성 서귀':'seo-nakseong','금성 서귀':'seo-geumseong'});
  assert.deepEqual(keys.ghosts.slice().sort(),['gwiyaksu-insam','gwiyaksu-danggwi','gwiyaksu-hwangryeon','sigeun-gwi','yunghap-gwi'].sort());
  assert.deepEqual(keys.phases,['mudang-1','mudang-2','mudang-3']);
  assert.deepEqual(keys.bosses.map(k=>k.slice(0,3)),['h20','h21','h22','h23','h24']);
  const expected=[...keys.ordinary,...Object.values(keys.seals),...keys.ghosts,...keys.bosses,...keys.phases,...keys.units].sort();
  assert.equal(new Set(expected).size,47);
  assert.deepEqual(game.read('Object.keys(window.ACTOR_SPRITES).sort()'),expected);
  const extra=game.read(`(()=>{
    const entry=MateriaCatalogue.entries.find(e=>!e.official&&!Battle.foes.some(f=>f.rx===e.key));
    const foe=ArchivePlay.foe(entry.key);
    return [foe.name,CombatSprites.enemyKey(foe)];
  })()`);
  assert.equal(extra[1],keys.seals[extra[0]],'extended books can commission a seal outside the original 100');
  assert.equal(game.run("CombatSprites.enemyKey({...Battle.foes[2],name:'무당의 시근귀',campaignFamily:'시근귀'})"),'sigeun-gwi');
});

test('지연 해독·캐시 퇴거·손상된 그림·저사양의 대체 렌더링이 난수를 소비하지 않는다',()=>{
  const game=openGame(),seed=game.run('S.rngState');
  game.run(`window.created=[];window.blits=[];window.repaints=0;window.ACTOR_FOOT_X={};
    MobilePlay.relayout=()=>repaints++;
    window.Image=class {constructor(){this.complete=false;this.naturalWidth=0;created.push(this);}};
    window.brush={drawImage(...args){blits.push(args)}};
    window.spr=()=>CombatSprites.draw(brush,'gunner',64);
  `);
  assert.equal(game.run('spr()||spr()'),false);
  assert.equal(game.run('created.length'),1);
  game.run('Object.assign(created[0],{complete:true,naturalWidth:192});created[0].onload()');
  assert.equal(game.run('repaints'),1);
  assert.equal(game.run('spr()'),true);
  assert.deepEqual(game.read('blits[0].slice(1)'),[-32,-60,64,64]);
  game.run('window.ACTOR_FOOT_X.gunner=.375;spr()');
  assert.deepEqual(game.read('blits[1].slice(1)'),[-24,-60,64,64]);
  game.run(`CombatSprites.draw(brush,'hunter',64);created.at(-1).onerror();
    for(const key of Object.keys(ACTOR_SPRITES))CombatSprites.draw(brush,key,64);`);
  assert.equal(game.run("created.filter(image=>image.src===ACTOR_SPRITES.hunter).length"),1);
  assert.ok(game.run('created.filter(i=>i.onload).length<=24'));
  assert.equal(game.run("CombatSprites.draw(brush,'hunter',64)"),false);
  game.run('window.Image=undefined');
  assert.equal(game.run("CombatSprites.draw(brush,'gunner',64)"),false);
  assert.equal(game.run('S.rngState'),seed);
});

test('실제 전투 Canvas에서 아군·목사·주술귀를 그리고 그림 위에서 체력·피격·계약 봉인을 갱신한다',()=>{
  const game=openGame();
  beginNight(game);
  game.run(`window.Image=class {constructor(){this.complete=true;this.naturalWidth=192;}};
    window.Path2D=class {constructor(shape){this.shape=shape;}};
    CampaignScenery.background=()=>true;
    const spriteKeys=new Map(Object.entries(ACTOR_SPRITES).map(([k,v])=>[v,k]));
    window.painted=[];window.sealLines=0;window.bars=[];window.hitSparks=0;
    const brush=new Proxy({
      drawImage(image){painted.push(spriteKeys.get(image.src));},
      fillRect(x,y,w,h){bars.push([this.fillStyle,w]);},
      stroke(){if(this.strokeStyle==='#d9add0')sealLines++;},
      fill(){if(this.fillStyle==='#fff1be')hitSparks++;},
      createLinearGradient(){return {addColorStop(){}};},createRadialGradient(){return {addColorStop(){}};}
    },{get:(o,k)=>k in o?o[k]:()=>{}});
    const canvas={getBoundingClientRect:()=>({width:390,height:152}),getContext:()=>brush};
    S.battle.pastor=true;S.battle.riteGlow=3;
    const original=S.battle.enemies[0];
    S.battle.enemies=[{...original,horn:25,boss:true,campaignFinal:true,phase:2,seals:2,hit:.12,hp:40,maxHp:80}];
    window.render=()=>Battle.draw(canvas,.3);
    render();`);
  const painted=game.read('painted');
  for(const ally of game.read('S.units.filter(u=>u.slot>=0&&u.slot<9).map(u=>u.type)'))assert.ok(painted.includes(ally));
  assert.ok(painted.includes('pastor')&&painted.includes('mudang-2'));
  assert.equal(game.run('sealLines'),2);
  assert.ok(game.run("bars.some(([color,w])=>color==='#e99a64'&&w===13)"));
  assert.equal(game.run('hitSparks'),1);
  game.run("CampaignEnemies.phase(S.battle.enemies[0],3);S.battle.enemies[0].hit=0;render()");
  assert.ok(game.run("painted.includes('mudang-3')"));
  assert.equal(game.run('sealLines'),2);
  assert.equal(game.run('hitSparks'),1);
  // When decoding is unavailable, regular bodies and both special campaign bodies still draw as vectors.
  game.run('window.Image=undefined;painted.length=0;S.battle.enemies.push({...original});render()');
  assert.equal(game.run('painted.length'),0);
});

test('휴대폰 전장에서는 원화를 키우고, 세로로 눌린 띠에서도 원화 비율을 지킨다',()=>{
  const game=openGame(),seed=game.run('S.rngState');
  game.run(`window.Image=class {constructor(){this.complete=true;this.naturalWidth=192;}};window.ACTOR_FOOT_X={};
    window.calls=[];
    window.fakeBrush=(a,d)=>({getTransform:()=>({a,b:0,c:0,d}),save(){calls.push('save')},restore(){calls.push('restore')},
      scale(x,y){calls.push(['scale',x,+y.toFixed(3)])},rotate(){},drawImage(i,...r){calls.push(['blit',...r.map(v=>+v.toFixed(2))])}});`);
  game.run("CombatSprites.frame(1200);CombatSprites.draw(fakeBrush(1,1),'gunner',64)");
  assert.deepEqual(game.read('calls'),[['blit',-32,-60,64,64]]);
  assert.equal(game.run('CombatSprites.top'),60);
  game.run("calls.length=0;CombatSprites.frame(374);CombatSprites.draw(fakeBrush(.83,.523),'gunner',64)");
  const calls=game.read('calls');
  assert.equal(calls[0],'save');
  assert.equal(calls[1][0],'scale');
  assert.ok(Math.abs(calls[1][2]-.83/.523)<.01,'vertical squeeze is undone');
  assert.deepEqual(calls[2],['blit',-37.76,-70.8,75.52,75.52]);
  assert.ok(Math.abs(game.run('CombatSprites.top')-70.8*.83/.523)<.1);
  assert.equal(game.run('S.rngState'),seed);
});

test('휴대폰의 낮은 전장 띠는 배경을 납작하게 누르지 않고 하늘을 잘라 보이며, 터치 좌표도 같은 창을 쓴다',()=>{
  const game=openGame();
  const near=game.read('Battle.view(390,152)');
  assert.deepEqual([near.x,near.y],[0,0],'near 900:350 the whole field fills the box');
  for(const [w,h] of [[312,76],[374,92],[396,116],[549,135]]){
    const v=game.read(`Battle.view(${w},${h})`);
    assert.ok(v.sx/v.sy<=1.1001,'horizontal/vertical scale stays within 10%');
    assert.equal(v.x,0);
    assert.ok(v.y>0&&v.y+h/v.sy<=350.001,'crop stays inside the field');
    assert.ok(v.y+h/v.sy>=322,'the back formation row stays visible');
    // Tapping the centre of a formation tile selects that tile.
    const slot=game.read(`(()=>{const p=Battle.cell(4),v=Battle.view(${w},${h});
      const canvas={getBoundingClientRect:()=>({left:0,top:0,width:${w},height:${h}})};
      return Battle.pick(canvas,{clientX:(p.x-v.x)*v.sx,clientY:(p.y-v.y)*v.sy});})()`);
    assert.equal(slot,4);
  }
  const tall=game.read('Battle.view(400,300)');
  assert.ok(tall.x>0&&tall.y===0&&tall.sy/tall.sx<=1.1001);
});

test('모든 아군 그림에 무기 끝과 몸 나눔 정보가 있고, 좌표는 원화 안에 있다',()=>{
  const game=openGame();
  const {rigs,units}=game.read(`({rigs:CombatSprites.rigs,units:Object.keys(Roster.heroes)})`);
  for(const type of units){
    const rig=rigs[type];
    assert.ok(rig&&rig.tip,type);
    const pts=[rig.tip,...(rig.arm?[rig.arm.pivot,...rig.arm.poly]:[])];
    for(const [x,y] of pts)assert.ok(x>=0&&x<=192&&y>=0&&y<=192,type+' '+x+','+y);
    assert.ok(rig.hip>90&&rig.hip<160,type);
  }
});

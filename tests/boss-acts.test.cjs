'use strict';
// 관절로 움직이는 보스 몸(src/boss-acts.js): 모든 이름 있는 귀신에게 몸이 있고, 술법마다 동작이 다르며, 그리기는 규칙과 씨앗을 건드리지 않는다.
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginNight}=require('./support.cjs');

// A canvas that only counts, and pictures that are there at once.
const stage=g=>g.run(`globalThis.Image=class{set src(v){this.at=v;this.complete=true;this.naturalWidth=1;this.onload?.();}};
  globalThis.pen=()=>{const log=[];return {log,globalAlpha:1,save(){},restore(){},transform(...m){log.push(m.map(v=>+v.toFixed(3)).join());},drawImage(...a){if(a.slice(1).some(v=>!Number.isFinite(v)))throw Error('bad number '+a.slice(1));log.push('d');}};};
  globalThis.film=(key,act)=>{const g=pen(),r=BossActs.draw(g,key,300,{t:1,step:0,walk:0,calm:true,...act});return r?g.log.join(' '):null;};0`);

test('이름을 걸고 나오는 귀신은 모두 관절 몸이 있다',()=>{
  const g=openGame();
  const keys=g.read(`[...new Set([...Battle.foes.map(f=>CombatSprites.enemyKey(f)),...Battle.bosses.map(f=>CombatSprites.enemyKey({...f,boss:true})),
    ...[1,2,3].map(phase=>CombatSprites.enemyKey({campaignFinal:true,phase})),'sigeun-gwi','yunghap-gwi','gwiyaksu-danggwi','gwiyaksu-hwangryeon','gwiyaksu-insam'])]`);
  assert.deepEqual(keys.filter(k=>!g.run(`BossActs.has(${JSON.stringify(k)})`)),[]);
  for(const [key,d] of Object.entries(g.read('BossActs.data'))){
    for(const n of d.order)assert.ok(d.parts[d.bones[n]?.art||n],key+' '+n);
    for(const [n,b] of Object.entries(d.bones))assert.ok(b.leg||!b.on||b.on==='root'||d.bones[b.on],key+' '+n+' hangs on '+b.on);
  }
});

test('스테이지 보스는 술법마다, 다른 보스는 술법의 갈래마다 자기 동작이 있다',()=>{
  const g=openGame(),acts=g.read('BossActs.acts'),kinds=g.read('BossActs.kinds'),data=g.read('BossActs.data');
  const line=(v,where)=>{assert.ok(v.length>1,where);for(let i=1;i<v.length;i++)assert.ok(v[i][0]>v[i-1][0],where+' '+i);};
  for(const [key,a] of Object.entries(acts)){
    if(typeof a==='string'){assert.ok(acts[a]);continue;}
    for(const m of ['slam','curse','art','last']){line(a[m].w,key+m);line(a[m].h,key+m);assert.equal(a[m].w.at(-1)[0],1);assert.equal(a[m].h[0][0],0);for(const [,pose] of [...a[m].w,...a[m].h])for(const n of Object.keys(pose))assert.ok(n==='root'||data[key].bones[n],key+' '+m+' '+n);}
    assert.equal(new Set(['slam','curse','art'].map(m=>JSON.stringify(a[m]))).size,3,key);
  }
  const used=new Set(g.read('Object.values({...Arts.SKIN,...Arts.LORDS})').flat().map(a=>a[0]));
  for(const k of used){const m=typeof kinds[k]==='string'?kinds[kinds[k]]:kinds[k];assert.ok(m,k);line(m.w,k);line(m.h,k);assert.equal(m.w.at(-1)[0],1);}
});

test('준비, 타격, 빈틈에서 자세가 서로 다르고 숫자가 깨지지 않는다',()=>{
  const g=openGame();stage(g);
  for(const key of Object.keys(g.read('BossActs.data'))){
    const own=g.run(`typeof BossActs.acts['${key}']!=='undefined'`),moves=own?['slam','curse','art','last']:['rush','bolt','rally','brood','gate','burst','sleep','clone'],seen=new Set();
    const rest=g.run(`film('${key}',{state:'idle'})`);assert.ok(rest,key);seen.add(rest);
    for(const m of moves)for(const [state,q] of [['wind',.9],['hit',.15]])seen.add(g.run(`film('${key}',{state:'${state}',move:'${m}',q:${q}})`));
    seen.add(g.run(`film('${key}',{state:'open',q:.6})`));
    assert.equal(seen.size,moves.length*2+2,key);
    for(const act of ["{state:'turn',q:.4}","{state:'fall',q:.5}","{state:'idle',walk:1,step:2,draw:.5}","{state:'idle',jab:1}"])assert.ok(g.run(`film('${key}',${act})`),key+act);
  }
});

test('절전 화면에서도 술법 동작은 모두 나오고, 가만히 서 있을 때만 그림 한 장으로 돌아간다',()=>{
  const g=openGame();stage(g);const key="'h21-hyeolgoe-daejang'";
  g.run("globalThis.who={};globalThis.shot=(act)=>film("+key+",{id:who,calm:false,plain:true,...act})");
  // One picture, put together once from the parts.
  g.run("globalThis.made=0;document.createElement=()=>({getContext(){made++;return Object.assign(pen(),{translate(){}});}})");
  assert.equal(g.run("shot({state:'idle',t:1})"),'d');
  const wind=g.run("shot({state:'wind',move:'slam',q:.9,t:2})"),hit=g.run("shot({state:'hit',move:'slam',q:.05,t:2.3})");
  assert.ok(wind&&hit);assert.notEqual(wind,hit);
  // No afterimage and no sliced cloth: one picture for each part.
  assert.ok(hit.split(' ').filter(x=>x==='d').length<=g.read("BossActs.data["+key+"].order.length"));
  assert.notEqual(g.run("shot({state:'idle',t:4})"),'d','the last pose runs out first');
  g.run("shot({state:'idle',t:4.1})");g.run("shot({state:'idle',t:4.5})");
  assert.equal(g.run("shot({state:'idle',t:4.6})"),'d');assert.equal(g.run('made'),1);
  assert.notEqual(g.run("shot({state:'idle',jab:1,t:5})"),'d');
  assert.match(require('node:fs').readFileSync('src/combat-sprites.js','utf8'),/thrifty\?\{\.\.\.pose\.act,plain:true\}/);
});

test('그림이 오기 전에는 몸을 쓰지 않고, 그리기는 난수와 저장을 건드리지 않는다',()=>{
  const g=openGame();g.run('S.cleared=9;nextWave()');beginNight(g);
  assert.equal(g.run("BossActs.ready('h20-geomeun-sangyeo')"),false);
  stage(g);
  g.run("for(let i=0;i<400&&S.phase==='combat';i++){S.wall=S.maxWall;tick(.05);}");
  const before=g.run('JSON.stringify(S)');
  g.run("for(const e of S.battle.enemies){const key=CombatSprites.enemyKey(e);film(key,DuelScene.act(e,{phase:1,move:1,windup:0,lunge:0}));DuelScene.pose(e);DuelScene.limelight(e);}0");
  assert.equal(g.run('JSON.stringify(S)'),before);
  const js=require('node:fs').readFileSync('src/boss-acts.js','utf8');assert.doesNotMatch(js,/rngn?\(|Math\.random|\bS\./);
});

test('다른 줄로 뛰어드는 보스는 보이는 자리를 눌러도, 떠나온 줄을 눌러도 등불에 맞는다',()=>{
  const g=openGame();g.run('S.cleared=9;nextWave()');beginNight(g);
  g.run(`globalThis.leaper=S.battle.enemies.find(e=>e.boss)||Object.assign(S.battle.enemies[0],{boss:true});
    S.battle.enemies.splice(0,99,leaper);Object.assign(leaper,{x:430,y:207,hp:9e6,maxHp:9e6,move:'slam',aim:2,windup:3,channel:.06,need:9});
    for(let i=0;i<30;i++){DuelScene.step(1/60);DuelScene.pose(leaper);}0`);
  const leap=g.run('DuelScene.leap(leaper)');assert.ok(leap>80,'leap '+leap);
  const canvas='{getBoundingClientRect:()=>({left:0,top:0,width:900,height:350})}';
  for(const y of [207,207+leap]){
    g.run('S.battle.charms=3');
    const at=g.read(`(()=>{const v=Battle.view(900,350);return {x:(430-v.x)*v.sx,y:(${y}-24-v.y)*v.sy};})()`);
    assert.equal(g.run(`Battle.strike(${canvas},{clientX:${at.x},clientY:${at.y}})`),true,'tap on '+y);
  }
});

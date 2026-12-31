'use strict';
// 네 등급(src/arts.js, src/battle.js): 졸개, 중간보스 술법 하나, 보스 둘, 스테이지 보스 셋. 끊는 법, 이어지는 술법, 전리품, 첫닭.
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginNight}=require('./support.cjs');

const on=day=>{const g=openGame();g.run('S.cleared='+(day-1)+';nextWave()');beginNight(g);g.run('S.wall=S.maxWall=100000');return g;};
const step=(g,sec,each='')=>g.run(`for(let i=0;i<${Math.round(sec*20)}&&S.phase==='combat';i++){S.wall=S.maxWall;tick(.05);${each}}`);

test('등급마다 쓰는 술법의 수가 다르다: 중간보스 하나, 보스 둘, 스테이지 보스 셋',()=>{
  const g=openGame();
  for(const key of Object.keys(g.read('Arts.SKIN'))){
    assert.equal(g.run(`Arts.list({key:'${key}',grade:1}).length`),1,key);
    const two=g.read(`Arts.list({key:'${key}',grade:2})`);assert.equal(two.length,2,key);assert.notEqual(two[0][1],two[1][1]);
  }
  for(const s of Object.values(g.read('Duel.styles')))assert.equal(new Set([s.slam,s.curse,s.art]).size,3);
  assert.equal(g.run("Arts.label({boss:true})+Arts.label({grade:2})+Arts.label({grade:1})+Arts.label({})"),'스테이지 보스보스중간보스');
});

test('첫 술법은 여럿이 나눠 쓰는 다섯 가운데 하나이고, 둘째는 귀신마다 다르다',()=>{
  const g=openGame(),books=Object.values(g.read('({...Arts.SKIN,...Arts.LORDS})')),shared=new Set(['rush','bolt','rally','brood','gate']);
  for(const [a,b] of books){assert.ok(shared.has(a[0]),a[1]);assert.ok(!shared.has(b[0]),b[1]);}
  const own=Object.values(g.read('Arts.SKIN')).map(b=>b[1][0]);assert.equal(new Set(own).size,own.length);
  // 지역 우두머리는 저마다 이야기에 맞는 이름을 쓴다.
  const lords=g.read("CampaignBook.nodes.filter(n=>n.id!=='baekdu').map(n=>n.boss)");
  assert.deepEqual(lords.filter(n=>!g.run(`!!Arts.LORDS[${JSON.stringify(n)}]`)),[]);
});

test('날이 갈수록 이름 있는 적이 늘고, 열흘째에는 스테이지 보스가 중간보스 둘을 데려온다',()=>{
  const ranks=day=>on(day).read('S.battle.plan.filter(e=>e.rank).map(e=>[e.rank,e.group])');
  assert.deepEqual(ranks(1),[[1,3]],'첫날은 마지막 경에 중간보스 하나');
  assert.equal(ranks(3).at(-1)[0],2);assert.equal(ranks(4).length,2);assert.equal(ranks(8).length,3);assert.equal(ranks(14).length,4);
  assert.deepEqual(ranks(10).map(r=>r[0]).sort(),[1,1,3]);
  const g=on(8),all=g.read('S.battle.plan.length'),last=g.read('Math.max(...S.battle.plan.map(e=>e.at))');
  assert.ok(all>=150,'한 밤 '+all);assert.ok(last>=48&&last<=66,'마지막 떼 '+last);
});

function cast(day,want){
  const g=on(day);g.run("Captain.night=()=>{};S.battle.riteAt=1e9;for(const u of S.units){u._cd=1e9;u.hp=u.maxHp=1e9;}");
  g.run(`for(let i=0;i<4000&&!(globalThis.foe=S.battle.enemies.find(e=>Arts.mine(e)&&e.channel>0&&(${want})));i++){S.wall=S.maxWall;for(const e of S.battle.enemies)if(!Arts.grade(e))e.hp=0;tick(.05);}`);
  assert.ok(g.run('!!foe'),'술법이 나온다');return g;
}
test('대응 약첩은 마지막 한 번을 남기고, 손으로 던진 등불이 끊으면 빈틈이 열린다',()=>{
  const g=cast(8,'true');
  g.run('foe.breakHits=foe.need-1;foe.helped=false;S.battle.charms=6');
  // The helper may not finish one it was not given; a finger may.
  g.run('Battle.pray()');assert.equal(g.run('foe.breakHits'),g.run('foe.need-1'));
  step(g,1.1);assert.ok(g.run('foe.channel>0'));
  g.run('S.battle.charms=3;Battle.shine(foe)');step(g,.05);
  assert.equal(g.run('foe.channel'),0);assert.ok(g.run('Arts.open(foe)'));assert.equal(g.run('Battle.status().label'),'빈틈!');
});

test('도우미는 술법의 절반쯤만 혼자 끊는다',()=>{
  const g=openGame();assert.ok(g.run('Arts.rule.help')>=.3&&g.run('Arts.rule.help')<=.6&&g.run('Duel.rule.help')<=.6);
});

test('모든 술법은 예고를 거쳐 떨어지고, 값이 망가지지 않으며, 이어지는 술법은 저장 뒤에도 이어진다',()=>{
  const g=on(14);
  const felt=g.read(`(()=>{
    Captain.night=()=>{};S.battle.riteAt=1e9;const b=S.battle,out=[];
    for(let i=0;i<4000&&!b.enemies.some(e=>e.grade);i++){S.wall=S.maxWall;for(const e of b.enemies)e.hp=0;tick(.05);}
    const e=b.enemies.find(e=>e.grade);e.grade=2;b.plan=b.plan.slice(0,b.spawned);b.total=b.spawned;let shown='';
    ArtsScene.show=(what,_,o)=>{shown+=what+' ';};
    for(const [name,book] of Object.entries({...Arts.SKIN,...Arts.LORDS}))for(const no of [0,1]){
      e.key=Arts.SKIN[name]?name:'armor';e.name=name;e.secondaryKey='';e.cast=no;e.castAt=0;e.channel=0;e.openUntil=0;e.settleAt=0;e.stun=0;e.x=420;e.maxHp=1e12;e.hp=9e11;e.shield=0;
      b.enemies=[e];b.storms=[];b.fields=[];b.shots=[];shown='';S.wall=S.maxWall;
      for(const u of S.units){u._cd=1e9;u.hp=1e9;u._bound=0;u._slow=0;u.energy=50;}
      const line=S.units.filter(u=>u.slot<9),was=JSON.stringify([S.wall,b.enemies.length,b.storms.length,b.fields.length,e.hp,e.shield,line.map(u=>[u.hp,u._bound>0,u._slow>0,u.energy>10])]);
      for(let i=0;i<120&&!shown.includes('land');i++){tick(.05);e.breakHits=0;}
      const is=JSON.stringify([S.wall,b.enemies.length,b.storms.length,b.fields.length,e.hp,e.shield,line.map(u=>[u.hp,u._bound>0,u._slow>0,u.energy>10])]);
      out.push([name,Arts.title(e),shown.trim(),was!==is,!/null|NaN/.test(is)]);
    }
    return out;})()`);
  assert.equal(felt.length,40);
  for(const [name,title,shown,changed,sound] of felt){assert.equal(shown,'wind land',name+' '+title);assert.ok(changed,name+' '+title+' 아무 일도 없다');assert.ok(sound,name+' '+title);}
  // A burning lane or a rain of needles is part of the night itself.
  g.run("S.battle.storms=[{kind:'rain',clock:.2,every:.2,left:50,n:0,power:.1,foe:{rx:'',rxs:[],key:'ranged',color:'#fff',elite:true}}]");
  assert.ok(g.run('saveGame()'));const again=openGame({storage:g.storage});
  again.run('userPaused=S.userPaused=false');assert.equal(again.run('S.battle.storms.length'),1);
  again.run('for(let i=0;i<20;i++)tick(.05)');assert.ok(again.run('S.battle.storms[0].left')<50);
});

test('쓰러진 중간보스와 보스는 등급만큼 전리품을 떨구고 단지는 일곱을 넘지 않는다',()=>{
  const g=on(9);g.run('S.day.jars.used=0;globalThis.got=[];CombatFX.spoil=(e,list)=>got.push([Arts.grade(e),list.length])');
  g.run("for(let i=0;i<1800&&S.phase==='combat';i++){S.wall=S.maxWall*.5;for(const u of S.units)u.hp=1e9;for(const e of S.battle.enemies)if(e.age>1.5)e.hp=0;tick(.05);}");
  const got=g.read('got');assert.deepEqual(got.map(x=>x[0]).sort(),[1,1,2]);for(const [,n] of got)assert.ok(n>=1&&n<=3);
  assert.ok(g.run('Jars.left()')<=g.run('Jars.MAX'));
});

test('탕약 일곱을 다 빚어 던진 밤에도 전리품 단지는 손에 들어오고, 이미 가득하면 등불이 대신한다',()=>{
  // Twelve mid-bosses fall one after another; each time the reel's word is held against the jars in hand.
  const fell=used=>{
    const g=on(9);g.run("globalThis.log=[];CombatFX.spoil=(e,list)=>log.push([list.includes('jar'),Jars.left()-had]);globalThis.one=S.battle.enemies[0]");
    g.run("for(let i=0;i<12;i++){S.day.jars={spare:Jars.cost(7),used:"+used+"};globalThis.had=Jars.left();S.battle.enemies.push({...one,id:9000+i,hp:0,gone:false,elite:true,grade:1,key:'armor'});tick(.05);}");
    return g.read('log');
  };
  const spent=fell(7),full=fell(0);assert.equal(spent.length,12);assert.ok(spent.some(x=>x[0]));
  for(const [jar,gain] of spent)assert.equal(gain,jar?1:0);
  for(const [jar,gain] of full){assert.equal(jar,false);assert.equal(gain,0);}
});

test('밤이 길어지면 첫닭이 울고 양쪽 타격이 커져, 막기만 하는 진영의 밤도 끝난다',()=>{
  const g=on(15);
  // Only a healer and shields are left, before foes whose shields keep coming back.
  g.run("S.wall=S.maxWall=150;for(const u of S.units)if(u.slot<9){u.type='guard';u.star=3;}");
  let n=0;while(g.run("S.phase==='combat'")&&n++<5200)g.run('tick(.05)');
  assert.notEqual(g.run('S.phase'),'combat');assert.ok(n/20<190,'밤 길이 '+n/20);
});

test('술법의 그림은 결과와 저장에 손대지 않는다',()=>{
  const play=(mute)=>{const g=on(15);if(mute)g.run('for(const k of ["show","enter","drop","step"])ArtsScene[k]=()=>{}');step(g,45);return g.run('JSON.stringify(S)').replace(/"lastFarmAt":\d+/,'').replace(/"tale":\{.*?\}\]?\}/,'');};
  assert.ok(play(false)===play(true));
});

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

test('첫 술법은 갈래마다 다르고, 둘째 술법은 지역 우두머리 열과 갈래 열이 하나도 겹치지 않는다',()=>{
  const g=openGame(),kinds=Object.values(g.read('Arts.SKIN')),lords=Object.values(g.read('Arts.LORDS'));
  const first=kinds.map(b=>b[0][0]);assert.equal(first.length,10);assert.equal(new Set(first).size,10,'중간보스 열 갈래의 술법이 모두 다르다');
  assert.deepEqual(lords.map(b=>b[0][0]).sort(),[...first].sort(),'지역 우두머리 열도 첫 술법이 서로 다르다');
  const own=[...kinds,...lords].map(b=>b[1][0]);assert.equal(own.length,20);assert.equal(new Set(own).size,20,'둘째 술법은 효과까지 하나뿐이다');
  assert.deepEqual(own.filter(k=>first.includes(k)),[]);
  // 떨어진 뒤 무슨 일이 생겼는지 글로도 알려 준다. 성문을 치는 것만 깎인 내구를 대신 적는다.
  for(const [kind,name,harm] of [...kinds,...lords].flat())assert.ok(name&&(harm||kind==='gate'),name);
  // 지역 우두머리는 저마다 이야기에 맞는 이름을 쓴다.
  const names=g.read("CampaignBook.nodes.filter(n=>n.id!=='baekdu').map(n=>n.boss)");
  assert.deepEqual(names.filter(n=>!g.run(`!!Arts.LORDS[${JSON.stringify(n)}]`)),[]);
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
    const mark=(e,line)=>JSON.stringify([S.wall,b.enemies.length,b.storms.length,b.fields.length,e.hp,e.shield,e.veil>0,e.mend>0,!!e.link,Battle.tired(),line.map(u=>[u.hp,u.slot,u._bound>0,u._slow>0,u._hush>0,u._numb>0,u._blank>0,u._blaze>0,u.energy>10])]);
    ArtsScene.show=(what,_,o)=>{shown+=what+' ';};
    for(const [name,book] of Object.entries({...Arts.SKIN,...Arts.LORDS}))for(const no of [0,1]){
      e.key=Arts.SKIN[name]?name:'armor';e.name=name;e.secondaryKey='';e.cast=no;e.castAt=0;e.channel=0;e.openUntil=0;e.settleAt=0;e.stun=0;e.x=420;e.maxHp=1e12;e.hp=9e11;e.shield=0;
      b.enemies=[e];Battle.daybreak();e.veil=e.mend=0;e.link=null;b.storms=[];b.fields=[];b.shots=[];shown='';S.wall=S.maxWall;
      for(const u of S.units){u._cd=1e9;u.hp=1e9;u._bound=u._slow=u._hush=u._numb=u._blank=u._blaze=0;u.energy=50;}
      const line=S.units.filter(u=>u.slot<9),was=mark(e,line);
      for(let i=0;i<120&&!shown.includes('land');i++){tick(.05);e.breakHits=0;}
      const is=mark(e,line);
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

// One art let fall on a line that does nothing else; what it leaves is then watched.
const fell=(kind,day=14)=>{
  const g=on(day);g.run(`Captain.night=()=>{};S.battle.riteAt=1e9;for(let i=0;i<4000&&!S.battle.enemies.some(e=>e.grade);i++){S.wall=S.maxWall;for(const e of S.battle.enemies)e.hp=0;tick(.05);}
    globalThis.foe=S.battle.enemies.find(e=>e.grade);const b=S.battle,who=Object.entries(Arts.LORDS).find(([,l])=>l.some(a=>a[0]==='${kind}'));b.plan=b.plan.slice(0,b.spawned);b.total=b.spawned;b.enemies=[foe];b.storms=[];b.fields=[];
    Object.assign(foe,{grade:2,name:who[0],key:'armor',secondaryKey:'',rx:'-',rxs:['-'],cast:who[1].findIndex(a=>a[0]==='${kind}'),castAt:0,channel:0,openUntil:0,settleAt:0,stun:0,x:420,maxHp:1e9,hp:9e8,shield:0});
    for(const u of S.units){u._cd=1e9;u.hp=Roster.stats(u).hp*.6;u._bound=u._slow=0;u.rxBuff=null;}
    globalThis.line=S.units.filter(u=>u.slot<9);for(let i=0;i<200&&(foe.channel>0||!foe.move);i++){foe.breakHits=0;tick(.05);}foe.castAt=1e9;`);
  assert.equal(g.run('foe.move'),kind);return g;
};
const wait=(g,sec)=>g.run(`for(let i=0;i<${Math.round(sec*20)};i++){S.wall=S.maxWall;tick(.05);}`);

test('꿈속의 부름은 앞뒤 자리를 바꾸고, 깨거나 밤이 끝나면 제자리로 돌아간다',()=>{
  const seats=g=>g.read('line.map(u=>[u.uid,u.slot])');
  const g=fell('stroll'),now=seats(g),home=g.read('line.map(u=>[u.uid,Battle.home(u)])');
  assert.notDeepEqual(now,home);assert.deepEqual(now.map(x=>x[1]).sort(),home.map(x=>x[1]).sort(),'빈 자리는 그대로다');
  // A save made in the middle of it remembers where everyone belongs.
  assert.ok(g.run('saveGame()'));const again=openGame({storage:g.storage});again.run('userPaused=S.userPaused=false;globalThis.line=S.units.filter(u=>u.slot<9);Captain.night=()=>{};S.battle.riteAt=1e9');wait(again,7.5);assert.deepEqual(seats(again),home);
  // Lamps wake them sooner.
  g.run('S.battle.charms=9;for(let i=0;i<4;i++)Battle.shine(foe)');wait(g,.1);assert.deepEqual(seats(g),home);
  const lost=fell('stroll');lost.run('S.wall=1;hurtWall(1e6)');assert.equal(lost.run('S.phase'),'loss');assert.deepEqual(seats(lost),lost.read('line.map(u=>[u.uid,Battle.home(u)])'));assert.deepEqual(seats(lost),home);
});

test('이름이 지워진 병사에게는 약첩과 치료가 닿지 않고, 등불이 이름을 되찾아 준다',()=>{
  const g=fell('erase'),hp=()=>g.read('line.map(u=>u.hp)');g.run('foe.x=620;foe.cool=1e9');
  const was=hp();g.run("Battle.support('brew',3)");assert.deepEqual(hp(),was);
  // Nor does a dose given by hand: it heals nobody, and its shield stands aside until the name is back.
  g.run("S.rx.stock['쌍화탕']=S.rx.stock['사물탕']=9");assert.ok(g.run("Rx.give('쌍화탕',line[0].uid,false)"));assert.deepEqual(hp(),was);
  assert.ok(g.run("Rx.give('사물탕',line[0].uid,false)"));const ward=g.run('line[0].rxShield');assert.ok(ward>0);
  g.run("S.battle.storms=[{foe:{...foe},kind:'fire',lane:Math.floor(line[0].slot/3),clock:0,left:1,every:1,n:0,power:.02}]");
  wait(g,.2);assert.equal(g.run('line[0].rxShield'),ward);assert.ok(hp()[0]<was[0]);was.splice(0,was.length,...hp());
  g.run('S.battle.charms=9;for(let i=0;i<5;i++)Battle.shine(foe)');g.run("Battle.support('brew',3)");assert.ok(hp().every((v,i)=>v>was[i]));
});

test('밤이 끝나면 술법이 남긴 것이 낮까지 따라가지 않는다',()=>{
  for(const end of ['S.battle.enemies=[];foe.hp=0;for(let i=0;i<400&&S.phase==="combat";i++)tick(.05)','S.wall=1;hurtWall(1e6)']){
    const g=fell('erase');g.run("for(const u of line)u._hush=u._numb=u._blaze=6;S.battle.tiredUntil=S.battle.elapsed+6");
    g.run(end);assert.notEqual(g.run('S.phase'),'combat');
    assert.deepEqual(g.read("S.units.filter(u=>u._hush||u._numb||u._blank||u._blaze).map(u=>u.uid)"),[]);assert.equal(g.run('Battle.tired()'),false);
  }
});

test('번지는 화독은 곁으로 옮겨붙고, 등불 하나가 한 사람의 불을 끄며, 다 꺼지면 끝난다',()=>{
  const g=fell('blaze'),hot=()=>g.run('line.filter(u=>u._blaze>0).length');assert.equal(hot(),2);wait(g,2);assert.ok(hot()>2);
  const n=hot();g.run('S.battle.charms=9;Battle.shine(foe)');assert.equal(hot(),n-1);g.run('for(let i=0;i<8;i++)Battle.shine(foe)');assert.equal(hot(),0);wait(g,1);assert.equal(g.run("S.battle.storms.filter(s=>s.kind==='blaze').length"),0);
});

test('붉은 실은 귀신이 입을 상처를 두 병사에게 나누되 쓰러뜨리지는 않는다',()=>{
  const g=fell('link'),ids=g.read('foe.link.ids');assert.equal(ids.length,2);
  // The same lamp, with the thread and without it.
  const hit=()=>g.run('(()=>{const was=foe.hp;S.battle.charms=9;Battle.shine(foe);return was-foe.hp;})()');g.run('foe.maxHp=3000;foe.hp=2500;foe.wear=0');
  const before=g.read('line.map(u=>u.hp)'),tied=hit();assert.ok(g.read('line').every((u,i)=>ids.includes(u.uid)?u.hp<before[i]:u.hp===before[i]));
  g.run('foe.link=null;foe.wear=0');assert.ok(Math.abs(tied/hit()-.55)<.02);
  g.run('foe.link={left:9,ids:'+JSON.stringify(ids)+'};foe.maxHp=60;foe.hp=59');hit();assert.ok(g.read('line.map(u=>u.hp)').every(h=>h>0));
});

test('길을 막은 뿌리 울타리는 값도 전리품도 없이 시들고, 밤을 붙잡아 두지 않는다',()=>{
  const g=fell('fence');assert.equal(g.run('S.battle.enemies.filter(e=>e.fence).length'),3);
  const kills=g.run('S.kills');g.run('foe.hp=0');wait(g,.2);const after=g.run('S.kills');assert.equal(after-kills,1);
  for(let i=0;i<300&&g.run("S.phase==='combat'");i++)wait(g,.1);assert.notEqual(g.run('S.phase'),'combat');assert.equal(g.run('S.kills'),after);
});

test('혈막은 셀 수 있는 몇 대만 막고, 손끝은 세 번째 타격에 얼며, 천근만근은 등불로 줄어든다',()=>{
  const v=fell('veil'),n=v.run('foe.veil'),hp=v.run('foe.hp');assert.ok(n>0&&n<=9);v.run('S.battle.charms=99;for(let i=0;i<foe.veil+0;)Battle.shine(foe)');assert.equal(v.run('foe.hp'),hp);v.run('Battle.shine(foe)');assert.ok(v.run('foe.hp')<hp);
  const c=fell('numb');c.run('foe.x=300;foe.cool=1e9;for(const u of line)u._cd=0');let frozen=0;for(let i=0;i<160&&!frozen;i++){wait(c,.05);frozen=c.run("line.filter(u=>u._bound>0&&u._bondage==='ice').length");}assert.ok(frozen>0);
  const w=fell('weary');assert.ok(w.run('Battle.tired()'));w.run('S.battle.charms=9;for(let i=0;i<5;i++)Battle.shine(foe)');assert.ok(!w.run('Battle.tired()'));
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

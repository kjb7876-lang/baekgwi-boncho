#!/usr/bin/env node
'use strict';
/* Controlled single-night measurements. Unlike balance_sim.cjs this DOES set up the state by hand
 * (day number, squad, a very large wall so every night runs to the end). Use it to compare soldiers
 * and formulas under equal conditions, never as evidence that a campaign is winnable. */
const path=require('node:path');
process.env.GAME_HTML=process.env.GAME_HTML||path.resolve(__dirname,'..','dist','index.html');
const {openGame}=require(path.resolve(__dirname,'..','tests','game-runtime.cjs'));

const LAB=`
globalThis.Lab={
  day(n){S.cleared=n-1;S.level=30;nextWave();},
  squad(list){S.units=[];S.nextHeroId=1;for(const [type,star,slot] of list){const u={uid:S.nextHeroId++,type,star,slot,hp:1,energy:Roster.skills[type].start,skillCasts:0};S.units.push(u);u.hp=Roster.stats(u).hp;}},
  dose(name,score,n){
    const order=S.units.filter(u=>u.slot<9).sort((a,b)=>Roster.stats(b).atk-Roster.stats(a).atk);
    for(let i=0;i<n&&i<order.length;i++){
      const u=order[i],d=14;
      u.rxBuff={name,left:d,total:d,batch:{base:name,score,stance:'',day:S.wave},route:'oral'};
      const hp=Roster.stats(u).hp,power=score<40?0:(.44+.0078*score);
      u.rxShield=Rx.data[name].kind==='shield'?Math.round(hp*.36*power):0;
    }
  },
  night(){
    S.wall=S.maxWall=1e6;
    if(!startWave())return null;
    const seen=new Map();let t=0,sec=0;
    while(S.phase==='combat'&&t++<6000){sec=S.battle.elapsed;for(const e of S.battle.enemies)if(!seen.has(e.id))seen.set(e.id,e.maxHp);tick(.05);}
    let hp=0;for(const v of seen.values())hp+=v;
    return {wallLost:1e6-S.wall,seconds:sec,enemies:seen.size,enemyHp:hp,dead:S.units.filter(u=>u.slot<9&&u.hp<=0).length,
      hpLeft:S.units.filter(u=>u.slot<9).reduce((a,u)=>a+Math.max(0,u.hp)/Roster.stats(u).hp,0)/Math.max(1,S.units.filter(u=>u.slot<9).length),ended:S.phase!=='combat'};
  }
};`;
function night({day,squad,rx=null,pick=null,seed=18210321,difficulty='standard',foeIndex=null}){
  const game=openGame({seed});game.run(LAB);
  if(process.env.TUNE)game.run(`Object.assign(Battle.tune,${process.env.TUNE})`);
  if(difficulty!=='standard')game.run(`setDifficulty(${JSON.stringify(difficulty)})`);
  game.run(`Lab.day(${day})`);
  if(foeIndex!=null)game.run(`S.day.caseIndex=${foeIndex}`);
  const foe=game.run('Battle.info().rx');
  const name=pick==='match'?foe:(pick||'쌍화탕');
  game.run(`Rx.writeDraft('base',${JSON.stringify(name)})||Rx.writeDraft('base','쌍화탕');Rx.lockFormula();Weather.spin();Weather.tick(4);Weather.beginHarvest();tick(1);tick(1);tick(1);Weather.tick(200)`);
  game.run(`Lab.squad(${JSON.stringify(squad)})`);
  if(rx)game.run(`Lab.dose(${JSON.stringify(rx.name==='match'?foe:rx.name)},${rx.score},${rx.n})`);
  const r=game.read('Lab.night()');
  return {...r,foe};
}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
function avg(cfg,seeds=8){
  const rs=Array.from({length:seeds},(_,i)=>night({...cfg,seed:1821+i*104729}));
  return {wallLost:mean(rs.map(r=>r.wallLost)),seconds:mean(rs.map(r=>r.seconds)),dead:mean(rs.map(r=>r.dead)),hpLeft:mean(rs.map(r=>r.hpLeft)),enemyHp:mean(rs.map(r=>r.enemyHp)),enemies:mean(rs.map(r=>r.enemies))};
}
module.exports={night,avg};
if(require.main===module){
  const base=[['gunner',1,4],['guard',1,5],['marksman',1,7],['gunner',1,1]];
  const types=['gunner','marksman','cannon','hunter','guard','swordsman','healer','exorcist'];
  const price={gunner:12,marksman:16,cannon:16,hunter:14,guard:13,swordsman:15,healer:14,exorcist:18};
  const seat={guard:[2,8],swordsman:[2,8]};
  console.log('## 병종 효율: 기본 4인에 같은 병종 둘을 더했을 때 (성벽 손실 / 전투 초), 낮을수록 좋음');
  for(const day of [8,18,28]){
    const mul=day>=18?2:1;
    const b=avg({day,squad:base.map(([t,s,p])=>[t,mul,p])});
    console.log('제'+day+'일 · 기본 '+b.wallLost.toFixed(1)+' / '+b.seconds.toFixed(1)+'s · 적 체력합 '+Math.round(b.enemyHp));
    for(const t of types){
      const seats=seat[t]||[3,6];
      const r=avg({day,squad:[...base.map(([tt,s,p])=>[tt,mul,p]),[t,mul,seats[0]],[t,mul,seats[1]]]});
      console.log('  +'+t.padEnd(9)+' '+r.wallLost.toFixed(1).padStart(6)+' / '+r.seconds.toFixed(1)+'s  남은체력 '+(r.hpLeft*100).toFixed(0)+'%  (엽전 '+price[t]*2+')');
    }
  }
  console.log('\n## 처방 효과: 6인 편성, 대응 처방을 세 명에게 (성벽 손실 / 전투 초)');
  const six=[['gunner',2,4],['guard',2,5],['marksman',2,7],['gunner',2,1],['swordsman',2,2],['cannon',2,3]];
  for(const day of [12,22,32]){
    const none=avg({day,squad:six});
    const match=avg({day,squad:six,pick:'match',rx:{name:'match',score:84,n:3}});
    const match100=avg({day,squad:six,pick:'match',rx:{name:'match',score:100,n:3}});
    const off=avg({day,squad:six,rx:{name:'쌍화탕',score:65,n:3}});
    const back=avg({day,squad:six,rx:{name:'쌍화탕',score:20,n:3}});
    const f=r=>r.wallLost.toFixed(1)+' / '+r.seconds.toFixed(1)+'s';
    console.log('제'+day+'일 · 무복용 '+f(none)+' · 대응 84점 '+f(match)+' · 대응 100점 '+f(match100)+' · 비대응 65점 '+f(off)+' · 역류 20점 '+f(back));
  }
}

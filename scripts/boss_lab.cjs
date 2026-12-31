#!/usr/bin/env node
'use strict';
/* Boss nights fought again and again from saves kept at the camp, so one number of the fight can be moved and read within a minute.
 *
 *   SAVES=/tmp/boss.json node scripts/balance_sim.cjs --first 30 --seeds 12 --policy thumb,steady,player   # keep the saves once
 *   node scripts/boss_lab.cjs /tmp/boss.json                       # every save, 3 throws of the dice each
 *   TUNE='{"bossHp":12}' DUEL='{"turn":2}' node scripts/boss_lab.cjs /tmp/boss.json --rolls 2 --policy player
 *   GAME_HTML=/tmp/old.html node scripts/boss_lab.cjs /tmp/boss.json   # another build on the same nights
 *
 * The saves come from whole first attempts, so the squads, doses and walls are the ones such players really bring. What this cannot
 * show is how a lost or a cheap boss night changes the days after it: run balance_sim.cjs once at the end for that. */
const fs=require('node:fs'),path=require('node:path'),{fork}=require('node:child_process');
process.env.GAME_HTML=process.env.GAME_HTML||path.resolve(__dirname,'..','dist','index.html');
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,fmt=(n,d=0)=>Number.isFinite(n)?n.toFixed(d):'–';

if(process.argv[2]==='--child'){
  const {openGame}=require('../tests/game-runtime.cjs'),{POLICIES,PLAYER}=require('./balance_sim.cjs');
  const game=openGame({seed:1});
  game.run('saveGame=()=>true;hud=()=>{};setHTML=()=>{};setText=()=>{};renderPanel=()=>{}');game.run(PLAYER);
  if(process.env.TUNE)game.run(`Object.assign(Battle.tune,${process.env.TUNE})`);
  if(process.env.DUEL)game.run(`Object.assign(Duel.rule,${process.env.DUEL})`);
  if(process.env.HOOK)game.run(process.env.HOOK);
  process.on('message',job=>{
    let r;
    try{
      game.run(`globalThis.__p=${JSON.stringify(POLICIES[job.policy])};initState(JSON.parse(${JSON.stringify(job.state)}));userPaused=S.userPaused=false;S.pacingQueue=[];S.rngState=(S.rngState+${job.roll}*7919)>>>0;closePanel(true)`);
      const odds=game.run('Captain.odds()'),wall=game.run('S.wall'),max=game.run('S.maxWall');
      if(!game.run('startWave()'))throw Error('the night did not start');
      const n=game.read('SimPlayer.night(__p)');
      r={...n,odds,wall,max,won:game.run("S.phase!=='loss'"),dead:game.run('(S.lastUnits||S.units).filter(u=>u.slot<9&&u.hp<=0).length')};
      delete r.stuck;if(n.stuck)r.error='the night did not end';
    }catch(e){r={error:String(e.message||e)};}
    const {state,...head}=job;process.send({...head,...r});
  });
}else{
  const args=process.argv.slice(3),opt=k=>{const i=args.indexOf('--'+k);return i>=0?args[i+1]:null;};
  const pick=(k,v)=>!opt(k)||opt(k).split(',').includes(String(v)),rolls=Number(opt('rolls'))||3;
  const saves=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).filter(s=>pick('policy',s.policy)&&pick('difficulty',s.difficulty)&&pick('day',s.day)&&(opt('final')?s.final:true));
  const jobs=saves.flatMap(s=>Array.from({length:rolls},(_,roll)=>({...s,roll}))),out=[];let next=0,live=0;
  const report=()=>{
    const bad=out.filter(r=>r.error);if(bad.length)console.log('오류 '+bad.length+'번: '+bad[0].error);
    const row=(label,list)=>{
      if(!list.length)return;const life=list.filter(n=>n.chief?.fell).map(n=>n.chief.life).sort((a,b)=>a-b),at=q=>life[Math.min(life.length-1,Math.floor(life.length*q))];
      console.log([label.padEnd(22),String(list.length).padStart(4),[.1,.5,.9].map(q=>fmt(at(q),1).padStart(5)).join(' '),fmt(100*mean(list.map(n=>n.won?1:0)),1).padStart(5),fmt(100*mean(list.map(n=>n.hit>0?1:0))).padStart(4),
        fmt(mean(list.map(n=>100*n.hit/n.max)),1).padStart(5),fmt(100*(1-mean(list.map(n=>n.odds)))).padStart(4),fmt(mean(list.map(n=>n.dead)),2).padStart(5),fmt(100*mean(list.map(n=>n.chief?.low))).padStart(4),fmt(mean(list.map(n=>n.chief?.near)),0).padStart(4),fmt(mean(list.map(n=>n.chief?.breaks||0)),1).padStart(4),fmt(mean(list.map(n=>n.seconds)),1).padStart(5)].join(' | '));
    };
    console.log('누구 · 언제             | 밤수 | 선 시간 초(하위10·가운데·상위10) | 지킴% | 맞음% | 성문손실% | 맞을확률(예측)% | 쓰러짐 | 가장 다친 병사% | 최근접x | 끊음 | 전투초');
    const good=out.filter(r=>!r.error);
    for(const d of ['story','standard','hard']){
      const mine=good.filter(r=>r.difficulty===d&&!r.final);row(d+' 모두',mine);
      for(const p of [...new Set(mine.map(r=>r.policy))])row('  '+d+' '+p,mine.filter(r=>r.policy===p));
      if(!args.includes('--short'))for(const day of [10,20,30,40])row('  '+d+' 제'+day+'일',mine.filter(r=>r.day===day));
      row(d+' 결전',good.filter(r=>r.difficulty===d&&r.final));
    }
    if(opt('json'))fs.writeFileSync(opt('json'),JSON.stringify(good));
  };
  for(let i=0;i<(Number(opt('jobs'))||4);i++){
    const child=fork(__filename,['--child'],{env:process.env});live++;
    const feed=()=>next<jobs.length?child.send(jobs[next++]):child.disconnect();
    child.on('message',m=>{out.push(m);feed();});child.on('exit',()=>{if(!--live)report();});feed();
  }
}

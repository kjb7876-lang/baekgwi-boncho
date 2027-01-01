#!/usr/bin/env node
'use strict';
/* How much one art weighs: the same saved nights, fought again with every mid-boss and boss knowing only that art.
 *
 *   SAVE_DAYS=all SAVES=/tmp/all.json node scripts/balance_sim.cjs --first 30 --seeds 8 --policy player,thumb,hands   # keep the nights once
 *   node scripts/art_weight.cjs /tmp/all.json                         # every art
 *   node scripts/art_weight.cjs /tmp/all.json --kinds stroll,erase --nights 160
 *   GAME_HTML=/tmp/old.html node scripts/art_weight.cjs /tmp/all.json # another build on the same nights
 *
 *   BOSS_ONLY=1 node scripts/art_weight.cjs /tmp/all.json             # mid-bosses know nothing, only the bosses' second art counts
 *
 * "none" is a foe that raises its arms and nothing happens, so an art's weight is what the gate loses beyond that.
 * "한 번" divides that by how often the art landed in a night: the share of the gate one landing costs. */
const fs=require('node:fs'),path=require('node:path'),{fork}=require('node:child_process');
process.env.GAME_HTML=process.env.GAME_HTML||path.resolve(__dirname,'..','dist','index.html');
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,fmt=(n,d=1)=>Number.isFinite(n)?n.toFixed(d):'–';
if(process.argv[2]==='--child'){
  const {openGame}=require('../tests/game-runtime.cjs'),{POLICIES,PLAYER}=require('./balance_sim.cjs');
  const game=openGame({seed:1});
  game.run('saveGame=()=>true;hud=()=>{};setHTML=()=>{};setText=()=>{};renderPanel=()=>{}');game.run(PLAYER);
  game.run('globalThis.__landed=0;{const was=ArtsScene.show;ArtsScene.show=(k,...a)=>{if(k==="land")__landed++;return was(k,...a);};}');
  if(process.env.HOOK)game.run(process.env.HOOK);
  // What every landing costs the gate (rule.bite) belongs to the art, so the foe that does nothing must not take it either.
  game.run('globalThis.__bite={...Arts.rule.bite}');
  process.on('message',job=>{
    let r;
    try{
      game.run(`{const k=${JSON.stringify(job.kind)};if(k!=='as-is')for(const book of [Arts.SKIN,Arts.LORDS])for(const key in book)book[key]=[[${process.env.BOSS_ONLY?"'none'":'k'},k,''],[k,k,'']];}`);
      if(game.run('!!Arts.rule.bite'))game.run(`Object.assign(Arts.rule.bite,__bite${job.kind==='none'?',{common:0,own:0}':''})`);
      game.run(`__landed=0;globalThis.__p=${JSON.stringify(POLICIES[job.policy])};initState(JSON.parse(${JSON.stringify(job.state)}));userPaused=S.userPaused=false;S.pacingQueue=[];closePanel(true)`);
      const wall=game.run('S.wall'),max=game.run('S.maxWall');
      if(!game.run('startWave()'))throw Error('the night did not start');
      const n=game.read('SimPlayer.night(__p)');
      r={loss:100*n.hit/max,wall,max,won:game.run("S.phase!=='loss'"),landed:game.run('__landed'),seconds:n.seconds};
      if(n.stuck)r={error:'the night did not end'};
    }catch(e){r={error:String(e.message||e)};}
    process.send({kind:job.kind,day:job.day,id:job.id,...r});
  });
}else if(require.main===module){
  const args=process.argv.slice(3),opt=k=>{const i=args.indexOf('--'+k);return i>=0?args[i+1]:null;};
  const src=fs.readFileSync(path.resolve(__dirname,'..','src','arts.js'),'utf8');
  const all=[...src.slice(src.indexOf('const LAND=')).matchAll(/^ {4}(\w+)\((?:e,k[^)]*)?\){/gm)].map(m=>m[1]);
  const kinds=['none',...(opt('kinds')?opt('kinds').split(','):all)],nights=Number(opt('nights'))||72,policy=(opt('policy')||'player').split(',');
  const [from,to]=(opt('days')||'14-29').split('-').map(Number);
  let saves=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).map((s,id)=>({...s,id})).filter(s=>policy.includes(s.policy)&&s.day>=from&&s.day<=to&&s.day%10&&(!opt('difficulty')||s.difficulty===opt('difficulty')));
  // Spread over the days and the camps rather than the first few runs.
  if(saves.length>nights)saves=Array.from({length:nights},(_,i)=>saves[Math.floor(i*saves.length/nights)]);
  const jobs=kinds.flatMap(kind=>saves.map(s=>({...s,kind}))),out=[];let next=0,live=0;
  const report=()=>{
    const bad=out.filter(r=>r.error);if(bad.length)console.log('오류 '+bad.length+'번: '+bad[0].kind+' '+bad[0].error);
    const of=k=>new Map(out.filter(r=>r.kind===k&&!r.error).map(r=>[r.id,r])),none=of('none'),rows=[];
    for(const k of kinds){
      const mine=of(k),ids=[...mine.keys()].filter(i=>none.has(i)),more=ids.map(i=>mine.get(i).loss-none.get(i).loss),m=mean(more);
      const se=Math.sqrt(mean(more.map(x=>(x-m)**2))/Math.max(1,ids.length-1)),landed=mean(ids.map(i=>mine.get(i).landed));
      rows.push({k,loss:mean(ids.map(i=>mine.get(i).loss)),m,se,landed,one:landed?m/landed:0,won:100*mean(ids.map(i=>mine.get(i).won?1:0)),sec:mean(ids.map(i=>mine.get(i).seconds))});
    }
    console.log('술법      | 성문 손실% | 없을 때보다 (±오차) | 떨어진 횟수 | 한 번에 % | 지킴% | 전투초   ('+saves.length+'밤)');
    for(const r of rows.sort((a,b)=>b.m-a.m))console.log([r.k.padEnd(9),fmt(r.loss).padStart(9),(fmt(r.m)+' ±'+fmt(r.se)).padStart(18),fmt(r.landed).padStart(9),fmt(r.one).padStart(9),fmt(r.won,0).padStart(5),fmt(r.sec,0).padStart(5)].join(' | '));
    if(opt('json'))fs.writeFileSync(opt('json'),JSON.stringify(out));
  };
  for(let i=0;i<(Number(opt('jobs'))||4);i++){
    const child=fork(__filename,['--child'],{env:process.env});live++;
    const feed=()=>next<jobs.length?child.send(jobs[next++]):child.disconnect();
    child.on('message',m=>{out.push(m);feed();});child.on('exit',()=>{if(!--live)report();});feed();
  }
}

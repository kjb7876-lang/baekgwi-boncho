#!/usr/bin/env node
'use strict';
/* How long one harvest really lasts and what it brings home, at three paces of play.
 *
 *   node scripts/field_time.cjs                       # the shipped build
 *   GAME_HTML=old.html node scripts/field_time.cjs    # another build
 *   HOOK='Weather.SUN.standard=43' node scripts/field_time.cjs --seeds 24 --difficulty hard --json out.json
 *
 * The sun waits while great effects play out (Puzzle.flow), so Weather.SUN is not the time a player spends.
 * Here the painted board's timers run as they do on a phone, but nothing is drawn: slow frames are not counted.
 * The player takes the match the hint would show, this many seconds after the board has come to rest.
 */
const path=require('node:path'),fs=require('node:fs');
const {fork}=require('node:child_process');
process.env.GAME_HTML=process.env.GAME_HTML||path.resolve(__dirname,'..','dist','index.html');
const THINK={slow:2.2,normal:1.1,fast:.5},DAYS=[4,12,22];
const KEYS=['t','held','sunset','moves','tiles','gold','herbs','jars','luck','joys','merged','meals','laps'];

const PLAYER=`globalThis.__field=(day,think)=>{
  S.wave=day;S.cleared=day-1;S.speed=1;
  if(!Rx.entrust())throw Error('no formula');
  Weather.spin();Weather.tick(4);if(!Weather.beginHarvest())throw Error('no field');
  const all=()=>Object.values(S.inventory).reduce((a,b)=>a+b,0),had=all(),r={t:0,held:0,sunset:0,tiles:0};let free=0;
  const reap=Muster.stamp;Muster.stamp=ids=>{r.tiles+=ids.length;return reap(ids);};
  for(let n=0;n<20000&&S.day.stage==='harvest';n++){
    __elapse(50);
    const h=S.day.harvest;
    if(!Weather.preparing()){
      r.t+=.05;if(h.closed)r.sunset+=.05;else if(Puzzle.still())r.held+=.05;
      if(!h.closed&&!h.skillUsed&&Weather.remaining()<10)Weather.skill();
      if(h.closed||Puzzle.busy())free=0;
      else if((free+=.05)>=think-1e-9){
        free=0;const need=Object.fromEntries(Rx.hud().ingredients.filter(i=>i.owned<i.need).map(i=>[i.name,2]));
        const m=Puzzle.engine.rankMoves(S.puzzle,need,1,Joy.fever())[0];if(m)Puzzle.exchange(m.a,m.b);
      }
    }
    tick(.05);
  }
  Muster.stamp=reap;const h=S.day.harvest;
  return {...r,done:S.day.stage==='camp',moves:h.moves,gold:S.day.purse?.in?.field||0,herbs:all()-had,jars:Jars.made(),luck:Muster.fieldLuck(h.bingo||0),joys:h.joys,merged:h.merged,meals:h.served,laps:h.laps};
};`;

function field({day,seed,think,difficulty}){
  const {openGame}=require(path.resolve(__dirname,'..','tests','game-runtime.cjs'));
  const game=openGame({seed});
  game.run('globalThis.__set=f=>{globalThis.__elapse=f;}');game.run('__set')(game.elapse);
  game.run('saveGame=()=>true;hud=()=>{};setHTML=()=>{};setText=()=>{};renderPanel=()=>{};FieldBoard.on=()=>true;for(const k of ["swap","arm","clear","drop","settle","sync","word","bingo","touch","sow"])FieldBoard[k]=()=>{};');
  if(process.env.HOOK)game.run(process.env.HOOK);
  if(difficulty!=='standard')game.run(`setDifficulty(${JSON.stringify(difficulty)})`);
  game.run(PLAYER);
  const r=game.read(`__field(${day},${think})`);if(!r.done)throw Error('the field did not end');return r;
}

if(require.main===module&&process.argv[2]==='--child'){
  process.on('message',job=>{let r;try{r=field(job);}catch(e){r={error:String(e.message||e)};}process.send({...job,...r});});
}else if(require.main===module){
  const args=process.argv.slice(2),opt=(k,d)=>{const i=args.indexOf('--'+k);return i>=0?args[i+1]:d;};
  const jobs=[],rows=[];
  for(const pace of opt('pace','slow,normal,fast').split(','))for(let k=0;k<Number(opt('seeds',12));k++)
    jobs.push({pace,think:THINK[pace],day:DAYS[k%DAYS.length],seed:18210321+k*7919,difficulty:opt('difficulty','standard')});
  const report=()=>{
    const bad=rows.find(r=>r.error);if(bad){console.error(bad.error);process.exitCode=1;return;}
    console.log('pace   '+KEYS.map(k=>k.padStart(7)).join(''));
    for(const pace of Object.keys(THINK)){
      const l=rows.filter(r=>r.pace===pace);if(!l.length)continue;
      console.log(pace.padEnd(7)+KEYS.map(k=>(l.reduce((n,r)=>n+(r[k]||0),0)/l.length).toFixed(1).padStart(7)).join(''));
    }
    if(opt('json'))fs.writeFileSync(opt('json'),JSON.stringify(rows,null,1));
  };
  let live=0;
  for(let i=0;i<Math.min(Number(opt('jobs',4)),jobs.length);i++){
    const child=fork(__filename,['--child'],{env:process.env});live++;
    const feed=()=>{if(jobs.length)child.send(jobs.shift());else child.disconnect();};
    child.on('message',r=>{rows.push(r);feed();});child.on('exit',()=>{if(!--live)report();});feed();
  }
}
module.exports={field};

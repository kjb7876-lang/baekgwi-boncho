#!/usr/bin/env node
'use strict';
/* Headless campaign sweeps over the shipped build.
 *
 *   node scripts/balance_sim.cjs                 # summary table, all difficulties and policies
 *   node scripts/balance_sim.cjs --days          # also print the day-by-day curve (standard, steady)
 *   node scripts/balance_sim.cjs --seeds 12 --json out.json
 *   node scripts/balance_sim.cjs --first 30 --seeds 40   # the first attempt only, stopped at its first loss
 *   node scripts/balance_sim.cjs --first 30 --from 40 --seeds 20   # twenty more games, none of the first forty
 *
 * The players below only call the same functions the buttons call. They never edit gold,
 * stock, units, enemies or the campaign ledger. They stand in for three kinds of play, not for
 * a person: read the numbers as trends.
 *
 *   idle    locks 쌍화탕 every day, about ten harvest swaps, fills empty places and finishes merges.
 *           Never buys herbs or repairs: soldiers without a dose fight weakened.
 *   steady  reads the scout report, harvests with about twenty-six swaps to a day of sun, keeps hiring from the list while 45 coins
 *           remain, buys missing herbs down to 25 coins, repairs the gate below 60% and uses the drum and the rite.
 *   keen    steady, plus facility upgrades, gun parts, mercenaries, buying herbs to the last coin and repairs below 80%.
 *   thumb   the phone's big button and nothing else: the entrusted formula, about twenty harvest swaps, then every offer the
 *           button makes at the camp (herbs, repair, merge, hire, facility). Throws nothing at night.
 *   lazy    thumb that hardly touches the field: about ten swaps and never the second furrow.
 *   player  thumb with better matches: picks what the formula lacks, 28 swaps, throws its own jars and spends what is left on extra draws.
 *   hands   player with quick fingers: 58 swaps.
 *   own     player who hands nothing over: sells, buys and builds the wall by hand, so no fee is ever paid (src/agency.js).
 * Whatever the night's helper does by itself (Captain.night: prayers, drums, rite, order cards, jars) happens for every policy.
 * Every morning one of the three plan cards (src/plans.js) is taken: the doctor's pick, or with PICK=field|brew|gun|camp a card of that
 * family whenever one lies there, PICK=random any of the three, PICK=card:<id> that card whenever it lies there, PICK=none no card power at all.
 * Every policy gets the free turns of the evening board (one, and more for the lines picked on the field) and its
 * automatic merges and formation, and buys extra draws while it keeps its hiring reserve. Hiring from the merchant only works from day 3. steady and keen also spend
 * coins at night (cannon, ward, emergency levy) while they keep 30 / 10 coins in reserve, and build the wall from day 5.
 * steady and keen throw a brewed jar (src/jars.js) into any crowd of three; idle never throws.
 * Every soldier on the line is dosed automatically at nightfall when the cabinet holds the herbs.
 */
const path=require('node:path');
const fs=require('node:fs');
process.env.GAME_HTML=process.env.GAME_HTML||path.resolve(__dirname,'..','dist','index.html');
const {openGame}=require(path.resolve(__dirname,'..','tests','game-runtime.cjs'));

const POLICIES={
  hands:{thumb:true,rank:true,jars:true,draws:true,swaps:25,recruit:'merge',doses:0,orders:false,build:false,merc:false,buy:null,repair:0,support:null,masonry:false},
  player:{thumb:true,rank:true,jars:true,draws:true,swaps:15,recruit:'merge',doses:0,orders:false,build:false,merc:false,buy:null,repair:0,support:null,masonry:false},
  own:{thumb:true,direct:true,rank:true,jars:true,draws:true,swaps:15,recruit:'merge',doses:0,orders:false,build:false,merc:false,buy:null,repair:0,support:null,masonry:true},
  lazy:{turn:false,thumb:true,swaps:5.5,recruit:'merge',doses:0,orders:false,build:false,merc:false,buy:null,repair:0,support:null,masonry:false},
  thumb:{thumb:true,swaps:11,recruit:'merge',doses:0,orders:false,build:false,merc:false,buy:null,repair:0,support:null,masonry:false},
  idle:{turn:false,scout:false,swaps:5.5,levy:false,recruit:'merge',doses:1,orders:false,build:false,merc:false,buy:null,repair:0,support:null,masonry:false},
  steady:{scout:true,swaps:15,levy:true,recruit:'spend',doses:2,orders:true,build:false,merc:false,buy:25,repair:.6,support:30,masonry:true},
  keen:{scout:true,swaps:20,levy:true,recruit:'all',doses:3,orders:true,build:true,merc:true,buy:0,repair:.8,support:10,masonry:true}
};

// Runs inside the game realm. Everything it touches is a public game function.
const PLAYER=`
globalThis.SimPlayer=(()=>{
  const melee=['guard','swordsman'];
  function dawn(p){
    for(const s of Campaign.view().stock)for(let n=0;n<Math.min(4,s.qty);n++)Campaign.act('purify',s.id,s.id);
    Campaign.act('supply');
    // The final battle is fought at the full campaign floor, so declare it once the nightly
    // threat has caught up with that floor and waiting no longer buys easier nights.
    const v=Campaign.view();
    if(v.canAdvance){
      let ready=true;
      if(v.nodeId==='baekdu'&&Battle.nightThreat){const now=Battle.nightThreat();S.meta.campaign.armed=true;const full=Battle.nightThreat();S.meta.campaign.armed=false;ready=now>=full;}
      if(ready)Campaign.act('advance');
    }
    plan(p.pick);
    if(p.thumb){if(!Rx.entrust())return false;Weather.spin();Weather.tick(4);return Weather.beginHarvest();}
    let pick='쌍화탕';
    if(p.scout){
      let report=Rx.scoutReport(),rank=Rx.rankCandidates(report);
      if(!rank.length||rank[0].low<60){Rx.reconfirm(undefined,false);report=Rx.scoutReport();rank=Rx.rankCandidates(report);}
      const able=rank.find(r=>Rx.unlocked(r.name)||true);
      if(able)pick=able.name;
    }
    if(!Rx.writeDraft('base',pick))Rx.writeDraft('base','쌍화탕');
    if(!Rx.lockFormula())return false;
    Weather.spin();Weather.tick(4);
    return Weather.beginHarvest();
  }
  function plan(pick){
    const t=typeof Plans==='undefined'?null:Plans.today();if(!pick||!t||pick==='none')return;
    const id=pick==='random'?t.offer[(S.wave*7+S.seed)%3]:t.offer.find(id=>pick==='card:'+id||Plans.card(id).fam.includes(pick));
    if(id)Plans.choose(id);
  }
  function harvestMove(p){
    // The one new furrow of the day: when this one is full, or at half the sun if tonight's formula needs herbs that do not grow here.
    if(p.turn!==false&&Weather.canRotate()){
      const h=S.day.harvest,want=Dosing.fieldCost(Rx.materialCost(S.day.formula.base)).cost,full=h.pool.every(id=>(S.inventory[id]||0)>=(want[id]||0));
      if(full||h.work<h.base*.5)Weather.rotateField();
    }
    // A ranking player looks for the match that fills tonight's formula; the others take the first one they see.
    const need=p.rank?Object.fromEntries(Rx.hud().ingredients.filter(i=>i.owned<i.need).map(i=>[i.name,2])):null;
    const m=(need?Puzzle.engine.rankMoves(S.puzzle,need,1,Joy.fever()):Puzzle.engine.moves(S.puzzle))[0];
    return m?Puzzle.exchange(m.a,m.b):false;
  }
  function arrange(){
    // Close fighters hold the front column; the rest stand behind, strongest first.
    const cap=Roster.cap();
    const rank=u=>u.star*100+(u.contractEnd?5:0)+Roster.heroes[u.type].price;
    const all=[...S.units].sort((a,b)=>rank(b)-rank(a));
    const team=[];
    const frontWanted=cap>=5?2:1;
    for(const u of all)if(melee.includes(u.type)&&team.filter(t=>melee.includes(t.type)).length<frontWanted&&team.length<cap)team.push(u);
    for(const u of all)if(!team.includes(u)&&!melee.includes(u.type)&&team.length<cap)team.push(u);
    for(const u of all)if(!team.includes(u)&&team.length<cap)team.push(u);
    const front=[5,2,8],back=[4,1,7,3,0,6];
    const seats=new Map();
    const fm=team.filter(u=>melee.includes(u.type)),rest=team.filter(u=>!melee.includes(u.type));
    const free=[...front,...back];
    for(const u of fm){const s=front.find(i=>free.includes(i))??free[0];seats.set(u,s);free.splice(free.indexOf(s),1);}
    for(const u of rest){const s=back.find(i=>free.includes(i))??free[0];seats.set(u,s);free.splice(free.indexOf(s),1);}
    // Bench everything, then seat the team. Uses the same slot() taps as the formation panel.
    let guard=0;
    const move=(from,to)=>{S.rosterSelected=null;Roster.slot(from);Roster.slot(to);};
    for(const u of [...S.units]){
      if(u.slot<9&&!team.includes(u)){const b=[9,10,11,12,13,14].find(i=>!S.units.some(x=>x.slot===i));if(b!==undefined)move(u.slot,b);}
    }
    for(let pass=0;pass<3;pass++)for(const [u,seat] of seats){if(u.slot!==seat&&guard++<60)move(u.slot,seat);}
    S.rosterSelected=null;
  }
  // Wall building: try every turn and column, keep the placement with the most full courses,
  // the fewest covered gaps and the lowest top. A careful player, not a perfect one.
  function wall(){
    for(let n=0;n<Masonry.STONES&&S.day.masonry&&!S.day.masonry.done;n++){
      const m=S.day.masonry;let best=null;
      for(let rot=0;rot<4;rot++){
        const cells=Masonry.shape(m.kind,rot),w=Math.max(...cells.map(c=>c[0]))+1;
        for(let x=0;x+w<=Masonry.W;x++){
          const y=Masonry.landing(m.grid,cells,x);if(y==null)continue;
          const g=m.grid.split('');for(const [dx,dy] of cells)g[(y+dy)*Masonry.W+x+dx]='1';const grid=g.join('');
          const score=Masonry.courses(grid)*10-Masonry.holes(grid)*4-Math.max(...cells.map(c=>y+c[1]));
          if(!best||score>best.score)best={score,x,rot};
        }
      }
      if(!best){Masonry.stop();break;}
      Masonry.moveTo(best.x,best.rot);Masonry.drop();
    }
  }
  // One square of a row that just missed is worth another try when it is at least a one in six chance.
  function reach(reserve){(S.day.muster?.turns||[]).forEach((t,i)=>{const n=Muster.near(i);if(n&&n.p>=.17&&S.gold>=n.cost+reserve)Muster.again(i);});}
  function camp(p){
    if(p.thumb){
      if(p.direct&&typeof Agency!=='undefined'){S.meta.byMyself={sell:true,buy:true,wall:true,town:true};Economy.act('lots');Dosing.buy();if(Masonry.start())wall();}
      for(let n=0;n<60;n++){const offer=MobilePlay.campNudge();if(!offer)break;offer.act();}
      if(p.draws){reach(0);while(Muster.canExtra()&&S.gold>=Muster.extraCost()){Muster.extra();reach(0);}}
      return 0;
    }
    Economy.act('herb:감초');Economy.act('buy');Campaign.act('supply');
    const copies=t=>S.units.filter(u=>u.type===t&&u.star===1&&!u.contractEnd).length;
    const regulars=()=>S.units.filter(u=>!u.contractEnd).length;
    // New kinds of soldier first: job bonuses count distinct kinds, so a varied line is worth more.
    const offers=[...(S.recruitOffers||[])].sort((a,b)=>Number(S.units.some(u=>u.type===a))-Number(S.units.some(u=>u.type===b)));
    const reserve=p.recruit==='all'?18:p.recruit==='spend'?45:68;
    for(const t of offers){
      const n=copies(t),fill=regulars()<Roster.cap();
      const want=p.recruit!=='merge'||fill||(n>0&&n<=2);
      if(want&&S.gold>=(fill?Math.min(reserve,30):reserve))Roster.recruit(t,true,n===2);
    }
    // The town levy is cheap but only ever sends gunners and guards: take it for an empty place or to finish a merge.
    if(p.levy){
      const type=copies('guard')===2?'guard':copies('gunner')===2?'gunner':regulars()<Roster.cap()?(S.units.some(u=>u.type==='guard')?'gunner':'guard'):null;
      if(type)Roster.draft(type);
    }
    if(p.merc&&S.gold>60)Roster.hireMerc();
    // Before the merchant opens, the evening muster's paid extra draw is the only way to add soldiers.
    for(let n=0;n<Muster.EXTRA_MAX&&Muster.canExtra()&&S.gold>=Muster.extraCost()+reserve;n++)Muster.extra();
    reach(reserve);
    for(const star of [1,2])for(const t of Object.keys(Roster.heroes))while(S.units.filter(u=>u.type===t&&u.star===star&&!u.contractEnd).length>=3){if(!Roster.fuse(t,star))break;}
    if(p.build){
      for(const id of ['training','wall','arsenal','brew','library']){
        let n=0;while(n++<2&&S.gold>=110+Economy.level(id)*25&&Economy.act('up:'+id)!==false&&S.gold>=60){}
      }
      if(S.gold>80){Economy.act('partBuy');Economy.act('part');}
    }
    arrange();
    if(p.masonry&&Masonry.start())wall();
    if(p.buy!=null&&S.gold>p.buy)Dosing.buy(S.gold-p.buy);
    for(let n=0;n<3&&p.repair&&S.wall<S.maxWall*p.repair&&S.gold>=Purse.repairCost();n++)Purse.repair();
    const name=S.day.formula?.base;
    let fed=0;
    if(name){
      Economy.act('fillKit');
      const order=S.units.filter(u=>u.slot<9&&u.hp>0).sort((a,b)=>b.star-a.star||Roster.stats(b).atk-Roster.stats(a).atk);
      for(let i=0;i<p.doses&&i<order.length;i++){
        if(!(S.rx.stock[name]>0)){if(!Rx.start(name,false)){Economy.act('fillKit');if(!Rx.start(name,false))break;}Rx.step(30);}
        if(Rx.give(name,order[i],false))fed++;
      }
    }
    const goal=Campaign.goals().find(g=>g.key==='doses');
    if(goal&&goal.have<goal.need&&!fed){Economy.act('fillKit');if(Rx.start(name||'쌍화탕',false)){Rx.step(30);Rx.give(name||'쌍화탕',S.units.find(u=>u.slot<9),false);}}
    return fed;
  }
  function night(p){
    const seen=new Map();let ticks=0,sum=0,most=0,jars=0;
    const brewed=typeof Jars==='undefined'?0:Jars.left();
    const b0=S.battle;let chief=null;
    while(S.phase==='combat'&&ticks++<4000){
      const b=S.battle;
      // The great foe of a boss night: how long it stood, how near the gate it came, when each form began, what the gate lost to it.
      const big=b.enemies.find(e=>e.boss&&e.hp>0);
      if(big&&!chief)chief={name:big.name,hp:Math.round(big.maxHp),from:b.elapsed,to:b.elapsed,near:big.x,forms:[],wall:0,down:0};
      if(big){chief.to=b.elapsed;chief.near=Math.min(chief.near,Math.round(big.x));if(big.phase>1&&!chief.forms[big.phase-2])chief.forms[big.phase-2]=Math.round((b.elapsed-chief.from)*10)/10;
        chief.low=Math.min(chief.low??1,...S.units.filter(u=>u.slot<9).map(u=>Math.max(0,u.hp)/Roster.stats(u).hp));
        chief.wall=Math.round((b.wallDamage||0)*10)/10;chief.down=S.units.filter(u=>u.slot<9&&u.hp<=0).length;}
      for(const e of b.enemies)if(!seen.has(e.id))seen.set(e.id,e.maxHp);
      if(Battle.riteStatus().ready)Battle.exorcise();
      const near=b.enemies.filter(e=>!e.gone&&e.hp>0&&e.x<623).length; // what a phone shows
      sum+=near;most=Math.max(most,near);
      if((p.jars||p.support!=null)&&brewed&&Jars.ready()&&b.elapsed>=(b._simJar||0)){const at=Battle.crowd();if(at&&(at.n>=3||at.x<260)&&Jars.toss(at.x,at.y)){jars++;b._simJar=b.elapsed+1.4;}}
      if(p.orders&&b.elapsed>=(b.drumReady||0)&&b.enemies.length){
        const lanes=[0,0,0];for(const e of b.enemies)lanes[Math.max(0,Math.min(2,Math.round((e.y-210)/47)))]++;
        Battle.commandLane(lanes.indexOf(Math.max(...lanes)));
      }
      if(p.support!=null&&b.enemies.length&&b.elapsed>=(b._simSpend||0)){
        const keep=p.support,field=S.units.filter(u=>u.slot<9).length,hurt=S.wall<S.maxWall*.7,crowd=b.enemies.filter(e=>!e.gone&&e.hp>0).length;
        if(field<Roster.cap()&&S.gold>=Muster.rushCost()+keep&&Muster.rush())b._simSpend=b.elapsed+2;
        else if(hurt&&crowd>=4&&S.gold>=Purse.cannonCost()+keep&&Purse.cannon())b._simSpend=b.elapsed+3;
        else if(S.wall<S.maxWall*.45&&S.gold>=Muster.wardCost()+keep&&Muster.ward())b._simSpend=b.elapsed+4;
      }
      tick(.05);
    }
    let hp=0;for(const v of seen.values())hp+=v;
    if(chief){chief.life=Math.round((chief.to-chief.from)*10)/10;chief.fell=!!b0.bossFell;chief.breaks=b0.interrupts||0;chief.heavy=b0.heavy||null;}
    return {...(chief?{chief}:{}),hit:Math.round((b0.wallDamage||0)*10)/10,jars,brewed,foes:ticks?sum/ticks:0,most,enemies:seen.size,enemyHp:Math.round(hp),seconds:Math.round((b0.elapsed||0)*10)/10,stuck:S.phase==='combat'};
  }
  function squad(){
    const team=S.units.filter(u=>u.slot<9);
    let dps=0,hp=0;
    for(const u of team){const s=Roster.stats(u);dps+=s.atk/s.period;hp+=s.hp;}
    return {n:team.length,stars:team.reduce((a,u)=>a+u.star,0),dps:Math.round(dps*10)/10,hp:Math.round(hp)};
  }
  return {dawn,harvestMove,camp,night,squad};
})();`;

function campaign({seed=18210321,difficulty='standard',policy='steady',maxDays=260,first=0}={}){
  const game=openGame({seed});
  // Nobody watches these runs: skipping the painting and the autosave changes no result and saves a quarter of the time.
  game.run('saveGame=()=>true;hud=()=>{};setHTML=()=>{};setText=()=>{};renderPanel=()=>{}');
  game.run(PLAYER);
  const p={...POLICIES[policy],...(process.env.POLICY?JSON.parse(process.env.POLICY):{})};
  if(process.env.PICK)p.pick=process.env.PICK;
  game.run(`globalThis.__p=${JSON.stringify(p)}`);
  if(p.pick==='none')game.run('Plans.mod=()=>0');
  if(process.env.TUNE)game.run(`Object.assign(Battle.tune,${process.env.TUNE})`);
  if(process.env.CURVE)game.run(`if(Battle.curves)Object.assign(Battle.curves[${JSON.stringify(difficulty)}],${process.env.CURVE})`);
  if(process.env.HOOK)game.run(process.env.HOOK);
  if(difficulty!=='standard')game.run(`setDifficulty(${JSON.stringify(difficulty)})`);
  const nights=[],saves=[];let losses=0,days=0,run=1;
  while(days<(first||maxDays)&&!game.run('S.meta.campaign.finished')){
    const phase=game.run('S.phase');
    if(phase==='loss'){losses++;if(first)break;run++;game.run('restart()');if(difficulty!=='standard')game.run(`setDifficulty(${JSON.stringify(difficulty)})`);continue;}
    if(phase==='relic'){game.run('Roster.takeRelic(Roster.chooseAutoRelic())');continue;}
    if(phase==='victory'){game.run('enterEndless()');continue;}
    days++;
    if(!game.run('SimPlayer.dawn(__p)'))throw Error('dawn did not reach the harvest on day '+days);
    game.run('tick(1);tick(1);tick(1)');
    // `swaps` is the pace: moves in one 표준 day of sunlight, counting that the sun waits while great effects play out
    // (Puzzle.flow; nothing is painted here, so the wait is part of the number). A longer or shorter day, the festival and the midday
    // meals change how many moves really fit in.
    // Set so that the moves really made fall as they do on the painted board (scripts/field_time.cjs).
    const beat=game.run('Weather.SUN.standard')/p.swaps;let moves=0;
    while(moves<400&&game.run("S.day.stage==='harvest'")){
      if(!game.run('SimPlayer.harvestMove(__p)'))break;
      moves++;game.elapse(6000);game.run(`Weather.tick(${beat})`);
    }
    game.run('Weather.tick(200)');
    const goldBefore=game.run('Math.floor(S.gold)'),field=game.read('({moves:S.day.harvest.moves,coins:S.day.purse?.in?.field||0,joys:S.day.harvest.joys,bingo:S.day.harvest.bingo||0,jars:Jars.made(),grown:Dosing.grown?Dosing.grown():0,need:S.units.filter(u=>u.slot>=0&&u.slot<9&&u.hp>0).length})');
    const fed=game.run('SimPlayer.camp(__p)');
    const odds=game.read('typeof Captain==="undefined"?null:({ours:Captain.might(),foe:Battle.forecast().hp,p:Captain.odds(),stars:S.units.map(u=>u.star),jars:Jars.left()})');
    const before=game.read('({day:S.wave,gold:Math.floor(S.gold),wall:S.wall,maxWall:S.maxWall,node:Campaign.nodeId(),field:Battlefields.current().id,fields:Battlefields.total(),level:S.level,score:S.day.formula?.score??null,squad:SimPlayer.squad()})');
    // Boss nights can be kept as they stood at the camp, to be fought again under other numbers (scripts/boss_lab.cjs). SAVE_DAYS=all keeps every night.
    if(process.env.SAVES&&(process.env.SAVE_DAYS==='all'||game.run("Battle.forecast().kind==='boss'")))saves.push({day:game.run('S.wave'),final:!!game.run('CampaignEnemies.leadBoss()'),state:game.run('JSON.stringify(S)')});
    if(!game.run('startWave()'))throw Error('night did not start on day '+days);
    const purse=game.read('({in:{...S.day.purse?.in},out:{...S.day.purse?.out}})');
    const threat=game.run('S.battle.threat'),kind=game.run('Battle.status().kind'),doses=game.read('S.battle.doses||null');
    const fight=game.read('SimPlayer.night(__p)');
    if(fight.stuck)throw Error('night did not end on day '+days);
    const after=game.read('({phase:S.phase,wall:S.wall,gold:Math.floor(S.gold),dead:S.units.filter(u=>u.slot<9&&u.hp<=0).length,fields:Battlefields.total()})');
    nights.push({n:days,run,...before,odds,merged:game.run('S.day?.muster?.merged||0'),goldAtCamp:goldBefore,purse,harvest:field,threat,kind,fed,doses,...fight,won:after.phase!=='loss',wallLost:Math.round((before.wall-after.wall)*10)/10,
      wallAfter:after.wall,dead:after.dead,cleared:after.fields>before.fields});
  }
  return {seed,difficulty,policy,finished:!!game.run('S.meta.campaign.finished'),days,losses,nights,...(saves.length?{saves}:{})};
}

const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const fmt=(n,d=0)=>Number.isFinite(n)?n.toFixed(d):'–';
function summarize(runs){
  const done=runs.filter(r=>r.finished);
  const nights=runs.flatMap(r=>r.nights);
  return {runs:runs.length,finished:done.length,days:mean(done.map(r=>r.days)),losses:mean(runs.map(r=>r.losses)),
    winRate:mean(nights.map(n=>n.won?1:0)),wallLost:mean(nights.filter(n=>n.won).map(n=>n.wallLost)),
    goldEnd:mean(runs.map(r=>r.nights.at(-1)?.gold||0)),goldPeak:mean(runs.map(r=>Math.max(...r.nights.map(n=>n.gold))))};
}
// Campaign progress in tenths (0..43 battlefields recovered), so runs of different length line up.
function curve(runs){
  const rows=[];
  for(let lo=0;lo<44;lo+=4){
    const ns=runs.flatMap(r=>r.nights.filter(n=>n.fields>=lo&&n.fields<lo+4));
    if(!ns.length)continue;
    rows.push({fields:lo+'–'+(lo+3),nights:ns.length,threat:mean(ns.map(n=>n.threat)),enemies:mean(ns.map(n=>n.enemies)),foes:mean(ns.map(n=>n.foes)),jars:mean(ns.map(n=>n.jars)),brewed:mean(ns.map(n=>n.brewed)),enemyHp:mean(ns.map(n=>n.enemyHp)),
      squad:mean(ns.map(n=>n.squad.n)),stars:mean(ns.map(n=>n.squad.stars)),dps:mean(ns.map(n=>n.squad.dps)),seconds:mean(ns.map(n=>n.seconds)),
      win:mean(ns.map(n=>n.won?1:0)),wallLost:mean(ns.filter(n=>n.won).map(n=>n.wallLost)),gold:mean(ns.map(n=>n.gold)),score:mean(ns.filter(n=>n.score!=null).map(n=>n.score))});
  }
  return rows;
}
// Where runs end: which kind of night, how far into the run, and how much of the wall went in that one night.
function lossProfile(runs){
  const lost=runs.flatMap(r=>r.nights.filter(n=>!n.won));
  const kinds={normal:0,judgment:0,boss:0};for(const n of lost)kinds[n.kind]=(kinds[n.kind]||0)+1;
  const oneNight=lost.filter(n=>n.wall>=n.maxWall*.6).length;
  const waves=lost.map(n=>n.day).sort((a,b)=>a-b);
  return {count:lost.length,kinds,oneNight,medianWave:waves[Math.floor(waves.length/2)]??null,firstRunLosses:lost.filter(n=>n.run===1).length};
}
// The first attempt as a player lives it: how far it gets, how often the gate is hit and how close it comes.
const BANDS=[[1,7],[8,15],[16,23],[24,30],[31,45]];
function firstAttempt(runs,upTo){
  const lastDay=r=>r.nights.length?r.nights.at(-1).n-(r.nights.at(-1).won?0:1):0;
  const held=d=>mean(runs.map(r=>r.finished||lastDay(r)>=d?1:0));
  return {held:Object.fromEntries([7,10,15,20,30,upTo].filter((d,i,a)=>d<=upTo&&a.indexOf(d)===i).map(d=>[d,held(d)])),
    bands:BANDS.filter(b=>b[0]<=upTo).map(([a,b])=>{
      const ns=runs.flatMap(r=>r.nights.filter(n=>n.run===1&&n.n>=a&&n.n<=b));
      return {days:a+'–'+b,nights:ns.length,hit:mean(ns.map(n=>n.hit>0?1:0)),dent:mean(ns.map(n=>100*n.hit/n.maxWall)),low:mean(ns.map(n=>n.wallAfter<n.maxWall*.5?1:0)),
        down:mean(ns.map(n=>n.dead/Math.max(1,n.squad.n))),seconds:mean(ns.map(n=>n.seconds)),gold:mean(ns.map(n=>n.gold)),lost:ns.filter(n=>!n.won).length};
    })};
}
function printFirst(all,upTo){
  console.log('첫 도전 '+upTo+'일 · 밤을 지켜 낸 비율(%)');
  for(const [key,runs] of Object.entries(all)){
    const f=firstAttempt(runs,upTo),bad=runs.find(r=>r.error);
    console.log(key.padEnd(16)+' | '+Object.entries(f.held).map(([d,v])=>'제'+d+'일 '+fmt(v*100).padStart(3)).join(' | ')+(bad?' | 오류 '+bad.error:''));
  }
  console.log('\n날짜 구간별: 성문을 맞은 밤 % / 한 밤 성벽 손실 % / 성벽이 절반 아래로 끝난 밤 % / 쓰러진 병사 % / 전투 초 / 엽전 / 패배');
  for(const [key,runs] of Object.entries(all))for(const b of firstAttempt(runs,upTo).bands)
    console.log([key.padEnd(16),('제'+b.days+'일').padEnd(8),fmt(b.hit*100).padStart(4),fmt(b.dent,1).padStart(5),fmt(b.low*100).padStart(4),fmt(b.down*100).padStart(4),fmt(b.seconds).padStart(4),fmt(b.gold).padStart(5),String(b.lost).padStart(3)].join(' | '));
}
// Boss nights: how long the great foe stood and what the night cost.
function printChiefs(all){
  console.log('\n우두머리 밤: 밤수 / 선 시간 초 (하위 10%, 가운데, 상위 10%) / 지켜 낸 비율 % / 성문을 맞은 밤 % / 한 밤 성벽 손실 % / 쓰러진 병사 % / 가장 가까이 온 x / 전투 초');
  for(const [key,runs] of Object.entries(all)){
    const ns=runs.flatMap(r=>r.nights.filter(n=>n.chief));
    const rows=[['모두',ns],...[[10,10],[20,20],[30,30],[31,999]].map(([a,b])=>[a===b?'제'+a+'일':'그 뒤',ns.filter(n=>n.day>=a&&n.day<=b&&n.chief.name!=='백귀무당')]),['결전',ns.filter(n=>n.chief.name==='백귀무당')]];
    for(const [label,list] of rows){
      if(!list.length)continue;const life=list.filter(n=>n.chief.fell).map(n=>n.chief.life).sort((a,b)=>a-b),at=q=>life[Math.min(life.length-1,Math.floor(life.length*q))];
      console.log([key.padEnd(16),label.padEnd(5),String(list.length).padStart(4),[.1,.5,.9].map(q=>fmt(at(q),1).padStart(5)).join(' '),fmt(100*mean(list.map(n=>n.won?1:0))).padStart(4),fmt(100*mean(list.map(n=>n.hit>0?1:0))).padStart(4),
        fmt(mean(list.map(n=>100*n.hit/n.maxWall)),1).padStart(5),fmt(mean(list.map(n=>100*n.dead/Math.max(1,n.squad.n))),1).padStart(5),fmt(mean(list.map(n=>n.chief.near))).padStart(4),fmt(mean(list.map(n=>n.seconds)),1).padStart(5)].join(' | '));
    }
  }
}
function printCurve(title,rows){
  console.log('\n'+title);
  console.log('수복전장 | 밤수 | 위협 | 적수 | 화면의 적 | 단지(던짐/달임) | 적체력합 | 출전 | 성급합 | 화력/초 | 전투초 | 승률 | 성벽손실 | 엽전 | 조응');
  for(const r of rows)console.log([r.fields.padEnd(7),String(r.nights).padStart(4),fmt(r.threat,1).padStart(5),fmt(r.enemies,1).padStart(5),fmt(r.foes,1).padStart(5),(fmt(r.jars,1)+'/'+fmt(r.brewed,1)).padStart(8),fmt(r.enemyHp).padStart(8),
    fmt(r.squad,1).padStart(4),fmt(r.stars,1).padStart(5),fmt(r.dps,1).padStart(7),fmt(r.seconds,1).padStart(6),(fmt(r.win*100)+'%').padStart(5),fmt(r.wallLost,1).padStart(7),fmt(r.gold).padStart(6),fmt(r.score).padStart(4)].join(' | '));
}

// Four child processes by default; each plays one campaign after another in a fresh game realm.
function sweep(jobs,width){
  const {fork}=require('node:child_process');
  return new Promise(resolve=>{
    const out=new Array(jobs.length);let next=0,live=0;
    const fail=i=>({...jobs[i],error:'process ended',finished:false,days:0,losses:0,nights:[]});
    const start=()=>{
      let at=-1;const child=fork(__filename,['--child'],{env:process.env});live++;
      const feed=()=>{if(next<jobs.length){at=next++;child.send(jobs[at]);}else{at=-1;child.disconnect();}};
      child.on('message',m=>{out[at]=m;feed();});
      child.on('exit',()=>{live--;if(at>=0&&!out[at])out[at]=fail(at);if(next<jobs.length)start();else if(!live)resolve(out);});
      feed();
    };
    for(let i=0;i<Math.min(width,jobs.length);i++)start();
  });
}
if(require.main===module&&process.argv[2]==='--child'){
  process.on('message',job=>{
    let result;
    try{result=campaign(job);}catch(e){result={...job,error:String(e.message||e),finished:false,days:0,losses:0,nights:[]};}
    process.send(result);
  });
}else if(require.main===module){
  const args=process.argv.slice(2);
  const opt=k=>{const i=args.indexOf('--'+k);return i>=0?args[i+1]:null;};
  const seeds=Array.from({length:Number(opt('seeds'))||6},(_,i)=>18210321+(i+(Number(opt('from'))||0))*7919);
  const diffs=(opt('difficulty')||'story,standard,hard').split(',');
  const pols=(opt('policy')||'idle,steady,keen').split(',');
  const jobs=[];
  for(const d of diffs)for(const p of pols)for(const seed of seeds)jobs.push({seed,difficulty:d,policy:p,maxDays:Number(opt('max'))||140,first:Number(opt('first'))||0});
  sweep(jobs,Number(opt('jobs'))||4).then(results=>{
    if(process.env.SAVES)fs.writeFileSync(process.env.SAVES,JSON.stringify(results.flatMap(r=>(r.saves||[]).map(o=>({...o,difficulty:r.difficulty,policy:r.policy,seed:r.seed})))));
    for(const r of results)delete r.saves;
    const all={};
    for(const r of results)(all[r.difficulty+'/'+r.policy]=all[r.difficulty+'/'+r.policy]||[]).push(r);
    if(opt('first')){printFirst(all,Number(opt('first')));printChiefs(all);if(opt('json'))fs.writeFileSync(opt('json'),JSON.stringify(all));return;}
    console.log('난이도   | 운영   | 완주  | 평균일수 | 패배(평균·최소–최대) | 밤 승률 | 승리한 밤 성벽손실 | 최고 엽전 | 종료 엽전');
    for(const [key,runs] of Object.entries(all)){
      const [d,p]=key.split('/'),s=summarize(runs),ls=runs.map(r=>r.losses);
      console.log([d.padEnd(8),p.padEnd(6),(s.finished+'/'+s.runs).padStart(5),fmt(s.days,1).padStart(8),(fmt(s.losses,1)+' · '+Math.min(...ls)+'–'+Math.max(...ls)).padStart(19),(fmt(s.winRate*100,1)+'%').padStart(7),
        fmt(s.wallLost,1).padStart(18),fmt(s.goldPeak).padStart(9),fmt(s.goldEnd).padStart(9)].join(' | '));
      const bad=runs.filter(r=>r.error&&r.error!==true);if(bad.length)console.log('   오류: '+bad[0].error);
    }
    if(args.includes('--days'))for(const key of Object.keys(all)){
      printCurve(key+' · 수복 전장 구간별 평균',curve(all[key]));
      const l=lossProfile(all[key]);
      console.log('패배 '+l.count+'회 · 보통 밤 '+l.kinds.normal+' / 심판 '+l.kinds.judgment+' / 보스 '+l.kinds.boss+' · 성벽 60% 이상을 하룻밤에 잃은 패배 '+l.oneNight+' · 패배한 날짜 중앙값 제'+l.medianWave+'일 · 첫 출전에서 '+l.firstRunLosses+'회');
    }
    printChiefs(all);
    const out=opt('json');
    if(out)fs.writeFileSync(out,JSON.stringify(Object.fromEntries(Object.entries(all).map(([k,runs])=>[k,{summary:summarize(runs),curve:curve(runs),losses:lossProfile(runs),runs:runs.map(r=>({seed:r.seed,finished:r.finished,days:r.days,losses:r.losses,...(args.includes('--nights')?{nights:r.nights}:{})}))}])),null,1));
  });
}
module.exports={PLAYER,campaign,summarize,curve,lossProfile,firstAttempt,POLICIES};

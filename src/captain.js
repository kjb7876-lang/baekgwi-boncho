/* 알아서 하기 (2026-12-27): 병사 자리 잡기, 합치기, 야영 채비, 밤에 공짜로 쓰는 명령을 대신 맡는다.
   손으로 하던 일은 모두 그대로 남아 있다. 자리를 직접 옮기면 그날은 옮긴 대로 두고, 밤의 맡기기는 언제든 끌 수 있다.
   엽전이 드는 밤 지원은 대신 누르지 않고 쓸 만한 때를 알려 주기만 한다. */
const Captain=(()=>{
  'use strict';
  const MELEE=['guard','swordsman'],FRONT=[5,2,8],BACK=[4,1,7,3,0,6],BENCH=[9,10,11,12,13,14];
  const melee=u=>MELEE.includes(u.type),benched=()=>S.units.filter(u=>u.slot>=9),standing=()=>S.units.filter(u=>u.slot>=0&&u.slot<9&&u.hp>0);
  const camp=()=>S.phase==='prep'&&S.day?.stage==='camp';

  /* ── 전투력: 때리는 힘과 버티는 힘을 한 수로 더한다 ── */
  // Blows that fall on several foes at once count for more, since every beat brings a pack.
  const SWEEP={cannon:1.9,swordsman:1.6,hunter:1.7,marksman:1.2},BEAR=1/12,HEAL=6,SCALE=7;
  function worth(u,line,dose){
    const s=Roster.stats(u,line),hit=s.atk/s.period*(SWEEP[u.type]||1)*(dose?.damage||1);
    const bear=(s.hp*(35+s.def)/35+(u.type==='healer'?s.skillPower*HEAL:0))/(dose?.incoming||1);
    return hit+bear*BEAR;
  }
  function strength(team){const line=Roster.company(team);return team.reduce((sum,u)=>sum+worth(u,line),0);}
  // Tonight's line as it will stand after the evening dose.
  // `doses`: how many of them to count as fed; left out, it is what the cabinet can brew right now.
  function might(doses){
    const team=standing(),line=Roster.company(team),fed={...Dosing.FED,damage:Dosing.FED.damage+Plans.mod('dose')};
    if(doses===undefined){doses=team.length;if(S.phase==='prep'){const p=Dosing.plan();doses-=p.want-p.have;}}
    doses=Math.min(doses,team.length);
    // A line that is short of medicine is slower as a whole, not only where a dose is missing (Dosing.drag).
    const lack=(Dosing.hunger().line??1)*(1-doses/Math.max(1,team.length));
    return Math.round(SCALE*(1-SHORT*lack)*Math.exp(-LACK*lack)*team.map(u=>worth(u,line)).sort((a,b)=>b-a).reduce((sum,v,i)=>{
      const d=i<doses?fed:Dosing.hunger();return sum+v*d.damage/d.incoming;},0));
  }
  /* 오늘 밤 승산: 성문을 15% 넘게 잃지 않고 밤을 넘길 확률. 미리 치러 본 밤 이천오백 번을 로지스틱 회귀로 맞춘 식이다(docs/four-ranks-2026-12-31.md). */
  const ODDS={slope:2.12,foe:1.86,base:1.52,boss:-2.41,judgment:-.43},SHORT=.45,LACK=1;
  function foe(){
    const f=Battle.forecast();
    return Math.max(1,Math.round(Math.exp((ODDS.foe*Math.log(f.hp)-ODDS.base-(ODDS[f.kind]||0))/ODDS.slope)));
  }
  function odds(ours=might(),theirs=foe()){return Math.max(.01,Math.min(.99,1/(1+Math.pow(theirs/Math.max(1,ours),ODDS.slope))));}

  /* ── 자리 ── */
  function team(){
    const cap=Math.min(Roster.cap(),S.units.length),solo=new Map(S.units.map(u=>[u,strength([u])+(u.hp>0?0:-1e6)]));
    const pool=[...S.units].sort((a,b)=>solo.get(b)-solo.get(a)),front=Math.min(cap>=5?2:1,pool.filter(melee).length);
    const line=pool.filter(melee).slice(0,front);
    for(const u of pool)if(line.length<cap&&!line.includes(u))line.push(u);
    const fits=t=>{const m=t.filter(melee).length;return m>=front&&m<=3||pool.length-pool.filter(melee).length<cap-3;};
    // Trade one soldier at a time while the shared job bonuses make the line stronger.
    let best=strength(line);
    for(let pass=0;pass<4;pass++){
      let swap=null;
      for(const rest of pool)if(!line.includes(rest)&&rest.hp>0)for(let i=0;i<line.length;i++){
        const next=line.slice();next[i]=rest;if(!fits(next))continue;
        const v=strength(next);if(v>best*1.001){best=v;swap=next;}
      }
      if(!swap)break;line.splice(0,line.length,...swap);
    }
    return line;
  }
  // Close fighters in the front file, everyone else behind; whoever already stands in a right place stays there.
  function arrange(){
    const line=team(),seat=new Map(),left=[...line];
    const wide=line.filter(melee).length>3?[...FRONT,...BACK]:FRONT;
    for(const [men,seats] of [[line.filter(melee),wide],[line.filter(u=>!melee(u)),BACK]]){
      const open=seats.slice(0,men.length);
      for(const u of men)if(open.includes(u.slot)&&![...seat.values()].includes(u.slot)){seat.set(u,u.slot);open.splice(open.indexOf(u.slot),1);}
      for(const u of men)if(!seat.has(u)){const s=open.find(i=>![...seat.values()].includes(i))??[...FRONT,...BACK].find(i=>![...seat.values()].includes(i));seat.set(u,s);open.splice(open.indexOf(s),1);}
    }
    const free=BENCH.filter(i=>!S.units.some(u=>!seat.has(u)&&u.slot===i));
    for(const u of S.units)u.slot=seat.has(u)?seat.get(u):u.slot>=9?u.slot:free.shift()??u.slot;
    S.rosterSelected=null;if(S.day)S.day.byHand=false;
    return left.length;
  }
  const held=()=>!!S.day?.byHand;
  function byHand(){if(S.day)S.day.byHand=true;}
  // Somebody new arrived or grew: the whole line is set again, or only an open place is filled on a day of hand placing.
  function seat(u){
    if(S.phase!=='prep')return;
    if(!held()){arrange();return;}
    if(u?.slot>=9&&S.units.filter(o=>o.slot<9).length<Roster.cap()){const s=(melee(u)?[...FRONT,...BACK]:[...BACK,...FRONT]).find(i=>!S.units.some(o=>o.slot===i));if(s!==undefined)u.slot=s;}
  }

  /* ── 대기석: 합칠 짝이 있는 사람부터 남긴다 ── */
  const kin=(u,star=u.star)=>S.units.filter(o=>o!==u&&!o.contractEnd&&o.type===u.type&&o.star===star).length;
  const promise=u=>u.contractEnd?0:u.star===1?5+kin(u)*9+(kin(u,2)?4:0):u.star===2?20+kin(u)*20:90;
  // With the bench full, the one least likely to be merged goes home and leaves a small purse behind.
  function makeRoom(){
    const list=held()?benched():(()=>{const line=team();return benched().filter(u=>!line.includes(u));})();
    if(list.length<1||benched().length<BENCH.length)return null;
    const u=list.sort((a,b)=>promise(a)-promise(b)||strength([a])-strength([b]))[0];
    S.units=S.units.filter(o=>o!==u);
    const pay=Math.max(2,Math.floor(Roster.heroes[u.type].price*Math.pow(3,u.star-1)/4));
    Purse.earn('muster',pay);return {type:u.type,star:u.star,pay};
  }

  /* ── 알아서 채비: 큰 버튼의 권유를 차례로 모두 받아들인다 ── */
  const FIRST=360,LEAST=80,MOST=60;
  let run=null;
  const running=()=>!!run&&run.day===S.day;
  function take(){
    const n=run.count<MOST?MobilePlay.campNudge():null;if(!n)return null;
    const before=might();n.act();run.count++;run.tally[n.kind]=(run.tally[n.kind]||0)+1;
    return {kind:n.kind,label:n.label,gain:might()-before,times:run.tally[n.kind]};
  }
  function close(){
    const done=run;run=null;clearTimeout(done.timer);
    done.gain=might()-done.from;return done;
  }
  // All at once: for full auto, for the old page, and when an impatient thumb presses again.
  function finish(){while(take());const done=close();refresh();saveGame();return done;}
  function prepare(show=null){
    if(!camp()||paused())return null;
    if(running())return hurry();
    if(!MobilePlay.campNudge())return null;
    run={day:S.day,count:0,tally:{},from:might(),show,timer:0};
    if(!show)return finish();
    const beat=()=>{
      if(!running()||!camp()){run=null;return;}
      if(paused()){run.timer=setTimeout(beat,300);return;}
      const got=take();
      if(!got){show(null,close());return;}
      dismissToast();show(got);
      run.timer=setTimeout(beat,got.kind==='fusion'?620:Math.max(LEAST,FIRST*Math.pow(.84,run.count-1)));
    };
    beat();return true;
  }
  function hurry(){const show=run.show,done=finish();dismissToast();show?.(null,done);return done;}
  const NAMES={sell:['약재 판매',''],town:['고을 심부름','건'],mason:['성벽 쌓기',''],hire:['고용','명'],fusion:['합치기','번'],herbs:['약재 마련',''],wall:['성벽 수리',''],build:['시설 증축','번']};
  const summary=done=>Object.entries(done.tally).map(([k,n])=>NAMES[k][0]+(NAMES[k][1]?' '+n+NAMES[k][1]:'')).join(' · ');

  /* ── 밤: 맡기기 ── */
  // Free commands only, and slower than a hand would give them, so playing along still pays.
  const PRAY=3.7,DRUM=3,RITE=1.7;
  const full=()=>S.mode==='auto',free=()=>full()||S.meta?.delegate!==false;
  const lag=n=>full()?0:n;
  function night(){
    const b=S.battle;
    if(b.pastor&&(free()||S.mode==='semi')&&b.elapsed>=(b.riteAt||0)+(S.mode==='semi'?0:lag(RITE)))Battle.exorcise(true);
    if(!free())return;
    if(b.elapsed>=(b.prayAt||0)&&Battle.pray())b.prayAt=b.elapsed+PRAY;
    if(b.elapsed>=(b.drumReady||0)+lag(DRUM)){
      const raid=Battle.raidStatus(),lead=b.enemies.filter(e=>e.hp>0&&!e.gone).sort((a,c)=>a.x-c.x)[0];
      if(raid&&raid.open)Battle.commandLane(raid.lane);
      else if(!raid&&lead&&lead.x<590)Battle.commandLane(Math.max(0,Math.min(2,Math.round((lead.y-210)/47))));
    }
    Jars.auto();
  }
  function toggle(){
    if(S.meta.delegate===false)delete S.meta.delegate;else S.meta.delegate=false;
    toast(free()?'등불 · 북 · 탕약을 알아서 씁니다.':'이제 등불과 북, 탕약을 직접 씁니다.');
    refresh();saveGame();return free();
  }
  // Which paid help would count right now, if any. It is only pointed out.
  function advice(){
    const b=S.battle;if(S.phase!=='combat'||!b)return '';
    const live=b.enemies.filter(e=>e.hp>0&&!e.gone),near=live.some(e=>e.x<300||e.channel>0);
    if(S.wall<S.maxWall*.5&&S.gold>=Purse.repairCost())return 'repair';
    if(near&&!((b.wardHP||0)>0)&&S.gold>=Muster.wardCost())return 'ward';
    if(live.filter(e=>e.x<623).length>=9&&!((b.gunStock||0)>0)&&S.gold>=Purse.cannonCost())return 'cannon';
    if(live.length&&S.units.filter(u=>u.slot<9).length<Roster.cap()&&S.gold>=Muster.rushCost())return 'rush';
    return '';
  }
  return {might,foe,odds,strength,team,arrange,seat,byHand,held,makeRoom,kin,prepare,running,summary,night,free,toggle,advice,ODDS};
})();

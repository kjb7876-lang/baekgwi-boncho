/* 모병 판 (2026-12-31): 해 질 녘마다 아홉 칸짜리 판을 돌려 병사를 모은다. 낮의 밭 빙고가 돌리는 횟수를, 아침 윷이 어느 병종으로도
   맞는 깃발의 확률을 정하고, 새벽 방책이 판을 바꾼다. 셋이 한 줄에 서면 별 둘, 같은 병종이 두 줄이면 별 셋이다. 칸은 저마다 따로 뽑으므로
   화면에 적힌 확률이 그대로 참이고, 하나가 모자란 줄은 그 한 칸만 엽전을 내고 다시 돌릴 수 있다. 모인 병사는 같은 셋이면 저절로 합성하고, 진형도 저절로 세운다.
   밤에는 엽전으로 화포·수호·긴급 징집·성벽 수리를 불러 전투 중에 대처한다. 엽전으로 골라 고용하는 길은 상인(장터)이 열리는 날부터 연다.
   세 칸 맞추기와 랜덤 디펜스의 흔한 구조를 참고했고, 특정 게임의 이름·그림·수치는 쓰지 않았다. 화면은 muster-scene.js가 맡는다. */
const Muster=(()=>{
  'use strict';
  const N=7,SIZE=N*N,LAP_PAY=3,PAID_LAPS=3;
  // Lines picked on the field that each bring one more turn of the board. One turn is always free.
  const TURNS=[7,17,47];
  /* 7×7 수확판의 가로 7줄, 세로 7줄, 대각선 2줄. 한 줄의 일곱 칸을 모두 한 번 이상 거두면 빙고. */
  const LINES=(()=>{
    const out=[];
    for(let r=0;r<N;r++)out.push(Array.from({length:N},(_,c)=>r*N+c));
    for(let c=0;c<N;c++)out.push(Array.from({length:N},(_,r)=>r*N+c));
    out.push(Array.from({length:N},(_,i)=>i*N+i),Array.from({length:N},(_,i)=>i*N+N-1-i));
    return out;
  })();
  const TIERS={
    legend:{name:'명장',star:3,tone:'legend',note:'3성 상비병'},
    elite:{name:'정예',star:2,tone:'elite',note:'2성 상비병'},
    merc:{name:'용병',star:1,tone:'merc',note:'두 밤 계약 · 공격·체력 +20%'},
    common:{name:'장정',star:1,tone:'common',note:'1성 상비병'}
  };
  const ORDER=['legend','elite','merc','common'];
  const MERC_TYPES=['hunter','swordsman','cannon','exorcist','marksman'];
  /* 판의 다섯 줄과 한 칸에 나올 것. 줄은 왼쪽 칸부터 적는다(화면이 그 차례로 멈춘다). 병종 다섯이 남은 몫을 나눠 갖는다. */
  const ROWS=[[0,1,2],[3,4,5],[6,7,8],[0,4,8],[6,4,2]],MID=4;
  const REEL={types:5,coin:.13,flag:.02,luck:.007,pay:5,row:17};
  /* 불운의 바닥: 일곱 밤째까지 명장이 오지 않으면 그날 거저 도는 마지막 판에 반드시 온다. 화면에 몇 밤째인지 적는다. */
  const SURE=7,dry=()=>Math.max(0,Math.min(SURE,Math.floor(Number(S.masterDry))||0));
  const pct=x=>(Math.round(x*1000)/10).toLocaleString('ko-KR',{maximumFractionDigits:1})+'%';
  function harvest(){return S.day?.harvest||null;}
  function stampString(h){return typeof h?.stamps==='string'&&h.stamps.length===SIZE?h.stamps:'0'.repeat(SIZE);}
  function countLines(str){let n=0;for(const line of LINES)if(line.every(i=>str[i]==='1'))n++;return n;}
  // A field picked all over starts a new lap, and its sixteen lines stay counted.
  function bingo(){const h=harvest();return h?(h.laps||0)*LINES.length+countLines(stampString(h)):0;}
  const turnsOf=n=>1+TURNS.filter(k=>n>=k).length;
  // How far the field is on the way to its next turn, 0 to 1.
  function toward(n=bingo()){const i=TURNS.findIndex(k=>n<k);return i<0?1:(n-(TURNS[i-1]||0))/(TURNS[i]-(TURNS[i-1]||0));}
  function lines(){const h=harvest(),str=h?stampString(h):'';return str?LINES.filter(l=>l.every(i=>str[i]==='1')):[];}
  function stamped(i){const h=harvest();return !!h&&S.day?.stage==='harvest'&&stampString(h)[i]==='1';}
  /* 수확 교환 한 단계에서 거둔 칸에 도장을 찍는다. 새 빙고가 생기면 밭 위에 알린다. */
  function stamp(ids){
    const h=harvest();
    if(!h||S.phase!=='prep'||S.day?.stage!=='harvest'||!ids?.length)return 0;
    const cells=stampString(h).split('');
    for(const i of ids)if(Number.isInteger(i)&&i>=0&&i<SIZE)cells[i]='1';
    const had=lines(),before=bingo();
    h.stamps=cells.join('');added=lines().filter(l=>!had.includes(l));
    const lap=!cells.includes('0');
    if(lap){h.laps=(h.laps||0)+1;h.stamps='0'.repeat(SIZE);if(h.laps<=PAID_LAPS)Purse.earn('field',LAP_PAY);}
    const after=bingo();h.bingo=after;
    if(typeof fieldMessage==='function'){
      if(lap)fieldMessage('온 밭을 거뒀습니다'+(h.laps<=PAID_LAPS?' · 엽전 +'+LAP_PAY:'')+' · 새로 한 바퀴');
      else if(turnsOf(after)>turnsOf(before))fieldMessage('밭 빙고 '+after+'줄 · 저녁 모병 '+turnsOf(after)+'번');
    }
    return after-before;
  }
  // The lines the last stamp finished, for the light that runs along them.
  let added=[];
  const fresh=()=>added;
  function yutRank(){
    const id=S.day?.sky?.tier||S.day?.harvest?.tier,tier=typeof Weather!=='undefined'?Weather.tiers.find(t=>t.id===id):null;
    return tier?tier.rank:null;
  }
  function luck(){
    const yut=yutRank(),plan=Plans.mod('luck'),score=Math.max(0,Math.min(10,(yut??2)+plan));
    return {plan,yut,yutName:yut==null?'':Weather.tiers.find(t=>t.rank===yut)?.name||'',bingo:bingo(),turns:Math.max(1,turnsOf(bingo())+Plans.mod('draw')),score,odds:odds(score)};
  }
  function pool(){
    const all=Object.keys(Roster.heroes);
    const able=all.filter(t=>Roster.canHire(t));
    return able.length?able:all;
  }
  // Who answers the call tonight: first the two of the kinds that are closest to a merge, then three others.
  function callers(){
    const near=t=>Math.max(0,...[1,2].map(star=>S.units.filter(u=>u.type===t&&u.star===star&&!u.contractEnd).length));
    const deck=pool().map(t=>[rng(),t]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),kin=deck.filter(near).sort((a,b)=>near(b)-near(a)).slice(0,2);
    return [...kin,...deck.filter(t=>!kin.includes(t))].slice(0,REEL.types);
  }
  // What one square can show, with its chance. The chances add up to one.
  function bag(types,score){
    const flag=Math.min(.3,REEL.flag+REEL.luck*score+Plans.mod('flag')),coin=REEL.coin,heft=types.map((t,i)=>1+(i<2?Plans.mod('kin'):0)),sum=heft.reduce((a,b)=>a+b,0);
    return [['flag',flag],['coin',coin],...types.map((t,i)=>[t,(1-flag-coin)*heft[i]/sum])];
  }
  function draw(b,random=rng){let r=random();for(const [id,p] of b){if(r<p)return id;r-=p;}return b[b.length-1][0];}
  // The finished rows of a board. Flags stand for anything; three flags are a row of their own.
  function wins(cells){
    const out=[];
    ROWS.forEach((at,i)=>{const kinds=[...new Set(at.map(c=>cells[c]).filter(k=>k!=='flag'))];if(kinds.length<2)out.push({row:i,kind:kinds[0]||'flag'});});
    return out;
  }
  // What a set of finished rows brings: two rows of one kind, or three flags, call a master.
  function prizes(rows){
    const by={};for(const r of rows)by[r.kind]=(by[r.kind]||0)+1;
    return Object.entries(by).map(([kind,n])=>kind==='coin'?{coins:REEL.row*n}:{tier:kind==='flag'||n>1?'legend':'elite',type:kind==='flag'?null:kind}).sort((a,b)=>(a.tier==='legend'?0:1)-(b.tier==='legend'?0:1));
  }
  /* 화면에 적는 확률. 줄이 서로 칸을 나눠 써서 식으로 풀기 번거로우므로, 저만의 주사위로 같은 판을 7천 번 돌려 센다. 게임의 난수는 건드리지 않는다. */
  const known=new Map();
  function odds(score,types){
    // Before dusk nobody knows who will answer, but the day's cards already weigh on the board.
    const b=bag(types||[...'abcde'],score);
    const key=b.map(x=>x[1].toFixed(4)).join();if(known.has(key))return known.get(key);
    let state=0x37a1,row=0,legend=0;const own=()=>{state=(state+0x6d2b79f5)>>>0;let x=Math.imul(state^(state>>>15),state|1);x^=x+Math.imul(x^(x>>>7),x|61);return ((x^(x>>>14))>>>0)/4294967296;},N=7000;
    for(let n=0;n<N;n++){const got=prizes(wins(Array.from({length:9},()=>draw(b,own)))).filter(p=>p.tier);if(got.length)row++;if(got.some(p=>p.tier==='legend'))legend++;}
    const o={row:row/N,legend:legend/N,flag:b[0][1]};if(known.size>60)known.clear();known.set(key,o);return o;
  }
  // On the phone's camp screen the cards turn over one by one and bring their own sound.
  const dealt=()=>typeof DayStage!=='undefined'&&DayStage.wanted()==='camp';
  function sound(k){if(typeof sfx==='function'&&!dealt())sfx(k);}
  /* 한 사람을 들인다. 대기석이 가득하면 합칠 짝이 가장 먼 사람이 노자를 받고 돌아가 자리를 낸다. */
  function enlist(tier,type,where){
    const spec=TIERS[tier];if(tier==='legend')S.masterDry=0;
    let u=Roster.give(type),left=null;
    if(!u){left=Captain.makeRoom();u=Roster.give(type);}
    if(!u){
      const refund=Math.max(2,Math.floor(Roster.heroes[type].price*Math.pow(3,spec.star-1)/4));
      if(typeof Purse!=='undefined')Purse.earn('muster',refund);else S.gold+=refund;
      return {tier,type,refund};
    }
    u.star=spec.star;
    if(tier==='merc')u.contractEnd=S.wave+1;
    u.hp=Roster.stats(u).hp;
    if(where==='night')joinBattle(u);
    return {tier,type,uid:u.uid,...(left?{left}:{})};
  }
  const anyOf=a=>a[Math.floor(rng()*a.length)];
  /* 판을 한 번 돌린다. 줄이 가운데 칸을 지나가지 않으면 가운데 칸에 선 사람도 함께 온다. */
  function turn(types,score,where='camp',sure=false){
    const b=bag(types,score),cells=Array.from({length:9},()=>draw(b));
    // Two rows of the kind closest to a merge: the same board a lucky evening would show.
    if(sure)for(let c=0;c<6;c++)cells[c]=types[0];
    const rows=wins(cells),t={cells,rows,got:[],coins:0};
    reward(t,prizes(rows),types,where);
    if(!rows.some(r=>ROWS[r.row].includes(MID))){
      const k=cells[MID];
      if(k==='coin')coins(t,REEL.pay);else t.got.push(k==='flag'?enlist('merc',anyOf(MERC_TYPES),where):enlist('common',k,where));
    }
    return t;
  }
  function coins(t,n){t.coins+=n;Purse.earn('muster',n);}
  function reward(t,list,types,where='camp'){for(const p of list)if(p.coins)coins(t,p.coins);else t.got.push(enlist(p.tier,p.type||anyOf(types),where));}
  // Merge and take note, so that the board can say what the newcomers became.
  function settle(m,t){const n=autoFuse();t.merged=(t.merged||0)+n;m.merged+=n;}
  /* 같은 병종·같은 성급 상비병 셋을 저절로 합친다. 2성 셋은 3성으로 이어진다. */
  function autoFuse(){
    let merged=0;
    for(let guard=0;guard<12;guard++){
      const group=Roster.fusible()[0];
      if(!group)break;
      const [first]=group;
      if(!Roster.fuse(first.type,first.star))break;
      merged++;
    }
    return merged;
  }
  /* 해 질 녘 모병. 하루 한 번, 거저 돌리는 몫은 여기서 모두 정해지고 화면은 하나씩 보여 준다. */
  function muster(){
    if(S.phase!=='prep'||S.day?.stage!=='camp')return null;
    if(S.day.muster)return S.day.muster;
    const l=luck(),m=S.day.muster={score:l.score,plan:l.plan,yut:l.yut,bingo:l.bingo,free:l.turns,types:callers(),turns:[],merged:0,seen:0,again:0,dry:S.masterDry=Math.min(SURE,dry()+1)};
    for(let i=0;i<l.turns;i++){const t=turn(m.types,m.score,'camp',i===l.turns-1&&dry()>=SURE);m.turns.push(t);settle(m,t);}
    Captain.arrange();
    if(typeof toast==='function'&&!dealt()){const d=drawn(m);if(d.length)toast('저녁 모병 · '+d.map(d=>TIERS[d.tier].name+' '+Roster.heroes[d.type].name).join(' · ')+(m.merged?' · 합성 '+m.merged+'회':''));}
    return m;
  }
  // Everyone who came this evening. A save from before the board kept a plain list.
  const drawn=(m=S.day?.muster)=>m?m.turns?m.turns.flatMap(t=>t.got):m.draws||[]:[];
  /* 저녁에 엽전을 내고 한 번 더 돌린다. 쓸수록 값이 오르고 하루 세 번까지. */
  const EXTRA_MAX=3;
  function extraUsed(){return Number(S.day?.muster?.extra)||0;}
  function extraCost(){return 8+5*extraUsed()+Math.floor((S.wave||1)/4);}
  const evening=()=>S.phase==='prep'&&S.day?.stage==='camp'&&!!S.day.muster?.turns;
  function canExtra(){return evening()&&extraUsed()<EXTRA_MAX;}
  function extra(){
    if(!canExtra())return false;
    const c=extraCost();
    if(!Purse.pay('muster',c)){toast('모병비 '+c+'냥이 모자랍니다.');return false;}
    const m=S.day.muster,t=turn(m.types,m.score);m.extra=extraUsed()+1;m.turns.push(t);seat(m,t);
    if(!dealt()&&t.got.length)toast('모병 판 · '+t.got.map(d=>TIERS[d.tier].name+' '+Roster.heroes[d.type].name).join(' · '));
    return t;
  }
  function seat(m,t){
    settle(m,t);for(const d of t.got){const u=S.units.find(u=>u.uid===d.uid);if(u)Captain.seat(u);}
    if(typeof refresh==='function')refresh();if(typeof saveGame==='function')saveGame();
  }
  /* 아깝게 하나가 모자란 줄: 그 한 칸만 다시 돌린다. 판마다 한 번. 가장 잘 맞을 칸을 고르고 그 확률을 그대로 적는다. */
  function near(i){
    const m=S.day?.muster,t=m?.turns?.[i];if(!evening()||!t||t.nudged)return null;
    const b=bag(m.types,m.score),have=t.rows.map(r=>r.row);let best=null;
    for(let c=0;c<9;c++){
      let p=0;for(const [k,q] of b){const next=t.cells.slice();next[c]=k;if(wins(next).some(r=>!have.includes(r.row)&&r.kind!=='coin'&&ROWS[r.row].includes(c)))p+=q;}
      if(p>(best?.p||0)&&!t.rows.some(r=>ROWS[r.row].includes(c)))best={cell:c,p};
    }
    return best&&{...best,cost:againCost(),rows:ROWS.map((at,r)=>r).filter(r=>{const at=ROWS[r],rest=at.filter(c=>c!==best.cell).map(c=>t.cells[c]).filter(k=>k!=='flag');return at.includes(best.cell)&&new Set(rest).size<2&&rest[0]!=='coin';})};
  }
  function againCost(){const m=S.day?.muster;return (m?.again||0)<Plans.mod('spare')?0:5+Math.floor((S.wave||1)/7)+3*Math.max(0,(m?.again||0)-Plans.mod('spare'));}
  function again(i){
    const n=near(i);if(!n)return false;
    if(n.cost&&!Purse.pay('muster',n.cost)){toast('엽전 '+n.cost+'냥이 모자랍니다.');return false;}
    const m=S.day.muster,t=m.turns[i],had=t.rows.map(r=>r.row);
    t.cells[n.cell]=draw(bag(m.types,m.score));t.nudged=true;t.at=n.cell;m.again=(m.again||0)+1;
    t.rows=wins(t.cells);const won=t.rows.filter(r=>!had.includes(r.row)),old=t.rows.filter(r=>had.includes(r.row)).map(r=>r.kind);
    // The second row of a kind calls a master, also when it comes one square later than the first.
    reward(t,prizes(won).map(p=>p.tier==='elite'&&old.includes(p.type)?{...p,tier:'legend'}:p),m.types);
    seat(m,t);return t;
  }

  /* 밤 지원. 쓸수록 값이 오른다. */
  const night=()=>S.phase==='combat'&&!!S.battle;
  const paused_=()=>typeof paused==='function'&&paused();
  function used(k){return Number(S.battle?.['paid_'+k])||0;}
  function wardCost(){return 9+Math.floor((S.wave||1)/3)+6*used('ward');}
  function rushCost(){return 11+2*Math.floor((S.wave||1)/3)+7*used('rush');}
  function pay(k,cost,label){
    if(!night()||paused_())return false;
    if(!Purse.pay(k,cost)){toast(label+' '+cost+'냥이 모자랍니다.');return false;}
    S.battle['paid_'+k]=used(k)+1;return true;
  }
  function ward(){
    const c=wardCost();if(!pay('ward',c,'방패 지원비'))return false;
    Battle.support('ward',2);
    if(typeof fieldMessage==='function')fieldMessage('빛의 방패 · 8초 성문 수비 · '+c+'냥');
    if(typeof hud==='function')hud();if(typeof saveGame==='function')saveGame();return true;
  }
  function joinBattle(u){
    u._cd=.3;u._fire=0;u._slow=0;u._support=0;
    u.energy=Roster.skills?.[u.type]?.start||0;u.skillCasts=0;u.skillShield=0;u._skillGlow=0;
  }
  /* 긴급 징집: 오늘의 운 그대로 한 사람. 출전 자리가 비면 바로 싸우고, 없으면 대기석으로 간다. */
  function rush(){
    if(!night()||paused_())return false;
    const c=rushCost();
    if(S.gold<c){toast('긴급 징집비 '+c+'냥이 모자랍니다.');return false;}
    if(!pay('rush',c,'긴급 징집비'))return false;
    // One quick turn of the board; the best who came runs straight out.
    const m=S.day?.muster,types=m?.types||callers(),score=m?.score??luck().score,b=bag(types,score),cells=Array.from({length:9},()=>draw(b));
    const best=prizes(wins(cells)).find(p=>p.tier),mid=cells[MID],seat=openSeat();
    const got=best?enlist(best.tier,best.type||anyOf(types),'night'):mid==='flag'?enlist('merc',anyOf(MERC_TYPES),'night'):enlist('common',mid==='coin'?anyOf(types):mid,'night');
    const u=S.units.find(x=>x.uid===got.uid);
    if(u&&seat!=null)u.slot=seat;
    const label=TIERS[got.tier].name+' '+Roster.heroes[got.type].name;
    if(typeof fieldMessage==='function')fieldMessage('긴급 징집 · '+label+(u?(u.slot<9?' 출전':' 대기석'):' · 자리 없어 '+got.refund+'냥 환급'));
    sound(got.tier==='legend'||got.tier==='elite'?'relic':'recruit');
    if(typeof hud==='function')hud();if(typeof saveGame==='function')saveGame();return got;
  }
  function openSeat(){
    const onField=S.units.filter(u=>u.slot>=0&&u.slot<9).length;
    if(onField>=Roster.cap())return null;
    return [4,1,7,5,2,8,3,0,6].find(i=>!S.units.some(u=>u.slot===i))??null;
  }
  /* 화면 */
  function luckLine(m){
    const o=odds(m.score,m.types);
    return '돌리기 '+m.turns.length+'번 · 한 줄 맞을 확률 '+pct(o.row)+' · 깃발 '+pct(o.flag);
  }
  function campCard(){
    const m=S.day?.muster;if(!m?.turns)return '';
    const rows=drawn(m).map(d=>{
      const t=TIERS[d.tier],h=Roster.heroes[d.type];
      return '<li class="mu-'+t.tone+'"><span class="mu-portrait">'+Roster.portrait(d.type,t.star)+'</span><span><b>'+t.name+' · '+h.name+'</b><small>'+(d.refund?'자리가 없어 '+d.refund+'냥으로 돌려받음':t.note)+'</small></span></li>';
    }).join('');
    const team=S.units.filter(u=>u.slot>=0&&u.slot<9).length;
    return '<section class="mu-card" aria-label="저녁 모병"><header><b>저녁 모병</b><small>'+luckLine(m)+'</small></header><ul>'+rows+'</ul>'+
      '<p class="mu-auto">'+(m.merged?'같은 병사 셋을 '+m.merged+'번 합성했고, ':'')+'진형은 자동으로 세웠습니다 · 출전 '+team+'/'+Roster.cap()+'명</p>'+
      '<div class="cl-buy"><button type="button" onclick="Muster.extra()" '+(canExtra()&&S.gold>=extraCost()?'':'disabled')+'>'+(extraUsed()>=EXTRA_MAX?'오늘 모병 마침':'한 번 더 돌리기 · '+extraCost()+'냥')+'</button></div></section>';
  }
  /* 수확 중 위쪽 띠: 지금 빙고 줄과 저녁에 돌릴 횟수. */
  function fieldLine(){
    const l=luck();
    return '<span class="mu-field">밭 빙고 <b>'+l.bingo+'줄</b> · 저녁 모병 '+l.turns+'번 · 한 줄 '+pct(l.odds.row)+'</span>';
  }
  function nightButtons(){
    return '<button type="button" id="muWard" onclick="Muster.ward()"></button><button type="button" id="muRush" onclick="Muster.rush()"></button>';
  }
  function live(){
    const w=document.getElementById('muWard'),r=document.getElementById('muRush');
    if(!w||!r||!night())return;
    const wc=wardCost(),rc=rushCost();
    w.textContent='빛의 방패 '+wc+'냥';w.disabled=S.gold<wc;
    r.textContent='긴급 징집 '+rc+'냥';r.disabled=S.gold<rc;
  }
  function rules(){
    const o=[0,2,5,7].map(L=>{const x=odds(L);return '운 '+L+': 깃발 '+pct(x.flag)+' · 한 줄 '+pct(x.row)+' · 명장 '+pct(x.legend);}).join('<br>');
    return '<p>해 질 녘마다 아홉 칸짜리 모병 판을 돌립니다. 한 번은 거저이고, 낮 밭의 빙고(일곱 칸을 모두 거둔 가로·세로·대각선)가 '+TURNS.join('줄, ')+'줄이 될 때마다 한 번씩 더 돌립니다. 가로 세 줄과 대각선 두 줄 가운데 한 줄에 같은 병종 셋이 서면 별 둘 정예가, 같은 병종이 두 줄이면 별 셋 명장이 옵니다. 깃발은 어느 병종으로도 치고, 깃발 셋이면 명장입니다. 줄이 가운데를 지나지 않으면 가운데 칸에 선 사람도 함께 옵니다.</p>'+
      '<p>깃발이 나올 확률은 아침 윷(백도 0 · 도 1 · 개 2 · 걸 3 · 윷 4 · 모 5)과 방책의 운을 더해 정합니다.</p><p>'+o+'</p><p>판에는 다섯 병종이 나오고, 합치기에 가까운 병종 둘은 꼭 들어갑니다. 하나가 모자란 줄이 있으면 판마다 한 번 그 칸만 다시 돌릴 수 있고, 맞을 확률이 단추에 적힙니다. 그렇게 같은 병종의 둘째 줄이 서도 명장이 옵니다. 엽전을 내면 저녁마다 '+EXTRA_MAX+'번까지 더 돌립니다.</p><p>명장 없이 '+SURE+'밤째가 되면 그날 거저 도는 마지막 판에 명장이 반드시 옵니다. 명장이 오면 처음으로 돌아갑니다.</p><p>같은 병종·성급 상비병 셋은 저절로 합성하고 진형도 저절로 세웁니다. 확률은 게임 장치일 뿐 실제 인물의 능력과 무관합니다.</p>';
  }
  return {SURE,LINES,ROWS,REEL,TURNS,lines,fresh,turnsOf,toward,TIERS,EXTRA_MAX,extra,extraCost,canExtra,near,again,odds,bag,wins,prizes,luck,bingo,stamp,stamped,muster,drawn,autoFuse,ward,rush,wardCost,rushCost,campCard,fieldLine,nightButtons,live,rules,countLines};
})();

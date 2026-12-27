/* 징집 (2026-12-11): 해질녘마다 고을 장정이 저절로 모인다. 누가 오는지는 확률이고, 그 확률은
   아침 날씨 윷의 끗과 낮 수확판의 밭 빙고 줄 수로 정한다. 모인 병사는 같은 셋이면 저절로 합성하고, 진형도 저절로 세운다.
   밤에는 엽전으로 화포·수호·긴급 징집·성벽 수리를 불러 전투 중에 대처한다. 엽전으로 골라 고용하는 길은 상인(장터)이 열리는 날부터 연다.
   랜덤 디펜스 장르의 흔한 구조(무작위 소환·등급 확률·같은 셋 합성·자동 배치·전투 중 재화 사용)를 참고했고, 특정 게임의 이름·수치는 쓰지 않았다. */
const Muster=(()=>{
  'use strict';
  const N=7,SIZE=N*N,DRAWS=2,BINGO_CAP=5,BINGO_STEP=4,LAP_PAY=3,PAID_LAPS=3;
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
  const MELEE=['guard','swordsman'];
  /* 확률. 운 점수 L = 윷 끗 순위(백도 0 … 모 5) + 밭 빙고 줄 수(최대 5) → 0~10.
     정예 6% + 2.5%×L, 용병 12% 고정, 명장은 L이 8 이상일 때 (L−7)%, 나머지는 장정. */
  function odds(score){
    const L=Math.max(0,Math.min(10,Math.floor(Number(score)||0)));
    const legend=L>=8?(L-7)/100:0,elite=.06+.025*L,merc=.12;
    return {legend,elite,merc,common:1-legend-elite-merc};
  }
  const pct=x=>(Math.round(x*1000)/10).toLocaleString('ko-KR',{maximumFractionDigits:1})+'%';
  function harvest(){return S.day?.harvest||null;}
  function stampString(h){return typeof h?.stamps==='string'&&h.stamps.length===SIZE?h.stamps:'0'.repeat(SIZE);}
  function countLines(str){let n=0;for(const line of LINES)if(line.every(i=>str[i]==='1'))n++;return n;}
  // A field picked all over starts a new lap, and its sixteen lines stay counted.
  function bingo(){const h=harvest();return h?(h.laps||0)*LINES.length+countLines(stampString(h)):0;}
  const fieldLuck=n=>Math.min(BINGO_CAP,Math.floor(n/BINGO_STEP));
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
      else if(fieldLuck(after)>fieldLuck(before))fieldMessage('밭 빙고 '+after+'줄 · 저녁 징집 운 +'+fieldLuck(after));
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
    const yut=yutRank(),field=fieldLuck(bingo());
    const plan=Plans.mod('luck'),score=Math.max(0,Math.min(10,(yut??2)+field+plan));
    return {plan,yut,yutName:yut==null?'':Weather.tiers.find(t=>t.rank===yut)?.name||'',bingo:bingo(),field,score,odds:odds(score)};
  }
  function pickTier(o){
    let r=rng();
    for(const id of ORDER){if(r<o[id])return id;r-=o[id];}
    return 'common';
  }
  function pool(){
    const all=Object.keys(Roster.heroes);
    const able=all.filter(t=>Roster.canHire(t));
    return able.length?able:all;
  }
  function pickType(tier){
    const list=tier==='merc'?MERC_TYPES:pool();
    return list[Math.floor(rng()*list.length)];
  }
  // On the phone's camp screen the cards turn over one by one and bring their own sound.
  const dealt=()=>typeof DayStage!=='undefined'&&DayStage.wanted()==='camp';
  function sound(k){if(typeof sfx==='function'&&!dealt())sfx(k);}
  /* 한 사람을 확률대로 뽑아 들인다. 자리가 없으면 절반 값을 엽전으로 돌려준다. */
  function enlist(o,where){
    const tier=pickTier(o),type=pickType(tier),spec=TIERS[tier];
    const u=Roster.give(type);
    if(!u){
      const refund=Math.max(2,Math.floor(Roster.heroes[type].price*Math.pow(3,spec.star-1)/4));
      if(typeof Purse!=='undefined')Purse.earn('muster',refund);else S.gold+=refund;
      return {tier,type,refund};
    }
    u.star=spec.star;
    if(tier==='merc')u.contractEnd=S.wave+1;
    u.hp=Roster.stats(u).hp;
    if(where==='night')joinBattle(u);
    return {tier,type,uid:u.uid};
  }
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
  /* 자동 진형: 근접병은 앞줄, 나머지는 뒷줄. 성급·용병·몸값 순으로 출전 한도까지 세운다. */
  function arrange(){
    const cap=Roster.cap(),rank=u=>u.star*100+(u.contractEnd?5:0)+Roster.heroes[u.type].price+(u.hp>0?0:-1000);
    const all=[...S.units].sort((a,b)=>rank(b)-rank(a)),team=[];
    const frontWanted=cap>=5?2:1,isMelee=u=>MELEE.includes(u.type);
    for(const u of all)if(isMelee(u)&&team.filter(isMelee).length<frontWanted&&team.length<cap)team.push(u);
    for(const u of all)if(!team.includes(u)&&!isMelee(u)&&team.length<cap)team.push(u);
    for(const u of all)if(!team.includes(u)&&team.length<cap)team.push(u);
    const front=[5,2,8],back=[4,1,7,3,0,6],free=[...front,...back],seat=new Map();
    for(const u of team.filter(isMelee)){const s=front.find(i=>free.includes(i))??free[0];seat.set(u,s);free.splice(free.indexOf(s),1);}
    for(const u of team.filter(u=>!isMelee(u))){const s=back.find(i=>free.includes(i))??free[0];seat.set(u,s);free.splice(free.indexOf(s),1);}
    const bench=[9,10,11,12,13,14];let b=0;
    for(const u of S.units)u.slot=seat.has(u)?seat.get(u):bench[b++]??u.slot;
    S.rosterSelected=null;
    return team.length;
  }
  /* 해질녘 자동 징집. 하루 한 번. */
  function muster(){
    if(S.phase!=='prep'||S.day?.stage!=='camp')return null;
    if(S.day.muster)return S.day.muster;
    const l=luck(),draws=[];
    for(let i=0;i<Math.max(1,DRAWS+Plans.mod('draw'));i++)draws.push(enlist(l.odds,'camp'));
    const merged=autoFuse();arrange();
    S.day.muster={score:l.score,plan:l.plan,yut:l.yut,bingo:l.bingo,field:l.field,draws,merged};
    const best=draws.map(d=>d.tier).sort((a,b)=>ORDER.indexOf(a)-ORDER.indexOf(b))[0];
    sound(best==='legend'||best==='elite'?'relic':'recruit');
    if(typeof toast==='function'&&!dealt())toast('저녁 징집 · '+draws.map(d=>TIERS[d.tier].name+' '+Roster.heroes[d.type].name).join(' · ')+(merged?' · 합성 '+merged+'회':''));
    return S.day.muster;
  }
  /* 저녁에 엽전을 내고 같은 확률로 한 번 더 부른다. 쓸수록 값이 오르고 하루 네 번까지. */
  const EXTRA_MAX=4;
  function extraUsed(){return Number(S.day?.muster?.extra)||0;}
  function extraCost(){return 8+5*extraUsed()+Math.floor((S.wave||1)/4);}
  function canExtra(){return S.phase==='prep'&&S.day?.stage==='camp'&&!!S.day.muster&&extraUsed()<EXTRA_MAX&&S.units.filter(u=>u.slot>=9).length<6;}
  function extra(){
    if(!canExtra())return false;
    const c=extraCost();
    if(!Purse.pay('muster',c)){toast('징집비 '+c+'냥이 모자랍니다.');return false;}
    const m=S.day.muster,got=enlist(odds(m.score),'camp');
    m.extra=extraUsed()+1;m.draws.push(got);m.merged=(m.merged||0)+autoFuse();arrange();
    sound(got.tier==='legend'||got.tier==='elite'?'relic':'recruit');
    if(!dealt())toast('한 번 더 징집 · '+TIERS[got.tier].name+' '+Roster.heroes[got.type].name);
    if(typeof refresh==='function')refresh();if(typeof saveGame==='function')saveGame();
    return got;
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
    if(typeof fieldMessage==='function')fieldMessage('믿음의 방패 · 8초 성문 수비 · '+c+'냥');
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
    if(S.units.filter(u=>u.slot>=9).length>=6){toast('대기석이 가득 차 긴급 징집을 받을 수 없습니다.');return false;}
    if(!pay('rush',c,'긴급 징집비'))return false;
    const l=S.day?.muster?odds(S.day.muster.score):luck().odds;
    const seat=openSeat(),got=enlist(l,'night');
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
  function oddsLine(o){return ORDER.filter(id=>o[id]>0).map(id=>TIERS[id].name+' '+pct(o[id])).join(' · ');}
  function luckLine(m){
    const yut=m.yut==null?'윷 없음(개 기준)':'윷 '+(Weather.tiers.find(t=>t.rank===m.yut)?.name||'')+' +'+m.yut;
    return yut+' · 밭 빙고 '+m.bingo+'줄 +'+m.field+(m.plan?' · 방책 '+(m.plan>0?'+':'−')+Math.abs(m.plan):'')+' → 운 '+m.score+'/10';
  }
  function campCard(){
    const m=S.day?.muster;if(!m)return '';
    const rows=m.draws.map(d=>{
      const t=TIERS[d.tier],h=Roster.heroes[d.type];
      return '<li class="mu-'+t.tone+'"><span class="mu-portrait">'+Roster.portrait(d.type,t.star)+'</span><span><b>'+t.name+' · '+h.name+'</b><small>'+(d.refund?'자리가 없어 '+d.refund+'냥으로 돌려받음':t.note)+'</small></span></li>';
    }).join('');
    const team=S.units.filter(u=>u.slot>=0&&u.slot<9).length;
    return '<section class="mu-card" aria-label="저녁 자동 징집"><header><b>저녁 징집</b><small>'+luckLine(m)+'</small></header><ul>'+rows+'</ul>'+
      '<p class="mu-odds">이번 확률 · '+oddsLine(odds(m.score))+'</p>'+
      '<p class="mu-auto">'+(m.merged?'같은 병사 셋을 '+m.merged+'번 합성했고, ':'')+'진형은 자동으로 세웠습니다 · 출전 '+team+'/'+Roster.cap()+'명</p>'+
      '<div class="cl-buy"><button type="button" onclick="Muster.extra()" '+(canExtra()&&S.gold>=extraCost()?'':'disabled')+'>'+(extraUsed()>=EXTRA_MAX?'오늘 징집 마침':'한 번 더 징집 · '+extraCost()+'냥')+'</button></div></section>';
  }
  /* 수확 중 위쪽 띠: 지금 빙고 줄과 저녁 확률 미리보기. */
  function fieldLine(){
    const l=luck();
    return '<span class="mu-field">밭 빙고 <b>'+l.bingo+'줄</b> · 저녁 정예 '+pct(l.odds.elite)+(l.odds.legend?' · 명장 '+pct(l.odds.legend):'')+'</span>';
  }
  function nightButtons(){
    return '<button type="button" id="muWard" onclick="Muster.ward()"></button><button type="button" id="muRush" onclick="Muster.rush()"></button>';
  }
  function live(){
    const w=document.getElementById('muWard'),r=document.getElementById('muRush');
    if(!w||!r||!night())return;
    const wc=wardCost(),rc=rushCost();
    w.textContent='믿음의 방패 '+wc+'냥';w.disabled=S.gold<wc;
    r.textContent='긴급 징집 '+rc+'냥';r.disabled=S.gold<rc;
  }
  function rules(){
    const o=[0,4,7,10].map(L=>'운 '+L+': '+oddsLine(odds(L))).join('<br>');
    return '<p>해질녘마다 고을 장정 '+DRAWS+'명이 저절로 모입니다. 운 점수는 아침 윷 끗(백도 0 · 도 1 · 개 2 · 걸 3 · 윷 4 · 모 5)에 낮 수확판 빙고 줄 수(가로·세로·대각선 일곱 칸을 모두 거둔 줄, '+BINGO_STEP+'줄마다 1점, 최대 5점)를 더한 값입니다.</p><p>'+o+'</p><p>같은 병종·성급 상비병 셋은 저절로 합성하고 진형도 저절로 세웁니다. 밤에는 엽전으로 화포·믿음의 방패·긴급 징집·성벽 수리를 부를 수 있습니다. 엽전으로 병종을 골라 고용하는 상인은 약재 장터와 같은 날 열립니다.</p>';
  }
  return {LINES,lines,fresh,fieldLuck,TIERS,DRAWS,EXTRA_MAX,extra,extraCost,canExtra,odds,luck,bingo,stamp,stamped,muster,arrange,autoFuse,ward,rush,wardCost,rushCost,campCard,fieldLine,nightButtons,live,rules,countLines};
})();

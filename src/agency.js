/* 맡기기 (2026-12-27): 밭과 성문이 아닌 잔일은 삯을 조금 주고 맡긴다. 같은 일을 직접 하면 삯이 들지 않는다.
   큰 단추(알아서 채비하기)와 완전 자동이 맡기는 길이고, 야영의 '직접' 단추들과 장터 창이 손으로 하는 길이다.
   고용·합치기·수리·자리 잡기처럼 본디 공짜로 대신하던 일에는 삯을 매기지 않는다.
   일마다 '직접 할게요'로 돌려 두면(S.meta.byMyself) 누구도 대신하지 않는다. */
const Agency=(()=>{
  'use strict';
  // The player's side counts in threes and sevens.
  const MASON=7,ERRAND=3,DAILY=7,ROWS=4;
  const WORK={
    sell:{who:'객주',name:'남는 약재 팔기',mark:'market',hand:'장터에서 직접 팔기',go:"openPanel('market')"},
    buy:{who:'객주',name:'모자란 약재 사기',mark:'store',hand:'장터에서 직접 사기',go:"openPanel('market')"},
    wall:{who:'석수',name:'성벽 쌓기',mark:'masonry',hand:'직접 쌓기',go:"openPanel('masonry')"},
    town:{who:'심부름꾼',name:'고을 심부름',mark:'atlas',hand:'지도에서 직접 하기',go:"openPanel('atlas')"}
  };
  const mine=k=>!!S.meta.byMyself?.[k];
  // Herbs for tonight can be sent for as soon as there is a market; the other errands come with the agency itself.
  const on=k=>Unlocks.open(k==='buy'?'market':'agency')&&!mine(k);
  const cut=n=>n>0?Math.ceil(n*Economy.fee()-1e-9):0;
  const book=()=>S.day.agency||(S.day.agency={fee:0});
  // The caller has checked the purse; what is left of it is the most anyone can charge.
  function charge(n){n=Math.min(Math.floor(S.gold),n);if(n>0&&Purse.pay('fee',n))book().fee+=n;return n;}

  /* ── 팔기 ── */
  function sell(){
    const lot=Economy.spare(),sum=lot.count?Economy.deliver(lot.lines):0;if(!sum)return 0;
    const b=book();b.sold=(b.sold||0)+lot.count;b.coins=(b.coins||0)+sum;
    charge(cut(sum));return sum;
  }
  // Whoever walks straight into the night still finds the spare herbs sold by morning.
  function dusk(){if(on('sell')&&!S.day.nudged?.sell)sell();}

  /* ── 성벽: 석수는 늘 넉 단을 쌓고 보수는 하지 않는다. 여섯 단과 보수는 직접 쌓아야 나온다 ── */
  const masonFee=()=>MASON+Math.floor(S.wave/3);
  const wants=()=>on('wall')&&Unlocks.open('masonry')&&Masonry.available()&&!S.day.masonry;
  function mason(){const c=masonFee();if(S.gold<c||!Masonry.hire(ROWS))return false;charge(c);return true;}

  /* ── 고을 심부름: 이 고을 과업에 드는 표본 감별과 구휼 납품 ── */
  function errand(){
    if(!on('town')||(S.day.nudged?.town||0)>=DAILY)return null;
    const v=Campaign.view();if(!v.canWork)return null;
    const open=new Set(v.requirements.filter(g=>g.have<g.need).map(g=>g.key)),jar=v.stock.find(r=>r.room>0);
    if(open.has('purified')&&jar)return {name:'표본 감별',fee:ERRAND,cost:ERRAND,act:()=>Campaign.act('purify',jar.id,jar.id)};
    if(open.has('supply')&&v.canSupply)return {name:'구휼 납품',fee:ERRAND,cost:ERRAND+v.supply.cash,act:()=>Campaign.act('supply')};
    return null;
  }
  function run(e){
    const seen=S.day.nudged||(S.day.nudged={});seen.town=(seen.town||0)+1;
    if(e.act())charge(e.fee);
  }

  // What the big button would charge this evening. Whoever it hires on the way may leave less for the rest.
  function quote(){
    const seen=S.day.nudged||{},e=errand();let n=0,left=S.gold;
    const pay=(cost,fee)=>{n+=fee;left-=cost+fee;};
    if(on('sell')&&!seen.sell){const sum=Economy.spare().sum;pay(-sum,cut(sum));}
    if(e&&left>=Math.ceil(e.cost*1.5))pay(e.cost-e.fee,e.fee);
    if(on('buy')){const c=Dosing.within(left,true);pay(c,cut(c));}
    if(wants()&&left>=Math.ceil(masonFee()*1.5))pay(0,masonFee());
    return n;
  }
  function toggle(k){
    const m=S.meta.byMyself||(S.meta.byMyself={});
    if(m[k])delete m[k];else m[k]=true;
    toast(WORK[k].name+(m[k]?' · 이제 직접 합니다.':' · 맡겨 두었습니다.'));refresh();saveGame();
  }

  /* ── 화면 ── */
  const rate=()=>(Math.round(Economy.fee()*1000)/10)+'%';
  const line=()=>'<p class="ag-line">손대지 않은 일은 '+(on('sell')?'객주가 수수료 '+rate()+'를 떼고 대신합니다.':'직접 하기로 해 두었습니다.')+' <button type="button" onclick="openPanel(\'agency\')">맡기기 장부</button></p>';
  function panel(){
    if(!Unlocks.open('market'))return '<p>'+Unlocks.note('market')+'</p>';
    const p=Purse.book(),pay={sell:'판 값의 '+rate(),buy:'산 값의 '+rate(),wall:masonFee()+'냥 · 밤 피해 −8%',town:'한 건에 '+ERRAND+'냥'};
    const gain={sell:'직접 팔면 0냥',buy:'직접 사면 0냥',wall:'직접 쌓으면 0냥 · 보수도 되고 밤 피해 최대 −15%',town:'직접 하면 0냥 · 표본 감별과 구휼 납품'};
    return '<p class="ag-lead"><b>밭과 성문만 지키셔도 됩니다.</b> 잔일은 맡기면 삯을 조금 내고, 직접 챙기면 한 푼도 들지 않습니다.</p>'+
      '<ul class="ag-list">'+Object.entries(WORK).filter(([k])=>k==='buy'||Unlocks.open('agency')).map(([k,w])=>'<li class="'+(mine(k)?'mine':'')+'"><span class="ag-mark">'+MobilePlay.picture(w.mark)+'</span><div><b>'+w.name+'</b><strong>'+(mine(k)?'직접 하는 중 · 0냥':w.who+' · '+pay[k])+'</strong><small>'+gain[k]+'</small></div>'+
        '<button type="button" class="ag-switch" role="switch" aria-checked="'+!mine(k)+'" aria-label="'+w.name+' 맡기기" onclick="Agency.toggle(\''+k+'\')"><i></i><span>'+(mine(k)?'직접':'맡김')+'</span></button>'+
        '<button type="button" class="ag-go" onclick="'+w.go+'">'+w.hand+' ›</button></li>').join('')+'</ul>'+
      '<p class="ag-sum">오늘 낸 수수료 <b>'+(p.out.fee||0)+'냥</b> · 오늘 판 약재 <b>+'+(p.in.sale||0)+'냥</b></p>'+
      '<p class="ag-free">자리 잡기 · 합치기 · 고용 · 성벽 수리 · 시설 증축은 수수료 없이 알아서 합니다. 밤의 등불과 북, 탕약도 그대로 공짜입니다.</p>';
  }
  return {on,mine,cut,charge,sell,dusk,wants,mason,masonFee,errand,run,quote,toggle,panel,line,rate};
})();

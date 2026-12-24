/* Persistent apothecary and simulated caravan exchange. All timers use game seconds. */
const Economy = (() => {
  'use strict';
  const facilities = [
    {id:'farm',name:'약초밭',mark:'田',desc:'밭의 주기가 짧아지고 한 번에 수확하는 양이 늘어납니다.',base:14},
    {id:'cabinet',name:'약장',mark:'藏',desc:'약재마다 저장할 수 있는 수량이 늘어납니다.',base:12},
    {id:'brew',name:'전탕실',mark:'湯',desc:'두 단계마다 탕기 한 자리를 더 열고 전탕 시간을 줄입니다.',base:22},
    {id:'seed',name:'종자 연구소',mark:'種',desc:'전문 재배 약재의 출현 가중치와 수확량이 높아집니다.',base:18},
    {id:'library',name:'본초서고',mark:'書',desc:'서고에 처방을 더 들이고 연구한 처방의 지속시간을 늘립니다.',base:20},
    {id:'training',name:'포수 훈련소',mark:'武',desc:'훈련된 인재와 영웅 배치 자리를 확충합니다.',base:22},
    {id:'arsenal',name:'군기방',mark:'工',desc:'총포 숙련을 올려 포수의 사격이 강해집니다.',base:20},
    {id:'exchange',name:'교역소',mark:'市',desc:'거래 수수료가 줄고 장꾼 매입금과 희귀 행상 도착률이 오릅니다. Lv.2에 지정 수입을 엽니다.',base:15},
    {id:'wall',name:'약방 성벽',mark:'城',desc:'약방의 최대 내구도가 늘어납니다.',base:16}
  ];
  const tiers=['시골 약방','나루 약방','대형 약재 상단','군영 부속 약방','역병 방어 요새'];
  const traders=[
    {name:'개성 송상',origin:'조선 · 보부상',taste:.97},
    {name:'종로 혜생약방',origin:'조선 · 경쟁 약방',taste:1.08},
    {name:'청국 만복상단',origin:'청 · 국제 객상',taste:1.13},
    {name:'대마도 미쓰야',origin:'대마도 · 국제 객상',taste:1.04},
    {name:'나루 연화약방',origin:'조선 · 이웃 약방',taste:1.02},
    {name:'의주 만상',origin:'조선 · 국경 보부상',taste:1.10},
    {name:'서역 유리상',origin:'서역 · 바닷길',taste:1.18,visitor:'west'},
    {name:'내일에서 온 보부상',origin:'미래 · 시차 나루',taste:1.25,visitor:'future'}
  ];
  const visitorDefs={
    west:{name:'서역 유리상',origin:'서역 · 바닷길',base:.15,mark:'海'},
    future:{name:'내일에서 온 보부상',origin:'미래 · 시차 나루',base:.055,mark:'時'}
  };
  const goods={
    flask:{name:'서역 은빛 양약',seller:'west',price:12,desc:'오늘 밤 아군 전체 방어 +25%. 진형을 꾸린 뒤 사용할 수 있습니다.'},
    capsule:{name:'별빛 캡슐',seller:'future',price:17,desc:'오늘 밤 아군 전체 공격 속도 +18%. 진형을 꾸린 뒤 사용할 수 있습니다.'},
    coil:{name:'맥광 분석기 설계도',seller:'future',price:34,desc:'영구 기술. 보유 단계의 제곱근당 전투 처방 지속시간 +12%.'}
  };
  const travelDefaults=()=>({day:0,arrivals:{},chances:{},seen:{},bought:{},stocks:{flask:0,capsule:0},equipped:null,brokerUntil:0,order:null,nextOrder:0});
  const climate=()=>typeof DayClimate!=='undefined'&&DayClimate.current?DayClimate.current():{id:'calm',label:'평온',trade:1,rare:1,harvest:1};
  const factor=k=>{const v=climate()?.[k];return Number.isFinite(v)&&v>0?v:1};
  const marketOpen=s=>s.phase==='prep'&&(!s.day||s.day.stage==='camp');
  const brokerActive=s=>ledger(s).travel.brokerUntil>=s.wave;
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const nfmt=n=>Math.round(n).toLocaleString('ko-KR');
  const btn=(label,action,disabled=false,extra='')=>`<button class="eco-btn ${extra}" type="button" ${disabled?'disabled':''} onclick="Economy.act('${action}')">${label}</button>`;
  const box=(title,text,extra='')=>`<section class="eco-box"><div class="eco-row"><strong>${title}</strong>${extra}</div>${text}</section>`;
  const tabs=(entries)=>`<div class="eco-tabs">${entries.map(x=>btn(x[0],x[1],false,x[2]?'sel':'')).join('')}</div>`;
  const note=s=>`<p class="eco-note">${s}</p>`;
  const labelTag=s=>`<span class="eco-tag">${s}</span>`;
  let tradeView='spot', chosenHerb=null, tradeQty=1;
  const css=`<style>
  .eco-panel{display:grid;gap:9px;font:inherit;color:inherit}.eco-row,.eco-actions,.eco-tabs{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.eco-row{justify-content:space-between}.eco-box{border:1.5px solid #8f673f;background:#1d0a0547;border-radius:12px;padding:12px}.eco-box strong{font:800 17px/1.25 var(--serif,serif);letter-spacing:-.03em;color:#ffe3ab}.eco-note{margin:5px 0;font-size:12px;line-height:1.55;opacity:.83}.eco-tag{color:#ffdfae;background:#1d0a0580;border-radius:9px;font-size:12px;padding:3px 9px;white-space:nowrap}.eco-btn,.eco-panel select{border:1.5px solid #a87c48;border-radius:9px;padding:7px 11px;background:linear-gradient(#6b4029,#43210f);box-shadow:0 2px 0 #1a0a05;color:#fdeecb;font:inherit;font-size:13px;font-weight:700;cursor:pointer}.eco-btn.sel{background:linear-gradient(#fff3d0,#ecc987);color:#4a1d0a;border-color:#5d3413}.eco-btn.major{background:linear-gradient(#ffe9ab,#eab95c 48%,#cd8d37 54%,#e2ac55);color:#38190a;border-color:#5d3413}.eco-btn:disabled{opacity:.5;cursor:auto;box-shadow:none}.eco-tabs .eco-btn{flex:1}.eco-actions{margin-top:7px}.eco-list{display:grid;gap:7px}.eco-item{display:flex;align-items:center;gap:10px;margin-top:7px;padding:8px 10px;border:1.5px solid #6b4219;border-radius:11px;background:linear-gradient(#fdf4da,#ecd6a4);box-shadow:0 2.5px 0 #1a0a05,inset 0 0 0 1.5px #fff9;color:#3a2410}.eco-list .eco-item{margin:0}.eco-item b{font:900 16px/1.2 var(--serif,serif);letter-spacing:-.03em}.eco-item b em{font:800 13px/1 var(--sans,sans-serif);color:#b0660a}.eco-item .eco-tag{background:#e5cd9a;color:#5b3416}.eco-item>div{flex:1;min-width:0}.eco-item small,.eco-note small{display:block;font-size:12px}#sheetContent .eco-item small{color:#6b4a28;line-height:1.35}.eco-mark{display:grid;place-items:center;flex:none;width:44px;height:44px;border-radius:10px;background:radial-gradient(circle at 50% 38%,#fffdf0,#e3c78c);box-shadow:0 0 0 1.5px #6b4219;font:900 21px/1 var(--serif,serif);color:#8a2f12}.eco-mark svg{width:36px;height:36px}.eco-bid{color:#ad7442;font-weight:700}.eco-title{font-weight:bold;font-size:13px}.eco-bar{height:5px;border-radius:3px;background:#866f4e40;overflow:hidden;margin:7px 0}.eco-bar i{display:block;height:100%;background:linear-gradient(90deg,#41705a,#b2a757)}.eco-herbs{display:flex;gap:5px;flex-wrap:wrap}.eco-herbs .eco-btn{padding:5px 7px}.eco-log{padding:4px 0;border-top:1px dashed #96826070;font-size:11px;opacity:.83}.eco-stats{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;margin-top:5px}.eco-price{font-variant-numeric:tabular-nums}.eco-warn{color:inherit;background:#b5984924;border-radius:4px;margin:0;padding:6px 8px;font-size:12px}.eco-panel select{max-width:100%;background:#eee4cd;color:#4c2e1f}.eco-book{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:4px}.eco-book span{padding:5px;border:1px solid #93846444;border-radius:4px;font-size:11px}
  .eco-panel .eco-markethead,.eco-quotes,.eco-pickers{display:grid;grid-template-columns:1fr 1fr;gap:8px}.eco-markethead{padding:0 3px;text-wrap:balance}.eco-markethead>span:last-child{text-align:right}.eco-markethead small,.eco-quotes small,.eco-quotes span,.eco-picker span{display:block;color:#d3c3a6;font-size:11px}.eco-markethead b{color:#e1ce9f;font-size:13px}.eco-quotes{margin-top:8px}.eco-quotes>div{border:1px solid #987b5e4d;padding:7px;border-radius:4px}.eco-quotes strong{font:700 20px var(--serif);color:#efdaab}.eco-quotes .eco-btn,.eco-picker select{width:100%;margin-top:3px}.eco-pickers{grid-template-columns:2fr 1fr}.eco-picker{min-width:0}.eco-fold>summary{cursor:pointer;color:#d5cba8;font-size:12px;padding:5px 0}.eco-fold>summary:focus-visible{outline:1px solid currentColor}.eco-stockline{font-size:11px;display:flex;gap:2px 8px;flex-wrap:wrap;margin-top:6px}.eco-receipt{border-left:2px solid #bfa989;padding-left:7px;color:#e4d6b9;font-size:11px;margin:6px 0}.eco-markethead,.eco-quotes{font-variant-numeric:tabular-nums}
  </style>`;
  const freshLedger=()=>({
    day:0,focus:null,demand:[],prev:{},prices:{},base:{},flow:{},travel:travelDefaults(),active:null,completed:[],serial:0
  });
  const level=(s,id)=>Math.max(0,Number(facilityLevels(s)[id])||0);
  const totalLevels=s=>facilities.reduce((sum,f)=>sum+level(s,f.id),0);
  const stage=s=>Math.min(4,Math.floor(totalLevels(s)/5));
  const cost=(s,id)=>{
    const def=facilities.find(f=>f.id===id),lv=level(s,id);
    return Math.ceil(def.base*(1+.48*lv+.11*lv*lv));
  };
  const duration=s=>Math.max(6,23/(1+.075*level(s,'farm')))/factor('farm');
  const slots=s=>1+Math.floor(level(s,'brew')/2);
  const cabinet=s=>40+level(s,'cabinet')*18+Math.floor(relic(s,'storage'));
  const fee=s=>Math.max(.025,.13/(1+.13*level(s,'exchange'))*(brokerActive(s) ? .55 : 1));
  function add(s,id,n){
    if(!IngredientStock.known(id)||!Number.isFinite(n)||n<=0)return 0;
    const store=stocks(s), before=Math.max(0,store[id]||0);
    // An unsold consignment or a winning order retains its space until settlement.
    const lot=ledger(s).active;
    const held=lot&&lot.herb===id&&(lot.owner==='player'||lot.leader==='player')?lot.qty:0;
    const stockLimit=cabinet(s)-held;
    const after=before+Math.max(0,Math.min(Math.floor(n),stockLimit-before));
    store[id]=after;
    if(after>before) garden(s).seen[id]=true;
    return after-before;
  }
  const stockRoom=(s,id)=>{const a=ledger(s).active;return Math.max(0,cabinet(s)-(stocks(s)[id]||0)-(a&&a.herb===id&&(a.owner==='player'||a.leader==='player')?a.qty:0))};
  function price(s,id){
    const l=ledger(s);
    if(l.prices[id])return l.prices[id];
    const noise=.9+.20*(IngredientStock.hash(s.seed+'|'+s.wave+'|'+id)/4294967296);
    const demand=desired(s).includes(id)?1.27:1;
    return Math.max(2,Math.round(basePrice(id)*factor('trade')*noise*demand*(1+.035*clamp(l.flow[id]||0,-6,6))));
  }
  const budget=s=>26+Math.min(16,Math.floor(2*Math.sqrt(s.wave)))+Math.min(15,Math.floor(4*Math.sqrt(level(s,'exchange'))));
  function stall(s){
    const l=ledger(s);
    if(l.stall?.day!==s.wave){
      const allowance=budget(s);
      l.stall={day:s.wave,initial:allowance,left:allowance,sold:{}};
    }
    if(!l.stall.credit)l.stall.credit={buy:{},sell:{}};
    return l.stall;
  }
  function commission(s,id,side,gross){
    // Advance fractional overpayment to the next transaction for this item and side.
    // Integer basis points keep a split order and a single order identical through save/load.
    const scale=10000,rate=Math.round(fee(s)*scale),credit=stall(s).credit[side][id]||0;
    const due=gross*rate-credit,amount=Math.max(0,Math.ceil(due/scale));
    return {amount,next:amount*scale-due};
  }
  function payFee(s,id,side,gross){stall(s).credit[side][id]=commission(s,id,side,gross).next;}

  function reserved(s,id){
    const plan=s.day?.formula?.base;
    return plan&&typeof Rx!=='undefined'?Rx.materialCost(plan,s)[id]||0:0;
  }
  function available(s,id){return Math.max(0,(stocks(s)[id]||0)-reserved(s,id));}
  function orderSize(s,id){const l=ledger(s);return 2+((l.demand||[]).includes(id)?2:0)+(l.focus===id?2:0);}
  function offerPrice(s,id,ordinal){
    const full=orderSize(s,id),rate=ordinal<full?1:ordinal<full+3?.8:.5;
    return Math.max(2,Math.round(price(s,id)*rate));
  }
  function quoteQty(s,id,qty=1){
    const sold=stall(s).sold[id]||0,base=price(s,id),retail=base*qty;
    let gross=0;
    for(let i=0;i<qty;i++)gross+=offerPrice(s,id,sold+i);
    const buyFee=commission(s,id,'buy',retail).amount,sellFee=commission(s,id,'sell',gross).amount;
    return {qty,price:base,buy:retail+buyFee,sell:gross-sellFee,buyFee,sellFee,discount:retail-gross,gross};
  }
  function setMarket(s,wave){
    const l=ledger(s),ids=allIds(), previous={...l.prices}, need=desired(s);
    if(!ids.length)return;
    l.demand=[...need];l.focus=ids[randIndex(ids.length)];l.day=Math.max(1,wave);l.base={};
    for(const id of ids){
      const flow=clamp(l.flow[id]||0,-6,6);
      const pressure=(need.includes(id)?1.27:1)*(l.focus===id?1.30:1);
      l.base[id]=basePrice(id)*pressure*(.9+.20*rnd())*(1+flow*.035);
      l.flow[id]=flow*.3;
    }
    l.prev=previous;onWeather();
  }
  const moveFlow=(s,id,delta)=>{const l=ledger(s);l.flow[id]=clamp((l.flow[id]||0)+delta,-6,6)};
  function onWeather(){
    if(!S?.econ) return;
    const l=ledger(S);
    if(!l.base||!Object.keys(l.base).length)l.base={...l.prices};
    const demand=desired(S);
    if(l.day===S.wave&&demand.join('|')!==(l.demand||[]).join('|')){
      for(const id of core)if(l.base[id])l.base[id]*=(demand.includes(id)?1.27:1)/((l.demand||[]).includes(id)?1.27:1);
      l.demand=demand;
    }
    const scale=factor('trade');
    for(const id of core)l.prices[id]=Math.max(2,Math.round((l.base[id]||basePrice(id))*scale));
  }
  const pct=p=>Math.round(p*100)+'%';
  function marketReport(s){
    const l=ledger(s),w=climate();
    const demand=l.day===s.wave&&l.focus?l.focus:'개장 때 공시';
    return `<div class="eco-markethead"><span><b>내 금고 ${nfmt(cash(s))}냥</b><small>${marketOpen(s)?'장시 개장':'해질녘에 개장'} · ${w?.label||'평온'} 시세 ×${factor('trade').toFixed(2)}</small></span><span><b>장꾼 매입금 ${stall(s).left}냥</b><small>오늘 큰 주문 · ${demand}</small></span></div>`;

  }
  function chances(s){
    const levelBonus=.013*Math.sqrt(level(s,'exchange'))+.009*Math.sqrt(garden(s).routes||0);
    const contact=brokerActive(s) ? .035 : 0;
    return Object.fromEntries(Object.entries(visitorDefs).map(([id,v])=>[id,clamp((v.base+levelBonus+contact+Campaign.visitorBonus())*factor('rare'),.012,.68)]));
  }
  function stockGood(s,id){
    if(id==='coil') garden(s).timeTech=(garden(s).timeTech||0)+1;
    else {const st=ledger(s).travel.stocks;st[id]=(st[id]||0)+1}
  }
  function enterCamp(){
    if(!S?.econ||!marketOpen(S))return;
    const l=ledger(S),t=l.travel;
    if(l.day!==S.wave)setMarket(S,S.wave);
    if(t.day===S.wave)return;
    if(t.order&&t.order.due<=S.wave){stockGood(S,t.order.id);t.lastImport=goods[t.order.id].name;t.order=null;tell(t.lastImport+' 지정 수입품 도착')}
    t.day=S.wave;t.chances=chances(S);t.arrivals={};t.bought={};t.weather=climate()?.label||'평온';t.seen=t.seen||{};
    for(const id of Object.keys(visitorDefs)){
      t.arrivals[id]=rnd()<t.chances[id];if(t.arrivals[id])t.seen[id]=true;
    }
  }
  function buyGood(s,id){
    const t=ledger(s).travel,item=goods[id];
    if(!item||!t.arrivals[item.seller]||t.bought[id]||cash(s)<item.price)return false;
    changeCash(s,-item.price);stockGood(s,id);t.bought[id]=true;tell(item.name+' 입고');return true;
  }
  function useGood(s,id){
    const t=ledger(s).travel;
    if(!['flask','capsule'].includes(id)||!(t.stocks[id]>0)||t.equipped?.day===s.wave)return false;
    --t.stocks[id];t.equipped={id,day:s.wave};tell(goods[id].name+' 지급 · 오늘 밤 진형 전체에 적용');return true;
  }
  function importGood(s,id){
    const t=ledger(s).travel,item=goods[id];
    if(!item||level(s,'exchange')<2||t.order||t.nextOrder>s.wave)return false;
    const cost=item.price+12;
    if(cash(s)<cost)return false;
    changeCash(s,-cost);t.order={id,due:s.wave+1};t.nextOrder=s.wave+1;tell('선금 지급 · 다음 장날 인도');return true;
  }
  function hireBroker(s){
    if(brokerActive(s)||cash(s)<10)return false;
    changeCash(s,-10);ledger(s).travel.brokerUntil=s.wave+2;tell('객주 서기 고용 · 오늘부터 세 장날 동안 수수료 할인');return true;
  }
  function basket(s){
    const held=stocks(s),orders=desired(s),counter=stall(s),lines={};
    let amount=0,count=0;
    const choices=ids.map(id=>({id,used:0,gross:0,net:0,limit:Math.min(5,Math.max(0,(held[id]||0)-Math.max(3,reserved(s,id),orders.includes(id)?4:0)))}));
    for(let i=0;i<65;i++){
      let best=null;
      for(const row of choices){
        if(row.used>=row.limit)continue;
        const gross=row.gross+offerPrice(s,row.id,(counter.sold[row.id]||0)+row.used);
        const net=gross-commission(s,row.id,'sell',gross).amount,unit=net-row.net;
        if(unit<=counter.left-amount&&(!best||unit>best.unit))best={row,unit,gross,net};
      }
      if(!best)break;
      const r=best.row;r.used++;r.gross=best.gross;r.net=best.net;lines[r.id]=r.used;amount+=best.unit;count++;
    }
    return {amount,count,lines};
  }
  function postSale(s,id,n){payFee(s,id,'sell',quoteQty(s,id,n).gross);stocks(s)[id]-=n;const v=stall(s);v.sold[id]=(v.sold[id]||0)+n;moveFlow(s,id,-n);}
  function receipt(s,msg){ledger(s).receipt=msg;Campaign.onTrade();tell(msg);}
  function surplus(s){
    if(!brokerActive(s))return false;
    const batch=basket(s);
    if(!batch.count){tell(stall(s).left<1?'장꾼의 오늘 매입금이 소진됐습니다.':'남겨둘 처방 몫과 비축분을 빼면 매각할 물량이 없습니다.');return false;}
    for(const [id,n] of Object.entries(batch.lines))postSale(s,id,n);
    stall(s).left-=batch.amount;changeCash(s,batch.amount);
    ledger(s).travel.lastSale=`잉여 약재 ${batch.count}개 · ${batch.amount}냥 수령`;
    receipt(s,ledger(s).travel.lastSale);return true;
  }
  function kit(s){
    const base=s.day?.formula?.base,cost=base&&typeof Rx!=='undefined'?Rx.materialCost(base,s):{};
    const lines=Object.entries(cost).map(([id,n])=>({id,n:Math.max(0,n-(stocks(s)[id]||0))})).filter(r=>r.n>0);
    const amount=lines.reduce((a,r)=>a+quoteQty(s,r.id,r.n).buy,0);
    return {base,lines,amount,fits:lines.every(r=>stockRoom(s,r.id)>=r.n)};
  }
  function fillKit(s){
    const b=kit(s);if(!b.lines.length||!b.fits||cash(s)<b.amount)return false;
    for(const r of b.lines){payFee(s,r.id,'buy',price(s,r.id)*r.n);add(s,r.id,r.n);moveFlow(s,r.id,r.n);}
    changeCash(s,-b.amount);receipt(s,`${b.base} 부족분 매입 · ${b.amount}냥 결제`);return true;
  }
  function autoSupplies(){
    if(S.mode!=='auto'||!marketOpen(S)||S.day.autoSupplies)return;
    S.day.autoSupplies=true;
    const request=kit(S), allowance=Math.min(18+4*level(S,'exchange'),Math.floor(cash(S)*.24));
    if(request.lines.length&&request.amount<=allowance)fillKit(S);
  }
  function basketAction(s){
    const batch=basket(s),open=marketOpen(s);
    return btn(batch.count?`잉여 ${batch.count}개 팔고 ${batch.amount}냥 받기`:'매각할 잉여 없음','surplus',!open||!batch.count,'major');
  }
  function caravan(s){
    const t=ledger(s).travel,open=marketOpen(s),arrived=t.day===s.wave,p=arrived?t.chances:chances(s);
    const visitors=Object.entries(visitorDefs);
    let html=box('오늘 만날 상인',`<div class="eco-item"><span class="eco-mark">市</span><div><b>고을 장꾼</b><small>매일 약재를 사고팝니다.</small></div>${btn('약재 거래','tabSpot')}</div>`+
      visitors.map(([id,v])=>`<div class="eco-item"><span class="eco-mark">${v.mark}</span><div><b>${v.name}</b><small>${v.origin} · ${id==='west'?'방어 보급품':'지침서·미래 기술'}</small></div>${labelTag(arrived?(t.arrivals[id]?'도착':'미도착'):'오는 길')}</div>`).join('')+
      `<details class="eco-fold"><summary>도착 확률</summary>${note(`${arrived?'개장 때 '+t.weather:'현재 '+(climate()?.label||'평온')} · ${visitors.map(([id,v])=>v.name+' '+pct(p[id])).join(' / ')}. 개장할 때 노선별로 한 번 판정합니다.`)}</details>`);
    const avail=Object.entries(goods).filter(([,g])=>arrived&&t.arrivals[g.seller]);
    if(avail.length)html+=box('객상의 보따리',avail.map(([id,it])=>`<div class="eco-item"><div><b>${it.name}</b><small>${it.desc}</small></div>${btn(t.bought[id]?'매진':it.price+'냥 매입','good:'+id,!open||t.bought[id]||cash(s)<it.price)}</div>`).join(''));
    const carried=['flask','capsule'].filter(id=>t.stocks[id]>0);
    if(carried.length||t.equipped?.day===s.wave)html+=box('야간 보급',carried.map(id=>`<div class="eco-item"><div><b>${goods[id].name} ×${t.stocks[id]}</b><small>${goods[id].desc}</small></div>${btn('오늘 지급','useGood:'+id,!open||t.equipped?.day===s.wave)}</div>`).join('')+note(t.equipped?.day===s.wave?'오늘 지급 · '+goods[t.equipped.id].name:'하루 한 품목만 지급합니다.'));
    if(typeof Rx!=='undefined'&&Rx.bookPanel)html+=Rx.bookPanel('market');
    html+=box('객주 서기',brokerActive(s)?
      note(`제${t.brokerUntil}일까지 수수료 ${pct(fee(s))}. 처방 몫과 약재별 비축분 3개 이상을 남깁니다.`)+basketAction(s):
      note('3일간 거래 수수료 45% 할인 · 잉여 묶음 판매 · 다음 장날부터 희귀 상인 도착률 상승.')+
      btn('서기 3일 고용 · 10냥','broker',!open||cash(s)<10));
    const g=garden(s),routeCost=12+6*(g.routes||0);
    html+='<details class="eco-fold"><summary>교역소·연락망·지정 수입</summary>'+box('행상 연락망',note(`연락망 Lv.${g.routes||0} · 맥광 분석기 Lv.${g.timeTech||0}. 연락망과 교역소를 키울수록 서역과 미래 상인을 만날 확률이 오릅니다.`)+
      btn('연락망 확장 · '+routeCost+'냥','routes',!open||cash(s)<routeCost)+facilityBox(s,'exchange'));
    if(level(s,'exchange')>=2)html+=box('지정 수입',t.order?note(`선금 예치 · ${goods[t.order.id].name} · 제${t.order.due}일 장날 인도`):
      note('장날 한 번, 운임 12냥을 더 주고 원하는 물건을 주문합니다. 다음 장날 상단에서 확정 인도합니다.')+
      Object.entries(goods).map(([id,it])=>btn(it.name+' '+(it.price+12)+'냥','import:'+id,!open||cash(s)<it.price+12)).join(' '));
    else html+=note('교역소 Lv.2에서 서역·미래 물품 지정 수입을 엽니다.');
    return html+'</details>'+note('보부상·경쟁 약방은 모의 상인입니다. 회복약과 미래 약학 기술의 명칭·전투 효과는 게임 창작입니다.');
  }
  function makeLot(s,owner,id,qty){
    const l=ledger(s),value=price(s,id)*qty;
    const guests=traders.map((tr,id)=>({tr,id})).filter(({tr})=>!tr.visitor||l.travel.day===s.wave&&l.travel.arrivals[tr.visitor]);
    const host=owner==='player'?'player':guests[randIndex(guests.length)].id;
    const start=Math.max(1,Math.ceil(value*(owner==='player'?.70:.71+.10*rnd())));
    const shoppers=guests.map(({tr,id})=>({id,max:Math.floor(value*tr.taste*(.68+.70*rnd())),turn:1+rnd()*8})).filter(n=>n.id!==host);
    return {id:++l.serial,owner:host,herb:id,qty,start,best:0,leader:null,left:18,elapsed:0,next:1.8+rnd()*1.8,shoppers,log:[]};
  }
  const nextBid=a=>a.best?Math.ceil(a.best+Math.max(1,.055*a.best)):a.start;
  const leaderName=id=>id==='player'?'내 약방':id===null?'입찰 대기':traders[id]?.name||'객상';
  function placeBid(s,a,who){
    const amount=nextBid(a),old=a.leader,oldBest=a.best;
    if(a.owner===who||old===who||a.left<=0) return false;
    if(who==='player'){
      if(cash(s)<amount||stockRoom(s,a.herb)<a.qty) return false;
      changeCash(s,-amount);
    }
    if(old==='player') changeCash(s,oldBest);
    a.leader=who;a.best=amount;
    a.log.unshift(`${leaderName(who)} · ${amount}냥`);a.log.length=Math.min(a.log.length,3);
    return true;
  }
  function settle(s){
    const l=ledger(s),a=l.active;if(!a)return;
    l.active=null;
    let msg='';
    if(a.leader===null){
      if(a.owner==='player') {
        stocks(s)[a.herb]=(stocks(s)[a.herb]||0)+a.qty;
        msg='유찰 · 위탁 약재를 돌려받았습니다.';
      } else msg='유찰 · 입찰이 없어 상단이 물품을 회수했습니다.';
    } else if(a.owner==='player'){
      const net=Math.max(1,Math.floor(a.best*(1-fee(s))));
      changeCash(s,net);moveFlow(s,a.herb,-a.qty);
      msg=`${leaderName(a.leader)}에게 낙찰 · 수수료 공제 후 ${net}냥 수령`;
    } else if(a.leader==='player'){
      stocks(s)[a.herb]=(stocks(s)[a.herb]||0)+a.qty;garden(s).seen[a.herb]=true;
      moveFlow(s,a.herb,a.qty);msg=`내 약방 낙찰 · ${a.best}냥, 약장으로 입고`;
    } else msg=`${leaderName(a.leader)} 낙찰 · ${a.best}냥`;
    if(a.leader!==null&&(a.owner==='player'||a.leader==='player'))Campaign.onTrade();
    l.completed.unshift(`${nameOf(a.herb)} ${a.qty}개 · ${msg}`);
    l.completed.length=Math.min(l.completed.length,4);
    if(a.owner==='player'||a.leader==='player') tell(msg);
    repaint();
  }
  function auctionClock(s,dt){
    const a=ledger(s).active;if(!a)return;
    a.left=Math.max(0,a.left-dt);a.elapsed+=dt;a.next-=dt;
    if(a.left<=0){settle(s);return}
    if(a.next<=0){
      const bidders=a.shoppers.filter(b=>b.max>=nextBid(a)&&a.leader!==b.id&&a.elapsed>=b.turn);
      if(bidders.length) {
        const buyer=bidders[randIndex(bidders.length)];placeBid(s,a,buyer.id);buyer.turn=a.elapsed+1+rnd()*3;
        repaint();
      }
      a.next=1.4+rnd()*2.6;
    }
  }
  const board=IngredientStock.field,core=IngredientStock.core,ids=IngredientStock.ids;
  const allIds=()=>core;

  const nameOf=id=>id;
  const basePrice=id=>Math.max(2,[5,4,6,3,4,4,3,5,6,7,7,5,5,5,5,5][core.indexOf(id)]||3);
  const cash=s=>s.gold;
  const changeCash=(s,n)=>{s.gold=Math.max(0,s.gold+n)};
  const ledger=s=>s.econ;
  const garden=s=>s.meta.garden;
  const stocks=s=>s.inventory;
  const facilityLevels=s=>s.meta.facilities;
  const rnd=()=>rng();
  const randIndex=n=>Math.min(n-1,Math.floor(rnd()*n));
  const relic=(s,key)=>typeof Roster!=='undefined'&&Roster.mod?Roster.mod(key)||0:0;
  const tell=msg=>{if(typeof toast==='function')toast(msg)};
  function repaint(){if(typeof refresh==='function') refresh()}
  function desired(s){
    const recipes=typeof Rx==='undefined'?null:Rx.data;if(!recipes)return [];
    const forecast=s.day ? s.day.formula?.base : currentRx(s);
    return Object.keys(Rx.materialCost(forecast,s));
  }
  function currentRx(s){
    if(typeof Rx==='undefined')return '';
    const fallback=Object.keys(Rx.data||{})[(Math.max(1,s.wave)-1)%Math.max(1,Object.keys(Rx.data||{}).length)];
    if(typeof Rx.current==='function'){
      const actual=Rx.current();if(typeof actual==='string'&&Rx.data[actual])return actual;
    }
    return fallback||'';
  }
  const gardenDefaults=()=>({crop:'mixed',harvest:0,varieties:{},seeds:2,parts:0,installed:0,study:{},seen:{},harvestCount:0});
  function init(){
    chosenHerb=null;tradeQty=1;tradeView='spot';
    S.meta=S.meta||{};S.meta.facilities=S.meta.facilities||{};
    S.inventory=S.inventory||{};S.tickets=S.tickets||0;
    if(!S.econ)S.econ=freshLedger();
    else for(const[k,v]of Object.entries(freshLedger()))if(S.econ[k]===undefined)S.econ[k]=v;
    if(!S.econ.travel)S.econ.travel=travelDefaults();
    for(const[k,v]of Object.entries(travelDefaults()))if(S.econ.travel[k]===undefined)S.econ.travel[k]=v;
    if(!S.meta.garden)S.meta.garden=gardenDefaults();
    else for(const[k,v]of Object.entries(gardenDefaults()))if(S.meta.garden[k]===undefined)S.meta.garden[k]=v;
    for(const id of Object.keys(S.inventory)){if(!Number.isFinite(S.inventory[id]))S.inventory[id]=0;if(S.inventory[id]>0)garden(S).seen[id]=true}
    if(!S.econ.day)setMarket(S,S.wave||1);else onWeather();
    if(S.econ.lastFarmAt){
      const seconds=clamp((Date.now()-S.econ.lastFarmAt)/1000,0,7200); // Only closed-session growth is caught up.
      if(seconds>12&&level(S,'farm')>0){
        garden(S).harvest+=seconds/(duration(S)*factor('farm'));
        let gathered=0,cycles=Math.min(320,Math.floor(garden(S).harvest));
        for(let i=0;i<cycles;i++)gathered+=collectCrop(S);
        garden(S).harvest%=1;
        if(gathered)tell(`비운 사이 약밭에서 ${gathered}개 수확`);
      }
    }
    S.econ.lastFarmAt=Date.now();
  }
  function weights(s){
    const result=Object.fromEntries((s.day?.harvest?.pool||board).map(id=>[id,1])),g=garden(s),id=g.crop;
    if(id!=='mixed'&&ids.includes(id)){
      const bonus=(.52+.16*Math.sqrt(level(s,'seed'))+.13*Math.sqrt(g.varieties[id]||0))*(1+relic(s,'farmBias'));
      result[id]=clamp(1+bonus,1,2.7);
    }
    return result;
  }
  function collectCrop(s){
    const g=garden(s),needs=desired(s).filter(id=>(stocks(s)[id]||0)<reserved(s,id)),pool=needs.length?needs:core;
    const chosen=g.crop==='mixed'?pool[randIndex(pool.length)]:g.crop;
    const variety=g.varieties[chosen]||0;
    const qty=2+Math.floor(Math.sqrt(level(s,'farm')))+Math.floor(Math.sqrt(variety))+Math.floor(Math.sqrt(level(s,'seed'))/2);
    let count=add(s,chosen,qty);
    if(g.crop==='mixed'||variety>=2)count+=add(s,board[randIndex(board.length)],1);
    g.harvestCount++;return count;
  }
  function step(dt){
    if(!S.econ||!S.meta?.garden||!(dt>0))return;
    if(ledger(S).day!==S.wave)setMarket(S,S.wave);
    if(marketOpen(S)&&ledger(S).travel.day!==S.wave)enterCamp();
    const g=garden(S);g.harvest+=Math.min(dt,60)/duration(S);
    if(g.harvest>=1){collectCrop(S);g.harvest%=1;repaint()}
    S.econ.lastFarmAt=Date.now();
    auctionClock(S,dt);
    uiClock+=dt;
    if(uiClock>.3){uiClock=0;live()}
  }
  let uiClock=0;
  function onWave(){
    S.tickets=(S.tickets||0)+1;
    if(!S.day)setMarket(S,Math.max(S.wave+1,2));
  }
  function modeAllowed(mode){
    return mode==='manual'||!!S.debugUnlock||!!S.meta?.debugUnlock||!!S.meta?.automationDebug||totalLevels(S)>=(mode==='semi'?2:5);
  }
  function unlockFacility(id){
    const s=S,f=facilities.find(x=>x.id===id);
    if(!f)return false;
    const amount=cost(s,id);
    if(cash(s)<amount){tell('시설을 증축할 엽전이 부족합니다.');return false}
    const oldBudget=id==='exchange'?budget(s):0;
    changeCash(s,-amount);s.meta.facilities[id]=level(s,id)+1;
    if(id==='exchange'&&ledger(s).stall?.day===s.wave){
      const v=stall(s),extra=budget(s)-oldBudget;v.initial+=extra;v.left+=extra;
    }
    if(id==='wall'){s.maxWall+=15;s.wall=Math.min(s.maxWall,s.wall+15)}
    tell(`${f.name} ${level(s,id)}단계 증축`);return true;
  }
  function spotTrade(s,id,side){
    if(!ids.includes(id))return false;
    const qty=tradeQty,q=quoteQty(s,id,qty);
    if(side==='buy'){
      if(cash(s)<q.buy||stockRoom(s,id)<qty){tell('금고 잔액이나 약장 여유를 확인하세요.');return false;}
      payFee(s,id,'buy',q.price*qty);add(s,id,qty);changeCash(s,-q.buy);moveFlow(s,id,qty);
      receipt(s,`${id} ${qty}개 매입 · ${q.buy}냥 결제 (수수료 ${q.buyFee}냥 포함)`);return true;
    }
    if(available(s,id)<qty){tell('오늘 처방 한 첩 몫을 남겨야 합니다. 판매 가능 수량을 확인하세요.');return false;}
    if(q.sell>stall(s).left){tell('장꾼의 남은 매입금보다 큽니다. 수량을 줄이거나 경매에 위탁하세요.');return false;}
    postSale(s,id,qty);stall(s).left-=q.sell;changeCash(s,q.sell);
    receipt(s,`${id} ${qty}개 판매 · 수수료 ${q.sellFee}냥 공제 후 ${q.sell}냥 수령`);return true;
  }
  function openLot(s,mine){
    const l=ledger(s);
    if(l.active){tell('진행 중인 경매가 있습니다.');return false}
    let id=chosenHerb||l.focus||ids[0],qty;
    if(mine){
      qty=3;if(available(s,id)<qty){tell('오늘 처방 몫을 남긴 뒤 같은 약재 3개가 필요합니다.');return false}
      stocks(s)[id]-=qty;
    } else{
      id=rnd()<.56?id:ids[randIndex(ids.length)];
      qty=2+randIndex(3);
    }
    l.active=makeLot(s,mine?'player':'merchant',id,qty);
    return true;
  }
  function drawTicket(s){
    if(!(s.tickets>0)){tell('밤을 지켜 내면 풍년패를 한 장 받습니다.');return}
    --s.tickets;
    const g=garden(s),r=rnd(),id=board[randIndex(board.length)];
    let text='';
    if(r<.60){const q=add(s,id,4);++g.seeds;text=`일반 · ${id} ${q}개, 종자 1개`}
    else if(r<.87){g.seeds+=2;++g.parts;text='희귀 · 개량 종자 2개, 총포 부품 1개'}
    else if(r<.97){
      if(typeof Roster!=='undefined'&&Roster.randomHire&&rnd()<.5){
        const hero=Roster.randomHire();if(hero)text='영웅 · 신규 영웅 영입';
      }
      if(!text&&typeof Roster!=='undefined'&&Roster.freeRelic){Roster.freeRelic();text='영웅 · 출정 유물 획득'}
      if(!text){g.seeds+=4;text='영웅 · 개량 종자 4개'}
    } else{
      if(typeof Roster!=='undefined'&&Roster.freeRelic){Roster.freeRelic('roll');text='전설 · 별군의 교지 획득'}
      else{g.parts+=4;text='전설 · 명장 부품 4개'}
    }
    s.econ.lastCard=text;tell(text);
  }
  function herbSelect(s,action,value){
    return IngredientView.picker(s,action,value);
  }
  function priceRow(s,id){
    const l=ledger(s),prev=l.prev[id]??price(s,id),delta=price(s,id)-prev;
    return `<span class="eco-price">시세 <b>${price(s,id)}냥</b> · ${delta===0?'보합':(delta>0?'▲':'▼')+Math.abs(delta)+'냥'}</span>`;
  }
  function live(){
    if(typeof document==='undefined')return;
    const a=ledger(S)?.active,g=S.meta?.garden;
    if(!g)return;
    document.querySelectorAll('[data-eco-farmbar]').forEach(e=>e.style.width=clamp(g.harvest*100,0,100)+'%');
    document.querySelectorAll('[data-eco-farmtime]').forEach(e=>e.textContent=Math.ceil(Math.max(0,(1-g.harvest)*duration(S)))+'초');
    if(a){
      document.querySelectorAll('[data-eco-auctime]').forEach(e=>e.textContent=Math.ceil(a.left)+'초');
      document.querySelectorAll('[data-eco-aucbar]').forEach(e=>e.style.width=clamp(a.left*100/18,0,100)+'%');
    }
  }
  function auction(s){
    const l=ledger(s),a=l.active,id=chosenHerb||l.focus||ids[0];
    let inner=note('즉시 거래는 장꾼이 값을 정합니다. 경매에서는 18초 동안 이웃 약방과 상단이 값을 부릅니다.');
    if(a){
      const canBid=marketOpen(s)&&a.owner!=='player'&&a.leader!=='player'&&cash(s)>=nextBid(a)&&stockRoom(s,a.herb)>=a.qty;
      const source=a.owner==='player'?'내 약방 위탁':traders[a.owner].origin;
      inner+=box(`${a.herb} ${a.qty}개`,
        note(`출품 · ${leaderName(a.owner)} / ${source}`)+
        `<div class="eco-row"><span>현재 ${a.best?'최고가':'시작가'} <b class="eco-bid">${a.best||a.start}냥</b></span><span>${leaderName(a.leader)}</span></div>
        <div class="eco-bar"><i data-eco-aucbar style="width:${a.left/18*100}%"></i></div>`+
        `<div class="eco-actions">${a.owner==='player'?labelTag('위탁 약재 3개 보관 중'):btn(a.leader==='player'?'내 입찰금 예치 중':nextBid(a)+'냥 입찰','bid',!canBid,'major')}</div>`+
        (a.log.length?note(a.log.join('　›　')):'')+
        note(a.owner==='player'?'마감 때 낙찰금을 받거나 유찰된 약재를 돌려받습니다.':'최고 입찰금은 예치되며 다른 상단이 더 부르면 즉시 반환됩니다.'),
        `<span class="eco-tag" data-eco-auctime>${Math.ceil(a.left)}초</span>`);
    }else{
      inner+=box('경매 물목',note('사려면 상단 경매를 열고 입찰하세요. 팔려면 아래에서 고른 약재 3개를 위탁하세요. 낙찰 때 수수료를 떼고 받고, 유찰되면 재고로 돌아옵니다.')+
        `<div class="eco-row">${herbSelect(s,'herb',id)} ${priceRow(s,id)}</div><div class="eco-actions">${btn('상단 경매 열기','auctionNPC',!marketOpen(s),'major')}${btn('내 약재 3개 위탁','auctionMine',!marketOpen(s)||available(s,id)<3)}</div>`,labelTag('한 판 18초'));
    }
    if(l.completed.length)inner+=box('최근 낙찰',l.completed.map(x=>`<div class="eco-log">${x}</div>`).join(''));
    inner+=note('이웃 약방과 조선·청·대마도 상단이 입찰합니다. 서역·미래 행상은 도착한 날에만 경매에 참여합니다. 상인마다 사들이려는 값이 다릅니다.');
    return inner;
  }
  const lDemand=s=>ledger(s).demand||[];
  function spot(s){
    const id=chosenHerb||ledger(s).focus||ids[0],qty=tradeQty,q=quoteQty(s,id,qty);
    const local=stall(s),open=marketOpen(s),spare=available(s,id),keep=reserved(s,id),request=kit(s);
    const needed=request.lines.map(r=>r.id+' '+r.n+'개').join(' · ');
    let next='';
    if(request.lines.length){
      next=box(request.base+' 한 첩 부족분',note(needed)+btn('부족분 모두 사기 · '+request.amount+'냥','fillKit',!open||cash(s)<request.amount||!request.fits,'major'));
    }else if(brokerActive(s)){
      next=box('잉여 약재 매각',note('서기가 처방 몫과 비축분을 남기고 단가가 높은 물량부터 팝니다.')+basketAction(s));
    }else if(request.base){
      const plan=basket(s);
      const headline=`${request.base} 한 첩분을 확보했습니다.`;
      if(open&&plan.amount>10&&plan.count>=5){
        next=box('잉여 약재가 있습니다',note(headline+` 비축분을 남긴 뒤 약재 ${plan.count}개를 팔 수 있습니다. 여럿을 한 번에 팔려면 객주 서기를 3일간 10냥에 고용하세요.`)+btn('서기 고용 조건 보기','tabCaravan'));
      }else next=note(headline+' 판매할 때 이 재료는 약장에 남깁니다.');
    }
    const leftAtFull=Math.max(0,orderSize(s,id)-(local.sold[id]||0));
    const causes=[(climate()?.label||'평온')+' 시세 ×'+factor('trade').toFixed(2)];
    if(ledger(s).focus===id)causes.push('큰 주문 ×1.30');
    if(lDemand(s).includes(id))causes.push('처방 주문 ×1.27');
    const picks='<label class="eco-picker"><span>거래 약재</span>'+herbSelect(s,'herb',id)+'</label>'+
      '<label class="eco-picker"><span>수량</span><select aria-label="거래 수량" onchange="Economy.act(&quot;qty:&quot;+this.value)">'+Array.from({length:10},(_,i)=>`<option value="${i+1}" ${i+1===qty?'selected':''}>${i+1}개</option>`).join('')+'</select></label>';
    const buyOK=open&&cash(s)>=q.buy&&stockRoom(s,id)>=qty,sellOK=open&&spare>=qty&&local.left>=q.sell;
    const receiptLine=ledger(s).receipt?'<p class="eco-receipt">'+ledger(s).receipt+'</p>':'';
    return next+box('약재 직거래',
      '<div class="eco-pickers">'+picks+'</div>'+
      `<div class="eco-stockline">${priceRow(s,id)} <span>보유 ${stocks(s)[id]||0} · 처방 몫 ${keep} · 판매 가능 <b>${spare}개</b></span></div>`+
      `<div class="eco-quotes"><div><small>내가 살 때</small><strong>${q.buy}냥</strong><span>물값 ${q.price*qty} + 수수료 ${q.buyFee}</span>${btn('사기 · '+q.buy+'냥 결제','buy',!buyOK,'major')}</div><div><small>내가 팔 때</small><strong>${q.sell}냥</strong><span>매입가 ${q.gross} − 수수료 ${q.sellFee}</span>${btn('팔기 · '+q.sell+'냥 수령','sell',!sellOK)}</div></div>`+
      (q.discount?note('이 물량에는 수요 감소 '+q.discount+'냥이 반영됩니다.'):'')+
      (open&&!sellOK&&spare>=qty&&local.left<q.sell?note('장꾼의 매입금이 부족합니다. 수량을 줄이거나 경매로 위탁하세요.'):'')+
      `<details class="eco-fold"><summary>단가와 수수료</summary>${note(causes.join(' · '))}${note(`오늘 ${id} 정상가 매입 ${leftAtFull}개 남음. 이후 3개는 시세의 80%, 그다음은 50%에 매입합니다. 매입 원가는 개당 최소 2냥입니다. 수수료 ${(fee(s)*100).toFixed(1)}%는 약재별로 누적합니다. 먼저 올림한 잔돈을 다음 동종 거래에서 공제하므로 여러 번 나눠도 총액은 같습니다.`)}${note('장꾼은 남은 매입금 안에서 사들입니다. 직접 팔거나 서기에게 맡겨도 실수령액만큼 같은 예산에서 차감합니다. 매입금과 약재별 수요는 다음 장날에 갱신됩니다.')}</details>`+receiptLine)+
      '<details class="eco-fold"><summary>주요 약재 시세</summary><div class="eco-book">'+IngredientView.preferred(s,id).map(x=>`<span>${x} <b>${price(s,x)}냥</b></span>`).join('')+'</div></details>';

  }
  function ticketPanel(s){
    const g=garden(s);
    return box('풍년패',note('밤 방어 보상으로 받는 무료 패입니다. 약재는 매매에서, 영웅은 모집의 지정 영입에서 직접 고를 수 있습니다.')+
      `<div class="eco-list">${[['일반','60%','약재 4개와 종자 1개'],['희귀','27%','개량 종자 2개와 총포 부품 1개'],['영웅','10%','영웅 영입 또는 출정 유물'],['전설','3%','전설 유물 별군의 교지']].map(x=>`<div class="eco-row"><span>${x[0]} · ${x[2]}</span><b>${x[1]}</b></div>`).join('')}</div><div class="eco-actions">${btn('풍년패 1장 사용','draw',!(s.tickets>0),'major')}</div>`+
      (s.econ.lastCard?note('최근 보상 · '+s.econ.lastCard):''),labelTag((s.tickets||0)+'장 보유'))+
      note(`보관 중인 개량 종자 ${g.seeds}개 · 총포 부품 ${g.parts}개`);
  }
  const caravanPrint=`<svg aria-hidden="true" viewBox="0 0 450 73" preserveAspectRatio="xMidYMid slice" style="display:block;width:100%;height:48px;border-radius:5px" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="eco-sky"><stop stop-color="#213f38"/><stop offset=".58" stop-color="#7b8973"/><stop offset="1" stop-color="#a49a77"/></linearGradient><linearGradient id="eco-water" x2="0" y2="1"><stop stop-color="#718271"/><stop offset="1" stop-color="#304d46"/></linearGradient></defs>
    <rect width="450" height="73" fill="url(#eco-sky)"/><circle cx="359" cy="20" r="12" fill="#c9b895" opacity=".83"/>
    <path d="M0 33 34 25 52 30 87 20 110 27 138 16 151 20 166 12 190 26 212 19 232 30 263 16 287 26 308 10 333 22 352 12 382 27 406 14 431 25 450 18V51H0" fill="#738574" opacity=".74"/>
    <path d="M0 38 29 30 50 32 81 23 95 28 119 23 149 36 173 21 187 26 212 17 235 31 253 28 278 35 298 27 320 35 341 26 368 35 396 21 418 32 443 24 450 30V53H0" fill="#536d60" opacity=".8"/>
    <path d="M0 46q56-5 99 1t63-1q69 5 146-2 70 2 142-2v31H0" fill="url(#eco-water)"/>
    <g fill="none" stroke="#a9af91" stroke-width=".65" opacity=".76"><path d="M142 54q17-2 29 0m4 0 18-.7m23 10 22-1m-94 4 30-1m170-6 37-2m9-7 26-.8m-85 17 43-2m-118-6 20-1m119-12 16-.6"/></g>
    <g stroke="#273f36" stroke-linejoin="round" fill="#2a4238"><path d="M261 49q19 5 65-2l-8 8q-29 6-49-1z"/><path d="M287 48 286 11m19 36-1-29" fill="none" stroke-width="1.2"/><path d="M284 13q-4 10-14 23 6 4 14 5zm3 1q10 13 13 24-5 4-13 6z" fill="#d4bd83"/><path d="M305 21q8 6 12 15l-12 4z" fill="#ba9e6d"/><path d="m281 22 3 1m-7 5 7 1m-10 5 10 1m4-10 4-1m-4 8 8-2m10 0 6-1" fill="none" stroke="#6a6853" stroke-width=".8"/><path d="m266 49-4-8m49 6 12-7m-3 1 5-1" fill="none"/><path d="M282 46h13l3 4h-20z" fill="#655d47"/></g>
    <g transform="translate(367 23) scale(.48)" fill="#3e5040" stroke="#384d40"><path d="M0 44q17 4 54-2l-7 8-41 1z"/><path d="M24 44V1"/><path d="M23 6Q15 16 9 32l14 4zm2 2q11 10 16 22l-16 9z" fill="#b8a47c"/></g>
    <path d="M0 50 18 42 39 46 53 39 72 42 97 36 127 46 151 46 170 52 136 53 126 58 70 62 48 69 0 73z" fill="#273f35" opacity=".87"/>
    <path d="M0 73V0h185q-7 28-9 73z" fill="#203b32" opacity=".78"/>
    <g fill="#f1e5c3" font-family="serif"><text x="15" y="32" font-size="18" font-weight="700">국제 보부상 장시</text><text x="16" y="51" font-size="10" fill="#c5c7a5">조선 약방 · 청 상단 · 대마도 객상</text></g>
    <rect x="420" y="9" width="19" height="22" rx="1" fill="#873f33"/><text x="429.5" y="25" text-anchor="middle" font-family="serif" font-size="13" fill="#d5bb8f">市</text>
  </svg>`;
  function market(s){
    const options=[['약재 거래','tabSpot',tradeView==='spot'],['보부상','tabCaravan',tradeView==='caravan'],['경매','tabAuction',tradeView==='auction'],['풍년패','tabCard',tradeView==='card']];
    return caravanPrint+marketReport(s)+tabs(options)+(tradeView==='card'?ticketPanel(s):tradeView==='caravan'?caravan(s):tradeView==='spot'?spot(s):auction(s));
  }
  function field(s){
    const g=garden(s),crop=g.crop,w=weights(s);
    const label=crop==='mixed'?'혼합 조달':crop+' 전문 조달';
    const group=crop==='mixed'?'봉인한 처방의 부족한 재료부터 확보합니다.':`이 재료가 수확판에 나올 때 가중치 ×${w[crop].toFixed(2)}`;
    const qty=crop==='mixed'?'여러 약재':crop;
    return box(label,`<div class="eco-row">${herbSelect(s,'crop',crop)}<span data-eco-farmtime>${Math.ceil((1-g.harvest)*duration(s))}초</span></div><div class="eco-bar"><i data-eco-farmbar style="width:${g.harvest*100}%"></i></div>`+
      note(group)+note('약초 재배와 교역·가공을 함께 표현하는 게임 공급선입니다.')+note(`조달이 끝나면 ${qty}를 약장에 넣습니다. 약초밭을 한 단계 증축하면 최대 2시간의 미접속 수확도 정산합니다.`),labelTag('자동 수확'))+
      box('품종·조달 개량',note('선택한 재료의 공급량과 수확판 출현 가중치를 높입니다. 장터에서 종자를 확정 구입할 수 있습니다.')+
        `<div class="eco-row"><span>개량 종자 <b>${g.seeds}개</b></span><span>${crop==='mixed'?'전문밭 선택':crop+' 공급 Lv.'+(g.varieties[crop]||0)}</span></div><div class="eco-actions">${btn('종자 1개 구매 · 8냥','seedBuy',cash(s)<8)}${btn('공급 개량 · 종자 1개','variety',crop==='mixed'||g.seeds<1,'major')}</div>`)+
      facilityBox(s,'farm')+facilityBox(s,'seed');
  }
  function facilityBox(s,id){
    const f=facilities.find(x=>x.id===id),lv=level(s,id),c=cost(s,id);
    return `<div class="eco-item"><span class="eco-mark art">${id==='wall'?NightStage.art.repair:RelicArt.svg({brew:'kettle',seed:'seeds',library:'dongui',training:'folio',arsenal:'firearms',exchange:'market'}[id]||id)}</span><div><b>${f.name} <em>Lv.${lv}</em></b><small>${f.desc}</small></div>${btn(nfmt(c)+'냥 증축','up:'+id,cash(s)<c,'major')}</div>`;
  }
  function store(s){
    const seen=Object.values(garden(s).seen).filter(Boolean).length;
    const id=chosenHerb||IngredientStock.field[0];
    return box('전투 약장',note('퍼즐 채집, 전문 조달, 장터 거래가 같은 재고에 입고됩니다.')+
      IngredientView.picker(s,'herb',id)+IngredientView.record(s,id)+
      '<details class="eco-fold"><summary>보유 재고</summary><div class="eco-book">'+
      Object.entries(stocks(s)).filter(([key,n])=>IngredientStock.known(key)&&n>0).map(([key,n])=>'<span>'+key+' <b>'+n+'</b></span>').join('')+
      '</div></details>',labelTag('품목당 '+cabinet(s)+'개'))+
      box('재료 도감',note(`발견 ${seen} / ${ids.length}개 이름 · 조달 ${garden(s).harvestCount}회`))+facilityBox(s,'cabinet');
  }
  let researchView='facility',selectedStudy=null;
  function studyPanel(s){
    const g=garden(s);
    const name=selectedStudy||s.day?.formula?.base||'당귀수산',lv=g.study[name]||0,amount=14+8*lv+lv*lv;
    return box('처방 연구',note('전투용 처방의 복용 지속시간을 높입니다. 연구 기록은 다음 출정에 이어집니다.')+
      `<div class="eco-row"><button aria-label="연구할 처방 선택" onclick="RxLibrary.open('study')">${name} · 검색</button><b>Lv.${lv}</b></div>`+
      note(`복용 지속시간 +${Math.round(studyBonus(name)*100)}%`)+btn(nfmt(amount)+'냥 연구','study',!name||cash(s)<amount,'major'))+
      box('총포 숙련',note('군기방이 포수의 총포를 개량합니다. 부품은 풍년패나 아래 확정 거래로 확보합니다.')+
        `<div class="eco-stats"><span>부품 <b>${g.parts}개</b></span><span>숙련 <b>Lv.${g.installed}</b></span><span>사격 피해 <b>+${Math.round(gunBonus()*100)}%</b></span></div><div class="eco-actions">${btn('부품 구매 · 9냥','partBuy',cash(s)<9)}${btn('부품 1개 장착','part',g.parts<1,'major')}</div>`)+facilityBox(s,'arsenal');
  }
  function research(s){
    const st=stage(s),levels=totalLevels(s);
    return tabs([['의서 구하기','booksTab',researchView==='books'],['시설 증축','facTab',researchView==='facility'],['처방·총포 연구','studyTab',researchView==='study']])+
      (researchView==='books'&&typeof Rx!=='undefined'&&Rx.bookPanel?Rx.bookPanel('research'):researchView==='study'?studyPanel(s):
        box(tiers[st],note(st<4?`총 시설 단계 ${levels} · ${(st+1)*5}단계에 ${tiers[st+1]} 승급`:`총 시설 단계 ${levels} · 시설은 계속 성장합니다.`)+
          `<div class="eco-list">${facilities.map(f=>facilityBox(s,f.id)).join('')}</div>`,labelTag('영구 성장')));
  }
  function autoPanel(s){
    const options=[['manual','수동','퍼즐, 처방 선택과 복용 대상 직접 지정'],['semi','반자동','퍼즐 직접 조작 · 대응 처방 자동 전탕 및 복용'],['auto','완전 자동','퍼즐, 처방, 복용, 밤 방어 진행 자동']];
    return box('약방 운용',options.map(([id,name,desc])=>`<div class="eco-item"><div><b>${name}</b><small>${desc}</small></div>${btn(s.mode===id?'운용 중':modeAllowed(id)?'선택':(id==='semi'?'시설 합계 2':'시설 합계 5')+' 필요','mode:'+id,!modeAllowed(id)||s.mode===id,s.mode===id?'major':'')}</div>`).join(''))+
      (!debugShown(s)?'':box('시험본 디버그',note('시험을 위해 세 가지 운용 방식을 즉시 해금합니다.')+
        btn(s.meta.automationDebug?'전체 모드 해금됨':'테스트용 전체 모드 해금','autoDebug',!!s.meta.automationDebug)));
  }
  // The unlock-everything switch is for testers only: shipped players see it only with ?debug in the address.
  function debugShown(s){try{return !!s.meta.automationDebug||/[?&]debug\b/.test(globalThis.location?.search||'');}catch{return false;}}
  const studyBonus=name=>.08*Math.sqrt(garden(S)?.study?.[name]||0)+.12*Math.sqrt(garden(S)?.timeTech||0);
  const gunBonus=()=>.055*Math.sqrt(level(S,'arsenal'))+.025*Math.sqrt(garden(S)?.installed||0);
  function panel(key){
    if(!S.econ)init();
    const sections={farm:field,store,research,market,auto:autoPanel};
    if(!sections[key])return '';
    return css+`<div class="eco-panel">${sections[key](S)}</div>`;
  }
  function act(command){
    const [key,param]=command.split(':'),s=S,g=garden(s),l=ledger(s),id=chosenHerb||l.focus||ids[0];
    if(['buy','sell','fillKit','auctionNPC','auctionMine','bid','broker','surplus','good','import','useGood','routes'].includes(key)){
      if(!marketOpen(s)){tell('수확을 마치고 저녁 채비를 시작하면 장이 열립니다.');return false}
      enterCamp();
    }
    switch(key){
      case 'booksTab':researchView='books';break;
      case 'qty':{const n=Number(param);if(Number.isInteger(n)&&n>=1&&n<=10)tradeQty=n;break;}
      case 'fillKit':fillKit(s);break;
      case 'tabCaravan':tradeView='caravan';break;
      case 'broker':hireBroker(s);break;
      case 'surplus':surplus(s);break;
      case 'good':buyGood(s,param);break;
      case 'useGood':useGood(s,param);break;
      case 'import':importGood(s,param);break;
      case 'routes':{const amount=12+6*(g.routes||0);if(cash(s)>=amount){changeCash(s,-amount);g.routes=(g.routes||0)+1;tell('연락망 확장 · 다음 장날부터 적용')}break}

      case 'tabAuction':tradeView='auction';break;
      case 'tabSpot':tradeView='spot';break;
      case 'tabCard':tradeView='card';break;
      case 'facTab':researchView='facility';break;
      case 'studyTab':researchView='study';break;
      case 'herb':if(ids.includes(param))chosenHerb=param;break;
      case 'crop':if(param==='mixed'||ids.includes(param)){if(param!==g.crop)g.harvest=0;g.crop=param}break;
      case 'seedBuy':if(cash(s)>=8){changeCash(s,-8);++g.seeds}break;
      case 'variety':if(g.crop!=='mixed'&&g.seeds>0){--g.seeds;g.varieties[g.crop]=(g.varieties[g.crop]||0)+1;tell(g.crop+' 품종 개량 완료')}break;
      case 'up':unlockFacility(param);break;
      case 'auctionNPC':openLot(s,false);break;
      case 'auctionMine':openLot(s,true);break;
      case 'bid':if(l.active&&!placeBid(s,l.active,'player'))tell('현재 조건으로는 입찰할 수 없습니다.');break;
      case 'buy':spotTrade(s,id,'buy');break;
      case 'sell':spotTrade(s,id,'sell');break;
      case 'draw':drawTicket(s);break;
      case 'studySel':if(typeof Rx!=='undefined'&&Rx.data[param]&&!Rx.data[param].referenceOnly)selectedStudy=param;break;
      case 'study':{
        const name=selectedStudy||s.day?.formula?.base||'당귀수산';
        if(!name||!Rx.data[name]||Rx.data[name].referenceOnly)break;
        const lv=g.study[name]||0,amount=14+8*lv+lv*lv;
        if(cash(s)>=amount){changeCash(s,-amount);g.study[name]=lv+1;tell(name+' 연구를 마쳤습니다.')}break;
      }
      case 'partBuy':if(cash(s)>=9){changeCash(s,-9);++g.parts}break;
      case 'part':if(g.parts>0){--g.parts;++g.installed;tell('군기방에서 총포를 개량했습니다.')}break;
      case 'autoDebug':s.meta.automationDebug=true;tell('모든 자동화 모드를 해금했습니다.');break;
      case 'mode':if(['manual','semi','auto'].includes(param)&&modeAllowed(param))s.mode=param;break;
      default:return;
    }
    repaint();
    if(typeof saveGame==='function'&&!['qty','herb','tabCaravan','tabAuction','tabSpot','tabCard','booksTab','facTab','studyTab','studySel'].includes(key))saveGame();
  }
  function cheapestFacility(){return facilities.map(f=>({id:f.id,name:f.name,cost:cost(S,f.id)})).sort((a,b)=>a.cost-b.cost)[0]||null;}
  return {cheapestFacility,facilities,traders,herbs:ids,init,step,onWave,onWeather,enterCamp,live,act,panel,modeAllowed,autoSupplies,
    tradeSummary:()=>{const t=ledger(S)?.travel;if(!t||t.day!==S.wave)return '장시 개장 전';const names=Object.keys(visitorDefs).filter(id=>t.arrivals[id]).map(id=>visitorDefs[id].name);return ['고을 장꾼',...names].join(' · ')},
    visitorChances:()=>chances(S),warSupply:()=>ledger(S)?.travel?.equipped?.day===S.wave?ledger(S).travel.equipped.id:null,
    inspectHerb:id=>{if(IngredientStock.known(id)){chosenHerb=id;openPanel('store');}},
    pickHerb:id=>{if(IngredientStock.known(id)){chosenHerb=id;tradeView='spot';openPanel('market');}},
    add:(id,n)=>add(S,id,n),
    // A herb bought outside the market sheet (night dosing). The caller has priced it; fees and flow follow the market.
    purchase:(id,n,total)=>{n=Math.floor(n);if(!(n>0)||!IngredientStock.known(id)||stockRoom(S,id)<n||cash(S)<total)return false;payFee(S,id,'buy',price(S,id)*n);add(S,id,n);moveFlow(S,id,n);changeCash(S,-total);return true;},room:id=>stockRoom(S,id),capacity:()=>cabinet(S),weights:()=>weights(S),
    level:id=>level(S,id),stage:()=>tiers[stage(S)],slots:()=>slots(S),studyBonus,gunBonus,
    quote:(id,n=1)=>quoteQty(S,id,clamp(Math.floor(Number(n)||1),1,10)),
    bookOutlet:()=>{const t=ledger(S).travel,arrived=t.day===S.wave;return {open:marketOpen(S),west:arrived&&!!t.arrivals.west,future:arrived&&!!t.arrivals.future,exchange:level(S,'exchange'),broker:brokerActive(S)};},

    forecast:()=>({weather:climate()?.label||'평온',demand:ledger(S).focus,day:ledger(S).day}),
    discover:id=>{if(ids.includes(id))garden(S).seen[id]=true}
  };
})();

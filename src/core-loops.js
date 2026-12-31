/* The two loops the game is built on: the herb field by day and the gate by night.
   Purse  : coins earned and spent today (field matches, kills, quizzes / herbs, repairs, cannon).
   Dosing : every soldier on the line takes the sealed formula at nightfall, brewed from the cabinet.
            A dosed soldier fights harder; one left without a dose is badly weakened.
            Special herbs (특수약재) never grow in the field and are bought with coins. */
const Purse=(()=>{
  const QUIZ_PAY=3,QUIZ_CAP=7;
  function book(){
    const d=S.day;if(!d)return {in:{},out:{},carry:0,quiz:0,quizSeen:[],repairs:0};
    if(!d.purse)d.purse={in:{},out:{},carry:0,quiz:0,quizSeen:[],repairs:0};
    return d.purse;
  }
  function earn(src,n){n=Math.floor(n);if(!(n>0))return 0;S.gold+=n;const p=book();p.in[src]=(p.in[src]||0)+n;return n;}
  function pay(src,n){n=Math.ceil(n);if(!(n>0))return true;if(S.gold<n)return false;S.gold-=n;const p=book();p.out[src]=(p.out[src]||0)+n;return true;}
  function note(src,n){if(n>0){const p=book();p.out[src]=(p.out[src]||0)+n;}}
  const sum=o=>Object.values(o||{}).reduce((a,b)=>a+b,0);
  // Each cleared tile pays a fraction of a coin; cascades, powers and merged powers pay more. Hand play pays double,
  // and so does the last light before dusk. When the sun is down every power that goes off pays far more: that part of the day is the same for quick and slow hands.
  // Together a harvest brings what it did before the day was cut by three tenths (docs/harvest-feast-2026-12-31.md).
  const FIELD={tile:.007,power:.01,merge:.3,last:1.3,encore:.8};
  function field(stage,automatic,last=false){
    if(S.day?.stage!=='harvest')return 0;
    const p=book();
    const raw=stage.removed.length*FIELD.tile*(1+.5*(stage.depth-1))+(last?stage.wave?FIELD.encore:FIELD.last:FIELD.power)*stage.triggered.length+(stage.merged?FIELD.merge:0);
    const v=raw*(automatic?.5:1)*Joy.coins()+(p.carry||0),n=Math.floor(v);
    p.carry=v-n;return earn('field',n);
  }
  function quiz(id,right){
    if(!S?.day||!right)return 0;
    const p=book();
    if(p.quiz>=QUIZ_CAP||p.quizSeen.includes(id))return 0;
    p.quizSeen.push(id);p.quiz++;
    const n=earn('quiz',QUIZ_PAY);
    if(typeof toast==='function')toast('정답 · 엽전 +'+n+'냥 (오늘 '+p.quiz+'/'+QUIZ_CAP+'문제)');
    if(typeof hud==='function')hud();
    return n;
  }
  function quizLeft(){return S?.day?Math.max(0,QUIZ_CAP-book().quiz):0;}
  const night=()=>S.phase==='combat';
  function repairCost(){return 7+Math.floor(S.wave/3)+3*(book().repairs||0)+(night()?7:0);}
  function repairAmount(){return Math.max(1,Math.round(S.maxWall*.15));}
  function canRepair(){return S.wall<S.maxWall&&(night()||(S.phase==='prep'&&S.day?.stage==='camp'));}
  function repair(){
    if(!canRepair()||(typeof paused==='function'&&paused()))return false;
    const c=repairCost();
    if(!pay('repair',c)){toast('수리비 '+c+'냥이 모자랍니다.');return false;}
    book().repairs++;const before=S.wall;S.wall=Math.min(S.maxWall,S.wall+repairAmount());
    if(typeof sfx==='function')sfx('relic');
    if(typeof fieldMessage==='function')fieldMessage('성벽 수리 +'+Math.round(S.wall-before)+' · '+c+'냥');
    refresh();saveGame();return true;
  }
  function cannonCost(){return 13+Math.floor(S.wave/3)+7*(S.battle?.paidGuns||0);}
  function cannon(){
    if(!night()||(typeof paused==='function'&&paused()))return false;
    const c=cannonCost();
    if(!pay('cannon',c)){toast('화포 지원비 '+c+'냥이 모자랍니다.');return false;}
    S.battle.paidGuns=(S.battle.paidGuns||0)+1;Battle.support('gun',2);
    if(typeof fieldMessage==='function')fieldMessage('화포 지원 · '+c+'냥');
    hud();return true;
  }
  function ledgerLine(){
    const p=book(),i=sum(p.in),o=sum(p.out);
    const parts=[['field','밭'],['kill','퇴치'],['night','방어'],['sale','장터'],['quiz','배움'],['plan','방책']].filter(([k])=>p.in[k]).map(([k,l])=>l+' '+p.in[k]);
    return '<div class="cl-ledger"><b>오늘 엽전</b><span class="cl-plus">+'+i+'</span><span class="cl-minus">−'+o+'</span><small>'+(parts.join(' · ')||'아직 수입 없음')+(p.out.fee?' · 맡긴 수수료 −'+p.out.fee:'')+'</small></div>';
  }
  function nightPanel(){
    return '<div class="cl-night"><div class="cl-charms"><b>등불</b><span id="clCharms"></span><small>전장의 주술귀를 눌러 등불을 비춥니다</small></div>'+
      '<div class="cl-buy cl-buy4"><button type="button" id="clCannon" onclick="Purse.cannon()"></button>'+(typeof Muster!=='undefined'?Muster.nightButtons():'')+'<button type="button" id="clRepair" onclick="Purse.repair()"></button><button type="button" id="clJar" onclick="Jars.press()"></button></div></div>';
  }
  function live(){
    const dock=document.getElementById('clNightDock');
    if(dock){
      const show=night();
      if(dock.hidden===show)dock.hidden=!show;
      if(show&&!document.getElementById('clCannon'))dock.innerHTML=nightPanel();
    }
    if(night()&&document.getElementById('clCannon')){
      const charms=Battle.charms();
      setHTML('clCharms','<i class="on"></i>'.repeat(charms.n)+'<i></i>'.repeat(Math.max(0,charms.max-charms.n)));
      const c=cannonCost(),r=repairCost();
      const cb=document.getElementById('clCannon'),rb=document.getElementById('clRepair');
      cb.textContent='화포 지원 '+c+'냥';cb.disabled=!night()||S.gold<c;
      rb.textContent=S.wall>=S.maxWall?'성벽 온전':'긴급 수리 +'+repairAmount()+' · '+r+'냥';rb.disabled=!canRepair()||S.gold<r;
      if(typeof Muster!=='undefined')Muster.live();
      Jars.live();
    }
  }
  return {FIELD,earn,pay,note,field,quiz,quizLeft,repair,repairCost,repairAmount,canRepair,cannon,cannonCost,ledgerLine,nightPanel,live,book};
})();

const Dosing=(()=>{
  // Night-long effect of the dose on top of the formula's own effect.
  // How hard hunger bites belongs to the difficulty: Battle.curves[…].hunger.
  const FED={damage:1.25,incoming:.85},hunger=()=>Battle.curve().hunger;
  const NIGHT=900;
  const squad=()=>S.units.filter(u=>u.slot>=0&&u.slot<9&&u.hp>0);
  const formula=()=>S.day?.formula?.base||Rx.current();
  const spoiled=()=>S.phase==='combat'&&(S.battle?.spoilUntil||0)>(S.battle?.elapsed||0);
  function state(u){
    if(!u||u.slot<0||u.slot>8)return '';
    const b=u.rxBuff;
    // A breath that rots the medicine leaves everyone fighting as if unfed for a while.
    if(b?.left>0)return spoiled()?'hungry':b.batch&&b.batch.score<40?'backlash':'fed';
    return 'hungry';
  }
  function factor(u){
    if(S.phase!=='combat')return null;
    const s=state(u),more=s==='fed'?Plans.mod('dose'):0;return more?{damage:FED.damage+more,incoming:FED.incoming}:s==='fed'?FED:s==='hungry'?hunger():null;
  }
  /* 약기: 약첩이 모자란 밤은 굶은 병사만이 아니라 진영 전체가 무뎌진다. 모자란 몫(0~1)만큼 공격이 느려지고, 성문이 더 깊이
     상하고, 주술귀가 기세를 올려 빨라진다. 절반이 비면 우리 쪽 기세도 오르지 않는다. 난이도마다 hunger.line이 그 세기다. */
  const DRAG={rate:.3,gate:.9,foes:.2,spent:.5},NONE={rate:1,gate:1,foes:1,spent:false};
  function lack(){
    if(S.phase==='combat'){const d=S.battle?.doses;return d?d.hungry/Math.max(1,d.fed+d.hungry):0;}
    if(S.phase!=='prep'||!S.day)return 0;
    const p=plan();return p.want?Math.max(0,p.want-p.have)/Math.max(1,squad().length):0;
  }
  function drag(k=S.phase==='combat'?lack():0){
    if(!k)return NONE;const line=k*(hunger().line??1);
    return {rate:1-DRAG.rate*line,gate:1+DRAG.gate*line,foes:1+DRAG.foes*line,spent:k>=DRAG.spent};
  }
  // The same in words, for the camp and the night.
  function toll(k){const d=drag(k),pct=v=>Math.round(Math.abs(v-1)*100);return '온 진영 공격 속도 −'+pct(d.rate)+'% · 성문 피해 +'+pct(d.gate)+'%'+(d.spent?' · 기세 없음':'');}
  // Special herbs: from a set day the sealed formula needs herbs the field cannot grow.
  // The first two days are for learning: the town covers any shortfall. From the third a short harvest is felt that very night.
  const EARLY=2;
  const START={story:13,standard:8,hard:8},STEP={story:5,standard:3,hard:2};
  const early=(w=S.wave)=>w<=EARLY;
  function specialCount(w=S.wave){
    const a=START[S.difficulty]??8,b=STEP[S.difficulty]??3;
    return w<a?0:1+Math.floor((w-a)/b);
  }
  function specials(name=formula(),w=S.wave){
    const ids=Object.keys(Rx.materialCost(name)||{});
    const k=Math.min(specialCount(w),Math.floor(ids.length*.6));
    if(!k)return [];
    return ids.map(id=>[IngredientStock.hash(S.seed+'|special|'+w+'|'+id),id]).sort((a,b)=>a[0]-b[0]).slice(0,k).map(x=>x[1]);
  }
  function isSpecial(id){return specials().includes(id);}
  function need(){return Math.max(1,squad().length);}
  // The harvest board grows every ordinary herb for the whole line and never a special herb.
  function fieldCost(cost){
    const banned=typeof S!=='undefined'&&S?.day?specials():[],n=typeof S!=='undefined'&&S?.units?need():1;
    const out={};for(const [id,k] of Object.entries(cost))if(!banned.includes(id))out[id]=k*n;
    return {cost:out,banned};
  }
  function ready(name=formula()){
    const cost=Rx.materialCost(name);if(!cost||!Object.keys(cost).length)return S.rx.stock[name]||0;
    const brewable=Math.min(...Object.entries(cost).map(([id,k])=>Math.floor((S.inventory[id]||0)/k)));
    return (S.rx.stock[name]||0)+Math.max(0,brewable);
  }
  // How many doses the field has seen to: tonight's special herbs come from the market and are left out.
  function grown(name=formula()){
    const cost=Rx.materialCost(name)||{},away=specials(name),list=Object.entries(cost).filter(([id])=>!away.includes(id));
    return (S.rx.stock[name]||0)+(list.length?Math.max(0,Math.min(...list.map(([id,k])=>Math.floor((S.inventory[id]||0)/k)))):0);
  }
  function shortfall(doses,name=formula()){
    const cost=Rx.materialCost(name),out=[];
    for(const [id,k] of Object.entries(cost)){const miss=k*doses-(S.inventory[id]||0);if(miss>0)out.push({id,n:miss,special:isSpecial(id)});}
    return out;
  }
  // The market's own price; whoever is asked to do the buying adds a fee on the whole bill (src/agency.js).
  function priceOf(id,n){return Economy.price(id,n);}
  function bill(list){return list.reduce((a,r)=>a+priceOf(r.id,r.n),0);}
  // The merchant has whole doses of what the field grows for one soldier in three and no more: the rest has to come from the
  // day's harvest or the cabinet. Special herbs are his own trade and never run out.
  const share=()=>Math.ceil(need()/3);
  // What he has already handed over today is counted by itself, so brewing or giving out a dose does not fill his cart again.
  const left=()=>Math.max(0,share()-(S.day?.dealt||0));
  function plan(){
    const name=formula(),want=Math.max(0,squad().length-countFed()),stock=S.rx.stock[name]||0;
    const brew=Math.max(0,want-stock),own=Math.max(0,grown(name)-stock),reach=early()?brew:Math.min(brew,own+left()),list=reach?shortfall(reach,name):[];
    return {name,want,brew,reach,short:brew-reach,have:early()?want:Math.min(want,ready(name)),list,cost:early()?0:bill(list),specials:specials(name),aid:early()&&list.length>0};
  }
  const countFed=()=>squad().filter(u=>state(u)==='fed').length;
  // What the whole doses within these coins come to, so a fee can be named before anyone sets out.
  function within(coins,agent=false){
    const p=plan();let sum=0;if(p.aid)return 0;
    for(let d=1;d<=p.reach;d++){const c=bill(shortfall(d));if(c+(agent?Agency.cut(c):0)>coins)break;sum=c;}
    return sum;
  }
  // Buy what the whole line still lacks, one full dose at a time, until the coins run out.
  function buy(limit=Infinity,agent=false){
    if(!(S.phase==='prep'&&S.day?.stage==='camp')||early())return 0;
    const name=formula(),all=n=>n+(agent?Agency.cut(n):0);let bought=0,spent=0;limit=Math.min(limit,S.gold);
    const want=plan().reach,own=Math.max(0,grown(name)-(S.rx.stock[name]||0));
    for(let d=1;d<=want;d++){
      const list=shortfall(d,name);if(!list.length)continue;
      const cost=bill(list);
      if(all(spent+cost)>limit)break;
      let ok=true;for(const r of list){const c=priceOf(r.id,r.n);if(!Economy.purchase(r.id,r.n,c)){ok=false;break;}Purse.note('herbs',c);spent+=c;}
      if(!ok)break;bought=d;if(d>own)S.day.dealt=(S.day.dealt||0)+1;
    }
    if(agent)Agency.charge(Agency.cut(spent));
    if(bought)Campaign.onTrade();
    if(typeof toast==='function'&&want)toast(bought?'약재상 매입 · '+spent+'냥 · 약첩 '+Math.min(want,ready(name))+'명분':'엽전이 모자라 약재를 사지 못했습니다.');
    refresh();if(typeof saveGame==='function')saveGame();
    return bought;
  }
  // Nightfall: every soldier on the line gets a dose from stock, brewed from the cabinet when needed.
  function nightfall(){
    const name=formula();let fed=0,hungry=0,bad=0,aid=0;
    if(early()){
      const want=Math.max(0,squad().filter(u=>state(u)==='hungry').length-(S.rx.stock[name]||0));
      for(const r of shortfall(want,name))aid+=Economy.add(r.id,r.n);
    }
    const order=squad().sort((a,b)=>b.star-a.star||Roster.stats(b).atk-Roster.stats(a).atk);
    for(const u of order){
      if(state(u)==='hungry'){
        if(!(S.rx.stock[name]>0))Rx.instant(name);
        if(S.rx.stock[name]>0)Rx.give(name,u,false);
      }
      if(u.rxBuff?.left>0){u.rxBuff.left=u.rxBuff.total=NIGHT;fed++;if(state(u)==='backlash')bad++;}else hungry++;
    }
    S.battle.doses={fed,hungry};if(bad)S.battle.doses.backlash=bad;
    if(typeof fieldMessage==='function')fieldMessage((hungry?'약첩 '+hungry+'명분 모자람 · '+toll(hungry/(fed+hungry)):'전원 복용 · '+name+'의 약기가 진영에 가득 찼습니다.')+(bad?' · 역류 '+bad+'명':'')+(aid?' · 고을 약재 지원 '+aid+'개':''));
    return {fed,hungry};
  }
  // A night dose lasts the night only.
  function dawn(){for(const u of S.units){if(u.rxBuff?.left>NIGHT/2||u.rxBuff?.total===NIGHT){u.rxBuff=null;u.rxShield=0;}}}
  function herbChip(r){return '<span class="'+(r.special?'cl-special':'')+'">'+r.id+' '+r.n+(r.special?' · 특수':'')+'</span>';}
  function campPanel(){
    const p=plan(),n=squad().length,fed=countFed(),able=Math.min(n,fed+p.have),hungry=n-able;
    const head='<div class="cl-dose'+(hungry?' short':'')+'"><div class="cl-dosehead"><b>오늘 밤 약첩</b><strong>'+able+' / '+n+'명</strong></div>'+
      '<p>'+(hungry?toll(hungry/n)+'. 미복용 '+hungry+'명은 공격 −'+Math.round(100-100*hunger().damage)+'% · 받는 피해 +'+Math.round(100*hunger().incoming-100)+'%':'전원 복용 · 공격 +25% · 받는 피해 −15%')+'. 밤이 오면 자동으로 달여 먹입니다.</p>'+(p.short?'<p class="cl-aid">약재상이 대 주는 몫은 '+share()+'명분까지입니다. 나머지는 밭에서 거두거나 장터에서 낱개로 사야 합니다.</p>':'');
    const list=p.list.length?'<div class="cl-chips">'+p.list.map(herbChip).join('')+'</div>':'';
    const market=typeof Unlocks==='undefined'||Unlocks.open('market');
    const buy=p.aid?'<p class="cl-aid">첫 이틀은 모자란 약재를 고을에서 무상으로 보태 줍니다. 셋째 날부터는 거두고 산 만큼만 달입니다.</p>':p.list.length&&!market?'<p class="cl-aid">약재 거래는 셋째 날에 열립니다.</p>':p.list.length?'<button type="button" class="cl-buyHerbs" '+(S.gold<Math.min(...p.list.map(r=>priceOf(r.id,r.n)))?'disabled':'')+' onclick="Dosing.buy()">부족 약재 사기 · '+p.cost+'냥</button>':'';
    const repair=S.wall<S.maxWall?'<button type="button" class="cl-repair" '+(S.gold<Purse.repairCost()?'disabled':'')+' onclick="Purse.repair()">성벽 수리 +'+Purse.repairAmount()+' · '+Purse.repairCost()+'냥 <small>'+Math.ceil(S.wall)+'/'+S.maxWall+'</small></button>':'';
    return head+list+'<div class="cl-campBuy">'+buy+repair+'</div>'+Jars.campLine()+Purse.ledgerLine()+'</div>';
  }
  function fieldLine(){
    const name=formula(),n=need(),have=Math.min(n,grown(name)),sp=specials(name),coins=Purse.book().in.field||0;
    return '<span class="cl-coins">밭 엽전 <b>+'+coins+'</b></span><span class="cl-doses'+(have<n?' short':'')+'">약첩 <b>'+have+'/'+n+'</b>명분</span>'+Jars.fieldLine()+
      (sp.length?'<span class="cl-specialNote">특수약재 '+sp.join('·')+' · 밭에서 안 남</span>':'');
  }
  function hud(){
    const st=S.day?.stage;
    if(st==='harvest'&&document.getElementById('clField'))setHTML('clField',fieldLine());
    if(st==='camp'&&document.getElementById('clDose'))setHTML('clDose',campPanel());
  }
  return {toll,spoiled,grown,lack,drag,state,factor,specials,specialCount,isSpecial,fieldCost,ready,plan,within,priceOf,buy,nightfall,dawn,hud,campPanel,FED,hunger};
})();

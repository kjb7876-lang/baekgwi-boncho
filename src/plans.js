/* 오늘의 방책: 새벽마다 엎어진 방(方) 카드 석 장 가운데 한 장을 고른다.
   고른 카드는 그날의 날씨·수확·야영·방어를 바꾸고, 갈래의 인장이 되어 판이 끝날 때까지 쌓인다. 인장이 셋·일곱·열넷이면 그 갈래의 힘이 내내 이어진다.
   심는 카드는 사흘 뒤에 돌아오고, 금빛 카드는 판 끝까지 남으며, 두 갈래가 셋씩 모이면 둘을 합친 카드가 섞인다. 힘은 모두 지어낸 전투 효과이다.
   값은 S.plans(판 전체)와 S.day.plan(오늘)에 있고, 다른 파일은 Plans.mod(이름)으로 읽기만 한다. */
const Plans=(()=>{
  const FAM={field:['약초밭','耕'],brew:['제생원','濟'],gun:['군기시','陣'],camp:['군영','營']},ORDER=Object.keys(FAM);
  const STAGE={w:'날씨',h:'수확',c:'야영',n:'방어'};
  // What a card can change: the part of the day that shows it, and its words. # is a signed number, % a signed share.
  const KEY={gentle:['w','나쁜 날씨 없음'],sun:['h','해 #초'],power:['h','빛나는 약재 #개'],specialRadius:['h','꽃폭죽 #칸 넓게'],joy:['h','신명 가득 찬 시작'],
    luck:['c','깃발 운 #'],draw:['c','모병 #번'],flag:['c','깃발 확률 %'],kin:['c','합칠 두 병종 몫 #배'],spare:['c','한 칸 다시 거저 #번'],gold:['c','엽전 #냥'],jar:['n','탕약 단지 #개'],dose:['n','약 먹은 병사 공격 %'],charm:['n','등불 #번'],
    barrage:['n','포격 #번'],volley:['n','전군 강화 #초'],gunPower:['n','포수 공격 %'],attackSpeed:['n','공격 속도 %'],range:['n','사거리 %'],eliteDamage:['n','정예·보스 피해 %'],
    areaDamage:['n','폭발 피해 %'],hp:['n','병사 체력 %'],gate:['n','성문 방비 %'],foe:['n','주술귀 체력 %'],smoke:['n','첫 습격 쑥 연기 #초'],
    lampLink:['n','켠 등롱마다 등불 #번'],rowLink:['n','밭 빙고 7줄마다 성문 방비 %'],joyLink:['n','신명 한 번마다 포격 #번'],smokeLink:['n','켠 등롱마다 쑥 연기 #초'],
    breakLink:['h','간밤에 끊은 술법마다 빛나는 약재 #개'],cleanLink:['h','성문이 멀쩡한 밤 뒤 해 #초']};
  /* 낮과 밤을 잇는 카드: 낮에 거둔 만큼 밤이 세지고, 밤에 막은 만큼 이튿날 밭이 산다. 무엇을 세어, 어느 힘에, 얼마까지 더하는지. */
  const field=()=>S.day?.harvest||{},eve=()=>S.lastNight?.number===S.wave-1?S.lastNight:null;
  const LINK={lampLink:['charm',()=>field().feast||0,7],rowLink:['gate',()=>Math.floor((field().bingo||0)/7),.37],joyLink:['barrage',()=>field().joys||0,4],smokeLink:['smoke',()=>field().feast||0,17],
    breakLink:['power',()=>eve()?.breaks||0,7],cleanLink:['sun',()=>eve()&&!eve().damage?1:0,7]};
  // Seals of one family open these for the rest of the run.
  const STEPS=[3,7,14],LEVELS={
    field:[{sun:3,hp:.07},{power:3,hp:.07},{sun:3,power:3,hp:.07}],
    brew:[{jar:1},{jar:1,dose:.07},{dose:.17,charm:3}],
    gun:[{gunPower:.07},{barrage:1},{attackSpeed:.07,areaDamage:.17}],
    camp:[{hp:.07},{luck:1},{volley:7,gate:.17}]};
  const WAIT=3,FEE=7,FOE=.24;
  // id, family (two for a joined card), picture, name, today's effect, kind, what comes back three days later.
  const DECK=Object.fromEntries([
    ['sunup','field','S:clear','이른 해돋이',{sun:13}],
    ['dew','field','R:farm','이슬 맺힌 밭',{power:7}],
    ['bloom','field','R:shrapnel','큰 꽃폭죽',{specialRadius:1,power:3}],
    ['pungmul','field','N:drum','새벽 풍물',{joy:1}],
    ['sow','field','R:seeds','씨 뿌리기',{sun:-3},'seed',{sun:13,power:7}],
    ['deep','field','R:hoe','깊은 산 약초밭',{sun:13,power:3,foe:FOE},'risk'],
    ['hill','field','S:bumper','볕 드는 언덕',{sun:3,gold:3},'gold'],
    ['heir','field','R:bunch','대물림 씨앗',{power:3,gold:3},'gold'],
    ['pot','brew','R:kettle','넉넉한 약솥',{jar:3}],
    ['thick','brew','J','진하게 달인 탕약',{dose:.27}],
    ['dawnpray','brew','R:pendant','고요한 새벽',{gentle:1,luck:1}],
    ['vigil','brew','R:elite','꺼지지 않는 등불',{charm:4}],
    ['alms','brew','R:stock','구휼',{draw:-1},'seed',{draw:2,gold:17}],
    ['visit','brew','R:manifold','역병 마을 왕진',{jar:3,dose:.17,foe:FOE},'risk'],
    ['spring','brew','R:cabinet','마르지 않는 약솥',{jar:1},'gold'],
    ['hands','brew','R:dongui','손에 익은 탕약',{dose:.13},'gold'],
    ['salvo','gun','N:cannon','첫 포성',{barrage:3}],
    ['oil','gun','R:gloves','기름 먹인 화승',{attackSpeed:.17}],
    ['eye','gun','R:scope','멀리 보는 눈',{range:.17,eliteDamage:.37}],
    ['blast','gun','R:powder','넘치는 화약',{areaDamage:.37,barrage:1}],
    ['cast','gun','N:repair','큰 화포 주조',{attackSpeed:-.07},'seed',{barrage:3,gunPower:.17}],
    ['ambush','gun','R:twins','밤 기습',{barrage:3,attackSpeed:.17,foe:FOE},'risk'],
    ['line','gun','R:firearms','대를 이은 사격술',{gunPower:.07},'gold'],
    ['salute','gun','N:cannon','새벽 예포',{barrage:1},'gold'],
    ['notice','camp','N:rush','장정 모으는 방문',{draw:1,luck:1}],
    ['quilt','camp','R:lacquer','솜 누빈 갑옷',{hp:.37}],
    ['bolt','camp','N:ward','성문 빗장',{gate:.37}],
    ['horn','camp','R:folio','돌격 나팔',{volley:17}],
    ['drill','camp','R:warsash','사흘 조련',{luck:-1},'seed',{volley:17,hp:.17}],
    ['stand','camp','N:orders','배수진',{volley:17,gate:.17,foe:FOE},'risk'],
    ['banner','camp','R:summons','의병 깃발',{hp:.13},'gold'],
    ['flags','camp','N:rush','펄럭이는 깃발',{flag:.07}],
    ['kin','camp','R:auto','고향 사람들',{kin:2},'gold'],
    ['second','brew','R:folio','한 번 더 기회',{spare:1,flag:.01},'gold'],
    ['keeper','camp','R:badge','든든한 문지기',{gate:.13},'gold'],
    ['fb','field brew','J','약초 넘치는 솥',{jar:2},'gold'],
    ['fg','field gun','R:bamboo','풍년 화약',{barrage:1,power:3},'gold'],
    ['fc','field camp','R:auto','두레 군영',{sun:7,luck:1},'gold'],
    ['bg','brew gun','R:triple','약 바른 탄환',{dose:.07,gunPower:.07},'gold'],
    ['bc','brew camp','R:stars','등불 켠 군영',{charm:2,hp:.13},'gold'],
    ['gc','gun camp','R:fusion','선봉대',{volley:7,attackSpeed:.07},'gold'],
    ['smoke','field','R:seeds','쑥 연기',{smokeLink:3},'gold'],
    ['regain','field','R:farm','되찾은 밭',{breakLink:1},'gold'],
    ['lamps','brew','N:ward','등롱 단 성문',{lampLink:1,dose:.07},'gold'],
    ['sundown','brew','R:stars','해넘이 등불',{lampLink:2,dose:.07}],
    ['drumfire','gun','N:drum','신명 난 포수',{joyLink:1},'gold'],
    ['ridge','camp','N:repair','밭두렁 성벽',{rowLink:.02},'gold'],
    ['calm','camp','S:clear','평온한 아침',{cleanLink:7},'gold']
  ].map(([id,fam,art,name,mods,kind='',later=null])=>[id,{id,fam:fam.split(' '),art,name,mods,kind,later}]));
  const card=id=>Object.prototype.hasOwnProperty.call(DECK,id)?DECK[id]:null;

  /* ── 판에 쌓인 것 ── */
  const fresh=()=>({seals:{},kept:[],due:[],log:[],dry:0,last:[]});
  const book=()=>S.plans||(S.plans=fresh());
  const seals=f=>book().seals[f]||0;
  const level=f=>STEPS.filter(n=>seals(f)>=n).length;
  const today=()=>S.day?.plan||null;
  // A save file can carry anything, so only what the deck knows is kept.
  function init(){
    const p=S.plans,ids=a=>(Array.isArray(a)?a:[]).filter(card);
    S.plans=fresh();
    if(p&&typeof p==='object'){
      for(const f of ORDER){const n=Math.floor(p.seals?.[f]);if(n>0)S.plans.seals[f]=Math.min(n,999);}
      Object.assign(S.plans,{kept:[...new Set(ids(p.kept))].filter(id=>DECK[id].kind==='gold'),last:ids(p.last),dry:Math.max(0,Math.floor(p.dry)||0),
        due:(Array.isArray(p.due)?p.due:[]).filter(d=>card(d?.id)?.later&&Number.isInteger(d.day)),log:(Array.isArray(p.log)?p.log:[]).filter(d=>card(d?.id)&&Number.isInteger(d.day))});
    }
    // A run begun before there were cards gets the seals its days would have brought, spread over the four roads.
    else for(const f of ORDER){const n=Math.min(7,Math.floor((S.wave-1)/4));if(n>0)S.plans.seals[f]=n;}
    const t=today();if(t){t.offer=ids(t.offer);t.back=ids(t.back).filter(id=>DECK[id].later);if(!card(t.pick))t.pick='';if(t.offer.length!==3)delete S.day.plan;}
    dawn();
  }
  // Soldiers keep their share of health when a card raises or lowers the most they can have.
  function resize(change){
    const most=()=>S.units.map(u=>Roster.stats(u).hp),was=most();change();
    most().forEach((now,i)=>{const u=S.units[i];u.hp=Math.min(now,u.hp*now/Math.max(1,was[i]));});
  }
  // Once each morning: three new cards, and whatever was planted three days ago comes back.
  function dawn(){
    if(S.phase!=='prep'||S.day?.stage!=='intel'||S.day.formula||today())return;
    const p=book(),back=p.due.filter(d=>d.day<=S.wave).map(d=>d.id);
    p.due=p.due.filter(d=>d.day>S.wave);
    resize(()=>{S.day.plan={offer:[],pick:'',back,rolls:0,done:false};});
    today().offer=deal();
  }

  /* ── 오늘의 석 장: 씨앗과 날짜로만 정해지고 다른 난수를 건드리지 않는다 ── */
  function dice(roll){
    let state=((S.seed>>>0)^Math.imul(S.wave+roll*977,0x9e3779b1)^0x51ed270b)>>>0;
    return ()=>{state=(state+0x6d2b79f5)>>>0;let x=Math.imul(state^(state>>>15),state|1);x^=x+Math.imul(x^(x>>>7),x|61);return ((x^(x>>>14))>>>0)/4294967296;};
  }
  // A family already walked comes up more often: weight 3, one more for every seal up to seven.
  const weight=(f,more)=>3+Math.min(7,seals(f)+(more===f?1:0));
  // The chance that a family is among tomorrow's three: one minus the chance that it is the one left out.
  function chance(f,more){
    const rest=ORDER.filter(x=>x!==f),w=x=>weight(x,more),all=ORDER.reduce((n,x)=>n+w(x),0);
    let out=0;for(const a of rest)for(const b of rest)if(a!==b){const c=rest.find(x=>x!==a&&x!==b);out+=w(a)/all*w(b)/(all-w(a))*w(c)/(all-w(a)-w(b));}
    return 1-out;
  }
  const goldChance=()=>Math.min(1,.07*(book().dry+1));
  const ready=c=>c.kind==='gold'&&!book().kept.includes(c.id)&&(c.fam.length<2||c.fam.every(f=>level(f)>0));
  function deal(){
    const p=book(),t=today(),draw=dice(t.rolls),any=a=>a[Math.floor(draw()*a.length)],left=ORDER.slice(),three=[],old=[...p.last,...t.offer],all=Object.values(DECK);
    while(three.length<3){let r=draw()*left.reduce((n,f)=>n+weight(f),0),i=0;while(i<left.length-1&&(r-=weight(left[i]))>=0)i++;three.push(left.splice(i,1)[0]);}
    // The first morning of a run lays out three golden cards: the road this run will take.
    if(!p.log.length)return three.map(f=>any(all.filter(c=>ready(c)&&c.fam[0]===f&&!old.includes(c.id))).id);
    const offer=three.map(f=>any(all.filter(c=>c.kind!=='gold'&&c.fam[0]===f&&!old.includes(c.id)&&(S.wave>=4||c.kind!=='risk'))).id);
    const shine=all.filter(c=>ready(c)&&!old.includes(c.id));
    if(shine.length&&draw()<goldChance()){
      const joined=shine.filter(c=>c.fam.length>1),g=any(joined.length&&draw()<.5?joined:shine),at=three.findIndex(f=>g.fam.includes(f));
      offer[at<0?2:at]=g.id;
    }
    return offer;
  }
  const open=()=>!!today()&&!today().done&&S.phase==='prep'&&S.day.stage==='intel';
  const canRoll=()=>open()&&!today().rolls&&book().log.length>0;
  function reroll(){
    if(!canRoll()||paused())return false;
    if(!Purse.pay('plan',FEE)){toast('엽전 '+FEE+'냥이 필요합니다.');return false;}
    const t=today();t.rolls++;t.pick='';t.offer=deal();changed();return true;
  }
  function choose(id){
    if(!open()||paused()||!today().offer.includes(id))return false;
    today().pick=id;changed();return true;
  }
  function changed(){if(typeof refresh==='function')refresh();if(typeof saveGame==='function')saveGame();}
  const worth=c=>c.kind==='risk'?2:1;
  // The doctor's pick for anyone who only presses the big button: a golden card, then the road already begun.
  function advice(){
    const hurt=S.wall<S.maxWall*.6;
    const score=c=>(c.kind==='gold'?9:0)+Math.max(...c.fam.map(f=>Math.min(7,seals(f))*.5+(STEPS.includes(seals(f)+1)?3:0)))+(hurt&&(c.mods.gate||c.mods.hp)?6:0)-(c.kind==='risk'?hurt||S.grudge>2?9:2:c.kind==='seed'?1:0);
    return today().offer.reduce((a,b)=>score(DECK[b])>score(DECK[a])?b:a);
  }
  // Called where the formula is sealed, so every road out of the dawn takes a card with it.
  function lock(){
    if(!open())return false;
    const t=today(),p=book(),c=DECK[card(t.pick)?t.pick:advice()],was=Object.fromEntries(ORDER.map(f=>[f,level(f)]));
    resize(()=>{
      t.pick=c.id;t.done=true;p.dry=t.offer.some(id=>DECK[id].kind==='gold')?0:p.dry+1;p.last=t.offer.slice();
      for(const f of c.fam)p.seals[f]=seals(f)+worth(c);
      if(c.kind==='gold')p.kept.push(c.id);
      if(c.later)p.due.push({id:c.id,day:S.wave+WAIT});
      p.log.push({day:S.wave,id:c.id});
    });
    t.opened=c.fam.filter(f=>level(f)>was[f]);
    return true;
  }

  /* ── 다른 파일이 읽는 힘 ── */
  let sum={},seen=[];
  function totals(){
    const p=S.plans,t=today(),key=[p,t,p.log.length,t?.done];
    if(key.every((v,i)=>v===seen[i]))return sum;
    seen=key;sum={};
    const add=m=>{for(const k in m)sum[k]=(sum[k]||0)+m[k];};
    for(const id of p.kept)add(DECK[id].mods);
    for(const f of ORDER)LEVELS[f].slice(0,level(f)).forEach(add);
    if(t?.done&&DECK[t.pick].kind!=='gold')add(DECK[t.pick].mods);
    for(const id of t?.back||[])add(DECK[id].later);
    return sum;
  }
  const bond=k=>{const [,count,top]=LINK[k],v=totals()[k];return v?Math.min(top,count()*v):0;};
  const mod=key=>{if(typeof S==='undefined'||!S?.plans)return 0;let n=totals()[key]||0;for(const k in LINK)if(LINK[k][0]===key)n+=bond(k);return n;};
  // What the field has sent to the night, and the night to the field, in one line.
  function bonds(stage){
    if(!S.plans)return '';
    const got=Object.keys(LINK).filter(k=>KEY[k][0]===stage&&bond(k)>0).map(k=>say(LINK[k][0],bond(k)));
    return got.length?'<p class="plChip plBond">'+(stage==='n'?'<i class="plMark field">耕</i>':'<i class="plMark camp">營</i>')+'<span>'+(stage==='n'?'낮에 얻은 힘':'간밤에 얻은 힘')+' · '+got.join(' · ')+'</span></p>':'';
  }
  // Mugwort smoke hangs over the road while the first raid comes up, and slows whatever walks through it.
  function smoke(b){
    if(!(b.elapsed<mod('smoke')))return;
    for(const e of b.enemies)if(!e.boss&&e.hp>0&&!e.gone)e.soaked=Math.max(e.soaked||0,.3);
    if(Math.floor(b.elapsed/.5)!==b.smoked){b.smoked=Math.floor(b.elapsed/.5);const e=b.enemies.filter(e=>e.hp>0&&!e.gone)[b.smoked%5];CombatFX.spatter(e?e.x:560+40*(b.smoked%5),e?e.y-14:250,'#a9bf9a',4,1.5);}
  }
  // Guns that go off by themselves once the crowd is out: one every seven seconds of the night.
  function salvo(b){
    smoke(b);
    if(!b.planTold&&b.elapsed>2.4){b.planTold=true;const n=note('n');if(n&&typeof fieldMessage==='function')fieldMessage(n);}
    const n=b.planned||0;if(n>=mod('barrage')||b.elapsed<7*(n+1)||!b.enemies.some(e=>e.hp>0&&!e.gone))return;
    b.planned=n+1;Battle.barrage(2);if(typeof fieldMessage==='function')fieldMessage('방책 포격 '+(n+1)+'번째');if(typeof sfx==='function')sfx('cannon');
  }

  /* ── 말과 그림 ── */
  const signed=n=>(n<0?'−':'+')+Math.abs(n),say=(k,v)=>KEY[k][1].replace('#',signed(v)).replace('%',signed(Math.round(v*100))+'%');
  const words=m=>Object.entries(m).map(([k,v])=>say(k,v));
  const stages=m=>[...new Set(Object.keys(m).map(k=>KEY[k][0]))].sort((a,b)=>'whcn'.indexOf(a)-'whcn'.indexOf(b));
  const KIND={'':'오늘 하루',seed:'사흘 뒤',risk:'험한 길',gold:'판 끝까지'};
  function art(c){const [set,id]=c.art.split(':');return set==='R'?RelicArt.svg(id):set==='N'?NightStage.art[id]:set==='S'?DayStage.sky[id]:Jars.icon;}
  const mark=f=>'<i class="plMark '+f+'">'+FAM[f][1]+'</i>';
  const tag=c=>c.fam.length>1?'두 갈래':KIND[c.kind];
  // The whole card listens, so a tap while it is still turning over counts too.
  function face(id,i){
    const c=DECK[id];
    return '<li class="shut plan '+c.fam[0]+(c.kind?' k-'+c.kind:'')+'" data-plan="'+id+'" style="--i:'+i+'" onclick="DawnDesk.plan(\''+id+'\')"><div class="rxTurn"><span class="bk" aria-hidden="true">方</span><button type="button" class="ft">'+
      '<span class="plHead">'+c.fam.map(mark).join('')+'<em>'+tag(c)+'</em></span><span class="plArt">'+art(c)+'</span><b>'+c.name+'</b><small>'+words(c.mods).map(w=>'<span>'+w+'</span>').join('')+(c.later?'<span class="then">사흘 뒤 '+words(c.later)[0]+'</span>':'')+'</small></button></div><em class="rxTop">추천</em></li>';
  }
  const chips=m=>stages(m).map(s=>'<li><u>'+STAGE[s]+'</u>'+Object.entries(m).filter(([k])=>KEY[k][0]===s).map(([k,v])=>say(k,v)).join(' · ')+'</li>').join('');
  const nextStep=f=>STEPS.find(n=>n>seals(f)),pct=x=>Math.round(x*100)+'%';
  // What taking this card does to the rest of the run, in one line.
  function road(c){
    const f=c.fam[0],n=seals(f)+worth(c),at=STEPS.findIndex(s=>s>seals(f)&&s<=n),name=FAM[f][0],step=nextStep(f);
    return at>=0?name+' 인장 '+STEPS[at]+'개 · <b>'+words(LEVELS[f][at]).join(' · ')+'</b> 판 끝까지':
      name+' 인장 '+n+(step?'/'+step:'')+' · 내일 '+name+' 카드 <b>'+pct(chance(f,f))+'</b>';
  }
  function plate(){
    const t=today(),c=card(t.pick);
    if(c)return '<div class="plPlate '+c.fam[0]+'"><p><b>'+c.name+'</b><i>'+KIND[c.kind]+'</i></p><ul>'+chips(c.mods)+(c.later?'<li><u>제'+(S.wave+WAIT)+'일</u>'+words(c.later).join(' · ')+'</li>':'')+(c.kind==='risk'?'<li><u>보답</u>인장 두 개</li>':'')+'</ul><small>'+road(c)+'</small></div>';
    if(t.back.length)return t.back.slice(0,1).map(id=>'<div class="plPlate '+DECK[id].fam[0]+'"><p><b>'+DECK[id].name+'</b><i>사흘 만에 돌아옴</i></p><ul>'+chips(DECK[id].later)+'</ul></div>').join('');
    const a=DECK[advice()];
    return '<div class="plPlate '+a.fam[0]+'"><p><b>의원의 추천 · '+a.name+'</b></p><small>'+road(a)+'</small></div>';
  }
  const pips=f=>{const n=seals(f),step=nextStep(f);return '<li class="'+f+(level(f)?' lit':'')+'">'+mark(f)+'<b>'+n+(step?'<s>/'+step+'</s>':'')+'</b></li>';};
  const foot=()=>'<button type="button" class="plSeals" onclick="DawnDesk.read(\'plans\')" aria-label="갈래별 인장과 다가올 일"><ul>'+ORDER.map(pips).join('')+'</ul></button>'+(canRoll()?'<button type="button" class="'+(S.gold<FEE?'poor':'')+'" onclick="DawnDesk.reroll()">다시 뽑기 '+FEE+'냥</button>':'');
  function sheet(){
    const p=book();
    return '<h2>이번 판의 방책</h2><ol class="plRoad">'+ORDER.map(f=>'<li class="'+f+'">'+mark(f)+'<div><b>'+FAM[f][0]+' 인장 '+seals(f)+'개</b>'+LEVELS[f].map((m,i)=>'<span class="'+(level(f)>i?'on':'')+'"><u>'+STEPS[i]+'</u>'+words(m).join(' · ')+'</span>').join('')+'</div><em>내일<br>'+pct(chance(f))+'</em></li>').join('')+'</ol>'+
      (p.kept.length?'<p><b>판 끝까지</b>'+p.kept.map(id=>DECK[id].name).join(' · ')+'</p>':'')+(p.due.length?'<p><b>다가올 일</b>'+p.due.map(d=>'제'+d.day+'일 '+DECK[d.id].name).join(' · ')+'</p>':'')+
      '<small>카드 한 장이 인장 하나, 험한 길은 인장 둘을 줍니다. 많이 모은 갈래일수록 다음 날 더 자주 찾아옵니다. 내일 금빛 카드가 섞일 확률은 '+pct(Math.min(1,.07*(book().dry+(today()?.offer.some(id=>DECK[id].kind==='gold')?1:2))))+'이며, 뜨지 않는 날마다 7%씩 오릅니다.</small><button type="button" class="nsGo" onclick="DawnDesk.read(\'\')">덮기</button>';
  }
  // Today's effects that belong to one part of the day, for the screens after the dawn.
  function notes(stage){
    const t=today();if(!t)return [];
    const from=[...(t.done?[[t.pick,DECK[t.pick].mods]]:[]),...t.back.map(id=>[id,DECK[id].later])],part=m=>Object.entries(m).filter(([k])=>KEY[k][0]===stage).map(([k,v])=>say(k,v));
    return from.map(([id,m])=>[DECK[id],part(m)]).filter(x=>x[1].length).map(([c,w])=>[c.fam[0],c.name+' · '+w.join(' · ')]);
  }
  const note=stage=>notes(stage).map(x=>x[1]).join(' / ');
  const chip=stage=>notes(stage).map(([f,n])=>'<p class="plChip">'+mark(f)+'<span>'+n+'</span></p>').join('');
  function seal(){
    const c=card(today()?.pick);if(!c||!today().done)return null;
    const up=today().opened||[];
    return {name:c.name,text:words(c.mods).join(' · '),up:up.map(f=>FAM[f][0]+' 인장 '+STEPS[level(f)-1]+'개 · '+words(LEVELS[f][level(f)-1]).join(' · ')).join('<br>')};
  }
  // Coins and jars a card brings home with the harvest.
  function dusk(){Jars.gift(mod('jar'));if(mod('gold')>0)Purse.earn('plan',mod('gold'));}
  // The wide page has no desk, so the same three stand there as plain buttons.
  function panel(){
    if(!open())return '';
    return '<div class="plWide" role="group" aria-label="오늘의 방책">'+today().offer.map(id=>{const c=DECK[id];return '<button type="button" aria-pressed="'+(today().pick===id)+'" onclick="Plans.choose(\''+id+'\')">'+mark(c.fam[0])+'<span><b>'+c.name+(id===advice()?' <em>추천</em>':'')+'</b><small>'+KIND[c.kind]+' · '+words(c.mods).join(' · ')+(c.later?' · 사흘 뒤 '+words(c.later).join(' · '):'')+'</small></span></button>';}).join('')+'</div>';
  }
  function recap(){
    const p=book();if(!p.log.length)return '';
    return '<p><b>이번 판의 방책</b> '+ORDER.filter(seals).sort((a,b)=>seals(b)-seals(a)).map(f=>FAM[f][0]+' '+seals(f)).join(' · ')+(p.kept.length?'<br>'+p.kept.map(id=>DECK[id].name).join(' · '):'')+'</p>';
  }
  return {LINK,bonds,init,dawn,resize,lock,choose,reroll,open,mod,level,seals,chance,advice,salvo,dusk,today,card,face,plate,foot,sheet,note,chip,seal,panel,recap,words,deck:DECK,LEVELS,STEPS,FEE};
})();

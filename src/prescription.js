/* Printed reference entries are independent of the game's ingredient costs and combat rules. */
const Rx = (() => {
  'use strict';
  const sources = {
    appendix: {
      title:'보건복지부고시 제2025-241호 별표 2', effective:'2026-01-01',
      url:'https://law.go.kr/LSW/flDownload.do?bylClsCd=200201&flSeq=160500357&flNm=%5B%EB%B3%84%ED%91%9C+2%5D+%ED%95%9C%EC%95%BD%EC%B2%98%EB%B0%A9%EC%9D%98+%EC%A2%85%EB%A5%98+%EB%B0%8F+%EC%A1%B0%EC%A0%9C%EB%B0%A9%EB%B2%95%28%EC%A0%9C4%EC%A1%B0+%EC%A0%9C2%ED%95%AD+%EA%B4%80%EB%A0%A8%29',
      regulation:'https://www.law.go.kr/LSW/admRulLsInfoP.do?admRulSeq=2100000271006'
    },
    geubyu:{title:'한국한의학연구원 한의학 고전문헌 서가 · 국역 급유방 하, 외감편',url:'https://info.mediclassics.kr/bookshelf/books/eBook/20201211_geububang_2/book.pdf'}
  };
  function record(number,classic,ingredients,indication,added=''){
    return {status:'별표 수재',source:'appendix',number,classic,ingredients:ingredients.map(([name,amount])=>({name,amount,unit:'g'})),indication,added};
  }
  const records = {
    ...RxEvidence.records,
    당귀수산:record(15,'의학입문',[['당귀미',4.5],['적작약',3],['오약',3],['향부자',3],['소목',3],['홍화',2.4],['도인',2.1],['육계',1.8],['감초',1.5]],'타박 뒤 기혈이 맺혀 가슴·배·옆구리가 아픈 경우 등.'),
    쌍화탕:record(61,'화제국방',[['백작약',7.5],['숙지황',3],['황기',3],['당귀',3],['천궁',3],['계지',2.25],['감초',2.25]],'허로에 따르는 피로, 숨참, 식욕 저하, 한열 왕래 등의 증후.','용법란에 생강 3편과 대추 1매도 기재.'),
    갈근탕:record(3,'상한론',[['갈근',9],['계지',6],['마황',6],['작약',6],['자감초',6],['생강',6],['대조',5]],'태양병에서 뒷목·등이 굳고 땀이 없으며 바람을 싫어하는 증후 등.'),
    보중익기탕:record(35,'비위론',[['황기',4.5],['자감초',3],['인삼',3],['당귀신(주세)',1.5],['진피',1.5],['승마',0.9],['시호',0.9],['백출',3]],'중기하함, 청양불승, 비불통혈, 기허성 발열.'),
    사물탕:record(39,'화제국방',[['당귀',3.75],['천궁',3.75],['백작약',3.75],['숙지황',3.75]],'혈허와 관련된 안색·피부의 윤기 저하, 눈 피로, 월경 변화 등.'),
    이진탕:record(79,'화제국방',[['반하',6],['진피',3],['적복령',3],['자감초',1.5]],'폐·위의 습담으로 가래, 답답함, 오심, 어지럼 등이 나타나는 경우.','용법란에 생강과 오매도 기재.'),
    평위산:record(96,'화제국방',[['창출',6],['후박',3],['진피',4.2],['감초',1.8]],'상복부 팽만감과 식욕 저하, 메스꺼움, 무거운 팔다리 등의 증후.','용법란에 생강 2편과 대추 2매도 기재.'),
    황련해독탕:record(100,'외대비요',[['황련',3],['황금',3],['황백',3],['치자',3]],'열에 동반되는 안면 홍조, 눈 충혈, 갈증, 불안 등의 증후.'),
    산조인탕:{
      status:'별표 미수재 · 별도 고전 대조',source:'geubyu',number:null,classic:'급유방 하 · 외감편',
      ingredients:[['산조인(초)',2,'돈'],['맥문동',1.5,'돈'],['지모',1.5,'돈'],['적복령',1,'돈'],['천궁',1,'돈'],['건강(포)',2.5,'푼'],['자감초',2.5,'푼']].map(([name,amount,unit])=>({name,amount,unit})),
      indication:'상한을 앓은 뒤 허번으로 잠을 이루기 어려운 경우.',added:'고전 단위를 원문대로 표기했습니다. 이 항목은 급유방의 동명 처방 한 가지에 해당합니다.'
    },
    이중탕:{...record(78,'상한론',[['인삼',3],['건강',3],['자감초',3],['백출',3]],'태음병에 냉증, 구토와 복통이 함께 나타나는 증후 등.'),status:'별표 이명 수재',heading:'이중환(인삼탕, 이중탕)'}
  };
  const defs=[
    ['당귀수산','어혈귀','핏빛 갑주에 금을 내는 붉은 약기.','적갑 관통','pierce','#eda388',{당귀:3,홍화:2,감초:1}],
    ['쌍화탕','허로귀','느려진 맥박을 북소리처럼 되살린다.','체력 회복·재생','vigor','#eabb75',{작약:3,황기:2,당귀:1}],
    ['갈근탕','풍한귀','푸른 바람이 서릿기운을 흩는다.','둔화 저항·속사','wind','#a5d7eb',{갈근:1,생강:2,작약:2}],
    ['보중익기탕','기허귀','노란 약김이 포진 사이를 돈다.','공격 가속·재생','qi','#e3cf7a',{황기:3,진피:2,감초:1}],
    ['사물탕','혈허귀','자색 약무가 몸을 감싸 충격을 흡수한다.','보호막·재생','shield','#d6a3cc',{당귀:3,작약:3}],
    ['이진탕','담음귀','맑은 약향이 적의 방해를 거둔다.','상태 해제·저항','clear','#a4d9bb',{반하:1,진피:2,감초:1}],
    ['평위산','습체귀','흙빛 파문이 점액 장판을 밀어낸다.','점액 저항·폭파','earth','#e2b993',{진피:3,감초:2,생강:2}],
    ['황련해독탕','화열귀','청금색 불꽃이 사나운 화기를 씻는다.','화열 저항·정화','flame','#9ce4cf',{황련:1,치자:1}],
    ['산조인탕','불면귀','은빛 종이 울리며 혼란을 걷어낸다.','혼란 저항·가속','dream','#c5b9e4',{산조인:1,감초:2}],
    ['이중탕','한리귀','호박빛 온기가 한기에 맞서 몸을 지킨다.','한기 저항·방비','warm','#edb37f',{건강:1,감초:3}],
    ['곽향정기산','안개도롱귀','쑥빛 두루마기가 안갯속에 부채꼴 파문을 남긴다.','방해 저항·범위 타격','veil','#8ed7a7',{곽향:1,진피:2,감초:2}],
    ['귀비탕','등잔도깨비','금빛 초롱이 위태로운 수비병 곁을 맴돈다.','체력 재생·위기 속사','vigil','#f1ce77',{황기:2,당귀:2,산조인:1}],
    ['반하사심탕','겹탈귀','엇갈린 두 인장이 적의 방패를 흐트러뜨린다.','적 가속 해제·방어막 타격','dispel','#ecaa82',{반하:1,황련:1,감초:2}],
    ['반하후박탕','매듭귀','갈대빛 약기가 앞뒤로 얽힌 적을 잇달아 꿰뚫는다.','후속 적 관통','passage','#bcce8c',{반하:1,후박:1,생강:2}],
    ['삼령백출산','빈섬귀','볏짚에 묶은 옹기가 흩어진 수비병을 북돋운다.','지속 회복·피해 경감','granary','#d7ca86',{백출:2,감초:2}],
    ['소건중탕','문턱귀','호박빛 방진이 전열 병사가 선 자리를 지킨다.','전열 피해 경감·방해 저항','bastion','#f4bc72',{작약:3,생강:2,감초:1}],
    ['육군자탕','깃발귀','여섯 폭의 군기가 펼쳐지며 장기전의 박자를 올린다.','재생·야전 후반 가속','cadence','#8ed0c5',{백출:1,반하:1,진피:2}],
    ['황련아교탕','월식귀','초승달 같은 약기로 적의 방패와 갑주를 가른다.','방어 관통·방어막 추격','moon','#bdadf0',{황련:1,작약:3}]
  ];
  const data=Object.fromEntries(defs.map(([name,ghost,lore,effect,kind,color,cost],i)=>[name,{id:'rx'+(i+1),name,ghost,lore,effect,kind,color,cost,reference:records[name]}]));

  const builds={
    pierce:{job:'포수',count:4,title:'관통 사격'}, vigor:{job:'군관',count:4,title:'지속 방어'},
    flame:{job:'등불',count:4,title:'광역 정화'},earth:{job:'화포',count:2,title:'확산탄'},
    qi:{job:'의술',count:2,title:'장기전 지원'}
  };
  const isField=u=>u&&u.slot>=0&&u.slot<9;
  const group=()=>S.units.filter(isField);
  const info=()=>Battle.info()||{};
  const enemyRx=()=>data[info().rx] ? info().rx : names[0];
  function hasDraft(){return !!data[S.day?.draft?.base];}
  function current(){
    if(S.phase!=='prep')return enemyRx();
    const selected=S.day?.formula?.base||S.day?.draft?.base;
    if(data[selected])return selected;
    return S.day?.stage==='intel'?null:names[0];
  }
  const canBrew=()=>S.phase==='prep'&&S.day?.stage==='camp';
  const canGive=()=>canBrew()||S.phase==='combat';
  const slots=()=>Math.max(1,Economy.slots());
  const sat=(v,a,b)=>Math.max(a,Math.min(b,v));
  function init(){
    if(!S.rx||typeof S.rx!=='object')S.rx={};
    const r=S.rx;
    if(!Array.isArray(r.jobs))r.jobs=[];
    if(!r.stock)r.stock={};
    if(!r.batches||typeof r.batches!=='object')r.batches={};
    if(!data[r.selected]||data[r.selected].referenceOnly)r.selected=names[0];
    if(!Number.isFinite(r.autoClock))r.autoClock=.7;
    if(!S.meta.rxCodex)S.meta.rxCodex={};if(!S.meta.medicalBooks||typeof S.meta.medicalBooks!=='object')S.meta.medicalBooks={};
  }
  // Published signs describe the fictional reports. Only the battle response uses this scale.
  const stances={당귀수산:'공세',쌍화탕:'수비',갈근탕:'기동',보중익기탕:'기동',사물탕:'수비',이진탕:'기동',평위산:'공세',황련해독탕:'공세',산조인탕:'수비',이중탕:'수비',곽향정기산:'기동',귀비탕:'수비',반하사심탕:'공세',반하후박탕:'공세',삼령백출산:'수비',소건중탕:'수비',육군자탕:'기동',황련아교탕:'공세'};
  ArchivePlay.register(data,records,stances);
  for(const [name,entry] of Object.entries(data)){
    const source=IngredientStock.get(name);
    if(source){entry.legacyCost=entry.cost;entry.cost=source.cost;entry.barter=false;}
    else {entry.referenceOnly=true;entry.cost={};entry.barter=false;}
  }
  function materialRef(name,state=S){
    const variant=state.day?.formula?.base===name?state.day.formula.materialVariant:
      state.day?.draft?.base===name?state.day.draft.materialVariant:null;
    return IngredientStock.get(name,variant)||IngredientStock.get(name);
  }
  function materialCost(name,state=S){
    const entry=data[name];
    if(!entry||entry.referenceOnly)return {};
    if(state.day?.legacyMaterials)return entry.legacyCost||entry.cost;
    return materialRef(name,state)?.cost||entry.cost;
  }
  function pickMaterials(name,id){
    if(S.day?.stage!=='intel'||S.phase!=='prep'||!data[name]||!IngredientStock.get(name,id))return false;
    S.day.draft={...draftFields(),base:name,materialVariant:id};
    closePanel();refresh();saveGame();return true;
  }
  function materialLabel(name){
    if(data[name]?.referenceOnly)return '구성 미확인 · 문헌 참고 전용';
    if(S.day?.legacyMaterials)return '이전 출정의 조제 재료';
    return materialRef(name)?.label||'구성 미확인 · 교환 물자';
  }

  const names=Object.keys(data).filter(name=>!data[name].referenceOnly), nameIndex=new Map(names.map((n,i)=>[n,i]));
  const guideNames=ArchivePlay.officialKeys;
  const knownClinical=new Set(ArchivePlay.curated);
  const useLabels={
    oral:{route:'oral',make:'전탕',use:'복용',refine:'재탕'},
    external:{route:'external',make:'외용 조제',use:'도포',refine:'약첩 강화'},
    aromatic:{route:'aromatic',make:'향 제작',use:'향 배치',refine:'향 강화'},
    generic:{route:'generic',make:'약첩 제작',use:'적용',refine:'약첩 강화'}
  };
  function verbs(name){
    if(!name)return useLabels.generic;
    const route=MateriaCatalogue.get(name)?.route;
    return useLabels[route]||(knownClinical.has(name)?useLabels.oral:useLabels.generic);
  }
  const bookDefs={
    primer:{title:'약방 필사첩',desc:'두 곳에서 들은 소문을 큰 증후 계통으로 분류합니다.',research:0,market:0},
    classic:{title:'고방 교감첩',desc:'의학입문·화제국방·비위론 등 출전별 증후를 모은 게임 속 필사본. 초벌 소문 하나를 구체화하고 한 줄을 더 판독합니다.',research:38,market:28},
    future:{title:'미래의 100방 지침서',desc:'보건복지부 고시 별표 2와 대조해, 게임에 수록한 별표 처방 '+guideNames.length+'종의 단서를 한 줄 더 읽습니다.',research:78,market:48},
    sanghan:{title:'상한론',desc:'갈근탕·반하사심탕 등 상한론을 출전으로 둔 항목의 세부 단서를 더 읽습니다.',research:20,market:14,formulas:names.filter(n=>records[n].classic==='상한론')},
    gukbang:{title:'태평혜민화제국방',desc:'쌍화탕·곽향정기산 등 화제국방을 출전으로 둔 항목의 세부 단서를 더 읽습니다.',research:25,market:18,formulas:names.filter(n=>records[n].classic.includes('화제국방'))},
    hap:{title:'후대 방약합편',desc:'미래 행상이 가져온 판본입니다. 수록된 원방의 서지 또는 상세 단서 한 건을 더 읽습니다.',research:32,market:21},
    bogam:{title:'동의보감 잡병편',desc:'제상·허로 두 항목에서 당귀수산과 쌍화탕의 상세 기록을 대조합니다.',research:23,market:16,formulas:['당귀수산','쌍화탕']},
    geubyu:{title:'급유방 하권',desc:'외감편의 산조인탕 기록으로 그 판본에 해당하는 세부 단서 하나를 더 읽습니다.',research:18,market:12,formulas:['산조인탕']}
  };
  function ownsBook(id){return id==='primer'||!!S.meta?.medicalBooks?.[id];}
  function acquireBook(id){
    if(!bookDefs[id]||ownsBook(id))return false;
    const shelf=S.meta.medicalBooks||(S.meta.medicalBooks={});
    shelf[id]=true;return true;
  }
  function shopOffer(id,where){
    if(!bookDefs[id]||id==='primer'||!['research','market'].includes(where))return null;
    if(S.phase!=='prep')return null;
    if(where==='market'){
      const outlet=Economy.bookOutlet();
      if(!outlet.open||['future','hap'].includes(id)&&!outlet.future)return null;
    }
    const price=bookDefs[id][where];
    return where==='research'?Math.ceil(price*(1-Math.min(.25,Economy.level('library')*.04))):price;
  }
  function buyBook(id,where='research'){
    const cost=shopOffer(id,where);
    if(cost===null||S.gold<cost||ownsBook(id)||!acquireBook(id))return false;
    S.gold-=cost;toast(bookDefs[id].title+' 입수 · 다음 판에도 보관됩니다.');
    refresh();if(typeof saveGame==='function')saveGame();return true;
  }
  function bookPanel(where='research'){
    const market=where==='market',discount=Math.min(25,Economy.level('library')*4);
    const shelf=(id)=>{
      const b=bookDefs[id], owned=ownsBook(id), price=shopOffer(id,where);
      const label=owned?'소장 중':price===null?(where==='research'?'낮에 필사':['future','hap'].includes(id)?'미래 행상 방문일':'저녁 장시 개장 후'):price+'냥 · '+(market?'구입':'필사');
      return '<div class="rx-bookrow"><div><b>'+b.title+'</b><small>'+b.desc+'</small></div><button '+(owned||price===null||price>S.gold?'disabled':'')+' onclick="Rx.buyBook(\''+id+'\',\''+where+'\')">'+label+'</button></div>';
    };
    return '<section class="rx-shelf"><h3>'+(market?'행상의 책짐':'의서 서고')+'</h3><p>'+(market?'서고보다 싼 장터 가격입니다. 산 책은 약방 서고에 들어갑니다.':'필사한 책은 영구 소장합니다. 본초서고 한 단계당 필사비 4% 할인(최대 25%). 현재 '+discount+'% 할인.')+'</p>'+['primer','classic','future'].map(shelf).join('')+'<details><summary>출전별 고서 5권</summary>'+['hap','bogam','sanghan','gukbang','geubyu'].map(shelf).join('')+'</details></section>';
  }
  function evidenceFor(name,archive){
    return archive?ArchivePlay.profile(name):RxEvidence.data[name];
  }
  function sourceOrder(name,archive){
    const clues=evidenceFor(name,archive).clues;
    const at=place=>clues.filter(c=>c.place===place);
    let salt=(S.seed^Math.imul(S.wave,2654435761))>>>0;
    salt^=salt>>>16;
    const sortedByPlace=['neighbor','outside'].map((place,i)=>{
      const group=at(place);
      if(archive)return group;
      const rotate=(salt>>>(i*3))%Math.max(1,group.length);
      return group.slice(rotate).concat(group.slice(0,rotate));
    });
    const all=[];
    for(let row=0;row<Math.max(...sortedByPlace.map(a=>a.length));row++){
      for(const g of sortedByPlace)if(g[row])all.push(g[row]);
    }
    return all;
  }
  const groupedSigns=new Map();
  for(const entry of Object.values(RxEvidence.data)){
    for(const clue of entry.clues){
      if(!groupedSigns.has(clue.group))groupedSigns.set(clue.group,new Set());
      groupedSigns.get(clue.group).add(clue.id);
    }
  }
  function broadClue(c){
    const source=c.document?ArchivePlay.groups:groupedSigns;
    return {place:c.place,id:c.group,text:c.rumor,possible:[...source.get(c.group)]};
  }
  function scoutReport(){
    const climate=typeof DayClimate!=='undefined'?DayClimate.current():null;
    const modifier=Number(climate?.scout)||0;
    const confirmed=!!S.day?.scoutConfirmed,clarity=confirmed?100:sat(78+modifier,40,100);
    const name=enemyRx(),ordered=S.day?.catalogueCommission===name;
    if(ordered)return {name,archive:true,ordered:true,total:1,visible:[],visit:{},fee:0,clarity:100,modifier:0};
    const archive=!knownClinical.has(name),all=sourceOrder(name,archive);
    const classic=ownsBook('classic'),future=ownsBook('future')&&guideNames.includes(name);
    const specialist=Object.keys(bookDefs).some(b=>ownsBook(b)&&bookDefs[b].formulas?.includes(name));
    const hap=ownsBook('hap')&&!!MateriaCatalogue.get(name)?.editions?.length;
    const level=Number(classic)+Number(future)+Number(specialist)+Number(hap);
    const count=Math.min(all.length,2+level);
    const notes=S.day?.scoutNotes||{};
    // A follow-up preserves the witness's answer across a save, a new book or a change of weather.
    const visible=[],visit={};
    let follow=null;
    for(const [i,c] of all.entries()){
      const noted=notes[c.place]===c.id||(S.day?.scoutExtra?.place===c.place&&S.day.scoutExtra.id===c.id);
      const arrived=i<count&&(i!==1||clarity>=75);
      const exact=noted||arrived&&(level>=2||i===0&&(level>=1||confirmed));
      if(exact)visible.push(c);
      else if(arrived)visible.push(broadClue(c));
      if(!exact&&notes.neighbor&&notes.outside&&!S.day?.scoutExtra&&!follow)follow={id:c.id,place:c.place};
      if(!notes[c.place]&&!exact){
        // Ask first about something the player has heard. If the road is blocked, recover the missing report.
        if(!visit[c.place]||arrived&&!visit[c.place].arrived)visit[c.place]={id:c.id,arrived};
      }
    }
    const used=Object.values(notes).filter(Boolean).length;
    const fee=used?Math.max(2,4+Math.ceil(-modifier/7)):0;
    return {name,visible,archive,total:all.length,modifier,clarity,clear:clarity>=75,confirmed,weather:climate?.label||'평온',fee,visit,follow};
  }
  function fitUnit(clue,base,guide,archive=false){
    const hit=n=>evidenceFor(n,archive)?.features.includes(clue.id)?1:0;
    return guide&&guide!==base?(hit(base)*.82+hit(guide)*.18):hit(base);
  }
  function scoreFrom(sum,total){return Math.round(14+86*sum/Math.max(1,total));}
  function estimate(base,guide=base,report=scoutReport()){
    if(report.ordered||(!report.archive&&!knownClinical.has(base))||(report.archive&&!MateriaCatalogue.get(base)?.official)){
      const score=report.ordered&&base===report.name?100:65;
      return {name:base,low:score,high:score,mid:score,matched:[],partial:[],reserve:!report.ordered||base!==report.name};
    }
    const target=evidenceFor(base,report.archive);
    let observedMin=0,observedMax=0;
    const matched=[],partial=[];
    for(const clue of report.visible){
      const possible=(clue.possible||[clue.id]).map(id=>fitUnit({id},base,guide,report.archive));
      observedMin+=Math.min(...possible);observedMax+=Math.max(...possible);
      if(clue.possible){
        if(clue.possible.some(id=>target.features.includes(id)))partial.push(clue.id);
      }else if(target.features.includes(clue.id))matched.push(clue.id);
    }
    const unseen=report.total-report.visible.length;
    const low=scoreFrom(observedMin,report.total),high=scoreFrom(observedMax+unseen,report.total);
    return {name:base,low,high,mid:Math.round((low+high)/2),matched,partial};
  }
  function rankCandidates(report=scoutReport()){
    if(report.ordered)return [{...estimate(report.name,report.name,report),support:1,complete:true}];
    const pool=report.archive?guideNames:ArchivePlay.curated;
    const exact=[...new Set(report.visible.filter(c=>!c.possible).map(c=>c.id))];
    if(!exact.length)return [];
    const weight=id=>1+Math.log(pool.length/Math.max(1,pool.filter(n=>evidenceFor(n,report.archive)?.features.includes(id)).length));
    const weights=new Map(exact.map(id=>[id,weight(id)]));
    return pool.map(n=>{
      const candidate=estimate(n,n,report);
      const matches=[...new Set(candidate.matched)];
      candidate.support=matches.reduce((sum,id)=>sum+weights.get(id),0);
      candidate.complete=matches.length===exact.length;
      return candidate;
    }).filter(e=>e.matched.length).sort((a,b)=>b.support-a.support||a.name.localeCompare(b.name,'ko'));
  }
  function supported(rank,report){
    if(report.ordered)return true;
    const first=rank[0];
    if(!first?.complete||new Set(first.matched).size<2||rank[1]?.support===first.support)return false;
    const anchors=evidenceFor(first.name,report.archive)?.anchors||[];
    return !anchors.length||anchors.some(id=>first.matched.includes(id));
  }
  function scoreFormula(base,guide,report=scoutReport()){
    const ref=evidenceFor(report.name,report.archive),e=estimate(base,guide,report);
    const sum=ref.clues.reduce((v,c)=>v+fitUnit(c,base,guide,report.archive),0);
    const score=report.ordered||e.reserve?e.low:scoreFrom(sum,ref.clues.length);
    return {day:S.wave,base,guide:guide||null,stance:stances[guide||base],score,low:e.low,high:e.high,
      observed:report.visible.length,possible:report.total,caseName:report.name,refined:false,reserve:!!e.reserve,archive:!!report.archive};
  }
  function draftFields(){
    const saved=S.day?.draft||{};
    const base=data[saved.base]&&!data[saved.base].referenceOnly?saved.base:null;
    return {base,guide:guideNames.includes(saved.guide)?saved.guide:null,materialVariant:base&&IngredientStock.get(base,saved.materialVariant)?saved.materialVariant:null};
  }
  function clinicalDebrief(){
    const n=S.day?.formula?.caseName||enemyRx(),archive=!!S.day?.formula?.archive;
    const entry=evidenceFor(n,archive);return {name:n,archive,pattern:entry.pattern,summary:entry.summary};
  }
  function qualityNote(q){
    if(!q)return '표준 약첩';
    if(q.score<40)return '역류 · 공격력·공격 속도 감소';
    if(q.score<65)return '불안정 · 약효 감소';
    if(q.score<85)return '조화 · 안정된 약효';
    return '공명 · 약효 증폭';
  }
  function forecastLabel(q){
    if(!q)return '표준 약첩';
    if(q.reserve)return '예비 군수 약첩 · '+q.low+'점';
    if(q.low===undefined||q.high===undefined)return '조응 '+q.score+'점';
    return (q.provisional?'임시 봉인 · ':'')+'예상 조응 '+(q.low===q.high?q.low:q.low+'–'+q.high)+'점';
  }
  function batchLabel(q){return q?'실측 조응 '+q.score+'점 · '+q.stance+(q.refined?' · 정제':''):'표준 약첩';}
  function writeDraft(field,value){
    if(S.day?.stage!=='intel'||S.phase!=='prep')return false;
    if(field==='base'&&(!data[value]||data[value].referenceOnly)||field==='guide'&&value&&(!ownsBook('future')||!guideNames.includes(value))||!['base','guide'].includes(field))return false;
    const draft=draftFields();
    if(field==='base'&&value!==draft.base)draft.materialVariant=null;
    S.day.draft={...draft,[field]:value||null};
    refresh();if(typeof saveGame==='function')saveGame();return true;
  }
  function reconfirm(place,redraw=true){
    if(S.day?.stage!=='intel'||S.phase!=='prep')return false;
    const report=scoutReport();
    if(place===undefined)place=Object.keys(report.visit)[0];
    const next=report.visit[place];
    if(!next||!['neighbor','outside'].includes(place)||S.gold<report.fee)return false;
    S.gold-=report.fee;
    if(!S.day.scoutNotes)S.day.scoutNotes={};
    S.day.scoutNotes[place]=next.id;
    if(redraw){refresh();if(typeof saveGame==='function')saveGame();}
    return true;
  }
  function followClue(){
    if(S.phase!=='prep'||S.day?.stage!=='intel')return false;
    const report=scoutReport();
    if(!report.follow||S.gold<report.fee||supported(rankCandidates(report),report))return false;
    S.gold-=report.fee;S.day.scoutExtra={...report.follow};
    refresh();if(typeof saveGame==='function')saveGame();return true;
  }
  function lockFormula(automatic=false){
    if(S.day?.stage!=='intel'||S.phase!=='prep')return false;
    let report=scoutReport();
    const draft=draftFields();
    let provisional=false;
    if(!draft.base){
      if(!automatic){toast('두 전갈을 대조하고 봉인할 원방을 선택하세요.');return false;}
      let rank=rankCandidates(report);
      if(!supported(rank,report)&&!report.fee&&reconfirm(undefined,false)){
        report=scoutReport();rank=rankCandidates(report);
      }
      if(!rank.length)return false;
      draft.base=rank[0].name;
      provisional=!supported(rank,report);
    }
    const result=scoreFormula(draft.base,draft.guide,report);
    if(provisional)result.provisional=true;
    result.materialVariant=draft.materialVariant||null;
    result.studyClues=StudyBridge.observations(report);
    result.studyCommission=!!report.ordered;
    S.day.formula=result;S.rx.selected=result.base;Journey.lock();Plans.lock();
    if(typeof enterWeather==='function')enterWeather();
    return true;
  }
  // The one-press dawn: ask the free question, take the best-supported candidate and seal it.
  // Players who want to read the letters and compare formulas still do it by hand on the desk.
  const untouched=()=>S.day?.stage==='intel'&&!S.day.formula&&!hasDraft()&&!Object.keys(S.day.scoutNotes||{}).length&&!S.day.catalogueCommission;
  function entrust(){
    if(S.day?.stage!=='intel'||S.phase!=='prep'||S.day.formula)return false;
    if(!hasDraft()){
      let report=scoutReport();
      const first=Object.keys(report.visit)[0];
      if(first&&!report.fee&&!Object.keys(S.day.scoutNotes||{}).length)reconfirm(first,false);
      report=scoutReport();
      const order=rankCandidates(report).slice().sort((a,b)=>b.support-a.support||b.mid-a.mid||b.high-a.high);
      if(order[0])writeDraft('base',order[0].name);
    }
    return lockFormula(true);
  }
  function canCommission(){
    return S.phase==='prep'&&S.day?.stage==='intel'&&S.wave%5!==0&&!CampaignEnemies.leadBoss()&&!S.day.formula&&!S.day.catalogueCommission&&!S.day.scoutConfirmed&&!Object.keys(S.day.scoutNotes||{}).length;
  }
  function commission(name){
    if(!data[name]||data[name].referenceOnly||!canCommission())return false;
    S.day.catalogueCommission=name;S.day.draft={base:name,guide:null};
    if(activePanel)closePanel(true);
    refresh();saveGame();toast('서고에 '+name+' 조달을 약속했습니다.');return true;
  }
  function archiveIntel(report,draft,rank){
    const esc=ArchivePlay.escape,selected=draft.base,ordered=report.ordered;
    const headline=ordered?'서고의 지정 약첩':'필사본의 원방 찾기';
    const explanation=ordered?'오늘은 서고에서 점찍은 약첩을 마련합니다. 밤에 몰려올 선봉이 이 약첩에 약합니다.':'원전의 서명과 고시 구절을 본초도감에서 대조하세요. 일치도는 장부를 맞힌 전투 점수입니다.';
    const reports=ordered?'<p class="sealedNote">의뢰한 원방 <b>'+esc(report.name)+'</b></p>':[['neighbor','옆 고을의 필사본'],['outside','나루에 온 장부']].map(([place,label])=>{
      const clues=report.visible.filter(c=>c.place===place);
      const btn=report.visit[place]?'<button class="rx-scoutbutton" '+(S.gold<report.fee?'disabled':'')+' onclick="Rx.reconfirm(&quot;'+place+'&quot;)">기록 확인 · '+(report.fee?report.fee+'냥':'무료')+'</button>':'';
      return '<section class="rx-outpost"><b>'+label+'</b><p>'+((clues.map(c=>c.text).join(' '))||'두 번째 장이 도착하지 않았습니다.')+'</p>'+btn+'</section>';
    }).join('');
    const options=ordered?'':rank.slice(0,4).map(r=>'<button class="rx-compare" aria-pressed="'+(selected===r.name)+'" onclick="Rx.writeDraft(&quot;base&quot;,&quot;'+r.name+'&quot;)"><b>'+esc(r.name)+'</b><small>'+r.matched.map(esc).join(' · ')+'</small></button>').join('');
    const cmp=ownsBook('future')?'<button class="rx-scoutbutton" onclick="RxLibrary.open(&quot;guide&quot;)">대조방 · '+esc(draft.guide||'원방 단독')+'</button>':'';
    const follow=report.follow&&!supported(rank,report)?'<button class="rx-scoutbutton" '+(S.gold<report.fee?'disabled':'')+' onclick="Rx.followClue()">추가 기록 1건 · '+report.fee+'냥</button>':'';
    return '<div class="rx-intel"><div class="rx-rankhead"><b>'+headline+'</b></div><p class="rx-unresolved">'+explanation+'</p><div class="rx-reports">'+reports+'</div>'+follow+
      (options?'<div class="rx-rankhead"><b>확인한 기록과 겹치는 원방</b></div><div class="rx-comparisons">'+options+'</div>':'')+
      '<div class="rx-pickrow"><div><b>봉인할 원방</b><button id="rxBaseChoice" class="rx-scoutbutton" onclick="RxLibrary.open(&quot;base&quot;)">'+esc(selected||'원방 검색')+'</button></div><div>'+esc(selected?forecastLabel(estimate(selected,draft.guide,report)):'미선택')+'</div></div>'+cmp+
      '<button class="rx-commit" '+(selected?'':'disabled')+' onclick="Rx.lockFormula()">이 처방으로 결정 ▸</button></div>';
  }
  function intelPanel(){
    const report=scoutReport(),draft=draftFields(),rank=rankCandidates(report);
    if(report.archive)return archiveIntel(report,draft,rank);
    const chosen=draft.base,entry=RxEvidence.data[chosen],pred=chosen?estimate(chosen,draft.guide,report):null;
    const places=[['neighbor','옆 고을에서 온 서찰'],['outside','성 밖 나루의 전갈']];
    const guiding={'음식·배변':'입맛·메스꺼움·배변 중 무엇이 달라졌나?', '밤의 불편':'잠들지 못했나, 자는 동안 땀이 났나?'};
    const placeCards=places.map(([key,label])=>{
      const seen=report.visible.filter(c=>c.place===key);
      const words=seen.length?seen.map(c=>c.text).join(' '):'길이 끊겨 증후를 적은 뒷장이 닿지 않았습니다.';
      const broad=seen.find(c=>c.possible);
      const hint=broad&&(guiding[broad.id]||'구체적으로 어떤 증후를 보았나?');
      const asked=!!S.day.scoutNotes?.[key];
      const fee=report.fee?report.fee+'냥':'무료';
      const action=report.visit[key]?'<small class="rx-probe-hint">'+(hint||'빠진 관찰을 한 가지 더 물어볼 수 있습니다.')+'</small><button type="button" class="rx-scoutbutton" '+(S.gold<report.fee?'disabled':'')+' onclick="Rx.reconfirm(&quot;'+key+'&quot;)">'+(key==='neighbor'?'고을에':'나루에')+' 묻기 · '+fee+'</button>':asked?'<small class="rx-probe-hint">회신 도착</small>':'';
      return '<section class="rx-outpost"><b>'+label+'</b><p>'+words+'</p>'+action+'</section>';
    }).join('');
    const span=e=>e.low===e.high?e.low+'점':e.low+'–'+e.high+'점';
    const exact=new Set(report.visible.filter(c=>!c.possible).map(c=>c.id)).size;
    const label=n=>RxEvidence.data[n].summary;
    function candidate(e){
      return '<button type="button" class="rx-compare" aria-pressed="'+(e.name===chosen)+'" onclick="Rx.writeDraft(&quot;base&quot;,&quot;'+e.name+'&quot;)"><b>'+e.name+' <em>'+span(e)+'</em></b><small>'+label(e.name)+'</small><span>직접 확인 · '+e.matched.join(' · ')+'</span></button>';
    }
    const head=rank.length?supported(rank,report)?'확인된 증후에 가장 가까운 원방 · '+rank[0].name:'감별 보류 · 확인된 증후와 겹치는 원방':'감별 보류 · 구체적인 증후가 필요합니다';
    const extra=report.follow&&!supported(rank,report)?'<button class="rx-scoutbutton" '+(S.gold<report.fee?'disabled':'')+' onclick="Rx.followClue()">'+(report.follow.place==='neighbor'?'고을':'나루')+' 회신 보충 · 관찰 1건 · '+report.fee+'냥</button>':'';
    const body=rank.length?'<div class="rx-comparisons">'+rank.slice(0,3).map(candidate).join('')+'</div>'+(rank.length>3?'<details class="rx-readkey"><summary>다른 대조 후보 '+(rank.length-3)+'종</summary><div class="rx-comparisons">'+rank.slice(3).map(candidate).join('')+'</div></details>':''):
      '<p class="rx-unresolved">전해진 소문의 범위만으로는 원방을 가를 수 없습니다. 한 곳에 먼저 물으면 구체적인 관찰 한 건을 무료로 확인합니다.</p>';
    const compareControl=ownsBook('future')||draft.guide?'<div class="rxc-inline"><button type="button" onclick="RxLibrary.open(&quot;guide&quot;)">대조방 · '+(draft.guide||'별표에서 선택')+'</button>'+(draft.guide?'<button type="button" onclick="Rx.writeDraft(&quot;guide&quot;,null)">대조 해제</button>':'')+'</div><p>게임 전투 조응은 원방 82%, 대조방 18%를 반영합니다. 전탕에는 원방의 게임 재료를 씁니다.</p>':'<p>미래 100방 지침서를 얻으면 별표 수재 처방 중 한 가지를 대조방으로 고를 수 있습니다.</p>';
    const sourceInfo=entry?entry.sources.map(id=>RxEvidence.sources[id]).map(src=>'<a href="'+src.url+'" target="_blank" rel="noopener noreferrer">'+src.title+' ↗</a>').join(' · '):'';
    const missed=entry?report.visible.filter(c=>!c.possible&&!entry.features.includes(c.id)).map(c=>c.id):[];
    const reserve=!!(chosen&&!knownClinical.has(chosen));
    const detail=reserve?'<details class="rx-readkey"><summary>예비 군수 약첩 · 서고 기록</summary><p>이 원방은 오늘 증후의 감별 점수와 별도로 예비 약첩을 꾸립니다. 군영 표식의 기본 조응은 65점입니다.</p><button class="rx-scoutbutton" onclick="Rx.openCodex(&quot;'+chosen+'&quot;)">본초도감 보기</button>'+compareControl+'</details>':entry?'<details class="rx-readkey"><summary>선택한 처방의 근거 · 대조방</summary><p><b>'+chosen+' · '+entry.pattern+'</b><br>'+entry.key+'<br>'+label(chosen)+'</p><p>'+sourceInfo+'</p><p>직접 일치 '+(pred.matched.join(' · ')||'없음')+' / 계통만 겹침 '+(pred.partial.join(' · ')||'없음')+' / 다른 관찰 '+(missed.join(' · ')||'없음')+'</p><button class="rx-scoutbutton" onclick="Rx.openCodex(&quot;'+chosen+'&quot;)">본초도감에서 원문 보기 ›</button>'+compareControl+'<p>예상 조응은 아직 읽지 못한 관찰까지 고려한 전투 점수 구간입니다. 40점 미만은 전투에서 역류합니다.</p></details>':'';
    return '<div class="rx-intel"><div class="rx-reports">'+placeCards+'</div><div class="rx-reads"><span>직접 확인 '+exact+'건 · 파발 신뢰 '+report.clarity+'%'+(report.modifier?' · '+report.weather+' '+(report.modifier>0?'+':'')+report.modifier+'%p':'')+'</span></div>'+
      '<div class="rx-rankhead"><b>'+head+'</b>'+(rank.length?'<small>전투 조응 범위</small>':'')+'</div>'+body+extra+
      '<div class="rx-pickrow"><div class="rxc-pick"><b>고른 처방</b><button type="button" id="rxBaseChoice" aria-label="원방 검색하여 선택" onclick="RxLibrary.open(&quot;base&quot;)">'+(chosen||'처방 직접 찾기')+'</button></div><div><b>'+(pred?forecastLabel(pred):'미선택')+'</b><small>'+(chosen?stances[draft.guide||chosen]+' 진형':'첩보를 보고 직접 결정')+'</small></div></div>'+detail+
      '<button class="rx-commit" '+(chosen?'':'disabled')+' onclick="Rx.lockFormula()">이 처방으로 결정 ▸</button><small class="rx-fiction">보고는 문헌의 증후를 각색한 가상 사례입니다. 조응은 주술귀 전투 점수입니다.</small></div>';
  }
  function codex(name){
    const all=S.meta.rxCodex;
    return all[name]||(all[name]={seen:false,brewed:0,fed:0});
  }
  function unlocked(name){
    const i=nameIndex.get(name);
    return i!==undefined&&(S.day?.formula?.base===name || i<3+Economy.level('library')*2 || S.meta.rxCodex[name]?.seen===true || (S.meta.rxCodex[name]?.brewed||0)>0);
  }
  function has(name){
    return !!data[name]&&!data[name].referenceOnly&&Object.entries(materialCost(name)).every(([herb,n])=>(S.inventory[herb]||0)>=n);
  }
  function brewTime(){return Math.max(1.2,4.8/(1+Roster.mod('brewSpeed')+.08*Math.sqrt(Economy.level('brew'))));}
  function brewMultiplier(){return Math.max(.3,Number(typeof DayClimate!=='undefined'?DayClimate.current()?.brew:1)||1);}
  function recipeFor(name){return S.day?.formula?.base===name?{...S.day.formula}:null;}
  function planned(name){return !S.day?.formula||S.day.formula.base===name;}
  function batchList(name){return S.rx.batches[name]||(S.rx.batches[name]=[]);}
  function standardCount(name){
    const tagged=(S.rx.batches[name]||[]).reduce((sum,b)=>sum+b.n,0);
    return Math.max(0,(S.rx.stock[name]||0)-tagged);
  }
  function sameBatch(a,b){return a?.base===b?.base&&a?.guide===b?.guide&&a?.score===b?.score&&a?.refined===b?.refined&&a?.materialVariant===b?.materialVariant;}
  function storeDose(name,batch){
    const queue=batchList(name),old=standardCount(name);
    if(old>0)queue.unshift({n:old,batch:null});
    const end=queue[queue.length-1];
    if(end&&sameBatch(end.batch,batch))end.n++;
    else queue.push({n:1,batch:batch||null});
    S.rx.stock[name]=(S.rx.stock[name]||0)+1;
  }
  function nextDose(name){
    if(!(S.rx.stock[name]>0)||standardCount(name)>0)return null;
    return (S.rx.batches[name]||[])[0]?.batch||null;
  }
  function useDose(name){
    const batch=nextDose(name),q=S.rx.batches[name]||[];
    if(standardCount(name)===0&&q.length){q[0].n--;if(q[0].n<=0)q.shift();}
    S.rx.stock[name]--;
    return batch;
  }
  const refineFee=8;
  function canRefine(name){return canBrew()&&S.rx.stock[name]>0&&!nextDose(name)?.refined&&S.gold>=refineFee&&(S.inventory['감초']||0)>=1;}
  function refine(name=S.rx.selected){
    if(!data[name]||!canRefine(name))return false;
    const before=useDose(name), q=before||{base:name,guide:null,score:70,stance:'',day:S.wave};
    const improved={...q,score:Math.min(100,q.score+12),refined:true};
    // Return the processed dose to the head, where the following "give" action takes it.
    const queue=batchList(name),old=standardCount(name);
    if(old>0)queue.unshift({n:old,batch:null});
    queue.unshift({n:1,batch:improved});S.rx.stock[name]++;
    S.gold-=refineFee;S.inventory['감초']--;
    sfx('brew');toast(name+' '+verbs(name).refine+' · 조응 '+improved.score+'점, 약효 3초 연장');refresh();
    return true;
  }
  function start(name,notify=true){
    if(!canBrew()||!planned(name)||!data[name]||!unlocked(name)||!has(name)||S.rx.jobs.length>=slots())return false;
    for(const [herb,n] of Object.entries(materialCost(name)))S.inventory[herb]-=n;
    const limit=brewTime();
    const fuel=Math.min(S.day.brewCredit||0,Math.max(0,limit-1));
    S.day.brewCredit=Math.max(0,(S.day.brewCredit||0)-fuel);
    S.rx.jobs.push({name,left:limit-fuel,total:limit,batch:recipeFor(name)});
    if(notify){sfx('brew');toast(name+' '+verbs(name).make+' 시작');}
    return true;
  }
  // Night dosing brews straight from the cabinet: no kettle queue, same recipe and batch record.
  function instant(name){
    if(!data[name]||!unlocked(name)||!has(name))return false;
    for(const [herb,n] of Object.entries(materialCost(name)))S.inventory[herb]-=n;
    storeDose(name,recipeFor(name));codex(name).brewed++;
    return true;
  }
  function strength(){return 1+Roster.bonus('의술');}
  function effectDefaults(){return {damage:1,rate:1,defense:1,pierce:0,pierceTargets:0,splash:0,resist:0,regen:0,color:null,purge:false,kind:'',matched:false};}
  function effects(u,enemy){
    const out=effectDefaults();
    const b=u?.rxBuff, d=data[b?.name];
    if(!d||!(b.left>0))return out;
    const dose=b.batch,scalar=dose?(.44+.0078*dose.score+(dose.refined?.08:0)):1;
    if(dose&&dose.score<40){
      out.damage=.78;out.rate=.82;out.defense=1.1;out.kind='backlash';out.color='#c97980';return out;
    }
    const power=strength()*scalar;
    const weak=!!enemy && (enemy.rx===d.name || enemy.secondaryRx===d.name || (Array.isArray(enemy.rxs)&&enemy.rxs.includes(d.name)));
    const build=builds[d.kind];
    const combo=build && Roster.heroes[u.type]?.tags.includes(build.job) && (Roster.synergies()[build.job]||0)>=build.count;
    out.matched=!!weak;out.color=d.color;out.kind=d.kind;out.damage=1+power*(weak ? .55 : .09);
    switch(d.kind){
      case 'pierce': out.pierce=Math.min(.95,.48*power);out.pierceTargets=combo?2:0;break;
      case 'vigor': out.regen=3.4*power;out.defense=combo ? .63 : .85;break;
      case 'wind': out.resist=.78;out.rate=1+.2*power;break;
      case 'qi': out.regen=(combo?5:2)*power;out.rate=1+(combo ? .38 : .21)*power;break;
      case 'shield': out.regen=2.5*power;out.defense=.90;break;
      case 'clear': out.purge=true;out.resist=.82;break;
      case 'earth': out.resist=.67;out.splash=(combo?72:44)*power;break;
      case 'flame': out.purge=!!combo;out.resist=.77;out.defense=weak ? .62 : .84;out.splash=combo?60*power:0;break;
      case 'dream': out.resist=.85;out.rate=1+.14*power;break;
      case 'warm': out.resist=.78;out.defense=.68;break;
      case 'veil': out.resist=.62;out.splash=26*power;break;
      case 'vigil': out.regen=2.2*power;if(u.hp<Roster.stats(u).hp*.5)out.rate+=.27*power;break;
      case 'dispel': out.purge=true;out.pierce=.34;break;
      case 'passage': out.pierceTargets=1;out.pierce=.17*power;break;
      case 'granary': out.regen=3.8*power;out.defense=.86;break;
      case 'bastion': out.resist=.45;out.defense=(u.slot%3===2?.67:.85);break;
      case 'cadence': out.regen=1.8*power;if(S.phase==='combat'&&S.battle.elapsed>=8)out.rate+=.28*power;break;
      case 'moon': out.pierce=Math.min(.90,.33*power);if(enemy?.shield>0)out.damage*=1+.22*power;break;
    }
    if(dose){
      out.resist=Math.min(.96,out.resist*scalar);
      out.defense=1+(out.defense-1)*scalar;
      if(dose.stance==='공세')out.damage*=1+.12*scalar;
      if(dose.stance==='기동')out.rate*=1+.10*scalar;
      if(dose.stance==='수비')out.defense*=1-.12*scalar;
    }
    return out;
  }
  function validCounter(u,name){const b=u?.rxBuff;return !!(b?.left>0&&b.name===name&&(!b.batch||b.batch.score>=40));}
  function autoTarget(name){
    const d=data[name], build=builds[d.kind];
    const field=group().filter(u=>u.hp>0);
    function score(u){
      const hp=Math.max(1,Roster.stats(u).hp);
      const already=u.rxBuff?.name===name ? 5+Math.min(1,u.rxBuff.left/15):0;
      const overwrite=(u.rxBuff?.left>0&&u.rxBuff.name!==name) ? .3 : 0;
      const affinity=build && Roster.heroes[u.type].tags.includes(build.job) ? .45 : 0;
      return 1-u.hp/hp-already-overwrite+affinity;
    }
    return field.reduce((best,u)=>(!best||score(u)>score(best))?u:best,null);
  }
  function target(name){
    return group().find(u=>u.uid===S.rx.target && u.hp>0)||autoTarget(name);
  }
  function give(name,who,notify=true){
    const u=typeof who==='object'?who:S.units.find(it=>it.uid===who);
    if(!canGive()||!data[name]||!isField(u)||!(u.hp>0)||(S.rx.stock[name]||0)<1)return false;
    const d=data[name],batch=useDose(name), bad=batch&&batch.score<40;
    const duration=(bad?11:14)*(1+Roster.mod('buffTime')+Economy.studyBonus(name)+.035*Math.sqrt(Economy.level('library')))+(batch?.refined?3:0);
    if(S.rx.assigned===name)S.rx.assigned=null;
    u.rxBuff={name,left:duration,total:duration,batch,route:verbs(name).route};
    const hp=Roster.stats(u).hp;
    const power=bad?0:strength()*(batch?(.44+.0078*batch.score+(batch.refined?.08:0)):1);
    u.rxShield=d.kind==='shield'?Math.round(hp*.36*power):0;
    // A dose given while the name is struck out reaches the soldier only when the name is back (erase in arts.js).
    if(d.kind==='vigor'&&!(u._blank>0))u.hp=Math.min(hp,u.hp+.22*hp*power);
    if(!bad&&d.kind==='clear')u._slow=0;
    const log=codex(name);
    if(verbs(name).route==='oral'){
      log.fed++;
      if(S.day)S.day.dosesFed=(S.day.dosesFed||0)+1;
      Journey.signal('dose',{name,score:batch?.score,day:batch?.day});
    }else log.applied=(log.applied||0)+1;
    Campaign.onDose();Roster.relicDose(u);
    if(notify){sfx('brew');toast(Roster.heroes[u.type].name+' · '+(bad?'약기 역류':d.effect)+(batch?' · '+batchLabel(batch):''));}
    return true;
  }
  function quick(){
    if(!canGive())return false;
    const n=current(),r=S.rx,t=target(n);
    if((r.stock[n]||0)>0&&t){const ok=give(n,t);refresh();return ok;}
    if(r.jobs.some(j=>j.name===n))return false;
    const ok=start(n);
    if(!ok)toast(r.jobs.length>=slots()?'탕기가 사용 중입니다.':'약장에 필요한 재료를 모아 주세요.');
    refresh();return ok;
  }
  function onCombo(depth){
    if(depth!==5)return;
    if(S.day?.stage==='harvest'){S.day.brewCredit=Math.min(8,(S.day.brewCredit||0)+2.5);return;}
    for(const j of S.rx.jobs)j.left=Math.max(.01,j.left-2.5);
  }
  function step(dt){
    if(!(dt>0))return;
    const r=S.rx;
    const n=current();
    if(S.phase==='combat'){
      codex(n).seen=true;
      for(const e of S.battle?.enemies||[]){
        if(data[e.rx])codex(e.rx).seen=true;
        for(const secondary of e.rxs||[])if(data[secondary])codex(secondary).seen=true;
      }
    }
    if(r.jobs.length){
      const heat=dt*brewMultiplier();
      for(const job of r.jobs)job.left-=heat;
      const done=r.jobs.filter(job=>job.left<=0).sort((a,b)=>a.left-b.left);
      if(done.length){
        r.jobs=r.jobs.filter(job=>job.left>0);
        for(const job of done){
          storeDose(job.name,job.batch);codex(job.name).brewed++;
          if(S.mode==='manual'){toast(job.name+' 완성 · 영웅에게 '+verbs(job.name).use+'하세요.');sfx('brew');}
        }
      }
    }
    if(S.phase==='combat')for(const u of group()){
      if(!u.rxBuff)continue;
      const active=Math.min(dt,u.rxBuff.left);
      if(u.hp>0&&active>0){
        const regen=effects(u,null).regen;
        if(regen&&!(u._blank>0))u.hp=Math.min(Roster.stats(u).hp,u.hp+regen*active);
      }
      u.rxBuff.left-=dt;
      if(u.rxBuff.left<=0){u.rxBuff=null;u.rxShield=0;}
    }
    if(S.mode==='manual'||!canGive())return;
    r.autoClock-=dt;
    if(r.autoClock>0)return;
    r.autoClock=.75;
    const u=autoTarget(n);
    if(!u || u.rxBuff?.name===n&&u.rxBuff.left>3)return;
    if(r.stock[n]>0){if((nextDose(n)?.score??100)>=40)give(n,u,false);return;}
    if(!r.jobs.some(j=>j.name===n))start(n,false);
  }
  function hud(){
    const z=S.phase==='prep'?{name:'야간 미확인',trait:'정찰 기록을 대조하세요.'}:info(),n=current(),d=data[n],r=S.rx;
    if(!d)return {name:'원방 미선택',ghost:'야간 미확인',trait:'정찰 기록을 대조하세요.',ingredients:[],effect:'구체적인 증후를 확인하세요.',progress:0,remaining:0,ready:0,canAct:false,action:'원방 미선택'};
    const j=r.jobs.find(j=>j.name===n), t=target(n);
    const ready=r.stock[n]||0;
    return {name:n,ghost:z.name||d.ghost,trait:z.trait||d.lore,ingredients:Object.entries(materialCost(n)).map(([name,need])=>({name,need,owned:S.inventory[name]||0})),effect:d.effect, sync:nextDose(n)||recipeFor(n),
      progress:j?sat(1-j.left/j.total,0,1):0,remaining:j?Math.ceil(j.left):0,ready,active:group().filter(u=>u.rxBuff?.left>0).length,
      action:ready?verbs(n).use+'하기':j?verbs(n).make+' '+Math.ceil(j.left)+'초':verbs(n).make+' 시작',canAct:!!(canGive()&&ready&&t || canBrew()&&!j&&has(n)&&unlocked(n)&&r.jobs.length<slots())};
  }
  const descriptions={
    pierce:'갑주의 방어력을 48% 무시합니다.',vigor:'최대 체력의 22%를 즉시 회복하고 초마다 체력을 되찾습니다.',
    wind:'둔화를 견디고 공격 속도가 20% 오릅니다.',qi:'공격 속도가 21% 오르고 체력을 서서히 회복합니다.',
    shield:'최대 체력의 36%만큼 보호막을 얻고 체력을 재생합니다.',clear:'둔화를 즉시 풀고 상태 저항을 얻습니다.',
    earth:'방해 저항과 작은 범위 공격을 얻습니다.',flame:'화열귀를 상대로 받는 피해가 줄고 방해 저항을 얻습니다.',
    dream:'혼란에 저항하고 공격 속도가 14% 오릅니다.',warm:'방해에 저항하고 받는 피해가 32% 줄어듭니다.',
    veil:'방해에 저항하고 타격 시 주변 적에게도 피해를 줍니다.',vigil:'체력을 재생합니다. 체력이 절반 미만이면 공격 속도도 오릅니다.',
    dispel:'타격한 적의 가속을 끊고 방어막을 추가로 깎습니다.',passage:'같은 줄 뒤쪽의 적 한 마리까지 관통합니다.',
    granary:'받는 피해가 감소하고 전투 중 체력이 회복됩니다.',bastion:'방해를 견딥니다. 전열에서 받는 피해 감소 효과가 가장 큽니다.',
    cadence:'체력을 재생하고 야간 전투 시작 8초 뒤부터 공격 속도가 오릅니다.',moon:'갑주를 일부 관통하고 방어막이 남은 적에게 추가 피해를 줍니다.'
  };
  const comboDescriptions={pierce:'후속 적 두 명을 관통',vigor:'받는 피해 추가 감소',flame:'정화와 넓은 범위 타격',earth:'공격 반경 대폭 확대',qi:'공격 속도와 재생 추가 증가'};
  function kettle(active=false){
    return '<svg viewBox="0 0 80 66" class="rx-kettle '+(active?'rx-hot':'')+'" aria-hidden="true"><ellipse cx="40" cy="59" rx="26" ry="4" fill="#151f1b" opacity=".55"/><g fill="none" stroke="#d6d9ac" stroke-linecap="round" opacity=".68" stroke-width="2"><path class="rx-steam" d="M32 24q-7-5 0-9t-1-9"/><path class="rx-steam" d="M43 22q5-5-1-10t1-10"/></g><path d="M16 56q4-10 9-14l35 3 6 13-10 1-3-5-23 1-4 4z" fill="#413b2a" stroke="#b59c67"/><path d="M29 52q7-1 9-8 1 6 5 5l3-7q2 7 6 10z" fill="#e08e4b"/><path d="M24 30l-9-5-5-1 8 10 9 3m29-9q14-10 13-2c-1 7-8 10-13 10" stroke="#b4ac82" fill="#425445" stroke-width="2"/><path d="M21 28q-4 7 2 15 6 10 24 8 17-1 17-15l-4-9z" fill="#506457" stroke="#bac29c" stroke-width="1.7"/><path d="M28 33q-2 7 3 11m5 1 3 1" stroke="#beccb0" fill="none" opacity=".58"/><path d="M21 29q4-7 16-8v-4q0-2 4-2t4 2v4q14 1 17 7-20 6-41 1z" fill="#364a3a" stroke="#b5bd94" stroke-width="1.7"/><path d="M28 27q13 2 29-1" stroke="#818f74" fill="none"/></svg>';
  }
  function buttons(type,selected){
    const mode=type==='brew'?'brew':'browse';
    return '<div class="rxc-launch"><button type="button" onclick="RxLibrary.open(&quot;'+mode+'&quot;)">전체 처방 검색</button>'+RxLibrary.readButton(selected,'판본·제제 대조')+'</div>';
  }
  const styles=`<style>
  .rx-pane{color:#e8dbc0;font-size:13px;line-height:1.55}.rx-pane p{margin:5px 0 9px}.rx-pane strong{color:#eadfc7}.rx-pane a{color:#d7ba7c;text-decoration:underline;text-underline-offset:3px}
  .rx-pane button{cursor:pointer;border:1px solid #604333;color:#e8dabe;background:#44291d;padding:7px 11px;border-radius:5px;font:inherit;line-height:1.3}.rx-pane button:hover{border-color:#998a64}.rx-pane button:disabled{opacity:.46;cursor:default}.rx-pane button[aria-pressed=true]{color:#ead4a2;border-color:#9d895e;background:#533729}
  .rx-entry,.rx-queue{padding:11px 12px;background:#3a2319;border:1px solid #553b2e;border-radius:6px;margin:7px 0 10px}.rx-entry h3{font-family:serif;font-size:22px;line-height:1.2;margin:0;color:#eddfbd}.rx-caption{color:#c0ab8c;font-size:11px;letter-spacing:.025em}.rx-headrow,.rx-actions,.rx-quantities,.rx-lister,.rx-menubar{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.rx-headrow{justify-content:space-between}.rx-lister{margin:7px 0 10px;gap:4px}.rx-lister button{font-size:12px;padding:6px 8px}.rx-quantities span{padding:4px 7px;border:1px solid #674633;border-radius:4px;color:#e1d2b4;background:#46291c}.rx-quantities .rx-low{color:#efa997;border-color:#65443b}.rx-actionzone{display:flex;align-items:center;justify-content:space-between;gap:9px;margin-top:8px}.rx-target{width:100%;margin:5px 0 0;font:inherit;padding:7px;background:#372117;border:1px solid #755844;color:#e2dcc6;border-radius:4px}.rx-kettle{width:56px;height:46px;flex:0 0 auto}.rx-hot .rx-steam{animation:rxSteam 1.4s ease-in-out infinite alternate}.rx-hot .rx-steam+.rx-steam{animation-delay:-.75s}@keyframes rxSteam{from{opacity:.25;transform:translateY(2px)}to{opacity:.88;transform:translateY(-2px)}}.rx-progress{height:5px;background:#50372b;border-radius:6px;overflow:hidden;margin:3px 0}.rx-progress i{display:block;height:100%;background:#aba365}.rx-source{border-top:1px solid #604536;padding-top:7px!important;color:#c6b69c}.rx-pane table{font-size:12px;border-collapse:collapse;width:100%;margin:6px 0}.rx-pane td{padding:3px 5px;border-bottom:1px solid #573b2d}.rx-pane td:nth-child(even){text-align:right;color:#cfbc90}.rx-entry .rx-prime{background:#bea260;color:#301c14;border-color:#c6ac72;font-weight:bold}.rx-muted{color:#c2b197}.rx-spin{color:#dfc990}.rx-listlabel{margin-top:8px;font-size:12px;color:#bea988}
  </style>`;
  let bookName=names[0];
  function selection(n){
    const options=group().filter(u=>u.hp>0).map(u=>'<option value="'+u.uid+'" '+(S.rx.target===u.uid?' selected':'')+'>'+Roster.heroes[u.type].name+' '+u.star+'성 · '+(Math.floor(u.slot/3)+1)+'행 '+(u.slot%3+1)+'열'+(u.rxBuff?.left>0?' · '+u.rxBuff.name+(u.rxBuff.batch?' '+u.rxBuff.batch.score+'%':''):'')+'</option>');
    return '<label class="rx-caption">'+verbs(n).use+' 대상<select class="rx-target" onchange="Rx.act(\'target\',this.value)"><option value="0" '+(!S.rx.target?'selected':'')+'>자동 배정 · 직업과 체력 우선</option>'+options.join('')+'</select></label>';
  }
  function brewContent(){
    const r=S.rx,n=r.selected,d=data[n],targetUnit=target(n);
    const v=verbs(n);
    const portions=Object.entries(materialCost(n)).map(([herb,need])=>'<span class="'+((S.inventory[herb]||0)<need?'rx-low':'')+'">'+herb+' <b>'+(S.inventory[herb]||0)+'</b> / '+need+'</span>').join('');
    const slotsNow=slots(), brewOkay=canBrew()&&planned(n)&&has(n)&&unlocked(n)&&r.jobs.length<slotsNow;
    const batch=recipeFor(n), serving=nextDose(n);
    const brewForecast=batch?forecastLabel(batch):planned(n)?'표준 약첩':'다음 정찰에서 원방 선택';
    const stockForecast=r.stock[n]>0?batchLabel(serving)+(serving?' · '+qualityNote(serving):''):'';
    const fuel=S.day?.brewCredit||0;
    const multiplier=brewMultiplier();
    const timing=(fuel>0?'오연쇄 초벌 땔감 '+fuel.toFixed(1)+'초 · ':'')+(multiplier!==1?'날씨에 따른 조제 속도 '+Math.round(multiplier*100)+'%':'');
    const currentBuild=builds[d.kind],buildNote=currentBuild?'<p class="rx-caption">'+currentBuild.job+' '+(Roster.synergies()[currentBuild.job]||0)+' / '+currentBuild.count+'종 · '+currentBuild.title+' — '+comboDescriptions[d.kind]+'</p>':'';
    const q=r.jobs.length?r.jobs.map(j=>'<div><div class="rx-headrow"><strong>'+j.name+'</strong><span>'+Math.max(0,j.left).toFixed(1)+'초</span></div><div class="rx-progress"><i style="width:'+Math.round(sat(1-j.left/j.total,0,1)*100)+'%"></i></div></div>').join(''):'<span class="rx-muted">빈 조제 자리</span>';
    const reason=!canBrew()?'약밭 수확을 마치면 새 약첩을 만들 수 있습니다.':!planned(n)?'오늘 봉인한 원방은 '+S.day.formula.base+'입니다. 이전에 완성한 '+n+'은 '+v.use+'하거나 강화할 수 있습니다.':!unlocked(n)?'본초서고를 강화하거나 해당 주술귀와 조우하면 해금됩니다.':!has(n)?'약밭 수확과 교역소 구매로 부족한 약재를 채울 수 있습니다.':'작업을 시작하면 자원이 한 번 차감됩니다.';
    const supplyLabel=d.barter?'약첩 조달에 낼 교환 물자':v.make+'에 드는 게임 자원';
    const supplyNote=d.barter?'아래 약재는 서고에 맡기는 교환 물자입니다. 서고가 이 원방의 약첩을 조달합니다.':'선택한 자료의 재료를 약재별 게임 단위로 소모합니다. 기록의 용량은 처방 총람에서 확인하세요.';
    return '<div class="rx-headrow"><strong>'+supplyLabel+'</strong><button '+(current()?'':'disabled')+' onclick="Rx.act(\'recommend\')">선택한 원방 보기</button></div><p class="rx-caption">'+supplyNote+'</p>'+buttons('brew',n)+
      '<section class="rx-entry"><div class="rx-headrow"><div><span class="rx-caption">'+d.ghost+' 대응</span><h3>'+n+'</h3></div>'+(v.route==='oral'?kettle(r.jobs.some(j=>j.name===n)):'<span class="daySeal">'+(v.route==='external'?'敷':v.route==='aromatic'?'香':'印')+'</span>')+'</div><p><span class="rx-caption">창작 전투 효과 · 실제 약효·복용 정보 아님</span><br><strong>'+d.effect+'</strong> · '+descriptions[d.kind]+'</p>'+buildNote+'<div class="rx-quantities">'+portions+'</div><p class="rx-caption">'+ArchivePlay.escape(materialLabel(n))+' · 게임 재료 '+Object.keys(materialCost(n)).length+'종</p><p class="rx-caption">'+reason+' '+timing+'</p><p class="rx-batchnote">'+v.make+' 예정 · '+brewForecast+'</p>'+
      selection(n)+'<div class="rx-actionzone"><span class="rx-caption">완성 약첩 <b>'+(r.stock[n]||0)+'</b></span><div class="rx-actions"><button '+(canGive()&&r.stock[n]>0&&targetUnit?'':'disabled')+' onclick="Rx.act(\'give\')">'+v.use+'하기</button><button class="rx-prime" '+(brewOkay?'':'disabled')+' onclick="Rx.act(\'start\')">'+v.make+' 시작</button></div></div>'+ (r.stock[n]>0?'<p class="rx-caption">먼저 쓸 약첩 · '+stockForecast+'</p><button '+(canRefine(n)?'':'disabled')+' onclick="Rx.refine()">'+v.refine+' · 감초 1, 8냥</button><p class="rx-caption">한 첩에 한 번 · 전투 조응 +12점(최대 100점), 약효 +3초</p>':'')+'</section>'+
      '<div class="rx-headrow"><strong>조제 자리 '+r.jobs.length+' / '+slotsNow+'</strong><span class="rx-caption">약첩 한 장 · 한 명 적용</span></div><div class="rx-queue">'+q+'</div><p class="rx-caption">약효 시간은 야간 전투에서 흐릅니다. 영웅마다 마지막에 적용한 약첩 하나가 적용됩니다. 대응 주술귀에게 추가 피해를 주며, 전투 조응 40점 미만은 역류합니다.</p>';
  }
  function campPanel(){
    const n=current(),r=S.rx,f=S.day?.formula,amount=r.stock[n]||0,j=r.jobs.find(x=>x.name===n);
    const v=verbs(n);
    const use=amount>0&&canGive()&&target(n), make=canBrew()&&unlocked(n)&&has(n)&&r.jobs.length<slots();
    const ingredients=Object.entries(materialCost(n)), missing=ingredients.filter(([h,k])=>(S.inventory[h]||0)<k);
    const portions=missing.length?'부족 '+missing.length+'/'+ingredients.length+'종 · '+missing.slice(0,4).map(([h,k])=>h+' '+(S.inventory[h]||0)+'/'+k).join(' · ')+(missing.length>4?' 외 '+(missing.length-4)+'종':''):'재료 '+ingredients.length+'종 확보';
    return '<div class="rx-camp"><div class="rx-camphead"><b>'+n+'</b><small>'+(amount?batchLabel(nextDose(n))+' · '+qualityNote(nextDose(n)):forecastLabel(f))+'</small></div><p>'+portions+' · 완성 '+amount+'첩'+(j?' · '+v.make+' 중':'')+'</p><div class="rx-campactions"><button '+(make?'':'disabled')+' onclick="Rx.act(&quot;startPlanned&quot;)">'+(v.route==='oral'?'약 달이기':v.make+'하기')+'</button><button '+(use?'':'disabled')+' onclick="Rx.act(&quot;givePlanned&quot;)">'+(v.route==='oral'?'영웅에게 먹이기':v.use+'하기')+'</button><button onclick="openPanel(&quot;brew&quot;)">자세히 ›</button></div></div>';
  }
  function foeTrait(name){return typeof Battle!=='undefined'?Battle.foes.find(f=>f.rx===name)?.trait||'':'';}
  function codexContent(){
    if(!MateriaCatalogue.base18.includes(bookName)){
      const key=bookName, e=MateriaCatalogue.get(key);
      return buttons('codex',key)+(e?'<h3>'+e.name+'</h3>'+RxLibrary.readButton(key,'소장 판본과 근거 열기'):'');
    }
    const n=bookName,d=data[n],x=d.reference, src=sources[x.source],c=S.meta.rxCodex[n]||{};
    const e=RxEvidence.data[n],m=e.modern;
    const refs=e.sources.map(id=>RxEvidence.sources[id]).map(link=>'<a target="_blank" rel="noopener noreferrer" href="'+link.url+'">'+link.title+' ↗</a>').join('<br>');
    const historical='<section class="rx-entry"><strong>전통 치법 · '+e.method+'</strong><p>'+e.summary+'</p><p>'+e.key+'</p><details><summary>대조 판본·근거</summary><p>'+e.ref+'</p><p>'+refs+'</p></details></section>';
    const modern=m?'<details class="rx-entry"><summary>현대 연구 · '+m.level+'</summary><p><b>'+m.title+'</b></p><p>'+m.finding+'</p><p>'+m.limit+'</p><a target="_blank" rel="noopener noreferrer" href="'+m.url+'">연구 원문 ↗</a></details>':'';
    const rows=[];
    for(let i=0;i<x.ingredients.length;i+=2){
      const cells=x.ingredients.slice(i,i+2).map(g=>'<td>'+g.name+'</td><td>'+g.amount+g.unit+'</td>').join('');
      rows.push('<tr>'+cells+(i+1===x.ingredients.length?'<td></td><td></td>':'')+'</tr>');
    }
    const seen=Object.values(S.meta.rxCodex).filter(e=>e.seen).length, brewed=Object.values(S.meta.rxCodex).filter(e=>e.brewed>0).length;
    return '<div class="rx-headrow"><strong>본초도감</strong><span class="rx-caption">주술귀 조우 '+seen+' / '+names.length+' · 전탕 '+brewed+' / '+names.length+'</span></div><p class="rx-caption">밤에 만난 주술귀와 달여 본 처방이 쌓이는 기록입니다. 약재 한 가지씩의 설명은 <button type="button" class="rx-linkish" onclick="StudyUI.open()">배움첩의 본초 칸</button>에서 봅니다.</p>'+buttons('codex',n)+'<section class="rx-entry"><span class="rx-caption">'+x.status+(x.number?' · 제'+x.number+'번':'')+'</span><h3>'+n+'</h3><p class="rx-muted">'+x.classic+(x.heading?' · 고시 표제 '+x.heading:'')+'</p><strong>문헌 구성</strong><table aria-label="문헌 구성 약재와 원문 용량"><tbody>'+rows.join('')+'</tbody></table>'+
      (x.added?'<p class="rx-caption">'+x.added+'</p>':'')+'<strong>문헌 적응증 요약</strong><p>'+x.indication+'</p><p class="rx-source">'+src.title+' <a target="_blank" rel="noopener noreferrer" href="'+src.url+'">원문 열기 ↗</a></p></section>'+
      historical+modern+'<div class="rx-entry"><span class="rx-caption">게임 속 약첩 · 창작 전투 효과</span><p><b>맞서는 주술귀</b> '+d.ghost+(foeTrait(n)?' ('+foeTrait(n)+')':'')+'</p><p><b>약첩의 전투 효과</b> '+d.effect+'</p><p>'+d.lore+'</p><p class="rx-caption">전탕 '+(c.brewed||0)+'회 · 영웅 복용 '+(c.fed||0)+'회</p></div><p class="rx-caption">도감은 문헌 기록을 제공합니다. 전투 효과와 퍼즐 수량은 창작 게임 규칙이며 실제 진료·조제와 무관합니다.</p>';
  }
  function panel(which='brew'){
    const section=which==='codex'?'codex':'brew';
    return styles+'<div class="rx-pane" data-section="'+section+'"><div class="rx-menubar"><button aria-pressed="'+(section==='brew')+'" onclick="Rx.act(\'viewBrew\')">전탕실</button><button aria-pressed="'+(section==='codex')+'" onclick="Rx.act(\'viewBook\')">본초도감</button></div><div class="rx-inner">'+(section==='codex'?codexContent():brewContent())+'</div></div>';
  }
  function updatePanel(){
    const p=document.querySelector('.rx-pane');
    if(!p||document.activeElement?.tagName==='SELECT')return;
    if(p.dataset.section==='brew'){
      const queue=p.querySelector('.rx-queue');
      const r=S.rx;
      function signature(){return r.jobs.map(j=>j.name).join(',')+'#'+Object.entries(r.stock).map(([n,count])=>n+'='+count).join(',')+'#'+Object.keys(materialCost(r.selected)).map(k=>S.inventory[k]||0).join(',');}
      const sig=signature();
      if(p.dataset.sig!==sig){p.dataset.sig=sig;p.querySelector('.rx-inner').innerHTML=brewContent();return;}
      if(queue&&r.jobs.length){
        [...queue.children].forEach((el,i)=>{const j=r.jobs[i];if(!j)return;const bar=el.querySelector('i'), remaining=el.querySelector('span');if(bar)bar.style.width=Math.round(sat(1-j.left/j.total,0,1)*100)+'%';if(remaining)remaining.textContent=Math.max(0,j.left).toFixed(1)+'초';});
      }
    }
  }
  function openCodex(name){if(!data[name])return;if(!MateriaCatalogue.base18.includes(name)){RxLibrary.open('browse',name);return;}bookName=name;openPanel('codex');}
  function act(action,arg){
    const r=S.rx;
    switch(action){
      case 'viewBrew': if(typeof openPanel==='function'){openPanel('brew');return;}break;
      case 'viewBook': RxLibrary.open('browse');return;
      case 'pick':if(names[arg])r.selected=names[arg];break;
      case 'book':if(names[arg])bookName=names[arg];break;
      case 'recommend':if(data[current()])r.selected=current();break;
      case 'target':r.target=Number(arg)||0;break;
      case 'startPlanned':start(current());break;
      case 'givePlanned':give(current(),target(current()));break;
      case 'give':give(r.selected,target(r.selected));break;
      case 'start':start(r.selected);break;
    }
    refresh();
  }
  return {data,sources,verbs,materialRef,materialCost,pickMaterials,materialLabel,openCodex,canCommission,commission,entrust,untouched,bookDefs,bookPanel,ownsBook,acquireBook,buyBook,estimate,rankCandidates,supported,clinicalDebrief,forecastLabel,init,step,start,give,quick,onCombo,hud,panel,updatePanel,act,effects,current,hasDraft,unlocked,has,kettle,autoTarget,scoutReport,intelPanel,campPanel,writeDraft,reconfirm,followClue,lockFormula,scoreFormula,qualityNote,batchLabel,nextDose,refine,canRefine,validCounter,canBrew,canGive,instant,isField};
})();

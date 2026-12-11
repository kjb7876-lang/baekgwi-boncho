/* Search and reference reader for the herb shop's offline formula collection. */
const RxLibrary=(()=>{
  'use strict';
  const C=MateriaCatalogue, perPage=12, productLimit=12;
  const indices=new Map(C.entries.map((e,i)=>[e.key,i]));
  const names={all:'전체',official:'고시 100방',classic:'방약합편',product:'제제'};
  if(C.entries.some(e=>e.common?.length))names.common='표준한약처방';
  if(C.entries.some(e=>e.insured?.length))names.insured='보험 기준처방';
  const counts=Object.fromEntries(Object.keys(names).map(k=>[k,C.search('',k).length]));
  const labels={base:'봉인할 원방 찾기',guide:'전술 대조방 찾기',brew:'전탕실 처방 찾기',study:'연구할 처방 찾기',browse:'처방 찾기'};
  const expert=new Set(C.base18);
  const classicCount=C.entries.reduce((sum,e)=>sum+(e.editions?.length||0),0);
  const standardCount=C.entries.reduce((sum,e)=>sum+(e.common?.length||0),0);
  let pending=null,view=null;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function link(url,title){
    if(!/^https?:\/\//i.test(String(url||'')))return '';
    return '<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(title)+'</a>';
  }
  function properties(e){
    const a=[];
    if(e.official)a.push('고시 '+e.official.number+'번');
    if(e.editions?.length)a.push('방약합편');
    if(e.products?.length||e.productSources?.length)a.push('한약제제');
    if(e.common?.length)a.push('표준한약처방');
    if(e.insured?.length)a.push('보험 기준처방');
    if(!a.length&&expert.has(e.key))a.push('고전 대조');
    if(!IngredientStock.forms(e.key).length)a.push('구성 미확인 · 참고 전용');
    return a;
  }
  function newView(mode,key){
    return {mode,scope:mode==='guide'?'official':'all',query:'',page:0,index:indices.get(key)??null,productPage:0,scroll:0,results:null,items:false,field:'name',queries:{name:'',indication:''}};
  }
  function open(mode='browse',key=null){
    const next=newView(labels[mode]?mode:'browse',key);
    if(activePanel==='catalogue'){view=next;redraw(true);return;}
    pending=next;openPanel('catalogue');pending=null;
  }
  function panel(){
    view=pending||newView('browse');return markup();
  }
  function results(){
    if(!view.results)view.results=view.field==='indication'?C.searchIndications(view.query.trim(),view.scope):view.items?C.lookupProducts(view.query.trim()):C.search(view.query.trim(),view.scope);
    return view.results;
  }
  function variantButton(key,id){return view.mode==='guide'||view.mode==='study'?'':IngredientView.variantButton(key,id);}
  function itemComposition(row){
    if(!row.ingredientText)return '';
    return '<details class="rxc-itemfacts"><summary>허가 주성분 표기</summary><p>'+esc(row.ingredientText)+'</p>'+variantButton(row.key,'product-'+row.id)+'</details>';
  }
  function itemRow(p){
    const pick=indices.get(p.key);
    return '<li class="rxc-item"><strong>'+esc(p.name)+'</strong><small>'+esc([p.company,p.form,p.permit,p.status,p.id].filter(Boolean).join(' · '))+'</small>'+
      (pick===undefined?'':'<button type="button" onclick="RxLibrary.choose('+pick+')">연결된 처방 보기</button>')+
      link(p.url,'식약처 품목 정보')+itemComposition(p)+'</li>';
  }
  function subTabs(){
    if(view.field==='indication'||view.scope!=='product'||C.productListHidden||!C.productIndex?.length)return '';
    return '<div class="rxc-subtabs" aria-label="제제 검색 범위"><button type="button" aria-pressed="'+(!view.items)+'" onclick="RxLibrary.items(false)">연결된 처방</button>'+
      '<button type="button" aria-pressed="'+view.items+'" onclick="RxLibrary.items(true)">허가·신고 품목 '+C.productIndex.length+'개</button></div>'+
      (view.items?'<p class="rxc-note">2026년 11월 29일 조회한 식약처의 정상·완제 ‘한약(생약)제제등’ 품목입니다. 생약제제와 단미제도 포함하며 현재 판매 여부는 별도입니다.</p>':'');
  }
  function items(on){
    if(view.field==='indication'||view.scope!=='product')return;
    view.items=!!on;view.page=0;view.results=null;updateResults();
  }
  function modeButtons(){
    return '<div class="rxc-subtabs" aria-label="검색 기준"><button type="button" aria-pressed="'+(view.field==='name')+'" onclick="RxLibrary.field(&quot;name&quot;)">이름·제품명</button><button type="button" aria-pressed="'+(view.field==='indication')+'" onclick="RxLibrary.field(&quot;indication&quot;)">주치·적응증</button></div>';
  }
  function field(which){
    if(!['name','indication'].includes(which)||which===view.field)return;
    view.queries[view.field]=view.query;view.field=which;
    view.query=view.queries[which]||'';view.page=0;view.items=false;view.results=null;
    if(which==='indication'&&!['all','official','classic','product'].includes(view.scope))view.scope='all';
    redraw(true);
  }
  function evidenceLine(e){
    return '<span class="rxc-evidence"><b>'+esc(e.label)+'</b><span>'+esc(e.text)+'</span></span>';
  }
  function list(){
    const matches=results(),pages=Math.max(1,Math.ceil(matches.length/perPage));
    view.page=Math.min(pages-1,Math.max(0,view.page));
    const page=matches.slice(view.page*perPage,(view.page+1)*perPage);
    const rows=page.map(match=>{
      if(view.items)return itemRow(match);
      const e=view.field==='indication'?match.entry:match;
      const id=indices.get(e.key),tags=properties(e);
      return '<li><button type="button" onclick="RxLibrary.choose('+id+')"><strong>'+esc(e.name)+'</strong>'+
        (e.hanja?'<small lang="zh">'+esc(e.hanja)+'</small>':'')+'<span>'+esc(tags.join(' · '))+'</span>'+
        (view.field==='indication'?evidenceLine(match.evidence[0])+(match.evidence.length>1?'<small>일치 기록 '+match.evidence.length+'건</small>':''):'')+'</button></li>';
    }).join('');
    const pager=pages>1?'<nav class="rxc-pages" aria-label="검색 결과 페이지"><button type="button" onclick="RxLibrary.page(-1)" '+(!view.page?'disabled':'')+'>이전</button><span>'+(view.page+1)+' / '+pages+'쪽</span><button type="button" onclick="RxLibrary.page(1)" '+(view.page+1===pages?'disabled':'')+'>다음</button></nav>':'';
    const coverage=view.scope==='classic'?'조선 후기 황도연·황필수의 방약합편에서 '+classicCount+'개 기록을 모았습니다. 1821년 이후 편찬된 책으로 게임에서는 미래 장서로 등장합니다.':view.scope==='common'?'표준한약처방 '+standardCount+'개 항목을 처방명 기준으로 묶었습니다.':'';
    return subTabs()+(coverage?'<p class="rxc-note">'+coverage+'</p>':'')+'<p class="rxc-total" aria-live="polite">'+(view.field==='indication'&&!view.query.trim()?'주치·적응증이 수록된 '+C.indicationCount(view.scope)+'방':(view.query?'검색 결과 ':'')+matches.length+(view.items?'품목':'방'))+(page.length?' · '+(view.page*perPage+1)+'–'+(view.page*perPage+page.length)+'번째':'')+'</p>'+
      (page.length?'<ul class="rxc-rows">'+rows+'</ul>':'<p class="rxc-empty">'+(view.field==='indication'&&!view.query.trim()?'찾을 증후나 주치의 표현을 입력하세요. 고시 적응증, 방약합편의 주치·용도, 대표 품목의 허가 문구를 찾아봅니다.':'일치하는 항목이 없습니다. 검색어를 짧게 바꾸거나 다른 출처에서 찾아보세요.')+'</p>')+pager;
  }
  function filterButtons(){
    const filters=view.mode==='guide'?['official']:view.field==='indication'?['all','official','classic','product'].filter(k=>C.indicationCount(k)>0):Object.keys(names);
    return filters.map(k=>'<button type="button" aria-pressed="'+(view.scope===k)+'" onclick="RxLibrary.filter(&quot;'+k+'&quot;)">'+names[k]+' <small>'+(view.field==='indication'?C.indicationCount(k):counts[k])+'</small></button>').join('');
  }
  function searchPage(){
    return '<div class="rxc-heading"><span class="rxc-seal" aria-hidden="true">方</span><h3>'+labels[view.mode]+'</h3></div>'+
      modeButtons()+'<label class="rxc-search"><b>'+(view.field==='indication'?'문헌 주치·적응증 검색':'처방 검색')+'</b><input id="rxc-query" type="search" autocomplete="off" enterkeyhint="search" placeholder="'+(view.field==='indication'?'예: 불면 · 腹痛':'처방명 · 한자 · 이명 · 제품명')+'"  maxlength="100" value="'+esc(view.query)+'" oninput="RxLibrary.query(this.value)"></label>'+
      (view.field==='indication'?'<p class="rxc-note">입력한 표현이 같은 자료에 함께 나오는 처방을 이름순으로 표시합니다. 제제는 대표 품목명이나 품목기준코드를 검색어에 함께 넣을 수 있습니다.</p>':'')+
      '<div class="rxc-filters" aria-label="처방 출처">'+filterButtons()+'</div><div id="rxc-results">'+list()+'</div>';
  }
  function ingredients(rows){
    if(!Array.isArray(rows)||!rows.length)return '';
    return '<dl class="rxc-ingredients">'+rows.map(g=>{
      if(typeof g==='string')return '<div><dt>'+esc(g)+'</dt></div>';
      const amount=g.amount??'',unit=g.unit||'';
      return '<div><dt>'+esc(g.name||g.hanja||'')+'</dt>'+(amount!==''||unit?'<dd>'+esc(amount)+esc(unit)+'</dd>':'')+'</div>';
    }).join('')+'</dl>';
  }
  function officialRecord(o,key){
    if(!o)return '';
    return '<section class="rxc-record"><h4>고시 별표 2 · 제'+esc(o.number)+'번</h4><p class="rxc-source">'+
      esc([o.heading||o.name,o.classic,o.page?'PDF '+o.page+'쪽':''].filter(Boolean).join(' · '))+'</p>'+
      (o.indication?'<h5>고시 적응증</h5><p>'+esc(o.indication)+'</p>':'')+
      (o.ingredients?.length?'<h5>고시 구성·용량</h5>'+ingredients(o.ingredients):'')+
      (o.added?'<p class="rxc-note">'+esc(o.added)+'</p>':'')+
      (o.sourceNote?'<p class="rxc-note">'+esc(o.sourceNote)+'</p>':'')+
      variantButton(key,'official')+link(o.url,'별표 원문 열기')+'</section>';
  }
  function editionRecord(ed,key,i){
    const address=[ed.section,ed.number!=null&&ed.number!==''?(ed.numberKind&&ed.numberKind!=='원방 번호'?ed.numberKind+' '+ed.number:'제'+ed.number+'방'):''].filter(Boolean).join(' ');
    return '<article class="rxc-edition"><h5>'+esc(address||ed.classic||'방약합편 수록방')+'</h5>'+
      '<p class="rxc-source">'+esc([ed.name,ed.hanja].filter(Boolean).join(' · '))+'</p>'+
      (ed.route?'<p class="rxc-note">기재 용도 · '+esc(({external:'외용',aromatic:'향용'})[ed.route]||ed.route)+(ed.routeNote?' · '+esc(ed.routeNote):'')+'</p>':'')+
      (ed.indication?'<p><b>문헌상 주치·용도</b> · '+esc(ed.indication)+'</p>':'')+
      (ed.indicationOriginal?'<div class="rxc-source"><b>원문 증후</b><p lang="zh">'+esc(ed.indicationOriginal)+'</p></div>':'')+
      (ed.ingredientsCoverage?'<p class="rxc-note">'+esc(ed.ingredientsCoverage)+'</p>':'')+
      (ed.ingredients?.length?'<details><summary>이 판본의 구성 약재 '+ed.ingredients.length+'종</summary>'+ingredients(ed.ingredients)+'</details>':'')+variantButton(key,'edition-'+i)+link(ed.url,'해당 판본 열기')+'</article>';
  }
  function editionRecords(editions,key){
    if(!editions?.length)return '';
    return '<section class="rxc-record"><h4>방약합편 수록 기록</h4>'+editions.map((ed,i)=>editionRecord(ed,key,i)).join('')+'</section>';
  }
  function commonRecords(refs){
    if(!refs?.length)return '';
    return '<section class="rxc-record"><h4>한국한의학연구원 표준한약처방</h4>'+refs.map(r=>{
      const caption=[r.sourceLabel,r.section,r.number!=null?'제'+r.number+'항':'',r.classic||r.originalSource,r.page!=null?r.page+'쪽':'',r.name].filter(Boolean).join(' · ');
      return '<article class="rxc-edition"><p>'+esc(caption)+'</p>'+link(r.url,'표준한약처방 자료')+'</article>';
    }).join('')+'</section>';
  }
  const token=s=>String(s||'').toLowerCase().replace(/\s+/g,'');
  function matchingProducts(e){
    const rows=e.products||[],q=token(view.query);
    if(!q||token(e.name).includes(q)||token(e.hanja).includes(q))return rows;
    const matched=rows.filter(p=>token([p.name,p.company,p.id,p.form].join('')).includes(q));
    return matched.length?matched:rows;
  }
  function insuredRecords(refs,key){
    if(!refs?.length)return '';
    return '<section class="rxc-record"><h4>한방건강보험 기준처방</h4>'+refs.map((r,i)=>{
      const address=[r.sourceLabel,r.number!=null?'제'+r.number+'번':'',r.name,r.authority?'출전 '+r.authority:'',r.sheet,r.row!=null?'엑셀 '+r.row+'행부터':''].filter(Boolean).join(' · ');
      const rows=(r.ingredients||[]).map(g=>({name:[g.name,g.hanja,g.powder?'(가루)':''].filter(Boolean).join(' '),amount:g.amount,unit:g.unit}));
      return '<article class="rxc-edition"><p>'+esc(address)+'</p>'+
        (rows.length?'<details><summary>기준처방 구성 '+rows.length+'종</summary>'+ingredients(rows)+'<p class="rxc-note">수치는 별표의 복용기준 중 원료생약(g)입니다. 제품별 1포 함량은 해당 허가사항에서 확인하세요.</p></details>':'')+
        variantButton(key,'insured-'+i)+link(r.url,'보험 고시 원문')+' '+link(r.fileUrl,'별표 2 엑셀')+'</article>';
    }).join('')+'<p class="rxc-note">품목별 급여 여부는 해당 품목의 급여목록에서 확인할 수 있습니다.</p></section>';
  }
  function productRecords(e){
    const products=C.productListHidden?[]:e.products||[],refs=e.productSources||[];
    if(!products.length&&!refs.length)return '';
    const ordered=products.length?matchingProducts(e):[],pages=Math.ceil(ordered.length/productLimit),p=Math.min(view.productPage,Math.max(0,pages-1));
    const visible=ordered.slice(p*productLimit,(p+1)*productLimit);
    const rows=visible.map(x=>'<li><b>'+esc(x.name)+'</b><small>'+esc([x.company,x.form,x.permit,x.status,x.id].filter(Boolean).join(' · '))+'</small>'+link(x.url,'품목 상세')+itemComposition(x)+'</li>').join('');
    const refsHtml=refs.map(r=>{
      const caption=[r.sourceLabel||r.classic||'수록 근거',r.name].filter(Boolean).join(' · ');
      return '<div class="rxc-productref">'+esc(caption)+(r.ingredients?.length?'<details><summary>대표 품목 구성</summary><p>'+esc(r.ingredientNote||'대표 품목의 허가 주성분 표기')+(r.representativeId?' · 품목기준코드 '+esc(r.representativeId):'')+'</p>'+ingredients(r.ingredients)+'</details>':'')+(r.productLabelIndication?'<div class="rxc-itemfacts"><b>대표 품목 허가 효능·효과</b><p>'+esc(r.representativeName||'대표 품목')+(r.representativeId?' · 품목기준코드 '+esc(r.representativeId):'')+'</p><p>'+esc(r.productLabelIndication)+'</p></div>':'')+(r.indication?'<p>'+esc(r.indication)+'</p>':'')+' '+link(r.url,'근거 자료')+'</div>';
    }).join('');
    return '<section class="rxc-record"><h4>한약제제 수록 근거</h4>'+refsHtml+
      (rows?'<p class="rxc-note">'+(ordered.length<products.length?'검색과 일치하는 품목 '+ordered.length+' / 전체 '+products.length:'연결한 품목 '+products.length)+'개</p><ul class="rxc-products">'+rows+'</ul>':'')+
      (pages>1?'<nav class="rxc-pages" aria-label="제제 품목 페이지"><button type="button" '+(!p?'disabled':'')+' onclick="RxLibrary.moreProducts(-1)">이전 품목</button><span>'+(p+1)+' / '+pages+'</span><button type="button" '+(p+1===pages?'disabled':'')+' onclick="RxLibrary.moreProducts(1)">다음 품목</button></nav>':'')+'</section>';
  }
  function actions(e){
    const inIntel=S.phase==='prep'&&S.day?.stage==='intel',game=!!Rx.data[e.key]&&!Rx.data[e.key].referenceOnly,guide=view.mode==='guide';
    let html='';
    if(view.mode==='study'){
      return game?'<div class="rxc-actions"><button class="rxc-primary" type="button" onclick="RxLibrary.apply(&quot;study&quot;)">연구 대상으로 선택</button></div>':'';
    }
    if(game&&inIntel&&(!guide||e.official&&Rx.ownsBook('future'))){
      const action=guide?'guide':'base';
      html+='<button class="rxc-primary" type="button" onclick="RxLibrary.apply(&quot;'+action+'&quot;)">'+(guide?'대조방으로 사용':'원방으로 선택')+'</button>';
    }
    if(game&&!guide&&(!inIntel||view.mode==='brew')){
      html+='<button class="'+(inIntel?'':'rxc-primary')+'" type="button" onclick="RxLibrary.apply(&quot;brew&quot;)">'+(e.route==='external'||e.route==='aromatic'?'약방에서 보기':'전탕실에서 보기')+'</button>';
    }
    return html?'<div class="rxc-actions">'+html+'</div>':'';
  }
  function details(e){
    const aliases=(e.aliases||[]).filter(n=>n!==e.name),p=properties(e),game=Rx.data[e.key]?.referenceOnly?null:Rx.data[e.key],known=expert.has(e.key);
    const stamp=e.official?'方':e.editions?.length?'書':'藥',record=S.meta?.rxCodex?.[e.key];
    const evidence=view.field==='indication'?results().find(hit=>hit.entry===e)?.evidence:[];
    const witness=evidence?.length?'<section class="rxc-record"><h4>검색어가 나온 기록</h4>'+evidence.map(evidenceLine).join('')+'</section>':'';
    return '<button class="rxc-back" type="button" onclick="RxLibrary.back()">처방 목록</button>'+
      '<div class="rxc-heading"><span class="rxc-seal" aria-hidden="true">'+stamp+'</span><div><small>'+esc(p.join(' · '))+'</small><h3>'+esc(e.name)+(e.hanja?' <span lang="zh">'+esc(e.hanja)+'</span>':'')+'</h3></div></div>'+
      (aliases.length?'<p class="rxc-note">이명 · '+esc(aliases.join(' · '))+'</p>':'')+(!game?'<p class="rxc-note">구성 미확인 · 문헌 참고 전용. 수록 이름과 출전만 확인된 처방은 임의 조성이나 교환 물자로 조제하지 않습니다.</p>':'')+actions(e)+(e.official?StudyBridge.button(e.key,'이 방제 공부하기'):'')+
      witness+officialRecord(e.official,e.key)+editionRecords(e.editions,e.key)+commonRecords(e.common)+insuredRecords(e.insured,e.key)+productRecords(e)+
      (known?'<button class="rxc-expert" type="button" onclick="RxLibrary.expertRecord()">정찰 단서와 대조 문헌 보기</button>':'')+
      (game?'<section class="rxc-game"><h4>'+(e.route==='external'?'게임 외용 약첩':e.route==='aromatic'?'게임 향용 약첩':'게임 약첩')+'</h4><p>'+esc(game.effect)+'</p><p>'+esc(Rx.materialLabel(e.key))+' · 게임 재료 '+Object.entries(Rx.materialCost(e.key)).map(([k,n])=>esc(k)+' ×'+esc(n)).join(' · ')+'</p>'+
        '<p class="rxc-note">군영의 창작 전투 효과입니다. 수량은 게임 자원 단위입니다.</p>'+(record?'<p class="rxc-note">이번까지 조제 '+Number(record.brewed||0)+'회 · 약첩 적용 '+(Number(record.fed||0)+Number(record.applied||0))+'회</p>':'')+
        (Rx.canCommission?.()&&view.mode!=='guide'?'<button type="button" onclick="RxLibrary.apply(&quot;order&quot;)">이번 밤 서고 의뢰로 지정</button><small>오늘의 일반 정찰을 이 원방의 약첩 의뢰로 바꿉니다.</small>':'')+'</section>':'');
  }
  function markup(){
    return '<div class="rxc-library">'+(view.index===null?searchPage():details(C.entries[view.index]))+'</div>';
  }
  function redraw(top=false){
    const host=document.getElementById('sheetContent');
    if(!host||activePanel!=='catalogue')return;
    host.innerHTML=markup();if(top)host.scrollTop=0;
  }
  function updateResults(){
    const box=document.getElementById('rxc-results');
    if(box)box.innerHTML=list();
  }
  function query(text){
    if(!view||view.index!==null)return;
    view.query=String(text).slice(0,100);view.page=0;view.results=null;updateResults();
  }
  function filter(scope){
    if(!view||!(scope in names)||view.mode==='guide'&&scope!=='official'||view.field==='indication'&&!['all','official','classic','product'].includes(scope))return;
    view.scope=scope;view.items=false;view.page=0;view.results=null;
    const tabs=document.querySelector('.rxc-filters');if(tabs)tabs.innerHTML=filterButtons();updateResults();
  }
  function page(delta){
    view.page+=delta;updateResults();
    document.getElementById('rxc-results')?.scrollIntoView?.({block:'start'});
  }
  function choose(index){
    if(!Number.isInteger(index)||!C.entries[index])return;
    view.scroll=document.getElementById('sheetContent')?.scrollTop||0;view.index=index;view.productPage=0;redraw(true);
    document.querySelector('.rxc-back')?.focus?.({preventScroll:true});
  }
  function back(){
    view.index=null;redraw();const el=document.getElementById('sheetContent');
    if(el)el.scrollTop=view.scroll;
  }
  function moreProducts(delta){
    const e=C.entries[view.index],box=document.getElementById('sheetContent');if(!e||!box)return;
    view.productPage=Math.max(0,Math.min(Math.ceil(matchingProducts(e).length/productLimit)-1,view.productPage+delta));
    const pos=box.scrollTop;redraw();box.scrollTop=pos;
  }
  function apply(action){
    const e=C.entries[view?.index];if(!e||!Rx.data[e.key]||Rx.data[e.key].referenceOnly)return;
    if(action==='study'){
      Economy.act('studySel:'+e.key);openPanel('research');return;
    }
    if(action==='brew'){S.rx.selected=e.key;saveGame();openPanel('brew');return;}
    if(action==='order'){
      if(Rx.canCommission?.()&&Rx.commission(e.key)){if(activePanel==='catalogue')closePanel();}
      return;
    }
    if(!['base','guide'].includes(action))return;
    if(Rx.writeDraft(action,e.key)){closePanel();if(action==='base')toast(e.name+' 원방 선택 · 확인 후 봉인하세요.');}
  }
  function expertRecord(){const e=C.entries[view.index];if(e&&expert.has(e.key))Rx.openCodex(e.key);}
  function readButton(key,text){
    const i=indices.get(key);if(i===undefined)return '';
    return '<button type="button" onclick="RxLibrary.read('+i+')">'+esc(text)+'</button>';
  }
  function read(index){if(C.entries[index])open('browse',C.entries[index].key);}
  return {open,panel,query,filter,field,items,page,choose,back,apply,expertRecord,moreProducts,readButton,read};
})();

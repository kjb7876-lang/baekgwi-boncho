const StudyUI=(()=>{
  'use strict';
  const tabs={herb:'본초',formula:'방제',case:'감별',review:'복습'};
  const kinds={herb:'본초',composition:'구성 약재',indication:'고시 적응증',case:'서찰 감별',pair:'방제 비교'};
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const link=(url,title)=>/^https?:\/\//i.test(url||'')?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+'</a>':'';
  const list=()=>MateriaCatalogue.search('','official');
  const hers=()=>Object.keys(StudyHerbs);
  const getOfficial=key=>MateriaCatalogue.get(key)?.official?MateriaCatalogue.get(key):null;
  const getName=e=>e.official.name;
  const herbsIn={당귀:['당귀','당귀미','당귀신','천당귀'],감초:['감초','자감초'],작약:['작약','백작약','적작약'],황기:['황기'],생강:['생강','생강즙'],치자:['치자','치자인'],홍화:['홍화'],진피:['진피']};
  const rootOf=name=>String(name||'').normalize('NFKC').replace(/\([^()]*\)/g,'').trim();
  const formNames=rows=>rows.map(g=>g.name).join(' · ');
  const routeButton=(label,fn,cls='stg-soft')=>'<button type="button" class="'+cls+'" onclick="StudyUI.'+fn+'">'+esc(label)+'</button>';
  const numericBtn=(label,method,num,cl)=>routeButton(label,method+'('+num+')',cl);
  const conceptButton=(text,kind,key)=>routeButton(text,'quiz(\''+kind+'\','+(key==null?'null':Number(key))+')','stg-primary');
  const tag=s=>'<span class="stg-tag">'+esc(s)+'</span>';
  let v=null,sourceReturn=null;
  function initial(o={}){
    const items=list(),current=getOfficial(o.key),partner=getOfficial(o.pair);
    const main=current||getOfficial('평위산')||items[0];
    const second=[partner,getOfficial('이진탕'),getOfficial('평위산'),...items].find(e=>e&&e.key!==main.key);
    const herb=hers().includes(o.herb)?o.herb:hers()[0];
    return {tab:tabs[o.tab]?o.tab:'herb',herb,a:main.key,b:second.key,
      herbAll:false,card:o.card&&StudyCore.get(o.card)?o.card:null,answered:null,kind:'',topic:null,session:[],returnTab:null};
  }
  function open(o={}){
    const resume=v&&sourceReturn&&activePanel==='catalogue'&&o?.tab==='formula'&&o.key===sourceReturn&&!o.card&&!o.pair;
    sourceReturn=null;
    if(!resume)v=initial(o||{});
    if(v.card){
      const card=StudyCore.get(v.card);
      v.kind=card.type;v.returnTab=v.tab;
    }
    if(activePanel==='learning')redraw(true);
    else openPanel('learning');
  }
  function redraw(top=false,focus=''){
    if(activePanel!=='learning')return;
    const host=document.getElementById('sheetContent');
    if(!host)return;
    host.innerHTML=panel();
    if(top)host.scrollTop=0;
    if(focus)host.querySelector(focus)?.focus?.({preventScroll:true});
  }
  function navigate(tab){
    if(!tabs[tab])return;
    v.tab=tab;v.card=null;v.session=[];v.answered=null;v.returnTab=null;
    redraw(true,'.stg-nav [aria-pressed="true"]');
  }
  function tabNav(){
    return '<nav class="stg-nav" aria-label="학습 분야">'+Object.entries(tabs).map(([id,title])=>
      '<button type="button" aria-pressed="'+(v.tab===id)+'" onclick="StudyUI.navigate(\''+id+'\')">'+title+'</button>').join('')+'</nav>';
  }
  function herbChoice(i){
    if(!hers()[i])return;
    v.herb=hers()[i];v.herbAll=false;redraw(false,'#stg-herb');
  }
  function herbFormulas(herb){
    const names=herbsIn[herb]||[herb];
    return list().map(entry=>({entry,rows:entry.official.ingredients.filter(g=>names.includes(rootOf(g.name)))})).filter(e=>e.rows.length);
  }
  function pickFromHerb(i){
    const e=list()[i];if(!e)return;
    v.a=e.key;if(v.a===v.b)v.b=list().find(x=>x.key!==v.a).key;
    v.returnTab='herb';v.tab='formula';redraw(true,'.stg-heading');
  }
  function efficacyOf(key){
    return typeof HerbEfficacy!=='undefined'?HerbEfficacy.find(key,StudyHerbs[key]?.hanja):null;
  }
  // Traditional terms from the user-provided study text, shown apart from
  // monograph facts and from the game's invented battle effects.
  function efficacyBlock(e){
    if(!e)return '';
    const src=HerbEfficacy.source,none=/개별 주의 미기재/.test(e.caution);
    return '<section class="stg-block stg-efficacy"><h4>전통 효능과 주치 <small>학습자료 '+esc(e.no)+'번</small></h4>'+
      '<dl class="stg-facts"><div><dt>효능 분류</dt><dd>'+esc(e.group)+'</dd></div>'+
      '<div><dt>전통 효능</dt><dd>'+esc(e.effects)+'</dd></div>'+
      '<div><dt>전통 주치</dt><dd>'+esc(e.indications)+'</dd></div>'+
      '<div><dt>주의·감별</dt><dd>'+esc(e.caution)+(none?' <small>('+esc(src.noCaution)+')</small>':'')+'</dd></div>'+
      (e.terms.length?'<div><dt>용어 풀이</dt><dd>'+e.terms.map(t=>'<b>'+esc(t)+'</b>: '+esc(HerbEfficacy.terms[t])).join('<br>')+'</dd></div>':'')+
      '<div><dt>자료 구분</dt><dd>'+esc(e.tag)+' · '+esc(src.tags[e.tag]||'')+'</dd></div></dl>'+
      '<p class="stg-muted">'+esc(src.scope)+'</p>'+
      '<p class="stg-muted">출처: '+esc(src.title)+'. 게임 속 약첩의 전투 효과는 이 내용과 별개인 창작입니다.</p></section>';
  }
  // Korean particles follow the last syllable before any bracketed gloss.
  function particle(word,closed,open){
    const bare=String(word).replace(/\([^)]*\)/g,'').trim(),code=bare.charCodeAt(bare.length-1);
    if(!(code>=0xac00&&code<=0xd7a3))return open;
    const tail=(code-0xac00)%28;
    return tail&&!(closed==='으로'&&tail===8)?closed:open;
  }
  // One plain sentence built only from fields already on the card.
  function herbLead(key,h,eff){
    const where=eff?.group?String(eff.group).replace(' > ',' 가운데 '):'';
    return esc(key+particle(key,'은','는')+' '+h.part+particle(h.part,'을','를')+' 약으로 씁니다.')+
      (where?' '+esc('학습자료에서는 '+where+particle(where,'으로','로')+' 분류합니다.'):'');
  }
  function herbPage(){
    const key=v.herb,h=StudyHerbs[key],keys=hers(),matches=herbFormulas(key);
    if(!h)return '<p>본초 자료를 찾을 수 없습니다.</p>';
    const eff=efficacyOf(key),pending=/아직 별도 문헌으로 검수하지/.test(h.traditional||'');
    const index=new Map(list().map((e,i)=>[e.key,i]));
    const visible=v.herbAll?matches:matches.slice(0,4);
    return '<label class="stg-input">본초 선택<select id="stg-herb" onchange="StudyUI.herbChoice(Number(this.value))">'+keys.map((k,i)=>'<option value="'+i+'" '+(k===key?'selected':'')+'>'+esc(k)+' · '+esc(StudyHerbs[k].hanja)+'</option>').join('')+'</select></label>'+
      '<article class="stg-card"><div class="stg-herb-head"><div class="stg-art" aria-hidden="true">'+(typeof Puzzle!=='undefined'&&Puzzle.keys?.includes(key)?Puzzle.icon(key):'<span>'+esc(h.hanja)+'</span>')+'</div><div><h3 class="stg-heading" tabindex="-1">'+esc(key)+' <small lang="zh">'+esc(h.hanja)+'</small></h3><p class="stg-part">'+esc(h.part)+'</p></div></div>'+
      '<p class="stg-lead">'+herbLead(key,h,eff)+'</p>'+
      '<dl class="stg-facts"><div><dt>기원</dt><dd>'+esc(h.origin)+'</dd></div><div><dt>알아보기</dt><dd>'+esc(h.tip)+'</dd></div>'+
      (h.traditional?'<div><dt>'+(eff&&pending?'공개 문헌 검수':'전통 용어')+'</dt><dd>'+esc(eff&&pending?'효능 용어는 아직 공개 문헌과 따로 대조하지 않았습니다. 아래는 제공 학습자료의 정리입니다.':h.traditional)+'</dd></div>':'')+(h.checked?'<div><dt>검수 범위</dt><dd>'+esc(h.checked)+'</dd></div>':'')+'</dl>'+
      '<div class="stg-sources">'+(h.refs||[]).map(x=>link(x.url,x.title)).join('')+'</div>'+efficacyBlock(eff)+
      conceptButton(key+' 기억 확인','herb',keys.indexOf(key))+'</article>'+
      '<section class="stg-block"><h4>고시 100방에서 '+esc(key)+' 찾기 <small>'+matches.length+'방</small></h4>'+
      '<p class="stg-muted">조성표에서 관련 이름을 함께 찾고, 기원·부위·포제 비교를 위해 표기를 그대로 보여 줍니다. 용법란에만 적힌 재료는 별도로 봅니다.</p>'+
      '<ul class="stg-ref-list">'+visible.map(({entry,rows})=>'<li><button type="button" onclick="StudyUI.pickFromHerb('+index.get(entry.key)+')"><b>'+esc(getName(entry))+'</b><small>'+esc(formNames(rows))+'</small></button></li>').join('')+'</ul>'+
      (matches.length>4?routeButton(v.herbAll?'접기':'나머지 '+(matches.length-4)+'방 보기','moreHerbs()'):'')+'</section>';
  }
  function moreHerbs(){v.herbAll=!v.herbAll;redraw();}
  function readOriginal(slot){
    if(!['a','b'].includes(slot)||!getOfficial(v[slot]))return;
    sourceReturn=v[slot];RxLibrary.open('browse',sourceReturn);
  }
  function chooseSlot(slot,index){
    if(!['a','b'].includes(slot)||!list()[index])return;
    const other=slot==='a'?'b':'a',key=list()[index].key;
    if(v[other]===key)v[other]=v[slot];
    v[slot]=key;
    redraw(false,'#stg-sel-'+slot);
  }
  function selector(slot,title){
    return '<label class="stg-input">'+title+'<select id="stg-sel-'+slot+'" onchange="StudyUI.chooseSlot(\''+slot+'\',Number(this.value))">'+
      list().map((e,i)=>'<option value="'+i+'" '+(e.key===v[slot]?'selected':'')+'>'+esc(getName(e))+' · '+e.official.number+'번</option>').join('')+'</select></label>';
  }
  function ingredientChip(g){
    return '<span class="stg-ingredient">'+esc(g.name)+'</span>';
  }
  function sourceLine(e){
    return link(e.official.url,'별표 2 · 제'+e.official.number+'번 '+e.official.name);
  }
  function formulaPage(){
    const a=getOfficial(v.a),b=getOfficial(v.b);
    if(!a||!b)return '<p>고시 처방을 찾을 수 없습니다.</p>';
    const lhs=a.official.ingredients,rhs=b.official.ingredients;
    const exact=s=>s.normalize('NFC').trim().replace(/\s+/g,'');
    const la=new Map(lhs.map(g=>[exact(g.name),g])),rb=new Map(rhs.map(g=>[exact(g.name),g]));
    const overlap=lhs.filter(g=>rb.has(exact(g.name)));
    const section=(title,chips)=>'<div class="stg-band"><b>'+esc(title)+' <small>'+chips.length+'종</small></b><div>'+ (chips.length?chips.map(ingredientChip).join(''):'<span class="stg-muted">해당 없음</span>')+'</div></div>';
    function indication(e){
      const o=e.official;
      return '<article><h4>'+esc(o.name)+'</h4><p>'+esc(o.indication)+'</p>'+(o.added?'<p class="stg-muted">'+esc(o.added)+'</p>':'')+sourceLine(e)+'</article>';
    }
    const roles=typeof StudyRoles==='undefined'?[]:[a,b].filter(e=>StudyRoles[e.key]).map(e=>({key:e.key,label:getName(e),...StudyRoles[e.key]}));
    function roleAction(r){
      const i=StudyCore.cards().findIndex(c=>c.roleKey===r.key);
      return i>=0?numericBtn('이 배오 해석 맞히기','pickCard',i):'';
    }
    const rolePanel=roles.length?'<section class="stg-roles"><h4>배오와 방의</h4>'+roles.map(r=>'<article><b>'+esc(r.label)+' · '+esc(r.name)+'</b><p>'+esc(r.text)+'</p>'+link(r.url,r.source)+roleAction(r)+'</article>').join('')+'</section>':'';
    return (v.returnTab==='herb'?routeButton(v.herb+' 본초로 돌아가기',"navigate('herb')",'stg-text'):'')+
      '<h3 class="stg-heading" tabindex="-1">두 원방 대조</h3><div class="stg-selects">'+selector('a','기준 처방')+selector('b','비교 처방')+'</div>'+
      '<section class="stg-card stg-compare">'+section('두 처방에 공통으로 적힌 약재',overlap)+section(getName(a)+'에만 있는 표기',lhs.filter(g=>!rb.has(exact(g.name))))+
      section(getName(b)+'에만 있는 표기',rhs.filter(g=>!la.has(exact(g.name))))+
      '<p class="stg-muted">고시 조성표에서 이름과 포제 표기가 같은 항목을 묶었습니다. 공통 약재도 용량은 처방별로 다를 수 있습니다.</p></section>'+rolePanel+
      '<details class="stg-open"><summary>두 처방의 고시 적응증과 원문</summary>'+indication(a)+indication(b)+'</details>'+
      '<div class="stg-actions">'+routeButton(getName(a)+' 총람 읽기',"readOriginal('a')")+routeButton(getName(b)+' 총람 읽기',"readOriginal('b')")+'</div>'+
      conceptButton(getName(a)+' 구성 맞히기','composition',list().findIndex(e=>e.key===a.key))+
      '<div class="stg-actions">'+routeButton('방제 비교 문제',"quiz('pair')")+routeButton(getName(a)+' 고시 적응증',"quiz('indication',"+list().findIndex(e=>e.key===a.key)+')')+'</div>';
  }
  function casesPage(){
    const cases=StudyCore.cards().filter(c=>c.type==='case');
    return '<h3 class="stg-heading" tabindex="-1">서찰의 증후 읽기</h3><p>서찰에서 처방을 좁힐 단서를 찾아 문헌의 표현과 대조하세요. 단서가 온전치 않은 사례도 섞여 있습니다.</p>'+
      conceptButton('감별 한 문제 풀기','case')+
      '<ul class="stg-exercises">'+cases.map((c,i)=>'<li><button type="button" onclick="StudyUI.pickCard('+StudyCore.cards().indexOf(c)+')"><span class="stg-sigil" aria-hidden="true">札</span><span><b>'+esc(c.title)+'</b><small>'+esc(kinds.case)+' '+(i+1)+'</small></span></button></li>').join('')+'</ul>';
  }
  function fmtTime(ms){
    if(!ms)return '';
    return new Intl.DateTimeFormat('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(ms));
  }
  function reviewPage(){
    const m=S.meta,stats=StudyCore.stats(m),dues=StudyCore.due(m),cards=StudyCore.cards();
    const seen=cards.map((c,i)=>({card:c,i,progress:StudyCore.progress(m,c.id)})).filter(it=>it.progress.attempts);
    seen.sort((a,b)=>a.progress.due-b.progress.due||a.i-b.i);
    return '<h3 class="stg-heading" tabindex="-1">나의 복습장</h3><div class="stg-stats">'+[[stats.seen,'풀어 본 문제'],[dues.length,'지금 복습'],[stats.mastered,'익힌 문제']].map(([n,label])=>'<div><strong>'+Number(n||0)+'</strong><small>'+label+'</small></div>').join('')+'</div>'+
      (dues.length?conceptButton('지금 복습할 '+dues.length+'문제 시작','due'):seen.length?'<p>지금 복습할 문제를 모두 마쳤습니다. 다음 복습은 '+esc(fmtTime(seen[0].progress.due))+'에 열립니다.</p>':'<p>본초·방제·감별에서 한 문제를 풀면 복습할 때가 여기에 표시됩니다.</p>')+
      (seen.length?'<h4>다음에 풀 문제</h4><ul class="stg-exercises">'+seen.slice(0,8).map(q=>'<li><button type="button" onclick="StudyUI.pickCard('+q.i+')"><span><b>'+esc(q.card.title)+'</b><small>'+esc(kinds[q.card.type]||'학습')+' · '+(q.progress.due<=Date.now()?'복습할 때':esc(fmtTime(q.progress.due)))+' · 정답 '+q.progress.correct+'/'+q.progress.attempts+'</small></span></button></li>').join('')+'</ul>':'');
  }
  function quiz(kind,index=null){
    const o={};
    if(index!==null&&Number.isInteger(index)){
      if(kind==='herb'&&hers()[index])o.herb=hers()[index];
      if(['composition','indication'].includes(kind)&&list()[index])o.formula=list()[index].key;
    }
    if(kind==='due')o.reviewOnly=true;
    const card=StudyCore.next(S.meta,kind==='due'?'all':kind,o);
    if(card)start(card,kind,o);
  }
  function start(card,kind,opts={}){
    v.returnTab=v.tab;v.card=card.id;v.answered=null;v.kind=kind||card.type;v.topic=opts;v.session=[card.id];redraw(true,'.stg-heading');
  }
  function pickCard(i){
    const c=StudyCore.cards()[i];if(c)start(c,v.tab==='review'?'due':c.type,v.tab==='review'?{reviewOnly:true}:{});
  }
  function nextCard(){
    if(v.answered===null)return;
    const opts={...v.topic,exclude:v.session};
    const c=StudyCore.next(S.meta,v.kind==='due'?'all':v.kind,opts);
    if(!c||v.session.includes(c.id)){back();return;}
    v.card=c.id;v.answered=null;v.session.push(c.id);redraw(true,'.stg-heading');
  }
  function reveal(i){
    const c=StudyCore.get(v.card);
    if(!c||v.answered!==null||!Number.isInteger(i)||i<0||i>=c.options.length)return;
    v.answered=i;StudyCore.answer(S.meta,c.id,i);if(typeof Purse!=='undefined')Purse.quiz(c.id,i===c.correct);
    if(typeof saveGame==='function')saveGame(false);
    redraw(false,'.stg-feedback');
    document.querySelector('.stg-feedback')?.scrollIntoView?.({block:'nearest'});
  }
  function back(){v.card=null;v.answered=null;v.tab=v.returnTab||v.tab;v.returnTab=null;v.session=[];redraw(true);}
  function evidence(c){
    const entries=(c.refs||[]).map(getOfficial).filter(Boolean);
    const h=StudyHerbs[c.herb];
    const herbRefs=h?(h.refs||[]).map(x=>link(x.url,x.title)):[];
    const role=c.roleKey&&typeof StudyRoles!=='undefined'?StudyRoles[c.roleKey]:null;
    const sources=[...new Set([...(role?[link(role.url,role.source)]:[]),...entries.map(sourceLine),...herbRefs])];
    return sources.length?'<div class="stg-sources">'+sources.join('')+'</div>':'';
  }
  function question(){
    const c=StudyCore.get(v.card),a=v.answered;
    if(!c){v.card=null;return panel();}
    const done=a!==null;
    const exp=Array.isArray(c.explanations)?c.explanations:[];
    const label=kinds[c.type]||'학습';
    const otherCount=c.options.length-(a===c.correct?1:2);
    const next=done?StudyCore.next(S.meta,v.kind==='due'?'all':v.kind,{...v.topic,exclude:v.session}):null;
    return routeButton('학습 목록으로','back()','stg-text')+'<article class="stg-question">'+tag(label)+'<h3 class="stg-heading" tabindex="-1">'+esc(c.prompt)+'</h3>'+
      '<div class="stg-options">'+c.options.map((choice,i)=>'<button type="button" '+(done?'disabled ':'')+'class="'+(done?(i===c.correct?'stg-right':i===a?'stg-wrong':''):'')+'" onclick="StudyUI.reveal('+i+')"><b>'+String.fromCharCode(65+i)+'</b><span>'+esc(choice)+'</span>'+(done&&i===c.correct?'<small>정답</small>':done&&i===a?'<small>내 선택</small>':'')+'</button>').join('')+'</div>'+
      (done?'<div class="stg-feedback" tabindex="-1" role="status"><h4>'+(a===c.correct?'맞혔습니다':'정답은 '+esc(c.options[c.correct]))+'</h4><p>'+esc(exp[c.correct]||'')+'</p>'+(a!==c.correct?'<p><strong>내가 고른 보기</strong> · '+esc(exp[a]||'')+'</p>':'')+
        (otherCount>0?'<details class="stg-open"><summary>다른 보기의 근거</summary>'+c.options.map((x,i)=>i!==c.correct&&i!==a?'<p><b>'+esc(x)+'</b> · '+esc(exp[i]||'')+'</p>':'').join('')+'</details>':'')+
        evidence(c)+'<p class="stg-muted">다음 복습 · '+esc(fmtTime(StudyCore.progress(S.meta,c.id).due))+'</p></div>'+
        routeButton(next&&!v.session.includes(next.id)?'다음 문제':'학습 목록으로',next&&!v.session.includes(next.id)?'nextCard()':'back()','stg-primary'):'')+'</article>';
  }
  function panel(){
    if(!v)v=initial();
    const body=v.card?question():v.tab==='herb'?herbPage():v.tab==='formula'?formulaPage():v.tab==='case'?casesPage():reviewPage();
    const pay=typeof Purse!=='undefined'&&typeof S!=='undefined'&&S?.day?'<p class="stg-pay">처음 맞힌 문제마다 엽전 3냥을 드립니다 · 오늘 '+Purse.quizLeft()+'문제 더 받을 수 있습니다.</p>':'';
    return '<div class="stg-study">'+tabNav()+pay+body+'</div>';
  }
  return {open,panel,efficacyBlock,navigate,herbChoice,pickFromHerb,moreHerbs,readOriginal,chooseSlot,quiz,pickCard,nextCard,reveal,back};
})();

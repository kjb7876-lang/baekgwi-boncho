
/* Mobile campaign gazetteer. The model owns progress and the printed evidence. */
const CampaignAtlas = (() => {
  'use strict';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, key => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[key]));
  const attr = escape;
  const sheets = {
    land: {
      label:'조선 육로', caption:'나루에서 팔도까지',
      pins:{soljae:[34,120,'약방'],ferry:[86,93,'나루'],pyeongyang:[133,56,'평양'],hwanghae:[157,117,'황해도'],hanyang:[215,143,'한양'],peninsula:[249,80,'팔도']},
      edges:[
        ['soljae','ferry','M34 120Q54 101 86 93'],['ferry','pyeongyang','M86 93Q102 69 133 56'],
        ['pyeongyang','hwanghae','M133 56Q135 90 157 117'],['hwanghae','hanyang','M157 117Q188 117 215 143'],
        ['hanyang','peninsula','M215 143Q247 116 249 80']
      ]
    },
    sea: {
      label:'동방 해로', caption:'사해의 약재길',
      pins:{qing:[64,61,'청'],japan:[278,81,'일본'],ryukyu:[218,126,'류큐'],vietnam:[84,147,'베트남'],baekdu:[192,35,'백두산'],peninsula:[181,83,'조선']},
      edges:[
        ['peninsula','qing','M181 83Q136 53 64 61'],['peninsula','japan','M181 83Q229 66 278 81'],
        ['japan','ryukyu','M278 81Q260 119 218 126'],['qing','vietnam','M64 61C99 83 106 124 84 147'],
        ['japan','baekdu','M278 81Q246 24 192 35'],['qing','baekdu','M64 61Q120 14 192 35'],
        ['ryukyu','baekdu','M218 126Q237 54 192 35'],['vietnam','baekdu','M84 147Q105 63 192 35']
      ]
    }
  };
  const pinGroup = id => id in sheets.land.pins ? 'land' : 'sea';
  let page='map', plate='land', chosen='', lastNode='', selectedSample='', examineResult='', selectedField='';
  const node = id => CampaignBook.nodes.find(n => n.id === id);
  const getScale = n => CampaignBook.scales[n.scale];
  function reset() {
    const id=Campaign.nodeId();
    chosen=id; plate=pinGroup(id); page='map'; lastNode=id; selectedSample=''; examineResult=''; selectedField='';
  }
  function woodcut(type) {
    const defs='<defs><linearGradient id="atSea" x2=".2" y2="1"><stop stop-color="#acb5a8"/><stop offset="1" stop-color="#778d86"/></linearGradient><linearGradient id="atLand" x2=".8" y2="1"><stop stop-color="#ece0be"/><stop offset="1" stop-color="#c7bc94"/></linearGradient><pattern id="atWater" width="34" height="14" patternUnits="userSpaceOnUse"><path d="M-8 7q6 3 16 0m4 4 12-1m3-7 9-.7" fill="none" stroke="#4e6863" stroke-width=".65" opacity=".36"/></pattern><g id="atMountain"><path d="m-16 6 6-4 3-5 3 1 5-9 7 8 4 2 6 7q-9-4-16-3l-9 2z" fill="#647565" fill-opacity=".35"/><path d="m-15 5 7-6 1-3 3 1 5-8 2 6 4 3 4 2 4 4m-15-13 1 6-3 4m7-6 3 4" fill="none" stroke="#596b5a" stroke-width=".9" stroke-linejoin="round"/></g><g id="atPine" fill="#617361"><path d="m0 0-.5-7-4 .3 4-3.9-2.2.3 3.6-4.7 3.2 4.3-2.5-.3 4.7 5.1-4.5-.7L1.6 0z"/></g><g id="atShip" fill="none" stroke="#52645a" stroke-width=".85" stroke-linejoin="round"><path d="m-10 3 3 3 12 .6 5-3.6z" fill="#536459"/><path d="M0 3V-9m1 1q5 3 5.8 8H1z" fill="#e2d3aa"/><path d="m-1-6-5 7h5z" fill="#b2ac87"/></g><g id="atVillage" fill="#68755e" stroke="#596657" stroke-width=".6"><path d="m-7-4 6-3 5 3 3 .5-1 1-12 .5-2-.4zm2 2 7 .1v4h-7zm9 .6 4-2 5 2-1 .7-7 .4zm1 2 5-.4-.2 2.4H5z"/></g></defs>';
    const land = type==='land'
      ? '<path id="atShore" d="M-6-6h334v31q-12 7-10 14l-7 8 2 6-11 5-5 11-8 3-7 13 2 6-5 5 2 11-4 9 4 3-1 5 4 2 1 8 5 3-3 8-5 3 4 7-4 6-4-2-3 5 4 4-2 6-5 4 2 5-7 4-9-3-3 5-4-2-5 7-7-1-4 3-4-4-8 2-3-5-5 2-2-7-5 2-5-6-8 2-6-5-6-1-3-7-12 3-4-6h-8l-4-8-7 2-2-7-9-4 2-6-12-3-5 4-8-1-5 5-9-1-7 5-5-2-11 3-7-3-7 6-10-2-8 4-14-4-5 5-8-2-5 5H-6Z"/>'
      : '<path id="atShore" d="M-6-5h258l-9 6-9 1-4 5-8 1-8 8-9 2-9 8 1 9-4 7 2 7-2 4 4 7-3 5 6 6 2 9 4 3-2 7-7 5-3-2-3 5-4-2-3 2-3-5 2-4-4-6 1-4-4-3 3-4-6-5 2-5-6-4 2-7-5-2-3-5-7 2-5-4-1-5-7-4-6 4-8-3-5 3 3 5-6 5-7 2 3 5 8 1 4 5 6-3 4 5-8 6-6-2-8 3-2 7-5 4 1 6-4 6 2 5-5 6-4 2-1 6-5 2-1 7-5 3-8-2-6 6-7 2 1 8-5 2 1 7 7 9 1 6 5 2 1 9-5 4-7-2-6-5-2 5-8-3-1 5-6 1 1 7-7 2-5-6-9-3-5 4-5-2-8 5-6-4H-6zm325 22-1 9-6 4-6-1-3 6-8 1 1 4-7 1 4-7-2-3 6-3 3-6 7 1 5-6zm-27 37 1 9-7 8 1 5-7 4-8-1-5 6-8 1-4 4-8-2 5-5 4-1 1-4 6 1 6-5 4 1 8-10 5-8zm-52 35 6 2-2 6-5 3-3-5zm-4 12-3 5-3 1 2-5zm-8 10-2 4-3 1 2-3zm-15 17 2-4 3-1-2 4zm-17 7 2-3 3 1-2 2zm-30-1 3 2-2 7-3 3-2-2 2-7z"/>';
    const relief = type==='land' ? [[12,52,1.7],[30,44,1],[48,40,1.5],[66,37,.9],[81,30,1.15],[106,28,.9],[197,36,1.6],[215,30,1.2],[236,30,.9],[271,42,1.2],[248,105,.62],[109,151,1.05],[122,150,.7]] : [[20,61,1.35],[36,52,.8],[65,26,1.35],[81,24,1],[99,20,1.2],[124,27,.85],[148,21,.7],[208,12,.8],[19,108,1.1],[38,115,.7],[284,52,.45]];
    const mountain = relief.map(([x,y,scale])=>'<use href="#atMountain" transform="translate('+x+' '+y+') scale('+scale+')"/>').join('');
    const extras = type==='land'
      ? '<path d="M44 15q9 19 29 33t25 31q7 11-8 22l-17 10q-22 8-33 30l-15 8m151-106q4 18 19 22t17 27q10 15 29 14l33 10" fill="none" stroke="#84998a" stroke-width="2" opacity=".73"/><g opacity=".75"><use href="#atVillage" x="50" y="125"/><use href="#atVillage" x="111" y="83"/><use href="#atVillage" x="231" y="141"/><use href="#atPine" x="55" y="71"/><use href="#atPine" x="60" y="73"/><use href="#atPine" x="207" y="108"/><use href="#atPine" x="211" y="109"/></g><use href="#atShip" x="293" y="126"/>'
      : '<use href="#atShip" x="139" y="119"/><use href="#atShip" x="255" y="147"/><g opacity=".7"><use href="#atVillage" x="79" y="64"/><use href="#atVillage" x="96" y="145"/><use href="#atPine" x="171" y="40"/><use href="#atPine" x="177" y="41"/></g>';
    return defs+'<rect width="320" height="179" fill="url(#atSea)"/><rect width="320" height="179" fill="url(#atWater)"/><g fill="url(#atLand)" stroke="#6f806e" stroke-width="1.3" stroke-linejoin="round">'+land+'</g><use href="#atShore" fill="none" stroke="#efddb9" opacity=".53" stroke-width="2" transform="translate(0,2)"/>'+mountain+extras+'<g transform="translate(303 23)" fill="none" stroke="#4c6255" stroke-width=".8"><path d="M0 9V-5m0 0-2.8 6L0 0l2.8 1z"/><text x="0" y="-6.5" text-anchor="middle" fill="#435449" stroke="none" font-size="6.5">北</text></g>';
  }
  const status = (id,v) => v.record.includes(id)?'clear':v.nodeId===id?'current':v.routes?.some(r=>r.id===id&&r.open)?'open':'later';
  const stateLabel = {clear:'수복',current:'현재 거점',open:'항로 선택 가능',later:'미개척'};
  function mapCanvas(v) {
    const chart=sheets[plate];
    let paths='';
    for(const [from,to,shape] of chart.edges) {
      const cleared=v.record.includes(from)&&v.record.includes(to), approaching=to===v.nodeId&&v.record.includes(from);
      paths+='<path d="'+shape+'" fill="none" stroke="'+(cleared?'#42674e':approaching?'#994e35':'#586952')+'" stroke-width="'+(cleared||approaching?'1.8':'1.1')+'" stroke-dasharray="'+(cleared?'0':'2.2 3.5')+'" opacity="'+(cleared||approaching?'.95':'.69')+'"/>';
    }
    const markers=Object.entries(chart.pins).map(([id,[x,y,label]])=>{
      const n=node(id),s=status(id,v),selected=id===chosen;
      return '<button type="button" class="at-pin" style="--x:'+x/3.2+'%;--y:'+y/1.79+'%" data-at-pin="'+id+'" data-state="'+s+'" aria-label="'+attr(n.name+' · '+stateLabel[s])+'" aria-pressed="'+selected+'" onclick="CampaignAtlas.inspect(\''+id+'\')"><i aria-hidden="true">'+(s==='clear'?'✓':s==='current'?'◆':'')+'</i><span>'+escape(label)+'</span></button>';
    }).join('');
    return '<div class="at-mapbox" role="group" aria-label="'+chart.label+' 지도"><svg viewBox="0 0 320 179" preserveAspectRatio="none" aria-hidden="true">'+woodcut(plate)+paths+'</svg>'+markers+'</div>';
  }
  function panelButton(fn,content,cls,disabled=false) {
    return '<button type="button" class="'+cls+'" onclick="'+fn+'" '+(disabled?'disabled':'')+'>'+content+'</button>';
  }
  function tabs() {
    return '<div class="at-tabs" role="group" aria-label="전도와 기록">'+[['map','순행 지도'],['lore','사람과 기록']].map(([id,text])=>'<button type="button" aria-pressed="'+(page===id)+'" onclick="CampaignAtlas.tab(\''+id+'\')">'+text+'</button>').join('')+'</div>';
  }
  function regions() {
    return '<div class="at-plates" role="group" aria-label="지도 권역">'+Object.entries(sheets).map(([id,val])=>'<button type="button" aria-pressed="'+(plate===id)+'" onclick="CampaignAtlas.showPlate(\''+id+'\')">'+val.label+'</button>').join('')+'</div>';
  }
  function goals(list) {
    if(!list.length)return '';
    return '<ul class="at-goals">'+list.map(g=>'<li data-done="'+(g.have>=g.need)+'"><span class="at-goal-icon" aria-hidden="true">'+(g.have>=g.need?'✓':'◇')+'</span><span>'+escape(g.label)+'</span><b>'+escape(Math.min(g.have,g.need))+' / '+escape(g.need)+'</b></li>').join('')+'</ul>';
  }
  function provisions(v) {
    const supply=v.supply;
    if(!supply||supply.done||!(supply.herbs||supply.cash))return '';
    const parts=[];
    if(supply.herbs)parts.push('잉여 약재 '+supply.herbs+'개');
    if(supply.cash)parts.push('엽전 '+supply.cash+'냥');
    const lines=(supply.lines||[]).map(i=>escape(i.id)+' '+escape(i.qty)+'개');
    return '<div class="at-work"><div><h4>구휼 짐 꾸리기</h4><p>'+parts.join(' · ')+'</p></div>'+panelButton('CampaignAtlas.work(\'supply\')','보급 보내기','at-secondary',!v.canSupply)+'<details class="at-wide"><summary>차감 목록과 보유량</summary><p>쓸 수 있는 약재 '+escape(supply.haveHerbs)+'개 · 보유금 '+escape(supply.haveCash)+'냥</p><p>'+(lines.length?lines.join(' · '):'보낼 수 있는 약재가 없습니다.')+'</p></details></div>';
  }
  function specimen(v) {
    const items=(v.stock||[]).filter(it=>it.qty>0);
    if(!items.length)return '';
    const sample=items.find(it=>it.id===selectedSample)||items[0],index=items.indexOf(sample);
    const sampleNav = items.length>1 ? panelButton('CampaignAtlas.cycle('+((index+1)%items.length)+')','다음 견본 ›','at-link') : '';
    return '<section class="at-sample"><div class="at-inline"><h4>격리 약재 감별</h4>'+sampleNav+'</div><p class="at-fine">견본 '+(index+1)+' / '+items.length+' · 이 묶음에 '+escape(sample.qty)+'개</p><p>'+escape(sample.clue)+'</p>'+(sample.sourceUrl&&/^https?:\/\//.test(sample.sourceUrl)?'<a href="'+attr(sample.sourceUrl)+'" target="_blank" rel="noopener noreferrer">감별 근거 보기 ↗</a>':sample.source?'<small>'+escape(sample.source)+'</small>':'')+'<div class="at-options">'+(sample.options||[]).map((choice,i)=>panelButton('CampaignAtlas.identify('+index+','+i+')',escape(choice),'at-option',!v.canWork||sample.room<=0)).join('')+'</div>'+(examineResult?'<p role="status">'+escape(examineResult)+'</p>':'')+(!v.canWork?'<small>새벽 또는 야영 중에 감별할 수 있습니다.</small>':sample.room<=0?'<small>약장에 한 칸의 여유가 필요합니다.</small>':'')+'</section>';
  }
  function journal(n,current,done) {
    const records=[['정보원의 전갈',n.intel],['귀약당의 흔적',n.threat],['보부상의 장부',n.merchant],['구휼',n.relief]];
    if(n.boss)records.push(['거점의 적',n.boss+(n.rx?' · 창작 저주 대응 약첩 '+n.rx:'')]);
    if(done&&n.success)records.push(['수복 기록',n.success]);
    return '<details class="at-note"><summary>'+escape(current?'거점 조사 일지':done?'보관한 일지':'거점 예고')+'</summary>'+records.filter(r=>r[1]).map(([tag,body])=>'<p><b>'+tag+'</b>'+escape(body)+'</p>').join('')+'</details>';
  }
  function nodePanel(v) {
    const n=node(chosen)||node(v.nodeId),scope=getScale(n),state=status(n.id,v);
    const current=n.id===v.nodeId&&!v.finished,cleared=state==='clear';
    let html='<article class="at-card"><div class="at-cardhead"><span class="at-seal" aria-hidden="true">'+escape(n.seal||scope.seal)+'</span><div><small>'+escape(scope.label)+' · '+escape(n.place)+'</small><h3>'+escape(n.name)+'</h3></div><span class="at-state" data-state="'+state+'">'+stateLabel[state]+'</span></div><p class="at-brief">'+escape(cleared?n.success:n.brief)+'</p>';
    const fields=Battlefields.list(n.id),count=Battlefields.cleared(n.id);
    const field=fields.find(f=>f.id===selectedField)||fields[Math.min(3,count)],scene=CampaignScenery.profile(n.id,field.id);
    html+='<div class="at-fieldhead"><h4>거점 안의 네 전장</h4><span>'+count+' / 4 돌파</span></div><div class="at-fields" role="group" aria-label="전장 풍경과 지형 살펴보기">'+fields.map((f,i)=>{
      const done=i<count,now=current&&i===Math.min(3,count);
      return '<button type="button" data-at-field="'+f.id+'" aria-pressed="'+(f.id===field.id)+'" onclick="CampaignAtlas.field(\''+f.id+'\')"><b>'+('0'+(i+1))+' '+escape(f.name)+'</b><span>'+(done?'수복 완료':now?'다음 방어전':'미개척 · 미리보기')+'</span></button>';
    }).join('')+'</div>';
    if(scene.source)html+='<figure class="at-landscape"><img src="'+attr(scene.source)+'" width="1050" height="350" alt="'+attr(n.place+'의 '+scene.label+' 전장 풍경')+'" loading="lazy" decoding="async"><figcaption>'+escape(scene.label)+'<span>창작 전장 '+(field.index+1)+'/4</span></figcaption></figure>';
    html+='<div class="at-fieldbrief"><p>'+escape(field.story)+'</p><dl><dt>지형</dt><dd>'+escape(['윗길','가운뎃길','아랫길'][field.lane]+' · '+Battlefields.terrain[field.terrain].name)+'</dd><dt>전투 효과</dt><dd>'+escape(Battlefields.terrain[field.terrain].tip)+'</dd><dt>적의 진입</dt><dd>'+escape(Battlefields.approachNames[field.approach])+'</dd><dt>증원</dt><dd>'+escape(Battlefields.traitNames[field.trait])+'</dd></dl></div>';
    if(current)html+='<p class="at-cue">밤 방어에 성공하면 다음 전장이 열립니다. '+(n.id==='baekdu'?'앞의 세 전장을 돌파하고 결전을 준비하면 마지막 봉인단에서 백귀무당을 만납니다.':count===4?'네 전장을 지켰습니다. 남은 거점 과업을 마치면 다음 지역으로 이동할 수 있습니다.':'네 전장과 거점 과업을 모두 마쳐야 다음 지역으로 이동합니다.')+'</p>';
    if(current){
      const remaining=v.requirements||[];
      html+='<h4 class="at-subtitle">'+(v.armed?'백두산 결전':'이번 거점의 목표')+'</h4>'+goals(remaining);
      if(!v.finished){
        html+=provisions(v)+specimen(v);
        if(!v.armed)html+=panelButton('CampaignAtlas.work(\'advance\')',escape(v.advanceLabel||'다음 거점으로')+' <span aria-hidden="true">›</span>','at-primary',!v.canAdvance);
        if(v.when)html+='<p class="at-cue">'+escape(v.when)+'</p>';
        if(!v.stock?.length&&remaining.some(g=>g.label.includes('정화')&&g.have<g.need))html+='<p class="at-cue">밤에 귀약수를 쓰러뜨리고 새벽에 이 지도를 열어 견본을 감별하세요.</p>';
      }
    }else if(!cleared){
      const route=v.routes?.find(r=>r.id===n.id&&r.open);
      if(route)html+=panelButton('CampaignAtlas.route(\''+n.id+'\')','이 항로로 출항 <span aria-hidden="true">›</span>','at-primary',!v.canWork||route.can===false);
      const req=(n.prereqs||[]).map(p=>node(p)?.name).filter(Boolean);
      if(req.length&&!route)html+='<p class="at-cue">선행 거점 · '+escape(req.join(' · '))+'</p>';
      if(!route)html+=panelButton('CampaignAtlas.home()','현재 거점으로 돌아가기','at-secondary at-home');
    }else if(v.finished&&n.id===v.nodeId){
      html+=panelButton('CampaignAtlas.tab(\'lore\')','약방의 뒷이야기 읽기 ›','at-primary')+specimen(v);
    }
    const benefits=[];
    if(v.bonusGold)benefits.push('야간 방어 성공 시 구휼망 수익 '+v.bonusGold+'냥');
    if(v.shipment)benefits.push('다음 보급 · '+v.shipment.name+'에서 '+v.shipment.herb+' 1개 도착');
    if(v.visitorBonus)benefits.push('희귀 상인 기본 방문 확률 +'+Number((v.visitorBonus*100).toFixed(1))+'%p · 기상 보정 전');
    if(benefits.length&&(current||v.finished))html+='<details class="at-note"><summary>수복한 약방의 지원</summary>'+benefits.map(b=>'<p>'+escape(b)+'</p>').join('')+'</details>';
    return html+journal(n,current,cleared)+'</article>';
  }
  function paras(text) {
    return (Array.isArray(text)?text:[text]).filter(Boolean).map(p=>'<p>'+escape(p)+'</p>').join('');
  }
  function lore(v) {
    const people=CampaignBook.people||[],r=CampaignBook.record;
    return '<article class="at-lore"><header><span aria-hidden="true">本草</span><small>백귀본초 · 신사괴질</small><h3>두 사람이 지킨 약방</h3></header>'+paras(CampaignBook.prologue)+people.map(p=>'<details class="at-note"><summary>'+escape(p.name)+' <small>'+escape(p.role)+'</small></summary>'+paras(p.story)+'</details>').join('')+'<details class="at-note"><summary>귀약당의 귀물</summary>'+CampaignBook.bestiary.map(b=>'<p><b>'+escape(b.name)+'</b>'+escape(b.text)+'</p>').join('')+'</details>'+(v.finished?'<h4>귀향</h4>'+paras(CampaignBook.ending):'')+(r?'<aside class="at-record"><h4>실록에서 온 한 줄</h4>'+paras(r.text)+(r.url?'<a href="'+attr(r.url)+'" target="_blank" rel="noopener noreferrer">'+escape(r.label||'실록 원문')+' ↗</a>':'')+paras(CampaignBook.fiction)+'</aside>':'')+'</article>';
  }
  function panel() {
    const v=Campaign.view();
    if(lastNode!==v.nodeId||!chosen)reset();
    const active=node(v.nodeId),s=getScale(active);
    const stages='<details class="at-stages"><summary>통솔 범위 · '+(v.finished?8:v.index+1)+' / '+CampaignBook.scales.length+'단계</summary><ol>'+CampaignBook.scales.map((scale,i)=>{
      const state=v.finished||i<v.index?'수복':i===v.index?'현재':'미개척';
      return '<li><button type="button" onclick="CampaignAtlas.stage('+i+')"><b>'+escape(scale.label)+'</b><span>'+state+'</span></button></li>';
    }).join('')+'</ol></details>';
    const bar='<header class="at-mast"><div class="at-kicker">百鬼本草 <i></i> 순행첩</div><div class="at-mastline"><h3>'+escape(v.finished?'동아시아 제패':s.label)+'</h3><span>전장 <b>'+Battlefields.total()+'</b> / 44</span></div><div class="at-mastfoot">'+escape(active.place)+' · '+escape(active.name)+' · 지역 수복 '+v.record.length+' / 11</div></header>';
    return '<section class="at-atlas" aria-label="백귀본초 순행첩">'+bar+tabs()+(page==='lore'?lore(v):regions()+mapCanvas(v)+nodePanel(v)+stages)+'</section>';
  }
  function rerender(focusSelector) {
    if(activePanel!=='atlas')return;
    const root=$('sheetContent'),top=root.scrollTop;
    root.innerHTML=panel();root.scrollTop=top;
    if(focusSelector)root.querySelector(focusSelector)?.focus({preventScroll:true});
  }
  function tab(next) {
    if(!['map','lore'].includes(next))return;
    page=next;rerender('.at-tabs [aria-pressed=true]');
  }
  function showPlate(next) {
    if(!sheets[next])return;
    plate=next;
    if(!(chosen in sheets[next].pins)){
      const current=Campaign.nodeId();chosen=current in sheets[next].pins?current:(next==='sea'?'qing':'soljae');
    }
    examineResult='';rerender('.at-plates [aria-pressed=true]');
  }
  function inspect(id) {
    if(!node(id))return;
    chosen=id;examineResult='';selectedField='';rerender('.at-pin[aria-pressed=true]');
  }
  function field(id){
    if(!Battlefields.list(chosen).some(f=>f.id===id))return;
    selectedField=id;rerender('.at-fields [aria-pressed=true]');
  }
  function stage(i) {
    const n=CampaignBook.nodes.find(item=>item.scale===i);
    if(!n)return;
    chosen=n.id;plate=pinGroup(chosen);page='map';examineResult='';selectedField='';
    rerender('.at-pin[aria-pressed=true]');
    $('sheetContent').querySelector('.at-mapbox')?.scrollIntoView({block:'start',behavior:'instant'});
  }
  function home() { reset();rerender('.at-pin[aria-pressed=true]'); }
  function work(action) {
    const before=Campaign.nodeId();
    Campaign.act(action);
    if(Campaign.nodeId()!==before)reset();
    rerender();
  }
  function route(id) {
    Campaign.act('route',id);reset();rerender();
  }
  function cycle(i) {
    const stock=Campaign.view().stock.filter(s=>s.qty>0);
    if(!stock[i])return;
    selectedSample=stock[i].id;examineResult='';rerender('.at-sample button');
  }
  function identify(index,opt) {
    const stock=Campaign.view().stock.filter(s=>s.qty>0),sample=stock[index],choice=sample?.options?.[opt];
    if(!choice)return;
    const result=Campaign.act('purify',sample.id,choice);
    examineResult=result?choice+' 정화 · 약장에 1개를 넣었습니다.':choice!==sample.id?'견본과 맞지 않습니다. 단서를 다시 살펴보세요.':'약장 여유분과 현재 일과를 확인하세요.';
    rerender('.at-options button:not(:disabled)');
  }
  // The map button and terrain strip say when the map holds something to do; the dawn departure window closes once scouts leave.
  function cue() {
    if(!Campaign.isJourneyDay()||S.phase!=='prep')return null;
    const v=Campaign.view(),open=new Set(v.requirements.filter(g=>g.have<g.need).map(g=>g.key));
    if(v.canAdvance)return {kind:'go',text:v.nodeId==='baekdu'?'결전 선포 가능 ›':'정찰 전 출정 가능 ›',tip:v.when};
    if(v.finished||v.armed)return null;
    if(!open.size)return {kind:'wait',text:'내일 새벽 출정 ›',tip:v.when};
    if(v.canPurify&&open.has('purified'))return {kind:'task',text:'표본 감별 ›',tip:'격리 표본을 지도에서 감별·정화할 수 있습니다.'};
    if(v.canSupply&&open.has('supply'))return {kind:'task',text:'구휼 납품 ›',tip:'구휼 물자를 지도에서 인계할 수 있습니다.'};
    return null;
  }
  function hud() {
    const n=node(Campaign.nodeId());if(!n)return;
    const f=Battlefields.current(),active=Battlefields.active();
    setText('atCurrentPlace',n.name);setText('fieldTitle',f.name);setText('chapter','전장 '+(f.index+1)+' / 4');
    setText('terrainBriefLabel',active?['윗길','가운뎃길','아랫길'][f.lane]+' · '+Battlefields.terrain[f.terrain].name:'이전 기록의 하루 · 다음 날 지형 적용');
    const brief=$('terrainBrief');if(brief)brief.title=active?Battlefields.summary():'진행하던 의뢰와 전투를 보존합니다.';
    const c=cue(),door=$('atlasDoor'),tag=c?c.kind+'|'+c.text:'';
    if(door&&door.dataset.cueTag!==tag){
      door.dataset.cueTag=tag;door.dataset.cue=c?c.kind:'';if(brief)brief.dataset.cue=c?c.kind:'';
      setText('terrainBriefCue',c?c.text:'전장 효과 ›');
      door.dataset.node='';
    }
    const place=n.name+(c?' · '+c.text.replace(' ›',''):'')+' · 순행 지도 열기';
    const e=$('atlasDoor');if(e&&e.dataset.node!==f.id){
      $('battle').setAttribute('aria-label',n.name+' '+f.name+' 전장. 야영 중 두 칸을 눌러 배치하고 전투 중 아군을 누르면 능력치를 봅니다.');
      e.dataset.node=f.id;e.title=place;e.setAttribute('aria-label',e.title);
    }
  }
  return {panel,reset,tab,showPlate,inspect,field,stage,home,work,route,cycle,identify,hud};
})();


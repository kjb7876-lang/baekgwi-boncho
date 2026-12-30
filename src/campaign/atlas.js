
/* Mobile campaign gazetteer. The model owns progress and the printed evidence. */
const CampaignAtlas = (() => {
  'use strict';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, key => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[key]));
  const attr = escape;
  // Every pin names the slip's place [x,y]; a thin line ties the slip to the true position in AtlasMaps.
  const sheets = {
    land: {
      label:'조선 육로', caption:'나루에서 팔도까지',
      note:'19세기 목판 지도 「해좌전도」의 산줄기·물길·바다 표현을 따라 새로 그렸습니다. 솔재현과 나루는 지어낸 곳입니다.',
      pins:{soljae:[44,72,'약방'],ferry:[44,115,'나루'],pyeongyang:[44,158,'평양'],hwanghae:[44,201,'황해도'],hanyang:[52,244,'한양'],peninsula:[262,238,'팔도']}
    },
    sea: {
      label:'동방 해로', caption:'사해의 약재길',
      note:'17세기 「천하여지도」의 산·이름표·물결 표현을 따라 새로 그렸습니다. 황하는 1855년에 바뀌기 전의 물길입니다.',
      pins:{qing:[78,40,'청'],japan:[281,131,'일본'],ryukyu:[250,190,'류큐'],vietnam:[118,250,'베트남'],baekdu:[256,25,'백두산'],peninsula:[241,66,'조선']}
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
  const ink='#3b3a2c';
  function hanja(items,fill,halo) {
    return '<g font-family="Seogwan,serif" font-weight="700" fill="'+(fill||ink)+'"'+(halo?' stroke="'+halo+'" stroke-linejoin="round" paint-order="stroke"':'')+'>'+items.map(([size,chars])=>'<text font-size="'+size+'"'+(halo?' stroke-width="'+(size*.18).toFixed(2)+'"':'')+' x="'+chars.map(c=>c[1]).join(' ')+'" y="'+chars.map(c=>(c[2]+size*.88).toFixed(1)).join(' ')+'">'+chars.map(c=>c[0]).join('')+'</text>').join('')+'</g>';
  }
  const water=(d,w)=>'<path d="'+d+'" fill="none" stroke="#4c7189" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
  function titleBox(title) {
    const size=title[0],xs=title[1].map(c=>c[1]),y=title[1][0][2],x=Math.min(...xs)-5,w=Math.max(...xs)+size+5-x;
    return '<g fill="#eadcb6" stroke="'+ink+'"><rect x="'+x+'" y="'+(y-3.5)+'" width="'+w+'" height="'+(size+7)+'" stroke-width="1.1"/><rect x="'+(x+1.8)+'" y="'+(y-1.7)+'" width="'+(w-3.6)+'" height="'+(size+3.4)+'" fill="none" stroke-width=".4"/></g>'+hanja([title]);
  }
  const frame=([w,h])=>'<g fill="none" stroke="'+ink+'"><rect x="3" y="3" width="'+(w-6)+'" height="'+(h-6)+'" stroke-width="1.3"/><rect x="5.6" y="5.6" width="'+(w-11.2)+'" height="'+(h-11.2)+'" stroke-width=".45"/></g>';
  // 해좌전도: 바닷가의 푸른 붓질, 이어진 산줄기, 외줄 길, 도마다 색이 다른 고을 동그라미, 뱃길로 이은 섬.
  function landSheet(m) {
    const [w,h]=m.view,isles='M'+(m.ulleung[0]-5)+' '+m.ulleung[1]+'a5 3.6 0 1 0 10 0a5 3.6 0 1 0-10 0M'+(m.usan[0]-2.6)+' '+m.usan[1]+'a2.6 1.9 0 1 0 5.2 0a2.6 1.9 0 1 0-5.2 0';
    const tone={p:'#c98a3c',h:'#8d6a9a',w:'#3f5f7c',g:'#d9b24a',k:'#5f8a6b',c:'#b8764f',y:'#7f8f4a',j:'#b5483a',z:'#b5483a'};
    const shore=m.coast+m.tsushima+isles;
    return '<rect width="'+w+'" height="'+h+'" fill="#e3d3aa"/><rect width="'+w+'" height="'+h+'" fill="url(#atHanji)"/>'+
      '<g fill="none" stroke="#5b86a0" stroke-linejoin="round"><path d="'+shore+'" stroke-width="11" opacity=".2"/><path d="'+shore+'" stroke-width="6.5" opacity=".34"/><path d="'+shore+'" stroke-width="3" opacity=".6"/></g>'+
      water(m.ways,1.1)+
      '<path d="'+shore+'" fill="#efe3c1" stroke="'+ink+'" stroke-width=".8" stroke-linejoin="round"/>'+
      '<path d="'+m.ridge+'" fill="#8b9a78" fill-opacity=".5" stroke="#4e5a45" stroke-width=".6" stroke-linejoin="round"/>'+
      water(m.rivers,1.2)+water(m.frontier,2.2)+
      '<path d="'+m.roads+'" fill="none" stroke="#a2543c" stroke-width=".6" opacity=".7"/>'+
      Object.entries(m.towns).map(([k,d])=>'<path d="'+d+'" fill="'+tone[k]+'" stroke="'+ink+'" stroke-width=".35"/>').join('')+
      '<path d="M'+(m.peak[0]-9)+' '+(m.peak[1]+4)+'q4-3 5-9l3-5 2 1.6 3-.6 2 4q2 6 6 9z" fill="#f6f0dd" stroke="'+ink+'" stroke-width=".8" stroke-linejoin="round"/><ellipse cx="'+(m.peak[0]+.6)+'" cy="'+(m.peak[1]-6.4)+'" rx="2.6" ry="1.2" fill="#5b86a0"/>'+
      hanja(m.labels,ink,'#efe3c1')+titleBox(m.title)+frame(m.view);
  }
  // 천하여지도: 황토빛 땅, 따로 선 푸른 산, 도마다 색이 다른 이름 쪽지, 마름모 물결.
  function seaSheet(m) {
    const [w,h]=m.view,tone={r:'#a8402f',b:'#3d6478',g:'#5d7046'};
    return '<rect width="'+w+'" height="'+h+'" fill="#a9a67c"/><rect width="'+w+'" height="'+h+'" fill="url(#atWave)"/>'+
      '<g stroke="#4d4a35" stroke-width=".7" stroke-linejoin="round"><path d="'+m.coast+'" fill="#d8bd80"/><path d="'+m.joseon+'" fill="#ecdcb0"/></g>'+
      '<path d="'+m.rivers+'" fill="none" stroke="#a98a4c" stroke-width="2.4" stroke-linejoin="round"/><path d="'+m.rivers+'" fill="none" stroke="#e6d19b" stroke-width="1.2" stroke-linejoin="round"/>'+
      '<path d="'+m.wall+'" fill="none" stroke="#5a4a36" stroke-width=".8"/>'+
      '<path d="'+m.ridge+'" fill="#54693f" stroke="#34432b" stroke-width=".5" stroke-linejoin="round"/><path d="'+m.spine+'" fill="#6d7f55" stroke="#3f4d34" stroke-width=".35"/>'+
      m.slips.map(([t,x,y,label])=>{const ww=label[1].length*label[0]*1.03+4,hh=label[0]+3.4;return '<rect x="'+(x-ww/2).toFixed(1)+'" y="'+(y-hh/2).toFixed(1)+'" width="'+ww.toFixed(1)+'" height="'+hh.toFixed(1)+'" fill="'+tone[t]+'" stroke="#33301f" stroke-width=".5"/>'+hanja([label],'#f7ecd0');}).join('')+
      hanja(m.labels)+titleBox(m.title)+frame(m.view);
  }
  function woodcut(type) {
    const defs='<defs><pattern id="atHanji" width="46" height="38" patternUnits="userSpaceOnUse"><path d="M2 9q9-3 17 1m9 12q7 2 13-2M6 31q6-2 9 1m16-27q5 1 9-1" fill="none" stroke="#a48d59" stroke-width=".5" opacity=".28"/></pattern><pattern id="atWave" width="17" height="10" patternUnits="userSpaceOnUse"><path d="M0 5 8.5 0 17 5 8.5 10z M4 5.2 8.5 2.6M6.4 6.4l3.6-2" fill="none" stroke="#6b6b47" stroke-width=".5" opacity=".5"/></pattern></defs>';
    return defs+(type==='land'?landSheet:seaSheet)(AtlasMaps[type]);
  }
  const status = (id,v) => v.record.includes(id)?'clear':v.nodeId===id?'current':v.routes?.some(r=>r.id===id&&r.open)?'open':'later';
  const stateLabel = {clear:'수복',current:'현재 거점',open:'항로 선택 가능',later:'미개척'};
  function mapCanvas(v) {
    const chart=sheets[plate],map=AtlasMaps[plate],[w,h]=map.view;
    let paths='';
    for(const [from,to,shape] of map.edges) {
      const cleared=v.record.includes(from)&&v.record.includes(to), approaching=to===v.nodeId&&v.record.includes(from);
      paths+='<path d="'+shape+'" fill="none" stroke="'+(cleared?'#2f5c42':approaching?'#a5371f':'#4d4f3a')+'" stroke-width="'+(cleared||approaching?'2':'1.2')+'" stroke-dasharray="'+(cleared?'0':'2.2 3.2')+'" opacity="'+(cleared||approaching?'.95':'.72')+'"/>';
    }
    for(const [id,[x,y]] of Object.entries(chart.pins)) {
      const [px,py]=map.places[id],on=id===chosen;
      paths+='<path d="M'+x+' '+y+'L'+px+' '+py+'" stroke="'+(on?'#1f3a2c':ink)+'" stroke-width="'+(on?'1.3':'.7')+'" opacity="'+(on?'1':'.7')+'"/><circle cx="'+px+'" cy="'+py+'" r="3.6" fill="#f7ecd0" stroke="'+(on?'#a5371f':ink)+'" stroke-width="1.3"'+(id==='soljae'||id==='ferry'?' stroke-dasharray="1.8 1.2"':'')+'/><circle cx="'+px+'" cy="'+py+'" r="1.4" fill="'+(on?'#a5371f':ink)+'"/>';
    }
    const markers=Object.entries(chart.pins).map(([id,[x,y,label]])=>{
      const n=node(id),s=status(id,v),selected=id===chosen;
      return '<button type="button" class="at-pin" style="--x:'+(x/w*100).toFixed(2)+'%;--y:'+(y/h*100).toFixed(2)+'%" data-at-pin="'+id+'" data-state="'+s+'" aria-label="'+attr(n.name+' · '+stateLabel[s])+'" aria-pressed="'+selected+'" onclick="CampaignAtlas.inspect(\''+id+'\')"><span><i aria-hidden="true">'+(s==='clear'?'✓':s==='current'?'◆':'')+'</i>'+escape(label)+'</span></button>';
    }).join('');
    return '<div class="at-mapbox" data-plate="'+plate+'" role="group" aria-label="'+chart.label+' 지도" style="aspect-ratio:'+w+' / '+h+'"><svg viewBox="0 0 '+w+' '+h+'" aria-hidden="true">'+woodcut(plate)+paths+'</svg>'+markers+'</div><p class="at-mapnote">'+chart.note+'</p>';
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
    if(current)html+='<p class="at-cue">밤 방어에 성공하면 다음 전장이 열립니다. '+(n.id==='baekdu'?'앞의 세 전장을 돌파하고 결전을 준비하면 마지막 무당터에서 백귀무당을 만납니다.':count===4?'네 전장을 지켰습니다. 남은 거점 과업을 마치면 다음 지역으로 이동할 수 있습니다.':'네 전장과 거점 과업을 모두 마쳐야 다음 지역으로 이동합니다.')+'</p>';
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
    if((current||cleared)&&Ceremony.able())html+=panelButton('Ceremony.chapter({'+(cleared?'mend':'arrive')+':\''+n.id+'\'})','거점 이야기 다시 펼치기','at-replay');
    return html+journal(n,current,cleared)+'</article>';
  }
  function paras(text) {
    return (Array.isArray(text)?text:[text]).filter(Boolean).map(p=>'<p>'+escape(p)+'</p>').join('');
  }
  function lore(v) {
    const people=CampaignBook.people||[],r=CampaignBook.record;
    return '<article class="at-lore"><header><span aria-hidden="true">本草</span><small>백귀본초 · 신사괴질</small><h3>세 사람이 지킨 약방</h3></header>'+paras(CampaignBook.prologue)+people.map(p=>'<details class="at-note"><summary>'+escape(p.name)+' <small>'+escape(p.role)+'</small></summary>'+paras(p.story)+'</details>').join('')+'<details class="at-note"><summary>귀약당의 귀물</summary>'+CampaignBook.bestiary.map(b=>'<p><b>'+escape(b.name)+'</b>'+escape(b.text)+'</p>').join('')+'</details>'+(v.finished?'<h4>귀향</h4>'+paras(CampaignBook.ending)+(Ceremony.able()?panelButton('Ceremony.home(true)','귀향 두루마리 다시 펼치기','at-replay'):''):'')+(r?'<aside class="at-record"><h4>실록에서 온 한 줄</h4>'+paras(r.text)+(r.url?'<a href="'+attr(r.url)+'" target="_blank" rel="noopener noreferrer">'+escape(r.label||'실록 원문')+' ↗</a>':'')+paras(CampaignBook.fiction)+'</aside>':'')+'</article>';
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
    const now=Campaign.nodeId();
    if(now!==before)reset();
    rerender();
    // The page is already redrawn beneath; the story of the road is told over it.
    if(action==='advance'&&now!==before)Ceremony.chapter({mend:before,arrive:now});
    else if(action==='advance'&&Campaign.view().armed)Ceremony.chapter({duel:true});
  }
  function route(id) {
    const moved=Campaign.act('route',id);reset();rerender();if(moved)Ceremony.chapter({arrive:id});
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
  return {panel,reset,tab,showPlate,inspect,field,stage,home,work,route,cycle,identify,hud,cue,sheet:woodcut};
})();


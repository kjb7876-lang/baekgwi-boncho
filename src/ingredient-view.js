const IngredientView=(()=>{
  const esc=ArchivePlay.escape;
  function icon(id) {
    if(id==='생강')return '<span class="herb-illustration ginger-art" aria-hidden="true"></span>';
    return HerbArt.svg(id);
  }
  function preferred(s,selected) {
    const need=Object.keys(Rx.materialCost(s.day?.formula?.base,s));
    const owned=Object.keys(s.inventory).filter(x=>s.inventory[x]>0&&IngredientStock.known(x));
    return [...new Set([selected,...need,...IngredientStock.core,...owned])].filter(IngredientStock.known).slice(0,44);
  }
  function option(id,selected,s){
    return '<option value="'+esc(id)+'" '+(id===selected?'selected':'')+'>'+esc(id==='mixed'?'혼합 조달':id+' · '+(s.inventory[id]||0)+'개')+'</option>';
  }
  function options(s,kind,selected,query=''){
    const q=query.trim();
    const items=q?IngredientStock.find(q).sort((a,b)=>Number(b===q)-Number(a===q)).slice(0,45):preferred(s,selected);
    if(!items.length)return '<option value="">일치하는 약재 없음</option>';
    const pinned=kind==='crop'?['mixed']:[];
    return [...new Set([...pinned,selected,...items])].filter(Boolean).map(id=>option(id,selected,s)).join('');
  }
  function picker(s,kind,selected){
    return '<div class="ingredient-picker" data-ing-kind="'+kind+'"><label>약재 이름 검색<input data-ingredient-search type="search" maxlength="60" enterkeyhint="search" placeholder="예: 백작약, 대추" oninput="IngredientView.filter(this)"></label><label>약재 선택<select data-ingredient-select onchange="if(this.value){this.focus();Economy.act(\''+kind+':\'+this.value)}">'+options(s,kind,selected)+'</select></label></div>';
  }
  function filter(input){
    const root=input.closest('.ingredient-picker'),select=root?.querySelector('[data-ingredient-select]');
    if(select)select.innerHTML=options(S,root.dataset.ingKind,select.value,input.value);
  }
  // Traditional terms from the user-provided study text (not battle effects).
  function efficacyNote(id){
    const e=typeof HerbEfficacy!=='undefined'?HerbEfficacy.find(id,StudyHerbs[id]?.hanja):null;
    if(!e)return '';
    return '<p class="ingredient-efficacy"><b>전통 효능(학습자료)</b> '+esc(e.effects)+' · 주치 '+esc(e.indications)+
      (/개별 주의 미기재/.test(e.caution)?'':' · <b>주의</b> '+esc(e.caution))+'<br><small>'+esc(e.group)+' · 전통 용어 정리이며 복용 지침이나 전투 효과가 아닙니다.</small></p>';
  }
  function record(s,id){
    const links=IngredientStock.uses(id),records=links.slice(0,4).map(key=>MateriaCatalogue.get(key)).filter(Boolean);
    return '<div class="ingredient-record">'+icon(id)+'<div><strong>'+esc(id)+'</strong><p>보유 '+(s.inventory[id]||0)+'개 · 수록 처방 '+links.length+'종</p>'+
      '<p>출전의 재료 표기입니다. 포제품·추출물·부재료를 포함하며, 별도 이름의 재고는 임의로 대체하지 않습니다.</p>'+records.map(p=>'<button type="button" class="eco-btn" data-formula="'+esc(p.key)+'" onclick="RxLibrary.open(&quot;browse&quot;,this.dataset.formula)">'+esc(p.name)+'</button>').join('')+
      efficacyNote(id)+
      (Object.hasOwn(StudyHerbs,id)?'<button type="button" class="eco-btn" data-herb="'+esc(id)+'" onclick="StudyUI.open({tab:&quot;herb&quot;,herb:this.dataset.herb})">본초 공부</button>':'')+'</div></div>';
  }
  function variantButton(key,id){
    if(!key||S.day?.stage!=='intel'||S.phase!=='prep')return '';
    const variant=IngredientStock.get(key,id);
    if(!variant)return '';
    return '<button class="variant-select" type="button" data-formula="'+esc(key)+'" data-variant="'+esc(id)+'" onclick="Rx.pickMaterials(this.dataset.formula,this.dataset.variant)">이 기록의 재료로 원방 선택 · '+Object.keys(variant.cost).length+'종</button>';
  }
  function fieldList(needs){
    const pool=S.day.harvest?.pool||IngredientStock.field;
    const entries=needs.map(([id,qty])=>[id,qty,S.inventory[id]||0]);
    const missing=entries.filter(([,qty,have])=>have<qty).length;
    const chips=entries.filter(([id,qty,have])=>pool.includes(id)&&have<qty).slice(0,4).map(([id,qty,have])=>'<span class="short" data-slot="'+pool.indexOf(id)+'">'+esc(id)+' '+have+'/'+qty+'</span>');
    return '<span class="ingredient-total">'+(missing?'부족 '+missing+' / '+entries.length+'종':'한 첩분 확보')+'</span>'+chips.join('');
  }
  function fieldControls(h){
    if(!h.pool||!h.turned&&Object.keys(Rx.materialCost(S.day.formula.base)).every(id=>h.pool.includes(id)))return '';
    return '<div class="ingredient-field-tools"><small>교환 2회 성공마다 밭 밖의 부족 재료 1개 입고</small><button id="rotateFurrow" type="button" onclick="Weather.rotateField()" disabled>'+(h.turned?'이랑 교체 완료':'다음 이랑 · 2초')+'</button></div>';
  }
  return {icon,preferred,picker,filter,record,variantButton,fieldList,fieldControls};
})();

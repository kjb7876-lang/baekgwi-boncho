const IngredientView=(()=>{
  const esc=ArchivePlay.escape;
  const shapes={
    root:'<path fill="#d7b982" d="M49 11q-10 6-9 21-9-5-15 2 1 7 11 6-4 13-10 19 12-3 19-14l2 15 5-16 10 6-4-13 10-3q-6-7-14-4 3-14-5-19Z"/><path fill="none" stroke="#728b4f" d="M49 14q0-10 13-11M48 13q-6-9-11-7"/>',
    fruit:'<path fill="none" stroke="#647651" d="M44 18q-1-10 9-14m-10 9q-6-7-15-5"/><path fill="#e58b59" d="M21 34c1-16 16-19 23-13 6-7 21-3 24 9 4 13-7 25-21 25-13 1-27-8-26-21Z"/><path fill="#ffd08f" stroke="none" d="M29 33q0-7 8-8l3 3q-5 0-8 9Z"/>',
    leaf:'<path fill="#a8be76" d="M20 50C22 21 37 13 68 9 65 38 47 51 20 50Z"/><path fill="none" stroke="#568159" d="M22 56 59 17M35 42l-1-14m10 6 13-2"/>',
    flower:'<path fill="none" stroke="#55734c" d="M44 37q0 16 7 22m-4-10q9-7 17-6"/><path fill="#ef9bad" d="M34 36Q17 39 21 29Q14 16 28 15Q30 2 43 11Q54 2 61 15Q78 18 67 28Q69 41 54 37Q41 46 34 36Z"/><circle cx="45" cy="24" r="7" fill="#f8d57c"/>',
    mineral:'<path fill="#d8dbda" d="m20 48 8-25 31-10 13 20-9 17-27 7Z"/><path fill="#f3f0da" d="m28 23 21 4 10-14-31 10Z"/><path fill="none" d="m28 23 9 19 12-15 23 6m-35 9-1 15m1-15 26 8"/>',
    bark:'<path fill="#bc8b5d" d="M24 46 48 15q9-8 20 1v9L46 54q-11 6-22-8Z"/><ellipse cx="56" cy="21" rx="12" ry="7" fill="#dfb47c"/><path fill="none" d="M51 20q9-5 11 2m-30 24 17-23m-12 26 13-16"/>',
    pouch:'<path fill="#d6be92" d="m35 18-4-11 27 1-4 11q12 10 14 22 0 15-23 16-23-2-23-16 0-12 13-23Z"/><path fill="none" stroke="#867253" d="M34 18h20m-20 3 20 1m-18-3-8 8m25-6 10 6"/><path fill="#b76e59" stroke="none" d="M36 33h17v12H36z"/>',
    jar:'<path fill="#92b7a4" d="M36 13h18v8q13 7 14 18 1 15-21 17-25-1-25-16 1-11 14-19Z"/><path fill="#b98658" d="M31 7h28v9H31Z"/><path fill="#ece0ab" stroke="none" d="M29 33h31v11H29z"/>'
  };
  function icon(id) {
    if(id==='생강')return '<span class="herb-illustration ginger-art" aria-hidden="true"></span>';
    return '<svg class="herb-illustration" viewBox="13 1 63 63" aria-hidden="true" focusable="false"><g stroke="#493d2e" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+shapes[IngredientStock.iconType(id)]+'</g></svg>';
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

const StudyBridge=(()=>{
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function displayText(value){
    return String(value||'').replace(/&(quot|amp|lt|gt|#39);/g,(_,k)=>({quot:'"',amp:'&',lt:'<',gt:'>','#39':"'"}[k])).trim();
  }
  function observations(report){
    return report.visible.filter(clue=>!clue.possible&&['neighbor','outside'].includes(clue.place))
      .slice(0,4).map(clue=>({from:clue.place,text:displayText(clue.text).slice(0,300)}));
  }
  function catalogue(key){
    const entry=MateriaCatalogue.get(key);
    if(!entry)return;
    if(entry.official)StudyUI.open({tab:'formula',key:entry.key});
    else RxLibrary.open('browse',entry.key);
  }
  function button(key,caption){
    if(!MateriaCatalogue.get(key))return '';
    return '<button class="study-inline" type="button" data-formula="'+escape(key)+'" onclick="StudyBridge.catalogue(this.dataset.formula)">'+escape(caption)+'</button>';
  }
  function harvest(){
    const herb=S.day?.harvest?.lastHerb;
    if(IngredientStock.known(herb)&&!Object.hasOwn(StudyHerbs,herb)){Economy.inspectHerb(herb);return;}
    StudyUI.open(StudyHerbs[herb]?{tab:'herb',herb}:{tab:'herb'});
  }
  function recap(comparison){
    if(!comparison||!MateriaCatalogue.get(comparison.reference))return '';
    const entry=MateriaCatalogue.get(comparison.reference),selected=MateriaCatalogue.get(comparison.name);
    const clues=Array.isArray(comparison.studyClues)?comparison.studyClues:null;
    const clueMarkup=clues?.length?'<ul>'+clues.map(c=>'<li><b>'+(c.from==='neighbor'?'옆 고을':'성 밖 나루')+'</b> '+escape(c.text)+'</li>').join('')+'</ul>':
      '<p>'+(comparison.studyCommission?'오늘은 서고에서 원방을 지정한 의뢰였습니다.':clues?'봉인할 때까지 구체적으로 확인된 회신이 없었습니다.':'이 저장 기록에는 봉인 때의 회신이 남아 있지 않습니다.')+'</p>';
    const actions=[button(entry.key,(entry.official?'대조 원방 공부 · ':'대조 원방 읽기 · ')+entry.name)];
    if(selected&&selected.key!==entry.key&&selected.official&&entry.official)
      actions.push('<button type="button" class="study-inline" data-base="'+escape(selected.key)+'" data-other="'+escape(entry.key)+'" onclick="StudyUI.open({tab:&quot;formula&quot;,key:this.dataset.base,pair:this.dataset.other})">내 선택과 구성 비교</button>');
    return '<section class="nightStudy"><h4>봉인할 때 알았던 단서</h4>'+clueMarkup+'<p class="study-recap-note">조응 점수는 이 전투의 규칙입니다. 원방을 열어 문헌의 주치와 대조해 보세요.</p><div class="study-recap-actions">'+actions.join('')+'</div></section>';
  }
  return {catalogue,observations,harvest,button,recap};
})();

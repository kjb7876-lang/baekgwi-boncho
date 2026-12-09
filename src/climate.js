const DayClimate=(()=>{
  const neutral={id:'clear',label:'평온',glyph:'平',duration:0,harvest:1,farm:1,brew:1,trade:1,rare:1,hire:1,ally:1,enemy:1,scout:0};
  const make=(id,label,glyph,duration,values)=>Object.freeze({...neutral,id,label,glyph,duration,...values});
  const climates={
    clear:make('clear','맑은 하늘','晴',124,{harvest:1.08,farm:1.06,brew:1.05,trade:.96,rare:1.12,hire:.96,ally:1.05,enemy:1.04,scout:8}),
    rain:make('rain','단비','雨',132,{harvest:1.20,farm:1.26,brew:.94,trade:.91,rare:.92,hire:1.04,ally:.94,enemy:.87,scout:-6}),
    frost:make('frost','서리','霜',118,{harvest:.95,farm:.9,brew:.96,trade:1.08,rare:.88,hire:1.03,ally:.96,enemy:.90,scout:5}),
    snow:make('snow','폭설','雪',136,{harvest:.88,farm:.74,brew:.91,trade:1.20,rare:.70,hire:1.12,ally:.90,enemy:.72,scout:-14}),
    drought:make('drought','가뭄','旱',144,{harvest:.80,farm:.68,brew:.86,trade:1.25,rare:1.18,hire:1.10,ally:.95,enemy:1.12,scout:10}),
    flood:make('flood','홍수','洪',126,{harvest:.90,farm:.78,brew:.9,trade:1.22,rare:.66,hire:1.16,ally:.92,enemy:.83,scout:-18}),
    bumper:make('bumper','풍년','豐',150,{harvest:1.4,farm:1.32,brew:1.13,trade:.82,rare:1.38,hire:.88,ally:1.10,enemy:1.03,scout:12})
  };
  function init(){
    const c=S.climate;
    if(!c||!climates[c.id]||!Number.isFinite(c.left)||c.left<=0){S.climate=null;return;}
    c.left=Math.min(c.left,climates[c.id].duration);
  }
  function current(){return S.climate?.left>0?climates[S.climate.id]||neutral:neutral;}
  function remaining(){return Math.max(0,S.climate?.left||0);}
  function changed(){
    if(typeof Economy!=='undefined'&&Economy.onWeather)Economy.onWeather();
    if(typeof ready!=='undefined'&&ready){refresh();saveGame();}
  }
  function activate(id){
    const spec=climates[id];if(!spec)return false;
    S.climate={id,left:spec.duration,day:S.wave};changed();return true;
  }
  function tick(dt){
    if(!S.climate||dt<=0)return;
    S.climate.left=Math.max(0,S.climate.left-dt);
    if(S.climate.left===0){const prev=climates[S.climate.id];S.climate=null;changed();toast(prev.label+'이 걷혔습니다. 고을의 기상 보정이 끝났습니다.');}
  }
  const labels=[['harvest','수확량'],['farm','재배 속도'],['brew','전탕 속도'],['ally','아군 공격속도'],['enemy','적 이동속도'],['trade','약재 시세'],['rare','희귀 상단 확률'],['hire','고용비'],['scout','정찰 신뢰도']];
  function delta(value,points=false){const n=points?value:Math.round((value-1)*100);return(n>0?'+':'')+n+(points?'%p':'%');}
  function format(t){const s=Math.max(0,Math.ceil(t));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
  function panel(){
    const w=current();
    return '<div class="climateIntro"><span class="daySeal">'+w.glyph+'</span><div><h3>'+w.label+'</h3><p>'+(remaining()?'제'+S.climate.day+'일 날씨 윷에서 발효 · <b id="climateSheetTime">'+format(remaining())+'</b> 남음':'아침에 윷을 던져 날씨를 정하면 고을 전체에 기상이 발효됩니다.')+'</p></div></div><div class="climateLedger">'+labels.map(([k,name])=>'<div><span>'+name+'</span><b>'+delta(w[k],k==='scout')+'</b></div>').join('')+'</div><p>같은 시계가 수확과 전탕, 장시와 징집, 밤 전투와 이튿날 정찰까지 흐릅니다. 시간이 끝나면 평온으로 돌아오고, 새 날씨가 정해지면 그때부터 새 기상을 따릅니다. 일시정지와 배경 탭에서는 시계도 멈춥니다.</p>';
  }
  function hud(){
    const w=current(),left=remaining(),isActive=left>0;
    setText('climateSeal',w.glyph);setText('climateName',w.label);setText('climateTime',isActive?format(left):'기상 없음');
    if($('climateSheetTime'))setText('climateSheetTime',format(left));
    $('climateMeter').style.width=(isActive?100*left/w.duration:0)+'%';
    $('climateStatus').dataset.active=isActive?'true':'false';
  }
  return {init,current,remaining,activate,tick,hud,panel,format,delta,preview:id=>climates[id]||neutral,all:climates};
})();

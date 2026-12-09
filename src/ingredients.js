/* The printed source, game stock identity, and game quantity are separate. */
const IngredientStock=(()=>{
  const field=['당귀','황기','홍화','감초','작약','진피','생강'];
  const core=[...field,'갈근','반하','황련','산조인','건강','치자','곽향','후박','백출'];
  const listed=new Set(core),formulas=new Map(),index=new Map();
  const aliases={'大棗':'대추','대조':'대추','甘草':'감초','炙甘草':'자감초','炙甘草(炙)':'자감초','生薑':'생강','乾薑':'건강','陳皮':'진피','白朮':'백출','黃連':'황련','當歸':'당귀','赤芍藥':'적작약','白芍藥':'백작약','芍藥':'작약','川芎':'천궁','진피(陳皮)':'진피','생강즙(冲服)':'생강즙','감초초':'감초(炒)'};
  const administration=['생강','대추','등심','박하','자소','총백','죽엽','꿀','오매','반하','죽력','동변','강즙','물','술','청주','식초','소금','강조탕','대추 달인 물','생강탕','생강(燒)','술을 섞은 풀'];
  function name(raw) {
    const text=String(raw??'').normalize('NFKC').replace(/->/g,'→').replace(/\s+/g,' ').trim();
    if(!text||/[<>"'&:\[\]{}]/.test(text))return '';
    return aliases[text]||text;
  }
  function adjuncts(official) {
    if(!official.added)return [];
    const text=official.added.split('별도로 기재된 재료 · ')[1]||'';
    return administration.filter(id=>text.includes(id)&&
      (id!=='생강'||/생강(?!탕|\(燒\))/.test(text))&&
      (id!=='술'||!text.includes('술을 섞은 풀'))&&
      (id!=='대추'||!text.includes('대추 달인 물'))&&
      (id!=='물'||!text.includes('대추 달인 물')))
      .map(id=>({id,optional:/선택| 또는 /.test(text)||['물','청주','술','식초','소금','동변','술을 섞은 풀'].includes(id)}));
  }
  function register(key,id,label,rows,extras=[],url='') {
    const names=[...new Set(rows.map(row=>name(row.name??row)).filter(Boolean))];
    if(!names.length)return;
    const cost=Object.fromEntries([...new Set([...names,...extras.filter(a=>!a.optional).map(a=>a.id)])].map(n=>[n,1]));
    const variants=formulas.get(key)||[];
    variants.push({id,label,cost,names,extras,url});
    formulas.set(key,variants);
    for(const n of [...names,...extras.map(a=>a.id)]){
      listed.add(n);
      if(!index.has(n))index.set(n,new Set());
      index.get(n).add(key);
    }
  }
  for(const entry of MateriaCatalogue.entries){
    const key=entry.key,official=entry.official;
    if(official)register(key,'official','고시 제'+official.number+'번',official.ingredients,adjuncts(official),official.url);
    entry.editions.forEach((row,i)=>register(key,'edition-'+i,'방약합편 · '+row.section+' '+row.number,row.ingredients,[],row.url));
    entry.insured.forEach((row,i)=>register(key,'insured-'+i,'보험 기준처방 제'+row.number+'번',row.ingredients,[],row.url));
    if(key==='산조인탕'&&!official)register(key,'gupyu','급유방 · 외감편',
      ['산조인(초)','맥문동','지모','적복령','천궁','건강(炮)','자감초'],[],
      'https://info.mediclassics.kr/bookshelf/books/eBook/20201211_geububang_2/book.pdf');
    for(const p of entry.products)register(key,'product-'+p.id,'허가 주성분 · '+p.name,(p.ingredientText||'').split('/'),[],p.url);
    for(const ref of entry.productSources)if(!formulas.get(key)?.some(row=>row.id==='product-'+ref.representativeId))
      register(key,'product-'+ref.representativeId,'대표 품목 주성분 · '+(ref.representativeName||ref.name),ref.ingredients||[],[],ref.url);
  }
  const ids=[...core,...[...listed].filter(x=>!core.includes(x)).sort((a,b)=>a.localeCompare(b,'ko'))];
  const forms=key=>formulas.get(key)||[];
  const get=(key,id)=>id?forms(key).find(row=>row.id===id)||null:forms(key)[0]||null;
  const known=id=>listed.has(id);
  const normalized=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/\s+/g,'').trim();
  const find=query=>{const q=normalized(query);return ids.filter(id=>normalized(id).includes(q));};
  const uses=id=>[...(index.get(id)||[])];
  function hash(text) {let value=2166136261;for(const c of text)value=Math.imul(value^c.codePointAt(0),16777619);return value>>>0;}
  const ingredientArtGroups = [
    ['갈근 인삼 천궁 백출 창출 지황 숙지황 생지황 오약 황련 황금 도라지 길경 지모 천마 백작약 적작약 당귀미 당귀신 자감초 원지 향부자 세신 마황 독활 강활'.split(' '),'root'],
    ['대추 산조인 치자 행인 도인 의이인 산사 오매 오미자 사인 산수유 구기자 토사자 모과 연자 연육 연교 자소자 우방자'.split(' '),'fruit'],
    ['박하 소엽 자소엽 곽향 인진 애엽 상엽 자소 방풍 총백 형개 죽엽 목통'.split(' '),'leaf'],
    ['감국 국화 금은화 형개수 괴화 홍화'.split(' '),'flower'],
    ['망초 석고 모려 활석 용골 노감석 붕사 금박 소금 청염 동록 자석 주사'.split(' '),'mineral'],
    ['용안육 황백 후박 진피 청피 계피 계지 육계 귤홍 귤피 목단피 상백피 지골피'.split(' '),'bark'],
    ['아교 녹용 계자황 백강잠 선태 백밀 꿀 백초상 황랍 죽력 물 술 청주 대추 달인 물 소맥'.split(' '),'pouch']
  ];
  const art=new Map(ingredientArtGroups.flatMap(([names,g])=>names.map(x=>[x,g])));
  function iconType(id) {
    if(/엑스|추출|농축|말액/.test(id))return 'jar';
    return art.get(id.replace(/\(.*\)/,''))||'pouch';
  }
  function fieldPool(cost,inventory,specialty,previous=[]) {
    // The field grows for the whole night line and never grows a special herb (see Dosing).
    let banned=[];
    if(typeof Dosing!=='undefined'){const shaped=Dosing.fieldCost(cost);cost=shaped.cost;banned=shaped.banned;}
    const short=Object.keys(cost).filter(id=>(inventory[id]||0)<cost[id]);
    const first=short.filter(x=>!previous.includes(x));
    const variety=known(specialty)?[specialty]:[];
    const pool=[...new Set([...first.slice(0,6),...variety,...first,...short,...Object.keys(cost),...field,...(banned.length?core:[])])];
    return pool.filter(id=>!banned.includes(id)).slice(0,field.length);
  }
  function shortName(id) {
    const base=id.replace(/\([^)]{4,}\)/g,'').trim();
    return base.length>6?base.slice(0,5)+'…':base;
  }
  return {field,core,ids,get,forms,known,find,uses,hash,iconType,fieldPool,shortName,normalizeName:name};
})();

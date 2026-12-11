const MateriaCatalogue=(()=>{
  'use strict';
  const {entries,base18,productIndex}=HanyakReferenceData,productListHidden=!!HanyakReferenceData.productListHidden;
  const normalized=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/\s+/g,'');
  const words=query=>String(query??'').normalize('NFKC').toLowerCase().trim().split(/\s+/).filter(Boolean);
  const join=items=>normalized(items.filter(Boolean).join('|'));
  const keys=new Map(entries.map(entry=>[entry.key,entry]));
  const byId=new Map(entries.map(entry=>[entry.id,entry]));
  const names=new Map();
  const aliases=new Map();
  const documents=new Map();
  const productTerms=productIndex.map(row=>join([row.id,row.name,row.company,row.form,row.formula,row.key,row.status,row.permit]));
  const scopeTerms={official:'고시100방',classic:'방약합편',common:'표준한약처방',insured:'건강보험기준처방',product:'한약제제'};
  function remember(map,name,entry){
    if(!name)return;
    const key=normalized(name);
    if(!map.has(key))map.set(key,entry);
    else if(map.get(key)!==entry)map.set(key,null);
  }
  for(const e of entries){
    remember(names,e.name,e);
    for(const n of e.aliases)remember(aliases,n,e);
    const pids=e.products;
    e.products=pids.map(index=>productIndex[index]);
    const terms=[e.name,e.key,e.hanja,...e.aliases,...e.sources.map(s=>scopeTerms[s])];
    if(e.official){
      const o=e.official;terms.push(o.heading,o.classic,'제'+o.number+'번','고시'+o.number,'별표'+o.number);
    }
    for(const ed of e.editions)terms.push(ed.name,ed.hanja,ed.section,ed.number!=null?ed.section+ed.number:'',...(ed.aliases||[]));
    for(const c of e.common)terms.push(c.section,c.classic);
    for(const i of e.insured)terms.push(i.sourceLabel,i.authority,i.number!=null?'보험'+i.number+'번':'');
    for(const p of pids)terms.push(productTerms[p]);
    for(const p of e.productSources)terms.push(p.sourceLabel,p.representativeName,p.representativeId);
    documents.set(e,join(terms));
  }
  function get(key){return keys.get(key)||byId.get(key)||names.get(normalized(key))||aliases.get(normalized(key))||null;}
  function search(query='',scope='all'){
    const input=String(query).trim();
    const numberMatch=input.match(/^(?:(?:고시|별표)\s*(?:2\s*제)?\s*)?제?\s*(\d{1,3})\s*(?:번|호)?$/);
    const nums=numberMatch?Number(numberMatch[1]):null;
    const filters=words(input);
    const result=entries.filter(e=>scope==='all'||e.sources.includes(scope)).filter(e=>{
      if(nums!==null&&scope==='insured')return e.insured.some(row=>row.number===nums);
      if(nums!==null&&(scope==='all'||scope==='official'))return e.official?.number===nums;
      return filters.every(word=>documents.get(e).includes(word));
    });
    const ord=e=>scope==='classic'?classicalOrder(e.editions[0]):scope==='common'?e.common[0]?.number??1e6:scope==='insured'?e.insured[0]?.number??1e6:e.official?.number??1e6;
    const key=normalized(input),score=e=>!key?0:normalized(e.name)===key||normalized(e.key)===key?0:e.aliases.some(a=>normalized(a)===key)?1:normalized(e.name).startsWith(key)?2:3;
    return result.sort((a,b)=>score(a)-score(b)||ord(a)-ord(b)||a.name.localeCompare(b.name,'ko'));
  }
  function classicalOrder(row){
    if(!row)return 1e7;
    const i=['상통','중통','하통'].indexOf(row.section);
    return (i<0?9:i)*10000+(Number(row.number)||0);
  }
  function lookupProducts(query=''){
    const tokens=words(query);
    return tokens.length?productIndex.filter((p,i)=>tokens.every(token=>productTerms[i].includes(token))):productIndex;
  }
  // Index only the indication wording attached to one source. Two editions never supply
  // different halves of a match. Korean readings and printed Chinese characters share a key.
  let indicationRows=null,readingPattern=null,readings=null;
  function expandIndications(){
    if(indicationRows)return;
    indicationRows=[];
    readings=new Map(Object.entries({不眠:'불면',腹痛:'복통',頭痛:'두통',嘔吐:'구토',泄瀉:'설사',盜汗:'도한',自汗:'자한',食慾:'식욕',食欲:'식욕',發熱:'발열',惡寒:'오한',眩暈:'현훈',心悸:'심계',乾嘔:'건구',健忘:'건망',口渴:'구갈',便秘:'변비',咳嗽:'해수'}));
    function add(entry,scope,label,text,identity=''){
      if(typeof text!=='string'||!text.trim())return;
      const original=text.trim();
      indicationRows.push({entry,scope,label,original,identity});
      // Equal-length compounds limit these aliases to actual printed Korean readings.
      for(const m of original.normalize('NFKC').matchAll(/([가-힣]{2,12})\s*\(([\u3400-\u9fff]{2,12})\)/gu)){
        if(m[1].length===m[2].length&&!readings.has(m[2]))readings.set(m[2],m[1]);
      }
    }
    for(const entry of entries){
      const o=entry.official;
      if(o)add(entry,'official','고시 별표 2 · 제'+o.number+'번',o.indication);
      for(const ed of entry.editions){
        const source='방약합편 · '+ed.section+' '+(ed.number??'');
        add(entry,'classic',source+' · 주치·용도',ed.indication);
        add(entry,'classic',source+' · 원문',ed.indicationOriginal);
      }
      for(const p of entry.productSources){
        if(p.representativeName){
          const identity=[p.representativeName,p.representativeId].filter(Boolean).join(' · ');
          add(entry,'product','대표 품목 허가 효능·효과 · '+identity,p.productLabelIndication,identity);
        }
      }
    }
    readingPattern=new RegExp([...readings.keys()].sort((a,b)=>b.length-a.length).join('|'),'gu');
    for(const row of indicationRows){
      row.index=indicationKey(row.original);row.identity=indicationKey(row.identity);
    }
  }
  function indicationKey(s){
    return normalized(s).replace(readingPattern,term=>readings.get(term));
  }
  function indicationCount(scope){
    expandIndications();
    return new Set(indicationRows.filter(r=>scope==='all'||r.scope===scope).map(r=>r.entry)).size;
  }
  function snippet(row,tokens){
    const s=row.original;
    if(s.length<=102)return s;
    // Capture the original script and punctuation around the hit, even if the query
    // matched a character's Korean reading or the original used different spacing.
    let found=-1;
    for(let i=0;i<s.length;i+=28){
      if(tokens.some(t=>indicationKey(s.slice(i,i+70)).includes(t))){found=i;break;}
    }
    const start=Math.max(0,found-8),end=Math.min(s.length,start+103);
    return (start?'…':'')+s.slice(start,end)+(end<s.length?'…':'');
  }
  function searchIndications(query,scope='all'){
    expandIndications();
    const tokens=words(query).map(indicationKey).filter(Boolean);
    if(!tokens.length)return [];
    const matches=new Map();
    for(const row of indicationRows){
      if(scope!=='all'&&row.scope!==scope)continue;
      if(!tokens.some(t=>row.index.includes(t))||!tokens.every(t=>row.index.includes(t)||row.identity.includes(t)))continue;
      let hit=matches.get(row.entry);
      if(!hit){hit={entry:row.entry,evidence:[]};matches.set(row.entry,hit);}
      hit.evidence.push({scope:row.scope,label:row.label,text:snippet(row,tokens)});
    }
    return [...matches.values()].sort((a,b)=>a.entry.name.localeCompare(b.entry.name,'ko'));
  }
  return {entries,base18,productIndex,productListHidden,search,get,lookupProducts,searchIndications,indicationCount};
})();

/* Offline retrieval practice. Educational scheduling never enters the combat state. */
const StudyCore=(()=>{
  'use strict';
  const day=86400000, intervals=[1,3,7,14,30,60];
  let registry, cardsById, complete=false;
  const tidy=s=>String(s??'').normalize('NFKC').replace(/\s+/g,' ').trim();
  const comparable=s=>tidy(s).toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
  function hash(s){
    let value=2166136261;
    for(const c of s)value=Math.imul(value^c.codePointAt(0),16777619);
    return value>>>0;
  }
  function shuffled(items,seed){
    const out=items.slice();
    let state=hash(String(seed))||1;
    for(let i=out.length-1;i>0;i--){
      state^=state<<13;state^=state>>>17;state^=state<<5;
      const j=(state>>>0)%(i+1);[out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  }
  function choiceCard(card,options){
    const rows=shuffled(options,card.id);
    return {...card,options:rows.map(x=>x.label),explanations:rows.map(x=>x.note),correct:rows.findIndex(x=>x.right)};
  }
  // These broad families screen out ambiguous distractors. Their members remain
  // distinct source terms, including different parts or processing of a plant.
  const families=[
    ['감초','자감초'],['인삼','홍삼'],['황기'],['홍화'],['시호'],['황금'],['황련'],['천궁'],
    ['갈근'],['후박'],['길경'],['박하'],['반하'],['마황'],['두충'],['오미자'],['원지'],
    ['택사'],['연교'],['목단피'],['오수유'],['독활','강활'],['백지'],['천마'],
    ['당귀','당귀미','당귀두','당귀신','천당귀'],['작약','적작약','백작약','황작'],
    ['생강','건강','생강즙','건생강'],['진피','청피','귤홍','귤피','지각','지실'],
    ['복령','적복령','백복령','백복신','복신'],['초결명','결명자'],['감국','국화'],
    ['계지','계피','육계'],['치자','치자인'],['백출','창출'],['지황','건지황','생지황','숙지황'],
    ['맥문동','천문동'],['부자','천오'],['대조','대추','산조인'],['도인','행인'],
    ['소엽','소자'],['대황'],['지모'],['죽여'],['향부자'],['사인'],['신곡'],['의이인']
  ];
  const baseName=s=>tidy(s).split(/[（(]/)[0].trim();
  const slots=new Map(families.flatMap((xs,i)=>xs.map(x=>[x,i])));
  const broadKey=s=>slots.get(baseName(s))??baseName(s);
  const negativePool=['감초','인삼','황기','홍화','시호','황금','황련','천궁','갈근','후박','길경','박하','마황','두충','오미자','원지','택사','연교','목단피','오수유','백지','천마','당귀','작약','진피','복령','계지','치자','백출','맥문동','소엽','지모','향부자','사인','의이인'];
  function composition(entry){
    const o=entry.official,id='comp:'+o.number;
    const names=o.ingredients.map(x=>x.name).filter(Boolean), present=new Set(names.map(broadKey));
    const extra=tidy(o.added)+' '+o.ingredients.map(x=>x.name).join(' ');
    const possible=names.filter(x=>!x.includes('원문 표기'));
    if(!possible.length)return null;
    const right=shuffled(possible,id+' herb')[0];
    const candidates=negativePool.filter(n=>{
      const k=broadKey(n);
      return !present.has(k)&&!(families[k]||[n]).some(alias=>extra.includes(alias));
    });
    const others=shuffled(candidates,id+' distractors').slice(0,3);
    if(others.length<2)return null;
    const context='별표 제'+o.number+'번 '+o.name+'의 구성란';
    const companions=names.filter(n=>n!==right).slice(0,4);
    const note=context+'에 ‘'+right+'’가 적혀 있습니다.'+(companions.length?' 함께 확인할 약재는 '+companions.join('·')+'입니다.':'');
    return choiceCard({id,type:'composition',title:o.name+'의 구성',prompt:'고시 별표 2의 '+o.name+'에서 구성란에 실린 약재를 고르세요. 용법란의 가미 재료는 따로 봅니다.',refs:[entry.key],formula:entry.key},
      [{label:right,note,right:true},...others.map(label=>({label,note:context+'에는 ‘'+label+'’가 보이지 않습니다. 이 보기에서 구성란에 실린 약재는 ‘'+right+'’입니다.'}))]);
  }
  function sourceSegments(text){
    const cuts=[];let parens=0,start=0;
    for(let i=0;i<text.length;i++){
      const c=text[i];
      if(c==='('||c==='（')parens++;
      if(c===')'||c==='）')parens=Math.max(0,parens-1);
      if(!parens&&',，.。;；'.includes(c)&&text.slice(start,i).trim()){
        cuts.push([start,i]);start=i+1;
      }
    }
    if(text.slice(start).trim())cuts.push([start,text.length]);
    return cuts;
  }
  function excerpt(entry,allDocs){
    const text=tidy(entry.official.indication),segments=sourceSegments(text);
    const candidates=[];
    for(let i=0;i<segments.length;i++){
      for(let j=i;j<Math.min(i+3,segments.length);j++){
        const phrase=text.slice(segments[i][0],segments[j][1]).trim();
        if(phrase.length<12||phrase.length>105)continue;
        candidates.push({phrase,rank:Math.abs(50-phrase.length)+i*2});
      }
    }
    candidates.sort((a,b)=>a.rank-b.rank);
    for(const phrase of [...candidates.map(c=>c.phrase),text]){
      const token=comparable(phrase);
      if(token&&allDocs.every(([key,doc])=>key===entry.key||!doc.includes(token)))return phrase;
    }
    return '';
  }
  function indication(entry,official,phrases,tagSets){
    const o=entry.official,id='ind:'+o.number,evidence=phrases.get(entry.key);
    if(!evidence)return null;
    const all=official.filter(e=>e.key!==entry.key&&phrases.get(e.key));
    const target=tagSets.get(entry.key),hits=new Map();
    for(const e of all){
      let score=0;for(const word of tagSets.get(e.key))if(target.has(word))score++;
      hits.set(e.key,score);
    }
    const choices=shuffled(all,id+' choices'),bySimilarity=choices.slice().sort((a,b)=>hits.get(b.key)-hits.get(a.key));
    const other=[...new Set([...bySimilarity.slice(0,2),...choices])].slice(0,3);
    if(other.length<2)return null;
    return choiceCard({id,type:'indication',title:'고시 적응증 문구 대조',prompt:'별표 2에서 다음 문구가 실린 처방은 무엇일까요?\n“'+evidence+'”',refs:[entry.key,...other.map(e=>e.key)],formula:entry.key},
      [{label:o.name,note:'제'+o.number+'번 '+o.name+'의 적응증란에서 발췌했습니다. 출전은 『'+o.classic+'』입니다.',right:true},...other.map(e=>({label:e.official.name,note:'제'+e.official.number+'번 '+e.official.name+'의 적응증란에는 “'+phrases.get(e.key)+'”라고 적혀 있습니다. 문제의 문구는 제'+o.number+'번 '+o.name+'에서 발췌했습니다.'}))]);
  }
  function herbQuestions(){
    const herbs=Object.entries(StudyHerbs), out=[];
    const terms=new Map();
    for(const [name,h] of herbs){
      const match=tidy(h.traditional).match(/([가-힣]{2,})\(([\p{Script=Han}]+)\)(?:은|는)\s*([^.!?]+[.!?]?)/u);
      if(match)terms.set(name,{label:match[1]+'('+match[2]+')',word:match[1],meaning:match[3]});
    }
    const parts=['씨','잎','꽃','열매껍질','뿌리','뿌리줄기','줄기껍질','덩이뿌리'];
    // Overlap is resolved conservatively, e.g. a root and rhizome monograph
    // never offers a root or rhizome as a competing answer.
    const organText=s=>tidy(s).replace(/과피|귤껍질/g,'열매껍질').replace(/꽃잎/g,'꽃').replace(/근경|지하경/g,'뿌리줄기').replace(/뿌리줄기/g,'뿌리 줄기').replace(/종자|씨앗/g,'씨');
    for(const [name,h] of herbs){
      const id='herb:부위:'+name, readable=tidy(h.part);
      if(readable){
        const possible=parts.filter(p=>{
          const org=organText(readable);
          if(org.includes('지상부')&&!['뿌리','뿌리줄기','덩이뿌리'].includes(p))return false;
          if(org.includes('열매')&&['씨','열매껍질'].includes(p))return false;
          return !organText(p).split(' ').some(w=>org.includes(w))&&!(org.includes('껍질')&&p.includes('껍질'));
        });
        const wrong=shuffled(possible,id+' opts').slice(0,3);
        if(wrong.length>=2)out.push(choiceCard({id,type:'herb',herb:name,title:name+'의 약용 부위',prompt:'본초 자료에서 '+name+'의 약용 부위를 어떻게 기록했나요?',refs:[]},
          [{label:readable,note:name+'의 약용 부위는 ‘'+readable+'’입니다. '+tidy(h.tip),right:true},...wrong.map(label=>({label,note:name+'의 기원 자료에 적힌 약용 부위는 ‘'+readable+'’입니다. '+tidy(h.origin)}))]));
      }
      const term=terms.get(name);
      if(term){
        const termId='herb:용어:'+name;
        const alternatives=[...terms.values()].filter(t=>!t.word.includes(term.word)&&!term.word.includes(t.word)&&t.meaning!==term.meaning);
        const wrong=shuffled(alternatives,termId+' opts').slice(0,3);
        if(wrong.length>=2)out.push(choiceCard({id:termId,type:'herb',herb:name,title:name+'의 본초 용어',prompt:(name==='작약'?'백작약':name)+'의 전통적 쓰임을 설명한 문장입니다. 어느 용어의 풀이일까요?\n“'+term.meaning+'”',refs:[]},
          [{label:term.label,note:h.traditional,right:true},...wrong.map(t=>({label:t.label,note:'이 보기의 풀이 · '+t.meaning+' 문제에 나온 용어는 '+term.label+'입니다.'}))]));
      }
      if(h.hanja){
        const cardId='herb:한자:'+name, wrong=shuffled(herbs.filter(([k,v])=>k!==name&&v.hanja&&v.hanja!==h.hanja),cardId+' opts').slice(0,3);
        if(wrong.length>=2)out.push(choiceCard({id:cardId,type:'herb',herb:name,title:'본초 이름 읽기',prompt:'약재 표기 ‘'+h.hanja+'’를 우리말 이름과 짝지어 보세요.',refs:[]},
          [{label:name,note:name+'('+h.hanja+')의 약용 부위는 ‘'+h.part+'’입니다.',right:true},...wrong.map(([k,v])=>({label:k,note:k+'의 한자 표기는 ‘'+v.hanja+'’입니다. ‘'+h.hanja+'’는 '+name+'입니다.'}))]));
      }
      // Efficacy class questions quote the user-provided study text only.
      const eff=typeof HerbEfficacy!=='undefined'?HerbEfficacy.find(name,h.hanja):null;
      if(eff&&eff.family!=='보충 본초'){
        const classId='herb:분류:'+name,fams=[...new Set(HerbEfficacy.entries.map(e=>e.family))].filter(f=>f!==eff.family&&f!=='보충 본초');
        const wrong=shuffled(fams,classId+' opts').slice(0,3),src=' (제공 학습자료 '+eff.no+'번, 전통 용어 정리)';
        out.push(choiceCard({id:classId,type:'herb',herb:name,title:name+'의 효능 분류',prompt:'본초 효능 학습자료에서 '+name+'('+eff.effects+')는 어느 약물군에 실렸나요?',refs:[]},
          [{label:eff.family,note:name+'은(는) ‘'+eff.group+'’에 실렸습니다. 대표 전통 주치: '+eff.indications+src,right:true},
           ...wrong.map(f=>({label:f,note:name+'은(는) ‘'+eff.group+'’에 실렸습니다'+src+'.'}))]));
      }
    }
    return out;
  }
  function cards(){
    // The efficacy text is a script of its own that may land after the first question; then the cards are dealt again with it.
    const full=typeof HerbEfficacy!=='undefined';
    if(registry&&(complete||!full))return registry;
    complete=full;
    const official=MateriaCatalogue.entries.filter(e=>e.official).sort((a,b)=>a.official.number-b.official.number);
    const allDocs=official.map(e=>[e.key,comparable(e.official.indication)]);
    const phrases=new Map(official.map(e=>[e.key,excerpt(e,allDocs)]));
    const tagSets=new Map([...phrases].map(([key,text])=>[key,new Set(text.match(/[\u3400-\u9fff]{2,}|[가-힣]{2,}/g)||[])]));
    registry=[...herbQuestions(),...[...StudyCases,...StudyRoleCards].map(c=>choiceCard({...c},c.options.map((label,i)=>({label,note:c.explanations[i],right:i===c.correct})))),...official.flatMap(e=>[composition(e),indication(e,official,phrases,tagSets)])].filter(Boolean);
    cardsById=new Map(registry.map(c=>[c.id,c]));
    return registry;
  }
  function get(id){cards();return cardsById.get(id)||null;}
  const zero={attempts:0,correct:0,wrongs:0,streak:0,level:0,due:0,last:0};
  function progress(meta,id){
    const row=meta?.learning?.records?.[id];
    return Object.fromEntries(Object.keys(zero).map(k=>[k,Number.isSafeInteger(row?.[k])&&row[k]>=0?row[k]:0]));
  }
  function due(meta,now=Date.now()){
    const rows=meta?.learning?.records;
    if(!rows||typeof rows!=='object')return [];
    return Object.keys(rows).filter(id=>get(id)&&progress(meta,id).attempts&&progress(meta,id).due<=now)
      .sort((a,b)=>progress(meta,a).due-progress(meta,b).due||a.localeCompare(b,'ko'));
  }
  function answer(meta,id,choice,now=Date.now()){
    const c=get(id);
    if(!meta||!c||!Number.isInteger(choice)||choice<0||choice>=c.options.length||!Number.isSafeInteger(now)||now<0)return false;
    const ok=choice===c.correct,row=progress(meta,id), wasDue=!row.attempts||row.due<=now;
    row.attempts++;row.last=now;
    if(ok){
      row.correct++;row.streak++;
      if(wasDue){row.level=Math.min(row.level+1,intervals.length);row.due=now+intervals[row.level-1]*day;}
    }else{row.wrongs++;row.level=0;row.streak=0;row.due=now+600000;}
    if(!meta.learning||typeof meta.learning!=='object'||Array.isArray(meta.learning))meta.learning={};
    if(!meta.learning.records||typeof meta.learning.records!=='object'||Array.isArray(meta.learning.records))meta.learning.records={};
    meta.learning.version=1;meta.learning.records[id]=row;
    return ok;
  }
  function stats(meta,now=Date.now()){
    const s={seen:0,mastered:0,due:0,total:cards().length,attempts:0,correct:0};
    for(const id of Object.keys(meta?.learning?.records||{})){
      if(!get(id))continue;
      const r=progress(meta,id);if(!r.attempts)continue;
      s.seen++;s.attempts+=r.attempts;s.correct+=r.correct;
      if(r.due<=now)s.due++;
      if(r.level>=3)s.mastered++;
    }
    return s;
  }
  function next(meta,kind='all',opts={}){
    const now=opts.now??Date.now(),excluded=new Set(opts.exclude||[]);
    const pool=cards().filter(c=>(kind==='all'||kind==='review'||c.type===kind)&&!excluded.has(c.id)&&(!opts.herb||c.herb===opts.herb)&&(!opts.formula||(c.formula?c.formula===opts.formula:c.refs?.includes(opts.formula))));
    const ids=new Set(pool.map(c=>c.id)),periodic=due(meta,now).find(id=>ids.has(id));
    if(periodic)return get(periodic);
    if(opts.reviewOnly||kind==='review')return null;
    const fresh=pool.filter(c=>!progress(meta,c.id).attempts);
    if(fresh.length){
      if(opts.herb||opts.formula||kind!=='all')return fresh[0];
      // Alternate learning domains in free practice instead of draining one book at a time.
      const order=['herb','case','composition','pair','indication'];
      const start=stats(meta,now).seen%order.length;
      for(let i=0;i<order.length;i++){
        const c=fresh.find(c=>c.type===order[(start+i)%order.length]);if(c)return c;
      }
      return fresh[0];
    }
    return pool.sort((a,b)=>progress(meta,a.id).last-progress(meta,b.id).last)[0]||null;
  }
  return {cards,get,due,answer,stats,next,progress};
})();

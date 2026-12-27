/* 새벽 정찰: 서안 위에 오늘의 방책 석 장이 엎어져 있다가 뒤집힌다. 카드와 그 힘은 plans.js가 정한다.
   처방은 의원이 맡고, 직접 고르려는 사람만 서찰 두 통과 처방 카드를 펼친다. 증후와 점수 범위는 prescription.js가 정한다.
   여기서는 그대로 보여 주고, 묻기와 고르기를 부르기만 한다. */
const DawnDesk=(()=>{
  const el=id=>document.getElementById(id);
  const MAIL={neighbor:['고을 서찰','필사본'],outside:['나루 전갈','장부']};
  const still=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const play=(key,n)=>{if(typeof sfx==='function')sfx(key,n);},buzz=kind=>{if(typeof haptic==='function')haptic(kind);};
  const esc=s=>ArchivePlay.escape(s);
  let day='',arrived=false,fresh='',page=0,shown='',pickedAt=0,chosenWas='',open='',hands='';

  const root=main=>main.closest?.('#dayStage')||main;
  /* ── 읽어 온 것 ── */
  function look(){
    const report=Rx.scoutReport(),rank=Rx.rankCandidates(report);
    // Same evidence first; between equals, the one whose range sits higher.
    const order=rank.slice().sort((a,b)=>b.support-a.support||b.mid-a.mid||b.high-a.high);
    return {report,order,sure:Rx.supported(rank,report),chosen:Rx.hasDraft()?S.day.draft.base:'',asked:Object.keys(S.day.scoutNotes||{}).length};
  }
  const best=v=>v.order[0]||null;
  // Most days the formula is left to the pharmacy's doctor in one press; the letters and the formula
  // cards stay one tap away for anyone who wants to read the symptoms and choose by hand.
  const today=()=>S.seed+'|'+S.wave;
  const manual=()=>hands===today();
  const quick=v=>'<div class="plTop"><h2>오늘의 방책</h2><button type="button" onclick="DawnDesk.hands()"><small>처방</small><b>'+esc(v.chosen||(v.report.ordered?v.report.name:'의원에게 맡김'))+'</b> ›</button></div>';
  /* ── 방책 석 장: 엎어져 있다가 차례로 뒤집히고, 누르면 떠오른다 ── */
  let table='',flipped=false;
  function plans(){
    const box=el('dsRx'),t=Plans.today();if(!t)return;
    const key=today()+'|'+t.offer;
    if(table!==key||shown!=='plan'){
      if(table!==key)flipped=t.rolls>0;
      table=key;shown='plan';chosenWas='';box.innerHTML=t.offer.map(Plans.face).join('');if(flipped)for(const li of box.children)li.className=li.className.replace('shut','deal');
    }
    if(!flipped&&!veiled()){
      flipped=true;
      [...box.children].forEach((li,i)=>{li.className=li.className.replace('shut','deal');setTimeout(()=>{if(li.isConnected)play(li.classList.contains('k-gold')?'glint':'paper');},120+i*170);});
    }
    const best=Plans.advice();
    for(const li of box.children){
      const on=li.dataset.plan===t.pick;
      li.classList.toggle('on',on);li.classList.toggle('off',!!t.pick&&!on);li.classList.toggle('top',li.dataset.plan===best);li.querySelector('.ft').setAttribute('aria-pressed',on);
    }
  }
  function plan(id){if(Plans.today()?.pick!==id&&Plans.choose(id)){play('glint');buzz('tap');}}
  function reroll(){if(S.gold<Plans.FEE)DayStage.short();if(Plans.reroll())play('whoosh');else play('refuse');}
  const span=e=>e.low===e.high?String(e.low):e.low+'–'+e.high;
  // Archive nights quote a source or an ingredient; the word before the dot says which.
  function sign(id){const m=/^(증후 범주|증후|출전|구성) · (.*)$/.exec(id);return m?[m[1].startsWith('증후')?'':m[1],m[2]]:['',id];}

  /* ── 서찰 ── */
  function letter(v,place){
    const r=v.report,clues=r.visible.filter(c=>c.place===place),sure=clues.filter(c=>!c.possible),vague=clues.find(c=>c.possible);
    const more=!!r.visit[place],extra=!more&&r.follow?.place===place&&!v.sure,asked=!!S.day.scoutNotes?.[place];
    const words=sure.map(c=>{const [kind,w]=sign(c.id);return '<b'+(w.length>9?' class="long"':'')+'>'+(kind?'<i>'+kind+'</i>':'')+esc(w)+'</b>';}).join('');
    // A long quotation already says everything the line under it would repeat.
    const last=sure[sure.length-1],body=last?sign(last.id)[1].length>14&&last.text.includes(sign(last.id)[1])?'':last.text:vague?vague.text:'길이 막혀 증후를 적은 뒷장이 도착하지 않았습니다.';
    const act=more||extra?'<button type="button" class="dsInquire'+(r.fee?'':' free')+(S.gold<r.fee?' poor':'')+'" onclick="DawnDesk.ask(\''+place+'\')" aria-label="'+MAIL[place][0]+' 보낸 곳에 묻기 '+(r.fee?r.fee+'냥':'무료')+'"><b>묻기</b><small>'+(r.fee?'<i class="nsCoin"></i>'+r.fee:'무료')+'</small></button>':
      asked?'<span class="dsReply">회신</span>':'<span class="dsReply none"></span>';
    return '<section class="dsLetter '+(sure.length?'sure':vague?'vague':'blank')+(fresh===place?' fresh':'')+'"><h3>'+MAIL[place][r.archive?1:0]+'</h3><button type="button" class="dsRead" onclick="DawnDesk.read(\''+place+'\')" aria-label="'+MAIL[place][0]+' 펼쳐 읽기"><span class="dsSigns">'+
      (words||(vague?'<em>'+esc(sign(vague.id)[1])+'<i>?</i></em>':'<em>소식 없음</em>'))+'</span>'+(body?'<span class="dsSay">'+esc(body)+'</span>':'')+'</button>'+act+'</section>';
  }
  function mail(v){
    if(v.report.ordered)return '<section class="dsLetter sure"><h3>서고 의뢰</h3><div class="dsRead"><span class="dsSigns"><b>'+esc(v.report.name)+'</b></span><span class="dsSay">오늘은 서고에서 지정한 약첩을 마련합니다. 야간 선봉은 이 약첩에 약합니다.</span></div><span class="dsReply">의뢰</span></section>';
    return letter(v,'neighbor')+letter(v,'outside');
  }

  /* ── 처방 카드: 묻기 전에는 엎어져 있고, 증후가 하나라도 확인되면 뒤집힌다 ── */
  function face(e,archive){
    const note=archive||!RxEvidence.data[e.name]?(MateriaCatalogue.get(e.name)?.official?.indication||''):RxEvidence.data[e.name].summary;
    const herbs=Object.keys(Rx.materialCost(e.name)).slice(0,4);
    return '<div class="rxTurn"><span class="bk" aria-hidden="true">方</span><div class="ft"><button type="button" class="rxPick" onclick="DawnDesk.choose(\''+e.name+'\')"><b class="rxName'+(e.name.length>5?' long':'')+'">'+esc(e.name)+'</b>'+
      '<span class="rxHerbs" aria-hidden="true">'+herbs.map(h=>'<i>'+IngredientView.icon(h)+'</i>').join('')+'</span>'+(note?'<span class="rxNote">'+esc(note)+'</span>':'')+
      '<span class="rxScore"><b></b><small>점</small></span><span class="rxBar" aria-hidden="true"><i></i></span><span class="rxHit"></span></button><button type="button" class="rxWhy" onclick="Rx.openCodex(\''+e.name+'\')" aria-label="'+esc(e.name)+' 근거 보기">근거</button></div></div><em class="rxTop">유력</em>';
  }
  function fill(li,e,v){
    const q=s=>li.querySelector(s),set=(n,t)=>{if(n.textContent!==t)n.textContent=t;};
    const on=v.chosen===e.name,top=!on&&e===v.order[0]&&v.order.length>1&&v.order[1].support<e.support-1e-6;
    li.classList.toggle('on',on);li.classList.toggle('off',!!v.chosen&&!on);li.classList.toggle('top',top);
    q('.rxPick').setAttribute('aria-pressed',on);set(q('.rxScore b'),span(e));
    const bar=q('.rxBar i');bar.style.left=e.low+'%';bar.style.width=Math.max(3,e.high-e.low)+'%';
    li.dataset.grade=e.high<40?'low':e.mid<65?'mid':e.mid<85?'good':'best';
    set(q('.rxHit'),(e.matched||[]).map(id=>sign(id)[1]).join(' · ')||(e.reserve?'예비 약첩':''));
  }
  function spread(v){
    const box=el('dsRx');
    if(shown==='plan'){shown='';box.innerHTML='';}
    if(!v.order.length&&!v.chosen){
      if(shown!=='back'){shown='back';box.innerHTML='<li class="shut"><div class="rxTurn"><span class="bk">方</span></div></li>'.repeat(3);}
      return;
    }
    const was=v.order.findIndex(e=>e.name===v.chosen);
    if(v.chosen!==chosenWas){chosenWas=v.chosen;if(was>=0)page=Math.floor(was/3);}
    const pages=Math.max(1,Math.ceil(v.order.length/3));page=Math.min(page,pages-1);
    let list=v.order.slice(page*3,page*3+3);
    // A formula found by name in the library stands first even when the letters say nothing for it.
    if(v.chosen&&was<0&&page===0)list=[Rx.estimate(v.chosen,S.day.draft?.guide||v.chosen,v.report),...list].slice(0,3);
    const old=new Map(shown==='back'?[]:[...box.children].map(li=>[li.dataset.rx,li])),at=new Map([...old].map(([n,li])=>[n,li.getBoundingClientRect().left]));
    const turn=shown==='back'||!shown||!list.some(e=>old.has(e.name));
    if(shown==='back'||!shown)box.innerHTML='';
    shown='face';let added=0;
    list.forEach((e,i)=>{
      let li=old.get(e.name);old.delete(e.name);
      if(!li){
        li=document.createElement('li');li.dataset.rx=e.name;li.className='deal';li.style.setProperty('--i',turn?i:added);added++;li.innerHTML=face(e,v.report.archive);
        const n=turn?i:0;setTimeout(()=>{if(li.isConnected)play('paper');},90+n*170);
      }
      fill(li,e,v);if(box.children[i]!==li)box.insertBefore(li,box.children[i]||null);
    });
    for(const li of old.values())li.remove();
    // Cards that changed places slide there instead of jumping.
    if(!still())for(const li of box.children){
      const from=at.get(li.dataset.rx),now=li.getBoundingClientRect().left;
      if(from!==undefined&&Math.abs(from-now)>6&&li.animate)li.animate([{transform:'translateX('+(from-now)+'px)'},{transform:'none'}],{duration:340,easing:'cubic-bezier(.2,.8,.3,1)'});
    }
  }
  function foot(v){
    const n=v.order.length,pages=Math.ceil(n/3);
    return '<span>'+(n?'처방 후보 <b>'+n+'</b>종':v.asked?'겹치는 처방이 없습니다':'증후를 물으면 후보가 펼쳐집니다')+'</span>'+(pages>1?'<button type="button" onclick="DawnDesk.turn()">다른 후보 '+(page+1)+'/'+pages+'</button>':'')+
      (v.report.ordered?'':'<button type="button" onclick="RxLibrary.open(\'base\')">이름으로 찾기</button>')+'<button type="button" onclick="DawnDesk.hands(false)">방책으로</button>';
  }

  /* ── 한 화면 ── */
  const veiled=()=>typeof Ceremony!=='undefined'&&Ceremony.open()||typeof TitleScreen!=='undefined'&&TitleScreen.open()||!!el('chronicleWrap')&&!el('chronicleWrap').hidden||typeof Pacing!=='undefined'&&Pacing.isOpen();
  function paint(main,coach){
    const today=S.seed+'|'+S.wave;
    setHTML('dsMain','<div class="dsMail" id="dsMail"></div><div class="dsAdvice" id="dsAdvice"></div><div class="dsRxBox"><ol class="dsRx" id="dsRx"></ol><p class="dsRxFoot" id="dsRxFoot"></p></div>');
    if(day!==today||!el('dsRx').children.length){
      if(day!==today){fresh='';page=0;arrived=!!Object.keys(S.day.scoutNotes||{}).length||still();}
      day=today;shown='';chosenWas='';DeskScene.sunrise(0,true);
    }
    const v=look();
    root(main).dataset.desk=manual()?'hands':'quick';el('dsRx').classList.toggle('plans',!manual());
    if(!manual()){
      // The words under the cards sit where the coach stands on the first morning.
      setHTML('dsMail',quick(v));plans();setHTML('dsAdvice',Plans.today()?.pick?Plans.plate():coach||Plans.plate());setHTML('dsRxFoot',Plans.foot());
      DeskScene.sunrise(Plans.today()?.pick?1:0);if(open)sheet();return v;
    }
    if(!arrived&&!veiled()){arrived=true;main.classList.add('arrive');play('paper');setTimeout(()=>play('paper'),240);setTimeout(()=>main.classList.remove('arrive'),1100);}
    main.classList.toggle('wait',!arrived);
    setHTML('dsMail',mail(v));setHTML('dsAdvice',coach);spread(v);setHTML('dsRxFoot',foot(v));
    DeskScene.sunrise(v.chosen?1:v.asked?.5:0);
    if(open)sheet();
    return v;
  }
  function gold(v){
    if(!manual()){const t=Plans.today(),c=Plans.card(t?.pick||(t?Plans.advice():''));return [t?.pick?'이 방책으로 밭으로':'추천대로 밭으로',c?c.name+' · 처방 '+(v.chosen||'의원에게'):''];}
    if(v.chosen)return ['이 처방으로 결정',v.chosen+' · '+Rx.forecastLabel(Rx.estimate(v.chosen,S.day.draft?.guide||v.chosen,v.report))];
    const first=Object.keys(v.report.visit)[0];
    if(!v.asked&&first&&!v.report.fee)return [v.report.archive?'기록 확인하기':(first==='neighbor'?'고을에':'나루에')+' 묻기','첫 질문은 무료'];
    const b=best(v);return b?['유력한 처방 고르기',b.name+' · 예상 '+span(b)+'점']:['처방 직접 찾기',''];
  }
  // True when the press was settled here; otherwise the ordinary big-button action follows.
  function press(){
    const v=look(),now=performance.now();
    if(open){read('');return true;}
    if(!manual()){if(Rx.entrust()){play('stamp');buzz('success');}return true;}
    // The formula is settled; the plan for the day is still to be taken.
    if(v.chosen){if(now-pickedAt>=420){hands='';play('stamp');DayStage.hud();}return true;}
    const first=Object.keys(v.report.visit)[0];
    if(!v.asked&&first&&!v.report.fee){ask(first);return true;}
    const b=best(v);if(b){choose(b.name);return true;}
    return false;
  }
  function ask(place){
    if(paused())return;
    const r=Rx.scoutReport();
    if(S.gold<r.fee){DayStage.short();play('refuse');toast('엽전 '+r.fee+'냥이 필요합니다.');return;}
    fresh=place;
    if(!(r.visit[place]?Rx.reconfirm(place):Rx.followClue())){fresh='';return;}
    play('paper');setTimeout(()=>play('stamp'),330);buzz('success');DayStage.hud();
  }
  function choose(name){
    if(paused())return;
    pickedAt=performance.now();if(Rx.hasDraft()&&S.day.draft.base===name)return;
    if(Rx.writeDraft('base',name)){play('glint');buzz('tap');DayStage.hud();}
  }
  function turn(){page=(page+1)%Math.max(1,Math.ceil(look().order.length/3));play('paper');DayStage.hud();}

  /* ── 펼친 서찰 ── */
  function sheet(){
    const box=el('dsSheet');if(!box)return;
    if(open==='plans'){setHTML('dsSheet',Plans.sheet());return;}
    if(open==='journey'){
      setHTML('dsSheet','<h2>사흘 장정</h2><ol class="dsTrips">'+Journey.options().map(o=>'<li><button type="button" class="'+(S.gold<o.fee?'poor':'')+'" aria-pressed="'+o.on+'" onclick="Journey.select(\''+o.id+'\');DayStage.hud()"><i>'+o.seal+'</i><span><b>'+o.name+'</b><small>'+o.goal+'</small></span><em>'+(o.fee?'경비 '+o.fee+'냥<br><u>완수 '+o.pay+'냥</u><br>'+o.kind+' 유물':'경비 없음')+'</em></button></li>').join('')+'</ol>'+
        '<small>처방을 정할 때 경비를 한 번 냅니다. 셋째 밤까지 이루면 사례금과 유물 후보를 받고, 못 이루면 경비는 돌아오지 않습니다.</small><button type="button" class="nsGo" onclick="DawnDesk.read(\'\')">정했습니다</button>');return;
    }
    const v=look(),r=v.report,clues=r.visible.filter(c=>c.place===open);
    setHTML('dsSheet','<h2>'+MAIL[open][r.archive?1:0]+'</h2>'+(clues.map(c=>{const [kind,w]=sign(c.id);return '<p class="'+(c.possible?'vague':'')+'"><b>'+(kind?kind+' · ':'')+esc(w)+(c.possible?' ?':'')+'</b>'+esc(c.text)+'</p>';}).join('')||'<p>길이 막혀 증후를 적은 뒷장이 도착하지 않았습니다.</p>')+
      '<small>파발 신뢰 '+r.clarity+'% · '+esc(r.weather||'')+'<br>보고는 문헌의 증후를 각색한 가상 사례입니다. 조응은 주술귀 전투 점수입니다.</small>'+
      (r.visit[open]?'<button type="button" class="nsGo" onclick="DawnDesk.ask(\''+open+'\')">자세히 묻기 · '+(r.fee?r.fee+'냥':'무료')+'</button>':'')+'<button type="button" onclick="DawnDesk.read(\'\')">덮기</button>');
  }
  function read(what){
    open=what;const o=el('dsOpen');o.hidden=!what;play('paper');
    if(what)sheet();else DayStage.hud();
  }

  /* ── 봉인: 창호문이 닫히고 낙관이 찍힌 뒤 앞마당으로 열린다 ── */
  function seal(root){
    const f=S.day.formula;if(!f||still())return;
    el('dsVeil')?.remove();
    const v=document.createElement('div');v.id='dsVeil';const p=Plans.seal(),name=p?p.name:f.base;
    v.innerHTML='<i class="l"></i><i class="r"></i><div><small>오늘의 '+(p?'방책':'처방')+'</small><b'+(name.length>5?' class="long"':'')+'>'+esc(name)+'</b>'+(p?'<strong>'+p.text+'</strong>'+(p.up?'<strong class="up">'+p.up+'</strong>':''):'')+'<em>'+(p?'처방 '+esc(f.base):f.stance+' 진형')+' · '+Rx.forecastLabel(f)+'</em><u>封</u></div>';
    v.onclick=()=>v.remove();root.append(v);play('whoosh');
    setTimeout(()=>{if(v.isConnected){play('stamp');buzz('success');}},330);setTimeout(()=>{if(v.isConnected)play('stage');},1040);setTimeout(()=>v.remove(),1620);
  }
  return {paint,gold,press,ask,choose,turn,read,seal,plan,reroll,manual,hands(on=true){hands=on?today():'';play('paper');DayStage.hud();},close(){open='';const o=el('dsOpen');if(o)o.hidden=true;}};
})();

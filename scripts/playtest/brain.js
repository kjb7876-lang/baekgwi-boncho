window.__bot=(()=>{
  let target=null,diff='standard',mode='manual',lastNight=0,nextTap=0,endless=0,retried=false,pacingOpen=0,lastWave=0,closeCount=0;
  const vis=el=>{if(!el)return false;const r=el.getBoundingClientRect();if(r.width<2||r.height<2)return false;for(let e=el;e;e=e.parentElement){const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||e.hidden)return false;}return true;};
  const name=el=>el?el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(el.className&&typeof el.className==='string'?'.'+el.className.split(' ').slice(0,2).join('.'):''):'null';
  function tap(el,label,wait){
    target=el;el.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
    const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    const top=document.elementFromPoint(x,y);
    const ok=top&&(top===el||el.contains(top));
    const offscreen=y<0||y>innerHeight||x<0||x>innerWidth;
    return {kind:'tap',x,y,label,wait,cover:ok?null:offscreen?'offscreen':name(top)};
  }
  const btns=sel=>[...document.querySelectorAll(sel)].filter(b=>vis(b)&&!b.disabled);
  // The one big button: gold on the full-screen day stages, the thumb bar on every other layout.
  const big=()=>{const go=document.getElementById('dsGo');return vis(go)?go:document.getElementById('thumbAction');};
  const label=b=>((b.id==='dsGo'?document.getElementById('dsGoLabel'):document.getElementById('thumbLabel'))?.textContent||'').replace(/[·\d냥]+.*$/,'').trim();
  function anomalies(){
    const a=[];const num=(k,v)=>{if(!Number.isFinite(v))a.push(k+'='+v);};
    num('gold',S.gold);num('wall',S.wall);num('maxWall',S.maxWall);num('wave',S.wave);
    if(S.gold<0)a.push('gold<0 '+S.gold);if(S.wall>S.maxWall+0.5)a.push('wall>max');
    for(const u of S.units){for(const k of ['hp','maxHp','star','slot'])if(k in u&&!Number.isFinite(u[k]))a.push('unit.'+k+'='+u[k]+' '+u.type);}
    for(const [k,v] of Object.entries(S.inventory||{}))if(!Number.isFinite(v)||v<0)a.push('inv '+k+'='+v);
    const t=label(big());if(/undefined|NaN|null/.test(t))a.push('thumb:'+t);
    const d=document.getElementById('dayStage');if(vis(d)&&/undefined|NaN|\[object/.test(d.innerText))a.push('day stage: '+(d.innerText.match(/.{0,30}(undefined|NaN|\[object).{0,20}/)||[''])[0]);
    const m=document.getElementById('money')?.textContent||'';if(/NaN|undefined/.test(m))a.push('money:'+m);
    if(document.documentElement.scrollWidth>innerWidth+1)a.push('hscroll '+document.documentElement.scrollWidth);
    if(activePanel){const c=document.getElementById('sheetContent')?.innerText||'';if(/undefined|NaN|\[object/.test(c))a.push('panel '+activePanel+': '+(c.match(/.{0,30}(undefined|NaN|\[object).{0,20}/)||[''])[0]);}
    return a.length?[S.wave+'/'+S.phase+'/'+S.day?.stage+': '+a.join(', ')]:null;
  }
  function nightRecord(){
    return {n:S.cleared,wave:S.wave,gold:Math.round(S.gold),wall:Math.round(S.wall)+'/'+Math.round(S.maxWall),units:S.units.filter(u=>u.slot>=0&&u.slot<9).length+'/'+S.units.length,stars:S.units.map(u=>u.star).join(''),mode:S.mode,diff:S.difficulty,lvl:S.level,fac:typeof Economy!=='undefined'&&Economy.levels?undefined:undefined};
  }
  function setup(d,m,economy){diff=d;mode=m;lastNight=S.cleared;if(economy){S.meta.graphics='economy';S.meta.graphicsChosen=true;}}
  function decide(){
    const res={kind:'wait',wait:400};
    const anom=anomalies();if(anom)res.anomaly=anom;
    if(S.cleared>lastNight){lastNight=S.cleared;res.night=nightRecord();}
    res.cleared=S.cleared;
    const done=o=>Object.assign(res,o);
    // the screens between the parts of a day; the last button leads on, a tap elsewhere only hurries them
    if(typeof Ceremony!=='undefined'&&Ceremony.open()){
      if(!Ceremony.ready()||S.mode==='auto'&&!/loss|victory/.test(Ceremony.kind()))return done({kind:'wait',wait:500});
      if(Ceremony.kind()==='loss'){
        if(retried)return done({kind:'done',why:'loss@'+S.wave});
        retried=true;res.event='LOSS night '+S.cleared+' wave '+S.wave+' — retry same board tested';
        return done({why:'loss@'+S.wave,...tap(btns('#ceremony .cmPair button').find(b=>/같은 판/.test(b.textContent)),'retry')});
      }
      if(Ceremony.kind()==='victory'){res.event='VICTORY at cleared '+S.cleared;endless=S.cleared;}
      if(Ceremony.kind()==='relic'){
        const cards=btns('#ceremony .cmTurn .ft'),want=cards[S.wave%cards.length];
        if(want&&S._botRelic!==S.wave){S._botRelic=S.wave;return done(tap(want,'relic card',300));}
      }
      return done(tap(document.getElementById('cmGo'),'ceremony:'+Ceremony.kind(),600));
    }
    // terminal
    if(S.phase==='loss'){
      if(!retried&&activePanel==='result'){const b=btns('#sheetContent button').find(b=>/같은 판/.test(b.textContent));if(b){retried=true;res.event='LOSS night '+S.cleared+' wave '+S.wave+' — retry same board tested';return done({kind:'done',why:'loss@'+S.wave,...tap(b,'retry')});}}
      if(activePanel!=='result'){const t=document.getElementById('thumbAction');return done(tap(t,'thumb:result'));}
      return done({kind:'done',why:'loss@'+S.wave});
    }
    if(S.phase==='victory'){
      if(activePanel==='result'){const b=btns('#sheetContent button').find(b=>/무한/.test(b.textContent));if(b){res.event='VICTORY at cleared '+S.cleared;endless=S.cleared;return done(tap(b,'endless'));}}
      const t=document.getElementById('thumbAction');return done(tap(t,'thumb:result'));
    }
    if(endless&&S.cleared>=endless+3)return done({kind:'done',why:'victory+endless3'});
    // The doors of the sealing scene close over the desk for a moment; a player waits or taps them away.
    const veil=document.getElementById('dsVeil');if(veil)return done({kind:'wait',wait:400});
    // overlays
    if(typeof TitleScreen!=='undefined'&&TitleScreen.open()){
      const tale=document.getElementById('tsTale');
      return done(tap(tale.hidden?document.getElementById('tsGo'):tale.querySelector('.tsNext'),'title'));
    }
    const chron=document.getElementById('chronicleWrap');
    if(chron&&!chron.hidden){const b=btns('#chronicleWrap button');const last=b[b.length-1];if(last)return done(tap(last,'chronicle'));}
    if(typeof Pacing!=='undefined'&&Pacing.isOpen()){pacingOpen++;const b=btns('.pc-actions button');const pick=b.find(x=>x.classList.contains(pacingOpen%3===0?'pc-open':'pc-ok'))||b[0];if(pick)return done(tap(pick,'pacing:'+pick.textContent.trim()));}
    // generic modal-ish overlays we do not know: anything fixed and covering the thumb
    // setup difficulty / mode on first intel
    if(S.phase==='prep'&&S.day.stage==='intel'&&S.difficulty!==diff){
      if(activePanel!=='difficulty'){openPanel('difficulty');return done({kind:'wait',wait:300,event:'open difficulty'});}
      const b=btns('.difficultyList button').find(b=>b.getAttribute('onclick').includes("'"+diff+"'"));if(b)return done(tap(b,'difficulty'));
    }
    if((mode==='unlock'||mode==='semi')&&!S.meta.automationDebug){S.meta.automationDebug=true;}
    if(mode==='idle'&&!S.meta.automationDebug)S.meta.automationDebug=true;
    const wantMode=mode==='unlock'||mode==='idle'?'auto':mode==='semi'?'semi':null;
    if(wantMode&&S.mode!==wantMode&&S.phase==='prep'){
      if(activePanel!=='auto'){openPanel('auto');return done({kind:'wait',wait:300});}
      const b=btns('#sheetContent button').find(b=>(b.getAttribute('onclick')||'').includes('mode:'+wantMode));if(b)return done(tap(b,'mode:'+wantMode));
    }
    if(S.speed!==2&&S.phase!=='relic'){const s=document.getElementById('speedBtn');if(vis(s))return done(tap(s,'speed'));}
    // panels
    if(activePanel){
      const sc='#sheetContent ';
      const close=()=>{const c=document.getElementById('sheetClose');closeCount++;return done(tap(c,'close:'+activePanel,300));};
      if(activePanel==='relics'&&S.phase==='relic'&&mode!=='idle'){const b=btns(sc+'button').filter(b=>/takeRelic/.test(b.getAttribute('onclick')||''));if(b.length)return done(tap(b[S.wave%b.length],'relic'));if(S.mode==='auto')return done({kind:'wait',wait:800});}
      if(activePanel==='heroes'){const b=btns(sc+'button').filter(b=>/Roster\.recruit\(/.test(b.getAttribute('onclick')||''));if(b.length&&!S.day._botHired){S.day._botHired=1;return done(tap(b[0],'hire'));}return close();}
      if(activePanel==='research'){const tab=btns(sc+'button').find(b=>/facTab/.test(b.getAttribute('onclick')||''));const b=btns(sc+'button').filter(b=>/'up:/.test(b.getAttribute('onclick')||'')).sort((x,y)=>parseInt(x.textContent.replace(/,/g,''))-parseInt(y.textContent.replace(/,/g,'')));if(!b.length&&tab&&!S.day._botBuilt&&tab.getAttribute('aria-pressed')!=='true'&&!tab.classList.contains('sel'))return done(tap(tab,'facTab'));if(b.length&&!S.day._botBuilt){S.day._botBuilt=1;return done(tap(b[0],'build:'+(b[0].getAttribute('onclick')||'').slice(12,40)));}return close();}
      if(activePanel==='catalogue'||activePanel==='books'){const b=btns(sc+'button').find(b=>/writeDraft\(&quot;base|writeDraft\("base/.test(b.outerHTML));if(b&&S.day.stage==='intel'&&!Rx.hasDraft())return done(tap(b,'pick formula(library)'));return close();}
      if(activePanel==='orders'&&S.phase==='combat')return close();
      if(activePanel==='orders'){
        const open=btns(sc+'.tacOpen[aria-expanded=false]')[0],keep=btns(sc+'.tacConfirm')[0],shift=btns(sc+'.tacShift:not(.selected)')[S.wave%2];
        if(keep&&shift&&S.day._botShift!==1){S.day._botShift=1;return done(tap(shift,'orders:shift'));}
        if(keep)return done(tap(keep,'orders:keep'));
        if(open)return done(tap(open,'orders:open'));
        return close();
      }
      if(activePanel==='difficulty'||activePanel==='auto')return close();
      return close();
    }
    if(S.phase==='combat'){
      // A player throws a jar when a crowd is in view: one press to take it, a tap on the crowd (or a second press) to throw.
      if(mode==='manual'&&typeof Jars!=='undefined'&&!S.battle?.clearAt){
        const n=document.getElementById(document.body.dataset.nightstage?'nsJar':'clJar'),at=Battle.crowd();
        if(n&&at&&(Jars.holding()||Jars.ready()&&(at.n>=4||at.x<260)))return done(tap(n,Jars.holding()?'jar:throw':'jar:take',Jars.holding()?900:250));
      }
      // Every third night a player also spends coins on the support buttons under the field.
      if(mode==='manual'&&S.wave%3===0&&!S.battle?.clearAt){
        const act=btns('#nsActs .nsAct').filter(b=>!/off|poor|idle|wait/.test(b.className)&&!/orders|Rite|Jar/.test(b.id));
        const turn=Math.floor((S.battle?.elapsed||0)/6);
        if(act.length&&S.battle&&S.battle._botTurn!==turn){S.battle._botTurn=turn;return done(tap(act[turn%act.length],'night:'+act[turn%act.length].id,400));}
      }
      return done({kind:'wait',wait:700});
    }
    if(S.phase==='relic')return done(tap(big(),'big:relic'));
    const stage=S.day.stage;
    if(mode==='idle'&&S.mode==='auto')return done({kind:'wait',wait:700});
    if(S.mode==='auto'&&stage!=='camp'&&stage!=='intel')return done({kind:'wait',wait:700});
    if(stage==='harvest'){
      if(Weather.preparing())return done({kind:'wait',wait:300});
      if(S.mode==='auto')return done({kind:'wait',wait:500});
      if(Puzzle.busy())return done({kind:'wait',wait:150});
      // a real player: pick a move the hint engine would rank, tap two cells
      const want=Rx.hud().ingredients.filter(i=>i.owned<i.need).map(i=>i.name);
      const E=Puzzle.engine;let opts=[];try{opts=E.rankMoves(S.puzzle,Object.fromEntries(want.map(h=>[h,2])),1);}catch(e){}
      if(!window.__botSel){
        const m=(opts&&opts[0])||null;if(!m)return done({kind:'wait',wait:400});
        window.__botSel=m;
        const a=document.querySelector('#board [data-index="'+m.a+'"]');return done(tap(a,'cellA',120));
      }
      const m=window.__botSel;window.__botSel=null;
      const b=document.querySelector('#board [data-index="'+m.b+'"]');return done(tap(b,'cellB',700));
    }
    if(stage==='intel'){
      // Two mornings of three the player takes one of the three cards; on the third the big button leaves it to the doctor.
      const cards=S.day.plan?.pick||S.wave%3===0?[]:btns('#dayStage .plan .ft');
      if(cards.length)return done(tap(cards[S.wave%cards.length],'plan'));
      if(/후보에서/.test(label(big()))){const b=btns('#dayWorkbench .rx-compare');if(b.length)return done(tap(b[0],'candidate'));}
    }
    if(stage==='camp'&&mode==='manual'&&S.wave%3===1&&!S.day._botOrders){
      const b=btns('#dayStage [onclick*="orders"]')[0];S.day._botOrders=1;if(b)return done(tap(b,'orders'));
    }
    const t=big();
    if(t.disabled)return done({kind:'wait',wait:400});
    return done(tap(t,'big:'+label(t)));
  }
  function forceClick(){target&&target.click();}
  function key(){return S.wave+'|'+S.phase+'|'+S.day?.stage+'|'+activePanel+'|'+Math.floor((S.battle?.elapsed||0)/60)+'|'+(S.day?.harvest?.moves||0)+'|'+(Pacing.isOpen&&Pacing.isOpen())+'|'+(typeof Ceremony!=='undefined'&&Ceremony.kind());}
  function info(){return {wave:S.wave,cleared:S.cleared,phase:S.phase,stage:S.day?.stage,panel:activePanel,gold:Math.round(S.gold),wall:Math.round(S.wall),mode:S.mode,diff:S.difficulty,thumb:document.getElementById('thumbLabel').textContent,thumbDisabled:document.getElementById('thumbAction').disabled,units:S.units.length,endless:!!S.endless,paused:typeof paused==='function'&&paused(),elapsed:S.battle?.elapsed,foes:S.battle?.foes?.length};}
  function unstick(){if(activePanel)closePanel(true);}
  return {setup,decide,forceClick,key,info,unstick};
})();

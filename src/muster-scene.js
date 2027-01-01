/* 저녁 모병 판의 화면. 아홉 칸이 세로로 돌다가 왼쪽부터 멈추고, 줄이 서면 불이 켜지며 병사가 아래 줄에 선다.
   무엇이 나올지는 muster.js가 이미 정했고 여기서는 차례로 보여 준다. 앞의 두 칸이 맞으면 마지막 세로줄이 더 오래 돈다. 맞을지 말지는 그때도 이미 정해져 있다.
   화면을 쓸 수 없거나 완전 자동일 때는 서지 않으며, 결과는 이 화면이 있든 없든 같다. S.day.muster.seen만 적는다. */
const MusterScene=(()=>{
  let at=-1,busy=false,runs=[],timers=[],glow=[],shown=[],again=null;
  const el=id=>document.getElementById(id),still=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const play=(k,n)=>{if(typeof sfx==='function')sfx(k,n);},buzz=k=>{if(typeof haptic==='function')haptic(k);};
  const board=()=>S.day?.muster,left=()=>{const m=board();return m?.turns?m.turns.length-(m.seen||0):0;},pct=x=>Math.round(x*100)+'%';
  const COIN='<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15.5" fill="#d9a441" stroke="#3a210c" stroke-width="2.4"/><circle cx="20" cy="20" r="11.5" fill="none" stroke="#fbe3a0" stroke-width="1.6"/><path d="M15.4 15.4h9.200v9.200h-9.200z" fill="#4a2a10" stroke="#3a210c" stroke-width="1.6"/></svg>';
  const name=k=>k==='flag'?'깃발':k==='coin'?'엽전':Roster.heroes[k].name.split(' ').pop();
  const face=k=>k==='flag'?'<i>'+NightStage.art.rush+'</i>':k==='coin'?'<i>'+COIN+'</i>':'<i class="man" style="'+NightStage.crop(k,92)+'"></i>';
  // Two of a kind already wait for a third: what one more soldier, or one more row, of them makes.
  const due=k=>{const n=star=>S.units.filter(u=>u.type===k&&u.star===star&&!u.contractEnd).length;return n(1)===2?'한 명 더 '+(n(2)===2?'★★★':'★★'):n(2)===2?'한 줄 더 ★★★':'';};
  // Said only once every free turn has been shown: until then the camp already holds people the board has not told about.
  function goals(){
    for(const n of document.querySelectorAll('#mrReels .mrDue'))n.remove();
    const t=board()?.turns?.[at];if(busy||left()||!t)return;
    t.cells.forEach((k,c)=>{const word=Roster.heroes[k]&&due(k);if(word)document.querySelector('#mrReels [data-c="'+c+'"]')?.insertAdjacentHTML('beforeend','<em class="mrDue">'+word+'</em>');});
  }
  const tile=(k,c)=>'<div class="mrTile '+(k==='flag'||k==='coin'?k:'who')+'"'+(c==null?'':' data-c="'+c+'"')+' style="--hue:'+(Roster.heroes[k]?.color||'#8a4a22')+'">'+face(k)+'<b>'+name(k)+'</b></div>';
  const any=()=>{const t=board().types;return Math.random()<.12?'coin':Math.random()<.08?'flag':t[Math.floor(Math.random()*t.length)];};
  const able=()=>Ceremony.able()&&typeof DayStage!=='undefined'&&DayStage.wanted()==='camp'&&S.mode!=='auto';
  const wants=()=>left()>0&&able()&&!Ceremony.open()&&!activePanel&&!userPaused;

  function open(){
    const m=board();if(!m?.turns||!able())return false;
    const o=Muster.odds(m.score,m.types);at=(m.seen||0)-1;busy=false;again=null;
    const last=m.turns[at]?.cells||Array.from({length:9},any);
    const up=Ceremony.raise('reel',{label:'저녁 모병 판',back:'<div class="cmDusk"><i class="cmSky"></i><i class="cmSun"></i><i class="cmHills" style="background-image:url('+HarvestStage.pictures[0]+')"></i><i class="cmGround"></i></div><i class="mrDim"></i>',
      body:'<header><small class="cmKicker">'+Daybook.dayName(S.wave)+' 해 질 녘</small>'+Ceremony.letters('모병 판')+'<p class="mrOdds"><span>한 줄 <i>맞을 확률 </i><b>'+pct(o.row)+'</b></span><span>명장 <b>'+(o.legend*100).toFixed(1)+'%</b></span>'+(m.dry?'<span'+(m.dry>=Muster.SURE?' class="sure">오늘 <b>명장 확정</b>':'>확정까지 <b>'+(Muster.SURE-m.dry)+'밤</b>')+'</span>':'')+'</p></header>'+
        '<div class="mrBoard" id="mrBoard"><i class="cmRays" aria-hidden="true"></i><i class="mrLamps" aria-hidden="true">'+'<u></u>'.repeat(9)+'</i><div class="mrReels" id="mrReels">'+[0,1,2].map(c=>'<div class="mrReel"><div class="mrStrip">'+[0,1,2].map(r=>tile(last[r*3+c],r*3+c)).join('')+'</div></div>').join('')+
        '<svg class="mrLines" id="mrLines" viewBox="0 0 300 300" aria-hidden="true"></svg></div><i class="mrLamps b" aria-hidden="true">'+'<u></u>'.repeat(9)+'</i><p class="mrCall" id="mrCall" aria-live="polite"></p></div>'+
        '<ol class="mrTray" id="mrTray" aria-label="오늘 모인 병사"></ol><footer><div class="mrSide" id="mrSide"></div><button type="button" class="cmGo" id="cmGo" onclick="MusterScene.go()"></button></footer>',
      steps:[[60,()=>{document.getElementById('ceremony')?.classList.add('s1','s2','s6');play('drum');}]]});
    if(!up)return false;
    shown=m.turns.slice(0,at+1).flatMap(t=>t.got);tray();buttons();return true;
  }
  function tray(from=shown.length){
    const list=shown.slice(-12),skip=shown.length-list.length,box=el('mrTray');if(!box)return;
    box.innerHTML=list.map((d,i)=>{const t=Muster.TIERS[d.tier];return '<li class="'+d.tier+(i+skip>=from?' in':'')+'" style="--i:'+Math.max(0,i+skip-from)+'"><i style="'+NightStage.crop(d.type,84)+'"></i><small>'+(d.refund?'+'+d.refund+'냥':'★'.repeat(t.star))+'</small></li>';}).join('')||'<li class="none">판을 돌려 오늘 밤을 지킬 사람을 모으세요</li>';
  }
  // The three buttons say what a press costs and how likely it is, before it is pressed.
  function buttons(){
    const go=el('cmGo'),side=el('mrSide'),m=board();if(!go)return;
    const n=left(),more=!n&&Muster.canExtra(),price=Muster.extraCost();again=!busy&&at>=0?Muster.near(at):null;
    go.classList.toggle('calm',busy);goals();
    go.innerHTML=busy?'<b>바로 멈추기</b>':n?'<b>판 돌리기</b><small>거저 '+n+'번 남음</small>':'<b>진영으로</b><small>'+(shown.length?'병사 '+shown.length+'명 합류':'오늘 모병 마침')+'</small>';
    for(const t of document.querySelectorAll('#mrReels .near'))t.classList.remove('near');
    if(again)document.querySelector('#mrReels [data-c="'+again.cell+'"]')?.classList.add('near');
    side.innerHTML=busy?'':(again?'<button type="button" class="hot" onclick="MusterScene.nudge()" '+(S.gold<again.cost?'disabled':'')+'><b>한 칸만 다시</b><small>'+(again.cost?again.cost+'냥':'거저')+' · 맞을 확률 '+pct(again.p)+'</small></button>':'')+
      (more?'<button type="button" onclick="MusterScene.more()" '+(S.gold<price?'disabled':'')+'><b>한 번 더</b><small>'+price+'냥 · 가진 엽전 '+Math.floor(S.gold)+'</small></button>':'');
  }
  const wait=(ms,fn)=>timers.push(setTimeout(fn,still()?Math.min(ms,60):ms));
  // Two squares of a row already agree when the last column is still turning.
  const close=cells=>Muster.ROWS.filter(r=>new Set([cells[r[0]],cells[r[1]]].filter(k=>k!=='flag')).size<2&&!(cells[r[0]]==='coin'||cells[r[1]]==='coin'));
  function spin(){
    const m=board();if(busy||!m||at+1>=m.turns.length)return false;
    at++;m.seen=at+1;busy=true;clean();buttons();
    const t=m.turns[at],near=close(t.cells),box=el('mrBoard');box.classList.add('run');play('whoosh');buzz('match');
    runs=[...document.querySelectorAll('#mrReels .mrReel')].map((reel,c)=>{
      const strip=reel.firstChild,was=[...strip.children].slice(0,3).map(n=>n.outerHTML.replace(/ data-c="\d"/,'')),hold=c===2&&near.length,extra=11+c*5+(hold?15:0);
      strip.innerHTML=[0,1,2].map(r=>tile(t.cells[r*3+c],r*3+c)).join('')+Array.from({length:extra},()=>tile(any())).join('')+was.join('');
      const n=extra+3,run=strip.animate([{transform:'translateY(-'+(100*n/(n+3)).toFixed(3)+'%)'},{transform:'translateY(1.200%)',offset:.94},{transform:'none'}],{duration:still()?40:(560+c*330+(hold?1250:0))/(S.speed===2?1.5:1),easing:hold?'cubic-bezier(.16,.62,.22,1)':'cubic-bezier(.22,.5,.3,1)'});
      run.finished.then(()=>stop(c,strip,near)).catch(()=>{});return run;
    });
    return true;
  }
  function stop(c,strip,near){
    if(!strip.isConnected)return;
    while(strip.children.length>3)strip.lastChild.remove();
    play('match',c*2);play('stamp');buzz('match');
    if(c===1&&near.length&&!still()){
      el('mrBoard').classList.add('tense');for(const r of near)for(const i of r.slice(0,2))document.querySelector('#mrReels [data-c="'+i+'"]')?.classList.add('hope');
      for(let i=0;i<4;i++)wait(120+i*290,()=>{if(busy)play('drum');});
    }
    if(c===2)wait(90,()=>tell(board().turns[at],0));
  }
  function clean(){
    for(const t of timers.splice(0))clearTimeout(t);
    const box=el('mrBoard');box.className='mrBoard';el('mrLines').innerHTML='';el('mrCall').innerHTML='';
    for(const t of box.querySelectorAll('.win,.hope,.near'))t.classList.remove('win','hope','near');
  }
  const mid=c=>(c%3*100+50)+' '+(Math.floor(c/3)*100+50);
  // from: the first soldier of this turn who has not been shown yet. only: the rows to light.
  /* 대박: 반 박자 어두워졌다가 금빛이 터진다. 명장이 나왔을 때와 별 셋으로 합쳤을 때만 쓴다. 돌려주는 값은 터지기까지의 시간(ms). */
  const HUSH=500;
  function jackpot(card=''){
    if(typeof document==='undefined'||!document.body?.append)return 0;
    const n=document.createElement('div');n.className='jackpot';n.setAttribute('aria-hidden','true');n.innerHTML='<i class="cmRays"></i>'+(card?'<div>'+card+'</div>':'');document.body.append(n);
    play('drum');setTimeout(()=>{play('fever');buzz('success');},still()?0:HUSH);setTimeout(()=>n.remove(),HUSH+1250);return still()?0:HUSH;
  }
  function tell(t,from,only){
    const box=el('mrBoard');if(!box||!t)return;
    box.classList.remove('run','tense');for(const n of box.querySelectorAll('.hope'))n.classList.remove('hope');
    const rows=t.rows.filter(r=>!only||only.includes(r.row)),got=t.got.slice(from),top=rows.length&&got.some(d=>d.tier==='legend');
    rows.forEach((r,i)=>wait(i*260,()=>{
      const cells=Muster.ROWS[r.row];el('mrLines').insertAdjacentHTML('beforeend','<path d="M'+cells.map(mid).join('L')+'"/>');
      for(const c of cells)box.querySelector('[data-c="'+c+'"]')?.classList.add('win');play('match',4+i*2);
    }));
    const lit=rows.length?rows.length*260+60:40;if(top)wait(lit,()=>jackpot());
    wait(lit+(top&&!still()?HUSH:0),()=>{
      const coins=rows.some(r=>r.kind==='coin'),best=rows.find(r=>r.kind!=='coin');
      if(top){box.classList.add('top');call('명장!',Muster.TIERS.legend.star,'top');}
      else if(best){box.classList.add('hit');play('relic');buzz('success');call(best.kind==='flag'?'깃발 셋!':name(best.kind)+' 셋!',2);}
      else if(coins){play('chink',5);call('엽전 +'+t.coins+'냥');}
      else{box.querySelector('[data-c="4"]')?.classList.add('win');play(got.length?'recruit':'chink');}
      const first=shown.length;shown.push(...got);tray(first);
      wait(top?620:best?380:160,()=>{
        const now=t.merged||0;if(now>(t.told||0)){play('fusion');call('같은 셋이 하나로','','join');}t.told=now;
        busy=false;buttons();if(typeof hud==='function')hud();if(typeof saveGame==='function')saveGame();
      });
    });
  }
  function call(text,stars='',cls=''){const n=el('mrCall');if(n)n.innerHTML='<span class="'+cls+'">'+text+(stars?'<em>'+'★'.repeat(stars)+'</em>':'')+'</span>';}
  function hurry(){if(!busy)return false;for(const r of runs)r.finish?.();return true;}
  function go(){
    if(!Ceremony.open())return;
    if(busy)return hurry();
    if(left())return spin();
    leave();
  }
  function leave(){for(const t of timers.splice(0))clearTimeout(t);Ceremony.close();}
  function more(){
    if(busy||paidShort())return;
    if(!able()){Muster.extra();return;}
    if(!Ceremony.open()&&!open())return;
    if(left()||Muster.extra())spin();else buttons();
  }
  function paidShort(){if(!left()&&Muster.canExtra()&&S.gold<Muster.extraCost()){toast('모병비 '+Muster.extraCost()+'냥이 모자랍니다.');return true;}return false;}
  // Only the square that missed turns again.
  function nudge(){
    if(busy||at<0)return;
    const m=board(),was=m.turns[at].got.length,had=m.turns[at].rows.map(r=>r.row),n=Muster.near(at);if(!n)return;
    const t=Muster.again(at);if(!t){buttons();return;}
    busy=true;clean();buttons();
    const spot=document.querySelector('#mrReels [data-c="'+n.cell+'"]'),box=el('mrBoard');box.classList.add('tense');
    for(const r of n.rows)for(const c of Muster.ROWS[r])if(c!==n.cell)box.querySelector('[data-c="'+c+'"]')?.classList.add('hope');
    let i=0;const flip=()=>{
      if(!spot.isConnected)return;const last=still()||i++>=9,k=last?t.cells[n.cell]:any(),fresh=document.createElement('div');fresh.innerHTML=tile(k,n.cell);
      spot.className=fresh.firstChild.className+' turn';spot.style.cssText=fresh.firstChild.style.cssText;spot.innerHTML=fresh.firstChild.innerHTML;void spot.offsetWidth;spot.classList.add('on');
      if(last){play('stamp');const won=t.rows.map(r=>r.row).filter(r=>!had.includes(r));if(won.length)wait(120,()=>tell(t,was,won));else{box.classList.remove('tense');for(const h of box.querySelectorAll('.hope'))h.classList.remove('hope');wait(200,()=>{busy=false;buttons();hud();});}}
      else{play('move');wait(55+i*i*3.2,flip);}
    };flip();
  }
  return {jackpot,open,wants,able,go,more,nudge,hurry,left,busy:()=>busy};
})();

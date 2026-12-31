/* Pacing: the run should feel generous at once and then keep bringing something new.
   - Reward cards: a short reveal over the screen for early gifts, new menus, milestones and
     owner level-ups that add a formation seat. Cards queue and appear only in daytime prep.
   - Early gifts after nights 1 and 2 (a free soldier, then coins) so the first minutes pay off.
   - A teaser for what opens tomorrow, shown on the night seal.
   Display and small gifts only: battle numbers and odds stay where they are. */
const Pacing=(()=>{
  const MILESTONES={
    3:{glyph:'市',when:'셋째 날 새벽',title:'이제 거둔 만큼 싸웁니다',lines:['약첩이 모자란 밤에는 온 진영이 느려지고 성문이 더 깊이 상합니다.','밭에서 넉넉히 거두고, 모자란 약재는 약재상에게서 사세요.']},
    8:{glyph:'市',when:'여덟째 날 새벽',title:'특수약재',lines:['오늘부터 처방에 밭에서 나지 않는 약재가 듭니다.','낮에 번 엽전으로 약재상에게서 구하세요.']},
    10:{glyph:'鬼',when:'열째 날 새벽',title:'첫 우두머리의 밤',lines:['오늘 밤, 주술귀의 우두머리가 들이닥칩니다.','약을 달여 먹이고, 영웅을 모으고, 성벽을 단단히 고쳐 두세요.']}
  };
  const GIFTS={
    1:{glyph:'人',when:'첫 밤을 지킨 뒤',title:'사냥꾼 합류',lines:['소문을 듣고 사냥꾼 한 사람이 약방 문턱을 넘었습니다.','오늘 밤부터 함께 싸웁니다.'],give(){const u=typeof Roster!=='undefined'?Roster.give('hunter'):null;return u?'사냥꾼 합류':'';}},
    2:{glyph:'錢',when:'둘째 밤을 지킨 뒤',title:'고을의 사례금',lines:['이틀 밤을 지켜 낸 약방에 고을에서 사례금을 보내왔습니다.','셋째 날 밤을 넘기면 유물을 고를 수 있습니다.'],give(){if(typeof Purse!=='undefined')Purse.earn('gift',37);else S.gold+=37;return '엽전 +37냥';}}
  };
  const blurb={formation:'영웅의 자리를 직접 옮겨 진형을 짭니다.',fusion:'같은 영웅 셋을 합쳐 더 강한 별 단계로 올립니다.',journey:'사흘 밤마다 유물을 고르고 장정 기록을 봅니다.',
    farm:'약밭을 넓혀 수확을 늘립니다.',masonry:'야영 때 성돌을 쌓아 성벽을 고치고 굳힙니다.',store:'약장에 쌓인 약재를 살펴봅니다.',books:'의서를 들여 새 처방을 배웁니다.',
    heroes:'엽전으로 새 영웅을 모집합니다. 강해지는 가장 빠른 길입니다.',market:'약재를 사고팝니다. 약첩이 모자란 날에 꼭 필요합니다.',agency:'남는 약재는 객주가 시세대로 팔아 줍니다. 잔일을 맡기면 수수료를 조금 내고, 직접 하면 내지 않습니다.',
    research:'엽전으로 약방 시설을 증축합니다. 다음 도전에도 이어지는 영구 성장입니다.',catalogue:'모든 처방을 출전별로 찾아봅니다.',auto:'날마다 하는 일을 자동으로 맡깁니다. 손이 덜 가고 진행이 빨라집니다.'};
  let showing=null;
  const live=()=>typeof S!=='undefined'&&S;
  function queue(){if(!live())return [];if(!Array.isArray(S.pacingQueue))S.pacingQueue=[];return S.pacingQueue;}
  function push(card){queue().push(card);paint();}
  // Called by endWave after the night's own rewards are paid.
  function afterNight(w){
    if(!live())return;
    const g=GIFTS[w];S.pacingGifts=S.pacingGifts||{};
    if(g&&!S.pacingGifts[w]){S.pacingGifts[w]=true;const got=g.give();push({glyph:g.glyph,when:g.when,title:g.title,lines:g.lines,reward:got===g.title?'':got});}
  }
  // Called when a new day begins: menus that open today and the day's milestone.
  function dawn(){
    if(!live()||S.phase!=='prep')return;
    S.pacingSeen=S.pacingSeen||{};const w=S.wave;if(S.pacingSeen[w])return;S.pacingSeen[w]=true;
    const fresh=typeof Unlocks!=='undefined'&&Unlocks.enabled()&&w>1?Object.keys(Unlocks.at).filter(k=>Unlocks.at[k]===w&&!Unlocks.quiet?.(k)):[];
    for(const k of fresh)push({glyph:'新',title:'새로 열림 · '+Unlocks.name(k),lines:[blurb[k]||''],open:k});
    // A run already past that morning hears of it once.
    if(w>Unlocks.at.agency&&!S.meta.agencyTold)push({glyph:'新',title:'새로 열림 · '+Unlocks.name('agency'),lines:[blurb.agency],open:'agency'});
    if(w>=Unlocks.at.agency)S.meta.agencyTold=true;
    const m=MILESTONES[w];if(m&&S.difficulty!=='story')push({glyph:m.glyph,when:m.when,title:m.title,lines:m.lines});
  }
  function levelUp(level,seatsBefore,seatsAfter){
    if(seatsAfter>seatsBefore)push({glyph:'陣',title:'약방 주인 '+level+'레벨',lines:['출전 자리가 하나 늘었습니다 ('+seatsAfter+'명).','오늘 저녁 야영에서 대기 병사가 알아서 나섭니다.'],open:'formation'});
  }
  function teaser(w){
    if(typeof Unlocks==='undefined'||!Unlocks.enabled())return '';
    const list=Object.keys(Unlocks.at).filter(k=>Unlocks.at[k]===w+1&&!Unlocks.quiet?.(k));
    return list.length?'내일 열림 · '+list.map(k=>Unlocks.name(k)).join(' · '):'';
  }
  function ready(){
    if(!live()||S.phase!=='prep'||S.day?.stage==='harvest'||typeof document==='undefined')return false;
    if(typeof activePanel!=='undefined'&&activePanel)return false;
    if(TitleScreen.open()||Ceremony.open())return false;const c=document.getElementById('chronicleWrap');return !(c&&!c.hidden);
  }
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const medal=k=>'<i class="pc-medal op-'+k+'">'+MobilePlay.picture(k)+'</i>';
  // Eleven coins heaped by hand: x, y, tilt.
  const HEAP=[[58,92,0],[102,96,0],[146,92,0],[80,78,1],[124,78,1],[36,98,0],[168,98,0],[102,62,1],[70,58,-14],[136,60,16],[102,38,8]];
  const coins=()=>'<svg class="pc-coins" viewBox="0 0 204 118" aria-hidden="true"><defs><g id="pcCoin"><ellipse cy="5" rx="25" ry="17" fill="#6b3f10"/><ellipse rx="25" ry="17" fill="#f2bf4c" stroke="#7d4a12" stroke-width="2.4"/><ellipse rx="19" ry="12.4" fill="none" stroke="#a8691c" stroke-width="1.8"/><path d="M-5-4h10l2 8h-14z" fill="#3d2008" stroke="#7d4a12" stroke-width="1.4"/><path d="M-19-6q7-7 17-8" fill="none" stroke="#fff3bd" stroke-width="3" stroke-linecap="round"/></g></defs>'+
    HEAP.map(([x,y,r],i)=>'<use href="#pcCoin" style="--i:'+i+'" transform="translate('+x+' '+y+') rotate('+r+')"/>').join('')+'</svg>';
  function seats(){
    const n=Roster.cap(),men=S.units.filter(u=>u.slot>=0&&u.slot<9).slice(0,n-1);
    return '<div class="pc-seats">'+Array.from({length:n},(_,i)=>i===n-1?'<i class="new">＋</i>':men[i]?'<i style="'+NightStage.face(men[i].type,.56,52,52)+'"></i>':'<i></i>').join('')+'</div>';
  }
  // The picture is worked out from the card itself, so cards waiting in an older save get one too.
  function look(card){
    const face=(key,cls)=>'<i class="pc-man '+cls+'" style="background-image:url('+(window.ACTOR_SPRITES?.[key]||'')+')"></i>';
    switch(card.glyph){
      case '新':return ['새로 열림',medal(card.open)];
      case '人':return ['선물',face('hunter','')];
      case '錢':return ['선물',coins()];
      case '陣':return ['승급',seats()];
      case '市':return ['오늘의 소식',medal('market')];
      case '鬼':return ['오늘의 소식',face(CombatSprites.enemyKey({boss:true,horn:Battle.bosses[0].horn}),'shade')];
    }
    return ['오늘의 소식','<i class="pc-glyph">'+esc(card.glyph)+'</i>'];
  }
  function paint(){
    if(showing||!queue().length||!ready())return;
    const card=queue()[0],wrap=document.createElement('div');
    // Doors that open on the same morning share one card.
    let n=1;if(card.glyph==='新')while(queue()[n]?.glyph==='新')n++;
    const cards=queue().slice(0,n),many=n>1,[kind,art]=many?['새로 열림','']:look(card),tag=!many&&card.when||kind;
    wrap.className='pc-wrap'+(card.glyph==='鬼'?' omen':'')+(CombatFX.thrifty()?' thrift':'');wrap.setAttribute('role','dialog');wrap.setAttribute('aria-modal','true');wrap.setAttribute('aria-label',many?tag:card.title);
    wrap.innerHTML='<i class="pc-rays" aria-hidden="true"></i><div class="pc-card"><b class="pc-tag">'+tag+'</b>'+(art?'<div class="pc-art">'+art+'<u></u><u></u><u></u></div>':'')+
      '<h3>'+esc(many?'새 문이 열렸습니다':card.title.replace(/^새로 열림 · /,''))+'</h3>'+
      (card.reward?'<strong class="pc-reward">'+esc(card.reward)+'</strong>':'')+
      (many?'<ul class="pc-doors">'+cards.map(c=>'<li><button type="button" onclick="Pacing.close(\''+c.open+'\')">'+medal(c.open)+'<span><b>'+esc(Unlocks.name(c.open))+'</b><small>'+esc(c.lines[0]||'')+'</small></span></button></li>').join('')+'</ul>':
        card.lines.filter(Boolean).map(l=>'<p>'+esc(l)+'</p>').join(''))+
      '<div class="pc-actions">'+(card.open&&!many?'<button type="button" class="pc-open" onclick="Pacing.close(true)">열어 보기</button>':'')+'<button type="button" class="pc-ok" onclick="Pacing.close(false)">'+(card.open&&!many?'나중에':'좋아요')+'</button></div></div>';
    showing={cards,wrap};document.body.appendChild(wrap);
    if(typeof sfx==='function'){sfx(card.glyph==='鬼'?'drum':card.reward||card.glyph==='人'?'recruit':'clear');if(card.glyph==='錢')setTimeout(()=>{if(showing?.wrap===wrap)sfx('chink',5);},260);}
    if(typeof haptic==='function')haptic('success');
  }
  // true opens what the card was about; the name of a door opens that one.
  function close(open){
    const s=showing;if(!s)return;showing=null;queue().splice(0,s.cards.length);s.wrap.remove();
    const door=open===true?s.cards[0].open:open;
    if(door&&typeof Unlocks!=='undefined')Unlocks.door(door);
    if(typeof saveGame==='function')saveGame();
    if(!door)setTimeout(paint,260);
  }
  function hud(){dawn();paint();}
  const pending=()=>queue().length;
  return {afterNight,dawn,levelUp,teaser,hud,close,pending,isOpen:()=>!!showing,GIFTS,MILESTONES};
})();

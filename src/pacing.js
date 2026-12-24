/* Pacing: the run should feel generous at once and then keep bringing something new.
   - Reward cards: a short reveal over the screen for early gifts, new menus, milestones and
     owner level-ups that add a formation seat. Cards queue and appear only in daytime prep.
   - Early gifts after nights 1 and 2 (a free soldier, then coins) so the first minutes pay off.
   - A teaser for what opens tomorrow, shown on the night seal.
   Display and small gifts only: battle numbers and odds stay where they are. */
const Pacing=(()=>{
  const MILESTONES={
    8:{glyph:'市',title:'약재상 개시',lines:['오늘부터 모자란 약재는 엽전으로 삽니다.','밭에서 많이 거둘수록 엽전이 남습니다.','특수약재는 밭에서 나지 않으니 약재상에서 삽니다.']},
    10:{glyph:'鬼',title:'첫 우두머리의 밤',lines:['오늘 밤 질병귀의 우두머리가 옵니다.','약을 먹이고, 영웅을 모집하고, 성벽을 고쳐 두세요.']}
  };
  const GIFTS={
    1:{glyph:'人',title:'첫 밤을 지켰습니다',lines:['소문을 듣고 사냥꾼 한 사람이 약방에 합류했습니다.','오늘 밤부터 함께 싸웁니다.'],give(){const u=typeof Roster!=='undefined'?Roster.give('hunter'):null;return u?'사냥꾼 합류':'';}},
    2:{glyph:'錢',title:'고을이 보낸 사례금',lines:['이틀 밤을 지킨 약방에 고을이 사례금을 보냈습니다.','셋째 날 밤에는 유물을 고릅니다.'],give(){if(typeof Purse!=='undefined')Purse.earn('gift',37);else S.gold+=37;return '엽전 +37냥';}}
  };
  const blurb={formation:'영웅의 자리를 직접 옮겨 진형을 짭니다.',fusion:'같은 영웅 셋을 합쳐 더 강한 별 단계로 올립니다.',journey:'사흘 밤마다 유물을 고르고 장정 기록을 봅니다.',
    farm:'약밭을 넓혀 수확을 늘립니다.',masonry:'야영 때 성돌을 쌓아 성벽을 고치고 굳힙니다.',store:'약장에 쌓인 약재를 살펴봅니다.',books:'의서를 들여 새 처방을 배웁니다.',
    heroes:'엽전으로 새 영웅을 모집합니다. 강해지는 가장 빠른 길입니다.',market:'약재를 사고팝니다. 여덟째 날부터 꼭 필요합니다.',
    research:'엽전으로 약방 시설을 증축합니다. 다음 도전에도 이어지는 영구 성장입니다.',catalogue:'모든 처방을 출전별로 찾아봅니다.',auto:'날마다 하는 일을 자동으로 맡깁니다. 손이 덜 가고 진행이 빨라집니다.'};
  let showing=null;
  const live=()=>typeof S!=='undefined'&&S;
  function queue(){if(!live())return [];if(!Array.isArray(S.pacingQueue))S.pacingQueue=[];return S.pacingQueue;}
  function push(card){queue().push(card);paint();}
  // Called by endWave after the night's own rewards are paid.
  function afterNight(w){
    if(!live())return;
    const g=GIFTS[w];S.pacingGifts=S.pacingGifts||{};
    if(g&&!S.pacingGifts[w]){S.pacingGifts[w]=true;const got=g.give();push({glyph:g.glyph,title:g.title,lines:g.lines,reward:got});}
  }
  // Called when a new day begins: menus that open today and the day's milestone.
  function dawn(){
    if(!live()||S.phase!=='prep')return;
    S.pacingSeen=S.pacingSeen||{};const w=S.wave;if(S.pacingSeen[w])return;S.pacingSeen[w]=true;
    const fresh=typeof Unlocks!=='undefined'&&Unlocks.enabled()&&w>1?Object.keys(Unlocks.at).filter(k=>Unlocks.at[k]===w):[];
    for(const k of fresh)push({glyph:'新',title:'새로 열림 · '+Unlocks.name(k),lines:[blurb[k]||''],open:k});
    const m=MILESTONES[w];if(m&&S.difficulty!=='story')push({glyph:m.glyph,title:m.title,lines:m.lines});
  }
  function levelUp(level,seatsBefore,seatsAfter){
    if(seatsAfter>seatsBefore)push({glyph:'陣',title:'약방 주인 '+level+'레벨',lines:['출전 자리가 하나 늘었습니다 ('+seatsAfter+'명).','편성에서 대기 영웅을 전장에 세우세요.'],open:'formation'});
  }
  function teaser(w){
    if(typeof Unlocks==='undefined'||!Unlocks.enabled())return '';
    const list=Object.keys(Unlocks.at).filter(k=>Unlocks.at[k]===w+1);
    return list.length?'내일 열림 · '+list.map(k=>Unlocks.name(k)).join(' · '):'';
  }
  function ready(){
    if(!live()||S.phase!=='prep'||S.day?.stage==='harvest'||typeof document==='undefined')return false;
    if(typeof activePanel!=='undefined'&&activePanel)return false;
    if(TitleScreen.open()||Ceremony.open())return false;const c=document.getElementById('chronicleWrap');return !(c&&!c.hidden);
  }
  function paint(){
    if(showing||!queue().length||!ready())return;
    const card=queue()[0],wrap=document.createElement('div');
    wrap.className='pc-wrap';wrap.setAttribute('role','dialog');wrap.setAttribute('aria-modal','true');
    const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    wrap.innerHTML='<div class="pc-card"><div class="pc-rays" aria-hidden="true"></div><i class="pc-glyph">'+esc(card.glyph)+'</i><h3>'+esc(card.title)+'</h3>'+
      (card.reward?'<strong class="pc-reward">'+esc(card.reward)+'</strong>':'')+card.lines.filter(Boolean).map(l=>'<p>'+esc(l)+'</p>').join('')+
      '<div class="pc-actions">'+(card.open?'<button type="button" class="pc-open" onclick="Pacing.close(true)">열어 보기</button>':'')+'<button type="button" class="pc-ok" onclick="Pacing.close(false)">'+(card.open?'나중에':'좋아요')+'</button></div></div>';
    showing={card,wrap};document.body.appendChild(wrap);
    if(typeof sfx==='function')sfx(card.reward?'recruit':'clear');
    if(typeof haptic==='function')haptic('success');
  }
  function close(open){
    const s=showing;if(!s)return;showing=null;queue().shift();s.wrap.remove();
    if(open&&s.card.open&&typeof Unlocks!=='undefined')Unlocks.door(s.card.open);
    if(typeof saveGame==='function')saveGame();
    if(!(open&&s.card.open))setTimeout(paint,260);
  }
  function hud(){dawn();paint();}
  const pending=()=>queue().length;
  return {afterNight,dawn,levelUp,teaser,hud,close,pending,isOpen:()=>!!showing,GIFTS,MILESTONES};
})();

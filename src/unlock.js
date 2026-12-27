/* Menus open one by one as the days pass, so the first day shows only the daily loop.
   It only hides doors; it never changes prices, odds or battle numbers. */
const Unlocks=(()=>{
  // One or two new doors every day or two through the first fortnight, so something fresh arrives
  // just as the last thing becomes routine. Pacing shows each opening as a card.
  const at={formation:2,heroes:3,journey:3,fusion:4,farm:4,masonry:5,store:6,books:6,market:7,agency:7,research:9,catalogue:11,auto:13};
  const names={heroes:'상인 고용',formation:'편성',market:'약재 장터',agency:'맡기기',fusion:'합성',journey:'장정·유물',store:'약장',farm:'약밭',books:'의서 서고',catalogue:'처방 총람',masonry:'성벽 쌓기',research:'시설·연구',auto:'자동화'};
  const days=['','첫째','둘째','셋째','넷째','다섯째','여섯째','일곱째','여덟째','아홉째','열째','열하루째','열이틀째','열사흘째'];
  // Reading rooms on the menu's folded study shelf open on their day without a card or a teaser.
  const quiet=new Set(['store','books','catalogue']);
  let announced=0;
  function enabled(){return S?.meta?.stepUnlock!==false;}
  function open(k){return !enabled()||!(k in at)||(S?.wave||1)>=at[k];}
  function dayName(n){return (days[n]||n+'일째')+' 날';}
  function topic(w){const c=w.charCodeAt(w.length-1)-0xAC00;return w+(c>=0&&c<11172&&c%28?'은':'는');}
  function note(k){return topic(names[k])+' '+dayName(at[k])+'부터 열립니다.';}
  // Only the menu doors are closed; panels that the day's own flow opens stay reachable.
  function guard(k){
    if(open(k))return true;
    if(typeof toast==='function')toast(note(k)+' 설정에서 모든 메뉴를 바로 열 수 있습니다.');
    return false;
  }
  function door(k){if(guard(k)&&typeof openPanel==='function')openPanel(k);}
  function fresh(){return Object.keys(at).filter(k=>!quiet.has(k)&&at[k]===(S?.wave||1)&&enabled()&&(S?.wave||1)>1);}
  function upcoming(){
    if(!enabled())return '';
    const w=S?.wave||1,loud=Object.keys(at).filter(k=>!quiet.has(k)),next=loud.map(k=>at[k]).filter(d=>d>w).sort((a,b)=>a-b)[0];
    if(!next)return '';
    return dayName(next)+'에 열림 · '+loud.filter(k=>at[k]===next).map(k=>names[k]).join(' · ');
  }
  function hud(){
    const w=S?.wave||1;
    document.querySelectorAll('#navButtons .navItem').forEach(b=>{b.hidden=!open(b.dataset.menu);});
    const list=fresh(),seen=S.meta.unlockSeen||0;
    const btn=document.querySelector('.mobileMenuBtn');
    if(btn)btn.classList.toggle('fresh',list.length>0&&seen<w);
    if(list.length&&announced!==w&&seen<w&&S.phase==='prep'&&typeof toast==='function'&&typeof Pacing==='undefined'){
      announced=w;toast('새로 열림 · '+list.map(k=>names[k]).join(' · '));
    }
  }
  function seen(){if(S?.meta&&(S.meta.unlockSeen||0)<(S.wave||1)){S.meta.unlockSeen=S.wave||1;hud();}}
  function toggle(){S.meta.stepUnlock=!enabled();if(typeof refresh==='function')refresh();if(typeof saveGame==='function')saveGame();}
  function settingsRow(){
    return '<div class="settingsRow"><b>메뉴 차례로 열기</b><button onclick="Unlocks.toggle()">'+(enabled()?'켜짐 · 날마다 하나씩':'꺼짐 · 모두 열림')+'</button></div>';
  }
  return {at,quiet:k=>quiet.has(k),name:k=>names[k]||k,open,guard,door,note,upcoming,hud,seen,toggle,settingsRow,enabled};
})();

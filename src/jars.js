/* 탕약 단지: 낮의 밭과 밤의 성문을 잇는 고리.
   오늘 약첩에 들 만큼 찬 약재를 그 뒤로도 더 거두면, 넘친 몫이 모여 단지가 된다. 밤에 전장으로 던진다.
   약장 재고는 줄지 않는다. 터지는 힘과 느려짐은 지어낸 전투 효과이며 실제 약효와는 무관하다. */
const Jars=(()=>{
  // The player's side counts in threes and sevens: the n-th jar takes 7n more herbs.
  const MAX=7,STEP=7,GAP=.7,HEAL=.07,AUTO_CROWD=3,AUTO_WAIT=3,OWN=7;
  let armed=false,armedNight=null;
  function book(){const d=S.day;if(!d)return {spare:0,used:0};return d.jars||(d.jars={spare:0,used:0});}
  // A save from before the jars has none, and a save file can carry anything.
  function init(){
    const d=S.day,num=n=>Number.isFinite(n)&&n>0?n:0;armed=false;
    if(d)d.jars={spare:num(d.jars?.spare),used:Math.floor(num(d.jars?.used))};
  }
  const cost=n=>STEP*n*(n+1)/2;
  function made(){const s=book().spare;let n=0;while(n<MAX&&s>=cost(n+1))n++;return n;}
  const left=()=>Math.max(0,made()-book().used);
  // Whole jars from this morning's card, on top of what the field filled.
  // Jars won, not brewed: past the seventh of the day they take the place of one already thrown. Answers how many came to hand.
  function gift(n){
    const had=left(),m=made(),more=Math.min(MAX,m+Math.max(0,n))-m;
    if(more>0)book().spare+=cost(m+more)-cost(m);
    book().used=Math.max(0,book().used-Math.max(0,n-more));return left()-had;
  }
  function progress(){const n=made(),need=STEP*(n+1);return n>=MAX?{n,have:need,need,full:true}:{n,have:Math.floor(book().spare-cost(n)),need,full:false};}
  // How many of this herb tonight's doses still lack; a dose already brewed asks for none.
  // Read before the harvest goes into the cabinet.
  function lack(id){
    const name=S.day?.formula?.base||Rx.current(),cost=Rx.materialCost(name)||{};
    const need=(Dosing.fieldCost(cost).cost[id]||0)-(cost[id]||0)*(S.rx.stock[name]||0);
    return Math.max(0,need-(S.inventory[id]||0));
  }
  // `picked` counts what the field gave, also when the cabinet had no room for it.
  function gather(picked,short){
    if(S.day?.stage!=='harvest'||!(picked>short))return 0;
    const before=made();book().spare+=picked-Math.max(0,short);
    const more=made()-before;
    if(more){if(typeof fieldMessage==='function')fieldMessage('탕약 단지 '+made()+'개째 · 밤에 던집니다');if(typeof sfx==='function')sfx('jar',0);}
    return more;
  }

  /* 밤 */
  const night=()=>S.phase==='combat'&&!!S.battle;
  function ready(){const b=S.battle;return night()&&left()>0&&b.elapsed>=(b.jarReady||0);}
  function toss(x,y,auto=false){
    if(!ready()||(typeof paused==='function'&&paused()))return false;
    if(!Battle.hurl(x,y,auto))return false;
    book().used++;S.battle.jarReady=S.battle.elapsed+GAP;armed=false;S.meta.jarThrown=true;
    if(typeof sfx==='function')sfx('whoosh');
    return true;
  }
  // First press takes a jar in hand, a tap on the field throws it there; a second press throws it into the thickest crowd.
  function press(){
    if(!night()||paused())return false;
    if(!left()){toast('남은 탕약 단지가 없습니다. 낮에 약첩 몫보다 더 거두면 생깁니다.');return false;}
    if(!holding()){armed=true;armedNight=S.battle;show();return true;}
    const spot=Battle.crowd();
    if(!spot){toast('아직 던질 주술귀가 없습니다.');return false;}
    const ok=toss(spot.x,spot.y);if(ok)done(true);return ok;
  }
  function drop(canvas,ev){
    if(!holding())return false;
    const p=Battle.spot(canvas,ev);
    if(toss(p.x,p.y))done(true);
    return true;
  }
  function holding(){if(armed&&(armedNight!==S.battle||!night()||!left()))armed=false;return armed;}
  function show(){if(typeof hud==='function')hud();}
  function done(hand){if(hand)S.battle.jarHand=S.battle.elapsed;show();if(typeof haptic==='function')haptic('match');if(typeof saveGame==='function')saveGame();}
  // Thrown without a hand: once enough foes stand together, or when one is already at the gate. Full auto is quick about it;
  // the night's delegate waits for a thicker crowd and leaves the jars to a hand that is throwing them.
  function auto(){
    const b=S.battle;
    const full=S.mode==='auto';
    if(!Captain.free()||!ready()||b.elapsed<(b.jarAuto||0)||holding()||!full&&b.elapsed<(b.jarHand??-OWN)+OWN)return false;
    const spot=Battle.crowd();if(!spot||spot.x>230&&(spot.n<(full?AUTO_CROWD:AUTO_CROWD+3)||!full&&spot.x>520))return false;
    b.jarAuto=b.elapsed+AUTO_WAIT;return toss(spot.x,spot.y,true);
  }
  // What was not thrown is shared out among the soldiers in the morning.
  function dawn(){
    const n=S.day?.jars?left():0;if(!n)return 0;
    for(const u of S.units){const hp=Roster.stats(u).hp;if(u.hp>0)u.hp=Math.min(hp,u.hp+hp*HEAL*n);}
    book().used+=n;return n;
  }

  /* 화면 */
  const icon=Ink.svg('<path d="M15 6q-3-3 0-5M21 6q3-3 0-5M27 6q-2-2 0-4" fill="none" stroke="#fff3cf" stroke-width="1.8" opacity=".8"/><path d="M13 12q-9 4-9 13 0 11 16 11t16-11q0-9-9-13z" fill="#8a4a2a" stroke="#1d0f08" stroke-width="2"/><path d="M8 21q-1 9 6 12" fill="none" stroke="#d08a55" stroke-width="2.6"/><path d="M11 8h18l1.500 5.500q-10.500 3-21 0z" fill="#e8d3a2" stroke="#1d0f08" stroke-width="1.8"/><path d="M11 13.500q9 2.500 18 0" fill="none" stroke="#b9432e" stroke-width="2.2"/><path d="M15 21h10.500v9H15z" fill="#f3e2b4" stroke="#5e2a1c" stroke-width="1"/><path d="M17.500 24h5.500M17.500 27h4" stroke="#5b2115" stroke-width="1.400"/>',0);
  function fieldLine(){
    const p=progress();
    return '<span class="cl-jar">탕약 단지 <b>'+p.n+'</b>'+(p.full?'개 · 가득':'개 · 다음 '+p.have+'/'+p.need)+'</span>';
  }
  function campLine(){
    const n=left();
    return '<p class="cl-jarLine">'+(n?'던질 탕약 단지 <b>'+n+'개</b>. 밤에 탕약 단추를 누르고 전장을 누르면 그곳에 던집니다.':'오늘은 탕약 단지가 없습니다. 약첩에 쓸 몫보다 더 거둔 약재가 단지가 됩니다.')+'</p>';
  }
  function live(){
    const n=document.getElementById('clJar');if(!n)return;
    const k=left();n.textContent=holding()?'던질 곳을 누르세요':k?'탕약 단지 '+k+'개':'탕약 단지 없음';n.disabled=!k;n.setAttribute('aria-pressed',String(holding()));
  }
  return {MAX,init,cost,made,left,gift,progress,lack,gather,ready,toss,press,drop,holding,auto,dawn,icon,fieldLine,campLine,live};
})();

/* 네 등급과 술법의 규칙.
   졸개와 여느 적은 술법이 없다. 중간보스는 하나, 보스는 둘, 스테이지 보스(duel.js)는 셋을 쓴다.
   술법은 두 갈래다. 통용 술법 다섯(돌진·저격·북돋움·부르기·성문 저주)은 여럿이 나눠 쓰되 이름과 빛깔은 그 귀신의 것이고,
   고유 술법은 귀신마다 하나뿐이다. 무엇이든 예고가 먼저 보이고, 등불·탕약·대응 약첩이 정한 수만큼 닿으면 끊겨 빈틈이 된다.
   전장에 손대는 일은 battle.js가 건네는 kit로만 한다. 그림은 arts-scene.js에 있다. */
const Arts=(()=>{
  'use strict';
  const NAMES=['','중간보스','보스','스테이지 보스'];
  const rule={
    first:[0,3,2.6],rest:[0,7.5,5],          // seconds before the first art, and between two of them
    wind:{common:2.6,own:3.4},need:{common:2,own:3}, // seconds of warning, and the hits that break it off
    help:.45,                                // the share of them the night's helper can break without a finger
    gather:1,settle:.8,open:3,soft:1.7,      // seen at least this long; stillness afterwards; a broken one stands open, and hits count for more
    hold:[[],[.5],[.67,.34]],                // it does not fall below this share of its health before that art has been shown
    hide:[0,.045,.026],                      // the share it can lose in a second before further hits begin to glance off
    power:[0,1,1.15],
    // The later the night, the heavier every art lands, and from the fifteenth on its own art takes one more hit to break.
    grow:.018,late:15
  };
  // By trait: the shared art in its own words, and the art only its kind has. The third word is what the line suffers.
  const SKIN={
    armor:[['rush','응혈 갑주 돌진'],['burst','어혈 터뜨리기','핏덩이 파편이 온 진영을 덮쳤습니다.']],
    aura:[['rally','허기의 북소리'],['famine','기력 들이마시기','온 진영의 기력이 바닥났습니다.']],
    fast:[['rush','삭풍 질주'],['dash','세 길 가르기','세 줄이 차례로 베였습니다.']],
    regen:[['rally','기력 나누기'],['drain','남의 피로 아물기','병사들의 피로 제 상처를 메웠습니다.']],
    ward:[['rally','혈막 두르기'],['thread','붉은 실로 묶기','가장 강한 두 병사가 묶였습니다. 등불이 실을 태웁니다.']],
    ranged:[['bolt','담무 화살'],['rain','하늘 덮는 담침','독침이 온 진영에 쏟아집니다.']],
    split:[['brood','점액 새끼 부르기'],['clone','둘로 갈라지기','갈라진 몸이 저마다 걸어옵니다.']],
    siege:[['gate','불씨 던지기'],['inferno','불길 두르기','두 길이 불길에 휩싸였습니다.']],
    slow:[['bolt','가위눌림'],['sleep','이름 부르기','이름을 들은 셋이 잠들었습니다. 등불로 깨우세요.']],
    frost:[['bolt','서리 손톱'],['rime','한 줄 얼리기','한 줄이 통째로 얼었습니다. 등불로 녹이세요.']]
  };
  // The leaders of the regions keep to their own story.
  const LORDS={
    '당귀 귀약수':[['brood','곁뿌리 뻗기'],['root','뿌리로 옭아매기','뿌리가 한 줄을 옭아맸습니다. 등불이 뿌리를 태웁니다.']],
    '나루 시근귀':[['rush','뱃전 들이받기'],['rope','밧줄로 끌어내기','뒷줄의 둘이 밧줄에 걸렸습니다. 등불로 끊으세요.']],
    '허약귀':[['rally','기력 나누기'],['drain','천근만근','창을 든 팔에서 힘이 빠져나갔습니다.']],
    '혈허귀':[['rally','피의 문양'],['thread','붉은 실','실 끝에 가장 강한 둘이 묶였습니다. 등불이 실을 태웁니다.']],
    '불면귀':[['bolt','가위눌림'],['sleep','꿈속의 부름','대답한 셋이 잠들었습니다. 등불로 깨우세요.']],
    '역참 융합귀':[['brood','길목 메우기'],['clone','엉킨 몸 풀기','갈라진 몸이 저마다 걸어옵니다.']],
    '열독귀':[['gate','불붙은 장부'],['inferno','장부 태우기','두 길이 불길에 휩싸였습니다.']],
    '한궐귀':[['bolt','성에 손톱'],['rime','손끝부터 굳히기','한 줄이 통째로 굳었습니다. 등불로 녹이세요.']],
    '습담귀':[['bolt','점액 뱉기'],['mire','선창 가라앉히기','세 길이 모두 늪에 잠겼습니다.']],
    '향약 융합귀':[['brood','얽힌 뿌리'],['famine','이름 지우기','이름을 잃은 병사들의 기력이 바닥났습니다.']]
  };
  const grade=e=>e.boss?3:e.grade||0,label=e=>NAMES[grade(e)];
  const book=e=>LORDS[e.name]||SKIN[e.key]||SKIN.armor,list=e=>book(e).slice(0,grade(e));
  const mine=e=>grade(e)===1||grade(e)===2,own=e=>e.artNo===1;
  const now=e=>book(e)[e.artNo||0],title=e=>e.boss?Duel.title(e):now(e)[1],harm=e=>now(e)[2]||'';
  const open=e=>(e.openUntil||0)>e.age,shown=e=>e.artsShown||0;
  function enter(e){e.artsShown=0;e.channel=0;e.breakHits=0;e.castAt=rule.first[grade(e)];}
  // How much of a hit goes through: a strong line still wins sooner, but not before the art has been seen.
  const taken=e=>open(e)?rule.soft/(1+(e.wear||0)/(rule.hide[grade(e)]*3)):1/(1+(e.wear||0)/rule.hide[grade(e)]);
  const floor=e=>{const k=rule.hold[grade(e)][shown(e)];return k?k*e.maxHp:0;};
  function worn(e,lost){e.wear=(e.wear||0)+lost/e.maxHp;}
  function wind(e,kit){
    e.artNo=grade(e)>1?(e.cast||0)%2:0;e.cast=(e.cast||0)+1;
    const kind=now(e)[0],how=own(e)?'own':'common',line=kit.line(),byRow=[0,1,2].map(n=>line.filter(u=>kit.rowOf(u)===n));
    e.move=kind;e.channel=e.windup=rule.wind[how];e.need=rule.need[how]+(own(e)&&kit.day()>=rule.late?1:0);e.breakHits=0;e.helped=kit.luck()<rule.help;e.castRx=e.rx;e.openUntil=0;
    // Whom it means is settled before the warning, and the warning shows it.
    const full=byRow.map((r,n)=>[r.length+(n===kit.laneOf(e)?.5:0),n]).sort((a,b)=>b[0]-a[0])[0][1],strong=[...line].sort((a,b)=>kit.worth(b)-kit.worth(a));
    e.aim=kind==='gate'?-1:kind==='rush'?(byRow[kit.laneOf(e)].length?kit.laneOf(e):full):kind==='rime'||kind==='root'?full:['bolt','thread','sleep','rope','drain','rally','brood','clone'].includes(kind)?-2:3;
    e.prey=(kind==='bolt'?strong.slice(0,1):kind==='thread'?strong.slice(0,2):kind==='sleep'||kind==='drain'?strong.slice(0,3):kind==='rope'?strong.filter(u=>!kit.close(u)).slice(0,2):[]).map(u=>u.uid);
    if(kind==='inferno')e.aim=3;
    kit.show('wind',e);
  }
  function after(e){e.channel=0;e.artsShown=Math.max(shown(e),(e.cast||0));e.castAt=e.age+rule.rest[grade(e)];e.settleAt=e.age+rule.settle;}
  // What each of them does. Shares are in ordinary blows of that foe.
  const LAND={
    rush(e,k,p){const to=k.front(e.aim)+34;if(e.x>to)e.x=to;for(const u of k.row(e.aim)){k.strike(u,e,1.15*p);k.bind(u,e,.9,'stun');}},
    bolt(e,k,p){for(const u of k.those(e.prey)){k.strike(u,e,2.1*p);k.chill(u,e,3);}},
    rally(e,k){for(const o of k.foes())if(o===e||Math.hypot(o.x-e.x,o.y-e.y)<260){o.tempo=Math.max(o.tempo||0,4);o.shield=Math.max(o.shield||0,o.maxHp*(o===e?.12:.6)/(k.late()**2));}},
    brood(e,k){for(let i=0;i<6;i++)k.call(e,i);},
    gate(e,k,p){return k.curse(e,.6*p);},
    burst(e,k,p){for(const u of k.line()){k.strike(u,e,.8*p);k.bind(u,e,.8,'stun');}},
    famine(e,k){for(const u of k.line()){u.energy=0;k.chill(u,e,4);}},
    dash(e,k,p){for(const n of [0,1,2])for(const u of k.row(n))k.strike(u,e,.95*p);const to=k.front(3)+40;if(e.x>to)e.x=to;},
    drain(e,k,p){for(const u of k.those(e.prey))k.strike(u,e,1.05*p);e.hp=Math.min(e.maxHp,e.hp+e.maxHp*.14/k.late());},
    thread(e,k){for(const u of k.those(e.prey))k.bind(u,e,3.6,'thread');},
    rope(e,k,p){for(const u of k.those(e.prey)){k.strike(u,e,.7*p);k.bind(u,e,3.6,'rope');}},
    sleep(e,k){for(const u of k.those(e.prey))k.bind(u,e,3,'sleep');},
    rime(e,k,p){for(const u of k.row(e.aim)){k.strike(u,e,.6*p);k.bind(u,e,3.2,'ice');}},
    root(e,k,p){for(const u of k.row(e.aim)){k.strike(u,e,.6*p);k.bind(u,e,3.2,'root');}},
    rain(e,k,p){k.storm(e,{kind:'rain',left:9,every:.18,power:.62*p});},
    inferno(e,k,p){const a=k.laneOf(e);for(const lane of [a,a===1?(e.cast%4?2:0):1])k.storm(e,{kind:'fire',lane,left:9,every:.5,power:.2*p});},
    mire(e,k){for(const n of [0,1,2])k.swamp(n);for(const o of k.foes())o.tempo=Math.max(o.tempo||0,3);},
    clone(e,k){k.twin(e,-15);k.twin(e,15);}
  };
  function land(e,kit){
    const p=rule.power[grade(e)]*(1+rule.grow*Math.min(30,kit.day()-1)),kind=e.move;after(e);
    const was=e.x,lost=LAND[kind]?.(e,kit,p)||0;kit.show('land',e,{how:kind,lost,was});
  }
  function broken(e,kit){after(e);e.stun=Math.max(e.stun||0,.9);e.openUntil=e.age+rule.open;kit.show('broken',e);}
  /* One step of a mid-boss or a boss. True while it does nothing else. */
  function step(e,dt,kit){
    e.wear=(e.wear||0)*Math.exp(-dt);
    if(e.channel>0){
      e.channel=Math.max(0,e.channel-dt);
      if((e.breakHits||0)>=e.need&&e.windup-e.channel>=rule.gather){broken(e,kit);return true;}
      // A charge covers its ground in the last quarter of a second and stays where it ends.
      if((e.move==='rush'||e.move==='dash')&&e.channel<.24){const to=kit.front(e.move==='rush'?e.aim:3)+36;if(e.x>to)e.x=Math.max(to,e.x-900*dt);}
      if(!e.channel)land(e,kit);
      return true;
    }
    if(open(e)||e.age<(e.settleAt||0))return true;
    // Hurt down to the mark of an art it has not shown yet, it answers at once.
    const due=floor(e);
    if(e.x<=628&&kit.line().length&&(e.age>=e.castAt||due&&e.hp<=due+1e-6)){wind(e,kit);return true;}
    return false;
  }
  return {rule,SKIN,LORDS,NAMES,grade,label,mine,list,title,harm,open,enter,taken,floor,worn,step,shown};
})();

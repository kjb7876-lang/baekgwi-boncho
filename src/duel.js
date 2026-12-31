/* 우두머리전의 규칙. 우두머리는 세 고비를 넘겨야 쓰러진다.
   고비마다 자리를 잡고 버티며 크게 휘두를 채비를 하고, 등불·축귀·대응 약첩·탕약이 채비를 끊으면 한동안 빈틈을 보인다.
   고비가 끝나면 숨을 고르며 한 걸음 다가오고, 그때마다 다음 증원이 온다. 전장에 손대는 일은 battle.js가 건네는 kit로만 한다. */
const Duel=(()=>{
  'use strict';
  const rule={
    marks:[.667,.334,.08],                      // share of its health at which each stand is over; the last mark is the final outburst
    stand:[470,424,0],                          // where it plants its feet; in the last stand it walks on the gate
    linger:[15,14,99],                          // seconds after which it comes on, hurt or not
    turn:1.7,                                   // seconds between two stands, when nothing can hurt it
    first:[5.4,3.6,3],                          // seconds into a stand before the first great blow
    rest:[7.4,6.8,6],                           // and between two of them
    wind:{slam:2.8,curse:4.2,last:4.4},         // seconds of warning
    need:{slam:2,curse:2,last:3},               // hits that break the blow off
    gather:1.4,                                 // it is seen to rear up at least this long, however soon those hits land
    hide:.011,                                  // the share of its health it can lose in a second before further hits begin to glance off
    open:3,soft:1.6,                            // a broken blow leaves it open this long, and every hit counts for more
    slam:1.4,last:1.1,                          // weight of a blow on the line, in ordinary blows
    jab:2.2,jabShare:.6,                        // the small blows while it stands
    skill:[6.8,6.4,5.6],                        // its own sorcery
    settle:.9,                                  // seconds a blow, landed or broken, is left standing before anything follows
    breath:.07                                  // health the line gets back while it turns
  };
  // What each of them does when it strikes. `wide` reaches every row, `power` is a share of rule.slam.
  const styles={
    summon:{slam:'상여 내려찍기',last:'마지막 곡소리',power:1,brood:1},
    charge:{slam:'피갑 돌진',last:'갑옷이 터지는 돌진',power:1.25,dash:true},
    iceking:{slam:'얼음 기둥',last:'손끝까지 어는 밤',power:.8,chill:2.6},
    ooze:{slam:'점액 덮치기',last:'가라앉는 늪',power:.75,pool:true,brood:1},
    plague:{slam:'역병 입김',last:'도성을 삼킨 숨',power:.62,wide:true},
    mudang:{slam:'방울 소리',last:'재로 끌고 가는 손',power:.85,brood:1}
  };
  const style=e=>styles[e.key]||styles.summon,act=e=>Math.max(1,Math.min(3,e.phase||1)),of=(list,e)=>list[act(e)-1];
  const turning=e=>e.age<(e.turnUntil||0),open=e=>!turning(e)&&e.age<(e.openUntil||0),winding=e=>e.channel>0;
  const title=e=>e.move==='slam'?style(e).slam:e.move==='last'?style(e).last:'성문 저주';
  function enter(e){e.channel=0;e.breakHits=0;e.blows=0;begin(e);}
  function begin(e){e.actAt=e.age||0;e.shown=false;e.channel=0;e.breakHits=0;e.castAt=(e.age||0)+of(rule.first,e);}
  // How much of a hit goes through, and how far it may cut: no stand can be skipped, however strong the line.
  // Its hide evens out the lines: a strong one still wins sooner, but not before the fight has been fought. While it is open
  // the hide gives way, so the moment after a broken blow is the one that counts.
  const taken=e=>turning(e)?0:open(e)?rule.soft/(1+(e.wear||0)/(rule.hide*3)):1/(1+(e.wear||0)/rule.hide);
  function worn(e,lost){e.wear=(e.wear||0)+lost/e.maxHp;}
  function floor(e){
    const own=e.campaignFinal?CampaignEnemies.floor(e):0;
    if(e.phase<3&&e.campaignFinal)return own;
    return act(e)<3||!e.finale?of(rule.marks,e)*e.maxHp:0;
  }
  const spent=e=>e.hp<=(e.campaignFinal&&act(e)<3?CampaignEnemies.floor(e):of(rule.marks,e)*e.maxHp)+1e-6;
  function wind(e,kit){
    const last=act(e)===3&&spent(e)&&!e.finale;
    // The first stand strikes at the line, then line and gate take turns.
    e.move=last?'last':(e.blows+(act(e)===2?1:0))%2?'curse':'slam';
    e.channel=e.windup=rule.wind[e.move];e.need=rule.need[e.move];e.breakHits=0;e.castRx=e.rx;e.openUntil=0;
    const rows=[...new Set(kit.line().map(kit.rowOf))].sort();
    e.aim=e.move==='curse'?-1:e.move==='last'||style(e).wide?3:rows.length?rows[e.blows%rows.length]:kit.laneOf(e);
    e.blows++;kit.show('wind',e);
  }
  function after(e){e.channel=0;e.shown=true;if(e.move==='last')e.finale=true;e.castAt=e.age+of(rule.rest,e);e.settleAt=e.age+rule.settle;}
  function land(e,kit){
    const s=style(e),how=e.move;after(e);
    if(how!=='curse'){
      const hit=kit.line().filter(u=>e.aim===3||kit.rowOf(u)===e.aim);
      for(const u of hit){kit.strike(u,e,how==='last'?rule.last:rule.slam*s.power);if(s.chill)kit.chill(u,e,s.chill);}
      if(s.pool)kit.pool(e);
      if(how==='slam')for(let i=0;i<(s.brood||0);i++)kit.brood(e,i);
    }
    const lost=how==='slam'?0:kit.curse(e,how==='last'?.8:1);
    kit.show('land',e,{lost,how});
  }
  function broken(e,kit){
    after(e);e.stun=Math.max(e.stun||0,.9);e.openUntil=e.age+rule.open;kit.show('broken',e);
  }
  // Into the next stand. The last enemy changes its own form (CampaignEnemies.phase) and only borrows the pause.
  function pause(e,kit){e.openUntil=0;e.turnUntil=e.age+rule.turn;e.castAt=e.age+rule.turn+of(rule.first,e);kit.breath(rule.breath);}
  function advance(e,kit){
    // Driven on by its own impatience it leaves strength behind, so a small line is not worn down for minutes.
    e.hp=Math.min(e.hp,of(rule.marks,e)*e.maxHp);e.phase=act(e)+1;kit.change(e);begin(e);pause(e,kit);kit.show('turn',e);}
  /* One step of the great foe. True while it does nothing else: it is turning, winding up, or open. */
  function step(e,dt,kit){
    if(!Number.isFinite(e.actAt)){e.blows=e.blows||0;begin(e);}
    e.wear=(e.wear||0)*Math.exp(-dt);
    if(turning(e))return true;
    if(e.channel>0){
      e.channel=Math.max(0,e.channel-dt);
      if((e.breakHits||0)>=(e.need||2)&&e.windup-e.channel>=rule.gather){broken(e,kit);return true;}
      // A charge covers its ground in the last quarter of a second and stays where it ends.
      if(style(e).dash&&e.move!=='curse'&&e.channel<.24){const to=kit.front()+36;if(e.x>to)e.x=Math.max(to,e.x-560*dt);}
      if(!e.channel)land(e,kit);
      return true;
    }
    if(e.age<(e.settleAt||0)||open(e)&&!spent(e))return true;
    if(spent(e)){
      if(act(e)===3?!e.finale:!e.shown){wind(e,kit);return true;}
      if(act(e)<3&&!e.campaignFinal){advance(e,kit);return true;}
    }
    if(act(e)<3&&!e.campaignFinal&&e.age-e.actAt>of(rule.linger,e)){advance(e,kit);return true;}
    if(e.age>=e.castAt){wind(e,kit);return true;}
    return false;
  }
  // It holds its ground until its patience runs out.
  const stands=e=>{const x=of(rule.stand,e);return x>0&&e.x<=x&&e.age-e.actAt<=of(rule.linger,e);};
  // Where the gauge is notched.
  const cuts=e=>e.campaignFinal?[.68,.34]:rule.marks.slice(0,2);
  return {cuts,rule,styles,style,act,enter,begin,pause,taken,worn,floor,step,broken,stands,turning,open,winding,title,spent,skill:e=>of(rule.skill,e)};
})();

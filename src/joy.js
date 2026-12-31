/* 신명: 낮의 밭 한 판을 처음부터 끝까지 끌고 가는 박자.
   거둘수록 신명이 차오르고, 가득 차면 해가 멈춘 채 손으로 맞춘 자리마다 꽃폭죽이 터진다.
   밭에는 한 번에 다섯 약재가 자라고, 하나가 다 차면 기다리던 약재가 돋는다. 중간에 새참이 오고, 해 질 녘에는 엽전이 두 배다.
   거둔 만큼 등롱이 켜지고, 해가 지면 켜진 등롱만큼 큰 해넘이 잔치가 열린다.
   판을 맞추는 규칙은 puzzle.js, 해의 길이는 weather.js가 맡는다. 값은 S.day.harvest에 남아 저장된다. */
const Joy=(()=>{
  // The player's side counts in threes and sevens: 137 to fill, 177 more each time, seven seconds of festival.
  // Cleared tiles to a root: the day's length and these numbers move together, or the night's balance does (docs/harvest-feast-2026-12-31.md).
  const NEED=77,MORE=177,LAST=7,KINDS=5,REST=5,MEALS=[.2,.45,.7],MEAL_SECONDS=3,DUSK=13,GIFT=3,PER_ROOT=7,LATER=16,EARLY=177,LAST_YIELD=[.8,.3];
  // The first basket of the day fills quickly and later ones take more, so slow hands still feed the camp.
  const root=h=>1/((h?.picked||0)<EARLY?PER_ROOT:LATER);
  // The first round of the sunset feast is the same for slow and quick hands and pays the most: roots for each herb it takes.
  const bounty=stage=>LAST_YIELD[stage.wave?1:0];
  const field=()=>S.phase==='prep'&&S.day?.stage==='harvest'&&S.day.harvest||null;
  /* 해넘이 잔치: the more herbs come in, the more lanterns light up over the field, and the more rounds the feast has. */
  const FEAST=[77,237,577,977,1777],SHOW=[[5],[7],[5,7],[5,7,7],[5,7,7,13],[7,7,13,17]];
  const lit=n=>FEAST.filter(k=>n>=k).length;
  // How many lanterns are lit, and how far the next one is.
  function feast(h=S.day?.harvest){const got=h?.picked||0,n=lit(got),a=FEAST[n-1]||0;return {n,of:FEAST.length,k:n<FEAST.length?(got-a)/(FEAST[n]-a):1,left:n<FEAST.length?Math.ceil(FEAST[n]-got):0};}
  const show=()=>{const n=feast().n;return {waves:SHOW[n],all:n===FEAST.length};};
  function begin(h){Object.assign(h,{picked:0,feast:0,joy:Plans.mod('joy')?NEED-1:0,joys:0,fever:0,served:0,merged:0,laps:0});plant(h);}
  function plant(h){h.grow=h.pool.slice(0,KINDS);h.sown=h.grow.slice();h.sproutAt=h.moves||0;}
  const need=h=>NEED+MORE*(h?.joys||0);
  const fever=()=>(field()?.fever||0)>0;
  const dusk=()=>{const h=field();return !!h&&h.work>0&&!fever()&&Weather.remaining()<=DUSK;};
  const coins=()=>dusk()?2:1;

  // A field from an older save has no list of its own and keeps growing all seven.
  function growing(){const h=S.day?.harvest,list=h?.grow?.filter(id=>h.pool?.includes(id));return list?.length>=4?list:h?.pool||Puzzle.keys;}
  // Once a herb is full, the next one waiting takes its place among the falling herbs.
  function sprout(){
    const h=field();if(!h?.grow||h.moves-h.sproutAt<REST)return '';
    const next=h.pool.find(id=>!h.sown.includes(id));if(!next)return '';
    const want=Dosing.fieldCost(Rx.materialCost(S.day.formula?.base||Rx.current())||{}).cost;
    const full=h.grow.find(id=>(S.inventory[id]||0)>=(want[id]||0));if(!full)return '';
    h.grow[h.grow.indexOf(full)]=next;h.sown.push(next);h.sproutAt=h.moves;
    return next;
  }
  // Hand play fills the drum twice as fast as the helper's.
  function fill(stage,automatic){
    const h=field();if(!h||h.closed)return false;
    h.picked=(h.picked||0)+stage.removed.length*(automatic?.5:1);
    const n=lit(h.picked);if(n>(h.feast||0)){h.feast=n;stage.lantern=n;}
    if(fever())return false;
    h.joy=(h.joy||0)+(stage.removed.length+3*stage.triggered.length+(stage.merged?14:0))*(automatic?.5:1);
    if(h.joy<need(h))return false;
    h.joy=0;h.joys=(h.joys||0)+1;h.fever=LAST;return true;
  }
  // The sun stands still while the festival lasts. Returns what is left of the step for the sun.
  function run(dt){
    const h=field();if(!(h?.fever>0))return dt;
    const used=Math.min(h.fever,dt);h.fever=h.fever-used<1e-9?0:h.fever-used;return dt-used;
  }
  // Three cascades in a row pay a bonus three times a day; with only five herbs growing they are common.
  function chainPay(){const h=field();if(!h||(h.chains||0)>=3)return false;h.chains=(h.chains||0)+1;return true;}
  // Three bowls a day, each once the sun has gone a little further.
  function mealDue(){const h=field();return !!h&&!h.closed&&h.work>0&&(h.served||0)<MEALS.length&&1-h.work/Math.max(1,h.base)>=MEALS[h.served||0];}
  function eat(n){
    const h=field();if(!h||h.closed||!(n>0))return 0;
    const seconds=MEAL_SECONDS*n;h.work+=seconds*Weather.dayspec(h.weather).rate;return seconds;
  }
  // The day's haul against the best one so far. Called once, on the way home.
  function record(){
    const h=S.day?.harvest;if(!h||h.haul!==undefined)return;
    h.haul=Object.values(h.byHerb||{}).reduce((n,v)=>n+Math.floor(v),0);
    const best=S.meta.fieldBest||0;h.newBest=best>0&&h.haul>best;S.meta.fieldBest=Math.max(best,h.haul);
  }
  const progress=()=>{const h=field();return h?(h.fever>0?h.fever/LAST:Math.min(1,(h.joy||0)/need(h))):0;};
  return {begin,feast,show,FEAST,plant,growing,sprout,fill,run,fever,dusk,coins,chainPay,mealDue,eat,record,need,progress,root,bounty,GIFT,DUSK,LAST};
})();

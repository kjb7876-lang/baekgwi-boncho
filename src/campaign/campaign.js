/* The atlas persists civic institutions while the existing run owns its troops, weather and purse. */
const Campaign = (() => {
  'use strict';
  const ports = ['qing','japan','ryukyu','vietnam'];
  const specimens = ['당귀','황련','인삼'];
  const supplyHerbs = [...new Set([...IngredientStock.core,'인삼','대추','천궁','숙지황','백작약','지모','맥문동'])];
  const missions = {
    soljae:    {wins:1, purified:1},
    ferry:     {wins:1, supply:[3,4], trades:1},
    pyeongyang:{wins:2, doses:1, purified:1},
    hwanghae:  {wins:2, supply:[5,8], purified:2},
    hanyang:   {wins:2, doses:2, supply:[6,12]},
    peninsula: {wins:3, trades:2, supply:[8,16]},
    qing:      {wins:2, trades:1, purified:1},
    japan:     {wins:2, doses:1, purified:1},
    ryukyu:    {wins:1, supply:[5,12], trades:1},
    vietnam:   {wins:1, supply:[5,12], doses:1},
    baekdu:    {wins:1, purified:2, supply:[8,18]}
  };
  const labels = {
    wins:'지켜 낸 밤', purified:'감별·정화한 약재', trades:'약재 거래를 성사시킨 장날',
    doses:'탕약·제제를 사용한 날', supply:'구휼 물자 인계'
  };
  const nodeById = new Map(CampaignBook.nodes.map(n => [n.id,n]));
  const progressKeys = Object.keys(labels);
  const count = n => Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  const blankProgress = () => ({wins:0,purified:0,trades:0,doses:0,supply:0});
  function pristineDawn() {
    const d=S.day;
    return !!(S.phase==='prep' && d?.stage==='intel' && !d.formula && !d.scoutConfirmed &&
      !d.catalogueCommission && !d.scoutExtra && !d.draft?.base && !d.draft?.guide && !Object.keys(d.scoutNotes||{}).length);
  }
  function init(restoring=false) {
    const existing=S.meta.campaign;
    if(!existing || existing.v!==1) {
      S.meta.campaign={v:1,node:'soljae',record:[],raw:{},progress:{},finished:false,armed:false};
      // An already-scouted save plays out the exact encounter that was on screen.
      if(restoring && S.day && !pristineDawn())S.day.campaignLegacy=true;
    }
    const c=S.meta.campaign;
    if(!nodeById.has(c.node))c.node='soljae';
    c.record=[...new Set((Array.isArray(c.record)?c.record:[]).filter(id=>nodeById.has(id)))];
    if(!c.raw || typeof c.raw!=='object')c.raw={};
    if(!c.progress || typeof c.progress!=='object')c.progress={};
    for(const id of specimens)c.raw[id]=Math.min(99,count(c.raw[id]));
    for(const [id,p] of Object.entries(c.progress)) {
      if(!nodeById.has(id) || !p || typeof p!=='object') { delete c.progress[id]; continue; }
      for(const k of progressKeys)p[k]=count(p[k]);
    }
    c.finished=c.record.includes('baekdu');
    c.armed=restoring && c.node==='baekdu' && !c.finished && c.armed===true;
    progress();
    Battlefields.init(restoring);
    // A night saved before 2026-12-25 still holds the last boss under the old name.
    for(const e of (restoring&&S.battle?.enemies)||[])if(e.campaignFinal){
      e.name='귀약당주';if(e.speaks)e.speaks=e.name;e.trait=CampaignEnemies.phases[e.phase||1].trait;
    }
    return c;
  }
  const state=()=>S?.meta?.campaign;
  const nodeId=()=>state()?.node||'soljae';
  const stageIndex=()=>nodeById.get(nodeId())?.scale??0;
  const stageId=()=>CampaignBook.scales[stageIndex()].id;
  const isJourneyDay=()=>S.day?.campaignLegacy!==true;
  const finalReady=()=>!!(state()?.armed && !state().finished && nodeId()==='baekdu' && isJourneyDay());
  const nodeWins=()=>count(state()?.progress?.[nodeId()]?.wins);
  const income=()=>Math.min(8,state()?.record?.length||0);
  const visitorBonus=()=>ports.filter(id=>state()?.record?.includes(id)).length*.015;
  const canWork=()=>!!(state() && S.phase==='prep' && ['intel','camp'].includes(S.day?.stage) && isJourneyDay());
  const canMove=()=>isJourneyDay() && pristineDawn();
  function progress(id=nodeId()) {
    const c=state();
    if(!c.progress[id])c.progress[id]=blankProgress();
    return c.progress[id];
  }
  function marks(){
    if(!S.day.campaign)S.day.campaign={};
    return S.day.campaign;
  }
  function requirements(id=nodeId()) {
    if(!missions[id])return [];
    const complete=state()?.record?.includes(id);
    const p=state()?.progress?.[id]||{};
    return [Battlefields.goal(id),...Object.entries(missions[id]).map(([key,value])=>{
      const need=key==='supply'?1:value;
      return {key,label:labels[key],have:complete?need:Math.min(need,count(p[key])),need};
    })];
  }
  function increment(key) {
    if(!state()||state().finished||state().record.includes(nodeId()))return;
    progress()[key]=Math.min(1000000,count(progress()[key])+1);
  }
  function onTrade() {
    if(!state() || !isJourneyDay() || !S.day || marks().trade || !['prep','combat'].includes(S.phase))return false;
    marks().trade=true;increment('trades');return true;
  }
  function onDose() {
    if(!state() || !isJourneyDay() || !S.day || marks().dose || !['camp','night'].includes(S.day.stage) ||
        !['prep','combat'].includes(S.phase))return false;
    marks().dose=true;increment('doses');return true;
  }
  function onKill(enemy) {
    if(!state()||!isJourneyDay()||S.phase!=='combat'||!enemy||enemy.tiny)return false;
    if(enemy.campaignFinal===true && finalReady()){marks().finalSlain=true;return true;}
    const herb=enemy.campaignHerb;
    if(!specimens.includes(herb))return false;
    const c=state();
    c.raw[herb]=Math.min(99,count(c.raw[herb])+1);
    return true;
  }
  function nextDelivery() {
    const c=state();
    if(!c?.record.length)return null;
    // Rotate among recovered routes; a full cabinet can accept the next available specialty.
    const start=count(c.deliveryCursor)%c.record.length;
    for(let i=0;i<c.record.length;i++){
      const index=(start+i)%c.record.length,n=nodeById.get(c.record[index]);
      if(n && IngredientStock.known(n.herb) && Economy.room(n.herb)>=1)
        return {nodeId:n.id,herb:n.herb,name:n.name,next:(index+1)%c.record.length};
    }
    return null;
  }
  function onWin() {
    if(!state()||!isJourneyDay()||S.phase!=='combat'||!S.day||marks().win)return 0;
    const m=marks(),bonus=income();
    m.win=true; m.income=bonus; S.gold+=bonus;
    const delivery=nextDelivery();
    if(delivery && Economy.add(delivery.herb,1)===1) {
      state().deliveryCursor=delivery.next;
      m.shipment={nodeId:delivery.nodeId,herb:delivery.herb,name:delivery.name};
    }
    increment('wins');
    Battlefields.win();
    if(finalReady() && m.finalSlain) {
      const c=state();c.record.push('baekdu');c.finished=true;c.armed=false;
      c.ending={day:S.wave,seed:S.seed};m.ending=true;
    }
    return bonus;
  }
  function eligibility(id) {
    const n=nodeById.get(id),c=state();
    return !!(n && c && !c.record.includes(id) && (n.prereqs||[]).every(req=>c.record.includes(req)));
  }
  function supplyQuote() {
    const id=nodeId(),[herbs,cash]=missions[id].supply||[0,0],done=!!progress().supply;
    // Keep one sealed batch. Manufactured extracts and animal/mineral materials are never silently donated.
    const stock=S.inventory||{},base=S.day?.formula?.base,reserved=base?Rx.materialCost(base,S):{};
    const offers=supplyHerbs.map((key,i)=>({id:key,qty:Math.max(0,count(stock[key])-count(reserved[key])),i}))
      .filter(r=>r.qty).sort((a,b)=>b.qty-a.qty||a.i-b.i);
    const haveHerbs=offers.reduce((n,r)=>n+r.qty,0),haveCash=count(S.gold);
    const lines=[];let needed=herbs;
    for(const row of offers){
      if(needed<=0)break;
      const qty=Math.min(needed,row.qty);
      lines.push({id:row.id,qty});needed-=qty;
    }
    return {herbs,cash,haveHerbs,haveCash,lines,done,can:!!herbs&&!done&&canWork()&&needed===0&&haveCash>=cash};
  }
  function sample(id) {
    const h=typeof StudyHerbs!=='undefined'?StudyHerbs[id]:null;
    const clue=id==='인삼'?'광저우에서 온 장부에는 봉인에 찍힌 이름이 「人蔘」으로 적혀 있다.':
      id==='당귀'?'감별 수기의 기원식물 학명은 Angelica gigas, 약용 부위는 '+(h?.part||'뿌리')+'다.':
      '감별 수기에 적힌 속명은 Coptis, 약용 부위는 '+(h?.part||'뿌리줄기')+'다.';
    const rotate=((S.seed>>>0)+Number(S.wave||1)+specimens.indexOf(id))%3;
    const options=specimens.slice(rotate).concat(specimens.slice(0,rotate));
    return {id,qty:count(state()?.raw?.[id]),room:Economy.room(id),clue,options,
      source:h?.refs?.[0]?.title||'광저우 표본 장부 · 게임 속 기록',sourceUrl:h?.refs?.[0]?.url||''};
  }
  function view() {
    const c=state()||init(),id=nodeId(),n=nodeById.get(id),goals=requirements();
    const met=goals.every(g=>g.have>=g.need),canAdvance=!c.finished&&!c.armed&&met&&canMove()&&!S.day.campaign?.chartered;
    const when=c.finished?'백두산 결전과 약방 복구를 마쳤습니다.':
      c.armed?'오늘 밤 귀약당주를 쓰러뜨린 뒤 성문을 지키세요.':
      !met?'이 거점의 과업을 마치면 다음 길이 열립니다.':
      (!canMove()||S.day.campaign?.chartered)?'다음 새벽, 정찰을 보내기 전에 출정할 수 있습니다.':'오늘 새벽 출정할 수 있습니다.';
    const stock=specimens.filter(k=>count(c.raw[k])>0).map(sample);
    const supply=supplyQuote(),routes=ports.map(key=>({id:key,name:nodeById.get(key).name,open:eligibility(key)&&canMove(),active:id===key,complete:c.record.includes(key)}));
    return {index:n.scale,id,nodeId:id,stageId:stageId(),finished:c.finished,settled:c.finished,
      requirements:goals,canAdvance,advanceLabel:id==='baekdu'?'귀약당주 결전 선포':ports.includes(id)?'이 항로 복구 확정':'거점 복구 · 다음 지역 진출',
      when,stock,supply,canWork:canWork(),canPurify:canWork()&&stock.some(row=>row.room>0),canSupply:supply.can,armed:c.armed,
      wards:c.record.length,seals:ports.filter(k=>c.record.includes(k)).length,bonusGold:income(),visitorBonus:visitorBonus(),shipment:nextDelivery(),
      record:[...c.record],regionStep:c.record.length,regionName:n.name,routes,ending:c.ending||null};
  }
  function feedback(message,changed) {
    if(changed){if(typeof refresh==='function')refresh();if(typeof saveGame==='function')saveGame();}
    if(typeof toast==='function')toast(message);
    return changed;
  }
  function act(action,id,answer) {
    if(!state())return false;
    const c=state(),current=nodeId();
    if(action==='purify') {
      if(!canWork() || !specimens.includes(id) || count(c.raw[id])<1)return false;
      if(answer!==id)return feedback('감별 기록과 일치하지 않습니다. 견본을 다시 대조하세요.',false);
      if(!Economy.room(id)||Economy.add(id,1)!==1)return feedback('약장이 가득 찼습니다. '+id+' 자리를 비우세요.',false);
      c.raw[id]--;increment('purified');
      return feedback(id+' 감별·정화 완료 · 약장 +1',true);
    }
    if(action==='supply') {
      const offer=supplyQuote();
      if(!offer.can)return false;
      S.gold-=offer.cash;
      for(const line of offer.lines)S.inventory[line.id]-=line.qty;
      progress().supply=1;
      return feedback('구휼 수레 출발 · 약재 '+offer.herbs+'개와 운임 '+offer.cash+'냥을 인계했습니다.',true);
    }
    if(action==='route') {
      if(!canMove()||!ports.includes(current)||!ports.includes(id)||current===id||!eligibility(id))return false;
      c.node=id;progress();
      return feedback(nodeById.get(id).name+'행으로 행선지를 바꿨습니다. 종전 거점의 실적은 보관합니다.',true);
    }
    if(action!=='advance'||!canMove()||S.day.campaign?.chartered||c.finished||c.armed||!requirements().every(g=>g.have>=g.need))return false;
    if(current==='baekdu') {
      c.armed=true;
      return feedback('백두산 결전 선포 · 오늘 밤 귀약당주의 계약을 끊으세요.',true);
    }
    if(c.record.includes(current))return false;
    c.record.push(current);
    const next=CampaignBook.nodes.find(n=>eligibility(n.id));
    if(!next){c.record.pop();return false;}
    c.node=next.id;progress();marks().chartered=true;
    return feedback(nodeById.get(current).name+' 복구 · '+next.name+'에 들어섰습니다.',true);
  }
  return {init,view,act,stageIndex,stageId,nodeId,nodeWins,finalReady,isJourneyDay,income,visitorBonus,
    goals:requirements,onKill,onWin,onTrade,onDose};
})();

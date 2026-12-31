/* Campaign encounters augment the existing wave plan; scout and battle request the same lead. */
const CampaignEnemies=(()=>{
  const herbs=['인삼','당귀','황련'];
  let places;
  const herbColors=['#c1a779','#ae7778','#b59b49'];
  const phases=[
    null,
    {label:'색동의 무당',rx:'산조인탕',trait:'방울 소리 · 시근귀 소환',color:'#cb7672'},
    {label:'악령의 계약',rx:'사물탕',trait:'계약 두 겹 · 축귀로 끊어 내세요',color:'#bc91b2'},
    {label:'재가 되는 노파',rx:'이중탕',trait:'끊어진 계약 · 검은 재의 한기',color:'#a8b8a9'}
  ];
  function active(){return typeof Campaign!=='undefined'&&!!S?.day&&Campaign.isJourneyDay();}
  function leadBoss(){return active()&&Campaign.finalReady();}
  function decorate(base,w,index,foes){
    if(!active()||S.day.number!==w)return base;
    if(!places)places=new Map(CampaignBook.nodes.map(n=>[n.id,n]));
    const node=Campaign.nodeId(),region=places.get(node);
    if(!index){
      if(leadBoss())return {...base,...phases[1],name:'백귀무당',boss:true,elite:false,key:'mudang',horn:25,campaignFinal:true};
      if(base.boss||!region||S.day.catalogueCommission||!region.rx&&(w<3||!region.boss))return base;
      // Keep the lead committed for this day even after its commander is defeated.
      const marked=S.meta.commanderRecord?.[node]||0;
      if(marked&&marked!==w&&w%3!==0)return base;
      // Two kinds of leader: one that is fought with its own formula, and the ghost of the region's story, met with tonight's.
      if(!region.rx){
        const herb=herbs.find(h=>region.boss.startsWith(h));
        return {...base,name:region.boss,elite:true,campaignFamily:region.ghost,commanderNode:node,...(herb?{campaignHerb:herb,horn:26+herbs.indexOf(herb)}:{horn:region.ghost==='시근귀'?30:29})};
      }
      const source=foes.find(f=>f.rx===region.rx);
      return {...(source||base),name:region.boss,elite:true,campaignFamily:'간부귀',commanderNode:node};
    }
    if(index%3===1){
      const k=(Math.floor(index/3)+(w-1)+(node==='soljae'?1:0))%herbs.length,h=herbs[k];
      return {...base,name:h+' 귀약수',campaignFamily:'귀약수',campaignHerb:h,
        trait:'빙의된 약재 · 퇴치 후 '+h+' 감별 표본',color:herbColors[k],horn:26+k};
    }
    if(index%3===2){
      if(Campaign.stageIndex()>=3&&index%6===5)
        return {...base,name:'뿌리 융합귀',campaignFamily:'융합귀',key:'split',trait:'얽힌 귀약 뿌리 · 처치 시 분열',horn:29};
      return {...base,name:'시근귀',campaignFamily:'시근귀',key:'fast',trait:'빠르게 달려드는 뿌리 시귀',horn:30};
    }
    return base;
  }
  function phase(e,n){
    const p=phases[n];
    e.phase=n;e.rx=p.rx;e.rxs=[p.rx];e.trait=p.trait;e.color=p.color;e.secondaryKey=n===3?'frost':'';
    e.channel=0;e.breakHits=0;e.cool=.4;e.skillClock=1.25;
    if(n===2)e.seals=2;
    if(n===3)e.shield=0;
    return p.label;
  }
  function floor(e){
    return e.phase===1?e.maxHp*.68:e.phase===2?e.maxHp*.34:0;
  }
  function nextPhase(e){
    if(e.phase===1&&e.hp<=e.maxHp*.68+1e-7)return 2;
    if(e.phase===2&&e.seals===0&&e.hp<=e.maxHp*.34+1e-7)return 3;
    return 0;
  }

  /* Ink silhouettes use the scale, shadows and HP bars of their normal battlefield actors. */
  function enemyArt(g,e,t,p,l,oval){
    const phase=e.phase||1;
    if(e.campaignFinal){
      const faded=phase===3,skin=faded?'#a8a18c':'#e2c4a1';
      g.save();if(faded){g.translate(-2,-1);g.rotate(-.16);g.scale(.91,.85);}
      // A wide chima, short jeogori, striped sleeves, hanging bells and a folded ritual fan.
      p(g,'M-7 -32Q-15 -28 -16 -15Q-20 -4 -27 0Q-6 4 21 -2Q16 -8 13 -19Q8 -32 4 -33Z',faded?'#575851':'#754953','#252c29',1.4);
      p(g,'M-2 -29Q-11 -10 -17 -2L-9 -2Q-2 -16 1 -29M5 -27Q5 -12 12 -3',null,faded?'#8b8e80':'#a46b69',1);
      p(g,'M-6 -45Q-10 -42 -11 -38L-18 -30L-14 -25L-3 -31L6 -32L18 -38L15 -43L6 -40L1 -46Z',faded?'#8d8d78':'#cf9764','#343630',1.2);
      const sleeves=faded?['#767a6a','#9c9b85','#66695d']:['#698d98','#d5b45c','#af6261'];
      for(let i=0;i<3;i++){p(g,'M-10 -39l-2 2 6 5 2 -2Z',sleeves[i]);g.translate(-1.6,1.7);}
      g.translate(4.8,-5.1);
      l(g,[[-4,-42],[2,-35],[6,-39]],'#ddcea9',1.35);l(g,[[2,-35],[6,-33],[4,-26]],'#5b6f64',1.6);
      p(g,'M-9 -48Q-12 -57 -3 -61Q7 -64 11 -56L9 -44L5 -40L-5 -44Z','#292e2d','#202724',1);
      oval(g,0,-49,6.9,8,skin,-.15);p(g,'M-8 -50Q-4 -54 -1 -58Q4 -54 9 -53Q8 -62 0 -61Q-8 -61 -8 -50Z',faded?'#777972':'#262c2b');
      l(g,[[-5,-49],[-3,-50]],'#4c4640',.9);l(g,[[1,-50],[3,-50]],'#4c4640',.9);
      l(g,[[-2,-44],[1,-44]],faded?'#635e54':'#8f5c58',.8);
      if(faded){l(g,[[-6,-47],[-3,-46],[-5,-44]],'#716d60',.9);l(g,[[2,-49],[4,-47],[2,-45]],'#716d60',.8);l(g,[[15,-35],[18,-26],[16,1]],'#a19675',1.8);}
      else{
        p(g,'M7 -58q4 -7 7 -5l-2 4 6 1 -4 3Z','#af6b56','#3c3b33',.9);
        p(g,'M-16 -33l-11 -12q4 -5 9 -4q5 0 8 4Z','#c8a967','#6c5e44',1);
        l(g,[[-16,-33],[-23,-44]],'#867451',.8);l(g,[[-16,-33],[-17,-46]],'#867451',.8);
        for(let j=0;j<3;j++){const y=-33+j*3;oval(g,17+j*.9,y,1.25,1.4,'#d9c080');}
      }
      g.restore();return true;
    }
    if(e.campaignFamily==='귀약수'){
      const k=herbs.indexOf(e.campaignHerb),col=e.color,tilt=Math.sin(t*4+(e.id||0))*.09;
      g.save();g.rotate(tilt);
      if(k===0){
        p(g,'M-9 -32Q-9 -41 -2 -42q9 -2 12 7q4 6 -1 12l-2 7 8 11 -7 -4 -6 -7 -4 6 -8 11 -5 2 7 -15 -1 -8 -12 5 9 -9Z',col,'#484335',1.4);
        p(g,'M-2 -40q-5 -10 -16 -10 6 9 15 10q3 -15 15 -17 -1 10 -14 16Z','#638360','#344b3c',1.3);
        oval(g,-3,-45,2.6,2.8,'#bb7362');oval(g,1,-47,2.2,2.5,'#ba6c59');
      }else if(k===1){
        p(g,'M-7 -28q-5 -13 1 -16 8 -4 12 6l-3 11 3 10 11 14 -8 -4 -11 -12 -9 17 -5 3 3 -14 -9 5 9 -12Z',col,'#483e36',1.4);
        for(const x of [-12,0,11]){l(g,[[0,-39],[x,-49],[x-2,-53]],'#637b5b',1.5);oval(g,x-2,-53,6,2.5,'#dcc0ae',-.18);}
      }else{
        p(g,'M-6 -32q-6 -8 -1 -13l7 6 9 -4 1 10 -6 8 3 8 9 10 -7 -3 -9 -9 -3 14 -7 7 3 -17 -10 4 8 -10Z',col,'#4d4530',1.5);
        p(g,'M-1 -39q-12 -8 -14 -16 9 1 15 10 0 -14 7 -17 2 10 -5 18 10 -10 16 -8 -6 11 -17 13Z','#566f51','#394937',1.1);
      }
      l(g,[[-7,-30],[-4,-29]],'#352f28',1.7);l(g,[[0,-30],[3,-31]],'#352f28',1.7);g.restore();return true;
    }
    if(e.campaignFamily==='시근귀'||e.campaignFamily==='융합귀'){
      const fused=e.campaignFamily==='융합귀';
      p(g,'M-7 -34q6 -9 14 -4l7 12 11 7 -10 -2 1 13 -8 -5 -3 -9 -4 12 -8 7 4 -13 -10 11 -9 2 12 -15 2 -10 -11 4 -3 -4 12 -7Z',fused?'#555147':'#565d50','#2d332d',1.5);
      oval(g,0,-41,7,8,'#b9af92',-.28);l(g,[[-6,-42],[-2,-40],[3,-43]],'#523c36',1.8);
      if(fused){oval(g,10,-35,6,7,'#a19480',.27);l(g,[[6,-35],[10,-36],[12,-34]],'#53423b',1.4);}
      for(const i of [-1,1])p(g,i>0?'M3 -34q10 -1 16 -11l-3 11 9 -5 -9 8 -8 3Z':'M-5 -30q-14 -7 -17 -19l1 12 -8 -5 8 9 12 7Z','#696951','#393b31',1);
      return true;
    }
    return false;
  }
  function contractArt(g,e,p,l){
    for(let i=0;i<(e.seals||0);i++){
      const y=-20-i*11;
      l(g,[[-25,y],[0,y+3],[25,y-3]],'#d9add0',1.8);
      p(g,'M-2 -3l3 -2 3 3 -4 4Z','#dabcdb');
    }
  }
  function pastorArt(g,t,p,l,oval,lit){
    g.save();g.translate(156,235);g.scale(.88,.88);oval(g,0,1,16,3,'rgba(22,28,23,.38)');
    if(!CombatSprites.draw(g,'pastor',60)){
      p(g,'M-4 -31q-8 3 -8 14l-5 15q11 5 22 1L3 -18l8 -4 -2 -3 -8 2Z','#444c47','#28332d',1);
      p(g,'M-5 -30l5 2 5 -4 -3 13 -5 -1Z','#817d68');oval(g,-2,-38,6.6,7.6,'#c3a082',-.1);
      p(g,'M-10 -41q1 -12 11 -9l4 9 6 2 -1 3 -22 -1 -4 -3Z','#373e39','#2c332d',1);
      p(g,'M3 -22l7 -5 6 3 -1 8 -7 2 -5 -2Z','#876d50','#3c4238',1);l(g,[[5,-22],[9,-20],[14,-22]],'#e5dbb8',1);
    }
    if(lit)for(const [r,c] of [[13,'rgba(255,224,150,.16)'],[8,'rgba(255,232,170,.24)'],[4,'rgba(255,246,214,.5)']])oval(g,16,-44,r,r,c);
    g.restore();
  }
  function missionaryArt(g,p,l,oval){
    g.save();g.scale(.88,.88);oval(g,0,1,16,3,'rgba(22,28,23,.38)');
    if(!CombatSprites.draw(g,'missionary',60)){
      p(g,'M-4 -31q-8 3 -8 14l-5 15q11 5 22 1L3 -18l8 -4 -2 -3 -8 2Z','#8f7350','#28332d',1);
      oval(g,-2,-38,6.6,7.6,'#d3ab86',-.1);p(g,'M-10 -41q1 -12 11 -9l4 9 6 2 -1 3 -22 -1 -4 -3Z','#5b4a3a','#2c332d',1);
      p(g,'M12 -26h7v10h-7Z','#ffe28c','#3c4238',1);
    }
    g.restore();
  }
  return {active,leadBoss,decorate,phase,phases,floor,nextPhase,enemyArt,contractArt,pastorArt,missionaryArt};
})();

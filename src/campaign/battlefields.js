/* Forty-four authored battle scenarios. Medicine data and climate RNG are independent. */
const Battlefields=(()=>{
  const terrain={
    levee:{name:'밭둑',tip:'표시된 길의 적 이동속도 −18%',ink:'#bdba76'},
    wall:{name:'낮은 담장',tip:'표시된 행의 아군 받는 피해 −16%',ink:'#b8bab0'},
    ridge:{name:'사격 고지',tip:'표시된 행의 포수 사거리 +18%',ink:'#d4bb83'},
    mist:{name:'짙은 지형 안개',tip:'표시된 행의 아군 사거리 −10% · 적 이동속도 −12%',ink:'#9dc5c1'},
    garden:{name:'구휼 약원',tip:'표시된 행의 살아 있는 아군 체력 초당 1 회복',ink:'#a9c583'},
    stones:{name:'단단한 돌길',tip:'표시된 길의 적 이동속도 +10% · 아군 공격력 +10%',ink:'#cbb299'},
    seal:{name:'등불 자리',tip:'표시된 행의 등불군관 공격력 +20%',ink:'#c7a8c1'},
    bridge:{name:'좁은 진입로',tip:'첫 공세가 표시된 길로 집중 · 그 길의 적 이동속도 −10%',ink:'#bca980'}
  };
  const traitNames={fast:'빠른 선발대',armor:'갑주 주술귀',ranged:'원거리 주술귀',ward:'보호막 주술귀',regen:'재생 주술귀',siege:'성문 추격귀',split:'분열 주술귀',aura:'군세 강화귀'};
  const approachNames={march:'세 갈래 순차 진입',pincer:'위·아래 협공',ambush:'중간 공세 근거리 매복',bridge:'한 길에 선봉 집중'};
  // name / terrain / affected lane / reinforcement trait / approach / vignette
  const rows={
    soljae:[['약방 앞길','wall',1,'fast','march','등불을 보고 몰려든 피란민들 앞에 첫 파수를 세운다.'],['약초밭 둑','levee',2,'regen','bridge','약초꾼들이 밭둑을 돋워 빙의된 뿌리의 길목을 막아선다.'],['버려진 장터','mist',0,'ranged','ambush','굳게 닫힌 좌판 사이로 무언가 약포를 질질 끄는 소리가 새어 나온다.'],['관아 담장','wall',0,'armor','pincer','주인 잃은 관아의 인장을 되찾고, 고을 사람들이 함께 설 파수를 세운다.']],
    ferry:[['세 마을 선착장','bridge',1,'fast','bridge','귀약을 실어 나르던 나룻배를 강가에서 붙잡는다.'],['대숲 마을','ridge',0,'ranged','pincer','대숲 너머 언덕에 포수를 올려 마을 뒤편을 지킨다.'],['끊긴 부교','bridge',2,'siege','ambush','부러져 내려앉은 부교 끝으로 시근귀가 기어오른다.'],['나루 곡물창','wall',2,'armor','pincer','구휼선의 곡물창을 지켜 내고 세 마을을 잇는 뱃길을 연다.']],
    pyeongyang:[['대동강 피란터','garden',1,'regen','march','강변 천막에 구휼약을 돌리며 피란 행렬을 지킨다.'],['버드나무 둑길','levee',0,'fast','bridge','버드나무 뿌리에 걸려 있던 귀약 상자를 건져 올린다.'],['성 밖 약전거리','mist',2,'ranged','ambush','의원들의 장부가 나뒹구는 골목 어귀에 주술귀가 도사리고 있다.'],['평양 성문','ridge',1,'armor','pincer','성문 아래 네 약방이 어깨를 맞대고 공동 방어선을 세운다.']],
    hwanghae:[['해주 소금길','stones',2,'fast','march','염부의 수레 틈에 섞여 붉은 실이 묶인 약포가 이동한다.'],['갈대 습지','levee',1,'split','pincer','갈대 사이로 얽힌 뿌리가 갈래를 쳐 다른 길목을 노린다.'],['붉은 실 역참','mist',0,'aura','ambush','버려진 역참의 붉은 매듭 속에서 귀약당의 표식을 찾아낸다.'],['감영 돌담','wall',1,'ward','bridge','감영의 인수표를 지켜 내고 한양으로 보낼 증좌를 확보한다.']],
    hanyang:[['서대문 밖','ridge',2,'siege','bridge','서대문 밖 파수대가 뿔뿔이 흩어진 구휼꾼들을 불러 모은다.'],['활인서 구휼마당','garden',0,'regen','march','빈 침상에서 흘러나오는 불길한 목소리를 잠재운다.'],['폐쇄된 약령시','mist',1,'ranged','pincer','문 닫힌 약령시의 좁은 골목을 구역별로 나누어 지킨다.'],['약방 연합전각','seal',1,'aura','ambush','공동 인장에 손도장을 찍는 동안 연합전각의 밤을 막아 낸다.']],
    peninsula:[['고갯마루 역참','ridge',0,'ranged','march','끊겼던 산길 역마편을 붙잡아 고을 사이의 소식을 잇는다.'],['곡창 둑길','levee',2,'siege','bridge','구휼 곡창으로 이어지는 둑길에 병사를 세워 길목을 틀어막는다.'],['서해 봉수대','stones',0,'fast','ambush','꺼져 있던 봉수에 불을 지펴 바닷가 수송선을 부른다.'],['팔도 관도','wall',2,'armor','march','팔도의 약재 수레가 모이는 큰길을 지켜 해외 장부를 손에 넣는다.']],
    qing:[['운하 약재창','bridge',0,'siege','bridge','운하를 타고 들어온 약포를 창고 문 앞에서 일일이 검수한다.'],['북경 약시','stones',1,'ward','pincer','약재상들이 건넨 장부를 품고 붐비는 북경 약시를 헤쳐 나간다.'],['사천 잔도','ridge',2,'ranged','ambush','가파른 벼랑 잔도 위에서 쏟아지는 주술귀의 사격을 끊어 낸다.'],['귀약 밀매창','seal',0,'split','march','창고를 휘감은 뿌리를 베어 내고 동방 항로의 증표를 되찾는다.']],
    japan:[['에도 수로','bridge',2,'fast','bridge','에도 수로에 떠 있던 상자에서 조선의 것과 똑같은 귀약 인장이 나온다.'],['삼나무 고개','mist',0,'ranged','pincer','짙은 삼나무 그늘에 몸을 숨긴 적을 가까이 끌어들여 베어 낸다.'],['교토 의가 골목','wall',1,'armor','ambush','의가가 지켜 온 의서를 보호하며 인장의 문양을 대조한다.'],['의가 약초정원','garden',2,'regen','march','오염된 약원을 정화하고 류큐로 가는 소개장을 받아 든다.']],
    ryukyu:[['산호빛 선착장','bridge',1,'siege','bridge','산호빛 바다에서 돌아온 선원들이 불길한 검은 약포를 내려놓는다.'],['류큐 돌담 마을','wall',0,'armor','march','좁은 돌담길의 갈림목을 나누어 맡아 피란민을 지킨다.'],['반얀나무 길','mist',2,'split','ambush','굵은 나무의 공기뿌리와 귀약의 뿌리를 가려내며 길을 연다.'],['해상 약방','ridge',1,'ranged','pincer','바닷길 끝자락의 약방을 지켜 내고 다음 항로의 증표를 얻는다.']],
    vietnam:[['회안 포구','stones',0,'fast','pincer','하역장 바닥에 여러 나라에서 몰려든 약포가 산더미처럼 쌓여 있다.'],['등불 골목','wall',2,'aura','ambush','꺼져 가는 등불 너머에서 귀물들을 부추기는 기척이 스며 나온다.'],['남방 약초원','garden',1,'regen','pincer','정화를 마친 남방 약초원의 약재를 구휼대에 인계한다.'],['석회암 협곡','ridge',0,'ward','bridge','가파른 협곡을 막아 낸 끝에, 네 증표가 가리키는 백두산의 길을 손에 넣는다.']],
    baekdu:[['자작나무 숲','mist',1,'ranged','ambush','하얀 나무줄기마다 죽은 이들의 이름이 빼곡히 매달려 바람에 흔들린다.'],['흑요석 골짜기','stones',2,'armor','bridge','검은 돌 틈을 타고 흘러내리는 귀약의 뿌리를 거슬러 오른다.'],['무너진 누각','seal',0,'aura','ambush','쓰러진 문을 일으켜 세운 뒤, 세 사람은 등불 하나를 사이에 두고 말없이 결전의 밤을 기다린다.'],['백두산 무당터','seal',1,'split','pincer','색동저고리의 여인이 계약의 이름들을 허공에 펼친다. 백귀무당을 쓰러뜨리고 이 마지막 밤을 지켜 내야 한다.']]
  };
  const existing={'soljae-1':'rural','ferry-1':'coast','pyeongyang-4':'fortress','baekdu-4':'baekdu'};
  const all=Object.entries(rows).flatMap(([node,list])=>list.map((r,i)=>({id:node+'-'+(i+1),node,index:i,name:r[0],terrain:r[1],lane:r[2],trait:r[3],approach:r[4],story:r[5],art:existing[node+'-'+(i+1)]||node+'-'+(i+1)})));
  const byId=new Map(all.map(f=>[f.id,f]));
  const c=()=>S?.meta?.campaign;
  const clamp=n=>Math.max(0,Math.min(4,Math.floor(Number(n)||0)));
  const list=node=>all.filter(f=>f.node===node);
  function init(restoring){
    const ledger=c();if(!ledger)return;
    const migrate=ledger.fieldsVersion!==1;
    if(migrate){ledger.fields={};ledger.fieldsVersion=1;
      for(const n of CampaignBook.nodes)ledger.fields[n.id]=ledger.record.includes(n.id)?4:Math.min(n.id==='baekdu'?3:4,clamp(ledger.progress[n.id]?.wins));
      if(ledger.armed)ledger.fields.baekdu=3;
      if(restoring&&S.day&&(S.phase!=='prep'||S.day.stage!=='intel'||S.day.formula||S.day.scoutConfirmed||S.day.draft?.base))S.day.fieldLegacy=true;
    }
    if(!ledger.fields||typeof ledger.fields!=='object')ledger.fields={};
    for(const n of CampaignBook.nodes)ledger.fields[n.id]=ledger.record.includes(n.id)?4:clamp(ledger.fields[n.id]);
  }
  const cleared=node=>clamp(c()?.fields?.[node]);
  const total=()=>CampaignBook.nodes.reduce((s,n)=>s+cleared(n.id),0);
  function current(){
    const saved=S.phase==='combat'||S.phase==='loss'?byId.get(S.battle?.fieldId):null;
    return saved||list(Campaign.nodeId())[Math.min(3,cleared(Campaign.nodeId()))]||all[0];
  }
  const active=()=>Campaign.isJourneyDay()&&S.day?.fieldLegacy!==true;
  function goal(node){const need=node==='baekdu'?3:4;return {key:'fields',label:'전장 돌파',have:Math.min(need,cleared(node)),need};}
  function win(){
    if(!active())return false;
    const f=byId.get(S.battle?.fieldId),node=Campaign.nodeId();
    if(!f||f.node!==node||cleared(node)!==f.index)return false;
    if(node==='baekdu'&&f.index===3&&!S.day.campaign?.finalSlain)return false;
    c().fields[node]=f.index+1;S.day.campaign.fieldCleared=f.id;return true;
  }
  function plan(events){
    if(!active())return events;const f=current();
    return events.map((e,i)=>{const v={...e};
      if(f.approach==='bridge'&&e.group===0)v.lane=f.lane;
      else if(f.approach==='pincer')v.lane=e.group===1?2:e.group===0?0:(i%3);
      else v.lane=(e.lane+f.lane)%3;
      if(f.approach==='ambush'&&(e.near||e.group===1)){v.near=true;v.x=Math.max(475,v.x-38);}
      if(f.approach==='march'&&(e.near||e.group===1)){v.near=false;v.x=Math.max(644,v.x);}
      return v;
    });
  }
  function decorate(spec,w,index){
    if(!active()||S.day?.number!==w)return spec;
    const f=current();
    if(index===0&&f.index===3&&!spec.boss)return {...spec,elite:true,trait:spec.trait+' · 거점 최종 수비대'};
    if(index>0&&index%4===0)return {...spec,fieldTrait:f.trait,trait:spec.trait+' · '+traitNames[f.trait]};
    return spec;
  }
  function bonus(u){
    const f=current(),hit=active()&&u.slot>=0&&u.slot<9&&Math.floor(u.slot/3)===f.lane;
    const gun=['gunner','marksman','cannon','hunter'].includes(u.type);
    return {damage:hit&&f.terrain==='stones'?1.10:hit&&f.terrain==='seal'&&u.type==='exorcist'?1.20:1,
      incoming:hit&&f.terrain==='wall'?.84:1,range:hit&&f.terrain==='ridge'&&gun?1.18:hit&&f.terrain==='mist'?.90:1};
  }
  function pace(e){
    const f=current();if(!active()||Math.max(0,Math.min(2,Math.round((e.y-210)/47)))!==f.lane)return 1;
    return {levee:.82,mist:.88,stones:1.10,bridge:.90}[f.terrain]||1;
  }
  function step(dt){
    if(!active()||current().terrain!=='garden')return;
    const lane=current().lane;
    for(const u of S.units)if(u.slot>=0&&u.slot<9&&Math.floor(u.slot/3)===lane&&u.hp>0&&!(u._blank>0))u.hp=Math.min(Roster.stats(u).hp,u.hp+dt);
  }
  function summary(f=current()){const t=terrain[f.terrain];return ['윗길','가운뎃길','아랫길'][f.lane]+' · '+t.tip+' / '+approachNames[f.approach]+' / '+traitNames[f.trait];}
  // The tall night sees the ground from above: the same terrain, laid as objects on the lane instead of a painted band.
  function relief(g,p,l,row,k,right){
    if(!active())return;
    const f=current(),col=terrain[f.terrain].ink,y=row+4,seats=[0,1,2].map(i=>202+i*80+f.lane*15);
    const block=(x,yy,w,h,tone,top)=>{
      g.fillStyle='rgba(6,10,10,.45)';g.beginPath();g.ellipse(x+3*k,yy+2*k,w*.62,h*.42,0,0,Math.PI*2);g.fill();
      p(g,'M'+(x-w/2)+' '+yy+'l'+(w*.06)+' '+(-h)+'h'+(w*.88)+'l'+(w*.06)+' '+h+'Z',tone,'#141b19',1.1);
      p(g,'M'+(x-w/2+w*.06)+' '+(yy-h)+'l'+(w*.08)+' '+(-h*.45)+'h'+(w*.72)+'l'+(w*.08)+' '+(h*.45)+'Z',top,'#141b19',1);
    };
    g.save();g.lineCap='round';
    if(f.terrain==='wall'||f.terrain==='ridge'){
      // A knee-high heap of field stones in front of each post.
      const stone=(x,yy,r,tone)=>{
        g.fillStyle='#161c1a';g.beginPath();g.ellipse(x,yy,r+1.1,r*.74+1.1,-.12,0,Math.PI*2);g.fill();
        g.fillStyle=tone;g.beginPath();g.ellipse(x,yy,r,r*.74,-.12,0,Math.PI*2);g.fill();
        g.fillStyle='rgba(236,228,200,.3)';g.beginPath();g.ellipse(x-r*.22,yy-r*.3,r*.55,r*.25,-.2,0,Math.PI*2);g.fill();
      };
      for(const x of seats){
        const sx=x+31*k;g.fillStyle='rgba(5,9,9,.5)';g.beginPath();g.ellipse(sx+2*k,y+11*k,17*k,6*k,0,0,Math.PI*2);g.fill();
        for(const [dx,dy,r,tone] of [[2,-7,5.5,'#6a6d62'],[-5,0,6.4,'#7d7c6c'],[6,1,6,'#727468'],[-9,8,6.2,'#6f7064'],[1,8,7.2,'#8a8774'],[10,9,5.6,'#777767']])stone(sx+dx*k,y+dy*k,r*k,tone);
      }
    }else if(f.terrain==='stones'){
      for(let i=0;i<9;i++){const x=446+i*52+Math.sin(i*4.1)*9;if(x>right+40)break;block(x,y+Math.sin(i*2.7)*9*k,(18+i%3*5)*k,(4+i%2*2)*k,'#5f6258','#85877a');}
    }else if(f.terrain==='bridge'){
      g.globalAlpha=.75;for(let x=440;x<right+320;x+=17){p(g,'M'+x+' '+(y-17*k)+'l9 0 -5 '+(34*k)+'-9 0Z',(x/17|0)%2?'#5b4a33':'#6a573c','#1d1710',1);}
      l(g,[[438,y-19*k],[right+320,y-19*k]],'#87704a',3*k);l(g,[[430,y+18*k],[right+320,y+18*k]],'#9b8156',3.6*k);
    }else if(f.terrain==='levee'){
      for(let x=428;x<right+320;x+=34)p(g,'M'+(x-17)+' '+(y+20*k)+'q3 '+(-13*k)+' 17 '+(-13*k)+' 14 0 17 '+(13*k)+'Z',(x/34|0)%2?'#8a7a55':'#9a8960','#241e12',1.1);
    }else if(f.terrain==='garden'){
      for(const x of seats)for(let j=0;j<3;j++){const gx=x+(24+j*9)*k,gy=y+(j-1)*10*k;l(g,[[gx,gy],[gx,gy-9*k]],'#54703f',1.6*k);p(g,'M'+gx+' '+(gy-3*k)+'q'+(-8*k)+' '+(-3*k)+' '+(-8*k)+' '+(-10*k)+' '+(8*k)+' 0 '+(8*k)+' '+(9*k)+'q0 '+(-9*k)+' '+(8*k)+' '+(-9*k)+' 0 '+(7*k)+' '+(-8*k)+' '+(10*k)+'Z','#7f9c56','#26331d',.9);}
    }else if(f.terrain==='seal'){
      g.strokeStyle=col;g.lineWidth=1.6;
      // A paper lantern on a post lights each place, in a pool of its own light.
      for(const x of [430,560]){g.globalAlpha=1;for(const [r,a] of [[30,.1],[21,.13],[12,.16]]){g.fillStyle='rgba(255,214,130,'+a+')';g.beginPath();g.ellipse(x,y+8*k,r*k,r*.4*k,0,0,Math.PI*2);g.fill();}
        l(g,[[x,y+8*k],[x,y-24*k],[x+8*k,y-24*k]],'#1d1710',4.6*k);l(g,[[x,y+8*k],[x,y-24*k],[x+8*k,y-24*k]],'#a98a5c',2.4*k);
        p(g,'M'+(x+4*k)+' '+(y-21*k)+'h'+8*k+'l'+1.4*k+' '+5*k+' '+(-1.4*k)+' '+5*k+'h'+(-8*k)+'l'+(-1.4*k)+' '+(-5*k)+'Z','#ffdf94','#1d1710',1.3*k);}
    }else{
      g.globalAlpha=.4;for(let i=0;i<7;i++){const x=300+i*62;l(g,[[x,y-6*k],[x+26,y-8*k]],col,2);l(g,[[x+14,y+9*k],[x+44,y+8*k]],col,1.6);}
    }
    g.restore();
  }
  function paint(g,p,l){
    if(!active())return;const f=current(),y=210+f.lane*47,col=terrain[f.terrain].ink;
    g.save();g.globalAlpha=.26;
    p(g,'M180 '+(y+15)+'L880 '+(y+5)+'v14L180 '+(y+29)+'Z',col);
    g.globalAlpha=.65;
    if(['wall','ridge'].includes(f.terrain)){
      for(let i=0;i<3;i++){const x=199+i*80+f.lane*15;
        p(g,'M'+(x-23)+' '+(y+17)+'l43 -2 2 6 -43 2Z',col,'#34483e',1);}
    }else if(f.terrain==='bridge'){
      for(let x=490;x<890;x+=20)l(g,[[x,y+9],[x-3,y+26]],col,2);
      l(g,[[475,y+4],[894,y-2]],col,2);l(g,[[475,y+30],[894,y+24]],col,2);
    }else if(f.terrain==='levee'){
      for(let x=470;x<890;x+=36)p(g,'M'+x+' '+(y+18)+'q14 -10 28 -1',null,col,2.4);
    }else if(f.terrain==='garden'){
      for(let x=205;x<430;x+=26){l(g,[[x,y+22],[x,y+13]],col,1.6);p(g,'M'+x+' '+(y+19)+'q-9 -8 -7 -9 7 1 7 9q3 -10 8 -10 -1 7 -8 10Z',col);}
    }else if(f.terrain==='seal'){
      for(const x of [270,550,810]){l(g,[[x,y+27],[x,y+3],[x+8,y+3]],col,2.2);p(g,'M'+(x+4)+' '+(y+6)+'h8l1.4 5 -1.4 5h-8l-1.4 -5Z',col);}
    }else if(f.terrain==='stones'){
      for(let x=480;x<890;x+=38)p(g,'M'+x+' '+(y+9)+'l22 -1 5 8 -26 2Z',col);
    }else l(g,[[185,y+9],[880,y+1]],col,2.4);
    g.restore();
  }
  return {all,list,current,init,cleared,total,goal,win,plan,decorate,bonus,pace,step,summary,paint,relief,active,terrain,approachNames,traitNames};
})();

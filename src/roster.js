const Roster = (() => {
  'use strict';
  const H = {
    gunner:    {name:'조총수',    tags:['포수','군관'],       atk:14, hp:102, def:3, range:530, period:1.13, ability:'화승 일격',    desc:'목표 하나를 차분히 겨눠 꾸준히 쏜다.', color:'#50756d', hat:'brim', price:12},
    marksman:  {name:'명포수',    tags:['포수','수렵','등불'], atk:21, hp:82, def:2, range:670, period:1.62, ability:'천보 장사격',   desc:'긴 사거리로 멀리 있는 적까지 정확히 노린다.', color:'#68768b', hat:'brim', price:16},
    cannon:    {name:'화포장',    tags:['화포','포수','군관'], atk:20, hp:110, def:4, range:480, period:1.96, ability:'화포 일제격',   desc:'탄착 지점 일대에 묵직한 광역 피해를 퍼붓는다.', color:'#98634d', hat:'helm', price:16},
    hunter:    {name:'산포수',    tags:['포수','수렵','화포'], atk:10, hp:102, def:3, range:375, period:1.15, ability:'산짐승 사냥',   desc:'여러 목표를 고르게 나누어 사격한다.', color:'#8c7952', hat:'fur', price:14},
    guard:     {name:'별무사',    tags:['군관','등불'],       atk:13, hp:172, def:8, range:110, period:0.93, ability:'철벽 저지',    desc:'다가오는 적의 앞길을 막아 아군이 쏠 시간을 번다.', color:'#647e8c', hat:'helm', price:13},
    swordsman: {name:'환도무사',  tags:['군관','수렵','등불'], atk:15, hp:132, def:5, range:105, period:0.82, ability:'환도 베기',    desc:'가까이 몰려든 적들을 한칼에 베어 넘긴다.', color:'#8d5554', hat:'head', price:15},
    healer:    {name:'의원',     tags:['의술','등불'],       atk:9,  hp:92, def:2, range:440, period:1.28, ability:'약향 치유',    desc:'맥을 짚고 약을 달여 다친 아군의 기운을 되돌린다.', color:'#71835a', hat:'wrap', price:14},
    exorcist:  {name:'등불군관',  tags:['등불','의술','군관'], atk:17, hp:116, def:4, range:535, period:1.32, ability:'등불 비추기',    desc:'환한 등불 빛으로 주술귀를 태워 타격한다.', color:'#957349', hat:'official', price:18}
  };
  const skills={
    gunner:{role:'중거리 사수',name:'속사',cost:76,start:28,gain:13,taken:5,regen:2,power:10,kind:'damage',desc:'주 탄환에 기술위력만큼 피해를 얹어 쏟아붓는다.'},
    marksman:{role:'후열 저격',name:'관통탄',cost:88,start:38,gain:15,taken:5,regen:2,power:17,kind:'damage',desc:'기술위력만큼 추가 피해를 주고 같은 길 뒤편의 적 하나까지 꿰뚫는다.'},
    cannon:{role:'중열 포격',name:'확산 포격',cost:92,start:38,gain:17,taken:6,regen:2,power:14,kind:'damage',desc:'탄착 피해에 기술위력을 더하고 폭발 반경을 넓힌다.'},
    hunter:{role:'측면 다중 사격',name:'산탄 일제사격',cost:76,start:24,gain:12,taken:5,regen:2,power:8,kind:'damage',desc:'기술위력을 실은 산탄을 뿌리며 적 하나를 더 노린다.'},
    guard:{role:'전열 저지',name:'호신진',cost:80,start:32,gain:8,taken:11,regen:2,power:18,kind:'shield',desc:'교전 시 자신에게 기술위력만큼 보호막을 두른다. 남은 보호막과 겹치지 않는다.'},
    swordsman:{role:'전열 광역',name:'회전 베기',cost:80,start:22,gain:10,taken:8,regen:2,power:13,kind:'damage',desc:'기술위력을 실은 큰 베기로 주변 적들을 한꺼번에 훑는다.'},
    healer:{role:'후열 치유',name:'회생 약향',cost:64,start:32,gain:10,taken:6,regen:3,power:23,kind:'heal',desc:'범위 안에서 체력이 가장 위태로운 아군 한 명을 기술위력만큼 치유한다.'},
    exorcist:{role:'중열 정화',name:'빛의 검',cost:82,start:32,gain:13,taken:6,regen:2,power:15,kind:'damage',desc:'기술위력만큼 추가 피해를 주고 적의 보호막을 그만큼 더 걷어 낸다.'}
  };
  const IDS = Object.keys(H);
  const JOBS = {
    '포수': {effect:'공격력', values:[.10,.25,.45]}, '군관':{effect:'방어력',values:[.10,.25,.45]},
    '등불': {effect:'주술귀 피해',values:[.15,.35,.60]}, '의술':{effect:'처방 효과',values:[.10,.25,.45]},
    '수렵': {effect:'공격 속도',values:[.10,.25,.45]}, '화포':{effect:'범위 피해',values:[.15,.35,.60]}
  };
  const R = {
    hoe:['신농의 호미','본초','약재 채집량 +18%','harvest',.18], kettle:['황금 약탕기','전탕','전탕 속도 +20%','brewSpeed',.20],
    dongui:['동의보감','전탕','처방 지속시간 +25%','buffTime',.25], firearms:['군기시의 비전','화력','포수 공격력 +18%','gunPower',.18],
    scope:['천보총의 정수','화력','사거리 +15%','range',.15], triple:['세 겹줄 매듭','수련','합성 때 해당 영웅 수련 경험치 +16','fusionXP',16],
    manifold:['만약귀종','연쇄','특수 약재 발동 시 채집 보너스 +35%','specialYield',.35], seeds:['풍년의 종자','품종','전문 재배 가중치 보너스 +30%','farmBias',.3],
    gloves:['명포수의 장갑','화력','공격 속도 +12%','attackSpeed',.12], cabinet:['약왕의 약장','본초','각 약재 저장량 +24','storage',24],
    relief:['구휼의 인장','방비','밤 방어 성공 시 약방 내구 +6','repair',6], elite:['손때 묻은 필사본','화력','정예·보스 피해 +25%','eliteDamage',.25],
    shrapnel:['연화포 인장','화력','화포·근접 범위 피해 +22%','areaDamage',.22],
    warsash:['무관의 홍대','수련','2성 이상 영웅 공격력 +20%','starPower',.20],
    summons:['군영의 호패','모집','배치 한도 +1칸 (최대 9칸)','slots',1],
    commission:['보부상의 장부','엽전','밤 방어 성공 시 엽전 +8','income',8],
    pendant:['나무 목걸이','방비','배치한 영웅 최대 체력 +20%','hp',.2], lacquer:['옻칠 갑찰','방비','영웅 방어력 +35%','armor',.35],
    glass:['만상의 약경','품종','약방에 보유한 약재별로 밤마다 수련 경험치 1 획득 (최대 12)','catalogXP',1],
    bamboo:['대나무 모집패','모집','새 모집 명단 첫 고용의 비용 5엽전 할인','hireDiscount',5],
    folio:['삼군의 교본','수련','밤 방어 성공 시 배치 영웅별 수련 경험치 +8','waveXP',8],
    mentor:['노장군의 인끈','수련','3성 영웅의 수련 능력치 보너스 +50%','mastery',.5],
    roll:['별군의 교지','모집','준비 때마다 무작위 무료 영웅 1명 (대기석 여유 시)','freeHire',1],
    cash:['나눔 주머니','엽전','활성 직업 시너지마다 승리 시 엽전 +3','jobIncome',3],
    badge:['포도청 동패','모집','영웅 합성 시 엽전 +9','fusionGold',9],
    stock:['비축 약첩','전탕','승리 시 가장 적게 비축한 약재 4개 획득','waveHerb',4],
    twins:['쌍룡 진기','화력','서로 다른 영웅 5종 이상 배치 시 공격력 +22%','diverse',.22],
    bunch:['무지개 약초끈','연쇄','3연쇄에서 추가 엽전 +6','comboGold',6],
    stars:['새벽별 목패','연쇄','일반 매치에서 줄 채집 블록 생성 확률 +16% (최대 65%)','bonusSpecialChance',.16],
    powder:['폭죽 약봉','연쇄','광역 채집 반경 +1칸 (최대 +2칸)','specialRadius',1]
  };
  const collections={
    field:{name:'약초밭',mark:'耕',color:'#9ecab0',
      ids:['hoe','seeds','manifold','bunch','stars','powder','glass'],
      two:'특수 약재를 발동하면 그날 봉인한 처방의 부족분을 최대 2개 보충한다. 하루 한 번.',
      four:'그날 첫 3연쇄로 야간 개시 포격 1회를 비축한다. 합산 최대 3회.'},
    brew:{name:'제생원',mark:'濟',color:'#d9bb8b',
      ids:['kettle','dongui','cabinet','relief','stock','pendant'],
      two:'그날 첫 정상 약첩 적용으로 성벽 내구도를 4 회복한다.',
      four:'정상 탕약의 효과가 남은 병사의 기술위력이 25% 오른다.'},
    gun:{name:'군기시',mark:'陣',color:'#d5a29b',
      ids:['firearms','scope','gloves','elite','shrapnel','lacquer','twins'],
      two:'같은 줄 전열에 살아 있는 아군이 있으면 후열 포수의 사거리가 1칸 늘어난다.',
      four:'전열의 엄호를 받는 같은 줄 후열 포수의 기술위력이 35% 오른다.'},
    camp:{name:'군영',mark:'營',color:'#c3b6d8',
      ids:['triple','warsash','summons','commission','bamboo','folio','mentor','roll','cash','badge'],
      two:'새 모집 명단에서 첫 병사의 기본 고용비를 3냥 깎는다. 기상 보정 전에 적용한다.',
      four:'상비병을 합성하면 무료 명단 갱신권 1장을 얻는다. 최대 1장 보관.'}
  };
  const familyOf=Object.fromEntries(Object.entries(collections).flatMap(([family,book])=>book.ids.map(id=>[id,family])));
  const journeyFamily=id=>Object.prototype.hasOwnProperty.call(familyOf,id)?familyOf[id]:null;
  function familyCount(family){
    let count=0;
    for(const id of collections[family].ids)if((S.relics?.[id]||0)>0)count++;
    return count;
  }
  function journeyCounts(){return Object.fromEntries(Object.keys(collections).map(f=>[f,familyCount(f)]));}
  function journeyNext(key){
    if(!Object.prototype.hasOwnProperty.call(collections,key))return null;
    const count=familyCount(key),threshold=count<2?2:count<4?4:null;
    return {count,threshold,effect:threshold?collections[key][threshold===2?'two':'four']:''};
  }
  function normalDose(u){return u?.rxBuff?.left>0&&!(u.rxBuff.batch&&u.rxBuff.batch.score<40);}
  function covered(u){
    return Number.isInteger(u.slot)&&u.slot>=0&&u.slot<9&&u.slot%3===0&&H[u.type].tags.includes('포수')&&
      S.units.some(a=>a.slot===u.slot+2&&a.hp>0);
  }
  function relicHarvest(depth,triggered){
    if(S.phase!=='prep'||S.day?.stage!=='harvest')return;
    const day=S.day,level=familyCount('field'),effects=[];
    const cost=day.formula?.base?Rx.materialCost(day.formula.base):null;
    if(triggered&&level>=2&&!day.relicFieldSupply&&cost){
      const received={};
      for(let i=0;i<2;i++){
        const needs=Object.keys(cost).filter(id=>Economy.room(id)>0&&(S.inventory[id]||0)<cost[id]);
        const herb=needs.sort((a,b)=>(S.inventory[a]||0)/cost[a]-(S.inventory[b]||0)/cost[b])[0];
        if(!herb)break;
        if(!Economy.add(herb,1))break;
        received[herb]=(received[herb]||0)+1;
      }
      if(Object.keys(received).length){
        day.relicFieldSupply=true;
        effects.push(Object.keys(received).map(h=>h+' +'+received[h]).join(' · '));
      }
    }
    if(depth===3&&level>=4&&!day.relicFieldBarrage){
      day.relicFieldBarrage=true;
      const stored=day.nightBarrage||0;
      if(stored<3){day.nightBarrage=stored+1;effects.push('밤 포격 1회 비축');}
    }
    if(effects.length)toast('약초밭 유물 · '+effects.join(' / '));
  }
  function relicDose(u){
    if(!S.day||S.day.relicBrewRepair||!normalDose(u)||familyCount('brew')<2)return;
    S.day.relicBrewRepair=true;
    const before=S.wall;S.wall=Math.min(S.maxWall,S.wall+4);
    if(before<S.wall&&typeof fieldMessage==='function')fieldMessage('제생원 · 성벽 내구 +'+Math.round((S.wall-before)*10)/10);
  }
  const TINT={'본초':'#80a486','전탕':'#c18e5d','화력':'#bb7a69','수련':'#a295bb','연쇄':'#8fb0a6','품종':'#afa96c','방비':'#8296aa','엽전':'#d6b279','모집':'#b9a176'};
  function portrait(type,star=1){
    if(typeof type==='object'){star=type.star||1;type=type.type;}
    const sprite=typeof NightStage!=='undefined'&&NightStage.crop(H[type]?type:'gunner');
    if(sprite)return '<span class="ro-portrait ro-face" aria-hidden="true" style="'+sprite+'"></span>';
    const d=H[type]||H.gunner, ink='#282b25', cloth=d.color;
    const hats={
      brim:'<path fill="#293c39" d="M7 20q9-2 14-4l1-7 10-1 4 9 10 4-4 2-31 1z"/><path fill="#686f55" d="M14 20l22-3 7 3-28 2z"/><path fill="#a86e42" d="M21 16l13-1 1 2-14 2z"/><path d="M30 9q1-5 6-7-1 6-5 9" fill="#a8644b"/>',
      helm:'<path fill="#4a5650" d="M12 23l4-11 9-5 8 2 6 12-3 11-5-2-11 2-6 1z"/><path fill="#a18b60" d="M11 22q12-8 26-4l3 3-22 4z"/><path fill="#a1694d" d="M24 9q-3-7 3-8l3 3-1 5z"/><path stroke="#879083" d="M23 10l-4 8m9-9 4 7"/>',
      fur:'<path fill="#685740" d="M11 24l3-12 4-1 1-4 8 1 5-1 2 4 4 1 2 8-3 6-3-5-18 3-3 5z"/><path fill="#a28a61" d="M16 16l3-3 4 1 4-3 6 2 2 3-9-1-10 4z"/>',
      head:'<path fill="#313832" d="M13 23l2-10 8-4 3-7 7 2-1 7 6 7-2 7-5-5-10 2-5 3z"/><path fill="#ac6454" d="M13 19l14-4 9 1 1 4-23 3-5 6 1-7z"/>',
      wrap:'<path fill="#c9c8ad" d="M12 23q1-15 13-14 11 0 13 10l-11 1-13 6-3 6 1-9z"/><path stroke="#848c74" d="M15 16q7-3 16-2m-12-2 13-1"/>',
      official:'<path fill="#35433c" d="M11 22l-6-4 2-3 10 2 2-8 9-4 7 4v8l10-3 1 4-12 5-18 2z"/><path fill="#9f8958" d="M17 19l17-3 1 3-19 3z"/>'};
    const faces={healer:'<path d="M25 30q3 3 6-1" fill="none" stroke="#8d674f"/>',marksman:'<path fill="#433d31" d="M23 31l4-2 6-1-1 3-4 2-3-1z"/>',cannon:'<path fill="#514333" d="M20 29l5 3 9-5-2 8-5 3-6-4z"/>',guard:'<path fill="#514333" d="M20 30l6 2 7-4-2 6-5 1z"/>',exorcist:'<path fill="#463d31" d="M23 31l4-2 6-2-2 3-3 1-1 5-3-3z"/>'};
    const collar=type==='healer'||type==='exorcist'?'#dbcfad':'#b69e75';
    return `<svg class="ro-portrait" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 53" aria-hidden="true"><g stroke-linejoin="round" stroke-linecap="round"><path d="M3 51l2-7 7-6 9-3 7-2 9 2 8 9 4 7z" fill="${cloth}" stroke="${ink}" stroke-width="1.7"/><path d="M10 49l3-8m26 0 3 7" fill="none" stroke="#e0d0a1" opacity=".45"/><path d="M18 36l5 8 9-10 3 2-11 15-9-13z" fill="${collar}"/><path d="M19 33l1 5 4 4 7-7-1-5z" fill="#bf936a"/><path d="M16 19q5-9 15-5l5 7-1 6-3 7-7 3-6-3-2-6-3-2 1-4z" fill="#dec198" stroke="${ink}" stroke-width="1.35"/><path d="M16 21q7 1 13-5l6 5-3-8-10-2-6 5z" fill="${ink}"/>${hats[d.hat]}<path d="M21 25l3-.6m4-1.1 3.1-.7" fill="none" stroke="${ink}" stroke-width="1.5"/><path d="M26 25l-.1 3 2-.7" fill="none" stroke="#9e7554" stroke-width=".9"/>${faces[type]||'<path d="M24 31l5-1" stroke="#835c41"/>'}<path d="M7 50l36-1" stroke="${ink}" stroke-width="1.4" opacity=".65"/>${star>1?`<path d="M10 42l5-2 1 2-5 2zm25-3 5 1-1 3-5-2z" fill="${star>2?'#eeb85e':'#d3cead'}"/>`:''}</g></svg>`;
  }
  const modIndex=Object.fromEntries(Object.entries(R).map(([id,r])=>[r[3],id]));
  function mod(key){const id=modIndex[key];return (id?(S.relics?.[id]||0)*R[id][4]:0)+Plans.mod(key);}
  function synergies(){
    return teamCounts((S.units||[]).filter(u=>u.slot>=0&&u.slot<9).map(u=>u.type));
  }
  function jobBonus(job,n){return JOBS[job]?.values[n>=6?2:n>=4?1:n>=2?0:-1]||0;}
  function bonus(job){return jobBonus(job,synergies()[job]);}
  function trainingXP(type){return S.meta.trainingXP?.[type]||0;}
  function trainingLv(type){return Math.floor((Math.sqrt(1+trainingXP(type)/6)-1)/2);}
  function nextTrainingXP(type){const next=trainingLv(type)+1;return 24*next*(next+1);}
  function train(type,n){if(!type||!n)return;S.meta.trainingXP=S.meta.trainingXP||{};S.meta.trainingXP[type]=(S.meta.trainingXP[type]||0)+n;}
  function preparing(){return S.phase==='prep'&&(!S.day||['intel','camp'].includes(S.day.stage))}
  function levyWindow(){return S.phase==='prep'&&(!S.day||S.day.stage==='camp')}
  function costWithWeather(base){
    const mult=typeof DayClimate!=='undefined'?DayClimate.current()?.hire:1;
    return Math.max(1,Math.round(base*(Number.isFinite(mult)&&mult>0?mult:1)));
  }
  function mercType(){
    const types=['hunter','swordsman','cannon','exorcist','marksman'];
    return types[((S.seed>>>0)%types.length+(S.wave-1)%types.length)%types.length];
  }
  function levyPrice(type){return costWithWeather(type==='guard'?9:8)}
  function mercPrice(){return costWithWeather(9+Math.ceil(H[mercType()].price*.22))}
  function draft(type){
    if(!merchant())return fail(Unlocks.note('heroes'));
    if(!levyWindow())return fail('약밭을 거두고 저녁 채비 때 고을 원병을 부릅니다.');
    if(!['guard','gunner'].includes(type)||S.levyDay===S.wave)return fail('오늘 원병 징집은 마쳤습니다.');
    const cost=levyPrice(type);
    if(S.gold<cost)return fail('징집비가 부족합니다.');
    const u=give(type);if(!u)return fail('대기석이 가득 찼습니다.');
    S.gold-=cost;S.levyDay=S.wave;u.levy=true;Captain.seat(u);
    toast(H[type].name+' 상비병 징집 · 진형에서 배치하세요.');sound('recruit');commit();return u;
  }
  function hireMerc(){
    if(!merchant())return fail(Unlocks.note('heroes'));
    if(!levyWindow()||S.mercDay===S.wave)return false;
    const type=mercType(),cost=mercPrice();if(S.gold<cost)return fail('용병 계약금이 부족합니다.');
    const u=give(type);if(!u)return fail('대기석이 가득 찼습니다.');
    S.gold-=cost;S.mercDay=S.wave;u.contractEnd=S.wave+1;u.hp=stats(u).hp;Captain.seat(u);
    toast(H[type].name+' 용병 도착 · 두 번의 밤을 방어합니다.');sound('recruit');commit();return u;
  }
  function levyPanel(){
    const t=mercType(),h=H[t],weather=typeof DayClimate!=='undefined'?DayClimate.current():null;
    const labels=weather?.label?`${weather.label} · 고용비 ×${(weather.hire||1).toFixed(2)}`:'금화 지급';
    return `<div class="ro-title">군역과 용병 <small>${labels}</small></div><div class="ro-folio" style="display:block"><b>고을 상비병</b><small>머물며 합성할 수 있습니다. 하루 한 사람을 징집합니다.</small><div class="eco-actions">${['gunner','guard'].map(k=>`<button onclick="Roster.draft('${k}')" ${!levyWindow()||S.levyDay===S.wave||S.gold<levyPrice(k)||!roomForHire()?'disabled':''}>${S.levyDay===S.wave?'징집 마침':H[k].name+' '+levyPrice(k)+'냥'}</button>`).join(' ')}</div></div>
    <div class="ro-list-row">${portrait(t)}<span><strong>${h.name} · 용병</strong><small>오늘과 내일 밤 참전 · 공격·체력 +20% · 합성 제외</small><button class="ro-peek" onclick="Roster.inspectType('${t}',true)">용병 능력치 ›</button></span><button onclick="Roster.hireMerc()" ${!levyWindow()||S.mercDay===S.wave||S.gold<mercPrice()||!roomForHire()?'disabled':''}>${S.mercDay===S.wave?'계약 완료':mercPrice()+'냥 계약'}</button></div>${!levyWindow()?'<p class="ro-cap">저녁 채비 때 군역과 용병 계약이 열립니다.</p>':''}`;
  }
  function cap(){return Math.min(9,3+Math.floor(((S.level||1)-1)/2)+Math.floor(Math.max(0,trainingFacility()-1)/2)+mod('slots'));}
  function trainingFacility(){return Number(S.meta.facilities?.training)||1;}
  function canHire(t,wave=S.wave){return ['gunner','guard','marksman','healer','hunter'].includes(t)||trainingFacility()>=2||(wave||1)>=4;}
  // What a line of these soldiers would share; the captain weighs lines that are not standing yet.
  function company(team){const types=team.map(u=>u.type);return {jobs:teamCounts(types),kinds:new Set(types).size};}
  function stats(u,line=company(deployed())){
    const d=H[u.type], jobs=line.jobs, tagged=j=>d.tags.includes(j)?jobBonus(j,jobs[j]):0;
    const st=([1,1.65,2.95][(u.star||1)-1]||1)*(u.contractEnd?1.2:1), lv=trainingLv(u.type);
    const goods=typeof Economy!=='undefined'&&Economy.warSupply?Economy.warSupply():null;
    const training=1+.035*Math.sqrt(lv)*(1+(u.star===3?mod('mastery'):0));
    const diversity=line.kinds>=5?mod('diverse'):0;
    const atk=d.atk*st*training*(1+tagged('포수'))*(1+tagged('등불'))*(1+(d.tags.includes('포수')?mod('gunPower'):0))*(1+(u.star>=2?mod('starPower'):0)+diversity);
    const hp=Math.round(d.hp*st*training*(1+mod('hp')));
    const gunLevel=covered(u)?familyCount('gun'):0;
    const skillBonus=(gunLevel>=4?.35:0)+(normalDose(u)&&familyCount('brew')>=4?.25:0);
    return {atk:Math.round(atk*10)/10,hp,maxHp:hp,def:Math.round(d.def*(st/(u.contractEnd?1.2:1))*training*(1+tagged('군관')+mod('armor'))*(goods==='flask'?1.25:1)*10)/10,
      range:d.range*(1+mod('range'))+(gunLevel>=2?80:0),period:d.period/(1+tagged('수렵')+mod('attackSpeed'))/(goods==='capsule'?1.18:1),areaDamage:1+tagged('화포')+mod('areaDamage'),eliteDamage:1+mod('eliteDamage'),skill:u.star||1,
      energyMax:skills[u.type].cost,energyStart:skills[u.type].start,
      skillPower:Math.round(skills[u.type].power*([1,1.65,2.95][(u.star||1)-1]||1)*training*(1+skillBonus)*10)/10};
  }
  function combatStats(u,enemy=null){return Battle.profile(u,enemy,stats(u));}
  function shuffle(list){let arr=[...list];for(let i=arr.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
  function find(slot){return S.units.find(u=>u.slot===slot);}
  function deployed(){return S.units.filter(u=>u.slot>=0&&u.slot<9);}
  function newUnit(type,slot){const u={uid:S.nextHeroId++,type,star:1,slot,hp:H[type].hp,energy:skills[type].start,skillCasts:0};S.units.push(u);u.hp=stats(u).hp;return u;}
  function restock(wave=S.wave){S.recruitOffers=shuffle(IDS.filter(t=>canHire(t,wave))).slice(0,3);S.recruitDiscountUsed=false;S.recruitLocked=false;}
  function commit(){refresh();if(typeof saveGame==='function')saveGame();}
  function toggleLock(){
    if(!preparing()||!S.recruitOffers?.length)return false;
    S.recruitLocked=!S.recruitLocked;commit();return true;
  }
  function init(){S.meta=S.meta||{};S.relics=S.relics||{};S.units=[];S.nextHeroId=1;S.rosterSelected=null;S.relicOffer=[];previewSeat=null;activeTab='recruit';S.meta.trainingXP=S.meta.trainingXP||{};newUnit('gunner',0);newUnit('guard',5);newUnit('marksman',7);restock();}
  function give(type){
    if(!H[type])return null;
    let target=Array.from({length:6},(_,i)=>9+i).find(i=>!find(i));
    if(target===undefined&&S.phase==='prep'&&deployed().length<cap()) target=Array.from({length:9},(_,i)=>i).find(i=>!find(i));
    if(target===undefined)return null;
    if(!Number.isSafeInteger(S.nextHeroId)) S.nextHeroId=1+Math.max(0,...S.units.map(u=>u.uid||0));
    return newUnit(type,target);
  }
  function randomHire(){const a=IDS.filter(t=>canHire(t));return give(a[Math.floor(rng()*a.length)]);}
  function fail(s){toast(s);return false;}
  function sound(k){if(typeof sfx==='function')sfx(k);}
  function recruitPrice(t,fromList){
    if(fromList){const discount=S.recruitDiscountUsed?0:mod('hireDiscount')+(familyCount('camp')>=2?3:0);return costWithWeather(Math.max(1,H[t].price-discount));}
    const hires=S.directHireWave===S.wave?(S.directHires?.[t]||0):0;
    return costWithWeather(H[t].price+8+Math.min(3,hires)*6);
  }
  function regularCopies(type,star=1){
    return S.units.filter(u=>!u.contractEnd&&u.type===type&&u.star===star).sort((a,b)=>a.slot-b.slot);
  }
  function roomForHire(){return S.units.filter(u=>u.slot>=9).length<6||(S.phase==='prep'&&deployed().length<cap());}
  function merchant(){return typeof Unlocks==='undefined'||Unlocks.open('heroes');}
  function recruit(t,fromList=true,combine=false){
    if(!merchant())return fail(Unlocks.note('heroes'));
    if(!preparing())return fail('다음 준비 시간에 영웅을 모집할 수 있습니다.');
    if(!H[t]||!canHire(t))return fail('훈련소 2단계 또는 4파 공략부터 고용할 수 있습니다.');
    if(fromList&&!S.recruitOffers?.includes(t))return fail('이미 고용한 영웅입니다.');
    const cost=recruitPrice(t,fromList);if(S.gold<cost)return fail('엽전이 부족합니다.');
    const pair=combine?regularCopies(t):null;
    if(combine&&pair.length!==2)return fail('합성할 1성 상비병 두 명이 필요합니다.');
    const u=combine?pair[0]:give(t);
    if(!u)return fail('대기석이 가득 찼습니다. 배치하거나 합성해 주세요.');
    S.gold-=cost;
    if(!fromList){if(S.directHireWave!==S.wave){S.directHireWave=S.wave;S.directHires={};}S.directHires[t]=(S.directHires[t]||0)+1;}
    if(fromList){S.recruitOffers=S.recruitOffers.filter(x=>x!==t);S.recruitDiscountUsed=true;if(!S.recruitOffers.length)S.recruitLocked=false;}
    if(combine){promote(pair);return true;}
    Captain.seat(u);
    toast(`${H[t].name} 고용 · ${u.slot>=9?'대기석':'전장'} 배치`);sound('recruit');commit();return true;
  }
  function reroll(){
    if(!preparing())return fail('준비 시간에 갱신할 수 있습니다.');
    if(S.recruitLocked)return fail('명단 잠금을 풀면 갱신할 수 있습니다.');
    const cost=S.relicCampRefresh?0:3;
    if(S.gold<cost)return fail('엽전 3냥이 필요합니다.');
    S.gold-=cost;
    if(S.relicCampRefresh)S.relicCampRefresh=false;
    restock();commit();return true;
  }
  function movePair(from,to,gestureElement=null){
    const picked=find(from),dest=find(to);
    if(!preparing()||!picked||from===to||!Number.isInteger(to)||to<0||to>14)return false;
    if(from>=9&&to<9&&!dest&&deployed().length>=cap())return fail(`현재 출전 한도는 ${cap()}명입니다. 출전 병사와 교대하세요.`);
    if(dest)dest.slot=from;
    picked.slot=to;S.rosterSelected=null;dismissTarget=null;Captain.byHand();sound('move');
    if(gestureElement){
      // Keep the original touch target through touchend. Commit the move now so
      // an immediate save, scene switch or second pointer cannot replay it.
      saveGame();
      requestAnimationFrame(()=>{if(gestureElement.isConnected)refresh();});
    }else commit();
    return true;
  }
  function slot(i){
    if(!Number.isInteger(i)||i<0||i>14)return false;
    dismissTarget=null;
    if(!preparing()){const u=find(i);if(u){inspect(u.uid);return true}return false;}
    const dest=find(i), picked=Number.isInteger(S.rosterSelected)?find(S.rosterSelected):undefined;
    if(!picked){S.rosterSelected=dest?i:null;if(dest&&!(typeof DayStage!=='undefined'&&DayStage.active()))toast(`${H[dest.type].name} · 이동할 자리 선택`);refresh();return !!dest;}
    if(i===picked.slot){S.rosterSelected=null;refresh();return true;}
    return movePair(picked.slot,i);
  }
  let dismissTarget=null;
  function dismiss(uid){
    const u=S.units.find(a=>a.uid===uid);if(!preparing()||!u||u.slot<9||S.rosterSelected!==u.slot)return false;
    if(!u.contractEnd&&S.units.filter(a=>!a.contractEnd).length<2)return fail('고을을 지킬 상비 영웅 한 명은 남겨야 합니다.');
    if(dismissTarget!==uid){dismissTarget=uid;refresh();return false;}
    const refund=u.contractEnd?0:Math.max(1,Math.floor(H[u.type].price*Math.pow(3,u.star-1)/2));S.units=S.units.filter(a=>a.uid!==uid);S.gold+=refund;S.rosterSelected=null;dismissTarget=null;toast(`${H[u.type].name} 귀환 · ${refund}냥 회수`);commit();return true;
  }
  function fusible(){const map={};for(const u of S.units){if(u.star>=3||u.contractEnd)continue;const key=`${u.type}:${u.star}`;if(!map[key])map[key]=[];map[key].push(u);}return Object.values(map).filter(a=>a.length>=3);}
  function fuse(type,star){
    if(!preparing())return fail('합성은 준비 시간에 진행합니다.');
    if(![1,2].includes(star))return false;
    const same=regularCopies(type,star).slice(0,3);
    if(same.length!==3)return fail('같은 종류와 성급의 영웅 3명이 필요합니다.');
    return promote(same);
  }
  function promote(same){
    const [keep,...fuel]=same,type=keep.type,ids=new Set(fuel.map(u=>u.uid));
    S.units=S.units.filter(u=>!ids.has(u.uid));const joined=Annals.join(keep,fuel);keep.star++;train(type,mod('fusionXP'));keep.hp=stats(keep).hp;keep.energy=skills[type].start;S.gold+=mod('fusionGold');S.rosterSelected=null;Captain.seat(keep);
    const voucher=familyCount('camp')>=4;
    if(voucher)S.relicCampRefresh=true;
    toast(`${H[type].name} ${keep.star}성 합성 · ${joined.join(', ')}, ${Annals.say('{a:과}',{a:Annals.name(keep)})} 한 대열${voucher?' · 명단 무료 갱신 1회':''}`);if(keep.star<3)sound('fusion');commit();
    if(keep.star===3)MusterScene.jackpot(portrait(type,3)+'<b>'+H[type].name+'</b><strong>★★★</strong>');
    else if(typeof document!=='undefined'){const fx=document.createElement('div');fx.className='ro-fusion-fx';fx.innerHTML=`${portrait(type,keep.star)}<strong>${'★'.repeat(keep.star)}</strong>`;document.body.append(fx);setTimeout(()=>fx.remove(),1150);}return keep;
  }
  function drill(uid){const u=S.units.find(a=>a.uid===uid);if(!u||u.star!==3||!preparing())return false;const cost=10+2*trainingLv(u.type);if(S.gold<cost)return fail(`수련에 ${cost}냥이 필요합니다.`);const before=stats(u).hp;S.gold-=cost;train(u.type,48);u.hp=Math.min(stats(u).hp,u.hp+stats(u).hp-before);toast(`${H[u.type].name} 영구 수련 경험치 +48`);commit();return true;}
  function relicChoices(){
    const stored=S.relicOffer;
    if(Array.isArray(stored)&&stored.length===3&&new Set(stored).size===3&&stored.every(id=>journeyFamily(id)))return [...stored];
    const deck=shuffle(Object.keys(R)),counts=journeyCounts();
    const reward=typeof Journey!=='undefined'?Journey.rewardFamily():null;
    S.relicDraftFamily=Object.prototype.hasOwnProperty.call(collections,reward)?reward:null;
    // The road the morning cards have taken counts too, so the chest leans the way this run is going.
    const pull=f=>counts[f]+Plans.level(f),max=Math.max(...Object.keys(counts).map(pull));
    const focus=S.relicDraftFamily||journeyFamily(deck.find(id=>pull(journeyFamily(id))===max));
    const lead=deck.find(id=>journeyFamily(id)===focus&&!S.relics?.[id])||deck.find(id=>journeyFamily(id)===focus);
    const branch=deck.find(id=>journeyFamily(id)!==focus);
    const mixed=deck.filter(id=>id!==lead&&id!==branch);
    const last=!max?mixed.find(id=>journeyFamily(id)!==focus&&journeyFamily(id)!==journeyFamily(branch)):mixed[0];
    S.relicOffer=[lead,branch,last||mixed[0]];
    return [...S.relicOffer];
  }
  function chooseAutoRelic(offer=relicChoices()){
    const counts=journeyCounts(),urgent=S.wall<S.maxWall*.65;
    const score=id=>{
      const family=journeyFamily(id),n=counts[family],fresh=!(S.relics?.[id]>0);
      const threshold=fresh&&(n===1||n===3);
      const versatile=['firearms','summons','warsash','elite','gloves'].includes(id);
      return (threshold?10:0)+(urgent&&id==='relief'?12:0)+(family===S.relicDraftFamily?4:0)+
        (fresh?2:0)+(versatile?1:0)+Math.min(n,3)*.2;
    };
    return offer.reduce((best,id)=>score(id)>score(best)?id:best);
  }
  function freeRelic(id){const keys=Object.keys(R);if(!R[id])id=keys[Math.floor(rng()*keys.length)];S.relics=S.relics||{};S.relics[id]=(S.relics[id]||0)+1;return id;}
  function takeRelic(id){
    if(S.phase!=='relic'||!S.relicOffer?.includes(id)||!journeyFamily(id))return false;
    const family=journeyFamily(id),before=familyCount(family);
    freeRelic(id);S.relicOffer=[];S.relicDraftFamily=null;
    const now=familyCount(family),unlock=before!==now&&(now===2||now===4);
    toast(R[id][0]+' 획득'+(unlock?' · '+collections[family].name+' '+now+'종 효과 개방':''));
    sound('relic');
    if(typeof Journey!=='undefined')Journey.noteRelic(id,R[id][0]);
    finishRelic();return true;
  }
  function onWave(){
    const types=[...new Set(deployed().map(u=>u.type))], count=Object.values(S.inventory||{}).filter(x=>x>0).length;
    const xp=4+mod('waveXP')+Math.min(12,count)*mod('catalogXP');for(const t of types)train(t,xp);
    S.gold+=mod('income')+mod('jobIncome')*Object.values(synergies()).filter(n=>n>=2).length;
    if(mod('repair'))S.wall=Math.min(S.maxWall,S.wall+mod('repair'));
    if(mod('waveHerb')&&typeof Economy!=='undefined'){const herb=Object.keys(S.inventory||{}).sort((a,b)=>S.inventory[a]-S.inventory[b])[0];if(herb)Economy.add(herb,mod('waveHerb'));}
    for(let i=0;i<Math.min(6,mod('freeHire'));i++)if(!randomHire())break;
    const expired=S.units.filter(u=>u.contractEnd&&u.contractEnd<=S.wave);
    if(expired.length){S.units=S.units.filter(u=>!u.contractEnd||u.contractEnd>S.wave);if(S.day)S.day.mercReturned=expired.map(u=>H[u.type].name)}
    S.rosterSelected=null;
    if(S.recruitLocked&&S.recruitOffers?.length)S.recruitLocked=false;else restock(S.wave+1);
  }
  const style=`<style>
.ro-ui .ro-relicPick{width:100%;padding:9px 10px;align-items:center;gap:10px}.ro-relicBody{min-width:0;flex:1}.ro-relicBody b{font-size:16px;margin:2px 0}
.ro-ui .ro-relicArt{position:relative;flex:none;width:52px;height:52px;padding:5px;border-radius:10px;background:radial-gradient(circle at 50% 38%,#fff7e0,#e8cf97);box-shadow:0 0 0 2px var(--tone),0 0 0 3.5px #1d0f08}.ro-relicArt svg{display:block;width:100%;height:100%}.ro-relicArt i{position:absolute;right:-7px;bottom:-6px;width:20px;height:20px;display:grid;place-items:center;border-radius:50%;background:#1d0f08;color:var(--tone);font:900 12px/1 var(--serif,serif)}.ro-ui .ro-family{font-weight:700}.ro-relicBody b{font-family:var(--serif,serif);font-weight:900}.ro-relicBody b i{font:800 13px sans-serif;color:#b0660a}.ro-ui .ro-pickEffect{padding-top:4px}#sheetContent .ro-pickEffect.ready{color:#23623c;font-weight:700}
.ro-collection{margin:12px 0}.ro-collection summary{min-height:40px;cursor:pointer;padding:9px 0}.ro-collection section{border-top:1px solid #75543e;padding:8px 0}.ro-collection section p{margin:3px 0;font-size:12px}.ro-collection strong{color:#e4cf9b}.ro-collection .ro-ownedNames{color:#e8dabf}

.ro-ui{--ro-leaf:#83ae8e;--ro-gold:#dfbb77;--ro-rule:rgba(224,207,159,.2);color:#efe4cb;line-height:1.45;font-size:13px}.ro-ui *{box-sizing:border-box}.ro-ui button{cursor:pointer;font-family:inherit;color:inherit;border:1.5px solid #a87c48;border-radius:9px;background:linear-gradient(#6b4029,#43210f);box-shadow:0 2px 0 #1a0a05;padding:6px 10px;font-weight:700}.ro-face{display:inline-block;border-radius:50%;background-color:#ecd6a2;background-repeat:no-repeat;box-shadow:0 0 0 1.5px #1d0a05,0 0 0 3px #d9a75c}.ro-ui button:disabled{cursor:default;opacity:.46}.ro-ui button:hover:enabled{border-color:#bea888}.ro-ui .ro-btn-gold{background:linear-gradient(#ffe9ab,#eab95c 48%,#cd8d37 54%,#e2ac55);color:#38190a;border-color:#5d3413;box-shadow:0 2.5px 0 #2a1205,inset 0 1px 0 #fff8dd}.ro-tabs{display:flex;gap:5px;margin:0 0 13px}.ro-tabs button{flex:1}.ro-ui .ro-tabs .on{color:#4a1d0a;border-color:#5d3413;background:linear-gradient(#fff3d0,#ecc987);box-shadow:inset 0 1px 0 #fff}.ro-cap{color:#c4b193;font-size:12px;margin:4px 0 9px}.ro-title{display:flex;align-items:center;justify-content:space-between;gap:6px;font-weight:750;font-size:14px;margin:10px 0 7px}.ro-title small,.ro-sub{color:#cab798;font-weight:400;font-size:11px}.ro-shop{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.ro-card,.ro-folio{border:1.5px solid #6b4219;border-radius:11px;background:linear-gradient(#fdf4da,#ecd6a4);box-shadow:0 2.5px 0 #1a0a05,inset 0 0 0 1.5px #fff9;color:#3a2410;padding:9px 9px;min-width:0}#sheetContent :is(.ro-card,.ro-folio) small{color:#6b4a28}.ro-card{text-align:center}.ro-portrait{width:46px;height:46px;display:inline-block;vertical-align:middle}.ro-card .ro-portrait{height:57px;width:57px}.ro-card strong,.ro-card small{display:block}.ro-card small{color:#c6b599;font-size:11px;min-height:18px}.ro-card button{margin-top:6px;width:100%;white-space:nowrap}.ro-ui details{border-top:1px solid var(--ro-rule);margin-top:12px;padding:8px 0}.ro-ui summary{cursor:pointer;color:#d5cba8;font-weight:700}.ro-roll,.ro-flex{display:flex;justify-content:space-between;align-items:center;gap:8px}.ro-list-row{display:grid;grid-template-columns:auto 1fr auto;align-items:center;border-bottom:1px solid var(--ro-rule);padding:5px 0;gap:8px}.ro-list-row .ro-portrait{width:36px;height:36px}.ro-list-row strong,.ro-list-row small{display:block}.ro-list-row small{font-size:11px;color:#c2b49e}.ro-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.ro-grid button,.ro-bench button{position:relative;display:flex;align-items:center;justify-content:center;gap:6px;min-height:41px;padding:3px;color:#d7c9ae}.ro-grid .ro-portrait{width:36px;height:36px}.ro-grid b,.ro-bench b{font-size:11px;line-height:1.2;letter-spacing:-.03em}.ro-grid em,.ro-bench em{display:block;color:#d9b674;font-size:11px;font-style:normal;letter-spacing:-1px}.ro-grid button.empty,.ro-bench button.empty{border-style:dashed;background:#36221a;color:#99836d;font-size:13px}.ro-grid button.selected,.ro-bench button.selected{border-color:#e0bd79;box-shadow:inset 0 0 0 1px #c7a76c}.ro-bench{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}.ro-bench button{flex-direction:column;gap:0;min-width:0}.ro-bench .ro-portrait{height:28px;width:28px}.ro-jobs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;margin-top:8px}.ro-job{border:1px solid var(--ro-rule);padding:5px 7px;border-radius:4px}.ro-job strong{font-size:12px}.ro-job small{display:block;font-size:11px;color:#bfb19c}.ro-tiers{display:inline-flex;float:right;gap:2px}.ro-tiers i{font-style:normal;font-size:11px;min-width:14px;text-align:center;color:#d1bfa0;background:#4f372c;border-radius:2px}.ro-tiers .act{color:#332018;background:#d0b375}.ro-tiers .off{opacity:.39;text-decoration:line-through}.ro-relics{display:grid;gap:7px}.ro-folio{display:flex;align-items:center;gap:9px;text-align:left!important}.ro-seal{flex:0 0 32px;height:32px;border:1px solid currentColor;outline:1px solid currentColor;outline-offset:-4px;display:grid;place-items:center;border-radius:3px;font-family:serif;font-weight:bold;transform:rotate(-3deg)}.ro-folio b,.ro-folio small{display:block}.ro-folio small{color:#cdbea4;font-size:12px;line-height:1.35}.ro-folio em{font-style:normal;color:var(--ro-gold);margin-left:auto}.ro-fusion-fx{position:fixed;z-index:9999;top:38%;left:50%;transform:translateX(-50%);pointer-events:none;color:#ffd78c;text-align:center;animation:ro-flare 1.15s both}.ro-fusion-fx :is(svg,.ro-face){display:block;width:84px;height:84px;margin:auto;filter:drop-shadow(0 0 15px #dcba6f)}.ro-fusion-fx strong{font-size:21px;letter-spacing:3px;text-shadow:0 2px #372e23}@keyframes ro-flare{0%{opacity:0;scale:.7}22%{opacity:1;scale:1.15}76%{opacity:1;translate:0 -6px}100%{opacity:0;translate:0 -20px}}
.ro-ui button.ro-peek{background:transparent;box-shadow:none;color:#d1c5a3;font-size:11px;font-weight:500;padding:3px 2px;margin:2px 0;border:0;min-height:25px}.roStatHead,.ro-picked{display:flex;align-items:center;gap:10px}.roStatHead h3{font:700 22px var(--serif,serif);margin:0;color:#f2e2be}.roStatHead h3 em{font:14px serif;color:#d6b575}.roStatHead small,.roStatHead span{font-size:11px;color:#d5c4a4}.roStats{margin-top:9px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}.roStat{display:flex;min-width:0;flex-direction:column;padding:7px 6px;background:#4b2e21;border:1px solid #75533c;border-radius:4px}.roStat>small{color:#dbcaab;font-size:11px}.roStat strong{font:700 19px/1.3 var(--serif,serif);color:#f0ddba;white-space:nowrap}.roStat strong em,.roStat>span{font:500 11px/1.4 var(--sans,sans-serif);color:#d1c0a3}.roEnergyTrack{background:#341c12;height:3px;width:100%;margin-top:3px}.roEnergyTrack i{height:100%;display:block;background:#7fc8b9}.roSkillNote{border-left:2px solid #a39163;padding:4px 8px; margin:9px 0;font-size:12px;color:#e8dabe}.roSkillNote b{color:#f3d194}.roSkillNote p{color:#d1bf9f;font-size:11px;margin:3px 0}.roCompare>label{display:block;padding:5px 0;text-align:right;font-size:11px;color:#d3c0a0}.roCompare select{font-size:11px}.roCompare table{border-collapse:collapse;width:100%;font-size:11px}.roCompare caption{text-align:left;font-size:11px;color:#d4c2a3}.roCompare th,.roCompare td{padding:4px 5px;text-align:center;border-bottom:1px solid #6f4d39}.roCompare tbody th{text-align:left;font-weight:500}.roCompare thead{color:#d9c597}.roUnitLinks{display:flex;flex-wrap:wrap;gap:5px}.roUnitLinks button{font-size:11px}.roUnitLinks button[aria-pressed=true]{border-color:#c7a974}.ro-picked{flex-wrap:wrap;margin:7px 0}@media(max-width:550px){.roStats{grid-template-columns:repeat(3,minmax(0,1fr))}.roStat{padding:4px}.roStat strong{font-size:16px}.roStatHead h3{font-size:19px}}
.ro-roll{margin:2px 0 8px}.ro-roll b{font:700 17px var(--serif,serif)}.ro-roll>div{display:flex;gap:5px}.ro-roll button[aria-pressed=true]{border-color:#dab979;color:#f4d99c;background:#583a2c}.ro-plan{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:3px 8px;margin:6px 0 9px;font-size:12px;color:#e1d2b4}.ro-ui .ro-plan select{min-width:98px;max-width:100%;background:#482a1d;border:1px solid #88684e;color:#f3e8ce;border-radius:5px;padding:5px}.ro-ui .ro-unitOffer{display:flex;flex-direction:column;text-align:left;gap:6px}.ro-ui .ro-unitOffer button{margin:0}.ro-ui .ro-identity{display:flex;align-items:center;gap:4px;background:transparent;border:0;box-shadow:none;padding:0;white-space:normal;text-align:left;min-width:0}.ro-ui .ro-identity .ro-portrait{flex:none;width:52px;height:52px;margin:3px 7px 3px 3px}.ro-identity small{min-height:0;font-size:11px}.ro-ui .ro-starProgress,.ro-ui .ro-trait{font-size:11px;line-height:1.4}.ro-starProgress{color:#6b4a28}.ro-starProgress>span{color:#c8791a;letter-spacing:-1px}.ro-ui .ro-mergeReady{border-color:#a3541a;background:linear-gradient(#fff3c6,#ffd98a);box-shadow:0 2.5px 0 #1a0a05,0 0 14px #ffc75a99}.ro-projection{display:flex;flex-wrap:wrap;align-content:start;gap:3px}.ro-trait{color:#6b4a28;padding:2px 7px;border-radius:7px;background:#e5cd9a}.ro-trait.gain{color:#1f5f38;background:#d5ecc0}.ro-trait.loss{color:#9c2f18;background:#f7d9c6}.ro-ui .ro-unitOffer>.ro-btn-gold{margin-top:auto}.ro-lockInfo{color:#e2c88c;font-size:12px;margin:0 0 7px}.ro-lanes{display:grid;grid-template-columns:repeat(3,1fr);font-size:11px;color:#d5c3a2;text-align:center;gap:4px;margin-bottom:4px}.ro-grid [data-ro-slot],.ro-bench [data-ro-slot]{touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}.ro-ui .ro-drag-source{border-color:#e2c783;opacity:.72}.ro-ui .ro-drop-target{outline:2px solid #e1c58c;outline-offset:-2px;background:#6d4a35}
@media(max-width:820px){
 .ro-ui{font-size:14px}.ro-ui button,.ro-ui button.ro-peek{min-height:44px;touch-action:manipulation}.ro-ui [data-ro-slot]{touch-action:none}.ro-grid button{min-height:52px}.ro-bench button{min-height:48px}.ro-grid b,.ro-bench b{font-size:12px}.ro-ui .ro-tabs{margin-bottom:9px}.ro-ui .ro-shop{grid-template-columns:1fr;gap:6px}.ro-ui .ro-unitOffer{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"identity buy" "progress buy" "traits traits";align-items:center;gap:1px 6px;padding:6px 10px}.ro-ui .ro-identity{grid-area:identity;width:max-content;max-width:100%}.ro-ui .ro-identity small{font-size:12px}.ro-identity strong{font:900 17px/1.2 var(--serif,serif);letter-spacing:-.03em}.ro-ui .ro-starProgress{grid-area:progress}.ro-ui .ro-projection{grid-area:traits}.ro-ui .ro-unitOffer>.ro-btn-gold{grid-area:buy;width:auto;margin:0;white-space:normal;max-width:100px}.ro-ui .ro-plan select{min-height:44px;font-size:13px}.ro-ui .ro-roll button{font-size:12px}.ro-ui details>summary{min-height:44px;align-content:center}.ro-ui .ro-job small{font-size:11px}.ro-ui .ro-lockInfo{margin-top:3px}.ro-ui .ro-unitOffer .ro-starProgress{font-size:12px}
}
@media(max-width:360px){.ro-ui .ro-bench{grid-template-columns:repeat(3,minmax(0,1fr))}.ro-ui .ro-bench button{flex-direction:row;gap:6px}.ro-grid .ro-portrait{height:28px;width:28px}.ro-ui .ro-roll{flex-wrap:wrap}}
.ro-ui [data-ro-slot].empty,body[data-phase="combat"] .ro-ui [data-ro-slot]{touch-action:pan-y pinch-zoom}
@media(prefers-reduced-motion:reduce){.ro-fusion-fx{animation:none}}
</style>`;
  let previewSeat=null,activeTab='recruit';
  function tab(k){if(!['recruit','formation','fusion'].includes(k))return;activeTab=k;refresh();}
  function planningSeat(){
    const team=deployed().sort((a,b)=>a.slot-b.slot);
    if(previewSeat!=null&&team.some(u=>u.slot===previewSeat))return previewSeat;
    return team.length<cap()?null:team[0]?.slot??null;
  }
  function setPreview(raw){
    const i=raw===''?null:Number(raw);
    if(i!==null&&(!Number.isInteger(i)||i<0||i>=9||!find(i)))return false;
    previewSeat=i;refresh();return true;
  }
  function teamCounts(types){
    const counts=Object.fromEntries(Object.keys(JOBS).map(k=>[k,0]));
    for(const t of new Set(types))for(const job of H[t].tags)counts[job]++;
    return counts;
  }
  function projection(type,seat){
    const before=synergies(),after=teamCounts([...deployed().filter(u=>u.slot!==seat).map(u=>u.type),type]);
    const changes=Object.keys(JOBS).map(job=>({job,before:before[job],after:after[job],delta:Math.round((jobBonus(job,after[job])-jobBonus(job,before[job]))*100)}));
    return changes.filter(row=>row.before!==row.after).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)||b.delta-a.delta);
  }
  function previewHTML(t){
    const rows=projection(t,planningSeat());
    if(!rows.length)return '<span class="ro-trait">직업 인원 유지</span>';
    return rows.map(r=>'<span class="ro-trait '+(r.delta>0?'gain':r.delta<0?'loss':'')+'">'+r.job+' '+r.before+'→'+r.after+(r.delta?' · '+JOBS[r.job].effect+' '+(r.delta>0?'+':'')+r.delta+'%p':'')+'</span>').join('');
  }
  function previewControl(){
    const team=deployed().sort((a,b)=>a.slot-b.slot),seat=planningSeat();
    const options=(team.length<cap()?'<option value="">빈 출전 자리</option>':'')+team.map(u=>'<option value="'+u.slot+'" '+(seat===u.slot?'selected':'')+'>'+H[u.type].name+' · '+(u.slot+1)+'번과 교대</option>').join('');
    return '<label class="ro-plan"><span>출전 시너지 미리보기</span><select aria-label="가상 배치 대상" onchange="Roster.setPreview(this.value)">'+options+'</select></label>';
  }
  function card(t){
    const h=H[t],n=regularCopies(t).length,combine=n===2,cost=recruitPrice(t,true);
    const action=combine?'고용·2성 합성':'고용';
    const progress=combine?'다음 한 명으로 2성 합성':n>=3?'1성 셋 보유 · 합성 가능':'2성까지 '+(3-n)+'명';
    const pieces=Math.min(3,n);
    const disabled=!preparing()||S.gold<cost||(!combine&&!roomForHire());
    return '<article class="ro-card ro-unitOffer '+(combine?'ro-mergeReady':'')+'">'+
      '<button class="ro-identity" onclick="Roster.inspectType(\''+t+'\')" aria-label="'+h.name+' 7개 능력치 보기">'+portrait(t)+'<span><strong>'+h.name+'</strong><small>'+skills[t].role+' · 능력치 ›</small></span></button>'+
      '<div class="ro-starProgress"><span aria-hidden="true">'+'◆'.repeat(pieces)+'◇'.repeat(3-pieces)+'</span> '+progress+'</div>'+
      '<div class="ro-projection">'+(combine?'<span class="ro-trait">합성 후 직업 인원 유지</span>':previewHTML(t))+'</div>'+
      '<button class="ro-btn-gold" onclick="Roster.recruit(\''+t+'\',true,'+combine+')" '+(disabled?'disabled':'')+'>'+cost+'냥 '+action+'</button></article>';
  }
  function rowsFixed(){return `<details><summary>지정 고용 · 전체 영웅 ${IDS.length}종</summary>${IDS.map(t=>{const combine=regularCopies(t).length===2,cost=recruitPrice(t,false);return `<div class="ro-list-row">${portrait(t)}<span><strong>${H[t].name}</strong><small>${skills[t].role} · ${skills[t].name}</small><button class="ro-peek" onclick="Roster.inspectType('${t}')">능력치 보기 ›</button></span><button ${!canHire(t)||!preparing()||S.gold<cost||(!combine&&!roomForHire())?'disabled':''} onclick="Roster.recruit('${t}',false,${combine})">${canHire(t)?cost+'냥 '+(combine?'고용·2성 합성':'고용'):'훈련소 2단계'}</button></div>`;}).join('')}<p class="ro-cap">지정 고용은 기본가에 8냥을 더합니다. 같은 날 같은 병종을 다시 지정하면 6냥씩, 최대 18냥이 더 붙습니다. 훈련소 2단계 또는 넷째 날에 전 병종을 고용할 수 있습니다.</p></details>`;}
  function squadSlot(i){
    const u=find(i),label=(i<9?'진형':'대기석')+' '+(i<9?i+1:i-8)+' '+(u?H[u.type].name:'빈자리'),selected=S.rosterSelected===i;
    return '<button class="'+(u?'filled':'empty')+' '+(selected?'selected':'')+'" data-ro-slot="'+i+'" onclick="Roster.slotClick(event,'+i+')" onpointerdown="Roster.grab(event,'+i+')" ontouchmove="Roster.touchDrag(event)" onpointermove="Roster.drag(event)" onpointerup="Roster.drop(event)" onpointercancel="Roster.cancelDrag(event)" onlostpointercapture="Roster.cancelDrag(event)" aria-pressed="'+selected+'" aria-label="'+label+'">'+(u?portrait(u.type,u.star)+'<b>'+H[u.type].name+'<em>'+'★'.repeat(u.star)+(u.contractEnd?' 傭':'')+'</em></b>':'＋')+'</button>';
  }
  let gesture=null,ignoreClickUntil=0;
  function grab(e,from){
    ignoreClickUntil=0;
    if(!preparing()||!find(from)||e.isPrimary===false||e.button!==0)return;
    if(gesture)cancelDrag();
    gesture={id:e.pointerId,from,x:e.clientX,y:e.clientY,el:e.currentTarget,target:null,moved:false};
    try{gesture.el.setPointerCapture(e.pointerId);}catch{}
  }
  function hitCell(e){return document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-ro-slot]');}
  function drag(e){
    const g=gesture;if(!g||g.id!==e.pointerId)return;
    if(!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<9)return;
    g.moved=true;g.el.classList.add('ro-drag-source');
    const next=hitCell(e);
    if(g.target!==next){g.target?.classList.remove('ro-drop-target');g.target=next;if(next!==g.el)next?.classList.add('ro-drop-target');}
  }
  function touchDrag(e){
    if(gesture?.moved&&gesture.el===e.currentTarget&&e.touches.length===1&&e.cancelable)e.preventDefault();
  }
  function cancelDrag(e){
    const g=gesture;if(!g||(e&&g.id!==e.pointerId))return;
    gesture=null;
    g.el.classList.remove('ro-drag-source');g.target?.classList.remove('ro-drop-target');
  }
  function drop(e){
    const g=gesture;if(!g||g.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-g.x,e.clientY-g.y)>=9)g.moved=true;
    if(!g.moved){cancelDrag(e);return;}
    const target=hitCell(e);cancelDrag(e);e.preventDefault();
    ignoreClickUntil=performance.now()+300;
    if(target&&g.el.isConnected)movePair(g.from,Number(target.dataset.roSlot),g.el);
  }
  function slotClick(e,slotIndex){
    if(e.detail!==0&&performance.now()<ignoreClickUntil){ignoreClickUntil=0;return false;}
    return slot(slotIndex);
  }
  function jobsHTML(){const counts=synergies();return `<div class="ro-jobs">${Object.entries(JOBS).map(([job,rule])=>{const available=IDS.filter(t=>H[t].tags.includes(job)).length,n=counts[job],extra=jobBonus(job,n);return `<div class="ro-job"><strong>${job} ${n}</strong><span class="ro-tiers">${[2,4,6].map((v,j)=>`<i class="${v>available?'off':n>=v?'act':''}" title="${v>available?'시험본 달성 불가':`${v}종 · +${Math.round(rule.values[j]*100)}%`}">${v}</i>`).join('')}</span><small>${rule.effect} +${Math.round(extra*100)}%</small></div>`;}).join('')}</div>`;}
  let focusCard={uid:null,type:'gunner',mercenary:false};
  function inspect(uid){
    const u=S.units.find(x=>x.uid===uid);if(!u)return false;
    focusCard={uid:u.uid,type:u.type,mercenary:false};openPanel('soldier');return true;
  }
  function inspectType(type,mercenary=false){
    if(!H[type])return false;
    focusCard={uid:null,type,mercenary:!!mercenary};openPanel('soldier');return true;
  }
  function currentCard(){
    const u=S.units.find(x=>x.uid===focusCard.uid);if(u)return u;
    const preview={uid:null,slot:-1,type:focusCard.type,star:1,contractEnd:focusCard.mercenary?S.wave+1:0};
    preview.hp=stats(preview).hp;return preview;
  }
  const fmt=n=>Number(n.toFixed(1)).toLocaleString('ko-KR',{maximumFractionDigits:1});
  function statTile(name,value,unit,note,extra=''){
    return '<div class="roStat"><small>'+name+'</small><strong>'+value+' <em>'+unit+'</em></strong><span>'+note+'</span>'+extra+'</div>';
  }
  function statSheet(u){
    const d=H[u.type],tech=skills[u.type];
    const target=S.phase==='combat'?Battle.info():null,m=combatStats(u,target),active=u.uid!=null&&u.slot>=0&&u.slot<9&&S.phase==='combat';
    const rate=m.attackSpeed.toFixed(2),reduction=Math.round(100*m.reduction),cur=active?m.energy:m.energyStart;
    const deff=reduction<0?'받는 피해 +'+(-reduction)+'%':'받는 피해 −'+reduction+'%';
    const label={damage:'기술 추가 피해',heal:'기술 회복량',shield:'기술 보호막'}[tech.kind];
    const gap=m.energyMax-cur>0?Math.ceil(m.energyMax-cur)+' 더 모으면 발동':'발동 대기';
    const art=window.ACTOR_SPRITES?.[u.type];
    const figure=art?'<img class="ro-battle-portrait" src="'+art+'" alt="">':portrait(u.type,u.star);
    return '<div class="roStatHead">'+figure+'<div><small>'+tech.role+' · '+(u.uid==null?'영입 예상':u.slot<9?'출전':'대기석')+'</small><h3>'+(Annals.name(u)||d.name)+' <em>'+'★'.repeat(u.star)+'</em></h3><span>'+(u.uid==null?'':d.name+' · ')+d.tags.join(' · ')+(u.contractEnd?' · 용병':'')+'</span></div></div>'+(u.uid==null?'':Annals.card(u))+
      '<div class="roStats">'+statTile('체력',Math.ceil(m.health)+' / '+m.hp,'','남은 체력 / 최대')+
      statTile('방어력',fmt(m.defense),'',deff)+statTile('공격력',fmt(m.attack),'','기본 1타 · 방어 전')+
      statTile('공격속도',rate,'회/초','한 번에 '+(1/m.attackSpeed).toFixed(2)+'초')+
      statTile('기력',Math.floor(cur)+' / '+m.energyMax,'',active?gap:'밤 시작 / 발동 비용','<i class="roEnergyTrack"><i id="roEnergyMeter" style="width:'+Math.min(100,cur/m.energyMax*100)+'%"></i></i>')+
      statTile('사거리',fmt(m.range/80),'칸','진형 가로 1칸 = 80')+statTile('기술위력',fmt(m.skillPower),'',label)+'</div>'+
      '<div class="roSkillNote"><b>'+tech.name+'</b> '+tech.desc+'<p>기력 '+tech.cost+'에 자동 발동 · 초당 +'+tech.regen+' · 공격 행동 +'+tech.gain+' · 피격 실피해의 45% 충전(건당 최대 '+tech.taken+')</p>'+
      '<p>'+ (active?'이번 밤 발동 '+(u.skillCasts||0)+'회 · ':'')+(u.rxBuff?Rx.verbs(u.rxBuff.name).use+' '+u.rxBuff.name+' · ':'')+
      (target?'현재 전황 목표 '+target.name:'일반 목표 기준')+' · 기상 '+(typeof DayClimate!=='undefined'?DayClimate.current().label:'평온')+
      (u.skillShield>0&&active?' · 기술 보호막 '+Math.ceil(u.skillShield):'')+'</p></div>';
  }
  let compareWith='guard';
  function compareType(type){if(H[type]){compareWith=type;refresh();}}
  function comparison(current){
    const other=current!==compareWith?compareWith:IDS.find(t=>t!==current);
    const values=t=>{const h=H[t],k=skills[t];return [h.hp,h.def,h.atk,(1/h.period).toFixed(2)+'회/초',k.start+' / '+k.cost,fmt(h.range/80)+'칸',k.power+' '+({damage:'피해',heal:'회복',shield:'보호막'}[k.kind])];};
    const a=values(current),b=values(other),fields=['체력','방어력','공격력','공격속도','기력 시작 / 최대','사거리','기술위력'];
    return '<details class="roCompare"><summary>다른 병종과 기본 능력치 비교</summary><label>비교 병종 <select onchange="Roster.compareType(this.value)">'+IDS.filter(t=>t!==current).map(t=>'<option value="'+t+'" '+(t===other?'selected':'')+'>'+H[t].name+'</option>').join('')+'</select></label><table><caption>1성 상비병 · 수련과 전장 보정 전</caption><thead><tr><th>항목</th><th>'+H[current].name+'</th><th>'+H[other].name+'</th></tr></thead><tbody>'+fields.map((f,i)=>'<tr><th scope="row">'+f+'</th><td>'+a[i]+'</td><td>'+b[i]+'</td></tr>').join('')+'</tbody></table></details>';
  }
  function soldierPanel(){
    const u=currentCard(),others=S.units.filter(x=>x.slot<9).sort((a,b)=>a.slot-b.slot);
    return '<div id="roStatSheet">'+statSheet(u)+'</div>'+comparison(u.type)+'<div class="ro-title">병종 장부 <small>현재 진형 기준 · 1성</small></div><div class="roUnitLinks">'+IDS.map(t=>'<button onclick="Roster.inspectType(&quot;'+t+'&quot;)" '+(u.type===t&&u.uid==null?'aria-pressed="true"':'')+'>'+H[t].name+'</button>').join('')+'</div><div class="ro-title">내 출전 병사</div><div class="roUnitLinks">'+others.map(x=>'<button onclick="Roster.inspect('+x.uid+')" '+(u.uid===x.uid?'aria-pressed="true"':'')+'>'+H[x.type].name+' '+('★'.repeat(x.star))+'</button>').join('')+'</div>';
  }
  function live(){
    if(typeof activePanel==='undefined'||activePanel!=='soldier')return;
    const el=document.getElementById('roStatSheet');if(!el)return;
    const html=statSheet(currentCard());if(el._statsMarkup!==html){el.innerHTML=html;el._statsMarkup=html;}
  }
  function pickedDetail(){
    const u=Number.isInteger(S.rosterSelected)?find(S.rosterSelected):null;if(!u)return '';
    return '<div class="ro-picked"><strong>'+Annals.name(u)+' · '+H[u.type].name+'</strong> <button onclick="Roster.inspect('+u.uid+')">7개 능력치 ›</button>'+
      (preparing()&&u.slot>=9?'<button onclick="Roster.dismiss('+u.uid+')">'+(dismissTarget===u.uid?'귀환 확정':'대기석 귀환')+' · '+(u.contractEnd?0:Math.floor(H[u.type].price*3**(u.star-1)/2))+'냥</button>':'')+'</div>';
  }
  function formation(){return `<div class="ro-title">출전 진형 <small>${deployed().length} / ${cap()}명</small></div><div class="ro-cap">${preparing()?'병사를 끌거나, 병사와 옮길 칸을 차례로 누르세요.':'병사를 누르면 현재 능력치와 기력을 볼 수 있습니다.'}</div><div class="ro-lanes"><span>후열</span><span>중열</span><span>전열 →</span></div><div class="ro-grid">${Array.from({length:9},(_,i)=>squadSlot(i)).join('')}</div><div class="ro-title">대기석 <small>${S.units.length-deployed().length} / 6명</small></div><div class="ro-bench">${Array.from({length:6},(_,i)=>squadSlot(9+i)).join('')}</div>${pickedDetail()}<details open><summary>직업 시너지</summary>${jobsHTML()}<div class="ro-cap">같은 영웅은 1종으로 계산합니다. 취소선은 이번 판본에서 달성할 수 없는 단계입니다.</div></details>`;}
  function fusionPanel(){
    const groups=new Map();for(const u of S.units){if(u.contractEnd)continue;const key=`${u.type}:${u.star}`;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(u);}
    return `<div class="ro-title">성급 합성 <small>진형 · 대기석 통합</small></div><div class="ro-cap">같은 영웅 3명을 모으면 다음 성급으로 합성합니다. 3성부터 엽전으로 영구 수련을 할 수 있습니다.</div>${[...groups.values()].sort((a,b)=>b.length-a.length).map(a=>{const u=a[0],d=H[u.type],max=u.star===3,cost=10+trainingLv(u.type)*2;return `<div class="ro-list-row">${portrait(u.type,u.star)}<span><strong>${d.name} <em style="font-style:normal;color:#c4a361">${'★'.repeat(u.star)}</em></strong><small>${max?`수련 ${trainingLv(u.type)} · ${trainingXP(u.type)} / ${nextTrainingXP(u.type)} 경험치`:`${Math.min(3,a.length)} / 3명 · 공격력 ${stats(u).atk}`}</small></span>${max?`<button onclick="Roster.drill(${u.uid})" ${!preparing()||S.gold<cost?'disabled':''}>수련 ${cost}냥</button>`:`<button ${a.length<3||!preparing()?'disabled':''} onclick="Roster.fuse('${u.type}',${u.star})">${u.star+1}성 합성</button>`}</div>`;}).join('')}`;
  }
  // What a relic does, and how far taking it (pick) would carry its family toward the next shared effect.
  function relicInfo(id,pick){
    const [name,,desc]=R[id],rank=S.relics?.[id]||0,key=journeyFamily(id),f=collections[key],count=familyCount(key);
    const after=count+(pick&&!rank?1:0),unlocked=!!pick&&!rank&&(after===2||after===4),tier=unlocked?after:after<2?2:after<4?4:0;
    return {name,desc,rank,key,family:f.name,mark:f.mark,color:f.color,count,after,unlocked,tier,effect:tier?f[tier===2?'two':'four']:''};
  }
  const relicFamilies=()=>Object.entries(collections).map(([key,f])=>({key,name:f.name,mark:f.mark,count:familyCount(key)}));
  function relicCard(id,pick){
    const {name,desc,rank,family,color,mark,count,after,unlocked,tier,effect:next}=relicInfo(id,pick);
    const progress=pick&&rank?'같은 유물 강화 · '+count+'종 유지':pick?count+' → '+after+'종':count+'종 소장';
    const tag=pick?'button':'div';
    return '<'+tag+' class="ro-folio ro-relicPick" '+(pick?'type="button" onclick="Roster.takeRelic(&quot;'+id+'&quot;)"':'')+'>'+
      '<span class="ro-relicArt" style="--tone:'+color+'">'+RelicArt.svg(id)+'<i>'+mark+'</i></span><span class="ro-relicBody"><small class="ro-family">'+family+' · '+progress+'</small>'+
      '<b>'+name+(rank?' <i>×'+(pick?rank+1:rank)+'</i>':'')+'</b><small>'+desc+'</small>'+
      (pick&&tier?'<small class="ro-pickEffect '+(unlocked?'ready':'')+'">'+(unlocked?'이번 선택으로 개방':'다음 '+tier+'종')+' · '+next+'</small>':'')+
      '</span></'+tag+'>';
  }
  function collectionList(owned){
    return '<details class="ro-collection"><summary>유물 계통과 보유 목록 · '+owned.length+' / '+Object.keys(R).length+'종</summary>'+
      Object.entries(collections).map(([key,f])=>{
        const ids=f.ids.filter(id=>S.relics?.[id]>0),n=ids.length;
        return '<section><b style="color:'+f.color+'">'+f.name+' · '+n+'종</b>'+
          [[2,f.two],[4,f.four]].map(([tier,text])=>'<p><strong>'+(n>=tier?'발동 중':'미개방')+' · '+tier+'종</strong> '+text+'</p>').join('')+
          (ids.length?'<p class="ro-ownedNames">'+ids.map(id=>R[id][0]+' ×'+S.relics[id]).join(' · ')+'</p>':'')+'</section>';
      }).join('')+'</details>';
  }
  function relicPanel(){
    const owned=Object.keys(S.relics||{}).filter(id=>journeyFamily(id)&&S.relics[id]>0);
    const picking=S.phase==='relic',offer=picking?relicChoices():[],award=collections[S.relicDraftFamily]?.name;
    const head=picking?'<div class="ro-title">이번 도전의 유물 하나 선택</div><p class="ro-cap">'+
      (award?'장정 보상으로 '+award+' 유물 한 자리가 확보됐습니다.':'같은 계통의 서로 다른 유물을 2종·4종 모으면 효과가 열립니다.')+'</p>'+
      '<div class="ro-relics">'+offer.map(id=>relicCard(id,true)).join('')+'</div>':'<p class="ro-cap">유물과 계통 효과는 이번 도전에 적용됩니다. 사흘마다 한 가지를 고릅니다.</p>';
    return head+collectionList(owned)+(!picking&&owned.length?'<div class="ro-title">현재 유물 효과</div><div class="ro-relics">'+owned.map(id=>relicCard(id,false)).join('')+'</div>':'');
  }
  function recruitment(){
    const offers=S.recruitOffers||[],locked=!!S.recruitLocked&&offers.length>0;
    return '<div class="ro-roll"><b>모집 명단</b><div><button onclick="Roster.toggleLock()" aria-pressed="'+locked+'" '+(!preparing()||!offers.length?'disabled':'')+'>'+(locked?'명단 잠금 풀기':'내일까지 잠금')+'</button> <button onclick="Roster.reroll()" '+(!preparing()||locked||(!S.relicCampRefresh&&S.gold<3)?'disabled':'')+'>'+(S.relicCampRefresh?'무료 갱신 · 1회':'갱신 3냥')+'</button></div></div>'+
      (locked?'<p class="ro-lockInfo">내일 한 번, 남은 후보를 그대로 만납니다.</p>':'')+
      (offers.length?previewControl()+'<div class="ro-shop">'+offers.map(card).join('')+'</div>':'<p class="ro-cap">모든 후보를 고용했습니다. 명단을 갱신하거나 다음 날 새 후보를 만나세요.</p>')+
      rowsFixed()+levyPanel()+'<div class="ro-title">대기석 <small>'+S.units.filter(u=>u.slot>=9).length+' / 6명</small></div><div class="ro-bench">'+Array.from({length:6},(_,i)=>squadSlot(9+i)).join('')+'</div>';
  }
  function panel(key){
    let contents;
    if(key==='soldier')contents=soldierPanel();
    else if(key==='relics')contents=relicPanel();
    else if(key==='fusion')contents=fusionPanel();
    else if(key==='formation'||key==='roster')contents=formation();
    else {
      const tabs=[['recruit','모집'],['formation','진형'],['fusion','합성'+(fusible().length?' '+fusible().length:'')]];
      const nav='<nav class="ro-tabs" aria-label="군영">'+tabs.map(([k,n])=>'<button class="'+(activeTab===k?'on':'')+'" aria-pressed="'+(activeTab===k)+'" onclick="Roster.tab(&quot;'+k+'&quot;)">'+n+'</button>').join('')+'</nav>';
      contents=nav+(activeTab==='formation'?formation():activeTab==='fusion'?fusionPanel():recruitment());
    }
    return style+'<div class="ro-ui">'+contents+'</div>';
  }
  const relics=Object.fromEntries(Object.entries(R).map(([id,[name,group,desc,key,value]])=>[id,{id,name,group,desc,key,value}]));
  return {heroes:H,skills,relics,jobs:JOBS,journeyFamily,journeyCounts,journeyNext,chooseAutoRelic,relicHarvest,relicDose,init,cap,company,stats,combatStats,inspect,inspectType,compareType,live,mod,synergies,bonus,portrait,panel,slot,slotClick,grab,drag,touchDrag,drop,cancelDrag,tab,setPreview,toggleLock,projection,give,randomHire,canHire,recruit,recruitPrice,roomForHire,draft,hireMerc,reroll,fusible,fuse,dismiss,drill,trainingXP,trainingLv,onWave,relicChoices,relicInfo,relicFamilies,takeRelic,freeRelic};
})();
if(typeof window!=='undefined')window.Roster=Roster;

/* What a boss says when it arrives and what the night records when it falls.
   Every line is invented story text; the reminder beneath a line repeats the foe's own trait and counter. */
const BossLines=(()=>{
  // enter: spoken by the boss. fall: a line of narration from the keeper's night log.
  const lines={
    // Leaders of the eleven regions (CampaignBook node.boss).
    '당귀 귀약수':{enter:'약장으로… 날 그 어두운 약장 밑으로 돌려보내 다오.',fall:'시커먼 진물이 빠져나간 자리에, 마른 당귀 한 뿌리만 덩그러니 남았다.'},
    '나루 시근귀':{enter:'밧줄을 다오. 아직 짐을 다 못 내렸다…',fall:'죽은 짐꾼이 쥐고 있던 밧줄을 놓고 검푸른 강물로 돌아갔다.'},
    '허약귀':{enter:'창을 든 팔이 천근만근이지? 그만 내려놓거라.',fall:'꺼져 있던 장정들의 기력패에 하나둘 다시 불이 들어왔다.'},
    '혈허귀':{enter:'붉은 실 끝에 누가 있는지 궁금하냐? 네 병사들 낯빛부터 살펴라.',fall:'저주의 문양이 바래고, 바닥엔 붉은 실 한 가닥만 남았다.'},
    '불면귀':{enter:'자거라. 내가 네 이름을 부르면, 꿈속에서 대답만 하거라.',fall:'활인서의 침상이 마침내 고요해졌다. 파수꾼이 비로소 눈을 붙인다.'},
    '역참 융합귀':{enter:'우리는 여럿이다. 하나를 베어 봐야 나머지가 길을 틀어막을 뿐.',fall:'엉켜 있던 뿌리가 스르르 풀리며 막혔던 고갯길이 다시 열렸다.'},
    '열독귀':{enter:'장부는 진작 다 태워 버렸다. 다음은 네 약첩 차례다.',fall:'불길이 잦아든 잿더미 속에서 끝내 그을리지 않은 겹장이 나왔다.'},
    '한궐귀':{enter:'약궤를 연 손끝부터 굳어 갈 테다. 너희도 약궤를 열었다는 걸 잊지 마라.',fall:'약궤 안쪽에 껴 있던 두꺼운 성에가 그제야 녹아내렸다.'},
    '습담귀':{enter:'이 선창은 내 것이다. 물에 젖은 건 죄다 내 품으로 가라앉는다.',fall:'시커먼 점액이 강물에 풀려 흩어지며 선창 길목이 트였다.'},
    '향약 융합귀':{enter:'받은 이의 이름은 지워 버렸다. 네놈들 이름도 한쪽 장부에만 남겨 주마.',fall:'서로 휘감겼던 뿌리가 풀리자, 찢긴 종이 반 장이 바닥에 툭 떨어졌다.'},
    // Every tenth night (Battle.bosses).
    '검은 상여':{enter:'상여가 멈추는 집마다 곡소리가 터지지. 오늘은 네 약방 앞이다.',fall:'상두꾼들이 안개처럼 흩어지고, 빈 상여만 길 위에 남았다.'},
    '혈괴대장':{enter:'그깟 약첩으로 이 갑주에 흠집이나 내겠느냐? 성문을 부수고 들어가 주마.',fall:'핏빛 갑주가 쩍 갈라지며 안쪽에서 마른 바람만 휑하니 새어 나왔다.'},
    '한빙괴왕':{enter:'손끝부터 얼려 주마. 약탕기 밑불도 오래 못 갈 테다.',fall:'매서운 서리가 걷히자 식어 가던 약탕기에서 다시 김이 피어올랐다.'},
    '구담귀모':{enter:'내 새끼들은 베어도 줄지 않는다. 하나가 둘이 되고, 둘이 넷이 될 뿐이지.',fall:'끈적한 웅덩이가 바짝 말라붙으며 발 디딜 땅이 드러났다.'},
    '신사괴질대귀':{enter:'서쪽 변방에서 도성까지 짓밟고 온 병이다. 이깟 시골 약방이 나를 막겠다고?',fall:'괴질의 큰 귀신이 무너졌다. 멀리서 고을의 첫닭이 운다.'},
    // The final enemy speaks once per contract stage.
    '백귀무당':{enter:'어서 오너라, 약방 주인. 나도 한때는 문 두드리는 이를 내치지 않았지.',
      phase:{2:'아직 두 겹의 계약이 남았다. 내가 바친 이름들이 나를 지킬 테니.',3:'내 얼굴이… 이 손이… 잿더미가 되어도 네놈들만은 끌고 가마!'},
      fall:'무당의 머리가 눈처럼 희게 세고, 매달려 있던 이름들이 하나씩 풀려났다.'}
  };
  function has(name){return Object.hasOwn(lines,name);}
  function counter(e){
    const rx=e.rx?'대응 약첩 '+e.rx:'';
    return [e.trait,rx].filter(Boolean).join(' · ');
  }
  function show(kind,name,text,note,color,art){
    if(typeof document==='undefined')return;
    const host=document.getElementById('fieldVfx');
    if(!host||typeof host.append!=='function')return;
    // One voice at a time: a new form's name band must not be read through the last form's words.
    for(const old of host.querySelectorAll?.('.bossLine')||[])old.remove();
    const el=document.createElement('div');
    el.className='bossLine '+kind;
    if(color&&el.style?.setProperty)el.style.setProperty('--boss',color);
    const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    el.innerHTML=(art?'<i class="blFace" style="background-image:url('+esc(art)+')"></i>':'')+(kind==='fall'?'<i class="blSeal" aria-hidden="true">封</i>':'')+'<b>'+esc(name)+'</b><q>'+esc(text)+'</q>'+(note?'<small>'+esc(note)+'</small>':'');
    host.append(el);
    setTimeout(()=>{el.classList.add('leaving');setTimeout(()=>el.remove(),520);},kind==='fall'?3600:typeof NightStage!=='undefined'&&NightStage.active()?6600:4600);
  }
  // What stands over the name in the entrance scene: the night and the kind of meeting, or the stage of the last fight.
  function over(e,stage){
    if(stage)return e.name+' '+stage+'단계';
    if(e.campaignFinal)return Daybook.dayName(S.wave)+' 밤 · 백두산 결전';
    return e.boss?Daybook.dayName(S.wave)+' 밤 · 스테이지 보스':(Arts.grade(e)?'보스 · ':'첫 조우 · ')+Battlefields.current().name;
  }
  function say(b,kind,e,text,note,stage,label){
    if(!b||!text)return false;
    // The night log keeps the latest line so it can be read after the banner leaves the field.
    b.said={kind,name:e.name,text};
    if(kind==='enter'&&typeof BossScene!=='undefined'&&(stage||!beaten(e))&&BossScene.call({battle:b,key:CombatSprites.enemyKey(e),id:e.speaks+(stage||''),over:over(e,stage),name:label||(e.campaignHerb?e.name:e.speaks),text,note,color:e.color,phase:stage})){CombatFX.hush();return true;}
    show(kind,e.name,text,note,e.color,typeof CombatSprites!=='undefined'?window.ACTOR_SPRITES?.[CombatSprites.enemyKey(e)]:'');
    return true;
  }
  // A regional leader already put down once speaks from the ribbon only.
  const beaten=e=>!e.boss&&!!(e.commanderNode&&S.meta.commanderRecord?.[e.commanderNode]);
  // Regions without a commander: on the first night there, the first ghost of the region's own kind speaks for it.
  function regional(e){
    if(typeof Campaign==='undefined'||!CampaignEnemies.active())return '';
    const node=CampaignBook.nodes.find(n=>n.id===Campaign.nodeId());
    if(!node||node.rx||!has(node.boss)||e.campaignFamily!==node.ghost)return '';
    return Battlefields.cleared(node.id)>0?'':node.boss;
  }
  function enter(b,e){
    if(!e||!b)return e;
    let key='';
    if((e.boss||e.commanderNode||e.lord)&&has(e.name))key=e.name;
    else if(!b.regionSpoke&&!Battle.rankSpec({rank:2})?.commanderNode&&(key=regional(e)))b.regionSpoke=true;
    if(key){e.speaks=key;say(b,'enter',e,lines[key].enter,counter(e));}
    return e;
  }
  function phase(b,e,n,label=''){
    const text=lines[e?.speaks]?.phase?.[n];
    if(text)say(b,'enter',e,text,counter(e),n,label);
  }
  function fall(b,e){
    if(!e||e.tiny||!e.speaks||!has(e.speaks))return;
    say(b,'fall',e,lines[e.speaks].fall,'');
  }
  function logLine(b){
    const s=b?.said;if(!s)return '';
    return s.kind==='fall'?s.text:s.name+' · “'+s.text+'”';
  }
  return {lines,has,enter,phase,fall,logLine};
})();

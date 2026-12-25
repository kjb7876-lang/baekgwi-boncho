/* What a boss says when it arrives and what the night records when it falls.
   Every line is invented story text; the reminder beneath a line repeats the foe's own trait and counter. */
const BossLines=(()=>{
  // enter: spoken by the boss. fall: a line of narration from the keeper's night log.
  const lines={
    // Leaders of the eleven regions (CampaignBook node.boss).
    '당귀 귀약수':{enter:'약장으로… 약장 밑으로 돌려보내 다오.',fall:'뿌리에서 검은 물이 빠지고, 당귀 한 뿌리만 길에 남았다.'},
    '나루 시근귀':{enter:'밧줄을 다오. 나는 아직 짐을 다 내리지 못했다.',fall:'죽은 짐꾼이 밧줄을 놓고 강물로 돌아갔다.'},
    '허약귀':{enter:'창을 든 팔이 무겁지? 그대로 내려놓아라.',fall:'꺼졌던 기력패에 하나씩 불이 돌아왔다.'},
    '혈허귀':{enter:'붉은 실 끝에 누가 있는지 궁금하냐. 네 병사들 낯빛부터 살펴라.',fall:'약포의 문양이 바래고, 붉은 실 한 가닥이 손에 남았다.'},
    '불면귀':{enter:'자거라. 내가 이름을 부르면 꿈속에서 대답만 하면 된다.',fall:'활인서의 침상이 조용해졌다. 파수꾼이 비로소 눈을 붙인다.'},
    '역참 융합귀':{enter:'우리는 여럿이다. 하나를 베어도 나머지가 길을 막는다.',fall:'얽힌 뿌리가 풀리고 고갯길이 다시 드러났다.'},
    '열독귀':{enter:'장부는 모두 태웠다. 다음은 네 약첩이다.',fall:'불길이 잦아든 재 속에서 그을리지 않은 겹장이 나왔다.'},
    '한궐귀':{enter:'약궤를 연 손부터 굳는다. 너희도 문을 열었지.',fall:'약궤 안쪽의 성에가 그제야 녹아내렸다.'},
    '습담귀':{enter:'이 선창은 내 것이다. 젖은 것은 모두 내게로 가라앉는다.',fall:'검은 점액이 물에 풀리고 선창의 길목이 열렸다.'},
    '향약 융합귀':{enter:'받은 이의 이름은 지웠다. 너희 이름도 한쪽 장부에만 남겨 주마.',fall:'서로 감겼던 뿌리가 풀리고, 종이 반 장이 바닥에 떨어졌다.'},
    // Every tenth night (Battle.bosses).
    '검은 상여':{enter:'상여가 멈추는 집마다 곡소리가 난다. 오늘은 네 약방 앞이다.',fall:'상두꾼이 흩어지고 빈 상여만 길에 남았다.'},
    '혈괴대장':{enter:'네 약첩으로 이 갑주에 흠집이나 내겠느냐. 문을 부수고 들어가마.',fall:'핏빛 갑주가 갈라지고, 안에서는 마른 바람만 새어 나왔다.'},
    '한빙괴왕':{enter:'손끝부터 얼려 주마. 약탕기의 불도 오래가지 못한다.',fall:'서리가 걷히고 약탕기에서 다시 김이 올랐다.'},
    '구담귀모':{enter:'내 새끼들은 베어도 줄지 않는다. 둘이 되고 넷이 될 뿐이지.',fall:'끈적한 웅덩이가 마르고 발 디딜 땅이 드러났다.'},
    '신사괴질대귀':{enter:'나는 서쪽 변방에서 도성까지 걸어온 병이다. 이 작은 약방이 나를 막겠다고?',fall:'괴질의 큰 귀신이 무너졌다. 고을에 첫닭이 운다.'},
    // The final enemy speaks once per contract stage.
    '귀약당주':{enter:'어서 오너라, 약방 주인. 나도 한때는 문 두드리는 이를 돌려보내지 않았다.',
      phase:{2:'계약은 아직 두 겹이 남았다. 내가 넘긴 이름들이 나를 지킨다.',3:'내 얼굴이, 내 손이… 재가 되어도 너희는 데려간다.'},
      fall:'당주의 머리가 희게 세고, 매달려 있던 이름들이 하나씩 풀려났다.'}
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
    el.innerHTML=(art?'<i class="blFace" style="background-image:url('+esc(art)+')"></i>':'')+'<b>'+esc(name)+'</b><q>'+esc(text)+'</q>'+(note?'<small>'+esc(note)+'</small>':'');
    host.append(el);
    setTimeout(()=>{el.classList.add('leaving');setTimeout(()=>el.remove(),520);},kind==='fall'?3600:typeof NightStage!=='undefined'&&NightStage.active()?6600:4600);
  }
  function say(b,kind,e,text,note){
    if(!b||!text)return false;
    // The night log keeps the latest line so it can be read after the banner leaves the field.
    b.said={kind,name:e.name,text};
    show(kind,e.name,text,note,e.color,typeof CombatSprites!=='undefined'?window.ACTOR_SPRITES?.[CombatSprites.enemyKey(e)]:'');
    return true;
  }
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
    if((e.boss||e.commanderNode)&&has(e.name))key=e.name;
    else if(!b.regionSpoke&&(key=regional(e)))b.regionSpoke=true;
    if(key){e.speaks=key;say(b,'enter',e,lines[key].enter,counter(e));}
    return e;
  }
  function phase(b,e,n){
    const text=lines[e?.speaks]?.phase?.[n];
    if(text)say(b,'enter',e,text,counter(e));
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

/* Sprite selection only describes appearance. Combat, saves and seeded rolls never depend on decoding. */
const CombatSprites=(()=>{
  const horns=[
    null,'h01-eohyeol','h02-heoro','h03-punghan','h04-giheo','h05-hyeolheo','h06-dameum',
    'h07-seupche','h08-hwayeol','h09-bulmyeon','h10-hanri','h11-angae-dorong',
    'h12-deungjan-dokkaebi','h13-gyeoptal','h14-maedeup','h15-binseom','h16-munteok',
    'h17-gitbal','h18-wolsik',null,'h20-geomeun-sangyeo','h21-hyeolgoe-daejang',
    'h22-hanbing-goewang','h23-gudam-gwimo','h24-sinsa-goejil-daegwi'
  ];
  const plants={'인삼':'gwiyaksu-insam','당귀':'gwiyaksu-danggwi','황련':'gwiyaksu-hwangryeon'};
  const seals={
    '청풍 서귀':'seo-cheongpung','호벽 서귀':'seo-hobyeok','천랑 서귀':'seo-cheonrang',
    '연월 서귀':'seo-yeonwol','낙성 서귀':'seo-nakseong','금성 서귀':'seo-geumseong'
  };
  let sealsByFormula;
  function enemyKey(enemy){
    if(enemy.campaignFinal)return 'mudang-'+(enemy.phase||1);
    if(enemy.campaignFamily==='귀약수')return plants[enemy.campaignHerb];
    if(enemy.campaignFamily==='시근귀')return 'sigeun-gwi';
    if(enemy.campaignFamily==='융합귀')return 'yunghap-gwi';
    if(enemy.boss)return horns[enemy.horn];
    // Commissions from later books can create a new foe outside the regular wave roster.
    if(seals[enemy.name])return seals[enemy.name];
    // Titles change for vanguards and regional commanders. Their source formula survives in old saves, too.
    if(!sealsByFormula)sealsByFormula=new Map(Battle.foes.filter(f=>seals[f.name]).map(f=>[f.rx,seals[f.name]]));
    return sealsByFormula.get(enemy.rx)||horns[enemy.horn];
  }

  // A deployed formation plus a mixed wave fits in this cache. Evicted art stays in the offline bundle.
  const limit=24,pictures=new Map(),failed=new Set();
  function request(key,source){
    if(pictures.size===limit){
      const oldest=pictures.keys().next().value,image=pictures.get(oldest);
      image.onload=image.onerror=null;
      pictures.delete(oldest);
    }
    const image=new Image();
    pictures.set(key,image);
    image.decoding='async';
    image.onload=()=>{
      image.onload=image.onerror=null;
      if(typeof MobilePlay!=='undefined')MobilePlay.relayout();
    };
    image.onerror=()=>{
      image.onload=image.onerror=null;
      pictures.delete(key);
      failed.add(key);
    };
    image.src=source;
    return image;
  }
  // Phones show the 900-unit field at ~0.42x, so figures get a modest boost there.
  // Some stages squeeze the strip vertically; sprites keep their own proportions instead of stretching.
  let boost=1,top=0;
  function frame(cssWidth){boost=cssWidth>0&&cssWidth<560?1.18:1;}
  function aspect(g){
    const m=typeof g.getTransform==='function'?g.getTransform():null;
    if(!m)return 1;
    const sx=Math.hypot(m.a,m.b),sy=Math.hypot(m.c,m.d);
    return sx>0&&sy>0?Math.min(1.8,Math.max(.6,sx/sy)):1;
  }
  function draw(g,key,size,tilt=0){
    const source=window.ACTOR_SPRITES?.[key];
    if(!source||failed.has(key)||typeof Image==='undefined')return false;
    let image=pictures.get(key);
    if(image){
      pictures.delete(key);
      pictures.set(key,image);
    }else image=request(key,source);
    if(!image.complete||!image.naturalWidth)return false;
    const ratio=aspect(g),side=size*boost,reshape=tilt||ratio!==1;
    if(reshape){g.save();if(ratio!==1)g.scale(1,ratio);if(tilt)g.rotate(tilt);}
    const footX=window.ACTOR_FOOT_X?.[key]??.5;
    g.drawImage(image,-side*footX,-side*(960/1024),side,side);
    if(reshape)g.restore();
    top=side*(960/1024)*ratio;
    return true;
  }
  return {enemyKey,draw,frame,get top(){return top;}};
})();

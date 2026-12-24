'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {openGame}=require('./game-runtime.cjs');
const {beginHarvest,enterCamp}=require('./support.cjs');

test('고시 100방은 1–100번을 빠짐없이 보존하고 모든 출전 조성의 재료가 재고와 연결된다',()=>{
  const game=openGame();
  const result=game.read(`(()=>{
    const errors=[],official=[],counts={entries:MateriaCatalogue.entries.length,variants:0,materials:IngredientStock.ids.length,referenceOnly:0,clinicalHerbs:Object.keys(StudyHerbs).length};
    const check=(key,id,rows)=>{
      if(!rows.length)return;
      const v=IngredientStock.get(key,id);
      if(!v){errors.push(key+': missing '+id);return;}
      if(!/^https?:/.test(v.url))errors.push(key+': missing source '+id);
      const names=[...new Set(rows.map(r=>IngredientStock.normalizeName(r.name??r)))];
      if(names.some(n=>!n))errors.push(key+': dropped source material '+id);
      if(JSON.stringify(names)!==JSON.stringify(v.names))errors.push(key+': source names differ '+id);
      for(const n of names)if(!IngredientStock.known(n)||!IngredientStock.uses(n).includes(key)||v.cost[n]!==1)errors.push(key+': unlinked '+n);
    };
    for(const e of MateriaCatalogue.entries){
      if(e.official){official.push(e.official.number);if(!e.official.ingredients.length)errors.push(e.key+': empty official');check(e.key,'official',e.official.ingredients);}
      e.editions.forEach((r,i)=>check(e.key,'edition-'+i,r.ingredients));
      e.insured.forEach((r,i)=>check(e.key,'insured-'+i,r.ingredients));
      e.products.forEach(r=>check(e.key,'product-'+r.id,(r.ingredientText||'').split('/')));
      const variants=IngredientStock.forms(e.key);counts.variants+=variants.length;
      if(!variants.length){counts.referenceOnly++;if(!Rx.data[e.key].referenceOnly)errors.push(e.key+': playable unverified');}
      for(const v of variants){
        if(new Set(variants.map(x=>x.id)).size!==variants.length)errors.push(e.key+': duplicate variant');
        const required=[...new Set([...v.names,...v.extras.filter(a=>!a.optional).map(a=>a.id)])].sort();
        if(JSON.stringify(required)!==JSON.stringify(Object.keys(v.cost).sort()))errors.push(e.key+': incomplete game cost '+v.id);
        if(Object.values(v.cost).some(n=>n!==1))errors.push(e.key+': invented clinical quantity');
        for(const extra of v.extras)if(!IngredientStock.known(extra.id))errors.push(e.key+': unknown adjunct '+extra.id);
      }
    }
    return {errors,official:official.sort((a,b)=>a-b),counts};
  })()`);
  assert.deepEqual(result.errors,[]);
  assert.deepEqual(result.official,Array.from({length:100},(_,i)=>i+1));
  assert.deepEqual(result.counts,{entries:614,variants:1700,materials:1003,referenceOnly:71,clinicalHerbs:102});
});

test('열 단위로 묶어 보낸 품목 자료는 원본과 한 글자도 다르지 않게 풀린다',()=>{
  const source=JSON.parse(require('node:fs').readFileSync(require('node:path').resolve('src/data/product-index.json'),'utf8'));
  assert.deepEqual(openGame().read('MateriaCatalogue.productIndex'),source);
});

test('1,700개 출전별 재료 선택은 부족 시 차감 없이 거절되고 충족 시 정확히 한 번 차감·완성된다',()=>{
  const game=openGame();
  const report=game.read(`(()=>{
    const errors=[];let tested=0,shortages=0;
    const paint=refresh,persist=saveGame;refresh=()=>{};saveGame=()=>true;
    const original=JSON.stringify(MateriaCatalogue.entries);
    try{for(const e of MateriaCatalogue.entries)for(const v of IngredientStock.forms(e.key)){
      S.phase='prep';S.day.stage='intel';S.day.formula=null;S.day.draft=null;delete S.day.legacyMaterials;
      if(!Rx.pickMaterials(e.key,v.id))errors.push(e.key+': variant not selectable '+v.id);
      if(JSON.stringify(Rx.materialCost(e.key))!==JSON.stringify(v.cost))errors.push(e.key+': wrong chosen cost '+v.id);
      S.day.stage='camp';S.day.formula={base:e.key,materialVariant:v.id};S.rx.jobs=[];
      for(const missing of Object.keys(v.cost)){
        S.inventory={...v.cost,[missing]:0};const before=JSON.stringify(S.inventory);
        if(Rx.start(e.key,false)||JSON.stringify(S.inventory)!==before||S.rx.jobs.length)errors.push(e.key+': missing material accepted '+missing);
        shortages++;
      }
      S.inventory={...v.cost};
      if(!Rx.start(e.key,false))errors.push(e.key+': complete recipe rejected '+v.id);
      if(Object.values(S.inventory).some(n=>n!==0)||S.rx.jobs.length!==1||S.rx.jobs[0]?.batch.materialVariant!==v.id)errors.push(e.key+': bad deduction/batch '+v.id);
      if(Rx.start(e.key,false))errors.push(e.key+': duplicate start '+v.id);
      const doses=S.rx.stock[e.key]||0;Rx.step(120);
      if(S.rx.jobs.length||S.rx.stock[e.key]!==doses+1)errors.push(e.key+': completion failed '+v.id);
      tested++;
    }}finally{refresh=paint;saveGame=persist;}
    if(JSON.stringify(MateriaCatalogue.entries)!==original)errors.push('Clinical source data mutated during game processing');
    return {errors,tested,shortages};
  })()`);
  assert.deepEqual(report.errors,[]);assert.equal(report.tested,1700);assert.ok(report.shortages>10000);
});

test('재료 1,003개 전부 이름 검색·지정 구매·저장 재개에서 독립 재고로 유지된다',()=>{
  const game=openGame();enterCamp(game);
  const result=game.read(`(()=>{
    const errors=[],paint=refresh,persist=saveGame;refresh=()=>{};saveGame=()=>true;
    S.gold=1000000;S.inventory={};Economy.act('qty:1');
    try{for(const id of IngredientStock.ids){
      if(!IngredientStock.find(id).includes(id))errors.push(id+': not searchable');
      Economy.act('herb:'+id);const quote=Economy.quote(id),before=S.gold;
      Economy.act('buy');
      if(S.inventory[id]!==1||S.gold!==before-quote.buy)errors.push(id+': procurement mismatch');
    }}finally{refresh=paint;saveGame=persist;}
    saveGame();return {errors,inventory:S.inventory,gold:S.gold};
  })()`);
  assert.deepEqual(result.errors,[]);assert.equal(Object.keys(result.inventory).length,1003);
  const replay=openGame({storage:game.storage});
  assert.deepEqual(replay.read('S.inventory'),result.inventory);assert.equal(replay.run('S.gold'),result.gold);
});

test('전체 재료 지정 조달과 출현 가중치가 선택 재료를 실제 재고에 연결한다',()=>{
  const game=openGame();enterCamp(game);
  const errors=game.read(`(()=>{
    const errors=[],paint=refresh,persist=saveGame;refresh=()=>{};saveGame=()=>true;
    try{for(const id of IngredientStock.ids){
      S.inventory={};Economy.act('crop:'+id);S.meta.garden.harvest=0;Economy.step(60);
      if(!(S.inventory[id]>0))errors.push(id+': no material income');
      if(!(Economy.weights()[id]>1&&Economy.weights()[id]<=2.7))errors.push(id+': invalid probability weight');
    }}finally{refresh=paint;saveGame=persist;}
    return errors;
  })()`);
  assert.deepEqual(errors,[]);
});

test('구성 미확인 71방은 참고 전용이며 선택·의뢰·무료 조제가 모두 차단된다',()=>{
  const game=openGame();
  const failures=game.read(`(()=>{
    const failures=[];
    for(const e of MateriaCatalogue.entries.filter(e=>!IngredientStock.forms(e.key).length)){
      if(Rx.writeDraft('base',e.key)||Rx.commission(e.key)||Rx.has(e.key))failures.push(e.key+': entered game actions');
      if(Object.keys(Rx.materialCost(e.key)).length)failures.push(e.key+': fabricated cost');
      RxLibrary.open('browse',e.key);const html=$('sheetContent').innerHTML;
      if(!html.includes('구성 미확인 · 문헌 참고 전용')||html.includes('원방으로 선택')||html.includes('게임 약첩'))failures.push(e.key+': misleading reader');
    }
    return failures;
  })()`);
  assert.deepEqual(failures,[]);
  game.run("S.day.stage='camp';S.day.formula={base:'총명탕'};S.rx.jobs=[]");
  assert.equal(game.run('Rx.start("총명탕",false)'),false);
});

test('수확 유물은 기본판 대신 오늘 선택한 제제 재료를 보충한다',()=>{
  const game=openGame();
  const result=game.read(`(()=>{
    const e=MateriaCatalogue.entries.find(e=>IngredientStock.forms(e.key).some(v=>v.id.startsWith('product-')&&v.names.some(n=>!IngredientStock.get(e.key).names.includes(n))));
    const v=IngredientStock.forms(e.key).find(v=>v.id.startsWith('product-')&&v.names.some(n=>!IngredientStock.get(e.key).names.includes(n)));
    S.phase='prep';S.day.stage='harvest';S.day.formula={base:e.key,materialVariant:v.id};S.inventory={};S.relics={hoe:1,seeds:1};
    Roster.relicHarvest(1,true);const once={...S.inventory};Roster.relicHarvest(1,true);
    return {selected:v.cost,once,twice:S.inventory,default:IngredientStock.get(e.key).cost};
  })()`);
  assert.ok(Object.keys(result.once).length>0);
  assert.equal(Object.values(result.once).reduce((a,b)=>a+b,0),Math.min(2,Object.keys(result.selected).length));
  for(const id of Object.keys(result.once))assert.ok(id in result.selected,id);
  assert.deepEqual(result.once,result.twice);
});

test('일곱 칸 종류 밖의 처방 재료는 두 번의 실제 유효 교환 뒤 약장에 입고된다',()=>{
  const game=openGame();game.run('S.inventory={}');beginHarvest(game);game.run('tick(1);tick(1);tick(1)');
  const outside=game.run('Object.keys(Rx.materialCost(S.day.formula.base)).find(id=>!S.day.harvest.pool.includes(id)&&(S.inventory[id]||0)<1)');
  assert.ok(outside,'nine-material formula must have an off-board deficit');
  const initial=game.run('S.inventory['+JSON.stringify(outside)+']||0');
  for(let i=0;i<2;i++){
    const move=game.read('Puzzle.engine.moves(S.puzzle)[0]');
    assert.ok(game.run('Puzzle.exchange('+move.a+','+move.b+')'));
    game.elapse(5000);
  }
  assert.equal(game.run('S.day.harvest.moves'),2);
  assert.equal(game.run('S.inventory['+JSON.stringify(outside)+']'),initial+1);
});

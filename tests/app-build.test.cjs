'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {openGame}=require('./game-runtime.cjs');

// 실제 약의 제품명·제조사는 웹판과 앱판 어디에도 싣지 않는다. 품목은 품목기준코드·허가 주성분·식약처 링크만 남긴다.
const read=file=>JSON.parse(fs.readFileSync(path.resolve(file),'utf8'));
const products=read('src/data/product-index.json'),formulas=read('src/data/formulas.json');
const page=fs.readFileSync(path.resolve('dist/index.html'),'utf8');
const oldNames=['용각산','감비산','담청환','윤장환','이명래고약','됴고약','정로환','익수영진고'];

test('품목 자료에는 제품명·제조사 칸이 없고 처방에 이어진 품목만 남는다',()=>{
  const allowed=['name','id','status','permit','form','ingredientText','url'];
  for(const p of products){
    assert.equal(p.name,'허가 품목 '+p.id);
    assert.deepEqual(Object.keys(p).filter(k=>!allowed.includes(k)),[],p.id);
  }
  const linked=new Set(formulas.flatMap(e=>e.products));
  assert.equal(linked.size,products.length);
  for(const e of formulas){
    assert.ok(!oldNames.includes(e.name)&&!oldNames.includes(e.key),e.name);
    for(const r of e.productSources)assert.ok(!('representativeName' in r)&&!oldNames.includes(r.name),e.name);
  }
});

test('게임 페이지에 제조사 표기나 제품명 검색이 남지 않는다',()=>{
  assert.doesNotMatch(page,/"representativeName"|"company"|\(주\)|제약\(주\)|주식회사/);
  const game=openGame();
  assert.equal(game.read(`MateriaCatalogue.search('이명래').length`),0);
  game.run(`RxLibrary.open('browse');RxLibrary.filter('product')`);
  const html=game.read(`RxLibrary.panel()`);
  assert.doesNotMatch(html,/제품명|제조사/);
  const cards=game.read(`MateriaCatalogue.entries.filter(e=>e.productSources.length).map(e=>{RxLibrary.open('browse',e.key);return document.getElementById('sheetContent').innerHTML;}).join('')`);
  assert.match(cards,/한약제제 수록 근거/);
  assert.doesNotMatch(cards,/undefined|제약|\(주\)/);
});

test('제제 근거는 품목기준코드로 찾을 수 있다',()=>{
  const game=openGame(),e=formulas.find(e=>e.productSources[0]?.representativeId&&e.productSources[0].productLabelIndication);
  const id=e.productSources[0].representativeId;
  assert.ok(game.read(`MateriaCatalogue.search('${id}').some(x=>x.key===${JSON.stringify(e.key)})`));
  const word=e.productSources[0].productLabelIndication.match(/[가-힣]{2,}/)[0];
  assert.ok(game.read(`MateriaCatalogue.searchIndications('${word} ${id}','product').some(x=>x.entry.key===${JSON.stringify(e.key)})`));
});

test('예전 저장에 남은 제품명 처방은 새 이름으로 옮겨진다',()=>{
  const game=openGame();
  const r=game.read(`(()=>{
    const s=JSON.parse(JSON.stringify(S));
    s.rx.stock={정로환:2,쌍화탕:1};s.rx.selected='용각산';s.rx.assigned='정로환';s.meta.rxCodex={이명래고약:{seen:true,brewed:3}};
    s.rx.jobs=[{name:'감비산',left:5,total:9}];
    initState(s);
    const text=JSON.stringify(S);
    return {stock:S.rx.stock,selected:S.rx.selected,assigned:S.rx.assigned,codex:S.meta.rxCodex['연교금은화고'],job:S.rx.jobs[0]?.name,
      left:${JSON.stringify(oldNames)}.filter(n=>text.includes('"'+n+'"')),known:Object.values(renamedFormulas).every(n=>!!Rx.data[n])};
  })()`);
  assert.equal(r.stock['향부자황련환'],2);
  assert.equal(r.stock['쌍화탕'],1);
  assert.equal(r.selected,'길경행인산');
  assert.equal(r.assigned,'향부자황련환');
  assert.equal(r.job,'시호택사산');
  assert.equal(r.codex.brewed,3);
  assert.deepEqual(r.left,[]);
  assert.equal(r.known,true);
});

test('방약합편 기록에는 모두 한문 원문과 새 풀이가 있고 옛 분류말은 없다',()=>{
  const editions=formulas.flatMap(e=>e.editions);
  assert.equal(editions.length,490);
  for(const ed of editions){
    assert.ok(ed.indication&&/[가-힣]/.test(ed.indication),ed.name);
    assert.ok(/[\u3400-\u9fff]/.test(ed.indicationOriginal||''),ed.name);
    assert.ok(!('indicationTags' in ed),ed.name);
  }
});

test('앱 포장에는 사용권 전문이 함께 들어가고 정보 화면이 빠짐없이 적는다',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'boncho-app-'));
  try{
    execFileSync(process.execPath,[path.resolve('scripts/app_www.cjs'),dir]);
    assert.ok(!fs.existsSync(path.join(dir,'sw.js')));
    assert.equal(fs.readFileSync(path.join(dir,'index.html'),'utf8'),page);
    const text=fs.readFileSync(path.join(dir,'licenses.txt'),'utf8');
    for(const need of ['SIL OPEN FONT LICENSE Version 1.1','Copyright (c) 2017-present Drifty Co.','The Apache Software Foundation','END OF TERMS AND CONDITIONS'])assert.ok(text.includes(need),need);
    // 라이브러리 판을 올리면 사용권 안내도 함께 고친다.
    const panel=openGame().read(`About.panel()`),version=read('app/package.json').dependencies['@capacitor/android'];
    const cordova=fs.readFileSync(path.resolve('app/android/variables.gradle'),'utf8').match(/cordovaAndroidVersion = '([^']+)'/)[1];
    for(const words of [text,panel]){assert.ok(words.includes('Capacitor '+version));assert.ok(words.includes('Cordova Android '+cordova));assert.ok(words.includes('AndroidX'));}
  }finally{fs.rmSync(dir,{recursive:true});}
});

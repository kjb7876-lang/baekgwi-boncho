'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {dropProductList}=require('../scripts/app_www.cjs');

// 앱판(원스토어 등)은 식약처 품목의 실제 제품명·제조사를 싣지 않는다. 웹판은 그대로 둔다.
const web=fs.readFileSync(path.resolve('dist/index.html'),'utf8');
const products=JSON.parse(fs.readFileSync(path.resolve('src/data/product-index.json'),'utf8'));
// 처방 이름 자체가 제제 이름과 같은 항목(이명래고약 등)은 처방 도감의 항목이라 그대로 둔다.
const formulaNames=new Set(JSON.parse(fs.readFileSync(path.resolve('src/data/formulas.json'),'utf8')).map(e=>e.name));
const counts=`(()=>({products:MateriaCatalogue.productIndex.length,hidden:MateriaCatalogue.productListHidden,
  variants:MateriaCatalogue.entries.reduce((n,e)=>n+IngredientStock.forms(e.key).length,0),materials:IngredientStock.ids.length}))()`;

function gameCounts(file){
  const script='const {openGame}=require(process.argv[1]);process.stdout.write(JSON.stringify(openGame().read(process.argv[2])));';
  return JSON.parse(execFileSync(process.execPath,['-e',script,path.resolve('tests/game-runtime.cjs'),counts],{env:{...process.env,GAME_HTML:file}}).toString());
}

test('앱판에는 품목의 실제 제품명·제조사와 대표 품목 이름이 남지 않는다',()=>{
  const app=dropProductList(web);
  const names=[...new Set(products.flatMap(p=>[p.name,p.company]).filter(s=>s&&s.length>=4&&!formulaNames.has(s)))];
  const leaked=names.filter(s=>app.includes(JSON.stringify(s).slice(1,-1)));
  assert.deepEqual(leaked,[]);
  assert.ok(names.some(s=>web.includes(JSON.stringify(s).slice(1,-1))),'web build keeps the product list');
  assert.doesNotMatch(app,/"representativeName"/);
  assert.ok(Buffer.byteLength(app)<Buffer.byteLength(web)-200*1024,'app page is at least 200KB lighter');
});

test('앱판도 재료 재고와 출전별 조성은 웹판과 같고 품목 목록만 숨긴다',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'boncho-app-')),file=path.join(dir,'index.html');
  fs.writeFileSync(file,dropProductList(web));
  try{
    const a=gameCounts(file),w=gameCounts(path.resolve('dist/index.html'));
    assert.equal(w.hidden,false);
    assert.equal(a.hidden,true);
    assert.equal(a.products,w.products);
    assert.equal(a.variants,w.variants);
    assert.equal(a.materials,w.materials);
  }finally{fs.rmSync(dir,{recursive:true});}
});

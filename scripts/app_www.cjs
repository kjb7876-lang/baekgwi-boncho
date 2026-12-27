#!/usr/bin/env node
'use strict';
/* 앱 포장용 폴더(app/www)를 dist/ 에서 만든다(Capacitor 안드로이드).
 * - dist 는 이미 한 화면 HTML + 원화 파일이라 그대로 옮긴다. 먼저 python3 scripts/build.py 로 dist 를 맞춘다.
 * - sw.js 는 뺀다: 앱 안에서는 원화가 이미 기기에 있어 캐시 사본이 저장 공간만 두 배로 쓴다.
 *   offline.js 는 sw.js 등록이 실패하면 조용히 넘어간다.
 * - 앱판에서는 식약처 허가·신고 품목 목록(실제 제품명·제조사)을 뺀다. 웹판에는 그대로 남는다.
 *   품목은 품목기준코드·제형·허가 주성분·식약처 링크만 남겨 재료 재고와 출전별 조성은 웹판과 같고,
 *   품목 목록 버튼과 대표 품목 이름은 보이지 않는다.
 * 사용: node scripts/app_www.cjs [출력 폴더, 기본 app/www] */
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),dist=path.join(root,'dist');
const outArg=process.argv.slice(2).find(a=>!a.startsWith('--'));
const out=outArg?path.resolve(process.cwd(),outArg):path.join(root,'app/www');
const SKIP=new Set(['sw.js']);
const DATA_START='<script type="application/json" id="hanyak-reference-data">',DATA_END='</script>'; // 처방·품목 자료는 JS가 아닌 JSON 블록(느린 폰에서 JS로 컴파일하지 않고 JSON.parse 한 번)
function dropProductList(html){
  const at=html.indexOf(DATA_START);
  if(at<0||html.indexOf(DATA_START,at+1)>=0)throw new Error('reference data block must appear exactly once in index.html');
  const from=at+DATA_START.length,to=html.indexOf(DATA_END,from);
  const data=JSON.parse(html.slice(from,to));
  data.productListHidden=true;
  // build.py 는 품목 목록을 열 단위로 묶는다. 남길 열만 옮기고, 이름은 품목기준코드로 다시 만든다.
  const list=data.productIndex,kept={rows:list.rows,columns:{},same:{}};
  for(const field of ['id','status','permit','form','ingredientText','url']){
    if(field in list.columns)kept.columns[field]=list.columns[field];else kept.same[field]=list.same[field];
  }
  kept.same.name=['id','허가 품목 '];
  data.productIndex=kept;
  for(const refs of data.entries.rows.columns.productSources)for(const ref of refs||[]){ // 처방도 열 단위다. 품목이 없는 처방은 null
    delete ref.representativeName;
    if(ref.ingredientNote)ref.ingredientNote='대표 품목의 허가 주성분 표기. 다른 품목은 각 상세정보에서 확인.';
  }
  return html.slice(0,from)+JSON.stringify(data).replace(/</g,'\\u003c')+html.slice(to);
}
if(require.main!==module){module.exports={dropProductList};return;}
if(!fs.existsSync(path.join(dist,'index.html')))throw new Error('dist/index.html is missing: run python3 scripts/build.py first');
let files=0,bytes=0;
function copy(rel){const from=path.join(dist,rel),to=path.join(out,rel),st=fs.statSync(from);
  if(st.isDirectory()){for(const f of fs.readdirSync(from).sort())copy(path.join(rel,f));return;}
  if(SKIP.has(rel))return;
  fs.mkdirSync(path.dirname(to),{recursive:true});
  if(rel==='index.html'){const html=dropProductList(fs.readFileSync(from,'utf8'));fs.writeFileSync(to,html);files++;bytes+=Buffer.byteLength(html);return;}
  fs.copyFileSync(from,to);files++;bytes+=st.size;}
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
copy('');
console.log(`app www: ${files} files, ${(bytes/1048576).toFixed(1)} MB → ${path.relative(root,out)||'.'}`);

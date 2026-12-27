#!/usr/bin/env node
'use strict';
/* 앱 포장용 폴더(app/www)를 dist/ 에서 만든다(Capacitor 안드로이드).
 * - dist 는 이미 한 화면 HTML + 원화 파일이라 그대로 옮긴다. 먼저 python3 scripts/build.py 로 dist 를 맞춘다.
 * - sw.js 는 뺀다: 앱 안에서는 원화가 이미 기기에 있어 캐시 사본이 저장 공간만 두 배로 쓴다.
 *   offline.js 는 sw.js 등록이 실패하면 조용히 넘어간다.
 * - 실제 제품명·제조사는 원본 자료(src/data)에 없으므로 여기서 따로 지울 것이 없다.
 * - licenses.txt(글꼴과 안드로이드 라이브러리의 사용권 전문)는 반드시 함께 들어가야 한다.
 * 사용: node scripts/app_www.cjs [출력 폴더, 기본 app/www] */
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),dist=path.join(root,'dist');
const outArg=process.argv.slice(2).find(a=>!a.startsWith('--'));
const out=outArg?path.resolve(process.cwd(),outArg):path.join(root,'app/www');
const SKIP=new Set(['sw.js']);
for(const need of ['index.html','licenses.txt'])
  if(!fs.existsSync(path.join(dist,need)))throw new Error(`dist/${need} is missing: run python3 scripts/build.py first`);
let files=0,bytes=0;
function copy(rel){const from=path.join(dist,rel),to=path.join(out,rel),st=fs.statSync(from);
  if(st.isDirectory()){for(const f of fs.readdirSync(from).sort())copy(path.join(rel,f));return;}
  if(SKIP.has(rel))return;
  fs.mkdirSync(path.dirname(to),{recursive:true});
  fs.copyFileSync(from,to);files++;bytes+=st.size;}
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
copy('');
console.log(`app www: ${files} files, ${(bytes/1048576).toFixed(1)} MB → ${path.relative(root,out)||'.'}`);

#!/usr/bin/env node
'use strict';
/* Mobile layout report: opens dist/index.html in Chromium at narrow phone widths and lists
 * (1) visible text smaller than MIN_PX, (2) pages wider than the screen, (3) text boxes that overlap.
 * Runs in CI (needs playwright + chromium). STRICT=1 makes problems fail the job. */
const path=require('path');
const {chromium}=require('playwright');
const MIN_PX=Number(process.env.MIN_PX||11),WIDTHS=[320,360,390],STAGES=['intel','weather','harvest','camp','night'];
const url='file://'+path.resolve(process.env.GAME_HTML||'dist/index.html');

function probe(minPx){
  const vw=innerWidth,out={tiny:{},overflow:[],overlaps:[],scrollWidth:document.documentElement.scrollWidth};
  const name=el=>el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(el.classList.length?'.'+[...el.classList].slice(0,2).join('.'):'');
  const path=el=>{const p=[];for(let e=el;e&&e!==document.body&&p.length<3;e=e.parentElement)p.unshift(name(e));return p.join(' > ');};
  const shown=el=>{const r=el.getBoundingClientRect();if(r.width<1||r.height<1)return null;const cs=getComputedStyle(el);if(cs.visibility==='hidden'||+cs.opacity===0)return null;
    for(let e=el;e;e=e.parentElement){const s=getComputedStyle(e);if(s.display==='none'||+s.opacity===0)return null;}return r;};
  const texts=[];
  for(const el of document.body.querySelectorAll('*')){
    if(['SCRIPT','STYLE','TEMPLATE','svg','path'].includes(el.tagName))continue;
    const own=[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own)continue;
    const r=shown(el);if(!r||r.bottom<0||r.top>innerHeight*3)continue;
    const fs=parseFloat(getComputedStyle(el).fontSize);texts.push({el,r});
    if(fs<minPx){const k=path(el)+' @'+fs+'px';out.tiny[k]=(out.tiny[k]||0)+1;}
    if(r.right>vw+1)out.overflow.push(path(el)+' right='+Math.round(r.right));
  }
  for(let i=0;i<texts.length;i++)for(let j=i+1;j<texts.length;j++){
    const a=texts[i],b=texts[j];if(a.el.contains(b.el)||b.el.contains(a.el))continue;
    const w=Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left),h=Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top);
    if(w>3&&h>3&&w*h>0.25*Math.min(a.r.width*a.r.height,b.r.width*b.r.height))out.overlaps.push(path(a.el)+'  ×  '+path(b.el)+' ('+Math.round(w)+'×'+Math.round(h)+')');
  }
  out.overflow=[...new Set(out.overflow)].slice(0,15);out.overlaps=[...new Set(out.overlaps)].slice(0,25);return out;
}

(async()=>{
  const browser=await chromium.launch();let problems=0;
  for(const width of WIDTHS){
    const page=await browser.newPage({viewport:{width,height:740},deviceScaleFactor:2,isMobile:true,hasTouch:true});
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(url);await page.waitForTimeout(600);
    await page.evaluate(()=>{try{if(typeof closeChronicle==='function'&&!document.getElementById('chronicleWrap')?.hidden)closeChronicle();}catch(e){}});
    for(const stage of STAGES){
      await page.evaluate(st=>{try{if(st==='night'){if(typeof startWave==='function')startWave();}else Daybook.begin(st);}catch(e){window.__layoutErr=String(e);}},stage);
      await page.waitForTimeout(500);
      const r=await page.evaluate(probe,MIN_PX),tiny=Object.entries(r.tiny);
      console.log(`\n=== ${width}px · ${stage} · page width ${r.scrollWidth}${r.scrollWidth>width+1?' (WIDER THAN SCREEN)':''}`);
      if(tiny.length){console.log(`  text under ${MIN_PX}px: ${tiny.length} kinds`);for(const [k,n] of tiny.sort())console.log('   - '+k+(n>1?' ×'+n:''));}
      for(const o of r.overflow)console.log('  past right edge: '+o);
      for(const o of r.overlaps)console.log('  overlap: '+o);
      problems+=tiny.length+r.overflow.length+r.overlaps.length+(r.scrollWidth>width+1?1:0);
    }
    if(errors.length)console.log('  page errors: '+errors.slice(0,5).join(' | '));
    await page.close();
  }
  await browser.close();
  console.log(`\nmobile layout: ${problems} findings`);
  if(process.env.STRICT==='1'&&problems)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});

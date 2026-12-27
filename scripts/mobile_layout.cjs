#!/usr/bin/env node
'use strict';
/* Mobile layout report: opens dist/index.html in Chromium at narrow phone widths and lists
 * (1) visible text smaller than MIN_PX, (2) pages wider than the screen, (3) lines of text that overlap,
 * (4) text cut off by its box (listed for review, not counted as a problem).
 * WIDTHS=320 checks one width, so the three can run side by side.
 * Runs in CI (needs playwright + chromium). STRICT=1 makes problems fail the job. */
const path=require('path');
const {chromium}=require('playwright');
const MIN_PX=Number(process.env.MIN_PX||11),WIDTHS=(process.env.WIDTHS||'320,360,390').split(',').map(Number),STAGES=['intel','weather','harvest','camp','night'];
const url='file://'+path.resolve(process.env.GAME_HTML||'dist/index.html');

function probe(minPx){
  const vw=innerWidth,out={tiny:{},overflow:[],overlaps:[],cut:{},scrollWidth:document.documentElement.scrollWidth};
  const name=el=>el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(el.classList.length?'.'+[...el.classList].slice(0,2).join('.'):'');
  const path=el=>{const p=[];for(let e=el;e&&e!==document.body&&p.length<3;e=e.parentElement)p.unshift(name(e));return p.join(' > ');};
  // checkVisibility also hides the contents of a closed <details>, which still report boxes.
  const shown=el=>{const r=el.getBoundingClientRect();if(r.width<1||r.height<1)return null;const cs=getComputedStyle(el);if(cs.visibility==='hidden'||+cs.opacity===0)return null;
    if(el.checkVisibility&&!el.checkVisibility({contentVisibilityAuto:true,opacityProperty:true,visibilityProperty:true}))return null;
    const d=el.closest('details:not([open])');if(d&&!el.closest('summary'))return null;
    for(let e=el;e;e=e.parentElement){const s=getComputedStyle(e);if(s.display==='none'||+s.opacity===0)return null;}return r;};
  // Text in a fixed bar, a sticky header or an absolutely placed popup sits on its own layer:
  // it is meant to cover the page under it, so only text on the same layer is compared.
  const layer=el=>{for(let e=el;e&&e!==document.body;e=e.parentElement){const p=getComputedStyle(e).position;if(p==='fixed'||p==='sticky'||p==='absolute')return e;}return null;};
  // Text inside a sideways scroller or a clipping box may run past the screen on purpose.
  const clipped=el=>{for(let e=el.parentElement;e&&e!==document.body;e=e.parentElement){const o=getComputedStyle(e).overflowX;if(o!=='visible'&&e.getBoundingClientRect().right<=vw+1)return true;}return false;};
  // Line boxes of the element's own text, trimmed to the element when it clips (ellipsis).
  const lines=el=>{const rs=[],cs=getComputedStyle(el),box=cs.overflowX!=='visible'?el.getBoundingClientRect():null;
    for(const n of el.childNodes){if(n.nodeType!==3||!n.textContent.trim())continue;const rg=document.createRange();rg.selectNodeContents(n);
      for(let r of rg.getClientRects()){if(box){const l=Math.max(r.left,box.left),t=Math.max(r.top,box.top),R=Math.min(r.right,box.right),B=Math.min(r.bottom,box.bottom);r=new DOMRect(l,t,R-l,B-t);}
        if(r.width>1&&r.height>1)rs.push(r);}}return rs;};
  const texts=[];
  for(const el of document.body.querySelectorAll('*')){
    if(['SCRIPT','STYLE','TEMPLATE','svg','path'].includes(el.tagName))continue;
    if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
    const r=shown(el);if(!r||r.bottom<0||r.top>innerHeight*3)continue;
    const cs=getComputedStyle(el),fs=parseFloat(cs.fontSize);texts.push({el,layer:layer(el),rects:lines(el)});
    if(fs<minPx){const k=path(el)+' @'+fs+'px';out.tiny[k]=(out.tiny[k]||0)+1;}
    if(r.right>vw+1&&!clipped(el))out.overflow.push(path(el)+' right='+Math.round(r.right));
    if(cs.overflowX!=='visible'&&el.scrollWidth>el.clientWidth+1){const k=path(el);out.cut[k]=(out.cut[k]||0)+1;}
  }
  for(let i=0;i<texts.length;i++)for(let j=i+1;j<texts.length;j++){
    const a=texts[i],b=texts[j];if(a.layer!==b.layer||a.el.contains(b.el)||b.el.contains(a.el))continue;
    let hit=null;
    for(const ra of a.rects)for(const rb of b.rects){
      const w=Math.min(ra.right,rb.right)-Math.max(ra.left,rb.left),h=Math.min(ra.bottom,rb.bottom)-Math.max(ra.top,rb.top);
      if(w>3&&h>3&&w*h>0.25*Math.min(ra.width*ra.height,rb.width*rb.height)){hit=[w,h];break;}
    }
    if(!hit)continue;
    out.overlaps.push(path(a.el)+'  ×  '+path(b.el)+' ('+Math.round(hit[0])+'×'+Math.round(hit[1])+')');
    if(!out.why){let c=a.el.parentElement;while(c&&!c.contains(b.el))c=c.parentElement;
      // How the boxes under the shared parent stack, to show why the two lines meet.
      if(c)out.why=name(c)+' '+getComputedStyle(c).display+': '+[...c.children].map(k=>{const q=k.getBoundingClientRect(),z=getComputedStyle(k);return name(k)+'['+Math.round(q.top)+'-'+Math.round(q.bottom)+' '+z.position+(z.transform!=='none'?' t':'')+(z.marginTop[0]==='-'?' mt'+z.marginTop:'')+']';}).join(' ');}
  }
  out.overflow=[...new Set(out.overflow)].slice(0,15);out.overlaps=[...new Set(out.overlaps)].slice(0,25);return out;
}

(async()=>{
  const browser=await chromium.launch();let problems=0;
  for(const width of WIDTHS){
    const page=await browser.newPage({viewport:{width,height:740},deviceScaleFactor:2,isMobile:true,hasTouch:true});
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(url);await page.waitForTimeout(600);
    for(const stage of ['title','tale',...STAGES]){
      if(stage==='title')await page.waitForFunction(()=>typeof TitleScreen==='undefined'||document.querySelector('#titleScreen.on'),null,{timeout:15000}).then(()=>page.waitForTimeout(2600));
      else if(stage==='tale'){await page.evaluate(()=>{if(typeof TitleScreen!=='undefined')TitleScreen.go();});await page.waitForTimeout(3200);}
      else await page.evaluate(st=>{try{if(typeof TitleScreen!=='undefined'&&TitleScreen.open())TitleScreen.skip();if(!document.getElementById('chronicleWrap')?.hidden)closeChronicle();if(st==='night'){S.meta.brewOff=true;if(typeof startWave==='function')startWave();}else if(st==='harvest'){Daybook.begin('weather');S.day.sky={v:2,sticks:[true,true,true,false],tier:'geol',weather:'clear',throws:1,rolling:0,idle:9};Weather.beginHarvest();}else Daybook.begin(st);}catch(e){window.__layoutErr=String(e);}},stage);
      await page.waitForTimeout(500);
      const r=await page.evaluate(probe,MIN_PX),tiny=Object.entries(r.tiny);
      console.log(`\n=== ${width}px · ${stage} · page width ${r.scrollWidth}${r.scrollWidth>width+1?' (WIDER THAN SCREEN)':''}`);
      if(tiny.length){console.log(`  text under ${MIN_PX}px: ${tiny.length} kinds`);for(const [k,n] of tiny.sort())console.log('   - '+k+(n>1?' ×'+n:''));}
      for(const o of r.overflow)console.log('  past right edge: '+o);
      for(const o of r.overlaps)console.log('  overlap: '+o);
      if(r.why)console.log('  first overlap, boxes under the shared parent: '+r.why);
      for(const [k,n] of Object.entries(r.cut))console.log('  cut off (ellipsis or hidden): '+k+(n>1?' ×'+n:''));
      problems+=tiny.length+r.overflow.length+r.overlaps.length+(r.scrollWidth>width+1?1:0);
    }
    if(errors.length)console.log('  page errors: '+errors.slice(0,5).join(' | '));
    await page.close();
  }
  await browser.close();
  console.log(`\nmobile layout: ${problems} findings`);
  if(process.env.STRICT==='1'&&problems)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});

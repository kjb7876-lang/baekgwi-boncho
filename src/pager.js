/* 폰 세로 화면은 길게 내려 읽는 대신 책장처럼 넘긴다(사용자 요청 12-22).
   화면 한 장 높이에 맞춰 놓인 덩어리(전장, 처방전, 일지 카드…)의 윗선을 모아 쪽을 나누고,
   쪽 사이는 옆으로 밀기·위아래로 밀기·마우스 바퀴·아래 쪽 단추로 넘긴다. 마지막 쪽의 단추는 첫 쪽으로 돌아온다.
   DOM은 옮기지 않는다: .playGrid를 고정 높이 창으로 만들고 scrollTop을 쪽 시작에 맞춘 뒤 다음 덩어리는 잘라 가린다. */
const Pager=(()=>{
  let navH=0,on=false,grid=null,bar=null,pages=[{start:0,end:0}],cur=0,key='',ours=false,touch=null,wheelAt=0,query=null;
  const BAR=34;
  const doc=()=>typeof document!=='undefined'?document:null;
  function wanted(){
    if(typeof MobilePlay==='undefined'||!MobilePlay.compact())return false;
    if(typeof window==='undefined'||!(window.innerHeight>window.innerWidth))return false;
    // The night has a full screen of its own, with nothing to turn to.
    if(typeof NightStage!=='undefined'&&NightStage.active())return false;
    // So does the harvest: the board is the whole page.
    if(typeof HarvestStage!=='undefined'&&HarvestStage.active())return false;
    // The other parts of the day are pictures of their own; the ledger behind them still turns pages.
    if(typeof DayStage!=='undefined'&&DayStage.active())return false;
    return !!grid?.getBoundingClientRect;
  }
  function visible(el){return el.getClientRects?.().length>0;}
  // Tops of blocks that fit within a page. A block taller than most of a page is opened up and its children used instead.
  function collect(el,origin,H,out,depth){
    for(const c of el.children||[]){
      if(!visible(c)&&getComputedStyle(c).display!=='contents')continue;
      if(getComputedStyle(c).display==='contents'){collect(c,origin,H,out,depth);continue;}
      const r=c.getBoundingClientRect(),top=r.top-origin,bottom=r.bottom-origin;
      if(r.height<1)continue;
      out.tops.push(top);out.bottom=Math.max(out.bottom,bottom);
      // A title bar stays with what it introduces: no page may end right under it.
      if(r.height<110&&c.matches('.workHead,.sectionHead,header,h1,h2,h3'))out.glue.push(bottom);
      if(r.height>H*.92&&depth<6&&c.children?.length&&!c.matches('canvas,#board,.boardWrap,svg'))collect(c,origin,H,out,depth+1);
    }
  }
  function measure(H){
    const origin=grid.getBoundingClientRect().top-grid.scrollTop,out={tops:[],bottom:0,glue:[]};
    collect(grid,origin,H,out,0);
    const tops=[...new Set(out.tops.map(t=>Math.max(0,Math.round(t))))].sort((a,b)=>a-b),total=Math.ceil(out.bottom);
    const list=[];let start=0;
    while(list.length<24){
      if(total-start<=H+2){list.push({start,end:total});break;}
      const fit=tops.filter(t=>t>start+H*.3&&t<=start+H&&!out.glue.some(g=>g>t-14&&g<=t+1));
      const end=fit.length?fit[fit.length-1]:start+H;
      list.push({start,end});start=end;
    }
    return list;
  }
  function label(p){
    // The page's name: a block that names itself (data-page-name) first, else the first heading on it.
    const origin=grid.getBoundingClientRect().top-grid.scrollTop;
    const on=el=>{if(!visible(el))return false;const t=el.getBoundingClientRect().top-origin;return t>=p.start-1&&t<p.end;};
    let best=null,top=Infinity;
    for(const el of grid.querySelectorAll('[data-page-name],h1,h2,h3,h4')){
      if(!on(el))continue;const t=el.getBoundingClientRect().top-origin+(el.dataset?.pageName?-1:0);
      if(t<top){top=t;best=el;}
    }
    const s=(best?(best.dataset?.pageName||best.textContent):'').trim().replace(/\s+/g,' ');
    return s.length>9?s.slice(0,9)+'…':s;
  }
  function paint(){
    const p=pages[cur]||pages[0],H=grid.clientHeight;
    ours=true;grid.scrollTop=p.start;setTimeout(()=>{ours=false;},0);
    grid.style.setProperty('--page-cut',Math.max(0,H-(p.end-p.start))+'px');
    const many=pages.length>1;bar.hidden=!many;doc().body.dataset.pages=many?String(pages.length):'1';
    if(!many)return;
    const last=cur===pages.length-1;
    bar.querySelector('.pgPrev').disabled=cur===0;
    bar.querySelector('.pgDots').innerHTML=pages.map((_,i)=>'<i'+(i===cur?' class="on"':'')+'></i>').join('');
    bar.querySelector('.pgCount').textContent=(cur+1)+' / '+pages.length;
    const next=bar.querySelector('.pgNext');
    next.innerHTML=last?'<span>처음으로</span> ↺':'<span>'+(label(pages[cur+1])||'다음 쪽')+'</span> ›';
    next.setAttribute('aria-label',last?'첫 쪽으로 돌아가기':'다음 쪽 보기');
  }
  function layout(force){
    if(!on)return;
    const H0=grid.clientHeight,k=H0+'|'+grid.scrollHeight+'|'+(typeof S!=='undefined'?S.phase+S.day?.stage+S.wave:'');
    if(!force&&k===key)return;key=k;
    const anchor=pages[cur]?.start||0;
    let list=measure(H0);
    if(list.length>1){doc().body.dataset.pages=String(list.length);list=measure(grid.clientHeight);}
    else doc().body.dataset.pages='1';
    pages=list;cur=Math.max(0,pages.findLastIndex?pages.findLastIndex(p=>p.start<=anchor+2):0);
    if(cur>=pages.length)cur=pages.length-1;
    grid.style.setProperty('--page-pad',grid.clientHeight+'px');
    paint();key=grid.clientHeight+'|'+grid.scrollHeight+'|'+k.split('|')[2];
  }
  function go(i,dir){
    if(!on||!pages.length)return;
    const n=(i+pages.length)%pages.length;if(n===cur)return;
    const back=dir??(n<cur?-1:1);cur=n;paint();
    grid.classList.remove('pgIn','pgBack');void grid.offsetWidth;grid.classList.add(back<0?'pgBack':'pgIn');
    if(typeof sfx==='function')try{sfx('tap');}catch{}
    if(typeof MobilePlay!=='undefined')MobilePlay.relayout?.();
  }
  function next(){if(cur<pages.length-1)go(cur+1,1);}
  function prev(){if(cur>0)go(cur-1,-1);}
  function home(){cur=0;if(on)paint();}
  // Open the page that holds el (a coach pointing at a card), instead of scrolling the page to it.
  function reveal(el){
    if(!on||!el?.getBoundingClientRect)return false;
    const origin=grid.getBoundingClientRect().top-grid.scrollTop,t=el.getBoundingClientRect().top-origin;
    let i=0;pages.forEach((p,j)=>{if(t>=p.start-2)i=j;});
    if(i!==cur)go(i);return true;
  }
  const skip=t=>t?.closest?.('#board,input,select,textarea,.mobileTeam,.tacChoice,[data-no-page]');
  function bind(){
    grid.addEventListener('touchstart',e=>{
      if(e.touches.length!==1||skip(e.target)){touch=null;return;}
      const p=e.touches[0];touch=[p.clientX,p.clientY,performance.now()];
    },{passive:true});
    grid.addEventListener('touchmove',e=>{if(on&&touch&&e.cancelable)e.preventDefault();},{passive:false});
    const swipe=(t,x,y)=>{
      if(!on||!t||pages.length<2||performance.now()-t[2]>900)return;
      const dx=x-t[0],dy=y-t[1];
      if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.3){dx<0?next():prev();return;}
      if(Math.abs(dy)>56&&Math.abs(dy)>Math.abs(dx)*1.3){dy<0?(cur<pages.length-1&&next()):prev();}
    };
    grid.addEventListener('touchend',e=>{
      const t=touch,p=e.changedTouches[0];touch=null;swipe(t,p.clientX,p.clientY);
    },{passive:true});
    // The same swipe with a mouse. It may be let go anywhere, so the window listens for the end.
    let press=null;
    grid.addEventListener('pointerdown',e=>{press=e.pointerType==='mouse'&&e.button===0&&!skip(e.target)?[e.clientX,e.clientY,performance.now()]:null;});
    window.addEventListener('pointerup',e=>{const t=press;press=null;if(e.pointerType==='mouse')swipe(t,e.clientX,e.clientY);});
    grid.addEventListener('wheel',e=>{
      if(!on)return;e.preventDefault();
      const now=performance.now();if(now-wheelAt<420||Math.abs(e.deltaY)<8)return;wheelAt=now;
      e.deltaY>0?(cur<pages.length-1&&next()):prev();
    },{passive:false});
    // Focus moving to a card on another page scrolls the window itself; follow it to that page instead.
    grid.addEventListener('scroll',()=>{
      if(!on||ours)return;
      const y=grid.scrollTop;let i=0;pages.forEach((p,j)=>{if(y>=p.start-2)i=j;});
      if(Math.abs(y-pages[cur].start)>2){if(i!==cur)cur=i;paint();}
    },{passive:true});
    window.addEventListener('keydown',e=>{
      if(!on||(typeof activePanel!=='undefined'&&activePanel)||/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName||''))return;
      if(e.key==='PageDown'){e.preventDefault();next();}else if(e.key==='PageUp'){e.preventDefault();prev();}
    });
  }
  function sync(){
    const want=wanted();
    if(want!==on){
      on=want;const b=doc().body;
      if(on){b.dataset.pager='on';key='';cur=0;}
      else{delete b.dataset.pager;delete b.dataset.pages;bar.hidden=true;grid.style.removeProperty('--page-cut');grid.scrollTop=0;}
    }
    if(on){
      const nav=doc().querySelector('.opsNav'),h=nav?Math.round(nav.getBoundingClientRect().height):0;
      if(h>0&&h!==navH){navH=h;doc().body.style.setProperty('--nav-h',h+'px');key='';}
      layout(false);
    }
  }
  function init(){
    const d=doc();grid=d?.querySelector?.('.playGrid');if(!grid?.getBoundingClientRect||typeof window==='undefined')return;
    bar=d.createElement('nav');bar.id='pageBar';bar.hidden=true;bar.setAttribute('aria-label','쪽 넘기기');
    bar.innerHTML='<button type="button" class="pgPrev" aria-label="앞쪽 보기">‹ <span>앞쪽</span></button><span class="pgMid"><span class="pgDots" aria-hidden="true"></span><b class="pgCount"></b></span><button type="button" class="pgNext"></button>';
    bar.querySelector('.pgPrev').onclick=prev;
    bar.querySelector('.pgNext').onclick=()=>cur===pages.length-1?go(0,-1):next();
    const nav=d.querySelector('.opsNav');nav?.parentNode?.insertBefore(bar,nav);
    bind();
    query=window.matchMedia?.('(orientation:portrait)');
    window.addEventListener('resize',()=>{key='';sync();});
    sync();
  }
  // Called on every HUD refresh: cheap when nothing moved (one height check).
  function update(stageChanged){if(!grid)return;if(stageChanged)cur=0,key='';sync();}
  return {init,update,next,prev,home,reveal,active:()=>on,page:()=>cur,count:()=>pages.length};
})();

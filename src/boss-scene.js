/* 우두머리의 등장 화면. 밤을 잠시 멈추고 얼굴과 이름과 한마디를 크게 보인 뒤 싸움으로 돌아간다.
   그림은 tableau.js가 그린다. 싸움은 멈춰 있을 뿐이라 결과는 이 화면이 있든 없든 같고, 저장 값과 난수에는 손대지 않는다.
   아무 데나 누르면 바로 싸움으로 돌아가며, 캔버스를 쓸 수 없는 환경에서는 예전의 띠 대사가 그대로 나온다. */
const BossScene=(()=>{
  let root=null,want=null,timers=[],since=0,seen=new Set(),night=null;
  const still=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const able=()=>typeof window!=='undefined'&&typeof window.CanvasRenderingContext2D==='function'&&!!document.body?.append&&typeof Tableau!=='undefined'&&!TitleScreen.open();
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const holds=()=>!!want||!!root&&!root.classList.contains('bye');
  const ground=()=>{const art=Battlefields.current().art;return art==='rural'?'soljae-2':art;};
  /* o: battle, key (figure), id (who, for shortening a second meeting), over, name, text, note, color, phase */
  function call(o){
    // One grand entrance a night; the changes of the last enemy always get theirs.
    if(!able()||!o.phase&&night===o.battle||holds())return false;
    if(!o.phase)night=o.battle;
    want={...o,art:ground()};since=performance.now();
    Tableau.fetch([want.art,'face:'+o.key,'mist']);
    return true;
  }
  // Asked by the frame loop: how much of the fight's time may pass now.
  function pace(){
    if(want&&!root){
      if(S.phase!=='combat'||S.battle!==want.battle)want=null;
      // The brewing, the curtain of night and the end of the brush stroke go first.
      else if(!Ceremony.open()&&!document.getElementById('cmVeil')&&!document.hidden&&performance.now()-since>(want.phase?420:60))raise();
      else if(performance.now()-since>30000)want=null;
    }
    return holds()?0:1;
  }
  function raise(){
    const o=want,again=seen.has(o.id),brisk=again||S.speed===2||S.mode==='auto';want=null;seen.add(o.id);
    root=document.createElement('section');root.id='bossScene';root.className='bs'+(o.phase?' phase':'')+(still()?' still':'');root.style.setProperty('--boss',o.color||'#c57e69');
    root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',o.name);root.tabIndex=-1;
    const from=brisk?.95:1.35,step=brisk?.032:.05;
    root.innerHTML='<canvas class="bsArt" aria-hidden="true"></canvas><i class="bsBar t"></i><i class="bsBar b"></i><div class="bsText"><small class="bsOver">'+esc(o.over)+'</small>'+Ceremony.letters(o.name)+
      '<span class="sr-only">“'+esc(o.text)+'”</span><p class="bsSay tsWords">'+TitleScreen.soak('“'+o.text+'”',from,step)+'</p>'+(o.note?'<p class="bsNote" style="--t:'+(from+[...o.text].length*step+.15).toFixed(2)+'s">'+esc(o.note)+'</p>':'')+'</div><em class="bsHint">화면을 누르면 싸움으로 돌아갑니다</em>';
    document.body.append(root);root.focus({preventScroll:true});
    root.addEventListener('click',()=>{if(performance.now()-since>450)leave();});
    root.addEventListener('keydown',e=>{if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();leave();}});
    since=performance.now();
    const node=root,begin=()=>{if(root===node&&!node.classList.contains('on')){node.classList.add('on');since=performance.now();
      timers.push(setTimeout(leave,((from+[...o.text].length*step)+(brisk?1.1:1.9))*1000));}};
    Tableau.show(root.querySelector('canvas'),{foe:o.key,art:o.art,color:o.color,phase:o.phase},begin);
    // A picture that never arrives must not hold the night.
    timers.push(setTimeout(begin,1500));
    if(typeof haptic==='function')haptic('success');
  }
  function leave(){
    if(!root||root.classList.contains('bye'))return;
    const node=root;node.classList.add('bye');for(const t of timers.splice(0))clearTimeout(t);
    setTimeout(()=>{node.remove();if(root===node){root=null;Tableau.stop();}},still()?20:420);
  }
  function drop(){for(const t of timers.splice(0))clearTimeout(t);want=null;if(root){root.remove();root=null;Tableau.stop();}}
  return {call,pace,holds,drop,leave,open:()=>!!root,covers:()=>!!root&&root.classList.contains('on')&&!root.classList.contains('bye')&&performance.now()-since>400};
})();

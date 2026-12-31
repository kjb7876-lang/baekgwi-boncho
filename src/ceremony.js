/* 하루의 마디마다 서는 화면: 해 질 녘 수확 정산, 밤을 지킨 새벽, 사흘마다 열리는 유물함, 무너진 밤, 서른 밤의 끝, 거점의 수복과 도착, 결전 뒤의 귀향, 그리고 때가 바뀌는 먹 장막.
   상금·징집·패배는 이미 정해진 뒤이고 여기서는 그 결과를 보여 주기만 한다. 저장 값과 난수에는 손대지 않는다.
   캔버스를 쓸 수 없는 환경에서는 켜지지 않으며, 그때는 예전의 짧은 알림이 그대로 나온다. */
const Ceremony=(()=>{
  let root=null,kind='',steps=[],timers=[],autoTimer=0,done=false,leave=null,raf=0,counts=[],motes=[],born=0,veil=null,veilTimer=0;
  const R=Math.random,el=id=>document.getElementById(id);
  const still=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const thrifty=()=>typeof CombatFX!=='undefined'&&CombatFX.thrifty();
  const play=(key,n)=>{if(typeof sfx==='function')sfx(key,n);};
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const won=n=>Math.round(n).toLocaleString('ko-KR');
  const able=()=>typeof window!=='undefined'&&typeof window.CanvasRenderingContext2D==='function'&&!!document.body?.append&&!TitleScreen.open();
  const url=(src,more='')=>src?'background-image:url('+src+')'+more:'';
  const sprite=type=>window.ACTOR_SPRITES?.[type]||'';

  /* ── 조각들 ── */
  // Each letter falls on its own; the dark copy behind it is the outline.
  const title=text=>'<h2 class="cmTitle" style="--len:'+(text.replace(/ /g,'').length+(text.split(' ').length-1)*.34+.3).toFixed(2)+'">'+[...text].map((c,i)=>c===' '?'<i class="gap"></i>':'<span data-c="'+esc(c)+'" style="--i:'+i+'">'+esc(c)+'</span>').join('')+'</h2>';
  const seal=(glyph,name,on,i)=>'<i class="cmSeal'+(on?' on':'')+'" style="--i:'+i+'"><b>'+glyph+'</b><small>'+name+'</small></i>';
  const cellOf=(name,id,unit,cls='')=>'<div class="'+cls+'"><small>'+name+'</small><p><b id="'+id+'">0</b><em>'+unit+'</em></p></div>';
  const go=(label,sub='')=>'<button type="button" class="cmGo" id="cmGo" onclick="Ceremony.go()"><b>'+label+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</button>';
  // The company stands in the dawn: the one who did most in front, the rest falling back on both sides.
  function troop(list,first){
    const n=Math.min(9,list.length),gap=Math.min(24,82/Math.max(1,n-1)),shift=n%2?0:-gap/2;
    return '<div class="cmTroop" aria-hidden="true">'+list.slice(0,n).map((u,i)=>{
      const k=Math.ceil(i/2),side=i%2?1:-1,x=50+shift+side*k*gap;
      return '<i class="cmMan'+(i===0&&first?' first':'')+'" style="--x:'+x.toFixed(1)+'%;--back:'+k+';--i:'+i+';z-index:'+(20-k)+';'+url(sprite(u.type),',radial-gradient(closest-side,#0b170d99,#0b170d00)')+'"></i>';
    }).join('')+'</div>';
  }
  const dawnScene='<div class="cmDawn"><i class="cmSky"></i><i class="cmRays"></i><i class="cmSun"></i><i class="cmHills" style="'+url(HarvestStage.pictures[0])+'"></i><i class="cmGround"></i></div>';

  /* ── 무대를 올리고 내리기 ── */
  // The battle's last frame becomes the backdrop, so the screen does not jump.
  function shot(){
    const from=el('battle'),to=root.querySelector('.cmShot');if(!to)return;
    try{
      const k=Math.min(1,900/from.width);to.width=Math.max(1,Math.round(from.width*k));to.height=Math.max(1,Math.round(from.height*k));
      to.getContext('2d').drawImage(from,0,0,to.width,to.height);
    }catch{to.remove();}
  }
  function raise(k,o){
    if(!able())return false;
    if(root)drop();
    kind=k;leave=o.leave||null;done=false;counts=[];motes=[];born=performance.now();
    root=document.createElement('section');root.id='ceremony';root.className='cm cm-'+k+(still()?' still':'')+(thrifty()?' thrift':'');
    root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',o.label);
    root.innerHTML=(o.shot?'<canvas class="cmShot" aria-hidden="true"></canvas>':'')+o.back+'<canvas class="cmAir" id="cmAir" aria-hidden="true"></canvas><div class="cmBody">'+o.body+'</div><i class="cmFlash" aria-hidden="true"></i>';
    document.body.append(root);if(o.shot)shot();
    root.addEventListener('click',e=>{if(!e.target.closest('button'))rush();});
    document.body.dataset.ceremony=k;
    document.getElementById('toast')?.classList.remove('show');
    run(o.steps);
    clearTimeout(autoTimer);if(S.mode==='auto'&&o.auto)autoTimer=setTimeout(()=>close(),(still()?1400:steps[steps.length-1][0]+o.auto)/(S.speed===2?1.4:1));
    raf=requestAnimationFrame(loop);
    return true;
  }
  function run(list){
    steps=list.slice();
    for(const step of steps)timers.push(setTimeout(()=>act(step),still()?Math.min(60,step[0]):step[0]));
  }
  function act(step){const i=steps.indexOf(step);if(i<0||!root)return;steps.splice(i,1);step[1]();if(!steps.length)settle();}
  function settle(){done=true;root?.classList.add('ready');el('cmGo')?.focus?.({preventScroll:true});}
  // A tap anywhere brings the whole result forward. Leaving takes the button, because a player
  // who was still sending prayers a moment ago must not tap the dawn away.
  function rush(){
    if(!root||done&&kind!=='reel'||performance.now()-born<650)return false;
    if(kind==='home'&&Homeward.hurry())return true;
    if(kind==='brew')return BrewScene.hurry();
    if(kind==='reel')return MusterScene.hurry();
    root.classList.add('rush');for(const t of timers.splice(0))clearTimeout(t);
    for(const step of steps.slice())act(step);
    for(const c of counts)c.t0=-1e9;
    return true;
  }
  function drop(){
    for(const t of timers.splice(0))clearTimeout(t);
    clearTimeout(autoTimer);cancelAnimationFrame(raf);if(kind==='home')Homeward.stop();if(kind==='brew')BrewScene.stop();if(kind==='chapter')Tableau.stop();root?.remove();root=null;kind='';steps=[];counts=[];motes=[];delete document.body.dataset.ceremony;
  }
  function close(after){
    if(!root||root.classList.contains('bye'))return false;
    const then=after||leave,node=root;node.classList.add('bye');
    for(const t of timers.splice(0))clearTimeout(t);
    timers.push(setTimeout(()=>{if(root!==node)return;drop();lastTick=0;then?.();refresh();saveGame();},still()?30:260));
    return true;
  }
  const show=cls=>()=>root?.classList.add(cls);

  /* ── 숫자 올리기와 흩날리는 것들 ── */
  function count(id,to,ms=620,text=won){const node=el(id);if(node)counts.push({node,to,ms:still()?1:ms,text,t0:performance.now(),seen:-1});}
  function loop(){
    if(!root)return;raf=requestAnimationFrame(loop);const t=performance.now();
    for(let i=counts.length-1;i>=0;i--){
      const c=counts[i],k=Math.min(1,(t-c.t0)/c.ms),v=c.to*(1-(1-k)*(1-k)),s=c.text(k>=1?c.to:Math.floor(v));
      if(s!==c.seen){c.seen=s;c.node.textContent=s;}
      if(k>=1){counts.splice(i,1);c.node.closest('div')?.classList.add('hit');}
    }
    if(kind==='home')Homeward.draw(t);else if(kind==='brew')BrewScene.draw(t);else if(kind!=='chapter'&&!still())air(t);
  }
  const TINT={night:['#ffe9a8','#ffd36e','#fff6d8'],harvest:['#ffd98a','#c7e07a','#ff9d5a'],loss:['#ff7a3a','#ffb068','#7b6a66'],victory:['#e4493d','#ffd35c','#3f97f0','#fffbe8','#3fae72']};
  let airAt=0;
  function air(t){
    const c=el('cmAir');if(!c)return;const w=innerWidth,h=innerHeight,k=Math.min(1.5,window.devicePixelRatio||1);
    if(t-airAt<(thrifty()?60:15))return;
    if(c.width!==Math.round(w*k)||c.height!==Math.round(h*k)){c.width=Math.round(w*k);c.height=Math.round(h*k);}
    const dt=Math.min(.05,(t-airAt)/1000||0),g=c.getContext('2d'),tint=TINT[kind]||TINT.night,ash=kind==='loss',paper=kind==='victory',want=Math.round((paper?90:46)*(thrifty()?.35:1));airAt=t;
    while(motes.length<want)motes.push({x:R()*w,y:R()*h,s:R(),a:R()*6.3,v:.5+R(),c:tint[Math.floor(R()*tint.length)]});
    g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,w,h);
    const alpha=Math.min(1,(t-born-500)/900);if(alpha<=0)return;
    for(const p of motes){
      p.a+=dt*(1+p.v*1.6);
      if(paper){p.y+=dt*(60+90*p.v);p.x+=Math.sin(p.a)*26*dt;}else{p.y-=dt*(ash?26:15)*(.6+p.v);p.x+=Math.sin(p.a)*10*dt+(ash?14:5)*dt;}
      if(p.y<-12){p.y=h+10;p.x=R()*w;}if(p.y>h+14){p.y=-10;p.x=R()*w;}if(p.x>w+12)p.x=-8;if(p.x<-12)p.x=w+8;
      if(paper){g.globalAlpha=alpha*.95;g.fillStyle=p.c;g.save();g.translate(p.x,p.y);g.rotate(p.a*.7);g.scale(1,Math.cos(p.a*1.7));g.fillRect(-4-p.s*2,-3,8+p.s*4,6);g.restore();continue;}
      const r=(1+p.s*2.1);g.globalAlpha=alpha*(.35+.55*Math.abs(Math.sin(p.a)));g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,r,0,6.3);g.fill();
      if(!ash&&!thrifty()){g.globalAlpha*=.22;g.beginPath();g.arc(p.x,p.y,r*3.4,0,6.3);g.fill();}
    }
    g.globalAlpha=1;
  }

  /* ── 밤을 지킨 새벽 ── */
  function night(n,flawless,finale=false){
    if(finale&&able()&&typeof Homeward!=='undefined')Homeward.fetch();
    const credits=CombatFX.credits(n.deeds),total=credits.reduce((a,c)=>a+c.sum,0),rank=u=>credits.find(c=>c.uid===u.uid)?.sum||0;
    const team=S.units.filter(u=>u.slot>=0&&u.slot<9).sort((a,b)=>rank(b)-rank(a)||b.star-a.star),best=total>0&&team.length>1?team[0]:null;
    const share=n.damage/Math.max(1,S.maxWall),boss=CombatFX.felled(n.deeds),last=n.number===30&&!S.endless,teaser=Pacing.teaser(n.number),relic=S.phase==='relic';
    const marks=1+(share<=.1?1:0)+(n.damage?0:1),said=Annals.line(n.number),news=[last||finale?'':grudgeNews(),teaser?esc(teaser):''].filter(Boolean);
    return raise('night',{shot:true,label:'제'+n.number+'일 밤 방어 성공',back:dawnScene,auto:1300,
      body:'<header><small class="cmKicker">'+Daybook.dayName(n.number)+' 밤'+(boss?' · 우두머리 '+esc(boss.name)+' 퇴치':'')+'</small>'+title(finale?'백두산 해방':last?'서른 밤':'방어 성공')+
        '<div class="cmSeals">'+seal('守','밤 지킴',true,0)+seal('堅','성벽 보전',marks>1,1)+seal('完','무피해',marks>2,2)+'</div></header>'+
        (boss&&sprite(boss.key)?'<div class="cmTrophy" aria-hidden="true"><i style="'+url(sprite(boss.key))+'"></i><b>封</b></div>':'')+troop(team,!!best)+
        '<footer>'+(best?'<p class="cmBest">오늘의 수훈 <b>'+esc(Annals.name(best))+' '+'★'.repeat(best.star||1)+'</b><span>'+esc(Roster.heroes[best.type].name)+' · 입힌 피해 '+won(rank(best))+'</span></p>':'')+(said?'<p class="cmAnnal"><i aria-hidden="true">史</i>'+esc(said)+'</p>':'')+
        '<div class="cmCard">'+cellOf('퇴치','cmKills','마리')+'<div class="'+(n.damage?'hurt':'clean')+'"><small>성벽</small><p><b>'+(n.damage?'−'+n.damage:'온전')+'</b></p></div>'+cellOf(flawless?'무피해 보상':'보상','cmGold','냥','gold')+'</div>'+
        (news.length?'<p class="cmNews">'+news.join('<br>')+'</p>':'')+go(relic?'유물 고르기':finale?'약방으로 돌아가기':'새날 맞이하기')+'</footer>',
      steps:[[90,()=>{show('s1')();play('stamp');}],[560,show('s2')],[920,()=>{show('s3')();play('star',0);}],[1110,()=>{if(marks>1)play('star',1);}],[1300,()=>{if(marks>2)play('star',2);}],
        [1420,()=>{show('s4')();count('cmKills',n.kills);count('cmGold',n.reward,620,v=>'+'+won(v));play('chink',2);}],[1980,()=>{show('s5')();if(best)play('sword');}],[2320,show('s6')]],
      leave:relic?()=>treasure():()=>{if(!showCampaignEnding())curtain('dawn');}});
  }

  /* ── 사흘마다 열리는 유물함: 석 점이 튀어나와 뒤집히고, 하나를 골라 가진다 ── */
  const chest='<svg class="cmChest" viewBox="0 0 220 150" aria-hidden="true"><defs><linearGradient id="cmBeam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff3bd"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></linearGradient></defs><g stroke="#1d0a05" stroke-width="4" stroke-linejoin="round"><g class="open"><path d="M34 58L46 14q64-14 128 0l12 44z" fill="#5a1710"/><path d="M48 54l8-32q54-10 108 0l8 32z" fill="#8f2a1c" stroke-width="2.500"/></g><path d="M26 60h168v18H26z" fill="#ffe08a" stroke="none"/><path class="beam" d="M40 66L-30-70h280L180 66z" fill="url(#cmBeam)" stroke="none"/><path d="M20 70h180l-8 70q-82 12-164 0z" fill="#8c2a1a"/><g class="lid"><path d="M16 74q0-48 40-54 54-8 108 0 40 6 40 54z" fill="#a5341f"/><path d="M34 62q2-28 28-32 48-7 96 0" fill="none" stroke="#e97a58" stroke-width="4" stroke-linecap="round"/></g></g><g fill="none" stroke="#ffcf5a" stroke-width="5"><path d="M20 78h180M31 134q79 10 158 0M56 80l5 58M164 80l-5 58"/></g><g fill="#ffcf5a" stroke="#1d0a05" stroke-width="3"><circle cx="110" cy="82" r="15"/><path d="M104 78h12v14h-12z" fill="#5a1710"/></g><g fill="#bfe9df" opacity=".9"><path d="M80 104q6-10 14 0-8 10-14 0zM126 104q8-10 14 0-6 10-14 0z"/><circle cx="110" cy="116" r="4"/><circle cx="98" cy="118" r="2.500"/><circle cx="122" cy="118" r="2.500"/></g></svg>';
  let take='';
  function treasure(){
    if(S.phase!=='relic')return false;
    const offer=Roster.relicChoices(),best=Roster.chooseAutoRelic(offer);take=best;
    const up=raise('relic',{label:'유물 고르기',back:'<div class="cmVault"><i class="cmRays"></i></div>',auto:1500,
      body:'<header><small class="cmKicker">사흘을 지킨 보답</small>'+title('유물 고르기')+'<ul class="cmSets" id="cmSets"></ul></header>'+
        '<div class="cmTable">'+chest+'<ol class="cmRelics">'+offer.map((id,i)=>{
          const r=Roster.relicInfo(id,true);
          return '<li class="'+r.key+'" data-relic="'+id+'" style="--i:'+i+'"><div class="cmTurn"><span class="bk" aria-hidden="true">寶</span><button type="button" class="ft" onclick="Ceremony.choose(\''+id+'\')"><span class="cmArt">'+RelicArt.svg(id)+'</span><b>'+esc(r.name)+'</b><small>'+r.family+(r.rank?' · 강화':'')+'</small></button></div>'+(id===best?'<em>추천</em>':'')+'</li>';
        }).join('')+'</ol></div><footer><div class="cmLore" id="cmLore" aria-live="polite"></div>'+go('이 유물 갖기')+'</footer>',
      steps:[[90,()=>{show('s1')();play('drum');}],[620,()=>{show('s2')();play('chest');buzz('success');}],[900,()=>{show('s3')();play('whoosh');}],...[1180,1330,1480].map(t=>[t,()=>play('paper')]),[1780,()=>{show('s4')();choose(best);}],[2050,show('s6')]],
      leave:()=>Roster.takeRelic(take)});
    if(up)tally();
    return up;
  }
  const buzz=kind=>{if(typeof haptic==='function')haptic(kind);};
  // Four families stand under the title; the light that would go on if this one is taken blinks.
  function tally(){
    const r=Roster.relicInfo(take,true),ready=root.classList.contains('s4');
    el('cmSets').innerHTML=Roster.relicFamilies().map(f=>'<li class="'+f.key+(ready&&f.key===r.key?' on':'')+'"><i>'+f.mark+'</i><span><b>'+f.name+'</b><u>'+[1,2,3,4].map(n=>'<s class="'+(n<=f.count?'lit':ready&&f.key===r.key&&n===r.after&&r.after>f.count?'next':'')+(n%2?'':' mark')+'"></s>').join('')+'</u></span></li>').join('');
  }
  function choose(id){
    if(kind!=='relic'||!root||root.classList.contains('got')||!Roster.relicChoices().includes(id))return;
    if(!done&&root.classList.contains('s3')&&!root.classList.contains('s4'))rush();
    take=id;const r=Roster.relicInfo(id,true);
    for(const li of root.querySelectorAll('.cmRelics li')){const on=li.dataset.relic===id;li.classList.toggle('on',on);li.querySelector('.ft').setAttribute('aria-pressed',on);}
    el('cmLore').innerHTML='<h3>'+esc(r.name)+(r.rank?' <i>'+(r.rank+1)+'겹</i>':'')+'</h3><p>'+esc(r.desc)+'</p>'+(r.tier?'<small class="'+(r.unlocked?'ready':'')+'"><b>'+r.family+' '+(r.unlocked?r.tier+'종 달성':r.after+'/'+r.tier+'종')+'</b> '+esc(r.effect)+'</small>':'<small><b>'+r.family+'</b> 네 가지를 모두 모았습니다.</small>');
    tally();if(done)play('move');
  }

  /* ── 해 질 녘 정산: 광주리에 담긴 약재와 저녁에 찾아온 장정 ── */
  // A bamboo basket, woven: uprights first, then each round passes in front of one and behind the next.
  const basket=(()=>{
    const at=(x,y)=>{const t=(y-30)/72,l=14+20*t,r=186-20*t;return [l+(r-l)*x,y+(1-Math.pow(x*2-1,2))*(22-4*t)];};
    let weave='';
    for(let row=0;row<4;row++)for(let i=0;i<9;i++){
      const y=44+row*15.5,a=at(i/9+.012,y),b=at((i+1)/9-.012,y),c=at((i+1)/9-.012,y+11),d=at(i/9+.012,y+11),tone=(i+row)%2?['#b98146','#c08a4e','#a97238'][(i*2+row)%3]:'#7d5128';
      weave+='<path d="M'+[a,b,c,d].map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'z" fill="'+tone+'" stroke-width="'+((i+row)%2?2.4:1.4)+'"/>';
    }
    return '<svg class="cmBasket" viewBox="0 0 200 120" aria-hidden="true">'+Ink.redraw('<path d="M14 30q86 26 172 0l-20 72q-66 22-132 0z" fill="#8a5a2c" stroke-width="4.500"/>'+weave+'<path d="M33 101q67 21 134 0l-2 9q-65 18-130 0z" fill="#a9713a" stroke-width="3"/><path d="M8 23q92 30 184 0v14q-92 30-184 0z" fill="#c9964f" stroke-width="4"/><path d="M27 31l9 13M52 37l8 14M79 41l7 14M107 42l6 14M135 40l5 14M162 35l5 13" fill="none" stroke="#7a4c22" stroke-width="3.400"/><path d="M16 28q84 25 168 0" fill="none" stroke="#ecd09a" stroke-width="2.200"/>',{stroke:'#22140a','stroke-width':3},4)+'</svg>';
  })();
  // Where each herb comes to rest: a wide row in the rim, then a narrower one on top.
  const HEAP=[[50,2],[27,0],[73,0],[39,5],[62,5],[15,4],[85,4],[50,19],[31,17],[69,17],[42,31],[59,31],[22,17],[78,17],[50,43]];
  function harvest(){
    const h=S.day?.harvest,m=S.day?.muster;if(!h)return false;
    // The feast gives the evening its name, the basket its size, and tomorrow its goal.
    const feast=Joy.feast(h);
    const picked=Object.entries(h.byHerb||{}).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]),total=picked.reduce((a,[,v])=>a+Math.floor(v),0);
    const need=Math.max(1,S.units.filter(u=>u.slot>=0&&u.slot<9&&u.hp>0).length),doses=Math.min(need,Dosing.grown()),coins=S.day.purse?.in?.field||0,lines=h.bingo||0,best=S.meta.fieldBest||0;
    const pile=[];for(let i=0;pile.length<Math.min(15,total)&&i<60;i++){const p=picked[i%picked.length];if(p&&(i<picked.length||p[1]>i))pile.push(p[0]);}
    // What the field has earned for the evening board: one turn is free, each mark reached adds one.
    const marks=[0,...Muster.TURNS],turns=m?.free||0,plan=turns-Muster.turnsOf(lines);
    const came=turns?'<p class="cmTurns">'+marks.map((k,i)=>'<i class="'+(lines>=k?'on':'')+'" style="--i:'+i+'"><b>'+(k?k+'줄':'거저')+'</b></i>').join('')+(plan>0?'<i class="on plan" style="--i:4"><b>방책 +'+plan+'</b></i>':'')+'</p>':'';
    return raise('harvest',{label:Daybook.dayName(S.wave)+' 수확 정산',back:'<div class="cmDusk"><i class="cmSky"></i><i class="cmSun"></i><i class="cmHills" style="'+url(HarvestStage.pictures[0])+'"></i><i class="cmGround"></i></div>',auto:1100,
      body:'<header><small class="cmKicker">'+Daybook.dayName(S.wave)+' 해 질 녘 · 오늘의 수확</small>'+title(HarvestStage.FEASTS[feast.n])+'</header>'+
        '<div class="cmHaul f'+feast.n+'" style="--n:'+feast.n+'"><div class="cmPile" aria-hidden="true">'+pile.map((id,i)=>'<i style="--i:'+i+';--x:'+HEAP[i][0]+'%;--y:'+HEAP[i][1]+'%;--r:'+(((i*53)%70)-35)+'deg">'+HerbArt.svg(id)+'</i>').join('')+'</div>'+basket+'<p class="cmTotal"><b id="cmHerbs">0</b><em>개</em></p>'+(h.newBest?'<strong class="cmBest">신기록!</strong>':best>total?'<small class="cmBest old">최고 '+won(best)+'개</small>':'')+'</div>'+
        '<div class="cmSeals">'+seal('藥','약첩 다 채움',doses>=need,0)+seal('豊','등롱 '+feast.n+'개',feast.n>0,1)+seal('興',h.joys>1?'신명 '+h.joys+'번':'신명',h.joys>0,2)+'</div>'+
        '<p class="cmNext">'+(feast.left?'<b>'+won(feast.left)+'알</b> 더 거두면 '+HarvestStage.FEASTS[feast.n+1]:'오늘은 더 바랄 것 없는 <b>대풍</b>입니다')+'</p>'+
        (came?'<div class="cmCame"><h3>저녁 모병 판 <b>'+turns+'번</b></h3>'+came+'</div>':'')+
        '<footer><div class="cmCard">'+cellOf('밭 엽전','cmCoins','냥','gold')+'<div class="'+(doses>=need?'clean':'')+'"><small>약첩</small><p><b>'+doses+'/'+need+'</b><em>명분</em></p></div>'+cellOf('밭 빙고','cmLines','줄')+(Jars.made()?'<div class="jar"><small>탕약 단지</small><p><b>'+Jars.made()+'</b><em>개</em></p></div>':'')+'</div>'+go(turns?'모병 판으로':'밤 준비하기')+'</footer>',
      steps:[[80,()=>{show('s1')();play('whoosh');}],[300,()=>{show('s2')();count('cmHerbs',total,900);play('match',2);}],[620,()=>play('match',4)],[940,()=>play('match',6)],
        [1180,()=>{show('s3')();count('cmCoins',coins,480,v=>'+'+won(v));count('cmLines',lines,480);play('chink',3);if(doses>=need||h.laps||h.joys)play('stamp');}],...(h.newBest?[[1300,()=>play('star',2)]]:[]),...(came?[[1560,()=>{show('s4')();play('drum');}],[1880,()=>play('recruit')]]:[]),[2150,show('s6')]]});
  }

  /* ── 밤을 맞기 전: 오늘 처방을 달여 나눠 마신다. 그림은 brew-scene.js가 그리고, 누르지 않아도 밤으로 넘어간다 ── */
  function brew(){
    const d=S.battle?.doses,name=S.day?.formula?.base||Rx.current();if(!d||!name||S.meta.brewOff||!able())return false;
    const team=S.units.filter(u=>u.slot>=0&&u.slot<9&&u.hp>0).sort((a,b)=>a.slot-b.slot).map(u=>({type:u.type,state:Dosing.state(u)}));
    const v=Rx.verbs(name),drink=!/external|aromatic/.test(v.route),use=drink?'복용':v.use,bad=d.backlash||0,all=!d.hungry,well=d.fed>bad,pct=n=>Math.round(Math.abs(100*n-100)),low=Dosing.hunger();
    const cost=d.fed?Object.keys(Rx.materialCost(name)):[],list=cost.slice(0,7),names=list.slice(0,4).join(' · ')+(cost.length>4?' 외 '+(cost.length-4)+'가지':'');
    const lines=[names||'오늘 약재를 넣습니다',drink?'은근한 불에 정성껏 달입니다':'정성껏 고아 냅니다',drink?'한 사발씩 돌립니다':'한 사람씩 '+use+'합니다'];
    const up=raise('brew',{label:'약 달이기',back:'<canvas class="bwArt" id="bwArt" aria-hidden="true"></canvas>',
      body:'<header><small class="cmKicker">'+Daybook.dayName(S.wave)+' 해 질 녘 · 오늘의 처방</small><div id="bwTitle">'+title(d.fed?name:'빈 약탕기')+'</div><p class="bwSay" id="bwSay" aria-live="polite"></p></header>'+
        '<footer><div class="cmCard"><div class="'+(all?'clean':'hurt')+'"><small>'+use+'</small><p><b id="bwFed">0</b><em>/ '+team.length+'명</em></p></div>'+
        (well?'<div class="gold"><small>공격</small><p><b>+'+pct(Dosing.FED.damage)+'</b><em>%</em></p></div><div class="clean"><small>받는 피해</small><p><b>−'+pct(Dosing.FED.incoming)+'</b><em>%</em></p></div>':
          bad?'<div><small>공격</small><p><b>그대로</b></p></div><div><small>받는 피해</small><p><b>그대로</b></p></div>':
          '<div class="hurt"><small>공격</small><p><b>−'+pct(low.damage)+'</b><em>%</em></p></div><div class="hurt"><small>받는 피해</small><p><b>+'+pct(low.incoming)+'</b><em>%</em></p></div>')+'</div>'+
        (all&&!bad?'':'<p class="cmNews">'+[d.hungry?'빈속 '+d.hungry+'명은 오늘 밤 약해집니다':'',bad?'약이 맞지 않아 '+bad+'명은 힘을 얻지 못했습니다':''].filter(Boolean).join(' · ')+'</p>')+
        '</footer><button type="button" class="tsSkip hwSkip" onclick="BrewScene.finish()">건너뛰기</button>',
      steps:[],leave:()=>nightCall()});
    if(up)BrewScene.begin(el('bwArt'),{team,name,drink,herbs:list},{
      say(i){el('bwSay').innerHTML='<span>'+esc(lines[i])+'</span>';},
      count(n){const b=el('bwFed');b.textContent=n;b.classList.remove('hit');void b.offsetWidth;b.classList.add('hit');},
      result(){el('bwTitle').innerHTML=title(bad&&!well?'약기 역류':all?'전원 '+use:d.fed?d.fed+'명 '+use:'약이 없습니다');el('bwSay').innerHTML='';play('stamp');root.classList.add('told','s4','s5');},
      done:()=>close()});
    if(up)timers.push(setTimeout(show('s1'),60));
    return up;
  }

  /* ── 무너진 밤 ── */
  const nth=n=>{
    if(n===1)return '첫 번째';if(!(n>0&&n<100))return n+'번째';
    const ten=Math.floor(n/10),one=n%10;
    return (one?['','열','스물','서른','마흔','쉰','예순','일흔','여든','아흔'][ten]+['','한','두','세','네','다섯','여섯','일곱','여덟','아홉'][one]:['','열','스무','서른','마흔','쉰','예순','일흔','여든','아흔'][ten])+' 번째';
  };
  // One small lamp is left in the ruin; it catches again beside the words that ask for it.
  const lamp='<svg class="cmLamp" viewBox="0 0 34 46" aria-hidden="true"><path d="M17 0v7" stroke="#2a130a" stroke-width="2.500"/><path d="M9 7h16l4 6v20l-4 6H9l-4-6V13z" fill="#3a2115" stroke="#1a0a05" stroke-width="2"/><path class="g" d="M11 11h12l2.500 4v15L23 34H11l-2.500-4V15z" fill="#6a5542"/><path class="f" d="M17 15q6 6 3.500 11.500a3.900 3.900 0 0 1-7 0Q11.500 21.500 17 15z" fill="#fff3c0"/></svg>';
  function loss(){
    const art=TitleScreen.art,record=S.cleared>0&&S.cleared>=(S.meta.best||0),stood=S.meta.stood?.day===S.wave?S.meta.stood:null;
    return raise('loss',{shot:true,label:'약방 함락',back:'<i class="cmCrack" aria-hidden="true">'+cracks()+'</i><div class="cmRuin"><i class="sky" style="'+url(art.sky)+'"></i><i class="ghost" style="'+url(art.ghost)+'"></i><i class="gate" style="'+url(art.gate)+'"></i></div>',
      body:'<header><small class="cmKicker">'+nth(S.wave)+' 밤, 끝내 성문이 무너졌습니다.</small>'+title('약방 함락')+'</header>'+
        '<footer><div class="cmCard">'+cellOf('지킨 밤','cmNights','일')+cellOf('퇴치','cmKills','마리')+cellOf('최고 연쇄','cmChain','연쇄')+'</div>'+
        '<p class="cmNews">'+(record?'<b>가장 멀리 간 기록입니다.</b>':'최고 기록 '+(S.meta.best||0)+'일 밤')+'<br>시설·연구·수련과 도감은 그대로 남습니다.'+(mercyNews()?'<br>'+mercyNews():'')+'</p>'+(stood?'<p class="cmStood"><small>'+esc(stood.said)+'</small>'+stood.names.map(esc).join(' · ')+'</p>':'')+
        '<button type="button" class="cmGo" id="cmGo" onclick="Ceremony.go(\'fresh\')">'+lamp+'<b>다시 불을 켜기</b><small>새 날씨, 새 적으로 첫날부터</small></button>'+
        '<div class="cmPair"><button type="button" onclick="Ceremony.go(\'same\')">같은 판 재도전</button><button type="button" onclick="Ceremony.go(\'book\')">장정 돌아보기</button></div></footer>',
      steps:[[20,()=>{show('s1')();play('crumble');}],[820,show('s2')],[1250,()=>{show('s3')();play('stamp');}],[2050,()=>{show('s4')();count('cmNights',S.cleared);count('cmKills',S.kills,800);count('cmChain',S.chainBest||0);}],[2650,()=>{show('s6')();play('glint');}]]});
  }
  // Cracks run out from the broken gate; the same hand draws them every time.
  function cracks(){
    const w=innerWidth,h=innerHeight,u=Math.min(w,h)/100;let out='';
    const line=(x,y,a,n,seed,wide)=>{
      let d='M'+x.toFixed(1)+' '+y.toFixed(1);const twigs=[];
      for(let q=0;q<n;q++){
        a+=Math.sin(seed*7.1+q*3.3)*.5;const l=u*(7+((seed*13+q*7)%10));x+=Math.cos(a)*l;y+=Math.sin(a)*l;d+='L'+x.toFixed(1)+' '+y.toFixed(1);
        if(n>5&&q%2)twigs.push([x,y,a+(q%4===1?.9:-.9)]);
      }
      out+='<path d="'+d+'" pathLength="1" stroke-width="'+wide+'"/>';
      twigs.forEach((t,i)=>line(t[0],t[1],t[2],3,seed+i*2.7+4,wide*.55));
    };
    for(let j=0;j<8;j++)line(w*.2,h*.56,j*Math.PI/4+.3,9,j+1,5.5);
    return '<svg viewBox="0 0 '+w+' '+h+'">'+out+'</svg>';
  }

  /* ── 서른 밤의 끝 ── */
  function victory(){
    const team=S.units.filter(u=>u.slot>=0&&u.slot<9).sort((a,b)=>b.star-a.star);
    return raise('victory',{label:'서른 번의 밤을 지켜 냈습니다.',back:dawnScene,
      body:'<header><small class="cmKicker">서른 번의 밤을 지켜 냈습니다.</small>'+title('고을을 지켰다')+'</header>'+troop(team,true)+
        '<footer><div class="cmCard">'+cellOf('지킨 밤','cmNights','일')+cellOf('퇴치','cmKills','마리')+cellOf('최고 연쇄','cmChain','연쇄')+'</div>'+
        '<button type="button" class="cmGo" id="cmGo" onclick="Ceremony.go(\'endless\')"><b>무한 방어 시작</b><small>지금껏 쌓은 모든 것을 들고 끝없이 지킵니다.</small></button>'+
        '<div class="cmPair"><button type="button" onclick="Ceremony.go(\'book\')">장정 돌아보기</button></div></footer>',
      steps:[[90,()=>{show('s1')();play('stamp');}],[420,show('s2')],[900,show('s3')],[1500,()=>{show('s4')();count('cmNights',S.cleared);count('cmKills',S.kills,900);count('cmChain',S.chainBest||0);}],[2400,show('s6')]]});
  }

  /* ── 거점의 장: 떠나는 고을의 수복 기록을 남기고, 새 고을의 사연을 펼친다. 그림은 tableau.js가 그린다 ── */
  const VIEW={soljae:['soljae-2',.4],ferry:['coast',.6],pyeongyang:['pyeongyang-2',.5],hwanghae:['hwanghae-1',.6],hanyang:['hanyang-2',.5],peninsula:['peninsula-1',.5],qing:['qing-2',.5],japan:['japan-2',.5],ryukyu:['ryukyu-1',.5],vietnam:['vietnam-2',.5],baekdu:['baekdu-3',.55]};
  const SHADE={ferry:'sigeun-gwi',pyeongyang:'h04-giheo',hwanghae:'h05-hyeolheo',hanyang:'h09-bulmyeon',peninsula:'yunghap-gwi',qing:'h08-hwayeol',japan:'h10-hanri',ryukyu:'h06-dameum',vietnam:'yunghap-gwi',baekdu:'mudang-1'};
  let leaves=[],leafAt=0;
  /* o.mend: the region just recovered, o.arrive: the region now entered, o.duel: the last fight has been declared */
  function chapter(o){
    const node=id=>CampaignBook.nodes.find(n=>n.id===id),pages=[];
    if(!able()||typeof Tableau==='undefined')return false;
    if(o.mend)pages.push({n:node(o.mend),mode:'mend',over:'수복 기록',name:node(o.mend).name,text:node(o.mend).success});
    if(o.arrive){const n=node(o.arrive);pages.push({n,mode:'arrive',over:n.place,name:n.subtitle,text:n.brief,warn:n.threat});}
    if(o.duel){const n=node('baekdu');pages.push({n,mode:'arrive',big:true,over:n.name,name:'백두산 결전',text:n.threat});}
    if(!pages.length)return false;
    const up=raise('chapter',{label:pages.map(p=>p.name).join(', '),back:'',body:'<div class="cpView"><canvas id="cpArt" aria-hidden="true"></canvas><i class="cpSeal" id="cpSeal" aria-hidden="true"></i></div><div class="cpText" id="cpText" aria-live="polite"></div><footer>'+go('다음 거점으로')+'</footer>',steps:[]});
    if(!up)return false;
    leaves=pages;leafAt=0;Tableau.fetch(pages.flatMap(p=>[VIEW[p.n.id][0],SHADE[p.n.id]||'mist']));leaf();
    return true;
  }
  function leaf(){
    const p=leaves[leafAt],n=p.n,last=leafAt===leaves.length-1,mend=p.mode==='mend',[art,x]=VIEW[n.id];
    done=false;born=performance.now();root.classList.remove('rush','ready','s1','s2','s3','s4','s6','mend','arrive');root.classList.add(p.mode);
    for(const t of timers.splice(0))clearTimeout(t);el('cpText').innerHTML='';
    el('cmGo').firstChild.textContent=last?'순행첩으로 돌아가기':'다음 거점으로';
    el('cpSeal').innerHTML='<b>'+esc(n.seal)+'</b><small>수복</small>';
    let begun=false;const begin=()=>{
      if(begun||!root||kind!=='chapter'||leaves[leafAt]!==p)return;begun=true;
      const from=1.15,pace=.026,end=(from+[...p.text].length*pace)*1000;
      el('cpText').innerHTML='<small class="cmKicker">'+esc(p.over)+'</small>'+title(p.name)+'<span class="sr-only">'+esc(p.text+' '+(p.warn||''))+'</span><p class="cpSay">'+TitleScreen.soak(p.text,from,pace)+'</p>'+(p.warn?'<p class="cpWarn" aria-hidden="true">'+esc(p.warn)+'</p>':'');
      run([[60,show('s1')],...(mend?[[2300,show('s2')]]:[]),[end+150,show('s3')],[Math.max(end+500,mend?2700:0),show('s6')]]);
    };
    Tableau.show(el('cpArt'),{node:n.id,art,x,mode:p.mode,shade:mend?'':SHADE[n.id],big:p.big},begin);
    timers.push(setTimeout(begin,1600));
  }

  /* ── 귀향: 두루마리가 다 지나간 자리에 제목과 명단이 선다. 그림과 걸음은 homeward.js가 그린다 ── */
  // Its script comes after the first screen (@@late in shell.html). Without it the ending opens as plain text.
  function home(again=false){
    if(!able()||typeof Homeward==='undefined')return false;
    const team=S.units.filter(u=>u.slot>=0&&u.slot<9).sort((a,b)=>b.star-a.star),towns=S.meta.campaign?.record?.length||0,kin=team.flatMap(u=>Annals.mate(u.uid));
    const names=team.map(u=>'<span>'+esc(Annals.name(u))+'<s>'+'★'.repeat(u.star||1)+'</s></span>').join('')+'<span>목사</span><span>선교사</span>';
    const up=raise('home',{label:'귀향',back:'<div class="hwRoll" id="hwRoll"><div class="hwView"><canvas id="hwScroll" aria-hidden="true"></canvas></div><i class="rod l"></i><i class="rod r"></i></div>',
      body:'<header><small class="cmKicker">1823년, 다시 약방으로</small>'+title('귀향')+'</header><div class="tsWords hwWords" id="hwWords" aria-live="polite"></div>'+
        '<footer><div class="hwCrew"><small>함께 돌아온 사람들</small><p>'+names+'</p>'+(kin.length?'<p class="kin">'+kin.map(esc).join(' · ')+'</p>':'')+'</div><div class="cmCard">'+cellOf('되찾은 고을','cmTowns','곳')+cellOf('지킨 밤','cmNights','일')+cellOf('퇴치','cmKills','마리')+'</div>'+
        go(again?'순행첩으로 돌아가기':'약방 문 열기',again?'':'지금껏 쌓은 모든 것을 들고 끝없이 지킵니다.')+'</footer><button type="button" class="tsSkip hwSkip" onclick="Homeward.finish()">건너뛰기</button>',
      steps:[],leave:again?null:()=>curtain('dawn')});
    if(up)Homeward.begin(el('hwScroll'),{team,open:show('open'),thud(){const r=el('hwRoll');r?.classList.remove('thud');void r?.offsetWidth;r?.classList.add('thud');},
      say(who,text){el('hwWords').innerHTML=text?'<small>'+esc(who)+'</small>'+text.match(/[^.]+\./g).map((line,i)=>'<span style="--i:'+i+'">'+esc(line.trim()).replace(/처마 밑에|하나 더/g,w=>w.replace(' ','\u00a0'))+'</span>').join(''):'';},
      done(){
        root.classList.add('told');play('victory');
        run([[60,()=>{show('s1')();play('stamp');}],[900,show('s3')],[1500,()=>{show('s4')();count('cmTowns',towns);count('cmNights',S.cleared);count('cmKills',S.kills,900);}],[2400,show('s6')]]);
        if(S.mode==='auto')autoTimer=setTimeout(()=>close(),9000);
      }});
    return up;
  }

  /* ── 단추 ── */
  function pick(what){
    if(!root||!done)return rush();
    if(kind==='relic'){
      if(root.classList.contains('got'))return;
      root.classList.add('got');clearTimeout(autoTimer);play('stamp');buzz('success');
      timers.push(setTimeout(()=>play('relic'),150),setTimeout(()=>close(),still()?30:760));return;
    }
    if(kind==='chapter'&&leafAt<leaves.length-1){leafAt++;play('paper');leaf();return;}
    if(what==='fresh')return close(()=>RunBook.retry(false));
    if(what==='same')return close(()=>RunBook.retry(true));
    if(what==='endless')return close(()=>enterEndless());
    if(what==='book')return close(()=>openPanel('result'));
    // The board takes the place of the harvest at once, so the camp behind does not give away who came.
    if(kind==='harvest'&&MusterScene.open())return;
    return close();
  }

  /* ── 먹 장막: 때가 바뀔 때 한 번 쓸고 지나간다. 누르기를 막지 않는다 ── */
  const SHEET={field:'수확',night:'밤',dawn:'새벽'};
  function omen(k){
    const w=S.wave,boss=w%10===0;
    if(k==='night')return boss?'오늘 밤, 우두머리가 어둠을 몰고 옵니다.':'주술귀 '+(S.battle?.total||0)+'무리가 옵니다'+(Battle.grudge()?' · 앙심 '+Battle.grudge()+'단':'');
    return boss?'오늘 밤, 우두머리가 어둠을 몰고 옵니다.':w%5===0?'오늘 밤, 심판 군세가 성문을 두드립니다.':w%3===0?'오늘 밤을 지키면 유물 하나':'마침내 새날이 밝았습니다.';
  }
  function curtain(k,sub){
    if(!able()||root||still()||S.mode==='auto'&&k!=='night')return false;
    clearTimeout(veilTimer);veil?.remove();
    veil=document.createElement('div');veil.id='cmVeil';veil.className='cmVeil '+k+(k==='night'&&S.wave%10===0?' omen':'');veil.setAttribute('aria-hidden','true');
    veil.innerHTML='<i></i>'.repeat(7)+'<p><s></s><u style="'+url(TitleScreen.art.mist)+'"></u><small>'+Daybook.dayName(S.wave)+'</small><b>'+SHEET[k]+'</b><em>'+esc(sub||omen(k))+'</em></p>';
    document.body.append(veil);const node=veil;
    veilTimer=setTimeout(()=>{node.remove();if(veil===node)veil=null;},1200);
    play(k==='night'?'drum':'whoosh');
    return true;
  }
  return {raise,close,night,harvest,brew,relic:treasure,choose,loss,victory,chapter,home,curtain,able,letters:title,nth,go:pick,rush,open:()=>!!root,covers:()=>(kind==='home'||kind==='brew'||kind==='chapter')&&!root.classList.contains('bye'),kind:()=>kind,ready:()=>done};
})();

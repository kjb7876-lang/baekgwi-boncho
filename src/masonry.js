/* 성벽 쌓기 (2026-12-11): 다섯째 날부터 해 질 녘에 하루 한 번 하는 성돌 쌓기.
   폭 6칸, 높이 8칸의 성벽 틀에 성돌 16개를 차례로 떨어뜨린다. 성돌은 막돌(1칸)·장대석(2칸)·긴 장대석(3칸)·귀돌(ㄱ자 3칸) 네 가지다.
   돌을 옮기고 돌린 뒤 놓으면 위에서 곧장 떨어져 처음 닿는 곳에 걸린다. 가득 찬 단은 지워지지 않고 그대로 성벽이 된다.
   빈칸 없이 채운 단이 많을수록 그날 밤 성벽이 단단해진다. 단마다 최대 내구의 2%를 바로 보수하고,
   4단 이상이면 그날 밤 성벽 피해 −8%, 6단 이상이면 −15%. 돌 밑에 막힌 빈칸이 6개 이상이면 피해 감소가 한 단계 내려간다. */
const Masonry=(()=>{
  'use strict';
  const W=6,H=8,STONES=16;
  const KINDS={
    block:{name:'막돌',cells:[[0,0]],weight:.2},
    long:{name:'장대석',cells:[[0,0],[1,0]],weight:.35},
    beam:{name:'긴 장대석',cells:[[0,0],[1,0],[2,0]],weight:.2},
    corner:{name:'귀돌',cells:[[0,0],[1,0],[0,1]],weight:.25}
  };
  const ORDER=Object.keys(KINDS);
  function state(){return S.day?.masonry||null;}
  function unlocked(){return typeof Unlocks==='undefined'||Unlocks.open('masonry');}
  function window_(){return S.phase==='prep'&&S.day?.stage==='camp';}
  function available(){return unlocked()&&window_()&&!(state()?.done);}
  /* 돌리기: 시계 방향 90도를 rot번. 가장 좌측 아래 칸이 (0,0)이 되게 맞춘다. */
  function shape(kind,rot){
    let pts=KINDS[kind].cells.map(([x,y])=>[x,y]);
    for(let i=0;i<((rot%4)+4)%4;i++)pts=pts.map(([x,y])=>[y,-x]);
    const mx=Math.min(...pts.map(p=>p[0])),my=Math.min(...pts.map(p=>p[1]));
    return pts.map(([x,y])=>[x-mx,y-my]);
  }
  function width(cells){return Math.max(...cells.map(p=>p[0]))+1;}
  function pick(){
    let r=rng();
    for(const k of ORDER){if(r<KINDS[k].weight)return k;r-=KINDS[k].weight;}
    return 'long';
  }
  function cell(g,x,y){return g[y*W+x]==='1';}
  function fits(g,cells,x,y){return cells.every(([dx,dy])=>{const cx=x+dx,cy=y+dy;return cx>=0&&cx<W&&cy>=0&&(cy>=H||!cell(g,cx,cy));});}
  /* 위에서 곧장 떨어뜨려 처음 닿는 높이. 틀 위로 넘치면 null. */
  function landing(g,cells,x){
    let y=H;
    while(y>0&&fits(g,cells,x,y-1))y--;
    return cells.every(([,dy])=>y+dy<H)?y:null;
  }
  function start(){
    if(!available())return false;
    if(state())return true;
    S.day.masonry={grid:'0'.repeat(W*H),kind:pick(),next:pick(),rot:0,x:2,left:STONES,done:false,placed:0};
    clamp();save();return true;
  }
  function clamp(){const m=state();if(!m)return;const w=width(shape(m.kind,m.rot));m.x=Math.max(0,Math.min(W-w,m.x));}
  function save(){if(typeof activePanel!=='undefined'&&activePanel==='masonry'&&typeof renderPanel==='function')renderPanel(false);if(typeof saveGame==='function')saveGame();}
  function move(d){const m=state();if(!m||m.done||!window_())return false;m.x+=d;clamp();save();return true;}
  function rotate(){const m=state();if(!m||m.done||!window_())return false;m.rot=(m.rot+1)%4;clamp();save();return true;}
  function moveTo(x,rot){const m=state();if(!m||m.done||!window_())return false;m.rot=((rot|0)%4+4)%4;m.x=x|0;clamp();return true;}
  function drop(){
    const m=state();if(!m||m.done||!window_())return false;
    const cells=shape(m.kind,m.rot),y=landing(m.grid,cells,m.x);
    if(y==null){finish('overflow');return false;}
    const g=m.grid.split('');
    for(const [dx,dy] of cells)g[(y+dy)*W+m.x+dx]='1';
    const before=courses(m.grid);
    m.grid=g.join('');m.placed++;m.left--;
    const now=courses(m.grid);
    if(typeof sfx==='function')sfx('brick',now>before?1:0);
    if(now>before&&typeof toast==='function')toast('성벽 '+now+'단 완성');
    m.kind=m.next;m.next=pick();m.rot=0;m.x=2;clamp();
    if(m.left<=0)finish('done');else save();
    return true;
  }
  function courses(grid){let n=0;for(let y=0;y<H;y++){let full=true;for(let x=0;x<W;x++)if(grid[y*W+x]!=='1'){full=false;break;}if(full)n++;}return n;}
  function holes(grid){let n=0;for(let x=0;x<W;x++){let top=-1;for(let y=H-1;y>=0;y--)if(grid[y*W+x]==='1'){top=y;break;}for(let y=0;y<top;y++)if(grid[y*W+x]!=='1')n++;}return n;}
  /* 성과 → 방어. 단마다 즉시 보수 2%, 밤 피해 감소는 4단 8%, 6단 15%. 막힌 빈칸 6개 이상이면 한 단계 낮춘다. */
  function grade(c,h){
    let step=c>=6?2:c>=4?1:0;
    if(h>=6)step=Math.max(0,step-1);
    return {courses:c,holes:h,repairPct:.02*Math.min(c,H),guard:[1,.92,.85][step]};
  }
  function finish(why){
    const m=state();if(!m||m.done)return null;
    const r=grade(courses(m.grid),holes(m.grid));
    const repair=m.hired?0:Math.round(S.maxWall*r.repairPct),before=S.wall;
    S.wall=Math.min(S.maxWall,S.wall+repair);
    Object.assign(m,{done:true,end:why,courses:r.courses,holes:r.holes,guard:r.guard,repaired:Math.round(S.wall-before)});
    if(typeof sfx==='function')sfx(r.guard<1?'relic':'recruit');
    if(typeof toast==='function')toast('성벽 쌓기 · '+r.courses+'단'+(m.hired?'':' · 보수 +'+m.repaired)+(r.guard<1?' · 오늘 밤 성벽 피해 −'+Math.round((1-r.guard)*100)+'%':''));
    save();return r;
  }
  /* 삯을 받은 석수가 대신 쌓는다: 빈칸 없이 아래에서부터 rows단 (src/agency.js). 금 간 곳을 메우는 보수는 직접 쌓을 때만 된다. */
  function hire(rows){
    if(!available()||state())return null;
    S.day.masonry={grid:'1'.repeat(W*rows)+'0'.repeat(W*(H-rows)),kind:'block',next:'block',rot:0,x:0,left:0,done:false,placed:0,hired:true};
    return finish('hired');
  }
  /* 그날 밤 성벽 피해 배율. 낮과 같은 날의 기록만 쓴다. */
  function guard(){const m=state();return m?.done&&Number(m.guard)>0?m.guard:1;}
  /* 남은 돌을 버리고 지금까지 쌓은 대로 마친다. */
  function stop(){const m=state();if(!m||m.done||!window_())return null;return finish('stop');}
  /* 화면 */
  function board(m){
    const cells=shape(m.kind,m.rot),y=m.done?null:landing(m.grid,cells,m.x),ghost=new Set(),top=new Set();
    if(!m.done){
      if(y!=null)for(const [dx,dy] of cells)ghost.add((y+dy)*W+m.x+dx);
      for(const [dx,dy] of cells)top.add(dx+m.x+'/'+dy);
    }
    const full=new Set();for(let r=0;r<H;r++){let f=true;for(let x=0;x<W;x++)if(m.grid[r*W+x]!=='1')f=false;if(f)full.add(r);}
    let rows='';
    if(!m.done){
      const hgt=Math.max(...cells.map(p=>p[1]))+1;
      for(let r=hgt-1;r>=0;r--){rows+='<div class="ms-row ms-hand">';for(let x=0;x<W;x++)rows+='<i class="'+(top.has(x+'/'+r)?'ms-stone ms-'+m.kind:'')+'"></i>';rows+='</div>';}
    }
    for(let r=H-1;r>=0;r--){
      rows+='<div class="ms-row'+(full.has(r)?' ms-full':'')+'">';
      for(let x=0;x<W;x++){const i=r*W+x;rows+='<i class="'+(m.grid[i]==='1'?'ms-set':ghost.has(i)?'ms-ghost':'')+'"></i>';}
      rows+='</div>';
    }
    return '<div class="ms-wall" aria-label="성벽 틀 6칸 8단">'+rows+'</div>';
  }
  function mini(kind){
    const c=shape(kind,0),w=width(c),h=Math.max(...c.map(p=>p[1]))+1,set=new Set(c.map(([x,y])=>x+'/'+y));
    let out='<span class="ms-mini" style="grid-template-columns:repeat('+w+',10px)">';
    for(let r=h-1;r>=0;r--)for(let x=0;x<w;x++)out+='<i class="'+(set.has(x+'/'+r)?'on':'')+'"></i>';
    return out+'</span>';
  }
  function panel(){
    if(!unlocked())return '<p>'+Unlocks.note('masonry')+'</p>';
    const m=state();
    if(!m){
      return '<div class="ms-ui"><p>성돌 '+STONES+'개를 떨어뜨려 폭 6칸 성벽을 쌓습니다. 빈칸 없이 채운 단마다 성벽 내구를 최대치의 2%씩 바로 보수하고, 4단 이상이면 오늘 밤 성벽 피해가 8%, 6단 이상이면 15% 줄어듭니다. 돌 밑에 막힌 빈칸이 6개 이상이면 피해 감소가 한 단계 내려갑니다.</p>'+
        (window_()?'<button type="button" class="dayPrimary" onclick="Masonry.start()">성벽 쌓기 시작</button>':'<p>해 질 녘 야영 때 하루 한 번 쌓을 수 있습니다.</p>')+'</div>';
    }
    const c=courses(m.grid),h=holes(m.grid),r=grade(c,h);
    const info='<div class="ms-info"><span>남은 성돌 <b>'+m.left+'</b></span><span>완성 <b>'+c+'단</b></span><span>막힌 빈칸 <b>'+h+'</b></span>'+(m.done?'':'<span>다음 '+mini(m.next)+'</span>')+'</div>';
    if(m.done){
      return '<div class="ms-ui">'+info+board(m)+'<p class="ms-result"><b>'+(m.hired?'석수가 쌓은 ':'오늘 ')+'성벽 '+m.courses+'단</b>'+(m.hired?'':' · 보수 +'+m.repaired)+(m.guard<1?' · 오늘 밤 성벽 피해 −'+Math.round((1-m.guard)*100)+'%':' · 피해 감소 없음 (4단부터)')+'</p></div>';
    }
    return '<div class="ms-ui">'+info+board(m)+
      '<p class="ms-now">지금 돌 · '+KINDS[m.kind].name+' · 지금 놓으면 '+r.courses+'단 기준 보수 +'+Math.round(S.maxWall*r.repairPct)+'</p>'+
      '<div class="ms-pad"><button type="button" onclick="Masonry.move(-1)" aria-label="좌로 한 칸">◀</button><button type="button" onclick="Masonry.rotate()" aria-label="돌리기">⟳</button><button type="button" onclick="Masonry.move(1)" aria-label="우로 한 칸">▶</button><button type="button" class="ms-drop" onclick="Masonry.drop()">놓기</button></div>'+
      '<button type="button" class="ms-stop" onclick="Masonry.stop()">여기서 마치기</button></div>';
  }
  function campButton(){
    if(!unlocked()||!window_())return '';
    const m=state();
    const tip=!m?'하루 한 번 · 단마다 보수, 4단부터 밤 피해 감소':m.done?m.courses+'단 완성 · '+(m.guard<1?'밤 피해 −'+Math.round((1-m.guard)*100)+'%':'피해 감소 없음'):'쌓는 중 · 남은 성돌 '+m.left+'개';
    return '<button class="campAction" onclick="openPanel(\'masonry\')">'+(typeof icon==='function'?icon('gate'):'')+'<span><b>성벽 쌓기</b><small>'+tip+'</small></span><i>›</i></button>';
  }
  return {W,H,STONES,KINDS,shape,landing,courses,holes,grade,start,move,rotate,moveTo,drop,stop,finish,hire,guard,available,panel,campButton};
})();

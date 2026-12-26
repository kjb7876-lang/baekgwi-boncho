/* PC와 태블릿에서도 휴대폰과 똑같은 게임을 연다(사용자 요청 12-26: "폰 기준으로 두고 PC도 UI랑 플레이 방식 동일하게").
   이 페이지는 받던 것을 멈추고, 세로 폰 비율의 액자 하나에 같은 주소를 ?phone 으로 다시 연다.
   액자 안에서는 화면 폭, 미디어 조건, 고정 위치가 모두 폰 값이라 화면 코드를 따로 두지 않는다.
   저장은 주소(origin)에 묶여 있어 예전 PC 저장이 그대로 이어진다.
   휴대폰, 이미 폰 모양인 다른 페이지의 액자, 설치한 앱은 액자 없이 바로 연다. head에서 가장 먼저 돌므로 옛 문법만 쓴다. */
(function(w,d){
  // 액자 크기. 창 높이를 다 쓰되 글씨가 너무 작아지지 않게 안쪽 높이를 LOW~HIGH로 두고 배율로 맞춘다.
  var RATIO=1.85,TALLEST=2.17,LOW=680,HIGH=860,NARROW=360;
  function fit(W,H){
    var fw=Math.min(W,H/RATIO),fh=Math.min(H,fw*TALLEST),s=fh/Math.max(LOW,Math.min(HIGH,fh));
    if(fw/s<NARROW)s=fw/NARROW;
    var lw=Math.round(fw/s),lh=Math.round(fh/s);
    return {w:lw,h:lh,s:s,x:Math.round((W-lw*s)/2),y:Math.round((H-lh*s)/2)};
  }
  var inner=/[?&]phone\b/.test((w.location&&w.location.search)||'');
  function framed(){
    if(inner||!w.screen||!w.stop||!w.matchMedia||w.Capacitor)return false;
    if(w.parent!==w&&w.innerHeight>=w.innerWidth*1.3)return false;
    return !(w.matchMedia('(pointer:coarse)').matches&&Math.min(w.screen.width,w.screen.height)<600);
  }
  w.DESKTOP_FRAME={fit:fit,framed:framed};
  // 손가락으로 밀듯이 마우스로 끌어도 목록이 넘어간다. 게임이 끌기를 직접 받는 곳(touch-action:none)은 비켜 간다.
  function mouse(){
    var held=null,moved=false;
    function list(el,tall){
      for(;el&&el.nodeType===1&&el!==d.documentElement;el=el.parentElement){
        var cs=w.getComputedStyle(el),over=tall?cs.overflowY:cs.overflowX;
        if(cs.touchAction==='none')return null;
        if((over==='auto'||over==='scroll')&&(tall?el.scrollHeight>el.clientHeight+1:el.scrollWidth>el.clientWidth+1))return el;
      }
      return null;
    }
    d.addEventListener('pointerdown',function(e){
      moved=false;held=null;
      if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('input,select,textarea'))return;
      var x=list(e.target,false),y=list(e.target,true);
      // 막대를 직접 잡은 것은 브라우저에 맡긴다.
      if(y&&e.clientX>y.getBoundingClientRect().left+y.clientLeft+y.clientWidth)y=null;
      if(x||y)held={x:e.clientX,y:e.clientY,across:x,down:y,box:null};
    },true);
    d.addEventListener('pointermove',function(e){
      if(!held)return;
      if(!(e.buttons&1)){held=null;return;}
      var dx=e.clientX-held.x,dy=e.clientY-held.y;
      if(!held.box){
        if(Math.max(Math.abs(dx),Math.abs(dy))<8)return;
        held.key=Math.abs(dx)>Math.abs(dy)?'scrollLeft':'scrollTop';held.box=held.key==='scrollLeft'?held.across:held.down;
        if(!held.box){held=null;return;}
        held.from=held.box[held.key];try{held.box.setPointerCapture(e.pointerId);}catch(x){}
        w.getSelection().removeAllRanges();
      }
      held.box[held.key]=held.from-(held.key==='scrollLeft'?dx:dy);e.preventDefault();
    },true);
    // 끌고 난 손을 떼는 것은 누름이 아니다.
    d.addEventListener('pointerup',function(){if(held&&held.box){moved=true;setTimeout(function(){moved=false;},0);}held=null;},true);
    d.addEventListener('pointercancel',function(){held=null;},true);
    d.addEventListener('click',function(e){if(moved){moved=false;e.preventDefault();e.stopPropagation();}},true);
    d.addEventListener('dragstart',function(e){e.preventDefault();});
  }
  if(inner){
    // 액자가 커진 만큼 캔버스도 세밀하게 그린다. 파일로 연 판은 바깥을 볼 수 없어 기기 값을 그대로 쓴다.
    var own=Object.getOwnPropertyDescriptor(w,'devicePixelRatio');
    try{if(w.parent!==w&&w.parent.DESKTOP_FRAME&&own&&own.get)Object.defineProperty(w,'devicePixelRatio',{configurable:true,get:function(){return own.get.call(w)*(w.parent.DESKTOP_FRAME.scale||1);}});}catch(e){}
    d.documentElement.className+=' in-frame';
    mouse();
    return;
  }
  if(!framed())return;
  // body를 먼저 써 두고 멈춘다. body 없이 멈춘 문서는 Chrome이 화면을 그리지 않는다.
  // 끝의 plaintext는 멈춤이 듣지 않는 브라우저에서도 게임이 바깥에서 한 번 더 돌지 않게 나머지를 글로 삼킨다.
  d.write('<style>html,body{height:100%;margin:0;overflow:hidden;background:#0b1413}'+
    'body:before{content:"";position:fixed;inset:-40px;background:linear-gradient(#0b141366,#0b1413cc),url("@@asset(src/assets/fortress-outpost.webp)@@") center/cover,#16231f;filter:blur(5px)}'+
    '#room{position:fixed;top:env(safe-area-inset-top,0px);right:env(safe-area-inset-right,0px);bottom:env(safe-area-inset-bottom,0px);left:env(safe-area-inset-left,0px)}'+
    '#game{position:absolute;left:0;top:0;border:0;transform-origin:0 0;background:#111c1b;box-shadow:0 0 0 1px #c9a24f55,0 0 60px 12px #000a}</style></head>'+
    '<body><div id="room"><iframe id="game" title="한약BANG! 게임 화면"></iframe></div><plaintext style="display:none">');
  w.stop();
  var room=d.getElementById('room'),game=d.getElementById('game');
  function place(){
    var f=fit(room.clientWidth,room.clientHeight);if(!(f.w>0))return;
    w.DESKTOP_FRAME.scale=f.s;
    game.style.width=f.w+'px';game.style.height=f.h+'px';
    game.style.transform='translate('+f.x+'px,'+f.y+'px)'+(f.s===1?'':' scale('+f.s+')');
  }
  // 자판(Esc, 화살표)이 늘 게임으로 가게 한다.
  function focus(e){if(e.type==='mousedown')e.preventDefault();game.focus();}
  place();
  game.addEventListener('load',focus);w.addEventListener('resize',place);w.addEventListener('focus',focus);d.addEventListener('mousedown',focus);
  game.src=w.location.pathname+'?phone';
})(window,document);

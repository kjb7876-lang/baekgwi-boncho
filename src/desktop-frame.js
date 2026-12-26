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
  if(inner){
    // 액자가 커진 만큼 캔버스도 세밀하게 그린다. 파일로 연 판은 바깥을 볼 수 없어 기기 값을 그대로 쓴다.
    var own=Object.getOwnPropertyDescriptor(w,'devicePixelRatio');
    try{if(w.parent!==w&&w.parent.DESKTOP_FRAME&&own&&own.get)Object.defineProperty(w,'devicePixelRatio',{configurable:true,get:function(){return own.get.call(w)*(w.parent.DESKTOP_FRAME.scale||1);}});}catch(e){}
    d.documentElement.className+=' in-frame';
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

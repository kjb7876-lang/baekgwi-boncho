/* PC와 태블릿에서도 휴대폰과 똑같은 화면으로 한다. 큰 화면으로 열리면 이 문서는 틀만 남기고,
   같은 주소를 휴대폰 크기의 창에 다시 열어 그 안에서 게임을 돌린다. 안쪽 게임은 자기가 휴대폰에 있다고
   여기므로 화면 구성, 쪽 넘김, 끌기와 누르기가 따로 손대지 않아도 휴대폰과 같다.
   휴대폰, 앱, 다른 페이지 안에 담긴 게임은 아무것도 바꾸지 않는다. 주소 끝에 ?play=wide 를 붙이면 틀 없이 열린다. */
window.PhoneFrame=(function(w,d){
  var RATIO=9/16,TALL=800,SHORT=680,THIN=360;
  // 틀의 논리 크기(휴대폰의 CSS 픽셀)와 창에 맞춘 배율.
  function fit(W,H){
    var h=Math.max(SHORT,Math.min(TALL,H)),scale=H/h;
    if(W/scale<THIN){scale=W/THIN;h=H/scale;}
    return {w:Math.round(Math.min(W/scale,h*RATIO)),h:Math.round(h),scale:scale};
  }
  // 마우스로 쓰는 기기이거나, 짧은 변이 태블릿만 한 기기.
  function large(){
    var s=w.screen||{};
    return !!(w.matchMedia&&w.matchMedia('(hover:hover) and (pointer:fine)').matches)||Math.min(s.width||0,s.height||0)>=600;
  }
  function wanted(){
    try{return !!w.location&&w.top===w&&!w.Capacitor&&!w.androidBridge&&!/[?&]play=/.test(w.location.search)&&large();}
    catch(e){return false;}
  }
  function open(){
    // 이 아래로 오는 게임 본문은 글자로 흘려보내 실행하지 않고, 곧바로 문서를 틀로 갈아 끼운다.
    var name=d.title,icon=d.querySelector('link[rel=icon]');
    d.write('<body><div hidden><plaintext>');
    setTimeout(function(){
      d.open();
      d.write('<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0b1211">'+(icon?icon.outerHTML:'')+
        '<title>'+name+'</title><style>html,body{height:100%;margin:0;overflow:hidden;background:#0b1211}'+
        'body::before{content:"";position:fixed;inset:-40px;background:linear-gradient(#080d0dcc,#080d0d99 45%,#080d0dd9),url("@@asset(src/assets/battle-landscape.webp)@@") center/cover;filter:blur(7px)}'+
        '#phoneFrame{position:fixed;top:0;left:50%;border:0;transform-origin:0 0;background:#111c1b;box-shadow:0 0 0 2px #6b4a2a,0 0 0 3px #d9ab5c55,0 0 70px 12px #000c}</style></head><body></body></html>');
      var frame=d.createElement('iframe');
      frame.id='phoneFrame';frame.title=name;frame.allow='autoplay; fullscreen; clipboard-write; clipboard-read';
      function place(){
        var f=fit(w.innerWidth,w.innerHeight),s=frame.style;
        s.width=f.w+'px';s.height=f.h+'px';s.transform='scale('+f.scale+') translateX(-50%)';
        w.phoneScale=f.scale;
      }
      function focus(){try{frame.contentWindow.focus();}catch(e){}}
      place();w.addEventListener('resize',place);
      // 키보드(Esc, 쪽 넘김)는 늘 게임이 받는다.
      frame.addEventListener('load',focus);w.addEventListener('focus',focus);d.addEventListener('pointerup',focus);
      frame.src=w.location.pathname+'?play=phone'+w.location.hash;
      d.body.appendChild(frame);
      d.close();
    },0);
  }
  // 틀 안쪽 게임: 휴대폰에는 있고 마우스에는 없는 것만 채운다.
  function inside(){
    try{if(w.top===w||!/[?&]play=phone/.test(w.location.search)||!w.parent.phoneScale)return;}catch(e){return;}
    // 배율만큼 캔버스를 또렷하게 그려 커진 화면에서도 그림이 흐리지 않게 한다.
    var own=w.devicePixelRatio||1;
    try{Object.defineProperty(w,'devicePixelRatio',{configurable:true,get:function(){try{return (w.parent.devicePixelRatio||own)*(w.parent.phoneScale||1);}catch(e){return own;}}});}catch(e){}
    // 휴대폰의 스크롤바는 자리를 차지하지 않는다. 폭이 달라져 줄바꿈이 달라지지 않게 감춘다.
    var css=d.createElement('style');css.textContent='*{scrollbar-width:none}*::-webkit-scrollbar{display:none}';d.head.appendChild(css);
    d.addEventListener('pointerdown',grab,true);d.addEventListener('pointermove',pull,true);
    d.addEventListener('pointerup',drop,true);d.addEventListener('pointercancel',drop,true);
    d.addEventListener('dragstart',function(e){e.preventDefault();});
    d.addEventListener('click',function(e){if(!swallow)return;swallow=false;e.preventDefault();e.stopPropagation();},true);
  }
  // 손가락으로 밀듯이 마우스로 끌어 목록을 넘긴다. 게임이 끌기를 직접 받는 곳(touch-action)은 휴대폰처럼 비켜 간다.
  var held=null,swallow=false;
  function scroller(el,key){
    var tall=key==='y';
    for(;el&&el.nodeType===1&&el!==d.documentElement;el=el.parentElement){
      var cs=w.getComputedStyle(el),act=cs.touchAction,over=tall?cs.overflowY:cs.overflowX;
      if(act==='none'||act.indexOf(tall?'pan-x':'pan-y')>=0&&act.indexOf(tall?'pan-y':'pan-x')<0)return null;
      if((over==='auto'||over==='scroll')&&(tall?el.scrollHeight>el.clientHeight+1:el.scrollWidth>el.clientWidth+1))return el;
    }
    return null;
  }
  function grab(e){
    swallow=false;held=null;
    if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('input,select,textarea'))return;
    var x=scroller(e.target,'x'),y=scroller(e.target,'y');
    if(x||y)held={id:e.pointerId,x:e.clientX,y:e.clientY,across:x,down:y,box:null};
  }
  function pull(e){
    if(!held||e.pointerId!==held.id)return;
    if(!(e.buttons&1)){held=null;return;}
    var dx=e.clientX-held.x,dy=e.clientY-held.y;
    if(!held.box){
      if(Math.max(Math.abs(dx),Math.abs(dy))<8)return;
      held.key=Math.abs(dx)>Math.abs(dy)?'scrollLeft':'scrollTop';held.box=held.key==='scrollLeft'?held.across:held.down;
      if(!held.box){held=null;return;}
      held.from=held.box[held.key];
      try{held.box.setPointerCapture(e.pointerId);}catch(x){}
      var s=w.getSelection&&w.getSelection();if(s)s.removeAllRanges();
    }
    held.box[held.key]=held.from-(held.key==='scrollLeft'?dx:dy);e.preventDefault();
  }
  function drop(e){if(held&&held.box&&e.type==='pointerup')swallow=true;held=null;}
  if(wanted())open();else inside();
  return {fit:fit,wanted:wanted};
})(window,document);

'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {openGame}=require('./game-runtime.cjs');

const html=fs.readFileSync(process.env.GAME_HTML||path.resolve('dist/index.html'),'utf8');
const source=/<script id="phone-frame">([\s\S]*?)<\/script>/.exec(html)[1];

// Runs only the frame script, on a window of the given kind; reports whether it took the page over.
function visit({width=1366,height=680,screen={width:1920,height:1080},mouse=true,search='',framed=false,app=false,scale=0}={}){
  const written=[],later=[];
  const node=()=>({style:{},addEventListener(){},appendChild(){},classList:{add(){}}});
  const document={title:'한약BANG!',write:text=>written.push(text),querySelector:()=>null,createElement:node,head:node(),body:node(),documentElement:node(),addEventListener(){}};
  const window={document,screen,innerWidth:width,innerHeight:height,devicePixelRatio:2,location:{search,pathname:'/game/',hash:''},matchMedia:()=>({matches:mouse}),addEventListener(){},setTimeout:fn=>later.push(fn)};
  window.window=window;window.top=framed?{}:window;window.parent=framed?{phoneScale:scale,devicePixelRatio:2}:window;
  if(app)window.Capacitor={};
  vm.runInNewContext(source,window);
  return {taken:/<plaintext>$/.test(written[0]||''),window,PhoneFrame:window.PhoneFrame};
}

test('컴퓨터와 태블릿은 휴대폰 틀로 열리고, 휴대폰·앱·틀 안쪽은 그대로 열린다',()=>{
  assert.equal(visit().taken,true,'컴퓨터');
  assert.equal(visit({width:420,height:900}).taken,true,'창을 좁힌 컴퓨터');
  assert.equal(visit({mouse:false,screen:{width:1024,height:768}}).taken,true,'태블릿');
  assert.equal(visit({mouse:false,screen:{width:390,height:844}}).taken,false,'휴대폰');
  assert.equal(visit({mouse:false,screen:{width:844,height:390}}).taken,false,'눕힌 휴대폰');
  assert.equal(visit({app:true}).taken,false,'앱');
  assert.equal(visit({framed:true,search:'?play=phone',scale:1.2}).taken,false,'틀 안쪽');
  assert.equal(visit({search:'?play=wide'}).taken,false,'틀 없이 열기');
});

test('어떤 창에서도 틀은 창 안에 들어가고, 안쪽은 휴대폰 전체 화면 장면이 켜지는 크기다',()=>{
  const {fit}=visit().PhoneFrame;
  for(const [W,H] of [[1920,950],[1366,650],[2560,1300],[3440,1300],[1024,768],[820,1180],[800,700],[1200,420],[420,900],[300,900]]){
    const f=fit(W,H),name=W+'x'+H;
    assert.ok(f.w*f.scale<=W+1.5&&Math.abs(f.h*f.scale-H)<=1.5,name+' 창을 넘지 않고 높이를 채운다 '+JSON.stringify(f));
    assert.ok(f.w>=360&&f.w<=450&&f.h>=f.w*1.3,name+' 휴대폰 크기 '+JSON.stringify(f));
  }
});

test('틀 안쪽 캔버스는 커진 배율만큼 촘촘하게 그린다',()=>{
  assert.equal(visit({framed:true,search:'?play=phone',scale:1.25}).window.devicePixelRatio,2.5);
  assert.equal(visit({framed:true,search:'',scale:0}).window.devicePixelRatio,2,'다른 페이지에 담긴 게임은 그대로');
});

test('틀 스크립트는 게임 본문보다 먼저 오고, 게임 규칙에는 손대지 않는다',()=>{
  assert.ok(html.indexOf('<script id="phone-frame">')<html.indexOf('<style>'));
  assert.ok(html.indexOf('<title>')<html.indexOf('<script id="phone-frame">'));
  const game=openGame();
  assert.equal(game.run('PhoneFrame.wanted()'),false);
  assert.equal(game.run('S.wave'),1);
});

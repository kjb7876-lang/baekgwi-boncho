'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const html=fs.readFileSync(process.env.GAME_HTML||path.resolve('dist/index.html'),'utf8');
const code=/<script id="desktop-frame">([\s\S]*?)<\/script>/.exec(html)[1];
// Runs only the head script on a pretend device and reports what it did to the page.
function open({w,h,touch=false,screen=[w,h],search='',framedBy=null,app=false}){
  const seen={written:'',stopped:0,src:''},game={style:{},focus(){},addEventListener(){}};
  Object.defineProperty(game,'src',{set(v){seen.src=v;}});
  const window={innerWidth:w,innerHeight:h,screen:{width:screen[0],height:screen[1]},location:{search,pathname:'/baekgwi-boncho/'},
    matchMedia:q=>({matches:q==='(pointer:coarse)'&&touch}),stop(){seen.stopped++;},addEventListener(){}};
  window.parent=framedBy||window;if(app)window.Capacitor={};
  const document={documentElement:{className:''},write(t){seen.written+=t;},addEventListener(){},
    getElementById:id=>id==='game'?game:{clientWidth:w,clientHeight:h}};
  vm.runInNewContext(code,{window,document});
  return {...seen,game,window,document};
}

test('컴퓨터와 태블릿은 폰 모양 액자 안에 같은 게임을 연다',()=>{
  for(const device of [{w:1440,h:820},{w:1366,h:640},{w:500,h:900},{w:1180,h:820,touch:true},{w:820,h:1180,touch:true}]){
    const page=open(device);
    assert.equal(page.src,'/baekgwi-boncho/?phone');
    assert.equal(page.stopped,1);
    assert.match(page.written,/<iframe id="game"/);
    // The scenes need a phone on end: at most 820 wide and at least 1.3 times as tall.
    const width=parseFloat(page.game.style.width),height=parseFloat(page.game.style.height),scale=page.window.DESKTOP_FRAME.scale;
    assert.ok(width>=360&&width<=820&&height>=width*1.3,width+'x'+height);
    assert.ok(width*scale<=device.w+1&&height*scale<=device.h+1);
  }
});

test('휴대폰, 액자 안, 설치한 앱에서는 액자를 다시 만들지 않는다',()=>{
  for(const device of [{w:390,h:844,touch:true},{w:844,h:390,touch:true},{w:980,h:2121,touch:true,screen:[390,844]},
    {w:443,h:820,search:'?phone'},{w:430,h:900,framedBy:{}},{w:1180,h:820,touch:true,app:true}]){
    const page=open(device);
    assert.equal(page.src+page.written,'');
    assert.equal(page.stopped,0);
  }
});

test('창이 아무리 낮거나 좁아도 액자는 폰에서 확인한 크기를 지킨다',()=>{
  const {fit}=open({w:390,h:844,touch:true}).window.DESKTOP_FRAME;
  for(const w of [320,480,800,1366,2560,3840])for(const h of [420,640,820,1080,1440,2160]){
    const f=fit(w,h);
    assert.ok(f.w>=360&&f.w<=820&&f.h>=f.w*1.3,[w,h,f.w,f.h].join());
    assert.ok(f.x>=0&&f.y>=0&&f.w*f.s<=w+1&&f.h*f.s<=h+1,[w,h].join());
  }
});

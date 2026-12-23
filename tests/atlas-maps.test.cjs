'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {openGame}=require('./game-runtime.cjs');

function sheet(game,plate){
  game.run(`openPanel('atlas');CampaignAtlas.showPlate('${plate}')`);
  const html=game.run("CampaignAtlas.panel()"),[w,h]=game.read(`AtlasMaps.${plate}.view`);
  const pins=[...html.matchAll(/--x:([\d.]+)%;--y:([\d.]+)%" data-at-pin="(\w+)"[\s\S]*?<\/i>([^<]+)/g)].map(m=>({id:m[3],x:m[1]/100*w,y:m[2]/100*h,text:m[4]}));
  return {html,w,h,pins,map:game.read(`AtlasMaps.${plate}`)};
}

test('두 지도의 이름표는 화면 안에 있고 가장 좁은 폰에서도 누르는 자리가 겹치지 않는다',()=>{
  const game=openGame();
  for(const [plate,ids] of [['land',['soljae','ferry','pyeongyang','hwanghae','hanyang','peninsula']],['sea',['qing','japan','ryukyu','vietnam','baekdu','peninsula']]]){
    const {pins,w,h,map}=sheet(game,plate);
    assert.deepEqual(pins.map(p=>p.id),ids);
    // 320px phone: the map is 304px wide and a pin is 40px tall and as wide as its name.
    const scale=(320-16)/w,tall=40/scale,wide=p=>(p.text.length*12+32)/scale;
    for(const p of pins){
      assert.ok(p.x-wide(p)/2>0&&p.x+wide(p)/2<w&&p.y-tall/2>0&&p.y+tall/2<h,p.id+' 이름표가 지도 안에 있다');
      const [x,y]=map.places[p.id];assert.ok(x>0&&x<w&&y>0&&y<h,p.id+' 실제 자리가 지도 안에 있다');
    }
    for(const a of pins)for(const b of pins)if(a.id<b.id)assert.ok(Math.abs(a.x-b.x)>=(wide(a)+wide(b))/2||Math.abs(a.y-b.y)>=tall-3,a.id+'/'+b.id+' 누르는 자리');
  }
});

test('거점은 실제 방위대로 놓이고 길은 선행 거점을 모두 잇는다',()=>{
  const game=openGame(),land=sheet(game,'land').map,sea=sheet(game,'sea').map,at=land.places,to=sea.places;
  // 솔재현·나루 → 평양 → 해주 → 한양 → 조령: 북에서 남으로.
  const south=['soljae','ferry','pyeongyang','hwanghae','hanyang','peninsula'].map(id=>at[id][1]);
  assert.deepEqual(south,[...south].sort((a,b)=>a-b));
  assert.ok(at.hanyang[0]>at.hwanghae[0]&&at.peninsula[0]>at.hanyang[0]);
  assert.ok(to.qing[0]<to.peninsula[0]&&to.peninsula[0]<to.japan[0]&&to.baekdu[1]<to.peninsula[1]);
  assert.ok(to.ryukyu[1]>to.japan[1]&&to.vietnam[1]>to.ryukyu[1]&&to.vietnam[0]<to.qing[0]);
  const drawn=new Set([...land.edges,...sea.edges].map(e=>e[0]+'>'+e[1]));
  for(const n of game.read('CampaignBook.nodes.map(n=>({id:n.id,prereqs:n.prereqs}))'))for(const p of n.prereqs)assert.ok(drawn.has(p+'>'+n.id),p+' → '+n.id);
});

test('지도는 외부 파일 없이 그려지고 지어낸 곳과 참고한 옛 지도를 밝힌다',()=>{
  const game=openGame();
  for(const plate of ['land','sea']){
    const svg=sheet(game,plate).html.match(/<svg[\s\S]*?<\/svg>/)[0];
    assert.doesNotMatch(svg,/undefined|NaN|href=|url\((?!#)/);
  }
  assert.match(sheet(game,'land').html,/해좌전도[\s\S]*솔재현과 나루는 지어낸 곳/);
  assert.match(sheet(game,'sea').html,/천하여지도/);
  assert.match(game.run('About.panel()'),/해좌전도[\s\S]*천하여지도[\s\S]*Natural Earth/);
  assert.ok(fs.statSync('src/campaign/atlas-maps.js').size<100000);
});

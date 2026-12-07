'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {openGame}=require('./game-runtime.cjs');
const {beginNight,advanceNight}=require('./support.cjs');

function sourceFiles(dir,out=[]){
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    const full=path.join(dir,entry.name);
    if(entry.isDirectory())sourceFiles(full,out);
    else if(/\.(js|css|html|json)$/.test(entry.name))out.push(full);
  }
  return out;
}

test('제목 글꼴 부분집합이 게임에 쓰인 모든 한글 음절과 화면용 한자를 담고 있다',()=>{
  // seogwan.chars.txt is written by scripts/subset_font.py from the font's own character map.
  const have=new Set(fs.readFileSync('src/assets/seogwan.chars.txt','utf8'));
  const missing=new Set();
  // Hanja inside reference data and study cards deliberately stay on the device font.
  const reference=file=>/^src\/(data|study)\//.test(file.split(path.sep).join('/'))||file.endsWith('rx-evidence.js');
  for(const file of sourceFiles('src'))for(const ch of fs.readFileSync(file,'utf8')){
    const code=ch.codePointAt(0),hangul=code>=0xac00&&code<=0xd7a3,hanja=code>=0x4e00&&code<=0x9fff&&!reference(file);
    if((hangul||hanja)&&!have.has(ch))missing.add(ch);
  }
  assert.deepEqual([...missing].join(''),'','글꼴에 없는 음절은 기기 글꼴로 바뀌어 제목 서체가 섞인다. scripts/subset_font.py로 다시 만든다.');
});

test('밤을 지켜 내면 전장 위에 방어 성공 낙관이 한 번 찍히고 실제 전과를 적는다',()=>{
  const game=openGame();
  beginNight(game);
  game.run('S.wall=S.maxWall=100000');
  const [phase]=advanceNight(game);
  assert.notEqual(phase,'loss');
  const seals=game.read("$('fieldVfx').children.filter(e=>String(e.className).startsWith('nightSeal')).map(e=>({cls:e.className,html:e.innerHTML}))");
  assert.equal(seals.length,1);
  const night=game.read('S.lastNight');
  assert.ok(seals[0].html.includes('제1일 밤 방어 성공'));
  assert.ok(seals[0].html.includes('퇴치 '+night.kills));
  assert.ok(seals[0].html.includes('+'+night.reward+'냥'));
  assert.equal(seals[0].cls.includes('clean'),night.damage===0);
  assert.ok(seals[0].html.includes(night.damage?'성벽 −'+night.damage:'성벽 무피해'));
});

test('지도 단추와 지형 줄은 지도에서 할 일이 생겼을 때만 알리고 새벽 출정 창을 구분한다',()=>{
  const game=openGame();
  const cue=()=>game.read("(CampaignAtlas.hud(),{kind:$('atlasDoor').dataset.cue,text:$('terrainBriefCue').textContent})");
  assert.deepEqual(cue(),{kind:'',text:'전장 효과 ›'});
  game.run("S.meta.campaign.raw['당귀']=1");
  assert.deepEqual(cue(),{kind:'task',text:'표본 감별 ›'});
  game.run("const c=S.meta.campaign;c.fields=c.fields||{};c.fields.soljae=4;c.progress.soljae={wins:4,purified:1,trades:0,doses:0,supply:0}");
  assert.ok(game.run('Campaign.view().canAdvance'));
  assert.deepEqual(cue(),{kind:'go',text:'정찰 전 출정 가능 ›'});
  // Once a scout has been sent the departure window is closed until the next dawn.
  game.run('S.day.scoutConfirmed=true');
  assert.equal(game.run('Campaign.view().canAdvance'),false);
  assert.deepEqual(cue(),{kind:'wait',text:'내일 새벽 출정 ›'});
  game.run('S.day.scoutConfirmed=false');
  assert.ok(game.run("Campaign.act('advance')"));
  // The ferry's relief delivery is affordable straight away, so the cue moves on to that task instead of the old departure.
  assert.equal(game.run('Campaign.nodeId()'),'ferry');
  assert.ok(game.run('Campaign.view().canSupply'));
  assert.deepEqual(cue(),{kind:'task',text:'구휼 납품 ›'});
  assert.ok(game.run("Campaign.act('supply')"));
  assert.deepEqual(cue(),{kind:'',text:'전장 효과 ›'},'남은 과업이 밤 방어뿐이면 알림을 지운다');
});

test('진행 단위는 화면 어디서나 날과 밤으로 적는다',()=>{
  for(const file of sourceFiles('src').filter(f=>/\.(js|html)$/.test(f)))
    assert.ok(!fs.readFileSync(file,'utf8').includes('웨이브'),file+'에 웨이브 표기가 남아 있다');
  const game=openGame();
  assert.equal(game.run("hud(),$('footerRecord').textContent"),'최고 기록 없음');
  game.run('S.meta.best=7');
  assert.equal(game.run("hud(),$('footerRecord').textContent"),'최고 기록 제7일 밤');
});

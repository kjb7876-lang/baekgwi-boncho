const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {openGame}=require('./game-runtime.cjs');

const sourceRows=fs.readFileSync(path.resolve('docs/sources/herb-efficacy-v1.0.txt'),'utf8')
  .split(/\r?\n/).filter(l=>/^\d{3} \| /.test(l)).map(l=>l.split(' | ').map(x=>x.trim()));

test('제공 본초 효능 자료 474항목·45분류가 글자 그대로 실린다',()=>{
  const game=openGame();
  const data=game.read(`({n:HerbEfficacy.entries.length,g:HerbEfficacy.groups.length,t:Object.keys(HerbEfficacy.terms).length,
    rows:HerbEfficacy.entries.map(e=>[e.no,e.name,e.alias,e.hanja,e.part,e.effects,e.indications,e.caution,e.tag])})`);
  assert.equal(data.n,474);assert.equal(data.g,45);assert.equal(data.t,26);
  assert.equal(sourceRows.length,474);
  data.rows.forEach((r,i)=>{
    const s=sourceRows[i],label=r[1]+(r[2]?'('+r[2]+')':'');
    assert.deepEqual([String(r[0]).padStart(3,'0'),label,...r.slice(3)],s,'행 '+s[0]);
  });
  // The source deliberately omits doses; nothing numeric slips into efficacy fields.
  for(const r of data.rows)assert.doesNotMatch(r[5]+r[6],/\d/,r[1]);
});

test('같은 소리의 약재는 한자로 구분하고 애매하면 추측하지 않는다',()=>{
  const game=openGame();
  assert.equal(game.run(`HerbEfficacy.find('진피','陳皮').hanja`),'陳皮');
  assert.equal(game.run(`HerbEfficacy.find('진피','秦皮').hanja`),'秦皮');
  assert.equal(game.run(`HerbEfficacy.find('진피').hanja`),'陳皮');
  assert.equal(game.run(`HerbEfficacy.find('대추','大棗').name`),'대조');
  assert.equal(game.run(`HerbEfficacy.find('작약','芍藥')`),null);
  assert.equal(game.run(`HerbEfficacy.find('물푸레나무','陳皮')`),null);
});

test('본초 카드와 재료 기록은 효능을 제공 자료로 밝히고 창작 전투 효과와 구분한다',()=>{
  const game=openGame();
  const linked=game.read(`Object.keys(StudyHerbs).filter(n=>HerbEfficacy.find(n,StudyHerbs[n].hanja))`);
  assert.ok(linked.length>=95,'효능 연결 '+linked.length);
  const html=game.run(`StudyUI.efficacyBlock(HerbEfficacy.find('마황','麻黃'))`);
  assert.match(html,/발한산한·선폐평천·이수소종/);
  assert.match(html,/에페드린류/);
  assert.match(html,/제작자가 여러 본초학 자료를 모아 정리/);
  assert.match(html,/임상 효과가 입증되었다는 뜻이 아닙니다/);
  assert.match(html,/전투 효과는 이 내용과 별개인 창작/);
  const quiz=game.read(`StudyCore.cards().filter(c=>c.id.startsWith('herb:분류:')).map(c=>({id:c.id,right:c.options[c.correct]}))`);
  assert.ok(quiz.length>=90,'분류 문제 '+quiz.length);
  assert.ok(quiz.some(q=>q.id==='herb:분류:마황'&&q.right==='해표약'));
  // Stock herbs without a study card still show the study-text efficacy.
  const note=game.run(`IngredientView.record(S,'목향')`);
  assert.match(note,/전통 효능\(학습자료\)/);
  assert.match(note,/복용 지침이나 전투 효과가 아닙니다/);
});

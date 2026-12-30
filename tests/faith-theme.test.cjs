'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {openGame}=require('./game-runtime.cjs');

// The two sides must stay apart: the shop's people heal and keep the lamps, the ghosts use charms and curses.
// The faith of the shop's people is there to be noticed, never announced.
const SORCERY=/부적|주술|무당|퇴마|결계|제단|저주|호신옥|칠성|굿/;

test('우리 편의 이름, 기술, 유물에는 주술 낱말이 없다',()=>{
  const game=openGame();
  for(const book of ['heroes','skills','relics','jobs'])
    assert.doesNotMatch(JSON.stringify(game.read('Roster.'+book)).replaceAll('주술귀',''),SORCERY,book);
  assert.deepEqual(game.read('Roster.heroes.exorcist.tags'),['등불','의술','군관']);
  assert.deepEqual(game.read('Roster.heroes.healer.tags'),['의술','등불']);
});

test('적은 주술귀로 불리고 마지막 적은 백귀무당이다',()=>{
  const game=openGame(),book=game.read('({people:CampaignBook.people,bestiary:CampaignBook.bestiary,last:CampaignBook.nodes.at(-1)})');
  assert.equal(book.bestiary[0].name,'주술귀');
  assert.equal(book.last.boss,'백귀무당');
  assert.ok(game.run("BossLines.has('백귀무당')"));
});

test('주인공은 조선 최초의 신자이고 서양인 선교사가 첫날부터 함께한다',()=>{
  const game=openGame(),people=game.read('CampaignBook.people');
  assert.match(people.find(p=>p.id==='keeper').role,/의원/);
  assert.match(people.find(p=>p.id==='keeper').story,/선교사.*조선 최초의 신자/);
  assert.match(people.find(p=>p.id==='missionary').role,/처음부터 함께/);
  assert.match(game.run('CampaignBook.nodes[0].brief'),/선교사/);
  assert.ok(game.run("!!window.ACTOR_SPRITES.missionary"));
  // Homeward reads the ending one sentence at a time.
  assert.equal(game.run('CampaignBook.ending.match(/[^.]+\\./g).length'),4);
});

test('기독교 색은 은은하다: 이름, 단추, 이야기에 교회 말을 앞세우지 않는다',()=>{
  const game=openGame(),LOUD=/십자가|말씀|믿음의|복음|세례|개신교|예배|성경|시편|찬송|아멘|기도(?!터)/;
  for(const book of ['Roster.heroes','Roster.skills','Roster.relics','Roster.jobs','CampaignBook.nodes','CampaignBook.people','CampaignBook.prologue','CampaignBook.ending','CampaignBook.bestiary','Battlefields.terrain'])
    assert.doesNotMatch(JSON.stringify(game.read(book)),LOUD,book);
  // The note on what is invented still says it plainly.
  assert.match(game.run('CampaignBook.fiction'),/개신교인/);
});

'use strict';
const SAVE_VERSION=2, AUTO_KEY='hanyakbang2_sinsa_auto_v2', MANUAL_KEY='hanyakbang2_sinsa_slot_v2';
const $=id=>document.getElementById(id);
const menus={atlas:'백귀본초 순행첩',learning:'약방 배움첩',catalogue:'처방 총람',heroes:'영웅 모집',fusion:'영웅 합성',farm:'약밭',store:'약장',brew:'전탕실',research:'연구',market:'약재 장터',agency:'맡기기 장부',auto:'자동화',settings:'게임 설정',saves:'저장 · 불러오기',relics:'유물 선택',codex:'본초도감',formation:'영웅 편성',result:'방어 기록',help:'플레이 안내',difficulty:'도전 난이도',climate:'고을 기상 장부',chronicle:'솔재현 읍지',books:'약방의 의서',soldier:'병사 능력치',operations:'약방 운영',orders:'야간 군령',journey:'솔재현 장정록',masonry:'성벽 쌓기',about:'게임 정보'};
const ops=['heroes','fusion','farm','store','brew','research','market','auto'];
var S;
let activePanel='', userPaused=false, nextAuto=1.5, lastTick=0, uiClock=0, saveClock=0, scenicClock=0, saveIssue=false, toastTimer, comboTimer, ready=false, lastSquad='', gameTime=0, heroStatusKey='', pendingSeed='', warnedEvent='';
const modes={manual:'수동',semi:'반자동',auto:'완전 자동'};
const difficultyNames={story:'입문',standard:'표준',hard:'악몽'};
const recovery={
 story:{heal:.20,revive:.30,extension:Infinity},
 standard:{heal:.10,revive:.18,extension:6},
 hard:{heal:.07,revive:.15,extension:4}
};
function setDifficulty(id){
 if(S.phase!=='prep'||S.day.stage!=='intel'||!Object.prototype.hasOwnProperty.call(difficultyNames,id))return;
 S.difficulty=id;S.meta.defaultDifficulty=id;refresh();saveGame();toast(difficultyNames[id]+' 난이도로 출전합니다.');
}
function difficultyPanel(){
 const desc={story:'<em>처음이거나 여유롭게 즐길 때</em>적이 적고 느리며, 약이 모자라도 진영이 조금만 무뎌집니다. 약밭 '+Weather.SUN.story+'초, 밤마다 영웅 체력 20% 회복.',
  standard:'<em>권장 · 밭일과 약방 살림을 함께 꾸릴 때</em>첫 이틀은 배우는 날입니다. 셋째 날부터는 거둔 만큼 싸웁니다. 약이 모자란 밤에는 온 진영이 느려지고, 중간보스는 술법을 하나, 보스는 둘, 열흘마다 오는 스테이지 보스는 셋을 쓰고 뒤로 갈수록 거세집니다. 약밭 '+Weather.SUN.standard+'초, 체력 10% 회복.',
  hard:'<em>표준이 손에 익은 뒤에</em>적이 많고 단단하며 걸음이 빠릅니다. 셋째 날부터 성문이 위태롭고, 열흘째부터는 어둠을 타고 잠행이 스며듭니다. 약밭 '+Weather.SUN.hard+'초, 체력 7% 회복.'};
 return '<p>새벽 정찰 단계에서 하루 난이도를 정합니다. 첫날에는 수확 시간 7초를 더 받습니다.</p><div class="difficultyList">'+Object.keys(difficultyNames).map(k=>'<button aria-pressed="'+(S.difficulty===k)+'" '+(S.phase==='prep'&&S.day.stage==='intel'?'':'disabled')+' onclick="setDifficulty(\''+k+'\')"><strong>'+difficultyNames[k]+'</strong><span>'+desc[k]+'</span></button>').join('')+'</div><p>'+grudgeRule()+'</p><p>'+mercyRule()+'</p>';
}
// Falling in a row makes the next gate sturdier (Battle.mercy); every defeat screen says how much.
function mercyRule(){return '하룻밤에 성문이 크게 상하면 그 뒤의 피해는 덜 들어갑니다. 입문과 표준에서는 무너질 때마다 다음 도전의 성문 피해가 7%씩, 다섯 번까지 줄고 제30일을 지켜 내면 처음으로 돌아갑니다.';}
// 앙심 (Battle.grudge): what the next night's ghosts carry because the gate stayed whole, and what holding it pays.
function grudgeRule(){const c=Battle.curve().grudge,p=Math.round(100*c.step);return '제'+c.from+'일 밤부터 성문이 생채기 하나 없이 버티면 주술귀의 앙심이 한 단씩, 최대 '+c.max+'단까지 쌓입니다. 한 단마다 우두머리를 뺀 주술귀의 체력이 '+p+'% 불어나지만, 그 밤을 막아 내면 '+Battle.tune.grudgePay+'냥을 더 얻습니다. 성문이 한 번이라도 맞으면 앙심은 흩어집니다.';}
function grudgeNews(){const n=Battle.grudge();return n?'앙심 '+n+'단 · 다음 밤 주술귀 체력 +'+Math.round(100*n*Battle.curve().grudge.step)+'% · 지켜 내면 +'+n*Battle.tune.grudgePay+'냥':S.lastNight?.calmed?'성문을 친 주술귀의 앙심이 흩어졌습니다.':'';}
function mercyNews(){const n=Math.round(Battle.mercy()*100);return n?'성문을 한층 단단히 쌓아 올립니다 · 다음 도전 성문 피해 −'+n+'%':'';}
function rng(){S.rngState=(((S.rngState>>>0)+0x6D2B79F5)>>>0);let t=S.rngState;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
function freshSeed(){const numbers=new Uint32Array(1);if(window.crypto?.getRandomValues)return window.crypto.getRandomValues(numbers)[0];return Date.now()>>>0;}
function randomizeSeed(){const input=$('seedEntry');if(input)input.value=String(freshSeed());}
function seedCode(str){const x=String(str==null||str===''?1821:str);if(/^\d{1,10}$/.test(x))return Number(x)>>>0;let n=2166136261;for(const c of x)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0}
function paused(){return userPaused||document.hidden||MobilePlay.utilityPaused()||($('chronicleWrap')?.hidden===false)||TitleScreen.open()||Ceremony.open()}
function toast(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2300)}
// A notice about the previous step must not linger over the next stage's controls.
function dismissToast(){clearTimeout(toastTimer);$('toast').classList.remove('show')}
function sfx(key,n,side,who){return Sound.play(key,n,side,who)}
function enableAudio(){Sound.unlock()}
function base(seed,meta={}){
 const wall=100+15*(meta.facilities?.wall||0);
 return {version:SAVE_VERSION,revision:16,difficulty:meta.defaultDifficulty||'standard',prepExtensionUsed:0,seed,rngState:seed,meta:{best:0,...meta},gold:90,wave:1,phase:'prep',prepLeft:8,launched:false,speed:1,wall,maxWall:wall,level:1,xp:0,kills:0,cleared:0,volleyBoost:0,chain:0,chainBest:0,tickets:0,mode:'manual',units:[],relics:{},inventory:{당귀:4,황기:2,홍화:3,감초:3,작약:2,진피:1,생강:2},seeded:true};
}
function validateSave(obj){
 if(!obj||obj.version!==SAVE_VERSION||!obj.meta||!obj.inventory||!Array.isArray(obj.units)||!Array.isArray(obj.puzzle)||obj.puzzle.length!==49||!Number.isFinite(obj.gold)||!Number.isFinite(obj.wall)||!Number.isInteger(obj.wave)||obj.wave<1||!['prep','combat','relic','loss','victory'].includes(obj.phase))return false;
 if(!obj.units.every(u=>u&&Roster.heroes[u.type]&&Number.isInteger(u.uid)&&Number.isInteger(u.slot)&&u.slot>=0&&u.slot<15&&[1,2,3].includes(u.star)))return false;
 if(obj.phase==='combat'&&(!obj.battle||!Array.isArray(obj.battle.enemies)||!Array.isArray(obj.battle.shots)))return false;
 return true;
}
function readSave(key){try{const str=localStorage.getItem(key);if(!str)return null;const obj=JSON.parse(str);return validateSave(obj)?obj:null}catch{return null}}
function saveGame(){if(!ready)return false;try{localStorage.setItem(AUTO_KEY,JSON.stringify(S));return true}catch{if(!saveIssue)toast('브라우저 저장 공간을 사용할 수 없습니다.');saveIssue=true;return false}}
// 실제 제품명과 같던 처방 이름 여덟을 2026-12-27에 바꿨다. 예전 저장에 남은 이름(값과 열쇠)을 새 이름으로 옮긴다.
const renamedFormulas={용각산:'길경행인산',감비산:'시호택사산',담청환:'오가피용안환',윤장환:'당귀속미환',이명래고약:'연교금은화고',됴고약:'황금대황고',정로환:'향부자황련환',익수영진고:'지황구기고'};
function renameFormulas(node){
 const fresh=name=>typeof name==='string'&&Object.hasOwn(renamedFormulas,name)?renamedFormulas[name]:name;
 if(!node||typeof node!=='object')return fresh(node);
 for(const key of Object.keys(node)){
  const value=renameFormulas(node[key]),name=Array.isArray(node)?key:fresh(key);
  if(name!==key)delete node[key];
  node[name]=value;
 }
 return node;
}
function initState(old=null,seed=18210321,meta={}){
 renameFormulas(old);
 ready=false;S=old||base(seed,meta);lastSquad='';heroStatusKey='';warnedEvent='';nextAuto=1.5;userPaused=old?.userPaused===true;pendingSeed='';clearTimeout(comboTimer);if(!old)S.battle=Battle.fresh();
 if(!Object.prototype.hasOwnProperty.call(difficultyNames,S.difficulty))S.difficulty='standard';
 const previousRevision=Number.isFinite(S.revision)?S.revision:0;
 const preserveOutbreak=!!old&&previousRevision<5;
 const legacyJourney=!!old&&previousRevision<7;
 const legacyDeck=!!old&&previousRevision<8;
 const legacyEighteen=!!old&&previousRevision===8;
 S.revision=16;MobilePlay.reset();
 if(old&&!S.day&&S.meta.readChronicle==null&&S.phase!=='prep')S.meta.readChronicle=true;
 $('chronicleWrap').hidden=true;Daybook.init(preserveOutbreak,legacyDeck,legacyEighteen);Jars.init();
 if(old&&previousRevision<12&&S.day.formula)S.day.legacyMaterials=true;
 Campaign.init(!!old);Economy.init();if(!old)Roster.init();Rx.init();Weather.initDay();Puzzle.init();Tactics.init();Tactics.enterWave(S.wave);Journey.init(legacyJourney);Plans.init();ready=true;
}
const BACKUP_KEY='hanyakbang2_sinsa_before_import_v2';
/* 저장 코드 복사. 붙여 넣은 코드를 받는 일은 save-room.js가 한다. */
function showSaveCode(){const box=$('saveCodeOut');if(!box)return;box.value=SaveCode.encode(S);box.hidden=false;try{box.focus();box.select()}catch{}
 const done=()=>toast('저장 코드를 복사했습니다. 메모장이나 메신저 나에게 보내기에 붙여 두세요.');
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(box.value).then(done,()=>toast('코드를 길게 눌러 전체 선택한 뒤 복사하세요.'));
 else{try{if(document.execCommand&&document.execCommand('copy')){done();return}}catch{}toast('코드를 길게 눌러 전체 선택한 뒤 복사하세요.')}}
function saveCodeBox(){return $('saveCodeIn')?.value||''}
function setText(id,value){const e=$(id),s=String(value);if(e.textContent!==s)e.textContent=s}
function setHTML(id,value){const e=$(id);if(e._lastHTML!==value){e._lastHTML=value;e.innerHTML=value}}
function harvest(id,n){if(!Number.isFinite(n)||n<=0)return 0;const bonus=Roster.mod('harvest')||0;S.harvestCarry=S.harvestCarry||{};const total=n*(1+bonus)+(S.harvestCarry[id]||0);S.harvestCarry[id]=total-Math.floor(total);const short=Jars.lack(id),stored=Economy.add(id,Math.floor(total));Jars.gather(Math.floor(total),short);return stored}
function puzzleRules(){return {specialRadius:Roster.mod('specialRadius'),bonusSpecialChance:Math.min(.8,Roster.mod('bonusSpecialChance'))}}
function fieldMessage(msg){if(HarvestStage.note(msg)||NightStage.busy())return;document.querySelectorAll('#fieldVfx .fieldFloat').forEach(o=>o.remove());if(nightSealNode){nightSealNode.remove();nightSealNode=null}const e=document.createElement('div');e.className='fieldFloat';e.textContent=msg;$('fieldVfx').append(e);setTimeout(()=>e.remove(),1300)}
// A defended night closes with a short seal over the field so the result registers before the next dawn's report.
let nightSealNode=null;
function nightSeal(night,flawless){
 if(nightSealNode)nightSealNode.remove();
 const e=document.createElement('div');e.className='nightSeal'+(night.damage?'':' clean');e.setAttribute('aria-hidden','true');
 e.innerHTML='<i>防</i><span><b>제'+night.number+'일 밤 방어 성공</b><small>퇴치 '+night.kills+' · 성벽 '+(night.damage?'−'+night.damage:'무피해')+' · +'+night.reward+'냥'+(flawless?' · 무피해 보너스':'')+'</small>'+(Pacing.teaser(night.number)?'<em>'+Pacing.teaser(night.number)+'</em>':'')+'</span>';
 nightSealNode=e;$('fieldVfx').append(e);setTimeout(()=>{e.remove();if(nightSealNode===e)nightSealNode=null},3400);
}
function onCombo(depth,count,automated=false){S.chain=depth;S.chainBest=Math.max(S.chainBest||0,depth);Rx.onCombo(depth);if(depth===3&&Joy.chainPay()){const bonus=(automated?1:3)+Roster.mod('comboGold');S.gold+=bonus;fieldMessage('삼연쇄 · 엽전 +'+bonus)}if(depth===5)fieldMessage('오연쇄 · 초벌 땔감 비축');if(depth===7){S.day.nightVolley=8;fieldMessage('칠연쇄 · 야간 전군 강화 예약')}if(depth===10){S.day.nightBarrage=Math.min(3,(S.day.nightBarrage||0)+1);fieldMessage('천지풍년 · 야간 포격 비축');$('fieldVfx').classList.remove('flash');void $('fieldVfx').offsetWidth;$('fieldVfx').classList.add('flash')}clearTimeout(comboTimer);comboTimer=setTimeout(()=>{if(S)S.chain=0},3500);hud()}
function resolveTactics(result){
 if(S.phase!=='combat')return;
 const gun=Math.min(3,result.gun||0),ward=Math.min(3,result.ward||0),brew=Math.min(3,result.brew||0);
 const effects=[];
 if(gun){Battle.support('gun',gun);effects.push('지원 포격');}
 if(ward){Battle.support('ward',ward);effects.push('빛의 방패');}
 if(brew||result.blank){
   const target=Rx.current(),cost=Rx.materialCost(target),amount=brew?brew*2:1;
   let supplied=0;const supplyNames=new Set();
   for(let i=0;i<amount;i++){
     const ingredient=Object.keys(cost).filter(id=>Economy.room(id)>0).sort((a,b)=>(S.inventory[a]||0)/cost[a]-(S.inventory[b]||0)/cost[b])[0];
     if(!ingredient)break;
     supplied+=Economy.add(ingredient,1);supplyNames.add(ingredient);
   }
   if(brew){const hadJob=S.rx.jobs.length>0;for(const j of S.rx.jobs)j.left=Math.max(0,j.left-3*brew);if(hadJob)effects.push('제작 '+(brew*3)+'초 단축');}
   effects.push(supplied?[...supplyNames].join('·')+' +'+supplied:'약장 가득 참');
 }
 fieldMessage(effects.join(' · '));sfx('relic');
}
function addXP(n){S.xp+=n;let threshold=12+S.level*8;while(S.xp>=threshold){const seats=Roster.cap();S.xp-=threshold;S.level++;threshold=12+S.level*8;if(!NightStage.busy())toast('약방 주인 '+S.level+'레벨 · 편성 성장');Pacing.levelUp(S.level,seats,Roster.cap())}}
function onKill(e){
 if(e.fence)return;
 Campaign.onKill(e);S.kills++;const b=S.battle;b.killsThisWave=(b.killsThisWave||0)+1;
 // A pack pays by the handful, so a crowded night does not mint coins.
 if(e.pack){b.packFell=(b.packFell||0)+1;e.coin=b.packFell%Battle.packPay()===0;if(e.coin){Purse.earn('kill',1);addXP(1);}return;}
 b.leadFell=(b.leadFell||0)+1;
 // A night of more watches brings more foes, not more coins: past the vanguard only so many of them pay as a night of three watches would.
 const vanguard=!e.tiny&&b.leadFell<=5,n=1/Battle.chiefs(),pays=Math.floor(b.leadFell*n)>Math.floor((b.leadFell-1)*n);
 const pay=e.boss?18:e.grade===1?3:e.elite?8:vanguard?2:pays?1:0;if(pay){Purse.earn('kill',pay);addXP(e.boss?10:e.grade===1?2:e.elite?5:pay);}
}
function hurtWall(n){if(S.phase!=='combat'||n<=0)return;if(typeof Masonry!=='undefined')n*=Masonry.guard();n=Battle.gateHarm(n);S.wall=Math.max(0,S.wall-n);S.battle.wallDamage=(S.battle.wallDamage||0)+n;S.battle.lastBreach=S.battle.elapsed;if(S.wall>0&&S.wall<S.maxWall*.3)Battle.rally();if(S.wall===0){Battle.daybreak();S.meta.falls=(S.meta.falls||0)+1;S.phase='loss';Annals.fall();Journey.endRun('loss');openPanel('result');Ceremony.loss();saveGame()}}
function startWave(){
 if(S.phase!=='prep'||S.day.stage!=='camp'||paused())return false;
 if(!S.units.some(u=>u.slot<9&&u.hp>0)){toast('살아 있는 영웅을 한 명 이상 배치하세요.');return false}
 S.launched=true;S.day.stage='night';S.phase='combat';S.rosterSelected=null;
 Battle.start();Dosing.nightfall();Agency.dusk();Tactics.enterWave(S.wave);S.volleyBoost=(S.day.nightVolley||0)+Plans.mod('volley');
 if(S.day.nightBarrage)Battle.barrage(S.day.nightBarrage);
 // The gate is shut and the doses are given; the brewing is shown first, then the curtain of night.
 // It stands before the page is redrawn, so the night's greeting waits for it.
 const brewing=Ceremony.brew();closePanel(true);refresh();saveGame();
 if(!brewing)nightCall();return true;
}
function nightCall(){sfx('wave');Ceremony.curtain('night');}
function brewSwitch(){S.meta.brewOff=!S.meta.brewOff;refresh();saveGame()}
function waveAction(){
 if(S.phase==='prep'){
   if(S.day.stage==='camp')startWave();
   else if(S.day.stage==='harvest')showHint();
   else if(Rx.untouched())Rx.entrust();
   else if(!MobilePlay.reveal($('dailyWorkspace')))$('dailyWorkspace').scrollIntoView?.({block:'center',behavior:'smooth'});
 }else if(S.phase==='relic')offerRelic();else if(['victory','loss'].includes(S.phase))openPanel('result');
}
function endWave(){
 if(S.phase!=='combat')return;Battle.daybreak();const w=S.wave;const comparison=Daybook.comparison();S.cleared=w;const reliefIncome=Campaign.onWin();const campaignEnded=!!S.day.campaign?.ending;S.meta.best=Math.max(w,S.meta.best||0);const flawless=w%5===0&&!(S.battle.wallDamage>0),hadGrudge=Battle.grudge()>0;const gold=5+Math.min(23,Math.floor(w/3))+(flawless?7:0)+Battle.settle(),calmed=hadGrudge&&!Battle.grudge();Purse.earn('night',gold);Dosing.dawn();Jars.dawn();addXP(5+Math.floor(w/3));Journey.finishNight();Roster.onWave();Economy.onWave();
 const early=w<=2&&S.difficulty==='standard', heal=early?.16:recovery[S.difficulty].heal, revive=early?.25:recovery[S.difficulty].revive;
 for(const u of S.units){const h=Roster.stats(u).hp;u.hp=Math.min(h,Math.max(h*revive,u.hp+h*heal))}
 if(Battle.tune.repair>0)S.wall=Math.min(S.maxWall,S.wall+Math.round(S.maxWall*Battle.tune.repair));
 S.lastNight={number:w,comparison,kills:S.battle.killsThisWave||0,damage:Math.ceil(S.battle.wallDamage||0),breaks:S.battle.interrupts||0,harvest:Daybook.total(),reward:gold+reliefIncome,shipment:S.day.campaign?.shipment||null,wall:Math.ceil(S.wall),calmed,deeds:CombatFX.deeds()};
 Annals.write(S.lastNight);
 sfx('clear');haptic('success');Pacing.afterNight(w);if(w%3===0){S.phase='relic';S.relicTimer=5;Roster.relicChoices()}else nextWave();
 // The dawn screen carries the whole report. Without a canvas the old seal and line do.
 if(!Ceremony.night(S.lastNight,flawless,campaignEnded)){nightSeal(S.lastNight,flawless);toast('제'+w+'일 밤 방어 · '+(gold+reliefIncome)+'냥 · 풍년패 1장'+(flawless?' · 무피해 보너스 7냥 포함':''));if(S.phase==='relic')offerRelic();}
 // The dawn screen's own button leads on to the ending; without that screen it opens at once.
 if(campaignEnded){S.meta.falls=0;S.meta.campaign.epiloguePending=true;if(!Ceremony.open())showCampaignEnding();}saveGame()
}
function showCampaignEnding(){
 if(!S.meta.campaign?.epiloguePending||S.phase!=='prep')return false;
 delete S.meta.campaign.epiloguePending;
 if(!Ceremony.home()){openPanel('atlas');CampaignAtlas.tab('lore');}
 return true;
}
function nextWave(){S.wave=S.cleared+1;S.phase='prep';S.prepLeft=8;S.prepExtensionUsed=0;S.battle=Battle.fresh();Plans.resize(Daybook.reset);Journey.init();Plans.dawn();Tactics.enterWave(S.wave);S.volleyBoost=0;closePanel(true);refresh();showCampaignEnding()}
// Every third dawn a chest is opened; where it cannot be drawn, the same three stand in the sheet.
function offerRelic(){if(!Ceremony.relic())openPanel('relics');}
function finishRelic(){if(S.phase!=='relic')return;if(S.cleared===30&&!S.endless){S.phase='victory';S.meta.falls=0;openPanel('result');Ceremony.victory()}else{nextWave();Ceremony.curtain('dawn');}saveGame()}
function enterEndless(){if(S.phase!=='victory')return;S.endless=true;nextWave();saveGame()}
function restoreSpecial(){if(S.meta.campaign?.epiloguePending&&S.phase==='prep'){showCampaignEnding();return}if(S.phase==='relic')offerRelic();if(['victory','loss'].includes(S.phase))openPanel('result');else if(S.phase==='prep'&&!S.meta.readChronicle)openChronicle(false)}
// A new muster in a recovered campaign receives war funds from the regions already restored.
// The stipend is granted once per restart and never depends on the lost run's purse.
function restartStipend(meta){const regions=meta?.campaign?.record?.length||0;return S.difficulty==='story'?0:Math.min(180,regions*18);}
// Townsfolk from the recovered regions rejoin the muster: the owner's level, and with it the
// number of soldiers that can stand in the formation, does not fall back to a first-day shop.
function veteranLevel(meta){const regions=meta?.campaign?.record?.length||0,t=Battle.tune;return S.difficulty==='story'?1:1+Math.min(t.veteranCap,Math.floor(regions*t.veteranLevels));}
function restart(){Journey.endRun('restart');RunBook.remember();const m=S.meta,seed=seedCode(pendingSeed===''?S.seed:pendingSeed);initState(null,seed,m);const fund=restartStipend(m);S.gold+=fund;S.level=veteranLevel(m);closePanel(true);refresh();saveGame();if(!S.meta.readChronicle)openChronicle(false);toast('영구 성장은 고스란히 품은 채 첫날 새벽으로 돌아왔습니다.'+(fund?' · 수복 고을 군자금 '+fund+'냥':'')+(S.level>1?' · 약방 주인 '+S.level+'레벨':'')+(Battle.mercy()?' · 성문 피해 −'+Math.round(Battle.mercy()*100)+'%':''))}
function planRestart(){pendingSeed=$('seedEntry')?.value.trim()||String(S.seed);const el=$('resetConfirm');if(el)el.hidden=false}
function toggleSpeed(){S.speed=S.speed===2?1:2;refresh();saveGame()}
function togglePause(){userPaused=!userPaused;S.userPaused=userPaused;lastTick=0;MobilePlay.hideTimers();refresh();saveGame()}
function quickBrew(){if(paused()||!Rx.canGive())return;Rx.quick()}
function assignBrew(){
 const name=Rx.current();if(!Rx.canGive())return;
 if(S.rx.assigned===name){S.rx.assigned=null;toast('자동 배정을 취소했습니다.');refresh();return}
 if(!(S.rx.stock[name]>0)&&!S.rx.jobs.some(j=>j.name===name)&&!Rx.start(name,false)){toast('자동 배정에 필요한 약재나 빈 탕기를 확인하세요.');return}
 S.rx.assigned=name;deliverAssigned();if(S.rx.assigned)toast(name+' 완성 후 적합한 영웅에게 '+Rx.verbs(name).use+'합니다.');refresh()
}
function deliverAssigned(){const n=S.rx.assigned;if(!Rx.canGive()||!n||!(S.rx.stock[n]>0))return;const u=Rx.autoTarget(n);if(u&&Rx.give(n,u)){S.rx.assigned=null}}
function showHint(){if(Puzzle.hint())toast('점선 테두리로 표시한 두 약재를 교환하세요.')}
function soundSwitch(key='sound'){Sound.flip(key);refresh();saveGame()}
function debugAuto(){Economy.act('autoDebug')}
function describeSettings(){return '<div class="settingsRow"><b>저장</b><button onclick="SaveRoom.open()">저장 · 불러오기</button></div><div class="settingsRow"><b>새로 시작</b><div class="actions"><button onclick="SaveRoom.fresh()">처음부터 하기</button><button onclick="toTitle()">첫 화면으로</button></div></div><div class="settingsRow"><b>전투 난이도</b><button onclick="openPanel(\'difficulty\')">'+difficultyNames[S.difficulty]+' · 변경</button></div><div class="settingsRow"><b>진행 상태</b><span>제'+S.wave+'일 · 주술귀 '+S.kills+'마리 퇴치 · 주인 Lv.'+S.level+' ('+S.xp+'/'+(12+S.level*8)+' 경험치)</span></div>'+Sound.settings()+'<div class="settingsRow"><b>전장 표시</b><button onclick="MobilePlay.setGraphics()">'+(S.meta.graphics==='economy'?'절전 · 30프레임'+(S.meta.graphicsAuto?' (기기에 맞춤)':''):'자동 · 최대 60프레임')+'</button></div>'+'<div class="settingsRow"><b>약 달이는 장면</b><button onclick="brewSwitch()">'+(S.meta.brewOff?'건너뜀':'보기')+'</button></div>'+FirstDay.settingsRow()+Unlocks.settingsRow()+((typeof navigator.vibrate==='function')?'<div class="settingsRow"><b>터치 진동</b><button onclick="hapticSwitch()">'+(S.meta.haptics?'진동 켜짐':'진동 꺼짐')+'</button></div>':'')+'<div class="actions"><button onclick="openChronicle()">솔재현 읍지</button><button onclick="openPanel(\'help\')">플레이 안내</button><button onclick="openPanel(\'relics\')">보유 유물</button><button onclick="openPanel(\'codex\')">본초도감</button><button onclick="openPanel(\'about\')">게임 정보 · 개인정보</button></div><details><summary>새 도전 · 시험 설정</summary><p>새 도전은 영웅 수련·시설·품종·연구·도감·최고 기록을 이어갑니다. 현재 편성, 약재, 엽전 및 유물은 첫째 날 상태로 돌아갑니다.</p><label>판 번호 <input id="seedEntry" maxlength="32" value="'+S.seed+'"></label> <button onclick="randomizeSeed()">새 번호 뽑기</button><p>같은 번호로 시작하면 날씨와 적이 똑같은 판이 나옵니다.</p><div class="actions"><button onclick="planRestart()">새 도전 준비</button>'+(About.isApp()?'':'<button onclick="debugAuto()">시험용 자동화 해금</button>')+'</div><div id="resetConfirm" hidden><button onclick="SaveRoom.keep();restart()">현재 판을 마치고 새 도전</button></div></details>'}
function guide(){return '<button class="study-inline" type="button" onclick="StudyUI.open()">약방 배움첩 열기</button><h3>처음이라면 이것만</h3><p>하루는 다섯 단계로 흘러갑니다. 화면 위의 정찰 · 날씨 · 수확 · 야영 · 방어 표시가 지금 단계를 알려 줍니다.</p><ol class="guideStart"><li><b>새벽 정찰.</b> 소문 한 곳에 묻고, 증상에 맞는 처방 하나를 골라 봉인합니다.</li><li><b>아침 날씨.</b> 윷을 던져 오늘 날씨를 정합니다. 백도가 가장 나쁘고 모가 가장 좋습니다.</li><li><b>낮 수확.</b> 이웃한 약재 두 칸을 맞바꿔 셋 이상 맞추고, 봉인한 처방에 드는 약재를 모읍니다. 넷 이상 맞추면 빛나는 약재가 생기고, 빛나는 약재끼리 맞바꾸면 힘이 합쳐집니다. 연쇄가 이어져도 빛나는 약재가 남습니다. 신명이 가득 차면 해가 잠시 멈춥니다. 거둘수록 등롱이 하나씩 켜지고, 다섯 개까지 켜진 만큼 해넘이 잔치가 커집니다.</li><li><b>해 질 녘 야영.</b> <b>알아서 채비하기</b>를 누르면 약재 마련, 고용, 합치기, 자리 잡기, 수리까지 한 번에 끝납니다. 일곱째 날부터는 남는 약재 팔기와 성벽 쌓기도 맡길 수 있습니다. 맡기면 수수료를 조금 내고, 직접 하면 내지 않습니다. 같은 병사 셋이 모이면 별 하나 높은 병사가 됩니다. 해 질 녘에는 <b>모병 판</b>을 돌립니다. 같은 병종 셋이 한 줄에 서면 별 둘 정예가 오고, 밭 빙고가 많을수록 더 여러 번 돌립니다.</li><li><b>밤 방어.</b> 영웅은 스스로 싸우고, <b>맡기기</b>를 켜 두면 등불과 북, 탕약도 알아서 씁니다. 낮에 넘치게 거둔 약재는 탕약 단지가 되어 전장에 던질 수 있고, 엽전으로 화포·빛의 방패·긴급 징집·성벽 수리를 불러 대처합니다. 약방 내구도가 0이 되기 전에 주술귀를 모두 막으면 하루가 끝납니다.</li></ol><p><b>목표.</b> 밤마다 약방을 지키며 솔재현의 네 전장을 차례로 돌파합니다. 그 뒤에는 화면 위 지도에서 다음 거점으로 떠나, 귀약 유통망을 거슬러 백두산의 백귀무당에게 닿습니다.</p><p>첫째 날에는 화면에 <b>첫날 길잡이</b>가 다음에 누를 곳을 알려 줍니다. 길잡이는 게임 설정에서 다시 켤 수 있습니다.</p><p><b>수확이 곧 전투력입니다.</b> 진영에 선 병사 수만큼 약첩이 차야 모두 제 힘을 냅니다. 모자라면 온 진영의 공격이 느려지고 성문이 더 깊이 상합니다. 약재상은 하룻밤에 병사 셋 가운데 한 명 몫만 대 주니, 나머지는 밭과 약장에서 채우세요. 밭 화면의 <b>밤 승산</b>이 거둘 때마다 올라갑니다.</p><h3>낱말 풀이</h3><dl class="guideWords"><dt>원방</dt><dd>오늘 밤 주술귀에 맞서기 위해 골라잡는 기본 처방입니다.</dd><dt>봉인</dt><dd>고른 처방을 그날의 약첩으로 굳히는 일입니다. 한 번 봉인하면 돌이킬 수 없습니다.</dd><dt>조응</dt><dd>봉인한 처방이 오늘 밤 주술귀에게 얼마나 잘 듣는지 가늠하는 게임 점수입니다. 실제 약효와는 무관합니다.</dd><dt>전탕</dt><dd>약재를 달여 약첩을 만드는 일입니다.</dd><dt>약첩</dt><dd>달여 낸 약 한 첩입니다. 영웅에게 먹이면 그날 밤 전투에서 효과를 냅니다.</dd><dt>탕약 단지</dt><dd>약첩 몫보다 넉넉히 거둔 약재로 빚은 단지입니다. 밤에 던지면 주변 주술귀가 다치고 걸음이 느려집니다. 남은 단지는 아침에 병사들이 나눠 마시며 기운을 조금 되찾습니다.</dd><dt>날씨 윷</dt><dd>아침에 던지는 윷가락 넷입니다. 백도·도·개·걸·윷·모 끗이 그날의 날씨를 정합니다.</dd><dt>전투력</dt><dd>병사가 때리는 힘과 버티는 힘을 한 수로 더한 값입니다. 옆의 줄다리기 막대는 오늘 밤 승산, 곧 성문을 크게 다치지 않고 버틸 확률입니다.</dd><dt>기세</dt><dd>주술귀를 끊기지 않고 일곱, 열일곱, 서른일곱 마리 쓰러뜨릴 때마다 한동안 공격이 30% 매서워집니다.</dd><dt>필살기</dt><dd>우두머리가 힘을 모아 쓰는 가장 센 기술입니다. 고리가 다 차기 전에 우두머리를 눌러 등불을 정해진 수만큼 비추면 끊깁니다. 붙들린 병사도 등불로 빨리 풀어 줄 수 있습니다.</dd><dt>벼랑 끝</dt><dd>성문이 셋에 하나도 남지 않으면 하룻밤에 한 번, 등불이 모두 켜지고 온 진영이 잠시 매서워집니다.</dd><dt>군령패</dt><dd>밤에 포격, 수호, 약탕 지원을 부르는 패입니다. 낮에 수확을 잘하면 더 받습니다.</dd><dt>장정</dt><dd>사흘 동안 맡는 의뢰입니다. 마치면 같은 계통의 유물이 후보에 오릅니다.</dd><dt>유물</dt><dd>사흘마다 셋 가운데 하나를 고르는 강화입니다. 새 도전을 시작하면 처음부터 다시 모읍니다.</dd></dl><h3>단계별 자세한 규칙</h3><details class="guideMore"><summary>새벽 정찰</summary><p>옆 고을과 성 밖에서 온 소문이 두루뭉술하면 먼저 한 곳에 다시 물으세요. 첫 문답은 무료입니다. 확인한 증상과 의서의 기록을 대조한 뒤 원방을 직접 골라 봉인하세요. 가진 의서에 따라 읽을 수 있는 단서와 예측 범위가 달라집니다. 서고와 보부상에서 의서를 얻을 수 있습니다. 전날 기상이 남아 있으면 보고의 신뢰도와 추가 정찰비가 달라집니다.</p></details><details class="guideMore"><summary>아침 날씨</summary><p>윷을 던지면 백도 가뭄, 도 폭설이나 홍수, 개 서리, 걸 맑음, 윷 단비, 모 풍년이 옵니다. 결과를 보고 하루 한 번 다시 던질 수 있습니다. 화면에 더 좋아질 확률과 더 나빠질 확률이 나오니 비교해 보고 정하세요. 다시 던진 결과는 되돌릴 수 없습니다.</p></details><details class="guideMore"><summary>낮 수확</summary><p>제한시간 안에 두 이웃 약재를 교환해 셋 이상 맞춥니다. 날씨마다 다른 지형과 두레를 이용하세요. 넷은 줄 수확, 다섯은 같은 종류 수확, T·십자는 주변 수확을 만듭니다. 수동 교환에 성공하고 다음 수를 5초 안에 이어 세 번 맞추면 마지막 교환 방향의 줄 수확 약재가 자랍니다. 약재가 떨어지는 동안에는 속수확 시계가 멈춥니다. 성공 교환 세 번마다 밤 군령패도 한 장씩, 하루 두 장까지 추가됩니다.</p></details><details class="guideMore"><summary>해 질 녘 야영</summary><p>수확한 약재로 전탕·재탕하고 복용 영웅을 고르세요. 장터에서 부족한 약재를 사거나 처방 몫을 남겨 팔 수 있습니다. 수량과 체결 견적을 확인하세요. 값이 맞지 않으면 경매에 위탁할 수 있습니다. 셋째 날 상인이 열리면 엽전으로 병종을 골라 고용합니다. 모집 후보에서 승급까지 남은 수와 출전 시너지를 확인하세요. 명단을 잠그면 다음 날에도 남은 자리를 보존합니다. 진형은 병사를 끌거나 출발 칸과 도착 칸을 눌러 바꿉니다. 직접 옮긴 날에는 그 자리를 그대로 두고, 대기석 아래 자동 단추를 누르면 다시 알아서 섭니다.</p></details><details class="guideMore"><summary>모병 판과 확률</summary>'+(typeof Muster!=='undefined'?Muster.rules():'')+'</details><details class="guideMore"><summary>밤 방어</summary><p>전장의 병사나 출전 명단을 누르면 일곱 능력치와 기력을 볼 수 있습니다. 기력을 모은 병사는 고유 기술을 발동합니다. 진군로를 보고 집중 사격을 지휘하거나 비축한 군령을 발령하세요. 심판 선봉은 5일째부터, 보스는 열흘마다 출현합니다. 사흘마다 유물 셋 중 하나를 고르고 30일을 방어하면 무한 모드가 열립니다.</p></details><details class="guideMore"><summary>사흘 장정과 유물</summary><p>첫날 새벽에 날짜 옆 장정록을 열어 의뢰의 경비와 보상을 비교합니다. 원방을 봉인하면 선택이 확정됩니다. 사흘 동안 의뢰를 마치면 해당 계통 유물이 한 장 이상 후보에 오릅니다. 같은 계통의 서로 다른 유물을 두 종, 네 종 모으면 전투와 약방에서 추가 효과가 생깁니다. 새 도전에서 유물과 의뢰는 처음부터 시작합니다.</p></details><p>기상 장부를 열면 수확·재배·전탕·교역·징집·정찰·전투에 함께 적용되는 시간과 보정값을 볼 수 있습니다. 자리를 비울 때는 일시정지를 사용하세요.</p><p>조총·천보총·화포는 역사적 시각 모티브입니다. 등불의 빛, 미래 행상, 배합의 전투 효과는 백귀본초의 창작 설정입니다.</p>'}
function resultPanel(){return '<div class="major"><h3>'+(S.phase==='victory'?'제30일 밤 약방 방어 성공':'약방 방어선 붕괴')+'</h3><p>밤 '+S.cleared+'번 방어 · 주술귀 '+S.kills+'마리 퇴치 · 최고 '+S.chainBest+'연쇄</p>'+RunBook.result()+StudyBridge.recap(S.phase==='victory'?S.lastNight?.comparison:Daybook.comparison())+(S.phase==='victory'?'<button onclick="enterEndless()">무한 방어 시작 ▸</button>':'<p>시설·연구·수련과 도감 기록은 다음 도전으로 이어집니다.'+(mercyNews()?'<br>'+mercyNews()+'.':'')+'</p><button onclick="RunBook.retry(false)">새 판으로 재도전</button> <button onclick="RunBook.retry(true)">같은 판 재도전</button>')+'</div>'}
function panelContent(k){if(k==='masonry')return Masonry.panel();if(k==='agency')return Agency.panel();if(k==='atlas')return CampaignAtlas.panel();if(k==='learning')return StudyUI.panel();if(k==='catalogue')return RxLibrary.panel();if(k==='journey')return RunBook.panel();if(k==='operations')return MobilePlay.panelMarkup();if(k==='orders')return '<div id="ordersDock"></div>';if(k==='books')return Rx.bookPanel('research');if(['heroes','fusion','formation','relics','soldier'].includes(k))return (k==='relics'&&S.phase==='relic'?Journey.brief():'')+Roster.panel(k)+(k==='relics'&&S.phase==='relic'&&S.mode==='auto'?'<p>완전 자동 운용 중 · <strong id="relicClock">'+Math.ceil(S.relicTimer??5)+'</strong>초 뒤 유물을 선택합니다.</p>':'');if(['brew','codex'].includes(k))return Rx.panel(k);if(['farm','store','research','market','auto'].includes(k))return Economy.panel(k);if(k==='climate')return DayClimate.panel();if(k==='difficulty')return difficultyPanel();if(k==='settings')return describeSettings();if(k==='saves')return SaveRoom.view();if(k==='help')return guide();if(k==='about')return About.panel();if(k==='result')return resultPanel();return ''}
function renderPanel(reset=false){if(!activePanel)return;if(!reset&&activePanel==='atlas'&&document.querySelector('.at-atlas'))return;if(!reset&&activePanel==='learning'&&document.querySelector('.stg-study'))return;if(!reset&&activePanel==='catalogue'&&document.querySelector('.rxc-library'))return;if(!reset&&document.activeElement?.dataset?.ingredientSearch!==undefined)return;if(!reset&&activePanel==='settings'&&document.activeElement?.id==='seedEntry')return;const el=$('sheetContent'),y=reset?0:el.scrollTop;const details=reset?[]:[...el.querySelectorAll('details')].map(d=>d.open);el.innerHTML=panelContent(activePanel);el.querySelectorAll('details').forEach((d,i)=>{if(details[i]!==undefined)d.open=details[i]});el.scrollTop=y;if(activePanel==='orders')Tactics.hud()}
function openPanel(k){if(k==='chronicle'){openChronicle();return}if(!menus[k]||!$('chronicleWrap').hidden)return;if(k==='operations')Unlocks.seen();const changed=k!==activePanel;MobilePlay.opening(k);if(changed&&k==='atlas')CampaignAtlas.reset();if(changed&&k==='saves')SaveRoom.reset();activePanel=k;$('sheetWrap').dataset.panel=k;$('sheetWrap').hidden=false;let label=menus[k];if(k==='relics'&&S.phase!=='relic')label='보유 유물';setText('sheetTitle',label);$('sheetIcon').innerHTML=MobilePlay.picture(k);renderPanel(changed);if(changed)MobilePlay.focusPanel();document.querySelectorAll('.navItem').forEach(b=>b.classList.toggle('chosen',b.dataset.menu===k));hud()}
function closePanel(force=false,skipHistory=false){activePanel='';$('sheetWrap').hidden=true;MobilePlay.closed(skipHistory);document.querySelectorAll('.navItem.chosen').forEach(b=>b.classList.remove('chosen'));if(ready)hud()}
function doseText(u){const d=u.rxBuff;return (d.batch?.score<40?'역류 · ':'')+d.name;}
function squad(){
 const list=S.units.filter(u=>u.slot<9).sort((a,b)=>a.slot-b.slot);
 const read=u=>{
   const stats=Roster.combatStats(u),hp=Math.ceil(u.hp),maxHP=Math.round(stats.hp);
   const energy=Math.floor(S.phase==='combat'?stats.energy:stats.energyStart);
   return {u,hp,maxHP,energy,cap:stats.energyMax,percent:Math.ceil(100*hp/maxHP),name:Roster.heroes[u.type].name};
 };
 const squadRows=list.map(read);
 const key=JSON.stringify([Roster.cap(),squadRows.map(({u,hp,maxHP,energy,cap})=>[u.uid,u.type,u.slot,u.star,hp,maxHP,energy,cap,u.rxBuff?.name,u.rxBuff?.batch?.score])]);
 if(key===lastSquad)return;
 lastSquad=key;
 const desktop=[],mobile=[];
 for(const {u,hp,maxHP,energy,cap,percent,name} of squadRows){
   const cast='기력 '+energy+'/'+cap,health='체력 '+hp+'/'+maxHP;
   const action='onclick="Roster.inspect('+u.uid+')"',title='title="'+name+' · '+health+' · '+cast+' · 병사 능력치 보기"';
   const buff=u.rxBuff?doseText(u):S.phase==='combat'?'미복용 · 약화':'★'.repeat(u.star);
   desktop.push('<button class="squadUnit" '+action+' '+title+'><span class="face">'+Roster.portrait(u.type,u.star)+'</span><span class="squadInfo"><b>'+name+'</b><small class="'+(u.rxBuff?'buff':'')+'">'+buff+'</small><span class="squadVital"><span>'+health+'</span><span>'+cast+'</span></span></span></button>');
   const hungry=S.phase==='combat'&&!u.rxBuff;
   mobile.push('<button '+action+' '+title+'>'+name+' <b>'+percent+'%</b>'+(u.rxBuff?' <em>'+buff+'</em>':hungry?' <em class="cl-hungry">미복용</em>':'')+'</button>');
 }
 setHTML('squadList',desktop.join(''));setHTML('mobileTeam',mobile.join(''));setText('squadCap',list.length+' / '+Roster.cap());
}
function hud(){
 if(!ready)return;Daybook.hud();Unlocks.hud();Pacing.hud();Dosing.hud();Purse.live();const z=Rx.hud(),a=S.phase,b=S.battle;if($('relicClock'))setText('relicClock',Math.max(0,Math.ceil(S.relicTimer||0)));
 setText('money',Math.floor(S.gold).toLocaleString('ko-KR'));setText('waveDigit',String(S.wave).padStart(2,'0'));setText('waveGoal',S.endless?'/ ∞':'/ 30');setText('speedBtn',S.speed+'×');$('speedBtn').title='현재 '+S.speed+'배속';
 setText('wallNum',Math.ceil(S.wall)+' / '+S.maxWall);$('wallBar').style.width=Math.max(0,S.wall/S.maxWall*100)+'%';setText('difficultyBtn',difficultyNames[S.difficulty]);
 const p=a==='prep'?Daybook.hours[S.day.stage]+' · '+Daybook.labels[S.day.stage]:a==='combat'?(S.wave%10===0?'보스 출현':'방어 중'):a==='relic'?'유물 선택':a==='loss'?'약방 함락':'방어 성공';
 const status=Battle.status();const signal=$('battleSignal');
 setText('signalTitle',status.label);setText('signalDetail',status.detail);
 setText('signalClock',Number.isFinite(status.seconds)?Math.max(0,Math.ceil(status.seconds))+'초':'');
 signal.hidden=a!=='combat'&&S.day.stage!=='camp';signal.dataset.level=status.alert?'urgent':status.kind;
 if(a==='combat'&&status.alert){
   const tag=S.wave+'|'+status.label;
   if(warnedEvent!==tag){if(status.label==='매복 출현')sfx('alarm');warnedEvent=tag}
 }else warnedEvent='';
 $('fieldArt').dataset.alarm=a==='combat'&&Number.isFinite(b.lastBreach)&&b.elapsed-b.lastBreach<.65?'hit':status.alert?'warn':'quiet';
 const phaseLabel=a==='combat'&&status.kind==='judgment'?'심판 군세':p;
 setHTML('phaseTag','<i></i>'+phaseLabel);$('phaseTag').classList.toggle('active',a==='combat');
 const daytimeAction={intel:Rx.untouched()?'처방 맡기고 밭으로 ▸':'첩보 읽기 ↓',weather:'날씨 살피기 ↓',harvest:Weather.preparing()?'수확 준비':'수확 힌트',camp:'야간 방어 시작 ▸'};
 const txt=a==='prep'?daytimeAction[S.day.stage]:a==='combat'?(b.spawned<b.total?'출현 '+b.spawned+' / '+b.total:'잔여 '+b.enemies.length+'마리'):a==='relic'?'유물 선택 ▸':'결과 보기 ▸';
 setText('waveBtn',txt);$('waveBtn').disabled=a==='combat'||Weather.preparing();$('waveBtn').classList.toggle('inCombat',a==='combat');
 const mkt=Economy.forecast(),herb=mkt.demand||'당귀',q=Economy.quote(herb),delta=q.price-(S.econ.prev[herb]??q.price);setText('marketWeather',mkt.weather);setText('marketQuote',herb+' '+q.price+'냥 · '+(delta>0?'▲ '+delta+'냥':delta<0?'▼ '+(-delta)+'냥':'보합'));setText('rxSymptom',z.trait);const artKey=['갈근탕','이중탕'].includes(z.name)?'COLD_ART':z.name==='황련해독탕'?'FIRE_ART':'SPIRIT_ART';const pic=$('rxPic');if(pic.dataset.art!==artKey){pic.dataset.art=artKey;pic.style.backgroundImage='url("'+window[artKey]+'")'}$('rxAssign').disabled=!Rx.canGive();setText('rxAssign',S.rx.assigned===z.name?'배정 취소':'자동 배정');setText('rxName',z.name);setText('rxGhost',z.ghost);setText('rxTrait',z.effect);$('rxGhost').title=z.trait;
 const visibleIngredients=z.ingredients.slice(0,5);
 setHTML('rxIngredients',visibleIngredients.map(it=>'<span class="'+(it.owned<it.need?'need':'')+'">'+it.name+' '+it.owned+'/'+it.need+'</span>').join('')+(z.ingredients.length>5?'<button class="rx-all-ingredients" type="button" onclick="openPanel(&quot;brew&quot;)">전체 '+z.ingredients.length+'종</button>':''));
 setText('rxAct',z.action);$('rxAct').disabled=!z.canAct||['loss','victory'].includes(a);$('rxProgress').style.width=z.progress*100+'%';
 setHTML('comboTag','<span>연쇄</span><b>×'+(S.chain||0)+'</b>');setText('modeFoot',modes[S.mode]+' 운용');setText('stageFoot',Economy.stage());setText('footerRecord',S.meta.best?'최고 기록 제'+S.meta.best+'일 밤':'최고 기록 없음');
 setHTML('pauseBtn',icon(userPaused?'play':'pause'));$('pauseBtn').setAttribute('aria-label',userPaused?'게임 재개':'일시정지');$('pauseVeil').hidden=!userPaused;NightStage.hud();HarvestStage.hud();DayStage.hud();squad();Tactics.hud();MobilePlay.hud();CampaignAtlas.hud();
 const mute=$('muteBtn');if(mute.dataset.off!==String(Sound.muted())){mute.dataset.off=String(Sound.muted());mute.innerHTML=icon(Sound.muted()?'mute':'speaker');mute.setAttribute('aria-label',Sound.muted()?'소리 켜기':'소리 끄기');mute.title=Sound.muted()?'소리 켜기':'소리 끄기'}
}
function refresh(){if(!ready)return;Daybook.board(true);hud();renderPanel(false);Puzzle.render()}
function tick(dt){
 if(paused()||!(dt>0))return;
 if(S.phase==='relic')DayClimate.tick(dt*S.speed);
 if(S.phase==='relic'&&S.mode==='auto'){S.relicTimer=(S.relicTimer??5)-dt*S.speed;if(S.relicTimer<=0){const offer=Roster.relicChoices();Roster.takeRelic(Roster.chooseAutoRelic(offer))}return}
 if(!['prep','combat'].includes(S.phase))return;
 const playableDt=Weather.stepCountdown(dt);
 if(!playableDt)return;
 const gdt=playableDt*S.speed;gameTime+=gdt;
 DayClimate.tick(gdt);Economy.step(gdt);Rx.step(gdt);deliverAssigned();Tactics.step(gdt);
 if(S.phase==='prep'){
   Daybook.auto(gdt);Puzzle.tick(gdt);Weather.tick(gdt);
   if(S.mode==='auto'&&S.day.stage==='harvest'&&!Weather.preparing()){
     nextAuto-=gdt;
     if(nextAuto<=0){nextAuto=1.9;Puzzle.auto(Rx.hud().ingredients.filter(i=>i.owned<i.need).map(i=>i.name));if(S.day.harvest?.moves>=6)Weather.rotateField();}
   }
 }else{
   S.volleyBoost=Math.max(0,(S.volleyBoost||0)-gdt);
   if(Battle.step(gdt)&&S.phase==='combat')endWave();
 }

}
function frame(ms){if(!lastTick)lastTick=ms;const dt=Math.max(0,Math.min(.10,(ms-lastTick)/1000));lastTick=ms;if(!document.hidden){
 tick(dt*CombatFX.pace(dt));if(!paused())scenicClock+=dt;if(!TitleScreen.open()&&!Ceremony.covers()&&!BossScene.covers()){MobilePlay.draw(ms);FieldBoard.draw(performance.now());HarvestStage.draw(ms);DayStage.draw(ms);}uiClock+=dt;saveClock+=dt;
 if(uiClock>=.24){uiClock=0;hud();if(activePanel==='brew')Rx.updatePanel();if(activePanel==='soldier'||activePanel==='formation')Roster.live();if(activePanel)Economy.live()}
 if(saveClock>5){saveClock=0;if(!paused())saveGame()}}
 requestAnimationFrame(frame)}
function showTitle(story=false){return TitleScreen.show({story,done:()=>{lastTick=0;refresh();restoreSpecial();SaveRoom.arrive();}})}
// Back to the first screen from inside the game; the story flag goes straight on to the prologue of a new game.
function toTitle(story=false){userPaused=S.userPaused=false;saveGame();closePanel(true);return showTitle(story)}
function boot(){
 MobilePlay.init();Pager.init();paintIcons();$('navButtons').innerHTML=ops.map(k=>'<button class="navItem" data-menu="'+k+'" onclick="openPanel(\''+k+'\')">'+icon(k)+'<span>'+menus[k]+'</span></button>').join('')+'<button class="navItem" data-menu="operations" onclick="MobilePlay.shelf(true);openPanel(\'operations\')">'+icon('research')+'<span>약방 서재</span></button>';
 $('rxPic').style.backgroundImage='url("'+window.SPIRIT_ART+'")';if(window.CREST_ART){document.querySelector('.brandSeal').innerHTML='<img alt="" src="'+window.CREST_ART+'">';document.querySelector('.brandSeal').classList.add('illustrated')}
 const saved=readSave(AUTO_KEY);initState(saved,saved?.seed??freshSeed());MobilePlay.freshSession();refresh();showTitle();
 $('battle').addEventListener('pointerup',e=>{if(paused()||DayStage.drop(e))return;
   if(activePanel&&MobilePlay.compact())return;if(S.phase==='combat'&&(Jars.drop($('battle'),e)||Battle.strike($('battle'),e)))return;const ix=Battle.pick($('battle'),e);if(ix<0)return;
   if(S.day.stage==='camp'&&S.phase==='prep')Roster.slot(ix);
   else if(S.phase==='combat'){const unit=S.units.find(u=>u.slot===ix);if(unit)Roster.inspect(unit.uid);}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&TitleScreen.open())TitleScreen.back();else if(e.key==='Escape'&&!Ceremony.open()){if(!$('chronicleWrap').hidden)closeChronicle();else if(activePanel)MobilePlay.returnPanel();else togglePause()}});
 Sound.init();
 document.addEventListener('visibilitychange',()=>{lastTick=0;MobilePlay.hideTimers();if(document.hidden)saveGame()});
 window.addEventListener('pagehide',()=>saveGame());window.addEventListener('pageshow',()=>{lastTick=0;MobilePlay.hideTimers()});
 saveGame();requestAnimationFrame(frame)
}
boot();

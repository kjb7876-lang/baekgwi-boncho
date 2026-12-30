/* 이름과 사초(史草).
   약방에 든 병사는 모두 이름과 고향이 있고, 밤마다 있었던 일은 장부에 한 줄로 남는다.
   이름은 판의 씨앗과 사람 번호에서 나와 저장하지 않으며, 전투의 난수(rng)는 건드리지 않는다.
   저장하는 것은 S.annals 하나: men(사람마다 겪은 일), kin(한 대열이 된 사람들), log(밤의 기록). 규칙은 이 값을 읽지 않는다. */
const Annals=(()=>{
  const SUR='김이박최정강조윤장임한오서신권황안송유홍전고문손배백남심곽차주우구민나진엄채원천공염마길표선설김이박최정강조윤장임김이박최김이박'.split('');
  const HIS='막동 돌쇠 억쇠 칠복 판돌 복만 만복 천석 덕쇠 삼돌 바우 봉수 점백 갑돌 을쇠 춘돌 귀동 금동 먹쇠 차돌 장손 무쇠 대복 순돌 수돌 개동 성만 북쇠 오복 용쇠 문쇠 필재 만석 천복 학봉 흥쇠 길쇠 용복 재돌 삼봉 달수 쇠돌 춘보 일봉'.split(' ');
  const HER='언년 삼월 점순 복순 끝순 옥분 곱단 분이 순덕 달래 봉선 오월 유월 연분 옥단 금례 은례 귀례 꽃님 솔이 단이'.split(' ');
  const SIR='정윤 치겸 응삼 경식 인묵 계현 학수 윤보 문겸 재헌 상목 기백 의겸 명순 시백'.split(' ');
  const HOME=['솔재현 아랫말','벽란도 나루','개성 남문 밖','의주 장터','강계 산골','삼수 화전','안성 장터','제물포 갯마을','강화 염전','평양 외성','황주 들녘','해주 포구','철원 들','한양 배오개','마포 나루','수원 성 밑','충주 목계','전주 남문','나주 들','진도 섬','동래 포구','안동 산골','덕원 포구','회령 변방','대동강 나루'];
  const PAST={
    gunner:['범에게 소를 잃고 총 쏘는 법을 배웠다.','화승 냄새가 배어 장가를 못 갔다고 우긴다.','역병이 돌던 해, 홀로 마을 길목을 지켰다.','글은 몰라도 화약 무게는 손으로 안다.','군적에 이름이 두 번 올라 두 사람 몫을 섰다.','한쪽 귀가 어두워 총소리를 겁내지 않는다.'],
    marksman:['꿩 한 마리에 화약을 두 번 쓴 적이 없다.','말수가 적다. 대신 먼저 본다.','눈이 어두운 노모에게 해가 진 때를 일러 주며 자랐다.','포수 열이 쫓던 범을 혼자 사흘 기다려 잡았다.','산에서 내려온 지 두 해, 아직도 신을 신고 잔다.','바람을 재느라 늘 풀잎 하나를 물고 있다.'],
    cannon:['종을 만들던 집 자식이라 쇠 우는 소리로 금 간 곳을 찾는다.','솜씨는 좋은데 눈썹이 없다. 까닭은 묻지 않는 편이 낫다.','솥을 때우며 고을을 돌다가 화포를 맡았다.','제 자식보다 포를 먼저 닦다가 아내에게 쫓겨났다.','낮에는 대장간에, 밤에는 성문에 있다.','관아 창고에서 녹슨 포를 지고 걸어왔다. 이레가 걸렸다.'],
    hunter:['덫에 걸린 어린 짐승은 놓아준다. 그래서 늘 가난하다.','눈 위의 발자국만 보고 사람의 나이를 맞힌다.','약초꾼을 겸하다 약방에 외상이 생겼다. 아직 갚는 중이다.','곰 가죽 한 장을 약값으로 내고 그대로 눌러앉았다.','산이 무너진 뒤로 마을에 내려와 산다.','개의 나이는 아는데 제 나이는 모른다.'],
    guard:['남의 앞에 서는 버릇이 있어 흉터가 모두 앞에 있다.','장터 씨름판에서 황소를 세 번 탔다.','방패는 문짝을 떼어 만들었다. 제집 문짝이다.','누이 셋을 업어 키워 어깨가 넓다.','나루에서 짐을 지던 사람. 무거운 것은 말없이 든다.','겁이 많다고 스스로 적어 달라 하였다. 물러난 적은 없다.'],
    swordsman:['무과에 세 번 떨어졌다. 두 번은 말에서 떨어졌다.','칼을 뽑기 전에 꼭 소매를 걷는다.','물려받은 환도를 하도 갈아 날이 절반만 남았다.','도적이던 시절을 숨기지 않는다. 그 곱절을 지키겠다 하였다.','춤을 배우다 칼을 잡았다. 늘 발이 먼저 나간다.','원수를 찾아다녔으나, 만났을 때는 이미 병으로 죽은 뒤였다.'],
    healer:['약탕기 앞에서 자란 탓에 졸면서도 불을 본다.','산파였던 어머니에게서 맥 짚는 법을 배웠다.','제 몫의 탕약을 늘 반쯤 남겨 둔다. 먹일 사람이 있다고 한다.','역병이 돈 마을에서 혼자 살아 나왔다. 그 뒤로 아무도 혼자 두지 않는다.','쓴 약을 먹이려고 옛이야기를 백 가지쯤 외웠다.','침통을 잃어버린 날이 한 번 있다. 날짜까지 기억한다.'],
    exorcist:['야경을 돌던 군관. 고을의 문소리를 모두 구별한다.','문밖에서 잠든 이의 이름을 한 번씩 부르고 지나간다.','창고를 열어 굶는 이들을 먹이고 파직당했다. 물으면 웃는다.','등잔 기름을 아끼느라 제 방에는 불을 켜지 않는다.','낡은 책 한 권을 품고 다닌다. 비를 맞으면 책부터 말린다.','글씨가 곱다. 떠난 이들의 호패를 대신 새겨 주었다.']
  };

  /* ── 사람 ── */
  const mix=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return (n^n>>>15)>>>0;};
  const salt=()=>mix((Number(S.seed)||0)^0x5f3759df);
  // Walking a list with a step that shares no factor with its length: nobody shares a name until everybody has one.
  const walk=(list,uid,key)=>{const n=list.length;let step=1+mix(salt()+key)%(n-1);const gcd=(a,b)=>b?gcd(b,a%b):a;while(gcd(step,n)>1)step++;return list[(mix(salt()^key*7919)+uid*step)%n];};
  function person(u){
    if(!u||u.uid==null)return null;
    const uid=Number(u.uid)||0,given=walk(u.type==='healer'?HER:u.type==='exorcist'?SIR:HIS,uid,3);
    let i=mix(salt()+uid*131)%SUR.length;while(SUR[i]===given[0]||BAD.has(SUR[i]+given))i=(i+1)%SUR.length;
    return {name:SUR[i]+given,given,home:walk(HOME,uid,5),past:walk(PAST[u.type]||PAST.gunner,uid,7)};
  }
  // Pairings that read as another word, or as somebody people know.
  const BAD=new Set(['김춘돌','박막동','지옥분','조문겸','전일봉','이재헌','안재헌','백일봉','조만석','신기백']);
  const name=u=>person(u)?.name||'';
  const given=u=>person(u)?.given||'';

  /* ── 말 ── */
  const batchim=w=>{const last=w[w.length-1]||'',c=last.charCodeAt(0)-0xac00;return c>=0&&c<11172?c%28:{0:1,1:8,3:1,6:1,7:8,8:8}[last]||0;};
  const JOSA={'이':['이','가'],'은':['은','는'],'을':['을','를'],'과':['과','와'],'아':['아','야'],'으로':['으로','로'],'이라':['이라','라']};
  // "{a:이}" is a name with the particle that fits it.
  const say=(text,v)=>text.replace(/\{(\w+)(?::([^}]+))?\}/g,(_,k,j)=>{const w=String(v[k]??'');if(!j)return w;const b=batchim(w);return w+(j==='으로'&&b===8?'로':JOSA[j][b?0:1]);});
  const ONES=['','하나','둘','셋','넷','다섯','여섯','일곱','여덟','아홉'],TENS=['','열','스물','서른','마흔','쉰','예순','일흔','여든','아흔'];
  const count=n=>n>0&&n<100?TENS[Math.floor(n/10)]+ONES[n%10]:String(n);

  /* ── 밤의 한 줄. a는 그 밤의 주인공, b는 곁에 있던 사람, foe는 우두머리, n은 퇴치한 수 ── */
  const LINES={
    first:['첫날 밤이다. 병사는 셋인데 밥그릇은 넷을 놓았다. 하나는 올지도 모를 사람의 몫이라 하였다.','첫날 밤이다. {a:이} 이름을 어떻게 쓰는지 묻기에 장부에 크게 적어 보여 주었다. 한참을 들여다보았다.','첫날 밤이다. {a:과} {b:이} 서로 통성명도 하기 전에 북이 울렸다. 인사는 새벽에 나누었다.'],
    boss:['{foe:이} 성문 앞까지 왔다. 마지막은 {a:이} 맡았다. 새벽까지 아무도 앉지 않았다.','{foe:을} {a:이} 쓰러뜨렸다. 무슨 생각을 했느냐 물으니, 아침밥 생각을 했다고 한다.','{foe:은} 날이 밝기 전에 무너졌다. 마지막 일격은 {a}의 것이었다. 본인은 {b}의 것이라 한다.','{foe:이} 쓰러지자 개 한 마리가 먼저 짖었다. {a:은} 그제야 손을 폈는데, 손바닥에 손톱자국이 남아 있었다.','{foe:이} 남긴 것은 재 한 줌이었다. {a:이} 그것을 쓸어 성 밖 냇물에 흘려보냈다.','{a:이} {foe:을} 막아 냈다. 이 이야기는 닷새 뒤 장터에서 두 배로 커져 돌아왔다.'],
    brink:['성문이 거의 넘어갔다. {a:은} 새벽까지 문짝에 등을 대고 서 있었다.','빗장이 부러졌다. {a:이} 제 창을 빗장 자리에 끼우고 맨손으로 버텼다.','성문에 금이 갔다. 날이 밝자 사람들이 말없이 돌을 날라 왔다. 부른 사람은 없었다.','거의 졌다. {b:이} 그렇게 적으면 안 된다고 하기에, 거의 졌으나 지지 않았다고 고쳐 적는다.'],
    fell2:['{a:과} {b:이} 쓰러졌다가 새벽에 일어났다. 먼저 일어난 쪽은 서로 자기라고 한다.','{a:과} {b:을} 나란히 눕혔다. {a:이} 깨어나 가장 먼저 {b} 쪽으로 고개를 돌렸다.','{a:과} {b}의 맥이 끊어질 듯하였다. 의원이 두 손목을 한 손씩 쥐고 밤을 새웠다.'],
    fell1:['{a:이} 쓰러졌다. 맥은 첫닭이 울 때 돌아왔다.','{a:이} 쓰러진 자리에 {b:이} 대신 섰다. 새벽에 {a:이} 깨어 자리를 돌려 달라고 하였다.','{a:이} 쓰러졌다. 약을 떠 넣으니 쓰다고 한다. 살았다.','{a:이} 정신을 놓았다가 새벽에 돌아왔다. 꿈에 고향 우물을 보았다고 한다.','쓰러진 {a:을} {b:이} 업고 왔다. 무겁더냐 물으니, 살아 있는 무게라 가벼웠다고 한다.','{a}의 저고리에 구멍이 셋 났다. {b:이} 밤새 기웠는데 솜씨는 형편없다.'],
    hungry:['약이 모자랐다. {a:이} 제 사발을 {b}에게 밀어 놓고, 저는 이미 마셨다고 하였다. 거짓말이다.','빈속으로 밤을 맞았다. {a:이} 끓인 물을 돌리며 약이라 여기고 마시라 하였다. 몇은 정말로 나았다고 한다.','약재가 떨어졌다. {a:이} 말린 귤껍질을 주머니에서 꺼냈다. 아이에게 주려던 것이라 한다.'],
    clean:['성문에 흠 하나 나지 않았다. {a:은} 싱겁다고 하였다. 손은 떨고 있었다.','아무도 다치지 않았다. 이런 밤은 길게 적을 것이 없어 좋다.','성문이 온전하다. {a:과} {b:이} 문고리를 닦는 내기를 하였다. 둘 다 이겼다고 한다.','주술귀 {n:을} 물리치고도 물 한 동이 쏟지 않았다.','조용히 이겼다. {a:이} 자는 사람들이 깰까 봐 칼도 천천히 꽂았다.'],
    hurt:['성벽이 상했다. 날이 밝자 {a:이} 먼저 돌을 날랐다.','성문의 못이 스무 개쯤 빠졌다. {a:이} 하나씩 주워 펴 두었다. 다시 쓸 것이라 한다.','문짝에 할퀸 자국이 남았다. {b:이} 그 옆에 날짜를 새겼다.','성벽 한쪽이 무너졌다. 아이들이 그 돌로 공기놀이를 하기에 그냥 두었다.'],
    crowd:['주술귀 {n:을} 헤아리다가 그만두었다. {a:은} 끝까지 세었다고 우긴다.','{n:이} 몰려왔다. {a:이} 한 사람 몫만 하겠다더니 세 사람 몫을 하였다.','밤새 {n:을} 물리쳤다. 아침에 {a}의 목이 쉬어 밥 달라는 말도 못 하였다.'],
    joined:['{x:이} {a}의 대열에 들었다. 셋이 한 사람처럼 숨을 쉰다.','{x:과} 함께 서면서 {a}의 걸음이 달라졌다. 앞만 보던 사람이 이제 옆을 본다.','{a:이} {x}에게 제 자리 옆을 내주었다. 말은 없었고 고개만 끄덕였다.'],
    fresh:['{x:이} 새로 왔다. 짐은 보따리 하나인데 반은 남에게 줄 것이었다.','{x:이} 문을 두드렸다. 어디서 왔느냐 물으니 {home:이라} 한다. 걸어서 왔다고 한다.','{x:을} 장부에 올렸다. 까닭을 물으니 갈 곳이 없어서가 아니라 올 곳이 있어서라 한다.'],
    snow:['눈이 왔다. {a:이} 쓸어 놓은 길을 새벽에 온 고을이 밟고 다녔다.','눈 위에 발자국이 어지러웠다. 사람 것만 골라 따라가니 모두 성문 안으로 돌아와 있었다.','폭설이다. {b:이} 언 손을 녹이려다 화로에 소매를 태웠다. 다들 웃었다. 오랜만이었다.'],
    flood:['물이 불었다. {a:이} 문지방에 금을 그어 두고 밤새 들여다보았다. 금은 넘지 않았다.','비가 그치지 않았다. 화승이 젖어 {a:이} 품에 넣고 말렸다. 등이 젖는 것은 상관없다고 하였다.','큰물이 졌다. 떠내려온 닭 한 마리를 {b:이} 건졌다. 이름을 붙였으니 잡아먹지는 못한다.'],
    rain:['비가 왔다. {a:과} {b:이} 삿갓 하나를 두고 서로 쓰라고 다투었다. 둘 다 젖었다.','빗소리에 북소리가 묻혔다. {a:이} 손을 흔들어 신호를 대신하였다.'],
    drought:['우물이 바닥을 보였다. {a:이} 마지막 한 바가지를 약탕기에 부었다. 아무도 말리지 않았다.','가물었다. 먼지가 일어 주술귀보다 {b}의 재채기 소리가 먼저 들렸다.'],
    frost:['서리가 내렸다. {a:이} 약초밭에 짚을 덮고 나서야 투구를 썼다.','된서리다. 쇠붙이에 손이 붙어 {b:이} 입김으로 {a}의 손을 떼어 주었다.'],
    bumper:['풍년이다. {a:이} 밥을 세 그릇 먹고 성벽에 올랐다. 내려올 때 두 그릇을 더 먹었다.','곡식이 익는 냄새가 성문까지 왔다. {b:이} 이 냄새를 지키는 것이라 하였다.'],
    any:['{a:이} 노래를 흥얼거렸다. 가사를 물으니 어머니가 끝을 안 가르쳐 주었다고 한다.','새벽에 {a:이} 신을 거꾸로 신고 나왔다. 그래도 가장 먼저 나왔다.','{b:이} 편지를 써 달라고 하였다. 잘 있다고만 적으라 한다. 두 번 고쳐 적었다.','{a:은} 물리친 수를 세지 않는다. 옆 사람이 몇인지만 센다.','등잔 기름이 떨어졌는데 아무도 말하지 않았다. 다들 어둠에 익은 줄 알았다고 한다.','{a:과} {b:이} 바둑을 두다 말고 나갔다. 돌아와 이어 두었는데 돌 하나가 늘어 있었다.','{b:이} 고향에서는 이맘때 감을 깎는다고 하였다. 다음 날 처마 밑에 감 열 개가 걸렸다.','선교사가 {a}에게 제 나라 말로 고맙다고 하였다. {a:은} 욕인 줄 알고 똑같이 돌려주었다.','{a:이} 잠꼬대로 번호를 불렀다. 자던 사람들이 차례로 대답하였다. 빠진 번호는 없었다.','목사가 성문 앞에서 이름을 하나씩 불렀다. 모두 대답하였다.','{b:이} 오늘이 생일이라고 새벽에야 말했다. 의원이 단맛 나는 감초를 한 쪽 주었다.','아이 하나가 {a}에게 돌멩이를 주고 갔다. 힘센 돌이라 한다. {a:은} 그것을 허리춤에 넣었다.','{a:이} 활줄에 콩을 꿰어 말리다 들켰다. 약재라고 우겼다.','약방 주인이 먼저 잠들었다. {b:이} 이불을 덮고 이 줄을 대신 적는다.','{a:과} {b:이} 다투었다. 까닭은 둘 다 잊었다. 성벽은 함께 고쳤다.','{a:이} 이 싸움이 끝나면 무엇을 하겠느냐는 물음에, 늦잠이라고 답하였다.','밤새 바람이 불었는데 등불이 꺼지지 않았다. {b:이} 옷자락으로 가리고 있었다.','{a}의 그림자가 유난히 컸다. 등 뒤에 선 사람이 많아서 그렇다고 한다.','물 길으러 간 {b:이} 늦었다. 우물가에 핀 꽃을 보았다고 한다. 아무도 나무라지 않았다.','{a:이} 떠난 사람들의 이름을 모두 외운다는 것을 오늘 알았다.','{a:이} 투구에 물을 받아 고양이에게 주었다. 고양이는 마시지 않았다.','{b:이} 성벽에 키를 재는 금을 그었다. 다들 어른인데도 한 번씩 서 보았다.','{a:과} {b:이} 처음으로 서로를 이름으로 불렀다.','새벽밥에 돌이 씹혔다. {a:은} 이가 아니라 돌이 깨졌다고 자랑하였다.','{b:이} 별을 보고 내일 날씨를 맞히겠다고 하였다. 틀렸다. 세 번째다.','{a:이} 제 호패를 닦았다. 글자는 못 읽지만 어디가 제 이름인지는 안다.','고을 아이들이 병사 놀이를 하는데 모두 {a:을} 맡겠다고 싸웠다.','{b}의 짚신이 또 해졌다. 문 앞에 새 짚신이 놓였는데 아무도 제가 했다고 하지 않는다.','{a:이} 달을 오래 보았다. 고향에서도 저것이 보이겠느냐고 물었다. 보인다고 하였다.','북채가 부러졌다. {b:이} 제 숟가락을 내놓았다. 소리는 나쁘지 않았다.','{a:이} 적어 달라는 것이 있다고 하였다. 한참 뒤에, 나중에 말하겠다고 하였다.','오늘은 {a:이} 먼저 웃었다. 처음 본다.']
  };

  /* ── 장부 ── */
  const book=()=>S.annals||={men:{},kin:{},log:[]};
  const man=u=>book().men[u.uid]||={d:S.wave,n:0,k:0,f:0,b:0};
  const mate=uid=>book().kin[uid]||[];
  // 합성: the two who step in keep their names behind the one who stands in front.
  function join(keep,fuel){
    const b=book(),list=mate(keep.uid).slice(),came=[];
    for(const u of fuel){const w=name(u);came.push(w);list.push(w,...mate(u.uid));const m=b.men[u.uid];if(m)man(keep).k+=m.k;delete b.men[u.uid];delete b.kin[u.uid];}
    b.kin[keep.uid]=list.slice(0,8);b.news={t:'joined',a:keep.uid,x:came[0]};
    return came;
  }
  const HUNGRY=2;
  function write(n){
    const b=book(),day=n.number,line=S.units.filter(u=>u.slot>=0&&u.slot<9);if(!line.length||b.log.some(e=>e[0]===day))return '';
    const tolls=CombatFX.tolls(),downs=CombatFX.downs(),sums=CombatFX.credits(),sum=u=>sums.find(c=>c.uid===u.uid)?.sum||0,chief=CombatFX.felled();
    for(const u of line){const m=man(u);m.n++;m.k+=tolls.get(u.uid)||0;if(downs.has(u.uid))m.f++;if(chief&&chief.by===u.uid)m.b++;}
    for(const id of Object.keys(b.men))if(!S.units.some(u=>String(u.uid)===id))delete b.men[id];
    for(const id of Object.keys(b.kin))if(!S.units.some(u=>String(u.uid)===id))delete b.kin[id];
    const best=line.slice().sort((p,q)=>sum(q)-sum(p)||p.slot-q.slot),laid=line.filter(u=>downs.has(u.uid)),roll=mix(salt()+day*977);
    const other=(...no)=>{const rest=line.filter(u=>!no.includes(u));return rest.length?rest[roll%rest.length]:null;};
    const who=roll%3?best[0]:line[(roll>>>4)%line.length],share=S.wall/Math.max(1,S.maxWall),hungry=S.battle?.doses?.hungry||0,recent=b.news;delete b.news;
    const fresh=b.log.length?line.find(u=>man(u).d===day&&!u.contractEnd):null,sky=DayClimate.current()?.id,pastor=!!S.battle?.pastor;
    // What the night will be remembered for, the gravest first; an uneventful night gets a small thing somebody did.
    const heads=[day===1&&['first',best[0]],chief&&['boss',line.find(u=>u.uid===chief.by)||best[0]],share<.35&&n.damage>0&&['brink',best[0]],laid.length>1&&['fell2',laid[0],laid[1]],laid.length&&['fell1',laid[0]],
      hungry>=HUNGRY&&['hungry',who],recent&&roll%2&&line.some(u=>u.uid===recent.a)&&['joined',line.find(u=>u.uid===recent.a)],fresh&&roll%3===0&&['fresh',who],n.kills>=70&&roll%4===0&&['crowd',best[0]],
      LINES[sky]&&roll%5<2&&[sky,who],n.damage?roll%2&&['hurt',who]:roll%3===0&&['clean',who],['any',who]].filter(Boolean);
    // Nothing is written twice while there is something left unsaid; a very long defence may repeat what is a fortnight old.
    for(const seen of [b.log,b.log.slice(-15)]){const used=new Set(seen.map(e=>e[1]));for(const [key,a,second] of heads){
      const list=LINES[key],from=roll%list.length;
      for(let i=0;i<list.length;i++){
        const at=(from+i)%list.length,id=key+at,text=list[at],mate2=second||other(a);
        if(used.has(id)||/\{b/.test(text)&&!mate2||/목사/.test(text)&&!pastor)continue;
        const said=say(text,{a:name(a),b:name(mate2),foe:chief?.name||'',n:count(n.kills||0),x:key==='joined'?recent.x:name(fresh),home:person(fresh)?.home||''});
        b.log.push([day,id,said]);if(b.log.length>77)b.log.shift();return said;
      }
    }}
    return '';
  }
  const line=day=>book().log.find(e=>e[0]===day)?.[2]||'';

  /* ── 보이기 ── */
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function record(u){
    const m=book().men[u.uid];if(!m||!m.n)return '아직 밤을 겪지 않았다';
    return ['지킨 밤 '+m.n,'퇴치 '+m.k,m.b?'우두머리 '+m.b:'',m.f?'쓰러졌다 일어남 '+m.f:''].filter(Boolean).join(' · ');
  }
  // Put on top of a soldier's own page.
  function card(u){
    const p=person(u);if(!p)return '';const kin=mate(u.uid);
    return '<div class="anCard"><p><b>'+p.home+' 사람.</b> '+p.past+'</p><small>'+record(u)+'</small>'+(kin.length?'<small class="kin">한 대열 '+kin.map(esc).join(', ')+'</small>':'')+'</div>';
  }
  function ledger(){
    const log=book().log.slice().reverse(),team=S.units.slice().sort((a,b)=>a.slot-b.slot);
    return '<section class="anBook"><header><b>사초</b><span>밤마다 한 줄씩</span></header>'+
      (log.length?'<ol>'+log.slice(0,3).map(row).join('')+'</ol>'+(log.length>3?'<details><summary>지난 밤들 '+(log.length-3)+'줄</summary><ol>'+log.slice(3).map(row).join('')+'</ol></details>':''):'<p class="anNone">첫 밤이 지나면 여기에 한 줄이 적힙니다.</p>')+
      '<details class="anRoll"><summary>약방에 든 사람들 '+team.length+'명</summary><ul>'+team.map(u=>{const p=person(u),kin=mate(u.uid);return '<li><button type="button" onclick="Roster.inspect('+u.uid+')"><b>'+p.name+'</b><i>'+Roster.heroes[u.type].name+' '+'★'.repeat(u.star||1)+'</i><span>'+p.home+' · '+record(u)+'</span>'+(kin.length?'<span>한 대열 '+kin.map(esc).join(', ')+'</span>':'')+'</button></li>';}).join('')+'</ul></details>'+past()+'</section>';
  }
  const row=e=>'<li><i>'+Daybook.dayName(e[0])+'</i><p>'+esc(e[2])+'</p></li>';
  // Those who stood at the gate the night it fell. The next company finds their names in the same book.
  function fall(){
    const team=S.units.filter(u=>u.slot>=0&&u.slot<9);if(!team.length)return;
    S.meta.stood={day:S.wave,names:team.map(name),said:say('끝내 성문이 무너졌다. {a:이} 이 장부를 품고 나왔다. 그래서 이름들이 남았다.',{a:name(team[mix(salt()+S.wave)%team.length])})};
  }
  function past(){
    const s=S.meta.stood;if(!s?.names?.length)return '';
    return '<p class="anPast"><small>지난 약방의 마지막 밤, '+Daybook.dayName(s.day)+'</small>'+(s.said?esc(s.said)+'<br>':'')+s.names.map(esc).join(' · ')+'</p>';
  }
  return {person,name,given,count,say,join,write,line,card,record,ledger,fall,past,mate,lines:LINES,people:{HIS,HER,SIR,SUR,HOME,PAST}};
})();

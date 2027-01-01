# 백귀본초 — 신사괴질
《한약BANG!》의 세로형 약방 경영·디펜스 게임. 1821년을 무대로 한 대체역사에서 솔재현의 한약사와 고려 향약 수기를 지닌 목사가 귀약 유통망을 추적한다.

## 플레이
`dist/` 폴더의 `index.html`을 브라우저에서 열면 인터넷 없이 실행된다(원화는 옆의 `assets/` 폴더에서 읽는다). 게시 주소로 한 번 열어 두면 휴대폰에서도 연결 없이 다시 열 수 있고, 파일 하나로 들고 다니려면 게시 주소 뒤에 `offline.html`을 붙여 내려받는다. 처음에는 화면 위 **지도**에서 솔재현 목표를 읽는다. 약방 앞길·약초밭 둑·버려진 장터·관아 담장의 네 밤을 지키고, 지도에서 격리 표본을 감별·정화하면 나루로 출발할 수 있다. 거점 이동은 새벽 정찰 전, 구휼 납품과 정화는 새벽이나 야영 중에 한다. 다음 지역은 청과 일본에서 갈라지며, 류큐와 베트남까지 네 항로를 복구해야 백두산에 진입한다.

휴대폰 세로 화면이 기준이다. 컴퓨터와 태블릿에서는 창 가운데에 폰 비율의 액자가 열리고, 그 안에서 폰과 똑같은 화면을 마우스로 누르고 끌어 플레이한다.

11개 지역에 네 전장씩 총 **44개 전장**이 연결된다. 각 전장은 독립 원화, 지형 효과, 증원 유형과 진입 계획을 갖는다. 지도에서 미개척 전장도 미리 볼 수 있지만, 실제 방어전은 순서대로 열린다. 백두산은 세 전장을 지나 결전을 준비하고 마지막 무당터에서 백귀무당을 쓰러뜨려야 완주한다.

## 배포
`main`에 푸시하면 `.github/workflows/pages.yml`이 `dist/`를 GitHub Pages에 게시한다. 저장소 Settings → Pages의 Source를 **GitHub Actions**로 한 번 설정해야 한다. 게시 주소는 `https://kjb7876-lang.github.io/baekgwi-boncho/`이며 누구나 열 수 있다. 게시할 때 원화까지 한 파일에 담은 `offline.html`도 함께 만들어 올린다.

## 개발 환경
Python 3.9 이상과 Node.js 20 이상에서 추가 패키지 설치 없이 개발할 수 있다.

```sh
python3 scripts/build.py
python3 scripts/build.py --check
node --test tests/*.test.cjs
```

Windows에서는 `python3` 대신 `py -3`를 쓸 수 있다. PowerShell에서 와일드카드 확장이 안 되면 `node --test`로 실행한다. 휴대폰과 같은 네트워크에서 로컬 테스트를 할 때는 `python3 -m http.server 8000 --directory dist`로 실행한다.

| 고칠 부분 | 파일 |
| --- | --- |
| 지역, 선행 거점, 인물, 실록 출처와 창작 읍지 | `src/campaign/chapters.js` |
| 임무, 지역 수입, 구휼 비용과 표본 정화, 저장 이전 | `src/campaign/campaign.js` |
| 지역별 군세와 백귀무당의 계약 단계, 수복 전장 기반 위협도 | `src/campaign/enemies.js`와 `src/battle.js` |
| 44개 전장의 지형·진입·돌파 기록 | `src/campaign/battlefields.js` |
| 순행 지도, 지역 풍경 | `src/campaign/atlas.js`, `atlas.css`, `scenery.js` |
| 순행 지도의 해안선·산줄기·물길·지명 그림 | `scripts/build_atlas_maps.py`가 `src/campaign/atlas-maps.js`를 만든다. 이름표 자리는 `atlas.js`의 `sheets` |
| 날짜, 전투 종료, 저장 수명 주기 | `src/daybook.js`와 `src/main.js` |
| 저장 칸, 불러오기, 처음부터 하기, 세이브 파일, 저장 코드 창 | `src/save-room.js` (안드로이드판의 파일 쓰기는 `SaveFilePlugin.java`) |
| 첫날 길잡이 문구와 표시 조건 | `src/first-day.js` |
| 메뉴가 열리는 날, 초반 선물·새 기능 카드·내일 열림 예고 | `src/unlock.js`, `src/pacing.js` |
| 보스·지역 우두머리의 등장 대사와 퇴장 기록 | `src/campaign/boss-lines.js` |
| 플레이 안내(처음이라면·낱말 풀이) | `src/main.js`의 `guide()` |
| 컴퓨터·태블릿에서 폰과 같은 화면을 여는 액자(크기, 배율, 켜지는 조건) | `src/desktop-frame.js`. 액자 안은 `?phone` 주소로 연 같은 게임이라 화면 코드가 따로 없다 |
| 폰 세로 화면의 쪽 넘김(밀기·쪽 단추)과 밭 수확 전체 화면 | `src/pager.js`, `src/pager.css`, `src/mobile.js`의 `fitBoard()` |
| 피격·사망·보스 등장 연출, 화면 흔들림 | `src/combat-fx.js` (저장·난수와 무관한 표시 전용) |
| 거둔 만큼 싸우는 규칙(약기 부족), 밤의 경 수, 날마다 느는 맷집, 필살기, 벼랑 끝 | `src/core-loops.js`의 `DRAG`, `src/battle.js`의 `watches()`, `tune.swell`, `kit.art()`, `rally()` ([왜 이 값인가](docs/three-joys-2026-12-31.md)) |
| 네 등급(졸개, 중간보스, 보스, 스테이지 보스)과 술법: 이름, 하는 일, 예고, 끊는 수 | `src/arts.js`의 `SKIN`, `LORDS`, `LAND`, `rule`. 누가 언제 오는지는 `src/battle.js`의 `ranks()`와 `tune.mids`, 그림은 `src/arts-scene.js`(표시 전용, 화면이 선 뒤에 받는다). 설명은 `docs/four-ranks-2026-12-31.md`, 지금의 술법 표는 `docs/own-arts-2027-01-01.md` |
| 보스 스킬의 몸동작: 조각, 관절, 자세 | `art-source/puppets/`, `src/data/boss-acts.json`, `src/data/foe-acts.json`, `src/boss-acts.js`. 고치는 법은 [동작 그림 문서](docs/boss-motion-2026-12-31.md) |
| 우두머리전: 세 고비, 큰 공격과 끊는 법, 빈틈, 길이 | 규칙과 수치는 `src/duel.js`의 `rule`, 맷집은 `src/battle.js`의 `tune.bossHp`, 연출은 `src/duel-scene.js`(표시 전용). 수치를 바꾸면 `scripts/boss_lab.cjs`로 다시 잰다 ([왜 이 값인가](docs/boss-fight-2026-12-31.md)) |
| 술법이 성문을 깎는 몫과 상한, 글자 없는 밤 화면의 그림말 | 몫은 `src/arts.js`와 `src/duel.js`의 `bite`, `top`. 그림말은 `src/arts-scene.js`의 `GLYPH`, 한 줄 안내는 `src/night-stage.js`. 술법 하나의 무게는 `scripts/art_weight.cjs`로 잰다 ([왜 이 값인가](docs/night-clarity-2027-01-01.md)). 사람 시험은 [안내지](docs/playtest-sheet.md)로 한다 |
| 낮에 거둔 것을 밤의 힘으로 바꾸는 방책, 일곱 밤째의 명장 확정 | `src/plans.js`의 `LINK`, `src/muster.js`의 `SURE` ([왜 이 값인가](docs/day-night-links-2027-01-01.md)) |
| 폰 세로 화면의 무대: 타이틀, 새벽 책상, 날씨 마당, 밭, 저녁 야영, 밤 전장 | `src/title.js`, `dawn-desk.js`와 `desk-scene.js`, `yut-scene.js`, `harvest-stage.js`와 `harvest-board.js`, `camp-scene.js`, `night-stage.js`와 `night-scene.js`. 낮 화면의 뼈대는 `day-stage.js` |
| 밭 수확 퍼즐: 맞추기와 합치기 규칙, 신명·새참·다섯 약재, 해의 길이, 엽전 값 | `src/puzzle.js`, `src/joy.js`, `src/weather.js`의 `SUN`, `src/core-loops.js`의 `FIELD` ([왜 이 값인가](docs/harvest-2026-12-26.md)) |
| 야영 한 번에 끝내기, 병사 자동 배치, 전투력과 승산, 밤 맡기기 | `src/captain.js`. 한 번에 처리할 일의 순서는 `src/mobile.js`의 `campNudge()`, 기세는 `src/battle.js`의 `MOMENTUM` ([왜 이 값인가](docs/easy-camp-2026-12-27.md)) |
| 맡기기: 남는 약재 자동 판매, 약재 매입·성벽 쌓기·심부름의 수수료, 직접 하면 0냥 | `src/agency.js`. 장꾼 주머니와 수수료율은 `src/economy.js`의 `PURSE`, `fee()` ([왜 이 값인가](docs/agency-2026-12-27.md)) |
| 수확 정산·승리·함락·유물 상자 장면과 장막 전환 | `src/ceremony.js`, `src/ceremony.css` |
| 서막 다섯 장면, 우두머리 등장, 거점 도착·수복의 그림(지도, 밤빛, 물, 저마다의 술법) | `src/tableau.js`. 서막의 글과 박자는 `src/title.js`의 `SCENES`(`cue`는 줄마다 글자가 번지는 초) |
| 우두머리 등장 화면: 언제 서는지, 길이, 밤을 멈추는 방법 | `src/boss-scene.js`, `src/boss-scene.css`. 대사는 `src/campaign/boss-lines.js`, 큰 얼굴 그림은 `scripts/portrait_art.py`가 `art-source`에서 잘라 `src/assets/portraits/`에 둔다 |
| 거점을 되찾고 떠날 때의 두 쪽짜리 이야기 | `src/ceremony.js`의 `chapter()`. 글은 `chapters.js`의 `success`, `subtitle`, `brief`, `threat`만 쓴다 |
| 결전 뒤의 귀향 두루마리(지나는 길과 그림, 걸음, 재) | `src/homeward.js`. 글은 `chapters.js`의 `summit`, `ending`과 고을마다의 `success`를 읽는다 |
| 약재·유물·메뉴 그림(코드로 그린 SVG) | `src/herb-art.js`, `src/relic-art.js`, `day-stage.js`의 `TILE` |
| 운영 창(서랍)의 겉모습 | `src/sheet-skin.css`. 창 안 새 카드는 여기의 `--paper`, `--lacquer`, `--gild`를 쓴다 |
| 효과음·배경음·환경음, 상황 따라 두꺼워지는 음악 | `src/audio.js` (`heat()`가 긴박함을 0~1로 읽는다). 녹음이 없으면 같은 소리를 합성한다 |
| 보스와 중간보스 술법마다의 소리(재료별로 모이는 소리와 터지는 소리) | `src/foe-sounds.js` (첫 화면 뒤에 받는다) |
| CC0 녹음 묶음(자르기·음량·출처 기록) | `scripts/sound_pack.py`, `src/sound-bank.js`, `src/assets/sound/*.pack`, `docs/sound-sources.json` |
| 출처별 처방 및 제제 목록 | `src/data/` |
| 실제 구성과 게임용 재료 연결 | `src/ingredients.js`, `src/prescription.js` |
| 새벽마다 고르는 방책 카드: 카드 41장, 갈래의 인장, 나올 확률, 다시 뽑기 값 | `src/plans.js`의 `DECK`, `LEVELS`, `weight()`, `goldChance()`. 다른 파일은 `Plans.mod(이름)`으로 힘만 읽는다. 겉모습은 `src/plans.css`, 새벽 화면은 `src/dawn-desk.js` |
| 저녁마다 돌리는 모병 판: 아홉 칸, 다섯 줄, 깃발, 돌리는 횟수, 한 칸 다시 | `src/muster.js`의 `TURNS`, `REEL`, `prizes()`. 도는 화면은 `src/muster-scene.js`, `src/muster-scene.css`. 설명은 `docs/muster-board-2026-12-31.md` |
| 넘친 약재를 달인 탕약 단지: 개수, 던지기, 남은 단지의 새벽 회복 | `src/jars.js`. 터지는 자리와 세기는 `src/battle.js`의 `hurl()`과 `tune.jar*` |
| 밤마다 우두머리 뒤에 붙는 졸개 떼의 수와 세기 | `src/battle.js`의 `addPacks()`와 `tune.pack*` |
| 약재 퍼즐, 군영, 장터 | `src/puzzle.js`, `src/roster.js`, `src/economy.js` |
| 제목 글꼴 부분집합(글자 추가 후 재생성) | `scripts/subset_font.py`, `src/assets/seogwan.woff2`, `seogwan.chars.txt` |

`src/shell.html`이 스크립트 로드 순서를 정한다. 빌드하면 소스와 참고 데이터는 `dist/index.html`에, 전장·전투 원화와 제목 글꼴은 내용 해시가 붙은 이름으로 `dist/assets/`에 나뉘어 들어가고, 한 번 연 뒤 연결 없이도 열리게 하는 `dist/sw.js`가 함께 만들어진다. 처음 열 때 글꼴과 타이틀 그림까지 약 1.8MB를 받고, 전장 원화는 보일 때 받는다. 새 그림·글꼴·소리 파일은 소스에서 `@@asset(src/assets/...)@@`로 가리키면 같은 방식으로 나뉜다(`@@base64(...)@@`는 항상 HTML 안에 들어가므로 작은 아이콘에만 쓴다). 소스를 수정한 뒤 생성된 `dist/`를 함께 커밋한다. 한 파일 오프라인판은 `python3 scripts/build.py --single 경로.html`로 만든다. 휴대폰 로딩·메모리·프레임 수치는 Playwright가 있는 환경에서 `node scripts/perf_phone.cjs`로 다시 잰다. GitHub Actions는 빌드 일치와 게임 회귀 테스트를 수행한다.

저장 키는 구판과 같다. 시설과 수복한 거점은 재도전에도 유지된다. 구판에서 수복한 지역은 네 전장 완료로 이전하고 현 거점의 승수는 최대 네 전장까지 반영한다. 정찰·조제가 진행 중이던 날은 해당 의뢰를 마친 뒤 새 지형 효과가 적용된다. 브라우저 저장은 기기와 사이트 주소별로 관리된다.

## 처방과 재료 범위
고시 100방을 포함한 처방 표제 614개 중, 구성 기록이 있는 543개를 게임 조제에 연결한다. 출전별 구성은 1,700개다. 재고 식별자 1,003개는 포제품·추출물·부재료를 포함한 이름이며 서로 다른 약초 생물종 수가 아니다. 필수 소모 재료는 997개, 선택적 매체만으로 연결된 재료는 6개다. 구성 미확인 71방은 문헌 참고 전용으로 표시하고 조제를 차단한다.

실제 약의 제품명과 제조사는 싣지 않는다. 연결된 제제 품목 1,131개는 품목기준코드·제형·허가 주성분·식약처 링크만 남긴다. 방약합편 490건의 한글 풀이는 한문 원문에서 새로 옮긴 것이다. 글꼴과 안드로이드 라이브러리의 사용권 전문은 `src/licenses.txt`에 있으며, 라이브러리 판을 올리면 함께 고친다. 권리 점검 결과는 [권리 점검 보고서](docs/rights-2026-12-27.md)에 있다.

[난이도 셋을 이름에 맞춘 보고서](docs/difficulty-2026-12-26.md), [밸런스 재설계·시뮬레이션 보고서](docs/balance-redesign-2026-12-08.md), [3차 디테일 개선 보고서](docs/detail-polish-2026-12-07.md), [2차 플레이 점검·밸런스 보고서](docs/playtest-balance-2026-12-07.md)와 [재료 감사 보고서](docs/materia-audit-2026-12-07.md)에 전수 검사와 남은 한계를 기록했다. 본초의 상세 기원·약용부위 해설은 현재 102종이다. 추가 86종은 식약처 약전·규격집 개별 원문, 2009 관능검사지침, 홍콩중약재표준 원문과 대조했고 카드마다 출처와 검수 범위를 표시한다. 새 카드의 전통 효능 용어는 공개 문헌 검수 전으로 표시하고, 대신 제작자가 여러 본초학 자료를 모아 정리한 「본초학 효능 총정리」(474항목)의 효능·주치·주의를 출처와 함께 따로 보여 준다(`scripts/import_herb_efficacy.py`로 재생성). 모든 처방의 임상 용량·가감까지 새로 재검증한 자료라고 주장하지 않는다.

## 전투 원화

[48장 원화 검수표](docs/sprite-contact-sheet.webp)와 [교체 방법·클로드 개발 인계서](docs/sprite-handoff.md)에서 병종, 주술귀, 보스 단계별 그림과 파일 위치를 확인할 수 있다.

## GitHub에서 개발 이어가기
저장소는 `kjb7876-lang/baekgwi-boncho`이며 기본 브랜치는 `main`이다. 본인 GitHub 계정에 로그인한 개발 환경에서 복제한다.

```sh
gh repo clone kjb7876-lang/baekgwi-boncho
cd baekgwi-boncho
```

작업 브랜치에서 코드를 수정한 뒤 빌드와 테스트를 실행하고 커밋한다. Pull request를 열면 GitHub Actions가 검사한다. 실행 파일은 `dist/` 폴더에 있다.

## 세계관과 자료
캠페인의 통솔 범위는 고을 약방 → 읍·면·리 → 고을 연합 → 도 → 지방국 → 한반도 → 해외 항로 → 동아시아다. 실제 조선의 관제와 창작 세력 등급은 게임 안에서 구분한다. 약재 감별과 처방 참고 자료에는 각각의 출처를 붙였다. 전투 버프, 축귀, 귀약 오염과 시귀는 창작 설정이다. 평양 괴질 기록은 [『순조실록』 순조 21년 음력 8월 13일 기사](https://sillok.history.go.kr/id/kwa_12108013_001)에서 확인할 수 있다.

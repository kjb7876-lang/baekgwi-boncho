# 백귀본초 — 신사괴질
《한약BANG! 2》의 세로형 약방 경영·디펜스 게임. 1821년을 무대로 한 대체역사에서 솔재현의 한약사와 고려 향약 수기를 지닌 목사가 귀약 유통망을 추적한다.

## 플레이
`dist/index.html`을 브라우저에서 열면 인터넷 없이 실행된다. 처음에는 화면 위 **지도**에서 솔재현 목표를 읽는다. 첫밤에 귀약수를 쓰러뜨린 뒤 새벽에 지도를 열어 격리 표본을 감별·정화하면 나루로 출발할 수 있다. 거점 이동은 새벽 정찰 전, 구휼 납품과 정화는 새벽이나 야영 중에 한다. 다음 지역은 청과 일본에서 갈라지며, 류큐와 베트남까지 네 항로를 복구해야 백두산에 진입한다.

## 개발 환경
Python 3.9 이상과 Node.js 20 이상에서 추가 패키지 설치 없이 개발할 수 있다.

```sh
python3 scripts/build.py
python3 scripts/build.py --check
node --test tests/*.test.cjs
```

Windows에서는 `python3` 대신 `py -3`를 쓸 수 있다. PowerShell에서 와일드카드 확장이 안 되면 `node --test tests/base-game.test.cjs tests/campaign.test.cjs tests/campaign-route.test.cjs`로 실행한다. 휴대폰과 같은 네트워크에서 로컬 테스트를 할 때는 `python3 -m http.server 8000 --directory dist`로 실행한다.

| 고칠 부분 | 파일 |
| --- | --- |
| 지역, 선행 거점, 인물, 실록 출처와 창작 읍지 | `src/campaign/chapters.js` |
| 임무, 지역 수입, 구휼 비용과 표본 정화, 저장 이전 | `src/campaign/campaign.js` |
| 지역별 군세와 백귀무당의 계약 단계 | `src/campaign/enemies.js`와 `src/battle.js` |
| 순행 지도, 지역 풍경 | `src/campaign/atlas.js`, `atlas.css`, `scenery.js` |
| 날짜, 전투 종료, 저장 수명 주기 | `src/daybook.js`와 `src/main.js` |
| 출처별 처방 및 제제 목록 | `src/data/` |
| 실제 구성과 게임용 재료 연결 | `src/ingredients.js`, `src/prescription.js` |
| 약재 퍼즐, 군영, 장터 | `src/puzzle.js`, `src/roster.js`, `src/economy.js` |

`src/shell.html`이 스크립트 로드 순서를 정한다. 빌드할 때 소스·그림·글꼴·참고 데이터가 단일 HTML에 들어간다. 소스를 수정한 뒤 생성된 `dist/index.html`을 함께 커밋한다. GitHub Actions는 빌드 일치와 게임 회귀 테스트를 수행한다.

저장 키는 구판과 같다. 시설과 수복한 거점은 재도전에도 유지된다. 캠페인 이전 버전에서 정찰·조제가 진행 중이던 날은 해당 의뢰를 마친 뒤 지역 전투가 적용된다. 브라우저 저장은 기기와 사이트 주소별로 관리된다.

## GitHub에서 개발 이어가기
저장소는 `kjb7876-lang/baekgwi-boncho`이며 기본 브랜치는 `main`이다. 본인 GitHub 계정에 로그인한 개발 환경에서 복제한다.

```sh
gh repo clone kjb7876-lang/baekgwi-boncho
cd baekgwi-boncho
```

작업 브랜치에서 코드를 수정한 뒤 빌드와 테스트를 실행하고 커밋한다. Pull request를 열면 GitHub Actions가 검사한다. 실행 파일은 `dist/index.html`에 있다.

## 세계관과 자료
캠페인의 통솔 범위는 고을 약방 → 읍·면·리 → 고을 연합 → 도 → 지방국 → 한반도 → 해외 항로 → 동아시아다. 실제 조선의 관제와 창작 세력 등급은 게임 안에서 구분한다. 약재 감별과 처방 참고 자료에는 각각의 출처를 붙였다. 전투 버프, 축귀, 귀약 오염과 시귀는 창작 설정이다. 평양 괴질 기록은 [『순조실록』 순조 21년 음력 8월 13일 기사](https://sillok.history.go.kr/id/kwa_12108013_001)에서 확인할 수 있다.

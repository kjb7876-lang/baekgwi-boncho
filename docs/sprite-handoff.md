# 백귀본초 전투 원화 인계

[원화 47장 검수표](sprite-contact-sheet.webp) · [제작 지시 원문](art-prompts-2026-12-07.md) · [파일 목록](../src/data/sprite-art.json)

| 종류 | 수 | 쓰이는 곳 |
| --- | ---: | --- |
| 일반 질병귀 | 18 | 밤 전투와 선봉장 |
| 서귀 | 6 | 처방 장부 의뢰와 지역 간부 |
| 순행 전용 적 | 5 | 귀약수 3종, 시근귀, 뿌리 융합귀 |
| 중간 보스 | 5 | 보스 전투 |
| 백귀무당 | 3 | 색동의 무당 → 악령의 계약 → 재가 된 노파 |
| 아군 | 9 | 병종 8종의 전투·능력치 화면, 목사의 축귀 |
| 약재 | 1 | 생강 수확 칸, 채집 효과, 약장 |

## 원화 한 장 교체

목록의 `id`가 동일한 이름의 원화를 가리킨다. 예를 들어 `gunner`의 편집용 원본은 `art-source/sprites/ally/gunner.png`이다. 투명 PNG는 1024×1024이고 캐릭터 발 아래 기준선은 y=960이다. 적은 왼쪽, 아군은 오른쪽을 향한다. 한 단계의 보스를 수정할 때 옆 단계의 얼굴·의상·소품도 함께 대조한다.

이미 정렬된 PNG를 고쳤으면 다음 명령으로 해당 모바일 이미지를 만든다. 그림을 바꿀 때만 Python의 Pillow가 필요하다.

```sh
python3 scripts/prepare_sprite_art.py --only gunner
python3 scripts/build.py
python3 scripts/build.py --check
node --test tests/*.test.cjs
```

새로 생성한 PNG의 크기나 여백이 다르면 `python3 scripts/prepare_sprite_art.py --import-from ./incoming --only gunner`로 시작한다. 이 경우 `incoming/gunner.png`를 읽어 편집용 원본, WebP, 발의 가로 기준점을 갱신한다. 일반 캐릭터는 192px, 보스는 288px, 생강은 96px로 내보낸다. 변경한 원본, WebP, 발 위치 JSON, 빌드 결과를 같은 커밋에 넣는다.

## 클로드가 이어서 볼 코드

- `src/data/sprite-art.json`에서 이름·종류·경로·게임용 해상도를 확인한다. `scripts/build.py`가 전투 원화 46종을 단일 HTML에 내장한다.
- `src/combat-sprites.js`가 적의 처방, 귀약수의 약재, 백귀무당의 단계를 읽어 그림을 고른다. `src/battle.js`와 `src/campaign/enemies.js`가 전장과 목사를 그린다. 캔버스에서 해독 중이거나 실패한 그림에는 기존 먹선 렌더러가 동작한다.
- `src/roster.js`의 능력치 화면에는 전투와 같은 아군 원화가 나온다. `src/game.css`, `src/puzzle.js`, `src/ingredient-view.js`에서 생강 아이콘을 공유한다. 건강·생강즙·포제품은 각각 기존 이름과 구분을 유지한다.
- `tests/combat-sprites.test.cjs`는 실제 장부와 적 데이터를 통해 그림 선택, 캐시, 캔버스 동작을 검사한다. `tests/sprite-assets.test.cjs`는 원본 크기, 투명 채널, 게임용 파일, 단일 HTML 내장을 검사한다.
- 인물은 정지 원화다. 이동, 피격, 성급·봉인·보호막 이펙트는 게임 코드가 그린다. 병종의 성급 수치와 저장 형식은 기존 게임 로직을 따른다.

## 다음 작업을 시작할 때

먼저 [PR 4](https://github.com/kjb7876-lang/baekgwi-boncho/pull/4)의 문서와 이 원화 변경을 함께 포함하는 브랜치에서 시작한다. 병합 전에는 `git switch codex/pr4-sprite-integration`로 체크아웃할 수 있다. 새 작업은 그 커밋에서 분기한다. 모바일 검수에서는 첫날의 조총수·별무사·명포수와 일반 적, 순행의 귀약수, 마지막 봉인 전후의 백귀무당을 각각 확인한다.

약재 프롬프트의 선택 예시 16개 중 생강을 그렸다. 삽화의 기준은 식약처 식품의약품안전평가원이 설명한 생강의 신선한 뿌리줄기다. 임상용 감별 사진으로 사용하지 않는다. [식약처 생강 자료](https://nifds.go.kr/nhmi/download.do?flgrpNo=684&sn=1)

## 2026-12-07 실행 검수

[첫날 밤 실제 전장 캡처](mobile-battle.png)에는 조총수·별무사·명포수와 약방으로 접근하는 어혈귀가 함께 보인다. WebKitGTK에서 390×844 CSS 픽셀, 화면 배율 2로 단일 HTML을 로컬 파일에서 실행했다. 적과 아군 46개 그림의 캔버스 출력, 생강 WebP의 해독, 전투 도중 저장 후 다시 열었을 때 적·아군·체력·난수 상태 복원을 확인했다. 이 검사에서 외부 네트워크 요청은 0건이었다.

로컬 자동 검사 54개가 모두 통과했다. 별도 Chrome 미리보기에서는 약초밭의 생강과 병종 상세 화면의 192px 조총수 원화를 확인했다. 실제 iPhone 및 Android 단말에서 장시간 발열·메모리는 측정하지 않았다.

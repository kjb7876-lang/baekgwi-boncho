# 한약BANG! 원스토어 한국 테스트 출시 준비 (2026-12-11)

순서: 원스토어(베타게임존, 한국·안드로이드 전용) → 스토브(PC 윈도우판, 나중) → D-U-N-S 발급 뒤 구글플레이 전 세계(무료 + 광고, 광고 제거 결제).
지금 판은 광고도 결제도 없다.

## 1. 서명 키
세로 합일 리부트 저장소의 `tools/make-upload-key.sh` 로 만든 업로드 키를 같이 써도 된다(한 개발자가 여러 앱에 같은 키를 쓰는 것은 흔하다).
따로 쓰고 싶으면 같은 스크립트로 하나 더 만든다. 키 파일과 비밀번호는 **저장소에 넣지 않는다**(.gitignore 로 막아 둠, 이 저장소는 공개).

GitHub → 이 저장소 Settings → Secrets and variables → Actions 에 4개 입력:
`UPLOAD_KEYSTORE_B64`(.jks.b64 내용), `UPLOAD_KEYSTORE_PASSWORD`, `UPLOAD_KEY_ALIAS`, `UPLOAD_KEY_PASSWORD`.

## 2. 빌드
- 시험용: Actions → **Android APK** (디버그 서명, 휴대폰에 바로 깔아 보는 용도).
- 제출용: Actions → **Android Release** → Run workflow (version_code 는 올릴 때마다 증가).
  결과물: `…-onestore.apk`(서명 APK), `…-play.aab`(구글플레이용).
- 내 PC: `python3 scripts/build.py` → `cd app && npm install && npm run sync` → `cd android && ./gradlew assembleRelease`.
  서명하려면 `app/android/keystore.properties`(깃 무시)에 storeFile·storePassword·keyAlias·keyPassword.
- 앱 아이콘: `python3 scripts/build_app_icons.py` (게임의 홈 화면 아이콘 180px 에서 만든다).

## 3. 원스토어 등록 (사용자가 직접)
- 앱 등록: OS **Android**, 패키지명 `kr.mongse.hanyakbang`(등록 뒤 못 바꿈. 바꾸려면 첫 등록 전에), 출시 형태 **베타게임존**.
- 바이너리: 서명한 APK. 서명 키 옵션은 **앱 서명 사용 안 함 → 서명한 APK 등록**.
- 등급: IARC 콘텐츠 평가 설문.
- 스토어 그림: 512×512 아이콘이 필요하다. 지금 원본은 180px 뿐이라 더 큰 원본이 있어야 선명하다.

## 4. 남은 일
- [x] 스토어 제목과 앱 이름: **백귀본초**(2026-12-27 결정). 게임 안 로고는 한약BANG! 그대로 둔다. 스토어 제목·소개글·검색어에 「BANG!」을 넣지 않는다.
- [x] 실제 약 이름: 웹판과 앱판 모두 제품명·제조사를 싣지 않는다(2026-12-27).
- [x] 공개 소프트웨어 사용권: 게임 정보 화면과 `licenses.txt`(원본 `src/licenses.txt`). Capacitor·Cordova·AndroidX 판을 올리면 함께 고친다.
- [ ] 320px 폭에서 수확판 마지막 줄 겹침 이력: 실제 화면으로 다시 확인.
- [x] 개인정보처리방침 공개 주소: `https://kjb7876-lang.github.io/baekgwi-boncho/privacy.html` (원본 `src/privacy.html`). 게임 안에는 설정 → 게임 정보 · 개인정보. 광고를 넣는 판을 내기 전에 광고 회사가 받는 정보를 먼저 적는다.
- [x] 안드로이드 뒤로 버튼: 열린 창을 닫고, 첫 화면에서는 저장 뒤 두 번 눌러야 닫힘. 앱판에서는 시험용 자동화 해금 버튼을 숨김.
- [ ] 저장소 공개 여부(유료 판매 전 비공개 검토).

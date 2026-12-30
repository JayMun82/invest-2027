# 2027 투자 원칙 — 1인 전용 보안 PWA 배포 가이드

> **핵심 보안 원칙**: 이 배포 패키지(`index.html`)에는 **사용자의 실제 보유종목, 수량, 평단가, 현금, 계좌 정보, 성명 등 개인정보가 전혀 들어 있지 않습니다.** 공개(Public) GitHub Pages 저장소에 올려도 안전하며, 실제 투자 데이터는 **본인 Google 로그인(`ALLOWED_UID`)을 통과한 경우에만 Firebase Realtime Database(`users/${uid}/desk1`)**에서 읽고 씁니다.

---

## 1단계: GitHub Pages 저장소 만들기 (무료)
1. GitHub 로그인 → **New repository** 클릭
   - Repository name: 예) `invest-2027`
   - Public 선택 (무료 GitHub Pages 필수)
2. 이 폴더 안의 아래 **6개 파일**을 저장소 루트에 업로드(Commit)합니다:
   - `index.html`
   - `manifest.json`
   - `sw.js`
   - `icon-192.png`
   - `icon-512.png`
   - *(참고용: `firebase.rules.json`은 Firebase 콘솔에 붙여넣기용이며 저장소에 올려도 됩니다.)*
3. 저장소 **Settings → Pages → Build and deployment**
   - Source: `Deploy from a branch`
   - Branch: `main` / `/ (root)` → **Save**
4. 1~2분 뒤 발급되는 주소 확인:
   - `https://<본인아이디>.github.io/invest-2027/`

---

## 2단계: Firebase 프로젝트 & Google 로그인 · 1인 UID 잠금 (Spark 무료 요금제)
1. [Firebase Console](https://console.firebase.google.com/) 접속 → **프로젝트 추가** (Google 애널리틱스 끄고 무료 생성)
2. 좌측 **빌드 → Authentication → 시작하기**
   - **로그인 방법** → **Google** 선택 → **사용 설정** → 지원 이메일 선택 → **저장**
   - **Settings → 승인된 도메인**에 `<본인아이디>.github.io` 추가 확인
3. 좌측 **빌드 → Realtime Database → 데이터베이스 만들기**
   - 위치: 가까운 지역 (예: `singapore`)
   - 시작 모드: **잠김 모드(Locked mode)** 선택
4. 좌측 **프로젝트 설정(톱니바퀴) → 일반 → 내 앱 → 웹(`</>`) 등록**
   - 앱 닉네임: `2027 투자 원칙`
   - 화면에 나오는 `firebaseConfig` 값을 복사합니다.
5. `index.html` 상단의 `/* === FIREBASE 보안 설정 === */` 블록에 `firebaseConfig` 값을 붙여 넣고 GitHub에 Commit 합니다.
6. 발급된 GitHub Pages 주소(`https://<본인아이디>.github.io/invest-2027/`)로 접속해 **Google 로그인**을 한 번 시도합니다.
   - 처음에는 `ALLOWED_UID`가 자리표시자라 차단되며, 화면/안내 또는 **Firebase Console → Authentication → Users**에서 본인 계정의 **UID**를 복사할 수 있습니다.
7. 복사한 본인 **UID**를 아래 **2곳 모두**에 동일하게 넣고 저장/게시합니다:
   - **`index.html`**: `const ALLOWED_UID = '복사한_본인_UID';` (GitHub에 Commit)
   - **`Firebase Console → Realtime Database → 규칙(Rules)`**: `firebase.rules.json` 내용에서 `'여기에_본인_UID'`를 `'복사한_본인_UID'`로 바꾼 뒤 **게시(Publish)**
8. **(권장) API 키 HTTP 리퍼러 제한**:
   - [Google Cloud Console → API 및 서비스 → 사용자 인증 정보](https://console.cloud.google.com/apis/credentials) 접속
   - Firebase가 생성한 **Browser key** 선택 → **애플리케이션 제한사항 → 웹사이트**
   - 허용 리퍼러 추가: `https://<본인아이디>.github.io/*` → **저장**

---

## 3단계: 스마트폰 홈 화면에 PWA 앱으로 설치
- **Android (Chrome / 삼성 인터넷)**: GitHub Pages 주소 접속 → Google 로그인 → 우측 상단 메뉴 → **홈 화면에 추가 / 앱 설치**
- **iPhone (Safari)**: 주소 접속 → 하단 공유 버튼(↑) → **홈 화면에 추가**
- 설치 후에는 주소창 없는 독립 앱(Standalone)처럼 실행되며, 딥 네이비 방패-체크 아이콘이 표시됩니다.

---

## 4단계: 기존 투자 데이터 안전하게 이관 (1회)
1. 기존 개인용 Canvas `2027 투자 원칙` 앱에서 **`메뉴 → JSON 내보내기`**로 `2027_투자_원칙_YYYY-MM-DD.json` 파일을 저장합니다.
2. 새 PWA 앱에 **Google 로그인**으로 접속합니다.
3. **`메뉴 → JSON 불러오기`**로 방금 내려받은 JSON 파일을 선택합니다.
4. 데이터가 불러와지면 **자동으로 Firebase DB(`users/<본인UID>/desk1`)에 암호화(HTTPS) 전송·저장**되며, 상단 동기화 배지가 **`동기화됨`**으로 바뀝니다.
5. 이후 PC/스마트폰 어디서 로그인해도 실시간 동기화됩니다.

---

## 5단계: 향후 앱 수정 · 재배포 시 체크리스트 (`sw.js` 버전 +1 규칙)
1. `index.html`이나 CSS/JS/아이콘을 수정해 GitHub에 다시 올릴 때, **`sw.js`의 캐시 버전을 반드시 +1 올리세요**:
   ```js
   const CACHE_NAME = 'invest-2027-v2'; // v1 -> v2 -> v3 ...
   ```
2. 버전을 올리면 다음 접속 시 구 캐시가 자동 삭제되고 최신 버전이 즉시 적용됩니다.
3. 수정할 때도 **`index.html` 내부에 실제 보유종목·잔고 등 개인정보를 절대 넣지 마세요.**

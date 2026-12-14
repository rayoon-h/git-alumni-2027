# 걸스인텍 × IWE 회고 사이트 (2026 붉은 말 → 2027 붉은 양)

2024 운영진 16명이 분기마다 회고를 남기고, 연말엔 서로에게 편지를 쓰는 사이트예요.
GitHub Pages(화면) + Firebase(글 저장, 구글 로그인)로 **무료**로 운영해요.

- 주소: https://rayoon-h.github.io/git-alumni-2027/
- 미리보기(데모, 아무 데도 저장 안 됨): 주소 끝에 `?demo`

## 무엇이 어디에 저장되나요

| 무엇 | 어디 |
|---|---|
| 화면 코드 (HTML·CSS·JS) | 이 GitHub 레포 (공개) |
| 기록·편지·댓글·반응·변경 기록 | Firebase Firestore (서울 리전) |
| 구글 로그인 계정 | Firebase Authentication |
| 주간 백업 | 비공개 백업 레포 (아래 4번) |

회고 내용은 이 공개 레포에 올리지 않아요. 2026 기록 원본(seed-2026.json)은 관리자 화면에서 한 번만 가져와요.

## 폴더 구조

```
index.html              앱 껍데기
css/app.css             디자인 (해넘이 그라데이션 톤)
js/config.js            Firebase 설정, 관리자 이메일, 16명 명단, 기간, 어워즈
js/app.js               시작 · 화면 전환 · 이름 연결 창
js/backend-firebase.js  Firestore 저장 (모든 쓰기에 변경 기록 남김)
js/backend-demo.js      ?demo 미리보기용 저장소
js/ui.js                공통 도우미 (일러스트, 알림, 창)
js/views/letters.js     연말 우체통 (할 일 체크리스트, 어워즈, 편지)
js/views/timeline.js    타임라인 (분기 점, 공통 키워드, 이전/다음)
js/views/member.js      멤버별 페이지 = 내 페이지
js/views/admin.js       관리자 모드
firestore.rules         보안 규칙 (Firebase 콘솔에 붙여넣기)
backup/                 비공개 백업 레포에 넣을 파일
```

## 처음 한 번 하는 설정

### 1. 보안 규칙 게시
Firebase 콘솔 → **Firestore Database → 규칙** 탭 → 내용을 모두 지우고 `firestore.rules` 전체를 붙여넣기 → **게시**.

### 2. GitHub Pages 켜기
레포 **Settings → Pages** → Source: **Deploy from a branch**, Branch: **main / (root)** → Save.

### 3. 2026 기록 가져오기
사이트에서 관리자 계정(rayoon.hyung@gmail.com)으로 로그인 → 이름 "나윤" 연결 → 오른쪽 위 **나 → 관리자 모드 → 설정 · 백업 → 2026 기록 가져오기**에서 `seed-2026.json` 선택 → 가져오기.

### 4. 주간 자동 백업 (비공개 레포)
1. GitHub에서 **새 레포** `git-alumni-backup` 만들기 → **Private** 선택.
2. 이 레포의 `backup/export.mjs`를 그 레포 맨 위에, `backup/backup.yml`을 `.github/workflows/backup.yml`로 올리기.
3. Firebase 콘솔 → ⚙️ **프로젝트 설정 → 서비스 계정** → **새 비공개 키 생성** → JSON 파일 받기.
4. 백업 레포 **Settings → Secrets and variables → Actions → New repository secret**
   이름 `FIREBASE_SERVICE_ACCOUNT`, 값에 3번 JSON 파일 내용을 통째로 붙여넣기.
5. 백업 레포 **Actions → Weekly Firestore backup → Run workflow**로 한 번 실행해 보기.
   이후 매주 월요일 오전 9시에 `backups/날짜.json`이 쌓여요.

> 서비스 계정 키는 모든 데이터에 접근할 수 있는 열쇠예요. 공개 레포나 채팅에 올리지 마세요.

## 규칙 요약
- 보기: 로그인 없이 누구나. 숨긴 글·구글 이메일·변경 기록은 관리자만.
- 쓰기: 구글 로그인 후 "걸스인텍 2024 운영진 중 누구신가요?"에서 이름을 한 번 연결해야 해요.
- 내 이름으로 된 건 전부 추가·수정·삭제 가능 (관리자가 옮긴 2026 기록 포함).
- 삭제는 숨김이라 원본이 남고, 모든 변경은 이전 내용과 함께 기록돼요. 관리자가 언제든 복구해요.
- 이름을 잘못 연결했으면 관리자 모드 → 이름 연결에서 바꾸거나 해제해요.
- 반응 이모지는 눌렀다 취소하는 가벼운 기록이라 변경 기록에 남기지 않아요.

## 무료 한도
Firestore 무료: 저장 1 GiB, 하루 읽기 5만·쓰기 2만. 16명 텍스트 기록으로는 넉넉해요.
결제 수단을 등록하지 않으면(Spark 요금제) 요금이 나가지 않아요.

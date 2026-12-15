// 사이트 설정. firebaseConfig는 공개돼도 괜찮은 값이에요 (보안은 firestore.rules가 지켜요).
export const firebaseConfig = {
  apiKey: "AIzaSyDFmQ2A3fv3Kstmvnvbu3muqwXBi61ksLA",
  authDomain: "git-alumni.firebaseapp.com",
  projectId: "git-alumni",
  storageBucket: "git-alumni.firebasestorage.app",
  messagingSenderId: "190520801017",
  appId: "1:190520801017:web:5598212a96f00690f31428"
};

// 모바일 로그인용 구글 웹 클라이언트 ID
// (Firebase 콘솔 → Authentication → 로그인 방법 → Google → 웹 SDK 구성 → 웹 클라이언트 ID)
export const GOOGLE_CLIENT_ID = "190520801017-3bdajhdoa0bbsilhraf5qn2hl700bmau.apps.googleusercontent.com";

// 관리자 계정 (firestore.rules 안의 이메일과 같아야 해요)
export const ADMIN_EMAIL = "rayoon.hyung@gmail.com";

// 2024 운영진 16명
export const MEMBERS = "나윤 현승 보름 연희 재령 성실 유진 하진 태이 빛나 연주 채원 지원 다은 수진 지영"
  .split(" ").sort((a, b) => a.localeCompare(b, "ko"));

// 연말 우체통이 첫 화면인 기간 (관리자 설정에서 바꿀 수 있어요)
export const EVENT = { start: "2026-12-15T00:00:00+09:00", end: "2027-01-31T23:59:59+09:00" };

// 타임라인 점 순서
export const PERIODS = [
  { year: 2026, period: "Q1", label: "1분기", date: "2026/1/12 모임" },
  { year: 2026, period: "Q2", label: "2분기", date: "2026/4/28 모임" },
  { year: 2026, period: "Q3", label: "3분기", date: "모임 쉬어감 · 누구나 추가 가능" },
  { year: 2026, period: "Q4", label: "4분기", date: "2026/12/8 모임" },
  { year: 2026, period: "ANNUAL", label: "연간회고", date: "12/15 – 1/31" },
  { year: 2027, period: "Q1", label: "1분기", date: "1–3월 체크인" },
  { year: 2027, period: "Q2", label: "2분기", date: "4–6월 체크인" },
  { year: 2027, period: "Q3", label: "3분기", date: "7–9월 체크인" },
  { year: 2027, period: "Q4", label: "4분기", date: "10–12월 체크인" }
];

export const YEARS = {
  2026: { title: "붉은 말의 해", sub: "2026 · 병오년 · 午" },
  2027: { title: "붉은 양의 해", sub: "2027 · 정미년 · 未" }
};

export const QUARTER_TITLES = {
  "2026_Q1": "새해 목표, 기록과 커리어로 시작",
  "2026_Q2": "영어, 건강, 그리고 직접 만들기",
  "2026_Q3": "모임은 쉬어갔지만, 여름의 기록을 남겨요",
  "2026_Q4": "가족, 통장, 새 분야로 점프"
};

export const REACTIONS = ["🔥", "👏", "🙋‍♀️", "💫", "🤍"];
export const REACTION_LABEL = { "🙋‍♀️": "저도 해볼래요" };
export const QUICK_COMMENTS = ["응원해요!", "저도 함께 해볼래요"];

export const AWARDS = [
  ["올해의 키워드 TOP 3", "#영어 · #건강 · #AI", "1·2·4분기 태그 집계"],
  ["개근상", "빛나 · 연주 · 지영", "1·2·4분기 모두 참여"],
  ["꾸준함 끝판왕", "재령", "1일 1블로그 120개 + 듀오링고 1년"],
  ["지구 반대편 출석상", "지영 · 빛나 · 채원", "호주·싱가포르, 세부, 일본에서 접속"],
  ["일 벌리면 AI가 수습해줌 상", "하진 · 재령 · 나윤", "직접 만들어 배포해본 앱들"],
  ["독서광 상", "연주", "한 달 평균 4권, 출퇴근길 빡독"],
  ["갓생 루틴 상", "유진", "모닝페이지 매일 + 다이어트 유지"],
  ["300번 도전 상", "현승", "올해의 키워드 \"3\", 300번의 시도"],
  ["인생 숙제 해결사 상", "태이", "이직 · 결혼자금 · -8kg 동시 진행"],
  ["새 출발 상", "다은 · 연희 · 보름", "심리학, 오픈소스 멘토, 출판"],
  ["2027 기대주 상", "성실 · 지원 · 수진", "양의 해 첫 회고를 기다려요"]
];

// 동작 확인용 이름 (16명 명단·타임라인에는 안 보이고, 관리자와 테스트 계정에게만 보여요)
export const TEST_NAME = "테스트";

// 비공개 백업 레포에서 GitHub Actions가 매주 실행하는 스크립트.
// Firestore 전체(숨긴 글, 변경 기록, 이름 연결 포함)를 backups/날짜.json 으로 저장해요.
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { mkdirSync, writeFileSync } from "node:fs";

const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
initializeApp({ credential: cert(sa) });
const db = getFirestore();
const cols = ["members", "entries", "letters", "comments", "reactions", "settings", "history", "private_links"];
const conv = (v) => v instanceof Timestamp ? v.toDate().toISOString()
  : Array.isArray(v) ? v.map(conv)
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conv(x)])) : v;
const out = { exportedAt: new Date().toISOString(), project: sa.project_id };
for (const c of cols) {
  const snap = await db.collection(c).get();
  out[c] = Object.fromEntries(snap.docs.map((d) => [d.id, conv(d.data())]));
  console.log(c, snap.size);
}
mkdirSync("backups", { recursive: true });
const day = new Date().toISOString().slice(0, 10);
writeFileSync(`backups/${day}.json`, JSON.stringify(out, null, 1));
writeFileSync("backups/latest.json", JSON.stringify(out, null, 1));

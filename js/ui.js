// 공통 UI 도우미
import { MEMBERS } from "./config.js?v=20261215e";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const cIdx = (name) => Math.max(0, MEMBERS.indexOf(name)) % 4;
export const ava = (name, size = 42) => `<span class="ava c${cIdx(name)}" style="width:${size}px;height:${size}px;font-size:${Math.round(size / 2.6)}px">${esc((name || "?")[0])}</span>`;

export function toDate(ts) {
  if (!ts) return null;
  if (typeof ts.toDate === "function") return ts.toDate();
  if (typeof ts === "number" || typeof ts === "string") return new Date(ts);
  if (ts.seconds) return new Date(ts.seconds * 1000);
  return null;
}
export function fmt(ts, withTime = false) {
  const d = toDate(ts);
  if (!d) return "";
  const p = (n) => String(n).padStart(2, "0");
  const base = `${d.getMonth() + 1}/${d.getDate()}`;
  return withTime ? `${d.getFullYear() % 100}.${base} ${p(d.getHours())}:${p(d.getMinutes())}` : base;
}

let toastTimer;
export function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), Math.max(2600, msg.length * 90));
}

export function openModal(html) {
  document.getElementById("modal-root").innerHTML = `<div class="scrim" data-act="modal-scrim"><div class="dlg" role="dialog" aria-modal="true">${html}</div></div>`;
  restoreDrafts(document.getElementById("modal-root"));
  const first = document.querySelector("#modal-root input, #modal-root textarea, #modal-root button");
  first?.focus();
}
export function closeModal() { document.getElementById("modal-root").innerHTML = ""; }

export function confirmBox(title, body, okLabel = "지우기") {
  return new Promise((resolve) => {
    openModal(`<h2>${esc(title)}</h2><p class="muted">${esc(body)}</p>
      <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn" id="cf-no">취소</button><button class="btn primary" id="cf-yes">${esc(okLabel)}</button></div>`);
    document.getElementById("cf-no").onclick = () => { closeModal(); resolve(false); };
    document.getElementById("cf-yes").onclick = () => { closeModal(); resolve(true); };
  });
}

// 트리 + 붉은 말 + 붉은 양
export function scene(w = 520) {
  const h = Math.round(w * 0.75);
  return `<svg viewBox="0 0 560 420" width="${w}" height="${h}" style="max-width:100%;height:auto;display:block" role="img" aria-label="별 장식 트리 왼쪽에 목도리를 한 붉은 말, 오른쪽에 산타 모자를 쓴 붉은 양">
<g fill="#fff" opacity="0.85"><circle cx="40" cy="40" r="3"/><circle cx="120" cy="90" r="2"/><circle cx="470" cy="50" r="3"/><circle cx="520" cy="130" r="2"/><circle cx="80" cy="170" r="2"/><circle cx="400" cy="110" r="2"/><circle cx="200" cy="30" r="2"/><circle cx="350" cy="20" r="3"/></g>
<rect x="0" y="380" width="560" height="40" fill="#FFF5F0"/><ellipse cx="280" cy="382" rx="280" ry="14" fill="#FFF5F0"/>
<rect x="266" y="330" width="28" height="50" rx="4" fill="#7A4A2E"/>
<polygon points="280,60 370,170 190,170" fill="#2F7D5B"/><polygon points="280,120 400,250 160,250" fill="#2A6F51"/><polygon points="280,190 430,340 130,340" fill="#245F46"/>
<polygon points="280,36 287,52 304,53 291,64 295,81 280,72 265,81 269,64 256,53 273,52" fill="#F5B83D"/>
<path d="M210 160 Q280 190 350 160" stroke="#E9D5FF" stroke-width="3" fill="none"/><path d="M185 240 Q280 280 375 240" stroke="#E9D5FF" stroke-width="3" fill="none"/><path d="M160 325 Q280 365 400 325" stroke="#E9D5FF" stroke-width="3" fill="none"/>
<g><circle cx="245" cy="140" r="11" fill="#EF4136"/><circle cx="315" cy="150" r="11" fill="#A78BFA"/><circle cx="220" cy="225" r="12" fill="#FF6B4A"/><circle cx="290" cy="215" r="12" fill="#EF4136"/><circle cx="345" cy="232" r="12" fill="#E9D5FF"/><circle cx="190" cy="310" r="12" fill="#A78BFA"/><circle cx="260" cy="300" r="12" fill="#F5B83D"/><circle cx="330" cy="315" r="12" fill="#EF4136"/><circle cx="385" cy="300" r="12" fill="#FF6B4A"/></g>
<rect x="300" y="350" width="44" height="34" rx="4" fill="#EF4136"/><rect x="319" y="350" width="6" height="34" fill="#FFF5F0"/><rect x="222" y="358" width="36" height="26" rx="4" fill="#A78BFA"/><rect x="237" y="358" width="6" height="26" fill="#FFF5F0"/>
<g><path d="M40 318 Q22 300 30 280" stroke="#B3261E" stroke-width="10" stroke-linecap="round" fill="none"/><ellipse cx="90" cy="320" rx="56" ry="34" fill="#EF4136"/>
<rect x="52" y="340" width="12" height="42" rx="6" fill="#D63A2F"/><rect x="72" y="344" width="12" height="38" rx="6" fill="#EF4136"/><rect x="104" y="344" width="12" height="38" rx="6" fill="#EF4136"/><rect x="124" y="340" width="12" height="42" rx="6" fill="#D63A2F"/>
<polygon points="118,300 150,240 172,252 140,318" fill="#EF4136"/><ellipse cx="168" cy="250" rx="30" ry="20" transform="rotate(25 168 250)" fill="#EF4136"/><polygon points="150,228 156,208 164,232" fill="#EF4136"/>
<path d="M150 232 Q128 260 120 300" stroke="#8E1F18" stroke-width="10" stroke-linecap="round" fill="none"/><circle cx="166" cy="244" r="4" fill="#2B1E4F"/>
<path d="M126 296 Q146 300 160 286" stroke="#6B46C1" stroke-width="10" stroke-linecap="round" fill="none"/><rect x="146" y="290" width="10" height="26" rx="4" fill="#6B46C1"/></g>
<g><rect x="430" y="340" width="11" height="40" rx="5" fill="#5A2A27"/><rect x="450" y="344" width="11" height="36" rx="5" fill="#5A2A27"/><rect x="484" y="344" width="11" height="36" rx="5" fill="#5A2A27"/><rect x="502" y="340" width="11" height="40" rx="5" fill="#5A2A27"/>
<g fill="#F9C9C2"><circle cx="440" cy="320" r="24"/><circle cx="470" cy="306" r="26"/><circle cx="500" cy="320" r="24"/><circle cx="455" cy="340" r="22"/><circle cx="488" cy="340" r="22"/></g>
<ellipse cx="524" cy="296" rx="22" ry="26" fill="#7A3B35"/><ellipse cx="502" cy="290" rx="12" ry="6" fill="#7A3B35"/><circle cx="518" cy="292" r="3.5" fill="#fff"/><circle cx="532" cy="292" r="3.5" fill="#fff"/>
<polygon points="504,276 546,276 534,238" fill="#EF4136"/><rect x="500" y="272" width="50" height="10" rx="5" fill="#fff"/><circle cx="534" cy="236" r="7" fill="#fff"/></g>
</svg>`;
}

// 공백/쉼표/샵으로 구분된 태그 문자열 → 배열
export const parseTags = (s) => String(s || "").split(/[\s,]+/).map((t) => t.replace(/^#/, "").trim()).filter(Boolean).slice(0, 8);

// ---------- 임시저장 ----------
// 쓰는 동안 이 휴대폰/브라우저에 글을 보관해요. 저장에 성공하면 지워요.
const DKEY = "gitdraft:";
function draftCtx(el) {
  const m = el.closest("#modal-root");
  if (m) { const b = m.querySelector('[data-act$="-save"]'); return "M|" + (b ? JSON.stringify(b.dataset) : ""); }
  return "P|" + location.hash;
}
function fieldKey(el) {
  if (!/^(INPUT|TEXTAREA)$/.test(el.tagName) || el.type === "file" || el.type === "hidden") return null;
  const k = el.id || el.dataset.label || el.name; if (!k) return null;
  const g = el.closest("[data-goal]");
  return DKEY + draftCtx(el) + "|" + (g ? g.dataset.goal + "|" : "") + k;
}
function ls(fn) { try { return fn(window.localStorage); } catch { return null; } }
export function initDrafts() {
  document.addEventListener("input", (e) => {
    const t = e.target, mx = +t.getAttribute?.("maxlength");
    if (mx && t.value.length >= mx) toast(`${mx.toLocaleString()}자까지 쓸 수 있어요. 더 길면 나눠서 올려주세요.`);
    const k = fieldKey(e.target); if (!k) return;
    const v = e.target.value; ls((s) => (v.trim() ? s.setItem(k, v) : s.removeItem(k)));
  });
}
export function restoreDrafts(root) {
  if (!root) return;
  root.querySelectorAll("input,textarea").forEach((el) => {
    const k = fieldKey(el); if (!k) return;
    const v = ls((s) => s.getItem(k));
    if (v && v !== el.value) { el.value = v; el.classList.add("restored"); }
  });
}
export function clearDrafts(root) {
  if (!root) return;
  root.querySelectorAll("input,textarea").forEach((el) => { const k = fieldKey(el); if (k) ls((s) => s.removeItem(k)); });
}
export function saveErrorMessage(e) {
  const c = (e && (e.code || "")) + "";
  if (!navigator.onLine || /unavailable|deadline|network/.test(c)) return "인터넷 연결이 끊겨 저장하지 못했어요. 쓴 글은 그대로 있으니 잠시 후 다시 눌러주세요.";
  if (/unauthenticated/.test(c) || /로그인/.test(e?.message || "")) return "로그인이 풀렸어요. 새로고침 후 다시 로그인해 주세요. 쓴 글은 이 기기에 임시저장돼 있어요.";
  if (/permission/.test(c)) return "저장 권한이 없어요(이름 연결 확인 필요). 쓴 글은 임시저장돼 있어요. 나윤에게 알려주세요.";
  return "저장하지 못했어요(" + (c || "오류") + "). 쓴 글은 그대로 있어요. 다시 눌러주세요.";
}

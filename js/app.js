// 앱 시작: 저장소 고르기 → 화면 그리기 → 클릭 처리
import * as CFG from "./config.js?v=20261215d";
import { esc, toast, openModal, closeModal, initDrafts, restoreDrafts } from "./ui.js?v=20261215d";
initDrafts();
import { commonActions, eventActive, UI } from "./views/common.js?v=20261215d";
import * as Letters from "./views/letters.js?v=20261215d";
import * as Timeline from "./views/timeline.js?v=20261215d";
import * as Member from "./views/member.js?v=20261215d";
import * as Admin from "./views/admin.js?v=20261215d";

const demo = new URLSearchParams(location.search).has("demo") || window.__DEMO__ === true;
const appEl = document.getElementById("app");
let be, ctx;

async function boot() {
  try {
    if (demo) {
      const { createDemoBackend } = await import("./backend-demo.js?v=20261215d");
      be = createDemoBackend({ seed: window.__SEED__ || (await fetch("seed-demo.json").then((r) => r.json()).catch(() => null)), ADMIN_EMAIL: CFG.ADMIN_EMAIL });
    } else {
      const { createFirebaseBackend } = await import("./backend-firebase.js?v=20261215d");
      be = await createFirebaseBackend(CFG);
    }
  } catch (e) {
    console.error(e);
    appEl.innerHTML = `<div class="boot">연결하지 못했어요. 새로고침해 주세요.<br><small>${esc(e.message)}</small></div>`;
    return;
  }
  ctx = {
    be, get S() { return viewState(); }, get me() { return be.user; },
    rerender, openLink, go: (h) => (location.hash = h)
  };
  be.init(() => rerender());
  window.addEventListener("hashchange", () => { UI.menu = false; UI.tag = null; rerender(true); window.scrollTo(0, 0); });
}

// 테스트 이름이 쓴 글은 관리자와 테스트 계정에게만 보여요
const TEST = CFG.TEST_NAME;
let vsCache = { src: null, out: null };
function realias(m) { for (const v of Object.values(m)) if (v.key && !m[v.key]) Object.defineProperty(m, v.key, { value: v, enumerable: false, configurable: true }); return m; }
function viewState() {
  const s = be.state, u = be.user;
  if (u?.isAdmin || u?.name === TEST) return s;
  const key = [s.entries, s.letters, s.comments, s.reactions, s.members];
  if (vsCache.src && key.every((k, i) => k === vsCache.src[i])) return vsCache.out;
  const keep = (m, f) => Object.fromEntries(Object.entries(m || {}).filter(([, v]) => !f(v)));
  const out = Object.assign(Object.create(Object.getPrototypeOf(s)), s, {
    entries: realias(keep(s.entries, (v) => v.author === TEST)),
    letters: keep(s.letters, (v) => v.from === TEST || v.to === TEST),
    comments: keep(s.comments, (v) => v.author === TEST),
    reactions: keep(s.reactions, (v) => v.author === TEST),
  });
  vsCache = { src: key, out };
  return out;
}

// 입력 중엔 다시 그리지 않아요 (쓰던 글이 날아가지 않게)
let pending = false;
function typing() { const a = document.activeElement; return a && appEl.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== "file"; }
appEl.addEventListener("focusout", () => setTimeout(() => { if (pending && !typing()) rerender(true); }, 0));

function route() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (!parts.length) return eventActive(be.state) ? ["letters", []] : ["timeline", ["2026", "Q1"]];
  return [parts[0], parts.slice(1)];
}

let linkShown = false;
function rerender(force) {
  if (!force && typing()) { pending = true; return; }
  pending = false;
  if (!be.state.ready) return;
  const [name, args] = route();
  const view = { letters: Letters, timeline: Timeline, m: Member, admin: Admin }[name] || Letters;
  const y = window.scrollY;
  appEl.innerHTML = view.render(ctx, args);
  restoreDrafts(appEl);
  window.scrollTo(0, y);
  ctx.actions = { ...commonActions(ctx), ...(view.actions ? view.actions(ctx) : {}) };
  // 처음 로그인했는데 이름 연결 전이면 한 번 물어봐요
  if (be.user?.linkLoaded && !be.user.name && !linkShown && !document.querySelector("#modal-root .dlg")) { linkShown = true; openLink(); }
}

function openLink() {
  const u = be.user; if (!u) return;
  const M = be.state.members;
  const guess = CFG.MEMBERS.find((n) => u.displayName && u.displayName.includes(n));
  const sel = { v: guess && !M[guess]?.linkedUid ? guess : null };
  const draw = () => {
    openModal(`<div class="small muted">${esc(u.email || "")}로 로그인했어요</div>
      <h2 id="lt">걸스인텍 2024 운영진 중 누구신가요?</h2>
      <p class="muted" style="margin:0">한 번만 연결하면, 관리자가 옮겨둔 2026년 기록까지 내 이름의 모든 기록을 직접 수정하고 추가할 수 있어요.</p>
      <div class="names">${CFG.MEMBERS.map((n) => {
        const taken = !!M[n]?.linkedUid;
        return `<button ${taken ? "disabled" : ""} class="${sel.v === n ? "on" : ""}" data-n="${esc(n)}" aria-pressed="${sel.v === n}">${esc(n)}${taken ? `<span style="display:block;font-size:11px">연결됨</span>` : ""}</button>`;
      }).join("")}</div>${M[TEST] ? `<div class="names" style="margin-top:8px">${[TEST].map((n) => { const taken = !!M[n]?.linkedUid; return `<button ${taken ? "disabled" : ""} class="${sel.v === n ? "on" : ""}" data-n="${esc(n)}" aria-pressed="${sel.v === n}" style="border-style:dashed">${esc(n)}<span style="display:block;font-size:11px">${taken ? "연결됨" : "확인용"}</span></button>`; }).join("")}</div>` : ""}
      <p class="small muted">"연결됨"은 이미 다른 구글 계정과 연결된 이름이에요. 잘못 골랐다면 관리자에게 알려주세요.</p>
      ${Object.keys(M).length ? "" : `<p class="small" style="color:var(--red-ink)">아직 관리자가 명단을 만들기 전이에요.</p>`}
      <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" id="lk-later">나중에</button><button class="btn primary big" id="lk-go" ${sel.v ? "" : "disabled"}>${sel.v ? esc(sel.v) + "(으)로 시작하기" : "이름을 골라주세요"}</button></div>`);
    document.querySelectorAll(".names button:not([disabled])").forEach((b) => (b.onclick = () => { sel.v = b.dataset.n; draw(); }));
    document.getElementById("lk-later").onclick = closeModal;
    document.getElementById("lk-go").onclick = async () => {
      if (!sel.v) return;
      try { await be.link(sel.v); closeModal(); toast(`${sel.v}님, 반가워요!`); rerender(true); }
      catch (e) { toast(e.message || "연결하지 못했어요"); }
    };
  };
  draw();
}

// 로그인: 휴대폰은 구글 공식 버튼, 컴퓨터는 팝업 (팝업이 막히면 공식 버튼으로)
const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
async function login() {
  if (be.mode === "demo") return be.signIn();
  if (mobile && CFG.GOOGLE_CLIENT_ID) return googleButton();
  try { await be.signIn(); }
  catch (e) {
    console.error(e);
    if (CFG.GOOGLE_CLIENT_ID) return googleButton();
    toast(e.code === "auth/popup-blocked" ? "팝업이 막혔어요. 브라우저 설정에서 팝업을 허용해 주세요." : "로그인하지 못했어요: " + (e.code || e.message));
  }
}
let gisLoading;
function loadGis() {
  gisLoading ||= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  return gisLoading;
}
async function googleButton() {
  openModal(`<h2>구글로 로그인</h2><p class="muted" style="margin:0 0 16px">아래 구글 버튼을 눌러 계정을 골라주세요.</p><div id="gbtn" style="display:flex;justify-content:center;min-height:50px"><span class="muted small">불러오는 중…</span></div>
    <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn" data-act="modal-close">닫기</button></div>`);
  try {
    await loadGis();
    google.accounts.id.initialize({
      client_id: CFG.GOOGLE_CLIENT_ID, ux_mode: "popup", auto_select: false, itp_support: true,
      callback: async ({ credential }) => {
        try { await be.signInWithIdToken(credential); closeModal(); }
        catch (e) { console.error(e); toast("로그인하지 못했어요: " + (e.code || e.message)); }
      }
    });
    const el = document.getElementById("gbtn"); el.innerHTML = "";
    google.accounts.id.renderButton(el, { theme: "filled_blue", size: "large", shape: "pill", text: "signin_with", locale: "ko", width: 280 });
  } catch (e) {
    document.getElementById("gbtn").innerHTML = `<span class="small" style="color:var(--red-ink)">구글 로그인 버튼을 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.</span>`;
  }
}

// 클릭 한 곳에서 처리
document.addEventListener("click", async (ev) => {
  const el = ev.target.closest("[data-act]");
  if (!el) { if (UI.menu && !ev.target.closest(".menu-wrap")) { UI.menu = false; rerender(true); } return; }
  const act = el.dataset.act;
  if (act === "modal-scrim") { if (ev.target === el) closeModal(); return; }
  if (act === "modal-close") { closeModal(); return; }
  if (act === "login") { ev.preventDefault(); login(); return; }
  if (act === "logout") { UI.menu = false; linkShown = false; await be.signOut(); toast("로그아웃했어요"); return; }
  if (act === "menu") { UI.menu = !UI.menu; rerender(true); return; }
  if (act === "menu-close") { UI.menu = false; return; }
  if (act === "open-link") { UI.menu = false; rerender(true); openLink(); return; }
  const fn = ctx?.actions?.[act];
  if (fn) fn(el, ev);
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeModal(); if (UI.menu) { UI.menu = false; rerender(true); } } });

boot();

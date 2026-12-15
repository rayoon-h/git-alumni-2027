// ② 연말 랜딩 · 할 일 체크리스트 + 어워즈 + 운영진 우체통
import { esc, scene } from "../ui.js?v=20261215b";
import { AWARDS } from "../config.js?v=20261215b";
import { header, todo, letterNote, letterComposer, eventActive, UI } from "./common.js?v=20261215b";

const AW = [["#FFE3DE", "#C8261C"], ["#EDE4FF", "#4C2F96"], ["#FFF1D6", "#7A4A06"], ["#E2F3EA", "#1E5A40"]];

function task(no, title, sub, btn, href, done, now) {
  const badge = done
    ? `<span class="ava" style="width:32px;height:32px;background:#2F7D5B;color:#fff;font-size:14px">✓</span>`
    : `<span class="ava" style="width:32px;height:32px;font-size:14px;${now ? "background:var(--red);color:#fff" : "background:#F3F0F7;color:#52525B"}">${no}</span>`;
  if (now && !done) {
    return `<li style="display:flex;flex-direction:column;gap:12px;padding:16px;margin:8px 0;border-radius:16px;background:var(--cream);border:2px solid var(--red)">
      <div class="row" style="gap:12px">${badge}<div><div style="font-weight:900;font-size:17px">${title}</div><div class="small muted">${sub}</div></div></div>
      ${btn}</li>`;
  }
  return `<li class="row" style="gap:12px;padding:14px 4px;border-bottom:1px solid var(--line)">${badge}<div style="flex:1;min-width:0"><div style="font-weight:700;${done ? "text-decoration:line-through;color:var(--muted)" : ""}">${title}</div><div class="small muted">${sub}</div></div>${btn}</li>`;
}

export function render(ctx) {
  const { S, me } = ctx;
  const td = todo(ctx);
  const nextIdx = td.t.findIndex((x) => !x);
  const big = (label, act, href) => href
    ? `<a class="btn primary" style="height:52px;font-size:16px" href="${href}" data-act="${act}">${label}</a>`
    : `<button class="btn primary" style="height:52px;font-size:16px" data-act="${act}">${label}</button>`;
  const small = (label, act, href) => `<a class="btn small" style="flex:none" href="${href}" data-act="${act}">${label} →</a>`;
  const myPage = me?.name ? `#/m/${encodeURIComponent(me.name)}` : "#/letters";
  const btn = (i, label, act, href) => (i === nextIdx ? big(label, act, href) : small(label, act, href));

  let checklist;
  if (!me || !me.name) {
    checklist = `<div class="card" style="flex:0 1 400px;min-width:300px;margin-top:20px">
      <div style="font-size:18px;font-weight:900">연말 할 일 3가지</div>
      <ol style="margin:12px 0 16px;padding-left:20px;line-height:2">
        <li>모두에게 편지 보내기</li><li>나의 2026 돌아보고 2027 계획 세우기</li><li>둘러보기</li></ol>
      <button class="btn primary" style="width:100%;height:54px;font-size:16px" data-act="${me ? "open-link" : "login"}">${me ? "이름 연결하고 시작하기" : "구글로 로그인하고 시작하기"}</button>
      <p class="small muted" style="margin:10px 0 0">로그인하지 않아도 모든 글을 볼 수 있어요. 쓰기만 로그인이 필요해요.</p></div>`;
  } else {
    checklist = `<div class="card" style="flex:0 1 400px;min-width:300px;margin-top:20px;padding-bottom:12px">
      <div class="row" style="justify-content:space-between"><div style="font-size:18px;font-weight:900">${esc(me.name)}님의 연말 할 일</div><div style="font-weight:700;color:var(--red-ink)">${td.done} / 3</div></div>
      <div style="height:8px;border-radius:4px;background:#F3F0F7;margin:12px 0 6px"><div style="width:${Math.max(6, td.done * 33.4)}%;height:8px;border-radius:4px;background:var(--red)"></div></div>
      <ol style="list-style:none;margin:0;padding:0">
        ${task(1, "모두에게 편지 보내기", "올해 고마웠던 순간을 운영진에게", btn(0, "편지 쓰기", "goto-compose", "#mailbox"), "", td.t[0], nextIdx === 0)}
        ${task(2, "나의 2026 돌아보고 2027 계획 세우기", "내 페이지에서 1월의 나에게 답장 + 새해 목표", btn(1, "내 페이지", "", myPage), "", td.t[1], nextIdx === 1)}
        ${task(3, "둘러보기", "1분기부터 모두의 한 해 따라가기", btn(2, "타임라인", "visit-tl", "#/timeline/2026/Q1"), "", td.t[2], nextIdx === 2)}
      </ol>
      <p class="small muted" style="margin:10px 0 6px">${td.done === 3 ? "모두 끝냈어요! 양의 해에도 잘 부탁해요." : "순서대로 하지 않아도 돼요. 위쪽 \"연말 할 일\"에서 언제든 다시 열 수 있어요."}</p></div>`;
  }

  const awards = AWARDS.map(([t, w, d], i) => `<div class="card" style="padding:18px 20px;display:flex;flex-direction:column;gap:6px">
    <span class="badge" style="align-self:flex-start;background:${AW[i % 4][0]};color:${AW[i % 4][1]}">${esc(t)}</span>
    <div style="font-size:20px;font-weight:900;line-height:1.35">${esc(w)}</div><div class="small muted">${esc(d)}</div></div>`).join("");

  const letters = Object.values(S.letters).sort((a, b) => ts(b.createdAt) - ts(a.createdAt));
  const tabs = { ALL: letters.filter((l) => l.to === "ALL"), ME: me?.name ? letters.filter((l) => l.to === me.name) : [], SENT: me?.name ? letters.filter((l) => l.from === me.name) : [] };
  const tab = UI.mailTab in tabs ? UI.mailTab : "ALL";
  const tabBtn = (k, label, big) => `<button role="tab" aria-selected="${tab === k}" data-act="mail-tab" data-k="${k}" class="chip ${tab === k ? "on" : ""}" style="${big ? "min-height:48px;padding:0 20px;font-size:16px" : "min-height:40px"}">${label} · ${tabs[k].length}</button>`;
  const active = eventActive(S);

  return `<section class="hero">${header(ctx, "letters")}
    <div class="wrap"><div style="display:flex;flex-wrap:wrap;align-items:flex-start;gap:32px;padding:12px 0 40px">
      <div style="flex:1 1 520px">
        <div style="font-size:15px;color:#E9D5FF">${active ? "2026의 마지막 해넘이 · 12/15 – 1/31" : "2026 아카이브 · 연말 우체통"}</div>
        <h1 style="margin:14px 0 6px;font-size:52px;font-weight:900">고마웠어, 붉은 말</h1>
        <h2 style="margin:0 0 16px;font-size:52px;font-weight:900;color:#FFD3C8">어서 와, 붉은 양</h2>
        <p style="margin:0 0 8px;font-size:17px;color:#F5F0FF">세 번 모여 25개의 회고를 남겼어요.<br>편지 한 장 보내고, 연간회고 마지막 단계에서 2027 목표 1~3개를 함께 적어요.</p>
        <div style="display:flex;justify-content:center">${scene(520)}</div>
      </div>${checklist}</div></div></section>

  <section class="wrap" style="padding-top:36px">
    <div class="h-sec"><h2>2026 붉은 말 어워즈</h2><span class="small muted">회고 기록으로 뽑았어요 · 운영진 16명 모두</span></div>
    <div class="grid g220">${awards}</div></section>

  <section class="wrap" id="mailbox" style="padding:40px 24px 64px">
    <div class="h-sec"><h2>운영진 우체통</h2><div role="tablist" class="row" style="flex-wrap:wrap">${tabBtn("ALL", "운영진 모두에게", true)}${me?.name ? tabBtn("ME", "나에게 온 편지") + tabBtn("SENT", "내가 보낸 편지") : ""}</div></div>
    <div class="grid g260">${letterComposer(ctx)}${tabs[tab].map((l) => letterNote(ctx, l)).join("") || ""}</div>
    ${tabs[tab].length ? "" : `<p class="muted">아직 편지가 없어요. 첫 편지를 남겨주세요.</p>`}
  </section>`;
}
const ts = (t) => (t?.toMillis ? t.toMillis() : typeof t === "number" ? t : t?.seconds ? t.seconds * 1000 : Date.now());

export function actions(ctx) {
  return {
    "mail-tab": (el) => { UI.mailTab = el.dataset.k; ctx.rerender(true); },
    "goto-compose": (el, ev) => { ev.preventDefault(); const t = document.getElementById("lc-text"); t?.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => t?.focus(), 400); },
    "visit-tl": () => { try { localStorage.setItem("visitedTimeline", "1"); } catch {} }
  };
}

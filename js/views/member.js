// ③ 멤버별 페이지 (내 이름이면 = 내 페이지): 2026 기록 → 연말회고 → 2027 → 방명록
import { esc, ava, fmt, toast, parseTags, clearDrafts, saveErrorMessage } from "../ui.js?v=20261215e";
import { MEMBERS, PERIODS, TEST_NAME } from "../config.js?v=20261215e";
import { header, entryCard, sectionsHtml, reactionBar, letterNote, letterComposer } from "./common.js?v=20261215e";

const STATUS = ["이뤘어", "반쯤", "내년에"];
const PROMPTS = ["무엇이 어려웠는지", "어떻게 지켰는지", "올해 배운 것 한 줄"];

function dotsFor(S, n) {
  return ["Q1", "Q2", "Q4"].map((p) => (S.entries[`2026_${p}_${n}`] ? "●" : "○")).join("");
}

export function render(ctx, [rawName]) {
  const { S, me } = ctx;
  const name = decodeURIComponent(rawName || "");
  if (!MEMBERS.includes(name) && !(name === TEST_NAME && S.members[TEST_NAME])) return `<section class="band">${header(ctx, "member")}</section><main class="wrap" style="padding:48px 24px"><p>명단에 없는 이름이에요.</p></main>`;
  const own = me?.name === name;
  const canEdit = own || me?.isAdmin;

  const side = `<nav class="side" aria-label="운영진 가나다순"><div class="small muted lead" style="padding:6px 10px">운영진 16 · 가나다순<br><span style="font-size:12px">● 1·2·4분기 참여</span></div>
    ${[...MEMBERS, ...((me?.isAdmin || me?.name === TEST_NAME) && S.members[TEST_NAME] ? [TEST_NAME] : [])].map((n) => `<a href="#/m/${encodeURIComponent(n)}" class="${n === name ? "on" : ""}" ${n === name ? 'aria-current="page"' : ""}><span>${esc(n)}${me?.name === n ? " · 나" : ""}</span><span style="font-size:12px">${dotsFor(S, n)}</span></a>`).join("")}</nav>`;

  const ch = (n, title, sub, color, id) => `<div class="chapter" id="${id}"><span class="n" style="background:${color}">${n}</span><div><h2>${title}</h2><div class="small muted">${sub}</div></div></div>`;
  const toc = [["ch1", "2026 나의 기록", "#EF4136"], ["ch2", "2026 연말회고", "#B9468F"], ["ch3", "2027 붉은 양의 해", "#FF7A52"], ["ch4", "방명록", "#6B46C1"]]
    .map(([id, t, c]) => `<button class="chip" data-act="scroll" data-id="${id}"><span style="width:10px;height:10px;border-radius:50%;background:${c}"></span>${t}</button>`).join("");

  // ① 2026 기록
  const rec = PERIODS.filter((p) => p.year === 2026 && p.period !== "ANNUAL").map((p) => {
    if (p.skip) return `<article class="card" style="border:2px dashed #E3B4AD;background:transparent"><b class="muted">${p.label}</b><div class="small muted">이 분기는 모두 쉬어갔어요</div></article>`;
    const e = S.entries[`2026_${p.period}_${name}`];
    if (e) return `<div><div class="small" style="font-weight:900;color:var(--red-ink);margin:0 0 6px 4px">${p.label} · ${esc(p.date)}</div>${entryCard(ctx, e)}</div>`;
    return canEdit
      ? `<article class="card" style="border:2px dashed var(--red);background:var(--cream);display:flex;flex-direction:column;gap:8px"><b style="color:var(--red-ink)">${p.label}</b><span class="small muted">${esc(p.date)} · 기록 없음</span><button class="btn small" style="align-self:flex-start;border-color:var(--red);color:var(--red-ink)" data-act="entry-add" data-year="2026" data-period="${p.period}">+ ${p.label} 기록 추가</button></article>`
      : `<article class="card" style="background:transparent;border:1px dashed var(--line)"><b class="muted">${p.label}</b><div class="small muted">기록 없음</div></article>`;
  }).join("");

  // ② 연말회고
  const q1 = S.entries[`2026_Q1_${name}`];
  const ann = S.entries[`annual_2026_${name}`] || null;
  const goals = (q1?.focus || "").split(/\s*[·,]\s*/).map((s) => s.replace(/키워드\s*/g, "").replace(/["“”]/g, "").trim()).filter(Boolean).slice(0, 4);
  if (!goals.length) goals.push("1월의 목표");
  const rep = ann?.replies || {};
  const saved = (t) => (t ? `<span class="status-ok">✓ ${fmt(t)} 올렸어요</span>` : `<span class="status-draft" style="color:#FFE3DE">아직 안 올렸어요</span>`);
  const letterCard = `<article class="card" style="flex:1 1 300px;display:flex;flex-direction:column">
    <div class="small muted" style="margin-bottom:8px">2026년 1월 12일, ${esc(name)}이(가) 쓴 편지</div>
    ${q1 ? `<p class="memo" style="margin:0;font-size:24px;line-height:1.4;color:#3A1512;white-space:pre-wrap">${esc(q1.sections?.[0]?.text || q1.focus)}</p>` : `<p class="muted">1분기 기록이 없어요.</p>`}
    ${q1 && canEdit ? `<div class="foot" style="margin-top:auto"><span class="small muted">1분기 모임 기록에서 가져왔어요</span><button class="btn small" data-act="entry-edit" data-id="${esc(q1.id)}">수정</button></div>` : ""}</article>`;
  const replyCard = canEdit
    ? `<article class="gradcard" style="flex:1.4 1 380px;display:flex;flex-direction:column;gap:10px" id="reply-form">
        <div class="small" style="color:#FFE3DE">2026년 12월의 ${esc(name)}이(가) 보내는 답장</div>
        ${goals.map((g, i) => { const r = rep[g] || {}; return `<div style="background:rgba(255,255,255,.12);border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:8px" data-goal="${esc(g)}">
          <div class="row" style="justify-content:space-between;flex-wrap:wrap"><b>${esc(g)}</b><span class="radio" role="radiogroup" aria-label="${esc(g)} 달성도">${STATUS.map((s) => `<button type="button" role="radio" aria-checked="${r.status === s}" class="${r.status === s ? "on" : ""}" data-act="radio" data-v="${s}">${s}</button>`).join("")}</span></div>
          <label class="sr" for="rp-${i}">${esc(g)} 답장</label><textarea class="ta" id="rp-${i}" rows="2" maxlength="3000" placeholder="${PROMPTS[i % 3]}">${esc(r.answer || "")}</textarea></div>`; }).join("")}
        <div class="foot" style="border-color:rgba(255,255,255,.2)">${saved(ann?.repliesAt)}<button class="btn" style="background:#fff;color:var(--purple-ink);border:0;font-weight:900" data-act="save-replies">${ann?.repliesAt ? "수정하기" : "업로드하기"}</button></div></article>`
    : `<article class="gradcard" style="flex:1.4 1 380px;display:flex;flex-direction:column;gap:10px"><div class="small" style="color:#FFE3DE">2026년 12월의 ${esc(name)}이(가) 보내는 답장</div>
        ${Object.keys(rep).length ? Object.entries(rep).map(([g, r]) => `<div style="background:rgba(255,255,255,.12);border-radius:14px;padding:12px 14px"><div class="row" style="justify-content:space-between"><b>${esc(g)}</b>${r.status ? `<span class="badge" style="background:#FFC9A8;color:#4A1D10">${esc(r.status)}</span>` : ""}</div><div class="memo" style="font-size:20px;white-space:pre-wrap">${esc(r.answer || "")}</div></div>`).join("") : `<p style="margin:0;color:#FFE3DE">아직 답장을 올리지 않았어요.</p>`}</article>`;
  const f = (k, label, ph, big) => canEdit
    ? `<label class="lbl" for="w-${k}">${label}</label>${big ? `<input class="inp" style="width:100%;height:50px;font-size:20px;font-weight:900;color:#B9468F" id="w-${k}" maxlength="30" value="${esc(ann?.[k] || "")}" placeholder="${ph}">` : `<textarea class="ta" id="w-${k}" rows="2" maxlength="3000" placeholder="${ph}">${esc(ann?.[k] || "")}</textarea>`}`
    : (ann?.[k] ? `<div class="lbl">${label}</div><div style="${big ? "font-size:26px;font-weight:900;color:#B9468F" : ""};white-space:pre-wrap">${esc(ann[k])}</div>` : "");
  const wrapCard = `<article class="card" id="wrap-form" style="margin-top:16px"><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:4px 20px">
      <div>${f("word", "올해의 한 단어", "다시 시작", true)}${f("highlight", "올해의 하이라이트", "가장 기억에 남는 순간")}</div>
      <div>${f("regret", "아쉬웠던 것", "내년의 나에게 넘길 숙제")}${f("recommend", "동료에게 추천", "책, 습관, 도구, 장소 무엇이든")}</div></div>
    ${canEdit ? `<div class="foot">${ann?.wrapAt ? `<span class="status-ok">✓ ${fmt(ann.wrapAt)} 올렸어요</span>` : `<span class="status-draft">작성 중 · 아직 안 올렸어요</span>`}<button class="btn save" data-act="save-wrap">${ann?.wrapAt ? "수정하기" : "업로드하기"}</button></div>` : (!ann ? `<p class="muted" style="margin:0">아직 올리지 않았어요.</p>` : "")}
    ${ann ? `<div style="margin-top:10px">${reactionBar(ctx, ann.id)}</div>` : ""}</article>`;

  // ③ 2027
  const gd = S.entries[`goals_2027_${name}`] || null;
  const gl = gd?.goals || [];
  const goalsCard = canEdit
    ? `<article class="card" id="goals-form" style="background:var(--coral);display:flex;flex-direction:column;gap:10px">
        ${[0, 1, 2].map((i) => `<div class="row"><span class="ava" style="width:30px;height:30px;background:var(--red);color:#fff;font-size:14px">${i + 1}</span><label class="sr" for="g-${i}">2027 목표 ${i + 1}</label><input class="inp" style="border-color:#F3C7C0" id="g-${i}" maxlength="200" value="${esc(gl[i]?.text || "")}" placeholder="2027 목표 ${i + 1}${i === 2 ? " (선택)" : ""}"></div>`).join("")}
        <label class="lbl" for="g-kw" style="color:#3A1512">키워드</label><input class="inp" id="g-kw" style="border-color:#F3C7C0" value="${esc((gd?.tags || []).map((t) => "#" + t).join(" "))}" placeholder="#건강 #AI #글로벌">
        <div class="foot">${gd ? `<span class="status-ok">✓ ${fmt(gd.updatedAt)} 올렸어요</span>` : `<span class="status-draft">아직 비어 있어요</span>`}<button class="btn save" data-act="save-goals">${gd ? "수정하기" : "업로드하기"}</button></div></article>`
    : (gl.filter((g) => g.text).length ? `<article class="card" style="background:var(--coral)"><ol style="margin:0;padding-left:20px;font-size:17px;line-height:1.9">${gl.filter((g) => g.text).map((g) => `<li>${esc(g.text)}</li>`).join("")}</ol>${(gd.tags || []).length ? `<div style="margin-top:8px">${gd.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join(" ")}</div>` : ""}<div style="margin-top:10px">${reactionBar(ctx, gd.id)}</div></article>` : `<article class="card"><p class="muted" style="margin:0">아직 2027 목표를 올리지 않았어요.</p></article>`);
  const checkins = PERIODS.filter((p) => p.year === 2027).map((p) => {
    const e = S.entries[`2027_${p.period}_${name}`];
    if (e) return entryCard(ctx, e);
    return `<div style="border:2px dashed #E8A79F;border-radius:14px;padding:12px;text-align:center;color:#8E1F18"><b>${p.label} 체크인</b><div class="small muted">${esc(p.date)}</div>${canEdit ? `<button class="btn small" style="margin-top:6px" data-act="entry-add" data-year="2027" data-period="${p.period}">+ 남기기</button>` : ""}</div>`;
  }).join("");

  // ④ 방명록
  const guest = Object.values(S.letters).filter((l) => l.to === name).sort((a, b) => (b.createdAt?.seconds || b.createdAt || 0) - (a.createdAt?.seconds || a.createdAt || 0));

  return `<section class="band">${header(ctx, "member")}
    <div class="wrap row" style="gap:16px;flex-wrap:wrap;justify-content:space-between">
      <div class="row" style="gap:16px">${ava(name, 72)}<div><h1 style="margin:0;font-size:38px;font-weight:900">${esc(name)}의 2026 → 2027</h1><div style="color:#FFE3DE">${own ? "내 페이지 · 내 기록은 모두 수정할 수 있어요" : "2024 운영진"}</div></div></div>
    </div></section>
  <div class="wrap" style="padding-top:28px;padding-bottom:64px;display:flex;flex-wrap:wrap;gap:28px;align-items:flex-start">
    ${side}
    <main style="flex:999 1 700px;min-width:0;display:flex;flex-direction:column;gap:40px">
      <div class="row" style="flex-wrap:wrap">${toc}</div>
      <section>${ch(1, "2026 붉은 말의 해 · 나의 기록", "분기 모임에서 남긴 이야기", "#EF4136", "ch1")}<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">${rec}</div></section>
      <section>${ch(2, "2026 연말회고", "1월의 나에게 답장하고, 올해를 한 단어로", "#B9468F", "ch2")}<div class="row" style="flex-wrap:wrap;gap:16px;align-items:stretch">${letterCard}${replyCard}</div>${wrapCard}</section>
      <section>${ch(3, "2027 붉은 양의 해", "새해 목표를 올리면 분기마다 체크인이 열려요", "#FF7A52", "ch3")}${goalsCard}<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-top:12px">${checkins}</div></section>
      <section>${ch(4, "방명록 · " + esc(name) + "에게 온 편지", "운영진이 남긴 편지가 쭉 쌓여요", "#6B46C1", "ch4")}
        <div class="grid g260">${!own ? letterComposer(ctx, name) : ""}${guest.map((l) => letterNote(ctx, l)).join("")}</div>${guest.length || !own ? "" : `<p class="muted">아직 받은 편지가 없어요.</p>`}</section>
    </main></div>`;
}

export function actions(ctx) {
  const { be } = ctx;
  const nameNow = () => decodeURIComponent(location.hash.split("/")[2] || "");
  const run = async (fn, ok, formId) => {
    const btn = document.activeElement?.tagName === "BUTTON" ? document.activeElement : null;
    if (run.busy) return; run.busy = true;
    try { await fn(); if (formId) clearDrafts(document.getElementById(formId)); toast(ok); }
    catch (e) { console.error(e); toast(saveErrorMessage(e)); }
    finally { run.busy = false; }
  };
  const base = (n, kind, year) => (ctx.S.entries[`${kind === "goals" ? "goals_2027" : "annual_2026"}_${n}`] ? {} : { author: n, kind, year });
  return {
    scroll: (el) => document.getElementById(el.dataset.id)?.scrollIntoView({ behavior: "smooth", block: "start" }),
    radio: (el) => { el.parentElement.querySelectorAll("button").forEach((b) => { b.classList.toggle("on", b === el); b.setAttribute("aria-checked", b === el); }); },
    "save-replies": () => {
      const n = nameNow(); const replies = {};
      document.querySelectorAll("#reply-form [data-goal]").forEach((d) => {
        replies[d.dataset.goal] = { status: d.querySelector(".radio .on")?.dataset.v || "", answer: d.querySelector("textarea").value.trim() };
      });
      document.activeElement?.blur();
      run(() => be.save("entries", ctx.S.entries[`annual_2026_${n}`]?.id || `annual_2026_${n}`, { ...base(n, "annual", 2026), replies, repliesAt: Date.now() }, ctx.S.entries[`annual_2026_${n}`] ? "update" : "create"), "답장을 올렸어요", "reply-form");
    },
    "save-wrap": () => {
      const n = nameNow(); const v = (k) => document.getElementById("w-" + k).value.trim();
      document.activeElement?.blur();
      run(() => be.save("entries", ctx.S.entries[`annual_2026_${n}`]?.id || `annual_2026_${n}`, { ...base(n, "annual", 2026), word: v("word"), highlight: v("highlight"), regret: v("regret"), recommend: v("recommend"), wrapAt: Date.now() }, ctx.S.entries[`annual_2026_${n}`] ? "update" : "create"), "올렸어요", "wrap-form");
    },
    "save-goals": () => {
      const n = nameNow();
      const old = ctx.S.entries[`goals_2027_${n}`]?.goals || [];
      const goals = [0, 1, 2].map((i) => ({ text: document.getElementById("g-" + i).value.trim(), pct: old[i]?.pct || 0 })).filter((g) => g.text);
      if (!goals.length) { toast("목표를 하나 이상 적어주세요"); return; }
      document.activeElement?.blur();
      run(() => be.save("entries", ctx.S.entries[`goals_2027_${n}`]?.id || `goals_2027_${n}`, { ...base(n, "goals", 2027), goals, tags: parseTags(document.getElementById("g-kw").value) }, ctx.S.entries[`goals_2027_${n}`] ? "update" : "create"), "2027 목표를 올렸어요", "goals-form");
    }
  };
}

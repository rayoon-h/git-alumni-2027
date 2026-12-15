// 여러 화면에서 같이 쓰는 조각: 헤더, 카드, 댓글, 반응, 편지, 수정 창
import { esc, ava, fmt, toast, openModal, closeModal, confirmBox, parseTags, clearDrafts, saveErrorMessage } from "../ui.js?v=20261215e";
import { MEMBERS, PERIODS, YEARS, REACTIONS, REACTION_LABEL, QUICK_COMMENTS, EVENT } from "../config.js?v=20261215e";

export const UI = { open: {}, editComment: null, tag: null, mailTab: "ALL" };

export function eventActive(S) {
  const s = S.settings || {};
  const now = Date.now();
  return now <= Date.parse(s.eventEnd || EVENT.end);
}

export function todo(ctx) {
  const { S, me } = ctx;
  if (!me?.name) return { done: 0, t: [false, false, false] };
  const t1 = Object.values(S.letters).some((l) => l.from === me.name);
  const t2 = !!(S.entries[`annual_2026_${me.name}`] || S.entries[`goals_2027_${me.name}`]);
  let t3 = false; try { t3 = localStorage.getItem("visitedTimeline") === "1"; } catch {}
  const t = [t1, t2, t3];
  return { done: t.filter(Boolean).length, t };
}

export function header(ctx, active) {
  const { me, S } = ctx;
  const myHref = me?.name ? `#/m/${encodeURIComponent(me.name)}` : `#/m/${encodeURIComponent(MEMBERS[0])}`;
  const tab = (key, label, href) => `<a class="tab ${active === key ? "on" : ""}" href="${href}">${label}</a>`;
  const td = todo(ctx);
  const pill = me?.name && eventActive(S)
    ? `<a class="todo-pill" href="#/letters" aria-label="연말 할 일 ${td.done}/3 완료"><span class="dots">${td.t.map((x) => `<i class="${x ? "on" : ""}"></i>`).join("")}</span>연말 할 일 ${td.done}/3</a>` : "";
  const right = !me
    ? `<button class="login-btn" data-act="login">구글로 로그인</button>`
    : `<div class="menu-wrap"><button class="avatar" data-act="menu" aria-haspopup="menu" aria-label="내 계정 메뉴">${esc((me.name || me.displayName || "나")[0])}</button>${UI.menu ? menu(ctx) : ""}</div>`;
  const kakao = /KAKAOTALK/i.test(navigator.userAgent)
    ? `<div class="kakao">카카오톡 안에서는 구글 로그인이 막혀요. 오른쪽 위 ⋮ → <b>다른 브라우저로 열기</b>를 눌러주세요.</div>` : "";
  return `${kakao}<header class="wrap hdr">
    <a class="logos" href="#/"><span class="pill red">Girls in Tech KOR</span><span style="color:#E9D5FF">×</span><span class="pill white">IWE</span></a>
    <nav class="nav" aria-label="주 메뉴">${tab("letters", eventActive(S) ? "연말 우체통" : "2026 연말 우체통", "#/letters")}${tab("timeline", "타임라인", "#/timeline")}${tab("member", "멤버", myHref)}${pill}${right}</nav>
  </header>`;
}

function menu(ctx) {
  const { me } = ctx;
  return `<div class="menu" role="menu">
    <div class="who">${ava(me.name || me.displayName, 40)}<div><b>${esc(me.name || "이름 연결 전")}</b><div class="small muted">${esc(me.email || "")}</div></div></div>
    ${me.name ? `<a role="menuitem" href="#/m/${encodeURIComponent(me.name)}" data-act="menu-close">내 페이지</a>` : `<button class="mi" role="menuitem" data-act="open-link">이름 연결하기</button>`}
    ${me.isAdmin ? `<a role="menuitem" href="#/admin" data-act="menu-close" style="color:var(--purple-ink)">관리자 모드</a>` : ""}
    <button class="mi" role="menuitem" data-act="logout" style="color:var(--sub);font-weight:500">로그아웃</button>
  </div>`;
}

// 타임라인 점 9개 (2026 → 2027)
export function yearBand(cur) {
  const nodes = PERIODS.map((p) => {
    const on = cur && p.year === cur.year && p.period === cur.period;
    const cls = ["node", on ? "on" : "", p.skip ? "skip" : "", p.year === 2027 && !on ? "future" : ""].join(" ");
    return `<a class="${cls}" href="#/timeline/${p.year}/${p.period}" ${on ? 'aria-current="page"' : ""}><span class="d"></span><span>${p.label}</span><small>${esc(p.skip ? "쉬어감" : p.date)}</small></a>`;
  }).join("");
  return `<div class="wrap" style="overflow-x:auto"><div class="tl">
    <div class="yr"><div class="small" style="color:#E9D5FF">${YEARS[2026].sub}</div><b>${YEARS[2026].title}</b></div>
    <div class="yr2"><div class="small" style="color:#FFE3DE">${YEARS[2027].sub}</div><b style="color:#FFE3DE">${YEARS[2027].title}</b></div>
    <nav class="nodes" aria-label="분기 이동">${nodes}</nav></div>
    <div class="small" style="color:#FFE3DE;margin-top:4px">점을 누르면 그 분기로 바로 가요</div></div>`;
}

// ---------- 반응 + 댓글 ----------
export function reactionBar(ctx, targetId, extraBtn = "") {
  const { S, me } = ctx;
  const rs = Object.values(S.reactions).filter((r) => r.targetId === targetId);
  const cm = Object.values(S.comments).filter((c) => c.targetId === targetId);
  const btns = REACTIONS.map((e) => {
    const n = rs.filter((r) => r.emoji === e).length;
    const mine = me?.name && rs.some((r) => r.emoji === e && r.author === me.name);
    if (!n && !me?.name) return "";
    return `<button class="r ${mine ? "on" : ""}" data-act="react" data-t="${esc(targetId)}" data-e="${e}" aria-pressed="${mine ? "true" : "false"}">${e}${REACTION_LABEL[e] && !n ? " " + REACTION_LABEL[e] : ""}${n ? " " + n : ""}</button>`;
  }).join("");
  const open = UI.open[targetId];
  const who = REACTIONS.map((e) => { const ns = rs.filter((r) => r.emoji === e).map((r) => r.author).sort((a, b) => a.localeCompare(b, "ko")); return ns.length ? `<span>${e} ${ns.map(esc).join(", ")}</span>` : ""; }).filter(Boolean).join("");
  return `<div class="rx">${btns}${extraBtn}<button class="cm" data-act="toggle-cm" data-t="${esc(targetId)}" aria-expanded="${open ? "true" : "false"}">댓글 ${cm.length} ${open ? "▴" : "▾"}</button></div>${who ? `<div class="rx-who">${who}</div>` : ""}${open ? comments(ctx, targetId, cm) : ""}`;
}

function comments(ctx, targetId, list) {
  const { me } = ctx;
  list.sort((a, b) => (fmtNum(a.createdAt) - fmtNum(b.createdAt)));
  const items = list.map((c) => {
    const mine = me?.name === c.author || me?.isAdmin;
    if (UI.editComment === c.id) {
      return `<div class="row" style="align-items:flex-start">${ava(c.author, 28)}<div style="flex:1"><label class="sr" for="ec-${c.id}">댓글 수정</label><textarea id="ec-${c.id}" maxlength="1000" class="ta" rows="2">${esc(c.text)}</textarea>
        <div class="row" style="justify-content:flex-end;margin-top:6px"><button class="btn small" data-act="cm-cancel">취소</button><button class="btn small save" data-act="cm-save" data-id="${c.id}">저장</button></div></div></div>`;
    }
    return `<div class="row" style="align-items:flex-start">${ava(c.author, 28)}<div class="bub" style="flex:1"><b>${esc(c.author)}</b> ${esc(c.text)}
      ${mine ? `<span class="acts"><button data-act="cm-edit" data-id="${c.id}">수정</button><button data-act="cm-del" data-id="${c.id}">삭제</button></span>` : ""}</div></div>`;
  }).join("");
  const form = me?.name
    ? `<div class="row" style="flex-wrap:wrap">${QUICK_COMMENTS.map((q) => `<button class="btn small" style="background:var(--lav);border:0" data-act="cm-quick" data-t="${esc(targetId)}" data-x="${esc(q)}">${esc(q)}</button>`).join("")}</div>
       <div class="row"><label class="sr" for="cm-${esc(targetId)}">댓글</label><input class="inp" id="cm-${esc(targetId)}" placeholder="응원 한마디" maxlength="1000"><button class="btn small save" style="min-height:44px" data-act="cm-add" data-t="${esc(targetId)}">등록</button></div>`
    : `<div class="small muted">댓글은 로그인하고 이름을 연결하면 남길 수 있어요.</div>`;
  return `<div class="cmts">${items}${form}</div>`;
}
const fmtNum = (ts) => (ts?.toMillis ? ts.toMillis() : typeof ts === "number" ? ts : ts?.seconds ? ts.seconds * 1000 : Date.now());

// ---------- 분기 기록 카드 ----------
export function sectionsHtml(e) {
  return (e.sections || []).filter((s) => s.text).map((s, i, arr) =>
    `${arr.length > 1 ? `<div class="small" style="font-weight:700;color:var(--purple-ink);margin-top:${i ? 8 : 0}px">${esc(s.label)}</div>` : ""}<p style="margin:0;font-size:15px;line-height:1.7;white-space:pre-wrap">${esc(s.text)}</p>`).join("");
}
export function entryCard(ctx, e, opts = {}) {
  const { me } = ctx;
  const mine = me?.name && me.name === e.author;
  const canEdit = mine || me?.isAdmin;
  return `<article class="card ${mine ? "mine" : ""}">
    <div class="row" style="gap:10px;margin-bottom:8px">${ava(e.author)}<div style="flex:1;min-width:0"><div style="font-weight:900;font-size:17px">${esc(e.author)}${mine ? ` <span class="badge" style="background:var(--coral);color:var(--red-dark)">내 기록</span>` : ""}</div>${e.focus ? `<div class="small muted">${esc(e.focus)}</div>` : ""}</div>
    ${canEdit ? `<button class="btn small ${mine ? "" : "ghost"}" data-act="entry-edit" data-id="${esc(e.id)}">수정</button><button class="btn small ${mine ? "danger" : "ghost"}" data-act="entry-del" data-id="${esc(e.id)}">삭제</button>` : ""}</div>
    ${sectionsHtml(e)}
    ${(e.tags || []).length ? `<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px">${e.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join("")}</div>` : ""}
    ${opts.noReact ? "" : `<div style="margin-top:12px">${reactionBar(ctx, e.id)}</div>`}
  </article>`;
}

// 기록 추가/수정 창
export function openEntryEditor(ctx, { id, author, year, period }) {
  const e = id ? ctx.S.entries[id] : null;
  const p = PERIODS.find((x) => x.year === (e?.year ?? year) && x.period === (e?.period ?? period));
  const secs = e?.sections?.length ? e.sections : [{ label: year === 2027 ? "이번 분기 체크인" : `${p?.label || ""} 이야기`, text: "" }];
  openModal(`<h2>${e ? "기록 수정" : "기록 추가"}</h2><div class="muted small">${esc((e?.author ?? author))} · ${e?.year ?? year} ${esc(p?.label || "")}</div>
    <form id="entry-form">
      <label class="lbl" for="ef-focus">한 줄 요약 (키워드)</label><input class="inp" style="width:100%" id="ef-focus" value="${esc(e?.focus || "")}" maxlength="200" placeholder="운동 · 자기계발">
      ${secs.map((s, i) => `<label class="lbl" for="ef-s${i}">${esc(s.label)}</label><textarea class="ta" id="ef-s${i}" data-label="${esc(s.label)}" rows="4" maxlength="5000">${esc(s.text)}</textarea>`).join("")}
      <label class="lbl" for="ef-tags">해시태그</label><input class="inp" style="width:100%" id="ef-tags" value="${esc((e?.tags || []).map((t) => "#" + t).join(" "))}" placeholder="#건강 #AI">
      <div class="row" style="justify-content:flex-end;margin-top:18px"><button type="button" class="btn" data-act="modal-close">취소</button><button type="button" class="btn save" data-act="entry-save" data-id="${esc(id || "")}" data-author="${esc(e?.author ?? author)}" data-year="${e?.year ?? year}" data-period="${e?.period ?? period}">${e ? "수정하기" : "업로드하기"}</button></div>
    </form>`);
}

// ---------- 편지 ----------
export function letterNote(ctx, l) {
  const { me } = ctx;
  const mine = me?.name === l.from || me?.isAdmin;
  return `<div class="note n${(l.color ?? 0) % 4}">
    <div class="row" style="justify-content:space-between"><span class="to">To. ${esc(l.to === "ALL" ? "걸스인텍 운영진 분들" : l.to + "님")}</span><span class="small">${fmt(l.createdAt)}</span></div>
    <p class="memo">${esc(l.text)}</p>
    <div class="row" style="justify-content:space-between"><span class="small" style="font-weight:700">From. ${esc(l.from)}</span>
    ${mine ? `<span class="row" style="gap:4px"><button class="btn small ghost" data-act="letter-edit" data-id="${l.id}">수정</button><button class="btn small ghost" style="color:var(--red-ink)" data-act="letter-del" data-id="${l.id}">삭제</button></span>` : ""}</div>
    <div style="margin-top:8px">${reactionBar(ctx, l.id)}</div>
  </div>`;
}

export function letterComposer(ctx, presetTo = "ALL") {
  const { me } = ctx;
  const opts = [`<option value="ALL">걸스인텍 운영진 분들 (모두)</option>`, ...MEMBERS.filter((n) => n !== me?.name).map((n) => `<option value="${esc(n)}" ${presetTo === n ? "selected" : ""}>${esc(n)}</option>`)].join("");
  return `<div class="note" style="background:#fff;border:2px dashed var(--lav-mid);display:flex;flex-direction:column;gap:10px">
    <div class="row"><label for="lc-to" style="font-weight:700;color:var(--purple-ink)">To.</label><select id="lc-to" class="inp" style="font-weight:700">${opts}</select></div>
    <div class="row" style="gap:6px"><button class="chip ${presetTo === "ALL" ? "on" : ""}" data-act="lc-all">모두에게</button><button class="chip" style="border-style:dashed;color:var(--purple-ink)" data-act="lc-one">한 명에게 +</button></div>
    <label class="sr" for="lc-text">편지</label>
    <textarea id="lc-text" class="memo" rows="3" maxlength="5000" placeholder="여기에 바로 써도 돼요" style="border:0;background:repeating-linear-gradient(#fff 0 31px,#EDE4FF 31px 32px);font-size:21px;line-height:32px;resize:none"></textarea>
    <button class="btn primary" data-act="letter-send">편지 쓰기</button>
    <div class="small" style="color:var(--purple-ink);font-weight:700">편지는 무제한으로 작성 가능해요!</div>
    <div class="small muted" style="margin-top:-8px">한 명에게 보내면 그 사람 방명록에 쌓여요 · 모든 편지는 운영진 모두가 볼 수 있어요</div>
  </div>`;
}

// ---------- 공통 동작 ----------
export function commonActions(ctx) {
  const { be } = ctx;
  const need = () => {
    if (!ctx.me) { be.signIn().catch((e) => toast(e.message)); return false; }
    if (!ctx.me.name) { ctx.openLink(); return false; }
    return true;
  };
  // 성공했을 때만 입력창을 비우거나 창을 닫아요. 실패하면 쓴 글이 그대로 남아요.
  const run = async (fn, ok, done) => {
    try { await fn(); if (done) done(); if (ok) toast(ok); return true; }
    catch (e) { console.error(e); toast(saveErrorMessage(e)); return false; }
  };
  const busy = (el, on) => { if (el) { el.disabled = on; el.style.opacity = on ? 0.6 : ""; } };
  return {
    react: (el) => need() && run(() => be.toggleReaction(el.dataset.t, el.dataset.e)),
    "toggle-cm": (el) => { UI.open[el.dataset.t] = !UI.open[el.dataset.t]; ctx.rerender(true); },
    "cm-quick": (el) => need() && run(() => be.save("comments", null, { targetId: el.dataset.t, author: ctx.me.name, text: el.dataset.x }, "create"), "댓글을 남겼어요"),
    "cm-add": (el) => {
      if (!need()) return;
      const inp = document.getElementById("cm-" + el.dataset.t); const text = inp.value.trim(); if (!text) { toast("내용을 적어주세요"); return; }
      busy(el, true);
      run(() => be.save("comments", null, { targetId: el.dataset.t, author: ctx.me.name, text }, "create"), "댓글을 남겼어요",
        () => { clearDrafts(inp.parentElement); const i = document.getElementById("cm-" + el.dataset.t); if (i) { i.value = ""; i.blur(); } }).finally(() => busy(el, false));
    },
    "cm-edit": (el) => { UI.editComment = el.dataset.id; ctx.rerender(true); },
    "cm-cancel": () => { UI.editComment = null; ctx.rerender(true); },
    "cm-save": (el) => {
      const ta = document.getElementById("ec-" + el.dataset.id); const text = ta.value.trim(); if (!text) return;
      busy(el, true);
      run(() => be.save("comments", el.dataset.id, { text }, "update"), "수정했어요",
        () => { clearDrafts(ta.parentElement); UI.editComment = null; document.activeElement?.blur(); ctx.rerender(true); }).finally(() => busy(el, false));
    },
    "cm-del": async (el) => { if (await confirmBox("이 댓글을 지울까요?", "화면에서 사라지고 휴지통에 보관돼요. 관리자가 되살릴 수 있어요.")) run(() => be.hide("comments", el.dataset.id), "지웠어요"); },
    "entry-edit": (el) => openEntryEditor(ctx, { id: el.dataset.id }),
    "entry-add": (el) => need() && openEntryEditor(ctx, { author: ctx.me.name, year: +el.dataset.year, period: el.dataset.period }),
    "entry-del": async (el) => { if (await confirmBox("이 기록을 지울까요?", "화면에서 사라지고 휴지통에 보관돼요. 관리자가 되살릴 수 있어요.")) run(() => be.hide("entries", el.dataset.id), "지웠어요"); },
    "entry-save": (el) => {
      const f = document.getElementById("entry-form");
      const sections = [...f.querySelectorAll("textarea")].map((t) => ({ label: t.dataset.label, text: t.value.trim() }));
      if (!sections.some((s) => s.text)) { toast("내용을 적어주세요"); return; }
      const d = el.dataset;
      const patch = { focus: f.querySelector("#ef-focus").value.trim(), sections, tags: parseTags(f.querySelector("#ef-tags").value) };
      const id = d.id || `${d.year}_${d.period}_${d.author}`;
      if (!d.id) Object.assign(patch, { author: d.author, year: +d.year, period: d.period, kind: "quarter" });
      busy(el, true);
      run(() => be.save("entries", id, patch, d.id ? "update" : "create"), d.id ? "수정했어요" : "올렸어요",
        () => { clearDrafts(document.getElementById("modal-root")); closeModal(); }).finally(() => busy(el, false));
    },
    "lc-all": () => { document.getElementById("lc-to").value = "ALL"; },
    "lc-one": () => { const s = document.getElementById("lc-to"); s.focus(); if (s.value === "ALL") s.selectedIndex = 1; },
    "letter-send": (el) => {
      if (!need()) return;
      const text = document.getElementById("lc-text").value.trim(); if (!text) { toast("편지 내용을 적어주세요"); return; }
      const to = document.getElementById("lc-to").value;
      const ta = document.getElementById("lc-text");
      busy(el, true);
      run(() => be.save("letters", null, { from: ctx.me.name, to, text, color: Math.floor(Math.random() * 4) }, "create"), to === "ALL" ? "운영진 모두에게 보냈어요" : `${to}님에게 보냈어요`,
        () => { clearDrafts(ta.parentElement); const t = document.getElementById("lc-text"); if (t) { t.value = ""; t.classList.remove("restored"); } document.activeElement?.blur(); }).finally(() => busy(el, false));
    },
    "letter-edit": (el) => {
      const l = ctx.S.letters[el.dataset.id];
      openModal(`<h2>편지 수정</h2><div class="muted small">To. ${esc(l.to === "ALL" ? "운영진 모두" : l.to)}</div><label class="sr" for="le-t">편지</label><textarea id="le-t" maxlength="5000" class="ta memo" style="font-size:21px;margin-top:12px" rows="5">${esc(l.text)}</textarea>
        <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn" data-act="modal-close">취소</button><button class="btn save" data-act="letter-save" data-id="${l.id}">수정하기</button></div>`);
    },
    "letter-save": (el) => { const text = document.getElementById("le-t").value.trim(); if (!text) return; busy(el, true); run(() => be.save("letters", el.dataset.id, { text }, "update"), "수정했어요", () => { clearDrafts(document.getElementById("modal-root")); closeModal(); }).finally(() => busy(el, false)); },
    "letter-del": async (el) => { if (await confirmBox("이 편지를 지울까요?", "화면에서 사라지고 휴지통에 보관돼요. 관리자가 되살릴 수 있어요.")) run(() => be.hide("letters", el.dataset.id), "지웠어요"); }
  };
}

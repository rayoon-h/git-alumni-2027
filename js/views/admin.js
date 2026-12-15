// ⑦ 관리자 모드 (나윤만): 이름 연결, 변경 기록·복구, 숨긴 글, 설정·백업, 2026 기록 가져오기
import { esc, fmt, toast, confirmBox, toDate } from "../ui.js?v=20261215f";
import { MEMBERS, EVENT, TEST_NAME } from "../config.js?v=20261215f";
import { header } from "./common.js?v=20261215f";

const A = { tab: "links", sel: null };
const ACT = { create: "작성", update: "수정", delete: "삭제", restore: "복구", revert: "되돌리기", link: "이름 연결", relink: "이름 바꿈", unlink: "연결 해제", import: "가져오기" };
const COL = { entries: "기록", letters: "편지", comments: "댓글", members: "멤버" };
const clean = (o) => { if (!o) return o; const { histId, updatedAt, createdAt, id, ...r } = o; return r; };
const pretty = (o) => esc(JSON.stringify(clean(o), (k, v) => (v && typeof v === "object" && (v.seconds !== undefined || v.toDate)) ? (toDate(v)?.toISOString?.() ?? v) : v, 2));
const short = (o) => { if (!o) return "—"; const c = clean(o); return esc(String(c.text ?? c.sections?.map((s) => s.text).join(" / ") ?? c.word ?? c.focus ?? JSON.stringify(c)).slice(0, 80)); };

export function render(ctx) {
  const { be, me, S } = ctx;
  if (!me?.isAdmin) return `<section class="band">${header(ctx, "")}</section><main class="wrap" style="padding:48px 24px"><p>관리자 계정으로 로그인해야 볼 수 있어요.</p></main>`;
  be.adminSubscribe();
  const tabs = [["links", "이름 연결"], ["history", "변경 기록 · 복구"], ["hidden", "휴지통"], ["settings", "설정 · 백업"]]
    .map(([k, l]) => `<button role="tab" aria-selected="${A.tab === k}" class="chip ${A.tab === k ? "on" : ""}" style="min-height:44px;${A.tab === k ? "background:#fff;color:#3B2A6B" : "background:transparent;color:#fff;border-color:rgba(255,255,255,.5)"}" data-act="a-tab" data-k="${k}">${l}</button>`).join("");
  let body = "";
  if (A.tab === "links") body = links(ctx);
  if (A.tab === "history") body = history(ctx);
  if (A.tab === "hidden") body = hidden(ctx);
  if (A.tab === "settings") body = settings(ctx);
  return `<section class="band">${header(ctx, "")}<div class="wrap row" style="justify-content:space-between;flex-wrap:wrap"><div><div class="small" style="color:#FFE3DE">${esc(me.email)} 계정에만 보여요${be.mode === "demo" ? " · 데모" : ""}</div><h1 style="margin:4px 0 0;font-size:38px;font-weight:900">관리자 모드</h1></div><div role="tablist" class="row" style="flex-wrap:wrap">${tabs}</div></div></section>
    <main class="wrap" style="padding-top:28px;padding-bottom:64px">${body}</main>`;
}

function links(ctx) {
  const { be, S } = ctx;
  const byName = {}; for (const l of Object.values(be.admin.links)) byName[l.name] = l;
  const free = MEMBERS.filter((n) => !S.members[n]?.linkedUid);
  const rows = [...MEMBERS, ...(S.members[TEST_NAME] ? [TEST_NAME] : [])].map((n) => {
    const l = byName[n];
    const st = l ? `<span class="badge" style="background:#E2F3EA;color:#1E5A40">연결됨</span>` : `<span class="badge" style="background:#F4F4F5;color:#52525B">대기</span>`;
    const actsHtml = l ? `<span class="row"><label class="sr" for="rl-${esc(l.uid)}">다른 이름</label><select class="inp" style="height:36px;flex:none;width:120px" id="rl-${esc(l.uid)}"><option value="">다른 이름…</option>${free.map((f) => `<option>${esc(f)}</option>`).join("")}</select><button class="btn small" data-act="a-relink" data-uid="${esc(l.uid)}">바꾸기</button><button class="btn small danger" data-act="a-unlink" data-uid="${esc(l.uid)}" data-n="${esc(n)}">연결 해제</button></span>` : `<span class="small muted">본인이 로그인해서 고르면 연결돼요</span>`;
    return `<tr><th scope="row">${esc(n)}</th><td>${l ? esc(l.email) : `<span class="muted">아직 연결 안 함</span>`}</td><td>${l ? fmt(l.linkedAt, true) : "<br>"}</td><td>${st}</td><td>${actsHtml}</td></tr>`;
  }).join("");
  const membersMissing = MEMBERS.filter((n) => !S.members[n]).length;
  return `<div class="h-sec"><h2>이름 연결 · 2024 운영진 16명</h2><span class="small muted">${Object.keys(be.admin.links).length}명 연결 · 잘못 고른 경우 여기서 바로 고쳐요</span></div>
    ${membersMissing ? `<p class="card" style="border:2px solid var(--red)">명단(members)이 아직 비어 있어요. "설정 · 백업" 탭에서 2026 기록을 가져오면 함께 만들어져요.</p>` : ""}
    <div style="overflow-x:auto"><table class="t" style="min-width:900px"><thead><tr><th scope="col" style="width:10%">이름</th><th scope="col" style="width:24%">구글 계정</th><th scope="col" style="width:14%">연결일</th><th scope="col" style="width:10%">상태</th><th scope="col" style="width:42%">관리</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="card" style="margin-top:16px;border:2px dashed var(--lav-mid)"><b>동작 확인용 "${esc(TEST_NAME)}" 이름</b>
      <p class="small muted" style="margin:6px 0 10px">다른 구글 계정으로 로그인해서 이 이름을 고르면, 운영진과 같은 권한으로 저장을 시험해볼 수 있어요. 이 이름이 쓴 글은 관리자와 테스트 계정에게만 보이고, 16명 명단에는 안 나와요.</p>
      ${S.members[TEST_NAME] ? `<span class="badge" style="background:#E2F3EA;color:#1E5A40">만들어져 있어요</span>` : `<button class="btn save" data-act="a-mk-test">테스트 이름 만들기</button>`}</div>`;
}

function history(ctx) {
  const { be } = ctx;
  const H = be.admin.history;
  const sel = H.find((h) => h.id === A.sel) || null;
  const rows = H.slice(0, 200).map((h) => `<tr class="${A.sel === h.id ? "sel" : ""}"><td style="white-space:nowrap" class="muted">${fmt(h.at, true)}</td><th scope="row">${esc(h.actorName || "—")}<div class="small muted" style="font-weight:400">${esc(h.actorEmail || "")}</div></th><td>${esc(ACT[h.action] || h.action)} · ${esc(COL[h.col] || h.col)}<div class="small muted">${short(h.action === "delete" ? h.before : (h.after || h.before))}</div></td><td><button class="btn small" data-act="a-sel" data-id="${esc(h.id)}">자세히</button></td></tr>`).join("");
  const canRestore = sel && ["entries", "letters", "comments"].includes(sel.col) && ["delete", "update", "revert", "create"].includes(sel.action);
  const detail = sel ? `<div class="card" style="border:2px solid var(--lav-mid);margin-bottom:16px">
    <div class="row" style="justify-content:space-between;flex-wrap:wrap"><b>${fmt(sel.at, true)} · ${esc(sel.actorName || "")} · ${esc(ACT[sel.action] || sel.action)} (${esc(COL[sel.col] || sel.col)})</b><span class="small muted">${esc(sel.actorEmail || "")} · 문서 ${esc(sel.docId)}</span></div>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px;margin-top:12px">
      <div><div class="small" style="font-weight:700;color:var(--red-ink);margin-bottom:4px">${sel.action === "delete" ? "지우기 전" : "이전"}</div><pre class="json">${sel.before ? pretty(sel.before) : "(새로 만든 글)"}</pre></div>
      <div><div class="small" style="font-weight:700;color:var(--sub);margin-bottom:4px">바뀐 내용</div><pre class="json">${pretty(sel.after)}</pre></div></div>
    ${canRestore ? `<div class="foot"><span class="small muted">${sel.action === "delete" ? "숨긴 글을 다시 보이게 해요" : sel.action === "create" ? "이 글을 휴지통으로 보내요" : "이 수정 전 상태로 되돌려요"}</span><button class="btn save" data-act="a-restore" data-id="${esc(sel.id)}">${sel.action === "delete" ? "복구" : sel.action === "create" ? "숨기기" : "이전 상태로 되돌리기"}</button></div>` : ""}</div>` : "";
  return `<div class="h-sec"><h2>변경 기록</h2><span class="small muted">누가·언제·무엇을, 지우기 전 내용까지 모두 남아요. 기록은 관리자도 지우거나 고칠 수 없어요.</span></div>
    ${detail}<div style="overflow-x:auto"><table class="t" style="min-width:760px"><thead><tr><th scope="col" style="width:16%">언제</th><th scope="col" style="width:22%">누가</th><th scope="col" style="width:50%">무엇을</th><th scope="col" style="width:12%"><br></th></tr></thead><tbody>${rows || `<tr><td>아직 기록이 없어요</td><td><br></td><td><br></td><td><br></td></tr>`}</tbody></table></div>`;
}

function hidden(ctx) {
  const H = ctx.be.admin.hidden;
  const items = [...Object.values(H.entries).map((x) => ["entries", x]), ...Object.values(H.letters).map((x) => ["letters", x]), ...Object.values(H.comments).map((x) => ["comments", x])];
  return `<div class="h-sec"><h2>휴지통</h2><span class="small muted">회원이 지운 글은 여기 남아요</span></div>
    ${items.length ? `<div class="grid g340">${items.map(([c, x]) => `<div class="card"><div class="small muted">${esc(COL[c])} · ${esc(x.author || x.from || "")} · ${fmt(x.updatedAt, true)}</div><p style="white-space:pre-wrap">${short(x)}</p><button class="btn small save" data-act="a-unhide" data-c="${c}" data-id="${esc(x.id)}">복구</button></div>`).join("")}</div>` : `<p class="muted">비어 있어요.</p>`}`;
}

function settings(ctx) {
  const s = ctx.S.settings || {};
  const local = (iso) => { const d = new Date(iso); const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  return `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:20px">
    <section class="card"><h2 style="margin:0 0 8px;font-size:20px">연말 우체통 기간</h2><p class="small muted">이 기간엔 첫 화면이 연말 우체통이에요. 끝나면 첫 화면은 타임라인이 되고, 우체통은 "2026 연말 우체통" 메뉴로 그대로 남아요.</p>
      <div class="row"><label class="sr" for="s-start">시작</label><input class="inp" type="date" id="s-start" value="${local(s.eventStart || EVENT.start)}"><span>–</span><label class="sr" for="s-end">끝</label><input class="inp" type="date" id="s-end" value="${local(s.eventEnd || EVENT.end)}"></div>
      <div class="foot"><span></span><button class="btn save" data-act="a-save-dates">저장</button></div></section>
    <section class="card"><h2 style="margin:0 0 8px;font-size:20px">백업</h2><p class="small muted">모든 글·숨긴 글·변경 기록·이름 연결을 JSON 파일로 받아요. 자동 백업은 매주 비공개 백업 레포에도 저장돼요.</p>
      <button class="btn" style="width:100%" data-act="a-export">전체 기록 내보내기 (JSON)</button></section>
    <section class="card"><h2 style="margin:0 0 8px;font-size:20px">2026 기록 가져오기</h2><p class="small muted">처음 한 번만 해요. seed-2026.json 파일을 고르면 16명 명단과 1·2·4분기 기록, 1분기 꿀팁이 들어가요. 이미 있는 기록은 건너뛰어요.</p>
      <label class="sr" for="a-file">파일</label><input type="file" id="a-file" accept=".json,application/json"><div class="foot"><span class="small muted" id="a-prog"></span><button class="btn save" data-act="a-import">가져오기</button></div></section></div>`;
}

export function actions(ctx) {
  const { be } = ctx;
  const run = async (fn, ok) => { try { await fn(); toast(ok); } catch (e) { console.error(e); toast(e.message || "실패했어요"); } };
  return {
    "a-mk-test": async () => { try { await ctx.be.save("members", TEST_NAME, { name: TEST_NAME, linkedUid: null }, "create"); toast(`"${TEST_NAME}" 이름을 만들었어요`); } catch (e) { console.error(e); toast("만들지 못했어요: " + (e.code || e.message)); } },
    "a-tab": (el) => { A.tab = el.dataset.k; ctx.rerender(true); },
    "a-sel": (el) => { A.sel = el.dataset.id; ctx.rerender(true); window.scrollTo({ top: 0, behavior: "smooth" }); },
    "a-relink": (el) => { const v = document.getElementById("rl-" + el.dataset.uid).value; if (!v) { toast("바꿀 이름을 고르세요"); return; } run(() => be.adminRelink(el.dataset.uid, v), `${v}(으)로 바꿨어요`); },
    "a-unlink": async (el) => { if (await confirmBox(`${el.dataset.n} 연결을 풀까요?`, "이 계정은 다시 로그인하면 이름을 새로 고를 수 있어요. 기록은 그대로 남아요.", "연결 해제")) run(() => be.adminRelink(el.dataset.uid, null), "연결을 풀었어요"); },
    "a-restore": (el) => {
      const h = be.admin.history.find((x) => x.id === el.dataset.id); if (!h) return;
      if (h.action === "delete") return run(() => be.save(h.col, h.docId, { hidden: false }, "restore"), "복구했어요");
      if (h.action === "create") return run(() => be.save(h.col, h.docId, { hidden: true }, "delete"), "숨겼어요");
      return run(() => be.save(h.col, h.docId, { ...clean(h.before), hidden: false }, "revert"), "되돌렸어요");
    },
    "a-unhide": (el) => run(() => be.save(el.dataset.c, el.dataset.id, { hidden: false }, "restore"), "복구했어요"),
    "a-save-dates": () => {
      const s = document.getElementById("s-start").value, e = document.getElementById("s-end").value;
      run(() => be.saveSettings({ eventStart: `${s}T00:00:00+09:00`, eventEnd: `${e}T23:59:59+09:00` }), "저장했어요");
    },
    "a-export": () => run(async () => {
      const data = await be.exportAll();
      const json = JSON.stringify(data, (k, v) => (v && typeof v === "object" && v.seconds !== undefined && v.nanoseconds !== undefined) ? new Date(v.seconds * 1000).toISOString() : v, 1);
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      a.download = `git-alumni-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    }, "내려받았어요"),
    "a-import": async () => {
      const file = document.getElementById("a-file").files[0]; if (!file) { toast("파일을 고르세요"); return; }
      const seed = JSON.parse(await file.text());
      const prog = (t) => { const p = document.getElementById("a-prog"); if (p) p.textContent = t; };
      run(async () => {
        let i = 0;
        for (const n of seed.members) { if (!ctx.S.members[n]) await be.save("members", n, { name: n, linkedUid: null }, "import"); prog(`명단 ${++i}/${seed.members.length}`); }
        i = 0;
        for (const e of seed.entries) { const { id, ...r } = e; if (!ctx.S.entries[id]) await be.save("entries", id, { ...r, kind: "quarter" }, "import"); prog(`기록 ${++i}/${seed.entries.length}`); }
        if (seed.tips) await be.saveSettings({ tips: seed.tips });
      }, "2026 기록을 가져왔어요");
    }
  };
}

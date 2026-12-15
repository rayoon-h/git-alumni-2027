// ④ 타임라인 · 분기별 기록 (점을 누르면 이동, 공통 키워드, 이전/다음 분기)
import { esc, ava } from "../ui.js?v=20261215e";
import { PERIODS, YEARS, QUARTER_TITLES } from "../config.js?v=20261215e";
import { header, yearBand, entryCard, reactionBar, UI } from "./common.js?v=20261215e";

export function render(ctx, [y, p]) {
  const { S, me } = ctx;
  const year = +(y || 2026), period = p || "Q1";
  const idx = Math.max(0, PERIODS.findIndex((x) => x.year === year && x.period === period));
  const cur = PERIODS[idx];
  try { if (me?.name) localStorage.setItem("visitedTimeline", "1"); } catch {}
  const prev = PERIODS[idx - 1], next = PERIODS[idx + 1];
  const navCard = (q, dir) => q
    ? `<a class="card" href="#/timeline/${q.year}/${q.period}" style="text-decoration:none;color:var(--ink);display:flex;flex-direction:column;gap:4px;${dir === "next" ? "align-items:flex-end;border:2px solid var(--lav-mid)" : ""}"><span class="small" style="color:var(--purple);font-weight:700">${dir === "next" ? "다음 분기 →" : "← 이전 분기"}</span><span style="font-size:18px;font-weight:900">${q.year} ${YEARS[q.year].title} · ${q.label}</span></a>`
    : `<div class="card" style="color:var(--muted)"><span class="small">${dir === "next" ? "다음 분기 →" : "← 이전 분기"}</span><div style="font-size:18px;font-weight:900">${dir === "next" ? "마지막이에요" : "2026의 첫 분기예요"}</div></div>`;

  let body;
  if (cur.skip) {
    body = `<div class="card" style="text-align:center;padding:48px"><div style="font-size:22px;font-weight:900">이 분기는 모두 쉬어갔어요</div><p class="muted">바빴던 여름. 다음 분기로 넘어가 볼까요?</p></div>`;
  } else if (period === "ANNUAL") {
    body = annual(ctx, year);
  } else {
    body = quarter(ctx, year, period, cur);
  }

  return `<section class="band">${header(ctx, "timeline")}${yearBand(cur)}</section>
  <main class="wrap" style="padding-top:32px;padding-bottom:64px">
    <div class="small" style="font-weight:700;color:#B9468F">${YEARS[year].title} · ${cur.label}${cur.date ? " · " + esc(cur.date) : ""}</div>
    <h1 style="margin:4px 0 18px;font-size:34px;font-weight:900">${esc((S.settings.titles || {})[`${year}_${period}`] || QUARTER_TITLES[`${year}_${period}`] || (period === "ANNUAL" ? "2026 연간회고 · 2027 목표" : `${cur.label} 기록`))}</h1>
    ${body}
    <nav aria-label="분기 이동" style="margin-top:32px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">${navCard(prev, "prev")}${navCard(next, "next")}</nav>
  </main>`;
}

function quarter(ctx, year, period, cur) {
  const { S, me } = ctx;
  let list = Object.values(S.entries).filter((e) => e.year === year && e.period === period && (e.kind || "quarter") === "quarter")
    .sort((a, b) => a.author.localeCompare(b.author, "ko"));
  // 공통 키워드
  const cnt = {};
  for (const e of list) for (const t of new Set(e.tags || [])) (cnt[t] ||= []).push(e.author);
  const common = Object.entries(cnt).filter(([, w]) => w.length >= 2).sort((a, b) => b[1].length - a[1].length).slice(0, 8);
  const others = Object.entries(cnt).filter(([, w]) => w.length < 2).slice(0, 12);
  const kwCard = ([k, w]) => `<button class="card" data-act="tag" data-k="${esc(k)}" style="padding:12px 14px;border:${UI.tag === k ? "2px solid var(--purple)" : "1px solid transparent"};text-align:left;display:flex;flex-direction:column;gap:4px">
    <span class="row" style="justify-content:space-between"><b style="font-size:${w.length >= 3 ? 20 : 17}px;color:${w.length >= 3 ? "var(--red-ink)" : "var(--purple-ink)"}">#${esc(k)}</b><span class="small muted" style="font-weight:700">${w.length}명</span></span>
    <span class="small" style="color:var(--sub)">${esc(w.join(" · "))}</span></button>`;
  const kw = `<section aria-label="이번 분기 공통 키워드" style="background:var(--lav);border-radius:24px;padding:20px 22px;margin-bottom:16px">
    <div class="h-sec" style="margin-bottom:12px"><h2 style="font-size:18px;color:var(--purple-ink)">이번 분기 공통 키워드</h2><span class="small muted">${UI.tag ? `<button class="btn small" data-act="tag" data-k="">#${esc(UI.tag)} 필터 해제</button>` : "2명 이상이 함께 쓴 키워드 · 누르면 해당 카드만 보여요"}</span></div>
    ${common.length ? `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px">${common.map(kwCard).join("")}</div>` : `<p class="muted" style="margin:0">아직 2명 이상 겹친 키워드가 없어요.</p>`}
    ${others.length ? `<div class="row" style="flex-wrap:wrap;margin-top:12px">${others.map(([k]) => `<button class="chip ${UI.tag === k ? "on" : ""}" data-act="tag" data-k="${esc(k)}">#${esc(k)}</button>`).join("")}</div>` : ""}
  </section>`;
  const tips = (S.settings.tips || {})[`${year}_${period}`] || [];
  const tipRow = tips.length ? `<div class="row" style="flex-wrap:wrap;margin-bottom:22px"><b style="color:#7A4A06">${cur.label} 꿀팁</b>${tips.map((t) => `<span class="chip" style="background:#FFF1D6;border:0" title="${esc(t.text)}">${esc(t.title)} · ${esc(t.by)}</span>`).join("")}</div>` : "";

  const shown = UI.tag ? list.filter((e) => (e.tags || []).includes(UI.tag)) : list;
  const hasMine = me?.name && list.some((e) => e.author === me.name);
  const add = me?.name && !hasMine && !UI.tag
    ? `<div class="card" style="border:2px dashed var(--red);background:var(--cream);display:flex;flex-direction:column;gap:10px"><b style="color:var(--red-ink)">${esc(me.name)}님의 ${cur.label} 기록이 아직 없어요</b><span class="small muted">${year === 2027 ? "언제든 이번 분기 체크인을 남겨요" : "모임엔 못 왔어도 지금 남길 수 있어요"}</span><button class="btn" style="align-self:flex-start;border-color:var(--red);color:var(--red-ink)" data-act="entry-add" data-year="${year}" data-period="${period}">+ ${cur.label} 기록 추가</button></div>` : "";
  const empty = !list.length ? `<p class="muted">아직 남긴 기록이 없어요.${me ? "" : " 로그인하면 누구나 이 분기 기록을 남길 수 있어요."}</p>` : "";
  return `${kw}${tipRow}<div class="grid g340">${add}${shown.map((e) => entryCard(ctx, e)).join("")}</div>${empty}`;
}

function annual(ctx, year) {
  const { S } = ctx;
  const ann = Object.values(S.entries).filter((e) => e.kind === "annual" && e.year === year);
  const goals = Object.values(S.entries).filter((e) => e.kind === "goals" && e.year === year + 1);
  const people = [...new Set([...ann.map((a) => a.author), ...goals.map((g) => g.author)])].sort((a, b) => a.localeCompare(b, "ko"));
  if (!people.length) return `<div class="card"><b>아직 올라온 연간회고가 없어요.</b><p class="muted" style="margin:6px 0 0">각자 내 페이지에서 1월의 나에게 답장하고 2027 목표를 올리면 여기에 모여요.</p></div>`;
  return `<div class="grid g340">${people.map((n) => {
    const a = ann.find((x) => x.author === n), g = goals.find((x) => x.author === n);
    return `<article class="card"><div class="row" style="gap:10px;margin-bottom:10px">${ava(n)}<a href="#/m/${encodeURIComponent(n)}" style="font-weight:900;font-size:17px;color:var(--ink);text-decoration:none">${esc(n)}</a></div>
      ${a?.word ? `<div class="small muted">올해의 한 단어</div><div style="font-size:26px;font-weight:900;color:#B9468F">${esc(a.word)}</div>` : ""}
      ${a?.highlight ? `<p style="margin:8px 0 0"><b class="small">하이라이트</b><br>${esc(a.highlight)}</p>` : ""}
      ${g?.goals?.length ? `<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)"><div class="small" style="font-weight:700;color:var(--red-ink)">2027 붉은 양의 해 목표</div><ul style="margin:6px 0 0;padding-left:18px">${g.goals.filter((x) => x.text).map((x) => `<li>${esc(x.text)}</li>`).join("")}</ul></div>` : ""}
      <div style="margin-top:12px">${reactionBar(ctx, (a || g).id)}</div></article>`;
  }).join("")}</div>`;
}

export function actions(ctx) {
  return { tag: (el) => { UI.tag = el.dataset.k || null; ctx.rerender(true); } };
}

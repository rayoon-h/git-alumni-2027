// 미리보기용 데모 저장소 (주소 끝에 ?demo). 브라우저 안에서만 동작하고 아무 데도 저장되지 않아요.
export function createDemoBackend({ seed, ADMIN_EMAIL }) {
  const now = () => Date.now();
  const be = {
    mode: "demo",
    state: { members: {}, entries: {}, letters: {}, comments: {}, reactions: {}, settings: {}, ready: true },
    admin: { history: [], links: {}, hidden: { entries: {}, letters: {}, comments: {} }, ready: true },
    user: null
  };
  const all = { members: {}, entries: {}, letters: {}, comments: {}, reactions: {} };
  let onChange = () => {};
  let seq = 0;
  const nid = () => `d${now().toString(36)}${(seq++).toString(36)}`;

  function publish() {
    for (const c of ["entries", "letters", "comments"]) {
      be.state[c] = {}; be.admin.hidden[c] = {};
      for (const [k, v] of Object.entries(all[c])) (v.hidden ? be.admin.hidden[c] : be.state[c])[k] = v;
    }
    be.state.members = { ...all.members };
    be.state.reactions = { ...all.reactions };
    onChange();
  }
  function rawSave(col, id, patch, action, actorName) {
    id = id || nid();
    const before = all[col][id] ? structuredClone(all[col][id]) : null;
    const next = { ...(before || {}), ...patch, id, updatedAt: now() };
    if (!before) { next.createdAt = now(); if (next.hidden === undefined) next.hidden = false; }
    all[col][id] = next;
    be.admin.history.unshift({ id: nid(), at: now(), actorUid: be.user?.uid || "seed", actorEmail: be.user?.email || "", actorName: actorName ?? be.user?.name ?? "", action: action || (before ? "update" : "create"), col, docId: id, before, after: patch });
    return id;
  }

  if (seed) {
    for (const n of seed.members) all.members[n] = { id: n, name: n, linkedUid: null };
    for (const e of seed.entries) { const { id, ...rest } = e; rawSave("entries", id, rest, "import", "관리자"); }
    be.state.settings = { tips: seed.tips || {} };
    // 미리보기용 예시 편지·댓글
    const sample = [["나윤", "ALL", "분기마다 모여서 서로 목표 얘기한 게 제일 큰 힘이었어요. 내년에도 같이 달려요!", 0], ["빛나", "ALL", "멀리 있어도 회고 페이지 덕분에 같이 있는 기분이었어요", 1], ["지영", "ALL", "다들 너무 부지런해서 자극받은 한 해! 양의 해에도 잘 부탁해요", 2], ["빛나", "나윤", "탄수화물 꼭 챙기라던 말, 저 진짜 실천했어요!", 3], ["하진", "나윤", "앱 만들면 베타 테스터 1번은 저예요", 1]];
    for (const [f, t, x, c] of sample) rawSave("letters", null, { from: f, to: t, text: x, color: c }, "create", f);
    rawSave("comments", null, { targetId: "2026_Q1_연주", author: "빛나", text: "유료 모임 열면 1호 멤버 할게요!" }, "create", "빛나");
    rawSave("comments", null, { targetId: "2026_Q1_연주", author: "재령", text: "오 저도 함께 해볼래요" }, "create", "재령");
    all.reactions["r1"] = { id: "r1", targetId: "2026_Q1_연주", author: "빛나", emoji: "🔥" };
    for (const n of ["빛나", "연주", "재령", "지영", "하진"]) { all.members[n].linkedUid = "demo-" + n; be.admin.links["demo-" + n] = { uid: "demo-" + n, email: `${n}@example.com`, name: n, linkedAt: now() }; }
  }

  be.init = (cb) => { onChange = cb; publish(); };
  be.signIn = async () => {
    const asUser = new URLSearchParams(location.search).get("as") === "user";
    be.user = { uid: "demo-me", email: asUser ? "member@example.com" : ADMIN_EMAIL, displayName: "", name: null, linkLoaded: true, isAdmin: !asUser };
    publish();
  };
  be.signOut = async () => { be.user = null; publish(); };
  be.link = async (name) => {
    if (all.members[name]?.linkedUid) throw new Error("이미 다른 계정과 연결된 이름이에요");
    rawSave("members", name, { linkedUid: be.user.uid, linkedAt: now() }, "link", name);
    be.admin.links[be.user.uid] = { uid: be.user.uid, email: be.user.email, name, linkedAt: now() };
    be.user.name = name; publish();
  };
  be.save = async (col, id, patch, action) => { if (window.__FAIL_SAVE__) throw Object.assign(new Error("test"), { code: window.__FAIL_SAVE__ }); const r = rawSave(col, id, patch, action); publish(); return r; };
  be.hide = (col, id) => be.save(col, id, { hidden: true }, "delete");
  be.toggleReaction = async (targetId, emoji) => {
    const id = `${targetId}__${be.user.name}__${emoji}`;
    if (all.reactions[id]) delete all.reactions[id]; else all.reactions[id] = { id, targetId, author: be.user.name, emoji };
    publish();
  };
  be.adminSubscribe = () => {};
  be.adminRelink = async (uid, newName) => {
    const l = be.admin.links[uid]; if (!l) return;
    rawSave("members", l.name, { linkedUid: null }, newName ? "relink" : "unlink");
    if (newName) { rawSave("members", newName, { linkedUid: uid }, "relink"); l.name = newName; } else delete be.admin.links[uid];
    if (uid === be.user?.uid) be.user.name = newName || null;
    publish();
  };
  be.saveSettings = async (p) => { be.state.settings = { ...be.state.settings, ...p }; publish(); };
  be.exportAll = async () => ({ exportedAt: new Date().toISOString(), demo: true, ...all, history: be.admin.history, private_links: be.admin.links });
  return be;
}

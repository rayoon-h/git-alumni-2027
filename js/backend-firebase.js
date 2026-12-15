// Firebase(Firestore + Google 로그인) 저장소.
// 모든 쓰기는 트랜잭션으로 "변경 기록(history)"을 함께 남겨요. 보안 규칙이 이걸 강제해요.
const V = "10.12.0";
const base = `https://www.gstatic.com/firebasejs/${V}`;

export async function createFirebaseBackend({ firebaseConfig, ADMIN_EMAIL }) {
  const [{ initializeApp }, A, F] = await Promise.all([
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-auth.js`),
    import(`${base}/firebase-firestore.js`)
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = A.getAuth(app);
  const fs = F.getFirestore(app);
  const { doc, collection, query, where, onSnapshot, runTransaction, serverTimestamp, orderBy, limit, getDocs, deleteDoc, setDoc } = F;

  const be = {
    mode: "firebase",
    state: { members: {}, entries: {}, letters: {}, comments: {}, reactions: {}, settings: {}, ready: false },
    admin: { history: [], links: {}, hidden: { entries: {}, letters: {}, comments: {} }, ready: false },
    user: null
  };
  let onChange = () => {};
  const emit = () => onChange();
  // 다시 쓴 기록은 원래 자리 이름(key)으로도 찾을 수 있게 해요 (목록에는 한 번만 나와요)
  const aliasEntries = (m) => { for (const v of Object.values(m)) if (v.key && !m[v.key]) Object.defineProperty(m, v.key, { value: v, enumerable: false, configurable: true }); return m; };
  const toMap = (snap) => { const m = {}; snap.forEach((d) => (m[d.id] = { id: d.id, ...d.data() })); return m; };
  const unsubs = [];
  let adminUnsubs = [];
  let linkUnsub = null;

  be.init = (cb) => {
    onChange = cb;
    let pending = 4;
    const done = () => { if (--pending <= 0 && !be.state.ready) { be.state.ready = true; } emit(); };
    unsubs.push(onSnapshot(collection(fs, "members"), (s) => { be.state.members = toMap(s); done(); }, err));
    for (const c of ["entries", "letters", "comments"]) {
      unsubs.push(onSnapshot(query(collection(fs, c), where("hidden", "==", false)), (s) => { be.state[c] = c === "entries" ? aliasEntries(toMap(s)) : toMap(s); done(); }, err));
    }
    unsubs.push(onSnapshot(collection(fs, "reactions"), (s) => { be.state.reactions = toMap(s); emit(); }, err));
    unsubs.push(onSnapshot(doc(fs, "settings", "site"), (d) => { be.state.settings = d.exists() ? d.data() : {}; emit(); }, err));

    A.onAuthStateChanged(auth, (u) => {
      linkUnsub?.(); linkUnsub = null;
      adminUnsubs.forEach((f) => f()); adminUnsubs = []; be.admin.ready = false;
      if (!u) { be.user = null; emit(); return; }
      be.user = { uid: u.uid, email: u.email, displayName: u.displayName || "", name: null, linkLoaded: false,
        isAdmin: !!u.email && u.email.toLowerCase() === ADMIN_EMAIL.toLowerCase() && u.emailVerified };
      linkUnsub = onSnapshot(doc(fs, "private_links", u.uid), (d) => {
        be.user.name = d.exists() ? d.data().name : null;
        be.user.linkLoaded = true; emit();
      }, (e) => { be.user.linkLoaded = true; err(e); });
      emit();
    });
  };
  function err(e) { console.error(e); be.lastError = e; be.state.ready = true; emit(); }

  // 컴퓨터: 팝업 로그인. (리디렉트 방식은 아이폰에서 깨져서 쓰지 않아요)
  be.signIn = async () => {
    const p = new A.GoogleAuthProvider();
    p.setCustomParameters({ prompt: "select_account" });
    try { await A.signInWithPopup(auth, p); }
    catch (e) { if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") throw e; }
  };
  // 휴대폰: 구글 공식 로그인 버튼에서 받은 토큰으로 로그인
  be.signInWithIdToken = (idToken) => A.signInWithCredential(auth, A.GoogleAuthProvider.credential(idToken));
  be.signOut = () => A.signOut(auth);

  const actor = () => ({ actorUid: be.user.uid, actorEmail: be.user.email || "", actorName: be.user.name || (be.user.isAdmin ? "관리자" : "") });

  // 생성/수정 공통: 이전 내용(before)을 정확히 읽어 기록과 함께 저장
  be.save = async (col, id, patch, action) => {
    try { return await saveOnce(col, id, patch, action); }
    catch (e) {
      // 지웠던 기록(숨김)과 같은 자리에 다시 쓰면 막혀요 → 새 자리에 쓰고, 원래 자리 이름(key)을 붙여둬요
      if (e?.code === "permission-denied" && col === "entries" && id && action === "create" && !be.user?.isAdmin) {
        return await saveOnce(col, `${id}~${Date.now().toString(36)}`, { ...patch, key: id }, action);
      }
      throw e;
    }
  };
  const saveOnce = async (col, id, patch, action) => {
    if (!be.user) throw new Error("로그인이 필요해요");
    const ref = id ? doc(fs, col, id) : doc(collection(fs, col));
    const hRef = doc(collection(fs, "history"));
    await runTransaction(fs, async (tx) => {
      // 새 글은 읽지 않고 바로 써요. (없는 문서를 읽으면 보안 규칙이 운영진 계정을 막아서 저장이 실패했어요)
      const snap = action === "create" && !be.user.isAdmin ? null : await tx.get(ref);
      const before = snap && snap.exists() ? snap.data() : null;
      const next = { ...(before || {}), ...patch, histId: hRef.id, updatedAt: serverTimestamp() };
      if (!before) { next.createdAt = serverTimestamp(); if (next.hidden === undefined) next.hidden = false; }
      const after = { ...patch }; delete after.updatedAt;
      tx.set(hRef, { ...actor(), at: serverTimestamp(), action: action || (before ? "update" : "create"), col, docId: ref.id, before, after });
      tx.set(ref, next);
    });
    return ref.id;
  };
  be.hide = (col, id) => be.save(col, id, { hidden: true }, "delete");

  // 이름 연결 (한 번만). 이미 연결된 이름이면 실패해요.
  be.link = async (name) => {
    const u = be.user; if (!u) throw new Error("로그인이 필요해요");
    const mRef = doc(fs, "members", name), lRef = doc(fs, "private_links", u.uid), hRef = doc(collection(fs, "history"));
    await runTransaction(fs, async (tx) => {
      const m = await tx.get(mRef);
      if (!m.exists()) throw new Error("명단에 없는 이름이에요");
      if (m.data().linkedUid) throw new Error("이미 다른 계정과 연결된 이름이에요");
      tx.set(lRef, { uid: u.uid, email: u.email, name, linkedAt: serverTimestamp() });
      tx.set(hRef, { actorUid: u.uid, actorEmail: u.email || "", actorName: name, at: serverTimestamp(), action: "link", col: "members", docId: name, before: m.data(), after: { linkedUid: u.uid } });
      tx.update(mRef, { linkedUid: u.uid, linkedAt: serverTimestamp(), histId: hRef.id });
    });
  };

  be.toggleReaction = async (targetId, emoji) => {
    const u = be.user; if (!u?.name) throw new Error("이름 연결이 필요해요");
    const id = `${targetId}__${u.name}__${[...emoji].map((c) => c.codePointAt(0).toString(16)).join("-")}`;
    if (be.state.reactions[id]) await deleteDoc(doc(fs, "reactions", id));
    else await setDoc(doc(fs, "reactions", id), { targetId, author: u.name, emoji, at: serverTimestamp() });
  };

  // ---------- 관리자 ----------
  be.adminSubscribe = () => {
    if (!be.user?.isAdmin || adminUnsubs.length) return;
    adminUnsubs.push(onSnapshot(query(collection(fs, "history"), orderBy("at", "desc"), limit(400)), (s) => { be.admin.history = Object.values(toMap(s)); be.admin.ready = true; emit(); }, err));
    adminUnsubs.push(onSnapshot(collection(fs, "private_links"), (s) => { be.admin.links = toMap(s); emit(); }, err));
    for (const c of ["entries", "letters", "comments"]) {
      adminUnsubs.push(onSnapshot(query(collection(fs, c), where("hidden", "==", true)), (s) => { be.admin.hidden[c] = toMap(s); emit(); }, err));
    }
  };

  // 다른 이름으로 바꾸기 / 연결 해제
  be.adminRelink = async (uid, newName) => {
    const lRef = doc(fs, "private_links", uid);
    await runTransaction(fs, async (tx) => {
      const l = await tx.get(lRef); if (!l.exists()) throw new Error("연결 정보가 없어요");
      const oldName = l.data().name;
      const oRef = doc(fs, "members", oldName);
      const o = await tx.get(oRef);
      let n = null, nRef = null;
      if (newName) { nRef = doc(fs, "members", newName); n = await tx.get(nRef); if (n.data()?.linkedUid) throw new Error(`${newName}은(는) 이미 연결돼 있어요`); }
      const h1 = doc(collection(fs, "history"));
      tx.set(h1, { ...actor(), at: serverTimestamp(), action: newName ? "relink" : "unlink", col: "members", docId: oldName, before: o.data(), after: { linkedUid: null, movedTo: newName || null, email: l.data().email } });
      tx.update(oRef, { linkedUid: null, linkedAt: null, histId: h1.id });
      if (newName) {
        const h2 = doc(collection(fs, "history"));
        tx.set(h2, { ...actor(), at: serverTimestamp(), action: "relink", col: "members", docId: newName, before: n.data(), after: { linkedUid: uid, movedFrom: oldName, email: l.data().email } });
        tx.update(nRef, { linkedUid: uid, linkedAt: serverTimestamp(), histId: h2.id });
        tx.update(lRef, { name: newName, linkedAt: serverTimestamp() });
      } else tx.delete(lRef);
    });
  };

  be.saveSettings = (patch) => setDoc(doc(fs, "settings", "site"), patch, { merge: true });

  be.exportAll = async () => {
    const out = { exportedAt: new Date().toISOString(), project: firebaseConfig.projectId };
    for (const c of ["members", "entries", "letters", "comments", "reactions", "settings", "history", "private_links"]) {
      const s = await getDocs(collection(fs, c)); out[c] = toMap(s);
    }
    return out;
  };

  return be;
}

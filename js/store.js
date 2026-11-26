/* =========================================================
   STORE — penyimpanan data keluarga, anak, dan riwayat latihan.
   Mode default : localStorage (di perangkat ini).
   Mode online  : Firebase Auth + Firestore (jika FIREBASE_CONFIG diisi).
   ========================================================= */
window.Store = (() => {
  const KEY = 'arenajuara_v1';
  const empty = () => ({ family: null, children: [], attempts: [], pending: [], reads: {} });
  let state = load();
  let fb = null;          // modul firebase
  let user = null;        // user firebase yang sedang login
  let listeners = [];

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && typeof s === 'object') return Object.assign(empty(), s);
    } catch (e) {}
    return empty();
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('Gagal simpan', e); }
    listeners.forEach(fn => fn());
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // Hash PIN sederhana (cukup untuk PIN keluarga, bukan keamanan tingkat bank)
  function hashPin(pin) {
    let h1 = 0xdeadbeef ^ 7, h2 = 0x41c6ce57 ^ 7;
    const s = 'arena-juara:' + pin;
    for (let i = 0; i < s.length; i++) {
      const ch = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16);
  }

  /* ---------------- Firebase (opsional) ---------------- */
  const isCloud = () => !!window.FIREBASE_CONFIG;
  const V = '10.12.2';
  async function initCloud() {
    if (!isCloud()) return;
    const [app, auth, fs] = await Promise.all([
      import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
      import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
      import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`)
    ]);
    const a = app.initializeApp(window.FIREBASE_CONFIG);
    fb = { auth: auth.getAuth(a), db: fs.getFirestore(a), A: auth, F: fs };
    await new Promise(res => {
      const off = auth.onAuthStateChanged(fb.auth, async u => {
        user = u; off();
        if (u) { try { await pull(); } catch (e) { console.warn(e); } }
        res();
      });
    });
  }
  const famRef = () => fb.F.doc(fb.db, 'families', user.uid);
  const attCol = () => fb.F.collection(fb.db, 'families', user.uid, 'attempts');

  async function pull() {
    if (!fb || !user) return;
    await pushPending();
    const snap = await fb.F.getDoc(famRef());
    const data = snap.exists() ? snap.data() : null;
    const qs = await fb.F.getDocs(attCol());
    const attempts = [];
    qs.forEach(d => attempts.push(d.data()));
    attempts.sort((x, y) => x.date - y.date);
    if (data) {
      state.family = data.family || null;
      state.children = data.children || [];
      state.reads = data.reads || {};
    } else if (state.family) {
      // akun online baru: unggah data lokal yang sudah ada
      await pushMeta();
      for (const at of state.attempts) await fb.F.setDoc(fb.F.doc(attCol(), at.id), at);
      return persist();
    }
    state.attempts = attempts;
    persist();
  }
  async function pushMeta() {
    if (!fb || !user) return;
    await fb.F.setDoc(famRef(), { family: state.family, children: state.children, reads: state.reads, updatedAt: Date.now() });
  }
  async function pushPending() {
    if (!fb || !user || !state.pending.length) return;
    const left = [];
    for (const id of state.pending) {
      const at = state.attempts.find(a => a.id === id);
      if (!at) continue;
      try { await fb.F.setDoc(fb.F.doc(attCol(), id), at); } catch (e) { left.push(id); }
    }
    state.pending = left; persist();
  }
  const safe = p => p && p.catch && p.catch(e => console.warn('Sinkron gagal:', e));

  const needFb = () => { if (!fb) throw new Error('Tidak terhubung ke server. Cek koneksi internet lalu muat ulang halaman.'); };
  async function cloudSignIn(email, pw) { needFb(); await fb.A.signInWithEmailAndPassword(fb.auth, email, pw); user = fb.auth.currentUser; await pull(); }
  async function cloudRegister(email, pw) { needFb(); await fb.A.createUserWithEmailAndPassword(fb.auth, email, pw); user = fb.auth.currentUser; await pull(); }
  async function cloudSignOut() { await fb.A.signOut(fb.auth); user = null; state = empty(); persist(); }

  /* ---------------- API utama ---------------- */
  return {
    init: initCloud,
    isCloud, cloudUser: () => user, cloudSignIn, cloudRegister, cloudSignOut,
    refresh: () => pull(),
    onChange: fn => listeners.push(fn),
    hashPin,

    get family() { return state.family; },
    get children() { return state.children; },
    get attempts() { return state.attempts; },

    createFamily(parentName, parentPin) {
      state.family = { parentName, parentPin: hashPin(parentPin), createdAt: Date.now() };
      persist(); safe(pushMeta());
    },
    checkParentPin: pin => state.family && state.family.parentPin === hashPin(pin),
    setParentPin(pin) { state.family.parentPin = hashPin(pin); persist(); safe(pushMeta()); },

    addChild(name, avatar, pin) {
      const c = { id: uid(), name, avatar, pin: hashPin(pin), createdAt: Date.now() };
      state.children.push(c); persist(); safe(pushMeta()); return c;
    },
    updateChild(id, patch) {
      const c = state.children.find(x => x.id === id); if (!c) return;
      if (patch.name) c.name = patch.name;
      if (patch.avatar) c.avatar = patch.avatar;
      if (patch.pin) c.pin = hashPin(patch.pin);
      persist(); safe(pushMeta());
    },
    async removeChild(id) {
      const ids = state.attempts.filter(a => a.childId === id).map(a => a.id);
      state.children = state.children.filter(c => c.id !== id);
      state.attempts = state.attempts.filter(a => a.childId !== id);
      if (state.reads) delete state.reads[id];
      persist();
      if (fb && user) {
        await pushMeta();
        for (const aid of ids) await fb.F.deleteDoc(fb.F.doc(attCol(), aid)).catch(() => {});
      }
    },
    checkChildPin: (id, pin) => { const c = state.children.find(x => x.id === id); return c && c.pin === hashPin(pin); },
    child: id => state.children.find(c => c.id === id),

    addAttempt(at) {
      at.id = uid();
      state.attempts.push(at);
      if (fb && user) state.pending.push(at.id);
      persist();
      safe(pushPending());
      return at;
    },
    attemptsOf: childId => state.attempts.filter(a => a.childId === childId),

    /* tanda materi sudah dipelajari: reads[childId][subjectId/topicId] = waktu */
    readsOf: childId => (state.reads && state.reads[childId]) || {},
    markRead(childId, key) {
      if (!state.reads) state.reads = {};
      const r = state.reads[childId] || (state.reads[childId] = {});
      r[key] = Date.now(); persist(); safe(pushMeta());
    },

    exportJSON: () => JSON.stringify({ app: 'arena-juara', version: 1, exportedAt: Date.now(), family: state.family, children: state.children, attempts: state.attempts, reads: state.reads }, null, 2),
    async importJSON(text) {
      const d = JSON.parse(text);
      if (d.app !== 'arena-juara') throw new Error('File bukan file cadangan simulator ini');
      state.family = d.family; state.children = d.children || []; state.attempts = d.attempts || []; state.reads = d.reads || {};
      state.pending = state.attempts.map(a => a.id);
      persist();
      if (fb && user) { await pushMeta(); await pushPending(); }
    },
    resetAll() { state = empty(); persist(); }
  };
})();

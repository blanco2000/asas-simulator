/* =========================================================
   Asesmen Sumatif Akhir Semester Simulator — aplikasi utama
   ========================================================= */
(() => {
  const CFG = window.APP_CONFIG || {};
  const BANK = (window.BANK || []);
  const $app = document.getElementById('app');
  const PASS = CFG.batasLulus || 75;
  const XP_PER_LEVEL = 250;
  const AVATARS = ['🦸','🦹','🧙','🥷','🤖','👾','🐉','🦊','🐯','🦁','🐼','🐸','🦄','🐙','🚀','⚡','🐱','🐶','🦖','🧑‍🚀'];
  const RANKS = ['Pemula','Petualang','Ksatria','Pendekar','Jagoan','Master','Grandmaster','Legenda'];

  /* ---------- util ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // markup kecil di bank soal: [ar]..[/ar] huruf Arab, [su]..[/su] aksara Sunda, **tebal**
  const fmt = s => esc(s)
    .replace(/\[ar\]([\s\S]*?)\[\/ar\]/g, '<span class="arab">$1</span>')
    .replace(/\[su\]([\s\S]*?)\[\/su\]/g, '<span class="sunda">$1</span>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const h = (html) => { $app.classList.remove('hide-keys'); $app.innerHTML = html; $app.classList.remove('fade-in'); void $app.offsetWidth; $app.classList.add('fade-in'); window.scrollTo(0, 0); };
  const on = (sel, ev, fn) => document.querySelectorAll(sel).forEach(el => el.addEventListener(ev, e => fn(e, el)));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmtDate = t => new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const fmtDur = s => { const m = Math.floor(s / 60), d = s % 60; return m ? `${m}m ${d}d` : `${d}d`; };
  const starsOf = score => score >= 90 ? 3 : score >= PASS ? 2 : score >= 60 ? 1 : 0;
  const starHTML = n => '<span class="stars">' + [0, 1, 2].map(i => i < n ? '★' : '<span class="off">★</span>').join('') + '</span>';
  const pillClass = s => s == null ? 's-none' : s >= PASS ? 's-good' : s >= 60 ? 's-mid' : 's-bad';
  const subj = id => BANK.find(s => s.id === id);
  const topic = (sid, tid) => { const s = subj(sid); return s && s.topics.find(t => t.id === tid); };
  const totalTopics = () => BANK.reduce((n, s) => n + s.topics.length, 0);

  function toast(msg, ms = 2600) {
    const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = msg;
    document.getElementById('toastRoot').appendChild(el);
    setTimeout(() => el.remove(), ms);
  }
  function modal(html, bind) {
    const root = document.getElementById('modalRoot');
    root.innerHTML = `<div class="modal-bg"><div class="modal panel">${html}</div></div>`;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('.modal-bg').addEventListener('click', e => { if (e.target.classList.contains('modal-bg')) close(); });
    bind && bind(root, close);
    return close;
  }
  function confirmBox(title, text, okLabel, onOk, danger) {
    modal(`<div class="h2">${title}</div><p class="muted">${text}</p>
      <div class="row mt" style="justify-content:flex-end"><button class="btn ghost small" data-x>Batal</button>
      <button class="btn small ${danger ? 'red' : 'yellow'}" data-ok>${okLabel}</button></div>`,
      (r, close) => { r.querySelector('[data-x]').onclick = close; r.querySelector('[data-ok]').onclick = () => { close(); onOk(); }; });
  }

  /* ---------- bintang latar ---------- */
  (() => {
    const b = document.getElementById('bgStars'); let s = '';
    for (let i = 0; i < 70; i++) s += `<i style="left:${Math.random() * 100}%;top:${Math.random() * 60}%;animation-delay:${Math.random() * 3}s"></i>`;
    b.innerHTML = s;
  })();

  /* ---------- confetti ---------- */
  function confetti() {
    const c = document.getElementById('confetti'), x = c.getContext('2d');
    c.width = innerWidth; c.height = innerHeight;
    const cols = ['#ffd23f', '#22e4ff', '#ff3fa4', '#3dff8a', '#9b5cff'];
    const P = Array.from({ length: 160 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .5, r: 4 + Math.random() * 6, vy: 2 + Math.random() * 4, vx: -2 + Math.random() * 4, a: Math.random() * 6, c: cols[Math.floor(Math.random() * cols.length)] }));
    let f = 0;
    (function tick() {
      x.clearRect(0, 0, c.width, c.height);
      P.forEach(p => { p.y += p.vy; p.x += p.vx; p.a += .1; x.fillStyle = p.c; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * .6); x.restore(); });
      if (++f < 200) requestAnimationFrame(tick); else x.clearRect(0, 0, c.width, c.height);
    })();
  }

  /* ---------- sesi ---------- */
  const S = {
    get childId() { return sessionStorage.getItem('aj_child'); },
    set childId(v) { v ? sessionStorage.setItem('aj_child', v) : sessionStorage.removeItem('aj_child'); },
    get parent() { return sessionStorage.getItem('aj_parent') === '1'; },
    set parent(v) { v ? sessionStorage.setItem('aj_parent', '1') : sessionStorage.removeItem('aj_parent'); }
  };

  /* ---------- statistik anak ---------- */
  function statsOf(childId) {
    const at = Store.attemptsOf(childId);
    const xp = at.reduce((n, a) => n + (a.xp || 0), 0);
    const level = Math.floor(xp / XP_PER_LEVEL) + 1;
    const best = {}; // key sid|tid -> {best,last,count,lastDate}
    at.forEach(a => {
      const k = a.subjectId + '|' + a.topicId;
      const b = best[k] || (best[k] = { best: 0, last: 0, count: 0, lastDate: 0, first: a.score });
      b.best = Math.max(b.best, a.score); b.last = a.score; b.count++; b.lastDate = a.date;
    });
    const cleared = Object.values(best).filter(b => b.best >= PASS).length;
    const avg = at.length ? Math.round(at.reduce((n, a) => n + a.score, 0) / at.length) : 0;
    const time = at.reduce((n, a) => n + (a.durationSec || 0), 0);
    return { at, xp, level, rank: RANKS[Math.min(RANKS.length - 1, Math.floor((level - 1) / 2))], xpIn: xp % XP_PER_LEVEL, best, cleared, avg, time };
  }

  const BADGES = [
    { id: 'first', i: '🎯', n: 'Langkah Pertama', d: 'Selesaikan 1 latihan', t: st => st.at.length >= 1 },
    { id: 'ten', i: '🔥', n: 'Rajin Berlatih', d: '10 latihan selesai', t: st => st.at.length >= 10 },
    { id: 'fifty', i: '⚙️', n: 'Mesin Latihan', d: '50 latihan selesai', t: st => st.at.length >= 50 },
    { id: 'perfect', i: '💯', n: 'Sempurna!', d: 'Dapat nilai 100', t: st => st.at.some(a => a.score === 100) },
    { id: 'speed', i: '⚡', n: 'Secepat Kilat', d: 'Nilai ≥80 di bawah 5 menit', t: st => st.at.some(a => a.score >= 80 && a.durationSec < 300) },
    { id: 'explorer', i: '🧭', n: 'Penjelajah', d: 'Coba semua mapel', t: st => BANK.every(s => st.at.some(a => a.subjectId === s.id)) },
    { id: 'comeback', i: '💪', n: 'Pantang Menyerah', d: 'Ulangi bab sampai lulus', t: st => Object.values(st.best).some(b => b.first < PASS && b.best >= PASS) },
    { id: 'world', i: '🏰', n: 'Penakluk Dunia', d: 'Tuntaskan semua bab 1 mapel', t: st => BANK.some(s => s.topics.every(t => (st.best[s.id + '|' + t.id] || {}).best >= PASS)) },
    { id: 'streak', i: '📅', n: '3 Hari Beruntun', d: 'Latihan 3 hari berturut-turut', t: st => streak(st.at) >= 3 },
    { id: 'lvl5', i: '🛡️', n: 'Level 5', d: 'Capai level 5', t: st => st.level >= 5 },
    { id: 'champ', i: '👑', n: 'Juara UTS', d: 'Tuntaskan SEMUA bab', t: st => st.cleared >= totalTopics() }
  ];
  function streak(at) {
    const days = [...new Set(at.map(a => new Date(a.date).toDateString()))].map(d => new Date(d).getTime()).sort((a, b) => a - b);
    let best = days.length ? 1 : 0, cur = 1;
    for (let i = 1; i < days.length; i++) { if (Math.round((days[i] - days[i - 1]) / 864e5) === 1) { cur++; best = Math.max(best, cur); } else cur = 1; }
    return best;
  }

  /* =========================================================
     LAYAR: SETUP / LOGIN
     ========================================================= */
  function logo() {
    return `<h1 class="logo">${esc(CFG.appName || 'Asesmen Sumatif Akhir Semester Simulator')}</h1>${CFG.sekolah ? `<div class="school">${esc(CFG.sekolah)}</div>` : ''}<div class="subtitle">${esc(CFG.kelas || '')} • ${esc(CFG.subtitle || '')}</div>`;
  }

  function screenCloudAuth() {
    let mode = 'login';
    const draw = () => {
      h(`<div style="max-width:460px;margin:30px auto">${logo()}
        <div class="panel mt2">
          <div class="h2">${mode === 'login' ? '🔐 Masuk Akun Keluarga' : '✨ Daftar Akun Keluarga'}</div>
          <p class="muted">Akun ini dipakai bersama di semua perangkat (HP anak & HP orang tua) supaya progres tersinkron.</p>
          <label class="f">Email orang tua</label><input class="in" id="em" type="email" autocomplete="email">
          <label class="f">Kata sandi (min. 6 karakter)</label><input class="in" id="pw" type="password" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}">
          <div class="err" id="err"></div>
          <button class="btn block mt" id="go">${mode === 'login' ? 'MASUK' : 'DAFTAR'}</button>
          <p class="center mt"><a href="#" id="sw" style="color:var(--cyan)">${mode === 'login' ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Masuk'}</a></p>
        </div></div>`);
      document.getElementById('sw').onclick = e => { e.preventDefault(); mode = mode === 'login' ? 'reg' : 'login'; draw(); };
      document.getElementById('go').onclick = async () => {
        const em = document.getElementById('em').value.trim(), pw = document.getElementById('pw').value;
        const err = document.getElementById('err'); err.textContent = '';
        const btn = document.getElementById('go'); btn.disabled = true; btn.textContent = 'Memuat...';
        try {
          if (mode === 'login') await Store.cloudSignIn(em, pw); else await Store.cloudRegister(em, pw);
          route();
        } catch (e) {
          const m = String(e.code || e.message);
          err.textContent = m.includes('invalid') || m.includes('wrong') || m.includes('not-found') ? 'Email atau kata sandi salah.' :
            m.includes('email-already') ? 'Email sudah terdaftar, silakan masuk.' : m.includes('weak') ? 'Kata sandi terlalu pendek.' : 'Gagal: ' + m;
          btn.disabled = false; btn.textContent = mode === 'login' ? 'MASUK' : 'DAFTAR';
        }
      };
    };
    draw();
  }

  function screenSetup() {
    let av = AVATARS[0];
    h(`<div style="max-width:560px;margin:20px auto">${logo()}
      <div class="panel mt2">
        <div class="h2">🏰 Bangun Markas Keluarga</div>
        <p class="muted">Sekali saja. Orang tua membuat PIN untuk masuk ke dashboard pemantauan, lalu membuat karakter untuk anak.</p>
        <label class="f">Nama orang tua (panggilan)</label><input class="in" id="pn" placeholder="cth: Ayah / Bunda">
        <label class="f">PIN Orang Tua (4–6 angka)</label><input class="in" id="pp" type="password" inputmode="numeric" maxlength="6">
        <div class="hint">Jangan beri tahu PIN ini ke anak 😉</div>
        <hr style="border:none;border-top:2px dashed var(--line);margin:22px 0">
        <div class="h2">🎮 Karakter Anak</div>
        <label class="f">Nama anak</label><input class="in" id="cn" placeholder="cth: Raka">
        <label class="f">Pilih avatar</label><div class="avatars" id="avs">${AVATARS.map((a, i) => `<button data-a="${a}" class="${i ? '' : 'sel'}">${a}</button>`).join('')}</div>
        <label class="f">PIN Anak (4 angka)</label><input class="in" id="cp" type="password" inputmode="numeric" maxlength="4">
        <div class="err" id="err"></div>
        <button class="btn yellow block mt" id="go">🚀 MULAI PETUALANGAN</button>
      </div></div>`);
    on('#avs button', 'click', (e, el) => { document.querySelectorAll('#avs button').forEach(b => b.classList.remove('sel')); el.classList.add('sel'); av = el.dataset.a; Sound.select(); });
    document.getElementById('go').onclick = () => {
      const pn = val('pn'), pp = val('pp'), cn = val('cn'), cp = val('cp'); const err = document.getElementById('err');
      if (!pn) return err.textContent = 'Isi nama orang tua.';
      if (!/^\d{4,6}$/.test(pp)) return err.textContent = 'PIN orang tua harus 4–6 angka.';
      if (!cn) return err.textContent = 'Isi nama anak.';
      if (!/^\d{4}$/.test(cp)) return err.textContent = 'PIN anak harus 4 angka.';
      Store.createFamily(pn, pp); Store.addChild(cn, av, cp);
      Sound.start(); toast('Markas berhasil dibuat! 🎉'); route();
    };
  }
  const val = id => document.getElementById(id).value.trim();

  function screenHome() {
    S.childId = null; S.parent = false;
    h(`<div style="max-width:720px;margin:20px auto">${logo()}
      <p class="center mt2 pixel" style="font-size:11px">PILIH PERAN</p>
      <div class="grid two mt">
        <div class="panel role-card" id="kid"><span class="emoji">🎮</span><div class="pixel">PEMAIN</div><p class="muted mt">Masuk sebagai anak & mulai latihan</p></div>
        <div class="panel role-card" id="par"><span class="emoji">🛡️</span><div class="pixel">ORANG TUA</div><p class="muted mt">Pantau progres & nilai anak</p></div>
      </div>
      <div class="row center mt2">
        <button class="iconbtn" id="snd" title="Suara">${Sound.isMuted() ? '🔇' : '🔊'}</button>
        ${Store.isCloud() && Store.cloudUser() ? `<span class="chip">☁️ ${esc(Store.cloudUser().email || '')}</span>` : ''}
      </div></div>`);
    document.getElementById('kid').onclick = () => { Sound.click(); screenChildPick(); };
    document.getElementById('par').onclick = () => { Sound.click(); screenPin('🛡️ PIN Orang Tua', pin => Store.checkParentPin(pin), () => { S.parent = true; screenParent(); }, screenHome, 6); };
    document.getElementById('snd').onclick = e => { e.currentTarget.textContent = Sound.toggle() ? '🔇' : '🔊'; };
  }

  function screenChildPick() {
    const kids = Store.children;
    h(`<div style="max-width:720px;margin:20px auto">
      <div class="topbar"><button class="iconbtn" id="bk">←</button><div class="h2" style="margin:0">PILIH KARAKTER</div></div>
      <div class="profiles">${kids.map(c => { const st = statsOf(c.id); return `<div class="profile" data-id="${c.id}"><div class="avatar">${c.avatar}</div><div class="pname">${esc(c.name)}</div><div class="lvl mt">LV ${st.level}</div></div>`; }).join('')}</div>
      ${kids.length ? '' : '<p class="center muted">Belum ada karakter. Minta orang tua menambahkan di menu Orang Tua.</p>'}
      </div>`);
    document.getElementById('bk').onclick = () => { Sound.back(); screenHome(); };
    on('.profile', 'click', (e, el) => {
      Sound.select(); const c = Store.child(el.dataset.id);
      screenPin(`${c.avatar} Halo, ${esc(c.name)}!`, pin => Store.checkChildPin(c.id, pin), () => { S.childId = c.id; screenLobby(); }, screenChildPick, 4);
    });
  }

  function screenPin(title, check, ok, back, maxLen) {
    let pin = '';
    h(`<div style="max-width:380px;margin:30px auto" class="center">
      <div class="topbar"><button class="iconbtn" id="bk">←</button></div>
      <div class="h2">${title}</div><p class="muted">Masukkan PIN</p>
      <div class="pin-dots" id="dots"></div>
      <div class="pinpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-n="${n}">${n}</button>`).join('')}<button data-n="del">⌫</button><button data-n="0">0</button><button data-n="ok" style="background:var(--green);color:#03301a">OK</button></div>
      <div class="err" id="err"></div></div>`);
    const dots = document.getElementById('dots');
    const draw = () => { const n = Math.max(4, maxLen === 4 ? 4 : pin.length); dots.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join(''); };
    const submit = () => {
      if (check(pin)) { Sound.ok(); ok(); }
      else { Sound.error(); dots.classList.remove('shake'); void dots.offsetWidth; dots.classList.add('shake'); document.getElementById('err').textContent = 'PIN salah, coba lagi!'; pin = ''; draw(); }
    };
    const press = n => {
      if (n === 'del') pin = pin.slice(0, -1);
      else if (n === 'ok') return submit();
      else if (pin.length < maxLen) { pin += n; Sound.click(); }
      draw();
      if (maxLen === 4 && pin.length === 4) setTimeout(submit, 120);
    };
    on('.pinpad button', 'click', (e, el) => press(el.dataset.n));
    const kh = e => { if (!document.getElementById('dots')) return document.removeEventListener('keydown', kh); if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('del'); else if (e.key === 'Enter') press('ok'); };
    document.addEventListener('keydown', kh);
    document.getElementById('bk').onclick = () => { Sound.back(); back(); };
    draw();
  }

  /* =========================================================
     LAYAR ANAK
     ========================================================= */
  function playerBar(c, st) {
    return `<div class="player"><div class="avatar">${c.avatar}</div><div style="flex:1">
      <div class="pname">${esc(c.name)}</div><div class="lvl">LV ${st.level} • ${st.rank.toUpperCase()}</div>
      <div class="xpbar"><i style="width:${st.xpIn / XP_PER_LEVEL * 100}%"></i><span>${st.xpIn}/${XP_PER_LEVEL} XP</span></div></div></div>`;
  }

  function screenLobby() {
    const c = Store.child(S.childId); if (!c) return screenHome();
    const st = statsOf(c.id);
    h(`<div class="topbar">${playerBar(c, st)}
        <button class="iconbtn" id="bd" title="Lencana">🏅</button>
        <button class="iconbtn" id="snd">${Sound.isMuted() ? '🔇' : '🔊'}</button>
        <button class="iconbtn" id="out" title="Keluar">🚪</button></div>
      <div class="chips mb"><span class="chip">⭐ ${st.xp} XP</span><span class="chip">🏆 ${st.cleared}/${totalTopics()} bab tuntas</span><span class="chip">🎯 ${st.at.length} latihan</span><span class="chip">📖 ${Object.keys(Store.readsOf(c.id)).length}/${totalTopics()} materi dipelajari</span></div>
      <div class="h2">🗺️ PILIH DUNIA (MATA PELAJARAN)</div>
      <div class="grid three">${BANK.map(s => {
        const done = s.topics.filter(t => (st.best[s.id + '|' + t.id] || {}).best >= PASS).length;
        const stars = s.topics.reduce((n, t) => n + starsOf((st.best[s.id + '|' + t.id] || {}).best || 0), 0);
        return `<div class="world" data-s="${s.id}" style="--c1:${s.c1};--c2:${s.c2}"><div class="wstars">★ ${stars}/${s.topics.length * 3}</div>
          <div class="wicon">${s.icon}</div><div class="wname">${esc(s.name)}</div><div class="wsub">${s.topics.length} level • ${done} tuntas</div>
          <div class="wprog"><i style="width:${done / s.topics.length * 100}%"></i></div></div>`;
      }).join('')}</div>`);
    on('.world', 'click', (e, el) => { Sound.select(); screenTopics(el.dataset.s); });
    document.getElementById('out').onclick = () => { Sound.back(); screenHome(); };
    document.getElementById('bd').onclick = () => { Sound.click(); screenBadges(); };
    document.getElementById('snd').onclick = e => { e.currentTarget.textContent = Sound.toggle() ? '🔇' : '🔊'; };
    resumeCheck();
  }

  function screenBadges() {
    const c = Store.child(S.childId), st = statsOf(c.id);
    h(`<div class="topbar"><button class="iconbtn" id="bk">←</button><div class="h2" style="margin:0">🏅 LENCANA</div></div>
      <div class="panel"><div class="badges">${BANK.length && BADGES.map(b => `<div class="badge ${b.t(st) ? '' : 'locked'}"><div class="bi">${b.i}</div><div class="bn">${b.n}</div><div class="bd">${b.d}</div></div>`).join('')}</div></div>`);
    document.getElementById('bk').onclick = () => { Sound.back(); screenLobby(); };
  }

  function screenTopics(sid) {
    const s = subj(sid), c = Store.child(S.childId), st = statsOf(c.id), reads = Store.readsOf(c.id);
    h(`<div class="topbar"><button class="iconbtn" id="bk">←</button><div style="font-size:34px">${s.icon}</div><div class="h2" style="margin:0">${esc(s.name)}</div></div>
      <div class="grid">${s.topics.map((t, i) => {
        const b = st.best[s.id + '|' + t.id];
        return `<div class="panel level ${b && b.best >= PASS ? 'cleared' : ''}" data-t="${t.id}" style="--c:${s.c1}">
          <div class="num">${b && b.best >= PASS ? '✓' : i + 1}</div>
          <div style="flex:1"><div class="ltitle">${esc(t.title)}</div>
          <div class="lmeta">${reads[s.id + '/' + t.id] ? '<span style="color:var(--green)">📖 Sudah belajar</span> • ' : ''}${Math.min(CFG.soalPerSesi || 20, t.q.length)} soal • ${b ? `Skor terbaik ${b.best} • ${b.count}× main` : 'Belum dimainkan'}</div></div>
          ${starHTML(b ? starsOf(b.best) : 0)}</div>`;
      }).join('')}</div>`);
    document.getElementById('bk').onclick = () => { Sound.back(); screenLobby(); };
    on('.level', 'click', (e, el) => {
      const t = topic(sid, el.dataset.t);
      Sound.click();
      levelMenu(sid, t.id, () => screenTopics(sid));
    });
  }

  /* pilihan saat bab diklik: Belajar atau Latihan */
  function levelMenu(sid, tid, back) {
    const s = subj(sid), t = topic(sid, tid), hasM = !!materiOf(sid, tid);
    const read = Store.readsOf(S.childId)[sid + '/' + tid];
    modal(`<div class="center"><div style="font-size:50px">${s.icon}</div><div class="h2">${esc(t.title)}</div>
      <div class="grid mt" style="gap:12px">
        ${hasM ? `<button class="btn yellow block" data-learn>📖 BELAJAR MATERI${read ? ' <span style="font-size:12px">(✔ sudah)</span>' : ''}</button>` : ''}
        <button class="btn green block" data-go>▶ MULAI LATIHAN (${Math.min(CFG.soalPerSesi || 20, t.q.length)} soal)</button>
        <button class="btn ghost block" data-x>Nanti</button></div>
      <p class="muted mt" style="font-size:13px">⭐ 90+ = 3 bintang • ${PASS}+ = 2 bintang • 60+ = 1 bintang</p></div>`,
      (r, close) => {
        r.querySelector('[data-x]').onclick = close;
        r.querySelector('[data-go]').onclick = () => { close(); startQuiz(sid, tid); };
        const l = r.querySelector('[data-learn]'); l && (l.onclick = () => { close(); Sound.click(); screenMateri(sid, tid, back); });
      });
  }

  /* =========================================================
     BELAJAR (rangkuman materi)
     ========================================================= */
  const materiOf = (sid, tid) => (window.MATERI || {})[sid + '/' + tid];
  function screenMateri(sid, tid, back) {
    const s = subj(sid), t = topic(sid, tid), m = materiOf(sid, tid);
    if (!m) return back();
    let hide = false;
    h(`<div class="topbar"><button class="iconbtn" id="bk">←</button><div style="font-size:34px">${s.icon}</div>
        <div style="flex:1;min-width:0"><div class="lvl">📖 BELAJAR • ${esc(s.name.toUpperCase())}</div><div class="pname" style="white-space:normal">${esc(t.title)}</div></div></div>
      <div class="panel m-intro"><div class="row between"><b>🎯 Intinya</b>
        <button class="btn small ghost" id="hidekeys" title="Sembunyikan kata kunci untuk menguji hafalan">🙈 Mode Hafalan</button></div>
        <p class="mt">${fmt(m.intro)}</p></div>
      <div id="hidehint" class="hint center" style="display:none;margin:10px 0">Kata kunci disembunyikan. Coba ingat dulu, lalu <b>ketuk</b> kotaknya untuk membuka 👀</div>
      <div class="grid mt" id="msecs" style="gap:14px">${m.s.map((sec, i) => `
        <div class="panel msec" style="--c:${s.c1}">
          <div class="mhead"><span class="mnum">${sec.i || i + 1}</span><span class="mtitle">${i + 1}. ${esc(sec.t)}</span></div>
          <ul class="mlist">${sec.p.map(p => `<li>${fmt(p)}</li>`).join('')}</ul></div>`).join('')}
      </div>
      ${m.ingat && m.ingat.length ? `<div class="panel mt m-ingat"><div class="mhead"><span class="mnum">🧠</span><span class="mtitle">Cara Mudah Menghafal</span></div>
        <ul class="mlist">${m.ingat.map(p => `<li>${fmt(p)}</li>`).join('')}</ul></div>` : ''}
      <div class="panel mt center">
        <p><b>Sudah paham materinya?</b> Uji dirimu dengan latihan soal bab ini!</p>
        <div class="grid mt" style="gap:12px"><button class="btn green block" id="done">✅ Sudah paham — lanjut LATIHAN ▶</button>
        <button class="btn ghost block" id="later">Tandai sudah belajar & kembali</button></div></div>`);
    const mark = () => { const first = !Store.readsOf(S.childId)[sid + '/' + tid]; Store.markRead(S.childId, sid + '/' + tid); if (first) toast('📖 Materi ditandai sudah dipelajari!'); };
    document.getElementById('bk').onclick = () => { Sound.back(); back(); };
    document.getElementById('done').onclick = () => { mark(); startQuiz(sid, tid); };
    document.getElementById('later').onclick = () => { mark(); Sound.ok(); back(); };
    document.getElementById('hidekeys').onclick = e => {
      hide = !hide; Sound.click();
      document.getElementById('app').classList.toggle('hide-keys', hide);
      e.currentTarget.textContent = hide ? '👀 Tampilkan semua' : '🙈 Mode Hafalan';
      document.getElementById('hidehint').style.display = hide ? 'block' : 'none';
      document.querySelectorAll('.mlist b, .m-intro b').forEach(b => b.classList.remove('peek'));
    };
    document.querySelectorAll('.mlist b, .m-intro p b').forEach(b => b.addEventListener('click', () => { if (hide) { b.classList.toggle('peek'); Sound.select(); } }));
  }

  /* =========================================================
     KUIS
     ========================================================= */
  let Q = null; let timerInt = null;
  const QKEY = 'aj_quiz';
  const saveQ = () => { try { Q ? localStorage.setItem(QKEY, JSON.stringify(Q)) : localStorage.removeItem(QKEY); } catch (e) {} };

  function resumeCheck() {
    let saved = null; try { saved = JSON.parse(localStorage.getItem(QKEY)); } catch (e) {}
    if (!saved || saved.childId !== S.childId || !topic(saved.sid, saved.tid)) return;
    const t = topic(saved.sid, saved.tid);
    modal(`<div class="h2">⏸️ Lanjutkan permainan?</div><p class="muted">Kamu belum menyelesaikan <b>${esc(t.title)}</b> (${saved.answers.filter(a => a != null).length}/${saved.items.length} terjawab).</p>
      <div class="row mt" style="justify-content:flex-end"><button class="btn ghost small" data-x>Buang</button><button class="btn green small" data-ok>Lanjut</button></div>`,
      (r, close) => {
        r.querySelector('[data-x]').onclick = () => { localStorage.removeItem(QKEY); close(); };
        r.querySelector('[data-ok]').onclick = () => { close(); Q = saved; Q.resumedAt = Date.now(); screenQuiz(); };
      });
  }

  function startQuiz(sid, tid) {
    const t = topic(sid, tid);
    let idx = t.q.map((_, i) => i);
    if (CFG.acakSoal !== false) idx = shuffle(idx);
    idx = idx.slice(0, Math.min(CFG.soalPerSesi || 20, idx.length));
    Q = {
      childId: S.childId, sid, tid, cur: 0, elapsed: 0, resumedAt: Date.now(),
      items: idx.map(qi => { const n = t.q[qi].o.length; let ord = [...Array(n).keys()]; if (CFG.acakPilihan !== false) ord = shuffle(ord); return { qi, ord }; }),
      answers: idx.map(() => null)
    };
    Sound.start(); saveQ(); screenQuiz();
  }
  const elapsed = () => Q.elapsed + Math.floor((Date.now() - Q.resumedAt) / 1000);

  /* Mode tampilan: 1 soal per halaman atau beberapa soal per halaman (default dari config) */
  const perPage = () => CFG.soalPerHalaman || 1;
  const optHTML = (q, it, i) => it.ord.map((oi, k) => `<button class="opt ${Q.answers[i] === oi ? 'sel' : ''}" data-i="${i}" data-o="${oi}"><span class="key">${'ABCDE'[k]}</span><span>${fmt(q.o[oi])}</span></button>`).join('');

  function quizHead(label) {
    const answered = Q.answers.filter(a => a != null).length;
    return `<div class="quiz-head">
        <button class="iconbtn" id="quit" title="Keluar">✖</button>
        <div class="qprog"><div class="row between"><span class="qcount">${label}</span><span class="timer" id="tm">⏱ ${fmtDur(elapsed())}</span></div>
        <div class="xpbar"><i id="qbar" style="width:${answered / Q.items.length * 100}%"></i><span id="qbartxt">${answered}/${Q.items.length} terjawab</span></div></div>
</div>`;
  }
  function bindQuizCommon() {
    clearInterval(timerInt);
    timerInt = setInterval(() => { const el = document.getElementById('tm'); if (!el || !Q) return clearInterval(timerInt); el.textContent = '⏱ ' + fmtDur(elapsed()); }, 1000);
    [document.getElementById('fin'), document.getElementById('fin2')].forEach(b => b && (b.onclick = askFinish));
    document.getElementById('quit').onclick = () => confirmBox('Keluar dari level?', 'Jawabanmu tersimpan sementara. Kamu bisa melanjutkan nanti dari lobi.', 'Keluar', () => { clearInterval(timerInt); Q.elapsed = elapsed(); Q.resumedAt = Date.now(); saveQ(); Q = null; screenLobby(); });
  }
  const qnavHTML = (isCur) => `<div class="qnav">${Q.items.map((_, i) => `<button class="${Q.answers[i] != null ? 'ans' : ''} ${isCur(i) ? 'cur' : ''}" data-i="${i}">${i + 1}</button>`).join('')}</div>`;

  function screenQuiz() {
    if (perPage() > 1) return screenQuizPage();
    const s = subj(Q.sid), t = topic(Q.sid, Q.tid), it = Q.items[Q.cur], q = t.q[it.qi];
    const isLast = Q.cur === Q.items.length - 1;
    h(`${quizHead(`SOAL ${Q.cur + 1}/${Q.items.length}`)}
      <div class="panel qcard">
        <div class="muted" style="font-size:13px;font-weight:800">${s.icon} ${esc(s.name)} • ${esc(t.title)}</div>
        <div class="qtext mt">${fmt(q.q)}</div>
        <div class="options">${optHTML(q, it, Q.cur)}</div>
        <div class="row between mt2">
          <button class="btn ghost" id="prev" ${Q.cur ? '' : 'disabled'}>◀ <span class="hide-sm">Sebelumnya</span></button>
          ${isLast ? `<button class="btn pink" id="fin">🏁 SELESAI</button>` : `<button class="btn" id="next"><span class="hide-sm">Berikutnya</span> ▶</button>`}
        </div>
        ${qnavHTML(i => i === Q.cur)}
        ${isLast ? '' : `<div class="center mt"><button class="btn small pink" id="fin2">🏁 Selesai & lihat nilai</button></div>`}
      </div>`);
    bindQuizCommon();
    on('.opt', 'click', (e, el) => {
      Q.answers[Q.cur] = +el.dataset.o; Sound.select(); saveQ();
      document.querySelectorAll('.opt').forEach(b => b.classList.toggle('sel', b === el));
      setTimeout(() => { if (Q && Q.cur < Q.items.length - 1) { Q.cur++; saveQ(); screenQuiz(); } else if (Q) screenQuiz(); }, 280);
    });
    on('.qnav button', 'click', (e, el) => { Q.cur = +el.dataset.i; Sound.click(); saveQ(); screenQuiz(); });
    const p = document.getElementById('prev'); p && (p.onclick = () => { Q.cur--; Sound.click(); saveQ(); screenQuiz(); });
    const n = document.getElementById('next'); n && (n.onclick = () => { Q.cur++; Sound.click(); saveQ(); screenQuiz(); });
  }

  function screenQuizPage(scrollTo) {
    const s = subj(Q.sid), t = topic(Q.sid, Q.tid), pp = perPage(), total = Q.items.length;
    const pages = Math.ceil(total / pp), pg = Math.floor(Q.cur / pp), start = pg * pp, end = Math.min(total, start + pp);
    const isLast = pg === pages - 1;
    let cards = '';
    for (let i = start; i < end; i++) {
      const it = Q.items[i], q = t.q[it.qi];
      cards += `<div class="panel qcard qpage ${Q.answers[i] != null ? 'done' : ''}" id="qc${i}">
        <div class="row between"><span class="qnum">SOAL ${i + 1}</span><span class="qstat">${Q.answers[i] != null ? '✔ terjawab' : 'belum dijawab'}</span></div>
        <div class="qtext mt">${fmt(q.q)}</div>
        <div class="options">${optHTML(q, it, i)}</div></div>`;
    }
    h(`${quizHead(`HALAMAN ${pg + 1}/${pages} • SOAL ${start + 1}–${end}`)}
      <div class="muted mb" style="font-size:13px;font-weight:800">${s.icon} ${esc(s.name)} • ${esc(t.title)}</div>
      <div class="grid" style="gap:14px">${cards}</div>
      <div class="panel mt">
        <div class="row between">
          <button class="btn ghost" id="pprev" ${pg ? '' : 'disabled'}>◀ <span class="hide-sm">Halaman sebelumnya</span></button>
          ${isLast ? `<button class="btn pink" id="fin">🏁 SELESAI</button>` : `<button class="btn" id="pnext"><span class="hide-sm">Halaman berikutnya</span> ▶</button>`}
        </div>
        ${qnavHTML(i => i >= start && i < end)}
        ${isLast ? '' : `<div class="center mt"><button class="btn small pink" id="fin2">🏁 Selesai & lihat nilai</button></div>`}
      </div>`);
    bindQuizCommon();
    on('.opt', 'click', (e, el) => {
      const i = +el.dataset.i; Q.answers[i] = +el.dataset.o; Q.cur = i; Sound.select(); saveQ();
      const card = document.getElementById('qc' + i);
      card.querySelectorAll('.opt').forEach(b => b.classList.toggle('sel', b === el));
      card.classList.add('done'); card.querySelector('.qstat').textContent = '✔ terjawab';
      const nb = document.querySelector(`.qnav button[data-i="${i}"]`); nb && nb.classList.add('ans');
      const answered = Q.answers.filter(a => a != null).length;
      document.getElementById('qbar').style.width = (answered / total * 100) + '%';
      document.getElementById('qbartxt').textContent = `${answered}/${total} terjawab`;
      // gulir lembut ke soal berikutnya di halaman ini yang belum dijawab
      for (let j = i + 1; j < end; j++) if (Q.answers[j] == null) { setTimeout(() => { const c = document.getElementById('qc' + j); c && c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 250); break; }
    });
    on('.qnav button', 'click', (e, el) => { const i = +el.dataset.i; Sound.click(); Q.cur = i; saveQ(); screenQuizPage(i); });
    const p = document.getElementById('pprev'); p && (p.onclick = () => { Q.cur = (pg - 1) * pp; Sound.click(); saveQ(); screenQuiz(); });
    const n = document.getElementById('pnext'); n && (n.onclick = () => {
      Q.cur = (pg + 1) * pp; Sound.click(); saveQ(); screenQuiz();
      const left = Q.answers.slice(start, end).filter(a => a == null).length;
      if (left) toast(`⚠️ Ada ${left} soal di halaman tadi yang belum dijawab`, 2400);
    });
    if (scrollTo != null) { const c = document.getElementById('qc' + scrollTo); c && setTimeout(() => c.scrollIntoView({ block: 'start' }), 30); }
  }

  function askFinish() {
    const left = Q.answers.filter(a => a == null).length;
    if (left) confirmBox('Masih ada soal kosong!', `${left} soal belum dijawab. Soal kosong dihitung salah. Yakin mau selesai?`, 'Ya, selesai', finishQuiz);
    else confirmBox('Kumpulkan jawaban?', 'Semua soal sudah dijawab. Siap lihat nilaimu?', '🏁 Lihat nilai', finishQuiz);
  }

  function finishQuiz() {
    clearInterval(timerInt);
    const t = topic(Q.sid, Q.tid);
    const before = statsOf(Q.childId);
    const correct = Q.items.reduce((n, it, i) => n + (Q.answers[i] === (t.q[it.qi].a || 0) ? 1 : 0), 0);
    const total = Q.items.length;
    const score = Math.round(correct / total * 100);
    const stars = starsOf(score);
    const xp = correct * 10 + stars * 15 + (score === 100 ? 50 : 0);
    const at = Store.addAttempt({
      childId: Q.childId, subjectId: Q.sid, topicId: Q.tid, date: Date.now(), durationSec: elapsed(),
      total, correct, score, xp, items: Q.items.map((it, i) => ({ qi: it.qi, ord: it.ord, a: Q.answers[i] }))
    });
    Q = null; saveQ();
    const after = statsOf(at.childId);
    const newBadges = BADGES.filter(b => b.t(after) && !b.t(before));
    screenResult(at, after.level > before.level ? after.level : 0, newBadges);
  }

  function screenResult(at, levelUp, newBadges) {
    const s = subj(at.subjectId), t = topic(at.subjectId, at.topicId), st = starsOf(at.score);
    const msg = at.score === 100 ? 'SEMPURNA! KAMU JUARA! 👑' : at.score >= 90 ? 'LUAR BIASA! 🔥' : at.score >= PASS ? 'LEVEL TUNTAS! 🎉' : at.score >= 60 ? 'HAMPIR! AYO COBA LAGI 💪' : 'JANGAN MENYERAH! 🛡️';
    const color = at.score >= PASS ? 'var(--green)' : at.score >= 60 ? 'var(--yellow)' : 'var(--red)';
    h(`<div style="max-width:620px;margin:0 auto" class="center">
      <div class="pixel" style="font-size:12px;color:var(--cyan)">${s.icon} ${esc(t.title)}</div>
      <div class="result-stars mt">${[0, 1, 2].map(i => `<span style="color:${i < st ? 'var(--yellow)' : '#ffffff25'}">★</span>`).join('')}</div>
      <div class="result-score" style="color:${color};text-shadow:0 0 30px ${color}">${at.score}</div>
      <div class="h2">${msg}</div>
      <div class="grid three mt" style="grid-template-columns:repeat(3,1fr)">
        <div class="statbox"><b style="color:var(--green)">${at.correct}</b><span>Benar</span></div>
        <div class="statbox"><b style="color:var(--red)">${at.total - at.correct}</b><span>Salah</span></div>
        <div class="statbox"><b style="color:var(--yellow)">+${at.xp}</b><span>XP</span></div></div>
      <p class="muted mt">⏱ Waktu: ${fmtDur(at.durationSec)}</p>
      ${levelUp ? `<div class="panel mt" style="border-color:var(--yellow)"><div class="pixel" style="color:var(--yellow)">⬆ LEVEL UP! SEKARANG LV ${levelUp}</div></div>` : ''}
      ${newBadges.length ? `<div class="panel mt"><div class="pixel" style="font-size:11px;color:var(--cyan)">LENCANA BARU!</div><div class="badges mt">${newBadges.map(b => `<div class="badge"><div class="bi">${b.i}</div><div class="bn">${b.n}</div></div>`).join('')}</div></div>` : ''}
      <div class="grid mt2" style="gap:12px">
        <button class="btn yellow block" id="rv">📝 LIHAT PEMBAHASAN</button>
        ${materiOf(at.subjectId, at.topicId) ? `<button class="btn ghost block" id="mt">📖 Pelajari lagi materinya</button>` : ''}
        <div class="row" style="gap:12px"><button class="btn block" style="flex:1" id="again">🔁 Main lagi</button><button class="btn ghost" style="flex:1" id="map">🗺️ Peta</button></div>
      </div></div>`);
    if (at.score >= PASS) { Sound.win(); confetti(); } else Sound.lose();
    if (levelUp) setTimeout(Sound.levelup, 900);
    document.getElementById('rv').onclick = () => { Sound.click(); screenReview(at, () => screenResult(at, 0, [])); };
    const mt = document.getElementById('mt'); mt && (mt.onclick = () => { Sound.click(); screenMateri(at.subjectId, at.topicId, () => screenResult(at, 0, [])); });
    document.getElementById('again').onclick = () => startQuiz(at.subjectId, at.topicId);
    document.getElementById('map').onclick = () => { Sound.back(); screenTopics(at.subjectId); };
  }

  /* ---------- pembahasan (dipakai anak & orang tua) ---------- */
  function screenReview(at, back, parentView) {
    const s = subj(at.subjectId), t = topic(at.subjectId, at.topicId);
    let filter = at.correct < at.total ? 'wrong' : 'all';
    const draw = () => {
      const rows = at.items.map((it, i) => {
        const q = t.q[it.qi]; if (!q) return '';
        const key = q.a || 0, ok = it.a === key;
        if (filter === 'wrong' && ok) return '';
        const ord = it.ord || q.o.map((_, k) => k);
        return `<div class="panel review-item ${ok ? '' : 'bad'}">
          <div class="row between"><b>Soal ${i + 1}</b><span class="tag ${ok ? 'ok' : it.a == null ? 'skip' : 'no'}">${ok ? '✔ BENAR' : it.a == null ? 'TIDAK DIJAWAB' : '✘ SALAH'}</span></div>
          <div class="qtext mt" style="font-size:17px">${fmt(q.q)}</div>
          <div class="options" style="margin-top:12px">${ord.map((oi, k) => `<div class="opt ${oi === key ? 'correct' : oi === it.a ? 'wrong' : ''}" style="cursor:default"><span class="key">${'ABCDE'[k]}</span><span>${fmt(q.o[oi])}</span></div>`).join('')}</div>
          ${q.e ? `<div class="explain">💡 <b>Penjelasan:</b> ${fmt(q.e)}</div>` : ''}
        </div>`;
      }).join('');
      h(`<div class="topbar"><button class="iconbtn" id="bk">←</button><div><div class="h2" style="margin:0">📖 PEMBAHASAN</div>
          <div class="muted" style="font-size:13px;font-weight:800">${s.icon} ${esc(t.title)} • Nilai ${at.score} • ${fmtDate(at.date)}</div></div></div>
        <div class="tabs"><button data-f="wrong" class="${filter === 'wrong' ? 'on' : ''}">✘ Yang salah (${at.total - at.correct})</button><button data-f="all" class="${filter === 'all' ? 'on' : ''}">Semua soal (${at.total})</button></div>
        ${rows || '<div class="panel center"><div style="font-size:50px">🏆</div><p class="mt">Tidak ada jawaban salah. Hebat!</p></div>'}
        ${parentView ? '' : `<div class="row center mt2">${materiOf(at.subjectId, at.topicId) ? '<button class="btn yellow" id="study">📖 Pelajari materi</button>' : ''}<button class="btn" id="again">🔁 Coba lagi level ini</button></div>`}`);
      document.getElementById('bk').onclick = () => { Sound.back(); back(); };
      on('.tabs button', 'click', (e, el) => { filter = el.dataset.f; Sound.click(); draw(); });
      const ag = document.getElementById('again'); ag && (ag.onclick = () => startQuiz(at.subjectId, at.topicId));
      const sd = document.getElementById('study'); sd && (sd.onclick = () => screenMateri(at.subjectId, at.topicId, draw));
    };
    draw();
  }

  /* =========================================================
     DASHBOARD ORANG TUA
     ========================================================= */
  let parentTab = null;
  function screenParent() {
    if (!S.parent) return screenHome();
    const kids = Store.children;
    if (!parentTab || !Store.child(parentTab)) parentTab = kids[0] && kids[0].id;
    const c = parentTab && Store.child(parentTab);
    const st = c ? statsOf(c.id) : null;
    let body = '<div class="panel center muted">Belum ada anak. Tambahkan lewat tombol 👥 Kelola Anak.</div>';
    if (c) {
      const recent = st.at.slice(-20);
      const weak = [];
      BANK.forEach(s => s.topics.forEach(t => { const b = st.best[s.id + '|' + t.id]; if (b && b.best < PASS) weak.push({ s, t, b }); }));
      const lastAct = st.at.length ? fmtDate(st.at[st.at.length - 1].date) : '-';
      body = `
      <div class="grid three">
        <div class="statbox"><b>${st.at.length}</b><span>Total latihan</span></div>
        <div class="statbox"><b class="${''}" style="color:${st.avg >= PASS ? 'var(--green)' : st.avg >= 60 ? 'var(--yellow)' : 'var(--red)'}">${st.at.length ? st.avg : '-'}</b><span>Rata-rata nilai</span></div>
        <div class="statbox"><b style="color:var(--cyan)">${st.cleared}/${totalTopics()}</b><span>Bab tuntas (≥${PASS})</span></div>
        <div class="statbox"><b>${fmtDur(st.time)}</b><span>Total waktu latihan</span></div>
        <div class="statbox"><b style="color:var(--yellow)">${Object.keys(Store.readsOf(c.id)).length}/${totalTopics()}</b><span>Materi dipelajari</span></div>
        <div class="statbox"><b style="color:var(--yellow)">LV ${st.level}</b><span>${st.xp} XP • ${st.rank}</span></div>
        <div class="statbox"><b style="font-size:11px;line-height:1.6">${lastAct}</b><span>Terakhir aktif</span></div>
      </div>
      ${recent.length ? `<div class="panel mt"><div class="row between"><b>📈 ${recent.length} nilai terakhir</b><span class="muted" style="font-size:12px">garis kuning = batas tuntas ${PASS}</span></div>
        <div style="position:relative"><div style="position:absolute;left:0;right:0;bottom:${PASS * .9}px;border-top:2px dashed var(--yellow);opacity:.6"></div>
        <div class="sparkbars">${recent.map(a => `<i title="${esc(subj(a.subjectId) ? subj(a.subjectId).name : '')}: ${a.score}" style="height:${Math.max(4, a.score * .9)}px;background:${a.score >= PASS ? 'var(--green)' : a.score >= 60 ? 'var(--yellow)' : 'var(--red)'}"></i>`).join('')}</div></div></div>` : ''}
      ${weak.length ? `<div class="panel mt" style="border-color:var(--red)"><b>⚠️ Perlu diperkuat</b><p class="muted" style="font-size:13px">Bab yang sudah dicoba tapi skor terbaik masih di bawah ${PASS}:</p>
        <div class="chips mt">${weak.map(w => `<span class="chip">${w.s.icon} ${esc(w.t.title)} <span class="score-pill ${pillClass(w.b.best)}">${w.b.best}</span></span>`).join('')}</div></div>` : ''}
      <div class="panel mt"><b>📚 Progres per mata pelajaran</b>
        <div class="tabs mt" id="stabs">${BANK.map((s, i) => `<button data-s="${s.id}" class="${i ? '' : 'on'}">${s.icon} ${esc(s.short || s.name)}</button>`).join('')}</div>
        <div class="table-wrap" id="stable"></div></div>
      <div class="panel mt"><b>🕹️ Riwayat latihan</b> <span class="muted" style="font-size:13px">(klik untuk lihat detail jawaban)</span>
        <div class="table-wrap mt"><table class="t"><thead><tr><th>Waktu</th><th>Mapel / Bab</th><th>Nilai</th><th>Benar</th><th>Durasi</th></tr></thead><tbody>
        ${st.at.slice().reverse().slice(0, 50).map(a => { const s = subj(a.subjectId), t = topic(a.subjectId, a.topicId); return `<tr class="click" data-a="${a.id}"><td>${fmtDate(a.date)}</td><td>${s ? s.icon : ''} ${t ? esc(t.title) : '(bab dihapus)'}</td><td><span class="score-pill ${pillClass(a.score)}">${a.score}</span></td><td>${a.correct}/${a.total}</td><td>${fmtDur(a.durationSec || 0)}</td></tr>`; }).join('') || '<tr><td colspan="5" class="muted">Belum ada latihan.</td></tr>'}
        </tbody></table></div></div>`;
    }
    h(`<div class="topbar"><div class="avatar" style="background:linear-gradient(135deg,var(--cyan),var(--purple))">🛡️</div>
        <div><div class="pname">Markas ${esc(Store.family.parentName)}</div><div class="lvl">DASHBOARD ORANG TUA</div></div><div class="spacer"></div>
        ${Store.isCloud() ? '<button class="iconbtn" id="sync" title="Muat ulang data online">🔄</button>' : ''}
        <button class="btn small ghost" id="kids">👥 Kelola Anak</button>
        <button class="iconbtn" id="set" title="Pengaturan">⚙️</button>
        <button class="iconbtn" id="out" title="Keluar">🚪</button></div>
      ${kids.length > 1 ? `<div class="tabs">${kids.map(k => `<button data-k="${k.id}" class="${k.id === parentTab ? 'on' : ''}">${k.avatar} ${esc(k.name)}</button>`).join('')}</div>` : c ? `<div class="h2">${c.avatar} ${esc(c.name)}</div>` : ''}
      ${body}`);
    on('[data-k]', 'click', (e, el) => { parentTab = el.dataset.k; screenParent(); });
    on('tr[data-a]', 'click', (e, el) => { const a = Store.attempts.find(x => x.id === el.dataset.a); if (a && topic(a.subjectId, a.topicId)) screenReview(a, screenParent, true); });
    document.getElementById('out').onclick = () => { S.parent = false; screenHome(); };
    document.getElementById('kids').onclick = screenManageKids;
    document.getElementById('set').onclick = screenSettings;
    const sy = document.getElementById('sync');
    sy && (sy.onclick = async () => { sy.textContent = '⏳'; try { await Store.refresh(); toast('Data terbaru dimuat ☁️'); } catch (e) { toast('Gagal sinkron: ' + e.message); } screenParent(); });
    if (c) {
      const rds = Store.readsOf(c.id);
      const drawTable = sid => {
        const s = subj(sid);
        document.getElementById('stable').innerHTML = `<table class="t"><thead><tr><th>Bab</th><th>Materi</th><th>Main</th><th>Terbaik</th><th>Terakhir</th><th>Bintang</th><th>Tgl terakhir</th></tr></thead><tbody>
          ${s.topics.map(t => { const b = st.best[s.id + '|' + t.id]; const rd = rds[s.id + '/' + t.id]; return `<tr><td>${esc(t.title)}</td><td>${rd ? '<span style="color:var(--green)" title="' + fmtDate(rd) + '">✔ dibaca</span>' : '<span class="muted">-</span>'}</td><td>${b ? b.count + '×' : '-'}</td><td><span class="score-pill ${pillClass(b && b.best)}">${b ? b.best : '-'}</span></td><td><span class="score-pill ${pillClass(b && b.last)}">${b ? b.last : '-'}</span></td><td>${starHTML(b ? starsOf(b.best) : 0)}</td><td>${b ? fmtDate(b.lastDate) : '-'}</td></tr>`; }).join('')}</tbody></table>`;
      };
      on('#stabs button', 'click', (e, el) => { document.querySelectorAll('#stabs button').forEach(b => b.classList.toggle('on', b === el)); drawTable(el.dataset.s); });
      drawTable(BANK[0].id);
    }
  }

  function screenManageKids() {
    const kids = Store.children;
    h(`<div class="topbar"><button class="iconbtn" id="bk">←</button><div class="h2" style="margin:0">👥 KELOLA ANAK</div></div>
      <div class="grid">${kids.map(k => `<div class="panel row between"><div class="row"><div class="avatar">${k.avatar}</div><div><div class="pname">${esc(k.name)}</div><div class="muted" style="font-size:13px">${Store.attemptsOf(k.id).length} latihan</div></div></div>
        <div class="row"><button class="btn small ghost" data-e="${k.id}">✏️ Ubah</button><button class="btn small red" data-d="${k.id}">🗑️</button></div></div>`).join('')}</div>
      <button class="btn yellow mt2" id="add">➕ Tambah anak</button>`);
    document.getElementById('bk').onclick = screenParent;
    document.getElementById('add').onclick = () => kidForm();
    on('[data-e]', 'click', (e, el) => kidForm(Store.child(el.dataset.e)));
    on('[data-d]', 'click', (e, el) => { const k = Store.child(el.dataset.d); confirmBox('Hapus ' + esc(k.name) + '?', 'Semua riwayat latihan anak ini juga akan terhapus dan tidak bisa dikembalikan.', 'Hapus', async () => { await Store.removeChild(k.id); toast('Dihapus'); screenManageKids(); }, true); });
  }
  function kidForm(k) {
    let av = k ? k.avatar : AVATARS[Math.floor(Math.random() * AVATARS.length)];
    modal(`<div class="h2">${k ? '✏️ Ubah' : '➕ Tambah'} anak</div>
      <label class="f">Nama</label><input class="in" id="kn" value="${k ? esc(k.name) : ''}">
      <label class="f">Avatar</label><div class="avatars" id="kav">${AVATARS.map(a => `<button data-a="${a}" class="${a === av ? 'sel' : ''}">${a}</button>`).join('')}</div>
      <label class="f">PIN anak (4 angka)${k ? ' — kosongkan jika tidak diubah' : ''}</label><input class="in" id="kp" type="password" inputmode="numeric" maxlength="4">
      <div class="err" id="kerr"></div>
      <div class="row mt" style="justify-content:flex-end"><button class="btn ghost small" data-x>Batal</button><button class="btn yellow small" data-ok>Simpan</button></div>`,
      (r, close) => {
        r.querySelectorAll('#kav button').forEach(b => b.onclick = () => { r.querySelectorAll('#kav button').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); av = b.dataset.a; });
        r.querySelector('[data-x]').onclick = close;
        r.querySelector('[data-ok]').onclick = () => {
          const n = r.querySelector('#kn').value.trim(), p = r.querySelector('#kp').value.trim(), err = r.querySelector('#kerr');
          if (!n) return err.textContent = 'Isi nama.';
          if ((!k || p) && !/^\d{4}$/.test(p)) return err.textContent = 'PIN harus 4 angka.';
          if (k) Store.updateChild(k.id, { name: n, avatar: av, pin: p || null }); else Store.addChild(n, av, p);
          close(); toast('Tersimpan ✅'); screenManageKids();
        };
      });
  }

  function screenSettings() {
    h(`<div class="topbar"><button class="iconbtn" id="bk">←</button><div class="h2" style="margin:0">⚙️ PENGATURAN</div></div>
      <div class="panel"><b>🔑 Ganti PIN orang tua</b>
        <label class="f">PIN baru (4–6 angka)</label><input class="in" id="np" type="password" inputmode="numeric" maxlength="6">
        <button class="btn small mt" id="savepin">Simpan PIN</button></div>
      <div class="panel mt"><b>💾 Cadangan data</b><p class="muted" style="font-size:14px">${Store.isCloud() ? 'Data tersimpan online (Firebase). Cadangan tetap bisa diunduh.' : 'Data tersimpan di browser perangkat ini. Unduh cadangan secara berkala, atau pindahkan ke perangkat lain dengan fitur impor.'}</p>
        <div class="row mt"><button class="btn small" id="exp">⬇️ Unduh cadangan</button><label class="btn small ghost">⬆️ Impor cadangan<input type="file" id="imp" accept=".json" hidden></label></div></div>
      <div class="panel mt"><b>ℹ️ Bank soal</b><p class="muted" style="font-size:14px">${BANK.length} mata pelajaran • ${totalTopics()} bab • ${BANK.reduce((n, s) => n + s.topics.reduce((m, t) => m + t.q.length, 0), 0)} soal</p></div>
      <div class="panel mt" style="border-color:var(--red)"><b>🧨 Zona bahaya</b>
        <div class="row mt">${Store.isCloud() && Store.cloudUser() ? '<button class="btn small ghost" id="lo">Keluar akun online</button>' : ''}<button class="btn small red" id="reset">Hapus semua data di perangkat ini</button></div></div>`);
    document.getElementById('bk').onclick = screenParent;
    document.getElementById('savepin').onclick = () => { const p = val('np'); if (!/^\d{4,6}$/.test(p)) return toast('PIN harus 4–6 angka'); Store.setParentPin(p); toast('PIN diperbarui ✅'); };
    document.getElementById('exp').onclick = () => {
      const blob = new Blob([Store.exportJSON()], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `asas-simulator-cadangan-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    };
    document.getElementById('imp').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => confirmBox('Impor cadangan?', 'Data saat ini akan diganti dengan isi file cadangan.', 'Impor', async () => { try { await Store.importJSON(r.result); toast('Cadangan dipulihkan ✅'); screenParent(); } catch (er) { toast('Gagal: ' + er.message); } }, true);
      r.readAsText(f);
    };
    const lo = document.getElementById('lo'); lo && (lo.onclick = async () => { await Store.cloudSignOut(); S.parent = false; route(); });
    document.getElementById('reset').onclick = () => confirmBox('Hapus semua data?', 'Semua anak dan riwayat di perangkat ini akan dihapus. Unduh cadangan dulu jika perlu.', 'Hapus semua', () => { Store.resetAll(); S.parent = false; route(); }, true);
  }

  /* =========================================================
     ROUTER AWAL
     ========================================================= */
  function route() {
    if (Store.isCloud() && !Store.cloudUser()) return screenCloudAuth();
    if (!Store.family) return screenSetup();
    if (S.parent) return screenParent();
    if (S.childId && Store.child(S.childId)) return screenLobby();
    screenHome();
  }

  (async () => {
    if (!BANK.length) { h('<div class="panel mt2 center">Bank soal tidak ditemukan. Pastikan folder <b>data/</b> ikut ter-upload.</div>'); return; }
    if (Store.isCloud()) {
      h(`<div class="center" style="margin-top:30vh">${logo()}<p class="pixel mt2" style="font-size:10px">MEMUAT...</p></div>`);
      try { await Store.init(); } catch (e) { console.error(e); toast('Gagal terhubung ke Firebase. Cek config.js'); }
    }
    route();
  })();
})();

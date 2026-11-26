/* Efek suara 8-bit sederhana (WebAudio, tanpa file) */
window.Sound = (() => {
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem('aj_muted') === '1'; } catch (e) {}

  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur = 0.08, type = 'square', vol = 0.06, delay = 0) {
    if (muted) return;
    const a = ac(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    const t = a.currentTime + delay;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  const seq = (notes, step = 0.09, type = 'square') => notes.forEach((f, i) => tone(f, step * 1.1, type, 0.06, i * step));

  return {
    click: () => tone(660, 0.05),
    select: () => tone(880, 0.06, 'triangle', 0.08),
    back: () => tone(330, 0.06),
    error: () => seq([220, 160], 0.1, 'sawtooth'),
    start: () => seq([523, 659, 784, 1047], 0.08),
    win: () => seq([523, 659, 784, 1047, 784, 1047, 1319], 0.1),
    ok: () => seq([523, 784], 0.08),
    lose: () => seq([392, 330, 262, 196], 0.14, 'triangle'),
    levelup: () => seq([659, 784, 988, 1319, 1568], 0.07),
    isMuted: () => muted,
    toggle() { muted = !muted; try { localStorage.setItem('aj_muted', muted ? '1' : '0'); } catch (e) {} return muted; }
  };
})();

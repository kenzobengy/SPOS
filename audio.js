// v62: effetti sonori e pubblico generati dal browser (Web Audio), niente file e niente suoni copiati
let ctx = null, master, sfx, crowd, rev, revGain, noiseBuf, applBuf;
const st = { on: true, sfxVol: 0.8, crowdVol: 0.7, big: false, night: false, excite: 0, bed: null, bedGain: null, nextChant: 20, wet: false };

function makeNoise(sec) {
  const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
function makeApplause(sec) { // tante mani che battono: impulsi brevi sparsi
  const sr = ctx.sampleRate, n = Math.floor(sr * sec), b = ctx.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    for (let k = 0; k < sec * 260; k++) {
      const p = Math.floor(Math.random() * (n - 900)), len = 200 + Math.random() * 500, a = 0.25 + Math.random() * 0.6;
      for (let i = 0; i < len; i++) d[p + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / (len * 0.25));
    }
  }
  return b;
}
function makeImpulse(sec, decay) {
  const sr = ctx.sampleRate, n = Math.floor(sr * sec), b = ctx.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
  return b;
}

export function audioInit(AC) {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try { ctx = AC || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 0 }); /* v86: latenza minima */ } catch (e) { return null; }
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ctx.destination);
  master = ctx.createGain(); master.connect(comp);
  sfx = ctx.createGain(); sfx.connect(master);
  crowd = ctx.createGain(); crowd.connect(master);
  rev = ctx.createConvolver(); rev.buffer = makeImpulse(2.6, 3); revGain = ctx.createGain(); rev.connect(revGain); revGain.connect(master);
  noiseBuf = makeNoise(3); applBuf = makeApplause(4);
  applyVol(); startBed();
  return ctx;
}
export function audioSet(o) { Object.assign(st, o); applyVol(); }
function applyVol() {
  if (!ctx) return;
  const t = ctx.currentTime;
  master.gain.setTargetAtTime(st.on ? 1 : 0, t, 0.05);
  sfx.gain.setTargetAtTime(st.sfxVol, t, 0.05);
  crowd.gain.setTargetAtTime(st.crowdVol * (st.big ? 1.15 : 0.8), t, 0.1);
  revGain.gain.setTargetAtTime(st.big ? 0.32 : 0.12, t, 0.1);
}
const now = () => ctx.currentTime;
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function noise(dest, t, dur, type, freq, q, peak, a = 0.003) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = 0.8 + Math.random() * 0.4;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); env(g, t, a, peak, dur);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 2); s.stop(t + a + dur + 0.05);
  return { s, f, g };
}
function tone(dest, t, f0, f1, dur, peak, type = 'sine', a = 0.002) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = ctx.createGain(); env(g, t, a, peak, dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + a + dur + 0.05);
}
const wetTo = (k) => { const g = ctx.createGain(); g.gain.value = k; g.connect(rev); return g; };

// ---------- effetti in campo ----------
export function sKick(power = 0.6, soft = false) {
  if (!ctx) return; const t = now(), p = Math.max(0.15, Math.min(1, power));
  tone(sfx, t, soft ? 150 : 170, 48, 0.11 + p * 0.06, (soft ? 0.35 : 0.55) * p + 0.1);
  noise(sfx, t, 0.04, 'bandpass', soft ? 1100 : 1700, 1.2, 0.25 * p + 0.05);
  noise(wetTo(0.4), t, 0.05, 'bandpass', 1400, 1, 0.12 * p);
}
export function sBounce(v = 5, pitch = 'NORMALE') {
  if (!ctx) return; const t = now(), k = Math.max(0.05, Math.min(1, v / 14));
  const soft = pitch === 'FANGOSO' || pitch === 'BAGNATO' || pitch === 'MORBIDO', hard = pitch === 'SECCO' || pitch === 'DURO' || pitch === 'GHIACCIATO';
  tone(sfx, t, hard ? 140 : 110, 45, soft ? 0.09 : 0.13, 0.4 * k);
  noise(sfx, t, soft ? 0.05 : 0.03, 'lowpass', soft ? 500 : 1300, 0.7, (hard ? 0.18 : 0.1) * k);
  if (st.wet && soft) noise(sfx, t, 0.18, 'bandpass', 2600, 0.8, 0.12 * k, 0.01);
}
export function sHeader() { if (!ctx) return; const t = now(); tone(sfx, t, 230, 110, 0.07, 0.4); noise(sfx, t, 0.05, 'bandpass', 650, 2, 0.3); }
export function sSlide(wet) {
  if (!ctx) return; const t = now();
  noise(sfx, t, 0.38, 'highpass', 1600, 0.5, 0.22, 0.04);
  noise(sfx, t, 0.3, 'bandpass', 500, 0.6, 0.12, 0.03);
  if (wet) noise(sfx, t + 0.02, 0.45, 'bandpass', 3200, 0.7, 0.2, 0.02);
}
export function sTackle() { if (!ctx) return; const t = now(); tone(sfx, t, 120, 60, 0.12, 0.35); noise(sfx, t, 0.06, 'lowpass', 900, 0.8, 0.25); }
export function sPost() {
  if (!ctx) return; const t = now(), d = wetTo(0.5);
  for (const [f, a, dur] of [[523, 0.22, 1.4], [1312, 0.14, 1.0], [2147, 0.1, 0.8], [3601, 0.06, 0.5], [787, 0.12, 1.2]]) { tone(sfx, t, f, f * 0.995, dur, a); tone(d, t, f, f, dur * 0.6, a * 0.5); }
  noise(sfx, t, 0.03, 'highpass', 3000, 0.7, 0.3);
}
export function sNet() { if (!ctx) return; const t = now(); noise(sfx, t, 0.5, 'bandpass', 2800, 0.6, 0.2, 0.03); noise(sfx, t, 0.3, 'lowpass', 400, 0.7, 0.15, 0.02); }
export function sSave(caught) {
  if (!ctx) return; const t = now();
  if (caught) { noise(sfx, t, 0.07, 'bandpass', 900, 0.9, 0.45); tone(sfx, t, 160, 70, 0.08, 0.35); }
  else { tone(sfx, t, 190, 60, 0.1, 0.45); noise(sfx, t, 0.05, 'bandpass', 1300, 1, 0.3); }
}
export function sDive() { if (!ctx) return; const t = now() + 0.25; tone(sfx, t, 90, 40, 0.16, 0.35); noise(sfx, t, 0.12, 'lowpass', 600, 0.6, 0.15); }
// v76: meteorite (sibilo e botto) e vento del tornado
export function sBoom() { if (!ctx) return; const t = now(); tone(sfx, t, 90, 28, 0.6, 0.55); noise(sfx, t, 0.5, 'lowpass', 500, 0.7, 0.5, 0.005); noise(wetTo(0.6), t, 0.8, 'lowpass', 300, 0.7, 0.3, 0.01); }
export function sWhoosh() { if (!ctx) return; const t = now(); const n = noise(sfx, t, 1.4, 'bandpass', 2500, 1.5, 0.12, 0.6); n.f.frequency.setValueAtTime(3500, t); n.f.frequency.exponentialRampToValueAtTime(500, t + 1.5); }
export function sWind() { if (!ctx) return; const t = now(); const n = noise(crowd, t, 9, 'bandpass', 400, 0.8, 0.35, 1.5); n.f.frequency.setValueAtTime(300, t); n.f.frequency.linearRampToValueAtTime(900, t + 4); n.f.frequency.linearRampToValueAtTime(350, t + 9); }
export function sWhistle(kind, delay = 0) {
  if (!ctx) return;
  const dur = kind === 'long' ? 1.1 : 0.35, t0 = now() + delay;
  const osc = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
  osc.type = 'sine'; osc.frequency.value = 2850 + Math.random() * 60;
  lfo.frequency.value = 32; lg.gain.value = 120; lfo.connect(lg); lg.connect(osc.frequency);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.16, t0 + 0.02); g.gain.setValueAtTime(0.16, t0 + dur - 0.05); g.gain.linearRampToValueAtTime(0, t0 + dur);
  // v86: il fischio dell'arbitro si sente sempre, anche con l'audio spento
  if (st.on === false) g.connect(ctx.destination); else { osc.connect(g); g.connect(sfx); const w = wetTo(0.25); g.connect(w); }
  if (st.on === false) osc.connect(g);
  osc.start(t0); lfo.start(t0); osc.stop(t0 + dur + 0.02); lfo.stop(t0 + dur + 0.02);
}

// ---------- pubblico ----------
function startBed() {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
  const bp = ctx.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = 450; bp.gain.value = 8; bp.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = 0.05;
  s.connect(lp); lp.connect(bp); bp.connect(g); g.connect(crowd); const w = wetTo(0.6); g.connect(w);
  s.start(); st.bed = s; st.bedGain = g; st.bedLp = lp;
}
// 0..1: quanto e' pericolosa l'azione (palla vicino alla porta)
export function crowdTick(dt, excite, paused) {
  if (!ctx || !st.bedGain) return;
  if (!isFinite(excite)) excite = 0; if (!isFinite(st.excite)) st.excite = 0; if (!isFinite(dt)) return; // v76: mai valori non validi (bloccherebbero l'audio)
  st.excite += ((paused ? 0 : excite) - st.excite) * Math.min(1, dt * 1.5);
  const t = ctx.currentTime, base = paused ? 0.03 : 0.055;
  st.bedGain.gain.setTargetAtTime(base + st.excite * 0.09 + Math.sin(t * 0.37) * 0.008, t, 0.25);
  st.bedLp.frequency.setTargetAtTime(800 + st.excite * 900, t, 0.3);
  // v69: niente urla singole: solo brusio // v65: urletti ogni tanto, di piu' quando l'azione scalda
  if (!paused) { st.nextChant -= dt; if (st.nextChant <= 0) { chant(); st.nextChant = 30 + Math.random() * 35; } }
}
function voices(dest, t, f0, f1, dur, n, peak, formant = 700) {
  const lp = ctx.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = formant; lp.Q.value = 0.9;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  lp.connect(g); g.connect(dest); const w = wetTo(0.7); g.connect(w);
  for (let i = 0; i < n; i++) {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; const d = 1 + (Math.random() - 0.5) * 0.08;
    o.frequency.setValueAtTime(f0 * d, t); o.frequency.exponentialRampToValueAtTime(f1 * d, t + dur);
    const og = ctx.createGain(); og.gain.value = 1 / n; o.connect(og); og.connect(lp);
    o.start(t + Math.random() * 0.08); o.stop(t + dur + 0.1);
  }
}
function applause(t, dur, peak) {
  const s = ctx.createBufferSource(); s.buffer = applBuf; s.loop = true;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 700;
  s.connect(hp); hp.connect(g); g.connect(crowd); const w = wetTo(0.5); g.connect(w); s.start(t, Math.random() * 3); s.stop(t + dur + 0.1);
}
// v68: urlo di un tifoso adulto: voce grave e roca ("ehi!", "dai!"), un po' di fiato, tono che cala appena (prima sembrava un neonato)
function yell(t, peak = 0.12, hi = false) {
  const f0 = (hi ? 190 : 115) + Math.random() * (hi ? 110 : 85), dur = 0.22 + Math.random() * 0.4;
  const o = ctx.createOscillator(); o.type = 'sawtooth';
  o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * (1.04 + Math.random() * 0.05), t + dur * 0.3); o.frequency.exponentialRampToValueAtTime(f0 * 0.82, t + dur);
  const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 520 + Math.random() * 200; f1.Q.value = 1.4;
  const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1050 + Math.random() * 250; f2.Q.value = 1.8;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.025); g.gain.setValueAtTime(peak * 0.8, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  // fiato e raucedine: rumore filtrato con le stesse vocali
  const n = ctx.createBufferSource(); n.buffer = noiseBuf; const ng = ctx.createGain(); ng.gain.value = 0.35;
  n.connect(ng); ng.connect(f1); ng.connect(f2);
  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  o.connect(f1); o.connect(f2); f1.connect(lp); f2.connect(lp); lp.connect(g);
  if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; g.connect(pan); pan.connect(crowd); } else g.connect(crowd);
  const w = wetTo(0.6); g.connect(w);
  o.start(t); o.stop(t + dur + 0.05); n.start(t, Math.random() * 2); n.stop(t + dur + 0.05);
}
export function crowdGoal() { // v69: solo brusio: boato di rumore che si gonfia e applausi lunghi, niente voci sintetiche
  if (!ctx) return; const t = now();
  noise(crowd, t, 6.5, 'bandpass', 700, 0.35, 1.1, 0.25);
  noise(crowd, t + 0.1, 5.5, 'lowpass', 1600, 0.5, 0.6, 0.35);
  noise(crowd, t + 0.2, 4.5, 'highpass', 2000, 0.5, 0.2, 0.4);
  applause(t + 1.8, 9, 0.6);
  st.excite = 1.2;
}
export function crowdOoh() { if (!ctx) return; const t = now(); noise(crowd, t, 1.6, 'bandpass', 520, 0.6, 0.35, 0.25); }
export function crowdBoo() { if (!ctx) return; const t = now(); noise(crowd, t, 1.8, 'lowpass', 380, 0.7, 0.3, 0.3); }
export function crowdCheer() { if (!ctx) return; applause(now(), 3, 0.22); }
function chant() { // battimani a tempo "clap clap, clap-clap-clap" e un coro di due note
  const t = now(), beat = 0.42, pat = [0, 1, 2, 2.5, 3];
  for (let rep = 0; rep < 4; rep++) for (const b of pat) { const t0 = t + (rep * 4 + b) * beat; noise(crowd, t0, 0.09, 'bandpass', 1500, 0.7, 0.16, 0.004); noise(wetTo(0.6), t0, 0.08, 'bandpass', 1200, 0.6, 0.08, 0.004); }
  const t2 = t + 16 * beat;
  void t2; // v69: solo battimani, niente coro cantato
}

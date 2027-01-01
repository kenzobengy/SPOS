// v177: scene 3D dietro i menu': partita vera nel menu' principale, campioni nella scelta delle squadre, campo dal vivo,
// giocatore nella formazione, personaggio della carriera con l'umore, presentazione prima della partita
export function make(A) { // A: cose di main.js (scena, omini, partita), lette solo quando servono
  const { THREE, S, scene, renderer, TEAMS, pose, makePlayerMesh, team } = A, HW = S.PITCH.W / 2, HL = S.PITCH.L / 2, PI = Math.PI;
  const e = x => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }, cl = (x, a, b) => Math.max(a, Math.min(b, x));
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 900), figs = new Map(), own = new Set();
  let T = 0, kind = '', built = '', carry = 0, balls = [], cup = null, look = null, orb = 0, back = null, wantPitch = '', pitchT = 0, fireT = 0, lastNew = -1e9, bad = 0;
  const wide = () => innerWidth >= 640 && innerWidth > innerHeight * 1.25;
  const can = () => A.settings.menuLive !== false && !S.C5 && A.settings.format !== '4:3' && bad < 3 && !A.live();
  const KIND = { platform: 'match', menu: 'match', options: 'match', quitask: 'match', teamsel: 'duel', pitchsel: 'pitch', lineup: 'line' };
  const want = m => !m || !can() ? '' : m === 'car' ? (wide() && A.car() ? 'car' : '') : m === 'lineup' ? (wide() && innerWidth >= 700 ? 'line' : '') : m === 'teamsel' && !wide() ? '' : KIND[m] || '';
  // ---- omini
  const fig = (key, p, teamName, cols, o = {}) => { let m = figs.get(key); if (m) { figs.delete(key); figs.set(key, m); return m; }
    m = makePlayerMesh({ id: 900 + (o.id || 0), role: p.role, team: 0, num: p.num, name: p.name, teamName, skin: p.skin, tone: p.tone, hairCol: p.hairCol, hairStyle: p.hairStyle, beard: p.beard }, cols);
    scene.add(m.root); scene.remove(m.blob); m.root.scale.setScalar(m.tall || 1); m.root.visible = false; own.add(m); figs.set(key, m);
    while (figs.size > 14) { const [k, q] = figs.entries().next().value; scene.remove(q.root); own.delete(q); figs.delete(k); } return m; };
  const ball = i => { if (!balls[i]) { const b = A.ballMesh.clone(); b.scale.setScalar(0.69); scene.add(b); balls[i] = b; } balls[i].visible = true; return balls[i]; };
  const hideOwn = () => { for (const m of own) m.root.visible = false; for (const b of balls) if (b) b.visible = false; if (cup) cup.visible = false; };
  const hideGame = () => { for (const m of A.meshes()) { m.root.visible = false; m.blob.visible = false; } A.hideExtra(true); };
  const put = (m, x, z, ry, o = {}) => { m.root.visible = true; pose(m, { state: 'run', speed: 0, anim: 0, ...o }); m.head.rotation.set(0, 0, 0); m.root.position.set(x, 0, z); m.root.rotation.set(0, ry, 0); };
  const hands = m => { m.root.updateMatrixWorld(true); const v = k => m.elbows[k].localToWorld(new THREE.Vector3(0, -0.26, 0)); return v(0).add(v(1)).multiplyScalar(0.5); };
  const R = 0.18, jug = (m, b, x, z, ry, t, l = 0) => { const q = t * 1.5 + l, u = q % 1, leg = Math.floor(q) % 2, k = Math.max(0, 1 - Math.min(u, 1 - u) * 5); put(m, x, z, ry);
    m.hips[leg].rotation.x = -0.75 * k; m.knees[leg].rotation.x = 0.35 * k; m.shoulders[0].rotation.z = -0.5; m.shoulders[1].rotation.z = 0.5;
    const d = 0.46, sx = leg ? 0.12 : -0.12; b.position.set(x + Math.sin(ry) * d + Math.cos(ry) * sx, 0.44 + 3.2 * u * (1 - u), z + Math.cos(ry) * d - Math.sin(ry) * sx); b.rotation.x = t * 6; };
  const cheer = (m, x, z, ry, t) => { put(m, x, z, ry, { mood: 'cheer', ph: t }); m.body.position.y += Math.abs(Math.sin(t * 6)) * 0.14; };
  const arms = (m, g) => { m.shoulders[0].rotation.set(-0.62 * g, 0, -0.12 * g); m.shoulders[1].rotation.set(-0.78 * g, 0, 0.12 * g); m.elbows[0].rotation.set(-0.75 * g, 0, 1.35 * g); m.elbows[1].rotation.set(-0.75 * g, 0, -1.35 * g); }; // braccia conserte
  const hip = (m, g) => { m.shoulders[0].rotation.set(0.35 * g, 0, -0.45 * g); m.shoulders[1].rotation.set(0.35 * g, 0, 0.45 * g); m.elbows[0].rotation.set(-0.7 * g, 0, 0.9 * g); m.elbows[1].rotation.set(-0.7 * g, 0, -0.9 * g); }; // mani sui fianchi
  // ---- le mosse della presentazione: due o tre per ruolo; dal bordo destro dello schermo (z positivo)
  const MOVES = {
    GK: [(m, t, x, z, f) => { const b = ball(0), th = t > 1.1 ? Math.max(0, Math.sin(Math.min(1, ((t - 1.1) % 3.4) / 0.9) * PI)) : 0, L = th * 1.15; put(m, x, z, f + (1 - e(t / 0.9)) * 2.6, { holding: true });
      m.shoulders[0].rotation.set(-0.62 - L, 0, 0.06); m.shoulders[1].rotation.set(-0.62 - L, 0, -0.06); m.elbows[0].rotation.set(-1 + L * 0.5, 0, 0.4); m.elbows[1].rotation.set(-1 + L * 0.5, 0, -0.4); b.position.copy(hands(m)); b.position.y += 0.02 + Math.max(0, th - 0.35) * 0.8; b.rotation.x = t * 4; },
    (m, t, x, z, f) => { put(m, x, z, f + (1 - e(t / 0.8)) * -1.6); const c = t > 1 ? Math.abs(Math.sin((t - 1) * 4)) * (t < 2.6 ? 1 : 0) : 0, g = e((t - 0.5) / 0.4); m.shoulders[0].rotation.set(-0.9 * g, 0, 0.3 * (1 - c)); m.shoulders[1].rotation.set(-0.9 * g, 0, -0.3 * (1 - c)); m.elbows[0].rotation.set(-0.9 * g, 0, 0.5 + 0.35 * (1 - c)); m.elbows[1].rotation.set(-0.9 * g, 0, -0.5 - 0.35 * (1 - c)); if (t > 2.8) hip(m, e((t - 2.8) / 0.4)); }],
    DF: [(m, t, x, z, f) => { put(m, x, z, f + (1 - e(t / 0.8)) * 1.5); arms(m, e((t - 0.5) / 0.5)); m.head.rotation.set(t > 1.5 && t < 2.2 ? 0.14 * Math.max(0, Math.sin((t - 1.5) * 5)) : 0, (1 - e((t - 1) / 0.4)) * 0.5, 0); },
      (m, t, x, z, f) => { const w = e(t / 0.9); put(m, x + (1 - w) * 2.2, z + (1 - w) * 0.8, f, { speed: t < 0.9 ? 3.2 : 0, anim: t * 4 }); if (t > 0.9) hip(m, e((t - 0.9) / 0.4)); m.head.rotation.y = t > 1.4 ? 0.25 * Math.sin((t - 1.4) * 1.3) : 0; },
      (m, t, x, z, f) => { const b = ball(0); put(m, x, z, f + (1 - e(t / 0.7)) * -1.4); const g = e((t - 0.6) / 0.3); m.hips[1].rotation.x = -0.62 * g; m.knees[1].rotation.x = 0.75 * g; hip(m, g); b.position.set(x + Math.sin(f) * 0.38 + Math.cos(f) * 0.11, R, z + Math.cos(f) * 0.38 - Math.sin(f) * 0.11); }],
    MF: [(m, t, x, z, f) => { const b = ball(0), D = 0.75; if (t < D) { const q = z + 2.6 * (1 - t / D); put(m, x, q, PI, { speed: 6, anim: t * 7 }); b.position.set(x - 0.2, R, q - 0.65); b.rotation.x = -t * 9; } else jug(m, b, x, z, f + (PI - f) * (1 - e((t - D) / 0.35)), t - D); },
      (m, t, x, z, f) => { const b = ball(0); put(m, x, z, f + (1 - e(t / 0.7)) * 1.4); const q = (t * 0.55) % 1, a = Math.sin(t * 2.4); m.hips[0].rotation.x = -0.6; m.knees[0].rotation.x = 0.75; m.shoulders[0].rotation.z = -0.3; m.shoulders[1].rotation.z = 0.3; m.hips[0].rotation.z = a * 0.1; b.position.set(x + Math.sin(f) * 0.38 - Math.cos(f) * (0.11 + a * 0.05), R, z + Math.cos(f) * 0.38 + Math.sin(f) * (0.11 + a * 0.05)); b.rotation.z = a; void q; }],
    FW: [(m, t, x, z, f) => { const k = e((t - 0.75) / 0.45); if (t > 1.35 && t < 3.6) cheer(m, x, z, f, t); else { put(m, x, z, f + PI * (1 - k)); if (t < 1.35) { const q = e(t / 0.25) * (1 - k); m.shoulders[0].rotation.set(0.35 * q, 0, -0.35 * q); m.shoulders[1].rotation.set(0.35 * q, 0, 0.35 * q); m.elbows[0].rotation.x = m.elbows[1].rotation.x = -1.9 * q; } else hip(m, e((t - 3.6) / 0.4)); } },
      (m, t, x, z, f) => { const D = 0.7; if (t < D) put(m, x, z + 2.6 * (1 - t / D), PI, { speed: 6.5, anim: t * 7 }); else { const u = (t - D) / 0.55, j = u < 1 ? Math.sin(u * PI) : 0; put(m, x, z, f + (PI - f) * (1 - e(u))); const g = e((t - D) / 0.2) * (t < D + 1.6 ? 1 : 1 - e((t - D - 1.6) / 0.4)); m.body.position.y += j * 0.5; m.shoulders[1].rotation.set(-2.9 * g, 0, -0.15); m.elbows[1].rotation.x = -0.1; if (t > D + 2) arms(m, e((t - D - 2) / 0.4)); } },
      (m, t, x, z, f) => jug(m, ball(0), x, z, f + (1 - e(t / 0.6)) * 1.2, t)] };
  const act = (m, p, n, t, x, z, f) => { const L = MOVES[p.role] || MOVES.MF; L[n % L.length](m, t, x, z, f); };
  const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  // ---- partita di sfondo
  const pickTeams = () => { const L = TEAMS.filter(t => !['NZ2526F', 'SA9697'].includes(t.league)), N = TEAMS.filter(t => t.league === 'NZ2526F'), P = Math.random() < 0.25 && N.length > 3 ? N : L, r = a => a[Math.floor(Math.random() * a.length)]; const a = r(P); let b = r(P.filter(t => t.league === a.league)); while (b === a || !b) b = r(P); return [a.key, b.key]; };
  const newMatch = () => { const [t0, t1] = pickTeams(), r = a => a[Math.floor(Math.random() * a.length)]; A.build({ t0, t1, cup: false }, { pitch: 'NORMALE', stadium: r(['small', 'mid', 'big']), tod: r(['day', 'sunset', 'night']), difficulty: 'NORMALE', referee: 'INGLESE' }); built = 'match'; lastNew = T; look = null; orb = Math.random() * 6.28; fireT = 0; };
  const bot = g => { const c = g.players[g.controlled], b = g.ball, a = g.teams[0].attack, I = { dx: 0, dz: 0, fire: false }; if (!c) return I; fireT += 1 / 60;
    if (g.mode === 'restart') { I.dz = a * 0.7; I.fire = fireT % 1 < 0.1; return I; } if (g.mode !== 'play') return I;
    if (g.dribbler === c.id) { const gz = a * HL - c.z, gx = -c.x, d = Math.hypot(gx, gz) || 1; I.dx = gx / d + Math.sin(fireT * 1.7) * 0.5; I.dz = gz / d; const sh = Math.abs(gz) < 22; I.fire = sh ? fireT % 1.1 < 0.34 : fireT % 1.3 < 0.1; }
    else { const d = Math.hypot(b.x + b.vx * 0.3 - c.x, b.z + b.vz * 0.3 - c.z) || 1; I.dx = (b.x + b.vx * 0.3 - c.x) / d; I.dz = (b.z + b.vz * 0.3 - c.z) / d; } return I; };
  function stepMatch(dt) { const g = A.game; carry = Math.min(0.1, carry + dt); while (carry >= 1 / 60) { carry -= 1 / 60; S.step(g, bot(g), 1 / 60); g.events.length = 0; if (g.subQueue) g.subQueue.length = 0; if (g.mode === 'halftime' || g.mode === 'fulltime' || g.so) { newMatch(); return; } } }
  const aim = (x, y, z, lx, ly, lz, fov, shift, roll = 0) => { const W = innerWidth, H = innerHeight; cam.fov = fov; cam.aspect = W / H; cam.position.set(x, y, z); cam.up.set(roll, 1, 0); cam.lookAt(lx, ly, lz); if (shift) cam.setViewOffset(W, H, -shift, 0, W, H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); };
  const narrow = () => Math.max(1, 1.75 / (innerWidth / innerHeight)); // tablet: si allarga il campo visivo
  // ---- scelta squadre
  const DU = [null, null]; let goT = -1;
  const star = t => t.players.filter(p => p.role !== 'GK').reduce((a, p) => (p.price || 0) > (a.price || 0) ? p : a, t.players[1]);
  function duel(dt) { const L = A.duel(), two = L.length > 1, W = innerWidth, x = 1.2, half = Math.tan(cam.fov * PI / 360) * (x + 6) * (W / innerHeight), off = two ? half * 0.79 : 0;
    L.forEach((q, i) => { const key = q.key + q.mk; let D = DU[i]; if (!D || D.key !== key) { const s = star(q.T); DU[i] = { key, t: 0, old: D && D.t > 0.4 ? { m: D.m, t: 0 } : null, m: fig('d' + key + i, s, q.T.name, q.cols, { id: i }), s, go: 0 }; D = DU[i]; }
      D.t += dt; const sd = two ? (i ? 1 : -1) : 1, z = two ? sd * off : 0, f = -PI / 2 + sd * 0.35, b = ball(i), IN = D.old ? 0.45 : 0, from = (two ? 2.4 : 2.8) * sd;
      if (D.old) { D.old.t += dt; const u = D.old.t; if (u < 0.55) put(D.old.m, x, z + sd * u * 6.5, sd > 0 ? 0 : PI, { speed: 6, anim: u * 6 }); else { D.old.m.root.visible = D.old.m === D.m; D.old = null; } b.position.set(x - 0.5, R, z); }
      const t = D.t - IN, run = 0.5; if (t < 0) D.m.root.visible = !!D.old && D.old.m === D.m; else if (t < run) { put(D.m, x, z + from * (1 - t / run), sd > 0 ? PI : 0, { speed: 6, anim: t * 7 }); b.position.set(x - 0.5, R, z); }
      else if (goT >= 0) { cheer(D.m, x, z, f, t); b.position.set(x - 0.5, R, z - sd * 0.5); } else jug(D.m, b, x, z, f, t - run, i * 0.5); });
    aim(-6, 1.45, 0, 20, 1.2, 0, 32 * narrow(), two ? 0 : W * 0.3); }
  // ---- campo dal vivo
  function pitch(dt) { const k = A.pitchKey(); if (k !== wantPitch) { wantPitch = k; pitchT = 0.15; } else if (!k.startsWith('CALCETTO') && (built !== 'pitch' || builtKey !== k)) { pitchT -= dt; if (pitchT <= 0) { built = 'pitch'; builtKey = k; A.build(null, null); } }
    const L = A.duel(true); L.forEach((q, i) => { const m = fig('d' + q.key + q.mk + i, star(q.T), q.T.name, q.cols, { id: i }); put(m, i ? 1.2 : -0.5, i ? -0.2 : -2.2, -2.2, { speed: 5, anim: T * 5 + i }); });
    aim(-9, 2.6, -6 + Math.sin(T * 0.25) * 0.8, 12, 1.5, 8, 36 * narrow(), innerWidth * 0.29); }
  let builtKey = '';
  // ---- formazione
  const LN = { k: '', t: 0, n: 0 };
  function line(dt) { const q = A.linePlayer(); if (!q) return; const k = q.p.name + q.p.num + q.T.key; if (k !== LN.k) { LN.k = k; LN.t = 0; LN.n = hash(q.p.name) + (LN.c = (LN.c || 0) + 1); A.lineTag(q.p); } LN.t += dt;
    const gk = q.p.role === 'GK', m = fig('l' + k, q.p, q.T.name, gk ? A.gkCols(q.T) : q.cols, { id: q.i }), z = e(LN.t / 2.6), nw = narrow();
    act(m, q.p, LN.n, LN.t, 1, 0, -PI / 2); aim(-5.6 + 0.4 * z, 1 + 0.2 * z, (LN.n % 2 ? 1 : -1) * (1.3 - 1.1 * z), 1, 1.0, 0, (34 - 3 * z) * nw, innerWidth * 0.325); }
  // ---- carriera: il personaggio e il suo umore
  const mkCup = () => { const g = new THREE.MeshStandardMaterial({ color: 0xffc93a, metalness: 0.35, roughness: 0.35, emissive: 0x6a4200, side: 2 }); cup = new THREE.Group(); cup.add(new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.2, 0], [0.2, 0.07], [0.06, 0.14], [0.05, 0.3], [0.17, 0.42], [0.24, 0.62], [0.25, 0.78], [0.22, 0.78], [0.15, 0.5]].map(a => new THREE.Vector2(...a)), 28), g)); for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 18), g); k.position.set(s * 0.27, 0.62, 0); cup.add(k); } scene.add(cup); };
  const CA = { k: '', t: 0 };
  function career(dt) { const q = A.car(); if (!q) return; const k = q.id + q.mood; if (k !== CA.k) { CA.k = k; CA.t = 0; } CA.t += dt; const t = CA.t, m = fig('c' + q.id, q.p, q.teamName, q.cols, { id: 50 }), f = -PI / 2, c = t % 9;
    if (q.mood === 'su' && c < 2.6) cheer(m, 1, 0, f + 0.2 * Math.sin(t), t); else if (q.mood === 'su') { put(m, 1, 0, f + 0.15 * Math.sin(t)); hip(m, e((c - 2.6) / 0.4) * (1 - e((c - 8.6) / 0.4))); m.head.rotation.x = -0.1; }
    else if (q.mood === 'giu') { put(m, 1, 0, f + 0.25, { mood: 'sad' }); const s = e((c - 5) / 0.5) * (1 - e((c - 7.5) / 0.5)); m.head.rotation.set(0.42 - 0.1 * s, 0.14 * Math.sin(t * 2.4) * s, 0); }
    else { put(m, 1, 0, f + 0.2 * Math.sin(t * 0.8)); arms(m, e((c - 4) / 0.5) * (1 - e((c - 8) / 0.5))); m.head.rotation.y = 0.25 * Math.sin(t * 1.1); }
    if (q.cup) { if (!cup) mkCup(); cup.visible = true; cup.position.set(0.2, 0, 0.6); cup.scale.setScalar(0.85); cup.rotation.y = t * 1.5; } aim(-6, 1.35, 0, 20, 1.05, 0, 27 * narrow(), innerWidth * 0.33); }
  // ---- prima della partita: due o tre giocatori a tutto schermo
  let PR = null; const DUR = 2.75;
  function present(list, go) { kind = ''; hideOwn(); let box = document.getElementById('pres'); if (!box) { box = document.createElement('div'); box.id = 'pres'; document.body.appendChild(box); } PR = { list, go, i: -1, t: 0, fire: true, box, back: [] }; document.body.classList.add('presenting'); box.onclick = endPresent; for (let i = 0; i < list.length; i++) PR.ms = [...(PR.ms || []), fig('p' + list[i].p.name + list[i].T.key, list[i].p, list[i].T.name, list[i].cols, { id: list[i].id })]; }
  function endPresent() { const P = PR; if (!P) return; PR = null; hideOwn(); A.hideExtra(false); document.body.classList.remove('presenting'); P.box.innerHTML = ''; P.box.onclick = null; P.go(); }
  function presentTick(dt, fire) { const P = PR; if (fire && !P.fire) { endPresent(); return false; } P.fire = fire; P.t += dt; if (P.i < 0 || P.t > DUR) { P.i++; P.t = 0; if (P.i >= P.list.length) { endPresent(); return false; } const q = P.list[P.i]; P.box.innerHTML = q.html; P.box.classList.remove('on'); void P.box.offsetWidth; P.box.classList.add('on'); }
    const q = P.list[P.i], t = P.t, z = e(t / 2.6); A.draw(A.game); hideGame(); hideOwn(); act(P.ms[P.i], q.p, hash(q.p.name) + P.i, t, 1, 0, -PI / 2); aim(-5.6 + 0.5 * z, 1 + 0.2 * z, (P.i % 2 ? 1 : -1) * (1.3 - 1.1 * z), 1, 1.02, 0, (33 - 3 * z) * narrow(), innerWidth * 0.24); A.env(dt); A.cull(cam); renderer.render(scene, cam); return true; }
  // ---- un fotogramma
  let skip = 0, was = '';
  function tick(dt, menu) { const k = want(menu); document.body.classList.toggle('m3', !!k); if (k !== kind) { hideOwn(); DU[0] = DU[1] = null; LN.k = ''; CA.k = ''; goT = -1; if (kind && !k) A.hideExtra(false); if (k && k !== 'pitch') { if (!built || (k === 'match' && (built !== 'match' || (was !== 'options' && was !== 'quitask' && T - lastNew > 20)))) { try { newMatch(); } catch (x) { console.error(x); bad++; kind = ''; return false; } } } kind = k; } was = menu;
    if (!k) return false; T += dt; skip += dt; if (skip < 1 / 34) return true; const d = Math.min(0.1, skip); skip = 0; // 30 fotogrammi al secondo: nei menu' bastano e la batteria dura di piu'
    try { hideOwn(); if (k === 'match') { stepMatch(d); const g = A.game; A.draw(g); A.hideExtra(false); const b = S.shownBall(g); if (!look) look = { x: b.x, z: b.z }; const s = 1 - Math.exp(-2.2 * d); look.x += (b.x - look.x) * s; look.z += (b.z - look.z) * s; orb += d * 0.11; const r = 19, cx = look.x * 0.55, cz = look.z * 0.62; aim(cl(cx - Math.abs(Math.cos(orb)) * r, -HW - 4, HW), 5.4, cz + Math.sin(orb) * r, look.x * 0.85, 1.9, look.z * 0.93, 34 * narrow(), wide() ? innerWidth * 0.17 : 0); }
      else { A.draw(A.game); hideGame(); if (k === 'duel') duel(d); else if (k === 'pitch') pitch(d); else if (k === 'line') line(d); else career(d); hideGame(); }
      A.env(d); A.cull(cam); renderer.render(scene, cam); bad = 0; } catch (x) { console.error(x); bad++; if (bad >= 3) { hideOwn(); A.hideExtra(false); document.body.classList.remove('m3'); } } return true; }
  const leave = () => { if (kind) { kind = ''; hideOwn(); A.hideExtra(false); } document.body.classList.remove('m3'); built = ''; };
  return { tick, leave, present, presentTick, endPresent, get presenting() { return !!PR; }, get kind() { return kind; }, go: f => { if (kind !== 'duel') { f(); return; } if (goT >= 0) return; goT = T; setTimeout(() => { goT = -1; f(); }, 750); }, get busy() { return goT >= 0; }, can, wide, _: { cam, MOVES, fig } };
}

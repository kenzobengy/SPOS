// v164: tattiche dell'utente: 6 posti, fatte in casa partendo dai moduli del gioco (35 zone della palla per 10 giocatori)
import * as S from './sim.js';
const { X: GX, Y: GY, QX, QY } = S.TAC_GRID, KEY = 'spos_tac_v1', NSLOT = 6;
const BASE = ['442', '541', '451', '532', '352', '433', '424', '343', 'Sweep', '523', 'Attack', 'Defend']; // l'ordine conta: sta nei codici
const clean = s => String(s || '').replace(/[^0-9A-Za-zÀ-ÖØ-öø-ÿ .'’+-]/g, '').replace(/\s+/g, ' ').slice(0, 14);
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const shift = (c, dx, dy) => (lim((c >> 4) + dx, 0, 14) << 4) | lim((c & 15) + dy, 0, 15);
const mir = c => ((14 - (c >> 4)) << 4) | (c & 15), mirZ = q => (4 - q % 5) + 5 * ((q / 5) | 0);
const copy = p => p.map(r => r.slice());
const zoneX = q => ((q % 5 ? QX[q % 5 - 1] : 81) + 51), zoneY = q => { const k = (q / 5) | 0; return (k ? QY[k - 1] : 129) + 45; };
const zoneAt = (X, Y) => { let x = 0, y = 0; while (x < 4 && X >= QX[x]) x++; while (y < 6 && Y >= QY[y]) y++; return x + 5 * y; };
// ---------- codice da copiare: modulo di partenza + spostamento di ognuno + le sole caselle diverse ----------
export function encode(name, p) {
  let best = null;
  BASE.forEach((k, bi) => { const B = S.TACTICS[k].p, out = [1, bi];
    for (let n = 0; n < 10; n++) { const cnt = {}; for (let q = 0; q < 35; q++) { const d = ((p[n][q] >> 4) - (B[n][q] >> 4) + 14) * 32 + (p[n][q] & 15) - (B[n][q] & 15) + 15; cnt[d] = (cnt[d] || 0) + 1; }
      let bd = null; for (const d in cnt) { const dx = (d >> 5) - 14, dy = (d & 31) - 15, ex = []; for (let q = 0; q < 35; q++) if (shift(B[n][q], dx, dy) !== p[n][q]) ex.push(q, p[n][q]); if (!bd || ex.length < bd.ex.length) bd = { dx, dy, ex }; }
      out.push(bd.dx + 14, bd.dy + 15, bd.ex.length / 2, ...bd.ex); }
    if (!best || out.length < best.length) best = out; });
  const nm = [...new TextEncoder().encode(clean(name))], b = [...best, nm.length, ...nm]; b.push(b.reduce((a, v) => (a * 31 + v) & 255, 7));
  return 'SPOS-' + btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decode(txt) {
  try { const m = /SPOS-([A-Za-z0-9_-]+)/.exec(String(txt).replace(/\s+/g, '')); if (!m) return null;
    const b = [...atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))].map(c => c.charCodeAt(0)), ck = b.pop();
    if (b.reduce((a, v) => (a * 31 + v) & 255, 7) !== ck || b[0] !== 1 || !BASE[b[1]]) return null;
    const B = S.TACTICS[BASE[b[1]]].p, p = []; let i = 2;
    for (let n = 0; n < 10; n++) { const dx = b[i++] - 14, dy = b[i++] - 15, r = B[n].map(c => shift(c, dx, dy)); for (let k = b[i++]; k > 0; k--) { const q = b[i++], c = b[i++]; if (!(q < 35) || !((c >> 4) < 15)) return null; r[q] = c; } p.push(r); }
    const L = b[i++]; if (b.length !== i + L) return null;
    return { name: clean(new TextDecoder().decode(new Uint8Array(b.slice(i)))) || 'Tattica', p };
  } catch (e) { return null; }
}
// ---------- posti salvati: ogni posto e' un codice; le tattiche entrano fra quelle del gioco con le chiavi M1..M6 ----------
let slots = [];
export const mine = () => slots.map((s, i) => s && 'M' + (i + 1)).filter(Boolean);
function register(names) { for (let i = 0; i < NSLOT; i++) { const k = 'M' + (i + 1), s = slots[i]; if (s) { S.TACTICS[k] = { name: s.name, p: s.p, mine: true }; names[k] = s.name; } else { delete S.TACTICS[k]; delete names[k]; } } }
export function load(names) { let L = []; try { L = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) {} slots = Array.from({ length: NSLOT }, (_, i) => (Array.isArray(L) && L[i] && decode(L[i])) || null); register(names); }
const store = names => { register(names); try { localStorage.setItem(KEY, JSON.stringify(slots.map(s => s && encode(s.name, s.p)))); return true; } catch (e) { return false; } };

// ---------- schermata ----------
export function initTactics({ $, names, showMenu, renderFocus, focusIdx, message, tr }) {
  const box = $('tacbox'), esc = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  let st = 'list', E = null, ask = '', raf = 0;
  // campo sdraiato: si attacca verso destra, il terzino destro sta in basso
  const PAD = 0.02, U = Y => PAD + (Y - 129) / 640 * (1 - 2 * PAD), V = X => PAD + (1 - (X - 81) / 509) * (1 - 2 * PAD);
  const iY = u => 129 + (u - PAD) / (1 - 2 * PAD) * 640, iX = v => 81 + (1 - (v - PAD) / (1 - 2 * PAD)) * 509;
  function field(c, w, h, grid, zone) {
    c.fillStyle = '#2f7a2a'; c.fillRect(0, 0, w, h); const x0 = w * PAD, y0 = h * PAD, pw = w - 2 * x0, ph = h - 2 * y0;
    for (let k = 0; k < 10; k++) { c.fillStyle = k % 2 ? '#2a7026' : '#338430'; c.fillRect(x0 + k * pw / 10, y0, pw / 10, ph); }
    if (zone != null) { const q = zone, xs = [81, ...QX, 590], ys = [129, ...QY, 769], a = q % 5, b = (q / 5) | 0; c.fillStyle = 'rgba(255,233,74,.2)'; c.fillRect(U(ys[b]) * w, V(xs[a + 1]) * h, (U(ys[b + 1]) - U(ys[b])) * w, (V(xs[a]) - V(xs[a + 1])) * h); }
    if (grid) { c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1; c.beginPath(); for (const y of QY) { c.moveTo(U(y) * w, y0); c.lineTo(U(y) * w, y0 + ph); } for (const x of QX) { c.moveTo(x0, V(x) * h); c.lineTo(x0 + pw, V(x) * h); } c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = w > 250 ? 1.5 : 1; c.strokeRect(x0, y0, pw, ph); c.beginPath(); c.moveTo(w / 2, y0); c.lineTo(w / 2, y0 + ph); c.moveTo(w / 2 + ph * 0.13, h / 2); c.arc(w / 2, h / 2, ph * 0.13, 0, Math.PI * 2); c.stroke();
    for (const s of [0, 1]) { const x = s ? x0 + pw : x0, d = s ? -1 : 1; c.strokeRect(x, y0 + ph * 0.2, d * pw * 0.16, ph * 0.6); c.strokeRect(x, y0 + ph * 0.37, d * pw * 0.055, ph * 0.26); }
  }
  const mini = (cv, p) => { const c = cv.getContext('2d'), w = cv.width, h = cv.height; field(c, w, h); c.fillStyle = '#ffe94a'; for (const r of p) { c.beginPath(); c.arc(U(GY[r[17] & 15]) * w, V(GX[r[17] >> 4]) * h, 5, 0, Math.PI * 2); c.fill(); } };
  const btn = (id, t, k = '') => `<button class="nav ${k}" data-a="${id}">${t}</button>`;
  const MINI = '<canvas width="150" height="100"></canvas>';
  function draw(keep) {
    cancelAnimationFrame(raf); if (st !== 'edit' || !E) { if (E) E.run = null; } const f = focusIdx.tacedit || 0;
    $('tacedit').classList.toggle('ed', st === 'edit');
    if (st === 'list') { $('tactitle').textContent = 'LE TUE TATTICHE';
      box.innerHTML = '<div class="tacgrid">' + slots.map((s, i) => s ? `<button class="nav taccard" data-a="open" data-i="${i}">${MINI}<b class="keepcase">${esc(s.name)}</b></button>` : `<button class="nav taccard void" data-a="new" data-i="${i}"><i>+</i><small>Nuova tattica</small></button>`).join('') + `</div><div class="btns">${btn('paste', 'Incolla un codice')}${btn('exit', 'Indietro', 'ghost')}</div>`;
      box.querySelectorAll('.taccard canvas').forEach((cv, j) => mini(cv, slots.filter(Boolean)[j].p)); }
    else if (st === 'base') { $('tactitle').textContent = 'DA QUALE MODULO PARTI?';
      box.innerHTML = '<div class="tacgrid b">' + BASE.map(k => `<button class="nav taccard" data-a="base" data-k="${k}">${MINI}<b>${names[k]}</b></button>`).join('') + `</div><div class="btns">${btn('list', 'Indietro', 'ghost')}</div>`;
      box.querySelectorAll('.taccard canvas').forEach((cv, j) => mini(cv, S.TACTICS[BASE[j]].p)); }
    else if (st === 'paste') { $('tactitle').textContent = 'INCOLLA UN CODICE';
      box.innerHTML = `<p class="small">Incolla qui il codice ricevuto: la tattica va nel primo posto libero</p><textarea id="taccode" rows="4" placeholder="SPOS-…" autocomplete="off" spellcheck="false"></textarea><div class="btns">${btn('import', 'Aggiungi')}${btn('list', 'Indietro', 'ghost')}</div>`; }
    else if (st === 'code') { $('tactitle').textContent = 'CODICE DELLA TATTICA';
      box.innerHTML = `<p class="small">Mandalo a chi vuoi: si aggiunge da Tattiche, «Incolla un codice»</p><textarea id="taccode" rows="4" readonly class="keepcase">${encode(E.name, E.p)}</textarea><div class="btns">${btn('copy', 'Copia')}${btn('edit', 'Indietro', 'ghost')}</div>`; }
    else { $('tactitle').textContent = 'TATTICA';
      const seg = (a, on, L) => `<div class="tacseg">${L.map(([v, t]) => `<button class="nav${on === v ? ' sel' : ''}" data-a="${a}" data-v="${v}">${t}</button>`).join('')}</div>`;
      box.innerHTML = `<div class="taced"><canvas id="taccv"></canvas><div class="tacside"><input id="tacname" maxlength="14" autocomplete="off" value="${esc(E.name)}" aria-label="Nome della tattica">` +
        (ask === 'exit' ? `<p>Hai fatto delle modifiche. Le salvo?</p>${btn('save', 'Salva', 'go')}${btn('drop', 'Esci senza salvare')}${btn('stay', 'Continua a modificare', 'ghost')}`
          : ask === 'del' ? `<p>Elimino questa tattica?</p>${btn('delyes', 'Elimina', 'go')}${btn('stay', 'No', 'ghost')}`
            : `<small>Lo spostamento vale</small>${seg('mode', E.mode, [['all', 'Tutto il campo'], ['zone', 'Questa zona']])}<small>Specchia sull'altra fascia</small>${seg('mir', E.mir, [['si', 'Sì'], ['no', 'No']])}<p id="tachint">${E.mode === 'all' ? 'Trascina un giocatore: si sposta allo stesso modo ovunque sia la palla' : 'Trascina la palla in una zona, poi metti i giocatori dove li vuoi quando è lì'}</p>` +
              `<div class="tac2">${btn('run', E.run ? 'Ferma' : 'Prova')}${btn('code', 'Codice')}</div><div class="tac2">${btn('save', 'Salva', 'go')}${slots[E.i] ? btn('del', 'Elimina') : ''}</div>${btn('back', 'Indietro', 'ghost')}`) + '</div></div>';
      size(); raf = requestAnimationFrame(loop); }
    if (keep) focusIdx.tacedit = f; else focusIdx.tacedit = 0; renderFocus();
  }
  // ---------- campo dell'editor ----------
  let cv = null, W = 0, H = 0;
  function size() { cv = $('taccv'); if (!cv) return; const r = cv.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); cv.getContext('2d').setTransform(d, 0, 0, d, 0, 0); }
  window.addEventListener('resize', () => { if (st === 'edit' && $('taccv')) size(); });
  const spot = n => S.tacXY(E.p[n], E.b.X, E.b.Y);
  let lastT = 0;
  function loop(t) { if (st !== 'edit' || !$('tacedit').classList.contains('show')) { E && (E.run = null); return; } raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (t - lastT) / 1000 || 0); lastT = t; const c = cv.getContext('2d');
    if (E.run) { const R = E.run, dx = R.X - E.b.X, dy = R.Y - E.b.Y, l = Math.hypot(dx, dy), v = 190 * dt; if (l <= v) { E.b = { X: R.X, Y: R.Y }; R.w -= dt; if (R.w <= 0) next(); } else { E.b.X += dx / l * v; E.b.Y += dy / l * v; } }
    field(c, W, H, E.mode === 'zone', E.mode === 'zone' ? zoneAt(E.b.X, E.b.Y) : null);
    const g = E.drag, pt = g && g.n >= 0 && E.mir === 'si' ? E.sw[g.n] : -1, R0 = lim(H / 26, 9, 15);
    const dot = (x, y, r, col, txt, ring) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = col; c.fill(); c.lineWidth = ring ? 3 : 1.5; c.strokeStyle = ring || '#10260e'; c.stroke(); if (txt) { c.fillStyle = '#10260e'; c.font = `bold ${Math.round(r * 1.05)}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y + 0.5); } };
    dot(U(150) * W, V(336 + lim((E.b.X - 336) * 0.12, -30, 30)) * H, R0, '#ffb03a', '1');
    for (let n = 0; n < 10; n++) { const q = spot(n), P = E.at[n] || (E.at[n] = { X: q.X, Y: q.Y }), on = g && g.n === n;
      if (on) { P.X = q.X; P.Y = q.Y; } else { const dx = q.X - P.X, dy = q.Y - P.Y, l = Math.hypot(dx, dy), v = (E.run ? 115 : 1500) * dt; if (l <= v || !l) { P.X = q.X; P.Y = q.Y; } else { P.X += dx / l * v; P.Y += dy / l * v; } }
      if (!on) dot(U(P.Y) * W, V(P.X) * H, R0, '#f4f6ee', n + 2, pt === n ? '#ffe94a' : ''); }
    if (g && g.n >= 0) { const P = E.at[g.n]; dot(U(P.Y) * W, V(P.X) * H, R0 * 1.45, '#ffe94a', g.n + 2, '#fff'); }
    const bx = U(E.b.Y) * W, by = V(E.b.X) * H; dot(bx, by, g && g.n < 0 ? 11 : 8, '#fff', '', '#10260e'); c.beginPath(); c.arc(bx, by, 14, 0, Math.PI * 2); c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.font = '11px Arial'; c.textAlign = 'right'; c.textBaseline = 'bottom'; c.fillText(E.arrow, W - 10, H - 7);
  }
  // Prova: la palla gira per il campo un po' ovunque, passando da una zona a una vicina e ogni tanto con un lancio
  function next() { const q = zoneAt(E.b.X, E.b.Y); let x = q % 5, y = (q / 5) | 0; const far = Math.random() < 0.25 ? 3 : 1, k = E.run && E.run.up ? 1 : -1; let up = k === 1;
    y += k * (Math.random() < 0.35 ? 0 : far); x += Math.round((Math.random() * 2 - 1) * (far + 0.6)); if (y >= 6) { y = 6; up = false; } if (y <= 0) { y = 0; up = true; } x = lim(x, 0, 4); const z = x + 5 * y; E.run = { X: zoneX(z), Y: zoneY(z), w: 0.5, up }; }
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  const stop = () => { if (!E.run) return; E.run = null; const z = zoneAt(E.b.X, E.b.Y); E.b = { X: zoneX(z), Y: zoneY(z) }; const b = box.querySelector('[data-a=run]'); if (b) b.textContent = 'Prova'; };
  box.addEventListener('pointerdown', e => { if (e.target.id !== 'taccv' || !E || ask || E.drag) return; e.preventDefault(); if (document.activeElement && document.activeElement.id === 'tacname') document.activeElement.blur();
    stop(); const [x, y] = pos(e); let n = null, bd = 30 * 30; const bb = (U(E.b.Y) * W - x) ** 2 + (V(E.b.X) * H - y) ** 2; if (bb < bd) { bd = bb; n = -1; }
    for (let k = 0; k < 10; k++) { const q = spot(k), d = (U(q.Y) * W - x) ** 2 + (V(q.X) * H - y) ** 2; if (d < bd) { bd = d; n = k; } }
    if (n == null) { n = -1; } // tocco sul campo vuoto: la palla va li'
    const q0 = n >= 0 ? spot(n) : E.b, ox = n >= 0 || bb < 900 ? U(q0.Y) * W - x : 0, oy = n >= 0 || bb < 900 ? V(q0.X) * H - y : 0;
    E.drag = { n, id: e.pointerId, snap: copy(E.p), ox, oy }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} move(e); });
  function move(e) { const g = E && E.drag; if (!g || e.pointerId !== g.id) return; const [x, y] = pos(e), Y = lim(iY((x + g.ox) / W), 129, 769), X = lim(iX((y + g.oy) / H), 81, 590);
    if (g.n < 0) { E.b = { X: Math.min(X, 589), Y: Math.min(Y, 768) }; return; }
    const near = (A, v) => A.reduce((b, a, i) => Math.abs(a - v) < Math.abs(A[b] - v) ? i : b, 0), xi = near(GX, X + 4), yi = near(GY, Y), q = zoneAt(E.b.X, E.b.Y), m = E.sw[g.n], S0 = g.snap; E.p = copy(S0);
    if (E.mode === 'all') { const dx = xi - (S0[g.n][q] >> 4), dy = yi - (S0[g.n][q] & 15); for (let z = 0; z < 35; z++) { E.p[g.n][z] = shift(S0[g.n][z], dx, dy); if (E.mir === 'si' && m !== g.n) E.p[m][z] = shift(S0[m][z], -dx, dy); } }
    else { const cc = (xi << 4) | yi; E.p[g.n][q] = cc; if (E.mir === 'si' && !(m === g.n && mirZ(q) === q)) E.p[m][mirZ(q)] = mir(cc); }
    if (E.p.some((r, a) => r.some((v, b) => v !== S0[a][b]))) E.dirty = true; }
  box.addEventListener('pointermove', move);
  const end = e => { const g = E && E.drag; if (!g || e.pointerId !== g.id) return; E.drag = null; if (g.n < 0) { const z = zoneAt(E.b.X, E.b.Y); E.b = { X: zoneX(z), Y: zoneY(z) }; } }; // la palla si ferma al centro della zona
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  box.addEventListener('input', e => { if (e.target.id === 'tacname' && E) { E.name = clean(e.target.value); E.dirty = true; } });
  for (const t of ['keydown', 'keyup']) box.addEventListener(t, e => { if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; e.stopPropagation(); if (t === 'keydown' && (e.key === 'Escape' || (e.key === 'Enter' && e.target.tagName === 'INPUT'))) e.target.blur(); });
  const edit = (i, name, p, dirty) => { E = { i, name, p: copy(p), sw: S.tacMirror(p), mode: 'all', mir: 'si', b: { X: zoneX(17), Y: zoneY(17) }, at: [], drag: null, run: null, dirty, arrow: tr('attacchi di qua →') }; st = 'edit'; ask = ''; draw(); };
  const go = s => { st = s; ask = ''; draw(); };
  const act = { open: b => { const s = slots[+b.dataset.i]; edit(+b.dataset.i, s.name, s.p, false); }, new: b => { E = { i: +b.dataset.i }; go('base'); }, base: b => { const i = E.i; edit(i, 'Tattica ' + (i + 1), S.TACTICS[b.dataset.k].p, true); },
    paste: () => { if (slots.every(Boolean)) { message('I 6 POSTI SONO PIENI: PRIMA ELIMINA UNA TATTICA', 2.4); return; } go('paste'); }, list: () => { E = null; go('list'); }, exit: () => { E = null; st = 'list'; showMenu('menu'); },
    import: () => { const d = decode($('taccode').value), i = slots.findIndex(s => !s); if (!d) { message('CODICE NON VALIDO: COPIALO TUTTO INTERO', 2.4); return; } if (i < 0) return; slots[i] = d; if (!store(names)) message('SALVATAGGIO NON RIUSCITO', 2.4); else message(`${d.name.toUpperCase()} AGGIUNTA`, 1.8); go('list'); },
    copy: () => { const T = $('taccode'), done = () => message('CODICE COPIATO', 1.6), old = () => { T.focus(); T.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} if (ok) done(); else message('TIENI PREMUTO SUL CODICE E COPIALO', 2.4); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(T.value).then(done, old); else old(); },
    code: () => { E.run = null; go('code'); }, edit: () => { E.at = []; go('edit'); }, mode: b => { E.mode = b.dataset.v; draw(true); }, mir: b => { E.mir = b.dataset.v; draw(true); },
    run: () => { if (E.run) stop(); else { E.run = { up: true }; next(); } draw(true); }, del: () => { ask = 'del'; draw(); }, stay: () => { ask = ''; draw(); }, drop: () => act.list(),
    delyes: () => { slots[E.i] = null; store(names); message('TATTICA ELIMINATA', 1.6); act.list(); },
    save: () => { const nm = E.name.trim() || 'Tattica ' + (E.i + 1); slots[E.i] = { name: nm, p: copy(E.p) }; if (!store(names)) { message('SALVATAGGIO NON RIUSCITO', 2.4); return; } message(`${nm.toUpperCase()} SALVATA`, 1.8); act.list(); },
    back: () => { E.run = null; if (E.dirty) { ask = 'exit'; draw(); } else act.list(); } };
  box.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act[b.dataset.a](b); });
  return { open() { E = null; st = 'list'; ask = ''; showMenu('tacedit'); draw(); }, back() { ask ? act.stay() : st === 'edit' ? act.back() : st === 'code' ? act.edit() : st === 'list' ? act.exit() : act.list(); } };
}

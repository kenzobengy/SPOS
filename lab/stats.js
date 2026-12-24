// v153: classifiche dei giocatori (gol, assist, media voto) per ogni competizione. Chiave: squadra|nome
let rnd = Math.random; export const setRandom = f => { rnd = f; };
export const fresh = v => ({ g: {}, a: {}, ...(v === false ? {} : { v: {} }) });
const inc = (o, id, n = 1) => { o[id] = (o[id] || 0) + n; if (o[id] <= 0) delete o[id]; };
export function rate(S, id, v) { if (!S.v || v == null) return; const q = S.v[id] || (S.v[id] = [0, 0]); q[0] = Math.round((q[0] + v) * 10) / 10; q[1]++; }
export const goal = (S, id, n) => inc(S.g, id, n), assist = (S, id, n) => inc(S.a, id, n);
const GW = { GK: 0, DF: 0.17, MF: 0.52, FW: 1 }, AW = { GK: 0.01, DF: 0.35, MF: 1, FW: 0.75 };
export function pick(xi, kind, not) { // chi segna (ruolo, finalizzazione, tiro) o fa l'assist (ruolo, passaggio): prima era a caso
  const w = xi.map(p => p === not ? 0 : kind === 'g' ? (GW[p.role] ?? 0.4) * Math.pow(0.45 + ((p.sk && p.sk.fin || 0) * 1.3 + (p.sk && p.sk.sho || 0)) / 16, 1.6) : (AW[p.role] ?? 0.5) * Math.pow(0.35 + ((p.sk && p.sk.pas || 0) * 1.3 + (p.sk && p.sk.ctl || 0)) / 16, 1.6));
  let r = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < xi.length; i++) if ((r -= w[i]) < 0) return xi[i]; return xi[xi.length - 1]; }
// una partita simulata in breve: gol e assist (e voti) per le due squadre; torna i marcatori
export function simGame(S, H, A, gh, ga) { const out = [];
  for (const [T, g, c] of [[H, gh, ga], [A, ga, gh]]) { const xi = T.players.slice(0, 11), bn = T.players.slice(11).filter(p => p.role !== 'GK'); if (bn.length && rnd() < 0.6) { const b = bn[Math.floor(rnd() * bn.length)], i = xi.findIndex(p => p.role === b.role); if (i > 0) xi[i] = b; }
    const G = {}, As = {}; for (let i = 0; i < g; i++) { const p = pick(xi, 'g'), id = T.key + '|' + p.name; goal(S, id); G[p.name] = (G[p.name] || 0) + 1; out.push([T.key, p.name]); if (rnd() < 0.7) { const q = pick(xi, 'a', p); assist(S, T.key + '|' + q.name); As[q.name] = (As[q.name] || 0) + 1; } }
    if (S.v) for (const p of xi) rate(S, T.key + '|' + p.name, Math.max(4, Math.min(9.5, Math.round((6 + (g > c ? 0.3 : g < c ? -0.3 : 0) + ((p.price || 20) - 24) * 0.02 + (rnd() + rnd() + rnd() - 1.5) * 0.6 + (G[p.name] || 0) + (As[p.name] || 0) * 0.6 + (p.role === 'GK' || p.role === 'DF' ? (c ? -0.4 * c : 0.5) : 0)) * 2) / 2))); }
  return out; }
export function addMine(S, list) { for (const r of list) { const id = r.team + '|' + r.name; if (r.g) goal(S, id, r.g); if (r.a) assist(S, id, r.a); rate(S, id, r.v); } } // partita vera: dalle pagelle
export function move(S, name, from, to) { if (!S) return; for (const f of ['g', 'a', 'v']) if (S[f] && S[f][from + '|' + name] != null) { const o = S[f], a = o[from + '|' + name], id = to + '|' + name; if (f === 'v') { const b = o[id] || [0, 0]; o[id] = [b[0] + a[0], b[1] + a[1]]; } else o[id] = (o[id] || 0) + a; delete o[from + '|' + name]; } }
export function rank(S, f) { // [{id, n, pos}] in ordine; a pari merito stessa posizione
  let L; if (f === 'v') { const V = Object.entries(S.v || {}), top = Math.max(0, ...V.map(([, q]) => q[1])), min = Math.max(1, Math.ceil(top * 0.5)); L = V.filter(([, q]) => q[1] >= min).map(([id, q]) => ({ id, n: q[0] / q[1], k: q[1] })); }
  else L = Object.entries(S[f] || {}).map(([id, n]) => ({ id, n, k: f === 'g' ? (S.a || {})[id] || 0 : (S.g || {})[id] || 0 }));
  L.sort((a, b) => b.n - a.n || b.k - a.k || a.id.localeCompare(b.id)); L.forEach((x, i) => { x.pos = i && Math.abs(L[i - 1].n - x.n) < 1e-9 && (f !== 'v' || L[i - 1].k === x.k) ? L[i - 1].pos : i + 1; }); return L; }
export const empty = S => !S || !(Object.keys(S.g).length || Object.keys(S.a).length || (S.v && Object.keys(S.v).length));
const ESC = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
let view = 'g'; // la scheda scelta resta la stessa passando da una schermata all'altra
export function html(S, { mine, shirt, name, n = 10, title = '' }) {
  if (empty(S)) return ''; const row = x => { const [k, p] = x.id.split('|'); return `<div class="scr${mine(x.id) ? ' me' : ''}"><u>${x.pos}</u><img src="${shirt(k)}" alt=""><span>${ESC(p)} <small>${ESC(name(k))}</small></span><b>${x.f === 'v' ? x.n.toFixed(2).replace('.', ',') : x.n}</b></div>`; };
  const F = [['g', 'Marcatori'], ['a', 'Assist'], ...(S.v && Object.keys(S.v).length ? [['v', 'Media voto']] : [])]; if (!F.some(f => f[0] === view)) view = 'g';
  return `${title ? `<div class="sect">${title}</div>` : ''}<div class="rks" data-on="${view}"><div class="rkt">${F.map(([f, t]) => `<button class="nav rk ${f}" data-rk="${f}">${t}</button>`).join('')}</div>${F.map(([f]) => { const R = rank(S, f).map(x => ({ ...x, f })), T = R.slice(0, n), me = R.slice(n).find(x => mine(x.id)); return `<div class="rkl ${f}">${T.map(row).join('') || '<div class="small">Ancora nessuno.</div>'}${me ? '<div class="dots">···</div>' + row(me) : ''}</div>`; }).join('')}</div>`; }
if (typeof document !== 'undefined') document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-rk]'); if (!b) return; view = b.dataset.rk; document.querySelectorAll('.rks').forEach(r => { if (r.querySelector('.rk.' + view)) r.dataset.on = view; }); });

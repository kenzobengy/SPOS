// v159: numeri di maglia a caso ma credibili: ognuno prende quelli tipici del suo ruolo (l'1 e' solo dei portieri)
const PREF = {
  GK1: [1, 1, 1, 1, 1, 1, 22, 25, 30, 31], GK: [12, 22, 30, 25, 31, 13, 23, 33, 40, 41],
  RB: [2, 2, 2, 22, 23, 24, 12, 27, 20], LB: [3, 3, 3, 13, 33, 26, 21, 15, 28], D: [4, 5, 6, 4, 5, 6, 13, 15, 19, 23, 26, 25, 33, 34, 2, 3],
  M: [8, 6, 10, 8, 4, 5, 14, 16, 18, 20, 21, 24, 27, 28, 23, 32], W: [7, 11, 7, 11, 17, 19, 20, 22, 27, 29, 10, 14, 30], A: [9, 9, 10, 11, 19, 18, 29, 17, 21, 14, 7, 20, 32] };
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
const list = (p, first) => p.role === 'GK' ? (first ? PREF.GK1 : PREF.GK) : p.role === 'DF' ? PREF[p.pos === 'RB' || p.pos === 'LB' ? p.pos : 'D'] : p.role === 'FW' ? PREF.A : PREF[/W$/.test(p.pos || '') ? 'W' : 'M'];
export function pick(p, taken, key, first, max = 49, avoid) { // un numero libero adatto al ruolo
  let L = list(p, first).filter(n => !taken.has(n) && n <= max && n !== avoid), h = hash(key); if (p.role === 'GK' && !L.length) L = PREF.GK.filter(n => !taken.has(n) && n <= max);
  if (L.length) return L[h % L.length]; const R = []; for (let n = 2; n <= max; n++) if (!taken.has(n) && (p.role === 'GK' ? n > 11 : max <= 26 || n > 13)) R.push(n); if (!R.length) for (let n = p.role === 'GK' ? 12 : 2; n < 100; n++) if (!taken.has(n)) R.push(n); const R2 = R.filter(n => n > 11), Q = R2.length ? R2 : R; return Q[h % Q.length]; }
export function assign(L, key, max = 49, avoid = []) { // prima i portieri, poi gli altri nell'ordine
  const taken = new Set(), out = []; let gk = false; const ix = [...L.keys()].sort((a, b) => (L[b].role === 'GK') - (L[a].role === 'GK') || a - b);
  for (const i of ix) { const p = L[i], f = p.role === 'GK' && !gk; if (f) gk = true; const n = pick(p, taken, key + '|' + (p.pid || p.name), f, max, f && avoid[i] === 1 ? 0 : avoid[i]); taken.add(n); out[i] = n; } return out; }

// v134 (LAB): il mondo della carriera: eta', crescita, calo, ritiri, rose che cambiano, valori, bilancio e mercato.
// Eta' e crescita si ricavano dal giocatore e dalla stagione (niente da salvare): nel salvataggio finiscono solo le rose cambiate dal mercato.
import { NATKEYS, NATOF, natIdx } from './nat2526.js';
import * as NUM from './numbers.js'; // v159
import { HOME, NAMES, NPOOL, DARK } from './natworld.js'; // v154
import { FIRST, LAST } from './youth.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = Math.random;
const SK = ['spd', 'ctl', 'pas', 'sho', 'fin', 'pow', 'tac', 'hea'], OLD_W = { spd: 1.5, pow: 1.1, tac: 1, hea: 1, fin: 0.8, sho: 0.7, ctl: 0.6, pas: 0.5 }; // con gli anni si perde prima la velocita', per ultima la tecnica
function seeded(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
let T0 = [], BASE = {}, CLUBS = [], NATS = [], LGN = {}, act = null, memo = new Map();
export function setBase(TEAMS) {
  T0 = TEAMS; BASE = {}; LGN = {}; for (const t of TEAMS) { BASE[t.key] = t; if (!t.p0) { t.p0 = t.players; t.r0 = t.rating; } }
  CLUBS = TEAMS.filter(t => t.league !== 'NZ2526F' && t.league !== 'SA9697'); NATS = TEAMS.filter(t => t.league === 'NZ2526F');
  for (const t of CLUBS) { const g = LGN[t.league0 = t.league] || (LGN[t.league] = { f: [], l: [] }); for (const p of t.p0) { const w = p.full.split(' '); if (w.length > 1) { g.f.push(w[0]); g.l.push(p.name); } } }
}
// ---------- una persona in una data stagione ----------
export function person(id, s) {
  const mk = id + '|' + s; let P = memo.get(mk); if (P) return P;
  if (id[0] === '*') { const c = act.cust[id]; P = grown(id, c.b, c.age, 0, s - c.s, seeded(id), c.b.nat || 'N_ITALIA', true); if (P.age > P.ret) P = { ...P, gone: true }; memo.set(mk, P); return P; } // dalla tua Primavera
  if (id.includes('~')) { P = homeP(id, s); memo.set(mk, P); return P; } // v154: gioca in patria
  const [slot, from] = id.split('@'), [k, i] = slot.split('#'), t = BASE[k], b = t.p0[+i], gk = b.role === 'GK'; let start = from ? Math.floor(+from) + 1 : 1, gen = from ? 1 : 0;
  for (;;) {
    const r = seeded(id + '|' + gen), age0 = gen ? 17 + Math.floor(r() * 3) : Math.floor(18 + (r() + r()) / 2 * 16), lr = r(), lon = lr < 0.06 ? 2 : lr < 0.28 ? 1 : 0, ret = Math.min(40, Math.max(age0 + 1, 33 + Math.floor(r() * 3) + lon * 2 + (gk ? 2 : 0)));
    if (age0 + s - start <= ret) {
      let q = b; if (gen) { const N = LGN[t.league0] || null, F = N ? N.f : FIRST, L = N ? N.l : LAST, f = F[Math.floor(r() * F.length)], l = L[Math.floor(r() * L.length)]; q = { ...b, name: l, full: f + ' ' + l, skin: r() < 0.5 ? b.skin : r() < 0.7 ? 0 : 2 }; }
      const shift = gen ? (r() < 0.07 ? 1.6 : -1 + r() * 1.7) : 0, c = NATOF[k] && NATOF[k][+i];
      P = grown(id, q, age0, shift, s - start, r, t.league === 'NZ2526F' ? k : c && c !== '.' ? NATKEYS[natIdx(c)] : null, !!gen, lon, ret); memo.set(mk, P); return P;
    }
    start += ret - age0 + 1; gen++;
  }
}
// v154: convocabili inventati che giocano nel campionato del loro paese (N_MESSICO~DF3): sempre gli stessi, crescono, invecchiano e lasciano il posto a un giovane
const RWT = { GK: {}, DF: { tac: 4, hea: 3, pow: 2.5, spd: 2, pas: 1.4, ctl: 1.3, sho: 0.6, fin: 0.5 }, MF: { pas: 3.4, ctl: 3, spd: 2, tac: 2, sho: 1.8, pow: 1.6, fin: 1.2, hea: 1.2 }, FW: { fin: 3.6, sho: 3, spd: 2.6, ctl: 2.4, hea: 1.6, pow: 1.7, pas: 1.5, tac: 0.5 } }, POS = { GK: ['GK'], DF: ['D', 'D', 'RB', 'LB'], MF: ['M', 'M', 'RW', 'LW'], FW: ['A'] };
const pools = { get it() { return [FIRST, LAST]; } };
function homeP(id, s) { const [k, q] = id.split('~'), role = q.slice(0, 2), t = BASE[k]; let start = 1, gen = 0;
  for (;;) { const r = seeded(id + '|' + gen), age0 = gen ? 17 + Math.floor(r() * 3) : Math.floor(18 + (r() + r()) / 2 * 16), ret = Math.min(39, Math.max(age0 + 1, 33 + Math.floor(r() * 4)));
    if (age0 + s - start <= ret) { const N = NAMES[NPOOL[k]] || pools.it, pk = a => a[Math.floor(r() * a.length)], f = pk(N[0]), l = N[1][(['GK', 'DF', 'MF', 'FW'].indexOf(role) * 7 + +q.slice(2) + gen * 5) % N[1].length], star = r() < 0.05, price = clamp(Math.round((t.r0 || t.rating) - 3.2 + (r() + r() - 1) * 4.5 + (star ? 5 : 0)), 9, 34), sk = Object.fromEntries(SK.map(x => [x, 0])); // quasi mai sopra i titolari, ogni tanto una sorpresa
      if (role !== 'GK') for (let n = Math.round((price - 4) / 0.85); n > 0; n--) { const w = RWT[role], T = SK.filter(x => sk[x] < 7), W1 = x => w[x] / (1 + sk[x] * 0.35); let x = r() * T.reduce((a, b) => a + W1(b), 0); for (const y of T) { x -= W1(y); if (x <= 0) { sk[y]++; break; } } }
      const b = { name: l, full: f + ' ' + l, num: 30 + +q.slice(2), role, pos: POS[role][+q.slice(2) % POS[role].length], sk, skin: r() < (DARK[k] ?? 0.1) ? 2 : r() < 0.3 ? 1 : 0, price };
      return { ...grown(id, b, age0, 0, s - start, r, k, !!gen, 0, ret), patria: true }; }
    start += ret - age0 + 1; gen++; } }
export const homeIds = k => Object.entries(HOME[k] || {}).flatMap(([q, n]) => Array.from({ length: n }, (_, i) => `${k}~${q}${i}`));
function grown(id, b, age0, shift, dt, r, nat, young, lon = 0, ret = 35) {
  const gk = b.role === 'GK', age = age0 + dt, pe = 30 + lon * 2.5 + (gk ? 3 : 0), gr = 0.16 + r() * 0.22, up = a => a < 24 ? -(24 - a) * gr : 0, dn = a => a > pe ? -(a - pe) * 0.42 : 0;
  const U = shift + up(age) - (young && id[0] !== '*' ? 0 : up(age0)), D = dn(age) - (young ? 0 : dn(age0)), sk = {};
  for (const k of SK) sk[k] = gk ? 0 : clamp(Math.round((b.sk[k] || 0) + U + D * OLD_W[k]), 0, 7);
  return { ...b, pid: id, sk, price: clamp(Math.round((b.price || 15) + (gk ? U * 3.6 + D * 3 : U * 5.2 + D * 4.8)), 6, 48), age, nat, lon, ret };
}
// ---------- rose ----------
const ids = k => (act.ros && act.ros[k]) || BASE[k].p0.map((p, i) => k + '#' + i);
export function rosterIds(k) { return ids(k).slice(); }
function order(slots, pool, stick) { // undici col posto giusto, poi la panchina
  const left = pool.slice(), xi = slots.map((b, i) => { let best = null, bv = -1e9; for (const p of left) { const v = p.price + (p.role !== b.role ? -60 : p.pos !== b.pos ? -3 : 0) + (stick && p.pid === stick[i] ? 1.6 : 0); if ((p.role === 'GK') !== (b.role === 'GK')) continue; if (v > bv) { bv = v; best = p; } } if (!best) best = left[0]; left.splice(left.indexOf(best), 1); return best; });
  left.sort((a, b) => b.price - a.price); const g = left.findIndex(p => p.role === 'GK'); if (g > 0) left.unshift(left.splice(g, 1)[0]); return xi.concat(left);
}
const natNum = (L, k) => { const N = NUM.assign(L, k, Math.max(26, L.length)); return L.map((p, i) => ({ ...p, num: N[i] })); }; // v159: in nazionale numeri da 1 a 26
function unique(L) { // due cognomi uguali o due numeri uguali nella stessa squadra: si distinguono
  const nm = new Set(), no = new Set(); return L.map(p => { let n = p.name, num = p.num; if (nm.has(n.toUpperCase())) n = (p.full[0] + '. ' + p.name).slice(0, 18); while (nm.has(n.toUpperCase())) n += 'o'; nm.add(n.toUpperCase()); if (no.has(num) || (num === 1 && p.role !== 'GK')) num = NUM.pick(p, no, p.pid || p.name, p.role === 'GK' && !no.has(1)); no.add(num); return n === p.name && num === p.num ? p : { ...p, name: n, num }; });
}
export function refresh(k) { const t = BASE[k], s = act.season, I = ids(k); let L = I.map(id => person(id, s)); L = unique(s === 1 && !(act.ros && act.ros[k]) ? L : order(t.p0.slice(0, 11), L, t.p0.map((p, i) => k + '#' + i))); t.players = L; t.rating = Math.round(L.slice(0, 11).reduce((a, p) => a + p.price, 0) / 11 * 10) / 10; }
let byNat = {};
// tutti i convocabili di una nazione: chi gioca nei club del gioco, chi gioca altrove, gli inventati in patria
export function poolOf(k) { const t = BASE[k], club = byNat[k] || [], ids0 = new Set(club.map(p => p.pid)), fu = new Set(club.map(p => p.full)), nm = new Set(); return club.concat(t.p0.map((p, i) => person(k + '#' + i, act.season)).filter(p => !fu.has(p.full) && !ids0.has(p.pid)), homeIds(k).filter(id => !ids0.has(id)).map(id => person(id, act.season))).map(p => { let n = p.name; for (let i = 1; nm.has(n) && i < 9; i++) n = p.full.slice(0, i) + '. ' + p.name; while (nm.has(n)) n += 'o'; nm.add(n); return n === p.name ? p : { ...p, name: n }; }); }
export const nationsNow = () => nations();
function nations() { // nazionali: i migliori di quella nazione in tutti i campionati, piu' quelli che giocano altrove
  const by = {}, full = new Map(); byNat = by; for (const t of CLUBS) for (const p of t.players) { if (p.nat) (by[p.nat] = by[p.nat] || []).push(p); if (act.season === 1) full.set(p.full, p); }
  for (const t of NATS) { const Q = act.nq && act.nq.k === t.key && act.nq.ids.length >= 11 ? act.nq.ids : null; if (Q) { const P = new Map(poolOf(t.key).map(p => [p.pid, p])), L0 = Q.map(id => P.get(id)).filter(Boolean); if (L0.length >= 11) { t.players = natNum(unique(order(t.p0.slice(0, 11), L0)), t.key); t.rating = Math.round(t.players.slice(0, 11).reduce((a, p) => a + p.price, 0) / 11 * 10) / 10; continue; } } // v154: la tua nazionale e' quella che convochi tu
    const own = t.p0.map((p, i) => person(t.key + '#' + i, act.season)), has = new Set((by[t.key] || []).map(p => p.full)), pool = (by[t.key] || []).slice(); let L;
    if (act.season === 1) { const nm = new Set(own.map(p => p.full)); L = own.map(p => full.has(p.full) ? { ...p, pid: full.get(p.full).pid } : p).concat(pool.filter(p => !nm.has(p.full)).sort((a, b) => b.price - a.price).slice(0, 8)); }
    else { for (const p of own) if (!has.has(p.full)) pool.push(p); L = order(t.p0.slice(0, 11), pool.sort((a, b) => b.price - a.price).slice(0, 60)); const x = L.slice(0, 11), r = L.slice(11), want = { GK: 1, DF: 4, MF: 4, FW: 3 }; for (const q in want) x.push(...r.filter(p => p.role === q).slice(0, want[q])); const g = x.slice(11).sort((a, b) => (b.role === 'GK') - (a.role === 'GK') || b.price - a.price), five = [g[0]]; for (const q of ['DF', 'MF', 'FW']) { const p = g.find(o => o.role === q && !five.includes(o)); if (p) five.push(p); } for (const p of g) if (five.length < 5 && !five.includes(p)) five.push(p); L = x.slice(0, 11).concat(five, g.filter(p => !five.includes(p))); }
    t.players = natNum(unique(L), t.key); t.rating = Math.round(L.slice(0, 11).reduce((a, p) => a + p.price, 0) / 11 * 10) / 10; }
}
export function enter(C) { act = C; C.ros = C.ros || {}; C.cust = C.cust || {}; memo = new Map(); for (const t of CLUBS) refresh(t.key); nations(); }
export function leave() { if (!act) return; act = null; memo = new Map(); for (const t of T0) { t.players = t.p0; t.rating = t.r0; } }
export const inNation = p => p.nat && BASE[p.nat] && BASE[p.nat].players.slice(0, 20).some(q => q.pid === p.pid);
export function where(pid) { return CLUBS.find(t => t.players.some(p => p.pid === pid)); }
// ---------- soldi (milioni) ----------
const ageF = a => a <= 21 ? 1.4 : a <= 25 ? 1.2 : a <= 29 ? 1 : a <= 31 ? 0.75 : a <= 33 ? 0.5 : 0.25;
const raw = pr => 0.2 * Math.exp((pr - 14) * 0.185);
export const valueOf = p => Math.max(0.05, raw(p.price) * ageF(p.age || 26)), wageOf = p => 0.04 + raw(p.price) * 0.12;
export const money = v => { const a = Math.abs(v); return (v < 0 ? '−' : '') + (a >= 10 ? Math.round(a) : a >= 1 ? a.toFixed(1).replace('.', ',') : a.toFixed(2).replace('.', ',')) + ' M€'; };
export const wagesOf = k => BASE[k].players.reduce((s, p) => s + wageOf(p), 0);
export function newFin(C) { const w = wagesOf(C.me); C.fin = { w0: w, cash: w * 0.55 + 0.4, log: { sponsor: 0, gate: 0, win: 0, cup: 0, prize: 0, sell: 0, buy: 0, wage: 0 }, listed: [], bids: [], tried: {} }; }
export function finSeason(C) { const F = C.fin, w = Math.max(F.w0 * 0.6, (F.w0 + wagesOf(C.me)) / 2); F.w0 = w; F.last = F.log; F.log = { sponsor: 0, gate: 0, win: 0, cup: 0, prize: 0, sell: 0, buy: 0, wage: 0 }; add(C, 'sponsor', w * 0.45); F.tried = {}; F.bids = []; }
export function add(C, k, v) { const F = C.fin; F.cash += v; F.log[k] = (F.log[k] || 0) + v; }
export function matchMoney(C, o) { // incasso (in casa: dipende da classifica, avversario e risultati), premi per vittoria e pareggio, stipendi
  const F = C.fin, w = F.w0; F.mood = clamp((F.mood ?? 1) + (o.won ? 0.06 : o.draw ? 0 : -0.07), 0.6, 1.5);
  if (o.home) add(C, 'gate', w * 0.024 * F.mood * (0.7 + 0.6 * clamp((BASE[o.opp].rating - 14) / 18, 0, 1)) * (o.cup ? 0.8 : 1)); if (o.won) add(C, 'win', w * 0.006); else if (o.draw) add(C, 'win', w * 0.002);
  if (o.league) add(C, 'wage', -wagesOf(C.me) / o.rounds);
}
// ---------- mercato ----------
export const SQ_MAX = 24, SQ_MIN = 15;
function setRos(k, L) { act.ros[k] = L; refresh(k); }
const fresh = (C, k, role) => { const t = BASE[k], sl = t.p0.map((p, i) => i).filter(i => t.p0[i].role === role), i = sl[Math.floor(rnd() * sl.length)] ?? 0; C.nid = (C.nid || 0) + 1; return `${k}#${i}@${C.season - 1 + (C.nid % 1000) / 1000}`; }; // ragazzo che prende il posto di chi parte
export function move(C, pid, from, to, swap) { // passa di squadra; chi vende si rinforza con un giovane, chi compra (se e' il computer) lascia partire il piu' debole nel ruolo
  const p = person(pid, C.season); let A = ids(from).filter(x => x !== pid), B = ids(to).concat(pid);
  if (to !== C.me) { const w = BASE[to].players.filter(q => q.role === p.role).sort((a, b) => a.price - b.price)[0]; if (w) { B = B.filter(x => x !== w.pid); if (swap) A = A.concat(w.pid); } }
  if (from !== C.me && !swap && A.length < 16) A = A.concat(fresh(C, from, p.role)); setRos(from, A); setRos(to, B); return p;
}
export function askOf(C, p, k) { const t = BASE[k], st = t.players.slice(0, 11).some(q => q.pid === p.pid), r = seeded(p.pid + '|' + C.season)(); return valueOf(p) * (st ? 1.3 : 0.95) * (0.9 + r * 0.35); }
export function wants(C, p) { return p.price <= BASE[C.me].rating + 8 + C.rep * 0.04; } // un campione non scende in una squadra piccola
export function search(C, f) { // f = { role, max, nat, age }
  const out = []; for (const t of CLUBS) if (t.key !== C.me) for (const p of t.players) { if (f.role && p.role !== f.role) continue; if (f.age === 'g' && p.age > 23) continue; if (f.age === 'e' && p.age < 30) continue; if (f.keys && !f.keys.includes(t.key)) continue; if (!wants(C, p)) continue; const a = askOf(C, p, t.key); if (f.cash && a > C.fin.cash) continue; out.push({ p, k: t.key, a }); }
  if (!f.keys) for (const t of NATS) for (const id of homeIds(t.key)) { const p = person(id, C.season); if ((f.role && p.role !== f.role) || (f.age === 'g' && p.age > 23) || (f.age === 'e' && p.age < 30) || !wants(C, p) || where(id)) continue; const a = valueOf(p); if (f.cash && a > C.fin.cash) continue; out.push({ p, k: t.key, a }); } // v154: anche chi gioca in patria
  return out.sort((x, y) => y.p.price - x.p.price || x.a - y.a).slice(0, 40);
}
export function buy(C, pid, k, mult) { // offerta all'80, 100 o 120% del prezzo chiesto
  const hm = pid.includes('~') && !where(pid), p = hm ? person(pid, C.season) : BASE[k].players.find(q => q.pid === pid), F = C.fin; if (!p) return { t: 'Non è più in vendita.' }; const a = (hm ? valueOf(p) : askOf(C, p, k)) * mult; if (BASE[C.me].players.length >= SQ_MAX) return { t: `Rosa piena (${SQ_MAX}): prima vendi qualcuno.` }; if (a > F.cash) return { t: 'Non hai abbastanza soldi.' }; if ((F.tried[pid] || -9) > C.pos - 3) return { t: 'Hanno già risposto: riprova tra qualche partita.' };
  if (rnd() > { 0.8: 0.25, 1: 0.75, 1.2: 1 }[mult]) { F.tried[pid] = C.pos; return { t: hm ? 'Il suo club rifiuta l\'offerta.' : `${BASE[k].name} rifiuta l'offerta.` }; }
  add(C, 'buy', -a); if (hm) setRos(C.me, ids(C.me).concat(pid)); else move(C, pid, k, C.me); return { ok: true, p, a, t: `${p.name} è tuo per ${money(a)}!` };
}
const canSell = (C, p) => { const L = BASE[C.me].players; return L.length > SQ_MIN && L.filter(q => q.role === p.role).length > { GK: 1, DF: 4, MF: 4, FW: 2 }[p.role]; };
export function sellCheck(C, pid) { const p = BASE[C.me].players.find(q => q.pid === pid); return p && canSell(C, p); }
export function bidsFor(C, open) { // le altre squadre si fanno avanti, soprattutto per chi hai messo in vendita
  const F = C.fin; F.bids = F.bids.filter(b => b.end > C.pos && BASE[C.me].players.some(p => p.pid === b.pid)); if (!open) { F.bids = []; return []; }
  const nw = []; for (const p of BASE[C.me].players) { const l = F.listed.includes(p.pid); if (F.bids.some(b => b.pid === p.pid) || rnd() > (l ? 0.6 : p.price > BASE[C.me].rating + 2 ? 0.07 : 0.02)) continue; const q = CLUBS.filter(t => t.key !== C.me && t.rating > p.price - 9 && t.rating < p.price + 5), t = q[Math.floor(rnd() * q.length)]; if (!t) continue;
    const b = { pid: p.pid, name: p.name, k: t.key, a: valueOf(p) * (l ? 0.7 + rnd() * 0.45 : 0.95 + rnd() * 0.6), end: C.pos + 4 }; F.bids.push(b); nw.push(b); } return nw;
}
export function sell(C, b) { const p = BASE[C.me].players.find(q => q.pid === b.pid); if (!p) return { t: 'Non è più in rosa.' }; if (!canSell(C, p)) return { t: 'Rosa troppo corta in quel ruolo: prima compra un sostituto.' }; add(C, 'sell', b.a); move(C, b.pid, C.me, b.k); C.fin.bids = C.fin.bids.filter(x => x !== b); C.fin.listed = C.fin.listed.filter(x => x !== b.pid); return { ok: true, p, t: `${p.name} ceduto per ${money(b.a)}.` }; }
export const custMine = C => ids(C.me).filter(i => i[0] === '*').map(i => C.cust[i]).filter(Boolean), redo = k => { memo = new Map(); refresh(k); }; // v157
export function promote(C, y) { C.nid = (C.nid || 0) + 1; const id = '*' + C.nid; const { primavera, talent, xp, games, grown, ...b } = y; if (y.pre) Object.assign(b, { talent, xp, grown }); C.cust[id] = { b: { ...b, nat: y.nat || 'N_ITALIA' }, s: C.season, age: 19 }; setRos(C.me, ids(C.me).concat(id)); return id; }
export function cpuMarket(C, n) { // scambi tra le squadre del computer
  const out = []; if (n > 40) for (const t of NATS) for (const id of homeIds(t.key)) { const p = person(id, C.season); if (p.price < 21 || rnd() > 0.12 || where(id)) continue; const q = CLUBS.filter(x => x.key !== C.me && x.rating > p.price - 4 && x.rating < p.price + 1.5), b = q[Math.floor(rnd() * q.length)]; if (!b) continue; const w = b.players.filter(x => x.role === p.role).sort((x, y) => x.price - y.price)[0]; setRos(b.key, ids(b.key).filter(x => !w || x !== w.pid).concat(id)); out.push({ p, a: t.key, b: b.key }); } // v154: d'estate qualcuno lascia il suo paese
  for (let i = 0; i < n * 6 && out.length < n; i++) { const t = CLUBS[Math.floor(rnd() * CLUBS.length)]; if (t.key === C.me) continue; const p = t.players[Math.floor(rnd() * t.players.length)], q = CLUBS.filter(x => x.key !== C.me && x !== t && x.rating > p.price - 4 && x.rating < p.price + 1.5 && x.rating > t.rating - 3), b = q[Math.floor(rnd() * q.length)]; if (!b || p.price < t.rating - 1) continue; move(C, p.pid, t.key, b.key, true); out.push({ p, a: t.key, b: b.key }); }
  return out.sort((x, y) => y.p.price - x.p.price);
}
export function clean(C) { // a inizio stagione: via i ritirati arrivati dalla Primavera e gli elenchi vecchi
  for (const k in C.ros) { const n = C.ros[k].filter(id => id[0] !== '*' || !person(id, C.season).gone); if (n.length !== C.ros[k].length) { while (n.length < 16) n.push(fresh(C, k, 'MF')); C.ros[k] = n; } }
  const used = new Set(Object.values(C.ros).flat()); for (const id in C.cust) if (!used.has(id)) delete C.cust[id];
}

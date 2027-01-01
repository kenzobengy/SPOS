// v132 (LAB): carriera, prima tappa. Un solo motore per l'allenatore e per il giocatore:
// stagione completa (campionato, coppa nazionale, due coppe europee), promozioni e retrocessioni, obiettivi, fiducia, esonero, offerte.
// La squadra che segui usa il motore del campionato (league.js); le altre serie e le altre partite di coppa sono simulate con la forza delle rose.
import * as LG from './league.js';
import * as W from './world.js';
import * as ST from './stats.js';
import { CONT } from './natworld.js'; // v154
import * as AGE from './age.js'; // v155
import { makeYouth, FIRST, LAST, ROLE_W, PRE, makePre, putPre, growPre } from './youth.js';
const rnd = Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const KEYS = { coach: 'spos_career_v1', player: 'spos_career_pl_v1', ct: 'spos_ct_v1' }; let mute = false; // v155: ct = prova da commissario tecnico (LAB)
// v133: sei nazioni con prima e seconda serie; up = promosse e retrocesse, c1 e c2 = posti nelle due coppe europee
export const COUNTRIES = {
  IT: { name: 'Italia', divs: ['SA2526F', 'SB2526F'], cup: 'COPPA NAZIONALE', up: 3, c1: 4, c2: 3 }, EN: { name: 'Inghilterra', divs: ['EN1', 'EN2'], cup: 'COPPA D\'INGHILTERRA', up: 3, c1: 4, c2: 2 },
  ES: { name: 'Spagna', divs: ['LL2526F', 'ES2'], cup: 'COPPA DI SPAGNA', up: 3, c1: 4, c2: 2 }, DE: { name: 'Germania', divs: ['DE1', 'DE2'], cup: 'COPPA DI GERMANIA', up: 2, c1: 4, c2: 2 },
  FR: { name: 'Francia', divs: ['FR1', 'FR2'], cup: 'COPPA DI FRANCIA', up: 2, c1: 3, c2: 2 }, NL: { name: 'Olanda', divs: ['NL1', 'NL2'], cup: 'COPPA D\'OLANDA', up: 2, c1: 2, c2: 2 } };
export const DIV_NAME = {}; for (const c in COUNTRIES) COUNTRIES[c].divs.forEach((d, i) => { DIV_NAME[d] = `SERIE ${'AB'[i]} ${COUNTRIES[c].name.toUpperCase()}`; }); // v150: stessi nomi per tutti
const OLD_DIV = { 'SERIE A': 'SA2526F', 'SERIE B': 'SB2526F', LIGA: 'LL2526F', 'LIGA 2': 'ES2', 'INGHILTERRA 1': 'EN1', 'INGHILTERRA 2': 'EN2', 'GERMANIA 1': 'DE1', 'GERMANIA 2': 'DE2', 'FRANCIA 1': 'FR1', 'FRANCIA 2': 'FR2', 'OLANDA 1': 'NL1', 'OLANDA 2': 'NL2' }; // nomi di prima, nei trofei gia' salvati
export const countryOf = d => Object.keys(COUNTRIES).find(c => COUNTRIES[c].divs.includes(d));
export const CUP_NAME = { NC: 'COPPA NAZIONALE', C1: 'COPPA DELLE STELLE', C2: 'COPPA CONTINENTALE' }; // C1 = i campioni, C2 = la seconda coppa europea
let TEAMS = [], byKey = {};
export function init(T) { TEAMS = T; byKey = Object.fromEntries(T.map(t => [t.key, t])); W.setBase(T); }
export const enter = C => { W.enter(C); syncPs(C); return C; }, leave = () => W.leave(); // v134: con la carriera aperta le squadre hanno le rose di quella carriera
export function syncPs(C) { for (const k in C.L.ps) { const have = new Set(), P = C.L.ps[k]; for (const p of byKey[k].players) { have.add(p.name); if (!P[p.name]) P[p.name] = freshPs(); } for (const y of (C.L.youth || {})[k] || []) have.add(y.name); if (C.pl && k === C.me) { have.add(C.pl.name); if (!P[C.pl.name]) P[C.pl.name] = freshPs(); } for (const n in P) if (!have.has(n)) delete P[n]; } }
const rating = k => byKey[k].rating;
const loaded = {};
export function saveC(C) { if (!C.L || mute) return; C.when = new Date().toISOString(); try { localStorage.setItem(KEYS[C.trial ? 'ct' : C.mode], JSON.stringify(C)); } catch (e) { C.saveErr = true; } }
export function loadC(mode) { try { const s = localStorage.getItem(KEYS[mode]); return s ? modern(JSON.parse(s)) : null; } catch (e) { return null; } }
function modern(C) { // carriere cominciate con la v132: si aggiungono i campionati nuovi, le soste e il mercato
  LG.renameCareer(C); // v158
  for (const c in COUNTRIES) for (const d of COUNTRIES[c].divs) if (!C.comp[d]) { C.comp[d] = TEAMS.filter(t => t.league === d).map(t => t.key); C.other[d] = freshDiv(C.comp[d]); }
  if (C.pl) { C.pl.nat = C.pl.nat || 'N_ITALIA'; C.pl.naz = C.pl.naz || { ap: 0, g: 0, u: 0, ug: 0 }; }
  C.ros = C.ros || {}; C.cust = C.cust || {}; if (C.pl) { C.pl.wear = C.pl.wear || 0; C.pl.care = C.pl.care || 0; if (C.pl.gift == null) C.pl.gift = giftOf(); }
  if (C.mode === 'coach' && !C.fin) { W.enter(C); W.newFin(C); W.add(C, 'sponsor', C.fin.w0 * 0.45); } if (C.fired) { C.idle = true; C.wait = C.wait || 0; }
  if (!C.done && !C.sched.some(e => e.t === 'N')) { const nr = C.L.rounds.length, from = C.L.round + 1, S0 = C.sched, out = []; for (const e of S0) { if (e.t === 'L') for (const x of EXTRA.filter(x => x.t !== 'T')) if (Math.round(x.a * nr / 38) === e.k && e.k > from) out.push({ t: x.t, k: x.k }); out.push(e); } C.sched = out; }
  if (C.L) LG.upgrade(C.L); C.pers = C.pers || []; for (const p of C.palmares || []) if (OLD_DIV[p.t]) p.t = DIV_NAME[OLD_DIV[p.t]]; if (C.mode === 'coach' && !C.cnat) C.cnat = (C.exPl && C.exPl.nat) || 'N_ITALIA'; // v150
  if (!C.done && !C.nt) addFinals(C); return C;
}
// v139: la carriera si porta fuori con un file (e si rimette dentro, anche su un altro dispositivo)
export const exportC = C => JSON.stringify({ app: 'SPOS', kind: 'career', v: 1, saved: new Date().toISOString(), C });
export function importC(txt) { const d = JSON.parse(txt), C = d && d.kind === 'career' ? d.C : null; if (!C || !KEYS[C.mode] || !C.L || !C.L.table || !C.comp || !byKey[C.me] || (C.mode === 'player' && !C.pl)) throw new Error('file non valido');
  const old = localStorage.getItem(KEYS[C.mode]); localStorage.setItem(KEYS[C.mode], JSON.stringify(C)); const N = loadC(C.mode); if (!N) { if (old) localStorage.setItem(KEYS[C.mode], old); else localStorage.removeItem(KEYS[C.mode]); throw new Error('file non valido'); } return N; }
export function clearC(mode) { try { localStorage.removeItem(KEYS[mode]); } catch (e) {} }

const poisson = l => { let k = 0, p = Math.exp(-l), s = p; const u = rnd(); while (u > s && k < 9) { k++; p *= l / k; s += p; } return k; };
function simLight(h, a, neutral) { const x = rating(h) ** 2.4, y = rating(a) ** 2.4, r = x / (x + y); return [poisson(0.35 + 2.3 * r + (neutral ? 0 : 0.25)), poisson(0.35 + 2.3 * (1 - r))]; }
const emptyRow = () => ({ p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
function rec(tab, h, a, gh, ga) { const H = tab[h], A = tab[a], F = (t, d) => { t.fo = ((t.fo || '') + (d > 0 ? 'V' : d < 0 ? 'P' : 'N')).slice(-5); }; F(H, gh - ga); F(A, ga - gh); /* v152: ultime 5 */ H.p++; A.p++; H.gf += gh; H.ga += ga; A.gf += ga; A.ga += gh; if (gh > ga) { H.w++; A.l++; H.pts += 3; } else if (gh < ga) { A.w++; H.l++; A.pts += 3; } else { H.d++; A.d++; H.pts++; A.pts++; } }
export const sortTab = tab => Object.entries(tab).map(([k, t]) => ({ k, ...t, dr: t.gf - t.ga })).sort((x, y) => y.pts - x.pts || y.dr - x.dr || y.gf - x.gf || x.k.localeCompare(y.k));
const freshDiv = keys => ({ tab: Object.fromEntries(keys.map(k => [k, emptyRow()])), keys: shuffle(keys), done: 0 }), roundsOf = O => O.rounds || robin(O.keys); // il calendario si ricava dall'ordine delle squadre: salvataggi piccoli
function robin(keys) { const arr = keys.slice(), n = arr.length, R = []; for (let r = 0; r < n - 1; r++) { const m = []; for (let i = 0; i < n / 2; i++) { const a = arr[i], b = arr[n - 1 - i]; m.push(r % 2 ? { h: b, a } : { h: a, a: b }); } R.push(m); arr.splice(1, 0, arr.pop()); } return R.concat(R.map(r => r.map(m => ({ h: m.a, a: m.h })))); }

// ---------- nuova carriera ----------
export const repOf = k => { const A = TEAMS.filter(t => t.league !== 'NZ2526F' && t.league !== 'SA9697').map(t => t.rating), lo = Math.min(...A), hi = Math.max(...A); return Math.round((rating(k) - lo) / (hi - lo) * 100); };
export function newCareer(mode, me, opt = {}) {
  const C = { v: 1, mode, start: opt.start || 'libera', me, season: 1, year: 2026, rep: opt.start === 'gavetta' ? 8 : Math.max(8, repOf(me)), trust: 60, news: [], palmares: [], jobs: [{ k: me, y: opt.year || 2026 }], comp: {}, sim: 0 }; if (opt.trial) Object.assign(C, { trial: opt.trial, idle: true, wait: 0, year: opt.year, natJob: opt.trial.k, natTrust: 60 });
  for (const c in COUNTRIES) for (const d of COUNTRIES[c].divs) C.comp[d] = TEAMS.filter(t => t.league === d).map(t => t.key);
  if (mode === 'player') { C.pl = opt.pl; C.trust = 12; } else C.cnat = opt.cnat || 'N_ITALIA'; // v150: nazionalita' dell'allenatore
  W.enter(C); if (mode === 'coach') { W.newFin(C); C.fin.cash -= C.fin.w0 * 0.45; W.add(C, 'sponsor', C.fin.w0 * 0.45); } C.euro = firstEuro(C); startSeason(C); return C;
}
const natOf = C => { for (const c in COUNTRIES) if (COUNTRIES[c].divs.some(d => C.comp[d].includes(C.me))) return c; return 'IT'; };
export const divOf = (C, k) => Object.keys(C.comp).find(d => C.comp[d].includes(k));
const byRat = a => a.slice().sort((x, y) => rating(y) - rating(x));
function firstEuro(C) { const o = { C1: [], C2: [] }; for (const c in COUNTRIES) { const N = COUNTRIES[c], t = byRat(C.comp[N.divs[0]]); o.C1.push(...t.slice(0, N.c1)); o.C2.push(...t.slice(N.c1, N.c1 + N.c2)); } return o; }
function knock(name, keys) { // tabellone a gara unica: se le squadre non sono una potenza di due, le piu' deboli fanno un turno preliminare
  const K = byRat(keys); let n = 1; while (n * 2 <= K.length) n *= 2; const extra = K.length - n, cup = { id: 'NC', name, ko: [], bye: [] };
  if (extra) { const low = shuffle(K.slice(K.length - extra * 2)); cup.bye = K.slice(0, K.length - extra * 2); cup.ko.push({ name: 'TURNO PRELIMINARE', ties: pair(low) }); } else cup.ko.push({ name: koName(n), ties: pair(shuffle(K)) });
  cup.total = Math.round(Math.log2(n)) + (extra ? 1 : 0); return cup;
}
const pair = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push({ h: a[i], a: a[i + 1] }); return o; };
const koName = n => ({ 2: 'FINALE', 4: 'SEMIFINALE', 8: 'QUARTI DI FINALE', 16: 'OTTAVI DI FINALE', 32: 'SEDICESIMI DI FINALE' }[n] || n + ' SQUADRE');
function euroCup(id, keys) { const K = byRat(keys), ng = K.length / 4, pots = [0, 1, 2, 3].map(i => shuffle(K.slice(i * ng, (i + 1) * ng))), groups = []; for (let g = 0; g < ng; g++) { const t = pots.map(p => p[g]); groups.push({ tab: Object.fromEntries(t.map(k => [k, emptyRow()])), rounds: robin(shuffle(t)) }); } return { id, name: CUP_NAME[id], groups, ko: [], total: 6 + Math.log2(ng * 2) }; }

// ---------- v135: nazionali: qualificazioni e fase finale ----------
// Ciclo: Europeo 2028, Mondiale 2030... (v167: la carriera parte dal 2026/27) Le qualificazioni si giocano nelle soste, la fase finale d'estate a campionato finito.
const natKeys = () => TEAMS.filter(t => t.league === 'NZ2526F').map(t => t.key); export const contOf = k => CONT[k] || 'EU';
export const myNat = C => C.mode === 'player' ? C.pl.nat : C.natJob || null;
const draw = (keys, n) => { const K = byRat(keys), g = Array.from({ length: n }, () => []); for (let i = 0; i < K.length; i += n) shuffle(K.slice(i, i + n)).forEach((k, j) => g[j].push(k)); return g.map(t => ({ tab: Object.fromEntries(t.map(k => [k, emptyRow()])), rounds: robin(shuffle(t)) })); };
// v154: Mondiale con 40 nazionali: gironi per continente, passano le 10 prime e le 6 migliori seconde. Negli altri anni pari un torneo per continente:
// l'Europeo ha le qualificazioni (16 squadre, passano 8), America, Africa e Asia hanno 8 nazionali e vanno dirette alla fase finale. C.nt = Mondiale o Europeo, C.ntx = gli altri tre.
export const CONT_N = { EU: 'EUROPEO', AM: 'COPPA DELLE AMERICHE', AF: "COPPA D'AFRICA", AS: "COPPA D'ASIA" }, inN = (N, k) => !!k && (N.wc ? N.v === 2 || N.groups.some(g => g.tab[k]) : (N.cont || 'EU') === contOf(k));
export const nts = C => C.nt ? [C.nt, ...(C.ntx || [])] : []; export const ntMine = C => { const k = myNat(C); return nts(C).find(N => inN(N, k)) || C.nt; };
const artN = N => /^EUROPEO/.test(N.name) ? "l'" + N.name : /^COPPA/.test(N.name) ? 'la ' + N.name : 'il ' + N.name;
function newCycle(C, left) { // left = soste ancora da giocare prima della fase finale
  const end = C.year % 2 ? C.year + 1 : C.year + 2, wc = end % 4 === 2, by = c => natKeys().filter(k => contOf(k) === c), gr = c => { const K = by(c); return draw(K, K.length / 4); };
  C.nt = { v: 2, wc, end, name: (wc ? 'MONDIALE ' : 'EUROPEO ') + end, cont: wc ? null : 'EU', groups: wc ? ['EU', 'AM', 'AF', 'AS'].flatMap(gr) : gr('EU'), done: 0, max: Math.min(6, left), fin: null, win: null };
  C.ntx = wc ? [] : ['AM', 'AF', 'AS'].map(c => ({ v: 2, wc: false, end, name: `${CONT_N[c]} ${end}`, cont: c, groups: null, done: 0, max: 0, fin: null, win: null }));
}
function addFinals(C) { if (!C.nt) newCycle(C, C.sched.filter((e, i) => e.t === 'N' && i >= (C.pos || 0)).length + (C.year % 2 ? 0 : 4)); if (C.year + 1 === C.nt.end) { C.sched.push({ t: 'P', k: 0 }, { t: 'P', k: 1 }); for (let k = 0; k < 6; k++) C.sched.push({ t: 'T', k }); } }
// nella prova si puo' andare avanti anche senza qualificarsi: si prende il posto della seconda del girone (o dell'ultima ripescata)
function enterFin(N, me) { const q = N.fin.q; if (q.includes(me)) return; const g = N.groups.find(x => x.tab[me]), T = g ? sortTab(g.tab).map(x => x.k) : [], out = T[1] && q.includes(T[1]) ? T[1] : q[q.length - 1], q2 = q.map(k => k === out ? me : k); N.fin = { groups: draw(q2, q2.length / 4), ko: [], q: q2 }; }
function startFinals(C) { const me = myNat(C);
  for (const N of nts(C)) { if (N.fin) continue; let q;
    if (!N.groups) q = natKeys().filter(k => contOf(k) === N.cont); else { const T = N.groups.map(g => sortTab(g.tab)), by = (a, b) => b.pts - a.pts || b.dr - a.dr || b.gf - a.gf; q = N.wc && N.v === 2 ? T.map(t => t[0].k).concat(T.map(t => t[1]).sort(by).slice(0, 16 - T.length).map(x => x.k)) : T.flatMap(t => [t[0].k, t[1].k]); if (N.wc && N.v !== 2) q.push(...T.map(t => t[2]).sort(by).slice(0, 4).map(x => x.k)); }
    N.fin = { groups: draw(q, q.length / 4), ko: [], q }; const mine = me && inN(N, me); if (mine || N === C.nt) news(C, `Comincia ${artN(N)}: ${q.length} nazionali.`);
    if (mine && N.groups && C.trial && C.trial.force) enterFin(N, me); if (mine && N.groups) { if (N.fin.q.includes(me)) news(C, `${nm(me)} è qualificata!`); else { news(C, `${nm(me)} non si è qualificata.`); if (C.natJob) { C.natTrust -= rating(me) > 26 ? 45 : 20; natCheck(C); } } } }
}
function natTies(C, e, N = ntMine(C)) { // partite di una sosta (N) o di un turno della fase finale (T)
  if (!N || e.t === 'P') return null; if (e.t === 'N') return N.groups && N.done < N.max ? { comp: `QUALIFICAZIONI ${N.name}`, name: `PARTITA ${N.done + 1} DI ${N.max}`, list: N.groups.flatMap(g => g.rounds[N.done]), groups: N.groups } : null;
  const F = N.fin; if (!F) return null; if (e.k < 3) return { comp: N.name, name: `GIRONE · PARTITA ${e.k + 1} DI 3`, list: F.groups.flatMap(g => g.rounds[e.k]), groups: F.groups }; const R = F.ko[e.k - 3]; return R && !(N.win && R.ties[0].gh != null) ? { comp: N.name, name: R.name, list: R.ties, ko: true, final: R.ties.length === 1 } : null;
}
function closeNat(C, e) { for (const N of nts(C)) closeN(C, e, N); }
function closeN(C, e, N) { // il resto del turno, poi il sorteggio di quello dopo
  const q = natTies(C, e, N); if (!q) return; for (const m of q.list) if (m.gh == null) { const r = simLight(m.h, m.a, true); natSet(q, m, ...r); ST.simGame(natStats(C, N), byKey[m.h], byKey[m.a], ...r); }
  if (e.t === 'N') { N.done++; return; }
  if (e.k === 2) { const T = N.fin.groups.map(g => sortTab(g.tab).map(x => x.k)), n = T.length, t = []; for (let i = 0; i < n; i += 2) t.push({ h: T[i][0], a: T[i + 1][1] }); for (let i = 0; i < n; i += 2) t.push({ h: T[i + 1][0], a: T[i][1] }); N.fin.ko.push({ name: koName(n * 2), ties: t }); }
  else if (e.k > 2) { if (q.final) { N.win = q.list[0].w; const mine = N === C.nt || inN(N, myNat(C)); if (mine) news(C, `${nm(N.win)} vince ${artN(N)}!`); if (mine) awards(C, N.sf, N.wc ? 'WC' : 'EU', N.name); indemnity(C, N); if (N.win === myNat(C) && (C.mode === 'coach' || (C.wc && C.wc.in))) { C.palmares.push({ y: C.year, t: N.name }); if (C.mode === 'coach') { C.rep = clamp(C.rep + 15, 0, 100); C.natTrust = 100; } } } else { const w = q.list.map(m => m.w); N.fin.ko.push({ name: koName(w.length), ties: pair(w) }); } }
}
// chi della tua squadra ha giocato la fase finale: indennizzo al club (come fa la FIFA) e ritorno con la stanchezza addosso
function indemnity(C, N) {
  if (!C.me || C.idle) return; const L = N.fin.groups.flatMap(g => g.rounds.flat()).concat(N.fin.ko.flatMap(r => r.ties)), who = []; let tot = 0;
  for (const k of N.fin.q) { const n = L.filter(m => m.gh != null && (m.h === k || m.a === k)).length; for (const p of byKey[k].players.slice(0, 26)) { const c = p.pid && W.where(p.pid); if (!c || c.key !== C.me) continue; who.push((byKey[C.me].players.find(x => x.pid === p.pid) || p).name); (C.natBack = C.natBack || []).push({ pid: p.pid, c: clamp(1 - n * 0.055, 0.6, 1), inj: rnd() < 0.05 * AGE.risk(p) ? 1 + Math.floor(rnd() * 4) + AGE.longer(p) : 0 }); if (C.fin) tot += C.fin.w0 * 0.0035 * n; } }
  if (C.mode === 'coach' && who.length && C.fin) { W.add(C, 'nat', tot); news(C, `Indennizzo dalle nazionali per ${who.length > 4 ? who.slice(0, who.length === 5 ? 3 : 4).join(', ') + ` e altri ${who.length === 5 ? 2 : who.length - 4}` : who.join(', ')}: ${W.money(tot)}.`); }
}
function natSet(q, m, gh, ga, w) { m.gh = gh; m.ga = ga; if (q.ko) { if (gh !== ga) m.w = gh > ga ? m.h : m.a; else { m.pen = true; m.w = w || (rnd() < 0.5 ? m.h : m.a); } } else rec(q.groups.find(g => g.tab[m.h]).tab, m.h, m.a, gh, ga); }
function natCall(C, e) { // la tua nazionale gioca: ci sei?
  C.call = null; const k = myNat(C); if (!k || !byKey[k]) return; if (e.t !== 'P' || e.k === 0) C.prOp = null; else if (!C.prOp) { const l = C.trial && C.trial.log[C.trial.log.length - 1] || C.last; if (l && (l.h === k || l.a === k)) C.prOp = l.h === k ? l.a : l.h; } /* v176: la seconda amichevole prima del torneo e' contro un'altra nazionale */ const N = ntMine(C), q = natTies(C, e, N), m = q && q.list.find(x => x.h === k || x.a === k), inF = N && N.fin && N.fin.q.includes(k); if (e.t === 'T' && !m) return; if (e.t === 'P' && !inF) return;
  if (C.mode === 'player') { // pre-lista di 32, due amichevoli, poi il taglio a 26
    if (e.t === 'P') { if (e.k === 0) { callUp(C, 0.66); C.wc = C.call && !C.call.u ? { pre: true, start: C.call.start, v: [] } : null; C.call = null; news(C, C.wc ? `Sei nella pre-lista dei 32 per ${artN(N)}: due amichevoli per convincere il c.t.` : `Non sei nella pre-lista dei 32 per ${artN(N)}.`); } if (!C.wc || !C.wc.pre) return; C.call = { u: false, start: C.wc.start || e.k === 1 }; }
    else if (e.t === 'T') { if (e.k === 0) { if (C.wc && C.wc.pre) { const P = C.pl, v = C.wc.v.length ? C.wc.v.reduce((a, b) => a + b, 0) / C.wc.v.length : 6, val = P.price + (avgOf(P) - 6) * 4 + (C.trust >= 50 ? 1 : 0) + (v - 6) * 3, ok = val >= rating(k) * 0.72; C.wc = ok ? { in: true, start: val >= rating(k) * 0.86 } : null; news(C, ok ? `Sei tra i 26 per ${artN(N)}!` : `Il c.t. ti ha tagliato: resti a casa.`); } else { callUp(C); C.wc = C.call && !C.call.u ? { in: true, start: C.call.start } : null; C.call = null; } } if (!C.wc || !C.wc.in) return; C.call = { u: false, start: C.wc.start }; }
    else callUp(C); if (!C.call) return; if (C.call.u) return; }
  else { C.call = { u: false, coach: true }; squadStage(C, e); }
  if (m) Object.assign(C.call, { m: { h: m.h, a: m.a }, comp: q.comp, name: q.name, ko: !!q.ko, final: !!q.final }); else if (!C.call.m) { C.call.m = friendly(C, k); if (e.t === 'P') C.prOp = C.call.m.h === k ? C.call.m.a : C.call.m.h; } if (e.t === 'P') Object.assign(C.call, { comp: `VERSO ${artN(N).replace(/^(il|la|l')\s?/, a => a.toUpperCase())}`, name: `AMICHEVOLE ${e.k + 1} DI 2` });
  if (C.mode === 'player' && e.t === 'N') news(C, `CONVOCATO IN NAZIONALE: ${nm(C.call.m.h)} - ${nm(C.call.m.a)}.`); else if (e.t === 'T' && e.k === 0 && C.mode !== 'player') news(C, `Guidi ${nm(k)} al${/^COPPA/.test(N.name) ? 'la' : /^E/.test(N.name) ? "l'" : ''} ${N.name}.`.replace("l' ", "l'"));
}
// ---------- v154: le convocazioni del c.t. ----------
// C.nq = { k, stage: q (16) | pre (32) | cut (da 32 a 26) | fin (26), ids: convocati, todo: da confermare, out: tagliati, fav: preferiti, st: { pid: condizione, forma, infortunio, somma voti, partite } }
export const NQ_N = { q: 16, pre: 32, cut: 26, fin: 26 }; const NQ_R = { 16: { GK: 2, DF: 5, MF: 5, FW: 4 }, 26: { GK: 3, DF: 9, MF: 8, FW: 6 }, 32: { GK: 4, DF: 11, MF: 10, FW: 7 } };
export const nqPlan = C => { const Q = nq(C), n = NQ_N[Q.stage]; if (!Q.plan || Q.plan.n !== n) { const R = natCount(C).R, t = R.GK + R.DF + R.MF + R.FW; Q.plan = { n, ...(t === n ? R : NQ_R[n]) }; } return Q.plan; }; // v167: quanti per ruolo
export const nqMin = n => ({ GK: n >= 26 ? 3 : 1, DF: n >= 26 ? 7 : 4, MF: n >= 26 ? 6 : 3, FW: n >= 26 ? 3 : 1 });
function nq(C) { const k = C.natJob; if (!C.nq || C.nq.k !== k) { C.nq = { k, stage: 'q', ids: [], fav: [], st: {} }; for (const p of topPool(C)) seedSt(C, p); C.nq.ids = autoIds(C, 16); C.nq.todo = true; W.nationsNow(); } return C.nq; }
function topPool(C) { const Q = C.nq, L = W.poolOf(Q.k).sort((a, b) => b.price - a.price), n = { GK: 12, DF: 32, MF: 32, FW: 24 }, keep = new Set([...Q.ids, ...Q.fav, ...(Q.out || [])]); return L.filter(p => keep.has(p.pid) || n[p.role]-- > 0); } // i migliori cento: basta e avanza, e il salvataggio resta leggero
const mineSt = (C, p, c) => c && C.L.ps[c.key] && C.L.ps[c.key][p.name]; // gioca nel campionato che stai seguendo: valgono i numeri veri
const isXI = (c, p) => !c || c.players.slice(0, 11).some(q => q.pid === p.pid);
// gol e assist di chi gioca fuori dai campionati del gioco: contano ruolo, tiro, finalizzazione e passaggio
const golOf = p => p.role === 'FW' ? 0.16 + p.sk.fin * 0.035 + p.sk.sho * 0.012 : p.role === 'MF' ? 0.03 + p.sk.fin * 0.015 + p.sk.sho * 0.012 : p.role === 'DF' ? 0.02 + p.sk.hea * 0.006 : 0, assOf = p => p.role === 'GK' ? 0 : ({ FW: 0.07, MF: 0.06, DF: 0.02 }[p.role]) + p.sk.pas * 0.013, tir = (n, q) => { let k = 0; for (let i = 0; i < n; i++) if (rnd() < q) k++; return k; };
function seedSt(C, p) { const c = W.where(p.pid); if (mineSt(C, p, c)) return; const S = C.nq.st; if (S[p.pid]) return; const g = C.L.round, pl = Math.round(g * (isXI(c, p) ? 0.8 : 0.35)), v = clamp(6.05 + (p.price - (c ? c.rating : 22)) * 0.03 + (rnd() - 0.5) * 0.5, 5, 7.4); S[p.pid] = { c: 0.8 + rnd() * 0.2, f: Math.round((rnd() - 0.5) * 3), inj: 0, s: Math.round(v * pl * 10) / 10, n: pl }; if (!c) { S[p.pid].g = tir(pl, golOf(p)); S[p.pid].a = tir(pl, assOf(p)); } }
function tickNat(C) { // ogni giornata: voti, forma ed energia di chi puoi convocare e gioca altrove
  if (C.mode !== 'coach' || !C.natJob || !C.nq) return; const S = C.nq.st; for (const id in S) { const p = W.person(id, C.season), c = W.where(id), s = S[id]; if (mineSt(C, p, c)) { delete S[id]; continue; } if (s.inj > 0) { s.inj--; s.c = clamp(s.c + 0.3, 0, 1); continue; }
    s.c = clamp(s.c + 0.42 - AGE.week(p, s, s.lp), 0, 1); s.lp = 0; if (rnd() < 0.35) s.f = clamp(s.f + (rnd() < 0.5 ? -1 : 1), -2, 2); if (rnd() < (isXI(c, p) ? 0.85 : 0.35)) { const v = clamp(Math.round((6 + (p.price - (c ? c.rating : 22)) * 0.035 + s.f * 0.08 + (rnd() + rnd() + rnd() - 1.5) * 1.1) * 2) / 2, 4, 9.5), gg = c ? 0 : tir(2, golOf(p) * (v >= 6.5 ? 0.75 : 0.35)), aa = c ? 0 : tir(1, assOf(p)); if (!c) { s.g = (s.g || 0) + gg; s.a = (s.a || 0) + aa; } s.s = Math.round((s.s + v) * 10) / 10; s.n++; s.lp = 1; s.c = clamp(s.c - 0.25 - rnd() * 0.2, 0.3, 1); if (rnd() < 0.02 * AGE.risk(p, s)) s.inj = 1 + Math.floor(rnd() * 5) + AGE.longer(p); } }
  for (const p of topPool(C)) seedSt(C, p); }
export function natRows(C) { // il tabellone: una riga per convocabile
  const Q = nq(C), N = ntMine(C); return topPool(C).map(p => { const c = W.where(p.pid), my = mineSt(C, p, c); if (!my) seedSt(C, p); const s = my || Q.st[p.pid], id = c && c.key + '|' + p.name, d = c && divOf(C, c.key), S = !c ? null : d === C.div ? LG.statsOf(C.L) : C.other[d] && C.other[d].s, r = my && C.L.rat && C.L.rat[id], T = N && natStats(C, N), nid = Q.k + '|' + p.name;
    return { p, k: c ? c.key : null, c: Math.round(clamp(s.c, 0, 1) * 100), f: s.f || 0, inj: s.inj || 0, ach: s.ach ? 1 : 0, risk: AGE.old(p), df: Q.was && Q.was[p.pid] ? Math.sign((s.f || 0) - Q.was[p.pid][0]) : 0, dc: Q.was && Q.was[p.pid] ? Math.round(s.c * 100) - Q.was[p.pid][1] : 0, sus: my ? my.sus || 0 : 0, n: r ? r[1] : my ? 0 : s.n, v: r ? r[0] / r[1] : !my && s.n ? s.s / s.n : 0, g: S ? S.g[id] || 0 : !c ? s.g || 0 : 0, a: S ? S.a[id] || 0 : !c ? s.a || 0 : 0, ng: T ? T.g[nid] || 0 : 0, np: Q.pv && Q.pv[p.pid], cap: (Q.cap || {})[p.pid] || 0, on: Q.ids.includes(p.pid), fav: Q.fav.includes(p.pid), out: (Q.out || []).includes(p.pid) }; }); }
export const natVal = r => r.p.price * (0.62 + 0.38 * r.c / 100) + (r.v ? (r.v - 6) * 3 * Math.min(1, r.n / 6) : 0) + r.f * 0.7 + (r.np ? (r.np[0] / r.np[1] - 6) * 2.5 : 0) + (r.fav ? 1.2 : 0) - (r.ach ? 1.5 : 0) - (r.inj || r.sus ? 40 : 0);
function autoIds(C, n, only, keep = []) { const L = natRows(C).filter(r => !only || only.includes(r.p.pid) || keep.includes(r.p.pid)).sort((a, b) => (keep.includes(b.p.pid) - keep.includes(a.p.pid)) || natVal(b) - natVal(a)), w = { ...NQ_R[n] }, out = L.filter(r => { const k = keep.includes(r.p.pid); return w[r.p.role]-- > 0 || k; }); for (const r of L) if (out.length < n && !out.includes(r)) out.push(r); return out.slice(0, n).map(r => r.p.pid); }
export function natAuto(C, fill) { const Q = nq(C), fin = Q.stage === 'fin'; Q.ids = autoIds(C, NQ_N[Q.stage], Q.stage === 'cut' ? Q.pre : fin ? Q.ids.concat(Q.out || []) : null, fill || fin ? Q.ids : []); } // fill: completa senza toccare le tue scelte
export function natToggle(C, pid) { const Q = nq(C), i = Q.ids.indexOf(pid); if (!Q.todo && Q.stage !== 'q') return Q.stage === 'fin' ? 'LA LISTA DEI 26 È CHIUSA' : 'PRE-LISTA GIÀ CONSEGNATA'; Q.todo = true; if (i >= 0) { if (Q.stage === 'fin' && !(Q.out || []).includes(pid)) return 'SI CAMBIA SOLO CHI SI È FATTO MALE'; Q.ids.splice(i, 1); } else { const r = natRows(C).find(x => x.p.pid === pid); if (r && (r.inj || r.sus)) return r.inj ? 'È INFORTUNATO' : 'È SQUALIFICATO'; if (Q.stage === 'cut' && !Q.pre.includes(pid)) return 'SOLO TRA I 32 DELLA PRE-LISTA'; if (Q.stage === 'fin' && !(Q.out || []).includes(pid)) return 'SOLO TRA I 6 TAGLIATI'; if (Q.ids.length >= NQ_N[Q.stage]) return `SONO GIÀ ${NQ_N[Q.stage]}: PRIMA TOGLI QUALCUNO`; Q.ids.push(pid); } return ''; }
export function natFav(C, pid) { const F = nq(C).fav, i = F.indexOf(pid); if (i >= 0) F.splice(i, 1); else F.push(pid); }
export function natCount(C) { const Q = nq(C), R = { GK: 0, DF: 0, MF: 0, FW: 0 }; for (const id of Q.ids) R[W.person(id, C.season).role]++; const n = NQ_N[Q.stage], mn = nqMin(n), miss = Object.keys(R).filter(r => R[r] < mn[r]); return { n: Q.ids.length, of: n, R, miss, mn, ok: Q.ids.length === n && !miss.length }; }
export function natConfirm(C) { const Q = nq(C); if (!natCount(C).ok) return false;
  Q.was = {}; for (const r of natRows(C)) Q.was[r.p.pid] = [r.f, r.c]; // v155: per dire chi sale e chi scende alla prossima convocazione
  const st0 = Q.stage; Q.swap = null; if (Q.stage === 'pre') Q.pre = Q.ids.slice(); if (Q.stage === 'cut') { Q.out = Q.pre.filter(x => !Q.ids.includes(x)); Q.stage = 'fin'; const NM = new Map(W.poolOf(Q.k).map(p => [p.pid, p.name])); news(C, `Scelti i 26. Restano a casa: ${Q.out.map(x => NM.get(x) || W.person(x, C.season).name).join(', ')}.`); if (rnd() < 0.2) { const id = Q.ids[Math.floor(rnd() * 26)], s = natSt(C, id); if (s) { s.inj = 6; Q.swap = id; Q.ids = Q.ids.filter(x => x !== id); news(C, `${W.person(id, C.season).name} si fa male in ritiro: chiama uno dei 6 tagliati.`); } } }
  else if (st0 === 'fin') Q.out = Q.out.filter(x => !Q.ids.includes(x)); Q.todo = !!Q.swap; C.natOrder = null; W.nationsNow(); saveC(C); return true; }
const natSt = (C, id) => { const p = W.person(id, C.season), c = W.where(id); return mineSt(C, p, c) || C.nq.st[id]; };
export const natTodo = C => !!(C.mode === 'coach' && C.cur && C.cur.nat && C.nq && C.nq.k === C.natJob && C.nq.todo);
function squadStage(C, e) { const Q = nq(C); // a che punto siamo: 16 per le qualificazioni, 32 per la pre-lista, 26 per il torneo
  if (e.t === 'N') { if (Q.stage !== 'q') { Q.stage = 'q'; Q.ids = autoIds(C, 16); Q.pre = Q.out = null; Q.todo = true; } else { Q.todo = true; const bad = Q.ids.filter(id => { const s = natSt(C, id); return !W.poolOf(Q.k).some(p => p.pid === id) || (s && s.inj > 0); }); if (bad.length) Q.ids = Q.ids.filter(id => !bad.includes(id)); } }
  else if (e.t === 'P' && e.k === 0) { Q.stage = 'pre'; Q.pv = {}; Q.out = null; Q.ids = autoIds(C, 32); Q.pre = Q.ids.slice(); Q.todo = true; }
  else if (e.t === 'T' && e.k === 0 && Q.stage !== 'fin') { if (!Q.pre) { Q.stage = 'pre'; Q.ids = autoIds(C, 32); Q.pre = Q.ids.slice(); } Q.stage = 'cut'; Q.ids = autoIds(C, 26, Q.pre); Q.todo = true; }
  W.nationsNow(); }
const Q0 = C => { C.nq.todo = false; };
export function natSkip(C) { let n = 0; while (natTodo(C) && n++ < 4) { if (!natCount(C).ok) natAuto(C, true); if (!natCount(C).ok) natAuto(C); if (!natConfirm(C)) { Q0(C); break; } } } // "ci pensa lo staff", e le partite simulate
function natAfter(C, mine, u, summer) { // dopo una partita della tua nazionale: stanchezza, infortuni, presenze e voti delle amichevoli
  const Q = C.nq; if (!Q || Q.k !== C.natJob) return; if (summer) for (const id of new Set([...Q.ids, ...(Q.pre || [])])) { const s = natSt(C, id); if (s && s.inj > 0) { s.inj--; s.c = clamp(s.c + 0.3, 0, 1); } } const T = byKey[Q.k].players, by = n => T.find(p => p.name === n), hit = (p, en, inj) => { const s = natSt(C, p.pid); if (s) { s.c = clamp(Math.min(s.c, en), 0.25, 1); if (inj) s.inj = Math.max(s.inj || 0, inj); } Q.cap = Q.cap || {}; Q.cap[p.pid] = (Q.cap[p.pid] || 0) + 1; };
  const vote = (p, v) => { if (!u) return; Q.pv = Q.pv || {}; const q = Q.pv[p.pid] || (Q.pv[p.pid] = [0, 0]); q[0] += v; q[1]++; const s = natSt(C, p.pid); if (s && v >= 7 && rnd() < 0.6) s.f = clamp(s.f + 1, -2, 2); };
  if (mine && mine.players) { for (const x of mine.players) if (x.team === Q.k) { const p = by(x.name); if (p) hit(p, x.en ?? 0.6, x.inj ? 1 + Math.floor(rnd() * 3) + AGE.longer(p) : 0); } for (const r of mine.ratings || []) if (r.team === Q.k && r.v != null) { const p = by(r.name); if (p) vote(p, r.v); } }
  else { const L = u ? shuffle(T.slice(0, 32)).sort((a, b) => ((Q.pv || {})[a.pid] ? 1 : 0) - ((Q.pv || {})[b.pid] ? 1 : 0)).slice(0, 16) : T.slice(0, 13); for (const p of L) { hit(p, 0.5 + rnd() * 0.2, rnd() < 0.015 * AGE.risk(p, natSt(C, p.pid)) ? 1 + Math.floor(rnd() * 3) + AGE.longer(p) : 0); vote(p, clamp(Math.round((6 + (rnd() + rnd() + rnd() - 1.5) * 1.3) * 2) / 2, 4, 9)); } }
  for (const p of T) { const s = natSt(C, p.pid); if (s && !s.inj) s.c = clamp(s.c + 0.38 - AGE.less(p), 0, 1); } // qualche giorno di ritiro
}
function friendly(C, k) { const o = shuffle(natKeys().filter(x => x !== k && x !== C.prOp)).sort((x, y) => Math.abs(rating(x) - rating(k)) - Math.abs(rating(y) - rating(k)) + (rnd() - 0.5) * 8)[0], h = rnd() < 0.5; return { h: h ? k : o, a: h ? o : k }; }
function natCheck(C) { if (C.trial) { C.natTrust = Math.max(5, C.natTrust); return; } if (C.natJob && C.natTrust <= 0) { news(C, `${nm(C.natJob)} ti ha sollevato dall'incarico.`); C.natJob = null; C.natOrder = null; C.nq = null; W.nationsNow(); } }
export function takeNat(C, yes) { const k = C.natOffer; C.natOffer = null; C.natNo = yes ? null : k; if (yes) { C.natJob = k; C.nq = null; C.natTrust = 60; C.natOrder = null; C.natTac = null; news(C, `Sei il nuovo c.t.: ${nm(k)}.`); } else news(C, `Hai detto no a ${nm(k)}.`); saveC(C); }
export function leaveNat(C) { news(C, `Lasci la nazionale: ${nm(C.natJob)}.`); C.natJob = null; C.natOrder = null; C.nq = null; W.nationsNow(); if (C.call && C.call.coach) { C.call = null; advance(C); } saveC(C); }
function natOffers(C) { // le federazioni guardano la reputazione
  if (C.mode !== 'coach' || C.natJob || C.natOffer) return; const R = byRat(natKeys()), hi = rating(R[0]), lo = rating(R[R.length - 1]), rp = k => 35 + (rating(k) - lo) / (hi - lo) * 50, own = k => k === C.cnat ? 10 : 0, ok = shuffle(R.filter(k => C.rep >= 30 - own(k) && rp(k) - own(k) <= C.rep + 4 && rp(k) >= C.rep - 25));
  if (ok.length && rnd() < 0.7) { const k = ok.includes(C.cnat) && C.natNo !== C.cnat ? C.cnat : ok[0]; C.natOffer = k; C.natNo = null; news(C, `La federazione ti vuole come c.t.: ${nm(k)}.`); } // v150: la nazionale del tuo paese chiede 10 punti in meno e viene per prima (se le hai appena detto no, tocca anche alle altre)
}
export function natLeague(C) { // un piccolo campionato di servizio: serve alla schermata della formazione e alla partita
  const k = C.natJob, m = C.call.m, o = m.h === k ? m.a : m.h, ps = {}; for (const x of [k, o]) { ps[x] = {}; for (const p of byKey[x].players) { const s = p.pid && x === k && C.nq ? natSt(C, p.pid) : null; ps[x][p.name] = { ...freshPs(), c: s ? Math.max(0.5, s.c) : 1, f: s ? s.f || 0 : 0, inj: s ? s.inj || 0 : 0 }; } }
  return { v: 1, nm: 158, car: 'coach', nat: true, me: k, comp: 'NZ2526F', round: C.L.round, rounds: C.L.rounds, table: {}, scorers: {}, last: [], ps, hist: [], youth: {}, special: { h: m.h, a: m.a }, squadOrder: C.natOrder, tactic: C.natTac };
}
// v133: soste per le nazionali (N) e mercato di gennaio (M), oltre alle coppe
const EXTRA = [{ a: 5, t: 'N', k: 0 }, { a: 11, t: 'N', k: 1 }, { a: 19, t: 'M', k: 0 }, { a: 25, t: 'N', k: 2 }, { a: 33, t: 'N', k: 3 }];
function weave(nr, from, X) { // giornate di campionato e altri appuntamenti nell'ordine giusto, qualunque sia il numero di giornate
  const out = [], Q = X.slice().sort((x, y) => x.f - y.f); for (let r = from; r <= nr; r++) { while (Q.length && (Math.round(Q[0].f * nr) <= r || r === nr)) { const q = Q.shift(); out.push({ t: q.t, k: q.k }); } if (r < nr) out.push({ t: 'L', k: r }); } return out;
}
function fitName(C) { while (byKey[C.me].players.some(p => p.name === C.pl.name)) C.pl.name += 'o'; }
export function startSeason(C) {
  const nat = natOf(C), div = divOf(C, C.me); C.nat = nat; C.div = div;
  const Tm = C.comp[div].map(k => byKey[k]), oldYouth = C.L && C.L.youth, oldOrder = C.L && C.L.me === C.me ? C.L.squadOrder : null, tactic = C.L && C.L.me === C.me ? C.L.tactic : null;
  const L = { v: 1, nm: 158, car: C.mode, me: C.me, comp: div, round: 0, rounds: robin(shuffle(C.comp[div])), table: {}, scorers: {}, assists: {}, rat: {}, last: [], ps: {}, hist: [], youth: oldYouth || {} };
  if (oldOrder) L.squadOrder = oldOrder; if (tactic) L.tactic = tactic;
  for (const T of Tm) { L.table[T.key] = emptyRow(); L.ps[T.key] = {}; for (const p of T.players) L.ps[T.key][p.name] = freshPs(); }
  youthFor(C, L); LG.ensureYouth(L, TEAMS); C.L = L; const preNew = preSeason(C, L);
  if (C.pl) { fitName(C); L.ps[C.me][C.pl.name] = freshPs(); }
  const back = []; for (const b of C.natBack || []) { const p = byKey[C.me].players.find(q => q.pid === b.pid), s = p && L.ps[C.me][p.name]; if (s) { s.c = Math.min(s.c, b.c); s.inj = Math.max(s.inj, b.inj); back.push(p.name + (b.inj ? ' (infortunato)' : '')); } } C.natBack = []; C.wc = null; if (C.nq && C.nq.k === C.natJob && C.mode === 'coach') { const Q = C.nq; Q.st = {}; Q.was = null; Q.pv = Q.pre = Q.out = Q.swap = null; Q.stage = 'q'; Q.ids = []; Q.ids = autoIds(C, 16); Q.todo = true; W.nationsNow(); } // v154: chi torna dal torneo d'estate
  C.cs = {}; C.other = {}; for (const d in C.comp) if (d !== div) C.other[d] = freshDiv(C.comp[d]);
  const all = COUNTRIES[nat].divs.flatMap(d => C.comp[d]); C.cups = { NC: knock(COUNTRIES[nat].cup, all) };
  const eu = byRat(TEAMS.filter(t => t.league === 'EU2526F').map(t => t.key)), n1 = 32 - C.euro.C1.length, c2 = [...C.euro.C2, ...eu.slice(n1)]; C.cups.C1 = euroCup('C1', [...C.euro.C1, ...eu.slice(0, n1)]);
  const fill = byRat(Object.values(COUNTRIES).flatMap(c => C.comp[c.divs[0]]).filter(k => !C.euro.C1.includes(k) && !c2.includes(k))); while (c2.length < 16) c2.push(fill.shift()); C.cups.C2 = euroCup('C2', c2.slice(0, 16));
  // calendario: le coppe si giocano in settimana, tra una giornata e l'altra
  const nr = L.rounds.length, nc = C.cups.NC.total, ncAt = [0, 2, 12, 21, 28, 34].slice(6 - Math.min(6, nc)), X = [];
  ncAt.forEach((a, k) => X.push({ a, t: 'NC', k })); [4, 6, 8, 10, 13, 15, 23, 26, 30, 36].forEach((a, k) => X.push({ a, t: 'EU', k })); X.push(...EXTRA); // sei partite del girone, ottavi, quarti, semifinale, finale
  C.sched = weave(nr, 0, X.map(x => ({ f: x.a / 38, t: x.t, k: x.k })));
  if (C.nt && (C.nt.win || C.nt.end <= C.year)) C.nt = null; C.pos = 0; addFinals(C); C.obj = objective(C); C.trust = C.mode === 'player' ? C.trust : 60; C.week = null; C.done = false; C.fired = false; C.offers = null; C.recap = null; C.tenure = 0; C.last = null; C.call = null; C.callPos = -1;
  if (C.pl) C.pl.sea = { ap: 0, pr: 0, g: 0, a: 0, vt: 0, nv: 0 };
  C.news = [{ y: C.year, t: `Comincia la stagione ${C.year}/${(C.year + 1) % 100}: ${DIV_NAME[div]}.` }];
  if (C.preBye) { news(C, `${C.preBye} non è stato portato in prima squadra: lascia la Primavera e se ne va.`); C.preBye = null; }
  if (preNew) news(C, `In Primavera c'è un predestinato: ${preNew.full}, ${PRE[preNew.pre].t}. «${PRE[preNew.pre].q}»`);
  if (back.length && C.mode === 'coach') news(C, `Tornano stanchi dalle nazionali: ${back.slice(0, back.length === 7 ? 5 : 6).join(', ')}${back.length > 6 ? ` e altri ${back.length === 7 ? 2 : back.length - 6}` : ''}.`);
  advance(C); saveC(C);
}
function preSeason(C, L) { // v157: ogni tanto in Primavera spunta un predestinato (uno alla volta)
  if (C.mode !== 'coach' || C.trial || C.idle) return null; const Yo = L.youth[C.me] = (L.youth[C.me] || []).slice(); let y = C.preKeep && C.preKeep.k === C.me ? C.preKeep.y : null, nw = false; C.preKeep = null; let bye = y && C.season - (y.since || C.season) >= 3 ? y : Yo.find(q => q.pre && C.season - (q.since || C.season) >= 3); if (bye) { C.preBye = bye.full; const i = Yo.indexOf(bye); if (i >= 0) { const T = makeYouth({ ...byKey[C.me], key: C.me + '-r' + C.season }), z = T.find(q => q.role === bye.role && !Yo.some(k => k.name === q.name)); if (z) Yo[i] = z; else Yo.splice(i, 1); if (z) L.ps[C.me][z.name] = L.ps[C.me][z.name] || freshPs(); } y = null; } if (!y) { if (Yo.some(q => q.pre) || rnd() > 0.4) return null; y = makePre(natOf(C), new Set([...byKey[C.me].players, ...Yo].map(p => p.name.toUpperCase())), rnd); y.since = C.season; nw = true; }
  const old = new Set(Yo.map(q => q.name)); putPre(Yo, y); for (const n of old) if (!Yo.some(q => q.name === n) && !byKey[C.me].players.some(p => p.name === n)) delete L.ps[C.me][n]; L.ps[C.me][y.name] = L.ps[C.me][y.name] || freshPs(); return nw ? y : null; }
function preWeek(C, choice) { // cresce con gli allenamenti: di piu' se la settimana e' intensa e se ha giocato
  if (C.mode !== 'coach' || C.idle) return ''; const ps = C.L.ps[C.me], out = [], xp = n => ({ riposo: 0.3, normale: 0.6, duro: 1 }[choice]) + (ps[n] && ps[n]._pl ? 0.5 : 0), IT = { spd: 'velocità', ctl: 'controllo', pas: 'passaggio', sho: 'tiro', fin: 'finalizzazione', pow: 'potenza', tac: 'contrasto', hea: 'testa', gk: 'parate' }; let re = false;
  const up = (p, u) => { if (u.length) out.push(` ${p.name} (predestinato) migliora: ${u.map(k => IT[k]).join(', ')}.`); };
  for (const y of (C.L.youth || {})[C.me] || []) if (y.pre) up(y, growPre(y, xp(y.name))); for (const c of W.custMine(C)) if (c.b.pre) { const u = growPre(c.b, xp(c.b.name)); if (u.length) re = true; up(c.b, u); } if (re) W.redo(C.me); return out.join(''); }
function youthFor(C, L) { if (C.season >= 4) for (const k in L.table) if (!L.youth[k]) L.youth[k] = makeYouth({ ...byKey[k], key: k + '-' + Math.floor((C.season - 1) / 3) }); } // ragazzi nuovi
const freshPs = () => ({ c: 1, f: Math.round((rnd() - 0.5) * 2), inj: 0, sus: 0, yel: 0, g: 0, ap: 0 });

// obiettivo della societa': dipende dalla forza della rosa nella serie
export function objective(C) {
  const n = C.comp[C.div].length, pos = byRat(C.comp[C.div]).indexOf(C.me) + 1, N = COUNTRIES[countryOf(C.div)], B = C.div === N.divs[1], up = N.up, e = N.c1 + N.c2, save = n - 3; // v133: vale per ogni nazione
  if (B) return pos <= up + 2 ? { pos: up, t: `Promozione (primi ${up} posti)` } : pos <= n * 0.6 ? { pos: Math.round(n / 2), t: `Metà classifica alta (entro il ${Math.round(n / 2)}° posto)` } : { pos: save, t: `Restare lontani dal fondo (entro il ${save}° posto)` };
  return pos <= 2 ? { pos: 2, t: 'Lottare per il titolo (primi 2 posti)' } : pos <= N.c1 + 1 ? { pos: N.c1, t: `Qualificarsi alla Coppa delle Stelle (primi ${N.c1} posti)` } : pos <= e + 1 ? { pos: e, t: `Zona Europa (entro il ${e}° posto)` } : pos <= n * 0.65 ? { pos: Math.round(n * 0.6), t: `Stagione tranquilla (entro il ${Math.round(n * 0.6)}° posto)` } : { pos: n - up, t: `Salvezza (entro il ${n - up}° posto)` };
}
// ---------- calendario ----------
export function tiesOf(C, e) { // partite di un appuntamento di coppa: { cup, name, list, ko }
  const out = []; if (e.t === 'NC') { const cup = C.cups.NC, R = cup.ko[e.k]; if (R) out.push({ cup, name: R.name, list: R.ties, ko: true, final: R.ties.length === 1 }); }
  if (e.t === 'EU') for (const id of ['C1', 'C2']) { const cup = C.cups[id]; if (e.k < 6) out.push({ cup, name: `GIRONE · PARTITA ${e.k + 1} DI 6`, list: cup.groups.flatMap(g => g.rounds[e.k]), ko: false }); else { const R = cup.ko[e.k - 6]; if (R) out.push({ cup, name: R.name, list: R.ties, ko: true, final: R.ties.length === 1 }); } }
  return out;
}
export function current(C) { // la tua prossima partita
  const e = C.sched[C.pos]; if (!e) return null;
  if (e.t === 'L') { const m = C.L.rounds[e.k].find(x => x.h === C.me || x.a === C.me); return { e, comp: DIV_NAME[C.div], name: `GIORNATA ${e.k + 1} DI ${C.L.rounds.length}`, m, ko: false }; }
  if (e.t === 'N' || e.t === 'T' || e.t === 'P') return C.call && C.callPos === C.pos ? { e, comp: C.call.comp || (C.call.u ? 'NAZIONALE UNDER 21' : 'NAZIONALE'), name: C.call.name || 'AMICHEVOLE INTERNAZIONALE', m: C.call.m, ko: !!C.call.ko, final: !!C.call.final, nat: true, u: C.call.u, me: myNat(C) } : null; // v133, v135
  for (const q of tiesOf(C, e)) { const m = q.list.find(x => x.h === C.me || x.a === C.me); if (m) return { e, comp: q.cup.name, name: q.name, m, ko: q.ko, final: q.final, cup: q.cup }; }
  return null;
}
function playOther(C, e) { // tutte le partite dell'appuntamento tranne la tua
  if (e.t === 'L') { for (const d in C.other) { const O = C.other[d], R = roundsOf(O), to = Math.round((e.k + 1) * R.length / C.L.rounds.length); if (O.done == null) O.done = Object.values(O.tab)[0].p; for (; O.done < to; O.done++) for (const m of R[O.done]) { const [x, y] = simLight(m.h, m.a); rec(O.tab, m.h, m.a, x, y); ST.simGame(otherStats(C, d), byKey[m.h], byKey[m.a], x, y); } } tickNat(C); return; } // v133: tutti i campionati finiscono insieme anche con un numero diverso di giornate
  for (const q of tiesOf(C, e)) for (const m of q.list) if (m.gh == null) { const r = simLight(m.h, m.a, q.final); setTie(C, q, m, ...r); ST.simGame(cupStats(C, q.cup.id), byKey[m.h], byKey[m.a], ...r); }
}
function setTie(C, q, m, gh, ga, win) {
  m.gh = gh; m.ga = ga;
  if (q.ko) { if (win) { m.w = win; if (gh === ga) m.pen = true; } else if (gh !== ga) m.w = gh > ga ? m.h : m.a; else { m.pen = true; m.w = rnd() < rating(m.h) / (rating(m.h) + rating(m.a)) ? m.h : m.a; } }
  else rec(q.cup.groups.find(g => g.tab[m.h]).tab, m.h, m.a, gh, ga);
}
function closeCups(C, e) { // finito il turno si sorteggia il prossimo
  for (const q of tiesOf(C, e)) {
    const cup = q.cup;
    if (!q.ko) { if (e.k === 5) { const T = cup.groups.map(g => sortTab(g.tab)), W = shuffle(T.map((t, i) => [t[0].k, i])), S = shuffle(T.map((t, i) => [t[1].k, i])), ties = []; for (const [k, i] of W) { let j = S.findIndex(x => x[1] !== i); if (j < 0) j = 0; ties.push({ h: k, a: S[j][0] }); S.splice(j, 1); } cup.ko.push({ name: koName(ties.length * 2), ties }); if (inEuro(C, cup) && !ties.some(t => t.h === C.me || t.a === C.me)) news(C, `Fuori dalla ${cup.name} nel girone.`); } continue; }
    const mine = q.list.find(m => m.h === C.me || m.a === C.me); if (mine && mine.w !== C.me) news(C, `Eliminati dalla ${cup.name}: ${nm(mine.h)} ${mine.gh}-${mine.ga} ${nm(mine.a)}${mine.pen ? ' (rigori)' : ''}.`);
    if (q.final) { cup.winner = q.list[0].w; news(C, `${nm(cup.winner)} vince la ${cup.name}.`); awards(C, cupStats(C, cup.id), cup.id, cup.name); if (cup.winner === C.me && !C.idle) { C.palmares.push({ y: C.year, t: cup.name }); if (C.mode === 'coach') { C.trust = clamp(C.trust + 25, 0, 100); C.rep = clamp(C.rep + 8, 0, 100); } } continue; }
    const pass = q.list.map(m => m.w).concat(cup.bye && !cup.byeIn ? cup.bye : []); cup.byeIn = true; cup.ko.push({ name: koName(pass.length), ties: pair(shuffle(pass)) });
  }
}
const inEuro = (C, cup) => cup.groups && cup.groups.some(g => g.tab[C.me]);
const nm = k => byKey[k].name; export const news = (C, t) => { if (C.trial && /COPPA (NAZIONALE|DELLE STELLE|CONTINENTALE)|SERIE |ercato|tagione|EREDIVISIE|media voto|capocannoniere|assist/.test(t) && !/MONDIALE|EUROPEO|AMERICHE|AFRICA|ASIA/.test(t)) return; C.news.unshift({ y: C.year, t }); C.news = C.news.slice(0, 40); };
// va avanti fino alla tua prossima partita (gli appuntamenti senza di te si giocano da soli)
export function advance(C) {
  while (C.pos < C.sched.length) { const e = C.sched[C.pos];
    if ((e.t === 'N' || e.t === 'T' || e.t === 'P') && C.callPos !== C.pos) { C.callPos = C.pos; if (e.k === 0 && e.t !== 'N') startFinals(C); if (e.t === 'N' && C.mode === 'coach') breakFor(C); if (C.trial && e.t === 'P' && e.k === 0 && !ntMine(C).fin.q.includes(C.natJob)) { C.trial.out = true; C.cur = null; saveC(C); return; } natCall(C, e); }
    if (e.t === 'M') { window_(C); C.pos++; continue; }
    if (current(C)) break; if (e.t === 'N' || e.t === 'T' || e.t === 'P') { closeNat(C, e); C.pos++; continue; }
    if (e.t === 'EU' && !C.cups.C1.ko.length && e.k >= 6) { C.pos++; continue; } playOther(C, e); closeCups(C, e); C.pos++; }
  C.cur = current(C); C.L.special = null; if (C.offers && !C.done && !C.idle && C.pos > C.offerEnd) { C.offers = null; news(C, 'Il mercato di gennaio è chiuso.'); }
  if (!C.cur) { endSeason(C); return; }
  if (C.cur.e.t !== 'L' && !C.cur.nat) { const o = C.cur.m.h === C.me ? C.cur.m.a : C.cur.m.h; if (!C.L.ps[o]) { C.L.ps[o] = {}; C.L.tmp = o; for (const p of byKey[o].players) C.L.ps[o][p.name] = freshPs(); } C.L.special = { h: C.cur.m.h, a: C.cur.m.a }; }
  delete C.cur.cup; // (si ritrova da C.cups: niente copie nel salvataggio)
}
// ---------- la settimana: allenamento o recupero ----------
export const WEEK = { coach: { riposo: 'Recupero', normale: 'Equilibrato', duro: 'Intenso' }, player: { riposo: 'Riposa', normale: 'Migliora una qualità', duro: 'Fatti notare' } };
// v152: che cosa succede con ogni scelta (stessi numeri di doWeek), per mostrarlo prima
const WK_E = { riposo: 0.16, normale: 0, duro: -0.12 }, WK_F = { riposo: [-1, 0.08], normale: [1, 0.12], duro: [1, 0.3] };
export function weekPreview(C) {
  const ps = C.L.ps[C.me], short = C.short, base = short ? 0.22 : 0.42, who = whoIs(C, C.me), lost = new Map(Object.entries(ps).map(([n, s]) => [s, who(n) ? AGE.less(who(n)) : 0])), all = Object.values(ps).filter(s => s.inj <= 0), pl = all.filter(s => s._pl), T = pl.length >= 7 ? pl : all, av = f => Math.round(T.reduce((q, s) => q + f(s), 0) / Math.max(1, T.length) * 100), o = { now: av(s => s.c), short, n: T.length, opt: {} };
  for (const k in WK_E) { const c = s => clamp(Math.max(0.35, s.c) + base + WK_E[k] - lost.get(s) + (s._pl ? 0 : 0.2), 0.25, 1); o.opt[k] = { to: av(c), low: T.filter(s => c(s) < 0.6).length, dir: WK_F[k][0], form: Math.round(all.filter(s => WK_F[k][0] > 0 ? s.f < 2 : s.f > -2).length * WK_F[k][1]), inj: k === 'duro' ? Math.round((1 - Object.entries(ps).reduce((q, [n, s]) => s.inj > 0 ? q : q * (1 - 0.004 * (who(n) ? AGE.risk(who(n), s) : 1)), 1)) * 100) : 0 }; }
  const O = o.opt; o.tip = short || O.normale.to < 78 || O.normale.low >= 3 ? 'riposo' : O.duro.to >= 85 && !O.duro.low ? 'duro' : 'normale';
  o.why = o.tip === 'riposo' ? (short ? 'Si gioca di nuovo tra pochi giorni: meglio recuperare.' : `${O.normale.low >= 1 ? O.normale.low + (O.normale.low > 1 ? ' titolari resterebbero stanchi' : ' titolare resterebbe stanco') : 'I titolari sono stanchi'}: meglio recuperare.`) : o.tip === 'duro' ? 'La squadra è fresca: si può spingere.' : 'Nessuna emergenza: una settimana normale va bene.';
  return o;
}
const whoIs = (C, k) => { const M = new Map((byKey[k] ? byKey[k].players : []).map(p => [p.name, p])); if (C.pl && k === C.me) M.set(C.pl.name, { age: C.pl.age, role: C.pl.role, lon: Math.max(0, (peakEnd(C.pl) - (C.pl.role === 'GK' ? 2 : 0) - 30) / 2.5) }); return n => M.get(n); };
// v155: la settimana resta impostata sull'ultima scelta; se c'e' qualcosa di diverso dal solito lo staff avvisa
export const weekPlan = C => C.wkOnce || C.wkd || 'normale';
export function weekNow(C) { if (!C.week && C.last && !C.done) doWeek(C, weekPlan(C)); }
export function weekWarn(C) { // { why, to } se l'impostazione di sempre stavolta non va bene
  if (C.week || !C.last || C.wkOk === C.pos || C.wkOnce) return null; const d = weekPlan(C), ps = C.L.ps[C.me];
  if (C.pl) { const s = ps[C.pl.name]; if (d === 'riposo' || !s) return null; const to = clamp(Math.max(0.35, s.c) + (C.short ? 0.22 : 0.42) + 0.04, 0, 1) - AGE.less(whoIs(C, C.me)(C.pl.name)); return to < 0.65 ? { why: `Resteresti stanco: energia al ${Math.round(to * 100)}%.`, to: 'riposo' } : null; }
  const V = weekPreview(C), low = V.opt[d].low, inj = byKey[C.me].players.filter(p => ps[p.name] && ps[p.name].inj > 0), W0 = [];
  if (d !== 'riposo' && C.short) W0.push('Si gioca di nuovo tra pochi giorni.'); if (d !== 'riposo' && low >= 3) W0.push(`${low} giocatori resterebbero sotto il 60%.`); if (inj.length >= 3 && (d === 'duro' || W0.length)) W0.push(`${inj.length} infortunati: ${inj.slice(0, 4).map(p => p.name).join(', ')}${inj.length > 4 ? '...' : ''}.`);
  return W0.length ? { why: W0.join(' '), to: d === 'duro' && !C.short && low < 3 ? 'normale' : 'riposo' } : null; }
export function doWeek(C, choice) { // recupero dalla partita prima (in settimana di coppa c'e' meno tempo)
  const short = C.short, base = short ? 0.22 : 0.42, L = C.L, was = {}; let hurt = null, up = 0; if (C.mode === 'coach') for (const n in L.ps[C.me]) was[n] = L.ps[C.me][n].f;
  const ach = [], club = !(C.last && C.last.nat); // v155: l'eta' conta
  for (const k in L.ps) { const who = whoIs(C, k); for (const n in L.ps[k]) { const s = L.ps[k][n], p = who(n), lost = p ? AGE.week(p, s, club && s._pl) : 0, mine = k === C.me && C.mode === 'coach', add = mine ? { riposo: 0.16, normale: 0, duro: -0.12 }[choice] : 0.04; s.c = clamp(Math.max(0.35, s.c) + base + add - lost + (s._pl ? 0 : 0.2), 0.25, 1); if (s.ach && k === C.me && (C.mode === 'coach' || n === C.pl.name)) ach.push(n);
    if (mine) { if (choice === 'duro') { if (rnd() < 0.3) { s.f = clamp(s.f + 1, -2, 2); up++; } if (!hurt && s.inj <= 0 && rnd() < 0.004 * (p ? AGE.risk(p, s) : 1)) { s.inj = 1 + Math.floor(rnd() * 2) + (p ? AGE.longer(p) : 0); hurt = n; } } else if (choice === 'normale') { if (rnd() < 0.12) { s.f = clamp(s.f + 1, -2, 2); up++; } } else if (rnd() < 0.08) s.f = clamp(s.f - 1, -2, 2); } } }
  let msg = '';
  if (C.mode === 'coach') msg = hurt ? `${hurt} si è fatto male in allenamento.` : choice === 'riposo' ? 'Squadra più riposata.' : up ? '' : 'Settimana tranquilla.';
  if (C.mode === 'coach') { const P = L.ps[C.me], lst = a => a.slice(0, 5).join(', ') + (a.length > 5 ? ` e altri ${a.length - 5}` : ''), U = Object.keys(was).filter(n => P[n].f > was[n]), D = Object.keys(was).filter(n => P[n].f < was[n]); msg = [msg, U.length ? `In crescita: ${lst(U)}.` : '', D.length ? `In calo: ${lst(D)}.` : ''].filter(Boolean).join(' '); } // v152: con i nomi
  else { const P = C.pl, s = L.ps[C.me][P.name]; if (choice === 'riposo') { P.wear = Math.max(0, P.wear - 0.45); s.c = clamp(s.c + 0.2, 0, 1); msg = 'Sei più riposato.'; } else if (choice === 'normale') { addXp(P, 1.1); msg = 'Hai lavorato sulle tue qualità.'; } else { P.wear += 0.5; s.c = clamp(s.c - 0.1, 0.25, 1); const d = 0.8 + rnd() * 1.6; C.trust = clamp(C.trust + d, 0, 100); msg = d > 1.8 ? 'L\'allenatore ti ha fatto i complimenti.' : 'L\'allenatore ti ha visto lavorare.'; } }
  msg += preWeek(C, choice); if (C.mode === 'player') msg += learnWeek(C, choice); if (ach.length) msg += C.pl ? ' Ti senti acciaccato: troppe partite di fila.' : ` Acciaccati: ${ach.join(', ')}.`; C.wkOnce = null; C.week = choice; C.weekMsg = msg; saveC(C); return msg;
}
// ---------- fine partita ----------
// mine = { gf, ga, goals, players, ratings, win } dal gioco; null = partita simulata
export function finish(C, mine, v) {
  const cur = current(C), e = C.sched[C.pos], m = cur.m; if (cur.nat) return finishNat(C, cur, mine, v);
  const home = m.h === C.me, opp = home ? m.a : m.h; let gf, ga, won;
  if (e.t === 'L') { LG.finishRound(C.L, TEAMS, mine); const r = C.L.last.find(x => x.h === C.me || x.a === C.me); gf = home ? r.gh : r.ga; ga = home ? r.ga : r.gh; if (C.pl && !mine) C.simC = { kind: 'L', k: C.me, sc: r.sc || [] }; playOther(C, e); }
  else {
    for (const n in C.L.ps[C.me]) { const s = C.L.ps[C.me][n]; if (s.inj > 0) s.inj--; if (s.sus > 0) s.sus--; s._pl = false; }
    const S = cupStats(C, tiesOf(C, e).find(x => x.list.includes(m)).cup.id); if (mine) { LG.applyMine(C.L, mine, true); ST.addMine(S, mine.ratings || []); gf = mine.gf; ga = mine.ga; }
    else { const r = LG.simulate(C.L, TEAMS, m, S); if (C.pl) C.simC = { kind: tiesOf(C, e).find(x => x.list.includes(m)).cup.id, k: C.me, sc: r.sc }; gf = home ? r.gh : r.ga; ga = home ? r.ga : r.gh; }
    const q = tiesOf(C, e).find(x => x.list.includes(m)); setTie(C, q, m, home ? gf : ga, home ? ga : gf, mine && q.ko ? (mine.win ? C.me : opp) : null); playOther(C, e); closeCups(C, e);
  }
  if (C.L.tmp && C.L.tmp !== C.me) { if (!C.L.table[C.L.tmp]) delete C.L.ps[C.L.tmp]; C.L.tmp = null; }
  won = m.w ? m.w === C.me : gf > ga; const draw = !m.w && gf === ga;
  C.last = { comp: cur.comp, name: cur.name, h: m.h, a: m.a, gh: home ? gf : ga, ga: home ? ga : gf, pen: !!m.pen, won, draw, sim: !mine };
  C.tenure++; C.week = null; C.weekMsg = '';
  const next = C.sched.slice(C.pos + 1); C.short = !!(next[0] && next[0].t !== 'L') || e.t !== 'L';
  if (C.mode === 'coach' && !C.idle) { const q = e.t === 'L' ? null : Object.values(C.cups).find(x => x.name === cur.comp); closeMoney(C, won, draw, opp, home, e, q); judge(C, won, draw, opp, home, e.t !== 'L'); }
  C.pos++; advance(C); if (C.done || !C.cur) C.short = false; else if (C.cur.e.t === 'L' && e.t === 'L') C.short = false; // nel frattempo nessuna coppa per te: settimana piena
  saveC(C); return C.last;
}
// ---------- v133: nazionale e mercato ----------
export const NATS = () => TEAMS.filter(t => t.league === 'NZ2526F').map(t => [t.key, t.name]).sort((a, b) => a[1].localeCompare(b[1]));
const avgOf = P => P.sea.nv ? P.sea.vt / P.sea.nv : 6;
function callUp(C, lim = 0.72) { // il c.t. guarda quanto vali, i voti e se giochi in prima squadra
  const P = C.pl, k = P.nat, s = C.L.ps[C.me][P.name], val = P.price + (avgOf(P) - 6) * 4 + (C.trust >= 50 ? 1 : 0); if (!k || !byKey[k] || (s && (s.inj > 0 || s.sus > 0))) return;
  const A = C.trust >= 25 && val >= rating(k) * lim, u = !A && P.age <= 21 && val >= rating(k) * 0.52 && (P.sea.pr + P.sea.ap >= 3); if (!A && !u) return;
  C.call = { u, start: u ? val >= rating(k) * 0.62 : val >= rating(k) * 0.86 }; if (u) { C.call.m = friendly(C, k); news(C, `Convocato nella nazionale Under 21: ${nm(C.call.m.h)} - ${nm(C.call.m.a)}.`); }
}
function breakFor(C) { if (C.idle) return; // allenatore: i piu' forti partono con le nazionali e tornano stanchi, qualche volta infortunati
  const L = C.L, T = byKey[C.me], go = T.players.filter(p => (p.pid ? W.inNation(p) : p.price >= 25) && LG.available(L, C.me, p.name)).sort((a, b) => b.price - a.price).slice(0, 7), hurt = []; if (!go.length) return;
  for (const p of go) { const s = L.ps[C.me][p.name]; if (!s) continue; s.c = clamp(s.c - 0.12 - rnd() * 0.16, 0.35, 1); if (rnd() < 0.04 * AGE.risk(p, s)) { s.inj = 1 + Math.floor(rnd() * 3) + AGE.longer(p); hurt.push(p.name); } else if (rnd() < 0.15) s.f = clamp(s.f + 1, -2, 2); }
  news(C, `In nazionale: ${go.map(p => p.name).join(', ')}. Tornano più stanchi${hurt.length ? `; infortunato ${hurt.join(', ')}` : ''}.`);
}
const winFor = ([h, a], home) => { let x = Math.max(h, a), y = Math.min(h, a); if (x === y) x++; return home ? [x, y] : [y, x]; }; // v160: nella prova le partite gia' giocate sono vinte
function finishNat(C, cur, mine, v) {
  natSkip(C); if (C.sched[C.pos].t === 'P' && C.wc && C.wc.pre) C.wc.v.push(v == null ? 6 : v); // v154: il voto in amichevole conta per il taglio
  const e = C.sched[C.pos], m = cur.m, home = m.h === cur.me, r = C.trial && C.trial.win ? winFor(simLight(m.h, m.a, true), home) : simLight(m.h, m.a, true), gf = mine ? mine.gf : home ? r[0] : r[1], ga = mine ? mine.ga : home ? r[1] : r[0], gh = home ? gf : ga, gA = home ? ga : gf, q = cur.u ? null : natTies(C, e), t = q && q.list.find(x => x.h === cur.me || x.a === cur.me); let won = gf > ga, pen = false;
  if (t) { natSet(q, t, gh, gA, mine && gf === ga ? (mine.win ? cur.me : home ? m.a : m.h) : null); if (q.ko) { won = t.w === cur.me; pen = !!t.pen; } } const draw = !won && gf === ga && !pen;
  C.last = { comp: cur.comp, name: cur.name, h: m.h, a: m.a, gh, ga: gA, pen, won, draw, sim: !mine, nat: true }; if (C.trial) C.trial.log.push({ comp: cur.comp, name: cur.name, h: m.h, a: m.a, gh, ga: gA, pen, w: won ? 1 : draw ? 0 : -1 }); C.week = null; C.weekMsg = ''; C.short = e.t === 'T'; C.call = null;
  if (C.mode === 'coach' && C.natJob) { const o = home ? m.a : m.h, d = (rating(o) - rating(cur.me)) / 5, w = t ? 1 : 0.5; C.natTrust = clamp(C.natTrust + (won ? clamp(6 + d * 2, 3, 12) : draw ? clamp(d * 2, -5, 4) : clamp(-9 + d * 2, -14, -3)) * w, 0, 100); C.rep = clamp(C.rep + (won ? 0.8 : draw ? 0.1 : -0.7), 0, 100); natCheck(C); }
  if (C.mode === 'coach' && C.natJob) natAfter(C, mine, e.t === 'P', e.t !== 'N'); if (!cur.u && t) { const S = natStats(C); if (mine && mine.ratings) ST.addMine(S, mine.ratings); else { const sc = ST.simGame(S, byKey[m.h], byKey[m.a], gh, gA); if (C.pl) C.simC = { kind: 'N', k: cur.me, sc }; } } // v153
  closeNat(C, e); C.pos++; advance(C); saveC(C); return C.last;
}
export function afterNat(C, cur, v, g, a, cond) { // presenze, esperienza e un po' di fiducia in piu' anche nel club
  const P = C.pl, N = P.naz; if (v == null) v = 6; if (C.simC) [g, a] = creditPl(C, v, g, a); if (cur.u) { N.u++; N.ug += g; } else { N.ap++; N.g += g; if (N.ap === 1) news(C, `Esordio in nazionale con ${nm(P.nat)}!`); }
  addXp(P, 1.4 + Math.max(0, v - 6) * 0.8 + g * 0.4); const d = clamp((v - 5.5) * 2.5, -1, 6), s = C.L.ps[C.me][P.name]; C.trust = clamp(C.trust + d, 0, 100); if (s) { s.c = Math.min(s.c, Math.max(0.35, cond)); s._pl = true; }
  C.plLast = { kind: 'NAZIONALE', v, g, a, d: Math.round(d * 10) / 10 }; saveC(C);
}
function window_(C) { // gennaio
  const mv = W.cpuMarket(C, 25); for (const x of mv) moveStats(C, x.p.name, x.a, x.b); if (mv.length) news(C, `Mercato: ${mv.slice(0, 3).map(x => `${x.p.name} da ${nm(x.a)} a ${nm(x.b)}`).join('; ')}.`); syncPs(C); C.winEnd = C.pos + 5; if (C.idle) return; if (C.mode === 'coach') news(C, 'Si apre il mercato di gennaio.'); offerWin(C); }
function offerWin(C) { natOffers(C); // mercato di gennaio: le proposte restano valide per qualche partita
  const n = C.mode === 'player' ? (C.trust >= 50 || avgOf(C.pl) >= 6.5 ? 3 : 2) : C.trust >= 45 && C.rep >= 15 ? 2 : 0; C.offers = n ? offers(C, n) : null; if (!C.offers || !C.offers.length) { C.offers = null; return; }
  C.offerEnd = C.pos + 5; news(C, `Mercato di gennaio: ti cercano ${C.offers.map(o => nm(o.k)).join(', ')}.`);
}
const joinTrust = (C, k) => Math.round(clamp(50 + (C.pl.price - rating(k)) * 3, 15, 68)); // che ruolo ti danno: dipende da quanto vali rispetto alla squadra
export const statusAt = t => t < 25 ? 'PRIMAVERA' : t < 50 ? 'PANCHINA' : 'TITOLARE';
export function refuse(C, k) { C.offers = (C.offers || []).filter(o => o.k !== k); if (!C.offers.length && !C.done) C.offers = null; news(C, `Hai rifiutato ${nm(k)}.`); saveC(C); }
function judge(C, won, draw, opp, home, cup) { // fiducia: conta il risultato rispetto alla forza dell'avversario e alla classifica rispetto all'obiettivo
  const diff = (rating(opp) - rating(C.me)) / 6 + (home ? -0.3 : 0.4), w = cup ? 0.7 : 1; // diff > 0: avversario piu' forte
  let d = won ? clamp(3 + diff * 2, 1, 7) : draw ? clamp(diff * 2, -4, 3) : clamp(-4 + diff * 2, -8, -1); C.trust = clamp(C.trust + d * w, 0, 100); C.rep = clamp(C.rep + (won ? 1 : draw ? 0.1 : -0.8) + (won && diff > 0.8 ? 0.8 : 0) + (!won && !draw && diff < -0.8 ? -0.6 : 0), 0, 100);
  if (!cup && C.L.round >= 5) { const pos = place(C), g = pos - C.obj.pos; C.trust = clamp(C.trust + (g <= -4 ? 1.2 : g <= 0 ? 0.5 : g <= 3 ? -0.6 : g <= 7 ? -1.4 : -2.2), 0, 100); }
  if (C.trust <= 0 && C.tenure >= 8) { C.fired = true; C.idle = true; C.wait = 0; C.lastClub = C.me; C.rep = clamp(C.rep - 10, 0, 100); news(C, `${nm(C.me)} ti ha esonerato.`); C.offers = null; }
  else if (C.trust < 18 && !C.warn) { C.warn = true; news(C, 'La società è molto preoccupata: servono punti, la panchina è a rischio.'); } else if (C.trust > 35) C.warn = false;
}
// ---------- v134: esonero, attesa e bilancio ----------
function closeMoney(C, won, draw, opp, home, e, cup) { const F = C.fin; if (!F) return; W.matchMoney(C, { won, draw, opp, home, cup: e.t !== 'L', league: e.t === 'L', rounds: C.L.rounds.length });
  if (won && cup) W.add(C, 'cup', F.w0 * (cup.id === 'C1' ? 0.045 : cup.id === 'C2' ? 0.025 : 0.02));
  if (F.cash < 0) { C.trust = clamp(C.trust - 1.5, 0, 100); if (!F.red) { F.red = true; news(C, 'Conti in rosso: la società non è contenta, vendi qualcuno.'); } } else F.red = false;
  const nw = W.bidsFor(C, winOpen(C)); if (nw.length) news(C, `Offerte per ${nw.map(b => b.name).join(', ')}.`);
}
export const winOpen = C => !C.idle && !C.done && (C.L.round < 3 || C.pos <= (C.winEnd ?? -1)); // mercato: prime tre giornate e gennaio
// ---------- v155: prova da commissario tecnico (LAB): solo la nazionale, i campionati vanno avanti da soli ----------
// kind: wc (Mondiale) | cont (coppa del continente); from: all | pre (dalla pre-lista) | fin (dal torneo)
export function newTrial(k, kind, from) {
  const year = kind === 'wc' ? 2029 : 2027; // v159: "dall'inizio" = ultime due soste prima della fase finale
  let C; mute = true;
  try { C = newCareer('coach', C0(), { year, trial: { k, kind, from, log: [], force: from !== 'all' } }); C.news = []; news(C, `Sei il c.t.: ${nm(k)}.`); trialGo(C);
    if (from === 'all') { let n = 0; C.trial.win = true; while (!C.done && C.cur && C.sched.filter((e, i) => e.t === 'N' && i >= C.pos).length > 2 && n++ < 9) { finish(C, null); trialGo(C); } delete C.trial.win; C.trial.log = []; } else { let n = 0; while (!C.done && C.cur && !(C.cur.e.t === 'P' && C.cur.e.k === 0) && n++ < 40) { finish(C, null); trialGo(C); } if (from === 'fin') { n = 0; while (!C.done && C.cur && C.cur.e.t === 'P' && n++ < 4) { finish(C, null); trialGo(C); } natSkip(C); } C.trial.log = []; }
  } finally { mute = false; } saveC(C); return C; }
const C0 = () => COUNTRIES.IT.divs[0] && TEAMS.find(t => t.league === COUNTRIES.IT.divs[0]).key;
export function trialGo(C) { // avanti fino alla prossima partita della nazionale
  if (C.trial.out === true) return; const m0 = mute; mute = true; let n = 0; try { while ((C.cur || C.done) && !(C.cur && C.cur.nat && !C.done) && n++ < 200) { if (C.done) { const N = ntMine(C); if (!N || N.win || N.end <= C.year) break; const nw = C.news; nextSeason(C); C.news = nw; if (C.trial.out === true) break; continue; } if (C.last && !C.week) doWeek(C, 'normale'); finish(C, null); } if (!C.done && C.cur && C.last && !C.week) doWeek(C, 'normale'); } finally { mute = m0; } C.trial.end = !!C.done; saveC(C); }
export function trialOut(C, go) { // non qualificata: si entra lo stesso (go) o si guarda come finisce
  C.trial.out = 2; if (go) { C.trial.force = true; enterFin(ntMine(C), C.natJob); natCall(C, C.sched[C.pos]); C.cur = current(C); } else { const e = C.sched[C.pos]; closeNat(C, e); C.pos++; advance(C); } saveC(C); trialGo(C); }
export function waitOne(C) { // senza squadra: si va avanti di una partita e ogni tanto arriva una telefonata
  C.wait = (C.wait || 0) + 1; C.rep = clamp(C.rep - 0.25, 0, 100); const need = C.wait >= 3 && (C.offers || []).length < 3 && (rnd() < 0.1 + C.rep / 220 + C.wait * 0.02 || (C.wait >= 10 && !(C.offers || []).length));
  finish(C, null); if (!C.done && need) { const o = offers(C, 6).filter(x => !(C.offers || []).some(y => y.k === x.k) && x.k !== C.lastClub), low = C.wait >= 10 ? o.concat(shuffle(Object.values(COUNTRIES).flatMap(c => C.comp[c.divs[1]])).filter(k => k !== C.lastClub).map(k => ({ k, div: divOf(C, k) }))) : o; if (low[0]) { C.offers = (C.offers || []).concat(low[0]); news(C, `Ti ha chiamato ${nm(low[0].k)}.`); } }
  saveC(C);
}
export const place = C => LG.standings(C.L).findIndex(x => x.k === C.me) + 1;
// proposte di altri club secondo la reputazione (anche dall'estero)
export function offers(C, n, now) {
  if (C.mode === 'player') { // v133: ti cerca chi ha una rosa del tuo livello, in qualunque nazione; se vai bene anche squadre piu' forti
    const P = C.pl, val = P.price + (avgOf(P) - 6) * 3 + (C.trust - 40) * 0.02, ks = shuffle(Object.values(C.comp).flat().filter(k => k !== C.me)).sort((a, b) => Math.abs(rating(a) - val) - Math.abs(rating(b) - val) + (rnd() - 0.5) * 5); return ks.slice(0, n).map(k => { const t = joinTrust(C, k); return { k, div: divOf(C, k), trust: t, role: statusAt(t) }; }); }
  const R = C.rep, all = Object.values(C.comp).flat().filter(k => k !== C.me), rk = k => repOf(k);
  const ok = shuffle(all.filter(k => rk(k) <= R + 12 && rk(k) >= R - 25)).sort((a, b) => rk(b) - rk(a) + (rnd() - 0.5) * 30), pool = ok.length ? ok : byRat(all).slice(-6);
  return pool.slice(0, n).map(k => ({ k, div: divOf(C, k) }));
}
export function takeJob(C, k) { // nuova squadra: subito (esonero o mercato di gennaio) o a fine stagione
  const mid = !C.done; C.idle = false; C.wait = 0; const of = (C.offers || []).find(o => o.k === k), was = C.me, ps0 = C.pl && C.L.ps[was][C.pl.name]; C.me = k; C.jobs.push({ k, y: C.year + (mid ? 0 : 1) }); C.fired = false; C.offers = null; C.warn = false; C.trust = C.mode === 'coach' ? 55 : of && of.trust != null ? of.trust : 30;
  if (C.mode === 'coach') W.newFin(C); if (!mid) { nextSeason(C); return; }
  // a stagione in corso: la classifica della nuova squadra resta quella che e'
  const old = C.L, oldDiv = C.div; if (C.pl) delete old.ps[was][C.pl.name]; C.nat = natOf(C); C.div = divOf(C, k);
  if (C.div !== oldDiv) { const O = C.other[C.div], R = roundsOf(O), nr0 = old.rounds.length; if (O.done == null) O.done = Object.values(O.tab)[0].p;
    // gli appuntamenti rimasti si rimettono in fila sulle giornate del nuovo campionato
    let r = old.round; const X = []; for (const e of C.sched.slice(C.pos)) if (e.t === 'L') r = e.k + 1; else X.push({ f: e.t === 'T' || e.t === 'P' ? 9 : r / nr0, t: e.t, k: e.k }); C.sched = weave(R.length, O.done, X); C.pos = 0; C.callPos = -1; C.call = null;
    const os = O.s || ST.fresh(false); C.other[oldDiv] = { tab: old.table, rounds: old.rounds, done: old.round, s: { g: old.scorers, a: old.assists || {} } }; delete C.other[C.div];
    C.L = { v: 1, nm: 158, car: C.mode, me: k, comp: C.div, round: O.done, rounds: R, table: O.tab, scorers: os.g, assists: os.a, rat: {}, last: [], ps: {}, hist: [], youth: old.youth }; for (const q of C.comp[C.div]) { C.L.ps[q] = {}; for (const p of byKey[q].players) C.L.ps[q][p.name] = freshPs(); } }
  else { C.L.me = k; C.L.squadOrder = null; C.L.tactic = null; C.L.scout = null; }
  LG.ensureYouth(C.L, TEAMS); if (C.pl) { fitName(C); C.L.ps[k][C.pl.name] = ps0 || freshPs(); }
  syncPs(C); C.obj = objective(C); C.tenure = 0; C.L.special = null; news(C, `${C.pl ? 'Nuova squadra' : 'Nuova panchina'}: ${nm(k)}.`); advance(C); saveC(C);
}
// ---------- v153: premi per chi arriva in cima alle classifiche dei giocatori ----------
const AWT = { g: 'Capocannoniere', a: 'Re degli assist', v: 'Miglior media voto' };
const COMPW = { L: { p: 2, m: 0.05, r: 2, s: 8 }, NC: { p: 1, m: 0.02, r: 1, s: 5 }, C2: { p: 1, m: 0.03, r: 2, s: 8 }, C1: { p: 2, m: 0.05, r: 3, s: 14 }, EU: { p: 2, r: 3, s: 16 }, WC: { p: 3, r: 5, s: 24 } };
const ofComp = t => /^(COPPA|SERIE)/.test(t) ? 'della ' + t : /^EUROPEO/.test(t) ? "dell'" + t : 'del ' + t;
function awards(C, S, kind, t) {
  if (!S || ST.empty(S)) return []; const w = COMPW[kind], nat = kind === 'WC' || kind === 'EU', out = [], P = C.pl, me = P ? (nat ? P.nat : C.me) + '|' + P.name : null; C.pers = C.pers || [];
  for (const f of ['g', 'a', 'v']) { const R = ST.rank(S, f); if (!R.length) continue; const top = R.filter(x => x.pos === 1), val = f === 'v' ? top[0].n.toFixed(2).replace('.', ',') : `${top[0].n} ${f === 'g' ? 'gol' : 'assist'}`;
    out.push({ t: AWT[f], who: top.slice(0, 3).map(x => x.id), val });
    const give = (who, x) => { C.pers.push({ y: C.year, t: `${AWT[f]} ${ofComp(t)}`, who, s: w.s, val }); };
    if (P) { const x = R.find(q => q.id === me); if (!x) continue;
      if (x.pos === 1) { P.pts += w.p; C.trust = clamp(C.trust + (nat ? 3 : 8), 0, 100); give(null, x); news(C, `${AWT[f]} ${ofComp(t)}: ${f === 'v' ? 'è la tua' : 'sei tu'}, con ${val}! +${w.p} ${w.p > 1 ? 'punti' : 'punto'} abilità.`); if (kind !== 'L' && f !== 'v' && (!C.title || w.s >= C.title.s)) C.title = { t: `Re ${ofComp(t)}`, s: w.s }; }
      else if (kind === 'L' && x.pos <= 3) { P.pts += 1; news(C, `${AWT[f]}: chiudi al ${x.pos}° posto. +1 punto abilità.`); }
      else if (kind === 'L' && x.pos <= 10) { addXp(P, 1.2); news(C, `${AWT[f]}: chiudi al ${x.pos}° posto, un po' di esperienza in più.`); } }
    else if (C.mode === 'coach') { const team = nat ? C.natJob : C.idle ? null : C.me; if (!team) continue;
      for (const x of R.filter(q => q.pos <= (kind === 'L' ? 3 : 1) && q.id.startsWith(team + '|'))) { const who = x.id.split('|')[1], first = x.pos === 1; if (first) { C.rep = clamp(C.rep + w.r, 0, 100); give(who, x); }
        let m = 0; if (!nat && C.fin) { m = C.fin.w0 * (first ? w.m : 0.02); W.add(C, 'prize', m); } news(C, first ? `${who} ${f === 'v' ? 'ha la' : 'è'} ${AWT[f].toLowerCase()} ${ofComp(t)}${f === 'v' ? ':' : ' con'} ${val}${m ? `: premio di ${W.money(m)}` : ''}.` : `${who} chiude al ${x.pos}° posto (${AWT[f].toLowerCase()}): premio di ${W.money(m)}.`); } }
  }
  return out;
}
// partita simulata dove ci sei tu (carriera da giocatore): i tuoi gol e assist entrano al posto di quelli di un compagno
function creditPl(C, v, g, a) { const q = C.simC; delete C.simC; if (!q || !C.pl) return [g, a]; const S = q.kind === 'L' ? LG.statsOf(C.L) : q.kind === 'N' ? natStats(C) : C.cs && C.cs[q.kind]; if (!S) return [0, 0]; const id = q.k + '|' + C.pl.name, mine = q.sc.filter(x => x[0] === q.k);
  g = Math.min(g, mine.length); for (let i = 0; i < g; i++) { ST.goal(S, q.k + '|' + mine[i][1], -1); ST.goal(S, id); } a = Math.min(a, mine.length - g); if (a) ST.assist(S, id, a); ST.rate(S, id, v); return [g, a]; }
export const natStats = (C, N = ntMine(C)) => { if (!N) return null; return N.fin ? N.sf || (N.sf = ST.fresh()) : N.sq || (N.sq = ST.fresh()); };
export const cupStats = (C, id) => (C.cs || (C.cs = {}))[id] || (C.cs[id] = ST.fresh());
export const otherStats = (C, d) => { const O = C.other[d]; return O && (O.s || (O.s = ST.fresh(false))); };
function moveStats(C, name, a, b) { ST.move(LG.statsOf(C.L), name, a, b); for (const d in C.other) ST.move(C.other[d].s, name, a, b); for (const id in C.cs || {}) ST.move(C.cs[id], name, a, b); }
// ---------- fine stagione ----------
function endSeason(C) {
  if (C.done) return; C.done = true; const tabs = { [C.div]: LG.standings(C.L) }; for (const d in C.other) tabs[d] = sortTab(C.other[d].tab);
  const pos = tabs[C.div].findIndex(x => x.k === C.me) + 1, R = { pos, champ: {}, up: [], down: [], obj: pos <= C.obj.pos }; for (const d in tabs) R.champ[d] = tabs[d][0].k;
  R.moves = {}; C.euroNext = { C1: [], C2: [] };
  for (const c in COUNTRIES) { const N = COUNTRIES[c], [d1, d2] = N.divs, t = tabs[d1].map(x => x.k), w = C.nat === c && C.cups.NC.winner; R.moves[c] = { up: tabs[d2].slice(0, N.up).map(x => x.k), down: t.slice(-N.up) };
    const c1 = t.slice(0, N.c1), c2 = t.slice(N.c1, N.c1 + N.c2); if (w && t.includes(w) && !c1.includes(w) && !c2.includes(w)) c2[c2.length - 1] = w; C.euroNext.C1.push(...c1); C.euroNext.C2.push(...c2); } // chi vince la coppa nazionale prende l'ultimo posto
  R.up = R.moves[C.nat].up; R.down = R.moves[C.nat].down;
  R.aw = awards(C, LG.statsOf(C.L), 'L', DIV_NAME[C.div]); // v153
  natOffers(C); if (pos === 1 && !C.idle) C.palmares.push({ y: C.year, t: DIV_NAME[C.div] }); const prom = R.up.includes(C.me), ret = R.down.includes(C.me);
  if (C.idle) { C.offers = offers(C, C.offers && C.offers.length ? 2 : 1 + (rnd() < 0.5)).concat(C.offers || []).filter((o, i, a) => a.findIndex(x => x.k === o.k) === i).slice(0, 4); R.stay = false; R.skip = true; }
  else if (C.mode === 'coach') { const F = C.fin, n = tabs[C.div].length; W.add(C, 'prize', F.w0 * (0.28 * (n - pos) / n + (prom ? 0.35 : 0) + (pos === 1 ? 0.12 : 0))); C.rep = clamp(C.rep + (pos === 1 ? 10 : 0) + (prom ? 8 : 0) + (ret ? -10 : 0) + (R.obj ? 6 : -6), 0, 100); C.offers = offers(C, 3); R.stay = R.obj || C.trust >= 30; }
  else { C.offers = offers(C, C.trust >= 50 || avgOf(C.pl) >= 6.5 ? 3 : 2); R.stay = true; }
  C.recap = R; if (C.mode === 'coach' && C.season - (C.from || 1) + 1 >= 20 && !C.over) C.final = true; if (C.pl && C.pl.age >= 40) R.retire = true;
  news(C, C.idle ? 'Stagione finita.' : `Stagione finita: ${pos}° posto in ${DIV_NAME[C.div]}${prom ? ', PROMOSSI!' : ret ? ', retrocessi.' : '.'}`);
}
export function nextSeason(C) {
  const R = C.recap; if (!R.skip) C.hist = (C.hist || []).concat([{ y: C.year, k: C.L.me, div: C.div, pos: R.pos, pl: C.pl && { ...C.pl.sea } }]);
  const mv = R.moves || { IT: { up: R.up, down: R.down } }; for (const c in mv) { const [d1, d2] = COUNTRIES[c].divs, { up, down } = mv[c]; C.comp[d1] = C.comp[d1].filter(k => !down.includes(k)).concat(up); C.comp[d2] = C.comp[d2].filter(k => !up.includes(k)).concat(down); }
  C.euro = C.euroNext && C.euroNext.C1.length >= 20 ? C.euroNext : firstEuro(C); const was = new Map(byKey[C.me].players.map(p => [p.pid, p])); C.season++; C.year++; C.warn = false; C.winEnd = null;
  W.clean(C); W.enter(C); const gone = byKey[C.me].players.filter(p => was.has(p.pid) && was.get(p.pid).full !== p.full), notes = []; // eta', crescita e ritiri
  if (gone.length && C.mode === 'coach' && !C.idle) notes.push(`Si ritirano ${gone.map(p => was.get(p.pid).name).join(', ')}; dai giovani arrivano ${gone.map(p => p.name).join(', ')}.`);
  const tr = W.cpuMarket(C, 60); if (tr.length) notes.push(`Mercato estivo: ${tr.slice(0, 4).map(x => `${x.p.name} da ${nm(x.a)} a ${nm(x.b)}`).join('; ')}.`);
  if (C.pl) { const t = agePlayer(C); if (t) notes.push(t); const tp = agePos(C.pl); if (tp) notes.push(tp); C.trust = clamp(C.trust * 0.55 + joinTrust(C, C.me) * 0.45, 5, 100); }
  if (C.L.youth && C.season % 3 === 1) { const y = (C.L.youth[C.me] || []).find(q => q.pre); C.preKeep = y ? { k: C.me, y } : null; C.L.youth = {}; } // ogni tre anni la Primavera cambia
  startSeason(C); if (C.mode === 'coach' && !C.idle) { W.finSeason(C); if (inEuro(C, C.cups.C1)) W.add(C, 'cup', C.fin.w0 * 0.16); else if (inEuro(C, C.cups.C2)) W.add(C, 'cup', C.fin.w0 * 0.08); }
  for (const t of notes.reverse()) news(C, t); saveC(C);
}
// ---------- carriera del giocatore ----------
// v134: longevita'. Il calo comincia tra i 30 e i 38 anni: dipende dal dono di natura (si scopre a 30 anni), da quanto curi il fisico e da quanto ti sei logorato giocando stanco.
const giftOf = () => { const r = rnd(); return r < 0.08 ? 4 : r < 0.25 ? 3 : r < 0.5 ? 2 : r < 0.8 ? 1 : 0; };
export const CARE_MAX = 5, careCost = P => 2 + P.care, peakEnd = P => clamp(30 + P.gift + P.care * 0.8 - Math.min(3, P.wear / 14), 28, 38) + (P.role === 'GK' ? 2 : 0);
export function careUp(C) { const P = C.pl, c = careCost(P); if (P.care >= CARE_MAX || P.pts < c) return false; P.pts -= c; P.care++; saveC(C); return true; }
function agePlayer(C) { // a ogni compleanno: sopra il limite si perde, prima lo scatto e per ultima la tecnica
  const P = C.pl; P.age++; const g = P.age - peakEnd(P); let t = P.age === 30 ? `Hai 30 anni: ${P.gift >= 4 ? 'hai un fisico da fenomeno, puoi durare quanto i più grandi.' : P.gift >= 3 ? 'il tuo fisico è eccezionale, durerai a lungo.' : P.gift >= 1 ? 'il fisico regge bene: se lo curi puoi durare.' : 'il fisico non è dei più resistenti: curalo.'}` : ''; if (g <= 0) return t;
  const n = 1 + Math.floor(g * 1.1) + (rnd() < g % 1 ? 1 : 0); if (P.role === 'GK') { P.price = Math.max(8, P.price - n); return `${P.age} anni: i riflessi calano un po' (−${n}).`; }
  const lost = {}, w = { spd: 5, pow: 3, tac: 2, hea: 2, fin: 1.5, sho: 1.2, ctl: 0.6, pas: 0.4 }; for (let i = 0; i < n; i++) { const L = SK.filter(k => P.sk[k] > 1), s = L.reduce((a, k) => a + w[k], 0); let r = rnd() * s; for (const k of L) { r -= w[k]; if (r <= 0) { P.sk[k]--; lost[k] = (lost[k] || 0) + 1; break; } } } P.price = plPrice(P);
  return `${P.age} anni: il fisico cala (${Object.entries(lost).map(([k, v]) => `${{ spd: 'velocità', ctl: 'controllo', pas: 'passaggio', sho: 'tiro', fin: 'finalizzazione', pow: 'potenza', tac: 'contrasto', hea: 'testa' }[k]} −${v}`).join(', ')}).`;
}
export function retire(C) { // si smette: da qui si puo' diventare allenatori, partendo dalla fama che ti sei fatto
  const P = C.pl; C.hist = (C.hist || []).concat([{ y: C.year, k: C.L.me, div: C.div, pos: C.recap.pos, pl: { ...P.sea } }]); C.exPl = P; C.cnat = P.nat; C.pl = null; C.mode = 'coach'; clearC('player');
  C.rep = Math.round(clamp(10 + P.naz.ap * 0.35 + C.palmares.length * 3 + P.tot.ap * 0.03 + P.tot.g * 0.04, 8, 72)); C.idle = true; C.from = C.season + 1; C.lastClub = null; C.trust = 55; C.wait = 0; C.recap.retire = false; C.recap.stay = false; C.recap.skip = true; C.offers = offers(C, 3); C.jobs = []; C.plPal = C.palmares; C.palmares = []; C.plPers = C.pers || []; C.pers = []; C.title = null; news(C, `${P.full} si ritira a ${P.age} anni e diventa allenatore.`); saveC(C); return C;
}
export function scoreOf(C) { const T = { C1: 60, C2: 35 }; return Math.round(C.palmares.reduce((s, p) => s + (p.t === CUP_NAME.C1 ? 60 : /MONDIALE/.test(p.t) ? 100 : /EUROPEO|AMERICHE|AFRICA|ASIA/.test(p.t) ? 70 : p.t === CUP_NAME.C2 ? 35 : /1$|SERIE A|LIGA$/.test(p.t) ? 45 : 20), 0) + (C.pers || []).reduce((s, p) => s + (p.s || 5), 0) + C.rep * 2 + (C.hist || []).length * 5); }
export const SK = ['spd', 'ctl', 'pas', 'sho', 'fin', 'pow', 'tac', 'hea'];
export function newPlayer(o) { const w = ROLE_W[o.role], sk = {}; for (const k of SK) sk[k] = o.role === 'GK' ? 0 : w[k] ? 3 : 1; const P = { ...o, pos: { GK: 'GK', DF: 'D', MF: 'M', FW: 'A' }[o.role], num: 40, sk, age: 17, xp: 0, pts: 2, gift: giftOf(), wear: 0, care: 0, tot: { ap: 0, g: 0, a: 0 }, naz: { ap: 0, g: 0, u: 0, ug: 0 } }; P.price = o.role === 'GK' ? 13 : plPrice(P); return P; }
export const plPrice = P => Math.max(8, Math.round(4 + SK.reduce((s, k) => s + P.sk[k], 0) * 0.85));
export function addXp(P, x) { P.xp += Math.max(0, x); for (let n; P.xp >= (n = 2.5 + Math.max(0, (P.price || 0) - 16) * 0.5); P.pts++) P.xp -= n; /* v133: piu' sei forte, piu' lentamente cresci */ }
export const costOf = (P, k) => P.role === 'GK' ? 1 : P.sk[k] >= 7 ? 99 : 1 + Math.floor(P.sk[k] / 3);
export const worn = (P, k) => P.role !== 'GK' && (k === 'spd' || k === 'pow') && P.age > peakEnd(P); // passato il limite scatto e potenza non si recuperano piu'
export function spend(C, k) { const P = C.pl, c = costOf(P, k); if (P.pts < c || worn(P, k)) return false; P.pts -= c; if (P.role === 'GK') P.price = Math.min(45, P.price + 1); else { P.sk[k]++; P.price = plPrice(P); } saveC(C); return true; }
// ---------- v167: ruoli del giocatore: si impara un ruolo nuovo in allenamento, e con gli anni si tende ad arretrare ----------
export const POSN = { RB: ['Terzino destro', 'DF'], D: ['Difensore centrale', 'DF'], LB: ['Terzino sinistro', 'DF'], RW: ['Ala destra', 'MF'], M: ['Centrocampista', 'MF'], LW: ['Ala sinistra', 'MF'], A: ['Attaccante', 'FW'] };
const NEAR = { RB: ['D', 'RW'], D: ['RB', 'LB', 'M'], LB: ['D', 'LW'], RW: ['RB', 'M', 'A'], M: ['D', 'RW', 'LW', 'A'], LW: ['LB', 'M', 'A'], A: ['RW', 'LW', 'M'] }, BACK = { A: 'M', RW: 'M', LW: 'M', M: 'D', RB: 'D', LB: 'D' };
export function famOf(P) { if (!P.fam) { P.fam = { [P.pos]: 100 }; for (const q of NEAR[P.pos] || []) P.fam[q] = 30; } return P.fam; }
export function learnPos(C, q) { famOf(C.pl); C.pl.learn = C.pl.learn === q ? null : q; saveC(C); }
export function usePos(C, q) { const P = C.pl; if ((famOf(P)[q] || 0) < 100) return false; P.pos = q; P.role = POSN[q][1]; if (P.learn === q) P.learn = null; news(C, `Nuovo ruolo in campo: ${POSN[q][0].toLowerCase()}.`); saveC(C); return true; }
function learnWeek(C, choice) { const P = C.pl; if (!P || P.role === 'GK' || !P.learn) return ''; const F = famOf(P), q = P.learn, was = F[q] || 0; if (was >= 100) { P.learn = null; return ''; } F[q] = Math.min(100, was + Math.round({ riposo: 2, normale: 6, duro: 9 }[choice] * ((NEAR[P.pos] || []).includes(q) ? 1.3 : 0.8))); if (F[q] >= 100) { P.learn = null; news(C, `Hai imparato un ruolo nuovo: ${POSN[q][0].toLowerCase()}. Lo scegli da Ruoli.`); } return ` ${POSN[q][0]}: ${F[q]}%.`; }
function agePos(P) { if (P.role === 'GK' || P.age < 30) return ''; const q = BACK[P.pos], F = famOf(P); if (!q || (F[q] || 0) >= 100) return ''; F[q] = Math.min(100, (F[q] || 0) + 35); return F[q] >= 100 ? `Con l'esperienza ora puoi giocare anche da ${POSN[q][0].toLowerCase()}: si corre meno e contano la testa e i piedi.` : ''; }
export const statusOf = C => statusAt(C.trust);
// la formazione la fa l'allenatore: rosa con te dentro secondo lo stato
export function lineFor(C, bench) {
  const T = byKey[C.me], P = { ...C.pl, sk: { ...C.pl.sk } }; let xi = LG.cpuEleven(C.L, T).map(p => ({ ...p, sk: { ...p.sk } })).filter(p => p.name !== P.name);
  const same = xi.slice(0, 11).map((p, i) => [p, i]).filter(([p]) => p.role === P.role).sort((a, b) => (b[0].pos === P.pos) - (a[0].pos === P.pos) || (a[0].price || 0) - (b[0].price || 0))[0]; const i = same ? same[1] : P.role === 'GK' ? 0 : 10;
  const out = xi[i]; xi[i] = P; xi.splice(11, 0, out); return xi.slice(0, 16);
}
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export function natLine(C, k) { // v133: nazionale con te dentro (k = la tua) o avversaria
  const P = C.pl, u = C.cur.u, L = (u ? primavera(k, C.season, 0.62) : byKey[k].players).slice(0, 16).map(p => ({ ...p, sk: { ...p.sk } })); if (k !== P.nat) return L;
  const l = L.filter(p => p.name !== P.name), S0 = l.map((p, i) => [p, i]).filter(([p, i]) => i < 11 && p.role === P.role).sort((a, b) => (a[0].price || 0) - (b[0].price || 0))[0], i = S0 ? S0[1] : 10, out = l[i]; l[i] = { ...P, sk: { ...P.sk } }; l.splice(11, 0, out); return l.slice(0, 16);
}
export function primavera(k, seasonN, q0 = 0.45) { // squadra dei ragazzi: stessi ruoli della prima squadra, qualita' ridotte
  const T = byKey[k]; let h = hash(k + seasonN); const r = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; }, used = new Set();
  return T.players.slice(0, 16).map((p, i) => { let l; do l = LAST[Math.floor(r() * LAST.length)]; while (used.has(l)); used.add(l); const sk = {}; for (const q of SK) sk[q] = p.role === 'GK' ? 0 : clamp(Math.round((p.sk[q] || 0) * q0 + r() * 1.2), 0, q0 > 0.5 ? 5 : 4); return { name: l, full: FIRST[Math.floor(r() * FIRST.length)] + ' ' + l, num: i + 1, role: p.role, pos: p.pos, sk, skin: p.skin, price: Math.round(9 + r() * 5 + (p.price || 15) * 0.1) }; });
}
export function afterMatch(C, kind, v, g, a, cond, dw = 0) { // kind: PRIMAVERA | PANCHINA | TITOLARE | null (non giocata)
  const P = C.pl, S0 = P.sea; let d = 0; if (C.simC) { if (kind && kind !== 'PRIMAVERA') [g, a] = creditPl(C, v, g, a); else delete C.simC; }
  if (kind) { const cs = C.L.ps[C.me][P.name]; if (cs && cond != null && cond < 0.5) P.wear += 0.35; if (v == null) v = 6; d = kind === 'PRIMAVERA' ? clamp((v - 5.7) * 4.5 + 1.2, -3, 11) : kind === 'PANCHINA' ? clamp((v - 5.8) * 5 + 1.2, -4, 11) : clamp((v - 6) * 5 + 0.6, -7, 9); d += clamp(dw * 6, -3, 4); // dw: quanto e' cambiato il tuo peso in partita
   
    if (kind === 'PRIMAVERA') S0.pr++; else { S0.ap++; S0.g += g; S0.a += a; S0.vt += v; S0.nv++; P.tot.ap++; P.tot.g += g; P.tot.a += a; } addXp(P, 0.9 + Math.max(0, v - 6) * 0.7 + g * 0.3); const s = C.L.ps[C.me][P.name]; if (s && cond != null) { s.c = Math.min(s.c, Math.max(0.35, cond)); s._pl = true; } }
  const before = statusOf(C); C.trust = clamp(C.trust + d, 0, 100); const now = statusOf(C); if (before !== now) news(C, { PRIMAVERA: 'L\'allenatore ti rimanda in Primavera.', PANCHINA: before === 'PRIMAVERA' ? 'Convocato in prima squadra: parti dalla panchina!' : 'Hai perso il posto da titolare: torni in panchina.', TITOLARE: 'L\'allenatore ti promuove TITOLARE!' }[now]);
  C.plLast = kind ? { kind, v, g, a, d: Math.round(d * 10) / 10 } : null; saveC(C);
}
LG.setCarSaver(() => {}); // la carriera la salva saveC (dentro c'e' anche il campionato)

// ---------- v134: mercato e formazione dell'allenatore ----------
export { W as world };
export function buyP(C, pid, k, m) { const r = W.buy(C, pid, k, m); if (r.ok) { moveStats(C, r.p.name, k, C.me); syncPs(C); news(C, `Acquisto: ${r.p.name} da ${nm(k)} per ${W.money(r.a)}.`); } saveC(C); return r; }
export function sellP(C, b) { const r = W.sell(C, b); if (r.ok) { moveStats(C, b.name, C.me, b.k); const O = C.L.squadOrder, i = O ? O.indexOf(b.name) : -1; if (i >= 0) { const j = O.findIndex((n, q) => q > 10 && q !== i && (byKey[C.me].players.find(p => p.name === n) || {}).role === r.p.role); if (i < 11 && j > 0) { O[i] = O[j]; O.splice(j, 1); } else O.splice(i, 1); } syncPs(C); news(C, `Cessione: ${r.p.name} a ${nm(b.k)} per ${W.money(b.a)}.`); } saveC(C); return r; }
export function promoteP(C, y) { if (byKey[C.me].players.length >= W.SQ_MAX) return false; W.promote(C, y); C.L.youth[C.me] = C.L.youth[C.me].filter(q => q !== y); syncPs(C); saveC(C); return true; }

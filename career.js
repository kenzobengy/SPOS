// v132 (LAB): carriera, prima tappa. Un solo motore per l'allenatore e per il giocatore:
// stagione completa (campionato, coppa nazionale, due coppe europee), promozioni e retrocessioni, obiettivi, fiducia, esonero, offerte.
// La squadra che segui usa il motore del campionato (league.js); le altre serie e le altre partite di coppa sono simulate con la forza delle rose.
import * as LG from './league.js';
import { makeYouth, FIRST, LAST, ROLE_W } from './youth.js';
const rnd = Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const KEYS = { coach: 'spos_career_v1', player: 'spos_career_pl_v1' };
// v133: sei nazioni con prima e seconda serie; up = promosse e retrocesse, c1 e c2 = posti nelle due coppe europee
export const COUNTRIES = {
  IT: { name: 'Italia', divs: ['SA2526F', 'SB2526F'], cup: 'COPPA NAZIONALE', up: 3, c1: 4, c2: 3 }, EN: { name: 'Inghilterra', divs: ['EN1', 'EN2'], cup: 'COPPA D\'INGHILTERRA', up: 3, c1: 4, c2: 2 },
  ES: { name: 'Spagna', divs: ['LL2526F', 'ES2'], cup: 'COPPA DI SPAGNA', up: 3, c1: 4, c2: 2 }, DE: { name: 'Germania', divs: ['DE1', 'DE2'], cup: 'COPPA DI GERMANIA', up: 2, c1: 4, c2: 2 },
  FR: { name: 'Francia', divs: ['FR1', 'FR2'], cup: 'COPPA DI FRANCIA', up: 2, c1: 3, c2: 2 }, NL: { name: 'Olanda', divs: ['NL1', 'NL2'], cup: 'COPPA D\'OLANDA', up: 2, c1: 2, c2: 2 } };
export const DIV_NAME = { SA2526F: 'SERIE A', SB2526F: 'SERIE B', LL2526F: 'LIGA', ES2: 'LIGA 2', EN1: 'INGHILTERRA 1', EN2: 'INGHILTERRA 2', DE1: 'GERMANIA 1', DE2: 'GERMANIA 2', FR1: 'FRANCIA 1', FR2: 'FRANCIA 2', NL1: 'OLANDA 1', NL2: 'OLANDA 2' };
export const countryOf = d => Object.keys(COUNTRIES).find(c => COUNTRIES[c].divs.includes(d));
export const CUP_NAME = { NC: 'COPPA NAZIONALE', C1: 'COPPA DELLE STELLE', C2: 'COPPA CONTINENTALE' }; // C1 = i campioni, C2 = la seconda coppa europea
let TEAMS = [], byKey = {};
export function init(T) { TEAMS = T; byKey = Object.fromEntries(T.map(t => [t.key, t])); }
const rating = k => byKey[k].rating;
const loaded = {};
export function saveC(C) { C.when = new Date().toISOString(); try { localStorage.setItem(KEYS[C.mode], JSON.stringify(C)); } catch (e) { C.saveErr = true; } }
export function loadC(mode) { try { const s = localStorage.getItem(KEYS[mode]); return s ? modern(JSON.parse(s)) : null; } catch (e) { return null; } }
function modern(C) { // carriere cominciate con la v132: si aggiungono i campionati nuovi, le soste e il mercato
  for (const c in COUNTRIES) for (const d of COUNTRIES[c].divs) if (!C.comp[d]) { C.comp[d] = TEAMS.filter(t => t.league === d).map(t => t.key); C.other[d] = freshDiv(C.comp[d]); }
  if (C.pl) { C.pl.nat = C.pl.nat || 'N_ITALIA'; C.pl.naz = C.pl.naz || { ap: 0, g: 0, u: 0, ug: 0 }; }
  if (!C.done && !C.sched.some(e => e.t === 'N')) { const nr = C.L.rounds.length, from = C.L.round + 1, S0 = C.sched, out = []; for (const e of S0) { if (e.t === 'L') for (const x of EXTRA) if (Math.round(x.a * nr / 38) === e.k && e.k > from) out.push({ t: x.t, k: x.k }); out.push(e); } C.sched = out; }
  return C;
}
export function clearC(mode) { try { localStorage.removeItem(KEYS[mode]); } catch (e) {} }

const poisson = l => { let k = 0, p = Math.exp(-l), s = p; const u = rnd(); while (u > s && k < 9) { k++; p *= l / k; s += p; } return k; };
function simLight(h, a, neutral) { const x = rating(h) ** 2.4, y = rating(a) ** 2.4, r = x / (x + y); return [poisson(0.35 + 2.3 * r + (neutral ? 0 : 0.25)), poisson(0.35 + 2.3 * (1 - r))]; }
const emptyRow = () => ({ p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
function rec(tab, h, a, gh, ga) { const H = tab[h], A = tab[a]; H.p++; A.p++; H.gf += gh; H.ga += ga; A.gf += ga; A.ga += gh; if (gh > ga) { H.w++; A.l++; H.pts += 3; } else if (gh < ga) { A.w++; H.l++; A.pts += 3; } else { H.d++; A.d++; H.pts++; A.pts++; } }
export const sortTab = tab => Object.entries(tab).map(([k, t]) => ({ k, ...t, dr: t.gf - t.ga })).sort((x, y) => y.pts - x.pts || y.dr - x.dr || y.gf - x.gf || x.k.localeCompare(y.k));
const freshDiv = keys => ({ tab: Object.fromEntries(keys.map(k => [k, emptyRow()])), keys: shuffle(keys), done: 0 }), roundsOf = O => O.rounds || robin(O.keys); // il calendario si ricava dall'ordine delle squadre: salvataggi piccoli
function robin(keys) { const arr = keys.slice(), n = arr.length, R = []; for (let r = 0; r < n - 1; r++) { const m = []; for (let i = 0; i < n / 2; i++) { const a = arr[i], b = arr[n - 1 - i]; m.push(r % 2 ? { h: b, a } : { h: a, a: b }); } R.push(m); arr.splice(1, 0, arr.pop()); } return R.concat(R.map(r => r.map(m => ({ h: m.a, a: m.h })))); }

// ---------- nuova carriera ----------
export const repOf = k => { const A = TEAMS.filter(t => t.league !== 'NZ2526F' && t.league !== 'SA9697').map(t => t.rating), lo = Math.min(...A), hi = Math.max(...A); return Math.round((rating(k) - lo) / (hi - lo) * 100); };
export function newCareer(mode, me, opt = {}) {
  const C = { v: 1, mode, start: opt.start || 'libera', me, season: 1, year: 2025, rep: opt.start === 'gavetta' ? 8 : Math.max(8, repOf(me)), trust: 60, news: [], palmares: [], jobs: [{ k: me, y: 2025 }], comp: {}, sim: 0 };
  for (const c in COUNTRIES) for (const d of COUNTRIES[c].divs) C.comp[d] = TEAMS.filter(t => t.league === d).map(t => t.key);
  if (mode === 'player') { C.pl = opt.pl; C.trust = 12; }
  C.euro = firstEuro(C); startSeason(C); return C;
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

// v133: soste per le nazionali (N) e mercato di gennaio (M), oltre alle coppe
const EXTRA = [{ a: 5, t: 'N', k: 0 }, { a: 11, t: 'N', k: 1 }, { a: 19, t: 'M', k: 0 }, { a: 25, t: 'N', k: 2 }, { a: 33, t: 'N', k: 3 }];
function weave(nr, from, X) { // giornate di campionato e altri appuntamenti nell'ordine giusto, qualunque sia il numero di giornate
  const out = [], Q = X.slice().sort((x, y) => x.f - y.f); for (let r = from; r <= nr; r++) { while (Q.length && (Math.round(Q[0].f * nr) <= r || r === nr)) { const q = Q.shift(); out.push({ t: q.t, k: q.k }); } if (r < nr) out.push({ t: 'L', k: r }); } return out;
}
function fitName(C) { while (byKey[C.me].players.some(p => p.name === C.pl.name)) C.pl.name += 'o'; }
export function startSeason(C) {
  const nat = natOf(C), div = divOf(C, C.me); C.nat = nat; C.div = div;
  const Tm = C.comp[div].map(k => byKey[k]), oldYouth = C.L && C.L.youth, oldOrder = C.L && C.L.me === C.me ? C.L.squadOrder : null, tactic = C.L && C.L.me === C.me ? C.L.tactic : null;
  const L = { v: 1, nm: 132, car: C.mode, me: C.me, comp: div, round: 0, rounds: robin(shuffle(C.comp[div])), table: {}, scorers: {}, last: [], ps: {}, hist: [], youth: oldYouth || {} };
  if (oldOrder) L.squadOrder = oldOrder; if (tactic) L.tactic = tactic;
  for (const T of Tm) { L.table[T.key] = emptyRow(); L.ps[T.key] = {}; for (const p of T.players) L.ps[T.key][p.name] = freshPs(); }
  LG.ensureYouth(L, TEAMS); C.L = L;
  if (C.pl) { fitName(C); L.ps[C.me][C.pl.name] = freshPs(); }
  C.other = {}; for (const d in C.comp) if (d !== div) C.other[d] = freshDiv(C.comp[d]);
  const all = COUNTRIES[nat].divs.flatMap(d => C.comp[d]); C.cups = { NC: knock(COUNTRIES[nat].cup, all) };
  const eu = byRat(TEAMS.filter(t => t.league === 'EU2526F').map(t => t.key)), n1 = 32 - C.euro.C1.length, c2 = [...C.euro.C2, ...eu.slice(n1)]; C.cups.C1 = euroCup('C1', [...C.euro.C1, ...eu.slice(0, n1)]);
  const fill = byRat(Object.values(COUNTRIES).flatMap(c => C.comp[c.divs[0]]).filter(k => !C.euro.C1.includes(k) && !c2.includes(k))); while (c2.length < 16) c2.push(fill.shift()); C.cups.C2 = euroCup('C2', c2.slice(0, 16));
  // calendario: le coppe si giocano in settimana, tra una giornata e l'altra
  const nr = L.rounds.length, nc = C.cups.NC.total, ncAt = [0, 2, 12, 21, 28, 34].slice(6 - Math.min(6, nc)), X = [];
  ncAt.forEach((a, k) => X.push({ a, t: 'NC', k })); [4, 6, 8, 10, 13, 15, 23, 26, 30, 36].forEach((a, k) => X.push({ a, t: 'EU', k })); X.push(...EXTRA); // sei partite del girone, ottavi, quarti, semifinale, finale
  C.sched = weave(nr, 0, X.map(x => ({ f: x.a / 38, t: x.t, k: x.k })));
  C.pos = 0; C.obj = objective(C); C.trust = C.mode === 'player' ? C.trust : 60; C.week = null; C.done = false; C.fired = false; C.offers = null; C.recap = null; C.tenure = 0; C.last = null; C.call = null; C.callPos = -1;
  if (C.pl) C.pl.sea = { ap: 0, pr: 0, g: 0, a: 0, vt: 0, nv: 0 };
  C.news = [{ y: C.year, t: `Comincia la stagione ${C.year}/${(C.year + 1) % 100}: ${DIV_NAME[div]}.` }];
  advance(C); saveC(C);
}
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
  if (e.t === 'N') return C.call && C.callPos === C.pos ? { e, comp: C.call.u ? 'NAZIONALE UNDER 21' : 'NAZIONALE', name: 'AMICHEVOLE INTERNAZIONALE', m: C.call.m, ko: false, nat: true, u: C.call.u, me: C.pl.nat } : null; // v133
  for (const q of tiesOf(C, e)) { const m = q.list.find(x => x.h === C.me || x.a === C.me); if (m) return { e, comp: q.cup.name, name: q.name, m, ko: q.ko, final: q.final, cup: q.cup }; }
  return null;
}
function playOther(C, e) { // tutte le partite dell'appuntamento tranne la tua
  if (e.t === 'L') { for (const d in C.other) { const O = C.other[d], R = roundsOf(O), to = Math.round((e.k + 1) * R.length / C.L.rounds.length); if (O.done == null) O.done = Object.values(O.tab)[0].p; for (; O.done < to; O.done++) for (const m of R[O.done]) { const [x, y] = simLight(m.h, m.a); rec(O.tab, m.h, m.a, x, y); } } return; } // v133: tutti i campionati finiscono insieme anche con un numero diverso di giornate
  for (const q of tiesOf(C, e)) for (const m of q.list) if (m.gh == null) setTie(C, q, m, ...simLight(m.h, m.a, q.final));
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
    if (q.final) { cup.winner = q.list[0].w; news(C, `${nm(cup.winner)} vince la ${cup.name}.`); if (cup.winner === C.me) { C.palmares.push({ y: C.year, t: cup.name }); if (C.mode === 'coach') { C.trust = clamp(C.trust + 25, 0, 100); C.rep = clamp(C.rep + 8, 0, 100); } } continue; }
    const pass = q.list.map(m => m.w).concat(cup.bye && !cup.byeIn ? cup.bye : []); cup.byeIn = true; cup.ko.push({ name: koName(pass.length), ties: pair(shuffle(pass)) });
  }
}
const inEuro = (C, cup) => cup.groups && cup.groups.some(g => g.tab[C.me]);
const nm = k => byKey[k].name; export const news = (C, t) => { C.news.unshift({ y: C.year, t }); C.news = C.news.slice(0, 40); };
// va avanti fino alla tua prossima partita (gli appuntamenti senza di te si giocano da soli)
export function advance(C) {
  while (C.pos < C.sched.length) { const e = C.sched[C.pos];
    if (e.t === 'N' && C.callPos !== C.pos) { C.callPos = C.pos; C.call = null; if (C.mode === 'player') callUp(C); else breakFor(C); }
    if (e.t === 'M') { window_(C); C.pos++; continue; }
    if (current(C)) break; if (e.t === 'N') { C.pos++; continue; }
    if (e.t === 'EU' && !C.cups.C1.ko.length && e.k >= 6) { C.pos++; continue; } playOther(C, e); closeCups(C, e); C.pos++; }
  C.cur = current(C); C.L.special = null; if (C.offers && !C.done && !C.fired && C.pos > C.offerEnd) { C.offers = null; news(C, 'Il mercato di gennaio è chiuso.'); }
  if (!C.cur) { endSeason(C); return; }
  if (C.cur.e.t !== 'L' && !C.cur.nat) { const o = C.cur.m.h === C.me ? C.cur.m.a : C.cur.m.h; if (!C.L.ps[o]) { C.L.ps[o] = {}; C.L.tmp = o; for (const p of byKey[o].players) C.L.ps[o][p.name] = freshPs(); } C.L.special = { h: C.cur.m.h, a: C.cur.m.a }; }
  delete C.cur.cup; // (si ritrova da C.cups: niente copie nel salvataggio)
}
// ---------- la settimana: allenamento o recupero ----------
export const WEEK = { coach: { riposo: 'Recupero', normale: 'Equilibrato', duro: 'Intenso' }, player: { riposo: 'Riposa', normale: 'Migliora una qualità', duro: 'Fatti notare' } };
export function doWeek(C, choice) { // recupero dalla partita prima (in settimana di coppa c'e' meno tempo)
  const short = C.short, base = short ? 0.22 : 0.42, L = C.L; let hurt = null, up = 0;
  for (const k in L.ps) for (const n in L.ps[k]) { const s = L.ps[k][n], mine = k === C.me && C.mode === 'coach', add = mine ? { riposo: 0.16, normale: 0, duro: -0.12 }[choice] : 0.04; s.c = clamp(Math.max(0.35, s.c) + base + add + (s._pl ? 0 : 0.2), 0.25, 1);
    if (mine) { if (choice === 'duro') { if (rnd() < 0.3) { s.f = clamp(s.f + 1, -2, 2); up++; } if (!hurt && s.inj <= 0 && rnd() < 0.004) { s.inj = 1 + Math.floor(rnd() * 2); hurt = n; } } else if (choice === 'normale') { if (rnd() < 0.12) { s.f = clamp(s.f + 1, -2, 2); up++; } } else if (rnd() < 0.08) s.f = clamp(s.f - 1, -2, 2); } }
  let msg = '';
  if (C.mode === 'coach') msg = hurt ? `${hurt} si è fatto male in allenamento.` : choice === 'riposo' ? 'Squadra più riposata.' : up ? `${up} giocatori in crescita di forma.` : 'Settimana tranquilla.';
  else { const P = C.pl, s = L.ps[C.me][P.name]; if (choice === 'riposo') { s.c = clamp(s.c + 0.2, 0, 1); msg = 'Sei più riposato.'; } else if (choice === 'normale') { addXp(P, 1.1); msg = 'Hai lavorato sulle tue qualità.'; } else { s.c = clamp(s.c - 0.1, 0.25, 1); const d = 0.8 + rnd() * 1.6; C.trust = clamp(C.trust + d, 0, 100); msg = d > 1.8 ? 'L\'allenatore ti ha fatto i complimenti.' : 'L\'allenatore ti ha visto lavorare.'; } }
  C.week = choice; C.weekMsg = msg; saveC(C); return msg;
}
// ---------- fine partita ----------
// mine = { gf, ga, goals, players, ratings, win } dal gioco; null = partita simulata
export function finish(C, mine) {
  const cur = current(C), e = C.sched[C.pos], m = cur.m; if (cur.nat) return finishNat(C, cur, mine);
  const home = m.h === C.me, opp = home ? m.a : m.h; let gf, ga, won;
  if (e.t === 'L') { LG.finishRound(C.L, TEAMS, mine); const r = C.L.last.find(x => x.h === C.me || x.a === C.me); gf = home ? r.gh : r.ga; ga = home ? r.ga : r.gh; playOther(C, e); }
  else {
    for (const n in C.L.ps[C.me]) { const s = C.L.ps[C.me][n]; if (s.inj > 0) s.inj--; if (s.sus > 0) s.sus--; s._pl = false; }
    if (mine) { LG.applyMine(C.L, mine, true); gf = mine.gf; ga = mine.ga; }
    else { const sc0 = { ...C.L.scorers }, r = LG.simulate(C.L, TEAMS, m); C.L.scorers = sc0; gf = home ? r.gh : r.ga; ga = home ? r.ga : r.gh; }
    const q = tiesOf(C, e).find(x => x.list.includes(m)); setTie(C, q, m, home ? gf : ga, home ? ga : gf, mine && q.ko ? (mine.win ? C.me : opp) : null); playOther(C, e); closeCups(C, e);
  }
  if (C.L.tmp && C.L.tmp !== C.me) { if (!C.L.table[C.L.tmp]) delete C.L.ps[C.L.tmp]; C.L.tmp = null; }
  won = m.w ? m.w === C.me : gf > ga; const draw = !m.w && gf === ga;
  C.last = { comp: cur.comp, name: cur.name, h: m.h, a: m.a, gh: home ? gf : ga, ga: home ? ga : gf, pen: !!m.pen, won, draw, sim: !mine };
  C.tenure++; C.week = null; C.weekMsg = '';
  const next = C.sched.slice(C.pos + 1); C.short = !!(next[0] && next[0].t !== 'L') || e.t !== 'L';
  if (C.mode === 'coach') judge(C, won, draw, opp, home, e.t !== 'L');
  C.pos++; advance(C); if (C.done) C.short = false; else if (C.cur.e.t === 'L' && e.t === 'L') C.short = false; // nel frattempo nessuna coppa per te: settimana piena
  saveC(C); return C.last;
}
// ---------- v133: nazionale e mercato ----------
export const NATS = () => TEAMS.filter(t => t.league === 'NZ2526F').map(t => [t.key, t.name]).sort((a, b) => a[1].localeCompare(b[1]));
const avgOf = P => P.sea.nv ? P.sea.vt / P.sea.nv : 6;
function callUp(C) { // il c.t. guarda quanto vali, i voti e se giochi in prima squadra
  const P = C.pl, k = P.nat, s = C.L.ps[C.me][P.name], val = P.price + (avgOf(P) - 6) * 4 + (C.trust >= 50 ? 1 : 0); if (!k || !byKey[k] || (s && (s.inj > 0 || s.sus > 0))) return;
  const A = C.trust >= 25 && val >= rating(k) * 0.72, u = !A && P.age <= 21 && val >= rating(k) * 0.52 && (P.sea.pr + P.sea.ap >= 3); if (!A && !u) return;
  const o = shuffle(TEAMS.filter(t => t.league === 'NZ2526F' && t.key !== k)).sort((x, y) => Math.abs(x.rating - rating(k)) - Math.abs(y.rating - rating(k)) + (rnd() - 0.5) * 8)[0].key, h = rnd() < 0.5;
  C.call = { u, start: u ? val >= rating(k) * 0.62 : val >= rating(k) * 0.86, m: { h: h ? k : o, a: h ? o : k } };
  news(C, `${u ? 'Convocato nella nazionale Under 21' : 'CONVOCATO IN NAZIONALE'}: ${nm(C.call.m.h)} - ${nm(C.call.m.a)}.`);
}
function breakFor(C) { // allenatore: i piu' forti partono con le nazionali e tornano stanchi, qualche volta infortunati
  const L = C.L, T = byKey[C.me], go = T.players.filter(p => p.price >= 25 && LG.available(L, C.me, p.name)).sort((a, b) => b.price - a.price).slice(0, 7), hurt = []; if (!go.length) return;
  for (const p of go) { const s = L.ps[C.me][p.name]; if (!s) continue; s.c = clamp(s.c - 0.12 - rnd() * 0.16, 0.35, 1); if (rnd() < 0.04) { s.inj = 1 + Math.floor(rnd() * 3); hurt.push(p.name); } else if (rnd() < 0.15) s.f = clamp(s.f + 1, -2, 2); }
  news(C, `In nazionale: ${go.map(p => p.name).join(', ')}. Tornano più stanchi${hurt.length ? `; infortunato ${hurt.join(', ')}` : ''}.`);
}
function finishNat(C, cur, mine) {
  const m = cur.m, home = m.h === cur.me, r = simLight(m.h, m.a), gf = mine ? mine.gf : home ? r[0] : r[1], ga = mine ? mine.ga : home ? r[1] : r[0];
  C.last = { comp: cur.comp, name: cur.name, h: m.h, a: m.a, gh: home ? gf : ga, ga: home ? ga : gf, pen: false, won: gf > ga, draw: gf === ga, sim: !mine }; C.week = null; C.weekMsg = ''; C.short = false; C.call = null; C.pos++; advance(C); saveC(C); return C.last;
}
export function afterNat(C, cur, v, g, a, cond) { // presenze, esperienza e un po' di fiducia in piu' anche nel club
  const P = C.pl, N = P.naz; if (v == null) v = 6; if (cur.u) { N.u++; N.ug += g; } else { N.ap++; N.g += g; if (N.ap === 1) news(C, `Esordio in nazionale con ${nm(P.nat)}!`); }
  addXp(P, 1.4 + Math.max(0, v - 6) * 0.8 + g * 0.4); const d = clamp((v - 5.5) * 2.5, -1, 6), s = C.L.ps[C.me][P.name]; C.trust = clamp(C.trust + d, 0, 100); if (s) { s.c = Math.min(s.c, Math.max(0.35, cond)); s._pl = true; }
  C.plLast = { kind: 'NAZIONALE', v, g, a, d: Math.round(d * 10) / 10 }; saveC(C);
}
function window_(C) { // mercato di gennaio: le proposte restano valide per qualche partita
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
  if (C.trust <= 0 && C.tenure >= 8) { C.fired = true; C.rep = clamp(C.rep - 10, 0, 100); news(C, `${nm(C.me)} ti ha esonerato.`); C.offers = offers(C, 3, true); }
  else if (C.trust < 18 && !C.warn) { C.warn = true; news(C, 'La società è molto preoccupata: servono punti, la panchina è a rischio.'); } else if (C.trust > 35) C.warn = false;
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
  const mid = !C.done, of = (C.offers || []).find(o => o.k === k), was = C.me, ps0 = C.pl && C.L.ps[was][C.pl.name]; C.me = k; C.jobs.push({ k, y: C.year + (mid ? 0 : 1) }); C.fired = false; C.offers = null; C.warn = false; C.trust = C.mode === 'coach' ? 55 : of && of.trust != null ? of.trust : 30;
  if (!mid) { nextSeason(C); return; }
  // a stagione in corso: la classifica della nuova squadra resta quella che e'
  const old = C.L, oldDiv = C.div; if (C.pl) delete old.ps[was][C.pl.name]; C.nat = natOf(C); C.div = divOf(C, k);
  if (C.div !== oldDiv) { const O = C.other[C.div], R = roundsOf(O), nr0 = old.rounds.length; if (O.done == null) O.done = Object.values(O.tab)[0].p;
    // gli appuntamenti rimasti si rimettono in fila sulle giornate del nuovo campionato
    let r = old.round; const X = []; for (const e of C.sched.slice(C.pos)) if (e.t === 'L') r = e.k + 1; else X.push({ f: r / nr0, t: e.t, k: e.k }); C.sched = weave(R.length, O.done, X); C.pos = 0; C.callPos = -1; C.call = null;
    C.other[oldDiv] = { tab: old.table, rounds: old.rounds, done: old.round }; delete C.other[C.div];
    C.L = { v: 1, nm: 132, car: C.mode, me: k, comp: C.div, round: O.done, rounds: R, table: O.tab, scorers: {}, last: [], ps: {}, hist: [], youth: old.youth }; for (const q of C.comp[C.div]) { C.L.ps[q] = {}; for (const p of byKey[q].players) C.L.ps[q][p.name] = freshPs(); } }
  else { C.L.me = k; C.L.squadOrder = null; C.L.tactic = null; C.L.scout = null; }
  LG.ensureYouth(C.L, TEAMS); if (C.pl) { fitName(C); C.L.ps[k][C.pl.name] = ps0 || freshPs(); }
  C.obj = objective(C); C.tenure = 0; C.L.special = null; news(C, `${C.pl ? 'Nuova squadra' : 'Nuova panchina'}: ${nm(k)}.`); advance(C); saveC(C);
}
// ---------- fine stagione ----------
function endSeason(C) {
  if (C.done) return; C.done = true; const tabs = { [C.div]: LG.standings(C.L) }; for (const d in C.other) tabs[d] = sortTab(C.other[d].tab);
  const pos = tabs[C.div].findIndex(x => x.k === C.me) + 1, R = { pos, champ: {}, up: [], down: [], obj: pos <= C.obj.pos }; for (const d in tabs) R.champ[d] = tabs[d][0].k;
  R.moves = {}; C.euroNext = { C1: [], C2: [] };
  for (const c in COUNTRIES) { const N = COUNTRIES[c], [d1, d2] = N.divs, t = tabs[d1].map(x => x.k), w = C.nat === c && C.cups.NC.winner; R.moves[c] = { up: tabs[d2].slice(0, N.up).map(x => x.k), down: t.slice(-N.up) };
    const c1 = t.slice(0, N.c1), c2 = t.slice(N.c1, N.c1 + N.c2); if (w && t.includes(w) && !c1.includes(w) && !c2.includes(w)) c2[c2.length - 1] = w; C.euroNext.C1.push(...c1); C.euroNext.C2.push(...c2); } // chi vince la coppa nazionale prende l'ultimo posto
  R.up = R.moves[C.nat].up; R.down = R.moves[C.nat].down;
  if (pos === 1) C.palmares.push({ y: C.year, t: DIV_NAME[C.div] }); const prom = R.up.includes(C.me), ret = R.down.includes(C.me);
  if (C.mode === 'coach') { C.rep = clamp(C.rep + (pos === 1 ? 10 : 0) + (prom ? 8 : 0) + (ret ? -10 : 0) + (R.obj ? 6 : -6), 0, 100); if (!C.fired) { C.offers = offers(C, 3); R.stay = R.obj || C.trust >= 30; } }
  else { C.offers = offers(C, C.trust >= 50 || avgOf(C.pl) >= 6.5 ? 3 : 2); R.stay = true; }
  C.recap = R; news(C, `Stagione finita: ${pos}° posto in ${DIV_NAME[C.div]}${prom ? ', PROMOSSI!' : ret ? ', retrocessi.' : '.'}`);
}
export function nextSeason(C) {
  const R = C.recap; C.hist = (C.hist || []).concat([{ y: C.year, k: C.L.me, div: C.div, pos: R.pos, pl: C.pl && { ...C.pl.sea } }]);
  const mv = R.moves || { IT: { up: R.up, down: R.down } }; for (const c in mv) { const [d1, d2] = COUNTRIES[c].divs, { up, down } = mv[c]; C.comp[d1] = C.comp[d1].filter(k => !down.includes(k)).concat(up); C.comp[d2] = C.comp[d2].filter(k => !up.includes(k)).concat(down); }
  C.euro = C.euroNext && C.euroNext.C1.length >= 20 ? C.euroNext : firstEuro(C); C.season++; C.year++; if (C.pl) C.pl.age++; C.warn = false; startSeason(C);
}
// ---------- carriera del giocatore ----------
export const SK = ['spd', 'ctl', 'pas', 'sho', 'fin', 'pow', 'tac', 'hea'];
export function newPlayer(o) { const w = ROLE_W[o.role], sk = {}; for (const k of SK) sk[k] = o.role === 'GK' ? 0 : w[k] ? 3 : 1; const P = { ...o, pos: { GK: 'GK', DF: 'D', MF: 'M', FW: 'A' }[o.role], num: 40, sk, age: 17, xp: 0, pts: 2, tot: { ap: 0, g: 0, a: 0 }, naz: { ap: 0, g: 0, u: 0, ug: 0 } }; P.price = o.role === 'GK' ? 13 : plPrice(P); return P; }
export const plPrice = P => Math.max(8, Math.round(4 + SK.reduce((s, k) => s + P.sk[k], 0) * 0.85));
export function addXp(P, x) { P.xp += Math.max(0, x); for (let n; P.xp >= (n = 2.5 + Math.max(0, (P.price || 0) - 16) * 0.3); P.pts++) P.xp -= n; /* v133: piu' sei forte, piu' lentamente cresci */ }
export const costOf = (P, k) => P.role === 'GK' ? 1 : P.sk[k] >= 7 ? 99 : 1 + Math.floor(P.sk[k] / 3);
export function spend(C, k) { const P = C.pl, c = costOf(P, k); if (P.pts < c) return false; P.pts -= c; if (P.role === 'GK') P.price = Math.min(45, P.price + 1); else { P.sk[k]++; P.price = plPrice(P); } saveC(C); return true; }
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
  const P = C.pl, S0 = P.sea; let d = 0;
  if (kind) { if (v == null) v = 6; d = kind === 'PRIMAVERA' ? clamp((v - 5.7) * 4.5 + 1.2, -3, 11) : kind === 'PANCHINA' ? clamp((v - 5.8) * 5 + 1.2, -4, 11) : clamp((v - 6) * 5 + 0.6, -7, 9); d += clamp(dw * 6, -3, 4); // dw: quanto e' cambiato il tuo peso in partita
   
    if (kind === 'PRIMAVERA') S0.pr++; else { S0.ap++; S0.g += g; S0.a += a; S0.vt += v; S0.nv++; P.tot.ap++; P.tot.g += g; P.tot.a += a; } addXp(P, 0.9 + Math.max(0, v - 6) * 0.7 + g * 0.3); const s = C.L.ps[C.me][P.name]; if (s && cond != null) { s.c = Math.min(s.c, Math.max(0.35, cond)); s._pl = true; } }
  const before = statusOf(C); C.trust = clamp(C.trust + d, 0, 100); const now = statusOf(C); if (before !== now) news(C, { PRIMAVERA: 'L\'allenatore ti rimanda in Primavera.', PANCHINA: before === 'PRIMAVERA' ? 'Convocato in prima squadra: parti dalla panchina!' : 'Hai perso il posto da titolare: torni in panchina.', TITOLARE: 'L\'allenatore ti promuove TITOLARE!' }[now]);
  C.plLast = kind ? { kind, v, g, a, d: Math.round(d * 10) / 10 } : null; saveC(C);
}
LG.setCarSaver(() => {}); // la carriera la salva saveC (dentro c'e' anche il campionato)

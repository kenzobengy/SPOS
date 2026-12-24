// v93: modalita' campionato:
import * as ST from './stats.js'; // v153
// calendario all'italiana, classifica, marcatori, condizione fisica che si trascina tra le giornate,
// forma (frecce), infortuni e squalifiche. Il salvataggio e' nel browser (localStorage).
import { makeYouth, makePre, putPre } from './youth.js';
import * as AGE from './age.js'; // v155
import { newName, newYouth } from './renames.js';
let carSaver = null; export const setCarSaver = f => { carSaver = f; }; // v132: la carriera usa lo stesso motore del campionato ma si salva a parte
const KEY = 'spos_league_v1';
const rnd = Math.random;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// calendario a girone (metodo del cerchio): ritorno con le stesse partite a campi invertiti
function roundRobin(keys) {
  const n = keys.length, arr = keys.slice(), rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const m = [];
    for (let i = 0; i < n / 2; i++) { const a = arr[i], b = arr[n - 1 - i]; m.push(r % 2 ? { h: b, a } : { h: a, a: b }); }
    rounds.push(m);
    arr.splice(1, 0, arr.pop());
  }
  return rounds;
}
export function newLeague(TEAMS, myKey, short) {
  const keys = TEAMS.map(t => t.key);
  const sh = keys.slice(1).sort(() => rnd() - 0.5); keys.splice(1, keys.length - 1, ...sh);
  const andata = roundRobin(keys), ritorno = andata.map(r => r.map(m => ({ h: m.a, a: m.h })));
  const L = { v: 1, nm: 158, me: myKey, short: !!short, round: 0, rounds: short ? andata : andata.concat(ritorno), table: {}, scorers: {}, last: [], ps: {} };
  for (const k of keys) {
    L.table[k] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
    const T = TEAMS.find(t => t.key === k);
    L.ps[k] = {}; for (const p of T.players) L.ps[k][p.name] = { c: 1, f: Math.round((rnd() - 0.5) * 2), inj: 0, sus: 0, yel: 0, g: 0, ap: 0 };
  }
  ensureYouth(L, TEAMS); if (rnd() < 0.4) { const T = TEAMS.find(t => t.key === myKey), lg = T.league.slice(0, 2), y = makePre(lg === 'LL' ? 'ES' : lg, new Set(T.players.map(p => p.name.toUpperCase())), rnd); putPre(L.youth[myKey], y); L.ps[myKey][y.name] = { c: 1, f: 0, inj: 0, sus: 0, yel: 0, g: 0, ap: 0 }; L.scout = { name: y.name, round: 0, why: 'è un predestinato' }; } /* v157 */ save(L); return L;
}
// v100: Primavera: 5 ragazzi per squadra, salvati nel campionato (crescono partita dopo partita)
export function ensureYouth(L, TEAMS) {
  L.youth = L.youth || {};
  for (const k in L.table) { const T = TEAMS.find(t => t.key === k); if (!T) continue;
    if (!L.youth[k]) L.youth[k] = makeYouth(T);
    for (const p of L.youth[k]) if (!L.ps[k][p.name]) L.ps[k][p.name] = { c: 1, f: 0, inj: 0, sus: 0, yel: 0, g: 0, ap: 0 }; }
  return L;
}
// v110: campionati salvati con versioni vecchie: si completano i dati che mancano (prima a ogni versione si ripartiva da zero)
// v158: nomi nuovi: campionati e carriere gia' cominciati proseguono coi nomi nuovi
const kidFix = (p, seen) => { if (!p || seen.has(p)) return; seen.add(p); const n = newYouth(p.name) || newName('', p.name); if (n) { p.full = (p.full || p.name).replace(p.name, n); p.name = n; } };
export function renamer(L, C) { // funzione (squadra, nome) -> nome nuovo; i ragazzi della Primavera hanno un elenco loro
  const kids = new Set(); for (const k in L.youth || {}) for (const y of L.youth[k] || []) if (!y.pre) kids.add(y.name); for (const id in (C && C.cust) || {}) if (!C.cust[id].b.pre) kids.add(C.cust[id].b.name);
  const own = C && C.pl ? C.pl.name : null; return (k, n) => n === own ? n : (kids.has(n) && newYouth(n)) || newName(k, n) || newYouth(n) || n; }
export const renIds = (o, nn) => { const r = {}; for (const id in o || {}) { const i = id.indexOf('|'); r[id.slice(0, i) + '|' + nn(id.slice(0, i), id.slice(i + 1))] = o[id]; } return r; };
function rename(L, C) {
  if (L.nm === 158) return; const nn = renamer(L, C); L.nm = 158;
  for (const k in L.ps || {}) { const o = {}; for (const n in L.ps[k]) o[nn(k, n)] = L.ps[k][n]; L.ps[k] = o; }
  for (const f of ['scorers', 'assists', 'rat']) if (L[f]) L[f] = renIds(L[f], nn);
  const seen = new Set(), res = a => { for (const m of a || []) if (m.sc && !seen.has(m)) { seen.add(m); m.sc = m.sc.map(([k, n]) => [k, nn(k, n)]); } };
  for (const h of L.hist || []) res(h.res); res(L.last);
  if (L.squadOrder) L.squadOrder = L.squadOrder.map(n => nn(L.me, n)); for (const q of L.lastPag || []) if (q.team) q.name = nn(q.team, q.name); for (const f of ['pk', 'fk']) if (typeof L[f] === 'string') L[f] = nn(L.me, L[f]); if (L.scout) L.scout.name = nn(L.me, L.scout.name);
  const ys = new Set(); for (const k in L.youth || {}) for (const y of L.youth[k] || []) if (!y.pre) kidFix(y, ys); return nn;
}
export function renameCareer(C) { // carriera: anche coppe, altri campionati, nazionali, premi e ragazzi promossi
  if (!C.L || C.L.nm === 158) return; const nn = rename(C.L, C), st = S => { if (S) for (const f of ['g', 'a', 'v']) if (S[f]) S[f] = renIds(S[f], nn); };
  for (const d in C.other || {}) st(C.other[d].s); for (const k in C.cs || {}) st(C.cs[k]); for (const N of [C.nt, ...(C.ntx || [])]) if (N) { st(N.sq); st(N.sf); }
  if (C.natOrder && C.natJob) C.natOrder = C.natOrder.map(n => nn(C.natJob, n)); for (const p of C.pers || []) if (p.who) p.who = nn('', p.who); for (const b of (C.fin && C.fin.bids) || []) if (b.name) b.name = nn(C.me, b.name);
  const ys = new Set(); for (const id in C.cust || {}) if (!C.cust[id].b.pre) kidFix(C.cust[id].b, ys); if (C.recap && C.recap.aw) for (const a of C.recap.aw) a.who = a.who.map(id => { const i = id.indexOf('|'); return id.slice(0, i) + '|' + nn(id.slice(0, i), id.slice(i + 1)); }); C.news = [];
}
export function upgrade(L) { if (!L) return L; rename(L); L.hist = L.hist || []; L.scorers = L.scorers || {}; L.last = L.last || []; L.ps = L.ps || {};
  for (const k in L.ps) for (const n in L.ps[k]) { const s = L.ps[k][n]; for (const f of ['c', 'f', 'inj', 'sus', 'yel', 'g', 'ap']) if (s[f] == null) s[f] = f === 'c' ? 1 : 0; }
  if (!L.assists) { L.assists = {}; L.rat = {}; for (const k in L.ps) for (const n in L.ps[k]) { const s = L.ps[k][n]; if (s.as) L.assists[k + '|' + n] = s.as; if (s.nv) L.rat[k + '|' + n] = [s.vt, s.nv]; } } // v153: campionati gia' cominciati
  return L; }
export const statsOf = L => ({ g: L.scorers, a: L.assists || {}, v: L.rat || {} });
export function load() { try { const s = localStorage.getItem(KEY); return s ? upgrade(JSON.parse(s)) : null; } catch (e) { return null; } }
export function save(L) { if (L.car) { if (carSaver) carSaver(L); return; } try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (e) {} }
export function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }
export const myFixture = L => L.special || (L.rounds[L.round] && L.rounds[L.round].find(m => m.h === L.me || m.a === L.me));
export const finished = L => L.round >= L.rounds.length;
export function standings(L) {
  return Object.entries(L.table).map(([k, t]) => ({ k, ...t, dr: t.gf - t.ga })).sort((a, b) => b.pts - a.pts || b.dr - a.dr || b.gf - a.gf || a.k.localeCompare(b.k));
}
export const FORM_ARROW = ['⬇', '↘', '➡', '↗', '⬆'];
export const formArrow = f => FORM_ARROW[clamp(Math.round(f), -2, 2) + 2];
// disponibili: non infortunati e non squalificati
export const available = (L, k, name) => { const s = L.ps[k] && L.ps[k][name]; return !s || (s.inj <= 0 && s.sus <= 0); };
// il computer sceglie gli 11: per ruolo, i migliori considerando condizione e forma (fa turnover da solo)
export function cpuEleven(L, T) {
  const score = p => { const s = L.ps[T.key][p.name] || { c: 1, f: 0 }; return (p.price || 10) * (0.55 + 0.45 * s.c) * (1 + s.f * 0.05); };
  const pool = T.players.concat((L.youth && L.youth[T.key]) || []); // v100: se mancano giocatori si chiama la Primavera
  const ok = pool.filter(p => available(L, T.key, p.name));
  const gk = ok.filter(p => p.role === 'GK').sort((a, b) => score(b) - score(a))[0] || T.players[0];
  const field = T.players.slice(1, 11).map(p => {
    if (available(L, T.key, p.name) && (L.ps[T.key][p.name].c > 0.55)) return p;
    const alt = ok.filter(q => q.role === p.role && q.role !== 'GK' && !T.players.slice(1, 11).includes(q)).sort((a, b) => score(b) - score(a))[0];
    return alt || p;
  });
  const used = new Set([gk, ...field]);
  const bench = T.players.filter(p => !used.has(p) && available(L, T.key, p.name)).concat(((L.youth && L.youth[T.key]) || []).filter(p => !used.has(p) && available(L, T.key, p.name))).slice(0, 5);
  return [gk, ...field, ...bench];
}
function teamStrength(L, T) {
  const xi = cpuEleven(L, T).slice(0, 11);
  return xi.reduce((s, p) => { const st = L.ps[T.key][p.name] || { c: 1, f: 0 }; return s + (p.price || 10) * (0.7 + 0.3 * st.c) * (1 + st.f * 0.04); }, 0) / 11;
}
const poisson = l => { let k = 0, p = Math.exp(-l), s = p, u = rnd(); while (u > s && k < 9) { k++; p *= l / k; s += p; } return k; };
// partite senza di te: risultato verosimile in base alla forza; gol a giocatori d'attacco, condizione che cala
export function simulate(L, TEAMS, m, cup) { // cup = classifiche della coppa (v153), altrimenti quelle del campionato
  const H = TEAMS.find(t => t.key === m.h), A = TEAMS.find(t => t.key === m.a);
  if (!L.assists) upgrade(L); const S = cup || statsOf(L); let sc = null; const sh = teamStrength(L, H), sa = teamStrength(L, A), pw = L.car ? 2.4 : 1, r = sh ** pw / (sh ** pw + sa ** pw); // v132: nella carriera la forza delle rose pesa di piu'
  const gh = poisson(0.35 + 2.3 * r + 0.25), ga = poisson(0.35 + 2.3 * (1 - r));
  for (const [T, g] of [[H, gh], [A, ga]]) {
    const xi = cpuEleven(L, T).slice(0, 11);
    for (let i = 0; i < g; i++) { const p = ST.pick(xi, 'g'); if (cup) ST.goal(cup, T.key + '|' + p.name); else addGoal(L, T.key, p.name); (sc || (sc = [])).push([T.key, p.name]); }
    for (const p of xi) played(L, T.key, p.name, 0.6 + rnd() * 0.2);
    { // v117: pagelle credibili anche per le partite simulate (medie di tutte le squadre, per un futuro calciomercato)
      const mineG = T === H ? gh : ga, oppG = T === H ? ga : gh, res = mineG > oppG ? 0.3 : mineG < oppG ? -0.3 : 0, scorers = (sc || []).filter(x => x[0] === T.key).map(x => x[1]);
      const att = xi.filter(p => p.role !== 'GK');
      const assists = {}; for (let i = 0; i < mineG; i++) if (rnd() < 0.7) { const a = ST.pick(att, 'a', att.find(p => p.name === scorers[i])); if (a) { assists[a.name] = (assists[a.name] || 0) + 1; ST.assist(S, T.key + '|' + a.name); } }
      for (const p of xi) { const s = L.ps[T.key][p.name]; if (!s) continue; const sk = p.sk || {}, q = ((sk.sho || 3) + (sk.pas || 3) + (sk.tac || 3) + (sk.spd || 3)) / 28 - 0.5;
        let v = 6 + res + q * 0.8 + (rnd() + rnd() + rnd() - 1.5) * 0.6, g0 = scorers.filter(n => n === p.name).length, a0 = assists[p.name] || 0;
        v += g0 * 1 + a0 * 0.6;
        if (p.role === 'GK') { v += oppG ? -0.5 * oppG : 0.6; s.gs = (s.gs || 0) + oppG; }
        else if (p.role === 'DF') v += oppG ? -0.35 * oppG : 0.5; else if (p.role === 'MF') v -= 0.1 * oppG;
        if ((p.role === 'GK' || p.role === 'DF') && !oppG) s.cs = (s.cs || 0) + 1;
        v = Math.max(4, Math.min(9.5, Math.round(v * 2) / 2)); s.vt = (s.vt || 0) + v; s.nv = (s.nv || 0) + 1; s.as = (s.as || 0) + a0; ST.rate(S, T.key + '|' + p.name, v); } }
    { const F = xi.slice(1), R = F.map(p => AGE.risk(p, L.ps[T.key][p.name])), sum = R.reduce((a, b) => a + b, 0); if (rnd() < 0.18 * sum / 10) { let x = rnd() * sum, i = 0; while (i < F.length - 1 && (x -= R[i]) > 0) i++; const p = F[i]; L.ps[T.key][p.name].inj = 1 + Math.floor(rnd() * 3) + AGE.longer(p, rnd); } } // v155: i piu' anziani rischiano di piu'
    if (rnd() < 0.07) { const p = xi[1 + Math.floor(rnd() * 10)]; L.ps[T.key][p.name].sus = 1; }
    for (let i = 0; i < 2; i++) if (rnd() < 0.5) { const p = xi[1 + Math.floor(rnd() * 10)]; yellow(L, T.key, p.name); }
  }
  return { h: m.h, a: m.a, gh, ga, sc: sc || [] };
}
function addGoal(L, k, name) { const s = L.ps[k][name]; if (s) s.g++; const id = k + '|' + name; L.scorers[id] = (L.scorers[id] || 0) + 1; }
function played(L, k, name, endCond, sub, cIn) { const s = L.ps[k][name]; if (!s) return; s.ap++; s.c = clamp(Math.min(s.c, endCond), 0, 1); s._pl = true; s._sub = !!sub; s._cIn = cIn; }
function yellow(L, k, name) { const s = L.ps[k][name]; if (!s) return; s.yt = (s.yt || 0) + 1; s.yel++; if (s.yel >= 4) { s.yel = 0; s.sus = Math.max(s.sus, 1); } }
function record(L, r) {
  const H = L.table[r.h], A = L.table[r.a];
  const F = (t, d) => { t.fo = ((t.fo || '') + (d > 0 ? 'V' : d < 0 ? 'P' : 'N')).slice(-5); }; if ((H.fo || !H.p) && (A.fo || !A.p)) { F(H, r.gh - r.ga); F(A, r.ga - r.gh); } // v152: ultime 5 (nei campionati gia' cominciati si leggono dallo storico)
  H.p++; A.p++; H.gf += r.gh; H.ga += r.ga; A.gf += r.ga; A.ga += r.gh;
  if (r.gh > r.ga) { H.w++; A.l++; H.pts += 3; } else if (r.gh < r.ga) { A.w++; H.l++; A.pts += 3; } else { H.d++; A.d++; H.pts++; A.pts++; }
}
// quello che la tua partita lascia ai giocatori: voti, gol, stanchezza, infortuni, cartellini (v132: anche per le coppe della carriera, senza classifica marcatori)
export function applyMine(L, mine, cup) {
  for (const R of mine.ratings || []) { const s = L.ps[R.team] && L.ps[R.team][R.name]; if (!s) continue; // v110: pagelle e numeri per lo storico
    if (R.v != null) { s.vt = (s.vt || 0) + R.v; s.nv = (s.nv || 0) + 1; } s.as = (s.as || 0) + (R.a || 0);
    if (R.role === 'GK') s.gs = (s.gs || 0) + (R.ga || 0); if ((R.role === 'GK' || R.role === 'DF') && R.min >= 60 && !R.ga) s.cs = (s.cs || 0) + 1; }
  L.lastPag = mine.ratings || null;
  if (!L.assists) upgrade(L); if (!cup) for (const R of mine.ratings || []) { const id = R.team + '|' + R.name; if (R.a) ST.assist(statsOf(L), id, R.a); ST.rate(statsOf(L), id, R.v); } // v153
  for (const g of mine.goals) { if (!cup) addGoal(L, g.team, g.name); }
  for (const p of mine.players) { played(L, p.team, p.name, p.en, p.sub, p.cIn); const s = L.ps[p.team][p.name]; if (!s) continue;
    if (p.inj) s.inj = Math.max(s.inj, p.inj); if (p.red) s.sus = Math.max(s.sus, p.red); for (let i = 0; i < (p.yel || 0); i++) yellow(L, p.team, p.name); }
}
// fine giornata: la tua partita (dal gioco) + le altre simulate; poi recupero, forma, infortuni e squalifiche che scalano
export function finishRound(L, TEAMS, mine) {
  const res = [];
  // squalifiche e infortuni gia' in corso scontano una giornata (prima di aggiungere quelli nuovi)
  for (const k in L.ps) for (const n in L.ps[k]) { const s = L.ps[k][n]; if (s.inj > 0) s.inj--; if (s.sus > 0) s.sus--; s._pl = false; }
  for (const m of L.rounds[L.round]) {
    if (mine && (m.h === L.me || m.a === L.me)) {
      const r = { h: m.h, a: m.a, gh: m.h === L.me ? mine.gf : mine.ga, ga: m.h === L.me ? mine.ga : mine.gf, sc: mine.goals.map(g => [g.team, g.name]), mine: true };
      applyMine(L, mine);
      record(L, r); res.push(r);
    } else { const r = simulate(L, TEAMS, m); record(L, r); res.push(r); }
  }
  // recupero tra una giornata e l'altra: chi ha riposato recupera di piu'; la forma cambia un po' a caso e un po' per i gol
  if (!L.car) for (const k in L.ps) for (const n in L.ps[k]) {
    const s = L.ps[k][n];
    // v94: chi non ha giocato torna al 100%; chi ha giocato recupera fino al 95% una parte di quello che ha perso
    // (piu' era stanco, piu' fa fatica), chi ha velocita' e contrasto alti recupera un po' di piu',
    // e dalla terza partita di fila si perde un altro 3% a partita finche' non si riposa
    // v96: recupero fino al 98%; chi e' entrato dalla panchina recupera quasi tutto: se era fresco torna al 100%,
    // se era gia' stanco quando e' entrato recupera la sua condizione d'ingresso piu' un buon 25%
    // v115: chi ha chiuso la partita sopra il 35% torna al 100%; sotto recupera a scalare dal 99% (al 35%) al 96% (a zero);
    // resta il -3% a partita dalla terza di fila (solo per chi parte titolare, come prima)
    const back = c => c >= 0.35 ? 1 : 0.96 + 0.03 * Math.max(0, c) / 0.35;
    // v117: -3% alla terza partita di fila da titolare, poi il contatore riparte da zero; chi entra dalla panchina o resta fuori lo azzera
    if (s._pl && s._sub) { s.c = clamp(back(s.c), 0, 1); s.streak = 0; }
    else if (s._pl) {
      s.streak = (s.streak || 0) + 1;
      const pen = s.streak >= 3 ? 0.03 : 0; if (pen) s.streak = 0;
      s.c = clamp(back(s.c) - pen, 0.3, 1);
    } else { s.c = 1; s.streak = 0; }
    s.f = clamp(s.f + (rnd() < 0.35 ? (rnd() < 0.5 ? -1 : 1) : 0) + (s._pl && rnd() < 0.15 ? 1 : 0), -2, 2);
  }
  for (const g of (mine && mine.goals) || []) { const s = L.ps[g.team][g.name]; if (s && rnd() < 0.6) s.f = clamp(s.f + 1, -2, 2); }
  { const st = standings(L), pos = st.findIndex(x => x.k === L.me) + 1; (L.hist = L.hist || []).push({ r: L.round + 1, res, pos, pts: (L.table[L.me] || {}).pts || 0 }); } // v110: storico giornata per giornata
  L.last = res; L.round++; save(L);
  return res;
}
// v93: salvataggi con nome, per riprendere il campionato da dove si era arrivati (anche piu' campionati diversi)
const SLOTS = 'spos_league_slots_v1';
const readSlots = () => { try { return JSON.parse(localStorage.getItem(SLOTS) || '{}'); } catch (e) { return {}; } };
export function saveAs(L, name) { const s = readSlots(); s[name] = { L, when: new Date().toISOString() }; try { localStorage.setItem(SLOTS, JSON.stringify(s)); return true; } catch (e) { return false; } }
export function slots() { const s = readSlots(); return Object.entries(s).map(([name, v]) => ({ name, when: v.when, me: v.L.me, round: v.L.round, total: v.L.rounds.length })).sort((a, b) => b.when.localeCompare(a.when)); }
export function loadSlot(name) { const s = readSlots(); if (!s[name]) return null; const L = upgrade(s[name].L); save(L); return L; }
export function deleteSlot(name) { const s = readSlots(); delete s[name]; try { localStorage.setItem(SLOTS, JSON.stringify(s)); } catch (e) {} }

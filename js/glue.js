// Super Peppe Old-school Soccer - demo per Wii. Motore e telecamere sono quelli del gioco; qui ci sono menu', comandi e disegno
'use strict';
let S = null, SIM = null, SIM5 = null, CAM = null, game = null;
const settings = Object.assign({ camera: 'swos', zoom: 1.2, spBehindTop: true, freezeTopDown: true, freezeBehind: false, freezeSide: true, freezeGk: true, freezeSet: true, camFreeze: true, camTrans: 'drone', platform: 'win', format: '16:9', scan: false, replay: true, rumble: true, music: true, level: 2, ref: 1, pitch: 0, t0: 0, t1: 1, away: false, tactic: null }, (() => { try { return JSON.parse(N.load() || '{}'); } catch (e) { return {}; } })());
if (N.wide === false && !settings.fmtSet) settings.format = '4:3';
const save = () => N.save(JSON.stringify(settings));
let VW = 854, VH = 480, GX0 = 0, GW = 854; // schermo virtuale; GW = larghezza del campo (4:3 con bande)
const wide = () => N.wide !== false;
function layout() { VW = wide() || screen ? 854 : 640; if (settings.format === '4:3' && wide() && !(screen && !game)) { GW = 640; GX0 = 107; } else { GW = VW; GX0 = 0; } N.layout(VW, GX0, GW, settings.scan ? 1 : 0); scrSet(); }
// dimensione schermo: differenze dalla misura base (686 punti su 720, quella della TV di Peppe): [larghezza, altezza, di lato, in verticale]
delete settings.area; const SCR0 = [0, 0, 0, 0];
function scrSet() { const Q = settings.scr || SCR0, b = wide() ? 686 : 640, w = b + Q[0], vi = Math.max(640, Math.min(720, w)); N.screen(vi - b, Q[2]); const m = Math.max(0, (vi - w) / 2 * 640 / vi), h = -Q[1] / 2; N.area(m, Math.max(0, h + Q[3]), m, Math.max(0, h - Q[3])); }
const YEL = 0xffe94aff, WHI = 0xffffffff, MUT = 0xb4c2aeff, PAN = 0x0c1c0fe4, CD = 0x24432aff, CD0 = 0x183019ff;
const PITCH = [['NORMALE', 'Normale', 'small'], ['GHIACCIATO', 'Ghiacciato', 'ghiac'], ['FANGOSO', 'Fangoso', 'fango'], ['BAGNATO', 'Bagnato', 'bagn'], ['MORBIDO', 'Morbido', 'small'], ['SECCO', 'Secco', 'secco'], ['DURO', 'Duro', 'secco'], ['LAVA', 'Apocalisse', 'lava'], ['SPAZIO', 'Spazio', 'spazio'], ['CALCETTO', 'Calcio a 5', 'c5']];
const CAMS = [['swos', "Dall'alto"], ['behind', 'Da dietro'], ['tvnear', 'Laterale stretta'], ['tvfar', 'Laterale larga']];
const LEV = ['MOLTO FACILE', 'FACILE', 'NORMALE', 'DIFFICILE', 'CAMPIONE'], REFS = ['INGLESE', 'NORMALE', 'SEVERO', 'CASUALE'];
const cap = s => s[0].toUpperCase() + s.slice(1).toLowerCase(), hex = c => ((c << 8) | 255) >>> 0;
const lumC = c => 0.3 * ((c >> 16) & 255) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255);
// ---------- comandi: bit 0 fuoco, 1 indietro, 2 pausa, 3 telecamera ----------
const P = { x: 0, y: 0, b: 0, pb: 0, dx: 0, dy: 0, rep: 0 };
function pads(x, y, b) { P.pb = P.b; P.b = b; P.x = x; P.y = y; const sx = Math.abs(x) > 0.5 ? Math.sign(x) : 0, sy = Math.abs(y) > 0.5 ? Math.sign(y) : 0; const ch = sx !== P.lx || sy !== P.ly; P.lx = sx; P.ly = sy;
  P.dx = P.dy = 0; if (sx || sy) { P.rep = ch ? 0 : P.rep + 1; if (P.rep === 0 || (P.rep > 24 && P.rep % 7 === 0)) { P.dx = sx; P.dy = sx ? 0 : sy; } } }
const hit = k => !!(P.b & (1 << k)) && !(P.pb & (1 << k));
// ---------- messaggi e suoni ----------
let msg = '', msgT = 0, msgC = WHI; const message = (t, d = 1.5, c) => { msg = t; msgT = d; msgC = c === 'yellow' ? YEL : c ? 0xff5a4aff : WHI; };
const later = []; const after = (t, f) => later.push([t, f]);
const snd = (n, v = 1, p = 1) => N.snd('s_' + n, v, p), crowd = (n, v = 0.8) => { if (!(S && S.C5)) N.crowd('c_' + n, v); };
const whistle = (k, d = 0) => d ? after(d, () => snd(k === 'long' ? 'wlong' : 'wshort', 0.8)) : snd(k === 'long' ? 'wlong' : 'wshort', 0.8);
const buzz = ms => { if (settings.rumble) N.rumble(ms); };
// ---------- partita ----------
let match = null, kits = [0, 2], gkc = [[0xe8c21e, 0x111111, 0xe8c21e], [0xff7f11, 0x111111, 0xff7f11]], envName = '', humanTac = false, ent = null, lastShot = -9, shake = 0, quakeT = 0, prevVy = 0, prevMode = '', excite = 0, recN = 0, replay = null, pendRep = -1, goalMsg = '', scorers = [], ftT = 0, holes = null;
const mkCam = S => { const src = N.src('cam_lift'); return new Function('THREE', 'S', 'settings', 'H', `const HW=S.PITCH.W/2,HL=S.PITCH.L/2,W=S.PITCH.W,L=S.PITCH.L; const game0=0; let replay=null; const trPenView=()=>false,isPhone=()=>false,soloFocus=b=>b,soloMe=()=>null,curStadium=()=>'small',matchMedia=()=>({matches:false}); const document={body:{classList:{contains:()=>false}}}; const renderer={domElement:{get clientWidth(){return H.w();},get clientHeight(){return 480;}}}; const touchK=1,radarOverlay=true,radarW=0,radarH=0,radarTop=480; let match=null; const orthoCam=new THREE.OrthographicCamera(-1,1,1,-1,1,400), tvCam=new THREE.PerspectiveCamera(30,1,0.5,1000); let camera=orthoCam; let xfadeSnap=false;`
  + src.replace(/\bgame\b(?!\s*:)/g, 'H.g') + `\nreturn { updateCamera, droneRender, get drone(){return drone;}, set drone(v){drone=v;}, camPose, get camera(){return camera;}, tvc, spc, camBehind, behindPlay, tvMode, snapOff(){spPrevOn=false;drone=null;tvc.bp=null;tvc.lk=null;spc.on=false;spc.cp=null;tvc.init=false;}, get fade(){return transFade;}, tvCam };`)(THREE, S, settings, { w: () => GW, get g() { return game; } }); };
let rs = (Date.now() ^ 0x5bd1e995) >>> 0 || 7; const rnd = () => { rs ^= rs << 13; rs >>>= 0; rs ^= rs >>> 17; rs ^= rs << 5; rs >>>= 0; return rs / 4294967296; };
function startMatch(noIntro) {
  const pt = PITCH[settings.pitch], c5 = pt[0] === 'CALCETTO'; const me = settings.t0, op = settings.t1; match = { me, op, c5 };
  if (c5) { if (!SIM5) { globalThis.SPOS_C5 = true; SIM5 = __mkSim(); } S = SIM5; } else { if (!SIM) { globalThis.SPOS_C5 = false; SIM = __mkSim(); } S = SIM; }
  S.setRandom(rnd); CAM = mkCam(S); settings.zoom = c5 ? 1.2 : 1.45;
  const td = [TEAMS[me], TEAMS[op]].map(t => JSON.parse(JSON.stringify(t))); humanTac = !!settings.tactic && !c5; td[0].players = squadOf(me, c5); if (c5) { td[0].c5tac = settings.c5tac; td[0].players = td[0].players.slice(0, 12); }
  game = S.createGame({ halfSeconds: settings.hs || 300, periods: 1, offside: false, bicycle: true, headerAftertouch: false, backpass: true, gkHoldLimit: true, stoppage: true, stoppageShow: true, injuries: true, fatigue: true, maxSubs: 5, refOn: !c5, difficulty: LEV[settings.level], referee: REFS[settings.ref], pitch: pt[0], tactics: [settings.tactic || '442', '442'], pkGuide: true, teamsData: td, cup: false, extraMode: 'none', humanTactic: humanTac, poolPhysics: true });
  const k = TEAMS[me].key + '|' + TEAMS[op].key, pr = META.pair[k + '|' + (settings.away ? 1 : 0)] || [0, 0]; kits = [me * 2 + (pr[0] ? 1 : 0), op * 2 + (pr[1] ? 1 : 0)]; gkc = META.pair[k + '|gk'] || gkc;
  if (pt[0] === 'LAVA') { const warm = c => { const r = (c >> 16) & 255; return c != null && r > 150 && r > ((c >> 8) & 255) * 1.5 && r > (c & 255) * 1.2; }, K = META.kit, hot = i => warm(K[i].shirt) || (K[i].stripes != null && warm(K[i].stripes)), av = i => { const k = K[i], a = k.shirt, b = k.stripes ?? a; return [16, 8, 0].map(h => (((a >> h) & 255) + ((b >> h) & 255)) / 2); }, sep = (a, b) => { const x = av(a), y = av(b); return Math.hypot(x[0] - y[0], (x[1] - y[1]) * 1.2, (x[2] - y[2]) * 0.8); }, lum = i => { const x = av(i); return 0.3 * x[0] + 0.59 * x[1] + 0.11 * x[2]; };
    if (hot(kits[0])) kits[0] ^= 1; if (hot(kits[1])) kits[1] ^= 1; if (sep(kits[0], kits[1]) < 95) kits[1] = [op * 2, op * 2 + 1, 12].find(i => !hot(i) && sep(kits[0], i) >= 95 && lum(i) > 45) ?? 12; }
  N.gk(gkc[0][0], gkc[0][1], gkc[0][2], gkc[1][0], gkc[1][1], gkc[1][2]);
  if (envName !== pt[2]) { envName = pt[2]; N.env(envName); }
  recN = 0; replay = null; pendRep = -1; scorers = []; ftT = 0; prevMode = ''; shake = quakeT = 0; lastShot = -9; later.length = 0; meteors.length = 0; smk.length = 0; sw = spit = null; goalRec = -1; hop = 1; N.clear(pt[0] === 'SPAZIO' ? 0x04050f : 0x3a5c2c); snapNext = true; for (const p of game.players) p._h = null;
  coachC = [0, 1].map(t => { const k = META.kit[kits[t]], m = k.stripes != null && lumC(k.shirt) < 60 ? k.stripes : k.shirt; let h = 7; for (const c of TEAMS[t ? op : me].key) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 3 === 0 ? 0xf4f4f4 : h % 4 === 0 ? m : [0x1f2d52, 0x3b3f47, 0x8f7150][(h >> 9) % 3]; });
  N.music(0); screen = null; layout(); if (noIntro || settings.foto) kickOff(); else startIntro();
}
function kickOff() { message(`${game.teams[0].name} - ${game.teams[1].name}`, 2.6); whistle('short', 0.4); hold = 0.35; snapNext = true; acc = 0; P.b |= 1; N.gc(); gcT = 0; }
// formazione scelta per ogni squadra: solo l'ordine dei 16 giocatori
const luKey = (id, c5) => TEAMS[id].key + (c5 ? '5' : '');
function squadIdx(id, c5) { const n = TEAMS[id].players.length, L = (settings.lu || {})[luKey(id, c5)]; return L && L.length === n && new Set(L).size === n && L.every(i => TEAMS[id].players[i]) && TEAMS[id].players[L[0]].role === 'GK' ? L.slice() : TEAMS[id].players.map((_, i) => i); }
const squadOf = (id, c5) => squadIdx(id, c5).map(i => JSON.parse(JSON.stringify(TEAMS[id].players[i])));
let coachC = [0x1f2d52, 0x3b3f47], act = null; // act: chi si muove a bordo campo (ingresso, panchina)
const T_ = t => t === 0 ? match.me : match.op;
function headOf(p) { if (p._h && p._hn === p.name) return p._h; const L = META.names[T_(p.team)]; let i = L.indexOf(p.name); if (i < 0) i = p.id % 11; p._hn = p.name; return (p._h = { i }); }
let snapNext = true, hold = 0; const meteors = [];
function events() { const g = game;
  for (const e of g.events) { const y = e.type;
    if (y === 'kick') { const k = e.kind; if (k === 'shot' || k === 'punt' || k === 'cross' || k === 'lob') snd('kick', k === 'shot' ? 0.95 : 0.75); else snd('pass', 0.7); if (k === 'shot') lastShot = g.time; }
    else if (y === 'header') snd('header'); else if (y === 'slide') { snd('slide', 0.7); const c = g.players[g.controlled]; if (c && c.state === 'slide') buzz(90); }
    else if (y === 'tackled') snd('tackle'); else if (y === 'dive') snd('dive', 0.7);
    else if (y === 'save') { snd(e.catch ? 'catch' : 'save'); if (g.time - lastShot < 2.5) crowd('uuh', 0.7); }
    else if (y === 'post' || y === 'bar') { snd('post'); crowd('uuh', 0.8); buzz(140); message(y === 'post' ? 'PALO!' : 'TRAVERSA!', 1); }
    else if (y === 'goal') { snd('net'); crowd(rnd() < 0.5 ? 'gol' : 'gol2', 1); excite = 1.2; const p = g.players[e.by], own = p && p.team !== e.team; message((own ? 'AUTOGOL!  ' : 'GOL!  ') + (p ? p.name : ''), 2.4, 'yellow'); whistle('short', 0.9); scorers.push([e.team, (p ? p.name : '') + (own ? ' (aut.)' : ''), S.matchMinute(g)]); goalRec = recN; if (settings.replay) pendRep = g.cfg.pitchType === 'SPAZIO' ? T1 + U_END + 0.8 : 1.9; if (g.cfg.pitchType === 'SPAZIO') snd('black'); }
    else if (y === 'foul') { crowd('fischi', 0.5); message(e.penalty ? 'RIGORE!' : 'FALLO!', 1.4); whistle('short'); }
    else if (y === 'card') { const p = g.players[e.player]; message((e.card === 'yellow' ? 'AMMONITO  ' : e.second ? 'SECONDO GIALLO · ESPULSO  ' : 'ESPULSO  ') + p.name, 2, e.card === 'yellow' ? 'yellow' : 'red'); if (e.card !== 'yellow') crowd('fischi', 0.6); }
    else if (y === 'out') { if (g.time - lastShot < 2 && Math.abs(g.ball.z) > S.PITCH.L / 2 - 1 && Math.abs(g.ball.x) < 14) crowd('uuh', 0.7); }
    else if (y === 'turnLoss') nota(`palla persa girando: ${g.players[e.id].name} (controllo ${g.players[e.id].sk.ctl})${e.id === g.controlled ? ' GUIDATO DA TE' : ''}`, g.players[e.id].team === 0);
    else if (y === 'kickInfo') { nota(`${e.kind} di ${g.players[e.id].name}, tasto ${e.holdT} s, velocita ${e.speed}, ${e.target != null || (g.passTo && g.passTo.from === e.id) ? 'verso ' + (g.players[e.target != null ? e.target : g.passTo.id] || {}).name : 'senza compagno'}, croce ${lastDir}`, e.human); }
    else if (y === 'tackled' || y === 'tackleWon') nota(y === 'tackled' ? 'contrasto subito o fatto' : 'palla presa in scivolata', true);
    else if (y === 'offside') { message('FUORIGIOCO!', 1.4); whistle('short'); }
    else if (y === 'bicycle') message('ROVESCIATA!', 1.2);
    else if (y === 'stoppage') { if (e.show) stopB = { n: e.minutes, t: 0 }; if (e.show) message(`RECUPERO  +${e.minutes}'`, 2.2, 'yellow'); }
    else if (y === 'injury') { const n = g.players[e.player].name; buzz(260); after(1.5, () => message((e.grave ? 'INFORTUNIO GRAVE · ' : 'INFORTUNATO  ') + n, 2)); }
    else if (y === 'injuredOut') { if (e.team === 0 || (g.players[e.player] && g.players[e.player].team === 0)) after(2, () => { if (game && !screen) openBench('inj'); }); }
    else if (y === 'sub') message(`CAMBIO ${g.teams[e.team].name}: ENTRA ${e.inName}`, 2.4);
    else if (y === 'gkDrop') message('IL PORTIERE METTE LA PALLA A TERRA', 1.4);
    else if (y === 'meteorS') { meteors.push({ x: e.x, z: e.z, T: e.T, t: 0, s: 1 }); snd('whoosh', 0.45); }
    else if (y === 'burn') { for (let i = 0; i < 4; i++) smoke(e.x, 0.2, e.z, 0.8); if (e.id === g.controlled) { snd('slide', 0.4); buzz(120); } }
    else if (y === 'meteor') { meteors.push({ x: e.x, z: e.z, T: e.T || 2, t: 0 }); snd('whoosh'); }
    else if (y === 'quake') { message('TERREMOTO!', 1.6, 'red'); snd('boom'); quakeT = 2.4; buzz(900); }
    else if (y === 'tornado') { message('ATTENZIONE: TORNADO!', 2); snd('wind', 0.7); }
    else if (y === 'twister') { if (e.ref) message("L'ARBITRO È FINITO NEL TORNADO!", 1.8); snd('whoosh', 0.8); if (e.ball || e.id === g.controlled) buzz(300); }
    else if (y === 'cfoul') { if (e.libero) message('TIRO LIBERO!', 2.2, 'yellow'); else if (e.n === 5) message(`QUINTO FALLO ${g.teams[e.team].name}: DAL PROSSIMO È TIRO LIBERO`, 2.8); }
    else if (y === 'fulltime') { crowd('fischi', 0.7); whistle('short'); whistle('short', 0.5); whistle('long', 1); message(`FINALE  ${g.teams[0].name} ${g.score[0]} - ${g.score[1]} ${g.teams[1].name}`, 9, 'yellow'); }
  } g.events.length = 0; }
// ---------- omini: 24 numeri ciascuno ----------
const F = new Float32Array(16 + 48 * 24); N.figs(F.buffer);
const ST = { run: 0, slide: 1, down: 2, dive: 3, header: 4, jhead: 4, dhead: 5, bike: 6 }, MO = { cheer: 1, sad: 2, kneel: 3 }, RK = { calm: 1, sad: 2, plead: 3, angry: 4, rage: 5 };
const vis = []; let lnz = [0, 0], thr = null;
function fig(n, type, tm, hd, kit, x, y, z, r, st, an, sp) { const o = 16 + n * 24; F.fill(0, o, o + 24); F[o] = type; F[o + 1] = tm; F[o + 2] = hd; F[o + 3] = kit; F[o + 4] = x; F[o + 5] = y; F[o + 6] = z; F[o + 7] = r; F[o + 8] = st; F[o + 9] = an; F[o + 10] = sp; F[o + 20] = -1; return o; }
const gest = (o, g) => { if (g) { F[o + 23] = g[0]; F[o + 15] = g[1] ?? 0; F[o + 16] = g[2] ?? 0; F[o + 12] = g[3] ?? 0; } };
let stopB = null, brd = null, brdT = -1, bar = null; const sm3 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
function buildFigs(dt) { const g = game, HW = S.PITCH.W / 2, HL = S.PITCH.L / 2; let n = 0; const now = g.time || 0;
  const thrower = g.mode === 'restart' && g.restart && g.restart.type === 'throw' && !S.C5 && g.restart.placed && !g.restart.walk ? g.restart.taker : -1; if (thrower >= 0) thr = { id: thrower, t: 0.38 }; else if (thr) { thr.t -= dt; if (thr.t <= 0) thr = null; }
  for (const p of g.players) { const i = p.id; const v = vis[i] || (vis[i] = { d: 0, l: 0 }); const show = !p.c5out && !(p.off && Math.abs(p.x) > HW + 4) && !(p.x < -(HW + 6.2));
    const att = g.teams[p.team].attack, gk = p.role === 'GK', diving = gk && (p.state === 'dive' || (p.state === 'down' && p.afterDive)), dsx = diving ? (p.diveDir || Math.sign(p.fx) || 1) : 0;
    v.d += ((diving ? -dsx * 1.5 : 0) - v.d) * Math.min(1, dt * 18); v.l += ((gk && !diving && p.lean ? p.lean : 0) - v.l) * Math.min(1, dt * 9);
    const o = fig(i, show ? (gk ? 2 : 1) : 0, T_(p.team), headOf(p).i, gk ? 100 + p.team : kits[p.team], p.x + v.d + v.l * 0.09, p.ty || 0, p.z, diving ? Math.atan2(0, att) : Math.atan2(p.fx, p.fz), diving ? 3 : ST[p.state] || 0, p.anim || 0, Math.hypot(p.vx, p.vz));
    F[o + 11] = -v.l * att; F[o + 12] = diving ? -dsx * att : -Math.sign(p.vx * att || 1); F[o + 13] = p.burn > 0 && !p.mood ? 1 : MO[p.mood] || 0;
    F[o + 14] = (!diving && g.gkHold && g.gkHold.id === i ? 1 : 0) | (p.five === 'H' ? 32 : p.five === 'S' ? 64 : 0) | (i === thrower || (thr && thr.id === i) ? 2 : 0); F[o + 15] = i === thrower ? 1 : 0.001; F[o + 16] = p.hT || 0; F[o + 17] = i * 1.3;
    if (p.react) { F[o + 18] = RK[p.react.k] || 0; F[o + 19] = p.react.t; } if (p.state === 'down' && p.hurt > 0) F[o + 20] = 1; F[o + 21] = p.num || 0; }
  n = g.players.length;
  const f = g.fref, r = g.ref || (g.bref ? { ...g.bref, state: g.bref.state === 'wait' || g.bref.state === 'pick' ? 'stand' : 'walk' } : f && !g.so && g.mode !== 'fulltime' && f.x > -(HW + 6.2) ? { ...f, state: f.v > 0.4 ? 'walk' : 'stand', field: true } : null);
  { const show = !!r, wk = r && r.state !== 'show' && r.state !== 'stand' && !r.still; const c = CAM.camera.position; const o = fig(n, show ? 3 : 0, 0, 0, 200, r ? r.x : 0, r ? r.ty || 0 : 0, r ? r.z : 0, r ? r.state === 'show' ? Math.atan2(c.x - r.x, c.z - r.z) : Math.atan2(r.fx, r.fz) : 0, r && (r.tw || r.down > 0) ? 2 : 0, now * 6.25, wk ? (r.field && r.v != null ? Math.max(2, r.v) : 6) : 0);
    if (r && r.state === 'show') { F[o + 14] = 16; F[o + 22] = r.card === 'yellow' || (r.card === 'red2' && r.t < 1.35) ? 1 : 2; } } n++;
  if (!S.C5) for (const s of [0, 1]) { const x = s ? HW + 1.2 : -(HW + 1.2); let tz = g.ball.z; tz = s ? Math.max(0, Math.min(HL, tz)) : Math.min(0, Math.max(-HL, tz)); const d = tz - lnz[s], v = Math.max(-6, Math.min(6, d * 2)); lnz[s] += v * dt; fig(n++, 3, 0, 1, 200, x, 0, lnz[s], Math.abs(v) > 0.6 ? (v > 0 ? 0 : Math.PI) : s ? -Math.PI / 2 : Math.PI / 2, 0, now * 9 + s, Math.abs(v)); }
  // panchine
  for (const t of [0, 1]) { const B = g.bench[t], z0 = S.BENCH.z[t], c = Math.min(B.length, 5); for (let i = 0; i < c; i++) { const b = B[i]; if (b.used) continue; let h = b._h; if (h == null) { h = META.names[T_(t)].indexOf(b.name); b._h = h < 0 ? 11 + i : h; h = b._h; } const a = act && act['b' + t + i], o = fig(n++, b.role === 'GK' ? 2 : 1, T_(t), h, b.role === 'GK' ? 100 + t : kits[t], a ? a.x : S.BENCH.x - 0.55, a && a.y || 0, a ? a.z : z0 + (i - 2) * 1.35, a ? Math.atan2(a.fx, a.fz) : Math.PI / 2, 0, a ? a.an : 0, a ? a.sp : 0); if (a) gest(o, a.g); else F[o + 14] = 4; F[o + 21] = b.num || 0; }
    { const a = act && act['c' + t], o = fig(n++, 3, 0, 0, 201, a ? a.x : S.BENCH.x + 1.3, 0, a ? a.z : z0 + (t ? -4.6 : 4.6), a ? Math.atan2(a.fx, a.fz) : Math.PI / 2, 0, a ? a.an : 0, a ? a.sp : 0); F[o + 22] = coachC[t]; gest(o, a && a.g || [8]); } }
  { // v178: il quarto uomo alza la lavagnetta: una coppia alla volta, poi la abbassa, cambia i numeri e la rialza
    const sb = g.subBoard, PB = 1.5; brd = null; if (!sb) brdT = -1; else brdT = brdT < 0 ? 0 : brdT + dt; if (stopB) { stopB.t += dt; if (stopB.t > 4.5) stopB = null; }
    if (sb && sb.pairs.length) { const nP = sb.pairs.length, bi = nP > 1 ? Math.floor(brdT / PB) % nP : 0, q = brdT - Math.floor(brdT / PB) * PB; brd = { o: sb.pairs[bi][0], i: sb.pairs[bi][1], l: nP > 1 ? sm3(q / 0.25) * (1 - sm3((q - PB + 0.25) / 0.25)) : sm3(brdT / 0.3) }; } else if (stopB) brd = { s: stopB.n, l: sm3(stopB.t / 0.3) };
    if (!S.C5) { const a = brd ? null : act && act.q, o = fig(n++, 3, 0, 0, 200, a ? a.x : -HW - 1.9, 0, a ? a.z : 0, a ? Math.atan2(a.fx, a.fz) : Math.PI / 2, 0, a ? a.an : 0, a ? a.sp : 0); gest(o, brd ? [14, Math.max(0.001, brd.l)] : a && a.g || [8]); } else brd = null; }
  { // v178: barella: si accosta, scende a terra, i barellieri si abbassano, il giocatore ci passa sopra e si rialzano insieme
    const B = g.stretcher, v = B && g.players[B.id]; bar = null; if (v) { const sc = 1.12, t = B.t, T1 = B.T1 || 1e9, T2 = B.T2 || 1e9, T3 = B.T3 || 1e9, lie = B.lie ?? (B.lie = v.fx || v.fz ? Math.atan2(v.fx, v.fz) : 0), out = -Math.PI / 2, cl = (a, b, x) => sm3((x - a) / (b - a)), turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
      const vx = B.vx ?? v.x, vz = B.vz ?? v.z, HB = 0.98 * sc, side = Math.cos(lie) > 0 ? -1 : 1, bx = vx - Math.sin(lie) * HB, bz = vz - Math.cos(lie) * HB, PX = bx + Math.cos(lie) * side * 0.95 * sc, PZ = bz - Math.sin(lie) * side * 0.95 * sc, u = (t - T1) / (T2 - T1), down = t < T1 ? 0 : cl(0, 0.27, u) * (1 - cl(0.68, 1, u)), on1 = t < T1 ? 0 : cl(0.3, 0.62, u), carry = t >= T2, go = carry ? (t - T2) / (T3 - T2) : 0;
      const a0 = Math.atan2(PX - B.sx, PZ - B.sz), flip = Math.cos(lie - a0) < 0 ? Math.PI : 0, ang = t < T1 ? turn(a0, lie + flip, cl(T1 - 1.1, T1 - 0.45, t)) : turn(lie, Math.cos(lie - out) < 0 ? out + Math.PI : out, cl(0, 0.8, t - T2)) + flip, TA = T1 - 0.45, k0 = Math.min(1, t / TA), sl = 1.25 * sc * (1 - cl(TA, T1, t)), QX = PX + Math.cos(lie) * side * sl, QZ = PZ - Math.sin(lie) * side * sl;
      const cx = t < T1 ? B.sx + (QX - B.sx) * k0 : PX + (-HW - 2.5 - PX) * go, cz = t < T1 ? B.sz + (QZ - B.sz) * k0 : PZ + (B.sz - PZ) * go, low = 0.5 * down, mv = t < T1 || carry; bar = [cx, -low * sc, cz, ang];
      for (const i of [0, 1]) { const d = (i ? -1 : 1) * 1.75 * sc, o = fig(n++, 3, 0, 0, 201, cx + Math.sin(ang) * d, 0, cz + Math.cos(ang) * d, mv ? (carry ? Math.atan2(-HW - 2.5 - PX, B.sz - PZ) : a0) : ang + (i ? 0 : Math.PI), 0, now * 7 + i, mv ? 3.5 : 0); F[o + 22] = 0xf4f4f4; F[o + 17] = 1; gest(o, [13, down]); }
      if (t >= T1) { const la = ang - flip, qx = bx + (cx - bx) * on1, qz = bz + (cz - bz) * on1, o = 16 + B.id * 24; F[o + 4] = qx + Math.sin(la) * HB; F[o + 5] = Math.max(0, 0.36 - low) * sc * on1 + Math.sin(Math.PI * on1) * 0.12 * sc; F[o + 6] = qz + Math.cos(la) * HB; F[o + 7] = la; } } else for (const i of [0, 1]) fig(n++, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0); }
  // v178: chi esce saluta il compagno e va verso gli spogliatoi
  for (const L of g.leavers || []) { if (n >= 48) break; const sq = g.subSeq, mv = Math.hypot(L.tx - L.x, L.tz - L.z) > 0.25 && !(sq && L.stage === 'line' && sq.phase === 'five'), gk = L.role === 'GK', h = META.names[T_(L.team)].indexOf(L.name), o = fig(n++, gk ? 2 : 1, T_(L.team), h < 0 ? 11 : h, gk ? 100 + L.team : kits[L.team], L.x, 0, L.z, Math.atan2(L.fx, L.fz), 0, L.anim, mv ? (L.style === 'angry' ? 5.2 : 4.2) : 0);
    F[o + 21] = L.num || 0; F[o + 17] = L.k; F[o + 14] = L.five === 'H' ? 32 : L.five === 'S' ? 64 : 0; if (L.style === 'angry' && mv) F[o + 13] = 2; if (L.style === 'clap' && (L.five === 'C' || (mv && !L.stage))) gest(o, [15, 0, now + L.k]); }
  F[0] = n; const b = S.shownBall(g); F[1] = b.x; F[2] = b.y; F[3] = b.z; F[4] = b.vx; F[5] = b.vz; F[6] = 1;
  if (g.mode === 'restart' && g.restart.type === 'throw' && !S.C5) { const k = g.players[g.restart.taker]; F[1] = k.x - k.fx * 0.13; F[2] = 2.25; F[3] = k.z - k.fz * 0.13; }
  if (g.gkHold && g.players[g.gkHold.id]) { const k = g.players[g.gkHold.id]; F[1] = k.x + k.fx * 0.34; F[2] = 1.05; F[3] = k.z + k.fz * 0.34; }
  const cp = g.players[g.controlled]; F[7] = cp && g.mode !== 'fulltime' ? 1 : 0; if (cp) { F[8] = cp.x; F[9] = cp.z; const en = cp.en ?? 1; F[10] = en; }
}
// ---------- quadro della partita ----------
function setCam(c, sh) { const e = c.projectionMatrix.elements, p = c.position, q = c.quaternion; N.cam(e[0], e[5], c.near, c.far, -e[11], e[15], p.x + (sh ? (rnd() - 0.5) * sh : 0), p.y + (sh ? (rnd() - 0.5) * sh : 0), p.z, q.x, q.y, q.z, q.w); }
// ---------- Spazio: buchi neri, spaghettificazione e buco bianco (come space.js) ----------
const T1 = 0.45, UT = [0]; { let u = 0; while (u < 1) { const sl = Math.min(1, Math.max(0, (u - 0.58) / 0.12)); u = Math.min(1, u + 0.42 / 120 * ((1 + u * 1.2) * (1 - sl) + 0.45 * sl)); UT.push(u); } }
const U_END = (UT.length - 1) / 120, uAt = t => { if (t <= 0) return 0; const k = t * 120, i = Math.floor(k); return i >= UT.length - 1 ? 1 : UT[i] + (UT[i + 1] - UT[i]) * (k - i); };
let hop = 1, hsc = [1, 1], sw = null, spit = null, goalRec = -1, swL = null, stT = 0; const rgb = (r, g, b) => (Math.round(Math.min(1, r) * 255) << 16) | (Math.round(Math.min(1, g) * 255) << 8) | Math.round(Math.min(1, b) * 255);
const spaceOn = () => game && game.cfg.pitchType === 'SPAZIO';
function spaceTick(dt) { // prima di disegnare gli omini: decide dov'e' la palla
  const g = game, HL = S.PITCH.L / 2; stT += dt; hsc = [1, 1]; swL = null; const b = g.ball;
  const see = replay ? replay.i < goalRec && Math.abs(F[3]) > HL - 20 && Math.abs(F[1]) < 16 : g.mode !== 'goal' && (CAM.camBehind() || (Math.abs(b.z) > HL - 20 && Math.abs(b.x) < 16)); hop += ((see ? 0.18 : 1) - hop) * Math.min(1, dt * 6);
  if (replay) { const t = (replay.i - goalRec) / 60; if (sw && goalRec >= 0 && t >= 0) { swL = { ...sw, t }; F[6] = 0; } return; }
  if (g.mode === 'goal') { if (!sw || sw.n !== scorers.length) { sw = { x: F[1], y: Math.max(0.2, F[2]), z: F[3], s: Math.sign(b.z) || 1, t: 0, n: scorers.length }; } sw.t += dt; swL = sw; F[6] = 0; spit = { p: true, t: 0 }; return; }
  if (spit && g.mode === 'restart' && g.restart && g.restart.type === 'kickoff') { if (spit.p) { spit.p = false; spit.t = 0; } spit.t += dt; spit.k = Math.min(1, spit.t / 1.1); F[2] += Math.sin(spit.k * Math.PI) * 4.2; if (spit.k < 0.7) F[6] = 0; if (spit.k >= 1) spit = null; } else if (spit && g.mode === 'play') spit = null; }
const smk = []; function smoke(x, y, z, k) { if (smk.length > 50) smk.shift(); smk.push([x + (rnd() - 0.5) * 0.3, y, z + (rnd() - 0.5) * 0.3, 0, k]); }
function smokeDraw(dt) { const g = game; if (dt) { for (const p of g.players) if (p.burn > 0 && !p.off && rnd() < dt * 12) smoke(p.x, 0.2, p.z, 0.8); if (g.fref && g.fref.burn > 0 && rnd() < dt * 12) smoke(g.fref.x, 0.2, g.fref.z, 0.8); if (g.bHot > 0 && rnd() < dt * 22 * Math.min(1, g.bHot)) smoke(g.ball.x, g.ball.y + 0.25, g.ball.z, 0.7); }
  for (let i = smk.length - 1; i >= 0; i--) { const q = smk[i]; q[3] += dt; q[1] += dt * 1.5; const k = q[3] / 1.1; if (k >= 1) { smk.splice(i, 1); continue; } N.bill('luce', q[0], q[1], q[2], (0.35 + k * 0.9) * q[4], 0.95 * (1 - k), 0xd8d2ca); } }
function holesDraw() { const HL = S.PITCH.L / 2, hy = S.PITCH.goalH * 0.5, t = stT, c = CAM.camera.position, cp = replay ? replay.cam.position : c;
  if (swL) { const e = Math.max(0, swL.t - T1 - U_END); if (e > 0 && e < 0.7) hsc[swL.s < 0 ? 0 : 1] = 1 + 0.35 * Math.sin(e / 0.7 * Math.PI * 2) * (1 - e / 0.7); }
  for (const s of cp.z > 0 ? [-1, 1] : [1, -1]) { const z = s * (HL + 1.25), k = hsc[s < 0 ? 0 : 1], dop = (0.25 + 0.75 * hop) * 0.62, tl = Math.PI / 2 - 0.35 * s, f = Math.cos(tl) * (cp.y - hy) + Math.sin(tl) * (cp.z - z) > 0 ? 1 : -1;
    N.bill('luce', 0, hy, z, 3.25 * k, (0.5 + Math.sin(t * 3 + s) * 0.1) * (0.2 + 0.8 * hop), rgb(1, 0.6, 0.25), 2); N.plane('disco', 0, hy, z, 3 * k, tl, t * 1.6, dop, 0xffffff, 2, 1, -f);
    N.bill('tondo', 0, hy, z, 1.17 * k, hop, 0); N.plane('anello', 0, hy, z, 2.2 * k, 0, -t * 0.9, dop, rgb(0.75, 0.5, 1), 2, 1, 0); N.plane('disco', 0, hy, z, 3 * k, tl, t * 1.6, dop, 0xffffff, 2, 1, f); }
  const w = 2.4 * (1 + Math.sin(t * 2.2) * 0.08) * (spit && !spit.p ? 1 + (1 - spit.k) * 1.5 : 1); N.plane('luce', 0, 0.03, 0, w, -Math.PI / 2, 0, 0.9, 0xffffff, 2, 0, 0); N.plane('anello', 0, 0.03, 0, 1.9, -Math.PI / 2, t * 0.8, 0.8, rgb(0.7, 0.92, 1), 2, 0, 0); if (spit && !spit.p) N.plane('anello', 0, 0.05, 0, 1.2 * (1 + spit.k * 9), -Math.PI / 2, 0, Math.max(0, 1 - spit.k * 1.4), 0xd8f4ff, 2, 0, 0); }
function ballFx() { // dopo gli omini: palla che si allunga, scia, lampo
  if (spit && !spit.p && spit.k < 0.7 && !replay) { const th = Math.max(0, 1 - spit.k / 0.75) ** 1.5, ln = 0.18 * (1 + th * 9), r = 0.18 * (1 - 0.82 * th) + 0.02; for (let i = 0; i < 14; i++) N.bill('tondo', F[1], F[2] + 0.18 + (i / 13 * 2 - 0.2) * ln, F[3], r, 1, 0xffffff); }
  if (!swL) return; const v = swL, HL = S.PITCH.L / 2, hy = S.PITCH.goalH * 0.5, hz = v.s * (HL + 1.25), R0 = 4.6, tilt = -0.35 * v.s, u = uAt(v.t - T1), e = Math.max(0, v.t - T1 - U_END);
  const at = u => { const a = u * 8 * Math.PI, f = u > 0.94 ? Math.max(0, (1 - u) / 0.06) : 1, q = (1 - Math.min(1, u / 0.94)) ** 0.85, r = (1.4 + (R0 - 1.4) * q) * f, rz = (1.32 + 0.65 * q) * f; return [Math.cos(a) * r, hy + Math.max(-0.95, Math.sin(a) * r * Math.sin(tilt) * 0.6), hz + Math.sin(a) * rz * Math.cos(tilt), r]; };
  if (v.t < T1) { const k = v.t / T1, p = at(0); N.bill('tondo', v.x + (p[0] - v.x) * k, v.y + (p[1] - v.y) * k, v.z + (p[2] - v.z) * k, 0.19, 1, 0xffffff); return; }
  if (u < 1) { const thin = Math.max(0.14, 1 - u * 0.82), len = 0.05 + u * 0.13; for (let i = 35; i >= 0; i--) { const f = i / 36, q = at(Math.max(0, u - f * len)), z = 0.36 * (1 - f) * (0.45 + thin * 0.55); N.bill('luce', q[0], q[1], q[2], z, 1 - f, rgb(1 - f * 0.1, (1 - f) ** 1.2 * 0.8 + 0.1, (1 - f) ** 3), 2); }
    const L = 0.18 * thin * 1.4 * (1 + u * 6), r = 0.19 * thin + 0.015, du = 2 * L / Math.max(0.6, at(u)[3]) / (8 * Math.PI); for (let i = 0; i < 14; i++) { const q = at(Math.max(0, u - du * i / 13)); N.bill('tondo', q[0], q[1], q[2], r, 1, 0xffffff); } }
  else if (e < 0.7) { const k = e / 0.7, z = hz - v.s * 1.3; N.bill('luce', 0, hy, z, (3 + 9 * Math.min(1, e / 0.18)) / 2, Math.max(0, 1 - e / 0.45), rgb(1, 0.98, 0.92), 2, 0); N.plane('anello', 0, hy, z, 1.25 * (1 + k * 6), -Math.PI / 4, 0, (1 - k) * 0.9, rgb(1, 0.8, 0.5), 2, 0, 0); } }
function world() { // cose che si muovono sul campo
  const g = game; N.env0(g.time || 0);
  if (g.pools) for (const p of g.pools) N.decal(p.lava ? 'pool_lava' : 'pool_acqua', p.x, 0.02, p.z, p.r * (p.ax || 1), p.r, p.rot || 0, p.lava ? (p.t != null ? Math.min(1, Math.max(0, (40 - p.t) / 8)) : 1) : 0.75);
  if (g.cfg.pitchType === 'SPAZIO') holesDraw();
  for (const m of meteors) { const k = Math.min(1, m.t / m.T); if (k < 1) N.bill('fuoco', m.x + (1 - k) * 22, (1 - k) * 34 + 0.6, m.z - (1 - k) * 12, m.s ? 1.5 : 3.2, 1); else { const j = (m.t - m.T) / 0.9, q = m.s ? 0.4 : 1; if (j < 1) N.decal('fuoco', m.x, 0.05, m.z, (2 + j * 7) * q, (2 + j * 7) * q, 0, 1 - j); } } }
// v174: il tornado e' fatto di sbuffi sempre rivolti alla telecamera (gli anelli piatti da dietro la porta sparivano)
function tornadoDraw() { const T = game.tornado; if (T) N.twist(T.x, T.z, game.time || 0, Math.min(1, T.t / 1.5)); }
function crewDraw() { if (bar) N.barella(bar[0], bar[1], bar[2], bar[3]); if (brd) N.tabella(-S.PITCH.W / 2 - 1.5 + 0.28 * (1 - brd.l), (1.05 + 1.33 * brd.l) * 1.12, 0, brd.o || 0, brd.i || 0, brd.s || 0); }
// riquadro del cambio, come nel gioco: la stessa scena vista da vicino, con chi esce e chi entra
const icam = new THREE.PerspectiveCamera(34, 1.6, 0.3, 400);
function cutDraw() { const g = game, sq = g.subSeq, L = sq ? sq.list : []; if (!L.length || (sq.T || 0) < 0.6) return; const n = L.length, w = 400, h = 250, x = GX0 + GW / 2 - w / 2, y = 50, sc = 1.12, sp = (n - 1) * S.SUB_GAP, lx = S.SUB_LINE.x, H = 8 + n * 20; N.rect(x - 4, y - 4, w + 8, h + H + 8, YEL);
  N.inset(x, y, w, h); icam.position.set(lx + (5.2 + sp * 0.9) * sc, (1.55 + sp * 0.12) * sc, 0.4); icam.lookAt(lx - 0.5, 1.15 * sc, 0); setCam(icam, 0); N.outline(1); const o7 = F[7]; F[7] = 0; N.world(0); N.people(1); crewDraw(); F[7] = o7; N.inset(0, 0, 0, 0);
  N.rect(x, y + h, w, H, 0x111111ff); L.forEach((o, i) => { N.text(`<  ${o.outNum} ${o.outName}`, x + 10, y + h + 4 + i * 20, 15, 0xff5050ff, 0); N.text(`${o.inNum} ${o.inName}  >`, x + w - 10, y + h + 4 + i * 20, 15, 0x50ff80ff, 2); }); }
const WXK = { BAGNATO: 1, FANGOSO: 2, GHIACCIATO: 3 }, meteoDraw = dt => { const k = game && WXK[game.cfg.pitchType]; if (k) N.meteo(k, dt); };
function drawGame(dt, paused) { const g = game; let c;
  if (replay) c = replay.cam; else { let tg = S.shownBall(g); if (g.mode === 'goal' && g.hero != null && g.modeT > 0.8) { const h = g.players[g.hero]; tg = { x: h.x, y: 0, z: h.z, vx: 0, vz: 0 }; }
    if (g.mode === 'fulltime') { const k = Math.min(1, g.modeT / 3); tg = { x: -S.PITCH.W * 0.2 * k, y: 0, z: g.ball.z * (1 - k), vx: 0, vz: 0 }; }
    const fl = fade(); CAM.updateCamera(paused ? 0 : dt, snapNext || fl > 0.95, tg); if (snapNext) { snapNext = false; CAM.drone = null; } c = CAM.droneRender(paused ? 0 : dt); }
  shake *= Math.exp(-6 * dt); if (quakeT > 0 && !paused) { quakeT -= dt; shake = Math.max(shake, 0.9 * Math.min(1, quakeT)); }
  setCam(c, shake > 0.01 ? shake : 0); N.outline(CAM.camBehind() || replay ? 0 : 1); if (!replay) buildFigs(paused ? 0 : dt); if (spaceOn()) spaceTick(paused ? 0 : dt); N.world(paused ? 0 : dt); world(); N.people(replay ? 1 : 0); if (!replay) { crewDraw(); tornadoDraw(); } if (spaceOn()) ballFx(); if (g.cfg.pitchType === 'LAVA' && !replay) smokeDraw(paused ? 0 : dt);
  meteoDraw(paused ? 0 : dt);
  if (!replay) { const f = Math.max(fade(), CAM.fade); if (f > 0.003) N.rect(GX0, 0, GW, 480, Math.round(f * 255)); } }
function fade() { const g = game, r = g.restart; if (g.mode !== 'restart' || !r || !r.fade) return 0; const t = g.modeT, Q = S.FADE; if (t < Q.start || t >= Q.end) return 0; if (t < Q.black) return (t - Q.start) / (Q.black - Q.start); if (t < Q.hold) return 1; return 1 - (t - Q.hold) / (Q.end - Q.hold); }
function hud() { const g = game, x = GX0 + 24, w = N.tw(`${g.teams[0].name} ${g.score[0]} - ${g.score[1]} ${g.teams[1].name}`, 17); const cp = g.players[g.controlled];
  N.rect(x - 8, 18, Math.max(190, w + 20), S.C5 ? 78 : 62, 0x00000080); if (cp) N.text(`${cp.num} ${cp.name.toUpperCase()}`, x, 21, 13, WHI, 0);
  N.text(`${S.matchClockText(g)}'` + (g.extra != null && S.matchClockText(g).includes('+') ? `  RECUPERO +${g.extra}'` : ''), x, 36, 19, WHI, 0);
  const tc = t => { const k = META.kit[kits[t]]; let c = k.stripes != null && lumC(k.shirt) < 60 ? k.stripes : k.shirt; return lumC(c) < 90 ? (lumC(k.shorts) > 120 ? hex(k.shorts) : 0xd8d8d8ff) : hex(c); };
  let q = x; const put = (s, c) => { N.text(s, q, 58, 17, c, 0); q += N.tw(s, 17); }; put(`${g.teams[0].name} ${g.score[0]}`, tc(0)); put(' - ', WHI); put(`${g.score[1]} ${g.teams[1].name}`, tc(1));
  if (S.C5) N.text(`FALLI ${g.cf ? g.cf.n[0] : 0} - ${g.cf ? g.cf.n[1] : 0}`, x, 78, 12, MUT, 0);
  // radar
  { const back = CAM.tvMode() && (CAM.camBehind() || CAM.behindPlay()), side = CAM.tvMode() && !back; const L = S.PITCH.L, W = S.PITCH.W, a = back ? (CAM.camBehind() ? Math.sign(CAM.spc.gz) || 1 : g.teams[0].attack) : -1; const s = (S.C5 ? 2.5 : 1.12) * (side ? 0.95 : 1), rw = (side ? L : W) * s, rh = (side ? W : L) * s, rx = GX0 + GW - 24 - rw, ry = CAM.tvMode() ? 480 - 22 - rh : 24;
    N.rect(rx - 4, ry - 4, rw + 8, rh + 8, 0x0a1e0ca0); const X = (px, pz) => side ? [rx + rw / 2 - pz * s, ry + rh / 2 + px * s] : a > 0 ? [rx + rw / 2 - px * s, ry + rh / 2 - pz * s] : [rx + rw / 2 + px * s, ry + rh / 2 + pz * s];
    N.frame(rx, ry, rw, rh, 0xffffff90); if (side) N.rect(rx + rw / 2 - 0.5, ry, 1, rh, 0xffffff90); else N.rect(rx, ry + rh / 2 - 0.5, rw, 1, 0xffffff90);
    const cr = t => { const k = META.kit[kits[t]], c = k.stripes != null && lumC(k.shirt) < 60 ? k.stripes : k.shirt; return lumC(c) < 50 ? 0x9a9a9aff : hex(c); }, c0 = cr(0), c1 = cr(1);
    if (g.tornado) { const T = g.tornado, hw = S.PITCH.W / 2, hl = S.PITCH.L / 2, [u, v] = X(Math.max(-hw, Math.min(hw, T.x)), Math.max(-hl, Math.min(hl, T.z))), a0 = (g.time || 0) * 7; N.disc(u, v, 10, 0x00000070); for (const s of [0, Math.PI]) for (let i = 0; i < 9; i++) { const a = a0 + s + i * 0.5, r = 0.6 + i * 1.05; N.disc(u + Math.cos(a) * r, v + Math.sin(a) * r, 1.3, 0x7fe9ffff); } } // tornado nel radar
    for (const p of g.players) { if (p.off || p.c5out) continue; const [u, v] = X(p.x, p.z); if (p.id === g.controlled) N.disc(u, v, 4.2, WHI); N.disc(u, v, 2.8, p.team ? c1 : c0); } const [u, v] = X(g.ball.x, g.ball.z); N.disc(u, v, 2.2, 0xffff30ff); }
  if (msgT > 0) { const z = 24, tw = N.tw(msg, z); N.rect(GX0 + GW / 2 - tw / 2 - 14, 104, tw + 28, 38, 0x000000a8); N.text(msg, GX0 + GW / 2, 109, z, msgC, 1); } }
// ---------- replay del gol ----------
function startReplay() { const n = Math.min(recN, spaceOn() ? 520 : 360); if (n < 90) return; replay = { i: recN - n, end: recN - 1, cam: new THREE.PerspectiveCamera(30, GW / 480, 0.5, 1000), t: 0, k: Math.floor(rnd() * 3) }; replay.px = null; }
function tickReplay(dt) { const R = replay; R.t += dt; const slow = spaceOn() ? (R.i > goalRec - 50 && R.i < goalRec + 12 ? 0.45 : 1) : R.end - R.i < 110 ? 0.45 : 1; R.i += dt * 60 * slow; if (R.i >= R.end || (R.t > 0.4 && (hit(0) || hit(2)))) { replay = null; snapNext = true; game.events.length = 0; P.b |= 1; hold = 0.15; return; }
  N.recGet(Math.floor(R.i)); const x = F[1], z = F[3], s = Math.sign(game.kickGoal || F[11] || z) || 1, HL = S.PITCH.L / 2, HW = S.PITCH.W / 2, c = R.cam; if (!R.px) R.px = new THREE.Vector3(x, 0, z); R.px.lerp(new THREE.Vector3(x, F[2] * 0.5, z), Math.min(1, dt * 6)); const p = R.px;
  c.aspect = GW / 480; if (R.k === 0) { c.fov = 24; c.position.set(HW + 26, 14, p.z * 0.8); } else if (R.k === 1) { c.fov = 34; c.position.set(p.x * 0.3 + 5, 7, Math.sign(p.z || 1) * (HL + 13)); } else { c.fov = 36; c.position.set(p.x * 0.6, 8.5, p.z - Math.sign(p.z || 1) * 19); }
  if (spaceOn() && goalRec >= 0) { const k = Math.min(1, Math.max(0, (R.i - goalRec) / 25)); c.fov *= 1 - 0.38 * k * k * (3 - 2 * k); } // piu' vicino mentre il buco nero mangia la palla
  c.updateProjectionMatrix(); c.lookAt(p.x, 1 + p.y, p.z); }
function hudReplay() { N.rect(GX0 + 24, 22, 118, 32, 0x000000a0); N.disc(GX0 + 42, 38, 6, 0xff3030ff); N.text('REPLAY', GX0 + 56, 25, 20, WHI, 0); N.text('Fuoco per saltare', GX0 + GW - 26, 446, 14, 0xffffffc0, 2); }
// due colpetti di lato a palla ferma: panchina (come nel gioco)
let tapT = 0, tapPrev = 0, taps = [];
function benchTaps(dt) { const g = game; tapT += dt; const sx = Math.abs(P.x) > 0.5 && Math.abs(P.x) > Math.abs(P.y) ? Math.sign(P.x) : 0, edge = sx && sx !== tapPrev; tapPrev = sx; if (!['restart', 'goal', 'foul', 'card'].includes(g.mode) || (g.restart && g.mode === 'restart' && g.restart.type === 'penalty')) { taps = []; return false; } if (!edge) return false;
  const r = g.restart, tk = r && r.taker >= 0 ? g.players[r.taker] : null; taps = taps.filter(q => tapT - q.t < 0.42 && q.sx === sx); taps.push({ t: tapT, sx, aim: r ? { fx: r.fx, fz: r.fz, pfx: tk && tk.fx, pfz: tk && tk.fz } : null });
  if (taps.length < 2) return false; const a = taps[0].aim; taps = []; if (a && r) { r.fx = a.fx; r.fz = a.fz; if (tk && a.pfx != null) { tk.fx = a.pfx; tk.fz = a.pfz; } } return true; }
// ---------- giro della partita ----------
let acc = 0, slowSteps = 0, two = 0, tryT = 0, tryN = 0, gcT = 0, batT = 0, batL = -1, batW = 0, gapS = 0;
// registro della palla: si tiene in memoria e si scrive sulla scheda solo in pausa o a fine tempo
let lastDir = '0,0', dirs = [], notes = [];
function nota(s, mine) { if (!mine || !game) return; const t = game.time || 0; notes.push(`${t.toFixed(2)} ${PITCH[settings.pitch][1]} | ${s}` + (s.startsWith('palla persa') ? ' | croce: ' + dirs.filter(d => t - d[0] < 3).map(d => `${(d[0] - t).toFixed(1)}:${d[1]}`).join(' ') : '') + ` | ${fps} | pile ${batL < 0 ? '?' : batL + '%'}, senza segnale ${gapS} ms`); if (notes.length > 400) notes.shift(); }
function noteOut() { N.gc(); gcT = 0; if (frT > 60) { notes.push(`quadri ${frT}, oltre 16 ms ${fr1}, oltre 33 ms ${fr2}`); frT = fr1 = fr2 = 0; notes.push('tempi: ' + Object.keys(tmp).map(k => `${k} ${(tmp[k][1] / tmp[k][0] / 1000).toFixed(1)} ms (max ${(tmp[k][2] / 1000).toFixed(0)}, lenti ${tmp[k][3]} su ${tmp[k][0]})`).join(' · ')); tmp = {}; } if (notes.length) { N.note(notes.join('\n') + '\n'); notes = []; } }
function play(dt) { const g = game;
  for (let i = later.length - 1; i >= 0; i--) { later[i][0] -= dt; if (later[i][0] <= 0) { const f = later[i][1]; later.splice(i, 1); f(); } } if (msgT > 0) msgT -= dt; for (let i = meteors.length - 1; i >= 0; i--) { meteors[i].t += dt; if (meteors[i].t > meteors[i].T && !meteors[i].b) { meteors[i].b = 1; snd('boom', meteors[i].s ? 0.35 : 0.8); } if (meteors[i].t > meteors[i].T + 1) meteors.splice(i, 1); }
  if (replay) { tickReplay(dt); if (replay) { drawGame(dt, false); hudReplay(); return; } }
  gcT += dt; if (gcT > 90 || (gcT > 12 && (g.mode === 'goal' || g.mode === 'halftime' || (g.mode === 'restart' && fade() > 0.95)))) { gcT = 0; N.gc(); }
  batT += dt; if (batT > 1) { batT = 0; const b = N.batt(), q = N.gap(); gapS = q; if (b === -2) { openPause(); return; } batL = b; if (b > 0 && b <= 25 && !batW) { batW = 1; message(`PILE DEL TELECOMANDO SCARICHE: ${b}%`, 4, 'red'); buzz(300); } if (b > 40) batW = 0; }
  if (settings.cutK && g.subSeq && g.subSeq.phase === 'five') g.subSeq.t = 0.5; // solo per le prove nell'emulatore
  if (settings.provaT && g.mode === 'play' && !g.tornado) g.tornado = { x: g.ball.x * 0.5, z: g.ball.z * 0.8, vx: 0.5, vz: 0, t: 2, k: 1 }; // solo per le prove nell'emulatore
  if (hit(2)) { openPause(); return; } if (hit(3)) { cycleCam(); } if (benchTaps(dt)) { openBench('tap'); return; }
  let dx = P.x, dz = P.y; const fire = !!(P.b & 3);
  const m = Math.hypot(dx, dz); if (m < 0.35) dx = dz = 0;
  if ((CAM.camBehind() || CAM.behindPlay()) && CAM.tvc.bp && CAM.tvc.lk) { let fx = CAM.tvc.lk.x - CAM.tvc.bp.x, fz = CAM.tvc.lk.z - CAM.tvc.bp.z; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l; const sx = dx, sz = dz; dx = -fz * sx + fx * -sz; dz = fx * sx + fz * -sz; } else if (CAM.tvMode()) { const sx = dx, sz = dz; dx = sz; dz = -sx; }
  if (g.mode === 'fulltime') { ftT += dt; if (ftT > 5.5 || (ftT > 1.4 && hit(0))) { openFinal(); return; } }
  if (hold > 0) { hold -= dt; acc = 0; } else if (CAM.drone && CAM.drone.freeze) acc = 0; else acc += dt;
  let n = 0; const inp = { dx, dz, fire: fire && !(hold > 0) }; { const q = `${Math.round(P.x)},${Math.round(P.y)}`; if (q !== lastDir) { lastDir = q; dirs.push([g.time || 0, q]); if (dirs.length > 24) dirs.shift(); } } while (acc >= 1 / 60 - 1e-4 && n < 3) { S.step(g, inp, 1 / 60); events(); const b = g.ball; if (prevVy < -2 && b.vy >= 0 && b.y < 0.4) snd('bounce', Math.min(1, -prevVy / 12)); prevVy = b.vy; acc -= 1 / 60; n++; if (pendRep > 0) { pendRep -= 1 / 60; if (pendRep <= 0) { pendRep = -1; startReplay(); break; } } } if (n === 3) acc = 0;
  // v178: quando una immagine arriva tardi il motore fa due passi, e i due passi fanno tardare anche la prossima: restava a 30 al secondo. Ogni tanto si lascia perdere il passo arretrato e si torna a 60
  tryT -= dt; if (n >= 2) { if (++two >= 2 && tryT <= 0) { acc = -1 / 60; two = 0; tryN++; tryT = tryN > 3 ? 1.5 : 0.25; } } else { two = 0; if (n === 1 && tryT < -1) tryN = 0; }
  if (g.mode !== prevMode) { if (g.mode === 'restart' && prevMode === 'goal' && g.cfg.pitchType === 'SPAZIO') snd('white'); if (g.mode === 'restart' && g.restart && (g.restart.type === 'corner' || (g.restart.type === 'freekick' && Math.abs(g.ball.z) > S.PITCH.L / 2 - 30))) crowd('cori', 0.6); prevMode = g.mode; }
  const ex = Math.max(0, 1 - (S.PITCH.L / 2 - Math.abs(g.ball.z)) / 32); excite += (ex * ex - excite) * Math.min(1, dt * 1.5); N.bed(S.C5 ? 0 : 0.28 + excite * 0.3);
  drawGame(dt, false); if (n) { N.recPut(recN); recN++; } if (!settings.foto) { hud(); cutDraw(); } }
function cycleCam() { const i = CAMS.findIndex(c => c[0] === settings.camera), n = CAMS[(i + 1) % 4], from = CAM.camPose(), oP = CAM.camera.isOrthographicCamera ? CAM.camera.projectionMatrix.clone() : null; settings.camera = n[0]; save(); CAM.tvc.bp = CAM.tvc.lk = null; CAM.updateCamera(0, true, S.shownBall(game)); CAM.drone = { t: 0, from, freeze: true, oProj: oP }; message(n[1], 1.2); }

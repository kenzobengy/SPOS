// SPOS - Super Peppe Old-school Soccer - grafica 3D (Three.js) e comandi
import * as THREE from 'three';
import * as S from './sim.js';
import * as A from './audio.js';
import { choices as ctlChoices } from './controls.js'; // v167
import { initTactics, load as tacLoad, mine as tacMine } from './tactics.js'; // v164
import { TEAMS_SA2526F, TEAMS_LL2526F } from './teams2526f.js';
import { TEAMS_SB2526F, TEAMS_EU2526F, TEAMS_NZ2526F } from './teams2526eu.js';
import { WORLD, MOVE } from './world2526.js'; // v133: campionati esteri
import { applyKits, paintTorso, paintSleeve, paintShirt, kitKey } from './kits.js';
// v138: solo squadre inventate della stagione 25/26 (tolti i classici 96/97 coi nomi veri)
const TEAMS = applyKits([...TEAMS_SA2526F, ...TEAMS_SB2526F, ...TEAMS_LL2526F, ...TEAMS_EU2526F.map(t => MOVE[t.key] ? { ...t, league: MOVE[t.key] } : t), ...WORLD, ...TEAMS_NZ2526F, ...TEAMS_NZ2]); /* v131: maglie vere */
// v150: albero della scelta squadra: Club > nazione > serie > squadra, Nazionali > continente > squadra (tra parentesi quadre, per le nazionali, le chiavi del gruppo)
const AB = (name, a, b) => ({ name, leagues: [{ id: a, name: 'SERIE A' }, { id: b, name: 'SERIE B' }] });
const TREE = [
  { name: 'CLUB', groups: [AB('ITALIA', 'SA2526F', 'SB2526F'), AB('SPAGNA', 'LL2526F', 'ES2'), AB('INGHILTERRA', 'EN1', 'EN2'), AB('GERMANIA', 'DE1', 'DE2'), AB('FRANCIA', 'FR1', 'FR2'), AB('OLANDA', 'NL1', 'NL2'), { name: 'ALTRE EUROPEE', noLg: true, leagues: [{ id: 'EU2526F' }] }] },
  { name: 'NAZIONALI', groups: [['EUROPA', 'EU'], ['AMERICHE', 'AM'], ['AFRICA', 'AF'], ['ASIA', 'AS']].map(([name, c]) => ({ name, leagues: [{ id: 'NZ2526F', keys: Object.keys(CONT).filter(k => CONT[k] === c) }] })) }, // v154
];
const teamsOf = lg => TEAMS.filter(t => t.league === lg);
const tsGroups = k => tsMode === 'league' ? TREE[0].groups.filter(g => !g.noLg) : TREE[k].groups; // campionato: solo le nazioni con le due serie
const tsList = S0 => { const l = tsGroups(S0.k)[S0.ci].leagues[S0.li]; return teamsOf(l.id).filter(t => !l.keys || l.keys.includes(t.key)); };
const compName = lg => K.DIV_NAME[lg] || 'CAMPIONATO';
const leagueTeams = lg => teamsOf(lg), hasTeam = k => TEAMS.some(t => t.key === k), lgOk = L => !!L && hasTeam(L.me); // v138: i campionati salvati coi classici non si possono piu' aprire
// v76: condizioni della partita di coppa (a caso) al posto di quelle scelte nelle opzioni
let MO = null;
const stadOf = k => (T => { if (!T) return ['', 'small']; if (T.league === 'NZ2526F') return ['Nazionale', 'big']; const city = (T.full || T.name).split(' ').slice(-1)[0]; // v103: squadre nuove: stadio inventato secondo la forza
  return ['Comunale di ' + city, T.rating > 29 ? 'big' : T.rating > 24 ? 'mid' : 'small']; })(TEAMS.find(t => t.key === k));
let rndStad = null; // v116: stadio 'A caso' in amichevole: estratto a ogni partita
const curStadium = () => (MO && MO.stadium) || (!MO && match.fr && match.away && match.stad !== 'CASUALE' ? match.stad || stadOf(match.t1)[1] : null) || /* v143: amichevole fuori casa: stadio dell'avversario (v151: si puo' cambiare per questa partita) */ (settings.stadium === 'CASUALE' || match.stad === 'CASUALE' ? (rndStad || (rndStad = ['small', 'mid', 'big'][Math.floor(Math.random() * 3)])) : settings.stadium);
const curTod = () => (MO && MO.tod) || settings.tod;
import { drawSprite, dir8, SW, SH } from './sprites.js';
import { createSpace, spaceGroundTexture } from './space.js';
import { volcanoCanvas, volcanoMaterial, volcanoFx, VOLCANO_KINDS, VOLCANO_SKY } from './volcano.js';
import { lookFor, bodyFor, HAIR_COL } from './looks.js';
import * as LG from './league.js';
import * as Y from './youth.js';
import * as I18N from './i18n.js';
import * as K from './career.js'; // v132 (LAB)
import * as ST from './stats.js'; // v153
import { TEAMS_NZ2, CONT } from './natworld.js'; // v154
import * as AGE from './age.js'; // v155
import { newName, newYouth } from './renames.js'; // v158
import { TONES, toneFor } from './tone.js'; // v157
import { NATKEYS, NATOF, natIdx } from './nat2526.js';
import { make as makeMenu3d } from './menu3d.js'; // v177
import { table as tableV, zonesOf, legend, center, title as tcase, initNames, softMenus } from './table.js'; // v152
import { make as makeCarUI } from './carui.js';

const { W, L } = S.PITCH;
const HW = W / 2, HL = L / 2;

// ---------- impostazioni salvate ----------
const SETTINGS_KEY = window.SPOS_LAB ? 'swosremake-settings' : 'spos-settings'; // v56: la pagina principale ha impostazioni sue (partono da zero)
let settings = { gameSpeed: 1.0, playerSpeed: S.DEFAULTS.playerSpeed, curve: S.DEFAULTS.curve, zoom: 1.0, halfSeconds: S.DEFAULTS.halfSeconds, platform: null,
  vScale: S.DEFAULTS.vScale,   // movimento "alla CRT"
  format: '16:9',              // '16:9' oppure '4:3'
  frame: 'black',              // v99: di serie nera. Cornice del 4:3: 'black' | 'blur' | 'tv'
  scanlines: false,            // linee del vecchio televisore (solo effetto)
  offside: false,              // fuorigioco (in SWOS non c'era)
  radarSize: 'normal',         // radar sopra il campo: 'small' | 'normal' | 'large'
  bicycle: true,               // rovesciata (opzione, v99 di serie si')
  headerAftertouch: false,     // effetto dopo il colpo di testa (opzione)
  ballSpeed: 1.0,              // cursore Velocita' palla
  pixel: 'off',                // v29: filtro pixel (off, light, amiga)
  sprites: '3d',               // v31: omini 3D oppure sprite stile SWOS (debug)
  backpass: true,              // v30: regola del retropassaggio
  gkHoldLimit: true,           // v99: di serie si' (v30: il portiere tiene la palla in mano al massimo 6 s
  stoppage: true,              // v30: recupero
  stoppageShow: true,          // v30: recupero annunciato
  injuries: true,              // v34: infortuni
  fatigue: true, maxSubs: 5, poolPhysics: true, // v90 (v99: di serie stanchezza si' e pozzanghere che rallentano)
  tapDesk: 0.23,               // v26: soglia misurata su SWOS (colpetti fino a ~250 ms, tiri da ~300 ms)
  tapTouch: 0.25,              // v26: col dito un filo di piu'
  vibra: true,                 // v166: vibrazione su telefono e tablet
  touchSize: 'normal',         // v165: grandezza di leva e tasto TIRO (small, normal, large); sul tablet partono piu' grandi
  debugVideo: false,           // v42: video della scheda insieme al registro
  debugRec: false,             // v22: registro di debug (tasti e azioni)               // v21: durata del colpetto col dito (il tocco sullo schermo e' piu' lungo)
  ballControl: 1.0,            // cursore Controllo palla
  playerScale: 1.0,            // cursore Grandezza giocatori
  menuLive: true,              // v177: scene 3D dietro i menu' e presentazione dei giocatori
  difficulty: 'NORMALE',       // v51: livello del computer
  pitch: 'NORMALE',            // v51: campo di SWOS (o CASUALE)
  tactic: '442',               // v51: tattica della tua squadra
  soloSlow: true,              // v140: carriera da portiere: rallentatore leggero sui tiri
  pkGuide: true,               // v51: rigori contro: scegli tu il lato del tuffo
  camera: 'swos',              // v51: inquadratura: swos, behind (v90), tvnear, tvfar
  ball: 'classico', extraMode: 'none', camFreeze: true, camTrans: 'drone', spBehindTop: true, freezeGk: true, freezeSet: true, freezeTopDown: true, freezeBehind: false, freezeSide: true, refOn: true, goalReplay: 'full', referee: 'NORMALE', compDiff: 'NORMALE', compRef: 'NORMALE', compPitch: 'STAGIONE', // v90: sottomenu' Telecamere
  inputBy: { win: 'keyboard', mac: 'keyboard', touch: 'touch' } }; // comando scelto per ogni piattaforma
try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) {}
if (settings.camBack) { settings.camera = settings.camBack; delete settings.camBack; } // v132: app chiusa durante una partita della carriera: torna la telecamera di prima
if (settings.tsLast) settings.tsLast = settings.tsLast.filter(hasTeam); // v138: squadre tolte
I18N.start(settings.lang); // v136: lingua del dispositivo, o quella scelta nelle opzioni
// v103: durante il collaudo ogni nuova versione azzera campionato in corso e salvataggi (con la squadre nuove i vecchi non valgono).
// DA RICORDARE: nelle versioni quasi definitive togliere questo azzeramento per non far perdere il gioco in corso
// v110: il campionato in corso resta anche quando esce una versione nuova (prima ripartiva da zero a ogni versione)
// dalla v19: velocita' di partenza 0,90
if (!settings.v19) { settings.v19 = true; }
// dalla v20: velocita' di gioco di nuovo 1,0 (palla e omini misurati sui video di SWOS)
if (!settings.v20) { settings.gameSpeed = 1.0; settings.v20 = true; }
if (settings.tapDesk === undefined) settings.tapDesk = 0.23;
if (settings.tapTouch === undefined) settings.tapTouch = 0.25;
// v26: nuove soglie misurate sul gioco originale
// v27: omini piu' veloci come in SWOS
if (!settings.v27) { settings.playerSpeed = S.DEFAULTS.playerSpeed; settings.v27 = true; }
if (!settings.v52) { settings.bicycle = true; settings.v52 = true; } // v52: rovesciata accesa
if (!settings.v26) { settings.tapDesk = 0.23; settings.tapTouch = 0.25; settings.v26 = true; }
settings.inputBy = Object.assign({ win: 'keyboard', mac: 'keyboard', touch: 'touch' }, settings.inputBy || {});
// dalla v3: tempi da 2 minuti reali
if (!settings.v3) { settings.halfSeconds = S.DEFAULTS.halfSeconds; settings.v3 = true; }
// v103: nomi lunghi: riduce il carattere finche' il nome entra nella sua casella
function fitNames() { for (const el of document.querySelectorAll('.bnp > span:first-child, .lrow .nm, .prrow .nm')) {
  if (!el.clientWidth) continue; el.style.fontSize = ''; let f = parseFloat(getComputedStyle(el).fontSize) || 13; const f0 = f;
  while (el.scrollWidth > el.clientWidth + 1 && f > f0 * 0.68) { f -= 0.5; el.style.fontSize = f + 'px'; } } }
{ let fq = false; new MutationObserver(() => { try { if (fq || !menuName) return; } catch (e) { return; } fq = true; requestAnimationFrame(() => { fq = false; fitNames(); }); }).observe(document.body, { childList: true, subtree: true }); }
function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {} }

let game = null;
// v56: pagina principale senza debug (da far provare agli amici); la sottopagina /lab/ ha tutto il debug
const LAB = !!window.SPOS_LAB;
// v62: stadio, orario, audio
if (!['small', 'mid', 'big', 'CASUALE'].includes(settings.stadium)) settings.stadium = 'small'; settings.tod = curTod() || 'day';
if (settings.audioOn === undefined) settings.audioOn = true; if (settings.sfxVol === undefined) settings.sfxVol = 0.8; if (settings.crowdVol === undefined) settings.crowdVol = 0.7;
if (!LAB) { settings.debugRec = false; settings.debugVideo = false; settings.sprites = '3d'; document.body.classList.add('nolab'); } // v114: fuori dal LAB sempre omini 3D (la scelta sprite SWOS e' solo del collaudo)
// ---------- v76: squadre vere, maglie, amichevole e coppa ----------
const teamByKey = k => TEAMS.find(t => t.key === k) || TEAMS[0];
let match = { t0: 'PANORMUS', t1: 'LAGUNA', cup: false };
// v90: controllo dei colori troppo simili (non solo uguali): distanza tra i colori principali delle maglie
const kitMain = k => [k.shirt, ...(k.type === 2 && k.stripes != null ? [k.stripes] : [])];
const colDist = (x, y) => Math.hypot(((x >> 16) & 255) - ((y >> 16) & 255), (((x >> 8) & 255) - ((y >> 8) & 255)) * 1.2, ((x & 255) - (y & 255)) * 0.8);
const kitAvg = k => { const c = kitMain(k); const r = c.reduce((s, x) => s + ((x >> 16) & 255), 0) / c.length, g2 = c.reduce((s, x) => s + ((x >> 8) & 255), 0) / c.length, b = c.reduce((s, x) => s + (x & 255), 0) / c.length; return (Math.round(r) << 16) | (Math.round(g2) << 8) | Math.round(b); };
const kitSep = (a, b) => colDist(kitAvg(a), kitAvg(b)); // colore medio della maglia (strisce comprese): quello che l'occhio vede da lontano
const kitClash = (a, b) => kitSep(a, b) < 95;
const kitCols = k => ({ shirt: k.shirt, shorts: k.shorts, socks: k.socks, stripes: k.type === 2 ? k.stripes : null, pat: k.pat, slv: k.slv, trim: k.trim, acc: k.acc }); // v131: anche disegni, maniche e colletto
// v143: chi e' in casa tiene la prima maglia, chi e' ospite si cambia se i colori si somigliano: prima maglia, seconda, e infine quella d'emergenza bianca (o scura contro le chiare).
// m.away = giochi tu fuori casa; m.k0 / m.k1 = maglia scelta a mano nell'amichevole (1 = prima, 2 = seconda)
function pickKits(A0, B0, m) {
  const free = (T, vs) => { const WHITE = { type: 0, emg: true, shirt: 0xf4f4f4, stripes: 0xf4f4f4, shorts: T.home.shorts === 0xf4f4f4 ? 0x1b1b1b : T.home.shorts, socks: 0xf4f4f4, cols: [1, 1] };
    const cands = [T.home, T.away, WHITE]; let k = cands.find(q => kitSep(vs, q) >= 120) || cands.reduce((x, q) => kitSep(vs, q) > kitSep(vs, x) ? q : x, T.home);
    if (kitSep(vs, k) < 95) { const DK = { ...WHITE, shirt: 0x1b1b1b, stripes: 0x1b1b1b, shorts: 0x1b1b1b, socks: 0x1b1b1b }; if (kitSep(vs, DK) > kitSep(vs, k)) k = DK; } // v131: contro maglie chiare a strisce, riserva scura
    return k; };
  const man = (T, n) => n === 1 ? T.home : n === 2 ? T.away : null, a = man(A0, m.k0), b = man(B0, m.k1);
  if (a && b) return [a, b]; if (a) return [a, free(B0, a)]; if (b) return [free(A0, b), b];
  return m.away ? [free(A0, B0.home), B0.home] : [A0.home, free(B0, A0.home)];
}
function setKits() {
  const A0 = teamByKey(match.t0), B0 = teamByKey(match.t1);
  let [ka, kb] = pickKits(A0, B0, match);
  const K = kitCols;
  // v81: sul campo di lava niente maglie rosse o rosa (si confonderebbero con lava e linee): maglia bianca di riserva
  const warm = c => { const r = (c >> 16) & 255, g2 = (c >> 8) & 255, b = c & 255; return r > 150 && r > g2 * 1.5 && r > b * 1.2; };
  const hot = k => warm(k.shirt) || (k.type === 2 && warm(k.stripes));
  if (!match.k0 && !match.k1 && game && game.cfg.pitchType === 'LAVA') { if (hot(ka)) ka = ka === A0.home ? A0.away : A0.home; if (hot(kb)) kb = kb === B0.home ? B0.away : B0.home; if (hot(kb)) kb = B0.away;
    if (kitSep(ka, kb) < 95) kb = [B0.home, B0.away, { ...B0.home, type: 0, pat: null, slv: null, trim: null, shirt: 0x3a8dff, stripes: 0x3a8dff, shorts: 0xf4f4f4, socks: 0x3a8dff }].find(q => !hot(q) && kitSep(ka, q) >= 95 && lumC(kitAvg(q)) > 45) || kb; } // v169: mai due squadre in bianco
  TEAM_COLORS[0] = K(ka); TEAM_COLORS[1] = K(kb);
  if (match.train) { /* v122: allenamento: gli avversari con la casacca arancione fluo sopra la maglia (giallo fluo se la tua maglia e' arancione) */
    const bib = [0xff7a00, 0xd4ff1a].find(c => kitSep(ka, { type: 0, shirt: c }) >= 120) ?? 0xd4ff1a;
    TEAM_COLORS[1] = { ...TEAM_COLORS[0], shirt: bib, stripes: null, pat: null, slv: null, trim: null, acc: null }; /* v127: compagni: stessi pantaloncini e calzettoni, sopra la pettorina */
  }
}
const hexCss = c => '#' + c.toString(16).padStart(6, '0');
const lumC = c => 0.3 * ((c >> 16) & 255) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255);
// v104: nome della squadra sempre leggibile: si scrive col colore sociale piu' chiaro; se anche quello e' scuro (es. nerazzurri) il bordo diventa bianco
function nameColors(k) {
  const cs = [...new Set([k.shirt, k.stripes, k.shorts].filter(c => c != null))].sort((a, b) => lumC(b) - lumC(a)), fg = cs[0] ?? 0xffffff;
  if (lumC(fg) < 100) return { fg: hexCss(fg), ol: '#ffffff' };
  const dk = cs.filter(c => Math.abs(lumC(c) - lumC(fg)) > 70).pop(); return { fg: hexCss(fg), ol: dk != null ? hexCss(dk) : '#000000' };
}
const nameOutline = (c2, w = 1.5) => `text-shadow:-${w}px -${w}px 0 ${c2},${w}px -${w}px 0 ${c2},-${w}px ${w}px 0 ${c2},${w}px ${w}px 0 ${c2},0 -${w}px 0 ${c2},0 ${w}px 0 ${c2},-${w}px 0 0 ${c2},${w}px 0 0 ${c2}`;
function radarCol(t) { const k = TEAM_COLORS[t], c = k.stripes != null && lumC(k.shirt) < 60 ? k.stripes : k.shirt; return lumC(c) < 50 ? '#9a9a9a' : hexCss(c); }
function newGame() {
  game = S.createGame({ gameSpeed: settings.gameSpeed, playerSpeed: settings.playerSpeed, curve: settings.curve, halfSeconds: settings.halfSeconds, vScale: settings.vScale, offside: settings.offside, bicycle: settings.bicycle, ballControl: settings.ballControl, ballSpeed: settings.ballSpeed, headerAftertouch: false, backpass: settings.backpass, gkHoldLimit: settings.gkHoldLimit, stoppage: settings.stoppage, stoppageShow: settings.stoppageShow, injuries: settings.injuries, fatigue: !!settings.fatigue, maxSubs: settings.maxSubs || 5, refOn: match.train ? false : settings.refOn !== false, // v118: calcio a 5 tra amici e allenamento senza arbitro
   
    difficulty: MO ? (MO.difficulty || settings.compDiff || 'NORMALE') : settings.difficulty, referee: MO ? (MO.referee || settings.compRef) : settings.referee, pitch: S.C5 ? 'CALCETTO' : MO ? MO.pitch : settings.pitch, tactics: [settings.tactic, '442'], pkGuide: settings.pkGuide,
    teamsData: [match.td0 || teamByKey(match.t0), match.td1 || teamByKey(match.t1)], cup: !!match.cup || !!match.tie, extraMode: !match.cup && !match.league && !match.car ? (settings.extraMode || 'none') : 'none', humanTactic: settings.tacticChosen, poolPhysics: !!settings.poolPhysics });
  carApply(); // v131
  setKits();
  applyTap();
  if (typeof recStart === 'function') recStart();
}

// ---------- scena ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; // v54: ombre vere dal sole
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.getElementById('app').appendChild(renderer.domElement);
const scene = new THREE.Scene();
let panoMat = null, panoMesh = null;
// v51: cielo sfumato e panorama lontano dietro gli spalti (prima uno sfondo grigio)
scene.background = new THREE.Color(0x8fb8df); const skyBgOld = (() => {
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
  const c = cv.getContext('2d'), gr = c.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#3d6fb4'); gr.addColorStop(0.55, '#8fb7de'); gr.addColorStop(1, '#d9e6ef');
  c.fillStyle = gr; c.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
{
  const cw = 2048, chh = 256, cv = document.createElement('canvas'); cv.width = cw; cv.height = chh;
  const c = cv.getContext('2d');
  let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // colline lontane, poi una fila di case e palazzi della citta'
  // v105: profili che si ripetono senza salti (frequenze intere sulla larghezza della tela) e montagne grigioline
  const W2 = Math.PI * 2 / cw;
  c.fillStyle = '#8d949c';
  c.beginPath(); c.moveTo(0, chh);
  for (let x = 0; x <= cw; x += 8) c.lineTo(x, 112 + Math.sin(x * W2 * 2) * 26 + Math.sin(x * W2 * 7 + 0.6) * 10 + Math.abs(Math.sin(x * W2 * 15)) * -8);
  c.lineTo(cw, chh); c.fill();
  c.fillStyle = '#5d7a52';
  c.beginPath(); c.moveTo(0, chh);
  for (let x = 0; x <= cw; x += 8) c.lineTo(x, 165 + Math.sin(x * W2 * 3 + 1) * 14 + Math.sin(x * W2 * 11) * 5);
  c.lineTo(cw, chh); c.fill();
  for (let x = 0; x < cw;) {
    const bw = 14 + r() * 34, bh = 18 + r() * (r() < 0.12 ? 90 : 40);
    const shade = 70 + Math.floor(r() * 60);
    c.fillStyle = `rgb(${shade},${shade + 6},${shade + 16})`; c.fillRect(x, chh - 40 - bh, bw, bh + 40);
    c.fillStyle = 'rgba(255,240,180,.55)';
    for (let wy = chh - 34 - bh; wy < chh - 44; wy += 8) for (let wx = x + 3; wx < x + bw - 4; wx += 7) if (r() < 0.35) c.fillRect(wx, wy, 3, 4);
    x += bw + r() * 10;
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = 2;
  const pano = new THREE.Mesh(new THREE.CylinderGeometry(300, 300, 70, 64, 1, true),
    new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, transparent: true, fog: false }));
  panoMat = pano.material; panoMesh = pano;
  pano.position.y = 22; scene.add(pano);
}
// inquadratura alla SWOS su monitor Amiga 4:3: telecamera senza prospettiva, inclinata in modo che
// il campo appaia schiacciato a 0.80 in altezza (rettangolo perfetto, omini in piedi).
// Scala come l'originale: in un 4:3 si vedono 46 m di larghezza, quindi l'altezza dello schermo vale 34.5 m.
const SWOS_TILT = Math.acos(0.80);
const VIEW_H = S.C5 ? 83 : 43; // v118: nel calcio a 5 un po' piu' larga
// // v41: misurato sul video di SWOS: in verticale si vedono circa 54 m di campo (prima 46)
const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400);
// v51: telecamera "TV" tipo PES/FIFA: dalla tribuna, il campo in orizzontale (vicina o lontana)
const tvCam = new THREE.PerspectiveCamera(30, 1, 0.5, 1000);
let camera = orthoCam;
const isBehind = () => settings.camera === 'behind' || settings.camera === 'behind2'; // v167: due viste da dietro: normale e vicina (la vicina solo in carriera)
const tvMode = () => settings.camera === 'tvnear' || settings.camera === 'tvfar' || isBehind() || !!(game && game.so);
const spTopOn = () => settings.camera === 'swos' && !!settings.spBehindTop && !!game && !game.so; // v90: vista da dietro sui calci piazzati anche dall'alto // v76: ai rigori finali sempre da dietro, anche dall'alto
const hemi = new THREE.HemisphereLight(0xffffff, 0x335533, 1.6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(-34, 58, 30); scene.add(sun);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 220 }); sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
let skyGeo = null, skyMesh = null, groundMesh = null;
// v54: cielo vero (cupola) e terreno attorno allo stadio: nelle inquadrature TV e nel replay niente piu' fondo nero
{
  const geo = new THREE.SphereGeometry(820, 32, 16), col = [], top = new THREE.Color(0x3a6db5), mid = new THREE.Color(0x8fb8df), low = new THREE.Color(0xdfe9ef);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 820, c = y > 0.25 ? mid.clone().lerp(top, Math.min(1, (y - 0.25) / 0.75)) : low.clone().lerp(mid, Math.max(0, (y + 0.1) / 0.35)); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const sky = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false }));
  sky.renderOrder = -10; scene.add(sky); skyMesh = sky;
  skyGeo = geo;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1700, 1700), new THREE.MeshLambertMaterial({ color: 0x4d7340 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; ground.receiveShadow = true; scene.add(ground); groundMesh = ground;
}

const flat = (w, h, color, x, z, y = 0.01) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ color }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m); return m;
};

// v57: prato con i 5 disegni del taglio dell'erba di SWOS (ricavati dai campi dei dischi Amiga e ridisegnati)
// e i colori di ogni tipo di campo (palette originali: 3 verdi per campo); il disegno cambia a ogni partita
const GRASS_M = 3; // metri di prato oltre le linee
let grassMesh = null, outerGrass = null;
const SW_GRASS = { // [colore 0, colore 7, colore 9] in 12 bit come sull'Amiga
  GHIACCIATO: [0x996, 0x896, 0x796], FANGOSO: [0x750, 0x650, 0x550], BAGNATO: [0x390, 0x790, 0x390], MORBIDO: [0x370, 0x770, 0x370],
  NORMALE: [0x790, 0x690, 0x990], SECCO: [0x990, 0x890, 0x790], DURO: [0x970, 0x870, 0x770] };
const c12 = v => [((v >> 8) & 15) * 17, ((v >> 4) & 15) * 17, (v & 15) * 17];
// disegni (in pixel del campo di SWOS, 509 x 640 tra le linee): strisce verticali, orizzontali, rombi, scacchi, diagonali
const SW_DESIGNS = [
  (X, Y) => (Math.floor(X / 32) & 1) === 0,
  (X, Y) => (Math.floor((Y + 12) / 32) & 1) === 1,
  (X, Y) => ((Math.floor((X + Y + 32) / 64) + Math.floor((X - Y + 8 + 10000) / 64)) & 1) === 0,
  (X, Y) => ((Math.floor((X + 12) / 32) + Math.floor((Y + 12) / 32)) & 1) === 0,
  (X, Y) => (Math.floor((X + Y + 16) / 48) & 1) === 0,
];
let pitchDesign = 0;
function makeGrassTexture(type, design) {
  const pal = (SW_GRASS[type] || SW_GRASS.NORMALE).map(c12), [c0, c7, c9] = pal;
  // mescola come il "puntinato" dell'Amiga (57% colore principale, 18% l'altro, 25% il terzo) ma liscio, in alta qualita'
  const mix = (a, b) => [0, 1, 2].map(k => Math.round(a[k] * 0.57 + b[k] * 0.18 + c7[k] * 0.25));
  const dark = mix(c9, c0), light = mix(c0, c9);
  const k = 4, ex = GRASS_M / (W / 509), ey = GRASS_M / (L / 640);      // pixel di SWOS oltre le linee
  const pw = Math.round((509 + 2 * ex) * k), ph = Math.round((640 + 2 * ey) * k);
  const cv = document.createElement('canvas'); cv.width = pw; cv.height = ph;
  const c = cv.getContext('2d'), f = SW_DESIGNS[design] || SW_DESIGNS[0];
  const img = c.createImageData(pw, ph), d = img.data;
  let seed = 12345 + design * 77; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < ph; y++) {
    const Y = y / k - ey;
    for (let x = 0; x < pw; x++) {
      const X = x / k - ex, col = f(X, Y) ? dark : light, n = (rnd() - 0.5) * 14, o = (y * pw + x) * 4;
      d[o] = col[0] + n; d[o + 1] = col[1] + n; d[o + 2] = col[2] + n * 0.5; d[o + 3] = 255;
    }
  }
  c.putImageData(img, 0, 0);
  // v57: brina sul ghiacciato (chiazze bianche, piu' fitte ai bordi), pozzanghere scure su bagnato e fangoso
  if (type === 'GHIACCIATO' || type === 'BAGNATO' || type === 'FANGOSO') { // v81: su bagnato e fangoso solo macchie d'umido: le pozzanghere vere crescono a parte
    const frost = type === 'GHIACCIATO', N = frost ? 170 : type === 'FANGOSO' ? 40 : 20;
    for (let i = 0; i < N; i++) {
      let x = rnd() * pw, y = rnd() * ph;
      if (frost && rnd() < 0.6) { if (rnd() < 0.5) x = rnd() < 0.5 ? rnd() * pw * 0.12 : pw - rnd() * pw * 0.12; else y = rnd() < 0.5 ? rnd() * ph * 0.1 : ph - rnd() * ph * 0.1; }
      const r = (frost ? 20 + rnd() * 70 : 25 + rnd() * 90) * k / 4;
      const gr = c.createRadialGradient(x, y, 0, x, y, r);
      if (frost) { gr.addColorStop(0, 'rgba(240,248,255,.22)'); gr.addColorStop(1, 'rgba(240,248,255,0)'); }
      else { gr.addColorStop(0, type === 'FANGOSO' ? 'rgba(70,50,20,.35)' : 'rgba(20,50,40,.3)'); gr.addColorStop(0.7, 'rgba(120,150,170,.08)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); }
      c.fillStyle = gr; c.beginPath(); c.ellipse(x, y, r, r * (0.5 + rnd() * 0.5), rnd() * 3, 0, Math.PI * 2); c.fill();
    }
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { tex, base: (c0[0] << 16) | (c0[1] << 8) | c0[2] };
}
{
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W + 2 * GRASS_M, L + 2 * GRASS_M), new THREE.MeshLambertMaterial({ color: 0xffffff }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.005; scene.add(m);
  grassMesh = m; m.receiveShadow = true;
}
// v57: prato del campo scelto, con un disegno a caso a ogni partita
// v76: campo di lava: roccia scura con crepe incandescenti che pulsano
function makeLavaTexture() {
  const PX = 6, w = Math.round((W + 2 * GRASS_M) * PX), h = Math.round((L + 2 * GRASS_M) * PX);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
  const em = document.createElement('canvas'); em.width = w; em.height = h; const e = em.getContext('2d');
  c.fillStyle = '#1c1310'; c.fillRect(0, 0, w, h); e.fillStyle = '#000'; e.fillRect(0, 0, w, h);
  let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { const v = 22 + Math.floor(r() * 28); c.fillStyle = `rgb(${v},${v - 7},${v - 10})`; c.beginPath(); c.arc(r() * w, r() * h, 3 + r() * 16, 0, Math.PI * 2); c.fill(); }
  for (let k = 0; k < 42; k++) { // v77: meno crepe e piu' sottili: si vedono bene le linee e il gioco
    let x = r() * w, y = r() * h, a = r() * 6.28; const pts = [[x, y]];
    for (let s2 = 0, n = 6 + Math.floor(r() * 14); s2 < n; s2++) { a += (r() - 0.5) * 1.4; x += Math.cos(a) * (8 + r() * 20); y += Math.sin(a) * (8 + r() * 20); pts.push([x, y]); }
    const wdt = 1.2 + r() * 2.2;
    for (const [ctx, col, lw, blur] of [[c, '#d2500c', wdt + 2, 8], [c, '#ffc060', wdt * 0.5, 0], [e, '#c8601a', wdt + 2, 9], [e, '#ffe090', wdt * 0.5, 0]]) {
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.shadowColor = '#ff5a00'; ctx.shadowBlur = blur; ctx.lineJoin = ctx.lineCap = 'round';
      ctx.beginPath(); pts.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.stroke(); ctx.restore();
    }
  }
  const t1 = new THREE.CanvasTexture(cv), t2 = new THREE.CanvasTexture(em); t1.colorSpace = t2.colorSpace = THREE.SRGBColorSpace; t1.anisotropy = 4;
  return { tex: t1, emi: t2 };
}
let lavaOn = false;
// v78: lava che scorre: fiumi di lava che attraversano il campo e un lago di lava tutto intorno
function makeBasaltTexture() {
  const PX = 6, w = Math.round((W + 2 * GRASS_M) * PX), h = Math.round((L + 2 * GRASS_M) * PX);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
  const em = document.createElement('canvas'); em.width = w; em.height = h; const e = em.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, w, h);
  let sd = 9 + Math.floor(Math.random() * 1e5); const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  c.fillStyle = '#2a2521'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 3200; i++) { const v = 30 + Math.floor(r() * 30); c.fillStyle = `rgba(${v + 6},${v},${v - 4},.55)`; c.beginPath(); c.arc(r() * w, r() * h, 2 + r() * 10, 0, Math.PI * 2); c.fill(); }
  for (let i = 0; i < 7000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.35)' : 'rgba(255,240,220,.06)'; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } // porosita'
  // crepe antiche in rilievo: solco scuro con il bordo chiaro di lato (luce dall'alto a sinistra); poche ancora un po' calde dentro
  for (let k = 0; k < 55; k++) {
    let x = r() * w, y = r() * h, a = r() * 6.28; const pts = [[x, y]];
    for (let s2 = 0, n = 5 + Math.floor(r() * 12); s2 < n; s2++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * (8 + r() * 18); y += Math.sin(a) * (8 + r() * 18); pts.push([x, y]); }
    const wd = 1.5 + r() * 2.5, path = (ctx, ox, oy) => { ctx.beginPath(); pts.forEach(([px, py], i) => i ? ctx.lineTo(px + ox, py + oy) : ctx.moveTo(px + ox, py + oy)); };
    c.lineJoin = c.lineCap = 'round';
    c.strokeStyle = 'rgba(120,110,100,.55)'; c.lineWidth = wd + 1; path(c, -1.2, -1.2); c.stroke();
    c.strokeStyle = 'rgba(5,3,2,.9)'; c.lineWidth = wd; path(c, 0, 0); c.stroke();
    if (r() < 0.25) { e.strokeStyle = 'rgba(160,40,5,.7)'; e.lineWidth = wd * 0.5; e.lineJoin = e.lineCap = 'round'; path(e, 0, 0); e.stroke(); }
  }
  // crateri di vecchi meteoriti: conca scura, bordo rialzato chiaro da un lato e in ombra dall'altro
  for (let k = 0; k < 9; k++) {
    const x = r() * w, y = r() * h, R = (2 + r() * 3.5) * PX;
    const g1 = c.createRadialGradient(x + R * 0.2, y + R * 0.2, R * 0.1, x, y, R); g1.addColorStop(0, 'rgba(10,8,6,.8)'); g1.addColorStop(0.75, 'rgba(25,20,16,.6)'); g1.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g1; c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.fill();
    c.lineWidth = R * 0.18; c.strokeStyle = 'rgba(150,135,120,.5)'; c.beginPath(); c.arc(x, y, R * 0.95, Math.PI * 0.9, Math.PI * 1.9); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.arc(x, y, R * 0.95, Math.PI * 1.9, Math.PI * 2.9); c.stroke();
    for (let j = 0; j < 6; j++) { const a = r() * 6.28; c.strokeStyle = 'rgba(5,3,2,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R); c.lineTo(x + Math.cos(a) * R * (1.4 + r() * 0.8), y + Math.sin(a) * R * (1.4 + r() * 0.8)); c.stroke(); }
  }
  const t1 = new THREE.CanvasTexture(cv), t2 = new THREE.CanvasTexture(em); t1.colorSpace = t2.colorSpace = THREE.SRGBColorSpace; t1.anisotropy = 4;
  return { tex: t1, emi: t2 };
}
// v81: linee del campo di lava: rosse, pulsanti, tracciate a mano in modo grossolano
let lavaLinesMesh = null;
function makeLavaLines() {
  const PX = 8, w = Math.round((W + 2 * GRASS_M) * PX), h = Math.round((L + 2 * GRASS_M) * PX);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
  let sd = 4321; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const P = (x, z) => [(x + HW + GRASS_M) * PX, (z + HL + GRASS_M) * PX];
  const segs = [];
  const ln = (x1, z1, x2, z2) => segs.push([[x1, z1], [x2, z2]]);
  const rc = (x1, z1, x2, z2) => { ln(x1, z1, x2, z1); ln(x2, z1, x2, z2); ln(x2, z2, x1, z2); ln(x1, z2, x1, z1); };
  rc(-HW, -HL, HW, HL); ln(-HW, 0, HW, 0);
  for (const s of [-1, 1]) { const gz = s * HL; rc(-S.PITCH.boxW / 2, gz, S.PITCH.boxW / 2, gz - s * S.PITCH.boxD); rc(-S.PITCH.smallW / 2, gz, S.PITCH.smallW / 2, gz - s * S.PITCH.smallD); }
  const strokeRough = (pts) => { // punti ogni ~1 m con piccoli scarti, spessore che varia
    for (const [col, wd, blur] of [['rgba(200,30,0,.85)', 0.55, 12], ['rgba(255,90,10,.95)', 0.32, 6], ['rgba(255,200,90,1)', 0.12, 0]]) {
      c.save(); c.strokeStyle = col; c.shadowColor = '#ff3000'; c.shadowBlur = blur; c.lineJoin = c.lineCap = 'round';
      for (let i = 1; i < pts.length; i++) { c.lineWidth = wd * PX * (0.7 + r() * 0.7); c.beginPath(); c.moveTo(...P(...pts[i - 1])); c.lineTo(...P(...pts[i])); c.stroke(); }
      c.restore();
    }
  };
  const jit = 0.12;
  for (const [[x1, z1], [x2, z2]] of segs) { const n = Math.max(2, Math.round(Math.hypot(x2 - x1, z2 - z1))); const pts = []; for (let i = 0; i <= n; i++) pts.push([x1 + (x2 - x1) * i / n + (r() - 0.5) * jit * 2, z1 + (z2 - z1) * i / n + (r() - 0.5) * jit * 2]); strokeRough(pts); }
  { const pts = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, rr = 9.15 + (r() - 0.5) * 0.25; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); } strokeRough(pts); }
  for (const s of [-1, 1]) { const pts = []; const cz = s * (HL - 11); for (let i = 0; i <= 16; i++) { const a0 = s > 0 ? Math.PI + 0.93 : 0.93, a = a0 + i / 16 * (Math.PI - 1.86), rr = 9.15 + (r() - 0.5) * 0.2; const x = Math.cos(a) * rr, z = cz + Math.sin(a) * rr; if (Math.abs(z) < HL - S.PITCH.boxD) pts.push([x, z]); } if (pts.length > 1) strokeRough(pts); }
  for (const [x, z] of [[0, 0], [0, -HL + 11], [0, HL - 11]]) { const [px, pz] = P(x, z); c.fillStyle = '#ffb040'; c.shadowColor = '#ff3000'; c.shadowBlur = 8; c.beginPath(); c.arc(px, pz, 0.3 * PX, 0, Math.PI * 2); c.fill(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W + 2 * GRASS_M, L + 2 * GRASS_M), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
  mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.021; mesh.renderOrder = 3;
  return mesh;
}
// v81: pozzanghere (acqua o fango) e chiazze di lava: forme irregolari che crescono come nel gioco
const POOLS = { list: [], key: '' };
function poolTexture(kind, seed) {
  const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d');
  let sd = seed + 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const pts = []; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, rr = N / 2 * (0.78 + r() * 0.2); pts.push([N / 2 + Math.cos(a) * rr, N / 2 + Math.sin(a) * rr]); }
  const shape = () => { c.beginPath(); pts.forEach(([x, y], i) => { const [nx, ny] = pts[(i + 1) % pts.length]; if (!i) c.moveTo((x + nx) / 2, (y + ny) / 2); else c.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2); }); const [x0, y0] = pts[0], [x1, y1] = pts[1]; c.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2); c.closePath(); };
  if (kind === 'beer') { // v117: Happy Hour: pozze di birra con la schiuma (v124: semitrasparenti e con i bordi sfumati nel prato)
    for (let i = 0; i < pts.length; i++) { const k = 0.8 + r() * 0.3; pts[i][0] = N / 2 + (pts[i][0] - N / 2) * k * 0.9; pts[i][1] = N / 2 + (pts[i][1] - N / 2) * k * 0.9; }
    c.save(); c.filter = 'blur(7px)'; c.translate(N / 2, N / 2); c.scale(1.15, 1.15); c.translate(-N / 2, -N / 2); shape(); c.fillStyle = 'rgba(150,120,30,.28)'; c.fill(); c.restore(); // alone bagnato che sfuma nell'erba
    c.save(); c.filter = 'blur(3px)'; shape(); c.fillStyle = 'rgba(205,140,35,.5)'; c.fill(); c.restore();
    c.save(); c.filter = 'blur(1.5px)'; shape(); c.clip();
    for (let i = 0; i < 40; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,248,228,.55)' : 'rgba(250,236,200,.4)'; c.beginPath(); c.arc(r() * N, r() * N, 2 + r() * 7, 0, Math.PI * 2); c.fill(); }
    c.restore(); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  if (kind === 'lava') {
    c.save(); c.shadowColor = '#ff5000'; c.shadowBlur = 10; shape(); c.fillStyle = '#c03000'; c.fill(); c.restore(); shape(); c.save(); c.clip();
    for (let i = 0; i < 26; i++) { const x = r() * N, y = r() * N, R = 6 + r() * 20, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, r() < 0.5 ? 'rgba(255,210,80,.9)' : 'rgba(255,120,20,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, N, N); }
    for (let i = 0; i < 8; i++) { c.fillStyle = 'rgba(40,10,4,.6)'; c.beginPath(); c.arc(r() * N, r() * N, 3 + r() * 6, 0, Math.PI * 2); c.fill(); }
    c.restore();
  } else {
    // v90: pozzanghere piu' vere: bordo irregolare, alone d'erba bagnata sfumato, acqua semitrasparente che riflette il cielo
    const mud = kind === 'mud';
    for (let i = 0; i < pts.length; i++) { const k = 0.82 + r() * 0.3; pts[i][0] = N / 2 + (pts[i][0] - N / 2) * k * 0.92; pts[i][1] = N / 2 + (pts[i][1] - N / 2) * k * 0.92; }
    c.save(); c.filter = 'blur(5px)'; c.translate(N / 2, N / 2); c.scale(1.12, 1.12); c.translate(-N / 2, -N / 2); shape(); c.fillStyle = mud ? 'rgba(40,26,10,.45)' : 'rgba(10,40,20,.22)'; c.fill(); c.restore(); // v95: acqua trasparente: si vede l'erba sotto
    c.save(); c.filter = 'blur(1.2px)'; shape(); c.fillStyle = mud ? 'rgba(78,54,28,.92)' : 'rgba(40,80,110,.26)'; c.fill(); c.restore();
    shape(); c.save(); c.clip();
    const g = c.createLinearGradient(0, 0, N * 0.3, N); g.addColorStop(0, mud ? 'rgba(170,140,100,.35)' : 'rgba(215,232,245,.3)'); g.addColorStop(0.55, 'rgba(160,190,210,.06)'); g.addColorStop(1, mud ? 'rgba(0,0,0,.2)' : 'rgba(0,20,30,.12)'); c.fillStyle = g; c.fillRect(0, 0, N, N);
    if (!mud) for (let i = 0; i < 3; i++) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5 + r() * 2; const y = N * (0.25 + r() * 0.5); c.beginPath(); c.moveTo(N * 0.2, y); c.quadraticCurveTo(N * 0.5, y - 6, N * 0.8, y + 3); c.stroke(); } // riflessi
    if (mud) for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(${40 + r() * 40},${28 + r() * 20},12,.5)`; c.beginPath(); c.arc(r() * N, r() * N, 2 + r() * 5, 0, Math.PI * 2); c.fill(); }
    c.restore();
    c.lineWidth = 1.2; c.strokeStyle = mud ? 'rgba(40,26,12,.6)' : 'rgba(230,240,245,.28)'; shape(); c.stroke();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function updatePools(dt) {
  const g = game, list = (g && g.pools) || [], key = list.length ? g.cfg.pitchType + list.map(p => p.seed).join() : ''; // v172: le chiazze di lava nascono e spariscono
  if (key !== POOLS.key) {
    const keep = []; for (const q of POOLS.list) { if (list.includes(q.p)) { keep.push(q); continue; } scene.remove(q.m); q.m.material.map.dispose(); q.m.material.dispose(); } POOLS.list = keep; POOLS.key = key;
    const kind = g && g.cfg.pitchType === 'LAVA' ? 'lava' : g && g.cfg.pitchType === 'HAPPY' ? 'beer' : g && g.cfg.pitchType === 'FANGOSO' ? 'mud' : 'water';
    for (const p of list) {
      if (keep.some(q => q.p === p)) continue;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 2.25), new THREE.MeshBasicMaterial({ map: poolTexture(kind, p.seed), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
      mesh.rotation.x = -Math.PI / 2; mesh.rotation.z = -p.rot; mesh.position.set(p.x, 0.016, p.z); mesh.renderOrder = 1; scene.add(mesh); POOLS.list.push({ m: mesh, p });
    }
  }
  const tm = performance.now() / 1000;
  for (const q of POOLS.list) { q.m.scale.set(q.p.r, q.p.r * q.p.ax, 1); if (q.p.lava) { const k = 0.85 + Math.sin(tm * 2 + q.p.seed) * 0.15; const c = q.p.t != null ? Math.min(1, Math.max(0, (40 - q.p.t) / 8)) : 1; q.m.material.color.setRGB(k * (0.35 + 0.65 * c), k * (0.12 + 0.88 * c * c), k * (0.1 + 0.9 * c * c)); q.m.material.opacity = Math.min(1, 0.2 + c * 1.6); }
    else { const w = Math.sin(tm * 1.7 + q.p.seed) * 0.012; q.m.scale.x *= 1 + w; q.m.scale.y *= 1 - w; q.m.material.opacity = 0.9 + Math.sin(tm * 2.3 + q.p.seed * 0.3) * 0.1; } } // v95: l'acqua trema un po'
}
// v81: orme: chi esce da una pozzanghera (o pesta la lava o le sue linee) lascia impronte per qualche passo
const PR = { mesh: null, cv: null, ctx: null, tex: null, up: 0, fade: 0, wet: {}, kind: '' };
function setupPrints(kind) {
  if (PR.mesh) { scene.remove(PR.mesh); PR.tex.dispose(); PR.mesh = null; } PR.kind = kind; PR.wet = {};
  if (!kind) return;
  const cv = document.createElement('canvas'); cv.width = Math.round(SNOW_HX * 2 * SNOW_PX); cv.height = Math.round(SNOW_HZ * 2 * SNOW_PX);
  const c = cv.getContext('2d', { willReadFrequently: true }), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SNOW_HX * 2, SNOW_HZ * 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: kind === 'lava' ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 }));
  mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.018; mesh.renderOrder = 2; scene.add(mesh);
  Object.assign(PR, { mesh, cv, ctx: c, tex });
}
function onLavaLine(x, z) {
  const ax = Math.abs(x), az = Math.abs(z), d = 0.35, bw = S.PITCH.boxW / 2, bd = HL - S.PITCH.boxD, sw = S.PITCH.smallW / 2, sdd = HL - S.PITCH.smallD;
  if (Math.abs(ax - HW) < d && az <= HL + d) return true;
  if (Math.abs(az - HL) < d && ax <= HW + d) return true;
  if (Math.abs(z) < d) return true;
  if (Math.abs(Math.hypot(x, z) - 9.15) < d) return true;
  if ((Math.abs(ax - bw) < d && az > bd) || (Math.abs(az - bd) < d && ax < bw)) return true;
  if ((Math.abs(ax - sw) < d && az > sdd) || (Math.abs(az - sdd) < d && ax < sw)) return true;
  return false;
}
function updatePrints(dt) {
  if (!PR.mesh || !game || !dt) return;
  const c = PR.ctx, P = SNOW_PX, lava = PR.kind === 'lava';
  for (const p of game.players) {
    if (p.off) continue;
    const inPool = S.poolAt(game, p.x, p.z), hot = inPool || (lava && onLavaLine(p.x, p.z));
    if (hot) PR.wet[p.id] = lava ? 2.2 : 1.6;
    const wt = PR.wet[p.id] || 0; if (wt <= 0) continue;
    PR.wet[p.id] = wt - dt;
    if (inPool || Math.hypot(p.vx || 0, p.vz || 0) < 0.8) continue;
    p._stepT = (p._stepT || 0) - dt; if (p._stepT > 0) continue; p._stepT = 0.16;
    p._foot = -(p._foot || 1);
    const nx = -(p.fz || 0), nz = p.fx || 0, fx = p.x + nx * 0.13 * p._foot, fz = p.z + nz * 0.13 * p._foot, a = Math.min(1, wt / 1.6);
    const px = (fx + SNOW_HX) * P, pz = (fz + SNOW_HZ) * P;
    c.save(); c.translate(px, pz); c.rotate(Math.atan2(p.fz || 0, p.fx || 1));
    if (lava) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 0.3 * P); g.addColorStop(0, `rgba(255,200,80,${0.9 * a})`); g.addColorStop(0.6, `rgba(255,80,10,${0.6 * a})`); g.addColorStop(1, 'rgba(100,10,0,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 0.3 * P, 0.16 * P, 0, 0, Math.PI * 2); c.fill(); }
    else { c.fillStyle = PR.kind === 'mud' ? `rgba(55,38,18,${0.55 * a})` : `rgba(25,40,30,${0.4 * a})`; c.beginPath(); c.ellipse(0, 0, 0.16 * P, 0.08 * P, 0, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  PR.fade += dt; if (PR.fade > 0.25) { PR.fade = 0; c.globalCompositeOperation = 'destination-out'; c.fillStyle = `rgba(0,0,0,${lava ? 0.035 : 0.02})`; c.fillRect(0, 0, PR.cv.width, PR.cv.height); c.globalCompositeOperation = 'source-over'; }
  PR.up += dt; if (PR.up > 0.12) { PR.up = 0; PR.tex.needsUpdate = true; }
}
function lavaFlowTexture(seed) {
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d');
  c.fillStyle = '#8a1e02'; c.fillRect(0, 0, N, N);
  let sd = seed; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const blob = (x, y, rad, col) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x + dx, y + dy, rad, 0, Math.PI * 2); c.fill(); } };
  for (let i = 0; i < 40; i++) blob(r() * N, r() * N, 20 + r() * 40, 'rgba(255,90,0,.7)');
  for (let i = 0; i < 50; i++) blob(r() * N, r() * N, 8 + r() * 18, 'rgba(255,200,60,.85)');
  for (let i = 0; i < 25; i++) blob(r() * N, r() * N, 6 + r() * 14, 'rgba(40,10,4,.75)');     // croste scure che galleggiano
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const LF = { meshes: [], tex: [] };
// v78: sulla lava chi corre lascia orme incandescenti e la palla una scia di fuoco, che piano piano si spengono (come le orme nella neve)
const LT = { mesh: null, cv: null, ctx: null, tex: null, up: 0, fade: 0 };
function setupLavaTrails(on) {
  if (LT.mesh) { scene.remove(LT.mesh); LT.tex.dispose(); LT.mesh = null; }
  if (!on) return;
  const cv = document.createElement('canvas'); cv.width = Math.round(SNOW_HX * 2 * SNOW_PX); cv.height = Math.round(SNOW_HZ * 2 * SNOW_PX);
  const c = cv.getContext('2d', { willReadFrequently: true });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SNOW_HX * 2, SNOW_HZ * 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 }));
  mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.014; mesh.renderOrder = 2; scene.add(mesh);
  Object.assign(LT, { mesh, cv, ctx: c, tex });
}
function updateLavaTrails(dt) {
  if (!LT.mesh || !game) return;
  const c = LT.ctx, P = SNOW_PX, spot = (x, z, r, a) => { const px = (x + SNOW_HX) * P, pz = (z + SNOW_HZ) * P, g = c.createRadialGradient(px, pz, 0, px, pz, r * P);
    g.addColorStop(0, `rgba(255,210,90,${a})`); g.addColorStop(0.5, `rgba(255,90,10,${a * 0.7})`); g.addColorStop(1, 'rgba(120,20,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(px, pz, r * P, 0, Math.PI * 2); c.fill(); };
  for (const p of game.players) { if (p.off || Math.hypot(p.vx || 0, p.vz || 0) < 0.8) continue; if (Math.random() < dt * 14) spot(p.x + (Math.random() - 0.5) * 0.25, p.z + (Math.random() - 0.5) * 0.25, 0.4, 0.85); } // orme
  const b = game.ball; if (b.y < 0.4 && Math.hypot(b.vx, b.vz) > 1) spot(b.x, b.z, 0.28, 0.6);                                                                 // scia della palla
  LT.fade += dt; if (LT.fade > 0.25) { LT.fade = 0; c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.03)'; c.fillRect(0, 0, LT.cv.width, LT.cv.height); c.globalCompositeOperation = 'source-over'; } // si spengono piano (come le orme nella neve che si richiudono)
  LT.up += dt; if (LT.up > 0.12) { LT.up = 0; LT.tex.needsUpdate = true; }
}
function setupLavaFlow(on) {
  if (!on) { LF.base = null; lineMat.visible = true; lavaLinesMesh = null; }
  for (const x of LF.meshes) { scene.remove(x); x.material.dispose(); } LF.meshes = []; for (const t of LF.tex) t.dispose(); LF.tex = [];
  if (outerGrass) { if (outerGrass.userData.lava) { outerGrass.material.map = null; outerGrass.material.emissive.setHex(0); outerGrass.material.emissiveMap = null; outerGrass.material.needsUpdate = true; outerGrass.userData.lava = false; } }
  if (!on) return;
  // v81: linee di lava al posto di quelle bianche
  lavaLinesMesh = makeLavaLines(); scene.add(lavaLinesMesh); LF.meshes.push(lavaLinesMesh); lineMat.visible = false;
  // fuori dal campo: lago di lava
  if (outerGrass) {
    const lt = lavaFlowTexture(53); lt.repeat.set(10, 12); LF.tex.push(lt); LF.lake = lt;
    outerGrass.material.map = lt; outerGrass.material.emissiveMap = lt; outerGrass.material.emissive.setHex(0xffffff); outerGrass.material.emissiveIntensity = 0.6; outerGrass.material.color.setHex(0xffffff); outerGrass.material.needsUpdate = true; outerGrass.userData.lava = true;
  }
}
function flowLava(dt) {
  if (LF.base) { LF.base.offset.x += dt * 0.012; LF.base.offset.y += dt * 0.03; }   // la lava sotto le lastre scorre
  if (LF.lake) { LF.lake.offset.x += dt * 0.015; LF.lake.offset.y -= dt * 0.01; }
}
function applyPitchLook() {
  if (!grassMesh || !game) return;
  if (grassMesh.material.transparent && game.cfg.pitchType !== 'SPAZIO') { grassMesh.material.transparent = false; grassMesh.material.opacity = 1; grassMesh.material.depthWrite = true; grassMesh.material.emissiveIntensity = 0; grassMesh.material.emissive.setHex(0x000000); grassMesh.material.needsUpdate = true; }
  if (outerGrass) outerGrass.visible = true;
  lavaOn = game.cfg.pitchType === 'LAVA';
  { const t = game.cfg.pitchType; setupPrints(t === 'LAVA' ? 'lava' : t === 'FANGOSO' ? 'mud' : t === 'BAGNATO' ? 'water' : ''); }
  if (lavaOn) {
    // v79: il fondo e' tutto lava che scorre; sopra, le strisce del campo sono lastre grossolane di pietra lavica nera
    // v81: campo tutto di pietra lavica, con crepe e crateri antichi in rilievo (niente piu' lava sotto le lastre)
    const BT = makeBasaltTexture();
    if (grassMesh.material.map) grassMesh.material.map.dispose();
    grassMesh.material.map = BT.tex; grassMesh.material.emissiveMap = BT.emi; grassMesh.material.emissive.setHex(0xffffff); grassMesh.material.emissiveIntensity = 0.6;
    grassMesh.material.color.setHex(0xffffff); grassMesh.material.needsUpdate = true; LF.base = null;
    setupLavaFlow(true);
    return;
  }
  setupLavaFlow(false);
  if (game.cfg.pitchType === 'SPAZIO') { // v90: piastre scure con griglia luminosa
    if (grassMesh.material.emissiveMap) { grassMesh.material.emissiveMap.dispose(); grassMesh.material.emissiveMap = null; }
    if (grassMesh.material.map) grassMesh.material.map.dispose();
    // v90b: niente griglia: solo un velo bianco quasi trasparente, sotto si vedono stelle e galassie
    grassMesh.material.map = null; grassMesh.material.emissive.setHex(0x141a4a); grassMesh.material.emissiveIntensity = 0.7;
    grassMesh.material.color.setHex(0x1a2050); grassMesh.material.transparent = true; grassMesh.material.opacity = 0.54; /* v168: velo blu scuro piu' coprente: galassie appena visibili sotto, giocatori e linee si leggono meglio */ grassMesh.material.depthWrite = false; grassMesh.material.needsUpdate = true;
    if (outerGrass) outerGrass.visible = false; return;
  }
  if (grassMesh.material.emissiveMap) { grassMesh.material.emissiveMap.dispose(); grassMesh.material.emissiveMap = null; grassMesh.material.emissive.setHex(0x000000); }
  if (S.C5) { // v118: calcio a 5: campo da interno in resina (blu dentro le linee, verde fuori), niente erba
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512 * L / W | 0; const c = cv.getContext('2d'), sx = cv.width / (W + 2 * GRASS_M), sz = cv.height / (L + 2 * GRASS_M);
    c.fillStyle = '#5b5e62'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#2b62a8'; c.fillRect(GRASS_M * sx, GRASS_M * sz, W * sx, L * sz);
    for (let i = 0; i < 9000; i++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.04)'; c.fillRect(Math.random() * cv.width, Math.random() * cv.height, 2, 2); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    if (grassMesh.material.map) grassMesh.material.map.dispose(); grassMesh.material.map = tx; grassMesh.material.color.setHex(0xffffff); grassMesh.material.needsUpdate = true;
    if (outerGrass) { outerGrass.material.color.setHex(0x5b5e62); outerGrass.material.map = null; outerGrass.material.needsUpdate = true; }
    return; }
  pitchDesign = Math.floor(Math.random() * SW_DESIGNS.length);
  const g = makeGrassTexture(game.cfg.pitchType, pitchDesign);
  if (grassMesh.material.map) grassMesh.material.map.dispose();
  grassMesh.material.map = g.tex; grassMesh.material.color.setHex(0xffffff); grassMesh.material.needsUpdate = true;
  if (outerGrass) outerGrass.material.color.setHex(g.base);
}
// linee
const lineMat = new THREE.MeshBasicMaterial({ color: 0xf4f4f4 });
const LW = 0.14;
function line(x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(l + LW, LW), lineMat);
  m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(dz, dx);
  m.position.set((x1 + x2) / 2, 0.02, (z1 + z2) / 2); scene.add(m);
}
function rect(x1, z1, x2, z2) { line(x1, z1, x2, z1); line(x2, z1, x2, z2); line(x2, z2, x1, z2); line(x1, z2, x1, z1); }
function arc(cx, cz, r, a0, a1) {
  const g = new THREE.RingGeometry(r - LW / 2, r + LW / 2, 64, 1, a0, a1 - a0);
  const m = new THREE.Mesh(g, lineMat); m.rotation.x = -Math.PI / 2; m.position.set(cx, 0.02, cz); scene.add(m);
}
rect(-HW, -HL, HW, HL);
line(-HW, 0, HW, 0);
arc(0, 0, S.C5 ? 3 : 9.15, 0, Math.PI * 2);
const spot = (x, z) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), lineMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, z); scene.add(m); };
spot(0, 0);
if (S.C5) for (const s of [-1, 1]) { // v118: linee del calcio a 5: area a 'D' (due quarti di cerchio di 6 m dai pali uniti da un tratto dritto), dischetti a 6 e 10 m
  const gz = s * HL, R = 6, px = S.PITCH.goalW / 2;
  if (s < 0) { arc(-px, gz, R, Math.PI, Math.PI * 1.5); arc(px, gz, R, Math.PI * 1.5, Math.PI * 2); } else { arc(-px, gz, R, Math.PI / 2, Math.PI); arc(px, gz, R, 0, Math.PI / 2); }
  line(-px, gz - s * R, px, gz - s * R); spot(0, gz - s * 6); spot(0, gz - s * 10);
}
if (!S.C5) for (const s of [-1, 1]) {
  const gz = s * HL;
  rect(-S.PITCH.boxW / 2, gz, S.PITCH.boxW / 2, gz - s * S.PITCH.boxD);
  rect(-S.PITCH.smallW / 2, gz, S.PITCH.smallW / 2, gz - s * S.PITCH.smallD);
  spot(0, gz - s * 11);
  // lunetta dell'area: nella grafica di three l'asse z del piano ruotato e' invertito
  const a = Math.acos((S.PITCH.boxD - 11) / 9.15);
  if (s < 0) arc(0, gz + 11, 9.15, -Math.PI / 2 - a, -Math.PI / 2 + a);
  else arc(0, gz - 11, 9.15, Math.PI / 2 - a, Math.PI / 2 + a);
}
// porte (v20): pali e traversa con spessore, rete fitta con profondita' (inclinata verso il fondo), ombra a terra
const postMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
const netLineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 });
const netMeshes = [], goalShadows = [], goalStays = [];
// v107: ombra vera della porta: pali, traversa, telaio e rete proiettati a terra nella direzione del sole (misure reali della porta)
const goalShadowFrameMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }); // v162: come le righe e la neve: sta sempre sopra l'erba (prima a 7 mm dall'erba, da lontano il telefono le confondeva e l'ombra spariva e tornava)
// v163: di nuovo la trama della rete, morbida: e' un disegno sfumato (una maglia ripetuta) e non righe da un pixel, cosi' da lontano si fonde in un'ombra leggera senza tremare
const netShadowTex = (() => { const N = 64, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'), im = c.createImageData(N, N), f = d => Math.max(0, 1 - Math.pow(Math.min(d, N - d) / 7.5, 2)); // riga sul bordo della maglia, sfumata
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = f(x + 0.5), b = f(y + 0.5); im.data[(y * N + x) * 4 + 3] = Math.round(255 * (1 - (1 - a) * (1 - b))); } c.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; })();
const goalShadowNetMat = new THREE.MeshBasicMaterial({ map: netShadowTex, color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
function updateGoalShadow(G, kx, kz) { // kx, kz: spostamento a terra per ogni metro d'altezza
  const P = (x, y, z) => [x + kx * y, 0.012, z + kz * y];
  const np = G.netGeo.attributes.position, src = G.netSrc;
  for (let i = 0; i < src.length; i += 3) { const q = P(src[i], src[i + 1], src[i + 2]); np.array[i] = q[0]; np.array[i + 1] = q[1]; np.array[i + 2] = q[2]; }
  np.needsUpdate = true; G.netGeo.computeBoundingSphere();
  const fa = G.frameGeo.attributes.position; let o = 0;
  for (const [a, b, w] of G.segs) { const A = P(...a), B = P(...b), dx = B[0] - A[0], dz = B[2] - A[2], L = Math.hypot(dx, dz) || 1, nx = -dz / L * w / 2, nz = dx / L * w / 2;
    const v = [A[0] + nx, A[2] + nz, A[0] - nx, A[2] - nz, B[0] - nx, B[2] - nz, B[0] + nx, B[2] + nz];
    for (const k of [0, 1, 2, 0, 2, 3]) { fa.array[o++] = v[k * 2]; fa.array[o++] = 0.013; fa.array[o++] = v[k * 2 + 1]; } }
  fa.needsUpdate = true; G.frameGeo.computeBoundingSphere();
}
function netGrid(pts, a, b, c, d, nu, nv) { // quadrilatero a-b-c-d (a-b in alto, d-c in basso) a maglie
  const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  for (let i = 0; i <= nu; i++) { const t = i / nu; pts.push(...lerp(a, b, t), ...lerp(d, c, t)); }
  for (let j = 0; j <= nv; j++) { const t = j / nv; pts.push(...lerp(a, d, t), ...lerp(b, c, t)); }
}
for (const s of [-1, 1]) {
  const gz = s * HL, gw = S.PITCH.goalW / 2, gh = S.PITCH.goalH, R = 0.09;
  const DB = 2.0, DT = 1.0; // profondita' della rete in basso e in alto
  for (const x of [-gw - R, gw + R]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(R, R, gh + R), postMat); p.position.set(x, (gh + R) / 2, gz); scene.add(p);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(R, R, gw * 2 + 4 * R), postMat);
  bar.rotation.z = Math.PI / 2; bar.position.set(0, gh + R / 2, gz); scene.add(bar);
  // sostegni posteriori sottili
  for (const x of [-gw, gw]) {
    const len = Math.hypot(DB - DT, gh), st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, len), postMat);
    st.position.set(x, gh / 2, gz + s * (DT + DB) / 2); st.rotation.x = -s * Math.atan2(DB - DT, gh); scene.add(st); goalStays.push(st);
    const jn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, DT), postMat); jn.rotation.x = Math.PI / 2; jn.position.set(x, gh, gz + s * DT / 2); scene.add(jn); goalStays.push(jn); // v127: raccordo tra la traversa e il sostegno (prima il sostegno restava staccato in aria)
  }
  const pts = [];
  const TL = [-gw, gh, gz + s * DT], TR = [gw, gh, gz + s * DT], BL = [-gw, 0, gz + s * DB], BR = [gw, 0, gz + s * DB];
  netGrid(pts, TL, TR, BR, BL, 28, 10);                                                         // fondo
  netGrid(pts, [-gw, gh, gz], [gw, gh, gz], TR, TL, 28, 4);                                      // tetto
  netGrid(pts, [-gw, gh, gz], TL, BL, [-gw, 0, gz], 5, 10);                                      // lati
  netGrid(pts, [gw, gh, gz], TR, BR, [gw, 0, gz], 5, 10);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  { const nm = new THREE.LineSegments(geo, netLineMat); scene.add(nm); netMeshes.push(nm); }
  { const zt = gz + s * DT, zb = gz + s * DB, segs = [
      [[-gw, 0, gz], [-gw, gh, gz], 0.18], [[gw, 0, gz], [gw, gh, gz], 0.18], [[-gw, gh, gz], [gw, gh, gz], 0.18], // pali e traversa
      [[-gw, gh, gz], [-gw, gh, zt], 0.06], [[gw, gh, gz], [gw, gh, zt], 0.06], [[-gw, gh, zt], [gw, gh, zt], 0.06], // telaio in alto
      [[-gw, gh, zt], [-gw, 0, zb], 0.06], [[gw, gh, zt], [gw, 0, zb], 0.06]]; // sostegni posteriori
    const quad = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d], A0 = [-gw, gh, gz], B0 = [gw, gh, gz], shp = [], uv = [], lp = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), face = (a, b, c, d, nu, nv) => { // v163: stesse maglie della rete vera
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const P = (u, v) => lp(lp(a, b, u / nu), lp(d, c, u / nu), v / nv); shp.push(...quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1))); uv.push(i, j, i + 1, j, i + 1, j + 1, i, j, i + 1, j + 1, i, j + 1); } };
    face(TL, TR, BR, BL, 28, 10); face(A0, B0, TR, TL, 28, 4); face(A0, TL, BL, [-gw, 0, gz], 5, 10); face(B0, TR, BR, [gw, 0, gz], 5, 10); // fondo, tetto e lati
    const netGeo = new THREE.BufferGeometry(); netGeo.setAttribute('position', new THREE.Float32BufferAttribute(shp.slice(), 3)); netGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const frameGeo = new THREE.BufferGeometry(); frameGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Array(segs.length * 18).fill(0), 3));
    const nl = new THREE.Mesh(netGeo, goalShadowNetMat), fm = new THREE.Mesh(frameGeo, goalShadowFrameMat); nl.frustumCulled = fm.frustumCulled = false; scene.add(nl); scene.add(fm);
    const G = { netGeo, frameGeo, netSrc: shp, segs, m: fm, n: nl }; goalShadows.push(G); updateGoalShadow(G, 0.3, 0.3); }
}

const SPACE = createSpace(scene, HW, HL, S.PITCH.goalH); // v90: campo nello spazio
const spaceOn = () => !!(game && game.cfg.pitchType === 'SPAZIO');
let volMesh = null, volFx = null, volKind = null, volLast = null;
function volcanoApply() { // v127: Vulcano: dietro le tribune un fondale a caso (eruzione, notte di tempesta, Etna), mai due volte di fila lo stesso
  const on = !!(game && game.cfg.pitchType === 'LAVA') && !S.C5;
  if (!on) { if (volMesh) volMesh.visible = false; if (volFx) volFx.gr.visible = false; return; }
  if (!game.volc) { const L = VOLCANO_KINDS.filter(k => k !== volLast); game.volc = volLast = L[Math.floor(Math.random() * L.length)]; }
  const k = game.volc, tod = curTod();
  if (!volMesh) { volMesh = new THREE.Mesh(new THREE.CylinderGeometry(300, 300, 170, 96, 1, true), volcanoMaterial()); volMesh.renderOrder = -8; volMesh.position.y = 75; scene.add(volMesh); }
  if (volKind !== k) { if (volMesh.material.map) volMesh.material.map.dispose(); const vc = volcanoCanvas(k, settings.platform === 'touch' ? 2048 : 4096), t = new THREE.CanvasTexture(vc); if (volFx) { scene.remove(volFx.gr); volFx.dispose(); } volFx = volcanoFx(vc, k); scene.add(volFx.gr); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; volMesh.material.map = t; volMesh.material.needsUpdate = true; volKind = k; }
  // l'Etna segue l'ora della partita; eruzione e tempesta hanno la loro luce
  const tint = k !== 'D' ? 0xffffff : tod === 'night' ? 0x7078a8 : tod === 'sunset' ? 0xffd0b0 : 0xffffff, sky = k !== 'D' || tod === 'day' ? VOLCANO_SKY[k] : tod === 'night' ? [0x080a16, 0x1c1e34, 0x3a3044] : [0x33304e, 0xa8605a, 0xf0a060];
  volMesh.material.color.setHex(tint); volMesh.visible = volFx.gr.visible = true; if (panoMesh) panoMesh.visible = false; if (cloudGr) cloudGr.visible = false;
  setSky(...sky); scene.background = new THREE.Color(sky[1]);
}
function spaceApply() {
  const on = spaceOn();
  SPACE.setOn(on);
  if (skyMesh) skyMesh.visible = !on; if (groundMesh) groundMesh.visible = !on;
  if (panoMesh) panoMesh.visible = !on; // v127: niente case nello Spazio; il Vulcano ha i suoi fondali (volcanoApply)
  for (const n of netMeshes) n.visible = !on;
  for (const n of goalStays) n.visible = !on; for (const G of goalShadows) G.m.visible = G.n.visible = !on; // v127: nello Spazio non c'e' la rete: via anche i sostegni e le loro ombre
  for (const b of boardMeshes) b.visible = !on; // v90b: nello spazio niente cartelloni
  if (on) {
    if (bigStad) bigStad.visible = false; for (const m of smallStad) m.visible = false; smallLights.visible = false;
    scene.background = new THREE.Color(0x02020a); lineMat.color.setHex(0x8ff6ff); postMat.color.setHex(0xb8f0ff);
    hemi.intensity = 1.3; sun.intensity = 0.9;
  } else { lineMat.color.setHex(0xf4f4f4); postMat.color.setHex(0xffffff); }
}
// ---------- stadio: cartelloni e spalti (statici) ----------
// scritte inventate: i marchi dell'originale sono di altri
const ADS = [['PIXEL PIZZA', '#d8262a', '#ffffff'], ['RETRO SPORT', '#1c1c8c', '#ffe94a'], ['SUPER GOL', '#ffe94a', '#111111'],
  ['TURBO RADIO', '#111111', '#3fe03f'], ['GELATI GOL', '#ffffff', '#2a62d8'], ['SUPER PEPPE', '#2e8b3a', '#ffffff']];
function adTexture(i) {
  const [name, bg, fg] = ADS[i % ADS.length];
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 32;
  const c = cv.getContext('2d'); c.fillStyle = bg; c.fillRect(0, 0, 256, 32);
  c.fillStyle = fg; c.font = 'bold 22px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, 128, 17);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const adMats = ADS.map((_, i) => new THREE.MeshBasicMaterial({ map: adTexture(i) }));
// v138: il nome del gioco per intero su due cartelloni vicini: SUPER PEPPE | OLD-SCHOOL SOCCER
function nameBoardTexture(parts, ballRight) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 56;
  const c = cv.getContext('2d'), bx = ballRight ? 478 : 34;
  const g = c.createLinearGradient(0, 0, 0, 56); g.addColorStop(0, '#0d3a1c'); g.addColorStop(1, '#06210f');
  c.fillStyle = g; c.fillRect(0, 0, 512, 56);
  c.fillStyle = '#ffe94a'; c.fillRect(0, 0, 512, 4); c.fillRect(0, 52, 512, 4);
  c.beginPath(); c.arc(bx, 28, 15, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill(); // pallone stilizzato
  c.fillStyle = '#111111'; c.beginPath(); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5; c.lineTo(bx + 6 * Math.cos(a), 28 + 6 * Math.sin(a)); } c.fill();
  c.textBaseline = 'middle'; let f = 42, w; do { c.font = `bold ${f}px Arial`; w = parts.reduce((t, q) => t + c.measureText(q[0]).width, 0); f--; } while (w > 432);
  let x = (ballRight ? 6 : 56) + (450 - w) / 2; for (const [t, col] of parts) { c.lineWidth = 5; c.strokeStyle = '#000'; c.strokeText(t, x, 30); c.fillStyle = col; c.fillText(t, x, 30); x += c.measureText(t).width; }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
const nameMats = [nameBoardTexture([['SUPER ', '#ffffff'], ['PEPPE', '#ffe94a']], false), nameBoardTexture([['OLD-SCHOOL ', '#ffffff'], ['SOCCER', '#ffe94a']], true)].map(map => new THREE.MeshBasicMaterial({ map }));
const boardMeshes = [];
// v104: retro dei cartelloni (pannello scuro a colori alterni con una piccola scritta) e due cavalletti che lo reggono:
// cosi' visti da dietro o di taglio nei cambi d'inquadratura non sono piu' una striscia sottile
const backMats = ['#2b2f36', '#1c2a44', '#1f3a26'].map((bg, i) => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 32; const c = cv.getContext('2d');
  c.fillStyle = bg; c.fillRect(0, 0, 256, 32); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, 5, 256, 2); c.fillRect(0, 25, 256, 2);
  if (i === 1) { c.fillStyle = 'rgba(255,233,74,.55)'; c.font = 'bold 13px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SUPER PEPPE', 128, 16); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t }); });
const legMat = new THREE.MeshLambertMaterial({ color: 0x6b6f75 }), legGeo = new THREE.BoxGeometry(0.06, 1, 0.06);
let backK = 0;
function addBoardBack(m, bw) {
  const tilt = -m.rotation.x, back = new THREE.Mesh(new THREE.PlaneGeometry(bw, 1), backMats[(backK++) % backMats.length]);
  back.rotation.y = Math.PI; back.position.z = -0.015; m.add(back);
  const Lg = Math.cos(tilt) + 0.02; // dal bordo alto fino a terra, in verticale
  for (const sx of [-0.34, 0.34]) { const leg = new THREE.Mesh(legGeo, legMat); leg.scale.y = Lg; leg.rotation.x = tilt;
    leg.position.set(sx * bw, 0.5 - Math.cos(tilt) * Lg / 2, -0.04 - Math.sin(tilt) * Lg / 2); m.add(leg); }
}
function boardRow(len, place, gap, rev) { // rev: lato in cui, guardando dal campo, si legge al contrario rispetto all'ordine dei cartelloni
  const n = Math.round(len / 9), bw = len / n; // v92: i cartelloni riempiono esattamente il lato, gli angoli sono curvi
  for (let k = 0; k < n; k++) {
    if (gap && Math.abs(-len / 2 + bw * k + bw / 2) < gap) continue; // v90: varco per il sottopassaggio
    const s0 = len === W ? 1 : 2, j = k % 5 === s0 && k + 1 < n ? 0 : k % 5 === s0 + 1 ? 1 : -1; // due ogni 5: il nome del gioco (dietro le porte: ai due lati, mai coperto dalla rete)
    const m = new THREE.Mesh(new THREE.PlaneGeometry(bw, 1), j >= 0 ? nameMats[rev ? 1 - j : j] : adMats[k % adMats.length]);
    place(m, -len / 2 + bw * k + bw / 2); addBoardBack(m, bw); scene.add(m); boardMeshes.push(m);
  }
}
const BOARD = 3; // cartelloni a 3 m dalle linee
// v90: cartelloni inclinati all'indietro come in SWOS: quelli laterali si vedono anche dall'alto (scritte in verticale sullo schermo)
const BT_END = 0.35, BT_SIDE = 1.0;
boardRow(W, (m, t) => { m.rotation.order = 'YXZ'; m.position.set(t, 0.5 * Math.cos(BT_END), -HL - BOARD); m.rotation.x = -BT_END; });
boardRow(W, (m, t) => { m.rotation.order = 'YXZ'; m.position.set(t, 0.5 * Math.cos(1.15), HL + BOARD); m.rotation.y = Math.PI; m.rotation.x = -1.15; }, 0, true); // v96: quelli in basso piu' inclinati: dall'alto si vedono
boardRow(L, (m, t) => { m.rotation.order = 'YXZ'; m.position.set(-HW - BOARD, 0.5 * Math.cos(BT_SIDE), t); m.rotation.y = Math.PI / 2; m.rotation.x = -BT_SIDE; }, 4.6, true);
{ // v92: angoli curvi: un cartellone a quarto di cerchio unisce quello laterale con quello di fondo
  const SEG = 6, R = BOARD, chord = 2 * R * Math.sin(Math.PI / 4 / SEG) + 0.02;
  let k = 0;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < SEG; i++) {
    const u = (i + 0.5) / SEG, th = Math.atan2(sz * u, sx * (1 - u)) , a = Math.atan2(sz * Math.sin(u * Math.PI / 2), sx * Math.cos(u * Math.PI / 2));
    void th; const tilt = BT_SIDE + ((sz > 0 ? 1.15 : BT_END) - BT_SIDE) * u;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(chord, 1), adMats[(k++) % adMats.length]);
    m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); m.rotation.x = -tilt;
    m.position.set(sx * HW + Math.cos(a) * R, 0.5 * Math.cos(tilt), sz * HL + Math.sin(a) * R); addBoardBack(m, chord); scene.add(m); boardMeshes.push(m);
  }
}
let tunnelGr = null;
{ // v90: sottopassaggio a lato degli spalti: tunnel telescopico che porta sotto la tribuna
  const gr = new THREE.Group(), len = 9, x0 = -HW - 5, TR = 2.7; // v90b: piu' alto e largo (3 giocatori affiancati)
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(TR, TR, len, 24, 1, true, 0, Math.PI), new THREE.MeshLambertMaterial({ color: 0xdcdcdc, side: THREE.DoubleSide }));
  tube.rotation.z = Math.PI / 2; tube.position.set(x0 - len / 2, 0, 0); gr.add(tube);
  for (let i = 0; i <= 4; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(TR + 0.02, 0.08, 6, 28, Math.PI), new THREE.MeshLambertMaterial({ color: 0x2a62d8 })); ring.rotation.y = Math.PI / 2; ring.position.set(x0 - i * len / 4, 0, 0); gr.add(ring); }
  // v104: in fondo al tunnel un corridoio buio con la scala che sale e la luce calda in cima (prima si vedevano pubblico e cartelloni)
  const stairTex = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const c = cv.getContext('2d'); // si vede solo la meta' alta (mezzo cerchio)
    c.fillStyle = '#0b0b0d'; c.fillRect(0, 0, 256, 256);
    const gw = c.createLinearGradient(0, 30, 0, 128); gw.addColorStop(0, '#3a2c1a'); gw.addColorStop(0.5, '#141210'); gw.addColorStop(1, '#0a0a0a');
    c.fillStyle = gw; c.beginPath(); c.moveTo(20, 128); c.lineTo(100, 40); c.lineTo(156, 40); c.lineTo(236, 128); c.fill(); // corridoio in prospettiva
    for (let k = 0; k < 8; k++) { const y = 124 - k * 10, w = 170 - k * 15, lum = 34 + k * 10; c.fillStyle = `rgb(${lum + 10},${lum + 4},${lum - 6})`; c.fillRect(128 - w / 2, y - 4, w, 4); c.fillStyle = '#060606'; c.fillRect(128 - w / 2, y, w, 6); } // gradini
    const gl = c.createRadialGradient(128, 34, 3, 128, 34, 46); gl.addColorStop(0, 'rgba(255,210,140,.95)'); gl.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = gl; c.fillRect(70, 0, 116, 80);
    c.strokeStyle = '#8a7a60'; c.lineWidth = 3; c.strokeRect(110, 16, 36, 26); c.beginPath(); c.moveTo(128, 16); c.lineTo(128, 42); c.stroke(); // porta a vetri
    c.fillStyle = 'rgba(255,240,200,.35)'; c.fillRect(112, 18, 14, 22); c.fillRect(130, 18, 14, 22);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const dark = new THREE.Mesh(new THREE.CircleGeometry(TR - 0.05, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ map: stairTex })); dark.rotation.y = Math.PI / 2; dark.position.set(x0 - 2.5, 0, 0); gr.add(dark);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(len, TR * 2), new THREE.MeshLambertMaterial({ color: 0x3a3a3a })); floor.rotation.x = -Math.PI / 2; floor.position.set(x0 - len / 2, 0.01, 0); gr.add(floor);
  scene.add(gr); tunnelGr = gr;
}
boardRow(L, (m, t) => { m.rotation.order = 'YXZ'; m.position.set(HW + BOARD, 0.5 * Math.cos(BT_SIDE), t); m.rotation.y = -Math.PI / 2; m.rotation.x = -BT_SIDE; });
// spalti: piani inclinati con il pubblico disegnato a puntini
// v90: tifosi rifatti: corpo con le braccia, faccia, capelli, sciarpe e bandiere; due fotogrammi (seduti / in piedi
// con le braccia alzate) che si alternano come in SWOS quando c'e' un'azione pericolosa o un gol
const crowdAll = []; // { mat, tex: [fermi, in piedi] }
function crowdTexture(seed, frame = 0) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256;
  const c = cv.getContext('2d'); let r = seed;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const shirts = ['#b8343a', '#e4e0d4', '#3a5aa8', '#2c2c30', '#d9b440', '#5d7a3a', '#8a4a8a', '#7a7a80', '#c0662a', '#1f6aa0'];
  const skins = ['#f0cba4', '#e0b086', '#c48e60', '#8a5a3a', '#f6dcbe'];
  const hairs = ['#2a1a10', '#4a3020', '#141414', '#9a7a3a', '#6a6a6a', '#d0b060'];
  const RH = 16;
  for (let row = 0; row < 256 / RH; row++) {
    const y0 = row * RH;
    c.fillStyle = '#3c3c42'; c.fillRect(0, y0, 1024, RH);
    c.fillStyle = '#2a2a2e'; c.fillRect(0, y0 + RH - 4, 1024, 4);      // ombra del gradino
    const off = (row % 2) * 6;
    for (let i = 0; i < 86; i++) {
      const empty = rnd() < 0.08, x = off + i * 12 + (rnd() - 0.5) * 2;
      const sh = shirts[Math.floor(rnd() * shirts.length)], sk = skins[Math.floor(rnd() * skins.length)], hr = hairs[Math.floor(rnd() * hairs.length)];
      const scarf = rnd() < 0.12, flag = rnd() < 0.025, jumper = rnd() < 0.7, bald = rnd() < 0.12;
      if (empty) continue;
      const up = frame === 1 && jumper ? 3 : 0, cx = x + 5, hy = y0 + 6.5 - up;
      // braccia: giu' lungo i fianchi, oppure alzate quando esultano
      c.strokeStyle = sh; c.lineWidth = 2.4; c.lineCap = 'round';
      if (up) { c.beginPath(); c.moveTo(cx - 4, y0 + 10 - up); c.lineTo(cx - 6, y0 + 1 - up); c.moveTo(cx + 4, y0 + 10 - up); c.lineTo(cx + 6, y0 + 1 - up); c.stroke(); c.fillStyle = sk; c.fillRect(cx - 7, y0 - up, 2, 2); c.fillRect(cx + 5, y0 - up, 2, 2); }
      c.fillStyle = sh; c.beginPath(); c.ellipse(cx, y0 + 12 - up, 5.4, 4.4, 0, Math.PI, 0); c.fill(); c.fillRect(x - 0.4, y0 + 12 - up, 10.8, 2 + up);
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(cx, y0 + 12 - up, 5.4, 4.4, 0, Math.PI, 0); c.stroke();
      c.fillStyle = sk; c.beginPath(); c.arc(cx, hy, 3.3, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.arc(cx, hy, 3.3, 0, Math.PI * 2); c.stroke();
      if (!bald) { c.fillStyle = hr; c.beginPath(); c.arc(cx, hy - 0.9, 3.4, Math.PI * 1.02, Math.PI * 1.98); c.fill(); }
      c.fillStyle = '#222'; c.fillRect(cx - 1.6, hy - 0.2, 0.9, 0.9); c.fillRect(cx + 0.8, hy - 0.2, 0.9, 0.9); // occhi
      if (up) { c.fillStyle = '#6a2020'; c.fillRect(cx - 0.8, hy + 1.4, 1.8, 1.2); } // bocca aperta: urlano
      if (scarf) { c.fillStyle = shirts[Math.floor(rnd() * 3)]; if (up) c.fillRect(x - 3, y0 - 4, 16, 3); else c.fillRect(x + 1, y0 + 9.5, 8, 2.2); }
      if (flag) { c.fillStyle = '#ddd'; c.fillRect(cx + 5, y0 - 10 - up, 1, 18); c.fillStyle = shirts[Math.floor(rnd() * shirts.length)]; c.fillRect(cx + 6, y0 - 10 - up + (up ? 2 : 0), 12, 7); c.fillStyle = shirts[1]; c.fillRect(cx + 6, y0 - 7 - up + (up ? 2 : 0), 12, 2); }
    }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; return t;
}
function crowdPair(seed, rx, ry) { const a = crowdTexture(seed, 0), b = crowdTexture(seed, 1); for (const t of [a, b]) t.repeat.set(rx, ry); return [a, b]; }
let crowdExc = 0, crowdPh = 0;
function updateCrowd(dt, exc) { // exc 0..1: quanto e' eccitato il pubblico (azione vicino alla porta, gol)
  crowdExc = Math.max(exc, crowdExc - dt * 0.4); crowdPh += dt;
  // v91: si salta solo sui gol, piu' piano e a settori sfasati (prima tutta la tribuna insieme sembrava tremare)
  crowdAll.forEach((cr, i) => {
    const jump = crowdExc > 0.85 ? Math.floor(crowdPh * 1.6 + i * 0.37 + (i % 3) * 0.5) % 2 : 0;
    const tx = cr.tex[jump]; if (cr.mat.map !== tx) { cr.mat.map = tx; cr.mat.needsUpdate = true; }
  });
}
const SD = 17, SLOPE = Math.atan(0.6); // profondita' e pendenza degli spalti
const smallStad = [], crowdMats = [];
// v127: bordi degli spalti: corridoio scuro dietro il parapetto e muretto in cima (prima la fila di teste tagliata a meta' dal bordo faceva una riga tratteggiata che sfarfallava)
const railMat = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 4; const c = cv.getContext('2d'); c.fillStyle = '#303036'; c.fillRect(0, 0, 4, 4); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }); })(); crowdMats.push(railMat);
function standEdges(m, width, hyp, ang, low) {
  const up = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.55), railMat); up.rotation.x = Math.PI / 2 - ang; up.position.set(0, hyp / 2 + Math.sin(ang) * 0.27, Math.cos(ang) * 0.27); m.add(up);
  if (low) { const lo = new THREE.Mesh(new THREE.PlaneGeometry(width, 1.4), railMat); lo.position.set(0, -hyp / 2 + 0.7, 0.03); m.add(lo); }
}
function stand(width, yaw, x, z, seed) {
  const pair = crowdPair(seed, width / 90, 1);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, SD / Math.cos(SLOPE)), new THREE.MeshBasicMaterial({ map: pair[0] })); crowdAll.push({ mat: m.material, tex: pair });
  // piano che sale allontanandosi dal campo; yaw lo gira verso il campo
  m.rotation.order = 'YXZ'; m.rotation.y = yaw; m.rotation.x = -Math.PI / 2 + SLOPE;
  m.position.set(x, 1.3 + SD * 0.3, z); scene.add(m); smallStad.push(m); crowdMats.push(m.material); standEdges(m, width, SD / Math.cos(SLOPE), SLOPE, false);
}
stand(W + 70, 0, 0, -HL - 5 - SD / 2, 11);
stand(W + 70, Math.PI, 0, HL + 5 + SD / 2, 23);
stand(L + 10, -Math.PI / 2, HW + 18 + SD / 2, 0, 37);
stand(L + 10, Math.PI / 2, -HW - 18 - SD / 2, 0, 41);
{ // prato oltre le linee laterali (lo spazio in piu' a fianco del radar)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W + 36, L + 10), new THREE.MeshLambertMaterial({ color: 0x4a8f33 }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.002; m.receiveShadow = true; scene.add(m); outerGrass = m;
}

// ---------- giocatori: omini "alla Sensible" ----------
const TEAM_COLORS = [
  { shirt: 0xd8262a, shorts: 0xffffff, socks: 0xd8262a },
  { shirt: 0x2a62d8, shorts: 0x1a1a40, socks: 0x2a62d8 },
];
let GK_COLORS = [{ shirt: 0xe8c21e, shorts: 0x111111, socks: 0xe8c21e }, { shirt: 0xff7f11, shorts: 0x111111, socks: 0xff7f11 }];
// v51: maglie dei portieri a caso, diverse tra loro e lontane dai colori delle squadre (rosso, blu) e del prato (verde)
const GK_PALETTE = [[0xe8c21e, 0x111111], [0xff7f11, 0x111111], [0x8e44ad, 0x111111], [0xff5fa2, 0x2a2a2a], [0x9a9a9a, 0x111111], [0x1a1a1a, 0x1a1a1a], [0x2ad1d1, 0x111111], [0xc9b28a, 0x3a2a1a]];
function pickGkColors() {
  // v101: i portieri non devono somigliare a nessuna delle due squadre in campo (prima: Verona giallo e portiere giallo)
  const teamCols = [...kitMain(TEAM_COLORS[0] || {}), ...kitMain(TEAM_COLORS[1] || {})].filter(c => c != null);
  const far = i => Math.min(...teamCols.map(c => colDist(GK_PALETTE[i][0], c)));
  const idx = GK_PALETTE.map((_, i) => i), good = idx.filter(i => far(i) >= 110).sort(() => Math.random() - 0.5);
  const ranked = good.length >= 2 ? good : idx.sort((x, y) => far(y) - far(x));
  const a = ranked[0]; let b = ranked.find(i => i !== a && colDist(GK_PALETTE[i][0], GK_PALETTE[a][0]) >= 110) ?? ranked[1];
  GK_COLORS = [a, b].map(i => ({ shirt: GK_PALETTE[i][0], shorts: GK_PALETTE[i][1], socks: GK_PALETTE[i][0] }));
}
const SKIN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac];
const SKIN_SW = [[0xf1c27d, 0xffdbac, 0xe0ac69], [0xffdbac, 0xf6d0a0], [0x6b4423, 0x8d5524, 0x5a3820]]; // v76: SWOS: 0 chiara, 1 bionda, 2 scura
const HAIR = [0x2b1a0e, 0x5a3a1a, 0xd8b45a, 0x111111, 0x9a4a1a];
const blobGeo = new THREE.CircleGeometry(0.45, 16);
const blobMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 });

// omini "stile SWOS, dettaglio moderno" (v19): testa con orecchie e naso, capelli veri in 5 stili,
// maglia con colletto, numero sulla schiena, calzettoni con la fascia, scarpe sagomate, ombra morbida
const numTex = {};
function numberTexture(n, color) {
  const key = n + color;
  if (numTex[key]) return numTex[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const c = cv.getContext('2d');
  c.font = 'bold 56px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 9; c.strokeStyle = color === '#111111' ? 'rgba(255,255,255,.9)' : 'rgba(0,0,0,.85)'; c.strokeText(String(n), 32, 35);
  c.fillStyle = color; c.fillText(String(n), 32, 35);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return (numTex[key] = t);
}
// ombra morbida (sfumata ai bordi)
const softShadowTex = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 4, 32, 32, 31);
  gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(0.8, 'rgba(0,0,0,.52)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); // ombra netta, stile anni '90
  c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
})();
const softShadowMat = new THREE.MeshBasicMaterial({ map: softShadowTex, transparent: true, depthWrite: false });
const GEO = {
  // v29 "chunky": arti e busto piu' robusti, si leggono meglio dall'alto
  thigh: new THREE.CapsuleGeometry(0.115, 0.22, 4, 10),
  shin: new THREE.CapsuleGeometry(0.095, 0.22, 4, 10),
  band: new THREE.CylinderGeometry(0.1, 0.1, 0.07, 12),
  boot: new THREE.CapsuleGeometry(0.08, 0.14, 4, 8),
  shorts: new THREE.CylinderGeometry(0.24, 0.26, 0.24, 16),
  torso: new THREE.CapsuleGeometry(0.24, 0.24, 6, 16),
  collar: new THREE.TorusGeometry(0.085, 0.022, 6, 16),
  upper: new THREE.CapsuleGeometry(0.085, 0.15, 4, 10),
  fore: new THREE.CapsuleGeometry(0.075, 0.15, 4, 10),
  neck: new THREE.CylinderGeometry(0.07, 0.08, 0.1, 10),
  head: new THREE.SphereGeometry(0.2, 20, 16),
  ear: new THREE.SphereGeometry(0.045, 8, 6),
  nose: new THREE.SphereGeometry(0.032, 8, 6),
  hairShort: new THREE.SphereGeometry(0.214, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
  hairBuzz: new THREE.SphereGeometry(0.205, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.4),
  hairLongTop: new THREE.SphereGeometry(0.218, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
  hairLongBack: new THREE.CapsuleGeometry(0.13, 0.12, 4, 10),
  curl: new THREE.SphereGeometry(0.065, 8, 6),
  number: new THREE.PlaneGeometry(0.36, 0.36),
  eye: new THREE.SphereGeometry(0.026, 8, 6),
  brow: new THREE.BoxGeometry(0.07, 0.014, 0.02),
  mouth: new THREE.BoxGeometry(0.075, 0.016, 0.02),
  beard: new THREE.SphereGeometry(0.205, 18, 10, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.32),
  shadow: new THREE.PlaneGeometry(1, 1),
};
const matCache = {};
const toonGradEarly = (() => { const d = new Uint8Array([110, 185, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const stripeCache = {};
function stripeMat(a, b) { // strisce verticali tutto intorno al busto
  const key = a + '_' + b; if (stripeCache[key]) return stripeCache[key];
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 4; const c = cv.getContext('2d');
  for (let i = 0; i < 12; i++) { c.fillStyle = hexCss(i % 2 ? b : a); c.fillRect(i * 128 / 12, 0, 128 / 12 + 0.5, 4); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
  return (stripeCache[key] = new THREE.MeshToonMaterial({ map: t, gradientMap: toonGradEarly }));
}
const kitTex = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return new THREE.MeshToonMaterial({ map: t, gradientMap: toonGradEarly }); };
const kitMats = {};
function kitMat(k) { // v131: busto e maniche disegnati (fasce, croci, meta', bande...)
  const key = kitKey(k); if (kitMats[key]) return kitMats[key];
  const torso = kitTex(1024, 256, c => paintTorso(c, k, 1024, 256)); torso.map.offset.x = 0.5; // il davanti e' al centro del disegno
  return (kitMats[key] = { torso, slv: [0, 1].map(i => { const m = kitTex(64, 64, c => paintSleeve(c, k, i, 64, 64)); m.map.offset.x = 0.5; return m; }) });
}
const lam = col => matCache[col] || (matCache[col] = new THREE.MeshToonMaterial({ color: col, gradientMap: toonGradEarly })); // v29: colori pieni (v90: tre toni da cartone)
// ---------- v70: finestrella del cambio: primo piano a pixel dei due che si battono il cinque e del quarto uomo con la lavagnetta ----------
const cutCam = new THREE.PerspectiveCamera(34, 16 / 10, 0.3, 400);
const CW = 704, CH = 440; // v117: riquadro del cambio a risoluzione piena, non piu' a pixel
const cutRT = new THREE.WebGLRenderTarget(CW, CH, { samples: 4 });
const cutBox = document.createElement('div'); cutBox.id = 'cutbox';
cutBox.innerHTML = '<canvas width="' + CW + '" height="' + CH + '"></canvas><div class="cutcap"><span class="out"></span><span class="in"></span></div>';
document.body.appendChild(cutBox);
const cutCv = cutBox.querySelector('canvas'), cutCtx = cutCv.getContext('2d'), cutImg = cutCtx.createImageData(CW, CH), cutBuf = new Uint8Array(CW * CH * 4);
let cutKey = '';
function drawCutscene() {
  const sq = game && !replay && game.subSeq, L = sq ? sq.list : [];
  const on = !!L.length && (sq.T || 0) > 0.6 && settings.sprites !== 'swos' && !menuName; // v104: con la panchina aperta il riquadro si chiude; v110: compare dopo un attimo e mostra tutti i cambi insieme
  cutBox.classList.toggle('show', on); document.body.classList.toggle('cutting', on);
  if (!on) return;
  const key = L.map(o => o.outNum + '-' + o.inNum).join('/');
  if (key !== cutKey) { cutKey = key; cutBox.querySelector('.out').innerHTML = L.map(o => `⬅ ${o.outNum} ${o.outName}`).join('<br>'); cutBox.querySelector('.in').innerHTML = L.map(o => `${o.inNum} ${o.inName} ➡`).join('<br>'); }
  const lx = S.SUB_LINE.x, sc = playerScale * (settings.playerScale || 1), n = L.length, span = (n - 1) * S.SUB_GAP;
  cutCam.position.set(lx + (5.2 + span * 0.9) * sc, (1.55 + span * 0.12) * sc, 0.4); cutCam.lookAt(lx - 0.5, 1.15 * sc, 0);
  renderer.setRenderTarget(cutRT); renderer.render(scene, cutCam); renderer.setRenderTarget(null);
  renderer.readRenderTargetPixels(cutRT, 0, 0, CW, CH, cutBuf);
  const d = cutImg.data;
  for (let y = 0; y < CH; y++) d.set(cutBuf.subarray((CH - 1 - y) * CW * 4, (CH - y) * CW * 4), y * CW * 4);
  cutCtx.putImageData(cutImg, 0, 0);
}

// ---------- v62: stadio grande (ispirato a San Siro), fari, orario della partita ----------
let bigStad = null; const lampMats = [], glows = [], bigLamps = [];
function spiralTexture() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = '#9a958c'; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = '#6d6961'; c.lineWidth = 14;
  for (let k = -256; k < 512; k += 48) { c.beginPath(); c.moveTo(k, 256); c.lineTo(k + 256, 0); c.stroke(); }
  c.strokeStyle = '#b9b4aa'; c.lineWidth = 4;
  for (let k = -256; k < 512; k += 48) { c.beginPath(); c.moveTo(k + 9, 256); c.lineTo(k + 265, 0); c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 5); return t;
}
function facadeTexture(seed) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 32; const c = cv.getContext('2d');
  c.fillStyle = '#3b3e45'; c.fillRect(0, 0, 512, 32);
  const cols = ['#1d3fa8', '#111', '#e8e8e8', '#c8262a', '#f2c200'];
  for (let x = 0; x < 512; x += 64) { c.fillStyle = cols[(x / 64 + seed) % cols.length]; c.fillRect(x + 4, 8, 56, 16); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}
function lampTexture() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const c = cv.getContext('2d');
  c.fillStyle = '#222'; c.fillRect(0, 0, 128, 64);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) { const g = c.createRadialGradient(8 + x * 16, 8 + y * 16, 1, 8 + x * 16, 8 + y * 16, 7); g.addColorStop(0, '#fff'); g.addColorStop(1, '#bbb'); c.fillStyle = g; c.beginPath(); c.arc(8 + x * 16, 8 + y * 16, 6.5, 0, Math.PI * 2); c.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const glowTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.2, 'rgba(255,250,220,.55)'); g.addColorStop(1, 'rgba(255,250,220,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();
function addGlow(parent, x, y, z, size) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  sp.position.set(x, y, z); sp.scale.set(size, size, 1); parent.add(sp); glows.push(sp); return sp;
}
// fari dello stadio piccolo: quattro torri agli angoli
const smallLights = new THREE.Group(); scene.add(smallLights);
{
  const lt = lampTexture();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (HW + 26), z = sz * (HL + 14), h = 40;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.8, h, 10), lam(0x8d9196)); pole.position.set(x, h / 2, z); smallLights.add(pole);
    const head = new THREE.Group(); head.position.set(x, h + 2, z); head.lookAt(0, 0, 0); smallLights.add(head);
    const m = new THREE.MeshBasicMaterial({ map: lt, color: 0x777777 }); lampMats.push(m);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 0.4), [lam(0x555555), lam(0x555555), lam(0x555555), lam(0x555555), m, lam(0x444444)]); head.add(panel);
    addGlow(head, 0, 0, 1.2, 26);
  }
}
function buildBigStadium(nT = 3) { // v95: nT = 3 anelli (grande) o 2 (medio)
  const gr = new THREE.Group(); scene.add(gr);
  const concrete = lam(0x8a867e), dark = lam(0x2d3036), red = lam(0xc0262a);
  // tre anelli sovrapposti: [distanza dal campo, profondita', pendenza, quota di partenza]
  const tiers = [[8, 23, 0.5, 0.6], [22, 20, 0.66, 15.5], [35, 18, 0.85, 31]].slice(0, nT);
  const sides = [[W, 0, -HL, 0], [W, Math.PI, HL, 0], [L, -Math.PI / 2, HW, 1], [L, Math.PI / 2, -HW, 1]];
  let seed = 101;
  tiers.forEach(([off, depth, slope, y0], ti) => {
    for (const [len, yaw, pos, isSide] of sides) {
      const width = len + 2 * (off + depth) + 6, ang = Math.atan(slope), hyp = depth / Math.cos(ang);
      const pair = crowdPair(seed += 7, width / 70, Math.max(1, Math.round(hyp / 16)));
      const mat = new THREE.MeshBasicMaterial({ map: pair[0] }); crowdMats.push(mat); crowdAll.push({ mat, tex: pair });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(width, hyp), mat);
      m.rotation.order = 'YXZ'; m.rotation.y = yaw; m.rotation.x = -Math.PI / 2 + ang;
      const d = Math.sign(pos) * (Math.abs(pos) + off + depth / 2), y = y0 + depth * slope / 2;
      if (isSide) m.position.set(d, y, 0); else m.position.set(0, y, d);
      gr.add(m); standEdges(m, width, hyp, ang, true); if (!isSide && ti >= 1) m.userData.endS = Math.sign(pos); // v151
      // parapetto con gli striscioni davanti a ogni anello
      const fh = ti ? 3.2 : 1.2, fm = new THREE.Mesh(new THREE.PlaneGeometry(width, fh), new THREE.MeshBasicMaterial({ map: (() => { const t = facadeTexture(ti + (isSide ? 2 : 0)); t.repeat.set(width / 40, 1); return t; })() }));
      crowdMats.push(fm.material);
      fm.rotation.y = yaw; const fd = Math.sign(pos) * (Math.abs(pos) + off - 0.05);
      if (isSide) fm.position.set(fd, y0 - fh / 2 + 0.4, 0); else fm.position.set(0, y0 - fh / 2 + 0.4, fd);
      gr.add(fm); if (!isSide && ti >= 1) fm.userData.endS = Math.sign(pos);
      if (isSide && pos > 0 && ti >= 1) m.userData.near = fm.userData.near = true;
      if (isSide && pos < 0 && ti >= 1) m.userData.nearL = fm.userData.nearL = true; /* v102: anche le tribune dal lato del tunnel */ // nascosti quando la telecamera TV e' da quel lato
    }
  });
  // muro esterno (v109: senza tetto ne' travi rosse)
  const R = nT === 3 ? 56 : 42, roofY = nT === 3 ? 52 : 34;
  for (const [len, yaw, pos, isSide] of sides) {
    const wl = len + 2 * R + 10;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(wl, roofY, 1.5), concrete); wall.rotation.y = yaw;
    const d = Math.sign(pos) * (Math.abs(pos) + R); if (isSide) wall.position.set(d, roofY / 2, 0); else wall.position.set(0, roofY / 2, d); gr.add(wall); if (isSide && pos > 0) wall.userData.near = true; if (isSide && pos < 0) wall.userData.nearL = true; if (!isSide) wall.userData.endS = Math.sign(pos);
    // fari in cima al muro
    const lm = new THREE.MeshBasicMaterial({ color: 0x777777 }); lampMats.push(lm);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(len * 0.8, 0.7, 0.9), lm); strip.rotation.y = yaw;
    const sd = Math.sign(pos) * (Math.abs(pos) + R - 1.2); if (isSide) strip.position.set(sd, roofY + 0.4, 0); else strip.position.set(0, roofY + 0.4, sd); if (isSide) strip.userData[pos > 0 ? 'near' : 'nearL'] = true; else strip.userData.endS = Math.sign(pos); gr.add(strip); /* v109: i fari stanno in cima al muro esterno (prima sotto il tetto) */
    for (let k = -3; k <= 3; k++) { const t = k * len * 0.8 / 7; if (isSide) addGlow(gr, sd, roofY + 0.2, t, 16); else addGlow(gr, t, roofY + 0.2, sd, 16); const gw = glows[glows.length - 1]; if (isSide) gw.userData[pos > 0 ? 'glowN' : 'glowL'] = true; else gw.userData.glowE = Math.sign(pos); bigLamps.push(gw); } /* v125: l'alone segue il suo muro (nascosto con lui) */
  }
  // le torri cilindriche con le rampe a spirale agli angoli
  const sp = spiralTexture();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, roofY + 8, 24), new THREE.MeshLambertMaterial({ map: sp }));
    tw.position.set(sx * (HW + R - 2), (roofY + 8) / 2, sz * (HL + R - 2)); tw.userData.top = true; gr.add(tw);
  }
  // striscioni in curva
  const ban = (txt, colA, colB) => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64; const c = cv.getContext('2d');
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? colA : colB; c.fillRect(i * 64, 0, 64, 64); }
    c.fillStyle = '#fff'; c.font = 'bold 40px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeStyle = '#000'; c.strokeText(txt, 256, 34); c.fillText(txt, 256, 34);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
  for (const [sz, txt] of [[-1, 'FORZA RAGAZZI'], [1, 'PEPPE ULTRAS']]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(22, 2.8), new THREE.MeshBasicMaterial({ map: ban(txt, '#10205a', '#111') })); crowdMats.push(m.material);
    m.position.set(0, 15.3 + 1.7, sz * (HL + 21.6)); m.rotation.y = sz > 0 ? Math.PI : 0; gr.add(m);
  }
  return gr;
}
// luci della sera: quattro fari dagli angoli, ognuno fa la sua ombra (le 4 ombre a croce della notturna)
const floods = [];
for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
  const l = new THREE.DirectionalLight(0xfff6e8, 0); l.position.set(sx * 60, 75, sz * 80); l.target.position.set(0, 0, 0); scene.add(l); scene.add(l.target);
  l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 260 }); l.shadow.camera.updateProjectionMatrix();
  l.shadow.bias = -0.0008; l.shadow.normalBias = 0.02; floods.push(l);
}
// flash e telefoni sugli spalti di sera
let flashPts = null;
const flashTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c = cv.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(cv); })();
function buildFlashes() {
  if (flashPts) { scene.remove(flashPts); flashPts = null; }
  const list = bigStad ? bigStad.children.filter(m => m.isMesh && m.material.map && m.geometry.type === 'PlaneGeometry' && m.geometry.parameters.height > 10) : smallStad;
  const pos = [], col = [], v = new THREE.Vector3();
  for (const m of list) { if (m.userData.near || m.position.x > HW + 5) continue; // v71: niente lampi sugli spalti alle spalle della telecamera TV (finivano sospesi davanti al campo)
    m.updateMatrixWorld(true); const { width, height } = m.geometry.parameters;
    for (let i = 0; i < 160; i++) { v.set((Math.random() - 0.5) * width, (Math.random() - 0.5) * height, 0.3).applyMatrix4(m.matrixWorld); pos.push(v.x, v.y, v.z); col.push(0, 0, 0); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  flashPts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.45, map: flashTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); // v71: lampi tondi e piccoli
  flashPts.userData.t = new Float32Array(pos.length / 3); scene.add(flashPts);
}
function updateFlashes(dt) {
  if (!flashPts) return; flashPts.visible = !S.C5 && curTod() === 'night' && !(camera === orthoCam && !replay);
  if (!flashPts.visible || !dt) return;
  const c = flashPts.geometry.attributes.color, T = flashPts.userData.t, n = T.length;
  for (let i = 0; i < n; i++) {
    if (T[i] > 0) { T[i] -= dt; const k = T[i] > 0 ? (i % 3 === 0 ? 0.35 : Math.min(1, T[i] * 8)) : 0; c.setXYZ(i, k, k, k * 0.95); }
    else if (Math.random() < (i % 3 === 0 ? 0.004 : 0.0015)) T[i] = i % 3 === 0 ? 3 + Math.random() * 6 : 0.12; // telefoni accesi (fissi) o flash (un lampo)
  }
  c.needsUpdate = true;
}
function setSky(top, mid, low) {
  if (!skyGeo) return; const pos = skyGeo.attributes.position, col = skyGeo.attributes.color, T = new THREE.Color(top), M = new THREE.Color(mid), Lo = new THREE.Color(low);
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 820, c = y > 0.25 ? M.clone().lerp(T, Math.min(1, (y - 0.25) / 0.75)) : Lo.clone().lerp(M, Math.max(0, (y + 0.1) / 0.35)); col.setXYZ(i, c.r, c.g, c.b); }
  col.needsUpdate = true;
}
// la telecamera TV sta in tribuna dal lato x+: lassu' i due anelli alti e il muro le starebbero davanti
function stadiumCull(rc, force) {
  smallLights.visible = !S.C5 && !spaceOn() && !bigStad && !rc.isOrthographicCamera; // v64: dall'alto le torri faro (alte 40 m) finivano sopra il campo come quadrati chiari
  if (!bigStad || !bigStad.visible) return;
  const hide = rc.isPerspectiveCamera && rc.position.x > HW + 20, hideL = rc.isPerspectiveCamera && rc.position.x < -(HW + 12), top = !!force || !!rc.isOrthographicCamera, endH = force && Math.abs(rc.position.z) > HL + 8 ? Math.sign(rc.position.z) : 0 /* v151: in volo via il muro, i fari e gli anelli alti della curva da cui passa la telecamera (il fotogramma grigio e quello nero) */, key = hide + '/' + hideL + '/' + top + '/' + endH; // v96: tribune vicine nascoste solo se la telecamera e' oltre (come per la laterale)
  if (bigStad.userData.key === key) { lampNearCull(rc); return; } bigStad.userData.key = key;
  bigStad.traverse(o => { const u = o.userData; if (!(u.near || u.nearL || u.top || u.endS)) return; u.baseVis = !(u.near && hide) && !(u.nearL && hideL) && !(u.endS && u.endS === endH);
    o.visible = u.baseVis && !(u.top && top); }); if (tunnelGr) tunnelGr.visible = !hideL; // v109: niente piu' tetto; dall'alto (e in volo) si nascondono solo le torri agli angoli
  for (const g of bigLamps) g.userData.on = !top && curTod() !== 'day' && !(g.userData.glowN && hide) && !(g.userData.glowL && hideL) && !(g.userData.glowE && g.userData.glowE === endH); /* v125: gli aloni del muro nascosto spariscono con lui (le luci in mezzo al campo nella laterale larga) */
  lampNearCull(rc);
}
const _gw = new THREE.Vector3();
function lampNearCull(rc) { /* v125: un alone di 16 m a pochi metri dalla telecamera copre mezzo schermo (il flash nel volo sopra il muro a due anelli) */
  for (const g of bigLamps) { if (!g.userData.on) { g.visible = false; continue; } g.getWorldPosition(_gw); g.visible = _gw.distanceTo(rc.position) > 30; }
}
const stadGroups = {}; // v95: stadio grande (3 anelli) e medio (2 anelli)
function applyStadium() {
  const kind = curStadium(), big = kind === 'big' || kind === 'mid';
  if (big && !stadGroups[kind]) { lampMats.length = lampMats.length; stadGroups[kind] = buildBigStadium(kind === 'mid' ? 2 : 3); }
  for (const k in stadGroups) stadGroups[k].visible = false;
  bigStad = big ? stadGroups[kind] : null;
  if (bigStad) { bigStad.visible = true; bigStad.userData.key = null; }
  for (const m of smallStad) m.visible = !big;
  smallLights.visible = !big;
  if (S.C5) { for (const k in stadGroups) stadGroups[k].visible = false; for (const m of smallStad) m.visible = false; bigStad = null; buildHall(); } // v117: calcio a 5: palestra chiusa, niente tribune
  buildFlashes(); applyTod(); spaceApply(); volcanoApply();
}
let hall = null;
function buildHall() { // v117: palestra del calcio a 5: pavimento, muri chiari con fascia colorata, panche, niente pubblico
  if (hall) { hall.visible = true; return; }
  hall = new THREE.Group(); scene.add(hall);
  const flo = new THREE.Mesh(new THREE.PlaneGeometry(W + 400, L + 400), new THREE.MeshLambertMaterial({ color: 0x5b5e62 })); // v119: pavimento grigio neutro flo.rotation.x = -Math.PI / 2; flo.position.y = -0.02; hall.add(flo);
  // v118: niente muri: il campo resta aperto su uno spazio largo
  for (const sz of [-1, 1]) { const bench = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 8), new THREE.MeshLambertMaterial({ color: 0x555555 })); bench.position.set(-(HW + 4.5), 0.22, sz * 7); hall.add(bench); }
}
function applyTod() {
  const tod = curTod() || 'day', phone = settings.platform === 'touch';
  const T = {
    day:    { hemi: [0xffffff, 0x335533, 1.6], sun: [0xffffff, 1.4, -34, 58, 30], sky: [0x3a6db5, 0x8fb8df, 0xdfe9ef], crowd: 0xffffff, pano: 0xffffff, lamp: 0x777777, flood: 0, glow: 0 },
    sunset: { hemi: [0xffd2a8, 0x3a2a2a, 1.1], sun: [0xffa257, 1.9, -150, 30, 70], sky: [0x2b2f6a, 0xe4875c, 0xffd27a], crowd: 0xd9b49c, pano: 0xc98a70, lamp: 0xe8e2c8, flood: 0.3, glow: 0.6 }, // v105: al tramonto i fari sono gia' accesi a meta'
    night:  { hemi: [0x7484b4, 0x101810, 0.6], sun: [0xffffff, 0, -34, 58, 30], sky: [0x02040c, 0x0b1834, 0x1d2c4a], crowd: 0x9a9eb8, pano: 0x2a3048, lamp: 0xffffff, flood: 0.62, glow: 1 },
  }[tod];
  hemi.color.setHex(T.hemi[0]); hemi.groundColor.setHex(T.hemi[1]); hemi.intensity = T.hemi[2];
  sun.color.setHex(T.sun[0]); sun.intensity = T.sun[1] * (WX.kind === 'heavy' ? 0.55 : WX.kind ? 0.72 : 1); sun.position.set(T.sun[2], T.sun[3], T.sun[4]); sun.castShadow = T.sun[1] > 0;
  sun.shadow.camera.far = 400; sun.shadow.camera.updateProjectionMatrix();
  { // v104: cielo secondo il tempo: sereno col campo asciutto, velato col morbido, coperto con pioggia, fango e ghiaccio (con le nuvole)
    const pt = game && game.cfg.pitchType, cl = { FANGOSO: 0.85, BAGNATO: 0.72, GHIACCIATO: 0.62, MORBIDO: 0.32, NORMALE: 0.12 }[pt] ?? 0;
    const grey = tod === 'night' ? [0x0b0d12, 0x161a22, 0x1e222a] : tod === 'sunset' ? [0x4a4652, 0x8a7a78, 0xa89a90] : [0x7d858f, 0xa3a9b0, 0xc3c7cb];
    const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex(), kk = cl * (tod === 'night' ? 0.5 : 0.85);
    const sky = T.sky.map((c, i) => mix(c, grey[i], kk));
    setSky(...sky); scene.background = new THREE.Color(sky[1]); buildClouds(cl, tod);
  }
  { // v90: ombra delle porte dalla posizione del sole (pranzo corta, tramonto lunga, sera debole sotto i fari)
    const [sx, sy, sz] = [T.sun[2], T.sun[3], T.sun[4]], hz = Math.hypot(sx, sz) || 1, len = THREE.MathUtils.clamp(S.PITCH.goalH * hz / sy, 0.4, 7);
    const ox = -sx / hz * len, oz = -sz / hz * len;
    const kh = len / S.PITCH.goalH; // v107: ombra proiettata: per ogni metro d'altezza si sposta di kh metri nella direzione opposta al sole
    for (const G of goalShadows) updateGoalShadow(G, ox / len * kh, oz / len * kh);
    goalShadowFrameMat.opacity = tod === 'night' ? 0.16 : tod === 'sunset' ? 0.4 : 0.34; goalShadowNetMat.opacity = tod === 'night' ? 0.13 : tod === 'sunset' ? 0.32 : 0.27;
  }
  for (const m of crowdMats) m.color.setHex(T.crowd);
  if (panoMat) panoMat.color.setHex(T.pano);
  for (const m of lampMats) m.color.setHex(T.lamp);
  for (const g of glows) { g.visible = T.glow > 0; g.material.opacity = T.glow; }
  if (bigStad) bigStad.userData.key = null;
  const clW = { FANGOSO: 0.85, BAGNATO: 0.72, GHIACCIATO: 0.62, MORBIDO: 0.32, NORMALE: 0.12 }[game && game.cfg.pitchType] ?? 0;
  const fl = tod === 'sunset' ? T.flood + clW * 0.3 : T.flood; if (tod === 'sunset') hemi.intensity = T.hemi[2] + clW * 0.3; // v105: campo scuro (fango, pioggia) al tramonto: un po' piu' di luce
  floods.forEach((l, i) => { l.intensity = fl; l.castShadow = fl > 0 && (!phone || i === 0); });
  if (S.C5) c5Env(); // v118: calcio a 5: palestra neutra
}
function c5Env() { // v119: calcio a 5: sfondo neutro da palestra, niente cielo, panorama, fari o lampade; luce uniforme senza oggetti
  for (const m of [skyMesh, groundMesh]) if (m) m.visible = false;
  if (panoMat) panoMat.visible = false;
  smallLights.visible = false; for (const g of bigLamps) g.visible = false; for (const g of glows) g.visible = false;
  scene.background = new THREE.Color(0x4a4d52); if (scene.fog) scene.fog = null;
  hemi.color.setHex(0xffffff); hemi.groundColor.setHex(0x55585c); hemi.intensity = 1.9;
  floods.forEach(l => { l.intensity = 0; l.castShadow = false; });
}

let cloudGr = null, cloudTex = null;
function buildClouds(cl, tod) { // v104: nuvolette sul cielo: poche e bianche col sereno, tante e grigie col tempo brutto
  if (cloudGr) { scene.remove(cloudGr); cloudGr.traverse(o => o.material && o.material.dispose()); cloudGr = null; }
  if (!cloudTex) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d');
    for (let i = 0; i < 9; i++) { const x = 50 + i * 20 + Math.sin(i * 7) * 10, y = 70 - Math.abs(4 - i) * 5 + Math.cos(i * 3) * 6, r = 34 - Math.abs(4 - i) * 3;
      const gr = c.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
    cloudTex = new THREE.CanvasTexture(cv); cloudTex.colorSpace = THREE.SRGBColorSpace; }
  const n = Math.round(3 + cl * 22); if (spaceOn && typeof spaceOn === 'function' && spaceOn()) return;
  cloudGr = new THREE.Group(); let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const col = new THREE.Color(tod === 'night' ? 0x2a2f3a : tod === 'sunset' ? 0xf0c0a0 : 0xffffff).lerp(new THREE.Color(tod === 'night' ? 0x1a1d24 : 0x8a8f96), cl);
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, el = (10 + r() * 30) * Math.PI / 180, R = 600 + r() * 120;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, color: col, transparent: true, opacity: (tod === 'night' ? 0.45 : 0.75) + cl * 0.2, depthWrite: false, fog: false }));
    sp.position.set(Math.cos(a) * Math.cos(el) * R, Math.sin(el) * R, Math.sin(a) * Math.cos(el) * R); const w = 140 + r() * 160 + cl * 120; sp.scale.set(w, w * 0.45, 1); sp.renderOrder = -9; cloudGr.add(sp); }
  scene.add(cloudGr);
}
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x101010, side: THREE.BackSide });
const OUTLINED = new Set();
const HAIR_COLORS = [0x2b1a0e, 0x4a2c14, 0x6b4423, 0xf2c41a, 0x151515, 0x8a3a16, 0x3a2a1e]; // v54: biondo giallo oro (prima si confondeva con la pelle)
// v54: capelli sempre ben distinti dalla pelle: se i colori sono troppo simili si scuriscono
const lumOf = c => 0.3 * ((c >> 16) & 255) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255);
function hairFor(skin, hair) {
  if (hair === 0xf2c41a) return lumOf(skin) > 150 ? 0xe8b400 : hair;          // biondo: sulla pelle chiara un oro piu' carico
  if (Math.abs(lumOf(skin) - lumOf(hair)) < 45) return 0x1c120a;              // troppo simili: castano scurissimo
  return hair;
}
const HAIR_STYLES = ['short', 'buzz', 'long', 'curly', 'bald'];
for (const k of ['thigh', 'shin', 'boot', 'shorts', 'torso', 'upper', 'fore', 'head', 'hairShort', 'hairBuzz', 'hairLongTop', 'hairLongBack']) OUTLINED.add(GEO[k]);
let playerScale = 1.12; // circa il 10% piu' piccoli della v18, come le proporzioni di SWOS

// v90: giocatori rifatti: via di mezzo tra gli omini di SWOS e un 3D morbido da cartone (testa un po' grande, maglia sagomata
// con colletto, pantaloncini svasati, mani, scarpe con la suola, capelli e barba scolpiti con il contorno) e aspetto reale del '97
const toonGrad = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
Object.assign(GEO, {
  torsoL: lathe([[0.0, -0.2], [0.17, -0.2], [0.21, -0.12], [0.235, 0.02], [0.255, 0.14], [0.25, 0.2], [0.2, 0.25], [0.09, 0.275], [0.0, 0.28]]),
  trouser: new THREE.CylinderGeometry(0.1, 0.085, 0.86, 14), // v95: pantalone dell'allenatore
  jacket: lathe([[0.0, -0.36], [0.2, -0.36], [0.205, -0.2], [0.215, -0.05], [0.25, 0.14], [0.245, 0.2], [0.2, 0.25], [0.09, 0.275], [0.0, 0.28]]),
  lapel: new THREE.BoxGeometry(0.05, 0.2, 0.015),
  sleeveU: new THREE.CylinderGeometry(0.075, 0.07, 0.3, 12), sleeveF: new THREE.CylinderGeometry(0.068, 0.06, 0.26, 12),
  shortLeg: new THREE.CylinderGeometry(0.128, 0.15, 0.32, 14), // v117: in alto piu' stretta, si raccorda con la vita /* v96: piu' alta: copre la coscia anche quando la gamba va indietro */ // v94: gamba dei pantaloncini, si muove con la coscia (niente piu' 'gonna')
  waist: lathe([[0.0, -0.15], [0.245, -0.15], [0.235, -0.07], [0.2, 0.04], [0.175, 0.12], [0.0, 0.12]]), // v117: si allarga in basso fino alle gambe dei pantaloncini (niente scalino) // v95: stretta come la maglia (niente 'pancia')
  shortsL: lathe([[0.0, -0.13], [0.275, -0.13], [0.265, -0.1], [0.235, 0.0], [0.205, 0.12], [0.19, 0.17], [0.0, 0.17]]), // v92: chiusi sopra (niente fascia trasparente) // v90b: punti dal basso in alto (prima le facce guardavano dentro: 'sedere di fuori')
  hand: new THREE.SphereGeometry(0.058, 10, 8),
  vcollar: new THREE.TorusGeometry(0.095, 0.022, 6, 14, Math.PI),
  sole: new THREE.BoxGeometry(0.115, 0.016, 0.24), // v117: suola sottile sotto la scarpa (prima sporgeva come una zattera)
  cap: new THREE.SphereGeometry(0.212, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.46),
  capThin: new THREE.SphereGeometry(0.204, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.44),
  fringe: new THREE.SphereGeometry(0.1, 12, 8),
  lock: new THREE.CapsuleGeometry(0.06, 0.16, 4, 8),
  tail: new THREE.CapsuleGeometry(0.045, 0.16, 4, 8),
  dread: new THREE.CapsuleGeometry(0.026, 0.22, 3, 6),
  jaw: (() => { // v149: la barba segue la mascella e passa sotto la bocca (prima copriva la bocca come una maschera)
    const g = new THREE.SphereGeometry(0.208, 24, 8, 0, Math.PI, 0, Math.PI), P = g.attributes.position;
    for (let i = 0, j = 0; j <= 8; j++) for (let k = 0; k <= 24; k++, i++) { const u = Math.abs(k / 24 - 0.5) * 2, q = Math.max(0, Math.min(1, (u - 0.16) / 0.42)), e = q * q * (3 - 2 * q), t = Math.PI * ((0.665 + (0.52 - 0.665) * e) * (1 - j / 8) + 0.88 * j / 8), f = k / 24 * Math.PI;
      P.setXYZ(i, -0.208 * Math.cos(f) * Math.sin(t), 0.208 * Math.cos(t), 0.208 * Math.sin(f) * Math.sin(t)); }
    g.computeVertexNormals(); return g; })(),
  goatee: new THREE.SphereGeometry(0.05, 10, 8),
  stache: new THREE.BoxGeometry(0.1, 0.022, 0.03),
  tie: new THREE.BoxGeometry(0.05, 0.26, 0.02),
  shirtV: (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.105, 0.12, 0, 0, -0.17, 0, 0.105, 0.12, 0], 3)); g.computeVertexNormals(); return g; })(), // v105: vera V di camicia, profonda fino a meta' petto
  cuff: new THREE.CylinderGeometry(0.064, 0.064, 0.035, 12),
  badge: new THREE.PlaneGeometry(0.09, 0.1),
});
// v127: pantaloncini in un pezzo solo, dalla vita all'orlo: una sola superficie che dal cavallo si divide in due gambe e segue le anche (prima vita e gambe erano tre pezzi, con lo scalino)
const [SHORTS_GEO, SHORTS_OUT] = (() => {
  const HALF = 12, N = HALF * 2, INN = 6, pos = [], w = [], out = [], idx = [], mixv = (a, b, k) => a + (b - a) * k, sm = k => k * k * (3 - 2 * k);
  const add = (x, y, z, b, h0, h1, o) => { pos.push(x, y, z); w.push(b, h0, h1); out.push(o); return pos.length / 3 - 1; };
  const rows = [[1.13, 0.196, 0.15], [1.06, 0.212, 0.16], [0.99, 0.228, 0.168], [0.92, 0.24, 0.174], [0.86, 0.247, 0.176], [0.81, 0.251, 0.176]], up = [];
  rows.forEach(([y, rx, rz]) => { const k = sm(Math.max(0, Math.min(1, (1.04 - y) / 0.2))), r = [];
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, x = Math.sin(a) * rx, z = Math.cos(a) * rz, sd = Math.max(-1, Math.min(1, x / 0.1)) * 0.5 + 0.5; r.push(add(x, y, z, 1 - k, k * (1 - sd), k * sd, y < 0.9 ? Math.min(1, Math.abs(x) / 0.12) : 1)); } up.push(r); });
  for (let j = 0; j + 1 < up.length; j++) for (let i = 0; i < N; i++) { const a = up[j][i], b = up[j][(i + 1) % N], c = up[j + 1][i], d = up[j + 1][(i + 1) % N]; idx.push(a, c, b, b, c, d); }
  const L = up[up.length - 1], [y0, rx0, rz0] = rows[rows.length - 1];
  for (const sd of [1, -1]) { // gambe: meta' anello esterno in comune con la vita, lato interno dal cavallo
    const top = []; for (let i = 0; i <= HALF; i++) top.push(L[sd > 0 ? i : (N - i) % N]);
    for (let i = 1; i < INN; i++) top.push(add(0, y0 + 0.012 * Math.sin(i / INN * Math.PI), -Math.cos(i / INN * Math.PI) * rz0, 0, 0.5, 0.5, 0));
    const M = top.length; let prev = top;
    for (let r = 1; r <= 4; r++) { const y = y0 - 0.045 * r, k = sm(Math.min(1, r / 3)), ring = [], cx = 0.134, ex = 0.13 + r * 0.0015, ez = 0.155 + r * 0.0015;
      for (let i = 0; i < M; i++) { const inner = i > HALF, a = inner ? Math.PI + (i - HALF) / INN * Math.PI : i / HALF * Math.PI, bx = inner ? 0.003 : Math.sin(a) * rx0, bz = Math.cos(a) * rz0;
        const x = Math.max(0.003, mixv(bx, cx + Math.sin(a) * ex, k)), z = mixv(bz, Math.cos(a) * ez, k), h = Math.min(1, 0.6 + r * 0.2); ring.push(add(sd * x, y, z, 0, sd < 0 ? h : 1 - h, sd > 0 ? h : 1 - h, inner ? 0 : Math.min(1, x / 0.08))); }
      const f = (a, b, c, d) => sd > 0 ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c);
      for (let i = 0; i < M; i++) f(prev[i], prev[(i + 1) % M], ring[i], ring[(i + 1) % M]); prev = ring; }
    const y = y0 - 0.17, lip = prev.map(v => add(sd * 0.134 + (pos[v * 3] - sd * 0.134) * 0.62, y, pos[v * 3 + 2] * 0.62, 0, sd < 0 ? 1 : 0, sd > 0 ? 1 : 0, 0)); // orlo che rientra verso la coscia
    for (let i = 0; i < M; i++) { const a = prev[i], b = prev[(i + 1) % M], c = lip[i], d = lip[(i + 1) % M]; sd > 0 ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  }
  const n = pos.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si.set([0, 1, 2, 0], i * 4); sw.set([w[i * 3], w[i * 3 + 1], w[i * 3 + 2], 0], i * 4); }
  const mk = P => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const g = mk(pos), nr = g.attributes.normal.array, P2 = pos.map((v, i) => v + nr[i] * 0.017 * out[(i / 3) | 0]); return [g, mk(P2)];
})();
const SHORTS_INV = [[0, 0, 0], [0.11, -0.9, 0], [-0.11, -0.9, 0]].map(v => new THREE.Matrix4().makeTranslation(...v));
function addShorts(col, body, hips) { const sk = new THREE.Skeleton([body, hips[0], hips[1]], SHORTS_INV.map(m => m.clone())), I = new THREE.Matrix4();
  for (const [g, mt] of [[SHORTS_GEO, lam(col)], [SHORTS_OUT, outlineMat]]) { const m = new THREE.SkinnedMesh(g, mt); m.frustumCulled = false; body.add(m); m.bind(sk, I); } }
/* v127: basette: una macchia di capelli sulla tempia davanti all'orecchio, che parte da sotto la calotta e finisce a meta' orecchio */
const BURN_GEO = [1, -1].map(sx => { const g = new THREE.SphereGeometry(0.2085, 5, 6, sx > 0 ? Math.PI - 0.42 : 0.12, 0.3, 0.84, Math.PI / 2 - 0.84); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), k = Math.max(0, 1 - y / 0.07); p.setZ(i, z + (0.05 - z) * 0.45 * k); } g.computeVertexNormals(); return g; });
const NAPE_GEO = (() => { const g = new THREE.SphereGeometry(0.2085, 12, 6, Math.PI * 1.5 - 0.95, 1.9, 1.2, 0.68), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i), k = Math.max(0, Math.min(1, (0.0 - y) / 0.063)), t = Math.abs(x) / 0.17; p.setY(i, y + k * t * t * 0.045); } g.computeVertexNormals(); return g; })(); /* sfumatura sulla nuca attaccata alla calotta */
for (const [g2, y0, hh] of [[GEO.torsoL, -0.2, 0.48], [GEO.upper, -0.16, 0.32]]) { const P = g2.attributes.position, U = g2.attributes.uv; for (let i = 0; i < P.count; i++) U.setY(i, (P.getY(i) - y0) / hh); } // v131: disegni della maglia in proporzione all'altezza
for (const k of ['torsoL', 'shortsL', 'shortLeg', 'waist', 'trouser', 'jacket', 'sleeveU', 'sleeveF', 'hand', 'cap', 'fringe', 'lock', 'tail', 'jaw', 'goatee']) OUTLINED.add(GEO[k]);
const badgeTex = {};
const badgeCv = {}; // v103: la tela dello stemma (serve anche alla scelta squadre)
function badgeTexture(a, b) { // stemmino inventato con i colori sociali (i loghi veri sono marchi registrati)
  const key = a + '_' + b; if (badgeTex[key]) return badgeTex[key];
  const cv = badgeCv[key] = document.createElement('canvas'); cv.width = 36; cv.height = 40; const c = cv.getContext('2d');
  const sh = () => { c.beginPath(); c.moveTo(3, 3); c.lineTo(33, 3); c.lineTo(33, 20); c.quadraticCurveTo(33, 34, 18, 38); c.quadraticCurveTo(3, 34, 3, 20); c.closePath(); };
  sh(); c.fillStyle = hexCss(a); c.fill(); c.save(); sh(); c.clip(); c.fillStyle = hexCss(b); for (let x = 3; x < 36; x += 10) c.fillRect(x, 0, 5, 40); c.restore();
  sh(); c.lineWidth = 3; c.strokeStyle = '#e8c040'; c.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return (badgeTex[key] = t);
}
const STYLE_FALLBACK = ['corti', 'rasati', 'medi', 'ricci', 'riga', 'corti', 'stempiato', 'lunghi'];
function coachColors(t) { // v90: allenatore in giacca e pantaloni, cravatta e stemmino coi colori della squadra
  const k = TEAM_COLORS[t], main = k.stripes != null && lumC(k.shirt) < 60 ? k.stripes : k.shirt, alt = k.stripes != null ? (main === k.stripes ? k.shirt : k.stripes) : k.acc ?? k.shorts;
  // v100: circa un allenatore su tre (sempre lo stesso per squadra) in camicia e pantaloni, senza giacca, maniche arrotolate
  const key = (match && (t ? match.t1 : match.t0)) || String(t); let h = 7; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const noJacket = h % 3 === 0, shirtCol = [0xf4f4f4, 0x9cc8ec, 0x1c1c1c][(h >> 3) % 3];
  const badgeB = alt === main ? 0xffffff : alt;
  if (noJacket) return { noJacket: true, young: true, shirt: shirtCol, shorts: 0x23262e, socks: 0x151515, tie: (h >> 5) % 2 ? main : null, badgeA: main, badgeB };
  // v105: piu' varieta': tuta della squadra, abito (blu notte, antracite o cammello, pantaloni di un altro tono), piumino lungo col brutto tempo
  if ((h >> 7) % 4 === 0) { const dk = new THREE.Color(main).multiplyScalar(0.55).getHex(); return { track: true, young: true, shirt: main, shorts: dk, socks: 0x151515, trim: 0xffffff, badgeA: main, badgeB }; }
  const pt = game && game.cfg && game.cfg.pitchType;
  if (pt === 'GHIACCIATO' || pt === 'FANGOSO' || pt === 'BAGNATO') return { puffer: true, shirt: [0x16191f, 0x1c2740, 0x2a2c30][(h >> 9) % 3], shorts: 0x1a1c22, socks: 0x151515, badgeA: main, badgeB };
  const jc = [0x1f2d52, 0x3b3f47, 0x8f7150][(h >> 9) % 3], tr = [0x15171c, 0x1c1e24, 0x2c2a2a][(h >> 9) % 3];
  return { shirt: jc, shorts: tr, socks: 0x151515, tie: main, badgeA: main, badgeB, lapel: new THREE.Color(jc).lerp(new THREE.Color(0xffffff), 0.22).getHex() };
}
const JK_STRIPE = new THREE.BoxGeometry(0.022, 0.24, 0.03);
const HAIR_DARK = [0x2b1a0e, 0x4a2c14, 0x151515, 0x3a2a1e, 0x6b4423]; // v132: nei dati di SWOS pelle 0 = chiaro coi capelli scuri: mai biondi o rossi a caso
// v157: di che nazione e' un giocatore: in carriera ce l'ha scritto, altrimenti si legge dall'archivio
let NATP = null; const teamName9 = {};
function nationOf(p, teamName) {
  if (p.nat) return p.nat; if (!NATP) { NATP = {}; for (const t of TEAMS) { teamName9[t.name] = t; const s = NATOF[t.key], L = t.p0 || t.players; if (s) L.forEach((q, i) => { const c = s[i]; if (c && c !== '.') { NATP[t.name + '|' + q.name] = NATKEYS[natIdx(c)]; } }); } }
  const T = teamName9[teamName]; if (T && T.league === 'NZ2526F') return T.key; const q = T && T.players.find(x => x.name === p.name); return (q && q.nat) || NATP[teamName + '|' + p.name] || (p.primavera ? 'N_ITALIA' : null); }
const nameHash = n => { let h = 7; for (const ch of String(n || '')) h = (h * 31 + ch.charCodeAt(0)) % 1000003; return h; };
function lookParams(p, teamName) { // v117: aspetto (pelle, capelli, taglio, barba) di un giocatore: lo stesso per il campo e per le faccine
  const coach = p.role === 'COACH';
  const lk0 = p.id + (p.look || 0), nh = nameHash(p.name), lk = p.name && p.role !== 'REF' && !coach ? nh : lk0; // v117: aspetto legato al nome (prima all'ordine in formazione: capelli che cambiavano)
  const T9 = p.skin != null && p.role !== 'REF' && !coach ? toneFor(nationOf(p, teamName), p.skin, lk) : null, skin = p.tone != null ? TONES[p.tone] : T9 ? TONES[T9.tone] : p.skin != null ? SKIN_SW[p.skin][lk % SKIN_SW[p.skin].length] : SKIN[(lk * 7) % SKIN.length]; // v76, v157
  const L = p.role === 'REF' || coach ? null : lookFor(teamName, p.name);
  let hair = p.hairCol != null ? p.hairCol : L ? HAIR_COL[L.h] : T9 && T9.hair != null ? T9.hair : p.skin === 1 ? 0xd9b040 : p.skin === 2 ? 0x111111 : hairFor(skin, p.skin === 0 ? HAIR_DARK[(lk * 5 + 3) % HAIR_DARK.length] : HAIR_COLORS[(lk * 5 + 3) % HAIR_COLORS.length]);
  if (L && Math.abs(lumOf(skin) - lumOf(hair)) < 30) hair = 0x141414;
  let style = L ? L.s : ({ short: 'corti', buzz: 'rasati', long: 'lunghi', curly: 'ricci', bald: 'calvo' }[p.hairStyle] || (STYLE_FALLBACK.includes(p.hairStyle) || p.hairStyle === 'calvo' || p.hairStyle === 'coda' ? p.hairStyle : null) || (p.skin === 2 ? (lk % 3 ? 'rasati' : 'corti') : STYLE_FALLBACK[(lk * 3 + (p.team ? 2 : 0)) % STYLE_FALLBACK.length]));
  const beard = L ? L.b : (p.role !== 'REF' && !coach && (lk * 13 + 5) % 6 === 0 ? ['corta', 'pizzetto', 'barba'][lk % 3] : null);
  if (!L && p.hairStyle == null && T9 && T9.straight && (style === 'ricci' || style === 'medi')) style = 'riga';
  return { lk, skin, hair, style, beard, eye: !!(T9 && T9.eye && p.tone == null) };
}
const FACE_CACHE = {};
function faceIcon(p, teamName, team = 0) { // v117: faccina accanto al nome (pelle, capelli, taglio e barba uguali al giocatore in campo)
  const q = { ...p, team }, k = [p.name, teamName, team, p.skin, p.hairStyle, p.hairCol, p.tone, p.nat].join('|'); if (FACE_CACHE[k]) return FACE_CACHE[k];
  const { skin, hair, style, beard, eye } = lookParams(q, teamName), cv = document.createElement('canvas'); cv.width = cv.height = 44; const c = cv.getContext('2d');
  const hx = n => '#' + n.toString(16).padStart(6, '0');
  c.fillStyle = hx(skin); c.beginPath(); c.ellipse(22, 24, 13, 15, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = hx(hair);
  const cap = (h, wid = 14.5) => { c.beginPath(); c.ellipse(22, 22, wid, 15.5, 0, Math.PI, 0); c.lineTo(22 + wid, 22 - 15.5 + h); c.ellipse(22, 22 - 15.5 + h + 6, wid, 6, 0, 0, Math.PI, true); c.fill(); };
  if (style === 'calvo') { }
  else if (style === 'rasati') { c.globalAlpha = 0.55; cap(5); c.globalAlpha = 1; }
  else if (style === 'stempiato') cap(5, 12);
  else if (style === 'lunghi' || style === 'coda') { cap(10, 15.5); c.fillRect(6.5, 18, 5, 16); c.fillRect(32.5, 18, 5, 16); }
  else if (style === 'ricci') { for (let i = 0; i < 9; i++) { const a = Math.PI + i * Math.PI / 8; c.beginPath(); c.arc(22 + Math.cos(a) * 13, 21 + Math.sin(a) * 13, 5, 0, Math.PI * 2); c.fill(); } }
  else cap(8);
  if (beard) { c.globalAlpha = beard === 'corta' ? 0.45 : 0.95; c.beginPath(); if (beard === 'pizzetto') c.ellipse(22, 37, 4, 3.5, 0, 0, Math.PI * 2); else { c.ellipse(22, 31, 12.5, 9, 0, 0.1, Math.PI - 0.1); c.lineTo(10, 28); c.ellipse(22, 29, 12, 4, 0, Math.PI, 0, true); } c.fill(); c.globalAlpha = 1; }
  c.fillStyle = '#1a1a1a'; c.beginPath(); if (eye) { c.ellipse(17, 25, 1.9, 1.25, 0, 0, Math.PI * 2); c.ellipse(27, 25, 1.9, 1.25, 0, 0, Math.PI * 2); } else { c.arc(17, 25, 1.6, 0, Math.PI * 2); c.arc(27, 25, 1.6, 0, Math.PI * 2); } c.fill();
  return (FACE_CACHE[k] = cv.toDataURL());
}
function makePlayerMesh(p, forceColors, opts = {}) {
  const coach = p.role === 'COACH';
  const c = forceColors || (p.role === 'GK' ? GK_COLORS[p.team] : TEAM_COLORS[p.team]);
  const { lk, skin, hair, style, beard, eye } = lookParams(p, p.teamName || (game && game.teams[p.team] && game.teams[p.team].name));
  // v149: altezza e corporatura vere (solo estetica: il gioco non cambia); arbitri e allenatori come prima
  const bd9 = p.name && p.role !== 'REF' && !coach ? bodyFor(p.teamName || (game && game.teams[p.team] && game.teams[p.team].name), p.name, p.role) : null;
  const tall = bd9 ? bd9.h / 182 : 1, wide = bd9 ? Math.max(0.9, Math.min(1.13, 1 + (bd9.w / (bd9.h * bd9.h / 1e4) - 23) * 0.04)) : 1;
  const mesh = (geo, col, parent, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, lam(col)); m.position.set(x, y, z); parent.add(m);
    if (OUTLINED.has(geo)) { const o = new THREE.Mesh(geo, outlineMat); o.scale.setScalar(1.1); m.add(o); } // contorno scuro sottile
    return m;
  };
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const hips = [], knees = [];
  const legTop = coach ? c.shorts : skin, legLow = coach ? c.shorts : c.socks;
  for (const sx of [-0.11, 0.11]) {
    const hip = new THREE.Group(); hip.position.set(sx, 0.9, 0); body.add(hip);
    if (!coach) mesh(GEO.thigh, legTop, hip, sx > 0 ? 0.006 : -0.006, -0.19).scale.set(0.88 * Math.min(1.04, wide), 0.97, 0.86 * Math.min(1.04, wide)); /* v127: non sbuca dal cavallo dei pantaloncini */
    else mesh(GEO.trouser, c.shorts, hip, 0, -0.41); // v95: allenatore: pantalone dritto, un pezzo solo, niente ginocchio
    const knee = new THREE.Group(); knee.position.y = -0.4; hip.add(knee);
    if (!coach) mesh(GEO.shin, legLow, knee, 0, -0.18).scale.set(wide, 1, wide);
    if (!coach) mesh(GEO.band, c.shorts === c.socks ? 0xffffff : c.shorts, knee, 0, -0.02);  // fascia in cima ai calzettoni
    const boot = mesh(GEO.boot, 0x151515, knee, 0, -0.41, 0.05); boot.rotation.x = Math.PI / 2;
    mesh(GEO.sole, coach ? 0x2a1a10 : 0xbfbfbf, knee, 0, -0.486, 0.05);
    hips.push(hip); knees.push(knee);
  }
  if (!coach) addShorts(c.shorts, body, hips); // v127: un pezzo solo
  if (coach && (c.noJacket || c.track)) mesh(GEO.waist, c.shorts, body, 0, 1.0).scale.set(1.0, 1, 0.74); // v106: anche l'allenatore in tuta o in camicia ha la vita dei pantaloni (prima un buco sotto la pancia) // v94: vita dei pantaloncini; le gambe sono attaccate alle cosce (v95: schiacciata come la maglia)
  // allenatore: niente pantaloncini; giacca lunga fino ai fianchi con i revers
  const jk = coach && !c.noJacket && !c.track; /* v100: con la giacca o solo in camicia; v105: anche tuta e piumino */
  const suit = jk && !c.puffer;
  const torso = jk ? mesh(GEO.jacket, c.shirt, body, 0, 1.3) : mesh(GEO.torsoL, c.shirt, body, 0, 1.3);
  if (jk) { torso.scale.set(0.93, c.puffer ? 1.5 : 1, c.puffer ? 0.8 : 0.72); if (c.puffer) torso.position.y = 1.16; // v105: giacca piu' snella; il piumino scende fino alle ginocchia
    if (suit) for (const sx of [-1, 1]) { const lp = new THREE.Mesh(GEO.lapel, lam(c.lapel || 0x3a3d44)); lp.scale.set(0.9, 1.45, 1); lp.position.set(sx * 0.06, 1.455, 0.236); lp.rotation.set(-0.12, 0, sx * 0.36); body.add(lp); } } /* revers piu' chiari lungo la V */ else if (coach) torso.scale.set(1.0, 1, 0.78); else torso.scale.set(1.1 * wide, 1, 0.78 * wide); // v92/v95: allenatore piu' snello, giacca coi revers
  if (c.stripes != null && p.role !== 'GK' && !coach) torso.material = stripeMat(c.shirt, c.stripes); // v76: maglie a strisce (Milan, Inter, Juve)
  const km = (c.pat || c.slv) && p.role !== 'GK' && !coach ? kitMat(c) : null; if (km && c.pat) torso.material = km.torso;
  const trim = c.trim != null ? c.trim : (lumOf(c.shirt) > 160 ? c.shorts : 0xffffff);
  if (!coach) { const col = mesh(GEO.vcollar, trim, body, 0, 1.56, 0.02); col.rotation.x = Math.PI / 2 + 0.25; } // colletto davanti (niente piu' anello giallo dietro la nuca)
  if (coach) { // abito: camicia bianca, cravatta e stemmino della squadra
    // v100: la camicia bianca stava dietro il contorno scuro della giacca (sembrava nera): ora e' davanti, con il colletto
    if (suit) { const v = new THREE.Mesh(GEO.shirtV, lam(0xf4f4f4)); v.position.set(0, 1.44, 0.232); v.rotation.x = -0.12; body.add(v); }
    if (!c.puffer && !c.track) for (const sx of [-1, 1]) { const cl = new THREE.Mesh(GEO.lapel, lam(suit ? 0xf4f4f4 : c.shirt)); cl.scale.set(1.5, 0.5, 1); cl.position.set(sx * 0.06, 1.555, suit ? 0.215 : 0.17); cl.rotation.set(-0.4, 0, sx * 0.95); body.add(cl); } // colletto piu' grande
    if (c.puffer || c.track) { const zc = mesh(GEO.waist, c.puffer ? c.shirt : c.shorts, body, 0, 1.57); zc.scale.set(0.55, 0.5, 0.5); } // collo alto (piumino) o della tuta
    if (c.track) { const zp = new THREE.Mesh(GEO.tie, lam(0xffffff)); zp.scale.set(0.25, 1.6, 1); zp.position.set(0, 1.36, 0.212); body.add(zp); } // cerniera della tuta
    if (c.tie != null && !c.puffer && !c.track) { const tie = mesh(GEO.tie, c.tie, body, 0, 1.4, suit ? 0.24 : 0.205); tie.scale.set(0.75, 1, 1); tie.rotation.x = -0.12; }
    if (jk || c.track) { const bd = new THREE.Mesh(GEO.badge, new THREE.MeshBasicMaterial({ map: badgeTexture(c.badgeA || 0x2040c0, c.badgeB || 0x111111), transparent: true }));
      bd.position.set(0.14, 1.43, c.track ? 0.21 : 0.236); body.add(bd); }
  }
  if (p.num && !coach) {
    const dark = c.stripes == null && lumOf(c.shirt) > 165; // v90: numero nero sulle maglie chiare
    const num = new THREE.Mesh(GEO.number, new THREE.MeshBasicMaterial({ map: numberTexture(p.num, dark ? '#111111' : '#ffffff'), transparent: true }));
    num.position.set(0, 1.33, -0.205 * Math.max(1, wide)); num.rotation.y = Math.PI; body.add(num);
    const fr = new THREE.Mesh(GEO.number, num.material); fr.scale.setScalar(0.38); fr.position.set(0.11, 1.44, 0.2 * Math.max(1, wide)); body.add(fr); // numerino sul petto
  }
  const shoulders = [], elbows = [];
  for (const sx of [-0.29, 0.29]) {
    const sh = new THREE.Group(); sh.position.set(sx * (1 + (wide - 1) * 0.8), 1.47, 0); body.add(sh);
    { const sm = mesh(coach ? GEO.sleeveU : GEO.upper, c.shirt, sh, 0, -0.13); sm.scale.set(wide, 1, wide); if (km && c.slv) sm.material = km.slv[sx > 0 ? 1 : 0]; }
    const el = new THREE.Group(); el.position.y = -0.28; sh.add(el);
    mesh(coach && !c.noJacket ? GEO.sleeveF : GEO.fore, p.role === 'GK' || (coach && !c.noJacket) ? c.shirt : skin, el, 0, -0.11).scale.set(wide, 1, wide); /* v100: senza giacca maniche arrotolate */
    if (coach && !c.noJacket && !c.track && !c.puffer) mesh(GEO.cuff, 0xf4f4f4, el, 0, -0.235); // v105: polsino bianco della camicia che spunta dalla manica
    mesh(GEO.hand, p.role === 'GK' ? (c.gloves || 0xf0f0f0) : skin, el, 0, -0.26); // v90: mani (si vedono nelle esultanze e nel batti 5)
    shoulders.push(sh); elbows.push(el);
  }
  let jkt = null; // v109: giacca della tuta per chi sta in panchina (colore della maglia piu' scuro, strisce bianche, cerniera, collo alto)
  if (opts.jacket && !coach) { const jc = new THREE.Color(c.shirt).multiplyScalar(0.5).getHex(); jkt = { all: [], side: [[], []] };
    const add = (o, sd) => { jkt.all.push(o); if (sd != null) jkt.side[sd].push(o); return o; };
    add(mesh(GEO.torsoL, jc, body, 0, 1.3, 0)).scale.set(1.18, 1.04, 0.86);
    const zp = add(new THREE.Mesh(GEO.tie, lam(0xffffff))); zp.scale.set(0.25, 1.7, 1); zp.position.set(0, 1.36, 0.236); body.add(zp);
    add(mesh(GEO.waist, jc, body, 0, 1.57)).scale.set(0.58, 0.55, 0.55);
    shoulders.forEach((sh, k) => { const sx = k ? 1 : -1, el = elbows[k];
      add(mesh(GEO.upper, jc, sh, 0, -0.13), k).scale.set(1.15, 1.03, 1.15); add(mesh(GEO.fore, jc, el, 0, -0.11), k).scale.set(1.13, 1.0, 1.13);
      const s1 = add(new THREE.Mesh(JK_STRIPE, lam(0xffffff)), k); s1.position.set(sx * 0.088, -0.13, 0); sh.add(s1);
      const s2 = add(new THREE.Mesh(JK_STRIPE, lam(0xffffff)), k); s2.position.set(sx * 0.078, -0.1, 0); s2.scale.y = 0.85; el.add(s2); }); }
  mesh(GEO.neck, skin, body, 0, 1.59);
  const headG = new THREE.Group(); headG.position.y = 1.8; headG.scale.setScalar(1.3 / Math.sqrt(tall)); body.add(headG); // testa grande come negli omini di SWOS
  const head = mesh(GEO.head, skin, headG); head.scale.set(1, 1.08, 1);
  mesh(GEO.ear, skin, headG, -0.198, 0, -0.01); mesh(GEO.ear, skin, headG, 0.198, 0, -0.01);
  mesh(GEO.nose, skin, headG, 0, -0.02, 0.2);
  for (const sx of [-0.068, 0.068]) {
    mesh(GEO.eye, 0xffffff, headG, sx, 0.035, 0.172).scale.set(1.2, eye ? 0.8 : 1, 0.6);
    mesh(GEO.eye, 0x1a1a1a, headG, sx, 0.035, 0.19).scale.set(0.55, eye ? 0.58 : 0.65, 0.4);
    mesh(GEO.brow, style === 'calvo' ? 0x3a2a1e : hair, headG, sx, 0.088, 0.184).rotation.z = sx > 0 ? -0.12 : 0.12;
  }
  mesh(GEO.mouth, 0x7a2e24, headG, 0, -0.085, 0.178);
  // barba: sulla mascella con il contorno (prima una fascia a meta' viso)
  if (beard === 'barba' || beard === 'corta') { const j = mesh(GEO.jaw, beard === 'corta' ? new THREE.Color(hair).lerp(new THREE.Color(skin), 0.6).getHex() : hair, headG, 0, 0.0, 0.0); j.scale.set(1.03, 1.06, 1.05); if (beard === 'corta') j.children.forEach(o => o.visible = false); }
  if (beard === 'pizzetto') { mesh(GEO.goatee, hair, headG, 0, -0.16, 0.15).scale.set(1, 1.2, 0.7); mesh(GEO.stache, hair, headG, 0, -0.058, 0.192); }
  if (beard === 'baffi' || beard === 'barba') mesh(GEO.stache, hair, headG, 0, -0.058, 0.192);
  // capelli scolpiti: calotta + ciuffo sulla fronte + volumi per pettinatura
  const cap = (geo, tilt, sc = [1.02, 0.98, 1.06]) => { const h = mesh(geo, hair, headG, 0, 0.025, -0.02); h.rotation.x = tilt; h.scale.set(...sc); return h; };
  const fringe = (x = 0, rz = 0, sc = [1.55, 0.42, 0.62]) => { const f = mesh(GEO.fringe, hair, headG, x, 0.145, 0.125); f.scale.set(...sc); f.rotation.set(0.55, 0, rz); return f; };
  // v124: ciocche sparse e una riga di pettinatura (prima la calotta sembrava una scodella)
  let hs = 7; for (const ch of String(p.name || p.id || '')) hs = (hs * 31 + ch.charCodeAt(0)) >>> 0; const hr = () => ((hs = (hs * 1103515245 + 12345) >>> 0) / 4294967296);
  const tufts = (n, front = true) => { for (let i = 0; i < n; i++) { const fx = (hr() - 0.5) * 0.3, th = front ? 0.2 + hr() * 0.5 : -0.4 + hr() * 1.2, y = 0.12 + Math.cos(th) * 0.09, z = Math.sin(th) * 0.2 - 0.02 + (front ? 0.04 : 0);
      const t = mesh(GEO.lock, hair, headG, fx, y, z); t.scale.set(0.45 + hr() * 0.25, 0.35 + hr() * 0.3, 0.45); t.rotation.set(0.6 + hr() * 0.6, (hr() - 0.5) * 0.8, (hr() - 0.5) * 0.9); } };
  // v125: ciocche visibili: righe di pettinatura e ciocche in rilievo appoggiate sulla calotta (prima finivano sotto la calotta e non si vedevano)
  /* v127: ciocche appena piu' chiare (o piu' scure sui biondi) dei capelli: prima il colore schiariva troppo e sembravano macchie grigie */
  const tone = (k, a) => { let o = 0; for (const b of [16, 8, 0]) { const v = (hair >> b) & 255; o |= Math.max(0, Math.min(255, Math.round(v * k + a))) << b; } return o; }, dkH = lumOf(hair) < 70;
  const strandCol = dkH ? tone(1.3, 12) : tone(0.8, 0), tuftCol = dkH ? tone(1.15, 6) : tone(1.08, 4);
  const onCap = (th, ph, r) => { const d = new THREE.Vector3(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph)), t = new THREE.Vector3(Math.cos(th) * Math.sin(ph), -Math.sin(th), Math.cos(th) * Math.cos(ph)).normalize();
    return { pos: new THREE.Vector3(d.x * r * 1.02, 0.025 + d.y * r * 0.98, -0.02 + d.z * r * 1.06), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), t) }; };
  const strands = (n, spread = 1.4, len = 0.85) => { for (let i = 0; i < n; i++) { const ph = (i - (n - 1) / 2) * spread / Math.max(1, n - 1) + (hr() - 0.5) * 0.15;
      for (const th of [0.35, 0.85]) { const o = onCap(th + (hr() - 0.5) * 0.12, ph + (th > 0.5 ? Math.PI : 0) * 0, 0.214); const m = mesh(GEO.lock, strandCol, headG, o.pos.x, o.pos.y, o.pos.z); m.quaternion.copy(o.q); m.scale.set(0.26, len * (0.8 + hr() * 0.3), 0.26); } } };
  const bumps = n => { for (let i = 0; i < n; i++) { const o = onCap(0.15 + hr() * 0.85, (hr() - 0.5) * 2 * Math.PI, 0.212); const m = mesh(GEO.lock, i % 2 ? tuftCol : hair, headG, o.pos.x, o.pos.y, o.pos.z); m.quaternion.copy(o.q); m.scale.set(0.6, 0.55 + hr() * 0.3, 0.5); } };
  const part = (x = 0.06) => { const ln = mesh(GEO.lock, strandCol, headG, x, 0.238, -0.01); ln.scale.set(0.3, 0.12, 1.5); }; /* v125: la riga sopra la calotta (prima ci stava sotto) */
  /* v126: basette davanti alle orecchie e raccordo sulla nuca: i capelli non finiscono piu' con un bordo netto tutto intorno (effetto scodella) */
const sideburns = () => { for (const g of BURN_GEO) mesh(g, hair, headG).scale.set(1, 1.08, 1); };
  const nape = () => { mesh(NAPE_GEO, hair, headG).scale.set(1, 1.08, 1); };
  const onCapT = (th, ph, r, tilt, sc) => { const e = new THREE.Euler(tilt, 0, 0), d = new THREE.Vector3(Math.sin(th) * Math.sin(ph) * r * sc[0], Math.cos(th) * r * sc[1], Math.sin(th) * Math.cos(ph) * r * sc[2]).applyEuler(e), t = new THREE.Vector3(Math.cos(th) * Math.sin(ph), -Math.sin(th), Math.cos(th) * Math.cos(ph)).applyEuler(e).normalize();
    return { pos: new THREE.Vector3(d.x, 0.025 + d.y, -0.02 + d.z), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), t) }; };
  const onT = (o, col, sx, sy, sz) => { const m = mesh(GEO.lock, col, headG, o.pos.x, o.pos.y, o.pos.z); m.quaternion.copy(o.q); m.scale.set(sx, sy, sz); return m; };
  if (style === 'corti') { cap(GEO.cap, -0.3); fringe(); tufts(4); strands(4); bumps(5); if (hr() < 0.5) part((hr() - 0.5) * 0.12); sideburns(); nape(); }
  else if (style === 'rasati') { // v162: rasati sfumati: sopra piu' scuri, piu' chiari su nuca e tempie (prima era una calotta liscia col bordo netto: sembrava una scodella)
    const mix = k => new THREE.Color(hair).lerp(new THREE.Color(skin), k).getHex(), pc = (g, col) => { const m = mesh(g, col, headG); m.children.forEach(o => o.visible = false); return m; };
    const put = (col, tilt, sc) => { const m = pc(GEO.capThin, col); m.position.set(0, 0.025, -0.02); m.rotation.x = tilt; m.scale.set(...sc); };
    put(mix(0.42), -0.8, [0.99, 0.95, 1.02]); put(mix(0.22), -0.55, [1.008, 0.97, 1.04]); put(mix(0.04), -0.3, [1.026, 0.99, 1.06]); for (const g of BURN_GEO) pc(g, mix(0.22)).scale.set(1, 1.02, 1); }
  else if (style === 'riga') { cap(GEO.cap, -0.28); fringe(0.05, -0.35, [1.4, 0.45, 0.6]); part(0.07); tufts(2); strands(3, 1.0); bumps(3); sideburns(); nape(); }
  else if (style === 'medi') { cap(GEO.cap, -0.22, [1.06, 1.02, 1.1]); fringe(0, 0, [1.7, 0.5, 0.66]); tufts(5); tufts(2, false); strands(5, 1.8); bumps(6); sideburns(); for (const sx of [-1, 1]) mesh(GEO.lock, hair, headG, sx * 0.17, -0.02, -0.06).scale.set(1, 0.6, 1); const n = mesh(GEO.fringe, hair, headG, 0, -0.04, -0.15); n.scale.set(1.9, 1.1, 0.8); }
  else if (style === 'lunghi') { cap(GEO.cap, -0.2, [1.06, 1.02, 1.1]); fringe(0, 0, [1.6, 0.45, 0.6]); for (const sx of [-1, 1]) { const l = mesh(GEO.lock, hair, headG, sx * 0.175, -0.1, -0.05); l.scale.set(1, 1.3, 1); } const bk = mesh(GEO.lock, hair, headG, 0, -0.14, -0.15); bk.scale.set(2.6, 1.5, 0.9); }
  else if (style === 'coda') { cap(GEO.cap, -0.35, [1.01, 0.97, 1.05]); fringe(0, 0, [1.3, 0.35, 0.55]); const t = mesh(GEO.tail, hair, headG, 0, -0.06, -0.24); t.rotation.x = 0.5; }
  else if (style === 'ricci') { cap(GEO.cap, -0.25, [1.05, 1.0, 1.08]);
    for (let i = 0; i < 22; i++) { const yv = 1 - (i + 0.5) / 22 * 1.1, r = Math.sqrt(Math.max(0, 1 - yv * yv)), th = i * 2.39996, x = Math.cos(th) * r, z = Math.sin(th) * r;
      if ((z > 0.6 && yv < 0.5) || yv < -0.1) continue; mesh(GEO.curl, hair, headG, x * 0.215, yv * 0.22 + 0.03, z * 0.215 - 0.015); } }
  else if (style === 'stempiato') { const tl = -0.85, sc = [1.03, 0.95, 1.06]; cap(GEO.cap, tl, sc); sideburns();
    /* v126: ciocche e rilievi seguono la calotta inclinata; l'attaccatura sulla fronte e' frastagliata */
    for (let i = 0; i < 4; i++) { const ph = (i - 1.5) * 0.45 + (hr() - 0.5) * 0.15; for (const th of [0.4, 0.9]) onT(onCapT(th + (hr() - 0.5) * 0.12, ph, 0.214, tl, sc), strandCol, 0.26, 0.8 + hr() * 0.25, 0.26); }
    for (let i = 0; i < 5; i++) onT(onCapT(0.2 + hr() * 1.0, (hr() - 0.5) * 2 * Math.PI, 0.212, tl, sc), i % 2 ? tuftCol : hair, 0.6, 0.55 + hr() * 0.3, 0.5);
    for (let i = 0; i < 5; i++) onT(onCapT(1.36 + hr() * 0.05, (i - 2) * 0.32 + (hr() - 0.5) * 0.12, 0.208, tl, sc), hair, 0.4, 0.32 + hr() * 0.2, 0.32); }
  else if (style === 'treccine') { cap(GEO.cap, -0.3); for (let i = 0; i < 12; i++) { const a = Math.PI * (0.96 + i / 11 * 1.08); /* v149: ai lati e dietro, non sugli occhi */ const d = mesh(GEO.dread, hair, headG, Math.cos(a) * 0.19, -0.08, Math.sin(a) * 0.19 - 0.03); d.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); } }
  if (style === 'calvo') { // testa rasata: riflesso lucido in cima
    const sh = new THREE.Mesh(GEO.curl, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }));
    sh.position.set(-0.05, 0.17, 0.04); sh.scale.set(1.1, 0.45, 0.8); headG.add(sh);
  }
  const blob = new THREE.Mesh(GEO.shadow, softShadowMat); blob.rotation.x = -Math.PI / 2; blob.rotation.z = -0.6; blob.position.y = 0.015; blob.scale.set(0.8, 1.3, 1);
  scene.add(blob);
  root.scale.setScalar(playerScale * (settings.playerScale || 1) * tall);
  scene.add(root);
  root.traverse(o => { if (o.isMesh && o.material && o.material.isMeshToonMaterial) o.castShadow = true; }); // v54: ombra vera
  return { root, body, head: headG, hips, knees, shoulders, elbows, blob, jk: jkt, tall };
}
function applyPlayerScale() {
  const s = playerScale * (settings.playerScale || 1);
  for (const m of meshes) { m.root.scale.setScalar(s * (m.tall || 1)); m.blob.scale.set(0.8 * s / 1.12, 1.3 * s / 1.12, 1); }
  refMesh.root.scale.setScalar(s);
}

// posa del corpo: corsa, scivolata, a terra, tuffo, colpo di testa
let throwVis = null;
// v51: pose con le "mezze pose": ogni articolazione va verso la posa nuova in circa un decimo di secondo,
// cosi' tuffo, scivolata, colpo di testa e il rialzarsi hanno i movimenti intermedi
const POSE_J = m => [m.body.rotation, m.hips[0].rotation, m.hips[1].rotation, m.knees[0].rotation, m.knees[1].rotation,
  m.shoulders[0].rotation, m.shoulders[1].rotation, m.elbows[0].rotation, m.elbows[1].rotation];
let poseDt = 1 / 60;
function pose(m, o) {
  const J = POSE_J(m);
  const prev = m.pp ? m.pp : null;
  poseTarget(m, o);
  const special = o.state !== 'run' || (m.lastState && m.lastState !== 'run') || o.holding || o.throwin || o.raised || o.mood || o.react || o.sit || o.coach || o.board;
  if (prev && special) {
    const rate = o.state === 'dive' || o.state === 'slide' ? 22 : 13, k = 1 - Math.exp(-rate * poseDt);
    J.forEach((r, i) => { r.x = prev[i][0] + (r.x - prev[i][0]) * k; r.y = prev[i][1] + (r.y - prev[i][1]) * k; r.z = prev[i][2] + (r.z - prev[i][2]) * k; });
    m.body.position.y = prev.by + (m.body.position.y - prev.by) * k;
  }
  m.lastState = (o.state === 'run' && Math.abs(m.body.rotation.x) < 0.2 && Math.abs(m.body.rotation.z) < 0.1 && Math.abs(m.body.position.y) < 0.1) ? 'run' : (o.state || 'run');
  m.pp = J.map(r => [r.x, r.y, r.z]); m.pp.by = m.body.position.y;
}
function poseTarget(m, o) {
  const amp = Math.min(1, (o.speed || 0) / 4), ph = (o.anim || 0) * 2.2;
  m.body.rotation.set(0.12 * amp, 0, 0);
  m.body.position.set(0, Math.abs(Math.sin(ph)) * 0.05 * amp, 0);
  const s = Math.sin(ph), cph = Math.cos(ph);
  m.hips[0].rotation.set(-s * 0.8 * amp, 0, 0); m.hips[1].rotation.set(s * 0.8 * amp, 0, 0);
  m.knees[0].rotation.x = (0.15 + 0.9 * Math.max(0, cph)) * amp; m.knees[1].rotation.x = (0.15 + 0.9 * Math.max(0, -cph)) * amp;
  m.shoulders[0].rotation.set(s * 0.7 * amp, 0, 0.08); m.shoulders[1].rotation.set(-s * 0.7 * amp, 0, -0.08);
  m.elbows[0].rotation.set(-0.25 - 0.55 * amp, 0, 0); m.elbows[1].rotation.set(-0.25 - 0.55 * amp, 0, 0);
  switch (o.state) {
    case 'slide': // v29: busto sollevato a circa 45 gradi su un braccio, gamba d'attacco tesa in avanti raso terra, l'altra piegata
      m.body.rotation.set(-0.85, 0, 0.3); m.body.position.y = -0.3;
      m.hips[0].rotation.set(-0.72, 0, 0); m.knees[0].rotation.x = 0.0;    // tesa verso il pallone
      m.hips[1].rotation.set(-0.15, 0, 0); m.knees[1].rotation.x = 1.45;   // piegata sotto
      m.shoulders[0].rotation.set(0.65, 0, 0.55); m.elbows[0].rotation.x = -0.1; // braccio d'appoggio a terra dietro
      m.shoulders[1].rotation.set(-1.2, 0, -0.3); m.elbows[1].rotation.x = -0.4; // braccio avanti per equilibrio
      break;
    case 'down':
      m.body.rotation.x = 1.45; m.body.position.y = 0.28;
      m.hips[0].rotation.x = m.hips[1].rotation.x = 0; m.knees[0].rotation.x = 0.3; m.knees[1].rotation.x = 0.6;
      m.shoulders[0].rotation.x = m.shoulders[1].rotation.x = -2.6;
      if (o.hurt != null) { // v36: infortunato: si tiene la gamba e si dondola dal dolore
        const t = game ? (game.time || 0) : 0, w = Math.sin(t * 7); // v52: tempo di gioco: in pausa e durante le note si ferma
        m.body.rotation.x = -1.45; m.body.position.y = 0.3; // v90: infortunato a pancia in su, gamba stretta al petto
        m.body.rotation.z = 0.25 * w; m.hips[0].rotation.x = -0.9 - 0.3 * w; m.knees[0].rotation.x = 1.6;
        m.knees[1].rotation.x = 0.4 + 0.3 * Math.abs(w); m.shoulders[0].rotation.x = m.shoulders[1].rotation.x = -0.9; m.elbows[0].rotation.x = m.elbows[1].rotation.x = -1.2;
      }
      break;
    case 'dive':
      m.body.rotation.set(0, 0, o.diveSide * 1.3); m.body.position.y = 0.55;
      m.shoulders[0].rotation.set(-2.9, 0, 0); m.shoulders[1].rotation.set(-2.9, 0, 0);
      m.elbows[0].rotation.x = m.elbows[1].rotation.x = 0;
      m.hips[0].rotation.x = -0.2; m.hips[1].rotation.x = 0.2; m.knees[0].rotation.x = m.knees[1].rotation.x = 0.3; break;
    case 'header':
    case 'jhead':
      m.body.position.y = spaceOn() ? 0.85 : 0.45; m.body.rotation.x = -0.25; // v90: nello spazio si salta piu' in alto
      m.knees[0].rotation.x = m.knees[1].rotation.x = 0.8;
      m.shoulders[0].rotation.x = m.shoulders[1].rotation.x = -0.6; break;
    case 'dhead': { // v88: tuffo di testa di SWOS: si lancia in volo nella direzione della leva, corpo orizzontale
      // all'altezza della palla (1,6 m) e braccia indietro lungo i fianchi, poi scende e atterra di pancia
      const lg = spaceOn(), t = (o.hT || 0) * (lg ? 0.75 : 1), y = (t < 0.2 ? 0.9 + t * 3.5 : Math.max(0.5, 1.6 - (t - 0.2) * 2.2)) * (lg ? 1.25 : 1); // v90: nello spazio piu' alto e piu' lento a ricadere
      m.body.rotation.x = 1.5; m.body.position.y = y;
      m.hips[0].rotation.x = m.hips[1].rotation.x = 0.05; m.knees[0].rotation.x = m.knees[1].rotation.x = 0.25;
      m.shoulders[0].rotation.set(0.5, 0, 0.35); m.shoulders[1].rotation.set(0.5, 0, -0.35); m.elbows[0].rotation.x = m.elbows[1].rotation.x = 0; break; }
    case 'bike': // rovesciata: corpo all'indietro, gambe in alto
      m.body.rotation.x = -2.2; m.body.position.y = 1.0;
      m.hips[0].rotation.x = -2.1; m.hips[1].rotation.x = -0.7; m.knees[0].rotation.x = 0.1; m.knees[1].rotation.x = 1.0;
      m.shoulders[0].rotation.x = m.shoulders[1].rotation.x = 0.8; break;
  }
  // v57: esultanza (braccia al cielo e saltelli), tristezza (testa giu'), in ginocchio
  if (o.mood === 'cheer') {
    const t = (game ? game.time || 0 : 0) * 7 + (o.ph || 0);
    if ((o.speed || 0) >= 1) { // v94: correndo esultano alzando le braccia una alla volta, a tempo con la corsa
      const ph = (o.anim || 0) * 2.2, up = Math.sin(ph) > 0 ? 0 : 1;
      const pump = Math.abs(Math.sin(ph)); // v105: pugni chiusi che vanno su e giu', gomiti sempre piegati (niente braccio dritto)
      m.shoulders[up].rotation.set(-2.6 - pump * 0.3, 0, (up ? 1 : -1) * (0.75 - pump * 0.2)); m.elbows[up].rotation.x = -0.25 + pump * 0.15; /* v166: il braccio si apre verso l'esterno (prima il segno era rovesciato e finiva dentro la testa) */ /* v125: braccio alzato a V quasi dritto e sempre in movimento: avambraccio e mano spuntano sopra la manica (dall'alto la manica nascondeva tutto) */ // v109: braccio aperto di lato e gomito meno piegato: le braccia si vedono (prima finivano davanti al petto e al viso)
      m.shoulders[1 - up].rotation.set(0.35, 0, up ? -0.35 : 0.35); m.elbows[1 - up].rotation.x = -0.6;
    } else { const w = Math.sin(t * 1.3) * 0.35; m.shoulders[0].rotation.set(-2.75, 0, -0.65 + w * 0.7); m.shoulders[1].rotation.set(-2.75, 0, 0.65 + w * 0.7); m.elbows[0].rotation.x = m.elbows[1].rotation.x = -0.2 - Math.abs(w) * 0.5; /* v166 */ } /* v125: gomiti quasi dritti */ // v90b: braccia a V che si agitano (v105: sempre in movimento, gomiti piegati)
    if ((o.speed || 0) < 1) { m.body.position.y = Math.abs(Math.sin(t)) * 0.28; m.knees[0].rotation.x = m.knees[1].rotation.x = 0.3 + Math.abs(Math.cos(t)) * 0.3; }
  } else if (o.mood === 'burn') { // v172: si brucia i piedi: ginocchia alte e braccia che si agitano
    const t = (game ? game.time || 0 : 0) * 13 + (o.ph || 0), a = Math.sin(t), k = Math.sin(t * 0.5) > 0 ? 0 : 1;
    m.shoulders[0].rotation.set(-2.2 + a * 0.5, 0, -0.9 + a * 0.4); m.shoulders[1].rotation.set(-2.2 - a * 0.5, 0, 0.9 + a * 0.4); m.elbows[0].rotation.x = m.elbows[1].rotation.x = -0.7;
    m.hips[k].rotation.x = -1.35; m.knees[k].rotation.x = 1.7; m.hips[1 - k].rotation.x = -0.1; m.knees[1 - k].rotation.x = 0.2;
  } else if (o.mood === 'sad') {
    if ((o.speed || 0) >= 1) { m.body.rotation.x = 0.22; } // v94: camminando a testa bassa le braccia oscillano normalmente
    else { m.body.rotation.x = 0.14; m.shoulders[0].rotation.set(0.35, 0, -0.45); m.shoulders[1].rotation.set(0.35, 0, 0.45); m.elbows[0].rotation.set(-0.7, 0, 0.9); m.elbows[1].rotation.set(-0.7, 0, -0.9); } // v117: delusi in piedi con le mani sui fianchi e appena chini (prima tutto il corpo inclinato in avanti: la posa 'Michael Jackson')
  } else if (o.mood === 'kneel') {
    m.body.position.y = -0.4; m.body.rotation.x = 0.3;
    m.hips[0].rotation.x = m.hips[1].rotation.x = -0.15; m.knees[0].rotation.x = m.knees[1].rotation.x = 1.55;
    m.shoulders[0].rotation.set(-1.5, 0, 0.35); m.shoulders[1].rotation.set(-1.5, 0, -0.35); m.elbows[0].rotation.x = m.elbows[1].rotation.x = -1.9; // mani sul viso
  }
  // v168: reazioni al cartellino (braccia sempre piegate e in movimento)
  if (m.hr && !o.react) { m.hr = false; m.head.rotation.set(0, 0, 0); }
  if (o.react) { const t = o.react.t, k = o.react.k, w = (o.speed || 0) >= 1, sn = Math.sin; m.hr = true; m.head.rotation.set(0, 0, 0);
    if (k === 'calm') { m.head.rotation.x = 0.16 + Math.max(0, sn(t * 5)) * 0.22; } // annuisce e accetta
    else if (k === 'sad') { m.head.rotation.x = 0.42; if (!w) { m.body.rotation.x = 0.1; m.shoulders[0].rotation.set(-2.45, 0, 0.5); m.shoulders[1].rotation.set(-2.45, 0, -0.5); m.elbows[0].rotation.x = m.elbows[1].rotation.x = -1.75 + sn(t * 3) * 0.08; } } // mani nei capelli
    else if (k === 'plead') { const q = sn(t * 6) * 0.16; m.head.rotation.z = sn(t * 3.2) * 0.16; m.shoulders[0].rotation.set(-0.45 + q, 0, -0.5); m.shoulders[1].rotation.set(-0.45 + q, 0, 0.5); m.elbows[0].rotation.x = m.elbows[1].rotation.x = -1.15 - q; } // 'ma cosa ho fatto?'
    else if (k === 'angry') { const q = sn(t * 8); m.head.rotation.y = sn(t * 4) * 0.4; m.body.rotation.x = Math.max(m.body.rotation.x, 0.12); m.shoulders[1].rotation.set(-0.95 + q * 0.4, 0, 0.35); m.elbows[1].rotation.x = -1.35 + q * 0.5; m.shoulders[0].rotation.set(0.35, 0, -0.45); m.elbows[0].rotation.set(-0.7, 0, 0.9); } // una mano sul fianco, l'altra che protesta
    else { const q = sn(t * 9), z = sn(t * 4.5); m.head.rotation.y = sn(t * 7) * 0.5; m.head.rotation.x = -0.12; m.shoulders[0].rotation.set(-1.7 + q * 0.75, 0, -0.55); m.shoulders[1].rotation.set(-1.7 - q * 0.75, 0, 0.55); m.elbows[0].rotation.x = -1.1 - q * 0.4; m.elbows[1].rotation.x = -1.1 + q * 0.4; if (!w) { m.body.position.y += Math.abs(z) * 0.09; const l = z > 0 ? 0 : 1; m.hips[l].rotation.x = -0.75 * Math.abs(z); m.knees[l].rotation.x = 1.1 * Math.abs(z); } } // furioso: batte i piedi e agita le braccia
  }
  if (o.lean && Math.abs(o.lean) > 0.01) { m.body.rotation.z += o.lean * 0.12; m.body.position.y -= Math.abs(o.lean) * 0.05; const lk = o.lean > 0 ? 1 : 0; m.knees[lk].rotation.x += Math.abs(o.lean) * 0.5; m.hips[lk].rotation.x -= Math.abs(o.lean) * 0.25; }
  if (o.holding) { m.shoulders[0].rotation.set(-0.62, 0, 0.06); m.shoulders[1].rotation.set(-0.62, 0, -0.06); m.elbows[0].rotation.set(-1, 0, 0.4); m.elbows[1].rotation.set(-1, 0, -0.4); } // v177: mani ai due lati del pallone
  if (o.throwin) { // rimessa laterale: palla sopra la testa con due mani, poi lancio in avanti
    const k = o.throwin; // 1 = carica dietro la testa, 0 = braccia in avanti dopo il lancio
    const sx = -1.5 - 1.7 * k, ex = -0.7 - 0.5 * k; // v105: dopo il lancio le braccia (a due mani) ricadono subito in basso, mai tese in alto
    m.shoulders[0].rotation.set(sx, 0, 0.15); m.shoulders[1].rotation.set(sx, 0, -0.15);
    m.elbows[0].rotation.x = m.elbows[1].rotation.x = ex;
    m.body.rotation.x = -0.18 * k + 0.12 * (1 - k);
    m.hips[0].rotation.x = -0.35; m.hips[1].rotation.x = 0.25; m.knees[0].rotation.x = 0.2; m.knees[1].rotation.x = 0.35;
  }
  if (o.raised === 'S') { // v105: stretta di mano: braccio destro basso e piegato verso il compagno
    m.shoulders[1].rotation.set(-0.75, 0, 0.12); m.elbows[1].rotation.x = -0.55;
  } else if (o.raised === 'H') { // v91: al cambio un abbraccio: braccia avanti attorno alle spalle del compagno
    m.shoulders[0].rotation.set(-1.45, 0, -0.55); m.shoulders[1].rotation.set(-1.45, 0, 0.55); m.elbows[0].rotation.x = m.elbows[1].rotation.x = -1.1; m.body.rotation.x = 0.12;
  } else if (o.raised === 'card') { m.shoulders[1].rotation.set(-Math.PI, 0, -0.12); m.elbows[1].rotation.x = 0; } // v105: cartellino col braccio dritto in verticale (mai in avanti)
  // v61: seduti in panchina (mani sulle ginocchia), allenatore a braccia conserte, quarto uomo con la tabella alzata
  if (o.sit) {
    m.body.rotation.set(0.12, 0, 0); m.body.position.y = -0.44;
    m.hips[0].rotation.set(-1.5, 0, 0.06); m.hips[1].rotation.set(-1.5, 0, -0.06); m.knees[0].rotation.x = m.knees[1].rotation.x = 1.5;
    m.shoulders[0].rotation.set(-0.75, 0, 0.12); m.shoulders[1].rotation.set(-0.75, 0, -0.12); m.elbows[0].rotation.x = m.elbows[1].rotation.x = -0.35;
  }
  if (o.coach) { m.shoulders[0].rotation.set(-0.72, 0, 0.5); m.shoulders[1].rotation.set(-0.68, 0, -0.5); m.elbows[0].rotation.x = -1.95; m.elbows[1].rotation.x = -2.05; } // v105: braccia conserte davanti alla giacca (si vedono)
  if (o.board) { const k = +o.board; m.shoulders[0].rotation.set(-0.55 - 2.15 * k, 0, 0.2 + 0.05 * k); m.shoulders[1].rotation.set(-0.55 - 2.15 * k, 0, -0.2 - 0.05 * k); m.elbows[0].rotation.x = m.elbows[1].rotation.x = -0.9 + 0.6 * k; }
}

// ---------- pallone ----------
// v70: pallone classico bianco con le pezze nere (si vede anche sulla neve) e un po' luminoso: al tramonto non diventa arancione
// v109: palloni di colori diversi (scelta prima della partita, anche a caso); con la neve solo quello arancione
const BALL_STYLES = { classico: ['#ffffff', '#151515'], blu: ['#ffffff', '#1f48c8'], rosso: ['#ffffff', '#d0202a'], oro: ['#ffffff', '#c9a227'], arancione: ['#ff7a12', '#151515'] };
function paintBall(cv, st) { const c = cv.getContext('2d'), [bg, fg] = BALL_STYLES[st] || BALL_STYLES.classico;
  c.fillStyle = bg; c.fillRect(0, 0, 128, 64); c.fillStyle = fg;
  const pent = (x, y, r) => { c.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } c.fill(); };
  for (const [x, y] of [[16, 14], [48, 14], [80, 14], [112, 14], [0, 40], [32, 40], [64, 40], [96, 40], [128, 40], [16, 62], [48, 62], [80, 62], [112, 62]]) pent(x, y, 7); }
const ballTex = (() => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; paintBall(cv, 'classico');
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
let ballStyleNow = 'classico';
function applyBall() { const pt = game && game.cfg && game.cfg.pitchType, want = settings.ball || 'classico';
  const st = pt === 'GHIACCIATO' ? 'arancione' : want === 'CASUALE' ? ['classico', 'blu', 'rosso', 'oro'][Math.floor(Math.random() * 4)] : want;
  if (st === ballStyleNow) return; ballStyleNow = st; paintBall(ballTex.image, st); ballTex.needsUpdate = true; }
const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), new THREE.MeshLambertMaterial({ map: ballTex, color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.35 }));
ballMesh.castShadow = true;
scene.add(ballMesh);
const ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), blobMat); ballShadow.rotation.x = -Math.PI / 2; scene.add(ballShadow);
// indicatore del giocatore controllato
// rombo bianco sopra il giocatore controllato, come in SWOS
const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), new THREE.MeshBasicMaterial({ color: 0xffffff }));
marker.scale.set(1, 1.3, 0.4); scene.add(marker);
// v105: giocatore marcato (come in SWOS dal 95/96): stesso rombo con una cornice blu spessa
const tagShellMat = new THREE.MeshBasicMaterial({ color: 0x1e5bff, side: THREE.BackSide });
const markerShell = new THREE.Mesh(marker.geometry, tagShellMat); markerShell.scale.setScalar(1.5); marker.add(markerShell); markerShell.visible = false;
const tagMarks = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(marker.geometry, new THREE.MeshBasicMaterial({ color: 0xffffff })); m.scale.set(1, 1.3, 0.4);
  const sh = new THREE.Mesh(marker.geometry, tagShellMat); sh.scale.setScalar(1.5); m.add(sh); m.visible = false; scene.add(m); return m; });
const tagKey = () => (game && game.teams[0] ? game.teams[0].name : '');
if (settings.nm !== 158) { const ky = n => (TEAMS.find(t => t.name === n) || {}).key || '', nn = (t, n) => newName(ky(t), n) || newYouth(n) || n; for (const t in settings.tags || {}) settings.tags[t] = settings.tags[t].map(n => nn(t, n)); for (const t in settings.spk || {}) for (const f of ["pk", "fk"]) if (settings.spk[t] && settings.spk[t][f]) settings.spk[t][f] = nn(t, settings.spk[t][f]); settings.nm = 158; saveSettings(); } // v158: marcature e rigoristi coi nomi nuovi
const isTagged = (team, name) => !!(settings.tags && settings.tags[team] && settings.tags[team].includes(name));

// arbitro: entra solo per i cartellini, come in SWOS
const REF_SH = 0x161617, REF_SO = 0x161618; // v100: segnaposto per ricolorare maglia e calzettoni dell'arbitro
const refMesh = makePlayerMesh({ id: 3, role: 'REF', team: 0, num: 0, hairStyle: 'short' }, { shirt: REF_SH, shorts: 0x161616, socks: REF_SO });
const cardMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.03), new THREE.MeshBasicMaterial({ color: 0xffe000 }));
cardMesh.position.set(0, -0.5, 0.05); refMesh.elbows[1].add(cardMesh); // cartellino in mano (v51: grande, rivolto verso di noi)
refMesh.root.visible = refMesh.blob.visible = false;

// ---------- v61: panchine a bordo campo (tettoia trasparente, riserve sedute, allenatore), quarto uomo con la tabella ----------
const benchFig = [[], []], benchCoach = [null, null];
function benchSeatZ(t, i) { return S.BENCH.z[t] + (t ? i - 2 : 2 - i) * 1.3; } /* v125: la tua panchina dall'allenatore in su: portiere, difensori, centrocampisti, attaccanti */
const benchCol = [[], []];
function paintBenches() { for (let t = 0; t < 2; t++) { const k = TEAM_COLORS[t], main = k.stripes != null && lumC(k.shirt) < 60 ? k.stripes : k.shirt; benchCol[t].forEach((b, i) => b.material = lam(i === 1 ? k.shorts : main)); } }
(function buildBenchStructures() {
  const glass = new THREE.MeshPhongMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.16, shininess: 90, side: THREE.DoubleSide, depthWrite: false });
  const frame = lam(0xd8d8d8), dark = lam(0x2a2a2a);
  for (let t = 0; t < 2; t++) {
    const gr = new THREE.Group(), x0 = S.BENCH.x, z0 = S.BENCH.z[t], len = 8.2;
    const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; gr.add(m); return m; };
    box(1.9, 0.08, len, dark, x0 - 0.1, 0.04, z0);                                  // pedana
    benchCol[t].push(box(0.12, 3.0, len, lam(TEAM_COLORS[t].shirt), x0 - 1.05, 1.5, z0)); // v92: panchina piu' alta: chi si alza non tocca il tetto           // schienale nei colori della squadra
    benchCol[t].push(box(0.55, 0.12, len - 0.4, lam(TEAM_COLORS[t].shorts === 0xffffff ? 0xf2f2f2 : TEAM_COLORS[t].shorts), x0 - 0.62, 0.46, z0)); // seduta
    benchCol[t].push(box(0.08, 0.5, len - 0.4, lam(TEAM_COLORS[t].shirt), x0 - 0.88, 0.75, z0));      // spalliera
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.05, len), glass); roof.position.set(x0 - 0.1, 2.95, z0); roof.rotation.z = -0.12; gr.add(roof); // tettoia in plexiglass
    for (const sz of [-1, 1]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.9, 0.04), glass); side.position.set(x0 - 0.1, 1.5, z0 + sz * len / 2); gr.add(side);
      box(0.07, 3.05, 0.07, frame, x0 + 0.85, 1.5, z0 + sz * len / 2);                // montanti
    }
    box(0.07, 0.07, len, frame, x0 + 0.85, 2.85, z0);
    scene.add(gr);
  }
})();
const fourth = makePlayerMesh({ id: 5, role: 'REF', team: 0, num: 0, hairStyle: 'short' }, { shirt: REF_SH, shorts: 0x161616, socks: REF_SO });
fourth.root.visible = fourth.blob.visible = false;
const boardCv = document.createElement('canvas'); boardCv.width = 384; boardCv.height = 168; // v176: tabella orizzontale
const boardTex = new THREE.CanvasTexture(boardCv); boardTex.colorSpace = THREE.SRGBColorSpace;
const subBoardMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.53), new THREE.MeshBasicMaterial({ map: boardTex, side: THREE.DoubleSide }));
subBoardMesh.visible = false; scene.add(subBoardMesh);
let boardKey = '', stopBoard = null, boardT0 = -1;
function drawStopBoard(n) { // v105: tabella del recupero: +N in verde
  const c = boardCv.getContext('2d'); c.fillStyle = '#111'; c.fillRect(0, 0, 384, 168); c.strokeStyle = '#555'; c.lineWidth = 6; c.strokeRect(3, 3, 378, 162);
  c.font = 'bold 130px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowBlur = 14; c.shadowColor = '#2aff5a'; c.fillStyle = '#3bff6a'; c.fillText('+' + n, 192, 90); c.shadowBlur = 0; boardTex.needsUpdate = true; }
// v105: guardalinee: uno per fascia, ognuno sulla sua meta' campo, all'altezza del penultimo difensore (o della palla, se e' piu' avanti)
const lineFlagMat = new THREE.MeshBasicMaterial({ color: 0xffd21a, side: THREE.DoubleSide });
const linesmen = [0, 1].map(i => { const m = makePlayerMesh({ id: 50 + i, role: 'REF', team: 0, num: 0, hairStyle: i ? 'buzz' : 'short' }, { shirt: REF_SH, shorts: 0x161616, socks: REF_SO });
  m.blob.visible = false; m.root.visible = false;
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.55, 6), lam(0x222222)); stick.position.set(0, -0.55, 0.05); m.elbows[1].add(stick);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.24), lineFlagMat); flag.position.set(0.17, -0.7, 0.05); m.elbows[1].add(flag);
  return { m, z: 0, side: i ? -1 : 1, half: i ? 1 : -1 }; });
let lineFlag = { t: -9, half: 0 };
// v124: Happy Hour: giocatori, arbitro e guardalinee un po' brilli (barcollano leggermente)
const tipT = () => replay ? replay.pos / REC_FPS : performance.now() / 1000; // nei replay il tempo del filmato
function tipsy(m, seed) {
  if (!game || game.cfg.pitchType !== 'HAPPY') return; const t = tipT();
  m.root.rotation.z = Math.sin(t * 1.9 + seed * 1.7) * 0.09 + Math.sin(t * 3.3 + seed) * 0.03; m.root.position.x += Math.sin(t * 1.25 + seed * 2.3) * 0.18;
}
function tipsyRun(m, seed, speed, anim, arms = true) {
  if ((!game || game.cfg.pitchType !== 'HAPPY') && m.head.rotation.z) m.head.rotation.set(0, 0, 0); // arbitro e guardalinee: sugli altri campi tornano sobri
  // v127: Happy Hour: corsa da brilli, solo grafica: un passo lungo e uno corto, il ginocchio che ogni tanto cede, braccia larghe, testa che ciondola
  if (!game || game.cfg.pitchType !== 'HAPPY') return; const t = tipT(), a = Math.min(1, speed / 4), k = seed % 2, ph = anim * 2.2, own = 0.8 + (seed * 37 % 10) / 25;
  m.head.rotation.set(0.1 * Math.sin(t * 1.3 * own + seed), 0, 0.24 * Math.sin(t * 1.7 * own + seed * 1.9)); if (a < 0.05) return;
  m.hips[k].rotation.x *= 1 + 0.35 * a; m.hips[1 - k].rotation.x *= 1 - 0.5 * a; m.hips[k].rotation.z += (k ? 1 : -1) * 0.12 * a; m.knees[1 - k].rotation.x += 0.25 * a;
  m.body.rotation.z += Math.sin(ph + k * Math.PI) * 0.13 * a; m.body.position.y -= (0.5 + 0.5 * Math.sin(ph + k * Math.PI)) * 0.06 * a; // zoppica dalla parte del passo corto
  const c = Math.max(0, Math.sin(t * 1.1 * own + seed * 2.1) - 0.75) * 4 * a; m.knees[k].rotation.x += c * 0.7; m.body.position.y -= c * 0.1; m.body.rotation.x += c * 0.18; // il ginocchio cede
  if (arms) { const w = Math.sin(t * 2.6 * own + seed) * 0.22; m.shoulders[0].rotation.z -= (0.75 + w) * a; m.shoulders[1].rotation.z += (0.75 - w) * a; m.elbows[0].rotation.x *= 1 - 0.5 * a; m.elbows[1].rotation.x *= 1 - 0.5 * a; m.shoulders[0].rotation.x *= 1 - 0.4 * a; m.shoulders[1].rotation.x *= 1 - 0.4 * a; }
}
function drawLinesmen(g, on) {
  for (const L of linesmen) {
    L.m.root.visible = on; if (!on) continue;
    const s = L.half, d = g.teams.findIndex(t => t.attack === -s); // squadra che difende la porta di questa meta'
    const zs = g.players.filter(p => p.team === d && !p.off).map(p => p.z * s).sort((a, b) => b - a);
    let line = Math.max(zs[1] ?? 0, g.ball.z * s); line = Math.min(HL, Math.max(0, line)) * s;
    if (g.mode === 'halftime' || g.mode === 'fulltime') line = L.z; // durante uscita e rientro resta dov'era
    const dz = line - L.z, sp = Math.min(Math.abs(dz), 7 * (1 / 60)); L.z += Math.sign(dz) * sp; const moving = Math.abs(dz) > 0.3;
    L.m.root.position.set(L.side * (HW + 1.1), 0, L.z); L.m.root.rotation.set(0, moving ? (dz > 0 ? 0 : Math.PI) : -L.side * Math.PI / 2, 0); tipsy(L.m, 40 + L.side * 3);
    pose(L.m, { state: 'run', speed: moving ? 5 : 0, anim: performance.now() / 1000 * 9 + L.side }); tipsyRun(L.m, 40 + L.side * 3, moving ? 5 : 0, performance.now() / 1000 * 9 + L.side, false);
    const up = performance.now() / 1000 - lineFlag.t < 1.6 && lineFlag.half === s;
    if (up) { L.m.shoulders[1].rotation.set(-Math.PI, 0, -0.1); L.m.elbows[1].rotation.x = 0; } // bandierina alzata, braccio dritto in verticale
    else { L.m.shoulders[1].rotation.set(0.05, 0, -0.12); L.m.elbows[1].rotation.x = -0.15; } // bandierina giu' lungo il fianco
    const cm = crewMove(g, { x: L.side * (HW + 1.1), z: L.z }, 1.5 + (L.side > 0 ? 0.5 : 0), 7.5, true); if (cm) crewApply(L.m, cm, 7.5);
  }
}
function drawSubBoard([o, i]) { // v176: orizzontale, una coppia alla volta: freccia rossa verso l'esterno e chi esce, chi entra e freccia verde
  const c = boardCv.getContext('2d'); c.fillStyle = '#111'; c.fillRect(0, 0, 384, 168); c.strokeStyle = '#555'; c.lineWidth = 6; c.strokeRect(3, 3, 378, 162); c.beginPath(); c.moveTo(192, 14); c.lineTo(192, 154); c.lineWidth = 3; c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowBlur = 12;
  const half = (n, x, ax, d, col) => { c.shadowColor = c.fillStyle = col; c.font = 'bold 104px monospace'; c.fillText(String(n), x, 90, 122); c.beginPath(); c.moveTo(ax + d * 20, 84); c.lineTo(ax - d * 4, 56); c.lineTo(ax - d * 4, 74); c.lineTo(ax - d * 20, 74); c.lineTo(ax - d * 20, 94); c.lineTo(ax - d * 4, 94); c.lineTo(ax - d * 4, 112); c.closePath(); c.fill(); };
  half(o, 120, 34, -1, '#ff3b3b'); half(i, 264, 350, 1, '#3bff6a'); c.shadowBlur = 0; boardTex.needsUpdate = true;
}
function buildBenchFigures() {
  for (let t = 0; t < 2; t++) {
    for (const m of benchFig[t]) { scene.remove(m.root); scene.remove(m.blob); }
    benchFig[t] = [];
    if (!game.bench) continue;
    game.bench[t].forEach((b, i) => {
      const m = makePlayerMesh({ id: 0, look: b.lk, role: b.role === 'GK' ? 'GK' : 'MF', team: t, num: b.num, skin: b.skin, name: b.name }, undefined, { jacket: true });
      m.num = b.num; m.blob.visible = false; benchFig[t].push(m);
    });
    if (benchCoach[t]) { scene.remove(benchCoach[t].root); scene.remove(benchCoach[t].blob); benchCoach[t] = null; } // v90: colori della squadra di questa partita
    if (!benchCoach[t]) { { const cc = coachColors(t); benchCoach[t] = makePlayerMesh({ id: 7 + t * 4, role: 'COACH', team: t, num: 0, hairStyle: cc.young ? (t ? 'corti' : 'rasati') : (t ? 'riga' : 'stempiato'), hairCol: cc.young ? 0x1e140c : (t ? 0x2b1a0e : 0x8a8a88) }, cc); } benchCoach[t].blob.visible = false; }
  }
}
const leaverMesh = new Map();
// v90: panchina in 3D: freccia moderna sopra chi e' selezionato; il giocatore scelto si alza e si scalda,
// l'allenatore (quando si sceglie la tattica) si alza e da' indicazioni con una nuvoletta da fumetto
const benchArrow = (() => {
  const gr = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xffd23a });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.45, 16), m); cone.rotation.x = Math.PI; gr.add(cone);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.45, 12), m); shaft.position.y = 0.42; gr.add(shaft);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); ring.rotation.x = Math.PI / 2; ring.position.y = -0.35; gr.add(ring);
  gr.visible = false; scene.add(gr); return gr;
})();
const bubble = (() => {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); spr.scale.set(2.2, 1.1, 1); spr.renderOrder = 4000; spr.visible = false; scene.add(spr);
  return { spr, cv, tex, txt: '' };
})();
function setBubble(txt) {
  if (bubble.txt === txt) return; bubble.txt = txt; const c = bubble.cv.getContext('2d'); c.clearRect(0, 0, 256, 128);
  c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 5;
  c.beginPath(); c.ellipse(128, 54, 118, 46, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(90, 92); c.lineTo(70, 124); c.lineTo(115, 97); c.fill(); c.stroke();
  c.fillStyle = '#111'; c.font = 'bold 40px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(I18N.T(txt), 128, 56); bubble.tex.needsUpdate = true;
}
// v96: sopra la testa del panchinaro scelto: la sua condizione in %, colorata come la fascia di stanchezza
const enTag = (() => {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); spr.scale.set(3.8, 0.71, 1); spr.renderOrder = 4001; spr.visible = false; scene.add(spr);
  return { spr, cv, tex, txt: '' };
})();
function showEnTag(en, x, y, z, bp) { // v104: sopra chi sta in panchina anche ruolo e forma (es. ATT ↑ 100%)
  const v = Math.round(en * 100), col = v > 60 ? '#6fe36f' : v > 35 ? '#ffd23a' : '#ff5040';
  const fm = bp && league && match && match.league && league.ps[league.me] && league.ps[league.me][bp.name] ? LG.formArrow(league.ps[league.me][bp.name].f) + ' ' : '';
  const pre = bp ? roleTxt(bp) + ' ' + fm : '', txt = pre + (game && game.cfg.fatigue ? v + '%' : '');
  if (enTag.txt !== txt) { enTag.txt = txt; const c = enTag.cv.getContext('2d'); c.clearRect(0, 0, 512, 96);
    c.font = 'bold 56px Arial'; const w = Math.min(500, c.measureText(txt).width + 60);
    c.fillStyle = 'rgba(0,0,0,.72)'; c.beginPath(); c.roundRect(256 - w / 2, 8, w, 80, 20); c.fill(); c.strokeStyle = col; c.lineWidth = 6; c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle'; const pw = c.measureText(pre).width, tw = c.measureText(txt).width, x0 = 256 - tw / 2;
    c.textAlign = 'left'; c.fillStyle = '#ffffff'; c.fillText(pre, x0, 50); c.fillStyle = col; c.fillText(txt.slice(pre.length), x0 + pw, 50); enTag.tex.needsUpdate = true; }
  enTag.spr.position.set(x, y, z); enTag.spr.visible = true;
}
function benchFocus() { // cosa e' selezionato nella schermata della panchina
  if (menuName !== 'bench') return null;
  const f = bn.stage === 'pick' ? document.querySelector('#bnpick button.cur') : document.querySelector('#bench .nav.focus'); // v104: nella scelta conta la freccia, non il fuoco
  if (bn.stage === 'out' && bn.in != null) return { kind: 'player', i: bn.in, up: true };
  if (bn.stage === 'coach') return { kind: 'coach' };
  if (f && f.dataset.coach) return { kind: 'coach' };
  if (f && f.dataset.i != null) return { kind: 'player', i: +f.dataset.i };
  return null;
}
// v106: regola d'ingresso e uscita per tutti (panchinari, allenatori, quarto uomo, guardalinee): prima al centro davanti al tunnel, poi dentro;
// al rientro la stessa strada al contrario. Nessuno attraversa piu' le panchine
function crewPath(home) {
  const lane = Math.max(-0.9, Math.min(0.9, home.z * 0.1)), pts = [{ x: home.x, z: home.z }];
  if (home.x > -HW) pts.push({ x: -HW + 2.5, z: lane }); else { pts.push({ x: -HW - 0.6, z: home.z }); pts.push({ x: -HW - 0.6, z: lane }); }
  pts.push({ x: S.TUNNEL_IN.x - 3, z: lane }); return pts;
}
function alongPath(pts, d) {
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b.x - a.x, b.z - a.z) || 1e-6; if (d <= L) { const k = d / L; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, fx: (b.x - a.x) / L, fz: (b.z - a.z) / L }; } d -= L; }
  const b = pts[pts.length - 1], a = pts[pts.length - 2], L = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: b.x, z: b.z, fx: (b.x - a.x) / L, fz: (b.z - a.z) / L };
}
function crewMove(g, home, delay, sp = 3.6, lead = false) { // v110: lead = i guardalinee al rientro sono gia' quasi al loro posto quando finisce la dissolvenza
  const iT = intro ? intro.t - intro.tC : null; // v107: nell'ingresso in campo allenatori e panchinari raggiungono i loro posti
  const out = !intro && (g.mode === 'fulltime' || (g.mode === 'halftime' && !g.htBack)), back = intro ? true : g.mode === 'halftime' && g.htBack;
  if (!out && !back) return null;
  const mT = intro ? iT : g.modeT;
  const pts = crewPath(home), L = pts.slice(1).reduce((s2, b, i) => s2 + Math.hypot(b.x - pts[i].x, b.z - pts[i].z), 0);
  const d = out ? (mT - 1.2 - delay) * sp : lead && !intro ? Math.min(L, 3 - (mT - 3.5) * sp) : L - (mT - delay) * sp;
  if (out && d <= 0) return null; if (back && d <= 0) return null; // ancora al posto / gia' tornato
  const P = alongPath(pts, Math.min(L, d)); if (back) { P.fx = -P.fx; P.fz = -P.fz; }
  return { ...P, hidden: P.x < -(HW + 6.2) || (out && d >= L) || (back && d >= L) };
}
function crewApply(m, cm, sp = 3.6) { m.root.position.set(cm.x, 0, cm.z); m.root.rotation.set(0, Math.atan2(cm.fx, cm.fz), 0); m.root.visible = m.root.visible && !cm.hidden;
  pose(m, { state: 'run', speed: sp, anim: performance.now() / 1000 * (sp > 4 ? sp * 1.6 : 6) }); } /* v108: la terna corre come i giocatori */
function drawBench(g) {
  const BF = benchFocus(); benchArrow.visible = false; bubble.spr.visible = false; enTag.spr.visible = false;
  const sw = settings.sprites === 'swos';
  for (let t = 0; t < 2; t++) {
    const z0 = S.BENCH.z[t];
    benchFig[t].forEach((m, i) => {
      const walking = (g.leavers || []).some(L => L.team === t && L.num === m.num);
      m.root.visible = !walking && !(g.bench[t][i] && g.bench[t][i].used); // v90: panchina con i giocatori anche con gli sprite 2D; v105: chi e' entrato lascia il posto vuoto (chi esce va negli spogliatoi)
      const up = t === 0 && BF && BF.kind === 'player' && BF.i === i && BF.up && !g.bench[0][i].used;
      if (up) { // si alza e si scalda: corsetta sul posto davanti alla panchina
        const tt = performance.now() / 1000; m.root.position.set(S.BENCH.x + 0.6, Math.abs(Math.sin(tt * 7)) * 0.08, benchSeatZ(t, i)); m.root.rotation.set(0, Math.PI / 2, 0);
        pose(m, { state: 'run', speed: 3.2, anim: tt * 9 }); // v105: solo corsetta e saltelli (niente braccio alzato)
        if (Math.sin(tt * 1.3) > 0.5) { const a = tt * 6; m.shoulders[0].rotation.set(-0.9 + Math.sin(a) * 0.5, 0, 0.5); m.shoulders[1].rotation.set(-0.9 + Math.sin(a + Math.PI) * 0.5, 0, -0.5); m.elbows[0].rotation.x = m.elbows[1].rotation.x = -1.5; } // giri di braccia piegate
        benchArrow.visible = !sw; benchArrow.position.set(m.root.position.x, 3.3 + Math.sin(tt * 4) * 0.12, m.root.position.z); benchArrow.rotation.y = tt * 2;
        showEnTag(g.bench[0][i].en ?? 1, m.root.position.x, 4.3, m.root.position.z, g.bench[0][i]);
      } else {
        m.root.position.set(S.BENCH.x - 0.4, 0, benchSeatZ(t, i)); m.root.rotation.set(0, Math.PI / 2, 0);
        pose(m, { state: 'run', speed: 0, anim: 0, sit: true });
        { const cm = crewMove(g, { x: S.BENCH.x - 0.4, z: benchSeatZ(t, i) }, i * 0.4 + t * 0.3); if (cm) crewApply(m, cm); } // v106: a fine tempo escono anche i panchinari
        if (t === 0 && BF && BF.kind === 'player' && BF.i === i) { benchArrow.visible = !sw; benchArrow.position.set(m.root.position.x, 2.6 + Math.sin(performance.now() / 250) * 0.12, m.root.position.z); if (!g.bench[0][i].used) showEnTag(g.bench[0][i].en ?? 1, m.root.position.x, 3.6, m.root.position.z, g.bench[0][i]); }
      }
    });
    const c = benchCoach[t];
    if (c) { c.root.visible = true; c.root.position.set(S.BENCH.x + 1.3, 0, z0 + (t ? -4.6 : 4.6)); c.root.rotation.set(0, Math.PI / 2, 0);
      const talk = t === 0 && BF && BF.kind === 'coach';
      if (talk) { // si alza, si avvicina alla linea e da' indicazioni: braccio teso e nuvoletta con la tattica
        const tt = performance.now() / 1000; c.root.position.x += 0.9; pose(c, { state: 'run', speed: 0, anim: 0 });
        c.shoulders[1].rotation.set(0.02, 0, -0.2); c.elbows[1].rotation.x = -0.08; // v100: braccia lungo il corpo, staccate dai fianchi
        c.shoulders[0].rotation.set(0.02, 0, 0.2); c.elbows[0].rotation.x = -0.08;
        benchArrow.visible = !sw; benchArrow.position.set(c.root.position.x, 3.4 + Math.sin(tt * 4) * 0.12, c.root.position.z);
        /* v113: niente piu' nuvoletta (copriva la freccia) */
      } else { pose(c, { state: 'run', speed: 0, anim: 0, coach: true }); // v97: anche a riposo braccia giu', una un po' larga e l'altra lungo il busto
        c.shoulders[1].rotation.set(0.02, 0, -0.2); c.elbows[1].rotation.x = -0.08; c.shoulders[0].rotation.set(0.02, 0, 0.2); c.elbows[0].rotation.x = -0.08; }
      { const cm = crewMove(g, { x: S.BENCH.x + 1.3, z: z0 + (t ? -4.6 : 4.6) }, 2.2 + t * 0.3); if (cm) crewApply(c, cm); } } /* v100: braccia lungo il corpo, staccate dai fianchi; v106: esce e rientra anche l'allenatore */
  }
  // chi esce cammina verso la panchina
  const alive = new Set();
  for (const L of g.leavers || []) {
    alive.add(L.k);
    let m = leaverMesh.get(L.k);
    if (!m) { m = makePlayerMesh({ id: 0, look: L.lk, role: L.role, team: L.team, num: L.num, skin: L.skin, name: L.name }); m.blob.visible = false; leaverMesh.set(L.k, m); }
    m.root.visible = !sw; m.root.position.set(L.x, 0, L.z); m.root.rotation.set(0, Math.atan2(L.fx, L.fz), 0);
    const moving = Math.hypot(L.tx - L.x, L.tz - L.z) > 0.25 && !(g.subSeq && L.stage === 'line' && g.subSeq.phase === 'five');
    pose(m, { state: 'run', anim: L.anim, speed: moving ? (L.style === 'angry' ? 5.2 : 4.2) : 0, raised: L.five || false, mood: L.style === 'angry' && moving ? 'sad' : undefined });
    if (L.style === 'clap' && (L.five === 'C' || (moving && !L.stage))) clapPose(m, performance.now() / 1000 + L.k); // v105: applauso al pubblico, le mani si toccano
  }
  for (const [k, m] of leaverMesh) if (!alive.has(k)) { scene.remove(m.root); scene.remove(m.blob); leaverMesh.delete(k); }
  // quarto uomo con la tabella luminosa
  // v105: il quarto uomo sta sempre tra le panchine; alza la tabella nei cambi e a fine tempo col recupero
  const stb = stopBoard && performance.now() / 1000 - stopBoard.t0 < 4.5 ? stopBoard : null;
  if (!g.subBoard) boardT0 = -1; else if (boardT0 < 0) boardT0 = performance.now() / 1000;
  // v176: nei cambi doppi e tripli alza la tabella, la abbassa, cambia i numeri e la rialza con la coppia dopo
  const PB = 1.5, bt = boardT0 < 0 ? 0 : performance.now() / 1000 - boardT0, nP = g.subBoard ? g.subBoard.pairs.length : 0, bi = nP > 1 ? Math.floor(bt / PB) % nP : 0, bq = bt - Math.floor(bt / PB) * PB, sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, lift = nP > 1 ? sm(bq / 0.25) * (1 - sm((bq - PB + 0.25) / 0.25)) : nP ? sm(bt / 0.3) : 1;
  const sb = g.subBoard || (stb ? { pairs: [], stop: stb.n } : null), crew = g.cfg.refOn !== false && !sw, show = (!!sb || crew) && !sw;
  fourth.root.visible = show; subBoardMesh.visible = !!sb;
  if (show) { fourth.root.position.set(-HW - 1.9, 0, 0); fourth.root.rotation.set(0, Math.PI / 2, 0); pose(fourth, { state: 'run', speed: 0, anim: 0, board: sb ? Math.max(0.001, lift) : 0 }); const cm = !sb && crewMove(g, { x: -HW - 1.9, z: 0.5 }, 3, 7.5); if (cm) crewApply(fourth, cm, 7.5); }
  drawLinesmen(g, crew); // v106: a fine tempo escono (e al rientro entrano) passando dal centro
  if (sb) {
    const key = sb.stop != null ? 'stop' + sb.stop : sb.pairs[bi].join('-'); if (key !== boardKey) { boardKey = key; if (sb.stop != null) drawStopBoard(sb.stop); else drawSubBoard(sb.pairs[bi]); }
    const fx = -HW - 1.9, fz = 0; // v90: dietro ai due giocatori, non in mezzo
    const sc = playerScale * (settings.playerScale || 1);
    subBoardMesh.scale.setScalar(sw ? 3 : sc * 1.1);
    subBoardMesh.position.set(fx + 0.2 + 0.28 * (1 - lift), sw ? 0.2 : (1.05 + 1.33 * lift) * sc, fz);
    if (sw) subBoardMesh.rotation.set(-Math.PI / 2, 0, 0); else subBoardMesh.rotation.set(0, Math.PI / 2, 0); // v90: tabella verticale, dritta verso il campo
  }
}

// v105: applauso all'altezza del petto: gomiti piegati, le mani si avvicinano e si toccano a ritmo
function clapPose(m, t) { const c = (Math.sin(t * 11) + 1) / 2;
  m.shoulders[0].rotation.set(-0.95, 0, -0.25 - c * 0.35); m.shoulders[1].rotation.set(-0.95, 0, 0.25 + c * 0.35); m.elbows[0].rotation.x = m.elbows[1].rotation.x = -1.25; }
let meshes = [];
// v31: sprite 2D stile SWOS (debug): uno per giocatore, ridisegnato solo quando cambia posa o direzione
let sprites = [];
function makeSprite(colors) {
  const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH;
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.3, depthTest: false, depthWrite: false }));
  spr.center.set(0.5, 3 / SH); spr.visible = false; scene.add(spr);
  return { spr, tex, ctx: cv.getContext('2d'), colors, key: '' };
}
function playerSpriteColors(p) {
  const c = p.role === 'GK' ? GK_COLORS[p.team] : TEAM_COLORS[p.team];
  const lk = p.name && p.role !== 'REF' ? nameHash(p.name) : p.id + (p.look || 0); // v117: come i giocatori 3D
  const sk0 = SKIN[(lk * 7) % SKIN.length];
  return { shirt: c.shirt, shorts: c.shorts, socks: c.socks, skin: sk0, hair: hairFor(sk0, HAIR_COLORS[(lk * 5 + 3) % HAIR_COLORS.length]) };
}
const refSprite = makeSprite({ shirt: 0x161616, shorts: 0x161616, socks: 0x161616, skin: 0xe0ac69, hair: 0x151515 });
function updateSprite(o, x, z, fx, fz, state, anim, speed, extra) {
  const frame = speed > 1 ? Math.floor(((anim || 0) * 2.2) / (Math.PI / 2)) & 3 : -1;
  const key = `${state}|${extra.hurt}|${dir8(fx, fz)}|${frame}|${extra.throwin ? 1 : 0}|${extra.raised ? 1 : 0}|${extra.holding ? 1 : 0}|${extra.card || ''}|${extra.diveSide}|${Math.sign(fx)}${Math.sign(fz)}`;
  if (key !== o.key) { o.key = key; drawSprite(o.ctx, o.colors, fx, fz, state, anim, speed, extra); o.tex.needsUpdate = true; }
  // v86: misurato su OpenSWOS: lo sprite di SWOS e' alto 1/30 della larghezza dell'area (circa 1,35 m in campo):
  // i nostri sprite 2D erano 1,5 volte piu' grandi e coprivano troppo campo
  const sc = playerScale * (settings.playerScale || 1) * 1.8 / 19 * SW * 0.67;
  o.spr.scale.set(sc, sc, 1); o.spr.position.set(x, 0, z); o.spr.visible = true;
  o.spr.renderOrder = 1000 + z * 10; // v34: disegnati dal fondo verso chi guarda, palla compresa
}
// v100: divisa moderna dell'arbitro: colore scelto ben diverso dalle maglie delle squadre e dei portieri
const REF_KITS = [0xe6f22a, 0x4fc3f7, 0xd62828, 0x8bd12a, 0xe83e8c, 0x7b3fbf, 0x1a1a1a];
let refKit = 0x1a1a1a;
function pickRefKit() {
  const others = [...kitMain(TEAM_COLORS[0] || {}), ...kitMain(TEAM_COLORS[1] || {}), GK_COLORS[0].shirt, GK_COLORS[1].shirt].filter(c => c != null);
  const sep = c => Math.min(...others.map(o => colDist(c, o)));
  const ok = REF_KITS.filter(c => sep(c) >= 110);
  refKit = ok.length ? ok[Math.floor(Math.random() * ok.length)] : REF_KITS.reduce((a, c) => sep(c) > sep(a) ? c : a, REF_KITS[0]);
  for (const m of [refMesh, fourth, ...linesmen.map(L => L.m)]) m.root.traverse(o => { if (!o.isMesh || !o.material || !o.material.color) return; const id = o.userData.refPart ?? (o.userData.refPart = o.material === lam(REF_SH) || o.material === lam(REF_SO) ? 1 : 0);
    if (id) { if (!o.userData.ownMat) { o.material = o.material.clone(); o.userData.ownMat = true; } o.material.color.setHex(refKit); } });
}
function buildPlayers() {
  pickGkColors(); pickRefKit();
  for (const m of meshes) { scene.remove(m.root); scene.remove(m.blob); }
  for (const o of sprites) scene.remove(o.spr);
  meshes = game.players.map(p => makePlayerMesh(p)); // attenzione: map passa anche l'indice, che finiva al posto dei colori
  sprites = game.players.map(p => makeSprite(playerSpriteColors(p)));
  applyPitchLook(); applyBall(); setupWeather(); buildBenchFigures(); paintBenches(); applyStadium(); audioApply();
}
// v51: un giocatore e' cambiato (sostituzione): si ridisegna solo lui
function rebuildPlayer(id) {
  const p = game.players[id], m = meshes[id];
  if (m) { scene.remove(m.root); scene.remove(m.blob); }
  meshes[id] = makePlayerMesh(p, undefined, { jacket: true }); /* v109: chi entra ha ancora la giacca della tuta */
  if (sprites[id]) scene.remove(sprites[id].spr);
  sprites[id] = makeSprite(playerSpriteColors(p));
}

// v56: meteo (invenzione nostra, in SWOS non c'era): pioggerella sul campo bagnato, pioggia forte sul fangoso,
// neve sul ghiacciato; le gocce cadono in un volume che segue l'azione
const WX = { obj: null, kind: null, pos: null, n: 0 };
const flakeTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c = cv.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(cv); })();
// ---------- v76: meteoriti che cadono sul campo di lava e il tornado ----------
const LV = { meteors: [], craters: [], next: 2, tor: null, torK: -1 };
const meteorGeo = new THREE.IcosahedronGeometry(0.45, 0), meteorMat = new THREE.MeshLambertMaterial({ color: 0x3a2a22, emissive: 0xff5a10, emissiveIntensity: 0.6 });
const fireMat = new THREE.SpriteMaterial({ map: (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,240,170,1)'); gr.addColorStop(0.35, 'rgba(255,140,30,.8)'); gr.addColorStop(1, 'rgba(255,60,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
const crackTex = (() => { // v81: crepe che si aprono intorno all'impatto, piene di lava
  const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d');
  let sd = 77; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  c.lineCap = c.lineJoin = 'round';
  for (let k = 0; k < 9; k++) { let x = N / 2, y = N / 2, a = k / 9 * 6.28 + r() * 0.5; c.beginPath(); c.moveTo(x, y);
    for (let s2 = 0; s2 < 6; s2++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * (5 + r() * 5); y += Math.sin(a) * (5 + r() * 5); c.lineTo(x, y); }
    c.strokeStyle = 'rgba(255,140,30,1)'; c.lineWidth = 3.5 - k * 0.15; c.shadowColor = '#ff4000'; c.shadowBlur = 6; c.stroke(); }
  const g = c.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, 22); g.addColorStop(0, 'rgba(255,220,120,1)'); g.addColorStop(0.6, 'rgba(255,90,10,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(N / 2, N / 2, 22, 0, Math.PI * 2); c.fill();
  return new THREE.CanvasTexture(cv); })();
const craterTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,200,80,1)'); gr.addColorStop(0.4, 'rgba(255,90,10,.85)'); gr.addColorStop(0.75, 'rgba(60,20,10,.7)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
function spawnMeteor(tx, tz, T) { // v172: il punto lo decide la partita, perche' li' si apre la lava
  const dx = (Math.random() - 0.5) * 30, dz = -20 - Math.random() * 15, H = 40;
  const g = new THREE.Group(); const rock = new THREE.Mesh(meteorGeo, meteorMat); g.add(rock);
  const trail = []; for (let i = 0; i < 7; i++) { const sp = new THREE.Sprite(fireMat); sp.scale.setScalar(2.2 - i * 0.25); g.add(sp); trail.push(sp); }
  scene.add(g);
  LV.meteors.push({ g, rock, trail, x0: tx - dx, z0: tz - dz, y0: H, tx, tz, t: 0, T: T || 1.8 });
}
function bigMeteor(x, z, T) { spawnMeteor(x, z); const q = LV.meteors[LV.meteors.length - 1]; q.tx = x; q.tz = z; q.x0 = x + 26; q.z0 = z - 30; q.y0 = 55; q.T = T; q.big = true; q.rock.scale.setScalar(4.2); q.trail.forEach((s, i) => s.scale.setScalar(9 - i)); } // v168: il meteorite del terremoto
let quakeT = 0;
function impact(x, z, big) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(big ? 13 : 5, big ? 13 : 5), new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6 }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = Math.random() * 6.28; m.position.set(x, 0.022, z); scene.add(m); LV.craters.push({ m, t: 0 });
  for (let i = 0; i < (big ? 30 : 10); i++) spawnPuff(x + (Math.random() - 0.5) * (big ? 8 : 2), z + (Math.random() - 0.5) * (big ? 8 : 2), 0x4a3a34);
  A.sBoom(); if (big) { quakeT = 1.5; setTimeout(() => A.sBoom(), 260); } else { camShake = Math.max(camShake, 0.35); buzz(14); } // v168: i piccoli restano di sfondo, con una vibrazione leggera
}
let camShake = 0;
const torGroup = new THREE.Group(); scene.add(torGroup); torGroup.visible = false;
{ const mat = new THREE.SpriteMaterial({ map: (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(170,160,150,.9)'); gr.addColorStop(1, 'rgba(120,110,100,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })(), transparent: true, depthWrite: false });
  for (let i = 0; i < 110; i++) { const sp = new THREE.Sprite(mat.clone()); sp.userData = { h: i / 110, a: Math.random() * 6.28 }; torGroup.add(sp); } }
function updateLava(dt, cx, cz) {
  const on = lavaOn && game;
  torGroup.visible = !!(on && game.tornado);
  if (!on) { if (LV.meteors.length || LV.craters.length) { for (const q of LV.meteors) scene.remove(q.g); for (const q of LV.craters) scene.remove(q.m); LV.meteors = []; LV.craters = []; } return; }
  if (!dt) return;
  const tm = performance.now() / 1000;
  grassMesh.material.emissiveIntensity = 0.7 + Math.sin(tm * 1.3) * 0.08 + Math.sin(tm * 3.7) * 0.04; // la lava respira
  flowLava(dt);
  if (lavaLinesMesh) { const k = 0.8 + Math.sin(tm * 2.4) * 0.2 + Math.sin(tm * 5.1) * 0.05; lavaLinesMesh.material.color.setRGB(k, k * 0.95, k * 0.9); } // linee che pulsano
  for (const q of LV.meteors) {
    q.t += dt; const k = Math.min(1, q.t / q.T), x = q.x0 + (q.tx - q.x0) * k, z = q.z0 + (q.tz - q.z0) * k, y = q.y0 * (1 - k);
    q.rock.position.set(x, y + 0.4, z); q.rock.rotation.x += dt * 5; q.rock.rotation.y += dt * 3;
    q.trail.forEach((sp, i) => { const kk = Math.max(0, k - i * 0.025); sp.position.set(q.x0 + (q.tx - q.x0) * kk, q.y0 * (1 - kk) + 0.4, q.z0 + (q.tz - q.z0) * kk); sp.material.opacity = 1 - i / 8; });
    if (k >= 1) { q.done = true; scene.remove(q.g); impact(q.tx, q.tz, q.big); }
  }
  LV.meteors = LV.meteors.filter(q => !q.done);
  for (const c of LV.craters) { c.t += dt; const k = Math.max(0, 1 - c.t / 16); c.m.material.color.setRGB(0.35 + 0.65 * k, 0.15 + 0.85 * k * k, 0.1 + 0.9 * k * k * k); c.m.material.opacity = Math.min(1, k * 3); if (c.t > 16) { scene.remove(c.m); c.m.material.dispose(); c.done = true; } } // la lava si asciuga: da gialla a rossa a crosta scura
  LV.craters = LV.craters.filter(c => !c.done);
  const T = game.tornado;
  if (T) {
    torGroup.position.set(T.x, 0, T.z);
    for (const sp of torGroup.children) { const u = sp.userData, h = u.h, r = 2.2 + h * h * 9; u.a += dt * (6 - h * 3);
      sp.position.set(Math.cos(u.a) * r, h * 20, Math.sin(u.a) * r); sp.scale.setScalar(2.6 + h * 5); sp.material.opacity = 0.55 * (1 - h * 0.5) * Math.min(1, T.t / 1.5); }
    if (Math.random() < dt * 16) spawnPuff(T.x + (Math.random() - 0.5) * 8, T.z + (Math.random() - 0.5) * 8, 0x5a4a40);
  }
}
// ---------- v73: meteo "a terra": gocce che fanno cerchi sul prato, neve che imbianca il campo con le orme ----------
const GR = { rings: [], snowMesh: null, snowCv: null, snowCtx: null, snowTex: null, acc: 0, frame: 0, lastB: null };
const SNOW_PX = 5, SNOW_HX = HW + 4, SNOW_HZ = HL + 4;
const ringGeo = new THREE.RingGeometry(0.85, 1, 20);
function setupGround(kind) {
  for (const r of GR.rings) scene.remove(r.m); GR.rings = [];
  if (GR.snowMesh) { scene.remove(GR.snowMesh); GR.snowTex.dispose(); GR.snowMesh = null; }
  if (kind === 'rain' || kind === 'heavy') {
    for (let i = 0; i < 140; i++) {
      const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xdfeaf2, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
      m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); GR.rings.push({ m, t: 1, life: 1, size: 0.3 });
    }
  }
  if (kind === 'snow') {
    const cv = document.createElement('canvas'); cv.width = Math.round(SNOW_HX * 2 * SNOW_PX); cv.height = Math.round(SNOW_HZ * 2 * SNOW_PX);
    const c = cv.getContext('2d', { willReadFrequently: true }); // v74: canvas in memoria normale: sui telefoni il caricamento continuo dava fotogrammi senza neve (sfarfallio)
    c.fillStyle = 'rgba(250,252,255,.42)'; c.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(255,255,255,${0.05 + Math.random() * 0.12})`; c.beginPath(); c.arc(Math.random() * cv.width, Math.random() * cv.height, 2 + Math.random() * 7, 0, Math.PI * 2); c.fill(); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(SNOW_HX * 2, SNOW_HZ * 2), new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.renderOrder = 1; m.receiveShadow = true; scene.add(m);
    Object.assign(GR, { snowMesh: m, snowCv: cv, snowCtx: c, snowTex: tex, acc: 0 });
  }
}
function ripple(x, z, size, life) {
  const r = GR.rings.find(q => q.t >= q.life); if (!r) return;
  r.t = 0; r.life = life; r.size = size; r.m.position.set(x, 0.018, z); r.m.visible = true;
}
function updateGround(dt, cx, cz) {
  if (!dt || !game) return;
  if (GR.rings.length) {
    const rate = WX.kind === 'heavy' ? 80 : 42;
    let n = rate * dt; while (n > 0) { if (Math.random() < n) ripple((Math.random() - 0.5) * (W + 4), cz + (Math.random() - 0.5) * 80, /* v90: su tutta la larghezza del campo */ 0.25 + Math.random() * 0.25, 0.6 + Math.random() * 0.4); n -= 1; }
    for (const p of game.players) { const v = Math.hypot(p.vx || 0, p.vz || 0); if (!p.off && v > 4 && Math.random() < dt * 3) ripple(p.x, p.z, 0.45, 0.5); } // schizzi sotto chi corre
    const b = game.ball; if (GR.lastB != null && GR.lastB < -2 && b.vy >= 0 && b.y < 0.4) ripple(b.x, b.z, 0.9, 0.7); GR.lastB = b.vy; // rimbalzo della palla
    for (const r of GR.rings) { if (r.t >= r.life) continue; r.t += dt; const k = Math.min(1, r.t / r.life);
      r.m.scale.setScalar(r.size * (0.3 + k * 1.6)); r.m.material.opacity = 0.45 * (1 - k); if (k >= 1) r.m.visible = false; }
  }
  if (GR.snowMesh) {
    const c = GR.snowCtx, P = SNOW_PX;
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.22)';
    for (const p of game.players) { if (p.off || Math.hypot(p.vx || 0, p.vz || 0) < 0.5) continue; c.beginPath(); c.arc((p.x + SNOW_HX) * P, (p.z + SNOW_HZ) * P, 0.32 * P, 0, Math.PI * 2); c.fill(); } // orme
    const b = game.ball; if (b.y < 0.35 && Math.hypot(b.vx, b.vz) > 0.5) { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc((b.x + SNOW_HX) * P, (b.z + SNOW_HZ) * P, 0.2 * P, 0, Math.PI * 2); c.fill(); } // scia della palla
    c.globalCompositeOperation = 'source-over';
    GR.acc += dt; if (GR.acc > 0.6) { GR.acc = 0; c.fillStyle = 'rgba(250,252,255,.012)'; c.fillRect(0, 0, GR.snowCv.width, GR.snowCv.height); } // continua a nevicare: il campo si imbianca e le orme si richiudono
    GR.up = (GR.up || 0) + dt; if (GR.up > 0.2) { GR.up = 0; GR.snowTex.needsUpdate = true; } // aggiornata 5 volte al secondo, basta per le orme
  }
}
function setupWeather() {
  if (WX.obj) { scene.remove(WX.obj); WX.obj.geometry.dispose(); WX.obj = null; }
  const t = game && game.cfg.pitchType;
  const kind = t === 'GHIACCIATO' ? 'snow' : t === 'FANGOSO' ? 'heavy' : t === 'BAGNATO' ? 'rain' : null;
  WX.kind = kind; setupGround(kind);
  sun.intensity = kind === 'heavy' ? 0.75 : kind ? 1.0 : 1.4;
  if (!kind) return;
  const n = kind === 'heavy' ? 4200 : kind === 'rain' ? 1800 : 3200, geo = new THREE.BufferGeometry();
  WX.n = n;
  if (kind === 'snow') {
    WX.pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { WX.pos[i * 3] = (Math.random() - 0.5) * 120; WX.pos[i * 3 + 1] = Math.random() * 32; WX.pos[i * 3 + 2] = (Math.random() - 0.5) * 150; }
    geo.setAttribute('position', new THREE.BufferAttribute(WX.pos, 3));
    // v66: fiocchi tondi e sfumati (prima quadrati: vicino alla telecamera sembravano quadrati fermi in aria)
    WX.obj = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: settings.platform === 'touch' ? 0.42 : 0.26, map: flakeTex, transparent: true, opacity: 0.95, depthWrite: false, alphaTest: 0.02 })); // v72: piu' grandi (sul telefono non si vedevano)
  } else {
    WX.pos = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 110, y = Math.random() * 32, z = (Math.random() - 0.5) * 110; WX.pos.set([x, y, z, x + 0.12, y + 0.9, z + 0.05], i * 6); }
    geo.setAttribute('position', new THREE.BufferAttribute(WX.pos, 3));
    WX.obj = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xc8d8e8, transparent: true, opacity: kind === 'heavy' ? 0.55 : 0.4, depthWrite: false }));
  }
  WX.obj.frustumCulled = false; WX.obj.renderOrder = 900; scene.add(WX.obj);
}
// v57: dall'alto la pioggia e la neve in 3D non si vedono: si disegnano sopra lo schermo
const wxCv = (() => { const c = document.createElement('canvas'); c.id = 'wxover'; Object.assign(c.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: 5 }); document.body.appendChild(c); return c; })();
const WXS = [];
function drawWeatherOverlay(dt) {
  const on = WX.kind && camera === orthoCam && !replay, c = wxCv.getContext('2d');
  const w = wxCv.width = Math.round(window.innerWidth / 2), h = wxCv.height = Math.round(window.innerHeight / 2);
  wxCv.style.width = window.innerWidth + 'px'; wxCv.style.height = window.innerHeight + 'px';
  c.clearRect(0, 0, w, h);
  if (!on) return;
  const snow = WX.kind === 'snow', n = snow ? 60 : WX.kind === 'heavy' ? 120 : 70; // v73: dall'alto meteo leggero (il resto lo fa il prato)
  while (WXS.length < n) WXS.push({ x: Math.random() * w, y: Math.random() * h, s: 0.5 + Math.random(), p: Math.random() * 6 });
  WXS.length = n;
  if (snow) c.fillStyle = 'rgba(255,255,255,.5)'; else { c.strokeStyle = WX.kind === 'heavy' ? 'rgba(210,225,240,.32)' : 'rgba(210,225,240,.25)'; c.lineWidth = 0.8; c.beginPath(); }
  for (const f of WXS) {
    if (snow) { f.y += dt * 28 * f.s; f.x += dt * (10 + Math.sin(f.p + f.y / 30) * 14); }
    else { f.y += dt * 520 * f.s; f.x -= dt * 120 * f.s; }
    if (f.y > h) { f.y -= h; f.x = Math.random() * w; } if (f.x < 0) f.x += w; if (f.x > w) f.x -= w;
    if (snow) { c.beginPath(); c.arc(f.x, f.y, 0.5 + f.s * 0.6, 0, Math.PI * 2); c.fill(); }
    else { c.moveTo(f.x, f.y); c.lineTo(f.x + 2 * f.s, f.y - 8 * f.s); }
  }
  if (!snow) c.stroke();
}
function updateWeather(dt, cx, cz) {
  drawWeatherOverlay(dt); updateGround(dt, cx, cz); updateLava(dt, cx, cz); updatePools(dt); updatePrints(dt);
  if (!WX.obj) return;
  WX.obj.visible = camera !== orthoCam;
  if (WX.kind !== 'snow') WX.obj.position.set(0, 0, cz); // v90: pioggia su tutta la larghezza, non solo attorno alla palla // la neve resta ferma sul campo: non scivola piu' insieme all'azione
  const P = WX.pos, n = WX.n, tm = performance.now() / 1000;
  if (WX.kind === 'snow') {
    for (let i = 0; i < n; i++) { const k = i * 3; P[k + 1] -= dt * (1.2 + (i % 5) * 0.15); P[k] += Math.sin(tm * 0.8 + i) * dt * 0.4; if (P[k + 1] < 0) { P[k + 1] += 32; P[k] = (Math.random() - 0.5) * 120; P[k + 2] = (Math.random() - 0.5) * 150; } }
  } else {
    const v = WX.kind === 'heavy' ? 26 : 19;
    for (let i = 0; i < n; i++) { const k = i * 6; P[k + 1] -= v * dt; P[k + 4] -= v * dt; P[k] -= v * dt * 0.12; P[k + 3] -= v * dt * 0.12;
      if (P[k + 1] < 0) { const x = (Math.random() - 0.5) * 110, z = (Math.random() - 0.5) * 110; P.set([x, 32, z, x + 0.12, 32.9, z + 0.05], k); } }
  }
  WX.obj.geometry.attributes.position.needsUpdate = true;
}

// ---------- telecamera dall'alto ----------
const cam = { x: 0, z: 0 };
function updateCamera(dt, snap, ballIn) {
  let b = ballIn || game.ball;
  { const R = game && game.mode === 'restart' && game.restart; /* v103: rimessa dal fondo: l'attesa di 1 s solo se non c'e' cambio inquadratura */
    if (R && R.type === 'goalkick' && R.wk && R.waitT == null && !replay) R.waitT = R.team === 0 && (tvMode() || spTopOn()) ? 0.15 : 1.0; }
  if (tvMode()) { updateTvCamera(dt, snap, b); return; }
  if ((spTopOn() || trPenView()) && !replay && updateTvCamera(dt, snap, b, true)) return; /* v125: rigori in allenamento sempre da dietro */
  camera = orthoCam; if (game && game.solo && !replay) b = soloFocus(b); // v131
  const w = renderer.domElement.clientWidth || 1, h = renderer.domElement.clientHeight || 1;
  // su schermi molto larghi (telefoni) la vista non supera la larghezza del campo + 2.5 m per lato
  // v31: lo zoom vale anche sui telefoni (prima il limite di larghezza lo annullava) e sul cellulare si parte un 20% piu' vicini
  const touchZoom = S.C5 ? 1 : settings.platform === 'touch' || (settings.platform == null && matchMedia('(pointer: coarse)').matches) ? (isPhone() ? 1.45 : 1.36) : 1; /* v167: sul tablet un po' piu' vicino (era 1,2) */ // v119: nel calcio a 5 il campo e' piccolo: niente zoom in piu' sul telefono // v90: sul cellulare piu' vicini, sul tablet come prima
  const viewH = Math.min(VIEW_H, (W + 5) * (S.C5 ? 1.5 : 1) * h / w) / (settings.zoom * touchZoom), viewW = viewH * w / h; /* v125: calcio a 5: sugli schermi larghi comandava la larghezza del campo (lo zoom non cambiava): ora la vista si allarga del 50% */
  const len = viewH / Math.cos(SWOS_TILT); // metri di campo visibili in lunghezza
  camera.left = -viewW / 2; camera.right = viewW / 2; camera.top = viewH / 2; camera.bottom = -viewH / 2;
  camera.updateProjectionMatrix();
  const tx = b.x + b.vx * 0.15, tz = b.z + b.vz * 0.15;
  const k = snap ? 1 : 1 - Math.exp(-5 * dt);
  // v36: col touch la telecamera puo' uscire oltre la linea laterale quanto i comandi a schermo,
  // cosi' rimesse laterali e azioni sulla fascia non finiscono sotto il pulsante TIRO o la levetta
  const touchUI = document.body.classList.contains('touch') ? 170 * (touchK || 1) / (h / viewH) : 0;
  const mx = Math.max(0, HW + 2.5 + touchUI - viewW / 2), mz = Math.max(0, HL + 14 - len / 2);
  cam.z += (tz - cam.z) * k; cam.z = THREE.MathUtils.clamp(cam.z, -mz, mz);
  // radar sopra il campo (16:9): se il pallone sta nella fascia alta dello schermo, dove c'e' il radar,
  // la telecamera si sposta a destra quanto serve perche' l'azione resti nella parte libera
  // (anche rimesse laterali e calci d'angolo vicino all'angolo in alto a destra)
  const ppu = h / viewH; // pixel per metro di schermo
  // v53: la telecamera asseconda la palla in larghezza: quando si gioca sulla fascia destra si sposta a destra
  // quanto serve perche' la linea laterale resti a sinistra del radar (che finisce sopra gli spalti);
  // per equilibrio fa lo stesso anche sulla fascia sinistra
  const extra = radarOverlay && radarW ? (radarW + 30) / ppu : 0;
  const lim = mx + extra;
  let want = THREE.MathUtils.clamp(tx * (lim / Math.max(1, HW - 4)), -lim, lim);
  { const me = soloMe(); if (me && !me.off && !replay && viewW > 20) want = THREE.MathUtils.clamp(THREE.MathUtils.clamp(want, me.x - viewW / 2 + 4 + extra, me.x + viewW / 2 - 4), -lim, lim); } // v131: carriera: il tuo giocatore sempre visibile, mai sotto il radar
  cam.x += (want - cam.x) * k;
  cam.x = THREE.MathUtils.clamp(cam.x, -lim, lim);
  const D = 150;
  // v33: con il filtro pixel la telecamera si sposta solo a pixel interi (come lo scorrimento dell'Amiga): niente tremolio di righe ed erba
  let cx = cam.x, cz = cam.z;
  const PIXH = { light: 540, amiga: 256 }[settings.pixel];
  if (PIXH) {
    const lowH = Math.round(h / Math.max(1, h / PIXH)), px = viewH / lowH;
    cx = Math.round(cx / px) * px; cz = Math.round(cz * Math.cos(SWOS_TILT) / px) * px / Math.cos(SWOS_TILT);
  }
  camera.position.set(cx, D * Math.cos(SWOS_TILT), cz + D * Math.sin(SWOS_TILT));
  camera.lookAt(cx, 0, cz);
  cam.viewW = viewW; cam.len = len;
}

// v51: telecamera TV (PES/FIFA): sta sulla linea laterale (lato x positivo), alta, segue la palla in lunghezza
const tvc = { z: 0, x: 0, off: 0, init: false };
// v59: solo sui calci piazzati di chi gioca (quelli del computer restano in vista laterale), tranne i rigori del computer
// v54: punizioni vicino all'area e rigori: telecamera dietro chi batte (FIFA/PES); resta per tutto il tiro
// (anche durante l'effetto) e torna laterale quando la palla la tocca un altro, esce, entra o dopo 2,5 s
const spc = { on: false, gz: 0, taker: -1, t: 0 };
const isPhone = () => Math.min(screen.width || 9999, screen.height || 9999) < 600; // v90
let camFreezeT = 0; // v90: fermo immagine (secondi) durante i passaggi di telecamera
let spDirUp = false, spOffT = 0; /* v103 */
let drone = null; // v90b: dichiarato qui: serve anche ai calci piazzati
let spPrevOn = false;
let penBasis = null; /* v124 */
let lastRcam = null; /* v125 */
function trPenView() { return !!(game && game.train && (game.train.kind === 'pk' || game.train.kind === 'pkd')); } /* v125: rigori in allenamento: sempre la vista da dietro */
function setPieceCam(g) {
  if (trPenView() && spc.on && spc.pen && !(g.mode === 'restart' && g.restart && g.restart.type === 'penalty')) return true; /* v126: anche se dopo la parata la palla esce (angolo, rimessa) la vista da dietro resta: niente voli */
  if (g.mode === 'restart' && g.restart && g.restart.placed !== false) {
    const r = g.restart, gz = g.teams[r.team].attack * HL;
    // v55: punizioni dalla meta' campo avversaria in poi (in SWOS da li' si puo' tirare in porta)
    const near = r.type === 'penalty' || r.type === 'goalkick' || (r.type === 'freekick' && g.ball.z * g.teams[r.team].attack > 0);
    if (near && (r.type === 'penalty' || (r.team === 0 && (!g.solo || r.taker === g.solo.id)))) { spc.on = true; spc.ext = false; spc.gz = gz; spc.taker = r.taker; spc.t = 0; spc.penOut = false; spc.pen = r.type === 'penalty'; spc.gk = r.type === 'goalkick'; spc.endT = null; spc.passT = null; spc.shotT = null; return true; }
    spc.on = spc.ext = false; return false;
  }
  if (trPenView() && spc.on && spc.pen) return true; /* v125: rigori in allenamento: la vista da dietro resta dal primo all'ultimo tiro (niente voli tra un rigore e l'altro) */
  // v141: azione nata da una punizione: appena la palla e' nelle mani di un portiere (anche il tuo) si torna alla vista normale e ci si resta anche al rinvio;
  // v142: SOLO con la palla in mano: sulla respinta la vista resta da dietro (la palla puo' tornare a un tuo attaccante)
  const spEnd = () => { spc.on = spc.ext = spc.hold = false; spc.endNow = true; return false; };
  if (!g.gkHold) spc.noHold = null;
  else if (spc.noHold === g.gkHold.id) return spEnd();
  else if (g.mode === 'play' && spc.on && !spc.gk && !spc.pen && g.players[g.gkHold.id].team === 0 && (!g.solo || g.gkHold.id === g.solo.id) && settings.gkAfterFk !== false) { spc.regk = true; } // v167: dopo una tua punizione la palla e' del TUO portiere: si vola dietro di lui, e dopo il rinvio si torna alla vista normale
  else if (g.mode === 'play' && spc.on && !spc.gk && !spc.pen) { spc.noHold = g.gkHold.id; return spEnd(); }
  // v57: rimessa del portiere con la palla in mano: vista da dietro anche qui (FIFA/PES)
  if (g.gkHold && g.mode === 'play' && g.players[g.gkHold.id].team === 0 && (!g.solo || g.gkHold.id === g.solo.id)) { const k = g.players[g.gkHold.id]; spc.on = true; spc.gz = g.teams[k.team].attack * HL; spc.taker = k.id; spc.t = 0; spc.pen = false; spc.gk = true; spc.hold = true; spc.ext = false; spc.endT = null; return true; }
  spc.hold = false;
  if (!spc.on) return false;
  if (g.gkHold && !spc.gk) { spc.on = spc.ext = false; return false; } // v117: azione da punizione: se il portiere avversario blocca si torna subito alla vista dall'alto (il tuo passa prima dalla vista del rinvio)
  // v104: dall'alto, attaccando verso il basso: dopo il calcio si resta da dietro (vista di gioco) finche' la palla non e' del portiere avversario o esce
  if (spc.ext) { if (g.mode !== 'play' || g.gkHold) { spc.on = spc.ext = false; return false; } return true; } // v107: finisce solo se la palla esce, c'e' un gol o la prende in mano un portiere (anche il tuo)
  const extOK = () => !tvMode() && spTopOn() && spc.gz > 0 && !spc.pen && g.mode === 'play';
  if (g.mode !== 'play' && !(spc.pen && g.mode === 'goal' && spc.t < 4)) { spc.on = false; return false; }
  // v127: rigore in partita: appena la palla esce dall'area si torna subito alla visuale normale (col gioco fermo durante il volo)
  if (spc.pen && g.mode === 'play' && spc.t > 0.1 && (Math.abs(g.ball.x) > S.PITCH.boxW / 2 || (spc.gz - g.ball.z) * Math.sign(spc.gz) > S.PITCH.boxD)) { spc.on = false; spc.penOut = true; return false; }
  const other = g.lastTouch && g.lastTouch.id !== spc.taker;
  // v55: sul rigore, dopo la parata o il tocco, la vista da dietro resta ancora ~1,5 s per capire come finisce
  if (spc.pen && (other || g.mode === 'goal')) { if (spc.endT == null) spc.endT = spc.t; if (spc.t - spc.endT > 1.5) { spc.on = false; spc.penOut = true; return false; } return true; }
  // v94: passaggio corto al compagno: la vista resta per il suo tiro, l'effetto e ancora un secondo abbondante per capire com'e' andata
  if (!spc.gk && other && g.lastTouch.team === g.players[spc.taker].team) {
    if (spc.passT == null) spc.passT = spc.t;
    if ((tvMode() || spTopOn()) && !spc.pen && g.mode === 'play') { spc.ext = true; return true; } // v105: punizione corta: si passa alle spalle di chi ha ricevuto e lo si segue finche' l'azione non finisce (v106: in tutte le visuali)
    const k = g.kick;
    if (k && k.kind === 'shot' && k.team === g.players[spc.taker].team && k.by !== spc.taker) { if (spc.shotT == null) spc.shotT = spc.t; if (spc.t - spc.shotT > 1.8) { if (extOK()) { spc.ext = true; return true; } spc.on = false; return false; } return true; }
    if (spc.t - spc.passT > 2.2) { if (extOK()) { spc.ext = true; return true; } spc.on = false; return false; }
    return true;
  }
  if (spc.t > (spc.gk ? 0.65 : 2.5) || other) { if (extOK() && !spc.gk) { spc.ext = true; return true; } spc.on = false; return false; } // v60: portiere: giusto il tempo dell'effetto, poi laterale
  return true;
}
const camBehind = () => spc.on && (tvMode() || spTopOn() || trPenView()) && !replay;
const behindPlay = () => isBehind() && !camBehind() && !replay && !!game && !game.so;
function updateTvCamera(dt, snap, b, onlySet) {
  let spNow = game && !replay && setPieceCam(game);
  // v103: niente doppio volo (es. presa del portiere): se la vista da dietro si spegne per un attimo senza che chi batte abbia calciato, resta
  if (spNow) { spOffT = 0; spc.endNow = false; }
  else if (game && !replay && spPrevOn && !spc.penOut && !spc.endNow && spOffT < 0.35 && game.mode !== 'goal' && !(game.kick && game.kick.by === spc.taker)) { spOffT += dt; spc.on = true; spNow = true; }
  // v90: entrando nella vista da dietro, fermo immagine (opzione) mentre la telecamera ci vola
  if (!!spNow !== spPrevOn && !snap && !replay) { // v90b: entrando e uscendo dalla vista da dietro la telecamera vola tipo drone
    // v103: dall'alto con l'attacco verso l'alto la vista da dietro guarda gia' nello stesso verso: solo uno zoom morbido, senza fermo;
    // verso il basso (rotazione netta) volo col fermo immagine (opzione); nelle visuali TV/da dietro volo senza fermo (opzione)
    if (spNow) spDirUp = spc.gz < 0;
    const top = !tvMode(), up = top && spDirUp;
    const fr = !spNow && spc.pen && game.mode === 'play' ? true : up ? false : top ? settings.freezeTopDown !== false : isBehind() ? !!settings.freezeBehind : settings.freezeSide !== false; // v105: laterali col fermo di serie
    drone = { t: 0, from: camPose(), freeze: fr, dur: up ? 0.75 : 1.2, oProj: camera.isOrthographicCamera ? camera.projectionMatrix.clone() : null }; // v107: volo un po' piu' corto
  }
  if (spNow && spc.regk && !snap && !replay) { drone = { t: 0, from: camPose(), freeze: tvMode() ? isBehind() ? !!settings.freezeBehind : settings.freezeSide !== false : settings.freezeTopDown !== false, dur: 1.1, oProj: null }; tvc.bp = tvc.lk = null; spc.cp = null; } spc.regk = false; // v167
  spPrevOn = !!spNow;
  if (onlySet && !spNow) { tvc.bp = null; tvc.lk = null; spc.cp = null; return false; }
  camera = tvCam;
  if (spNow && spc.ext) { behindFollow(dt, snap, b); return true; }
  if (spNow) {
    if (game.mode !== 'restart') spc.t += dt;
    const w0 = renderer.domElement.clientWidth || 1, h0 = renderer.domElement.clientHeight || 1;
    tvCam.aspect = w0 / h0; tvCam.fov = spc.fov || 40; tvCam.updateProjectionMatrix();
    // v56: sulla linea palla-porta, dietro la palla; piu' la punizione e' lontana, piu' la telecamera sale e arretra
    if (game.mode === 'restart' || !spc.cp || spc.hold) {
      // v90: sempre dritta verso il fondo campo, senza ruotare per centrare la porta (come in SWOS):
      // la telecamera si sposta un po' verso il centro e allarga l'inquadratura per far vedere porta e tiratore
      const bx = b.x, bz = b.z, gz = spc.gz;
      const d = Math.abs(gz - bz) || 1, ux = 0, uz = Math.sign(gz - bz) || 1;
      // portiere: dietro di lui, non troppo lontano (dietro c'e' la porta e la tribuna), sguardo verso il centrocampo
      const back = spc.gk ? 13 : 9 + d * 0.16, up = spc.gk ? 4.2 : 4.2 + d * 0.13, ahead = spc.gk ? 30 : d * 0.45; // v81: portiere: piu' bassa e arretrata, cosi' non e' tagliato   // v57: un po' piu' alta
      const camX = spc.pen ? bx : bx * (spc.gk ? 0.6 : 0.55);
      spc.cp = new THREE.Vector3(camX, up, bz - uz * back); spc.uz = uz; spc.cpPass = null;
      spc.lk0 = new THREE.Vector3(camX, 0.8, bz + uz * ahead);
      // larghezza: porta (x = 0, +-6 m) e tiratore devono stare dentro; mai sotto i 40 gradi
      const asp = (renderer.domElement.clientWidth || 1) / (renderer.domElement.clientHeight || 1);
      const halfW = Math.max((Math.abs(camX) + 6) / (d + back), (Math.abs(bx - camX) + 3) / back);
      spc.fov = THREE.MathUtils.clamp(2 * Math.atan(halfW / asp) * 180 / Math.PI * 1.1, 40, 75);
    }
    // durante il tiro la telecamera resta ferma e segue la palla con lo sguardo
    const look = game.mode === 'restart' ? spc.lk0 : spc.lk0.clone().lerp(new THREE.Vector3(spc.lk0.x, Math.max(0.5, b.y), b.z), 0.6); // v90: segue la palla solo in profondita' e altezza, senza ruotare
    // v103: punizione corta a un compagno lontano: la telecamera arretra e sale dritta (senza girarsi), circa alla distanza della vista da dietro
    if (spc.passT != null && !spc.gk && !spc.cpPass && game.lastTouch) { const r = game.players[game.lastTouch.id], sp = Math.abs(r.x - spc.cp.x) + Math.abs(r.z - b.z) * 0.3;
      spc.cpPass = sp > 9 ? new THREE.Vector3(spc.cp.x, Math.max(spc.cp.y, Math.min(15.5, 6 + sp * 0.4)), spc.cp.z - (spc.uz || 1) * Math.min(12, sp * 0.45)) : spc.cp; }
    const cpT = spc.passT != null && spc.cpPass ? spc.cpPass : spc.cp;
    tvc.bp = tvc.bp && !snap ? tvc.bp.lerp(cpT, 1 - Math.exp(-(cpT === spc.cp ? 6 : 2.2) * dt)) : cpT.clone();
    tvc.lk = tvc.lk && !snap ? tvc.lk.lerp(look, 1 - Math.exp(-8 * dt)) : look.clone();
    tvCam.position.copy(tvc.bp); tvCam.lookAt(tvc.lk);
    tvc.init = false; // al ritorno la vista laterale riparte dalla palla
    return true; // v90b: prima mancava e dall'alto la vista da dietro non partiva mai
  }
  spc.cp = null;
  if (behindPlay()) { behindFollow(dt, snap, b); return true; }
  tvc.bp = null; tvc.lk = null;
  return tvSide(dt, snap, b);
}
function behindFollow(dt, snap, b) { if (game && game.solo && !replay) b = soloFocus(b); // v90: telecamera di gioco da dietro: sempre dritta verso la porta avversaria, non ruota mai
  { const a = game.teams[0].attack, w1 = renderer.domElement.clientWidth || 1, h1 = renderer.domElement.clientHeight || 1;
    tvCam.aspect = w1 / h1; tvCam.fov = (isPhone() ? 44 : 50) / (settings.zoom || 1); tvCam.updateProjectionMatrix();
    const tx = THREE.MathUtils.clamp(b.x + (b.vx || 0) * 0.2, -HW + 6, HW - 6), tz = THREE.MathUtils.clamp(b.z + (b.vz || 0) * 0.25, -HL - 2, HL + 2);
    const nr = settings.camera === 'behind2' && !(spc.on && spc.ext), cp = nr ? new THREE.Vector3(tx * 0.93, 9.2, tz - a * 13.5) : new THREE.Vector3(tx * 0.85, 15.5, tz - a * 21), lk = nr ? new THREE.Vector3(tx * 0.93, 0, tz + a * 8) : new THREE.Vector3(tx * 0.85, 0, tz + a * 9); // v167: vista vicina
    const kk = snap || !tvc.bp ? 1 : 1 - Math.exp(-4 * dt);
    tvc.bp = tvc.bp ? tvc.bp.lerp(cp, kk) : cp.clone(); tvc.lk = tvc.lk ? tvc.lk.lerp(lk, kk) : lk.clone();
    tvc.lk.x = tvc.bp.x; // dritta: mai ruotare
    tvCam.position.copy(tvc.bp); tvCam.lookAt(tvc.lk);
    tvc.init = false; cam.len = 60; cam.viewW = W; cam.x = tvc.bp.x; cam.z = tvc.lk.z;
    return true;
  }
}
function tvSide(dt, snap, b) {
  if (game && game.solo && !replay) b = soloFocus(b);
  const w = renderer.domElement.clientWidth || 1, h = renderer.domElement.clientHeight || 1;
  const far = settings.camera === 'tvfar';
  // v52: piu' stretta sull'azione, come PES/FIFA; segue la palla anche in larghezza e anticipa dove va il gioco
  const ph = settings.platform === 'touch' && !far; // v80: sul telefono la TV vicina e' piu' vicina e un po' piu' bassa (giocatori piu' grandi)
  const back = far ? 74 : ph ? 38 : 44, up = far ? 48 : ph ? 24 : 28, // v90b: laterale un po' piu' vicina
    dolly = Math.max(0, -tvc.x) * (far ? 0.35 : 0.5); // v90b: palla sul lato lontano: la telecamera si avvicina (scorre, non ruota)
  const _u = 0, fov = (far ? 18.7 : ph ? 20 : 21.5) / (settings.zoom || 1); // v57: un po' piu' alta: piu' campo, meno fondo // v55: TV lontana ~15% piu' vicina // v54: vicina un pelo piu' larga, lontana un po' piu' stretta
  tvCam.aspect = w / h; tvCam.fov = fov; tvCam.updateProjectionMatrix();
  const k = snap || !tvc.init ? 1 : 1 - Math.exp(-3 * dt); tvc.init = true;
  const lead = 0.55;
  const tz = THREE.MathUtils.clamp(b.z + (b.vz || 0) * lead, -HL + (far ? 14 : 9), HL - (far ? 14 : 9));
  const tx = THREE.MathUtils.clamp(b.x + (b.vx || 0) * lead * 0.5, -HW, HW);
  tvc.z += (tz - tvc.z) * k; tvc.x += (tx - tvc.x) * k;
  // la palla resta un po' sopra il centro dello schermo: cosi' l'azione sulla fascia vicina non finisce sotto il radar
  const wantOff = (far ? 6 : 4.5) + (radarOverlay && radarH ? 2 : 0);
  tvc.off += (wantOff - tvc.off) * (snap ? 1 : 1 - Math.exp(-2 * dt));
  tvCam.position.set(HW + back - dolly, up - dolly * 0.35, tvc.z); // v90: carrellata orizzontale pura (prima 0,94: ruotava di 1-2 gradi)
  tvc.off = Math.min(tvc.off, HW - (far ? 12 : 9) - tvc.x); // v57: mai mirare oltre la linea laterale vicina (meno fondo, piu' campo)
  tvCam.lookAt(tvc.x + tvc.off, 0, tvc.z);
  // se la palla scende comunque sotto il bordo alto del radar, la telecamera la riporta su
  if (radarOverlay && radarH) {
    tvCam.updateMatrixWorld(); const pv = new THREE.Vector3(b.x, 0, b.z).project(tvCam);
    const py = (1 - pv.y) / 2 * h;
    if (py > radarTop - 30) { tvc.off = Math.min(tvc.off + (py - radarTop + 30) / h * 10, HW - (far ? 12 : 9) - tvc.x + 3); tvCam.lookAt(tvc.x + tvc.off, 0, tvc.z); }
  }
  const dist = Math.hypot(back - dolly + HW - tvc.x, up);
  cam.len = 2 * dist * Math.tan(THREE.MathUtils.degToRad(fov) / 2) * (w / h); cam.viewW = W; cam.x = 0; cam.z = tvc.z;
}

const radarCv = document.getElementById('radar');
const blurCv = document.getElementById('blurbg');
const appEl = document.getElementById('app');
let radarW = 0, radarH = 0, radarTop = 0, gameX = 0, gameW = 0, radarX = 0, radarOverlay = false;
var touchK; // v165
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  // v20: scritte e indicatori in proporzione allo schermo (uguali su portatile e 4K)
  document.documentElement.style.setProperty('--ui', Math.min(2.4, Math.max(1, h / 820)).toFixed(2));
  { const tab = Math.min(w, h) >= 600; touchK = ({ small: 0.8, large: 1.25 }[settings.touchSize] || 1) * (tab ? 1.4 : 1); // v165: comandi touch: sul tablet +40% e un po' piu' in alto
    document.documentElement.style.setProperty('--tc', touchK.toFixed(3)); document.documentElement.style.setProperty('--tu', (tab ? Math.round(h * 0.06) : 0) + 'px'); }
  const landscape = w > h * 1.15;
  const is43 = settings.format === '4:3' && landscape;
  if (is43) {
    // 4:3 vero: niente allargamento, bande ai lati; il radar va nella banda destra
    gameW = Math.min(w, Math.round(h * 4 / 3)); gameX = Math.round((w - gameW) / 2);
    radarW = gameX >= 70 ? gameX : 0; radarX = gameX + gameW;
    radarH = h; radarTop = 0; radarOverlay = false;
  } else {
    // 16:9: campo a tutto schermo, radar semitrasparente sopra il campo, in alto a destra
    gameW = w; gameX = 0; radarOverlay = true;
    const RADAR_SIZES = { small: 0.19, normal: 0.26, large: 0.36 }; // ridotto, normale, largo
    radarH = landscape ? Math.round(h * (RADAR_SIZES[settings.radarSize] || 0.26) * (S.C5 ? 1.45 : 1)) : 0; // v120: nel calcio a 5 radar piu' grande
    radarW = radarH ? Math.round(radarH * W / L) + 16 : 0;
    radarX = w - radarW - 12; radarTop = 58;
    if (tvMode() && radarH) { // v51: con la telecamera TV il radar sta in basso al centro, in orizzontale, come in PES e FIFA
      radarH = Math.round(h * (RADAR_SIZES[settings.radarSize] || 0.26) * 0.62 * (S.C5 ? 1.4 : 1));
      radarW = Math.round((radarH - 16) * L / W) + 16;
      radarX = Math.round((w - radarW) / 2); radarTop = h - radarH - 14;
    }
  }
  // v29: filtro pixel: il campo viene disegnato a bassa risoluzione e ingrandito a pixel netti
  const PIX = { light: 540, amiga: 256 }[settings.pixel];
  if (PIX) {
    const f = Math.max(1, h / PIX);
    renderer.setPixelRatio(1);
    renderer.setSize(Math.round(gameW / f), Math.round(h / f), false);
    renderer.domElement.style.width = gameW + 'px'; renderer.domElement.style.height = h + 'px';
    renderer.domElement.style.imageRendering = 'pixelated';
  } else {
    renderer.setPixelRatio(vidLight ? 1 : Math.min(window.devicePixelRatio, 2)); // v117: su telefono e tablet mentre si registra il video si disegna a risoluzione normale (gioco e video non vanno a scatti)
    renderer.setSize(gameW, h);
    renderer.domElement.style.imageRendering = '';
  }
  appEl.style.left = gameX + 'px'; appEl.style.width = gameW + 'px';
  radarCv.style.display = radarW ? 'block' : 'none';
  radarCv.style.left = radarX + 'px'; radarCv.style.top = radarTop + 'px';
  radarCv.width = Math.max(1, radarW * 2); radarCv.height = Math.max(1, radarH * 2);
  radarCv.style.width = radarW + 'px'; radarCv.style.height = radarH + 'px';
  radarCv.classList.toggle('overlay', radarOverlay);
  blurCv.width = Math.max(1, Math.round(w / 6)); blurCv.height = Math.max(1, Math.round(h / 6));
  const B = document.body.classList;
  B.toggle('portrait', h > w && settings.platform === 'touch');
  B.toggle('fmt43', is43);
  for (const f of ['black', 'blur', 'tv']) B.toggle('frame-' + f, is43 && settings.frame === f);
  B.toggle('scan', !!settings.scanlines);
  const st = document.documentElement.style;
  st.setProperty('--gx', gameX + 'px'); st.setProperty('--gw', gameW + 'px'); st.setProperty('--gr', (w - gameX - gameW) + 'px');
}
// sfondo sfocato "tipo storie": la partita stessa ingrandita e sfocata ai lati
let blurTick = 0;
function drawBlur() {
  if (!document.body.classList.contains('frame-blur')) return;
  if (++blurTick % 3) return;
  const c = blurCv.getContext('2d'), bw = blurCv.width, bh = blurCv.height;
  const src = renderer.domElement, sw = bw, sh = sw * src.height / src.width;
  c.filter = 'blur(3px) brightness(0.65) saturate(1.2)';
  c.drawImage(src, 0, (bh - sh) / 2, sw, sh);
  c.filter = 'none';
}

// ---------- Opzioni ----------
const awayPick = () => pitchBackTo === 'teamsel' && !started && !MO && !!(match && match.fr && match.away); // v151: amichevole in trasferta: la scelta dello stadio vale solo per questa partita
function renderOptions() {
  document.querySelectorAll('[data-opt]').forEach(b => {
    const v = b.dataset.opt === 'stadium' && awayPick() ? match.stad || stadOf(match.t1)[1] : settings[b.dataset.opt];
    b.classList.toggle('sel', String(v) === b.dataset.val);
  });
  document.getElementById('framerow').classList.toggle('off', settings.format !== '4:3');
  document.getElementById('radarrow').classList.toggle('off', settings.format === '4:3');
  document.getElementById('stoprow').classList.toggle('off', !settings.stoppage);
  if (typeof renderInputRow === 'function') renderInputRow();
  for (const q of ['touchrow', 'vibrow']) document.getElementById(q).style.display = settings.platform === 'touch' && (q === 'touchrow' || navigator.vibrate) ? '' : 'none'; // v165, v166
  if (typeof renderFocus === 'function') renderFocus();
}
document.querySelectorAll('[data-lang]').forEach(b => { const on = (settings.lang || '') === b.dataset.lang; b.classList.toggle('sel', on); b.addEventListener('click', () => { if ((settings.lang || '') === b.dataset.lang) return; if (b.dataset.lang) settings.lang = b.dataset.lang; else delete settings.lang; saveSettings(); location.reload(); }); });
document.querySelectorAll('[data-opt]').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.opt; let v = b.dataset.val;
  if (v === 'true' || v === 'false') v = v === 'true';
  if (k === 'halfSeconds' || k === 'maxSubs') v = +v;
  if (k === 'stadium' && awayPick()) { match.stad = v; rndStad = null; renderOptions(); applyStadium(); return; }
  settings[k] = v; saveSettings(); renderOptions(); resize();
  if (game && k === 'offside') game.cfg.offside = v;
  if (game && k === 'bicycle') game.cfg.bicycle = v;
  if (game && k === 'headerAftertouch') game.cfg.headerAftertouch = v;
  if (game && ['backpass', 'gkHoldLimit', 'stoppage', 'stoppageShow', 'injuries', 'pkGuide'].includes(k)) game.cfg[k] = v;
  if (k === 'camera' && game) updateCamera(0, true);
  if (k === 'stadium' || k === 'tod') applyStadium();
  if (k === 'audioOn') { audioApply(); if (musWant) menuMusic(true); }
  if (k === 'poolPhysics' && game) game.cfg.poolPhysics = v;
  if (k === 'halfSeconds' && game) game.cfg.halfSeconds = v;
  if (game && k === 'debugRec') { if (v && !rec) recStart(); if (!v) { rec = null; $('recdl').style.display = 'none'; } }
}));
window.addEventListener('resize', resize); resize();

// ---------- comandi ----------
// Piattaforma: decide quale tasto fa da "tasto unico" (il gamepad funziona sempre)
// win = Ctrl (sinistro o destro) · mac = Alt/Option (sinistro o destro) · touch = joystick a schermo
const PLATFORMS = {
  win: { name: 'Windows', fire: 'Ctrl' },
  mac: { name: 'Mac', fire: 'Alt (Option)' },
  touch: { name: 'Telefono / Tablet', fire: 'tasto TIRO' },
};
function detectPlatform() {
  const ua = navigator.userAgent || '', pf = navigator.platform || '';
  const coarse = matchMedia('(pointer: coarse)').matches;
  if (/Android|iPhone|iPad|iPod/i.test(ua) || (/Mac/i.test(pf) && navigator.maxTouchPoints > 1)) return 'touch';
  if (/Mac/i.test(pf)) return 'mac';
  if (/Win/i.test(pf)) return 'win';
  return coarse ? 'touch' : 'win';
}
// comando attivo: 'keyboard' | 'gamepad' | 'touch' (uno solo alla volta, per evitare conflitti)
// v21: colpetto diverso fra dito (touch) e tastiera/joystick
const tapKey = () => (settings.platform === 'touch' && inputMode() === 'touch') ? 'tapTouch' : 'tapDesk';
function applyTap() {
  if (!game) return;
  game.cfg.tapTime = settings[tapKey()];
  game.cfg.maxHold = game.cfg.tapTime + 0.25;
}
let padAuto = false; // v103
const inputMode = () => settings.inputBy[settings.platform] || (settings.platform === 'touch' ? 'touch' : 'keyboard');
function applyPlatform() {
  document.body.classList.toggle('touch', settings.platform === 'touch' && inputMode() === 'touch');
  keys.clear();
  if (typeof resize === 'function' && radarCv) resize();
}

const keys = new Set();
const GAME_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'Space'];
window.addEventListener('pointerdown', () => { if (started || ((S.C5 || bootMenu) && audio && audio.state === 'suspended')) initAudio(); }); /* v125: anche tornando dal calcio a 5 al menu' */ /* v122: calcio a 5 entrato senza tocco: l'audio parte al primo tocco */
window.addEventListener('keydown', e => {
  if (started && (!audio || audio.state === 'suspended')) initAudio();
  if (noteOpen) return; // v42: si sta scrivendo una nota
  if (GAME_KEYS.includes(e.code) || e.key === 'Control' || e.key === 'Alt' || e.code === 'Enter') e.preventDefault();
  if (menuName) {
    // nei menu: frecce, Invio e tasto di tiro (Ctrl o Alt secondo la piattaforma; nella scelta piattaforma entrambi)
    if (e.repeat && !e.code.startsWith('Arrow')) return;
    if (e.metaKey || e.key === 'Meta' || e.key === 'OS' || (e.shiftKey && e.key !== 'Shift' && !e.code.startsWith('Arrow'))) return;
    const isFire = (e.key === 'Control' && (menuName === 'platform' || settings.platform !== 'mac')) ||
                   (e.key === 'Alt' && (menuName === 'platform' || settings.platform !== 'win'));
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', NumpadEnter: 'ok', Escape: 'back', Backspace: 'back', KeyQ: 'back' }; // v103: Backspace e Q come secondo tasto per tornare indietro
    if (menuName === 'replay' && e.code === 'KeyR') { replay.slow = !replay.slow; renderReplayBar(); return; }
    if (menuName === 'replay' && e.code === 'Space') { $('rpsave').click(); return; }
    if (menuName === 'stats' && e.code === 'KeyS') { menuAction('back'); return; }
    if (menuName === 'stats' && e.code === 'KeyH' && statsReturn === 'final') { $('sthl').click(); return; }
    if ((e.code === 'KeyQ' || e.code === 'Backspace') && e.target && e.target.tagName === 'INPUT' && e.target.type === 'text') return;
    if ((e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter' || isFire) && menuName === 'lineup' && !e.repeat) { /* v109: anche il tasto di tiro (Ctrl o Alt) tenuto premuto segna il giocatore */ const f = document.querySelector('#lineup .lrow.focus'); holdOk = f ? { i: +f.dataset.i, t0: performance.now() / 1000 } : null; }
    if (e.repeat && menuName === 'lineup') return;
    if (map[e.code]) menuAction(map[e.code]);
    else if (isFire) menuAction('ok');
    else if (e.code === 'KeyP' && menuName === 'pause') menuAction('back');
    return;
  }
  keys.add(e.code);
  if (e.key === 'Control') keys.add('Ctrl');
  if (e.key === 'Alt') keys.add('Alt');
  // scorciatoie del gioco ignorate se premute con Win o Shift (es. Win+Shift+S per lo screenshot di Windows);
  // Ctrl e Alt no: sono il tasto di tiro
  if (e.metaKey || e.shiftKey || e.key === 'Meta' || e.key === 'OS') return;
  if (e.code === 'KeyP' || e.code === 'Escape') openPause();
  if (!started) return;
  if (e.code === 'KeyN' && !e.repeat && LAB) { e.preventDefault(); openNote(); return; }
  if (e.code === 'KeyB' && !e.repeat) { openBench(); return; }
  if (e.code === 'KeyM' && !e.repeat) { settings.audioOn = settings.audioOn === false; saveSettings(); audioApply(); if (musWant) menuMusic(true); message(settings.audioOn ? 'AUDIO ACCESO' : 'AUDIO SPENTO', 1); return; }
  if (e.code === 'KeyR' && !e.repeat) startReplay(lastClip(), 'manual');
  if (e.code === 'KeyC' && !e.repeat) cycleCamera(); // v51: cambio inquadratura
  if (e.code === 'Space' && !e.repeat && fastCan()) { fastToggle(); return; } // v166: carriera da portiere
  if (e.code === 'Space' && !e.repeat) { if (saveHighlight(lastClip())) message('AZIONE SALVATA NEGLI HIGHLIGHTS', 1.4); }
  if (e.code === 'KeyS' && !e.repeat) { if (ballOutOfPlay()) openStats(false); else message('STATISTICHE: A PALLA FERMA (O DAL MENÙ PAUSA)', 1.4); }
});
window.addEventListener('keyup', e => {
  if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter' || e.key === 'Control' || e.key === 'Alt') holdOk = null; // v105 (v109: anche Ctrl e Alt)
  keys.delete(e.code);
  if (e.key === 'Control') keys.delete('Ctrl');
  if (e.key === 'Alt') { keys.delete('Alt'); e.preventDefault(); }
});
window.addEventListener('blur', () => keys.clear());

const touch = { dx: 0, dz: 0, fire: false };
setupTouch();

function setupTouch() {
  const base = document.getElementById('stick'), knob = document.getElementById('knob');
  const btn = document.getElementById('firebtn');
  let sid = null, cx = 0, cy = 0;
  base.addEventListener('touchstart', e => {
    const t = e.changedTouches[0]; sid = t.identifier;
    const r = base.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    moveStick(t); e.preventDefault();
  }, { passive: false });
  window.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) if (t.identifier === sid) { moveStick(t); e.preventDefault(); }
  }, { passive: false });
  const end = e => { for (const t of e.changedTouches) if (t.identifier === sid) { sid = null; touch.dx = touch.dz = 0; knob.style.transform = ''; } };
  window.addEventListener('touchend', end); window.addEventListener('touchcancel', end);
  function moveStick(t) {
    let dx = t.clientX - cx, dy = t.clientY - cy; const l = Math.hypot(dx, dy), max = 45 * (touchK || 1); // v165: corsa in proporzione alla grandezza
    if (l > max) { dx = dx / l * max; dy = dy / l * max; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    if (l < 14) { touch.dx = touch.dz = 0; return; }
    const q = S.quantize8(dx, dy); touch.dx = q.x; touch.dz = q.z;
  }
  let chargeT = null;
  btn.addEventListener('touchstart', e => {
    touch.fire = true; btn.classList.add('on'); e.preventDefault();
    clearTimeout(chargeT); chargeT = setTimeout(() => btn.classList.add('charge'), (settings.tapTouch || 0.25) * 1000); // da qui in poi e' tiro
  }, { passive: false });
  const up = e => { touch.fire = false; clearTimeout(chargeT); btn.classList.remove('on', 'charge'); e.preventDefault(); };
  btn.addEventListener('touchend', up, { passive: false }); btn.addEventListener('touchcancel', up, { passive: false });
}

// ---------- v166: vibrazione (telefono e tablet): ogni cosa ha la sua ----------
const BUZZ = { post: 70, bar: [40, 45, 70], slide: 22, injury: [220, 90, 320], tackled: 45 };
function buzz(p) { if (settings.vibra === false || settings.platform !== 'touch' || !navigator.vibrate) return; try { navigator.vibrate(p); } catch (e) {} }
function buzzFor(e) {
  if (e.type === 'post' || e.type === 'bar' || e.type === 'injury') buzz(BUZZ[e.type]);
  else if (e.type === 'slide') { if (game.players[game.controlled] && game.players[game.controlled].state === 'slide') buzz(BUZZ.slide); }
}
// ---------- v166: carriera da portiere: tempo veloce finche' la palla e' lontana ----------
let fastOn = false, fastK = 1;
const fastCan = () => !!(game && game.solo && started && !replay && !intro && game.players[game.solo.id] && game.players[game.solo.id].role === 'GK' && !game.players[game.solo.id].off);
function fastWant() { // veloce solo con la palla lontana dalla tua porta e che non ci sta arrivando
  if (!fastOn || !fastCan() || menuName) return 1; const g = game, k = g.players[g.solo.id], a = g.teams[0].attack, d = (g.ball.z + a * S.PITCH.L / 2) * a, vz = g.ball.vz * a;
  if (['goal', 'foul', 'card', 'halftime', 'fulltime', 'kickoff'].includes(g.mode) || g.subSeq || g.stretcher || drone) return 1;
  if (g.mode === 'restart' && g.restart && (g.restart.taker === k.id || g.restart.type === 'penalty')) return 1;
  if ((g.gkHold && g.gkHold.id === k.id) || (k.z + a * S.PITCH.L / 2) * a > 22) return 1; // palla in mano tua, o sei uscito dall'area
  return d + Math.min(0, vz) * 1.3 > 48 ? 3 : 1;
}
function fastToggle() { if (!fastCan()) return; fastOn = !fastOn; message(fastOn ? 'TEMPO VELOCE: RALLENTA DA SOLO QUANDO LA PALLA SI AVVICINA' : 'TEMPO NORMALE', 1.6); }
{ const b = document.getElementById('fastbtn'); b.addEventListener('touchstart', e => { e.preventDefault(); fastToggle(); }, { passive: false }); b.addEventListener('click', fastToggle); }
function fastTick(dt) { const c = fastCan() && !menuName, w = fastWant(); fastK = w < fastK ? w : fastK + (w - fastK) * Math.min(1, dt * 6); const b = document.getElementById('fastbtn'); b.style.display = c ? 'flex' : 'none'; b.classList.toggle('on', fastOn); b.classList.toggle('run', fastK > 1.5); }
let padFastPrev = false;
let padPausePrev = false;
let padSeen = false;
// v61: due colpetti rapidi a destra o a sinistra a palla ferma aprono la panchina, come in SWOS
let rawSX = 0, tapPrev = 0, taps = [];
let bxTaps = [], btPrevY = 0, btPrevF = false;
function benchTouchNav() { // v113: col telefono nella panchina comandano joystick (su/giu' = freccia, tre colpetti di lato = esci) e tasto TIRO (= conferma)
  const on = menuName === 'bench' && bn.stage === 'pick' && document.body.classList.contains('touch');
  const sy = on && Math.abs(touch.dz) > 0.5 && Math.abs(touch.dz) >= Math.abs(touch.dx) ? Math.sign(touch.dz) : 0, f = on && touch.fire;
  if (on && sy && sy !== btPrevY) menuAction(sy < 0 ? 'up' : 'down');
  if (on && f && !btPrevF) menuAction('ok');
  btPrevY = sy; btPrevF = f;
}
function benchExitTap(now) { // v112: tre colpetti veloci a destra o a sinistra chiudono la panchina (come in SWOS)
  if (menuName !== 'bench' || bn.stage !== 'pick') { bxTaps = []; return; }
  if (bxTaps.length && now - bxTaps[bxTaps.length - 1] < 70) return; bxTaps = bxTaps.filter(t => now - t < 650); bxTaps.push(now);
  if (bxTaps.length >= 3) { bxTaps = []; $('bnclose').click(); } }
function benchTaps() {
  const sx = rawSX, edge = sx && sx !== tapPrev; tapPrev = sx;
  if (edge && menuName === 'bench') benchExitTap(performance.now());
  if (!game || !started || replay || menuName) { taps = []; return; }
  const ok = ['restart', 'goal', 'foul', 'card'].includes(game.mode) && !(game.restart && game.restart.type === 'penalty');
  if (!ok) { taps = []; return; }
  const now = performance.now();
  if (!edge) return;
  const r = game.restart, tk = r && r.taker >= 0 ? game.players[r.taker] : null;
  taps = taps.filter(q => now - q.t < 420 && q.sx === sx);
  taps.push({ t: now, sx, aim: r ? { fx: r.fx, fz: r.fz, pfx: tk && tk.fx, pfz: tk && tk.fz } : null });
  if (taps.length >= 2) {
    const a = taps[0].aim; taps = [];
    if (a && r) { r.fx = a.fx; r.fz = a.fz; if (tk && a.pfx != null) { tk.fx = a.pfx; tk.fz = a.pfz; } } // la mira del calcio resta quella di prima
    openBench();
  }
}
function readInput() {
  let dx = 0, dz = 0, fire = false;
  // v103: gamepad scelto ma non collegato: si gioca con la tastiera (o il touch); appena si preme un tasto del gamepad si passa a lui
  { const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    if (inputMode() !== 'gamepad' && settings.platform !== 'touch' && pads.some(gp => gp.buttons.some(x => x && x.pressed))) { settings.inputBy[settings.platform] = 'gamepad'; saveSettings(); message('GAMEPAD', 1.2); }
    const pa = inputMode() === 'gamepad' && !pads.length;
    if (pa !== padAuto) { padAuto = pa; if (settings.platform === 'touch') { document.body.classList.toggle('touch', inputMode() === 'touch' || padAuto); try { resize(); } catch (e) {} } } }
  const mode = padAuto ? (settings.platform === 'touch' ? 'touch' : 'keyboard') : inputMode();
  if (mode === 'keyboard') {
    if (keys.has('ArrowLeft')) dx -= 1;
    if (keys.has('ArrowRight')) dx += 1;
    if (keys.has('ArrowUp')) dz -= 1;
    if (keys.has('ArrowDown')) dz += 1;
    // tasto unico secondo la piattaforma (lo Spazio resta libero per funzioni future)
    if (settings.platform === 'win' && (keys.has('Ctrl') || keys.has('ControlLeft') || keys.has('ControlRight'))) fire = true;
    if (settings.platform === 'mac' && (keys.has('Alt') || keys.has('AltLeft') || keys.has('AltRight'))) fire = true;
  }
  if (mode === 'gamepad') {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let any = false;
    for (const gp of pads) {
      if (!gp) continue;
      any = true;
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      if (Math.hypot(ax, ay) > 0.4) { dx += ax; dz += ay; }
      const b = i => gp.buttons[i] && gp.buttons[i].pressed;
      if (b(14)) dx -= 1; if (b(15)) dx += 1; if (b(12)) dz -= 1; if (b(13)) dz += 1;
      if (b(0) || b(1) || b(2) || b(3)) fire = true;
      { const fz = b(5); if (fz && !padFastPrev && !menuName) fastToggle(); padFastPrev = fz; } // v166: dorsale destro = tempo veloce (portiere)
      const pz = b(9);
      if (pz && !padPausePrev && !menuName) openPause();
      padPausePrev = pz;
    }
    padSeen = any;
  }
  if (mode === 'touch') { dx += touch.dx; dz += touch.dz; if (touch.fire) fire = true; }
  document.body.classList.toggle('nopad', mode === 'gamepad' && !padSeen);
  rawSX = Math.abs(dx) > 0.5 ? Math.sign(dx) : 0; // v61: leva destra/sinistra sullo schermo (per i colpetti che aprono la panchina)
  // v51: con la telecamera TV la leva segue lo schermo: destra = verso destra sullo schermo, su = verso la tribuna di fronte
  const penLock = !!(game && game.mode === 'play' && game.kick && game.kick.penalty && penBasis && game.players.some(p => p.role === 'GK' && (p.state === 'dive' || p.state === 'run'))); /* v124: rigore: fino a fine tuffo la leva segue la vista da dietro */
  if (((camBehind() || behindPlay()) && tvc.bp && tvc.lk) || penLock) { // v56: vista da dietro: su = dove guarda la telecamera (verso la porta), destra = destra dello schermo
    let fx, fz; if ((camBehind() || behindPlay()) && tvc.bp && tvc.lk) { fx = tvc.lk.x - tvc.bp.x; fz = tvc.lk.z - tvc.bp.z; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l; if (game && ((game.mode === 'restart' && game.restart && game.restart.type === 'penalty') || (game.kick && game.kick.penalty))) penBasis = { fx, fz }; } else { fx = penBasis.fx; fz = penBasis.fz; }
    const sx = dx, sz = dz; dx = -fz * sx + fx * (-sz); dz = fx * sx + fz * (-sz);
  }
  else if (tvMode()) { const sx = dx, sz = dz; dx = sz; dz = -sx; }
  const q = S.quantize8(dx, dz);
  return { dx: q.x, dz: q.z, fire };
}

// ---------- interfaccia ----------
const $ = id => document.getElementById(id);
let started = false;

function bindSlider(id, key, fmt, apply) {
  const el = $(id), out = $(id + 'v');
  el.value = settings[key]; out.textContent = fmt(settings[key]);
  el.addEventListener('input', () => {
    settings[key] = parseFloat(el.value); out.textContent = fmt(settings[key]); saveSettings();
    if (apply && game) apply(settings[key]);
  });
}
bindSlider('s_sfx', 'sfxVol', v => Math.round(v * 100) + '%', () => audioApply());
bindSlider('s_crowd', 'crowdVol', v => Math.round(v * 100) + '%', () => audioApply());
settings.gameSpeed = 1.0; // v90: tolta la regolazione della velocita' del gioco
// v91: le regolazioni restano quelle trovate finora: non si vedono piu' nel menu', le cambio io su richiesta
bindSlider('s_pspeed', 'playerSpeed', v => v.toFixed(1) + ' m/s', v => game.cfg.playerSpeed = v);
bindSlider('s_curve', 'curve', v => v.toFixed(0), v => game.cfg.curve = v);
bindSlider('s_zoom', 'zoom', v => v.toFixed(2) + '×');
bindSlider('s_vscale', 'vScale', v => v.toFixed(2) + '×', v => game.cfg.vScale = v);
// cursore Durata colpetto: regola quello del comando in uso (touch oppure tastiera/joystick)
{
  const el = $('s_tap'), lab = $('s_tapv');
  const show = () => { el.value = settings[tapKey()]; lab.textContent = Math.round(settings[tapKey()] * 1000) + ' ms'; $('s_taplab').textContent = tapKey() === 'tapTouch' ? 'Durata colpetto (dito)' : 'Durata colpetto'; };
  el.addEventListener('input', () => { settings[tapKey()] = +el.value; saveSettings(); applyTap(); show(); });
  window.__showTap = show; show();
}
bindSlider('s_bspeed', 'ballSpeed', v => v.toFixed(2) + '×', v => game.cfg.ballSpeed = v);
bindSlider('s_ctl', 'ballControl', v => v.toFixed(2) + '×', v => game.cfg.ballControl = v);
bindSlider('s_pscale', 'playerScale', v => v.toFixed(2) + '×', () => applyPlayerScale());
bindSlider('s_half', 'halfSeconds', v => Math.round(v / 60 * 10) / 10 + ' min', v => game.cfg.halfSeconds = v);

let msgT = 0;
function message(text, secs = 2, card) {
  $('msg').textContent = text;
  if (card) { // v51: cartellino disegnato accanto alla scritta
    const mk = col => { const c = document.createElement('span'); c.className = 'mcard'; c.style.background = col; return c; };
    if (card === 'yr') $('msg').prepend(mk('#ffe000'), mk('#e01010')); else $('msg').prepend(mk(card === 'yellow' ? '#ffe000' : '#e01010'));
  }
  $('msg').classList.add('show'); msgT = secs; placeMessage();
}
// v36: la scritta non copre l'azione: va nella meta' dello schermo opposta all'arbitro (se c'e'), a chi e' a terra o al pallone
let msgLow = false;
function placeMessage() {
  if (!game) return;
  const g = game, r = g.ref;
  let fx = g.ball.x, fz = g.ball.z;
  if (r) { fx = r.x; fz = r.z; }
  else { const hurt = g.players.find(p => p.hurt > 0 && p.state === 'down'); if (hurt) { fx = hurt.x; fz = hurt.z; } }
  v3.set(fx, 1, fz).project(camera);
  const y = (1 - v3.y) / 2; // 0 = in alto, 1 = in basso
  // v45: i messaggi (ammonizioni, espulsioni, infortuni...) stanno in alto al centro, allineati con le icone
  $('msg').style.top = '30px';
}

// ---------- menu navigabili ----------
// frecce su/giu' = voce, sinistra/destra = cambia valore, Invio o tasto di tiro = conferma, Esc = indietro;
// gamepad: croce o levetta + tasto A (conferma) / B (indietro); telefono: si tocca la voce
let menuName = 'platform';        // menu aperto; null durante la partita
let optionsReturn = 'menu';
const focusIdx = {};
const OVERLAYS = ['hllib', 'platform', 'menu', 'options', 'pause', 'stats', 'pagelle', 'soorder', 'htsubs', 'train', 'career', 'car', 'lghist', 'tacedit', 'oppview', 'controls', 'replay', 'replayask', 'quitask', 'bye', 'bench', 'pitchsel', 'teamsel', 'cupview', 'lineup', 'leagueview', 'compopts', 'present'];
const INPUT_LABEL = { win: ['Tastiera', 'frecce + Ctrl'], mac: ['Tastiera', 'frecce + Alt / Option'], touch: ['Touch', 'joystick a schermo'] };

function navItems() {
  if (!menuName) return [];
  return [...document.querySelectorAll('#' + menuName + ' .nav')].filter(el => !el.classList.contains('off') && !el.closest('.hidden') && !el.closest('.under') && el.getClientRects().length > 0); // v67: mai il fuoco su un pulsante nascosto
}
// v30: opzioni divise in sottomenu
let optSub = null;
function openOptSub(name) {
  optSub = name;
  $('optlist').classList.toggle('hidden', !!name);
  document.querySelectorAll('#options .sub').forEach(d => d.classList.toggle('hidden', d.dataset.sub !== name));
  // v33: nei sottomenu si torna indietro con la freccia accanto al titolo (in alto), il pulsante in fondo sparisce
  $('optback').classList.toggle('hidden', !name);
  $('optfoot').classList.toggle('hidden', !!name);
  const lab = name && document.querySelector(`.optsub[data-open="${name}"]`);
  $('opttitle').innerHTML = lab ? `OPZIONI <small>› ${lab.firstChild.textContent.trim()}</small>` : 'OPZIONI';
  focusIdx.options = name ? 1 : 0; renderFocus();
}
document.querySelectorAll('.optsub').forEach(b => b.addEventListener('click', () => openOptSub(b.dataset.open)));
let ptrNavT = -9999, ptrNavM = null; // v127
function renderFocus() {
  if (document.activeElement && document.activeElement !== document.body && !noteOpen) document.activeElement.blur(); // v51: niente doppio movimento delle frecce sui cursori
  document.querySelectorAll('.nav.focus').forEach(el => el.classList.remove('focus'));
  const items = navItems(); if (!items.length) return;
  const i = Math.min(focusIdx[menuName] || 0, items.length - 1); focusIdx[menuName] = i;
  items[i].classList.add('focus');
  if (!(ptrNavM === menuName && performance.now() - ptrNavT < 400)) items[i].scrollIntoView({ block: 'nearest' });
}
// v99: ambiente dei menu separato dalla partita (sfondo proprio) e musica solo li'
const MENU_ENV = ['quitask', 'hllib', 'platform', 'menu', 'train', 'career', 'car', 'teamsel', 'lineup', 'leagueview', 'lghist', 'tacedit', 'oppview', 'controls', 'cupview', 'compopts', 'pitchsel', 'present'];
const matchLive = () => !!(started && game && game.mode !== 'fulltime');
const mkMus = f => { try { const a = new Audio((window.SPOS_AUDIO_BASE || '') + 'sfx/' + f); a.loop = true; a.preload = 'auto'; return a; } catch (e) { return null; } };
const menuMus0 = mkMus('menu.mp3'); // musica dei menu' principali
const gameMus = (() => { let ogg = false; try { ogg = !!new Audio().canPlayType('audio/ogg; codecs="vorbis"'); } catch (e) {} return mkMus(ogg ? 'jazz_hole_loop.ogg' : 'jazz_hole_loop.mp3'); })(); // v115: menu' durante la partita (pausa, intervalli, fine, rigori)
let idle = false, bye = false; // v128: gioco nascosto (altra scheda o app) / uscito
let menuMus = menuMus0, musWant = false, musFade = null;
function menuMusic(on, trk) {
  if (on && trk && trk !== menuMus) { clearInterval(musFade); musFade = null; if (menuMus && !menuMus.paused) menuMus.pause(); menuMus = trk; } // v115: cambio di brano
  musWant = on; if (!menuMus) return;
  if (idle) { clearInterval(musFade); musFade = null; menuMus.pause(); return; } // v128: in secondo piano niente musica, riparte al ritorno
  clearInterval(musFade); musFade = null;
  const target = settings.audioOn === false ? 0 : 0.32 * (settings.sfxVol ?? 0.8) / 0.8;
  if (on) { if (menuMus.paused) { menuMus.volume = 0; menuMus.play().catch(() => {}); } musFade = setInterval(() => { menuMus.volume = Math.min(target, menuMus.volume + 0.03); if (menuMus.volume >= target) { clearInterval(musFade); musFade = null; } }, 60); }
  else if (!menuMus.paused) musFade = setInterval(() => { menuMus.volume = Math.max(0, menuMus.volume - 0.03); if (menuMus.volume <= 0) { menuMus.pause(); clearInterval(musFade); musFade = null; } }, 60);
}
// v128: se si cambia app o scheda, o si chiude: musica e suoni fermi e partita in pausa; al ritorno la musica riprende
function goIdle(on) {
  if (on) { idle = true; if (started && !menuName && !intro && !replay && !noteOpen && game && game.mode !== 'fulltime') openPause(); clearInterval(musFade); musFade = null; for (const m of [menuMus0, gameMus]) if (m) m.pause(); A.audioSleep(true); keys.clear(); }
  else if (idle && !bye) { idle = false; A.audioSleep(false); if (musWant) menuMusic(true); }
}
document.addEventListener('visibilitychange', () => goIdle(document.hidden));
window.addEventListener('pagehide', () => goIdle(true)); window.addEventListener('pageshow', () => { if (!document.hidden) goIdle(false); });
// il browser fa partire l'audio solo dopo un tocco o un tasto
['keydown', 'pointerdown', 'touchstart'].forEach(ev => window.addEventListener(ev, () => { if (musWant && menuMus && menuMus.paused) menuMusic(true); }, { passive: true }));
let pauseUnder = false; var c5Played = false; var bootMenu = (() => { try { return !S.C5 && !!sessionStorage.getItem('spos_tomenu'); } catch (e) { return false; } })(); /* v125 */ // v118: si torna al campo normale solo dopo aver giocato la partita di calcio a 5 // v116: opzioni e statistiche aperte dalla pausa: la pausa resta sotto, scura, con gli highlights che continuano
function showMenu(name) {
  const prevMenu = menuName;
  { const sub = ['options', 'stats', 'pagelle', 'htsubs'].includes(name); pauseUnder = !!(started && game && sub && (prevMenu === 'pause' || (pauseUnder && ['options', 'stats', 'pagelle', 'htsubs'].includes(prevMenu))));
    $('pause').classList.toggle('under', pauseUnder); document.body.classList.toggle('underpause', pauseUnder); }
  document.body.classList.toggle('menu-pitchsel', name === 'pitchsel'); document.body.classList.toggle('menu-leagueview', name === 'leagueview');
  if (name === 'menu' && game && game.train) { game.train = null; started = false; } // v117: uscendo dall'allenamento
  if (name === 'menu') K.leave(); // v134: fuori dalla carriera tornano le rose originali
  if (name === 'menu' && trSave) { trSave = null; trFrom = null; } // v125
  if (name === 'menu' && typeof carEnd === 'function' && (carSel || carCam || settings.camera === 'behind2')) carEnd(); // v131
  if (name === 'menu' && S.C5 && c5Played) { try { sessionStorage.removeItem('spos_c5'); sessionStorage.setItem('spos_tomenu', '1'); } catch (e) {} location.reload(); return; } // v118: con il link ?c5=1 si resta nel calcio a 5 (prima ricaricava all'infinito) // v117: finito il calcio a 5 si torna al campo normale
  if (name !== 'bench') document.body.classList.remove('benchmini', 'benchpick'); // v111
  for (const o of OVERLAYS) $(o).classList.toggle('show', o === name);
  menuName = name;
  const env = !!name && (MENU_ENV.includes(name) || (name === 'options' && !matchLive()));
  document.body.classList.toggle('menuenv', env);
  try { const md = !env ? '' : ['car', 'career'].includes(name) || (name === 'lineup' && LU && LU.car) ? 'career' : ['leagueview', 'lghist'].includes(name) || (name === 'lineup' && LU && LU.league) || (name === 'teamsel' && tsMode === 'league') ? 'league'
      : name === 'compopts' && compBack === 'car' ? 'career' : ['cupview', 'compopts'].includes(name) || (name === 'lineup' && LU && !LU.league && !LU.friendly && !LU.train) || (name === 'teamsel' && tsMode === 'cup') ? 'cup'
      : name === 'train' || (LU && LU.train && ['lineup', 'pitchsel'].includes(name)) ? 'train'
      : ['pitchsel', 'lineup'].includes(name) || (name === 'teamsel' && tsMode === 'friendly') ? 'friendly' : ''; // v117: sfondo secondo la modalita'
    for (const k of ['league', 'cup', 'friendly', 'train', 'career']) document.body.classList.toggle('bg-' + k, md === k);
    if (env && !['present', 'quitask'].includes(name)) { const th = name === 'compopts' ? (compBack === 'leagueview' ? 'league' : compBack === 'car' ? 'career' : 'cup') : md; for (const k of ['league', 'cup', 'career']) document.body.classList.toggle('th-' + k, th === k); } // v152: il colore della modalita' resta anche in pausa e a fine partita
    const mbl = document.querySelector('#menubg .mbl'); if (mbl) mbl.textContent = { career: 'CARRIERA', league: 'CAMPIONATO', cup: 'COPPA', friendly: 'AMICHEVOLE', train: 'ALLENAMENTO' }[md] || 'SUPER PEPPE'; } catch (e) {}
  const mus = env || (!!name && started && !!game && (name === 'pause' || name === 'stats' || name === 'pagelle' || name === 'soorder' || name === 'htsubs' || ((name === 'bench' || name === 'options') && (prevMenu === 'pause' || prevMenu === 'stats')))); // v109: musica anche in pausa, all'intervallo e a fine partita
  const trk = mus ? (env ? menuMus0 : gameMus) : null;
  if ((mus !== musWant || (trk && trk !== menuMus)) && !(name === 'present' && !musWant)) menuMusic(mus, trk);
  if (name === 'platform') renderPlatform();
  if (name === 'menu') renderMenu();
  if (name === 'options') { renderOptions(); if (typeof openOptSub === 'function') { optSub = null; $('optlist').classList.remove('hidden'); document.querySelectorAll('#options .sub').forEach(d => d.classList.add('hidden')); $('optclose').textContent = 'Chiudi'; $('optback').classList.add('hidden'); $('optfoot').classList.remove('hidden'); $('opttitle').textContent = 'OPZIONI'; } }
  renderFocus();
}
function renderPlatform() {
  document.querySelectorAll('[data-pf]').forEach(b => b.classList.toggle('sel', b.dataset.pf === settings.platform));
}
function renderMenu() {
  const lab = INPUT_LABEL[settings.platform], mode = inputMode();
  $('menuinfo').textContent = `${PLATFORMS[settings.platform].name} · ${mode === 'gamepad' ? 'Gamepad' : lab[0] + ' (' + lab[1] + ')'}`;
  $('menukey').textContent = settings.platform === 'touch' && mode === 'touch' ? 'Tocca GIOCA per iniziare'
    : `Frecce per scegliere · ${mode === 'gamepad' ? 'tasto A' : 'Invio o ' + PLATFORMS[settings.platform].fire} per confermare`;
}
function renderInputRow() {
  const own = settings.platform === 'touch' ? 'touch' : 'keyboard', lab = INPUT_LABEL[settings.platform], mode = inputMode();
  $('intitle').textContent = `Con cosa giochi su ${PLATFORMS[settings.platform].name}`;
  document.querySelectorAll('[data-in]').forEach(b => {
    b.classList.toggle('sel', (b.dataset.in === 'own' ? own : 'gamepad') === mode);
    if (b.dataset.in === 'own') b.innerHTML = `${lab[0]}<small>${lab[1]}</small>`;
  });
}
document.querySelectorAll('[data-in]').forEach(b => b.addEventListener('click', () => {
  settings.inputBy[settings.platform] = b.dataset.in === 'own' ? (settings.platform === 'touch' ? 'touch' : 'keyboard') : 'gamepad'; applyTap(); if (window.__showTap) window.__showTap();
  saveSettings(); applyPlatform(); renderOptions();
}));

// piattaforma: si sceglie solo qui, all'avvio
document.querySelectorAll('[data-pf]').forEach(b => b.addEventListener('click', () => {
  settings.platform = b.dataset.pf; applyPlatform(); renderPlatform(); applyTap(); if (window.__showTap) window.__showTap();
  focusIdx.platform = 0; renderFocus();
}));
$('infobtn').addEventListener('click', e => { e.stopPropagation(); $('info').classList.toggle('show'); });
$('pfgo').addEventListener('click', () => { saveSettings(); initAudio();
  if (S.C5) { let P = null; try { P = JSON.parse(sessionStorage.getItem('spos_c5') || 'null'); } catch (e) {} // v117: calcio a 5: si va diretti alla formazione
    if (P && teamByKey(P.me) && teamByKey(P.opp)) { const T = teamByKey(P.me); match = { t0: P.me, t1: P.opp, cup: false }; cup = null; MO = null; settings.pitch = 'CALCETTO';
      LU = { friendly: true, c5: true, me: P.me, opp: P.opp, squad: T.players.map(p => ({ ...p, sk: { ...p.sk } })), tactic: T.tactic, inj: {} }; openLineup(); return; } }
  if (!settings.ctlOK) { openControls('menu'); return; } // v167: la prima volta si sceglie con cosa giocare
  showMenu('menu'); });
// v167: scelta dei comandi con i disegni: compare la prima volta e si riapre da Opzioni > Comandi
let ctlBack = 'menu';
function openControls(back) { ctlBack = back; const cur = inputMode();
  $('ctlrow').innerHTML = ctlChoices(settings.platform).map(([k, t, art, L]) => `<button class="nav ctlc${k === cur ? ' sel' : ''}" data-c="${k}">${art}<b>${t}</b>${L.map(x => `<span>${x}</span>`).join('')}</button>`).join('');
  $('ctlrow').querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => { settings.inputBy[settings.platform] = b.dataset.c; applyTap(); if (window.__showTap) window.__showTap(); applyPlatform(); renderOptions(); ctlDone(); }));
  showMenu('controls'); focusIdx.controls = cur === 'gamepad' ? 1 : 0; renderFocus(); }
function ctlDone() { settings.ctlOK = true; saveSettings(); initAudio(); if (ctlBack === 'options') { showMenu('options'); openOptSub('comandi'); } else showMenu('menu'); }
$('ctlshow').addEventListener('click', () => openControls('options'));

// menu principale
// v56: prima della partita si sceglie il campo
const PITCH_COL = { LAVA: '#c2410c', SPAZIO: '#2a1a5e', GHIACCIATO: '#9cc4d8', FANGOSO: '#6b5a33', BAGNATO: '#3f7a52', MORBIDO: '#6fa055', NORMALE: '#4f9636', SECCO: '#9a9a45', DURO: '#8a8a3a', CASUALE: '#444' };
let pitchThen = null, pitchCup = false;
// v103: Vulcano e Spazio si vedono solo con la spunta "Campi speciali" (spenta di serie, ricordata); mai in campionato e coppa
function applySpecial() {
  const on = !pitchCup && !!settings.specialPitch;
  const UK = { LAVA: 'lava', SPAZIO: 'space', HAPPY: 'happy', CALCETTO: 'c5' }; // v117: i campi speciali si sbloccano con le sfide dell'allenamento (nel LAB tutti aperti)
  document.querySelectorAll('#pitchsel button.special').forEach(b => { const ok = unlocked(UK[b.dataset.val]); b.style.display = on ? '' : 'none'; b.classList.toggle('locked', !ok); if (!b.dataset.lbl) b.dataset.lbl = b.textContent; b.textContent = b.dataset.lbl + (ok ? '' : ' 🔒'); });
  $('specrow').style.display = pitchCup ? 'none' : ''; $('specbtn').textContent = (settings.specialPitch ? '☑' : '☐') + ' Campi speciali';
  if (UK[settings.pitch] && (!on || !unlocked(UK[settings.pitch]))) settings.pitch = 'NORMALE';
}
document.querySelectorAll('#pitchsel button.special').forEach(b => b.addEventListener('click', e => { if (b.classList.contains('locked')) { e.stopImmediatePropagation(); message('SI SBLOCCA CON LE SFIDE DELL\'ALLENAMENTO', 2); } }, true));
$('specbtn').addEventListener('click', () => { settings.specialPitch = !settings.specialPitch; applySpecial(); saveSettings(); renderOptions(); });
// v115: prima della partita: elenco compatto (voce: scelta attuale ›); ogni voce apre il suo sottomenu' con le scelte
let psOpenK = null, psLast = null;
function renderPsList() {
  const box = $('pslist'); box.innerHTML = '';
  for (const row of document.querySelectorAll('#pitchsel .optrow.choice.psub')) {
    const k = row.dataset.ps; if (k === 'extraMode' && pitchCup) continue;
    const sel = row.querySelector('button.sel'), b = document.createElement('button'); b.className = 'nav'; b.dataset.psk = k;
    b.innerHTML = `<span>${row.querySelector('.t').textContent.replace(/ \(se finisce pari\)/, '')}</span><span class="v">${sel ? sel.textContent : ''}</span>`;
    b.addEventListener('click', () => psOpen(k)); box.appendChild(b);
  }
}
function psOpen(k) { // v116: il sottomenu' si apre sopra l'elenco, che resta dietro scuro
  psOpenK = psLast = k; $('pslist').classList.add('under'); $('psmain').classList.add('under'); $('psbox').classList.add('on'); $('pssubb').classList.remove('hidden');
  document.querySelectorAll('#pitchsel .psub').forEach(el => el.classList.toggle('hidden', el.dataset.ps !== k));
  renderOptions(); focusIdx.pitchsel = 0; renderFocus();
}
function psClose() {
  psOpenK = null; document.querySelectorAll('#pitchsel .psub').forEach(el => el.classList.add('hidden'));
  $('pslist').classList.remove('under'); $('psmain').classList.remove('under'); $('psbox').classList.remove('on'); $('pssubb').classList.add('hidden');
  renderPsList(); renderOptions(); const it = navItems(), b = psLast && document.querySelector(`#pslist [data-psk="${psLast}"]`);
  focusIdx.pitchsel = Math.max(0, b ? it.indexOf(b) : it.indexOf($('pitchgo'))); renderFocus();
}
{ const box = document.createElement('div'); box.id = 'psbox'; const pn = $('pitchsel').querySelector('.panel'); // v116: riquadro sopra l'elenco con le scelte della voce
  for (const el of [...pn.querySelectorAll('.psub'), $('pssubb')]) box.appendChild(el); pn.appendChild(box); }
$('psback').addEventListener('click', () => psClose());
document.querySelectorAll('#pitchsel .psub [data-opt]').forEach(b => b.addEventListener('click', e => { if (e.detail > 0) setTimeout(psClose, 120); })); // col dito/mouse la scelta chiude il sottomenu'; con frecce si scorre e si conferma
function openPitchSel(then, cup) { // v62: schermata unica prima della partita: campo, stadio, orario, durata
  pitchThen = then; $('pitchgo').textContent = pitchBackTo === 'teamsel' && !started ? 'AVANTI · FORMAZIONE' : 'GIOCA';
  // v90: Vulcano e Spazio solo nelle amichevoli
  pitchCup = !!cup; applySpecial();
  document.querySelectorAll('#pitchsel [data-opt="pitch"]').forEach(b => b.style.background = PITCH_COL[b.dataset.val]);
  renderOptions(); showMenu('pitchsel'); psLast = null; psClose();
}
$('pitchgo').addEventListener('click', () => { saveSettings();
  if (settings.pitch === 'CALCETTO' && !S.C5 && LU && LU.friendly && !started) { try { sessionStorage.setItem('spos_c5', JSON.stringify({ me: LU.me, opp: LU.opp })); } catch (e) {} location.reload(); return; } /* v117: il calcio a 5 riparte con il campo piccolo */
  if (settings.stadium === 'CASUALE' || (match && match.stad === 'CASUALE')) { rndStad = null; applyStadium(); } const f = pitchThen; pitchThen = null; f && f(); });
var pitchBackTo = null; // v151: var: la legge anche renderOptions all'avvio
$('pitchback').addEventListener('click', () => { const b = pitchBackTo; pitchBackTo = null; if (b === 'teamsel' && !started) openTeamSel('friendly'); else showMenu(started ? 'pause' : 'menu'); });
function freshMatch() { if (M3) M3.leave(); drone = null; spPrevOn = false; autoHL = []; pendHL = []; pauseBg = null; /* v102: una partita nuova non parte con un volo dalla telecamera della partita prima (si vedeva il tunnel da sotto la tribuna) */ newGame(); recBuf = []; highlights = []; pendingGoalReplay = -1; buildPlayers(); updateCamera(0, true); }
// v131 (solo LAB): prova della carriera: amichevole in cui controlli un solo giocatore
let carSel = null, carCam = null; const CAR = { role: 'FW', w: 0.2, who: 'tit', from: 'start' }; let carFrom = 'car';
const CAR_TXT = { GK: 'Portiere: si piazza da solo; con la leva vai dove vuoi, anche fuori dall\'area. Se la lasci dentro l\'area torna in posizione, fuori resta dov\'è. Al tiro la freccia indica il lato: leva da quella parte e fuoco per il tuffo. Attaccante vicino e freccia verde: fuoco per l\'uscita sui piedi. A palla lontana il fuoco richiama dietro i compagni.',
  DF: 'Difensore: con la palla agli avversari il fuoco fa la scivolata solo se ci arrivi; da lontano chiede il pressing a un compagno.', MF: 'Centrocampista: chiama palla col fuoco quando ce l\'ha un compagno; smarcati, o non te la passano.', FW: 'Attaccante: chiama palla col fuoco; sul cross in arrivo il fuoco diventa colpo di testa verso la porta.' };
function renderCareer() { document.querySelectorAll('#career [data-car]').forEach(b => b.classList.toggle('sel', String(CAR[b.dataset.car]) === b.dataset.val)); $('cartxt').textContent = CAR_TXT[CAR.role]; }
document.querySelectorAll('#career [data-car]').forEach(b => b.addEventListener('click', () => { CAR[b.dataset.car] = b.dataset.car === 'w' ? +b.dataset.val : b.dataset.val; renderCareer(); }));
$('carbtn').addEventListener('click', () => { carSel = null; cup = null; carUI.hub(); });
$('carback').addEventListener('click', () => { if (carFrom === 'menu') showMenu('menu'); else carUI.hub(); });
$('trialbtn').addEventListener('click', () => { carSel = null; cup = null; carFrom = 'menu'; renderCareer(); showMenu('career'); focusIdx.career = 0; renderFocus(); }); // v140
$('cargo').addEventListener('click', () => { carSel = { ...CAR }; openTeamSel('friendly'); $('tstitle').textContent = 'CARRIERA (PROVA) · SCEGLI LE SQUADRE'; });
function carApply() { // dopo la creazione della partita: scelgo il titolare del ruolo voluto
  if (!LAB || !carSel || !match || match.cup || (match.league && !match.car) || match.train || S.C5) return;
  if (match.car) return careerSolo();
  const L = game.players.filter(p => p.team === 0 && p.role === carSel.role), want = { DF: 'D', MF: 'M', FW: 'A' }[carSel.role], p = L.find(q => q.pos === want) || L[0]; if (!p) return;
  if (carSel.who === 'kid') { const N = K.newPlayer({ role: p.role, name: p.name }); Object.assign(p.sk, N.sk); p.price = N.price; } // v140: qualita' di un ragazzo di 17 anni appena partito
  S.setSolo(game, p.id, carSel.w); game.cfg.injuries = false; game.cfg.pkGuide = true;
  if (carSel.from === '65') { const [sc, ids] = midScore(teamByKey(match.t0), teamByKey(match.t1)); S.enterAt(game, 65, sc, ids, p.id); }
  carBehind();
  setTimeout(() => { if (game && game.solo) message(carSel && carSel.from === '65' ? `65': TOCCA A TE! ${game.teams[0].name} ${game.score[0]} - ${game.score[1]} ${game.teams[1].name}` : `CONTROLLI SOLO ${p.name.toUpperCase()} (N. ${p.num})`, 4); }, 2700);
}
// v132: con un solo giocatore si parte sempre con la vista da dietro; se in partita ne scegli un'altra viene ricordata per la carriera
// risultato maturato quando si entra al 65', secondo la forza delle squadre
function midScore(T, O) { const x = T.rating ** 2.4, y = O.rating ** 2.4, r = x / (x + y), po = l => { let n = 0, q = Math.exp(-l), s = q; const u = Math.random(); while (u > s && n < 5) { n++; q *= l / n; s += q; } return n; }, sc = [po(0.2 + 1.6 * r), po(0.2 + 1.6 * (1 - r))], ids = [];
  for (const t of [0, 1]) for (let i = 0; i < sc[t]; i++) { const f = game.players.filter(p => p.team === t && p.id !== game.solo.id && (p.role === 'FW' || p.role === 'MF')); ids.push(f[Math.floor(Math.random() * f.length)].id); } return [sc, ids]; }
function carBehind() { if (carCam != null) return; carCam = settings.camera; settings.camBack = carCam; settings.camera = settings.carCam || 'behind'; saveSettings(); resize(); }
function carEnd() { carSel = null; if (carCam == null && settings.camera === 'behind2') { settings.camera = 'behind'; saveSettings(); } if (carCam != null) { if (settings.camera !== 'behind') settings.carCam = settings.camera; else delete settings.carCam; settings.camera = carCam; carCam = null; delete settings.camBack; saveSettings(); resize(); } }
// ---------- v132 (LAB): carriera: schermate in carui.js, motore in career.js ----------
const shirtUrl = {};
const shirtOf = k => shirtUrl[k] || (shirtUrl[k] = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 52; paintShirt(cv.getContext('2d'), kitCols(teamByKey(k).home), 52, 52); return cv.toDataURL(); })());
const carUI = makeCarUI({ $, TEAMS, team: teamByKey, message: (...a) => message(...a), get SK_IT() { return SK_IT; },
  show: keep => { const f = focusIdx.car || 0, y = $('carbody').scrollTop; showMenu('car'); focusIdx.car = keep ? f : 0; renderFocus(); $('carbody').scrollTop = keep ? y : 0; },
  menu: () => { league = null; showMenu('menu'); }, download: (blob, name) => dlBlob(blob, name), train: C => { league = C.L; trLeague = true; trFrom = 'car'; openTrain(); }, play: (C, st) => careerPlay(C, st),
  trial: () => { carFrom = 'car'; renderCareer(); showMenu('career'); focusIdx.career = 0; renderFocus(); },
  focus: el => { const i = navItems().indexOf(el); if (i >= 0) { focusIdx.car = i; renderFocus(); $('carbody').scrollTop = 0; } }, // v155
  shirt: shirtOf, opts: () => openCompOpts('car'), // v167
  face: p => faceIcon({ ...p, id: 0 }, 'CARRIERA') });
let carPlay = null; // partita della carriera in corso: { kind, m }
function careerPlay(C, st) {
  const c = C.cur, m = c.m, me = c.me || C.me, opp = m.h === me ? m.a : m.h; league = C.L; cup = null;
  if (!st) { if (c.nat) league = K.natLeague(C); leagueLineup(); return; }
  const P = C.pl, T = teamByKey(me), O = teamByKey(opp), naz = !!c.nat, u19 = st === 'PRIMAVERA', prim = u19 || naz, tag = u19 ? ' U19' : naz && c.u ? ' U21' : '', cp = l => l.map(p => ({ ...p, sk: { ...p.sk } }));
  const ST = u19 || (naz && c.u) ? ['dei Giovani', 'small'] : c.final ? ['Olimpico', 'big'] : stadOf(m.h);
  let mine; if (naz) mine = K.natLine(C, me); else if (prim) { mine = K.primavera(C.me, C.season).filter(p => p.name !== P.name); const i = Math.max(0, mine.findIndex((p, k) => k < 11 && p.role === P.role)); const out = mine[i]; mine[i] = { ...P, sk: { ...P.sk } }; mine.splice(11, 0, out); mine = mine.slice(0, 16); } else mine = K.lineFor(C);
  carPlay = { kind: st, w0: 0 }; carSel = { name: P.name, role: P.role, w: Math.min(0.85, naz ? (c.u ? 0.5 : 0.35) : prim ? 0.3 + C.trust * 0.006 : 0.08 + C.trust * 0.0072) };
  match = { t0: me, t1: opp, cup: false, league: !prim, car: st, tie: !u19 && !c.u && c.ko, away: !c.final && m.h !== me, td0: { ...T, name: T.name + tag, tactic: T.tactic, players: mine }, td1: { ...O, name: O.name + tag, players: cp(naz ? K.natLine(C, opp) : prim ? K.primavera(opp, C.season) : LG.cpuEleven(C.L, O)) } };
  MO = { ...compConditions(leagueMonth(C.L)), stadium: ST[1], tod: u19 ? 'day' : ['day', 'sunset', 'night'][Math.floor(Math.random() * 3)] };
  freshMatch(); if (!prim) applyLeagueToGame(); else lgPlaying = null;
  const go = () => { if (started) { resumeGame(); whistle('short', 0.3); } else startGame(); };
  if (st === 'PANCHINA' || st === 'NAZ65') { // si entra al 65': risultato maturato secondo la forza delle squadre
    const x = T.rating ** 2.4, y = O.rating ** 2.4, r = x / (x + y), po = l => { let n = 0, q = Math.exp(-l), s = q; const u = Math.random(); while (u > s && n < 5) { n++; q *= l / n; s += q; } return n; }, sc = [po(0.2 + 1.6 * r), po(0.2 + 1.6 * (1 - r))], ids = [];
    for (const t of [0, 1]) for (let i = 0; i < sc[t]; i++) { const f = game.players.filter(p => p.team === t && p.id !== game.solo.id && (p.role === 'FW' || p.role === 'MF')), q = f[Math.floor(Math.random() * f.length)]; ids.push(q.id); if (lgPlaying) lgPlaying.goals.push({ team: t === 0 ? C.me : opp, name: q.name }); }
    S.enterAt(game, 65, sc, ids, game.solo.id); buildPlayers(); updateCamera(0, true); started = false; go();
    setTimeout(() => message(`65': TOCCA A TE! ${T.name} ${sc[0]} - ${sc[1]} ${O.name}`, 4), 2700); return; }
  showPresentation(() => { go(); message(u19 ? 'CAMPIONATO PRIMAVERA' : `STADIO ${ST[0].toUpperCase()} · ${c.comp}`, 3); }, { stadium: ST[0] });
}
function careerSolo() { const p = game.players.find(q => q.team === 0 && q.name === carSel.name); if (!p) return; S.setSolo(game, p.id, carSel.w); game.cfg.injuries = false; game.cfg.pkGuide = true; carBehind(); }
function careerDone() { // dal fischio finale alla pagina della carriera
  const C = carUI.C, kind = match.car, R = S.ratings(game), g0 = game;
  const nat = C.cur && C.cur.nat ? C.cur : null;
  if (nat && C.pl) { const me = R.find(r => r.team === 0 && r.name === C.pl.name) || {}, p = g0.players.find(q => q.team === 0 && q.name === C.pl.name); K.finish(C, { gf: g0.score[0], ga: g0.score[1], win: g0.winner === 0, ratings: R.map(r => ({ ...r, team: r.team === 0 ? nat.me : match.t1 })) }, me.v ?? 6); K.afterNat(C, nat, me.v ?? 6, me.g || 0, me.a || 0, p ? Math.min(p.en ?? 0.6, kind === 'NAZ65' ? 0.85 : 0.7) : 0.6); } // v133
  else if (C.pl && match.t0 === C.me) { const me = R.find(r => r.team === 0 && r.name === C.pl.name) || {}, p = g0.players.find(q => q.team === 0 && q.name === C.pl.name), dw = g0.solo ? g0.solo.w - g0.solo.w0 : 0;
    K.finish(C, kind === 'PRIMAVERA' ? null : careerMine(R)); K.afterMatch(C, kind, me.v ?? 6, me.g || 0, me.a || 0, p ? Math.min(p.en ?? 0.6, kind === 'PANCHINA' ? 0.85 : 0.7) : 0.6, dw); }
  else { if (nat) { C.natOrder = league.squadOrder; C.natTac = league.tactic; } else for (const y of (C.L.youth && C.L.youth[C.me]) || []) { // i ragazzi della Primavera schierati crescono
      const p = lgPlayers().find(q => q.team === C.me && q.name === y.name); if (!p) continue; const up = Y.grow(y, p.sub ? 0.5 : 1, lgPlaying.goals.filter(g => g.team === C.me && g.name === y.name).length, lgPlaying.act[y.name]); if (up.length) K.news(C, `${y.name} (Primavera) migliora: ${up.map(k => SK_IT[k].toLowerCase()).join(', ')}.`); }
    K.finish(C, careerMine(R)); }
  lgPlaying = null; carPlay = null; match.league = false; match.car = null; match.tie = false; started = false; carEnd(); MO = null; league = C.L; carUI.home();
}
function careerMine(R) { return { gf: game.score[0], ga: game.score[1], goals: lgPlaying.goals, players: lgPlayers(), ratings: R.map(r => ({ ...r, team: r.team === 0 ? league.me : match.t1 })), win: game.winner === 0 || (game.winner == null && game.score[0] > game.score[1]) }; }
const soloMe = () => game && game.solo ? game.players[game.solo.id] : null;
// la telecamera segue la palla ma non perde mai di vista il tuo giocatore
function soloFocus(b) {
  const p = soloMe(); if (!p || p.off || replay || !game || game.mode === 'fulltime' || game.mode === 'halftime' || game.mode === 'goal' || game.so) return b;
  const cl = THREE.MathUtils.clamp, k = settings.camera, a = game.teams[0].attack; let z, x = b.x;
  if (k === 'behind2') { const u = cl(b.z * a, p.z * a - 16, p.z * a + 3); z = u * a; x = cl(b.x, p.x - 7, p.x + 7); } /* v167: da vicino resta sempre in quadro il tuo giocatore */
  else if (k === 'behind') { const u = cl(b.z * a, p.z * a - 34, p.z * a + 5); z = u * a; x = cl(b.x, p.x - 15, p.x + 15); }
  else if (k === 'tvnear' || k === 'tvfar') { const m = Math.max(6, (cam.len || 50) / 2 - 7); z = cl(b.z, p.z - m, p.z + m); x = cl(b.x, p.x - 12, p.x + 14); }
  else { const m = Math.max(5, (cam.len || 40) / 2 - 9); z = cl(b.z, p.z - m, p.z + m); }
  return { x, z, y: b.y, vx: x === b.x ? b.vx : 0, vz: z === b.z ? b.vz : 0 };
}
// v140: freccia per terra ai tuoi piedi: gialla = torna verso la tua zona; portiere: bianca = lato del tiro, verde = puoi uscire sui piedi
const footArrow = (() => { const sh = new THREE.Shape(); sh.moveTo(0, 0.75); sh.lineTo(0.55, -0.05); sh.lineTo(0.2, -0.05); sh.lineTo(0.2, -0.6); sh.lineTo(-0.2, -0.6); sh.lineTo(-0.2, -0.05); sh.lineTo(-0.55, -0.05); sh.closePath();
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.92, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); m.position.y = 0.06; m.renderOrder = 5; m.visible = false; scene.add(m); return m; })();
function soloArrow(me) {
  const g = game, s = g.solo, m = footArrow; m.visible = false; if (!me || me.off || replay || intro || menuName || !started) return; let dx = 0, dz = 0, col = 0xffd23a;
  if (me.role === 'GK') { if (s.aim && Math.abs(s.aim.dx) > 0.75) { dx = s.aim.dx; col = 0xffffff; } else if (s.feet) { dx = g.ball.x - me.x; dz = g.ball.z - me.z; col = 0x5dff5d; } else return; }
  else { const Z = s.zone; if (!Z || Z.in || Z.ex) return; dx = Z.dx; dz = Z.dz; }
  const l = Math.hypot(dx, dz) || 1, top = camera === orthoCam, r = top ? 2 : 1.7; m.material.color.setHex(col); m.scale.setScalar((top ? 1.5 : 1.3) * (1 + Math.sin(performance.now() / 130) * 0.08)); m.position.set(me.x + dx / l * r, 0.06, me.z + dz / l * r); m.rotation.y = Math.atan2(dx, dz); m.visible = true;
}
let autoHint = null;
const callTag = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); spr.scale.set(3, 1.5, 1); spr.renderOrder = 4002; spr.visible = false; scene.add(spr); return { spr, cv, tex, txt: '', t: -9 }; })();
function soloShow() { // fumetto della chiamata e peso nella squadra
  const g = game, me = soloMe(), hud = $('solohud'); hud.style.display = me && started && !menuName && !replay && !intro ? 'block' : 'none';
  soloArrow(me); if (!me) { callTag.spr.visible = false; return; }
  const n = Math.round(g.solo.w * 5 * 2) / 2, pc = Math.round(g.solo.w * 100), fx = g.solo.fx && g.time - g.solo.fx.t0 < 2.6 ? g.solo.fx : null; // v132: percentuale e freccia di quello che hai appena fatto
  const tx = `PESO NELLA SQUADRA ${'★'.repeat(Math.floor(n))}${n % 1 ? '½' : ''}${'☆'.repeat(5 - Math.ceil(n))} ${pc}%<span class="fx ${fx ? fx.d > 0 ? 'up' : 'dn' : ''}">${fx ? `${fx.d > 0 ? '▲ +' : '▼ −'}${Math.max(1, Math.round(Math.abs(fx.d) * 100))} ${fx.txt}` : '&nbsp;'}</span>`; if (hud._tx !== tx) { hud._tx = tx; hud.innerHTML = tx; }
  const y = g.solo.say; callTag.spr.visible = !!y && !replay && g.mode !== 'fulltime' && g.time - y.t0 < 0.9 && !me.off; if (!callTag.spr.visible) return;
  if (callTag.txt !== y.txt) { callTag.txt = y.txt; const c = callTag.cv.getContext('2d'); c.clearRect(0, 0, 256, 128); c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 5; c.beginPath(); c.ellipse(128, 54, 118, 46, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.beginPath(); c.moveTo(105, 94); c.lineTo(128, 124); c.lineTo(145, 94); c.fill(); c.stroke();
    c.fillStyle = '#111'; c.font = 'bold 40px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(I18N.T(y.txt), 128, 56); callTag.tex.needsUpdate = true; }
  const top = camera === orthoCam; callTag.spr.scale.set(top ? 6 : 3, top ? 3 : 1.5, 1); callTag.spr.position.set(me.x, top ? 3 : 4.2, me.z - (top ? 3.6 : 0)); // dall'alto piu' grande e sopra la testa
}
$('play').addEventListener('click', () => { carEnd(); openTeamSel('friendly'); });
// ---------- v117: allenamento (prove e sfide) e campi speciali da sbloccare ----------
const UNLOCK = { atk1: 'c5', def1: 'lava', atk2: 'space', def2: 'happy' }, UNL_NAME = { c5: 'Calcio a 5 indoor', lava: 'Apocalisse', space: 'Spazio', happy: 'Happy Hour' };
const CH_TXT = { atk1: ['Attacco facile', 'Segna 2 gol in 2 minuti'], def1: ['Difesa facile', 'Fai piu\' punti dell\'attacco in 1 minuto e mezzo'], atk2: ['Attacco difficile', 'Segna 4 gol in 2 minuti'], def2: ['Difesa difficile', 'Fai piu\' punti dell\'attacco in 2 minuti e mezzo'] };
const UNLOCK_ALL = true; // v119: per ora campi speciali aperti anche nella versione normale (per provarli a tutto schermo); false per tornare agli sblocchi
const unlocked = k => LAB || UNLOCK_ALL || !!(settings.unlocked && settings.unlocked[k]);
let trFrom = null, trSave = null; /* v125: da dove si e' aperto l'allenamento ('league', 'cup' o il menu') e cosa ripristinare uscendo */
let trLeague = false; /* v124: allenamento aperto dal campionato: la tua squadra del campionato, il premio vale per lei e si torna al campionato */
function trainTeams() { if (trFrom === 'cup' && cup) { const m = (cup.next && cup.next.mine && cup.next.mine.w == null && cup.next.mine) || cupNext(), o = m ? (m.a === cup.me ? m.b : m.a) : null; return [cup.me, o && teamByKey(o) ? o : TEAMS.find(t => t.key !== cup.me).key]; } if (trLeague && league) { const m = LG.myFixture(league), o = m ? (m.h === league.me ? m.a : m.h) : null; return [league.me, o && teamByKey(o) ? o : TEAMS.find(t => t.key !== league.me).key]; } const L = settings.tsLast || []; const me = L[0] && teamByKey(L[0]) ? L[0] : TEAMS[0].key, opp = L[1] && teamByKey(L[1]) && L[1] !== me ? L[1] : TEAMS.find(t => t.key !== me).key; return [me, opp]; }
// v127: allenamento solo tra compagni: la tua rosa divisa in due, meta' con la maglia e meta' con la pettorina; in porta sempre un tuo portiere
function trainSquad(me) { const T = teamByKey(me); let P = T.players;
  if (trLeague && league) { P = withYouth(P, me, league.youth && league.youth[me]); const o = league.squadOrder; if (o) P = P.slice().sort((a, b) => { const x = o.indexOf(a.name), y = o.indexOf(b.name); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); }); }
  if (trFrom === 'cup' && cup && cup.squad) P = cup.squad;
  P = P.slice(0, 16); if (!P.some(p => p.role === 'GK')) P = [T.players.find(p => p.role === 'GK'), ...P]; return P.map(p => ({ ...p, sk: { ...p.sk }, injured: false })); }
function trainSides(kind, me) {
  const T = teamByKey(me), P = trainSquad(me), gks = P.filter(p => p.role === 'GK'), out = P.filter(p => p.role !== 'GK'), g1 = gks[0], g2 = gks[1] || gks[0];
  const sc = p => p.sk.sho + p.sk.spd + (p.sk.fin ?? p.sk.sho), de = p => p.sk.tac * 2 + p.sk.hea + p.sk.spd, ro = { FW: 0, MF: 1, DF: 2 };
  let A, D; const chal = /^(atk|def)/.test(kind);
  if (chal) { const st = out.slice(0, 10); A = st.slice().sort((a, b) => ro[a.role] - ro[b.role] || sc(b) - sc(a)).slice(0, 3); D = out.filter(p => !A.includes(p)).sort((a, b) => ro[b.role] - ro[a.role] || de(b) - de(a)).slice(0, 3); }
  else { A = out.slice(0, 10); D = out.slice(10); while (D.length < 5 && A.length > 6) { const k = A.map(p => p.role).lastIndexOf('DF'); D.push(A.splice(k < 0 ? A.length - 1 : k, 1)[0]); } } // rigori e punizioni: chi tira con i titolari, dall'altra parte le riserve
  const mineAtk = kind === 'pk' || kind === 'fk' || kind.startsWith('ck') || kind.startsWith('atk'), coin = Math.random() < 0.5, gkD = mineAtk ? (coin ? g1 : g2) : g1, gkA = gkD === g1 ? g2 : g1; // in porta contro di te il titolare o la riserva, a caso; quando pari tu il titolare
  const pack = (gk, L) => { const S0 = Array(11).fill(null), slots = { DF: [1, 2, 3, 4], MF: [5, 6, 7, 8], FW: [9, 10] }; S0[0] = gk; for (const p of L) { let k = (slots[p.role] || slots.MF).find(i => !S0[i]); if (k == null) k = S0.indexOf(null); if (k > 0) S0[k] = p; }
    const offIdx = []; for (let i = 0; i < 11; i++) if (!S0[i]) { offIdx.push(i); S0[i] = L[0] || gk; } return { ...T, tactic: '442', players: S0.map(p => ({ ...p, sk: { ...p.sk } })), offIdx }; };
  const a = pack(gkA, A), d = pack(gkD, D); if (kind === 'pk' || kind === 'fk') { const o = spOf(T.name); a.pk = o.pk || null; a.fk = o.fk || null; }
  return mineAtk ? [a, d] : [d, a];
}
const carKey = C => C.season + '-' + C.pos; // una volta tra una partita e l'altra
function openTrain() {
  const [me] = trainTeams(); $('trteam').textContent = `${teamByKey(me).name}: ci si allena tra compagni, una meta' con la pettorina ${trFrom === 'car' ? '(la squadra che alleni)' : trFrom === 'cup' ? '(la tua squadra della coppa)' : trLeague ? '(la tua squadra del campionato)' : '(l\'ultima squadra scelta in amichevole)'}`;
  $('trch').innerHTML = Object.keys(CH_TXT).map(k => `<button class="nav trb" data-k="${k}">${CH_TXT[k][0]}${settings.trainWon && settings.trainWon[k] ? ' ✓' : ''}<small>${CH_TXT[k][1]} · sblocca: ${UNL_NAME[UNLOCK[k]]}${unlocked(UNLOCK[k]) ? ' (gia\' sbloccato)' : ''}</small></button>`).join('');
  $('trbonus').textContent = trFrom === 'car' && carUI.C ? (carUI.C.trainBonus === carKey(carUI.C) ? 'Il 5% di fatica per questa giornata è già stato recuperato: le sfide si possono rifare, ma senza altro recupero.' : 'Superando una sfida, la tua squadra recupera il 5% di fatica (una volta per giornata).') : trLeague && league ? 'Superando una sfida, la tua squadra del campionato recupera il 5% di fatica (una volta per giornata).' : '';
  document.querySelectorAll('#train .trb').forEach(b => b.onclick = () => startTraining(b.dataset.k));
  showMenu('train'); focusIdx.train = 0; renderFocus();
}
function startTraining(kind) {
  const [me] = trainTeams(), sides = trainSides(kind, me); if (!trSave) trSave = { MO, cup, match }; /* v125: la coppa (e le opzioni) restano da parte per il ritorno */ match = { t0: me, t1: me, td0: sides[0], td1: sides[1], cup: false, train: kind }; cup = null; trNote = '';
  MO = { pitch: 'NORMALE', stadium: 'small', tod: 'day', referee: settings.referee };
  freshMatch(); S.setupTraining(game, kind); trCdN = null; trCd = 0; document.body.classList.add('training'); started = false; startGame();
  message({ fk: 'PUNIZIONI: TIRA QUANTE VUOI', pk: 'RIGORI: TIRA QUANTI VUOI', ckl: "CALCI D'ANGOLO DA SINISTRA", ckr: "CALCI D'ANGOLO DA DESTRA", pkd: 'PARA I RIGORI', atk1: CH_TXT.atk1[1].toUpperCase(), atk2: CH_TXT.atk2[1].toUpperCase(), def1: CH_TXT.def1[1].toUpperCase(), def2: CH_TXT.def2[1].toUpperCase() }[kind], 2.6);
}
function trainHud() {
  const T = game && game.train; if (!T) { document.body.classList.remove('training'); return; }
  if (T.done && !T.shown) { T.shown = true; trainEnd(T); }
}
function trainLines(T) { // v127: conteggi dell'allenamento in alto a sinistra al posto di squadre e risultato
  const g = game, wait = g.mode === 'restart' && g.restart && g.restart.train, n = Math.max(0, T.n - (wait ? 1 : 0)), tm = `${Math.floor(T.left / 60)}:${String(Math.floor(T.left % 60)).padStart(2, '0')}`;
  if (T.kind === 'pk') return [`SEGNATI ${T.goals} su ${n}`, 'RIGORI']; if (T.kind === 'pkd') return [`PARATI ${T.saved} su ${n}`, 'RIGORI']; if (T.kind === 'fk') return [`SEGNATE ${T.goals} su ${n}`, 'PUNIZIONI'];
  if (T.kind.startsWith('ck')) return [`SEGNATI ${T.goals} su ${n}`, T.kind === 'ckr' ? 'ANGOLI DA DESTRA' : 'ANGOLI DA SINISTRA'];
  return T.kind.startsWith('atk') ? [`ATTACCO ${T.goals} - DIFESA ${T.clear}`, `TEMPO ${tm} · OBIETTIVO ${S.TRAIN[T.kind].goals} GOL`] : [`DIFESA ${T.clear} - ATTACCO ${T.conc}`, `TEMPO ${tm}`];
}
function trainEnd(T) {
  let msg = T.done.win ? 'SFIDA SUPERATA!' : T.done.tie ? 'PAREGGIO · SFIDA NON SUPERATA' : 'SFIDA NON SUPERATA';
  if (T.done.win) { settings.trainWon = { ...(settings.trainWon || {}), [T.kind]: true };
    const u = UNLOCK[T.kind]; if (u && !(settings.unlocked && settings.unlocked[u])) { settings.unlocked = { ...(settings.unlocked || {}), [u]: true }; msg += ' · SBLOCCATO: ' + UNL_NAME[u].toUpperCase(); }
    if (trFrom === 'car' && carUI.C) { const C = carUI.C; if (C.trainBonus !== carKey(C)) { C.trainBonus = carKey(C); const ps = C.L.ps[C.me] || {}; for (const n in ps) ps[n].c = Math.min(1, (ps[n].c ?? 1) + 0.05); K.saveC(C); msg += ' · +5% DI FATICA RECUPERATA'; } } // v137: carriera da allenatore
    else if (trLeague && league && league.trainBonus !== league.round) { league.trainBonus = league.round; const ps = league.ps[league.me] || {}; for (const n in ps) ps[n].c = Math.min(1, (ps[n].c ?? 1) + 0.05); LG.save(league); msg += ' · CAMPIONATO: +5% DI FATICA RECUPERATA'; }
    saveSettings(); }
  message(msg, 4); setTimeout(() => { if (game && game.train) { started = false; document.body.classList.remove('training'); openTrain(); } }, 2600);
}

$('cupbtn').addEventListener('click', () => { carEnd(); openTeamSel('cup'); });
$('trainbtn').addEventListener('click', () => { trLeague = false; trFrom = null; openTrain(); });
$('hlmenu').addEventListener('click', () => openHLLib('menu'));
$('tacmenu').addEventListener('click', () => tacUI.open()); // v164
$('lghl').addEventListener('click', () => openHLLib('league'));
$('cuphl').addEventListener('click', () => openHLLib('cup'));
$('hlback').addEventListener('click', () => { if (hlBackTo === 'league' && league) showLeague(); else if (hlBackTo === 'cup' && cup) showCup(); else showMenu('menu'); });
$('lgtrain').addEventListener('click', () => { if (!league) return; trLeague = true; trFrom = 'league'; openTrain(); });
$('cuptrain').addEventListener('click', () => { if (!cup || cup.champ || !cupNext()) return; trLeague = false; trFrom = 'cup'; openTrain(); }); /* v125: allenamento anche dalla coppa */
function trainExit() { /* v125: uscendo dall'allenamento (Indietro o dalla pausa) si torna da dove si era entrati */
  if (game && game.train) { game.train = null; started = false; document.body.classList.remove('training'); }
  if (trSave) { MO = trSave.MO; cup = trSave.cup; match = trSave.match; trSave = null; }
  const from = trFrom; trFrom = null; trLeague = false; if (from === 'car' && carUI.C) { carUI.home(); return; }
  if (from === 'league' && league) showLeague(); else if (from === 'cup' && cup) showCup(); else showMenu('menu');
}
$('trback').addEventListener('click', trainExit);
$('trexit').addEventListener('click', () => { if (rec && !rec.saved && rec.in && (rec.in.length > 10 || rec.note.length)) recDownload(true); trainExit(); });
// ---------- v76: selezione squadre stile SWOS ----------
const friendlySquad = {};   // v77: l'ultima formazione scelta per ogni squadra (amichevoli)
let tsMode = 'friendly', tsSel = {};   // key -> 'cpu' (rossa) | 'me' (blu)
function shirtIcon(cv, T) { cv.width = cv.height = 46; paintShirt(cv.getContext('2d'), T.home, 46, 46); } // v131
// v103: scelta squadre stile FIFA/PES: casa a sinistra (tu), trasferta a destra (computer);
// per lato: Raccolta, Campionato e squadra (stemma inventato, giocatore in 3D che gira con la maglia, reparti e stelle)
const TS = { side: [null, null] };
const teamBars = T => { const p11 = T.players.slice(0, 11), av = (rs, f) => { const q = p11.filter(p => rs.includes(p.role)); return q.length ? q.reduce((s2, p) => s2 + f(p.sk), 0) / q.length : 3; };
  const sc = v => Math.round(Math.max(20, Math.min(99, 30 + v / 7 * 69)));
  return [sc(av(['FW'], k => (k.sho + k.fin + k.spd + k.ctl) / 4)), sc(av(['MF'], k => (k.pas + k.ctl + k.spd + k.tac) / 4)), sc(av(['DF'], k => (k.tac + k.hea + k.spd + k.pow) / 4))]; };
const teamStars = T => Math.max(1, Math.min(5, Math.round((T.rating - 14) / 3.6)));
function tsPos(k) { // dove sta la squadra nell'albero
  for (let kk = 0; kk < TREE.length; kk++) { const G = tsGroups(kk); for (let ci = 0; ci < G.length; ci++) for (let li = 0; li < G[ci].leagues.length; li++) { const S0 = { k: kk, ci, li, ti: 0 }, ti = tsList(S0).findIndex(t => t.key === k); if (ti >= 0) return { ...S0, ti }; } if (tsMode === 'league') break; }
  return { k: 0, ci: 0, li: 0, ti: 0 }; }
const frOpts = () => ({ fr: true, away: !!settings.frAway, k0: settings.frK0 || 0, k1: settings.frK1 || 0 }); // v143: amichevole: casa o trasferta, maglie
const KIT_N = ['Automatica', 'Prima', 'Seconda'];
const tsTeam = S0 => { const L = tsList(S0); return L[((S0.ti % L.length) + L.length) % L.length]; };
function openTeamSel(mode) {
  tsMode = mode; MO = null;
  $('tstitle').textContent = mode === 'cup' ? 'COPPA · SCEGLI LA TUA SQUADRA' : mode === 'league' ? 'CAMPIONATO · SCEGLI LA TUA SQUADRA' : 'AMICHEVOLE · SCEGLI LE SQUADRE';
  const last = settings.tsLast || [];
  const k0 = last[0] && TEAMS.some(t => t.key === last[0]) ? last[0] : (match && match.t0) || TEAMS[0].key, k1 = last[1] && TEAMS.some(t => t.key === last[1]) ? last[1] : (match && match.t1) || TEAMS[1].key;
  TS.side = [tsPos(k0), tsPos(k1)];
  if (mode !== 'friendly' && tsTeam(TS.side[0]).key !== k0) TS.side[0].ti = 0;
  const box = $('tsduel'); box.innerHTML = ''; box.classList.toggle('single', mode !== 'friendly');
  [0, 1].forEach(sd => {
    if (sd === 1 && mode !== 'friendly') return;
    if (sd === 1) { const v = document.createElement('div'); v.className = 'tsvs'; v.textContent = 'VS'; box.appendChild(v); }
    const col = document.createElement('div'); col.className = 'tsside s' + sd;
    col.innerHTML = `<div class="tshdr">${sd ? 'TRASFERTA · COMPUTER' : mode === 'friendly' ? 'CASA · TU' : 'LA TUA SQUADRA'}</div>` +
      (mode === 'friendly' && !sd ? `<div class="nav cyc tsrow r-where" data-side="0" data-row="where"><b class="arr" data-d="-1">‹</b><div class="tsv"></div><b class="arr" data-d="1">›</b></div>` : '') +
      [...(mode === 'league' ? [] : ['type']), 'coll', 'lg', 'team'].map(r => `<div class="nav cyc tsrow r-${r}" data-side="${sd}" data-row="${r}"><b class="arr" data-d="-1">‹</b><div class="tsv"></div><b class="arr" data-d="1">›</b></div>`).join('') +
      (mode === 'friendly' ? `<div class="nav cyc tsrow r-kit" data-side="${sd}" data-row="kit"><b class="arr" data-d="-1">‹</b><div class="tsv"></div><b class="arr" data-d="1">›</b></div>` : '');
    box.appendChild(col);
    col.querySelector('.r-team .tsv').innerHTML = `<div class="tstop"><canvas class="crest" width="72" height="80"></canvas><div><div class="tsname"></div><div class="tsfull"></div><div class="tsstars"></div></div></div>
      <canvas class="tsfig" width="150" height="190"></canvas><div class="tsbars">${['ATTACCO', 'CENTROCAMPO', 'DIFESA'].map(n => `<div class="tsbar"><span>${n}</span><i><u></u></i><em></em></div>`).join('')}</div><div class="tscoach"></div>`;
    col.querySelectorAll('.tsrow').forEach(row => {
      row.querySelectorAll('.arr').forEach(a => a.addEventListener('click', e => { e.stopPropagation(); tsCycle(sd, row.dataset.row, +a.dataset.d); }));
      let x0 = null; row.addEventListener('pointerdown', e => { x0 = e.clientX; }); // scorrendo col dito si cambia
      row.addEventListener('pointerup', e => { if (x0 != null && Math.abs(e.clientX - x0) > 35) tsCycle(sd, row.dataset.row, e.clientX < x0 ? 1 : -1); x0 = null; });
    });
  });
  tsRender(); showMenu('teamsel'); focusIdx.teamsel = mode === 'friendly' ? 2 : mode === 'cup' ? 1 : 0; renderFocus();
}
function tsCycle(sd, row, d) {
  const S0 = TS.side[sd]; if (!S0) return;
  if (row === 'where') { settings.frAway = !settings.frAway; saveSettings(); tsRender(); return; }
  if (row === 'kit') { const q = sd ? 'frK1' : 'frK0'; settings[q] = ((settings[q] || 0) + d + 3) % 3; saveSettings(); tsRender(); return; }
  if (row === 'type') { S0.k = 1 - S0.k; S0.ci = 0; S0.li = 0; S0.ti = 0; } // v150
  else if (row === 'coll') { const n = tsGroups(S0.k).length; S0.ci = (S0.ci + d + n) % n; S0.li = 0; S0.ti = 0; }
  else if (row === 'lg') { const n = tsGroups(S0.k)[S0.ci].leagues.length; S0.li = (S0.li + d + n) % n; S0.ti = 0; }
  else S0.ti += d;
  // campionato e coppa: una raccolta sola (amichevoli: si possono mischiare)
  tsRender();
}
function tsRender() {
  const keys = [];
  document.querySelectorAll('#tsduel .tsside').forEach((col, sd) => {
    const S0 = TS.side[sd], T = tsTeam(S0); keys[sd] = T.key; S0.ti = Math.max(0, tsList(S0).findIndex(t => t.key === T.key));
    { const g = tsGroups(S0.k)[S0.ci], ty = col.querySelector('.r-type .tsv'), lg = col.querySelector('.r-lg'); if (ty) ty.textContent = TREE[S0.k].name; col.querySelector('.r-coll .tsv').textContent = g.name; lg.style.display = g.leagues.length > 1 ? '' : 'none'; lg.querySelector('.tsv').textContent = g.leagues[S0.li].name || ''; }
    col.querySelector('.tsname').textContent = T.name; col.querySelector('.tsfull').textContent = T.full || '';
    col.querySelector('.tsstars').textContent = '★'.repeat(teamStars(T)) + '☆'.repeat(5 - teamStars(T));
    col.querySelector('.tscoach').textContent = `Modulo ${T.tactic.replace(/(\d)(?=\d)/g, '$1-')} · all. ${T.coach}`;
    teamBars(T).forEach((v, i) => { const b = col.querySelectorAll('.tsbar')[i]; b.querySelector('u').style.width = v + '%'; b.querySelector('em').textContent = v; });
    { const cv = col.querySelector('.crest'), c = cv.getContext('2d'), k = T.home, a = k.shirt, b2 = k.type === 2 && k.stripes != null && k.stripes !== k.shirt ? k.stripes : k.acc ?? (k.shorts !== k.shirt ? k.shorts : 0xffffff);
      c.clearRect(0, 0, 72, 80); badgeTexture(a, b2); c.drawImage(badgeCv[a + '_' + b2], 0, 0, 72, 80);
      c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 4; c.strokeStyle = '#000'; c.fillStyle = '#fff'; c.strokeText(T.name[0], 36, 36); c.fillText(T.name[0], 36, 36); }
  });
  let near = false;
  if (tsMode === 'friendly') { const q = frOpts(), TT = keys.map(teamByKey), KK = pickKits(TT[0], TT[1], q); near = keys[0] !== keys[1] && kitSep(KK[0], KK[1]) < 95;
    document.querySelectorAll('#tsduel .tsside').forEach((col, sd) => { const n = sd ? q.k1 : q.k0, k = KK[sd], T = TT[sd];
      col.querySelector('.tshdr').textContent = (q.away !== !!sd ? 'TRASFERTA' : 'CASA') + (sd ? ' · COMPUTER' : ' · TU');
      col.querySelector('.r-kit .tsv').textContent = 'Maglia: ' + (n ? KIT_N[n].toLowerCase() : 'automatica (' + (k === T.home ? 'prima' : k === T.away ? 'seconda' : "d'emergenza") + ')');
      if (!sd) col.querySelector('.r-where .tsv').textContent = q.away ? 'Giochi in trasferta' : 'Giochi in casa'; }); }
  tsSel = {}; if (keys[0]) tsSel[keys[0]] = 'me'; if (keys[1] && keys[1] !== keys[0]) tsSel[keys[1]] = 'cpu';
  const ok = tsMode !== 'friendly' ? !!keys[0] : keys.length === 2 && keys[0] !== keys[1];
  $('tsinfo').textContent = tsMode === 'friendly' ? (ok ? near ? 'ATTENZIONE: le due maglie sono molto simili' : 'Su/giù: scegli la riga · sinistra/destra: cambia · fuoco: AVANTI' : 'Scegli due squadre diverse')
    : tsMode === 'league' ? 'Il campionato si gioca con le squadre del campionato scelto' : TS.side[0].k ? 'Semifinali sorteggiate tra tutte le nazionali' : TREE[0].groups[TS.side[0].ci].noLg ? 'Semifinali sorteggiate tra le altre europee' : 'Semifinali sorteggiate tra le squadre dello stesso campionato';
  $('tsgo').classList.toggle('off', !ok);
  tsFigKeys = keys;
}
// giocatore 3D che gira, con la maglia della squadra (la trasferta usa la seconda maglia se i colori si confondono)
let tsR = null, tsScene = null, tsCam = null, tsFigKeys = [], tsAng = 0; const tsMeshes = {};
function tsAnim(dt) {
  const cvs = document.querySelectorAll('#tsduel .tsfig'); if (!cvs.length) return;
  try {
    if (!tsR) { tsR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); tsR.setSize(150, 190, false); tsR.setPixelRatio(1);
      tsScene = new THREE.Scene(); tsScene.add(new THREE.HemisphereLight(0xffffff, 0x445544, 2.2)); const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(2, 4, 3); tsScene.add(dl);
      tsCam = new THREE.PerspectiveCamera(30, 150 / 190, 0.1, 50); }
    tsAng += dt * 0.9;
    cvs.forEach((cv, sd) => {
      const k = tsFigKeys[sd]; if (!k) return; const T = teamByKey(k);
      const kit = tsMode === 'friendly' && tsFigKeys[1] ? pickKits(teamByKey(tsFigKeys[0]), teamByKey(tsFigKeys[1]), frOpts())[sd] : T.home; // v143: proprio la maglia che si usera' in partita
      const mk = k + (kit === T.home ? 'h' : kit === T.away ? 'a' : 'e' + kit.shirt);
      if (!tsMeshes[mk]) { const star = T.players.filter(p => p.role !== 'GK').reduce((a, p) => (p.price || 0) > (a.price || 0) ? p : a, T.players[1]);
        const m = makePlayerMesh({ id: 7 + sd, role: 'MF', team: 0, name: star.name, teamName: T.name, skin: star.skin }, kitCols(kit));
        scene.remove(m.root); scene.remove(m.blob); m.root.scale.setScalar(m.tall || 1); tsMeshes[mk] = m.root; }
      for (const q in tsMeshes) { if (tsMeshes[q].parent === tsScene) tsScene.remove(tsMeshes[q]); }
      const R = tsMeshes[mk]; tsScene.add(R); R.rotation.y = tsAng + sd * 0.8;
      tsCam.position.set(0, 1.1, 5.2); tsCam.lookAt(0, 0.95, 0);
      tsR.render(tsScene, tsCam);
      const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(tsR.domElement, 0, 0, cv.width, cv.height);
    });
  } catch (e) { /* senza WebGL resta lo stemma */ }
}
$('tsback').addEventListener('click', () => showMenu('menu'));
$('tsgo').addEventListener('click', () => { if ($('tsgo').classList.contains('off') || M3.busy) return; M3.go(tsGo); }); // v177: alla conferma i due campioni esultano
function tsGo() { if (menuName !== 'teamsel') return;
  const keys = Object.keys(tsSel), me = keys.find(k => tsSel[k] === 'me'); if (!me) return;
  settings.tsLast = [me, keys.find(k => k !== me) || (settings.tsLast || [])[1]]; saveSettings();
  if (tsMode === 'cup') { startCup(me, [me]); return; }
  if (tsMode === 'league') { askLeagueLen(me); return; }
  const cpu = keys.find(k => k !== me); if (!cpu) return;
  match = { t0: me, t1: cpu, cup: false, ...frOpts() }; cup = null; MO = null; applyStadium();
  const T = teamByKey(me), prev = friendlySquad[me];
  LU = { friendly: true, me, opp: cpu, squad: prev ? prev.squad : withYouth(T.players.map(p => ({ ...p, sk: { ...p.sk } })), me), tactic: T.tactic, inj: {} }; // v86: si parte sempre dalla tattica della squadra (Inter 4-4-2), come SWOS
  pitchBackTo = 'teamsel'; openPitchSel(() => openLineup()); // v117: amichevole: prima le condizioni della partita, poi la formazione
}
// ---------- v93: campionato ----------
let league = null, lgPlaying = null;
let lgAsk = null; // squadra scelta, in attesa della durata (34 giornate o solo andata)
const lgSkin = on => { document.body.classList.toggle('lgon', on); const b = document.querySelector('.lgb'); b.classList.remove('more'); b.classList.toggle('all', !on); $('lgmore').style.display = on ? '' : 'none'; }; // v152
for (const [id, on] of [['lgmore', true], ['lgless', false]]) $(id).addEventListener('click', () => { document.querySelector('.lgb').classList.toggle('more', on); lgFocus(on ? 'lgless' : 'lgmore'); });
const lgFocus = id => { focusIdx.leagueview = Math.max(0, navItems().indexOf($(id))); renderFocus(); }; // v153: sopra ci sono le schede dei marcatori
function askLeagueLen(me) {
  lgSkin(false);
  lgAsk = me;
  $('lgtitle').textContent = `NUOVO CAMPIONATO · ${tName(me)}`; $('lgtable').innerHTML = '<p>Quante giornate?</p>'; $('lgnext').textContent = ''; $('lglast').innerHTML = ''; $('lgscorers').innerHTML = '';
  for (const id of ['lgnew']) $(id).style.display = ''; for (const id of ['lgopts', 'lgsave', 'lgexp', 'lgimp', 'lgtrain']) $(id).style.display = 'none';
  { const n = leagueTeams(teamByKey(me).league).length; $('lggo').style.display = ''; $('lggo').textContent = `ANDATA E RITORNO · ${(n - 1) * 2}`; $('lgnew').textContent = `SOLO ANDATA · ${n - 1}`; } $('lgquit').textContent = 'Indietro';
  showMenu('leagueview'); focusIdx.leagueview = 0; renderFocus();
}
function lgStart(short) { const me = lgAsk; lgAsk = null; $('lggo').textContent = 'GIOCA'; $('lgnew').textContent = 'Nuovo campionato'; $('lgquit').textContent = 'Esci'; league = LG.newLeague(leagueTeams(teamByKey(me).league), me, short); league.comp = teamByKey(me).league; LG.save(league); cup = null; showLeague(); }
$('leaguebtn').addEventListener('click', () => showLeagueStart());
// v102: entrando nel campionato si sceglie: continuare quello in corso, caricarne uno salvato (o da file) o iniziarne uno nuovo
function showLeagueStart() {
  lgSkin(false);
  const cur0 = LG.load(), cur = lgOk(cur0) ? cur0 : null, slots = LG.slots().filter(q => hasTeam(q.me));
  $('lgtitle').textContent = 'CAMPIONATO'; $('lgnext').textContent = ''; $('lglast').innerHTML = ''; $('lgscorers').innerHTML = ''; $('lgtable').innerHTML = '';
  const add = (txt, fn, off) => { const b = document.createElement('button'); b.className = 'nav lgslot' + (off ? ' off' : ''); b.textContent = txt; b.addEventListener('click', () => { if (!off) fn(); }); $('lgtable').appendChild(b); };
  if (cur && !LG.finished(cur)) add(`CONTINUA · ${teamByKey(cur.me).name} · giornata ${cur.round + 1} di ${cur.rounds.length}`, () => { league = cur; showLeague(); });
  else if (cur) add(`CONTINUA · ${teamByKey(cur.me).name} · campionato finito (classifica)`, () => { league = cur; showLeague(); });
  add(`CARICA UN SALVATAGGIO${slots.length ? ` (${slots.length})` : ' · nessuno'}`, () => showSlots(), !slots.length);
  add('Importa da file (.json)', () => $('lgfile').click());
  add('NUOVO CAMPIONATO', () => { if (cur && !LG.finished(cur) && !confirm('Il campionato in corso resta solo se l\'hai salvato con nome o esportato. Iniziarne uno nuovo?')) return; openTeamSel('league'); });
  for (const id of ['lggo', 'lgopts', 'lgsave', 'lgexp', 'lgimp', 'lgnew', 'lgtrain']) if ($(id)) $(id).style.display = 'none';
  showMenu('leagueview'); focusIdx.leagueview = 0; renderFocus();
}
// v93: salvataggi con nome
const askText = (t, d) => window.SPOS_PROMPT ? window.SPOS_PROMPT(t, d) : Promise.resolve(prompt(t, d)); // v139: nelle app installate la domanda e' nostra (Electron non ha prompt)
$('lgsave').addEventListener('click', async () => { if (!league) return; const T = teamByKey(league.me);
  const name = await askText('Nome del salvataggio:', `${T.name} giornata ${league.round + 1}`); if (!name) return;
  message(LG.saveAs(league, name.trim().slice(0, 40)) ? 'CAMPIONATO SALVATO' : 'SALVATAGGIO NON RIUSCITO', 1.6); });
$('lgload').addEventListener('click', () => showSlots());
// v100: il campionato si puo' anche portare fuori dal browser come file .json (e ricaricarlo, anche su un altro computer)
$('lgexp').addEventListener('click', () => { if (!league) { message('NESSUN CAMPIONATO DA ESPORTARE', 1.4); return; }
  const T = teamByKey(league.me), name = `SPOS_campionato_${T.name}_giornata${league.round + 1}.json`.replace(/\s+/g, '_');
  const blob = new Blob([JSON.stringify({ app: 'SPOS', kind: 'league', v: 1, saved: new Date().toISOString(), L: league })], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  message('CAMPIONATO ESPORTATO: ' + name, 2.2); });
$('lgimp').addEventListener('click', () => $('lgfile').click());
$('lgfile').addEventListener('change', async () => { const f = $('lgfile').files[0]; $('lgfile').value = ''; if (!f) return;
  try { const d = JSON.parse(await f.text()), L = d && d.kind === 'league' ? d.L : d;
    if (!L || !L.me || !Array.isArray(L.rounds) || !L.table || !lgOk(L)) throw new Error('file non valido');
    league = L; LG.save(L); LG.saveAs(L, f.name.replace(/\.json$/i, '').slice(0, 40)); message('CAMPIONATO IMPORTATO', 1.6); showLeague();
  } catch (e) { message('FILE NON VALIDO: NON E\' UN CAMPIONATO DI SUPER PEPPE', 2); } });
function showSlots() {
  lgSkin(false);
  const list = LG.slots().filter(q => hasTeam(q.me));
  $('lgtitle').textContent = 'CARICA UN CAMPIONATO SALVATO'; $('lgnext').textContent = ''; $('lglast').innerHTML = ''; $('lgscorers').innerHTML = '';
  $('lgtable').innerHTML = list.length ? '' : '<p>Nessun salvataggio.</p>';
  for (const sl of list) { const b = document.createElement('button'); b.className = 'nav lgslot';
    b.textContent = `${sl.name} · ${teamByKey(sl.me).name} · giornata ${Math.min(sl.round + 1, sl.total)}/${sl.total} · ${new Date(sl.when).toLocaleDateString('it-IT')}`;
    b.addEventListener('click', () => { league = LG.loadSlot(sl.name); if (league) showLeague(); }); $('lgtable').appendChild(b); }
  $('lggo').style.display = 'none'; for (const id of ['lgopts', 'lgsave', 'lgexp', 'lgnew']) $(id).style.display = 'none'; $('lgimp').style.display = ''; showMenu('leagueview'); focusIdx.leagueview = 0; renderFocus();
}
$('lgquit').addEventListener('click', () => { if (lgAsk) { lgAsk = null; $('lggo').textContent = 'GIOCA'; $('lgnew').textContent = 'Nuovo campionato'; $('lgquit').textContent = 'Esci'; openTeamSel('league'); return; } showMenu('menu'); });
$('lgnew').addEventListener('click', () => { if (lgAsk) { lgStart(true); return; } if (confirm('Cancellare il campionato in corso e ricominciare?')) { LG.clear(); league = null; openTeamSel('league'); } });
const tName = k => teamByKey(k).name;
function showLeague() {
  LG.upgrade(league); const L = league, st = LG.standings(L); LG.ensureYouth(L, TEAMS);
  $('lgtitle').textContent = `${compName(L.comp || teamByKey(L.me).league)} · ${LG.finished(L) ? 'FINITO' : `GIORNATA ${L.round + 1} DI ${L.rounds.length}`}`;
  const div = L.comp || teamByKey(L.me).league, me = st.find(r => r.k === L.me), pos = st.indexOf(me) + 1, fin = LG.finished(L), shirt = shirtOf; lgSkin(true);
  $('lgtable').innerHTML = tableV(st, { me: L.me, zones: zonesOf(div), hist: L.hist, name: tName, shirt }) + legend(div); // v152
  const m = LG.myFixture(L);
  const gap = pos === 1 ? me.pts - (st[1] || me).pts : st[0].pts - me.pts, pts = n => n === 1 ? '1 punto' : n + ' punti';
  $('lgnext').innerHTML = `<div class="poscard"><div class="big">${pos}°</div><div><b>${tcase(tName(L.me))}</b><small>${pts(me.pts)}${!me.p ? '' : pos === 1 ? (gap ? `, ${gap} sulla seconda` : ', a pari con la seconda') : gap ? `, a ${gap} dalla vetta` : ', a pari con la prima'}</small></div>${fin ? `<div class="nx"><small>Campione</small><b>${tcase(tName(st[0].k))}</b></div>` : `<div class="nx"><small>Prossima, ${m.h === L.me ? 'in casa' : 'in trasferta'}</small><b>${tcase(tName(m.h === L.me ? m.a : m.h))}</b></div>`}</div>`;
  { const sc = L.scout, y = sc && ((L.youth && L.youth[L.me]) || []).find(q => q.name === sc.name), tk = teamByKey(L.me).name; // v110: lo scout
    $('lgscout').innerHTML = y ? `<div class="sect">Lo scout segnala</div><div><b>${y.name}</b> (PRIM. ${roleTxt(y)}) ${String(sc.why).replace(/^e' /, 'è ')} · V${y.sk.spd} C${y.sk.ctl} P${y.sk.pas} T${y.sk.sho}</div><button id="lgtag" class="nav">${isTagged(tk, y.name) ? 'Togli il rombo ◆' : 'Segna col rombo ◆'}</button>` : '';
    const b = $('lgtag'); if (b) b.addEventListener('click', () => { settings.tags = settings.tags || {}; const T = settings.tags[tk] = settings.tags[tk] || []; const k = T.indexOf(y.name); if (k >= 0) T.splice(k, 1); else { T.push(y.name); if (T.length > 4) T.shift(); } saveSettings(); showLeague(); }); }
  $('lglast').innerHTML = L.last.length ? '<div class="sect">Ultima giornata</div>' + '<div class="res">' + L.last.map(r => { const c = r.h === L.me || r.a === L.me ? ' class="me"' : ''; return `<span${c}>${tName(r.h)}</span><span${c}>${r.gh} - ${r.ga}</span><span${c}>${tName(r.a)}</span>`; }).join('') + '</div>' : '';
  $('lgscorers').innerHTML = ST.html(ST_L(L), { mine: id => id.startsWith(L.me + '|'), shirt, name: tName }); // v153: gol, assist e media voto
  $('lggo').style.display = LG.finished(L) ? 'none' : ''; for (const id of ['lgopts', 'lgsave', 'lgexp', 'lgimp', 'lgnew']) $(id).style.display = ''; $('lgtrain').style.display = LG.finished(L) ? 'none' : ''; /* v124 */
  showMenu('leagueview'); lgFocus(fin ? 'lgmore' : 'lggo'); center($('lgtable'));
}
$('lggo').addEventListener('click', () => {
  if (lgAsk) { lgStart(false); return; }
  leagueLineup();
});
function leagueLineup() {
  const L = league, m = LG.myFixture(L); if (!m) return;
  const opp = m.h === L.me ? m.a : m.h, T = teamByKey(L.me);
  const ps = L.ps[L.me], prev = L.squadOrder;
  // la formazione parte da quella dell'ultima partita; chi non e' disponibile scende in fondo
  LG.ensureYouth(L, TEAMS); const pool = T.players.concat(L.youth[L.me] || []); // v100: con la Primavera (21 in tutto)
  let squad = (prev ? prev.map(n => pool.find(p => p.name === n)).filter(Boolean) : pool.slice()).map(p => ({ ...p, sk: { ...p.sk } }));
  for (const p of pool) if (!squad.find(q => q.name === p.name)) squad.push({ ...p, sk: { ...p.sk } });
  const ok = p => LG.available(L, L.me, p.name);
  // v104: si ripropone l'undici della partita prima, nello stesso ordine: chi non c'e' resta al suo posto, segnato in rosso
  LU = { league: true, car: !!L.car, me: L.me, opp, squad, tactic: L.tactic || T.tactic, inj: {} };
  for (const p of squad) if (!ok(p)) { const st = ps[p.name] || {}; LU.inj[p.name] = st.inj > 0 ? 'INFORTUNATO' : 'SQUALIFICATO'; }
  if (squad.slice(0, 11).some(p => LU.inj[p.name])) setTimeout(() => message('NELL\'UNDICI C\'E\' CHI NON PUO\' GIOCARE: SOSTITUISCILO (IN ROSSO)', 3), 300);
  openLineup();
}
// v110: storico del campionato: posizione giornata per giornata, tutti i risultati coi marcatori, i numeri dei tuoi giocatori
let lghR = 0;
$('lghistb').addEventListener('click', () => { lghR = Math.max(0, (league.hist || []).length - 1); renderLgHist(); showMenu('lghist'); focusIdx.lghist = 0; renderFocus(); });
$('lghback').addEventListener('click', () => showLeague());
$('lghprev').addEventListener('click', () => { lghR = Math.max(0, lghR - 1); renderLgHist(); });
$('lghnext').addEventListener('click', () => { lghR = Math.min((league.hist || []).length - 1, lghR + 1); renderLgHist(); });
let lghTeam = null;
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.lghtb'); if (!b || !league) return; const keys = Object.keys(league.table), i = Math.max(0, keys.indexOf(lghTeam || league.me)); lghTeam = keys[(i + Number(b.dataset.d) + keys.length) % keys.length]; const f = focusIdx.lghist; renderLgHist(); focusIdx.lghist = f; renderFocus(); });
const ST_L = L => LG.statsOf(LG.upgrade(L));
function renderLgHist() {
  const L = league, H = L.hist || [], nT = Object.keys(L.table).length, cv = $('lghchart'), c = cv.getContext('2d'), W = cv.width, Hh = cv.height, mx = 26, my = 12;
  c.clearRect(0, 0, W, Hh); c.font = '10px Arial'; c.fillStyle = 'rgba(255,255,255,.55)'; c.strokeStyle = 'rgba(255,255,255,.12)';
  for (const p of [1, Math.ceil(nT / 2), nT]) { const y = my + (p - 1) / Math.max(1, nT - 1) * (Hh - 2 * my); c.beginPath(); c.moveTo(mx, y); c.lineTo(W - 8, y); c.stroke(); c.fillText(p + '°', 4, y + 3); }
  const N = L.rounds.length, X = r => mx + (r - 1) / Math.max(1, N - 1) * (W - mx - 12), Yp = p => my + (p - 1) / Math.max(1, nT - 1) * (Hh - 2 * my);
  if (H.length) { c.strokeStyle = '#ffe94a'; c.lineWidth = 2; c.beginPath(); H.forEach((h, i) => { const x = X(h.r), y = Yp(h.pos); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
    H.forEach((h, i) => { c.fillStyle = i === lghR ? '#fff' : '#ffe94a'; c.beginPath(); c.arc(X(h.r), Yp(h.pos), i === lghR ? 4 : 2.5, 0, Math.PI * 2); c.fill(); }); }
  else { c.fillStyle = 'rgba(255,255,255,.6)'; c.fillText(I18N.T('Nessuna giornata giocata'), mx + 10, Hh / 2); }
  const h = H[lghR]; $('lghrt').textContent = h ? `GIORNATA ${h.r} · ${h.pos}° · ${h.pts} PT` : '';
  const scs = (r, k) => (r.sc || []).filter(x => x[0] === k).map(x => x[1]).join(', ');
  $('lghres').innerHTML = h ? h.res.map(r => `<div class="${r.h === L.me || r.a === L.me ? 'me' : ''}">${tName(r.h)} ${r.gh} - ${r.ga} ${tName(r.a)}${(r.sc || []).length ? `<small>${[scs(r, r.h), scs(r, r.a)].filter(Boolean).join(' · ')}</small>` : ''}</div>`).join('') : '';
  $('lghrk').innerHTML = ST.html(ST_L(L), { mine: id => id.startsWith(L.me + '|'), shirt: shirtOf, name: tName, title: 'Classifiche dei giocatori' }); // v153
  const keys = Object.keys(L.table), K = keys.includes(lghTeam) ? lghTeam : L.me; // v117: pagelle e medie di tutte le squadre
  const T = teamByKey(K), pool = T.players.concat((L.youth && L.youth[K]) || []), ps = L.ps[K] || {};
  const rows = pool.map(p => ({ p, s: ps[p.name] || {} })).filter(o => o.s.ap).sort((a, b) => ((b.s.nv ? b.s.vt / b.s.nv : 0) - (a.s.nv ? a.s.vt / a.s.nv : 0)));
  const f1 = v => v.toFixed(2).replace('.', ',');
  $('lghpl').innerHTML = `<div class="sect"><button class="nav lghtb" data-d="-1">◀</button> ${T.name}${K === L.me ? ' · i tuoi giocatori' : ''} <button class="nav lghtb" data-d="1">▶</button></div><table><tr><th>Giocatore</th><th title="media voto">MV</th><th title="presenze">Pr</th><th>Gol</th><th title="assist">As</th><th title="ammonizioni">Amm</th><th title="portieri: gol subiti">GS</th><th title="porta inviolata / partite senza gol subiti (portieri e difensori)">Inv</th></tr>` +
    rows.map(({ p, s }) => `<tr><td>${p.name}${p.primavera ? ' <span class="yt">PRIM.</span>' : ''} <small style="opacity:.6">${roleTxt(p)}</small></td><td>${s.nv ? f1(s.vt / s.nv) : '-'}</td><td>${s.ap || 0}</td><td>${s.g || 0}</td><td>${s.as || 0}</td><td>${s.yt || 0}</td><td>${p.role === 'GK' ? (s.gs || 0) : ''}</td><td>${p.role === 'GK' || p.role === 'DF' ? (s.cs || 0) : ''}</td></tr>`).join('') + '</table>';
}
function leagueBadge(p) { // condizione e forma accanto al nome nella formazione
  if (!league || !LU || !LU.league) return '';
  const s = league.ps[league.me][p.name] || { c: 1, f: 0 }, c = Math.round(s.c * 100), col = c > 80 ? '#6fe36f' : c > 60 ? '#ffd23a' : '#ff5040';
  return `<span class="cf"><span style="color:${col}">${c}%</span>${s.streak >= 2 ? ` <span title="partite di fila">×${s.streak}</span>` : ''} ${LG.formArrow(s.f)}${s.inj > 0 ? ' ✚' + s.inj : ''}${s.ach && !(s.inj > 0) ? ' <span title="acciaccato">🩹</span>' : ''}${s.sus > 0 ? ' 🟥' + s.sus : ''}</span>`;
}
// all'inizio della partita: condizione e forma entrano nel gioco
function applyLeagueToGame() {
  if (!match.league || !league || !game) return;
  game.cfg.fatigue = true;
  for (const p of game.players) {
    const k = p.team === 0 ? league.me : match.t1, s = league.ps[k] && league.ps[k][p.name]; if (!s) continue;
    p.en = Math.max(0.2, s.c); { const q = teamByKey(k).players.find(x => x.name === p.name); p.risk = q && q.age ? AGE.risk(q, s) : 1; } // v155
    if (s.f) for (const key in p.sk) if (p.role !== 'GK') p.sk[key] = Math.max(0, Math.min(7, p.sk[key] + (s.f > 0 ? 1 : -1) * (Math.abs(s.f) >= 2 ? 1 : (Math.random() < 0.5 ? 1 : 0))));
  }
  for (let t = 0; t < 2; t++) for (const b of game.bench[t] || []) { const s = league.ps[t === 0 ? league.me : match.t1] && league.ps[t === 0 ? league.me : match.t1][b.name]; if (s) { b.en = Math.max(0.2, s.c); const q = teamByKey(t === 0 ? league.me : match.t1).players.find(x => x.name === b.name); b.risk = q && q.age ? AGE.risk(q, s) : 1; } }
  lgPlaying = { goals: [], cards: {}, inj: {}, act: {} };
}
function leagueEvent(e) {
  if (!lgPlaying || !match.league) return;
  const keyOf = t => t === 0 ? league.me : match.t1;
  if (e.type === 'goal') { const p = game.players[e.by]; if (p && p.team === e.team) lgPlaying.goals.push({ team: keyOf(p.team), name: p.name }); }
  { // v100: cosa fa in partita ogni giocatore (serve alla crescita dei ragazzi della Primavera)
    const id = e.type === 'kickInfo' ? e.id : (e.type === 'headerBy' || e.type === 'tackleWon') ? e.id : null, p = id != null ? game.players[id] : null;
    if (p && p.team === 0) { const a = lgPlaying.act[p.name] || (lgPlaying.act[p.name] = { sho: 0, pas: 0, tac: 0, hea: 0 });
      if (e.type === 'headerBy') a.hea++; else if (e.type === 'tackleWon') a.tac++; else if (e.kind === 'pass' || e.kind === 'cross') a.pas++;
      else if (e.kind === 'shot') a.sho++; } }
  if (e.type === 'card') { const p = game.players[e.player]; if (p) { const c = lgPlaying.cards[p.name] || (lgPlaying.cards[p.name] = { y: 0, r: 0 }); if (e.card === 'yellow') c.y++; else c.r = e.second ? 1 : 1 + (Math.random() < 0.4 ? 1 : 0); } }
  if (e.type === 'injury') { const p = game.players[e.player]; if (p) lgPlaying.inj[p.name] = e.grave ? 3 + Math.floor(Math.random() * 2) : 1 + Math.floor(Math.random() * 2); if (p && (p.risk || 1) >= 1.6 && Math.random() < 0.5) lgPlaying.inj[p.name]++; /* v155 */ }
}
function lgPlayers() { // chi ha giocato: stanchezza, infortuni, cartellini
  const players = [];
  for (const p of game.players) { const c = lgPlaying.cards[p.name] || {}; players.push({ team: p.team === 0 ? league.me : match.t1, name: p.name, en: p.en ?? 1, sub: !!p.subIn, cIn: p.cIn, inj: lgPlaying.inj[p.name] || 0, red: c.r || 0, yel: c.r ? 0 : (c.y || 0) }); }
  for (const L0 of game.outList || []) players.push({ team: L0.team === 0 ? league.me : match.t1, name: L0.name, en: L0.en ?? 0.6, inj: lgPlaying.inj[L0.name] || L0.inj || 0, red: (lgPlaying.cards[L0.name] || {}).r || 0, yel: (lgPlaying.cards[L0.name] || {}).y || 0 });
  return players;
}
$('stleague').addEventListener('click', () => {
  if (match && match.car && game && carUI.C) { careerDone(); return; } // v132
  if (!league || !game || !lgPlaying) return;
  const players = lgPlayers();
  const ratings = S.ratings(game).map(r => ({ ...r, team: r.team === 0 ? league.me : match.t1 }));
  LG.finishRound(league, TEAMS, { gf: game.score[0], ga: game.score[1], goals: lgPlaying.goals, players, ratings });
  // v100: i ragazzi della Primavera che hanno giocato fanno esperienza e a volte migliorano
  const ups = [];
  for (const y of (league.youth && league.youth[league.me]) || []) {
    const pl = players.find(q => q.team === league.me && q.name === y.name); if (!pl) continue;
    const share = pl.sub ? 0.5 : game.outList && game.outList.some(o => o.name === y.name) ? 0.6 : 1, goals = lgPlaying.goals.filter(g => g.team === league.me && g.name === y.name).length;
    const up = Y.grow(y, share, goals, lgPlaying.act[y.name]); if (up.length) ups.push(`${y.name.toUpperCase()} (PRIMAVERA) MIGLIORA: ${up.map(k => SK_IT[k] + ' ↑').join(', ')}`);
  }
  { // v110: lo scout segnala un ragazzo della Primavera da tenere d'occhio (se e' migliorato, o ogni tre giornate il piu' promettente)
    const Yl = (league.youth && league.youth[league.me]) || [], rank = y => (y.pre ? 100 : 0) + (y.talent === 'g' ? 3 : y.talent === 'p' ? 2 : 1) * 10 + (y.grown ? y.grown.length : 0) + S.SKILLS.reduce((a, k) => a + (y.sk[k] || 0), 0) / 10;
    const grew = Yl.filter(y => ups.some(u => u.startsWith(y.name.toUpperCase()))), pick = (grew.length ? grew : (league.round % 3 === 0 ? Yl : [])).slice().sort((a, b) => rank(b) - rank(a))[0];
    if (pick && !(league.scout && league.scout.name === pick.name && league.round - league.scout.round < 3)) league.scout = { name: pick.name, round: league.round, why: grew.includes(pick) ? 'è migliorato' : pick.pre ? 'è un predestinato: ' + Y.PRE[pick.pre].t : Y.talentStars(pick) ? 'ha talento ' + Y.talentStars(pick) : 'sta crescendo' }; }
  LG.save(league);
  lgPlaying = null; match.league = false; started = false; showLeague();
  if (ups.length) message(ups.join(' · '), 4);
});
// ---------- v76: coppa a 4 squadre: semifinali e finale ----------
let cup = null;
function startCup(me, sel) { // v101: le semifinali con le 4 squadre scelte (prima si pescava tra tutte le squadre e spesso tu non c'eri)
  const pool = teamsOf(teamByKey(me).league).map(t => t.key).filter(k => !(sel || []).includes(k) && k !== me) /* v103: coppa dentro la stessa raccolta */.sort(() => Math.random() - 0.5);
  const chosen = [...new Set([me, ...(sel || [])])].slice(0, 4); while (chosen.length < 4) chosen.push(pool.shift()); // v101: le squadre mancanti le pesca il gioco
  const ks = chosen.sort(() => Math.random() - 0.5);
  const T = teamByKey(me);
  cup = { me, semis: [{ a: ks[0], b: ks[1] }, { a: ks[2], b: ks[3] }], final: null, champ: null, squad: withYouth(T.players.map(p => ({ ...p, sk: { ...p.sk } })), me), tactic: T.tactic, inj: {} };
  showCup();
}
const tRating = k => teamByKey(k).rating;
function simMatch(m) { // le partite senza di te: risultato verosimile in base alla forza delle squadre
  const ra = tRating(m.a), rb = tRating(m.b), poi = l => { let n = 0, p = Math.exp(-l), s = p, u = Math.random(); while (u > s && n < 9) { n++; p *= l / n; s += p; } return n; };
  m.ga = poi(1.35 * Math.pow(ra / rb, 1.1)); m.gb = poi(1.35 * Math.pow(rb / ra, 1.1));
  if (m.ga === m.gb) { m.pa = 3 + Math.floor(Math.random() * 3); m.pb = m.pa + (Math.random() < ra / (ra + rb) ? -1 : 1); if (m.pb < 0) m.pb = 0; }
  m.w = m.ga > m.gb || (m.ga === m.gb && m.pa > m.pb) ? m.a : m.b;
}
function cupNext() { // la prossima partita da giocare: la tua, o null
  const ms = cup.final ? [cup.final] : cup.semis;
  for (const m of ms) if (m.w == null && !(m.a === cup.me || m.b === cup.me)) simMatch(m);
  if (!cup.final && cup.semis.every(m => m.w)) cup.final = { a: cup.semis[0].w, b: cup.semis[1].w };
  const cur = cup.final || null;
  if (cur && cur.w == null && !(cur.a === cup.me || cur.b === cup.me)) { simMatch(cur); }
  if (cup.final && cup.final.w) cup.champ = cup.final.w;
  const mine = [...cup.semis, cup.final].find(m => m && m.w == null && (m.a === cup.me || m.b === cup.me));
  return mine || null;
}
function cupBox(m, title) {
  if (!m) return `<div class="cupm"><div class="x">${title}</div><div class="r"><span>?</span></div><div class="r"><span>?</span></div></div>`;
  const row = (k, g, p) => `<div class="r"><span class="${m.w === k ? 'w' : ''} ${k === cup.me ? 'me' : ''}">${teamByKey(k).name}</span><span class="${m.w === k ? 'w' : ''}">${m.w ? g : ''}${m.pa != null && m.w ? ` (${p})` : ''}</span></div>`;
  return `<div class="cupm"><div class="x">${title}${m.pa != null && m.w ? ' · d.c.r.' : ''}</div>${row(m.a, m.ga, m.pa)}${row(m.b, m.gb, m.pb)}</div>`;
}
function showCup() {
  const mine = cupNext();
  $('cupbr').innerHTML = `<div class="cupcol">${cupBox(cup.semis[0], 'SEMIFINALE 1')}${cupBox(cup.semis[1], 'SEMIFINALE 2')}</div>
    <div class="cupcol">${cupBox(cup.final, 'FINALE')}</div>
    <div class="cupchamp">${cup.champ ? `<div class="cup">🏆</div>${teamByKey(cup.champ).name}<br>${cup.champ === cup.me ? 'CAMPIONI!' : 'vince la coppa'}` : '<div class="cup" style="opacity:.3">🏆</div>'}</div>`;
  const out = !mine && !cup.champ;
  $('cupmsg').textContent = cup.champ ? (cup.champ === cup.me ? 'Hai vinto la Coppa Super Peppe!' : 'Coppa finita') : mine ? `Prossima partita: ${teamByKey(mine.a).name} - ${teamByKey(mine.b).name} · in caso di pareggio supplementari e rigori` : out ? 'Sei stato eliminato' : '';
  $('cupgo').textContent = cup.champ ? 'NUOVA COPPA' : mine ? 'GIOCA' : 'AVANTI'; $('cuptrain').style.display = !cup.champ && mine ? '' : 'none'; /* v125 */
  showMenu('cupview'); const it = navItems(); focusIdx.cupview = Math.max(0, it.indexOf($('cupgo'))); renderFocus();
}
$('cupgo').addEventListener('click', () => {
  if (!cup) return;
  if (cup.champ) { openTeamSel('cup'); return; }
  const mine = cupNext();
  if (!mine) { showCup(); return; }
  const me = cup.me, opp = mine.a === me ? mine.b : mine.a;
  cup.next = { mine, opp }; LU = cup; openLineup();
});
// ---------- v76: formazione prima della partita di coppa (modulo, titolari, infortunati) ----------
const TAC_KEYS = ['442', '541', '451', '532', '352', '433', '424', '343', 'Sweep', '523', 'Attack', 'Defend'].filter(k => S.TACTICS[k]); // v86: l'ordine di SWOS
let luPick = -1;
const SLOT_ROLE = i => i === 0 ? 'POR' : '';
// v100: Primavera: 5 ragazzi per squadra. In campionato sono quelli salvati (che crescono); altrove sempre gli stessi per squadra
const youthCache = {};
function youthOf(key) { return youthCache[key] || (youthCache[key] = Y.makeYouth(teamByKey(key))); }
const SK_IT = { spd: 'VELOCITA\'', ctl: 'CONTROLLO', pas: 'PASSAGGIO', sho: 'TIRO', fin: 'FINALIZZAZIONE', pow: 'POTENZA', tac: 'CONTRASTO', hea: 'TESTA' };
const withYouth = (squad, key, src) => { if (teamByKey(key).league === 'NZ2526F') return squad; /* v131: la nazionale non ha la Primavera */ const have = new Set(squad.map(p => p.name)); return squad.concat((src || youthOf(key)).filter(p => !have.has(p.name)).map(p => ({ ...p, sk: { ...p.sk } }))); };
let LU = null;   // v77: formazione per la coppa e per l'amichevole
// v109: rigorista e tiratore di punizioni scelti, ricordati per squadra
function spSave(team, k, name) { settings.spk = settings.spk || {}; const o = settings.spk[team] = settings.spk[team] || {}; o[k] = name || null; saveSettings(); }
const spOf = team => (settings.spk && settings.spk[team]) || {};
let luSP = null;
function openLineup() {
  luPick = -1; luSP = null; { const o = spOf(teamByKey(LU.me).name); LU.pk = o.pk || null; LU.fk = o.fk || null; }
  if (LU.league) $('lutitle').textContent = `FORMAZIONE · ${teamByKey(LU.me).name} - ${teamByKey(LU.opp).name} · ${LU.car && carUI.C ? carUI.C.cur.comp + ' · ' + carUI.C.cur.name : `${compName(league.comp || teamByKey(league.me).league)}, GIORNATA ${league.round + 1}`}`;
  else if (LU.friendly) $('lutitle').textContent = `FORMAZIONE · ${teamByKey(LU.me).name} - ${teamByKey(LU.opp).name} · AMICHEVOLE`;
  else { const { mine, opp } = cup.next; $('lutitle').textContent = `FORMAZIONE · ${teamByKey(cup.me).name} - ${teamByKey(opp).name}${cup.final === mine ? ' · FINALE' : ' · SEMIFINALE'}`; }
  luShow = LU.squad.slice(1, 11).reduce((b, p, i) => (p.price || 0) > (LU.squad[b].price || 0) ? i + 1 : b, 1); showMenu('lineup'); luRender(); $('lulist').scrollTop = 0; focusIdx.lineup = Math.max(0, navItems().indexOf($('lugo'))); renderFocus();
}
// v176: elenco per avanzamento in campo: portiere, centrali, terzini, centrocampisti, ali, attaccanti; in ogni gruppo da sinistra a destra
function fieldOrder(shape) { const D = shape.filter(q => zoneOf(q) === 'DF').length, grp = q => { const z = zoneOf(q), w = Math.abs(q.x - 0.5) > 0.25; return z === 'DF' ? (w && D > 3 ? 1 : 0) : w ? 3 : z === 'MF' ? 2 : 4; };
  return [0, ...shape.map((q, i) => ({ i: i + 1, g: S.C5 ? q.y : grp(q), x: q.x })).sort((a, b) => a.g - b.g || a.x - b.x || a.i - b.i).map(o => o.i)]; }
const POS_ORD = ['GK', 'D', 'LB', 'RB', 'M', 'LW', 'RW', 'A'], posOrd = p => { const i = POS_ORD.indexOf(p.pos); return i >= 0 ? i : { GK: 0, DF: 1, MF: 4, FW: 7 }[p.role]; };
const zoneOf = q => q.y < (Math.abs(q.x - 0.5) > 0.25 ? 0.38 : 0.31) ? 'DF' : q.y < 0.62 ? 'MF' : 'FW'; // v176: il mediano davanti alla difesa (4-4-2, 3-4-3...) e' un centrocampista
// v127: toccando un giocatore la lista resta dov'e': niente scorrimento alla voce selezionata dopo un tocco, e la selezione va su cio' che si e' toccato
document.addEventListener('click', e => { if (!e.isTrusted || !menuName || !e.target.closest) return; const el = e.target.closest('.nav'); if (!el) return; const k = navItems().indexOf(el); if (k >= 0) { focusIdx[menuName] = k; ptrNavT = performance.now(); ptrNavM = menuName; } }, true);
function keepScroll(root, fn) { const L = [...root.querySelectorAll('*')].filter(e => e.scrollTop > 0).map(e => [e, e.scrollTop]); if (root.scrollTop > 0) L.push([root, root.scrollTop]); fn(); for (const [e, y] of L) if (e.scrollTop !== y) e.scrollTop = y; }
const LUD = []; let LUK = 1; // v177: si tocca anche il campetto
$('lupitch').addEventListener('click', e => { const r = $('lupitch').getBoundingClientRect(), x = (e.clientX - r.left) / LUK, y = (e.clientY - r.top) / LUK; let b = null, bd = 22; for (const q of LUD) { const d = Math.hypot(q[0] - x, q[1] + 3 - y); if (d < bd) { bd = d; b = q; } } if (!b) return; const k = navItems().indexOf(document.querySelector(`#lineup .lrow[data-i="${b[2]}"]`)); if (k >= 0) { focusIdx.lineup = k; ptrNavT = performance.now(); ptrNavM = 'lineup'; } luTap(b[2]); });
let luSz = ''; new ResizeObserver(() => { const r = $('lupitch').getBoundingClientRect(), k = Math.round(r.width) + 'x' + Math.round(r.height); if (k === luSz || menuName !== 'lineup' || r.width < 40) return; luSz = k; const f = focusIdx.lineup; luRender(); focusIdx.lineup = f; renderFocus(); }).observe($('lupitch')); // il campetto si ridisegna quando cambia spazio
function luRender() { keepScroll($('lineup'), luRender0); }
function luRender0() { // v81: tutti i moduli a vista e il campetto con i giocatori al loro posto, come in SWOS
  if (S.C5 && !S.C5_TACTICS[LU.c5tac]) LU.c5tac = Object.keys(S.C5_TACTICS)[0];
  if (!S.TACTICS[LU.tactic]) LU.tactic = S.TACTICS[teamByKey(LU.me).tactic] ? teamByKey(LU.me).tactic : '442'; // v164: tattica tua eliminata nel frattempo
  const shape = S.C5 ? S.C5_TACTICS[LU.c5tac].map(q => ({ x: (q[0] + 1) / 2, y: q[1] * 0.95 })) : S.tacticShape(LU.tactic); // v118: moduli del calcio a 5
  const slotRole = i => i === 0 ? 'GK' : S.C5 ? null : i < 11 ? zoneOf(shape[i - 1]) : null;
  $('lutacs').innerHTML = S.C5 ? Object.keys(S.C5_TACTICS).map(k => `<button class="nav tacb${k === LU.c5tac ? ' sel' : ''}" data-k="${k}">${k.toUpperCase()}</button>`).join('')
    : [...TAC_KEYS, ...tacMine()].map(k => `<button class="nav tacb${k === LU.tactic ? ' sel' : ''}${S.TACTICS[k].mine ? ' mine keepcase' : ''}" data-k="${k}">${S.TACTICS[k].name}</button>`).join('');
  { const XI = LU.squad.slice(1, 11), best = XI.slice().sort((a, b) => (b.sk.sho || 0) - (a.sk.sho || 0))[0], lab = (k, L) => { const p = LU[k] && XI.find(q => q.name === LU[k]);
      return `<button class="nav spb${luSP === k ? ' sel' : ''}" data-k="${k}">${L}: ${p ? `${p.name.toUpperCase()} <b>T${p.sk.sho}</b>` : `AUTO${best ? ` (${best.name.toUpperCase()} T${best.sk.sho})` : ''}`}</button>`; };
    $('lusp').innerHTML = lab('pk', 'RIGORISTA') + lab('fk', 'PUNIZIONI'); } // v109: calci piazzati (v110: sotto il campetto)
  document.querySelectorAll('.tacb').forEach(b => b.addEventListener('click', () => { if (S.C5) LU.c5tac = b.dataset.k; else LU.tactic = b.dataset.k; const f = focusIdx.lineup; luRender(); focusIdx.lineup = f; renderFocus(); }));
  document.querySelectorAll('.spb').forEach(b => b.addEventListener('click', () => { luSP = luSP === b.dataset.k ? null : b.dataset.k; luPick = -1; const f = focusIdx.lineup; luRender(); focusIdx.lineup = f; renderFocus(); }));
  $('lineup').classList.toggle('spmode', !!luSP);
  const row = (p, i) => { const inj = !!LU.inj[p.name], s = p.sk, sr = slotRole(i), oop = sr && sr !== p.role;
    return `<button class="nav lrow${inj ? ' inj' : ''}${luPick === i ? ' pick' : ''}" data-i="${i}"><span class="n">${p.num}</span><span class="rl">${S.C5 && i < 5 ? (i === 0 ? 'POR' : ({ CENTRALE: 'CEN', 'LATERALE SX': 'LAT', 'LATERALE DX': 'LAT', PIVOT: 'PIV' })[S.C5_ROLES[LU.c5tac][i - 1]]) : sr && sr !== p.role ? ROLE_IT[sr] : roleTxt(p)}</span><img class="face" src="${faceIcon(p, teamByKey(LU.me).name)}" alt=""><span class="nm">${isTagged(teamByKey(LU.me).name, p.name) ? '<span class="tagm">◆</span>' : ''}${p.name}${LU.pk === p.name ? '<i class="spt">RIG</i>' : ''}${LU.fk === p.name ? '<i class="spt">PUN</i>' : ''}${p.pre ? ' ⭐' : ''}${p.primavera ? `<span class="yt">PRIM.${Y.talentStars(p) ? ' ' + Y.talentStars(p) : ''}</span>${p.grown && p.grown.length ? `<span class="up">${SK_IT[p.grown[0]].slice(0, 4)} ↑</span>` : ''}` : ''}${oop ? `<span class="oop" title="fuori ruolo: e' un ${roleTxt(p)}">! ${roleTxt(p)}</span>` : ''}${inj ? ` <span class="ij">✚ ${LU.inj[p.name] === 1 ? '' : LU.inj[p.name]}</span>` : ''}</span><span class="sk">${p.role === 'GK' ? `<b class="pkr">R${S.pkRate(p)}</b>` : luSP ? `<b class="bigt">T${s.sho}</b>` : `V${s.spd} C${s.ctl} P${s.pas} T${s.sho}`}</span>${leagueBadge(p)}</button>`; };
  const NSU = S.C5 ? 5 : 11, NBU = S.C5 ? 7 : 5, byPos = (a, b) => LU.squad.slice(a, b).map((p, i) => [p, i + a]).sort((x, y) => posOrd(x[0]) - posOrd(y[0]) || x[1] - y[1]).map(([p, i]) => row(p, i)).join(''); // v117: calcio a 5: 5 titolari e 7 in panchina
  { const ok = !S.C5 && !LU.c5 && (LU.friendly || LU.league ? LU.opp : cup && cup.next && cup.next.opp), O = ok && teamByKey(ok), tk = O && (S.TACTICS[O.tactic] ? O.tactic : '442'); // v127: modulo dell'avversario
    $('luopp').style.display = O ? '' : 'none'; $('luopp').innerHTML = O ? `Guarda la formazione avversaria <small>${O.name} · ${S.TACTICS[tk].name}</small>` : ''; } // v167: pulsante
  $('lustart').innerHTML = '<div class="cap">TITOLARI</div>' + fieldOrder(shape).map(i => row(LU.squad[i], i)).join('');
  $('lubench').innerHTML = '<div class="cap">PANCHINA</div>' + byPos(NSU, NSU + NBU);
  $('luyouth').innerHTML = '<div class="cap">PRIMAVERA E FUORI ROSA</div>' + byPos(NSU + NBU);
  document.querySelectorAll('.lrow').forEach(b => { b.addEventListener('click', () => { if (holdUsed) { holdUsed = false; return; } luTap(+b.dataset.i); });
    b.addEventListener('pointerdown', () => { holdUsed = false; holdOk = { i: +b.dataset.i, t0: performance.now() / 1000, ptr: true }; }); /* v107: il clic dopo una marcatura non va piu' a vuoto */ b.addEventListener('pointerup', () => { holdOk = null; }); b.addEventListener('pointerleave', () => { holdOk = null; }); });
  // campetto: la tua porta in basso, si attacca verso l'alto
  LUD.length = 0; const cv = $('lupitch'), R0 = cv.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1), fit = R0.width > 40 && R0.height > 40; LUK = fit ? Math.max(1, Math.min(R0.width / 220, R0.height / 190)) : 1; // v177: il campetto prende lo spazio che c'e'
  if (fit) { cv.width = R0.width * dpr; cv.height = R0.height * dpr; cv.getContext('2d').setTransform(dpr * LUK, 0, 0, dpr * LUK, 0, 0); } else { cv.width = 220; cv.height = 300; }
  const c = cv.getContext('2d'), Wc = fit ? R0.width / LUK : 220, Hc = fit ? R0.height / LUK : 300, mx = 14, my = 14, pw = Wc - 2 * mx, ph = Hc - 2 * my;
  c.fillStyle = '#2f7a2a'; c.fillRect(0, 0, Wc, Hc);
  for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#2a7026' : '#338430'; c.fillRect(mx, my + k * ph / 8, pw, ph / 8); }
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.5; c.strokeRect(mx, my, pw, ph); c.beginPath(); c.moveTo(mx, my + ph / 2); c.lineTo(mx + pw, my + ph / 2); c.stroke();
  c.beginPath(); c.arc(mx + pw / 2, my + ph / 2, pw * 0.13, 0, Math.PI * 2); c.stroke();
  if (S.C5) { c.fillStyle = 'rgba(43,98,168,.55)'; c.fillRect(mx, my, pw, ph); for (const s of [0, 1]) { const y = s ? my + ph : my; c.beginPath(); c.arc(mx + pw / 2, y, pw * 0.28, s ? Math.PI : 0, s ? 2 * Math.PI : Math.PI); c.stroke(); } } // v118: campetto del calcio a 5
  else   for (const s of [0, 1]) { const y = s ? my + ph : my, d = s ? -1 : 1; c.strokeRect(mx + pw * 0.2, y, pw * 0.6, d * ph * 0.16); c.strokeRect(mx + pw * 0.37, y, pw * 0.26, d * ph * 0.055); }
  const T = teamByKey(LU.me), k0 = T.home;
  const dot = (x, y, p, i) => { const oop = !S.C5 && slotRole(i) !== p.role, inj = !!LU.inj[p.name];
    c.fillStyle = i === 0 ? '#e8d23a' : hexCss(k0.stripes != null && lumC(k0.shirt) < 60 ? k0.stripes : k0.shirt);
    LUD.push([x, y, i]); c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.fill(); c.lineWidth = luPick === i ? 3 : 1.5; c.strokeStyle = luPick === i ? '#ffe94a' : oop ? '#ff3030' : '#000'; c.stroke();
    c.fillStyle = lumC(i === 0 ? 0xe8d23a : (k0.stripes != null && lumC(k0.shirt) < 60 ? k0.stripes : k0.shirt)) > 140 ? '#000' : '#fff'; c.font = 'bold 9px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.num, x, y + 0.5);
    c.font = '8px Arial'; c.fillStyle = oop ? '#ff8080' : '#fff'; c.fillText(p.name.split(' ').pop().slice(0, 9) + (inj ? '✚' : ''), x, y + 15); };
  dot(mx + pw / 2, my + ph - 10, LU.squad[0], 0);
  shape.forEach((q, k) => dot(mx + q.x * pw, my + ph - 18 - q.y * (ph - 30), LU.squad[k + 1], k + 1));
}
// v167: formazione avversaria: gli undici titolari e come sono schierati
function openOpp() {
  const k = LU.friendly || LU.league ? LU.opp : cup && cup.next && cup.next.opp, O = k && teamByKey(k); if (!O) return;
  const tk = S.TACTICS[O.tactic] ? O.tactic : '442', XI = (LU.league && league ? LG.cpuEleven(league, O) : O.players).slice(0, 11), shape = S.tacticShape(tk), H = O.home, c1 = H.stripes != null && lumC(H.shirt) < 60 ? H.stripes : H.shirt;
  $('optitle').textContent = `${O.name} · ${S.TACTICS[tk].name}`;
  $('oplist').innerHTML = fieldOrder(shape).map(i => XI[i]).filter(Boolean).map(p => `<div class="oprow"><b>${p.num}</b><i>${roleTxt(p)}</i><img class="face" src="${faceIcon(p, O.name)}" alt=""><span>${p.name}</span><em>${p.price ?? ''}</em></div>`).join('') + '<div class="small">Il numero a destra è il valore del giocatore.</div>';
  showMenu('oppview'); focusIdx.oppview = 0; renderFocus();
  const cv = $('oppitch'), r = cv.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1), W0 = r.width, H0 = r.height; cv.width = W0 * d; cv.height = H0 * d; const c = cv.getContext('2d'); c.scale(d, d);
  // attaccano verso il basso: li vedi come li avrai di fronte
  for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#2a7026' : '#338430'; c.fillRect(0, i * H0 / 8, W0, H0 / 8 + 1); }
  const m = 6, w = W0 - 2 * m, h = H0 - 2 * m; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.5; c.strokeRect(m, m, w, h); c.beginPath(); c.moveTo(m, H0 / 2); c.lineTo(W0 - m, H0 / 2); c.moveTo(W0 / 2 + w * 0.13, H0 / 2); c.arc(W0 / 2, H0 / 2, w * 0.13, 0, Math.PI * 2); c.stroke(); c.strokeRect(m + w * 0.2, m, w * 0.6, h * 0.15); c.strokeRect(m + w * 0.2, H0 - m, w * 0.6, -h * 0.15);
  const R0 = Math.max(9, Math.min(13, H0 / 26)), dot = (x, y, p, gk) => { const col = gk ? 0xe8d23a : c1; c.beginPath(); c.arc(x, y, R0, 0, Math.PI * 2); c.fillStyle = hexCss(col); c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#000'; c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `bold ${Math.round(R0)}px Arial`; c.fillStyle = lumC(col) > 140 ? '#000' : '#fff'; c.fillText(p.num, x, y + 0.5); c.font = `${Math.max(9, Math.round(R0 * 0.85))}px Arial`; c.fillStyle = '#fff'; c.fillText(p.name.split(' ').pop().slice(0, 11), x, y + R0 + 7); };
  dot(W0 / 2, m + R0 + 3, XI[0], true); shape.forEach((q, i) => dot(m + R0 + (1 - q.x) * (w - 2 * R0), m + h * 0.12 + q.y * (h * 0.8), XI[i + 1], false));
}
$('luopp').addEventListener('click', openOpp); $('opback').addEventListener('click', () => { showMenu('lineup'); const i = navItems().indexOf($('luopp')); focusIdx.lineup = Math.max(0, i); renderFocus(); });
// v105: tenendo premuto fuoco (o il dito) su un giocatore lo si marca: in campo avra' il rombo con la cornice blu
let holdOk = null, holdUsed = false;
function holdTick() {
  if (!holdOk || holdOk.done || menuName !== 'lineup') return;
  if (performance.now() / 1000 - holdOk.t0 < 0.6) return;
  holdOk.done = true; holdUsed = !!holdOk.ptr; const p = LU.squad[holdOk.i]; if (!p) return;
  const tk = teamByKey(LU.me).name; settings.tags = settings.tags || {}; const L = settings.tags[tk] = settings.tags[tk] || [];
  const k = L.indexOf(p.name); if (k >= 0) L.splice(k, 1); else { L.push(p.name); if (L.length > 4) L.shift(); }
  saveSettings(); luPick = -1; const f = focusIdx.lineup; luRender(); focusIdx.lineup = f; renderFocus();
  message(k >= 0 ? `${p.name.toUpperCase()}: NON PIU' MARCATO` : `${p.name.toUpperCase()} MARCATO ◆`, 1.4);
}
function luTap(i) {
  if (luSP) { const p = LU.squad[i]; if (!p || i === 0 || i > 10 || p.role === 'GK') { message('SCEGLI UN TITOLARE DI MOVIMENTO', 1.4); return; } const k = luSP; LU[k] = LU[k] === p.name ? null : p.name; spSave(teamByKey(LU.me).name, k, LU[k]); luSP = null; const f = focusIdx.lineup; luRender(); focusIdx.lineup = f; renderFocus(); return; } // v109
  if (luPick < 0) luPick = i;
  else { if (luPick !== i) { const q = LU.squad; [q[luPick], q[i]] = [q[i], q[luPick]]; } luPick = -1; }
  const f = focusIdx.lineup; luRender(); focusIdx.lineup = f; renderFocus();
}
$('luback').addEventListener('click', () => { if (LU.c5) { try { sessionStorage.removeItem('spos_c5'); sessionStorage.setItem('spos_tomenu', '1'); } catch (e) {} location.reload(); return; } /* v119: indietro dal calcio a 5 = torna al campo normale */ if (LU.car) carUI.home(); else if (LU.league) showLeague(); else if (LU.friendly) { pitchBackTo = 'teamsel'; openPitchSel(() => openLineup()); } else showCup(); }); // v117: dalla formazione si torna alle condizioni
$('lugo').addEventListener('click', () => {
  if (LU.league) {
    if (LU.squad.slice(0, 11).some(p => LU.inj[p.name])) { message('IN CAMPO C\'E\' UN INFORTUNATO O UNO SQUALIFICATO', 1.8); return; }
    const L = league, T = teamByKey(L.me), O = teamByKey(LU.opp);
    L.squadOrder = LU.squad.map(p => p.name); L.tactic = LU.tactic; LG.save(L);
    const cc = LU.car && carUI.C ? carUI.C.cur : null; if (cc) carEnd();
    match = { t0: L.me, t1: LU.opp, cup: false, league: true, car: cc ? 'COACH' : null, tie: !!(cc && cc.ko), away: !(cc && cc.final) && LG.myFixture(L).h !== L.me, td0: { ...T, tactic: LU.tactic, pk: LU.pk, fk: LU.fk, players: LU.squad.slice(0, 16).map(p => ({ ...p })) }, td1: { ...O, players: LG.cpuEleven(L, O).map(p => ({ ...p, sk: { ...p.sk } })) } };
    const home = LG.myFixture(L).h, ST = cc && cc.final ? ['Olimpico', 'big'] : stadOf(home);
    cup = null; MO = { ...compConditions(leagueMonth(L)), stadium: ST[1], tod: ['day', 'sunset', 'night'][Math.floor(Math.random() * 3)] };
    freshMatch(); applyLeagueToGame(); showPresentation(() => { if (started) { resumeGame(); whistle('short', 0.3); } else startGame(); message(`STADIO ${ST[0].toUpperCase()} · ${tName(L.me)} - ${tName(LU.opp)}`, 3); }, { stadium: ST[0] }); return;
  }
  if (LU.friendly) { const T = teamByKey(LU.me); match = { t0: LU.me, t1: LU.opp, cup: false, ...frOpts(), td0: { ...T, tactic: LU.tactic, c5tac: LU.c5tac, pk: LU.pk, fk: LU.fk, players: LU.squad.slice(0, S.C5 ? 12 : 16).map(p => ({ ...p })) } }; friendlySquad[LU.me] = LU; freshMatch(); if (S.C5) c5Played = true; showPresentation(() => startGame()); return; } // v117: le condizioni si sono gia' scelte prima della formazione
  const { mine, opp } = cup.next, me = cup.me;
  const T = teamByKey(me);
  match = { t0: me, t1: opp, cup: true, away: cup.final !== mine && mine.a !== me, td0: { ...T, tactic: LU.tactic, pk: LU.pk, fk: LU.fk, players: LU.squad.slice(0, 16).map(p => ({ ...p, injured: !!LU.inj[p.name] })) } }; cup.playing = mine; cup.injNow = new Set();
  // condizioni a sorpresa (niente lava: solo amichevoli)
  const ST = cup.final === mine ? ['Olimpico', 'big'] : stadOf(mine.a); // v95: semifinali nello stadio di chi e' in casa, finale all'Olimpico
  MO = { ...compConditions(new Date().getMonth()), stadium: ST[1], stadiumName: ST[0], tod: ['day', 'sunset', 'night'][Math.floor(Math.random() * 3)] };
  freshMatch(); showPresentation(() => { if (started) { resumeGame(); message(`${cup.final === mine ? 'FINALE' : 'SEMIFINALE'} · STADIO ${(MO.stadiumName || '').toUpperCase()}`, 2.6); whistle('short', 0.3); } else startGame(); });
});
$('cupquit').addEventListener('click', () => { cup = null; MO = null; showMenu('menu'); });
// v99: presentazione delle formazioni stile SWOS prima di ogni partita; fuoco per entrare in campo
let presentGo = null;
const ROLE_PR = { GK: 'P', DF: 'D', MF: 'C', FW: 'A' };
const PITCH_IT = { GHIACCIATO: 'ghiacciato · neve', FANGOSO: 'fangoso · pioggia forte', BAGNATO: 'bagnato · pioggia', MORBIDO: 'morbido', NORMALE: 'normale', SECCO: 'secco', DURO: 'duro', LAVA: 'apocalisse', SPAZIO: 'spazio' };
const REF_IT = { INGLESE: "all'inglese", NORMALE: 'normale', SEVERO: 'severo' };
const hexc = c => '#' + (c >>> 0).toString(16).padStart(6, '0').slice(-6);
// v108: ingresso in campo stile TV, dinamico: stadio dall'alto con stemmi e nomi, poi riscaldamento nelle due meta' campo
// (passaggi a coppie, corsette, scatti, gruppetti che parlano, portiere che para i tiri di un compagno) con le formazioni
// in sovrimpressione (prima la casa, poi la trasferta); alla fine corrono ai loro posti. Fuoco = dissolvenza e squadre schierate
let intro = null; const introCam = new THREE.PerspectiveCamera(40, 1, 0.5, 2500);
const IT = { A: 2.5, F0: 3.2, F1: 11.2, F2: 11.6, F3: 19.6, R: 20, END: 24.5 }; // stadio, formazione casa, formazione trasferta, corsa ai posti, fine
function showPresentation(go, info = {}) {
  if (!info.seen && M3 && M3.can() && settings.sprites !== 'swos') { try { const L = presentStars(); if (L.length) { if (typeof menuMusic === 'function') menuMusic(false); document.body.classList.remove('menuenv'); for (const o of OVERLAYS) $(o).classList.remove('show'); menuName = null; M3.present(L, () => showPresentation(go, { ...info, seen: true })); return; } } catch (e) { console.error(e); } } // v177
  try { startIntro(go, info); } catch (e) { console.error(e); introClean(); intro = null; document.body.classList.remove('intro'); showPresentationList(go, info); }
}
function startIntro(go, info) {
  const g = game; if (typeof menuMusic === 'function') menuMusic(false); document.body.classList.remove('menuenv');
  for (const o of OVERLAYS) $(o).classList.remove('show'); menuName = null;
  const ord = t => g.players.filter(p => p.team === t && !p.off).sort((a, b) => (a.role === 'GK' ? -1 : b.role === 'GK' ? 1 : (a.slot ?? 0) - (b.slot ?? 0)));
  const rows = [ord(0), ord(1)], kp = g.players.map(p => ({ x: p.x, z: p.z, fx: p.fx, fz: p.fz }));
  const F = g.fref, kt = g.restart ? g.restart.team : 0, fk = F ? { x: 12, z: -g.teams[kt].attack * 2.5 } : null; // v109: alla fine l'arbitro e' gia' al suo posto per il calcio d'inizio
  const sg = rows.map((r, t) => { const gk = r.find(p => p.role === 'GK') || r[0]; return Math.sign(kp[gk.id].z) || (t ? 1 : -1); });
  const balls = []; for (let i = 0; i < 6; i++) { const b = ballMesh.clone(); b.scale.setScalar(0.69); b.visible = false; scene.add(b); balls.push(b); }
  const kind = window.__introKind ?? Math.floor(Math.random() * 4); let coin = null; // v109: uno dei quattro ingressi, a caso
  if (kind === 2) { coin = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.025, 16), new THREE.MeshLambertMaterial({ color: 0xe0b040, emissive: 0x3a2a00 })); coin.visible = false; scene.add(coin); }
  intro = { t: 0, go, rows, kp, fk, sg, balls, kind, coin, win: Math.random() < 0.5 ? 0 : 1, plan: warmPlan(rows, kp, sg, kind), tC: 1.0, tEnd: IT.END, skip: -1, fire: true, prev: {}, snap: null, gp: {} };
  let box = $('intro'); if (!box) { box = document.createElement('div'); box.id = 'intro'; document.body.appendChild(box); }
  const crest = t => { const k = TEAM_COLORS[t] || {}, a = k.shirt ?? 0xffffff, b2 = k.stripes != null && k.stripes !== a ? k.stripes : k.acc ?? (k.shorts !== a ? k.shorts : 0xffffff); badgeTexture(a, b2); return badgeCv[a + '_' + b2]; };
  const nm = t => (teamByKey(t === 0 ? match.t0 : match.t1) || { name: g.teams[t].name }).name;
  const stad = info.stadium || (MO && MO.stadiumName) || stadOf(match.away ? match.t1 : match.t0)[0] || '';
  const form = t => { // formazione: stemma, nome, modulo, allenatore e campetto con le posizioni
    const T0 = g.teams[t], coach = (teamByKey(t ? match.t1 : match.t0) || {}).coach || '', k = TEAM_COLORS[t] || {}, nc = nameColors(k);
    const shp = S.tacticShape(T0.tactic); // v109: posizioni del modulo (prima quelle del calcio d'inizio, tutte ammassate)
    const dots = rows[t].map(p => { const q0 = p.slot >= 0 && shp[p.slot], u = q0 ? Math.max(0.07, Math.min(0.93, q0.x)) : 0.5, v = q0 ? Math.max(0.1, 1 - q0.y / 0.8) : 1.05;
      const c = p.role === 'GK' ? GK_COLORS[t] : k, fg = lumOf(c.shirt || 0xffffff) > 150 ? '#111' : '#fff', sn = p.name.split(' ').pop().toUpperCase().slice(0, 10);
      return `<div class="ifd" style="left:${(u * 100).toFixed(1)}%;top:${(4 + v * 84).toFixed(1)}%"><i style="background:${hexc(c.shirt || 0xffffff)};color:${fg}">${p.num}</i><s>${sn}</s></div>`; }).join('');
    return `<div class="iform ${t ? 'r' : 'l'}"><div class="ifh"><canvas class="icr" width="72" height="80"></canvas><div><div class="ifn" style="color:${nc.fg};${nameOutline(nc.ol, 2)}">${nm(t)}</div><div class="ifm">${TAC_NAMES[T0.tactic] || T0.tactic || ''}${coach ? ' · ALL. ' + coach.toUpperCase() : ''}</div></div></div><div class="ifp"><div class="ifl"></div>${dots}</div></div>`; };
  box.innerHTML = `<div class="ititle"><canvas class="icr" width="72" height="80"></canvas><div><div class="ivs">${nm(0)} <span>-</span> ${nm(1)}</div><div class="ist">${stad ? 'STADIO ' + stad.toUpperCase() : ''}</div></div><canvas class="icr" width="72" height="80"></canvas></div>
    ${form(0)}${form(1)}<div class="iskip">FUOCO PER SALTARE</div><div class="iblack"></div>`;
  box.querySelectorAll('.ititle .icr').forEach((c, t) => { const cv = crest(t); if (cv) c.getContext('2d').drawImage(cv, 0, 0, 72, 80); });
  box.querySelectorAll('.iform').forEach((f, t) => { const cv = crest(t), c = f.querySelector('.icr'); if (cv && c) c.getContext('2d').drawImage(cv, 0, 0, 72, 80); });
  box.onclick = () => introSkip();
  document.body.classList.add('intro');
}
function introClean() { if (intro && intro.balls) for (const b of intro.balls) scene.remove(b); if (intro && intro.coin) scene.remove(intro.coin); for (const m of [fourth, ...benchFig.flat(), ...benchCoach]) if (m) m.iPrev = null; }
function introSkip() { if (intro && intro.skip < 0) { intro.skip = intro.t; $('intro').classList.add('fading'); } }
function introFinish() {
  const I = intro, g = game; introClean(); intro = null; document.body.classList.remove('intro'); const box = $('intro'); if (box) { box.classList.remove('fading', 'showtitle', 'f0', 'f1'); box.innerHTML = ''; }
  g.players.forEach((p, i) => { const k = I.kp[i]; p.x = k.x; p.z = k.z; p.fx = k.fx; p.fz = k.fz; p.vx = p.vz = 0; p.state = 'run'; });
  if (g.fref && I.fk) { g.fref.x = I.fk.x; g.fref.z = I.fk.z; g.fref.v = 0; g.fref.anim = null; }
  ballMesh.visible = true;
  I.go && I.go();
}
const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
const tri = (t, P) => { const u = ((t % P) + P) % P / P; return u < 0.5 ? u * 2 : 2 - u * 2; }; // 0..1..0
// v109: quattro ingressi diversi, uno a caso: riscaldamento (v108), ultimi consigli, sorteggio, ultima fila
const kfAt = (t, L) => { // posizione lungo una serie di tappe [tempo, x, z, fx, fz]: tra due tappe si va con partenza e arrivo dolci
  if (t <= L[0][0]) return { x: L[0][1], z: L[0][2], fx: L[0][3] ?? 1, fz: L[0][4] ?? 0 };
  for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; if (t <= b[0]) { const k = ease((t - a[0]) / Math.max(1e-3, b[0] - a[0])), dx = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dz);
    if (d > 0.05) return { x: a[1] + dx * k, z: a[2] + dz * k, fx: dx / d, fz: dz / d };
    const fx = (a[3] ?? 1) + ((b[3] ?? a[3] ?? 1) - (a[3] ?? 1)) * k, fz = (a[4] ?? 0) + ((b[4] ?? a[4] ?? 0) - (a[4] ?? 0)) * k; return { x: a[1], z: a[2], fx, fz }; } }
  const e = L[L.length - 1]; return { x: e[1], z: e[2], fx: e[3] ?? 1, fz: e[4] ?? 0 }; };
const greedy = (anc, rest, SP) => { const free = rest.slice(), out = []; SP = SP.slice(0, rest.length); // ognuno nel posto piu' vicino al suo
  while (free.length && out.filter(x => x != null).length < SP.length) { let bd = 1e9, bk = -1, bj = -1; SP.forEach((z, k) => { if (out[k] != null) return; free.forEach((j, jj) => { const d = Math.hypot(anc[j].u - z[0], anc[j].v - z[1]); if (d < bd) { bd = d; bk = k; bj = jj; } }); }); out[bk] = free[bj]; free.splice(bj, 1); }
  return [...out, ...free]; };
function warmPlan(rows, kp, sg, kind) { // chi fa cosa, vicino al proprio posto (cosi' poi la corsa al posto e' breve)
  return rows.map((row, tm) => { const s = sg[tm], anc = row.map(p => ({ u: -kp[p.id].x * s, v: Math.max(3, kp[p.id].z * s) })), n = row.length;
    const P = row.map(() => ({ role: 'jog', cu: 0, cv: 10 })); P[0] = { role: kind === 2 ? 'gk2' : 'gk' }; if (n < 2) return { P, pairs: [], shoot: -1, anc };
    const cl = (x, a, b) => Math.max(a, Math.min(b, x));
    if (kind === 2) { const cap = Math.max(1, Math.floor(n / 2)); P[cap] = { role: 'capt2' }; let k = 0; for (let i = 1; i < n; i++) if (i !== cap) P[i] = { role: 'file', k: k++ }; P[cap].k = k; return { P, pairs: [], shoot: -1, anc, cap }; }
    if (kind === 3) { for (let i = 0; i < n; i++) P[i] = { role: 'row', k: i, ju: cl(anc[i].u, -HW + 6, HW - 6), jv: i === 0 ? HL - 6 : cl(anc[i].v + 4, 6, HL - 8) }; return { P, pairs: [], shoot: -1, anc }; }
    let sh = 1; for (let i = 2; i < n; i++) if (anc[i].v > anc[sh].v) sh = i; P[sh] = { role: 'shoot' };
    const rest0 = []; for (let i = 1; i < n; i++) if (i !== sh) rest0.push(i);
    if (kind === 1) { const C = { u: -8, v: 15 }, rg = k => ({ u: C.u + 4.5 * Math.cos(k * 1.2566 + 0.3), v: C.v + 4.5 * Math.sin(k * 1.2566 + 0.3) });
      const SP = [0, 1, 2, 3, 4].map(k => [rg(k).u, rg(k).v]).concat([[C.u, C.v], [10, 8], [10, 8], [27 * s, 17]]), rest = greedy(anc, rest0, SP);
      const ring = [];
      rest.forEach((i, k) => { if (k < 5) { P[i] = { role: 'ring', j: k, C, R: 4.5 }; ring.push(i); } else if (k === 5) P[i] = { role: 'mid', C };
        else if (k === 6 || k === 7) P[i] = { role: tm === 0 && k === 7 ? 'ctalk' : 'jog', cu: 10, cv: 8, first: k === 6 };
        else if (k === 8) P[i] = { role: tm === 1 ? 'capt' : 'sprint', cu: 27 * s, cv: 8 };
        else P[i] = { role: 'solo', cu: cl(anc[i].u, -HW + 13, HW - 13), cv: cl(anc[i].v, 30, HL - 22) }; });
      return { P, pairs: [], shoot: sh, anc, ring, C }; }
    const rest = greedy(anc, rest0, [[-18.5, 13], [-7.5, 13], [7.5, 19], [18.5, 19], [0, 7], [0, 7], [-27, 17], [21, 28], [23, 28]]);
    const R = ['pass', 'pass', 'pass', 'pass', 'jog', 'jog', 'sprint', 'talk', 'talk'], pairs = [];
    for (let k = 0; k < rest.length; k++) { const i = rest[k], role = R[k] || 'solo', grp = role === 'sprint' || role === 'solo' ? [i] : [rest[k - (k % 2)], rest[k - (k % 2) + 1]].filter(x => x != null);
      const cu = grp.reduce((a2, j) => a2 + anc[j].u, 0) / grp.length, cv = grp.reduce((a2, j) => a2 + anc[j].v, 0) / grp.length;
      const Z = [[-13, 13], [-13, 13], [13, 19], [13, 19], [0, 7], [0, 7], [-27, 8], [22, 28], [22, 28]][k] || [cl(cu, -HW + 13, HW - 13), cl(cv, 30, HL - 22)];
      P[i] = { role: grp.length < 2 && role !== 'sprint' ? 'solo' : role, first: grp[0] === i, cu: Z[0], cv: Z[1], k };
      if (role === 'pass' && grp.length === 2 && grp[0] === i) pairs.push([grp[0], grp[1], pairs.length * 0.8]); }
    return { P, pairs, shoot: sh, anc }; });
}
const coachSpot = t => ({ x: S.BENCH.x + 1.3, z: S.BENCH.z[t] + (t ? -4.6 : 4.6) });
const rowPos = (tm, k) => { const zb = S.BENCH.z[tm], d = Math.sign(zb) || 1; return { x: -HW + 2.4, z: zb + d * (k - 5) * 1.25 }; };
function ringBall(I, tm, t) { const q = I.plan[tm], s = I.sg[tm], ph = tm * 1.3, n = Math.floor((t + ph) / 0.95), c = (t + ph) - n * 0.95, sq = m => ((m * 2 + Math.floor(m / 3)) % 5 + 5) % 5;
  const rp = j => { const a = j * 1.2566 + 0.3; return { u: q.C.u + 4.1 * Math.cos(a), v: q.C.v + 4.1 * Math.sin(a) }; }, A = rp(sq(n)), B = rp(sq(n + 1)), k = Math.min(1, c / 0.55);
  return { u: A.u + (B.u - A.u) * k, v: A.v + (B.v - A.v) * k, x: -(A.u + (B.u - A.u) * k) * s, z: (A.v + (B.v - A.v) * k) * s }; }
const fileTh = (tm, t) => { const T = t + tm * 2.1, st = Math.floor(T / 5) + ease(((T % 5) - 3) / 1.5); return 0.27 * T + 0.22 * st; };
// riscaldamento: dove sta ogni giocatore all'istante t (coordinate della sua meta' campo: u = larghezza, v = distanza dalla meta' campo)
function warmSpot(I, tm, i, n, t) {
  const s = I.sg[tm], ph = tm * 1.7, W = (u, v, fu, fv, x) => ({ x: -u * s, z: v * s, fx: -fu * s, fz: fv * s, ...(x || {}) }), q = I.plan[tm].P[i];
  const jog = (q2, tt) => { const P = 14, sh2 = q2.role === 'solo' ? i : 0, k = tri(tt + ph + sh2, P), u = q2.cu - 8 + 16 * ease(k), dir = ((tt + ph + sh2) % P) < P / 2 ? 1 : -1, off = q2.first ? 0.7 : -0.7; return W(u, q2.cv + off, dir, 0); };
  const sprint = (q2, tt) => { const P = 8, c = (tt + ph) % P, v = c < 2.8 ? ease(c / 2.8) * 18 : c < 3.4 ? 18 : c < 7.4 ? 18 - (c - 3.4) / 4 * 18 : 0; return W(q2.cu, q2.cv + v, 0, c < 3.4 ? 1 : -1); };
  const file = (k, tt) => { const th = fileTh(tm, tt) - k * (2.3 / 12), cu = 0, cv = HL * 0.42, ru = 15, rv = 9; return W(cu + ru * Math.cos(th), cv + rv * Math.sin(th), -ru * Math.sin(th), rv * Math.cos(th)); };
  if (q.role === 'gk') { // portiere: si sposta sulla linea seguendo il tiratore e para
    const c = (t + ph) % 3.6, sd = Math.floor((t + ph) / 3.6) % 2 ? 1 : -1, k = c > 0.7 && c < 1.3 ? ease((c - 0.7) / 0.5) : c >= 1.3 && c < 2.1 ? 1 : c >= 2.1 && c < 2.6 ? 1 - ease((c - 2.1) / 0.5) : 0;
    return W(sd * 1.3 * k, HL - 1.2, 0, -1, { gk: { c, sd, k } }); }
  if (q.role === 'gk2') { const c = (t + tm * 0.9) % 3.2, cyc = Math.floor((t + tm * 0.9) / 3.2), dv = cyc % 3 === 1, sd = cyc % 2 ? 1 : -1, k = dv && c > 2.0 && c < 2.9 ? Math.sin((c - 2.0) / 0.9 * Math.PI) : 0;
    return W(sd * 1.0 * k, HL - 1.5, 0, -1, { gk2: { c, sd, k, cyc } }); }
  if (q.role === 'shoot') { const c = (t + ph) % 3.6, v0 = HL - 15.5, v = c < 0.5 ? v0 + ease(c / 0.5) * 2.2 : c < 1.2 ? v0 + 2.2 - (c - 0.5) / 0.7 * 0.8 : c < 2.6 ? v0 + 1.4 - ease((c - 1.2) / 1.4) * 1.4 : v0;
    return W(0.4, v, 0, 1); }
  if (q.role === 'pass') { const du = 5.5, step = Math.sin((t + i) * 3.1) * 0.35;
    return W(q.cu + (q.first ? -du : du) + step, q.cv + Math.cos((t + i) * 2.3) * 0.3, q.first ? 1 : -1, 0); }
  if (q.role === 'jog' || q.role === 'solo') return jog(q, t);
  if (q.role === 'sprint') return sprint(q, t);
  if (q.role === 'ring') { const a = q.j * 1.2566 + 0.3, sw = Math.sin(t * 2.6 + q.j) * 0.3; return W(q.C.u + (q.R + sw) * Math.cos(a), q.C.v + (q.R + sw) * Math.sin(a), -Math.cos(a), -Math.sin(a)); }
  if (q.role === 'mid') { const b = ringBall(I, tm, t), u = q.C.u + (b.u - q.C.u) * 0.55, v = q.C.v + (b.v - q.C.v) * 0.55, d = Math.hypot(b.u - u, b.v - v) || 1; return W(u, v, (b.u - u) / d, (b.v - v) / d); }
  if (q.role === 'ctalk') { const c = coachSpot(0); if (t < 15) { const j = jog(q, 15), P = kfAt(t, [[0, -HW + 0.9, c.z, -1, 0], [9.4, -HW + 0.9, c.z, -1, 0], [15, j.x, j.z]]); return { ...P, ...(t < 9.4 ? { nod: true } : {}) }; } return jog(q, t); }
  if (q.role === 'capt') { if (t < 9 || t > 19) return sprint(q, t); const a = sprint(q, 9), b = sprint(q, 19), P = kfAt(t, [[9, a.x, a.z], [12, -HW + 1.9, 1.3, -0.6, -0.8], [16, -HW + 1.9, 1.3, -0.6, -0.8], [19, b.x, b.z]]); return { ...P, ...(t > 13 && t < 14.2 ? { shake: true } : {}) }; }
  if (q.role === 'file') return file(q.k, t);
  if (q.role === 'capt2') { if (t > 15) return file(q.k, t); const f = file(q.k, 15), z0 = 1.4 * s, P = kfAt(t, [[2.5, 0, 9 * s, 0, -s], [5.5, 0.4, z0, 0, -s], [10.4, 0.4, z0, 0, -s], [15, f.x, f.z]]); // v112: restano rivolti verso arbitro e moneta (prima si giravano dando le spalle)
    return { ...P, ...((t > 5.8 && t < 6.8) || (t > 9.5 && t < 10.2) ? { shake: true } : {}), ...(t > 8.5 && t < 9.3 ? { look: true } : {}), ...(t > 8.7 && t < 9.3 && tm === I.win ? { point: true } : {}) }; }
  if (q.role === 'row') { const r0 = rowPos(tm, q.k), oA = tt => { const c2 = (tt + q.k * 0.75) % 7.5; return c2 < 1.6 ? 4 * tri(c2, 1.6) : 0; }, c = (t + q.k * 0.75) % 7.5, out = oA(t), r = { x: r0.x + (t < 12 ? 0 : oA(12)), z: r0.z };
    if (t < 12) return { x: r.x + out, z: r.z, fx: c < 0.8 || c >= 1.6 ? 1 : -1, fz: 0, hop: c >= 1.6 };
    const lp = tt => { const w = tt * 1.1 + q.k; return W(q.ju + 2.2 * Math.cos(w), q.jv + 1.5 * Math.sin(w), -Math.sin(w), Math.cos(w)); }, L = lp(t), d = Math.max(2, Math.hypot(L.x - r.x, L.z - r.z) / 6), k = ease((t - 12) / d);
    return k >= 1 ? L : { x: r.x + (L.x - r.x) * k, z: r.z + (L.z - r.z) * k, fx: L.x - r.x, fz: L.z - r.z }; }
  // gruppetto che parla: uno di fronte all'altro, qualche passo
  const o = q.first ? 1 : -1; return W(q.cu + o * 0.9 + Math.sin(t * 0.7 + i) * 0.25, q.cv + Math.sin(t * 0.5) * 0.4, -o, 0, { talk: true });
}
function refSpot(I, t) { // dove sta l'arbitro durante il riscaldamento
  if (I.kind === 1) return kfAt(t, [[0, -6, 1.5, -1, 0], [3, -10, 1.5], [6.5, -HW + 1.0, 0.3, -1, 0], [12.4, -HW + 1.0, 0.3, -1, 0], [12.9, -HW + 1.0, 0.3, 0.6, 0.8], [14.6, -HW + 1.0, 0.3, 0.6, 0.8], [15.2, -HW + 1.0, 0.3, -1, 0], [17, -HW + 1.0, 0.3, -1, 0], [19.6, -5, 1.5, 1, 0]]);
  if (I.kind === 2) return kfAt(t, [[0, -8, 1.5, 1, 0], [2.5, -3, 0.5], [5, -0.7, 0, 1, 0], [9.6, -0.7, 0, 1, 0], [12.5, -8, 1.5], [16, 8, 1.5], [19.6, -4, 1.5, 1, 0]]);
  const P = 16, k = tri(t, P); return { x: -12 + 24 * ease(k), z: 1.5, fx: ((t % P) < P / 2) ? 1 : -1, fz: 0 };
}
function introShot(I, t) { // inquadrature del riscaldamento: [posizione, punto guardato, fov]
  const sg = I.sg, half = (hs, k0, k) => { const s = sg[hs]; // le tre inquadrature del v108 per una meta' campo
    if (k0 === 0) { const v = HL * 0.25 + k * HL * 0.4; return [[HW - 3, 2.3, v * s], [-6, 1.1, (v + 6) * s], 44]; }
    if (k0 === 1) return [[6 - k * 4, 1.7, (HL - 23) * s], [0, 1.2, (HL - 1) * s], 38];
    return [[42 - k * 6, 7 + k * 16, (HL * 0.2 + k * 8) * s], [0, 0, HL * 0.5 * s], 44]; };
  const seg = (L) => { for (const [t0, t1, f] of L) if (t < t1 || t1 >= IT.R) return f(Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))); return L[L.length - 1][2](1); };
  const ring = (hs, k) => { const q = I.plan[hs], s = sg[hs], cx = -q.C.u * s, cz = q.C.v * s, a = 0.4 + k * 1.1; return [[cx + Math.cos(a) * 10, 3.4, cz + Math.sin(a) * 10], [cx, 0.6, cz], 42]; };
  if (I.kind === 1) { const c = coachSpot(0); return seg([[IT.A, 5.5, k => [[-HW + 6.5, 1.8, c.z + 4 - k * 1.5], [-HW + 0.2, 1.4, c.z], 38]], [5.5, 8.5, k => ring(0, k)], [8.5, IT.F2, k => half(0, 2, k)],
    [IT.F2, 14.6, k => [[-HW + 9 - k * 2, 2.1, 5.5 - k], [-HW + 0.4, 1.3, 0.8], 38]], [14.6, 17.6, k => ring(1, k)], [17.6, IT.R, k => half(1, 2, k)]]); }
  if (I.kind === 2) return seg([[IT.A, 5.5, k => [[7, 26 - k * 8, 11], [0, 0, 0], 40]], [5.5, 9.5, k => { const a = 0.3 + k * 0.5; return [[Math.cos(a) * 6, 1.7, Math.sin(a) * 6], [-0.2, 1.4, 0], 40]; }],
    [9.5, IT.F2, k => [[HW - 2, 3, sg[0] * HL * 0.3], [0, 0.5, sg[0] * HL * (0.42 + k * 0.05)], 46]], [IT.F2, 14.6, k => [[HW - 2, 3, sg[1] * HL * 0.3], [0, 0.5, sg[1] * HL * (0.42 + k * 0.05)], 46]],
    [14.6, 17.6, k => [[4 - k * 2, 1.8, sg[1] * (HL - 21)], [0, 1.2, sg[1] * (HL - 2)], 40]], [17.6, IT.R, k => half(1, 2, k)]]);
  if (I.kind === 3) { const r0 = rowPos(0, 0), r1 = rowPos(0, 10), c = coachSpot(0);
    return seg([[IT.A, 6.5, k => { const z = r0.z + (r1.z - r0.z) * k; return [[-HW + 8, 1.9, z], [-HW + 1.5, 1.3, z + (r1.z - r0.z) * 0.15], 40]; }], [6.5, 9.5, k => [[-HW + 5.5, 1.7, c.z - 4 + k * 2], [-HW + 1.5, 1.2, (r0.z + r1.z) / 2], 42]],
      [9.5, 12, k => [[-HW + 2.6, 1.3, 3.6 - k * 0.6], [-HW - 1.3, 0.6, 0.6], 40]], [12, 15.5, k => [[-HW - 2 + k * 12, 4 + k * 22, 18], [0, 0, 0], 46]], [15.5, IT.R, k => half(1, 0, k)]]); }
  const hs = t < IT.F2 ? 0 : 1, t0 = hs ? IT.F2 : IT.A, len = hs ? (IT.R - IT.F2) / 3 : (IT.F2 - IT.A) / 3, sh = Math.min(2, Math.floor((t - t0) / len)), k = Math.min(1, (t - t0 - sh * len) / len);
  return half(hs, sh, k);
}
function introStep(dt, input) {
  const I = intro, g = game, t = (I.t += dt);
  const fire = !!input.fire; if (fire && !I.fire) introSkip(); I.fire = fire;
  { const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; const a = pads.some(gp => gp.buttons[0] && gp.buttons[0].pressed); if (a && !I.pad) introSkip(); I.pad = a; }
  if (I.skip >= 0 && t - I.skip > 0.45) { introFinish(); return; }
  if (t >= I.tEnd) { introFinish(); return; }
  const box = $('intro'); box.classList.toggle('showtitle', t < IT.F0 - 0.2); box.classList.toggle('f0', t >= IT.F0 && t < IT.F1); box.classList.toggle('f1', t >= IT.F2 && t < IT.F3);
  { const au = I.au || (I.au = {}), once = (k, tt, f) => { if (!au[k] && t >= tt) { au[k] = true; try { f(); } catch (e) {} } }; // v109: caciara del pubblico
    once('c1', 4.2, () => A.crowdChant()); once('h0', IT.F0, () => A.crowdIntro('cheer', 1)); once('h1', IT.F2, () => A.crowdIntro('cheer', 0.7)); once('r', IT.R, () => A.crowdIntro('roar', 0.9, Math.max(2, I.tEnd - IT.R - 0.3))); }
  const run = t >= IT.R; if (run && !I.snap) { // v108: ognuno corre al suo posto a passo di corsa (al massimo circa 7,5 m/s)
    I.snap = g.players.map(p => ({ x: p.x, z: p.z, d: Math.max(1.2, Math.hypot(I.kp[p.id].x - p.x, I.kp[p.id].z - p.z) / 5) }));
    if (g.fref && I.fk) I.fs = { x: g.fref.x, z: g.fref.z, d: Math.max(1.2, Math.hypot(I.fk.x - g.fref.x, I.fk.z - g.fref.z) / 5) };
    I.tEnd = Math.min(IT.R + 8, IT.R + Math.max(I.fs ? I.fs.d : 0, ...I.snap.map(q => q.d)) + 0.5); }
  I.gp = {};
  I.rows.forEach((row, tm) => row.forEach((p, i) => {
    let x, z, fx, fz;
    if (!run) { const w = warmSpot(I, tm, i, row.length, t); x = w.x; z = w.z; fx = w.fx; fz = w.fz; I.gp[p.id] = w; }
    else { const a = I.snap[p.id], k = ease((t - IT.R) / a.d), kp = I.kp[p.id]; x = a.x + (kp.x - a.x) * k; z = a.z + (kp.z - a.z) * k; fx = kp.fx; fz = kp.fz; }
    const pv = I.prev[p.id], vx = pv ? (x - pv.x) / Math.max(dt, 1e-3) : 0, vz = pv ? (z - pv.z) / Math.max(dt, 1e-3) : 0, sp = Math.min(9, Math.hypot(vx, vz));
    if (run && sp > 0.4) { fx = vx / sp; fz = vz / sp; }
    I.prev[p.id] = { x, z };
    p.x = x; p.z = z; const fl = Math.hypot(fx, fz) || 1; p.fx = fx / fl; p.fz = fz / fl; p.vx = sp > 0.15 ? vx : 0; p.vz = sp > 0.15 ? vz : 0; p.state = 'run'; p.anim = (p.anim || 0) + dt * sp * 1.6;
  }));
  g.ball.x = 0; g.ball.z = 0; g.ball.y = 0; g.ball.vx = g.ball.vz = g.ball.vy = 0;
  const F = g.fref;
  if (F) { // l'arbitro cammina davvero (gambe col tempo del filmato), poi va al suo posto
    const ox = F.x, oz = F.z;
    if (!run) { const P = refSpot(I, t); F.x = P.x; F.z = P.z; F.fx = P.fx; F.fz = P.fz; }
    else { const k = I.fs ? ease((t - IT.R) / I.fs.d) : 1; F.x = I.fs.x + (I.fk.x - I.fs.x) * k; F.z = I.fs.z + (I.fk.z - I.fs.z) * k; const L = Math.hypot(I.fk.x - I.fs.x, I.fk.z - I.fs.z) || 1; F.fx = k < 1 ? (I.fk.x - I.fs.x) / L : -1; F.fz = k < 1 ? (I.fk.z - I.fs.z) / L : 0; }
    const v = Math.hypot(F.x - ox, F.z - oz) / Math.max(dt, 1e-3); F.v = v; F.anim = (F.anim || 0) + dt * Math.max(2, v) * 1.6;
  }
  // telecamere: inquadrature diverse, prima la meta' campo di casa (con la sua formazione), poi quella in trasferta
  const W2 = renderer.domElement.clientWidth || 1, H2 = renderer.domElement.clientHeight || 1; introCam.aspect = W2 / H2;
  const C = introCam; let fov = 42;
  if (t < IT.A) { const a = 0.35 + t / IT.A * 0.4; C.position.set(Math.cos(a) * 115, 55 - t * 4, Math.sin(a) * 115); C.lookAt(0, 0, 0); fov = 40; }
  else if (!run) { const [p, l, f] = introShot(I, t); C.position.set(p[0], p[1], p[2]); C.lookAt(l[0], l[1], l[2]); fov = f; }
  else { const k = Math.min(1, (t - IT.R) / (I.tEnd - IT.R)); C.position.set(52 - k * 6, 30 + k * 4, -8 + k * 8); C.lookAt(-4, 0, 0); }
  C.fov = fov; C.updateProjectionMatrix();
}
// v109: attori mossi dal filmato (allenatore, quarto uomo, riserve): posizione, verso e gambe dalla velocita'
function introAct(m, P, opts = {}) {
  const dt = Math.max(poseDt, 1e-3), pv = m.iPrev, sp = pv ? Math.min(9, Math.hypot(P.x - pv.x, P.z - pv.z) / dt) : 0; m.iPrev = { x: P.x, z: P.z };
  m.iAnim = (m.iAnim || 0) + dt * sp * 1.6; m.root.visible = settings.sprites !== 'swos';
  m.root.position.set(P.x, 0, P.z); m.root.rotation.set(0, Math.atan2(P.fx, P.fz), 0);
  pose(m, { state: 'run', speed: sp > 0.3 ? sp : 0, anim: m.iAnim, coach: opts.coach });
  if (opts.coach && sp <= 0.3) { m.shoulders[1].rotation.set(0.02, 0, -0.2); m.elbows[1].rotation.x = -0.08; m.shoulders[0].rotation.set(0.02, 0, 0.2); m.elbows[0].rotation.x = -0.08; }
  return sp;
}
const talkArm = (m, r, t, ph = 0) => { const w = Math.sin(t * 3.3 + ph); m.shoulders[r].rotation.set(-0.45 - 0.2 * w, 0, r ? -0.15 : 0.15); m.elbows[r].rotation.x = -1.25 - 0.2 * w; }; // braccio piegato, mano sotto la spalla
const shakeArm = (m, t) => { m.shoulders[1].rotation.set(-0.75 + Math.sin(t * 14) * 0.06, 0, 0.12); m.elbows[1].rotation.x = -0.55; }; // stretta di mano bassa
const holdArms = (m, k = 1) => { m.shoulders[0].rotation.set(-1.2 * k, 0, 0.1); m.shoulders[1].rotation.set(-1.2 * k, 0, -0.1); m.elbows[0].rotation.x = m.elbows[1].rotation.x = -0.7 * k; };
const diveBody = (m, side, k) => { m.body.rotation.z = side * 0.9 * k; m.body.position.y = 0.25 * k; m.shoulders[0].rotation.set(-2.4 * k, 0, 0.2); m.shoulders[1].rotation.set(-2.4 * k, 0, -0.2); m.elbows[0].rotation.x = m.elbows[1].rotation.x = -0.3 * k; };
// dopo le pose normali: palloni del riscaldamento, parate, gesti bassi, attori a bordo campo
function introPost() {
  const I = intro, g = game; if (!I) return; const t = I.t, run = t >= IT.R, sw = settings.sprites === 'swos';
  ballMesh.visible = run; for (const b of I.balls) b.visible = false; if (I.coin) I.coin.visible = false; if (sw) return;
  const by = 0.26 * 0.69; let bi = 0; const put = (x, y, z) => { const b = I.balls[bi++]; if (b) { b.visible = true; b.position.set(x, by + y, z); } };
  const fl = (G, k) => G && G[k];
  if (!run) I.rows.forEach((row, tm) => {
    const n = row.length, ph = tm * 1.7, P = i => row[i], s = I.sg[tm];
    for (const [a, b2, off] of I.plan[tm].pairs) { // passaggi a coppie: la palla va e torna rasoterra
      const c = (t + ph + off) % 2.4, A2 = c < 1.2 ? P(a) : P(b2), B = c < 1.2 ? P(b2) : P(a), k = Math.min(1, (c % 1.2) / 0.85), ax = A2.x + A2.fx * 0.5, az = A2.z + A2.fz * 0.5, bx = B.x + B.fx * 0.5, bz = B.z + B.fz * 0.5;
      put(ax + (bx - ax) * k, 0, az + (bz - az) * k); }
    if (I.kind === 1 && I.plan[tm].ring) { const b = ringBall(I, tm, t); put(b.x, 0, b.z); } // torello
    const gk = P(0), sh = I.plan[tm].shoot > 0 ? P(I.plan[tm].shoot) : null, G = fl(I.gp[gk.id], 'gk'); if (G && sh) { // tiro al portiere e palla rimandata al tiratore
      const spot = { x: 0, z: (HL - 13.5) * s }, c = G.c, hx = gk.x + G.sd * 0.5 * -s, hz = gk.z - s * 0.6;
      if (c < 0.5) put(spot.x, 0, spot.z);
      else if (c < 1.25) { const k = (c - 0.5) / 0.75; put(spot.x + (hx - spot.x) * k, Math.sin(k * Math.PI) * 0.9 + k * (G.sd > 0 ? 0.6 : 0.2), spot.z + (hz - spot.z) * k); }
      else if (c < 2.6) put(hx, G.sd > 0 ? 0.8 : 0.4, hz);
      else { const k = Math.min(1, (c - 2.6) / 0.9); put(hx + (spot.x - hx) * k, 0, hz + (spot.z - hz) * k); }
      const m = meshes[gk.id]; if (m && G.k > 0) { // piccolo tuffo (una volta) o presa a mezza altezza (l'altra)
        if (Math.floor((t + ph) / 7.2) % 2 === 0) diveBody(m, -G.sd * s, G.k); else holdArms(m, G.k); } }
    const G2 = fl(I.gp[gk.id], 'gk2'); if (G2) { // sorteggio: il portiere e la riserva si passano la palla con le mani
      const ri = g.bench[tm] ? g.bench[tm].findIndex(b => b.role === 'GK') : -1, rm = ri >= 0 ? benchFig[tm][ri] : null, mg = meshes[gk.id];
      const seat = { x: S.BENCH.x - 0.4, z: benchSeatZ(tm, ri) }, w1 = { x: -HW + 1.2, z: S.BENCH.z[tm] }, spot = { x: -0.5 * s, z: (HL - 11) * s };
      const d1 = Math.hypot(w1.x - seat.x, w1.z - seat.z) / 6.5, d2 = Math.hypot(spot.x - w1.x, spot.z - w1.z) / 6.5, tA = 0.3 + d1 + d2, tB = 18.5;
      const th = { x: gk.x, y: 1.1, z: gk.z - s * 0.45 };
      if (rm) { const R0 = kfAt(t, [[0.3, seat.x, seat.z, 1, 0], [0.3 + d1, w1.x, w1.z], [tA, spot.x, spot.z, 0, s], [tB, spot.x, spot.z, 0, s], [tB + d2, w1.x, w1.z], [tB + d2 + d1, seat.x, seat.z, 1, 0]]);
        introAct(rm, R0); const rh = { x: R0.x, y: 1.1, z: R0.z + s * 0.45 }, live = t > tA + 0.2 && t < tB - 0.2, c = G2.c;
        if (!live) { put(th.x, th.y, th.z); if (mg) holdArms(mg); }
        else { const arc = (A2, B, k) => put(A2.x + (B.x - A2.x) * k, A2.y + (B.y - A2.y) * k + Math.sin(k * Math.PI) * 2.2, A2.z + (B.z - A2.z) * k);
          if (c < 0.8) arc(th, rh, c / 0.8); else if (c < 1.6) { put(rh.x, rh.y, rh.z); holdArms(rm); } else if (c < 2.4) arc(rh, th, (c - 1.6) / 0.8); else { put(th.x, th.y, th.z); if (mg) holdArms(mg); }
          if (mg && G2.k > 0) diveBody(mg, -G2.sd * s, G2.k); else if (mg && c >= 2.2) holdArms(mg); } }
      else { put(th.x, th.y, th.z); if (mg) holdArms(mg); } }
    row.forEach(p => { const q = I.gp[p.id], m = meshes[p.id]; if (!q || !m) return;
      if (q.talk) talkArm(m, p.id % 2, t, p.id * 1.9); // parlano: un braccio piegato che accompagna le parole
      if (q.nod) { m.body.rotation.x = 0.03; m.body.rotation.z = 0.03 * Math.sin(t * 1.7); m.shoulders[0].rotation.set(0.35, 0, -0.45); m.shoulders[1].rotation.set(0.35, 0, 0.45); m.elbows[0].rotation.set(-0.7, 0, 0.9); m.elbows[1].rotation.set(-0.7, 0, -0.9); } // v117: ascolta l'allenatore dritto, mani sui fianchi (prima il busto in avanti sembrava un inchino)
      if (q.shake) shakeArm(m, t);
      if (q.look) m.body.rotation.x = 0.18; // guarda la moneta a terra
      if (q.point) { m.shoulders[1].rotation.set(-0.7, 0, -0.1); m.elbows[1].rotation.x = -0.3; } // indica la moneta, braccio verso il basso
      if (q.hop) m.root.position.y = Math.abs(Math.sin(t * 6 + p.id)) * 0.15; });
  });
  if (run) return;
  const F = g.fref;
  if (I.kind === 1) { // ultimi consigli: l'allenatore parla con un giocatore; l'arbitro col quarto uomo e un capitano
    const c = coachSpot(0), cm = benchCoach[0]; if (cm) { const sp = introAct(cm, kfAt(t, [[0, -HW - 0.4, c.z, 1, 0], [9.6, -HW - 0.4, c.z, 1, 0], [11, c.x, c.z, 1, 0]]), { coach: true }); if (sp < 0.3 && t < 9.4) talkArm(cm, 1, t); }
    if (F && t > 6.6 && t < 17) { if (t > 13 && t < 14.2) shakeArm(refMesh, t); else talkArm(refMesh, 0, t, 1); }
    if (t > 7 && t < 17 && Math.abs(fourth.root.position.x - (-HW - 1.9)) < 0.3) talkArm(fourth, 1, t, 2.5);
  }
  if (I.kind === 2 && I.coin && t > 7.1 && t < 12) { // sorteggio: la moneta sale dalla mano dell'arbitro e ricade a terra
    const k = Math.min(1, (t - 7.1) / 1.2), b1 = (t - 8.3) / 0.42, b2 = (t - 8.72) / 0.26; // v110: dopo il lancio due rimbalzi sul prato, poi ferma e piatta
    const y = k < 1 ? 1.3 * (1 - k) + 0.02 * k + 3.0 * Math.sin(Math.PI * k) : b1 < 1 ? 0.015 + 0.4 * Math.sin(Math.PI * b1) : b2 < 1 ? 0.015 + 0.12 * Math.sin(Math.PI * b2) : 0.015;
    I.coin.visible = true; I.coin.position.set(-0.3 + (k < 1 ? 0 : Math.min(1, (t - 8.3) / 0.7) * 0.35), Math.max(0.015, y), 0); I.coin.rotation.x = k < 1 ? t * 22 : b1 < 1 ? Math.sin(Math.PI * b1) * 1.2 : b2 < 1 ? Math.sin(Math.PI * b2) * 0.4 : 0; /* piatta a terra (prima restava di taglio) */ if (t < 7.3) { refMesh.shoulders[1].rotation.set(-0.6, 0, -0.1); refMesh.elbows[1].rotation.x = -0.9; } }
  if (I.kind === 3) { // ultima fila: l'allenatore passa dietro la fila e da' pacche sulla spalla; il quarto uomo controlla i tacchetti
    const c = coachSpot(0), cm = benchCoach[0], x = -HW + 1.1, L = [[0, c.x, c.z, 1, 0]];
    for (let k = 0; k <= 10; k++) { const z = rowPos(0, k).z, ta = 2.6 + k * 0.8; L.push([ta, x, z, 1, 0], [ta + 0.5, x, z, 1, 0]); }
    L.push([13.4, c.x, c.z, 1, 0]);
    if (cm) { const sp = introAct(cm, kfAt(t, L), { coach: true }); if (sp < 0.3 && t > 2.6 && t < 11.4) { cm.shoulders[1].rotation.set(-1.0 + 0.15 * Math.sin(t * 9), 0, -0.1); cm.elbows[1].rotation.x = -1.0; } }
    const j = g.bench[0] ? Math.max(0, g.bench[0].findIndex(b => b.role !== 'GK')) : -1, bm = j >= 0 ? benchFig[0][j] : null;
    if (bm) { const seat = { x: S.BENCH.x - 0.4, z: benchSeatZ(0, j) }; introAct(bm, kfAt(t, [[0.5, seat.x, seat.z, 1, 0], [3, -HW - 0.6, 0.9, 1, 0], [11.5, -HW - 0.6, 0.9, 1, 0], [14, seat.x, seat.z, 1, 0]]));
      const lg = t > 4 && t < 6.5 ? 0 : t > 7 && t < 9.5 ? 1 : -1; if (lg >= 0) { bm.hips[lg].rotation.x = 0.7; bm.knees[lg].rotation.x = 1.7; } }
    if (g.cfg.refOn !== false) { introAct(fourth, { x: -HW - 1.7, z: 0.9, fx: 1, fz: 0 }); if (t > 3 && t < 11.5) { fourth.body.rotation.x = 0.45; fourth.shoulders[0].rotation.set(-0.5, 0, 0.15); fourth.shoulders[1].rotation.set(-0.5, 0, -0.15); fourth.elbows[0].rotation.x = fourth.elbows[1].rotation.x = -0.3; } }
  }
}
function showPresentationList(go, info = {}) {
  presentGo = go; const g = game;
  const nm = t => (teamByKey(t === 0 ? match.t0 : match.t1) || { name: g.teams[t].name }).name;
  const kitSw = t => { const k = TEAM_COLORS[t] || {}, cv = document.createElement('canvas'); cv.width = 52; cv.height = 52; paintShirt(cv.getContext('2d'), { ...k, shirt: k.shirt ?? 0xffffff }, 52, 52); return `<span class="kitsw" style="width:28px;height:28px;border:0;background:url(${cv.toDataURL()}) center/contain no-repeat"></span>`; }; // v131
  const tn = t => { const k = TEAM_COLORS[t] || {}, nc = nameColors(k); return `<span class="tn" style="color:${nc.fg};${nameOutline(nc.ol, 2)};outline:2px solid ${nc.ol}">${nm(t)}</span>`; }; // v104: leggibile
  const cond = (t, name) => { if (!league || !match.league) return ''; const key = t === 0 ? match.t0 : match.t1, s = league.ps[key] && league.ps[key][name]; if (!s) return ''; const c = Math.round(s.c * 100), col = c > 60 ? '#6fe36f' : c > 35 ? '#ffd23a' : '#ff5040'; return ` <span style="color:${col}">${c}%</span>${s.inj > 0 ? ' <span style="color:#ff5040">✚</span>' : ''}`; };
  const col = t => {
    const pl = g.players.filter(p => p.team === t && !p.off).sort((a, b) => (a.role === 'GK' ? -1 : b.role === 'GK' ? 1 : (a.slot ?? 0) - (b.slot ?? 0)));
    const row = (p, bn) => `<div class="prrow${bn ? ' bn' : ''}"><span class="n">${p.num}</span><span class="r">${ROLE_PR[p.role] || ''}</span><span class="nm">${p.name}${cond(t, p.name)}</span></div>`;
    const tac = (S.TACTICS[g.teams[t].tactic] || {}).mine ? S.TACTICS[g.teams[t].tactic].name : g.teams[t].tactic || '';
    return `<div class="prteam"><div class="hd">${kitSw(t)}${nm(t)} <small style="color:#9fd08a">${tac}</small></div>${pl.map(p => row(p)).join('')}<div class="prsep">PANCHINA</div>${(g.bench[t] || []).map(p => row(p, true)).join('')}</div>`;
  };
  const stad = info.stadium || (MO && MO.stadiumName) || stadOf(match.away ? match.t1 : match.t0)[0] || '';
  const pt = g.cfg.pitchType || 'NORMALE', when = MO && MO.month != null && match.league ? ' · ' + MONTHS[MO.month] : '';
  $('prhead').innerHTML = `<div class="vs">${tn(0)}<span>-</span>${tn(1)}</div><div class="info">${stad ? 'STADIO ' + stad.toUpperCase() + ' · ' : ''}CAMPO ${(PITCH_IT[pt] || pt).toUpperCase()}${when}<br>ARBITRO ${(REF_IT[g.refLevel] || 'normale').toUpperCase()}</div>`;
  $('prcols').innerHTML = col(0) + col(1);
  showMenu('present'); focusIdx.present = 0; renderFocus();
}
$('prgo').addEventListener('click', () => { const f = presentGo; presentGo = null; if (typeof menuMusic === 'function') menuMusic(false); f && f(); });
// v99: opzioni di campionato e coppa: arbitro e campo (anche casuale pesato sulla stagione)
let compBack = 'menu';
function openCompOpts(back) { compBack = back; document.querySelectorAll('#compopts [data-opt="compPitch"]').forEach(b => b.style.background = PITCH_COL[b.dataset.val] || ''); renderOptions(); showMenu('compopts'); focusIdx.compopts = 0; renderFocus(); }
$('compok').addEventListener('click', () => { saveSettings(); if (compBack === 'car') carUI.home(); else if (compBack === 'leagueview') showLeague(); else showCup(); });
$('lgopts').addEventListener('click', () => openCompOpts('leagueview'));
$('cupopts').addEventListener('click', () => openCompOpts('cupview'));
// mese 0..11 (gennaio = 0). Pesi: ghiacciato, fangoso, bagnato, morbido, normale, secco, duro
const SEASON_W = { summer: [0, 0, 10, 10, 30, 30, 20], mid: [0, 15, 25, 25, 25, 10, 0], winter: [25, 25, 20, 10, 10, 5, 5] };
const SEASON_P = ['GHIACCIATO', 'FANGOSO', 'BAGNATO', 'MORBIDO', 'NORMALE', 'SECCO', 'DURO'];
const seasonOf = m => [11, 0, 1].includes(m) ? 'winter' : [9, 10, 2, 3].includes(m) ? 'mid' : 'summer';
function seasonPitch(month) { const w = SEASON_W[seasonOf(month)]; let r = Math.random() * 100; for (let i = 0; i < 7; i++) { r -= w[i]; if (r < 0) return SEASON_P[i]; } return 'NORMALE'; }
const MONTHS = ['GENNAIO', 'FEBBRAIO', 'MARZO', 'APRILE', 'MAGGIO', 'GIUGNO', 'LUGLIO', 'AGOSTO', 'SETTEMBRE', 'OTTOBRE', 'NOVEMBRE', 'DICEMBRE'];
const leagueMonth = L => (7 + Math.min(9, Math.floor(L.round / Math.max(1, L.rounds.length) * 10))) % 12; // giornate da agosto a maggio
function compConditions(month) { const p = settings.compPitch && settings.compPitch !== 'STAGIONE' ? settings.compPitch : seasonPitch(month); return { pitch: p, referee: settings.compRef || 'NORMALE', difficulty: settings.compDiff || 'NORMALE', month }; }
$('stcup').addEventListener('click', () => {
  const m = cup && cup.playing; if (!m || !game) return;
  const g0 = game.score[0], g1 = game.score[1], meA = m.a === cup.me;
  m.ga = meA ? g0 : g1; m.gb = meA ? g1 : g0;
  if (game.soOver) { const s0 = game.soOver.goals[0], s1 = game.soOver.goals[1]; m.pa = meA ? s0 : s1; m.pb = meA ? s1 : s0; }
  const win = game.winner === 0 ? cup.me : (meA ? m.b : m.a); m.w = win; cup.playing = null;
  cup.inj = {}; for (const n of cup.injNow || []) cup.inj[n] = 1; // v76: chi si e' fatto male salta (o gioca acciaccato) la prossima
  showCup();
});
// v128: ESCI: conferma, silenzio e chiusura della finestra; se il browser non la lascia chiudere resta una schermata nera e muta
$('quitbtn').addEventListener('click', () => { focusIdx.quitask = 1; showMenu('quitask'); });
$('quitno').addEventListener('click', () => showMenu('menu'));
$('quityes').addEventListener('click', () => { if (document.fullscreenElement || document.webkitFullscreenElement) try { const p = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  bye = true; goIdle(true); focusIdx.bye = 0; showMenu('bye'); try { window.close(); } catch (e) {} });
$('byeback').addEventListener('click', () => { bye = false; idle = true; goIdle(false); showMenu('menu'); });
$('optmenu').addEventListener('click', () => { optionsReturn = 'menu'; showMenu('options'); });
$('optback').addEventListener('click', () => openOptSub(null));
$('optclose').addEventListener('click', () => { if (optSub) { openOptSub(null); return; } if (optionsReturn === 'pause') showMenu('pause'); else showMenu('menu'); });

// pausa
function openPause() { if (!started || menuName) return; focusIdx.pause = 0; $('pause').classList.remove('exitmode', 'ht'); $('pause').querySelector('h2').textContent = 'PAUSA'; $('resume').textContent = 'Riprendi'; startPauseBg(); showMenu('pause'); }
let resumeT = 0; // v104: uscendo dagli highlights della pausa si vede la scena vera ferma un attimo prima di ripartire
function resumeGame() { const ht = !!(game && game.htFlow && game.htFlow.ph === 'menu'); if (!ht) flushSubsNow(); if (menuName === 'pause' && pauseBg && !ht) { resumeT = 1.5; message('PRONTI…', 1.4); } for (const o of OVERLAYS) $(o).classList.remove('show'); menuName = null; pauseBg = null; rc.init = false; document.body.classList.remove('menuenv', 'benchmini', 'benchpick'); if (musWant) menuMusic(false); if (game) game.prevFire = true; keys.clear(); if (ht) { $('pause').classList.remove('ht'); htFastForward(); } }
$('pausebtn').addEventListener('click', openPause);
// v72: cambio inquadratura anche col dito (icona della telecamera in alto)
// v90: volo tipo drone tra un'inquadratura e l'altra (0,7 s), con fermo immagine opzionale
const droneCam = new THREE.PerspectiveCamera(40, 1, 0.5, 2500);
function camPose(c = camera) {
  if (c.isOrthographicCamera) return { p: c.position.clone(), q: c.quaternion.clone(), fov: 2 * Math.atan((c.top - c.bottom) / 2 / 150) * 180 / Math.PI, o: true }; // v107: come nella v104
  return { p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov };
}
let xfadeSnap = false, xfadeT = 0, xfadeCv = null;
function xfadeStart() { // copia l'ultimo fotogramma del volo su una tela sopra il gioco e la fa svanire in 0,35 s
  try { const src = renderer.domElement; if (!xfadeCv) { xfadeCv = document.createElement('canvas'); xfadeCv.style.cssText = 'position:absolute;pointer-events:none;z-index:2;'; src.parentNode.appendChild(xfadeCv); }
    xfadeCv.width = src.width; xfadeCv.height = src.height; const r = src.getBoundingClientRect(), pr = src.parentNode.getBoundingClientRect();
    xfadeCv.style.left = (r.left - pr.left) + 'px'; xfadeCv.style.top = (r.top - pr.top) + 'px'; xfadeCv.style.width = r.width + 'px'; xfadeCv.style.height = r.height + 'px';
    xfadeCv.getContext('2d').drawImage(src, 0, 0); xfadeCv.style.opacity = 1; xfadeCv.style.display = 'block'; xfadeT = 0.35; } catch (e) { xfadeT = 0; }
}
function xfadeTick(dt) { if (xfadeT <= 0 || !xfadeCv) return; xfadeT -= dt; if (xfadeT <= 0) xfadeCv.style.display = 'none'; else xfadeCv.style.opacity = (xfadeT / 0.35).toFixed(3); }
let transFade = 0; // v94: dissolvenza al nero tra due inquadrature (in alternativa al drone)
// v116: il piano vicino del volo non deve mai superare la distanza dalle tribune: passando sopra la tribuna dietro la porta
// (volo verso il portiere, rimesse dal fondo) il piano a 20 m la tagliava via per un fotogramma: il lampo chiaro in basso
function wallTop(s, n) { /* v125: quota minima sopra il muro esterno e i fari (8 m), raccordata in 16 m prima e dopo */
  if (n !== 2) return 0; const R = 42, h = 34 + 8; /* solo due anelli: nel tre anelli il volo passa gia' alto */
  if (s >= R - 4 && s <= R + 12) return h; if (s > R - 20 && s < R - 4) return h * (s - R + 20) / 16; if (s > R + 12 && s < R + 28) return h * (R + 28 - s) / 16; return 0;
}
function standTop(s) { // v117: altezza delle gradinate a 's' metri oltre le linee (profilo dello stadio in uso, per eccesso)
  const T = [[8, 23, 0.5, 0.6], [22, 20, 0.66, 15.5], [35, 18, 0.85, 31]], n = { small: 1, mid: 2 }[curStadium()] || 3;
  let top = 0; for (const [off, depth, slope, y0] of T.slice(0, n)) if (s >= off) top = Math.max(top, y0 + Math.min(s - off, depth) * slope);
  top = Math.max(top, wallTop(s, n)); /* v125: muro esterno con la fila dei fari: il volo ci passava 2-3 m sopra (il flash a due anelli) */
  return top;
}
function standTopSmooth(s) { /* v122: come standTop ma continuo: ogni anello sale in 4 m invece di comparire di colpo (il volo saltava su a gradino) */
  const T = [[8, 23, 0.5, 0.6], [22, 20, 0.66, 15.5], [35, 18, 0.85, 31]], n = { small: 1, mid: 2 }[curStadium()] || 3;
  let top = 0; for (const [off, depth, slope, y0] of T.slice(0, n)) { if (s >= off) top = Math.max(top, y0 + Math.min(s - off, depth) * slope); else if (s > off - 4) top = Math.max(top, y0 * (s - off + 4) / 4); }
  top = Math.max(top, wallTop(s, n)); /* v125 */
  return top;
}
function standGap(P) {
  const s = Math.max(Math.abs(P.z) - HL, Math.abs(P.x) - HW); // quanto la telecamera e' oltre le linee del campo
  if (s < 8) return Math.max(0.5, (8 - s) * 0.5 + Math.max(0, P.y - 46) * 0.5);
  return Math.max(0.5, (P.y - standTop(s)) * 0.5);
}
// v124 (solo LAB): durante i voli della telecamera il registro annota ogni fotogramma (telecamera e oggetti grandi visibili)
// e misura la luminosita' di 9 punti dell'immagine: un fotogramma molto piu' chiaro dei vicini e' il flash
let camDiagN = 0, camDiagTail = 0;
function camDiag(rc) {
  try {
    if (!rec || !rec.ev || !game || rec.full) return;
    const gl = renderer.getContext(), W = renderer.domElement.width, H = renderer.domElement.height, px = new Uint8Array(4); let lum = 0;
    renderer.render(scene, rc); // si disegna qui per leggere i pixel subito (il fotogramma vero viene ridisegnato uguale dopo)
    for (const fx of [0.2, 0.5, 0.8]) for (const fy of [0.15, 0.5, 0.85]) { gl.readPixels(Math.floor(W * fx), Math.floor(H * fy), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); lum += (px[0] + px[1] + px[2]) / 3; }
    const vis = []; if (bigStad) bigStad.traverse(o => { const u = o.userData; if (o.visible && (u.near || u.nearL || u.top)) vis.push((u.top ? 'T' : u.near ? 'N' : 'L')); });
    const P = rc.position; rec.ev.push([+(game.time || 0).toFixed(3), 'camVolo', { n: camDiagN++, k: drone ? +(drone.t || 0).toFixed(3) : -1, cam: rc === camera ? (camera.isOrthographicCamera ? 'orto' : 'gioco') : 'volo', da: drone && drone.from && drone.from.o ? 'alto' : 'prosp', a: drone && drone.to && drone.to.o ? 'alto' : 'prosp',
      p: [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1)], near: +(rc.near || 0).toFixed(2), far: Math.round(rc.far || 0), stadio: curStadium(), vis: [vis.filter(v => v === 'N').length, vis.filter(v => v === 'L').length, vis.filter(v => v === 'T').length], tunnel: !!(tunnelGr && tunnelGr.visible), luce: Math.round(lum / 9) }, fmtClock(Date.now())]);
  } catch (e) {}
}
function droneRender(dt) { // restituisce la telecamera da usare per disegnare
  if (drone && !drone.fade && settings.camTrans === 'fade') { drone.fade = true; drone.fd = 0.32; } // v166: dissolvenza rapidissima
  if (drone && drone.fade) { drone.t += dt; const k = Math.min(1, drone.t / (drone.fd || 0.9)); transFade = Math.sin(k * Math.PI); if (k >= 1) { drone = null; transFade = 0; }
    if (drone && drone.t < (drone.fd || 0.9) / 2 && drone.from) { droneCam.aspect = (renderer.domElement.clientWidth || 1) / (renderer.domElement.clientHeight || 1); droneCam.position.copy(drone.from.p); droneCam.quaternion.copy(drone.from.q); droneCam.fov = drone.from.fov; droneCam.near = 0.5; droneCam.far = 2500; droneCam.updateProjectionMatrix(); return droneCam; }
    return camera; }
  if (!drone) return camera;
  // v95: volo da gru TV: si interpolano in modo uniforme il punto guardato, la rotazione e il LOGARITMO della distanza
  // (cosi' l'avvicinamento sembra costante e non arriva tutto alla fine), in 1,5 s con partenza e arrivo dolci
  drone.t += dt; const k0 = Math.min(1, drone.t / (drone.dur || 1.2)), k = 0.5 - 0.5 * Math.cos(k0 * Math.PI), to = camPose();
  const fwd = q => new THREE.Vector3(0, 0, -1).applyQuaternion(q);
  const look = (P) => { const f = fwd(P.q); const d = f.y < -0.05 ? Math.min(400, P.p.y / -f.y) : 60; return { L: P.p.clone().addScaledVector(f, d), d }; };
  if (!drone.fl) drone.fl = look(drone.from);
  const tl = look(to), Lk = drone.fl.L.clone().lerp(tl.L, k), D = Math.exp(Math.log(drone.fl.d) + (Math.log(tl.d) - Math.log(drone.fl.d)) * k);
  droneCam.aspect = (renderer.domElement.clientWidth || 1) / (renderer.domElement.clientHeight || 1);
  droneCam.quaternion.slerpQuaternions(drone.from.q, to.q, k);
  droneCam.position.copy(Lk).addScaledVector(fwd(droneCam.quaternion), -D);
  { const P = droneCam.position, sb = Math.max(Math.abs(P.z) - HL, Math.abs(P.x) - HW); // v117: il volo non deve mai passare dentro le tribune (era il lampo: per un fotogramma la telecamera era dentro la curva)
    if (sb >= 3 && !S.C5) { const top = standTopSmooth(sb + 1) + 2.5, w = (1 - THREE.MathUtils.smoothstep(k0, 0.8, 1)) * THREE.MathUtils.smoothstep(sb, 3, 7); if (P.y < top) P.y += (top - P.y) * w; } } /* v122: profilo senza gradini e ingresso graduale (lo scatto nel passaggio tra le inquadrature) */ // all'arrivo si lascia la posizione finale
  droneCam.fov = Math.exp(Math.log(drone.from.fov) + (Math.log(to.fov) - Math.log(drone.from.fov)) * k);
  droneCam.near = Math.min(20, Math.max(0.5, D * 0.06), standGap(droneCam.position)); droneCam.far = Math.max(1900, D * 5) /* v104: il cielo (sfera di 820 m) non deve uscire dalla vista: diventava grigio */; droneCam.updateProjectionMatrix(); // v97: da lontano piano vicino piu' lontano: niente righe e pozzanghere che 'sfarfallano' (precisione della profondita')
  { // v108: nell'ultimo quarto del volo verso la visuale dall'alto (e nel primo quarto partendo da li') la prospettiva si appiattisce
    // poco a poco fino a coincidere con la visuale 'piatta': si mescolano le due proiezioni (niente scatto all'arrivo, niente dissolvenza)
    const a = to.o && camera.isOrthographicCamera ? ease((k0 - 0.75) / 0.25) : drone.from.o && drone.oProj ? 1 - ease(k0 / 0.25) : 0;
    if (to.o && camera.isOrthographicCamera) drone.oProj = camera.projectionMatrix.clone();
    if (a > 0 && drone.oProj) { const P = droneCam.projectionMatrix.elements, O = drone.oProj.elements; for (let i = 0; i < 16; i++) P[i] = P[i] * (1 - a) + O[i] * D * a;
      // v115: la riga della profondita' non si mescola: si ricalcola perche' vicino e lontano restino giusti con la 'w' mescolata
      // (mescolata tagliava a scatti tribune e cielo dietro la porta: lo sfarfallio chiaro a inizio volo nello stadio grande)
      const n = droneCam.near, f = droneCam.far, al = -((1 - a) * (f + n) + 2 * a * D) / (f - n), be = al * n - (1 - a) * n - a * D;
      P[2] = 0; P[6] = 0; P[10] = al; P[14] = be;
      droneCam.projectionMatrixInverse.copy(droneCam.projectionMatrix).invert(); }
  }
  if (k0 >= 1) drone = null; // v107: niente dissolvenza a fine volo
  return droneCam;
}
function cycleCamera() {
  // v90: ordine tradizionale -> da dietro -> laterale stretta -> laterale larga, con volo tipo drone
  const inCar = carCam != null || !!(match && match.car), L3 = inCar ? ['swos', 'behind', 'behind2', 'tvnear', 'tvfar'] : ['swos', 'behind', 'tvnear', 'tvfar'], N3 = { swos: "INQUADRATURA DALL'ALTO", behind: 'INQUADRATURA DA DIETRO', behind2: 'INQUADRATURA DA DIETRO, VICINA', tvnear: 'INQUADRATURA LATERALE STRETTA', tvfar: 'INQUADRATURA LATERALE LARGA' };
  const from = camPose(), oP = camera.isOrthographicCamera ? camera.projectionMatrix.clone() : null;
  settings.camera = L3[(L3.indexOf(settings.camera) + 1) % L3.length]; saveSettings(); renderOptions(); resize(); tvc.bp = null; tvc.lk = null; updateCamera(0, true); message(N3[settings.camera], 1.4);
  drone = { t: 0, from, freeze: settings.camFreeze !== false, oProj: oP };
}
$('cambtn').addEventListener('click', e => { e.stopPropagation(); $('cambtn').blur(); if (started && !menuName) cycleCamera(); });
$('cambtn').addEventListener('pointerdown', e => e.stopPropagation());
$('resume').addEventListener('click', resumeGame);
$('restart').addEventListener('click', () => { if (rec && !rec.saved && (rec.in.length > 10 || rec.note.length)) recDownload(true); // v37: partita interrotta: salva prima di ricominciare
  const go = () => { freshMatch(); resumeGame(); message(`${game.teams[0].name} - ${game.teams[1].name} · CAMPO ${game.cfg.pitchType}`, 2.6); whistle('short', 0.3); };
  if (S.C5) { if (LU && LU.c5) { started = false; replay = null; document.body.classList.remove('replaying'); openLineup(); return; } go(); return; } /* v125: calcio a 5: si riparte dalla formazione (per cambiare qualche giocatore) */ /* v124: il campo si cambia dal menu' principale */
  openPitchSel(go, !!(match && match.cup)); });
// v90: menu' principale separato dalla partita: si torna ad amichevole, coppa e opzioni
$('tomenu').addEventListener('click', () => { if (rec && !rec.saved && rec.in && (rec.in.length > 10 || rec.note.length)) recDownload(true); started = false; replay = null; document.body.classList.remove('replaying'); showMenu('menu'); });
$('optpause').addEventListener('click', () => { optionsReturn = 'pause'; showMenu('options'); });

function startGame() {
  initAudio(); resumeGame();
  if (!started) { started = true; message(`${game.teams[0].name} - ${game.teams[1].name} · CAMPO ${game.cfg.pitchType}`, 2.6); whistle('short', 0.3); }
}

function menuAction(act) {
  if (!menuName) return;
  const items = navItems(); if (!items.length) return;
  let i = Math.min(focusIdx[menuName] || 0, items.length - 1); /* v100: mai oltre l'ultimo pulsante visibile */
  const it = items[i];
  if (menuName === 'bench' && bn.stage === 'pick' && act !== 'back') { // v104: si muove solo la freccia sopra la panchina; le caselle sotto sono la didascalia
    const all = [...document.querySelectorAll('#bnpick button')]; if (!all.length) return;
    if (act === 'left' || act === 'right') { benchExitTap(performance.now()); return; } // v112: tre colpetti di lato = si torna in campo
    if (act === 'up' || act === 'down') { // v112: la freccia va su e giu' seguendo l'ordine sullo schermo
      const ys = all.map((b, k) => { const m = b.dataset.coach ? benchCoach[0] : benchFig[0][+b.dataset.i], v = new THREE.Vector3(); if (m) { m.root.getWorldPosition(v); v.y += 1.2; v.project(tvCam); } return { k, y: m ? -v.y : 0 }; }).sort((a, b) => a.y - b.y);
      const cur = ys.findIndex(o => o.k === bn.pickI), nx = ys[Math.max(0, Math.min(ys.length - 1, cur + (act === 'down' ? 1 : -1)))];
      bn.pickI = nx.k; all.forEach((b, k) => b.classList.toggle('cur', k === bn.pickI)); return; }
    if (act === 'ok') { all[bn.pickI].click(); return; }
    return; }
  if ((act === 'up' || act === 'down') && menuName === 'teamsel') { // v103: righe una dopo l'altra (casa, poi trasferta, poi i pulsanti)
    focusIdx[menuName] = (i + (act === 'down' ? 1 : -1) + items.length) % items.length; renderFocus(); return; }
  if ((act === 'left' || act === 'right') && it.classList.contains('cyc')) { tsCycle(+it.dataset.side, it.dataset.row, act === 'right' ? 1 : -1); return; }
  if (act === 'ok' && it.classList.contains('cyc')) { $('tsgo').click(); return; }
  if (act === 'up' || act === 'down') {
    // v51: si va alla voce che si vede sopra o sotto (anche quando i pulsanti vanno a capo su due righe)
    const R = el => el.getBoundingClientRect(), cr = R(it), cx = cr.left + cr.width / 2, dn = act === 'down';
    let best = -1, bs = 1e9;
    items.forEach((el, k) => {
      if (k === i) return; const r = R(el), dy = dn ? r.top - cr.bottom : cr.top - r.bottom;
      if (dy < -4) return;
      const sc = dy * 4 + Math.abs(r.left + r.width / 2 - cx); if (sc < bs) { bs = sc; best = k; }
    });
    if (best < 0) { // in fondo (o in cima): si riparte dall'altra parte
      const row = items.map((el, k) => ({ k, r: R(el) })).sort((p, q) => dn ? p.r.top - q.r.top : q.r.top - p.r.top);
      const t0 = row[0].r.top; best = row.filter(o => Math.abs(o.r.top - t0) < 6).sort((p, q) => Math.abs(p.r.left - cr.left) - Math.abs(q.r.left - cr.left))[0].k;
    }
    focusIdx[menuName] = best; renderFocus(); return;
  }
  if (act === 'left' || act === 'right') {
    const d = act === 'right' ? 1 : -1;
    if (it.classList.contains('choice')) {
      const bs = [...it.querySelectorAll('button')].filter(b => b.id !== 'infobtn');
      const cur = Math.max(0, bs.findIndex(b => b.classList.contains('sel')));
      const nx = Math.max(0, Math.min(bs.length - 1, cur + d));
      if (nx !== cur) bs[nx].click();
    } else if (it.classList.contains('slider')) {
      const inp = it.querySelector('input'); const st = parseFloat(inp.step) || 1;
      const v = Math.max(parseFloat(inp.min), Math.min(parseFloat(inp.max), parseFloat(inp.value) + d * st));
      inp.value = v; inp.dispatchEvent(new Event('input'));
    } else {
      // v51: pulsanti affiancati: sinistra/destra solo tra quelli della stessa riga che si vede
      const R = el => el.getBoundingClientRect(), cr = R(it);
      const same = items.map((el, k) => ({ k, r: R(el) })).filter(o => Math.abs(o.r.top - cr.top) < 6).sort((p, q) => p.r.left - q.r.left);
      const pos = same.findIndex(o => o.k === i), nx = same[(pos + d + same.length) % same.length];
      if (nx) { focusIdx[menuName] = nx.k; renderFocus(); }
    }
    return;
  }
  if (act === 'ok') {
    if (menuName === 'platform') { $('pfgo').click(); return; }
    if (menuName === 'pitchsel' && psOpenK && it.classList.contains('choice')) { psClose(); return; } // v115: conferma e torna all'elenco
    if (it.id === 'bntac') { bn.stage = 'pick'; bn.in = bn.out = null; focusIdx.bench = 0; renderBench(); return; } // v127: fuoco sulla tattica: conferma il modulo scelto con le frecce e torna alla panchina
    if (it.tagName === 'BUTTON') { it.click(); return; }
    if (it.classList.contains('choice')) {
      const bs = [...it.querySelectorAll('button')];
      const cur = Math.max(0, bs.findIndex(b => b.classList.contains('sel')));
      bs[(cur + 1) % bs.length].click();
    }
    return;
  }
  if (act === 'back') {
    if (menuName === 'options') $('optclose').click();
    else if (menuName === 'pause') { if ($('pause').classList.contains('exitmode')) $('exitno').click(); else resumeGame(); }
    else if (menuName === 'stats') { if (statsReturn !== 'final') $('stclose').click(); }
    else if (menuName === 'replay') replayEnd(false);
    else if (menuName === 'replayask') $('askno').click();
    else if (menuName === 'quitask') $('quitno').click();
    else if (menuName === 'bench') $('bnclose').click();
    else if (menuName === 'leagueview') (document.querySelector('.lgb').classList.contains('more') ? $('lgless') : $('lgquit')).click();
    else if (menuName === 'car') carUI.back(); else if (menuName === 'career') $('carback').click(); // v132
    else if (menuName === 'pagelle') $('pgback').click();
    else if (menuName === 'lghist') $('lghback').click();
    else if (menuName === 'tacedit') tacUI.back(); // v164
    else if (menuName === 'pitchsel') { if (psOpenK) psClose(); else $('pitchback').click(); }
    else if (menuName === 'compopts') $('compok').click();
    else if (menuName === 'oppview') $('opback').click(); // v167
    else if (menuName === 'controls') ctlDone();
    else if (menuName === 'htsubs') { if (hts && hts.sel) { hts.sel = null; renderHtSubs(); } else $('htsback').click(); }
    else if (menuName === 'soorder' && soSel >= 0) { soSel = -1; const f = focusIdx.soorder; renderSoOrder(); focusIdx.soorder = f; renderFocus(); }
  }
}

// gamepad nei menu: croce o levetta con ripetizione, A = conferma, B = indietro, Start = indietro/riprendi
const padMenu = { dir: null, t: 0, a: false, b: false, st: false };
function pollMenuPad(dt) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let dir = null, a = false, b = false, st = false;
  for (const gp of pads) {
    if (!gp) continue;
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, bt = i => gp.buttons[i] && gp.buttons[i].pressed;
    if (bt(12) || ay < -0.6) dir = 'up'; else if (bt(13) || ay > 0.6) dir = 'down';
    else if (bt(14) || ax < -0.6) dir = 'left'; else if (bt(15) || ax > 0.6) dir = 'right';
    a = a || bt(0); b = b || bt(1); st = st || bt(9);
  }
  if (dir && dir !== padMenu.dir) { menuAction(dir); padMenu.t = 0.35; }
  else if (dir) { padMenu.t -= dt; if (padMenu.t <= 0) { menuAction(dir); padMenu.t = 0.12; } }
  padMenu.dir = dir;
  if (a && !padMenu.a) { if (menuName === 'lineup') { const f = document.querySelector('#lineup .lrow.focus'); holdOk = f ? { i: +f.dataset.i, t0: performance.now() / 1000 } : null; } menuAction('ok'); }
  if (!a && padMenu.a && holdOk) holdOk = null;
  holdTick();
  if (b && !padMenu.b) menuAction('back');
  if (st && !padMenu.st) menuAction(menuName === 'pause' ? 'back' : 'ok');
  padMenu.a = a; padMenu.b = b; padMenu.st = st;
}

if (window.SPOS_APP) settings.platform = { android: 'touch', mac: 'mac' }[window.SPOS_APP] || 'win'; // v167: nelle app la piattaforma si sa gia': niente schermata di scelta
if (!settings.platform) settings.platform = detectPlatform();
applyPlatform(); showMenu('platform'); if (window.SPOS_APP && !S.C5) { document.addEventListener('pointerdown', () => initAudio(), { once: true }); document.addEventListener('keydown', () => initAudio(), { once: true }); setTimeout(() => { if (menuName === 'platform') $('pfgo').click(); }, 0); }
if (S.C5) setTimeout(() => { try { if (sessionStorage.getItem('spos_c5') && menuName === 'platform') $('pfgo').click(); } catch (e) {} document.documentElement.classList.remove('c5boot'); }, 0);
else if (bootMenu) setTimeout(() => { try { sessionStorage.removeItem('spos_tomenu'); if (menuName === 'platform') $('pfgo').click(); } catch (e) {} document.documentElement.classList.remove('c5boot'); }, 0); /* v125: uscendo dal calcio a 5 si va dritti al menu' principale (la piattaforma e' gia' salvata) */ /* v122: dopo il ricaricamento del calcio a 5 si va dritti alla formazione */

function hud() {
  const g = game;
  if (g.train) { const [a, b] = trainLines(g.train), k = a + '|' + b; if ($('score').dataset.k !== k) { $('score').dataset.k = $('clock').dataset.k = k; $('score').textContent = a; $('clock').textContent = b; } return; }
  { // v90: accanto ai minuti il tempo in corso e, durante il recupero, quanto ne e' stato dato (45+1, 45+2... fino alla fine)
    const ct = S.matchClockText(g), P0 = g.cfg.periods, tp = g.half > P0 ? `${g.half - P0}° SUPPL.` : `${g.half}° TEMPO`;
    const rec0 = g.extra != null && ct.includes('+') ? ` · RECUPERO +${g.extra}'` : '';
    const sk = ct + tp + rec0; if ($('score').dataset.k !== sk) { $('score').dataset.k = sk; $('score').innerHTML = `${ct} mins · ${tp}` + (rec0 ? `<span class="rec">RECUPERO +${g.extra}'</span>` : ''); } } // v92: il recupero in giallo
  const P = g.cfg.periods, per = g.so ? 'RIGORI' : g.half > P ? `${g.half - P}° SUPPL.` : `${g.half}° TEMPO`;
  { // v90b: solo squadre e risultato, ognuna col colore della sua maglia (il tempo sta gia' sulla riga sopra)
    const col = t => { const k = TEAM_COLORS[t], c = k.stripes != null && lumC(k.shirt) < 60 ? k.stripes : k.shirt; return lumC(c) < 60 ? '#e8e8e8' : hexCss(c); };
    const col2 = t => { const k = TEAM_COLORS[t], m = k.stripes != null && lumC(k.shirt) < 60 ? k.stripes : k.shirt; const a = k.stripes != null ? (m === k.stripes ? k.shirt : k.stripes) : k.shorts; return hexCss(a === m ? 0x000000 : a); };
    const ol = c2 => `text-shadow:-1px -1px 0 ${c2},1px -1px 0 ${c2},-1px 1px 0 ${c2},1px 1px 0 ${c2},0 0 3px ${c2}`; // v92: bordino col secondo colore della squadra
    const key = g.teams[0].name + g.score + g.teams[1].name; if ($('clock').dataset.k !== key) { $('clock').dataset.k = key;
      const nc = [nameColors(TEAM_COLORS[0]), nameColors(TEAM_COLORS[1])]; void col; void col2; void ol;
      $('clock').innerHTML = `<span style="color:${nc[0].fg};${nameOutline(nc[0].ol, 0.8)}">${g.teams[0].name} ${g.score[0]}</span> <span style="color:#fff">-</span> <span style="color:${nc[1].fg};${nameOutline(nc[1].ol, 0.8)}">${g.score[1]} ${g.teams[1].name}</span>`; } void per; }
  if (S.C5 && !g.train) { let f = document.getElementById('cfhud'); if (!f) { f = document.createElement('div'); f.id = 'cfhud'; document.querySelector('.hud').appendChild(f); } const n = g.cf && (g.half === 1 || g.cf.half !== 1) ? g.cf.n : [0, 0], t = `FALLI ${n[0]} - ${n[1]}`; if (f.textContent !== t) { f.textContent = t; f.classList.toggle('w', n[0] > 4 || n[1] > 4); } } // v168
  if (g.so) { const dots = t => g.so.kicks[t].map(k => k ? '●' : '○').join(''); $('score').textContent = `RIGORI ${g.so.goals[0]}-${g.so.goals[1]}  ${dots(0)} | ${dots(1)}`; } // v76: serie dei rigori
}

// nome sopra il giocatore controllato
const label = $('label');
const v3 = new THREE.Vector3();
function updateLabel() {
  label.style.display = replay || (hlMenu() && pauseBg) || menuName === 'bench' ? 'none' : ''; // v117: in panchina niente numero del giocatore comandato // v104: niente numero sospeso sugli highlights della pausa
  if (replay) return;
  const p = game.players[game.controlled];
  v3.set(p.x, 3.25, p.z).project(camera);
  label.style.left = (gameX + (v3.x + 1) / 2 * gameW) + 'px';
  label.style.top = ((1 - v3.y) / 2 * window.innerHeight) + 'px';
  label.textContent = `${p.num}`;
  $('ctlname').textContent = `${p.num} ${p.name.toUpperCase()}`; $('ctlname').style.color = p.yellow ? '#ffe000' : ''; // v117: ammonito: nome in giallo
}

// ---------- v34: croce rossa sopra l'infortunato quando prende palla ----------
const injuryCross = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 16; const c = cv.getContext('2d');
  c.fillStyle = '#ffffff'; c.fillRect(2, 2, 12, 12); c.fillStyle = '#e01818'; c.fillRect(6, 3, 4, 10); c.fillRect(3, 6, 10, 4);
  c.strokeStyle = '#111'; c.lineWidth = 1; c.strokeRect(1.5, 1.5, 13, 13);
  const tex = new THREE.CanvasTexture(cv); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true }));
  spr.renderOrder = 5000; spr.visible = false; scene.add(spr); return { spr, id: -1, t: 0, last: null };
})();
function updateInjuryCross(g) {
  const lt = g.lastTouch && g.lastTouch.id, now = performance.now();
  if (lt != null && lt !== injuryCross.last) { // nuovo giocatore sulla palla
    injuryCross.last = lt;
    const p = g.players[lt];
    if (p && p.injured) { injuryCross.id = lt; injuryCross.t = now; }
  }
  const p = g.players[injuryCross.id], on = p && p.injured && now - injuryCross.t < 2000 && g.mode !== 'replay';
  injuryCross.spr.visible = !!on;
  if (on) {
    const sc = playerScale * (settings.playerScale || 1), blink = Math.floor((now - injuryCross.t) / 250) % 2 === 0 || now - injuryCross.t < 1000;
    injuryCross.spr.visible = blink;
    injuryCross.spr.position.set(p.x, 2.75 * sc, p.z); injuryCross.spr.scale.set(0.75 * sc, 0.75 * sc, 1);
  }
}

// ---------- disegno ----------
// v29: sbuffi d'erba durante la scivolata
const PUFFS = [];
const puffGeo = new THREE.CircleGeometry(0.2, 8);
for (let i = 0; i < 40; i++) {
  const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: 0xc6e59a, transparent: true, opacity: 0, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); PUFFS.push({ m, age: 9 });
}
let puffI = 0, puffLast = performance.now();
function spawnPuff(x, z, col) { const q = PUFFS[puffI++ % PUFFS.length]; q.age = 0; q.m.visible = true; q.m.material.color.setHex(col); q.m.position.set(x, 0.08, z); } // v76: polvere di meteoriti e tornado
// v172: fumo che sale (piedi bruciati e pallone rovente)
const SMK = []; for (let i = 0; i < 60; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flakeTex, color: 0xd8d2ca, transparent: true, opacity: 0, depthWrite: false })); sp.visible = false; scene.add(sp); SMK.push({ sp, t: 9 }); }
let smkI = 0; function spawnSmoke(x, y, z, k = 1) { const q = SMK[smkI++ % SMK.length]; q.t = 0; q.k = k; q.sp.visible = true; q.sp.position.set(x + (Math.random() - 0.5) * 0.3, y, z + (Math.random() - 0.5) * 0.3); }
function updatePuffs(g) {
  const now = performance.now(), dt = Math.min(0.1, (now - puffLast) / 1000); puffLast = now;
  if (g === game && !menuName && g.cfg.pitchType === 'LAVA') { for (const p of g.players) if (p.burn > 0 && !p.off && Math.random() < dt * 14) spawnSmoke(p.x, 0.2, p.z, 0.8); if (g.fref && g.fref.burn > 0 && Math.random() < dt * 14) spawnSmoke(g.fref.x, 0.2, g.fref.z, 0.8); if (g.bHot > 0 && Math.random() < dt * 26 * Math.min(1, g.bHot)) spawnSmoke(g.ball.x, g.ball.y + 0.25, g.ball.z, 0.7); }
  for (const q of SMK) { if (q.t > 1.1) { q.sp.visible = false; continue; } q.t += dt; const k = q.t / 1.1; q.sp.position.y += dt * 1.5; q.sp.scale.setScalar((0.5 + k * 1.5) * q.k); q.sp.material.opacity = 0.85 * (1 - k); }
  for (const p of g.players) {
    if (p.state !== 'slide' || Math.hypot(p.vx, p.vz) < 2.5) continue;
    if (!p._puffT || now - p._puffT > 45) {
      p._puffT = now; const q = PUFFS[puffI++ % PUFFS.length];
      q.age = 0; q.m.visible = true; q.m.material.color.setHex(0xc6e59a);
      q.m.position.set(p.x + p.fx * 0.7 + (Math.random() - 0.5) * 0.4, 0.08, p.z + p.fz * 0.7 + (Math.random() - 0.5) * 0.4);
    }
  }
  for (const q of PUFFS) {
    if (q.age > 0.45) { q.m.visible = false; continue; }
    q.age += dt; const k = q.age / 0.45;
    q.m.scale.setScalar(0.6 + k * 1.6); q.m.position.y = 0.08 + k * 0.25; q.m.material.opacity = 0.75 * (1 - k);
  }
}
// v93: barella con due infermieri per l'infortunio grave
const STR = (() => {
  const gr = new THREE.Group(); gr.visible = false; scene.add(gr);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 2.5), lam(0xf0f0f0)); /* v105: piu' lunga: il giocatore ci sta tutto */ bed.position.y = 0.62; gr.add(bed); // v117: prima questa riga era dentro il commento: barella trasparente
  for (const sx of [-0.33, 0.33]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 8), lam(0xe06a10)); pole.rotation.x = Math.PI / 2; pole.position.set(sx * 1.12, 0.62, 0); gr.add(pole); }
  const cross = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 32, 32); c.fillStyle = '#d01818'; c.fillRect(12, 4, 8, 24); c.fillRect(4, 12, 24, 8); return new THREE.CanvasTexture(cv); })() }));
  cross.rotation.x = -Math.PI / 2; cross.position.set(0, 0.67, 0.6); gr.add(cross);
  const medics = [0, 1].map(i => { const m = makePlayerMesh({ id: 40 + i, role: 'REF', team: 0, num: 0, hairStyle: i ? 'short' : 'buzz' }, { shirt: 0xf4f4f4, shorts: 0xf4f4f4, socks: 0xf4f4f4, trim: 0xd01818 }); m.root.visible = false; m.blob.visible = false; return m; });
  return { gr, medics };
})();
function drawStretcher(g) {
  const S = g && g.stretcher, on = !!S && settings.sprites !== 'swos';
  STR.gr.visible = on; for (const m of STR.medics) m.root.visible = on;
  if (!on) return;
  const sc = playerScale * (settings.playerScale || 1), v = g.players[S.id], lie = S.lie ?? (S.lie = v.fx || v.fz ? Math.atan2(v.fx, v.fz) : 0), out = Math.atan2(-1, 0), cl = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const turn = (a, b, k) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + d * k; }, T1 = S.T1 || 1e9, T2 = S.T2 || 1e9, T3 = S.T3 || 1e9, t = S.t;
  // v176: la barella si ferma accanto al giocatore (dalla parte da cui arriva), scende a terra, lui ci passa sopra di lato, poi si alza con lui sopra
  const vx = S.vx ?? v.x, vz = S.vz ?? v.z, HB = 0.98 * sc, side = Math.cos(lie) > 0 ? -1 : 1, bx = vx - Math.sin(lie) * HB, bz = vz - Math.cos(lie) * HB, PX = bx + Math.cos(lie) * side * 0.95 * sc, PZ = bz - Math.sin(lie) * side * 0.95 * sc;
  const u = (t - T1) / (T2 - T1), down = t < T1 ? 0 : cl(0, 0.27, u) * (1 - cl(0.68, 1, u)), on1 = cl(0.3, 0.62, u), carry = t >= T2, go = carry ? (t - T2) / (T3 - T2) : 0;
  const a0 = Math.atan2(PX - S.sx, PZ - S.sz), flip = Math.cos(lie - a0) < 0 ? Math.PI : 0, ang = t < T1 ? turn(a0, lie + flip, cl(T1 - 1.1, T1 - 0.45, t)) : turn(lie, Math.cos(lie - out) < 0 ? out + Math.PI : out, cl(0, 0.8, t - T2)) + flip; // piu' corto possibile: niente mezzo giro
  const TA = T1 - 0.45, k0 = Math.min(1, t / TA), sl = 1.25 * sc * (1 - cl(TA, T1, t)), QX = PX + Math.cos(lie) * side * sl, QZ = PZ - Math.sin(lie) * side * sl; // arriva largo, gia' parallelo, e si accosta di lato
  const cx = t < T1 ? S.sx + (QX - S.sx) * k0 : PX + (-HW - 2.5 - PX) * go, cz = t < T1 ? S.sz + (QZ - S.sz) * k0 : PZ + (S.sz - PZ) * go, low = 0.5 * down;
  STR.gr.position.set(cx, -low * sc, cz); STR.gr.rotation.y = ang; STR.gr.scale.setScalar(sc);
  const fx = Math.sin(ang), fz = Math.cos(ang), moving = t < T1 || carry, now = performance.now() / 1000;
  STR.medics.forEach((m, i) => { const d = (i ? -1 : 1) * 1.75 * sc; m.root.position.set(cx + fx * d, 0, cz + fz * d); m.root.rotation.y = moving ? (carry ? Math.atan2(-HW - 2.5 - PX, S.sz - PZ) : a0) : ang + (i ? 0 : Math.PI);
    if (!moving) m.root.rotation.y = ang + (i ? 0 : Math.PI); pose(m, { state: 'run', speed: moving ? 3.5 : 0, anim: now * 7 + i }); m.shoulders[0].rotation.x = m.shoulders[1].rotation.x = -0.35 - 0.35 * down; m.elbows[0].rotation.x = m.elbows[1].rotation.x = -0.4 * (1 - down);
    if (down > 0) { m.body.position.y = -0.42 * down; m.body.rotation.x = 0.5 * down; for (const q of [0, 1]) { m.hips[q].rotation.x = -1.25 * down; m.knees[q].rotation.x = 1.9 * down; } } });
  const vm = meshes[S.id]; if (vm && t >= T1) { const la = ang - flip, qx = bx + (cx - bx) * on1, qz = bz + (cz - bz) * on1, by = (0.36 - low) * sc; vm.root.position.set(qx + Math.sin(la) * HB, Math.max(0, by) * on1 + Math.sin(Math.PI * on1) * 0.12 * sc, qz + Math.cos(la) * HB); vm.root.rotation.y = la; }
}
let jkToss = null; const jkBundle = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.32), new THREE.MeshLambertMaterial({ color: 0x333333 })); jkBundle.visible = false; scene.add(jkBundle);
function drawFrame(g = game) {
  updatePuffs(g);
  g.players.forEach((p, i) => {
    const m = meshes[i];
    const show = !p.c5out && !(p.off && Math.abs(p.x) > HW + 4) && !(p.x < -(HW + 6.2)); // v120: calcio a 5: i 6 fuori dal campo non si vedono (restavano fermi dietro la porta) // v90b: appena entrati nel sottopassaggio non si vedono piu' (il tunnel non e' trasparente)
    m.root.visible = show; m.blob.visible = show && settings.sprites === 'swos'; // v54: con gli omini 3D l'ombra la fa il sole
    const att = g.teams[p.team].attack;
    // v54: il corpo in tuffo e' centrato dove il gioco "sente" il portiere: mani un po' avanti, gambe dietro
    const diving = p.role === 'GK' && (p.state === 'dive' || (p.state === 'down' && p.afterDive));
    const dsx = diving ? (p.diveDir || Math.sign(p.fx) || 1) : 0;
    m.dOff = (m.dOff || 0) + ((diving ? -dsx * 1.5 : 0) - (m.dOff || 0)) * Math.min(1, poseDt * 18);
    m.root.position.set(p.x + m.dOff, p.ty || 0, p.z); // v168: sollevato dal tornado
    m.blob.position.set(p.x + 0.38, 0.015, p.z + 0.3); // ombra spostata in diagonale
    m.root.rotation.set(0, Math.atan2(p.fx, p.fz), 0);
    if (diving) m.root.rotation.y = Math.atan2(0, att);
    else if (p.state === 'run') tipsy(m, p.id);
    let throwin = 0;
    if (g.mode === 'restart' && g.restart.type === 'throw' && !S.C5 && g.restart.taker === p.id && g.restart.placed && !g.restart.walk) { /* v104: le braccia si alzano solo sul punto di rimessa */ throwin = 1; throwVis = { id: p.id, t: performance.now() }; }
    else if (throwVis && throwVis.id === p.id && performance.now() - throwVis.t < 380) throwin = 0.001;
    const writhe = p.state === 'down' && p.hurt > 0 ? (Math.floor((g.time || 0) * 1000 / 280) % 2) : null; // v36: l'infortunato si contorce
    const extra = { diveSide: diving ? -dsx * att : -Math.sign(p.vx * att || 1), holding: !diving && !!(g.gkHold && g.gkHold.id === p.id), throwin, hurt: writhe, mood: p.burn > 0 && !p.mood ? 'burn' : p.mood, ph: p.id * 1.3, raised: p.five || false, react: p.react || null };
    if (settings.sprites === 'swos' && sprites[i]) {
      m.root.visible = false;
      if (show) updateSprite(sprites[i], p.x, p.z, p.fx, p.fz, p.state, p.anim, Math.hypot(p.vx, p.vz), { ...extra, diveSide: Math.sign(p.vx) || 1 });
      else sprites[i].spr.visible = false;
      return;
    }
    if (sprites[i]) sprites[i].spr.visible = false;
    m.lean = (m.lean || 0) + ((p.role === 'GK' && !diving && p.lean && game === g ? p.lean : 0) - (m.lean || 0)) * Math.min(1, poseDt * 9); /* v127: intuito: il portiere sposta il peso verso il lato del tiro */
    if (Math.abs(m.lean) > 0.01) m.root.position.x += m.lean * 0.09;
    pose(m, { state: diving ? 'dive' : p.state, lean: -m.lean * att, anim: p.anim, speed: Math.hypot(p.vx, p.vz), hT: p.hT, ...extra });
    if (p.state === 'run' && !diving) tipsyRun(m, p.id, Math.hypot(p.vx, p.vz), p.anim || 0, !p.mood && !extra.holding && !throwin && !extra.raised);
    if (m.jk && !m.jkOff) { // v109: chi entra si toglie la giacca della tuta a bordo campo (una manica alla volta, braccia basse) e la lancia in panchina
      const sq = g.subSeq, ent = !!sq && sq.list.some(o => o.pid === i) && (sq.phase === 'start' || sq.phase === 'walk'), k = ent && sq.phase === 'walk' ? sq.t / 0.8 : 0; // v110: tutti quelli che entrano insieme
      if (!ent || k >= 1) { m.jkOff = true; for (const o of m.jk.all) o.visible = false; if (ent || k >= 1) jkToss = { t0: performance.now() / 1000, x: p.x, z: p.z, team: p.team }; }
      else if (k > 0) { if (k < 0.45) { m.shoulders[0].rotation.set(0.7 * Math.sin(k / 0.45 * Math.PI), 0, 0.3); m.elbows[0].rotation.x = -0.3; } else { m.shoulders[1].rotation.set(0.7 * Math.sin((k - 0.45) / 0.55 * Math.PI), 0, -0.3); m.elbows[1].rotation.x = -0.3; }
        for (const o of m.jk.side[0]) o.visible = k < 0.45; } }
  });
  { const J = jkToss, tt = J ? performance.now() / 1000 - J.t0 : 9; jkBundle.visible = tt < 0.55 && settings.sprites !== 'swos'; // la giacca vola sulla panchina
    if (jkBundle.visible) { const k = tt / 0.55, bx = S.BENCH.x - 0.4, bz = S.BENCH.z[J.team]; jkBundle.position.set(J.x + (bx - J.x) * k, 1.2 + Math.sin(k * Math.PI) * 1.2 - k * 0.6, J.z + (bz - J.z) * k); jkBundle.rotation.set(k * 5, k * 3, 0); jkBundle.material.color.setHex(new THREE.Color((TEAM_COLORS[J.team] || {}).shirt ?? 0x333333).multiplyScalar(0.5).getHex()); } }
  // v103: a fine tempo l'arbitro entra a prendere il pallone (g.bref)
  const F = g.fref, r = g.ref || (g.bref ? { ...g.bref, state: g.bref.state === 'wait' || g.bref.state === 'pick' ? 'stand' : 'walk' } : F && !g.so && (g.mode !== 'halftime' || g.htBack) && g.mode !== 'fulltime' && F.x > -(HW + 6.2) ? { ...F, state: F.v > 0.4 ? 'walk' : 'stand', field: true } : null); // v106: al rientro esce dal tunnel
  refMesh.root.visible = !!r; refMesh.blob.visible = false;
  if (r) {
    refMesh.root.position.set(r.x, r.ty || 0, r.z); refMesh.blob.position.set(r.x + 0.15, 0.015, r.z + 0.1);
    const walking = r.state !== 'show' && r.state !== 'stand' && !r.still;
    // v51: quando mostra il cartellino l'arbitro si gira verso di noi e lo alza bene in vista (prima era di profilo: una riga)
    const ry = r.state !== "show" ? Math.atan2(r.fx, r.fz) : Math.atan2(camera.position.x - r.x, camera.position.z - r.z);
    refMesh.root.rotation.set(0, ry, 0); tipsy(refMesh, 31);
    pose(refMesh, { state: r.tw || r.down > 0 ? 'down' : 'run', anim: intro && r.anim != null ? r.anim : (g.time || 0) * 6.25, /* v108: nell'ingresso in campo le gambe vanno col tempo del filmato */ speed: walking ? (r.field && r.v != null ? Math.max(2, r.v) : 6) : 0, raised: r.state === 'show' ? 'card' : false }); // v51: tempo di gioco: in pausa si ferma
    tipsyRun(refMesh, 31, walking && r.state !== 'show' ? 5 : 0, (g.time || 0) * 6.25, false);
    { const wt = performance.now() / 1000 - whistleGT; // v105: fischio: mano alla bocca col gomito piegato e il braccio vicino al corpo, poi giu'
      if (wt > -0.05 && wt < 0.9 && r.state !== 'show') { const k = Math.min(1, Math.sin(Math.min(1, wt / 0.9) * Math.PI) * 1.6);
        refMesh.shoulders[1].rotation.set(-0.55 * k, 0, -0.35 * k); refMesh.elbows[1].rotation.x = -2.3 * k; } }
    if (g.bref && g.bref.state === 'carry') { refMesh.shoulders[1].rotation.set(-0.25, 0, -0.15); refMesh.elbows[1].rotation.x = -1.35; } // palla tenuta in mano, braccio piegato lungo il fianco
    const up2 = r.card !== 'red2' ? 1 : r.t < 1 ? 1 : r.t < 1.25 ? 1 - (r.t - 1) / 0.25 : r.t < 1.45 ? 0 : Math.min(1, (r.t - 1.45) / 0.25); // v151: doppia ammonizione: giallo, braccio giu', rosso
    if (r.state === 'show' && up2 < 1) { const k = up2 * up2 * (3 - 2 * up2); refMesh.shoulders[1].rotation.set(-Math.PI * k, 0, -0.12); refMesh.elbows[1].rotation.x = -0.7 * (1 - k); }
    cardMesh.visible = r.state === 'show' && up2 > 0.12;
    cardMesh.material.color.setHex(r.card === 'yellow' || (r.card === 'red2' && r.t < 1.35) ? 0xffe000 : 0xe01010); // v117: secondo giallo: giallo e poi rosso
    if (r.state === 'show') { refMesh.root.updateMatrixWorld(true); cardMesh.lookAt(camera.position); }
  }
  if (g === game) drawBench(g);
  refSprite.spr.visible = false;
  if (r && settings.sprites === 'swos') {
    refMesh.root.visible = false;
    updateSprite(refSprite, r.x, r.z, r.state === 'show' ? 0 : r.fx, r.state === 'show' ? 1 : r.fz, 'run', (g.time || 0) * 6.25, r.state !== 'show' ? 6 : 0, { raised: r.state === 'show', diveSide: 1, card: r.state === 'show' ? r.card : null }); // v43: cartellino visibile anche con gli sprite
  }
  const b = S.shownBall(g); // v40: la palla uscita continua a vedersi
  // v87: in 2D palla piu' piccola, nella stessa proporzione degli sprite di SWOS
  { const bs = 0.69; ballMesh.scale.setScalar(bs); ballMesh.position.set(b.x, b.y + 0.26 * bs, b.z); }
  if (g.bref && g.bref.state === 'carry' && refMesh.root.visible) { refMesh.root.updateMatrixWorld(true); const hp = refMesh.elbows[1].localToWorld(new THREE.Vector3(0, -0.3, 0.1)); ballMesh.position.copy(hp); } // v105: il pallone e' davvero nella mano dell'arbitro // v87: palla alla misura di SWOS (circa 36 cm sul campo), in 3D e in 2D
  if (g.mode === 'restart' && g.restart.type === 'throw' && !S.C5) { // palla tra le mani, sopra la testa
    const tk = g.players[g.restart.taker], sc = playerScale * (settings.playerScale || 1) * ((meshes[g.restart.taker] || {}).tall || 1);
    ballMesh.position.set(tk.x - tk.fx * 0.12 * sc, 2.2 * sc, tk.z - tk.fz * 0.12 * sc);
  }
  // v40: portiere con la palla stretta al petto (come in SWOS); con gli sprite la palla e' disegnata nella figura
  ballMesh.visible = true;
  if (g.gkHold && g.players[g.gkHold.id]) {
    const gk = g.players[g.gkHold.id], sc = playerScale * (settings.playerScale || 1) * ((meshes[g.gkHold.id] || {}).tall || 1);
    ballMesh.position.set(gk.x + gk.fx * 0.3 * sc, 1.1 * sc, gk.z + gk.fz * 0.3 * sc);
    { const M = meshes[g.gkHold.id]; if (M && M.root.visible && settings.sprites !== 'swos') { M.root.updateMatrixWorld(true); const p0 = M.elbows[0].localToWorld(new THREE.Vector3(0, -0.26, 0)), p1 = M.elbows[1].localToWorld(new THREE.Vector3(0, -0.26, 0)); ballMesh.position.copy(p0.add(p1).multiplyScalar(0.5)); ballMesh.position.y += 0.02; } } // v177: il pallone sta davvero fra le mani (prima era 35 cm piu' sotto)
    if (settings.sprites === 'swos') ballMesh.visible = false;
  }
  ballMesh.rotation.x += b.vz * 0.05; ballMesh.rotation.z -= b.vx * 0.05;
  const rpG = spaceOn() ? replayGoal(g === game ? null : replay || pauseBg) : null;
  SPACE.see = rpG ? rpG.t < 0 && Math.abs(g.ball.z) > HL - 20 && Math.abs(g.ball.x) < 16 : !!(game && game.mode !== 'goal' && (camBehind() || (Math.abs(game.ball.z) > HL - 20 && Math.abs(game.ball.x) < 16))); // v92: trasparente quando la palla e' vicino alla porta, in ogni inquadratura
  SPACE.update(menuName || noteOpen ? 0 : poseDt, g, ballMesh, g === game && !replay, rpG && rpG.t >= 0 ? rpG : null); // v90: buco nero al gol, buco bianco alla ripresa
  // v34: con gli sprite la palla segue lo stesso ordine di disegno: se e' dietro al giocatore, il corpo la copre
  { const sp = settings.sprites === 'swos', bm = ballMesh.material;
    if (bm.depthTest === sp) { bm.depthTest = !sp; bm.transparent = sp; bm.needsUpdate = true; }
    let bz = b.z;
    if (g.mode === 'restart' && g.restart.type === 'throw' && !S.C5) bz = g.players[g.restart.taker].z - 0.05; // tra le mani, dietro la testa
    if (g.gkHold && g.players[g.gkHold.id]) bz = g.players[g.gkHold.id].z + 0.3; // v40: davanti al portiere, sempre visibile
    ballMesh.renderOrder = sp ? 1000 + bz * 10 : 0; }
  updateInjuryCross(g);
  drawStretcher(g);
  ballShadow.visible = settings.sprites === 'swos';
  ballShadow.position.set(b.x + b.y * 0.25, 0.016, b.z + b.y * 0.15);
  const ss = Math.max(0.4, 1 - b.y * 0.08); ballShadow.scale.setScalar(ss);
  let cp = g.players[g.controlled];
  // v90: rigore contro: il rombo va sul tuo portiere (con la leva scegli il lato del tuffo, il fuoco non serve)
  const penAg = (g.mode === 'restart' && g.restart && g.restart.type === 'penalty' && g.restart.team === 1) || (g.mode === 'play' && g.kick && g.kick.penalty && g.kick.team === 1 && !g.kick.touched);
  if (penAg && (!g.solo || g.players[g.solo.id].role === 'GK')) { const gk = g.players.find(q => q.team === 0 && q.role === 'GK' && !q.off); if (gk) cp = gk; }
  // v90: stanchezza: verde, giallo, rosso, rosso lampeggiante (rischio infortunio)
  { const fat = !!(g.cfg && g.cfg.fatigue), en = fat ? (cp.en ?? 1) : 1, col = en > 0.6 ? 0x6fe36f : en > 0.35 ? 0xffd23a : 0xff3b30;
    marker.material.color.setHex(fat ? col : 0xffffff);
    marker.material.opacity = 1; if (fat && en < 0.12 && Math.floor(performance.now() / 180) % 2) marker.material.color.setHex(0x661010); }
  soloShow(); // v131
  marker.visible = g.mode !== 'fulltime' && g.mode !== 'replay' && !intro && !(g.stretcher && g.stretcher.id === g.controlled); // v109: niente rombo durante l'ingresso in campo
  marker.position.set(cp.x, 2.75 + Math.sin(performance.now() / 180) * 0.08, cp.z);
  marker.rotation.y = performance.now() / 400;
  { const tk = tagKey(); const hasB = q => g.dribbler === q.id || !!(g.gkHold && g.gkHold.id === q.id); markerShell.visible = cp.team === 0 && isTagged(tk, cp.name) && hasB(cp); let k = 0; /* v109: la cornice blu solo quando il giocatore marcato ha la palla */ // v105: rombo con cornice blu sui giocatori marcati
    for (const p of g.players) if (p.team === 0 && !p.off && p !== cp && k < tagMarks.length && isTagged(tk, p.name) && hasB(p) && Math.abs(p.x) < HW + 4) { const m = tagMarks[k++];
      m.visible = marker.visible && settings.sprites !== 'swos'; m.position.set(p.x, 2.75, p.z); m.rotation.y = performance.now() / 400; }
    for (; k < tagMarks.length; k++) tagMarks[k].visible = false; }
}

let lastShotT = -9, prevBallVy = 0, audPrevMode = null;
function handleEvents() {
  for (const e of game.events) {
    leagueEvent(e); buzzFor(e);
    if (e.type === 'injury' && cup && cup.playing && game.players[e.player] && game.players[e.player].team === 0) cup.injNow.add(game.players[e.player].name);
    // v62: suoni
    if (e.type === 'soloAuto' && autoHint !== game) { autoHint = game; message('PARATA AUTOMATICA: LEVA E FUOCO PER TUFFARTI BENE', 2.5); } // v140: una volta a partita
    if (game.solo) { const id = game.solo.id, me = game.players[id]; // v131: il peso nella squadra cambia con quello che fai
      if (e.type === 'card' && e.card !== 'yellow' && e.player === id) setTimeout(() => message('ESPULSO: LA PARTITA CONTINUA SENZA DI TE', 3), 2200); }
    if (e.type === 'kick') { const k = e.kind; if (k === 'shot' || k === 'punt' || k === 'cross' || k === 'lob') A.sKick(k === 'shot' ? 0.95 : 0.75); else A.sKick(0.45, true); if (k === 'shot') lastShotT = game.time; }
    else if (e.type === 'header') A.sHeader();
    else if (e.type === 'slide') A.sSlide(['BAGNATO', 'FANGOSO'].includes(game.cfg.pitchType));
    else if (e.type === 'tackled') A.sTackle();
    else if (e.type === 'save') { A.sSave(e.catch); if (game.time - lastShotT < 2.5) { A.crowdOoh(); markHL('save', 'PARATA', 3); } }
    else if (e.type === 'dive') A.sDive();
    else if (e.type === 'post' || e.type === 'bar') { A.sPost(); A.crowdOoh(); markHL('post', e.type === 'bar' ? 'TRAVERSA' : 'PALO', 4); }
    else if (e.type === 'goal') { A.sNet(); A.crowdGoal(); { const p = game.players[e.by]; markHL('goal', (p && p.team !== e.team ? 'AUTOGOL · ' : 'GOL · ') + (p ? p.name : ''), 5); } }
    else if (e.type === 'five') { } // v117: niente piu' suono (sembrava un colpo al pallone)
    else if (e.type === 'foul') A.crowdBoo();
    else if (e.type === 'card' && e.card !== 'yellow') A.crowdBoo();
    if (e.type === 'card') { const p = game.players[e.player]; markHL('card', (e.card === 'yellow' && !e.second ? 'AMMONIZIONE · ' : 'ESPULSIONE · ') + (p ? p.name : ''), e.card === 'yellow' && !e.second ? 1 : 3); }
    else if (e.type === 'out' && game.time - lastShotT < 2 && Math.abs(game.ball.z) > S.PITCH.L / 2 - 1 && Math.abs(game.ball.x) < 14) A.crowdOoh();
    else if (e.type === 'fulltime' || e.type === 'halftime') { A.crowdCheer(); }
    if (e.type === 'goal') { const p = game.players[e.by]; message(p && p.team !== e.team ? `AUTOGOAL!  ${p.name}` : `GOL!  ${p ? p.name : ''}`, 2.4); whistle('short', 0.9); if (settings.goalReplay !== 'off' && !(match && match.train)) { pendingGoalReplay = 4.2; /* v124: in allenamento niente replay */ goalMark = { abs: recTotal, by: e.by }; } } // v57: prima l'esultanza, poi il replay
    else if (e.type === 'trainClear') { if (e.mine) { trNote = e.gk ? 'PARATA!' : 'RECUPERO!'; message(trNote + ' PUNTO TUO', 1.8); } } /* v126 */
    else if (e.type === 'trainPen') message(e.team === 0 ? 'RIGORE: VALE COME GOL!' : 'RIGORE: VALE COME GOL SUBITO', 2.2); /* v124 */
    else if (e.type === 'bicycle') { message('ROVESCIATA!', 1.2); markHL('bicycle', 'ROVESCIATA', 2); }
    else if (e.type === 'halftime' && e.extra) { message(e.half === game.cfg.periods ? 'PAREGGIO · SI VA AI SUPPLEMENTARI' : 'FINE 1° TEMPO SUPPLEMENTARE', 3); whistle('short'); whistle('long', 0.5); }
    else if (e.type === 'shootout') { resize(); message(`CALCI DI RIGORE · INIZIA ${game.teams[e.first].name}`, 3); whistleEnd(); openSoOrder(); } // v115: prima scegli l'ordine dei rigoristi
    else if (e.type === 'sokick') { message(`RIGORE ${game.teams[e.team].name} · ${e.name}`, 2.2); }
    else if (e.type === 'soresult') { message(e.scored ? `GOL! ${e.goals[0]} - ${e.goals[1]}` : `SBAGLIATO! ${e.goals[0]} - ${e.goals[1]}`, 2); if (e.scored) { A.sNet(); A.crowdGoal(); } else A.crowdOoh(); }
    else if (e.type === 'meteorS') { spawnMeteor(e.x, e.z, e.T); A.sWhoosh(); }
    else if (e.type === 'burn') { for (let i = 0; i < 4; i++) spawnSmoke(e.x, 0.15, e.z); if (e.id === game.controlled) buzz(40); }
    else if (e.type === 'meteor') { bigMeteor(e.x, e.z, e.T); A.sWhoosh(); } // v168
    else if (e.type === 'quake') { message('TERREMOTO!', 1.6); buzz([420, 70, 260, 60, 160]); }
    else if (e.type === 'twister') { if (e.ref) message('L\'ARBITRO È FINITO NEL TORNADO!', 1.8); if (e.ball || e.id === game.controlled) buzz([30, 40, 30, 40, 30, 40, 30]); A.sWhoosh(); }
    else if (e.type === 'cfoul') { if (e.libero) message('TIRO LIBERO!', 2.2); else if (e.n === 5) message(`QUINTO FALLO ${game.teams[e.team].name}: DAL PROSSIMO È TIRO LIBERO`, 2.8); }
    else if (e.type === 'tornado') { message('ATTENZIONE: TORNADO!', 2); A.sWind(); }
    else if (e.type === 'halftime') { message(`FINE ${e.half}° TEMPO`, 3); whistle('short'); whistle('long', 0.5); }
    else if (e.type === 'allIn' && !e.final) { if (rec) { recDownload(true); recStart(); } } // v94: registro del tempo salvato quando sono tutti nel tunnel (v38: uno per tempo)
    else if (e.type === 'secondhalf') { const P = game.cfg.periods; message(game.half > P ? `${game.half - P}° TEMPO SUPPLEMENTARE` : '2° TEMPO', 2.4); }
    else if (e.type === 'sub') { const t = game.teams[e.team].name; message(`CAMBIO ${t}: ESCE ${e.outName} · ENTRA ${e.inName}`, 2.4); rebuildPlayer(e.id); buildBenchFigures(); }
    else if (e.type === 'turnLoss' && e.id === game.controlled) { /* palla persa girando: nessuna scritta, come in SWOS */ }
    else if (e.type === 'offside') { message('FUORIGIOCO!', 1.4); whistle('short'); lineFlag = { t: performance.now() / 1000, half: Math.sign(game.ball.z) || 1 }; }
    else if (e.type === 'foul') { message(e.penalty ? 'RIGORE!' : 'FALLO!', 1.4); whistle('short'); }
    else if (e.type === 'card') { const p = game.players[e.player]; message(e.card === 'yellow' ? `AMMONITO  ${p.name}` : (e.second ? `SECONDO GIALLO · ESPULSO  ${p.name}` : `ESPULSO  ${p.name}`), 2, e.second ? 'yr' : e.card); }
    else if (e.type === 'fulltime') whistleEnd(), message(`FINALE  ${game.teams[0].name} ${game.score[0]} - ${game.score[1]} ${game.teams[1].name}` + (game.soOver ? `  (RIGORI ${game.soOver.goals[0]}-${game.soOver.goals[1]})` : ''), 999);
    else if (e.type === 'stoppage') { if (e.show) { message(`RECUPERO  +${e.minutes}'`, 2.2); stopBoard = { n: e.minutes, t0: performance.now() / 1000 }; } }
    else if (e.type === 'injuredOut') { // v103: infortunio grave nella tua squadra: si apre la panchina con lui gia' segnato, scegli tu chi entra (o chiudi e giochi in 10)
      setTimeout(() => { if (!started || replay) return; openBench(); bn.out = e.player; renderBench(); message(`${game.players[e.player].name.toUpperCase()} INFORTUNATO · SCEGLI CHI ENTRA (o chiudi e giochi in 10)`, 3.5); }, 300); }
    else if (e.type === 'injury') { const p = game.players[e.player], nm = p.name; setTimeout(() => message(e.grave ? `INFORTUNIO GRAVE · ${nm} ESCE IN BARELLA` : `INFORTUNATO  ${nm}`, 2), 1500); }
    else if (e.type === 'gkDrop') message('IL PORTIERE METTE LA PALLA A TERRA', 1.4);
    else if (e.type === 'post') message('PALO!', 1);
    else if (e.type === 'bar') message('TRAVERSA!', 1);
  }
}

// ---------- radar ----------
// 16:9: riquadro semitrasparente sopra il campo
// v140: la tua zona sul radar: verde se ci sei (o hai un buon motivo per starne fuori), gialla se devi tornarci
function radarZone(c, P) { const Z = game.solo && game.solo.zone; if (!Z || !started) return; const o = P(Z.x, Z.z), e = P(Z.x + Z.rx, Z.z + Z.rz), ok = Z.in || Z.ex;
  c.beginPath(); c.ellipse(o[0], o[1], Math.abs(e[0] - o[0]), Math.abs(e[1] - o[1]), 0, 0, Math.PI * 2); c.fillStyle = ok ? 'rgba(80,255,80,.32)' : 'rgba(255,210,58,.42)'; c.fill(); c.lineWidth = 3; c.strokeStyle = ok ? '#6fff6f' : '#ffd23a'; c.stroke(); }
// v172: il tornado nel radar: una spirale che gira
function radarTor(c, P, k = 1) {
  const T = game.tornado; if (!T) return; const [x, y] = P(Math.max(-HW, Math.min(HW, T.x)), Math.max(-HL, Math.min(HL, T.z))), a0 = (game.time || 0) * 7;
  c.save(); c.lineCap = 'round'; for (const [w, col] of [[5 * k, 'rgba(0,0,0,.7)'], [2.6 * k, '#7fe9ff']]) { c.lineWidth = w; c.strokeStyle = col; for (const s of [0, Math.PI]) { c.beginPath(); for (let i = 0; i <= 14; i++) { const a = a0 + s + i * 0.34, r = (1 + i * 0.85) * k; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.stroke(); } } c.restore();
}
function drawRadarOverlay(c, Wc, Hc) {
  if (tvMode()) { drawRadarTv(c, Wc, Hc); return; }
  const pad = 16, rw = Wc - pad * 2, rh = Hc - pad * 2, x0 = pad, y0 = pad;
  const mx = x => x0 + (x + HW) / W * rw, mz = z => y0 + (z + HL) / L * rh;
  // fondo opaco tipo vetro smerigliato (la sfocatura la fa il CSS)
  c.fillStyle = 'rgba(8,20,8,.28)'; c.beginPath(); c.roundRect(0, 0, Wc, Hc, 14); c.fill();
  c.fillStyle = 'rgba(40,110,40,.2)'; c.fillRect(x0, y0, rw, rh);
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.strokeRect(x0, y0, rw, rh);
  c.beginPath(); c.moveTo(x0, mz(0)); c.lineTo(x0 + rw, mz(0)); c.stroke();
  for (const sgn of [-1, 1]) {
    const za = mz(sgn * HL), zb = mz(sgn * (HL - S.PITCH.boxD));
    c.strokeRect(mx(-S.PITCH.boxW / 2), Math.min(za, zb), mx(S.PITCH.boxW / 2) - mx(-S.PITCH.boxW / 2), Math.abs(zb - za));
  }
  c.save(); c.beginPath(); c.rect(x0, y0, rw, rh); c.clip();
  c.strokeStyle = 'rgba(255,233,74,.65)';
  c.strokeRect(mx(cam.x - cam.viewW / 2), mz(cam.z - cam.len / 2), cam.viewW / W * rw, cam.len / L * rh);
  radarZone(c, (x, z) => [mx(x), mz(z)]); c.restore(); radarTor(c, (x, z) => [mx(x), mz(z)]);
  for (const p of game.players) {
    if (p.off) continue;
    c.fillStyle = radarCol(p.team);
    c.beginPath(); c.arc(mx(p.x), mz(p.z), 5.5, 0, Math.PI * 2); c.fill();
    c.strokeStyle = p.id === game.controlled ? '#ffff60' : 'rgba(0,0,0,.6)'; c.lineWidth = p.id === game.controlled ? 3 : 1.5; c.stroke();
  }
  c.fillStyle = '#fff'; c.beginPath(); c.arc(mx(game.ball.x), mz(game.ball.z), 4, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#000'; c.lineWidth = 1.5; c.stroke();
}

// v51: radar orizzontale (telecamera TV): come la vede la telecamera, la tribuna di fronte in alto
function drawRadarTv(c, Wc, Hc) {
  const pad = 14, rw = Wc - pad * 2, rh = Hc - pad * 2, x0 = pad, y0 = pad;
  const P = (x, z) => [x0 + (HL - z) / L * rw, y0 + (x + HW) / W * rh];
  c.fillStyle = 'rgba(8,20,8,.28)'; c.beginPath(); c.roundRect(0, 0, Wc, Hc, 12); c.fill();
  c.fillStyle = 'rgba(40,110,40,.2)'; c.fillRect(x0, y0, rw, rh);
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.strokeRect(x0, y0, rw, rh);
  const m = P(0, 0); c.beginPath(); c.moveTo(m[0], y0); c.lineTo(m[0], y0 + rh); c.stroke();
  c.beginPath(); c.arc(m[0], m[1], 9.15 / W * rh, 0, Math.PI * 2); c.stroke();
  for (const sgn of [-1, 1]) {
    const a = P(-S.PITCH.boxW / 2, sgn * HL), b = P(S.PITCH.boxW / 2, sgn * (HL - S.PITCH.boxD));
    c.strokeRect(Math.min(a[0], b[0]), a[1], Math.abs(b[0] - a[0]), b[1] - a[1]);
  }
  c.save(); c.beginPath(); c.rect(x0, y0, rw, rh); c.clip(); radarZone(c, P); c.restore(); radarTor(c, P);
  for (const p of game.players) {
    if (p.off) continue;
    const q = P(p.x, p.z);
    c.fillStyle = radarCol(p.team);
    c.beginPath(); c.arc(q[0], q[1], 5.5, 0, Math.PI * 2); c.fill();
    c.strokeStyle = p.id === game.controlled ? '#ffff60' : 'rgba(0,0,0,.6)'; c.lineWidth = p.id === game.controlled ? 3 : 1.5; c.stroke();
  }
  const q = P(game.ball.x, game.ball.z);
  c.fillStyle = '#fff'; c.beginPath(); c.arc(q[0], q[1], 4, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#000'; c.lineWidth = 1.5; c.stroke();
}

// 4:3: radar nella banda laterale
function drawRadar() {
  if (!radarW) return;
  const c = radarCv.getContext('2d'), Wc = radarCv.width, Hc = radarCv.height;
  const B = document.body.classList;
  c.clearRect(0, 0, Wc, Hc);
  if (radarOverlay) { drawRadarOverlay(c, Wc, Hc); return; }
  if (B.contains('frame-tv')) { c.fillStyle = 'rgba(0,0,0,.25)'; }
  else if (B.contains('frame-blur')) { c.fillStyle = 'rgba(0,0,0,.25)'; }
  else c.fillStyle = B.contains('frame-black') ? '#000' : '#12201a';
  c.fillRect(0, 0, Wc, Hc);
  let rh = Hc * 0.7, rw = rh * W / L;
  if (rw > Wc - 24) { rw = Wc - 24; rh = rw * L / W; }
  const x0 = (Wc - rw) / 2, y0 = (Hc - rh) / 2;
  const mx = x => x0 + (x + HW) / W * rw, mz = z => y0 + (z + HL) / L * rh;
  c.fillStyle = 'rgba(30,90,30,.85)'; c.fillRect(x0, y0, rw, rh);
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; c.strokeRect(x0, y0, rw, rh);
  c.beginPath(); c.moveTo(x0, mz(0)); c.lineTo(x0 + rw, mz(0)); c.stroke();
  for (const sgn of [-1, 1]) {
    const za = mz(sgn * HL), zb = mz(sgn * (HL - S.PITCH.boxD));
    c.strokeRect(mx(-S.PITCH.boxW / 2), Math.min(za, zb), mx(S.PITCH.boxW / 2) - mx(-S.PITCH.boxW / 2), Math.abs(zb - za));
  }
  // zona inquadrata
  c.save(); c.beginPath(); c.rect(x0 - 10, y0 - 10, rw + 20, rh + 20); c.clip();
  c.strokeStyle = 'rgba(255,233,74,.7)';
  c.strokeRect(mx(cam.x - cam.viewW / 2), mz(cam.z - cam.len / 2), cam.viewW / W * rw, cam.len / L * rh);
  c.restore(); radarTor(c, (x, z) => [mx(x), mz(z)]);
  for (const p of game.players) {
    if (p.off) continue;
    c.fillStyle = radarCol(p.team);
    c.beginPath(); c.arc(mx(p.x), mz(p.z), 5, 0, Math.PI * 2); c.fill();
    if (p.id === game.controlled) { c.strokeStyle = '#ffff60'; c.lineWidth = 2; c.stroke(); }
  }
  c.fillStyle = '#fff'; c.beginPath(); c.arc(mx(game.ball.x), mz(game.ball.z), 3.5, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffe94a'; c.font = 'bold 20px Arial'; c.textAlign = 'center'; c.fillText('RADAR', Wc / 2, y0 - 14);
  if (B.contains('frame-tv')) {
    // manopole del vecchio televisore sotto il radar
    for (const k of [0, 1]) {
      const kx = Wc / 2 + (k ? 1 : -1) * Math.min(40, Wc * 0.2), ky = y0 + rh + 70;
      const gr = c.createRadialGradient(kx - 6, ky - 6, 2, kx, ky, 22);
      gr.addColorStop(0, '#8a8a8a'); gr.addColorStop(1, '#2a2a2a');
      c.fillStyle = gr; c.beginPath(); c.arc(kx, ky, 20, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#ddd'; c.lineWidth = 3; c.beginPath(); c.moveTo(kx, ky); c.lineTo(kx + 12 * Math.cos(k ? 0.6 : 2.4), ky - 12 * Math.sin(k ? 0.6 : 2.4)); c.stroke();
    }
    c.fillStyle = '#d9c9a3'; c.font = 'bold 18px Arial'; c.fillText('PEPPE VISION', Wc / 2, y0 + rh + 120);
  }
}

// ---------- fischio (suono generato dal browser) ----------
let audio = null;
function initAudio() { audio = A.audioInit(); audioApply(); } // v62: effetti e pubblico in audio.js
function audioApply() { A.audioSet({ on: settings.audioOn !== false, sfxVol: settings.sfxVol ?? 0.8, crowdVol: settings.crowdVol ?? 0.7, big: curStadium() !== 'small', size: ({ small: 1, mid: 2, big: 3 })[curStadium()] || 1, indoor: !!S.C5, night: curTod() === 'night', wet: game && ['BAGNATO', 'FANGOSO'].includes(game.cfg.pitchType) }); }
let whistleGT = 0; // v105: quando fischia l'arbitro porta la mano alla bocca (gomito piegato, braccio vicino al corpo)
function whistle(kind, delay = 0) { A.sWhistle(kind, delay); whistleGT = performance.now() / 1000 + delay; }
function whistleEnd() { whistle('short', 0); whistle('short', 0.5); whistle('long', 1.0); }

// ---------- registrazione per replay e highlights ----------
// ultimi 10 secondi a 30 fotogrammi al secondo: posizioni e pose di tutti, pallone, arbitro
const REC_FPS = 30, REC_MAX = 40 * REC_FPS, CLIP_SECONDS = 7; // v90: si puo' tornare indietro fino a 40 secondi
let recBuf = [], recTick = 0, recTotal = 0, goalMark = null; // v99: recTotal conta tutti i fotogrammi registrati (per ritrovare il momento del gol)
function recordFrame() {
  if (++recTick % 2) return;
  const g = game;
  recBuf.push({
    m: g.mode === 'restart' && g.restart ? g.restart.type : g.mode, // v127: per far partire i replay dal calcio piazzato
    ball: (bb => ({ x: bb.x, y: bb.y, z: bb.z, vx: bb.vx, vz: bb.vz }))(S.shownBall(g)),
    ps: g.players.map(p => ({ x: p.x, z: p.z, fx: p.fx, fz: p.fz, vx: p.vx, vz: p.vz, state: p.state, anim: p.anim, off: p.off, hurt: p.hurt, ty: p.ty || 0, react: p.react ? { ...p.react } : null })),
    ref: g.ref ? { ...g.ref } : null, gkHold: g.gkHold ? { id: g.gkHold.id } : null,
    attack: g.teams.map(t => t.attack), controlled: g.controlled, minute: S.matchMinute(g),
  });
  recTotal++;
  if (recBuf.length > REC_MAX) recBuf.shift();
  flushHL();
}
// v103: highlights automatici (gol, parate, pali, cartellini, rovesciate) in ordine cronologico, per lo sfondo della pausa
let autoHL = [], pendHL = [], pauseBg = null;
const hlMenu = () => menuName === 'pause' || pauseUnder || ((menuName === 'stats' || menuName === 'pagelle') && statsReturn === 'final'); // menu' con gli highlights sotto
// v109: intervallo: a meta' dell'uscita dissolvenza e menu' dell'intervallo (highlights e musica); alla ripresa si riparte dal rientro gia' a meta'
let htSnap = false;
const fadeEl = (() => { const d = document.createElement('div'); d.id = 'htfade'; document.body.appendChild(d); return d; })();
function fadeBlack(on, instant) { if (instant) { fadeEl.style.transition = 'none'; fadeEl.classList.toggle('on', on); void fadeEl.offsetWidth; fadeEl.style.transition = ''; } else fadeEl.classList.toggle('on', on); }
function breakTick(dt) {
  const g = game; if (!g || replay || g.so || !started || menuName || noteOpen) return;
  if (g.mode === 'halftime' && !g.htBack && !g.htFlow && g.modeT >= 3) { g.htFlow = { ph: 'fo', t: 0 }; fadeBlack(true); }
  const F = g.htFlow; if (F && F.ph === 'fo') { F.t += dt; if (F.t >= 0.5) { F.ph = 'menu'; openHalftime(); fadeBlack(false); } }
}
function openHalftime() {
  const g = game; $('pause').classList.remove('exitmode'); $('pause').classList.add('ht');
  $('pause').querySelector('h2').textContent = `INTERVALLO · ${g.score[0]} - ${g.score[1]}`; $('resume').textContent = g.half >= 2 ? 'Riprendi' : 'Secondo tempo';
  focusIdx.pause = 0; startPauseBg(); showMenu('pause');
}
function htFastForward() { // la partita va avanti senza disegnarla: fine dell'uscita, poi rientro fin quasi ai posti
  const g = game, inp = { dx: 0, dz: 0, fire: false }; let n = 0;
  while (n++ < 60 * 45 && g.mode === 'halftime' && !(g.htBack && g.modeT >= 3.5)) { S.step(g, inp, STEP); recStep(inp); handleEvents(); recordFrame(); }
  g.htFlow = null; htSnap = true; fadeBlack(true, true); setTimeout(() => fadeBlack(false), 60);
}
function markHL(kind, label, prio) {
  if (!game || game.so) return;
  const q = pendHL[pendHL.length - 1];
  if (q && recTotal - q.abs < 2 * REC_FPS) { if (prio > q.prio) Object.assign(q, { kind, label, prio }); return; } // stessa azione: resta la piu' importante
  const a = autoHL[autoHL.length - 1];
  if (a && recTotal - a.abs < 2 * REC_FPS) { if (prio > a.prio) Object.assign(a, { kind, label, prio }); return; }
  pendHL.push({ abs: recTotal, at: recTotal + (kind === 'goal' || kind === 'gol' ? goalTail(1.6) : Math.round(1.6 * REC_FPS)), kind, label, prio, min: S.matchMinute(game) });
}
function flushHL() {
  while (pendHL.length && recTotal >= pendHL[0].at) {
    const q = pendHL.shift(), gi = recBuf.length - (recTotal - q.abs), s0 = clipStart(Math.max(0, gi - 5 * REC_FPS), gi), frames = recBuf.slice(s0);
    if (frames.length < 20) continue;
    autoHL.push({ frames, key: gi - s0, kind: q.kind, label: q.label, prio: q.prio, abs: q.abs, min: q.min });
    if (autoHL.length > 24) { let k = 0; for (let i = 1; i < autoHL.length; i++) if (autoHL[i].prio < autoHL[k].prio) k = i; autoHL.splice(k, 1); } // si tengono le piu' importanti
  }
}
function startPauseBg() {
  pauseBg = null; if (!autoHL.length) { $('pausehl').textContent = ''; return; }
  const list = autoHL.slice().sort((a, b) => a.abs - b.abs);
  pauseBg = { list, i: 0, cam: 'side', t0: 0, pos: 0, frames: list[0].frames, hero: 0 }; setPauseClip(0);
}
function setPauseClip(i) {
  const B = pauseBg, c = B.list[i]; B.i = i; B.frames = c.frames; B.pos = Math.max(0, c.key - 4 * REC_FPS); B.t0 = 0; rc.init = false;
  $('pausehl').innerHTML = `<b>${c.min}'</b> ${c.label} <span>${i + 1}/${B.list.length}</span>`;
}
function advancePauseBg(dt) {
  const B = pauseBg, c = B.list[B.i], slow = B.pos > c.key - 14 && B.pos < c.key + 16; // rallentatore nel momento chiave
  B.pos += dt * REC_FPS * (slow ? 0.3 : 1); B.t0 += dt;
  if (B.pos >= B.frames.length - 1) { setPauseClip((B.i + 1) % B.list.length); rpFlash(); }
}
// v127: inizio pulito di un replay: mai a cavallo di uno stacco (palla o giocatori che saltano) e, da rigore o punizione, dal momento del calcio
function clipStart(s0, gi, sp = true) {
  const jump = (A, B) => Math.hypot(A.ball.x - B.ball.x, A.ball.z - B.ball.z) > 3 || A.ps.some((p, i) => !p.off && B.ps[i] && !B.ps[i].off && Math.hypot(p.x - B.ps[i].x, p.z - B.ps[i].z) > 1.6);
  let from = null; const isSp = f => f.m === 'penalty' || f.m === 'freekick';
  for (let k = Math.min(gi, recBuf.length - 1); k > s0; k--) {
    if (jump(recBuf[k - 1], recBuf[k])) return k;
    if (sp && from == null && isSp(recBuf[k - 1])) from = k - 1;
    if (from != null && (k <= from - 10 || !isSp(recBuf[k - 1]))) return k;
  }
  return s0;
}
const lastClip = (secs = CLIP_SECONDS) => { const n = recBuf.length, s0 = Math.max(0, n - Math.round(secs * REC_FPS)); if (secs > CLIP_SECONDS) return recBuf.slice(s0); const s = clipStart(s0, n - 1, false); return recBuf.slice(n - s >= 1.5 * REC_FPS ? s : s0); };

// ---------- replay: R, automatico dopo il gol, highlights ----------
let replay = null;           // { frames, pos, slow, cam, kind, saved, clips, clipIdx }
let highlights = [];          // azioni salvate (max 12)
let pendingGoalReplay = -1;   // secondi di gioco che mancano al replay automatico del gol
const CAMS = { swos: "Dall'alto", tv: 'TV laterale', goal: 'Dietro la porta', follow: 'Segui la palla' };
const pcam = new THREE.PerspectiveCamera(40, 1, 0.5, 1000);
const rc = { pos: new THREE.Vector3(), look: new THREE.Vector3(), init: false };

// v124: highlights salvati nel browser (IndexedDB, gli ultimi 20), da rivedere dai menu' iniziale, campionato e coppa
const HLDB = {
  db: null,
  open() { return this.db ? Promise.resolve(this.db) : new Promise((res, rej) => { try { const r = indexedDB.open('spos-hl', 1); r.onupgradeneeded = () => r.result.createObjectStore('hl', { keyPath: 'id' }); r.onsuccess = () => res(this.db = r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); },
  async all() { const db = await this.open(); return new Promise(res => { const q = db.transaction('hl').objectStore('hl').getAll(); q.onsuccess = () => res((q.result || []).sort((a, b) => b.id - a.id)); q.onerror = () => res([]); }); },
  async put(e) { const db = await this.open(); return new Promise(res => { const t = db.transaction('hl', 'readwrite'); t.objectStore('hl').put(e); t.oncomplete = () => res(true); t.onerror = () => res(false); }); },
  async del(id) { const db = await this.open(); return new Promise(res => { const t = db.transaction('hl', 'readwrite'); t.objectStore('hl').delete(id); t.oncomplete = () => res(true); t.onerror = () => res(false); }); },
};
function hlPersist(frames) {
  try {
    if (!frames || frames.length < 10 || !game || !match || match.hlLib) return;
    const r2 = v => typeof v === 'number' ? Math.round(v * 100) / 100 : v;
    const fr = frames.map(f => ({ ...f, ball: Object.fromEntries(Object.entries(f.ball).map(([k, v]) => [k, r2(v)])), ps: f.ps.map(p => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, r2(v)]))) }));
    const last = frames[frames.length - 1];
    const e = { id: Date.now(), date: new Date().toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }), t0: match.t0, t1: match.t1, td0: match.td0 || null, td1: match.td1 || null,
      label: `${game.teams[0].name} - ${game.teams[1].name} · ${last && last.minute != null ? last.minute + "'" : ''} · ${game.score[0]}-${game.score[1]}`, pitch: game.cfg.pitchType, stadium: curStadium(), tod: curTod(), c5: !!S.C5, frames: fr };
    HLDB.put(e).then(async () => { const all = await HLDB.all(); for (const x of all.slice(20)) await HLDB.del(x.id); }).catch(() => {});
  } catch (err) {}
}
let hlBackTo = 'menu', hlSaved = null;
async function openHLLib(back) {
  if (back) hlBackTo = back;
  const list = $('hllist'); list.innerHTML = '<p class="muted">Caricamento...</p>'; showMenu('hllib');
  let all = []; try { all = await HLDB.all(); } catch (e) {}
  list.innerHTML = '';
  if (!all.length) list.innerHTML = '<p class="muted">Nessuna azione salvata. Nel replay usa "Salva negli highlights".</p>';
  for (const e of all) {
    const row = document.createElement('div'); row.className = 'hlrow';
    const b = document.createElement('button'); b.className = 'nav hlplay'; b.textContent = `${e.date} · ${e.label}${e.c5 ? ' · CALCIO A 5' : ''}`; b.addEventListener('click', () => hlPlay(e));
    const d = document.createElement('button'); d.className = 'nav ghost hldel'; d.textContent = 'Elimina'; d.addEventListener('click', async () => { if (!confirm('Eliminare questa azione dagli highlights?')) return; await HLDB.del(e.id); openHLLib(); });
    row.appendChild(b); row.appendChild(d); list.appendChild(row);
  }
  focusIdx.hllib = 0; renderFocus();
}
function hlPlay(e) {
  if (!!e.c5 !== !!S.C5) { message(e.c5 ? 'QUESTA AZIONE SI RIVEDE DAL CALCIO A 5' : 'ESCI DAL CALCIO A 5 PER RIVEDERLA', 2.2); return; }
  if (!teamByKey(e.t0) || !teamByKey(e.t1)) { message('SQUADRE NON TROVATE', 1.6); return; }
  hlSaved = { match, MO, started };
  match = { t0: e.t0, t1: e.t1, td0: e.td0 || undefined, td1: e.td1 || undefined, cup: false, hlLib: true };
  MO = { pitch: e.pitch, stadium: e.stadium, tod: e.tod, referee: settings.referee };
  freshMatch(); started = false; startReplay(e.frames, 'library');
}
function hlLibClose() {
  if (hlSaved) { match = hlSaved.match; MO = hlSaved.MO; hlSaved = null; }
  started = false; openHLLib();
}
function saveHighlight(frames) {
  if (!frames || frames.length < 10) return false;
  highlights.push(frames); if (highlights.length > 12) highlights.shift();
  return true;
}
// v99: replay del gol dinamico: piu' inquadrature dello stesso gol, rallentatore sul tiro, lampo tra una e l'altra
function startGoalReplay() {
  const m = goalMark; if (!m) return;
  const gi = recBuf.length - (recTotal - m.abs), s0 = clipStart(Math.max(0, gi - 6 * REC_FPS), gi), e0 = Math.min(recBuf.length, gi + goalTail(1.3));
  const frames = recBuf.slice(s0, e0); if (frames.length < 20) return;
  const g = Math.max(1, gi - s0), sp = f => Math.hypot(f.ball.vx || 0, f.ball.vz || 0);
  let shot = Math.max(0, g - 20); for (let k = g - 1; k > 2; k--) if (sp(frames[k + 1]) - sp(frames[k]) > 7) { shot = k; break; } // il tiro: la palla accelera di colpo
  const n = frames.length - 1, C = (v, a = 0) => Math.max(a, Math.min(n, v));
  const SH = {
    side: { cam: 'side', from: 0, to: n },
    goal: { cam: 'goallow', from: C(shot - 45), to: C(g + 30), slowFrom: C(shot - 8), slowTo: C(g + 8) },
    orbit: { cam: 'orbit', from: C(shot - 25), to: C(shot + 22), slowFrom: C(shot - 25) },
    top: { cam: 'swos', from: 0, to: n },
  };
  const mode = settings.goalReplay || 'full';
  const seq = mode === 'short' ? [SH.goal, SH.orbit] : [SH.side, SH.goal, SH.orbit, SH.top];
  saveHighlight(frames); // i gol finiscono da soli negli highlights
  startReplay(frames, 'goal');
  Object.assign(replay, { seq, si: 0, loop: mode === 'loop', hero: m.by, saved: true, asked: true, cam: seq[0].cam, pos: seq[0].from, t0: 0 });
  document.body.classList.add('goalrp'); $('rpback').textContent = mode === 'loop' ? 'Fuoco per tornare in campo' : 'Salta (fuoco)'; replay.tapT = performance.now(); if (document.body.classList.contains('touch')) { $('rpback').textContent = 'ESCI ›'; $('rpsave').textContent = replay.kept ? 'SALVATO ✓' : 'SALVA REPLAY'; }
  { const items = navItems(); focusIdx.replay = Math.max(0, items.indexOf($('rpback'))); } renderFocus(); /* v124: la selezione parte su Salta (v100: con gli altri pulsanti nascosti l'unico e' Salta: prima il fuoco puntava a un pulsante che non c'era piu' */
}
// v116: replay del gol sul telefono: si esce col tasto (che diventa SALTA) o con un tocco qualsiasi sullo schermo (non sui pulsanti della barra)
document.addEventListener('pointerdown', e => { if (!replay || replay.kind !== 'goal' || !document.body.classList.contains('goalrp') || menuName !== 'replay') return;
  if (e.target.closest && e.target.closest('.rpbar')) return; if (performance.now() - (replay.tapT || 0) < 600) return;
  e.preventDefault(); e.stopPropagation(); replayEnd(false); }, { capture: true, passive: false });
function rpFlash() { const f = $('rpflash'); f.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('on'))); }
function startReplay(frames, kind, clips) {
  if (!frames || frames.length < 10) { message('NIENTE DA RIVEDERE', 1.2); return; }
  replay = { frames, pos: 0, start: 0, slow: false, cam: kind === 'manual' ? 'swos' : 'tv', kind, saved: false, clips: clips || null, clipIdx: 0 };
  rc.init = false;
  document.body.classList.add('replaying');
  $('rptitle').textContent = kind === 'highlights' ? `HIGHLIGHTS ${1}/${clips.length}` : kind === 'goal' ? 'REPLAY DEL GOL' : 'REPLAY';
  $('rpsave').style.display = kind === 'highlights' || kind === 'library' ? 'none' : '';
  $('rpback').textContent = kind === 'highlights' ? 'Prossima azione' : kind === 'library' ? 'Torna agli highlights' : 'Torna alla partita';
  focusIdx.replay = 0; // v90b: poi si mette su 'Torna alla partita'
  showMenu('replay'); renderReplayBar();
  { const items = navItems(); focusIdx.replay = Math.max(0, items.indexOf($('rpback'))); renderFocus(); }
}
function renderReplayBar() {
  if (!replay) return;
  document.querySelectorAll('[data-cam]').forEach(b => b.classList.toggle('sel', b.dataset.cam === replay.cam));
  document.querySelectorAll('[data-slow]').forEach(b => b.classList.toggle('sel', (b.dataset.slow === 'true') === replay.slow));
  $('rpsave').textContent = document.body.classList.contains('goalrp') && document.body.classList.contains('touch') ? (replay.kept ? 'SALVATO ✓' : 'SALVA REPLAY') : replay.kept ? 'Salvata ✓' : 'Salva negli highlights';
  if (replay.kind === 'highlights' && replay.clipIdx >= replay.clips.length - 1) $('rpback').textContent = 'Fine highlights';
}
document.querySelectorAll('[data-cam]').forEach(b => b.addEventListener('click', () => { replay.cam = b.dataset.cam; rc.init = false; renderReplayBar(); }));
document.querySelectorAll('[data-slow]').forEach(b => b.addEventListener('click', () => { replay.slow = b.dataset.slow === 'true'; renderReplayBar(); }));
{ const tl = $('rptime'); // v90: trascinando la linea del tempo si torna indietro fino a 40 s
  let st0 = null; tl.addEventListener('input', () => { if (!replay) return; replay.scrub = true; replay.pos = +tl.value; replay.held = false; rc.init = false; clearTimeout(st0); st0 = setTimeout(() => { if (replay) replay.scrub = false; }, 350); });
  tl.addEventListener('change', () => { if (replay) replay.scrub = false; }); tl.addEventListener('pointerup', () => { if (replay) replay.scrub = false; }); }
$('rpagain').addEventListener('click', () => { replay.pos = replay.start || 0; replay.held = false; rc.init = false; });
$('rpsave').addEventListener('click', () => { if (!replay || replay.kept) return; const fr = replay.frames.slice(Math.floor(replay.start || 0)); if (!replay.saved) saveHighlight(fr); replay.saved = true; replay.kept = true; hlPersist(fr); renderReplayBar(); message('AZIONE SALVATA NEGLI HIGHLIGHTS', 1.4); }); /* v124: anche il gol si salva a mano, e resta tra gli highlights del menu' */
$('rpback').addEventListener('click', () => replayEnd(false));
function replayEnd(natural) {
  if (!replay) return;
  if ((replay.kind === 'highlights' || replay.kind === 'library') && natural) { replay.held = true; return; } // v90: a fine azione si resta fermi: Rivedi o Prossima azione
  if (replay.kind === 'highlights' && replay.clipIdx < replay.clips.length - 1) {
    replay.clipIdx++; replay.frames = replay.clips[replay.clipIdx]; replay.pos = 0; replay.held = false; rc.init = false;
    $('rptitle').textContent = `HIGHLIGHTS ${replay.clipIdx + 1}/${replay.clips.length}`; renderReplayBar(); return;
  }
  if (replay.kind === 'goal' && !replay.saved && !replay.asked) { replay.asked = true; focusIdx.replayask = 0; showMenu('replayask'); return; }
  closeReplay();
}
function closeReplay() {
  const kind = replay && replay.kind;
  replay = null; document.body.classList.remove('replaying'); document.body.classList.remove('goalrp'); $('firebtn').textContent = 'TIRO';
  if (kind === 'highlights') { openStats(true); return; }
  if (kind === 'library') { hlLibClose(); return; }
  resumeGame();
}
$('askyes').addEventListener('click', () => { if (replay) { saveHighlight(replay.frames); hlPersist(replay.frames); } message('GOL SALVATO NEGLI HIGHLIGHTS', 1.4); closeReplay(); });
$('askno').addEventListener('click', () => closeReplay());

function advanceReplay(dt) {
  if (!replay || menuName === 'replayask') return;
  if (replay.seq) { // v99: sequenza di inquadrature del gol
    const sh = replay.seq[replay.si]; replay.t0 += dt;
    replay.pos += dt * REC_FPS * (sh.slowFrom != null && replay.pos >= sh.slowFrom && (sh.slowTo == null || replay.pos < sh.slowTo) ? 0.35 : 1);
    if (replay.pos >= sh.to) {
      if (replay.si < replay.seq.length - 1 || replay.loop) { replay.si = (replay.si + 1) % replay.seq.length; const nx = replay.seq[replay.si]; replay.cam = nx.cam; replay.pos = nx.from; replay.t0 = 0; rc.init = false; rpFlash(); }
      else { closeReplay(); return; }
    }
    return;
  }
  if (!replay.held && !replay.scrub) replay.pos += dt * REC_FPS * (replay.slow ? 0.35 : 1);
  if (replay.pos >= replay.frames.length - 1) { replay.pos = replay.frames.length - 1; if (!replay.held) replayEnd(true); }
  { const tl = $('rptime'); if (tl && !replay.scrub) { tl.max = replay.frames.length - 1; tl.value = replay.pos; } // v90: linea del tempo
    const sec = (replay.frames.length - 1 - replay.pos) / REC_FPS; $('rptimev').textContent = `-${sec.toFixed(1)} s`; }
}
// fotogramma del replay nella stessa forma della partita (interpolato tra due registrazioni)
const rpGoalIdx = new WeakMap();
function replayGoal(R) { // v127: nello Spazio: secondi dal gol nel punto del replay che si sta guardando (null se nel filmato non c'e' un gol)
  if (!R || !R.frames) return null; let k = rpGoalIdx.get(R.frames); if (k == null) { k = R.frames.findIndex(f => f.m === 'goal'); rpGoalIdx.set(R.frames, k); } if (k < 0) return null;
  const f = R.frames[Math.min(R.frames.length - 1, Math.floor(R.pos))]; if (R.pos > k && f.m !== 'goal') return null; const b = R.frames[k].ball, bs = 0.69;
  return { x: b.x, y: b.y + 0.26 * bs, z: b.z, t: (R.pos - k) / REC_FPS }; }
const goalTail = s => Math.round((spaceOn() ? 4.1 : s) * REC_FPS); // nello Spazio il filmato dura fino al lampo del buco nero
function replayView(R = replay) {
  const fr = R.frames, i = Math.min(Math.floor(R.pos), fr.length - 1), j = Math.min(i + 1, fr.length - 1), t = R.pos - i;
  const A = fr[i], B = fr[j], L = (a, b) => a + (b - a) * t;
  return {
    ball: { x: L(A.ball.x, B.ball.x), y: L(A.ball.y, B.ball.y), z: L(A.ball.z, B.ball.z), vx: A.ball.vx, vz: A.ball.vz },
    players: game.players.map((p, k) => {
      const a = A.ps[k], b = B.ps[k];
      return { id: p.id, team: p.team, role: p.role, num: p.num, name: p.name, x: L(a.x, b.x), z: L(a.z, b.z), fx: a.fx, fz: a.fz, vx: a.vx, vz: a.vz, state: a.state, anim: L(a.anim, b.anim), off: a.off, ty: L(a.ty || 0, b.ty || 0), react: a.react };
    }),
    ref: A.ref, gkHold: A.gkHold, teams: A.attack.map(att => ({ attack: att })), controlled: A.controlled, mode: 'replay',
  };
}
// telecamere 3D del replay
function updateReplayCam(v, dt, R = replay) {
  const b = v.ball, w = renderer.domElement.clientWidth || 1, h = renderer.domElement.clientHeight || 1;
  pcam.aspect = w / h; pcam.updateProjectionMatrix();
  const P = new THREE.Vector3(), T = new THREE.Vector3(b.x, Math.max(0.5, b.y * 0.6), b.z);
  if (R.cam === 'side') { // v99: telecamera a bordo campo che segue la palla
    P.set(HW + 16, 7.5, b.z * 0.92); T.set(b.x * 0.7, 0.8, b.z); pcam.fov = 34;
  } else if (R.cam === 'goallow') { // v99: dietro la porta, bassa, dalla parte del gol
    const gz = Math.sign(b.z || 1) * HL; P.set(b.x * 0.1, 2.2, gz + Math.sign(gz) * 7.5); T.set(b.x * 0.6, 1.0, b.z); pcam.fov = 46;
  } else if (R.cam === 'orbit') { // v99: gira intorno a chi ha segnato
    const h = v.players[R.hero] || v.players[0], a = 0.6 + R.t0 * 0.55, r = 6.5;
    P.set(h.x + Math.cos(a) * r, 2.6, h.z + Math.sin(a) * r); T.set(h.x, 1.1, h.z); pcam.fov = 40;
  } else if (R.cam === 'tv') {
    P.set(HW + 30, 16, b.z * 0.85); T.set(b.x * 0.5, 0.5, b.z); pcam.fov = 30;
  } else if (R.cam === 'goal') {
    const gz = Math.sign(b.z || 1) * HL; P.set(b.x * 0.15, 6.5, gz + Math.sign(gz) * 9); pcam.fov = 48;
  } else {
    let d = new THREE.Vector2(b.vx, b.vz); if (d.length() < 2) d.set(0, -(v.teams[0].attack)); d.normalize();
    P.set(b.x - d.x * 11, 5.5, b.z - d.y * 11); pcam.fov = 50;
  }
  pcam.updateProjectionMatrix();
  const k = !rc.init || R.cam === 'orbit' ? 1 : 1 - Math.exp(-(R.seq ? 8 : 4) * dt); rc.init = true;
  rc.pos.lerp(P, k); rc.look.lerp(T, k);
  pcam.position.copy(rc.pos); pcam.lookAt(rc.look);
}

// ---------- statistiche (tasto S a palla ferma, menu pausa, fine partita) ----------
let statsReturn = null;
function openStats(final) {
  const v = S.statsView(game), t = game.teams;
  const rows = [
    ['Tiri in porta', v[0].shots, v[1].shots], ['Nello specchio', v[0].onTarget, v[1].onTarget],
    ["Calci d'angolo", v[0].corners, v[1].corners], ['Falli', v[0].fouls, v[1].fouls],
    ['Ammonizioni', v[0].yellow, v[1].yellow], ['Espulsioni', v[0].red, v[1].red],
    ['Possesso palla', v[0].possPct + '%', v[1].possPct + '%'],
    ['Passaggi riusciti *', v[0].passPct + '%', v[1].passPct + '%'],
  ];
  if (game.cfg.offside) rows.push(['Fuorigioco *', v[0].offsides, v[1].offsides]);
  $('sttitle').textContent = final ? 'FINALE' : `STATISTICHE · ${S.matchMinute(game)}'`;
  $('stscore').innerHTML = `<span class="r">${t[0].name}</span> ${game.score[0]} - ${game.score[1]} <span class="b">${t[1].name}</span>`;
  $('sttable').innerHTML = rows.map(r => `<tr><td class="v">${r[1]}</td><td class="l">${r[0]}</td><td class="v">${r[2]}</td></tr>`).join('') + (V => V ? `<tr><td colspan="3" class="l" style="color:#ffe94a;font-weight:bold;padding-top:8px">${V.v}</td></tr><tr><td colspan="3" class="l">${'In posizione: ' + V.pct + '%'}</td></tr>` : '')(final ? S.soloVerdict(game) : null);
  $('sthelp').textContent = final ? 'H = highlights' : 'S, Esc o fire per chiudere';
  $('sthl').style.display = final ? '' : 'none';
  $('recdl2').style.display = rec ? '' : 'none';
  $('sthl').textContent = `Highlights (${highlights.length})`;
  $('stnew').style.display = final && !(cup && cup.playing) ? '' : 'none';
  $('stcup').style.display = final && cup && cup.playing ? '' : 'none';
  $('stleague').style.display = final && ((match.league && lgPlaying) || match.car) ? '' : 'none'; $('stleague').textContent = match.car ? 'CONTINUA LA CARRIERA' : 'CONTINUA IL CAMPIONATO'; if (match.car) $('stnew').style.display = 'none';
  $('stpag').style.display = final ? '' : 'none';
  $('stclose').style.display = final ? 'none' : '';
  $('stmenu').style.display = final && !match.league && !match.car && !(cup && cup.playing) ? '' : 'none'; // v103: fine amichevole: torna al menu principale
  statsReturn = final ? 'final' : (menuName === 'pause' ? 'pause' : 'game');
  focusIdx.stats = 0; showMenu('stats');
}
$('stclose').addEventListener('click', () => { if (statsReturn === 'final') return; if (statsReturn === 'pause') showMenu('pause'); else resumeGame(); });
$('stpag').addEventListener('click', () => openPagelle()); // v110: pagelle
function openPagelle() {
  const R = S.ratings(game), nm = t => (teamByKey(t === 0 ? match.t0 : match.t1) || { name: game.teams[t].name }).name;
  const col = v => v == null ? '#9aa' : v >= 7 ? '#6fe36f' : v >= 6 ? '#d8f5c8' : v >= 5.5 ? '#ffd23a' : '#ff5040';
  const fmt = v => v == null ? 's.v.' : String(v).replace('.', ',');
  $('pgtitle').textContent = `PAGELLE · ${nm(0)} ${game.score[0]} - ${game.score[1]} ${nm(1)}`;
  $('pgcols').innerHTML = [0, 1].map(t => `<div><div class="sect">${nm(t)}</div>` + R.filter(r => r.team === t).map(r => `<div class="pgr${r.mvp ? ' mvp' : ''}"><span class="n">${r.num}</span><span class="rl">${ROLE_IT[r.role] || ''}</span><span class="nm">${r.name}${r.mvp ? ' ★' : ''}<small>${r.min < 90 ? r.min + "' · " : ''}${r.why}</small></span><b style="color:${col(r.v)}">${fmt(r.v)}</b></div>`).join('') + '</div>').join('');
  const best = R.find(r => r.mvp); $('pgmvp').textContent = best ? `MIGLIORE IN CAMPO: ${best.name.toUpperCase()} (${nm(best.team)}) · ${fmt(best.v)}` : '';
  showMenu('pagelle'); focusIdx.pagelle = 0; renderFocus();
}
// v115: ordine dei rigori prima della serie: di partenza i migliori tiratori prima e il portiere ultimo; si toccano due nomi per scambiarli
let soOrd = [], soSel = -1;
function openSoOrder() {
  const g = game; if (!g) return;
  const act = g.players.filter(p => !p.off && p.team === 0), sc = p => p.sk.sho * 2 + p.sk.ctl;
  soOrd = [...act.filter(p => p.role !== 'GK').sort((a, b) => sc(b) - sc(a)), ...act.filter(p => p.role === 'GK')].map(p => p.id); soSel = -1;
  renderSoOrder(); showMenu('soorder'); focusIdx.soorder = $('sorows').querySelector('.sogk') ? 1 : 0; renderFocus();
}
function renderSoOrder() {
  const g = game, box = $('sorows'); box.innerHTML = '';
  { const k0 = g.players.find(p => p.team === 0 && p.role === 'GK' && !p.off), bi = S.C5 || !k0 ? -1 : g.bench[0].map((b, i) => ({ b, i })).filter(o => !o.b.used && !o.b.injured && o.b.role === 'GK').sort((x, y) => S.pkRate(y.b) - S.pkRate(x.b)).map(o => o.i)[0] ?? -1; // v127: prima della serie si puo' far entrare il portiere pararigori
    if (bi >= 0 && g.subsLeft[0] > 0) { const q = g.bench[0][bi], b = document.createElement('button'); b.className = 'nav sogk'; b.innerHTML = `<b>CAMBIA PORTIERE</b> &nbsp;${k0.name} R${S.pkRate(k0)} → ${q.name} <b>R${S.pkRate(q)}</b><span class="sotiro" style="background:#2e5a27">CAMBI ${g.subsLeft[0]}</span>`;
      b.addEventListener('click', () => { const nm = q.name; if (!S.soKeeper(g, 0, bi)) return; const ev = g.events.splice(0), sv = g.events; g.events = ev; handleEvents(); g.events = sv; message(`IN PORTA ${nm.toUpperCase()}`, 1.8); renderSoOrder(); focusIdx.soorder = 0; renderFocus(); }); box.appendChild(b); } }
  soOrd.forEach((id, i) => { const p = g.players[id], b = document.createElement('button'); b.className = 'nav' + (i === soSel ? ' sel' : '');
    const en = p.en ?? 1, ec = !g.cfg.fatigue || en > 0.6 ? '#1f9a2a' : en > 0.35 ? '#c79a00' : '#e02a1a'; // v115: abilita' di tiro colorata con la stanchezza
    b.innerHTML = `<b>${i + 1}.</b> <img class="face" src="${faceIcon(p, g.teams[0].name)}" alt=""> ${p.num} ${p.name}${p.role === 'GK' ? ` (POR) <b class="pkr">R${S.pkRate(p)}</b>` : ''}<span class="sotiro" style="background:${ec}">TIRO ${p.sk.sho}</span>`;
    b.addEventListener('click', () => { if (soSel < 0) soSel = i; else { if (soSel !== i) [soOrd[soSel], soOrd[i]] = [soOrd[i], soOrd[soSel]]; soSel = -1; } const f = focusIdx.soorder; renderSoOrder(); focusIdx.soorder = f; renderFocus(); });
    box.appendChild(b); });
}
$('sogo').addEventListener('click', () => { if (game) game.teams[0].soOrder = soOrd.slice(); soSel = -1; showMenu(null); });
// v117: all'intervallo i cambi si fanno da una schermata stile formazione (non piu' dalla panchina con i giocatori fermi a meta' uscita):
// si preparano scambi di posto, cambi e modulo; CONFERMA li applica tutti insieme, ANNULLA rimette com'era
let hts = null;
function openHtSubs() {
  const g = game; if (!g) return;
  hts = { tactic: g.teams[0].tactic, order: g.players.filter(p => p.team === 0 && !p.off).sort((a, b) => (a.role === 'GK' ? -1 : b.role === 'GK' ? 1 : a.slot - b.slot)).map(p => p.id), subs: [], swaps: [], sel: null };
  renderHtSubs(); showMenu('htsubs'); focusIdx.htsubs = 0; renderFocus();
}
function htRole(p) { const n = p.role === 'GK' ? 'POR' : p.role === 'DF' ? 'DIF' : p.role === 'MF' ? 'CEN' : 'ATT'; return n; }
function renderHtSubs() {
  const g = game, H = hts, f = $('htsfield'), b = $('htsbench'); f.innerHTML = ''; b.innerHTML = '';
  const left = g.subsLeft[0] - H.subs.length; $('htsleft').textContent = '· cambi rimasti ' + left;
  const enC = en => en > 0.6 ? '#6fe36f' : en > 0.35 ? '#ffd23a' : '#ff5040';
  const nameOf = id => { const sb = H.subs.find(x => x.outId === id); if (sb) { const bb = g.bench[0][sb.benchIdx]; return { num: bb.num, name: bb.name, en: bb.en ?? 1, chg: true }; } const p = g.players[id]; return { num: p.num, name: p.name, en: p.en ?? 1, chg: H.swaps.some(w => w.includes(id)) }; };
  H.order.forEach(id => { const p = g.players[id], v = nameOf(id), bt = document.createElement('button'); bt.className = 'nav' + (H.sel && H.sel.k === 'f' && H.sel.id === id ? ' sel' : '') + (v.chg ? ' chg' : '');
    const fp = v.chg && H.subs.some(x => x.outId === id) ? g.bench[0][H.subs.find(x => x.outId === id).benchIdx] : p;
    bt.innerHTML = `<img class="face" src="${faceIcon(fp, g.teams[0].name)}" alt=""><span class="r">${htRole(p)}</span>${v.num} ${v.name}${p.yellow ? ' <span style="color:#ffd23a">■</span>' : ''}<span class="e" style="color:${enC(v.en)}">${Math.round(v.en * 100)}%</span>`;
    bt.addEventListener('click', () => htTap('f', id)); f.appendChild(bt); });
  g.bench[0].forEach((bb, i) => { if (bb.used || H.subs.some(x => x.benchIdx === i)) return; const bt = document.createElement('button'); bt.className = 'nav' + (H.sel && H.sel.k === 'b' && H.sel.i === i ? ' sel' : '');
    bt.innerHTML = `<img class="face" src="${faceIcon(bb, g.teams[0].name)}" alt=""><span class="r">${bb.role === 'GK' ? 'POR' : bb.role === 'DF' ? 'DIF' : bb.role === 'MF' ? 'CEN' : 'ATT'}</span>${bb.num} ${bb.name}${bb.injured ? ' ✚' : ''}<span class="e" style="color:${enC(bb.en ?? 1)}">${Math.round((bb.en ?? 1) * 100)}%</span>`;
    bt.addEventListener('click', () => htTap('b', i)); b.appendChild(bt); });
  const tb = $('htstac'); tb.innerHTML = ''; if (S.C5) { for (const k of Object.keys(S.C5_TACTICS)) { const bt = document.createElement('button'); bt.textContent = k; bt.className = k === (H.c5tac || g.teams[0].c5tac) ? 'sel' : ''; bt.addEventListener('click', () => { H.c5tac = k; renderHtSubs(); }); tb.appendChild(bt); } } else for (const k of Object.keys(S.TACTICS)) { const bt = document.createElement('button'); bt.textContent = S.TACTICS[k].mine ? S.TACTICS[k].name : k; bt.className = k === H.tactic ? 'sel' : ''; bt.addEventListener('click', () => { H.tactic = k; renderHtSubs(); }); tb.appendChild(bt); }
}
function htTap(k, v) {
  const g = game, H = hts, fi = focusIdx.htsubs;
  if (!H.sel) H.sel = k === 'f' ? { k, id: v } : { k, i: v };
  else if (H.sel.k === 'f' && k === 'f') { if (H.sel.id !== v) { const a = H.order.indexOf(H.sel.id), b = H.order.indexOf(v); const pa = g.players[H.sel.id], pb = g.players[v];
      if ((pa.role === 'GK') === (pb.role === 'GK')) { [H.order[a], H.order[b]] = [H.order[b], H.order[a]]; H.swaps.push([H.sel.id, v]); } } H.sel = null; }
  else { const outId = k === 'f' ? v : H.sel.id, bi = k === 'b' ? v : H.sel.i; H.sel = null;
    if (outId != null && bi != null && H.sel === null) { const p = g.players[outId], bb = g.bench[0][bi];
      if (!H.subs.some(x => x.outId === outId) && g.subsLeft[0] - H.subs.length > 0 && ((p.role === 'GK') === (bb.role === 'GK') || S.gkSwapOK(g, 0, p, bb))) H.subs.push({ outId, benchIdx: bi }); else if ((p.role === 'GK') !== (bb.role === 'GK')) message(bb.role === 'GK' ? 'IL PORTIERE ENTRA SOLO AL POSTO DEL PORTIERE' : 'AL POSTO DEL PORTIERE ENTRA SOLO IL PORTIERE', 2.4);
      else if ((p.role === 'GK') !== (bb.role === 'GK')) message('IL PORTIERE SI CAMBIA SOLO COL PORTIERE', 1.6); } }
  renderHtSubs(); focusIdx.htsubs = fi; renderFocus();
}
$('htsok').addEventListener('click', () => { const g = game, H = hts; if (!g || !H) return;
  for (const [a, b] of H.swaps) S.swapPlayers(g, 0, a, b);
  for (const x of H.subs) S.requestSub(g, 0, x.outId, x.benchIdx);
  if (H.tactic !== g.teams[0].tactic) S.setTactic(g, 0, H.tactic); if (H.c5tac) g.teams[0].c5tac = H.c5tac;
  hts = null; showMenu('pause'); });
$('htsundo').addEventListener('click', () => { openHtSubs(); });
$('htsback').addEventListener('click', () => { hts = null; showMenu('pause'); });
$('pgback').addEventListener('click', () => { showMenu('stats'); renderFocus(); });
$('sthl').addEventListener('click', () => { if (highlights.length) startReplay(highlights[0], 'highlights', highlights); else message('NESSUNA AZIONE SALVATA', 1.2); });
$('stnew').addEventListener('click', () => { $('restart').click(); });
$('stmenu').addEventListener('click', () => { $('tomenu').click(); });
$('statspause').addEventListener('click', () => openStats(false));
// v51: panchina: tattica e cambi (come in SWOS)
const bn = { out: null, in: null };
const TAC_NAMES = { '442': '4-4-2', '541': '5-4-1', '451': '4-5-1', '532': '5-3-2', '352': '3-5-2', '433': '4-3-3', '424': '4-2-4', '343': '3-4-3', Sweep: 'Libero', '523': '5-2-3', Attack: 'Attacco', Defend: 'Difesa' };
tacLoad(TAC_NAMES); const tacUI = initTactics({ $, names: TAC_NAMES, showMenu, renderFocus, focusIdx, message, tr: I18N.T }); // v164: tattiche dell'utente
const ROLE_IT = { GK: 'POR', DF: 'DIF', MF: 'CEN', FW: 'ATT' };
// v86: ruoli veri di SWOS (portiere, terzini, centrali, ali, centrocampisti, attaccanti)
const POS_IT = { GK: 'POR', RB: 'TD', LB: 'TS', D: 'DC', RW: 'AD', LW: 'AS', M: 'CEN', A: 'ATT' };
const roleTxt = p => POS_IT[p.pos] || ROLE_IT[p.role];
// v61: aprendo la panchina la telecamera vola sulla tua panchina (inquadratura TV), il pannello resta a destra
const bcam = { p: null, l: null };
function benchCamera(dt) {
  const z0 = S.BENCH.z[0], x0 = S.BENCH.x;
  const w0 = renderer.domElement.clientWidth || 1, h0 = renderer.domElement.clientHeight || 1;
  tvCam.aspect = w0 / h0; tvCam.fov = 40; tvCam.updateProjectionMatrix();
  const P = new THREE.Vector3(x0 + 4, 7, z0 + 13), Lk = new THREE.Vector3(x0 + 0.2, -1.2, z0 - 0.5); // v112: panchina di sbieco, quasi in verticale sullo schermo (allenatore in basso, riserve una sopra l'altra)
  if (!bcam.p && S.C5) { bcam.p = P.clone().add(new THREE.Vector3(9, 9, 7)); bcam.l = Lk.clone().add(new THREE.Vector3(4, 0, -2)); } // v127: nel calcio a 5 il volo parte da vicino (prima da 120 m d'altezza)
  if (!bcam.p) { bcam.p = camera.position.clone(); bcam.l = new THREE.Vector3(game.ball.x, 0, game.ball.z); }
  const k = 1 - Math.exp(-3.2 * dt);
  bcam.p.lerp(P, k); bcam.l.lerp(Lk, k);
  tvCam.position.copy(bcam.p); tvCam.lookAt(bcam.l);
}
// v90b: panchina come concordato: prima si sceglie in 3D (freccia) chi entra o l'allenatore; poi si apre il menu':
// giocatore -> chi esce dal campo; allenatore -> moduli e scambi di posizione tra i titolari
function openBench() { if (game && game.solo && started) { message('I CAMBI LI DECIDE L\'ALLENATORE', 1.4); return; } /* v131: carriera */ bcam.p = null; if (!started) return; if (!(game && game.htFlow)) fadeBlack(false, true); bn.out = bn.in = null; bn.stage = 'pick'; bn.pickI = 0; renderBench(); focusIdx.bench = 0; showMenu('bench'); fitBench(); }
// v127: caselle della panchina tutte uguali e ferme: la misura del carattere si calcola una volta sola (prima cambiava di continuo tra una e due righe)
const fitCv = document.createElement('canvas').getContext('2d'), fitW = (t, px) => { fitCv.font = `bold ${px}px Arial`; return fitCv.measureText(t).width; };
function fitBench() {
  const pk = $('bnpick'), ch = [...pk.children]; if (!pk.clientWidth || !ch.length) return;
  const two = ch.length > 6 || document.body.classList.contains('touch'), w = (pk.clientWidth - 6 * (ch.length - 1)) / ch.length - 4 - 8; pk.classList.toggle('two', two);
  for (const b of ch) { b.style.width = b.style.flexBasis = '';
    if (b.dataset.coach) { const full = fitW('ALLENATORE', 9.5) <= w; b.textContent = full ? 'ALLENATORE' : 'ALL.'; b.style.fontSize = Math.min(13, Math.max(9.5, Math.floor(13 * w / fitW(b.textContent, 13) * 2) / 2)) + 'px'; continue; }
    const nm = b.querySelector('span'), t = two ? nm.textContent : b.textContent; b.style.fontSize = ''; const f = Math.max(7, Math.min(13, Math.floor(13 * w / fitW(t + (two ? '' : ' '), 13) * 2) / 2)); (two ? nm : b).style.fontSize = f + 'px'; if (two) b.style.fontSize = '13px'; }
}
window.addEventListener('resize', () => { if (menuName === 'bench') fitBench(); });
function drawBenchMini(g, list) { // v110: campetto essenziale nella panchina: numero, fatica in %, infortunati, chi esce
  let cv = $('bnmini'); if (!cv) { cv = document.createElement('canvas'); cv.id = 'bnmini'; document.body.appendChild(cv); }
  const touchUI = document.body.classList.contains('touch'), dpr = Math.min(2, devicePixelRatio || 1);
  const r = radarCv.getBoundingClientRect(), ok = r.width > 20 && r.height > 20, pr = $('bench').querySelector('.panel').getBoundingClientRect(); // v112: dall'angolo del radar, piu' grande (fino a poco sopra il riquadro della panchina)
  const top = ok ? r.top : 58, right = ok ? r.right : innerWidth - 12, hMax = Math.min((pr.height ? pr.top : innerHeight) - top - 10, touchUI ? $('firebtn').getBoundingClientRect().top - top - 2 : 9999); // v165: il campetto resta sopra al tasto TIRO
  let w, h;
  if (touchUI) { h = Math.max(110, Math.min(hMax, innerHeight * 0.55)); w = Math.min(h * 1.65, innerWidth * 0.46); if (!isPhone()) { w = Math.min(w, innerWidth * 0.25); h = w / 1.65; } } // v115: sul tablet al massimo un quarto dello schermo // v113: su telefono e tablet campetto orizzontale (piu' spazio tra i giocatori)
  let k0w = 0; // v113: sul computer campetto un 20% piu' grande, cerchi e numeri della misura di prima
  if (!touchUI) { const h0 = Math.max(120, Math.min((ok ? r.height : 140) * 1.5, hMax, innerHeight * 0.62)); k0w = h0 * 0.72 * dpr; h = Math.max(120, Math.min(h0 * 1.2, hMax, innerHeight * 0.62)); w = h * 0.72; }
  cv.style.left = (right - w) + 'px'; cv.style.top = top + 'px'; cv.style.width = w + 'px'; cv.style.height = h + 'px';
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'), Wc = cv.width, Hc = cv.height, k = touchUI ? dpr : Math.max(k0w / 150, 1.35 * dpr), mx = 8 * k, my = (touchUI ? 6 : 8) * k, pw = Wc - 2 * mx, ph = Hc - 2 * my;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, Wc, Hc); c.fillStyle = '#1e6423'; c.fillRect(0, 0, Wc, Hc);
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1 * k; c.strokeRect(mx, my, pw, ph); c.beginPath();
  if (touchUI) { c.moveTo(mx + pw / 2, my); c.lineTo(mx + pw / 2, my + ph); c.stroke(); c.strokeRect(mx, my + ph * 0.22, pw * 0.13, ph * 0.56); }
  else { c.moveTo(mx, my + ph / 2); c.lineTo(mx + pw, my + ph / 2); c.stroke(); c.strokeRect(mx + pw * 0.22, my + ph, pw * 0.56, -ph * 0.15); }
  const shape = S.tacticShape(g.teams[0].tactic), k0 = TEAM_COLORS[0], col = k0.stripes != null && lumC(k0.shirt) < 60 ? k0.stripes : k0.shirt;
  const F = px => `bold ${Math.round(px * k)}px Arial`, R = (touchUI ? 9 : 8) * k;
  // posizioni: in orizzontale la propria porta e' a sinistra; poi si allargano i cerchi troppo vicini (cerchio + percentuale sopra)
  const pts = list.map(p => { const q = p.slot >= 0 && shape[p.slot];
    if (touchUI) return { p, x: q ? mx + 20 * k + Math.min(1, q.y / 0.8) * (pw - 34 * k) : mx + 9 * k + 2, y: q ? my + 14 * k + q.x * (ph - 24 * k) : my + ph / 2 + 5 * k };
    return { p, x: q ? mx + q.x * pw : mx + pw / 2, y: q ? my + ph - 14 * k - q.y * (ph - 26 * k) : my + ph - 9 * k }; });
  for (let it = 0; it < 30; it++) { let moved = false; // v113: niente piu' cerchi e percentuali uno sull'altro
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const A = pts[i], B = pts[j], dx = B.x - A.x, dy = B.y - A.y, nx = 2 * R + 6 * k, ny = 2 * R + 11 * k;
      if (Math.abs(dx) < nx && Math.abs(dy) < ny) { moved = true; if (nx - Math.abs(dx) < ny - Math.abs(dy)) { const m = (nx - Math.abs(dx)) / 2 * (dx < 0 ? -1 : 1); A.x -= m; B.x += m; } else { const m = (ny - Math.abs(dy)) / 2 * (dy < 0 ? -1 : 1); A.y -= m; B.y += m; } } }
    for (const P of pts) { P.x = Math.max(mx + R + 2, Math.min(mx + pw - R - 2, P.x)); P.y = Math.max(my + R + 11 * k, Math.min(my + ph - R - 2, P.y)); }
    if (!moved) break; }
  for (const { p, x, y } of pts) { const gk = p.role === 'GK', out = bn.out === p.id, q = g.subQueue.find(z => z.outId === p.id), inj = p.injured || p.hurt > 0 || p.injOut, en = Math.round((p.en ?? 1) * 100);
    c.fillStyle = gk ? '#e8d23a' : hexCss(col); c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.fill(); c.lineWidth = (out ? 3 : 1.2) * k; c.strokeStyle = out ? '#ffe94a' : '#000'; c.stroke();
    c.fillStyle = lumC(gk ? 0xe8d23a : col) > 140 ? '#000' : '#fff'; c.font = F(touchUI ? 10 : 9); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.num, x, y + 0.5 * k);
    if (g.cfg.fatigue) { c.font = F(touchUI ? 9 : 8); c.fillStyle = en > 60 ? '#6fe36f' : en > 35 ? '#ffd23a' : '#ff5040'; c.fillText(en + '%', x, y - R - 5 * k); }
    if (inj) { c.font = F(11); c.fillStyle = '#ff3030'; c.fillText('✚', x + R + 3 * k, y - R * 0.6); }
    if (q) { c.font = F(10); c.fillStyle = '#ffe94a'; c.fillText('⇄', x - R - 4 * k, y - R * 0.6); } }
}
function drawBenchPitch(g, list) { // v92: campetto del menu' allenatore: modulo e giocatori al loro posto, come prima della partita
  const cv = $('bnpitch'), c = cv.getContext('2d'), Wc = cv.width, Hc = cv.height, mx = 12, my = 12, pw = Wc - 2 * mx, ph = Hc - 2 * my;
  c.fillStyle = '#2f7a2a'; c.fillRect(0, 0, Wc, Hc);
  for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#2a7026' : '#338430'; c.fillRect(mx, my + k * ph / 8, pw, ph / 8); }
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.5; c.strokeRect(mx, my, pw, ph); c.beginPath(); c.moveTo(mx, my + ph / 2); c.lineTo(mx + pw, my + ph / 2); c.stroke();
  c.beginPath(); c.arc(mx + pw / 2, my + ph / 2, pw * 0.13, 0, Math.PI * 2); c.stroke();
  for (const sd of [0, 1]) { const y = sd ? my + ph : my, d = sd ? -1 : 1; c.strokeRect(mx + pw * 0.2, y, pw * 0.6, d * ph * 0.16); }
  const shape = S.tacticShape(g.teams[0].tactic), k0 = TEAM_COLORS[0], col = k0.stripes != null && lumC(k0.shirt) < 60 ? k0.stripes : k0.shirt;
  const dot = (x, y, p) => { const pk = bn.out === p.id, gk = p.role === 'GK';
    c.fillStyle = gk ? '#e8d23a' : hexCss(col); c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.fill(); c.lineWidth = pk ? 3 : 1.5; c.strokeStyle = pk ? '#ffe94a' : '#000'; c.stroke();
    c.fillStyle = lumC(gk ? 0xe8d23a : col) > 140 ? '#000' : '#fff'; c.font = 'bold 9px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.num, x, y + 0.5);
    c.font = '8px Arial'; c.fillStyle = '#fff'; c.fillText(p.name.split(' ').pop().slice(0, 9) + (g.cfg.fatigue ? ' ' + Math.round((p.en ?? 1) * 100) + '%' : ''), x, y + 15); };
  for (const p of list) { if (p.slot >= 0 && shape[p.slot]) { const q = shape[p.slot]; dot(mx + q.x * pw, my + ph - 18 - q.y * (ph - 30), p); } else dot(mx + pw / 2, my + ph - 10, p); }
}
function renderBench() { keepScroll($('bench'), renderBench0); fitBench(); }
function renderBench0() {
  const g = game, t = g.teams[0];
  bn.stage = bn.stage || 'pick'; if (bn.stage0 !== bn.stage) { bn.stage0 = bn.stage; ptrNavT = -9999; }
  document.body.classList.toggle('benchpick', bn.stage === 'pick'); const ov = $('bench'); ov.classList.toggle('pickmode', bn.stage === 'pick'); ov.classList.toggle('outmode', bn.stage === 'out'); ov.classList.toggle('coachmode', bn.stage === 'coach');
  { const pk = $('bnpick'); pk.innerHTML = '';
    const chips = []; // v92: nell'ordine in cui si vedono dalla telecamera: allenatore a sinistra, poi le riserve da destra a sinistra
    g.bench[0].forEach((p, i) => { if (p.used) return; /* v105: chi e' gia' entrato non c'e' piu': il posto resta vuoto */ const qd = g.subQueue.some(z => z.team === 0 && z.benchIdx === i), b = document.createElement('button'); b.className = 'bnchip' + (p.used ? ' used' : '') + (qd ? ' queued' : ''); b.dataset.i = i; b.innerHTML = `<b>${p.num}</b> <span>${p.name}${qd ? ' ⇄' : ''}</span>`;
      b.addEventListener('click', () => { if (p.used) { message('GIA\' ENTRATO', 1); return; } if (qd) { const z = g.subQueue.find(y => y.team === 0 && y.benchIdx === i); S.cancelSub(g, z.outId); message('CAMBIO ANNULLATO', 1.2); renderBench(); return; } bn.in = i; bn.out = null; bn.stage = 'out'; focusIdx.bench = 0; renderBench(); }); chips.push(b); });
    const c = document.createElement('button'); c.className = 'bnchip coach'; c.dataset.coach = '1'; c.textContent = 'ALLENATORE';
    c.addEventListener('click', () => { bn.in = null; bn.out = null; bn.stage = 'coach'; focusIdx.bench = 0; renderBench(); });
    pk.appendChild(c); chips.forEach(b => pk.appendChild(b)); /* v125: stesso ordine della panchina (portiere vicino all'allenatore) */
    const all = [...pk.children]; bn.pickI = Math.max(0, Math.min(all.length - 1, bn.pickI || 0)); all.forEach((b, k) => b.classList.toggle('cur', k === bn.pickI)); }
  if (bn.stage === 'out' && !g.bench[0][bn.in]) bn.stage = 'pick';
  $('bnhead').firstChild.textContent = bn.stage === 'out' ? `ENTRA ${g.bench[0][bn.in].name.toUpperCase()} · CHI ESCE? ` : bn.stage === 'coach' ? 'ALLENATORE ' : 'PANCHINA ';
  const tch = document.body.classList.contains('touch'); $('bnclose').textContent = bn.stage === 'pick' ? 'Torna in campo' : tch ? 'Torna alla panchina' : 'Torna (Esc)';
  $('bnhelp').textContent = tch && bn.stage === 'pick' ? 'Muovi la leva per scegliere, TIRO per confermare' : bn.stage === 'pick' ? 'Su/giu\' per scegliere chi entra o l\'allenatore, fuoco per confermare · tre colpetti a destra o a sinistra (o Esc) per tornare in campo'
    : bn.stage === 'out' ? 'Scegli il titolare che esce: il cambio si fa alla prossima palla ferma · Esc per tornare alla panchina'
    : 'Scegli il modulo, oppure tocca due titolari uno dopo l\'altro per scambiarli di posizione (anche in porta) · Esc per tornare alla panchina';
  $('bnsubs').textContent = `· cambi rimasti ${g.subsLeft[0] - g.subQueue.filter(q => q.team === 0).length}`;
  const tb = $('bntacbtns'); tb.innerHTML = '';
  if (S.C5) for (const k of Object.keys(S.C5_TACTICS)) { const b = document.createElement('button'); b.textContent = k.toUpperCase(); b.classList.toggle('sel', t.c5tac === k); // v118: moduli del calcio a 5 anche dalla panchina
    b.addEventListener('click', () => { t.c5tac = k; message('MODULO ' + k.toUpperCase(), 1.2); renderBench(); }); tb.appendChild(b); }
  else   for (const k of [...TAC_KEYS, ...tacMine()]) { const b = document.createElement('button'); b.textContent = TAC_NAMES[k]; b.classList.toggle('sel', t.tactic === k);
    b.addEventListener('click', () => { S.setTactic(g, 0, k); settings.tactic = k; saveSettings(); message(`TATTICA ${TAC_NAMES[k]}`, 1.2); renderBench(); }); tb.appendChild(b); }
  const sk = p => Math.round((p.sk.spd + p.sk.ctl + p.sk.pas + p.sk.sho + p.sk.tac + p.sk.hea) / 6 * 10) / 10;
  { const sp = $('bnsp'); if (sp) { sp.innerHTML = ''; // v109: rigorista e tiratore di punizioni (se non si sceglie: il miglior tiro in campo)
      for (const [k, lab] of [['pk', 'RIGORISTA'], ['fk', 'PUNIZIONI']]) { const b = document.createElement('button'), nm = t[k], q = nm && g.players.find(x => x.team === 0 && !x.off && x.name === nm);
        b.innerHTML = `${lab}: ${q ? `${q.name.toUpperCase()} <b>T${q.sk.sho}</b>` : 'AUTOMATICO'}`; b.classList.toggle('sel', bn.sp === k);
        b.addEventListener('click', () => { bn.sp = bn.sp === k ? null : k; bn.out = null; renderBench(); }); sp.appendChild(b); } }
    $('bench').classList.toggle('spmode', bn.stage === 'coach' && !!bn.sp); }
  const on = $('bnon'); on.innerHTML = '';
  // v92: titolari in ordine di posizione (portiere, poi i posti del modulo): dopo uno scambio si vedono invertiti
  const onField = g.players.filter(p => p.team === 0 && (!p.off || p.injOut)).sort((p, q) => (p.slot ?? -1) - (q.slot ?? -1));
  if (bn.stage === 'coach') drawBenchPitch(g, onField);
  document.body.classList.toggle('benchmini', bn.stage === 'pick'); if (bn.stage === 'pick') requestAnimationFrame(() => drawBenchMini(g, onField)); // v112: solo nella prima schermata della panchina
  for (const p of onField) {
    const b = document.createElement('button'); b.className = 'nav bnp'; b.classList.toggle('pick', bn.out === p.id);
    const q = g.subQueue.find(x => x.outId === p.id);
    // v94: stanchezza in % (colore come il rombo) e forma, per capire chi cambiare
    const en = Math.round((p.en ?? 1) * 100), enc = en > 60 ? '#6fe36f' : en > 35 ? '#ffd23a' : '#ff5040';
    const fm = league && match.league && league.ps[league.me] && league.ps[league.me][p.name] ? ' ' + LG.formArrow(league.ps[league.me][p.name].f) : '';
    const spTag = (t.pk === p.name ? '<i class="spt">RIG</i>' : '') + (t.fk === p.name ? '<i class="spt">PUN</i>' : '');
    b.innerHTML = `<span>${p.num} ${p.name}${spTag}${p.injOut ? ' ✚ FUORI' : p.injured || p.hurt > 0 ? ' ✚' : ''}${q ? ' ⇄' : ''}</span><span>${bn.stage === 'coach' && bn.sp ? `<b class="bigt">T${p.sk.sho}</b>` : `${g.cfg.fatigue ? `<b style="color:${enc}">${en}%</b>${fm} · ` : ''}${roleTxt(p)} ${sk(p)}`}</span>`;
    b.addEventListener('click', () => {
      if (bn.stage === 'coach' && bn.sp) { if (p.role === 'GK' || p.off) { message('NON IL PORTIERE', 1.2); return; } const k = bn.sp; t[k] = t[k] === p.name ? null : p.name; spSave(t.name, k, t[k]); message(`${k === 'pk' ? 'RIGORISTA' : 'PUNIZIONI'}: ${t[k] ? p.name.toUpperCase() : 'AUTOMATICO'}`, 1.4); bn.sp = null; renderBench(); return; } // v109
      // v90: scegliendo due giocatori in campo si scambiano di posizione (es. centrocampista con attaccante, o uno in porta)
      if (bn.stage === 'out' && bn.in != null) { bn.out = p.id; $('bngo').click(); return; }
      if (bn.out != null && bn.out !== p.id && bn.in == null) { const A0 = game.players[bn.out]; if (S.swapPlayers(game, 0, bn.out, p.id)) message(`${A0.name.toUpperCase()} ⇄ ${p.name.toUpperCase()}`, 1.6); bn.out = null; renderBench(); return; }
      bn.out = bn.out === p.id ? null : p.id; renderBench(); }); on.appendChild(b);
  }
  const off = $('bnoff'); off.innerHTML = '';
  g.bench[0].forEach((p, i) => {
    const b = document.createElement('button'); b.className = 'nav bnp'; b.classList.toggle('pick', bn.in === i); b.classList.toggle('used', p.used);
    b.innerHTML = `<span>${p.num} ${p.name}${p.out ? ' (uscito)' : ''}</span><span>${roleTxt(p)} ${sk(p)}</span>`;
    b.addEventListener('click', () => { if (!p.used) { bn.in = bn.in === i ? null : i; renderBench(); } }); off.appendChild(b);
  });
  renderFocus();
}
$('benchpause').addEventListener('click', () => { if (game && game.htFlow && game.htFlow.ph === 'menu') openHtSubs(); else openBench(); }); // v117: all'intervallo schermata stile formazione
$('tacpause').addEventListener('click', () => { if (game && game.htFlow && game.htFlow.ph === 'menu') { openHtSubs(); return; } openBench(); bn.in = bn.out = null; bn.stage = 'coach'; focusIdx.bench = 0; renderBench(); }); // v103: Modulo
$('exitpause').addEventListener('click', () => { $('pause').classList.add('exitmode'); focusIdx.pause = 0; renderFocus(); });
$('exitno').addEventListener('click', () => { $('pause').classList.remove('exitmode'); focusIdx.pause = 0; renderFocus(); });
$('bnclose').addEventListener('click', () => { if (bn.stage && bn.stage !== 'pick') { bn.stage = 'pick'; bn.in = bn.out = null; focusIdx.bench = 0; renderBench(); return; } if (started) resumeGame(); });
$('bngo').addEventListener('click', () => {
  if (bn.out == null || bn.in == null) { message('SCEGLI CHI ESCE E CHI ENTRA', 1.4); return; }
  const bnOut0 = bn.out, bnIn0 = bn.in;
  const ok = S.requestSub(game, 0, bn.out, bn.in, true); // v110: il cambio si prenota; si torna alla panchina per farne altri, partono tutti insieme uscendo
  const gkBad = !ok && game.players[bnOut0] && game.bench[0][bnIn0] && (game.players[bnOut0].role === 'GK') !== (game.bench[0][bnIn0].role === 'GK'); /* v124: avviso del portiere */
  message(ok ? (game.mode === 'play' ? 'CAMBIO PRENOTATO · ALLA PROSSIMA PALLA FERMA' : 'CAMBIO PRENOTATO · ESCI DALLA PANCHINA PER FARLO') : gkBad ? (game.bench[0][bnIn0].role === 'GK' ? 'IL PORTIERE ENTRA SOLO AL POSTO DEL PORTIERE' : 'AL POSTO DEL PORTIERE ENTRA SOLO IL PORTIERE') : 'CAMBIO NON POSSIBILE', 2.4);
  bn.out = bn.in = null; bn.stage = 'pick'; renderBench();
});
function flushSubsNow() { // v110: uscendo dalla panchina a palla ferma partono tutti i cambi prenotati, insieme
  if (!game || game.mode === 'play' || !game.subQueue || !game.subQueue.length) return;
  const n0 = game.events.length; S.flushSubs(game);
  const nw = game.events.splice(n0); if (nw.length) { const sv = game.events; game.events = nw; handleEvents(); game.events = sv; }
}
$('replaypause').addEventListener('click', () => { const c = lastClip(40); startReplay(c, 'manual'); if (replay) { const b0 = Math.max(0, recBuf.length - CLIP_SECONDS * REC_FPS), k = clipStart(b0, recBuf.length - 1, false), s = recBuf.length - k >= 1.5 * REC_FPS ? k : b0; replay.pos = replay.start = Math.max(0, c.length - (recBuf.length - s)); } }); // v90: parte dagli ultimi 7 s, la linea del tempo arriva a 40
const ballOutOfPlay = () => ['restart', 'goal', 'foul', 'card', 'halftime'].includes(game.mode);

// ---------- ciclo ----------
newGame(); buildPlayers(); updateCamera(0, true);
// ---------- v22: registro di debug ----------
// annota pressioni dei tasti (o del dito), leva, azioni del gioco (passaggio/tiro con durata del tasto e velocita'),
// cambi di situazione e, 4 volte al secondo, posizione e velocita' del pallone. Si scarica come file e si manda in chat.
var rec, recPrev, recBallT, recPT, vidStream, vidRec, vidChunks = [], noteOpen = false; // niente valore iniziale: newGame() puo' averli gia' preparati
// v37: orologio con i millesimi, lo stesso formato del monitor joystick: serve ad allineare registro, monitor e video
function fmtClock(ms) { const d = new Date(ms), p = (n, k = 2) => String(n).padStart(k, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`; }
function recStart() {
  rec = settings.debugRec ? { app: 'SPOS', version: S.VERSION, started: new Date().toISOString(), avvio: fmtClock(Date.now()), startMs: Date.now(), platform: settings.platform,
    input: inputMode(), tapTime: game.cfg.tapTime, gameSpeed: game.cfg.gameSpeed, ballSpeed: game.cfg.ballSpeed,
    ua: navigator.userAgent, legend: { in: '[t, dx, dz, fire, ora]', ev: '[t, tipo, dettagli, ora]', b: '[t, x, z, altezza, velocita]',
      p: '[t, controllato, [x, z, direzione 0-7, stato] per ogni giocatore in ordine di id (0-10 ROSSI tu, 11-21 BLU computer)] 10 volte al secondo; stato: r corsa, s scivolata, d a terra, t tuffo, h testa, o fuori',
      note: '[t, minuto, punteggio, testo, ora]' },
    squadre: game.players.map(p => [p.id, p.team, p.role, p.name || '']),
    in: [], ev: [], b: [], p: [], note: [] } : null;
  recPrev = ''; recBallT = 0; recPT = 0;
  if (rec && settings.debugVideo) vidStart();
  $('recdl').style.display = rec ? '' : 'none';
}
let recClockT = 0;
// v42: video della scheda (opzione): Chrome chiede una volta quale scheda registrare, poi un file per tempo
var vidLight = false; // var: la usa gia' resize() all'avvio
async function vidStart() {
  try {
    if (settings.platform === 'touch' && !vidLight) { vidLight = true; resize(); }
    if (!vidStream || !vidStream.active) { // v116: dove non si puo' catturare la scheda (Chrome su Android) si registra il campo di gioco (senza le scritte sopra)
      const tab = navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia && !(settings.platform === 'touch' && /Android/i.test(navigator.userAgent));
      vidStream = tab ? await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 60 }, audio: false, preferCurrentTab: true }) : renderer.domElement.captureStream(settings.platform === 'touch' ? 24 : 30); }
    // v86: ogni registrazione ha i SUOI pezzi (prima la lista veniva svuotata dalla registrazione dopo e il file perdeva l'inizio: illeggibile)
    if (vidRec && vidRec.state !== 'inactive') return;
    const chunks = [];
    const mt = ['video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t)) || '';
    const bps = settings.platform === 'touch' ? 1500000 : 2500000, vr = new MediaRecorder(vidStream, mt ? { mimeType: mt, videoBitsPerSecond: bps } : { videoBitsPerSecond: bps });
    vr.chunks = chunks; vr.mt = mt || 'video/webm';
    vr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    vr.start(1000); vidRec = vr;
  } catch (e) { vidRec = null; message('VIDEO NON AVVIATO', 1.5); }
}
function vidStop(r) {
  if (!vidRec || vidRec.state === 'inactive') return;
  const d = new Date(r.startMs || Date.now()), pad = n => String(n).padStart(2, '0');
  const name = `SPOS_video_T${r.half || game.half}_${settings.platform}_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.${(vidRec.mt || '').includes('mp4') ? 'mp4' : 'webm'}`;
  const vr = vidRec; vidRec = null;
  vr.onstop = () => { const blob = new Blob(vr.chunks, { type: vr.mt.split(';')[0] }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); };
  vr.stop();
}
// v42: note del collaudo: N (o la matita sul telefono) mette in pausa e apre la casella; Invio salva nel registro
function openNote() {
  if (!rec || !started || menuName || noteOpen) return;
  noteOpen = true; keys.clear(); $('notebox').style.display = ''; $('notetxt').value = ''; setTimeout(() => $('notetxt').focus(), 30);
}
function closeNote(save) {
  if (!noteOpen) return;
  const txt = $('notetxt').value.trim();
  if (save && txt && rec) rec.note.push([+((game.time || 0)).toFixed(3), S.matchClockText ? S.matchClockText(game) : S.matchMinute(game), game.score.join('-'), txt, fmtClock(Date.now())]);
  noteOpen = false; $('notebox').style.display = 'none'; $('notetxt').blur(); keys.clear();
  if (save && txt) message('NOTA SALVATA', 1);
  last = performance.now();
}
$('notebtn').addEventListener('click', e => { e.preventDefault(); openNote(); });
$('noteok').addEventListener('click', () => closeNote(true));
$('notecancel').addEventListener('click', () => closeNote(false));
$('notetxt').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); closeNote(true); } else if (e.key === 'Escape') { e.preventDefault(); closeNote(false); } });
$('notetxt').addEventListener('keyup', e => e.stopPropagation());
function recClock() { // v37: ora con i millesimi sullo schermo mentre il registro e' attivo: si legge anche nel video
  const el = $('recclock'); if (!el) return;
  el.style.display = rec ? '' : 'none';
  if (rec) el.textContent = '● REG ' + fmtClock(Date.now()) + (settings.platform === 'touch' ? '' : '  ·  N = nota');
  const nb = $('notebtn'); if (nb) nb.style.display = rec && started && settings.platform === 'touch' ? '' : 'none';
}
function recStep(input) {
  if (!rec) return;
  if (rec.half == null && game.mode !== 'halftime') { rec.half = game.half; rec.livelloComputer = game.teams[1].level; rec.livelloTuo = game.teams[0].level; }
  const t = +((game.time || 0)).toFixed(3);
  const k = `${input.dx},${input.dz},${input.fire ? 1 : 0}`;
  if (k !== recPrev) { rec.in.push([t, input.dx, input.dz, input.fire ? 1 : 0, fmtClock(Date.now())]); recPrev = k; }
  for (const e of game.events) {
    const d = Object.assign({}, e); delete d.type;
    rec.ev.push([t, e.type, d, fmtClock(Date.now())]);
  }
  if (game.mode !== rec.lastMode) { rec.ev.push([t, 'mode', { mode: game.mode, restart: game.restart && game.restart.type }]); rec.lastMode = game.mode; }
  // v42: posizioni di tutti i giocatori 10 volte al secondo: con queste rivedo la partita mossa per mossa
  recPT -= STEP;
  if (recPT <= 0) { recPT = 0.1;
    const SC = { run: 'r', slide: 's', down: 'd', dive: 't', dhead: 'h', jhead: 'h', header: 'h', bike: 'h' };
    rec.p.push([t, game.controlled, game.players.map(p => p.off ? [0, 0, 0, 'o'] : [+p.x.toFixed(1), +p.z.toFixed(1), (Math.round(Math.atan2(p.fz, p.fx) / (Math.PI / 4)) + 8) % 8, SC[p.state] || p.state[0]])]);
  }
  recBallT -= STEP;
  if (recBallT <= 0) { recBallT = 0.1; const b = game.ball; rec.b.push([t, +b.x.toFixed(1), +b.z.toFixed(1), +b.y.toFixed(1), +Math.hypot(b.vx, b.vz).toFixed(1)]); }
  if (rec.in.length + rec.ev.length > 200000) { rec.ev.push([t, 'pieno', {}]); rec = Object.assign(rec, { full: true }); }
}
function recDownload(auto) {
  if (!rec) return;
  rec.saved = true;
  vidStop(rec);
  // v37: nel nome data e ora di inizio con i secondi, come quando parte la registrazione
  const d = new Date(rec.startMs || Date.now()), pad = n => String(n).padStart(2, '0');
  const name = `SPOS_registro_T${rec.half || game.half}_${settings.platform}_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.json`;
  rec.fine = fmtClock(Date.now());
  const blob = new Blob([JSON.stringify(Object.assign({}, rec, { score: game.score, minute: S.matchMinute(game), allenamento: game.train ? game.train.kind : null }))], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  // sul telefono, se possibile, apre la condivisione (WhatsApp, Drive, Claude...); altrimenti scarica il file
  if (!auto && settings.platform === 'touch' && navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file], title: name }).catch(e => { if (!e || e.name !== 'AbortError') dlBlob(blob, name); }); // v116: se la condivisione non parte, si scarica
    return;
  }
  dlBlob(blob, name);
}
function dlBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
$('recdl').addEventListener('click', () => recDownload(false));
$('recdl2').addEventListener('click', () => recDownload(false));

// v28: dissolvenza delle rimesse (nero tra l'uscita del pallone e la scena gia' pronta)
function fadeLevel() {
  const r = game && game.restart;
  if (!game || game.mode !== 'restart' || !r || !r.fade) return 0;
  const t = game.modeT, F = S.FADE;
  if (t < F.start || t >= F.end) return 0;
  if (t < F.black) return (t - F.start) / (F.black - F.start);
  if (t < F.hold) return 1; // un attimo di nero pieno
  return 1 - (t - F.hold) / (F.end - F.hold);
}
// ---------- v177: scene 3D dietro i menu' (menu3d.js) ----------
const withKit = (key, f) => { const c0 = TEAM_COLORS[0], m0 = match; TEAM_COLORS[0] = kitCols(teamByKey(key).home); match = { t0: key, t1: key }; try { return f(); } finally { TEAM_COLORS[0] = c0; match = m0; } };
const gkFor = {}, gkColsOf = T => gkFor[T.key] || (gkFor[T.key] = (() => { const cs = kitMain(kitCols(T.home)).filter(c => c != null), far = g => Math.min(...cs.map(c => colDist(g[0], c))), b = GK_PALETTE.slice().sort((a, q) => far(q) - far(a))[0]; return { shirt: b[0], shorts: b[1], socks: b[0] }; })());
const carCoach = {}, kitId = (T, k) => k === T.home ? 'h' : k === T.away ? 'a' : 'e' + k.shirt, POS_LONG = { GK: 'Portiere', DF: 'Difensore', MF: 'Centrocampista', FW: 'Attaccante' }; let luShow = 10;
var M3 = makeMenu3d({ THREE, S, scene, renderer, TEAMS, pose, makePlayerMesh, ballMesh, get settings() { return settings; }, get game() { return game; }, meshes: () => meshes, live: matchLive,
  build: (m, mo) => { const m0 = match, o0 = MO, r0 = rec; if (m) { match = m; MO = mo; } started = false; drone = null; pauseBg = null; try { newGame(); buildPlayers(); } finally { match = m0; MO = o0; rec = r0; } },
  draw: g => drawFrame(g), cull: c => stadiumCull(c),
  env: dt => { const b = game.ball; updateWeather(dt, b.x, b.z); updateCrowd(dt, game.mode === 'goal' ? 1 : 0); updateFlashes(dt); if (volMesh && volMesh.visible && volFx) volFx.tick(Math.min(0.1, dt), volMesh.material); },
  hideExtra: on => { marker.visible = false; label.style.display = 'none'; if (on) { ballMesh.visible = false; refMesh.root.visible = false; cardMesh.visible = false; } for (const m of tagMarks) m.visible = false; },
  duel: real => { const T = real ? [match.t0, match.t1].map(teamByKey) : tsFigKeys.map(teamByKey), K = T[1] && (real || tsMode === 'friendly') ? pickKits(T[0], T[1], real ? match : frOpts()) : T.map(q => q.home); return T.map((q, i) => ({ key: q.key, T: q, mk: kitId(q, K[i]), cols: kitCols(K[i]) })); },
  pitchKey: () => [settings.pitch, curStadium(), curTod(), settings.ball].join('|'),
  linePlayer: () => { if (!LU) return null; const el = document.querySelector('#lineup .lrow.focus'); if (el) luShow = +el.dataset.i; const i = LU.squad[luShow] ? luShow : 0, T = teamByKey(LU.me); return { p: LU.squad[i], i, T, cols: kitCols(T.home) }; },
  lineTag: p => { const b = $('lutag'), c = teamByKey(LU.me).home.shirt; b.innerHTML = `<b>${p.num}</b><div><small>${POS_LONG[p.role]}</small><span>${p.name}</span></div>`; b.style.setProperty('--c1', hexCss(c)); b.style.setProperty('--c2', lumC(c) > 120 ? '#14201a' : '#fff'); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); },
  gkCols: gkColsOf,
  car: () => { const C = carUI.C; if (!C || !$('car').classList.contains('hm')) return null; const T = teamByKey(C.me), M = carUI.mood(); if (C.pl) return { id: C.pl.name + C.me, p: { ...C.pl, num: C.pl.num || 10 }, teamName: 'CARRIERA', cols: C.pl.role === 'GK' ? gkColsOf(T) : kitCols(T.home), mood: M.k, cup: M.cup };
    const cc = carCoach[C.me] || (carCoach[C.me] = withKit(C.me, () => coachColors(0))); return { id: 'all' + C.me, p: { role: 'COACH', num: 0, name: '', hairStyle: cc.young ? 'rasati' : 'riga', hairCol: cc.young ? 0x1e140c : 0x2b1a0e }, teamName: T.name, cols: cc, mood: M.k, cup: M.cup }; } });
function presentStars() { // i tuoi tre giocatori migliori, uno dopo l'altro
  const T = teamByKey(match.t0), P = game.players.filter(p => p.team === 0 && !p.off).sort((a, b) => (b.price || 0) - (a.price || 0)).slice(0, 3).reverse(), c1 = hexCss(TEAM_COLORS[0].shirt), c2 = lumC(TEAM_COLORS[0].shirt) > 120 ? '#14201a' : '#fff';
  return P.map(p => ({ id: p.id, p, T, cols: p.role === 'GK' ? GK_COLORS[0] : TEAM_COLORS[0], html: `<div class="pbg"></div><div class="pn">${p.num}</div><div class="pb" style="background:${c1};color:${c2}"><span>${p.name}</span></div><div class="pr">${POS_LONG[p.role]} · ${game.teams[0].name}</div><div class="pss">` + (p.role === 'GK' ? [['Rigori', S.pkRate(p) * 20]] : [['Velocità', 'spd'], ['Controllo', 'ctl'], ['Passaggio', 'pas'], ['Tiro', 'sho']].map(([t, k]) => [t, Math.min(100, p.sk[k] / 7 * 100)])).map(([t, w], i) => `<div class="ps" style="--d:${0.5 + i * 0.1}s"><span>${t}</span><i><u style="width:${w}%"></u></i></div>`).join('') + '</div><div class="psk">Fuoco per saltare</div>' }));
}
function scrollArrows(box, el, txt = '') { // le freccine: dicono che sopra o sotto ci sono altre voci
  const mkA = d => { const b = document.createElement('button'); b.className = 'sarr ' + (d < 0 ? 'up' : 'dn'); b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); b.innerHTML = `<i>${d < 0 ? '▲' : '▼'}</i>${d > 0 && txt ? `<span>${txt}</span>` : ''}`; b.addEventListener('click', e => { e.stopPropagation(); el.scrollBy({ top: d * el.clientHeight * 0.75, behavior: 'smooth' }); }); box.appendChild(b); return b; };
  const up = mkA(-1), dn = mkA(1), upd = () => { up.classList.toggle('on', el.scrollTop > 4); dn.classList.toggle('on', el.scrollHeight - el.clientHeight - el.scrollTop > 4); const s = dn.querySelector('span'); if (s) s.style.display = el.scrollTop > el.clientHeight * 0.3 ? 'none' : ''; };
  el.addEventListener('scroll', upd, { passive: true }); new ResizeObserver(upd).observe(el); new MutationObserver(upd).observe(el, { childList: true, subtree: true }); upd(); }
const STEP = 1 / 60;
let acc = 0, last = performance.now();
let frameErr = null, ftFirePrev = true, trCamReset = false, trCd = 0, trCdN = null, trCdShown = 0, trCdTxt = '', trNote = ''; /* v127: 'RECUPERO!' resta scritto durante il conto alla rovescia */
function frame(now) { // v63: un errore non blocca piu' il gioco: si segnala e si va avanti
  try { frameBody(now); } catch (err) {
    console.error(err);
    if (!frameErr || frameErr !== String(err)) { frameErr = String(err); if (LAB) message('ERRORE: ' + frameErr.slice(0, 80), 4); if (rec && rec.ev) rec.ev.push([game ? +(game.time || 0).toFixed(3) : 0, 'error', { msg: String(err), stack: (err.stack || '').slice(0, 400) }]); }
  }
  requestAnimationFrame(frame);
}
let slowK = 1; function frameBody(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; poseDt = dt;
  if (bye) { pollMenuPad(dt); return; } // v128: uscito: non si disegna piu' niente
  const input = readInput();
  benchTaps(); benchTouchNav();
  if (M3.presenting) { M3.presentTick(dt, !!input.fire); if (audio && game) A.crowdTick(dt, 0.55, false, false); return; } // v177
  if (!replay && (menuName || M3.kind) && M3.tick(dt, menuName)) { acc = 0; pollMenuPad(dt); if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').classList.remove('show'); placeMessage(); } if (audio && game) A.crowdTick(dt, 0.1, true, musWant && !!menuName); xfadeTick(dt); return; }
  if (menuName === 'teamsel') tsAnim(dt);
  if (replay) { acc = 0; advanceReplay(dt); if (menuName) pollMenuPad(dt); }
  else if (menuName) { acc = 0; pollMenuPad(dt); if (hlMenu() && pauseBg) advancePauseBg(dt); }
  else if (intro) { acc = 0; introStep(dt, input); }
  else if (noteOpen) { acc = 0; }
  else if (!document.body.classList.contains('portrait')) {
    { const w = game && game.solo && game.solo.slow && settings.soloSlow !== false ? 0.6 : 1; slowK += (w - slowK) * Math.min(1, dt * 12); fastTick(dt); acc += dt * slowK * fastK; } /* v140; v166 tempo veloce del portiere */
    if (resumeT > 0) { resumeT -= dt; acc = 0; }
    if (game && game.train && !game.train.done && /^(atk|def)/.test(game.train.kind) && game.train.n !== trCdN) { trCdN = game.train.n; trCd = 3; trCdShown = 0; trCdTxt = game.train.n === 1 ? $('msg').textContent : trNote; trNote = ''; } /* v126: sfide in allenamento: conto alla rovescia 3-2-1 e fischio prima di ogni azione */
    if (trCd > 0) { if (!replay) { trCd -= dt; acc = 0; const k = Math.ceil(trCd); if (trCd > 0 && k !== trCdShown) { trCdShown = k; message((trCdTxt ? trCdTxt + ' · ' : '') + k, 0.9); } if (trCd <= 0) { trCd = 0; whistle('short'); } } }
    if ((drone && drone.freeze) || camFreezeT > 0) { camFreezeT = Math.max(0, camFreezeT - dt); acc = 0; } // v90: fermo immagine durante il volo della telecamera
    const trN0 = trPenView() ? game.train.n : null; /* v125 */
    while (acc >= STEP && !menuName) {
      ipSnap();
      S.step(game, input, STEP);
      recStep(input);
      handleEvents();
      { const b = game.ball; if (prevBallVy < -2 && b.vy >= 0 && b.y < 0.4) A.sBounce(-prevBallVy, game.cfg.pitchType); prevBallVy = b.vy; } // v62: rimbalzo
      recordFrame();
      if (pendingGoalReplay > 0) { pendingGoalReplay -= STEP * game.cfg.gameSpeed; if (pendingGoalReplay <= 0) { pendingGoalReplay = -1; startGoalReplay(); } }
      acc -= STEP;
    }
    if (trN0 != null && game.train && game.train.n !== trN0) trCamReset = true; /* v126: rigori in allenamento: niente dissolvenza in piu', resta solo quella al nero che nasconde il riposizionamento */
    if (trCamReset && (fadeLevel() >= 0.99 || !(game.mode === 'restart'))) { trCamReset = false; tvc.bp = null; tvc.lk = null; } /* v126: la telecamera si rimette a posto mentre lo schermo e' nero */
  }
  // v63: le statistiche finali si aprono appena possibile dopo il fischio (prima un timer poteva saltarle)
  // v70: dopo il fischio si festeggia (o si piange) e si esce dal campo; le statistiche arrivano dopo (fire per vederle subito)
  if (game && game.mode === 'fulltime' && !menuName && !replay && !noteOpen) {
    const inF = input.fire; if (inF && !ftFirePrev && game.modeT > 1.2) game.ftSkip = true; ftFirePrev = inF;
    if (!game.ftFlow && game.modeT >= 4 && !game.statsShown) { game.ftFlow = { t: 0 }; fadeBlack(true); } // v109: dopo qualche secondo di esultanza dissolvenza sul menu' finale con gli highlights
    if (game.ftFlow && !game.statsShown) { game.ftFlow.t += dt; if (game.ftFlow.t >= 0.5) game.ftSkip = true; }
    if (game.ftIn || game.modeT > 31 || game.ftSkip) { // v94: le statistiche (e il registro) quando sono tutti nel tunnel
      // v90: registro e video si salvano solo adesso: salvarli al fischio bloccava il gioco per qualche secondo (giocatori immobili)
      if (!game.statsShown) { game.statsShown = true; try { if (rec && !rec.saved) recDownload(true); } catch (e) { console.error(e); } }
      startPauseBg(); openStats(true); fadeBlack(false);
    }
  }
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').classList.remove('show'); placeMessage(); }
  breakTick(dt); // v109: intervallo con dissolvenza e highlights
  const RP = replay || (hlMenu() && pauseBg ? pauseBg : null); /* v103: sfondo della pausa con gli highlights (v109: anche all'intervallo e nel menu' finale) */
  const view = RP ? replayView(RP) : game;
  // v86: fluidita': il gioco si calcola 60 volte al secondo, ma si disegna a meta' strada tra gli ultimi due calcoli
  // (sugli schermi a 120 Hz prima un fotogramma si ripeteva e uno saltava: movimento a scatti)
  const ipOn = !replay && game && !menuName && !noteOpen && !intro && ipApply(Math.min(1, acc / STEP));
  { const wb = RP ? view.ball : game.ball; updateWeather((menuName || noteOpen) ? 0 : dt, wb.x, wb.z); }
  outlineMat.visible = !camBehind(); // v56: niente contorno scuro nella vista da dietro (da vicino si vedeva a pezzi)
  drawFrame(view); if (intro) introPost();
  xfadeTick(dt);
  if (menuName === 'bench' && !replay) { benchCamera(dt); stadiumCull(tvCam); renderer.render(scene, tvCam); }
  else if (RP && RP.cam !== 'swos') { updateReplayCam(view, dt, RP); stadiumCull(pcam); renderer.render(scene, pcam); }
  else if (intro) { stadiumCull(introCam); renderer.render(scene, introCam); } // v107: ingresso in campo
  else {
    let tgt = replay ? view.ball : S.shownBall(game);
    if (!replay && game.mode === 'goal' && game.hero != null && game.modeT > 0.8) { const h = game.players[game.hero]; tgt = { x: h.x, y: 0, z: h.z, vx: 0, vz: 0 }; } // v57: la telecamera segue chi esulta
    if (!replay && (game.mode === 'fulltime' || (game.mode === 'halftime' && !game.htBack))) { // v95: all'uscita la telecamera va verso il centro, dove c'e' il tunnel
      const k = Math.min(1, game.modeT / 3); tgt = { x: -HW * 0.45 * k, y: 0, z: game.ball.z * (1 - k), vx: 0, vz: 0 };
    }
    updateCamera(dt, fadeLevel() > 0.95 || htSnap, tgt); htSnap = false;
    const sh = camShake > 0.01 ? { x: (Math.random() - 0.5) * camShake, y: (Math.random() - 0.5) * camShake } : null; camShake *= Math.exp(-6 * dt); if (quakeT > 0 && !menuName) { quakeT -= dt; camShake = Math.max(camShake, 0.9 * Math.min(1, quakeT)); } /* v168 terremoto */ // v76: il meteorite fa tremare un po' l'immagine
    if (sh) { camera.position.x += sh.x; camera.position.y += sh.y; } const rcam = droneRender(dt); lastRcam = rcam; stadiumCull(rcam, rcam !== camera); if (LAB) { if (drone) { camDiagTail = 3; camDiag(rcam); } else if (camDiagTail > 0) { camDiagTail--; camDiag(rcam); } } /* v101: durante il volo tetto e tribune vicine sempre nascosti (lo sfarfallio era il doppio controllo, gia' tolto) */ /* v97: una sola volta per fotogramma (prima due: tribune e tetto accesi e spenti di continuo durante la gru) */ /* v96: in volo il tetto si nasconde solo quando la telecamera ci passa sopra */ renderer.render(scene, rcam); /* v91: in volo nasconde le tribune vicine (prima ci passava attraverso: il riquadro bianco e rosso) */ if (sh) { camera.position.x -= sh.x; camera.position.y -= sh.y; }
    if (xfadeSnap) { xfadeSnap = false; xfadeStart(); } // v106: fine del volo: l'ultima immagine del volo sfuma su quella nuova (niente scatto)
  } // a schermo nero la telecamera salta sul pallone
  if (game && !replay) { // v90: suoni legati al cambio di situazione
    if (game.mode !== audPrevMode) {
      if (spaceOn() && game.mode === 'restart' && audPrevMode === 'goal') A.sWhiteHole();
      if (game.mode === 'restart' && game.restart && (game.restart.type === 'corner' || (game.restart.type === 'freekick' && Math.abs(game.ball.z) > S.PITCH.L / 2 - 30))) A.crowdChant();
      audPrevMode = game.mode;
    }
  }
  if (game) { const b = game.ball, ex0 = Math.max(0, Math.min(1, 1 - (S.PITCH.L / 2 - Math.abs(b.z)) / 32)); updateCrowd(menuName || noteOpen ? 0 : dt, game.mode === 'goal' ? 1 : game.mode === 'fulltime' ? 0.9 : 0); void ex0; }
  if (audio && game) { const b = game.ball, ex = Math.max(0, Math.min(1, 1 - (S.PITCH.L / 2 - Math.abs(b.z)) / 32)); A.crowdTick(dt, intro ? 0.55 : game.mode === 'play' ? ex * ex : 0.1, intro ? false : !!menuName || !!replay || !started, !intro && musWant && !!menuName); } /* v109: nell'ingresso in campo il pubblico e' piu' caldo */
  // v90b: con le telecamere TV e da dietro il radar sta sempre in basso a destra, girato nel verso del gioco
  { const corner = radarOverlay && radarW && tvMode() && !replay, tch = document.body.classList.contains('touch'); // v127: dall'alto il radar resta in alto anche sulle punizioni; col touch mai sotto il tasto di tiro
    document.body.classList.toggle('radarcorner', false);
    if (corner) {
      const back = tvMode() && (camBehind() || behindPlay()), a = back ? (camBehind() ? Math.sign(spc.gz) || 1 : game.teams[0].attack) : 0;
      const deg = back ? (a > 0 ? 90 : -90) : 0, sc = 0.72, vw = (back ? radarH : radarW) * sc, vh = (back ? radarW : radarH) * sc;
      const cx = window.innerWidth - 18 - vw / 2, cy = tch ? 58 + vh / 2 : window.innerHeight - 14 - vh / 2;
      radarCv.style.left = (cx - radarW / 2) + 'px'; radarCv.style.top = (cy - radarH / 2) + 'px';
      radarCv.style.transformOrigin = 'center center'; radarCv.style.transform = `rotate(${deg}deg) scale(${sc})`;
    } else if (radarCv.style.transform) { radarCv.style.transform = ''; radarCv.style.transformOrigin = ''; resize(); }
  }
  if (volMesh && volMesh.visible && volFx) volFx.tick(Math.min(0.1, dt), volMesh.material); // v127
  updateFlashes((menuName || noteOpen) ? 0 : dt);
  drawCutscene();
  hud(); updateLabel(); drawRadar();
  if (game && game.train) trainHud(); else document.body.classList.remove('training');
  $('fade').style.opacity = replay || menuName === 'bench' ? 0 : Math.max(fadeLevel(), transFade).toFixed(3); // v117: in panchina mai schermo nero (si entrava durante la dissolvenza)
  drawBlur();
  recClock();
  if (ipOn) ipRestore();
}
const IP = { p: null, b: null, save: null };
function ipSnap() {
  if (!game) return;
  IP.p = game.players.map(p => [p.x, p.z]); const b = game.ball; IP.b = [b.x, b.y, b.z];
}
function ipApply(a) {
  if (!IP.p || IP.p.length !== game.players.length) return false;
  const b = game.ball; IP.save = { p: game.players.map(p => [p.x, p.z]), b: [b.x, b.y, b.z] };
  const L = (o, n) => o + (n - o) * a;
  game.players.forEach((p, i) => { const o = IP.p[i]; if (Math.abs(p.x - o[0]) + Math.abs(p.z - o[1]) < 2) { p.x = L(o[0], p.x); p.z = L(o[1], p.z); } });
  if (Math.abs(b.x - IP.b[0]) + Math.abs(b.z - IP.b[2]) < 3) { b.x = L(IP.b[0], b.x); b.y = L(IP.b[1], b.y); b.z = L(IP.b[2], b.z); }
  return true;
}
function ipRestore() {
  const sv = IP.save; if (!sv) return;
  game.players.forEach((p, i) => { p.x = sv.p[i][0]; p.z = sv.p[i][1]; });
  const b = game.ball; b.x = sv.b[0]; b.y = sv.b[1]; b.z = sv.b[2]; IP.save = null;
}
scrollArrows($('lineup').querySelector('.lucol'), $('lulist'), 'Panchina'); scrollArrows($('car').querySelector('.panel'), $('carbtns')); // v177
requestAnimationFrame(frame);
initNames(TEAMS); softMenus(OVERLAYS.filter(o => !['bench', 'replay', 'bye'].includes(o)).map(o => $(o))); // v152: menu' in minuscolo
$('ver').textContent = 'SPOS ' + S.VERSION; $('menuver').textContent = S.VERSION; // v166: versione anche nel menu' principale
 { const pv = $('pfver'); if (pv) pv.textContent = 'versione ' + S.VERSION.replace(/^v/, '') + ' · © 2026 Giuseppe Madonia'; } // v115
// accesso per i collaudi automatici (non usato dal gioco)
window.__spos = { get rec() { return rec; }, recDownload, get game() { return game; }, get highlights() { return highlights; }, get replay() { return replay; } };

// v31: pulsante tutto schermo (entra / esci), utile soprattutto su Chrome per cellulare
(function fullscreenButton() {
  const btn = document.getElementById('fsbtn'); if (!btn) return;
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req) { btn.classList.add('nofs'); return; } // es. Safari su iPhone non lo permette per le pagine
  const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const sync = () => { document.body.classList.toggle('fs', isFs()); btn.title = isFs() ? 'Esci dal tutto schermo' : 'Tutto schermo'; setTimeout(() => { try { resize(); } catch (e) {} }, 150); };
  btn.addEventListener('click', async e => {
    e.stopPropagation(); btn.blur();
    try {
      if (isFs()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else {
        await req.call(el, { navigationUI: 'hide' });
        // v103: su Chrome il tasto Esc resta al gioco (torna indietro); per uscire dal tutto schermo si tiene premuto Esc
        if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(() => {});
        if (matchMedia('(pointer: coarse)').matches && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
      }
    } catch (err) {}
  });
  btn.addEventListener('keydown', e => e.preventDefault()); // la barra spaziatrice resta per il tiro
  document.addEventListener('fullscreenchange', sync); document.addEventListener('webkitfullscreenchange', sync);
})();

// v87: il puntatore del mouse sparisce dopo 2 secondi fermo e ricompare appena lo muovi
(() => { let t = null; const show = () => { document.body.style.cursor = ''; clearTimeout(t); t = setTimeout(() => { document.body.style.cursor = 'none'; }, 2000); };
  window.addEventListener('mousemove', show); show(); })();

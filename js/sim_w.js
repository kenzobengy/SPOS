globalThis.__mkSim=function(){
// SPOS - Super Peppe Old-school Soccer - logica di gioco (nessuna grafica qui dentro)
// Coordinate in metri: x = larghezza campo (-34..34), z = lunghezza (-52.5..52.5), y = altezza.
// Sullo schermo "su" corrisponde a z negativo.

const VERSION = 'v178';

// v117: calcio a 5 indoor: la pagina si ricarica con il campo piccolo (le misure del campo si fissano all'avvio)
const C5 = !!(typeof globalThis !== 'undefined' && globalThis.SPOS_C5);
const PITCH = C5 ? { W: 24, L: 42, goalW: 3.6, goalH: 2.2, boxW: 15, boxD: 6.5, smallW: 6, smallD: 2 } : {
  W: 68, L: 105,
  goalW: 8.55, goalH: 3.4,   // v47: porta di SWOS: 64 unita' tra i pali (8,55 m), traversa a 15 unita' (3,4 m)
  boxW: 40.32, boxD: 16.5,
  smallW: 18.32, smallD: 5.5,
};
const C5_IDS = [0, 2, 6, 7, 9]; // portiere, difensore centrale, due centrocampisti, punta: i 5 in campo (gli altri restano fuori)

// Valori regolabili: e' qui che si cerca il "sapore" SWOS.
const DEFAULTS = {
  periods: 2,            // v51: di nuovo due tempi (+ recupero)
  periodMinutes: 45,     // minuti di gioco per tempo
  halfSeconds: 120,      // durata reale di un tempo in secondi
  gameSpeed: 1.0,
  playerSpeed: 8.2,      // m/s di un giocatore medio (v27: misurato sui video di SWOS)
  playerAccel: 110,      // v39: risposta alla leva quasi immediata come in SWOS (inversione in ~0,15 s)
  // v44: fisica della palla con i valori originali di SWOS (Amiga, 50 Hz) convertiti in metri:
  // 1 unita' di SWOS = 0,1336 m; velocita' SWOS x 0,012945 = m/s; altezza: traversa (15 unita') = 3,4 m
  ballRollDrag: 0,
  ballRollFric: 9.1,    // v86: SWOS -16 a fotogramma, misurato nei registri: 9,1 m/s2
  ballAirFric: 6.47,    // SWOS: -10 in aria
  ballAirDrag: 0,
  gravity: 39.85,       // SWOS: 0,0703 unita'/fotogramma^2 (in altezza)
  crossVy: 22.7,         // v44: cross del computer: calcio alto di SWOS (2,0 unita'/fotogramma)
  bounceH: 0.75,
  bounce: 0.625,        // SWOS (campo normale): ogni rimbalzo tiene 160/256 della velocita' verticale e 192/256 di quella orizzontale
  dribblePush: 1.32,
  touchCooldown: 0.12,
  tapTime: 0.23,         // colpetto = passaggio (v26: soglia misurata su SWOS)
  maxHold: 0.35,         // oltre il colpetto: il tiro parte subito e si rinforza finche' tieni premuto
  passMin: 13, passMax: 32,
  shotMin: 28, shotMax: 40,   // v20: tiri misurati sui video di SWOS (calcio tipico 28 m/s, punte 40-46)
  ballSpeed: 1.0,        // cursore Velocita' palla
  headerAftertouch: false, // effetto dopo il colpo di testa (opzione)
  backpass: true,        // v30: retropassaggio: niente presa con le mani su passaggio di piede del compagno
  gkHoldLimit: false,
  poolPhysics: false,   // v81: realismo: nelle pozzanghere (e nella lava) la palla rallenta e rimbalza meno    // v30: palla in mano al massimo 6 s, poi a terra
  stoppage: false,       // v30: recupero calcolato sul tempo perso
  injuries: true,
  fatigue: false,        // v90: stanchezza (opzione): chi corre tanto rallenta un po'; rombo verde, giallo, rosso, rosso lampeggiante
  maxSubs: 5,            // v90: cambi con le regole moderne (5); 3 come in SWOS        // v34: infortuni semplici (giocatore piu' lento)
  stoppageShow: true,    // v30: minuti di recupero annunciati (false = a sorpresa)
  aftertouchTime: 0.5,   // v26: dal registro del joystick l'effetto si da' fino a ~0,5 s
  curve: 24,
  slideSpeed: 23.2, slideDecel: 62, slideTime: 0.75, // v45: scivolata di SWOS (1792, frenata 96/fotogramma)  // v27: come nei video di SWOS, in piedi dopo circa 0,7 s   // scivolata come SWOS: circa 2,5 m, poi a terra fino a quasi 1 s
  slideMove: 0.38,      // secondi in cui scivola; il resto e' a terra
  ballControl: 1.0,     // regolazione del controllo di palla (cursore)
  aiSkill: 0.6,
  // movimento "alla CRT": in lunghezza si va piu' veloci, cosi' sullo schermo (campo schiacciato a 0.80)
  // i movimenti sembrano uguali in tutte le direzioni, come sul monitor dell'Amiga
  vScale: 1.25,
  offside: false,       // fuorigioco (in SWOS non c'era): opzione
  bicycle: true,        // rovesciata (v52: accesa di base)
  // livelli della modalita' test: squadra 0 = tua, cambia a ogni tempo
  difficulty: 'NORMALE',                  // v51: livello del computer (FACILE, NORMALE, DIFFICILE, CAMPIONE)
  humanLevel: 'FORTI',                    // la tua squadra
  tactics: ['442', '442'],                // v51: tattiche di SWOS
  pkGuide: true,                          // v51: sui rigori contro scegli tu il lato del tuffo
  pitch: 'NORMALE',                       // v51: tipo di campo di SWOS
};

// abilita' da 0 a 7 come in SWOS: media e oscillazione per livello
const LEVELS = { FORTI: [6, 1], MEDI: [4, 1], SCARSI: [2, 1],
  FACILE: [2, 1], NORMALE: [3, 1], DIFFICILE: [4, 1], CAMPIONE: [6, 1] };   // v51: i 4 livelli del computer
const AI_SKILL = { 'MOLTO FACILE': 0.2, FACILE: 0.35, NORMALE: 0.5, DIFFICILE: 0.7, CAMPIONE: 0.9 };
const DIFFICULTIES = ['MOLTO FACILE', 'FACILE', 'NORMALE', 'DIFFICILE', 'CAMPIONE'];
// v99: 5 livelli: NORMALE e' il computer di sempre; gli altri cambiano solo il 'cervello' del computer (non le statistiche dei giocatori)
const DL_OF = { 'MOLTO FACILE': -2, FACILE: -1, NORMALE: 0, DIFFICILE: 1, CAMPIONE: 2 };
let DL = 0; // livello della partita in corso (-2..+2)
const dlOf = p => (p && p.team === 1 ? DL : 0);
const AI_ERR = [1.9, 1.4, 1, 0.7, 0.45], AI_ERR0 = [0.05, 0.025, 0, 0, 0]; // precisione di passaggi e tiri
const AI_RUN = [0.9, 0.95, 1, 1.03, 1.06];   // grinta: quanto spinge nelle corse
const AI_THINK = [1.5, 1.25, 1, 0.85, 0.7];  // tempo per decidere con la palla al piede
const aiErr = (p, e) => { const d = dlOf(p) + 2; return e * AI_ERR[d] + AI_ERR0[d]; };
// v51: i 7 campi di SWOS (FROZEN, MUDDY, WET, SOFT, NORMAL, DRY, HARD): fr = attrito in piu' a terra,
// bh / bv = velocita' persa a ogni rimbalzo (in 256esimi) in orizzontale e in verticale
const PITCHES = {
  GHIACCIATO: { fr: -2, bh: 24, bv: 88 }, FANGOSO: { fr: 2, bh: 80, bv: 112 }, BAGNATO: { fr: 3, bh: 80, bv: 104 },
  MORBIDO: { fr: 0, bh: 72, bv: 104 }, NORMALE: { fr: 0, bh: 64, bv: 96 }, SECCO: { fr: -1, bh: 40, bv: 88 }, DURO: { fr: -1, bh: 32, bv: 80 },
  LAVA: { fr: -1, bh: 48, bv: 84 },
  SPAZIO: { fr: 0, bh: 64, bv: 96 },
  HAPPY: { fr: 1, bh: 72, bv: 104 },   // v117: Happy Hour: pozze di birra con la schiuma, ci si scivola
  CALCETTO: { fr: -1, bh: 40, bv: 88 }, // v117: calcio a 5 indoor: pavimento veloce  // v90: campo nello spazio (solo amichevoli): palla normale, giocatori un po' senza peso   // v76: campo di lava (solo amichevoli): roccia dura, rimbalzi vivaci
};
const PITCH_KEYS = Object.keys(PITCHES);
const SKILLS = ['spd', 'ctl', 'pas', 'sho', 'tac', 'hea'];

const { W, L } = PITCH;
const HW = W / 2, HL = L / 2;

const FORMATION = [
  { role: 'GK', x: 0, d: 0.02 },
  { role: 'DF', x: -0.62, d: 0.2 }, { role: 'DF', x: -0.22, d: 0.16 },
  { role: 'DF', x: 0.22, d: 0.16 }, { role: 'DF', x: 0.62, d: 0.2 },
  { role: 'MF', x: -0.62, d: 0.43 }, { role: 'MF', x: -0.22, d: 0.38 },
  { role: 'MF', x: 0.22, d: 0.38 }, { role: 'MF', x: 0.62, d: 0.43 },
  { role: 'FW', x: -0.18, d: 0.62 }, { role: 'FW', x: 0.18, d: 0.66 },
];

// ---------- v44: valori di SWOS ----------
const SW_U = 0.1336;                 // metri per unita' di SWOS
const SW_V = 0.012945;               // m/s per unita' di velocita' di SWOS
const SW_Z = 3.4 / 15;               // metri di altezza per unita' (traversa a 15)
const SW_DZ = 50 * SW_Z;             // m/s per unita'/fotogramma in altezza
const SW_SKILL = s => clamp(Math.round(s * 7), 0, 7);
const SW_PASS_INC = [0, 48, 96, 144, 192, 256, 320, 384];
const SW_KICK_INC = [-384, -270, -162, -54, 54, 162, 270, 384];
const SW_FIN_INC = [-288, -160, -32, 96, 224, 352, 480, 608];
const SW_SPIN_MULT = [5, 4, 3, 2, 2, 2, 2, 1, 1, 1];
const SW_KICK_SPIN = [-32, 0, 32, 0, 0, -23, 23, 0, 0, -32, 0, 32, 23, 0, 0, 23, 32, 0, -32, 0, 0, 23, -23, 0, 0, 32, 0, -32, -23, 0, 0, -23];
const SW_PASS_SPIN = [-16, 0, 16, 0, 0, -11, 11, 0, 0, -16, 0, 16, 11, 0, 0, 11, 16, 0, -16, 0, 0, 11, -11, 0, 0, 16, 0, -16, -11, 0, 0, -11];
// v47: tabelle del portiere di SWOS (GoalieSkill 0..7): velocita' di piazzamento, corsa "senza parata",
// indice del tuffo (16 valori estratti dal contatore), soglie presa/respinta
const GK_T = [
  { pos: 0x340, ns: 0xA0, idx: [4,5,6,7,7,7,7,7,7,7,7,7,7,7,7,7], f2A: 3, f2C: 5, f30: 5, f34: 2, f36: 6, f3A: 5 },
  { pos: 0x360, ns: 0xB0, idx: [3,4,5,6,6,6,6,6,6,6,6,6,6,7,7,7], f2A: 4, f2C: 5, f30: 6, f34: 3, f36: 6, f3A: 6 },
  { pos: 0x380, ns: 0xC0, idx: [2,3,4,5,5,5,5,5,5,5,5,5,5,6,7,7], f2A: 5, f2C: 5, f30: 7, f34: 4, f36: 6, f3A: 7 },
  { pos: 0x3A0, ns: 0xD0, idx: [1,2,3,4,4,4,4,4,4,4,4,4,4,5,6,7], f2A: 6, f2C: 5, f30: 8, f34: 5, f36: 6, f3A: 8 },
  { pos: 0x3C0, ns: 0xE0, idx: [0,1,2,3,3,3,3,3,3,3,3,3,3,4,5,6], f2A: 6, f2C: 6, f30: 9, f34: 6, f36: 6, f3A: 9 },
  { pos: 0x3E0, ns: 0xF0, idx: [0,1,1,2,2,2,2,2,2,2,2,2,2,3,4,5], f2A: 7, f2C: 6, f30: 10, f34: 7, f36: 6, f3A: 10 },
  { pos: 0x400, ns: 0x100, idx: [0,0,0,1,1,1,1,1,1,1,1,1,1,2,3,4], f2A: 8, f2C: 6, f30: 11, f34: 8, f36: 6, f3A: 11 },
  { pos: 0x400, ns: 0x100, idx: [0,0,0,0,0,0,0,0,0,0,0,0,0,1,2,3], f2A: 9, f2C: 6, f30: 12, f34: 9, f36: 6, f3A: 12 },
];
const GK_DIVE = [3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0, 6.5]; // unita'/fotogramma di SWOS
const SW_UY = SW_U * 1.25;          // metri (lungo il campo) per unita' di SWOS in verticale
const SW_UF = 50 * SW_U;            // m/s per unita'/fotogramma
// direzione a 8 come SWOS: 0 su (verso -z sullo schermo), 1 su-destra, 2 destra... in senso orario; -1 = leva al centro
function dir8(x, z) { if (!x && !z) return -1; return ((Math.round(Math.atan2(x, -z) / (Math.PI / 4)) % 8) + 8) % 8; }
// velocita' del passaggio di SWOS in base alla distanza dal compagno (in unita' di SWOS)
function swPassSpeed(dm) {
  const d = dm / SW_U, d2 = d * d;
  const sp = d2 < 2500 ? 1536 : d2 < 10000 ? 1664 : d2 < 22500 ? 1792 : d2 < 40000 ? 1877 : d2 < 62500 ? 1962 : d2 < 90000 ? 2048 : d2 < 122500 ? 2133 : 2218;
  return sp;
}
const NAMES = [
  ['Ferri', 'Bassi', 'Conti', 'Galli', 'Riva', 'Moretti', 'Sala', 'Testa', 'Longo', 'Villa', 'Marini'],
  ['Hale', 'Brook', 'Dunn', 'Foster', 'Grant', 'Kemp', 'Lowe', 'Marsh', 'Price', 'Shaw', 'Webb'],
];
const BENCH_NAMES = [['Rossetti', 'Neri', 'Fabbri', 'Pace', 'Greco'], ['Lane', 'Croft', 'Reed', 'Ashby', 'North']];
const BENCH_ROLES = ['GK', 'DF', 'MF', 'MF', 'FW'];

// ---------- utilita' ----------
const len = (x, z) => Math.hypot(x, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function norm(x, z) { const l = Math.hypot(x, z); return l > 1e-6 ? { x: x / l, z: z / l } : { x: 0, z: 0 }; }
function rotate(d, ang) { const c = Math.cos(ang), s = Math.sin(ang); return { x: d.x * c - d.z * s, z: d.x * s + d.z * c }; }
function quantize8(x, z) {
  if (Math.hypot(x, z) < 1e-6) return { x: 0, z: 0 };
  const a = Math.round(Math.atan2(z, x) / (Math.PI / 4)) * (Math.PI / 4);
  return { x: Math.cos(a), z: Math.sin(a) };
}

let rnd = Math.random;
function setRandom(fn) { rnd = fn; }
const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 0.5; // circa normale, -3..3
const sk = (p, k) => p.sk[k] / 7; // abilita' 0..1

// giocatori ancora in campo
const active = g => g.players.filter(p => !p.off);

// ---------- statistiche (come la schermata del tasto S di SWOS, piu' passaggi e fuorigioco) ----------
function newStats() { return { shots: 0, onTarget: 0, corners: 0, fouls: 0, yellow: 0, red: 0, offsides: 0, poss: 0, passes: 0, passesOk: 0 }; }
function statsView(g) {
  const tot = g.stats[0].poss + g.stats[1].poss || 1;
  return g.stats.map(st => ({ ...st, possPct: Math.round(st.poss / tot * 100), passPct: st.passes ? Math.round(st.passesOk / st.passes * 100) : 0 }));
}
// v110: statistiche per giocatore (per le pagelle): per squadra e nome, cosi' chi entra ha le sue
function pst(g, p) { if (!p) return null; const k = p.team + '|' + p.name, P = g.pst || (g.pst = {});
  return P[k] || (P[k] = { team: p.team, name: p.name, num: p.num, role: p.role, t: 0, g: 0, a: 0, sh: 0, sot: 0, pa: 0, pok: 0, tk: 0, fo: 0, sv: 0, ga: 0, og: 0, pc: 0, pw: 0, psv: 0, yc: 0, rc: 0, lo: 0 }); }
function passDone(g, team) {
  if (!g.pendingPass) return;
  if (g.pendingPass.team === team) { g.stats[team].passesOk++; const q = g.pendingPass.id != null && g.players[g.pendingPass.id]; if (q && q.name === g.pendingPass.name) { pst(g, q).pok++; g.lastAssist = { team, name: q.name, t: g.time || 0 }; } }
  g.pendingPass = null;
}
function towardGoal(g, team, x, z, dir, maxDist) {
  const og = oppGoalZ(g, team), d = Math.hypot(x, og - z);
  if (d > maxDist) return false;
  const tg = norm(-x, (og - z) / g.cfg.vScale);
  return dir.x * tg.x + dir.z * tg.z > 0.72;
}

// ---------- creazione partita ----------
function createGame(cfgOverrides = {}) {
  const cfg = { ...DEFAULTS, ...cfgOverrides };
  if (AI_SKILL[cfg.difficulty] != null) cfg.aiSkill = AI_SKILL[cfg.difficulty];
  DL = DL_OF[cfg.difficulty] ?? 0;
  const refLevel = cfg.referee === 'CASUALE' || !REF[cfg.referee] ? (cfg.referee === 'CASUALE' ? ['INGLESE', 'NORMALE', 'SEVERO'][Math.floor(rnd() * 3)] : 'NORMALE') : cfg.referee;
  // v51: campo di SWOS: attrito a terra e rimbalzi (orizzontale e verticale) dalle tabelle originali
  { const P = PITCHES[cfg.pitch === 'CASUALE' ? PITCH_KEYS[Math.floor(rnd() * 7)] : cfg.pitch] || PITCHES.NORMALE;
    cfg.pitchType = Object.keys(PITCHES).find(k => PITCHES[k] === P);
    cfg.ballRollFric = (16 + P.fr) * 9.1 / 16; /* v86: frenata misurata in SWOS */ cfg.bounceH = (256 - P.bh) / 256; cfg.bounce = (256 - P.bv) / 256; }
  const g = { refLevel,
    cfg,
    half: 1, clock: 0, score: [0, 0],
    teams: [
      { name: 'ROSSI', attack: -1, level: cfg.humanLevel },
      { name: 'BLU', attack: 1, level: cfg.difficulty },
    ],
    players: [],
    ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0 },
    lastTouch: { team: -1, id: -1 },
    controlled: 0,
    mode: 'restart', modeT: 0,
    restart: null,
    pending: null,     // cosa succede dopo un fischio
    ref: null,         // arbitro in campo (solo per i cartellini)
    kick: { t: 99, human: false, perp: { x: 0, z: 0 }, dir: { x: 0, z: -1 } },
    hold: { on: false, t: 0 },
    prevFire: false,
    gkHold: null,
    events: [],
    stats: [newStats(), newStats()],
    lastShot: null,      // ultimo tiro verso la porta, per i tiri nello specchio
    pendingPass: null,   // ultimo passaggio, per i passaggi riusciti
    aerial: null,        // dove cade la palla alta (cross), per chi la attacca
  };
  let id = 0;
  for (let t = 0; t < 2; t++) {
    FORMATION.forEach((f, i) => {
      g.players.push({
        id: id++, team: t, num: i + 1, slot: i - 1, role: f.role, name: NAMES[t][i],
        hx: f.x, hd: f.d,
        x: 0, z: 0, vx: 0, vz: 0, dvx: 0, dvz: 0,
        fx: 0, fz: t === 0 ? -1 : 1,
        state: 'run', st: 0, cool: 0, slideCool: 0, aiT: rnd() * 0.3, anim: rnd() * 6,
        sk: {}, yellow: 0, off: false, wall: false, lastBallTouch: -9, injured: false,
      });
    });
  }
  setTeamLevel(g, 0, g.teams[0].level);
  setTeamLevel(g, 1, g.teams[1].level);
  setTactic(g, 0, cfg.tactics[0]); setTactic(g, 1, cfg.tactics[1]);
  makeBench(g);
  // v76: squadre vere di SWOS: nomi, numeri, abilita', pelle, panchina e modulo dai dischi
  if (cfg.teamsData) for (let t = 0; t < 2; t++) {
    const T = cfg.teamsData[t]; if (!T) continue;
    g.teams[t].name = T.name; g.teams[t].key = T.key; g.teams[t].pk = T.pk || null; g.teams[t].fk = T.fk || null; // v109
    const NS = C5 ? 5 : 11, PL = g.players.filter(p => p.team === t);
    const slots = C5 ? C5_IDS.map(k => PL[k]) : PL; // v117: nel calcio a 5 i primi 5 della formazione vanno nei 5 posti in campo
    slots.forEach((p, i) => { const d = T.players[i]; if (!d) return; p.name = d.name; p.num = d.num; p.sk = { ...d.sk }; p.pos = d.pos; p.price = d.price; p.skin = d.skin; if (d.hairCol != null) { p.hairCol = d.hairCol; p.hairStyle = d.hairStyle; } if (d.tone != null) p.tone = d.tone; /* v132: il tuo giocatore */ if (d.injured) p.injured = true; if (T.offIdx && T.offIdx.includes(i)) { p.off = true; p.c5out = true; } });
    if (C5) PL.forEach((p, i) => { if (!C5_IDS.includes(i)) { p.off = true; p.c5out = true; p.name = '-'; } });
    g.bench[t] = T.players.slice(NS, NS + (C5 ? 7 : 5)).map(d => d).sort((a, b) => ({ GK: 0, DF: 1, MF: 2, FW: 3 }[a.role] ?? 2) - ({ GK: 0, DF: 1, MF: 2, FW: 3 }[b.role] ?? 2)).map((d, i) => /* v125: panchina in ordine di ruolo: portiere, difensori, centrocampisti, attaccanti */ ({ name: d.name, num: d.num, role: d.role, pos: d.pos, price: d.price, sk: { ...d.sk }, skin: d.skin, injured: !!d.injured, used: false, lk: 60 + t * 11 + i * 5 }));
    if (T.tactic && TACTICS[T.tactic] && !(t === 0 && cfg.humanTactic)) setTactic(g, t, T.tactic);
    if (C5) g.teams[t].c5tac = T.c5tac && C5_TACTICS[T.c5tac] ? T.c5tac : Object.keys(C5_TACTICS)[t === 1 ? Math.floor(rnd() * 3) : 0]; // v118: modulo del calcio a 5
  }
  if (C5) for (const t of [0, 1]) g.players.filter(p => p.team === t).forEach((p, i) => { if (!C5_IDS.includes(i)) { p.off = true; p.c5out = true; } });
  setKickoff(g, 0);
  return g;
}

function setTeamLevel(g, team, level) {
  const [mean, spread] = LEVELS[level] || LEVELS.MEDI;
  g.teams[team].level = level;
  for (const p of g.players) if (p.team === team) {
    for (const k of SKILLS) p.sk[k] = clamp(Math.round(mean + (rnd() * 2 - 1) * spread), 0, 7);
  }
}

const ownGoalZ = (g, team) => -g.teams[team].attack * HL;
const oppGoalZ = (g, team) => g.teams[team].attack * HL;
// v45: velocita' vera di SWOS: 928..1250 secondo l'abilita' (12..16,2 m/s); il cursore "velocita' giocatori" la scala (8,2 = 100%)
const speedOf = (g, p) => (928 + 46 * SW_SKILL(sk(p, 'spd'))) * SW_V * (g.cfg.playerSpeed / 8.2) * (p.injured ? 0.88 : 1)
  * (g.cfg.fatigue ? ((p.en ?? 1) > 0.6 ? 1 : (p.en ?? 1) > 0.35 ? 0.94 : 0.88) : 1) /* v92: (d) dal giallo un po' piu' lenti, dal rosso di piu' */
  * (g.cfg.poolPhysics && g.pools && poolAt(g, p.x, p.z) ? 0.78 : 1) // v90: nelle pozzanghere (e nella lava) si arranca un attimo
  * (g.dribbler === p.id ? 0.875 : 1); // SWOS: con la palla al piede si va il 12,5% piu' piano

function homePos(g, p, squeeze = 1) {
  const a = g.teams[p.team].attack;
  return { x: a * p.hx * HW * 0.85, z: -a * HL + a * p.hd * squeeze * L };
}

// v48: posizioni di SWOS: per ogni giocatore una griglia di 35 caselle (5 x 7 zone del pallone),
// ogni casella dice dove deve stare (4-4-2 dell'Amiga); la squadra segue il punto dove cadra' la palla
const TACTICS = {
  '442': { name: '4-4-2', p: [
    [16,33,49,49,66,19,34,34,50,66,20,20,36,52,52,23,37,36,36,53,23,39,38,39,54,25,41,40,56,55,26,42,58,40,24],
    [80,80,112,112,112,65,97,96,96,112,97,97,97,98,98,66,82,98,99,115,68,67,83,99,115,68,84,84,84,100,87,87,87,87,87],
    [112,112,128,144,144,112,128,129,129,161,130,130,130,129,129,115,131,131,146,162,115,116,132,148,164,133,149,149,149,165,136,136,136,136,136],
    [162,177,177,193,208,162,178,194,194,211,180,180,196,212,212,181,196,196,197,215,182,199,198,199,215,183,184,200,201,217,216,200,186,202,218],
    [51,67,68,68,84,22,36,37,52,68,24,22,23,39,55,25,9,24,40,57,26,58,26,42,42,27,29,43,59,59,29,61,61,61,60],
    [81,113,96,113,145,82,82,113,146,146,67,83,115,147,163,69,85,117,149,165,71,87,119,151,167,73,105,121,137,169,74,91,123,155,170],
    [84,100,115,132,148,84,100,116,132,148,85,102,118,134,149,88,104,119,136,152,74,106,121,138,170,91,75,123,171,155,141,125,125,125,109],
    [148,164,164,163,179,164,180,197,196,214,183,199,215,214,216,185,200,216,233,217,202,202,218,186,218,187,187,203,221,219,188,189,189,189,221],
    [36,68,84,101,133,39,71,87,88,120,41,57,73,106,122,58,74,75,91,107,60,76,93,109,125,94,94,110,126,126,95,111,111,111,127],
    [101,133,149,164,196,120,152,152,167,199,122,138,170,185,201,139,155,171,170,186,125,141,157,172,188,126,126,142,158,158,127,143,143,143,159]] },
  '541': { name: '5-4-1', p: [
    [16,33,65,65,80,2,33,49,65,66,20,19,19,51,51,6,22,21,38,38,9,24,23,40,72,11,26,42,58,74,12,27,43,59,75],
    [80,96,112,128,144,96,96,112,128,128,81,97,113,129,145,84,100,115,132,148,86,102,118,134,150,88,104,120,136,152,90,106,122,138,154],
    [112,128,128,144,177,113,113,129,161,178,114,130,146,162,178,133,133,148,163,179,133,133,149,165,181,135,151,167,183,199,136,152,168,184,200],
    [144,161,161,193,208,162,161,177,193,226,179,179,211,211,212,198,198,213,214,230,168,200,215,216,233,170,186,202,218,235,171,187,203,219,236],
    [19,35,51,67,67,21,36,52,36,37,7,22,38,22,55,9,9,9,25,41,28,28,27,42,42,30,29,45,60,60,29,61,61,61,77],
    [49,80,96,96,112,50,65,97,113,113,50,66,82,98,114,51,67,84,101,101,53,69,85,101,101,39,55,71,87,103,40,56,72,88,104],
    [82,81,113,145,146,67,83,115,147,163,53,85,117,149,181,70,86,119,150,166,56,89,121,153,184,58,74,123,170,186,60,92,125,156,188],
    [163,163,179,195,211,197,196,180,196,213,183,214,198,214,231,201,217,233,233,233,202,202,219,220,220,188,188,205,221,222,173,189,189,189,221],
    [50,82,114,146,178,69,101,117,133,165,88,103,119,135,152,73,89,121,153,169,75,107,123,139,171,93,92,109,156,157,94,110,111,142,158],
    [69,101,117,133,165,72,104,120,136,168,74,90,122,154,170,91,107,123,139,155,109,125,125,125,141,126,110,142,142,126,127,143,143,111,127]] },
  '451': { name: '4-5-1', p: [
    [16,33,49,49,66,19,34,34,50,66,19,19,35,52,52,23,37,36,36,53,23,39,38,39,54,25,41,40,56,55,26,42,58,40,40],
    [80,80,112,112,112,65,97,96,96,112,97,97,97,98,98,66,82,98,99,115,51,67,83,116,132,68,84,84,85,101,87,87,87,104,104],
    [112,112,128,144,144,112,128,129,129,161,130,130,130,129,129,115,131,131,146,162,100,116,132,163,179,133,149,149,148,164,136,136,136,151,151],
    [162,177,177,193,208,162,178,194,194,211,180,180,195,211,211,181,196,196,197,215,182,199,198,199,215,183,184,200,201,217,200,200,186,202,218],
    [20,52,68,68,84,22,36,37,52,68,24,22,23,39,55,26,9,24,40,57,12,27,26,42,42,13,29,43,59,59,14,45,60,61,60],
    [81,113,96,113,145,82,82,113,146,146,67,83,116,147,163,69,85,117,149,165,71,87,119,151,167,73,105,121,137,169,91,91,123,155,155],
    [115,115,130,146,162,100,116,148,164,180,101,117,150,166,182,104,120,153,169,185,122,138,154,170,186,107,123,155,171,187,125,141,157,157,173],
    [148,164,164,180,212,164,180,197,196,214,183,199,215,214,216,185,200,216,233,218,202,202,218,219,236,187,187,203,221,237,188,189,188,205,238],
    [66,82,98,115,115,52,68,84,116,132,54,70,86,117,133,57,73,89,120,136,58,74,90,106,122,59,75,91,123,139,77,93,93,109,125],
    [103,119,119,119,135,104,104,120,136,136,90,106,122,138,154,107,107,123,139,139,108,109,124,141,140,125,141,125,109,125,126,126,126,126,126]] },
  '532': { name: '5-3-2', p: [
    [64,80,80,80,80,49,65,65,81,81,50,50,50,66,66,21,37,36,68,69,37,53,53,38,54,39,54,54,54,70,57,56,56,56,56],
    [112,112,112,112,112,112,112,112,112,112,113,114,113,114,113,99,99,115,131,131,100,116,116,116,132,101,117,117,117,133,119,119,119,119,119],
    [81,113,129,145,177,99,115,131,146,162,101,116,132,164,180,102,118,150,166,182,104,120,151,167,183,90,121,153,169,201,107,123,155,171,187],
    [144,144,144,144,160,145,145,161,161,177,162,162,178,178,178,165,164,196,197,213,182,198,181,181,197,166,182,182,182,199,184,184,184,184,185],
    [18,34,50,66,82,19,51,51,36,36,21,21,37,22,38,8,8,8,24,40,26,58,26,42,42,27,29,43,59,59,29,61,61,60,76],
    [49,81,97,113,145,66,82,99,115,131,52,68,100,116,133,54,70,86,118,134,55,71,87,120,136,41,73,89,121,154,59,75,91,123,139],
    [67,83,114,147,163,68,101,116,133,164,87,103,119,135,151,105,121,121,121,137,91,107,123,139,155,92,108,124,140,156,93,109,125,141,157],
    [146,162,178,194,210,196,196,179,179,211,198,214,197,213,213,200,216,232,232,232,202,202,218,186,218,187,187,203,221,219,172,188,189,189,221],
    [36,68,84,101,133,39,71,87,88,120,41,57,73,106,122,58,74,75,91,107,60,76,93,109,125,94,94,110,126,126,95,111,111,111,127],
    [101,133,149,164,196,120,152,152,167,199,122,138,170,185,201,139,155,171,170,186,125,141,157,172,188,126,126,142,158,158,127,143,143,143,159]] },
  '352': { name: '3-5-2', p: [
    [64,80,80,80,80,49,65,65,81,81,50,50,50,66,66,21,37,36,68,69,37,53,53,38,54,39,54,54,54,70,57,56,56,56,56],
    [112,112,112,112,112,112,112,112,112,112,113,114,113,114,113,99,99,115,131,131,100,116,116,116,132,101,117,117,117,133,119,119,119,119,119],
    [81,113,129,145,177,99,115,131,146,162,101,116,132,164,180,102,118,150,166,182,104,120,151,167,183,90,121,153,169,201,107,123,155,171,187],
    [144,144,144,144,160,145,145,161,161,177,162,162,178,178,178,165,164,196,197,213,182,198,181,181,197,166,182,182,182,199,184,184,184,184,185],
    [18,34,50,66,82,19,51,51,36,36,21,21,37,22,38,8,8,8,24,40,26,58,26,42,42,27,29,43,59,59,29,61,61,60,76],
    [49,81,97,113,145,66,82,99,115,131,52,68,100,116,133,54,70,86,118,134,55,71,87,120,136,41,73,89,121,154,59,75,91,123,139],
    [67,83,114,147,163,68,101,116,133,164,87,103,119,135,151,105,121,121,121,137,91,107,123,139,155,92,108,124,140,156,93,109,125,141,157],
    [146,162,178,194,210,196,196,179,179,211,198,214,197,213,213,200,216,232,232,232,202,202,218,186,218,187,187,203,221,219,172,188,189,189,221],
    [36,68,84,101,133,39,71,87,88,120,41,57,73,106,122,58,74,75,91,107,60,76,93,109,125,94,94,110,126,126,95,111,111,111,127],
    [101,133,149,164,196,120,152,152,167,199,122,138,170,185,201,139,155,171,170,186,125,141,157,172,188,126,126,142,158,158,127,143,143,143,159]] },
  '433': { name: '4-3-3', p: [
    [16,33,49,49,66,19,34,34,50,66,20,20,36,52,52,23,37,36,36,53,23,39,38,39,54,25,41,40,56,55,26,42,58,40,24],
    [80,80,112,112,112,65,97,96,96,112,97,97,97,98,98,66,82,98,99,115,68,67,83,99,115,68,84,84,84,100,87,87,87,87,87],
    [112,112,128,144,144,112,128,129,129,161,130,130,130,129,129,115,131,131,146,162,115,116,132,148,164,133,149,149,149,165,136,136,136,136,136],
    [162,177,177,193,208,162,178,194,194,211,180,180,196,212,212,181,196,196,197,215,182,199,198,199,215,183,184,200,201,217,200,200,186,202,218],
    [35,67,83,99,84,22,36,37,52,68,23,22,23,39,55,25,9,24,40,57,26,58,26,42,42,27,29,43,59,59,29,61,61,61,60],
    [82,97,113,129,146,83,82,114,146,147,68,84,116,148,164,71,87,118,151,167,72,89,120,153,168,74,90,122,154,170,92,108,124,140,156],
    [149,165,181,197,213,135,151,167,183,199,136,152,168,184,200,154,154,170,186,186,140,156,172,188,204,141,157,157,173,189,142,142,142,158,174],
    [148,131,147,163,179,164,180,197,196,214,183,199,215,214,215,185,200,216,233,217,202,202,218,186,218,187,187,203,221,219,188,189,189,189,221],
    [21,37,53,69,85,39,55,71,87,103,40,56,72,88,104,58,58,74,90,90,44,60,76,92,108,61,77,93,93,109,78,94,110,110,110],
    [87,103,119,135,151,88,104,120,136,152,90,106,122,138,154,107,107,123,139,139,93,109,125,141,157,110,126,126,126,142,127,127,127,127,127]] },
  '424': { name: '4-2-4', p: [
    [16,33,49,49,65,18,34,34,50,66,19,19,35,52,52,21,37,36,36,53,22,38,38,39,54,24,40,40,56,55,25,41,41,40,40],
    [80,80,96,112,112,65,97,96,96,112,97,97,97,98,98,66,82,98,99,115,51,67,83,116,132,68,84,84,85,101,87,87,87,104,104],
    [112,112,128,144,144,112,128,128,129,161,130,130,130,129,129,115,131,131,146,162,100,116,132,163,179,133,149,149,148,164,136,136,136,151,151],
    [161,177,177,193,208,162,178,194,194,210,180,180,195,211,211,181,196,196,197,213,182,199,198,198,214,183,184,200,200,216,200,200,201,201,217],
    [22,37,52,68,84,23,22,38,53,69,26,25,24,41,56,11,10,26,42,58,12,27,27,44,76,13,29,44,76,76,14,45,62,78,94],
    [49,81,112,129,129,50,66,98,130,147,37,69,101,117,133,55,70,86,118,135,55,71,87,120,136,57,73,89,121,137,59,75,91,107,124],
    [97,97,113,145,177,83,98,130,162,178,101,117,133,165,197,103,118,150,166,183,104,120,151,167,183,105,121,153,169,185,124,139,155,171,187],
    [148,164,180,197,214,165,181,198,214,215,184,201,216,217,218,186,202,218,234,235,172,204,219,219,236,172,172,204,221,237,158,174,190,205,238],
    [68,84,116,148,164,54,70,118,166,182,73,89,121,153,169,74,106,122,138,170,75,92,123,156,171,93,109,124,141,157,77,93,125,157,173],
    [87,103,119,135,151,88,104,120,136,152,90,106,122,138,154,107,107,123,139,139,93,109,124,141,157,142,126,125,126,110,127,143,127,111,127]] },
  '343': { name: '3-4-3', p: [
    [64,80,80,80,80,49,65,65,81,81,50,50,50,66,66,21,37,36,68,69,37,53,53,38,54,39,54,54,54,70,57,56,56,56,56],
    [112,112,112,112,112,112,112,112,112,112,113,114,113,114,113,99,99,115,131,131,100,116,116,116,132,101,117,117,117,133,119,119,119,119,119],
    [81,97,113,129,145,82,98,114,130,146,68,84,116,148,164,69,85,117,149,165,71,87,119,151,167,73,89,121,153,169,123,123,123,123,123],
    [144,144,144,144,160,145,145,161,161,177,162,162,178,178,178,165,164,196,197,213,182,198,181,181,197,166,182,182,182,199,184,184,184,184,185],
    [18,34,50,66,82,19,51,51,36,36,21,21,37,22,38,8,8,8,24,40,26,58,26,42,42,27,29,43,59,59,29,61,61,60,76],
    [83,99,115,131,147,100,116,116,116,132,101,102,118,134,133,71,87,119,151,167,57,89,121,153,185,75,91,123,155,171,76,92,125,156,172],
    [132,148,164,180,196,134,150,166,182,198,136,153,169,185,201,154,154,170,186,202,140,156,172,188,204,141,157,157,173,189,142,142,142,142,158],
    [146,162,178,194,210,196,196,179,179,211,198,214,197,213,213,200,216,232,232,232,202,202,218,186,218,187,187,203,221,219,172,188,189,189,221],
    [36,52,68,84,100,38,54,70,86,102,41,57,73,89,104,58,58,74,90,90,44,60,76,92,108,61,77,93,93,109,94,110,110,110,110],
    [86,102,118,134,150,88,104,120,136,152,90,106,122,138,154,107,107,123,139,139,93,109,125,141,157,110,126,126,126,142,127,127,127,127,127]] },
  'Sweep': { name: 'LIBERO', p: [
    [16,33,49,49,66,19,34,34,50,66,20,20,36,52,52,22,37,36,36,53,21,37,37,37,53,22,38,38,54,54,39,39,39,39,39],
    [80,80,112,112,112,65,97,96,96,112,97,97,97,98,98,66,82,98,99,115,85,100,100,116,149,104,103,119,135,136,74,90,106,138,170],
    [112,112,128,144,144,112,128,129,129,161,130,130,130,129,129,115,131,131,146,162,99,115,131,131,131,116,116,116,116,116,118,118,118,118,118],
    [162,177,177,193,208,162,178,194,194,211,180,180,196,212,212,181,196,196,197,214,181,197,197,197,213,182,182,198,198,214,199,199,199,199,199],
    [51,67,68,68,84,22,36,37,52,68,24,22,23,39,55,25,9,24,40,57,25,58,26,42,42,27,29,43,59,59,29,61,61,61,60],
    [81,113,96,113,145,82,82,113,146,146,67,83,115,147,163,69,85,117,149,165,71,87,119,151,167,73,105,121,137,169,107,123,123,123,139],
    [84,100,115,132,148,84,100,116,132,148,85,102,118,134,149,88,104,119,136,152,73,106,121,138,169,91,75,123,171,155,141,125,125,125,109],
    [148,164,164,163,179,164,180,197,196,214,183,199,215,214,216,185,200,216,233,217,202,202,218,186,217,187,187,203,221,219,188,189,189,189,221],
    [36,68,84,101,133,39,71,87,88,120,41,57,73,106,122,58,74,75,91,107,60,76,93,109,125,94,94,110,126,126,95,111,111,111,127],
    [101,133,149,164,196,120,152,152,167,199,122,138,170,185,201,139,155,171,170,186,125,141,157,172,188,126,126,142,158,158,127,143,143,143,159]] },
  '523': { name: '5-2-3', p: [
    [16,33,65,65,80,2,33,49,65,66,20,19,19,51,51,6,22,21,38,38,9,24,23,40,72,11,26,42,58,74,12,27,43,59,75],
    [80,96,112,128,144,96,96,112,128,128,81,97,113,129,145,84,100,115,132,148,86,102,118,134,150,88,104,120,136,152,90,106,122,138,154],
    [112,128,128,144,177,113,113,129,161,178,114,130,146,162,178,133,133,148,163,179,133,133,149,165,181,135,151,167,183,199,136,152,168,184,200],
    [144,161,161,193,208,162,161,177,193,226,179,179,211,211,212,198,198,213,214,230,168,200,215,216,233,170,186,202,218,235,171,187,203,219,236],
    [5,20,51,67,83,6,21,53,53,69,9,24,40,56,72,10,10,42,58,74,44,28,60,76,92,61,77,77,93,93,62,78,78,110,94],
    [49,80,96,96,112,50,65,97,113,113,50,66,82,98,114,51,67,84,101,101,53,69,85,101,101,39,55,71,87,103,40,56,72,88,104],
    [82,98,129,145,161,99,115,131,163,179,85,117,149,181,197,87,103,151,183,199,89,105,153,185,201,107,123,155,171,203,109,125,141,156,172],
    [147,163,179,212,229,165,181,181,213,230,168,184,200,216,233,170,186,202,234,234,156,172,188,220,204,157,157,173,173,189,158,142,174,174,190],
    [65,81,97,130,146,51,67,99,115,131,37,53,85,117,149,39,55,87,135,151,41,57,89,137,153,43,75,91,123,139,76,92,109,125,141],
    [69,101,117,133,165,72,104,120,136,168,74,90,122,154,170,91,107,123,139,155,93,109,125,141,157,110,110,126,142,142,127,111,126,143,127]] },
  'Attack': { name: 'ATTACCO', p: [
    [64,80,80,80,80,49,65,65,81,81,50,50,50,66,66,21,37,36,68,69,37,53,53,38,54,39,54,54,54,70,57,56,56,56,56],
    [112,112,112,112,112,112,112,112,112,112,113,114,113,114,113,99,99,115,131,131,100,116,116,116,132,101,117,117,117,133,119,119,119,119,119],
    [49,81,97,113,145,66,82,99,115,131,36,68,100,116,133,54,70,86,118,134,55,71,87,120,136,42,74,89,121,153,60,76,91,123,139],
    [144,144,144,144,160,145,145,161,161,177,162,162,178,178,178,165,164,196,197,213,182,198,181,181,197,166,182,182,182,199,184,184,184,184,185],
    [4,20,36,68,84,7,23,38,38,54,10,25,24,25,41,11,10,26,26,43,60,44,28,44,60,29,29,61,77,93,29,62,77,78,94],
    [81,113,129,145,177,99,115,131,146,162,101,116,132,164,196,102,118,150,166,182,104,120,151,167,183,89,121,153,170,202,107,123,156,172,188],
    [67,83,115,147,163,69,101,117,133,165,88,104,119,136,152,90,106,121,138,154,91,107,123,139,155,92,109,125,141,156,109,109,126,141,141],
    [148,164,196,212,228,182,198,198,215,231,201,217,216,217,234,203,218,218,234,235,188,204,220,204,188,157,173,189,221,221,158,174,173,190,221],
    [38,69,85,102,134,40,72,87,105,121,42,58,89,107,123,60,76,91,91,107,77,93,109,109,126,94,94,111,127,126,95,111,111,111,127],
    [102,134,150,165,198,121,137,152,168,200,123,139,154,186,202,139,155,156,172,188,126,141,142,157,173,126,127,143,158,158,127,143,143,143,159]] },
  'Defend': { name: 'DIFESA', p: [
    [48,81,96,81,96,49,65,65,65,81,50,66,66,66,81,51,67,67,67,82,53,69,69,69,69,53,53,53,53,53,55,55,55,55,55],
    [96,112,112,96,112,80,96,96,96,112,81,97,97,97,112,82,98,98,98,114,84,100,100,100,100,100,100,100,100,100,102,102,102,102,102],
    [112,128,113,112,128,112,128,128,128,144,112,129,129,129,145,114,130,130,130,146,132,132,132,132,148,132,132,132,132,132,134,134,134,134,134],
    [128,145,128,145,176,145,161,161,161,177,145,162,162,162,178,146,163,163,163,179,165,165,165,165,181,181,181,181,181,181,183,183,183,183,183],
    [33,49,49,49,49,18,34,34,34,50,19,35,35,35,50,20,36,36,36,51,22,38,38,38,38,23,23,23,23,23,25,25,25,25,25],
    [81,96,97,97,97,65,81,98,114,130,36,68,84,100,116,37,69,85,101,101,55,71,87,103,119,56,72,88,105,121,74,74,90,107,124],
    [129,129,129,128,145,98,114,130,145,161,116,132,148,164,196,133,133,149,165,197,119,135,151,167,183,121,137,152,168,184,124,139,154,170,170],
    [177,177,177,177,193,178,194,194,194,210,178,195,195,195,211,179,196,196,196,212,198,198,198,198,214,215,215,215,215,215,217,217,217,217,217],
    [98,114,114,114,130,52,84,116,148,180,54,102,118,134,182,72,88,120,152,168,57,89,121,153,185,27,75,123,171,219,29,77,124,173,221],
    [103,119,119,119,135,88,104,120,136,152,90,106,122,138,154,107,107,123,139,139,92,108,124,140,156,126,110,125,142,126,127,111,126,143,127]] },
};
const F442 = TACTICS['442'].p;
const SWX = [98,132,166,200,234,268,302,336,370,404,438,472,506,540,574];
const SWY = [149,189,229,269,309,349,389,429,469,509,549,589,629,669,709,749];
const QX = [183,285,387,489], QY = [220,312,403,495,586,678];
function ballLanding(g) {
  const b = g.ball, gr = g.cfg.gravity;
  let t = 0.02;
  if (b.y > 0.1 || (b.vy || 0) > 0.5) t = ((b.vy || 0) + Math.sqrt(Math.max(0, (b.vy || 0) ** 2 + 2 * gr * Math.max(0, b.y)))) / gr;
  return { x: b.x + (b.vx || 0) * t, z: b.z + (b.vz || 0) * t };
}
// v48: SWOS vede ogni squadra come se attaccasse verso il basso; per la squadra che attacca dall'altra parte
// ruota il campo di 180 gradi. Qui facciamo lo stesso, e scambiamo destra/sinistra dei ruoli
// cosi' il terzino sinistro resta sulla sua fascia
// v51 (dalla v128 non si usa piu' per le posizioni): per ogni tattica, chi e' lo "specchio" di ciascun giocatore (stessa altezza, fascia opposta)
function tacMirror(P) {
  const D = (n, m) => { let d = 0; for (let q = 0; q < 35; q++) { const xq = q % 5, yq = (q / 5) | 0, a = P[n][q], b = P[m][(4 - xq) + 5 * yq];
    d += Math.abs(SWX[b >> 4] - (672 - SWX[a >> 4])) + Math.abs(SWY[b & 15] - SWY[a & 15]); } return d; };
  const pairs = []; for (let n = 0; n < 10; n++) for (let m = n; m < 10; m++) pairs.push([D(n, m) + D(m, n), n, m]);
  pairs.sort((a, b) => a[0] - b[0]);
  const sw = [];
  for (const [, n, m] of pairs) if (sw[n] == null && sw[m] == null) { sw[n] = m; sw[m] = n; }
  return sw;
}
for (const k in TACTICS) TACTICS[k].swap = tacMirror(TACTICS[k].p);
const TAC_GRID = { X: SWX, Y: SWY, QX, QY }; // v164: per l'editor delle tattiche
const tacOf = (g, team) => TACTICS[g.teams[team].tactic] || TACTICS['442'];
const swSlot = (g, p) => p.slot; // v128: niente piu' scambio destra/sinistra: basta la rotazione di toSw/fromSw, cosi' il terzino destro sta sempre alla destra della SUA squadra (prima lo scambio annullava la rotazione)
// v51: cambia tattica: ruolo e posto di partenza di ognuno vengono dalla tabella (pallone a centrocampo)
function setTactic(g, team, key) {
  if (!TACTICS[key]) key = '442'; // v164: una tattica dell'utente puo' essere stata eliminata
  g.teams[team].tactic = key;
  for (const p of g.players) if (p.team === team && p.slot >= 0) {
    const c = TACTICS[key].p[p.slot][17], X = SWX[c >> 4], Y = SWY[c & 15];
    p.hx = (X - 336) / 254; p.hd = (Y - 129) / 640;
    if (p.role !== 'GK') p.role = Y < 300 ? 'DF' : Y < 470 ? 'MF' : 'FW';
  }
}
const toSw = (g, team, x, z) => { const r = g.teams[team].attack; return { X: 336 + r * x / SW_U, Y: 129 + (r * z + HL) / L * 640 }; };
const fromSw = (g, team, X, Y) => { const r = g.teams[team].attack; return { x: clamp(r * (X - 336) * SW_U, -HW + 1, HW - 1), z: r * (-HL + (Y - 129) / 640 * L) }; };
// v81: forma del modulo per il disegnino della formazione: posizioni dei 10 di movimento con la palla a centrocampo (0..1)
function tacticShape(key) {
  const T = TACTICS[key]; if (!T) return [];
  return T.p.map(row => { const cell = row[17]; return { x: 1 - (SWX[cell >> 4] - 81) / (590 - 81), /* v128: i campetti mostrano la squadra che attacca verso l'alto: terzino destro a destra */ y: (SWY[cell & 15] - 129) / (769 - 129) }; });
}
// v118: moduli del calcio a 5 (portiere piu' 4): per ogni posto [x da -1 a 1 sulla larghezza, profondita' da 0 (propria porta) a 1 (porta avversaria)]
const C5_TACTICS = {
  'Rombo 1-2-1': [[0, 0.22], [-0.62, 0.45], [0.62, 0.45], [0, 0.72]],
  'Quadrato 2-2': [[-0.45, 0.25], [0.45, 0.25], [-0.45, 0.62], [0.45, 0.62]],
  '3-1': [[-0.6, 0.24], [0, 0.2], [0.6, 0.24], [0, 0.66]],
  '4-0': [[-0.7, 0.32], [-0.25, 0.4], [0.25, 0.4], [0.7, 0.32]],
};
const C5_ROLES = { 'Rombo 1-2-1': ['CENTRALE', 'LATERALE SX', 'LATERALE DX', 'PIVOT'], 'Quadrato 2-2': ['CENTRALE', 'CENTRALE', 'LATERALE SX', 'LATERALE DX'], '3-1': ['LATERALE SX', 'CENTRALE', 'LATERALE DX', 'PIVOT'], '4-0': ['LATERALE SX', 'CENTRALE', 'CENTRALE', 'LATERALE DX'] };
function c5Pos(g, p, a) {
  const T = C5_TACTICS[g.teams[p.team].c5tac] || C5_TACTICS['Rombo 1-2-1'], k = Math.max(0, C5_IDS.indexOf(p.id - p.team * 11) - 1), q = T[Math.min(3, k)] || [0, 0.4];
  const own = -a * HL, b = g.ball, bd = Math.min(1, Math.max(0, (b.z - own) * a / L)); // profondita' della palla (0 = mia porta)
  const d = Math.min(0.9, Math.max(0.08, q[1] + (bd - 0.5) * 0.55)), x = -a * q[0] * HW * 0.8 + b.x * 0.3; // v128: il laterale sinistro resta a sinistra della sua squadra anche dopo il cambio di campo
  return { x: clamp(x, -HW + 1.5, HW - 1.5), z: own + a * d * L };
}
// v124: sfide 3 contro 3: posizioni proprie (prima il modulo a 11 con 8 assenti: movimenti a caso)
// chi attacca: il compagno piu' avanti va sul secondo palo, l'altro si offre vicino per lo scambio; chi difende: ognuno marca il suo uomo dal lato della porta
function trainPos(g, p, a) {
  const b = g.ball, at = g.train.kind.startsWith('atk') ? 0 : 1, og = a * HL, mates = active(g).filter(q => q.team === p.team && q.role !== 'GK').sort((u, v) => u.id - v.id);
  if (p.team === at) {
    const others = mates.filter(q => !(g.lastTouch && g.lastTouch.id === q.id && dist2(q, b) < 9)).sort((u, v) => (v.z - u.z) * a);
    const i = Math.max(0, others.indexOf(p));
    if (i === 0) { const side = b.x > 1 ? -1 : b.x < -1 ? 1 : (p.id % 2 ? 1 : -1); return { x: side * 5, z: og - a * 7 }; }
    const sx = b.x > 0 ? -1 : 1; return { x: clamp(b.x + sx * 9, -HW + 3, HW - 3), z: clamp(b.z - a * 5, -HL + 3, HL - 3) * 1 };
  }
  const opp = active(g).filter(q => q.team !== p.team && q.role !== 'GK').sort((u, v) => u.id - v.id), i = mates.indexOf(p), m = opp[i] || opp[0];
  if (!m) return { x: 0, z: og - a * 12 };
  const gz = -a * HL; return { x: m.x + (0 - m.x) * 0.25, z: m.z + (gz - m.z) * 0.22 };
}
function tacticalPos(g, p) {
  const a = g.teams[p.team].attack;
  if (!(p.slot >= 0)) return { x: 0, z: -a * (HL - 2) };
  if (C5) return c5Pos(g, p, a);
  if (g.train && /^(atk|def)/.test(g.train.kind) && p.role !== 'GK') return trainPos(g, p, a);
  // v86: come SWOS (§10.8) la squadra si sposta guardando dove sara' la palla al fotogramma dopo, non dove atterra
  const pb = g.tacBall || { x: g.ball.x + (g.ball.vx || 0) / 50, z: g.ball.z + (g.ball.vz || 0) / 50 };
  const q = toSw(g, p.team, pb.x, pb.z);
  const c = tacXY(tacOf(g, p.team).p[swSlot(g, p)], q.X, q.Y);
  let { x, z } = fromSw(g, p.team, c.X, c.Y);
  // v86: niente freno sulla linea del fuorigioco: in SWOS gli attaccanti vanno alla loro posizione e il tempo del passaggio lo decidi tu
  return { x, z };
}
// v164: posto di un giocatore (la sua riga di 35 caselle) con la palla in X, Y: lo usano la partita e l'editor delle tattiche
function tacXY(row, bX, bY) {
  const qx = clamp(bX, 0, 700), qy = clamp(bY, 0, 900);
  let xq = 0; while (xq < 4 && qx >= QX[xq]) xq++;
  let yq = 0; while (yq < 6 && qy >= QY[yq]) yq++;
  const xRef = xq === 0 ? 81 : QX[xq - 1], yRef = yq === 0 ? 129 : QY[yq - 1];
  const xo = Math.trunc((qx - xRef - 51) * 5 / 15), yo = Math.trunc((qy - yRef - 45) * 5 / 15);
  const cell = row[xq + 5 * yq];
  return { X: clamp(xo + SWX[cell >> 4] - 4, 81, 590), Y: clamp(yo + SWY[cell & 15], 129, 769) };
}

// v33: portiere con la palla in mano: come in SWOS la squadra si apre e risale, gli avversari tornano indietro;
// le posizioni sono quelle tattiche come se il pallone fosse gia' a 30 m dalla porta, e nessuno resta nell'area
function holdPos(g, p) {
  const k = g.players[g.gkHold.id];
  const t = swRestartPos(g, p, 'KeeperHoldsBall', k.team);
  if (t) return t;
  g.tacBall = { x: 0, z: 0 };   // v48: come in SWOS, portiere con la palla = squadre schierate col pallone a centrocampo
  const f = tacticalPos(g, p);
  g.tacBall = null;
  return f;
}

// linea del fuorigioco per chi attacca: la piu' avanzata tra pallone e penultimo avversario (in metri verso la porta avversaria)
function offsideLine(g, team) {
  const a = g.teams[team].attack;
  const depths = active(g).filter(o => o.team !== team).map(o => o.z * a).sort((x, y) => y - x);
  return Math.max(g.ball.z * a, depths[1] ?? 0, 0);
}
function markOffside(g, p) {
  g.offCand = null;
  if (!g.cfg.offside) return;
  const rt = g.mode === 'restart' && g.restart ? g.restart.type : null;
  if (rt === 'throw' || rt === 'corner' || rt === 'goalkick') return;
  const a = g.teams[p.team].attack, line = offsideLine(g, p.team);
  const ids = new Set();
  for (const m of active(g)) if (m.team === p.team && m.id !== p.id && m.z * a > 0 && m.z * a > line + 0.3) ids.add(m.id);
  if (ids.size) g.offCand = { team: p.team, ids };
}
function checkOffside(g, p) {
  const oc = g.offCand;
  if (!oc) return false;
  if (p.team !== oc.team) { g.offCand = null; return false; }
  if (!oc.ids.has(p.id)) { g.offCand = null; return false; }
  // fuorigioco: punizione per chi difende dal punto in cui si trovava l'attaccante
  g.offCand = null;
  g.mode = 'foul'; g.modeT = 0; g.hold.on = false;
  const b = g.ball; b.vx *= 0.2; b.vz *= 0.2; b.spin = 0;
  g.pending = { type: 'freekick', team: 1 - p.team, x: p.x, z: p.z, card: null, offender: p.id };
  g.stats[p.team].offsides++;
  g.events.push({ type: 'offside', player: p.id });
  return true;
}

// ---------- calci d'inizio e palle inattive ----------
function setKickoff(g, team) {
  g.ref = null; g.hero = null;
  g.fref = g.cfg.refOn === false ? null : { x: -5, z: 3, fx: 1, fz: 0, v: 0 }; // v105: arbitro in campo (fantasma: palla e giocatori gli passano attraverso)
  for (const p of g.players) p.mood = null;
  const pos = {};
  for (const p of g.players) {
    p.wall = false;
    if (p.off) { p.x = -HW - 6; p.z = -40 + p.id * 2; continue; }
    const h = homePos(g, p, 0.47);
    pos[p.id] = { x: h.x, z: h.z };
  }
  const a = g.teams[team].attack;
  const fws = active(g).filter(p => p.team === team && p.role !== 'GK')
    .sort((x, y) => Math.abs(y.hd) - Math.abs(x.hd)); // i piu' avanzati
  pos[fws[0].id] = { x: -0.3, z: -a * 0.7 };
  if (fws[1]) pos[fws[1].id] = { x: 3, z: -a * 0.5 };
  // v43: come nel video di SWOS: ali sulla linea di centrocampo, centrocampisti 13 m dietro, difesa a 28 m
  for (const p of active(g)) if (p.team === team && p.role !== 'GK' && p.id !== fws[0].id && (!fws[1] || p.id !== fws[1].id)) {
    if (p.role === 'MF') pos[p.id] = Math.abs(p.hx) > 0.5 ? { x: a * Math.sign(p.hx) * 17, z: -a * 0.8 } : { x: a * Math.sign(p.hx) * 8.5, z: -a * 13 };
    else if (p.role === 'DF') pos[p.id] = { x: a * p.hx * HW * 0.8, z: -a * 28 };
  }
  for (const p of active(g)) if (p.team !== team && p.role !== 'GK') {
    if (p.role === 'MF') pos[p.id] = Math.abs(p.hx) > 0.5 ? { x: -a * Math.sign(p.hx) * 21, z: a * 15 } : { x: -a * Math.sign(p.hx) * 4.5, z: a * 23 };
    else if (p.role === 'DF') pos[p.id] = { x: -a * p.hx * HW * 0.8, z: a * 32 };
  }
  // v29, come nei video di SWOS: gli avversari piu' avanzati appena fuori dal cerchio, nella loro meta'
  const opp = active(g).filter(p => p.team !== team && p.role === 'FW');
  const ring = [[-7.5, 9.3], [7.5, 9.3]];
  opp.slice(0, 2).forEach((p, i) => { pos[p.id] = { x: -a * ring[i][0], z: a * ring[i][1] }; });
  for (const p of opp) { const q = pos[p.id]; if (Math.hypot(q.x, q.z) < 9.6) { const n = norm(q.x || 0.1, q.z || a); q.x = n.x * 9.7; q.z = n.z * 9.7; } }
  // v117: mai due compagni sullo stesso punto (terzino e ala, o i due centrali, finivano uno sopra l'altro): il piu' arretrato
  // scala indietro di 9 m verso la sua porta, a pari altezza ci si allarga di lato
  for (const t of [0, 1]) { const L = active(g).filter(p => p.team === t && p.role !== 'GK' && pos[p.id]), at = g.teams[t].attack;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const A = pos[L[i].id], B = pos[L[j].id];
      if (Math.hypot(A.x - B.x, A.z - B.z) < 2) { const da = L[i].hd || 0, db = L[j].hd || 0;
        if (Math.abs(A.x) < 2 && Math.abs(B.x) < 2) { A.x = -4.5; B.x = 4.5; }
        else if (Math.abs(da - db) > 0.05) { const back = da < db ? A : B; back.z = clamp(back.z - at * 9, -HL + 6, HL - 6); }
        else { const sx = Math.sign(A.x) || 1; B.x = clamp(B.x - sx * 6, -HW + 2, HW - 2); } } } }
  if (C5) { /* v122: calcio a 5: le distanze del campo a 11 finivano dietro la porta; ognuno al posto del suo modulo, nella propria meta' e fuori dal cerchio */
    for (const p of active(g)) if (p.role !== 'GK' && p.id !== fws[0].id) {
      const t = p.team, at = g.teams[t].attack, T = C5_TACTICS[g.teams[t].c5tac] || C5_TACTICS['Rombo 1-2-1'];
      const k = Math.max(0, C5_IDS.indexOf(p.id - t * 11) - 1), q = T[Math.min(3, k)] || [0, 0.4];
      let x = -at * q[0] * HW * 0.8, dz = clamp(HL - q[1] * L, 1.5, HL - 3); /* distanza dalla linea di meta' campo */
      if (Math.hypot(x, dz) < 4.2) { if (Math.abs(x) < 1) x = p.id % 2 ? 4.5 : -4.5; else dz = Math.max(dz, Math.sqrt(Math.max(0, 4.2 * 4.2 - x * x))); }
      pos[p.id] = { x: clamp(x, -HW + 1.5, HW - 1.5), z: -at * dz };
    }
  }
  setRestart(g, 'kickoff', team, 0, 0, fws[0]);
  for (const p of active(g)) if (pos[p.id] && p.id !== fws[0].id) p.rt = pos[p.id];
  if (!g.restart.fade) placeRestart(g); // inizio partita: subito in posizione
}

function setRestart(g, type, team, x, z, forcedTaker) {
  g.penLive = false;
  if (g.bench && g.subsLeft && !g.so) { cpuSubs(g); applySubs(g); } // v51: i cambi si fanno a palla ferma
  const b = g.ball;
  b.x = x; b.z = z; b.y = 0; b.vx = b.vy = b.vz = 0; b.spin = 0;
  if (g.kick) { g.kick.touched = true; g.kick.spinT = -1; g.kick.dest = null; g.kick.sp = null; } // v46: niente effetto 'fantasma' dopo un fischio
  g.gkHold = null; g.hold.on = false; g.ref = null; g.offCand = null; g.lastShot = null; g.pendingPass = null;
  for (const p of g.players) { p.wall = false; p.wallF = null; }
  let taker = forcedTaker && !forcedTaker.off ? forcedTaker : null;
  if (!taker) {
    const cand = active(g).filter(p => p.team === team && !(p.hurt > 0) && (type === 'goalkick' ? p.role === 'GK' : p.role !== 'GK'));
    cand.sort((a, c) => dist2(a, b) - dist2(c, b));
    taker = cand[0];
  }
  const a = g.teams[team].attack;
  let face;
  if (type === 'throw') face = norm(-Math.sign(x), a * 0.6);
  else if (type === 'corner') face = norm(-Math.sign(x), -Math.sign(z) * 0.4);
  else if (type === 'freekick' || type === 'penalty') face = norm(-x * 0.3, oppGoalZ(g, team) - z);
  else face = { x: 0, z: a };
  const q = quantize8(face.x, face.z);
  const off = type === 'throw' && !C5 ? 0.25 : 0.55;
  const tx = x - q.x * off, tz = z - q.z * off;
  // v27: il battitore va di corsa a prendere il pallone invece di comparire dal nulla
  // (se e' molto lontano, fuori dall'inquadratura, parte da circa 20 m: non si vede)
  // v28: rimesse, angoli, rimesse dal fondo e punizioni con dissolvenza rapida: i giocatori si fermano,
  // lo schermo va al nero, tutti vengono messi al loro posto e la scena torna gia' pronta
  // v90: rimessa dal fondo come in SWOS: niente dissolvenza, il portiere va a piazzare la palla e gli altri camminano al loro posto
  const walk = (type === 'goalkick' || (type === 'throw' && Math.hypot(taker.x - tx, taker.z - tz) < 14)) && g.time > 0.5; // v104: rimessa laterale: chi e' vicino ci va di corsa (niente teletrasporto)
  const fade = !walk && (type !== 'kickoff' || g.time > 0.5);
  if (!fade && !walk) { taker.x = tx; taker.z = tz; taker.fx = q.x; taker.fz = q.z; }
  taker.vx = taker.vz = 0; taker.state = 'run';
  g.mode = 'restart'; g.modeT = 0;
  g.restart = { type, team, taker: taker.id, fade, walk, wk: walk, placed: !fade && !walk, tx, tz, fx: q.x, fz: q.z, readyT: fade ? FADE.ready : walk ? 99 : 0 };
  for (const p of g.players) p.rt = null;
  const swName = swRestartName(g, type, team);
  if (swName) for (const p of active(g)) if (p.id !== taker.id && p.role !== 'GK') { const t = swRestartPos(g, p, swName, team); if (t) p.rt = t; }
  if (fade || walk) for (const p of active(g)) if (!p.rt && p.id !== taker.id && p.role !== 'GK') { const t = tacticalPos(g, p); p.rt = { x: t.x, z: t.z }; }
  // gli avversari troppo vicini vanno a distanza regolamentare
  const minD = type === 'throw' ? 2.2 : 9.3; // regolamento: 2 m nella rimessa laterale, 9,15 m negli altri casi
  for (const p of active(g)) if (p.team !== team && p.role !== 'GK') {
    const px = p.rt ? p.rt.x : p.x, pz = p.rt ? p.rt.z : p.z, d = Math.hypot(px - x, pz - z);
    if (d < minD) { const n = norm(px - x || 0.1, pz - z || 0.1); p.rt = { x: clamp(x + n.x * (minD + 0.2), -HW + 0.8, HW - 0.8), z: clamp(z + n.z * (minD + 0.2), -HL + 0.8, HL - 0.8) }; }
  }
  // v33: rimessa dal fondo come in SWOS: tutti fuori dall'area di rigore, solo il portiere dentro;
  // i difensori si allargano sulla linea dell'area, nessuno resta attaccato al portiere
  if (type === 'goalkick') {
    const end = Math.sign(z) || 1, edge = end * (HL - PITCH.boxD - 1.2);
    for (const p of active(g)) if (p.role !== 'GK') {
      const px = p.rt ? p.rt.x : p.x, pz = p.rt ? p.rt.z : p.z;
      if (Math.abs(px) < PITCH.boxW / 2 + 1 && pz * end > HL - PITCH.boxD - 1.2) {
        // chi e' dentro l'area esce: in avanti sulla linea dell'area, allargandosi verso i lati
        const nx = Math.abs(px) < 6 ? (px >= 0 ? 1 : -1) * (8 + Math.abs(px)) : px * 1.25;
        p.rt = { x: clamp(nx, -HW + 2, HW - 2), z: edge - end * (p.team === team ? 0 : 1.5) };
      }
    }
  }
  if (team === 0 && !g.solo) g.controlled = taker.id;
}

// v48: posizioni a palla ferma di SWOS (rimesse laterali, angoli, rimesse dal fondo, portiere con la palla):
// 'att' per chi batte, 'def' per gli altri; coordinate di SWOS dal fondo della propria meta' campo,
// +-1000 = spostamento rispetto al pallone; 22222 = segue la posizione normale
const SW_RT = {
  // v86: le 14 tabelle delle punizioni di SWOS (7 zone davanti all'area, per chi batte e per chi difende)
  FreeKickLeft1: { att: [[250,5],[22222,22222],[22222,22222],[22222,22222],[22222,22222],[160,522],[300,500],[-1030,-25],[1000,-15],[240,611],[280,605]], def: [[250,2],[1043,-37],[1048,-29],[280,27],[210,22],[190,22],[250,27],[340,50],[340,88],[22222,22222],[22222,22222]] },
  FreeKickLeft2: { att: [[250,5],[22222,22222],[22222,22222],[22222,22222],[22222,22222],[160,522],[250,411],[-1030,-25],[1000,-15],[240,611],[280,611]], def: [[250,2],[1030,-41],[1037,-36],[1043,-31],[1048,-26],[200,22],[250,33],[280,38],[310,11],[22222,22222],[22222,22222]] },
  FreeKickLeft3: { att: [[250,5],[22222,22222],[22222,22222],[22222,22222],[22222,22222],[160,522],[250,411],[-1030,-25],[1000,-15],[240,611],[280,611]], def: [[250,2],[1014,-53],[1023,-50],[1031,-47],[1038,-44],[200,22],[250,33],[280,38],[310,11],[22222,22222],[22222,22222]] },
  FreeKickCenter: { att: [[250,5],[22222,22222],[22222,22222],[22222,22222],[22222,22222],[-1090,20],[-1035,-35],[1020,-60],[1120,30],[-1020,-10],[1040,-15]], def: [[250,2],[-1015,-54],[-1005,-55],[1005,-55],[1015,-54],[-1080,20],[-1050,-55],[1060,-45],[1070,40],[22222,22222],[22222,22222]] },
  FreeKickRight1: { att: [[250,5],[22222,22222],[22222,22222],[22222,22222],[22222,22222],[-1000,-15],[1030,-25],[250,411],[340,522],[220,611],[260,611]], def: [[250,2],[-1038,-44],[-1031,-47],[-1023,-50],[-1014,-53],[190,11],[220,38],[250,33],[300,22],[22222,22222],[22222,22222]] },
  FreeKickRight2: { att: [[250,5],[22222,22222],[22222,22222],[22222,22222],[22222,22222],[-1000,-15],[1030,-25],[250,411],[340,522],[220,611],[260,611]], def: [[250,2],[-1048,-26],[-1043,-31],[-1037,-36],[-1030,-41],[190,11],[220,38],[250,33],[300,22],[22222,22222],[22222,22222]] },
  FreeKickRight3: { att: [[250,5],[22222,22222],[22222,22222],[22222,22222],[22222,22222],[-1000,-15],[1030,-25],[200,500],[340,522],[220,605],[260,611]], def: [[250,2],[290,22],[220,27],[-1048,-29],[-1043,-37],[160,88],[160,50],[250,27],[310,22],[22222,22222],[22222,22222]] },
  CornerLeft: { att: [[250,5],[100,600],[200,277],[300,277],[490,600],[150,500],[250,600],[350,500],[450,555],[210,611],[290,611]], def: [[250,2],[175,38],[225,22],[275,22],[325,38],[150,111],[200,55],[300,83],[400,166],[200,300],[300,300]] },
  CornerRight: { att: [[250,5],[10,600],[200,277],[300,277],[400,277],[50,555],[150,500],[250,600],[350,500],[210,611],[290,611]], def: [[250,2],[175,38],[225,22],[275,22],[325,38],[100,166],[200,83],[300,55],[350,111],[200,300],[300,300]] },
  GoalOutLeft: { att: [[290,10],[100,166],[200,133],[300,133],[400,166],[100,355],[200,277],[300,277],[400,355],[200,444],[300,444]], def: [[250,11],[100,144],[200,144],[300,144],[400,144],[100,244],[200,277],[300,277],[400,244],[200,444],[300,444]] },
  GoalOutRight: { att: [[210,10],[100,166],[200,133],[300,133],[400,166],[100,355],[200,277],[300,277],[400,355],[200,444],[300,444]], def: [[250,11],[100,144],[200,144],[300,144],[400,144],[100,244],[200,277],[300,277],[400,244],[200,444],[300,444]] },
  KeeperHoldsBall: { att: [[1000,0],[100,166],[200,133],[300,133],[400,166],[100,355],[200,277],[300,277],[400,355],[200,444],[300,444]], def: [[250,11],[100,144],[200,144],[300,144],[400,144],[100,244],[200,277],[300,277],[400,244],[200,444],[300,444]] },
  Penalty: { att: [[250,5],[100,277],[200,277],[300,277],[400,277],[100,500],[200,500],[300,500],[400,500],[220,555],[250,522]], def: [[250,2],[175,88],[225,122],[275,122],[325,88],[70,155],[200,166],[300,166],[430,155],[150,300],[300,300]] },
  ThrowInForwardRight: { att: [[22222,22222],[22222,22222],[22222,22222],[-1075,0],[-1025,0],[22222,22222],[22222,22222],[-1075,50],[-1050,75],[22222,22222],[22222,22222]], def: null },
  ThrowInCenterRight: { att: [[22222,22222],[22222,22222],[22222,22222],[22222,22222],[22222,22222],[22222,22222],[-1100,25],[-1075,-20],[-1025,-25],[22222,22222],[-1075,75]], def: null },
  ThrowInBackRight: { att: [[22222,22222],[22222,22222],[22222,22222],[22222,22222],[22222,22222],[22222,22222],[-1075,-50],[-1075,0],[-1025,0],[22222,22222],[22222,22222]], def: null },
  ThrowInForwardLeft: { att: [[22222,22222],[1025,0],[1075,0],[22222,22222],[22222,22222],[1075,50],[1050,75],[22222,22222],[22222,22222],[22222,22222],[22222,22222]], def: null },
  ThrowInCenterLeft: { att: [[22222,22222],[22222,22222],[22222,22222],[22222,22222],[22222,22222],[1025,-25],[1075,-20],[1100,25],[22222,22222],[22222,22222],[1075,75]], def: null },
  ThrowInBackLeft: { att: [[22222,22222],[22222,22222],[22222,22222],[22222,22222],[22222,22222],[1025,0],[1075,0],[1075,-50],[22222,22222],[22222,22222],[22222,22222]], def: null },
};
function swRestartPos(g, p, name, restTeam) {
  const tb = SW_RT[name] && SW_RT[name][p.team === restTeam ? 'att' : 'def'];
  if (!tb) return null;
  const e = tb[p.role === 'GK' ? 0 : 1 + swSlot(g, p)];
  if (!e || e[0] === 22222) return null;
  let X, Y;
  if (Math.abs(e[0]) >= 1000) { const bt = toSw(g, p.team, g.ball.x, g.ball.z); X = bt.X + e[0] - Math.sign(e[0]) * 1000; Y = bt.Y + e[1]; }
  else { X = e[0] + 86; Y = e[1] + 129; }
  const r = fromSw(g, p.team, clamp(X, 81, 590), clamp(Y, 129, 769));
  return { x: clamp(r.x, -HW + 0.8, HW - 0.8), z: clamp(r.z, -HL + 0.8, HL - 0.8) };
}
function swRestartName(g, type, team) {
  const bt = toSw(g, team, g.ball.x, g.ball.z);
  if (type === 'throw') return 'ThrowIn' + (bt.Y < 342 ? 'Forward' : bt.Y < 556 ? 'Center' : 'Back') + (bt.X >= 336 ? 'Right' : 'Left');
  if (type === 'corner') return bt.X >= 336 ? 'CornerLeft' : 'CornerRight';
  if (type === 'goalkick') return bt.X < 336 ? 'GoalOutRight' : 'GoalOutLeft';
  if (type === 'freekick') { // v86 (SWOS §14.2a): solo nella fascia davanti all'area; 7 zone in larghezza
    if (bt.Y < 567 || bt.Y > 682) return null;
    const X = bt.X; return 'FreeKick' + (X < 153 ? 'Right3' : X < 261 ? 'Right2' : X < 309 ? 'Right1' : X < 362 ? 'Center' : X < 410 ? 'Left3' : X < 518 ? 'Left2' : 'Left1');
  }
  return null;
}

function setPieceTaker(g, team, kind) { // v109: rigorista e tiratore di punizioni scelti; se non ci sono (o sono usciti) il miglior tiro in campo
  const T = g.teams[team], nm = kind === 'pk' ? T.pk : T.fk, c = active(g).filter(p => p.team === team && p.role !== 'GK' && !(p.hurt > 0));
  return (nm && c.find(p => p.name === nm)) || c.sort((a, b) => (b.sk.sho || 0) - (a.sk.sho || 0))[0] || null;
}
function setFreeKick(g, team, x, z) {
  x = clamp(x, -HW + 0.5, HW - 0.5); z = clamp(z, -HL + 0.5, HL - 0.5);
  // v127: punizione dentro la propria area: la batte il portiere dal punto del fallo, squadre disposte come sulla rimessa dal fondo (avversari fuori dall'area)
  if (!g.train && Math.abs(x) < PITCH.boxW / 2 && Math.abs(-oppGoalZ(g, team) - z) < PITCH.boxD) { const k = active(g).find(p => p.team === team && p.role === 'GK' && !(p.hurt > 0)); if (k) { setRestart(g, 'goalkick', team, x, z, k); g.restart.own = true; return; } }
  { const og0 = oppGoalZ(g, team), fk = Math.abs(og0 - z) <= 32 ? setPieceTaker(g, team, 'fk') : null; setRestart(g, 'freekick', team, x, z, fk || undefined); } // v109: dalla trequarti (un po' prima) in su la batte il tiratore scelto (o il miglior tiro)
  // barriera se vicino alla porta
  const og = oppGoalZ(g, team);
  const dGoal = Math.hypot(x, og - z);
  if (dGoal < 34) {
    const n = dGoal < 22 ? 4 : 3;
    const dir = norm(-x, og - z), perp = { x: -dir.z, z: dir.x };
    const defenders = active(g).filter(p => p.team !== team && p.role !== 'GK')
      .sort((p1, p2) => dist2(p1, g.ball) - dist2(p2, g.ball)).slice(0, n);
    defenders.forEach((p, i) => {
      const off = (i - (n - 1) / 2) * 0.65;
      p.rt = { x: x + dir.x * 9.3 + perp.x * off, z: z + dir.z * 9.3 + perp.z * off }; // v29: la barriera si piazza durante la dissolvenza
      p.wallF = { x: -dir.x, z: -dir.z }; p.wall = true;
    });
    // v117: vicino alla porta il secondo miglior tiratore si mette a 5-6 m dal pallone, di lato, pronto per il passaggio corto e il tiro
    const tk = g.restart.taker, mates = active(g).filter(p => p.team === team && p.role !== 'GK' && p.id !== tk).sort((p1, p2) => (p2.sk.sho - p1.sk.sho) || (dist2(p1, g.ball) - dist2(p2, g.ball)));
    if (mates[0]) { const sx = x > 0 ? -1 : 1, q = mates[0]; q.rt = { x: clamp(x + sx * 5.5 - dir.x * 1.5, -HW + 1, HW - 1), z: clamp(z - dir.z * 1.5, -HL + 1, HL - 1) }; q.fk2 = true; }
  }
}

// v168: tiro libero: dai 10 metri, oppure dal punto del fallo se e' piu' vicino alla porta (fuori area). Niente barriera: tutti dietro la palla ad almeno 5 m, resta solo il portiere
function setLibero(g, team, x, z) {
  const a = g.teams[team].attack, og = oppGoalZ(g, team), near = (og - z) * a < 10; if (!near) { x = 0; z = og - a * 10; }
  setRestart(g, 'freekick', team, x, z, setPieceTaker(g, team, 'fk') || undefined); g.restart.libero = true; const tk = g.restart.taker;
  let i = 0; for (const p of active(g)) { if (p.id === tk) continue; if (p.role === 'GK') { if (p.team !== team) { g.restart.gx = (rnd() < 0.5 ? -1 : 1) * (0.55 + rnd() * 0.25); p.libMiss = rnd() < 0.42; p.rt = { x: g.restart.gx, z: og - a * 0.6 }; /* sceglie un lato: dall'altra parte resta un po' di spazio */ p.wallF = { x: 0, z: -a }; } continue; }
    const s = i % 2 ? 1 : -1, k = (i >> 1) + 1; i++; p.rt = { x: clamp(x + s * k * 3.4, -HW + 1, HW - 1), z: clamp(z - a * (5.4 + (p.team === team ? 0 : 0.9)), -HL + 1, HL - 1) }; p.wallF = { x: 0, z: a }; p.wall = true; }
}
function setPenalty(g, team, forced) {
  g.pkSide = null; for (const q of g.players) { q.pkQ = null; q.pkQs = 0; } /* v126 */
  const a = g.teams[team].attack, og = oppGoalZ(g, team);
  const spotZ = og - a * 11;
  const taker = forced || setPieceTaker(g, team, 'pk'); // v109: il rigorista scelto (o il miglior tiro in campo)
  setRestart(g, 'penalty', team, 0, spotZ, taker);
  // disposizione realistica: al limite dell'area piu' difensori che attaccanti, difensori nelle posizioni centrali;
  // fuori dalla lunetta (9.15 m dal dischetto); dietro i difensori di chi tira e le punte di chi difende
  const roleOrder = { DF: 0, MF: 1, FW: 2 };
  const def = active(g).filter(p => p.team !== team && p.role !== 'GK').sort((p1, p2) => roleOrder[p1.role] - roleOrder[p2.role]);
  const att = active(g).filter(p => p.team === team && p.role !== 'GK' && p.id !== taker.id).sort((p1, p2) => roleOrder[p2.role] - roleOrder[p1.role]);
  const place = (p, x, dist) => {
    // dist = metri dalla linea di porta; fuori dall'area e fuori dalla lunetta
    const arc = 11 + Math.sqrt(Math.max(0, 9.4 * 9.4 - x * x));
    const d = Math.max(dist, Math.abs(x) < PITCH.boxW / 2 + 0.5 ? Math.max(PITCH.boxD + 0.6, arc) : 0);
    p.rt = { x: clamp(x, -HW + 1, HW - 1), z: og - a * d };
    p.wallF = { x: 0, z: a }; p.wall = true;
  };
  // [x, metri dalla linea di porta]: difensori sulla linea dell'area ai lati della lunetta e in cima alla lunetta,
  // attaccanti accanto ma un passo piu' indietro
  // v20, come nei video di SWOS: due difensori sulla linea dell'area ai lati, una riga sulla lunetta
  // (due difensori e un attaccante), poi una riga larga di attaccanti e due difensori piu' indietro
  const defSlots = [[-11, 16.8], [11, 16.8], [-3.7, 24], [3.7, 24], [-7.3, 32], [7.3, 32]];
  const attSlots = [[0, 24.5], [-7.3, 27], [7.3, 27], [-21, 27], [21, 27]];
  def.forEach((p, i) => { if (i < defSlots.length) place(p, defSlots[i][0], defSlots[i][1]); else place(p, -12 + (i - defSlots.length) * 12, 42); });
  att.forEach((p, i) => { if (i < attSlots.length) place(p, attSlots[i][0], attSlots[i][1]); else place(p, -15 + (i - attSlots.length) * 10, 52); });
  const k = active(g).find(p => p.role === 'GK' && p.team !== team);
  if (k) { k.x = 0; k.z = og - a * 0.4; k.vx = k.vz = 0; k.fx = 0; k.fz = -a; }
  g.events.push({ type: 'penalty', team });
}

// ---------- falli, cartellini, arbitro ----------
// v99: severita' dell'arbitro. NORMALE e' quello di sempre; ALL'INGLESE lascia correre e tira fuori meno cartellini; SEVERO fischia tutto
const REFEREES = ['INGLESE', 'NORMALE', 'SEVERO', 'CASUALE'];
const REF = { INGLESE: { ign: 0.35, ignB: 0.12, card: 0.5, red: 0.5, reach: 3.8 }, NORMALE: { ign: 0, ignB: 0, card: 1, red: 1, reach: 3.8 }, SEVERO: { ign: 0, ignB: 0, card: 1.6, red: 1.7, reach: 4.6 } };
const refOf = g => REF[g.refLevel] || REF.NORMALE;
function foul(g, off, vic, behind) {
  const b = g.ball;
  // gravita': da dietro e' piu' pericoloso; un buon contrasto commette falli meno duri
  const tac = sk(off, 'tac');
  let card = null;
  const r = rnd();
  const R = refOf(g);
  if (behind && r < 0.07 * R.red) card = 'red';
  else if (r < ((behind ? 0.4 : 0.1) + (1 - tac) * 0.08) * R.card) card = 'yellow';
  if (card === 'yellow' && off.yellow >= 1) card = 'red2';
  if (g.train) card = null; /* v120: allenamento: solo il fischio del fallo, niente cartellini (calcio a 5 amichevole: cartellini normali) */

  g.stats[off.team].fouls++; pst(g, off).fo++;
  const vTeam = vic.team, a = g.teams[vTeam].attack, og = oppGoalZ(g, vTeam);
  const inBox = Math.abs(vic.x) < PITCH.boxW / 2 && (og - vic.z) * a < PITCH.boxD && (og - vic.z) * a > 0;
  g.mode = 'foul'; g.modeT = 0;
  b.vx *= 0.2; b.vz *= 0.2; b.spin = 0;
  g.hold.on = false;
  g.pending = { type: inBox ? 'penalty' : 'freekick', team: vTeam, x: vic.x, z: vic.z, card, offender: off.id };
  if (C5 && !g.train) { // v168: falli cumulativi di squadra: dal sesto di ogni tempo tiro libero senza barriera (nei supplementari si sommano a quelli del secondo tempo)
    if (!g.cf || (g.half === 2 && g.cf.half === 1)) g.cf = { half: g.half, n: [0, 0] }; g.cf.half = g.half; const n = ++g.cf.n[off.team];
    if (n > 5 && !inBox) g.pending.libero = true; g.events.push({ type: 'cfoul', team: off.team, n, libero: !!g.pending.libero }); }
  g.events.push({ type: 'foul', offender: off.id, victim: vic.id, penalty: inBox }); if (inBox) { pst(g, off).pc++; pst(g, vic).pw++; } // v166: anche il rigore procurato conta
  // v34: infortunio semplice: piu' probabile sui falli da dietro e su quelli da cartellino; resta fino a fine partita
  if (g.cfg.injuries && !g.train && !vic.injured && vic.role !== 'GK' && !g.players.some(q => q.injured && q.team === vic.team) && rnd() < ((behind ? 0.1 : 0.04) + (card ? 0.03 : 0) + (g.cfg.fatigue && (vic.en ?? 1) < 0.12 ? 0.08 : 0)) * (vic.risk || 1)) { // v155: nella carriera conta anche l'eta'
    // v86: piu' rari, come SWOS (~8% per contatto)
    const grave = rnd() < 0.3; // v93: infortunio grave: esce in barella e non puo' continuare
    vic.injured = true; g.events.push({ type: 'injury', player: vic.id, grave });
    vic.state = 'down'; vic.st = 3.5; vic.hurt = 3.5; vic.vx = vic.vz = 0; // v36: resta a terra dolorante per qualche secondo
    if (grave) { vic.grave = true; vic.st = 99; vic.hurt = 99; g.stretcher = { id: vic.id, t: 0, x: -HW - 1.2, z: vic.z, sx: -HW - 1.2, sz: vic.z, phase: 'come' }; }
  }
}

// v105: l'arbitro segue il gioco come un arbitro vero: sistema diagonale, 12-20 m dall'azione, un po' di lato
function stepFieldRef(g, dt) {
  const R = g.fref; if (!R || g.ref || g.bref || g.so || R.tw || R.down > 0) return; // v168: a terra o nel tornado non corre
  if (g.mode === 'halftime' && g.htBack) { // v106: rientro: dal tunnel prima al centro davanti all'imbocco, poi al posto del calcio d'inizio
    const kt = g.restart ? g.restart.team : 0, wp = !R.inField && R.x < -HW + 2 ? { x: -HW + 2.5, z: 0 } : (R.inField = true, { x: 12, z: -g.teams[kt].attack * 2.5 });
    const ex = wp.x - R.x, ez = wp.z - R.z, d = Math.hypot(ex, ez); if (d > 0.3) { const sp = Math.min(7.5, d * 2) /* v108: corre come i giocatori */; R.x += ex / d * sp * dt; R.z += ez / d * sp * dt; R.v = sp; R.fx = ex / d; R.fz = ez / d; } else R.v = 0;
    return;
  }
  if (g.mode === 'halftime' || g.mode === 'fulltime' || g.mode === 'walkin' || g.mode === 'walkout') return;
  const b = g.ball, dz = HL * 0.62, dx = HW * 0.55, k = clamp(b.z / dz, -1, 1);
  if (g.mode === 'goal' || (g.mode === 'restart' && g.restart && g.restart.type === 'kickoff')) { // v106: calcio d'inizio: fuori dal cerchio, di lato vicino alla meta' campo, fermo
    const kt = g.restart ? g.restart.team : 0, tx0 = 12, tz0 = -g.teams[kt].attack * 2.5, ex0 = tx0 - R.x, ez0 = tz0 - R.z, d0 = Math.hypot(ex0, ez0);
    if (d0 > 0.3) { const sp = Math.min(7.5, d0 * 1.5); /* v108: corre come i giocatori */ R.x += ex0 / d0 * sp * dt; R.z += ez0 / d0 * sp * dt; R.v = sp; R.fx = ex0 / d0; R.fz = ez0 / d0; }
    else { R.v = 0; R.fx += (-1 - R.fx) * Math.min(1, 4 * dt); R.fz += (0 - R.fz) * Math.min(1, 4 * dt); } // guarda il centro del campo
    return;
  }
  let tx = k * dx * 0.9 + b.x * 0.35, tz = b.z - Math.sign(b.z || 1) * 6; // sulla diagonale, un po' dietro all'azione
  const d = Math.hypot(tx - b.x, tz - b.z);
  if (d < 12) { const n = norm(tx - b.x || 0.5, tz - b.z || 0.5); tx = b.x + n.x * 12; tz = b.z + n.z * 12; }
  if (d > 22) { const n = norm(tx - b.x, tz - b.z); tx = b.x + n.x * 22; tz = b.z + n.z * 22; }
  tx = clamp(tx, -HW + 2, HW - 2); tz = clamp(tz, -HL + 6, HL - 6);
  const ex = tx - R.x, ez = tz - R.z, de = Math.hypot(ex, ez), want = de < 1 ? 0 : Math.min(7.2, de * 0.9);
  R.v += clamp(want - R.v, -6 * dt, 4 * dt);
  if (de > 0.05) { R.x += ex / de * R.v * dt; R.z += ez / de * R.v * dt; }
  const lb = norm(b.x - R.x, b.z - R.z); R.fx += (lb.x - R.fx) * Math.min(1, 6 * dt); R.fz += (lb.z - R.fz) * Math.min(1, 6 * dt); // guarda sempre la palla
}

function startReferee(g) {
  const off = g.players[g.pending.offender];
  const side = off.x >= 0 ? 1 : -1;
  const F = g.fref; // v105: con l'arbitro in campo il cartellino lo mostra lui, partendo da dov'e', e poi resta in campo
  g.ref = { x: F ? F.x : side * (HW + 3), z: F ? F.z : off.z, fx: -side, fz: 0, state: 'enter', t: 0, card: g.pending.card, target: off.id, exitX: side * (HW + 6), field: !!F };
  g.mode = 'card'; g.modeT = 0;
}

function updateReferee(g, dt) {
  const r = g.ref, off = g.players[r.target];
  r.t += dt; if (off.react) off.react.t += dt;
  if ((r.state === 'show' || (r.state === 'enter' && Math.hypot(r.x - off.x, r.z - off.z) < 9)) && off.state === 'run') { const n = norm(r.x - off.x, r.z - off.z); off.fx = n.x; off.fz = n.z; off.vx = off.vz = off.dvx = off.dvz = 0; } // v166: chi e' ammonito o espulso guarda sempre l'arbitro
  if (r.state === 'enter') {
    const tx = off.x + (r.x > off.x ? 1.4 : -1.4), tz = off.z;
    const d = Math.hypot(tx - r.x, tz - r.z);
    if (d < 0.3 || r.t > 4) {
      r.state = 'show'; r.t = 0;
      const n = norm(off.x - r.x, off.z - r.z); r.fx = n.x; r.fz = n.z;
      if (r.card === 'yellow') { off.yellow++; g.stats[off.team].yellow++; pst(g, off).yc++; } else { g.stats[off.team].red++; pst(g, off).rc++; }
      g.events.push({ type: 'card', card: r.card === 'yellow' ? 'yellow' : 'red', player: off.id, second: r.card === 'red2' });
      { let q = rnd(), k = 'calm'; for (const [n, w] of r.card === 'yellow' ? [['calm', 0.28], ['sad', 0.26], ['plead', 0.26], ['angry', 0.2]] : [['calm', 0.2], ['sad', 0.22], ['plead', 0.16], ['angry', 0.2], ['rage', 0.22]]) { q -= w; if (q < 0) { k = n; break; } } off.react = { k, t: 0 }; } // v168: ognuno reagisce a modo suo
    } else { const n = norm(tx - r.x, tz - r.z); r.x += n.x * 9 * dt; r.z += n.z * 9 * dt; r.fx = n.x; r.fz = n.z; }
  } else if (r.state === 'show') {
    if (r.t > (r.card === 'red2' ? 3.6 : r.card === 'red' ? 2.6 : 2.1)) { // v117: secondo giallo: prima il giallo, poi (v151) braccio giu' e il rosso
      if (r.card !== 'yellow') { off.off = true; off.state = 'run'; }
      r.state = 'leave'; r.t = 0;
    }
  } else if (r.state === 'leave' && r.field) { // resta in campo: si allontana di qualche passo mentre l'espulso esce
    if (r.t < 1.1) { const n = norm(r.x - off.x || 0.3, r.z - off.z || 0.3); r.x += n.x * 3.2 * dt; r.z += n.z * 3.2 * dt; r.fx = n.x; r.fz = n.z; r.still = false; } else r.still = true; // v106: due-tre passi veri, poi fermo
    if (off.off) walkToTunnel(off, dt); // v117: l'espulso esce verso il tunnel degli spogliatoi
    if (r.t > (off.off ? 3 : 1.3)) { const F = g.fref; F.x = r.x; F.z = r.z; F.fx = r.fx; F.fz = r.fz; F.v = 0; g.ref = null; doPending(g); }
  } else if (r.state === 'leave') {
    const n = norm(r.exitX - r.x, 0); r.x += n.x * 9 * dt; r.fx = n.x; r.fz = 0;
    if (off.off) walkToTunnel(off, dt); // v117: l'espulso esce verso il tunnel degli spogliatoi
    if (Math.abs(r.x) > HW + 5 || r.t > 3) { g.ref = null; doPending(g); }
  }
}

function walkToTunnel(p, dt) { const n = norm(TUNNEL_IN.x - p.x, 0 - p.z); p.x += n.x * 4.5 * dt; p.z += n.z * 4.5 * dt; p.fx = n.x; p.fz = n.z; p.vx = n.x * 4.5; p.vz = n.z * 4.5; p.anim += 4.5 * dt * 1.6; }
function doPending(g) {
  const pd = g.pending; g.pending = null; for (const p of g.players) p.react = null; // v168
  if (!pd) return;
  for (const p of g.players) if (p.off) { p.x = -HW - 6; p.z = -40 + p.id * 2; p.vx = p.vz = 0; }
  if (!g.solo && g.players[g.controlled].off) g.controlled = active(g).find(p => p.team === 0 && p.role !== 'GK').id;
  { const o = g.players[pd.offender]; if (o && o.off && o.team === 1 && !o.cov) { o.cov = true; cpuCover(g, o); } } // v127
  if (pd.type === 'penalty') setPenalty(g, pd.team); else if (pd.libero) setLibero(g, pd.team, pd.x, pd.z); else setFreeKick(g, pd.team, pd.x, pd.z);
}

// ---------- calci ----------
// v51: come in SWOS: il compagno piu' vicino alla PALLA tra quelli che stanno entro 22,5 gradi dalla direzione
// della leva (angolo misurato come lo vede la palla); se in quella direzione non c'e' nessuno, passaggio libero
function findPassTarget(g, p, dir, maxAngleDeg = 22.5) {
  let best = null, bd = 1e9;
  const cosMax = Math.cos(maxAngleDeg * Math.PI / 180), b = g.ball;
  for (const m of active(g)) {
    if (m.team !== p.team || m.id === p.id || m.state !== 'run') continue;
    const dx = m.x - b.x, dz = (m.z - b.z) / g.cfg.vScale, d = len(dx, dz);
    if (d < 1) continue;
    if ((dx * dir.x + dz * dir.z) / d < cosMax) continue;
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}

// kind: 'pass' | 'shot' | 'throw' | 'punt'
function doKick(g, p, kind, power, dirIn, human, target) {
  const b = g.ball, c = g.cfg;
  let dir = norm(dirIn.x, dirIn.z);
  if (dir.x === 0 && dir.z === 0) dir = { x: p.fx, z: p.fz };
  if (c.fatigue && (p.en ?? 1) < 0.35 && kind !== 'throw') dir = rotate(dir, (rnd() - 0.5) * (0.35 - (p.en ?? 1)) * 0.6); // v92: (d) dal rosso tiri e passaggi meno precisi
  let speed, vy = 0;
  if (kind === 'pass' || kind === 'throw') {
    const t = target || findPassTarget(g, p, dir);
    if (t) {
      // v44: come SWOS: la palla parte dritta verso il compagno (senza anticipo) con la velocita' della tabella
      // per distanza, piu' il bonus del passaggio; e' il compagno che le corre incontro
      const dEff = Math.hypot(t.x - b.x, (t.z - b.z) / c.vScale);
      const lead = human ? 0 : Math.min(dEff / 22, 0.8) * 0.5; // il computer anticipa un poco chi si muove
      const tx = t.x + t.vx * lead, tz = t.z + t.vz * lead * c.vScale;
      speed = (swPassSpeed(Math.hypot(tx - b.x, (tz - b.z) / c.vScale)) + SW_PASS_INC[SW_SKILL(sk(p, 'pas'))]) * SW_V;
      dir = norm(tx - b.x, (tz - b.z) / c.vScale);
      g.passTo = { id: t.id, from: p.id, ctl: null };
      // v35: come in SWOS, durante un tuo passaggio il ricevitore lo guida il computer; tu controlli il compagno
      // piu' vicino alla palla (escluso chi calcia e chi riceve) finche' il ricevitore non tocca il pallone
      if (p.team === 0) {
        let bd = 1e9;
        for (const m of active(g)) if (m.team === 0 && m.role !== 'GK' && m.id !== p.id && m.id !== t.id) {
          const d = Math.hypot(m.x - b.x, m.z - b.z); if (d < bd) { bd = d; g.passTo.ctl = m.id; }
        }
        if (g.passTo.ctl == null) g.passTo.ctl = p.id;
      }
    } else {
      speed = 1792 * SW_V; // SWOS: passaggio senza compagno in quella direzione
      if (human && g.mode === 'restart' && g.restart && g.restart.type === 'corner') dir = cornerBend(g, dir); // v170: anche il colpetto dall'angolo segue la tabella dell'angolo
    }
    // precisione del passaggio (solo il computer sbaglia, come in SWOS)
    if (!human) { const ps = sk(p, 'pas'); dir = rotate(dir, gauss() * aiErr(p, (1 - ps) * 0.12)); }
    // rimessa laterale: colpetto = passaggio con le mani; tenuto = lancio lungo come un calcio (SWOS)
    if (kind === 'throw') { if (human && power > 0) { speed = 2208 * SW_V; vy = 1.25 * SW_DZ; } else { speed = Math.min(speed, 1792 * SW_V); vy = 0.6 * SW_DZ; } }
  } else if (kind === 'punt') {
    // SWOS: il rinvio del portiere e' un calcio normale (stessa forza del tiro), con l'effetto dopo
    speed = 2208 * SW_V; vy = 1.25 * SW_DZ;
    if (!human) { speed *= 0.9 + power * 0.2; vy *= 0.9 + power * 0.3; }
  } else if (kind === 'cross') {
    // cross del computer: power = velocita' gia' calcolata per arrivare sul punto voluto
    speed = power; vy = c.crossVy;
    dir = rotate(dir, gauss() * aiErr(p, (1 - sk(p, 'pas')) * 0.08));
  } else {
    // v44: tiro di SWOS: forza fissa (2208) + abilita' (in area conta la "finalizzazione"); NON dipende da quanto tieni premuto
    // v86: come SWOS due abilita' separate: in area conta la finalizzazione, altrove la potenza di tiro ("velocity")
    const red = g.mode === 'restart' && g.restart && g.restart.type === 'penalty' && c.fatigue && (p.en ?? 1) < 0.35 ? 1 / 7 : 0; // v115: rigorista sfinito (rosso): un punto di tiro in meno, nascosto
    const ss = Math.max(0, sk(p, 'sho') - red), og = oppGoalZ(g, p.team);
    const pw = Math.max(0, (p.sk.pow ?? p.sk.sho) / 7 - red), fi = Math.max(0, (p.sk.fin ?? p.sk.sho) / 7 - red);
    if (red && human) dir = rotate(dir, gauss() * 0.03);
    const toGoal = Math.abs(og - b.z) < 35 && (dir.z * Math.sign(og - b.z)) > 0.6;
    const close = Math.abs(b.x) < 12.8 && Math.abs(og - b.z) < 12.3;
    speed = (2208 + (toGoal ? (close ? SW_FIN_INC[SW_SKILL(fi)] : SW_KICK_INC[SW_SKILL(pw)]) : 0)) * SW_V;
    vy = 1.25 * SW_DZ;
    if (!human) { speed *= 0.92 + power * 0.12; vy *= 0.55 + power * 0.5; dir = rotate(dir, gauss() * aiErr(p, (1 - ss) * 0.09)); }
  }
  markOffside(g, p);
  // statistiche
  const rt = g.mode === 'restart' && g.restart ? g.restart.type : null;
  if (!rt) passDone(g, p.team); // chi calcia ha ricevuto il passaggio (anche al volo)
  g.pendingPass = null; g.lastShot = null;
  if (kind === 'pass' || kind === 'throw') { g.stats[p.team].passes++; g.pendingPass = { team: p.team, id: p.id, name: p.name }; pst(g, p).pa++; }
  else if (kind === 'shot' && rt !== 'corner' && rt !== 'goalkick' && towardGoal(g, p.team, b.x, b.z, dir, 38)) {
    g.stats[p.team].shots++; g.lastShot = { team: p.team, id: p.id, name: p.name }; pst(g, p).sh++;
  }
  if (kind === 'shot' && g.mode === 'restart' && g.restart && g.restart.libero) { vy *= 0.3 + rnd() * 0.24; speed *= 1.08; } // v168: tiro libero: teso, sotto la traversa
  if (p.injured && kind !== 'pass' && kind !== 'throw') { speed *= 0.82; vy *= 0.85; } // v40: l'infortunato calcia meno forte
  speed *= c.ballSpeed;
  g.lastKickBy = { team: p.team, id: p.id, kind };
  // v22: evento per il registro di debug
  g.dribbler = null;
  g.events.push({ type: 'kickInfo', kind, human: !!human, id: p.id, team: p.team, speed: +speed.toFixed(1), vy: +vy.toFixed(1), holdT: human && g.hold ? +g.hold.t.toFixed(3) : null, target: target ? target.id : null });
  b.vx = dir.x * speed; b.vz = dir.z * speed; b.vy = vy; b.spin = 0;
  if (b.y < 0.05) b.y = 0.05;
  p.cool = 0.3;
  // v44: come SWOS la palla corre verso un punto lontano 1000 unita'; l'effetto sposta quel punto
  const D = 1000 * SW_U;
  g.kick = { sdx: g.inp ? g.inp.dx : 0, sdz: g.inp ? g.inp.dz : 0, t: 0, human, team: p.team, dir, perp: { x: -dir.z, z: dir.x }, kind, by: p.id,
    charge: false, attack: g.teams[p.team].attack, touched: false, ss: sk(p, 'sho'),
    dest: { x: b.x + dir.x * D, z: b.z + dir.z * D * c.vScale }, d8: dir8(p.fx, p.fz), spinT: human && !(kind === 'throw' && power > 0) ? 0 : -1, spinAcc: 0, side: 0, longPass: false,
    shot: kind !== 'pass' && kind !== 'throw' };
  if (g.mode === 'restart' && g.restart && g.restart.libero) g.kick.libero = true; // v168
  g.lastTouch = { team: p.team, id: p.id };
  g.events.push({ type: 'kick', kind, power });
}

function startSlide(g, p, dir) {
  if (g.gkHold) return; // v117: niente scivolate (tue o del computer) mentre un portiere ha la palla in mano
  if (p.state !== 'run' || p.slideCool > 0) return;
  const d = norm(dir.x, dir.z);
  if (d.x || d.z) { p.fx = d.x; p.fz = d.z; }
  // v52: SWOS: scivola finche' la velocita' si esaurisce (~0,38 s), poi resta a terra secondo il contrasto (30..9 fotogrammi)
  p.slideDown = [30, 27, 24, 21, 18, 15, 12, 9][SW_SKILL(sk(p, 'tac'))] / 50;
  p.state = 'slide'; p.st = g.cfg.slideMove + p.slideDown; p.slideCool = 1.3;
  p.vx = p.fx * g.cfg.slideSpeed; p.vz = p.fz * g.cfg.slideSpeed;
  p.slideWonBall = false;
  g.events.push({ type: 'slide' });
}

// ---------- colpo di testa a tempo (tuffo o in salto) e rovesciata ----------
// il fire fa partire il tuffo nella direzione della leva: se il tempo e' giusto il pallone viene colpito
// e parte dritto con l'angolo dell'impatto (direzione del tuffo + direzione da cui arriva il pallone), senza effetto
function startHeader(g, p, dir, dive, moveDir) {
  if (p.state !== 'run') return;
  const d = norm(dir.x, dir.z);
  const hd = (d.x || d.z) ? d : { x: p.fx, z: p.fz };
  p.fx = hd.x; p.fz = hd.z; p.hdir = hd; p.headDone = false; p.hStatic = !dive && !(d.x || d.z); // v52: leva al centro = colpo di testa da fermo (SWOS)
  if (dive) { // v86: tuffo di testa di SWOS (§13.1): parte a 2048, -72 a fotogramma per 13 fotogrammi, poi atterra
    const mv = moveDir ? norm(moveDir.x, moveDir.z) : hd;
    p.state = 'dhead'; p.st = g.cfg.pitchType === 'SPAZIO' ? 1.0 : 0.85; p.hT = 0; p.hU = 2048; p.hmv = mv;
    const v = 2048 * SW_V * (g.cfg.playerSpeed / 8.2); p.vx = mv.x * v; p.vz = mv.z * v;
  }
  else { p.state = 'jhead'; p.st = 0.38; p.vx *= 0.5; p.vz *= 0.5; }
  p.dvx = p.dvz = 0;
  g.events.push({ type: dive ? 'diveHeader' : 'jumpHeader' });
}
function headerHit(g, p) {
  const b = g.ball;
  if (g.mode === 'play' && checkOffside(g, p)) return;
  markOffside(g, p);
  passDone(g, p.team);
  // v52: colpo di testa di SWOS: la palla va in una delle 8 direzioni decise dalla leva rispetto a dove guardi,
  // con la forza che viene dallo slancio; l'abilita' di testa toglie solo forza (0..-336)
  const human = p.id === g.controlled && p.team === 0, i = human ? (g.inp || {}) : {};
  const face = norm(p.hdir.x, p.hdir.z), hasIn = !!(i.dx || i.dz);
  const inp = hasIn ? norm(i.dx, i.dz) : face;
  const hsk = SW_SKILL(sk(p, 'hea')), skillLoss = (7 - hsk) * 48;
  let out = face, sp, vyU;
  if (p.hStatic) {
    // da fermo: 1792, verso la leva (o dove guardi); la palla che scende viene spinta giu' (velocita' verticale invertita e dimezzata)
    out = inp; sp = 1792 - skillLoss; vyU = null;
  } else {
    sp = (p.state === 'dhead' ? (p.hU || 2048) : 2048) * 1.25;   // v86 (SWOS): la palla esce a 1,25 volte lo slancio del tuffo
    let ang = Math.atan2(face.x * inp.z - face.z * inp.x, face.x * inp.x + face.z * inp.z); // angolo leva-sguardo
    const step = Math.round(Math.abs(ang) / (Math.PI / 4)), sg = Math.sign(ang) || 1;
    vyU = 0.625;
    if (human && !hasIn) { vyU = 2.0; sp -= sp / 4; }                                  // leva lasciata: in volo
    else if (step === 1) out = rotate(face, sg * Math.PI / 4);                         // di striscio
    else if (step === 2) { out = rotate(face, sg * Math.PI / 4); vyU = 2.0; sp -= sp / 4; }   // di lato: in volo
    else if (step === 3) { out = rotate(face, sg * Math.PI / 4); vyU = 2.25; sp -= sp / 16; } // indietro di lato: pallonetto
    else if (step >= 4) { vyU = 2.25; sp -= sp / 16; }                                 // tutta indietro: pallonetto
    sp -= skillLoss;
  }
  p.headHold = 0;
  sp = Math.max(sp, 600) * SW_V * g.cfg.ballSpeed;
  b.vx = out.x * sp; b.vz = out.z * sp; b.spin = 0;
  b.vy = vyU == null ? -(b.vy || 0) / 2 : vyU * SW_DZ;
  p.headDone = true; p.cool = 0.3;
  g.lastShot = null;
  if (towardGoal(g, p.team, b.x, b.z, out, 25)) { g.stats[p.team].shots++; g.lastShot = { team: p.team, id: p.id, name: p.name }; pst(g, p).sh++; }
  g.lastTouch = { team: p.team, id: p.id };
  g.lastKickBy = { team: p.team, id: p.id, kind: 'header' }; g.events.push({ type: 'headerBy', id: p.id }); /* v100: per la crescita dei ragazzi */
  const hu = g.cfg.headerAftertouch && p.id === g.controlled && p.team === 0;
  g.kick = { t: hu ? 0 : 99, human: hu, team: p.team, dir: out, perp: { x: -out.z, z: out.x }, kind: 'header', attack: g.teams[p.team].attack, touched: false, ss: 0.5 };
  g.events.push({ type: 'header', dive: p.state === 'dhead' });
}
function doBicycle(g, p, dir) {
  const b = g.ball;
  if (g.mode === 'play' && checkOffside(g, p)) return;
  markOffside(g, p);
  passDone(g, p.team);
  const d = norm(dir.x, dir.z);
  const ss = sk(p, 'sho');
  const out = rotate(d, gauss() * (1 - ss) * 0.1);
  const sp = 19 + 7 * ss;
  b.vx = out.x * sp; b.vz = out.z * sp; b.vy = 3.6; b.spin = 0;
  p.state = 'bike'; p.st = 0.55; p.vx = p.vz = 0; p.cool = 0.4; p.fx = -d.x; p.fz = -d.z;
  g.lastShot = null;
  if (towardGoal(g, p.team, b.x, b.z, out, 30)) { g.stats[p.team].shots++; g.lastShot = { team: p.team, id: p.id, name: p.name }; pst(g, p).sh++; }
  g.lastTouch = { team: p.team, id: p.id };
  g.kick = { t: 99, human: false, team: p.team, dir: out, perp: { x: -out.z, z: out.x } };
  g.events.push({ type: 'bicycle' });
}
// dove scende la palla alta (all'altezza della testa): serve agli attaccanti e ai difensori per attaccarla
function computeAerial(g) {
  const b = g.ball, c = g.cfg;
  g.aerial = null;
  if (g.mode !== 'play' || g.gkHold || b.y < 0.9 && b.vy <= 0) return;
  if (b.vy < -1 && b.y < 1.2) return;
  // tempo per scendere a 1.4 m: y + vy t - g/2 t^2 = 1.4
  const A = -c.gravity / 2, B = b.vy, C = b.y - 1.4, disc = B * B - 4 * A * C;
  if (disc < 0) return;
  const t = (-B - Math.sqrt(disc)) / (2 * A);
  if (!(t > 0.15 && t < 2.5)) return;
  const x = b.x + b.vx * t, z = b.z + b.vz * t * c.vScale;
  if (Math.abs(x) > PITCH.boxW / 2 + 4 || Math.abs(z) < HL - PITCH.boxD - 8) return;
  const ids = new Set();
  for (const team of [0, 1]) {
    active(g).filter(p => p.team === team && p.role !== 'GK' && p.state === 'run')
      .map(p => [p, Math.hypot(p.x - x, p.z - z)]).filter(([, d]) => d < 22)
      .sort((u, v) => u[1] - v[1]).slice(0, 2).forEach(([p]) => ids.add(p.id));
  }
  g.aerial = { x, z, t, ids };
}

// ---------- ciclo principale ----------
// ---------- v57: esultanza dopo il gol e a fine partita ----------
const CELEB_T = 6.0, FT_CELEB = 5.0;
// winner = squadra che festeggia (-1 = pareggio), hero = chi ha segnato (corre verso la bandierina)
function setMoods(g, winner, hero) {
  g.ftMood = g.mode === 'fulltime'; g.ftMeet = null; g.ftRing = null;
  g.hero = hero ? hero.id : null;
  const losers = active(g).filter(p => p.team !== winner && winner >= 0);
  const kneel = new Set(losers.filter(p => p.role !== 'GK').sort(() => rnd() - 0.5).slice(0, 2).map(p => p.id));
  for (const p of g.players) {
    if (p.off) { p.mood = null; continue; }
    if (winner < 0) p.mood = null;
    else if (p.team === winner) p.mood = 'cheer';
    else p.mood = (kneel.has(p.id) || (p.role === 'GK' && rnd() < 0.5)) ? 'kneel' : 'sad';
    p.moodT = rnd() * 0.6;
  }
  if (hero) { const end = Math.sign(g.ball.z) || 1; g.heroTo = { x: (Math.sign(hero.x) || 1) * (HW - 3), z: end * (HL - 3) }; }
}
function moodMove(g, p, dt, heroPos) {
  p.state = p.state === 'down' ? 'down' : 'run';
  let tx = p.x, tz = p.z, sp = 0;
  if (p.mood === 'cheer') {
    if (p.id === g.hero && g.heroTo) { tx = g.heroTo.x; tz = g.heroTo.z; sp = 0.95; }
    else if (heroPos && p.role !== 'GK') { const a = p.id * 2.4; tx = heroPos.x + Math.cos(a) * 1.6; tz = heroPos.z + Math.sin(a) * 1.6; sp = 0.9; }
    else if (g.mode === 'fulltime') {
      // v90: fischio finale: chi vince corre ad abbracciarsi in gruppo e fa il girotondo saltando, non resta fermo
      if (!g.ftMeet) { const w = active(g).filter(q => q.mood === 'cheer'); g.ftMeet = { x: w.reduce((a, q) => a + q.x, 0) / (w.length || 1) * 0.5, z: w.reduce((a, q) => a + q.z, 0) / (w.length || 1) * 0.5 }; }
      // v96: il cerchio aspetta il portiere: si gira solo quando sono arrivati tutti (portiere compreso), e il portiere corre di piu'
      const w = active(g).filter(q => q.mood === 'cheer'), all = w.every(q => Math.hypot(q.x - g.ftMeet.x, q.z - g.ftMeet.z) < 4);
      if (all && g.ftRing == null) g.ftRing = g.modeT; const rt = g.ftRing == null ? 0 : g.modeT - g.ftRing;
      const a = p.id * 2.4 + rt * 0.9, r = 2.4;
      tx = g.ftMeet.x + Math.cos(a) * r; tz = g.ftMeet.z + Math.sin(a) * r; sp = p.role === 'GK' ? 1 : (g.ftRing == null ? 0.85 : 0.45);
    }
  } else if (p.mood === 'sad') { if (g.modeT > 2) { const t = tacticalPos(g, p); tx = t.x; tz = t.z; sp = 0.25; } } // v60: subito fermi a testa bassa, poi tornano piano
  const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
  if (sp && d > 0.6) goTo(g, p, tx, tz, sp); else { p.dvx = p.dvz = 0; }
}
function celebrate(g, p, dt) {
  if (p.off) return;
  const hero = g.hero != null ? g.players[g.hero] : null;
  moodMove(g, p, dt, hero && hero.mood === 'cheer' ? { x: hero.x, z: hero.z } : null);
}

// ---------- v51: panchina e sostituzioni come in SWOS (5 in panchina, 3 cambi) ----------
// v61: panchine a bordo campo (lato sinistro, come il tunnel), una per parte della meta' campo
const BENCH = { x: -(HW + 2.2), z: [-9, 9] };
function makeBench(g) {
  g.bench = [0, 1].map(t => BENCH_NAMES[t].map((name, i) => {
    const [mean, spread] = LEVELS[g.teams[t].level] || LEVELS.MEDI, sk = {};
    for (const k of SKILLS) sk[k] = clamp(Math.round(mean + (rnd() * 2 - 1) * spread), 0, 7);
    return { name, num: 12 + i, role: BENCH_ROLES[i], sk, used: false, lk: 60 + t * 11 + i * 5 };
  }));
  g.subsLeft = C5 ? [99, 99] : [g.cfg.maxSubs || 5, g.cfg.maxSubs || 5]; g.subQueue = []; // v117: calcio a 5: cambi liberi
}
// richiesta di cambio: si fa subito a palla ferma, altrimenti alla prossima interruzione
// v90: scambio di posizione tra due giocatori in campo (anche un giocatore in porta, se serve)
function swapPlayers(g, team, aId, bId) {
  const a = g.players[aId], b = g.players[bId];
  if (!a || !b || a === b || a.team !== team || b.team !== team || a.off || b.off) return false;
  for (const k of ['slot', 'role', 'hx', 'hd']) { const t = a[k]; a[k] = b[k]; b[k] = t; }
  for (const p of [a, b]) { delete p.gs; if (p.role === 'GK' && p.pos !== 'GK') p.gs = 1; } // chi non e' portiere tra i pali para poco
  setTactic(g, team, g.teams[team].tactic);
  if (g.controlled === aId || g.controlled === bId) g.controlled = g.controlled;
  return true;
}
// v124: portiere di riserva al posto di un giocatore di movimento (o viceversa) solo se in panchina non resta nessun altro di quel tipo
function gkSwapOK(g, team, p, b) {
  const needGK = p.role === 'GK'; return !g.bench[team].some(x => !x.used && !x.injured && (x.role === 'GK') === needGK && !g.subQueue.some(q => q.team === team && g.bench[team][q.benchIdx] === x));
}
function requestSub(g, team, outId, benchIdx, defer = false) { // v110: defer = il cambio si prenota e parte all'uscita dalla panchina (flushSubs)
  const p = g.players[outId], b = g.bench[team][benchIdx];
  if (!p || p.team !== team || (p.off && !p.injOut) || !b || b.used || g.subsLeft[team] <= 0) return false;
  if ((p.role === 'GK') !== (b.role === 'GK') && !gkSwapOK(g, team, p, b)) return false;           // il portiere si cambia solo col portiere (v124: tranne se in panchina non c'e' nessun altro)
  if (g.subQueue.some(q => q.outId === outId || (q.team === team && q.benchIdx === benchIdx))) return false;
  if (g.subQueue.filter(q => q.team === team).length >= g.subsLeft[team]) return false;
  g.subQueue.push({ team, outId, benchIdx });
  if (subNow(g) && !defer) applySubs(g);
  return true;
}
// v117: i cambi partono solo a palla ferma pronta (rimessa) o all'intervallo: durante fallo, cartellino, gol o esultanza restano in coda
// (prima partivano durante l'ammonizione e congelavano la scena: arbitro 'incantato')
const subNow = g => g.mode === 'restart' || g.mode === 'halftime';
function flushSubs(g) { if (subNow(g) && g.subQueue && g.subQueue.length) applySubs(g); }
function cancelSub(g, outId) { const k = g.subQueue.findIndex(q => q.outId === outId); if (k >= 0) { g.subQueue.splice(k, 1); return true; } return false; }
// v70: sequenza del cambio: chi esce raggiunge la linea a meta' campo, cinque con chi entra, poi uno va in panchina e l'altro entra
const SUB_GAP = 3; // v166: coppie piu' larghe
const SUB_LINE = { x: -(HW + 0.25), zIn: 0.46, zOut: -0.46 }; // v91: vicini per l'abbraccio
// v93: barella: due infermieri entrano, caricano l'infortunato e lo portano fuori; poi entra un sostituto (se ci sono cambi)
function stepStretcher(g, dt) {
  const S = g.stretcher, v = g.players[S.id]; S.t += dt;
  for (const q of g.players) { q.vx = q.vz = q.dvx = q.dvz = 0; if (q.state !== 'down') q.state = 'run'; }
  if (!S.T1) { const d = Math.hypot(v.x - S.sx, v.z - S.sz); S.T1 = Math.max(1.4, d / 7); S.T2 = S.T1 + 2.6; S.T3 = S.T2 + Math.max(1.6, d / 5.5); } // tempi decisi all'inizio
  const T1 = S.T1, T2 = S.T2, T3 = S.T3;
  const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
  if (S.t < T1) { S.phase = 'come'; S.x = lerp(S.sx, v.x + 0.5, S.t / T1); S.z = lerp(S.sz, v.z, S.t / T1); }
  else if (S.t < T2) { S.phase = 'load'; const ox = Math.cos(Math.atan2(v.fx || 0, v.fz || 1)) * 0.5, oz = -Math.sin(Math.atan2(v.fx || 0, v.fz || 1)) * 0.5; S.x = v.x + ox; S.z = v.z + oz; if (!S.vx) { S.vx = v.x; S.vz = v.z; } } /* v103: barella accanto e parallela al giocatore */
  else if (S.t < T3) { S.phase = 'carry'; const k = (S.t - T2) / (T3 - T2); S.x = lerp(S.vx + 0.5, -HW - 2.5, k); S.z = lerp(S.vz, S.sz, k); v.x = S.x - 0.5; v.z = S.z; }
  else {
    // fuori: entra un sostituto (stesso tipo, portiere col portiere) oppure si resta in dieci
    const bi = g.bench && g.subsLeft[v.team] > g.subQueue.filter(q => q.team === v.team).length ? g.bench[v.team].findIndex(b => !b.used && (b.role === 'GK') === (v.role === 'GK')) : -1;
    v.state = 'run'; v.st = 0; v.hurt = 0; v.x = -HW - 2.5; v.z = S.sz;
    if (v.team === 0) { v.off = true; v.injOut = true; v.x = -HW - 2.5; g.events.push({ type: 'injuredOut', player: v.id }); } // v103: nella tua squadra il cambio lo decidi tu (intanto si gioca in 10)
    else if (bi >= 0) requestSub(g, v.team, v.id, bi);
    else { v.off = true; v.x = -HW - 30; }
    g.stretcher = null; g.modeT = 0.81; g.events.push({ type: 'stretcherOut', player: v.id });
  }
}
function updateSubSeq(g, dt, input) { // v110: tutti i cambi della stessa palla ferma insieme, uno accanto all'altro lungo la linea
  const S = g.subSeq, list = S.list, n = list.length;
  const done = () => { g.subSeq = null; g.subBoard = { t: 0, team: list[0] ? list[0].team : 0, pairs: list.map(o => [o.outNum, o.inNum]) }; for (const p of g.players) p.five = false;
    for (const o of list) { o.L.stage = null; o.L.five = false; if (!o.L.grave) { o.L.tx = o.L.bx; o.L.tz = o.L.bz; } const q = g.players[o.pid]; if (q && !q.off) { if (q.x < -HW + 1) { q.x = -HW + 3; q.vx = 0; } if (g.mode === 'restart') { const t = tacticalPos(g, q), R = g.restart; // v117: su un rigore chi entra va fuori dall'area e dalla lunetta (finiva tra rigorista e portiere)
          let tx = t.x, tz = t.z;
          if (R && R.type === 'penalty') { const og = oppGoalZ(g, R.team), a = g.teams[R.team].attack, dGoal = Math.abs(og - tz); if (Math.abs(tx) < PITCH.boxW / 2 + 0.5 && dGoal < PITCH.boxD + 10.5) tz = og - a * (PITCH.boxD + 10.5); }
          q.rt = { x: tx, z: tz }; q.subRun = true; q.subRunT = g.modeT; } } }
    return true; };
  if (!n) return done();
  const skip = input.fire && !g.prevFire; S.t += dt; S.T = (S.T || 0) + dt;
  const off = j => (j - (n - 1) / 2) * SUB_GAP; // posto di ogni coppia lungo la linea laterale
  g.subBoard = { t: 0, team: list[0].team, pairs: list.map(o => [o.outNum, o.inNum]) };
  if (S.phase === 'start') {
    for (const q of g.players) { q.vx = q.vz = 0; q.dvx = q.dvz = 0; if (q.state !== 'down') q.state = 'run'; }
    list.forEach((o, j) => { const p = g.players[o.pid]; p.x = SUB_LINE.x - 0.3; p.z = SUB_LINE.zIn + off(j); p.fx = 0; p.fz = -1; p.vx = p.vz = 0;
      if (o.grave) { o.L.stage = null; o.L.done = true; } else o.L.stage = 'line'; });
    S.phase = list.every(o => o.grave) ? 'enter' : 'walk'; S.t = 0;
  }
  if (S.phase === 'walk') { let all = true;
    list.forEach((o, j) => { if (o.grave) return; const L = o.L, tx = SUB_LINE.x, tz = SUB_LINE.zOut + off(j), dx = tx - L.x, dz = tz - L.z, d = Math.hypot(dx, dz);
      if (d < 0.15) { L.x = tx; L.z = tz; L.fx = 0; L.fz = 1; return; }
      all = false; const v = Math.min(d / dt, 7.5); L.x += dx / d * v * dt; L.z += dz / d * v * dt; L.fx = dx / d; L.fz = dz / d; L.anim += dt * 7.5 * 1.6;
      if (S.t > 0.6 && d > 14) { const k = 12 / d; L.x = tx - dx * k; L.z = tz - dz * k; } }); // se arriva da lontano (fuori quadro) lo si porta vicino alla linea
    if (all || S.t > 3.2 || skip) { list.forEach((o, j) => { if (o.grave) return; o.L.x = SUB_LINE.x; o.L.z = SUB_LINE.zOut + off(j); o.L.fx = 0; o.L.fz = 1; });
      S.phase = 'five'; S.t = 0; for (const o of list) if (!o.grave) g.events.push({ type: 'five', team: o.team, outName: o.outName, inName: o.inName }); }
  } else if (S.phase === 'five') { let mx = 0;
    for (const o of list) { if (o.grave) continue; const L = o.L, p = g.players[o.pid], st = L.style || 'hug', on = S.t > 0.15 && S.t < 1.0;
      L.five = on ? (st === 'hug' ? 'H' : st === 'shake' ? 'S' : st === 'clap' ? 'C' : false) : false; p.five = on && (st === 'hug' || st === 'shake') ? L.five : false;
      L.fx = 0; L.fz = 1; p.fx = 0; p.fz = -1; mx = Math.max(mx, st === 'angry' ? 0.35 : 1.45); }
    if (S.t > mx || skip) { list.forEach((o, j) => { const L = o.L, p = g.players[o.pid]; L.five = p.five = false; if (!o.grave) { L.stage = null; L.tx = L.bx; L.tz = L.bz; } p.x = SUB_LINE.x + 0.4; p.z = SUB_LINE.zIn + off(j) + 0.6; });
      if (skip) return done(); S.phase = 'enter'; S.t = 0; }
  }
  if (S.phase === 'enter') { let all = true;
    list.forEach((o, j) => { const p = g.players[o.pid], tx = -HW + 3, dx = tx - p.x, d = Math.abs(dx); p.fx = 1; p.fz = 0;
      if (d < 0.15) { p.x = tx; p.vx = 0; return; } all = false; const v = Math.min(d / dt, 5.5); p.x += Math.sign(dx) * v * dt; p.vx = 5.5; p.anim = (p.anim || 0) + dt * 5.5 * 1.6; });
    if (all || S.t > 2.5 || skip) return done();
  }
  return false;
}
function applySubs(g) {
  if (!g.subQueue || !g.subQueue.length) return;
  for (const q of g.subQueue) {
    const p = g.players[q.outId], b = g.bench[q.team][q.benchIdx];
    if ((p.off && !p.injOut) || b.used || g.subsLeft[q.team] <= 0) continue;
    if (p.injOut) p.grave = true; /* v103: infortunato gia' fuori in barella: entra subito il sostituto */
    const old = { name: p.name, num: p.num, sk: p.sk, lk: p.id + (p.look || 0) };
    // v61: chi esce cammina fino alla sua panchina e si siede; chi entra parte dalla panchina
    const bz = BENCH.z[q.team];
    g.leavers = g.leavers || [];
    const L = { k: (g.leaverK = (g.leaverK || 0) + 1), team: q.team, role: p.role, num: old.num, name: old.name, lk: old.lk, skin: p.skin, x: p.x, z: p.z, fx: 0, fz: 1, anim: 0, tx: TUNNEL_IN.x - 3, tz: 0, stage: 'wait', bx: TUNNEL_IN.x - 3, bz: 0, style: ['hug', 'shake', 'clap', 'angry'][Math.floor(rnd() * 4)] }; // v105: chi esce va negli spogliatoi (posto in panchina vuoto), salutando in modi diversi
    g.leavers.push(L);
    // v70: prima di uscire si battono il cinque a bordo campo, davanti al quarto uomo con la lavagnetta
    g.subSeq = g.subSeq || { list: [], i: 0, phase: 'start', t: 0 };
    const wasGrave = !!p.grave; p.grave = false;
    g.subSeq.list.push({ L, grave: wasGrave, pid: p.id, team: q.team, outNum: old.num, outName: old.name, inNum: b.num, inName: b.name }); if (g.subSeq.phase !== 'start') { g.subSeq.phase = 'start'; g.subSeq.t = 0; } // v110: un cambio arrivato a scena iniziata: si riparte tutti insieme
    (g.outList = g.outList || []).push({ team: q.team, name: old.name, en: p.en ?? 1, inj: p.grave ? 3 : 0 }); // v93: per il campionato (condizione di chi esce)
    p.name = b.name; p.num = b.num; p.sk = b.sk; p.look = b.lk - p.id; { const pr = p.price, po = p.pos; if (b.price != null) p.price = b.price; if (b.pos) p.pos = b.pos; b.price = pr; b.pos = po; delete p.gs; } /* v127: il portiere che entra para con la sua bravura (prima con quella di chi usciva) */ { const sk0 = p.skin; p.skin = b.skin; b.skin = sk0; }
    p.injured = !!b.injured; p.hurt = 0; p.en = b.en ?? 1; p.subIn = true; p.cIn = b.en ?? 1; p.risk = b.risk; p.tone = b.tone; /* v96: chi entra parte dalla sua condizione (campionato) */ p.yellow = 0; if (p.state === 'down') p.state = 'run'; b.injured = false;
    if (p.injOut) { p.off = false; p.injOut = false; p.x = -HW - 1; }
    else if (!wasGrave) { p.x = -(HW + 7); p.z = SUB_LINE.zIn; p.vx = p.vz = 0; } /* v104: chi entra aspetta fuori quadro il suo turno (cambi doppi e tripli: niente sovrapposizioni) */
    b.used = !C5; b.name = old.name; b.num = old.num; b.sk = old.sk; b.lk = old.lk; b.out = !C5; // v117: nel calcio a 5 chi esce puo' rientrare
    g.subsLeft[q.team]--;
    p.enterTo = { x: p.x, z: p.z };
    p.x = BENCH.x + 1.4; p.z = bz + (rnd() - 0.5) * 2; p.vx = p.vz = 0;
    g.subBoard = { t: 0, team: q.team, pairs: [...((g.subBoard && g.subBoard.t < 1 && g.subBoard.team === q.team) ? g.subBoard.pairs : []), [old.num, p.num]] };
    g.events.push({ type: 'sub', team: q.team, id: p.id, inName: p.name, outName: old.name, outNum: old.num, inNum: p.num });
  }
  g.subQueue = [];
  if (g.mode === 'halftime' && g.subSeq) { // v110: cambi fatti all'intervallo: niente scena, chi entra esce dal tunnel con gli altri
    for (const o of g.subSeq.list) { o.L.done = true; const p = g.players[o.pid]; p.x = TUNNEL_IN.x - 4 - (p.id % 11) * 0.9; p.z = ((p.id % 3) - 1) * 0.7; }
    g.subSeq = null; }
}
// v127: dopo un'espulsione l'allenatore del computer ricopre il buco: arretra l'attaccante (o il centrocampista) che difende meglio nel posto dell'espulso
// e, se ha un cambio e un difensore (o un portiere) in panchina, fa entrare lui. Fuori un centrocampista: ci va una punta, se ne resta almeno un'altra davanti
function cpuCover(g, o) {
  if (C5 || g.train || (o.role !== 'DF' && o.role !== 'GK' && o.role !== 'MF')) return;
  const T = active(g).filter(p => p.team === o.team && p.role !== 'GK' && !(p.hurt > 0)), fw = T.filter(p => p.role === 'FW'), mf = T.filter(p => p.role === 'MF');
  const pool = fw.length > 1 ? fw : o.role === 'MF' ? [] : mf.length ? mf : fw; if (!pool.length) return;
  const role = o.role, m = pool.slice().sort((a, b) => (b.sk.tac + b.sk.hea * 0.5) - (a.sk.tac + a.sk.hea * 0.5))[0];
  const bi = role !== 'MF' && g.bench ? g.bench[o.team].findIndex(b => !b.used && !b.injured && b.role === role) : -1;
  for (const k of ['slot', 'role', 'hx', 'hd']) { const t = m[k]; m[k] = o[k]; o[k] = t; }
  if (m.role === 'GK') { delete m.gs; if (m.pos !== 'GK') m.gs = 1; }
  setTactic(g, o.team, g.teams[o.team].tactic);
  if (bi >= 0) requestSub(g, o.team, m.id, bi, true);
}
// il computer cambia gli infortunati, e una volta nel secondo tempo
function cpuSubs(g) {
  if (g.subsLeft[1] <= 0) return;
  const want = [];
  for (const p of active(g)) if (p.team === 1 && (p.injured || p.hurt > 0 || (g.cfg.fatigue && (p.en ?? 1) < 0.3))) want.push(p); // v92: (e) il computer cambia anche chi e' sfinito
  if (!want.length && g.half >= 2 && g.clock > g.cfg.halfSeconds * 0.4 && !g.cpuSubDone) {
    g.cpuSubDone = true;
    const c = active(g).filter(p => p.team === 1 && p.role !== 'GK').sort((a, b) => (a.sk.spd + a.sk.sho) - (b.sk.spd + b.sk.sho))[0];
    if (c) want.push(c);
  }
  for (const p of want) {
    const bi = g.bench[1].findIndex(b => !b.used && (b.role === 'GK') === (p.role === 'GK') && (b.role === p.role || p.role === 'GK' || true));
    if (bi >= 0) requestSub(g, 1, p.id, bi);
  }
}

// v51: uscita e rientro delle squadre (fine tempo, fine partita): camminano verso il tunnel a bordo campo
const TUNNEL = { x: -(PITCH.W / 2 + 4), z: 0 };
// v90: sottopassaggio vero a lato degli spalti: si entra in fila dall'imbocco e si sparisce sotto la tribuna
const TUNNEL_IN = { x: -(PITCH.W / 2 + 5.5), deep: -(PITCH.W / 2 + 16) };
// v94: si esce come si rientra: prima al centro della linea laterale (lontano da panchine e riserve), poi nel tunnel
const tunnelWay = p => p.x > -HW + 1.2 && Math.abs(p.z) > 1.6 ? { x: -HW + 2.5, z: ((p.id % 3) - 1) * 0.7 } : p.x > TUNNEL_IN.x + 0.4 ? { x: TUNNEL_IN.x, z: ((p.id % 3) - 1) * 0.7 } : { x: TUNNEL_IN.deep, z: ((p.id % 3) - 1) * 0.7 };
const WALK_OFF = 5.0, WALK_ON = 3.6; // v90: piu' tempo per arrivare al sottopassaggio
function walkTeams(g, dt, dest) {
  let still = false;
  for (const p of g.players) {
    if (p.off) continue;
    const t = dest(p); if (!t) continue;
    const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
    p.state = 'run'; p.hurt = 0;
    if (d < 0.3) { p.vx = p.vz = 0; continue; }
    still = true;
    const sp = Math.min(g.reentry ? 9 : 7.5, d / dt);   /* v95: un pelo piu' veloci */   // v94: corsetta naturale (prima piu' veloce della corsa normale)
    p.vx = dx / d * sp; p.vz = dz / d * sp; p.x += p.vx * dt; p.z += p.vz * dt; p.fx = dx / d; p.fz = dz / d;
    p.anim = (p.anim || 0) + sp * dt * 1.6;
  }
  if (g.ref) g.ref = null;
  return still;
}

// ---------- v76: serie di rigori dopo i supplementari (5 a testa, poi a oltranza) ----------
function startShootout(g) {
  const first = rnd() < 0.5 ? 0 : 1;
  g.so = { goals: [0, 0], kicks: [[], []], turn: first, first, n: [0, 0], phase: 'next', t: 0, done: false };
  g.mode = 'restart'; g.modeT = 0; g.restart = { type: 'penalty', team: first, taker: active(g).find(p => p.team === first && p.role !== 'GK').id, placed: true, fade: false, readyT: 0 };
  g.events.push({ type: 'shootout', first });
}
// v127: prima della serie finale: entra il portiere pararigori, senza la scena del cambio
function soKeeper(g, team, benchIdx) {
  const k = active(g).find(p => p.team === team && p.role === 'GK'); if (!g.so || !k || g.subsLeft[team] <= 0) return false;
  const L0 = (g.leavers || []).length, x = k.x, z = k.z; if (!requestSub(g, team, k.id, benchIdx, true)) return false;
  applySubs(g); g.subSeq = null; g.leavers = (g.leavers || []).slice(0, L0); k.x = x; k.z = z; k.vx = k.vz = 0; k.enterTo = null; return true;
}
function soKickers(g, team) {
  const O = g.teams[team].soOrder; // v115: ordine scelto prima della serie (portiere compreso, se e' in lista)
  if (O) { const act = active(g).filter(p => p.team === team), L = O.map(id => act.find(p => p.id === id)).filter(Boolean); for (const p of act) if (!L.includes(p)) L.push(p); if (L.length) return L; }
  return active(g).filter(p => p.team === team && p.role !== 'GK').sort((a, b) => (b.sk.sho * 2 + b.sk.ctl) - (a.sk.sho * 2 + a.sk.ctl)); }
function soSetup(g) {
  const S = g.so, t = S.turn;
  g.teams[t].attack = -1; g.teams[1 - t].attack = 1;        // si tira sempre verso la stessa porta
  const ks = soKickers(g, t), taker = ks[S.n[t] % ks.length];
  setPenalty(g, t, taker);
  g.restart.fade = false; placeRestart(g); g.restart.placed = true;
  // tutti gli altri a centrocampo, i portieri: chi para sulla linea, l'altro vicino al cerchio
  let k = 0;
  for (const p of active(g)) {
    if (p.id === taker.id) continue;
    if (p.role === 'GK' && p.team !== t) { p.x = 0; p.z = -HL + 0.4; p.fx = 0; p.fz = 1; continue; }
    const a = (k++ / 19) * Math.PI * 2; p.x = Math.cos(a) * 7.5; p.z = Math.sin(a) * 4 + 2; p.vx = p.vz = 0; p.fx = 0; p.fz = -1; p.rt = null;
  }
  S.taker = taker.id; S.phase = 'wait'; S.t = 0;
  g.events.push({ type: 'sokick', team: t, taker: taker.id, name: taker.name });
}
function soResult(g, scored) {
  const S = g.so; if (S.phase !== 'kicked') return;
  const t = S.turn; S.kicks[t].push(scored ? 1 : 0); if (scored) S.goals[t]++; S.n[t]++;
  S.phase = 'result'; S.t = 0; g.mode = 'restart'; g.modeT = 0;
  g.restart = { type: 'penalty', team: t, taker: S.taker, placed: true, fade: false, readyT: 0 };
  g.ball.vx = g.ball.vz = g.ball.vy = 0;
  g.events.push({ type: 'soresult', team: t, scored, goals: [...S.goals] });
  // e' finita?
  const left = [Math.max(0, 5 - S.n[0]), Math.max(0, 5 - S.n[1])];
  if (S.n[0] <= 5 && S.n[1] <= 5 && (S.n[0] < 5 || S.n[1] < 5)) {
    if (S.goals[0] > S.goals[1] + left[1]) S.win = 0; else if (S.goals[1] > S.goals[0] + left[0]) S.win = 1;
  } else if (S.n[0] === S.n[1] && S.goals[0] !== S.goals[1]) S.win = S.goals[0] > S.goals[1] ? 0 : 1;
  S.turn = 1 - t;
}
function stepShootout(g, dt, inp) {
  const S = g.so; S.t += dt;
  if (S.phase === 'next') { if (S.win != null) { g.so.done = true; g.winner = S.win; g.mode = 'fulltime'; g.modeT = 0; g.events.push({ type: 'fulltime', shootout: true }); g.so = { ...S, phase: 'over' }; g.soOver = g.so; g.so = null; return true; } soSetup(g); return false; }
  if (S.phase === 'wait' && g.mode === 'play') { S.phase = 'kicked'; S.t = 0; }
  if (S.phase === 'kicked') {
    const b = g.ball, sp = Math.hypot(b.vx, b.vz);
    if (g.gkHold || (S.t > 0.7 && sp < 1.5) || S.t > 4.5 || (b.z * 1 > -HL + 13 && b.vz > 2 && S.t > 0.3)) soResult(g, false); // parata, palla ferma o respinta indietro
    for (const p of g.players) if (!p.off && p.role !== 'GK' && p.id !== S.taker) { p.dvx = p.dvz = 0; p.vx = p.vz = 0; } // gli altri restano a centrocampo
  }
  if (S.phase === 'result') { if (S.t > 2.2) S.phase = 'next'; return true; }
  return false;
}
// ---------- v76: tornado finto sul campo di lava: attraversa il campo e fa girare la palla ----------
function stepTornado(g, dt) {
  if (!g.tornadoNext) g.tornadoNext = 18 + rnd() * 15;
  const T = g.tornado; twisterCarry(g, dt, T);
  if (!T) {
    if (g.mode === 'play') g.tornadoNext -= dt;
    if (g.tornadoNext <= 0) {
      const side = rnd() < 0.5 ? -1 : 1, z = (rnd() - 0.5) * L * 0.7;
      g.tornado = { x: side * (HW + 6), z, vx: -side * (2.6 + rnd() * 1.2), vz: (rnd() - 0.5) * 2, t: 0, k: (g.tornadoK = (g.tornadoK || 0) + 1) };
      g.tornadoNext = 28 + rnd() * 20; g.events.push({ type: 'tornado' });
    }
    return;
  }
  T.t += dt; T.vz += (rnd() - 0.5) * 3 * dt; T.vz = clamp(T.vz, -2.5, 2.5);
  T.x += T.vx * dt; T.z += T.vz * dt;
  if (Math.abs(T.x) > HW + 8 || Math.abs(T.z) > HL + 6 || T.t > 40) { g.tornado = null; return; }
  twisterCatch(g, T);
  const b = g.ball;
  if (g.mode === 'play' && !g.gkHold && !g.twB) {
    const dx = b.x - T.x, dz = b.z - T.z, d = Math.hypot(dx, dz), R = 10;
    if (d < R && d > 0.05) {
      const k = 1 - d / R, sw = 11 * k, pull = 4 * k;
      b.vx += (-dz / d * sw - dx / d * pull) * dt; b.vz += (dx / d * sw - dz / d * pull) * dt;  // gira intorno e viene risucchiata
      if (d < 2.2 && b.y < 2) b.vy += 9 * k * dt;                                               // al centro si alza un po'
    }
  }
}
// v168: chi finisce dentro il tornado (giocatori, arbitro, palla) viene sollevato, gira e ricade in campo sano e salvo
const TW = { p: 2.6, b: 2.2 }, TWR = 4.5; // v172: tornado piu' grande: prende chi sta entro 4,5 m (prima 1,9)
function twisterCatch(g, T) {
  if (g.mode !== 'play' || Math.abs(T.x) > HW - 2 || Math.abs(T.z) > HL - 2) return; const now = g.time || 0;
  const grab = o => { const dx = o.x - T.x, dz = o.z - T.z; o.tw = { t: 0, a: Math.atan2(dz, dx), r: Math.hypot(dx, dz) }; };
  for (const p of active(g)) if (!p.tw && !(p.twC > now) && !(p.hurt > 0) && !(g.gkHold && g.gkHold.id === p.id) && Math.hypot(p.x - T.x, p.z - T.z) < TWR) { grab(p); p.state = 'down'; p.st = 9; p.hurt = 0; p.afterDive = false; p.vx = p.vz = 0; if (g.dribbler === p.id) g.dribbler = null; if (g.hold && g.controlled === p.id) g.hold.on = false; g.events.push({ type: 'twister', id: p.id }); }
  const F = g.fref; if (F && !g.ref && !F.tw && !(F.twC > now) && Math.hypot(F.x - T.x, F.z - T.z) < TWR) { grab(F); g.events.push({ type: 'twister', ref: true }); }
  const b = g.ball; if (!g.twB && !g.gkHold && !(g.twBC > now) && b.y < 3 && Math.hypot(b.x - T.x, b.z - T.z) < TWR - 0.7) { g.twB = { t: 0, a: Math.atan2(b.z - T.z, b.x - T.x), r: Math.hypot(b.x - T.x, b.z - T.z) }; g.dribbler = null; if (g.kick) { g.kick.touched = true; g.kick.dest = null; } g.passTo = null; g.events.push({ type: 'twister', ball: true }); }
}
function twisterCarry(g, dt, T) {
  const now = g.time || 0, ok = !!T && g.mode === 'play', in1 = (v, m) => clamp(v, -m, m);
  const spin = (o, D) => { const w = o.tw; w.t += dt; w.a += dt * 7; const k = Math.min(1, w.t / D), u = Math.min(1, w.t / 0.6), r = w.r * (1 - u) + (1.1 + Math.sin(k * Math.PI) * 2.6) * u, y = Math.sin(k * Math.PI) * 5.2; o.x = in1(T.x + Math.cos(w.a) * r, HW - 1); o.z = in1(T.z + Math.sin(w.a) * r, HL - 1); o.ty = Math.max(0, y); o.fx = Math.cos(w.a * 1.6); o.fz = Math.sin(w.a * 1.6); return k >= 1; };
  const drop = o => { o.tw = null; o.ty = 0; o.twC = now + 7; };
  for (const p of g.players) if (p.tw) { if (!ok || spin(p, TW.p)) { drop(p); p.vx = p.vz = 0; p.st = p.state === 'down' ? 0.55 : p.st; } else { p.state = 'down'; p.st = 9; p.vx = p.vz = 0; } }
  const F = g.fref; if (F && F.tw) { F.v = 0; if (!ok || spin(F, TW.p)) { drop(F); F.down = 0.5; } }
  const w = g.twB, b = g.ball; if (w) { w.t += dt; w.a += dt * 9; const k = Math.min(1, w.t / TW.b);
    if (!ok) g.twB = null;
    else if (k >= 1) { g.twB = null; g.twBC = now + 7; const n = norm(-b.x + (rnd() - 0.5) * 30, -b.z * 0.5 + (rnd() - 0.5) * 40), v = 7 + rnd() * 4; b.vx = n.x * v; b.vz = n.z * v; b.vy = 1; b.spin = 0; } // sputata verso il centro del campo
    else { const u = Math.min(1, w.t / 0.5), r = w.r * (1 - u) + (0.9 + Math.sin(k * Math.PI) * 3) * u; b.x = in1(T.x + Math.cos(w.a) * r, HW - 1); b.z = in1(T.z + Math.sin(w.a) * r, HL - 1); b.y = 0.2 + Math.min(1, k * 1.5) * 6; b.vx = b.vz = b.vy = 0; b.spin = 0; } }
}
// v168: una o due volte per tempo cade il meteorite grosso: la terra trema e cadono tutti, arbitro compreso
function stepQuake(g, dt) {
  const H = halfSec(g); if (g.train) return;
  if (!g.qk || g.qk.half !== g.half) { const at = [0.15 + rnd() * 0.3]; if (rnd() < 0.5) at.push(0.6 + rnd() * 0.28); g.qk = { half: g.half, at: at.map(v => v * H), in: null }; }
  const Q = g.qk; if (g.fref && g.fref.down > 0) { g.fref.down -= dt; g.fref.v = 0; }
  if (Q.in == null) { if (g.mode === 'play' && Q.at.length && g.clock >= Q.at[0] && !g.gkHold && !g.penLive && !(g.hold && g.hold.on)) { Q.at.shift(); Q.in = 2; const s = g.ball.x > 0 ? -1 : 1; Q.x = clamp(g.ball.x + s * (9 + rnd() * 6), -HW + 6, HW - 6); Q.z = clamp(g.ball.z + (rnd() - 0.5) * 16, -HL + 10, HL - 10); g.events.push({ type: 'meteor', x: Q.x, z: Q.z, T: Q.in }); } return; }
  Q.in -= dt; if (Q.in > 0) return; Q.in = null; g.events.push({ type: 'quake', x: Q.x, z: Q.z }); if (g.pools) addLava(g, Q.x, Q.z, 3.6);
  if (g.mode !== 'play') return; // azione gia' ferma: trema soltanto
  const kh = g.gkHold ? g.gkHold.id : null; if (kh != null) { const k = g.players[kh], b = g.ball; g.gkHold = null; b.x = k.x + k.fx * 0.5; b.z = k.z + k.fz * 0.5; b.y = 0.9; b.vx = k.fx * 5; b.vz = k.fz * 5; b.vy = 0; b.spin = 0; g.lastTouch = { team: k.team, id: k.id }; g.kick.touched = true; g.kick.dest = null; } // v172: cade anche il portiere e perde il pallone: e' di chi arriva prima
  for (const p of active(g)) { if (p.tw || p.hurt > 0) continue; p.state = 'down'; p.st = p.id === kh ? 1.7 : 0.9 + rnd() * 0.5; p.vx *= 0.4; p.vz *= 0.4; p.afterDive = false; }
  if (g.fref) g.fref.down = 1.3; g.dribbler = null; g.hold.on = false; g.passTo = null; const b = g.ball; b.vy = Math.max(b.vy, 3.2); b.vx += (rnd() - 0.5) * 4; b.vz += (rnd() - 0.5) * 4;
}
// ---------- v81: pozzanghere (bagnato, fangoso) e chiazze di lava che crescono durante la partita ----------
function makePools(g) {
  const t = g.cfg.pitchType, n = t === 'FANGOSO' ? 11 : t === 'BAGNATO' ? 7 : t === 'HAPPY' ? 10 : 0; // v172: sull'Apocalisse si parte puliti: le chiazze le aprono i meteoriti
  g.pools = [];
  for (let i = 0; i < n; i++) {
    const rMax = (t === 'LAVA' ? 2.2 : 1.6) + rnd() * (t === 'LAVA' ? 2.6 : 2.2);
    g.pools.push({ x: (rnd() - 0.5) * (W - 6), z: (rnd() - 0.5) * (L - 14), rMax, r: rMax * (t === 'LAVA' ? 0.25 : 0.55), ax: 0.6 + rnd() * 0.5, rot: rnd() * Math.PI, lava: t === 'LAVA', beer: t === 'HAPPY', seed: Math.floor(rnd() * 1e6) });
  }
}
function growPools(g, dt) {
  if (!g.pools) return;
  const total = 2 * g.cfg.halfSeconds;
  for (const p of g.pools) { if (p.t != null) continue; const k = p.lava ? 1.6 : 1; p.r = Math.min(p.rMax, p.r + p.rMax * k * dt / total); } // crescono piano fino alla fine della partita
}
// v172: meteoriti: dove cadono si apre una chiazza di lava che dopo 40 secondi si raffredda e sparisce; chi ci passa si brucia i piedi e saltella
const LAVA_T = 40;
function addLava(g, x, z, rMax) { g.pools.push({ x, z, rMax, r: 0.2, ax: 0.7 + rnd() * 0.3, rot: rnd() * Math.PI, lava: true, seed: Math.floor(rnd() * 1e6), t: 0 }); }
function stepLava(g, dt) {
  const M = g.mt || (g.mt = { next: 3, list: [] }), run = g.mode === 'play' || g.mode === 'restart';
  if (run) {
    if ((M.next -= dt) <= 0) { M.next = 3.5 + rnd() * 3.5; let x = 0, z = 0; for (let i = 0; i < 8; i++) { x = (rnd() - 0.5) * (W - 7); z = (rnd() - 0.5) * (L - 8); if (!(Math.abs(x) < 7 && Math.abs(z) > HL - 8) && !g.pools.some(p => Math.hypot(p.x - x, p.z - z) < 6)) break; } M.list.push({ x, z, in: 1.8 }); g.events.push({ type: 'meteorS', x, z, T: 1.8 }); }
    for (const m of M.list) if ((m.in -= dt) <= 0) addLava(g, m.x, m.z, 1.4 + rnd() * 1.4);
    M.list = M.list.filter(m => m.in > 0);
    for (const p of g.pools) if (p.t != null) { p.t += dt; const a = Math.min(1, p.t / 1.1), c = Math.min(1, Math.max(0, (LAVA_T - p.t) / 6)); p.r = Math.max(0.01, p.rMax * (1 - (1 - a) * (1 - a)) * c); }
    g.pools = g.pools.filter(p => !(p.t >= LAVA_T));
  }
  const now = g.time || 0, burn = (o, on) => { if (o.tw) { o.burn = 0; return; } if (on) { if (!(o.burn > 0)) g.events.push({ type: 'burn', x: o.x, z: o.z, id: o.id }); o.burn = 1.1; } if (o.burn > 0) { o.burn -= dt; o.ty = o.burn > 0 ? Math.abs(Math.sin(now * 13 + (o.id || 0))) * 0.42 * Math.min(1, o.burn / 0.35) : 0; } };
  for (const p of g.players) { if (p.off) continue; if (p.state !== 'run') { if (p.burn > 0) { p.burn = 0; if (!p.tw) p.ty = 0; } continue; } burn(p, run && !!poolAt(g, p.x, p.z)); }
  if (g.fref) burn(g.fref, run && !!poolAt(g, g.fref.x, g.fref.z));
  if (g.bHot > 0) g.bHot -= dt; if (g.ball.y < 0.35 && run && !g.gkHold && poolAt(g, g.ball.x, g.ball.z)) g.bHot = 2.5;
}
function poolAt(g, x, z) {
  if (!g.pools) return null;
  for (const p of g.pools) { const dx = x - p.x, dz = z - p.z, c = Math.cos(p.rot), s2 = Math.sin(p.rot), u = dx * c + dz * s2, v = (-dx * s2 + dz * c) / p.ax; if (u * u + v * v < p.r * p.r) return p; }
  return null;
}
// ---------- v117: allenamento: prove di punizioni e rigori, sfide 3 contro 3 piu' il portiere ----------
// kind: 'fk' punizioni, 'pk' tira rigori, 'pkd' para rigori, 'atk1'/'atk2' sfida in attacco (facile/difficile), 'def1'/'def2' sfida in difesa
const TRAIN = { atk1: { time: 120, goals: 2 }, atk2: { time: 120, goals: 4 }, def1: { time: 90 }, def2: { time: 150 } };
function setupTraining(g, kind) {
  const T = g.train = { kind, n: 0, goals: 0, conc: 0, clear: 0, saved: 0, left: (TRAIN[kind] || {}).time || 0, done: null, pT: 0 };
  if (kind.startsWith('atk') || kind.startsWith('def')) { const atkTeam = kind.startsWith('atk') ? 0 : 1, defTeam = 1 - atkTeam;
    const pick = (t, roles, n) => g.players.filter(p => p.team === t && p.role !== 'GK' && !p.off).sort((a, b) => roles.indexOf(a.role) - roles.indexOf(b.role) || (b.sk.sho + b.sk.spd) - (a.sk.sho + a.sk.spd)).slice(0, n);
    const keep = new Set([...pick(atkTeam, ['FW', 'MF', 'DF'], 3), ...pick(defTeam, ['DF', 'MF', 'FW'], 3)].map(p => p.id));
    for (const p of g.players) if (p.role !== 'GK' && !keep.has(p.id)) { p.off = true; p.c5out = true; }
    if (kind === 'atk2' || kind === 'def2') g.teams[1].level = 'BUONI'; }
  g.cfg.halfSeconds = 99999; trainNext(g);
}
function trainNext(g) {
  const T = g.train; T.pT = 0; g.gkHold = null; g.kick.touched = true; for (const q of g.players) q.mood = null; g.hero = null;
  if (T.kind === 'fk') { const og = oppGoalZ(g, 0), a = g.teams[0].attack; setFreeKick(g, 0, (rnd() - 0.5) * 34, og - a * (19 + rnd() * 12)); }
  else if (T.kind === 'ckl' || T.kind === 'ckr') { const end = Math.sign(oppGoalZ(g, 0)); setRestart(g, 'corner', 0, (T.kind === 'ckr' ? 1 : -1) * (HW - CKX()), end * (HL - CKZ())); } // v166: calci d'angolo da destra e da sinistra (si attacca verso l'alto)
  else if (T.kind === 'pk') setPenalty(g, 0);
  else if (T.kind === 'pkd') { g.cfg.pkGuide = true; setPenalty(g, 1); } /* v125: para i rigori: il portiere lo muovi solo tu, anche con l'opzione 'come SWOS' */
  else { const at = T.kind.startsWith('atk') ? 0 : 1, a = g.teams[at].attack, og = oppGoalZ(g, at), att = active(g).filter(p => p.team === at && p.role !== 'GK'), def = active(g).filter(p => p.team !== at && p.role !== 'GK');
    att.forEach((p, i) => { p.x = (i - 1) * 9; p.z = og - a * (32 + (i === 1 ? 4 : 0)); p.vx = p.vz = 0; p.state = 'run'; });
    def.forEach((p, i) => { p.x = (i - 1) * 7; p.z = og - a * 17; p.vx = p.vz = 0; p.state = 'run'; });
    for (const k of g.players) if (k.role === 'GK') { k.x = 0; k.z = oppGoalZ(g, 1 - k.team) - g.teams[k.team].attack * -0 + (k.team === at ? -a * 40 : 0); }
    const gkD = active(g).find(p => p.team !== at && p.role === 'GK'); if (gkD) { gkD.x = 0; gkD.z = og - a * 0.8; }
    att.forEach(p => { p.fx = 0; p.fz = a; }); def.forEach(p => { p.fx = 0; p.fz = -a; }); /* v126: chi attacca guarda la porta avversaria, chi difende guarda lui */
    const c = att[1] || att[0]; const b = g.ball; b.x = c.x; b.z = c.z + a * 0.4; b.y = 0; b.vx = b.vy = b.vz = 0; b.spin = 0; g.dribbler = c.id; /* v126: palla tra i piedi */
    g.mode = 'play'; g.modeT = 0; g.restart = null; g.lastTouch = { team: at, id: c.id }; if (at === 0) g.controlled = c.id; }
  if (g.restart) g.restart.train = true;
  T.n++;
}
function trainTick(g, dt) {
  const T = g.train; if (T.done) return;
  const ck = T.kind === 'ckl' || T.kind === 'ckr', sp = ck || T.kind === 'fk' || T.kind === 'pk' || T.kind === 'pkd', chal = !sp;
  if (chal && g.mode === 'play') { T.left -= dt; if (T.left <= 0) { T.left = 0; T.done = { win: T.kind.startsWith('def') ? T.clear > T.conc : T.goals >= (TRAIN[T.kind].goals || 0), tie: T.kind.startsWith('def') && T.clear === T.conc }; /* v127: la sfida in difesa la vince chi ha piu' punti */ g.events.push({ type: 'trainEnd', win: T.done.win }); return; } }
  if (g.mode === 'play') T.pT += dt;
  if (chal && g.mode === 'restart' && g.restart && g.restart.type === 'penalty' && !g.restart.train && !T.penDone) { /* v124: rigore concesso nella sfida: vale come gol di chi attacca */
    T.penDone = true; const at = g.restart.team; if (at === 0) T.goals++; else T.conc++; g.events.push({ type: 'trainPen', team: at });
    if (T.kind.startsWith('atk') && T.goals >= TRAIN[T.kind].goals) { T.done = { win: true }; g.events.push({ type: 'trainEnd', win: true }); return; }
  }
  if (chal && g.mode === 'play' && !T.stopAt) { const at = T.kind.startsWith('atk') ? 0 : 1; if (g.ball.z * g.teams[at].attack < 0) { T.stopAt = T.pT + 0.3; if (g.lastTouch && g.lastTouch.team !== at) { T.clear++; T.pt = true; g.events.push({ type: 'trainClear', mine: at === 1 }); } } }
  if (chal && g.mode === 'play' && !T.pt && g.gkHold && g.players[g.gkHold.id].team !== (T.kind.startsWith('atk') ? 0 : 1)) { T.pt = true; T.clear++; g.events.push({ type: 'trainClear', mine: T.kind.startsWith('def'), gk: true }); } // v127: presa del portiere: punto alla difesa
  /* v126: in difesa, palla portata o rilanciata oltre la meta' campo dai tuoi: punto tuo */ /* v124: palla oltre la meta' campo: azione finita */
  if (sp && !ck && T.kind !== 'fk' && g.mode === 'play' && !T.stopAt && T.pT > 0.15 && g.lastTouch && g.players[g.lastTouch.id] && g.players[g.lastTouch.id].role === 'GK') { T.stopAt = T.pT + 1.4; T.touch = true; } /* v124: rigore parato o respinto: azione finita // v126: si lascia vedere la parata fino in fondo prima della dissolvenza */
  if (g.mode === 'goal' && !T.counted) { T.counted = true; const sc = g.lastGoalTeam ?? (g.score[0] + g.score[1] > (T.lastSum || 0) ? null : null);
    const s0 = g.score[0] - (T.s0 || 0), s1 = g.score[1] - (T.s1 || 0); T.s0 = g.score[0]; T.s1 = g.score[1];
    if (s0 > 0) T.goals++; if (s1 > 0) T.conc++;
    if (T.kind.startsWith('atk') && T.goals >= TRAIN[T.kind].goals) { T.done = { win: true }; g.events.push({ type: 'trainEnd', win: true }); return; }
  }
  const end = (g.mode === 'goal' && g.modeT > 2.2) || (g.mode === 'restart' && g.restart && g.modeT > 0.2 && !g.restart.train) || (g.mode === 'play' && (g.gkHold && !(sp && !ck && T.kind !== 'fk') && g.modeT > 0.8 || (sp && T.pT > 6) || (T.stopAt && T.pT >= T.stopAt)));
  if (end) { if (T.touch && !T.counted) T.saved++; T.counted = false; T.penDone = false; T.stopAt = 0; T.touch = T.pt = false; trainNext(g); }
}
function step(g, input, dtReal) {
  const dt = dtReal * g.cfg.gameSpeed;
  g.events = [];
  g.modeT += dt;
  if (g.train) trainTick(g, dt);
  if (g.mode === 'restart' && g.restart.fade && !g.restart.placed && g.modeT >= FADE.black) { placeRestart(g); g.outBall = null; }
  if (g.mode === 'restart' && g.restart.wk && !g.restart.placed && g.modeT >= (g.restart.waitT ?? 1.0)) { /* v103: senza cambio d'inquadratura si guarda la palla rimbalzare 1 s; se la telecamera vola si parte subito */ g.restart.placed = true; g.outBall = null; } // v90b: prima si vede la palla uscire e rimbalzare
  if (g.outBall && g.mode === 'restart') moveOutBall(g, dt); else g.outBall = null;
  g.time = (g.time || 0) + dt;
  if (g.gkBeaten && (g.gkBeaten.t -= dt) <= 0) g.gkBeaten = null;
  if (g.subBoard) { g.subBoard.t += dt; if (g.subBoard.t > Math.max(4, g.subBoard.pairs.length * 1.6)) g.subBoard = null; }
  if (g.leavers && g.leavers.length) for (const L of g.leavers) {   // v61: chi esce cammina verso la panchina
    if (L.stage) continue;   // v70: aspetta il suo turno per il cinque
    const via = L.x > -HW + 1.2 && Math.abs(L.z) > 1.6 ? { x: -HW + 2.5, z: 0 } : L.x > -HW - 2.6 && L.x < -HW + 1.2 ? { x: -HW - 3, z: (L.z > 0 ? 1 : -1) * Math.max(1.7, Math.abs(L.z)) } : { x: L.tx, z: L.tz }; // v166: si gira attorno al quarto uomo (prima lo si attraversava)  // v106: prima al centro davanti al tunnel
    const dx = via.x - L.x, dz = via.z - L.z, d = Math.hypot(dx, dz) || 0.001;
    if (d < 0.2 && via.x === L.tx) { L.done = true; continue; }
    const v = Math.min(d / dt, L.style === 'angry' ? 5.2 : 4.2); L.x += dx / d * v * dt; L.z += dz / d * v * dt; L.fx = dx / d; L.fz = dz / d; L.anim += dt * 4.2 * 1.6;
  }
  if (g.leavers) g.leavers = g.leavers.filter(L => !L.done);
  if (g.subSeq) { const done = updateSubSeq(g, dt, input); g.modeT -= dt; g.time -= dt; if (!done) { g.prevFire = !!input.fire; return; } }
  if (g.mode === 'play') for (const p of g.players) if (p.enterTo) p.enterTo = null;
  let inp = { dx: input.dx || 0, dz: input.dz || 0, fire: !!input.fire }; if (g.solo) inp = soloInput(g, inp, dt);
  g.inp = inp;
  // v51: rigore contro di te: la leva destra/sinistra sceglie il lato del tuffo del portiere
  if ((g.cfg.pkGuide || g.so) && inp.dx && ((g.mode === 'restart' && g.restart && g.restart.type === 'penalty' && g.restart.team === 1) ||
      (g.mode === 'play' && ((g.kick && g.kick.penalty && g.kick.team === 1 && !g.kick.touched) || g.penLive)))) g.pkSide = Math.sign(inp.dx);

  if (g.so) { if (stepShootout(g, dt, inp)) { g.prevFire = inp.fire; return; } }
  if (g.cfg.pitchType === 'LAVA') { stepTornado(g, dt); stepQuake(g, dt); }
  if (!g.pools) makePools(g);
  if (g.mode === 'play' || g.mode === 'restart') growPools(g, dt);
  if (g.cfg.pitchType === 'LAVA') stepLava(g, dt);
  if ((g.mode === 'fulltime' || g.mode === 'halftime') && g.gkHold) { g.gkHold = null; } // v95: al fischio il portiere non 'tiene' piu' la palla (correva come se tenesse un bambino)
  if (g.mode === 'fulltime') {
    stepWhistleBall(g, dt);
    // v57: a fine partita prima si festeggia (o si piange), poi si esce
    if (g.modeT < (g.ftRing != null ? Math.max(FT_CELEB, g.ftRing + 3.5) : (g.winner != null || g.score[0] !== g.score[1] ? 12 : FT_CELEB))) { if (!g.ftMood) setMoods(g, g.winner != null ? g.winner : (g.score[0] === g.score[1] ? -1 : (g.score[0] > g.score[1] ? 0 : 1)), null);
      // v94: niente piu' secondi da fermi: chi vince esulta, chi perde (o col pareggio tutti) va subito verso il tunnel camminando
      for (const p of g.players) if (!p.off) { if (p.mood === 'cheer') { moodMove(g, p, dt, null); p.vx = p.dvx || 0; p.vz = p.dvz || 0; p.x += p.vx * dt; p.z += p.vz * dt; const v = Math.hypot(p.vx, p.vz); if (v > 0.3) { p.fx = p.vx / v; p.fz = p.vz / v; } p.anim = (p.anim || 0) + v * dt * 1.6; } else if (p.mood !== 'kneel' || g.modeT > 1.5) { if (p.mood === 'kneel') p.mood = 'sad'; walkTeams(g, dt, q => q === p ? tunnelWay(q) : null); } } }
    else { for (const p of g.players) if (p.mood === 'kneel') p.mood = 'sad'; if (!g.ftIn && g.modeT < 30) { if (!walkTeams(g, dt, tunnelWay) || active(g).every(p => p.x < TUNNEL_IN.deep + 1.5)) { g.ftIn = true; g.events.push({ type: 'allIn', final: true }); } } } // v70 (v94: finche' sono tutti dentro): escono continuando a festeggiare o a testa bassa
    g.prevFire = inp.fire; return;
  }
  if (g.mode === 'halftime') { stepWhistleBall(g, dt); stepFieldRef(g, dt); }
  if (g.mode === 'halftime') {
    // v51: come in SWOS: al fischio le squadre escono verso il tunnel, poi rientrano a campi invertiti
    // v90b: si esce finche' tutti sono dentro il sottopassaggio (max 12 s) e si rientra finche' tutti sono al loro posto: niente scatti
    if (!g.reentry && !g.htIn && g.modeT < 20) { if (!walkTeams(g, dt, tunnelWay) || active(g).every(p => p.x < TUNNEL_IN.deep + 1.5)) { g.htIn = true; g.events.push({ type: 'allIn' }); } }
    else if (!g.reentry) {
      g.htIn = false;
      g.half++; g.clock = 0;
      for (const t of g.teams) t.attack = -t.attack;
      setKickoff(g, (g.half - 1) % 2);
      if (!g.restart.placed) placeRestart(g);
      g.restart.fade = false; g.restart.placed = true;
      g.reentry = {};
      for (const p of g.players) { g.reentry[p.id] = { x: p.x, z: p.z }; if (!p.off) { p.x = TUNNEL_IN.x - 4 - (p.id % 11) * 0.9; p.z = ((p.id % 3) - 1) * 0.7; } } // v90: escono dal sottopassaggio in fila
      g.mode = 'halftime'; g.modeT = 0; g.htBack = true; g.ball.x = 0; g.ball.z = 0; g.wball = null; g.bref = null;
      g.events.push({ type: 'secondhalf' }); if (g.fref) Object.assign(g.fref, { x: TUNNEL_IN.x - 1, z: 0, v: 0, inField: false }); /* v106: l'arbitro rientra dal tunnel con i giocatori */
      for (const q of g.players) { const e = q.en ?? 1; q.en = Math.min(1, e + Math.max(0.2, (1 - e) * 0.5)); } // v103: nell'intervallo si recupera meta' della fatica persa (almeno il 20%)
    } else if (g.modeT < 12 && walkTeams(g, dt, p => p.x < -HW + 1.5 && !p.inField ? { x: -HW + 2.5, z: ((p.id % 3) - 1) * 0.7 } : (p.inField = true, g.reentry[p.id]))) { /* v92: escono al centro, passano la linea laterale e solo dopo si distribuiscono (niente piu' sopra le panchine) */ }
    else {
      for (const p of g.players) if (g.reentry[p.id] && !p.off) { p.x = g.reentry[p.id].x; p.z = g.reentry[p.id].z; p.vx = p.vz = 0; }
      g.reentry = null; g.mode = 'restart'; g.modeT = 0; g.htBack = false; for (const p of g.players) p.inField = false;
      if (g.restart) g.restart.readyT = 0;
    }
    g.prevFire = inp.fire; return;
  }
  if (g.mode === 'goal' && g.modeT > CELEB_T) setKickoff(g, g.restart.team);
  if (g.mode === 'foul' && g.stretcher) { stepStretcher(g, dt); g.prevFire = inp.fire; return; }
  if (g.mode === 'foul' && g.modeT > 0.8) {
    if (g.pending.card) startReferee(g); else doPending(g);
  }
  if (g.mode === 'card') updateReferee(g, dt);
  stepFieldRef(g, dt);

  // v99: come in SWOS il tempo scorre solo con la palla in gioco: si ferma a ogni palla ferma (gol, rimesse, angoli, punizioni, rigori) e riparte quando si batte
  if (g.mode === 'play' && !g.so) {
    for (const q of g.players) if (!q.off) { const P = pst(g, q); P.t += dt; P.role = q.role; P.num = q.num; } // v110: minuti in campo
    g.clock += dt;
    // v30: recupero: allo scadere si annunciano i minuti in base al tempo perso nel tempo appena giocato
    if (g.cfg.stoppage && g.clock >= halfSec(g) && g.extra == null) {
      const ps = g.periodStart || { goals: 0, cards: 0, fouls: 0 };
      const goals = g.score[0] + g.score[1] - ps.goals;
      const cards = g.stats[0].yellow + g.stats[1].yellow + g.stats[0].red + g.stats[1].red - ps.cards;
      const fouls = g.stats[0].fouls + g.stats[1].fouls - ps.fouls;
      // come nel calcio di oggi (su 45'): circa 1' di base, 45" per gol, 30" per cartellino, 10" per fallo
      const scale = g.cfg.periodMinutes / 45;
      const lost = (1 + goals * 0.75 + cards * 0.5 + fouls * 0.17) * scale + rnd() * 0.8 * scale;
      g.extra = Math.max(1, Math.min(Math.ceil(8 * scale), Math.round(lost)));
      g.events.push({ type: 'stoppage', minutes: g.extra, show: g.cfg.stoppageShow });
    }
    const endClock = halfSec(g) * (1 + (g.extra || 0) / perMin(g));
    if (g.clock >= endClock && g.mode === 'play') {
      g.extra = null;
      g.periodStart = { goals: g.score[0] + g.score[1], cards: g.stats[0].yellow + g.stats[1].yellow + g.stats[0].red + g.stats[1].red, fouls: g.stats[0].fouls + g.stats[1].fouls };
      const P = g.cfg.periods, draw = g.score[0] === g.score[1];
      const em = g.cfg.cup ? 'etpens' : (g.cfg.extraMode || 'none'), et = em === 'et' || em === 'etpens'; // v115: anche in amichevole supplementari e/o rigori
      if (g.half < P || (et && draw && g.half === P) || (et && g.half === P + 1)) { g.mode = 'halftime'; g.modeT = 0; startWhistleBall(g); g.events.push({ type: 'halftime', half: g.half, extra: g.half >= P }); }
      else if (draw && ((em === 'etpens' && g.half === P + 2) || (em === 'pens' && g.half === P))) startShootout(g);   // v76: coppa: pari anche dopo i supplementari -> rigori
      else { g.winner = draw ? -1 : (g.score[0] > g.score[1] ? 0 : 1); g.mode = 'fulltime'; g.modeT = 0; startWhistleBall(g); g.events.push({ type: 'fulltime' }); }
      g.prevFire = inp.fire; return;
    }
  }

  if (g.solo) { soloTrack(g); soloZone(g, dt); } // v132, v140
  computeAerial(g);
  selectControlled(g);
  updateSupport(g);
  humanControl(g, inp, dt);
  const soFrozen = p => g.so && p.id !== g.so.taker && !(p.role === 'GK' && p.team !== g.so.turn); // v76: ai rigori finali si muovono solo chi tira e chi para
  if (g.so) for (const p of g.players) if (soFrozen(p)) { p.dvx = p.dvz = 0; p.vx = p.vz = 0; }
  for (const p of g.players) {
    if (p.off) continue;
    if (soFrozen(p)) continue;
    if (g.mode === 'goal') { celebrate(g, p, dt); continue; }   // v57: esultanza e tristezza dopo il gol
    if (p.team === 0 && p.id === g.controlled) continue;
    if (p.role === 'GK') aiKeeper(g, p, dt); else aiPlayer(g, p, dt);
  }
  movePlayers(g, dt);
  if (g.solo) soloFeet(g);
  ballTouches(g);
  moveBall(g, inp, dt);
  if (g.mode === 'play' && g.lastTouch.team >= 0) g.stats[g.lastTouch.team].poss += dt;
  if (g.mode === 'play') checkBallOut(g);
  g.prevFire = inp.fire;
}

// v85: il "secondo uomo" di SWOS (UpdatePlayerBeingPassedTo, passToPlayerPtr): per OGNI squadra, a palla in gioco,
// il secondo piu' vicino al pallone (escluso chi controlli e chi ha appena calciato) gli va incontro da solo.
// Regola di SWOS: se chi controlli e' entro ~7,5 m dalla palla e piu' vicino di lui, e anche lui e' entro ~7,5 m,
// si ferma (resta li' pronto per il passaggio); altrimenti corre verso la palla.
const SUPPORT_R = 7.5;
function updateSupport(g) {
  g.support = g.support || [null, null];
  for (const team of [0, 1]) {
    g.support[team] = null;
    if (g.mode !== 'play' || g.gkHold || g.so) continue;
    if (g.passTo && g.players[g.passTo.id].team === team && g.lastTouch.team === team) continue; // c'e' gia' il ricevitore del passaggio
    const ctl = team === 0 && !g.solo ? g.players[g.controlled] : chaserOf(g, team);
    const kicker = g.kick && g.kick.t < 1 && g.kick.team === team ? g.kick.by : -1;   // SWOS: chi ha calciato e' escluso per 1 s
    let best = null, bd = 1e9;
    for (const p of active(g)) {
      if (p.team !== team || p.role === 'GK' || p.state !== 'run' || p.off) continue;
      if ((ctl && p.id === ctl.id) || p.id === kicker || (g.solo && p.id === g.solo.id)) continue;
      const d = dist2(p, g.ball); if (d < bd) { bd = d; best = p; }
    }
    if (best) g.support[team] = best.id;
  }
}
function supportMove(g, p) {
  const b = g.ball, team = p.team;
  const ctl = team === 0 && !g.solo ? g.players[g.controlled] : chaserOf(g, team);
  const dP = dist2(p, b), dC = ctl ? dist2(ctl, b) : 1e9;
  if (dC <= SUPPORT_R && dC <= dP && dP <= SUPPORT_R) {   // vicino al compagno con la palla: si ferma e guarda il pallone
    p.dvx = p.dvz = 0; const n = norm(b.x - p.x, b.z - p.z); if (n.x || n.z) { p.fx = n.x; p.fz = n.z; }
    return;
  }
  goTo(g, p, b.x + b.vx * 0.1, b.z + b.vz * 0.1 * g.cfg.vScale, 1);
  aiTryHeader(g, p);
}
function selectControlled(g) {
  if (g.solo) { g.controlled = g.solo.id; return; } // v131: carriera: comandi sempre e solo il tuo giocatore
  if (g.mode === 'restart' && g.restart.team === 0) { g.controlled = g.restart.taker; return; }
  if (g.gkHold) { const k = g.players[g.gkHold.id]; if (k.team === 0) { g.controlled = k.id; return; } }
  if (g.hold.on || g.mode === 'foul' || g.mode === 'card') return;
  const b = g.ball;
  // v87: come in SWOS, finche' hai la palla al piede il controllo resta a te (prima, in curva, passava a un compagno)
  if (g.mode === 'play' && g.dribbler === g.controlled && dist2(g.players[g.controlled], b) < 2.5) return;
  // v35: passaggio in viaggio: il controllo resta sul compagno scelto alla battuta, il ricevitore diventa tuo quando tocca palla
  const pt = g.passTo;
  if (pt && pt.ctl != null) {
    const moving = Math.hypot(b.vx, b.vz) > 3;
    if (g.mode === 'play' && g.lastTouch.team === 0 && g.lastTouch.id === pt.from && moving && !g.players[pt.ctl].off) { g.controlled = pt.ctl; return; }
    pt.ctl = null;
    if (g.lastTouch.id === pt.id) { g.controlled = pt.id; return; }
  }
  const px = b.x + b.vx * 0.25, pz = b.z + b.vz * 0.25 * g.cfg.vScale;
  // v43: retropassaggio o palla al piede del tuo portiere: lo controlli tu, come un giocatore normale
  const gk = active(g).find(p => p.team === 0 && p.role === 'GK');
  if (gk && g.mode === 'play' && b.y < 1.2 && g.lastTouch.team === 0) {
    const a0 = g.teams[0].attack, z0 = ownGoalZ(g, 0);
    const inBox = Math.abs(b.x) < PITCH.boxW / 2 && (b.z - z0) * a0 < PITCH.boxD;
    if (inBox) {
      const dk = Math.hypot(gk.x - px, gk.z - pz);
      let other = 1e9; for (const p of active(g)) if (p.team === 0 && p.role !== 'GK') other = Math.min(other, Math.hypot(p.x - px, p.z - pz));
      if (g.lastTouch.id === gk.id && dist2(gk, b) < 1.5) { g.controlled = gk.id; return; } // v45: prima ci va da solo
    }
  }
  let best = null, bd = 1e9;
  for (const p of active(g)) {
    if (p.team !== 0 || p.role === 'GK') continue;
    const d = Math.hypot(p.x - px, p.z - pz);
    if (d < bd) { bd = d; best = p; }
  }
  const cur = g.players[g.controlled];
  const curD = (cur.role === 'GK' || cur.off) ? 1e9 : Math.hypot(cur.x - px, cur.z - pz);
  if (best && (cur.role === 'GK' || cur.off || bd < curD - 1.5)) g.controlled = best.id;
}

function humanControl(g, inp, dt) {
  const p = g.players[g.controlled];
  if (g.solo && soloControl(g, p, inp, dt)) return; // v131
  const oldF = { x: p.fx, z: p.fz }; // direzione prima della leva: serve per la rovesciata (leva indietro)
  const b = g.ball, c = g.cfg;
  const pressed = inp.fire && !g.prevFire;
  const released = !inp.fire && g.prevFire;
  const hasDir = inp.dx !== 0 || inp.dz !== 0;
  const inRestart = g.mode === 'restart' && g.restart.taker === p.id;
  g.hFireT = pressed && hasDir ? 0.2 : Math.max(0, (g.hFireT || 0) - dt);   // v86: i tuoi compagni colpiscono di testa solo col tuo fuoco
  let holding = g.gkHold && g.gkHold.id === p.id;
  if (holding) { g.gkHold.t += dt; if (dropBall(g, p)) holding = false; } // v30: tempo massimo con la palla in mano

  if (g.mode === 'goal' || g.mode === 'foul' || g.mode === 'card') { p.dvx = p.dvz = 0; return; }

  if (inRestart && approachTaker(g, p, dt)) { g.prevFireBlock = true; return; }
  // v90b: sui calci piazzati del computer (non il calcio d'inizio) il tuo giocatore si piazza da solo: comandi solo dopo il tiro
  if (g.mode === 'restart' && g.restart.team !== p.team && g.restart.type !== 'kickoff' && !holding) {
    const t0 = p.rt || tacticalPos(g, p); goTo(g, p, t0.x, t0.z, 1.0); return;
  }
  if (inRestart || holding) {
    p.dvx = p.dvz = 0;
    if (hasDir) {
      let ok = true;
      if (inRestart) {
        const t = g.restart.type, a = g.teams[p.team].attack;
        // direzioni assurde bloccate, come in SWOS
        if ((t === 'throw' || t === 'corner') && inp.dx * Math.sign(b.x) > 0.1) ok = false;          // fuori dal campo v166: 0,1 e non 0: con la leva dritta restava un'inezia di errore e da destra la direzione veniva ignorata
        if (t === 'corner' && inp.dz * Math.sign(b.z) > 0.1) ok = false;
        if (t === 'goalkick' && inp.dz * a < 0) ok = false;                                       // verso la propria porta
        if (t === 'throw' && !inp.dx && !inp.dz) ok = false;
      }
      if (holding && inp.dz * g.teams[p.team].attack < -0.1) ok = false; // v46: come in SWOS il portiere con la palla non si gira verso la sua porta
      if (ok) { p.fx = inp.dx; p.fz = inp.dz; }
    }
    if (inRestart) { const off = g.restart.type === 'throw' && !C5 ? 0.25 : 0.55; p.x = b.x - p.fx * off; p.z = b.z - p.fz * off; }
  } else if (p.state === 'run' || p.state === 'header') {
    const sp = speedOf(g, p);
    p.dvx = inp.dx * sp; p.dvz = inp.dz * sp;
    if (hasDir) { p.fx = inp.dx; p.fz = inp.dz; }
    // v42: sulle rimesse degli avversari, come in SWOS: fermo al calcio d'inizio, fuori dall'area sulla rimessa dal fondo,
    // a distanza regolamentare dal pallone su punizioni, angoli e rimesse laterali
    if (g.mode === 'restart' && g.restart.team !== p.team) {
      const t = g.restart.type;
      if (t === 'kickoff') { p.dvx = p.dvz = 0; }
      else {
        const nx = p.x + p.dvx * 0.1, nz = p.z + p.dvz * 0.1 * c.vScale;
        let bad = false;
        if (t === 'goalkick') {
          const end = Math.sign(b.z) || 1;
          const inB = (x, z) => Math.abs(x) < PITCH.boxW / 2 + 0.5 && z * end > HL - PITCH.boxD - 0.5;
          bad = inB(nx, nz) && !inB(p.x, p.z) || (inB(nx, nz) && Math.abs(nz) > Math.abs(p.z));
        } else {
          const minD = t === 'throw' ? 2 : 9.15;
          const dn = Math.hypot(nx - b.x, nz - b.z), d0 = Math.hypot(p.x - b.x, p.z - b.z);
          bad = dn < minD && dn < d0;
        }
        if (bad) { p.dvx = p.dvz = 0; }
      }
    }
  }

  if (pressed && p.state === 'run') {
    const d = dist2(p, b);
    if (inRestart) { if (sinceReady(g) > 0.25 && !g.players.some(q => q.subRun)) g.hold = { on: true, t: 0 }; } // v117: si batte solo quando chi e' appena entrato e' al suo posto
    else if (holding) g.hold = { on: true, t: 0 };
    else if (g.mode === 'play' && b.y >= 9 * SW_Z && d <= 6.6) {
      // v86 (SWOS §8.3-F): palla sopra le 8 unita' (~2 m) ed entro 49 unita' (~6,5 m): col fuoco e una direzione e' un tuffo di testa
      const back = hasDir && (inp.dx * oldF.x + inp.dz * oldF.z) < -0.5;
      if (c.bicycle && back && d < 2.3 && b.y < 2.7) doBicycle(g, p, { x: inp.dx, z: inp.dz }); // v52: finestra un po' piu' larga
      else if (hasDir) startHeader(g, p, { x: inp.dx, z: inp.dz }, true);
      else if (d < 1.2) startHeader(g, p, oldF, false);        // leva al centro e palla addosso: colpo di testa da fermo
    }
    else if (d < 2.4 && b.y < 1.0) g.hold = { on: true, t: 0, dir: { x: p.fx, z: p.fz }, play: true, kicked: false };
    else if (g.mode === 'play') {
      // v85 (SWOS): la scivolata parte solo con la palla tra 1,1 e 6,5 m; se il secondo uomo e' piu' vicino al pallone
      // (e a tiro) e la palla e' bassa, scivola anche lui da solo, verso il pallone
      // v86 (SWOS §8.3-E e §8.9): scivola UNO solo, il piu' vicino alla palla; serve una direzione;
      // il secondo uomo scivola solo se la palla l'hanno toccata gli avversari (mai mentre stai per passare)
      const sId = g.support && g.support[0], s = sId != null ? g.players[sId] : null;
      let sDid = false;
      if (s && hasDir && s.state === 'run' && b.y < 1.8 && g.lastTouch.team === 1) {
        const ds = dist2(s, b);
        if (ds > 1.1 && ds <= 6.5 && ds < d && s.slideCool <= 0) { startSlide(g, s, norm(b.x - s.x, b.z - s.z)); s.slideHold = 0; sDid = true; }
      }
      if (!sDid && hasDir && d <= 6.5 && b.y < 1.8) { startSlide(g, p, { x: p.fx, z: p.fz }); p.slideHold = 0; }
    }
  }
  // scivolata: piu' tieni premuto, piu' lontano va la palla
  if (p.state === 'slide' && inp.fire && p.slideHold !== undefined) p.slideHold += dt;
  // colpo di testa: tenere premuto da' piu' forza
  if ((p.state === 'jhead' || p.state === 'dhead') && inp.fire) p.headHold = (p.headHold || 0) + dt;
  const near = () => dist2(p, b) < 1.4 && b.y < 1.0 && g.mode === 'play';
  // passaggio o tiro "prenotato": premuto un attimo prima che arrivi la palla (tiro di prima)
  if (g.tapPend) {
    g.tapPend.t -= dt;
    if (g.tapPend.id !== p.id || g.tapPend.t <= 0) g.tapPend = null;
    else if (near()) { const tp = g.tapPend; g.tapPend = null; doKick(g, p, tp.kind, 0, tp.dir, true); if (tp.kind === 'shot') g.kick.charge = inp.fire; }
  }
  if (g.hold.on && g.hold.play) {
    g.hold.t += dt;
    if (!g.hold.kicked && g.hold.t >= c.tapTime) {
      // oltre il colpetto: il tiro parte subito, dritto davanti; finche' tieni premuto si rinforza
      // v87: come in SWOS la direzione e' quella della leva nel momento in cui parte il tiro (non quando premi):
      // premi dritto e giri in diagonale, il tiro va in diagonale
      if (near()) { doKick(g, p, 'shot', 0, hasDir ? { x: inp.dx, z: inp.dz } : g.hold.dir, true); g.kick.charge = true; g.hold.kicked = true; }
    }
    if (released) {
      g.hold.on = false;
      if (!g.hold.kicked) {
        const kind = g.hold.t < c.tapTime ? 'pass' : 'shot';
        const kd = hasDir ? { x: inp.dx, z: inp.dz } : g.hold.dir;
        if (near()) { doKick(g, p, kind, 0, kd, true); }
        else g.tapPend = { kind, dir: kd, t: 0.35, id: p.id };
      }
    }
  } else if (g.hold.on) {
    g.hold.t += dt;
    // v39: come in SWOS anche palle ferme e rinvio dalle mani partono mentre tieni premuto (dopo il colpetto):
    // la leva mossa dopo diventa effetto (palombella dal fondo), non mira
    const rtype = inRestart ? g.restart.type : null;
    if (!g.hold.kicked && g.hold.t >= c.tapTime && ((inRestart && (rtype !== 'throw' || C5) && rtype !== 'penalty') || holding)) { /* v122: calcio a 5: rimessa con i piedi, tenendo premuto parte alzata come una punizione */
      g.hold.kicked = true;
      const dir = { x: p.fx, z: p.fz };
      if (holding) { g.gkHold = null; b.y = 0.8; doKick(g, p, 'punt', 0, dir, true); }
      else { doKick(g, p, 'shot', 0, rtype === 'corner' ? cornerBend(g, dir) : g.restart && g.restart.libero ? liberoDir(g, p, dir) : dir, true); afterRestartKick(g, rtype); }
      g.kick.charge = true;
    }
    if (released && g.hold.kicked) { g.hold.on = false; }
    else if (released) {
      g.hold.on = false;
      const tap = g.hold.t < c.tapTime;
      const power = clamp((g.hold.t - c.tapTime) / (c.maxHold - c.tapTime), 0, 1);
      const dir = { x: p.fx, z: p.fz };
      if (inRestart) {
        const type = g.restart.type;
        let kind = type === 'throw' && !C5 ? 'throw' : (tap ? 'pass' : 'shot');
        let kdir = dir;
        if (type === 'penalty') {
          kind = 'shot';
          // v42: rigore come in SWOS: la leva sceglie angolo sinistro, centro o destro, ma il tiro va sempre verso la porta
          const og = oppGoalZ(g, p.team), side = Math.abs(dir.x) > 0.3 ? Math.sign(dir.x) : 0;
          kdir = norm(side * (PITCH.goalW / 2 - 1.3) - b.x, (og - b.z) / c.vScale);
        }
        // v87: angolo come in SWOS: anche con la leva dritta verso la porta la palla entra di ~12 gradi verso il campo
        // e cade a 5-9 m dalla linea davanti alla porta (prima viaggiava radente la linea e finiva in mano al portiere)
        if (type === 'corner' && kind === 'shot') kdir = cornerBend(g, kdir);
        if (g.restart.libero && kind === 'shot') kdir = liberoDir(g, p, kdir); // v168
        doKick(g, p, kind, type === 'penalty' && tap ? 0.5 : power, kdir, true);
        if (type === 'penalty') g.kick.penalty = true;
        afterRestartKick(g, type);
      } else if (holding) {
        g.gkHold = null;
        if (tap) { b.y = 0.05; doKick(g, p, 'pass', 0, dir, true); } // v43: colpetto = passaggio rasoterra al compagno
        else { b.y = 0.8; doKick(g, p, 'punt', power, dir, true); }
      } else if (dist2(p, b) < 1.4 && b.y < 1.0) {
        doKick(g, p, tap ? 'pass' : 'shot', power, dir, true);
      }
    }
  }
}

// v27: il battitore raggiunge il pallone; finche' non e' arrivato la rimessa non si puo' battere
// tempi della dissolvenza (secondi dall'uscita del pallone): fermi, nero, scena pronta
const FADE = { start: 0.85, black: 1.15, hold: 1.3, end: 1.6, ready: 1.6 }; // v40: prima si vede la palla uscire // v29: un po' piu' lunga
// finche' la scena non e' pronta nessuno batte; prima della dissolvenza i giocatori rallentano e si fermano
function subWait(g, dt) { // v106: la ripresa aspetta che chi e' appena entrato sia arrivato al suo posto (al massimo 5 s)
  let w = false;
  for (const q of g.players) if (q.subRun) { const dx = q.rt ? q.rt.x - q.x : 0, dz = q.rt ? q.rt.z - q.z : 0, d = Math.hypot(dx, dz);
    if (!q.rt || g.mode !== 'restart' || g.modeT - q.subRunT > 6 || d < 1.5) { q.subRun = false; continue; }
    const v = Math.min(7, d * 3); q.x += dx / d * v * dt; q.z += dz / d * v * dt; q.fx = dx / d; q.fz = dz / d; q.vx = dx / d * v; q.vz = dz / d * v; q.anim = (q.anim || 0) + dt * v * 1.6; w = true; } // corre al suo posto
  return w;
}
function refWait(g) { // v108: calcio d'inizio solo con l'arbitro al suo posto (al massimo 5 s)
  const r = g.restart, R = g.fref; if (!r || r.type !== 'kickoff' || !R || g.so || g.mode !== 'restart' || g.modeT > 5) return false;
  return Math.hypot(12 - R.x, -g.teams[r.team].attack * 2.5 - R.z) > 1;
}
function approachTaker(g, p, dt) {
  const r = g.restart;
  if (r && subWait(g, dt)) { p.dvx *= 0.85; p.dvz *= 0.85; return true; }
  if (r && refWait(g)) { p.dvx *= 0.85; p.dvz *= 0.85; return true; } // v108: il calcio d'inizio aspetta l'arbitro al suo posto
  if (r && r.walk) { // v90: il portiere cammina fino al pallone (al massimo 4 s, poi si piazza)
    const d = Math.hypot(r.tx - p.x, r.tz - p.z);
    if (d < 0.65 || g.modeT > 4) /* v104: goTo si ferma a 0,6 m: prima si aspettavano sempre i 4 s */ { r.walk = false; r.readyT = g.modeT; p.x = r.tx; p.z = r.tz; p.fx = r.fx; p.fz = r.fz; p.vx = p.vz = p.dvx = p.dvz = 0; return false; }
    goTo(g, p, r.tx, r.tz, r.type === 'throw' ? 1 : 0.8); return true;
  }
  if (!r || !r.fade || g.modeT >= r.readyT) return false;
  p.dvx *= 0.85; p.dvz *= 0.85;
  return true;
}
function placeRestart(g) {
  const r = g.restart, b = g.ball;
  for (const p of active(g)) {
    if (p.id === r.taker) { p.x = r.tx; p.z = r.tz; p.fx = r.fx; p.fz = r.fz; }
    else if (p.hurt > 0 && p.state === 'down' && r.type !== 'penalty') { /* v36: l'infortunato resta dove e' caduto (v51: sul rigore esce dall'area) */ }
    else if (p.rt) { p.x = p.rt.x; p.z = p.rt.z; const f = p.wallF || norm(b.x - p.x, b.z - p.z); p.fx = f.x; p.fz = f.z; }
    p.vx = p.vz = p.dvx = p.dvz = 0; if (p.state !== 'down') p.state = 'run';
  }
  r.placed = true;
}
const sinceReady = g => g.restart ? g.modeT - g.restart.readyT : 0;


// v87: angolo come in SWOS: anche con la leva dritta verso la porta la palla entra verso il campo
// e cade a 5-9 m dalla linea davanti alla porta (prima viaggiava radente la linea e finiva in mano al portiere)
function liberoDir(g, p, dir) { const og = oppGoalZ(g, p.team), side = Math.abs(dir.x) > 0.3 ? Math.sign(dir.x) : 0; return norm(side * (PITCH.goalW / 2 - 0.35) - g.ball.x, (og - g.ball.z) / g.cfg.vScale); } // v168: tiro libero: come sul rigore la leva sceglie l'angolo
const CKX = () => C5 ? 0.3 : 0.65, CKZ = () => C5 ? 0.3 : 0.8; // v170: pallone nella lunetta come in SWOS (prima 30 cm dalle righe: gli effetti bassi uscivano subito)
function cornerBend(g, kdir) {
  // v166: come in SWOS (tabelle del calcio d'angolo): leva lungo la porta = 8,5 gradi verso il campo, leva in diagonale = 17-19 gradi (prima 57), leva lungo la linea laterale = 14 gradi verso il centro
  const sx = -Math.sign(g.ball.x) || 1, sz = -Math.sign(g.ball.z) || 1, ax = Math.abs(kdir.x), az = Math.abs(kdir.z);
  if (C5) return az > ax * 2.4 ? norm(sx * 250, sz * 1000) : ax > az * 2.4 ? norm(sx * 1000, sz * 150) : norm(sx * 1000, sz * (sx > 0 && sz > 0 ? 300 : 350));
  // v170: pendenze misurate facendo battere al motore originale tutte le combinazioni (arrotonda gli angoli: 6 gradi e non 8,5 lungo la porta)
  const i = (sz > 0 ? 0 : 2) + (sx > 0 ? 0 : 1);
  if (az > ax * 2.4) return norm(sx * [0.1835, 0.196, 0.181, 0.194][i], sz);
  if (ax > az * 2.4) return norm(sx, sz * [0.108, 0.107, 0.118, 0.117][i]);
  return norm(sx, sz * [0.237, 0.27, 0.29, 0.287][i]);
}
// v170: effetto del computer come in SWOS (§16.6): meta' delle volte, a ogni aggiornamento, la leva sta sul tiro; appena si sposta il lato resta quello
function aiLever(k) {
  const a = k.ai, on = a.spin && k.spinT >= a.u0;
  return on ? (k.d8 + a.spin * (a.str + 1) + 8) & 7 : a.str === 1 ? -1 : k.d8;
}
const aiU0 = () => { let u = 0; while (u < 9 && rnd() < 0.5) u++; return u; };
function aiSpin(g, d8, spin, str, u0) { g.kick.ai = { spin, str, u0 }; g.kick.d8 = d8; g.kick.spinT = 0; g.kick.spinAcc = 0; }
// direzione di partenza perche' il pallone, curvando, arrivi nel punto voluto
function curveAim(g, tx, tz, spin, u0, speed) {
  const vs = g.cfg.vScale, X = tx - g.ball.x, Z = (tz - g.ball.z) / vs, D = Math.hypot(X, Z), a0 = Math.atan2(Z, X), d8 = dir8(X / D, Z / D);
  const i = d8 * 4 + (((d8 - (d8 + spin)) & 7) < 4 ? 0 : 2), m = SW_U * g.cfg.curve / 24; let a = a0;
  for (let n = 0; n < 6; n++) {
    let x = 0, z = 0, ex = Math.cos(a) * 1000 * SW_U, ez = Math.sin(a) * 1000 * SW_U;
    for (let u = 0; u < 60 && Math.hypot(x, z) < D; u++) {
      if (u < 10 && u >= u0) { ex += SW_KICK_SPIN[i] * SW_SPIN_MULT[u] * m; ez += SW_KICK_SPIN[i + 1] * SW_SPIN_MULT[u] * m; }
      const h = Math.hypot(ex - x, ez - z), st = Math.min(speed * 0.04, D); x += (ex - x) / h * st; z += (ez - z) / h * st;
    }
    let e = Math.atan2(z, x) - a0; e = Math.atan2(Math.sin(e), Math.cos(e)); a -= e;
  }
  return { dir: { x: Math.cos(a), z: Math.sin(a) }, d8 };
}
function aiCross(g, p, tx, tz, speed, dir) {
  const spin = rnd() < 0.5 ? 0 : rnd() < 0.5 ? -1 : 1, u0 = spin ? aiU0() : 0, cv = spin ? curveAim(g, tx, tz, spin, u0, speed) : null;
  if (cv) { p.fx = cv.dir.x; p.fz = cv.dir.z; }
  doKick(g, p, 'cross', speed, cv ? cv.dir : dir, false);
  if (cv) aiSpin(g, cv.d8, spin, 0, u0);
}
function afterRestartKick(g, type) {
  g.mode = 'play'; g.restart = null;
  { const tk = g.players[g.lastTouch.id]; if (tk) tk.kickT = g.time || 0; }
  g.penLive = type === 'penalty';
  for (const p of g.players) { if (p.wall && type === 'freekick') p.wallT = g.time || 0; p.wall = false; }
  // v52: sul rigore niente piu' tuffo a caso al momento del tiro: il portiere reagisce alla palla come in SWOS
}

// ---------- intelligenza artificiale ----------
// ---------- v131 (LAB): prova della carriera: controlli un solo giocatore ----------
// g.solo = { id, w: peso nella squadra 0..1, call: secondi di chiamata attiva, nag: quanto hai insistito, press, back, mute }
function setSolo(g, id, w) { g.solo = { id, w, w0: w, call: 0, nag: 0, press: 0, pressId: -1, back: 0, mute: false, say: null, tIn: 0, tEx: 0, tOut: 0, nCrowd: 0, accIn: 0, accOut: 0, accCr: 0, grace: 0 }; g.controlled = id; }
const soloSay = (g, txt, t) => { g.solo.say = { txt, t0: g.time || 0 }; g.events.push({ type: 'soloCall', what: t }); };
// il fuoco senza palla: conta chi ha la palla, poi se il gesto serve davvero; altrimenti e' una chiamata (e il gesto non parte)
function soloInput(g, inp, dt) {
  const s = g.solo, p = g.players[s.id], b = g.ball, c = g.cfg;
  s.call = Math.max(0, s.call - dt); s.press = Math.max(0, s.press - dt); s.back = Math.max(0, s.back - dt); s.nag = Math.max(0, s.nag - dt * 0.22);
  if (g.lastTouch.team === 1) s.call = 0;
  if (!inp.fire) { s.mute = false; s.raw = false; return inp; }
  const edge = !s.raw; s.raw = true;
  if (s.mute) return { ...inp, fire: false };
  if (!edge || p.off) return inp;
  const mute = () => { s.mute = true; return { ...inp, fire: false }; };
  const callBall = () => { if (g.lastTouch.team !== 0 && g.mode === 'play') return; s.nag = Math.min(4, s.nag + 1); s.call = 2.2; const o = nearestOpponent(g, p); soloSay(g, o.d < 2.5 ? 'QUI!' : 'PASSA!', 'pass'); };
  if (g.gkHold && g.gkHold.id === p.id) return inp;
  if (g.mode === 'restart' && g.restart) { if (g.restart.taker === p.id || (p.role === 'GK' && pkManual(g))) return inp; if (g.restart.team === 0) callBall(); return mute(); }
  if (g.gkHold && g.players[g.gkHold.id].team === 0) { callBall(); return mute(); }
  if (g.mode !== 'play') return mute();
  if (p.state !== 'run') return inp;
  if (p.role === 'GK' && pkManual(g)) return inp;
  const out = gkOut(g, p); if (p.role === 'GK' && !out && g.lastTouch.team === 1) return soloKeeperFire(g, p, inp, callBall) ? { ...inp } : mute(); // v140: prima di tutto: anche con la palla a due passi il fuoco e' un gesto da portiere
  const d = dist2(p, b), lt = g.lastTouch, mate = lt.team === 0 && lt.id !== p.id ? g.players[lt.id] : null, bs = Math.hypot(b.vx, b.vz);
  const mateHas = mate && (g.dribbler === mate.id || (dist2(mate, b) < 2 && bs < 14)) && dist2(mate, b) < d;
  // dove sara' la palla rispetto a te nel prossimo mezzo secondo
  let md = d, mt = 0, my = b.y; for (let t = 0; t <= 0.55; t += 0.05) { const x = b.x + b.vx * t, z = b.z + b.vz * c.vScale * t, y = Math.max(0, b.y + (b.vy || 0) * t - c.gravity * t * t / 2), q = Math.hypot(x - p.x, z - p.z); if (q < md) { md = q; mt = t; my = y; } }
  if (mateHas) { if (p.role === 'GK' && !out) keeperCall(g, p, callBall); else callBall(); return mute(); }                                   // 1. palla a un compagno: la chiami
  if (d < 2.4 && b.y < 1.0) return inp;                                          // palla tua: comandi normali
  const hasDir = inp.dx || inp.dz, a = g.teams[0].attack;
  if ((p.role !== 'GK' || out) && b.y >= 1.4 && my >= 1.2 && my <= 3.4 && md < 2.8 && d <= 6.6) { // 2. palla alta in arrivo: colpo di testa verso la porta, o via dall'area
    const og = oppGoalZ(g, 0), own = Math.abs(p.z - ownGoalZ(g, 0)) < 30, dir = hasDir ? { x: inp.dx, z: inp.dz } : own ? norm(Math.sign(b.x || 1) * 0.6, a) : norm(-b.x * 0.8, (og - p.z) / c.vScale);
    startHeader(g, p, dir, true, norm(b.x + b.vx * mt - p.x, (b.z - p.z) / c.vScale + b.vz * mt)); return inp;
  }
  if (lt.team === 0 && md < 1.4 && my < 1.1 && bs > 3) { g.hold = { on: true, t: 0, dir: hasDir ? { x: inp.dx, z: inp.dz } : { x: p.fx, z: p.fz }, play: true, kicked: false }; g.prevFire = true; return inp; } // 3. passaggio in arrivo: tiro o passaggio di prima
  if (p.role === 'GK' && !out) return soloKeeperFire(g, p, inp, callBall) ? { ...inp } : mute();
  if (lt.team === 0 && (g.passTo && g.passTo.id !== p.id || !g.passTo) && bs > 4) { callBall(); return mute(); }
  // 4. palla agli avversari o vagante: scivolata solo se ci arrivi davvero
  if (b.y < 1.8 && d > 0.8 && p.slideCool <= 0) {
    for (let t = 0.04; t <= 0.52; t += 0.04) { const x = b.x + b.vx * t, z = b.z + b.vz * c.vScale * t, q = Math.hypot(x - p.x, z - p.z), run = c.slideSpeed * t - c.slideDecel * t * t / 2;
      if (q <= run + 1) { const n = norm(x - p.x, z - p.z); if (hasDir && (n.x * inp.dx + n.z * inp.dz) / (Math.hypot(inp.dx, inp.dz) || 1) < 0) break; /* v166: scivolata un po' piu' facile: da poco piu' lontano, basta non tenere la leva dalla parte opposta */ startSlide(g, p, n); p.slideHold = 0; return inp; } }
  }
  // 5. troppo lontano: niente gesto a vuoto; con la palla agli avversari chiedi il pressing a un compagno
  if (lt.team === 1) { const m = active(g).filter(q => q.team === 0 && q.role !== 'GK' && q.id !== p.id).sort((x, y) => dist2(x, b) - dist2(y, b))[1]; if (m) { s.press = 3; s.pressId = m.id; soloSay(g, 'PRESSA!', 'press'); } }
  else callBall();
  return mute();
}
function soloKeeperFire(g, k, inp, callBall) { // portiere: tuffo sul tiro, uscita sui piedi, altrimenti chiamata
  const b = g.ball, a = g.teams[0].attack, fB = (b.z - ownGoalZ(g, 0)) * a, sd = Math.abs(inp.dx) > 0.38 ? Math.sign(inp.dx) : 0;
  if (soloShot(g, k)) { g.solo.dq = { sd, t: 1.6 }; soloDive(g, k); return true; }
  if (feetRange(g, k)) { feetDive(g, k, inp); return true; }
  if (g.lastTouch.team === 0) { keeperCall(g, k, callBall); return false; }
  if (fB < 32) { g.solo.pre = { sd, t: 0.9 }; return false; }   // v140: premuto un attimo prima del tiro: vale lo stesso
  callBack(g); return false;
}
// v144: il portiere richiama dietro i quattro compagni piu' arretrati (prima solo chi era difensore di ruolo: a volte uno solo); se la palla del compagno e' vicina gli chiede il passaggio
function callBack(g) { const a = g.teams[0].attack; g.solo.back = 4; g.solo.backIds = active(g).filter(q => q.team === 0 && q.role !== 'GK').map(q => ({ id: q.id, d: tacticalPos(g, q).z * a })).sort((x, y) => x.d - y.d).slice(0, 4).map(q => q.id); soloSay(g, 'DIETRO!', 'back'); }
function keeperCall(g, k, callBall) { if (dist2(k, g.ball) < 25) callBall(); else callBack(g); }
// v140: tiro degli avversari diretto in porta: dove e quando arriva all'altezza del portiere
function soloShot(g, k) {
  const b = g.ball; if (g.mode !== 'play' || g.lastTouch.team !== 1 || g.gkHold || Math.hypot(b.vx, b.vz) < 8) return null;
  const by = g.players[g.lastTouch.id]; if (by && !by.off && dist2(by, b) < 1.6 && !(g.kick && g.kick.kind === 'shot' && g.kick.team === 1 && !g.kick.touched)) return null; // sta portando palla
  const a = g.teams[0].attack, fK = (k.z - ownGoalZ(g, 0)) * a, def = gkCross(g, k, Math.max(0.2, fK)), st = gkCross(g, k, 0);
  return def && !def.past && def.t < 1.4 && st && Math.abs(st.x) < PITCH.goalW / 2 + 0.9 && st.y < 4.6 ? def : null;
}
// v140: uscita sui piedi: avversario con la palla a terra a pochi metri, dentro l'area
function feetRange(g, k) {
  const b = g.ball, a = g.teams[0].attack, fB = (b.z - ownGoalZ(g, 0)) * a;
  return g.mode === 'play' && g.lastTouch.team === 1 && !g.gkHold && k.state === 'run' && k.slideCool <= 0 && b.y < 1.2 && dist2(k, b) < 5.2 && Math.abs(b.x) < PITCH.boxW / 2 && fB > -0.5 && fB < PITCH.boxD;
}
function feetDive(g, k, inp) {
  const b = g.ball, c = g.cfg, t = clamp(dist2(k, b) / 17, 0, 0.32); let n = norm(b.x + b.vx * t - k.x, b.z + b.vz * c.vScale * t - k.z);
  if ((inp.dx || inp.dz) && n.x * inp.dx + n.z * inp.dz > 0) n = norm(n.x + inp.dx * 0.45, n.z + inp.dz * 0.45); // la leva anticipa il dribbling
  k.state = 'dive'; k.feet = true; k.feetWon = false; k.diveTried = false; k.diveHit = true; k.diveC = false; k.diveHigh = false; k.afterDive = true; k.st = 0.34; k.slideCool = 1.2;
  k.vx = n.x * 23; k.vz = n.z * 23 / c.vScale; k.diveDir = Math.sign(n.x) || 1; k.fx = k.diveDir; k.fz = 0; k.dvx = k.dvz = 0;
  g.solo.dq = g.solo.pre = null; g.events.push({ type: 'dive', feet: true });
}
function soloFeet(g) { // contatto: palla (presa o respinta), oppure uomo (fallo), oppure si arriva tardi
  const k = g.players[g.solo.id]; if (!k.feet) return;
  if (k.state === 'down') { if (!k.feetWon) k.st = Math.max(k.st, 0.75); k.feet = false; return; }
  if (k.state !== 'dive' || g.mode !== 'play') { k.feet = false; return; }
  if (k.feetWon) return;
  const b = g.ball, a = g.teams[0].attack;
  if (dist2(k, b) < 1.25 && b.y < 1.1) {
    k.feetWon = true; passDone(g, 0); g.lastShot = null; g.dribbler = null; pst(g, k).sv++; if (g.kick) { g.kick.touched = true; g.kick.human = false; }
    if (rnd() < 0.55 + 0.4 * gkSkill(k)) { gkClaim(g, k); g.events.push({ type: 'save', catch: true, feet: true }); }
    else { const o = norm((Math.sign(b.x - k.x) || k.diveDir) * 0.9, a * 0.8), v = 11; b.vx = o.x * v; b.vz = o.z * v; b.vy = 1.5; g.lastTouch = { team: 0, id: k.id }; g.offCand = null; g.events.push({ type: 'save', catch: false, feet: true }); }
    return;
  }
  for (const o of active(g)) if (o.team === 1 && o.state === 'run' && dist2(o, k) < 0.85 && dist2(o, b) < 3) { o.state = 'down'; o.st = 1.0; g.events.push({ type: 'tackled' }); foul(g, k, o, false); k.feet = false; return; }
}
// il tuffo premuto un po' in anticipo aspetta il momento giusto; senza leva va dal lato dove passa la palla
const SOLO_DV = 14; // metri al secondo del tuffo, per calcolare quando staccare
function soloDive(g, k) {
  const q = g.solo.dq, a = g.teams[0].attack, fK = (k.z - ownGoalZ(g, 0)) * a, def = gkCross(g, k, Math.max(0.2, fK));
  if (g.mode !== 'play' || k.state !== 'run' || g.gkHold || !def || def.past || g.lastTouch.team !== 1) { g.solo.dq = null; return; }
  const dx = def.x - k.x;
  if (Math.abs(dx) < 0.75 && (!q.sd || q.sd === Math.sign(dx))) { // palla addosso: niente tuffo laterale (la scavalcava), salta o la aspetta in piedi
    if (def.t > 0.2) { k.dvx = clamp(dx * 6, -4, 4); return; }
    g.solo.dq = null; if (def.y > 1.5) { k.state = 'dive'; k.diveTried = false; k.diveHit = false; k.st = 0.4; k.vx = dx * 3; k.vz = 0; k.fx = 0; k.fz = a; k.diveDir = 0; k.afterDive = true; k.diveHigh = true; k.diveC = true; g.events.push({ type: 'dive' }); }
    return;
  }
  if (def.t > clamp(Math.abs(dx) / SOLO_DV, 0.1, 0.38)) return;
  g.solo.dq = null; const sd = q.sd || Math.sign(dx) || 1; gkDive(g, k, { ...def, x: k.x + sd }, dist2(k, g.ball)); k.dvx = k.dvz = 0;
}
const gkStay = (g, p) => { const n = norm(g.ball.x - p.x, g.ball.z - p.z); p.dvx = p.dvz = 0; if (n.x || n.z) { p.fx = n.x; p.fz = n.z; } return true; }; // fermo, guardando la palla
// movimento del tuo giocatore quando non muovi la leva: incontro al passaggio per te; il portiere si piazza da solo (ma il tuffo e' tuo)
function soloControl(g, p, inp, dt) {
  if (p.off) return true;
  const has = inp.dx || inp.dz, b = g.ball;
  if (g.mode === 'restart' && g.restart && g.restart.team === 0 && g.restart.taker !== p.id && !(g.gkHold && g.gkHold.id === p.id)) {
    if (p.role === 'GK') { if (!['kickoff', 'penalty', 'goalkick'].includes(g.restart.type)) { if (has) return false; if (gkOut(g, p)) return gkStay(g, p); } aiKeeper(g, p, dt); return true; } // v144: puo' salire anche sulle nostre palle ferme
    if (g.restart.type === 'kickoff') { p.dvx = p.dvz = 0; return true; }
    if (!has && p.rt) { goTo(g, p, p.rt.x, p.rt.z, 1); return true; }
    return false;
  }
  if (p.role === 'GK') {
    if (p.state === 'dive') return true;
    const s = g.solo, sh = p.state === 'run' && !pkManual(g) && !gkOut(g, p) ? soloShot(g, p) : null, sd = Math.abs(inp.dx) > 0.38 ? Math.sign(inp.dx) : 0;
    if (s.pre && sh && !s.dq) { s.dq = { sd: sd || s.pre.sd, t: 1.6 }; s.pre = null; }
    if (s.dq) { if (sd) s.dq.sd = sd; s.dq.t -= dt; if (s.dq.t <= 0) s.dq = null; else soloDive(g, p); if (p.state === 'dive') return true; }
    else if (sh && s.autoK !== g.kick && Math.abs(sh.x - p.x) > 0.75 && sh.t < 0.12) { s.autoK = g.kick; gkDive(g, p, sh, dist2(p, b)); p.vx *= 0.4; p.dvx = p.dvz = 0; g.events.push({ type: 'soloAuto' }); return true; } // v140: non hai premuto: ci prova da solo, in ritardo e corto
    if (g.mode === 'foul' || g.mode === 'card' || g.mode === 'goal') return false;
    const out = gkOut(g, p);
    if (pkManual(g) || (g.mode === 'restart' && g.restart.taker !== p.id)) { if (out && !pkManual(g) && !['kickoff', 'penalty'].includes(g.restart.type)) return has ? false : gkStay(g, p); aiKeeper(g, p, dt); return true; }
    if (g.gkHold && g.gkHold.id === p.id) return false;
    const back0 = g.lastTouch.id === p.id && dist2(p, b) < 2.5;
    // v144: la leva lo porta dove vuoi, anche fuori dall'area (libero, o in attacco nel finale). Lasciata dentro l'area torna in posizione da solo; fuori dall'area resta dov'e'
    if (g.mode === 'play' && p.state === 'run' && !g.hold.on && !back0) {
      if (out) { if (!has && !(g.passTo && g.passTo.id === p.id && g.lastTouch.team === 0)) return gkStay(g, p); }
      else if (!has || s.dq) { aiKeeper(g, p, dt); return true; }
      else if (!(g.lastTouch.team === 0 && dist2(p, b) < 10)) { const v = speedOf(g, p), a = g.teams[0].attack; p.dvx = inp.dx * v; p.dvz = inp.dz * v; if (inp.dz * a > 0.5 && dist2(p, b) > 20) { p.fx = inp.dx; p.fz = inp.dz; } else { p.fx = 0; p.fz = a; } return true; }
    }
    if (!out) return false;
  }
  if (g.gkHold && !has) { const t = holdPos(g, p); goTo(g, p, t.x, t.z, 0.85); return true; }
  if (g.mode === 'play' && !g.hold.on && p.state === 'run' && g.passTo && g.passTo.id === p.id && g.lastTouch.team === 0 && dist2(p, b) > 1.2 && Math.hypot(b.vx, b.vz) > 3) {
    if (!has) { g.solo.opp = 0; aiPlayer(g, p, dt); return true; }
    return soloMeet(g, p, inp, dt);
  }
  g.solo.opp = 0; return false;
}
// v140: passaggio per te con la leva mossa: la corsa si corregge verso il punto in cui puoi prendere la palla, scegliendo quello piu' vicino a dove vuoi andare;
// se tieni la leva dalla parte opposta comandi tu
function soloMeet(g, p, inp, dt) {
  const b = g.ball, c = g.cfg, sp = speedOf(g, p), L = norm(inp.dx, inp.dz), bs = Math.hypot(b.vx, b.vz); let best = null, bs0 = -1e9;
  for (let t = 0.05; t <= 2.2; t += 0.05) {
    const y = b.y + (b.vy || 0) * t - c.gravity * t * t / 2; if (y > 1.1 && b.y > 0.3) continue;       // ancora alta
    const f = b.y > 0.3 ? t : Math.max(0, bs * t - c.ballRollFric * t * t / 2) / bs, x = b.x + b.vx * f, z = b.z + b.vz * f * c.vScale, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
    if (d > sp * t + 0.5 || Math.abs(x) > HW - 0.4 || Math.abs(z) > HL - 0.4) continue;
    const s = dx * L.x + dz * L.z - t * 5; if (s > bs0) { bs0 = s; best = { dx, dz, d, t }; }
  }
  if (!best) return false;
  const n = best.d > 0.3 ? { x: best.dx / best.d, z: best.dz / best.d } : { x: 0, z: 0 }, dot = n.x * L.x + n.z * L.z;
  g.solo.opp = dot < -0.6 ? (g.solo.opp || 0) + dt : 0; if (g.solo.opp > 0.35) return false;
  const v = Math.min(sp, Math.max(best.d / Math.max(best.t, 0.05), best.d * 3)); p.dvx = n.x * v; p.dvz = n.z * v; if (best.d > 0.3) { p.fx = n.x; p.fz = n.z; } else { p.fx = L.x; p.fz = L.z; }
  return true;
}
// v140: la tua zona: il posto del tuo ruolo in questo momento, secondo il modulo e la palla (si muove con la squadra)
const ZRX = 9, ZRZ = 11;
// v144: a palla in mano a un portiere e sulle palle ferme (rimesse, angoli, punizioni, rimesse dal fondo) la zona e' il posto previsto per quella situazione, lo stesso che usano i compagni;
// prima seguiva solo la palla: col tuo portiere in possesso ti mandava a ridosso dell'area
function zonePos(g, p) { if (g.gkHold) return holdPos(g, p); if (g.mode === 'restart' && p.rt) return p.rt; return tacticalPos(g, p); }
// v144: portiere fuori dalla sua area: e' un giocatore come gli altri
function gkOut(g, p) { return p.role === 'GK' && (Math.abs(p.x) > PITCH.boxW / 2 || (p.z - ownGoalZ(g, p.team)) * g.teams[p.team].attack > PITCH.boxD); }
function soloZone(g, dt) {
  const s = g.solo, p = g.players[s.id], b = g.ball, a = g.teams[0].attack; s.aim = null; s.slow = false; s.feet = false;
  if (s.pre && (s.pre.t -= dt) <= 0) s.pre = null;
  if (p.off) { s.zone = null; return; }
  if (p.role === 'GK') { s.zone = null; const out = gkOut(g, p), d = p.state === 'run' && !pkManual(g) && !out ? soloShot(g, p) : null; if (d) s.aim = { dx: d.x - p.x, t: d.t }; s.slow = !!d || (p.state === 'dive' && !p.feet && !p.diveHit && g.mode === 'play'); s.feet = !out && feetRange(g, p); return; }
  if (C5 || g.train || g.so || (g.mode !== 'play' && g.mode !== 'restart')) { s.zone = null; return; }
  const t = zonePos(g, p), Z = s.zone || (s.zone = { x: t.x, z: t.z }), k = 1 - Math.exp(-dt * 3); Z.rx = ZRX; Z.rz = ZRZ; Z.x += (t.x - Z.x) * k; Z.z += (t.z - Z.z) * k;
  const dx = Z.x - p.x, dz = Z.z - p.z, q = Math.hypot(dx / ZRX, dz / ZRZ); Z.in = q <= 1; Z.dx = dx; Z.dz = dz;
  const mine = (g.dribbler === p.id || g.lastTouch.id === p.id && dist2(p, b) < 3) || (g.passTo && g.passTo.id === p.id && g.lastTouch.team === 0), lt = g.lastTouch.team;
  s.grace = mine ? 3 : Math.max(0, s.grace - dt);
  s.fwd = lt === 0 && -dz * a > 0 ? (s.fwd || 0) + dt : Math.max(0, (s.fwd || 0) - dt * 2);
  s.exc = Z.in ? Math.max(0, (s.exc || 0) - dt * 2) : (s.exc || 0) + dt; const lim = s.exc < 9;                      // un'uscita dalla zona vale per qualche secondo, non per tutta la partita
  let ex = s.grace > 0;                                                                              // hai o avevi la palla
  if (!ex && lim && lt === 1 && dist2(p, b) < 9) ex = true;                                                 // insegui chi ha la palla
  if (!ex && lim && lt === 1) { const o = nearestOpponent(g, p); if (o.o && o.d < 3.5 && !active(g).some(m => m.team === 0 && m.id !== p.id && dist2(m, o.o) < 3)) ex = true; } // chiudi un avversario libero
  if (!ex && lt === 0 && s.fwd > 0 && s.fwd < 7) ex = true;                                          // ti proponi in attacco
  if (!ex && !Z.in && (p.vx * dx + p.vz * dz) / (Math.hypot(dx, dz) || 1) > 2.5) ex = true;          // stai rientrando
  Z.ex = ex; if (g.mode !== 'play') return;
  if (Z.in) { s.tIn += dt; s.accOut = 0; if (!mine && (s.accIn += dt) >= 12) { s.accIn = 0; soloAdd(g, 0.01, 'BUONA POSIZIONE'); } }
  else if (ex) { s.tEx += dt; s.accOut = 0; }
  else { s.tOut += dt; if ((s.accOut += dt) >= 6) { s.accOut = 0; soloAdd(g, -0.015, 'FUORI POSIZIONE'); } }
  const m = g.dribbler != null ? g.players[g.dribbler] : null;
  if (m && m.team === 0 && m.id !== p.id && dist2(m, p) < 3) { if ((s.accCr += dt) >= 1.5) { s.accCr = -3; s.nCrowd++; soloAdd(g, -0.015, 'ADDOSSO AL COMPAGNO'); } } else if (s.accCr > 0) s.accCr = Math.max(0, s.accCr - dt); else s.accCr = Math.min(0, s.accCr + dt);
}
function soloVerdict(g) { // giudizio di fine partita
  const s = g.solo; if (!s || g.players[s.id].role === 'GK') return null; const T = s.tIn + s.tEx + s.tOut; if (T < 20) return null;
  const ok = (s.tIn + s.tEx * 0.6) / T - Math.min(0.2, s.nCrowd * 0.03); return { pct: Math.round(s.tIn / T * 100), v: ok >= 0.62 ? 'UOMO SQUADRA' : ok >= 0.42 ? 'NELLA MEDIA' : 'SOLISTA' };
}
// quanto sei una buona scelta per chi ha la palla: distanza, marcatura, linea di passaggio, fuorigioco
function soloView(g, from) {
  const q = g.players[g.solo.id], a = g.teams[0].attack; if (q.off || q.id === from.id || q.state !== 'run') return null;
  const dx = q.x - from.x, dz = q.z - from.z, d = Math.hypot(dx, dz); let lane = 99;
  for (const o of active(g)) if (o.team !== 0) { const t = clamp(((o.x - from.x) * dx + (o.z - from.z) * dz) / (d * d || 1), 0, 1); lane = Math.min(lane, Math.hypot(from.x + dx * t - o.x, from.z + dz * t - o.z)); }
  return { q, d, lane, free: nearestOpponent(g, q).d, off: g.cfg.offside && q.z * a > 0 && q.z * a > offsideLine(g, 0) + 0.3, prog: (q.z - from.z) * a };
}
function soloWants(g, from, maxD) { // palla ferma o in mano al portiere: ti accontenta se l'hai chiesta e ti fidi abbastanza
  if (!g.solo || from.team !== 0 || g.solo.call <= 0 || g.players[g.solo.id].role === 'GK') return null;
  const v = soloView(g, from); return v && v.d > 2 && v.d < 12 + (maxD - 12) * (0.4 + g.solo.w) && v.free > 2.2 - g.solo.w * 1.5 ? v.q : null;
}
function soloFeed(g, p) { // decisione di un compagno col pallone (ogni ~0,3 s)
  const s = g.solo, w = clamp(s.w - Math.max(0, s.nag - 1.5) * 0.15, 0.05, 1), v = soloView(g, p); if (!v || v.d < 3) return false;
  const gk = v.q.role === 'GK', maxD = 15 + w * 27, need = 3.2 - w * 2.2; let P = 0;
  if (v.d <= maxD && !v.off) {
    if (s.call > 0) P = v.free >= need && v.lane > 2.4 - w * 1.2 ? 0.45 + w * 0.5 : 0.04 + w * 0.22;   // hai chiamato
    else if (!gk) P = v.free >= need && v.lane > 2 ? 0.03 + w * w * 0.3 : 0;                             // non hai chiamato: ti cercano se conti
    if (v.prog < -12 && s.call <= 0) P *= 0.3;
  }
  if (rnd() >= P) return false;
  s.call = 0; p.progT = 0;
  const b = g.ball, c = g.cfg, dir = norm(v.q.x - b.x, (v.q.z - b.z) / c.vScale); p.fx = dir.x; p.fz = dir.z;
  if (!gk && v.d > 14 && (v.lane < 1.8 || v.d > 27)) { const fl = 2 * c.crossVy / c.gravity, dist = Math.hypot(v.q.x + v.q.vx * 0.5 - b.x, (v.q.z + v.q.vz * 0.5 - b.z) / c.vScale); doKick(g, p, 'cross', dist / fl + c.ballAirFric * fl / 2, dir, false); g.passTo = { id: v.q.id, from: p.id, ctl: null }; } // palla alta sopra gli avversari
  else doKick(g, p, 'pass', 0, norm(v.q.x - p.x, v.q.z - p.z), false, v.q);
  return true;
}
// v132: il peso cambia parecchio durante la partita, e si vede: ogni cosa che fai lo alza o lo abbassa
const SOLO_EV = { g: [0.2, 'GOL!'], a: [0.15, 'ASSIST!'], sot: [0.05, 'TIRO IN PORTA'], tk: [0.04, 'CONTRASTO VINTO'], pok: [0.02, 'PASSAGGIO RIUSCITO'], sv: [0.06, 'PARATA'], psv: [0.12, 'RIGORE PARATO!'], pw: [0.1, 'RIGORE PROCURATO!'], lo: [-0.025, 'PALLA PERSA'], fo: [-0.02, 'FALLO'], yc: [-0.05, 'AMMONITO'], rc: [-0.25, 'ESPULSO'], og: [-0.15, 'AUTOGOL'], pc: [-0.1, 'RIGORE CAUSATO'] };
function soloAdd(g, d, txt) { const s = g.solo; if (!s) return; s.w = clamp(s.w + d, 0.05, 1); s.fx = { d, txt, t0: g.time || 0, n: ((s.fx && s.fx.n) || 0) + 1 }; }
function soloTrack(g) { // confronta i tuoi numeri con quelli di un attimo prima
  const s = g.solo, p = g.players[s.id], P = pst(g, p), q = s.was || (s.was = { ...P });
  for (const k in SOLO_EV) if (P[k] > (q[k] || 0) && !(k === 'sot' && P.g > (q.g || 0))) soloAdd(g, SOLO_EV[k][0], SOLO_EV[k][1]);
  if (P.ga > (q.ga || 0) && (p.role === 'GK' || p.role === 'DF')) soloAdd(g, p.role === 'GK' ? -0.05 : -0.03, 'GOL SUBITO');
  s.was = { ...P };
}
// v132: si entra dalla panchina a partita in corso (minuto del secondo tempo, risultato gia' maturato)
function enterAt(g, min, score, scorers, meId) {
  g.half = 2; g.clock = g.cfg.halfSeconds * (min - 45) / 45; g.score[0] = score[0]; g.score[1] = score[1];
  for (const t of g.teams) t.attack = -t.attack;
  for (const p of g.players) if (p.id !== meId) { const P = pst(g, p); P.t = 2 * g.cfg.halfSeconds * min / 90; P.ga = score[1 - p.team]; p.en = clamp((p.en ?? 1) - 0.28, 0.25, 1); }
  for (const id of scorers) pst(g, g.players[id]).g++;
  setKickoff(g, 1);
}

function nearestOpponent(g, p) {
  let best = null, bd = 1e9;
  for (const o of active(g)) if (o.team !== p.team) {
    const d = dist2(o, p); if (d < bd) { bd = d; best = o; }
  }
  return { o: best, d: bd };
}

function chaserOf(g, team) {
  const b = g.ball, me = g.solo && team === 0 ? g.players[g.solo.id] : null;
  if (me && !me.off && g.lastTouch.team === 0 && ((g.lastTouch.id === me.id && dist2(me, b) < 3) || (g.passTo && g.passTo.id === me.id))) return me; // v131: palla tua o in arrivo a te: i compagni non te la tolgono
  const px = b.x + b.vx * 0.3, pz = b.z + b.vz * 0.3 * g.cfg.vScale;
  let best = null, bd = 1e9;
  for (const p of active(g)) {
    if (p.team !== team || p.role === 'GK' || p.state === 'down' || p === me) continue;
    const d = Math.hypot(p.x - px, p.z - pz);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function goTo(g, p, x, z, speedFrac = 1) {
  if (!C5 && g.mode === 'play' && p.role !== 'GK') { const oz = ownGoalZ(g, p.team), at = g.teams[p.team].attack; if ((z - oz) * at < 0.35 && Math.abs(x) < PITCH.goalW / 2 + 1.5) z = oz + at * 0.35; } // v169: chi rincorre la palla si ferma sulla linea, non entra nella propria porta
  if (C5 && !(g.mode === 'restart' && g.restart && g.restart.taker === p.id) && Math.hypot(x - g.ball.x, z - g.ball.z) > 1.5) { /* v122: calcio a 5: chi non va sul pallone resta dentro il campo (finivano fermi dietro la porta) */
    x = clamp(x, -HW + 0.8, HW - 0.8); z = clamp(z, -HL + 0.8, HL - 0.8); }
  const dx = x - p.x, dz = z - p.z, d = len(dx, dz);
  if (d < 0.6) { p.dvx = p.dvz = 0; if (p.role === 'GK' && !(g.gkHold && g.gkHold.id === p.id) && !(g.restart && g.restart.taker === p.id)) { const n = norm(g.ball.x - p.x, g.ball.z - p.z); if (n.x || n.z) { p.fx = n.x; p.fz = n.z; } } return; }
  const sp = Math.min(speedOf(g, p) * speedFrac * (p.team === 1 && p.id !== g.controlled ? AI_RUN[DL + 2] : 1), d * 3);
  p.dvx = dx / d * sp; p.dvz = dz / d * sp;
  p.fx = dx / d; p.fz = dz / d;
}

function aiPlayer(g, p, dt) {
  if (p.state !== 'run') return;
  const b = g.ball, c = g.cfg;
  p.aiT -= dt;

  if (g.mode === 'restart') {
    if (g.restart.taker === p.id) {
      if (approachTaker(g, p, dt)) return;
      p.dvx = p.dvz = 0;
      p.x = g.restart.tx; p.z = g.restart.tz;
      const wait = { penalty: PK_WAIT, throw: 0.6, corner: 0.8 }[g.restart.type] || 0.6; // dopo la dissolvenza
      let ready = true;
      if (g.restart.type === 'throw' || g.restart.type === 'corner') // aspetta che i compagni siano in posizione (max 3 s)
        ready = sinceReady(g) > 2.5 || active(g).every(q => !q.rt || q.team !== p.team || Math.hypot(q.x - q.rt.x, q.z - q.rt.z) < 4);
      if (g.restart.type === 'throw') { aiThrowIn(g, p); return; }
      if (g.restart.type === 'penalty') pkRunup(g);
      if (sinceReady(g) > wait && ready && !g.players.some(q => q.subRun)) aiRestartKick(g, p); // v117: anche il computer aspetta chi e' appena entrato
      return;
    }
    if (p.enterTo && g.restart.type === 'kickoff') { if (Math.hypot(p.enterTo.x - p.x, p.enterTo.z - p.z) > 0.4) { goTo(g, p, p.enterTo.x, p.enterTo.z, 1.0); return; } p.enterTo = null; } // v61: chi entra va al posto di chi e' uscito
    if (p.wall || g.restart.type === 'kickoff') { p.dvx = p.dvz = 0; return; } // al calcio d'inizio tutti fermi nella propria meta'
    // v40: sulla rimessa laterale non si sta fermi: chi aspetta il pallone si smarca, gli avversari lo seguono
    if (g.restart.type === 'throw' && g.restart.placed && p.rt && dist2(p, b) < 22) {
      const ph = (g.time || 0) * 1.3 + p.id * 2.1;
      if (p.team === g.restart.team) { goTo(g, p, p.rt.x + Math.sin(ph) * 2.2, p.rt.z + Math.cos(ph * 0.7) * 2.6, 0.9); return; }
      let m = null, md = 1e9;
      for (const q of active(g)) if (q.team === g.restart.team && q.role !== 'GK' && q.id !== g.restart.taker) { const d = dist2(q, p); if (d < md) { md = d; m = q; } }
      if (m && md < 8) { const zg = Math.sign(ownGoalZ(g, p.team) - m.z) || 1; goTo(g, p, m.x, m.z + zg * 1.4, 1.0); return; }
    }
    if (p.rt) { goTo(g, p, p.rt.x, p.rt.z, 1.0); return; }
    const t = tacticalPos(g, p); goTo(g, p, t.x, t.z, 0.8); return;
  }
  if (g.mode === 'foul' || g.mode === 'card') { p.dvx *= 0.9; p.dvz *= 0.9; return; }
  if (g.mode === 'goal') { const t = tacticalPos(g, p); goTo(g, p, t.x, t.z, 0.5); return; }
  if (g.gkHold) { const t = holdPos(g, p); goTo(g, p, t.x, t.z, 0.85); return; }

  const cpu = p.team !== 0 || !!g.solo, chaser = cpu ? chaserOf(g, p.team) : null;
  const nearBall = dist2(p, b) < 1.2 && b.y < 0.8;

  // v42: con la palla vicina il computer la gioca solo se e' sua; se e' tua ci va addosso per rubartela (prima "scappava" in avanti)
  if (nearBall && cpu && g.lastTouch.team === p.team && !((g.time || 0) - (p.kickT ?? -9) < 0.4)) { aiWithBall(g, p); return; } // v55/v56: chi ha appena calciato non ricalcia subito (doppio calcio del rigore)
  // v27: chi riceve il passaggio va incontro alla traiettoria del pallone
  if (g.passTo && g.passTo.id === p.id && g.mode === 'play' && g.lastTouch.team === p.team) {
    const sp = Math.hypot(b.vx, b.vz);
    if (sp > 3) {
      const ux = b.vx / sp, uz = b.vz * c.vScale / Math.hypot(b.vx, b.vz * c.vScale) || 0, ux2 = b.vx / Math.hypot(b.vx, b.vz * c.vScale);
      const ahead = Math.max(0, (p.x - b.x) * ux2 + (p.z - b.z) * uz);
      // v81: va INCONTRO alla palla: il primo punto della traiettoria dove arriva prima lui della palla
      // (prima puntava al punto di fianco a se' e, correndo, finiva per scappare davanti alla palla)
      const vp = 6.5; let s2 = ahead;
      for (let q = 0; q <= ahead; q += 0.5) { const tx = b.x + ux2 * q, tz = b.z + uz * q; if (Math.hypot(tx - p.x, tz - p.z) / vp <= q / Math.max(sp, 1)) { s2 = q; break; } }
      if (Math.hypot(b.x - p.x, b.z - p.z) < 2.5) goTo(g, p, b.x, b.z, 1);
      else goTo(g, p, b.x + ux2 * s2, b.z + uz * s2, 1);
      return;
    } else g.passTo = null;
  }
  // v85: secondo uomo di SWOS (anche nella tua squadra)
  if (g.mode === 'play' && g.support && g.support[p.team] === p.id && !(chaser && chaser.id === p.id) && !g.aerial) { supportMove(g, p); return; }
  // palla alta in area (cross, angolo): i due piu' vicini per squadra la vanno ad attaccare
  if (g.aerial && g.aerial.ids.has(p.id) && !(chaser && chaser.id === p.id)) {
    goTo(g, p, g.aerial.x, g.aerial.z, 1);
    aiTryHeader(g, p);
    return;
  }
  if (chaser && chaser.id === p.id) {
    const lead = clamp(dist2(p, b) / 12, 0, 0.6);
    goTo(g, p, b.x + b.vx * lead, b.z + b.vz * lead * c.vScale, 1);
    const opp = nearestOpponent(g, { x: b.x, z: b.z, team: p.team });
    if (opp.d < 1.0 && dist2(p, b) > 1.1 && dist2(p, b) < 2.2 && b.y < 0.5 && p.slideCool <= 0 && rnd() < c.aiSkill * 0.012) { // v86: piu' rare (in SWOS il computer fa pochi falli)
      startSlide(g, p, norm(b.x - p.x, b.z - p.z));
    }
    aiTryHeader(g, p);
    return;
  }
  // v40: palla vicina e non nostra: ci si va sopra (in SWOS nessuno guarda passare il pallone)
  if (g.solo && p.team === 0 && g.solo.press > 0 && g.solo.pressId === p.id && g.lastTouch.team === 1) { goTo(g, p, b.x + b.vx * 0.2, b.z + b.vz * 0.2 * c.vScale, 1); return; } // v131: pressing chiesto da te
  if (cpu && g.lastTouch.team !== p.team && dist2(p, b) < 6 && b.y < 2) {
    goTo(g, p, b.x + b.vx * 0.15, b.z + b.vz * 0.15 * c.vScale, 1); aiTryHeader(g, p); return;
  }
  const t = tacticalPos(g, p);
  if (g.solo && g.solo.back > 0 && p.team === 0 && g.solo.backIds && g.solo.backIds.includes(p.id)) t.z = clamp(t.z - g.teams[0].attack * 7, -HL + 6, HL - 6); // v131: il portiere ha richiamato i difensori
  // v40: niente statue: piccoli aggiustamenti continui attorno alla posizione, come in SWOS
  const ph = (g.time || 0) * 0.55 + p.id * 1.7;
  let tx = t.x + Math.sin(ph) * 1.6, tz = t.z + Math.cos(ph * 0.8) * 1.4;
  if (!C5) { // v169: i difensori non si piazzano dietro al proprio portiere, dentro la porta (misurato su OpenLab: in SWOS succede quasi mai)
    const oz = ownGoalZ(g, p.team), at = g.teams[p.team].attack, dep = (tz - oz) * at;
    if (dep < 7) { const k = g.players.find(q => q.team === p.team && q.role === 'GK' && !q.off), kd = k ? (k.z - oz) * at : 0, lim = Math.abs(tx) < PITCH.goalW / 2 + 1.5 ? Math.max(1.1, Math.min(5, kd + 0.8)) : 1.1; if (dep < lim) tz = oz + at * lim; } }
  goTo(g, p, tx, tz, 0.85);
}

function aiTryHeader(g, p) {
  const b = g.ball, c = g.cfg;
  if (p.team === 0 && !g.solo && !(g.hFireT > 0)) return;           // v86 (SWOS): la tua squadra colpisce di testa solo se premi il fuoco
  if (p.state !== 'run' || p.cool > 0) return;
  // v86: tuffo di SWOS: parte se tra un attimo la palla sara' tra 1,8 e 3,4 m e a portata di tuffo
  const t = 0.1, bx = b.x + b.vx * t, bz = b.z + b.vz * t * c.vScale, by = b.y + (b.vy || 0) * t - 0.5 * c.gravity * t * t;
  if (by < 1.8 || by > 3.4 || b.y < 1.2) return;
  // v88: come in SWOS il computer si tuffa di testa su cross, lanci e rimesse (palla che scende o vola piatta all'altezza
  // della testa, 2-2,7 m), non su un tiro che si sta ancora alzando appena calciato: prima ribatteva di testa
  // meta' dei tuoi tiri (nei tuoi registri SWOS succede circa 1 volta su 8, portiere compreso)
  if (p.team === 1 || g.solo) {
    const justShot = g.kick && g.kick.team !== p.team && g.kick.t < 0.45 && (g.kick.kind === 'shot' || g.kick.kind === 'punt');
    if (justShot || (b.vy || 0) > 2.5 || b.y < 2.0 || b.y > 2.8) return;
    if (rnd() > 0.35 + 0.4 * c.aiSkill) return;
  }
  const d = Math.hypot(bx - p.x, (bz - p.z) / c.vScale);
  if (d > 2.6) return;
  const a = g.teams[p.team].attack, og = oppGoalZ(g, p.team), z0 = ownGoalZ(g, p.team);
  const nearOwn = Math.abs(b.z - z0) < 30;
  const dir = nearOwn ? norm(Math.sign(b.x || 1) * 0.6, a) : norm((-b.x + (rnd() - 0.5) * 5) * 0.8, (og - p.z) / c.vScale);
  if (c.bicycle && !nearOwn && Math.abs(og - p.z) < 18 && (p.fx * dir.x + p.fz * dir.z) < -0.4 && d < 1.6 && b.y < 2.3 && rnd() < 0.25) {
    doBicycle(g, p, dir); return;
  }
  startHeader(g, p, dir, true, norm(bx - p.x, (bz - p.z) / c.vScale));
}

function aiWithBall(g, p) {
  const b = g.ball, c = g.cfg;
  const og = oppGoalZ(g, p.team), a = g.teams[p.team].attack;
  const dGoal = Math.hypot(b.x, og - b.z);
  // v43: se la palla non e' ancora al piede ci si va sopra (prima il giocatore "dribblava" a vuoto e restava fermo a 1 m)
  if (dist2(p, b) > 0.7 && (g.lastTouch.id !== p.id || Math.hypot(b.vx, b.vz) < 2)) { goTo(g, p, b.x + b.vx * 0.1, b.z + b.vz * 0.1 * c.vScale, 1); return; }
  p.progT = (p.progT || 0) + 1 / 60;
  // v20: la decisione non aspetta la fine del tocco (col dribbling stretto il tocco e' continuo)
  if (p.aiT <= 0 && dist2(p, b) < 1.4 && b.y < 1.0) {
    p.aiT = (0.25 + rnd() * 0.2) * AI_THINK[dlOf(p) + 2];
    const opp = nearestOpponent(g, p);
    const stuck = p.progT > 1.5;
    const oppAhead = opp.o && ((opp.o.z - p.z) * a > -0.5) && opp.d < 4;
    if (g.solo && p.team === 0 && soloFeed(g, p)) return; // v131: carriera: la palla al tuo giocatore
    if ((dGoal < 24 && Math.abs(b.x) < 20 && rnd() < 0.25 + c.aiSkill * 0.5) || (dGoal < 32 && Math.abs(b.x) < 16 && rnd() < 0.12)) {
      const side = rnd() < 0.5 ? -1 : 1;
      const aim = norm(side * (PITCH.goalW / 2 - 0.9) - b.x, (og - b.z) / c.vScale);
      p.fx = aim.x; p.fz = aim.z;
      doKick(g, p, 'shot', 0.55 + rnd() * 0.45, aim, false);
      g.ball.spin = (rnd() - 0.5) * 6;
      return;
    }
    // cross dalla fascia nella trequarti avversaria
    if ((og - b.z) * a < 28 && Math.abs(b.x) > 14 && (rnd() < 0.45 || (og - b.z) * a < 8 || HW - Math.abs(b.x) < 3)) {
      const tx = (rnd() - 0.5) * 10, tz = og - a * (6 + rnd() * 6);
      const dir = norm(tx - b.x, (tz - b.z) / c.vScale);
      const dist = Math.hypot(tx - b.x, (tz - b.z) / c.vScale);
      const flight = 2 * c.crossVy / c.gravity;
      p.fx = dir.x; p.fz = dir.z;
      aiCross(g, p, tx, tz, dist / flight + c.ballAirFric * flight / 2, dir); // v170: anche con l'effetto
      return;
    }
    if ((oppAhead && rnd() < 0.45) || rnd() < 0.04 || stuck) {
      const t = bestForwardMate(g, p);
      if (t) {
        p.progT = 0;
        const d = norm(t.x - p.x, t.z - p.z);
        p.fx = d.x; p.fz = d.z;
        doKick(g, p, 'pass', 0, d, false, t);
        return;
      }
    }
    // v20: punta all'area di rigore; vicino alla fascia non scappa verso fuori; sul fondo crossa o rientra
    const toGoalZ = (og - p.z) * a;
    const aimX = toGoalZ < 30 ? clamp(-p.x, -1, 1) * Math.min(Math.abs(p.x), 12) : -p.x * 0.15;
    const n0 = norm(aimX * (toGoalZ < 30 ? 0.12 : 1), og - p.z);
    let ax = n0.x, az = n0.z;
    if (opp.o && opp.d < 5) { const away = norm(p.x - opp.o.x, p.z - opp.o.z); ax += away.x * 0.8; az += away.z * 0.3; }
    const edge = HW - Math.abs(p.x);
    if (edge < 6 && Math.sign(ax) === Math.sign(p.x)) ax = -Math.sign(p.x) * 0.5; // niente fuga verso la linea laterale
    if (toGoalZ < 6 && Math.abs(p.x) > PITCH.goalW) { ax = -Math.sign(p.x); az = 0.15 * a; } // sul fondo: rientra
    // cambi di direzione a passi di 45 gradi (cosi' non perde palla in dribbling)
    let q = quantize8(ax, az);
    if (p.dirX !== undefined && (p.dirX || p.dirZ)) {
      const cosA = q.x * p.dirX + q.z * p.dirZ;
      if (cosA < 0.6) { const a0 = Math.atan2(p.dirZ, p.dirX), a1 = Math.atan2(q.z, q.x); let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; const na = a0 + Math.sign(da) * Math.PI / 4; q = quantize8(Math.cos(na), Math.sin(na)); }
    }
    p.dirX = q.x; p.dirZ = q.z;
    // anti-blocco: se da troppo tempo non avanza, passa o tira
    const prog = p.z * a;
    if (p.progRef === undefined || prog > p.progRef + 2) { p.progRef = prog; p.progT = 0; }
  }
  const q = { x: p.dirX ?? 0, z: p.dirZ ?? a };
  const sp = speedOf(g, p) * 0.95;
  p.dvx = q.x * sp; p.dvz = q.z * sp;
  if (q.x || q.z) { p.fx = q.x; p.fz = q.z; }
}

function bestForwardMate(g, p) {
  const a = g.teams[p.team].attack;
  let best = null, bs = -1e9;
  for (const m of active(g)) {
    if (m.team !== p.team || m.id === p.id || m.role === 'GK') continue;
    const d = dist2(m, p);
    if (d < 6 || d > 35) continue;
    const prog = (m.z - p.z) * a;
    const pressure = nearestOpponent(g, m).d;
    // linea di passaggio: penalizza se un avversario e' vicino alla traiettoria
    let lane = 99;
    for (const o of active(g)) if (o.team !== p.team) {
      const ux = m.x - p.x, uz = m.z - p.z, t = clamp(((o.x - p.x) * ux + (o.z - p.z) * uz) / (d * d), 0, 1);
      lane = Math.min(lane, Math.hypot(p.x + ux * t - o.x, p.z + uz * t - o.z));
    }
    const s = (g.solo && m.id === g.solo.id ? (g.solo.w - 0.5) * 14 : 0) + prog * 0.6 + Math.min(pressure, 8) * 1.5 - d * 0.15 + rnd() * 3 - (lane < 2.2 ? 12 : lane < 3.5 ? 5 : 0);
    if (s > bs) { bs = s; best = m; }
  }
  return best;
}

// v48: rimessa laterale del computer come in SWOS: aspetta 2-3 secondi, poi la batte corta al giocatore
// piu' vicino in una delle direzioni buone (avanti / in diagonale / verso il centro, secondo la zona);
// se il piu' vicino in quella direzione e' un avversario aspetta che si liberi un compagno
function aiThrowIn(g, p) {
  const b = g.ball, a = g.teams[p.team].attack, r = g.restart;
  if (r.aiWait == null) r.aiWait = 2 + rnd() * 1.3;
  if (sinceReady(g) < r.aiWait) return;
  const ix = -Math.sign(b.x) || 1, bt = toSw(g, p.team, b.x, b.z);
  const S = Math.SQRT1_2;
  const dirs = bt.Y < 342 ? [[0, a], [ix * S, a * S]] : bt.Y < 556 ? [[ix, 0], [ix * S, a * S]] : [[ix * S, -a * S], [ix, 0]];
  let best = soloWants(g, p, 26), bd = best ? -1 : 1e9;
  for (const [dx, dz] of dirs) {
    let near = null, nd = 1e9;
    for (const q of active(g)) {
      if (q.id === p.id) continue;
      const vx = q.x - b.x, vz = q.z - b.z, d = Math.hypot(vx, vz);
      if (d < 0.5 || (vx * dx + vz * dz) / d < Math.cos(Math.PI / 8)) continue;   // entro 22,5 gradi
      if (d < nd) { nd = d; near = q; }
    }
    if (near && near.team === p.team && nd < bd) { bd = nd; best = near; }
  }
  if (!best && sinceReady(g) > r.aiWait + 4) {   // nessuno libero da un pezzo: al compagno piu' vicino
    for (const q of active(g)) if (q.team === p.team && q.id !== p.id) { const d = dist2(q, b); if (d < bd) { bd = d; best = q; } }
  }
  if (!best) return;
  const d = norm(best.x - p.x, best.z - p.z); p.fx = d.x; p.fz = d.z;
  doKick(g, p, C5 ? 'pass' : 'throw', 0, d, false, best); /* v122: calcio a 5: rimessa rasoterra con i piedi */
  afterRestartKick(g, 'throw');
}

function aiRestartKick(g, p) {
  const type = g.restart.type;
  const og = oppGoalZ(g, p.team);
  const helper = type === 'goalkick' && g.restart.helper != null ? g.players[g.restart.helper] : null;
  const t = soloWants(g, p, 34) || helper || bestForwardMate(g, p) || findPassTarget(g, p, { x: p.fx, z: p.fz }, 80);
  let kind = type === 'throw' && !C5 ? 'throw' : 'pass';
  let dir = t ? norm(t.x - p.x, t.z - p.z) : { x: p.fx, z: p.fz };
  let power = 0, raw = null, fk = null;
  if (type === 'corner') { kind = 'shot'; power = 0.35 + rnd() * 0.3; if (C5) dir = norm(-g.ball.x * 0.85, (og - g.ball.z - Math.sign(og) * 9) / g.cfg.vScale); else { raw = { x: -Math.sign(g.ball.x) || 1, z: 0 }; dir = cornerBend(g, raw); } /* v170: come il computer di SWOS: lungo la porta, dritto sul primo palo o con l'effetto a uscire verso il dischetto */ }
  if (type === 'goalkick') { // v33: come in SWOS il portiere del computer rinvia quasi sempre lungo; corto solo se il compagno e' libero
    const free = t && Math.hypot(t.x - p.x, t.z - p.z) < 22 && nearestOpponent(g, t).d > 81;
    if (helper && nearestOpponent(g, helper).d > 9) kind = 'pass';          // il compagno venuto incontro: passaggio corto
    else if (free && rnd() < 0.5) kind = 'pass';
    else { kind = 'shot'; power = 0.5 + rnd() * 0.3; }
  }
  if (type === 'penalty') {
    kind = 'shot'; power = 0.55 + rnd() * 0.4;
    const r = rnd(), side = g.restart.aiSide != null ? g.restart.aiSide : r < 0.42 ? -1 : r < 0.84 ? 1 : 0;
    let px = side * (PITCH.goalW / 2 - 0.7);
    { const k = pkFoe(g, p.team); if (k) { k.lean = 0; if (p.team === 1 && rnd() < PK_PRESS[pkRate(k)]) px = (side || (rnd() < 0.5 ? -1 : 1)) * (PITCH.goalW / 2 + (rnd() < 0.35 ? 0 : 0.5 + rnd() * 0.9)); } } /* v127: contro un pararigori vero chi tira sente la pressione: qualche rigore in piu' fuori o sul palo */
    dir = norm(px - g.ball.x, (og - g.ball.z) / g.cfg.vScale);
  }
  if (type === 'freekick' && g.restart.libero) { kind = 'shot'; power = 0.6 + rnd() * 0.35; const sd = (rnd() < 0.72 ? -1 : 1) * Math.sign(g.restart.gx || 1); dir = norm(sd * (PITCH.goalW / 2 - 0.3 + rnd() * 0.25) - g.ball.x, (og - g.ball.z) / g.cfg.vScale); } // v168: tiro libero: si calcia in porta
  else if (type === 'freekick' && Math.hypot(g.ball.x, og - g.ball.z) < 30) {
    // punizione diretta: sul palo lontano con effetto
    kind = 'shot'; power = 0.55 + rnd() * 0.25;
    const far = g.ball.x > 0 ? -1 : 1;
    dir = norm(far * (PITCH.goalW / 2 - 0.4) - g.ball.x * 0.25 + far * 2.5, (og - g.ball.z) / g.cfg.vScale);
    { const u0 = aiU0(), s = rnd() < 0.5 ? -1 : 1, k = (og - g.ball.z) / g.cfg.vScale / dir.z, cv = curveAim(g, g.ball.x + dir.x * k, og, s, u0, 2208 * SW_V); fk = { u0, s, d8: cv.d8 }; dir = cv.dir; } // v170: con l'effetto, attorno alla barriera
  }
  p.fx = dir.x; p.fz = dir.z;
  doKick(g, p, kind, power, dir, false, kind === 'pass' || kind === 'throw' ? t : null);
  if (type === 'penalty') g.kick.penalty = true;
  if (raw) aiSpin(g, dir8(raw.x, raw.z), rnd() < 0.55 ? 0 : (raw.x > 0 ? 1 : -1) * (og < 0 ? 1 : -1), 1, aiU0());
  if (fk) aiSpin(g, fk.d8, fk.s, 0, fk.u0);
  afterRestartKick(g, type);
}

// v29: bravura del portiere (0..1) dalle abilita' della squadra
// v88: abilita' del portiere come in SWOS (goalieSkill): (prezzo + 3) / 7 + 1 + un caso 0/1, e +1 al portiere del
// computer quando gioca contro di te; da 0 a 7 (prima: media di contrasto e controllo, troppo alta per il Palermo)
const gkSkill = k => {
  if (k.gs == null) {
    if (k.price == null) k.gs = Math.round(clamp((sk(k, 'tac') + sk(k, 'ctl')) / 2, 0, 1) * 7);
    else k.gs = clamp(Math.floor((k.price + 3) / 7) + 1 + (rnd() < 0.5 ? 1 : 0), 0, 7); // v90: il +1 in SWOS vale solo in modalita' allenatore
  }
  return clamp(k.gs + dlOf(k), 0, 7) / 7 * (C5 ? 0.75 : 1); /* v124: calcio a 5: portieri un quarto meno bravi (paravano tutto) */ // v99: il portiere del computer un po' meglio o peggio secondo il livello
};
// v88: il duello di SWOS (§15.3) tra chi tira e il portiere quando la palla gli arriva addosso (entro ~1,5 m, sotto 3,8 m):
// idx = finalizzazione - abilita' del portiere + 7; il portiere e' battuto su (idx+1) casi su 16: si tuffa ma la palla passa.
// Come nell'originale la finalizzazione si legge nella squadra del portiere, col numero di maglia di chi ha tirato.
// v127: dote 'pararigori' da 1 a 5: in parte la bravura (prezzo), in parte un dono personale che dipende dal nome: anche un portiere medio puo' essere uno specialista
function pkRate(p) {
  if (!p || (p.pos && p.pos !== 'GK') || p.role !== 'GK') return 1;
  let h = 17; for (const ch of String(p.name || '')) h = (h * 33 + ch.charCodeAt(0)) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0;
  const q = p.price != null ? clamp((p.price + 3) / 7 + 1, 0, 7) / 7 : clamp((sk(p, 'tac') + sk(p, 'ctl')) / 2, 0, 1), t = ((h >>> 8) % 1000) / 1000;
  return clamp(Math.round(0.6 + q * 2.2 + (t < 0.7 ? t / 0.7 * 1.3 : 1.3 + (t - 0.7) / 0.3 * 1.7)), 1, 5);
}
const PK_WRONG = [0, 0.4, 0.325, 0.25, 0.175, 0.1], PK_HINT = [0, 0.03, 0.12, 0.22, 0.35, 0.5], PK_SURE = [0, 0.5, 0.6, 0.67, 0.74, 0.8], PK_REACH = [0, 0, 0.12, 0.25, 0.38, 0.5], PK_PRESS = [0, 0, 0, 0, 0.05, 0.1];
const PK_WAIT = 1.4; // rincorsa del computer
function pkFoe(g, team) { return active(g).find(p => p.team !== team && p.role === 'GK'); }
// rigore del computer: il lato si decide durante la rincorsa; il tuo portiere a volte lo intuisce e sposta il peso da quella parte
function pkRunup(g) {
  const R = g.restart; if (!R || R.type !== 'penalty' || R.team !== 1 || !R.placed) return;
  const k = pkFoe(g, 1); if (!k) return;
  if (R.aiSide == null) { const r = rnd(); R.aiSide = r < 0.42 ? -1 : r < 0.84 ? 1 : 0; const q = pkRate(k); R.hint = R.aiSide && rnd() < PK_HINT[q] ? (rnd() < PK_SURE[q] ? R.aiSide : -R.aiSide) : 0; R.hintAt = PK_WAIT - 0.2 - rnd() * 0.1; /* v128: solo negli ultimi 2-3 decimi prima del tiro */ }
  k.lean = R.hint && sinceReady(g) > R.hintAt ? R.hint : 0;
}
function gkDuel(g, k) {
  const b = g.ball, kk = g.kick;
  if (!kk || kk.kind !== 'shot' || kk.team === k.team || kk.duel || kk.touched) return false;
  // v90: in SWOS il duello scatta solo se chi tira ha il tiro premuto: il computer lo preme per un solo istante
  // quando calcia, quindi ai tiri del computer il portiere fa sempre la parata normale
  if (kk.team !== 0) return false;
  if (dist2(k, b) > 1.5 || b.y > 17 * SW_Z) return false;
  kk.duel = true;
  const shooter = g.players[kk.by], twin = shooter && g.players.find(q => q.team === k.team && q.num === shooter.num);
  const fin = twin ? Math.round(clamp((twin.sk.fin ?? twin.sk.sho) / 7, 0, 1) * 7) : 0;
  const idx = clamp(fin - Math.round(gkSkill(k) * 7) + 7, 0, 15);
  const chance = idx === 15 ? 0 : idx + 1;
  if (Math.floor(rnd() * 16) < chance) {
    g.gkBeaten = { id: k.id, t: 0.6 };
    const sp = Math.hypot(b.vx, b.vz), cap = 1536 * SW_V;
    if (sp > cap) { b.vx *= cap / sp; b.vz *= cap / sp; }
    if (kk) kk.spinT = -1;
    g.events.push({ type: 'dive' });
    return true;
  }
  return false;
}
// v30: tempo scaduto: il portiere mette la palla a terra e la gioca coi piedi come un giocatore normale
function dropBall(g, k) {
  if (!g.cfg.gkHoldLimit || !g.gkHold || g.gkHold.id !== k.id || g.gkHold.t < 6) return false;
  const b = g.ball;
  // v51: la palla resta tra i piedi del portiere, che diventa un giocatore come gli altri (come col retropassaggio)
  g.gkHold = null; b.y = 0; b.vy = 0; b.vx = b.vz = 0;
  b.x = k.x + k.fx * 0.4; b.z = k.z + k.fz * 0.4;
  k.cool = 0; g.lastTouch = { team: k.team, id: k.id };
  g.lastKickBy = { team: k.team, id: k.id, kind: 'drop' };
  k.turnT = 0; k.turnAcc = 0; k.lastD8 = dir8(k.fx, k.fz);
  g.dribbler = k.id; k.gkFeet = true;
  g.events.push({ type: 'gkDrop' });
  return true;
}
function aiKeeper(g, k, dt) {
  const b = g.ball, c = g.cfg;
  const a = g.teams[k.team].attack;
  const z0 = ownGoalZ(g, k.team);
  if (g.gkHold && g.gkHold.id === k.id) {
    k.dvx = k.dvz = 0;
    g.gkHold.t += dt;
    if (dropBall(g, k)) return;
    if ((k.team === 1 || g.solo) && g.gkHold.t > 1.8) {
      const t = soloWants(g, k, 34) || bestForwardMate(g, k);
      g.gkHold = null; b.y = 0.8;
      if (t && rnd() < 0.6) { const d = norm(t.x - k.x, t.z - k.z); k.fx = d.x; k.fz = d.z; doKick(g, k, 'throw', 0.3, d, false, t); }
      else { const d = norm(-k.x * 0.1 + (rnd() - 0.5) * 0.6, a); k.fx = d.x; k.fz = d.z; doKick(g, k, 'punt', 0.4 + rnd() * 0.4, d, false); }
    }
    return;
  }
  if (g.mode === 'foul' || g.mode === 'card') { k.dvx = k.dvz = 0; return; }
  if (k.team === 0 && pkManual(g)) { // v115: rigore contro col portiere manuale: la leva lo sposta solo lungo la linea, il fuoco lo fa tuffare dal lato della leva (senza leva salto al centro)
    const inp = g.inp || {}, edge = !!inp.fire && !k.pkPrev; k.pkPrev = !!inp.fire;
    if (k.state !== 'run') { k.dvx = k.dvz = 0; return; }
    const lim = PITCH.goalW / 2 - 0.4, dx = inp.dx || 0;
    k.dvz = 0; k.dvx = (dx < 0 && k.x > -lim) || (dx > 0 && k.x < lim) ? Math.sign(dx) * 3.5 : 0;
    if (k.dvx) k.fx = 0, k.fz = a;
    /* v126: il fuoco premuto durante la rincorsa resta in attesa e il tuffo parte al tiro; il lato si legge fino a 0,1 s dopo il fuoco (se la direzione arriva un attimo dopo il fuoco non salta piu' al centro) */
    const sdNow = Math.abs(dx) > 0.38 ? Math.sign(dx) : 0;
    if (edge) { k.pkQ = 6; k.pkQs = sdNow; } else if (k.pkQ != null && sdNow && !k.pkQs) k.pkQs = sdNow;
    if (g.mode !== 'play' && k.pkQ != null) k.pkQ = 6; /* aspetta il tiro */
    let go = false, sd = 0;
    if (k.pkQ != null && g.mode === 'play') { k.pkQ--; if (k.pkQs || k.pkQ <= 0) { go = true; sd = k.pkQs || 0; k.pkQ = null; k.pkQs = 0; } }
    if (go) {
      if (sd) { k.state = 'dive'; k.diveTried = false; k.diveHit = false; k.st = 0.3; k.vx = sd * 2048 * SW_V; k.vz = 0; k.fx = sd; k.fz = 0; k.diveDir = sd; k.afterDive = true; k.diveHigh = g.ball.y > 5 * SW_Z; k.diveC = false; }
      else { k.state = 'dive'; k.diveTried = false; k.diveHit = false; k.st = 0.45; k.vx = k.vz = 0; k.fx = 0; k.fz = a; k.diveDir = 0; k.afterDive = true; k.diveHigh = true; k.diveC = true; }
      k.dvx = k.dvz = 0; g.events.push({ type: 'dive' });
    }
    return;
  }
  if (g.mode === 'restart') {
    if (g.restart.taker === k.id) {
      if (approachTaker(g, k, dt)) return;
      k.dvx = k.dvz = 0; k.x = g.restart.tx; k.z = g.restart.tz;
      // v39: rimessa dal fondo del computer come in SWOS: a volte aspetta che un compagno gli venga incontro al limite dell'area
      const r = g.restart;
      if (r.type === 'goalkick' && r.helper === undefined && sinceReady(g) > 0) {
        r.helper = null;
        if (rnd() < 0.55) {
          const end = Math.sign(r.tz) || 1;
          let best = null, bd = 1e9;
          for (const m of active(g)) if (m.team === k.team && m.role === 'DF') { const d = Math.hypot(m.x - r.tx, m.z - r.tz); if (d < bd) { bd = d; best = m; } }
          if (best) { r.helper = best.id; best.rt = { x: Math.sign(r.tx || 1) * (PITCH.boxW / 2 - 3), z: end * (HL - PITCH.boxD - 1.0) }; }
        }
      }
      if (sinceReady(g) > (r.helper != null ? 2.8 : 0.9)) aiRestartKick(g, k);
      return;
    }
    if ((g.restart.type === 'penalty' || g.restart.libero) && g.restart.team !== k.team) { k.dvx = k.dvz = 0; return; }
    goTo(g, k, 0, z0 + a * 1.2, 0.7); return;
  }
  if (k.state !== 'run') return;
  // v40: palla giocata dal compagno (retropassaggio): niente tuffo, il portiere ci va incontro e la gioca coi piedi
  if (g.mode === 'play' && g.lastTouch.team === k.team && g.lastTouch.id !== k.id && b.y < 1 && Math.abs(b.x) < PITCH.boxW / 2 && (b.z - z0) * a < PITCH.boxD) {
    // v46: punto della traiettoria dove arriva prima della palla (mai oltre la linea di porta)
    const ks = speedOf(g, k), bs = Math.hypot(b.vx, b.vz);
    let tx = b.x, tz = b.z;
    for (let t = 0; t <= 1.6; t += 0.05) {
      const dd = Math.max(0, bs * t - c.ballRollFric * t * t / 2), f = bs > 0.1 ? dd / bs : 0;
      const px = b.x + b.vx * f, pz = b.z + b.vz * f * c.vScale;
      tx = px; tz = pz;
      if (Math.hypot(px - k.x, pz - k.z) <= ks * t + 0.4) break;
    }
    if ((tz - z0) * a < 0.6) tz = z0 + a * 0.6;
    tx = clamp(tx, -PITCH.goalW / 2 - 2, PITCH.goalW / 2 + 2);
    goTo(g, k, tx, tz, 1); return;
  }
  // palla al piede del portiere: rinvio lungo
  if (g.mode === 'play' && (k.team === 1 || g.solo) && g.lastTouch.id === k.id && (g.time || 0) - (k.clearT || -9) > 1 && dist2(k, b) < 1.3 && b.y < 0.5 && Math.hypot(b.vx, b.vz) < 12 && !(k.team === 0 && g.controlled === k.id)) {
    const d = norm(-k.x * 0.15 + (rnd() - 0.5) * 0.8, a); k.fx = d.x; k.fz = d.z;
    doKick(g, k, 'punt', 0.3 + rnd() * 0.4, d, false); k.clearT = g.time || 0; return;
  }
  if (g.mode !== 'play') { goTo(g, k, clamp(b.x * 0.16, -2.6, 2.6), z0 + a * 1.4, 0.9); return; }
  // v48: in SWOS il portiere decide a ogni aggiornamento della squadra (25 volte al secondo), non a ogni fotogramma
  k.gkAcc = (k.gkAcc || 0) + dt;
  if (k.gkAcc < 0.04) return;
  k.gkAcc %= 0.04;
  gkSwos(g, k, dt);
}

// ---------- v47: portiere di SWOS (piazzamento, tuffo, presa, respinta) ----------
// contatore "a fotogrammi" come quello di SWOS: decide in modo pseudo-casuale chi prova la presa e quanto lungo e' il tuffo
// (il contatore di SWOS e' di fatto un numero casuale: qui lo estraiamo dal generatore del gioco)
// v48: come in SWOS e' il contatore dei fotogrammi (50 al secondo), con un punto di partenza casuale per partita:
// cosi' la lunghezza del tuffo cambia ogni 4 fotogrammi e non a ogni controllo
// v55: rigore in corso (resta vero anche se il tiro viene ricalcolato, finche' la palla non la tocca la difesa)
const pkManual = g => !!g.cfg.pkGuide && ((g.mode === 'restart' && g.restart && g.restart.type === 'penalty' && g.restart.team === 1) || (g.mode === 'play' && ((g.kick && g.kick.penalty && g.kick.team === 1 && !g.kick.touched) || (g.penLive && g.lastTouch.team === 1)))) && (!g.solo || g.players[g.solo.id].role === 'GK'); // v115 (v131: in carriera solo se sei il portiere)
const penOn = (g, k) => ((g.kick && g.kick.penalty && !g.kick.touched) || g.penLive) && g.lastTouch.team !== k.team && g.kick.team !== k.team;
const gkTick = g => { if (g.tickOff == null) g.tickOff = Math.floor(rnd() * 65536); return (Math.floor((g.time || 0) * 50) + g.tickOff) & 0xFFFF; };
// dove la palla attraversa il piano a distanza f dalla linea di porta di questo portiere (come UpdateBallVariables: solo gravita')
function gkCross(g, k, f) {
  const b = g.ball, c = g.cfg, a = g.teams[k.team].attack, z0 = ownGoalZ(g, k.team);
  const vf = b.vz * c.vScale * a;            // velocita' verso il campo (negativa = verso la porta)
  let x = b.x, y = b.y, z = b.z, vy = b.vy, t = 0;
  if ((z - z0) * a <= f) return { x, y, z, t: 0, past: true };
  if (vf > -6.68) return null;               // SWOS: meno di 1 unita'/fotogramma verso la porta = nessuna traiettoria
  while ((z - z0) * a > f && t < 3) { x += b.vx / 50; z += b.vz * c.vScale / 50; vy -= c.gravity / 50; y += vy / 50; t += 0.02; }
  return { x, y: Math.max(0, y), z, t };
}
function gkGo(k, x, z, sp, look) {
  const dx = x - k.x, dz = z - k.z, d = Math.hypot(dx, dz);
  if (d < 0.15) { k.dvx = k.dvz = 0; if (look) { const n = norm(look.x - k.x, look.z - k.z); k.fx = n.x; k.fz = n.z; } return; } // v166: arrivato al posto si gira verso la palla (restava di spalle)
  const v = Math.min(sp, d * 8);
  k.dvx = dx / d * v; k.dvz = dz / d * v; k.fx = dx / d; k.fz = dz / d;
}
function gkSwos(g, k, dt) {
  const b = g.ball, c = g.cfg, a = g.teams[k.team].attack, z0 = ownGoalZ(g, k.team);
  if (g.kick && g.kick.libero && !g.kick.touched && g.kick.team !== k.team && (g.time || 0) - (k.libT ?? (k.libT = g.time || 0)) < (k.libMiss ? 0.5 : 0.1)) { k.dvx = k.dvz = 0; return; } if (!(g.kick && g.kick.libero)) k.libT = null; // v168: tiro libero: un attimo di reazione, e qualche volta resta fermo
  const T = GK_T[SW_SKILL(gkSkill(k))], tick = gkTick(g), tickHi = (tick >> 4) & 15, tickDive = (tick >> 2) & 15;
  const fB = (b.z - z0) * a, fK = (k.z - z0) * a;               // distanza dalla linea di porta
  const inBox = Math.abs(b.x) < PITCH.boxW / 2 && fB >= -0.5 && fB < PITCH.boxD;
  const inSmall = inBox && Math.abs(b.x) < PITCH.smallW / 2 && fB < PITCH.smallD;
  const dist = dist2(k, b), high = b.y > 17 * SW_Z;           // oltre 17 unita' (3,9 m) non si gioca coi piedi
  const KSP = 1024 * SW_V;                                    // 13,3 m/s
  const halfway = () => ({ x: b.x / 2, z: z0 + a * fB / 2 });  // a meta' tra palla e porta, sulla linea palla-centro porta
  // fuori area, o palla giocata per ultimo da lui: piazzamento normale
  if (!inBox || g.lastTouch.id === k.id) { gkGo(k, clamp(b.x * 0.16, -2.6, 2.6), z0 + a * 1.4, KSP * 0.9, b); return; }
  const def = gkCross(g, k, fK), notHigh = gkCross(g, k, 6 * SW_UY), strike = gkCross(g, k, 0);
  let dest = null, sp = KSP, save = false;
  // A. palla alta che ricade in area: esce se e' a meta' strada rispetto alla palla
  if ((inSmall || tickHi < T.f3A) && b.y > 3 && b.vy < 0) {
    let lx = b.x, lz = b.z, vy = b.vy, y = b.y;
    while (y > 3 && vy > -60) { lx += b.vx / 50; lz += b.vz * c.vScale / 50; vy -= c.gravity / 50; y += vy / 50; }
    const lf = (lz - z0) * a;
    if (Math.abs(lx) < PITCH.boxW / 2 && lf > 1.3 && lf < PITCH.boxD && Math.hypot(k.x - lx, k.z - lz) * 2 <= Math.hypot(b.x - lx, b.z - lz)) { dest = { x: lx, z: lz }; sp = KSP; }
  }
  if (!dest) {
    const onTarget = strike && !strike.past && Math.abs(strike.x) <= PITCH.goalW / 2 + 0.9;
    if (!onTarget) {
      // C. non va in porta: chiude lo specchio / esce sulla palla vicina
      if (dist < 3 && !high) dest = { x: b.x, z: b.z };
      else if (high) { if (def && !def.past && def.y < 16 * SW_Z) dest = { x: def.x, z: def.z }; }
      else if (inSmall) { const h = halfway(); dest = { x: b.x, z: h.z }; sp = T.pos * SW_V; }
      else if (b.vz * a < 0) { dest = halfway(); sp = T.pos * SW_V; }
    } else {
      // D. tiro in porta
      if (dist < 3 && !high) { dest = { x: b.x, z: b.z }; save = true; }
      else if (dist <= 6 && !high) { dest = halfway(); sp = T.pos * SW_V; save = true; }
      else if (Math.hypot(b.vx, b.vz) > 512 * SW_V) save = true;
      else if (dist > 9.4 || b.y > 12 * SW_Z) { if (notHigh) dest = { x: notHigh.x, z: notHigh.z }; sp = T.ns * SW_V; }
      else dest = { x: b.x, z: b.z };
    }
  }
  if (save) {
    // F. parata: palla troppo alta -> si sposta piano dove passera'; poi decide se tuffarsi
    if (b.y > 16 * SW_Z) { if (notHigh) dest = { x: notHigh.x, z: notHigh.z }; sp = T.ns * SW_V; }
    else if (!dest && notHigh) { dest = { x: notHigh.x, z: notHigh.z }; sp = T.ns * SW_V; }
    if (def && !(g.kick && g.kick.libero && !g.kick.touched && k.libMiss) && !(g.solo && k.id === g.solo.id) && gkShouldDive(g, k, def, T, tickDive)) { gkDive(g, k, def, dist); return; }
  }
  if (dest) {
    if ((dest.z - z0) * a < 0.3) dest.z = z0 + a * 0.3;
    gkGo(k, dest.x, dest.z, sp);
  } else gkGo(k, clamp(b.x * 0.16, -2.6, 2.6), z0 + a * 1.4, KSP * 0.9);
}
// ShouldGoalkeeperDive di SWOS: si tuffa solo se camminando non ci arriva e la palla e' vicina (entro 24 unita')
function gkShouldDive(g, k, def, T, tickDive) {
  const b = g.ball, c = g.cfg, a = g.teams[k.team].attack;
  const dy = (b.z - k.z) * a / SW_UY;                          // unita' di SWOS davanti al portiere
  if (dy < 0) return dy >= -10;
  // v52: rigore (SWOS): si tuffa quando la palla e' a 12 unita' (a volte 20), il lato lo decide gkDive
  if (penOn(g, k)) return dy <= ((rnd() * 4 | 0) ? 12 : 20);
  if (dy > 24) return false;
  const vy = -b.vz * c.vScale * a / SW_UY / 50;                // unita'/fotogramma verso il portiere
  if (vy <= 0) return false;
  const framesY = dy / vy;
  const dxU = Math.abs(def.x - k.x) / SW_U, kvx = Math.abs(k.vx) / SW_UF;
  if (kvx < 0.02) return false;                                 // fermo in orizzontale: in SWOS non si tuffa
  if (dxU / kvx <= framesY) return false;                       // ci arriva di corsa
  const reach = GK_DIVE[T.idx[tickDive]];
  return dxU / reach >= framesY;
}
// GoalkeeperJumping: tuffo laterale veloce (2048) che frena in fretta; da vicino un balzo corto (1024)
function gkDive(g, k, def, dist) {
  let s = Math.sign(def.x - k.x) || 1;
  let sp = (dist <= 1.5 ? 1024 : 2048) * SW_V;
  if (penOn(g, k)) {
    if (k.team === 0 && g.cfg.pkGuide && g.pkSide) { s = g.pkSide; sp = 2048 * SW_V; }   // v51: sul rigore scegli tu il lato
    else { // SWOS: sul rigore il portiere sbaglia lato una volta su quattro (e si tuffa piu' piano)
      if (rnd() < PK_WRONG[pkRate(k)]) { s = -s; sp = 1280 * SW_V; } // v127: quanto spesso sbaglia lato dipende dalla dote (R3 = come prima, una volta su quattro)
    }
  }
  k.state = 'dive'; k.diveTried = false; k.diveHit = false; k.st = 0.3; k.vx = s * sp; k.vz = 0; k.fx = s; k.fz = 0; k.diveDir = s; k.afterDive = true;
  k.diveHigh = g.ball.y > 5 * SW_Z;
  g.events.push({ type: 'dive' });
}
// presa o respinta dopo il contatto del tuffo (tabelle field_2A / field_2C)
function gkDiveContact(g, k) {
  const b = g.ball, a = g.teams[k.team].attack, tick = gkTick(g), n = (tick >> 4) & 15;
  const T = GK_T[SW_SKILL(gkSkill(k))];
  k.diveHit = true;
  const sp0 = Math.hypot(b.vx, b.vz), sDir = k.diveDir || Math.sign(k.vx) || 1;
  const latH = (b.x - k.x) * sDir;            // >0 = verso le mani, <0 = verso le gambe
  k.vx -= k.vx / (k.diveHigh ? 4 : 2);
  if (g.lastShot && g.lastShot.team !== k.team) { g.stats[g.lastShot.team].onTarget++; { const sp0 = g.lastShot.id != null && g.players[g.lastShot.id]; if (sp0 && sp0.name === g.lastShot.name) pst(g, sp0).sot++; pst(g, k).sv++; if (g.kick && g.kick.penalty) pst(g, k).psv++; } }
  g.lastShot = null; passDone(g, k.team); g.kick.touched = true; g.kick.human = false;
  g.lastTouch = { team: k.team, id: k.id }; g.offCand = null;
  // v54: sulle gambe o sui piedi non si prende mai: la palla rimbalza piu' lenta, verso l'esterno e lontano dalla porta
  if (latH < -0.5) {
    const s = sp0 * (0.4 + (tick & 7) / 40), ox = Math.sign(b.x) || -sDir;
    const out = norm(ox * (0.8 + (tick & 3) * 0.15), a * 0.9);
    b.vx = out.x * s; b.vz = out.z * s; b.vy = 2 + (tick & 3) * 0.5;
    b.z = k.z + a * 0.25;
    g.events.push({ type: 'save', catch: false, feet: true });
    return;
  }
  // presa solo se arriva sulle mani (dalla meta' del corpo verso la direzione del tuffo)
  if (n < T.f2A && latH <= 6 * SW_U) { gkClaim(g, k);
    g.events.push({ type: 'save', catch: true }); return; }
  // v110 (SWOS §15.5): se il tiro stava entrando ("portiere battuto") le due fasce si scambiano, e la respinta controllata
  // lascia andare la palla verso il fondo deviata di lato (spesso fuori accanto al palo: calcio d'angolo); se era piazzato la palla
  // gli rallenta davanti andando verso la linea. Prima la respinta controllata tornava sempre verso il campo: angoli quasi mai
  const gz = -a * HL, tl = Math.abs(b.vz) > 0.5 && (gz - b.z) * b.vz > 0 ? (gz - b.z) / b.vz : -1, beaten = tl > 0 && Math.abs(b.x + b.vx * tl) < PITCH.goalW / 2 + 0.2;
  const band = (n - T.f2A) < T.f2C, controlled = beaten ? !band : band;
  if (controlled) {
    const s = Math.min(sp0 * 0.75, 1792 * SW_V), ux = b.vx / Math.max(sp0, 1), uz = b.vz / Math.max(sp0, 1);
    if (beaten) { const lat = (((tick & 15) << 7) - 960) / 1000; const out = norm(ux + lat, uz); b.vx = out.x * s; b.vz = out.z * s; } // continua verso il fondo, deviata
    else { const sh = 1 + ((tick >> 1) & 3) % 3, out = norm(ux * 0.6 + sDir * 0.5, uz); b.vx = out.x * s / (1 << sh) * 2; b.vz = out.z * s / (1 << sh) * 2; } // rallenta davanti al portiere, verso la linea
    b.z = k.z - a * 0.1; b.vy = Math.max(b.vy * 0.5, 1); g.events.push({ type: 'save', catch: false, ctl: true, beaten }); return;
  } else {
    // respinta "sparsa": torna verso il campo con uno scarto a caso
    const f = (tick & 16) ? 0.625 : 0.75, s = Math.min(sp0 * f, 1536 * SW_V);
    const sc = (((tick & 31) << 4) - 256) / 1000;
    const out = norm(b.vx / Math.max(sp0, 1) + sc, Math.abs(b.vz / Math.max(sp0, 1)) * a);
    b.vx = out.x * s; b.vz = out.z * s;
  }
  b.z = k.z + a * 0.2; b.vy = Math.max(b.vy, 2);
  g.events.push({ type: 'save', catch: false });
}
function gkClaim(g, k) {
  const a = g.teams[k.team].attack;
  g.gkHold = { id: k.id, t: 0 }; g.lastTouch = { team: k.team, id: k.id }; g.offCand = null;
  k.fx = 0; k.fz = a; k.vx = k.vz = 0;
  if (g.kick) { g.kick.touched = true; g.kick.spinT = -1; }
}

// ---------- fisica giocatori ----------
// v96: la rete non e' piu' 'fantasma': nessuno attraversa i lati o il fondo della porta (dentro la porta si puo' entrare dal davanti)
function goalNets(p) {
  const gw = PITCH.goalW / 2, D = 2.0, r = 0.3, sx = Math.sign(p.x) || 1, sz = Math.sign(p.z) || 1;
  let ax = Math.abs(p.x), az = Math.abs(p.z);
  if (az > HL && az < HL + D + r && ax > gw - r && ax < gw + r) { ax = (p.px ?? ax) < gw ? gw - r : gw + r; p.x = sx * ax; }     // reti laterali
  if (ax < gw + r && az > HL + D - r && az < HL + D + r) { az = (p.pz ?? az) < HL + D ? HL + D - r : HL + D + r; p.z = sz * az; } // rete di fondo
  p.px = ax; p.pz = az;
}
function movePlayers(g, dt) {
  const c = g.cfg;
  for (const p of g.players) {
    if (p.off) continue;
    if (c.pitchType === 'HAPPY' && g.mode === 'play' && p.state === 'run' && p.role !== 'GK') { const v = Math.hypot(p.vx, p.vz), pl = v > 4.5 && poolAt(g, p.x, p.z); // v117: Happy Hour: correndo nella birra si scivola
      if (pl && pl.beer && rnd() < dt * 1.6) { p.state = 'down'; p.st = 0.55; p.vx *= 0.6; p.vz *= 0.6; p.slip = true; if (g.dribbler === p.id) g.dribbler = null; g.events.push({ type: 'slip', id: p.id }); } }
    // v90: stanchezza: si consuma correndo (di piu' allo scatto), in una partita intera chi corre sempre arriva al rosso
    if (c.fatigue && g.mode === 'play' && p.role !== 'GK') {
      // v92: (a) resistenza dalle abilita' di SWOS (velocita' + contrasto); (b) scatti e scivolate stancano molto, da fermi si recupera un po'
      const v = Math.hypot(p.vx, p.vz), k = 240 / (2 * c.halfSeconds), res = clamp((sk(p, 'spd') + sk(p, 'tac')) / 2, 0, 1), mul = 1.25 - 0.5 * res;
      const r = Math.min(1, v / 8.5), use = 0.0006 + 0.0048 * r * r + (p.state === 'slide' ? 0.012 : 0);
      p.en = clamp((p.en ?? 1) - dt * k * (use * mul * 0.95 - (v < 1.5 ? 0.0009 : 0)), 0, 1); // v115: consumo un 5% piu' basso
    }
    p.cool -= dt; p.slideCool -= dt;
    if (p.state === 'slide') {
      p.st -= dt;
      const moving = p.st > (p.slideDown ?? (c.slideTime - c.slideMove));
      if (moving) { const sp = Math.hypot(p.vx, p.vz), ns = Math.max(0, sp - c.slideDecel * (c.pitchType === 'SPAZIO' ? 0.78 : 1) * dt); /* v90: nello spazio la scivolata va un po' piu' lunga */ if (sp > 0) { p.vx *= ns / sp; p.vz *= ns / sp; } }
      else { const f = Math.exp(-14 * dt); p.vx *= f; p.vz *= f; }
      if (p.st <= 0) { p.state = 'run'; }
    } else if (p.state === 'down') {
      p.st -= dt; p.vx *= 0.8; p.vz *= 0.8; if (p.st <= 0) { p.state = 'run'; p.hurt = 0; p.afterDive = false; }
      if (p.hurt > 0) p.hurt -= dt;
    } else if (p.state === 'dive') {
      // v47: tuffo di SWOS: frena di 112 a fotogramma; dopo 15 fotogrammi si rialza
      p.st -= dt;
      const sp = Math.hypot(p.vx, p.vz), ns = Math.max(0, sp - 112 * SW_V * 50 * dt);
      if (sp > 0) { p.vx *= ns / sp; p.vz *= ns / sp; }
      if (p.st <= 0) { if (p.diveC) { p.state = 'run'; p.diveC = false; p.afterDive = false; } else { p.state = 'down'; p.st = 0.25; } } // v115: dopo il salto al centro resta in piedi
    } else if (p.state === 'dhead') {
      p.st -= dt; p.hT = (p.hT || 0) + dt; const fr = dt * 50;
      const lg = c.pitchType === 'SPAZIO'; // v90: nello spazio il tuffo di testa vola piu' a lungo
      if (p.hT < (lg ? 0.36 : 0.26)) p.hU = Math.max(0, (p.hU || 0) - (lg ? 52 : 72) * fr); else p.hU = (p.hU || 0) * Math.pow(lg ? 0.65 : 0.5, fr);
      const v = p.hU * SW_V * (c.playerSpeed / 8.2), mv = p.hmv || { x: p.fx, z: p.fz };
      p.vx = mv.x * v; p.vz = mv.z * v;
      if (p.st <= 0) { p.state = 'down'; p.st = 0.15; }
    } else if (p.state === 'jhead') {
      p.st -= dt; p.vx *= 0.9; p.vz *= 0.9; if (p.st <= 0) p.state = 'run';
    } else if (p.state === 'bike') {
      p.st -= dt; p.vx = p.vz = 0; if (p.st <= 0) { p.state = 'down'; p.st = 0.6; }
    } else {
      if (p.state === 'header') { p.st -= dt; if (p.st <= 0) p.state = 'run'; }
      const ax = p.dvx - p.vx, az = p.dvz - p.vz, al = len(ax, az);
      const m = c.playerAccel * dt;
      if (al <= m) { p.vx = p.dvx; p.vz = p.dvz; } else { p.vx += ax / al * m; p.vz += az / al * m; }
    }
    p.x += p.vx * dt; p.z += p.vz * dt * c.vScale;
    goalNets(p);
    p.x = clamp(p.x, -HW - 3, HW + 3); p.z = clamp(p.z, -HL - 3, HL + 3);
    p.anim += len(p.vx, p.vz) * dt * 1.6;
  }
  const ps = active(g);
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const a = ps[i], b = ps[j];
    const dx = b.x - a.x, dz = b.z - a.z, d = len(dx, dz);
    if (d < 0.9 && g.mode === 'play') {
      for (const [s, o] of [[a, b], [b, a]]) {
        if (s.state === 'slide' && s.st > (s.slideDown ?? (g.cfg.slideTime - g.cfg.slideMove)) && o.team !== s.team && o.state === 'run' && !(g.gkHold && g.gkHold.id === o.id)) {
          // v86 (SWOS §14.2): si abbatte solo chi controlla il gioco per la sua squadra (o ha la palla), e c'e' fallo
          // solo se era vicino al pallone (entro ~3,8 m) e la scivolata non l'ha preso prima
          const oCtl = o.team === 0 ? g.controlled === o.id : (g.dribbler === o.id || dist2(o, g.ball) < 1.5);
          if (!oCtl) continue;
          o.state = 'down'; o.st = 1.0; g.events.push({ type: 'tackled' });
          if (!s.slideWonBall && dist2(o, g.ball) <= refOf(g).reach) {
            const behind = (s.fx * o.fx + s.fz * o.fz) > 0.5 && len(o.vx, o.vz) > 1;
            if (rnd() < (behind ? refOf(g).ignB : refOf(g).ign)) { g.events.push({ type: 'playon' }); continue; } /* v99: all'inglese: si lascia correre */
            foul(g, s, o, behind);
            return;
          }
        }
      }
    }
    if (d < 0.7 && d > 1e-4) {
      const push = (0.7 - d) / 2;
      a.x -= dx / d * push; a.z -= dz / d * push; b.x += dx / d * push; b.z += dz / d * push;
    }
  }
}

// ---------- pallone ----------
function ballTouches(g) {
  const b = g.ball, c = g.cfg;
  if (g.gkHold) {
    const k = g.players[g.gkHold.id];
    if (k.diveC && k.state === 'dive') { b.x = k.x; b.z = k.z + g.teams[k.team].attack * 0.3; b.y = 1.6; }
    else if ((k.state === 'dive' || k.state === 'down') && k.afterDive) { b.x = k.x + (k.diveDir || 1) * 0.6; b.z = k.z; b.y = 0.35; } // v54: in tuffo la palla resta nelle mani, a terra
    else { b.x = k.x + k.fx * 0.35; b.z = k.z + k.fz * 0.35; b.y = 1.0; }
    b.vx = b.vy = b.vz = 0;
    return;
  }
  if (g.mode !== 'play') return;
  for (const k of active(g)) {
    if (k.role !== 'GK' || (k.state !== 'run' && k.state !== 'dive')) continue;
    const a = g.teams[k.team].attack, z0 = ownGoalZ(g, k.team);
    const fB = (b.z - z0) * a;
    const inBox = Math.abs(b.x) < PITCH.boxW / 2 && fB < PITCH.boxD && fB > -1;
    if (!inBox) continue;
    // palla dei compagni: come in SWOS il portiere non la prende con le mani (la gioca coi piedi);
    // col retropassaggio spento la rimessa laterale e il colpo di testa del compagno si possono prendere
    const ownBall = g.lastTouch.team === k.team && g.lastTouch.id !== k.id &&
      (c.backpass || !(g.lastKickBy && g.lastKickBy.team === k.team && (g.lastKickBy.kind === 'throw' || g.lastKickBy.kind === 'header')));
    if (g.lastTouch.id === k.id || ownBall) continue;
    if (g.gkBeaten && g.gkBeaten.id === k.id) continue;          // v88: battuto nel duello: la palla gli passa oltre
    if (gkDuel(g, k)) continue;
    if (k.state === 'dive') {
      // v47: contatto del corpo in tuffo (SWOS: finestra larga quanto la figura, entro 7 unita' in profondita', palla sotto 20)
      if (k.feet || k.diveHit || b.vz * a >= 0) continue;
      // v48: in SWOS il contatto del tuffo si controlla solo quando la squadra del portiere si aggiorna (25 volte al secondo):
      // una palla veloce puo' attraversare la fascia di 7 unita' tra due controlli
      const f50 = Math.floor((g.time || 0) * 50);
      if (f50 === k.diveChk || (f50 & 1) !== k.team) continue;
      k.diveChk = f50;
      const lat = b.x - k.x, dir = Math.sign(k.vx) || 1;
      if (k.diveC) { if (Math.abs(lat) < 1.1 && Math.abs(k.z - b.z) <= 7 * SW_UY && b.y <= 26 * SW_Z) { k.diveDir = Math.sign(lat) || 1; gkDiveContact(g, k); k.diveDir = 0; return; } continue; } // v115: salto al centro: prende i tiri centrali, anche alti
      const xr = !penOn(g, k) ? 0 : k.team === 0 ? PK_REACH[pkRate(k)] : pkRate(k) >= 4 && Math.hypot(b.vx, b.vz) < 34.5 ? PK_REACH[pkRate(k)] * 0.7 : 0, okX = dir < 0 ? (lat > -0.7 - xr && lat < 2.3) : (lat < 0.7 + xr && lat > -2.3); // v127: allungo del pararigori; il computer (R4 e R5) arriva solo sui rigori non troppo forti: quelli forti e angolati entrano sempre
      if (okX && Math.abs(k.z - b.z) <= 7 * SW_UY && b.y <= 20 * SW_Z) { gkDiveContact(g, k); return; }
      continue;
    }
    // v47: palla tra i piedi o all'altezza del petto (entro 8,5 unita', sotto 12): il portiere la raccoglie
    if (dist2(k, b) <= 8.5 * SW_U && b.y <= 12 * SW_Z) {
      if (g.lastShot && g.lastShot.team !== k.team) { g.stats[g.lastShot.team].onTarget++; { const sp0 = g.lastShot.id != null && g.players[g.lastShot.id]; if (sp0 && sp0.name === g.lastShot.name) pst(g, sp0).sot++; pst(g, k).sv++; if (g.kick && g.kick.penalty) pst(g, k).psv++; } }
      g.lastShot = null; passDone(g, k.team);
      gkClaim(g, k); g.kick.human = false;
      g.events.push({ type: 'save', catch: true });
      return;
    }
    // presa al volo di una palla alta (cross): tra 12 e 22 unita' di altezza, vicina, nel turno giusto del contatore
    const tickHi = (gkTick(g) >> 4) & 15, T = GK_T[SW_SKILL(gkSkill(k))];
    const inSmall = Math.abs(b.x) < PITCH.smallW / 2 && fB < PITCH.smallD;
    if ((inSmall || tickHi < T.f3A) && b.y > 12 * SW_Z && b.y <= 22 * SW_Z && dist2(k, b) <= 1.6) {
      g.lastShot = null; passDone(g, k.team);
      if (tickHi < T.f30) { gkClaim(g, k); g.events.push({ type: 'save', catch: true }); }
      else { // GoalkeeperDeflectedBall: pugno lontano dalla porta
        const t = gkTick(g), d1 = ((t >> 2) & 15) - T.f34;
        const spd = (d1 < 0 ? 1536 : (d1 - T.f36) < 0 ? 1024 : 512) + ((t & 511) - 256);
        const out = norm((((t & 31) << 5) - 512) / 1000, a);
        b.vx = out.x * spd * SW_V; b.vz = out.z * spd * SW_V; b.vy = (0.75 + (((t & 127) << 8) - 16384) / 65536) * SW_DZ;
        g.lastTouch = { team: k.team, id: k.id }; g.kick.touched = true; g.kick.human = false;
        g.events.push({ type: 'save', catch: false });
      }
      return;
    }
  }
  // colpi di testa in corso: contatto solo se il tempo e' giusto
  for (const p of active(g)) {
    if ((p.state !== 'dhead' && p.state !== 'jhead') || p.headDone) continue;
    const d = dist2(p, b);
    // v86 (SWOS): il tuffo colpisce solo nei primi 8 fotogrammi, entro ~1,1 m, con la palla tra 8 e 15 unita' (1,8-3,4 m)
    const ok = p.state === 'dhead' ? ((p.hT || 0) <= 0.19 && d < 1.1 && b.y >= 1.8 && b.y <= 3.45) : (d < 0.85 && b.y > 1.3 && b.y < 2.8);
    if (ok) { headerHit(g, p); return; }
  }
  let best = null, bd = 1e9;
  const kk = g.kick, through = kk && kk.human && g.inp && g.inp.fire && kk.t < 1.5 && !kk.touched && g.mode === 'play';
  for (const p of active(g)) {
    if (p.cool > 0 || p.state === 'down' || p.state === 'dive' || p.state === 'dhead' || p.state === 'jhead' || p.state === 'bike') continue;
    if (through && p.team === kk.team && p.role !== 'GK') continue; // tasto tenuto: passa tra i compagni
    // v51: chi ha la palla al piede non viene "spinto" dai compagni che gli passano addosso (in SWOS la palla la tocca solo chi la controlla)
    if (g.dribbler != null && g.dribbler !== p.id && g.players[g.dribbler].team === p.team) continue;
    const d = dist2(p, b);
    if (p.state === 'slide' && p.st < (p.slideDown ?? (g.cfg.slideTime - g.cfg.slideMove))) continue; // a terra: non tocca piu' il pallone
    // v81: chi riceve un passaggio della sua squadra lo stoppa anche se gli passa un po' di lato (prima la palla gli sfilava accanto)
    const recv = g.passTo && g.passTo.id === p.id && g.lastTouch.team === p.team && g.mode === 'play', me = recv && g.solo && p.id === g.solo.id; // v140: per il tuo giocatore lo stop e' piu' generoso
    const r = p.state === 'slide' ? 0.8 + 0.4 * sk(p, 'tac') : me ? 1.9 : recv ? 1.5 : 0.75;
    if (d < r && b.y < (p.state === 'slide' ? 0.6 : me ? 1.2 : recv ? 0.9 : 0.45) && d < bd) { bd = d; best = p; }
  }
  if (!best) return;
  const p = best;
  if (checkOffside(g, p)) return;
  passDone(g, p.team); g.lastShot = null;
  const sp = len(p.vx, p.vz);
  const ballSp = Math.hypot(b.vx, b.vz);
  const ctl = sk(p, 'ctl');
  if (g.kick) g.kick.touched = true;
  if (p.state === 'slide') {
    // v52: scivolata di SWOS: la palla parte dritta o di 45 gradi verso la leva (mai in mezzo), rasoterra,
    // alla velocita' della scivolata x1,25 (computer x1); col colpetto ("stab") piu' piano; poi chi scivola rallenta
    let dir = { x: p.fx, z: p.fz };
    const human = p.id === g.controlled && p.team === 0;
    const i = human ? (g.inp || {}) : null;
    if (i && (i.dx || i.dz)) {
      const n = norm(i.dx, i.dz), dot = n.x * p.fx + n.z * p.fz, cr = p.fx * n.z - p.fz * n.x;
      if (Math.abs(dot) < Math.cos(Math.PI / 8)) dir = rotate(dir, Math.sign(cr) * Math.PI / 4);
    }
    const ps = Math.hypot(p.vx, p.vz);
    let bs;
    if (human && p.slideHold !== undefined && p.slideHold < 0.08 && !(g.inp && g.inp.fire)) { const rest = ps / 2; bs = rest * 1.5; p.vx *= 0.5; p.vz *= 0.5; }
    else { bs = human ? ps * 1.25 : ps; p.vx *= 0.5; p.vz *= 0.5; }
    bs = Math.max(bs, 3);
    b.vx = dir.x * bs * g.cfg.ballSpeed; b.vz = dir.z * bs * g.cfg.ballSpeed; b.spin = 0; if (b.vy > 0) b.vy = 0;
    p.cool = 0.4; p.slideWonBall = true; g.events.push({ type: 'tackleWon', id: p.id }); pst(g, p).tk++; /* v100 */
    // v85: niente stop sbagliati a caso: in SWOS chi tocca il pallone lo controlla sempre
  } else if (sp > 1.5) {
    // palla al piede come in SWOS: resta a 30-50 cm, la spinta e' appena superiore alla corsa
    const cc = clamp(ctl * c.ballControl, 0, 1.3);
    // curve: fino a 45 gradi si tiene sempre; 90 gradi dipende da controllo e velocita'; inversione quasi sempre persa
    const dd = p.dribDir;
    if (dd && g.lastTouch.id === p.id) {
      const cosA = dd.x * p.fx + dd.z * p.fz;
      const spF = sp / speedOf(g, p);
      let keep = 1;
      // v39: come in SWOS i giocatori tecnici girano su se stessi tenendo palla (dribbling a 360 gradi)
      // v40: senza avversari addosso la palla resta al piede anche girando su se stessi; la si perde col contrasto
      const press = nearestOpponent(g, p).d < 2.5;
      if (cosA < -0.5) keep = press ? clamp(0.35 + cc * 0.4 - spF * 0.1, 0.1, 0.8) : 1; // inversione
      else if (cosA < 0.5) keep = press ? clamp(0.7 + cc * 0.3 - spF * 0.1, 0.4, 0.97) : 1;                              // circa 90 gradi
      if (rnd() > keep) {
        // la palla continua per la sua strada: il giocatore la lascia indietro
        p.cool = 0.3; p.dribDir = null;
        return;
      }
    }
    // v87: palla al piede di SWOS (§12.4): la palla va alla velocita' del giocatore piu' un piccolo scarto che dipende
    // dal controllo (130 unita' per il peggiore, 32 per il migliore, a fotogrammi alterni) e si ritocca subito:
    // prima la spinta la mandava avanti, rotolava e il giocatore "andava a singhiozzo"
    const near = 0.3;
    const delta = (130 - 14 * Math.round(ctl * 7)) * SW_V * 0.5;
    const push = Math.max(sp + delta, 2.5);
    b.vx = p.fx * push; b.vz = p.fz * push; b.vy = 0; b.spin = 0;
    b.x = p.x + p.fx * near; b.z = p.z + p.fz * near;
    p.cool = 0.04;
    p.dribDir = { x: p.fx, z: p.fz };
    if (g.dribbler !== p.id) { p.turnT = 0; p.turnAcc = 0; p.lastD8 = dir8(p.fx, p.fz); }
    g.dribbler = p.id; // v40: palla al piede: gira insieme al giocatore (dribbling a 360 gradi)
  } else {
    b.vx *= 0.25; b.vz *= 0.25; b.vy = 0; b.spin = 0;
    b.x = p.x + p.fx * 0.45; b.z = p.z + p.fz * 0.45;
    p.cool = 0.05;
  }
  g.kick.human = false; g.kick.t = 99;
  g.lastTouch = { team: p.team, id: p.id };
}

// v51: dribbling di SWOS: ogni volta che giri con la palla al piede (25 controlli al secondo, uno per ogni
// ottavo di giro) si somma un "giro"; se lasci la leva si azzera; oltre la soglia del controllo di palla
// (4 per il piu' scarso, 21 per il piu' bravo) la palla ti scappa e per un attimo non la riprendi
const SW_TURN = [4, 5, 6, 8, 11, 14, 17, 21];
function swTurnLoss(g, p, dt) {
  const sp = Math.hypot(p.vx, p.vz);
  if (sp < 1) { p.turnT = 0; p.lastD8 = dir8(p.fx, p.fz); return false; }
  p.turnAcc = (p.turnAcc || 0) + dt;
  while (p.turnAcc >= 0.04) {
    p.turnAcc -= 0.04;
    const d = dir8(p.fx, p.fz);
    if (p.lastD8 != null && d >= 0 && d !== p.lastD8) {
      const st = Math.min((d - p.lastD8 + 8) % 8, (p.lastD8 - d + 8) % 8);
      p.turnT = (p.turnT || 0) + st;
    }
    if (d >= 0) p.lastD8 = d;
  }
  const lim = SW_TURN[SW_SKILL(clamp(sk(p, 'ctl') * g.cfg.ballControl, 0, 1))];
  if ((p.turnT || 0) < lim) return false;
  p.turnT = 0; p.cool = Math.max(p.cool || 0, 0.32);   // 8 aggiornamenti di SWOS senza poterla toccare
  g.events.push({ type: 'turnLoss', id: p.id }); pst(g, p).lo++;
  return true;
}

function moveBall(g, inp, dt) {
  const b = g.ball, c = g.cfg, k = g.kick;
  if (g.gkHold) return;
  k.t += dt;
  // ---- v44: effetto dopo il calcio, come SWOS (ApplyBallAfterTouch) ----
  // la finestra dura 10 aggiornamenti della squadra (25 al secondo = 0,4 s). Il lato dell'effetto si sceglie
  // la prima volta che la leva esce dalla direzione del tiro e poi resta; spinge di piu' all'inizio (5,4,3,2...).
  // Al quarto aggiornamento (0,16 s) la leva decide l'altezza: indietro = palombella, di lato/al centro = un po' piu' alta.
  if (k.dest && !k.touched && k.spinT >= 0) {
    k.spinAcc += dt;
    while (k.spinAcc >= 0.04 && k.spinT >= 0) {
      k.spinAcc -= 0.04;
      const lever = k.ai ? aiLever(k) : dir8(inp.dx, inp.dz);
      const diff = lever >= 0 ? ((k.d8 - lever) & 7) : -1;
      if (!k.side && diff > 0 && diff !== 4) k.side = diff < 4 ? 1 : 2;
      if (k.side) {
        const m = SW_SPIN_MULT[k.spinT] * (k.penalty ? 0.35 : 1) * (c.curve / 24); // il cursore 'Effetto' lo regola (24 = SWOS)
        const bd = k.shot ? k.d8 : dir8(b.vx, b.vz);
        const tbl = k.shot ? SW_KICK_SPIN : SW_PASS_SPIN, i = Math.max(0, bd) * 4 + (k.side === 1 ? 0 : 2);
        k.dest.x += tbl[i] * m * SW_U; k.dest.z += tbl[i + 1] * m * SW_U * c.vScale;
      }
      if (k.shot && k.spinT === 4 && !k.penalty) {
        let arm = 0; // 1 normale, 2 alta
        if (lever < 0 || diff === 2 || diff === 6) arm = 1; else if (diff >= 3 && diff <= 5) arm = 2;
        if (arm) {
          let sp = (arm === 2 ? 2688 : 2560);
          if (k.d8 === 0 || k.d8 === 4) sp -= sp / 4; else if (k.d8 % 2) sp = sp - sp / 4 + sp / 8;
          k.sp = sp * SW_V * c.ballSpeed;
          b.vy = (arm === 2 ? 2.0 : 1.375) * SW_DZ;
          if (arm === 2) k.lob = true;
        }
      }
      if (!k.shot && !k.longPass && (lever < 0 || diff === 2 || diff === 6 || (diff >= 3 && diff <= 5))) {
        k.longPass = true; k.sp = Math.hypot(b.vx, b.vz) * 1.125;
      }
      k.spinT++; if (k.spinT >= 10) k.spinT = -1;
    }
  }
  // ---- v44: la palla corre sempre verso il suo punto di arrivo (come SWOS): cosi' l'effetto la fa girare ----
  let sp = k.sp != null ? k.sp : Math.hypot(b.vx, b.vz);
  k.sp = null;
  if (k.dest && !k.touched && sp > 0.01) {
    const n = norm(k.dest.x - b.x, (k.dest.z - b.z) / c.vScale);
    b.vx = n.x * sp; b.vz = n.z * sp;
  } else if (sp > 0) { const cur = Math.hypot(b.vx, b.vz) || 1; b.vx *= sp / cur; b.vz *= sp / cur; }
  // attrito di SWOS: velocita' tolta in modo costante (sul prato di piu', in aria di meno)
  {
    const cur = Math.hypot(b.vx, b.vz); let f = b.y > 0.02 ? c.ballAirFric : c.ballRollFric;
    const inPool = c.poolPhysics && b.y < 0.2 && poolAt(g, b.x, b.z);
    if (inPool) f += cur * (inPool.lava ? 0.55 : 0.85);   // v81: l'acqua (o la lava) frena la palla in proporzione alla velocita'
    const nsp = Math.max(0, cur - f * dt);
    if (cur > 0) { b.vx *= nsp / cur; b.vz *= nsp / cur; }
  }
  // gravita' e rimbalzi di SWOS
  if (b.y > 0 || b.vy > 0) b.vy -= c.gravity * dt;
  const pz = b.z;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt * c.vScale;
  if (b.y <= 0) {
    b.y = 0;
    if (b.vy < -0.625 * SW_DZ) { b.vy = -b.vy * c.bounce; b.vx *= c.bounceH; b.vz *= c.bounceH;
      if (c.poolPhysics && poolAt(g, b.x, b.z)) { b.vy *= 0.45; b.vx *= 0.8; b.vz *= 0.8; g.events.push({ type: 'splash', x: b.x, z: b.z }); } } // v81: rimbalzo attutito
    else b.vy = 0;
  }
  if (b.y < 0.05 && Math.hypot(b.vx, b.vz) < 0.15) { b.vx = b.vz = 0; }
  // v40: dribbling a 360 gradi come in SWOS: finche' il giocatore ha la palla al piede, quando gira la palla
  // gira con lui (resta davanti ai piedi); la perde solo se un avversario la tocca o se la calcia
  if (g.dribbler != null && g.mode === 'play') {
    const dp = g.players[g.dribbler];
    if (!dp || dp.off || g.lastTouch.id !== dp.id || dp.state !== 'run' || b.y > 0.3 || dist2(dp, b) > 1.4) g.dribbler = null;
    else if (swTurnLoss(g, dp, dt)) g.dribbler = null;   // v51: girato troppo con la palla: la perde (SWOS)
    else {
      const sp = Math.hypot(dp.vx, dp.vz);
      const rx = b.x - dp.x, rz = b.z - dp.z, rl = Math.hypot(rx, rz) || 1;
      if (sp > 1 && (rx * dp.fx + rz * dp.fz) / rl < 0.8) {
        const near = 0.4;
        b.x = dp.x + dp.fx * near; b.z = dp.z + dp.fz * near;
        const push = Math.max(sp * 1.05, 2.5);
        b.vx = dp.fx * push; b.vz = dp.fz * push; b.spin = 0;
      }
    }
  }

  // barriera: il pallone basso rimbalza sui giocatori della barriera (anche appena calciato)
  if (g.mode === 'play' && b.y < 1.9) {
    for (const p of active(g)) {
      if (p.team === g.lastTouch.team || p.state === 'down' || p.role === 'GK') continue;
      if (!(p.wallT > 0 && (g.time || 0) - p.wallT < 1.5)) continue;   // v52: solo chi era in barriera (prima anche il portiere: autogol)
      if (k.t < 0.6 && dist2(p, b) < 0.45 && Math.hypot(b.vx, b.vz) > 12) {
        const n = norm(b.x - p.x, b.z - p.z);
        b.vx = n.x * 8 + (rnd() - 0.5) * 4; b.vz = n.z * 8; b.vy = 2.4; b.spin = 0;
        g.lastTouch = { team: p.team, id: p.id }; g.kick.human = false; g.lastShot = null; g.pendingPass = null;
        g.events.push({ type: 'block' });
        break;
      }
    }
  }

  if (g.mode === 'play' && Math.abs(pz) <= HL && Math.abs(b.z) > HL) {
    const gw = PITCH.goalW / 2;
    const hitPost = Math.abs(Math.abs(b.x) - gw) < 0.2 && b.y < PITCH.goalH + 0.1;
    const hitBar = Math.abs(b.x) < gw + 0.1 && Math.abs(b.y - PITCH.goalH) < 0.16;
    if (hitPost || hitBar) {
      b.z = Math.sign(b.z) * (HL - 0.05); b.vz = -b.vz * 0.6; if (hitBar) b.vy = -Math.abs(b.vy) * 0.5;
      b.spin = 0; g.kick.human = false;
      g.events.push({ type: hitBar ? 'bar' : 'post' });
    }
  }
  if (g.mode === 'goal') {
    const lim = HL + 1.8;
    if (Math.abs(b.z) > lim) { b.z = Math.sign(b.z) * lim; b.vz = 0; }
    if (Math.abs(b.x) > PITCH.goalW / 2 - 0.1 && Math.abs(b.z) > HL) { b.x = Math.sign(b.x) * (PITCH.goalW / 2 - 0.1); b.vx = 0; }
    if (b.y > PITCH.goalH - 0.1) { b.y = PITCH.goalH - 0.1; b.vy = 0; }
    b.vx *= 0.9; b.vz *= 0.9;
  }
}

// v40: la palla che esce si vede uscire: continua la sua corsa oltre la linea finche' lo schermo non e' nero
function saveOutBall(g, b) { g.outBall = { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz }; }
function moveOutBall(g, dt, oo) {
  const o = oo || g.outBall, c = g.cfg; if (!o) return;
  if (o.y > 0 || o.vy > 0) o.vy -= c.gravity * dt;
  o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt * c.vScale;
  if (o.y <= 0) { o.y = 0; if (o.vy < -0.625 * SW_DZ) { o.vy = -o.vy * c.bounce; o.vx *= c.bounceH; o.vz *= c.bounceH; } else o.vy = 0; }
  { const cur = Math.hypot(o.vx, o.vz), nsp = Math.max(0, cur - (o.y > 0.02 ? c.ballAirFric : c.ballRollFric * 1.5) * dt); if (cur > 0) { o.vx *= nsp / cur; o.vz *= nsp / cur; } }
  if (Math.abs(o.x) > HW + 4 || Math.abs(o.z) > HL + 4) { o.vx = o.vz = 0; o.x = clamp(o.x, -HW - 4, HW + 4); o.z = clamp(o.z, -HL - 4, HL + 4); } // cartelloni
}
function shownBall(g) { if (g.wball) return g.wball; return g.outBall && g.mode === 'restart' && g.restart && !g.restart.placed ? g.outBall : g.ball; }
// v103: dopo il fischio di fine tempo la palla continua a rimbalzare finche' si ferma; poi l'arbitro entra, la raccoglie e la porta via
function startWhistleBall(g) {
  const b = g.ball; g.wball = { x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz };
  // v104: l'arbitro entra dal punto fuori campo piu' vicino alla palla (fuori inquadratura), la raccoglie di corsa ed esce con i giocatori
  const sx = Math.sign(b.x) || -1, sz = Math.sign(b.z) || 1, dSide = HW - Math.abs(b.x), dEnd = HL - Math.abs(b.z);
  const st = g.fref ? { x: g.fref.x, z: g.fref.z } : dSide <= dEnd ? { x: sx * (HW + 7), z: b.z } : { x: b.x, z: sz * (HL + 7) }; // v105: con l'arbitro in campo parte da dov'e'
  g.bref = { x: st.x, z: st.z, fx: -Math.sign(st.x - b.x) || 0, fz: -Math.sign(st.z - b.z) || 0, state: 'wait', t: 0 };
}
function stepWhistleBall(g, dt) {
  const o = g.wball, r = g.bref; if (!o) return;
  if (!r || r.state !== 'carry') moveOutBall(g, dt, o);
  if (!r) return; r.t += dt;
  const stopped = o.y < 0.03 && Math.hypot(o.vx, o.vz) < 0.4;
  const walk = (tx, tz, sp) => { const dx = tx - r.x, dz = tz - r.z, d = Math.hypot(dx, dz); if (d < 0.15) return true; const v = Math.min(sp, d / dt); r.x += dx / d * v * dt; r.z += dz / d * v * dt; r.fx = dx / d; r.fz = dz / d; return false; };
  if (r.state === 'wait') { if (stopped || r.t > 0.8) { r.state = 'go'; r.t = 0; } } // v106: non aspetta che la palla si fermi del tutto
  else if (r.state === 'go') { o.vx *= 0.9; o.vz *= 0.9; if (walk(o.x - 0.35, o.z, 8.5) || r.t > 9) { r.state = 'pick'; r.t = 0; } }
  else if (r.state === 'pick') { if (r.t > 0.3) { r.state = 'carry'; r.t = 0; } }
  else if (r.state === 'carry') { o.x = r.x + r.fz * 0.3; o.z = r.z - r.fx * 0.3; o.y = 0.9; o.vx = o.vz = o.vy = 0; const via = r.x > -HW + 1.2 && Math.abs(r.z) > 1.6 ? { x: -HW + 2.5, z: 0 } : { x: TUNNEL_IN.x - 2, z: 0 }; /* v106: prima al centro davanti al tunnel, poi dentro (niente piu' attraverso le panchine) */ if ((walk(via.x, via.z, 7) && via.x < -HW) || r.t > 12) { g.bref = null; g.wball = null; } }
}
function checkBallOut(g) {
  const b = g.ball;
  if (g.so && g.so.phase === 'kicked') { // v76: rigori finali: dentro e' gol, fuori e' sbagliato, niente rimesse
    if (Math.abs(b.z) > HL + 0.11) { soResult(g, Math.abs(b.x) < PITCH.goalW / 2 && b.y < PITCH.goalH); return; }
    if (Math.abs(b.x) > HW + 0.11) { soResult(g, false); return; }
    return;
  }
  if (Math.abs(b.x) > HW + 0.11) {
    const team = g.lastTouch.team === 0 ? 1 : 0;
    saveOutBall(g, b);
    setRestart(g, 'throw', team, Math.sign(b.x) * HW, clamp(b.z, -HL + 1, HL - 1));
    g.events.push({ type: 'out' });
    return;
  }
  if (Math.abs(b.z) > HL + 0.11) {
    const end = Math.sign(b.z);
    if (Math.abs(b.x) < PITCH.goalW / 2 && b.y < PITCH.goalH) {
      const scorer = g.teams[0].attack === end ? 0 : 1;
      g.score[scorer]++;
      if (g.lastShot && g.lastShot.team === scorer) { g.stats[scorer].onTarget++; const sp0 = g.lastShot.id != null && g.players[g.lastShot.id]; if (sp0 && sp0.name === g.lastShot.name) pst(g, sp0).sot++; }
      let assistId = null; { const lt = g.players[g.lastTouch.id]; // v110: gol, autogol, assist e gol subiti per le pagelle
        if (lt && lt.team === scorer) { pst(g, lt).g++; const A = g.lastAssist; if (A && A.team === scorer && A.name !== lt.name && (g.time || 0) - A.t < 8) { const ap = g.players.find(q => q.team === scorer && q.name === A.name); if (ap) { pst(g, ap).a++; assistId = ap.id; } } }
        else if (lt) { const lk = g.lastKickBy && g.players[g.lastKickBy.id]; if (lk && lk.team === scorer && (lt.role === 'GK' || lk.kind === 'shot')) pst(g, lk).g++; else pst(g, lt).og++; } // respinta o deviazione dopo un tiro: il gol e' di chi ha tirato
        for (const q of active(g)) if (q.team !== scorer) pst(g, q).ga++; g.lastAssist = null; }
      g.lastShot = null; g.pendingPass = null;
      g.mode = 'goal'; g.modeT = 0;
      g.restart = { type: 'kickoff', team: 1 - scorer, taker: -1 };
      g.hold.on = false;
      { const lt = g.players[g.lastTouch.id], lk = g.lastKickBy && g.players[g.lastKickBy.id]; // v116: palla entrata dopo la parata o una deviazione su tiro: gol di chi ha tirato (non autogol)
        const by = lt && lt.team !== scorer && lk && lk.team === scorer && (lt.role === 'GK' || g.lastKickBy.kind === 'shot') ? lk.id : g.lastTouch.id;
        g.events.push({ type: 'goal', team: scorer, by, assist: assistId }); }
      { const lt = g.players[g.lastTouch.id], lk = g.lastKickBy && g.players[g.lastKickBy.id];
        const hero = lt && lt.team === scorer ? lt : (lk && lk.team === scorer ? lk : active(g).filter(q => q.team === scorer && q.role !== 'GK').sort((a2, b2) => dist2(a2, b) - dist2(b2, b))[0]);
        if (g.train) { for (const q of g.players) q.mood = null; g.hero = null; } else setMoods(g, scorer, hero); } /* v124: in allenamento niente esultanze */
      return;
    }
    const defending = g.teams[0].attack === -end ? 0 : 1;
    const sx = Math.sign(b.x) || 1;
    saveOutBall(g, b);
    if (g.lastTouch.team === defending) {
      setRestart(g, 'corner', 1 - defending, sx * (HW - CKX()), end * (HL - CKZ()));
      g.stats[1 - defending].corners++;
    } else {
      setRestart(g, 'goalkick', defending, sx * (PITCH.smallW / 2 - 0.6), end * (HL - PITCH.smallD + 0.3));
    }
    g.events.push({ type: 'out' });
  }
}

// v76: supplementari: due tempi da 15' (un terzo di un tempo normale, anche in secondi veri)
const halfSec = g => g.half > g.cfg.periods ? g.cfg.halfSeconds / 3 : g.cfg.halfSeconds;
const perMin = g => g.half > g.cfg.periods ? g.cfg.periodMinutes / 3 : g.cfg.periodMinutes;
const baseMin = g => g.half <= g.cfg.periods ? (g.half - 1) * g.cfg.periodMinutes : g.cfg.periods * g.cfg.periodMinutes + (g.half - g.cfg.periods - 1) * g.cfg.periodMinutes / 3;
function matchMinute(g) {
  const pm = perMin(g);
  const m = Math.min(pm, Math.floor(g.clock / halfSec(g) * pm));
  return baseMin(g) + m;
}
// v30: minuto con il recupero: "30+2" se annunciato, fermo a "30" se a sorpresa
function matchClockText(g) {
  const pm = perMin(g), base = baseMin(g) + pm;
  const over = Math.floor(g.clock / halfSec(g) * pm) - pm;
  if (g.extra != null && over >= 0) return g.cfg.stoppageShow ? `${base}+${Math.min(over + 1, g.extra)}` : `${base}`;
  return `${matchMinute(g)}`;
}

// v110: pagelle di fine partita, da 3 a 10 coi mezzi voti, come sui giornali: si parte da 6 e conta quello che si e' fatto in campo.
// Chi gioca meno di 20 minuti e non fa niente di importante prende s.v. (senza voto)
function ratings(g) {
  const out = [], sc = g.score, len = Math.max(1, ...Object.values(g.pst || {}).map(P => P.t)); // minuti rispetto al tempo di gioco vero (90')
  for (const k in (g.pst || {})) { const P = g.pst[k], min = Math.round(P.t / len * 90), why = [];
    const key = P.g || P.a || P.rc || P.pc || P.og || P.psv; if (min < 1 && !key) continue;
    if (min < 20 && !key) { out.push({ ...P, min, v: null, why: 's.v.' }); continue; }
    const gk = P.role === 'GK', df = P.role === 'DF', mf = P.role === 'MF', w = min < 45 ? 0.6 : 1;
    let v = 6;
    if (P.g) { v += P.g * 1.0; why.push(P.g + (P.g > 1 ? ' gol' : ' gol')); }
    if (P.a) { v += P.a * 0.6; why.push(P.a + (P.a > 1 ? ' assist' : ' assist')); }
    if (!gk) { v += Math.min(0.5, P.sot * 0.15); if (P.pa >= 5) v += clamp((P.pok / P.pa - 0.7) * 2, -0.5, 0.5) * w; v += Math.min(0.6, P.tk * 0.15); v -= Math.min(0.4, P.lo * 0.05); v -= P.fo * 0.1;
      if (P.tk >= 2) why.push(P.tk + ' contrasti vinti'); if (P.pa >= 8) why.push(Math.round(P.pok / P.pa * 100) + '% passaggi'); if (P.sot && !P.g) why.push(P.sot + ' tiri in porta'); }
    if (gk) { v += Math.min(1.5, P.sv * 0.25) - P.ga * 0.5; if (P.sv) why.push(P.sv + (P.sv > 1 ? ' parate' : ' parata')); if (P.ga) why.push(P.ga + ' gol subiti'); if (P.psv) { v += 1; why.push('rigore parato'); } if (!P.ga && min >= 60) { v += 0.6; why.push('porta inviolata'); } }
    else if (df) { v -= P.ga * 0.35; if (!P.ga && min >= 60) { v += 0.5; why.push('nessun gol subito'); } }
    else if (mf) v -= P.ga * 0.1;
    if (P.yc) { v -= 0.3 * P.yc; why.push('ammonito'); } if (P.rc) { v -= 1.5; why.push('espulso'); } if (P.pc) { v -= 0.7; why.push('rigore causato'); } if (P.og) { v -= 1; why.push('autogol'); }
    v += sc[P.team] > sc[1 - P.team] ? 0.2 : sc[P.team] < sc[1 - P.team] ? -0.2 : 0;
    v = clamp(Math.round(v * 2) / 2, 3, 10);
    out.push({ ...P, min, v, why: why.slice(0, 3).join(', ') || (v >= 6 ? 'partita ordinata' : 'partita opaca') }); }
  const ro = { GK: 0, DF: 1, MF: 2, FW: 3 };
  out.sort((a, b) => a.team - b.team || (ro[a.role] ?? 4) - (ro[b.role] ?? 4) || a.num - b.num);
  const best = out.filter(r => r.v != null).sort((a, b) => b.v - a.v || b.g - a.g || b.a - a.a)[0]; if (best) best.mvp = true;
  return out;
}

return {BENCH,C5,C5_ROLES,C5_TACTICS,CELEB_T,DEFAULTS,DIFFICULTIES,FADE,PITCH,PITCHES,PITCH_KEYS,REFEREES,SKILLS,SUB_GAP,SUB_LINE,TACTICS,TAC_GRID,TRAIN,TUNNEL_IN,VERSION,WALK_OFF,cancelSub,createGame,enterAt,flushSubs,gkSwapOK,matchClockText,matchMinute,pkRate,poolAt,pst,quantize8,ratings,requestSub,setRandom,setSolo,setTactic,setTeamLevel,setupTraining,shownBall,soKeeper,soloAdd,soloVerdict,statsView,step,swapPlayers,tacMirror,tacXY,tacticShape};};

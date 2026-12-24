// v131: maglie disegnate squadra per squadra (casa e trasferta): stagione 25/26. Niente stemmi ne' sponsor.
// Ogni divisa: shirt = colore base; stripes = secondo colore principale (solo se pesa quanto il primo: serve per capire quando due maglie si somigliano);
// pat = disegni sul busto; slv = maniche; trim = colletto; acc = colore che accompagna (stemmino, bandiere).
// Busto: x da -0.5 a 0.5 (0 = davanti al centro, +-0.25 = fianchi, +-0.5 = dietro al centro), y da 0 (spalle) a 1 (vita).
const W = 0xf4f4f4, K = 0x1b1b1b, B = 0x2350c8, N = 0x1b2a5e, R = 0xd8262a, G = 0x7a1f2b, Y = 0xf2d21e, A = 0x7eb6e8, V = 0x5b2a86, E = 0x2e8b3a, O = 0xf07818, S = 0x9a9a9a, C = 0xf0e8d4;
const NAP = 0x3f9fe2, ROMA = 0x8b1a1a;
const p = (shirt, shorts, socks, x = {}) => ({ type: x.stripes != null ? 2 : 0, shirt, stripes: shirt, shorts, socks, cols: [0, 0], ...x });
export const KITS = {
  // ---------- Serie A 25/26 ----------
  OROBICA: { away: p(C, C, C, { pat: [['fade', [K, B], 8, 0.35, 1]], acc: B, trim: K }) },
  FELSINA: { away: p(W, W, W, { pat: [['pins', [R, N], 10, 0.01]], acc: R, trim: N }) },
  CASTEDDU: { home: p(R, B, B, { stripes: B, pat: [['quarters', R, B]], slv: { c: [R, B] }, trim: B }), away: p(W, W, W, { pat: [['centre', [R, W, B], 0.06]], acc: R, trim: R }) },
  CREMONA: { away: p(W, W, W, { pat: [['sides', [R, S], 0.035]], slv: { ops: [['cuff', R], ['cuff2', S]] }, acc: R, trim: R }) },
  AMBROSIANA: { away: p(W, W, W, { pat: [['lattice', [0xbcd6ee, A], 0.01]], acc: B, trim: B }) },
  FIRENZE: { home: p(V, V, V, { pat: [['sides', [W], 0.055]], acc: W, trim: W }), away: p(W, W, W, { slv: { ops: [['cuff', V]] }, acc: V, trim: V }) },
  ZEBRE: { away: p(0x8fc3dc, 0x8fc3dc, 0x8fc3dc, { pat: [['shoulders', 0xd8e84a, 0.23]], slv: { ops: [['line', 0xd8e84a, 0.4]] }, acc: 0xd8e84a, trim: 0xd8e84a }) },
  AQUILE: { away: p(0xf1efe6, 0xf1efe6, 0xf1efe6, { slv: { ops: [['cuff', N]] }, acc: N, trim: N }) },
  SALENTO: { home: p(Y, B, R, { pat: [['fade', [R], 7, 0.45, 1]], acc: R, trim: R }), away: p(W, W, W, { pat: [['band', 0.36, 0.24, [R, Y, Y, Y, B]]], slv: { ops: [['cuff', Y]] }, acc: Y, trim: Y }) },
  GRIFONE: { home: p(R, N, N, { stripes: N, pat: [['halves', R, N]], slv: { c: [N, R], ops: [['cuff', Y]] }, trim: Y }), away: p(W, W, W, { pat: [['cross', R, 0.075, 0.42, 0.15]], acc: R, trim: R }) },
  DIAVOLI: { away: p(W, W, W, { slv: { ops: [['cuff', R], ['cuff2', K]] }, acc: R, trim: R }) },
  PARTENOPE: { home: p(NAP, W, NAP, { acc: W, trim: W }), away: p(0xf1ebdc, 0xf1ebdc, 0xf1ebdc, { slv: { ops: [['cuff', 0xc9a040]] }, acc: 0xc9a040, trim: 0xc9a040 }) },
  DUCALE: { home: p(W, W, W, { pat: [['cross', K, 0.085, 0.4, 0.17]], slv: { ops: [['cuff', Y], ['cuff2', B]] }, acc: K, trim: K }), away: p(Y, B, Y, { stripes: B, pat: [['hoops', 8, Y, B]], trim: B }) },
  LARIO: { home: p(B, W, B, { acc: W, trim: W }), away: p(W, W, W, { pat: [['shoulders', B, 0.22], ['sides', [B], 0.035]], acc: B, trim: B }) },
  LUPI: { home: p(ROMA, ROMA, ROMA, { pat: [['sides', [Y], 0.03]], slv: { ops: [['line', Y, 0.5]] }, acc: Y, trim: Y }), away: p(O, O, O, { pat: [['bolt', ROMA]], acc: ROMA, trim: ROMA }) },
  TORRE: { away: p(Y, Y, Y, { slv: { ops: [['cuff', K], ['cuff2', B]] }, acc: B, trim: K }) },
  NEROVERDI: { away: p(0xf6f1e2, 0xf6f1e2, 0xf6f1e2, { pat: [['sides', [E], 0.045]], slv: { ops: [['cuff', K]] }, acc: E, trim: K }) },
  TORO: { away: p(W, W, W, { pat: [['sides', [G], 0.055]], slv: { ops: [['veins', G]] }, acc: G, trim: G }) },
  FRIULI: { home: p(K, K, K, { pat: [['pins', [W], 8, 0.03]], slv: { ops: [['cuff', S]] }, acc: W, trim: S }), away: p(0xa9cbe6, 0xa9cbe6, 0xa9cbe6, { pat: [['shards', [W, 0x7fb0d8]]], slv: { ops: [['cuff', N]] }, acc: N, trim: N }) },
  SCALIGERI: { home: p(B, B, B, { pat: [['sides', [Y], 0.03]], slv: { ops: [['cuff', Y]] }, acc: Y, trim: Y }), away: p(0xf8e71c, 0xf8e71c, 0xf8e71c, { slv: { ops: [['cuff', B]] }, acc: B, trim: B }) },
  // ---------- Liga 25/26 ----------
  FRANJIRROJOS: { home: p(W, W, W, { pat: [['sash', [R], 0.17]], acc: R, trim: R }), away: p(R, R, R, { pat: [['bolt', K]], slv: { ops: [['cuff', K]] }, acc: K, trim: K }) },
  GRANOTAS: { away: p(W, W, W, { stripes: B, pat: [['stripes', 8, B, W]], trim: B }) },
  LEONES: { away: p(N, N, N, { pat: [['shoulders', 0x35c4c0, 0.22]], slv: { ops: [['cuff', 0x35c4c0]] }, acc: 0x35c4c0, trim: 0x35c4c0 }) },
  COLCHONEROS: { away: p(N, N, N, { pat: [['sidebolt', Y]], acc: Y, trim: Y }) },
  BLAUGRANA: { away: p(0xd9b45a, 0xd9b45a, 0xd9b45a, { slv: { ops: [['cuff', 0x3a1f7a]] }, acc: 0x3a1f7a, trim: 0x3a1f7a }) },
  CELESTES: { away: p(N, N, N, { pat: [['sash', [W], 0.17]], acc: W, trim: W }) },
  BERMELLONS: { home: p(0xc01f2a, K, K, { pat: [['centre', [K], 0.07]], slv: { ops: [['cuff', K]] }, acc: K, trim: K }), away: p(W, W, W, { pat: [['centre', [R, K, R], 0.09]], slv: { ops: [['cuff', K]] }, acc: R, trim: K }) },
  SUBMARINO: { home: p(Y, Y, Y, { slv: { ops: [['cuff', B]] }, acc: B, trim: B }), away: p(C, C, C, { slv: { ops: [['cuff', G]] }, acc: G, trim: G }) },
  CARBAYONES: { home: p(B, W, B, { slv: { ops: [['cuff', 0xd9b45a]] }, acc: W, trim: 0xd9b45a }), away: p(B, B, B, { stripes: Y, pat: [['stripes', 8, B, Y]], trim: B }) },
  ONYAR: { home: p(W, W, W, { pat: [['pins', [R], 12, 0.026]], acc: R, trim: R }), away: p(Y, Y, Y, { slv: { ops: [['cuff', K]] }, acc: K, trim: K }) },
  BABAZORROS: { away: p(W, W, W, { pat: [['drops', [K, B], 0.62]], acc: B, trim: B }) },
  VERDIBLANCOS: { home: p(E, W, E, { stripes: W, trim: W }), away: p(A, A, A, { pat: [['sash', [E, W, E], 0.24]], slv: { ops: [['cuff', E]] }, acc: E, trim: E }) },
  ROJILLOS: { home: p(R, N, N, { acc: N, trim: N }), away: p(E, E, E, { slv: { ops: [['cuff', R]] }, acc: R, trim: R }) },
  MERENGUES: { away: p(N, N, N, { acc: W, trim: W }) },
  DONOSTIA: { away: p(0x3a3d42, 0x3a3d42, 0x3a3d42, { pat: [['sides', [0xc4c8cc], 0.045], ['shoulders', 0xc4c8cc, 0.21]], acc: 0xc4c8cc, trim: 0xc4c8cc }) },
  NERVION: { home: p(W, W, K, { slv: { ops: [['cuff', R]] }, acc: R, trim: R }), away: p(R, R, R, { slv: { ops: [['cuff', W]] }, acc: W, trim: W }) },
  FRANJIVERDES: { home: p(W, W, W, { pat: [['band', 0.38, 0.2, [E]]], acc: E, trim: E }), away: p(K, K, K, { pat: [['chev', [E, W, E], 0.3]], slv: { ops: [['cuff', E]] }, acc: E, trim: E }) },
  PERICOS: { away: p(C, C, C, { slv: { ops: [['cuff', B]] }, acc: B, trim: B }) },
  TURIA: { home: p(W, K, W, { slv: { ops: [['cuff', O]] }, acc: K, trim: K }), away: p(0xc0281e, 0xc0281e, 0xc0281e, { slv: { ops: [['cuff', O]] }, acc: O, trim: O }) },
  AZULONES: { home: p(B, B, B, { acc: W, trim: W }), away: p(R, R, R, { acc: W, trim: W }) },
  // ---------- Serie B 25/26 ----------
  GALLETTI: { home: p(W, R, W, { acc: R, trim: R, slv: { ops: [['cuff', R]] } }), away: p(R, R, R, { acc: W, trim: W }) },
  TRICOLLI: { home: p(Y, R, Y, { stripes: R, pat: [['stripes', 10, R, Y]], slv: { c: [R, R] }, trim: Y }), away: p(W, W, W, { pat: [['band', 0.38, 0.18, [R, Y]]], acc: R, trim: R }) },
  REGIA: { home: p(G, B, G, { acc: W, trim: W }), away: p(W, W, W, { slv: { ops: [['cuff', G]] }, acc: G, trim: G }) },
  CAVALLUCCI: { home: p(W, K, W, { acc: K, trim: K, slv: { ops: [['cuff', K]] } }), away: p(K, K, K, { acc: W, trim: W }) },
  CANARINI: { home: p(Y, B, Y, { acc: B, trim: B, slv: { ops: [['cuff', B]] } }), away: p(N, Y, N, { acc: Y, trim: Y }) },
  BRIANZA: { home: p(R, R, R, { pat: [['centre', [W], 0.03]], acc: W, trim: W }), away: p(W, W, W, { pat: [['centre', [R], 0.03]], acc: R, trim: R }) },
  MARMIFERI: { home: p(B, B, B, { acc: Y, trim: Y, slv: { ops: [['cuff', Y]] } }), away: p(W, W, W, { pat: [['band', 0.38, 0.18, [Y, B]]], acc: B, trim: B }) },
  VALDELSA: { home: p(B, W, B, { acc: W, trim: W }), away: p(W, B, W, { acc: B, trim: B }) },
  CIOCIARI: { home: p(Y, B, Y, { acc: B, trim: B, slv: { c: [B, B] } }), away: p(W, W, W, { pat: [['sides', [B, Y], 0.04]], acc: B, trim: B }) },
  PANORMUS: { home: p(0xf4a6c8, 0xf4a6c8, 0xf4a6c8, { acc: 0xe8619f, trim: 0xe8619f }), away: p(0x141a30, 0x141a30, 0x141a30, { acc: 0xf4a6c8, trim: 0xf4a6c8, slv: { ops: [['cuff', 0xf4a6c8]] } }) },
  DELFINI: { home: p(W, W, W, { stripes: A, pat: [['stripes', 10, A, W]], trim: B }), away: p(N, N, N, { acc: A, trim: A }) },
  VIRGILIANI: { home: p(W, W, W, { pat: [['sash', [R], 0.18]], acc: R, trim: R }), away: p(R, R, R, { pat: [['sash', [W], 0.18]], acc: W, trim: W }) },
  PATAVIUM: { home: p(W, W, W, { slv: { ops: [['cuff', R]] }, acc: R, trim: R }), away: p(R, R, R, { acc: W, trim: W }) },
  DORIANI: { home: p(B, W, B, { pat: [['band', 0.36, 0.26, [W, R, K, W]]], acc: W, trim: W }), away: p(W, B, W, { pat: [['band', 0.36, 0.26, [B, R, K, B]]], acc: B, trim: B }) },
  CHIAVARI: { home: p(W, W, A, { stripes: A, pat: [['stripes', 10, A, W]], trim: A }), away: p(O, O, O, { acc: G, trim: G }) },
  AQUILOTTI: { home: p(W, K, W, { slv: { ops: [['cuff', K]] }, acc: K, trim: K }), away: p(K, W, K, { acc: W, trim: W }) },
  VESPE: { home: p(Y, B, Y, { stripes: B, pat: [['stripes', 10, B, Y]], trim: B }), away: p(W, W, W, { pat: [['band', 0.38, 0.2, [Y, B]]], acc: B, trim: B }) },
  DOLOMITI: { home: p(W, R, W, { slv: { c: [R, R] }, acc: R, trim: R }), away: p(K, K, K, { acc: R, trim: R }) },
  LAGUNA: { home: p(K, K, K, { slv: { ops: [['cuff', O], ['cuff2', E]] }, acc: O, trim: O }), away: p(W, W, W, { slv: { ops: [['cuff', O], ['cuff2', E]] }, acc: O, trim: K }) },
  IRPINIA: { home: p(E, E, E, { acc: W, trim: W, slv: { ops: [['cuff', W]] } }), away: p(W, W, W, { pat: [['band', 0.4, 0.14, [E]]], acc: E, trim: E }) },
  // ---------- Europa 25/26 ----------
  HIGHBURY: { home: p(R, W, W, { slv: { c: [W, W], ops: [['cuff', R]] }, acc: W, trim: W }), away: p(N, N, N, { pat: [['bolt', 0x4a86d8]], acc: S, trim: S }) },
  'KINGS ROAD': { home: p(B, B, W, { acc: W, trim: W }), away: p(C, C, 0x4a6a55, { pat: [['centre', [0x4a6a55, C, 0x4a6a55, C, R, C, R], 0.09]], slv: { ops: [['cuff', 0x4a6a55], ['cuff2', R]] }, acc: 0x4a6a55, trim: 0x4a6a55 }) },
  MERSEYSIDE: { home: p(0xc8102e, 0xc8102e, 0xc8102e, { acc: W, trim: W, slv: { ops: [['cuff', W]] } }), away: p(C, K, C, { acc: R, trim: R }) },
  SKYBLUES: { home: p(A, W, A, { pat: [['sash', [W], 0.1]], acc: W, trim: W }), away: p(K, K, K, { acc: S, trim: S }) },
  TRAFFORD: { home: p(R, W, K, { acc: K, trim: K, slv: { ops: [['cuff', K]] } }), away: p(0xe6dcf0, 0xe6dcf0, 0xe6dcf0, { acc: V, trim: V }) },
  TYNESIDE: { home: p(W, K, K, { stripes: K, pat: [['stripes', 10, K, W]], slv: { c: [K, K] }, trim: K }), away: p(0x2f6f5a, 0x2f6f5a, 0x2f6f5a, { acc: W, trim: W }) },
  'WHITE LANE': { home: p(W, N, W, { acc: N, trim: N, slv: { ops: [['cuff', N]] } }), away: p(K, K, K, { acc: S, trim: S }) },
  VILLANS: { home: p(G, W, A, { slv: { c: [A, A] }, acc: A, trim: A }), away: p(K, K, K, { acc: G, trim: G }) },
  BAVARIA: { home: p(R, R, R, { pat: [['chev', [0xb01020], 0.35]], acc: W, trim: W }), away: p(W, W, W, { acc: R, trim: R, slv: { ops: [['cuff', R]] } }) },
  WESTFALIA: { home: p(Y, K, Y, { pat: [['pins', [K], 8, 0.014]], slv: { ops: [['cuff', K]] }, acc: K, trim: K }), away: p(0xdfe2e4, 0xdfe2e4, 0xdfe2e4, { pat: [['shards', [0xe6f03a, K]]], acc: K, trim: K }) },
  ADLER: { home: p(R, K, K, { stripes: K, pat: [['stripes', 12, K, R]], trim: K }), away: p(W, W, W, { acc: R, trim: K }) },
  WERKSELF: { home: p(K, K, K, { pat: [['pins', [R], 10, 0.025]], slv: { ops: [['cuff', R]] }, acc: R, trim: R }), away: p(0xf7e3e6, 0xf7e3e6, 0xf7e3e6, { slv: { ops: [['cuff', R]] }, acc: R, trim: R }) },
  PARISII: { home: p(N, N, N, { pat: [['centre', [W, R, W], 0.13]], acc: R, trim: W }), away: p(W, W, W, { pat: [['centre', [N, R, N], 0.05]], acc: R, trim: N }) },
  PHOCEENS: { home: p(W, W, W, { slv: { ops: [['cuff', 0x4db8e8]] }, acc: 0x4db8e8, trim: 0x4db8e8 }), away: p(N, N, N, { pat: [['cross', 0x4db8e8, 0.075, 0.42, 0.15]], slv: { ops: [['cuff', 0x4db8e8]] }, acc: W, trim: 0x4db8e8 }) },
  PRINCIPATO: { home: p(W, W, W, { stripes: R, pat: [['diagonal', R]], slv: { c: [R, W] }, trim: R }), away: p(N, N, N, { acc: Y, trim: Y }) },
  GODENZONEN: { home: p(W, W, W, { pat: [['centre', [R], 0.2]], acc: R, trim: R }), away: p(N, N, N, { acc: A, trim: A }) },
  BOEREN: { home: p(R, K, W, { stripes: W, pat: [['stripes', 10, R, W]], slv: { c: [R, R] }, trim: K }), away: p(K, K, K, { acc: R, trim: R }) },
  'DE KUIP': { home: p(R, K, K, { stripes: W, pat: [['halves', R, W]], slv: { c: [R, W] }, trim: K }), away: p(K, K, K, { acc: E, trim: E }) },
  LEOES: { home: p(E, K, E, { stripes: W, pat: [['hoops', 9, E, W]], trim: E }), away: p(K, K, K, { acc: E, trim: E, slv: { ops: [['cuff', E]] } }) },
  AGUIAS: { home: p(0xd01424, W, R, { acc: W, trim: W }), away: p(W, W, W, { acc: R, trim: R, slv: { ops: [['cuff', R]] } }) },
  DRAGOES: { home: p(W, B, W, { stripes: B, pat: [['stripes', 8, B, W]], trim: B }), away: p(0xf5a48e, 0xf5a48e, 0xf5a48e, { pat: [['sides', [N], 0.03]], acc: N, trim: N }) },
  BLAUWZWART: { home: p(B, K, K, { stripes: K, pat: [['stripes', 10, K, B]], trim: K }), away: p(W, W, W, { acc: B, trim: B }) },
  'SAINT GILLES': { home: p(Y, B, Y, { slv: { c: [B, B] }, acc: B, trim: B }), away: p(W, W, W, { pat: [['band', 0.38, 0.14, [Y, B]]], acc: B, trim: B }) },
  ASLAN: { home: p(0xf5a623, 0xa01020, 0xa01020, { stripes: 0xa01020, pat: [['halves', 0xa01020, 0xf5a623]], slv: { c: [0xf5a623, 0xa01020] }, trim: 0xa01020 }), away: p(W, W, W, { slv: { ops: [['cuff', 0xa01020], ['cuff2', 0xf5a623]] }, acc: 0xa01020, trim: 0xa01020 }) },
  THRYLOS: { home: p(R, R, R, { stripes: W, pat: [['stripes', 10, R, W]], slv: { c: [R, R] }, trim: W }), away: p(N, N, N, { acc: R, trim: R }) },
  KOBENHAVN: { home: p(W, W, W, { slv: { ops: [['cuff', B]] }, acc: B, trim: B }), away: p(K, K, K, { acc: W, trim: W }) },
  ARTICO: { home: p(Y, Y, Y, { acc: K, trim: K, slv: { ops: [['cuff', K]] } }), away: p(W, K, W, { acc: Y, trim: K }) },
  PRAHA: { home: p(R, W, W, { stripes: W, pat: [['halves', R, W]], slv: { c: [R, W] }, trim: R }), away: p(K, K, K, { acc: R, trim: R }) },
  AFRODITE: { home: p(B, B, B, { acc: W, trim: W, slv: { ops: [['cuff', W]] } }), away: p(W, W, W, { acc: B, trim: B }) },
  KARABAKH: { home: p(K, K, K, { slv: { ops: [['cuff', W]] }, acc: W, trim: W }), away: p(W, W, W, { acc: K, trim: K }) },
  STEPPA: { home: p(Y, K, Y, { stripes: K, pat: [['stripes', 8, K, Y]], trim: K }), away: p(W, W, W, { acc: Y, trim: K }) },
  PARKHEAD: { home: p(0x178a43, W, W, { stripes: W, pat: [['hoops', 9, 0x178a43, W]], trim: W }), away: p(K, K, K, { acc: E, trim: E, slv: { ops: [['cuff', E]] } }) },
  // v133: campionati esteri: le divise vengono dai dati di SWOS (world2526.js); qui solo quelle che la sua tavolozza non sa fare
  VIOLETS: { home: p(V, V, V, { acc: W, trim: W }) }, PUCELA: { home: p(V, W, V, { stripes: W, pat: [['stripes', 10, V, W]], trim: V }) }, EWOOD: { home: p(B, W, B, { stripes: W, pat: [['halves', B, W]], slv: { c: [W, B] }, trim: B }) },
  // ---------- nazionali ----------
  N_ITALIA: { home: p(0x1f5fc4, W, 0x1f5fc4, { slv: { ops: [['cuff', E], ['cuff2', R]] }, acc: W, trim: W }), away: p(W, B, W, { acc: B, trim: B }) },
  N_FRANCIA: { home: p(0x223a8c, W, R, { acc: R, trim: W }), away: p(W, 0x223a8c, W, { acc: 0x223a8c, trim: 0x223a8c }) },
  N_SPAGNA: { home: p(0xc8102e, N, N, { slv: { ops: [['cuff', Y]] }, acc: Y, trim: Y }), away: p(C, C, C, { acc: R, trim: R }) },
  N_GERMANIA: { home: p(W, K, W, { pat: [['band', 0.36, 0.15, [K, R, Y]]], acc: K, trim: K }), away: p(N, N, N, { acc: A, trim: A }) },
  N_INGHILTERRA: { home: p(W, N, W, { acc: N, trim: N }), away: p(R, W, R, { acc: W, trim: W }) },
  N_PORTOGALLO: { home: p(0xb8121f, E, 0xb8121f, { slv: { ops: [['cuff', E]] }, acc: E, trim: E }), away: p(W, W, W, { pat: [['band', 0.38, 0.14, [E, R]]], acc: E, trim: E }) },
  N_OLANDA: { home: p(O, W, O, { acc: K, trim: K }), away: p(N, N, N, { acc: O, trim: O }) },
  N_BELGIO: { home: p(0xc8102e, 0xc8102e, 0xc8102e, { slv: { ops: [['cuff', K], ['cuff2', Y]] }, acc: K, trim: K }), away: p(A, 0x7a5230, W, { acc: W, trim: W }) },
  N_CROAZIA: { home: p(W, W, B, { stripes: R, pat: [['checks', R]], slv: { c: [R, W] }, trim: B }), away: p(N, N, N, { acc: R, trim: R }) },
  N_SVIZZERA: { home: p(R, W, R, { acc: W, trim: W }), away: p(W, W, W, { acc: R, trim: R }) },
  N_DANIMARCA: { home: p(0xc8102e, W, 0xc8102e, { slv: { ops: [['cuff', W]] }, acc: W, trim: W }), away: p(W, 0xc8102e, W, { acc: R, trim: R }) },
  N_SVEZIA: { home: p(Y, B, Y, { slv: { ops: [['cuff', B]] }, acc: B, trim: B }), away: p(N, N, N, { acc: Y, trim: Y }) },
  N_NORVEGIA: { home: p(R, W, N, { pat: [['cross', W, 0.09, 0.42, 0.18], ['cross', N, 0.045, 0.42, 0.09]], acc: N, trim: W }), away: p(W, N, W, { acc: N, trim: N }) },
  N_POLONIA: { home: p(W, R, W, { acc: R, trim: R }), away: p(R, W, R, { acc: W, trim: W }) },
  N_SERBIA: { home: p(0xb8202a, 0xb8202a, 0xb8202a, { acc: B, trim: W }), away: p(W, W, W, { acc: R, trim: B }) },
  N_TURCHIA: { home: p(W, W, W, { pat: [['band', 0.38, 0.2, [R]]], acc: R, trim: R }), away: p(R, R, R, { pat: [['band', 0.38, 0.2, [W]]], acc: W, trim: W }) },
  N_ARGENTINA: { home: p(W, K, W, { stripes: A, pat: [['stripes', 10, A, W]], trim: K }), away: p(N, N, N, { acc: A, trim: A }) },
  N_BRASILE: { home: p(Y, B, W, { slv: { ops: [['cuff', E]] }, acc: E, trim: E }), away: p(B, W, B, { acc: Y, trim: Y }) },
  N_URUGUAY: { home: p(A, K, K, { acc: K, trim: W }), away: p(W, W, W, { acc: A, trim: A }) },
  N_COLOMBIA: { home: p(Y, B, R, { slv: { ops: [['cuff', R], ['cuff2', B]] }, acc: B, trim: B }), away: p(K, K, K, { acc: Y, trim: Y }) },
  N_MESSICO: { home: p(0x1a7a4a, W, R, { acc: R, trim: W }), away: p(W, W, W, { acc: E, trim: E }) },
  N_STATI_UNITI: { home: p(W, N, W, { pat: [['sides', [R, N], 0.04]], acc: N, trim: N }), away: p(N, N, N, { acc: R, trim: R }) },
  N_GIAPPONE: { home: p(0x1a3fa0, W, 0x1a3fa0, { acc: W, trim: W }), away: p(W, W, W, { pat: [['bolt', 0x8fb4e8]], acc: B, trim: B }) },
  // v154: America, Africa e Asia
  N_ECUADOR: { home: p(Y, 0x1f3f8f, R, { acc: B, trim: B }), away: p(0x1f3f8f, W, 0x1f3f8f, { acc: Y, trim: Y }) },
  N_CANADA: { home: p(R, R, R, { acc: W, trim: W, slv: { ops: [['cuff', W]] } }), away: p(W, W, W, { acc: R, trim: R }) },
  N_SENEGAL: { home: p(W, W, W, { pat: [['band', 0.38, 0.14, [E, Y, R]]], acc: E, trim: E }), away: p(0x1a7a4a, 0x1a7a4a, 0x1a7a4a, { acc: Y, trim: Y }) },
  N_COSTA_AVORIO: { home: p(O, W, 0x1a7a4a, { acc: 0x1a7a4a, trim: 0x1a7a4a }), away: p(W, W, W, { acc: O, trim: O }) },
  N_NIGERIA: { home: p(0x1a8a4a, W, 0x1a8a4a, { slv: { ops: [['cuff', W]] }, acc: W, trim: W }), away: p(W, 0x1a8a4a, W, { acc: E, trim: E }) },
  N_GHANA: { home: p(W, W, W, { acc: K, trim: K, slv: { ops: [['cuff', K]] } }), away: p(Y, Y, Y, { acc: K, trim: R }) },
  N_ALGERIA: { home: p(W, W, W, { acc: E, trim: E, slv: { ops: [['cuff', E]] } }), away: p(0x1a8a4a, 0x1a8a4a, 0x1a8a4a, { acc: W, trim: W }) },
  N_CAMERUN: { home: p(0x14784a, R, Y, { acc: Y, trim: Y, slv: { ops: [['cuff', R]] } }), away: p(Y, Y, Y, { acc: R, trim: E }) },
  N_EGITTO: { home: p(R, W, K, { acc: W, trim: K }), away: p(W, K, W, { acc: R, trim: R }) },
  N_COREA: { home: p(0xd8202e, K, 0xd8202e, { acc: K, trim: K }), away: p(W, W, W, { acc: R, trim: B }) },
  N_AUSTRALIA: { home: p(Y, 0x1a5a3a, Y, { acc: E, trim: E, slv: { ops: [['cuff', E]] } }), away: p(N, N, N, { acc: Y, trim: Y }) },
  N_IRAN: { home: p(W, W, W, { pat: [['sides', [E, R], 0.05]], acc: R, trim: R }), away: p(R, R, R, { acc: W, trim: W }) },
  N_ARABIA_SAUDITA: { home: p(0x12683a, W, 0x12683a, { acc: W, trim: W }), away: p(W, 0x12683a, W, { acc: E, trim: E }) },
  N_UZBEKISTAN: { home: p(0x2a8ad8, 0x2a8ad8, 0x2a8ad8, { acc: W, trim: W }), away: p(W, W, W, { acc: B, trim: B }) },
  N_QATAR: { home: p(0x7a1a38, 0x7a1a38, 0x7a1a38, { acc: W, trim: W, slv: { ops: [['cuff', W]] } }), away: p(W, 0x7a1a38, W, { acc: G, trim: G }) },
  N_IRAQ: { home: p(0x1a6a3a, W, 0x1a6a3a, { acc: K, trim: W }), away: p(W, W, W, { acc: E, trim: K }) },
  N_MAROCCO: { home: p(0xb8121f, E, 0xb8121f, { slv: { ops: [['cuff', E]] }, acc: E, trim: E }), away: p(W, W, W, { acc: E, trim: E }) },
};
// v146: maglie 25/26 confrontate una per una con l'archivio delle divise vere: queste sostituiscono casa e/o trasferta scritte sopra (o i colori di base delle squadre estere)
const GR = 0xc9a040, NN = 0x151c33, CY = 0x5aa9dc, BR = 0x4a2c1c, SV = 0xc4c8cc;
const REAL = {
  // Liga
  FRANJIRROJOS: { home: p(W, W, W, { pat: [['bolt', R]], acc: R, trim: K }) },
  GRANOTAS: { away: p(W, W, W, { pat: [['centre', [N], 0.09], ['sides', [N], 0.045]], slv: { ops: [['line', N, 0.4]] }, acc: N, trim: N }) },
  SUBMARINO: { home: p(Y, Y, Y, { pat: [['centre', [N], 0.09]], slv: { ops: [['cuff', N]] }, acc: N, trim: N }) },
  CELESTES: { home: p(A, W, A, { slv: { ops: [['cuff', N], ['cuff2', R]] }, acc: R, trim: N }) },
  // Serie B
  TRICOLLI: { home: p(R, R, R, { slv: { ops: [['cuff', Y]] }, acc: Y, trim: Y }), away: p(W, W, W, { pat: [['chev', [R, Y], 0.3]], acc: R, trim: R }) },
  CAVALLUCCI: { away: p(K, K, K, { pat: [['band', 0.38, 0.16, [W]]], acc: W, trim: W }) },
  AQUILOTTI: { away: p(K, W, K, { pat: [['band', 0.38, 0.16, [W]]], acc: W, trim: W }) },
  VALDELSA: { away: p(W, B, W, { pat: [['centre', [B], 0.08]], acc: B, trim: B }) },
  CIOCIARI: { away: p(W, W, W, { pat: [['shards', [0xe0a040, 0xd4e8cc]]], acc: K, trim: K }) },
  MARMIFERI: { home: p(CY, CY, CY, { slv: { ops: [['cuff', Y]] }, acc: Y, trim: Y }) },
  LAGUNA: { home: p(NN, NN, NN, { slv: { ops: [['cuff', O]] }, acc: O, trim: SV }), away: p(C, C, C, { slv: { c: [G, G], ops: [['top', C, 0.45]] }, acc: G, trim: G }) },
  CHIAVARI: { away: p(K, K, K, { pat: [['pins', [GR], 12, 0.008]], acc: GR, trim: GR }) },
  VESPE: { away: p(W, W, W, { pat: [['sash', [Y, B], 0.2]], acc: B, trim: B }) },
  IRPINIA: { away: p(W, W, W, { pat: [['sides', [E], 0.03]], slv: { ops: [['cuff', E]] }, acc: E, trim: E }) },
  DOLOMITI: { away: p(0x6b4a34, 0x6b4a34, 0x6b4a34, { slv: { ops: [['cuff', K]] }, acc: K, trim: K }) },
  PATAVIUM: { away: p(R, R, R, { pat: [['pins', [W], 10, 0.008]], acc: W, trim: W }) },
  // coppe europee
  VILLANS: { away: p(K, K, K, { slv: { ops: [['cuff', A]] }, acc: A, trim: A }) },
  BLAUWZWART: { away: p(W, W, W, { slv: { ops: [['cuff', A]] }, acc: A, trim: A }) },
  'DE KUIP': { away: p(NN, NN, NN, { pat: [['lattice', [0x3a6ea8], 0.008]], acc: A, trim: A }) },
  BOEREN: { away: p(N, N, N, { acc: W, trim: R }) },
  AGUIAS: { away: p(C, C, C, { slv: { ops: [['cuff', R]] }, acc: R, trim: K }) },
  PRAHA: { away: p(V, K, K, { stripes: K, pat: [['halves', K, 0x7a3fa8]], slv: { c: [K, 0x7a3fa8] }, trim: W }) },
  THRYLOS: { away: p(W, W, W, { pat: [['shards', [R, 0xe05050]]], acc: R, trim: R }) },
  AFRODITE: { home: p(A, A, A, { pat: [['sides', [B], 0.03]], slv: { ops: [['cuff', B]] }, acc: B, trim: B }) },
  'SAINT GILLES': { away: p(W, W, W, { pat: [['lattice', [0x8fb0e8], 0.006], ['sides', [B], 0.04]], acc: B, trim: B }) },
  PARKHEAD: { away: p(K, K, K, { pat: Array.from({ length: 9 }, (_, i) => ['band', 0.08 + i * 0.1, 0.012, [E]]), slv: { ops: [['cuff', E]] }, acc: E, trim: E }) },
  PRINCIPATO: { away: p(0x24489c, 0x24489c, 0x24489c, { acc: GR, trim: GR }) },
  // Inghilterra
  SELHURST: { home: p(R, B, B, { stripes: B, pat: [['stripes', 10, R, B], ['shoulders', W, 0.09]], slv: { c: [B, R], ops: [['top', W, 0.45]] }, trim: W }), away: p(W, W, W, { pat: [['centre', [R, B], 0.22]], acc: R, trim: B }) },
  SHERWOOD: { away: p(C, C, C, { acc: N, trim: N }) },
  HAMMERS: { home: p(G, W, W, { pat: [['sides', [A], 0.02]], slv: { ops: [['cuff', A]] }, acc: A, trim: A }), away: p(C, C, C, { slv: { ops: [['cuff', G], ['cuff2', N]] }, acc: G, trim: N }) },
  'OLD GOLD': { away: p(0x3cc4c0, 0x3cc4c0, 0x3cc4c0, { acc: 0x14502e, trim: 0x14502e }) },
  BEES: { away: p(0x5a3a26, 0x5a3a26, 0x5a3a26, { slv: { ops: [['cuff', GR]] }, acc: GR, trim: GR }) },
  // Germania
  SCHWABEN: { home: p(W, W, W, { pat: [['band', 0.36, 0.2, [R]]], acc: R, trim: R }), away: p(R, R, R, { pat: [['lattice', [0xa81824], 0.012]], acc: W, trim: W }) },
  WOLFE: { away: p(SV, SV, SV, { acc: E, trim: W }) },
  BREISGAU: { away: p(K, K, K, { slv: { ops: [['cuff', W]] }, acc: W, trim: W }) },
  KIEZ: { home: p(BR, BR, BR, { stripes: W, pat: [['stripes', 8, BR, W]], slv: { c: [BR, BR] }, trim: BR }) },
  HANSEATEN: { home: p(W, R, B, { pat: [['shoulders', B, 0.2], ['band', 0.2, 0.04, [K]]], slv: { ops: [['top', B, 0.4]] }, acc: B, trim: K }), away: p(0x2456c8, 0x2456c8, 0x2456c8, { pat: [['shoulders', K, 0.24], ['chev', [W], 0.24]], slv: { ops: [['top', K, 0.5]] }, acc: W, trim: W }) },
  KARNEVAL: { away: p(0x4338a8, 0x4338a8, 0x4338a8, { pat: [['shards', [0xf0485c, 0xf0485c]]], acc: 0xf0485c, trim: 0xf0485c }) },
  WESER: { home: p(0x137a45, W, 0x137a45, { pat: [['pins', [W], 12, 0.008]], acc: W, trim: W }) },
  OSTALB: { home: p(R, R, R, { pat: [['pins', [0x8a2248], 6, 0.05]], slv: { ops: [['cuff', N]] }, acc: N, trim: N }) },
  // Francia
  'TI-ZEFS': { home: p(R, W, R, { pat: [['shoulders', W, 0.08], ['sides', [W], 0.03]], slv: { c: [W, W] }, acc: W, trim: W }), away: p(W, R, W, { pat: [['pins', [R], 12, 0.006]], acc: R, trim: R }) },
  ARDOISE: { away: p(W, W, W, { pat: [['chev', [0xd6d8da, 0xd6d8da, 0xd6d8da], 0.18]], acc: K, trim: K }) },
  NORMANDS: { home: p(A, N, N, { stripes: N, pat: [['halves', A, N]], slv: { c: [N, A] }, trim: W }), away: p(0xf7b592, 0xf7b592, 0xf7b592, { slv: { ops: [['cuff', N]] }, acc: N, trim: N }) },
  MERLUS: { home: p(O, K, W, { stripes: K, pat: [['checks', K]], trim: K }), away: p(W, W, W, { pat: [['sash', [B, W, Y], 0.24]], slv: { ops: [['cuff', B], ['cuff2', Y]] }, acc: B, trim: B }) },
  AIGLONS: { away: p(C, C, C, { slv: { ops: [['cuff', E], ['cuff2', R]] }, acc: R, trim: E }) },
  LOIRE: { home: p(Y, E, Y, { pat: [['pins', [E], 12, 0.008]], acc: E, trim: E }) },
  GRENATS: { home: p(G, W, G, { acc: O, trim: O }) },
  LUTECE: { home: p(NN, NN, NN, { slv: { ops: [['cuff', A]] }, acc: A, trim: W }) },
  VIOLETS: { home: p(V, V, V, { stripes: W, pat: [['halves', V, W]], slv: { c: [W, V] }, trim: V }) },
};
// v147: altre divise 25/26 vere (resto delle prime divisioni, Olanda, seconde divisioni). m = maglia, pantaloncini e calzettoni dello stesso colore
const DG = 0x14502e, TL = 0x12504e, GY = 0x4a4d52, m = (c, x) => p(c, c, c, x), cu = (c, d) => ({ ops: d ? [['cuff', c], ['cuff2', d]] : [['cuff', c]] }), at = c => ({ acc: c, trim: c, slv: cu(c) });
const REAL2 = {
  // Germania 1
  EISERNE: { away: m(K, { pat: [['shards', [0x1f6b3a, 0x2c5a34]]], acc: GR, trim: GR }) }, WESER: { away: m(W, { pat: [['pins', [SV], 12, 0.008]], slv: { c: [C, C] }, acc: 0x8fd03a, trim: C }) },
  GEISSBOCK: { away: m(R, { pat: [['stripes', 10, R, 0xb51a24]], acc: W, trim: W }) }, FOHLEN: { away: m(E, { pat: [['sides', [W, K], 0.05]], acc: W, trim: K }) },
  OSTALB: { away: m(0x4f93dc, { pat: [['pins', [0x3a6cb8], 6, 0.05]], slv: cu(W, N), acc: W, trim: W }) }, SACHSEN: { away: m(NN, { pat: [['lattice', [R], 0.006]], ...at(R) }) }, FUGGER: { away: m(R, at(Y)) },
  // Francia 1
  VIOLETS: { away: m(0xf2a8c4, at(V)) }, ALSACE: { away: p(W, B, W, { pat: [['band', 0.36, 0.2, [A, B, B, B, A]]], ...at(B) }) }, DOGUES: { away: m(C, at(R)) }, LOIRE: { away: m(0x1f7a45, at(W)) },
  // Olanda 1
  KAASSTAD: { away: m(B, { pat: [['hoops', 9, B, 0x1c3f9c]], acc: W, trim: N }) }, FRIESLAND: { away: m(0x3aa6b4, { slv: cu(K, W), acc: W, trim: K }) }, PALING: { away: m(K, { pat: [['shards', [W, R]]], ...at(R) }) },
  HANZE: { home: p(W, B, W, { stripes: B, pat: [['hoops', 9, W, B], ['shoulders', B, 0.16]], slv: { ops: [['top', B, 0.4]] }, trim: B }), away: m(TL, at(0x7fc87a)) },
  BARONIE: { home: p(Y, K, Y, { pat: [['sash', [K], 0.2]], ...at(K) }), away: m(K, { acc: GY, trim: GY }) }, KRALINGEN: { home: p(K, R, R, { pat: [['sides', [R], 0.03]], ...at(R) }), away: m(W, at(E)) },
  IJSSEL: { home: m(R, { pat: [['centre', [Y, R, Y, R, Y], 0.3]], ...at(Y) }), away: m(W, { pat: [['sides', [N], 0.04]], slv: cu(N), acc: GR, trim: N }) }, LIMBURG: { away: m(DG, at(GR)) },
  DOMSTAD: { home: p(W, R, R, { stripes: R, pat: [['diagonal', R]], slv: { c: [R, W] }, trim: R }), away: m(DG, at(0xb87a48)) }, TUKKERS: { away: m(B, { pat: [['lattice', [A], 0.004]], ...at(A) }) },
  'WITTE LEEUW': { away: m(0x5a3a26, at(C)) }, ALMELO: { away: m(NN, at(A)) }, WAAL: { home: p(R, K, K, { pat: [['band', 0.36, 0.2, [K, E, K]]], ...at(K) }) }, KASTEEL: { away: m(A, { slv: cu(R, W), acc: R, trim: R }) },
  // Inghilterra 2
  BRUM: { away: p(W, K, W, { pat: [['sash', [K, B], 0.2]], ...at(B) }) }, EWOOD: { away: m(0xcfa23a, at(K)) }, GODIVA: { away: m(0xff6a4d, at(W)) },
  RAMS: { home: p(W, K, W, { slv: { ops: [['line', K, 0.6], ['cuff', Y]] }, acc: K, trim: K }), away: m(GY, { pat: [['sides', [O], 0.035]], acc: O, trim: K }) },
  TEESSIDE: { home: m(R, { pat: [['band', 0.36, 0.16, [W]]], acc: W, trim: W }), away: p(B, K, K, { stripes: K, pat: [['stripes', 10, K, B], ['pins', [R], 5, 0.008]], trim: K }) }, VALLEY: { away: p(W, K, W, { pat: [['lattice', [0xb4d6e8], 0.01]], ...at(K) }) },
  HUMBER: { home: p(0xf6a21c, K, K, { slv: { ops: [['veins', K]] }, acc: K, trim: K }), away: m(K, { pat: [['pins', [O], 12, 0.006]], ...at(O) }) }, OWLS: { away: p(0xb9a0dc, W, 0xb9a0dc, at(K)) }, BLADES: { away: m(W, { pat: [['pins', [GR], 12, 0.007]], ...at(GR) }) },
  POTTERS: { away: m(0x6a2fb0, { pat: [['lattice', [0x9a78d8], 0.012]], acc: Y, trim: Y }) }, DRAGONS: { away: p(Y, E, Y, { pat: [['pins', [E], 12, 0.007]], ...at(DG) }) }, HORNETS: { home: p(Y, R, R, { pat: [['fade', [R], 7, 0.15, 1]], ...at(R) }) },
  AVON: { away: p(W, K, W, at(K)) }, SPIRES: { home: p(Y, N, Y, { slv: { c: [N, N] }, acc: N, trim: N }), away: m(K, at(GR)) }, DOCKERS: { away: m(C, { slv: cu(N, 0x8fc49a), acc: N, trim: N }) }, FOXES: { away: m(NN, { pat: [['shards', [0x1f8a6a, 0x187058]]], ...at(W) }) }, DEEPDALE: { away: m(N, at(0xdcf03a)) },
  // Germania 2
  BADEN: { away: m(W, at(B)) }, LEINE: { home: p(R, K, W, { pat: [['pins', [K], 8, 0.014]], ...at(K) }), away: m(K, { pat: [['centre', [W, E, E, E, W], 0.13]], acc: W, trim: W }) }, ELBE: { home: p(B, W, W, { slv: { c: [W, W] }, acc: W, trim: W }) },
  PRUSSIA: { home: p(E, K, K, { pat: [['stripes', 10, E, DG]], ...at(W) }), away: m(W, { pat: [['pins', [K, E], 7, 0.012]], ...at(K) }) }, FRANKEN: { home: p(G, K, K, { stripes: K, pat: [['halves', G, K]], slv: { c: [K, G] }, acc: GR, trim: GR }) }, LOWEN: { away: p(B, Y, B, { pat: [['pins', [Y], 10, 0.007]], ...at(Y) }) },
  SPREE: { away: m(W, at(B)) }, SAAR: { home: m(W, { pat: [['pins', [K], 10, 0.007]], ...at(GR) }), away: m(K, { pat: [['shards', [GY, 0x36393e]]], acc: W, trim: W }) }, OSTWESTFALEN: { home: p(B, K, K, { stripes: K, pat: [['checks', K]], trim: K }), away: m(W, { pat: [['centre', [B, K], 0.14]], ...at(B) }) },
  KNAPPEN: { away: p(W, B, W, { pat: [['sides', [B], 0.035]], ...at(B) }) }, RUHRPOTT: { away: m(W, { pat: [['fade', [A], 8, 0.4, 1]], ...at(N) }) }, RHEIN: { away: m(W, at(O)) }, ALM: { home: p(B, W, B, { pat: [['pins', [N], 12, 0.012]], ...at(W) }) },
  STORCHE: { home: p(B, W, R, at(GR)), away: m(R, { pat: [['band', 0.36, 0.18, [B]]], ...at(B) }) }, LILIEN: { away: m(W, { pat: [['sides', [B], 0.035]], ...at(B) }) }, SEMPER: { away: m(K, at(S)) },
  // Francia 2
  CORSE: { away: m(W, { pat: [['band', 0.32, 0.24, [B, W, B, W, B]]], ...at(B) }) }, SAVOIE: { home: p(R, G, R, { pat: [['halves', G, R]], slv: { c: [R, R] }, acc: G, trim: G }), away: m(W, { pat: [['pins', [R], 12, 0.007], ['sides', [B], 0.02]], ...at(B) }) }, LORRAINE: { away: m(K, { slv: { c: [R, R] }, acc: R, trim: K }) },
  OPALE: { away: m(0x8a8e94, { slv: { c: [GY, GY] }, acc: GY, trim: GY }) }, ARMOR: { away: m(W, { pat: [['centre', [R, K], 0.12]], ...at(R) }) }, ISERE: { away: m(W, at(B)) }, ROUERGUE: { home: m(R, { pat: [['shards', [0xb81c22, 0xa81820]]], acc: Y, trim: Y }), away: m(O, at(G)) }, PICARDIE: { away: m(K, at(W)) }, MAYENNE: { away: m(W, at(R)) },
  AUVERGNE: { home: p(G, N, N, { stripes: N, pat: [['stripes', 10, N, G]], trim: N }) }, PAILLADE: { away: m(W, { pat: [['shards', [O, 0xf8a860]]], ...at(N) }) }, CORSAIRES: { home: m(NN, at(GR)), away: m(G, { slv: cu(W), acc: GR, trim: W }) }, CHAMPAGNE: { home: p(R, W, R, at(W)), away: m(W, { pat: [['pins', [0xd8c090], 10, 0.014]], ...at(0xd8c090) }) },
  BEARN: { home: m(Y, { pat: [['pins', [N], 12, 0.006], ['sides', [N], 0.02]], ...at(N) }), away: m(NN, at(GR)) }, SARTHE: { home: p(R, R, R, { stripes: Y, pat: [['stripes', 10, R, Y]], slv: { c: [R, R] }, trim: Y }), away: m(Y, at(R)) }, ETOILE: { home: p(E, W, W, { stripes: W, pat: [['stripes', 10, E, W]], slv: { c: [E, E], ops: [['cuff', W]] }, trim: K }), away: m(W, at(K)) }, AUBE: { away: m(W, at(N)) },
  // Spagna 2
  CASTILLA: { home: m(W, at(R)), away: m(K, at(R)) }, MOLINON: { away: m(K, { pat: [['centre', [R, W, R], 0.13]], acc: W, trim: W }) }, ESTRECHO: { away: p(0x1a6670, K, K, { stripes: K, pat: [['stripes', 10, 0x1a6670, K]], trim: K }) }, PLANA: { away: m(W, { pat: [['shards', [G, 0xa85a66]]], ...at(G) }) },
  CALIFAS: { away: m(NN, { pat: [['sides', [A], 0.04]], slv: cu(W), acc: A, trim: A }) }, 'SUBMARINO SUR': { home: p(Y, B, Y, at(B)), away: m(G, { slv: cu(N), acc: GR, trim: GR }) }, 'PIO PIO': { away: m(A, at(N)) }, OSCENSES: { away: m(W, { pat: [['cross', R, 0.075, 0.42, 0.15]], ...at(N) }) },
  ARLANZON: { home: p(W, K, W, at(K)), away: m(K, { pat: [['centre', [W], 0.1]], ...at(W) }) }, PEPINEROS: { away: m(G, { acc: C, trim: 0x501820 }) }, INDALICOS: { away: m(0x5aa0e0, { pat: [['shoulders', N, 0.12]], slv: { c: [N, N] }, acc: 0x9ad890, trim: 0x9ad890 }) }, SARDINERO: { home: p(W, K, W, { pat: [['sides', [E], 0.035]], ...at(E) }), away: m(DG, at(0x8fd0a0)) },
  MANOS: { away: m(K, { pat: [['pins', [Y], 12, 0.006]], ...at(Y) }) }, RIAZOR: { away: m(R, { pat: [['fade', [N], 7, 0.5, 1]], ...at(N) }) }, PIRINEOS: { home: m(NN, { pat: [['sides', [W], 0.02]], acc: W, trim: W }) },
  // Olanda 2
  MAAS: { home: p(R, W, W, { pat: [['pins', [W], 10, 0.008]], ...at(W) }), away: m(K, { pat: [['stripes', 10, K, 0x3a3d42]], acc: S, trim: S }) }, OOIEVAARS: { home: p(Y, E, Y, { stripes: E, pat: [['stripes', 10, Y, E]], slv: { c: [E, E], ops: [['cuff', Y]] }, trim: Y }), away: m(W, at(K)) },
  TILBURG: { home: m(W, { stripes: N, pat: [['pins', [R, W, N], 5, 0.052], ['shoulders', W, 0.1]], ...at(N) }), away: m(NN, { pat: [['stripes', 10, NN, B]], acc: W, trim: W }) }, LEEUWARDEN: { home: p(Y, B, Y, { pat: [['pins', [B], 12, 0.007]], ...at(B) }), away: m(B, at(Y)) }, SUPERBOEREN: { away: m(N, { pat: [['centre', [Y], 0.08]], ...at(Y) }) },
  LANGSTRAAT: { home: p(Y, B, W, { slv: { c: [B, B] }, acc: B, trim: B }), away: m(NN, at(GR)) },
};
// v148: ultimo giro
const REAL3 = {
  HORNETS: { away: p(0x1c5234, K, 0x1c5234, { pat: [['checks', 0x246040]], ...at(K) }) }, CANARIES: { away: p(0x0f5a4a, W, 0x0f5a4a, { pat: [['shards', [0x7fd0b0, 0x6a4a9c]]], ...at(W) }) }, POMPEY: { away: p(W, B, W, { pat: [['sash', [B, 0xd4d8dc, 0xd4d8dc, 0xd4d8dc, B], 0.22]], ...at(B) }) },
  KIEZ: { away: m(W, { pat: [['band', 0.34, 0.24, [BR, R]]], ...at(BR) }) },
  SEAGULLS: { away: m(0xa58ad8, { pat: [['centre', [0x5a3a9c], 0.24]], ...at(0x5a3a9c) }) }, ELLAND: { away: m(B, at(Y)) },
  FUGGER: { home: p(W, W, W, { pat: [['sash', [R, E], 0.2]], ...at(R) }) }, FOHLEN: { home: p(0xf6f3ea, 0xf6f3ea, 0xf6f3ea, at(K)) }, WOLFE: { home: p(0x2f9a3c, 0x2f9a3c, 0x2f9a3c, { pat: [['shoulders', 0x1f7a34, 0.3]], ...at(W) }) }, KRAICHGAU: { home: m(NN, { acc: W, trim: B }), away: m(CY, at(W)) },
  KARNEVAL: { home: p(R, W, R, { slv: { c: [W, W] }, acc: W, trim: W }) }, RUHRPOTT: { home: p(N, N, N, at(W)) }, KLEEBLATT: { home: p(E, W, W, { stripes: W, pat: [['diagonal', E]], slv: { c: [E, W] }, trim: E, shirt: W }), away: p(DG, DG, DG, { pat: [['pins', [W], 10, 0.007]], ...at(W) }) },
  FRANKEN: { away: m(W, at(R)) }, ELBE: { away: m(C, at(0xd8cdb4)) }, ALM: { away: p(W, W, W, at(B)) }, BETZE: { away: p(W, K, W, { slv: { ops: [['top', 0x30b8b0, 0.2], ['cuff', K]] }, acc: K, trim: K }) },
  BRETONS: { home: p(R, K, R, { slv: { c: [K, K] }, acc: K, trim: K }), away: m(W, { pat: [['sides', [K], 0.045]], ...at(K) }) }, GONES: { home: m(W, { pat: [['centre', [R, B], 0.13]], ...at(R) }), away: m(NN, { pat: [['pins', [R, B], 7, 0.007]], ...at(R) }) },
  ARTOIS: { home: p(Y, R, Y, { pat: [['pins', [R], 12, 0.008]], ...at(R) }) },
  LORRAINE: { home: m(W, { pat: [['centre', [R], 0.1]], ...at(R) }) }, MAYENNE: { home: p(O, K, O, at(K)) }, PAILLADE: { home: m(NN, { pat: [['chev', [O], 0.3]], ...at(O) }) }, OPALE: { home: p(R, K, K, { pat: [['centre', [K], 0.12]], ...at(W) }) }, ISERE: { home: p(B, B, B, { pat: [['shoulders', CY, 0.22], ['sides', [W], 0.02]], acc: W, trim: W }) }, AUVERGNE: { away: m(C, at(G)) },
  QUESEROS: { home: p(W, W, W, at(K)), away: m(R, at(S)) }, PUCELA: { away: p(V, K, K, { stripes: K, pat: [['stripes', 10, K, V]], trim: K }) }, CHICHARREROS: { home: p(W, B, W, { pat: [['shoulders', B, 0.1], ['sash', [0x7ea4e8], 0.1], ['sides', [B], 0.02]], ...at(B) }), away: m(0x7a3024, { pat: [['sides', [W], 0.02]], acc: GR, trim: W }) },
  ARMEROS: { away: m(W, { stripes: E, pat: [['hoops', 9, W, E]], trim: E }) }, PIRINEOS: { away: m(W, { pat: [['centre', [B, Y, R], 0.15]], ...at(K) }) }, MANOS: { home: p(W, B, W, at(A)) }, ESTRECHO: { home: p(W, K, W, at(K)) },
  BRABANT: { home: p(B, W, B, { stripes: W, pat: [['stripes', 10, B, W]], trim: B }), away: m(W, { slv: { c: [E, E] }, acc: E, trim: E }) }, SCHAPEN: { home: p(W, E, E, { stripes: E, pat: [['stripes', 10, E, W]], trim: E }), away: m(V, at(K)) }, LICHTSTAD: { away: m(DG, { slv: cu(W), acc: GR, trim: W }) },
  KASTEELSTAD: { home: p(R, K, R, at(G)), away: m(K, { acc: GY, trim: GY }) }, KOEMPELS: { away: m(W, { slv: cu(K), acc: GR, trim: K }) }, VENLO: { away: m(W, { stripes: 0x7a5a44, pat: [['stripes', 10, W, 0x7a5a44]], ...at(N) }) }, OSS: { away: m(DG, at(GR)) }, ARNHEM: { away: m(0x5a3a26, at(GR)) },
  DRENTHE: { home: m(W, { pat: [['centre', [R], 0.12]], slv: cu(R), acc: GR, trim: R }), away: m(K, at(GR)) }, FLEVO: { home: m(R, at(K)), away: m(B, at(W)) },
  PALING: { home: p(O, K, O, { slv: { ops: [['veins', W]] }, acc: W, trim: W }) }, MARTINI: { away: m(0x2a9a4a, at(W)) }, WAAL: { away: m(W, { pat: [['pins', [SV], 12, 0.006]], ...at(K) }) },
  ARTICO: { away: m(N, { pat: [['pins', [Y], 10, 0.007]], ...at(Y) }) }, STEPPA: { away: m(W, at(K)) }, AFRODITE: { away: m(NN, at(W)) }, LOFTUS: { away: p(0xf080b4, K, K, { stripes: K, pat: [['halves', K, 0xf080b4]], slv: { c: [0xf080b4, K] }, acc: W, trim: W }) },
  SWANS: { away: m(G, { slv: cu(W, DG), acc: W, trim: W }) }, TRACTORS: { away: m(R, { slv: cu(B, W), acc: B, trim: W }) },
};
for (const Q of [REAL, REAL2, REAL3]) for (const k in Q) KITS[k] = { ...KITS[k], ...Q[k] };
export function applyKits(teams) { for (const t of teams) { const k = KITS[t.key]; if (k) { if (k.home) t.home = k.home; if (k.away) t.away = k.away; } } return teams; }

const hx = n => '#' + n.toString(16).padStart(6, '0');
// disegna il busto srotolato (davanti al centro) in un riquadro w x h
export function paintTorso(c, k, w, h) {
  const X = x => (x + 0.5) * w, Yy = y => y * h, rect = (col, x0, x1, y0, y1) => { c.fillStyle = hx(col); c.fillRect(X(x0), Yy(y0), (x1 - x0) * w, (y1 - y0) * h); };
  const wrap = f => { for (const d of [-1, 0, 1]) f(d); }; // continuo sulla schiena
  const poly = (col, pts) => wrap(d => { c.fillStyle = hx(col); c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](X(x + d), Yy(y))); c.closePath(); c.fill(); });
  rect(k.shirt, -0.5, 0.5, 0, 1);
  if (!k.pat && k.type !== 0 && k.stripes != null && k.stripes !== k.shirt) { for (let i = 0; i < 6; i++) rect(k.stripes, -0.5 + i / 6 + 1 / 12, -0.5 + (i + 1) / 6, 0, 1); return; }
  for (const [op, ...a] of k.pat || []) {
    if (op === 'band') { const [y, hh, cs] = a; cs.forEach((q, i) => rect(q, -0.5, 0.5, y + hh * i / cs.length, y + hh * (i + 1) / cs.length)); }
    else if (op === 'halves') { rect(a[0], -0.5, 0, 0, 1); rect(a[1], 0, 0.5, 0, 1); }
    else if (op === 'diagonal') { poly(a[0], [[-0.25, 0], [0.25, 0], [-0.25, 1]]); poly(a[0], [[-0.25, 0], [-0.75, 0], [-0.25, 1]]); }
    else if (op === 'checks') for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) { if ((i + j) % 2) rect(a[0], -0.5 + i / 12, -0.5 + (i + 1) / 12, j / 7, (j + 1) / 7); }
    else if (op === 'quarters') { rect(a[0], -0.5, 0, 0, 0.52); rect(a[1], 0, 0.5, 0, 0.52); rect(a[1], -0.5, 0, 0.52, 1); rect(a[0], 0, 0.5, 0.52, 1); }
    else if (op === 'cross') { const [q, cw, y, hh] = a; rect(q, -cw / 2, cw / 2, 0, 1); rect(q, -0.25, 0.25, y - hh / 2, y + hh / 2); }
    else if (op === 'sash') { const [cs, t] = a, n = cs.length; cs.forEach((q, i) => { const o0 = -t / 2 + t * i / n, o1 = -t / 2 + t * (i + 1) / n; for (const s of [1, -1]) { const b = s > 0 ? 0 : -0.5; // s=-1: la schiena, stessa spalla
      poly(q, [[b - s * 0.25, 0.08 + o0], [b + s * 0.25, 0.86 + o0], [b + s * 0.25, 0.86 + o1], [b - s * 0.25, 0.08 + o1]]); } }); }
    else if (op === 'hoops') { const [n, q0, q1] = a; for (let i = 0; i < n; i++) rect(i % 2 ? q1 : q0, -0.5, 0.5, i / n, (i + 1) / n); }
    else if (op === 'stripes') { const [n, q0, q1] = a; for (let i = 0; i < n; i++) { const x = -0.5 + i / n - 0.5 / n; wrap(d => rect(i % 2 ? q1 : q0, x + d, x + d + 1 / n, 0, 1)); } }
    else if (op === 'pins') { const [cs, n, t] = a; for (let i = 0; i < n; i++) { const x = -0.5 + (i + 0.5) / n; cs.forEach((q, j) => rect(q, x + (j - cs.length / 2) * t, x + (j + 1 - cs.length / 2) * t, 0, 1)); } }
    else if (op === 'centre') { const [cs, t] = a; for (const x of [0, 0.5]) wrap(d => cs.forEach((q, j) => rect(q, x + d - t / 2 + t * j / cs.length, x + d - t / 2 + t * (j + 1) / cs.length, 0, 1))); }
    else if (op === 'sides') { const [cs, t] = a; for (const s of [-1, 1]) cs.forEach((q, j) => { const m = t * 2 * (1 - j / cs.length); rect(q, s * 0.25 - m, s * 0.25 + m, 0.2, 1); }); }
    else if (op === 'shoulders') rect(a[0], -0.5, 0.5, 0, a[1]);
    else if (op === 'fade') { const [cs, n, y0, y1] = a; for (let i = 0; i < n; i++) { const x = -0.5 + (i + 0.5) / n, q = hx(cs[i % cs.length]), g = c.createLinearGradient(0, Yy(y0), 0, Yy(y1)); g.addColorStop(0, q + '00'); g.addColorStop(0.75, q + 'ff'); c.fillStyle = g; c.fillRect(X(x - 0.25 / n), Yy(y0), w * 0.5 / n, Yy(1 - y0)); } }
    else if (op === 'diamonds') { const [q, y, hh] = a; rect(q, -0.5, 0.5, y - hh * 0.16, y + hh * 0.16); for (let i = 0; i < 12; i++) { const x = -0.5 + i / 12; poly(q, [[x, y - hh / 2], [x + 0.042, y], [x, y + hh / 2], [x - 0.042, y]]); } }
    else if (op === 'spikes') { const [q, y, hh] = a; for (let i = 0; i < 16; i++) { const x = -0.5 + i / 16; poly(q, [[x - 0.02, y - 0.01], [x + 0.02, y - 0.01], [x, y + hh]]); } }
    else if (op === 'lattice') { const [cs, t] = a; c.lineWidth = t * w; cs.forEach((q, j) => { c.strokeStyle = hx(q); for (let i = -4; i < 12; i++) for (const s of [1, -1]) { const x = -0.5 + i / 8 + j * 0.02; c.beginPath(); c.moveTo(X(x), 0); c.lineTo(X(x + s * 0.5), h); c.stroke(); } }); }
    else if (op === 'bolt') for (const b of [0, 0.5]) poly(a[0], [[b - 0.2, 0.14], [b + 0.03, 0.4], [b - 0.02, 0.46], [b + 0.2, 0.82], [b - 0.06, 0.56], [b - 0.01, 0.49], [b - 0.2, 0.26]]);
    else if (op === 'sidebolt') for (const s of [-0.25, 0.25]) poly(a[0], [[-0.03, 0.2], [0.075, 0.2], [0.03, 0.46], [0.085, 0.46], [-0.03, 1], [0.005, 0.58], [-0.075, 0.58]].map(([x, y]) => [s + x * 1.2, y]));
    else if (op === 'drops') { const [cs, y1] = a; for (const x of [-0.17, -0.13, -0.09, 0.09, 0.13, 0.17]) for (const b of [0, 0.5]) wrap(d => { const g = c.createLinearGradient(0, 0, 0, Yy(y1)); g.addColorStop(0, hx(cs[0])); g.addColorStop(1, hx(cs[1])); c.fillStyle = g; c.fillRect(X(x + b + d - 0.009), 0, 0.018 * w, Yy(y1)); }); }
    else if (op === 'chev') { const [cs, y] = a, t = 0.09; cs.forEach((q, i) => { const o = y + i * (t + 0.04); for (const b of [0, 0.5]) poly(q, [[b - 0.25, o], [b, o + 0.2], [b + 0.25, o], [b + 0.25, o + t], [b, o + 0.2 + t], [b - 0.25, o + t]]); }); }
    else if (op === 'shards') { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const x = r() - 0.5, y = r(), z = 0.03 + r() * 0.05; poly(a[0][i % 2], [[x, y], [x + z, y + 0.05], [x + z * 0.4, y + 0.16], [x - z * 0.5, y + 0.1]]); } }
  }
}
// manica srotolata: y 0 = spalla, 1 = bordo; side 0 = sinistra di chi guarda, 1 = destra
export function paintSleeve(c, k, side, w, h) {
  const sl = k.slv || {}, r = (col, y0, y1) => { c.fillStyle = hx(col); c.fillRect(0, y0 * h, w, (y1 - y0) * h); };
  r(sl.c ? sl.c[side] : k.shirt, 0, 1);
  for (const [op, ...a] of sl.ops || []) {
    if (op === 'cuff') r(a[0], 0.8, 1); else if (op === 'cuff2') r(a[0], 0.68, 0.8);
    else if (op === 'top') r(a[0], 0, a[1]);
    else if (op === 'hoop') { const [cs, y, hh] = a; cs.forEach((q, i) => r(q, y + hh * i / cs.length, y + hh * (i + 1) / cs.length)); }
    else if (op === 'line') { const t = a[1] * 0.5 * w, x = (side ? 0.75 : 0.25) * w; c.fillStyle = hx(a[0]); c.fillRect(x - t / 2, 0, t, h); } // riga lungo l'esterno della manica
    else if (op === 'veins') { c.strokeStyle = hx(a[0]); c.lineWidth = w * 0.03; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(i * w / 5 - w * 0.1, 0); c.quadraticCurveTo(i * w / 5 + w * 0.12, h * 0.4, i * w / 5 - w * 0.04, h); c.stroke(); } }
  }
}
export const kitKey = k => [k.shirt, k.stripes, JSON.stringify(k.pat || 0), JSON.stringify(k.slv || 0)].join('_');
// maglietta piatta vista da davanti, per i menu
export function paintShirt(c, k, w, h) {
  const q = document.createElement('canvas'); q.width = w * 4; q.height = h; paintTorso(q.getContext('2d'), k, w * 4, h);
  const s = document.createElement('canvas'); s.width = s.height = 32; const L = w / 46, sy = v => v * h / 46;
  const pt = l => { c.beginPath(); l.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * L, sy(y))); c.closePath(); };
  const body = [[14, 5], [32, 5], [35, 7], [35, 43], [11, 43], [11, 7]], sl = [[[11, 7], [1, 17], [7, 24], [12, 19]], [[35, 7], [45, 17], [39, 24], [34, 19]]];
  sl.forEach((l, i) => { c.save(); pt(l); c.clip(); paintSleeve(s.getContext('2d'), k, i, 32, 32); const [a, b, d] = [l[0], l[1], l[3]]; c.setTransform((d[0] - a[0]) * L / 32, sy(d[1] - a[1]) / 32, (b[0] - a[0]) * L / 32, sy(b[1] - a[1]) / 32, a[0] * L, sy(a[1])); c.drawImage(s, -8, 0, 48, 33); c.restore(); });
  c.save(); pt(body); c.clip(); c.drawImage(q, w, 0, w * 2, h, 11 * L, sy(5), 24 * L, sy(38)); c.restore();
  if (k.trim != null) { pt([[18, 5], [28, 5], [23, 11]]); c.fillStyle = hx(k.trim); c.fill(); }
  pt([[14, 5], [32, 5], [35, 7], [45, 17], [39, 24], [35, 19], [35, 43], [11, 43], [11, 19], [7, 24], [1, 17], [11, 7]]); c.lineWidth = Math.max(1, w / 28); c.strokeStyle = '#000'; c.stroke();
}

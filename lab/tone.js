// v157: carnagioni naturali (ispirate alla scala Monk, pensata per rappresentare tutti) e capelli secondo la nazione, sempre mescolati: in ogni nazionale ci sono tipi diversi.
// L'aspetto dei piu' noti resta quello curato a mano in looks.js; qui cambia solo la pelle.
export const TONES = [0xfbe0c8, 0xf5cfa6, 0xe6b98c, 0xcf9f70, 0xab7a50, 0x825c43, 0x5f4030];
export const TONE_IT = ['Molto chiara', 'Chiara', 'Dorata', 'Olivastra', 'Ambrata', 'Scura', 'Molto scura'];
const G = { med: 'ITALIA SPAGNA PORTOGALLO TURCHIA ARGENTINA URUGUAY BRASILE', and: 'MESSICO ECUADOR COLOMBIA', men: 'MAROCCO ALGERIA EGITTO IRAN IRAQ ARABIA_SAUDITA QATAR', est: 'GIAPPONE COREA', uzb: 'UZBEKISTAN', afr: 'SENEGAL COSTA_AVORIO NIGERIA GHANA CAMERUN' };
const OF = {}; for (const g in G) for (const n of G[g].split(' ')) OF['N_' + n] = g;
// per tipo di pelle nei dati (0 chiaro, 1 chiaro e biondo, 2 scuro): quali tonalita', con le piu' comuni ripetute
const MIX = {
  nor: [[1, 0, 1, 2], [0, 1], [5, 6, 5, 4]], med: [[1, 2, 1, 2, 2], [1, 0], [5, 4, 6, 5]], and: [[2, 3, 3, 2, 4, 1, 3], [1, 2], [5, 5, 6]],
  men: [[2, 3, 3, 2, 3], [2, 1, 3], [4, 5, 5]], est: [[1, 1, 0, 2, 1, 2], [1, 0], [4, 5]], uzb: [[1, 2, 2, 1, 3], [1, 2], [4]], afr: [[4, 3], [3], [5, 6, 6, 5]] };
const BLACK = 0x141414, DK = [0x141414, 0x1c120a, 0x2b1a0e];
export function toneFor(nat, skin, lk) { // { tone, hair (null = come prima), straight, eye }
  const g = OF[nat] || 'nor', t = MIX[g][skin || 0], tone = t[lk % t.length], e = g === 'est' || (g === 'uzb' && lk % 2 === 0);
  return { tone, hair: e ? BLACK : g === 'and' ? (tone >= 3 ? BLACK : DK[lk % 3]) : g === 'men' || g === 'uzb' ? DK[lk % 3] : null, straight: e || (g === 'and' && tone === 3), eye: e }; }

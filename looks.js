// v90: aspetto dei giocatori della stagione 1996/97 (capelli e barba), per riconoscerli in campo.
// h = colore dei capelli, s = pettinatura, b = barba/baffi.
// I giocatori segnati con "?" sono poco documentati: aspetto plausibile, da correggere se serve.
// colori: nero, scuro (castano scuro), castano, chiaro (castano chiaro), biondo, grigio
// pettinature: corti, rasati, riga (riga di lato), medi, lunghi, coda (codino), ricci, stempiato, calvo, treccine
// barba: pizzetto, barba, baffi, corta (barba di qualche giorno)
export const HAIR_COL = { nero: 0x141414, scuro: 0x2b1a0e, castano: 0x4a2c14, chiaro: 0x7a5230, biondo: 0xd9b040, grigio: 0x8a8a88 };
export const LOOKS = {
  INTER: {
    Pagliuca: { h: 'scuro', s: 'medi' }, Angloma: { h: 'nero', s: 'rasati' }, Fresi: { h: 'scuro', s: 'corti' },
    Paganin: { h: 'castano', s: 'corti', q: 1 }, Pistone: { h: 'scuro', s: 'corti' }, Zanetti: { h: 'nero', s: 'riga' },
    Ince: { h: 'nero', s: 'calvo' }, Djorkaeff: { h: 'scuro', s: 'corti' }, Sforza: { h: 'castano', s: 'medi' },
    Branca: { h: 'scuro', s: 'corti' }, Zamorano: { h: 'nero', s: 'ricci' }, Mazzantini: { h: 'scuro', s: 'corti', q: 1 },
    Festa: { h: 'scuro', s: 'corti' }, Winter: { h: 'nero', s: 'rasati' }, Berti: { h: 'castano', s: 'ricci' },
    Ganz: { h: 'chiaro', s: 'corti' },
  },
  MILAN: {
    Rossi: { h: 'nero', s: 'medi' }, Panucci: { h: 'scuro', s: 'corti' }, Baresi: { h: 'scuro', s: 'stempiato' },
    Costacurta: { h: 'scuro', s: 'corti' }, Maldini: { h: 'castano', s: 'lunghi' }, Eranio: { h: 'scuro', s: 'ricci' },
    Desailly: { h: 'nero', s: 'rasati' }, Savicevic: { h: 'scuro', s: 'stempiato' }, Albertini: { h: 'castano', s: 'corti' },
    Weah: { h: 'nero', s: 'rasati' }, Simone: { h: 'scuro', s: 'corti' }, Pagotto: { h: 'castano', s: 'corti', q: 1 },
    Reiziger: { h: 'nero', s: 'rasati' }, Boban: { h: 'scuro', s: 'corti' }, Davids: { h: 'nero', s: 'treccine' },
    Baggio: { h: 'scuro', s: 'coda', b: 'pizzetto' },
  },
  JUVENTUS: {
    Peruzzi: { h: 'scuro', s: 'corti' }, Porrini: { h: 'castano', s: 'corti' }, Montero: { h: 'nero', s: 'corti' },
    Ferrara: { h: 'scuro', s: 'ricci' }, Pessotto: { h: 'castano', s: 'corti' }, 'Di Livio': { h: 'scuro', s: 'ricci' },
    Zidane: { h: 'scuro', s: 'stempiato' }, 'Del Piero': { h: 'castano', s: 'corti' }, Deschamps: { h: 'scuro', s: 'rasati' },
    Boksic: { h: 'scuro', s: 'corti' }, Vieri: { h: 'scuro', s: 'corti', b: 'corta' }, Rampulla: { h: 'scuro', s: 'corti', b: 'baffi', q: 1 },
    Torricelli: { h: 'scuro', s: 'lunghi' }, Jugovic: { h: 'scuro', s: 'corti' }, Conte: { h: 'castano', s: 'stempiato' },
    Padovano: { h: 'scuro', s: 'corti' },
  },
  // Palermo di serie B: poco documentato, aspetto plausibile per tutti
  PALERMO: {
    Bonaiuti: { h: 'scuro', s: 'corti', q: 1 }, Galeoto: { h: 'nero', s: 'corti', q: 1 }, Ferrara: { h: 'scuro', s: 'riga', q: 1 },
    Biffi: { h: 'castano', s: 'medi', q: 1 }, Assennato: { h: 'scuro', s: 'corti', b: 'baffi', q: 1 }, Tedesco: { h: 'nero', s: 'ricci', q: 1 },
    Favi: { h: 'castano', s: 'corti', q: 1 }, Desio: { h: 'scuro', s: 'stempiato', q: 1 }, 'Di Gia': { h: 'nero', s: 'corti', b: 'corta', q: 1 },
    Vasari: { h: 'castano', s: 'medi', q: 1 }, Saurini: { h: 'chiaro', s: 'corti', q: 1 }, Sicignano: { h: 'scuro', s: 'corti', q: 1 },
    Caterino: { h: 'nero', s: 'rasati', q: 1 }, Compagno: { h: 'castano', s: 'riga', q: 1 }, Barraco: { h: 'scuro', s: 'ricci', b: 'barba', q: 1 },
    Massara: { h: 'scuro', s: 'corti', q: 1 },
  },
};
export function lookFor(team, name) {
  const T = LOOKS[(team || '').toUpperCase()];
  return T && name ? T[name] || T[Object.keys(T).find(k => k.toUpperCase() === String(name).toUpperCase())] : null;
}

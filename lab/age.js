// v155: l'eta' pesa nella carriera: chi e' avanti con gli anni si fa male piu' facilmente, recupera meno e puo' svegliarsi acciaccato.
// I portieri partono 3 anni dopo; chi ha un fisico eccezionale (lon) regge di piu'. Fuori dalla carriera i giocatori non hanno eta': tutto normale.
export const eff = p => (p.age || 26) - (p.role === 'GK' ? 3 : 0) - (p.lon || 0) * 2.5;
const band = (p, a) => { const e = eff(p); return a[e < 30 ? 0 : e < 33 ? 1 : e < 36 ? 2 : 3]; };
export const risk = (p, s) => band(p, [1, 1.25, 1.6, 2]) * (s && s.ach ? 1.5 : 1); // quanto rischia un infortunio
export const less = p => band(p, [0, 0.03, 0.07, 0.12]); // quanta energia in meno recupera
export const longer = (p, rnd = Math.random) => eff(p) >= 33 && rnd() < 0.5 ? 1 : 0; // a volte sta fuori una giornata in piu'
export const old = p => eff(p) >= 33;
export function week(p, s, played, rnd = Math.random) { // fra una partita e l'altra: quanta energia perde per l'eta' (e se si sveglia acciaccato)
  if (s.ach) delete s.ach; if (played) s.ro = (s.ro || 0) + 1; else delete s.ro;
  if (s.ro >= 3 && !(s.inj > 0) && rnd() < band(p, [0, 0, 0.18, 0.3])) { s.ach = 1; s.ro = 0; return less(p) + 0.12; } return less(p); }

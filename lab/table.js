// v152: classifica unica per campionato, carriera e gironi; e le scritte dei menu' in minuscolo (le squadre con l'iniziale maiuscola)
import { COUNTRIES, countryOf } from './career.js';
const ESC = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
// zone colorate: prima serie = le due coppe europee e la retrocessione; seconda serie = promozione
export function zonesOf(div) { const ct = countryOf(div); if (!ct) return null; const N = COUNTRIES[ct];
  return div === N.divs[0] ? (i, n) => i < N.c1 ? 'zc1' : i < N.c1 + N.c2 ? 'zc2' : i >= n - N.up ? 'zdn' : '' : i => i < N.up ? 'zup' : ''; }
export function legend(div) { const ct = countryOf(div); if (!ct) return ''; const g = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`, A = div === COUNTRIES[ct].divs[0];
  return `<div class="tleg">${A ? g('#5fd07a', 'Coppa delle stelle') + g('#5ab4ff', 'Coppa continentale') + g('#ff6a5a', 'Retrocessione') : g('#5fd07a', 'Promozione')}</div>`; }
// ultime 5: V vinta, N pari, P persa (nella riga della classifica); per i campionati gia' cominciati si ricava dallo storico
export function form5(row, hist) { let f = row.fo || ''; if (!f && hist) for (const h of hist) for (const r of h.res || []) if (r.h === row.k || r.a === row.k) { const d = (r.h === row.k ? 1 : -1) * (r.gh - r.ga); f += d > 0 ? 'V' : d < 0 ? 'P' : 'N'; }
  f = f.slice(-5); return `<span class="f5">${'·'.repeat(5 - f.length).split('').map(() => '<i></i>').join('')}${f.split('').map(c => `<i class="${c.toLowerCase()}"></i>`).join('')}</span>`; }
export function table(rows, { me, zones, hist, name, shirt }) {
  const dr = r => (r.dr > 0 ? '+' : '') + r.dr;
  return '<table class="tbl"><thead><tr><th>#</th><th>Squadra</th><th>Ultime 5</th><th>G</th><th class="big">V</th><th class="big">N</th><th class="big">P</th><th class="big">GF</th><th class="big">GS</th><th>DR</th><th>Pt</th></tr></thead><tbody>' +
    rows.map((r, i) => `<tr class="tr ${r.k === me ? 'me' : ''} ${zones ? zones(i, rows.length) : ''}"><td>${i + 1}</td><td><span class="tq"><img src="${shirt(r.k)}" alt=""><span>${ESC(name(r.k))}</span></span></td><td>${form5(r, hist)}</td><td>${r.p}</td><td class="big">${r.w}</td><td class="big">${r.d}</td><td class="big">${r.l}</td><td class="big">${r.gf}</td><td class="big">${r.ga}</td><td>${dr(r)}</td><td class="pt">${r.pts}</td></tr><tr class="ext"><td colspan="11">${r.w} vinte, ${r.d} pari, ${r.l} perse · gol ${r.gf} fatti, ${r.ga} subiti</td></tr>`).join('') + '</tbody></table>';
}
// sul telefono: tocco sulla riga = vittorie, pareggi, sconfitte e gol
document.addEventListener('click', e => { const r = e.target.closest && e.target.closest('.tbl tr.tr'); if (r && r.nextElementSibling) r.nextElementSibling.classList.toggle('on'); });
export const center = box => { const r = box && box.querySelector('.tbl tr.me'); if (r) { const b = box.getBoundingClientRect(), q = r.getBoundingClientRect(); box.scrollTop += q.top - b.top - box.clientHeight / 2 + q.height / 2; } };
// ---------- scritte dei menu': niente piu' tutto maiuscolo ----------
const KEEP = /^(vs|var|ok|tv|3d|lab|swos|spos|json|lego|gol|pt|ii|iii|iv|r\d)$/i, PROPER = ['italia', 'spagna', 'inghilterra', 'germania', 'francia', 'olanda', 'italy', 'spain', 'england', 'germany', 'france', 'netherlands', 'europa', 'europe', 'super peppe', 'primavera', 'esc', 'americhe', 'africa', 'asia', 'mondiale', 'europeo', 'world cup', 'americas cup', 'africa cup', 'asian cup', 'euros', 'americas', 'asia'];
let names = null, order = [];
export function initNames(T) { names = {}; for (const t of T) names[t.name.toUpperCase()] = title(t.name).replace(/ Del (?=Sud)/, ' del ').replace(" D'Av", " d'Av"); order = Object.keys(names).sort((a, b) => b.length - a.length); }
export const title = s => s.toLowerCase().replace(/(^|[\s'’-])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());
function seg(s) { // un pezzo di scritta
  if (!/[A-ZÀ-Ý]{2}/.test(s)) return s;
  if (/[a-zà-ÿ]/.test(s)) { let x = s.replace(/(^|[^A-Za-zÀ-ÿ])COPPA((?: |')[A-ZÀ-Ý]+)+/g, q => q.replace(/[A-ZÀ-Ý]+/g, w => ({ DELLE: 'delle', DI: 'di', D: 'd', NAZIONALE: 'nazionale', CONTINENTALE: 'continentale' })[w] || title(w))); for (const n of order) if (n.length > 3 && x.includes(n)) x = x.replace(new RegExp(`(^|[^A-ZÀ-Ýa-zà-ÿ])${n.replace(/[.*+?^$()|[\]\\]/g, '\\$&')}(?![A-ZÀ-Ýa-zà-ÿ])`, 'g'), (q, b) => b + names[n]); return x.replace(/(^|[^A-Za-zÀ-ÿ])([A-ZÀ-Ý]{4,})(?![A-Za-zÀ-ÿ])/g, (q, b, w) => KEEP.test(w) ? q : b + title(w)).replace(/\bCUP\b/g, 'Cup'); } // frasi miste: solo squadre e parole tutte maiuscole
  const t0 = s.trim(); if (names[t0]) return s.replace(t0, names[t0]); if (t0 === 'TU') return s.replace('TU', 'Tu'); if (KEEP.test(t0) || (/^[^\s]{1,3}\.?$/.test(t0))) return s;
  const hold = []; let x = s; for (const n of order) { if (n.length < 4) continue; const i = x.indexOf(n); if (i >= 0 && !/[A-ZÀ-Ý]/.test(x[i - 1] || ' ') && !/[A-ZÀ-Ý]/.test(x[i + n.length] || ' ')) { x = x.slice(0, i) + `\u0001${hold.length}\u0001` + x.slice(i + n.length); hold.push(names[n]); } }
  x = x.toLowerCase(); const m = /[a-zà-ÿ]/.exec(x); if (m && !/\u0001/.test(x.slice(0, m.index))) x = x.slice(0, m.index) + m[0].toUpperCase() + x.slice(m.index + 1);
  for (const p of PROPER) x = x.replace(new RegExp(`(^|[^a-zà-ÿ])${p}(?![a-zà-ÿ])`, 'g'), (q, a) => a + title(p)); x = x.replace(/serie ([ab])\b/gi, (q, a) => 'Serie ' + a.toUpperCase());
  return x.replace(/\u0001(\d+)\u0001/g, (q, i) => hold[+i]); }
export const soft = s => names && s ? s.split(/( · | - |: |\? |! )/).map((q, i, a) => i % 2 ? q : i && /^( - |: )$/.test(a[i - 1]) && !names[q.trim()] && /^[A-ZÀ-Ý]/.test(q) && !/[a-zà-ÿ]/.test(q) ? seg(q) : seg(q)).join('') : s;
export function softMenus(list) { // si guarda ogni scritta nuova dentro i menu' (la panchina in partita resta com'e')
  const fix = n => { const p = n.parentElement; if (!p || p.closest('script,style,.keepcase,h1,#rptitle')) return; const o = soft(n.data); if (o !== n.data) n.data = o; };
  const walk = r => { if (r.nodeType === 3) return fix(r); if (r.nodeType !== 1) return; const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); let n; const L = []; while ((n = w.nextNode())) L.push(n); L.forEach(fix); };
  const ob = new MutationObserver(M => { for (const m of M) if (m.type === 'characterData') fix(m.target); else m.addedNodes.forEach(walk); });
  for (const el of list) { walk(el); ob.observe(el, { childList: true, subtree: true, characterData: true }); }
}

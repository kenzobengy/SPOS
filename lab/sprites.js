// v31: omini "stile SWOS" per il debug: piccoli sprite pixel art disegnati da codice (grafica originale SPOS),
// con le stesse proporzioni e lo stesso tipo di animazioni dell'originale: 8 direzioni, corsa a 4 passi, pose speciali.
export const SW = 24, SH = 24;          // dimensione della cella in pixel
export const FEET = 21;                 // riga dei piedi dentro la cella

const hex = c => '#' + (c >>> 0).toString(16).padStart(6, '0');
const shade = (c, k) => { // schiarisce (k > 0) o scurisce (k < 0) un colore esadecimale
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  const f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return (f(r) << 16) | (f(g) << 8) | f(b);
};

// direzione a schermo: 0 sud (verso chi guarda), 1 sud-est, 2 est, 3 nord-est, 4 nord, 5 nord-ovest, 6 ovest, 7 sud-ovest
export function dir8(fx, fz) {
  const a = Math.atan2(fx, fz);
  return ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
}

// disegna su una griglia di pixel; mirror ribalta in orizzontale (direzioni verso ovest)
function grid() { return new Array(SW * SH).fill(null); }
function put(G, x, y, col) { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < SW && y >= 0 && y < SH) G[y * SW + x] = col; }
function rect(G, x, y, w, h, col) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(G, x + i, y + j, col); }

// figura in piedi o in corsa
function upright(G, c, d, frame, o) {
  const cx = 12, lift = o.lift || 0;      // lift: salto (colpo di testa)
  const top = FEET - 19 - lift;
  const side = d === 2 ? 1 : 0, diag = (d === 1 || d === 3) ? 1 : 0, back = (d === 3 || d === 4) ? 1 : 0;
  const run = frame >= 0;
  const st = run ? [1, 0, -1, 0][frame] : 0;   // passo: gamba avanti/indietro
  const up = run ? [0, 1, 0, 1][frame] : 0;    // rimbalzo della corsa
  const y0 = top + (run && up ? -1 : 0);
  const skin = c.skin, hair = c.hair, shirt = c.shirt, shorts = c.shorts, socks = c.socks, boot = 0x101010;
  const shirtD = shade(shirt, -0.28), skinD = shade(skin, -0.22);
  // gambe
  const legs = (lx, off, raise) => {
    const yy = y0 + 13 - raise;
    rect(G, lx, yy, 2, 2, skin); rect(G, lx, yy + 2, 2, 3, socks); rect(G, lx + (side ? 1 : 0), yy + 5, side ? 2 : 2, 1, boot);
  };
  if (side || diag) { // profilo: gambe che si aprono avanti e indietro
    const s = st * (side ? 2 : 1);
    legs(cx - 1 - s, 0, 0); legs(cx - 1 + s, 0, run && st !== 0 ? 1 : 0);
  } else { // fronte o schiena: una gamba si alza a ogni passo
    legs(cx - 3, 0, st > 0 ? 2 : 0); legs(cx + 1, 0, st < 0 ? 2 : 0);
  }
  // calzoncini
  const tw = side ? 4 : diag ? 5 : 6, tx = cx - Math.floor(tw / 2) + (side ? 0 : 0);
  rect(G, tx, y0 + 11, tw, 2, shorts);
  // maglia
  rect(G, tx, y0 + 5, tw, 6, shirt);
  rect(G, tx + tw - 1, y0 + 5, 1, 6, shirtD);           // ombra sul fianco
  // braccia
  if (o.holdBall) { // v40: portiere con la palla stretta al petto, come in SWOS
    rect(G, tx - 1, y0 + 5, 1, 3, skin); rect(G, tx + tw, y0 + 5, 1, 3, skin);
    if (!back) {
      rect(G, cx - 2, y0 + 6, 4, 3, 0xffffff); put(G, cx - 1, y0 + 7, 0x202020); put(G, cx + 1, y0 + 8, 0x202020);
      put(G, tx, y0 + 8, skin); put(G, tx + tw - 1, y0 + 8, skin);
    }
  } else if (o.armsUp) {
    rect(G, tx - 1, y0 + 1, 1, 5, skin); rect(G, tx + tw, y0 + 1, 1, 5, skin);
    put(G, tx - 1, y0 + 5, shirt); put(G, tx + tw, y0 + 5, shirt);
    if (o.card) rect(G, tx + tw + 1, y0 - 1, 2, 3, o.card === 'yellow' ? 0xffe000 : 0xe01010); // cartellino alzato
  } else if (side) {
    const a = run ? -st : 0; // il braccio oscilla al contrario della gamba
    rect(G, cx - 1 + a, y0 + 6, 2, 1, shirtD); rect(G, cx - 1 + a * 2, y0 + 7, 2, 3, skin);
  } else {
    const a = run ? st : 0;
    put(G, tx - 1, y0 + 5, shirt); rect(G, tx - 1, y0 + 6 + Math.max(0, a), 1, 3, skin);
    put(G, tx + tw, y0 + 5, shirtD); rect(G, tx + tw, y0 + 6 + Math.max(0, -a), 1, 3, skinD);
  }
  // testa (grande, come negli omini di SWOS)
  const hx = cx - 2 + (side ? 1 : diag ? 0 : 0);
  rect(G, hx, y0, 4, 5, skin);
  if (back) { // da dietro: quasi tutto capelli
    rect(G, hx, y0, 4, d === 4 ? 4 : 3, hair);
    if (d === 3) put(G, hx + 3, y0 + 3, skin);
  } else {
    rect(G, hx, y0, 4, 2, hair);
    if (side) { rect(G, hx, y0 + 2, 1, 2, hair); put(G, hx + 3, y0 + 3, skinD); }
    else if (diag) { put(G, hx, y0 + 2, hair); put(G, hx + 2, y0 + 3, skinD); put(G, hx + 3, y0 + 3, skinD); }
    else { put(G, hx + 1, y0 + 3, skinD); put(G, hx + 2, y0 + 3, skinD); }
  }
  put(G, hx, y0 + 4, skinD);
}

// figura distesa lungo una direzione a schermo (scivolata, a terra, tuffo, tuffo di testa, rovesciata)
function lying(G, c, ux, uy, o) {
  // ux, uy: verso dove punta la testa (sullo schermo, y in giu'); la figura e' centrata sulla cella
  const L = Math.hypot(ux, uy) || 1; ux /= L; uy /= L * 1.0;
  const fy = 0.8;                          // accorciamento prospettico verticale
  const cx = 12, cy = FEET - 4 - (o.lift || 0);
  const px = (t, n) => [cx + ux * t + (-uy) * n, cy + uy * fy * t + ux * fy * n];
  const blob = (t, n, r, col) => { const [x, y] = px(t, n); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 0.5) put(G, x + i, y + j, col); };
  const line = (t0, t1, n, w, col) => { for (let t = t0; t <= t1; t += 0.5) blob(t, n, w, col); };
  // gambe (dietro), calzoncini, maglia, braccia, testa
  const legSpread = o.spread || 1.3;
  line(-9, -6.5, -legSpread, 0, c.socks); line(-9, -6.5, legSpread, 0, c.socks);
  line(-6.5, -4.5, -legSpread * 0.7, 0, c.skin); line(-6.5, -4.5, legSpread * 0.7, 0, c.skin);
  blob(-9.5, -legSpread, 0, 0x101010); blob(-9.5, legSpread, 0, 0x101010);
  line(-4.5, -3.5, 0, 1.5, c.shorts);
  line(-3, 2, 0, 1.5, c.shirt);
  if (o.armsFwd) { line(2, 7, -1.8, 0, c.skin); line(2, 7, 1.8, 0, c.skin); }
  else { line(-1, 1.5, -2.2, 0, c.skin); line(-1, 1.5, 2.2, 0, c.skin); }
  blob(4, 0, 1.6, c.skin);
  blob(4.6, 0, 1, c.hair);
}

// disegna un fotogramma in un canvas 24x24
export function drawSprite(ctx, colors, fx, fz, state, anim, speed, extra = {}) {
  const G = grid();
  let d = dir8(fx, fz), mirror = false;
  if (d >= 5) { d = 8 - d; mirror = true; }   // le direzioni verso ovest sono lo specchio di quelle verso est
  const c = {
    shirt: colors.shirt, shorts: colors.shorts, socks: colors.socks,
    skin: colors.skin, hair: colors.hair,
  };
  // direzione a schermo per le pose distese
  const sx = fx * (mirror ? -1 : 1), sy = fz;
  const frame = speed > 1 ? Math.floor(((anim || 0) * 2.2) / (Math.PI / 2)) & 3 : -1;
  switch (state) {
    case 'slide': lying(G, c, -sx, -sy, { spread: 1.6 }); break;            // piedi verso la palla
    case 'down': lying(G, c, -sx, -sy, extra.hurt != null ? { spread: extra.hurt ? 2.2 : 0.6, armsFwd: !extra.hurt } : {}); break; // caduto (v36: se infortunato si contorce)
    case 'dive': lying(G, c, extra.diveSide * (mirror ? -1 : 1) || 1, 0.001, { armsFwd: true, lift: 4, spread: 0.8 }); break;
    case 'dhead': lying(G, c, sx, sy, { armsFwd: false, lift: 3 }); break;
    case 'bike': lying(G, c, -sx, -sy, { lift: 6, spread: 2 }); break;
    case 'header': case 'jhead': upright(G, c, d, -1, { lift: 3 }); break;
    default:
      upright(G, c, d, extra.throwin || extra.raised ? -1 : frame, { card: extra.card, armsUp: !!(extra.throwin || extra.raised), holdBall: !!extra.holding && !extra.throwin && !extra.raised });
  }
  // contorno scuro di un pixel attorno alla figura, come gli sprite a 16 colori
  const out = new Array(SW * SH).fill(false);
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    if (G[y * SW + x] != null) continue;
    if ((x > 0 && G[y * SW + x - 1] != null) || (x < SW - 1 && G[y * SW + x + 1] != null) ||
        (y > 0 && G[(y - 1) * SW + x] != null) || (y < SH - 1 && G[(y + 1) * SW + x] != null)) out[y * SW + x] = true;
  }
  ctx.clearRect(0, 0, SW, SH);
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const v = G[y * SW + x], X = mirror ? SW - 1 - x : x;
    if (v != null) { ctx.fillStyle = hex(v); ctx.fillRect(X, y, 1, 1); }
    else if (out[y * SW + x]) { ctx.fillStyle = 'rgba(8,8,8,0.85)'; ctx.fillRect(X, y, 1, 1); }
  }
  return `${d}${mirror}`;
}

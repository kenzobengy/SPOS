// telecamere di SPOS, prese dal gioco (lift.py)
const SWOS_TILT = Math.acos(0.80);
const VIEW_H = S.C5 ? 83 : 43; // v118: nel calcio a 5 un po' piu' larga
const isBehind = () => settings.camera === 'behind' || settings.camera === 'behind2'; // v167: due viste da dietro: normale e vicina (la vicina solo in carriera)
const tvMode = () => settings.camera === 'tvnear' || settings.camera === 'tvfar' || isBehind() || !!(game && game.so);
const spTopOn = () => settings.camera === 'swos' && !!settings.spBehindTop && !!game && !game.so; // v90: vista da dietro sui calci piazzati anche dall'alto // v76: ai rigori finali sempre da dietro, anche dall'alto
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
const tvc = { z: 0, x: 0, off: 0, init: false };
const spc = { on: false, gz: 0, taker: -1, t: 0 };
let spPrevOn = false;
let spDirUp = false, spOffT = 0; /* v103 */
let drone = null; // v90b: dichiarato qui: serve anche ai calci piazzati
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
function camPose(c = camera) {
  if (c.isOrthographicCamera) return { p: c.position.clone(), q: c.quaternion.clone(), fov: 2 * Math.atan((c.top - c.bottom) / 2 / 150) * 180 / Math.PI, o: true }; // v107: come nella v104
  return { p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov };
}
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
let transFade = 0; // v94: dissolvenza al nero tra due inquadrature (in alternativa al drone)
const droneCam = new THREE.PerspectiveCamera(40, 1, 0.5, 2500);
const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);

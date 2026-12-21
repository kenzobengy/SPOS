// v90: campo "Spazio" (solo amichevoli, per il figlio di Peppe):
// galassie che ruotano sullo sfondo, stelle e pianeti, campo con le linee al neon,
// porte a buco nero che risucchiano la palla al gol e un buco bianco a centrocampo che la risputa alla ripresa.
// Tutto qui e' solo grafica: la partita (sim.js) non cambia, a parte un po' meno gravita' su testa, tuffi e scivolate.
import * as THREE from 'three';

const rand = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(91);

function galaxyTexture(hue, arms) {
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
  const g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, `hsla(${hue + 30},90%,92%,0.95)`); g.addColorStop(0.12, `hsla(${hue + 20},80%,70%,0.55)`);
  g.addColorStop(0.5, `hsla(${hue},70%,40%,0.12)`); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, S, S);
  // bracci a spirale fatti di tante stelline
  for (let i = 0; i < 2600; i++) {
    const arm = i % arms, t = rand() ** 0.7, r = t * S * 0.46, a = arm * (Math.PI * 2 / arms) + t * 5.2 + (rand() - 0.5) * 0.55;
    const x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r, l = 55 + rand() * 40;
    c.fillStyle = `hsla(${hue + rand() * 60 - 20},85%,${l}%,${0.25 + (1 - t) * 0.6})`;
    const sz = rand() < 0.04 ? 2.2 : 1.1; c.fillRect(x, y, sz, sz);
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
function planetTexture(c1, c2, bands) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d');
  for (let y = 0; y < 128; y++) { const t = (Math.sin(y / 128 * Math.PI * bands + Math.sin(y * 0.3) * 0.6) + 1) / 2; const a = new THREE.Color(c1).lerp(new THREE.Color(c2), t); c.fillStyle = '#' + a.getHexString(); c.fillRect(0, y, 256, 1); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
function diskTexture(inner, outer) {
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
  const g = c.createRadialGradient(S / 2, S / 2, S * 0.18, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.08, inner); g.addColorStop(0.45, outer); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, S, S);
  // striature che girano: si vede che ruota
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 3 + rand() * 5; c.beginPath(); c.arc(S / 2, S / 2, S * (0.22 + rand() * 0.26), a, a + 0.5 + rand() * 0.8); c.stroke(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
function glowTexture(col) {
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
  const g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); g.addColorStop(0, col); g.addColorStop(0.35, col.replace(/[\d.]+\)$/, '0.35)')); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, S, S); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
// prato dello spazio: piastre scure con una griglia luminosa leggera (le linee del campo restano sopra, al neon)
export function spaceGroundTexture(W, L, M) {
  const px = 8, cw = Math.round((W + 2 * M) * px), ch = Math.round((L + 2 * M) * px);
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#120b2e'); g.addColorStop(0.5, '#0a1430'); g.addColorStop(1, '#120b2e');
  c.fillStyle = g; c.fillRect(0, 0, cw, ch);
  for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? 'rgba(60,40,140,0.18)' : 'rgba(20,60,140,0.12)'; c.fillRect(0, i * ch / 12, cw, ch / 12); }
  c.strokeStyle = 'rgba(120,200,255,0.10)'; c.lineWidth = 1;
  for (let x = 0; x < cw; x += px * 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, ch); c.stroke(); }
  for (let y = 0; y < ch; y += px * 4) { c.beginPath(); c.moveTo(0, y); c.lineTo(cw, y); c.stroke(); }
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(200,220,255,${rand() * 0.25})`; c.fillRect(rand() * cw, rand() * ch, 1, 1); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
}

export function createSpace(scene, HW, HL, goalH) {
  const group = new THREE.Group(); group.visible = false; scene.add(group);
  // stelle
  { const n = 3500, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const u = rand() * 2 - 1, a = rand() * Math.PI * 2, r = 650, s = Math.sqrt(1 - u * u);
      pos.set([Math.cos(a) * s * r, u * r * 0.8 + 60, Math.sin(a) * s * r], i * 3); const w = 0.6 + rand() * 0.4, tint = rand(); col.set([w * (tint < 0.2 ? 1 : 0.85), w * 0.9, w * (tint > 0.8 ? 1 : 0.9)], i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    group.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.6, vertexColors: true, sizeAttenuation: false, fog: false, depthWrite: false }))); }
  // galassie che ruotano
  const galaxies = [];
  [[200, 4, -380, 160, -300, 260], [290, 2, 420, 220, 160, 200], [30, 3, 80, 300, 520, 300], [160, 2, -300, 90, 420, 170], [330, 3, 360, 60, -420, 180]].forEach(([hue, arms, x, y, z, size]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: galaxyTexture(hue, arms), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); m.rotateX((rand() - 0.5) * 0.9); m.userData.spin = (rand() < 0.5 ? -1 : 1) * (0.03 + rand() * 0.04);
    group.add(m); galaxies.push(m);
  });
  // pianeti (uno con gli anelli)
  const planets = [];
  { const p = new THREE.Mesh(new THREE.SphereGeometry(55, 32, 20), new THREE.MeshBasicMaterial({ map: planetTexture(0xd9a066, 0x8a4a2a, 9), fog: false }));
    p.position.set(-230, 70, 260); group.add(p); planets.push(p);
    const ring = new THREE.Mesh(new THREE.RingGeometry(70, 105, 64), new THREE.MeshBasicMaterial({ color: 0xe8d0a0, transparent: true, opacity: 0.45, side: THREE.DoubleSide, fog: false }));
    ring.position.copy(p.position); ring.rotation.x = 1.25; ring.rotation.y = 0.3; group.add(ring);
    const q = new THREE.Mesh(new THREE.SphereGeometry(30, 28, 16), new THREE.MeshBasicMaterial({ map: planetTexture(0x4aa0e0, 0x1a3a8a, 5), fog: false }));
    q.position.set(260, 120, -240); group.add(q); planets.push(q); }
  // v90b: sotto il campo (che e' quasi trasparente) un fondale di stelle e galassie: si vede anche dalla visuale dall'alto
  const floorGal = [];
  { const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
    c.fillStyle = '#02020a'; c.fillRect(0, 0, S, S);
    const neb = (x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, S, S); };
    neb(300, 380, 320, 'rgba(90,40,160,.35)'); neb(760, 640, 360, 'rgba(30,80,170,.3)'); neb(640, 220, 200, 'rgba(180,60,120,.22)');
    for (let i = 0; i < 2600; i++) { const b = rand(); c.fillStyle = `rgba(${200 + b * 55},${200 + b * 55},255,${0.3 + b * 0.7})`; const z = rand() < 0.03 ? 2.4 : 1.2; c.fillRect(rand() * S, rand() * S, z, z); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshBasicMaterial({ map: tex, fog: false, depthWrite: false }));
    fl.rotation.x = -Math.PI / 2; fl.position.y = -60; fl.renderOrder = -20; group.add(fl);
    [[200, 4, -30, 40, 130], [300, 2, 50, -60, 110], [40, 3, -45, -70, 70], [160, 2, 55, 55, 80]].forEach(([hue, arms, x, z, size]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: galaxyTexture(hue, arms), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, -58, z); m.renderOrder = -19; m.userData.spin = (rand() < 0.5 ? -1 : 1) * (0.04 + rand() * 0.05); group.add(m); floorGal.push(m);
    }); }
  // buchi neri dentro le porte: orizzonte nero, disco che gira, alone
  const holes = [];
  for (const s of [-1, 1]) {
    const h = new THREE.Group(); h.position.set(0, goalH * 0.5, s * (HL + 1.25));
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.15, 32, 20), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false, transparent: true, opacity: 1 })); // v94: trasparente gia' dalla creazione (cambiarlo dopo non aveva effetto)
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,150,60,0.9)'), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    halo.scale.setScalar(6.5);
    const disk = new THREE.Mesh(new THREE.RingGeometry(1.25, 3.0, 64), new THREE.MeshBasicMaterial({ map: diskTexture('rgba(255,240,200,1)', 'rgba(255,90,30,0.75)'), transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    disk.rotation.x = Math.PI / 2 - 0.35 * s;
    const disk2 = new THREE.Mesh(new THREE.RingGeometry(1.2, 2.2, 64), new THREE.MeshBasicMaterial({ map: diskTexture('rgba(220,200,255,1)', 'rgba(140,60,255,0.6)'), transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    disk2.lookAt(0, 0, -s); // anello di luce "piegata" attorno al buco, di fronte al campo
    h.add(halo, disk, disk2, core); group.add(h); holes.push({ h, disk, disk2, halo, core, s });
  }
  // buco bianco a centrocampo: disco luminoso a terra che pulsa
  const white = new THREE.Group(); white.position.set(0, 0.03, 0);
  const wDisk = new THREE.Mesh(new THREE.CircleGeometry(2.4, 48), new THREE.MeshBasicMaterial({ map: glowTexture('rgba(255,255,255,1)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  wDisk.rotation.x = -Math.PI / 2;
  const wRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.9, 48), new THREE.MeshBasicMaterial({ map: diskTexture('rgba(255,255,255,1)', 'rgba(140,220,255,0.7)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  wRing.rotation.x = -Math.PI / 2;
  const burst = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.2, 48), new THREE.MeshBasicMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  burst.rotation.x = -Math.PI / 2; burst.position.y = 0.05;
  white.add(wDisk, wRing, burst); group.add(white);

  // v127: scia della palla, lampo e onda del buco nero
  const TRAIL = 60, trM = new THREE.Matrix4(), trC = new THREE.Color();
  const trail = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), TRAIL); trail.frustumCulled = false; trail.visible = false; trail.setColorAt(0, trC.setRGB(1, 1, 1));
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,250,235,1)'), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false })); flash.visible = false;
  const pulse = new THREE.Mesh(new THREE.RingGeometry(0.55, 1.25, 48), new THREE.MeshBasicMaterial({ map: diskTexture('rgba(255,244,220,1)', 'rgba(255,140,60,0.7)'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); pulse.rotation.x = -Math.PI / 4; pulse.visible = false;
  group.add(trail, flash, pulse);
  // avanzamento della spirale secondo per secondo, calcolato una volta: cosi' partita e replay (anche al rallentatore o tornando indietro) mostrano la stessa cosa
  const T1 = 0.45, UT = [0]; { let u = 0; while (u < 1) { const sl = Math.min(1, Math.max(0, (u - 0.58) / 0.12)); u = Math.min(1, u + 0.42 / 120 * ((1 + u * 1.2) * (1 - sl) + 0.45 * sl)); UT.push(u); } } // dal terzo giro in poi rallenta
  const U_END = (UT.length - 1) / 120, uAt = t => { if (t <= 0) return 0; const k = t * 120, i = Math.floor(k); return i >= UT.length - 1 ? 1 : UT[i] + (UT[i + 1] - UT[i]) * (k - i); };
  const fxOff = () => { trail.visible = flash.visible = pulse.visible = false; for (const o of holes) o.h.scale.setScalar(1); };
  function swallowDraw(w, ballMesh) {
    flash.visible = pulse.visible = false;
    // v127: spaghettificazione: 4 giri larghi che si stringono, scia luminosa, gli ultimi giri al rallentatore, poi lampo e pulsazione del buco
    w.u = uAt(w.t - T1); w.e = Math.max(0, w.t - T1 - U_END);
    const hx = 0, hy = goalH * 0.5, hz = w.s * (HL + 1.25), R0 = 4.6, tilt = -0.35 * w.s;
    const at = u => { const ang = u * 4 * Math.PI * 2, f = u > 0.94 ? Math.max(0, (1 - u) / 0.06) : 1, e = (1 - Math.min(1, u / 0.94)) ** 0.85, r = (1.4 + (R0 - 1.4) * e) * f, rz = (1.32 + 0.65 * e) * f; // gli ultimi giri sfiorano l'orizzonte senza finirci dentro (si vedono)
      return [hx + Math.cos(ang) * r, hy + Math.max(-0.95, Math.sin(ang) * r * Math.sin(tilt) * 0.6), hz + Math.sin(ang) * rz * Math.cos(tilt)]; };
    const p0 = at(0); let px, py, pz, stretch = 1, thin = 1;
    if (w.t < T1) { const k = w.t / T1; px = w.x + (p0[0] - w.x) * k; py = w.y + (p0[1] - w.y) * k; pz = w.z + (p0[2] - w.z) * k; }
    else {
      [px, py, pz] = at(w.u); stretch = 1 + w.u * 6; thin = Math.max(0.14, 1 - w.u * 0.82); }
    ballMesh.position.set(px, py, pz);
    if (stretch > 1.01) { const q = at(Math.min(1, w.u + 0.004)); if (w.u < 0.995) ballMesh.lookAt(q[0], q[1], q[2]); ballMesh.scale.set(w.sc * thin, w.sc * thin, w.sc * stretch * thin * 1.4); }
    if (w.u > 0 && w.u < 1) { const len = 0.05 + w.u * 0.13; for (let i = 0; i < TRAIL; i++) { const f = i / TRAIL, q = at(Math.max(0, w.u - f * len)), z = 0.17 * (1 - f) * (0.45 + thin * 0.55); trM.makeScale(z, z, z).setPosition(q[0], q[1], q[2]); trail.setMatrixAt(i, trM); trail.setColorAt(i, trC.setRGB(1 - f * 0.1, (1 - f) ** 1.2 * 0.8 + 0.1, (1 - f) ** 3).multiplyScalar(1 - f)); }
      trail.instanceMatrix.needsUpdate = trail.instanceColor.needsUpdate = true; trail.visible = true; } else trail.visible = false;
    if (w.u >= 1) { ballMesh.visible = false; const o = holes[w.s < 0 ? 0 : 1], k = Math.min(1, w.e / 0.7);
      flash.position.set(hx, hy, hz - w.s * 1.3); flash.visible = pulse.visible = k < 1; flash.scale.setScalar(3 + 9 * Math.min(1, w.e / 0.18)); flash.material.opacity = Math.max(0, 1 - w.e / 0.45);
      pulse.position.copy(flash.position); pulse.scale.setScalar(1 + k * 6); pulse.material.opacity = (1 - k) * 0.9; w.big = true; o.h.scale.setScalar(1 + 0.35 * Math.sin(Math.min(1, w.e / 0.7) * Math.PI * 2) * (1 - k)); }
  }
  const st = { swallow: null, spit: null, t: 0, rp: false };
  return {
    group,
    setOn(on) { group.visible = on; st.swallow = st.spit = null; trail.visible = flash.visible = pulse.visible = false; for (const o of holes) o.h.scale.setScalar(1); },
    // da chiamare ogni fotogramma dopo aver messo la palla al suo posto: anima il gol e la ripresa
    // rp (replay): { x, y, z, t } = dove era la palla al gol e secondi passati da allora
    update(dt, g, ballMesh, live, rp) {
      if (!group.visible) return;
      st.t += dt;
      for (const m of galaxies) m.rotateZ(m.userData.spin * dt);
      for (const m of floorGal) m.rotation.z += m.userData.spin * dt;
      { const op = this.see ? 0.18 : 1; for (const o of holes) { o.core.material.opacity += (op - o.core.material.opacity) * Math.min(1, dt * 6); o.core.material.depthWrite = o.core.material.opacity > 0.9;
        o.disk.material.opacity = o.disk2.material.opacity = 0.25 + 0.75 * o.core.material.opacity; o.halo.material.opacity = (0.75 + Math.sin(st.t * 3 + o.s) * 0.15) * (0.2 + 0.8 * o.core.material.opacity); } } // v90b: dalla vista del portiere si vede dove va la palla
      for (const p of planets) p.rotation.y += dt * 0.02;
      for (const o of holes) { o.disk.rotation.z += dt * 1.6; o.disk2.rotation.z -= dt * 0.9; }
      wRing.rotation.z -= dt * 0.8; const pul = 1 + Math.sin(st.t * 2.2) * 0.08; wDisk.scale.setScalar(pul);
      if (rp) { if (!st.rp) { st.rp = true; } fxOff(); swallowDraw({ x: rp.x, y: rp.y, z: rp.z, s: Math.sign(rp.z) || 1, sc: ballMesh.scale.x, t: rp.t }, ballMesh); return; } // v127: anche nei replay la palla finisce nel buco nero
      if (st.rp || !live) { st.rp = false; if (!st.swallow || !live) fxOff(); }
      if (!g || !live) return;
      // gol: la palla viene risucchiata a spirale dentro il buco nero, poi sparisce fino alla ripresa
      if (g.mode === 'goal') {
        if (!st.swallow) st.swallow = { x: ballMesh.position.x, y: ballMesh.position.y, z: ballMesh.position.z, s: Math.sign(g.ball.z) || 1, sc: ballMesh.scale.x, t: 0 };
        st.swallow.t += dt; swallowDraw(st.swallow, ballMesh);
        st.spit = { pending: true };
        return;
      }
      if (st.swallow) { trail.visible = flash.visible = pulse.visible = false; for (const o of holes) o.h.scale.setScalar(1); }
      st.swallow = null;
      // ripresa dopo il gol: il buco bianco risputa la palla con un lampo
      if (st.spit && g.mode === 'restart' && g.restart && g.restart.type === 'kickoff') {
        const sp = st.spit; if (sp.pending) { sp.pending = false; sp.t = 0; }
        sp.t += dt; const k = Math.min(1, sp.t / 1.1);
        const sc = ballMesh.scale.x, y = Math.sin(k * Math.PI) * 4.2;
        { const th = Math.max(0, 1 - k / 0.75) ** 1.5, wd = 1 - 0.82 * th, ln = 1 + th * 9; ballMesh.rotation.set(0, 0, 0); ballMesh.scale.set(sc * wd, sc * ln, sc * wd); ballMesh.position.y += y + 0.26 * sc * (ln - 1) * Math.min(1, k * 6); } // v127: esce come un filo che si accorcia e torna tondo
        burst.material.opacity = Math.max(0, 1 - k * 1.4); burst.scale.setScalar(1 + k * 9);
        wDisk.scale.setScalar(pul * (1 + (1 - k) * 1.5));
        if (k >= 1) st.spit = null;
      } else if (st.spit && g.mode === 'play') st.spit = null;
      if (!st.spit) burst.material.opacity = 0;
    },
    get spitting() { return !!st.spit && !st.spit.pending; },
  };
}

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
  // buchi neri dentro le porte: orizzonte nero, disco che gira, alone
  const holes = [];
  for (const s of [-1, 1]) {
    const h = new THREE.Group(); h.position.set(0, goalH * 0.5, s * (HL + 1.25));
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.15, 32, 20), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,150,60,0.9)'), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    halo.scale.setScalar(6.5);
    const disk = new THREE.Mesh(new THREE.RingGeometry(1.25, 3.0, 64), new THREE.MeshBasicMaterial({ map: diskTexture('rgba(255,240,200,1)', 'rgba(255,90,30,0.75)'), transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    disk.rotation.x = Math.PI / 2 - 0.35 * s;
    const disk2 = new THREE.Mesh(new THREE.RingGeometry(1.2, 2.2, 64), new THREE.MeshBasicMaterial({ map: diskTexture('rgba(220,200,255,1)', 'rgba(140,60,255,0.6)'), transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    disk2.lookAt(0, 0, -s); // anello di luce "piegata" attorno al buco, di fronte al campo
    h.add(halo, disk, disk2, core); group.add(h); holes.push({ h, disk, disk2, halo, s });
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

  const st = { swallow: null, spit: null, t: 0 };
  return {
    group,
    setOn(on) { group.visible = on; st.swallow = st.spit = null; },
    // da chiamare ogni fotogramma dopo aver messo la palla al suo posto: anima il gol e la ripresa
    update(dt, g, ballMesh, live) {
      if (!group.visible) return;
      st.t += dt;
      for (const m of galaxies) m.rotateZ(m.userData.spin * dt);
      for (const p of planets) p.rotation.y += dt * 0.02;
      for (const o of holes) { o.disk.rotation.z += dt * 1.6; o.disk2.rotation.z -= dt * 0.9; o.halo.material.opacity = 0.75 + Math.sin(st.t * 3 + o.s) * 0.15; }
      wRing.rotation.z -= dt * 0.8; const pul = 1 + Math.sin(st.t * 2.2) * 0.08; wDisk.scale.setScalar(pul);
      if (!g || !live) return;
      // gol: la palla viene risucchiata a spirale dentro il buco nero, poi sparisce fino alla ripresa
      if (g.mode === 'goal') {
        if (!st.swallow) st.swallow = { x: ballMesh.position.x, y: ballMesh.position.y, z: ballMesh.position.z, s: Math.sign(g.ball.z) || 1, sc: ballMesh.scale.x, t: 0 };
        const w = st.swallow; w.t += dt; const k = Math.min(1, w.t / 1.3), e = k * k;
        const hx = 0, hy = goalH * 0.5, hz = w.s * (HL + 1.25), ang = e * 9, rr = (1 - e) * 1.2;
        ballMesh.position.set(w.x + (hx - w.x) * e + Math.cos(ang) * rr * (1 - e), w.y + (hy - w.y) * e + Math.sin(ang) * rr * 0.5 * (1 - e), w.z + (hz - w.z) * e);
        ballMesh.scale.setScalar(w.sc * Math.max(0.001, 1 - e)); ballMesh.rotation.y += dt * 20 * e;
        if (k >= 1) ballMesh.visible = false;
        st.spit = { pending: true };
        return;
      }
      st.swallow = null;
      // ripresa dopo il gol: il buco bianco risputa la palla con un lampo
      if (st.spit && g.mode === 'restart' && g.restart && g.restart.type === 'kickoff') {
        const sp = st.spit; if (sp.pending) { sp.pending = false; sp.t = 0; }
        sp.t += dt; const k = Math.min(1, sp.t / 1.1);
        const sc = ballMesh.scale.x, y = Math.sin(k * Math.PI) * 4.2;
        ballMesh.position.y += y; ballMesh.scale.setScalar(sc * Math.min(1, 0.15 + k * 1.2));
        burst.material.opacity = Math.max(0, 1 - k * 1.4); burst.scale.setScalar(1 + k * 9);
        wDisk.scale.setScalar(pul * (1 + (1 - k) * 1.5));
        if (k >= 1) st.spit = null;
      } else if (st.spit && g.mode === 'play') st.spit = null;
      if (!st.spit) burst.material.opacity = 0;
    },
    get spitting() { return !!st.spit && !st.spit.pending; },
  };
}

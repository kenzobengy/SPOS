// ingresso in campo di SPOS, preso dal gioco (lift.py)
const mkIntro = S => { const HW = S.PITCH.W / 2, HL = S.PITCH.L / 2;
const IT = { A: 2.5, F0: 3.2, F1: 11.2, F2: 11.6, F3: 19.6, R: 20, END: 24.5 }; // stadio, formazione casa, formazione trasferta, corsa ai posti, fine
const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
const tri = (t, P) => { const u = ((t % P) + P) % P / P; return u < 0.5 ? u * 2 : 2 - u * 2; }; // 0..1..0
const kfAt = (t, L) => { // posizione lungo una serie di tappe [tempo, x, z, fx, fz]: tra due tappe si va con partenza e arrivo dolci
  if (t <= L[0][0]) return { x: L[0][1], z: L[0][2], fx: L[0][3] ?? 1, fz: L[0][4] ?? 0 };
  for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; if (t <= b[0]) { const k = ease((t - a[0]) / Math.max(1e-3, b[0] - a[0])), dx = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dz);
    if (d > 0.05) return { x: a[1] + dx * k, z: a[2] + dz * k, fx: dx / d, fz: dz / d };
    const fx = (a[3] ?? 1) + ((b[3] ?? a[3] ?? 1) - (a[3] ?? 1)) * k, fz = (a[4] ?? 0) + ((b[4] ?? a[4] ?? 0) - (a[4] ?? 0)) * k; return { x: a[1], z: a[2], fx, fz }; } }
  const e = L[L.length - 1]; return { x: e[1], z: e[2], fx: e[3] ?? 1, fz: e[4] ?? 0 }; };
const greedy = (anc, rest, SP) => { const free = rest.slice(), out = []; SP = SP.slice(0, rest.length); // ognuno nel posto piu' vicino al suo
  while (free.length && out.filter(x => x != null).length < SP.length) { let bd = 1e9, bk = -1, bj = -1; SP.forEach((z, k) => { if (out[k] != null) return; free.forEach((j, jj) => { const d = Math.hypot(anc[j].u - z[0], anc[j].v - z[1]); if (d < bd) { bd = d; bk = k; bj = jj; } }); }); out[bk] = free[bj]; free.splice(bj, 1); }
  return [...out, ...free]; };
function warmPlan(rows, kp, sg, kind) { // chi fa cosa, vicino al proprio posto (cosi' poi la corsa al posto e' breve)
  return rows.map((row, tm) => { const s = sg[tm], anc = row.map(p => ({ u: -kp[p.id].x * s, v: Math.max(3, kp[p.id].z * s) })), n = row.length;
    const P = row.map(() => ({ role: 'jog', cu: 0, cv: 10 })); P[0] = { role: kind === 2 ? 'gk2' : 'gk' }; if (n < 2) return { P, pairs: [], shoot: -1, anc };
    const cl = (x, a, b) => Math.max(a, Math.min(b, x));
    if (kind === 2) { const cap = Math.max(1, Math.floor(n / 2)); P[cap] = { role: 'capt2' }; let k = 0; for (let i = 1; i < n; i++) if (i !== cap) P[i] = { role: 'file', k: k++ }; P[cap].k = k; return { P, pairs: [], shoot: -1, anc, cap }; }
    if (kind === 3) { for (let i = 0; i < n; i++) P[i] = { role: 'row', k: i, ju: cl(anc[i].u, -HW + 6, HW - 6), jv: i === 0 ? HL - 6 : cl(anc[i].v + 4, 6, HL - 8) }; return { P, pairs: [], shoot: -1, anc }; }
    let sh = 1; for (let i = 2; i < n; i++) if (anc[i].v > anc[sh].v) sh = i; P[sh] = { role: 'shoot' };
    const rest0 = []; for (let i = 1; i < n; i++) if (i !== sh) rest0.push(i);
    if (kind === 1) { const C = { u: -8, v: 15 }, rg = k => ({ u: C.u + 4.5 * Math.cos(k * 1.2566 + 0.3), v: C.v + 4.5 * Math.sin(k * 1.2566 + 0.3) });
      const SP = [0, 1, 2, 3, 4].map(k => [rg(k).u, rg(k).v]).concat([[C.u, C.v], [10, 8], [10, 8], [27 * s, 17]]), rest = greedy(anc, rest0, SP);
      const ring = [];
      rest.forEach((i, k) => { if (k < 5) { P[i] = { role: 'ring', j: k, C, R: 4.5 }; ring.push(i); } else if (k === 5) P[i] = { role: 'mid', C };
        else if (k === 6 || k === 7) P[i] = { role: tm === 0 && k === 7 ? 'ctalk' : 'jog', cu: 10, cv: 8, first: k === 6 };
        else if (k === 8) P[i] = { role: tm === 1 ? 'capt' : 'sprint', cu: 27 * s, cv: 8 };
        else P[i] = { role: 'solo', cu: cl(anc[i].u, -HW + 13, HW - 13), cv: cl(anc[i].v, 30, HL - 22) }; });
      return { P, pairs: [], shoot: sh, anc, ring, C }; }
    const rest = greedy(anc, rest0, [[-18.5, 13], [-7.5, 13], [7.5, 19], [18.5, 19], [0, 7], [0, 7], [-27, 17], [21, 28], [23, 28]]);
    const R = ['pass', 'pass', 'pass', 'pass', 'jog', 'jog', 'sprint', 'talk', 'talk'], pairs = [];
    for (let k = 0; k < rest.length; k++) { const i = rest[k], role = R[k] || 'solo', grp = role === 'sprint' || role === 'solo' ? [i] : [rest[k - (k % 2)], rest[k - (k % 2) + 1]].filter(x => x != null);
      const cu = grp.reduce((a2, j) => a2 + anc[j].u, 0) / grp.length, cv = grp.reduce((a2, j) => a2 + anc[j].v, 0) / grp.length;
      const Z = [[-13, 13], [-13, 13], [13, 19], [13, 19], [0, 7], [0, 7], [-27, 8], [22, 28], [22, 28]][k] || [cl(cu, -HW + 13, HW - 13), cl(cv, 30, HL - 22)];
      P[i] = { role: grp.length < 2 && role !== 'sprint' ? 'solo' : role, first: grp[0] === i, cu: Z[0], cv: Z[1], k };
      if (role === 'pass' && grp.length === 2 && grp[0] === i) pairs.push([grp[0], grp[1], pairs.length * 0.8]); }
    return { P, pairs, shoot: sh, anc }; });
}
const coachSpot = t => ({ x: S.BENCH.x + 1.3, z: S.BENCH.z[t] + (t ? -4.6 : 4.6) });
const rowPos = (tm, k) => { const zb = S.BENCH.z[tm], d = Math.sign(zb) || 1; return { x: -HW + 2.4, z: zb + d * (k - 5) * 1.25 }; };
function ringBall(I, tm, t) { const q = I.plan[tm], s = I.sg[tm], ph = tm * 1.3, n = Math.floor((t + ph) / 0.95), c = (t + ph) - n * 0.95, sq = m => ((m * 2 + Math.floor(m / 3)) % 5 + 5) % 5;
  const rp = j => { const a = j * 1.2566 + 0.3; return { u: q.C.u + 4.1 * Math.cos(a), v: q.C.v + 4.1 * Math.sin(a) }; }, A = rp(sq(n)), B = rp(sq(n + 1)), k = Math.min(1, c / 0.55);
  return { u: A.u + (B.u - A.u) * k, v: A.v + (B.v - A.v) * k, x: -(A.u + (B.u - A.u) * k) * s, z: (A.v + (B.v - A.v) * k) * s }; }
const fileTh = (tm, t) => { const T = t + tm * 2.1, st = Math.floor(T / 5) + ease(((T % 5) - 3) / 1.5); return 0.27 * T + 0.22 * st; };
function warmSpot(I, tm, i, n, t) {
  const s = I.sg[tm], ph = tm * 1.7, W = (u, v, fu, fv, x) => ({ x: -u * s, z: v * s, fx: -fu * s, fz: fv * s, ...(x || {}) }), q = I.plan[tm].P[i];
  const jog = (q2, tt) => { const P = 14, sh2 = q2.role === 'solo' ? i : 0, k = tri(tt + ph + sh2, P), u = q2.cu - 8 + 16 * ease(k), dir = ((tt + ph + sh2) % P) < P / 2 ? 1 : -1, off = q2.first ? 0.7 : -0.7; return W(u, q2.cv + off, dir, 0); };
  const sprint = (q2, tt) => { const P = 8, c = (tt + ph) % P, v = c < 2.8 ? ease(c / 2.8) * 18 : c < 3.4 ? 18 : c < 7.4 ? 18 - (c - 3.4) / 4 * 18 : 0; return W(q2.cu, q2.cv + v, 0, c < 3.4 ? 1 : -1); };
  const file = (k, tt) => { const th = fileTh(tm, tt) - k * (2.3 / 12), cu = 0, cv = HL * 0.42, ru = 15, rv = 9; return W(cu + ru * Math.cos(th), cv + rv * Math.sin(th), -ru * Math.sin(th), rv * Math.cos(th)); };
  if (q.role === 'gk') { // portiere: si sposta sulla linea seguendo il tiratore e para
    const c = (t + ph) % 3.6, sd = Math.floor((t + ph) / 3.6) % 2 ? 1 : -1, k = c > 0.7 && c < 1.3 ? ease((c - 0.7) / 0.5) : c >= 1.3 && c < 2.1 ? 1 : c >= 2.1 && c < 2.6 ? 1 - ease((c - 2.1) / 0.5) : 0;
    return W(sd * 1.3 * k, HL - 1.2, 0, -1, { gk: { c, sd, k } }); }
  if (q.role === 'gk2') { const c = (t + tm * 0.9) % 3.2, cyc = Math.floor((t + tm * 0.9) / 3.2), dv = cyc % 3 === 1, sd = cyc % 2 ? 1 : -1, k = dv && c > 2.0 && c < 2.9 ? Math.sin((c - 2.0) / 0.9 * Math.PI) : 0;
    return W(sd * 1.0 * k, HL - 1.5, 0, -1, { gk2: { c, sd, k, cyc } }); }
  if (q.role === 'shoot') { const c = (t + ph) % 3.6, v0 = HL - 15.5, v = c < 0.5 ? v0 + ease(c / 0.5) * 2.2 : c < 1.2 ? v0 + 2.2 - (c - 0.5) / 0.7 * 0.8 : c < 2.6 ? v0 + 1.4 - ease((c - 1.2) / 1.4) * 1.4 : v0;
    return W(0.4, v, 0, 1); }
  if (q.role === 'pass') { const du = 5.5, step = Math.sin((t + i) * 3.1) * 0.35;
    return W(q.cu + (q.first ? -du : du) + step, q.cv + Math.cos((t + i) * 2.3) * 0.3, q.first ? 1 : -1, 0); }
  if (q.role === 'jog' || q.role === 'solo') return jog(q, t);
  if (q.role === 'sprint') return sprint(q, t);
  if (q.role === 'ring') { const a = q.j * 1.2566 + 0.3, sw = Math.sin(t * 2.6 + q.j) * 0.3; return W(q.C.u + (q.R + sw) * Math.cos(a), q.C.v + (q.R + sw) * Math.sin(a), -Math.cos(a), -Math.sin(a)); }
  if (q.role === 'mid') { const b = ringBall(I, tm, t), u = q.C.u + (b.u - q.C.u) * 0.55, v = q.C.v + (b.v - q.C.v) * 0.55, d = Math.hypot(b.u - u, b.v - v) || 1; return W(u, v, (b.u - u) / d, (b.v - v) / d); }
  if (q.role === 'ctalk') { const c = coachSpot(0); if (t < 15) { const j = jog(q, 15), P = kfAt(t, [[0, -HW + 0.9, c.z, -1, 0], [9.4, -HW + 0.9, c.z, -1, 0], [15, j.x, j.z]]); return { ...P, ...(t < 9.4 ? { nod: true } : {}) }; } return jog(q, t); }
  if (q.role === 'capt') { if (t < 9 || t > 19) return sprint(q, t); const a = sprint(q, 9), b = sprint(q, 19), P = kfAt(t, [[9, a.x, a.z], [12, -HW + 1.9, 1.3, -0.6, -0.8], [16, -HW + 1.9, 1.3, -0.6, -0.8], [19, b.x, b.z]]); return { ...P, ...(t > 13 && t < 14.2 ? { shake: true } : {}) }; }
  if (q.role === 'file') return file(q.k, t);
  if (q.role === 'capt2') { if (t > 15) return file(q.k, t); const f = file(q.k, 15), z0 = 1.4 * s, P = kfAt(t, [[2.5, 0, 9 * s, 0, -s], [5.5, 0.4, z0, 0, -s], [10.4, 0.4, z0, 0, -s], [15, f.x, f.z]]); // v112: restano rivolti verso arbitro e moneta (prima si giravano dando le spalle)
    return { ...P, ...((t > 5.8 && t < 6.8) || (t > 9.5 && t < 10.2) ? { shake: true } : {}), ...(t > 8.5 && t < 9.3 ? { look: true } : {}), ...(t > 8.7 && t < 9.3 && tm === I.win ? { point: true } : {}) }; }
  if (q.role === 'row') { const r0 = rowPos(tm, q.k), oA = tt => { const c2 = (tt + q.k * 0.75) % 7.5; return c2 < 1.6 ? 4 * tri(c2, 1.6) : 0; }, c = (t + q.k * 0.75) % 7.5, out = oA(t), r = { x: r0.x + (t < 12 ? 0 : oA(12)), z: r0.z };
    if (t < 12) return { x: r.x + out, z: r.z, fx: c < 0.8 || c >= 1.6 ? 1 : -1, fz: 0, hop: c >= 1.6 };
    const lp = tt => { const w = tt * 1.1 + q.k; return W(q.ju + 2.2 * Math.cos(w), q.jv + 1.5 * Math.sin(w), -Math.sin(w), Math.cos(w)); }, L = lp(t), d = Math.max(2, Math.hypot(L.x - r.x, L.z - r.z) / 6), k = ease((t - 12) / d);
    return k >= 1 ? L : { x: r.x + (L.x - r.x) * k, z: r.z + (L.z - r.z) * k, fx: L.x - r.x, fz: L.z - r.z }; }
  // gruppetto che parla: uno di fronte all'altro, qualche passo
  const o = q.first ? 1 : -1; return W(q.cu + o * 0.9 + Math.sin(t * 0.7 + i) * 0.25, q.cv + Math.sin(t * 0.5) * 0.4, -o, 0, { talk: true });
}
function refSpot(I, t) { // dove sta l'arbitro durante il riscaldamento
  if (I.kind === 1) return kfAt(t, [[0, -6, 1.5, -1, 0], [3, -10, 1.5], [6.5, -HW + 1.0, 0.3, -1, 0], [12.4, -HW + 1.0, 0.3, -1, 0], [12.9, -HW + 1.0, 0.3, 0.6, 0.8], [14.6, -HW + 1.0, 0.3, 0.6, 0.8], [15.2, -HW + 1.0, 0.3, -1, 0], [17, -HW + 1.0, 0.3, -1, 0], [19.6, -5, 1.5, 1, 0]]);
  if (I.kind === 2) return kfAt(t, [[0, -8, 1.5, 1, 0], [2.5, -3, 0.5], [5, -0.7, 0, 1, 0], [9.6, -0.7, 0, 1, 0], [12.5, -8, 1.5], [16, 8, 1.5], [19.6, -4, 1.5, 1, 0]]);
  const P = 16, k = tri(t, P); return { x: -12 + 24 * ease(k), z: 1.5, fx: ((t % P) < P / 2) ? 1 : -1, fz: 0 };
}
function introShot(I, t) { // inquadrature del riscaldamento: [posizione, punto guardato, fov]
  const sg = I.sg, half = (hs, k0, k) => { const s = sg[hs]; // le tre inquadrature del v108 per una meta' campo
    if (k0 === 0) { const v = HL * 0.25 + k * HL * 0.4; return [[HW - 3, 2.3, v * s], [-6, 1.1, (v + 6) * s], 44]; }
    if (k0 === 1) return [[6 - k * 4, 1.7, (HL - 23) * s], [0, 1.2, (HL - 1) * s], 38];
    return [[42 - k * 6, 7 + k * 16, (HL * 0.2 + k * 8) * s], [0, 0, HL * 0.5 * s], 44]; };
  const seg = (L) => { for (const [t0, t1, f] of L) if (t < t1 || t1 >= IT.R) return f(Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))); return L[L.length - 1][2](1); };
  const ring = (hs, k) => { const q = I.plan[hs], s = sg[hs], cx = -q.C.u * s, cz = q.C.v * s, a = 0.4 + k * 1.1; return [[cx + Math.cos(a) * 10, 3.4, cz + Math.sin(a) * 10], [cx, 0.6, cz], 42]; };
  if (I.kind === 1) { const c = coachSpot(0); return seg([[IT.A, 5.5, k => [[-HW + 6.5, 1.8, c.z + 4 - k * 1.5], [-HW + 0.2, 1.4, c.z], 38]], [5.5, 8.5, k => ring(0, k)], [8.5, IT.F2, k => half(0, 2, k)],
    [IT.F2, 14.6, k => [[-HW + 9 - k * 2, 2.1, 5.5 - k], [-HW + 0.4, 1.3, 0.8], 38]], [14.6, 17.6, k => ring(1, k)], [17.6, IT.R, k => half(1, 2, k)]]); }
  if (I.kind === 2) return seg([[IT.A, 5.5, k => [[7, 26 - k * 8, 11], [0, 0, 0], 40]], [5.5, 9.5, k => { const a = 0.3 + k * 0.5; return [[Math.cos(a) * 6, 1.7, Math.sin(a) * 6], [-0.2, 1.4, 0], 40]; }],
    [9.5, IT.F2, k => [[HW - 2, 3, sg[0] * HL * 0.3], [0, 0.5, sg[0] * HL * (0.42 + k * 0.05)], 46]], [IT.F2, 14.6, k => [[HW - 2, 3, sg[1] * HL * 0.3], [0, 0.5, sg[1] * HL * (0.42 + k * 0.05)], 46]],
    [14.6, 17.6, k => [[4 - k * 2, 1.8, sg[1] * (HL - 21)], [0, 1.2, sg[1] * (HL - 2)], 40]], [17.6, IT.R, k => half(1, 2, k)]]);
  if (I.kind === 3) { const r0 = rowPos(0, 0), r1 = rowPos(0, 10), c = coachSpot(0);
    return seg([[IT.A, 6.5, k => { const z = r0.z + (r1.z - r0.z) * k; return [[-HW + 8, 1.9, z], [-HW + 1.5, 1.3, z + (r1.z - r0.z) * 0.15], 40]; }], [6.5, 9.5, k => [[-HW + 5.5, 1.7, c.z - 4 + k * 2], [-HW + 1.5, 1.2, (r0.z + r1.z) / 2], 42]],
      [9.5, 12, k => [[-HW + 2.6, 1.3, 3.6 - k * 0.6], [-HW - 1.3, 0.6, 0.6], 40]], [12, 15.5, k => [[-HW - 2 + k * 12, 4 + k * 22, 18], [0, 0, 0], 46]], [15.5, IT.R, k => half(1, 0, k)]]); }
  const hs = t < IT.F2 ? 0 : 1, t0 = hs ? IT.F2 : IT.A, len = hs ? (IT.R - IT.F2) / 3 : (IT.F2 - IT.A) / 3, sh = Math.min(2, Math.floor((t - t0) / len)), k = Math.min(1, (t - t0 - sh * len) / len);
  return half(hs, sh, k);
}
return { IT, ease, kfAt, warmPlan, coachSpot, rowPos, ringBall, warmSpot, refSpot, introShot }; };

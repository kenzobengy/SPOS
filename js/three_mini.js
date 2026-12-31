// quel poco di Three.js che serve alle telecamere
const THREE = (() => {
  class Vector3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } clone() { return new Vector3(this.x, this.y, this.z); }
    copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
    lerp(v, k) { this.x += (v.x - this.x) * k; this.y += (v.y - this.y) * k; this.z += (v.z - this.z) * k; return this; }
    addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; }
    applyQuaternion(q) { const { x, y, z } = this, tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x);
      this.x = x + q.w * tx + q.y * tz - q.z * ty; this.y = y + q.w * ty + q.z * tx - q.x * tz; this.z = z + q.w * tz + q.x * ty - q.y * tx; return this; }
    project(c) { const v = this.clone(); v.addScaledVector(c.position, -1); const q = c.quaternion; v.applyQuaternion({ x: -q.x, y: -q.y, z: -q.z, w: q.w }); const P = c.projectionMatrix.elements, w = P[11] * v.z + P[15];
      this.x = v.x * P[0] / w; this.y = v.y * P[5] / w; this.z = 0; return this; } }
  class Quaternion { constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; }
    clone() { return new Quaternion(this.x, this.y, this.z, this.w); } copy(q) { this.x = q.x; this.y = q.y; this.z = q.z; this.w = q.w; return this; }
    slerpQuaternions(a, b, t) { let c = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w, s = 1; if (c < 0) { c = -c; s = -1; } let k0 = 1 - t, k1 = t;
      if (c < 0.9995) { const o = Math.acos(c), i = Math.sin(o); k0 = Math.sin((1 - t) * o) / i; k1 = Math.sin(t * o) / i; } k1 *= s;
      this.x = a.x * k0 + b.x * k1; this.y = a.y * k0 + b.y * k1; this.z = a.z * k0 + b.z * k1; this.w = a.w * k0 + b.w * k1; const l = Math.hypot(this.x, this.y, this.z, this.w); this.x /= l; this.y /= l; this.z /= l; this.w /= l; return this; }
    look(e, t) { let zx = e.x - t.x, zy = e.y - t.y, zz = e.z - t.z, l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l; let xx = zz, xz = -zx, m = Math.hypot(xx, xz); if (m < 1e-6) { xx = 1; xz = 0; m = 1; } xx /= m; xz /= m;
      const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx; const m00 = xx, m01 = yx, m02 = zx, m10 = 0, m11 = yy, m12 = zy, m20 = xz, m21 = yz, m22 = zz, tr = m00 + m11 + m22; let s;
      if (tr > 0) { s = 0.5 / Math.sqrt(tr + 1); this.w = 0.25 / s; this.x = (m21 - m12) * s; this.y = (m02 - m20) * s; this.z = (m10 - m01) * s; }
      else if (m00 > m11 && m00 > m22) { s = 2 * Math.sqrt(1 + m00 - m11 - m22); this.w = (m21 - m12) / s; this.x = 0.25 * s; this.y = (m01 + m10) / s; this.z = (m02 + m20) / s; }
      else if (m11 > m22) { s = 2 * Math.sqrt(1 + m11 - m00 - m22); this.w = (m02 - m20) / s; this.x = (m01 + m10) / s; this.y = 0.25 * s; this.z = (m12 + m21) / s; }
      else { s = 2 * Math.sqrt(1 + m22 - m00 - m11); this.w = (m10 - m01) / s; this.x = (m02 + m20) / s; this.y = (m12 + m21) / s; this.z = 0.25 * s; } return this; } }
  class Mat { constructor(e) { this.elements = e || new Array(16).fill(0); } clone() { return new Mat(this.elements.slice()); } copy(m) { this.elements = m.elements.slice(); return this; } invert() { return this; } }
  class Cam { constructor() { this.position = new Vector3(); this.quaternion = new Quaternion(); this.projectionMatrix = new Mat(); this.projectionMatrixInverse = new Mat(); }
    lookAt(x, y, z) { this.quaternion.look(this.position, x instanceof Vector3 ? x : { x, y, z }); } updateMatrixWorld() {} }
  class PerspectiveCamera extends Cam { constructor(f, a, n, r) { super(); this.fov = f; this.aspect = a; this.near = n; this.far = r; this.isPerspectiveCamera = true; this.updateProjectionMatrix(); }
    updateProjectionMatrix() { const t = Math.tan(this.fov * Math.PI / 360), e = this.projectionMatrix.elements, n = this.near, f = this.far; e.fill(0); e[0] = 1 / (t * this.aspect); e[5] = 1 / t; e[10] = -(f + n) / (f - n); e[11] = -1; e[14] = -2 * f * n / (f - n); } }
  class OrthographicCamera extends Cam { constructor(l, r, t, b, n, f) { super(); this.left = l; this.right = r; this.top = t; this.bottom = b; this.near = n; this.far = f; this.isOrthographicCamera = true; this.updateProjectionMatrix(); }
    updateProjectionMatrix() { const e = this.projectionMatrix.elements, n = this.near, f = this.far; e.fill(0); e[0] = 2 / (this.right - this.left); e[5] = 2 / (this.top - this.bottom); e[10] = -2 / (f - n); e[14] = -(f + n) / (f - n); e[15] = 1; } }
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  return { Vector3, Quaternion, PerspectiveCamera, OrthographicCamera, MathUtils: { clamp, degToRad: d => d * Math.PI / 180, smoothstep: (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); } } };
})();

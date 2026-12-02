/* Panduan Pintar Chery Q: a 3D car built from the outlines in the manual's dimension drawing (page 302).
   three.js r147, loaded by index.html. Doors, back door, hood and charge-port flap open. Not an official Chery model.
   Axes: x = length (front +x), y = up, z = width (car's right side +z, left side -z). Units: metres.
   The body is the rounded intersection of three outlines (side, top, front), turned into a mesh at load time;
   doors and other panels are cut from the same surface, so they sit flush. */
(function () {
  "use strict";
  const T = window.THREE;
  const api = { ok: false, onPick: null };
  window.CAR3D = api;
  if (!T) return;

  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
  if (!renderer.getContext()) return;
  const t0 = performance.now();
  T.ColorManagement.legacyMode = false;
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true"); // the buttons next to the canvas control the same parts

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(26, 1.8, 0.1, 80);
  const target = new T.Vector3(0, 0.74, 0);

  /* soft studio for reflections */
  {
    const env = new T.Scene();
    const geo = new T.SphereGeometry(20, 32, 16), pos = geo.attributes.position, cols = [];
    const top = new T.Color("#ffffff"), mid = new T.Color("#a3a9b1"), bot = new T.Color("#2c3036"), c = new T.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 20;
      if (y > 0) c.copy(mid).lerp(top, Math.min(1, y * 1.5)); else c.copy(mid).lerp(bot, Math.min(1, -y * 3));
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    env.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    const panel = (w, h, x, y, z, k) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
    };
    panel(14, 4, 0, 15, 0, 3.2); panel(6, 8, 12, 5, -8, 2); panel(6, 8, -12, 5, 8, 1.5); panel(18, 1.2, 0, 3, -16, 1.6); panel(18, 1.2, 0, 3, 16, 1.6);
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.02).texture;
    pm.dispose();
  }
  const sun = new T.DirectionalLight(0xffffff, 1.0); sun.position.set(5, 9, -4); scene.add(sun);
  scene.add(new T.HemisphereLight(0xffffff, 0x3a3d42, 0.35));

  /* ---------- outlines traced from the manual's side, top and front views (metres) ---------- */
  const WR = 0.337, XF = 1.46, XR = -1.47, TRACK = 0.778;   // wheel radius, axle positions, half track
  const ARCH = 0.40, CLAD = 0.475;                            // wheel-arch opening, outer edge of the black trim
  const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const aB = Math.asin((WR - 0.20) / ARCH);
  const SIDE = [[1.93, 0.20], [2.03, 0.245], [2.075, 0.32], [2.088, 0.42], [2.092, 0.55], [2.092, 0.68], [2.086, 0.80], [2.072, 0.88], [2.05, 0.935],
    [2.015, 0.97], [1.96, 0.995], [1.88, 1.015], [1.79, 1.033], [1.65, 1.058], [1.50, 1.083], [1.35, 1.103], [1.22, 1.117], [1.10, 1.124], [1.02, 1.126],
    [0.90, 1.21], [0.78, 1.30], [0.66, 1.39], [0.56, 1.465], [0.50, 1.505], [0.44, 1.535], [0.36, 1.560], [0.25, 1.578], [0.10, 1.595], [0.0, 1.603],
    [-0.30, 1.612], [-0.70, 1.62], [-1.00, 1.626], [-1.30, 1.630], [-1.45, 1.628], [-1.58, 1.612], [-1.68, 1.585], [-1.76, 1.545], [-1.795, 1.515],
    [-1.79, 1.495], [-1.75, 1.46], [-1.70, 1.41], [-1.695, 1.40], [-1.80, 1.295], [-1.90, 1.195], [-1.95, 1.165], [-2.01, 1.12], [-2.06, 1.06],
    [-2.095, 0.98], [-2.12, 0.86], [-2.138, 0.72], [-2.148, 0.60], [-2.148, 0.50], [-2.135, 0.42], [-2.105, 0.35], [-2.05, 0.29], [-1.97, 0.245],
    [-1.88, 0.21], [-1.85, 0.20]]
    .concat(arc(XR, WR, ARCH, Math.PI + aB, -aB, 28), arc(XF, WR, ARCH, Math.PI + aB, -aB, 28));
  const PLAN_R = [[2.094, 0], [2.088, 0.30], [2.076, 0.42], [2.06, 0.53], [2.04, 0.575], [2.0, 0.65], [1.95, 0.725], [1.895, 0.79], [1.80, 0.845],
    [1.65, 0.885], [1.45, 0.903], [1.2, 0.9055], [-1.30, 0.9055], [-1.52, 0.90], [-1.70, 0.88], [-1.83, 0.853], [-1.93, 0.80], [-1.98, 0.735],
    [-2.03, 0.65], [-2.08, 0.56], [-2.12, 0.48], [-2.14, 0.30], [-2.15, 0]];
  const PLAN = PLAN_R.concat(PLAN_R.slice(1, -1).reverse().map(([x, z]) => [x, -z]));
  const SECT = [[-0.3, -0.1], [0.86, -0.1], [0.86, 0.15], [0.875, 0.25], [0.895, 0.36], [0.9055, 0.50], [0.9055, 0.82], [0.90, 0.90], [0.885, 0.96],
    [0.862, 1.01], [0.832, 1.05], [0.805, 1.085], [0.788, 1.115], [0.60, 1.555], [0.585, 1.585], [0.555, 1.61], [0.50, 1.628], [0.40, 1.64],
    [0.20, 1.648], [-0.3, 1.648]];

  // signed distance to a polygon on a 1 cm grid, exact within a band around the outline
  function field(poly, u0, u1, v0, v1, h, cap) {
    const nu = Math.round((u1 - u0) / h) + 1, nv = Math.round((v1 - v0) / h) + 1, d = new Float32Array(nu * nv).fill(cap), n = poly.length;
    for (let i = 0; i < n; i++) {
      const ax = poly[i][0], ay = poly[i][1], bx = poly[(i + 1) % n][0], by = poly[(i + 1) % n][1], ex = bx - ax, ey = by - ay, ll = ex * ex + ey * ey || 1e-12;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - cap - u0) / h)), i1 = Math.min(nu - 1, Math.ceil((Math.max(ax, bx) + cap - u0) / h));
      const j0 = Math.max(0, Math.floor((Math.min(ay, by) - cap - v0) / h)), j1 = Math.min(nv - 1, Math.ceil((Math.max(ay, by) + cap - v0) / h));
      for (let j = j0; j <= j1; j++) {
        const py = v0 + j * h;
        for (let k = i0; k <= i1; k++) {
          const px = u0 + k * h; let t = ((px - ax) * ex + (py - ay) * ey) / ll; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const dx = px - ax - t * ex, dy = py - ay - t * ey, dd = Math.sqrt(dx * dx + dy * dy), q = j * nu + k;
          if (dd < d[q]) d[q] = dd;
        }
      }
    }
    for (let j = 0; j < nv; j++) {                      // inside = negative (even-odd scanlines)
      const py = v0 + j * h, xs = [];
      for (let i = 0; i < n; i++) {
        const ay = poly[i][1], by = poly[(i + 1) % n][1];
        if ((ay > py) !== (by > py)) xs.push(poly[i][0] + (py - ay) / (by - ay) * (poly[(i + 1) % n][0] - poly[i][0]));
      }
      xs.sort((a, b) => a - b);
      for (let q = 0; q + 1 < xs.length; q += 2) {
        const a = Math.max(0, Math.ceil((xs[q] - u0) / h)), b = Math.min(nu - 1, Math.floor((xs[q + 1] - u0) / h));
        for (let k = a; k <= b; k++) d[j * nu + k] = -d[j * nu + k];
      }
    }
    return (u, v) => {
      let fx = (u - u0) / h, fy = (v - v0) / h;
      if (fx < 0 || fy < 0 || fx > nu - 1 || fy > nv - 1) return cap;
      let i = Math.floor(fx), j = Math.floor(fy); if (i > nu - 2) i = nu - 2; if (j > nv - 2) j = nv - 2;
      fx -= i; fy -= j; const q = j * nu + i;
      return (d[q] * (1 - fx) + d[q + 1] * fx) * (1 - fy) + (d[q + nu] * (1 - fx) + d[q + nu + 1] * fx) * fy;
    };
  }
  const CAP = 0.15;
  const fS = field(SIDE, -2.35, 2.30, -0.10, 1.85, 0.01, CAP);
  const fP = field(PLAN, -2.35, 2.30, -1.15, 1.15, 0.01, CAP);
  const fQ = field(SECT, -0.35, 1.15, -0.10, 1.85, 0.01, CAP);
  const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
  const F = (x, y, z) => smax(smax(fS(x, y), fP(x, z), 0.03), fQ(Math.abs(z), y), 0.04);
  function grad(x, y, z, e) {
    const gx = F(x + e, y, z) - F(x - e, y, z), gy = F(x, y + e, z) - F(x, y - e, z), gz = F(x, y, z + e) - F(x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1; return [gx / l, gy / l, gz / l];
  }

  /* ---------- body mesh (surface nets on a 2.8 cm grid, vertices pulled onto the surface) ---------- */
  function bodyGeometry() {
    const h = 0.028, x0 = -2.22, y0 = 0.14, z0 = -0.96;
    const nx = Math.ceil(4.38 / h) + 1, ny = Math.ceil(1.56 / h) + 1, nz = Math.ceil(1.92 / h) + 1;
    const f = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f[I(i, j, k)] = F(x0 + i * h, y0 + j * h, z0 + k * h);
    const cell = new Int32Array(nx * ny * nz).fill(-1), P = [];
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], v = new Float32Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let m = 0;
      for (let c = 0; c < 8; c++) { v[c] = f[I(i + C[c][0], j + C[c][1], k + C[c][2])]; if (v[c] < 0) m |= 1 << c; }
      if (m === 0 || m === 255) continue;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (const [a, b] of E) {
        if ((v[a] < 0) === (v[b] < 0)) continue;
        const t = v[a] / (v[a] - v[b]);
        sx += C[a][0] + (C[b][0] - C[a][0]) * t; sy += C[a][1] + (C[b][1] - C[a][1]) * t; sz += C[a][2] + (C[b][2] - C[a][2]) * t; n++;
      }
      cell[I(i, j, k)] = P.length / 3;
      P.push(x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h);
    }
    const idx = [];
    const quad = (a, b, c, d, axis, out) => {   // out: +1 if the outside is towards +axis
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      const ux = P[3 * c] - P[3 * a], uy = P[3 * c + 1] - P[3 * a + 1], uz = P[3 * c + 2] - P[3 * a + 2];
      const wx = P[3 * d] - P[3 * b], wy = P[3 * d + 1] - P[3 * b + 1], wz = P[3 * d + 2] - P[3 * b + 2];
      const nrm = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx][axis];
      if (nrm * out > 0) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c);
    };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = f[I(i, j, k)], b = f[I(i + 1, j, k)]; if ((a < 0) === (b < 0)) continue;
      quad(cell[I(i, j - 1, k - 1)], cell[I(i, j, k - 1)], cell[I(i, j, k)], cell[I(i, j - 1, k)], 0, a < 0 ? 1 : -1);
    }
    for (let k = 1; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const a = f[I(i, j, k)], b = f[I(i, j + 1, k)]; if ((a < 0) === (b < 0)) continue;
      quad(cell[I(i - 1, j, k - 1)], cell[I(i, j, k - 1)], cell[I(i, j, k)], cell[I(i - 1, j, k)], 1, a < 0 ? 1 : -1);
    }
    for (let k = 0; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const a = f[I(i, j, k)], b = f[I(i, j, k + 1)]; if ((a < 0) === (b < 0)) continue;
      quad(cell[I(i - 1, j - 1, k)], cell[I(i, j - 1, k)], cell[I(i, j, k)], cell[I(i - 1, j, k)], 2, a < 0 ? 1 : -1);
    }
    const N = new Float32Array(P.length);
    for (let q = 0; q < P.length; q += 3) {
      let x = P[q], y = P[q + 1], z = P[q + 2];
      for (let it = 0; it < 3; it++) { const d = F(x, y, z), g = grad(x, y, z, 0.004); x -= d * g[0]; y -= d * g[1]; z -= d * g[2]; }
      P[q] = x; P[q + 1] = y; P[q + 2] = z;
      const g = grad(x, y, z, 0.012); N[q] = g[0]; N[q + 1] = g[1]; N[q + 2] = g[2];
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.BufferAttribute(N, 3));
    g.setIndex(idx);
    return g;
  }

  /* ---------- panels and details cut from the body surface ---------- */
  function ray(mode, u, v, ctr) {
    if (mode === "z+") return [u, v, 1.05, 0, 0, -1];
    if (mode === "z-") return [u, v, -1.05, 0, 0, 1];
    if (mode === "x+") return [2.25, v, u, -1, 0, 0];
    if (mode === "x-") return [-2.32, v, u, 1, 0, 0];
    if (mode === "y+") return [u, 1.8, v, 0, -1, 0];
    const c = Math.cos(u), s = Math.sin(u); return [ctr[0] + 1.3 * c, v, ctr[1] + 1.3 * s, -c, 0, -s];   // "r": around a corner
  }
  function hit(mode, u, v, ctr) {
    const [ox, oy, oz, dx, dy, dz] = ray(mode, u, v, ctr);
    let t = 0, prev = 0, f = F(ox, oy, oz);
    for (let i = 0; i < 160 && f > 2e-4; i++) {
      prev = t; t += Math.max(f * 0.8, 1e-3);
      if (t > 3) return null;
      f = F(ox + dx * t, oy + dy * t, oz + dz * t);
      if (f < 0) {
        let a = prev, b = t;
        for (let k = 0; k < 16; k++) { const m = (a + b) / 2; if (F(ox + dx * m, oy + dy * m, oz + dz * m) > 0) a = m; else b = m; }
        t = (a + b) / 2; break;
      }
    }
    const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t;
    return { p: [x, y, z], n: grad(x, y, z, 0.012) };
  }
  function resample(pts, n) {
    const L = [0];
    for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const tot = L[L.length - 1], out = [];
    for (let k = 0; k < n; k++) {
      if (!tot) { out.push(pts[0].slice()); continue; }
      const s = tot * k / (n - 1); let i = 1;
      while (i < pts.length - 1 && L[i] < s) i++;
      const t = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1);
      out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]);
    }
    return out;
  }
  // a rounded rectangle as two halves (bottom and top), both running from the left middle to the right middle
  function rrect(u0, u1, v0, v1, r) {
    const vm = (v0 + v1) / 2, q = 6, A = [[u0, vm]], B = [[u0, vm]];
    for (let i = 0; i <= q; i++) { const a = Math.PI + Math.PI / 2 * i / q; A.push([u0 + r + r * Math.cos(a), v0 + r + r * Math.sin(a)]); B.push([u0 + r + r * Math.cos(a), v1 - r - r * Math.sin(a)]); }
    for (let i = 0; i <= q; i++) { const a = -Math.PI / 2 + Math.PI / 2 * i / q; A.push([u1 - r + r * Math.cos(a), v0 + r + r * Math.sin(a)]); B.push([u1 - r + r * Math.cos(a), v1 - r - r * Math.sin(a)]); }
    A.push([u1, vm]); B.push([u1, vm]);
    return { A, B };
  }
  // shrink an outline (bottom curve A, top curve B) by g on every side, so a thin gap shows around a panel
  function inset(A, B, g) {
    const P = A.concat(B.slice().reverse()), n = P.length;
    let area = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const sg = area > 0 ? 1 : -1;
    const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return l ? [-dy / l * sg, dx / l * sg] : [0, 0]; };
    const Q = P.map((p, i) => {
      const n1 = nrm(P[(i - 1 + n) % n], p), n2 = nrm(p, P[(i + 1) % n]);
      let mx = n1[0] + n2[0], my = n1[1] + n2[1]; const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
      const c = Math.max(0.35, mx * n2[0] + my * n2[1]);
      return [p[0] + mx * g / c, p[1] + my * g / c];
    });
    return [Q.slice(0, A.length), Q.slice(A.length).reverse()];
  }
  // build a surface patch: rows run from curve A to curve B; every point is found on the body and lifted by `off`
  function patch(o) {
    const nc = o.raw ? o.A.length : (o.cols || 32), nr = o.rows || 10;
    const A = o.raw ? o.A : resample(o.A, nc), B = o.raw ? o.B : resample(o.B, nc);
    const S = o.S || A.map((_, c) => c / (nc - 1));
    const base = [], nor = [], uv = [];
    let last = null;
    for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
      const t = r / (nr - 1), u = A[c][0] + (B[c][0] - A[c][0]) * t, v = A[c][1] + (B[c][1] - A[c][1]) * t;
      const hh = hit(o.mode, u, v, o.ctr) || last; last = hh;
      base.push(hh.p); nor.push(hh.n); uv.push(o.uv ? o.uv(u, v) : [S[c], t]);
    }
    const lay = off => { const a = new Float32Array(base.length * 3); base.forEach((p, i) => { for (let k = 0; k < 3; k++) a[3 * i + k] = p[k] + nor[i][k] * off; }); return a; };
    const quads = [];
    for (let r = 0; r < nr - 1; r++) for (let c = 0; c < nc - 1; c++) { const a = r * nc + c; quads.push([a, a + 1, a + nc + 1, a + nc]); }
    // winding that faces along the surface normal
    let flip = false;
    for (const [a, b, c] of quads) {
      const p = base[a], q = base[b], s = base[c], e1 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], e2 = [s[0] - p[0], s[1] - p[1], s[2] - p[2]];
      const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const m = cr[0] * nor[a][0] + cr[1] * nor[a][1] + cr[2] * nor[a][2];
      if (Math.abs(m) > 1e-9) { flip = m < 0; break; }
    }
    const index = rev => { const ix = []; quads.forEach(([a, b, c, d]) => { if (flip !== rev) ix.push(a, c, b, a, d, c); else ix.push(a, b, c, a, c, d); }); return ix; };
    const geo = (posArr, normSign, rev) => {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(posArr, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(nor.flatMap(n => [n[0] * normSign, n[1] * normSign, n[2] * normSign]), 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(uv.flat(), 2));
      g.setIndex(index(rev)); return g;
    };
    const grp = new T.Group();
    grp.add(new T.Mesh(geo(lay(o.off), 1, false), o.mat));
    if (o.thick) {
      const outer = lay(o.off), inner = lay(o.off - o.thick);
      grp.add(new T.Mesh(geo(inner, -1, true), o.inMat));
      const ring = [];
      for (let c = 0; c < nc; c++) ring.push(c);
      for (let r = 1; r < nr; r++) ring.push(r * nc + nc - 1);
      for (let c = nc - 2; c >= 0; c--) ring.push((nr - 1) * nc + c);
      for (let r = nr - 2; r >= 1; r--) ring.push(r * nc);
      const wp = [], P3 = (arr, k) => [arr[3 * k], arr[3 * k + 1], arr[3 * k + 2]];
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length];
        wp.push(...P3(outer, a), ...P3(inner, a), ...P3(inner, b), ...P3(outer, a), ...P3(inner, b), ...P3(outer, b));
      }
      const wg = new T.BufferGeometry(); wg.setAttribute("position", new T.Float32BufferAttribute(wp, 3)); wg.computeVertexNormals();
      grp.add(new T.Mesh(wg, o.inMat));
    }
    return grp;
  }

  /* ---------- textures drawn on canvas ---------- */
  function canvasTex(w, h, draw) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const SEAT = "#c9cdd2", SEAT2 = "#9ca1a8";
  // cabin seen through a door opening: x -1.45..1.05 and y 0.38..1.58 map onto the canvas
  const CX0 = -1.45, CX1 = 1.05, CY0 = 0.38, CY1 = 1.58;
  const cabinTex = wheel => canvasTex(1024, 492, (g, w, h) => {
    const X = x => (x - CX0) / (CX1 - CX0) * w, Y = y => (1 - (y - CY0) / (CY1 - CY0)) * h;
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#d2d5d9"); gr.addColorStop(0.12, "#8c9198"); gr.addColorStop(0.5, "#3a3e44"); gr.addColorStop(1, "#16181b");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#23262a"; g.fillRect(0, Y(0.52), w, h);
    g.fillStyle = "#2c3035"; g.beginPath(); g.moveTo(X(0.55), Y(1.10)); g.lineTo(X(1.05), Y(1.12)); g.lineTo(X(1.05), Y(0.62)); g.lineTo(X(0.70), Y(0.70)); g.closePath(); g.fill();
    g.fillStyle = "#4a4f56"; g.fillRect(X(0.55), Y(1.10), X(1.05) - X(0.55), Y(1.06) - Y(1.10));
    const seat = (x0, back) => {
      g.fillStyle = SEAT; g.strokeStyle = SEAT2; g.lineWidth = 3;
      rr(g, X(x0 - 0.02), Y(0.74), X(0.52) - X(0), Y(0.56) - Y(0.74), 14); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(X(x0 + 0.02), Y(0.70)); g.lineTo(X(x0 - 0.16), Y(back)); g.quadraticCurveTo(X(x0 - 0.06), Y(back + 0.07), X(x0 + 0.10), Y(back - 0.02));
      g.lineTo(X(x0 + 0.22), Y(0.72)); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(X(x0 - 0.10), Y(back + 0.10), X(0.10) - X(0), Y(1.30) - Y(1.37), -0.15, 0, Math.PI * 2); g.fill(); g.stroke();
    };
    seat(-0.24, 1.26); seat(-1.16, 1.20);
    if (wheel) { g.strokeStyle = "#1b1d20"; g.lineWidth = 12; g.beginPath(); g.ellipse(X(0.52), Y(1.02), 12, 58, 0.3, 0, Math.PI * 2); g.stroke(); }
  });
  const cabinR = cabinTex(true), cabinL = cabinTex(false);   // right-hand drive: the steering wheel is on the right
  const cabinUV = (u, v) => [(u - CX0) / (CX1 - CX0), (v - CY0) / (CY1 - CY0)];
  // cargo area behind the back door: z -0.72..0.72 and y 0.62..1.52
  const cargoTex = canvasTex(512, 320, (g, w, h) => {
    const Y = y => (1 - (y - 0.62) / 0.9) * h, Z = z => (z + 0.72) / 1.44 * w;
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#c9ccd0"); gr.addColorStop(0.25, "#6c7178"); gr.addColorStop(1, "#1d1f23");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#2a2d31"; g.fillRect(0, Y(0.76), w, h);
    g.fillStyle = SEAT; g.strokeStyle = SEAT2; g.lineWidth = 3;
    rr(g, Z(-0.62), Y(1.14), Z(0.12) - Z(-0.62), Y(0.78) - Y(1.14), 14); g.fill(); g.stroke();
    rr(g, Z(0.15), Y(1.14), Z(0.62) - Z(0.15), Y(0.78) - Y(1.14), 14); g.fill(); g.stroke();
    [-0.42, 0.0, 0.42].forEach(z => { rr(g, Z(z) - 34, Y(1.30), 68, Y(1.17) - Y(1.30), 14); g.fill(); g.stroke(); });
  });
  // under the hood: x 1.235..2.0 and z -0.79..0.79
  const bayTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#2a2d32"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1b1d20"; rr(g, w * 0.18, h * 0.2, w * 0.56, h * 0.6, 26); g.fill();
    g.strokeStyle = "#3d4248"; g.lineWidth = 6; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(w * 0.24, h * (0.3 + i * 0.1)); g.lineTo(w * 0.68, h * (0.3 + i * 0.1)); g.stroke(); }
    const cap = (u, v, r, fill, ring) => { g.fillStyle = ring; g.beginPath(); g.arc(w * u, h * v, r + 8, 0, Math.PI * 2); g.fill(); g.fillStyle = fill; g.beginPath(); g.arc(w * u, h * v, r, 0, Math.PI * 2); g.fill(); };
    g.fillStyle = "#d9dde2"; rr(g, w * 0.08, h * 0.08, w * 0.2, h * 0.17, 16); g.fill();
    cap(0.18, 0.165, 22, "#1f2226", "#9aa0a7");
    cap(0.2, 0.85, 24, "#2f6fd1", "#d9dde2");
    cap(0.84, 0.18, 20, "#e7c21c", "#2b2e33");
  });
  const portTex = canvasTex(160, 180, (g, w, h) => {
    g.fillStyle = "#141619"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#2b2f35"; g.beginPath(); g.arc(w / 2, h * 0.38, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#0b0c0e"; [[0, -24], [-21, -12], [21, -12], [-13, 10], [13, 10], [0, 0], [0, 26]].forEach(([dx, dy]) => { g.beginPath(); g.arc(w / 2 + dx, h * 0.38 + dy, 7, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = "#2b2f35"; rr(g, w / 2 - 44, h * 0.68, 88, 40, 18); g.fill();
    g.fillStyle = "#0b0c0e"; [-20, 20].forEach(dx => { g.beginPath(); g.arc(w / 2 + dx, h * 0.68 + 20, 11, 0, Math.PI * 2); g.fill(); });
  });
  const discTex = canvasTex(256, 256, (g, w) => {
    const c = w / 2;
    g.fillStyle = "#5f656c"; g.beginPath(); g.arc(c, c, c, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#858c94"; g.beginPath(); g.arc(c, c, c * 0.9, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#3b4046";
    for (let i = 0; i < 5; i++) {
      g.save(); g.translate(c, c); g.rotate(i / 5 * Math.PI * 2); g.beginPath(); g.moveTo(c * 0.42, -c * 0.12); g.quadraticCurveTo(c * 0.82, -c * 0.22, c * 0.84, 0); g.quadraticCurveTo(c * 0.82, c * 0.22, c * 0.42, c * 0.12); g.closePath(); g.fill(); g.restore();
    }
    g.fillStyle = "#6c737b"; g.beginPath(); g.arc(c, c, c * 0.3, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#2e3237"; g.beginPath(); g.arc(c, c, c * 0.13, 0, Math.PI * 2); g.fill();
  });
  const grilleTex = canvasTex(256, 32, (g, w, h) => {
    g.fillStyle = "#0b0c0e"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#24272b"; for (let x = 6; x < w; x += 16) g.fillRect(x, 6, 10, h - 12);
  });
  // lamps: s runs along the lamp (inner end to outer end), t from bottom to top
  function lampTex(kind, glow) {
    return canvasTex(512, 192, (g, w, h) => {
      if (kind === "head") {
        g.fillStyle = glow ? "#000" : "#101317"; g.fillRect(0, 0, w, h);
        if (!glow) { g.fillStyle = "#2f343a"; rr(g, w * 0.04, h * 0.12, w * 0.92, h * 0.76, h * 0.36); g.fill(); }
        g.strokeStyle = glow ? "#fff" : "#f4f6f8"; g.lineWidth = 13; rr(g, w * 0.1, h * 0.24, w * 0.8, h * 0.52, h * 0.26); g.stroke();
        if (!glow) {
          const gr = g.createRadialGradient(w * 0.66, h * 0.5, 4, w * 0.66, h * 0.5, h * 0.3); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.5, "#9aa2ab"); gr.addColorStop(1, "#30353b");
          g.fillStyle = gr; g.beginPath(); g.arc(w * 0.66, h * 0.5, h * 0.25, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = "#fff"; rr(g, w * 0.13, h * 0.38, w * 0.12, h * 0.24, h * 0.12); g.fill();
      } else {
        g.fillStyle = glow ? "#000" : "#1b0a0d"; g.fillRect(0, 0, w, h);
        g.strokeStyle = glow ? "#ff2a35" : "#d8212e"; g.lineWidth = 16; rr(g, w * 0.05, h * 0.12, w * 0.9, h * 0.76, h * 0.36); g.stroke();
        g.fillStyle = glow ? "#fff" : "#eceef1";
        rr(g, w * 0.2, h * 0.36, w * 0.62, h * 0.09, h * 0.045); g.fill();
        rr(g, w * 0.2, h * 0.55, w * 0.62, h * 0.09, h * 0.045); g.fill();
        g.fillStyle = glow ? "#ff2a35" : "#b0151f"; rr(g, w * 0.84, h * 0.3, w * 0.06, h * 0.4, w * 0.03); g.fill();
      }
    });
  }
  const shadowTex = canvasTex(256, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    gr.addColorStop(0, "rgba(0,0,0,.55)"); gr.addColorStop(0.6, "rgba(0,0,0,.25)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

  /* ---------- materials ---------- */
  // One paint material colours the body by position, like the real car: black arches, sills and bumpers,
  // black glass band with a white roof and white rear pillar, a thin silver strip on the sill.
  const CLS = `
varying vec3 vObj;
float beltY(float x){
  if (x > 1.235) return 9.0;
  if (x > 0.98) return 1.105;
  if (x > 0.0) return mix(1.115, 1.105, x / 0.98);
  if (x > -1.0) return mix(1.115, 1.135, -x);
  if (x > -1.45) return mix(1.135, 1.14, (-x - 1.0) / 0.45);
  return mix(1.14, 1.19, clamp((-x - 1.45) / 0.5, 0.0, 1.0));
}
int bodyCls(vec3 p){
  float az = abs(p.z);
  float d = min(length(p.xy - vec2(${XF.toFixed(3)}, ${WR.toFixed(3)})), length(p.xy - vec2(${XR.toFixed(3)}, ${WR.toFixed(3)})));
  if (d < ${CLAD.toFixed(3)}) return 2;
  float lowTop = p.x < -1.80 ? mix(0.40, 0.49, smoothstep(0.28, 0.42, az)) : (p.x > 1.84 ? 0.405 : 0.39);
  if (p.y < lowTop) return 2;
  if (p.y < 0.405 && p.x < 0.85 && p.x > -0.95) return 3;
  float belt = beltY(p.x);
  if (p.y > belt && p.y < 1.556) {
    if (p.y > 1.24 && p.x < -1.49 + 1.0345 * (p.y - 1.24)) {
      float rw = mix(0.64, 0.58, clamp((p.y - 1.2) / 0.22, 0.0, 1.0));
      return (az < rw && p.x < -1.62) ? 1 : 0;
    }
    return 1;
  }
  return 0;
}
`;
  const paint = new T.MeshPhysicalMaterial({ color: "#f4f4f2", roughness: 0.28, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 });
  paint.onBeforeCompile = sh => {
    const needF = ["#include <color_fragment>", "#include <roughnessmap_fragment>", "#include <metalnessmap_fragment>", "#include <lights_physical_fragment>", "#include <aomap_fragment>"];
    if (!sh.vertexShader.includes("#include <begin_vertex>") || !needF.every(s => sh.fragmentShader.includes(s))) return;
    sh.vertexShader = "varying vec3 vObj;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvObj = position;");
    sh.fragmentShader = CLS + sh.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
int bc = bodyCls(vObj); float ccMul = 1.0;
if (bc == 1) { diffuseColor.rgb = vec3(0.006, 0.007, 0.009); ccMul = 0.4; }
else if (bc == 2) { diffuseColor.rgb = vec3(0.014, 0.015, 0.017); ccMul = 0.0; }
else if (bc == 3) { diffuseColor.rgb = vec3(0.42, 0.44, 0.47); ccMul = 0.3; }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nif (bc == 1) roughnessFactor = 0.04; else if (bc == 2) roughnessFactor = 0.7; else if (bc == 3) roughnessFactor = 0.3;")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nif (bc == 3) metalnessFactor = 0.85;")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= ccMul;\n#endif")
      .replace("#include <aomap_fragment>", "if (bc == 1) reflectedLight.indirectSpecular *= 0.45;\n#include <aomap_fragment>");   // tinted glass: less sky in it
  };
  const black = new T.MeshPhysicalMaterial({ color: "#121417", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  const plastic = new T.MeshStandardMaterial({ color: "#16181b", roughness: 0.6 });
  const grey = new T.MeshStandardMaterial({ color: "#5d6269", roughness: 0.45, metalness: 0.2 });
  const card = new T.MeshStandardMaterial({ color: "#33363b", roughness: 0.8, side: T.DoubleSide });
  const rubber = new T.MeshStandardMaterial({ color: "#1c1d20", roughness: 0.92 });
  const rimM = new T.MeshStandardMaterial({ color: "#4a4f55", roughness: 0.45, metalness: 0.5 });
  const discM = new T.MeshStandardMaterial({ map: discTex, roughness: 0.4, metalness: 0.45 });
  const mirrorGlass = new T.MeshStandardMaterial({ color: "#c7ccd2", roughness: 0.05, metalness: 1 });
  const red = new T.MeshStandardMaterial({ color: "#c41c28", emissive: "#a0101b", emissiveIntensity: 0.6, roughness: 0.3 });
  const darkRed = new T.MeshStandardMaterial({ color: "#5b0c13", emissive: "#2a0306", emissiveIntensity: 0.6, roughness: 0.35 });
  const well = new T.MeshStandardMaterial({ color: "#0e0f11", roughness: 0.95, side: T.DoubleSide });
  const lampMat = kind => new T.MeshPhysicalMaterial({ map: lampTex(kind, false), emissiveMap: lampTex(kind, true), emissive: "#ffffff", emissiveIntensity: kind === "head" ? 0.55 : 0.7, roughness: 0.12, clearcoat: 1 });
  const headM = lampMat("head"), tailM = lampMat("tail");
  const inside = map => new T.MeshStandardMaterial({ map, roughness: 0.9, side: T.DoubleSide });
  const cabinRM = inside(cabinR), cabinLM = inside(cabinL), cargoM = inside(cargoTex), bayM = inside(bayTex), portM = inside(portTex);
  const holeM = new T.MeshStandardMaterial({ color: "#1d2024", roughness: 0.9, side: T.DoubleSide });

  /* ---------- assemble ---------- */
  const parts = {};
  const car = new T.Group(); scene.add(car);
  function hinged(id, hx, hy, hz, axis, angle) {
    const g = new T.Group(); g.position.set(hx, hy, hz);
    const inner = new T.Group(); inner.position.set(-hx, -hy, -hz); g.add(inner);
    g.userData.part = id; car.add(g);
    parts[id] = { g, axis, angle, p: 0, open: false };
    return inner;
  }
  const tag = (o, id) => { o.traverse(m => { m.userData.part = id; }); return o; };
  car.add(new T.Mesh(bodyGeometry(), paint));

  // offsets above the body surface (metres)
  const GAP = 0.004, HOLE = 0.002, PANEL = 0.0042, ON = 0.0065;

  /* doors */
  const FRONT_A = [[0.985, 0.405], [-0.20, 0.405]];
  const FRONT_B = [[0.98, 1.112], [0.88, 1.20], [0.76, 1.295], [0.64, 1.385], [0.54, 1.46], [0.47, 1.505], [0.40, 1.535], [0.30, 1.548], [-0.20, 1.548]];
  const aR0 = Math.asin((0.405 - WR) / 0.495), aR1 = Math.acos(0.07 / 0.495);
  const REAR_A = [[-0.215, 0.405]].concat(arc(XR, WR, 0.495, aR0, aR1, 10));
  const REAR_B = [[-0.215, 1.548], [-1.18, 1.548], [-1.29, 1.44], [-1.40, 1.33]];
  function door(id, s, A, B, hx, angle, handle, mirror) {
    const mode = s > 0 ? "z+" : "z-", hz = hit(mode, hx, 0.8).p[2];
    const inn = hinged(id, hx, 0, hz + s * PANEL, "y", s * angle);
    const [A2, B2] = inset(A, B, GAP);
    inn.add(patch({ mode, A: A2, B: B2, cols: 44, rows: 72, off: PANEL, thick: 0.05, mat: paint, inMat: card }));
    const hd = rrect(handle[0], handle[1], handle[2], handle[3], 0.024);
    inn.add(patch({ mode, A: hd.A, B: hd.B, cols: 18, rows: 4, off: PANEL + 0.002, mat: grey }));
    const hi = rrect(handle[0] + 0.007, handle[1] - 0.007, handle[2] + 0.007, handle[3] - 0.007, 0.018);
    inn.add(patch({ mode, A: hi.A, B: hi.B, cols: 18, rows: 4, off: PANEL + 0.004, mat: paint }));
    if (mirror) {
      const m = new T.Group(); m.position.set(0.70, 1.235, s * 0.905); inn.add(m);
      const sh = new T.Shape(), w = 0.105, h = 0.068, r = 0.05;
      sh.moveTo(-w + r, -h); sh.lineTo(w - r, -h); sh.quadraticCurveTo(w, -h, w, -h + r); sh.lineTo(w, h - r); sh.quadraticCurveTo(w, h, w - r, h);
      sh.lineTo(-w + r, h); sh.quadraticCurveTo(-w, h, -w, h - r); sh.lineTo(-w, -h + r); sh.quadraticCurveTo(-w, -h, -w + r, -h);
      const hg = new T.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 4, curveSegments: 10 });
      hg.translate(0, 0, -0.025);
      const head = new T.Mesh(hg, black); head.rotation.y = -Math.PI / 2; m.add(head);
      const gl = new T.Mesh(new T.PlaneGeometry(0.19, 0.115), mirrorGlass); gl.rotation.y = -Math.PI / 2; gl.position.x = -0.052; m.add(gl);
      const arm = new T.Mesh(new T.BoxGeometry(0.07, 0.035, 0.11), black); arm.position.set(0.045, -0.085, -s * 0.06); m.add(arm);
    }
    car.add(tag(patch({ mode, A, B, cols: 44, rows: 60, off: HOLE, mat: s > 0 ? cabinRM : cabinLM, uv: cabinUV }), id));
  }
  door("fl", -1, FRONT_A, FRONT_B, 0.985, 1.15, [-0.07, 0.17, 0.915, 0.965], true);
  door("fr", 1, FRONT_A, FRONT_B, 0.985, 1.15, [-0.07, 0.17, 0.915, 0.965], true);
  door("rl", -1, REAR_A, REAR_B, -0.215, 1.1, [-1.29, -1.03, 0.965, 1.015], false);
  door("rr", 1, REAR_A, REAR_B, -0.215, 1.1, [-1.29, -1.03, 0.965, 1.015], false);

  /* hood (hinged at the windscreen) */
  {
    const A = [[1.235, -0.775], [1.235, 0.775]];
    const half = [[1.80, 0.775], [1.88, 0.745], [1.935, 0.685], [1.968, 0.60], [1.99, 0.45], [2.0, 0.25], [2.004, 0]];
    const B = half.map(([x, z]) => [x, -z]).concat(half.slice(0, -1).reverse());
    const hy = hit("y+", 1.25, 0).p[1];
    const inn = hinged("hood", 1.25, hy + 0.01, 0, "z", 0.95);
    const [A2, B2] = inset(A, B, GAP);
    inn.add(patch({ mode: "y+", A: A2, B: B2, cols: 40, rows: 22, off: PANEL, thick: 0.03, mat: paint, inMat: card }));
    car.add(tag(patch({ mode: "y+", A, B, cols: 40, rows: 22, off: HOLE, mat: bayM, uv: (x, z) => [(x - 1.235) / 0.77, (z + 0.79) / 1.58] }), "hood"));
  }

  /* back door (hinged at the rear of the roof): rear face, glass and spoiler */
  let tailInner = null;
  {
    const A = [[-0.70, 0.70], [-0.69, 0.665], [-0.66, 0.645], [-0.62, 0.64], [0.62, 0.64], [0.66, 0.645], [0.69, 0.665], [0.70, 0.70]];
    const B = [[-0.70, 1.165], [-0.665, 1.215], [-0.625, 1.30], [-0.59, 1.40], [-0.565, 1.49], [-0.50, 1.515], [0.50, 1.515], [0.565, 1.49], [0.59, 1.40], [0.625, 1.30], [0.665, 1.215], [0.70, 1.165]];
    const SA = [[-1.565, -0.50], [-1.565, 0.50]], SB = [[-1.785, -0.50], [-1.785, 0.50]];
    const hy = hit("y+", -1.555, 0).p[1];
    const inn = hinged("tail", -1.555, hy + 0.004, 0, "z", -1.25);
    const [A2, B2] = inset(A, B, GAP);
    inn.add(patch({ mode: "x-", A: A2, B: B2, cols: 110, rows: 40, off: PANEL, thick: 0.04, mat: paint, inMat: card }));
    inn.add(patch({ mode: "y+", A: SA, B: SB, cols: 24, rows: 8, off: PANEL, thick: 0.02, mat: paint, inMat: card }));
    const hb = rrect(-0.26, 0.26, 1.503, 1.522, 0.008);
    inn.add(patch({ mode: "x-", A: hb.A, B: hb.B, cols: 20, rows: 3, off: ON + 0.002, mat: red }));
    car.add(tag(patch({ mode: "x-", A, B, cols: 110, rows: 40, off: HOLE, mat: cargoM, uv: (z, y) => [(z + 0.72) / 1.44, (y - 0.62) / 0.9] }), "tail"));
    car.add(tag(patch({ mode: "y+", A: SA, B: SB, cols: 24, rows: 8, off: HOLE, mat: holeM }), "tail"));
    tailInner = inn;
  }

  /* charge-port flap: left rear quarter, behind the rear door (as in the manual's pictures) */
  {
    const o = rrect(-1.63, -1.47, 0.93, 1.10, 0.035);
    const hz = hit("z-", -1.47, 1.015).p[2];
    const inn = hinged("port", -1.47, 0, hz - PANEL, "y", -1.75);
    const q = rrect(-1.63 + GAP, -1.47 - GAP, 0.93 + GAP, 1.10 - GAP, 0.031);
    inn.add(patch({ mode: "z-", A: q.A, B: q.B, cols: 20, rows: 8, off: PANEL, thick: 0.008, mat: paint, inMat: card }));
    car.add(tag(patch({ mode: "z-", A: o.A, B: o.B, cols: 20, rows: 8, off: HOLE, mat: portM, uv: (x, y) => [(x + 1.63) / 0.16, (y - 0.93) / 0.17] }), "port"));
  }

  /* lamps: they wrap round the corners, so they are laid out around a point inside each corner */
  function lamp(kind, s) {
    const head = kind === "head";
    const ctr = head ? [1.72, s * 0.50] : [-1.80, s * 0.50];
    const th0 = head ? -0.086 : 3.339, th1 = head ? 1.33 : 2.012;   // inner end, outer end (right side)
    const yc = q => head ? 0.83 + 0.04 * q : 1.0, hh = q => head ? 0.088 + 0.016 * q : 0.118, rho = head ? 0.32 : 0.42;
    const curve = (qs, sign) => qs.map(q => {
      const e = Math.abs(q - 0.5) * 2, k = e > 1 - rho ? Math.sqrt(Math.max(0, 1 - ((e - (1 - rho)) / rho) ** 2)) : 1;
      return [s * (th0 + (th1 - th0) * q), yc(q) + sign * hh(q) * Math.max(k, 0.02)];
    });
    if (head) {
      const qs = Array.from({ length: 41 }, (_, i) => i / 40);
      car.add(patch({ mode: "r", ctr, raw: true, A: curve(qs, -1), B: curve(qs, 1), S: qs, rows: 10, off: ON, mat: headM }));
      return;
    }
    // put one column exactly where the back door ends (z = 0.70), so the lamp splits cleanly between door and body
    let a = 0, b = 1;
    for (let i = 0; i < 30; i++) { const m = (a + b) / 2, z = Math.abs(hit("r", s * (th0 + (th1 - th0) * m), 1.0, ctr).p[2]); if (z < 0.70) a = m; else b = m; }
    const cut = (a + b) / 2, n1 = Math.min(38, Math.max(2, Math.round(cut * 40)));
    const qs = Array.from({ length: n1 + 1 }, (_, i) => cut * i / n1).concat(Array.from({ length: 40 - n1 }, (_, i) => cut + (1 - cut) * (i + 1) / (40 - n1)));
    const pa = { mode: "r", ctr, raw: true, rows: 10, off: ON + 0.003, mat: tailM };
    const q1 = qs.slice(0, n1 + 1), q2 = qs.slice(n1);
    tailInner.add(patch(Object.assign({}, pa, { A: curve(q1, -1), B: curve(q1, 1), S: q1 })));
    car.add(patch(Object.assign({}, pa, { A: curve(q2, -1), B: curve(q2, 1), S: q2 })));
  }
  [1, -1].forEach(s => { lamp("head", s); lamp("tail", s); });

  /* small details on the body */
  const deco = (mode, box, mat, off, r) => { const q = rrect(box[0], box[1], box[2], box[3], r); car.add(patch({ mode, A: q.A, B: q.B, cols: 18, rows: 4, off, mat })); };
  deco("x+", [-0.26, 0.26, 0.405, 0.505], plastic, 0.0025, 0.012);                          // number plate area
  const gm = new T.MeshStandardMaterial({ map: grilleTex, roughness: 0.6 });
  deco("x+", [-0.34, 0.34, 0.265, 0.32], gm, 0.003, 0.02); deco("x+", [-0.34, 0.34, 0.165, 0.22], gm, 0.003, 0.02);
  [1, -1].forEach(s => {
    const side = s > 0 ? "z+" : "z-";
    deco(side, [1.06, 1.22, 0.87, 0.95], plastic, 0.003, 0.02);                              // side marker on the front wing
    deco(side, [1.075, 1.205, 0.885, 0.935], grey, 0.0045, 0.012);
    deco("x-", s > 0 ? [0.46, 0.77, 0.42, 0.455] : [-0.77, -0.46, 0.42, 0.455], darkRed, 0.003, 0.015);   // rear reflectors
  });
  deco("x-", [-0.10, 0.10, 0.22, 0.26], red, 0.003, 0.015);                                  // rear fog lamp
  deco("x-", [-0.025, 0.025, 0.60, 0.625], plastic, 0.003, 0.008);                           // rear camera

  // roof antenna
  {
    const sh = new T.Shape(); sh.moveTo(0.09, 0); sh.quadraticCurveTo(0.0, 0.0, -0.06, 0.062); sh.quadraticCurveTo(-0.075, 0.068, -0.09, 0.05); sh.lineTo(-0.09, 0); sh.lineTo(0.09, 0);
    const g = new T.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 8 }); g.translate(0, 0, -0.015);
    const m = new T.Mesh(g, black); m.position.set(-1.39, hit("y+", -1.39, 0).p[1] - 0.004, 0); car.add(m);
  }

  /* wheels and wheel wells */
  [[XF, 1], [XF, -1], [XR, 1], [XR, -1]].forEach(([x, s]) => {
    const w = new T.Group(); w.position.set(x, WR, s * TRACK);
    const prof = [[0.226, -0.094], [0.29, -0.101], [0.318, -0.099], [0.331, -0.09], [0.337, -0.07], [0.337, 0.07], [0.331, 0.09], [0.318, 0.099], [0.29, 0.101], [0.226, 0.094]].map(([r, y]) => new T.Vector2(r, y));
    const tyre = new T.Mesh(new T.LatheGeometry(prof, 56), rubber); tyre.rotation.x = Math.PI / 2; w.add(tyre);
    const rim = new T.Mesh(new T.CylinderGeometry(0.226, 0.226, 0.18, 48, 1, true), rimM); rim.rotation.x = Math.PI / 2; w.add(rim);
    const disc = new T.Mesh(new T.CircleGeometry(0.224, 48), discM); disc.position.z = s * 0.085; if (s < 0) disc.rotation.y = Math.PI; w.add(disc);
    car.add(w);
    const wl = new T.Mesh(new T.CircleGeometry(ARCH + 0.01, 32, -aB, Math.PI + 2 * aB), well); wl.position.set(x, WR, s * 0.56); car.add(wl);
  });

  /* ground shadow */
  {
    const m = new T.Mesh(new T.PlaneGeometry(5.4, 2.7), new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.002; scene.add(m);
  }

  /* ---------- view: drag to turn, render only when something changes ---------- */
  let theta = -0.78, phi = 0.22, dist = 9, host = null, ro = null, raf = 0, last = 0;
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DUR = reduce ? 0.001 : 0.75;
  const ease = t => t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
  const EXT = []; [-2.25, 2.15].forEach(x => [0, 1.68].forEach(y => [-1.05, 1.05].forEach(z => EXT.push(new T.Vector3(x, y, z)))));
  function fit() { // distance that keeps the whole car in view from any side, at this height and shape
    const tv = Math.tan(camera.fov * Math.PI / 360), th = tv * camera.aspect, m = 0.92;
    let d = 0;
    for (let k = 0; k < 24; k++) {
      const th0 = k / 24 * Math.PI * 2;
      const dir = new T.Vector3(Math.cos(phi) * Math.cos(th0), Math.sin(phi), Math.cos(phi) * Math.sin(th0));
      const fwd = dir.clone().negate(), right = new T.Vector3().crossVectors(fwd, new T.Vector3(0, 1, 0)).normalize(), up = new T.Vector3().crossVectors(right, fwd);
      EXT.forEach(p => {
        const q = p.clone().sub(target);
        const x = q.dot(right), y = q.dot(up), z = q.dot(dir);
        d = Math.max(d, z + Math.abs(x) / (m * th), z + Math.abs(y) / (m * tv));
      });
    }
    dist = d;
  }
  function place() {
    camera.position.set(target.x + dist * Math.cos(phi) * Math.cos(theta), target.y + dist * Math.sin(phi), target.z + dist * Math.cos(phi) * Math.sin(theta));
    camera.lookAt(target);
  }
  function frame(t) {
    raf = 0;
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016; last = t;
    let moving = false;
    Object.values(parts).forEach(p => {
      const goal = p.open ? 1 : 0;
      if (p.p !== goal) { p.p = goal > p.p ? Math.min(1, p.p + dt / DUR) : Math.max(0, p.p - dt / DUR); moving = true; }
      p.g.rotation[p.axis] = ease(p.p) * p.angle;
    });
    place(); renderer.render(scene, camera);
    if (moving) req(); else last = 0;
  }
  function req() { if (!raf && host) raf = requestAnimationFrame(frame); }
  function resize() {
    if (!host) return;
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); fit(); req();
  }

  const rayc = new T.Raycaster(), ndc = new T.Vector2();
  function partAt(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    rayc.setFromCamera(ndc, camera);
    const hitObj = rayc.intersectObject(car, true)[0];
    for (let o = hitObj && hitObj.object; o && o !== car; o = o.parent) if (o.userData.part) return o.userData.part;
    return null;
  }
  let drag = null;
  canvas.addEventListener("pointerdown", e => {
    drag = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, touch: e.pointerType === "touch" };
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });
  canvas.addEventListener("pointermove", e => {
    if (!drag) { if (e.pointerType === "mouse") canvas.style.cursor = partAt(e) ? "pointer" : "grab"; return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    theta += dx * 0.009;
    if (!drag.touch) { phi = Math.max(0.03, Math.min(0.95, phi + dy * 0.006)); fit(); }
    req();
  });
  canvas.addEventListener("pointerup", e => {
    const d = drag; drag = null;
    if (!d || d.moved > 8 || performance.now() - d.t > 700) return;
    const id = partAt(e);
    if (id) { toggle(id); if (api.onPick) api.onPick(id); }
  });
  canvas.addEventListener("pointercancel", () => { drag = null; });
  canvas.addEventListener("dblclick", () => { theta = -0.78; phi = 0.22; fit(); req(); });

  function toggle(id) { const p = parts[id]; if (!p) return false; p.open = !p.open; req(); return p.open; }

  api.ok = true;
  api.buildMs = Math.round(performance.now() - t0);
  api.parts = Object.keys(parts);
  api.mount = el => {
    host = el; el.appendChild(canvas);
    if (ro) ro.disconnect();
    ro = new ResizeObserver(resize); ro.observe(el); resize();
  };
  api.toggle = toggle;
  api.isOpen = id => !!(parts[id] && parts[id].open);
  api.setAll = open => { Object.values(parts).forEach(p => { p.open = open; }); req(); };
  api.setPaint = hex => { paint.color.set(hex); req(); };
  api.view = (th, ph, fov) => { theta = th; phi = ph; if (fov) { camera.fov = fov; camera.updateProjectionMatrix(); } fit(); req(); };
  api.jump = () => { Object.values(parts).forEach(p => { p.p = p.open ? 1 : 0; }); req(); }; // finish animations at once (used by tests)
})();

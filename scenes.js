'use strict';
/* The places you can watch from. Each scene is painted once onto two wide
   panoramas: `back` sits behind the fireworks and `front` in front of them.
   Units: x is the angle around you in radians (0 = straight ahead) and y is
   height divided by distance (0 = the horizon), so 1 unit is about a screen. */
window.SkyScenes = (() => {
  const TAU = Math.PI * 2, L = 1.7, BOTTOM = -0.46;
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const pick = (r, a) => a[Math.floor(r() * a.length)];

  function poly(c, pts, fill) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = fill; c.fill(); }
  function line(c, pts, w, stroke) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.lineWidth = w; c.strokeStyle = stroke; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
  function disc(c, x, y, r, fill, ry = r, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.abs(r), Math.abs(ry), rot, 0, TAU); c.fillStyle = fill; c.fill(); }
  function glow(c, x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgb(col, a)); g.addColorStop(0.35, rgb(col, a * 0.32)); g.addColorStop(1, rgb(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  function fade(c, y0, y1, a, b) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  // Rough natural outline from summed waves, the same on every computer for the same seed.
  function terrain(r, base, amp, rough) {
    const w = []; for (let i = 0; i < 9; i++) w.push([2.1 * Math.pow(1.75, i), r() * TAU, amp * Math.pow(rough, i)]);
    return x => base + w.reduce((s, k) => s + Math.sin(x * k[0] + k[1]) * k[2], 0);
  }
  // Sharp mountain peaks: folded waves instead of rolling ones.
  function peaks(r, base, amp) {
    const w = []; for (let i = 0; i < 8; i++) w.push([3.1 * Math.pow(1.9, i), r() * TAU, amp * Math.pow(0.5, i)]);
    return x => base + w.reduce((s, k) => s + (1 - 2 * Math.abs(Math.sin(x * k[0] * 0.5 + k[1]))) * k[2], 0);
  }
  // Light falling on one side of the peaks, with broken lower edges.
  function snowcaps(c, r, fn, from, fill) {
    for (let x = -L; x < L; x += 0.004) { const y = fn(x), slope = fn(x + 0.006) - fn(x - 0.006); if (y > from && slope < 0.001) poly(c, [[x - 0.001, y], [x + 0.0052, fn(x + 0.005)], [x + 0.009, y - (y - from) * (0.35 + r() * 0.5)], [x + 0.003, y - (y - from) * (0.3 + r() * 0.4)]], fill); }
  }
  function land(c, fn, fill, step = 0.004) { const p = [[-L, BOTTOM]]; for (let x = -L; x <= L; x += step) p.push([x, fn(x)]); p.push([L, BOTTOM]); poly(c, p, fill); }

  function pine(c, r, x, y, h, col, snow) {
    const n = Math.max(6, Math.min(17, Math.round(h * 40) + 5)), wide = h * (0.17 + r() * 0.07);
    line(c, [[x, y], [x, y + h * 0.5]], h * 0.03, rgb(mix(col, [0, 0, 0], 0.4)));
    for (let i = 0; i < n; i++) {
      const u = i / n, ty = y + h * (0.1 + 0.84 * u), w = wide * Math.pow(1 - u, 0.85) * (0.82 + r() * 0.32), d = h * 0.05 * (1 - u * 0.4);
      const shade = mix(col, [0, 0, 0], 0.22 * r()), pts = [[x, ty + h * 0.15 * (1 - u * 0.5)]], k = 5;
      for (let j = 0; j <= k; j++) pts.push([x + w * (1 - 2 * j / k), ty - (j % 2 ? 0.1 : 1) * d * (0.6 + 0.4 * Math.abs(1 - 2 * j / k)) + r() * d * 0.3]);
      poly(c, pts, rgb(shade));
      if (snow) for (const s of [-1, 1]) {
        const a = 0.35 + r() * 0.3;
        poly(c, [[x, ty + h * 0.13 * (1 - u * 0.5)], [x + s * w * 0.96, ty - d * 0.55], [x + s * w * 0.6, ty - d * 0.2], [x + s * w * a, ty - d * 0.02], [x + s * w * 0.15, ty + d * 0.5]], rgb(mix(snow, col, 0.12 + r() * 0.25)));
      }
    }
  }
  function roundTree(c, r, x, y, h, col) {
    line(c, [[x, y], [x + h * 0.02, y + h * 0.55]], h * 0.06, rgb(mix(col, [0, 0, 0], 0.4)));
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU, d = Math.sqrt(r()) * 0.3 * h, px = x + Math.cos(a) * d * 0.95, py = y + h * 0.66 + Math.sin(a) * d * 0.85;
      disc(c, px, py, h * (0.07 + r() * 0.08), rgb(mix(col, [0, 0, 0], 0.3 - 0.4 * (py - y - h * 0.5) / h)));
    }
  }
  function bareTree(c, r, x, y, h, col) {
    const grow = (px, py, a, len, w) => {
      const qx = px + Math.cos(a) * len, qy = py + Math.sin(a) * len;
      line(c, [[px, py], [qx, qy]], w, rgb(col));
      if (len > h * 0.05) for (let i = 0, n = 2 + (r() < 0.35 ? 1 : 0); i < n; i++) grow(qx, qy, a + (r() - 0.5) * 1.25, len * (0.62 + r() * 0.18), w * 0.62);
    };
    grow(x, y, Math.PI / 2 + (r() - 0.5) * 0.15, h * 0.32, h * 0.035);
  }
  const ROSES = [[226, 112, 134], [198, 44, 78], [240, 168, 176], [168, 28, 62], [246, 214, 200]];
  function rose(c, r, x, y, s, col) {
    disc(c, x, y, s, rgb(mix(col, [20, 0, 14], 0.55)));
    const a0 = r() * TAU;
    for (let ring = 0; ring < 3; ring++) for (let i = 0, n = 6 - ring; i < n; i++) {
      const a = a0 + ring * 0.7 + i / n * TAU, d = s * (0.58 - ring * 0.2);
      disc(c, x + Math.cos(a) * d, y + Math.sin(a) * d, s * (0.46 - ring * 0.09), rgb(mix(col, [24, 0, 16], 0.42 - ring * 0.13 - 0.12 * Math.sin(a))), s * (0.36 - ring * 0.07), a);
    }
    disc(c, x, y, s * 0.16, rgb(mix(col, [30, 0, 16], 0.5)));
  }
  function leaf(c, x, y, s, a, col) { disc(c, x + Math.cos(a) * s * 0.7, y + Math.sin(a) * s * 0.7, s, rgb(col), s * 0.42, a); }
  function forget(c, r, x, y, s) { const b = pick(r, [[92, 142, 224], [118, 164, 238], [82, 118, 206]]); const a0 = r() * TAU; for (let i = 0; i < 5; i++) { const a = a0 + i / 5 * TAU; disc(c, x + Math.cos(a) * s * 0.6, y + Math.sin(a) * s * 0.6, s * 0.44, rgb(mix(b, [10, 10, 40], 0.22))); } disc(c, x, y, s * 0.25, rgb([232, 196, 92])); }
  function bluebell(c, r, x, y, h) {
    const lean = (r() - 0.5) * 0.5, col = pick(r, [[92, 84, 206], [112, 98, 222], [78, 70, 176]]), pts = [];
    for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([x + lean * h * u * u + Math.sin(u * 2.4) * 0.04 * h, y + h * u - h * 0.22 * u * u * u]); }
    line(c, pts, h * 0.02, rgb([24, 54, 38]));
    for (let i = 3; i <= 8; i++) { const p = pts[i], s = h * 0.055 * (1.25 - i * 0.05), side = lean < 0 ? -1 : 1; poly(c, [[p[0], p[1]], [p[0] + side * s * 0.4 - s * 0.7, p[1] - s * 1.7], [p[0] + side * s * 0.4, p[1] - s * 1.4], [p[0] + side * s * 0.4 + s * 0.7, p[1] - s * 1.7]], rgb(mix(col, [10, 6, 40], 0.15 + r() * 0.3))); }
  }
  function chair(c, x, y, s, wood, dark) {       // a garden chair from behind: fanned slats, arms, legs
    for (const q of [-1, 1]) { line(c, [[x + q * s * 0.40, y], [x + q * s * 0.36, y + s * 0.50]], s * 0.075, dark); line(c, [[x + q * s * 0.36, y + s * 0.48], [x + q * s * 0.52, y + s * 0.50]], s * 0.075, rgb(mix(wood, [0, 0, 0], 0.25))); }
    poly(c, [[x - s * 0.36, y + s * 0.20], [x + s * 0.36, y + s * 0.20], [x + s * 0.34, y + s * 0.34], [x - s * 0.34, y + s * 0.34]], dark);
    for (let i = -2; i <= 2; i++) line(c, [[x + i * s * 0.125, y + s * 0.24], [x + i * s * 0.165, y + s * (1.0 - 0.035 * i * i)]], s * 0.125, rgb(mix(wood, [0, 0, 0], 0.10 + 0.10 * Math.abs(i))));
    for (const h of [0.42, 0.78]) line(c, [[x - s * (0.29 + h * 0.07), y + s * h], [x + s * (0.29 + h * 0.07), y + s * h]], s * 0.055, dark);
  }
  function lantern(c, x, y, s) {
    glow(c, x, y, s * 7, [255, 176, 84], 0.42);
    poly(c, [[x - s * 0.5, y - s * 0.8], [x + s * 0.5, y - s * 0.8], [x + s * 0.62, y + s * 0.6], [x - s * 0.62, y + s * 0.6]], rgb([255, 190, 98]));
    disc(c, x, y - s * 0.1, s * 0.26, rgb([255, 244, 206]), s * 0.42);
    const k = rgb([22, 17, 20]);
    line(c, [[x - s * 0.5, y - s * 0.8], [x + s * 0.5, y - s * 0.8], [x + s * 0.62, y + s * 0.6], [x - s * 0.62, y + s * 0.6], [x - s * 0.5, y - s * 0.8]], s * 0.13, k);
    poly(c, [[x - s * 0.8, y + s * 0.6], [x + s * 0.8, y + s * 0.6], [x, y + s * 1.25]], k);
  }

  // ---- lake ---------------------------------------------------------------
  // Smooth random ground, the same everywhere for the same seed.
  function noise2(r) {
    const p = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    const T = new Uint8Array(512).map((_, i) => p[i & 255]), G = Array.from({ length: 16 }, (_, i) => [Math.cos(i / 16 * TAU), Math.sin(i / 16 * TAU)]), s = t => t * t * t * (t * (t * 6 - 15) + 10);
    const at = (X, Z, x, z) => { const g = G[T[T[X & 255] + (Z & 255)] & 15]; return g[0] * x + g[1] * z; };
    return (x, z) => { const X = Math.floor(x), Z = Math.floor(z), u = x - X, v = z - Z, a = s(u), b = s(v), p0 = at(X, Z, u, v), p1 = at(X + 1, Z, u - 1, v), q0 = at(X, Z + 1, u, v - 1), q1 = at(X + 1, Z + 1, u - 1, v - 1); return (p0 + (p1 - p0) * a + (q0 + (q1 - q0) * a - p0 - (p1 - p0) * a) * b) * 1.5; };
  }
  const lake = {
    label: 'lake', water: 1, lit: 1.7, stars: 1, low: [0.030, 0.042, 0.095], top: [0.006, 0.010, 0.030], haze: [0.050, 0.030, 0.055],
    layers: ['far', 'mid', 'near'], behind: 2, away: 44, raise: 15, slides: [0, 0.018, 0.045], frontSlide: 0.13,
    // The mountains are real shapes: a height for every point of the ground, seen from the dock and lit by the moon
    // from the left, so each ridge has a bright side and a side in shadow. Peaks: angle, distance, height, width.
    PEAKS: [[-0.09, 7.0, 2.10, 1.75], [0.27, 7.6, 1.62, 1.35], [-0.46, 7.8, 1.66, 1.40], [0.62, 7.4, 1.50, 1.45], [-0.80, 7.4, 1.62, 1.50], [0.96, 7.4, 1.75, 1.55], [-1.18, 7.4, 1.85, 1.60], [1.32, 7.2, 1.55, 1.50], [-1.56, 7.2, 1.55, 1.55], [1.68, 7.2, 1.70, 1.50], [0.10, 9.2, 1.75, 1.7], [0.45, 9.4, 1.80, 1.7], [-0.28, 9.4, 1.70, 1.6], [-0.63, 9.4, 1.95, 1.8], [0.79, 9.4, 1.85, 1.7], [-0.99, 9.4, 1.80, 1.7], [1.14, 9.2, 1.75, 1.7], [-1.37, 9.2, 1.85, 1.7], [1.50, 9.2, 1.80, 1.7]],
    *far(c, r) {
      const n = noise2(r), P = this.PEAKS.map(([a, d, h, w]) => [Math.sin(a) * d, Math.cos(a) * d, h, w, r() * TAU]);
      const height = (X, Z) => {
        const wx = X + 0.30 * n(X * 0.8 + 7, Z * 0.8) + 0.07 * n(X * 2.6, Z * 2.6 + 5), wz = Z + 0.30 * n(X * 0.8, Z * 0.8 + 31) + 0.07 * n(X * 2.6 + 9, Z * 2.6); let e = 0, e2 = 0;
        for (const [px, pz, h, w, o] of P) {              // each peak, with long spurs running down from its top
          const dx = wx - px, dz = wz - pz, d = Math.hypot(dx, dz); if (d > w * 2.6) continue;
          const a = Math.atan2(dz, dx), k = d / w, spur = Math.abs(Math.sin(a * 2.5 + o + 0.9 * n(d * 1.1 + o, 3))), v = h * Math.max(0, 1 - k * (0.50 + 0.30 * spur * Math.min(1, k * 2.5))) * Math.exp(-k * 0.42);
          if (v > e) { e2 = e; e = v; } else if (v > e2) e2 = v;
        }
        e += 0.10 * e2;
        let f = 1.15, amp = 0.30, s = 0, keep = 1; for (let i = 0; i < 6; i++) { const q = 1 - Math.min(1, Math.abs(n(wx * f + i * 17, wz * f - i * 9)) * 2.1), v = q * keep; s += (v - 0.45) * amp; keep = 0.35 + 0.65 * q; f *= 2.1; amp *= 0.43; }
        return Math.max(0.02, e + s * (0.16 + 0.52 * Math.min(1, e)));
      };
      const W = 3400, Y1 = 0.42, HH = Math.round(Y1 * W / (2 * L)), N = 250, d0 = 3.6, d1 = 10.5, D = Array.from({ length: N }, (_, i) => d0 * Math.pow(d1 / d0, i / (N - 1)));
      const step = 2 * L / W, cols = [], at = i => { const a = -L + (i + 0.5) * step, s = Math.sin(a), k = Math.cos(a), h = new Float32Array(N); for (let j = 0; j < N; j++) h[j] = height(s * D[j], k * D[j]); return h; };
      const m = document.createElement('canvas'); m.width = W; m.height = HH; const q = m.getContext('2d'), im = q.createImageData(W, HH), px = im.data;
      const night = [13, 16, 38], rock = [104, 106, 144], snow = [222, 230, 252], mist = [36, 40, 78];
      let a = at(-1), b = at(0);
      for (let i = 0; i < W; i++) {
        if (i % 12 === 0) yield;
        const e = at(i + 1), az = -L + (i + 0.5) * step, sa = Math.sin(az), ca = Math.cos(az); let top = 0, last = null;
        for (let j = 1; j < N - 1; j++) {
          const t = b[j] / D[j] * HH / Y1;
          const side = (e[j] - a[j]) / (2 * step * D[j]), deep = (b[j + 1] - b[j - 1]) / (D[j + 1] - D[j - 1]);                  // slope across, and away from you
          if (t <= top && !(j % 6 === 0)) { continue; }
          const k = 1 / Math.sqrt(1 + side * side + deep * deep), sun = Math.max(0, (side * 0.88 + 0.36 + deep * 0.16) * k), H = b[j];
          const grain = n(sa * D[j] * 9, ca * D[j] * 9), cover = Math.min(1, Math.max(0, (H - 0.72 - 0.34 * grain) * 2.4)) * Math.min(1, Math.max(0, (k - 0.50 + 0.12 * grain) * 5)), l = 0.04 + 1.45 * Math.pow(sun, 1.7);
          let col = mix(night, mix(rock, snow, cover), Math.min(1, l * (0.62 + 0.18 * cover))); const gully = Math.min(1, Math.max(0, 0.5 + 6 * (2 * b[j] - a[j] - e[j]) / (step * D[j]) * 0.05)); col = col.map(v => v * (0.80 + 0.28 * gully));
          col = mix(col, mist, Math.min(0.88, 0.80 * Math.exp(-H * 3.4) + Math.max(0, D[j] - 6.4) * 0.090));
          if (t > top) { const y0 = Math.floor(top), y1 = Math.min(HH - 1, Math.floor(t)); for (let y = y0; y <= y1; y++) { const o = ((HH - 1 - y) * W + i) * 4, u = last ? Math.min(1, Math.max(0, (y - top) / Math.max(1, t - top))) : 1, v = last ? mix(last, col, u) : col, cov = y === y1 ? Math.max(t - y1, px[o + 3] / 255) : 1; px[o] = v[0]; px[o + 1] = v[1]; px[o + 2] = v[2]; px[o + 3] = 255 * cov; } top = t; }
          last = col;
        }
        a = b; b = e;
      }
      q.putImageData(im, 0, 0);
      c.save(); c.scale(1, -1); c.imageSmoothingQuality = 'high'; c.drawImage(m, -L, -Y1, 2 * L, Y1); c.restore();
      c.fillStyle = rgb(mist); c.fillRect(-L, BOTTOM, 2 * L, 0.004 - BOTTOM);
    },
    *mid(c, r) {                                 // wooded hills at the mountains' feet, with mist lying between them
      const fog = (y, a) => { for (let i = 0; i < 12; i++) { const x = (r() * 2 - 1) * L; c.save(); c.translate(x, y + r() * 0.022); c.scale(1, 0.075); glow(c, 0, 0, 0.36, [112, 120, 176], a); c.restore(); } };
      for (const [base, amp, size, col, lift] of [[0.074, 0.018, 0.013, [27, 33, 62], [44, 52, 88]], [0.050, 0.014, 0.017, [20, 26, 48], [36, 46, 74]], [0.028, 0.010, 0.022, [13, 19, 34], [28, 40, 58]]]) {
        const hill = terrain(r, base, amp, 0.6); fog(base + 0.012, 0.13);
        for (const row of [0, -0.35, -0.8]) for (let x = -L, i = 0; x < L; x += size * 0.42, i++) { if (i % 60 === 0) yield; const y = hill(x) + row * size; if (y > 0) pine(c, r, x + (r() - 0.5) * size * 0.5, y - 0.004, size * (0.75 + r() * 0.7), mix(col, lift, r() * 0.55 * (1 + row * 0.6))); }
        land(c, x => Math.max(0.004, hill(x) - size * 0.95), rgb(col));
      }
      fog(0.012, 0.16);
    },
    near(c, r) {
      const shore = terrain(r, 0.008, 0.003, 0.6), crowd = terrain(r, 0.5, 0.33, 0.7);
      for (let x = -L; x < L; x += 0.004 + r() * 0.013) {
        const k = crowd(x), cabin = Math.abs(x - 0.40) < 0.062;
        if (k < 0.3 || cabin) continue;                      // clearings between groups of trees
        const y = shore(x) - 0.003, h = (0.028 + Math.pow(r(), 1.7) * 0.085) * (0.6 + k * 0.65), col = mix([10, 17, 25], [24, 35, 44], r()), kind = r();
        if (kind < 0.6) pine(c, r, x, y, h * 1.15, col); else if (kind < 0.9) roundTree(c, r, x, y, h * 0.85, col); else bareTree(c, r, x, y, h * 1.0, col);
      }
      land(c, x => Math.max(0.003, shore(x)), rgb([8, 11, 20]));
      const X = 0.40, Y = 0.006;                             // the cabin
      glow(c, X - 0.012, Y + 0.016, 0.085, [255, 170, 80], 0.32);
      poly(c, [[X - 0.034, Y], [X + 0.034, Y], [X + 0.034, Y + 0.030], [X - 0.034, Y + 0.030]], rgb([30, 20, 20]));
      for (let i = 1; i < 6; i++) line(c, [[X - 0.034, Y + i * 0.005], [X + 0.034, Y + i * 0.005]], 0.0008, rgb([14, 9, 11]));
      poly(c, [[X - 0.044, Y + 0.028], [X + 0.044, Y + 0.028], [X + 0.018, Y + 0.054], [X - 0.018, Y + 0.054]], rgb([15, 13, 21]));
      poly(c, [[X + 0.016, Y + 0.045], [X + 0.024, Y + 0.045], [X + 0.024, Y + 0.066], [X + 0.016, Y + 0.066]], rgb([20, 16, 21]));
      c.fillStyle = rgb([255, 196, 108]); c.fillRect(X - 0.021, Y + 0.010, 0.016, 0.013);
      line(c, [[X - 0.013, Y + 0.010], [X - 0.013, Y + 0.023]], 0.0012, rgb([40, 24, 18])); line(c, [[X - 0.021, Y + 0.0165], [X - 0.005, Y + 0.0165]], 0.0012, rgb([40, 24, 18]));
      c.fillStyle = rgb([19, 12, 14]); c.fillRect(X + 0.010, Y, 0.012, 0.021);
      pine(c, r, X + 0.057, Y - 0.002, 0.10, [9, 13, 23]); pine(c, r, X - 0.060, Y - 0.002, 0.075, [8, 12, 21]);
    },
    front(c, r) {
      const at = (u, s) => [0.02 - 0.075 * u + s * (0.155 - 0.125 * u), -0.47 + 0.405 * Math.pow(u, 0.72)];   // dock, u: near to far
      for (const u of [0.42, 0.6, 0.78, 0.97]) for (const s of [-1, 1]) { const p = at(u, s), k = 1 - u * 0.75; line(c, [[p[0], p[1] - 0.05 * k], [p[0], p[1] + 0.055 * k]], 0.022 * k, rgb([19, 16, 22])); }
      for (let i = 0; i < 34; i++) { const u = i / 34, v = (i + 0.86) / 34; poly(c, [at(u, -1), at(u, 1), at(v, 1), at(v, -1)], rgb(mix([42, 34, 40], [28, 25, 36], u * 0.6 + r() * 0.4))); }
      line(c, [at(0, -1), at(0.5, -1), at(1, -1)], 0.004, rgb([14, 12, 18])); line(c, [at(1, -1), at(1, 1)], 0.007, rgb([14, 12, 18]));
      const p = at(0.97, 1); lantern(c, p[0], p[1] + 0.028, 0.0085);
      for (const side of [-1, 1]) for (let i = 0; i < 190; i++) {
        const d = Math.pow(r(), 0.75), x = side * (0.42 + d * 1.2), y = -0.44 + 0.05 * r(), h = (0.20 + r() * 0.27) * (0.62 + 0.55 * d), b = (r() - 0.5) * 0.13;
        const col = mix([9, 15, 18], [21, 31, 34], r()), pts = []; for (let j = 0; j <= 6; j++) { const u = j / 6; pts.push([x + b * u * u, y + h * u]); }
        line(c, pts, 0.0032, rgb(col));
        if (r() < 0.27) line(c, [[x + b * 0.74, y + h * 0.86], [x + b, y + h]], 0.0115, rgb([39, 27, 25]));
      }
    },
    lights: () => [[0.387, 0.0225, [1, 0.62, 0.26], 0.55, 0.012, 0, 0.045], [-0.019, -0.046, [1, 0.62, 0.26], 0.5, 0.05, 0, 0.13]], motes: null
  };

  // ---- rooftop ------------------------------------------------------------
  // A flat, straight-on skyline in layers: pale haze far away, near-black roofs up
  // close. X is to the right and Y above eye level, both measured on a wall 1 unit ahead;
  // something e further back lands at X / (1 + e), Y / (1 + e), which gives each block its sides.
  const flat = (X, Y) => { const az = Math.atan(X); return [az, Y * Math.cos(az)]; };
  const LIT = [[255, 176, 92], [255, 200, 122], [255, 222, 160], [255, 158, 82]], NEON = { pink: [255, 78, 178], cyan: [96, 224, 236], violet: [176, 104, 255] };
  function slab(c, x0, y0, x1, y1, fill) {
    const n = Math.max(1, Math.ceil(Math.abs(Math.atan(x1) - Math.atan(x0)) / 0.05)), p = [];
    for (let i = 0; i <= n; i++) p.push(flat(x0 + (x1 - x0) * i / n, y1)); for (let i = n; i >= 0; i--) p.push(flat(x0 + (x1 - x0) * i / n, y0));
    poly(c, p, fill);
  }
  function neonGlow(c, x, y, s, col, a) { const p = flat(x, y); glow(c, p[0], p[1], s, col, a); }
  function neonText(c, text, x, y, size, col) {
    const p = flat(x, y); const e = 0.001, u = flat(x + e, y), v = flat(x, y + e), k = size / 40 / e; c.save(); c.transform((u[0] - p[0]) * k, (u[1] - p[1]) * k, -(v[0] - p[0]) * k, -(v[1] - p[1]) * k, p[0], p[1]); c.font = '700 40px "Trebuchet MS", Verdana, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 9; c.strokeStyle = rgb(col, 0.28); c.strokeText(text, 0, 0); c.fillStyle = rgb(mix(col, [255, 255, 255], 0.45)); c.fillText(text, 0, 0); c.restore(); glow(c, p[0], p[1], size * 3.2, col, 0.42);
  }
  function neonHeart(c, x, y, s, col) {
    const pts = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU; pts.push(flat(x + s * Math.pow(Math.sin(a), 3), y + s * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16)); }
    neonGlow(c, x, y, s * 5, col, 0.5); line(c, pts, s * 0.30, rgb(col, 0.45)); line(c, pts, s * 0.15, rgb(mix(col, [255, 255, 255], 0.55)));
  }
  // A rose with overlapping petals curling round a dark heart, lit from one side.
  function fineRose(c, r, x, y, s, col) {
    const a0 = r() * TAU, dark = mix(col, [34, 0, 22], 0.72), light = mix(col, [255, 232, 214], 0.42);
    for (let ring = 0; ring < 5; ring++) {
      const n = [6, 6, 5, 4, 3][ring], d = s * [0.62, 0.50, 0.36, 0.23, 0.11][ring], q = s * [0.50, 0.44, 0.36, 0.27, 0.18][ring];
      for (let i = 0; i < n; i++) {
        const a = a0 + ring * 0.62 + (i + r() * 0.25) / n * TAU, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.9, up = 0.5 + 0.5 * Math.sin(a + 0.6);
        c.save(); c.translate(px, py); c.rotate(a);
        const g = c.createRadialGradient(-q * 0.9, 0, q * 0.1, -q * 0.2, 0, q * 1.15);
        g.addColorStop(0, rgb(dark)); g.addColorStop(0.62, rgb(mix(dark, col, 0.55 + 0.35 * up))); g.addColorStop(0.9, rgb(mix(col, light, 0.25 + 0.5 * up))); g.addColorStop(1, rgb(mix(col, light, 0.6 * up)));
        c.beginPath(); c.moveTo(-q * 0.75, -q * 0.55); c.bezierCurveTo(-q * 0.1, -q * 1.15, q * 0.75, -q * 0.95, q * 0.78, -q * 0.12); c.bezierCurveTo(q * 0.92, q * 0.1, q * 0.7, q * 1.0, -q * 0.1, q * 0.98); c.quadraticCurveTo(-q * 0.6, q * 0.85, -q * 0.75, q * 0.55); c.closePath();
        c.fillStyle = g; c.fill(); c.lineWidth = s * 0.022; c.strokeStyle = rgb(dark, 0.55); c.stroke(); c.restore();
      }
    }
    line(c, Array.from({ length: 12 }, (_, i) => { const a = a0 + i * 0.75, d = s * 0.012 * i; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; }), s * 0.035, rgb(dark, 0.9));
  }
  function fineLeaf(c, x, y, s, a, col) {
    c.save(); c.translate(x, y); c.rotate(a);
    for (const q of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * 0.8, q * s * 0.75, s * 2, 0); c.closePath(); c.fillStyle = rgb(mix(col, q > 0 ? [120, 140, 90] : [0, 0, 0], q > 0 ? 0.16 : 0.22)); c.fill(); }
    line(c, [[0, 0], [s * 1.9, 0]], s * 0.06, rgb(mix(col, [150, 170, 110], 0.35))); c.restore();
  }
  const rooftop = {
    label: 'rooftop', tilt: 0.36, upright: 1, water: 0, lit: 1.1, stars: 0.75, low: [0.130, 0.140, 0.345], top: [0.048, 0.056, 0.185], haze: [0.060, 0.020, 0.110], ground: [0.020, 0.022, 0.070], beacons: [],
    // Tools shared by the three layers of the city.
    kit(c, r) {
      const FLOOR = -0.62;
      // Windows on any wall: small, square and in loose clusters, with whole patches left dark. at(u, y) finds a point on the wall.
      const panes = (at, x0, x1, y0, y1, cw, ch, fill, chance, a, framed) => {
        const nx = Math.max(1, Math.floor((x1 - x0) / cw)), pad = (x1 - x0 - nx * cw) / 2, seeds = [r() * 9, r() * 9, r() * 9], q = (u0, v0, u1, v1, f) => poly(c, [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], f);
        for (let y = y1 - ch, row = 0; y > y0; y -= ch, row++) for (let i = 0; i < nx; i++) {
          const patch = Math.sin(i * 0.9 + seeds[0]) + Math.sin(row * 0.55 + seeds[1]) + Math.sin((i + row) * 0.37 + seeds[2]), k = r(), k2 = r(), k3 = r();
          if (k > chance * (patch > 0.4 ? 1.7 : patch < -0.7 ? 0.12 : 0.75)) continue;
          const x = x0 + pad + (i + (1 - fill) / 2) * cw, w = cw * fill, h = ch * fill * 0.92, cool = framed && k2 > 0.94, col = cool ? NEON.cyan : framed && k2 > 0.88 ? NEON.pink : LIT[Math.floor(k2 * 3.99)];
          q(x, y, x + w, y + h, rgb(col, a * (0.45 + 0.55 * k3)));
          if (framed) { const p = at(x + w / 2, y + h / 2); if (k3 > 0.55) glow(c, p[0], p[1], 0.034, col, 0.16); q(x + w * 0.46, y, x + w * 0.54, y + h, rgb([4, 5, 18])); q(x, y + h * 0.50, x + w, y + h * 0.57, rgb([4, 5, 18])); }
        }
      };
      const back = (x, y, e) => flat(x / (1 + e), y / (1 + e));
      const mast = (x, y, h, w, col) => line(c, [flat(x, y), flat(x, y + h)], w, rgb(col));
      // A block: a front, the side you can see from here, and its roof when it is below you.
      const tower = (x, w, top, col, o = {}) => {
        const s = o.s || 1, d = o.d ?? w * 1.05, xe = x > 0 ? x : x + w < 0 ? x + w : null, base = o.base ?? FLOOR * s, y0 = flat(x + w / 2, top)[1], y1 = Math.min(y0 - 0.1, -0.12);
        const foot = mix(col, o.foot || [70, 44, 124], (o.haze ?? 0.4) * 0.62), dark = mix(col, [1, 1, 9], 0.66), rim = mix(col, [120, 120, 205], 0.24), cw = (o.cw || 0) * s, ch = (o.ch || (o.cw || 0) * 1.35) * s, low = (o.low ?? -0.2) * s;
        let seen = 0;
        if (top < 0) poly(c, [flat(x, top), flat(x + w, top), back(x + w, top, d), back(x, top, d)], rgb(mix(col, [74, 70, 140], 0.26)));
        if (xe !== null) {
          const near = [], under = []; for (let i = 0; i <= 5; i++) { near.push(back(xe, top, d * i / 5)); under.push(back(xe, base, d * i / 5)); }
          seen = Math.abs(near[5][0] - near[0][0]);
          poly(c, [...near, ...under.reverse()], fade(c, y0, y1, rgb(dark), rgb(mix(dark, foot, 0.42))));
          if (cw && seen > 0.012) panes((e, y) => back(xe, y, e), d * 0.07, d * 0.95, low, top - 0.018 * s, cw, ch, o.fill || 0.55, (o.chance ?? 0.4) * 0.8, (o.a || 0.8) * 0.62, o.framed);
          line(c, near, 0.0013, rgb(mix(dark, [120, 120, 205], 0.20)));
        }
        slab(c, x, base, x + w, top, fade(c, y0, y1, rgb(col), rgb(foot)));
        const sh = o.shade ?? (seen < 0.03 ? 0.24 : 0);            // straight ahead there is no side to see, so shade one edge
        if (sh) slab(c, x + w * (1 - sh), base, x + w, top, fade(c, y0, -0.12, rgb(dark, 0.95), rgb(dark, 0.60)));
        slab(c, x, top - 0.0035 * s, x + w, top, rgb(rim));
        if (xe !== null && seen > 0.012) line(c, [flat(xe, top), flat(xe, Math.max(base, -0.3 * s))], 0.0012, rgb(rim, 0.55));   // the corner catches the light
        const pad = w * 0.09, on = (u, y) => flat(u, y);
        if (cw) panes(on, x + pad, x + w * (1 - sh) - pad * (sh ? 0.4 : 1), low, top - 0.018 * s, cw, ch, o.fill || 0.55, o.chance ?? 0.4, o.a || 0.8, o.framed);
        return { x, w, top, d, s, col, xe };
      };
      const tank = (x, y, h, d) => {                                // a round water tank on legs, lit from the right
        const p = flat(x, y), g = c.createLinearGradient(p[0] - h * 0.42, 0, p[0] + h * 0.42, 0); g.addColorStop(0, rgb(mix(d, [0, 0, 6], 0.5))); g.addColorStop(0.68, rgb(mix(d, [96, 92, 170], 0.26))); g.addColorStop(1, rgb(mix(d, [0, 0, 6], 0.2)));
        for (const e of [-0.32, -0.08, 0.14, 0.32]) line(c, [[p[0] + e * h, p[1] - h * 0.3], [p[0] + e * h * 0.9, p[1] + h * 0.5]], h * 0.06, rgb(d));
        disc(c, p[0], p[1] + h * 0.47, h * 0.42, rgb(mix(d, [0, 0, 6], 0.5)), h * 0.09); poly(c, [[p[0] - h * 0.42, p[1] + h * 0.47], [p[0] + h * 0.42, p[1] + h * 0.47], [p[0] + h * 0.4, p[1] + h * 1.1], [p[0] - h * 0.4, p[1] + h * 1.1]], g);
        poly(c, [[p[0] - h * 0.47, p[1] + h * 1.08], [p[0] + h * 0.47, p[1] + h * 1.08], [p[0], p[1] + h * 1.42]], g);
      };
      // What stands on a roof sits back from the edge: painted before a tall block, after one below you.
      const roof = (x, w, top, col, k, s = 1, depth = w * 1.05) => {
        const d = mix(col, [0, 0, 14], 0.25), q = r(), e = 1 + depth * 0.5, X = u => (x + w * u) / e, Y = top / e;
        if (k < 0.24) { const f = 1 + depth * 0.2; tower((x + w * 0.18) / f, w * 0.62 / f, top / f + w * 0.17, col, { s, d: depth * 0.6, haze: 0, base: top / f - 0.02 * s }); tower(X(0.34), w * 0.3 / e, Y + w * 0.31, d, { s, d: depth * 0.25, haze: 0, base: Y }); }
        else if (k < 0.42) tank(X(0.3 + q * 0.35), Y, Math.min(0.036, w / s * 0.30), d);
        else if (k < 0.62) { tower(X(0.52), w * 0.24 / e, Y + 0.020 * s, d, { s, d: depth * 0.3, haze: 0, base: Y - 0.01 }); for (let i = 0; i < 3; i++) mast(X(0.2 + 0.13 * i), Y, (0.022 + r() * 0.03) * s, 0.0016, d); }
        else if (k < 0.80) { tower(X(0.2), w * 0.34 / e, Y + 0.016 * s, d, { s, d: depth * 0.35, haze: 0, base: Y - 0.01 }); mast(X(0.37), Y, (0.052 + q * 0.03) * s, 0.0022, d); }
      };
      const block = (x, w, top, col, o, k) => { const s = o.s || 1, d = o.d ?? w * 1.05; if (top > 0) roof(x, w, top, col, k, s, d); const b = tower(x, w, top, col, o); if (o.trim) o.trim(b); if (top <= 0) roof(x, w, top, col, k, s, d); };
      // Blocks further round to the side keep their distance from you, so you see them corner-on. Returned outermost first.
      const ring = (from, make) => {
        const out = [];
        for (const side of [-1, 1]) for (let a = from * (side < 0 ? 1.02 : 1); a < 1.5;) {
          const s = 1 / Math.cos(Math.min(a, 1.42)), b = make(), w = b.w * s, d = b.w * (0.9 + r() * 0.5) * s, inner = Math.tan(a) , e = 1 + d, x0 = inner * (1 + d * 0.55);
          out.push({ x: side > 0 ? x0 : -x0 - w, w, d, s, top: b.top * s, a }); a = Math.atan(x0 + w) + b.gap;
        }
        return out;
      };
      const outside = (a, b) => Math.abs(b.x + b.w / 2) - Math.abs(a.x + a.w / 2);
      const mist = (y0, y1, col, a) => { const p = c.createLinearGradient(0, y1, 0, y0); p.addColorStop(0, rgb(col, 0)); p.addColorStop(1, rgb(col, a)); c.fillStyle = p; c.fillRect(-L, BOTTOM, 2 * L, y1 - BOTTOM); };
      const street = (x, y, w, h, a) => { const p = flat(x, y); c.save(); c.translate(p[0], p[1]); c.scale(1, h / w); glow(c, 0, 0, w, [206, 112, 232], a); c.restore(); };
      return { panes, back, mast, tower, tank, block, ring, outside, mist, street };
    },
    // Far to near. The number is how far a layer slides as you turn your head.
    slides: [0, 0.055, 0.12], frontSlide: 0.17,
    far(c, r) {
      const { mast, block, ring, outside, mist, street } = this.kit(c, r), row = (from, to, step) => { const out = []; for (let x = -from; x < from;) { const b = step(); out.push({ x, w: b.w, top: b.top, s: 1, d: b.w }); x += b.w + b.gap; } return out; };
      this.beacons = [];
      for (let i = 0; i < 26; i++) {               // low cloud, lit from below by the city
        const x = (r() * 2 - 1) * L, y = 0.20 + r() * 0.34, w = 0.16 + r() * 0.24; c.save(); c.translate(x, y); c.scale(1, 0.30 + r() * 0.14); glow(c, 0, 0, w, [82, 92, 176], 0.17); c.restore();
      }
      const A = () => ({ w: 0.05 + r() * 0.07, top: 0.10 + Math.pow(r(), 1.5) * 0.22, gap: r() * 0.03 }), B = () => ({ w: 0.07 + r() * 0.08, top: 0.08 + r() * 0.19, gap: 0.01 + r() * 0.05 });
      for (const b of [...row(0.66, 0.66, A), ...ring(0.60, A)].sort(outside)) { block(b.x, b.w, b.top, mix([30, 32, 78], [25, 27, 68], r()), { haze: 0.62, s: b.s, d: b.d, cw: 0.0105, chance: 0.10, a: 0.35, low: 0 }, 1); if (r() < 0.3) mast(b.x + b.w / 2, b.top, 0.03 * b.s, 0.0016, [30, 32, 78]); }
      mist(-0.05, 0.26, [84, 62, 160], 0.22); street(0.13, 0.0, 0.42, 0.34, 0.40);
      for (const b of [...row(0.70, 0.70, B), ...ring(0.63, B)].sort(outside)) block(b.x, b.w, b.top, mix([23, 25, 64], [18, 20, 54], r()), { haze: 0.52, s: b.s, d: b.d, cw: 0.0115, chance: 0.22, a: 0.5, low: -0.05 }, r());
      mist(-0.08, 0.17, [78, 54, 150], 0.18);
    },
    mid(c, r) {
      const { back, mast, tower, block, ring, outside, mist, street } = this.kit(c, r), beacons = this.beacons;
      // ---- the landmarks
      const S = [-0.380, 0.150], col1 = [14, 15, 44];                             // tall slab with a neon crown
      tower(S[0], S[1], 0.435, col1, { haze: 0.24, d: 0.22, cw: 0.0098, ch: 0.0125, fill: 0.50, chance: 0.60, a: 0.74, low: -0.12 });
      tower(S[0] + 0.012, S[1] - 0.024, 0.447, [10, 11, 34], { d: 0.17, base: 0.434, haze: 0, shade: 0 }); slab(c, S[0] + 0.022, 0.447, S[0] + S[1] - 0.022, 0.451, rgb(mix(NEON.pink, [255, 255, 255], 0.3)));
      neonText(c, 'SKYLINE', S[0] + S[1] / 2, 0.467, 0.0235, NEON.pink); neonGlow(c, S[0] + S[1] / 2, 0.485, 0.17, NEON.pink, 0.26);
      const T = [0.385, 0.140], m2 = T[0] + T[1] / 2, col2 = [14, 15, 45];         // tower with a coloured spire
      const deep = 0.20, mt = m2 / (1 + deep / 2), tier = k => { const e = deep / 2 - T[1] * k; return { x: m2 / (1 + e) - T[1] * k / (1 + e), w: T[1] * k * 2 / (1 + e), d: T[1] * k * 2 / (1 + e) }; };   // centred front to back as well as side to side
      neonGlow(c, mt, 0.405, 0.12, NEON.pink, 0.24); neonGlow(c, mt, 0.455, 0.09, NEON.cyan, 0.26); mast(mt, 0.488, 0.078, 0.0034, [86, 120, 180]); mast(mt, 0.535, 0.045, 0.0018, [200, 110, 160]); beacons.push(flat(mt, 0.582));
      for (const [k, a, b, bands] of [[0.08, 0.457, 0.491, [[0.467, NEON.cyan]]], [0.16, 0.427, 0.457, [[0.435, NEON.cyan], [0.446, NEON.cyan]]], [0.27, 0.405, 0.427, [[0.410, NEON.pink], [0.418, NEON.pink]]], [0.37, 0.381, 0.405, [[0.386, [255, 170, 110]], [0.392, [255, 150, 100]], [0.398, [255, 128, 96]]]], [0.45, 0.365, 0.381, []]]) {
        const q = tier(k); tower(q.x, q.w, b, mix(col2, [16, 18, 52], 0.35), { d: q.d, base: a - 0.030, haze: 0, shade: 0 });
        for (const [y, col] of bands) { slab(c, q.x, y, q.x + q.w, y + 0.0036, rgb(mix(col, [255, 255, 255], 0.25), 0.95)); poly(c, [flat(q.x, y), flat(q.x, y + 0.0036), back(q.x, y + 0.0036, q.d), back(q.x, y, q.d)], rgb(col, 0.6)); }
      }
      tower(T[0], T[1], 0.365, col2, { haze: 0.22, d: 0.20, cw: 0.0102, ch: 0.0130, fill: 0.50, chance: 0.50, a: 0.72, low: -0.12 });
      const D = [0.120, 0.150], m3 = D[0] + D[1] / 2, col3 = [19, 21, 58];        // stepped tower with a glowing crown
      neonGlow(c, 0.190, 0.31, 0.16, [110, 214, 224], 0.26); neonGlow(c, 0.190, 0.36, 0.09, [255, 186, 104], 0.40);
      { const o = flat(0.190, 0.292), at = (dx, dy) => [o[0] + dx, o[1] + dy], dome = [], g = c.createRadialGradient(o[0] + 0.016, o[1] + 0.022, 0.004, o[0], o[1], 0.058); g.addColorStop(0, rgb([176, 240, 240])); g.addColorStop(0.45, rgb([92, 178, 196])); g.addColorStop(1, rgb([24, 58, 96]));
        disc(c, o[0], o[1] + 0.001, 0.056, rgb([120, 208, 214]), 0.0050); for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; dome.push(at(0.050 * Math.cos(a), 0.050 * Math.pow(Math.sin(a), 0.75))); } poly(c, dome, g);
        for (let i = -4; i <= 4; i++) { const rib = []; for (let k = 0; k <= 10; k++) { const a = Math.PI / 2 * k / 10; rib.push(at(0.050 * Math.sin(i * 0.36) * Math.cos(a), 0.049 * Math.pow(Math.sin(a), 0.75))); } line(c, rib, 0.0014, rgb([22, 48, 88], 0.8)); }
        const bar = (w, y0, y1, a, b) => { const q = c.createLinearGradient(o[0] - w, 0, o[0] + w, 0); q.addColorStop(0, rgb(b)); q.addColorStop(0.62, rgb(a)); q.addColorStop(1, rgb(b)); poly(c, [at(-w, y0), at(w, y0), at(w, y1), at(-w, y1)], q); };
        bar(0.013, 0.044, 0.056, [255, 214, 140], [196, 122, 70]); bar(0.0075, 0.056, 0.070, [255, 196, 112], [184, 106, 60]); poly(c, [at(-0.0042, 0.070), at(0.0042, 0.070), at(0, 0.130)], rgb([255, 186, 104])); }
      tower(D[0], D[1], 0.262, col3, { haze: 0.55, foot: [104, 60, 160], d: 0.16, shade: 0 });
      for (let i = 0; i < 9; i++) { const x = D[0] + 0.012 + i * 0.0145; slab(c, x, -0.2, x + 0.0036, 0.250, rgb([8, 9, 32], 0.8)); if (i < 8) for (let y = 0.238; y > -0.1; y -= 0.0125) if (r() < 0.46) slab(c, x + 0.0056, y, x + 0.0120, y + 0.0070, rgb(pick(r, LIT), 0.35 + r() * 0.5)); }
      poly(c, [flat(D[0] - 0.004, 0.258), flat(D[0] - 0.004, 0.266), back(D[0] - 0.004, 0.266, 0.16), back(D[0] - 0.004, 0.258, 0.16)], rgb([150, 104, 74])); slab(c, D[0] - 0.004, 0.258, D[0] + D[1] + 0.004, 0.266, rgb([255, 206, 128])); tower(D[0] + 0.008, D[1] - 0.016, 0.290, [28, 31, 70], { d: 0.142, base: 0.266, haze: 0, shade: 0 }); for (let i = 0; i < 11; i++) slab(c, D[0] + 0.014 + i * 0.0115, 0.268, D[0] + 0.0195 + i * 0.0115, 0.284, rgb([255, 214, 140], 0.9));


      // ---- middle distance
      const MID = [[-0.70, 0.125, 0.345], [-0.560, 0.100, 0.200], [-0.265, 0.095, 0.165], [-0.155, 0.080, 0.095], [-0.060, 0.085, 0.150], [0.290, 0.070, 0.145], [0.565, 0.090, 0.215], [0.700, 0.105, 0.325]].map(([x, w, top]) => ({ x, w, top, s: 1, d: w * 1.15 }));
      MID.push(...ring(0.70, () => ({ w: 0.10 + r() * 0.05, top: 0.13 + r() * 0.22, gap: 0.015 + r() * 0.05 })));
      for (const b of MID.sort(outside)) {
        const special = b.x === -0.70, sign = b.x === 0.700;
        block(b.x, b.w, b.top, mix([15, 16, 46], [12, 13, 38], r()), { haze: 0.40, s: b.s, d: b.d, cw: 0.0150, ch: 0.0185, fill: 0.56, chance: 0.42, a: 0.85, low: -0.12 }, special ? 0.5 : sign ? 0.95 : r());
        if (special) { const x = b.x; slab(c, x + 0.014, 0.262, x + 0.090, 0.304, rgb([9, 10, 32])); for (let i = 0; i < 6; i++) slab(c, x + 0.022 + i * 0.0105, 0.270, x + 0.029 + i * 0.0105, 0.296, rgb([255, 196, 116], 0.95)); neonGlow(c, x + 0.05, 0.283, 0.07, [255, 180, 96], 0.25); mast(x + b.w * 0.5, 0.345, 0.075, 0.0028, [15, 16, 46]); beacons.push(flat(x + b.w * 0.5, 0.421)); }
        if (sign) neonText(c, 'JAZZ', b.x + b.w / 2, b.top + 0.014, 0.0190, NEON.pink);
      }
      mist(-0.12, 0.10, [90, 54, 160], 0.17); street(0.10, -0.05, 0.26, 0.24, 0.40);
    },
    near(c, r) {
      const { back, mast, block, ring, outside, mist, street } = this.kit(c, r);
      // ---- closer blocks, darker, with a few neon signs
      const CLOSE = [[-0.770, 0.13, 0.030], [-0.610, 0.14, 0.135], [-0.440, 0.11, 0.020], [-0.310, 0.13, 0.070], [-0.165, 0.10, -0.010], [0.255, 0.105, 0.055], [0.385, 0.12, 0.100], [0.508, 0.12, 0.108], [0.700, 0.13, 0.125]].map(([x, w, top]) => ({ x, w, top, s: 1, d: w * 1.2 }));
      CLOSE.push(...ring(0.72, () => ({ w: 0.12 + r() * 0.04, top: 0.01 + r() * 0.14, gap: 0.01 + r() * 0.05 })));
      for (const b of CLOSE.sort(outside)) {
        block(b.x, b.w, b.top, mix([8, 9, 30], [10, 11, 34], r()), { haze: 0.24, s: b.s, d: b.d, cw: 0.0215, ch: 0.0265, fill: 0.55, chance: 0.27, a: 0.95 }, r());
        if (b.x === 0.508) neonText(c, 'HOTEL', 0.566, 0.126, 0.0175, NEON.cyan);
        if (b.x === -0.310) neonHeart(c, -0.232, 0.044, 0.0125, NEON.pink);
        if (b.x === 0.255) { neonGlow(c, 0.262, 0.0, 0.07, NEON.pink, 0.30); slab(c, 0.258, -0.028, 0.264, 0.030, rgb(mix(NEON.pink, [255, 255, 255], 0.35))); }
        if (b.x === -0.610) { const p = flat(-0.545, 0.100); neonGlow(c, -0.545, 0.100, 0.06, NEON.cyan, 0.35); c.beginPath(); c.ellipse(p[0], p[1], 0.0095, 0.0095, 0, 0, TAU); c.lineWidth = 0.0028; c.strokeStyle = rgb([176, 244, 250]); c.stroke(); }
      }
      mist(-0.16, 0.02, [84, 48, 150], 0.09); street(0.09, -0.08, 0.17, 0.13, 0.32);

      // ---- nearest roofs, almost black
      const FRONT = [[-1.060, 0.27, 0.235], [-0.765, 0.17, 0.050], [-0.590, 0.12, -0.020], [-0.455, 0.18, 0.035], [-0.255, 0.12, -0.034], [0.300, 0.14, 0.006], [0.460, 0.18, 0.050], [0.660, 0.11, -0.012], [0.835, 0.30, 0.275]].map(([x, w, top]) => ({ x, w, top, s: 1, d: w * 1.1 }));
      FRONT.push(...ring(0.90, () => ({ w: 0.17 + r() * 0.05, top: r() * 0.13 - 0.045, gap: 0.03 + r() * 0.05 })));
      const metal = [7, 9, 30];
      for (const b of FRONT.sort(outside)) {
        const fence = r() < 0.75, trim = ({ x, w, top, d, s, xe }) => {           // a stone ledge and a railing that turn the corner
          if (xe !== null) for (const [y0, y1, col] of [[-0.013, -0.009, [14, 15, 42]], [-0.005, 0.004, [4, 5, 20]]]) poly(c, [flat(xe, top + y0 * s), flat(xe, top + y1 * s), back(xe, top + y1 * s, d), back(xe, top + y0 * s, d)], rgb(col));
          slab(c, x - 0.005 * s, top - 0.004 * s, x + w + 0.005 * s, top + 0.004 * s, rgb([6, 7, 27])); slab(c, x - 0.003 * s, top - 0.013 * s, x + w + 0.003 * s, top - 0.009 * s, rgb([20, 22, 58]));
          if (!fence) return;
          for (let i = 0; i <= 9; i++) mast(x + w * i / 9, top, 0.015 * s, 0.0012, metal); line(c, [flat(x, top + 0.015 * s), flat(x + w, top + 0.015 * s)], 0.0014, rgb(metal));
          if (xe !== null) { for (let i = 1; i <= 7; i++) line(c, [back(xe, top, d * i / 7), back(xe, top + 0.015 * s, d * i / 7)], 0.0011, rgb(metal)); line(c, [flat(xe, top + 0.015 * s), back(xe, top + 0.015 * s, d)], 0.0013, rgb(metal)); }
        };
        block(b.x, b.w, b.top, mix([4, 5, 18], [6, 7, 23], r()), { haze: 0.06, s: b.s, d: b.d, cw: 0.034, ch: 0.043, fill: 0.50, chance: 0.27, a: 1, framed: 1, low: -0.3, trim }, 0.24 + r() * 0.56);
      }
    },
    front(c, r) {
      c.translate(0, 0.05);
      const at = (x, y) => y * Math.cos(Math.min(1.25, Math.abs(x)) * 0.85), arc = (y, x0 = -L, x1 = L) => { const p = []; for (let i = 0; i <= 120; i++) { const x = x0 + (x1 - x0) * i / 120; p.push([x, at(x, y)]); } return p; };
      const band = (a, b, fill) => poly(c, [...arc(a), ...arc(b).reverse()], fill), warm = [255, 184, 104];
      // glass rail behind the counter
      band(-0.074, -0.11, 'rgba(150,170,220,0.07)'); line(c, arc(-0.073), 0.0042, rgb([22, 22, 48])); line(c, arc(-0.0715), 0.0011, rgb([104, 96, 150]));
      for (let x = -1.62; x < L; x += 0.36) line(c, [[x, at(x, -0.073)], [x, at(x, -0.115)]], 0.007, rgb([16, 16, 38]));
      // counter: stone top, lit edge, warm wall beneath
      band(-0.128, -0.40, fade(c, -0.12, -0.30, rgb([52, 34, 58]), rgb([12, 11, 28])));
      for (let i = 0; i < 74; i++) { const x = -1.66 + i * 0.045; line(c, [[x, at(x, -0.13)], [x, at(x, -0.40)]], 0.003, rgb([22, 17, 38], 0.7)); }
      for (let i = 0; i < 60; i++) glow(c, (i / 59 * 2 - 1) * L, at((i / 59 * 2 - 1) * L, -0.138), 0.050, warm, 0.11);
      for (let x = -1.55; x < L; x += 0.31) poly(c, [[x - 0.010, at(x, -0.126)], [x + 0.010, at(x, -0.126)], [x + 0.012, at(x, -0.42)], [x - 0.012, at(x, -0.42)]], rgb([20, 16, 34]));
      band(-0.098, -0.128, fade(c, -0.09, -0.128, rgb([25, 24, 52]), rgb([42, 38, 68])));
      for (let i = 0; i < 1500; i++) { const x = (r() * 2 - 1) * L, y = -0.1 - r() * 0.026; disc(c, x, at(x, y), 0.0006 + r() * 0.0018, rgb(r() < 0.5 ? [92, 86, 130] : [14, 14, 32], 0.28), 0.0007); }
      line(c, arc(-0.098), 0.0014, rgb([84, 78, 128])); band(-0.128, -0.139, rgb([22, 19, 40])); line(c, arc(-0.128), 0.0016, rgb([96, 82, 124])); line(c, arc(-0.140), 0.0024, rgb([255, 214, 146]));
      band(-0.40, -0.56, rgb([10, 10, 24]));
      // two stools for the two of you
      for (const x of [-0.300, -0.060]) {
        const y = -0.166;
        for (const q of [-1, -0.45, 0.45, 1]) line(c, [[x + q * 0.034, y - 0.01], [x + q * 0.052, y - 0.27]], 0.009, rgb(Math.abs(q) === 1 ? [48, 32, 50] : [28, 21, 38]));
        c.beginPath(); c.ellipse(x, y - 0.15, 0.046, 0.010, 0, 0, TAU); c.lineWidth = 0.004; c.strokeStyle = rgb([120, 96, 84]); c.stroke();
        disc(c, x, y - 0.013, 0.053, rgb([36, 24, 42]), 0.016); disc(c, x, y - 0.004, 0.056, rgb([66, 34, 56]), 0.018);
        const g = c.createRadialGradient(x - 0.014, y + 0.008, 0.002, x, y, 0.056); g.addColorStop(0, rgb([158, 84, 98])); g.addColorStop(0.6, rgb([112, 56, 76])); g.addColorStop(1, rgb([66, 34, 56]));
        c.save(); c.translate(x, y); c.scale(1, 0.3); c.translate(-x, -y); disc(c, x, y + 0.012, 0.054, g); c.restore();
      }
      // candle and two glasses between them
      const X = -0.18, Y = at(X, -0.112);
      glow(c, X, Y + 0.02, 0.15, [255, 170, 84], 0.34);
      for (const s of [-1, 1]) {
        const x = X + s * 0.040; disc(c, x, Y, 0.0088, rgb([206, 176, 160], 0.5), 0.0022); line(c, [[x, Y], [x, Y + 0.021]], 0.0014, rgb([226, 206, 200], 0.85));
        poly(c, [[x - 0.0062, Y + 0.052], [x + 0.0062, Y + 0.052], [x + 0.0052, Y + 0.030], [x + 0.0012, Y + 0.021], [x - 0.0012, Y + 0.021], [x - 0.0052, Y + 0.030]], 'rgba(226,214,224,0.24)');
        poly(c, [[x - 0.0058, Y + 0.044], [x + 0.0058, Y + 0.044], [x + 0.0050, Y + 0.030], [x + 0.0012, Y + 0.0215], [x - 0.0012, Y + 0.0215], [x - 0.0050, Y + 0.030]], rgb([246, 196, 104], 0.88));
        for (let i = 0; i < 8; i++) disc(c, x + (r() - 0.5) * 0.007, Y + 0.027 + r() * 0.015, 0.0005, rgb([255, 244, 208])); line(c, [[x - 0.0044, Y + 0.049], [x - 0.0040, Y + 0.032]], 0.0008, rgb([255, 248, 236], 0.8));
      }
      poly(c, [[X - 0.0105, Y - 0.001], [X + 0.0105, Y - 0.001], [X + 0.0115, Y + 0.022], [X - 0.0115, Y + 0.022]], 'rgba(255,196,120,0.30)'); poly(c, [[X - 0.007, Y], [X + 0.007, Y], [X + 0.007, Y + 0.013], [X - 0.007, Y + 0.013]], rgb([255, 222, 170]));
      disc(c, X, Y + 0.021, 0.0030, rgb([255, 190, 90]), 0.0078); disc(c, X, Y + 0.019, 0.0016, rgb([255, 250, 224]), 0.0045);
      // roses at both ends of the counter
      for (const [x, k] of [[-0.70, 1], [0.60, 1], [-1.3, 1.1], [1.25, 1.1]]) {
        const y = at(x, -0.118); poly(c, [[x - 0.050 * k, y - 0.004], [x + 0.050 * k, y - 0.004], [x + 0.062 * k, y + 0.052], [x - 0.062 * k, y + 0.052]], fade(c, y + 0.05, y, rgb([52, 40, 66]), rgb([24, 20, 40]))); line(c, [[x - 0.064 * k, y + 0.052], [x + 0.064 * k, y + 0.052]], 0.006, rgb([78, 60, 88]));
        for (let i = 0; i < 120; i++) { const a = Math.PI * r(), d = Math.sqrt(r()); fineLeaf(c, x + Math.cos(a) * d * 0.080 * k, y + 0.050 + Math.sin(a) * d * 0.075 * k, 0.010 + r() * 0.007, a + (r() - 0.5) * 1.6, mix([14, 34, 27], [48, 80, 50], r())); }
        const heads = []; for (let i = 0; i < 160 && heads.length < 17; i++) { const a = Math.PI * r(), d = Math.sqrt(r()), p = [x + Math.cos(a) * d * 0.078 * k, y + 0.055 + Math.sin(a) * d * 0.072 * k, 0.013 + r() * 0.008]; if (heads.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > (q[2] + p[2]) * 0.82)) heads.push(p); }
        heads.sort((a, b) => b[1] - a[1]).forEach(p => fineRose(c, r, p[0], p[1], p[2], pick(r, ROSES)));
      }
    },
    lights() { return [...this.beacons.map((b, i) => [b[0], b[1], [1, 0.10, 0.07], 1.0, 0.010, 2 + i % 3 * 0.3, 0.055]), [-0.18, -0.036, [1, 0.62, 0.25], 0.42, 0.045, 1, 0.17]]; },
    motes: null
  };

  // ---- garden -------------------------------------------------------------
  // A night garden in true perspective: X right, Y up, Z ahead, your eyes 1 unit
  // above the ground. The lawn rises gently, so its far edge sits at RISE.
  const RISE = 0.10, spot = (X, Y, Z) => [Math.atan2(X, Z), RISE + (Y - 1) / Math.hypot(X, Z)];
  const DUSK = [7, 9, 32], LEVELS = [0.24, 0.38, 0.54, 0.74, 0.96];
  const night = (col, l) => mix(DUSK, col, 0.14 + 0.84 * l).map((v, i) => v * (l > 0.6 ? [1.04, 0.98, 0.90][i] : [0.94, 0.98, 1.08][i]));
  // Flowers are painted once each, petal by petal, in a few shapes and light levels, then planted by the hundred.
  function florist() {
    const made = {}, S = 52, V = 7;               // V different drawings of every flower, in every colour it comes in
    const petal = (c, x, y, a, len, w, tip, inner, outer, vein) => {   // tip: 0 round, 1 pointed, 2 notched
      c.save(); c.translate(x, y); c.rotate(a); const g = c.createLinearGradient(0, 0, len, 0); g.addColorStop(0, rgb(inner)); g.addColorStop(0.55, rgb(mix(inner, outer, 0.7))); g.addColorStop(1, rgb(outer));
      c.beginPath(); c.moveTo(0, 0);
      if (tip === 1) { c.bezierCurveTo(len * 0.25, w, len * 0.72, w * 0.8, len, 0); c.bezierCurveTo(len * 0.72, -w * 0.8, len * 0.25, -w, 0, 0); }
      else { c.bezierCurveTo(len * 0.2, w * 0.9, len * 0.95, w * 1.5, len, w * 0.3); if (tip === 2) c.lineTo(len * 0.88, 0); c.lineTo(len, -w * 0.3); c.bezierCurveTo(len * 0.95, -w * 1.5, len * 0.2, -w * 0.9, 0, 0); }
      c.fillStyle = g; c.fill(); if (vein) line(c, [[len * 0.15, 0], [len * 0.8, 0]], 0.014, rgb(inner, 0.5)); c.lineWidth = 0.010; c.strokeStyle = rgb(mix(inner, [0, 0, 20], 0.4), 0.45); c.stroke(); c.restore();
    };
    const stamens = (c, r, n, R, m, col = [255, 206, 90]) => { for (let i = 0; i < m; i++) { const a = r() * TAU, d = R * Math.sqrt(r()); disc(c, Math.cos(a) * d, Math.sin(a) * d, 0.028, rgb(n(mix(col, [160, 90, 20], r() * 0.5)))); } };
    const paint = {
      leaves(c, r, n, _, v) { for (let i = 0; i < 15; i++) { const a = r() * TAU, d = r() * 0.42; fineLeaf(c, Math.cos(a) * d, Math.sin(a) * d, 0.22 + r() * 0.14, a + (r() - 0.5) * 0.9, n(mix([[26, 62, 44], [22, 58, 54], [44, 70, 38], [30, 74, 46], [38, 58, 52], [24, 66, 40], [54, 76, 44]][v], [[62, 104, 62], [64, 110, 92], [104, 122, 62], [76, 124, 70], [84, 110, 88], [58, 112, 60], [120, 130, 78]][v], r()))); } },
      broad(c, r, n) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r() * 0.5; fineLeaf(c, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.36 + r() * 0.08, a, n(mix([30, 74, 50], [58, 108, 66], r()))); } },
      rose(c, r, n, col, v) {
        const dk = mix(col, [60, 0, 40], 0.5), lt = mix(col, [255, 240, 226], 0.4);
        if (v < 3) return fineRose(c, r, 0, 0, 0.74 + v * 0.07, n(col));
        if (v < 5) {                              // blown open, stamens showing
          for (const [R, m, w] of [[0.90, 6, 0.40], [0.66, 5, 0.32], [0.42, 5, 0.22]]) { const a0 = r() * TAU; for (let i = 0; i < m; i++) petal(c, 0, 0, a0 + (i + r() * 0.3) / m * TAU, R * (0.88 + r() * 0.2), w, v === 4 ? 2 : 0, n(dk), n(mix(col, lt, r() * 0.9))); }
          return stamens(c, r, n, 0.17, 22);
        }
        for (const [x, y, k, a] of v === 5 ? [[0, 0, 1, 0.1]] : [[-0.34, 0.12, 0.66, 0.4], [0.32, -0.10, 0.74, -0.3]]) {      // cups seen from the side, and buds
          c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k);
          for (const q of [-0.5, 0.5, 0]) petal(c, q * 0.4, -0.55, Math.PI / 2 - q * 0.5, 1.12, 0.42, 0, n(dk), n(q ? mix(col, dk, 0.3) : col));
          for (const q of [-1, 1]) petal(c, q * 0.08, -0.60, Math.PI / 2 - q * 0.62, 0.98, 0.34, 0, n(dk), n(lt));
          for (let i = 0; i < 4; i++) petal(c, 0, -0.62, Math.PI / 2 + (i - 1.5) * 0.7, 0.42, 0.09, 1, n([36, 74, 48]), n([70, 112, 66])); c.restore();
        }
      },
      peony(c, r, n, col, v) {                   // a big ruffled ball, no two petals the same
        for (let ring = 0; ring < 6; ring++) { const m = 9 - ring, R = 0.92 - ring * 0.135, a0 = r() * TAU; for (let i = 0; i < m; i++) { const a = a0 + (i + r() * 0.5) / m * TAU, k = R * (0.82 + r() * 0.3); petal(c, 0, 0, a, k, 0.20 + r() * 0.13, r() < 0.5 ? 2 : 0, n(mix(col, [90, 0, 60], 0.46)), n(mix(col, [255, 236, 240], 0.12 + 0.5 * r() * (0.5 + 0.5 * Math.sin(a))))); } }
        if (v % 3 === 0) stamens(c, r, n, 0.16, 20); else for (let i = 0; i < 9; i++) petal(c, (r() - 0.5) * 0.2, (r() - 0.5) * 0.2, r() * TAU, 0.20, 0.09, 2, n(mix(col, [90, 0, 60], 0.35)), n(mix(col, [255, 240, 240], 0.35)));
      },
      dahlia(c, r, n, col, v) { const m = [70, 46, 90, 60, 38, 80, 54][v], tip = mix(col, v % 2 ? [255, 244, 226] : [255, 220, 120], 0.55); for (let i = m; i > 0; i--) { const d = Math.sqrt(i / m), a = i * 2.39996 + r() * 0.12; petal(c, Math.cos(a) * d * 0.42, Math.sin(a) * d * 0.42, a, 0.16 + 0.36 * d, 0.055 + 0.075 * d * (v % 3 ? 1 : 0.7), 1, n(mix(col, [50, 0, 40], 0.5)), n(mix(mix(col, [70, 0, 40], 0.35 * (1 - d)), tip, 0.35 * d + 0.12 * Math.sin(a)))); } },
      cosmos(c, r, n, col, v) { const m = [8, 7, 8, 9, 8, 6, 8][v], a0 = r() * TAU; for (let i = 0; i < m; i++) petal(c, 0, 0, a0 + (i + (r() - 0.5) * 0.25) / m * TAU, 0.80 + r() * 0.14, 0.24 + r() * 0.05, 2, n(mix(col, [130, 0, 90], 0.42)), n(mix(col, [255, 240, 250], r() * 0.35)), true); disc(c, 0, 0, 0.17, rgb(n([190, 120, 30]))); stamens(c, r, n, 0.16, 20, [255, 214, 90]); },
      anemone(c, r, n, col, v) { const m = [6, 7, 5, 8, 6, 9, 6][v]; for (const R of [0.90, 0.72]) { const a0 = r() * TAU; for (let i = 0; i < m; i++) petal(c, 0, 0, a0 + i / m * TAU + r() * 0.2, R * (0.9 + r() * 0.12), 0.30, 0, n(mix(col, [250, 246, 255], R > 0.8 ? 0.05 : 0.55)), n(mix(col, [20, 0, 60], r() * 0.22)), true); } disc(c, 0, 0, 0.19, rgb(n([30, 22, 50]))); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; disc(c, Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0.026, rgb(n([44, 32, 66]))); } },
      lily(c, r, n, col, v) {                     // six long curling petals, freckled, with rust-coloured anthers
        const a0 = r() * TAU, pale = [255, 240, 240]; for (let k = 0; k < 6; k++) { const i = [0, 2, 4, 1, 3, 5][k], a = a0 + i / 6 * TAU + (r() - 0.5) * 0.14, len = 0.94 - (k < 3 ? 0 : 0.04); petal(c, 0, 0, a, len, k < 3 ? 0.20 : 0.27, 1, n(mix(col, [110, 0, 60], 0.28)), n(mix(col, pale, 0.62)), true); if (v % 3) for (let j = 0; j < 7; j++) { const d = 0.22 + r() * 0.34, w = (r() - 0.5) * 0.16; disc(c, Math.cos(a) * d - Math.sin(a) * w, Math.sin(a) * d + Math.cos(a) * w, 0.018, rgb(n([130, 14, 70]))); } }
        for (let i = 0; i < 6; i++) { const a = a0 + (i + 0.5) / 6 * TAU, x = Math.cos(a) * 0.36, y = Math.sin(a) * 0.36 + 0.06; line(c, [[0, 0], [x, y]], 0.018, rgb(n([214, 232, 170]))); disc(c, x, y, 0.060, rgb(n([170, 76, 30])), 0.026, a + 1.2); }
      },
      phlox(c, r, n, col, v) { const m = 14 + v * 2; for (let i = m; i > 0; i--) { const a = i * 2.4 + r() * 0.4, d = 0.70 * Math.sqrt((i - 0.6) / m), x = Math.cos(a) * d, y = Math.sin(a) * d * 0.86, s = 0.22 + r() * 0.06, a0 = r() * TAU, t = mix(col, [255, 246, 255], r() * 0.4); for (let j = 0; j < 5; j++) petal(c, x, y, a0 + j / 5 * TAU, s, s * 0.40, 0, n(mix(t, [120, 0, 90], 0.35)), n(t)); disc(c, x, y, s * 0.13, rgb(n([255, 240, 200]))); } },
      hydrangea(c, r, n, col, v) {               // mopheads of four-petalled flowers; some are cones, some flat lacecaps
        if (v === 5) c.scale(0.80, 1.06); if (v === 2) c.scale(1.08, 0.80); if (v === 3) c.scale(0.92, 0.96);
        const lace = v === 6; if (lace) { c.scale(1.05, 0.66); for (let i = 0; i < 130; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.62; disc(c, Math.cos(a) * d, Math.sin(a) * d, 0.045, rgb(n(mix(col, pick(r, [[30, 14, 80], [190, 200, 255], [120, 90, 200]]), 0.5)))); } }
        if (!lace) disc(c, 0, 0, 0.90, rgb(n(mix(col, [20, 10, 60], 0.62))));
        const N = 46, all = []; for (let i = 0; i < N; i++) { const z = 1 - i / N * 0.96, q = Math.sqrt(1 - z * z), a = i * 2.39996; all.push([Math.cos(a) * q, Math.sin(a) * q, z]); }
        for (const [x, y, z] of all.reverse()) {
          if (lace && z > 0.42) continue;
          const l = 0.30 + 0.70 * Math.max(0, x * 0.25 + y * 0.55 + z * 0.62) * (0.78 + 0.34 * r()), tint = mix(col, pick(r, [[244, 200, 255], [120, 140, 255], [220, 120, 220], col]), 0.34 * r()), s = 0.235 * (0.60 + 0.42 * z), a0 = r() * TAU, X = x * 0.84, Y = y * 0.84;
          disc(c, X, Y - s * 0.12, s * 1.02, rgb(n(mix(col, [10, 4, 40], 0.78)), 0.75), s * 0.95);
          for (let i = 0; i < 4; i++) {
            const a = a0 + i / 4 * TAU, m = mix([24, 12, 66], tint, l), C = Math.cos(a), D = Math.sin(a), at = (u, v) => [X + (C * u - D * v) * s, Y + (D * u + C * v) * s], g = c.createLinearGradient(X, Y, X + C * s, Y + D * s);
            g.addColorStop(0, rgb(n(mix(m, [30, 10, 80], 0.42)))); g.addColorStop(0.5, rgb(n(m))); g.addColorStop(1, rgb(n(mix(m, [250, 240, 255], 0.36 * l))));
            const [p1, p2, p3, p4, p5] = [at(0.16, 0.50), at(0.74, 0.56), at(1.02, 0), at(0.74, -0.56), at(0.16, -0.50)];
            c.beginPath(); c.moveTo(X, Y); c.bezierCurveTo(...p1, ...p2, ...p3); c.bezierCurveTo(...p4, ...p5, X, Y); c.fillStyle = g; c.fill();
          }
          disc(c, X, Y, s * 0.13, rgb(n(mix([236, 232, 206], tint, 0.25))));
        }
      },
      blossom(c, r, n, col, v) {                    // papery three-petalled blossoms in a loose bunch
        const N = [9, 5, 12, 3, 7, 10, 6][v]; for (let i = 0; i < N; i++) {
          const a = i * 2.4 + r() * 1.4, d = 0.64 * Math.sqrt((i + 0.4) / N), x = Math.cos(a) * d, y = Math.sin(a) * d, s = 0.24 + r() * 0.16, a0 = r() * TAU, k = 0.72 + 0.28 * (y + 0.6), t = mix(col, r() < 0.5 ? [255, 196, 226] : [150, 24, 120], r() * 0.34);
          for (let j = 0; j < 3; j++) {
            c.save(); c.translate(x, y); c.rotate(a0 + j / 3 * TAU + (r() - 0.5) * 0.3); const g = c.createLinearGradient(0, 0, s * 1.15, 0); g.addColorStop(0, rgb(n(mix(t, [110, 10, 80], 0.45)))); g.addColorStop(0.55, rgb(n(t.map(v => v * k)))); g.addColorStop(1, rgb(n(mix(t, [255, 220, 240], 0.32))));
            c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(s * 0.22, s * 0.56, s * 0.86, s * 0.50, s * 1.15, 0); c.bezierCurveTo(s * 0.86, -s * 0.50, s * 0.22, -s * 0.56, 0, 0); c.fillStyle = g; c.fill(); line(c, [[s * 0.12, 0], [s * 0.92, 0]], 0.016, rgb(n(mix(t, [120, 10, 84], 0.4)), 0.7)); c.restore();
          }
          disc(c, x, y, 0.045, rgb(n([255, 244, 206])));
        }
      },
      marigold(c, r, n, col) { for (let ring = 0; ring < 4; ring++) for (let i = 0, m = 13 - ring * 2; i < m; i++) { const a = (i + ring * 0.5 + r() * 0.2) / m * TAU, d = 0.66 - ring * 0.18; disc(c, Math.cos(a) * d, Math.sin(a) * d, 0.24 - ring * 0.025, rgb(n(mix(mix(col, [150, 40, 10], 0.42 - ring * 0.10), [255, 220, 130], 0.12 + 0.16 * Math.sin(a)))), 0.17, a); } disc(c, 0, 0, 0.13, rgb(n(mix(col, [130, 40, 0], 0.4)))); },
      daisy(c, r, n, col, v) { const m = 11 + v * 2; for (let i = 0; i < m; i++) if (r() > 0.05) petal(c, 0, 0, i / m * TAU + r() * 0.16, 0.74 + r() * 0.2, 1.5 / m, 0, n(mix(col, [90, 90, 170], 0.35)), n(col)); disc(c, 0, 0, 0.23, rgb(n([236, 176, 60]))); disc(c, 0.04, 0.05, 0.12, rgb(n([255, 214, 110]))); },
      pansy(c, r, n, col) { const dk = n([44, 14, 70]); for (const [a, s] of [[2.2, 0.8], [0.94, 0.8], [3.3, 0.72], [-0.16, 0.72], [-1.57, 0.86]]) petal(c, 0, 0, a, s, 0.40, 0, dk, n(mix(col, s > 0.75 && a > 0 ? [60, 20, 130] : [255, 250, 255], 0.18))); for (const a of [3.3, -0.16, -1.57]) petal(c, 0, 0, a, 0.44, 0.15, 1, dk, dk); disc(c, 0, 0, 0.09, rgb(n([255, 220, 80]))); },
      forget(c, r, n) {                          // a cushion of tiny five-petalled flowers with a yellow eye
        for (let i = 0; i < 13; i++) { const a = i * 2.4, d = 0.74 * Math.sqrt((i + 0.3) / 13), x = Math.cos(a) * d, y = Math.sin(a) * d, s = 0.20 + r() * 0.05, a0 = r() * TAU, t = pick(r, [[104, 158, 246], [136, 186, 255], [84, 128, 226], [168, 176, 255]]);
          for (let j = 0; j < 5; j++) { const b = a0 + j / 5 * TAU; disc(c, x + Math.cos(b) * s * 0.60, y + Math.sin(b) * s * 0.60, s * 0.45, rgb(n(mix(t, [40, 60, 170], 0.05 * j)))); }
          disc(c, x, y, s * 0.36, rgb(n([236, 242, 255]))); disc(c, x, y, s * 0.22, rgb(n([255, 206, 72]))); }
      },
      // the tall ones grow from the bottom edge (y = 0) to y = 1
      lavender(c, r, n) {
        for (let k = 0; k < 5; k++) {
          const lean = (k - 2) * 0.10 + (r() - 0.5) * 0.06, h = 0.70 + r() * 0.28, P = u => [lean * u * u * 1.7 + (k - 2) * 0.02, h * u]; line(c, [P(0), P(0.35), P(0.7), P(1)], 0.009, rgb(n([72, 112, 84])));
          for (let i = 0; i < 9; i++) { const u = 0.52 + 0.47 * i / 8 - (i === 0 ? 0.06 : 0), p = P(u), w = 0.034 * (1.2 - 0.75 * i / 8); for (const q of [-1, 1, -0.45, 0.45, 0]) { const l = 0.5 + 0.5 * r(), up = 0.9 - Math.abs(q) * 0.5; disc(c, p[0] + q * w * 0.85, p[1] + w * 0.35 * up, w * 0.62, rgb(n(mix(mix([74, 48, 158], [146, 108, 232], l), [214, 190, 255], q === 0 ? 0.42 : 0.10))), w * 0.30, Math.PI / 2 - q * 0.75); } }
        }
        for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.10; line(c, [[a * 0.2, 0], [a * 0.8, 0.18], [a * 1.5, 0.34 - Math.abs(a) * 0.3]], 0.010, rgb(n([84, 120, 104]))); }
      },
      foxglove(c, r, n, col) { const lean = (r() - 0.5) * 0.14, P = u => [lean * u * u, u * 0.98]; line(c, [P(0), P(0.4), P(0.75), P(1)], 0.020, rgb(n([58, 98, 64]))); for (let i = 0; i < 6; i++) fineLeaf(c, 0, 0.03 + i * 0.035, 0.10, i % 2 ? 0.45 : Math.PI - 0.45, n([44, 88, 58]));
        for (let i = 15; i >= 0; i--) { const u = 0.30 + 0.66 * i / 15, p = P(u), s = 0.066 * (1.18 - u * 0.86), q = i % 2 ? 1 : -1, t = mix(col, [255, 224, 246], r() * 0.3), x = p[0] + q * s * 0.75; poly(c, [[p[0], p[1] + s * 0.4], [x - s * 0.55, p[1] - s * 0.7], [x - s * 0.72, p[1] - s * 1.25], [x + s * 0.72, p[1] - s * 1.25], [x + s * 0.55, p[1] - s * 0.7]], rgb(n(t))); disc(c, x, p[1] - s * 1.25, s * 0.74, rgb(n(mix(t, [255, 236, 250], 0.42))), s * 0.32); disc(c, x, p[1] - s * 1.27, s * 0.46, rgb(n(mix(t, [90, 10, 70], 0.62))), s * 0.18); } },
      bluebell(c, r, n) { for (let k = 0; k < 3; k++) { const side = k % 2 ? 1 : -1, h = 0.72 + r() * 0.24, x0 = (k - 1) * 0.07, P = u => [x0 + side * 0.20 * u * u * u, h * (u - 0.14 * Math.pow(u, 5))], pts = []; for (let i = 0; i <= 10; i++) pts.push(P(i / 10)); line(c, pts, 0.015, rgb(n([58, 92, 84])));
        for (let i = 0; i < 8; i++) { const p = P(0.48 + 0.52 * i / 7), s = 0.050 * (1.15 - i * 0.055), x = p[0] + side * s * 0.9, y = p[1] - s * 0.4, t = mix([92, 86, 226], [156, 146, 255], r() * 0.7); line(c, [p, [x, y]], 0.008, rgb(n([80, 76, 160]))); poly(c, [[x - s * 0.34, y], [x + s * 0.34, y], [x + s * 0.50, y - s * 1.35], [x - s * 0.50, y - s * 1.35]], rgb(n(t))); for (const q of [-1, 0, 1]) disc(c, x + q * s * 0.52, y - s * 1.42, s * 0.30, rgb(n(mix(t, [214, 208, 255], 0.45))), s * 0.20, q * 0.6); line(c, [[x - s * 0.12, y - s * 0.1], [x - s * 0.18, y - s * 1.2]], 0.007, rgb(n(mix(t, [224, 220, 255], 0.5)), 0.7)); } }
        for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.14; line(c, [[a * 0.3, 0], [a * 0.9, 0.26], [a * 1.7, 0.44 - Math.abs(a) * 0.5]], 0.020, rgb(n([40, 84, 62]))); } },
      wisteria(c, r, n, col) { line(c, [[0, 1], [0, 0.1]], 0.012, rgb(n([60, 92, 60]))); for (let i = 0; i < 60; i++) { const u = Math.pow(i / 60, 0.8), w = 0.17 * (1 - u) + 0.03, x = (r() - 0.5) * 2 * w; disc(c, x, 0.97 - u * 0.92, 0.036 * (1.15 - u * 0.5), rgb(n(mix(mix(col, [60, 30, 130], 0.35 * u), [255, 244, 255], r() * 0.5))), 0.026, r() * 3); } },
      tulip(c, r, n, col, v) {
        for (let k = 0; k < 3; k++) { const x = (k - 1) * 0.15 + (r() - 0.5) * 0.06, h = 0.62 + r() * 0.22, s = 0.118 + r() * 0.03, a = (k - 1) * -0.16 + (r() - 0.5) * 0.2, t = mix(col, pick(r, [[255, 220, 200], [120, 0, 60], col]), 0.25);
          line(c, [[x * 0.4, 0], [x * 0.8, h * 0.5], [x, h]], 0.016, rgb(n([74, 118, 72]))); petal(c, x * 0.4, 0, Math.PI / 2 + (k - 1) * -0.45, 0.52, 0.050, 1, n([34, 76, 56]), n([86, 134, 92]));
          for (const [q, m] of [[-0.42, 0.35], [0.42, 0.35], [0, 0]]) petal(c, x + q * 0.12, h - 0.01, Math.PI / 2 + a - q * (v % 2 ? 1.1 : 0.55), s * 1.45, s * 0.46, 1, n(mix(t, [70, 0, 40], 0.45)), n(mix(t, m ? [60, 0, 40] : [255, 240, 220], m || 0.25))); } },
      delphinium(c, r, n, col, v) { const lean = (r() - 0.5) * 0.12; line(c, [[0, 0], [lean * 0.4, 0.5], [lean, 1]], 0.018, rgb(n([62, 104, 72]))); for (let i = 0; i < 7; i++) petal(c, 0, 0.02 + i * 0.03, i % 2 ? 0.7 : Math.PI - 0.7, 0.20, 0.035, 1, n([34, 76, 54]), n([74, 116, 76])); const m = 44 + v * 3; for (let i = m; i > 0; i--) { const u = i / m, y = 0.28 + 0.68 * u, w = 0.085 * (1.12 - u * 0.9), x = lean * y + (r() - 0.5) * 2 * w, s = 0.044 * (1.2 - u * 0.75), a0 = r() * 6, t = mix(col, [235, 220, 255], r() * 0.45); for (let j = 0; j < 5; j++) disc(c, x + Math.cos(a0 + j * 1.257) * s * 0.55, y + Math.sin(a0 + j * 1.257) * s * 0.55, s * 0.5, rgb(n(mix(t, [40, 10, 120], (j % 2) * 0.22)))); disc(c, x, y, s * 0.24, rgb(n(v % 2 ? [250, 248, 255] : [40, 24, 60]))); } },
      hollyhock(c, r, n, col) { const lean = (r() - 0.5) * 0.10; line(c, [[0, 0], [lean, 1]], 0.018, rgb(n([66, 106, 66]))); for (let i = 0; i < 9; i++) disc(c, (r() - 0.5) * 0.30, 0.03 + r() * 0.30, 0.075, rgb(n(mix([36, 80, 52], [76, 116, 70], r()))), 0.055, r() * 3); for (let i = 19; i > 0; i--) { const u = i / 19, y = 0.22 + 0.75 * u, s = (0.070 + r() * 0.012) * (1.15 - u * 0.85), x = lean * y + [-1, 0.9, 0][i % 3] * s * (0.7 + r() * 0.4), a0 = r() * 6, t = mix(col, [255, 240, 236], r() * 0.3); for (let j = 0; j < 5; j++) petal(c, x, y, a0 + j * 1.257, s, s * 0.52, 0, n(mix(t, [90, 0, 50], 0.55)), n(t)); disc(c, x, y, s * 0.16, rgb(n([255, 236, 150]))); } },
      iris(c, r, n, col) { for (let i = 0; i < 6; i++) petal(c, (i - 2.5) * 0.02, 0, Math.PI / 2 + (i - 2.5) * 0.13, 0.60 + r() * 0.2, 0.030, 1, n([34, 78, 66]), n([92, 138, 110])); for (const [x, h] of [[-0.05, 0.84], [0.12, 0.66]]) { line(c, [[0, 0], [x, h]], 0.015, rgb(n([74, 118, 84]))); for (const q of [-0.5, 0.5, 0]) petal(c, x, h - 0.02, Math.PI / 2 + q, 0.150, 0.034, 0, n(mix(col, [40, 0, 90], 0.3)), n(mix(col, [250, 236, 255], 0.45))); for (const q of [-1, 1, 0]) petal(c, x, h, -Math.PI / 2 + q * 1.0, 0.150, 0.036, 0, n(mix(col, [255, 206, 90], 0.6)), n(mix(col, [40, 0, 90], 0.35))); } },
      allium(c, r, n, col) { for (const [x, h, s] of [[-0.06, 0.82, 0.15], [0.12, 0.56, 0.11]]) { line(c, [[0, 0], [x * 0.7, h * 0.5], [x, h]], 0.013, rgb(n([88, 128, 84]))); disc(c, x, h, s * 0.8, rgb(n(mix(col, [30, 0, 70], 0.55)))); for (let i = 0; i < 90; i++) { const a = r() * TAU, d = Math.sqrt(r()), px = x + Math.cos(a) * d * s, py = h + Math.sin(a) * d * s; disc(c, px, py, 0.013, rgb(n(mix(mix(col, [40, 0, 90], 0.3), [255, 226, 255], r() * (0.35 + 0.4 * Math.sin(a) * d))))); } } },
      fern(c, r, n) { for (let k = 0; k < 6; k++) { const a = (k - 2.5) * 0.36 + (r() - 0.5) * 0.12, P = u => [Math.sin(a) * u * 0.62, u * (0.95 - 0.30 * Math.abs(a)) - 0.22 * Math.abs(a) * u * u]; for (let i = 1; i < 13; i++) { const u = i / 13, p = P(u), w = 0.13 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.16)); for (const q of [-1, 1]) line(c, [p, [p[0] + q * w * Math.cos(a), p[1] + w * 0.35 - q * w * Math.sin(a)]], 0.019, rgb(n(mix([34, 82, 56], [100, 146, 84], r() * 0.8)))); } } },
      grass(c, r, n) { for (let i = 0; i < 13; i++) { const a = (i - 6) / 6, h = 0.62 + r() * 0.36; line(c, [[a * 0.06, 0], [a * 0.14, h * 0.55], [a * 0.36, h * (1 - Math.abs(a) * 0.22)]], 0.016, rgb(n(mix([40, 84, 58], [92, 132, 84], r())))); } }
    };
    const tall = new Set(['lavender', 'foxglove', 'bluebell', 'grass', 'tulip', 'delphinium', 'hollyhock', 'iris', 'allium', 'fern', 'wisteria']), still = new Set(['hydrangea', 'leaves', 'broad', 'blossom']);
    // stamp(kind, x, y, size, light 0..1, colour): size is a radius, or a height for the tall ones.
    return (c, r, kind, x, y, size, light, col = [255, 255, 255], turn = null) => {
      const lv = Math.max(0, Math.min(4, Math.round(light * 4 + (r() - 0.5) * 0.7))), v = Math.floor(r() * V), key = kind + col + lv + v, up = tall.has(kind);
      let m = made[key];
      if (!m) {
        m = made[key] = document.createElement('canvas'); m.width = S * 2.3; m.height = S * (up ? 3.4 : 2.3);
        const q = m.getContext('2d'), k = up ? S * 3.2 : S; q.setTransform(k, 0, 0, -k, m.width / 2, up ? m.height - 2 : m.height / 2);
        let s = 977 + v * 131 + kind.length * 17; const rr = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; paint[kind](q, rr, a => night(a, LEVELS[lv]), col, v);
      }
      c.save(); c.translate(x, y); size *= 0.86 + r() * 0.30;
      if (up) { c.rotate((r() - 0.5) * 0.16); c.scale(r() < 0.5 ? -1 : 1, 1); }
      else { if (!still.has(kind)) { const a = r() * TAU; c.rotate(a); c.scale(1, 0.62 + 0.38 * Math.sqrt(r())); c.rotate(-a); } c.rotate(turn ?? r() * TAU); }      // faces turned every way
      if (up) { const k = size / (S * 3.2); c.scale(k, -k); c.drawImage(m, -m.width / 2, -(m.height - 2)); } else { const k = size / S; c.scale(k, -k); c.drawImage(m, -m.width / 2, -m.height / 2); }
      c.restore();
    };
  }
  const PINKS = [[240, 92, 176], [250, 132, 196], [206, 52, 146], [255, 166, 212]], HYD = [[134, 92, 226], [92, 108, 236], [198, 86, 200], [112, 78, 206]], BEDROSE = [[236, 116, 142], [206, 48, 84], [250, 206, 112], [250, 218, 204], [244, 160, 178]];
  // Every flower with the colours it comes in, how big or tall it grows, and where in a bed it belongs.
  const KINDS = {
    foxglove: ['tall', 1.05, 1.40, [[214, 92, 186], [236, 150, 214], [246, 226, 246], [250, 196, 170]]], delphinium: ['tall', 0.95, 1.35, [[70, 92, 232], [128, 108, 240], [120, 176, 255], [214, 196, 255]]], hollyhock: ['tall', 1.00, 1.35, [[236, 110, 150], [150, 30, 80], [255, 206, 176], [250, 236, 240]]],
    lavender: ['tall', 0.62, 0.90, [[255, 255, 255]]], allium: ['tall', 0.80, 1.10, [[176, 92, 220], [220, 130, 216], [236, 226, 255]]], iris: ['tall', 0.66, 0.90, [[108, 78, 224], [240, 214, 120], [206, 160, 246], [92, 130, 240]]], bluebell: ['tall', 0.55, 0.78, [[255, 255, 255]]],
    rose: ['mid', 0.075, 0.120, [[236, 116, 142], [206, 48, 84], [250, 206, 112], [250, 226, 216], [250, 150, 110], [214, 130, 210]]], peony: ['mid', 0.110, 0.160, [[250, 170, 200], [226, 84, 140], [255, 232, 232], [180, 40, 90]]], dahlia: ['mid', 0.085, 0.140, [[232, 74, 70], [250, 150, 60], [180, 60, 160], [252, 212, 120], [250, 170, 190]]],
    hydrangea: ['mid', 0.120, 0.180, [[134, 92, 226], [92, 118, 240], [206, 96, 200], [226, 226, 250], [120, 190, 236]]], lily: ['mid', 0.110, 0.155, [[240, 110, 160], [255, 246, 244], [250, 160, 70]]], phlox: ['mid', 0.095, 0.140, [[236, 96, 180], [250, 244, 255], [170, 120, 240], [255, 140, 130]]],
    tulip: ['mid', 0.48, 0.66, [[232, 60, 80], [250, 190, 70], [246, 150, 200], [150, 60, 170], [255, 236, 220]]], cosmos: ['mid', 0.070, 0.100, [[240, 120, 190], [255, 236, 248], [200, 40, 120]]],
    anemone: ['low', 0.055, 0.085, [[92, 90, 236], [230, 50, 80], [250, 246, 255], [190, 90, 220]]], forget: ['low', 0.090, 0.130, [[255, 255, 255]]], daisy: ['low', 0.050, 0.080, [[248, 246, 255], [255, 226, 140], [255, 190, 210]]], marigold: ['low', 0.050, 0.080, [[255, 148, 44], [255, 196, 66], [226, 80, 40]]], pansy: ['low', 0.05, 0.075, [[120, 70, 210], [250, 200, 80], [240, 236, 255]]]
  };
  const BY = where => Object.keys(KINDS).filter(k => KINDS[k][0] === where);
  const garden = {
    label: 'garden', tilt: 0.33, upright: 1, water: 0, lit: 1.35, stars: 1, low: [0.026, 0.028, 0.088], top: [0.006, 0.008, 0.032], haze: [0.020, 0.011, 0.042], ground: [0.012, 0.022, 0.034],
    layers: ['heavens', 'far', 'mid', 'near'], behind: 1, away: 28, raise: 9, slides: [0, 0.012, 0.045, 0.10], frontSlide: 0.15,
    // where the light falls, by layer: x, y, reach, strength
    glows: { mid: [[0, 0.12, 0.24, 0.70], [0.40, 0.09, 0.13, 0.8], [-0.17, 0.03, 0.10, 0.65], [0.04, 0.03, 0.10, 0.6], [-0.62, 0.20, 0.13, 0.4], [0.98, 0.20, 0.13, 0.4], [-0.75, 0.10, 0.17, 0.6], [0.86, 0.08, 0.17, 0.6], [-1.15, 0.08, 0.18, 0.5], [1.2, 0.08, 0.18, 0.5]], near: [[-0.28, -0.06, 0.20, 0.80], [0.08, -0.05, 0.20, 0.72], [-0.82, -0.02, 0.20, 0.7], [0.85, -0.02, 0.20, 0.7], [0, 0.02, 0.20, 0.5]], front: [[-0.42, -0.10, 0.26, 0.62], [0.44, -0.10, 0.26, 0.62], [-0.95, -0.02, 0.34, 0.42], [0.95, -0.02, 0.34, 0.42]] },
    light(layer, x, y) { let l = 0.17; for (const [gx, gy, d, a] of this.glows[layer]) l += a * Math.exp(-((x - gx) ** 2 + (y - gy) ** 2) / (d * d)); return Math.min(1, l); },
    pathX: Z => 0.95 * Math.sin((Z - 11) * 0.42) * Math.min(1, Math.max(0, 11 - Z) / 2.2) + (Z > 21 ? 0.9 * (1 - Math.cos((Z - 21) * 0.30)) : 0),
    // Plants for the beds beside the path (far to near), and for the island beds round to the sides.
    planting(r, z0, z1) {
      const out = [];
      for (let i = 0; i < 1500; i++) { const Z = 3.0 + 8.2 * r(), side = r() < 0.5 ? -1 : 1, u = r(), X = this.pathX(Z) + side * (1.08 + 1.75 * u); if (Z >= z0 && Z < z1 && r() < 0.52) out.push([X, Z, u, side]); }
      for (const [az, D, a, b] of [[-0.80, 6.6, 2.0, 0.9], [0.84, 6.4, 2.0, 0.9], [-1.22, 6.8, 1.8, 1.1], [1.24, 6.8, 1.8, 1.1], [-0.52, 9.6, 1.9, 0.7], [0.58, 9.0, 1.4, 0.7]]) for (let i = 0; i < 95; i++) { const t = r() * TAU, d = Math.sqrt(r()), p = Math.cos(t) * d * a, q = Math.sin(t) * d * b, X = Math.sin(az) * (D + q) + Math.cos(az) * p, Z = Math.cos(az) * (D + q) - Math.sin(az) * p, D2 = Math.hypot(X, Z); if (Z > 0.4 && D2 >= z0 && D2 < z1) out.push([X, Z, 0.5 + q / b * 0.5, 1]); }
      return out.sort((a, b) => Math.hypot(b[0], b[1]) - Math.hypot(a[0], a[1]));
    },
    // Which flower grows here: small drifts of one kind, broken up by strays, and neighbours are never forced to match in colour.
    pickKind(r, where, a, b) { const L0 = BY(where), h = Math.abs(Math.sin(Math.floor(a) * 127.1 + Math.floor(b) * 311.7 + where.length * 9) * 43758.5) % 1; return r() < 0.42 ? pick(r, L0) : L0[Math.floor(h * L0.length)]; },
    *plant(c, r, put, layer, list) {
      const G = (kind, q, k, l, f = 1) => { const [, a, b, cols] = KINDS[kind]; put(c, r, kind, q[0], q[1], (a + (b - a) * r()) * k * f, l, pick(r, cols), kind === 'hydrangea' ? (r() - 0.5) * 0.6 : null); };
      for (const [X, Z, u] of list) {
        const D = Math.hypot(X, Z), p = spot(X, 0, Z), k = 1 / D, l = this.light(layer, p[0], p[1] + 0.03), at = (dx, h) => spot(X + dx, h, Z), house = Math.abs(Math.atan2(X, Z) - 0.40) < 0.13; yield;
        disc(c, p[0], p[1], 0.26 * k, rgb([3, 6, 18], 0.5), 0.07 * k);
        for (let i = 0; i < 3; i++) { const q = at((r() - 0.5) * 0.34, 0.06 + r() * (0.12 + 0.20 * u)); put(c, r, r() < 0.82 ? 'leaves' : 'broad', q[0], q[1], (0.13 + r() * 0.10) * k, l * 0.72); }
        if (r() < 0.16) put(c, r, r() < 0.6 ? 'fern' : 'grass', p[0], p[1], (0.35 + r() * 0.25) * k, l * 0.8);
        if (u > 0.62) { const kind = this.pickKind(r, 'tall', X / 0.7, Z / 0.9), low = kind === 'lavender' || kind === 'bluebell'; for (let i = 0; i < (low ? 2 : 1); i++) G(kind, at((r() - 0.5) * 0.3, 0.02), k, l, (house ? 0.42 : 0.82 + r() * 0.3) * Math.min(1, 0.42 + D * 0.09)); if (r() < 0.5) G(this.pickKind(r, 'mid', X, Z), at((r() - 0.5) * 0.4, 0.22 + r() * 0.2), k, l * 0.9, 0.85); }
        else if (u > 0.26) for (let i = 0; i < 3; i++) { const kind = this.pickKind(r, 'mid', X / 0.55, Z / 0.55), dx = (r() - 0.5) * 0.44; if (kind === 'tulip') { G(kind, at(dx, 0.02), k, l); continue; } const q = at(dx, 0.20 + r() * 0.34); if (kind === 'cosmos' || kind === 'lily') line(c, [at(dx * 0.6, 0), q], 0.012 * k, rgb(night([60, 104, 66], l * 0.8))); G(kind, q, k, l); }
        else for (let i = 0; i < 7; i++) G(this.pickKind(r, r() < 0.86 ? 'low' : 'mid', X / 0.4, Z / 0.4), at((r() - 0.5) * 0.50, 0.08 + r() * 0.18), k, l + 0.08, 1.12);
      }
    },
    // A tree as a cloud of leaf clumps, moonlit from the upper right.
    tree(c, r, x, y, h, col, lift) {
      line(c, [[x, y - h * 0.02], [x + h * 0.01, y + h * 0.28], [x - h * 0.02, y + h * 0.55]], h * 0.055, rgb(mix(col, [0, 0, 8], 0.5)));
      const lobes = []; for (let i = 0; i < 9; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.25; lobes.push([Math.cos(a) * d * 1.15, 0.62 + Math.sin(a) * d, 0.13 + r() * 0.07]); }
      for (const [lx, ly, s] of lobes.sort((a, b) => a[1] - b[1])) for (let i = 0; i < 26; i++) { const a = r() * TAU, d = Math.sqrt(r()) * s, px = lx + Math.cos(a) * d, py = ly + Math.sin(a) * d * 0.9, l = Math.max(0, 0.45 + (Math.cos(a) * 0.3 + Math.sin(a) * 0.7) * d / s * 0.6 + (ly - 0.6) * 0.8); disc(c, x + px * h, y + py * h, h * (0.022 + r() * 0.022), rgb(mix(mix(col, [0, 0, 10], 0.5), lift, l * 0.62)), h * (0.016 + r() * 0.014), r() * 3); }
    },
    // Stars of every size, thicker along a faint band of the Milky Way.
    BRIGHT: [[-1.30, 0.62], [-1.05, 0.80], [-0.82, 0.56], [-0.70, 0.90], [-0.64, 0.50], [-0.36, 0.82], [-0.10, 0.74], [-0.02, 0.50], [0.09, 0.86], [0.16, 0.62], [0.27, 0.48], [0.33, 0.78], [0.46, 0.60], [0.58, 0.84], [0.66, 0.50], [0.80, 0.70], [0.98, 0.88], [1.10, 0.58], [1.34, 0.74], [-0.30, 0.50]],
    starfield(c, r, M) {
      const clear = (x, y) => Math.hypot(x - M[0], y - M[1]) > 0.075, band = x => 0.66 + 0.24 * x, tints = [[255, 255, 255], [206, 220, 255], [255, 236, 206], [226, 214, 255]];
      for (let i = 0; i < 46; i++) { const x = (r() * 2 - 1) * L, y = band(x) + (r() - 0.5) * 0.12; c.save(); c.translate(x, y); c.rotate(0.24); c.scale(1, 0.42); glow(c, 0, 0, 0.12 + r() * 0.16, pick(r, [[120, 128, 226], [156, 120, 214], [110, 150, 226]]), 0.050); c.restore(); }
      for (let i = 0; i < 2600; i++) { const x = (r() * 2 - 1) * L, y = i % 5 < 2 ? band(x) + (r() + r() + r() - 1.5) * 0.16 : 0.18 + r() * 0.94, m = Math.pow(r(), 7); if (clear(x, y)) disc(c, x, y, 0.00062 + m * 0.0013, rgb(pick(r, tints), 0.30 + 0.45 * r() + 0.25 * m)); }
      for (const [x, y] of this.BRIGHT) { glow(c, x, y, 0.016, [190, 206, 255], 0.55); disc(c, x, y, 0.0021, rgb([255, 255, 255])); for (const a of [0, Math.PI / 2]) line(c, [[x - Math.cos(a) * 0.0065, y - Math.sin(a) * 0.0065], [x + Math.cos(a) * 0.0065, y + Math.sin(a) * 0.0065]], 0.0005, rgb([226, 234, 255], 0.7)); }
    },
    // A wooden post for the string lights, wound with ivy and flowers.
    POLES: [[-1.20, 0.30], [-0.62, 0.33], [0.98, 0.32], [1.56, 0.30]],
    *poles(c, r, put) {
      for (const [x, top] of this.POLES) {
        const base = 0.0, w = 0.0072, H = top + 0.012, wood = [124, 84, 62];
        poly(c, [[x - w, base], [x + w, base], [x + w * 0.86, H], [x - w * 0.86, H]], rgb(night(wood, 0.62))); poly(c, [[x + w * 0.15, base], [x + w, base], [x + w * 0.86, H], [x + w * 0.15, H]], rgb(night(mix(wood, [20, 10, 30], 0.5), 0.5)));
        for (let i = 0; i < 9; i++) line(c, [[x - w * 0.7 + r() * w * 1.4, base + r() * 0.1], [x - w * 0.6 + r() * w * 1.2, H * (0.5 + r() * 0.5)]], 0.0005, rgb([30, 18, 34], 0.55));
        poly(c, [[x - w * 1.5, H], [x + w * 1.5, H], [x + w * 0.9, H + 0.008], [x - w * 0.9, H + 0.008]], rgb(night(mix(wood, [255, 210, 160], 0.2), 0.7))); disc(c, x, H + 0.013, 0.0066, rgb(night(wood, 0.75)));
        const twist = (u, o) => { const a = u * 21 + o; return [x + Math.cos(a) * w * 1.5, base + (H - base) * u, Math.sin(a)]; };
        for (const o of [0, Math.PI]) for (const front of [1]) { let run = []; for (let i = 0; i <= 160; i++) { const p = twist(i / 160, o); if (p[2] > -0.1) run.push(p); else { if (run.length > 1) line(c, run, 0.0022, rgb([34, 52, 38])); run = []; } } if (run.length > 1) line(c, run, 0.0022, rgb([34, 52, 38])); }
        for (let i = 0; i < 150; i++) { if (i % 15 === 0) yield; const u = Math.pow(r(), 0.9), p = twist(u, i % 2 ? 0 : Math.PI), full = 1 + 1.1 * Math.pow(Math.abs(u - 0.45) * 1.8, 2); put(c, r, r() < 0.85 ? 'leaves' : 'broad', p[0] + (r() - 0.5) * 0.010 * full, p[1] + (r() - 0.5) * 0.010, 0.0085 + r() * 0.0065, 0.30 + 0.35 * u + 0.15 * r()); }
        for (let i = 0; i < 62; i++) { if (i % 8 === 0) yield; const u = i < 22 ? 0.88 + r() * 0.14 : r(), p = twist(u, i % 2 ? 0 : Math.PI), f = u > 0.86 ? 2.6 : 1.2; this.climb(c, r, put, [p[0] + (r() - 0.5) * 0.013 * f, p[1] + (r() - 0.5) * 0.010 * f], 0.0068 + r() * 0.0062, 0.50 + 0.4 * r()); }
        for (let i = 0; i < 5; i++) { const h = 0.024 + r() * 0.026; put(c, r, 'wisteria', x + (r() - 0.5) * 0.034, top - 0.006 - h - r() * 0.012, h, 0.7, pick(r, [[176, 140, 250], [240, 232, 255], [226, 170, 240]])); }
      }
    },
    // A small stone path light: a bowl, four slats and a domed cap, glowing through the gaps. (x, y) is its foot, h its height.
    stone(c, r, x, y, h) {
      const grey = (l, w = 0) => rgb(mix(mix([30, 32, 52], [176, 174, 184], l), [255, 176, 92], w)), slab = (v0, v1, a, b, l) => { const g = c.createLinearGradient(x - a * h, 0, x + a * h, 0); g.addColorStop(0, grey(l * 0.62)); g.addColorStop(0.35, grey(l, 0.10)); g.addColorStop(1, grey(l * 0.42)); poly(c, [[x - a * h, y + v0 * h], [x + a * h, y + v0 * h], [x + b * h, y + v1 * h], [x - b * h, y + v1 * h]], g); line(c, [[x - b * h * 0.98, y + v1 * h], [x + b * h * 0.98, y + v1 * h]], h * 0.010, grey(l * 1.1, 0.12)); };
      c.save(); c.translate(x, y); c.scale(1, 0.30); glow(c, 0, 0, h * 2.1, [255, 168, 78], 0.50); c.restore(); glow(c, x, y + h * 0.55, h * 1.5, [255, 160, 70], 0.34); disc(c, x, y + h * 0.02, h * 0.40, rgb([4, 4, 12], 0.6), h * 0.07);
      c.fillStyle = fade(c, y + h * 0.9, y + h * 0.25, rgb([255, 196, 96]), rgb([206, 84, 30])); c.fillRect(x - h * 0.27, y + h * 0.24, h * 0.54, h * 0.64); glow(c, x, y + h * 0.66, h * 0.26, [255, 246, 200], 0.95);
      for (const q of [-1, 1]) { c.fillStyle = grey(0.20, 0.10); c.fillRect(x + q * h * 0.225 - h * 0.05, y + h * 0.24, h * 0.10, h * 0.64); }
      slab(0.33, 0.40, 0.385, 0.380, 0.66); slab(0.46, 0.535, 0.385, 0.375, 0.70); slab(0.60, 0.67, 0.370, 0.355, 0.74); slab(0.735, 0.80, 0.340, 0.320, 0.80);
      const cap = (pts, l0, l1) => { c.beginPath(); c.moveTo(...pts[0]); c.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); c.closePath(); const g = c.createLinearGradient(x - h * 0.3, y + h, x + h * 0.35, y); g.addColorStop(0, grey(l0, 0.06)); g.addColorStop(1, grey(l1)); c.fillStyle = g; c.fill(); };
      cap([[x - h * 0.295, y + h * 0.86], [x - h * 0.20, y + h * 1.05], [x + h * 0.20, y + h * 1.05], [x + h * 0.295, y + h * 0.86]], 0.95, 0.55); cap([[x - h * 0.375, y + h * 0.27], [x - h * 0.30, y - h * 0.10], [x + h * 0.30, y - h * 0.10], [x + h * 0.375, y + h * 0.27]], 0.72, 0.36);
    },
    // Where they stand: X, Z, height, lift, and whether they are tucked into the flowers so that only the top shows.
    LAMPS: { near: [[-1.55, 5.15, 0.25, 0, 0], [0.42, 5.55, 0.24, 0, 1], [-1.62, 6.3, 0.23, 0.10, 1], [-4.2, 3.9, 0.25, 0.42, 1], [4.5, 3.7, 0.25, 0.42, 1], [-5.5, 1.9, 0.25, 0.42, 1], [5.6, 1.8, 0.25, 0.42, 1]], mid: [[0.18, 7.1, 0.24, 0, 0], [-1.66, 8.3, 0.24, 0, 0], [0.42, 9.2, 0.24, 0.05, 1], [-1.40, 10.3, 0.24, 0, 1], [0.95, 10.5, 0.24, 0, 0]] },
    lamps(c, r, where, put) {
      for (const [X, Z, h, lift, tucked] of this.LAMPS[where]) {
        const p = spot(X, lift, Z), k = 1 / Math.hypot(X, Z), l = 0.62; this.stone(c, r, p[0], p[1], h * k); if (!tucked) { for (let i = 0; i < 5; i++) put(c, r, 'grass', p[0] + (r() - 0.5) * 0.36 * k, p[1] - 0.03 * k, (0.08 + r() * 0.05) * k, l); continue; }
        for (let i = 0; i < 16; i++) put(c, r, 'leaves', p[0] + (r() - 0.5) * 0.42 * k, p[1] + (r() * 0.17 - 0.09) * k, (0.09 + r() * 0.05) * k, l * (0.6 + 0.5 * r()));
        for (let i = 0; i < 8; i++) { const kind = pick(r, ['forget', 'daisy', 'rose', 'anemone', 'pansy', 'phlox']), K = KINDS[kind]; put(c, r, kind, p[0] + (r() - 0.5) * 0.46 * k, p[1] + (r() * 0.17 - 0.07) * k, Math.min(0.085, K[1]) * k, l + 0.2 * r(), pick(r, K[3])); }
      }
    },
    *heavens(c, r) {
      const M = [-0.50, 0.60];                   // the moon, with soft seas and a halo
      glow(c, M[0], M[1], 0.34, [150, 164, 240], 0.13); glow(c, M[0], M[1], 0.12, [206, 214, 255], 0.38);
      c.save(); c.transform((1 + Math.cos(M[0]) ** 2) / 2, -M[1] * Math.sin(M[0]) * Math.cos(M[0]) * 0.55, 0, (1 + Math.cos(M[0])) / 2, M[0], M[1]); c.translate(-M[0], -M[1]);      // drawn so it looks round enough from every side
      { const g = c.createRadialGradient(M[0] + 0.010, M[1] + 0.012, 0.004, M[0], M[1], 0.037); g.addColorStop(0, rgb([255, 252, 240])); g.addColorStop(0.75, rgb([232, 232, 240])); g.addColorStop(1, rgb([186, 192, 226])); disc(c, M[0], M[1], 0.036, g); for (const [x, y, s] of [[-0.012, 0.010, 0.010], [0.006, 0.014, 0.006], [0.004, -0.010, 0.012], [-0.017, -0.010, 0.006], [0.018, 0.000, 0.005]]) disc(c, M[0] + x, M[1] + y, s, rgb([196, 200, 224], 0.55), s * 0.85); }
      c.restore();
      for (let i = 0; i < 20; i++) { const x = (r() * 2 - 1) * L, y = 0.28 + r() * 0.36, w = 0.18 + r() * 0.24; c.save(); c.translate(x, y); c.scale(1, 0.22 + r() * 0.12); glow(c, 0, 0, w, [66, 74, 150], 0.045); c.restore(); }
      this.starfield(c, r, M);
    },
    *far(c, r) {
      const hill = terrain(r, 0.150, 0.022, 0.5); land(c, hill, fade(c, 0.19, 0.05, rgb([26, 30, 76]), rgb([38, 36, 90])));
      for (let x = -L; x < L; x += 0.030 + r() * 0.03) this.tree(c, r, x, 0.105, 0.10 + r() * 0.07 + 0.03 * Math.min(1, Math.abs(x)), [22, 28, 66], [60, 70, 136]);
      c.fillStyle = fade(c, 0.24, 0.08, rgb([84, 74, 160], 0), rgb([84, 74, 160], 0.22)); c.fillRect(-L, 0.05, 2 * L, 0.19);
      for (let x = -L; x < L; x += 0.055 + r() * 0.06) { if (Math.abs(x) < 0.10) continue; const h = 0.15 + r() * 0.10 + 0.05 * Math.min(1, Math.abs(x)); if (r() < 0.22) pine(c, r, x, 0.085, h * 1.15, [13, 20, 46]); else this.tree(c, r, x, 0.085, h, [13, 21, 46], [42, 62, 104]); }
      c.fillStyle = rgb([9, 16, 34]); c.fillRect(-L, BOTTOM, 2 * L, 0.10 - BOTTOM);
    },
    *mid(c, r) {
      const put = this.put = this.put || florist(), lit = (x, y) => this.light('mid', x, y);
      // clipped hedge along the back, then the lawn
      for (let i = 0; i < 2600; i++) { const x = (r() * 2 - 1) * L, y = 0.050 + r() * 0.062 + 0.008 * Math.sin(x * 9); disc(c, x, y, 0.007 + r() * 0.005, rgb(mix(mix([8, 18, 32], [26, 52, 58], (y - 0.05) * 11 * r()), [92, 96, 74], Math.max(0, lit(x, y) - 0.25) * 0.5)), 0.005, r() * 3); }
      c.fillStyle = fade(c, 0.06, -0.40, rgb([17, 34, 48]), rgb([7, 15, 26])); c.fillRect(-L, BOTTOM, 2 * L, 0.062 - BOTTOM);
      yield; for (let i = 0; i < 5200; i++) { if (i % 800 === 0) yield; const x = (r() * 2 - 1) * L, y = 0.058 - Math.pow(r(), 1.5) * 0.44, s = 0.004 + (0.06 - y) * 0.055; line(c, [[x, y], [x + (r() - 0.5) * s * 0.7, y + s]], 0.0010 + (0.06 - y) * 0.004, rgb(night(mix([44, 92, 66], [84, 128, 80], r()), lit(x, y) * 0.75), 0.75)); }
      for (const [x, y, d, a] of this.glows.mid) { c.save(); c.translate(x, y - 0.06); c.scale(1, 0.30); glow(c, 0, 0, d * 1.4, [255, 178, 96], a * 0.20); c.restore(); }
      this.path(c, r, lit);
      // border flowers in front of the hedge
      const border = []; for (let i = 0; i < 230; i++) { const az = (r() * 2 - 1) * 1.45, D = 12.4 + r() * 2.0; if (Math.abs(az) > 0.20 && Math.abs(az - 0.40) > 0.13) border.push([Math.sin(az) * D, Math.cos(az) * D, r()]); }
      yield* this.plant(c, r, put, 'mid', border.sort((a, b) => Math.hypot(b[0], b[1]) - Math.hypot(a[0], a[1])));
      this.house(c, r); yield* this.tunnel(c, r, put); yield* this.poles(c, r, put);
      // lanterns on posts
      yield* this.plant(c, r, put, 'mid', this.planting(r, 6.6, 99)); this.lamps(c, r, 'mid', put);
      for (const s of this.strings()) line(c, s, 0.0013, rgb([14, 14, 30]));
      for (const b of this.bulbs()) { glow(c, b[0], b[1], 0.026, [255, 186, 100], 0.42); disc(c, b[0], b[1], 0.0034, rgb([255, 232, 178])); }
    },
    // Irregular flagstones that wind towards the tunnel and on through it.
    path(c, r, lit, end = 20) {
      const G = (X, Z) => spot(X, 0, Z), edge = []; for (let Z = 2.0; Z <= end; Z *= 1.06) edge.push(Z);
      poly(c, [...edge.map(Z => G(this.pathX(Z) - 1.02, Z)), ...edge.slice().reverse().map(Z => G(this.pathX(Z) + 1.02, Z))], rgb([10, 15, 28]));
      for (let Z = end - 0.5, row = 0; Z > 2.0; row++) {
        const deep = 0.42 + r() * 0.16, n = 3 + (row % 2), cuts = [-0.98]; for (let i = 1; i < n; i++) cuts.push(-0.98 + 1.96 * (i + (r() - 0.5) * 0.42) / n); cuts.push(0.98);
        for (let i = 0; i < n; i++) {
          const x0 = cuts[i] + 0.035, x1 = cuts[i + 1] - 0.035, z0 = Z - deep + 0.04, z1 = Z - 0.03, j = () => (r() - 0.5) * 0.085, pts = [[x0 + 0.05, z0], [(x0 + x1) / 2 + j(), z0 - 0.02 + j() * 0.4], [x1 - 0.06, z0 + 0.01], [x1, z0 + 0.09], [x1 + j() * 0.4, z1 - 0.08], [x1 - 0.07, z1], [(x0 + x1) / 2 + j(), z1 + 0.01], [x0 + 0.05, z1], [x0, z1 - 0.09], [x0 + j() * 0.4, z0 + 0.09]].map(([x, z]) => G(this.pathX(z) + x, z));
          const mid = pts[1], l = Math.min(1, lit(mid[0], mid[1]) * 0.95 + 0.10), base = night(mix([148, 146, 172], [186, 172, 164], r()), l * (0.72 + r() * 0.22));
          poly(c, pts, rgb(base)); line(c, pts.slice(5, 8), 0.0011, rgb(mix(base, [255, 236, 214], 0.22), 0.8)); line(c, pts.slice(0, 3), 0.0013, rgb(mix(base, [0, 0, 12], 0.55), 0.8));
          for (let q = 0; q < 5; q++) { const a = r(), b = r(), p = G(this.pathX(z0) + x0 + (x1 - x0) * (0.12 + 0.76 * a), z0 + (z1 - z0) * (0.15 + 0.7 * b)); disc(c, p[0], p[1], 0.02 / Z + 0.0006, rgb(mix(base, r() < 0.5 ? [0, 0, 16] : [230, 220, 230], 0.22), 0.5), 0.008 / Z + 0.0004); }
        }
        Z -= deep;
      }
      for (let i = 0; i < 90; i++) { const Z = 3 + r() * 9, p = G(this.pathX(Z) + (r() - 0.5) * 1.9, Z); disc(c, p[0], p[1], 0.030 / Z, rgb(night(pick(r, PINKS), lit(p[0], p[1]))), 0.013 / Z, r() * 3); }      // fallen petals
    },
    // Five hoops of blossom, one behind another, with warm light and the bench inside.
    *tunnel(c, r, put) {
      const W = 1.62, H = 1.75, hoop = (Z, k, a) => { const w = W * k, t = a * 2 - 1, up = H + w * 0.98, leg = 0.30; return a < leg ? spot(-w, H * a / leg, Z) : a > 1 - leg ? spot(w, H * (1 - a) / leg, Z) : (() => { const q = Math.PI * (1 - (a - leg) / (1 - 2 * leg)); return spot(w * Math.cos(q), H + (up - H) * Math.sin(q), Z); })(); };
      const ribs = [20, 18, 16.2, 14.6, 13.2, 12.0, 11.0], inner = []; for (let i = 0; i <= 40; i++) inner.push(hoop(11.0, 1.0, i / 40));
      c.save(); c.beginPath(); inner.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.clip();
      // through it you see the night sky, far trees, and the path winding on between more flowers
      c.fillStyle = fade(c, 0.34, 0.07, rgb([4, 5, 18]), rgb([24, 24, 62])); c.fillRect(-0.2, 0.05, 0.4, 0.4);
      for (let x = -0.13; x < 0.13; x += 0.016 + r() * 0.012) this.tree(c, r, x, 0.075, 0.055 + r() * 0.045, [16, 26, 54], [58, 80, 128]);
      c.fillStyle = fade(c, 0.085, -0.02, rgb([24, 50, 58]), rgb([14, 28, 42])); c.fillRect(-0.2, -0.05, 0.4, 0.135);
      this.path(c, r, () => 0.50, 33);
      { const far = []; for (let i = 0; i < 330; i++) { const Z = r() < 0.30 ? 11.6 + 8 * r() : 20.4 + 12 * r(), side = r() < 0.5 ? -1 : 1, open = Z > 20.4, u = open ? r() : r() * 0.25; far.push([this.pathX(Z) + side * (open ? 1.05 + 2.2 * u : 1.0 + 0.45 * u * 4), Z, u]); } yield* this.plant(c, r, put, 'mid', far.sort((a, b) => b[1] - a[1])); }
      for (const Z of ribs.slice(0, 6)) {
        const near = (20 - Z) / 9, l0 = 0.40 + 0.26 * near;
        yield; for (let i = 0; i < 300; i++) { if (i % 40 === 0) yield; const a = r(), p = hoop(Z, 1.02 + r() * 0.16 - (r() < 0.2 ? 0.10 * r() : 0), a); put(c, r, 'leaves', p[0], p[1], 0.24 / Z, l0 * 0.55); }
        for (let i = 0; i < 95; i++) { if (i % 12 === 0) yield; const a = r(), p = hoop(Z, 0.98 + r() * 0.16 - (r() < 0.25 ? 0.13 * r() : 0), a); this.climb(c, r, put, p, (0.14 + r() * 0.07) / Z, l0 + r() * 0.24); }
        for (const s of [-1, 1]) line(c, Array.from({ length: 13 }, (_, i) => hoop(Z, 0.985, s < 0 ? i / 24 : 1 - i / 24)), 0.034 / Z, rgb(mix([54, 38, 44], [170, 112, 74], 0.20)));
      }
      c.restore();
      // the front: a deep mound of leaves and flowers, thicker over the shoulders
      const puff = (a, k) => hoop(11.0, 1.0 + k, a), thick = a => 0.18 + 0.34 * Math.sin(Math.PI * a) + 0.05 * Math.sin(a * 23) + 0.04 * Math.sin(a * 41 + 1);
      for (let i = 0; i < 1500; i++) { if (i % 60 === 0) yield; const a = r(), k = r() * thick(a) - 0.02, p = puff(a, k), l = this.light('mid', p[0], p[1]); put(c, r, 'leaves', p[0], p[1], 0.022 + r() * 0.008, Math.max(0.10, 0.62 * l * (1 - k * 0.5) + 0.10 * k)); }
      for (let i = 0; i < 780; i++) { if (i % 20 === 0) yield; const a = r(), bunch = Math.sin(a * 37) + Math.sin(a * 61 + 2) + Math.sin(a * 17 + r()), k = Math.pow(r(), 0.85) * (thick(a) + 0.03) - 0.04; if (bunch < -0.5 && r() < 0.75) continue; const p = puff(a, k), l = this.light('mid', p[0], p[1]); this.climb(c, r, put, p, 0.009 + r() * 0.011, 0.34 + 0.72 * l * (1 - k * 0.45)); }
      for (let i = 0; i < 54; i++) { yield; const a = 0.17 + 0.66 * r(), p = puff(a, 0.01 + r() * 0.05), h = 0.030 + r() * 0.034; put(c, r, 'wisteria', p[0], p[1] - h, h, 0.55 + r() * 0.3, pick(r, [[176, 140, 250], [226, 170, 240], [240, 232, 255], [140, 130, 244]])); }        // hanging wisteria
      for (const s of [-1, 1]) for (let i = 0; i < 60; i++) { const p = spot(s * (W + r() * 0.7), r() * 0.55, 10.8); put(c, r, i % 3 ? 'leaves' : 'blossom', p[0], p[1], 0.014 + r() * 0.006, 0.55, pick(r, PINKS)); }
    },
    // What climbs the tunnel: mostly pink blossom, with roses, white clematis and violet mixed in.
    climb(c, r, put, p, s, l) { const q = r(); if (q < 0.60) put(c, r, 'blossom', p[0], p[1], s, l, pick(r, PINKS)); else if (q < 0.72) put(c, r, 'blossom', p[0], p[1], s, l, pick(r, [[252, 240, 250], [180, 120, 240], [255, 190, 170]])); else if (q < 0.88) put(c, r, 'rose', p[0], p[1], s * 0.78, l, pick(r, KINDS.rose[3])); else put(c, r, r() < 0.6 ? 'cosmos' : 'phlox', p[0], p[1], s * 0.75, l, pick(r, [[250, 240, 255], [160, 120, 246], [240, 120, 190]])); },
    // The little white garden house: a real block with a gable, a lit window and lights along the eaves.
    house(c, r) {
      const X0 = 4.15, X1 = 6.55, Z0 = 12.2, Z1 = 15.0, h = 1.75, top = 2.85, over = 0.22, P = spot, xm = (X0 + X1) / 2, wall = [168, 172, 208], shade = [92, 96, 148];
      glow(c, P(xm, 1, Z0)[0], 0.09, 0.20, [255, 176, 96], 0.30);
      poly(c, [P(X0, 0, Z0), P(X0, h, Z0), P(X0, h, Z1), P(X0, 0, Z1)], rgb([64, 66, 112]));
      for (let i = 1; i < 12; i++) line(c, [P(X0, h * i / 12, Z0), P(X0, h * i / 12, Z1)], 0.0008, rgb([40, 42, 84], 0.8));
      for (const z of [12.75, 13.75]) { poly(c, [P(X0, 0.65, z), P(X0, 1.4, z), P(X0, 1.4, z + 0.62), P(X0, 0.65, z + 0.62)], rgb([255, 200, 122])); line(c, [P(X0, 1.02, z), P(X0, 1.02, z + 0.62)], 0.0012, rgb([70, 60, 90])); line(c, [P(X0, 0.65, z + 0.31), P(X0, 1.4, z + 0.31)], 0.0012, rgb([70, 60, 90])); }
      poly(c, [P(X0, 0, Z0), P(X0, h, Z0), P(xm, top, Z0), P(X1, h, Z0), P(X1, 0, Z0)], fade(c, 0.24, 0.02, rgb(mix(shade, wall, 0.25)), rgb(mix(shade, wall, 0.62))));
      for (let i = 1; i < 18; i++) { const y = top * i / 18, k = y < h ? 1 : (top - y) / (top - h); line(c, [P(xm - (xm - X0) * k, y, Z0), P(xm + (X1 - xm) * k, y, Z0)], 0.0008, rgb([84, 88, 140], 0.7)); }
      const pane = (a, b, y0, y1, nx, ny) => { const f = [255, 206, 132]; poly(c, [P(a - 0.05, y0 - 0.05, Z0), P(b + 0.05, y0 - 0.05, Z0), P(b + 0.05, y1 + 0.05, Z0), P(a - 0.05, y1 + 0.05, Z0)], rgb([206, 206, 232])); poly(c, [P(a, y0, Z0), P(b, y0, Z0), P(b, y1, Z0), P(a, y1, Z0)], fade(c, P(a, y1, Z0)[1], P(a, y0, Z0)[1], rgb([255, 226, 164]), rgb([244, 168, 90]))); for (let i = 1; i < nx; i++) { const x = a + (b - a) * i / nx; line(c, [P(x, y0, Z0), P(x, y1, Z0)], 0.0013, rgb([196, 196, 224])); } for (let i = 1; i < ny; i++) { const y = y0 + (y1 - y0) * i / ny; line(c, [P(a, y, Z0), P(b, y, Z0)], 0.0013, rgb([196, 196, 224])); } glow(c, P((a + b) / 2, 1, Z0)[0], P(a, (y0 + y1) / 2, Z0)[1], 0.05, f, 0.35); };
      pane(X0 + 0.28, X0 + 1.02, 0.02, 1.45, 2, 4); pane(X0 + 1.34, X0 + 2.12, 0.62, 1.42, 3, 2); { const p = P(xm, 2.12, Z0); disc(c, p[0], p[1], 0.0125, rgb([206, 206, 232])); disc(c, p[0], p[1], 0.0098, rgb([255, 212, 142])); line(c, [[p[0] - 0.0098, p[1]], [p[0] + 0.0098, p[1]]], 0.0012, rgb([206, 206, 232])); line(c, [[p[0], p[1] - 0.0098], [p[0], p[1] + 0.0098]], 0.0012, rgb([206, 206, 232])); }
      poly(c, [P(X0 - over, h - 0.18, Z0 - 0.25), P(xm, top + 0.10, Z0 - 0.25), P(xm, top + 0.10, Z1), P(X0 - over, h - 0.18, Z1)], rgb([24, 28, 62]));
      line(c, [P(X0 - over, h - 0.18, Z0 - 0.25), P(xm, top + 0.10, Z0 - 0.25), P(X1 + over, h - 0.18, Z0 - 0.25)], 0.0068, rgb([44, 48, 96])); line(c, [P(X0 - over, h - 0.13, Z0 - 0.25), P(xm, top + 0.16, Z0 - 0.25), P(X1 + over, h - 0.13, Z0 - 0.25)], 0.0018, rgb([128, 136, 200]));
      for (let i = 0; i < 90; i++) { const u = r(), y = r() * (0.5 + 0.8 * Math.abs(Math.sin(u * 7))), p = P(X1 - 0.35 + u * 0.5, y * 1.2, Z0 - 0.1); this.put(c, r, i % 3 ? 'leaves' : 'rose', p[0], p[1], i % 3 ? 0.013 : 0.0075, 0.55, pick(r, BEDROSE)); }      // roses climbing the corner
    },
    eaves() { const out = []; for (let i = 0; i <= 14; i++) { const u = i / 14, a = Math.abs(u * 2 - 1); out.push(spot(4.0 + 2.75 * u, 2.90 - 1.32 * a - 0.10, 11.9)); } return out; },
    strings() { const hang = (a, b, sag) => Array.from({ length: 37 }, (_, i) => { const u = i / 36; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u)]; }); return [hang([-0.62, 0.33], [-0.06, 0.345], 0.075), hang([0.06, 0.345], [0.405, 0.255], 0.055), hang([-1.20, 0.30], [-0.62, 0.33], 0.08), hang([0.405, 0.255], [0.98, 0.32], 0.07), hang([0.98, 0.32], [1.56, 0.30], 0.08)]; },
    bulbs() { return this.strings().flatMap(s => s.filter((_, i) => i % 3 === 1).map(p => [p[0], p[1] - 0.005])).concat(this.eaves()); },
    *near(c, r) {
      const put = this.put = this.put || florist();
      yield* this.plant(c, r, put, 'near', this.planting(r, 0, 6.6));
      this.lamps(c, r, 'near', put);
    },
    *front(c, r) {
      const put = this.put = this.put || florist(), lit = (x, y) => this.light('front', x, y), slope = x => -0.175 + 0.115 * Math.pow(Math.min(1, Math.max(0, (Math.abs(x) - 0.32) / 0.6)), 0.9) + 0.010 * Math.sin(x * 23) + 0.008 * Math.sin(x * 51);
      for (const [x0, x1] of [[-1.62, -0.30], [0.35, 1.62]]) {
        const X = () => x0 + (x1 - x0) * r(), items = [];
        for (let i = 0; i < 500; i++) { const x = X(), d = Math.pow(r(), 0.8) * 0.28; items.push([slope(x) - d + 0.030, () => put(c, r, r() < 0.40 ? 'broad' : 'leaves', x, slope(x) - d, 0.030 + r() * 0.030, lit(x, slope(x) - d) * 0.60)]); }
        for (let i = 0; i < 60; i++) { const x = X(), d = r() * 0.2; items.push([slope(x) - d, () => put(c, r, r() < 0.55 ? 'fern' : 'grass', x, slope(x) - d - 0.05, 0.10 + r() * 0.07, lit(x, slope(x)) * 0.75)]); }
        for (let i = 0; i < 70; i++) { const x = X(), d = r() * 0.07, kind = this.pickKind(r, r() < 0.7 ? 'tall' : 'mid', x / 0.10, 3), t = KINDS[kind][0] === 'tall' || kind === 'tulip'; if (t) items.push([slope(x) - d, () => put(c, r, kind, x, slope(x) - d - 0.10, (0.11 + KINDS[kind][1] * 0.060) * (0.85 + r() * 0.3), 0.2 + 0.8 * lit(x, slope(x)), pick(r, KINDS[kind][3]))]); }
        const taken = []; for (let i = 0; i < 2600 && taken.length < 230; i++) { const x = X(), d = Math.pow(r(), 0.85) * 0.27, kind = this.pickKind(r, d < 0.05 || r() < 0.62 ? 'mid' : 'low', x / 0.11, d / 0.09); if (kind === 'tulip') continue; const [, a, b, cols] = KINDS[kind], s = (a + (b - a) * r()) * 0.265 * (0.8 + r() * 0.5), y = slope(x) - 0.004 - d; if (!taken.every(q => Math.hypot(q[0] - x, q[1] - y) > (q[2] + s) * 0.62)) continue; taken.push([x, y, s]); const n = kind === 'hydrangea' || kind === 'peony' ? 1 : 1 + Math.floor(r() * 3), col = pick(r, cols);
          items.push([y, () => { for (let j = 0; j < 2; j++) put(c, r, j ? 'leaves' : 'broad', x + (r() - 0.5) * s * 1.4, y - s * 0.5, s * 1.2, lit(x, y) * 0.6); for (let j = 0; j < n; j++) put(c, r, kind, x + (j ? (r() - 0.5) * s * 2.2 : 0), y + (j ? (r() - 0.4) * s * 1.6 : 0), s * (j ? 0.55 + r() * 0.3 : 1), 0.32 + 0.72 * lit(x, y), r() < 0.7 ? col : pick(r, cols), kind === 'hydrangea' ? (r() - 0.5) * 0.6 : kind === 'pansy' ? (r() - 0.5) * 0.7 : null); }]); }
        for (const q of items.sort((a, b) => b[0] - a[0])) { yield; q[1](); }
      }
    },
    lights() {
      const out = [], S = this.slides, warm = [1, 0.66, 0.32];
      this.bulbs().forEach((b, i) => out.push([b[0], b[1], warm, 0.42, 0.011, i % 3 ? 0 : 1, S[2]]));
      for (const w of ['mid', 'near']) for (const [X, Z, h, lift] of this.LAMPS[w]) { const k = 1 / Math.hypot(X, Z), p = spot(X, lift + h * 0.66, Z); out.push([p[0], p[1], warm, 0.30, 0.42 * k, 1, S[w === 'mid' ? 2 : 3]]); }      // a gentle flicker
      this.BRIGHT.forEach((b, i) => out.push([b[0], b[1], [0.80, 0.88, 1], 0.50, 0.0085, 2 + (i % 5) * 0.22, 0]));      // the brightest stars twinkle
      return out;
    },
    motes: 'petals'
  };

  // ---- city lookout -------------------------------------------------------
  // A warm evening on a hill above the city. The valley floor is a real plain one unit below your eyes:
  // X right, Z ahead, Y up from the valley, so things shrink and thicken into a glow towards the horizon.
  const over = (X, Y, Z) => [Math.atan2(X, Z), (Y - 1) / Math.hypot(X, Z)];
  const pines = {
    label: 'city lookout', tilt: 0.17, upright: 1, water: 0, lit: 1.25, stars: 1, low: [0.125, 0.085, 0.215], top: [0.016, 0.022, 0.082], haze: [0.170, 0.080, 0.085], ground: [0.020, 0.020, 0.050],
    layers: ['far', 'mid', 'near'], behind: 2, away: 46, raise: 3, slides: [0, 0.010, 0.050], frontSlide: 0.14,
    *far(c, r) {
      for (let i = 0; i < 26; i++) { const x = (r() * 2 - 1) * L, y = 0.09 + Math.pow(r(), 1.3) * 0.36; c.save(); c.translate(x, y); c.scale(1, 0.09 + r() * 0.05); glow(c, 0, 0, 0.22 + r() * 0.30, pick(r, [[196, 110, 150], [130, 92, 180], [232, 140, 120]]), 0.16 * (1 - y)); c.restore(); }
{ const M = [0.67, 0.47], R = 0.024, t = 0.75; glow(c, M[0], M[1], 0.20, [255, 214, 190], 0.20); c.save(); c.translate(M[0], M[1]); c.rotate(-0.5); c.beginPath(); c.arc(0, 0, R, Math.PI / 2, -Math.PI / 2, false); c.bezierCurveTo(-R * t, -R * 0.62, -R * t, R * 0.62, 0, R); c.fillStyle = rgb([255, 240, 214]); c.fill(); c.restore(); }
      for (const [base, amp, a, b] of [[0.066, 0.020, [92, 62, 116], [128, 78, 118]], [0.040, 0.015, [62, 46, 96], [98, 64, 108]], [0.018, 0.009, [42, 34, 76], [80, 54, 96]]]) { yield; const f = terrain(r, base, amp, 0.52); land(c, x => Math.max(0.004, f(x) + 0.012 * Math.abs(x)), fade(c, base + amp, 0, rgb(a), rgb(b))); for (let i = 0; i < 46; i++) { const x = (r() * 2 - 1) * L, y = (f(x) + 0.012 * Math.abs(x)) * r() * 0.7; if (y > 0.003) disc(c, x, y, 0.0009 + r() * 0.0008, rgb([255, 206, 150], 0.35 + 0.4 * r())); } }
    },
    RIVER: Z => -1.4 + 1.5 * Math.sin(Z * 0.33 + 0.4) + 0.10 * Z,
    *mid(c, r) {
      c.fillStyle = fade(c, 0.004, -0.46, rgb([112, 72, 108]), rgb([14, 15, 36])); c.fillRect(-L, BOTTOM, 2 * L, 0.004 - BOTTOM);
      c.fillStyle = fade(c, 0.0, -0.09, rgb([72, 48, 92], 0), rgb([24, 21, 52], 0.95)); c.fillRect(-L, BOTTOM, 2 * L, -0.012 - BOTTOM);
      const wet = (X, Z) => Math.abs(X - this.RIVER(Z)) < 0.42 + 0.03 * Z, parks = Array.from({ length: 16 }, () => [(r() * 2 - 1) * 12, 3.5 + r() * 12, 0.35 + r() * 0.6]), park = (X, Z) => parks.some(([a, b, s]) => Math.hypot(X - a, Z - b) < s), busy = (X, Z) => Math.exp(-((X - 1.0) ** 2 + (Z - 8.4) ** 2) / 14);
      const amber = [[255, 190, 112], [255, 170, 86], [255, 214, 156], [255, 236, 206], [255, 150, 80]], cool = [[200, 222, 255], [150, 220, 232], [255, 150, 190]];
      // the river, holding a little of the sky
      { const Zs = Array.from({ length: 70 }, (_, i) => 3 * Math.pow(15, i / 69)), w = Z => 0.42 + 0.03 * Z; poly(c, [...Zs.map(Z => over(this.RIVER(Z) - w(Z), 0, Z)), ...Zs.slice().reverse().map(Z => over(this.RIVER(Z) + w(Z), 0, Z))], fade(c, -0.03, -0.30, rgb([128, 82, 124]), rgb([30, 32, 74])));
        for (let i = 0; i < 420; i++) { const Z = 3 * Math.pow(12, r()), X = this.RIVER(Z) + (r() * 2 - 1) * w(Z) * 0.92, p = over(X, 0, Z), s = 0.05 / Z; line(c, [[p[0] - s, p[1]], [p[0] + s, p[1]]], 0.0009, rgb(pick(r, [[236, 160, 140], [160, 130, 200], [255, 200, 130]]), 0.10 + 0.30 * r())); } }
      // low roofs, far to near
      const homes = []; for (let i = 0; i < 3600; i++) { const Z = 3 * Math.pow(6, Math.pow(r(), 0.8)), X = (r() * 2 - 1) * Z * 3.2; if (!wet(X, Z) && !park(X, Z)) homes.push([X, Z]); }
      homes.sort((a, b) => Math.hypot(...b) - Math.hypot(...a)); let count = 0;
      for (const [X, Z] of homes) {
        if (count++ % 60 === 0) yield; const b = busy(X, Z), w = 0.05 + r() * 0.07, h = 0.022 + r() * 0.035 + b * r() * 0.13, d = 0.06 + r() * 0.05, near = Math.min(1, 6 / Z), base = mix([74, 52, 92], pick(r, [[34, 30, 66], [42, 33, 68], [30, 32, 70]]), near);
        poly(c, [over(X - w, h, Z), over(X + w, h, Z), over(X + w, h, Z + d), over(X - w, h, Z + d)], rgb(mix(base, [150, 104, 140], 0.24))); poly(c, [over(X - w, 0, Z), over(X + w, 0, Z), over(X + w, h, Z), over(X - w, h, Z)], rgb(base));
        const s = X > 0 ? X - w : X + w; poly(c, [over(s, 0, Z), over(s, h, Z), over(s, h, Z + d), over(s, 0, Z + d)], rgb(mix(base, [8, 8, 26], 0.4)));
        const n = 1 + Math.floor(h * 60 * r()); for (let i = 0; i < n; i++) { const p = over(X + (r() * 1.7 - 0.85) * w, h * (0.2 + 0.65 * r()), Z), q = 0.0065 / Z; c.fillStyle = rgb(pick(r, amber), 0.55 + 0.45 * r()); c.fillRect(p[0] - q, p[1] - q, q * 2, q * 2.3); }
      }
      // street lights in a slightly turned grid, dissolving into shimmer far away
      const turn = 0.30, ct = Math.cos(turn), st = Math.sin(turn); let n = 0;
      for (const [along, gap] of [[0, 0.52], [1, 0.62]]) for (let k = -46; k <= 46; k++) { if (n++ % 4 === 0) yield; const main = k % 5 === 0, tone = pick(r, amber); for (let q = -30; q < 30; q += main ? 0.105 : 0.19) { const u = k * gap, v = q + r() * 0.04, a = along ? u : v, b = along ? v : u, X = a * ct - b * st, Z = a * st + b * ct + 9; if (Z < 2.9 || Z > 30 || Math.abs(X) > Z * 4 || park(X, Z) || (wet(X, Z) && !main)) continue; const D = Math.hypot(X, Z), ends = Math.abs(along ? X * ct + Z * st : X * st - Z * ct) / D < 0.22; if (ends && (D < 15 || r() < 0.78)) continue; const p = over(X, 0.018, Z), s = Math.max(0.00055, (main ? 0.0074 : 0.0056) / D), al = Math.min(1, 0.35 + busy(X, Z) * 0.5 + (main ? 0.25 : 0)) * (0.55 + 0.45 * r()) * Math.min(1, 14 / D); if (main && D < 13 && !ends) disc(c, p[0], p[1], s * 3.2, rgb(tone, 0.10)); disc(c, p[0], p[1], s, rgb(r() < 0.07 ? pick(r, cool) : tone, al)); } }
      for (let i = 0; i < 5200; i++) { if (i % 700 === 0) yield; const D = 12 * Math.pow(7, r()), az = (r() * 2 - 1) * L, y = -1 / D; disc(c, az, y + 0.0012, 0.00050 + r() * 0.0007, rgb(r() < 0.12 ? pick(r, cool) : pick(r, amber), 0.18 + 0.55 * r())); }
      // two lit bridges
      for (const [Z0, slope] of [[5.4, 0.16], [9.2, -0.10]]) {
        const X0 = this.RIVER(Z0), w = 0.42 + 0.03 * Z0 + 0.22, P = (u, y) => over(X0 + u * w, y, Z0 + u * w * slope), wood = rgb([46, 36, 70]); line(c, [P(-1, 0.05), P(1, 0.05)], 0.020 / Z0, wood);
        for (const t of [-0.45, 0.45]) line(c, [P(t, -0.01), P(t, 0.27)], 0.022 / Z0, rgb([86, 62, 104]));
        const cable = u => 0.07 + 0.19 * Math.pow(Math.abs(Math.abs(u) - 0.45 > 0 ? (1 - Math.abs(u)) / 0.55 : Math.abs(u) / 0.45), 1.7); for (let i = -20; i <= 20; i++) { const u = i / 20; if (i % 2 === 0) line(c, [P(u, 0.05), P(u, cable(u))], 0.0006, rgb([150, 110, 140], 0.6)); const p = P(u, cable(u)), q = P(u, 0.06); disc(c, p[0], p[1], 0.0080 / Z0, rgb([255, 226, 180])); disc(c, q[0], q[1], 0.0078 / Z0, rgb([255, 186, 110])); const m = P(u, -0.03); c.fillStyle = rgb([255, 180, 110], 0.22); c.fillRect(m[0] - 0.0007, m[1] - 0.010, 0.0014, 0.010); }
      }
      // downtown, standing up into the glow
      { const g = over(1.0, 0.3, 8.4); c.save(); c.translate(g[0], -0.035); c.scale(1, 0.42); glow(c, 0, 0, 0.62, [255, 150, 110], 0.42); c.restore(); }
      const T = []; for (let i = 0; i < 74; i++) { const a = r() * TAU, d = Math.sqrt(r()), X = 1.0 + Math.cos(a) * d * 2.7, Z = 8.5 + Math.sin(a) * d * 1.7; if (!wet(X, Z)) T.push([X, Z, 0.12 + r() * 0.09, (0.13 + 0.62 * Math.pow(1 - d, 1.1) + Math.pow(r(), 2) * 0.50), Math.floor(r() * 5)]); }
      T.push([0.86, 8.3, 0.17, 1.42, 9], [1.55, 8.0, 0.16, 1.20, 8], [0.30, 8.7, 0.17, 1.08, 7]);
      for (const [X, Z, w, h, kind] of T.sort((a, b) => b[1] - a[1])) {
        yield; const d = w * 1.3, deep = Math.min(1, (Z - 6.6) / 4), face = mix(pick(r, [[26, 24, 58], [34, 27, 62], [22, 27, 60]]), [84, 58, 104], deep * 0.45), s = X > 0 ? X - w : X + w, B = (x, y, z) => over(x, y, z);
        poly(c, [B(s, 0, Z), B(s, h, Z), B(s, h, Z + d), B(s, 0, Z + d)], fade(c, B(X, h, Z)[1], B(X, 0, Z)[1], rgb(mix(face, [10, 8, 34], 0.45)), rgb(mix(face, [120, 64, 84], 0.18)))); poly(c, [B(X - w, 0, Z), B(X + w, 0, Z), B(X + w, h, Z), B(X - w, h, Z)], fade(c, B(X, h, Z)[1], B(X, 0, Z)[1], rgb(face), rgb(mix(face, [190, 100, 96], 0.22))));
        const nx = Math.max(3, Math.round(w * 44)), ny = Math.round(h * 30), warm = pick(r, amber.slice(0, 4)), fill = 0.20 + 0.30 * r(); for (let i = 0; i < nx; i++) for (let j = 1; j < ny; j++) if (r() < fill) { const p = B(X - w + (i + 0.28) / nx * 2 * w, h * j / ny, Z), q = B(X - w + (i + 0.78) / nx * 2 * w, h * (j + 0.52) / ny, Z); c.fillStyle = rgb(r() < 0.10 ? pick(r, cool) : warm, 0.35 + 0.6 * r()); c.fillRect(p[0], p[1], q[0] - p[0], q[1] - p[1]); }
        for (let j = 1; j < ny; j++) if (r() < 0.5) { const p = B(s, h * j / ny, Z + d * (0.2 + 0.5 * r())); c.fillStyle = rgb(warm, 0.30 + 0.3 * r()); c.fillRect(p[0], p[1], 0.0011, 0.0016); }
        const top = B(X, h, Z), k = 1 / Z; line(c, [B(X - w, h, Z), B(X + w, h, Z)], 0.0011, rgb([255, 196, 160], 0.55));
        if (kind === 9) { poly(c, [B(X - w * 0.6, h, Z), B(X + w * 0.6, h, Z), B(X + w * 0.4, h + 0.12, Z), B(X - w * 0.4, h + 0.12, Z)], rgb(face)); poly(c, [B(X - w * 0.34, h + 0.12, Z), B(X + w * 0.34, h + 0.12, Z), B(X, h + 0.42, Z)], rgb([255, 190, 130])); line(c, [B(X, h + 0.38, Z), B(X, h + 0.56, Z)], 0.0014, rgb([255, 226, 190])); glow(c, top[0], top[1] + 0.03, 0.055, [255, 190, 120], 0.55); }
        else if (kind === 8) { for (let i = 0; i < 3; i++) line(c, [B(X - w, h - 0.05 - i * 0.05, Z), B(X + w, h - 0.05 - i * 0.05, Z)], 0.0016, rgb([110, 226, 226], 0.9)); glow(c, top[0], top[1], 0.045, [90, 210, 220], 0.38); line(c, [B(X, h, Z), B(X, h + 0.24, Z)], 0.0014, rgb([200, 170, 210])); }
        else if (kind === 7) { c.beginPath(); c.ellipse(top[0], top[1], w * 0.62 / 8.7, w * 0.62 / 8.7, 0, 0, Math.PI); c.fillStyle = fade(c, top[1] + 0.012, top[1], rgb([190, 96, 140]), rgb([255, 176, 190])); c.fill(); glow(c, top[0], top[1], 0.035, [255, 130, 170], 0.32); line(c, [[top[0], top[1] + 0.012], [top[0], top[1] + 0.030]], 0.0011, rgb([230, 170, 190])); }
        else if (kind < 2) line(c, [B(X, h, Z), B(X, h + 0.09 + r() * 0.08, Z)], 0.0010, rgb([150, 110, 150]));
      }
      c.save(); c.translate(0.12, -0.075); c.scale(1, 0.14); glow(c, 0, 0, 0.8, [255, 160, 120], 0.24); c.restore();
      for (let i = 0; i < 14; i++) { const x = (r() * 2 - 1) * L; c.save(); c.translate(x, -0.022 - r() * 0.03); c.scale(1, 0.06); glow(c, 0, 0, 0.40, [236, 150, 150], 0.13); c.restore(); }
    },
    // wooded slopes falling away on both sides, with a few lit houses
    *near(c, r) {
      const slope = terrain(r, 0, 0.010, 0.6), edge = x => -0.335 + 0.335 * Math.pow(Math.min(1.25, Math.max(0, (Math.abs(x + 0.02) - 0.30) / 0.95)), 1.25) + slope(x);
      for (const [drop, size, col, lift] of [[0, 0.055, [34, 32, 62], [84, 62, 92]], [-0.055, 0.075, [24, 28, 50], [62, 58, 82]], [-0.12, 0.10, [16, 23, 38], [44, 54, 66]]]) { land(c, x => edge(x) + drop - size * 0.25, rgb(mix(col, [8, 10, 22], 0.45))); for (let x = -L, i = 0; x < L; x += size * 0.30, i++) {
        if (i % 10 === 0) yield; if (Math.abs(x) < 0.26) continue; const y = edge(x) + drop - size * 0.35 + (r() - 0.5) * 0.02, h = size * (0.8 + r() * 0.7), tone = mix(col, lift, r() * 0.5);
        if (r() < 0.38) pine(c, r, x, y, h * 1.2, tone); else { roundTree(c, r, x, y, h, tone); for (let j = 0; j < 16; j++) disc(c, x + (r() - 0.62) * h * 0.5, y + h * (0.70 + r() * 0.26), h * 0.026, rgb(mix(tone, [190, 128, 122], 0.12 + 0.14 * r())), h * 0.017, r() * 3); }
        if (r() < 0.07 && drop > -0.1) { const s = size * 0.20, hy = y + size * 0.15; glow(c, x, hy + s * 0.5, s * 4, [255, 176, 96], 0.4); poly(c, [[x - s, hy], [x + s, hy], [x + s, hy + s], [x, hy + s * 1.7], [x - s, hy + s]], rgb([44, 32, 48])); c.fillStyle = rgb([255, 206, 130]); c.fillRect(x - s * 0.55, hy + s * 0.25, s * 0.42, s * 0.5); c.fillRect(x + s * 0.15, hy + s * 0.25, s * 0.42, s * 0.5); }
      } }
    },
    UP: 0.050, LEDGE: x => -0.300 + 0.055 * Math.pow(Math.abs(x), 1.4) + 0.006 * Math.sin(x * 9 + 1) + 0.004 * Math.sin(x * 23),
    FIRE: [0.150, -0.315], LAMPS: [],
    // The tree on the left, its string lights, and the short run to a post.
    TREE: [-0.86, -0.31],
    strands() { const [x, y] = this.TREE, hang = (a, b, sag, n) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u)]; }); return [hang([x + 0.05, y + 0.42], [-0.385, 0.005], 0.050, 13), hang([x - 0.27, y + 0.50], [x + 0.02, y + 0.63], 0.034, 8), hang([x + 0.02, y + 0.63], [x + 0.29, y + 0.53], 0.036, 8), hang([x - 0.20, y + 0.74], [x + 0.16, y + 0.72], 0.028, 8), Array.from({ length: 11 }, (_, i) => [x + Math.sin(i * 1.75) * 0.021, y + 0.045 + i * 0.029])]; },
    // A soft woven blanket folded over the back of a chair: its top follows the slats, then it hangs in loose folds.
    throwOver(c, x, y, s) {
      const top = X => 1.045 - 1.25 * X * X, hem = u => 0.37 + 0.030 * Math.sin(u * 8 + 0.6) + 0.045 * u, wool = [204, 138, 94];
      const P = (u, v) => { const X = -0.425 + 0.52 * u, w = 1 - 0.07 * Math.sin(v * 2.2); return [x + s * (-0.165 + (X + 0.165) * w + 0.012 * v * Math.sin(v * 5 + u * 3)), y + s * (top(X) + (hem(u) - top(X)) * v)]; };
      const run = (f, n = 24) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), band = (v0, v1) => [...run(u => P(u, v0)), ...run(u => P(1 - u, v1))], edge = [...run(u => P(u, 0)), ...run(v => P(1, v)), ...run(u => P(1 - u, 1)), ...run(v => P(0, 1 - v))];
      poly(c, edge.map(([a, b]) => [a + s * 0.022, b - s * 0.018]), rgb([18, 10, 20], 0.38));          // its shadow on the wood
      for (let i = 0; i <= 26; i++) { const p = P(0.015 + 0.97 * i / 26, 0.985), l = s * (0.060 + 0.014 * Math.sin(i * 2.7)); line(c, [p, [p[0] + s * 0.008 * Math.sin(i * 1.9), p[1] - l]], s * 0.011, rgb(mix([240, 214, 182], [150, 110, 100], 0.35 + 0.3 * Math.sin(i * 1.3)))); }
      c.save(); c.beginPath(); edge.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.clip();
      const g = c.createLinearGradient(x - s * 0.42, 0, x + s * 0.10, 0); g.addColorStop(0, rgb(mix(wool, [40, 20, 44], 0.40))); g.addColorStop(1, rgb(wool)); poly(c, edge, g);
      for (const [v0, v1, col] of [[0.13, 0.17, [246, 222, 190]], [0.19, 0.27, [168, 78, 76]], [0.29, 0.33, [246, 222, 190]], [0.66, 0.70, [246, 222, 190]], [0.72, 0.82, [168, 78, 76]], [0.84, 0.88, [246, 222, 190]]]) poly(c, band(v0, v1), rgb(col, 0.88));
      for (const [u, w, a] of [[0.14, 0.050, 0.26], [0.39, 0.060, 0.30], [0.63, 0.045, 0.22], [0.86, 0.055, 0.26]]) for (const k of [1, 0.62, 0.3]) {      // folds: a soft shadow, with light on the side towards the fire
        line(c, run(v => P(u + 0.03 * Math.sin(v * 3 + u * 9), 0.06 + v * 0.94)), s * w * k * 1.7, rgb([62, 24, 40], a * 0.42)); line(c, run(v => P(u - 0.085 + 0.03 * Math.sin(v * 3 + u * 9), 0.06 + v * 0.94)), s * w * k, rgb([255, 220, 170], a * 0.26));
      }
      poly(c, band(0, 0.055), rgb([255, 214, 164], 0.34)); poly(c, band(0.055, 0.10), rgb([58, 22, 38], 0.16));      // the roll where it goes over the top
      c.restore();
    },
    *front(c, r) {
      const put = this.put = this.put || florist(), [fx, fy] = this.FIRE, lit = (x, y) => Math.min(1, 0.20 + 0.85 * Math.exp(-((x - fx) ** 2 + ((y - fy) * 1.6) ** 2) / 0.055) + 0.42 * Math.exp(-((x + 0.80) ** 2 + (y - 0.05) ** 2) / 0.16)), G = this.LEDGE;
      c.fillStyle = rgb([17, 22, 32]); c.fillRect(-L, BOTTOM, 2 * L, 0.12); c.translate(0, this.UP);
      land(c, G, fade(c, -0.25, -0.46, rgb([40, 46, 56]), rgb([17, 22, 32])));
      for (let i = 0; i < 5200; i++) { if (i % 400 === 0) yield; const x = (r() * 2 - 1) * L, d = Math.pow(r(), 1.2) * 0.17, y = G(x) - d, s = 0.010 + d * 0.16; line(c, [[x, y], [x + (r() - 0.5) * s * 0.9, y + s * (0.7 + r() * 0.6)]], 0.0013 + d * 0.006, rgb(night(mix([58, 100, 66], [136, 140, 82], r()), lit(x, y) * 0.95), 0.85)); }
      for (let i = 0; i < 2600; i++) { if (i % 400 === 0) yield; const x = ((i * 0.618034) % 1 * 2 - 1) * L, d = 0.13 + 0.15 * i / 2600, y = G(x) - d - 0.02 * ((i * 0.7549) % 1), h = 0.026 + 0.022 * ((i * 0.5698) % 1); line(c, [[x, y], [x + ((i * 0.3247) % 1 - 0.5) * h * 0.9, y + h]], 0.0021 + d * 0.004, rgb(night(mix([50, 88, 62], [120, 126, 78], (i * 0.8192) % 1), lit(x, y) * 0.72), 0.8)); }      // more grass, right down to your feet
      c.save(); c.translate(fx, fy); c.scale(1, 0.32); glow(c, 0, 0, 0.50, [255, 150, 70], 0.50); c.restore();
      // blanket
      { const B = (u, v) => [-0.115 + (u - 0.5) * (0.30 + 0.07 * (1 - v)), -0.384 + 0.066 * v]; poly(c, [B(0, 0), B(1, 0), B(1, 1), B(0, 1)], rgb([164, 62, 66])); for (let i = 1; i < 8; i++) { poly(c, [B((i - 0.22) / 8, 0), B((i + 0.22) / 8, 0), B((i + 0.22) / 8, 1), B((i - 0.22) / 8, 1)], rgb([240, 206, 176], 0.40)); if (i < 5) poly(c, [B(0, (i - 0.22) / 5), B(1, (i - 0.22) / 5), B(1, (i + 0.22) / 5), B(0, (i + 0.22) / 5)], rgb([244, 214, 184], 0.36)); } for (let i = 0; i <= 40; i++) { const p = B(i / 40, 0); line(c, [p, [p[0], p[1] - 0.006]], 0.0014, rgb([232, 190, 160])); } }
      // two chairs side by side, a throw over one, two mugs between them
      for (const [x, wood] of [[-0.205, [150, 92, 66]], [-0.045, [138, 84, 64]]]) { c.save(); c.translate(x, -0.352); c.scale(1, 0.24); disc(c, 0, 0, 0.075, rgb([6, 8, 16], 0.55)); c.restore(); chair(c, x, -0.352, 0.128, wood, rgb([54, 32, 34])); line(c, [[x + 0.052, -0.33], [x + 0.050, -0.238]], 0.0026, rgb([255, 176, 110], 0.55)); }
      this.throwOver(c, -0.205, -0.352, 0.128);
      { const x = -0.125, y = -0.345; poly(c, [[x - 0.022, y + 0.032], [x + 0.022, y + 0.032], [x + 0.020, y + 0.038], [x - 0.020, y + 0.038]], rgb([176, 112, 76])); for (const q of [-1, 1]) line(c, [[x + q * 0.016, y], [x + q * 0.014, y + 0.032]], 0.004, rgb([90, 54, 46])); for (const [q, col] of [[-0.009, [240, 226, 206]], [0.009, [214, 104, 110]]]) { c.fillStyle = rgb(col); c.fillRect(x + q - 0.0055, y + 0.038, 0.011, 0.013); disc(c, x + q, y + 0.051, 0.0055, rgb(mix(col, [70, 30, 20], 0.6)), 0.0016); for (let j = 0; j < 3; j++) disc(c, x + q + Math.sin(j * 1.7) * 0.003, y + 0.058 + j * 0.008, 0.004 + j * 0.0015, rgb([255, 236, 220], 0.10)); } }
      // the fire in its ring of stones
      for (let i = 0; i < 9; i++) { const a = Math.PI * (i + 0.5) / 9; disc(c, fx + Math.cos(a) * 0.050, fy + Math.sin(a) * 0.016, 0.0115, rgb(mix([96, 70, 70], [186, 120, 86], r() * 0.5)), 0.0085); }
      for (const [a, b] of [[-0.030, 0.024], [0.032, -0.022], [-0.012, 0.030]]) line(c, [[fx + a, fy - 0.002], [fx + b, fy + 0.016]], 0.0085, rgb([92, 48, 36]));
      glow(c, fx, fy + 0.03, 0.15, [255, 150, 60], 0.60); const flame = (x, y, w, h, col, a, lean) => { const g = c.createLinearGradient(0, y + h, 0, y); g.addColorStop(0, rgb(col, 0)); g.addColorStop(0.35, rgb(col, a * 0.8)); g.addColorStop(1, rgb(col, a)); c.beginPath(); c.moveTo(x + lean, y + h); c.bezierCurveTo(x + w * 0.5 + lean * 0.5, y + h * 0.62, x + w * 1.25, y + h * 0.32, x + w * 0.55, y); c.lineTo(x - w * 0.55, y); c.bezierCurveTo(x - w * 1.25, y + h * 0.30, x - w * 0.2, y + h * 0.60, x + lean, y + h); c.fillStyle = g; c.fill(); };
      for (const [dx, w, h, l] of [[-0.016, 0.014, 0.058, -0.006], [0.015, 0.014, 0.064, 0.007], [0, 0.021, 0.090, 0.003]]) flame(fx + dx, fy + 0.004, w, h, [255, 116, 34], 0.92, l); for (const [dx, w, h] of [[-0.008, 0.011, 0.040], [0.007, 0.012, 0.052]]) flame(fx + dx, fy + 0.004, w, h, [255, 204, 92], 0.95, 0.002); flame(fx, fy + 0.004, 0.009, 0.028, [255, 246, 206], 0.95, 0);
      for (let i = 0; i < 9; i++) { const a = Math.PI * (1 + (i + 0.5) / 9), l = 0.35 + 0.5 * r(); disc(c, fx + Math.cos(a) * 0.054, fy + Math.sin(a) * 0.019, 0.0135, rgb(mix([54, 46, 62], [204, 128, 86], l * 0.55)), 0.0100); disc(c, fx + Math.cos(a) * 0.052, fy + Math.sin(a) * 0.017 + 0.004, 0.008, rgb([255, 180, 110], 0.28), 0.004); }
      // wildflowers along the edge, thicker to the sides
      const spots = []; for (let i = 0; i < 400; i++) { const x = (r() * 2 - 1) * L, side = Math.min(1, Math.max(0, (Math.abs(x + 0.02) - 0.26) / 0.5)); if (r() > 0.10 + 0.90 * side) continue; if (Math.abs(x - fx) < 0.09 || (x > -0.33 && x < 0.07)) continue; spots.push([x, G(x) - r() * 0.13, side]); }
      for (const [x, y, side] of spots.sort((a, b) => b[1] - a[1])) { yield; const near = 1 + (G(x) - y) * 4, l = lit(x, y); put(c, r, r() < 0.6 ? 'grass' : 'fern', x, y - 0.012, (0.05 + 0.03 * r()) * near * (0.6 + 0.5 * side), l * 0.8); const kind = pick(r, ['lavender', 'daisy', 'cosmos', 'daisy', 'bluebell', 'anemone', 'lavender', 'tulip']), K = KINDS[kind], tall = K[1] > 0.3; if (tall) put(c, r, kind, x, y - 0.010, (0.055 + 0.035 * r()) * near, l + 0.12, pick(r, K[3])); else { const h = 0.022 + r() * 0.030, sx = x + (r() - 0.5) * 0.012; line(c, [[x, y - 0.01], [sx, y + h * near]], 0.0016, rgb(night([74, 112, 72], l))); put(c, r, kind, sx, y + h * near, (0.0085 + r() * 0.004) * near, l + 0.22, pick(r, K[3])); } }
      // the tree, with lights strung through it
      const [tx, ty] = this.TREE, bark = [96, 62, 58]; poly(c, [[tx - 0.052, ty - 0.03], [tx - 0.026, ty + 0.10], [tx - 0.030, ty + 0.40], [tx + 0.022, ty + 0.40], [tx + 0.022, ty + 0.10], [tx + 0.050, ty - 0.03]], fade(c, ty + 0.4, ty, rgb([62, 44, 56]), rgb(bark))); poly(c, [[tx + 0.004, ty], [tx + 0.006, ty + 0.38], [tx + 0.022, ty + 0.40], [tx + 0.022, ty + 0.10], [tx + 0.050, ty - 0.03]], rgb([176, 104, 74], 0.42));
      for (const [a, l] of [[2.35, 0.26], [1.95, 0.32], [1.45, 0.34], [1.0, 0.30], [0.62, 0.24]]) line(c, [[tx, ty + 0.34], [tx + Math.cos(a) * l * 0.55, ty + 0.36 + Math.sin(a) * l * 0.5], [tx + Math.cos(a) * l, ty + 0.36 + Math.sin(a) * l]], 0.012, rgb([58, 40, 50]));
      for (let i = 0; i < 26; i++) { const x = tx + (r() - 0.5) * 0.15, y = ty - 0.03 - r() * 0.025; put(c, r, i % 3 ? 'grass' : 'fern', x, y - 0.012, 0.05 + r() * 0.03, 0.55); }
      const blobs = Array.from({ length: 24 }, () => { const a = r() * TAU, d = Math.sqrt(r()); return [tx + Math.cos(a) * d * 0.30, ty + 0.60 + Math.sin(a) * d * 0.17, 0.070 + r() * 0.045]; }), glows = this.strands().flat(); for (const t of this.strands().slice(1, 4)) t.forEach((p, i) => { if (i % 2 === 0 || i === t.length - 1) blobs.push([p[0], p[1] + 0.012, 0.062]); });
      for (const [x, y, s] of blobs.sort((a, b) => b[1] - a[1])) for (let i = 0; i < 84; i++) { if (i % 14 === 0) yield; const a = r() * TAU, d = Math.sqrt(r()) * s, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.85; let l = 0.16 + 0.16 * Math.max(0, Math.sin(a)); for (const g of glows) l += 0.32 * Math.exp(-((g[0] - px) ** 2 + (g[1] - py) ** 2) / 0.0011); put(c, r, 'leaves', px, py, 0.0125 + r() * 0.008, Math.min(0.92, l)); }
      // the post the string ends on
      { const x = -0.385; line(c, [[x, G(x) - 0.03], [x, 0.018]], 0.0095, rgb([84, 54, 52])); line(c, [[x + 0.003, G(x) - 0.03], [x + 0.003, 0.018]], 0.0030, rgb([190, 118, 80], 0.6)); for (let i = 0; i < 26; i++) { const u = r(), y = G(x) + (0.31) * u; put(c, r, i % 4 ? 'leaves' : 'rose', x + Math.sin(u * 19) * 0.009, y, i % 4 ? 0.010 : 0.0075, 0.55, pick(r, KINDS.rose[3])); } }
      for (const s of this.strands()) line(c, s, 0.0013, rgb([26, 20, 30])); for (const [x, y] of glows) { glow(c, x, y - 0.005, 0.034, [255, 184, 100], 0.46); disc(c, x, y - 0.005, 0.0044, rgb([255, 234, 184])); }
      c.translate(0, -this.UP);
    },
    lights() {
      const out = [], F = this.frontSlide, U = this.UP, fx = this.FIRE[0], fy = this.FIRE[1] + U, warm = [1, 0.62, 0.30]; this.strands().flat().forEach((p, i) => out.push([p[0], p[1] - 0.005 + U, [1, 0.70, 0.36], 0.40, 0.014, i % 3 ? 0 : 1, F]));
      out.push([fx, fy + 0.03, [1, 0.50, 0.18], 0.50, 0.10, 1, F], [fx - 0.008, fy + 0.045, [1, 0.62, 0.24], 0.40, 0.050, 2.6, F], [fx + 0.010, fy + 0.055, [1, 0.56, 0.20], 0.40, 0.044, 3.3, F]);
      for (let i = 0; i < 12; i++) out.push([fx + Math.sin(i * 2.3) * 0.030, fy + 0.07 + i * 0.013, [1, 0.55, 0.22], 0.9 - i * 0.05, 0.0034, 2 + (i * 0.37) % 1.6, F]);      // sparks
      for (const [X, Y, Z, col] of [[0.86, 1.98, 8.3, [1, 0.2, 0.15]], [1.55, 1.44, 8.0, [1, 0.2, 0.15]]]) { const p = over(X, Y, Z); out.push([p[0], p[1], col, 0.9, 0.0075, 2.1, this.slides[1]]); }
      for (let i = 0; i < 60; i++) { const D = 5 + (i * 7.3) % 16, az = -1.2 + (i * 0.6180) % 1 * 2.4; out.push([az, -1 / D + 0.002, i % 7 ? warm : [0.6, 0.85, 1], 0.55, 0.0036, 2 + (i % 6) * 0.3, this.slides[1]]); }      // the city twinkles
      return out;
    },
    motes: null
  };

  return { L, BOTTOM, TOP: 1.14, list: { lake, rooftop, garden, pines } };
})();

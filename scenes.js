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
  const lake = {
    label: 'lake', water: 1, lit: 2.4, stars: 1, low: [0.030, 0.042, 0.095], top: [0.006, 0.010, 0.030], haze: [0.050, 0.030, 0.055],
    back(c, r) {
      const far = peaks(r, 0.125, 0.048), mid = terrain(r, 0.066, 0.021, 0.62), hill = terrain(r, 0.034, 0.012, 0.6);
      land(c, x => Math.max(0.02, far(x)), fade(c, 0.2, 0.0, rgb([25, 30, 58]), rgb([42, 43, 76])));
      snowcaps(c, r, far, 0.10, rgb([66, 72, 114], 0.55));
      land(c, x => Math.max(0.012, mid(x)), fade(c, 0.12, 0.0, rgb([17, 22, 43]), rgb([31, 34, 61])));
      for (let x = -L; x < L; x += 0.0065) pine(c, r, x, hill(x) - 0.004, 0.012 + r() * 0.013, [14, 20, 36]);
      land(c, x => Math.max(0.006, hill(x)), rgb([13, 18, 33]));
      for (let i = 0; i < 9; i++) { const x = (r() * 2 - 1) * L; c.save(); c.translate(x, 0.02 + r() * 0.03); c.scale(1, 0.07); glow(c, 0, 0, 0.32, [110, 116, 168], 0.17); c.restore(); }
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
    lights: () => [[0.387, 0.0225, [1, 0.62, 0.26], 0.55, 0.012, 0], [-0.019, -0.046, [1, 0.62, 0.26], 0.5, 0.05, 0]], motes: null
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
  const ARCH = (() => { const p = []; for (let i = 0; i <= 26; i++) p.push([-0.70 + 0.012 * Math.sin(i), -0.42 + i / 26 * 0.88]); for (let i = 1; i < 60; i++) { const a = Math.PI * (1 - i / 60); p.push([0.70 * Math.cos(a), 0.46 + 0.47 * Math.sin(a)]); } for (let i = 26; i >= 0; i--) p.push([0.70 + 0.012 * Math.sin(i * 1.3), -0.42 + i / 26 * 0.88]); return p; })();
  const garden = {
    label: 'garden', water: 0, lit: 2.0, stars: 1, low: [0.066, 0.046, 0.120], top: [0.010, 0.010, 0.040], haze: [0.070, 0.035, 0.080], ground: [0.012, 0.022, 0.024],
    back(c, r) {
      glow(c, 0.40, 0.60, 0.34, [196, 204, 255], 0.30); disc(c, 0.40, 0.60, 0.034, rgb([238, 236, 226]), 0.041);
      for (const m of [[-0.010, 0.008, 0.009], [0.012, 0.014, 0.006], [0.006, -0.012, 0.011], [-0.014, -0.012, 0.005]]) disc(c, 0.40 + m[0], 0.60 + m[1], m[2], rgb([206, 206, 208], 0.7));
      for (let x = -L; x < L; x += 0.035 + r() * 0.04) { const h = 0.09 + r() * 0.10 + 0.10 * Math.min(1, Math.abs(x)); if (r() < 0.25) pine(c, r, x, 0.0, h * 1.25, [17, 25, 40]); else roundTree(c, r, x, 0.0, h, mix([17, 27, 40], [25, 35, 48], r())); }
      const lawn = c.createLinearGradient(0, 0.02, 0, -0.4); lawn.addColorStop(0, rgb([22, 38, 38])); lawn.addColorStop(1, rgb([12, 24, 22]));
      c.fillStyle = lawn; c.fillRect(-L, BOTTOM, 2 * L, 0.02 - BOTTOM);
      for (let x = -L; x < L; x += 0.011) disc(c, x, 0.014 + r() * 0.009, 0.013 + r() * 0.006, rgb(mix([15, 33, 31], [23, 44, 38], r())));
      for (let i = 0; i < 1700; i++) { const x = (r() * 2 - 1) * L, y = -0.02 - r() * 0.42; line(c, [[x, y], [x + (r() - 0.5) * 0.006, y + 0.006 - y * 0.05]], 0.0014, rgb(mix([20, 44, 36], [40, 70, 52], r()), 0.6)); }
      const mid = u => 0.10 * Math.sin(u * 2.7) * u;                  // stone path, u: far to near
      for (let i = 6; i < 26; i++) { const u = Math.pow(i / 25, 1.5), y = -0.052 - 0.40 * u, w = 0.032 + 0.20 * u; for (let j = -1; j <= 1; j++) disc(c, mid(u) + j * w * 0.64 + (r() - 0.5) * w * 0.12, y, w * (0.27 + r() * 0.06), rgb(mix([66, 64, 82], [92, 86, 100], r())), 0.005 + 0.013 * u); }
      for (let i = 0; i < 620; i++) { const u = Math.pow(r(), 1.2), y = -0.025 - 0.36 * u, side = r() < 0.5 ? -1 : 1, x = mid(u) + side * (0.10 + 0.20 * u + Math.pow(r(), 1.3) * 1.2), s = 0.0045 + 0.010 * u, k = r(); if (Math.abs(x) > L) continue; leaf(c, x, y - s, s * 1.5, r() * TAU, [18, 42, 34]); if (k < 0.45) rose(c, r, x, y, s, pick(r, ROSES)); else if (k < 0.75) forget(c, r, x, y, s * 0.85); else bluebell(c, r, x, y - s, s * 5.5); }
      const B = -0.075, wood = rgb([118, 94, 84]), dk = rgb([48, 37, 42]);   // the bench for two
      glow(c, 0, -0.02, 0.21, [255, 180, 100], 0.20);
      for (const x of [-0.072, 0.072]) { line(c, [[x, B - 0.020], [x, B + 0.060]], 0.0055, dk); line(c, [[x * 1.1, B - 0.026], [x * 1.1, B + 0.022], [x, B + 0.022]], 0.0045, dk); }
      for (let i = 0; i < 4; i++) line(c, [[-0.076, B + 0.024 + i * 0.0105], [0.076, B + 0.024 + i * 0.0105]], 0.0062, wood);
      line(c, [[-0.080, B + 0.006], [0.080, B + 0.006]], 0.0095, wood); line(c, [[-0.084, B], [0.084, B]], 0.004, dk);
      for (const x of [-0.17, 0.17]) { line(c, [[x, -0.11], [x, 0.035]], 0.0045, rgb([24, 20, 27])); lantern(c, x, 0.046, 0.0095); }
    },
    front(c, r) {
      for (const side of [-1, 1]) for (let i = 0; i < 560; i++) { const d = r(), x = side * (0.80 + d * 0.9), y = -0.44 + r() * (0.50 + d * 0.75); leaf(c, x, y, 0.022 + r() * 0.020, r() * TAU, mix([7, 17, 19], [18, 37, 33], r() * (0.4 + 0.6 * d))); }
      for (const o of [-0.018, 0, 0.018]) line(c, ARCH.map((p, i) => [p[0] * (1 + o) + 0.007 * Math.sin(i * 0.9 + o * 200), p[1] + o * 0.6 + 0.006 * Math.cos(i * 0.7 + o * 90)]), 0.0085, rgb([39, 31, 32]));
      for (let i = 0; i < 1500; i++) { const p = ARCH[Math.floor(r() * ARCH.length)], w = 0.050; leaf(c, p[0] + (r() - 0.5) * 2 * w * r() * 1.5, p[1] + (r() - 0.5) * 2 * w * r() * 1.5, 0.010 + r() * 0.010, r() * TAU, mix([15, 36, 30], [42, 76, 50], r())); }
      for (let i = 0; i < 300; i++) { const p = ARCH[Math.floor(r() * ARCH.length)]; rose(c, r, p[0] + (r() - 0.5) * 0.085, p[1] + (r() - 0.5) * 0.085, 0.009 + Math.pow(r(), 1.6) * 0.017, pick(r, ROSES)); }
      for (const [x, y, d] of [[-0.55, 0.50, 0.24], [0.55, 0.50, 0.24], [-0.625, 0.22, 0.10], [0.625, 0.22, 0.10]]) { line(c, [[x, y + d], [x, y + 0.018]], 0.0022, rgb([30, 24, 28])); lantern(c, x, y, 0.017); }
      for (const side of [-1, 1]) {
        for (let i = 0; i < 480; i++) { const x = side * (0.33 + r() * 1.3), y = -0.46 + r() * (0.20 + 0.12 * Math.min(1, Math.abs(x))); leaf(c, x, y, 0.016 + r() * 0.016, r() * TAU, mix([9, 24, 22], [30, 58, 42], r())); }
        for (let i = 0; i < 60; i++) bluebell(c, r, side * (0.38 + r() * 1.2), -0.33 + r() * 0.09, 0.15 + r() * 0.09);
        for (let i = 0; i < 130; i++) forget(c, r, side * (0.35 + r() * 1.25), -0.40 + r() * 0.25, 0.008 + r() * 0.006);
        for (let i = 0; i < 46; i++) rose(c, r, side * (0.40 + r() * 1.2), -0.40 + r() * 0.23, 0.015 + r() * 0.015, pick(r, ROSES));
      }
    },
    lights() {
      const out = [[-0.17, 0.046, [1, 0.62, 0.28], 0.35, 0.07, 1], [0.17, 0.046, [1, 0.62, 0.28], 0.35, 0.07, 1], [-0.55, 0.50, [1, 0.62, 0.28], 0.4, 0.11, 1], [0.55, 0.50, [1, 0.62, 0.28], 0.4, 0.11, 1]];
      ARCH.forEach((p, i) => { if (i % 2 === 0) out.push([p[0] * (i % 4 ? 0.955 : 1.035), p[1] * (i % 4 ? 0.985 : 1.01), [1, 0.76, 0.42], 0.75, 0.010, 1]); });
      for (let i = 0; i < 70; i++) { const x = ((i * 0.618) % 1 * 2 - 1) * 1.6; out.push([x, 0.045 + ((i * 0.377) % 1) * (0.07 + 0.09 * Math.min(1, Math.abs(x))), [1, 0.74, 0.4], 0.5, 0.0065, 1]); }
      return out;
    },
    motes: 'petals'
  };

  // ---- snowy pines ----------------------------------------------------------
  const SNOW = [128, 146, 190];
  const pines = {
    label: 'snowy pines', water: 0, lit: 0.75, stars: 1, low: [0.036, 0.070, 0.118], top: [0.006, 0.014, 0.036], haze: [0.030, 0.050, 0.070], ground: [0.10, 0.13, 0.21],
    back(c, r) {
      const far = peaks(r, 0.135, 0.055), mid = terrain(r, 0.05, 0.014, 0.6);
      land(c, x => far(x), fade(c, 0.22, 0.02, rgb([62, 76, 118]), rgb([36, 48, 82])));
      snowcaps(c, r, far, 0.07, rgb([98, 114, 162], 0.7));
      for (let x = -L; x < L; x += 0.013 + r() * 0.012) pine(c, r, x, mid(x) - 0.03, 0.05 + r() * 0.045, [23, 36, 58], [70, 86, 128]);
      land(c, x => mid(x) - 0.025, rgb([58, 74, 116]));
      for (let x = -L; x < L; x += 0.03 + r() * 0.05) if (Math.abs(x) > 0.16) pine(c, r, x, -0.006 - r() * 0.012, 0.09 + r() * 0.08 + Math.abs(x) * 0.05, [15, 27, 44], [92, 110, 156]);
      const drift = terrain(r, -0.012, 0.005, 0.5);
      land(c, x => drift(x), fade(c, 0.0, -0.4, rgb([82, 100, 146]), rgb([44, 56, 92])));
    },
    front(c, r) {
      const near = terrain(r, -0.125, 0.012, 0.5);
      const snow = x => near(x) + 0.05 * Math.min(1, x * x);
      for (const side of [-1, 1]) {
        for (const [x, h, k] of [[1.42, 1.05, 0.5], [1.18, 0.86, 0.4], [1.0, 1.12, 0.25], [0.83, 0.74, 0.1], [0.68, 0.40, 0]]) pine(c, r, side * (x + (r() - 0.5) * 0.07), -0.22 + k * 0.05, h * (0.92 + r() * 0.16), mix([12, 24, 36], [7, 15, 26], k), mix(SNOW, [70, 84, 124], k));
        pine(c, r, side * (0.545 + r() * 0.03), -0.17, 0.17 + r() * 0.05, [14, 27, 39], SNOW);
      }
      land(c, snow, fade(c, -0.08, -0.42, rgb([112, 130, 176]), rgb([54, 68, 108])));
      for (let i = 0; i < 26; i++) { const x = (r() * 2 - 1) * L, y = -0.17 - r() * 0.24; c.save(); c.translate(x, y); c.scale(1, 0.16); glow(c, 0, 0, 0.16 + r() * 0.2, r() < 0.5 ? [38, 50, 86] : [150, 168, 212], 0.26); c.restore(); }
      for (let i = 0; i < 17; i++) { const u = i / 16, y = -0.135 - 0.31 * u * u, x = 0.05 * Math.sin(u * 4) - 0.05, s = 0.004 + 0.014 * u; for (const q of [-1, 1]) disc(c, x + q * (0.012 + 0.032 * u) + (i % 2) * 0.006, y + (q > 0 ? 0.004 : 0) * u, s, rgb([48, 60, 100]), s * 0.5); }   // two sets of footprints
      lantern(c, 0.23, -0.118, 0.017); glow(c, 0.23, -0.15, 0.24, [255, 176, 92], 0.32);
    },
    lights: () => [[0.23, -0.118, [1, 0.62, 0.28], 0.45, 0.11, 1]], motes: 'snow'
  };

  return { L, BOTTOM, TOP: 1.14, list: { lake, rooftop, garden, pines } };
})();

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
  const rooftop = {
    label: 'rooftop', water: 0, lit: 1.5, stars: 0.55, low: [0.105, 0.062, 0.110], top: [0.012, 0.012, 0.038], haze: [0.150, 0.075, 0.060], ground: [0.030, 0.022, 0.034], beacons: [],
    back(c, r) {
      const beacons = this.beacons = [];
      const block = (x, w, top, body, cell, lit, warm) => {
        const edge = x + w; let y = top;
        c.fillStyle = fade(c, top, top - 0.32, rgb(body), rgb(mix(body, [74, 46, 52], 0.30)));
        c.fillRect(x, BOTTOM, w, top - BOTTOM);
        const style = r();
        if (style < 0.28) { c.fillRect(x + w * 0.2, top, w * 0.6, w * 0.22); y = top + w * 0.22; }
        else if (style < 0.40) { poly(c, [[x, top], [edge, top], [x + w / 2, top + w * 0.55]], rgb(body)); y = top + w * 0.5; }
        else if (style < 0.55) { c.fillRect(x + w * 0.12, top, w * 0.2, w * 0.13); c.fillRect(x + w * 0.55, top, w * 0.3, w * 0.09); }
        c.fillStyle = rgb(mix(body, [96, 88, 140], 0.24)); c.fillRect(x, BOTTOM, w * 0.045, top - BOTTOM);
        const cw = cell, ch = cell * 1.45, bands = r() < 0.22;
        for (let wy = top - ch * 1.3; wy > BOTTOM; wy -= ch) {
          const row = r();
          for (let wx = x + cw * 0.7; wx < edge - cw * 0.9; wx += cw) {
            if (r() > (bands ? (row < 0.45 ? 0.85 : 0.05) : lit)) continue;
            const col = r() < warm ? pick(r, [[255, 194, 112], [255, 214, 150], [240, 166, 88]]) : pick(r, [[176, 206, 255], [226, 234, 255]]);
            c.fillStyle = rgb(col, 0.35 + r() * 0.6); c.fillRect(wx, wy, cw * 0.56, ch * 0.5);
          }
        }
        return y;
      };
      for (let x = -L; x < L;) { const w = 0.022 + r() * 0.045; block(x, w, 0.015 + Math.pow(r(), 2) * 0.13, [35, 29, 54], 0.0048, 0.30, 0.7); x += w * (0.85 + r() * 0.2); }
      c.fillStyle = fade(c, 0.13, -0.05, rgb([120, 66, 84], 0), rgb([130, 72, 78], 0.20)); c.fillRect(-L, -0.05, 2 * L, 0.18);
      for (let x = -L; x < L;) {
        const w = 0.05 + r() * 0.075, tall = r() < 0.17, top = tall ? 0.17 + r() * 0.13 : -0.02 + r() * 0.12;
        const y = block(x, w, top, mix([24, 21, 42], [17, 18, 36], r()), 0.0078, 0.33, 0.72);
        if (tall) { const m = x + w / 2; line(c, [[m, y - 0.01], [m, y + 0.055]], 0.0028, rgb([24, 21, 42])); beacons.push([m, y + 0.056]); }
        x += w * (0.98 + r() * 0.35);
      }
      for (let i = 0; i < 24; i++) glow(c, (r() * 2 - 1) * L, -0.14 - r() * 0.12, 0.07 + r() * 0.09, [255, 150, 72], 0.20);
      for (let x = -L; x < L;) { const w = 0.10 + r() * 0.13; block(x, w, -0.115 + r() * 0.085, mix([15, 14, 29], [21, 18, 34], r()), 0.0125, 0.30, 0.8); x += w * (1.02 + r() * 0.35); }
    },
    front(c, r) {
      const arc = (y, x0 = -L, x1 = L) => { const p = []; for (let x = x0; x <= x1 + 1e-6; x += 0.02) p.push([x, y * Math.cos(Math.min(1.2, Math.abs(x)) * 0.8)]); return p; };
      const at = (x, y) => y * Math.cos(Math.min(1.2, Math.abs(x)) * 0.8);
      poly(c, [...arc(-0.150), [L, BOTTOM], [-L, BOTTOM]], fade(c, -0.15, -0.46, rgb([44, 36, 50]), rgb([26, 22, 34])));
      for (let i = 0; i < 900; i++) disc(c, (r() * 2 - 1) * L, -0.17 - r() * 0.29, 0.001 + r() * 0.0015, rgb([84, 70, 86], 0.25));
      line(c, arc(-0.147), 0.012, rgb([62, 52, 68])); line(c, arc(-0.155), 0.004, rgb([20, 17, 27]));
      for (let x = -L; x < L; x += 0.0165) line(c, [[x, at(x, -0.146)], [x, at(x, -0.066)]], 0.0016, rgb([25, 22, 34]));
      for (let x = -1.65; x < L; x += 0.165) line(c, [[x, at(x, -0.146)], [x, at(x, -0.060)]], 0.0062, rgb([31, 27, 40]));
      line(c, arc(-0.062), 0.0085, rgb([50, 42, 56])); line(c, arc(-0.0595), 0.002, rgb([106, 84, 88]));
      const dark = rgb([18, 15, 23]);                          // tank, vents and stair door at the sides
      poly(c, [[0.93, -0.3], [1.19, -0.3], [1.19, 0.13], [0.93, 0.13]], rgb([25, 21, 32])); poly(c, [[0.915, 0.13], [1.205, 0.13], [1.205, 0.145], [0.915, 0.145]], dark);
      poly(c, [[1.0, -0.3], [1.1, -0.3], [1.1, 0.03], [1.0, 0.03]], rgb([42, 32, 39])); glow(c, 1.05, 0.065, 0.16, [255, 180, 96], 0.5); disc(c, 1.05, 0.065, 0.010, rgb([255, 226, 170]));
      for (const x of [-1.17, -1.06, -0.95]) line(c, [[x, -0.3], [x + (-1.06 - x) * 0.12, 0.10]], 0.008, dark);
      line(c, [[-1.17, -0.13], [-0.96, 0.06]], 0.004, dark); line(c, [[-0.95, -0.13], [-1.16, 0.06]], 0.004, dark);
      for (let i = 0; i < 14; i++) { c.fillStyle = rgb(mix([42, 31, 36], [27, 21, 29], Math.abs(i - 5) / 9)); c.fillRect(-1.19 + i * 0.0186, 0.10, 0.018, 0.20); }
      poly(c, [[-1.205, 0.30], [-0.915, 0.30], [-1.06, 0.40]], rgb([24, 19, 28]));
      for (const x of [-0.80, 0.80]) { line(c, [[x, -0.4], [x, 0.275]], 0.0095, rgb([26, 22, 33])); disc(c, x, 0.28, 0.009, rgb([60, 48, 58])); }
      for (const s of this.strings()) { line(c, s, 0.0018, rgb([18, 16, 24])); }
      for (const b of this.bulbs()) { glow(c, b[0], b[1], 0.042, [255, 182, 92], 0.40); disc(c, b[0], b[1], 0.0052, rgb([255, 226, 164])); }
      const wood = [112, 78, 66], edge = rgb([36, 26, 32]);     // two chairs facing the city, a table between
      glow(c, -0.12, -0.10, 0.22, [255, 170, 84], 0.20);
      line(c, [[-0.12, -0.30], [-0.12, -0.135]], 0.009, edge);
      disc(c, -0.12, -0.137, 0.060, edge, 0.013); disc(c, -0.12, -0.132, 0.060, rgb([96, 68, 60]), 0.011);
      for (const x of [-0.150, -0.092]) { line(c, [[x, -0.130], [x, -0.108]], 0.0017, rgb([170, 160, 176])); poly(c, [[x - 0.0068, -0.082], [x + 0.0068, -0.082], [x + 0.004, -0.109], [x - 0.004, -0.109]], rgb([220, 180, 128], 0.85)); }
      poly(c, [[-0.1265, -0.128], [-0.1155, -0.128], [-0.1155, -0.110], [-0.1265, -0.110]], rgb([236, 220, 190])); disc(c, -0.121, -0.102, 0.0034, rgb([255, 226, 140]), 0.0075);
      chair(c, -0.285, -0.255, 0.235, wood, edge); chair(c, 0.045, -0.255, 0.235, wood, edge);
      for (const x of [-0.62, 0.50]) { poly(c, [[x - 0.045, -0.36], [x + 0.045, -0.36], [x + 0.058, -0.25], [x - 0.058, -0.25]], rgb([64, 46, 48])); for (let i = 0; i < 90; i++) leaf(c, x + (r() - 0.5) * 0.12, -0.235 + Math.pow(r(), 1.3) * 0.13, 0.016 + r() * 0.010, Math.PI / 2 + (r() - 0.5) * 2.4, mix([14, 32, 27], [34, 60, 42], r())); for (let i = 0; i < 9; i++) rose(c, r, x + (r() - 0.5) * 0.13, -0.20 + r() * 0.10, 0.010 + r() * 0.005, pick(r, ROSES)); }
    },
    strings() { const hang = (x0, y0, x1, y1, sag) => { const p = []; for (let i = 0; i <= 40; i++) { const u = i / 40; p.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - sag * 4 * u * (1 - u)]); } return p; }; return [hang(-0.80, 0.27, 0.80, 0.27, 0.235), hang(-1.06, 0.38, -0.80, 0.27, 0.05), hang(0.80, 0.27, 1.06, 0.145, 0.04), hang(-1.65, 0.33, -1.06, 0.38, 0.12), hang(1.06, 0.145, 1.65, 0.33, 0.1)]; },
    bulbs() { return this.strings().flatMap(s => s.filter((_, i) => i % (Math.abs(s[40][0] - s[0][0]) > 1 ? 2 : 7) === 1).map(p => [p[0], p[1] - 0.007])); },
    lights() { return [...this.beacons.map((b, i) => [b[0], b[1], [1, 0.10, 0.07], 1.1, 0.013, 2 + i % 3 * 0.3]), ...this.bulbs().map((b, i) => [b[0], b[1], [1, 0.66, 0.3], 0.30, 0.017, i % 4 === 0 ? 1 : 0]), [-0.121, -0.102, [1, 0.62, 0.25], 0.5, 0.05, 1]]; }, motes: null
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

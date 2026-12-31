// Background sounds for each scene. Everything here is generated; only the city
// crowd is recorded (crowd.js, loaded the first time the city is shown).
// Sounds are made once as plain sample arrays, then looped or played now and then.
const Ambience = (() => {
  const RATE = 32000;
  // Kept in one function, so a background worker can make the sounds while the picture keeps moving.
  function workshop(RATE) {
  const TAU = Math.PI * 2;
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  // ---- small sound tools ----------------------------------------------------
  const blank = sec => new Float32Array(Math.round(sec * RATE));
  const hiss = (sec, r) => { const x = blank(sec); for (let i = 0; i < x.length; i++) x[i] = r() * 2 - 1; return x; };
  // One filter for everything. f is a frequency, or a function of time for a moving one.
  function filter(x, kind, f, q = 0.7) {
    const y = new Float32Array(x.length), move = typeof f === 'function'; let a = 0, b = 0, g, k = 1 / q, a1, a2, a3;
    for (let i = 0; i < x.length; i++) {
      if (i === 0 || (move && i % 32 === 0)) { g = Math.tan(Math.PI * Math.min(0.45, (move ? f(i / RATE) : f) / RATE)); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
      const v3 = x[i] - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b;
      y[i] = kind === 'low' ? v2 : kind === 'band' ? v1 * k : x[i] - k * v1 - v2;
    }
    return y;
  }
  const shape = (x, fn) => { for (let i = 0; i < x.length; i++) x[i] *= fn(i / RATE); return x; };
  const mix = (x, y, at = 0, v = 1) => { const o = Math.round(at * RATE); for (let i = 0; i < y.length && o + i < x.length; i++) if (o + i >= 0) x[o + i] += y[i] * v; return x; };
  // A slow random curve between 0 and 1 that ends where it began.
  function drift(r, sec, step) { const n = Math.max(3, Math.round(sec / step)), p = Array.from({ length: n }, r); return t => { const u = (t / sec % 1) * n, i = Math.floor(u), f = 0.5 - 0.5 * Math.cos((u - i) * Math.PI); return p[i % n] * (1 - f) + p[(i + 1) % n] * f; }; }
  // Blend the extra end into the start, so a loop has no seam.
  function seamless(x, over) { const o = Math.round(over * RATE), n = x.length - o, y = x.slice(0, n); for (let i = 0; i < o; i++) { const u = i / o * Math.PI / 2; y[i] = x[i] * Math.sin(u) + x[n + i] * Math.cos(u); } return y; }
  // Bring a sound to a known loudness. Loops use their average, single sounds their peak.
  function level(x, target, peak) { let m = 0, s = 0; for (const v of x) { m = Math.max(m, Math.abs(v)); s += v * v; } const k = target / ((peak ? m : Math.sqrt(s / x.length)) || 1); for (let i = 0; i < x.length; i++) x[i] *= k; return x; }
  const echo = (x, tail, list) => { const y = blank(x.length / RATE + tail); mix(y, x); for (const [at, v, tone] of list) mix(y, filter(x, 'low', tone), at, v); return y; };
  // A tone whose pitch and loudness follow functions of 0..1.
  function voice(sec, pitch, loud, over = [1]) { const x = blank(sec); let p = 0; for (let i = 0; i < x.length; i++) { const u = i / x.length; p += pitch(u) / RATE * TAU; let v = 0; for (let h = 0; h < over.length; h++) v += over[h] * Math.sin(p * (h + 1)); x[i] = v * loud(u); } return x; }
  const hump = u => Math.sin(Math.PI * u), soft = (a, b) => u => Math.min(1, u / a, (1 - u) / b);
  const bubble = (r, f) => voice(0.03 + r() * 0.06, u => f * (1 + 0.5 * u), u => Math.min(1, u * 12) * Math.exp(-4 * u));

  // One tube of the garden's wind chime.
  function ring(r) {
    const x = blank(2.6), f = [1046.5, 1174.7, 1318.5, 1568, 1760][Math.floor(r() * 5)] * (1 + (r() - 0.5) * 0.004);
    for (const [m, a, fall] of [[1, 1, 1.5], [2.76, 0.35, 3], [5.4, 0.12, 7]]) mix(x, voice(2.6, () => f * m, u => Math.min(1, u * 900) * Math.exp(-fall * 2.6 * u) * Math.min(1, (1 - u) * 8)), 0, a);
    return x;
  }

  // One crackle of burning wood.
  function snap(r) { const len = 0.012 + r() * 0.03; return shape(filter(hiss(len, r), 'band', 900 + r() * 2600, 1.6), t => Math.min(1, t * 3000) * Math.exp(-6 * t / len)); }

  // ---- sounds that are always there ------------------------------------------
  const LOOPS = {
    crickets(r) {                                    // one near cricket and two further off
      const sec = 13, x = blank(sec);
      for (const [f, v, gap, tone] of [[4350, 1, 0.62, 9000], [4720, 0.34, 0.74, 5200], [4080, 0.22, 0.57, 4600]]) {
        const y = blank(sec); let rest = 0;
        for (let t = r() * 0.5; t < sec - 0.4; t += gap * (0.93 + r() * 0.14)) {
          if (rest > 0) { rest--; continue; }
          if (r() < 0.05) rest = 2 + Math.floor(r() * 4);
          const n = r() < 0.7 ? 3 : 4, loud = 0.75 + r() * 0.25;
          for (let k = 0; k < n; k++) mix(y, voice(0.021, u => f * (1.012 - 0.03 * u), hump, [1, 0.12]), t + k * 0.036, loud * (0.6 + 0.4 * k / n));
        }
        mix(x, filter(y, 'low', tone), 0, v);
      }
      return level(x, 0.03);
    },
    trill(r) {                                       // a whole field of them, far away
      const x = blank(9.7);
      for (const f of [2870, 3010, 3140, 3390]) { const beat = 34 + r() * 14, d = drift(r, 9.7, 1.4), a = r() * TAU, turns = Math.round(f * 9.7), beats = Math.round(beat * 9.7); for (let i = 0; i < x.length; i++) { const u = i / x.length; x[i] += Math.sin(u * turns * TAU + a) * Math.pow(0.5 + 0.5 * Math.sin(u * beats * TAU), 2) * (0.25 + 0.75 * d(u * 9.7)); } }
      return level(x, 0.02);
    },
    water(r) {                                       // small waves against the dock
      const sec = 14, x = blank(sec + 1), low = filter(hiss(sec + 1, r), 'low', 420, 0.6), wash = filter(hiss(sec + 1, r), 'band', 950, 0.6), lap = blank(sec + 1);
      for (let t = 0.2; t < sec - 1.5; t += 1.5 + r() * 1.5) { const len = 0.9 + r() * 0.9, v = 0.5 + r() * 0.5; const o = Math.round(t * RATE), n = Math.round(len * RATE); for (let i = 0; i < n && o + i < lap.length; i++) { const u = i / n; lap[o + i] += v * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.55)), 2); } for (let k = 0; k < 5; k++) mix(x, bubble(r, 330 + r() * 520), t + 0.25 + r() * len, 0.07 * v * r()); }
      for (let i = 0; i < x.length; i++) x[i] += low[i] * (0.10 + 0.75 * lap[i]) + wash[i] * 0.34 * lap[i] * lap[i];
      return level(seamless(x, 1), 0.03);
    },
    wind(r) {                                        // gusts: a low body with leaves on top
      const sec = 17, gust = drift(r, sec, 2.6), flick = drift(r, sec, 0.22), n = hiss(sec + 1, r);
      const body = filter(filter(n, 'low', t => 260 + 520 * gust(t), 0.6), 'high', 90), leaves = filter(filter(hiss(sec + 1, r), 'high', 1900), 'low', 6500);
      const x = blank(sec + 1);
      for (let i = 0; i < x.length; i++) { const t = i / RATE, g = gust(t); x[i] = body[i] * (0.25 + 0.75 * g) + leaves[i] * 0.16 * g * g * (0.35 + 0.65 * flick(t)); }
      return level(seamless(x, 1), 0.03);
    },
    fire(r) {                                        // a small campfire: a soft breathing glow and dry crackles
      const sec = 18, x = blank(sec + 1), puff = drift(r, sec, 0.35), slow = drift(r, sec, 2.4);
      mix(x, shape(filter(filter(hiss(sec + 1, r), 'low', 380), 'high', 60), t => 0.14 + 0.16 * slow(t) + 0.10 * puff(t)));
      mix(x, shape(filter(hiss(sec + 1, r), 'band', 1500, 0.5), t => 0.02 * (0.3 + 0.7 * puff(t))));
      for (let t = 0; t < sec + 0.9; t += -Math.log(1 - r()) * (0.05 + 0.16 * (1 - slow(t)))) mix(x, snap(r), t, 0.07 + 0.6 * Math.pow(r(), 4));
      return level(seamless(x, 1), 0.02);
    },
    fountain(r) {
      const sec = 8, x = filter(hiss(sec + 0.6, r), 'band', 2300, 0.5); shape(x, () => 0.10);
      for (let t = 0; t < sec + 0.5; t += 0.008 + r() * 0.03) mix(x, bubble(r, 700 + Math.pow(r(), 2) * 1900), t, 0.05 + 0.22 * r() * r());
      return level(seamless(x, 0.6), 0.02);
    },
    chimes(r) {                                      // the wind chime barely moving: single soft notes, always there
      const sec = 24, x = blank(sec + 2.7);
      for (let t = 0.1; t < sec - 0.2; t += 0.5 + r() * 1.5) mix(x, ring(r), t, 0.4 + r() * 0.6);
      const y = x.slice(0, sec * RATE); for (let i = y.length; i < x.length; i++) y[i - y.length] += x[i];     // the last notes ring on into the start
      return level(filter(y, 'low', 4200), 0.02);
    },
    traffic(r) {
      const sec = 21, far = drift(r, sec, 3), x = filter(filter(hiss(sec + 1, r), 'low', 170), 'low', 300);
      shape(x, t => 0.6 + 0.4 * far(t));
      mix(x, shape(filter(hiss(sec + 1, r), 'band', 520, 0.6), t => 0.05 * far(t + 5)));
      return level(seamless(x, 1), 0.03);
    }
  };

  // ---- sounds that come now and then ------------------------------------------
  const EVENTS = {
    frog(r) {
      const x = blank(1.5), n = 2 + Math.floor(r() * 2), f = 520 + r() * 160;
      for (let k = 0; k < n; k++) { const beat = 38 + r() * 8; let p = 0; const y = voice(0.24, u => f * (0.85 + 0.4 * u), soft(0.12, 0.25), [1, 0.7, 0.45, 0.2]); for (let i = 0; i < y.length; i++) { p += beat * (1 + i / y.length) / RATE; y[i] *= Math.pow(0.5 + 0.5 * Math.cos(p * TAU), 1.5); } mix(x, y, 0.03 + k * (0.36 + r() * 0.05)); }
      return echo(filter(x, 'low', 2400), 0.4, [[0.17, 0.22, 900], [0.31, 0.12, 700]]);
    },
    owl(r) {
      const x = blank(3.4), f = 350 + r() * 45;
      for (const [t, len, v] of [[0.05, 0.42, 0.8], [0.85, 0.16, 0.6], [1.08, 0.16, 0.65], [1.36, 0.85, 1]]) {
        mix(x, voice(len, u => f * (0.95 + 0.08 * hump(u)) * (1 + 0.006 * Math.sin(u * len * 34)), soft(0.22, 0.4), [1, 0.10, 0.04]), t, v);
        mix(x, shape(filter(hiss(len, r), 'band', f * 1.1, 4), t2 => 0.12 * hump(t2 / len)), t, v);
      }
      return echo(x, 1, [[0.33, 0.26, 700], [0.61, 0.14, 500], [0.9, 0.07, 400]]);
    },
    splash(r) {
      const x = blank(1.3); mix(x, shape(filter(hiss(0.5, r), 'band', t => 1500 - 1900 * t, 0.9), t => 0.5 * Math.min(1, t * 90) * Math.exp(-11 * t)), 0.02);
      mix(x, voice(0.11, u => 260 + 420 * u * u, u => Math.exp(-3 * u) * Math.min(1, u * 20)), 0.06, 0.8);
      for (let k = 0; k < 9; k++) mix(x, bubble(r, 500 + r() * 900), 0.15 + r() * 0.7, 0.22 * r());
      return x;
    },
    nightingale(r) {
      const x = blank(4.2); let t = 0.05;
      while (t < 3.4) {
        const kind = r(), f = 2300 + r() * 1500, n = 3 + Math.floor(r() * 5);
        for (let k = 0; k < n && t < 3.6; k++) {
          if (kind < 0.36) { mix(x, voice(0.15, u => f * (1.28 - 0.3 * u), soft(0.15, 0.4), [1, 0.05]), t, 0.35 + 0.65 * k / n); t += 0.21; }       // slow, swelling whistles
          else if (kind < 0.7) { mix(x, voice(0.05, u => f * (0.85 + 0.45 * hump(u)), hump, [1, 0.12]), t, 0.8); t += 0.068; }                   // quick trill
          else { mix(x, voice(0.09, u => f * (k % 2 ? 1.25 - 0.2 * u : 0.8 + 0.22 * u), hump, [1, 0.08]), t, 0.75); t += 0.115; }                  // two notes in turn
        }
        t += 0.16 + r() * 0.35;
      }
      return echo(filter(x, 'low', 5200), 0.6, [[0.12, 0.2, 2600], [0.27, 0.12, 1800], [0.45, 0.06, 1200]]);
    },
    chime(r) {                                       // a gust sets the whole chime ringing
      const x = blank(6.5); let t = 0.02;
      for (let k = 0, n = 8 + Math.floor(r() * 5); k < n; k++) { mix(x, ring(r), t, (0.35 + r() * 0.65) * (0.55 + 0.45 * hump(k / n))); t += 0.09 + r() * r() * 0.6; }
      return x;
    },
    pop(r) {                                         // a log settles, with a flurry of crackles
      const x = blank(1.6); mix(x, shape(filter(hiss(0.3, r), 'low', 260), t => 1.1 * Math.min(1, t * 200) * Math.exp(-22 * t)), 0.02);
      for (let k = 0, n = 9 + Math.floor(r() * 9); k < n; k++) mix(x, snap(r), 0.02 + 1.3 * r() * r(), 0.2 + 0.8 * r() * r());
      return filter(x, 'low', 5200);
    },
    clink(r) {
      const x = blank(1.4), f = 2150 + r() * 500;
      for (const [t, k, v] of [[0.02, 1, 1], [0.026, 1.13, 0.8], [0.3 + r() * 0.2, 1.05, r() < 0.5 ? 0.45 : 0]]) for (const [m, a, fall] of [[1, 1, 9], [1.62, 0.6, 13], [2.71, 0.35, 20]]) mix(x, voice(0.7, () => f * k * m, u => Math.min(1, u * 700) * Math.exp(-fall * 0.7 * u) * (1 - u)), t, v * a);
      return echo(x, 0.2, [[0.06, 0.15, 3000]]);
    },
    horn(r) {
      const x = blank(1.6), twice = r() < 0.5, f = 370 + r() * 50, saw = [1, 0.6, 0.45, 0.3, 0.2, 0.12];
      for (const t of twice ? [0.03, 0.36] : [0.03]) { const len = twice ? 0.2 : 0.55; for (const k of [1, 1.26]) mix(x, voice(len, () => f * k, u => Math.min(1, u * 14, (1 - u) * 8), saw), t); }
      return echo(filter(x, 'low', 850), 0.9, [[0.21, 0.4, 600], [0.47, 0.25, 450], [0.8, 0.12, 350]]);
    },
    car(r) {
      const len = 5; return shape(filter(hiss(len, r), 'band', t => 620 - 260 / (1 + Math.exp(-(t - 2.5) * 3)), 0.7), t => Math.pow(Math.sin(Math.PI * t / len), 3));
    }
  };

  const make = (name, seed) => { const r = rng(seed); return LOOPS[name] ? LOOPS[name](r) : level(EVENTS[name](r), 1, true); };
  return { rng, make, LOOPS, EVENTS };
  }
  const { rng, make, LOOPS, EVENTS } = workshop(RATE);

  // ---- what each scene uses: loops [sound, loudness, left/right, speed, tone], sometimes [sound, loudness] ----
  const PLACES = {
    lake:    { loops: [['crickets', 0.31, -0.55, 1], ['crickets', 0.17, 0.65, 1.07], ['trill', 0.3, 0, 1], ['water', 0.5, -0.25, 1], ['water', 0.37, 0.4, 0.91]], some: [['frog', 0.13], ['owl', 0.12], ['splash', 0.05]], every: 10 },
    garden:  { loops: [['crickets', 0.26, -0.7, 0.96], ['wind', 0.2, -0.5, 1], ['wind', 0.16, 0.5, 0.9], ['fountain', 0.4, 0.35, 1], ['chimes', 0.42, -0.25, 1]], some: [['nightingale', 0.08], ['chime', 0.1], ['chime', 0.07]], every: 12 },
    pines:   { loops: [['fire', 1.0, 0.1, 1], ['crickets', 0.17, -0.65, 0.96], ['wind', 0.16, -0.4, 0.9, 1800], ['wind', 0.13, 0.5, 0.82, 1800], ['traffic', 0.3, 0, 0.85]], some: [['pop', 0.07], ['pop', 0.05], ['car', 0.02]], every: 12 },   // the hilltop lookout
    rooftop: { loops: [['traffic', 1.0, -0.2, 1], ['traffic', 0.7, 0.4, 0.93], ['murmur', 1, 0, 1]], some: [['clink', 0.06], ['horn', 0.07], ['car', 0.09], ['clink', 0.05]], every: 11 }
  };

  // How the crowd answers a firework: a cheer, a soft "ooh", or nothing. Same answer for both people.
  function reaction(s) {
    const r = rng((s.seed ^ 0x2f6e2b1) >>> 0), luck = r();
    if (s.type === 'year' || (s.type === 'heart' && s.size >= 1.5)) return 'cheer';
    if (s.part) return s.size >= 1.2 && luck < 0.6 ? 'ooh' : null;
    return s.size >= 1.3 ? 'cheer' : luck < 0.35 ? 'ooh' : null;
  }

  function start(ctx, dest, loadCrowd) {
    const bed = ctx.createGain(), view = ctx.createGain(); bed.connect(view); view.connect(dest);
    const made = new Map(); let group = null, crowd = null, asked = null, lastSlot = null, due = null, quietUntil = 0;
    const store = x => { const b = ctx.createBuffer(1, x.length, RATE); b.copyToChannel(x, 0); return b; };
    let worker = null; const waiting = new Map();
    const giveUp = () => { worker = null; for (const [, w] of waiting) w.done(make(w.name, w.seed)); waiting.clear(); };   // no worker: make them here instead
    try {
      const url = URL.createObjectURL(new Blob([`const kit = (${workshop})(${RATE}); onmessage = e => { const x = kit.make(e.data.name, e.data.seed); postMessage({ k: e.data.k, x }, [x.buffer]); };`], { type: 'text/javascript' }));
      worker = new Worker(url); worker.onerror = e => { e.preventDefault(); giveUp(); };
      worker.onmessage = e => { const w = waiting.get(e.data.k); waiting.delete(e.data.k); if (w) w.done(e.data.x); };
    } catch { worker = null; }
    function get(name, n = 0) {
      const k = name + n;
      if (!made.has(k)) made.set(k, new Promise(done => { const seed = 7001 + n * 97 + name.length * 13; if (worker) { waiting.set(k, { name, seed, done }); worker.postMessage({ k, name, seed }); } else done(make(name, seed)); }).then(store));
      return made.get(k);
    }
    const pan = v => { if (!ctx.createStereoPanner) return ctx.createGain(); const p = ctx.createStereoPanner(); p.pan.value = v; return p; };
    function recordings() {
      asked = asked || loadCrowd().then(async clips => { const out = {}; for (const k in clips) { const s = atob(clips[k].data), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); out[k] = await ctx.decodeAudioData(b.buffer); } crowd = out; crowd.loop = clips.murmur.loop; }).catch(() => { asked = null; });
      return asked;
    }
    function loop(g, buffer, [name, v, side, speed, tone], i) {
      const src = ctx.createBufferSource(), vol = ctx.createGain(); src.buffer = buffer; src.loop = true; src.playbackRate.value = speed; vol.gain.value = v;
      if (name === 'murmur') { src.loopStart = 0.1; src.loopEnd = 0.1 + crowd.loop; }
      let last = src; if (tone) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = tone; last = last.connect(f); }
      if (name !== 'murmur') last = last.connect(pan(side));
      last.connect(vol).connect(g.out); src.start(0, name === 'murmur' ? 0.1 : (i * 4.7) % buffer.duration); g.playing.push(src);
    }
    async function enter(id) {
      if (group) { const old = group, t = ctx.currentTime; old.gone = true; old.out.gain.cancelScheduledValues(t); old.out.gain.setTargetAtTime(0, t, 0.6); setTimeout(() => { old.playing.forEach(s => s.stop()); old.out.disconnect(); }, 4000); }
      const g = group = { id, out: ctx.createGain(), playing: [] }; g.out.gain.value = 0; g.out.connect(bed); lastSlot = due = null;
      const place = PLACES[id]; if (!place) return;
      const rest = () => new Promise(done => setTimeout(done, 30));       // make one sound at a time, so the picture never stops
      g.out.gain.setTargetAtTime(1, ctx.currentTime + 0.2, 0.8);
      for (let i = 0; i < place.loops.length; i++) {
        const l = place.loops[i];
        if (l[0] === 'murmur') { recordings().then(() => { if (!g.gone && crowd) loop(g, crowd.murmur, l, i); }); continue; }
        const b = await get(l[0]); if (g.gone) return; loop(g, b, l, i); await rest(); if (g.gone) return;
      }
      for (const [name] of place.some) for (const n of [0, 1, 2]) { await rest(); if (g.gone) return; await get(name, n); }
    }
    function once(buffer, v, side, delay = 0, to = group.out) {
      const src = ctx.createBufferSource(), vol = ctx.createGain(), p = pan(side); src.buffer = buffer; vol.gain.value = v;
      src.connect(vol).connect(p).connect(to); src.onended = () => p.disconnect(); src.start(ctx.currentTime + delay);
    }
    const seen = () => { const t = ctx.currentTime; view.gain.cancelScheduledValues(t); view.gain.setTargetAtTime(document.hidden ? 0 : 1, t, 0.4); };
    document.addEventListener('visibilitychange', seen); seen();
    return {
      // Called every frame with the scene and the clock both people share.
      tick(id, now) {
        if (!group || group.id !== id) enter(id);
        const place = PLACES[id]; if (!place) return;
        const slot = Math.floor(now / 1000 / place.every);
        if (slot !== lastSlot) {
          const r = rng(slot * 31 + id.length * 7919), first = lastSlot === null; lastSlot = slot;
          const [name, v] = place.some[Math.floor(r() * place.some.length)];
          due = !first && r() < 0.72 ? { at: (slot + 0.1 + r() * 0.7) * place.every * 1000, name, v: v * (0.7 + r() * 0.3), side: r() * 1.4 - 0.7, n: Math.floor(r() * 3) } : null;
        }
        if (due && now >= due.at) { const e = due; due = null; if (now - e.at < 1500 && ctx.state === 'running') { const g = group; get(e.name, e.n).then(b => { if (!g.gone) once(b, e.v, e.side, 0, g.out); }); } }
      },
      boom(s, delay) {
        const t = ctx.currentTime + delay; bed.gain.cancelScheduledValues(t);
        bed.gain.setTargetAtTime(0.4, t, 0.03); bed.gain.setTargetAtTime(1, t + 0.5, 0.6);
        if (!group || group.id !== 'rooftop' || !crowd) return;
        const kind = reaction(s); if (!kind || (s.at < quietUntil && s.at > quietUntil - 6000 && kind !== 'cheer')) return;
        quietUntil = s.at + 6000;
        const r = rng(s.seed), clip = kind === 'ooh' ? crowd.ooh : s.type === 'year' || r() < 0.6 ? crowd.cheer : crowd.clap;
        // straight to the output, so the dip under the boom does not swallow it
        once(clip, (kind === 'ooh' ? 1.2 : 0.95) * Math.min(1.25, 0.6 + 0.4 * s.size), r() * 0.6 - 0.3, delay + 0.45, view);
      },
      play: (name, n = 0) => { const p = Object.values(PLACES).flatMap(q => q.some).find(q => q[0] === name); get(name, n).then(b => once(b, p[1], 0)); },
      get scene() { return group && group.id; }, get loops() { return group ? group.playing.length : 0; }, get crowdReady() { return !!crowd; }
    };
  }
  return { start, make, reaction, PLACES, LOOPS, EVENTS, RATE };
})();
if (typeof module !== 'undefined') module.exports = Ambience;

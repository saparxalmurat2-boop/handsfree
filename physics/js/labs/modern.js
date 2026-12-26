/* Labs on modern physics. Energies in electronvolts, wavelengths in nanometres. */
(function (root) {
  'use strict';
  const FB = root.FB, C = FB.C, { tall, note, hue, beam } = FB.parts;
  const HC = 1240;
  const head = (pl, x, y, g, color, r = 6) => pl.path([[x + r * Math.cos(g), y + r * Math.sin(g)], [x + r * Math.cos(g + 2.5), y + r * Math.sin(g + 2.5)], [x + r * Math.cos(g - 2.5), y + r * Math.sin(g - 2.5)]], null, 0, { close: true, fill: color });
  /** A photon drawn as a short packet of waves centred on (x, y), heading along angle g (screen sense). */
  function packet(pl, x, y, g, nm, { len = 46, amp = 7, color } = {}) {
    const lam = FB.clamp(6 + 9 * Math.log2(nm / 100), 5, 34), pts = [], ux = Math.cos(g), uy = Math.sin(g);
    for (let d = -len / 2; d <= len / 2; d += 1) { const a = amp * Math.cos(Math.PI * d / len) * Math.sin(2 * Math.PI * d / lam); pts.push([x + ux * d - uy * a, y + uy * d + ux * a]); }
    pl.path(pts, color || beam(nm), 2.4);
  }

  // ================= Photoelectric effect =================
  const METAL = { cs: [2.1, 'Cesium'], na: [2.3, 'Sodium'], zn: [4.3, 'Zinc'] }, phi = p => METAL[p.metal][0], Km = p => HC / p.nm - phi(p);
  /** Share of the freed electrons that reach the far plate against a voltage V. */
  const share = (p, V = p.V) => { const K = Km(p); return K <= 0 ? 0 : FB.clamp(1 - V / K, 0, 1); };
  FB.addLab({
    id: 'photo', title: 'The photoelectric effect', topics: ['n5', 'n1'],
    blurb: 'Shine light on a metal plate and see whether electrons come out. Then raise the voltage until none of them make it across.',
    ratio: 2, ratioPhone: 1.2, auto: true, keep: false,
    controls: [
      { k: 'metal', label: 'Metal', options: Object.entries(METAL).map(([k, [, n]]) => [k, n]), v: 'na', live: true }, { k: 'nm', label: 'Wavelength', unit: 'nm', min: 150, max: 700, by: 5, v: 400, live: true },
      { k: 'I', label: 'Photons each second', unit: '', min: 1, max: 10, by: 1, v: 4, live: true, fmt: v => v + ' × 10¹³' }, { k: 'V', label: 'Voltage pushing electrons back', unit: 'V', min: 0, max: 6, by: 0.05, v: 0, live: true },
    ],
    setup: () => ({ ph: [], el: [], c: 0, spark: [] }),
    step(s, p, dt, run) {
      const g = run.g || (run.g = FB.rng(21)); s.c += dt * p.I * 0.9;
      while (s.c > 1) { s.c -= 1; s.ph.push([0, g.next(), p.nm]); }
      for (const q of s.ph) q[0] += dt * 1.15;
      s.ph = s.ph.filter(q => { if (q[0] < 1) return true; const K = HC / q[2] - phi(p); if (K > 0 && g.next() < 0.75) { const k = K * g.next(); s.el.push([0, q[1], Math.sqrt(2 * k), (g.next() - 0.5) * 0.12, k]); } else s.spark.push([q[1], run.t]); return false; });
      for (const e of s.el) { e[2] -= p.V * dt * 0.6; e[0] += e[2] * dt * 0.6; e[1] += e[3] * dt; } s.el = s.el.filter(e => e[0] < 1 && e[0] >= 0); s.spark = s.spark.filter(k => run.t - k[1] < 0.3);
      if (s.el.length > 200) s.el.splice(0, 50);
    },
    draw(pl, s, p, run) {
      const x1 = pl.w * 0.3, x2 = pl.w * 0.86, y1 = pl.h * 0.24, y2 = pl.h * 0.76, H = y2 - y1, col = beam(p.nm);
      pl.box((x1 + x2) / 2, (y1 + y2) / 2, x2 - x1 + 54, H + 40, 0, { fill: '#16181c', stroke: C.faint, r: 26 });
      const yb = pl.h * 0.91, amp = p.I * 0.75 * share(p) * 1.6; pl.path([[x1, y2], [x1, yb], [x2, yb], [x2, y2]], C.dim, 2.5); const xm = (x1 + x2) / 2; pl.disc(xm, yb, 19, { fill: C.bg, stroke: C.dim, w: 2.5 }); const na = -0.9 + 1.8 * Math.min(1, amp / 12) - Math.PI / 2; pl.line(xm, yb + 8, xm + 15 * Math.cos(na), yb + 8 + 15 * Math.sin(na), C.F, 2.5);
      const lx = -pl.w * 0.02, ly = pl.h * 0.02, spot = v => y1 + H * (0.24 + 0.52 * v);
      pl.c.globalAlpha = 0.14; pl.path([[lx, ly - 20], [x1 - 6, spot(0) - 8], [x1 - 6, spot(1) + 8], [lx, ly + pl.h * 0.3]], null, 0, { close: true, fill: col }); pl.c.globalAlpha = 1;
      for (const q of s.ph) { const ty = spot(q[1]), sy = ly + pl.h * 0.28 * q[1], X = lx + (x1 - 10 - lx) * q[0], Y = sy + (ty - sy) * q[0]; packet(pl, X, Y, Math.atan2(ty - sy, x1 - lx), q[2]); }
      pl.box(x1, (y1 + y2) / 2, 14, H, 0, { fill: '#c9cbc7', r: 3 }); pl.box(x2, (y1 + y2) / 2, 8, H, 0, { fill: '#8f9198', r: 3 });
      for (const [v, t] of s.spark) pl.disc(x1 - 7, spot(v), 4 + 34 * (run.t - t), { fill: null, stroke: col, w: 1.5, alpha: 1 - (run.t - t) / 0.3 });
      for (const e of s.el) pl.disc(x1 + 9 + e[0] * (x2 - x1 - 14), spot(e[1]), 5, { fill: C.x, stroke: C.bg, w: 1 });
      if (run.thumb) return; pl.text(METAL[p.metal][1], x1, y1 - 34, { align: 'center', weight: 650, halo: true }); if (p.V > 0) { pl.text('+', x1, y2 + 12, { align: 'center', size: 18, weight: 700 }); pl.text('−', x2, y2 + 12, { align: 'center', size: 18, weight: 700 }); }
    },
    reads: [
      { label: 'Energy of each photon', unit: 'eV', dp: 2, color: 'x', f: (s, p) => HC / p.nm }, { label: 'Work function', unit: 'eV', dp: 2, f: (s, p) => phi(p) },
      { label: 'Fastest electrons', color: 'v', f: (s, p) => Km(p) > 0 ? FB.fixed(Km(p), 2) + ' eV' : 'none come out' }, { label: 'Current', unit: 'μA', dp: 1, color: 'v', f: (s, p) => p.I * 0.75 * share(p) * 1.6 },
    ],
    graphs: [
      { label: 'Fastest electrons', h: 220, draw(g, s, p) { const f0 = phi(p) / 0.414; g.axes([0, 20], [-5, 7], { yl: 'Largest kinetic energy (eV)', xl: 'frequency of the light (10¹⁴ Hz)' }); g.curve([[0, -phi(p)], [f0, 0]], 'ink2', { dash: [5, 5], w: 1.5 }); g.curve([[f0, 0], [20, 20 * 0.4136 - phi(p)]], 'qv'); const f = 2998 / p.nm; if (Km(p) > 0) g.dot(f, Km(p), 'qv', 6); else g.dot(f, 0, 'ink2', 6); g.lab('−φ', g.X(0) + 8, g.Y(-phi(p)) + 12, { halo: true }); }, drag(ph, x, y, g, run) { run.p.nm = FB.clamp(Math.round(2998 / Math.max(4, g.at(x, y)[0]) / 5) * 5, 150, 700); return true; } },
      { label: 'Current', h: 220, draw(g, s, p) { g.axes([0, 6], [0, 14], { yl: 'Current (μA)', xl: 'voltage pushing back (V)' }); g.curve(V => p.I * 0.75 * share(p, V) * 1.6, 'qx'); g.dot(p.V, p.I * 0.75 * share(p) * 1.6, 'qx', 6); }, drag(ph, x, y, g, run) { run.p.V = FB.clamp(Math.round(g.at(x, y)[0] * 20) / 20, 0, 6); return true; } },
    ],
    thumb: { p: { nm: 400, I: 7 }, t: 3 },
    missions: [
      { id: 'dim', q: 'Red 650 nm light on sodium frees no electrons. Make the light ten times brighter. Now…', opts: ['electrons come out', 'electrons come out after a while', 'still nothing'], a: 2, seq: [{ metal: 'na', nm: 650, I: 1, V: 0 }, { I: 10 }], wait: 2.4, why: 'Brighter light means *more* photons, each with the same 1.9 eV. An electron absorbs one photon at a time, and one isn’t enough to pay the 2.3 eV it costs to leave.' },
      { id: 'more', q: 'With 300 nm light on sodium, double the number of photons each second. The fastest electrons…', opts: ['get twice the energy', 'keep the same energy, but there are more of them', 'get more energy, but not twice'], a: 1, seq: [{ metal: 'na', nm: 300, I: 4, V: 0 }, { I: 8 }], wait: 2, why: 'Each electron still gets one photon’s energy: $K_{max}=hf-\\phi$. More photons free more electrons, so the current doubles.' },
      { id: 'stop', q: 'Find the voltage that just stops every electron freed by 400 nm light from sodium.', check: (s, p) => p.metal === 'na' && p.nm === 400 && Math.abs(p.V - 0.8) <= 0.051, why: 'The photons carry $1240/400=3.1$ eV and the metal takes 2.3 eV, so the fastest electrons have 0.8 eV. A 0.8 V barrier stops them.' },
      { id: 'half', q: 'Halve the wavelength, from 400 nm to 200 nm. The largest kinetic energy…', opts: ['doubles', 'more than doubles', 'less than doubles'], a: 1, seq: [{ metal: 'na', nm: 400, I: 5, V: 0 }, { nm: 200 }], wait: 1.8, why: 'The *photon* energy doubles, from 3.1 to 6.2 eV. The work function doesn’t. What’s left over goes from 0.8 to 3.9 eV, almost five times as much.' },
    ],
  });

  // ================= One-electron atoms =================
  const E1 = 13.6, En = (p, n) => -E1 * p.Z * p.Z / (n * n);
  const lightName = nm => nm < 380 ? 'ultraviolet' : nm < 450 ? 'violet' : nm < 495 ? 'blue-green' : nm < 570 ? 'green' : nm < 590 ? 'yellow' : nm < 620 ? 'orange' : nm <= 750 ? 'red' : 'infrared';
  FB.atomLight = (Z, a, b) => HC / Math.abs(E1 * Z * Z * (1 / (a * a) - 1 / (b * b)));
  FB.addLab({
    id: 'atom', title: 'Inside a hydrogen atom', topics: ['n2', 'n3', 'n1'],
    blurb: 'Drag the electron from level to level. Dropping gives off a photon, climbing takes one in, and the spectrum fills up line by line.',
    ratio: 1.75, ratioPhone: 0.95, auto: true, keep: false,
    controls: [{ k: 'n', label: 'Level', options: [1, 2, 3, 4, 5, 6].map(n => [n, String(n)]), v: 3, live: true }, { k: 'Z', label: 'Atom', options: [[1, 'Hydrogen'], [2, 'Helium, one electron left']], v: 1 }],
    setup(p, run) { run.lines = run.lines && run.Z === p.Z ? run.lines : []; run.Z = p.Z; return { n: p.n, a: null, b: null, nm: 0, tj: 9, w: 0 }; },
    step(s, p, dt, run) { s.w += dt; s.tj += dt; if (p.n !== s.n) { s.a = s.n; s.b = p.n; s.n = p.n; s.nm = FB.atomLight(p.Z, s.a, s.b); s.tj = 0; const L = run.lines; if (!L.some(q => Math.abs(q[0] - s.nm) < 0.01 && q[1] === s.a > s.b)) L.push([s.nm, s.a > s.b]); if (L.length > 40) L.shift(); } },
    draw(pl, s, p, run) {
      const ph = tall(pl), strip = 58, Ht = pl.h - strip, cx = pl.w * (ph ? 0.3 : 0.27), cy = Ht * 0.52, R = Math.min(Ht * 0.44, pl.w * (ph ? 0.27 : 0.25)), rad = n => 13 + (R - 13) * (n * n - 1) / 35, c = pl.c;
      for (let n = 1; n <= 6; n++) { c.beginPath(); c.arc(cx, cy, rad(n), 0, 7); c.strokeStyle = n === s.n ? '#4a4e56' : '#26292e'; c.lineWidth = 1.25; c.stroke(); } pl.disc(cx, cy, 6, { fill: C.pos });
      const slide = FB.clamp(s.tj / 0.35, 0, 1), r = s.a ? rad(s.a) + (rad(s.b) - rad(s.a)) * slide : rad(s.n), n = s.n, A = Math.min(9, r * 0.32) * Math.cos(5 * s.w), pts = []; for (let i = 0; i <= 200; i++) { const t = i / 200 * 2 * Math.PI, q = r + A * Math.sin(n * t); pts.push([cx + q * Math.cos(t), cy + q * Math.sin(t)]); } pl.path(pts, C.x, 3, { close: true });
      // energy levels to scale
      const lx = pl.w * (ph ? 0.64 : 0.6), rx = pl.w * 0.93, yT = 30, yB = Ht - 22, Y = e => yT + (yB - yT) * (e / En(p, 1)); pl.line(lx, Y(0), rx, Y(0), C.dim, 1.5, [5, 5]); pl.text('0 eV, free', rx, Y(0) - 12, { align: 'right', color: C.dim });
      for (let k = 1; k <= 6; k++) { const y = Y(En(p, k)); pl.line(lx, y, rx, y, k === s.n ? C.ink : C.dim, k === s.n ? 3 : 1.5); if (k < 5) { pl.text('n = ' + k, lx - 10, y, { align: 'right', weight: 650 }); if (k < 4) pl.text(FB.fixed(En(p, k), k < 2 ? 1 : 2) + ' eV', rx + (ph ? 0 : 0), y + 13, { align: 'right', color: C.dim, halo: true }); } }
      if (s.a) { const x = (lx + rx) / 2, a = Y(En(p, s.a)), b = Y(En(p, s.b)), col = beam(s.nm); pl.line(x, a, x, b, col, 3); if (Math.abs(b - a) > 12) head(pl, x, b + (b > a ? -6 : 6), b > a ? Math.PI / 2 : -Math.PI / 2, col, 8); }
      pl.disc((lx + rx) / 2, Y(En(p, s.n)), 9, { fill: C.x, w: 2.5 });
      if (s.a && s.tj < 1.5) { const out = s.a > s.b, t = out ? s.tj : 0.5 - s.tj, g = -0.5; if (out || t > 0) { const d = r + 20 + t * pl.w * 0.42; packet(pl, cx + d * Math.cos(g), cy + d * Math.sin(g), g + (out ? 0 : Math.PI), s.nm, { len: 64, amp: 10 }); } }
      // spectrum strip, wavelength on a logarithmic scale
      const x0 = 14, x1 = pl.w - 14, y0 = pl.h - 48, lo = Math.log(p.Z > 1 ? 20 : 80), hi = Math.log(p.Z > 1 ? 2000 : 8000), X = nm => x0 + (x1 - x0) * (Math.log(nm) - lo) / (hi - lo); pl.box((x0 + x1) / 2, y0 + 12, x1 - x0, 24, 0, { fill: '#17191d', stroke: null, r: 0 });
      for (let x = Math.max(x0, X(385)); x < Math.min(x1, X(750)); x += 1.5) { const nm = Math.exp(lo + (hi - lo) * (x - x0) / (x1 - x0)); c.fillStyle = `rgba(${hue(nm).join()},.3)`; c.fillRect(x, y0, 1.7, 24); }
      for (const [nm, em] of run.lines) { const x = X(nm); if (x > x0 && x < x1) pl.line(x, em ? y0 : y0 + 12, x, y0 + 24, beam(nm), em ? 3 : 2); }
      if (!run.thumb) { pl.text('ultraviolet', x0, y0 + 36, { color: C.dim }); if (p.Z === 1) pl.text('visible', X(530), y0 + 36, { color: C.dim, align: 'center' }); pl.text('infrared', x1, y0 + 36, { color: C.dim, align: 'right' }); }
    },
    drag(ph, x, y, pl, run) { const p = run.p, Ht = pl.h - 58, e = En(p, 1) * (y - 30) / (Ht - 52); if (x < pl.w * 0.5 || y > Ht) return false; let best = 1; for (let n = 2; n <= 6; n++) if (Math.abs(En(p, n) - e) < Math.abs(En(p, best) - e)) best = n; if (best === p.n) return false; p.n = best; return 'play'; },
    reads: [
      { label: 'Energy of the electron', unit: 'eV', dp: 2, color: 'x', f: (s, p) => En(p, s.n) }, { label: 'Photon', color: 'f', f: s => s.a ? FB.fixed(HC / s.nm, 2) + ' eV, ' + (s.a > s.b ? 'given off' : 'taken in') : 'none yet' },
      { label: 'Its wavelength', f: s => s.a ? FB.txtNum(s.nm, 4) + ' nm' : '–' }, { label: 'Kind of light', f: s => s.a ? lightName(s.nm) : '–' },
    ],
    thumb: { p: { n: 4 }, t: 0.1 },
    missions: [
      { id: 'red', q: 'Make hydrogen give off its red line, 656 nm.', hint: 'You need a photon of $1240/656=1.89$ eV.', check: (s, p) => p.Z === 1 && s.a === 3 && s.b === 2, why: 'The drop from $n=3$ to $n=2$ is $3.40-1.51=1.89$ eV. All of hydrogen’s visible lines end on $n=2$.' },
      { id: 'big', q: 'An electron in $n=4$ drops once. Which drop gives the photon with the *longest wavelength*?', opts: ['4 → 3', '4 → 2', '4 → 1'], a: 0, seq: [{ Z: 1, n: 4 }], script: [[0.5, { n: 3 }]], wait: 2.2, why: '$\\lambda=hc/\\Delta E$: the smallest drop has the longest wavelength. That one, 1880 nm, is infrared.' },
      { id: 'miss', q: 'A 10.5 eV photon meets hydrogen in $n=1$. The gaps up from there are 10.2 eV, 12.1 eV, and more. The atom…', opts: ['jumps to $n=2$ and keeps 0.3 eV', 'lets the photon go by', 'loses its electron'], a: 1, seq: [{ Z: 1, n: 1 }], wait: 1, why: 'It’s all or nothing. A photon is absorbed only if its energy matches a gap, or if it exceeds 13.6 eV and frees the electron. That’s why absorption spectra are dark *lines*.' },
      { id: 'he', q: 'Switch to helium with one electron left. Its energy levels are…', opts: ['the same', 'twice as deep', 'four times as deep'], a: 2, set: { Z: 2, n: 2 }, wait: 1, why: '$E_n=-13.6Z^2/n^2$, and $Z=2$. Twice the charge in the nucleus also pulls the electron in to half the distance.' },
    ],
  });

  // ================= Decay =================
  FB.addLab({
    id: 'decay', title: 'Radioactive decay', topics: ['n8', 'n7'],
    blurb: 'Every nucleus has the same chance of decaying in the next second, however long it has already lasted. Watch what that adds up to.',
    go: 'Start the clock', ratio: 2, ratioPhone: 1.1,
    controls: [{ k: 'hl', label: 'Half-life', unit: 's', min: 1, max: 6, by: 0.5, v: 2 }, { k: 'n0', label: 'Nuclei at the start', options: [[60, '60'], [400, '400'], [1600, '1600']], v: 400 }],
    setup(p, run) { const g = FB.rng((run.seed = (run.seed || (typeof document === 'undefined' ? 4 : Math.floor(Math.random() * 1e6))) + 1)); run.td = Array.from({ length: p.n0 }, () => -Math.log(1 - g.next()) * p.hl / Math.LN2); run.dir = run.td.map(() => g.next() * 6.283); return { n: p.n0 }; },
    step(s, p, dt, run) { const t = run.t + dt; let n = 0; for (const d of run.td) if (d > t) n++; s.n = n; }, dt: 1 / 60,
    over: (s, p, run) => run.t >= p.hl * 5, span: p => p.hl * 5,
    draw(pl, s, p, run) {
      const cols = Math.ceil(Math.sqrt(p.n0 * pl.w / pl.h)), rows = Math.ceil(p.n0 / cols), g = Math.min((pl.w - 24) / cols, (pl.h - 24) / rows), x0 = (pl.w - g * cols) / 2, y0 = (pl.h - g * rows) / 2, t = run.time;
      run.td.forEach((d, i) => { const X = x0 + (i % cols + 0.5) * g, Y = y0 + (Math.floor(i / cols) + 0.5) * g, r = g * 0.34, age = t - d; pl.disc(X, Y, r, { fill: age < 0 ? C.F : '#2f333a', stroke: null }); if (age >= 0 && age < 0.35) { const L = g * 0.6 + age * 260, u = run.dir[i]; pl.c.globalAlpha = 1 - age / 0.35; pl.line(X + L * 0.55 * Math.cos(u), Y + L * 0.55 * Math.sin(u), X + L * Math.cos(u), Y + L * Math.sin(u), C.ink, 2); pl.disc(X, Y, r * (1 + age * 2), { fill: null, stroke: C.ink, w: 1.5 }); pl.c.globalAlpha = 1; } });
    },
    reads: [
      { label: 'Nuclei left', unit: '', dp: 0, color: 'f', f: s => s.n }, { label: 'Expected', unit: '', dp: 0, f: (s, p, r) => p.n0 * Math.pow(0.5, r.time / p.hl) },
      { label: 'Half-lives so far', unit: '', dp: 2, f: (s, p, r) => r.time / p.hl }, { label: 'Decay constant', dp: 3, f: (s, p) => FB.fixed(Math.LN2 / p.hl, 3) + ' per second' },
    ],
    graphs: [
      { label: 'Nuclei left', range: p => [0, p.n0], series: [{ label: 'counted', color: 'qf', f: s => s.n }, { label: 'expected', color: 'ink2', dash: [5, 5], f: (s, p, r) => p.n0 * Math.pow(0.5, FB.histTime(r, s) / p.hl) }] },
      { label: 'ln N', range: p => [0, Math.ceil(Math.log(p.n0))], series: [{ label: 'counted', color: 'qf', f: s => s.n > 0 ? Math.log(s.n) : NaN }, { label: 'expected', color: 'ink2', dash: [5, 5], f: (s, p, r) => Math.log(p.n0) - Math.LN2 * FB.histTime(r, s) / p.hl }] },
    ],
    thumb: { p: { n0: 400, hl: 2 }, t: 2 },
    missions: [
      { id: 'three', q: 'After three half-lives, about how much of the sample is left?', opts: ['1/3', '1/6', '1/8'], a: 2, set: { hl: 1, n0: 1600 }, wait: 3, why: 'Half, then half of that, then half again: $(\\tfrac12)^3=\\tfrac18$. Each half-life removes half of *what’s left*, not half of the original.' },
      { id: 'next', q: 'Two identical nuclei: one was made a second ago, one a thousand years ago. Which is more likely to decay in the next second?', opts: ['The old one', 'The new one', 'Neither'], a: 2, set: { hl: 2, n0: 60 }, wait: 3, why: 'Nuclei don’t age. Which one goes next can’t be predicted. Only the fraction is predictable, and only when there are many. With 60 nuclei the curve is ragged.' },
      { id: 'log', q: 'A plot of $\\ln N$ against time is a straight line. Its slope is…', opts: ['the half-life', 'minus the decay constant', 'the starting number'], a: 1, set: { hl: 2, n0: 1600 }, wait: 5, why: 'From $N=N_0e^{-\\lambda t}$, $\\ln N=\\ln N_0-\\lambda t$. The slope gives $\\lambda$, and then $t_{1/2}=\\ln2/\\lambda$.' },
    ],
  });
  /** Time at which a stored state was recorded (graph series only get the state). */
  FB.histTime = (run, s) => { const H = run.hist; if (run._ht && H[run._ht.i] && H[run._ht.i].s === s) return H[run._ht.i].t; let i = run._ht && run._ht.i + 1 < H.length && H[run._ht.i + 1].s === s ? run._ht.i + 1 : H.findIndex(h => h.s === s); if (i < 0) i = H.length - 1; run._ht = { i }; return H[i].t; };

  // ================= Blackbody =================
  const planck = (nm, T) => { const x = 1.43878e7 / (nm * T); return x > 600 ? 0 : 1 / (Math.pow(nm / 500, 5) * (Math.exp(x) - 1)); };
  const peak = T => 2.898e6 / T, power = T => 5.67e-8 * Math.pow(T, 4);
  const glow = T => { const t = [0, 0, 0], w = [0, 0, 0]; for (let nm = 400; nm <= 700; nm += 10) { const h = hue(nm), b = planck(nm, T), s = planck(nm, 5800); for (let i = 0; i < 3; i++) { t[i] += h[i] * b; w[i] += h[i] * s; } } const q = t.map((v, i) => v / w[i]), m = Math.max(...q); return q.map(v => Math.round(255 * Math.pow(v / m, 0.75))); };
  FB.addLab({
    id: 'blackbody', title: 'Glow of a hot object', topics: ['n4', 'w4'],
    blurb: 'Drag the peak of the curve to change the temperature. Hotter means bluer, and much, much brighter.',
    ratio: 2, ratioPhone: 1.25,
    controls: [{ k: 'T', label: 'Temperature', unit: 'K', min: 1000, max: 12000, by: 50, v: 4500 }], layers: [{ k: 'sun', label: 'Compare with the Sun, 5800 K', color: 'dim' }],
    draw(pl, s, p, run) {
      const ph = pl.w < 560, R = pl.h * (ph ? 0.15 : 0.24), cx = pl.w * (ph ? 0.8 : 0.14), cy = pl.h * (ph ? 0.24 : 0.46), g = glow(p.T), hot = FB.clamp((p.T - 800) / 3000, 0.25, 1), gr = pl.c.createRadialGradient(cx, cy, R * 0.7, cx, cy, R * 1.9);
      gr.addColorStop(0, `rgba(${g.join()},${0.5 * hot})`); gr.addColorStop(1, `rgba(${g.join()},0)`); pl.c.fillStyle = gr; pl.c.fillRect(cx - R * 2, cy - R * 2, R * 4, R * 4); pl.disc(cx, cy, R, { fill: `rgba(${g.join()},${0.35 + 0.65 * hot})`, stroke: null });
      const x0 = pl.w * (ph ? 0.08 : 0.3), x1 = pl.w * 0.97, yb = pl.h * 0.88, yt = pl.h * 0.08, NM = 2500, X = nm => x0 + (x1 - x0) * nm / NM, top = Math.max(planck(peak(p.T), p.T), run.show.sun && p.T < 9000 ? planck(500, 5800) : 0), Y = v => yb - (yb - yt) * v / top;
      for (let nm = 385; nm < 750; nm += 4) { const y = Y(planck(nm + 2, p.T)); pl.c.fillStyle = `rgba(${hue(nm + 2).join()},.75)`; pl.c.fillRect(X(nm), y, X(4) - X(0) + 0.6, yb - y); }
      const cur = T => { const pts = []; for (let nm = 60; nm <= NM; nm += 8) pts.push([X(nm), Y(planck(nm, T))]); return pts; }; if (run.show.sun) pl.path(cur(5800), C.dim, 1.5, { dash: [5, 5] }); pl.path(cur(p.T), C.ink, 3); pl.line(x0, yb, x1, yb, C.dim, 1.5);
      for (let nm = 0; nm <= NM; nm += 500) { pl.line(X(nm), yb, X(nm), yb + 6, C.dim, 1.5); if (!ph || nm !== 2000) pl.text(nm + (nm === NM ? ' nm' : ''), X(nm), yb + 18, { align: nm === NM ? 'right' : 'center', color: C.dim }); }
      const pk = peak(p.T); if (pk < NM) { pl.line(X(pk), Y(planck(pk, p.T)), X(pk), yb, C.F, 1.5, [5, 5]); pl.disc(X(pk), Y(planck(pk, p.T)), 9, { fill: C.F, w: 3 }); if (!run.thumb) pl.text(Math.round(pk) + ' nm', X(pk) + 14, Math.max(18, Y(planck(pk, p.T))), { weight: 650, halo: true }); }
    },
    drag(ph, x, y, pl, run) { const t = pl.w < 560, x0 = pl.w * (t ? 0.08 : 0.3), nm = (x - x0) / (pl.w * 0.97 - x0) * 2500; if (nm < 100) return false; run.p.T = FB.clamp(Math.round(2.898e6 / nm / 50) * 50, 1000, 12000); return true; },
    reads: [
      { label: 'Peak wavelength', unit: 'nm', dp: 0, color: 'x', f: (s, p) => peak(p.T) }, { label: 'Peak falls in the', f: (s, p) => { const n = peak(p.T); return n < 380 ? 'ultraviolet' : n > 750 ? 'infrared' : 'visible: ' + lightName(n); } },
      { label: 'Power from each square meter', color: 'f', f: (s, p) => FB.fixed(power(p.T) / 1e6, p.T < 3000 ? 2 : 1) + ' MW' }, { label: 'Compared with the Sun’s surface', color: 'f', f: (s, p) => FB.fixed(Math.pow(p.T / 5800, 4), 2) + ' times' },
    ],
    graphs: [{ label: 'Power', h: 190, draw(g, s, p) { g.axes([0, 12000], [0, 1200], { yl: 'Power from each square meter (MW)', xl: 'temperature (K)', nx: g.w < 500 ? 4 : 6 }); g.curve(T => power(T) / 1e6, 'qf'); g.dot(p.T, power(p.T) / 1e6, 'qf', 6); }, drag(ph, x, y, g, run) { run.p.T = FB.clamp(Math.round(g.at(x, y)[0] / 50) * 50, 1000, 12000); return true; } }],
    thumb: { p: { T: 5000 } },
    missions: [
      { id: 'four', q: 'Double the temperature of a glowing object. The power it gives off is multiplied by…', opts: ['2', '4', '16'], a: 2, set: { T: 6000 }, why: '$P=A\\sigma T^4$, and $2^4=16$. The temperature has to be in kelvins: going from 20 °C to 40 °C is nowhere near doubling.' },
      { id: 'peak', q: 'Double the temperature. The peak wavelength…', opts: ['doubles', 'halves', 'drops to a sixteenth'], a: 1, set: { T: 6000 }, why: 'Wien’s law, $\\lambda_{max}=b/T$. Hotter objects peak at shorter wavelengths, so blue stars are hotter than red ones.' },
      { id: 'sun', q: 'Find the temperature at which the peak sits at 500 nm.', check: (s, p) => Math.abs(peak(p.T) - 500) < 5, why: 'About 5800 K: the surface of the Sun. It peaks in the middle of the visible range. Our eyes developed under it.' },
    ],
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

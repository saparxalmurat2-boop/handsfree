/* Labs on heat and gases. */
(function (root) {
  'use strict';
  const FB = root.FB, C = FB.C, { tall, bars, note } = FB.parts;

  // ================= Gas behind a piston =================
  const NMOL = 0.2, Rg = 8.314, GAM = 5 / 3, Tof = (P, V) => P * V / (NMOL * Rg); // kPa times litres is joules
  const VMIN = 1, VMAX = 10, PMIN = 20, PMAX = 400;
  const LOCK = { P: 'Pressure', V: 'Volume', T: 'Temperature', Q: 'Insulated, no heat', free: 'Nothing' };
  /** Pressure after moving to volume V along the chosen kind of path. */
  const follow = (lock, P, V0, V) => lock === 'T' ? P * V0 / V : lock === 'Q' ? P * Math.pow(V0 / V, GAM) : P;
  /** Volume limits that keep the pressure on the diagram. */
  const limits = (lock, P, V) => { if (lock !== 'T' && lock !== 'Q') return [VMIN, VMAX]; const e = lock === 'T' ? 1 : 1 / GAM; return [Math.max(VMIN, V * Math.pow(P / PMAX, e)), Math.min(VMAX, V * Math.pow(P / PMIN, e))]; };
  FB.addLab({
    id: 'gas', title: 'Gas behind a piston', topics: ['t4', 't2', 't1', 't3', 't6'],
    blurb: 'Choose a kind of process, then drag the dot on the pressure–volume graph. The molecules, the work, and the heat follow.',
    ratio: 2.4, ratioPhone: 1.45, auto: true, keep: false, slow: false, dt: 1 / 240,
    controls: [
      { k: 'lock', label: 'Keep constant', options: Object.entries(LOCK).map(([k, t]) => [k, t]), v: 'T', live: true },
      { k: 'V', label: 'Volume', unit: 'L', min: VMIN, max: VMAX, by: 0.05, dp: 2, v: 4, live: true, when: p => p.lock !== 'V' }, { k: 'P', label: 'Pressure', unit: 'kPa', min: PMIN, max: PMAX, by: 1, v: 150, live: true, when: p => p.lock === 'V' || p.lock === 'free' },
    ],
    extra: { V0: 4, P0: 150, toV: null, toP: null }, // toV and toP: where a prediction sends the gas after a reset
    change(run, k) { const p = run.p, s = run.s; if (k === 'lock') { p.V = s.V; p.P = s.P; } if (k === 'V') { const [a, b] = limits(p.lock, s.P, s.V); p.V = FB.clamp(p.V, a, b); } },
    setup(p) {
      const g = FB.rng(5), mol = []; p.V = p.toV ?? p.V0; p.P = p.toP ?? p.P0; p.toV = p.toP = null; for (let i = 0; i < 120; i++) mol.push([g.next(), g.next(), g.gauss(), g.gauss()]);
      return { V: p.V0, P: p.P0, W: 0, Q: 0, U0: 1.5 * p.P0 * p.V0, path: [[p.V0, p.P0]], mol, hits: [], q: 0 };
    },
    step(s, p, dt, run) {
      const k = Math.min(1, dt / 0.07), cap = 9 * dt, V0 = s.V, P0 = s.P;
      if (p.lock !== 'V') s.V += FB.clamp((p.V - s.V) * k, -cap, cap);
      if (p.lock === 'V' || p.lock === 'free') s.P += FB.clamp((p.P - s.P) * k, -300 * dt, 300 * dt); else { s.P = follow(p.lock, P0, V0, s.V); p.P = s.P; }
      const dW = -(P0 + s.P) / 2 * (s.V - V0), dU = 1.5 * (s.P * s.V - P0 * V0); s.W += dW; s.Q += dU - dW; s.q += ((dU - dW) / dt - s.q) * 0.02;
      const L = s.path[s.path.length - 1]; if (Math.abs(L[0] - s.V) > 0.04 || Math.abs(L[1] - s.P) > 1.5) { s.path.push([s.V, s.P]); if (s.path.length > 4000) s.path.splice(1, 500); }
      if (run.calm === undefined) run.calm = FB.reducedMotion();
      if (run.calm) return;
      const v = 0.34 * Math.sqrt(Tof(s.P, s.V) / 300), w = s.V / VMAX * 2.4; // box is w wide and 1 tall
      for (const m of s.mol) {
        m[0] += m[2] * v * dt / w; m[1] += m[3] * v * dt;
        if (m[0] < 0) { m[0] = -m[0]; m[2] = Math.abs(m[2]); } if (m[0] > 1) { m[0] = Math.max(0, 2 - m[0]); m[2] = -Math.abs(m[2]); s.hits.push([m[1], run.t]); }
        if (m[1] < 0) { m[1] = -m[1]; m[3] = Math.abs(m[3]); } if (m[1] > 1) { m[1] = 2 - m[1]; m[3] = -Math.abs(m[3]); }
      }
      while (s.hits.length && run.t - s.hits[0][1] > 0.22) s.hits.shift();
    },
    draw(pl, s, p, run) {
      const ph = tall(pl), x0 = pl.w * 0.06, y0 = pl.h * 0.15, H = pl.h * 0.6, W = pl.w * (ph ? 0.72 : 0.7) * s.V / VMAX + 6, x1 = x0 + W, T = Tof(s.P, s.V), hot = FB.clamp((T - 150) / 700, 0, 1);
      const mix = (a, b, t) => `rgb(${a.map((u, i) => Math.round(u + (b[i] - u) * t)).join()})`, col = mix([91, 157, 255], [240, 113, 58], hot);
      pl.box(x0 + W / 2, y0 + H / 2, W, H, 0, { fill: mix([20, 30, 48], [56, 28, 18], hot), stroke: null, r: 0 });
      for (const m of s.mol) pl.disc(x0 + 6 + m[0] * (W - 12), y0 + 6 + m[1] * (H - 12), ph ? 3 : 3.6, { fill: col, stroke: null });
      const wall = p.lock === 'Q' ? '#7f828a' : C.ink, tw = p.lock === 'Q' ? 12 : 4;
      pl.path([[pl.w * (ph ? 0.8 : 0.78), y0 - tw / 2], [x0 - tw / 2, y0 - tw / 2], [x0 - tw / 2, y0 + H + tw / 2], [pl.w * (ph ? 0.8 : 0.78), y0 + H + tw / 2]], wall, tw);
      pl.box(x1 + 8, y0 + H / 2, 16, H - 2, 0, { fill: '#c9cbc7' }); pl.box(x1 + 16 + pl.w * 0.06, y0 + H / 2, pl.w * 0.12, 9, 0, { fill: '#8f9198' });
      for (const [y, t] of s.hits) pl.line(x1 - 2, y0 + 6 + y * (H - 12) - 6, x1 - 2, y0 + 6 + y * (H - 12) + 6, `rgba(255,255,255,${FB.clamp(1 - (run.t - t) / 0.22, 0, 1)})`, 4);
      if (Math.abs(s.q) > 6 && p.lock !== 'Q') { const n = 5, L = Math.min(34, 8 + Math.abs(s.q) * 0.05), into = s.q > 0; for (let i = 0; i < n; i++) { const X = x0 + W * (i + 0.5) / n; pl.arrow(X, into ? y0 + H + 14 + L : y0 + H + 12, 0, into ? L : -L, C.F, '', { w: 4 }); } pl.text(into ? 'heat in' : 'heat out', x0 + W / 2, y0 + H + 62 > pl.h - 8 ? pl.h - 10 : y0 + H + 62, { align: 'center', halo: true }); }
      if (!run.thumb) { pl.text(FB.fixed(T, 0) + ' K', x1 + pl.w * 0.15, y0 + H / 2 - 12, { size: 20, weight: 700 }); pl.text(FB.fixed(s.V, 2) + ' L', x1 + pl.w * 0.15, y0 + H / 2 + 12, { color: C.dim }); }
    },
    reads: [
      { label: 'Temperature', unit: 'K', dp: 0, f: s => Tof(s.P, s.V) }, { label: 'Pressure', unit: 'kPa', dp: 0, f: s => s.P },
      { label: 'Internal energy', unit: 'J', dp: 0, color: 'v', f: s => 1.5 * s.P * s.V }, { label: 'Typical molecular speed (helium)', unit: 'm/s', dp: 0, color: 'v', f: s => Math.sqrt(3 * Rg * Tof(s.P, s.V) / 0.004) },
    ],
    graphs: [
      { label: 'Pressure against volume', h: 320, draw(g, s, p) {
        g.axes([0, VMAX], [0, PMAX], { yl: 'Pressure (kPa)', xl: 'volume (L)' });
        for (const T of [150, 300, 600, 1200]) { g.curve(v => NMOL * Rg * T / v, 'rule', { from: 0.6, w: 1.5 }); const v = Math.sqrt(NMOL * Rg * T / 24); if (v < 9.4) g.lab(T + ' K', g.X(Math.min(9.1, v + 0.3)), g.Y(NMOL * Rg * T / Math.min(9.1, v + 0.3)) - 11, { color: FB.ink('ink2'), halo: true }); }
        const [a, b] = limits(p.lock, s.P, s.V); if (p.lock === 'P') g.curve([[VMIN, s.P], [VMAX, s.P]], 'ink2', { w: 1.25, dash: [4, 4] }); if (p.lock === 'V') g.curve([[s.V, PMIN], [s.V, PMAX]], 'ink2', { w: 1.25, dash: [4, 4] }); if (p.lock === 'T' || p.lock === 'Q') g.curve(v => follow(p.lock, s.P, s.V, v), 'ink2', { w: 1.25, dash: [4, 4], from: a, to: b });
        g.curve(s.path.concat([[s.V, s.P]]), 'qx', { w: 2.5, fill: true }); g.dot(s.path[0][0], s.path[0][1], 'ink2', 4); g.dot(s.V, s.P, 'qx', 9);
      }, drag(ph, x, y, g, run) {
        const p = run.p, s = run.s, [V, P] = g.at(x, y), [a, b] = limits(p.lock, s.P, s.V);
        if (p.lock !== 'V') p.V = FB.clamp(V, a, b); if (p.lock === 'V' || p.lock === 'free') p.P = FB.clamp(P, PMIN, PMAX); return 'play';
      } },
      { label: 'Energy since the start', h: 320, draw(g, s) { const it = [['heat in, Q', s.Q, 'qf'], ['work on gas, W', s.W, 'qx'], ['change in U', s.Q + s.W, 'qv']].map(([label, v, color]) => ({ label, v, color, dp: 0 })), m = Math.max(100, ...it.map(i => Math.abs(i.v) * 1.18)), [lo, hi] = FB.niceRange(-m, m, true); bars(g, { yl: 'Energy since the start (J)', lo, hi, items: it }); } },
    ],
    thumb: { p: { V0: 6, P0: 100 }, t: 1 },
    missions: [
      { id: 'iso', q: 'Squeeze the gas slowly while its temperature stays constant. Heat flows…', opts: ['into the gas', 'out of the gas', 'neither way'], a: 1, set: { lock: 'T', V0: 8, P0: 80, toV: 3 }, wait: 1.6, why: 'Constant temperature means constant internal energy for an ideal gas, so $0=Q+W$. You did positive work on it, and exactly that much left as heat.' },
      { id: 'adi', q: 'Now let it expand with no heat flowing at all. Its temperature…', opts: ['rises', 'falls', 'stays the same'], a: 1, set: { lock: 'Q', V0: 2.5, P0: 300, toV: 7.5 }, wait: 1.6, why: 'The gas pushes the piston out and pays for that work with its own internal energy: $\\Delta U=W<0$. On the graph the path is steeper than an isotherm, so it crosses down to colder ones.' },
      { id: 'cpcv', q: 'Give the gas 300 J of heat, first with the piston locked, then with it free to move at constant pressure. Which time does it end up hotter?', opts: ['With the piston locked', 'With the piston free', 'The same both times'], a: 0, seq: [{ lock: 'V', V0: 4, P0: 150, toP: 200 }, { lock: 'P', V0: 4, P0: 150, toV: 4.8 }], wait: 1.5, why: 'Locked, all 300 J becomes internal energy. Free to move, the gas spends 120 J of it pushing the piston, and only 180 J is left to warm it.' },
      { id: 'cycle', q: 'Take the gas around a loop, back to its starting point, so that it does at least 100 J of net work.', hint: 'Go around clockwise: expand along the top, come back along the bottom.', check: s => s.path.length > 25 && s.W <= -100 && Math.abs(s.V - s.path[0][0]) < 0.2 && Math.abs(s.P - s.path[0][1]) < 8, why: 'Back at the start, $\\Delta U=0$. The net work done is the area inside the loop, and the same amount of net heat went in. That is a heat engine.' },
    ],
  });

  // ================= Two blocks and a rod =================
  const MAT = { water: { c: 4186, n: 'Water' }, al: { c: 900, n: 'Aluminum' }, cu: { c: 385, n: 'Copper' } };
  const COND = { 400: 'Copper', 50: 'Steel', 0.8: 'Glass' };
  const rate = (s, p) => p.kr * p.Ar * 1e-4 * (s.T1 - s.T2) / (p.Lr / 100);
  const Tf = p => { const a = p.m1 * MAT[p.c1].c, b = p.m2 * MAT[p.c2].c; return (a * p.Ta + b * p.Tb) / (a + b); };
  FB.addLab({
    id: 'heat', title: 'Heat on the move', topics: ['t5', 't3', 't6', 't1'],
    blurb: 'Two bodies at different temperatures, joined by a rod. Choose what they’re made of and watch them settle on one temperature.',
    go: 'Connect them', ratio: 2.3, ratioPhone: 1.35, dt: 0.25, speed: 40,
    controls: [
      { k: 'c1', label: 'Left', options: Object.entries(MAT).map(([k, m]) => [k, m.n]), v: 'cu' }, { k: 'm1', label: 'Left, mass', unit: 'kg', min: 0.2, max: 2, by: 0.1, v: 1 }, { k: 'Ta', label: 'Left, temperature', unit: '°C', min: 0, max: 100, by: 1, v: 95 },
      { k: 'c2', label: 'Right', options: Object.entries(MAT).map(([k, m]) => [k, m.n]), v: 'al' }, { k: 'm2', label: 'Right, mass', unit: 'kg', min: 0.2, max: 2, by: 0.1, v: 1 }, { k: 'Tb', label: 'Right, temperature', unit: '°C', min: 0, max: 100, by: 1, v: 10 },
      { k: 'kr', label: 'Rod', options: Object.entries(COND).map(([k, n]) => [+k, n]).sort((a, b) => b[0] - a[0]), v: 400, live: true }, { k: 'Lr', label: 'Length of the rod', unit: 'cm', min: 4, max: 30, by: 1, v: 10, live: true }, { k: 'Ar', label: 'Cross-section of the rod', unit: 'cm^2', min: 1, max: 12, by: 1, v: 6, live: true },
    ],
    setup: p => ({ T1: p.Ta, T2: p.Tb, S1: 0, S2: 0, ph: 0 }),
    step(s, p, dt) { const q = rate(s, p) * dt, a = p.m1 * MAT[p.c1].c, b = p.m2 * MAT[p.c2].c; s.S1 += a * Math.log((s.T1 - q / a + 273.15) / (s.T1 + 273.15)); s.S2 += b * Math.log((s.T2 + q / b + 273.15) / (s.T2 + 273.15)); s.T1 -= q / a; s.T2 += q / b; s.ph += dt / 40; },
    over: (s, p, run) => run.t > 3600, window: 300,
    draw(pl, s, p, run) {
      const ph = tall(pl), cy = pl.h * 0.52, g = FB.rng(3), col = T => { const t = FB.clamp(T / 100, 0, 1); return `rgb(${[[70, 112, 178], [240, 113, 58]].reduce((a, b) => a.map((u, i) => Math.round(u + (b[i] - u) * t))).join()})`; };
      const size = m => Math.min(pl.h * 0.74, pl.w * 0.3) * Math.cbrt(m / 2), g1 = size(p.m1), g2 = size(p.m2), gapx = pl.w * (0.1 + 0.18 * p.Lr / 30) * (ph ? 0.8 : 1), cx = pl.w / 2, x1 = cx - gapx / 2, x2 = cx + gapx / 2, th = 6 + 18 * Math.sqrt(p.Ar / 12);
      const gr = pl.c.createLinearGradient(-gapx / 2, 0, gapx / 2, 0); gr.addColorStop(0, col(s.T1)); gr.addColorStop(1, col(s.T2)); pl.box(cx, cy, gapx + 6, th * 2, 0, { fill: gr, stroke: C.bg, r: 0 });
      const body = (x, w, T, mat, name, m) => {
        pl.box(x, cy, w, w, 0, { fill: '#1b1d21', stroke: col(T), lw: 3, r: mat === 'water' ? 14 : 3 });
        const n = mat === 'water' ? 7 : 6, a = 0.7 + 3.4 * Math.sqrt((T + 40) / 140), step = (w - 26) / (n - 1);
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const f1 = 9 + g.next() * 7, f2 = 9 + g.next() * 7, p1 = g.next() * 6.3, t = run.time / 40; pl.disc(x - w / 2 + 13 + i * step + a * Math.sin(f1 * t + p1), cy - w / 2 + 13 + j * step + a * Math.cos(f2 * t + p1), Math.max(2.2, step * 0.2), { fill: col(T), stroke: null }); }
        pl.text(FB.fixed(T, 1) + ' °C', x, cy - w / 2 - 14, { align: 'center', size: 17, weight: 700 }); pl.text(`${FB.dec(m)} kg ${name}`, x, cy + w / 2 + 16, { align: 'center', color: C.dim });
      };
      body(x1 - g1 / 2, g1, s.T1, p.c1, MAT[p.c1].n.toLowerCase(), p.m1); body(x2 + g2 / 2, g2, s.T2, p.c2, MAT[p.c2].n.toLowerCase(), p.m2);
      const q = rate(s, p); if (Math.abs(q) > 0.3) { const L = Math.min(gapx * 0.7, 18 + 14 * Math.log(1 + Math.abs(q))); pl.arrow(cx - Math.sign(q) * L / 2, cy, Math.sign(q) * L, 0, C.ink, '', { w: 4 }); pl.text(FB.fixed(Math.abs(q), q < 10 ? 1 : 0) + ' W', cx, cy + th + 18, { align: 'center', halo: true, weight: 650 }); }
    },
    reads: [
      { label: 'Heat flowing along the rod', unit: 'W', dp: 1, color: 'f', f: (s, p) => Math.abs(rate(s, p)) }, { label: 'Where they will settle', unit: '°C', dp: 1, f: (s, p) => Tf(p) },
      { label: 'Heat moved so far', unit: 'kJ', dp: 2, color: 'f', f: (s, p) => Math.abs(p.Ta - s.T1) * p.m1 * MAT[p.c1].c / 1000 }, { label: 'Total entropy change', unit: 'J/K', dp: 2, f: s => s.S1 + s.S2 },
    ],
    graphs: [{ label: 'Temperature', unit: '°C', series: [{ label: 'left', color: 'qf', f: s => s.T1 }, { label: 'right', color: 'qx', f: s => s.T2 }] }, { label: 'Entropy change', unit: 'J/K', series: [{ label: 'left', color: 'qf', f: s => s.S1 }, { label: 'right', color: 'qx', f: s => s.S2 }, { label: 'total', color: 'ink', f: s => s.S1 + s.S2 }] }],
    thumb: { p: {}, t: 30 },
    missions: [
      { id: 'mix', q: 'One kilogram of copper at 100 °C meets one kilogram of water at 20 °C. They settle at…', opts: ['60 °C, halfway', 'much closer to 20 °C', 'much closer to 100 °C'], a: 1, set: { c1: 'cu', m1: 1, Ta: 100, c2: 'water', m2: 1, Tb: 20, kr: 400, Lr: 4, Ar: 12 }, wait: 340, why: 'The same heat leaves the copper as enters the water, but water needs almost 11 times as much per degree. $m_1c_1\\Delta T_1=-m_2c_2\\Delta T_2$ gives 26.7 °C.' },
      { id: 'len', q: 'Make the rod twice as long. At the start, heat flows…', opts: ['twice as fast', 'half as fast', 'at the same rate'], a: 1, seq: [{ c1: 'cu', m1: 1, Ta: 95, c2: 'al', m2: 1, Tb: 10, kr: 400, Lr: 10, Ar: 6 }, { Lr: 20 }], wait: 60, why: '$\\dfrac{Q}{\\Delta t}=\\dfrac{kA\\Delta T}{L}$. The same temperature drop is spread over twice the distance. Doubling the area would do the opposite.' },
      { id: 'ent', q: 'As heat flows from hot to cold, the hot body’s entropy falls and the cold body’s rises. The total…', opts: ['falls', 'stays the same', 'rises'], a: 2, set: { c1: 'cu', m1: 1, Ta: 95, c2: 'al', m2: 1, Tb: 10, kr: 400, Lr: 5, Ar: 12 }, wait: 160, why: 'The same heat means more entropy at a lower temperature, so the cold body gains more than the hot body loses. The total stops rising exactly when the temperatures match, and nothing ever makes it go back.' },
      { id: 'even', q: 'Find masses that make copper at 100 °C and aluminum at 0 °C settle within 1° of 50 °C.', hint: 'You need equal $mc$.', check: (s, p) => ((p.c1 === 'cu' && p.c2 === 'al' && p.Ta === 100 && p.Tb === 0) || (p.c1 === 'al' && p.c2 === 'cu' && p.Ta === 0 && p.Tb === 100)) && Math.abs(Tf(p) - 50) < 1, why: 'Halfway only happens when both need the same heat per degree. Copper’s specific heat is less than half of aluminum’s, so you need about 2.3 times the mass.' },
    ],
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

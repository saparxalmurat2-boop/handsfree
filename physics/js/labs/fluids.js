/* Labs on oscillations and fluids. */
(function (root) {
  'use strict';
  const FB = root.FB, C = FB.C, { tall, snap, bars, fbd, floor, note } = FB.parts, RAD = FB.RAD, G = 9.8;

  // ================= Oscillators =================
  // One coordinate q: metres for the spring, radians for the others.
  const osc = p => {
    if (p.kind === 'spring') return { acc: q => -p.k / p.ms * q, T: 2 * Math.PI * Math.sqrt(p.ms / p.k), K: v => p.ms * v * v / 2, U: q => p.k * q * q / 2, A: p.A };
    const A = p.deg * RAD;
    if (p.kind === 'pendulum') return { acc: q => -p.g / p.L * Math.sin(q), T: 2 * Math.PI * Math.sqrt(p.L / p.g), K: v => p.ms * (p.L * v) ** 2 / 2, U: q => p.ms * p.g * p.L * (1 - Math.cos(q)), A };
    const d = p.d * p.L, I = p.ms * (p.L * p.L / 12 + d * d);
    return { acc: q => -p.ms * p.g * d / I * Math.sin(q), T: 2 * Math.PI * Math.sqrt(I / (p.ms * p.g * d)), K: v => I * v * v / 2, U: q => p.ms * p.g * d * (1 - Math.cos(q)), A };
  };
  const isS = p => p.kind === 'spring';
  FB.addLab({
    id: 'oscillator', title: 'Oscillators', topics: ['m7.3', 'm7.2', 'm7.1', 'm7.4', 'm7.P', 'm2.8'],
    blurb: 'A block on a spring, a pendulum, and a swinging rod, with position, velocity, and acceleration drawn as they happen.',
    go: 'Release', ratio: 2, ratioPhone: 1.15, window: 6,
    controls: [
      { k: 'kind', label: 'Oscillator', options: [['spring', 'Spring'], ['pendulum', 'Pendulum'], ['rod', 'Rod']], v: 'spring' },
      { k: 'ms', label: 'Mass', unit: 'kg', min: 0.5, max: 6, by: 0.5, v: 2 },
      { k: 'k', label: 'Spring constant', unit: 'N/m', min: 5, max: 100, by: 1, v: 40, when: isS },
      { k: 'A', label: 'Amplitude', unit: 'm', min: 0.05, max: 0.5, by: 0.01, v: 0.3, when: isS },
      { k: 'L', label: 'Length', unit: 'm', min: 0.2, max: 2, by: 0.01, v: 1, when: p => !isS(p) },
      { k: 'd', label: 'Pivot to center, as a fraction of the length', unit: '', min: 0.05, max: 0.5, by: 0.01, v: 0.5, when: p => p.kind === 'rod' },
      { k: 'deg', label: 'Release angle', unit: '°', min: 2, max: 90, by: 1, v: 15, when: p => !isS(p) },
      { k: 'g', label: 'Gravity', options: [[9.8, 'Earth'], [1.6, 'Moon']], v: 9.8, when: p => !isS(p) },
    ],
    layers: [{ k: 'v', label: 'Velocity', color: 'v' }, { k: 'F', label: 'Restoring force', color: 'F' }, { k: 'ref', label: 'Reference circle', color: 'dim', on: false }],
    setup: p => ({ q: osc(p).A, w: 0, T: 0, last: -1 }),
    step(s, p, dt, run) {
      const o = osc(p), k1 = o.acc(s.q), qm = s.q + s.w * dt / 2, wm = s.w + k1 * dt / 2, k2 = o.acc(qm), wm2 = s.w + k2 * dt / 2, k3 = o.acc(s.q + wm * dt / 2), w4 = s.w + k3 * dt, k4 = o.acc(s.q + wm2 * dt);
      const q = s.q + dt * (s.w + 2 * wm + 2 * wm2 + w4) / 6;
      if (s.q > 0 && q <= 0) { const t = run.t + dt * s.q / (s.q - q); if (s.last >= 0) s.T = t - s.last; s.last = t; }
      s.q = q; s.w += dt * (k1 + 2 * k2 + 2 * k3 + k4) / 6;
    },
    draw(pl, s, p, run) {
      const ph = tall(pl), o = osc(p);
      if (isS(p)) {
        const cx = pl.w * (ph ? 0.56 : 0.52), k = pl.w * (ph ? 0.72 : 0.68), y = pl.h * (run.show.ref ? 0.72 : 0.62), S = Math.min(80, pl.h * 0.2) * (0.62 + 0.38 * Math.cbrt(p.ms / 2)), wall = pl.w * 0.05;
        pl.surface(wall, y, pl.w - 10, y); pl.line(wall, y, wall, y - 100, C.dim, 4);
        for (const q of run.flashes(0.05).slice(-24)) pl.box(cx + q.q * k, y - S / 2 - 1, S, S, 0, { fill: '#33363c', stroke: '#0e0f11' });
        const x = cx + s.q * k; pl.line(cx, y + 4, cx, y + 16, C.ink, 2); pl.text('0', cx, y + 28, { align: 'center' });
        for (const a of [-p.A, p.A]) { pl.line(cx + a * k, y + 4, cx + a * k, y + 12, C.dim, 1.5); pl.text((a < 0 ? '−' : '') + FB.dec(p.A, 2) + ' m', cx + a * k, y + 28, { align: 'center', color: C.dim }); }
        pl.spring(wall, y - S / 2, x - S / 2, y - S / 2, { amp: Math.min(16, S * 0.24), n: 13, color: '#c9cbcf', w: 2.5 });
        pl.box(x, y - S / 2 - 1, S, S, 0, {}); pl.text(FB.dec(p.ms), x, y - S / 2, { color: '#121316', align: 'center', weight: 700, size: 15 });
        const F = -p.k * s.q, wn = 2 * Math.PI / o.T;
        if (run.show.F) pl.arrow(x + Math.sign(F) * S / 2, y - S * 0.9, F * 90 / Math.max(6, p.k * p.A), 0, C.F, Math.abs(F) > 0.12 * p.k * p.A ? 'F_s' : '', { w: 4 });
        if (run.show.v) pl.arrow(x, y - S - 18, s.w * 90 / (wn * p.A), 0, C.v, Math.abs(s.w) > 0.12 * wn * p.A ? 'v' : '', { w: 4 });
        if (run.show.ref) { const R = p.A * k, cy = Math.max(R * 0.32 + 10, y - S - 40 - Math.min(R, pl.h * 0.3)), r = Math.min(R, cy - 8), a = 2 * Math.PI * run.time / o.T; const c = pl.c; c.beginPath(); c.ellipse(cx, cy, R, r, 0, 0, 7); c.strokeStyle = C.dim; c.lineWidth = 1.5; c.stroke(); const X = cx + R * Math.cos(a), Y = cy - r * Math.sin(a); pl.line(cx, cy, X, Y, C.dim, 1.5); pl.line(X, Y, x, y - S, C.faint, 1, [4, 4]); pl.disc(X, Y, 6, { fill: C.x }); }
        return;
      }
      const cx = pl.w / 2, cy = pl.h * 0.1, sc = pl.h * 0.8 / 2, R = p.L * sc;
      pl.surface(cx + 60, cy - 6, cx - 60, cy - 6);
      if (p.kind === 'pendulum') {
        for (const q of run.flashes(0.06).slice(-30)) pl.disc(cx + R * Math.sin(q.q), cy + R * Math.cos(q.q), 9 + p.ms, { fill: '#33363c' });
        const x = cx + R * Math.sin(s.q), y = cy + R * Math.cos(s.q); pl.line(cx, cy, cx, cy + R + 16, C.faint, 1, [4, 4]); pl.line(cx, cy, x, y, C.ink, 1.5);
        const wm = 2 * Math.PI / o.T * o.A || 1;
        if (run.show.F) { const f = -Math.sin(s.q) / Math.max(0.05, Math.sin(o.A)) * 70; pl.arrow(x, y, f * Math.cos(s.q), f * Math.sin(s.q), C.F, Math.abs(f) > 12 ? 'F' : '', { w: 4 }); }
        if (run.show.v) { const f = s.w / wm * 80; pl.arrow(x, y, f * Math.cos(s.q), f * Math.sin(s.q), C.v, Math.abs(f) > 12 ? 'v' : '', { w: 4, side: 0.8 }); }
        pl.ball(x, y, 9 + p.ms);
      } else {
        const up = p.L / 2 - p.d * p.L, cyr = cy + up * sc + 10;
        const rod = (a, fill) => { const m = p.d * p.L * sc; pl.box(cx + m * Math.sin(a), cyr + m * Math.cos(a), 16, p.L * sc, -a, { fill, r: 3 }); };
        for (const q of run.flashes(0.08).slice(-24)) rod(q.q, '#33363c');
        rod(s.q, C.ink); const m = p.d * p.L * sc; pl.disc(cx + m * Math.sin(s.q), cyr + m * Math.cos(s.q), 5, { fill: C.x }); pl.disc(cx, cyr, 6, { fill: C.bg, stroke: C.F, w: 3 });
        if (!run.thumb) note(pl, 'Orange ring: pivot. Blue dot: center of mass.');
      }
    },
    drag(ph, x, y, pl, run) {
      const p = run.p;
      if (isS(p)) p.A = FB.clamp(Math.round(Math.abs(x - pl.w * (tall(pl) ? 0.56 : 0.52)) / (pl.w * (tall(pl) ? 0.72 : 0.68)) * 100) / 100, 0.05, 0.5);
      else p.deg = FB.clamp(Math.round(Math.abs(Math.atan2(x - pl.w / 2, y - pl.h * 0.1)) / RAD), 2, 90);
      return 'reset';
    },
    reads: [
      { label: 'Period, small swings', unit: 's', dp: 3, f: (s, p) => osc(p).T }, { label: 'Period, timed here', unit: 's', dp: 3, f: s => s.T ? FB.fixed(s.T, 3) + ' s' : 'wait two swings' },
      { label: 'Kinetic energy', unit: 'J', dp: 3, color: 'v', f: (s, p) => osc(p).K(s.w) }, { label: 'Potential energy', unit: 'J', dp: 3, color: 'x', f: (s, p) => osc(p).U(s.q) },
    ],
    graphs: [
      { label: 'Position (m, or rad)', h: 132, series: [{ label: 'x', color: 'qx', f: s => s.q }] },
      { label: 'Velocity (m/s, or rad/s)', h: 132, series: [{ label: 'v', color: 'qv', f: s => s.w }] },
      { label: 'Acceleration (m/s², or rad/s²)', h: 132, series: [{ label: 'a', color: 'qa', f: (s, p) => osc(p).acc(s.q) }] },
      { label: 'Energy', unit: 'J', h: 132, series: [{ label: 'kinetic', color: 'qv', f: (s, p) => osc(p).K(s.w) }, { label: 'potential', color: 'qx', f: (s, p) => osc(p).U(s.q) }] },
    ],
    thumb: { p: { kind: 'pendulum', deg: 38, L: 1.6 }, t: 1.62, show: { F: false } },
    missions: [
      { id: 'amp', q: 'Double the spring’s amplitude. The period…', opts: ['doubles', 'gets shorter', 'doesn’t change'], a: 2, seq: [{ kind: 'spring', ms: 2, k: 40, A: 0.15 }, { A: 0.3 }], wait: 3, why: 'Twice as far to go, but twice the force at every matching point, so twice the speed. $T=2\\pi\\sqrt{m/k}$ has no amplitude in it. That’s what makes the motion simple harmonic.' },
      { id: 'mass', q: 'Two pendulums have the same length and different masses. The heavier one swings…', opts: ['faster', 'slower', 'in the same time'], a: 2, seq: [{ kind: 'pendulum', ms: 1, L: 1, deg: 15, g: 9.8 }, { ms: 6 }], wait: 3.2, why: 'Gravity supplies the restoring force, so mass appears on both sides of $F=ma$ and cancels. A spring’s force doesn’t depend on the mass, so there the mass matters.' },
      { id: 'two', q: 'Build a pendulum with a period of 2.00 s on Earth, within 0.01 s.', hint: '$L=gT^2/4\\pi^2$. Keep the angle small.', check: (s, p) => p.kind === 'pendulum' && p.g === 9.8 && s.T > 0 && Math.abs(s.T - 2) < 0.01, why: 'It takes about 0.99 m. The meter was nearly defined as the length of this pendulum.' },
      { id: 'big', q: 'Release the pendulum from 80° and compare its period with the formula. It’s…', opts: ['longer than the formula says', 'shorter', 'the same'], a: 0, set: { kind: 'pendulum', ms: 2, L: 1, deg: 80, g: 9.8 }, wait: 5, why: 'The formula swaps $\\sin\\theta$ for $\\theta$. At big angles $\\sin\\theta<\\theta$, so the real restoring torque is weaker and the swing takes about 14% longer.' },
      { id: 'rod', q: 'For a 1 m rod, find the pivot position that swings fastest.', hint: 'Try fractions between 0.2 and 0.4.', check: (s, p) => p.kind === 'rod' && Math.abs(p.L - 1) < 0.005 && p.d >= 0.27 && p.d <= 0.31 && s.T > 0, why: 'The shortest period comes with the pivot $L/\\sqrt{12}\\approx0.29L$ from the center, where $I_{cm}=md^2$. Closer in, gravity has too little lever arm. Farther out, there’s too much rotational inertia.' },
    ],
  });

  // ================= Flow in a pipe =================
  const flow = p => {
    const A1 = Math.PI * (p.d1 / 200) ** 2, A2 = Math.PI * (p.d2 / 200) ** 2, v2 = p.v1 * A1 / A2, P1 = p.P1 * 1000;
    return { A1, A2, v1: p.v1, v2, Q: A1 * p.v1, P1, P2: P1 + 500 * (p.v1 ** 2 - v2 ** 2) - 1000 * G * p.h };
  };
  FB.addLab({
    id: 'pipe', title: 'Water in a pipe', topics: ['f4', 'f2'],
    blurb: 'Squeeze the pipe, raise it, and watch the speed and pressure answer. The dye lines are drawn at equal times.',
    ratio: 1.9, ratioPhone: 1.1, keep: false, slow: false,
    controls: [
      { k: 'v1', label: 'Speed on the left', unit: 'm/s', min: 0.2, max: 3, by: 0.1, v: 1.2, live: true },
      { k: 'd1', label: 'Diameter on the left', unit: 'cm', min: 4, max: 12, by: 0.5, v: 10, live: true },
      { k: 'd2', label: 'Diameter on the right', unit: 'cm', min: 3, max: 12, by: 0.5, v: 6, live: true },
      { k: 'h', label: 'Rise', unit: 'm', min: -1, max: 1, by: 0.05, v: 0, live: true },
      { k: 'P1', label: 'Gauge pressure on the left', unit: 'kPa', min: 5, max: 40, by: 0.5, v: 16, live: true },
    ],
    setup: () => ({ dye: [], c: 0 }),
    dt: 1 / 120,
    step(s, p, dt) {
      if (!s.dye.length) for (let i = 0; i < 40; i++) s.dye.push(i / 40); // positions as a fraction of the drawn pipe
      const w = u => FB.clamp((u - 0.4) / 0.2, 0, 1), f = flow(p);
      s.dye = s.dye.map(u => { const k = w(u), e = k * k * (3 - 2 * k), d = p.d1 + (p.d2 - p.d1) * e; return u + p.v1 * (p.d1 / d) ** 2 * dt * 0.09; }).filter(u => u < 1);
      s.c += dt; if (s.c > 0.42) { s.c = 0; s.dye.unshift(0); } if (!isFinite(f.v2)) s.dye = [];
    },
    draw(pl, s, p, run) {
      const f = flow(p), x0 = 0, L = pl.w, k = pl.h * 0.021, midY = pl.h * 0.7, rise = p.h * pl.h * 0.16;
      const e = u => { const t = FB.clamp((u - 0.4) / 0.2, 0, 1); return t * t * (3 - 2 * t); }, cy = u => midY - rise * e(u), hh = u => (p.d1 + (p.d2 - p.d1) * e(u)) * k / 2 * 1.35;
      const up = [], dn = []; for (let i = 0; i <= 60; i++) { const u = i / 60; up.push([x0 + u * L, cy(u) - hh(u)]); dn.push([x0 + u * L, cy(u) + hh(u)]); }
      pl.path([...up, ...dn.slice().reverse()], null, 0, { close: true, fill: '#20344f' });
      for (const u of s.dye) pl.line(x0 + u * L, cy(u) - hh(u) + 2, x0 + u * L, cy(u) + hh(u) - 2, '#9cc4ff', 2);
      pl.path(up, C.ink, 3); pl.path(dn, C.ink, 3);
      // Standpipes: water climbs to a height P / rho g.
      const col = (u, P, name) => {
        const x = x0 + u * L, y = cy(u) - hh(u), m = P / (1000 * G), top = y - Math.max(0, m) * pl.h * 0.21, w = 9;
        pl.box(x, (y + 4) / 2, w * 2 + 4, y + 4, 0, { fill: C.bg, stroke: C.dim, r: 0 });
        if (P > 0) pl.box(x, (Math.max(4, top) + y + 4) / 2, w * 2, y + 4 - Math.max(4, top), 0, { fill: '#2f5f9e', stroke: null, r: 0 });
        pl.math(name, x + 30, Math.max(24, P > 0 ? top + 4 : y - 14)); pl.text(P < 0 ? 'below atmospheric' : FB.fixed(P / 1000, 1) + ' kPa', x + 44, Math.max(24, P > 0 ? top + 4 : y - 14), { halo: true });
      };
      col(0.18, f.P1, 'P_1'); col(tall(pl) ? 0.68 : 0.74, f.P2, 'P_2');
      const kv = pl.w * 0.045; pl.arrow(L * 0.05, cy(0), f.v1 * kv, 0, C.v, 'v_1', { w: 4 }); pl.arrow(L * 0.64, cy(1), Math.min(f.v2 * kv, L * 0.3), 0, C.v, 'v_2', { w: 4 });
    },
    reads: [
      { label: 'Speed on the right', unit: 'm/s', dp: 2, color: 'v', f: (s, p) => flow(p).v2 }, { label: 'Pressure on the right', unit: 'kPa', dp: 1, color: 'f', f: (s, p) => flow(p).P2 / 1000 },
      { label: 'Flow rate, both sides', unit: 'L/s', dp: 2, f: (s, p) => flow(p).Q * 1000 }, { label: 'Pressure drop', unit: 'kPa', dp: 1, color: 'f', f: (s, p) => (flow(p).P1 - flow(p).P2) / 1000 },
    ],
    graphs: [{ label: 'Energy per cubic meter', draw(g, s, p) { const f = flow(p), it = [['P₁', f.P1, 'qf'], ['½ρv₁²', 500 * f.v1 ** 2, 'qv'], ['P₂', f.P2, 'qf'], ['½ρv₂²', 500 * f.v2 ** 2, 'qv'], ['ρgh', 1000 * G * p.h, 'qx']].map(([label, v, color]) => ({ label, v: v / 1000, color, dp: 1 })); const vs = it.map(i => i.v), [a, b] = FB.niceRange(Math.min(0, ...vs) * 1.15, Math.max(...vs) * 1.15, true); bars(g, { yl: 'Energy per cubic meter (kJ/m³)', lo: a, hi: b, items: it }); } }],
    thumb: { p: { d2: 5, P1: 17 }, t: 2 },
    missions: [
      { id: 'fast', q: 'The pipe narrows from 10 cm to 5 cm across. The water in the narrow part moves…', opts: ['half as fast', 'twice as fast', 'four times as fast'], a: 2, set: { v1: 0.8, d1: 10, d2: 5, h: 0, P1: 16 }, wait: 1.2, why: 'The same volume has to pass every second: $A_1v_1=A_2v_2$. Half the diameter is a quarter of the area.' },
      { id: 'low', q: 'In the narrow part, the pressure is…', opts: ['higher, because the water is squeezed', 'lower', 'the same'], a: 1, set: { v1: 1.2, d1: 10, d2: 6, h: 0, P1: 16 }, wait: 1.2, why: 'The water speeds up as it enters the narrow part, so something pushed it forward: the pressure behind it must be higher than the pressure ahead. That’s Bernoulli’s equation as a statement about energy.' },
      { id: 'even', q: 'Raise the right side, then make the pressure the same on both ends (within 0.2 kPa).', hint: 'Going up costs pressure. Slowing down gives some back.', check: (s, p) => p.h >= 0.1 && Math.abs(flow(p).P1 - flow(p).P2) < 200, why: 'Widening the pipe slows the water, and that drop in $\\tfrac12\\rho v^2$ pays for the rise $\\rho g h$.' },
    ],
  });

  // ================= Floating =================
  const SIDE = 0.2, VOL = SIDE ** 3; // a 20 cm cube, 8 litres
  const buoy = (s, p) => { const sub = FB.clamp((SIDE / 2 - s.y) / SIDE, 0, 1); return { sub, Fb: p.rf * VOL * sub * G, W: p.rb * VOL * G }; };
  FB.addLab({
    id: 'float', title: 'Sink or float', topics: ['f3', 'f1', 'f2'],
    blurb: 'Pull the block under and let go. Change either density and see where it settles.',
    go: 'Let go', ratio: 1.7, ratioPhone: 1, window: 6,
    controls: [
      { k: 'rb', label: 'Density of the block', unit: 'kg/m^3', min: 100, max: 3000, by: 50, v: 600, live: true },
      { k: 'rf', label: 'Fluid', options: [[800, 'Oil'], [1000, 'Water'], [1260, 'Glycerin']], v: 1000, live: true },
    ],
    extra: { y0: -0.42 }, layers: [{ k: 'F', label: 'Forces', color: 'F' }],
    setup: p => ({ y: p.y0, v: 0, N: 0 }), // y: height of the block's centre above the surface
    step(s, p, dt) {
      const b = buoy(s, p), m = p.rb * VOL, ma = m + 0.5 * p.rf * VOL * b.sub; // moving water comes along
      const drag = 9 * s.v * b.sub * p.rf / 1000 + 60 * s.v * Math.abs(s.v) * b.sub * p.rf / 1000;
      s.v += (b.Fb - b.W - drag) / ma * dt; s.y += s.v * dt; s.N = 0;
      const lo = -0.75 + SIDE / 2; if (s.y <= lo) { s.y = lo; if (s.v < 0) s.v = 0; s.N = Math.max(0, b.W - b.Fb); }
    },
    draw(pl, s, p, run) {
      const ph = tall(pl), sc = pl.h / 1.12, ys = pl.h * 0.3, cx = pl.w * (ph ? 0.36 : 0.36), S = SIDE * sc, W = pl.w * (ph ? 0.6 : 0.56), x0 = cx - W / 2, b = buoy(s, p), bed = ys + 0.75 * sc;
      const lift = b.sub * S * S / W; // the level creeps up as the block goes in
      pl.box(cx, (ys - lift + bed) / 2, W, bed - ys + lift, 0, { fill: p.rf === 800 ? '#3d3413' : p.rf === 1260 ? '#26364a' : '#1d3350', stroke: null, r: 0 });
      pl.path([[x0, ys - pl.h * 0.12], [x0, bed], [x0 + W, bed], [x0 + W, ys - pl.h * 0.12]], C.ink, 3);
      pl.line(x0, ys - lift, x0 + W, ys - lift, '#8fb6ea', 2);
      const Y = ys - lift - s.y * sc; pl.box(cx, Y, S, S, 0, { fill: p.rb > 1500 ? '#9da1a8' : p.rb > 900 ? '#c5c6c4' : C.ink });
      if (b.sub > 0 && b.sub < 1 && !run.thumb) pl.text(Math.round(b.sub * 100) + '%', cx, Y - 7, { color: '#121316', align: 'center', weight: 700, size: 15 }), pl.text('under', cx, Y + 10, { color: '#121316', align: 'center' });
      if (run.show.F) { const px = ph ? pl.w * 0.84 : pl.w * 0.8, py = pl.h * 0.52, per = pl.h * 0.3 / Math.max(b.W, p.rf * VOL * G); const f = [{ x: 0, y: -b.W, label: 'F_g' }]; if (b.Fb > 0.01) f.push({ x: 0, y: b.Fb, label: 'F_b', side: s.N ? -0.8 : 0 }); fbd(pl, px, py, f, per); if (s.N > 0.1) { pl.arrow(px + 16, py, 0, s.N * per, C.F, 'F_N'); } }
    },
    drag(ph, x, y, pl, run) { const sc = pl.h / 1.12; run.p.y0 = FB.clamp((pl.h * 0.3 - y) / sc, -0.65, 0.2); return 'reset'; },
    reads: [
      { label: 'Weight', unit: 'N', dp: 1, color: 'f', f: (s, p) => buoy(s, p).W }, { label: 'Buoyant force', unit: 'N', dp: 1, color: 'f', f: (s, p) => buoy(s, p).Fb },
      { label: 'Under the surface', unit: '%', dp: 0, f: (s, p) => buoy(s, p).sub * 100 }, { label: 'Fluid pushed aside', unit: 'L', dp: 2, f: (s, p) => buoy(s, p).sub * VOL * 1000 },
    ],
    graphs: [{ label: 'Force', unit: 'N', series: [{ label: 'buoyant force', color: 'qf', f: (s, p) => buoy(s, p).Fb }, { label: 'weight', color: 'ink2', f: (s, p) => buoy(s, p).W }] }],
    thumb: { p: { rb: 700, y0: -0.1 }, t: 4 },
    missions: [
      { id: 'frac', q: 'A block with 60% of water’s density floats with how much of itself under the surface?', opts: ['40%', '60%', '100%'], a: 1, set: { rb: 600, rf: 1000, y0: -0.1 }, wait: 4, why: 'Floating means $\\rho_f V_{sub}g=\\rho_b Vg$, so $V_{sub}/V=\\rho_b/\\rho_f$. This is why nine tenths of an iceberg is out of sight.' },
      { id: 'deep', q: 'Hold the block fully under water, first shallow and then deep. The buoyant force…', opts: ['grows with depth', 'stays the same', 'shrinks with depth'], a: 1, set: { rb: 1000, rf: 1000, y0: -0.2 }, wait: 1.5, why: 'Pressure grows with depth, but equally on the top and bottom faces. The *difference* is $\\rho g h_{block}$ no matter how deep it is, so $F_b=\\rho_f V g$ stays put.' },
      { id: 'hang', q: 'Make a block that stays wherever you leave it in the glycerin, fully under.', check: (s, p, r) => p.rf === 1260 && r.t > 1 && Math.abs(s.v) < 0.03 && !s.N && buoy(s, p).sub === 1, why: 'Equal densities: weight and buoyant force match at every depth. The nearest setting is 1250 kg/m³, so it drifts, but very slowly.' },
      { id: 'sunk', q: 'Sink a block that is twice as dense as water. On the bottom, the normal force on it is…', opts: ['its full weight', 'half its weight', 'zero'], a: 1, set: { rb: 2000, rf: 1000, y0: -0.3 }, wait: 1.6, why: 'The water still pushes up with $\\rho_f Vg$, which is half the weight. The floor supplies the other half: $F_N=mg-F_b$.' },
    ],
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

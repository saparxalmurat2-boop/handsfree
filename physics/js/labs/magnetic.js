/* Labs on magnetism and induction. */
(function (root) {
  'use strict';
  const FB = root.FB, C = FB.C, { note, contours } = FB.parts;

  /** A uniform field seen end-on: dots for out of the page, crosses for into it. */
  function fieldMarks(pl, x0, y0, x1, y1, B, max, { gap = 46, shift = 0, color = C.p } = {}) {
    if (Math.abs(B) < 1e-9) return;
    const k = 0.35 + 0.65 * Math.min(1, Math.abs(B) / max), nx = Math.max(1, Math.round((x1 - x0) / gap)), ny = Math.max(1, Math.round((y1 - y0) / gap));
    pl.c.globalAlpha = 0.35 + 0.45 * k;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const X = x0 + ((((i + 0.5) * gap + shift) % (nx * gap)) + nx * gap) % (nx * gap) * (x1 - x0) / (nx * gap), Y = y0 + (j + 0.5) * (y1 - y0) / ny;
      if (B > 0) pl.disc(X, Y, 1.6 + 2.6 * k, { fill: color, stroke: null, alpha: 0.35 + 0.45 * k });
      else { const r = 3 + 3.6 * k; pl.line(X - r, Y - r, X + r, Y + r, color, 1.8); pl.line(X - r, Y + r, X + r, Y - r, color, 1.8); }
    }
    pl.c.globalAlpha = 1;
  }
  FB.parts.fieldMarks = fieldMarks;
  const way = (v, unit, out, into) => Math.abs(v) < 1e-9 ? 'off' : `${FB.dec(Math.abs(v), 2)} ${unit} ${v > 0 ? out : into}`;

  // ================= One charge in E and B =================
  // Lengths in cm and times in microseconds, so speeds are in 10^4 m/s.
  const KIND = { p: { m: 1, q: 1 }, h: { m: 1, q: -1 }, a: { m: 4, q: 2 } }, QM = 9.578;
  const om = p => QM / 100 * KIND[p.kind].q / KIND[p.kind].m * p.B, rad = p => Math.abs(p.v * 10 / om(p));
  FB.addLab({
    id: 'particle', title: 'Charges in a magnetic field', topics: ['b2', 'b1'], tu: 'μs',
    blurb: 'Fire a proton, a negative ion, or an alpha particle. Add an electric field to straighten its path. Drag to choose where it starts.',
    go: 'Fire', ratio: 1.8, ratioPhone: 1.25,
    controls: [
      { k: 'kind', label: 'Particle', options: [['p', 'Proton'], ['h', 'H⁻ ion'], ['a', 'Alpha']], v: 'p' },
      { k: 'v', label: 'Speed', min: 0.5, max: 4, by: 0.1, v: 2, fmt: v => FB.dec(v, 1) + ' × 10⁵ m/s' },
      { k: 'B', label: 'Magnetic field', min: -40, max: 40, by: 1, v: 20, fmt: v => way(v, 'mT', 'out of the page', 'into the page') },
      { k: 'E', label: 'Electric field', min: -8, max: 8, by: 0.5, v: 0, fmt: v => way(v, 'kV/m', 'up', 'down') },
    ],
    extra: { x0: null, y0: null }, layers: [{ k: 'v', label: 'Velocity', color: 'v' }, { k: 'F', label: 'Forces', color: 'F' }],
    setup(p) {
      const r = p.B ? rad(p) : 99, sg = KIND[p.kind].q * p.B > 0 ? 1 : -1, mid = !p.E && r <= 15.5;
      return { x: p.x0 ?? (mid ? 0 : -30), y: p.y0 ?? (mid ? sg * r : 0), vx: p.v * 10, vy: 0 };
    },
    step(s, p, dt) { // Boris push: exact speed in a pure magnetic field
      const k = KIND[p.kind], e = QM * k.q / k.m * p.E * dt / 2, t = om(p) * dt / 2, c = 2 * t / (1 + t * t);
      let vx = s.vx, vy = s.vy + e; const ux = vx + vy * t, uy = vy - vx * t;
      vx += c * uy; vy += e - c * ux; s.vx = vx; s.vy = vy; s.x += vx * dt; s.y += vy * dt;
    },
    over: (s, p, run) => Math.abs(s.x) > 33 || Math.abs(s.y) > 19 || run.t > 30,
    span: p => p.B && !p.E ? Math.min(12, 2 * Math.PI / Math.abs(om(p))) : 4,
    draw(pl, s, p, run) {
      pl.world(-32, 32, -17.8, 17.8, { pad: [0, 0, 0, 0] });
      fieldMarks(pl, 0, 0, pl.w, pl.h, p.B, 40);
      if (p.E) {
        const up = p.E > 0; for (let i = 0; i < 9; i++) { const X = (i + 0.5) * pl.w / 9, L = pl.h - 52; pl.arrow(X, up ? pl.h - 26 : 26, 0, up ? L : -L, 'rgba(240,113,58,.34)', '', { w: 1.5 }); }
        for (const [y, sg] of [[9, up ? '−' : '+'], [pl.h - 9, up ? '+' : '−']]) { pl.box(pl.w / 2, y, pl.w, 18, 0, { fill: '#c9cbc7', stroke: null, r: 0 }); for (let i = 0; i < 18; i++) pl.text(sg, (i + 0.5) * pl.w / 18, y, { color: '#121316', align: 'center', weight: 800, size: 15 }); }
      }
      pl.path(run.upTo().map(h => [pl.X(h.s.x), pl.Y(h.s.y)]), C.dim, 2);
      for (const q of run.flashes(0.2)) pl.disc(pl.X(q.x), pl.Y(q.y), 5, { fill: '#9a9da4' });
      const X = pl.X(s.x), Y = pl.Y(s.y), k = KIND[p.kind], per = pl.h * 0.032, f = k.q * per;
      if (run.show.F) { const bx = 0.01 * s.vy * p.B, by = -0.01 * s.vx * p.B; if (p.B) pl.arrow(X, Y, bx * f, by * f, C.F, 'F_B', { w: 4 }); if (p.E) pl.arrow(X, Y, 0, p.E * f, C.F, 'F_E', { w: 4 }); }
      if (run.show.v) pl.arrow(X, Y, s.vx * pl.h * 0.0085, s.vy * pl.h * 0.0085, C.v, 'v', { w: 4 });
      pl.disc(X, Y, p.kind === 'a' ? 12 : 9, { fill: k.q > 0 ? C.pos : C.neg }); pl.text(k.q > 0 ? '+' : '−', X, Y, { color: '#121316', align: 'center', weight: 800, size: 15 });
    },
    drag(ph, x, y, pl, run) { const [X, Y] = pl.at(x, y); run.p.x0 = FB.clamp(X, -30, 30); run.p.y0 = FB.clamp(Y, -16, 16); return 'reset'; },
    reads: [
      { label: 'Radius of the circle', unit: 'cm', dp: 1, when: p => !p.E && p.B, f: (s, p) => rad(p) }, { label: 'Time for one circle', unit: 'μs', dp: 2, when: p => !p.E && p.B, f: (s, p) => 2 * Math.PI / Math.abs(om(p)) },
      { label: 'Speed that would go straight', when: p => p.E && p.B, color: 'v', f: (s, p) => p.E / p.B > 0 ? FB.fixed(p.E / p.B * 10, 1) + ' × 10⁵ m/s' : 'none' },
      { label: 'Magnetic force', color: 'f', f: (s, p) => FB.txtNum(Math.abs(KIND[p.kind].q) * 1.602e-19 * Math.hypot(s.vx, s.vy) * 1e4 * Math.abs(p.B) * 1e-3, 3) + ' N' },
      { label: 'Kinetic energy', unit: 'eV', dp: 0, color: 'v', f: (s, p) => 0.5 * KIND[p.kind].m * 1.6726e-27 * (s.vx ** 2 + s.vy ** 2) * 1e8 / 1.602e-19 },
    ],
    graphs: [{ label: 'Kinetic energy', unit: 'eV', series: [{ label: 'K', color: 'qv', f: (s, p) => 0.5 * KIND[p.kind].m * 1.6726e-27 * (s.vx ** 2 + s.vy ** 2) * 1e8 / 1.602e-19 }] }],
    thumb: { p: { B: -18, v: 2.4 }, t: 2.5, show: { F: true } },
    missions: [
      { id: 'speed', q: 'As the proton circles, its speed…', opts: ['goes up', 'stays the same', 'goes down'], a: 1, set: { kind: 'p', v: 2, B: 20, E: 0, x0: null, y0: null }, wait: 3.3, why: 'The magnetic force is always perpendicular to the velocity, so it does no work. It can steer but never speed up or slow down. The kinetic energy graph is flat.' },
      { id: 'period', q: 'Double the speed. The time for one full circle…', opts: ['doubles', 'halves', 'doesn’t change'], a: 2, seq: [{ kind: 'p', v: 1.4, B: 20, E: 0, x0: null, y0: null }, { v: 2.8 }], wait: 3.3, why: 'Twice the speed gives a circle twice as big: $r=mv/qB$. Going twice as far twice as fast takes the same time, $T=2\\pi m/qB$. That is what makes a cyclotron possible.' },
      { id: 'alpha', q: 'Swap the proton for an alpha particle (4 times the mass, twice the charge) at the same speed. The radius…', opts: ['stays the same', 'doubles', 'quadruples'], a: 1, seq: [{ kind: 'p', v: 1.4, B: 20, E: 0, x0: null, y0: null }, { kind: 'a' }], wait: 3.4, why: '$r=mv/qB$: the mass multiplies it by 4 and the charge divides it by 2.' },
      { id: 'select', q: 'Use both fields together to send the proton straight across.', hint: 'The two forces have to cancel: $qE=qvB$. With $B$ out of the page the magnetic force on this proton points down.', check: (s, p) => p.kind === 'p' && p.E !== 0 && p.B !== 0 && s.x > 30 && Math.abs(s.y - (p.y0 ?? 0)) < 1, why: 'Only particles with $v=E/B$ go straight, whatever their charge or mass. Try the alpha particle: it goes straight too. This is a velocity selector.' },
    ],
  });

  // ================= A loop and a field region =================
  const REG = 14, HL = 14; // half-width of the field region and height of the loop, cm
  const lap = (x, w) => Math.max(0, Math.min(x + w / 2, REG) - Math.max(x - w / 2, -REG));
  const inside = x => x > -REG && x < REG, edge = (x, w) => (inside(x + w / 2) ? 1 : 0) - (inside(x - w / 2) ? 1 : 0);
  const loopE = (s, p) => -p.N * p.B * HL / 100 * edge(s.x, p.w) * s.v / 100; // volts, counterclockwise positive
  FB.addLab({
    id: 'loop', title: 'Drag a loop through a field', topics: ['b4', 'e.bflux', 'e.motional'],
    blurb: 'Take hold of the loop and pull it in and out of the magnetic field. The meter answers only while the flux is changing.',
    go: 'Pull', ratio: 1.9, ratioPhone: 1.3, window: 6,
    controls: [
      { k: 'how', label: 'Pulled by', options: [['motor', 'A motor'], ['hand', 'Your hand']], v: 'motor' },
      { k: 'v', label: 'Motor speed', unit: 'cm/s', min: 5, max: 60, by: 5, v: 20, when: p => p.how === 'motor' },
      { k: 'B', label: 'Magnetic field', min: -0.5, max: 0.5, by: 0.05, v: 0.4, live: true, fmt: v => way(v, 'T', 'out of the page', 'into the page') },
      { k: 'N', label: 'Turns of wire', unit: '', min: 1, max: 100, by: 1, v: 50, live: true }, { k: 'R', label: 'Resistance', unit: 'Ω', min: 1, max: 20, by: 1, v: 4, live: true },
      { k: 'w', label: 'Width of the loop', unit: 'cm', min: 6, max: 40, by: 1, v: 16 },
    ],
    extra: { tx: -28 }, layers: [{ k: 'F', label: 'Force from the field', color: 'F' }, { k: 'v', label: 'Velocity', color: 'v' }],
    setup: p => ({ x: p.how === 'hand' ? p.tx : -36, v: p.how === 'hand' ? 0 : p.v, ph: 0, top: 0 }),
    step(s, p, dt) {
      if (p.how === 'hand') { s.v += (600 * (p.tx - s.x) - 49 * s.v) * dt; } else s.v = p.v;
      s.x += s.v * dt; const e = loopE(s, p); s.ph += FB.clamp(e / p.R, -3, 3) * dt * 60; s.top = Math.max(s.top, Math.abs(e));
    },
    over: (s, p) => p.how === 'motor' && s.x > 36,
    draw(pl, s, p, run) {
      pl.world(-40, 40, -16, 25, { pad: [6, 0, 6, 0] });
      const X0 = pl.X(-REG), X1 = pl.X(REG), Y0 = pl.Y(12.5), Y1 = pl.Y(-12.5), e = loopE(s, p), I = e / p.R, a = pl.X(s.x - p.w / 2), b = pl.X(s.x + p.w / 2), t = pl.Y(HL / 2), d = pl.Y(-HL / 2);
      pl.box((X0 + X1) / 2, (Y0 + Y1) / 2, X1 - X0, Y1 - Y0, 0, { fill: '#1d1620', stroke: '#4a3340', r: 0 });
      const la = Math.max(a, X0), lb = Math.min(b, X1); if (lb > la && p.B) pl.box((la + lb) / 2, (t + d) / 2, lb - la, d - t, 0, { fill: 'rgba(234,95,157,.24)', stroke: null, r: 0 });
      fieldMarks(pl, X0, Y0, X1, Y1, p.B, 0.5, { gap: Math.max(24, pl.S(4)) });
      for (const q of run.flashes(0.25).slice(0, -1)) pl.path([[pl.X(q.x - p.w / 2), t], [pl.X(q.x + p.w / 2), t], [pl.X(q.x + p.w / 2), d], [pl.X(q.x - p.w / 2), d]], '#33363c', 1.5, { close: true });
      const n = Math.min(5, Math.ceil(p.N / 20)); for (let i = n - 1; i >= 0; i--) pl.path([[a - i * 3, t - i * 3], [b + i * 3, t - i * 3], [b + i * 3, d + i * 3], [a - i * 3, d + i * 3]], i ? '#8f9198' : C.ink, i ? 1.5 : 3.5, { close: true });
      if (Math.abs(I) > 0.002) { // charge moving round, counterclockwise when I > 0
        const W = b - a, H = d - t, peri = 2 * (W + H), m = Math.max(4, Math.round(peri / 34));
        for (let i = 0; i < m; i++) { let u = ((i / m * peri - s.ph) % peri + peri) % peri, P; if (u < W) P = [a + u, t]; else if ((u -= W) < H) P = [b, t + u]; else if ((u -= H) < W) P = [b - u, d]; else P = [a, d - (u - W)]; pl.disc(P[0], P[1], 4.2, { fill: C.v }); }
        pl.text(I > 0 ? 'current ↺' : 'current ↻', (a + b) / 2, d + 20, { align: 'center', halo: true });
      }
      const cy = (t + d) / 2, F = p.N * I * p.B * HL / 100 * edge(s.x, p.w);
      if (run.show.v && Math.abs(s.v) > 1) pl.arrow(b, cy - 14, FB.clamp(s.v * 1.6, -110, 110), 0, C.v, 'v', { w: 4 });
      if (run.show.F && Math.abs(F) > 0.004) pl.arrow(F < 0 ? a : b, cy + 14, Math.sign(F) * Math.min(120, 14 + 60 * Math.sqrt(Math.abs(F))), 0, C.F, 'F_B', { w: 4 });
      // centre-zero meter
      const cx = pl.X(0), my = pl.Y(14.6), R = pl.S(8.6), full = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].find(f => f >= Math.max(0.1, s.top)) || 100, ang = FB.clamp(e / full, -1.08, 1.08) * 0.95, c = pl.c;
      c.beginPath(); c.arc(cx, my, R, -Math.PI / 2 - 0.95, -Math.PI / 2 + 0.95); c.strokeStyle = C.dim; c.lineWidth = 2; c.stroke();
      for (let i = -4; i <= 4; i++) { const g = -Math.PI / 2 + i / 4 * 0.95, l = i % 4 ? 5 : 10; pl.line(cx + R * Math.cos(g), my + R * Math.sin(g), cx + (R + l) * Math.cos(g), my + (R + l) * Math.sin(g), C.dim, 1.5); }
      pl.line(cx, my, cx + (R - 4) * Math.sin(ang), my - (R - 4) * Math.cos(ang), C.F, 3); pl.disc(cx, my, 5, {});
      pl.text(FB.fixed(e, 2) + ' V', cx + R + 14, my - R * 0.42, { size: 16, weight: 700 }); pl.text(`−${full}`, cx - R * 0.8 - 8, my - R * 0.42, { align: 'right', color: C.dim });
    },
    drag(ph, x, y, pl, run) { const p = run.p; if (ph === 'down') { run.off = pl.at(x, y)[0] - run.now.x; if (p.how !== 'hand') { p.how = 'hand'; p.tx = run.now.x; run.reset(); } } p.tx = FB.clamp(pl.at(x, y)[0] - run.off, -38, 38); return 'play'; },
    reads: [
      { label: 'Flux through one turn', unit: 'mWb', dp: 2, color: 'p', f: (s, p) => p.B * HL * lap(s.x, p.w) / 10 }, { label: 'Induced emf', unit: 'V', dp: 2, color: 'f', f: loopE },
      { label: 'Current', unit: 'A', dp: 3, color: 'v', f: (s, p) => loopE(s, p) / p.R }, { label: 'Pull needed at this speed', unit: 'N', dp: 3, color: 'f', f: (s, p) => (p.N * p.B * HL / 100 * edge(s.x, p.w)) ** 2 * Math.abs(s.v) / 100 / p.R },
    ],
    graphs: [{ label: 'Flux through one turn', unit: 'mWb', series: [{ label: 'flux', color: 'qp', f: (s, p) => p.B * HL * lap(s.x, p.w) / 10 }] }, { label: 'Induced emf', unit: 'V', series: [{ label: 'emf', color: 'qf', f: loopE }] }],
    thumb: { p: { B: -0.4 }, t: 1.05 },
    missions: [
      { id: 'mid', q: 'The loop is completely inside the field and still moving. The induced emf is…', opts: ['at its largest', 'zero', 'the same as when it was entering'], a: 1, set: { how: 'motor', v: 20, B: 0.4, w: 16, N: 50, R: 4 }, wait: 1.8, why: 'The flux is at its *largest*, but it isn’t *changing*. Only a changing flux induces an emf. On the graphs, the emf is minus the slope of the flux.' },
      { id: 'power', q: 'Pull the loop out twice as fast. The power you have to supply is…', opts: ['the same', 'twice as much', 'four times as much'], a: 2, seq: [{ how: 'motor', v: 20, B: 0.4, w: 16, N: 50, R: 4 }, { v: 40 }], wait: 4, why: 'Twice the speed gives twice the emf and twice the current, so twice the force $BI\\ell$. Power is force times speed, so it goes up by four. All of it ends up as heat, $I^2R$.' },
      { id: 'hand', q: 'Pull the loop by hand and get the meter past 2 V, either way.', check: (s, p) => p.how === 'hand' && Math.abs(loopE(s, p)) > 2, why: 'Speed is what counts: $\\varepsilon=NB\\ell v$. The flux changes by the same amount however slowly you go, but the emf is how *fast* it changes.' },
      { id: 'ccw', q: 'Get a counterclockwise current while the loop is *entering* the field.', hint: 'The induced current’s own field points out of the page inside a counterclockwise loop. What change would call for that?', check: (s, p) => s.v > 1 && edge(s.x, p.w) === 1 && loopE(s, p) > 0.01, why: 'With the field into the page, entering means more flux into the page. The induced current fights the *change*, so its own field points out of the page: counterclockwise. That’s Lenz’s law.' },
    ],
  });

  // ================= Rod on rails =================
  const vt = p => p.F * p.R / (p.B * p.L) ** 2, ta = p => p.m * p.R / (p.B * p.L) ** 2;
  FB.addLab({
    id: 'rails', title: 'Rod on rails', topics: ['e.motional', 'b4', 'b3'],
    blurb: 'Pull a metal rod along two rails joined by a resistor. The faster it goes, the harder the field drags it back.',
    go: 'Pull', ratio: 2.2, ratioPhone: 1.35,
    controls: [
      { k: 'F', label: 'Your pull', unit: 'N', min: 0, max: 2, by: 0.1, v: 1, live: true }, { k: 'B', label: 'Magnetic field', min: -1.2, max: 1.2, by: 0.1, v: -1, live: true, fmt: v => way(v, 'T', 'out of the page', 'into the page') },
      { k: 'L', label: 'Distance between rails', unit: 'm', min: 0.2, max: 0.6, by: 0.05, v: 0.5 }, { k: 'R', label: 'Resistance', unit: 'Ω', min: 0.5, max: 4, by: 0.1, v: 1, live: true }, { k: 'm', label: 'Mass of the rod', unit: 'kg', min: 0.1, max: 1, by: 0.05, v: 0.2 },
    ],
    layers: [{ k: 'F', label: 'Forces', color: 'F' }, { k: 'v', label: 'Velocity', color: 'v', on: false }],
    setup: () => ({ x: 0.6, v: 0, ph: 0 }),
    step(s, p, dt) {
      const k = (p.B * p.L) ** 2 / (p.R * p.m), a = p.F / p.m;
      if (k > 1e-9) { const T = a / k; s.v = T + (s.v - T) * Math.exp(-k * dt); } else s.v += a * dt;
      s.x += s.v * dt; s.ph += Math.min(3, Math.abs(p.B) * p.L * s.v / p.R) * dt * 60;
    },
    over: (s, p, run) => s.x >= 10 || run.t > 30,
    span: p => p.B && p.F ? Math.min(20, Math.max(2, ta(p) + (9.4 / vt(p)))) : 4,
    draw(pl, s, p, run) {
      const x0 = pl.w * 0.1, k = pl.w * 0.82 / 10, X = x0 + s.x * k, cy = pl.h * 0.5, H = p.L * pl.h * 1.1, t = cy - H / 2, d = cy + H / 2, I = p.B * p.L * s.v / p.R; // I > 0: down the rod, clockwise
      fieldMarks(pl, x0 + 20, 16, pl.w, pl.h - 16, p.B, 1.2, { gap: 50 });
      pl.line(x0, t, pl.w, t, '#c9cbc7', 5); pl.line(x0, d, pl.w, d, '#c9cbc7', 5); pl.line(x0, t, x0, d, C.ink, 3);
      const P = I * I * p.R, gl = pl.c.createRadialGradient(x0, cy, 4, x0, cy, 60); gl.addColorStop(0, `rgba(240,113,58,${Math.min(0.8, P / 5)})`); gl.addColorStop(1, 'rgba(240,113,58,0)'); pl.c.fillStyle = gl; pl.c.fillRect(x0 - 60, cy - 60, 120, 120);
      pl.box(x0, cy, 8, 62, 0, { fill: C.bg, stroke: null }); const z = [[x0, cy - 30]]; for (let i = 0; i < 6; i++) z.push([x0 + (i % 2 ? 9 : -9), cy - 25 + i * 10]); z.push([x0, cy + 30]); pl.path(z, C.F, 3.5);
      for (const q of run.flashes(0.2).slice(0, -1)) pl.box(x0 + q.x * k, cy, 9, H + 16, 0, { fill: '#4a4d54', stroke: null, r: 4 });
      const W = X - x0, peri = 2 * (W + H), n = Math.floor(peri / 34);
      if (Math.abs(I) > 0.005) for (let i = 0; i < n; i++) { let u = ((i * peri / n + Math.sign(I) * s.ph) % peri + peri) % peri, Q; if (u < W) Q = [x0 + u, t]; else if ((u -= W) < H) Q = [X, t + u]; else if ((u -= H) < W) Q = [X - u, d]; else Q = [x0, d - (u - W)]; if (Q[0] > x0 + 4 || Math.abs(Q[1] - cy) > 34) pl.disc(Q[0], Q[1], 4.2, { fill: C.v }); }
      pl.box(X, cy, 11, H + 18, 0, { r: 5 });
      if (run.show.F) { const per = pl.w * 0.075, Fb = (p.B * p.L) ** 2 * s.v / p.R; if (p.F) pl.arrow(X, cy, p.F * per, 0, C.F, 'F', { w: 4 }); if (Fb > 0.01) pl.arrow(X, cy, -Fb * per, 0, C.F, 'F_B', { w: 4 }); }
      if (run.show.v) pl.arrow(X, t - 22, s.v * pl.w * 0.025, 0, C.v, 'v', { w: 4 });
    },
    reads: [
      { label: 'Speed', unit: 'm/s', dp: 2, color: 'v', f: s => s.v }, { label: 'Terminal speed', unit: 'm/s', dp: 2, color: 'v', f: (s, p) => p.B ? vt(p) : Infinity },
      { label: 'Induced emf', unit: 'V', dp: 2, color: 'f', f: (s, p) => Math.abs(p.B) * p.L * s.v }, { label: 'Current', unit: 'A', dp: 2, color: 'v', f: (s, p) => Math.abs(p.B) * p.L * s.v / p.R },
    ],
    graphs: [{ label: 'Speed', unit: 'm/s', series: [{ label: 'speed', color: 'qv', f: s => s.v }, { label: 'terminal speed', color: 'ink2', dash: [5, 5], f: (s, p) => p.B ? vt(p) : NaN }] },
      { label: 'Power', unit: 'W', series: [{ label: 'from your pull', color: 'ink', f: (s, p) => p.F * s.v }, { label: 'heating the resistor', color: 'qf', f: (s, p) => (p.B * p.L * s.v) ** 2 / p.R }] }],
    thumb: { p: {}, t: 1.6 },
    missions: [
      { id: 'quarter', q: 'Double the magnetic field. The terminal speed…', opts: ['doubles', 'halves', 'drops to a quarter'], a: 2, seq: [{ F: 0.3, B: -0.6, L: 0.5, R: 1, m: 0.1 }, { B: -1.2 }], wait: 3.5, why: 'The field counts twice: once in the emf, and again in the force on the current. $F_B=B^2L^2v/R$, so balancing the same pull takes a quarter of the speed.' },
      { id: 'heat', q: 'Once the rod is at its terminal speed, the energy from your pull goes into…', opts: ['the rod’s kinetic energy', 'heating the resistor', 'the magnetic field'], a: 1, set: { F: 1, B: -1, L: 0.5, R: 1, m: 0.1 }, wait: 2.4, why: 'The speed has stopped changing, so the kinetic energy has too. $Fv=I^2R$: the two power curves meet.' },
      { id: 'flip', q: 'Reverse the magnetic field. The magnetic force on the moving rod…', opts: ['pushes it forward', 'still drags it back', 'disappears'], a: 1, set: { F: 1, B: 1, L: 0.5, R: 1, m: 0.2 }, wait: 2, why: 'Flipping $B$ flips the current as well, and the force depends on both. If it pushed the rod forward, the rod would speed itself up forever. Lenz’s law is energy conservation.' },
      { id: 'coast', only: ['em'], q: 'Get the rod up to speed, then let go. Its speed…', opts: ['stays constant', 'falls in a straight line to zero', 'falls exponentially'], a: 2, set: { F: 1, B: -1, L: 0.5, R: 1, m: 0.2 }, script: [[1.4, { F: 0 }]], wait: 3.8, why: 'With no pull, $m\\,dv/dt=-B^2L^2v/R$: the slowing is proportional to the speed. The time constant is $mR/B^2L^2$.' },
    ],
  });

  // ================= Fields of wires =================
  const MU = 20; // microtesla times cm per ampere
  const Bw = (ws, x, y) => { let bx = 0, by = 0; for (const w of ws) { const dx = x - w.x, dy = y - w.y, r2 = dx * dx + dy * dy + 1e-6; bx -= MU * w.I * dy / r2; by += MU * w.I * dx / r2; } return [bx, by]; };
  const both = p => [{ x: p.w1[0], y: p.w1[1], I: p.I1 }, { x: p.w2[0], y: p.w2[1], I: p.I2 }];
  const along = (p, a) => { const [bx, by] = Bw(both(p), p.lx + p.a * Math.cos(a), p.ly + p.a * Math.sin(a)); return -bx * Math.sin(a) + by * Math.cos(a); };
  const circ = p => { let n = 0; for (let i = 0; i < 720; i++) n += along(p, i * Math.PI / 360); return n / 720 * 2 * Math.PI * p.a / 100; }; // uT·m
  FB.addLab({
    id: 'wires', title: 'Fields around wires', topics: ['b3', 'b1', 'e.amp'],
    blurb: 'Two long wires seen end-on. Drag them, drag the probe, and watch the field lines rearrange.',
    ratio: 1.7, ratioPhone: 1.1,
    controls: [
      { k: 'I1', label: 'Current in wire 1', min: -10, max: 10, by: 1, v: 8, fmt: v => way(v, 'A', 'out', 'in') }, { k: 'I2', label: 'Current in wire 2', min: -10, max: 10, by: 1, v: 0, fmt: v => way(v, 'A', 'out', 'in') },
      { k: 'a', label: 'Radius of the Ampèrian loop', unit: 'cm', min: 0.5, max: 6, by: 0.1, v: 3, only: ['em'] },
    ],
    extra: { w1: [-3, 0], w2: [3, 0], px: 0.5, py: 2.6, lx: -3, ly: 0 },
    layers: [{ k: 'L', label: 'Field lines', color: 'ink' }, { k: 'N', label: 'Compass needles', color: 'p', on: false }, { k: 'F', label: 'Force between wires', color: 'F' }, { k: 'A', label: 'Ampèrian loop', color: 'x', on: false, only: ['em'] }],
    draw(pl, s, p, run) {
      pl.world(-10, 10, -5.9, 5.9, { pad: [0, 0, 0, 0] });
      const ws = both(p), x0 = -pl.ox / pl.sx, x1 = (pl.w - pl.ox) / pl.sx, y1 = pl.oy / pl.sy, y0 = -(pl.h - pl.oy) / pl.sy, psi = (x, y) => { let v = 0; for (const w of ws) v -= w.I * Math.log(Math.hypot(x - w.x, y - w.y) + 1e-3); return v; };
      const LV = []; for (let v = -45; v <= 45; v += 2.5) LV.push(v + 0.01);
      if (run.show.L && (p.I1 || p.I2)) {
        const key = [p.I1, p.I2, ...p.w1, ...p.w2, pl.w, pl.h].join(); if (run.key !== key) { run.key = key; run.lines = contours(psi, x0, x1, y0, y1, Math.round(pl.w / 8), Math.round(pl.h / 8), LV); }
        const c = pl.c; c.beginPath(); for (const seg of run.lines) for (const [a, b] of seg) { c.moveTo(pl.X(a[0]), pl.Y(a[1])); c.lineTo(pl.X(b[0]), pl.Y(b[1])); } c.strokeStyle = '#d6d6d2'; c.lineWidth = 1.4; c.stroke();
        for (const w of ws) if (w.I) for (const dir of [1, -1]) { let last = psi(w.x, w.y + dir * 0.25), at = -99; for (let r = 0.3; r < 9; r += 0.03) { const y = w.y + dir * r, v = psi(w.x, y); if (LV.some(L => (L - last) * (L - v) < 0) && r - at > 0.3) { const [bx, by] = Bw(ws, w.x, y), g = Math.atan2(-by, bx), X = pl.X(w.x), Y = pl.Y(y); at = r; pl.path([[X + 6 * Math.cos(g), Y + 6 * Math.sin(g)], [X + 5 * Math.cos(g + 2.5), Y + 5 * Math.sin(g + 2.5)], [X + 5 * Math.cos(g - 2.5), Y + 5 * Math.sin(g - 2.5)]], null, 0, { close: true, fill: '#d6d6d2' }); } last = v; } }
      }
      if (run.show.N) { const gap = pl.w < 520 ? 32 : 40; for (let y = gap / 2; y < pl.h; y += gap) for (let x = gap / 2; x < pl.w; x += gap) { const [wx, wy] = pl.at(x, y), [bx, by] = Bw(ws, wx, wy), m = Math.hypot(bx, by) || 1, u = bx / m * 11, v = -by / m * 11; pl.c.globalAlpha = FB.clamp(m / 60, 0.25, 1); pl.line(x - u, y - v, x, y, C.dim, 4); pl.line(x, y, x + u, y + v, C.p, 4); pl.c.globalAlpha = 1; } }
      if (run.show.A) { const X = pl.X(p.lx), Y = pl.Y(p.ly), c = pl.c; c.beginPath(); c.arc(X, Y, pl.S(p.a), 0, 7); c.setLineDash([8, 6]); c.strokeStyle = C.x; c.lineWidth = 2.5; c.stroke(); c.setLineDash([]); pl.disc(X, Y, 5, { fill: C.x }); }
      ws.forEach((w, i) => {
        const X = pl.X(w.x), Y = pl.Y(w.y); pl.disc(X, Y, 15, { fill: w.I ? C.ink : '#4a4e56', w: 2 });
        if (w.I > 0) pl.disc(X, Y, 4.5, { fill: '#121316', stroke: null }); if (w.I < 0) { pl.line(X - 7, Y - 7, X + 7, Y + 7, '#121316', 3); pl.line(X - 7, Y + 7, X + 7, Y - 7, '#121316', 3); }
        const o = ws[1 - i], dx = o.x - w.x, dy = o.y - w.y, r = Math.hypot(dx, dy), F = w.I * o.I / r; if (run.show.F && F) { const L = Math.sign(F) * Math.min(100, 20 + Math.abs(F) * 3); pl.arrow(X, Y, dx / r * L, dy / r * L, C.F, 'F', { w: 4 }); }
        if (!run.thumb) pl.text(i ? '2' : '1', X - 22, Y - 18, { weight: 700, size: 15, halo: true, align: 'center' });
      });
      if (run.thumb) return;
      const [bx, by] = Bw(ws, p.px, p.py), m = Math.hypot(bx, by), L = Math.min(130, 14 + 24 * Math.log(1 + m / 15)), X = pl.X(p.px), Y = pl.Y(p.py);
      if (m > 0.01) pl.arrow(X, Y, bx / m * L, by / m * L, C.p, 'B', { w: 4 }); pl.disc(X, Y, 9, { fill: C.bg, stroke: C.ink, w: 3 }); pl.disc(X, Y, 2.5, { stroke: null });
    },
    drag(ph, x, y, pl, run) {
      const p = run.p, [wx, wy] = pl.at(x, y), put = { 1: v => p.w1 = v, 2: v => p.w2 = v, p: v => [p.px, p.py] = v, l: v => [p.lx, p.ly] = v };
      if (ph === 'down') run.grab = [['1', p.w1, 0], ['2', p.w2, 0], ['p', [p.px, p.py], 4], ...(run.show.A ? [['l', [p.lx, p.ly], 8]] : [])].map(([k, q, b]) => [k, Math.hypot(pl.X(q[0]) - x, pl.Y(q[1]) - y) - b]).sort((a, b) => a[1] - b[1]).filter(q => q[1] < 40).map(q => q[0])[0] || 'p';
      const lx = pl.w / 2 / pl.sx - 0.4, ly = pl.h / 2 / pl.sy - 0.4, v = [FB.clamp(wx, -lx, lx), FB.clamp(wy, -ly, ly)], o = run.grab === '1' ? p.w2 : run.grab === '2' ? p.w1 : null;
      if (!o || Math.hypot(o[0] - v[0], o[1] - v[1]) > 1) put[run.grab](v); return true;
    },
    reads: [
      { label: 'Field at the probe', unit: 'μT', dp: 1, color: 'p', f: (s, p) => Math.hypot(...Bw(both(p), p.px, p.py)) }, { label: 'Probe to wire 1', unit: 'cm', dp: 1, color: 'x', f: (s, p) => Math.hypot(p.px - p.w1[0], p.py - p.w1[1]) },
      { label: 'Force on each meter of wire', unit: 'mN', dp: 2, color: 'f', f: (s, p) => Math.abs(2e-7 * p.I1 * p.I2 / (Math.hypot(p.w1[0] - p.w2[0], p.w1[1] - p.w2[1]) / 100)) * 1000 },
      { label: 'Adding up B along the loop', unit: 'μT·m', dp: 2, color: 'p', only: ['em'], f: (s, p) => circ(p) },
      { label: 'μ₀ times the current inside', unit: 'μT·m', dp: 2, only: ['em'], f: (s, p) => both(p).reduce((n, w) => n + (Math.hypot(w.x - p.lx, w.y - p.ly) < p.a ? w.I : 0), 0) * 0.4 * Math.PI },
    ],
    graphs: [{ only: ['em'], label: 'Field along the loop', h: 190, draw(g, s, p) { const f = d => along(p, d * Math.PI / 180); let lo = 0, hi = 0; for (let d = 0; d <= 360; d += 5) { const v = f(d); lo = Math.min(lo, v); hi = Math.max(hi, v); } [lo, hi] = FB.niceRange(FB.clamp(lo, -400, 0), FB.clamp(hi, 0, 400), true); g.axes([0, 360], [lo, hi], { yl: 'Field along the Ampèrian loop (μT)', xl: 'angle around the loop (°)', xt: Object.assign([0, 90, 180, 270, 360], { step: 90 }) }); g.curve(f, 'qp', { fill: true, n: 360 }); } }],
    thumb: { p: { I1: 8, I2: -8 }, show: { F: false } },
    missions: [
      { id: 'attract', q: 'Two wires carry current in the same direction. They…', opts: ['attract each other', 'repel each other', 'feel no force'], a: 0, set: { I1: 8, I2: 8, w1: [-3, 0], w2: [3, 0] }, show: { F: true }, why: 'Each wire sits in the other’s field. Use the right-hand rule twice, once for the field and once for $I\\vec\\ell\\times\\vec B$, and both forces point inward. Look at the lines: between the wires the fields cancel, and outside they wrap around both.' },
      { id: 'half', q: 'Move twice as far from a single long wire. The field is…', opts: ['half as strong', 'a quarter as strong', 'the same'], a: 0, set: { I1: 8, I2: 0, w1: [-3, 0], px: -3, py: 4 }, why: '$B=\\mu_0I/2\\pi r$ falls as $1/r$, not $1/r^2$. A long wire is a line, not a point.' },
      { id: 'null', q: 'With 9 A and 3 A in the *same* direction, put the probe where the field is zero (under 4 μT).', hint: 'Between the wires, closer to the weaker current.', check: (s, p) => ((p.I1 === 9 && p.I2 === 3) || (p.I1 === -9 && p.I2 === -3) || (p.I1 === 3 && p.I2 === 9) || (p.I1 === -3 && p.I2 === -9)) && Math.hypot(...Bw(both(p), p.px, p.py)) < 4, why: '$I_1/r_1=I_2/r_2$ puts it three times as far from the 9 A wire as from the 3 A wire.' },
      { id: 'amp', only: ['em'], q: 'Move the Ampèrian loop so that neither wire is inside. Adding up $\\vec B\\cdot d\\vec\\ell$ around it gives…', opts: ['zero', 'a smaller number', 'the field times the circumference'], a: 0, set: { I1: 8, I2: 6, w1: [-3, 0], w2: [3, 0], lx: 0, ly: 3.4, a: 2 }, show: { A: true }, why: 'The field on the loop isn’t zero, as the graph shows. But the stretches along $B$ and against $B$ cancel exactly. Only the current *through* the loop counts in the total.' },
    ],
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

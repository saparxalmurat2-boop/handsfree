/* Labs on energy and momentum: a track you can reshape, an energy landscape, collisions. */
(function (root) {
  'use strict';
  const FB = root.FB, C = FB.C, { tall, snap, bars, cart, floor, note, spline } = FB.parts, G = 9.8;

  // ================= Track =================
  const LEN = 20, DX = LEN / 6;
  const shape = p => { if (p._y !== p.ys.join()) { p._y = p.ys.join(); p._f = spline(p.ys, 0, DX); } return p._f; };
  const trackA = (p, x, v) => {
    const [, d1, d2] = shape(p)(x), c = 1 / Math.sqrt(1 + d1 * d1), N = G * c + d2 * c * c * c * v * v; // N per kilogram
    return { at: -G * d1 * c, N, c, fr: p.mu * Math.abs(N) };
  };
  FB.addLab({
    id: 'track', title: 'Energy on a track', topics: ['m3.4', 'm3.3', 'm3.1', 'm3.2'],
    blurb: 'Drag the track into any shape. The dashed line shows how high the cart’s energy could carry it.',
    go: 'Let go', ratio: 2.1, ratioPhone: 1.25, extra: { ys: [7, 4.2, 1, 2.2, 4.6, 3, 1.5] },
    controls: [
      { k: 'v0', label: 'Starting speed', unit: 'm/s', min: 0, max: 10, by: 0.5, v: 0 },
      { k: 'm', label: 'Mass of the cart', unit: 'kg', min: 1, max: 10, by: 0.5, v: 2 },
      { k: 'mu', label: 'Friction coefficient', unit: '', min: 0, max: 0.3, by: 0.01, v: 0 },
    ],
    layers: [{ k: 'E', label: 'Total energy line', color: 'ink' }, { k: 'v', label: 'Velocity', color: 'v' }],
    setup: p => { p._y = null; return { x: 0, v: p.v0, y: shape(p)(0)[0], N: p.m * G, Eth: 0 }; },
    span: () => 6, window: 6,
    step(s, p, dt) {
      const f = (x, v) => { const q = trackA(p, x, v); return [v * q.c, q.at - (v ? Math.sign(v) * q.fr : 0)]; };
      const [x1, a1] = f(s.x, s.v), [x2, a2] = f(s.x + x1 * dt / 2, s.v + a1 * dt / 2), [x3, a3] = f(s.x + x2 * dt / 2, s.v + a2 * dt / 2), [x4, a4] = f(s.x + x3 * dt, s.v + a3 * dt);
      const q = trackA(p, s.x, s.v), v = s.v + (a1 + 2 * a2 + 2 * a3 + a4) * dt / 6;
      if (p.mu && s.v && v * s.v <= 0 && Math.abs(q.at) <= p.mu * q.N) { s.v = 0; s.rest = 1; return; }
      if (p.mu && !s.v && Math.abs(q.at) <= p.mu * q.N) { s.rest = 1; return; }
      const ds = Math.abs(s.v + v) / 2 * dt; s.Eth += p.m * q.fr * ds;
      s.x += (x1 + 2 * x2 + 2 * x3 + x4) * dt / 6; s.v = v;
      if (s.x < 0) { s.x = -s.x; s.v = Math.abs(s.v); } // a frictionless cart comes back to the start and turns round
      if (s.x >= LEN) { s.x = LEN; s.end = 1; }
      s.y = shape(p)(s.x)[0]; s.N = trackA(p, s.x, s.v).N * p.m;
    },
    over: s => !!(s.end || s.rest),
    draw(pl, s, p, run) {
      pl.world(0, LEN, 0, 8.6, { pad: [20, 30, 34, 30], stretch: true });
      const f = shape(p), pts = []; for (let i = 0; i <= 200; i++) { const x = LEN * i / 200; pts.push([pl.X(x), pl.Y(f(x)[0])]); }
      floor(pl);
      for (let i = 0; i <= 24; i++) { const x = LEN * i / 24; pl.line(pl.X(x), pl.Y(f(x)[0]), pl.X(x), pl.Y(0), '#2b2e34', 2); }
      for (const y of [2, 4, 6, 8]) pl.text(y + (y === 8 ? ' m' : ''), 8, pl.Y(y), { color: C.dim });
      pl.path(pts, C.ink, 5);
      const E0 = p.m * (G * p.ys[0] + p.v0 * p.v0 / 2), E = E0 - s.Eth, hE = E / (p.m * G);
      if (run.show.E) { const Y = pl.Y(hE); if (Y > 6) { pl.line(24, Y, pl.w - 10, Y, C.ink, 1.5, [6, 6]); pl.text(FB.fixed(E, 0) + ' J', pl.w - 14, Y - 12, { align: 'right', halo: true }); } }
      const place = q => { const [y, d] = f(q.x), a = Math.atan(d * pl.sy / pl.sx); return [pl.X(q.x), pl.Y(y), a]; };
      const w = pl.w < 520 ? 24 : 34, hh = w * 0.5, one = (q, fill) => { const [X, Y, a] = place(q); pl.box(X - Math.sin(a) * (hh * 0.5 + 5), Y - Math.cos(a) * (hh * 0.5 + 5), w, hh, -a, { fill, r: 4 }); return [X, Y, a]; };
      for (const q of run.flashes(0.15).slice(-60)) one(q, '#4b4e54');
      const [X, Y, a] = one(s, C.ink);
      if (run.show.v) { const k = s.v * (pl.w < 520 ? 4 : 6.5); pl.arrow(X - Math.sin(a) * (hh + 14), Y - Math.cos(a) * (hh + 14), Math.cos(a) * k, Math.sin(a) * k, C.v, Math.abs(k) > 16 ? 'v' : '', { w: 4 }); }
      if (!run.thumb) p.ys.forEach((y, i) => pl.disc(pl.X(i * DX), pl.Y(y), 8, { fill: C.bg, stroke: C.x, w: 3 }));
    },
    drag(ph, x, y, pl, run) {
      if (ph === 'down') { const i = Math.round(pl.at(x, y)[0] / DX); run.grab = Math.abs(pl.X(i * DX) - x) < 40 ? FB.clamp(i, 0, 6) : -1; }
      if (!(run.grab >= 0)) return false;
      run.p.ys[run.grab] = FB.clamp(Math.round(pl.at(x, y)[1] * 5) / 5, 0.2, 8); return 'reset';
    },
    reads: [
      { label: 'Height', unit: 'm', dp: 2, color: 'x', f: s => s.y }, { label: 'Speed', unit: 'm/s', dp: 2, color: 'v', f: s => Math.abs(s.v) },
      { label: 'Push from the track', unit: 'N', dp: 1, color: 'f', f: s => s.N < -0.05 ? FB.fixed(-s.N, 1) + ' N, downward' : s.N }, { label: 'Turned into thermal energy', unit: 'J', dp: 1, color: 'f', f: s => s.Eth },
    ],
    graphs: [
      { label: 'Energy now', draw(g, s, p) { const top = p.m * (G * 8 + 50) / 1.6, E0 = p.m * (G * p.ys[0] + p.v0 * p.v0 / 2); bars(g, { yl: 'Energy now (J)', hi: FB.niceRange(0, Math.max(E0 * 1.05, top * 0.2), true)[1], items: [{ label: 'kinetic', v: p.m * s.v * s.v / 2, color: 'qv', dp: 0 }, { label: 'gravity', v: p.m * G * s.y, color: 'qx', dp: 0 }, { label: 'thermal', v: s.Eth, color: 'qf', dp: 0 }] }); } },
      { label: 'Energy', unit: 'J', series: [{ label: 'kinetic', color: 'qv', f: (s, p) => p.m * s.v * s.v / 2 }, { label: 'gravity', color: 'qx', f: (s, p) => p.m * G * s.y }, { label: 'thermal', color: 'qf', f: s => s.Eth }] },
    ],
    thumb: { t: 2.15, show: {} },
    missions: [
      { id: 'two', q: 'Two frictionless tracks both start at 7 m and end at 2 m, but one dips almost to the ground on the way. The cart that took the dip is, at the end…', opts: ['faster', 'slower', 'moving at the same speed'], a: 2, seq: [{ ys: [7, 6.2, 5.4, 4.6, 3.8, 2.9, 2], mu: 0, v0: 0 }, { ys: [7, 2, 0.4, 0.4, 0.4, 0.8, 2] }],
        why: 'Only the height difference counts: $v=\\sqrt{2g\\,\\Delta h}\\approx 9.9$ m/s either way. The dipped track does get there *sooner*, because the cart spends more of the trip going fast.' },
      { id: 'mass', q: 'No friction. Make the cart five times heavier. Its speed at the bottom will be…', opts: ['larger', 'smaller', 'the same'], a: 2, seq: [{ ys: [7, 3, 0.6, 0.6, 0.6, 0.6, 0.6], mu: 0, v0: 0, m: 2 }, { m: 10 }], why: 'Both $K$ and $U_g$ are proportional to mass, so it cancels from $mgh=\\tfrac12mv^2$. All the energy bars are five times taller, and the speed doesn’t change.' },
      { id: 'barely', q: 'With no friction, build a hill the cart barely gets over: moving at less than 1.5 m/s at the top of a hill, then on to the end.', hint: 'Make a peak that just touches the dashed line from below.', check: (s, p, r) => { if (!s.end || p.mu) return false; const H = r.hist; for (let i = 20; i < H.length - 20; i++) if (H[i].s.y > H[i - 1].s.y && H[i].s.y >= H[i + 1].s.y && H[i].s.v < 1.5 && H[i].s.x > 2) return true; return false; },
        why: 'The gap between the cart and the dashed line is its kinetic energy. A peak that touches the line is a turning point: the cart stops there.' },
      { id: 'stop', q: 'Turn on friction and tune it so the cart comes to rest between $x=12$ and $x=20$ m.', check: (s, p) => !!s.rest && s.x > 12 && s.x < 20 && p.mu > 0, why: 'At rest, all the lost mechanical energy has become thermal: $mg(y_0-y)=\\Delta E_{th}$. Friction’s work depends on the path length, which is why it has no potential energy of its own.' },
    ],
  });

  // ================= Energy landscape =================
  // U in joules, x in metres, a 1 kg particle.
  const WELLS = {
    spring: { x: [-3, 3], U: [-1, 10], f: x => 1.1 * x * x, d: x => 2.2 * x, x0: 1.6 },
    double: { x: [-3, 3], U: [-1, 10], f: x => 0.45 * Math.pow(x * x - 3.4, 2) + 0.6 * x + 1, d: x => 1.8 * x * (x * x - 3.4) + 0.6, x0: 2.55 },
    molecule: { x: [0, 6], U: [-9, 3], f: x => 8 * (Math.pow(1 - Math.exp(-1.35 * (x - 1.4)), 2) - 1), d: x => 16 * 1.35 * (1 - Math.exp(-1.35 * (x - 1.4))) * Math.exp(-1.35 * (x - 1.4)), x0: 2.6 },
  };
  const well = p => WELLS[p.kind];
  const settle = p => { // a start point the energy allows
    const w = well(p); if (!(p.x0 > w.x[0] && p.x0 < w.x[1])) p.x0 = w.x0;
    if (p.E === null) p.E = w.f(p.x0);
    let x = p.x0; const mid = p.kind === 'molecule' ? 1.4 : p.kind === 'double' ? (x > 0 ? 1.8 : -1.88) : 0;
    for (let i = 0; i < 4000 && w.f(x) > p.E + 1e-9; i++) x += (mid - x) * 0.002 + Math.sign(mid - x) * 1e-5;
    p.x0 = x;
  };
  const turns = p => { const w = well(p), out = []; let a = w.f(w.x[0]) - p.E; for (let i = 1; i <= 600; i++) { const x = w.x[0] + (w.x[1] - w.x[0]) * i / 600, b = w.f(x) - p.E; if (a * b < 0) out.push(x - (w.x[1] - w.x[0]) / 600 * b / (b - a)); a = b; } return out; };
  FB.addLab({
    id: 'landscape', title: 'Energy landscape', topics: ['m3.3', 'm3.4', 'm7.1'], only: ['cm'],
    blurb: 'Read a potential energy graph the way a particle feels it. Drag the particle, or drag its energy line up and down.',
    ratio: 1.95, ratioPhone: 1.15, window: 8, extra: { x0: 2.55, E: null }, // E: null means released from rest at x0
    controls: [
      { k: 'kind', label: 'Potential energy', options: [['spring', 'Spring'], ['double', 'Two wells'], ['molecule', 'Molecule']], v: 'double' },
      { k: 'fr', label: 'Friction', options: [[0, 'None'], [0.35, 'A little']], v: 0, live: true },
    ],
    layers: [{ k: 'F', label: 'Force', color: 'F' }, { k: 'K', label: 'Kinetic energy gap', color: 'v' }],
    setup(p, run) {
      const w = well(p); if (run.kind && run.kind !== p.kind) { p.x0 = w.x0; p.E = null; } run.kind = p.kind;
      settle(p); return { x: p.x0, v: Math.sqrt(Math.max(0, 2 * (p.E - w.f(p.x0)))) * -1 };
    },
    step(s, p, dt) {
      const w = well(p), a = (x, v) => -w.d(x) - p.fr * v;
      const k1 = a(s.x, s.v), xm = s.x + s.v * dt / 2, vm = s.v + k1 * dt / 2, k2 = a(xm, vm), vm2 = s.v + k2 * dt / 2, k3 = a(s.x + vm * dt / 2, vm2), v4 = s.v + k3 * dt, k4 = a(s.x + vm2 * dt, v4);
      s.x += dt * (s.v + 2 * vm + 2 * vm2 + v4) / 6; s.v += dt * (k1 + 2 * k2 + 2 * k3 + k4) / 6;
      if (s.x > w.x[1] + 0.4) { s.x = w.x[1] + 0.4; s.gone = 1; }
    },
    over: s => !!s.gone,
    draw(pl, s, p, run) {
      const w = well(p), [a, b] = w.x, E = w.f(s.x) + s.v * s.v / 2;
      pl.world(a, b, w.U[0], w.U[1], { pad: [22, 24, 34, 44], stretch: true });
      const pts = []; for (let i = 0; i <= 240; i++) { const x = a + (b - a) * i / 240; pts.push([pl.X(x), FB.clamp(pl.Y(w.f(x)), -40, pl.h)]); }
      const base = pl.h - 34;
      pl.path([[pl.X(a), base], ...pts, [pl.X(b), base]], null, 0, { close: true, fill: '#23262c' });
      pl.path(pts, C.x, 3);
      const Yz = pl.Y(0); pl.line(pl.X(a), Yz, pl.X(b), Yz, C.faint, 1);
      for (const u of FB.ticks(w.U[0], w.U[1], 5)) pl.text(FB.dec(u).replace('-', '−') + (u === 0 ? ' J' : ''), pl.X(a) - 8, pl.Y(u), { color: C.dim, align: 'right' });
      for (const x of FB.ticks(a, b, 6)) pl.text(FB.dec(x).replace('-', '−') + (x === 0 ? ' m' : ''), pl.X(x), pl.h - 16, { color: C.dim, align: 'center' });
      const Ye = pl.Y(E), X = pl.X(s.x), Y = pl.Y(w.f(s.x));
      pl.line(pl.X(a), Ye, pl.X(b), Ye, C.ink, 1.5, [6, 6]); pl.text('E', pl.X(b) + 6, Ye, { color: C.ink, halo: true });
      for (const x of turns({ kind: p.kind, E })) { pl.line(pl.X(x), Ye, pl.X(x), base, C.faint, 1, [3, 4]); pl.disc(pl.X(x), Ye, 3.5, { fill: C.ink }); }
      for (const q of run.flashes(0.12).slice(-26)) pl.disc(pl.X(q.x), pl.Y(w.f(q.x)), 6, { fill: '#5c6067' });
      if (run.show.K && Y - Ye > 3) pl.line(X, Y, X, Ye, C.v, 5);
      if (run.show.F) pl.arrow(X, Y, FB.clamp(-w.d(s.x) * 9, -160, 160), 0, C.F, 'F');
      pl.ball(X, Y, 11);
      if (!run.thumb) pl.text('The curve is U(x). The gap up to E is K.', pl.w / 2, 16, { color: C.dim, align: 'center', halo: true });
    },
    drag(ph, x, y, pl, run) {
      const p = run.p, w = well(p), [wx, wy] = pl.at(x, y);
      if (ph === 'down') run.grab = Math.abs(pl.Y(p.E) - y) < 16 && Math.abs(pl.X(run.now.x) - x) > 30 ? 'E' : 'x';
      if (run.grab === 'E') p.E = Math.max(wy, Math.min(...Array.from({ length: 120 }, (_, i) => w.f(w.x[0] + (w.x[1] - w.x[0]) * i / 119))) + 0.05);
      else { p.x0 = FB.clamp(wx, w.x[0] + 0.02, w.x[1] - 0.02); while (w.f(p.x0) > w.U[1]) p.x0 *= p.kind === 'molecule' ? 1.02 : 0.98; p.E = null; }
      return 'reset';
    },
    reads: [
      { label: 'Potential energy', unit: 'J', dp: 2, color: 'x', f: (s, p) => well(p).f(s.x) }, { label: 'Kinetic energy', unit: 'J', dp: 2, color: 'v', f: s => s.v * s.v / 2 },
      { label: 'Force, −dU/dx', unit: 'N', dp: 2, color: 'f', f: (s, p) => -well(p).d(s.x) }, { label: 'Total energy', unit: 'J', dp: 2, f: (s, p) => well(p).f(s.x) + s.v * s.v / 2 },
    ],
    graphs: [
      { label: 'Force against position', draw(g, s, p) { const w = well(p); g.axes(w.x, [-14, 14], { yl: 'Force (N)', xu: 'm' }); g.curve(x => -w.d(x), 'qf'); g.dot(s.x, FB.clamp(-w.d(s.x), -14, 14), 'qf'); } },
      { label: 'Energy', unit: 'J', series: [{ label: 'K', color: 'qv', f: s => s.v * s.v / 2 }, { label: 'U', color: 'qx', f: (s, p) => well(p).f(s.x) }, { label: 'E', color: 'ink', f: (s, p) => well(p).f(s.x) + s.v * s.v / 2 }] },
    ],
    thumb: { p: { kind: 'double', x0: 2.62 }, t: 1.1 },
    missions: [
      { id: 'turn', q: 'At a turning point the particle’s speed is zero. The force on it there is…', opts: ['zero', 'as large as possible', 'whatever minus the slope of $U$ is at that spot'], a: 2, set: { kind: 'spring', fr: 0 }, wait: 2.2,
        why: 'The force is $-dU/dx$ and has nothing to do with speed. If it were zero at the turning point the particle would just stay there. It turns back because the slope isn’t zero.' },
      { id: 'cross', q: 'In the two-well landscape, start in the left well and give the particle enough energy to reach the right one.', hint: 'Put the particle in the left well, then drag its energy line above the hump.', check: (s, p, r) => p.kind === 'double' && r.t > 0.2 && r.hist[0].s.x < -0.6 && s.x > 1.2, why: 'It needs $E>U_{hump}$. With less, the region under the hump has $U>E$, which would take a negative kinetic energy. The particle can’t be found there.' },
      { id: 'eq', q: 'Leave the particle at rest at a *stable* equilibrium.', hint: 'Look for the bottom of a well, where the force graph crosses zero going down.', check: (s, p, r) => Math.abs(well(p).d(s.x)) < 0.12 && Math.abs(s.v) < 0.15 && well(p).d(s.x + 0.05) > well(p).d(s.x), why: 'Equilibrium is $dU/dx=0$. It’s stable where $U$ has a minimum, because any nudge gives a force back toward it. The top of the hump also has $F=0$ but the slightest push sends the particle away.' },
      { id: 'free', q: 'Break the molecule apart: give it enough energy to escape to the right.', check: (s, p) => p.kind === 'molecule' && !!s.gone, why: 'Far apart, $U\\to0$. Any total energy above zero escapes, and one below zero is bound. The depth of the well is the energy it takes to pull the atoms apart.' },
    ],
  });

  // ================= Collisions =================
  const after = p => {
    const M = p.m1 + p.m2, vc = (p.m1 * p.v1 + p.m2 * p.v2) / M;
    return p.v1 > p.v2 ? { vc, u1: vc + p.e * p.m2 * (p.v2 - p.v1) / M, u2: vc + p.e * p.m1 * (p.v1 - p.v2) / M } : { vc, u1: p.v1, u2: p.v2 };
  };
  const GAP = 0.5, X1 = -2.6; // cart centres sit half a metre apart when they touch
  const hitAt = p => p.v1 > p.v2 ? (2.2 - GAP) / (p.v1 - p.v2) : Infinity;
  const x20 = X1 + 2.2;
  FB.addLab({
    id: 'collision', title: 'Collisions', topics: ['m4.4', 'm4.3', 'm4.1', 'm2.1'],
    blurb: 'Two carts, any masses and speeds, from sticky to perfectly bouncy. Underneath, a film strip of the whole event.',
    ratio: 1.7, ratioPhone: 1,
    controls: [
      { k: 'm1', label: 'Left cart, mass', unit: 'kg', min: 0.5, max: 6, by: 0.5, v: 2 },
      { k: 'v1', label: 'Left cart, velocity', unit: 'm/s', min: -3, max: 4, by: 0.25, v: 2 },
      { k: 'm2', label: 'Right cart, mass', unit: 'kg', min: 0.5, max: 6, by: 0.5, v: 2 },
      { k: 'v2', label: 'Right cart, velocity', unit: 'm/s', min: -4, max: 3, by: 0.25, v: 0 },
      { k: 'e', label: 'Bounciness', unit: '', min: 0, max: 1, by: 0.05, v: 1, fmt: e => e === 0 ? 'they stick' : e === 1 ? 'elastic' : FB.fixed(e, 2) },
    ],
    layers: [{ k: 'cm', label: 'Center of mass', color: 'x' }, { k: 'ride', label: 'Ride along with it', color: 'dim', on: false }],
    setup: p => ({ x1: X1, x2: x20, v1: p.v1, v2: p.v2, hit: 0 }),
    step(s, p, dt, run) {
      const t = run.t + dt, tc = hitAt(p), A = after(p), a = Math.min(t, tc), b = Math.max(0, t - tc);
      s.x1 = X1 + p.v1 * a + A.u1 * b; s.x2 = x20 + p.v2 * a + A.u2 * b; if (t > tc) { s.hit = 1; s.v1 = A.u1; s.v2 = A.u2; }
    },
    span: () => 3,
    over: (s, p, run) => run.t >= 3,
    draw(pl, s, p, run) {
      const ph = pl.w < 520, A = after(p), t = run.time, ride = run.show.ride ? A.vc : 0;
      pl.world(-3.6, 3.6, 0, 1, { pad: [0, 0, 0, 0], stretch: true });
      const y = pl.h * 0.36, w = pl.S(GAP), cx = v => pl.X(v), hh = m => (ph ? 15 : 24) * Math.cbrt(m) + 6, xc = q => (p.m1 * q.x1 + p.m2 * q.x2) / (p.m1 + p.m2);
      floor(pl, y);
      const off = ride * t;
      cart(pl, cx(s.x1 - off), y, w * 0.98, hh(p.m1), { label: FB.dec(p.m1) }); cart(pl, cx(s.x2 - off), y, w * 0.98, hh(p.m2), { fill: '#a9acb3', label: FB.dec(p.m2) });
      const k = ph ? 13 : 24;
      pl.arrow(cx(s.x1 - off), y - hh(p.m1) - 20, (s.v1 - ride) * k, 0, C.v, Math.abs(s.v1 - ride) > 0.3 ? 'v_1' : ''); pl.arrow(cx(s.x2 - off), y - hh(p.m2) - 20, (s.v2 - ride) * k, 0, C.v, Math.abs(s.v2 - ride) > 0.3 ? 'v_2' : '');
      // The film strip: one row per flash, time running down.
      const top = y + (ph ? 30 : 36), rows = 13, dy = (pl.h - top - 14) / (rows - 1), F = run.flashes(0.25), r = m => (ph ? 3.4 : 5) * Math.cbrt(m) + 1.5;
      pl.text('time', 14, top - 2, { color: C.dim }); pl.line(24, top + 12, 24, pl.h - 14, C.faint, 1.5); pl.path([[20, pl.h - 20], [24, pl.h - 13], [28, pl.h - 20]], C.faint, 1.5);
      F.forEach((q, i) => {
        if (i >= rows) return; const Y = top + dy * i, o = ride * i * 0.25;
        pl.line(44, Y, pl.w - 14, Y, '#202329', 1);
        pl.disc(cx(q.x1 - o), Y, r(p.m1), {}); pl.disc(cx(q.x2 - o), Y, r(p.m2), { fill: '#a9acb3' });
      });
      if (run.show.cm) {
        F.forEach((q, i) => { if (i < rows) { const X = cx(xc(q) - ride * i * 0.25), Y = top + dy * i; pl.line(X - 4, Y - 4, X + 4, Y + 4, C.x, 2); pl.line(X - 4, Y + 4, X + 4, Y - 4, C.x, 2); } });
        const X = cx(xc(s) - off); pl.line(X, y + 4, X, y + 14, C.x, 3);
      }
    },
    reads: [
      { label: 'Left cart', unit: 'm/s', dp: 2, color: 'v', f: s => s.v1 }, { label: 'Right cart', unit: 'm/s', dp: 2, color: 'v', f: s => s.v2 },
      { label: 'Center of mass', unit: 'm/s', dp: 2, color: 'x', f: (s, p) => after(p).vc }, { label: 'Kinetic energy lost', unit: '%', dp: 0, color: 'f', f: (s, p) => { const K0 = p.m1 * p.v1 ** 2 + p.m2 * p.v2 ** 2, K = p.m1 * s.v1 ** 2 + p.m2 * s.v2 ** 2; return K0 ? 100 * (1 - K / K0) : 0; } },
    ],
    graphs: [
      { label: 'Momentum', draw(g, s, p) { const m = Math.max(Math.abs(p.m1 * p.v1), Math.abs(p.m2 * p.v2), Math.abs(p.m1 * after(p).u1), Math.abs(p.m2 * after(p).u2), 1), lo = Math.min(0, p.m1 * p.v1, p.m2 * p.v2, p.m1 * after(p).u1, p.m2 * after(p).u2); const [a, b] = FB.niceRange(lo < 0 ? -m * 1.1 : 0, m * 1.1, true); bars(g, { yl: 'Momentum (kg·m/s)', lo: a, hi: b, items: [{ label: 'left', v: p.m1 * s.v1, color: 'qp' }, { label: 'right', v: p.m2 * s.v2, color: 'qp' }, { label: 'total', v: p.m1 * s.v1 + p.m2 * s.v2, color: 'ink' }] }); } },
      { label: 'Kinetic energy', draw(g, s, p) { const K0 = (p.m1 * p.v1 ** 2 + p.m2 * p.v2 ** 2) / 2, k1 = p.m1 * s.v1 ** 2 / 2, k2 = p.m2 * s.v2 ** 2 / 2; bars(g, { yl: 'Kinetic energy (J)', hi: FB.niceRange(0, K0 * 1.08 || 1, true)[1], items: [{ label: 'left', v: k1, color: 'qv' }, { label: 'right', v: k2, color: 'qv' }, { label: 'total', v: k1 + k2, color: 'ink' }] }); } },
    ],
    thumb: { p: { m1: 3, v1: 2.25, m2: 1.5, v2: 0, e: 0.8 }, t: 2.1 },
    missions: [
      { id: 'swap', q: 'Equal masses, elastic, right cart at rest. After the collision the left cart…', opts: ['bounces back', 'stops', 'keeps going at half speed'], a: 1, set: { m1: 2, m2: 2, v1: 2, v2: 0, e: 1 }, why: 'They trade velocities. Stopping is the only way to keep both the momentum $2mv$ and the kinetic energy the same without passing through each other.' },
      { id: 'heavy', q: 'A 6 kg cart at 2 m/s hits a 0.5 kg cart at rest, elastically. The light cart leaves at about…', opts: ['2 m/s', '3.7 m/s', '24 m/s'], a: 1, set: { m1: 6, m2: 0.5, v1: 2, v2: 0, e: 1 }, why: 'In an elastic collision the *relative* velocity reverses. The heavy cart barely slows, so the light one must recede from it at 2 m/s: just under $2v$. That’s the most a heavy object can give a light one.' },
      { id: 'dead', q: 'Set up two moving carts that both end up at rest.', hint: 'What does the total momentum have to be?', check: (s, p, r) => !!s.hit && Math.abs(s.v1) < 0.01 && Math.abs(s.v2) < 0.01, why: 'Equal and opposite momenta, and they stick. The center of mass was never moving, so when nothing moves relative to it, nothing moves at all. All of the kinetic energy is gone, and momentum is still conserved: it was zero throughout.' },
      { id: 'half', q: 'Lose exactly half of the kinetic energy, with the right cart starting at rest.', check: (s, p) => { if (!s.hit || p.v2 !== 0) return false; const K0 = p.m1 * p.v1 ** 2, K = p.m1 * s.v1 ** 2 + p.m2 * s.v2 ** 2; return Math.abs(K / K0 - 0.5) < 0.005; }, hint: 'Try equal masses first.', why: 'Equal masses that stick keep half: $K_f/K_i=m_1/(m_1+m_2)$. No collision with these masses can lose more, because the rest is tied up in the motion of the center of mass.' },
    ],
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

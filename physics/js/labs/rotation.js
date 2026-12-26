/* Labs on rotation and gravity: balance, a rolling race, a turntable, orbits. */
(function (root) {
  'use strict';
  const FB = root.FB, C = FB.C, { tall, snap, bars, floor, note } = FB.parts, RAD = FB.RAD, G = 9.8;

  // ================= Balance =================
  // Positions in metres from the left end of a 4 m plank.
  const PL = 4;
  const torques = p => { // counterclockwise positive
    const t1 = p.m1 * G * (p.piv - p.x1), t2 = p.m2 * G * (p.piv - p.x2), tp = p.mp * G * (p.piv - PL / 2);
    return { t1, t2, tp, net: t1 + t2 + tp, I: p.m1 * (p.x1 - p.piv) ** 2 + p.m2 * (p.x2 - p.piv) ** 2 + p.mp * (PL * PL / 12 + (PL / 2 - p.piv) ** 2) };
  };
  FB.addLab({
    id: 'balance', title: 'Balance the plank', topics: ['m5.5', 'm5.3', 'm5.6'],
    blurb: 'Drag the weights and the pivot. Let go to see which way it tips, and how fast.',
    go: 'Let go', ratio: 2, ratioPhone: 1.1, extra: { x1: 0.8, x2: 3, piv: 2 },
    controls: [
      { k: 'm1', label: 'Left weight', unit: 'kg', min: 1, max: 10, by: 0.5, v: 4 }, { k: 'm2', label: 'Right weight', unit: 'kg', min: 1, max: 10, by: 0.5, v: 6 },
      { k: 'mp', label: 'Plank', unit: 'kg', min: 0, max: 10, by: 0.5, v: 0 },
    ],
    layers: [{ k: 'F', label: 'Forces', color: 'F' }, { k: 'r', label: 'Lever arms', color: 'x' }],
    setup: () => ({ a: 0, w: 0 }), span: () => 2,
    step(s, p, dt) { const T = torques(p), al = T.net * Math.cos(s.a) / (T.I || 1); s.w += al * dt; s.a += s.w * dt; const lim = 0.24; if (Math.abs(s.a) > lim) { s.a = Math.sign(s.a) * lim; s.down = 1; } },
    over: (s, p, run) => !!s.down || run.t > 3,
    draw(pl, s, p, run) {
      const ph = tall(pl), sc = (pl.w - (ph ? 56 : 130)) / PL, cy = pl.h * 0.56, px = pl.w / 2 + (p.piv - PL / 2) * sc, ca = Math.cos(s.a), sa = Math.sin(s.a);
      const at = (d, up = 0) => [px + (d - p.piv) * sc * ca - up * sa, cy - (d - p.piv) * sc * sa - up * ca];
      const base = cy + (ph ? 56 : 70); floor(pl, base);
      pl.path([[px, cy + 6], [px - 26, base], [px + 26, base]], C.ink, 2, { close: true, fill: C.solid });
      const [mx, my] = at(PL / 2); pl.box(mx, my, PL * sc, 12, -s.a, { fill: p.mp ? '#d9d9d5' : C.solid, stroke: p.mp ? C.bg : C.ink });
      for (let i = 0; i <= 8; i++) { const [x, y] = at(i / 2, -13); pl.line(x, y, x, y + (i % 2 ? 4 : 7), C.dim, 1.5); if (i % 2 === 0 && ![p.piv, p.x1, p.x2].some(q => Math.abs(q - i / 2) < 0.14)) pl.text(i / 2 + (i ? '' : ' m'), x, y + 18, { color: C.dim, align: 'center', halo: true }); }
      const size = m => (ph ? 19 : 26) * Math.cbrt(m) * 0.9, per = (ph ? 0.55 : 0.8);
      const put = (x, m, key, side) => {
        const S = size(m), [bx, by] = at(x, 6 + S / 2); pl.box(bx, by, S, S, -s.a, {}); pl.text(FB.dec(m), bx, by, { color: '#121316', align: 'center', weight: 700, size: 14 });
        if (run.show.r) { const Y = cy - (ph ? 100 : 130) + (key === 1 ? 0 : 22); pl.line(px, Y, px + (x - p.piv) * sc * ca, Y, C.x, 3); pl.line(px, Y - 5, px, Y + 5, C.x, 2); pl.line(bx, Y - 5, bx, Y + 5, C.x, 2); pl.text(FB.fixed(Math.abs(x - p.piv) * ca, 2) + ' m', (px + bx) / 2, Y - 11, { align: 'center', halo: true }); }
        if (run.show.F) { const [fx, fy] = at(x); pl.arrow(fx, fy + 6, 0, -m * G * per, C.F, ph ? '' : side, {}); }
      };
      put(p.x1, p.m1, 1, 'F_1'); put(p.x2, p.m2, 2, 'F_2');
      if (run.show.F && p.mp) pl.arrow(mx, my + 6, 0, -p.mp * G * per, C.F, ph ? '' : 'F_plank', {});
      pl.disc(px, cy + 6, 5, {});
    },
    drag(ph, x, y, pl, run) {
      const p = run.p, t = tall(pl), sc = (pl.w - (t ? 56 : 130)) / PL, d = (x - pl.w / 2) / sc + PL / 2, cy = pl.h * 0.56;
      if (ph === 'down') { const c = [['x1', p.x1], ['x2', p.x2]].map(([k, v]) => [k, Math.abs(v - d)]).sort((a, b) => a[1] - b[1])[0]; run.grab = y > cy + 10 ? 'piv' : c[0]; }
      p[run.grab] = FB.clamp(Math.round(d * 20) / 20, run.grab === 'piv' ? 0.2 : 0.1, run.grab === 'piv' ? 3.8 : 3.9); return 'reset';
    },
    reads: [
      { label: 'Net torque', unit: 'N·m', dp: 1, color: 'f', f: (s, p) => torques(p).net }, { label: 'Angular acceleration at release', unit: 'rad/s^2', dp: 2, color: 'a', f: (s, p) => torques(p).net / (torques(p).I || 1) },
      { label: 'Pivot holds up, when balanced', unit: 'N', dp: 0, color: 'f', f: (s, p) => (p.m1 + p.m2 + p.mp) * G },
    ],
    graphs: [{ label: 'Torque about the pivot', draw(g, s, p) { const T = torques(p), m = Math.max(...[T.t1, T.t2, T.tp].map(Math.abs), 20), h = FB.niceRange(0, m * 1.15, true)[1]; bars(g, { yl: 'Torque about the pivot (N·m), counterclockwise up', lo: -h, hi: h, items: [{ label: 'left', v: T.t1, color: 'qf', dp: 1 }, { label: 'right', v: T.t2, color: 'qf', dp: 1 }, ...(p.mp ? [{ label: 'plank', v: T.tp, color: 'qf', dp: 1 }] : []), { label: 'net', v: T.net, color: 'ink', dp: 1 }] }); } }],
    thumb: { p: { x1: 0.6, x2: 2.8, m1: 3, m2: 6, piv: 2 }, t: 0.01, show: { r: false } },
    missions: [
      { id: 'even', q: 'Balance 4 kg against 6 kg with a massless plank.', check: (s, p, r) => p.mp === 0 && p.m1 === 4 && p.m2 === 6 && Math.abs(torques(p).net) < 0.6 && r.t > 0.4, why: 'Balance needs $m_1d_1=m_2d_2$: the lever arms are in the ratio 6 to 4, the opposite of the weights.' },
      { id: 'pivot', q: 'Now give the plank 10 kg and move the pivot off center. Balance it again.', hint: 'The plank’s weight acts at its middle, the 2 m mark.', check: (s, p, r) => p.mp === 10 && Math.abs(p.piv - 2) > 0.25 && Math.abs(torques(p).net) < 0.6 && r.t > 0.4, why: 'Off center, the plank’s own weight has a lever arm and joins in on the short side. A free-body diagram draws it as one arrow at the plank’s center of mass.' },
      { id: 'slide', q: 'The plank is balanced. Both weights now move to *half* their distance from the pivot. What happens?', opts: ['Tips toward the heavy side', 'Tips toward the light side', 'Stays balanced'], a: 2, set: { m1: 3, m2: 6, mp: 0, piv: 2, x1: 1.2, x2: 2.4 }, wait: 0.9, why: 'Both torques are cut in half, so they still cancel. What would tip it is moving both by the same *distance*, because that changes the ratio of the lever arms.' },
    ],
  });

  // ================= Rolling race =================
  const RACERS = [{ n: 'Frictionless block', c: 0, k: 'block' }, { n: 'Solid sphere', c: 0.4, k: 'sphere' }, { n: 'Solid disk', c: 0.5, k: 'disk' }, { n: 'Hoop', c: 1, k: 'hoop' }];
  const RUN = 4;
  FB.addLab({
    id: 'race', title: 'Rolling race', topics: ['m6.5', 'm6.1', 'm5.4', 'm3.4'],
    blurb: 'A block, a sphere, a disk, and a hoop race down the same slope. Change their size and mass and see what matters.',
    go: 'Go', ratio: 1.95, ratioPhone: 1.05,
    controls: [
      { k: 'ang', label: 'Slope', unit: '°', min: 5, max: 35, by: 1, v: 18 },
      { k: 'R', label: 'Radius of the disk', unit: 'cm', min: 5, max: 20, by: 1, v: 10 },
      { k: 'm', label: 'Mass of the disk', unit: 'kg', min: 1, max: 20, by: 1, v: 1 },
    ],
    setup: () => ({ d: [0, 0, 0, 0], v: [0, 0, 0, 0] }),
    span: p => Math.ceil(Math.sqrt(2 * RUN * 2 / (G * Math.sin(p.ang * RAD))) * 1.05 * 2) / 2,
    step(s, p, dt) { RACERS.forEach((r, i) => { const a = G * Math.sin(p.ang * RAD) / (1 + r.c); if (s.d[i] >= RUN) return; s.d[i] += s.v[i] * dt + a * dt * dt / 2; s.v[i] += a * dt; if (s.d[i] >= RUN) s.d[i] = RUN; }); },
    over: s => s.d.every(d => d >= RUN),
    draw(pl, s, p, run) {
      const ph = tall(pl), th = Math.min(p.ang, 35) * RAD, padX = ph ? 26 : 50, lane = pl.h * (ph ? 0.155 : 0.17);
      const L = Math.min((pl.w - padX * 2 - 10) / Math.cos(th), (pl.h - lane * 3 - 90) / Math.max(0.05, Math.sin(th))), sc = L / RUN, x0 = (pl.w - L * Math.cos(th)) / 2, y0 = 52;
      RACERS.forEach((r, i) => {
        const oy = y0 + lane * i, P = (d, up) => [x0 + d * sc * Math.cos(th) + up * Math.sin(th), oy + d * sc * Math.sin(th) - up * Math.cos(th)];
        const [ax, ay] = P(0, 0), [bx, by] = P(RUN, 0); pl.line(ax - 10, ay - 10 * Math.tan(th), bx, by, C.dim, 2.5);
        const [e1x, e1y] = P(RUN, 0), [e2x, e2y] = P(RUN, lane * 0.55); pl.line(e1x, e1y, e2x, e2y, C.x, 2);
        const rad = (ph ? 9 : 13) * (r.k === 'disk' ? 0.6 + p.R / 25 : 1), one = (d, live) => {
          const [X, Y] = P(d, r.k === 'block' ? rad * 0.8 : rad), a = d * sc / rad + 0.4, fill = live ? C.ink : '#4b4e54';
          if (r.k === 'block') return pl.box(X, Y, rad * 2, rad * 1.6, th, { fill });
          if (r.k === 'sphere' && live) pl.ball(X, Y, rad); else pl.disc(X, Y, rad, { fill: r.k === 'hoop' ? null : fill, stroke: r.k === 'hoop' ? fill : C.bg, w: r.k === 'hoop' ? 4 : 1.5 });
          pl.line(X, Y, X + rad * 0.8 * Math.cos(a), Y + rad * 0.8 * Math.sin(a), r.k === 'hoop' ? fill : '#121316', 2);
        };
        for (const q of run.flashes(0.2)) if (q.d[i] < s.d[i] - 0.02) one(q.d[i]);
        one(s.d[i], true);
        pl.text(ph ? r.n.replace('Frictionless ', '').replace('Solid ', '') : r.n, x0 + (ph ? 4 : 0), oy - (ph ? 24 : 32), { halo: true });
      });
    },
    reads: RACERS.map((r, i) => ({ label: r.n, unit: 'm/s', dp: 2, color: 'v', f: s => s.v[i] })),
    graphs: [
      { label: 'Share of kinetic energy', draw(g) { g.axes([0, 4], [0, 100], { yl: 'Kinetic energy that is translational (%)', xt: [], ny: 3 }); RACERS.forEach((r, i) => { const v = 100 / (1 + r.c), cx = g.X(i + 0.5), w = 24, y = g.Y(v); g.c.fillStyle = FB.ink('rule'); g.c.fillRect(cx - w / 2, g.Y(100), w, y - g.Y(100) - 2); g.c.fillStyle = FB.ink('qv'); g.c.fillRect(cx - w / 2, y, w, g.Y(0) - y); g.lab(FB.fixed(v, 0) + '%', cx + w / 2 + 6, y + 8, { weight: 600 }); g.lab(['block', 'sphere', 'disk', 'hoop'][i], cx, g.area.B + 13, { align: 'center' }); }); } },
      { label: 'Distance down the slope', unit: 'm', range: () => [0, 4], series: [{ label: 'block', color: 'ink2', f: s => s.d[0] }, { label: 'sphere', color: 'qx', f: s => s.d[1] }, { label: 'disk', color: 'qv', f: s => s.d[2] }, { label: 'hoop', color: 'qf', f: s => s.d[3] }] },
    ],
    thumb: { p: { ang: 20 }, t: 1.35 },
    missions: [
      { id: 'order', q: 'Same mass, same radius, released together. Which *rolling* object wins?', opts: ['The hoop', 'The disk', 'The sphere', 'They tie'], a: 2, set: { ang: 18, R: 10, m: 1 }, why: 'The acceleration is $g\\sin\\theta/(1+c)$ with $I=cMR^2$. The sphere has the most mass near its axis ($c=\\tfrac25$), so it spends the least of its energy on spinning.' },
      { id: 'size', q: 'Make the disk twice as big and twenty times heavier. Now it finishes…', opts: ['ahead of the sphere', 'where it did before', 'behind the hoop'], a: 1, set: { ang: 18, R: 20, m: 20 }, why: 'Mass and radius both cancel. Only $c$, how the mass is spread out, survives in $a=g\\sin\\theta/(1+c)$. A marble and a bowling ball tie.' },
      { id: 'steep', q: 'On a steeper slope, the ratio of the disk’s final speed to the block’s final speed…', opts: ['increases', 'decreases', 'stays the same'], a: 2, set: { ang: 34, R: 10, m: 1 }, why: 'The ratio is $\\sqrt{1/(1+c)}$, or 0.82 for a disk, at any angle. Energy conservation gives $v=\\sqrt{2gh/(1+c)}$.' },
    ],
  });

  // ================= Turntable =================
  const inertia = (p, r, on) => p.I0 + 2 * p.m * r * r + (on ? 0.5 * 6 * 0.6 * 0.6 : 0);
  FB.addLab({
    id: 'turntable', title: 'Turntable', topics: ['m6.4', 'm6.3', 'm6.1', 'm5.4'],
    blurb: 'Pull the masses in while it spins. Angular momentum stays put; watch what doesn’t.',
    go: 'Spin', ratio: 1.9, ratioPhone: 1, window: 10,
    controls: [
      { k: 'r', label: 'Distance of the masses from the axis', unit: 'm', min: 0.1, max: 0.8, by: 0.01, v: 0.7, live: true },
      { k: 'm', label: 'Each mass', unit: 'kg', min: 0, max: 5, by: 0.5, v: 3 },
      { k: 'w0', label: 'Starting angular speed', unit: 'rad/s', min: 0.5, max: 4, by: 0.1, v: 1.5 },
      { k: 'ring', label: 'Drop a 6 kg disk on top', options: [[0, 'Off'], [1, 'On']], v: 0, live: true },
    ],
    extra: { I0: 0.8 },
    layers: [{ k: 'v', label: 'Velocity', color: 'v' }],
    change(run) { if (run.t === 0) run.reset(); },
    setup: p => ({ th: 0, r: p.r, L: inertia(p, p.r, p.ring) * p.w0, w: p.w0, on: p.ring }),
    step(s, p, dt) { const d = p.r - s.r; s.r += FB.clamp(d, -1.2 * dt, 1.2 * dt); s.on = p.ring; s.w = s.L / inertia(p, s.r, s.on); s.th += s.w * dt; },
    draw(pl, s, p, run) {
      const R = Math.min(pl.w * 0.44, pl.h * 0.46), cx = tall(pl) ? pl.w / 2 : pl.w * 0.42, cy = pl.h / 2, k = R / 0.9;
      pl.disc(cx, cy, R, { fill: '#202329', stroke: C.dim, w: 2 });
      for (let i = 0; i < 12; i++) { const a = -s.th + i * Math.PI / 6; pl.line(cx + R * 0.94 * Math.cos(a), cy + R * 0.94 * Math.sin(a), cx + R * Math.cos(a), cy + R * Math.sin(a), C.dim, 2); }
      const F = run.flashes(0.1).slice(-14); F.forEach((q, i) => { for (const o of [0, Math.PI]) pl.disc(cx + q.r * k * Math.cos(-q.th + o), cy + q.r * k * Math.sin(-q.th + o), 9, { fill: '#8d9096', alpha: 0.15 + 0.5 * i / F.length }); });
      const a = -s.th; pl.line(cx - R * 0.96 * Math.cos(a), cy - R * 0.96 * Math.sin(a), cx + R * 0.96 * Math.cos(a), cy + R * 0.96 * Math.sin(a), C.dim, 4);
      if (s.on) pl.disc(cx, cy, 0.6 * k, { fill: 'rgba(220,220,216,.22)', stroke: C.ink, w: 2 });
      for (const o of [0, Math.PI]) {
        const x = cx + s.r * k * Math.cos(a + o), y = cy + s.r * k * Math.sin(a + o); if (p.m > 0) pl.ball(x, y, 8 + 4 * Math.cbrt(p.m));
        if (run.show.v && p.m > 0) { const v = s.w * s.r * 34; pl.arrow(x, y, -v * Math.sin(s.th + o) * 1, v * Math.cos(s.th + o), C.v, o ? '' : 'v'); }
      }
      pl.disc(cx, cy, 6, {});
    },
    drag(ph, x, y, pl, run) { const R = Math.min(pl.w * 0.44, pl.h * 0.46), cx = tall(pl) ? pl.w / 2 : pl.w * 0.42; run.p.r = FB.clamp(Math.round(Math.hypot(x - cx, y - pl.h / 2) / (R / 0.9) * 100) / 100, 0.1, 0.8); if (run.t === 0) { run.reset(); } return true; },
    reads: [
      { label: 'Rotational inertia', unit: 'kg·m^2', dp: 2, f: (s, p) => inertia(p, s.r, s.on) }, { label: 'Angular speed', unit: 'rad/s', dp: 2, color: 'v', f: s => s.w },
      { label: 'Angular momentum', unit: 'kg·m^2/s', dp: 2, color: 'p', f: s => s.L }, { label: 'Kinetic energy', unit: 'J', dp: 2, color: 'v', f: s => s.L * s.w / 2 },
    ],
    graphs: [
      { label: 'Angular momentum', unit: 'kg·m²/s', series: [{ label: 'L', color: 'qp', f: s => s.L }] },
      { label: 'Kinetic energy', unit: 'J', series: [{ label: 'K', color: 'qv', f: s => s.L * s.w / 2 }] },
    ],
    thumb: { p: { r: 0.62, w0: 2 }, t: 1.3 },
    missions: [
      { id: 'in', q: 'It’s spinning with the masses far out. Pull them in. The kinetic energy…', opts: ['stays the same, since nothing outside pushes on it', 'increases', 'decreases'], a: 1, set: { r: 0.75, m: 3, w0: 1.5, ring: 0 }, script: [[1.2, { r: 0.2 }]], wait: 3.2, why: '$L$ holds steady, and $K=L^2/2I$ grows as $I$ shrinks. The extra energy is work: something has to pull the masses inward against their tendency to go straight.' },
      { id: 'triple', q: 'While it spins, triple its angular speed by moving the masses.', check: (s, p, r) => s.w > 2.95 * r.hist[0].s.w && r.t > 0.5 && !p.ring, hint: 'Start with heavy masses far out.', why: 'With $L$ constant, $\\omega$ goes as $1/I$, so you cut the rotational inertia to a third. This is a skater pulling in their arms.' },
      { id: 'drop', q: 'Drop the 6 kg disk onto the spinning table. What stays the same?', opts: ['Angular momentum only', 'Kinetic energy only', 'Both'], a: 0, set: { r: 0.4, m: 1, w0: 3, ring: 0 }, script: [[1.2, { ring: 1 }]], wait: 3, why: 'It’s a perfectly inelastic collision that rotates: $L$ is conserved because there’s no outside torque, and friction turns some kinetic energy into heat while the two surfaces come to the same speed.' },
    ],
  });

  // ================= Orbits =================
  const MU = 398600, RE = 6371; // km^3/s^2, km
  const SPEED = 1500; // simulated seconds per second
  FB.addLab({
    id: 'orbit', title: 'Orbits', topics: ['m6.6', 'm2.6', 'm2.C'], tu: 'h', tk: SPEED / 3600,
    blurb: 'Drag the velocity arrow to throw a satellite around the Earth. Circles, ellipses, crashes, and escapes.',
    go: 'Launch', ratio: 1.75, ratioPhone: 1, dt: 1 / 480,
    controls: [
      { k: 'r0', label: 'Starting distance from Earth’s center', unit: 'km', min: 7000, max: 30000, by: 500, v: 15000, dp: 0 },
      { k: 'v0', label: 'Starting speed', unit: 'km/s', min: 0, max: 10, by: 0.05, v: 4.4, dp: 2 },
    ],
    extra: { dir: 90 },
    layers: [{ k: 'v', label: 'Velocity', color: 'v' }, { k: 'F', label: 'Gravity', color: 'F' }],
    setup: p => ({ x: p.r0, y: 0, vx: p.v0 * Math.cos(p.dir * RAD), vy: p.v0 * Math.sin(p.dir * RAD), th: 0 }),
    span: () => 20,
    step(s, p, dt) {
      const h = dt * SPEED / 4;
      for (let i = 0; i < 4; i++) { // leapfrog, which keeps the energy from drifting
        let r3 = Math.pow(s.x * s.x + s.y * s.y, 1.5); s.vx -= MU * s.x / r3 * h / 2; s.vy -= MU * s.y / r3 * h / 2;
        const a = Math.atan2(s.y, s.x); s.x += s.vx * h; s.y += s.vy * h; let d = Math.atan2(s.y, s.x) - a; if (d > 3) d -= 2 * Math.PI; if (d < -3) d += 2 * Math.PI; s.th += d;
        r3 = Math.pow(s.x * s.x + s.y * s.y, 1.5); s.vx -= MU * s.x / r3 * h / 2; s.vy -= MU * s.y / r3 * h / 2;
        const r = Math.hypot(s.x, s.y); if (r < RE) { s.crash = 1; return; } if (r > 130000) { s[(s.vx * s.vx + s.vy * s.vy) / 2 >= MU / r ? 'gone' : 'out'] = 1; return; }
      }
    },
    over: s => !!(s.crash || s.gone || s.out || Math.abs(s.th) > 4 * Math.PI + 0.02),
    draw(pl, s, p, run) {
      const E = p.v0 * p.v0 / 2 - MU / p.r0, a = E < 0 ? -MU / (2 * E) : Infinity, L = p.r0 * p.v0 * Math.sin(p.dir * RAD), ecc = Math.sqrt(Math.max(0, 1 + 2 * E * L * L / (MU * MU)));
      const far = E < 0 ? a * (1 + ecc) : 60000, need = snap(Math.max(p.r0 * 1.1, Math.min(far, 90000) * 1.06), [12000, 18000, 26000, 36000, 50000, 70000, 100000]);
      const far2 = far > p.r0 * 1.15 ? 0.62 : 0.5; // leave room on the side the orbit reaches into
      pl.world(-need, need, -need, need, { pad: [14, 14, 14, 14] }); pl.ox = pl.w * (tall(pl) ? 0.5 : far2);
      pl.disc(pl.X(0), pl.Y(0), pl.S(RE), { fill: '#d9d9d5', stroke: null }); pl.text('Earth', pl.X(0), pl.Y(0), { color: '#121316', align: 'center', weight: 700, size: pl.S(RE) > 24 ? 13 : 0.1 });
      const F = run.flashes(1 / 3, 200); F.forEach(q => pl.disc(pl.X(q.x), pl.Y(q.y), 4.5, { fill: '#85888f' }));
      pl.path(run.upTo().filter((_, i) => i % 3 === 0).map(h => [pl.X(h.s.x), pl.Y(h.s.y)]), '#5c6067', 1);
      const X = pl.X(s.x), Y = pl.Y(s.y), r = Math.hypot(s.x, s.y), kv = pl.w < 520 ? 11 : 17;
      if (run.show.F) { const f = FB.clamp(MU / (r * r) * 1000 * 22, 14, 130); pl.arrow(X, Y, -s.x / r * f, -s.y / r * f, C.F, 'F_g'); }
      const grip = run.time === 0 && !run.thumb;
      if (run.show.v) { pl.arrow(X, Y, s.vx * kv, s.vy * kv, C.v, 'v', { w: 4, gap: grip ? 24 : 14 }); }
      pl.ball(X, Y, 8);
      if (run.time === 0 && !run.thumb) pl.disc(X + s.vx * kv, Y - s.vy * kv, 11, { fill: null, stroke: C.ink, w: 2 });
      if (!run.thumb) { note(pl, s.crash ? 'Hit the ground' : s.gone ? 'Escaped: it never comes back' : s.out ? 'Out of the picture, but its energy is negative, so it will be back' : `Flash every ${FB.fixed(SPEED / 3 / 60, 0)} minutes`); }
    },
    drag(ph, x, y, pl, run) { const s = { x: run.p.r0, y: 0 }, kv = pl.w < 520 ? 11 : 17, dx = (x - pl.X(s.x)) / kv, dy = (pl.Y(s.y) - y) / kv; run.p.v0 = FB.clamp(Math.round(Math.hypot(dx, dy) * 20) / 20, 0, 10); run.p.dir = Math.round(Math.atan2(dy, dx) / RAD); if (Math.abs(run.p.dir - 90) < 5) run.p.dir = 90; return 'reset'; },
    reads: [
      { label: 'Distance from center', unit: 'km', dp: 0, color: 'x', f: s => Math.round(Math.hypot(s.x, s.y)).toLocaleString('en-US') + ' km' }, { label: 'Speed', unit: 'km/s', dp: 2, color: 'v', f: s => Math.hypot(s.vx, s.vy) },
      { label: 'Energy per kg', unit: 'MJ/kg', dp: 2, f: s => (s.vx ** 2 + s.vy ** 2) / 2 - MU / Math.hypot(s.x, s.y) }, { label: 'Angular momentum per kg', unit: '', color: 'p', f: s => (Math.round((s.x * s.vy - s.y * s.vx) / 100) * 100).toLocaleString('en-US').replace('-', '−') + ' km²/s' },
    ],
    graphs: [{ label: 'Energy per kilogram (MJ/kg)', unit: '', series: [{ label: 'kinetic', color: 'qv', f: s => (s.vx ** 2 + s.vy ** 2) / 2 }, { label: 'potential', color: 'qx', f: s => -MU / Math.hypot(s.x, s.y) }, { label: 'total', color: 'ink', f: s => (s.vx ** 2 + s.vy ** 2) / 2 - MU / Math.hypot(s.x, s.y) }] }],
    thumb: { p: { r0: 12000, v0: 6.9 }, t: 13 },
    missions: [
      { id: 'circle', q: 'From 20,000 km, put the satellite in a circular orbit (distance steady within 2%).', hint: 'Gravity has to supply exactly $mv^2/r$. Solve $GMm/r^2=mv^2/r$ with $GM=398{,}600\\ \\mathrm{km^3/s^2}$.', check: (s, p, r) => { if (p.r0 !== 20000 || Math.abs(s.th) < 2 * Math.PI) return false; const d = r.hist.map(h => Math.hypot(h.s.x, h.s.y)); return Math.max(...d) / Math.min(...d) < 1.04; }, why: '$v=\\sqrt{GM/r}=4.46$ km/s. The mass of the satellite never comes into it.' },
      { id: 'boost', q: 'A satellite is in a circular orbit at 15,000 km. You raise its speed a little at one point. Where does its path move farthest out?', opts: ['Right where you pushed', 'On the opposite side of the Earth', 'The whole circle grows evenly'], a: 1, set: { r0: 15000, v0: 5.8, dir: 90 }, wait: 12, why: 'The orbit still passes through the point where you pushed, so the extra energy shows up half an orbit later. It climbs, trading kinetic for potential energy, and falls back.' },
      { id: 'escape', q: 'From 15,000 km, find the smallest speed that escapes (within 0.1 km/s).', hint: 'Escape means a total energy of zero.', check: (s, p) => p.r0 === 15000 && !!s.gone && p.v0 >= 7.28 && p.v0 <= 7.4, why: '$\\tfrac12v^2=GM/r$ gives $v_{esc}=\\sqrt{2GM/r}=7.29$ km/s, exactly $\\sqrt2$ times the circular speed. Direction doesn’t matter, unless it hits the ground.' },
      { id: 'fast', q: 'On an elliptical orbit, where is the satellite moving fastest?', opts: ['Closest to Earth', 'Farthest from Earth', 'The same everywhere'], a: 0, set: { r0: 10000, v0: 7.8, dir: 90 }, wait: 12, why: 'Gravity points at the Earth, so its torque about the Earth is zero and $L=mvr\\sin\\theta$ is conserved. Small $r$ needs large $v$. Energy says the same thing: closest in, $U$ is lowest, so $K$ is highest.' },
    ],
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

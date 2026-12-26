/* Labs for charging, polarization, Compton scattering and nuclear energy. */
(function (root) {
  'use strict';
  const FB = root.FB, C = FB.C, { tall, note, bars, beam } = FB.parts, TAU = Math.PI * 2;

  // ---------- charging ----------
  // A metal ball of radius 1 with a charged rod at (px, py). With the ground wire on, charge flows until the ball sits at zero volts.
  const rod = p => p.q * 6, dist = p => Math.max(1.35, Math.hypot(p.px, p.py)), settle = p => p.ground ? -rod(p) / dist(p) : null;
  FB.addLab({
    id: 'charging', title: 'Charge without touching', topics: ['q2', 'q1', 'e.cond', 'e.redis'],
    blurb: 'A metal ball, a charged rod, and a wire to the ground. Drag the rod, and connect or cut the wire.',
    ratio: 1.9, ratioPhone: 1.05, auto: true, keep: false, slow: false, extra: { px: -3.6, py: 0.6 },
    controls: [
      { k: 'kind', label: 'Setup', options: [['rod', 'Rod and ball'], ['two', 'Two balls']], v: 'rod', only: ['em'] },
      { k: 'q', label: 'Charge on the rod', options: [[1, 'Positive'], [-1, 'Negative']], v: 1, live: true, when: p => p.kind !== 'two' }, { k: 'ground', label: 'Ground wire', options: [[0, 'Cut'], [1, 'Connected']], v: 0, live: true, when: p => p.kind !== 'two' },
      { k: 'R2', label: 'Radius of the right ball (left is 1)', min: 0.5, max: 2.5, by: 0.25, v: 2, live: true, only: ['em'], when: p => p.kind === 'two' }, { k: 'wire', label: 'Wire between them', options: [[0, 'Cut'], [1, 'Connected']], v: 0, live: true, only: ['em'], when: p => p.kind === 'two' },
    ],
    setup: () => ({ Q: 0, A: 6, B: 0 }),
    step(s, p, dt) {
      if (p.kind === 'two') { if (p.wire) { const f = (s.A / 1 - s.B / p.R2) * dt * 3 / (1 + 1 / p.R2); s.A -= f; s.B += f; } return; }
      const goal = settle(p); if (goal !== null) s.Q += (goal - s.Q) * dt * 5;
    },
    draw(pl, s, p, run) {
      const u = Math.min(pl.w / (tall(pl) ? 8.6 : 12), pl.h / 5.4), cx = pl.w * (p.kind === 'two' ? 0.27 : 0.6), cy = pl.h * 0.47;
      const mark = (x, y, v, r) => { const S = r * Math.sqrt(Math.min(1.6, Math.abs(v))); if (S < 2.2) return; const col = v > 0 ? C.F : C.x; pl.line(x - S, y, x + S, y, col, 3); if (v > 0) pl.line(x, y - S, x, y + S, col, 3); };
      const ball = (x, y, R, Q, near) => {
        pl.disc(x, y, R * u, { fill: C.solid, stroke: C.dim, w: 2 }); const n = Math.max(10, Math.round(16 * R));
        for (let i = 0; i < n; i++) { const a = i / n * TAU, v = Q / (3.2 * R) + (near ? -near.f * Math.cos(a - near.a) : 0); mark(x + (R * u - 13) * Math.cos(a), y - (R * u - 13) * Math.sin(a), v, 9); }
      };
      const ground = (x, y0, y1, on) => { pl.line(x, y0, x, on ? y1 : y0 + 12, on ? C.ink : C.faint, 2.5); if (!on) pl.line(x, y1 - 10, x, y1, C.faint, 2.5); [16, 10, 4].forEach((w, i) => pl.line(x - w, y1 + i * 6, x + w, y1 + i * 6, C.dim, 2.5)); };
      if (p.kind === 'two') {
        const bx = pl.w * 0.7; if (p.wire) pl.line(cx + u, cy, bx - p.R2 * u, cy, C.ink, 2.5); ball(cx, cy, 1, s.A * 0.6); ball(bx, cy, p.R2, s.B * 0.6);
        if (!run.thumb) { pl.text(FB.fixed(s.A, 1) + ' nC', cx, cy + u + 20, { align: 'center', weight: 650, halo: true }); pl.text(FB.fixed(s.B, 1) + ' nC', bx, cy + p.R2 * u + 20, { align: 'center', weight: 650, halo: true }); } return;
      }
      const rx = cx + p.px * u, ry = cy - p.py * u, d = dist(p), a = Math.atan2(p.py, p.px);
      ground(cx + u * 0.02, cy + u, pl.h - 26, p.ground); ball(cx, cy, 1, s.Q, { a, f: p.q * 6.5 / (d * d) });
      const L = u * 1.5, dx = -Math.cos(a) * L, dy = Math.sin(a) * L; pl.path([[rx, ry], [rx - dx, ry - dy]], p.q > 0 ? '#7a3417' : '#1d4f94', 26); pl.disc(rx, ry, 13, { fill: p.q > 0 ? '#7a3417' : '#1d4f94' }); for (let i = 0; i < 5; i++) mark(rx - dx * i / 4.6, ry - dy * i / 4.6, p.q, 5.5);
      if (run.thumb) return; const pull = Math.abs(d) < 6; if (pull) { const F = -6 * p.q * s.Q / (d * d) + 30 / d ** 5 * 2.2, S = FB.clamp(F * 26, -90, 90); if (Math.abs(S) > 7) pl.arrow(cx, cy, Math.cos(a) * S, Math.sin(a) * S, C.F, 'F', {}); }
    },
    drag(ph, x, y, pl, run) { const p = run.p; if (p.kind === 'two') return false; const u = Math.min(pl.w / (tall(pl) ? 8.6 : 12), pl.h / 5.4), wx = (x - pl.w * 0.6) / u, wy = (pl.h * 0.47 - y) / u, d = Math.hypot(wx, wy) || 1, k = Math.max(1, 1.45 / d); p.px = wx * k; p.py = wy * k; return true; },
    reads: [
      { label: 'Net charge on the ball', unit: 'nC', dp: 1, color: 'f', when: p => p.kind !== 'two', f: s => s.Q }, { label: 'Force between rod and ball', when: p => p.kind !== 'two', f: (s, p) => { const d = dist(p), F = -6 * p.q * s.Q / (d * d) + 66 / d ** 5; return Math.abs(F) < 0.12 ? 'too weak to notice' : F > 0 ? 'attraction' : 'repulsion'; } },
      { label: 'Potential of the left ball', unit: 'V', dp: 0, color: 'x', when: p => p.kind === 'two', f: s => 9 * s.A / 1 }, { label: 'Potential of the right ball', unit: 'V', dp: 0, color: 'x', when: p => p.kind === 'two', f: (s, p) => 9 * s.B / p.R2 },
    ],
    thumb: { p: { px: -1.9, py: 0.5, ground: 1 }, t: 2 },
    missions: [
      { id: 'neutral', q: 'The ball is neutral and the wire is cut. A positive rod comes close. The ball is…', opts: ['attracted', 'repelled', 'not affected'], a: 0, seq: [{ kind: 'rod', q: 1, ground: 0, px: -1.7, py: 0.3 }], wait: 1.2, why: 'Electrons shift toward the rod, which leaves the far side positive. The near side is closer, so its attraction wins over the repulsion of the far side. The ball’s total charge is still zero.' },
      { id: 'neg', q: 'Leave the ball with a negative charge, using the positive rod and never touching. Finish with the rod far away and the wire cut.', hint: 'The order matters: cut the wire while the rod is still close.', check: (s, p) => p.kind !== 'two' && p.q > 0 && !p.ground && s.Q < -1.5 && dist(p) > 3.2, why: 'With the rod close, electrons are pulled up from the ground onto the ball. Cut the wire and they’re trapped. If you take the rod away first, they run back down. Charging by induction always leaves the *opposite* sign to the rod.' },
      { id: 'share', only: ['em'], q: 'The left ball holds 6 nC. The right one is twice as large and has none. Join them with a wire. The larger ball ends up with…', opts: ['3 nC', '4 nC', '6 nC'], a: 1, seq: [{ kind: 'two', R2: 2, wire: 0 }, { wire: 1 }], wait: 1.6, why: 'Charge flows until the two *potentials* match: $kQ_1/R_1=kQ_2/R_2$. So the charge splits in the ratio of the radii, 2 nC and 4 nC. The smaller ball still has the denser charge and the stronger field at its surface.' },
    ],
  });

  // ---------- polarization ----------
  const filters = p => [0, ...(p.mid === 'none' ? [] : [+p.mid]), p.th], through = p => { let I = 0.5; const f = filters(p); for (let i = 1; i < f.length; i++) I *= Math.cos((f[i] - f[i - 1]) * FB.RAD) ** 2; return I < 1e-9 ? 0 : I; };
  FB.addLab({
    id: 'polar', title: 'Polarizing filters', topics: ['w3'],
    blurb: 'Light passes through two or three filters. Drag the last one around and watch what gets through.',
    ratio: 2.1, ratioPhone: 1.15, auto: true, keep: false, slow: false,
    controls: [{ k: 'th', label: 'Last filter, from vertical', unit: '°', min: 0, max: 180, by: 5, v: 30, live: true }, { k: 'mid', label: 'Extra filter in the middle', options: [['none', 'None'], [30, '30°'], [45, '45°'], [90, '90°']], v: 'none', live: true }],
    step(s, p, dt) { s.ph = (s.ph || 0) + dt * 5; },
    draw(pl, s, p, run) {
      const f = filters(p), n = f.length, cy = pl.h * 0.46, R = Math.min(pl.h * 0.28, pl.w * 0.1), x = i => pl.w * (0.24 + 0.46 * i / (n - 1)), sq = 0.45, end = pl.w * 0.93;
      const wave = (x0, x1, a, amp) => { if (amp < 0.02) return; const pts = [], A = R * 0.72 * amp; for (let X = x0; X <= x1; X += 3) { const v = A * Math.sin(X * 0.13 - (s.ph || 0)); pts.push([X + v * Math.sin(a) * sq, cy - v * Math.cos(a)]); } pl.path(pts, C.v, 2.5); };
      for (let k = 0; k < 4; k++) wave(6, x(0) - 4, k * Math.PI / 4 + 0.2, 0.75); let I = 0.5;
      f.forEach((a, i) => { if (i) I *= Math.cos((a - f[i - 1]) * FB.RAD) ** 2; const X = x(i), g = a * FB.RAD;
        const c = pl.c; c.save(); c.translate(X, cy); c.scale(sq, 1); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fillStyle = 'rgba(205,210,220,.16)'; c.fill(); c.strokeStyle = C.dim; c.lineWidth = 2.5; c.stroke(); c.clip(); c.rotate(g); c.strokeStyle = 'rgba(244,244,241,.6)'; c.lineWidth = 1.6; for (let k = -6; k <= 6; k++) { c.beginPath(); c.moveTo(k * R / 6.5, -R); c.lineTo(k * R / 6.5, R); c.stroke(); } c.restore();
        wave(X + 5, i === n - 1 ? end - R * 0.3 : x(i + 1) - 4, g, Math.sqrt(I / 0.5)); if (!run.thumb) pl.text(a + '°', X, cy + R + 18, { align: 'center', weight: 650, halo: true });
      });
      const b = Math.pow(I / 0.5, 0.6); pl.c.save(); pl.c.translate(end, cy); pl.c.scale(sq, 1); pl.c.beginPath(); pl.c.arc(0, 0, R * 0.8, 0, TAU); pl.c.fillStyle = `rgb(${Math.round(20 + 225 * b)},${Math.round(22 + 218 * b)},${Math.round(24 + 176 * b)})`; pl.c.fill(); pl.c.strokeStyle = C.faint; pl.c.lineWidth = 2; pl.c.stroke(); pl.c.restore();
      if (!run.thumb && !tall(pl)) note(pl, 'Ordinary light, vibrating every way', {});
    },
    drag(ph, x, y, pl, run) { const f = filters(run.p), X = pl.w * 0.7, cy = pl.h * 0.46, a = Math.atan2((x - X) / 0.45, cy - y) / FB.RAD; run.p.th = Math.round(((a % 180) + 180) % 180 / 5) * 5; return !!f; },
    reads: [{ label: 'Gets through the first filter', unit: '%', dp: 0, f: () => 50 }, { label: 'Gets through them all', unit: '%', dp: 0, color: 'v', f: (s, p) => through(p) * 100 }],
    thumb: { p: { th: 40 }, t: 1 },
    missions: [
      { id: 'cross', q: 'Turn the last filter to 90° from the first. How much light gets through?', opts: ['half of it', 'a little', 'none'], a: 2, seq: [{ mid: 'none', th: 0 }, { th: 90 }], wait: 1.4, why: 'After the first filter the light vibrates only vertically. A filter turned by 90° passes only horizontal vibration, and there is none left. Only a transverse wave can be stopped like this, so polarization shows that light is transverse.' },
      { id: 'third', q: 'The two filters are crossed and it’s dark. Now slide a *third* filter in between, at 45°.', opts: ['It stays dark', 'Some light gets through', 'It gets as bright as with one filter'], a: 1, seq: [{ mid: 'none', th: 90 }, { mid: 45 }], wait: 1.4, why: 'A filter doesn’t only block. What it passes comes out vibrating along *its own* direction. At 45° the light has a part along the last filter again, so some gets through, a quarter of what passed the first.' },
      { id: 'dim', q: 'With no middle filter, cut the light to exactly half of what passed the first filter.', check: (s, p) => p.mid === 'none' && Math.abs(through(p) - 0.25) < 0.002, why: 'At 45° the vibration splits evenly between the direction that passes and the one that doesn’t.' },
    ],
  });

  // ---------- Compton scattering ----------
  const LC = 2.426, shift = th => LC * (1 - Math.cos(th * FB.RAD)), E = pm => 1239.84 / pm; // keV for picometres
  const kick = p => { const l2 = p.l + shift(p.th), a = p.th * FB.RAD, x = 1 / p.l - Math.cos(a) / l2, y = -Math.sin(a) / l2; return { l2, x, y, K: E(p.l) - E(l2), a: Math.atan2(y, x) }; };
  const HIT = 1.1;
  FB.addLab({
    id: 'compton', title: 'Compton scattering', topics: ['n6'],
    blurb: 'An x-ray photon hits an electron that is sitting still. Both leave the collision, and the photon comes out with a longer wave.',
    ratio: 1.9, ratioPhone: 1.1, go: 'Fire',
    controls: [{ k: 'l', label: 'Wavelength going in', unit: 'pm', min: 2, max: 40, by: 1, v: 6 }, { k: 'th', label: 'Photon leaves at', unit: '°', min: 0, max: 180, by: 5, v: 70 }],
    layers: [{ k: 'p', label: 'Momentum', color: 'p' }], span: () => 2.6, step() {}, over: (s, p, run) => run.t > 2.6,
    draw(pl, s, p, run) {
      const t = run.time, cx = pl.w * 0.42, cy = pl.h * 0.5, v = pl.w * 0.3, k = kick(p), a = p.th * FB.RAD, ps = pl.w / 40, shown = run.thumb || t > 0;
      const wave = (d, ang, l, col) => { const n = 90, L = Math.max(46, pl.w * 0.09), w = 3.2 * Math.sqrt(l) * Math.max(1, ps / 14) * 1.5, pts = []; for (let i = 0; i <= n; i++) { const q = (i / n - 0.5) * L, A = 11 * Math.exp(-((q / L * 2.6) ** 2)) * Math.cos(q / w * TAU / 1.6); pts.push([cx + (d + q) * Math.cos(ang) - A * Math.sin(ang), cy - (d + q) * Math.sin(ang) - A * Math.cos(ang)]); } pl.path(pts, col, 2.5); };
      pl.line(0, cy, pl.w, cy, C.grid, 1.5); if (t >= HIT || !shown || run.thumb) { pl.line(cx, cy, cx + pl.w * Math.cos(a), cy - pl.w * Math.sin(a), C.faint, 1.5, [5, 5]); if (p.th) pl.line(cx, cy, cx + pl.w * Math.cos(k.a), cy - pl.w * Math.sin(k.a), C.faint, 1.5, [5, 5]); }
      const T = run.thumb ? 2 : t; if (T < HIT) { wave((T - HIT) * v, 0, p.l, C.x); pl.disc(cx, cy, 8, {}); } else { wave((T - HIT) * v, a, k.l2, C.x); const ve = Math.min(0.95, Math.sqrt(k.K / 60)) * v; pl.disc(cx + (T - HIT) * ve * Math.cos(k.a), cy - (T - HIT) * ve * Math.sin(k.a), 8, {}); }
      if (run.thumb) { wave(-v * 0.9, 0, p.l, C.x); return; }
      if (run.show.p) { const m = Math.min(pl.w, pl.h * 1.6) * 0.14 * p.l, bx = 18, by = pl.h - 24 - (p.th > 0 ? 0 : 0), P = [m / p.l, m / k.l2]; pl.arrow(bx, by, P[0], 0, C.p, '', {}); pl.arrow(bx, by, P[1] * Math.cos(a), P[1] * Math.sin(a), C.x, '', {}); pl.arrow(bx + P[1] * Math.cos(a), by - P[1] * Math.sin(a), k.x * m, k.y * m, C.v, '', {}); }
      const lab = (s, col, i) => { pl.line(pl.w - 150, 18 + i * 19, pl.w - 136, 18 + i * 19, col, 3); pl.text(s, pl.w - 130, 18 + i * 19, { halo: true }); }; if (run.show.p) { lab('photon before', C.p, 0); lab('photon after', C.x, 1); lab('electron after', C.v, 2); }
    },
    reads: [
      { label: 'Wavelength going out', unit: 'pm', dp: 2, color: 'x', f: (s, p) => kick(p).l2 }, { label: 'Shift', unit: 'pm', dp: 2, color: 'x', f: (s, p) => shift(p.th) },
      { label: 'Photon energy, before', unit: 'keV', dp: 1, f: (s, p) => E(p.l) }, { label: 'Given to the electron', unit: 'keV', dp: 1, color: 'v', f: (s, p) => kick(p).K },
    ],
    graphs: [{ label: 'Shift against angle', h: 200, draw(g, s, p) { g.axes([0, 180], [0, 5], { yl: 'Shift in wavelength (pm)', xl: 'angle of the photon (°)', xt: Object.assign([0, 45, 90, 135, 180], { step: 45 }) }); g.curve(shift, 'qx'); g.dot(p.th, shift(p.th), 'qx', 6); }, drag(ph, x, y, g, run) { run.p.th = FB.clamp(Math.round(g.at(x, y)[0] / 5) * 5, 0, 180); return 'reset'; } }],
    thumb: { p: { th: 60 }, t: 0 },
    missions: [
      { id: 'back', q: 'At which angle does the photon lose the most energy?', opts: ['When it barely glances off, near 0°', 'When it leaves sideways, at 90°', 'When it bounces straight back, at 180°'], a: 2, seq: [{ l: 6, th: 20 }, { th: 90 }, { th: 180 }], why: 'Bouncing straight back is the biggest change in the photon’s momentum, so the electron takes the biggest kick. The formula agrees: $1-\\cos\\theta$ is largest, 2, at 180°.' },
      { id: 'lam', q: 'Use x-rays with five times the wavelength, at the same angle. The *shift* in wavelength is…', opts: ['five times larger', 'the same', 'five times smaller'], a: 1, seq: [{ l: 6, th: 90 }, { l: 30 }], why: 'The shift depends only on the angle: $\\Delta\\lambda=\\frac{h}{m_ec}(1-\\cos\\theta)$. It’s a few picometers at most, a big change for x-rays and far too small to notice in visible light.' },
      { id: 'quarter', q: 'Send the photon out with a shift of exactly $h/m_ec=2.43$ pm.', check: (s, p, r) => p.th === 90 && r.t > 0, why: 'At 90° the cosine is zero, so the shift is exactly $h/m_ec$.' },
    ],
  });

  // ---------- nuclear energy ----------
  // Nuclide: [name, mass number, protons, atomic mass (u)]
  const N = { n: ['n', 1, 0, 1.008665], H2: ['²H', 2, 1, 2.014102], H3: ['³H', 3, 1, 3.016049], He4: ['⁴He', 4, 2, 4.002602], U235: ['²³⁵U', 235, 92, 235.043930], Ba141: ['¹⁴¹Ba', 141, 56, 140.914411], Kr92: ['⁹²Kr', 92, 36, 91.926156], Ra226: ['²²⁶Ra', 226, 88, 226.025410], Rn222: ['²²²Rn', 222, 86, 222.017578] };
  const RX = { fusion: [['H2', 'H3'], ['He4', 'n']], fission: [['n', 'U235'], ['Ba141', 'Kr92', 'n', 'n', 'n']], alpha: [['Ra226'], ['Rn222', 'He4']] };
  const mass = a => a.reduce((t, k) => t + N[k][3], 0), Qval = p => (mass(RX[p.rx][0]) - mass(RX[p.rx][1])) * 931.494;
  const BE = [[1, 0], [2, 1.112], [3, 2.827], [4, 7.074], [6, 5.332], [7, 5.606], [9, 6.463], [11, 6.928], [12, 7.680], [14, 7.476], [16, 7.976], [19, 7.779], [20, 8.032], [24, 8.261], [28, 8.448], [32, 8.493], [40, 8.551], [56, 8.790], [62, 8.795], [84, 8.717], [92, 8.513], [98, 8.635], [120, 8.505], [141, 8.326], [150, 8.250], [184, 8.005], [208, 7.867], [226, 7.662], [235, 7.591], [238, 7.570]];
  const NAMES = { 2: 'hydrogen-2', 4: 'helium-4', 12: 'carbon-12', 16: 'oxygen-16', 56: 'iron-56', 62: 'nickel-62', 92: 'krypton-92', 141: 'barium-141', 208: 'lead-208', 226: 'radium-226', 235: 'uranium-235' };
  FB.addLab({
    id: 'nuclei', title: 'Energy from the nucleus', topics: ['n7', 'n8'],
    blurb: 'Join two light nuclei or split a heavy one, and weigh what’s there before and after.',
    ratio: 2.1, ratioPhone: 1.3, go: 'React', extra: { A: 235 },
    controls: [{ k: 'rx', label: 'Reaction', options: [['fusion', 'Fusion'], ['fission', 'Fission'], ['alpha', 'Alpha decay']], v: 'fusion' }],
    span: () => 3, step() {}, over: (s, p, run) => run.t > 3,
    draw(pl, s, p, run) {
      const t = run.thumb ? 2.2 : run.time, [L, R] = RX[p.rx], cx = pl.w / 2, cy = pl.h * 0.52, u = Math.min(pl.w / 34, pl.h / 15), hit = 1.2;
      const nuc = (k, x, y) => { const [name, A, Z] = N[k], g = FB.rng(A * 7 + Z), r = u * 0.62, pts = []; for (let i = 0; i < A; i++) { const q = Math.sqrt((i + 0.5) / A) * r * Math.sqrt(A) * 0.82, a = i * 2.39996; pts.push([x + q * Math.cos(a), y + q * Math.sin(a), 0]); } const order = g.shuffle(pts.map((_, i) => i)); order.slice(0, Z).forEach(i => { pts[i][2] = 1; }); for (const [X, Y, pr] of pts) pl.disc(X, Y, A > 40 ? r * 0.72 : r * 0.95, { fill: pr ? C.F : '#c9cbc7', stroke: C.bg, w: A > 40 ? 0.8 : 1.4 }); const R0 = r * Math.sqrt(A) * 0.82 + r; pl.text(name, x, y + R0 + 13 > pl.h - 6 ? y - R0 - 12 : y + R0 + 13, { align: 'center', weight: 650, halo: true, size: 14 }); };
      if (t < hit) { const d = (1 - (t / hit) ** 1.3) * pl.w * 0.36; if (L.length === 1) { const j = t > 0.5 ? Math.sin(t * 60) * 1.5 : 0; nuc(L[0], cx + j, cy); } else { const big = L[0] === 'n' ? 1 : null; nuc(L[0], cx - (big ? d + u * 4 * Math.min(1, d / 40) : d / 1.4 + u * 0.8), cy); nuc(L[1], cx + (big ? 0 : d / 1.4 + u * 0.8), cy); } }
      else {
        const T = t - hit, burst = Math.max(0, 1 - T * 1.6), e = 1 - Math.exp(-T * 1.5); if (burst) pl.disc(cx, cy, u * (3 + 16 * T), { fill: null, stroke: C.F, w: 3, alpha: burst });
        const total = mass(R), dirs = { fusion: [[-1, 0.12], [1, -0.12]], fission: [[-0.62, 0.3], [0.72, -0.22], [-0.2, -1], [0.25, 1], [1, 0.75]], alpha: [[-0.12, 0], [1, -0.2]] }[p.rx];
        R.forEach((k, i) => { const [dx, dy] = dirs[i], far = N[k][1] > 40 ? 0.55 : 1; nuc(k, cx + dx * e * pl.w * 0.4 * (p.rx === 'fission' && N[k][1] > 40 ? 0.95 : far), cy + dy * e * pl.h * 0.34); }); void total;
      }
      if (!run.thumb && !tall(pl)) { pl.disc(18, 18, 6, { fill: C.F }); pl.text('proton', 30, 18, {}); pl.disc(98, 18, 6, { fill: '#c9cbc7' }); pl.text('neutron', 110, 18, {}); }
    },
    reads: [
      { label: 'Mass before', f: (s, p) => mass(RX[p.rx][0]).toFixed(4) + ' u' }, { label: 'Mass after', f: (s, p) => mass(RX[p.rx][1]).toFixed(4) + ' u' },
      { label: 'Energy released', unit: 'MeV', dp: 1, color: 'f', f: (s, p) => Qval(p) }, { label: 'Per nucleon', unit: 'MeV', dp: 2, color: 'f', f: (s, p) => Qval(p) / RX[p.rx][0].reduce((t, k) => t + N[k][1], 0) },
    ],
    graphs: [{ label: 'Binding energy', h: 240, draw(g, s, p) {
      g.axes([0, 240], [0, 10], { yl: 'Binding energy per nucleon (MeV)', xl: 'number of protons and neutrons' }); g.curve(BE, 'ink2', { w: 1.5 }); BE.forEach(([A, b]) => g.disc(g.X(A), g.Y(b), 3, { fill: FB.ink('ink2') }));
      const [A, b] = BE.reduce((m, q) => Math.abs(q[0] - p.A) < Math.abs(m[0] - p.A) ? q : m); g.dot(A, b, 'qf', 6.5); const name = NAMES[A]; g.lab((name ? FB.tr(name) + ': ' : `A = ${A}: `) + b.toFixed(2) + ' MeV', FB.clamp(g.X(A) + 10, 60, g.area.R - 150), g.Y(b) + (b > 7 ? 24 : -14), { halo: true, weight: 650 });
    }, drag(ph, x, y, g, run) { const a = g.at(x, y)[0]; run.p.A = BE.reduce((m, q) => Math.abs(q[0] - a) < Math.abs(m[0] - a) ? q : m)[0]; return true; } }],
    thumb: { p: { rx: 'fission' }, t: 0 },
    missions: [
      { id: 'mass', q: 'Two hydrogen nuclei fuse into helium and a neutron. Compared with the start, the pieces at the end have…', opts: ['less mass', 'the same mass', 'more mass'], a: 0, seq: [{ rx: 'fusion' }], why: 'There are five nucleons before and after, but the end products have 0.019 u less mass. That missing mass is the energy that came out: $E=mc^2$ gives 17.6 MeV.' },
      { id: 'peak', q: 'Drag along the lower graph and find the nucleus that is hardest to take apart.', check: (s, p, r) => (p.A === 62 || p.A === 56), hint: 'Binding energy per nucleon is what it costs, on average, to pull one out.', why: 'Around iron and nickel, each nucleon is bound by almost 8.8 MeV. Moving *toward* that peak from either side releases energy.' },
      { id: 'both', q: 'Splitting uranium releases energy, and so does joining hydrogen. What do they have in common?', opts: ['The products are bound more tightly, per nucleon', 'The products have more nucleons', 'Protons turn into neutrons'], a: 0, seq: [{ rx: 'fission' }], why: 'Both move toward the peak of the binding curve, uranium from the right and hydrogen from the left. Tighter binding means less mass, and the difference comes out as energy.' },
    ],
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* Labs on circuits: a resistor bench that can stand its voltages up as heights, and circuits that change with time. */
(function (root) {
  'use strict';
  const FB = root.FB, C = FB.C, { tall, note } = FB.parts;

  /** Solve A x = b by elimination. Small, dense, well-conditioned systems only. */
  function solve(A, b) {
    const n = b.length, M = A.map((r, i) => [...r, b[i]]);
    for (let i = 0; i < n; i++) {
      let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j;
      if (Math.abs(M[p][i]) < 1e-14) continue; [M[i], M[p]] = [M[p], M[i]];
      for (let j = 0; j < n; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let k = i; k <= n; k++) M[j][k] -= f * M[i][k]; }
    }
    return M.map((r, i) => Math.abs(r[i]) < 1e-14 ? 0 : r[n] / r[i]);
  }
  /**
   * Node voltages for resistors and batteries. parts: [{a, b, R}] or [{a, b, emf, r}] with b the + side.
   * Node 0 is ground. Returns {V, I} with I flowing a -> b inside each part.
   */
  function network(nodes, parts) {
    const n = nodes - 1, A = Array.from({ length: n }, () => new Array(n).fill(0)), J = new Array(n).fill(0);
    for (let i = 0; i < n; i++) A[i][i] += 1e-9; // keeps a cut-off branch solvable
    for (const c of parts) {
      const g = 1 / (c.emf !== undefined ? c.r : c.R), e = c.emf || 0;
      for (const [u, v, s] of [[c.a, c.b, 1], [c.b, c.a, -1]]) if (u) { A[u - 1][u - 1] += g; if (v) A[u - 1][v - 1] -= g; J[u - 1] -= s * e * g; }
    }
    const V = [0, ...solve(A, J)];
    return { V, I: parts.map(c => (V[c.a] - V[c.b] + (c.emf || 0)) / (c.emf !== undefined ? c.r : c.R)) };
  }
  FB.network = network;

  const OPEN = 1e9, TINY = 1e-6;
  // Plan positions are in grid units; each part is a straight run between two points.
  const LAYOUT = {
    series: { nodes: 4, parts: p => [{ n: 'ε', emf: p.e, r: p.r + TINY, a: 0, b: 1, at: [[0, 0], [0, 3]] }, { n: 'R₁', R: p.R1, a: 1, b: 2, at: [[0, 3], [6, 3]] }, { n: 'R₂', R: p.R2, a: 2, b: 3, at: [[6, 3], [6, 0]] }, { n: 'R₃', R: p.R3, a: 3, b: 0, at: [[6, 0], [0, 0]] }], wires: [] },
    parallel: { nodes: 2, parts: p => [{ n: 'ε', emf: p.e, r: p.r + TINY, a: 0, b: 1, at: [[0, 0], [0, 3]] }, { n: 'R₁', R: p.R1, a: 1, b: 0, at: [[2, 3], [2, 0]] }, { n: 'R₂', R: p.R2, a: 1, b: 0, at: [[4, 3], [4, 0]] }, { n: 'R₃', R: p.R3, a: 1, b: 0, at: [[6, 3], [6, 0]] }],
      wires: [{ n: 1, at: [[0, 3], [2, 3]], i: I => I[0] }, { n: 1, at: [[2, 3], [4, 3]], i: I => I[2] + I[3] }, { n: 1, at: [[4, 3], [6, 3]], i: I => I[3] }, { n: 0, at: [[6, 0], [4, 0]], i: I => I[3] }, { n: 0, at: [[4, 0], [2, 0]], i: I => I[2] + I[3] }, { n: 0, at: [[2, 0], [0, 0]], i: I => I[0] }] },
    mixed: { nodes: 3, parts: p => [{ n: 'ε', emf: p.e, r: p.r + TINY, a: 0, b: 1, at: [[0, 0], [0, 3]] }, { n: 'R₁', R: p.R1, a: 1, b: 2, at: [[0, 3], [3.4, 3]] }, { n: 'R₂', R: p.R2, a: 2, b: 0, at: [[3.4, 3], [3.4, 0]] }, { n: 'R₃', R: p.R3, a: 2, b: 0, at: [[6, 3], [6, 0]] }],
      wires: [{ n: 2, at: [[3.4, 3], [6, 3]], i: I => I[3] }, { n: 0, at: [[6, 0], [3.4, 0]], i: I => I[3] }, { n: 0, at: [[3.4, 0], [0, 0]], i: I => I[0] }] },
    loops: { nodes: 4, parts: p => [{ n: 'ε₁', emf: p.e, r: p.r + TINY, a: 0, b: 1, at: [[0, 0], [0, 3]] }, { n: 'R₁', R: p.R1, a: 1, b: 2, at: [[0, 3], [3, 3]] }, { n: 'R₃', R: p.R3, a: 2, b: 0, at: [[3, 3], [3, 0]] }, { n: 'R₂', R: p.R2, a: 3, b: 2, at: [[6, 3], [3, 3]] }, { n: 'ε₂', emf: p.e2, r: p.r + TINY, a: 0, b: 3, at: [[6, 0], [6, 3]] }],
      wires: [{ n: 0, at: [[3, 0], [0, 0]], i: I => I[0] }, { n: 0, at: [[3, 0], [6, 0]], i: I => I[4] }] },
  };
  const bench = p => {
    const L = LAYOUT[p.how], parts = L.parts(p).map(c => c.R !== undefined && p.cut && c.n === ['', 'R₁', 'R₂', 'R₃'][p.cut] ? { ...c, R: OPEN, open: true } : c);
    const { V, I } = network(L.nodes, parts); return { L, parts, V, I };
  };
  FB.addLab({
    id: 'circuit', title: 'Resistor bench', topics: ['c5', 'c6', 'c7', 'c2', 'c4', 'c3', 'c1'],
    blurb: 'Four circuits to rewire. Switch to the raised view and voltage becomes height: batteries lift charge, resistors let it slide back down.',
    ratio: 1.75, ratioPhone: 1.05, keep: false, slow: false, dt: 1 / 120, speed: 1,
    controls: [
      { k: 'how', label: 'Circuit', options: [['series', 'Series'], ['parallel', 'Parallel'], ['mixed', 'Mixed'], ['loops', 'Two loops']], v: 'mixed', live: true },
      { k: 'view', label: 'Show it', options: [[0, 'Flat'], [1, 'Voltage as height']], v: 1, live: true },
      { k: 'e', label: 'Battery', unit: 'V', min: 0, max: 12, by: 0.5, v: 12, live: true },
      { k: 'e2', label: 'Second battery', unit: 'V', min: 0, max: 12, by: 0.5, v: 6, live: true, when: p => p.how === 'loops' },
      { k: 'R1', label: 'R₁', unit: 'Ω', min: 1, max: 20, by: 1, v: 4, live: true }, { k: 'R2', label: 'R₂', unit: 'Ω', min: 1, max: 20, by: 1, v: 12, live: true }, { k: 'R3', label: 'R₃', unit: 'Ω', min: 1, max: 20, by: 1, v: 6, live: true },
      { k: 'r', label: 'Internal resistance', unit: 'Ω', min: 0, max: 4, by: 0.5, v: 0, live: true },
      { k: 'cut', label: 'Take out', options: [[0, 'Nothing'], [1, 'R₁'], [2, 'R₂'], [3, 'R₃']], v: 0, live: true },
    ],
    setup: p => ({ ph: {}, tilt: p.view }),
    step(s, p, dt) { const { parts, L, I } = bench(p); s.tilt += FB.clamp(p.view - s.tilt, -2.4 * dt, 2.4 * dt); parts.forEach((c, i) => { s.ph['p' + i] = ((s.ph['p' + i] || 0) + I[i] * dt * 0.55) % 1000; }); L.wires.forEach((w, i) => { s.ph['w' + i] = ((s.ph['w' + i] || 0) + w.i(I) * dt * 0.55) % 1000; }); },
    draw(pl, s, p, run) {
      const { L, parts, V, I } = bench(p), ph = tall(pl), T = run.time === 0 ? p.view : s.tilt, e = T * T * (3 - 2 * T);
      const sx = pl.w * (ph ? 0.105 : 0.098), skew = sx * 0.5 * e, sy = FB.lerp(pl.h * 0.2, pl.h * 0.115, e), vh = e * pl.h * 0.036, W = 6 * sx + 3 * skew;
      const x0 = (pl.w - W) / 2, y0 = pl.h * FB.lerp(0.8, 0.9, e), P = (x, y, v = 0) => [x0 + x * sx + y * skew, y0 - y * sy - v * vh];
      const nodesAt = []; const add = (q, n) => { if (!nodesAt.some(([a]) => a[0] === q[0] && a[1] === q[1])) nodesAt.push([q, n]); };
      parts.forEach(c => { add(c.at[0], c.a); add(c.at[1], c.b); }); L.wires.forEach(w => { add(w.at[0], w.n); add(w.at[1], w.n); });
      if (e > 0.02) { // the floor plan, and a post under every corner
        pl.c.globalAlpha = e; for (const c of [...parts, ...L.wires]) { const [a, b] = c.at; pl.line(...P(...a), ...P(...b), '#33373e', 2); }
        for (const [q, n] of nodesAt) if (V[n] > 0.05) pl.line(...P(...q), ...P(...q, V[n]), '#3d424a', 1.5, [3, 4]); pl.c.globalAlpha = 1;
      }
      const dots = (a, b, phase, i) => { const [X, Y] = a, [U, Z] = b, len = Math.hypot(U - X, Z - Y), gap = 26, n = Math.floor(len / gap); if (Math.abs(i) < 1e-4) return; for (let k = 0; k < n; k++) { const f = (((k + phase) % n) + n) % n / n; pl.disc(X + (U - X) * f, Y + (Z - Y) * f, 3.6, { fill: C.v, stroke: C.bg, w: 1.5 }); } };
      const label = (x, y, name, text) => { const hw = text.length * 3.4 + 4; x = FB.clamp(x, hw, pl.w - hw); pl.text(name, x, y - 9, { align: 'center', weight: 700, size: 15, halo: true }); pl.text(text, x, y + 9, { align: 'center', halo: true }); };
      L.wires.forEach((w, i) => { const a = P(...w.at[0], V[w.n]), b = P(...w.at[1], V[w.n]); pl.line(...a, ...b, C.ink, 3); dots(a, b, s.ph['w' + i] || 0, w.i(I)); });
      parts.forEach((c, i) => {
        const a = P(...c.at[0], V[c.a]), b = P(...c.at[1], V[c.b]), dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const vert = Math.abs(c.at[0][0] - c.at[1][0]) < 0.1, right = c.at[0][0] > 2.9, side = vert ? [(right || c.at[0][0] > 1 ? 1 : -1) * (ph ? 46 : 62), 0] : [0, c.at[0][1] > 1 ? -36 : 32];
        if (c.emf !== undefined) {
          const g = 7, m1 = [mid[0] - ux * g, mid[1] - uy * g], m2 = [mid[0] + ux * g, mid[1] + uy * g]; pl.line(...a, ...m1, C.ink, 3); pl.line(...m2, ...b, C.ink, 3);
          const nx = vert ? 1 : -uy, ny = vert ? 0 : ux; pl.line(m1[0] - nx * 11, m1[1] - ny * 11, m1[0] + nx * 11, m1[1] + ny * 11, C.ink, 5); pl.line(m2[0] - nx * 22, m2[1] - ny * 22, m2[0] + nx * 22, m2[1] + ny * 22, C.ink, 3);
          dots(a, b, s.ph['p' + i] || 0, I[i]); if (!run.thumb) label(mid[0] + (c.n === 'ε₂' ? 52 : -52), mid[1], c.n, FB.fixed(V[c.b] - V[c.a], 1) + ' V');
        } else {
          const P0 = I[i] * I[i] * c.R, half = Math.min(len * 0.3, 38);
          if (P0 > 0.01 && !c.open) { const gl = pl.c.createRadialGradient(...mid, 4, ...mid, 60); gl.addColorStop(0, `rgba(240,113,58,${Math.min(0.75, P0 / 26)})`); gl.addColorStop(1, 'rgba(240,113,58,0)'); pl.c.fillStyle = gl; pl.c.fillRect(mid[0] - 60, mid[1] - 60, 120, 120); }
          pl.line(...a, mid[0] - ux * half, mid[1] - uy * half, C.ink, 3); pl.line(mid[0] + ux * half, mid[1] + uy * half, ...b, C.ink, 3);
          if (c.open) { pl.disc(mid[0] - ux * half, mid[1] - uy * half, 4, {}); pl.disc(mid[0] + ux * half, mid[1] + uy * half, 4, {}); }
          else { const z = [[mid[0] - ux * half, mid[1] - uy * half]]; for (let k = 0; k < 6; k++) { const f = -half + (k + 0.5) * half / 3, w = k % 2 ? 9 : -9; z.push([mid[0] + ux * f - uy * w, mid[1] + uy * f + ux * w]); } z.push([mid[0] + ux * half, mid[1] + uy * half]); pl.path(z, C.F, 3.5); }
          dots(a, b, s.ph['p' + i] || 0, I[i]);
          if (!run.thumb) label(mid[0] + side[0], mid[1] + side[1], c.n, c.open ? 'open' : `${FB.fixed(Math.abs(I[i]), 2)} A, ${FB.fixed(Math.abs(V[c.a] - V[c.b]), 1)} V`);
        }
      });
      for (const [q, n] of nodesAt) pl.disc(...P(...q, V[n]), 4, { fill: C.ink, stroke: null });
      if (!run.thumb && e > 0.5) note(pl, ph ? 'Height is voltage' : 'Height is voltage. Go around any loop and you end up at the height you left.');
    },
    reads: [
      { label: 'Current from the battery', unit: 'A', dp: 2, color: 'v', f: (s, p) => bench(p).I[0] }, { label: 'Equivalent resistance', unit: 'Ω', dp: 2, when: p => p.how !== 'loops', f: (s, p) => { const b = bench(p); return Math.abs(b.I[0]) < 1e-5 ? Infinity : b.V[1] / b.I[0]; } },
      { label: 'Battery terminal voltage', unit: 'V', dp: 2, color: 'x', f: (s, p) => bench(p).V[1] }, { label: 'Power to the resistors', unit: 'W', dp: 1, color: 'f', f: (s, p) => { const b = bench(p); return b.parts.reduce((n, c, i) => n + (c.R !== undefined && !c.open ? b.I[i] ** 2 * c.R : 0), 0); } },
    ],
    thumb: { p: { how: 'loops', e: 12, e2: 9, R1: 4, R2: 6, R3: 8 }, t: 0.8 },
    missions: [
      { id: 'cutp', q: 'Three resistors in parallel across an ideal battery. Take out $R_3$. The current through $R_1$…', opts: ['goes up', 'goes down', 'doesn’t change'], a: 2, set: { how: 'parallel', e: 12, R1: 6, R2: 12, R3: 6, r: 0, cut: 0 }, script: [[1.2, { cut: 3 }]], wait: 2.4, why: 'Each branch still has the full battery voltage across it. The battery supplies less total current, but $R_1$ can’t tell. That’s why the lights in your house are in parallel.' },
      { id: 'cutm', q: 'In the mixed circuit, take out $R_3$. The voltage across $R_2$…', opts: ['goes up', 'goes down', 'doesn’t change'], a: 0, set: { how: 'mixed', e: 12, R1: 4, R2: 12, R3: 6, r: 0, cut: 0, view: 1 }, script: [[1.2, { cut: 3 }]], wait: 2.6, why: 'Losing a parallel branch raises the total resistance, so less current flows through $R_1$ and less voltage is lost there. What’s left for $R_2$ goes from 6 V to 9 V.' },
      { id: 'match', q: 'With 2 Ω of internal resistance, set up a single path that takes the most power out of the battery. Use the series circuit.', hint: 'The outside resistance can’t go below 3 Ω here. Get as close to 2 Ω as you can.', check: (s, p) => p.how === 'series' && p.r === 2 && p.R1 + p.R2 + p.R3 === 3 && !p.cut, why: 'Power to the load, $\\varepsilon^2R/(R+r)^2$, peaks at $R=r$. Much smaller loads draw a big current but waste most of the energy inside the battery.' },
      { id: 'zero', q: 'In the two-loop circuit, choose values so that no current flows through $R_2$.', hint: 'Then $R_2$ drops no voltage, so $R_3$ has to have $\\varepsilon_2$ across it.', check: (s, p) => { if (p.how !== 'loops' || p.cut) return false; const b = bench(p); return Math.abs(b.I[3]) < 0.004 && p.e2 > 0; }, why: 'If $I_2=0$ the same current runs through $R_1$ and $R_3$, and $\\varepsilon_2=\\varepsilon_1R_3/(R_1+R_3)$. The second battery just balances the voltage already there. This is how a potentiometer measures an unknown emf.' },
    ],
  });

  // ================= Transients =================
  const kindT = p => p.kind;
  const rate = {
    // s.a: capacitor voltage (rc, lc) in volts; s.b: current in amperes (lr, lc)
    rc: (s, p) => { const src = p.on ? p.e : 0, R = p.R * 1000, Cf = p.C * 1e-6; return [(src - s.a) / (R * Cf), 0]; },
    lr: (s, p) => { const src = p.on ? p.e : 0; return [0, (src - s.b * p.RL) / p.Lh]; },
    lc: (s, p) => [s.b / (p.CL * 1e-3), -s.a / p.Lh],
  };
  const tau = p => p.kind === 'rc' ? p.R * p.C * 1e-3 : p.kind === 'lr' ? p.Lh / p.RL : 2 * Math.PI * Math.sqrt(p.Lh * p.CL * 1e-3);
  const cur = (s, p) => p.kind === 'rc' ? ((p.on ? p.e : 0) - s.a) / (p.R * 1000) : s.b;
  FB.addLab({
    id: 'transient', title: 'Circuits that take time', topics: ['c8', 'e.lr', 'e.lc', 'q6'],
    blurb: 'Close the switch and watch a capacitor fill or an inductor resist. Every graph can be dragged back in time.',
    go: 'Run', ratio: 2, ratioPhone: 1.2, window: 8,
    controls: [
      { k: 'kind', label: 'Circuit', options: [['rc', 'RC'], ['lr', 'LR'], ['lc', 'LC']], v: 'rc', when: () => FB.store.s.course.id === 'em' },
      { k: 'on', label: 'Switch', options: [[1, 'To the battery'], [0, 'Around it']], v: 1, live: true, when: p => p.kind !== 'lc' },
      { k: 'e', label: 'Battery', unit: 'V', min: 1, max: 12, by: 0.5, v: 9, live: true, when: p => p.kind !== 'lc' },
      { k: 'R', label: 'Resistance', unit: 'kΩ', min: 1, max: 20, by: 0.5, v: 5, live: true, when: p => p.kind === 'rc' }, { k: 'C', label: 'Capacitance', unit: 'μF', min: 50, max: 500, by: 10, v: 200, live: true, when: p => p.kind === 'rc' },
      { k: 'RL', label: 'Resistance', unit: 'Ω', min: 1, max: 20, by: 0.5, v: 5, live: true, when: p => p.kind === 'lr' }, { k: 'Lh', label: 'Inductance', unit: 'H', min: 1, max: 20, by: 0.5, v: 5, live: true, when: p => p.kind !== 'rc' },
      { k: 'CL', label: 'Capacitance', unit: 'mF', min: 5, max: 100, by: 1, v: 40, when: p => p.kind === 'lc' },
    ],
    setup: p => ({ a: p.kind === 'lc' ? 9 : p.on ? 0 : p.kind === 'rc' ? p.e : 0, b: p.kind === 'lr' && !p.on ? p.e / p.RL : 0, ph: 0 }),
    step(s, p, dt) {
      const f = (a, b) => rate[p.kind]({ a, b }, p), k1 = f(s.a, s.b), k2 = f(s.a + k1[0] * dt / 2, s.b + k1[1] * dt / 2), k3 = f(s.a + k2[0] * dt / 2, s.b + k2[1] * dt / 2), k4 = f(s.a + k3[0] * dt, s.b + k3[1] * dt);
      s.a += dt * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]) / 6; s.b += dt * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]) / 6;
      const full = p.kind === 'rc' ? p.e / (p.R * 1000) : p.kind === 'lr' ? p.e / p.RL : 9 * Math.sqrt(p.CL * 1e-3 / p.Lh); s.ph += cur(s, p) / full * dt * 3.4;
    },
    draw(pl, s, p, run) {
      const ph = tall(pl), x1 = pl.w * (ph ? 0.19 : 0.2), x2 = pl.w * (ph ? 0.7 : 0.76), y1 = pl.h * 0.2, y2 = pl.h * 0.82, xm = (x1 + x2) / 2, i = cur(s, p), lc = p.kind === 'lc';
      const flowOn = Math.abs(i) > 1e-7;
      const run1 = [[x1, y2], [x1, y1], [x2, y1], [x2, y2], [x1, y2]]; let peri = 0; const segs = []; for (let k = 0; k < 4; k++) { const L = Math.hypot(run1[k + 1][0] - run1[k][0], run1[k + 1][1] - run1[k][1]); segs.push([peri, L]); peri += L; }
      pl.path(run1, C.ink, 3, { close: true });
      const ym = (y1 + y2) / 2, gap = (x, y, w, h) => pl.box(x, y, w, h, 0, { fill: C.bg, stroke: null, r: 0 });
      if (!lc) { // battery on the left, or a plain wire around it
        gap(x1, ym, 60, 30); if (p.on) { pl.line(x1, ym - 15, x1, ym - 7, C.ink, 3); pl.line(x1, ym + 7, x1, ym + 15, C.ink, 3); pl.line(x1 - 24, ym - 7, x1 + 24, ym - 7, C.ink, 3); pl.line(x1 - 12, ym + 7, x1 + 12, ym + 7, C.ink, 5); pl.text(FB.dec(p.e, 1) + ' V', x1 - 34, ym, { align: 'right' }); }
        else { pl.line(x1, ym - 15, x1, ym + 15, C.ink, 3); pl.text('battery out', x1 - 12, ym, { align: 'right', color: C.dim }); }
        const P = i * i * (p.kind === 'rc' ? p.R * 1000 : p.RL), full = p.e * p.e / (p.kind === 'rc' ? p.R * 1000 : p.RL), gl = pl.c.createRadialGradient(xm, y1, 4, xm, y1, 70); gl.addColorStop(0, `rgba(240,113,58,${Math.min(0.8, P / full)})`); gl.addColorStop(1, 'rgba(240,113,58,0)'); pl.c.fillStyle = gl; pl.c.fillRect(xm - 70, y1 - 70, 140, 140);
        gap(xm, y1, 84, 8); const z = [[xm - 42, y1]]; for (let k = 0; k < 6; k++) z.push([xm - 35 + k * 14, y1 + (k % 2 ? 11 : -11)]); z.push([xm + 42, y1]); pl.path(z, C.F, 3.5);
        pl.text(p.kind === 'rc' ? FB.dec(p.R, 1) + ' kΩ' : FB.dec(p.RL, 1) + ' Ω', xm, y1 - 24, { align: 'center' });
      }
      const coil = (x, dir) => { gap(x, ym, 8, 120); const c = pl.c; c.beginPath(); for (let k = 0; k < 5; k++) c.arc(x, ym - 48 + k * 24, 12, -Math.PI / 2, Math.PI / 2, dir < 0); c.strokeStyle = C.ink; c.lineWidth = 3; c.stroke(); const f = Math.min(1, Math.abs(s.b) / (lc ? 9 * Math.sqrt(p.CL * 1e-3 / p.Lh) : p.e / p.RL)); for (let k = 1; k <= 3; k++) { c.beginPath(); c.ellipse(x + dir * 5, ym, 14 + k * 15, 62 + k * 13, 0, 0, 7); c.strokeStyle = C.p; c.globalAlpha = f * (1 - k * 0.2); c.lineWidth = 2; c.stroke(); c.globalAlpha = 1; } pl.text(FB.dec(p.Lh, 1) + ' H', x + dir * 78, ym, { align: dir > 0 ? 'left' : 'right' }); };
      const capac = (x, Cn) => { gap(x, ym, 40, 26); const w = 34; pl.line(x - w, ym - 13, x + w, ym - 13, C.ink, 4); pl.line(x - w, ym + 13, x + w, ym + 13, C.ink, 4); const full = lc ? 9 : 12, n = Math.round(Math.abs(s.a) / full * 6), up = s.a >= 0; for (let k = 0; k < n; k++) { const X = x + (k - (n - 1) / 2) * 12; pl.text(up ? '+' : '−', X, ym - 25, { align: 'center', color: up ? C.pos : C.neg, weight: 800, size: 15 }); pl.text(up ? '−' : '+', X, ym + 25, { align: 'center', color: up ? C.neg : C.pos, weight: 800, size: 15 }); pl.line(X, ym - 9, X, ym + 9, C.F, 1.4); } pl.text(Cn, x + w + 10, ym - 9, {}); pl.text(FB.fixed(s.a, 2) + ' V', x + w + 10, ym + 10, { color: C.x, weight: 650 }); };
      if (p.kind === 'rc') capac(x2, FB.dec(p.C) + ' μF'); if (p.kind === 'lr') coil(x2, 1); if (lc) { capac(x2, FB.dec(p.CL) + ' mF'); coil(x1, -1); }
      if (flowOn) for (let k = 0; k < Math.floor(peri / 30); k++) { let d = ((k * 30 + (lc ? -1 : 1) * s.ph * 30) % peri + peri) % peri; const j = segs.findIndex(([a, L]) => d >= a && d < a + L); if (j < 0) continue; const f = (d - segs[j][0]) / segs[j][1], a = run1[j], b = run1[j + 1], X = a[0] + (b[0] - a[0]) * f, Y = a[1] + (b[1] - a[1]) * f; if (Math.abs(X - x2) < 4 && Math.abs(Y - ym) < 20 && p.kind !== 'lr') continue; if (lc && X < x1 + 4 && Math.abs(Y - ym) < 62) continue; if (p.kind === 'lr' && X > x2 - 4 && Math.abs(Y - ym) < 62) continue; pl.disc(X, Y, 4, { fill: C.v, stroke: C.bg, w: 1.5 }); }
      if (!run.thumb && !flowOn) note(pl, 'No current');
    },
    reads: [
      { label: 'Capacitor voltage', unit: 'V', dp: 2, color: 'x', when: p => p.kind !== 'lr', f: s => s.a }, { label: 'Inductor voltage', unit: 'V', dp: 2, color: 'x', when: p => p.kind === 'lr', f: (s, p) => (p.on ? p.e : 0) - s.b * p.RL },
      { label: 'Current', unit: '', dp: 2, color: 'v', f: (s, p) => p.kind === 'rc' ? FB.fixed(cur(s, p) * 1000, 3) + ' mA' : FB.fixed(cur(s, p), 3) + ' A' },
      { label: 'Time constant', unit: 's', dp: 2, when: p => p.kind !== 'lc', f: (s, p) => tau(p) }, { label: 'Period', unit: 's', dp: 2, when: p => p.kind === 'lc', f: (s, p) => tau(p) },
      { label: 'Stored energy', unit: '', color: 'x', f: (s, p) => p.kind === 'rc' ? FB.fixed(p.C * 1e-6 * s.a * s.a / 2 * 1000, 2) + ' mJ' : FB.fixed((p.kind === 'lc' ? p.CL * 1e-3 * s.a * s.a / 2 : 0) + p.Lh * s.b * s.b / 2, 2) + ' J' },
    ],
    graphs: [
      { label: 'Voltage across the capacitor or inductor', unit: 'V', series: [{ label: 'V', color: 'qx', f: (s, p) => p.kind === 'lr' ? (p.on ? p.e : 0) - s.b * p.RL : s.a }] },
      { label: 'Current, as a share of its largest value', unit: '%', series: [{ label: 'I', color: 'qv', f: (s, p) => 100 * cur(s, p) / (p.kind === 'rc' ? p.e / (p.R * 1000) : p.kind === 'lr' ? p.e / p.RL : 9 * Math.sqrt(p.CL * 1e-3 / p.Lh)) }] },
    ],
    thumb: { p: { kind: 'rc' }, t: 1.1 },
    missions: [
      { id: 'start', q: 'An uncharged capacitor, a resistor, and a battery. At the instant the switch closes, the capacitor acts like…', opts: ['a break in the wire', 'a plain wire', 'a second battery'], a: 1, set: { kind: 'rc', on: 1, e: 9, R: 5, C: 200 }, wait: 1.6, why: 'With no charge on it there’s no voltage across it, so the whole battery voltage is across the resistor and the current is at its largest. Much later it’s the reverse: full voltage, no current, like a break.' },
      { id: 'dis', q: 'Charge the capacitor nearly full, then let it discharge below 10% of the battery voltage.', hint: 'Wait about three time constants each way.', check: (s, p, r) => { if (p.kind !== 'rc' || p.on || s.a > 0.1 * p.e) return false; return r.hist.some(h => h.s.a > 0.9 * p.e); }, why: 'On discharge the current runs *backward* and dies away with the same time constant. The energy that was stored in the field ends up as heat in the resistor.' },
      { id: 'ind', q: 'In the LR circuit, at the instant the switch closes the inductor acts like…', opts: ['a break in the wire', 'a plain wire', 'a resistor'], a: 0, set: { kind: 'lr', on: 1, e: 9, RL: 5, Lh: 5 }, wait: 2, only: ['em'], why: 'Current through an inductor can’t jump, because that would take an infinite emf. It starts at zero and climbs. Much later $dI/dt=0$ and the ideal inductor is just wire: the opposite order from a capacitor.' },
      { id: 'lc', q: 'In the LC circuit, when the capacitor is momentarily empty the current is…', opts: ['zero', 'at its largest', 'half its largest value'], a: 1, set: { kind: 'lc', Lh: 5, CL: 40 }, wait: 2.9, only: ['em'], why: 'All the energy has moved from $\\tfrac12CV^2$ to $\\tfrac12LI^2$. It’s a mass on a spring: charge plays position, current plays velocity, and $\\omega=1/\\sqrt{LC}$.' },
    ],
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

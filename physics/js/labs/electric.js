/* Labs on electrostatics: a field map, Gauss's law, a capacitor you can take apart. */
(function (root) {
  'use strict';
  const FB = root.FB, C = FB.C, { tall, bars, note } = FB.parts;
  const K = 9; // k in V·m per nanocoulomb

  const qName = q => (q > 0 ? '+' : q < 0 ? '−' : '') + FB.dec(Math.abs(q), 1);
  function chargeDot(pl, X, Y, q, r = 15) {
    pl.disc(X, Y, r, { fill: q > 0 ? C.pos : q < 0 ? C.neg : C.dim, stroke: C.bg, w: 2 });
    pl.line(X - r * 0.45, Y, X + r * 0.45, Y, '#0e0f11', 2.6); if (q > 0) pl.line(X, Y - r * 0.45, X, Y + r * 0.45, '#0e0f11', 2.6);
  }
  FB.parts.chargeDot = chargeDot;

  // ================= Field map =================
  const E = (qs, x, y) => { let ex = 0, ey = 0; for (const c of qs) { const dx = x - c.x, dy = y - c.y, r2 = dx * dx + dy * dy + 1e-9, f = K * c.q / (r2 * Math.sqrt(r2)); ex += f * dx; ey += f * dy; } return [ex, ey]; };
  const V = (qs, x, y) => { let v = 0; for (const c of qs) v += K * c.q / Math.sqrt((x - c.x) ** 2 + (y - c.y) ** 2 + 1e-9); return v; };
  FB.fieldAt = E; FB.potentialAt = V;
  const SETS = {
    one: [{ x: 0, y: 0, q: 3 }],
    dipole: [{ x: -1.5, y: 0, q: 3 }, { x: 1.5, y: 0, q: -3 }],
    alike: [{ x: -1.5, y: 0, q: 3 }, { x: 1.5, y: 0, q: 3 }],
    four: [{ x: -1.5, y: 1.2, q: 2 }, { x: 1.5, y: 1.2, q: -2 }, { x: -1.5, y: -1.2, q: -2 }, { x: 1.5, y: -1.2, q: 2 }],
  };
  /** Follow the field from a point, dir +1 along it or -1 against it. */
  function trace(qs, x, y, dir, lim) {
    const pts = [[x, y]], h = 0.045;
    for (let i = 0; i < 700; i++) {
      const u = (a, b) => { const [ex, ey] = E(qs, a, b), m = Math.hypot(ex, ey) || 1; return [dir * ex / m, dir * ey / m]; };
      const [a1, b1] = u(x, y), [a2, b2] = u(x + a1 * h / 2, y + b1 * h / 2);
      x += a2 * h; y += b2 * h; pts.push([x, y]);
      const hit = qs.find(c => c.q * dir < 0 && Math.hypot(x - c.x, y - c.y) < 0.09); if (hit) return { pts, hit };
      if (Math.abs(x) > lim[0] || Math.abs(y) > lim[1]) return { pts, hit: null };
    }
    return { pts, hit: null };
  }
  function fieldLines(qs, lim) {
    const out = [], per = 5; // lines per nanocoulomb
    for (const c of qs) if (c.q > 0) { const n = Math.max(3, Math.round(c.q * per)); for (let i = 0; i < n; i++) { const a = (i + 0.5) * 2 * Math.PI / n; out.push({ pts: trace(qs, c.x + 0.1 * Math.cos(a), c.y + 0.1 * Math.sin(a), 1, lim).pts, rev: false }); } }
    for (const c of qs) if (c.q < 0) { const n = Math.max(3, Math.round(-c.q * per)); for (let i = 0; i < n; i++) { const a = (i + 0.5) * 2 * Math.PI / n, t = trace(qs, c.x + 0.1 * Math.cos(a), c.y + 0.1 * Math.sin(a), -1, lim); if (!t.hit) out.push({ pts: t.pts, rev: true }); } }
    return out;
  }
  /** Contour segments of a function on a grid (marching squares). */
  function contours(f, x0, x1, y0, y1, nx, ny, levels) {
    const g = [], dx = (x1 - x0) / nx, dy = (y1 - y0) / ny, segs = levels.map(() => []);
    for (let j = 0; j <= ny; j++) { g[j] = new Float64Array(nx + 1); for (let i = 0; i <= nx; i++) g[j][i] = f(x0 + i * dx, y0 + j * dy); }
    levels.forEach((L, k) => {
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = g[j][i] - L, b = g[j][i + 1] - L, c = g[j + 1][i + 1] - L, d = g[j + 1][i] - L, p = [];
        if (a * b < 0) p.push([x0 + (i + a / (a - b)) * dx, y0 + j * dy]); if (b * c < 0) p.push([x0 + (i + 1) * dx, y0 + (j + b / (b - c)) * dy]);
        if (c * d < 0) p.push([x0 + (i + d / (d - c)) * dx, y0 + (j + 1) * dy]); if (d * a < 0) p.push([x0 + i * dx, y0 + (j + a / (a - d)) * dy]);
        if (p.length >= 2) segs[k].push([p[0], p[1]]); if (p.length === 4) segs[k].push([p[2], p[3]]);
      }
    });
    return segs;
  }
  FB.parts.contours = contours;
  const LEVELS = [5, 8, 12, 18, 27, 40, 60, 90];

  FB.addLab({
    id: 'field', title: 'Electric field map', topics: ['q3', 'q5', 'q1', 'q4', 'q7'],
    blurb: 'Drag the charges and the probe. White lines are the field, blue lines join points at the same potential.',
    go: 'Release a charge at the probe', ratio: 1.75, ratioPhone: 1,
    controls: [
      { k: 'set', label: 'Arrangement', options: [['one', 'One'], ['dipole', 'Opposites'], ['alike', 'Alike'], ['four', 'Four']], v: 'dipole' },
      { k: 'q', label: 'Charge you last touched', unit: 'nC', min: -5, max: 5, by: 0.5, v: 3, live: true },
      { k: 'tq', label: 'Released charge', options: [[1, '+1 nC'], [-1, '−1 nC']], v: 1 },
    ],
    extra: { qs: SETS.dipole.map(c => ({ ...c })), px: 0.2, py: 1.5, sel: 0 },
    layers: [{ k: 'L', label: 'Field lines', color: 'ink' }, { k: 'V', label: 'Equipotentials', color: 'x' }, { k: 'G', label: 'Field arrows', color: 'F', on: false }],
    change(run, k) { if (k === 'q') run.p.qs[run.p.sel].q = run.p.q; },
    setup(p, run) {
      if (run.set && run.set !== p.set) { p.qs = SETS[p.set].map(c => ({ ...c })); p.sel = 0; } if (!run.set && p.set !== 'dipole' && !run.custom) p.qs = SETS[p.set].map(c => ({ ...c })); run.set = p.set;
      p.sel = Math.min(p.sel, p.qs.length - 1); p.q = p.qs[p.sel].q; return { x: p.px, y: p.py, vx: 0, vy: 0 };
    },
    dt: 1 / 960, span: () => 6,
    step(s, p, dt) {
      const M = 0.055, acc = () => { const [ex, ey] = E(p.qs, s.x, s.y); return [p.tq * ex * M, p.tq * ey * M]; };
      let [ax, ay] = acc(); s.vx += ax * dt / 2; s.vy += ay * dt / 2; s.x += s.vx * dt; s.y += s.vy * dt; [ax, ay] = acc(); s.vx += ax * dt / 2; s.vy += ay * dt / 2;
      if (p.qs.some(c => Math.hypot(s.x - c.x, s.y - c.y) < 0.17)) s.hit = 1; if (Math.abs(s.x) > 6 || Math.abs(s.y) > 4) s.gone = 1;
    },
    over: (s, p, run) => !!(s.hit || s.gone || run.t > 20),
    draw(pl, s, p, run) {
      pl.world(-1, 1, -2.6, 2.6, { pad: [0, 0, 0, 0] });
      const X0 = (0 - pl.ox) / pl.sx, X1 = (pl.w - pl.ox) / pl.sx, key = JSON.stringify(p.qs) + pl.w + 'x' + pl.h;
      if (run.key !== key) { run.key = key; run.lines = fieldLines(p.qs, [Math.max(X1, 5) + 1.5, 4.5]); run.eq = contours((x, y) => V(p.qs, x, y), X0, X1, -2.6, 2.6, Math.round(pl.w / 9), Math.round(pl.h / 9), [...LEVELS.map(v => -v).reverse(), 0, ...LEVELS]); }
      if (run.show.V) run.eq.forEach((segs, k) => { const c = pl.c; c.beginPath(); for (const [a, b] of segs) { c.moveTo(pl.X(a[0]), pl.Y(a[1])); c.lineTo(pl.X(b[0]), pl.Y(b[1])); } c.strokeStyle = C.x; c.globalAlpha = k === LEVELS.length ? 1 : 0.62; c.lineWidth = k === LEVELS.length ? 2 : 1.25; c.stroke(); c.globalAlpha = 1; });
      if (run.show.L) for (const { pts, rev } of run.lines) {
        pl.path(pts.map(([x, y]) => [pl.X(x), pl.Y(y)]), '#d6d6d2', 1.4);
        const i = Math.min(pts.length - 2, pts.length > 60 ? 26 : Math.floor(pts.length / 2)), [ax, ay] = pts[i], [bx, by] = pts[i + 1], d = Math.atan2(-(by - ay), bx - ax) + (rev ? Math.PI : 0), X = pl.X(ax), Y = pl.Y(ay);
        pl.path([[X + 6 * Math.cos(d), Y + 6 * Math.sin(d)], [X + 5 * Math.cos(d + 2.5), Y + 5 * Math.sin(d + 2.5)], [X + 5 * Math.cos(d - 2.5), Y + 5 * Math.sin(d - 2.5)]], null, 0, { close: true, fill: '#d6d6d2' });
      }
      if (run.show.G) { const gap = pl.w < 520 ? 34 : 44; for (let y = gap / 2; y < pl.h; y += gap) for (let x = gap / 2; x < pl.w; x += gap) { const [wx, wy] = pl.at(x, y), [ex, ey] = E(p.qs, wx, wy), m = Math.hypot(ex, ey), L = Math.min(gap * 0.85, 5 + 9 * Math.log(1 + m / 2)); pl.arrow(x - ex / m * L / 2, y + ey / m * L / 2, ex / m * L, ey / m * L, C.F, '', { w: 1.8 }); } }
      p.qs.forEach((c, i) => { const X = pl.X(c.x), Y = pl.Y(c.y); if (i === p.sel && !run.thumb) pl.disc(X, Y, 21, { fill: null, stroke: C.ink, w: 1.5 }); chargeDot(pl, X, Y, c.q); });
      if (run.thumb) return;
      if (run.time > 0) { pl.path(run.upTo().map(h => [pl.X(h.s.x), pl.Y(h.s.y)]), C.v, 2); for (const q of run.flashes(0.2)) pl.disc(pl.X(q.x), pl.Y(q.y), 4, { fill: C.v }); pl.disc(pl.X(s.x), pl.Y(s.y), 8, { fill: C.ink }); pl.text(p.tq > 0 ? '+' : '−', pl.X(s.x), pl.Y(s.y), { color: '#121316', align: 'center', weight: 800, size: 14 }); }
      const [ex, ey] = E(p.qs, p.px, p.py), m = Math.hypot(ex, ey), L = Math.min(130, 16 + 26 * Math.log(1 + m / 3)), X = pl.X(p.px), Y = pl.Y(p.py);
      if (m > 1e-3) pl.arrow(X, Y, ex / m * L, ey / m * L, C.F, 'E', { w: 4 });
      pl.disc(X, Y, 9, { fill: C.bg, stroke: C.ink, w: 3 }); pl.disc(X, Y, 2.5, { stroke: null });
    },
    drag(ph, x, y, pl, run) {
      const p = run.p, [wx, wy] = pl.at(x, y);
      if (ph === 'down') { const near = [...p.qs.map((c, i) => [i, Math.hypot(pl.X(c.x) - x, pl.Y(c.y) - y)]), ['p', Math.hypot(pl.X(p.px) - x, pl.Y(p.py) - y) - 6]].sort((a, b) => a[1] - b[1])[0]; run.grab = near[1] < 40 ? near[0] : 'p'; if (run.grab !== 'p') { p.sel = run.grab; p.q = p.qs[p.sel].q; } }
      const lx = pl.w / 2 / pl.sx - 0.15, cx = FB.clamp(wx, -lx, lx), cy = FB.clamp(wy, -2.45, 2.45);
      if (run.grab === 'p') { p.px = cx; p.py = cy; } else { const o = p.qs.every((c, i) => i === run.grab || Math.hypot(c.x - cx, c.y - cy) > 0.35); if (o) { p.qs[run.grab].x = cx; p.qs[run.grab].y = cy; } }
      return 'reset';
    },
    reads: [
      { label: 'Field at the probe', unit: 'N/C', dp: 1, color: 'f', f: (s, p) => Math.hypot(...E(p.qs, p.px, p.py)) }, { label: 'Potential at the probe', unit: 'V', dp: 1, color: 'x', f: (s, p) => V(p.qs, p.px, p.py) },
      { label: 'Released charge, kinetic', unit: 'nJ', dp: 1, color: 'v', f: (s, p) => p.tq * (V(p.qs, p.px, p.py) - V(p.qs, s.x, s.y)) }, { label: 'Released charge, potential', unit: 'nJ', dp: 1, color: 'x', f: (s, p) => p.tq * V(p.qs, s.x, s.y) },
    ],
    thumb: { p: { set: 'dipole' }, t: 0 },
    missions: [
      { id: 'mid', q: 'Halfway between two equal and opposite charges, which is zero?', opts: ['The field', 'The potential', 'Both', 'Neither'], a: 1, set: { set: 'dipole', px: 0, py: 0 }, show: { V: true }, wait: 0.01, why: 'The potentials $+kq/r$ and $-kq/r$ are numbers and cancel. The fields are vectors that both point toward the negative charge, so they add. $V=0$ never means $E=0$: the field depends on how $V$ *changes*.' },
      { id: 'null', q: 'With two like charges of different size, put the probe where the field is zero (under 0.5 N/C).', hint: 'It’s on the line between them, closer to the smaller charge.', check: (s, p) => p.qs.length === 2 && p.qs[0].q * p.qs[1].q > 0 && p.qs[0].q !== p.qs[1].q && Math.hypot(...E(p.qs, p.px, p.py)) < 0.5, why: '$kq_1/r_1^2=kq_2/r_2^2$, so the distances are in the ratio $\\sqrt{q_1/q_2}$. The potential there is not zero: both charges are positive or both negative, so their potentials pile up.' },
      { id: 'perp', q: 'Where the field lines cross the equipotentials, the angle between them is…', opts: ['always 90°', 'smaller where the field is strong', 'different from place to place'], a: 0, set: { set: 'alike' }, show: { V: true, L: true }, wait: 0.01, why: 'Moving along an equipotential takes no work, so the field can have no component along it. Look anywhere on the map.' },
      { id: 'neg', q: 'Release a *negative* charge from rest near two opposite charges. It moves toward…', opts: ['lower potential', 'higher potential', 'wherever $V=0$'], a: 1, set: { set: 'dipole', px: 0, py: 1.4, tq: -1 }, wait: 1.4, why: 'Every charge released from rest moves toward lower potential *energy*. With $U=qV$ and $q<0$, lower $U$ means higher $V$: it heads for the positive charge.' },
    ],
  });

  // ================= Gauss's law =================
  // Radii in cm, charge in nC. Geometry 'line' and 'plane' use charge per cm and per cm^2.
  const Rb = 5, Q0 = 8;
  const enc = p => {
    const x = p.r / Rb;
    if (p.kind === 'ball') return x >= 1 ? Q0 : Q0 * Math.pow(x, p.n + 3);
    if (p.kind === 'shell') return x >= 1 ? Q0 : 0;
    if (p.kind === 'rod') return x >= 1 ? 1 : Math.pow(x, p.n + 2); // nC per cm
    return 1;
  };
  const Er = p => { // N/C
    const r = p.r / 100, e = enc(p);
    if (p.kind === 'ball' || p.kind === 'shell') return 8.99e9 * e * 1e-9 / (r * r);
    if (p.kind === 'rod') return 2 * 8.99e9 * e * 1e-7 / r;
    return 1e-9 * 0.1 * 1e4 / (2 * 8.85e-12) * 0.1; // sigma = 0.01 nC/cm^2
  };
  FB.addLab({
    id: 'gauss', title: 'Gauss’s law', topics: ['e.gauss', 'e.flux', 'e.cond'],
    blurb: 'Drag the dashed Gaussian surface in and out. Only the charge inside it, in orange, counts toward the flux.',
    ratio: 1.6, ratioPhone: 1,
    controls: [
      { k: 'kind', label: 'Charged object', options: [['ball', 'Solid ball'], ['shell', 'Metal ball'], ['rod', 'Long rod'], ['plane', 'Flat sheet']], v: 'ball' },
      { k: 'r', label: 'Size of the Gaussian surface', unit: 'cm', min: 0.5, max: 12, by: 0.1, v: 8 },
      { k: 'n', label: 'Charge density grows as r to the power', unit: '', min: 0, max: 4, by: 1, v: 0, when: p => p.kind === 'ball' || p.kind === 'rod' },
    ],
    layers: [{ k: 'E', label: 'Field on the surface', color: 'F' }],
    draw(pl, s, p, run) {
      const k = Math.min(pl.w, pl.h) / 2 / 13, cx = pl.w / 2, cy = pl.h / 2, r = p.r * k, seed = FB.rng(11), e = Er(p);
      const top = p.kind === 'plane' ? Er(p) : Er({ ...p, r: Rb }), L = Math.max(0, Math.min(1.25, e / (top || 1))) * k * 4.2;
      if (p.kind === 'plane') {
        pl.box(cx, cy, k * 0.7, pl.h, 0, { fill: '#3a2417', stroke: C.pos, r: 0 });
        const h = k * 4; for (let i = 0; i < 26; i++) { const y = (i + 0.5) * pl.h / 26, inside = Math.abs(y - cy) < h; pl.disc(cx, y, 4, { fill: inside ? C.pos : '#7b5a48', stroke: null }); }
        pl.box(cx, cy, 2 * r, 2 * h, 0, { fill: 'rgba(91,157,255,.08)', stroke: null, r: 0 }); pl.path([[cx - r, cy - h], [cx + r, cy - h], [cx + r, cy + h], [cx - r, cy + h]], C.x, 2.5, { close: true, dash: [8, 6] });
        if (run.show.E) for (let i = -2; i <= 2; i++) { const y = cy + i * h * 0.38; pl.arrow(cx + r, y, L, 0, C.F, i ? '' : 'E'); pl.arrow(cx - r, y, -L, 0, C.F, ''); }
        return;
      }
      const R = Rb * k; pl.disc(cx, cy, R, { fill: p.kind === 'shell' ? '#2b2e34' : '#1f1612', stroke: p.kind === 'shell' ? C.dim : '#5d4030', w: 2 });
      if (p.kind === 'shell') for (let i = 0; i < 28; i++) { const a = i * 2 * Math.PI / 28; pl.disc(cx + (R - 5) * Math.cos(a), cy + (R - 5) * Math.sin(a), 4, { fill: p.r >= Rb ? C.pos : '#7b5a48', stroke: null }); }
      else for (let i = 0; i < 170; i++) { const q = Math.pow(seed.next(), 1 / (p.n + 2)), a = seed.next() * 2 * Math.PI; pl.disc(cx + (R - 5) * q * Math.cos(a), cy + (R - 5) * q * Math.sin(a), 3.4, { fill: (R - 5) * q <= r ? C.pos : '#7b5a48', stroke: null }); }
      if (run.show.E && L > 2) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.26; pl.arrow(cx + r * Math.cos(a), cy - r * Math.sin(a), L * Math.cos(a), L * Math.sin(a), C.F, i === 0 ? 'E' : ''); }
      const c = pl.c; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = 'rgba(91,157,255,.08)'; c.fill(); c.setLineDash([8, 6]); c.strokeStyle = C.x; c.lineWidth = 2.5; c.stroke(); c.setLineDash([]);
      if (!run.thumb) { pl.line(cx, cy, cx + r * 0.7071, cy + r * 0.7071, C.ink, 1.5); pl.math('r', cx + r * 0.36 + 12, cy + r * 0.36 - 6); note(pl, p.kind === 'rod' ? 'Looking along the rod' : 'Cross-section'); }
    },
    drag(ph, x, y, pl, run) { const k = Math.min(pl.w, pl.h) / 2 / 13; run.p.r = FB.clamp(Math.round((run.p.kind === 'plane' ? Math.abs(x - pl.w / 2) : Math.hypot(x - pl.w / 2, y - pl.h / 2)) / k * 10) / 10, 0.5, 12); return true; },
    reads: [
      { label: 'Charge inside', unit: '', color: 'f', f: (s, p) => p.kind === 'rod' ? FB.fixed(enc(p), 2) + ' nC/cm' : p.kind === 'plane' ? 'σA' : FB.fixed(enc(p), 2) + ' nC' },
      { label: 'Flux through the surface', unit: '', f: (s, p) => p.kind === 'rod' ? FB.fixed(enc(p) * 113, 0) + ' N·m²/C per cm' : p.kind === 'plane' ? 'σA/ε₀' : FB.fixed(enc(p) * 113, 0) + ' N·m²/C' },
      { label: 'Field on the surface', unit: '', color: 'f', f: (s, p) => FB.txtNum(Er(p), 3) + ' N/C' },
      { label: 'Outside, the field falls as', unit: '', f: (s, p) => ({ ball: '1/r²', shell: '1/r²', rod: '1/r', plane: 'it doesn’t' })[p.kind] },
    ],
    graphs: [{ label: 'Field', h: 200, draw(g, s, p) {
      const f = r => Er({ ...p, r }), top = Math.max(...[2, 4, 4.99, 5.01, 6].map(f)) || 1; g.axes([0, 12], [0, FB.niceRange(0, top / 1000 * 1.12, true)[1]], { yl: 'Field (kN/C)', xl: 'distance from the center (cm)' });
      if (p.kind !== 'plane') g.ref('x', Rb, 'edge of the charge');
      if (p.kind === 'shell') { g.curve([[0, 0], [Rb, 0]], 'qf'); g.curve(r => f(r) / 1000, 'qf', { from: Rb + 1e-6 }); } else g.curve(r => f(Math.max(r, 1e-3)) / 1000, 'qf', { from: p.kind === 'plane' ? 0.02 : 0 });
      g.dot(p.r, f(p.r) / 1000, 'qf', 6);
    } }],
    thumb: { p: { r: 8.2 } },
    missions: [
      { id: 'inside', q: 'Inside a uniformly charged ball, going from the center outward, the field…', opts: ['stays at zero', 'grows in proportion to $r$', 'falls as $1/r^2$'], a: 1, set: { kind: 'ball', n: 0, r: 2.5 }, why: 'The enclosed charge grows as $r^3$ and the area as $r^2$, so $E\\propto r^3/r^2=r$. It peaks right at the surface.' },
      { id: 'metal', q: 'Same total charge, but on a conducting ball. Halfway out from the center, the field is…', opts: ['half its surface value', 'the same as at the surface', 'zero'], a: 2, set: { kind: 'shell', r: 2.5 }, why: 'In a conductor at equilibrium the charge sits on the surface. A Gaussian surface inside encloses none of it, and by symmetry the field has to vanish.' },
      { id: 'sheet', q: 'Move twice as far from a very large charged sheet. The field…', opts: ['halves', 'drops to a quarter', 'doesn’t change'], a: 2, set: { kind: 'plane', r: 9 }, why: 'Stretching the box doesn’t enclose any more charge and doesn’t change the area of its ends: $E=\\sigma/2\\varepsilon_0$ at any distance.' },
      { id: 'grow', q: 'Find a density for the ball that makes the field inside grow as $r^3$.', hint: 'With $\\rho\\propto r^n$, the enclosed charge goes as $r^{n+3}$.', check: (s, p) => p.kind === 'ball' && p.n === 2, why: 'Integrating $\\rho=\\rho_0r^2$ over shells of volume $4\\pi r^2dr$ gives $q_{enc}\\propto r^5$, and dividing by the area leaves $r^3$.' },
    ],
  });

  // ================= Capacitor =================
  const E0 = 8.854e-12;
  const cap = (p, run) => {
    const A = p.A * 1e-4, d = p.d * 1e-3, x = p.x / 100, C0 = E0 * A / d, Cx = C0 * (1 - x + p.kappa * x); // farads
    const Q = p.batt ? Cx * p.V : (run && run.Q != null ? run.Q : Cx * p.V), V = Q / Cx;
    return { C: Cx, Q, V, E: V / d, U: Q * V / 2 };
  };
  FB.addLab({
    id: 'capacitor', title: 'Take a capacitor apart', topics: ['q6', 'e.diel', 'e.cond'],
    blurb: 'Drag the top plate. Slide in a dielectric. Then unplug the battery and do it all again: everything comes out differently.',
    ratio: 1.75, ratioPhone: 1.05,
    controls: [
      { k: 'batt', label: 'Battery', options: [[1, 'Connected'], [0, 'Unplugged']], v: 1 },
      { k: 'V', label: 'Battery voltage', unit: 'V', min: 1, max: 12, by: 0.5, v: 9, when: p => !!p.batt },
      { k: 'd', label: 'Gap between plates', unit: 'mm', min: 1, max: 6, by: 0.1, v: 3 },
      { k: 'A', label: 'Plate area', unit: 'cm^2', min: 50, max: 300, by: 10, v: 200 },
      { k: 'x', label: 'Dielectric slid in', unit: '%', min: 0, max: 100, by: 1, v: 0 },
      { k: 'kappa', label: 'Dielectric constant', unit: '', min: 1.5, max: 6, by: 0.1, v: 3, when: p => p.x > 0 },
    ],
    change(run, k) { if (k === 'batt') run.Q = run.p.batt ? null : cap({ ...run.p, batt: 1 }).Q; },
    draw(pl, s, p, run) {
      const q = cap(p, run), ph = tall(pl), cx = pl.w * (ph ? 0.6 : 0.56), W = pl.w * (ph ? 0.56 : 0.5) * Math.sqrt(p.A / 300), gap = p.d * pl.h * 0.07, cy = pl.h * 0.52, y1 = cy - gap / 2, y2 = cy + gap / 2, x0 = cx - W / 2, bx = pl.w * 0.12, th = 12;
      // wires and battery
      const top = pl.h * 0.12, bot = pl.h * 0.92, wire = p.batt ? C.ink : C.faint;
      pl.path([[cx, y1 - th], [cx, top], [bx, top], [bx, p.batt ? pl.h * 0.5 - 16 : pl.h * 0.3]], wire, 2.5); pl.path([[cx, y2 + th], [cx, bot], [bx, bot], [bx, pl.h * 0.5 + 16]], wire, 2.5);
      if (!p.batt) { pl.disc(bx, pl.h * 0.3, 5, {}); pl.disc(bx, pl.h * 0.5 - 16, 5, {}); }
      pl.line(bx - 24, pl.h * 0.5 - 14, bx + 24, pl.h * 0.5 - 14, C.ink, 3); pl.line(bx - 12, pl.h * 0.5 + 14, bx + 12, pl.h * 0.5 + 14, C.ink, 5); pl.text(FB.dec(p.V, 1) + ' V', bx + 34, pl.h * 0.5, {});
      // dielectric
      const dx = W * p.x / 100, slab = p.x > 0 ? [x0 + W - dx, x0 + W + (W - dx) * 0.5] : null;
      if (slab) { pl.box((slab[0] + slab[1]) / 2, cy, slab[1] - slab[0], gap - 5, 0, { fill: '#26343a', stroke: '#6d8b92', r: 0 }); const n = Math.floor((slab[1] - slab[0]) / 26), rows = Math.max(1, Math.floor(gap / 24)); for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const X = slab[0] + (i + 0.5) * (slab[1] - slab[0]) / n, Y = cy + (j - (rows - 1) / 2) * 22, on = X < x0 + W, a = on ? 0 : (i * 2.4 + j * 1.3); pl.disc(X + 4.5 * Math.sin(a), Y - 4.5 * Math.cos(a), 3.6, { fill: C.neg, stroke: null }); pl.disc(X - 4.5 * Math.sin(a), Y + 4.5 * Math.cos(a), 3.6, { fill: C.pos, stroke: null }); } }
      // field lines, as many as E calls for
      const nE = Math.max(1, Math.round(FB.clamp(q.E / 9000 * 22 * W / (pl.w * 0.41), 1, 60)));
      for (let i = 0; i < nE; i++) { const X = x0 + (i + 0.5) * W / nE; pl.line(X, y1, X, y2, C.F, 1.6); const Y = cy + 4; pl.path([[X, Y + 5], [X - 4, Y - 3], [X + 4, Y - 3]], null, 0, { close: true, fill: C.F }); }
      pl.box(cx, y1 - th / 2, W, th, 0, { fill: '#d9d9d5', r: 0 }); pl.box(cx, y2 + th / 2, W, th, 0, { fill: '#d9d9d5', r: 0 });
      const nQ = Math.max(1, Math.round(FB.clamp(q.Q * 1e9 / 0.53 * 16, 1, 70)));
      for (let i = 0; i < nQ; i++) { const X = x0 + (i + 0.5) * W / nQ; pl.disc(X, y1 - th / 2, 4.6, { fill: C.pos, stroke: '#121316', w: 1 }); pl.disc(X, y2 + th / 2, 4.6, { fill: C.neg, stroke: '#121316', w: 1 }); }
      if (run.thumb) return;
      const xr = x0 + W + (p.x > 0 ? (W - dx) * 0.5 : 0) + 22; if (xr < pl.w - 60) { pl.line(xr, y1, xr, y2, C.ink, 1.5); pl.text(FB.dec(p.d, 1) + ' mm', xr + 8, cy, { halo: true }); }
    },
    drag(ph, x, y, pl, run) {
      const p = run.p; if (ph === 'down') run.grab = y < pl.h * 0.5 ? 'd' : 'x';
      if (run.grab === 'd') p.d = FB.clamp(Math.round((pl.h * 0.52 - y - 6) * 2 / (pl.h * 0.07) * 10) / 10, 1, 6);
      else { const t = tall(pl), W = pl.w * (t ? 0.56 : 0.5) * Math.sqrt(p.A / 300), xr = pl.w * (t ? 0.6 : 0.56) + W / 2; p.x = FB.clamp(Math.round((xr - x) / W * 100), 0, 100); }
      return true;
    },
    reads: [
      { label: 'Capacitance', unit: 'pF', dp: 1, f: (s, p, r) => cap(p, r).C * 1e12 }, { label: 'Charge on each plate', unit: 'pC', dp: 0, color: 'f', f: (s, p, r) => cap(p, r).Q * 1e12 },
      { label: 'Voltage across the gap', unit: 'V', dp: 2, color: 'x', f: (s, p, r) => cap(p, r).V }, { label: 'Field in the gap', unit: 'V/m', dp: 0, color: 'f', f: (s, p, r) => Math.round(cap(p, r).E / 10) * 10 },
      { label: 'Stored energy', unit: 'nJ', dp: 2, color: 'x', f: (s, p, r) => cap(p, r).U * 1e9 },
    ],
    thumb: { p: { d: 3.4, x: 45 } },
    missions: [
      { id: 'pull', q: 'The battery stays connected and you double the gap. The charge on the plates…', opts: ['halves', 'stays the same', 'doubles'], a: 0, set: { batt: 1, V: 9, d: 4, A: 200, x: 0 }, why: 'The battery holds $\\Delta V$ fixed. Doubling $d$ halves $C$, so $Q=C\\Delta V$ halves. The other half of the charge went back through the battery.' },
      { id: 'pull2', q: 'Now charge it at a 2 mm gap, unplug the battery, and double the gap. The *stored energy*…', opts: ['halves', 'stays the same', 'doubles'], a: 2, set: { batt: 0, d: 4 }, prep: run => { run.Q = cap({ ...run.p, batt: 1, d: 2, x: 0, V: 9, A: 200 }).Q; Object.assign(run.p, { x: 0, V: 9, A: 200 }); }, why: 'The charge has nowhere to go, so $Q$ is fixed and $U=Q^2/2C$ doubles as $C$ halves. The energy comes from you: the plates attract, and you did work pulling them apart. The field didn’t change at all.' },
      { id: 'slab', q: 'Unplug the battery, then slide the dielectric all the way in. Watch the voltage.', check: (s, p, r) => !p.batt && p.x >= 99, why: 'The molecules line up and their own field opposes the plates’ field, so $E$ and $\\Delta V$ drop by a factor of $\\kappa$ while $Q$ stays put. The stored energy drops too: the slab is *pulled* in, and that work comes out of the field.' },
      { id: 'big', q: 'Get the capacitance above 400 pF.', hint: 'Large area, small gap, and something between the plates.', check: (s, p, r) => cap(p, r).C > 400e-12, why: '$C=\\kappa\\varepsilon_0A/d$ depends only on geometry and material. Changing the battery voltage changes $Q$, never $C$.' },
    ],
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

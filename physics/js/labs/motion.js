/* Labs on kinematics and forces: projectile, velocity graphs, ramp, pulley, drag. */
(function (root) {
  'use strict';
  const FB = root.FB, C = FB.C, { tall, snap, fbd, cart, floor, note } = FB.parts, RAD = FB.RAD, G = 9.8;

  // ================= Projectile =================
  const DRAG = 0.006; // per metre; a baseball-sized ball with a 40 m/s terminal speed
  const flight = p => {
    const vy = p.v0 * Math.sin(p.ang * RAD), vx = p.v0 * Math.cos(p.ang * RAD);
    const T = (vy + Math.sqrt(vy * vy + 2 * p.g * p.h)) / p.g;
    return { T, R: vx * T, H: p.h + Math.max(0, vy) ** 2 / (2 * p.g) };
  };
  const gapOf = T => T < 2.6 ? 0.1 : T < 7 ? 0.2 : 0.5;
  const aimScale = pl => pl.w < 520 ? 2.7 : 4;
  FB.addLab({
    id: 'projectile', title: 'Projectile', topics: ['m1.5', 'm1.2', 'm1.3', 'm1.1'],
    blurb: 'Aim by dragging the arrow. Sideways the ball coasts; up and down it falls.',
    go: 'Launch', ratio: 16 / 9, ratioPhone: 1.05,
    controls: [
      { k: 'v0', label: 'Launch speed', unit: 'm/s', min: 0, max: 40, by: 0.5, v: 22 },
      { k: 'ang', label: 'Angle above horizontal', unit: '°', min: 0, max: 90, by: 1, v: 52 },
      { k: 'h', label: 'Launch height', unit: 'm', min: 0, max: 40, by: 1, v: 0 },
      { k: 'g', label: 'Gravity', options: [[9.8, 'Earth'], [3.7, 'Mars'], [1.6, 'Moon']], v: 9.8 },
      { k: 'air', label: 'Air', options: [[0, 'None'], [1, 'Drag']], v: 0 },
    ],
    layers: [{ k: 'v', label: 'Velocity', color: 'v' }, { k: 'c', label: 'Components', color: 'v', on: true }, { k: 'a', label: 'Acceleration', color: 'a', on: false }],
    setup(p, run) {
      if (run.done && run.hist && run.hist.length > 12) run.prev = { shots: run.flashes(gapOf(run.t)).map(s => [s.x, s.y]), R: run.s.x };
      return { x: 0, y: p.h, vx: p.v0 * Math.cos(p.ang * RAD), vy: p.v0 * Math.sin(p.ang * RAD), top: p.h };
    },
    span: p => Math.max(1, Math.ceil(flight(p).T * 1.02 * 2) / 2),
    step(s, p, dt) {
      const k = p.air * DRAG * Math.hypot(s.vx, s.vy), ax = -k * s.vx, ay = -p.g - k * s.vy;
      const nx = s.x + s.vx * dt + ax * dt * dt / 2, ny = s.y + s.vy * dt + ay * dt * dt / 2;
      if (ny <= 0 && s.vy + ay * dt < 0) { const f = s.y / (s.y - ny || 1); s.x += (nx - s.x) * f; s.y = 0; s.vx += ax * dt * f; s.vy += ay * dt * f; s.down = 1; return; }
      s.x = nx; s.y = ny; s.vx += ax * dt; s.vy += ay * dt; s.top = Math.max(s.top, s.y);
    },
    over: s => !!s.down,
    draw(pl, s, p, run) {
      const F = flight(p), padT = 26, padB = 34, padL = 30, padR = 26, asp = (pl.w - padL - padR) / (pl.h - padT - padB);
      const need = snap(Math.max(F.R, F.H * 1.08 * asp, run.prev ? run.prev.R : 0, 6) * 1.02);
      pl.world(0, need, 0, need / asp, { pad: [padT, padR, padB, padL], ax: 0, ay: 0 });
      const y0 = pl.Y(0), x0 = pl.X(0);
      floor(pl, y0);
      for (const x of FB.ticks(0, need, pl.w < 520 ? 4 : 8)) { pl.line(pl.X(x), y0, pl.X(x), y0 + 7, C.dim, 1.5); pl.text(FB.dec(x, 1) + (x ? '' : ' m'), pl.X(x), y0 + 20, { color: C.ink, size: 13, align: 'center', halo: true }); }
      if (p.h > 0) pl.box(x0 - 8, (pl.Y(p.h) + 8 + y0) / 2, 18, y0 - pl.Y(p.h) - 8, 0, { fill: C.solid, stroke: C.faint, r: 0 });
      const r = pl.w < 520 ? 6 : 9, lift = s.vy >= 0 ? 1 : -1;
      if (run.prev) for (const [x, y] of run.prev.shots) pl.disc(pl.X(x), pl.Y(y), r - 1, { fill: '#55585e' });
      const T = run.done ? run.t : F.T;
      for (const q of run.flashes(gapOf(T))) pl.ball(pl.X(q.x), pl.Y(q.y), r);
      const X = pl.X(s.x), Y = pl.Y(s.y), k = aimScale(pl);
      pl.ball(X, Y, r);
      if (run.show.c && run.show.v) {
        pl.arrow(X, Y, s.vx * k, 0, C.v, Math.abs(s.vx * k) > 26 ? 'v_x' : '', { w: 2, size: 15, side: s.y < 3 && lift > 0 ? 0 : 0.9 * lift }); // on the ground, clear of the scale
        pl.arrow(X, Y, 0, s.vy * k, C.v, Math.abs(s.vy * k) > 26 ? 'v_y' : '', { w: 2, size: 15, side: -0.9 * lift });
      }
      if (run.show.v) pl.arrow(X, Y, s.vx * k, s.vy * k, C.v, 'v', { w: 4, side: -0.35 * lift, gap: run.time === 0 && !run.thumb ? 24 : 14 });
      if (run.show.a) pl.arrow(X, Y, 0, -p.g * 5.5, C.a, 'a', { w: 3, side: 0 });
      if (run.time === 0 && !run.thumb) pl.disc(X + s.vx * k, Y - s.vy * k, 11, { fill: null, stroke: C.ink, w: 2 });
      if (!run.thumb) note(pl, `Flash every ${gapOf(T)} s`, { right: true });
    },
    drag(ph, x, y, pl, run) {
      const dx = x - pl.X(0), dy = pl.Y(run.p.h) - y, k = aimScale(pl);
      run.p.v0 = FB.clamp(Math.round(Math.hypot(dx, dy) / k * 2) / 2, 0, 40);
      run.p.ang = FB.clamp(Math.round(Math.atan2(dy, dx) / RAD), 0, 90);
      return 'reset';
    },
    reads: [
      { label: 'Distance', unit: 'm', dp: 1, color: 'x', f: s => s.x }, { label: 'Height', unit: 'm', dp: 1, color: 'x', f: s => s.y },
      { label: 'Horizontal velocity', unit: 'm/s', dp: 1, color: 'v', f: s => s.vx }, { label: 'Vertical velocity', unit: 'm/s', dp: 1, color: 'v', f: s => s.vy },
      { label: 'Highest point', unit: 'm', dp: 1, color: 'x', f: s => s.top }, { label: 'Speed', unit: 'm/s', dp: 1, color: 'v', f: s => Math.hypot(s.vx, s.vy) },
    ],
    graphs: [
      { label: 'Position', unit: 'm', series: [{ label: 'x', color: 'qx', f: s => s.x }, { label: 'y', color: 'qx', dash: [6, 4], f: s => s.y }] },
      { label: 'Velocity', unit: 'm/s', series: [{ label: 'horizontal', color: 'qv', f: s => s.vx }, { label: 'vertical', color: 'qv', dash: [6, 4], f: s => s.vy }] },
    ],
    thumb: { p: { v0: 22, ang: 58 }, t: 2.6, show: { c: false } },
    missions: [
      { id: 'pair', short: 'Two angles, one landing spot.', q: 'Same speed, level ground, no air. One ball goes at 30°, the next at 60°. Which lands farther away?', opts: ['The 30° ball', 'The 60° ball', 'They land in the same place'], a: 2,
        seq: [{ v0: 24, ang: 30, h: 0, g: 9.8, air: 0 }, { v0: 24, ang: 60 }],
        why: 'The range is $v_0^2\\sin 2\\theta/g$, and $\\sin 60° = \\sin 120°$. Angles that add to 90° always share a landing spot. The steep shot just spends more time getting there.' },
      { id: 'drop', q: 'From 20 m up, one ball is simply dropped and one is fired horizontally at 20 m/s. Which reaches the ground first?', opts: ['The dropped ball', 'The fired ball', 'Both at the same time'], a: 2,
        seq: [{ v0: 0, ang: 0, h: 20, g: 9.8, air: 0 }, { v0: 20, ang: 0 }],
        why: 'Both start with zero *vertical* velocity and share the same vertical acceleration, so they fall in step: $t=\\sqrt{2h/g}\\approx 2.0\\ \\mathrm{s}$. The horizontal motion doesn’t enter.' },
      { id: 'hit', q: 'Land the ball within a meter of the 60 m mark, from ground level on Earth without air, using 25 m/s or less.', hint: 'The least speed that reaches a given range is at 45°.', check: (s, p, r) => r.done && p.h === 0 && p.g === 9.8 && !p.air && p.v0 <= 25 && Math.abs(s.x - 60) <= 1,
        why: 'At 45° the range is $v_0^2/g$, so 60 m needs $v_0=\\sqrt{60\\cdot 9.8}\\approx 24.2\\ \\mathrm{m/s}$. Any other angle needs more.' },
      { id: 'air', q: 'Turn the air on, set the speed to 40 m/s from the ground, and find the angle that goes farthest. Get within 1 m of the best possible range.', hint: 'It isn’t 45° any more. Try a few degrees below.', check: (s, p, r) => r.done && p.air === 1 && p.h === 0 && p.g === 9.8 && p.v0 === 40 && s.x > 97.3,
        why: 'The best angle drops to about 40°. A lower shot spends less time in the air, so drag has less time to work. The path also stops being symmetric: it comes down steeper than it went up.' },
    ],
  });

  // ================= Velocity graph =================
  const KNOTS = [0, 2, 4, 6, 8, 10];
  const vAt = (pts, t) => { const u = FB.clamp(t / 2, 0, 4.999999), i = Math.floor(u); return pts[i] + (pts[i + 1] - pts[i]) * (u - i); };
  /** Exact area under the straight pieces from 0 to t. */
  const xAt = (pts, t) => {
    let x = 0;
    for (let i = 0; i < 5; i++) { const w = FB.clamp(t - 2 * i, 0, 2); if (w <= 0) break; x += (pts[i] + vAt(pts, 2 * i + w - 1e-9)) / 2 * w; }
    return x;
  };
  const TARGETS = { a: [0, 0, 4, 4, 0, 0], b: [3, 3, 0, -3, -3, 0], c: [0, 5, 0, -5, 0, 0] };
  const reach = pts => { let lo = 0, hi = 0; for (let t = 0; t <= 10; t += 0.1) { const x = xAt(pts, t); lo = Math.min(lo, x); hi = Math.max(hi, x); } return [lo, hi]; };
  const miss = p => { let m = 0; for (let t = 0; t <= 10; t += 0.25) m = Math.max(m, Math.abs(xAt(p.pts, t) - xAt(TARGETS[p.target], t))); return m; };
  FB.addLab({
    id: 'graphs', title: 'Draw a velocity graph', topics: ['m1.3', 'm1.2'],
    blurb: 'Drag the points on the velocity graph. The cart does what you drew.',
    ratio: 3.2, ratioPhone: 1.9, dt: 1 / 240, extra: { pts: [0, 3, 3, 0, -2, -2] },
    controls: [{ k: 'target', label: 'Match a position graph', options: [['', 'Off'], ['a', 'A'], ['b', 'B'], ['c', 'C']], v: '', live: true }],
    layers: [{ k: 'v', label: 'Velocity', color: 'v' }, { k: 'a', label: 'Acceleration', color: 'a', on: false }],
    setup: p => ({ x: 0, v: p.pts[0], a: (p.pts[1] - p.pts[0]) / 2 }),
    span: () => 10,
    step(s, p, dt, run) { const t = Math.min(10, run.t + dt); s.x = xAt(p.pts, t); s.v = vAt(p.pts, t); const i = Math.min(4, Math.floor(t / 2)); s.a = (p.pts[i + 1] - p.pts[i]) / 2; },
    over: (s, p, run) => run.t >= 10 - 1e-6,
    draw(pl, s, p, run) {
      let [lo, hi] = reach(p.pts); if (p.target) { const [a, b] = reach(TARGETS[p.target]); lo = Math.min(lo, a); hi = Math.max(hi, b); }
      const m = snap(Math.max(-lo, hi, 8) * 1.08, [10, 15, 20, 30, 40, 60]), left = lo < -0.5 ? -m : -m * 0.12;
      pl.world(left, m, 0, 1, { pad: [0, 40, 0, 40], stretch: true });
      const y = pl.h * 0.66; floor(pl, y);
      for (const x of FB.ticks(left, m, pl.w < 520 ? 4 : 9)) { pl.line(pl.X(x), y, pl.X(x), y + 7, C.dim, 1.5); pl.text(FB.dec(x, 1).replace('-', '−') + (x === 0 ? ' m' : ''), pl.X(x), y + 22, { color: C.ink, align: 'center', halo: true }); }
      const w = pl.w < 520 ? 34 : 46, hh = w * 0.46;
      for (const q of run.flashes(0.5)) { pl.box(pl.X(q.x), y - hh * 0.8, w, hh, 0, { fill: '#55585e' }); }
      cart(pl, pl.X(s.x), y, w, hh);
      if (run.show.v) pl.arrow(pl.X(s.x), y - hh - 16, s.v * 16, 0, C.v, 'v', { w: 4 });
      if (run.show.a) pl.arrow(pl.X(s.x), y - hh - 36, s.a * 30, 0, C.a, 'a', { w: 3 });
      if (!run.thumb) note(pl, 'Flash every 0.5 s', { right: true });
    },
    reads: [
      { label: 'Position', unit: 'm', dp: 1, color: 'x', f: s => s.x }, { label: 'Velocity', unit: 'm/s', dp: 1, color: 'v', f: s => s.v }, { label: 'Acceleration', unit: 'm/s^2', dp: 2, color: 'a', f: s => s.a },
      { label: 'Farthest from the target', unit: 'm', dp: 1, color: 'x', when: p => !!p.target, f: (s, p) => miss(p) },
    ],
    graphs: [
      { label: 'Velocity', h: 210,
        draw(g, s, p, run) {
          g.axes([0, 10], [-6, 6], { yl: 'Velocity (m/s), drag the points', xu: 's', yt: [-6, -4, -2, 0, 2, 4, 6], xt: KNOTS });
          const t = run.time, area = []; for (let i = 0; i <= 100; i++) { const u = t * i / 100; area.push([u, vAt(p.pts, u)]); }
          if (t > 0) g.curve(area, 'qv', { fill: true, w: 0.01 });
          g.curve(KNOTS.map((k, i) => [k, p.pts[i]]), 'qv');
          if (t > 0) { g.dot(t, s.v, 'ink', 4); if (t > 1.2) g.lab(`area = ${FB.fixed(s.x, 1)} m`, g.X(t) + 8, g.Y(0) + (s.v >= 0 ? 14 : -14), { halo: true, weight: 600 }); }
          KNOTS.forEach((k, i) => g.disc(g.X(k), g.Y(p.pts[i]), 8, { fill: FB.ink('paper'), stroke: FB.ink('qv'), w: 3 }));
        },
        drag(ph, x, y, g, run) {
          if (ph === 'down') { const t = g.at(x, y)[0]; run.grab = FB.clamp(Math.round(t / 2), 0, 5); }
          run.p.pts[run.grab] = FB.clamp(Math.round(g.at(x, y)[1] * 2) / 2, -6, 6);
          run.reset(); return true;
        } },
      { label: 'Position',
        draw(g, s, p, run) {
          let [lo, hi] = reach(p.pts); if (p.target) { const r = reach(TARGETS[p.target]); lo = Math.min(lo, r[0]); hi = Math.max(hi, r[1]); }
          g.axes([0, 10], FB.niceRange(Math.min(lo, 0), Math.max(hi, 4), true), { yl: 'Position (m)', xu: 's', xt: KNOTS });
          if (p.target) g.curve(t => xAt(TARGETS[p.target], t), 'rule', { w: 9 });
          g.curve(t => xAt(p.pts, t), 'qx');
          const t = run.time; g.curve([[t - 0.9, s.x - 0.9 * s.v], [t + 0.9, s.x + 0.9 * s.v]], 'qv', { w: 3 }); g.dot(t, s.x, 'qx');
        } },
      { label: 'Acceleration', h: 130,
        draw(g, s, p, run) {
          g.axes([0, 10], [-6, 6], { yl: 'Acceleration (m/s²)', xu: 's', xt: KNOTS, yt: [-6, -3, 0, 3, 6] });
          for (let i = 0; i < 5; i++) { const a = (p.pts[i + 1] - p.pts[i]) / 2; g.curve([[KNOTS[i], a], [KNOTS[i + 1], a]], 'qa', { w: 3 }); }
          g.dot(run.time, s.a, 'qa');
        } },
    ],
    thumb: { p: { pts: [0, 5, 5, 2, 1, 1] }, t: 6.4 },
    missions: [
      { id: 'back', q: 'The velocity graph is one straight line from +4 m/s at $t=0$ to −4 m/s at $t=10$ s. Where is the cart at the end?', opts: ['Far to the right', 'Back where it started', 'Far to the left'], a: 1, set: { pts: [4, 2.4, 0.8, -0.8, -2.4, -4], target: '' },
        why: 'The area above the axis and the area below it are equal and opposite, so the displacement is zero. It turned around at $t = 5$ s, where the line crosses zero, not where the acceleration changed. The acceleration never changed.' },
      { id: 'twenty', q: 'End exactly 20 m from where you started without ever going faster than 3 m/s.', hint: 'You need 20 m of area under a graph no taller than 3 m/s.', check: (s, p, r) => r.done && Math.abs(Math.abs(s.x) - 20) < 0.05 && Math.max(...p.pts.map(Math.abs)) <= 3, why: 'Displacement is the area under the velocity graph. Many different graphs give 20 m; what they share is their area.' },
      { id: 'slow', q: 'Make the cart slow down while its acceleration is positive.', hint: 'It has to be moving in the negative direction.', check: (s, p, r) => r.t > 0.2 && s.v < -0.3 && s.a > 0.2, why: 'Slowing down means velocity and acceleration point opposite ways. A cart moving left with an acceleration to the right is slowing, even though $a>0$.' },
      { id: 'match', q: 'Switch on target B and match it to within half a meter everywhere.', hint: 'Read the slope of the gray curve at each time and set that as the velocity.', check: (s, p) => p.target === 'b' && miss(p) < 0.5, why: 'Velocity is the slope of the position graph. Where the target is steepest you need the largest speed, and where it levels off you need zero.' },
    ],
  });

  // ================= Ramp with friction =================
  const rampForces = (s, p) => {
    const N = p.m * G * Math.cos(p.ang * RAD), W = p.m * G * Math.sin(p.ang * RAD), drive = W - p.F; // positive is down the ramp
    let f;
    if (s.v !== 0) f = -Math.sign(s.v) * p.uk * N;
    else f = Math.abs(drive) <= p.us * N ? -drive : -Math.sign(drive) * p.uk * N;
    return { N, W, drive, f, a: (drive + f) / p.m, max: p.us * N };
  };
  FB.addLab({
    id: 'incline', title: 'Block on a ramp', topics: ['m2.7', 'm2.5', 'm2.2', 'm2.4'],
    blurb: 'Tilt a ramp until static friction gives out, and watch the free-body diagram change with it.',
    ratio: 16 / 9, ratioPhone: 1, window: 8, slow: true,
    controls: [
      { k: 'ang', label: 'Ramp angle', unit: '°', min: 0, max: 60, by: 0.5, v: 15, live: true, dp: 1 },
      { k: 'm', label: 'Mass', unit: 'kg', min: 1, max: 10, by: 0.5, v: 4, live: true },
      { k: 'us', label: 'Static friction coefficient', unit: '', min: 0, max: 1, by: 0.01, v: 0.5, live: true },
      { k: 'uk', label: 'Kinetic friction coefficient', unit: '', min: 0, max: 1, by: 0.01, v: 0.3, live: true },
      { k: 'F', label: 'Push up the ramp', unit: 'N', min: 0, max: 80, by: 1, v: 0, live: true },
    ],
    layers: [{ k: 'c', label: 'Weight components', color: 'dim', on: false }],
    change(run, k) { const p = run.p; if (k === 'us' && p.uk > p.us) p.uk = p.us; if (k === 'uk' && p.us < p.uk) p.us = p.uk; },
    setup: () => ({ x: -1.3, v: 0 }),
    step(s, p, dt) {
      const { a } = rampForces(s, p), v = s.v + a * dt;
      if (s.v !== 0 && v * s.v <= 0) s.v = 0; else s.v = v; // friction brings it to rest; it doesn't push it back
      s.x += s.v * dt;
      if (s.x > 1.7) { s.x = 1.7; s.v = Math.min(0, s.v); } if (s.x < -1.7) { s.x = -1.7; s.v = Math.max(0, s.v); }
    },
    draw(pl, s, p, run) {
      const th = p.ang * RAD, ph = tall(pl), f = rampForces(s, p);
      const L = ph ? Math.min(pl.w * 0.86, pl.h * 0.62) : Math.min(pl.w * 0.52, pl.h * 0.98), ox = ph ? pl.w * 0.07 : pl.w * 0.05, oy = pl.h - 26;
      const ux = Math.cos(th), uy = -Math.sin(th), x1 = ox + L * ux, y1 = oy + L * uy;
      pl.path([[ox, oy], [x1, y1], [x1, oy]], C.dim, 2, { close: true, fill: C.solid });
      pl.c.beginPath(); pl.c.arc(ox, oy, 44, -th, 0); pl.c.strokeStyle = C.ink; pl.c.lineWidth = 1.5; pl.c.stroke();
      pl.math('θ', ox + 58 * Math.cos(th / 2), oy - 58 * Math.sin(th / 2) + 1, { size: 16 });
      const B = L * 0.15, along = L * (0.5 - s.x / 1.7 * 0.38), bx = ox + along * ux + uy * -B * 0.5 * -1, by = oy + along * uy - ux * B * 0.5;
      pl.box(bx, by, B * 1.25, B, -th, { fill: C.ink });
      // The same block as a free-body diagram
      const per = Math.min(ph ? pl.h * 0.2 : pl.h * 0.3, 150) / Math.max(p.m * G, p.F, 1), cx = ph ? pl.w * 0.66 : pl.w * 0.78, cy = ph ? pl.h * 0.24 : pl.h * 0.44;
      const down = [-Math.cos(th), -Math.sin(th)], nrm = [-Math.sin(th), Math.cos(th)];
      if (run.show.c) {
        const w1 = [down[0] * f.W, down[1] * f.W], w2 = [-nrm[0] * f.N, -nrm[1] * f.N];
        pl.line(cx, cy, cx + w1[0] * per, cy - w1[1] * per, C.dim, 2, [5, 5]); pl.line(cx, cy, cx + w2[0] * per, cy - w2[1] * per, C.dim, 2, [5, 5]);
        if (f.W * per > 30) pl.text('mg sin θ', cx + w1[0] * per - 8, cy - w1[1] * per + 12, { color: C.dim, align: 'right', halo: true });
        pl.text('mg cos θ', cx + w2[0] * per + 8, cy - w2[1] * per + 4, { color: C.dim, halo: true });
      }
      const forces = [{ x: 0, y: -p.m * G, label: 'F_g' }, { x: nrm[0] * f.N, y: nrm[1] * f.N, label: 'F_N' }];
      if (Math.abs(f.f) > 0.05) forces.push({ x: down[0] * f.f, y: down[1] * f.f, label: 'F_f', side: f.f < 0 ? 0.5 : -0.5 });
      if (p.F > 0) forces.push({ x: -down[0] * p.F, y: -down[1] * p.F, label: 'F_push', side: -1 });
      fbd(pl, cx, cy, forces, per);
      if (!run.thumb) note(pl, s.v !== 0 ? 'Sliding: kinetic friction' : Math.abs(f.drive) > f.max + 1e-9 ? 'Slipping' : 'At rest: static friction', {});
    },
    drag(ph, x, y, pl, run) {
      const small = tall(pl), ox = small ? pl.w * 0.07 : pl.w * 0.05, oy = pl.h - 26;
      if (!small && x > pl.w * 0.62) return false;
      run.p.ang = FB.clamp(Math.round(Math.atan2(oy - y, Math.max(10, x - ox)) / RAD * 2) / 2, 0, 60); return true;
    },
    reads: [
      { label: 'Normal force', unit: 'N', dp: 1, color: 'f', f: (s, p) => rampForces(s, p).N }, { label: 'Friction force', unit: 'N', dp: 1, color: 'f', f: (s, p) => Math.abs(rampForces(s, p).f) },
      { label: 'Most static friction can give', unit: 'N', dp: 1, color: 'f', f: (s, p) => rampForces(s, p).max }, { label: 'Acceleration', unit: 'm/s^2', dp: 2, color: 'a', f: (s, p) => Math.abs(rampForces(s, p).a) },
    ],
    graphs: [{ label: 'Force along the ramp', unit: 'N', series: [{ label: 'pull of gravity', color: 'ink2', f: (s, p) => rampForces(s, p).W }, { label: 'friction', color: 'qf', f: (s, p) => Math.abs(rampForces(s, p).f) }] }],
    thumb: { p: { ang: 32 }, t: 0.75 },
    missions: [
      { id: 'mass', q: 'Raise the ramp and the 4 kg block slips just past 26.6°. Make it 8 kg. The slipping angle will be…', opts: ['larger', 'smaller', 'the same'], a: 2, set: { m: 8, ang: 26.5, us: 0.5, uk: 0.3, F: 0 }, wait: 1.2,
        why: 'At the edge of slipping $mg\\sin\\theta = \\mu_s mg\\cos\\theta$. The mass cancels, which leaves $\\tan\\theta=\\mu_s$. At 26.5° the 8 kg block still holds; nudge the slider to 27° and it goes.' },
      { id: 'hold', q: 'Set the ramp to 45° with the starting coefficients and hold the block still with the smallest push you can.', hint: 'Friction can help you as long as the block is about to slide down.', check: (s, p, r) => p.ang === 45 && p.us === 0.5 && s.v === 0 && r.t > 0.5 && p.F > 0 && (rampForces(s, p).W - p.F) > 0.93 * p.us * rampForces(s, p).N && (rampForces(s, p).W - p.F) <= p.us * rampForces(s, p).N,
        why: 'Static friction points up the ramp here because the block wants to slide down. The smallest push is $F = mg(\\sin\\theta-\\mu_s\\cos\\theta)$. Push harder and friction shrinks, passes through zero, then flips to point down the ramp.' },
      { id: 'drop', q: 'The ramp rises slowly until the block breaks loose. What happens to the friction force at that instant?', opts: ['It jumps up', 'It drops suddenly', 'It stays the same'], a: 1, set: { m: 4, ang: 20, us: 0.5, uk: 0.3, F: 0 }, script: [22, 24, 26, 27].map((ang, i) => [0.5 * (i + 1), { ang }]), wait: 2.7,
        why: 'Look at the friction graph. Until it slips, friction is only as large as it needs to be. The moment it slides, friction falls from $\\mu_sF_N$ to the smaller $\\mu_kF_N$. That’s why a stuck drawer lurches when it finally moves.' },
      { id: 'steady', q: 'Get the block sliding down at constant speed.', hint: 'Start it moving on a steep ramp, then lower the angle until gravity along the ramp equals kinetic friction.', check: (s, p) => s.v > 0.05 && Math.abs(rampForces(s, p).a) < 0.09, why: 'Constant velocity means zero net force: $mg\\sin\\theta=\\mu_k mg\\cos\\theta$, so $\\tan\\theta=\\mu_k$. The block is in equilibrium while it moves.' },
    ],
  });

  // ================= Two blocks and a pulley =================
  const pull = p => {
    const I = p.M / 2; // a uniform disk: I/R^2 = M/2
    if (p.how === 'table') {
      const fr = p.mu * p.m1 * G; if (p.m2 * G <= fr) return { a: 0, T1: p.m2 * G, T2: p.m2 * G, f: p.m2 * G };
      const a = (p.m2 * G - fr) / (p.m1 + p.m2 + I); return { a, T1: p.m1 * a + fr, T2: p.m2 * (G - a), f: fr };
    }
    const a = (p.m2 - p.m1) * G / (p.m1 + p.m2 + I); return { a, T1: p.m1 * (G + a), T2: p.m2 * (G - a), f: 0 };
  };
  FB.addLab({
    id: 'pulley', title: 'Two blocks and a pulley', topics: ['m2.5', 'm2.1', 'm5.6', 'm5.2', 'm5.4'],
    blurb: 'One string, two blocks, and a pulley that can have mass of its own.',
    go: 'Release', ratio: 16 / 9, ratioPhone: 1,
    controls: [
      { k: 'how', label: 'Setup', options: [['hang', 'Both hanging'], ['table', 'One on a table']], v: 'hang' },
      { k: 'm1', label: 'Mass on the left', unit: 'kg', min: 0.5, max: 8, by: 0.5, v: 2 },
      { k: 'm2', label: 'Mass on the right', unit: 'kg', min: 0.5, max: 8, by: 0.5, v: 3 },
      { k: 'M', label: 'Mass of the pulley', unit: 'kg', min: 0, max: 8, by: 0.5, v: 0 },
      { k: 'mu', label: 'Table friction coefficient', unit: '', min: 0, max: 0.8, by: 0.05, v: 0, when: p => p.how === 'table' },
    ],
    layers: [{ k: 'F', label: 'Forces', color: 'F' }],
    setup: () => ({ y: 0, v: 0 }),
    span: () => 2,
    step(s, p, dt) { const { a } = pull(p); s.y += s.v * dt + a * dt * dt / 2; s.v += a * dt; },
    over: (s, p, run) => Math.abs(s.y) >= 1 || (run.t > 2 && s.v === 0),
    draw(pl, s, p, run) {
      const ph = pl.w < 520, table = p.how === 'table', sc = pl.h * (ph ? 0.2 : 0.24), R = Math.min(34, pl.h * 0.085);
      const cx = table ? pl.w * 0.62 : pl.w * 0.5, cy = pl.h * (table ? 0.3 : 0.16), F = pull(p), size = m => Math.min(27, pl.h * 0.062) * Math.cbrt(m);
      const per = pl.h * 0.17 / (Math.max(p.m1, p.m2) * G), s1 = size(p.m1), s2 = size(p.m2);
      const y2 = m => cy + pl.h * (table ? 0.2 : 0.34) + m * sc;
      const ghosts = run.flashes(0.1).slice(0, -1);
      if (table) {
        const ty = cy - R; // string runs level from the block to the top of the pulley
        const top = ty + s1 / 2, bx = m => cx - R - pl.w * 0.36 + m * sc;
        pl.surface(0, top, cx - R * 0.9, top); pl.line(cx - R * 0.9, top, cx - R * 0.9, pl.h, C.dim, 2);
        for (const q of ghosts) { pl.box(bx(q.y), ty, s1, s1, 0, { fill: '#4b4e54' }); pl.box(cx + R, y2(q.y), s2, s2, 0, { fill: '#4b4e54' }); }
        pl.line(bx(s.y) + s1 / 2, ty, cx, ty, C.ink, 1.5);
        pl.box(bx(s.y), ty, s1, s1, 0, {}); pl.text(FB.dec(p.m1), bx(s.y), ty, { color: '#121316', align: 'center', weight: 700 });
        if (run.show.F) { pl.arrow(bx(s.y) + s1 / 2, ty, F.T1 * per, 0, C.F, 'T_1', { side: -0.6 }); if (F.f > 0.05) pl.arrow(bx(s.y) - s1 / 2, top - 3, -F.f * per, 0, C.F, 'F_f'); }
      } else {
        pl.line(cx, 0, cx, cy, C.dim, 4);
        const y1 = m => cy + pl.h * 0.34 - m * sc;
        for (const q of ghosts) { pl.box(cx - R, y1(q.y), s1, s1, 0, { fill: '#4b4e54' }); pl.box(cx + R, y2(q.y), s2, s2, 0, { fill: '#4b4e54' }); }
        pl.line(cx - R, cy, cx - R, y1(s.y), C.ink, 1.5);
        pl.box(cx - R, y1(s.y), s1, s1, 0, {}); pl.text(FB.dec(p.m1), cx - R, y1(s.y), { color: '#121316', align: 'center', weight: 700 });
        if (run.show.F) { const x = cx - R - s1 / 2 - 18; pl.arrow(x, y1(s.y), 0, F.T1 * per, C.F, 'T_1', { side: 0 }); pl.arrow(x, y1(s.y), 0, -p.m1 * G * per, C.F, ph ? '' : 'F_g', {}); pl.disc(x, y1(s.y), 4); }
      }
      pl.line(cx + R, cy, cx + R, y2(s.y), C.ink, 1.5);
      pl.disc(cx, cy, R, { fill: p.M > 0 ? '#c9cac8' : C.solid, stroke: C.ink, w: 2 });
      const a0 = s.y * sc / R; for (let i = 0; i < 3; i++) { const a = a0 + i * 2.094; pl.line(cx, cy, cx + R * 0.82 * Math.cos(a), cy + R * 0.82 * Math.sin(a), p.M > 0 ? '#121316' : C.dim, 2.5); }
      pl.disc(cx, cy, 4, { fill: C.bg, stroke: C.ink, w: 2 });
      pl.box(cx + R, y2(s.y), s2, s2, 0, {}); pl.text(FB.dec(p.m2), cx + R, y2(s.y), { color: '#121316', align: 'center', weight: 700 });
      if (run.show.F) { const x = cx + R + s2 / 2 + 18; pl.arrow(x, y2(s.y), 0, F.T2 * per, C.F, 'T_2'); pl.arrow(x, y2(s.y), 0, -p.m2 * G * per, C.F, 'F_g'); pl.disc(x, y2(s.y), 4); }
      if (!run.thumb) note(pl, 'Flash every 0.1 s', { right: true });
    },
    reads: [
      { label: 'Acceleration', unit: 'm/s^2', dp: 2, color: 'a', f: (s, p) => Math.abs(pull(p).a) }, { label: 'Speed', unit: 'm/s', dp: 2, color: 'v', f: s => Math.abs(s.v) },
      { label: 'Tension, left side', unit: 'N', dp: 1, color: 'f', f: (s, p) => pull(p).T1 }, { label: 'Tension, right side', unit: 'N', dp: 1, color: 'f', f: (s, p) => pull(p).T2 },
    ],
    graphs: [{ label: 'Speed', unit: 'm/s', series: [{ label: 'speed', color: 'qv', f: s => Math.abs(s.v) }] }],
    thumb: { p: { m1: 2, m2: 4, M: 3 }, t: 0.42 },
    missions: [
      { id: 'tension', q: 'Masses of 2 kg and 3 kg hang from a massless pulley. While they move, the tension in the string is…', opts: ['19.6 N', '29.4 N', 'somewhere between the two', '49 N'], a: 2, set: { how: 'hang', m1: 2, m2: 3, M: 0 },
        why: 'The 2 kg block accelerates up, so $T>19.6$ N. The 3 kg block accelerates down, so $T<29.4$ N. Solving gives $T = 2m_1m_2g/(m_1+m_2) = 23.5$ N.' },
      { id: 'pulleymass', q: 'Now give the pulley 4 kg of mass. What changes?', opts: ['Only the acceleration', 'Only the tensions', 'The two sides of the string now have different tensions, and the acceleration drops'], a: 2, set: { how: 'hang', m1: 2, m2: 3, M: 4 },
        why: 'A massive pulley needs a net torque to spin up: $(T_2-T_1)R=I\\alpha$. That can only happen if the tensions differ. With $I=\\tfrac12MR^2$ the pulley acts like an extra $M/2$ of mass in the system.' },
      { id: 'half', q: 'Using both hanging blocks, get an acceleration of $g/2$ (within 1%) with a massless pulley.', hint: 'Solve $(m_2-m_1)/(m_1+m_2)=\\tfrac12$.', check: (s, p) => p.how === 'hang' && p.M === 0 && Math.abs(Math.abs(pull(p).a) - 4.9) < 0.05, why: 'It takes $m_2 = 3m_1$. Only the ratio matters: 1 kg and 3 kg do the same as 2 kg and 6 kg.' },
      { id: 'stuck', q: 'Put one block on the table and add friction until the system won’t start, with 4 kg on the table and 2 kg hanging.', check: (s, p) => p.how === 'table' && p.m1 === 4 && p.m2 === 2 && pull(p).a === 0, why: 'It stays put once $\\mu m_1 g\\ge m_2 g$, so $\\mu\\ge 0.5$ here. Then friction is static and exactly equals the hanging weight.' },
    ],
  });

  // ================= Falling with resistance =================
  const dragF = (p, v) => p.law === 'lin' ? p.b * v : p.c * v * Math.abs(v);
  const vT = p => p.law === 'lin' ? p.m * G / p.b : Math.sqrt(p.m * G / p.c);
  FB.addLab({
    id: 'terminal', title: 'Falling with resistance', topics: ['m2.R', 'm2.5'], only: ['cm'],
    blurb: 'Two balls fall side by side, one in a vacuum and one in a fluid that pushes back.',
    go: 'Drop', ratio: 16 / 9, ratioPhone: 1.05, speed: 1,
    controls: [
      { k: 'law', label: 'Resistive force', options: [['lin', 'F = bv'], ['quad', 'F = cv²']], v: 'lin' },
      { k: 'm', label: 'Mass', unit: 'kg', min: 0.5, max: 6, by: 0.5, v: 2 },
      { k: 'b', label: 'Drag constant b', unit: 'kg/s', min: 1, max: 10, by: 0.5, v: 4, when: p => p.law === 'lin' },
      { k: 'c', label: 'Drag constant c', unit: 'kg/m', min: 0.2, max: 3, by: 0.1, v: 0.8, when: p => p.law === 'quad' },
      { k: 'v0', label: 'Starting speed, downward', unit: 'm/s', min: 0, max: 15, by: 0.5, v: 0 },
    ],
    layers: [{ k: 'F', label: 'Forces', color: 'F' }],
    setup: p => ({ y: 0, v: p.v0, yf: 0, vf: p.v0, a: G - dragF(p, p.v0) / p.m }),
    span: () => 3,
    step(s, p, dt) {
      const f = v => G - dragF(p, v) / p.m, k1 = f(s.v), k2 = f(s.v + k1 * dt / 2);
      s.y += (s.v + k1 * dt / 2) * dt; s.v += k2 * dt; s.a = f(s.v); s.yf += s.vf * dt + G * dt * dt / 2; s.vf += G * dt;
    },
    over: (s, p, run) => run.t >= 3,
    draw(pl, s, p, run) {
      const depth = Math.max(8, snap(p.v0 * 3 + 6)), ph = pl.w < 520;
      pl.world(0, 1, -depth, 0, { pad: [34, 0, 14, 0], stretch: true });
      const xa = pl.w * (ph ? 0.26 : 0.3), xb = pl.w * (ph ? 0.68 : 0.62), r = ph ? 8 : 10;
      pl.box(xb, pl.h / 2 + 10, ph ? pl.w * 0.5 : pl.w * 0.34, pl.h - 22, 0, { fill: '#1b1e23', stroke: C.faint, r: 0 });
      pl.text('vacuum', xa, 17, { align: 'center', color: C.ink }); pl.text('in fluid', xb, 17, { align: 'center', color: C.ink });
      for (const y of FB.ticks(0, depth, 5)) { pl.line(pl.w * 0.02, pl.Y(-y), pl.w * 0.02 + 8, pl.Y(-y), C.dim, 1.5); pl.text(FB.dec(y, 1) + (y ? '' : ' m'), pl.w * 0.02 + 14, pl.Y(-y), { color: C.dim }); }
      for (const q of run.flashes(0.1)) { if (q.yf < depth) pl.ball(xa, pl.Y(-q.yf), r); if (q.y < depth) pl.ball(xb, pl.Y(-q.y), r); }
      if (s.yf < depth) pl.ball(xa, pl.Y(-s.yf), r); const Y = pl.Y(-Math.min(depth, s.y)); pl.ball(xb, Y, r);
      if (run.show.F) {
        const per = Math.min(90, pl.h * 0.22) / (Math.max(p.m * G, dragF(p, p.v0)) || 1), x = xb + (ph ? 30 : 44);
        pl.arrow(x, Y, 0, -p.m * G * per, C.F, 'F_g'); pl.arrow(x, Y, 0, dragF(p, s.v) * per, C.F, 'F_drag'); pl.disc(x, Y, 4);
      }
    },
    reads: [
      { label: 'Speed in the fluid', unit: 'm/s', dp: 2, color: 'v', f: s => s.v }, { label: 'Terminal speed', unit: 'm/s', dp: 2, color: 'v', f: (s, p) => vT(p) },
      { label: 'Acceleration, downward', unit: 'm/s^2', dp: 2, color: 'a', f: s => s.a }, { label: 'Resistive force', unit: 'N', dp: 1, color: 'f', f: (s, p) => dragF(p, s.v) },
    ],
    graphs: [{ label: 'Speed', unit: 'm/s', h: 190, range: p => [0, Math.max(vT(p), p.v0) * 1.25], series: [{ label: 'in the fluid', color: 'qv', f: s => s.v }, { label: 'vacuum', color: 'ink2', f: s => s.vf }, { label: 'terminal speed', color: 'ink2', dash: [5, 5], f: (s, p) => vT(p) }] }],
    thumb: { p: { m: 2, b: 5 }, t: 1.05, show: { F: false } },
    missions: [
      { id: 'fast', q: 'With $F=bv$, throw the ball *down* at 12 m/s, much faster than its terminal speed of 4.9 m/s. What does it do?', opts: ['Keeps speeding up', 'Slows down toward terminal speed', 'Stops, then falls'], a: 1, set: { law: 'lin', m: 2, b: 4, v0: 12 },
        why: 'At 12 m/s the drag is bigger than the weight, so the net force points up while the ball moves down. It slows until drag equals weight. Terminal speed is approached from either side.' },
      { id: 'mass', q: 'With $F=bv$, double the mass. The terminal speed…', opts: ['doubles', 'goes up by $\\sqrt2$', 'stays the same'], a: 0, seq: [{ law: 'lin', m: 1.5, b: 5, v0: 0 }, { m: 3 }], why: 'Set $bv_T=mg$ to get $v_T=mg/b$: proportional to mass. With $F=cv^2$ it would be $\\sqrt{mg/c}$, which grows only as $\\sqrt m$.' },
      { id: 'tau', q: 'In the linear case, find the speed after one time constant, $t=m/b$. Pause or scrub to within 3% of it.', hint: 'With the starting values $m/b=0.5$ s.', check: (s, p, r) => p.law === 'lin' && p.v0 === 0 && Math.abs(r.time - p.m / p.b) < 0.03 * p.m / p.b && r.view != null, why: 'After one time constant the ball has reached $1-e^{-1}\\approx 63\\%$ of terminal speed, whatever $m$ and $b$ are.' },
    ],
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

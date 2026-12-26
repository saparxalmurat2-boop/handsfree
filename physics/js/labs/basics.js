/* Labs for the ideas everything else rests on: vectors, reference frames, impulse. */
(function (root) {
  'use strict';
  const FB = root.FB, C = FB.C, { tall, floor, cart, note } = FB.parts, G = FB.G, len = Math.hypot;

  // ---------- vectors ----------
  const sum = p => p.op === '+' ? [p.ax + p.bx, p.ay + p.by] : [p.ax - p.bx, p.ay - p.by];
  const deg = (x, y) => len(x, y) < 0.05 ? null : (Math.atan2(y, x) / FB.RAD + 360) % 360;
  const angle = d => d == null ? '–' : FB.fixed(d, 0) + '°';
  FB.addLab({
    id: 'vectors', title: 'Adding vectors', topics: ['m1.1', 'm1.5', 'm2.2'],
    blurb: 'Drag the tips of the two arrows. The white arrow is their sum, or their difference.',
    ratio: 1.7, ratioPhone: 1, extra: { ax: 5, ay: 1, bx: 1.5, by: 3.5 },
    controls: [{ k: 'op', label: 'Combine them as', options: [['+', 'A + B'], ['-', 'A − B']], v: '+' }],
    layers: [{ k: 'c', label: 'Components', color: 'dim', on: false }, { k: 't', label: 'Tip to tail', color: 'v' }],
    draw(pl, s, p, run) {
      const w = tall(pl) ? 8 : 12, hgt = w * pl.h / pl.w; pl.world(-w, w, -hgt, hgt, { pad: [0, 0, 0, 0] });
      for (let i = -12; i <= 12; i++) { const z = i === 0, col = z ? C.faint : C.grid; pl.line(pl.X(i), 0, pl.X(i), pl.h, col, z ? 1.5 : 1); if (Math.abs(i) < hgt) pl.line(0, pl.Y(i), pl.w, pl.Y(i), col, z ? 1.5 : 1); }
      const u = pl.S(1), ox = pl.X(0), oy = pl.Y(0), [rx, ry] = sum(p), sg = p.op === '+' ? 1 : -1;
      const comp = (x, y, col) => { pl.line(ox, oy, pl.X(x), oy, col, 2, [5, 5]); pl.line(pl.X(x), oy, pl.X(x), pl.Y(y), col, 2, [5, 5]); pl.text(FB.fixed(x, 1), (ox + pl.X(x)) / 2, oy + (y >= 0 ? 13 : -13), { align: 'center', halo: true }); pl.text(FB.fixed(y, 1), pl.X(x) + (x >= 0 ? 8 : -8), (oy + pl.Y(y)) / 2, { align: x >= 0 ? 'left' : 'right', halo: true }); };
      if (run.show.c) comp(rx, ry, C.dim);
      if (run.show.t) { pl.c.globalAlpha = 0.45; pl.arrow(pl.X(p.ax), pl.Y(p.ay), sg * p.bx * u, sg * p.by * u, C.v, '', {}); pl.c.globalAlpha = 1; }
      const vec = (x, y, col, s, w, gap) => { pl.arrow(ox, oy, x * u, y * u, col, '', { w }); const n = len(x, y) || 1; if (n > 0.3) pl.math(s, FB.clamp(ox + x * u + x / n * gap, 22, pl.w - 22), FB.clamp(oy - y * u - y / n * gap, 14, pl.h - 14), {}); };
      vec(p.ax, p.ay, C.x, 'A', 4, 25); vec(p.bx, p.by, C.v, 'B', 4, 25); vec(rx, ry, C.ink, p.op === '+' ? 'A+B' : 'A−B', 4.5, 28);
      pl.disc(ox, oy, 5, {}); if (!run.thumb) for (const [x, y] of [[p.ax, p.ay], [p.bx, p.by]]) pl.disc(pl.X(x), pl.Y(y), 11, { fill: null, stroke: C.dim, w: 1.5 });
    },
    drag(ph, x, y, pl, run) {
      const p = run.p, [wx, wy] = pl.at(x, y), lim = pl.at(pl.w - 24, 24);
      if (ph === 'down') run.grab = len(wx - p.ax, wy - p.ay) <= len(wx - p.bx, wy - p.by) ? 'a' : 'b';
      p[run.grab + 'x'] = FB.clamp(Math.round(wx * 2) / 2, -lim[0], lim[0]); p[run.grab + 'y'] = FB.clamp(Math.round(wy * 2) / 2, -lim[1], lim[1]); return true;
    },
    reads: [
      { label: 'Size of A', dp: 1, color: 'x', f: (s, p) => len(p.ax, p.ay) }, { label: 'Size of B', dp: 1, color: 'v', f: (s, p) => len(p.bx, p.by) },
      { label: 'Size of the result', dp: 1, f: (s, p) => len(...sum(p)) }, { label: 'Direction of the result', f: (s, p) => angle(deg(...sum(p))) },
      { label: 'Its x component', dp: 1, f: (s, p) => sum(p)[0] }, { label: 'Its y component', dp: 1, f: (s, p) => sum(p)[1] },
    ],
    thumb: { p: {} },
    missions: [
      { id: 'range', q: 'One vector is 3 units long, the other 4. Which size is impossible for their sum?', opts: ['1', '5', '8'], a: 2, set: { op: '+', ax: 4, ay: 0, bx: 3, by: 0 }, why: 'Pointing the same way they add to 7, and that’s the most they can make. Pointing opposite ways they give 1. Every size from 1 to 7 is possible, depending on the angle.' },
      { id: 'zero', q: 'Make the sum exactly zero, without making either arrow zero.', check: (s, p) => p.op === '+' && len(...sum(p)) < 0.01 && len(p.ax, p.ay) > 0.9, why: 'Two vectors cancel only when they have the same size and opposite directions. That is what two balanced forces look like.' },
      { id: 'right', q: 'Make A 3 units long and B 4 units long, with a sum of 5.', hint: 'Three, four, five.', check: (s, p) => p.op === '+' && Math.abs(len(p.ax, p.ay) - 3) < 0.05 && Math.abs(len(p.bx, p.by) - 4) < 0.05 && Math.abs(len(...sum(p)) - 5) < 0.05, why: 'At a right angle the sum is the hypotenuse: $\\sqrt{3^2+4^2}=5$. That’s why perpendicular components combine with the Pythagorean theorem and not by plain addition.' },
    ],
  });

  // ---------- reference frames ----------
  const DROP = 2.2, WIDE = 40;
  const own = (s, p) => p.kind === 'drop' ? [0, -G * s.tt] : p.kind === 'boat' ? [p.u * Math.sin(p.hd * FB.RAD), p.u * Math.cos(p.hd * FB.RAD)] : [p.u, 0];
  FB.addLab({
    id: 'relative', title: 'Whose velocity?', topics: ['m1.4'],
    blurb: 'Watch one motion from two places. Switch the camera between the ground and the thing that is moving.',
    ratio: 2.1, ratioPhone: 1.25,
    controls: [
      { k: 'kind', label: 'Motion', options: [['walk', 'Walk in a train'], ['drop', 'Drop a ball'], ['boat', 'Cross a river', ['cm']]], v: 'walk' },
      { k: 'frame', label: 'Camera', options: [['g', 'On the ground'], ['m', 'Moving along']], v: 'g', live: true },
      { k: 'V', label: 'Train, or river, over the ground', unit: 'm/s', min: -4, max: 4, by: 0.5, v: 3 },
      { k: 'u', label: 'Walker, or boat, by its own effort', unit: 'm/s', min: -4, max: 4, by: 0.5, v: 1.5, when: p => p.kind !== 'drop' },
      { k: 'hd', label: 'Heading, away from straight across', unit: '°', min: -60, max: 60, by: 5, v: 0, when: p => p.kind === 'boat' },
    ],
    layers: [{ k: 'v', label: 'Velocity', color: 'v' }],
    setup: (p) => ({ x: 0, y: p.kind === 'drop' ? DROP : 0, X: 0, tt: 0 }), span: p => p.kind === 'boat' ? 12 : p.kind === 'drop' ? 0.7 : 4,
    step(s, p, dt) { const [vx, vy] = own(s, p); s.x += vx * dt; s.y += (vy - (p.kind === 'drop' ? G * dt / 2 : 0)) * dt; s.X += p.V * dt; s.tt += dt; },
    over: (s, p, run) => p.kind === 'drop' ? s.y <= 0 : p.kind === 'boat' ? s.y >= WIDE || run.t > 30 : run.t > 4,
    draw(pl, s, p, run) {
      const g = p.frame === 'g', ph = tall(pl), ghosts = run.flashes(p.kind === 'drop' ? 0.1 : p.kind === 'boat' ? 1.5 : 0.5);
      if (p.kind === 'boat') {
        const m = (pl.h - 70) / WIDE, x0 = pl.w * 0.34, yb = pl.h - 35, at = q => [x0 + (g ? q.X + q.x : q.x) * m, yb - q.y * m], off = g ? 0 : -s.X * m;
        pl.c.fillStyle = '#152330'; pl.c.fillRect(0, 35, pl.w, pl.h - 70);
        for (let i = -40; i < 80; i++) { const X = x0 + off + i * 46; if (X > -20 && X < pl.w + 20) for (const Y of [30, pl.h - 30]) pl.disc(X + (i % 3) * 7, Y + (Y < 40 ? -8 : 8), 5, { fill: C.solid }); }
        for (let j = 0; j < 7; j++) for (let i = -2; i < 14; i++) { const d = g ? s.X * m : 0, X = ((i * 90 + j * 37 + d) % (pl.w + 180) + pl.w + 180) % (pl.w + 180) - 90, Y = 50 + j * (pl.h - 90) / 7 + 8; pl.line(X, Y, X + 26, Y, '#2a4a63', 2); }
        ghosts.forEach(q => { const [X, Y] = at(q); pl.disc(X, Y, 3, { alpha: 0.6 }); });
        const [X, Y] = at(s), a = p.hd * FB.RAD, S = Math.max(9, pl.w * 0.013), r = (dx, dy) => [X + dx * Math.cos(a) + dy * Math.sin(a), Y + dx * Math.sin(a) - dy * Math.cos(a)];
        pl.path([r(-S * 0.7, -S * 1.3), r(-S * 0.7, S * 0.5), r(0, S * 1.6), r(S * 0.7, S * 0.5), r(S * 0.7, -S * 1.3)], null, 0, { close: true, fill: C.ink });
        if (run.show.v) { const k = ph ? 13 : 20, [ux, uy] = own(s, p); if (g) { pl.arrow(X, Y, ux * k, uy * k, C.x, '', {}); pl.arrow(X + ux * k, Y - uy * k, p.V * k, 0, C.dim, '', {}); pl.arrow(X, Y, (ux + p.V) * k, uy * k, C.v, 'v', { w: 4 }); } else pl.arrow(X, Y, ux * k, uy * k, C.v, 'v', { w: 4 }); }
        if (!run.thumb) note(pl, g ? 'Seen from the bank' : 'Seen from a raft', {}); return;
      }
      const m = pl.w / (ph ? 15 : 22), yf = pl.h * 0.78, W = 11 * m, back = g ? pl.w * (p.V >= 0 ? 0.3 : 0.7) : pl.w * 0.5, train = back + (g ? s.X : 0) * m, off = g ? 0 : -s.X * m;
      for (let i = -30; i < 60; i++) { const X = off + i * 2.5 * m; if (X > -60 && X < pl.w + 60) pl.line(X, yf + 26, X - 10, yf + 38, C.faint, 2); }
      pl.line(0, yf + 24, pl.w, yf + 24, C.dim, 2.5);
      pl.box(train, yf - pl.h * 0.24, W, pl.h * 0.5, 0, { fill: null, stroke: C.dim, lw: 2.5, r: 10 }); for (const d of [-0.32, 0.32]) pl.disc(train + d * W, yf + 14, 10, { fill: C.solid, stroke: C.dim, w: 2 });
      const at = q => [back + (g ? q.X : 0) * m + q.x * m, yf - 8 - q.y * m * (p.kind === 'drop' ? 1.1 : 1)], H = pl.h * 0.2;
      const man = ([X, Y], alpha) => { pl.c.globalAlpha = alpha; pl.disc(X, Y - H, H * 0.16, {}); pl.line(X, Y - H * 0.82, X, Y - H * 0.38, C.ink, 4); const w = p.kind === 'walk' ? Math.sin(alpha === 1 ? s.tt * 7 : 1) * H * 0.18 : H * 0.1; pl.line(X, Y - H * 0.38, X - w, Y + 4, C.ink, 4); pl.line(X, Y - H * 0.38, X + w, Y + 4, C.ink, 4); pl.c.globalAlpha = 1; };
      if (p.kind === 'drop') { const r = Math.max(6, pl.w * 0.009); ghosts.forEach(q => { const [X, Y] = at(q); pl.disc(X, Y, r, { alpha: 0.5 }); }); const [X, Y] = at(s); pl.disc(X, Y, r, {}); if (run.show.v) { const k = 9, [ux, uy] = own(s, p); pl.arrow(X, Y, (ux + (g ? p.V : 0)) * k, uy * k, C.v, 'v', {}); } }
      else { ghosts.slice(0, -1).forEach(q => man(at(q), 0.3)); man(at(s), 1); if (run.show.v) { const [X, Y] = at(s), v = p.u + (g ? p.V : 0); pl.arrow(X, Y - H * 1.35, v * (ph ? 14 : 24), 0, C.v, 'v', {}); if (g) pl.arrow(train, yf + 46 > pl.h - 6 ? pl.h - 8 : yf + 46, p.V * (ph ? 14 : 24), 0, C.dim, '', {}); } }
      if (!run.thumb) note(pl, g ? 'Seen from the ground' : 'Seen from the train', {});
    },
    reads: [
      { label: 'Velocity relative to the ground', f: (s, p) => { const [x, y] = own(s, p), X = x + p.V; return p.kind === 'walk' ? FB.fixed(X, 1) + ' m/s' : FB.fixed(len(X, y), 1) + ' m/s'; }, color: 'v' },
      { label: 'Velocity relative to the train or water', f: (s, p) => { const [x, y] = own(s, p); return p.kind === 'walk' ? FB.fixed(x, 1) + ' m/s' : FB.fixed(len(x, y), 1) + ' m/s'; }, color: 'x' },
      { label: 'Carried downstream', unit: 'm', dp: 1, color: 'x', when: p => p.kind === 'boat', f: s => s.X + s.x },
    ],
    thumb: { p: { kind: 'drop', V: 4 }, t: 0.6 },
    missions: [
      { id: 'still', q: 'Walk so that someone on the ground sees you stay in one place.', check: (s, p, r) => p.kind === 'walk' && p.V !== 0 && Math.abs(p.V + p.u) < 0.01 && r.t > 1, why: 'Velocities add: $v_{\\text{you, ground}}=v_{\\text{you, train}}+v_{\\text{train, ground}}$. Walk backward as fast as the train goes forward and the sum is zero.' },
      { id: 'drop', q: 'In a train moving at constant velocity, a ball is dropped. A person standing beside the track sees it fall…', opts: ['straight down', 'along a curve, forward', 'along a curve, backward'], a: 1, seq: [{ kind: 'drop', V: 4, frame: 'g' }], why: 'The ball keeps the train’s forward velocity while it falls, so from the ground it’s a projectile. Switch the camera to the train and the same ball falls straight down. Both views agree on its acceleration.' },
      { id: 'boat', q: 'A boat points straight across a river. The current doubles. The crossing now takes…', only: ['cm'], opts: ['longer', 'the same time', 'less time'], a: 1, seq: [{ kind: 'boat', u: 4, hd: 0, V: 1.5, frame: 'g' }, { V: 3 }], why: 'The current pushes along the river and does nothing to the velocity across it. The boat lands farther downstream, at the same moment.' },
      { id: 'across', q: 'With the river at 2 m/s and the boat at 4 m/s, land exactly opposite where you started.', only: ['cm'], hint: 'Part of the boat’s velocity has to cancel the river.', check: (s, p, r) => p.kind === 'boat' && Math.abs(p.V) === 2 && p.u === 4 && r.done && Math.abs(s.X + s.x) < 0.6, why: 'Point upstream so that $u\\sin\\theta$ equals the river’s speed: $\\sin\\theta=2/4$, so 30° upstream. Only $u\\cos\\theta$ is left for crossing, so it takes longer.' },
    ],
  });

  // ---------- impulse ----------
  const J = p => p.m * p.v0 * (p.e ? 2 : 1), T0 = 0.5, force = (p, t) => t < T0 || t > T0 + p.T ? 0 : J(p) / p.T * (1 - Math.cos(2 * Math.PI * (t - T0) / p.T));
  FB.addLab({
    id: 'impulse', title: 'Soft landing', topics: ['m4.2', 'm4.1'],
    blurb: 'A cart hits a wall with padding. Change how long the stop takes and watch the force.',
    ratio: 2.4, ratioPhone: 1.5, dt: 1 / 2000, speed: 0.5,
    controls: [
      { k: 'm', label: 'Mass', unit: 'kg', min: 0.5, max: 4, by: 0.5, v: 2 }, { k: 'v0', label: 'Speed coming in', unit: 'm/s', min: 1, max: 5, by: 0.5, v: 3 },
      { k: 'T', label: 'Time in contact', unit: 's', min: 0.04, max: 0.6, by: 0.02, v: 0.1 }, { k: 'e', label: 'After the hit it', options: [[0, 'Stops'], [1, 'Bounces back']], v: 0 },
    ],
    layers: [{ k: 'F', label: 'Force', color: 'F' }, { k: 'v', label: 'Velocity', color: 'v' }],
    setup: p => ({ x: -p.v0 * T0, v: p.v0, F: 0 }), span: () => 1.2,
    step(s, p, dt, run) { s.F = -force(p, run.t + dt / 2); s.v += s.F / p.m * dt; s.x += s.v * dt; }, over: (s, p, run) => run.t > Math.max(1.2, T0 + p.T + 0.15),
    draw(pl, s, p, run) {
      const m = pl.w / 4.4, yf = pl.h * 0.8, wall = pl.w * 0.86, pad = Math.min(1.1, 0.1 + p.v0 * p.T * 0.62) * m, x = wall - pad + s.x * m, w = m * 0.55, hgt = pl.h * 0.24, press = FB.clamp(s.x * m, 0, pad - 6);
      floor(pl, yf); pl.box(wall + pl.w * 0.08, yf - pl.h * 0.3, pl.w * 0.16, pl.h * 0.6, 0, { fill: C.solid, stroke: C.dim, r: 0 });
      const px0 = wall - pad + (s.F || (s.x > 0 && !p.e) ? press : 0), n = 7, pts = []; for (let i = 0; i <= n * 2; i++) pts.push([px0 + (wall - px0) * i / (n * 2), yf - pl.h * 0.17 + (i % 2 ? -1 : 1) * pl.h * 0.09]);
      pl.path(pts, C.dim, 2.5); pl.line(px0, yf - pl.h * 0.3, px0, yf - 2, C.dim, 4);
      run.flashes(0.05).forEach(q => { if (q.x < s.x - 0.02 || p.e) cart(pl, wall - pad + q.x * m - w / 2, yf, w, hgt, { alpha: 0.13 }); }); cart(pl, x - w / 2, yf, w, hgt, { label: tall(pl) ? '' : FB.dec(p.m) + ' kg' });
      if (run.show.v && Math.abs(s.v) > 0.05) pl.arrow(x - w / 2, yf - hgt * 1.95, s.v * m * 0.2, 0, C.v, 'v', {}); if (run.show.F && s.F < -1) pl.arrow(x, yf - hgt * 0.75, Math.max(-pl.w * 0.5, s.F * m / 160), 0, C.F, 'F', { w: 4 });
    },
    reads: [
      { label: 'Change in momentum', unit: 'kg·m/s', dp: 1, color: 'p', f: (s, p) => -J(p) }, { label: 'Largest force', unit: 'N', dp: 0, color: 'f', f: (s, p) => 2 * J(p) / p.T },
      { label: 'Average force', unit: 'N', dp: 0, color: 'f', f: (s, p) => J(p) / p.T }, { label: 'Velocity', unit: 'm/s', dp: 2, color: 'v', f: s => s.v },
    ],
    graphs: [{ label: 'Force on the cart', draw(g, s, p, run) {
      const top = Math.max(FB.niceRange(0, 2 * J(p) / p.T, true)[1], 50), prev = run.prev, hi = Math.max(top, prev ? 2 * J(prev) / prev.T * 1.05 : 0), end = Math.max(1.2, T0 + p.T + 0.15);
      if (!run.cur || ['m', 'v0', 'T', 'e'].some(k => run.cur[k] !== p[k])) { run.prev = run.cur; run.cur = { ...p }; }
      g.axes([0, end], [0, FB.niceRange(0, hi, true)[1]], { yl: 'Size of the force on the cart (N)', xl: 'time (s)' });
      const one = (q, col, o) => g.curve(t => force(q, t), col, { n: 600, from: Math.max(0, T0 - 0.01), to: Math.min(end, T0 + q.T + 0.01), ...o });
      if (run.prev) one(run.prev, 'ink2', { w: 1.5, dash: [4, 4] }); one(p, 'qf', { fill: true }); g.lab(`area = ${FB.fixed(J(p), 1)} N·s`, FB.clamp(g.X(T0 + p.T / 2) + 14, g.area.L + 8, g.area.R - 120), g.area.B - 12, { halo: true, weight: 650 });
      if (!run.thumb) g.line(g.X(run.time), g.area.T, g.X(run.time), g.area.B, FB.ink('ink'), 1.5);
    }, h: 220 }],
    thumb: { p: { T: 0.3 }, t: 0.62 },
    missions: [
      { id: 'soft', q: 'Stretch the stop from 0.1 s to 0.4 s, with the same cart and speed. The area under the force graph…', opts: ['gets four times larger', 'stays the same', 'gets four times smaller'], a: 1, seq: [{ m: 2, v0: 3, e: 0, T: 0.1 }, { T: 0.4 }], why: 'The area is the impulse, and it has to equal the change in momentum, which is still $2\\times 3=6\\ \\mathrm{kg{\\cdot}m/s}$. A longer stop spreads that area out, so the force is a quarter as big. Air bags, helmets and bent knees all work this way.' },
      { id: 'bounce', q: 'The same cart now bounces back as fast as it came, in the same contact time. Compared with stopping, the average force is…', opts: ['the same', 'twice as large', 'zero overall'], a: 1, seq: [{ m: 2, v0: 3, T: 0.2, e: 0 }, { e: 1 }], why: 'Going from $+mv$ to $-mv$ is a change of $2mv$. Bouncing takes twice the impulse of stopping.' },
      { id: 'limit', q: 'A 3 kg cart comes in at 4 m/s. Stop it without the force ever passing 60 N.', check: (s, p, r) => p.m === 3 && p.v0 === 4 && !p.e && 2 * J(p) / p.T <= 60 && r.done, why: 'The impulse is $3\\times 4=12\\ \\mathrm{N{\\cdot}s}$. Here the largest force is twice the average, so the average can be at most 30 N, and the stop has to last at least $12/30=0.4$ s.' },
    ],
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

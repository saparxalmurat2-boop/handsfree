/* Labs on waves: a long spring you can shake, pipes, and moving sources. */
(function (root) {
  'use strict';
  const FB = root.FB, C = FB.C, { tall, note } = FB.parts;

  // ================= Shake a long spring =================
  // The wave equation on 240 cells of a 4 m spring, half a kilogram per meter.
  const N = 240, LEN = 4, DX = LEN / N, MU = 0.5, speed = p => Math.sqrt(p.T / MU);
  const fits = p => p.end === 'free' ? speed(p) / (4 * LEN) : speed(p) / (2 * LEN);
  FB.addLab({
    id: 'string', title: 'Shake a long spring', topics: ['w1', 'w2', 'w3', 'w6'],
    blurb: 'Take hold of the left end and shake it. Every wave you see comes from solving the motion of the spring, piece by piece.',
    go: 'Go', ratio: 2.3, ratioPhone: 1.25, keep: false,
    controls: [
      { k: 'src', label: 'Left end moved by', options: [['pulse', 'One flick'], ['sine', 'A motor'], ['hand', 'Your hand']], v: 'pulse' }, { k: 'f', label: 'Motor frequency', unit: 'Hz', min: 0.1, max: 2.5, by: 0.01, v: 0.75, live: true, when: p => p.src === 'sine' },
      { k: 'T', label: 'Tension', unit: 'N', min: 0.5, max: 8, by: 0.1, v: 2, live: true }, { k: 'end', label: 'Right end', options: [['tied', 'Tied down'], ['free', 'Free to slide'], ['on', 'Never ends']], v: 'tied', live: true },
      { k: 'q', label: 'Right half is heavier by', options: [[1, 'same'], [4, '4 times'], [9, '9 times']], v: 1 },
    ],
    extra: { hand: 0, mx: 2 },
    setup(p, run) { run.trace = []; run.ghost = []; run.tick = 0; p.hand = 0; return { u: new Array(N + 1).fill(0), w: new Array(N + 1).fill(0) }; },
    step(s, p, dt, run) {
      const { u, w } = s, n = new Array(N + 1), t = run.t, r1 = speed(p) * dt / DX, a1 = r1 * r1, a2 = a1 / p.q, g = 0.16 * dt, mid = N / 2;
      for (let i = 1; i < N; i++) { const a = i < mid ? a1 : i > mid ? a2 : 2 * a1 / (1 + p.q); n[i] = 2 * u[i] - w[i] + a * (u[i + 1] - 2 * u[i] + u[i - 1]) - g * (u[i] - w[i]); }
      n[0] = p.src === 'pulse' ? 0.13 * Math.exp(-(((t - 0.28) / 0.1) ** 2)) : p.src === 'sine' ? 0.034 * Math.min(1, t * 1.5) * Math.sin(2 * Math.PI * p.f * t) : u[0] + (p.hand - u[0]) * 0.06;
      const rN = Math.sqrt(a2); n[N] = p.end === 'tied' ? 0 : p.end === 'free' ? 2 * u[N] - w[N] + 2 * a2 * (u[N - 1] - u[N]) - g * (u[N] - w[N]) : u[N - 1] + (rN - 1) / (rN + 1) * (n[N - 1] - u[N]);
      s.w = u; s.u = n;
      if (++run.tick % 8 === 0) { run.trace.push([t, n[Math.round(p.mx / DX)] * 100]); if (run.trace.length > 480) run.trace.shift(); } if (run.tick % 20 === 0) { run.ghost.push(n.filter((_, i) => i % 4 === 0)); if (run.ghost.length > 22) run.ghost.shift(); }
    },
    draw(pl, s, p, run) {
      const x0 = pl.w * 0.07, k = pl.w * 0.86 / LEN, cy = pl.h * 0.5, A = pl.h * 0.44 / 0.26, X = i => x0 + i * DX * k, Y = v => cy - FB.clamp(v, -0.3, 0.3) * A;
      pl.line(x0, cy, x0 + LEN * k, cy, '#26292e', 1.5);
      if (p.src === 'sine') run.ghost.forEach((g, j) => pl.path(g.map((v, i) => [X(i * 4), Y(v)]), `rgba(154,157,164,${0.08 + 0.2 * j / 22})`, 1.5));
      const pts = s.u.map((v, i) => [X(i), Y(v)]); pl.path(pts.slice(0, N / 2 + 1), C.ink, 3.5); pl.path(pts.slice(N / 2), C.ink, p.q === 1 ? 3.5 : p.q === 4 ? 7 : 11);
      if (p.end === 'tied') { pl.line(X(N), cy - 60, X(N), cy + 60, C.dim, 5); pl.disc(X(N), cy, 6, {}); } if (p.end === 'free') { pl.line(X(N), 12, X(N), pl.h - 12, C.dim, 2); pl.disc(X(N), Y(s.u[N]), 9, { fill: C.bg, stroke: C.ink, w: 4 }); }
      pl.disc(X(0), Y(s.u[0]), 13, { fill: C.F, w: 3 }); if (run.thumb) return;
      const m = Math.round(p.mx / DX); pl.line(X(m), cy - pl.h * 0.44, X(m), cy + pl.h * 0.44, C.x, 1.25, [4, 5]); pl.disc(X(m), Y(s.u[m]), 7, { fill: C.x });
    },
    drag(ph, x, y, pl, run) {
      const p = run.p, k = pl.w * 0.86 / LEN, x0 = pl.w * 0.07; if (ph === 'down') run.grab = x < x0 + 0.5 * k ? 'hand' : 'mark';
      if (run.grab === 'mark') { p.mx = FB.clamp((x - x0) / k, 0, LEN); return true; } if (p.src !== 'hand') { p.src = 'hand'; run.reset(); }
      p.hand = ph === 'up' ? p.hand : FB.clamp((pl.h * 0.5 - y) / (pl.h * 0.44 / 0.26), -0.2, 0.2); return 'play';
    },
    reads: [
      { label: 'Wave speed', unit: 'm/s', dp: 2, color: 'v', f: (s, p) => speed(p) }, { label: 'Wavelength', unit: 'm', dp: 2, color: 'x', when: p => p.src === 'sine', f: (s, p) => speed(p) / p.f },
      { label: 'Speed in the heavy half', unit: 'm/s', dp: 2, color: 'v', when: p => p.q !== 1, f: (s, p) => speed(p) / Math.sqrt(p.q) }, { label: 'Lowest frequency that fits', unit: 'Hz', dp: 3, when: p => p.end !== 'on' && p.q === 1, f: (s, p) => fits(p) },
    ],
    graphs: [{ label: 'At the marker', draw(g, s, p, run) { const tr = run.trace || [], t = run.t, w = 8; g.axes([Math.max(0, t - w), Math.max(w, t)], [-20, 20], { yl: 'Height at the marker (cm)', xu: 's' }); g.curve(tr, 'qx'); if (tr.length) g.dot(...tr[tr.length - 1], 'qx'); } }],
    thumb: { p: { src: 'sine', f: 0.75, T: 2 }, t: 14 },
    missions: [
      { id: 'tied', q: 'A pulse runs into an end that is tied down. It comes back…', opts: ['the same way up', 'upside down', 'not at all'], a: 1, set: { src: 'pulse', T: 2, end: 'tied', q: 1 }, wait: 3.4, why: 'The spring pulls up on the fixed point, so by Newton’s third law the fixed point pulls the spring down. The reflection is inverted.' },
      { id: 'free', q: 'Now let the far end slide freely. The pulse comes back…', opts: ['the same way up', 'upside down', 'not at all'], a: 0, set: { src: 'pulse', T: 2, end: 'free', q: 1 }, wait: 3.4, why: 'Nothing holds the ring down, so it overshoots to twice the height of the pulse and launches a new pulse the same way up.' },
      { id: 'tens', q: 'Pull the spring four times as tight. Waves travel…', opts: ['at the same speed', 'twice as fast', 'four times as fast'], a: 1, seq: [{ src: 'pulse', T: 2, end: 'tied', q: 1 }, { T: 8 }], wait: 1.5, why: '$v=\\sqrt{F_T/(m/\\ell)}$. Only the spring decides the speed. Shaking harder or faster changes the amplitude or wavelength, never how fast the wave moves.' },
      { id: 'three', q: 'Tie the end down, use the motor, and find the frequency that makes three big loops.', hint: 'Three loops means $\\lambda=\\tfrac23L$. Then $f=v/\\lambda$.', check: (s, p, r) => p.src === 'sine' && p.end === 'tied' && p.q === 1 && Math.abs(p.f / (3 * fits(p)) - 1) < 0.025 && r.ghost.length > 20 && Math.max(...r.ghost.flat().map(Math.abs)) > 0.1, why: 'At $f_3=3v/2L$ every reflection arrives in step with the motor and the wave builds up. Between these frequencies the reflections mostly cancel.' },
      { id: 'heavy', q: 'A pulse reaches a much heavier spring joined on halfway along. What happens at the joint?', opts: ['All of it passes through', 'All of it reflects', 'Part passes through and part reflects upside down'], a: 2, set: { src: 'pulse', T: 4, end: 'on', q: 9 }, wait: 1.5, why: 'The heavy half acts partly like a tied end. The pulse that gets through is slower and narrower, but every point still takes the same time to go up and down: frequency never changes at a boundary.' },
    ],
  });

  // ================= Air in a pipe =================
  const VS = 343, DL = 0.013;
  /** Air displacement along the pipe for a small steady push at the left end: [in phase, a quarter cycle behind]. */
  function pipeWave(p, x) {
    const k = 2 * Math.PI * p.f / VS, L = p.L, cs = (a, b) => [Math.cos(a) * Math.cosh(b), -Math.sin(a) * Math.sinh(b)], sn = (a, b) => [Math.sin(a) * Math.cosh(b), Math.cos(a) * Math.sinh(b)];
    const a = k * (L - x), top = p.end === 'open' ? cs(a, -a * DL) : sn(a, -a * DL), bot = p.end === 'open' ? sn(k * L, -k * L * DL) : cs(k * L, -k * L * DL), m = bot[0] ** 2 + bot[1] ** 2, g = k * L * DL;
    return [(top[0] * bot[0] + top[1] * bot[1]) / m * g, (top[1] * bot[0] - top[0] * bot[1]) / m * g];
  }
  const loud = (p, f = p.f) => { const k = 2 * Math.PI * f / VS * p.L, b = k * DL, [r, i] = p.end === 'open' ? [Math.sin(k) * Math.cosh(b), Math.cos(k) * Math.sinh(b)] : [Math.cos(k) * Math.cosh(b), Math.sin(k) * Math.sinh(b)]; return Math.min(1, k * DL / Math.hypot(r, i)); };
  const base = p => VS / ((p.end === 'open' ? 2 : 4) * p.L);
  FB.addLab({
    id: 'sound', title: 'Notes in a pipe', topics: ['w6', 'w2'],
    blurb: 'A small speaker drives the air in a pipe. Drag along the graph to hunt for the frequencies where the pipe answers back.',
    ratio: 2.4, ratioPhone: 1.35, auto: true, keep: false,
    controls: [
      { k: 'end', label: 'Far end', options: [['open', 'Open'], ['closed', 'Closed']], v: 'open', live: true }, { k: 'L', label: 'Length of the pipe', unit: 'm', min: 0.3, max: 1.5, by: 0.01, v: 1, live: true }, { k: 'f', label: 'Speaker frequency', unit: 'Hz', min: 40, max: 900, by: 1, v: 172, live: true },
    ],
    setup: () => ({ ph: 0 }), step(s, p, dt) { s.ph += dt * (0.55 + p.f / 900); },
    draw(pl, s, p, run) {
      const x0 = pl.w * 0.13, k = pl.w * 0.8 / 1.5, x1 = x0 + p.L * k, py = pl.h * 0.7, R = pl.h * 0.17, cy = pl.h * 0.27, A = pl.h * 0.17, a = 2 * Math.PI * s.ph, g = FB.rng(9);
      const at = x => { const [c, q] = pipeWave(p, x); return c * Math.sin(a) + q * Math.cos(a); }, env = x => Math.hypot(...pipeWave(p, x));
      const M = 90, top = [], bot = [], now = []; for (let i = 0; i <= M; i++) { const x = p.L * i / M, X = x0 + x * k, e = Math.min(1.15, env(x)); top.push([X, cy - e * A]); bot.push([X, cy + e * A]); now.push([X, cy - FB.clamp(at(x), -1.15, 1.15) * A]); }
      pl.path([...top, ...bot.slice().reverse()], null, 0, { close: true, fill: 'rgba(91,157,255,.16)' }); pl.line(x0, cy, x1, cy, C.faint, 1); pl.path(now, C.x, 3);
      const n = Math.round(p.L * 330); for (let i = 0; i < n; i++) { const x = g.next() * p.L, y = (g.next() * 2 - 1) * (R - 7), X = x0 + x * k + FB.clamp(at(x), -1.2, 1.2) * Math.min(24, pl.w * 0.026); if (X > x0 - 26 && (p.end === 'open' || X < x1 - 3)) pl.disc(X, py + y, 2.4, { fill: '#c9cbc7', stroke: null }); }
      pl.line(x0, py - R, x1, py - R, C.ink, 4); pl.line(x0, py + R, x1, py + R, C.ink, 4); if (p.end === 'closed') pl.line(x1, py - R, x1, py + R, C.ink, 7);
      const d = 5 * Math.sin(a); pl.path([[x0 - 58, py - 13], [x0 - 44, py - 13], [x0 - 28 + d, py - 30], [x0 - 28 + d, py + 30], [x0 - 44, py + 13], [x0 - 58, py + 13]], C.F, 3, { close: true, fill: '#3a2417' });
      if (!run.thumb) { pl.text('how far the air moves', x0, cy - A - 14 < 12 ? 12 : cy - A - 14, { color: C.dim, halo: true }); if (loud(p) > 0.45) { const lam = VS / p.f; for (let x = p.end === 'open' ? p.L - lam / 4 : p.L; x > 0.02; x -= lam / 2) { pl.line(x0 + x * k, py + R + 6, x0 + x * k, py + R + 14, C.dim, 2); pl.text('still', x0 + x * k, py + R + 24, { align: 'center', color: C.dim }); } } }
    },
    reads: [
      { label: 'Wavelength', unit: 'm', dp: 2, color: 'x', f: (s, p) => VS / p.f }, { label: 'How loudly it answers', unit: '%', dp: 0, f: (s, p) => loud(p) * 100 },
      { label: 'Lowest note of this pipe', unit: 'Hz', dp: 0, f: (s, p) => base(p) }, { label: 'This frequency is', f: (s, p) => FB.fixed(p.f / base(p), 2) + ' times that' },
    ],
    graphs: [{ label: 'Loudness', h: 190, draw(g, s, p) { g.axes([40, 900], [0, 1], { yl: 'How loudly the pipe answers', xl: 'frequency (Hz)', ny: 2, nx: g.w < 500 ? 4 : 8 }); g.curve(f => loud(p, f), 'qx', { n: 900 }); g.dot(p.f, loud(p), 'qx', 7); }, drag(ph, x, y, g, run) { run.p.f = FB.clamp(Math.round(g.at(x, y)[0]), 40, 900); return true; } }],
    thumb: { p: { f: 515, L: 1.2, end: 'open' }, t: 0.62 },
    missions: [
      { id: 'cap', q: 'Close the far end of an open pipe. Its lowest note…', opts: ['drops to half the frequency', 'doubles in frequency', 'stays the same'], a: 0, seq: [{ end: 'open', L: 1, f: 172 }, { end: 'closed', f: 86 }], wait: 2, why: 'Open at both ends, half a wavelength fits. With one end closed the air can’t move there, and only a *quarter* of a wavelength fits. The wave is twice as long, so the note is an octave lower.' },
      { id: 'third', q: 'In a *closed* pipe, find the next frequency after the lowest that makes it loud.', check: (s, p) => p.end === 'closed' && Math.abs(p.f / (3 * base(p)) - 1) < 0.015, why: 'It’s three times the lowest, not twice. A closed pipe only has odd multiples: $f=nv/4L$ with $n=1,3,5,\\dots$' },
      { id: 'short', q: 'Set an open pipe to sound its lowest note at 343 Hz.', check: (s, p) => p.end === 'open' && Math.abs(base(p) / 343 - 1) < 0.011 && Math.abs(p.f - 343) <= 3, why: 'At 343 Hz the wavelength is 1.00 m, and an open pipe holds half of it: 0.50 m.' },
    ],
  });

  // ================= Moving source =================
  const VW = 10, F0 = 4; // slow waves, so you can watch them: 10 m/s and 4 crests a second
  const srcAt = (p, t) => -15 + p.M * VW * t;
  /** Times at which what the listener hears now was sent out. */
  function sent(p, t) {
    const g = te => Math.hypot(p.px - srcAt(p, te), p.py) - VW * (t - te), out = []; let a = 0, ga = g(0); const n = 90;
    for (let i = 1; i <= n; i++) { const b = t * i / n, gb = g(b); if (ga * gb <= 0 && ga !== gb) { let lo = a, hi = b, s = Math.sign(ga); for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (Math.sign(g(m)) === s) lo = m; else hi = m; } out.push((lo + hi) / 2); } a = b; ga = gb; }
    return out;
  }
  const pitch = (p, te) => { const dx = p.px - srcAt(p, te), r = Math.hypot(dx, p.py) || 1e-9; return 1 / Math.abs(1 - p.M * dx / r); };
  FB.addLab({
    id: 'doppler', title: 'Moving sources', topics: ['w5', 'w1'],
    blurb: 'Each ring is one crest, centered on where the source was when it left. Drag the listener anywhere.',
    ratio: 1.9, ratioPhone: 1.25,
    controls: [{ k: 'M', label: 'Speed of the source, as a share of the wave speed', unit: '', min: 0, max: 1.6, by: 0.05, v: 0.5, dp: 2 }],
    extra: { px: 6, py: 3 }, setup: () => ({ y: 0, r: NaN }),
    step(s, p, dt, run) { if (Math.round(run.t / dt) % 6) return; const te = sent(p, run.t + dt); s.y = te.reduce((n, t) => n + Math.sin(2 * Math.PI * F0 * t), 0); s.r = te.length ? pitch(p, te[te.length - 1]) : NaN; },
    over: (s, p, run) => srcAt(p, run.t) > 17 || run.t > 12, span: p => p.M ? Math.min(12, 32 / (p.M * VW)) : 12,
    draw(pl, s, p, run) {
      pl.world(-17, 17, -8.9, 8.9, { pad: [0, 0, 0, 0] }); const t = run.time, c = pl.c;
      for (let i = 0; i * (1 / F0) <= t; i++) { const te = i / F0, r = VW * (t - te); if (r > 40) continue; c.beginPath(); c.arc(pl.X(srcAt(p, te)), pl.Y(0), pl.S(r), 0, 7); c.strokeStyle = C.x; c.globalAlpha = FB.clamp(1.1 - r / 34, 0.2, 0.95); c.lineWidth = 2; c.stroke(); c.globalAlpha = 1; pl.disc(pl.X(srcAt(p, te)), pl.Y(0), 2.5, { fill: C.dim, stroke: null }); }
      const x = srcAt(p, t); if (p.M) pl.arrow(pl.X(x), pl.Y(0), pl.S(p.M * 3.4), 0, C.v, 'v', { w: 4 }); pl.disc(pl.X(x), pl.Y(0), 11, { fill: C.F, w: 3 }); if (run.thumb) return;
      const X = pl.X(p.px), Y = pl.Y(p.py), on = FB.clamp((s.y + 1) / 2, 0, 1); pl.disc(X, Y, 13, { fill: t ? `rgba(91,157,255,${on})` : C.bg, stroke: C.ink, w: 3 }); pl.text('listener', X, Y - 24, { align: 'center', halo: true });
    },
    drag(ph, x, y, pl, run) { const [X, Y] = pl.at(x, y); run.p.px = FB.clamp(X, -15.5, 15.5); run.p.py = FB.clamp(Y, -8, 8); return run.t ? 'reset' : true; },
    reads: [
      { label: 'Pitch heard now', f: (s, p) => isFinite(s.r) ? FB.fixed(s.r, 2) + ' × the source’s' : 'nothing yet' }, { label: 'Crest spacing ahead', color: 'x', f: (s, p) => p.M >= 1 ? 'they pile up' : FB.fixed((1 - p.M) * VW / F0, 2) + ' m' },
      { label: 'Crest spacing behind', color: 'x', f: (s, p) => FB.fixed((1 + p.M) * VW / F0, 2) + ' m' }, { label: 'Crest spacing at rest', color: 'x', f: () => FB.fixed(VW / F0, 2) + ' m' },
    ],
    graphs: [{ label: 'What the listener hears', range: () => [-1.2, 1.2], series: [{ label: 'sound', color: 'qx', f: s => s.y }] }, { label: 'Pitch, compared with the source', range: p => [0, Math.min(5, Math.max(2, p.M < 1 ? 1.15 / (1 - p.M) : 5))], series: [{ label: 'heard', color: 'qf', f: s => isFinite(s.r) ? Math.min(s.r, 5) : NaN }, { label: 'at rest', color: 'ink2', dash: [5, 5], f: () => 1 }] }],
    thumb: { p: { M: 0.6 }, t: 3.1 },
    missions: [
      { id: 'constant', q: 'A siren drives straight toward you at a constant speed. As it gets closer, the pitch you hear…', opts: ['keeps rising', 'is high, and stays the same', 'keeps falling'], a: 1, set: { M: 0.5, px: 12, py: 0.2 }, wait: 4.6, why: 'It gets *louder*, not higher. The pitch depends only on how fast it’s approaching, and that isn’t changing. The pitch drops at the moment it passes you.' },
      { id: 'side', q: 'Now stand well to the side of the road. As the siren passes, the pitch…', opts: ['drops all at once', 'slides down gradually', 'rises, then falls'], a: 1, set: { M: 0.5, px: 0, py: 6 }, wait: 5.4, why: 'Only the part of its velocity along the line between you matters. That part shrinks smoothly to zero and then turns into moving away.' },
      { id: 'boom', q: 'Make the source outrun its own waves.', check: (s, p, r) => p.M > 1 && r.t > 1.2, why: 'The crests can’t get out of the way, so they pile up along a cone. When it sweeps over the listener they all arrive nearly at once: a sonic boom.' },
    ],
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

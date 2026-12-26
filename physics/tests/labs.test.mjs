// Runs the simulations without a screen and compares them with results worked out by formula.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, pageScripts } from './load.mjs';

const FB = load(pageScripts().filter(f => !/katex|views|app\.js/.test(f)));
const g = 9.8, RAD = Math.PI / 180;
const run = (id, p = {}, T = 0) => { const r = new FB.Run(FB.labs[id], p); if (T) r.advance(T); r.fresh = false; return r; };
const near = (a, b, rel = 0.01, what = '') => assert.ok(Math.abs(a - b) <= rel * Math.max(1e-12, Math.abs(b)), `${what} got ${a}, expected ${b}`);
const within = (a, b, tol, what = '') => assert.ok(Math.abs(a - b) <= tol, `${what} got ${a}, expected ${b} ± ${tol}`);
const read = (r, label) => { const d = r.def.reads.find(x => x.label === label); assert.ok(d, 'no readout ' + label); return d.f(r.now, r.pThen, r); };

test('projectile: range and drag', () => {
  for (const [v, a, h] of [[22, 52, 0], [18, 0, 20], [25, 35, 12]]) {
    const r = run('projectile', { v0: v, ang: a, h }, 30), vy = v * Math.sin(a * RAD), t = (vy + Math.sqrt(vy * vy + 2 * g * h)) / g;
    assert.ok(r.done); near(r.s.x, v * Math.cos(a * RAD) * t, 0.005, `range ${v},${a},${h}`);
  }
  assert.ok(run('projectile', { v0: 30, ang: 45, air: 1 }, 30).s.x < run('projectile', { v0: 30, ang: 45 }, 30).s.x);
});

test('velocity graph: position is the area', () => { const r = run('graphs', { pts: [0, 3, 3, 0, -2, -2] }, 11); within(r.s.x, 3 + 6 + 3 - 2 - 4, 1e-6); });

test('ramp: sticks, then slides with the kinetic coefficient', () => {
  assert.equal(run('incline', { ang: 26, us: 0.5, uk: 0.3 }, 1).s.v, 0);
  const r = run('incline', { ang: 40, us: 0.5, uk: 0.3 }, 0.5); near(Math.abs(r.s.v), 0.5 * g * (Math.sin(40 * RAD) - 0.3 * Math.cos(40 * RAD)), 0.01);
});

test('pulley: acceleration with and without a heavy pulley', () => {
  for (const [m1, m2, M] of [[2, 3, 0], [2, 3, 4], [1, 5, 2]]) near(Math.abs(run('pulley', { m1, m2, M }, 0.3).s.v), 0.3 * g * (m2 - m1) / (m1 + m2 + M / 2), 0.01);
  near(Math.abs(run('pulley', { how: 'table', m1: 4, m2: 2, mu: 0.2 }, 0.3).s.v), 0.3 * (2 * g - 0.2 * 4 * g) / 6, 0.01);
  assert.equal(run('pulley', { how: 'table', m1: 4, m2: 2, mu: 0.6 }, 0.3).s.v, 0);
});

test('terminal speed: linear and quadratic drag', () => {
  near(run('terminal', { m: 2, b: 4 }, 0.5).s.v, 2 * g / 4 * (1 - Math.exp(-4 * 0.5 / 2)), 0.01);
  near(run('terminal', { law: 'quad', m: 2, c: 0.8 }, 0.7).s.v, Math.sqrt(2 * g / 0.8) * Math.tanh(0.7 * Math.sqrt(0.8 * g / 2)), 0.01);
});

test('track: energy is conserved, and friction accounts for the rest', () => {
  for (const mu of [0, 0.12]) {
    const r = run('track', { mu }, 12), E = x => 2 * g * x.y + x.v ** 2 + x.Eth, E0 = E(r.hist[0].s);
    for (const h of r.hist) near(E(h.s), E0, 0.01, `mu ${mu} t ${h.t}`);
  }
});

test('landscape: energy is conserved in every well', () => {
  for (const kind of ['spring', 'double', 'molecule']) {
    const r = run('landscape', { kind }, 6), e = r.def.reads.find(x => /Total/.test(x.label)), k = r.def.reads.find(x => /Kinetic/.test(x.label)), u = r.def.reads.find(x => /Potential/.test(x.label));
    const E0 = u.f(r.hist[0].s, r.p, r) + k.f(r.hist[0].s, r.p, r);
    for (const h of r.hist) within(u.f(h.s, r.p, r) + k.f(h.s, r.p, r), E0, 0.02 * Math.abs(E0) + 0.02, kind); assert.ok(e);
  }
});

test('collisions: momentum always, energy by the coefficient of restitution', () => {
  for (const [m1, m2, v1, v2, e] of [[2, 2, 2, 0, 1], [6, 0.5, 2, -1, 1], [3, 1, 3, 1, 0], [2, 4, 2, -2, 0.5]]) {
    const { s } = run('collision', { m1, m2, v1, v2, e }, 3); assert.ok(s.hit); near(m1 * s.v1 + m2 * s.v2, m1 * v1 + m2 * v2, 1e-6); near(s.v2 - s.v1, e * (v1 - v2), 1e-6);
  }
});

test('balance, race, turntable', () => {
  assert.ok(Math.abs(run('balance', { m1: 3, m2: 6, x1: 0.6, x2: 2.7, piv: 2 }, 1).s.a) < 1e-9);
  const r = run('race', { ang: 18 }, 8), v = c => Math.sqrt(2 * g * r.s.d[0] * Math.sin(18 * RAD) / (1 + c)); [0, 0.4, 0.5, 1].forEach((c, i) => near(r.hist.at(-1).s.v[i], v(c), 0.01, 'racer ' + i));
  const t = run('turntable', {}, 0.5), I = 0.8 + 2 * 3 * 0.7 ** 2; near(t.s.L, I * 1.5, 1e-9); t.p.r = 0.2; t.advance(1); near(t.s.w, I * 1.5 / (0.8 + 2 * 3 * 0.04), 1e-6);
});

test('orbits: energy and angular momentum hold; circular period follows Kepler', () => {
  const mu = 6.674e-11 * 5.972e24 / 1e9, r = run('orbit', { r0: 15000, v0: 4.4 }, 14), E = s => (s.vx ** 2 + s.vy ** 2) / 2 - mu / Math.hypot(s.x, s.y), L = s => s.x * s.vy - s.y * s.vx;
  for (const h of r.hist) { near(E(h.s), E(r.hist[0].s), 0.003, 'E'); near(L(h.s), L(r.hist[0].s), 0.001, 'L'); }
});

test('oscillators: spring, pendulum, rod', () => {
  near(run('oscillator', {}, 6).s.T, 2 * Math.PI * Math.sqrt(2 / 40), 0.005); near(run('oscillator', { kind: 'pendulum', L: 1, deg: 4 }, 8).s.T, 2 * Math.PI * Math.sqrt(1 / g), 0.005);
  near(run('oscillator', { kind: 'rod', L: 1.2, d: 0.5, deg: 4 }, 8).s.T, 2 * Math.PI * Math.sqrt((1.2 ** 2 / 12 + 0.36) / (g * 0.6)), 0.006);
  near(run('oscillator', { kind: 'pendulum', L: 1, deg: 80 }, 12).s.T, 2 * Math.PI * Math.sqrt(1 / g) * 1.1375, 0.006); // complete elliptic integral at 80 degrees
});

test('fluids: floating fraction', () => { const r = run('float', { rb: 600, rf: 1000, y0: -0.2 }, 30); assert.ok(Math.abs(r.s.v) < 0.02); assert.match(String(r.def.reads.map(d => d.f(r.s, r.p, r)).join()), /60/); });

test('electric field: potential energy turns into kinetic energy', () => {
  const r = run('field', { set: 'dipole', px: 0, py: 1.4, tq: 1 }, 1), V = s => FB.potentialAt(r.p.qs, s.x, s.y), K = s => (s.vx ** 2 + s.vy ** 2) / 2, k = (V(r.hist[0].s) - V(r.s)) / K(r.s);
  for (const h of r.hist.slice(10)) near((V(r.hist[0].s) - V(h.s)) / K(h.s), k, 0.02);
});

test('resistor network against series and parallel rules, and Kirchhoff', () => {
  const r = run('circuit', { e: 12, R1: 4, R2: 12, R3: 6 }); near(+read(r, 'Current from the battery'), 1.5, 1e-5); near(+read(r, 'Equivalent resistance'), 8, 1e-5);
  const n = FB.network(3, [{ a: 0, b: 1, emf: 9, r: 1 }, { a: 1, b: 2, R: 3 }, { a: 2, b: 0, R: 5 }, { a: 0, b: 2, emf: 6, r: 2 }]); // solved by hand below
  // Node 2 (voltage V): (9 - V)/4 + (6 - V)/2 = V/5
  near(n.V[2], (9 / 4 + 3) / (1 / 4 + 1 / 2 + 1 / 5), 1e-5);
});

test('RC, LR and LC circuits', () => {
  near(run('transient', { kind: 'rc', e: 9, R: 5, C: 200 }, 1.61).s.a, 9 * (1 - Math.exp(-1.61)), 0.01);
  near(run('transient', { kind: 'lr', e: 9, RL: 5, Lh: 5 }, 1).s.b, 9 / 5 * (1 - Math.exp(-1)), 0.01);
  const r = run('transient', { kind: 'lc', Lh: 5, CL: 40 }, 3), E = s => 40e-3 * s.a ** 2 / 2 + 5 * (s.b ** 2) / 2; assert.ok(isFinite(E(r.s))); // period checked next
  const z = []; for (let i = 1; i < r.hist.length; i++) if (r.hist[i - 1].s.a > 0 && r.hist[i].s.a <= 0) z.push(r.hist[i].t); if (z.length > 1) near(z[1] - z[0], 2 * Math.PI * Math.sqrt(5 * 40e-3), 0.05, 'LC period');
});

test('charged particle: constant speed, right radius', () => {
  const r = run('particle', { v: 2, B: 20 }, 3), v0 = Math.hypot(r.hist[0].s.vx, r.hist[0].s.vy); for (const h of r.hist) near(Math.hypot(h.s.vx, h.s.vy), v0, 1e-6);
  const xs = r.hist.map(h => h.s), R = 1.673e-27 * 2e5 / (1.602e-19 * 0.02) * 100; // cm
  const [a, b, c] = [xs[0], xs[Math.floor(xs.length / 3)], xs[Math.floor(2 * xs.length / 3)]], d = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), A = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
  near(d(a, b) * d(b, c) * d(c, a) / (4 * A), R, 0.02, 'radius');
  assert.match(FB.labs.particle.reads.find(x => x.label === 'Magnetic force').f(run('particle', { kind: 'h' }).s, { kind: 'h', B: 20 }), /^\d/);
});

test('rod on rails approaches its terminal speed', () => { const r = run('rails', { F: 1, B: -1, L: 0.5, R: 1, m: 0.2 }, 2); near(r.s.v, 1 * 1 / (1 * 0.25) * (1 - Math.exp(-0.25 * r.t / 0.2)), 0.02); });

test('gas: first law, isotherm and adiabat', () => {
  const e = (lock, x) => { const r = run('gas', { lock, V0: 4, P0: 150, ...x }, 8); near(1.5 * (r.s.P * r.s.V - 600), r.s.Q + r.s.W, 0.02, lock); return r.s; };
  const T = e('T', { toV: 8 }); near(T.P * T.V, 600, 0.01); near(T.W, -600 * Math.log(2), 0.02);
  const Q = e('Q', { toV: 7 }); near(Q.P * Q.V ** (5 / 3), 150 * 4 ** (5 / 3), 0.02); within(Q.Q, 0, 3);
  const P = e('P', { toV: 6 }); near(P.W, -300, 0.02); near(P.Q, 750, 0.02); e('V', { toP: 250 });
});

test('heat flow ends at the mixing temperature, and entropy only grows', () => {
  const r = run('heat', { c1: 'cu', m1: 1, Ta: 95, c2: 'al', m2: 1, Tb: 10, Lr: 4, Ar: 12 }, 3500), Tf = (385 * 95 + 900 * 10) / 1285; within(r.s.T1, Tf, 1.5); within(r.s.T2, Tf, 1.5); let S = 0; for (const h of r.hist) { assert.ok(h.s.S1 + h.s.S2 >= S - 1e-9); S = h.s.S1 + h.s.S2; }
});

test('lens, slits and film formulas', () => {
  const { si, M } = FB.lensImage({ kind: 'cl', so: 35, f: 15 }); near(si, 26.25, 1e-9); near(M, -0.75, 1e-9); assert.ok(FB.lensImage({ kind: 'dl', so: 30, f: 15 }).si < 0);
  const p = { kind: 'two', d: 0.2, a: 0.04, L: 2 }; assert.ok(FB.brightness(p, 3, 600) < 1e-4); assert.ok(FB.brightness(p, 6, 600) > 0.85); assert.ok(FB.brightness({ kind: 'one', a: 0.1, L: 2 }, 12, 600) < 1e-4);
  assert.ok(FB.filmReflect({ nf: 1.33, nb: 1, t: 600 / 4 / 1.33 }, 600) > 0.9999); assert.ok(FB.filmReflect({ nf: 1.38, nb: 1.52, t: 550 / 4 / 1.38 }, 550) < 1e-6);
});

test('string: speed, and how each end reflects', () => {
  const peak = r => { let i = 0; r.s.u.forEach((v, k) => { if (Math.abs(v) > Math.abs(r.s.u[i])) i = k; }); return [i * 4 / 240, r.s.u[i]]; };
  const a = run('string', { T: 2 }, 0.9), x1 = peak(a)[0]; a.advance(0.8); near((peak(a)[0] - x1) / 0.8, 2, 0.02, 'speed');
  assert.ok(peak(run('string', { T: 2, end: 'tied' }, 3.2))[1] < -0.05); assert.ok(peak(run('string', { T: 2, end: 'free' }, 3.2))[1] > 0.05); assert.ok(Math.abs(peak(run('string', { T: 2, end: 'on' }, 3.6))[1]) < 0.01);
});

test('pipes: resonances of open and closed pipes', () => {
  const best = p => { let b = 40; const f = FB.labs.sound.reads[1].f; for (let x = 40; x < 300; x++) if (f(0, { ...p, f: x }) > f(0, { ...p, f: b })) b = x; return b; }; const top = best({ end: 'open', L: 1 });
  within([172, 172 * 1].includes(top) ? 172 : top, 171.5, 2); within(best({ end: 'closed', L: 1.2 }) % 143, 71.5, 2);
});

test('moving source: pitch ahead and behind', () => { near(run('doppler', { M: 0.5, px: 12, py: 0.01 }, 3).s.r, 2, 0.01); near(run('doppler', { M: 0.5, px: -15, py: 0.01 }, 3).s.r, 1 / 1.5, 0.02); });

test('modern physics', () => {
  near(FB.atomLight(1, 3, 2), 656, 0.002); near(FB.atomLight(1, 2, 1), 121.6, 0.002);
  const n = Array.from({ length: 12 }, () => run('decay', { hl: 1, n0: 1600 }, 3).s.n).reduce((a, b) => a + b) / 12; within(n, 200, 25, 'left after three half-lives');
});

test('impulse: the area under the force curve is the change in momentum', () => {
  for (const e of [0, 1]) for (const T of [0.04, 0.3, 0.6]) { const r = run('impulse', { m: 3, v0: 4, T, e }, 2); within(r.s.v, e ? -4 : 0, 0.03, `T ${T}`); let J = 0; for (let i = 1; i < r.hist.length; i++) J += r.hist[i].s.F * (r.hist[i].t - r.hist[i - 1].t); within(-J, 12 * (1 + e), 0.5, 'area'); }
});

test('reference frames agree with adding velocities', () => {
  const b = run('relative', { kind: 'boat', u: 4, hd: -30, V: 2 }, 30); within(b.s.X + b.s.x, 0, 0.1); near(b.t, 40 / (4 * Math.cos(30 * RAD)), 0.01);
  const d = run('relative', { kind: 'drop', V: 4 }, 2); near(d.t, Math.sqrt(2 * 2.2 / g), 0.01); near(d.s.X, 4 * d.t, 0.01);
});

test('charging: induction leaves the opposite sign, and joined balls share a potential', () => {
  const r = run('charging', { px: -1.6, py: 0, ground: 1 }, 3); assert.ok(r.s.Q < -3); r.p.ground = 0; r.touch(); r.p.px = -4; r.advance(2); assert.ok(r.s.Q < -3);
  const s = run('charging', { kind: 'two', R2: 2, wire: 1 }, 6).s; within(s.A, 2, 0.02); within(s.B, 4, 0.02);
});

test('polarizers, Compton shift, nuclear energies', () => {
  within(read(run('polar', { th: 90 }), 'Gets through them all'), 0, 1e-6); within(read(run('polar', { th: 90, mid: 45 }), 'Gets through them all'), 12.5, 1e-6);
  const c = run('compton', { l: 6, th: 90 }); near(read(c, 'Shift'), 2.426, 0.001); near(read(c, 'Given to the electron'), 1239.84 / 6 - 1239.84 / 8.426, 0.001);
  for (const [rx, Q] of [['fusion', 17.59], ['fission', 173.3], ['alpha', 4.87]]) near(read(run('nuclei', { rx }), 'Energy released'), Q, 0.003, rx);
});

// One way to finish every hands-on challenge.
const DO = {
  'vectors.zero': [{ ax: 3, ay: 1, bx: -3, by: -1 }], 'vectors.right': [{ ax: 3, ay: 0, bx: 0, by: 4 }], 'relative.still': [{ V: 3, u: -3 }, 2], 'relative.across': [{ kind: 'boat', V: 2, u: 4, hd: -30 }, 30], 'impulse.limit': [{ m: 3, v0: 4, T: 0.42 }, 3],
  'charging.neg': null, 'polar.dim': [{ mid: 'none', th: 45 }, 0.1], 'compton.quarter': [{ th: 90 }, 0.5], 'nuclei.peak': [{ A: 62 }],
  'projectile.hit': [{ v0: 25, ang: 35 }, 9], 'projectile.air': [{ v0: 40, air: 1, ang: 40 }, 9], 'graphs.twenty': [{ pts: [2, 2, 2, 2, 2, 2] }, 11], 'graphs.slow': [{ pts: [-3, 0, 0, 0, 0, 0] }, 1], 'graphs.match': null,
  'incline.hold': [{ ang: 45, F: 14.5 }, 1], 'incline.steady': null, 'pulley.half': [{ m1: 1, m2: 3 }], 'pulley.stuck': [{ how: 'table', m1: 4, m2: 2, mu: 0.5 }], 'terminal.tau': null, 'track.barely': null, 'track.stop': null,
  'landscape.cross': [{ kind: 'double', x0: -2.75, E: null }, 6], 'landscape.eq': null, 'landscape.free': null, 'collision.dead': [{ m1: 2, m2: 2, v1: 2, v2: -2, e: 0 }, 3], 'collision.half': [{ m1: 2, m2: 2, v1: 2, v2: 0, e: 0 }, 3],
  'balance.even': [{ x1: 0.5, x2: 3, piv: 2 }, 0.6], 'balance.pivot': null, 'turntable.triple': null, 'orbit.circle': [{ r0: 20000, v0: 4.45 }, 20], 'orbit.escape': [{ r0: 15000, v0: 7.3 }, 200], 'oscillator.two': [{ kind: 'pendulum', L: 0.99, deg: 10 }, 5], 'oscillator.rod': [{ kind: 'rod', L: 1, d: 0.29, deg: 10 }, 5],
  'pipe.even': null, 'float.hang': [{ rb: 1260, rf: 1260, y0: -0.8 }, 2], 'field.null': [{ qs: [{ x: -1.5, y: 0, q: 4 }, { x: 1.5, y: 0, q: 1 }], px: 0.5, py: 0 }], 'gauss.grow': [{ kind: 'ball', n: 2 }], 'capacitor.slab': [{ batt: 0, x: 100 }], 'capacitor.big': [{ d: 1, A: 300, x: 100, kappa: 6 }],
  'circuit.match': [{ how: 'series', r: 2, R1: 1, R2: 1, R3: 1 }], 'circuit.zero': null, 'transient.dis': null, 'particle.select': null, 'loop.hand': null, 'loop.ccw': null, 'wires.null': [{ I1: 9, I2: 3, px: 1.5, py: 0 }], 'gas.cycle': null, 'heat.even': [{ c1: 'cu', Ta: 100, m1: 2, c2: 'al', Tb: 0, m2: 0.86 }],
  'lens.same': [{ so: 30, f: 15 }], 'lens.mag': [{ so: 10, f: 15 }], 'refraction.tir': [{ n1: 1.5, n2: 1, th: 42 }], 'slits.dark': [{ u: 9 / 25 }], 'film.coat': [{ nf: 1.38, nb: 1.52, nm: 550, t: 100 }], 'film.soap': [{ nf: 1.33, nb: 1, nm: 600, t: 113 }],
  'string.three': [{ src: 'sine', T: 2, f: 0.75 }, 14], 'sound.third': [{ end: 'closed', L: 1, f: 257 }], 'sound.short': [{ end: 'open', L: 0.5, f: 343 }], 'doppler.boom': [{ M: 1.3 }, 1.5], 'photo.stop': [{ V: 0.8 }], 'atom.red': null, 'blackbody.sun': [{ T: 5800 }],
};
const BY_HAND = {
  'charging.neg': () => { const r = run('charging', { px: -1.6, py: 0, ground: 1 }, 3); r.p.ground = 0; r.touch(); r.advance(0.1); r.p.px = -4; r.touch(); r.advance(0.2); return r; },
  'graphs.match': () => run('graphs', { target: 'b', pts: [3, 3, 0, -3, -3, 0] }),
  'incline.steady': () => { const r = run('incline', { ang: 40 }, 0.3); r.p.ang = 17; r.advance(0.02); return r; },
  'terminal.tau': () => { const r = run('terminal', {}, 1.5); r.view = r.hist.findIndex(h => h.t >= 0.495); return r; },
  'track.barely': () => { for (let y = 5.4; y < 7; y += 0.02) { const r = run('track', { ys: [7, 4, 1, 3, y, 3, 1] }, 20); if (FB.labs.track.missions.find(m => m.id === 'barely').check(r.s, r.p, r)) return r; } return null; },
  'track.stop': () => { for (let mu = 0.05; mu < 0.3; mu += 0.01) { const r = run('track', { mu }, 60); if (r.s.rest && r.s.x > 12 && r.s.x < 20) return r; } for (let mu = 0.02; mu < 0.3; mu += 0.01) { const r = run('track', { mu, ys: [7, 4.2, 1, 1, 1, 1, 1] }, 60); if (r.s.rest && r.s.x > 12 && r.s.x < 20) return r; } return null; },
  'landscape.eq': () => run('landscape', { kind: 'spring', x0: 0, E: null }, 0.1),
  'landscape.free': () => { for (let x0 = 0.9; x0 < 1.6; x0 += 0.01) for (const E of [null, 1, 3]) { const r = run('landscape', { kind: 'molecule', x0, E }, 12); if (r.s.gone) return r; } return null; },
  'balance.pivot': () => { const [m1, m2, mp, x1, x2] = [4, 6, 10, 1.5, 3.6]; return run('balance', { m1, m2, mp, x1, x2, piv: (m1 * x1 + m2 * x2 + mp * 2) / 20 }, 0.6); },
  'turntable.triple': () => { const r = run('turntable', { r: 0.8, m: 5 }, 0.3); r.p.r = 0.1; r.advance(1.2); return r; },
  'pipe.even': () => { for (let d2 = 6; d2 <= 12; d2 += 0.1) { const r = run('pipe', { h: 0.2, v1: 2.2, d1: 6, d2 }); if (FB.labs.pipe.missions.find(m => m.id === 'even').check(r.s, r.p, r)) return r; } return null; },
  'circuit.zero': () => { for (let e = 0; e <= 12; e += 0.5) for (let e2 = 0.5; e2 <= 12; e2 += 0.5) for (const R1 of [4, 8]) for (const R3 of [4, 8]) { const r = run('circuit', { how: 'loops', e, e2, R1, R3 }); if (FB.labs.circuit.missions.find(m => m.id === 'zero').check(r.s, r.p, r)) return r; } return null; },
  'transient.dis': () => { const r = run('transient', { kind: 'rc' }, 4); r.p.on = 0; r.advance(3.5); return r; },
  'particle.select': () => { for (const s of [1, -1]) { const r = run('particle', { v: 2, B: 20, E: s * 4 }, 12); if (FB.labs.particle.missions.find(m => m.id === 'select').check(r.s, r.p, r)) return r; } return null; },
  'loop.hand': () => { for (const v of [30, 60, 120]) { const r = run('loop', { how: 'hand', tx: -16, N: 100, B: 0.5 }); for (let i = 0; i < 60; i++) { r.p.tx += v / 30; r.advance(1 / 30); if (FB.labs.loop.missions.find(m => m.id === 'hand').check(r.s, r.p, r)) return r; } } return null; },
  'loop.ccw': () => { for (const B of [0.4, -0.4]) { const r = run('loop', { B }); for (let i = 0; i < 80; i++) { r.advance(1 / 30); if (FB.labs.loop.missions.find(m => m.id === 'ccw').check(r.s, r.p, r)) return r; } } return null; },
  'gas.cycle': () => { const r = run('gas', { lock: 'free' }, 0.1); for (const [V, P] of [[4, 300], [8, 300], [8, 150], [4, 150]]) { r.p.V = V; r.p.P = P; r.advance(4); } return r; },
  'atom.red': () => { const r = run('atom', { n: 3 }, 0.1); r.p.n = 2; r.advance(0.1); return r; },
};
test('every hands-on challenge can be finished', () => {
  const failed = [];
  for (const l of Object.values(FB.labs)) for (const m of (l.missions || []).filter(m => m.check)) {
    const key = l.id + '.' + m.id; assert.ok(key in DO, 'no solution listed for ' + key);
    if (DO[key]) { // look after every frame, as the page does
      const [p, T = 0] = DO[key], r = run(l.id, p); let ok = m.check(r.now, r.p, r);
      for (let i = 0; !ok && i < T * 60 && !r.done; i++) { r.advance(1 / 60 * (l.speed || 1)); ok = m.check(r.now, r.p, r); }
      if (!ok) failed.push(key);
    } else { const r = BY_HAND[key](); if (!r || !m.check(r.now, r.p, r)) failed.push(key); }
  }
  assert.deepEqual(failed, []);
});

test('challenge text: answers point at a choice, and all math parses', () => {
  const math = s => { for (const m of String(s).matchAll(/\$([^$]+)\$/g)) globalThis.katex.renderToString(m[1], { throwOnError: true }); };
  for (const l of Object.values(FB.labs)) {
    assert.ok(l.topics.length && l.blurb && l.title, l.id); assert.ok((l.missions || []).length >= 3, l.id + ' has too few challenges');
    for (const m of l.missions) { math(m.q); math(m.why); math(m.hint); if (m.opts) { assert.ok(m.a >= 0 && m.a < m.opts.length, l.id + '.' + m.id); m.opts.forEach(math); } else assert.equal(typeof m.check, 'function'); }
  }
});

test('nothing in any lab becomes infinite or undefined', () => {
  for (const l of Object.values(FB.labs)) { const r = run(l.id, {}, l.step ? 2 : 0); for (const d of l.reads || []) { if (d.when && !d.when(r.p)) continue; const v = d.f(r.now, r.pThen, r); assert.ok(typeof v === 'string' ? !/NaN|undefined/.test(v) : v == null || !Number.isNaN(v), `${l.id}: ${d.label} = ${v}`); } }
});

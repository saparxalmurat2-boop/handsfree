// The trainers accept their own reference answers and reject the usual mistakes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, pageScripts } from './load.mjs';
const FB = load(pageScripts().filter(f => !/katex|views|app\.js/.test(f))), { checkFbd, linData, fitLine, through, FORCES } = FB.gymCheck;
const each = fn => { for (const l of ['en', 'uz']) FB.withLang(l, () => fn(l)); };

test('every free-body answer passes its own check, and spoiled ones fail', () => each(() => {
  for (const g of FB.gyms.fbd) {
    const good = () => Object.fromEntries(g.want.map(([f, dir, len]) => [f, { dir, len }]));
    const res = checkFbd(g, good()); assert.ok(res.every(x => x.ok), g.id + ': ' + res.filter(x => !x.ok).map(x => x.text));
    for (const [f] of g.want) { const a = good(); delete a[f]; assert.ok(checkFbd(g, a).some(x => !x.ok), g.id + ' without ' + f); const b = good(); b[f].dir += 180; assert.ok(checkFbd(g, b).some(x => !x.ok), g.id + ' reversed ' + f); }
    for (const f in g.not) { assert.ok(FORCES[f], f); assert.ok(!g.want.some(w => w[0] === f)); assert.ok(checkFbd(g, { ...good(), [f]: { dir: 45, len: 80 } }).some(x => !x.ok), g.id + ' with ' + f); }
    for (const [, dir, len] of g.want) assert.ok(dir % 5 === 0 && len >= 30 && len <= 170, g.id);
  }
}));

test('linearized data are straight on the right axes and curved on plain ones', () => {
  for (const g of FB.gyms.linearize) for (let seed = 1; seed <= 40; seed++) {
    const d = linData({ ...g, noise: 0 }, seed), r2 = (a, b) => { const q = through(d.p ? g.xs.map(x => [x, g.rel(x, d.p)]) : [], a, b), f = fitLine(q), my = q.reduce((s, p) => s + p[1], 0) / q.length; return 1 - q.reduce((s, p) => s + (p[1] - f.m * p[0] - f.c) ** 2, 0) / q.reduce((s, p) => s + (p[1] - my) ** 2, 0); };
    assert.ok(isFinite(d.truth) && d.truth > 0, g.id);
    for (const [a, b] of g.ok) assert.ok(r2(a, b) > 1 - 1e-9, `${g.id} ${a} ${b} ${r2(a, b)}`);
    if (!g.ok.some(([a, b]) => a === 'x' && b === 'x')) assert.ok(r2('x', 'x') < 0.9999, g.id);
  }
});

// The number each worked solution gets from the slope or intercept, noise included.
const MU0 = 4e-7 * Math.PI, P = Math.PI, FROM = {
  pendulum: m => 4 * P * P / m, fall: m => 2 * m, spring: m => 4 * P * P / m, force: m => m, launch: m => Math.sqrt(9.8 * m / 2), tank: m => m * 1000 / 9.8, drag: m => 9.8 / m / 1000, coulomb: m => Math.sqrt(m / 9e9) * 1e6, wireR: m => P * m * 1e-6 / 8 / 1e-8, battery: m => -m,
  capacitor: m => m * 1e-15 / 8.85e-12 * 1e4, wireB: m => 2 * P * m * 1e-8 / MU0, rc: m => -1 / m, snell: m => m, lens: (m, c) => 1 / c, planck: m => m * 10, halflife: m => -Math.LN2 / m,
};
test('the best-fit line gives the hidden quantity within the accepted error', () => {
  for (const g of FB.gyms.linearize) { let bad = 0; for (let s = 1; s <= 200; s++) { const d = linData(g, s), f = fitLine(through(d.pts, ...g.ok[0])); if (Math.abs(FROM[g.id](f.m, f.c) / d.truth - 1) > 0.055) bad++; } assert.ok(bad <= 6, `${g.id}: ${bad} of 200 noisy sets miss`); }
});

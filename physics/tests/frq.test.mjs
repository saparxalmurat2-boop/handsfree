// Free-response questions: one of each kind per course, and rubrics that add up to the official points.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, pageScripts } from './load.mjs';
const FB = load(pageScripts().filter(f => !/katex\.|views|app\.js/.test(f)));
test('every course has all four kinds, worth the official points, in both languages', () => {
  for (const lang of ['en', 'uz']) FB.withLang(lang, () => {
    for (const c of FB.courseOrder) { const l = FB.frqList(c); assert.deepEqual([...l.map(q => q.type)], ['MR', 'TBR', 'LAB', 'QQT'], c); for (const q of l) {
      assert.equal(q.parts.reduce((s, p) => s + p.rub.length, 0), q.pts, q.id); assert.ok(q.topics.every(k => FB.unitOf(c, k)), q.id + ' topics');
      for (const p of q.parts) { for (const s of [p.q, p.sol, ...p.rub]) { assert.equal(typeof s, 'string', q.id); assert.ok(!/undefined|NaN/.test(s), q.id + s); } assert.ok(p.rub.every(Boolean), q.id); if (p.pic) assert.match(p.pic(), /^<svg/); }
    } }
  });
});

// Saving, combining two devices, erasing, and the model of what you know.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, pageScripts } from './load.mjs';
const FB = load(pageScripts().filter(f => !/views|app\.js|katex/.test(f))), S = FB.store, L = FB.learn;
const state = f => { const s = S.blank(); f(s); return s; };
const plain = x => JSON.parse(JSON.stringify(x));

const A = state(s => { s.course = { id: 'p1', t: 5 }; s.topics['m1.1'] = { r: 1, n: 3, c: 2, t: 100, h: 5 }; s.days['2026-12-01'] = { a: [5, 3] }; s.lessons.x = { s: { one: 1 }, t: 10 }; s.run = { on: 1 }; });
const B = state(s => { s.course = { id: 'cm', t: 3 }; s.topics['m1.1'] = { r: 0, n: 2, c: 1, t: 90, h: 5 }; s.topics['m1.2'] = { r: 2, n: 1, c: 1, t: 50, h: 5 }; s.days['2026-12-01'] = { a: [4, 3], b: [2, 2] }; s.lessons.x = { s: { two: 2 }, t: 20 }; });
test('merging keeps the newer record, never counts twice, and can be repeated', () => {
  const m = S.merge(A, B);
  assert.equal(m.course.id, 'p1'); assert.equal(m.topics['m1.1'].n, 3); assert.equal(m.topics['m1.2'].n, 1);
  assert.deepEqual(plain(m.days['2026-12-01']), { a: [5, 3], b: [2, 2] }); assert.deepEqual(plain(m.lessons.x), { s: { two: 2, one: 1 }, t: 20 }); assert.ok(m.run);
  assert.deepEqual(plain(S.merge(m, B)), plain(m)); assert.deepEqual(plain(S.merge(m, m)), plain(m));
  const n = S.merge(B, A); assert.deepEqual([n.topics, n.days, n.course].map(plain), [m.topics, m.days, m.course].map(plain));
});
test('erasing on one device also erases older progress that comes from another', () => {
  const wiped = state(s => { s.wiped = 95; });
  const m = S.merge(wiped, A), n = S.merge(A, wiped);
  for (const x of [m, n]) { assert.deepEqual(Object.keys(x.topics), ['m1.1']); assert.deepEqual(plain(x.days), {}); assert.deepEqual(plain(x.lessons), {}); assert.equal(x.wiped, 95); }
});
test('the copy that travels leaves out exams in progress and sketches and stays under the limit', () => {
  const big = state(s => { s.run = { x: 1 }; s.frq.q = { sk: [[1]], ans: ['hi'], t: 1 }; for (let i = 0; i < 9000; i++) s.items['question-' + i] = { n: 1, c: 1, t: i, due: i, ivl: 1 }; });
  const p = FB.portable(big); assert.equal(p.run, null); assert.ok(!('sk' in p.frq.q)); assert.ok(JSON.stringify(p).length < 240 * 1024); assert.ok(p.items['question-8999']);
  assert.ok(big.frq.q.sk);
});
test('right answers raise a rating, wrong ones lower it, and it fades with time', () => {
  S.adopt(S.blank()); const k = 'm1.3', q = { id: 'zz', topics: [k], d: 3, kind: 'num' };
  const r0 = L.rating(k); L.answer(q, { ok: true }); const r1 = L.rating(k); assert.ok(r1 > r0); L.answer(q, { ok: false }); assert.ok(L.rating(k) < r1);
  for (let i = 0; i < 12; i++) L.answer(q, { ok: true }); const m = L.mastery(k); assert.ok(m > 0.7 && m <= 1); assert.ok(L.mastery(k, Date.now() + 60 * 864e5) < m);
  assert.equal(L.streak(), 1); assert.equal(L.dayTotals()[0], 14);
});
test('missed questions come back, and the next question always fits the course', () => {
  S.adopt(S.blank());
  for (const c of FB.courseOrder) { const recent = []; for (let i = 0; i < 40; i++) { const n = L.next(c, { recent }); assert.ok(n && L.inCourse(FB.bankById[n.id], c)); recent.push(n.id); L.answer(FB.bankById[n.id], { ok: i % 3 > 0, why: 'x' }); } assert.ok(new Set(recent).size > 34, c); }
  const missed = Object.keys(S.s.items).filter(i => S.s.items[i].due); assert.ok(missed.length > 20); assert.ok(L.due('p1', Date.now() + 3 * 864e5).length > 0);
});

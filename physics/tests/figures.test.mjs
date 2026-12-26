// No drawing shows raw math markup, undefined, NaN or a colour that doesn't exist.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, pageScripts } from './load.mjs';
const FB = load(pageScripts().filter(f => !/katex\.|views|app\.js/.test(f)));
const bad = svg => { const words = svg.replace(/<[^>]*>/g, '\u0001'); return /[\\$]/.test(words) || /undefined|NaN/.test(svg) || /var\(--q(?![xvafp]\))/.test(svg); };
test('figures are clean in both languages', () => {
  const out = [], look = (id, svg) => { if (svg && bad(svg)) out.push(id + ': ' + svg.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').slice(0, 160)); };
  for (const lang of ['en', 'uz']) FB.withLang(lang, () => {
    for (const q of FB.bank) for (let s = 1; s <= 4; s++) look(q.id, FB.quiz.make(q.id, s, 'choice', lang).fig);
    for (const id in FB.lessons) for (const s of FB.lessons[id].sections) for (const b of s.b) { look(id + '/' + s.id, b.fig); look(id + '/' + s.id, b.g); }
    for (const q of FB.frqs()) { look(q.id, q.fig); q.parts.forEach(p => p.pic && look(q.id, p.pic())); }
    for (const g of FB.gyms.fbd) look(g.id, g.fig);
  });
  assert.deepEqual([...new Set(out)], []);
});

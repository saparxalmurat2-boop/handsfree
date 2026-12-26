// The equation library and the word list: valid topics, valid math, no gaps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, pageScripts } from './load.mjs';
const FB = load(pageScripts().filter(f => !/views|app\.js/.test(f)));
test('every equation has a known topic, renders, and is named in both languages', () => {
  for (const e of FB.equations) { assert.ok(FB.topicKeys.includes(e[0]), e[1]); assert.ok(e[2] && e[3], e[1]); assert.equal(!!e[5], !!e[6], e[1]); assert.ok(!/katex-error|color:#cc0000/.test(FB.tex(e[1])), e[1]); }
  for (const c of FB.courseOrder) { const l = FB.eqList(c); assert.ok(l.length > 30, c + l.length); assert.equal(new Set(l.map(e => e.tex)).size, l.length, c); for (const u of FB.courses[c].units) assert.ok(l.some(e => e.unit.n === u.n), `${c} unit ${u.n}`); }
});
test('word list has no repeats inside a group', () => { for (const g in FB.glossary) { const w = FB.glossary[g].map(x => x[0]); assert.equal(new Set(w).size, w.length, g); assert.ok(FB.glossary[g].every(x => x[1])); } });

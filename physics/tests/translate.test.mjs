// Nothing in the Uzbek version may fall back to English by accident.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { load, pageScripts, ROOT } from './load.mjs';
const FB = load(pageScripts().filter(f => !/views|app\.js/.test(f)));
const words = s => s && /[A-Za-z]{3}/.test(s.replace(/\$[^$]*\$/g, ''));

test('every lab has an Uzbek title, blurb, and challenges', () => {
  const uz = id => FB.withLang('uz', () => FB.lab(id));
  for (const id in FB.labs) {
    const a = FB.labs[id], b = uz(id); assert.notEqual(a.title, b.title, id); assert.notEqual(a.blurb, b.blurb, id);
    (a.missions || []).forEach((m, i) => { const n = b.missions[i]; for (const k of ['q', 'why', 'hint']) if (words(m[k])) assert.notEqual(m[k], n[k], `${id}.${m.id}.${k}`);
      if (m.opts) { assert.equal(m.opts.length, n.opts.length, `${id}.${m.id}`); m.opts.forEach((o, j) => words(o) && assert.notEqual(o, n.opts[j], `${id}.${m.id}: ${o}`)); }
      // The numbers have to survive the translation.
      const nums = s => (s || '').match(/\d+(?:\.\d+)?/g)?.sort().join() || ''; if (m.opts) m.opts.forEach((o, j) => assert.equal(nums(o), nums(n.opts[j]), `${id}.${m.id}`)); });
  }
});

test('labels of controls, readouts, layers and graphs are in the word list', () => {
  FB.lang = 'uz'; FB.missing = new Set();
  for (const d of Object.values(FB.labs)) { FB.tr(d.go); for (const l of [...(d.layers || []), ...(d.reads || []), ...(d.graphs || []), ...(d.controls || [])]) { FB.tr(l.label); (l.options || []).forEach(o => FB.tr(o[1])); } }
  // Fixed strings drawn on the plates and graphs.
  for (const f of readdirSync(ROOT + '/js/labs')) { const src = readFileSync(`${ROOT}/js/labs/${f}`, 'utf8');
    for (const m of src.matchAll(/(?:\.text\(|\.lab\(|note\(pl, |[xy]l: |label: )'((?:[^'\\]|\\.)*)'/g)) FB.tr(m[1]); }
  for (const l of FB.linList()) { FB.tr(l.x[1]); FB.tr(l.y[1]); }
  const left = [...FB.missing].filter(s => !/^(RC|LR|LC|ln N|mg|F = |F_|n = )/.test(s)); FB.missing = null; FB.lang = 'en';
  assert.deepEqual(left, []);
});

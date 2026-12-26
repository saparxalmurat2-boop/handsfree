// Checks everything written by hand: lessons, questions, and that both languages say the same thing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, pageScripts } from './load.mjs';

const FB = load(pageScripts().filter(f => !/katex|views|app\.js/.test(f)));
const BAD = /undefined|NaN|\bnull\b|Infinity|\$\{|\[object/;
const LANGS = ['en', 'uz'], COURSES = FB.courseOrder.map(id => ({ id, units: FB.courses[id].units.map(u => ({ n: u.n, lesson: u.lesson, topics: u.topics.map(x => x.k) })) }));
const problems = [];
const bad = (where, what) => problems.push(`${where}: ${what}`);
const flush = what => { const p = problems.splice(0); assert.equal(p.length, 0, `${what}\n  ` + p.slice(0, 40).join('\n  ') + (p.length > 40 ? `\n  … ${p.length} in all` : '')); };

const seen = new Set();
function text(where, s) {
  if (typeof s !== 'string' || !s.trim()) return bad(where, 'missing text');
  if (BAD.test(s)) bad(where, 'broken text: ' + s.slice(0, 120));
  if ((s.replace(/\\\$/g, '').match(/\$/g) || []).length % 2) bad(where, 'odd number of $: ' + s.slice(0, 100));
  for (const m of s.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g)) tex(where, m[1] || m[2]);
  if (/\*\*[^*]*$/.test(s) && (s.match(/\*\*/g) || []).length % 2) bad(where, 'unclosed bold: ' + s.slice(0, 80));
}
function tex(where, src) {
  if (seen.has(src)) return; seen.add(src);
  try { katex.renderToString(src, { throwOnError: true, strict: 'ignore' }); } catch (e) { bad(where, `TeX "${src.slice(0, 90)}": ${e.message.slice(0, 120)}`); }
  if (/\\(?:text|mathrm)\{[^}]*[А-Яа-я]/.test(src)) bad(where, 'Cyrillic in TeX');
}
const svg = (where, s) => { if (typeof s !== 'string' || !s.includes('<svg')) bad(where, 'figure is not an svg'); else if (BAD.test(s)) bad(where, 'figure holds ' + s.match(BAD)[0]); };

function lab(where, id, p = {}, o = {}, course) {
  const def = FB.labs[id]; if (!def) return bad(where, 'no lab ' + id);
  const keys = new Set([...(def.controls || []).map(c => c.k), ...Object.keys(def.extra || {})]);
  for (const k in p) {
    if (!keys.has(k)) bad(where, `lab ${id} has no parameter ${k}`);
    const c = (def.controls || []).find(x => x.k === k);
    if (c && c.options && !c.options.some(x => x[0] === p[k])) bad(where, `lab ${id}: ${k} can't be ${p[k]}`);
    if (c && c.options && course && c.options.some(x => x[0] === p[k] && x[2] && !x[2].includes(course))) bad(where, `lab ${id}: ${k}=${p[k]} isn't offered in ${course}`);
    if (c && c.min !== undefined && (p[k] < c.min - 1e-9 || p[k] > c.max + 1e-9)) bad(where, `lab ${id}: ${k}=${p[k]} is outside ${c.min}..${c.max}`);
  }
  for (const k of o.controls || []) if (!keys.has(k)) bad(where, `lab ${id} has no control ${k}`);
  for (const k of o.layers || []) if (!(def.layers || []).some(l => l.k === k)) bad(where, `lab ${id} has no layer ${k}`);
  for (const k in o.show || {}) if (!(def.layers || []).some(l => l.k === k)) bad(where, `lab ${id} has no layer ${k}`);
  for (const i of o.reads || []) if (!def.reads[i]) bad(where, `lab ${id} has no readout ${i}`);
  for (const i of o.graphs || []) if (!(def.graphs || [])[i]) bad(where, `lab ${id} has no graph ${i}`);
  for (const m of o.missions || []) { const M = def.missions.find(x => x.id === m); if (!M) bad(where, `lab ${id} has no challenge ${m}`); else if (course && M.only && !M.only.includes(course)) bad(where, `lab ${id}: challenge ${m} isn't for ${course}`); }
  if (o.say) {
    text(where, o.say.replace(/\[\[=?\w+\]\]/g, 'x'));
    const run = new FB.Run(def, p);
    for (const [, eq, k] of o.say.matchAll(/\[\[(=?)(\w+)\]\]/g)) {
      if (!eq) { if (!(def.controls || []).some(c => c.k === k)) bad(where, `[[${k}]] is not a control of ${id}`); continue; }
      if (!o.vals || !o.vals[k]) { bad(where, `[[=${k}]] has no value`); continue; }
      let v; try { v = o.vals[k](run.p, run.s, run); } catch (e) { bad(where, `[[=${k}]] failed: ${e.message}`); continue; }
      if (typeof v !== 'string' || BAD.test(v)) bad(where, `[[=${k}]] gives ${v}`);
    }
  }
}

test('lessons: every block is sound, in both languages', () => {
  for (const c of COURSES) for (const u of c.units) {
    const where0 = `${c.id} unit ${u.n}`, both = LANGS.map(l => FB.withLang(l, () => { const L = FB.lessons[u.lesson]; return L && { L, S: FB.lessonSections(L, c.id) }; }));
    if (!both[0]) { if (!process.env.DRAFT) bad(where0, `lesson ${u.lesson} is missing`); continue; } // DRAFT=1 while lessons are still being written
    assert.deepEqual(both[0].S.map(s => [s.id, s.b.length]), both[1].S.map(s => [s.id, s.b.length]));
    const covered = new Set(both[0].S.flatMap(s => s.k));
    for (const k of u.topics) if (!covered.has(k)) bad(where0, `no section covers ${k}`);
    const ids = new Set();
    both.forEach(({ L, S }, li) => FB.withLang(LANGS[li], () => {
      text(where0 + ' blurb', L.blurb);
      for (const s of S) {
        const w = `${where0}#${s.id} (${LANGS[li]})`;
        text(w + ' title', s.t); if (!/^[a-z][a-z0-9-]*$/.test(s.id)) bad(w, 'section id'); if (!li) { if (ids.has(s.id)) bad(w, 'duplicate section id'); ids.add(s.id); }
        for (const k of s.k) if (!FB.topicKeys.includes(k)) bad(w, 'unknown topic ' + k);
        if (!s.k.some(k => u.topics.includes(k))) bad(w, 'covers no topic of this unit');
        for (const id of s.q || []) { const q = FB.bankById[id]; if (!q) bad(w, 'no question ' + id); else if (q.only && !q.only.includes(c.id) && !s.only) bad(w, `question ${id} isn't for ${c.id}`); }
        s.b.forEach((b, i) => {
          const at = `${w}[${i}]`;
          if (typeof b === 'string') return text(at, b);
          if (b.only && !b.only.includes(c.id)) return;
          if (b.lab) { lab(at, b.lab, b.p, b, c.id); if (b.note) text(at, b.note); }
          else if (b.f) { [].concat(b.f).forEach(f => tex(at, f)); if (b.n) text(at, b.n); }
          else if (b.ex) { text(at, b.ex); if (b.g) svg(at, b.g); if (!b.s || !b.s.length) bad(at, 'example without steps'); (b.s || []).forEach(x => text(at, x)); }
          else if (b.trap) text(at, b.trap); else if (b.calc) text(at, b.calc);
          else if (b.gym) { if (FB.gyms && !(FB.gyms[b.gym] || []).some(g => g.id === b.id && (!g.only || g.only.includes(c.id)))) bad(at, `no trainer ${b.gym} ${b.id}`); }
          else if (b.fig) { svg(at, b.fig); if (b.cap) text(at, b.cap); }
          else bad(at, 'unknown block ' + Object.keys(b));
        });
      }
    }));
  }
  flush('lessons');
});

test('questions: numbers, wording, and distractors hold for many seeds in both languages', () => {
  const only = new Set(COURSES.map(c => c.id));
  for (const id of Object.keys(FB.bankById)) {
    const q = FB.withLang('en', () => FB.bankById[id]);
    for (const k of q.topics) if (!FB.topicKeys.includes(k)) bad(id, 'unknown topic ' + k);
    if (!FB.skills.includes(q.skill)) bad(id, 'unknown skill ' + q.skill);
    if (!(q.d >= 1 && q.d <= 5)) bad(id, 'difficulty ' + q.d);
    for (const o of q.only || []) if (!only.has(o)) bad(id, 'unknown course ' + o);
    if (!q.topics.some(k => COURSES.some(c => (!q.only || q.only.includes(c.id)) && c.units.some(u => u.topics.includes(k))))) bad(id, 'no course asks this');
    if (q.kind === 'num') {
      let few = 0; const N = 60, answers = new Set();
      for (let seed = 1; seed <= N; seed++) {
        const [a, b] = LANGS.map(l => FB.quiz.make(id, seed * 7919, 'type', l));
        if (!isFinite(a.ans)) { bad(id, `seed ${seed}: answer ${a.ans}`); break; }
        if (a.ans !== b.ans || JSON.stringify(a.p) !== JSON.stringify(b.p)) { bad(id, 'the two languages draw different numbers'); break; }
        if (!a.p) { bad(id, 'no p'); break; }
        answers.add(FB.texNum(a.ans, 3));
        for (const i of [a, b]) {
          const w = `${id} (${i.lang})`; text(w, i.stem); i.steps.forEach(s => text(w + ' step', s)); if (i.fig) svg(w, i.fig);
          i.wrong.forEach(([v, why]) => { if (typeof v !== 'number') bad(w, 'distractor is not a number'); if (why) text(w + ' why', why); else if (why === undefined) bad(w, 'distractor without a reason'); });
          if (i.unit && i.unit !== FB.txtUnit(i.unit) && /[{}\\]/.test(FB.txtUnit(i.unit))) bad(w, 'unit ' + i.unit);
        }
        if (a.see) lab(id, a.see[0], a.see[1], a.see[2] || {});
        if (!FB.quiz.judge(a, FB.txtNum(a.ans, 4).replace('−', '-').replace(/ × 10\^?/, 'e').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, m => [...m].map(x => '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'.indexOf(x)).map(n => n === 10 ? '-' : n).join(''))).ok) { bad(id, `seed ${seed}: the right answer ${FB.txtNum(a.ans, 4)} is judged wrong`); break; }
        const c = FB.quiz.make(id, seed * 7919, 'choice', 'en');
        if (c.choices.length !== 4 || new Set(c.choices.map(x => x.text)).size !== 4) { bad(id, `seed ${seed}: ${c.choices.length} choices`); break; }
        if (c.choices.filter(x => !x.ok && x.why).length < 2) few++;
        for (const [v] of a.wrong) if (Math.abs(v - a.ans) <= (a.count ? 1e-6 : 0.02) * Math.abs(a.ans) && Math.abs(a.ans) > 1e-9) few += 0.3;
      }
      if (few > N * 0.2) bad(id, `too few distinct mistakes in ${Math.round(few / N * 100)}% of seeds`);
      if (answers.size < 6) bad(id, `only ${answers.size} different answers`);
    } else if (q.kind === 'expr') {
      for (const l of LANGS) {
        const i = FB.quiz.make(id, 5, 'type', l), w = `${id} (${l})`; text(w, i.stem); i.steps.forEach(s => text(w + ' step', s)); if (i.fig) svg(w, i.fig);
        i.wrong.forEach(([, why]) => text(w + ' why', why));
        const parse = e => FB.expr.parse(e, i.vars); let ans; try { ans = parse(i.ans); } catch (e) { bad(w, e.message); continue; }
        if (i.wrong.length < 3) bad(w, 'needs three wrong expressions');
        for (const [e] of i.wrong) { try { if (FB.expr.equivalent(parse(e), ans, i.vars, i.ranges)) bad(w, `"${e}" is also right`); } catch (x) { bad(w, `"${e}": ${x.message}`); } }
        const c = FB.quiz.make(id, 5, 'choice', l); if (new Set(c.choices.map(x => x.text)).size !== 4) bad(w, 'choices repeat');
        if (!FB.quiz.judge(i, i.ans).ok) bad(w, 'its own answer is judged wrong');
      }
      if (q.see) lab(id, q.see[0], q.see[1], q.see[2] || {});
    } else {
      for (const l of LANGS) {
        const i = FB.quiz.make(id, 5, 'type', l), w = `${id} (${l})`; text(w, i.stem); text(w + ' why', i.why); if (i.fig) svg(w, i.fig);
        if (i.choices.length !== 4 || new Set(i.choices.map(c => c.text)).size !== 4 || i.choices.filter(c => c.ok).length !== 1) bad(w, 'needs four different choices, one right');
        i.choices.forEach(c => { text(w, c.text); if (!c.ok) text(w + ' why', c.why); });
      }
      if (q.see) lab(id, q.see[0], q.see[1], q.see[2] || {});
    }
  }
  flush('questions');
});

test('every topic of every course has questions', { skip: !!process.env.DRAFT }, () => {
  const thin = [];
  for (const c of COURSES) for (const u of c.units) for (const k of u.topics) {
    const n = FB.bank.filter(q => q.topics.includes(k) && (!q.only || q.only.includes(c.id))).length;
    if (n < 2) thin.push(`${c.id} ${k} ${FB.topicTitle(k)}: ${n}`);
  }
  assert.equal(thin.length, 0, 'thin topics:\n  ' + thin.join('\n  '));
});

test('the right choice is not given away by its length', () => {
  const m = FB.bank.filter(q => q.kind === 'mcq'), longest = m.filter(q => q.no.every(([t]) => t.length < q.ok.length)).length;
  assert.ok(longest / m.length < 0.45, `the right choice is the longest in ${longest} of ${m.length}`);
});

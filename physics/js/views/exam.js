/* A timed multiple-choice section: pick a length, answer, flag, cross out, and
   get a breakdown by unit and by skill. The clock stops when the page closes. */
(function (root) {
  'use strict';
  const FB = root.FB, T = FB.t, { h } = FB;
  const SIZES = [[10, 20], [21, 43], [42, 85]];

  /** Choose n questions so that units get their share of the exam and no question repeats. */
  FB.pickExam = function (course, n, rnd = Math.random) {
    const c = FB.courses[course], want = c.units.map(u => ({ u, x: FB.unitWeight(course, u) * n })), used = new Set(), out = [];
    want.forEach(w => { w.k = Math.floor(w.x); }); let left = n - want.reduce((s, w) => s + w.k, 0);
    [...want].sort((a, b) => (b.x - b.k) - (a.x - a.k)).forEach(w => { if (left > 0) { w.k++; left--; } });
    for (const { u, k } of want) {
      const seen = {}, keys = u.topics.map(t => t.k), pool = FB.learn.pool(course, { unit: u.n });
      for (let i = 0; i < k; i++) {
        // Spread over topics and skills, and prefer questions not seen lately.
        const best = pool.filter(q => !used.has(q.id)).map(q => { const it = FB.store.s.items[q.id], main = q.topics.find(x => keys.includes(x)); return { q, main, s: rnd() + (seen[main] || 0) * 1.2 + (seen[q.skill] || 0) * 0.35 + (it ? 0.8 * Math.exp(-(Date.now() - it.t) / 864e5 / 14) : 0) }; }).sort((a, b) => a.s - b.s)[0];
        if (!best) break; used.add(best.q.id); out.push(best.q.id); seen[best.main] = (seen[best.main] || 0) + 1; seen[best.q.skill] = (seen[best.q.skill] || 0) + 1;
      }
    }
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  };

  const L = 'ABCD', make = (q, lang) => FB.quiz.make(q.id, q.seed, 'choice', lang);

  FB.views.exam = function (el) {
    let stop = null;
    const show = () => { if (stop) stop(); stop = null; FB.clear(el); const run = FB.store.s.run; if (run && run.qs.every(q => FB.bankById[q.id])) stop = sit(el, run, done); else stop = menu(el, start); };
    const start = (n, min) => { const course = FB.store.s.course.id; FB.store.set(s => { s.run = { course, n, sec: min * 60, left: min * 60, at: 0, lang: FB.lang, qs: FB.pickExam(course, n).map(id => ({ id, seed: FB.newSeed(), a: null, f: false })) }; }); show(); root.scrollTo(0, 0); };
    const done = run => {
      if (stop) stop(); stop = null;
      const insts = run.qs.map(q => make(q, FB.lang)), oks = insts.map((x, i) => run.qs[i].a != null && !!x.choices[run.qs[i].a].ok);
      FB.store.set(s => { s.run = null; s.exams['e' + Date.now()] = { course: run.course, n: run.qs.length, right: oks.filter(Boolean).length, sec: run.sec - run.left, t: Date.now() }; });
      insts.forEach((x, i) => { const a = run.qs[i].a; if (a != null) FB.learn.answer(x, { ok: oks[i], why: oks[i] ? '' : x.choices[a].why || '' }); });
      FB.clear(el); report(el, run, insts, oks, show); root.scrollTo(0, 0);
    };
    show(); const off = FB.onCourse(() => { if (!FB.store.s.run) show(); });
    return () => { off(); if (stop) stop(); };
  };

  function menu(el, start) {
    const id = FB.store.s.course.id, c = FB.courses[id], F = FB.examFormat, past = Object.values(FB.store.s.exams).filter(e => e.course === id).sort((a, b) => b.t - a.t).slice(0, 6);
    el.append(h('section.band.cover', h('div.wrap.stack', h('h1', T('Timed multiple choice', 'Vaqtli test')), h('p.read', T(`On the real ${c.name} exam, section I is 42 questions in 85 minutes and counts for half the score. A calculator is allowed the whole time.`, `Haqiqiy ${c.name} imtihonida I qism 85 daqiqada 42 ta savoldan iborat va bahoning yarmini beradi. Kalkulyatorga butun imtihon davomida ruxsat bor.`)),
      h('div.row', SIZES.map(([n, m], i) => h('button.btn' + (i ? '' : '.solid'), { onclick: () => start(n, m) }, T(`${n} questions, ${m} minutes`, `${n} ta savol, ${m} daqiqa`)))))),
    h('section.band', h('div.wrap.cols', h('div.stack', h('h2', T('How the exam is built', 'Imtihon tuzilishi')), h('div.scroll', h('table', h('thead', h('tr', h('th', T('Part', 'Qism')), h('th', T('Points', 'Ball')), h('th', T('Time', 'Vaqt')))), h('tbody', h('tr', h('td', T('42 multiple choice', '42 ta test')), h('td', '50%'), h('td', T('85 min', '85 daq'))),
      Object.values(F.types).map((t, i) => h('tr', h('td', h('b', T(`Free response ${i + 1}. `, `${i + 1}-yozma topshiriq. `) + t.name), h('br'), h('span.dim', t.what)), h('td', t.pts), h('td', `${t.min[0]}–${t.min[1]} ` + T('min', 'daq')))))))),
    past.length ? h('div.stack', h('h2', T('Your earlier tests', 'Oldingi testlaringiz')), h('table', h('tbody', past.map(e => h('tr', h('td', FB.shortDate(e.t)), h('td.tnum', T(`${e.right} of ${e.n}`, `${e.n} dan ${e.right}`)), h('td.tnum', h('b', Math.round(e.right / e.n * 100) + '%')), h('td.tnum', FB.clock(e.sec))))))) : null)), FB.footer());
    return null;
  }

  function sit(el, run, done) {
    let i = Math.min(run.at, run.qs.length - 1), lang = FB.lang === 'uz' ? run.lang : 'en', armed = false, last = Date.now();
    const save = () => FB.store.set(s => { s.run = run; }), clock = h('span.clock', { role: 'timer' }), body = h('div'), dots = h('div.dots');
    const count = () => run.qs.filter(q => q.a != null).length;
    const finish = h('button', { onclick() { const open = run.qs.length - count(); if (open && !armed) { armed = true; finish.textContent = T(`${open} unanswered. Finish anyway?`, `${open} ta javobsiz. Baribir tugatilsinmi?`); setTimeout(() => { armed = false; finish.textContent = T('Finish', 'Tugatish'); }, 4000); return; } end(); } }, T('Finish', 'Tugatish'));
    const paint = () => { clock.textContent = FB.clock(Math.max(0, Math.ceil(run.left))); };
    const tick = () => { const now = Date.now(); if (!document.hidden) run.left -= Math.min(5, (now - last) / 1000); last = now; paint(); if (run.left <= 0) { FB.toast(T('Time is up.', 'Vaqt tugadi.')); end(); } else if (Math.floor(run.left) % 10 === 0) save(); };
    const timer = setInterval(tick, 1000), end = () => { clearInterval(timer); run.left = Math.max(0, run.left); done(run); };
    const go = k => { i = FB.clamp(k, 0, run.qs.length - 1); run.at = i; save(); draw(); };
    const marks = () => { dots.replaceChildren(...run.qs.map((q, k) => h('button' + (q.a != null ? '.ans' : '') + (k === i ? '.cur' : '') + (q.f ? '.flag' : ''), { 'aria-label': T(`Question ${k + 1}`, `${k + 1}-savol`) + (q.a != null ? T(', answered', ', javob berilgan') : '') + (q.f ? T(', flagged', ', belgilangan') : ''), 'aria-current': k === i ? 'true' : null, onclick: () => go(k) }, k + 1))); };
    let box;
    const draw = () => {
      const q = run.qs[i], inst = make(q, lang); box = FB.answerBox(inst, v => { q.a = v; save(); marks(); }); if (q.a != null) box.set(q.a);
      const stem = h('div.stem', { html: FB.md(inst.stem) }), fig = inst.fig && h('div.fig', { html: inst.fig });
      const flip = FB.lang === 'uz' && h('button.linkish.small.flip', { onclick() { lang = lang === 'en' ? 'uz' : 'en'; run.lang = lang; draw(); } }, lang === 'en' ? T('', "O'zbekcha") : 'Inglizcha');
      const flag = h('button.btn.small', { 'aria-pressed': String(q.f), onclick() { q.f = !q.f; save(); marks(); flag.setAttribute('aria-pressed', String(q.f)); flag.textContent = q.f ? T('Remove flag', 'Belgini olish') : T('Flag for later', 'Keyinroqqa belgilash'); } }, q.f ? T('Remove flag', 'Belgini olish') : T('Flag for later', 'Keyinroqqa belgilash'));
      body.replaceChildren(h('div.quiz', h('div.row.between', h('h1', { style: { 'font-size': '24px' } }, T(`Question ${i + 1} of ${run.qs.length}`, `${run.qs.length} tadan ${i + 1}-savol`)), flip), h('div.stack', { lang }, stem, fig, box.node), h('div.row', i > 0 && h('button.btn', { onclick: () => go(i - 1) }, T('Back', 'Orqaga')), i < run.qs.length - 1 && h('button.btn.solid', { onclick: () => go(i + 1) }, T('Next', 'Keyingi')), flag))); marks();
    };
    const keys = e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = /^[a-d]$/i.test(e.key) ? L.indexOf(e.key.toUpperCase()) : -1; if (k >= 0 && box.rows[k]) { box.set(k); run.qs[i].a = k; save(); marks(); } else if (e.key === 'ArrowRight') go(i + 1); else if (e.key === 'ArrowLeft') go(i - 1); };
    document.addEventListener('keydown', keys); document.body.classList.add('sitting');
    el.append(h('div.examtop', h('b', FB.courses[run.course].name), clock, finish), h('section.band.tight', h('div.wrap.stack-l', body, h('div.stack-s', h('h2', { style: { 'font-size': '17px' } }, T('All questions', 'Hamma savollar')), dots), h('p.small.dim', T('The clock stops when you leave, and the test waits for you here.', "Sahifadan chiqsangiz, vaqt to'xtaydi va test shu yerda sizni kutadi.")))));
    paint(); draw();
    return () => { clearInterval(timer); document.removeEventListener('keydown', keys); document.body.classList.remove('sitting'); if (FB.store.s.run) save(); };
  }

  function report(el, run, insts, oks, again) {
    const course = run.course, right = oks.filter(Boolean).length, n = oks.length;
    const tally = key => { const m = new Map(); insts.forEach((x, i) => { const k = key(x); if (k == null) return; const v = m.get(k) || [0, 0]; v[0] += oks[i] ? 1 : 0; v[1]++; m.set(k, v); }); return m; };
    const bars = (rows, name, link) => h('div.score', rows.map(([k, [a, b]]) => h(link ? 'a' : 'div', { href: link ? link(k) : null }, h('span', name(k)), FB.meter(a / b, `${a}/${b}`), h('span.tnum', `${a}/${b}`))));
    const byUnit = [...tally(x => (FB.unitOf(course, x.q.topics.find(k => FB.unitOf(course, k))) || {}).n)].sort((a, b) => a[0] - b[0]), bySkill = [...tally(x => x.q.skill)].sort(), units = FB.courses[course].units;
    const list = h('div.todo');
    const row = i => {
      const x = insts[i], a = run.qs[i].a, bodyEl = h('div', { hidden: true }), b = h('button', { 'aria-expanded': 'false', onclick() {
        const open = bodyEl.hidden; bodyEl.hidden = !open; b.setAttribute('aria-expanded', String(open)); if (!open || bodyEl.firstChild) return;
        const box = FB.answerBox(x); box.rows.forEach((r, k) => { r.classList.add('locked'); if (x.choices[k].ok) r.classList.add('right'); else if (k === a) r.classList.add('miss'); r.x.remove(); if (!x.choices[k].ok && x.choices[k].why && k === a) r.append(h('div.fb', FB.i(x.choices[k].why))); });
        bodyEl.append(h('div.quiz', { style: { padding: '8px 0 28px' } }, h('div.stem', { html: FB.md(x.stem) }), x.fig && h('div.fig', { html: x.fig }), box.node, x.why && h('div.md', { html: FB.md(x.why) }), x.steps && x.steps.length ? h('ol.steps', x.steps.map(s => h('li', { html: FB.md(s) }))) : null));
      } }, h('div', h('h3', T(`Question ${i + 1}`, `${i + 1}-savol`)), h('p.small.dim', FB.topicTitle(x.q.topics.find(k => FB.unitOf(course, k)) || x.q.topics[0]))), h('span.tag' + (oks[i] ? '.good' : '.bad'), oks[i] ? T('Right', "To'g'ri") : a == null ? T('Blank', "Bo'sh") : T('Wrong', 'Xato')));
      return [b, bodyEl];
    };
    let only = true; const fill = () => list.replaceChildren(...insts.flatMap((_, i) => only && oks[i] ? [] : row(i)));
    const toggle = h('label.check', h('input', { type: 'checkbox', checked: true, onchange(e) { only = e.target.checked; fill(); } }), T('Only the ones I missed', "Faqat xato qilganlarim")); fill();
    el.append(h('section.band.cover', h('div.wrap.stack', h('h1', `${Math.round(right / n * 100)}%`), h('p.read', T(`${right} of ${n} right in ${FB.clock(run.sec - run.left)}. College Board hasn’t published score cutoffs for the new exam format, so this is a plain percentage and not a guess at a 1–5.`, `${n} tadan ${right} tasi to'g'ri, vaqt: ${FB.clock(run.sec - run.left)}. College Board yangi imtihon uchun ball chegaralarini e'lon qilmagan, shuning uchun bu oddiy foiz, 1–5 baho bashorati emas.`)), h('div.row', h('button.btn.solid', { onclick: again }, T('Another test', 'Yana bir test')), h('a.btn', { href: '#practice' }, T('Back to practice', 'Mashqlarga qaytish'))))),
      h('section.band', h('div.wrap.cols', h('div.stack', h('h2', T('By unit', "Bo'limlar bo'yicha")), bars(byUnit, k => `${k}. ${units.find(u => u.n === k).title}`, k => `#quiz-${course}-${k}`)), h('div.stack', h('h2', T('By skill', "Ko'nikmalar bo'yicha")), bars(bySkill, k => FB.skillName(k))))),
      h('section.band.wash', h('div.wrap.stack', h('div.row.between', h('h2', T('Go through them', "Savollarni ko'rib chiqing")), toggle), list)), FB.footer());
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);

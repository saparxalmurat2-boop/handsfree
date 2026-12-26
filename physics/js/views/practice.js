/* Practice: the menu, a running set of questions, and the two trainers. */
(function (root) {
  'use strict';
  const FB = root.FB, T = FB.t, { h } = FB;
  const row = (href, title, text) => h('a', { href }, h('div', h('h3', title), text && h('p.dim.small', text)), h('span.go'));
  const fits = (g, id) => (!g.only || g.only.includes(id)) && g.topics.some(k => FB.unitOf(id, k));
  const gymList = (kind, id) => FB.gyms[kind].filter(g => fits(g, id));

  FB.views.practice = function (el) {
    const show = () => {
      const id = FB.store.s.course.id, c = FB.courses[id], due = FB.learn.due(id).length, st = FB.store.s;
      const mode = h('div.seg', { role: 'group', 'aria-label': T('How you answer', 'Javob berish usuli') }, [['type', T('Work it out', 'Hisoblab yozish')], ['choice', T('Four choices, as on the exam', "To'rtta variant, imtihondagidek")]].map(([k, t]) => { const b = h('button', { 'aria-pressed': String(st.prefs.mode === k), onclick() { FB.store.set(s => { s.prefs.mode = k; s.prefs.t = Date.now(); }); [...mode.children].forEach(x => x.setAttribute('aria-pressed', String(x === b))); } }, t); return b; }));
      const did = kind => { const l = gymList(kind, id), n = l.filter(g => (st.gym[`${kind}-${g.id}`] || {}).best).length; return T(`${l.length} in this course${n ? `, ${n} right the first time` : ''}.`, `Bu kursda ${l.length} ta${n ? `, ${n} tasi birinchi urinishda to'g'ri` : ''}.`); };
      const frqs = FB.frqList ? FB.frqList(id) : [];
      FB.clear(el).append(
        h('section.band.cover', h('div.wrap.stack', h('h1', T('Practice', 'Mashqlar')), h('p.read', T('Questions are picked for you: topics that carry the most exam points and that you know least come up first, and the ones you miss come back days later.', "Savollar sizga moslab tanlanadi: imtihonda ko'p ball beradigan va siz kamroq biladigan mavzular birinchi chiqadi, xato qilganlaringiz esa bir necha kundan keyin qaytadi.")), h('div.row', h('a.btn.solid', { href: '#quiz' }, T('Start', 'Boshlash')), due > 0 && h('a.btn', { href: '#review' }, T(`Fix ${FB.plural(due, 'missed question')}`, `Xatolar ustida ishlash (${due})`))))),
        h('section.band.tight', h('div.wrap.stack-s', h('h3', T('How you answer', 'Javob berish usuli')), mode, h('p.small.dim', T('Working it out teaches more. Choices are better for getting used to the exam.', "Hisoblab yozish ko'proq o'rgatadi. Variantlar imtihonga ko'nikish uchun yaxshi.")))),
        h('section.band.wash', h('div.wrap.stack', h('h2', T('The exam', 'Imtihon')), h('div.todo',
          row('#exam', T('Timed multiple choice', "Vaqtli test"), T('10 questions, half a section, or the full 42 in 85 minutes.', "10 ta savol, yarim qism yoki 85 daqiqada to'liq 42 ta savol.")),
          frqs.map(q => row('#' + q.id, T(`${FB.examFormat.types[q.type].name}: ${q.title}`, `${FB.examFormat.types[q.type].name}: ${q.title}`), T(`${q.pts} points, about ${FB.examFormat.types[q.type].min[1]} minutes`, `${q.pts} ball, taxminan ${FB.examFormat.types[q.type].min[1]} daqiqa`) + (st.frq[q.id] ? T(`. Your last score: ${st.frq[q.id].score} of ${st.frq[q.id].max}`, `. Oxirgi natijangiz: ${st.frq[q.id].max} dan ${st.frq[q.id].score}`) : '')))))),
        h('section.band', h('div.wrap.stack', h('h2', T('Trainers', 'Trenajyorlar')), h('div.todo',
          row('#fbd', T('Free-body diagrams', 'Kuchlar diagrammasi'), T('Drag the arrows; every force is checked. ', "Strelkalarni suring, har bir kuch tekshiriladi. ") + did('fbd')),
          row('#linearize', T('Straighten the graph', "Grafikni to'g'rilash"), T('Choose the axes, draw the line, find the quantity. This is the lab question. ', "O'qlarni tanlang, chiziqni o'tkazing, kattalikni toping. Tajriba savoli aynan shu. ") + did('linearize'))))),
        h('section.band.wash', h('div.wrap.stack', h('h2', T('By unit', "Bo'limlar bo'yicha")), h('div.todo', c.units.map(u => row(`#quiz-${id}-${u.n}`, `${u.n}. ${u.title}`, T(`${Math.round(FB.learn.unitMastery(u) * 100)}% mastered, ${FB.learn.pool(id, { unit: u.n }).length} questions`, `${Math.round(FB.learn.unitMastery(u) * 100)}% o'zlashtirilgan, ${FB.learn.pool(id, { unit: u.n }).length} ta savol`)))))),
        FB.footer());
    };
    show(); return FB.onCourse(show);
  };

  const SET = 8;
  FB.views.quiz = function (el, { unit, topic, review } = {}) {
    const course = FB.store.s.course.id; let off = null, seen = [], log = [];
    if (topic && !FB.unitOf(course, topic)) { const c = FB.courseOrder.find(k => FB.unitOf(k, topic)); if (c) { FB.setCourse(c, true); return FB.views.quiz(el, { topic }); } }
    const u = unit && FB.courses[course].units.find(x => x.n === unit); if (unit && !u) { FB.go('#quiz'); return null; }
    const title = review ? T('Missed questions', 'Xato qilingan savollar') : topic ? FB.topicTitle(topic) : u ? u.title : T('Mixed practice', 'Aralash mashq');
    const bar = h('div.meter', { role: 'img' }), count = h('p.small.dim.tnum'), body = h('div');
    el.append(h('section.band.tight', h('div.wrap.stack', h('div.row.between', h('h1', { style: { 'font-size': '32px' } }, title), h('a.linkish', { href: '#practice', style: { display: 'inline-flex', 'align-items': 'center' } }, T('End practice', 'Mashqni tugatish'))), bar, count)), h('section.band.tight', h('div.wrap', body)), FB.footer());
    const queue = review ? FB.learn.due(course) : null;
    const step = () => {
      if (off) off(); off = null; FB.clear(body);
      const n = log.length, total = queue ? Math.min(queue.length + n, SET) : SET;
      bar.replaceChildren(h('i', { style: { width: (total ? n / total : 1) * 100 + '%' } })); bar.setAttribute('aria-label', T(`${n} of ${total} done`, `${total} dan ${n} tasi bajarildi`));
      if (n >= SET || (queue && !queue.length)) return end();
      count.textContent = T(`Question ${n + 1} of ${total}`, `${total} tadan ${n + 1}-savol`);
      let pick; if (queue) { const id = queue.shift(), it = FB.store.s.items[id]; pick = { id, reason: FB.t(`You ${it.why ? 'missed' : 'weren’t sure of'} this one on ${FB.shortDate(it.t)}.`, `${FB.shortDate(it.t)} kuni bu savolda ${it.why ? 'xato qilgansiz' : 'ikkilangansiz'}.`) }; } else pick = FB.learn.next(course, { unit, topic, recent: seen });
      if (!pick) return end(); seen.push(pick.id); let counted = false;
      off = FB.ask(body, { id: pick.id, reason: pick.reason, nextLabel: n + 1 >= total ? T('See how it went', "Natijani ko'rish") : undefined, onAnswer: ok => { if (!counted) { counted = true; log.push({ id: pick.id, ok }); } }, onNext: () => { step(); root.scrollTo(0, 0); } });
    };
    const end = () => {
      count.textContent = ''; const right = log.filter(x => x.ok).length, miss = [...new Set(log.filter(x => !x.ok).flatMap(x => FB.bankById[x.id].topics.filter(k => FB.unitOf(course, k)).slice(0, 1)))];
      body.append(h('div.stack-l', !log.length ? h('div.stack', h('h2', T('Nothing is due', "Hozircha takrorlash yo'q")), FB.p(T('Questions you miss or guess come back here after a day or so.', "Xato qilgan yoki taxmin qilgan savollaringiz taxminan bir kundan keyin shu yerga qaytadi."))) : h('div.stack', h('h2', T(`${right} of ${log.length} right the first time`, `${log.length} tadan ${right} tasi birinchi urinishda to'g'ri`)), miss.length ? h('div.stack-s', h('p', T('What to look at again:', "Qayta ko'rib chiqish kerak:")), h('div.todo', miss.map(k => { const v = FB.unitOf(course, k); return row(`#learn-${course}-${v.n}`, FB.topicTitle(k), T(`Unit ${v.n}. ${v.title}`, `${v.n}-bo'lim. ${v.title}`)); }))) : null),
        h('div.row', h('button.btn.solid', { onclick() { log = []; if (queue) { FB.go('#quiz'); return; } step(); root.scrollTo(0, 0); } }, T('Keep going', 'Davom etish')), h('a.btn', { href: '#today' }, T('Done for now', 'Hozircha yetarli')))));
    };
    step(); return () => off && off();
  };

  const trainer = (kind, title, text) => function (el, { id } = {}) {
    let stop = null; const course = () => FB.store.s.course.id;
    if (id) {
      const g = FB.gyms[kind].find(x => x.id === id); if (!g) { FB.go('#' + kind); return null; }
      if (!fits(g, course())) FB.setCourse(FB.courseOrder.find(k => fits(g, k)), true);
      const list = gymList(kind, course()), next = list[(list.findIndex(x => x.id === id) + 1) % list.length], host = h('div');
      el.append(h('section.band.tight', h('div.wrap.stack', h('h1', { style: { 'font-size': '32px' } }, g.title), host, h('p', h('a.linkish', { href: '#' + kind }, T('All of them', 'Hammasi'))))));
      return FB.gym(host, kind, id, { bare: true, onNext: () => FB.go(`#${kind}-${next.id}`) });
    }
    const show = () => { FB.clear(el).append(h('section.band.cover', h('div.wrap.stack-s', h('h1', title()), h('p.read', text()))), h('section.band', h('div.wrap', h('div.todo', gymList(kind, course()).map(g => { const s = FB.store.s.gym[`${kind}-${g.id}`]; return row(`#${kind}-${g.id}`, g.title, s ? s.best ? T('Right the first time', "Birinchi urinishda to'g'ri") : T('Tried', 'Urinib ko‘rilgan') : FB.topicTitle(g.topics.find(k => FB.unitOf(course(), k)))); })))), FB.footer()); };
    show(); const off = FB.onCourse(show); return () => { off(); if (stop) stop(); };
  };
  FB.views.fbd = trainer('fbd', () => T('Free-body diagrams', 'Kuchlar diagrammasi'), () => T('Pick the forces that really act, point them the right way, and make the lengths agree with the motion.', "Haqiqatan ta'sir qiladigan kuchlarni tanlang, to'g'ri yo'naltiring va uzunliklarini harakatga moslang."));
  FB.views.linearize = trainer('linearize', () => T('Straighten the graph', "Grafikni to'g'rilash"), () => T('Every exam has a lab question like this: choose what to plot so the data fall on a line, then turn the slope into an answer. The data are generated, with measurement noise.', "Har bir imtihonda shunday tajriba savoli bor: ma'lumotlar to'g'ri chiziqqa tushishi uchun nimani chizishni tanlaysiz, keyin qiyalikdan javobni topasiz. Ma'lumotlar o'lchash xatosi bilan generatsiya qilinadi."));
})(typeof globalThis !== 'undefined' ? globalThis : this);

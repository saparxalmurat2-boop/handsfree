/* The front page: four volumes on a shelf, the open one with today's work. */
(function (root) {
  'use strict';
  const FB = root.FB, { h, s } = FB;
  FB.views = FB.views || {};

  FB.meter = (v, label) => h('span.meter', { role: 'img', 'aria-label': label || `${Math.round(v * 100)}%` }, h('i', { style: { width: Math.round(v * 100) + '%' } }));
  const pct = v => Math.round(v * 100) + '%';

  /** The lesson section you'd read next in a course, or null when all are read. */
  FB.nextSection = function (courseId) {
    for (const u of FB.courses[courseId].units) {
      const L = FB.lessons && FB.lessons[u.lesson]; if (!L) continue;
      const done = (FB.store.s.lessons[u.lesson] || { s: {} }).s;
      const secs = FB.lessonSections(L, courseId);
      const sec = secs.find(x => !done[x.id]);
      if (sec) return { unit: u, sec, at: secs.indexOf(sec) + 1, of: secs.length };
    }
    return null;
  };

  function volume(id) {
    const c = FB.courses[id], left = FB.daysBetween(FB.dayKey(), c.date);
    const [n, right] = FB.learn.dayTotals(), streak = FB.learn.streak(), ready = FB.learn.readiness(id);
    const started = FB.learn.pool(id).some(q => FB.store.s.items[q.id]);
    const facts = h('div.facts',
      left > 0 && h('div', h('b', left), h('span', left === 1 ? 'day to the exam' : 'days to the exam')),
      h('div', h('b', pct(ready)), h('span', 'of the exam mastered')),
      streak > 1 ? h('div', h('b', streak), h('span', 'days in a row'))
        : n > 0 && h('div', h('b', `${right}/${n}`), h('span', 'right today')));
    const canvas = h('canvas', { role: 'img', 'aria-label': FB.covers[id].caption });
    const next = FB.nextSection(id);
    const node = h('div.vol', { 'data-c': id },
      h('div.text',
        h('h1', c.name),
        h('p', left > 0 ? `${FB.longDate(c.date)}. ${c.math}, ${c.units.length} units, three hours.` : `${c.math}, ${c.units.length} units, three hours.`),
        h('div.push'),
        facts,
        h('div.row',
          h('a.btn.solid', { href: '#quiz' }, started ? 'Practice' : 'Start practicing'),
          next && h('a.btn', { href: `#learn-${id}-${next.unit.n}` }, next.at === 1 && next.unit === c.units[0] ? 'Read unit ' + next.unit.n : 'Keep reading'))),
      h('div.plate.grab', canvas, h('p.cap', FB.covers[id].caption)));
    return { node, start: () => FB.covers[id].start(canvas) };
  }

  function map(id) {
    const c = FB.courses[id], top = Math.max(...c.units.map(u => u.w[1]));
    return h('div.map', c.units.map(u => {
      const m = FB.learn.unitMastery(u), mid = (u.w[0] + u.w[1]) / 2;
      return h('a', { href: `#learn-${id}-${u.n}` },
        h('span.name', `${u.n}. ${u.title}`),
        h('span.track', { style: { width: (mid / top * 100) + '%' } }, u.topics.map(t => {
          const v = FB.learn.mastery(t.k);
          return h('span.cell', { title: `${t.n} ${t.t}: ${pct(v)}` }, h('i', { style: { width: pct(v) } }));
        })),
        h('span.num', `${u.w[0]}–${u.w[1]}%`, h('span.sr', ` of the exam, ${pct(m)} mastered`)));
    }));
  }

  function plan(id) {
    const c = FB.courses[id], items = [];
    const add = (href, title, text) => items.push(h('a', { href }, h('div', h('h3', title), h('p.dim.small', text)), h('span.go')));
    const due = FB.learn.due(id);
    if (due.length) add('#review', `Fix ${FB.plural(due.length, 'missed question')}`, 'Ones you got wrong or guessed, due again today.');
    const next = FB.nextSection(id);
    if (next) add(`#learn-${id}-${next.unit.n}`, next.sec.title, `Unit ${next.unit.n}, section ${next.at} of ${next.of}.`);
    const weak = c.units.map(u => ({ u, gap: FB.unitWeight(id, u) * (1 - FB.learn.unitMastery(u)) })).sort((a, b) => b.gap - a.gap)[0].u;
    add(`#quiz-${id}-${weak.n}`, `Practice ${weak.title.toLowerCase()}`, `${weak.w[0]}–${weak.w[1]}% of the exam. This is where the most points are still open.`);
    const lab = FB.labList && FB.labList(id).find(l => l.missions && !l.missions.every(m => ((FB.store.s.labs[l.id] || {}).m || {})[m.id]));
    if (lab) add('#lab-' + lab.id, `Lab: ${lab.title.toLowerCase()}`, lab.missions.find(m => !((FB.store.s.labs[lab.id] || {}).m || {})[m.id]).short || lab.blurb);
    const frq = FB.frqList && FB.frqList(id).find(q => !FB.store.s.frq[q.id]);
    if (frq) add('#' + frq.id, `Free response: ${frq.title.toLowerCase()}`, `${FB.examFormat.types[frq.type].name}, ${frq.pts} points, about ${FB.examFormat.types[frq.type].min[1]} minutes.`);
    return h('div.todo', items);
  }

  FB.views.today = function (el) {
    let stop = null;
    const shelf = h('div.shelf');
    const below = h('div');
    const show = () => {
      if (stop) stop();
      const id = FB.store.s.course.id, order = FB.courseOrder;
      FB.clear(shelf);
      shelf.style.gridTemplateColumns = order.map(k => k === id ? 'minmax(0, 1fr)' : 'clamp(44px, 5vw, 72px)').join(' ');
      let start;
      for (const k of order) {
        shelf.append(h('button.spine' + (k === id ? '.here' : ''), {
          'data-c': k, 'aria-pressed': String(k === id), 'aria-label': 'Open ' + FB.courses[k].name,
          onclick: () => FB.setCourse(k),
        }, h('span', root.innerWidth <= 700 ? FB.courses[k].tab : FB.courses[k].name)));
        if (k === id) { const v = volume(k); shelf.append(v.node); start = v.start; }
      }
      stop = start();
      FB.clear(below).append(
        h('section.band', h('div.wrap.cols',
          h('div.stack', { style: { 'grid-column': '1 / -1' } },
            h('h2', 'Where the points are'),
            h('p.read.dim', 'Each row is as long as the unit’s share of the multiple-choice section, and each block in it is one topic. Blocks fill with color as you answer questions, and fade if you leave a topic alone.'),
            map(id)))),
        h('section.band.wash', h('div.wrap', h('div.stack', h('h2', 'Next for you'), plan(id)))),
        FB.footer());
    };
    el.append(shelf, below);
    show();
    const off = FB.onCourse(show);
    return () => { off(); if (stop) stop(); };
  };

  FB.footer = function () {
    const note = h('span', FB.store.persistent ? 'Your progress is saved in this browser.' : 'This browser won’t let the page save, so progress lasts only until you close it.');
    if (FB.cloud) FB.cloud.whenSynced(() => { note.textContent = 'Your progress is saved to your Claude account, so it follows you between devices. Only you can see it.'; });
    let armed = false;
    const reset = h('button.linkish', { onclick() {
      if (!armed) { armed = true; reset.textContent = 'Press again to erase everything'; setTimeout(() => { armed = false; reset.textContent = 'Erase my progress'; }, 5000); return; }
      FB.store.reset(); armed = false; FB.toast('Progress erased.'); FB.route();
    } }, 'Erase my progress');
    return h('footer.band.tight.foot.dim', h('div.wrap',
      h('p', note, ' ', reset),
      h('p.read', 'AP is a trademark of College Board, which was not involved in making this app and does not endorse it. Units, weights, dates and exam format follow the course and exam descriptions for the 2026–27 school year.')));
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

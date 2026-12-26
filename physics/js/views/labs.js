/* The gallery of labs, and the page for one lab. */
(function (root) {
  'use strict';
  const FB = root.FB, { h, t: T } = FB;
  FB.views = FB.views || {};

  const progress = l => { const m = (FB.store.s.labs[l.id] || { m: {} }).m, n = (l.missions || []).length; return [(l.missions || []).filter(x => m[x.id]).length, n]; };

  FB.views.labs = function (el) {
    let stops = [];
    const show = () => {
      stops.forEach(f => f()); stops = [];
      const id = FB.store.s.course.id, c = FB.courses[id];
      const tile = l => {
        const cv = h('canvas', { 'aria-hidden': 'true' }), [d, n] = progress(l);
        stops.push(FB.labThumb(cv, l.id));
        return h('a.tile', { href: '#lab-' + l.id }, h('div.plate', cv), h('div', h('h3', l.title), h('p', l.blurb), h('p.small', d === n && n ? h('span.done', T('All challenges done', 'Hamma topshiriqlar bajarildi')) : T(`${FB.plural(n, 'challenge')}${d ? `, ${d} done` : ''}`, `${n} ta topshiriq${d ? `, ${d} tasi bajarilgan` : ''}`))));
      };
      const mine = FB.labList(id), seen = new Set();
      const groups = c.units.map(u => ({ u, labs: mine.filter(l => !seen.has(l.id) && l.topics[0] && u.topics.some(t => t.k === l.topics[0]) && seen.add(l.id)) }));
      // Labs whose main topic belongs to another course still show under the first unit they fit.
      for (const l of mine) if (!seen.has(l.id)) { const k = l.topics.find(t => FB.unitOf(id, t)); groups.find(g => g.u === FB.unitOf(id, k)).labs.push(l); seen.add(l.id); }
      FB.clear(el).append(
        h('section.band.cover', h('div.wrap.stack-s', h('h1', T('Labs', 'Tajribalar')), h('p.read', T('Every one is a working simulation. Drag things, change the numbers, and take the challenges: most ask you to predict first and then show you what happens.', "Har biri ishlaydigan simulyatsiya. Narsalarni suring, sonlarni o'zgartiring va topshiriqlarni bajaring: ko'pida avval natijani oldindan aytasiz, keyin nima bo'lishini ko'rasiz.")))),
        h('section.band', h('div.wrap.stack-l', groups.filter(g => g.labs.length).map(g => h('div.stack', h('h2', T(`Unit ${g.u.n}. `, `${g.u.n}-bo'lim. `) + g.u.title), h('div.tiles', g.labs.map(tile)))))),
        FB.footer());
    };
    show();
    const off = FB.onCourse(show);
    return () => { off(); stops.forEach(f => f()); };
  };

  FB.views.lab = function (el, { id }) {
    const def = FB.lab(id);
    if (!def) { FB.go('#labs'); return null; }
    if (!FB.labIn(def, FB.store.s.course.id)) { const c = FB.courseOrder.find(k => FB.labIn(def, k)); if (c) FB.setCourse(c, true); }
    const course = FB.store.s.course.id;
    el.append(h('section.band.tight', h('div.wrap.stack-s', h('h1', def.title), h('p.read', def.blurb))));
    const bench = h('div'); el.append(bench);
    const stop = FB.mountLab(bench, id);
    const key = def.topics.find(k => FB.unitOf(course, k)), u = FB.unitOf(course, key);
    el.append(h('section.band.wash', h('div.wrap', h('div.todo',
      h('a', { href: `#learn-${course}-${u.n}` }, h('div', h('h3', T(`Read about ${FB.topicPhrase(key)}`, `Darsni o'qish: ${FB.topicPhrase(key)}`)), h('p.small.dim', T(`Unit ${u.n}. `, `${u.n}-bo'lim. `) + u.title)), h('span.go')),
      h('a', { href: '#quiz-topic-' + FB.topicSlug(key) }, h('div', h('h3', T(`Practice ${FB.topicPhrase(key)}`, `Mashq: ${FB.topicPhrase(key)}`)), h('p.small.dim', T('Exam-style questions on what this lab shows.', "Shu tajriba mavzusi bo'yicha imtihon uslubidagi savollar."))), h('span.go')),
      h('a', { href: '#labs' }, h('div', h('h3', T('All labs', 'Hamma tajribalar'))), h('span.go'))))));
    return stop;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

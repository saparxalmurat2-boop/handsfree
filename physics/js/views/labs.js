/* The gallery of labs, and the page for one lab. */
(function (root) {
  'use strict';
  const FB = root.FB, { h } = FB;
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
        return h('a.tile', { href: '#lab-' + l.id }, h('div.plate', cv), h('div', h('h3', l.title), h('p', l.blurb), h('p.small', d === n && n ? h('span.done', 'All challenges done') : `${FB.plural(n, 'challenge')}${d ? `, ${d} done` : ''}`)));
      };
      const mine = FB.labList(id), seen = new Set();
      const groups = c.units.map(u => ({ u, labs: mine.filter(l => !seen.has(l.id) && l.topics[0] && u.topics.some(t => t.k === l.topics[0]) && seen.add(l.id)) }));
      // Labs whose main topic belongs to another course still show under the first unit they fit.
      for (const l of mine) if (!seen.has(l.id)) { const k = l.topics.find(t => FB.unitOf(id, t)); groups.find(g => g.u === FB.unitOf(id, k)).labs.push(l); seen.add(l.id); }
      FB.clear(el).append(
        h('section.band.cover', h('div.wrap.stack-s', h('h1', 'Labs'), h('p.read', 'Every one is a working simulation. Drag things, change the numbers, and take the challenges: most ask you to predict first and then show you what happens.'))),
        h('section.band', h('div.wrap.stack-l', groups.filter(g => g.labs.length).map(g => h('div.stack', h('h2', `Unit ${g.u.n}. ${g.u.title}`), h('div.tiles', g.labs.map(tile)))))),
        FB.footer());
    };
    show();
    const off = FB.onCourse(show);
    return () => { off(); stops.forEach(f => f()); };
  };

  FB.views.lab = function (el, { id }) {
    const def = FB.labs[id];
    if (!def) { FB.go('#labs'); return null; }
    if (!FB.labIn(def, FB.store.s.course.id)) { const c = FB.courseOrder.find(k => FB.labIn(def, k)); if (c) FB.setCourse(c, true); }
    const course = FB.store.s.course.id;
    el.append(h('section.band.tight', h('div.wrap.stack-s', h('h1', def.title), h('p.read', def.blurb))));
    const bench = h('div'); el.append(bench);
    const stop = FB.mountLab(bench, id);
    const key = def.topics.find(k => FB.unitOf(course, k)), u = FB.unitOf(course, key);
    el.append(h('section.band.wash', h('div.wrap', h('div.todo',
      h('a', { href: `#learn-${course}-${u.n}` }, h('div', h('h3', `Read about ${FB.topicPhrase(key)}`), h('p.small.dim', `Unit ${u.n}. ${u.title}`)), h('span.go')),
      h('a', { href: '#quiz-topic-' + FB.topicSlug(key) }, h('div', h('h3', `Practice ${FB.topicPhrase(key)}`), h('p.small.dim', 'Exam-style questions on what this lab shows.')), h('span.go')),
      h('a', { href: '#labs' }, h('div', h('h3', 'All labs')), h('span.go'))))));
    return stop;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* The table of contents and the lesson pages.

   A lesson is written once and shared by the courses that teach it:
     FB.addLesson('kinematics', t => ({blurb, sections: [{id, t: title, k: [topic keys], only: [courses], b: [blocks]}]}))
   where t(english, uzbek) goes around every piece of text.
   Blocks:
     'text'                              paragraphs, lists and math
     {lab, p, say, vals, ahead, …, see}  a live lab; the options are those of FB.mountLab
     {fig, cap}                          a drawing from FB.fig
     {f: tex, n: note}                   a formula worth remembering
     {ex: question, s: [steps]}          a worked example, revealed step by step
     {trap: text}                        a common mistake
     {calc: text}                        shown in the calculus courses only
     {only: [courses], …}                any block can be limited to some courses */
(function (root) {
  'use strict';
  const FB = root.FB, { h, t: T } = FB;
  const isRead = (lesson, sec) => !!((FB.store.s.lessons[lesson] || { s: {} }).s[sec]);
  const markRead = (lesson, sec, on) => FB.store.set(s => { const L = s.lessons[lesson] || (s.lessons[lesson] = { s: {}, t: 0 }); L.t = Date.now(); if (on) L.s[sec] = L.t; else delete L.s[sec]; });

  if (!FB.views) FB.views = {};

  FB.views.learn = function (el) {
    const show = () => {
      const id = FB.store.s.course.id, c = FB.courses[id];
      FB.clear(el).append(
        h('section.band.cover', h('div.wrap.stack-s', h('h1', c.name), h('p.read', T(`${c.units.length} units. Each lesson is built around simulations you can drag, with short checks along the way.`, `${c.units.length} ta bo'lim. Har bir dars o'zingiz boshqaradigan simulyatsiyalar atrofida qurilgan, orada qisqa tekshiruv savollari bor.`)))),
        h('section.band', h('div.wrap', h('div.toc', c.units.map(u => {
          const L = FB.lessons[u.lesson], secs = FB.lessonSections(L, id), n = secs.filter(s => isRead(u.lesson, s.id)).length, m = FB.learn.unitMastery(u);
          return h('a', { href: `#learn-${id}-${u.n}` }, h('span.big', u.n), h('div.stack-s', h('h2', u.title), h('p.read.dim', L.blurb)),
            h('div.side.stack-s', h('p.small', T(`${u.w[0]}–${u.w[1]}% of the exam`, `Imtihonning ${u.w[0]}–${u.w[1]} foizi`)), FB.meter(m, T(`${Math.round(m * 100)}% mastered`, `${Math.round(m * 100)}% o'zlashtirilgan`)), h('p.small.dim', n === secs.length ? T('All sections read', "Hamma qismlar o'qilgan") : n ? T(`${n} of ${secs.length} sections read`, `${secs.length} qismdan ${n} tasi o'qilgan`) : T(`${secs.length} sections`, `${secs.length} ta qism`))));
        })))), FB.footer());
    };
    show(); return FB.onCourse(show);
  };

  FB.views.unit = function (el, { course, unit }) {
    const c = FB.courses[course], u = c.units.find(x => x.n === unit); if (!u) { FB.go('#learn'); return null; }
    const L = FB.lessons[u.lesson], secs = FB.lessonSections(L, course), stops = [], at = c.units.indexOf(u), next = c.units[at + 1];
    const links = secs.map(s => h('a', { href: '#' + s.id, onclick(e) { e.preventDefault(); const t = document.getElementById('s-' + s.id); t.scrollIntoView({ behavior: FB.reducedMotion() ? 'auto' : 'smooth' }); t.querySelector('h2').focus({ preventScroll: true }); } }, h('span', s.t), h('span.done')));
    const ticks = () => links.forEach((a, i) => { const d = a.lastChild; d.replaceChildren(...(isRead(u.lesson, secs[i].id) ? [FB.tick(), h('span.sr', T('read', "o'qilgan"))] : [])); });
    ticks();
    // Labs and questions start when they come near the screen, so a long lesson opens at once.
    const later = [], io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); const f = later.find(x => x[0] === e.target); if (f) f[1](); } }), { rootMargin: '700px 0px' });
    const near = (node, fn) => { later.push([node, fn]); if (io) io.observe(node); else fn(); return node; };
    stops.push(() => io && io.disconnect());

    const block = b => {
      if (typeof b === 'string') return FB.p(b);
      if (!FB.fits(b, course)) return null;
      if (b.lab) {
        const host = h('div.wide.live'), def = FB.lab(b.lab), w = Math.min(root.innerWidth - 32, 900); host.style.minHeight = w / ((root.innerWidth <= 700 && def.ratioPhone) || def.ratio || 1.78) + 'px';
        near(host, () => { host.style.minHeight = ''; stops.push(FB.mountLab(host, b.lab, { ...b, compact: true, params: b.p })); host.append(h('p.small.dim', { style: { 'margin-top': '8px' } }, b.note ? FB.i(b.note + ' ') : '', h('a', { href: '#lab-' + b.lab }, T('Open the full lab', "Tajribani to'liq ochish")))); });
        return host;
      }
      if (b.gym) { const host = h('div.wide'); host.style.minHeight = '420px'; return near(host, () => { host.style.minHeight = ''; stops.push(FB.gym(host, b.gym, b.id)); }); }
      if (b.fig) return h('figure.fig', { html: b.fig }, b.cap && FB.i(b.cap, 'figcaption'));
      if (b.f) return h('div.formula', { html: FB.md([].concat(b.f).map(x => `$$${x}$$`).join('\n\n')) }, b.n && FB.i(b.n, 'p.note'));
      if (b.trap) return h('div.trap', h('b.k', T('Common mistake', "Ko'p uchraydigan xato")), FB.p(b.trap));
      if (b.calc) return c.calc ? h('div.calc', h('b.k', T('With calculus', 'Hosila va integral bilan')), FB.p(b.calc)) : null;
      if (b.ex) {
        const ol = h('ol'), more = h('button.btn.small', { onclick() { ol.append(h('li', { html: FB.md(b.s[ol.children.length]) })); if (ol.children.length >= b.s.length) more.parentNode.remove(); else more.textContent = T('Next step', 'Keyingi qadam'); } }, T('Show the first step', "Birinchi qadamni ko'rsatish"));
        return h('div.ex', h('div.q', h('b', T('Example', 'Misol')), FB.p(b.ex), b.g && h('div.fig', { html: b.g })), ol, h('div.more', more));
      }
      throw new Error('unknown lesson block ' + Object.keys(b));
    };

    const section = s => {
      const checkEl = h('div.wide'), keys = s.k.filter(k => FB.unitOf(course, k));
      const readB = h('label.check', h('input', { type: 'checkbox', checked: isRead(u.lesson, s.id), onchange(e) { markRead(u.lesson, s.id, e.target.checked); ticks(); } }), T('I’ve got this section', "Bu qism tushunarli"));
      const recent = [];
      const ask = () => {
        const pool = keys.filter(k => FB.learn.pool(course, { topic: k }).length), own = (s.q || [])[recent.length]; if (!pool.length) return; // s.q: questions chosen for this section
        const pick = own ? { id: own } : FB.learn.next(course, { topic: pool[recent.length % pool.length], recent }); recent.push(pick.id);
        FB.clear(checkEl); let off = FB.ask(checkEl, { id: pick.id, quietKeys: true, nextLabel: T('Another one', 'Yana bitta'), onNext: () => { off(); ask(); }, onAnswer: ok => { if (ok) { markRead(u.lesson, s.id, true); readB.firstChild.checked = true; ticks(); } } }); stops.push(() => off());
      };
      return h('section.sec', { id: 's-' + s.id }, h('h2', { tabindex: -1 }, s.t), s.b.map(block), h('h3', { style: { 'margin-top': '30px' } }, T('Check yourself', "O'zingizni tekshiring")), near(checkEl, ask), h('div', readB));
    };

    el.append(
      h('section.band.cover', h('div.wrap.stack-s', h('p', T(`${c.name}, unit ${u.n}`, `${c.name}, ${u.n}-bo'lim`)), h('h1', u.title), h('p.read', L.blurb), h('p.small', T(`${u.w[0]}–${u.w[1]}% of the exam.`, `Imtihonning ${u.w[0]}–${u.w[1]} foizi.`)))),
      h('section.band', h('div.wrap.lesson', h('div', secs.map(section)),
        h('aside', h('nav', { 'aria-label': T('Sections', 'Qismlar') }, links), h('p', { style: { 'margin-top': '14px' } }, h('a.btn.small', { href: `#quiz-${course}-${u.n}` }, T('Practice this unit', "Shu bo'lim mashqlari")))))),
      h('section.band.wash', h('div.wrap', h('div.todo',
        h('a', { href: `#quiz-${course}-${u.n}` }, h('div', h('h3', T(`Practice ${u.title.toLowerCase()}`, `Mashq: ${u.title.toLowerCase()}`)), h('p.small.dim', T('Mixed questions on the whole unit.', "Butun bo'lim bo'yicha aralash savollar."))), h('span.go')),
        next && h('a', { href: `#learn-${course}-${next.n}` }, h('div', h('h3', T(`Unit ${next.n}. `, `${next.n}-bo'lim. `) + next.title), h('p.small.dim', (FB.lessons[next.lesson] || {}).blurb)), h('span.go'))))), FB.footer());
    return () => stops.forEach(f => f());
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

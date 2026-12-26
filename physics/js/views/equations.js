/* The equation library, with a mode for testing yourself, and the
   English–Uzbek word list. */
(function (root) {
  'use strict';
  const FB = root.FB, T = FB.t, { h } = FB;
  const norm = s => s.toLowerCase().replace(/[‘’'`ʻʼ]/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const search = (label, onInput) => h('label.search', h('span.sr', label), h('input', { type: 'search', placeholder: label, autocomplete: 'off', oninput: e => onInput(norm(e.target.value.trim())) }));
  const seg = (label, opts, on) => { const b = h('div.seg', { role: 'group', 'aria-label': label }, opts.map(([k, t], i) => h('button', { 'aria-pressed': String(!i), onclick(e) { [...b.children].forEach(x => x.setAttribute('aria-pressed', String(x === e.currentTarget))); on(k); } }, t))); return b; };

  FB.views.equations = function (el) {
    const show = () => {
      const id = FB.store.s.course.id; let q = '', only = 'all', hide = false;
      const all = FB.eqList(id), host = h('div.stack-l'), en = FB.lang === 'uz' ? FB.withLang('en', () => FB.eqList(id).map(e => e.name)) : null;
      const card = (e, i) => {
        const d = h('details' + (hide ? '.hide' : ''), h('summary', h('span.t', h('span', e.name), h('span.tag' + (e.sheet ? '.c' : ''), e.sheet ? T('On the sheet', 'Varaqda bor') : T('Know it', 'Yodda tuting'))), h('span.f', { html: FB.tex(e.tex) })), h('div.inner.stack-s', e.note && FB.p(e.note), h('p', h('a.linkish', { href: '#quiz-topic-' + FB.topicSlug(e.k), style: { display: 'inline-flex', 'align-items': 'center' } }, T('Practice this', 'Mashq qilish')))));
        d.addEventListener('toggle', () => d.classList.toggle('hide', hide && !d.open)); return d;
      };
      const draw = () => {
        const rows = all.filter((e, i) => (only === 'all' || (only === 'sheet') === e.sheet) && (!q || norm(e.name + ' ' + FB.topicTitle(e.k) + ' ' + e.unit.title + ' ' + e.tex + ' ' + (en ? en[i] : '')).includes(q))), units = [...new Set(rows.map(e => e.unit))];
        host.replaceChildren(...(rows.length ? units.map(u => h('section.stack', h('h2', `${u.n}. ${u.title}`), h('div.eqs', rows.filter(e => e.unit === u).map(card)))) : [h('p', T('Nothing matches that.', "Hech narsa topilmadi."))]));
      };
      const off = all.filter(e => !e.sheet).length;
      FB.clear(el).append(
        h('section.band.cover', h('div.wrap.stack', h('h1', T('Equations', 'Formulalar')), h('p.read', T(`You get an equation sheet on the exam, but ${off} of these ${all.length} aren’t on it. Open one to see when it applies.`, `Imtihonda formulalar varag'i beriladi, lekin bu ${all.length} tadan ${off} tasi unda yo'q. Qachon ishlashini ko'rish uchun ustiga bosing.`)), h('p', h('a.btn', { href: '#words' }, T('English–Uzbek word list', "Inglizcha–o'zbekcha lug'at"))))),
        h('section.band', h('div.wrap.stack-l', h('div.row', search(T('Search by name or topic', "Nomi yoki mavzusi bo'yicha qidirish"), v => { q = v; draw(); }), seg(T('Show', "Ko'rsatish"), [['all', T('All', 'Hammasi')], ['sheet', T('On the sheet', 'Varaqda bor')], ['know', T('Know it', 'Yodda tuting')]], v => { only = v; draw(); }), h('label.check', h('input', { type: 'checkbox', onchange(e) { hide = e.target.checked; draw(); } }), T('Hide them and recall', "Yashirib, eslab ko'rish"))), host)), FB.footer()); draw();
    };
    show(); return FB.onCourse(show);
  };

  const GROUP = { momentum: 'energy', torque: 'rotation', gauss: 'electrostatics', potential: 'electrostatics', conductors: 'electrostatics', bfields: 'magnetism', induction: 'magnetism' };
  const TITLE = () => ({ exam: T('Words in exam questions', "Imtihon savollaridagi so'zlar"), kinematics: T('Kinematics', 'Kinematika'), forces: T('Forces', 'Kuchlar'), energy: T('Energy and momentum', 'Energiya va impuls'), rotation: T('Rotation and orbits', 'Aylanish va orbitalar'), oscillations: T('Oscillations', 'Tebranishlar'), fluids: T('Fluids', 'Suyuqliklar'), thermo: T('Thermodynamics', 'Termodinamika'), electrostatics: T('Electrostatics', 'Elektrostatika'), circuits: T('Circuits', 'Zanjirlar'), magnetism: T('Magnetism', 'Magnetizm'), optics: T('Optics', 'Optika'), waves: T('Waves', "To'lqinlar"), modern: T('Modern physics', 'Zamonaviy fizika') });
  FB.views.words = function (el) {
    const show = () => {
      const id = FB.store.s.course.id, mine = new Set(['exam', ...FB.courses[id].units.map(u => GROUP[u.lesson] || u.lesson)]), titles = TITLE(), uz = s => FB.withLang('uz', () => FB.t('', s)); let q = '', hide = false;
      const host = h('div.stack-l');
      const draw = () => {
        const parts = Object.keys(FB.glossary).filter(g => q || mine.has(g)).map(g => [g, FB.glossary[g].filter(([a, b]) => !q || norm(a + ' ' + b).includes(q))]).filter(([, l]) => l.length);
        host.replaceChildren(...(parts.length ? parts.map(([g, l]) => h('section.stack', h('h2', titles[g]), h('table.words', h('thead', h('tr', h('th', { lang: 'en' }, 'English'), h('th', { lang: 'uz' }, uz("O'zbekcha")))), h('tbody', l.map(([a, b, note]) => { const cell = hide ? h('button.btn.small.quiet', { onclick() { cell.replaceWith(h('span', uz(b))); } }, T('Show', "Ko'rsatish")) : uz(b); return h('tr', h('td', h('b', { lang: 'en' }, a), note && h('div.small.dim', FB.i(T(...note)))), h('td', { lang: 'uz' }, cell)); }))))) : [h('p', T('Nothing matches that.', 'Hech narsa topilmadi.'))]));
      };
      FB.clear(el).append(h('section.band.cover', h('div.wrap.stack-s', h('h1', T('English–Uzbek word list', "Inglizcha–o'zbekcha lug'at")), h('p.read', T('The exam is in English. These are the terms and the command words it uses, with their Uzbek equivalents.', "Imtihon ingliz tilida bo'ladi. Bu yerda unda uchraydigan atamalar va topshiriq so'zlarining o'zbekcha ma'nosi berilgan.")))),
        h('section.band', h('div.wrap.stack-l', h('div.row', search(T('Search in either language', 'Istalgan tilda qidiring'), v => { q = v; draw(); }), h('label.check', h('input', { type: 'checkbox', onchange(e) { hide = e.target.checked; draw(); } }), T('Hide the Uzbek and test yourself', "O'zbekchasini yashirib, o'zingizni sinang"))), host)), FB.footer()); draw();
    };
    show(); return FB.onCourse(show);
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

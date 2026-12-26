/* Boot, routing, and the header. Routes are plain hashes such as #learn-cm-3,
   so every page can be linked to and Back works. */
(function (root) {
  'use strict';
  const FB = root.FB, { h, t: T } = FB;
  const main = document.getElementById('main'), nav = document.querySelector('.nav'), pick = document.getElementById('course');
  let leave = null;
  const courseSubs = new Set();

  // Topic keys have dots, which routes can't: m3.2 <-> m3-2.
  const topicBySlug = {};
  for (const k of FB.topicKeys) topicBySlug[k.replace('.', '-')] = k;
  FB.topicSlug = k => k.replace('.', '-');

  const unitArgs = m => ({ course: m[1], unit: +m[2] });
  const ROUTES = [
    [/^$|^today$/, 'today', 'today'],
    [/^learn$/, 'learn', 'learn'],
    [/^learn-(p1|p2|cm|em)-(\d+)$/, 'unit', 'learn', unitArgs],
    [/^labs$/, 'labs', 'labs'],
    [/^lab-([a-z0-9]+)$/, 'lab', 'labs', m => ({ id: m[1] })],
    [/^practice$/, 'practice', 'practice'],
    [/^quiz$/, 'quiz', 'practice', () => ({})],
    [/^quiz-(p1|p2|cm|em)-(\d+)$/, 'quiz', 'practice', unitArgs],
    [/^quiz-topic-([a-z0-9-]+)$/i, 'quiz', 'practice', m => ({ topic: topicBySlug[m[1]] })],
    [/^review$/, 'quiz', 'practice', () => ({ review: true })],
    [/^fbd(?:-([a-z0-9]+))?$/, 'fbd', 'practice', m => ({ id: m[1] })],
    [/^linearize(?:-([a-z0-9]+))?$/, 'linearize', 'practice', m => ({ id: m[1] })],
    [/^frq-[a-z0-9-]+$/, 'frq', 'practice', m => ({ id: m[0] })],
    [/^exam$/, 'exam', 'practice'],
    [/^equations$/, 'equations', 'equations'],
    [/^words$/, 'words', 'equations'],
  ];

  FB.route = function () {
    const hash = location.hash.replace(/^#/, '');
    if (hash === 'main') return;
    if (leave) { try { leave(); } catch (e) { console.error(e); } leave = null; }
    closeDrawer();
    let view = 'today', tab = 'today', args = {};
    for (const [re, v, t, f] of ROUTES) { const m = hash.match(re); if (m && FB.views[v]) { view = v; tab = t; args = f ? f(m) : {}; break; } }
    if (args.course && args.course !== FB.store.s.course.id) FB.setCourse(args.course, true);
    FB.clear(main);
    document.body.dataset.view = view;
    for (const a of nav.children) a.getAttribute('href') === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    leave = FB.views[view](main, args) || null;
    if (!FB.keepScroll) root.scrollTo(0, 0);
    FB.keepScroll = false;
  };
  /** Go to a route; when already there, redraw it. */
  FB.go = hash => { if (location.hash === hash) FB.route(); else location.hash = hash; };

  FB.onCourse = fn => { courseSubs.add(fn); return () => courseSubs.delete(fn); };
  FB.setCourse = function (id, quiet) {
    if (FB.store.s.course.id !== id) FB.store.set(s => { s.course = { id, t: Date.now() }; });
    document.body.dataset.c = id; pick.value = id;
    if (!quiet) courseSubs.forEach(f => f(id));
  };

  // ---------- language ----------
  const langB = [...document.querySelectorAll('.lang button')], twoWay = [...document.querySelectorAll('[data-uz]')].map(el => ({ el, en: el.textContent, uz: el.dataset.uz }));
  function showLang(id) {
    FB.lang = id; document.documentElement.lang = id;
    for (const { el, en, uz } of twoWay) el.textContent = T(en, uz);
    langB.forEach(b => b.setAttribute('aria-pressed', String(b.value === id)));
  }
  FB.setLang = function (id) {
    if (id === FB.lang) return;
    FB.store.set(s => { s.prefs.lang = id; s.prefs.t = Date.now(); });
    showLang(id); FB.keepScroll = true; FB.route();
  };
  langB.forEach(b => b.addEventListener('click', () => FB.setLang(b.value)));

  /** Progress has arrived from another device: show it, unless that would interrupt something. */
  FB.refresh = function () {
    const s = FB.store.s, lang = s.prefs.lang || FB.lang, calm = /^(today|learn|labs|practice)$/.test(document.body.dataset.view), moved = pick.value !== s.course.id;
    if (!calm) return; if (lang !== FB.lang) showLang(lang); if (moved) FB.setCourse(s.course.id, true); FB.keepScroll = true; FB.route();
  };

  // ---------- small shared pieces ----------
  let toastTimer;
  FB.toast = function (text) {
    const old = document.querySelector('.toast'); if (old) old.remove();
    const t = h('div.toast', { role: 'status' }, text);
    document.body.append(t); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.remove(), 3200);
  };

  let drawer = null, opener = null;
  function closeDrawer() { if (drawer) { drawer.remove(); drawer = null; if (opener && opener.isConnected) opener.focus(); opener = null; } }
  FB.openDrawer = function (title, body) {
    closeDrawer(); opener = document.activeElement;
    const close = h('button.btn.small', { onclick: closeDrawer }, T('Close', 'Yopish'));
    drawer = h('aside.drawer', { role: 'dialog', 'aria-label': title }, h('header', h('h3', title), close), body);
    document.body.append(drawer); close.focus();
  };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });

  pick.addEventListener('change', () => {
    const id = pick.value, m = location.hash.match(/^#(learn|quiz)-(p1|p2|cm|em)-/);
    FB.setCourse(id);
    // A page about one unit of the old course has nothing to show for the new one.
    if (m) FB.go(m[1] === 'learn' ? '#learn' : '#quiz');
  });

  function start(saved) {
    FB.store.loadLocal();
    if (saved && saved.session) FB.session = saved.session;
    showLang(FB.store.s.prefs.lang || (/^uz/i.test(navigator.language || '') ? 'uz' : 'en'));
    FB.setCourse(FB.courses[FB.store.s.course.id] ? FB.store.s.course.id : FB.courseOrder[0], true);
    root.addEventListener('hashchange', FB.route);
    FB.route();
    if (saved && saved.y) root.scrollTo(0, saved.y);
    if (FB.cloud) FB.cloud.start();
  }
  const hot = root.claude && root.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => { FB.store.flush(); return { session: FB.session, y: root.scrollY }; });
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
})(typeof globalThis !== 'undefined' ? globalThis : this);

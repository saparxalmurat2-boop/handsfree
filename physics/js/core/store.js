/* Everything the app remembers, in one JSON object.
   Saved to this browser at once. cloud.js also mirrors it to the reader's own
   private document where the page is published with a database, so each record
   carries the time it changed and merge() can combine two devices. */
(function (root) {
  'use strict';
  const FB = root.FB;
  const KEY = 'freebody.v1';

  const blank = () => ({
    v: 1,
    course: { id: 'cm', t: 0 },
    topics: {},   // topic key -> {r: rating, n, c, t, h: half-life in days}
    items: {},    // question id -> {n, c, t, due, ivl, why: last mistake}
    days: {},     // 2026-12-25 -> {device: [answered, correct]}
    lessons: {},  // lesson id -> {s: {section: time}, t}
    labs: {},     // lab id -> {m: {challenge: time}, t}
    gym: {},      // trainer scenario id -> {n, best, t}
    frq: {},      // question id -> {score, max, ans, t}
    exams: {},    // exam id -> finished exam summary
    prefs: { t: 0, mode: 'type' },
    wiped: 0,     // when progress was last erased: anything older stays gone
    run: null,    // an exam in progress on this device
  });

  let state = blank();
  let device = 'd0';
  let storage = null;
  const subs = new Set();
  let timer = 0;

  try {
    storage = root.localStorage;
    storage.getItem(KEY);
  } catch (e) { storage = null; } // private windows and some embeds refuse storage

  function adopt(obj) {
    if (!obj || typeof obj !== 'object' || obj.v !== 1) return false;
    state = Object.assign(blank(), obj);
    return true;
  }

  function loadLocal() {
    if (!storage) return false;
    try {
      device = storage.getItem(KEY + '.device') || 'd' + FB.newSeed().toString(36);
      storage.setItem(KEY + '.device', device);
      return adopt(JSON.parse(storage.getItem(KEY)));
    } catch (e) { return false; }
  }

  function flush() {
    clearTimeout(timer); timer = 0;
    if (!storage) return;
    try { storage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* full or refused: keep going in memory */ }
  }

  function changed(local) {
    if (!timer) timer = setTimeout(flush, 200);
    subs.forEach(f => f(local));
  }

  const newer = (a, b) => (!a ? b : !b ? a : (b.t || 0) > (a.t || 0) ? b : a);

  /** A state without what was recorded before progress was erased on another device. */
  function since(s, w) {
    if ((s.wiped || 0) >= w) return s;
    const out = Object.assign({}, s, { wiped: w, days: {} });
    for (const map of ['topics', 'items', 'gym', 'frq', 'exams', 'lessons', 'labs']) out[map] = Object.fromEntries(Object.entries(s[map] || {}).filter(([, x]) => (x.t || 0) > w));
    return out;
  }

  /** Combine two saved states. Safe to repeat: merging the same thing twice changes nothing. */
  function merge(a, b) {
    if (!b || b.v !== 1) return a;
    const w = Math.max(a.wiped || 0, b.wiped || 0); a = since(a, w); b = since(b, w);
    const out = Object.assign(blank(), a);
    out.course = newer(a.course, b.course);
    out.prefs = newer(a.prefs, b.prefs);
    for (const map of ['topics', 'items', 'gym', 'frq', 'exams']) {
      out[map] = Object.assign({}, a[map]);
      for (const k in b[map] || {}) out[map][k] = newer(out[map][k], b[map][k]);
    }
    for (const [map, inner] of [['lessons', 's'], ['labs', 'm']]) {
      out[map] = Object.assign({}, a[map]);
      for (const k in b[map] || {}) {
        const x = out[map][k], y = b[map][k];
        out[map][k] = x ? { [inner]: Object.assign({}, y[inner], x[inner]), t: Math.max(x.t || 0, y.t || 0) } : y;
      }
    }
    // Each device counts its own answers, so a day's total never double-counts.
    out.days = {};
    for (const d of new Set([...Object.keys(a.days || {}), ...Object.keys(b.days || {})])) {
      const x = (a.days || {})[d] || {}, y = (b.days || {})[d] || {};
      out.days[d] = Object.assign({}, x);
      for (const dev in y) if (!x[dev] || y[dev][0] > x[dev][0]) out.days[d][dev] = y[dev];
    }
    out.run = a.run; // an exam in progress stays on the device it was started on
    return out;
  }

  FB.store = {
    get s() { return state; },
    get device() { return device; },
    get persistent() { return !!storage; },
    blank, merge, adopt, loadLocal, flush,
    /** Mutate through here so the change is saved and views hear about it. */
    set(fn) { fn(state); changed(true); },
    /** Take in a copy from another device. */
    absorb(other) { state = merge(state, other); changed(false); },
    on(fn) { subs.add(fn); return () => subs.delete(fn); },
    reset() { state = Object.assign(blank(), { course: state.course, prefs: state.prefs, wiped: Date.now() }); flush(); changed(true); },
  };
  if (root.addEventListener) {
    root.addEventListener('pagehide', flush);
    if (root.document) document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);

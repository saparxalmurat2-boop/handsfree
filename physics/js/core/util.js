/* Shared helpers. Every file in this app hangs its exports on one global, FB,
   so the page runs from a plain file:// open as well as from a server, and the
   same files load in Node for the tests. */
(function (root) {
  'use strict';
  const FB = root.FB = root.FB || {};

  // ---------- DOM ----------
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function apply(node, props) {
    for (const k in props) {
      const v = props[k];
      if (v == null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else if (k === 'html') node.innerHTML = v; // only ever given output of FB.md or our own SVG
      else if (k === 'text') node.textContent = v;
      else if (k === 'style' && typeof v === 'object') for (const p in v) node.style.setProperty(p, v[p]);
      else if (k === 'class') node.setAttribute('class', ((node.getAttribute('class') || '') + ' ' + v).trim());
      else if (v === true) node.setAttribute(k, '');
      else node.setAttribute(k, v);
    }
  }

  function append(node, kids) {
    for (const kid of kids) {
      if (kid == null || kid === false) continue;
      if (Array.isArray(kid)) append(node, kid);
      else node.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
  }

  function parseTag(tag) {
    const m = tag.match(/^([a-z0-9-]*)((?:[.#][\w-]+)*)$/i);
    const out = { name: m[1] || 'div', cls: [], id: null };
    (m[2].match(/[.#][\w-]+/g) || []).forEach(p => p[0] === '.' ? out.cls.push(p.slice(1)) : out.id = p.slice(1));
    return out;
  }

  function isProps(x) { return x && typeof x === 'object' && !x.nodeType && !Array.isArray(x); }

  /** h('button.primary', {onclick}, 'Go') */
  FB.h = function (tag, props, ...kids) {
    const t = parseTag(tag);
    const node = document.createElement(t.name);
    if (t.id) node.id = t.id;
    if (t.cls.length) node.className = t.cls.join(' ');
    if (isProps(props)) apply(node, props); else if (props !== undefined) kids.unshift(props);
    append(node, kids);
    return node;
  };

  /** Same, in the SVG namespace. */
  FB.s = function (tag, props, ...kids) {
    const t = parseTag(tag);
    const node = document.createElementNS(SVG_NS, t.name);
    if (t.id) node.id = t.id;
    if (t.cls.length) node.setAttribute('class', t.cls.join(' '));
    if (isProps(props)) apply(node, props); else if (props !== undefined) kids.unshift(props);
    append(node, kids);
    return node;
  };

  FB.clear = node => { while (node.firstChild) node.firstChild.remove(); return node; };
  FB.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- numbers ----------
  FB.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  FB.lerp = (a, b, t) => a + (b - a) * t;
  FB.RAD = Math.PI / 180;

  /** Trim floating noise: 0.30000000000000004 -> 0.3 */
  FB.tidy = x => +(+x).toPrecision(10);

  /** Plain decimal with up to dp places and no trailing zeros. */
  FB.dec = (x, dp = 3) => String(+(+x).toFixed(dp));

  /** Split into mantissa and exponent, rounded to n significant figures. */
  FB.sci = function (x, n = 3) {
    if (x === 0) return { m: '0', e: 0 };
    const [m, e] = x.toExponential(n - 1).split('e');
    return { m, e: +e };
  };

  function plain(x, n) {
    if (x === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(+x.toPrecision(n))));
    return x.toFixed(FB.clamp(n - 1 - e, 0, 12));
  }
  const usesSci = (x, n) => { const a = Math.abs(+x.toPrecision(n)); return a !== 0 && (a < 0.01 || a >= 1e5); };

  /** TeX for a computed number at n significant figures. */
  FB.texNum = function (x, n = 3) {
    if (!isFinite(x)) return '\\infty';
    if (!usesSci(x, n)) return plain(x, n);
    const s = FB.sci(x, n);
    return `${s.m}\\times 10^{${s.e}}`;
  };

  /** TeX for a given number: as short as it can be written. */
  FB.texGiven = function (x) {
    x = FB.tidy(x);
    const a = Math.abs(x);
    if (a !== 0 && (a < 0.001 || a >= 1e5)) {
      const [m, e] = x.toExponential().split('e');
      const mm = FB.dec(+m, 4);
      return mm === '1' ? `10^{${+e}}` : `${mm}\\times 10^{${+e}}`;
    }
    return FB.dec(x, 6);
  };

  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  /** Unicode text for a computed number, for readouts and plain labels. */
  FB.txtNum = function (x, n = 3) {
    if (!isFinite(x)) return '∞';
    let s;
    if (!usesSci(x, n)) s = plain(x, n);
    else { const p = FB.sci(x, n); s = `${p.m} × 10${String(p.e).replace(/[-0-9]/g, c => SUP[c])}`; }
    return s.replace('-', '−');
  };

  // ---------- units ----------
  const UNIT = {
    '': '', '%': '\\%', '°': '^\\circ', 'Ω': '\\ \\Omega', '°C': '\\ ^\\circ\\mathrm{C}',
  };
  /** TeX for a unit written like m/s^2, N·m, μC, J/(kg·K). */
  FB.texUnit = function (u) {
    if (!u) return '';
    if (u in UNIT) return UNIT[u];
    return '\\ \\mathrm{' + u.replace(/·/g, '{\\cdot}').replace(/μ/g, '\\mu ').replace(/Ω/g, '\\Omega ')
      .replace(/\^(-?\d+)/g, '^{$1}').replace(/%/g, '\\%') + '}';
  };
  /** $12\ \mathrm{m/s}$ for a given quantity, dollars included. */
  FB.Q = (x, u) => `$${FB.texGiven(x)}${FB.texUnit(u)}$`;
  /** $12.3\ \mathrm{m/s}$ for a computed quantity at n significant figures. */
  FB.A = (x, u, n = 3) => `$${FB.texNum(x, n)}${FB.texUnit(u)}$`;
  /** Same without the dollars, to embed in a larger expression. */
  FB.q = (x, u) => FB.texGiven(x) + FB.texUnit(u);
  FB.a = (x, u, n = 3) => FB.texNum(x, n) + FB.texUnit(u);
  FB.txtUnit = u => !u ? '' : (u === '°' || u === '%' ? u : ' ' + u.replace(/\^(-?\d+)/g, (_, d) => d.replace(/[-0-9]/g, c => SUP[c])));

  // ---------- seeded randomness ----------
  /** mulberry32 with helpers. The same seed always rebuilds the same problem. */
  FB.rng = function (seed) {
    let a = seed >>> 0;
    const next = () => {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    return {
      next,
      float: (lo, hi) => lo + (hi - lo) * next(),
      int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
      /** A value from lo to hi in even steps, free of floating noise. */
      step: (lo, hi, by) => FB.tidy(lo + by * Math.floor(next() * (Math.round((hi - lo) / by) + 1))),
      pick: arr => arr[Math.floor(next() * arr.length)],
      shuffle(arr) {
        const o = arr.slice();
        for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
        return o;
      },
      gauss: () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()),
    };
  };
  FB.newSeed = () => (Math.random() * 0xffffffff) >>> 0;

  // ---------- dates, always in the reader's own time zone ----------
  FB.dayKey = function (d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  FB.fromDayKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  FB.daysBetween = (a, b) => Math.round((FB.fromDayKey(b) - FB.fromDayKey(a)) / 864e5);
  FB.longDate = k => FB.fromDayKey(k).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  FB.clock = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  FB.plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;

  FB.reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* Two languages, English and Uzbek.

   Text written for this app comes in pairs, FB.t(english, uzbek), and is picked
   when it is shown. Content files are functions of t, so a lesson or a question
   can be built in either language, and a question can be flipped to English
   (the exam is in English) without losing its numbers.

   The short labels that repeat all over the labs go through a word list
   instead: FB.tr('Launch speed'). Numbers in them don't matter: 'area = 5.2 m'
   is looked up as 'area = # m'. */
(function (root) {
  'use strict';
  const FB = root.FB, words = new Map(), made = new Set(), NUM = /[−-]?\d+(?:\.\d+)?/g,
    // 'N·m', '5.2 kPa', '12,300 km': units read the same in both languages.
    UNIT = /^(?:kg|[ckmnpμ]?m|k?Pa|[kM]?eV|[kMμmnp]?[CFJNWVATHK]|[mk]?Hz|rad|atm|m?Wb|mol|min|s|h|u|g|L|mg)$/, UNITS = { test: s => (s.match(/[A-Za-zμ]+/g) || []).every(w => UNIT.test(w)) };
  FB.lang = 'en';

  /** The Uzbek letters oʻ and gʻ and the tutuq belgisi are typed with a plain ' and shown properly. Math is left alone. */
  const fix = s => s.split(/(\$\$[\s\S]+?\$\$|\$[^$]+?\$)/g).map((p, i) => i % 2 ? p : p.replace(/([oOgG])'/g, '$1‘').replace(/'/g, '’')).join('');

  FB.t = (en, uz) => FB.lang === 'uz' && uz !== undefined ? fix(uz) : en;

  FB.addWords = list => { for (const k in list) { const v = fix(list[k]); words.set(k, v); made.add(v.replace(NUM, '#')); } };
  FB.tr = function (s) {
    if (FB.lang !== 'uz' || typeof s !== 'string' || !/[A-Za-z]{2}/.test(s) || UNITS.test(s)) return s;
    const key = s.trim(), hit = words.get(key); if (hit !== undefined) return s.replace(key, () => hit);
    const n = [], k = key.replace(NUM, m => (n.push(m), '#')), form = n.length ? words.get(k) : undefined;
    if (form !== undefined) { let i = 0; return s.replace(key, () => form.replace(/#(\d)?/g, (_, d) => n[d ? d - 1 : i++])); }
    const unit = key.match(/^(.+?)( \([^()]*\))$/); if (unit && words.has(unit[1])) return words.get(unit[1]) + unit[2]; // 'Velocity (m/s)'
    if (key.includes(', ')) { const parts = key.split(', '), out = parts.map(p => FB.tr(p)); if (out.every((p, i) => p !== parts[i] || UNITS.test(p))) return out.join(', '); }
    if (FB.missing && !made.has(k.replace(/ \([^()]*\)$/, ''))) FB.missing.add(k); // the tests collect what has no translation yet
    return s;
  };

  /** Run fn with another language in force. */
  FB.withLang = function (lang, fn) { const was = FB.lang; FB.lang = lang; try { return fn(); } finally { FB.lang = was; } };
  /** Content built once per language, when first asked for. */
  FB.both = make => { const made = {}; return () => made[FB.lang] || (made[FB.lang] = make(FB.t)); };

  const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  const DAYS = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'];
  FB.longDate = k => { const d = FB.fromDayKey(k); return FB.lang === 'uz' ? `${d.getFullYear()}-yil ${d.getDate()}-${MONTHS[d.getMonth()]}, ${DAYS[d.getDay()]}` : d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }); };
  FB.shortDate = at => { const d = new Date(at); return FB.lang === 'uz' ? `${d.getDate()}-${MONTHS[d.getMonth()]}` : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
})(typeof globalThis !== 'undefined' ? globalThis : this);

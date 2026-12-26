/* A small algebra engine: parse what a student types, show it back as proper
   math, and decide whether it is equivalent to the expected answer.

   Equivalence is tested numerically: both expressions are evaluated at many
   random points, so any correct form is accepted (sqrt(2gh), (2*g*h)^0.5, ...). */
(function (root) {
  'use strict';
  const T = (en, uz) => root.FB.t(en, uz);
  const FB = root.FB;

  const FUNCS = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
    sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
    sqrt: Math.sqrt, ln: Math.log, log: Math.log10, exp: Math.exp, abs: Math.abs,
  };
  const TRIG = new Set(['sin', 'cos', 'tan']);
  const ARC = new Set(['asin', 'acos', 'atan']);
  const ALIAS = { arcsin: 'asin', arccos: 'acos', arctan: 'atan' };

  const GREEK = {
    'α': 'alpha', 'β': 'beta', 'γ': 'gamma', 'δ': 'delta', 'ε': 'epsilon', 'η': 'eta', 'θ': 'theta', 'κ': 'kappa',
    'λ': 'lambda', 'μ': 'mu', 'µ': 'mu', 'ν': 'nu', 'π': 'pi', 'ρ': 'rho', 'σ': 'sigma', 'τ': 'tau', 'φ': 'phi',
    'ϕ': 'phi', 'ω': 'omega', 'Φ': 'Phi', 'Ω': 'Omega', 'Δ': 'Delta', 'ℓ': 'l', '∞': 'inf',
  };
  const GREEK_NAMES = new Set(['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'eta', 'theta', 'kappa', 'lambda', 'mu', 'nu', 'pi',
    'rho', 'sigma', 'tau', 'phi', 'omega', 'Phi', 'Omega', 'Delta']);
  const SUBDIG = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4' };
  const SUPDIG = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };

  function normalize(s) {
    return s
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, m => '^(' + [...m].map(c => SUPDIG[c]).join('') + ')')
      .replace(/[₀₁₂₃₄]/g, c => SUBDIG[c])
      .replace(/√/g, 'sqrt').replace(/[×·∙⋅]/g, '*').replace(/÷/g, '/').replace(/[−–—]/g, '-')
      .replace(/(\d)\s*[xX]\s*(?=10\s*\^)/g, '$1*')
      .replace(/[αβγδεηθκλμµνπρστφϕωΦΩΔℓ∞]/g, c => ' ' + GREEK[c] + ' ')
      .replace(/\*\*/g, '^').replace(/[[{]/g, '(').replace(/[\]}]/g, ')');
  }

  class ExprError extends Error {}

  /** Tokens: {t:'num'|'id'|'fn'|op, v} . `vars` lists the names that may appear. */
  function tokenize(src, vars) {
    const s = normalize(src);
    const names = [...vars].sort((a, b) => b.length - a.length);
    const fns = [...Object.keys(FUNCS), ...Object.keys(ALIAS)].sort((a, b) => b.length - a.length);
    const out = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      const num = s.slice(i).match(/^(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?/);
      if (num) {
        // "2e" followed by no digits is 2 times e, which the regex already leaves alone.
        out.push({ t: 'num', v: parseFloat(num[0]) }); i += num[0].length; continue;
      }
      if ('+-*/^()|'.includes(c)) { out.push({ t: c }); i++; continue; }
      if (c === '_') { i++; continue; } // v_0 is v0
      if (/[A-Za-z]/.test(c)) {
        const rest = s.slice(i).replace(/_/g, '');
        const raw = s.slice(i);
        // Longest match wins between a known variable and a function name.
        const v = names.find(n => rest.startsWith(n));
        const f = fns.find(n => rest.toLowerCase().startsWith(n));
        const useF = f && (!v || f.length > v.length);
        const hit = useF ? f : v;
        if (!hit) {
          const word = rest.match(/^[A-Za-z]+\d*/)[0];
          throw new ExprError(T(`I don't know “${word}” here. Use: ${[...vars].filter(n => n !== 'pi').join(', ')}`, `“${word}” bu yerda noma'lum. Bularni ishlating: ${[...vars].filter(n => n !== 'pi').join(', ')}`));
        }
        // Consume the same letters from the raw text, skipping underscores.
        let used = 0, j = 0;
        while (used < hit.length) { if (raw[j] !== '_') used++; j++; }
        i += j;
        out.push(useF ? { t: 'fn', v: ALIAS[f] || f } : { t: 'id', v });
        continue;
      }
      throw new ExprError(T(`“${c}” isn't something I can read in an expression.`, `“${c}” belgisini ifodada o'qib bo'lmaydi.`));
    }
    return out;
  }

  function parse(src, vars = []) {
    const allowed = new Set([...vars, 'pi']);
    const toks = tokenize(src, allowed);
    let k = 0;
    const peek = () => toks[k];
    const eat = t => { if (!toks[k] || toks[k].t !== t) throw new ExprError(t === ')' ? T('A closing bracket is missing.', "Yopuvchi qavs yetishmayapti.") : T(`Expected “${t}”.`, `“${t}” bo'lishi kerak edi.`)); return toks[k++]; };
    const startsAtom = t => t && (t.t === 'num' || t.t === 'id' || t.t === 'fn' || t.t === '(');
    let inBars = 0;

    function sum() {
      let a = product();
      while (peek() && (peek().t === '+' || peek().t === '-')) { const op = toks[k++].t; a = { op, a, b: product() }; }
      return a;
    }
    function product() {
      let a = unary();
      for (;;) {
        const t = peek();
        if (t && (t.t === '*' || t.t === '/')) { k++; a = { op: t.t, a, b: unary() }; }
        else if (startsAtom(t) || (t && t.t === '|' && !inBars)) a = { op: '*', a, b: power(), imp: true };
        else return a;
      }
    }
    function unary() {
      const t = peek();
      if (t && t.t === '-') { k++; return { op: 'neg', a: unary() }; }
      if (t && t.t === '+') { k++; return unary(); }
      return power();
    }
    function power() {
      const base = atom();
      if (peek() && peek().t === '^') { k++; return { op: '^', a: base, b: unary() }; }
      return base;
    }
    /** sin 2theta means sin(2 theta): the argument runs until an operator, bracket or function. */
    function bareArg() {
      const t = peek();
      if (!t || !(t.t === 'num' || t.t === 'id')) throw new ExprError(T('A function needs something to act on, like sin(theta).', "Funksiyaga argument kerak, masalan sin(theta)."));
      let a = power();
      while (peek() && (peek().t === 'num' || peek().t === 'id')) a = { op: '*', a, b: power(), imp: true };
      return a;
    }
    function atom() {
      const t = peek();
      if (!t) throw new ExprError(T('The expression stops early.', "Ifoda tugallanmagan."));
      if (t.t === 'num') { k++; return { num: t.v }; }
      if (t.t === 'id') { k++; return { id: t.v }; }
      if (t.t === '(') { k++; const e = sum(); eat(')'); return e; }
      if (t.t === '|') { k++; inBars++; const e = sum(); inBars--; eat('|'); return { fn: 'abs', a: e }; }
      if (t.t === 'fn') {
        k++;
        let pow = null;
        if (peek() && peek().t === '^') { k++; pow = peek() && peek().t === '(' ? (k++, (() => { const e = sum(); eat(')'); return e; })()) : atomNumber(); }
        let arg;
        if (peek() && peek().t === '(') { k++; arg = sum(); eat(')'); } else arg = bareArg();
        const call = { fn: t.v, a: arg };
        if (!pow) return call;
        if (TRIG.has(t.v) && pow.op === 'neg' && pow.a.num === 1) return { fn: 'a' + t.v, a: arg }; // sin^-1
        return { op: '^', a: call, b: pow };
      }
      throw new ExprError(T(`Didn't expect “${t.t}” there.`, `“${t.t}” bu yerda ortiqcha.`));
    }
    function atomNumber() {
      let neg = false;
      if (peek() && peek().t === '-') { k++; neg = true; }
      const n = eat('num');
      return neg ? { op: 'neg', a: { num: n.v } } : { num: n.v };
    }

    if (!toks.length) throw new ExprError(T('Nothing typed yet.', "Hali hech narsa yozilmagan."));
    const tree = sum();
    if (k < toks.length) throw new ExprError(toks[k].t === ')' ? T('There is an extra closing bracket.', "Ortiqcha yopuvchi qavs bor.") : T('I lost track near the end of that.', "Ifodaning oxiri tushunarsiz."));
    return tree;
  }

  /** deg: trig takes and returns degrees (for the numeric answer box only). */
  function evaluate(n, env = {}, deg = false) {
    if ('num' in n) return n.num;
    if ('id' in n) {
      if (n.id in env) return env[n.id];
      if (n.id === 'pi') return Math.PI;
      return NaN;
    }
    if (n.fn) {
      const x = evaluate(n.a, env, deg);
      if (deg && TRIG.has(n.fn)) return FUNCS[n.fn](x * Math.PI / 180);
      if (deg && ARC.has(n.fn)) return FUNCS[n.fn](x) * 180 / Math.PI;
      return FUNCS[n.fn](x);
    }
    const a = evaluate(n.a, env, deg);
    if (n.op === 'neg') return -a;
    const b = evaluate(n.b, env, deg);
    switch (n.op) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/': return a / b;
      case '^': return Math.pow(a, b);
    }
    return NaN;
  }

  // ---------- back to TeX for the live preview ----------
  function nameTex(id, map) {
    if (map && map[id]) return map[id];
    if (GREEK_NAMES.has(id)) return '\\' + id;
    for (const g of GREEK_NAMES) if (id.startsWith(g) && id.length > g.length) return `\\${g}_{${id.slice(g.length)}}`;
    if (id.length === 1) return id;
    return `${id[0]}_{${id.slice(1)}}`;
  }
  const PREC = { '+': 1, '-': 1, '*': 2, neg: 2, '/': 2, '^': 3 };
  /** (-b)t/m is written -bt/m: the sign moves to the front. */
  function front(x) {
    if (x.op !== '*' && x.op !== '/') return x;
    const a = front(x.a);
    return a.op === 'neg' ? { op: 'neg', a: { op: x.op, a: a.a, b: x.b } } : x;
  }
  function toTex(n, map) {
    const go = (x, min) => {
      let s, p = 9; x = front(x);
      if ('num' in x) s = FB.texGiven(x.num);
      else if ('id' in x) s = nameTex(x.id, map);
      else if (x.fn) {
        const inner = go(x.a, 0);
        if (x.fn === 'sqrt') s = `\\sqrt{${inner}}`;
        else if (x.fn === 'abs') s = `\\left|${inner}\\right|`;
        else if (x.fn === 'exp') { s = `e^{${inner}}`; p = 3; }
        else if (ARC.has(x.fn)) s = `\\${x.fn.slice(1)}^{-1}\\!\\left(${inner}\\right)`;
        else s = `\\${x.fn}\\!\\left(${inner}\\right)`;
      } else if (x.op === 'neg') { s = '-' + go(x.a, 2); p = 1.5; }
      else if (x.op === '/') { s = `\\frac{${go(x.a, 0)}}{${go(x.b, 0)}}`; p = 4; }
      else if (x.op === '^') {
        // sin(x)^2 reads as sin^2(x)
        if (x.a.fn && TRIG.has(x.a.fn)) s = `\\${x.a.fn}^{${go(x.b, 0)}}\\!\\left(${go(x.a.a, 0)}\\right)`;
        else s = `{${go(x.a, 4.5)}}^{${go(x.b, 0)}}`;
        p = 3;
      } else if (x.op === '*') {
        const l = go(x.a, 2), r = go(x.b, 2.1);
        const dot = /^[\d.]/.test(r) || (/\d$/.test(l) && /^[\d.]/.test(r));
        s = l + (dot ? '\\cdot ' : '\\,') + r; p = 2;
      } else { s = `${go(x.a, 1)}${x.op}${go(x.b, x.op === '-' || front(x.b).op === 'neg' ? 1.6 : 1)}`; p = 1; }
      return p < min ? `\\left(${s}\\right)` : s;
    };
    return go(n, 0);
  }

  /** Are two trees the same function of vars? ranges: {name:[lo,hi]}; default 0.4 to 3. */
  function equivalent(t1, t2, vars, ranges = {}) {
    const r = FB.rng(20270503);
    let used = 0;
    for (let i = 0; i < 60 && used < 16; i++) {
      const env = {};
      for (const v of vars) { const [lo, hi] = ranges[v] || [0.4, 3]; env[v] = r.float(lo, hi); }
      const a = evaluate(t1, env), b = evaluate(t2, env);
      if (!isFinite(b)) continue; // outside the domain of the expected answer
      if (!isFinite(a)) return false;
      if (Math.abs(a - b) > 1e-7 * Math.max(1e-6, Math.abs(a), Math.abs(b))) return false;
      used++;
    }
    return used >= 6;
  }

  /** Which of the variables does a tree actually depend on? Drives the hint on a wrong answer. */
  function depends(tree, vars) {
    const seen = new Set();
    (function walk(n) { if (!n) return; if ('id' in n) seen.add(n.id); walk(n.a); walk(n.b); })(tree);
    return vars.filter(v => seen.has(v));
  }

  /** If the student is off by a constant factor, say which: 2, 1/2, -1 ... */
  function constantRatio(got, want, vars, ranges = {}) {
    const r = FB.rng(77);
    let ratio = null, n = 0;
    for (let i = 0; i < 40 && n < 10; i++) {
      const env = {};
      for (const v of vars) { const [lo, hi] = ranges[v] || [0.4, 3]; env[v] = r.float(lo, hi); }
      const a = evaluate(got, env), b = evaluate(want, env);
      if (!isFinite(a) || !isFinite(b) || b === 0) continue;
      const q = a / b;
      if (ratio === null) ratio = q; else if (Math.abs(q - ratio) > 1e-7 * Math.max(1, Math.abs(ratio))) return null;
      n++;
    }
    return n >= 5 ? ratio : null;
  }

  FB.expr = { parse, evaluate, toTex, equivalent, depends, constantRatio, ExprError, nameTex };
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* Questions: turning a definition from the bank into something to answer, and
   judging the answer.

   Three kinds of definition:
     generated   {gen(r, g) -> {stem, ans, unit, wrong, steps, ...}}  new numbers every time
     symbolic    {vars, ans: 'g*sin(theta)', wrong: [[expr, why]], ...}
     conceptual  {ok, no: [[choice, why], ...], why}
   A generated answer that counts something (protons, spectral lines) has
   `count: true`: only the exact number is right.
   `wrong` lists the values that common mistakes produce, each with the reason,
   so a wrong number can be answered with "you used sine where it needs cosine"
   and not just "incorrect". */
(function (root) {
  'use strict';
  const FB = root.FB, T = FB.t;

  /**
   * Register questions: FB.addQuestions(t => [...]), with t(english, uzbek) around the words.
   * The list is built once per language. Default difficulty is 2 on a 1 to 5 scale.
   */
  const makers = [];
  FB.addQuestions = make => { makers.push(make); banks = bankMaker(); };
  const bankMaker = () => FB.both(t => {
    const list = makers.flatMap(m => m(t)), byId = {};
    for (const q of list) {
      if (byId[q.id]) throw new Error('duplicate question id ' + q.id);
      q.kind = q.gen ? 'num' : q.vars ? 'expr' : 'mcq'; q.d = q.d || 2; byId[q.id] = q;
    }
    return { list, byId };
  });
  let banks = bankMaker();
  Object.defineProperties(FB, { bank: { get: () => banks().list }, bankById: { get: () => banks().byId } });

  const TOL = 0.02;
  const near = (x, y, tol) => Math.abs(x - y) <= tol * Math.abs(y) || (y === 0 && Math.abs(x) < 1e-9);
  const twoFigs = (x, y) => y !== 0 && +x.toPrecision(3) === +y.toPrecision(2);

  /**
   * Build an instance. mode 'type' asks for a typed answer where the question
   * allows it; 'choice' turns every question into four options, as on the exam.
   */
  const make = (id, seed, mode = 'type', lang = FB.lang) => FB.withLang(lang, () => {
    const q = FB.bankById[id];
    if (!q) return null;
    const inst = { id, seed, q, lang, topics: q.topics, d: q.d, skill: q.skill, kind: q.kind };
    if (q.kind === 'num') {
      Object.assign(inst, q.gen(FB.rng(seed), 9.8));
      const alt = q.gen(FB.rng(seed), 10).ans;
      if (!near(alt, inst.ans, 1e-9)) inst.alt = alt; // the exam takes g = 10 as well as 9.8
      if (mode === 'choice') toChoices(inst);
    } else if (q.kind === 'expr') {
      Object.assign(inst, {
        stem: q.stem, fig: q.fig, vars: q.vars, ans: q.ans, lhs: q.lhs, wrong: q.wrong || [],
        steps: q.steps, names: q.names, ranges: q.ranges || {},
      });
      if (mode === 'choice') toChoices(inst);
    } else {
      Object.assign(inst, { stem: q.stem, fig: q.fig, why: q.why, steps: q.steps });
      const all = [{ text: q.ok, ok: true }, ...q.no.map(([text, why]) => ({ text, why }))];
      inst.choices = q.keep ? q.keep.map(i => all[i]) : FB.rng(seed ^ 0x5bd1).shuffle(all);
    }
    return inst;
  });

  function toChoices(inst) {
    const r = FB.rng(inst.seed ^ 0x9e37);
    if (inst.q.kind === 'num') {
      const n = inst.sf || 3;
      const show = x => `$${FB.texNum(x, n)}${FB.texUnit(inst.unit)}$`;
      const taken = [inst.ans];
      const opts = [];
      const add = (x, why) => {
        if (opts.length >= 3 || !isFinite(x) || (inst.count && x < 0) || taken.some(t => near(x, t, inst.count ? 1e-6 : 0.05) || show(x) === show(t))) return;
        taken.push(x);
        opts.push({ text: show(x), why, val: x });
      };
      for (const [x, why] of r.shuffle(inst.wrong || [])) add(x, why);
      if (inst.count) for (const d of r.shuffle([-2, -1, 1, 2])) add(inst.ans + d, '');
      for (const f of r.shuffle([2, 0.5, 1.5, Math.SQRT2, 0.71, 3])) add(inst.ans * f, '');
      inst.choices = [{ text: show(inst.ans), ok: true, val: inst.ans }, ...opts].sort((a, b) => a.val - b.val);
    } else {
      const tex = e => `$${FB.expr.toTex(FB.expr.parse(e, inst.vars), inst.names)}$`;
      const opts = r.shuffle(inst.wrong).slice(0, 3).map(([e, why]) => ({ text: tex(e), why }));
      inst.choices = r.shuffle([{ text: tex(inst.ans), ok: true }, ...opts]);
    }
    inst.kind = 'mcq';
  }

  /** The answer, formatted. */
  function answerTex(inst) {
    if (inst.choices) return inst.choices.find(c => c.ok).text;
    if (inst.kind === 'num') return `$${inst.count ? inst.ans : FB.texNum(inst.ans, inst.sf || 3)}${FB.texUnit(inst.unit)}$`;
    return `$${inst.lhs ? inst.lhs + ' = ' : ''}${FB.expr.toTex(FB.expr.parse(inst.ans, inst.vars), inst.names)}$`;
  }

  const FACTORS = [
    [2, 'twice', '2 marta katta'], [0.5, 'half', '2 marta kichik'], [4, 'four times', '4 marta katta'], [0.25, 'a quarter of', '4 marta kichik'], [Math.PI, 'π times', 'π marta katta'], [1 / Math.PI, '1/π of', 'π marta kichik'],
    [2 * Math.PI, '2π times', '2π marta katta'], [1 / (2 * Math.PI), '1/2π of', '2π marta kichik'], [Math.SQRT2, '√2 times', '√2 marta katta'], [Math.SQRT1_2, '1/√2 of', '√2 marta kichik'],
    [3, 'three times', '3 marta katta'], [1 / 3, 'a third of', '3 marta kichik'],
  ];

  function judgeNumber(inst, text, deg) {
    let x;
    try { x = FB.expr.evaluate(FB.expr.parse(text, []), {}, deg); } catch (e) { return { error: e.message }; }
    if (!isFinite(x)) return { error: T('That doesn’t come out to a number.', "Bu ifoda son bermaydi.") };
    const targets = inst.alt === undefined ? [inst.ans] : [inst.ans, inst.alt];
    if (targets.some(t => inst.count ? near(x, t, 1e-6) : near(x, t, TOL) || twoFigs(x, t))) return { ok: true, value: x };
    const hit = (inst.wrong || []).find(([w]) => near(x, w, inst.count ? 1e-6 : 0.015));
    if (hit && hit[1]) return { ok: false, value: x, why: hit[1], known: true };
    if (inst.count) return { ok: false, value: x };
    if (targets.some(t => near(-x, t, TOL))) {
      return { ok: false, value: x, known: true, why: T('The size is right but the sign is wrong. Go back to which direction you called positive.', "Kattaligi to'g'ri, ishorasi xato. Qaysi yo'nalishni musbat deb olganingizni qayta ko'ring.") };
    }
    for (const t of targets) {
      const e = Math.log10(Math.abs(x / t));
      if (Math.abs(e - Math.round(e)) < 0.008 && Math.round(e) !== 0) {
        return { ok: false, value: x, known: true, why: T(`The digits are right but you're off by a factor of $10^{${Math.round(e)}}$. Check the unit prefixes and powers of ten.`, `Raqamlar to'g'ri, lekin javob $10^{${Math.round(e)}}$ marta farq qiladi. Birliklarning old qo'shimchalari va o'nning darajalarini tekshiring.`) };
      }
    }
    for (const [f, name, uz] of FACTORS) {
      if (targets.some(t => near(x, t * f, 0.012))) {
        return { ok: false, value: x, known: true, why: T(`That's ${name} the right value, so the method is probably close. Look for a dropped or extra constant.`, `Bu to'g'ri qiymatdan ${uz}, demak usul to'g'riga yaqin. Tushib qolgan yoki ortiqcha o'zgarmas ko'paytuvchini qidiring.`) };
      }
    }
    return { ok: false, value: x };
  }

  function judgeExpr(inst, text) {
    let got;
    try { got = FB.expr.parse(text, inst.vars); } catch (e) { return { error: e.message }; }
    const want = FB.expr.parse(inst.ans, inst.vars);
    const { equivalent, constantRatio, depends } = FB.expr;
    if (equivalent(got, want, inst.vars, inst.ranges)) return { ok: true };
    const hit = (inst.wrong || []).find(([w]) => equivalent(got, FB.expr.parse(w, inst.vars), inst.vars, inst.ranges));
    if (hit) return { ok: false, why: hit[1], known: true };
    const q = constantRatio(got, want, inst.vars, inst.ranges);
    if (q !== null) {
      if (Math.abs(q + 1) < 1e-6) return { ok: false, why: T('Right form, wrong sign.', "Ko'rinishi to'g'ri, ishorasi xato."), known: true };
      const f = FACTORS.find(([v]) => Math.abs(v - q) < 1e-5 * v);
      return { ok: false, known: true, why: T(`Every variable is in the right place. You're off by a constant: yours is ${f ? f[1] : FB.txtNum(q, 3) + ' times'} the right expression.`, `Barcha o'zgaruvchilar o'z joyida, faqat o'zgarmas ko'paytuvchi xato: sizning ifodangiz to'g'risidan ${f ? f[2] : FB.txtNum(q, 3) + ' marta farq qiladi'}.`) };
    }
    const a = depends(got, inst.vars), b = depends(want, inst.vars);
    const missing = b.filter(v => !a.includes(v)), extra = a.filter(v => !b.includes(v));
    const nm = v => `$${FB.expr.nameTex(v, inst.names)}$`;
    if (missing.length) return { ok: false, why: T(`The answer has to depend on ${missing.map(nm).join(' and ')}, and yours doesn't.`, `Javob bunga ham bog'liq bo'lishi kerak: ${missing.map(nm).join(', ')}. Sizning ifodangizda u yo'q.`) };
    if (extra.length) return { ok: false, why: T(`${extra.map(nm).join(' and ')} should cancel out. Look for where it divides away.`, `Bu qisqarib ketishi kerak: ${extra.map(nm).join(', ')}. Qayerda qisqarishini qidiring.`) };
    return { ok: false };
  }

  /** resp: a choice index for 'mcq', otherwise the typed text. */
  function judge(inst, resp, opts = {}) {
    if (inst.kind === 'mcq') {
      const c = inst.choices[resp];
      return c.ok ? { ok: true } : { ok: false, why: c.why, known: !!c.why };
    }
    return inst.kind === 'num' ? judgeNumber(inst, resp, opts.deg !== false) : judgeExpr(inst, resp);
  }

  FB.quiz = { make, judge, answerTex };
})(typeof globalThis !== 'undefined' ? globalThis : this);

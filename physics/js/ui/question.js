/* One question on the page: answer it, find out which mistake was made, try
   again, work through the steps, and watch it play out in a lab. */
(function (root) {
  'use strict';
  const FB = root.FB, T = FB.t, { h } = FB;
  const LETTERS = 'ABCD';
  const cross = () => FB.s('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', width: 14, height: 14, stroke: 'currentColor', 'stroke-width': 2, fill: 'none' }, FB.s('path', { d: 'M3 3l10 10M13 3 3 13' }));

  /**
   * The part you answer with, shared by practice and timed exams.
   * Returns {node, get() -> choice index | text | null, set(v), say(inst) to change its language}.
   */
  FB.answerBox = function (inst, onChange = () => {}, onEnter = () => {}) {
    if (inst.kind === 'mcq') {
      let sel = null; const out = new Set();
      const rows = inst.choices.map((c, i) => {
        const text = FB.i(c.text);
        const main = h('button.main', { role: 'radio', 'aria-checked': 'false', onclick() { if (row.classList.contains('locked')) return; out.delete(i); pick(i); onChange(sel); } }, h('b', LETTERS[i]), text);
        const x = h('button.x', { 'aria-label': T(`Cross out ${LETTERS[i]}`, `${LETTERS[i]} variantni o'chirish`), 'aria-pressed': 'false', onclick() { if (row.classList.contains('locked')) return; if (out.has(i)) out.delete(i); else { out.add(i); if (sel === i) { pick(null); onChange(null); } } show(); } }, cross());
        const row = h('div.opt', main, x); row.main = main; row.x = x; row.text = text; return row;
      });
      const show = () => rows.forEach((r, i) => { r.classList.toggle('sel', sel === i); r.classList.toggle('out', out.has(i)); r.main.setAttribute('aria-checked', String(sel === i)); r.x.setAttribute('aria-pressed', String(out.has(i))); });
      const pick = i => { sel = i; show(); };
      return { node: h('div.opts', { role: 'radiogroup', 'aria-label': T('Choices', 'Variantlar') }, rows), get: () => sel, set: pick, rows, deg: true, say: o => rows.forEach((r, i) => { r.text.innerHTML = FB.mdi(o.choices[i].text); }) };
    }
    const isExpr = inst.kind === 'expr', state = { deg: true };
    const input = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': isExpr ? T('Your expression', 'Sizning ifodangiz') : T('Your answer', 'Sizning javobingiz'), placeholder: isExpr ? T('Type an expression', 'Ifodani yozing') : T('A number, or a calculation', 'Son yoki hisob ifodasi'), inputmode: isExpr ? 'text' : null });
    const preview = h('div.preview', { 'aria-live': 'polite' });
    const degB = h('div.seg', { hidden: true, role: 'group', 'aria-label': T('Angle unit', 'Burchak birligi') }, [T('Degrees', 'Gradus'), T('Radians', 'Radian')].map((t, i) => h('button', { 'aria-pressed': String(!i), onclick() { state.deg = !i; [...degB.children].forEach((b, j) => b.setAttribute('aria-pressed', String(j === i))); look(); } }, t)));
    const look = () => {
      const v = input.value.trim(); preview.textContent = ''; degB.hidden = isExpr || !/sin|cos|tan/.test(v); if (!v) return;
      try {
        const e = FB.expr.parse(v, inst.vars || []);
        if (isExpr) preview.innerHTML = FB.tex(FB.expr.toTex(e, inst.names)); else if (!/^[-−+]?[\d.]+$/.test(v)) preview.innerHTML = FB.tex('= ' + FB.texNum(FB.expr.evaluate(e, {}, state.deg), 4) + FB.texUnit(inst.unit));
      } catch (err) { preview.innerHTML = `<span class="bad">${FB.esc(err.message)}</span>`; }
    };
    input.addEventListener('input', () => { look(); onChange(input.value); }); input.addEventListener('keydown', e => { if (e.key === 'Enter') onEnter(); });
    const put = s => { const a = input.selectionStart ?? input.value.length, b = input.selectionEnd ?? a; input.setRangeText(s, a, b, 'end'); if (s.endsWith('()')) input.setSelectionRange(a + s.length - 1, a + s.length - 1); input.focus(); look(); onChange(input.value); };
    const trig = isExpr && (inst.vars.some(v => /theta|phi|alpha/.test(v)) || /sin|cos|tan/.test(inst.ans));
    const keys = isExpr && h('div.keys', { role: 'group', 'aria-label': T('Symbols', 'Belgilar') }, inst.vars.map(v => h('button', { 'aria-label': v, onclick: () => put(v) }, FB.i('$' + FB.expr.nameTex(v, inst.names) + '$'))), [['√', 'sqrt()'], ['x²', '^2'], ['÷', '/'], ['( )', '()'], ...(trig ? [['sin', 'sin()'], ['cos', 'cos()'], ['tan', 'tan()']] : []), ...(/exp|ln/.test(inst.ans) ? [['eˣ', 'exp()'], ['ln', 'ln()']] : [])].map(([t, s]) => h('button', { onclick: () => put(s) }, t)));
    const node = h('div.stack-s', h('div.entry', inst.lhs && FB.i(`$${inst.lhs}=$`, 'span'), h('div.field', input, inst.unit && h('span.unit', FB.txtUnit(inst.unit).trim()))), h('div.row', preview, degB), keys);
    return { node, get: () => input.value.trim() || null, set(v) { input.value = v || ''; look(); }, say() {}, input, get deg() { return state.deg; } };
  };

  /** In Uzbek mode, a button that flips one question to English and back: the exam itself is in English. */
  FB.flip = function (onFlip) {
    if (FB.lang === 'en') return null;
    let lang = FB.lang;
    const b = h('button.linkish.small.flip', { onclick() { lang = lang === 'en' ? 'uz' : 'en'; b.textContent = lang === 'en' ? 'O‘zbekcha' : 'Inglizcha'; b.lang = lang === 'en' ? 'uz' : 'en'; onFlip(lang); } }, 'Inglizcha');
    return b;
  };

  /**
   * Ask one question in `host`. o: {id, seed, mode, reason, onNext, nextLabel, onAnswer(ok)}
   * Returns a cleanup function.
   */
  FB.ask = function (host, o) {
    const seed = o.seed ?? FB.newSeed(), build = lang => FB.quiz.make(o.id, seed, o.mode || FB.store.s.prefs.mode, lang);
    let inst = build(FB.lang), tries = 0, over = false, stopLab = null, stopTutor = null, live = null;
    // Everything that comes from the question itself is bound, so it can change language in place.
    const bound = [], bind = (node, f) => { bound.push([node, f]); node.innerHTML = f(); return node; };
    const line = (tag, f) => bind(h(tag), () => FB.mdi(f()));
    const say = lang => { inst = build(lang); box.say(inst); bound.forEach(([n, f]) => { n.innerHTML = f(); }); body.lang = lang; };
    const judge = v => FB.withLang(inst.lang, () => FB.quiz.judge(inst, v, { deg: box.deg }));

    const guess = h('input', { type: 'checkbox' }), says = h('div', { 'aria-live': 'polite' }), after = h('div.stack');
    const box = FB.answerBox(inst, () => { check.disabled = box.get() == null; }, () => submit());
    const check = h('button.btn.solid', { disabled: true, onclick: () => submit() }, T('Check', 'Tekshirish'));
    const skip = h('button.btn.quiet', { onclick: () => { if (!tries) record({ ok: false, why: '' }); finish(false, null); } }, T('I don’t know', 'Bilmayman'));
    const actions = h('div.row', check, skip, h('label.check', guess, T('This is a guess', 'Taxmin qilyapman')));
    const flip = FB.flip(say);
    const body = h('div.stack', bind(h('div.stem'), () => FB.md(inst.stem)), inst.fig && bind(h('div.fig'), () => inst.fig), box.node);
    const el = h('div.quiz', (o.reason || flip) && h('div.row.between', h('p.why', o.reason || ''), flip), body, actions, says, after);
    host.append(el);

    function record(res) { tries++; FB.learn.answer(inst, { ...res, guess: guess.checked }); if (o.onAnswer) o.onAnswer(!!res.ok); }
    function submit() {
      if (over) return; const v = box.get(); if (v == null) return;
      const r = judge(v);
      if (r.error) { says.replaceChildren(h('p.verdict.no', r.error)); return; }
      if (!tries) record(r); else tries++;
      if (r.ok) return finish(true, v);
      if (inst.kind === 'mcq') {
        const row = box.rows[v]; row.classList.remove('sel'); row.classList.add('miss', 'locked'); if (r.why) explain(v); box.set(null); check.disabled = true;
        if (box.rows.filter(x => !x.classList.contains('locked')).length < 2) return finish(false, v);
      }
      says.replaceChildren(h('div.verdict.no', { role: 'status' }, h('h3', T('Not quite.', 'Unchalik emas.')), inst.kind !== 'mcq' && line('p', () => judge(v).why || FB.withLang(inst.lang, () => T('That number doesn’t match a common slip, so check the setup first: which law applies, and to what object?', "Bu javob ko'p uchraydigan xatolarga o'xshamaydi, shuning uchun avval masalaning qo'yilishini tekshiring: qaysi qonun va qaysi jism uchun?"))),
        h('div.row', h('button.btn.small', { onclick() { says.replaceChildren(); if (box.input) { box.input.focus(); box.input.select(); } } }, T('Try again', 'Yana urinish')), h('button.btn.small.quiet', { onclick: () => finish(false, v) }, T('Show the answer', "Javobni ko'rsatish")))));
    }
    /** Why choice i is wrong, under the choice itself. */
    function explain(i) { const row = box.rows[i]; if (inst.choices[i].why && !row.querySelector('.fb')) row.append(h('div.fb', line('span', () => inst.choices[i].why))); }
    function finish(ok, v) {
      if (over) return; over = true; actions.remove();
      if (inst.kind === 'mcq') box.rows.forEach((row, i) => { row.classList.add('locked'); row.classList.remove('sel'); if (inst.choices[i].ok) row.classList.add('right'); });
      else { box.input.readOnly = true; box.node.querySelectorAll('.keys, .seg').forEach(x => x.remove()); }
      const first = ok && tries === 1, title = first ? (guess.checked ? T('Right. It will come back, since you guessed.', "To'g'ri. Taxmin qilganingiz uchun bu savol yana qaytadi.") : T('Right.', "To'g'ri.")) : ok ? T('Right this time.', "Endi to'g'ri.") : T('Here’s how it goes.', 'Yechimi mana bunday.');
      const total = (inst.steps || []).length, list = h('ol.steps'), more = h('button.btn.small', { onclick() { const i = list.children.length; list.append(bind(h('li'), () => FB.md(inst.steps[i]))); more.hidden = i + 1 >= total; more.textContent = T('Next step', 'Keyingi qadam'); } }, ok ? T('Show the working', "Yechimni ko'rsatish") : T('Next step', 'Keyingi qadam'));
      if (!ok && total) more.click();
      const others = inst.kind === 'mcq' && inst.choices.some((c, i) => !c.ok && c.why && !box.rows[i].querySelector('.fb')) && h('button.btn.small', { onclick() { inst.choices.forEach((c, i) => { if (!c.ok) explain(i); }); others.remove(); } }, T('Why not the others?', 'Boshqalari nega xato?'));
      const alt = inst.alt !== undefined && !ok ? () => FB.withLang(inst.lang, () => T(`, or $${FB.texNum(inst.alt, inst.sf || 3)}${FB.texUnit(inst.unit)}$ with $g=10\\ \\mathrm{m/s^2}$`, `, $g=10\\ \\mathrm{m/s^2}$ bilan esa $${FB.texNum(inst.alt, inst.sf || 3)}${FB.texUnit(inst.unit)}$`)) : () => '';
      says.replaceChildren(h('div.verdict' + (ok ? '.ok' : '.no'), { role: 'status' }, h('h3', title), inst.kind !== 'mcq' && (!ok || !total || inst.kind === 'expr') && line('p', () => FB.withLang(inst.lang, () => T('The answer is ', 'Javob: ')) + FB.quiz.answerTex(inst) + alt() + '.'), inst.why && bind(h('div.md'), () => FB.md(inst.why))));
      if (total) after.append(list);
      const see = inst.see || inst.q.see;
      const watch = see && FB.labs[see[0]] && h('button.btn.small', { onclick() { watch.remove(); const at = h('div.live'); after.append(at); stopLab = FB.mountLab(at, see[0], { compact: true, params: see[1] || {}, auto: true, ...(see[2] || {}) }); at.scrollIntoView({ block: 'nearest', behavior: FB.reducedMotion() ? 'auto' : 'smooth' }); } }, T('Watch it happen', "Simulyatsiyada ko'rish"));
      const again = inst.q.kind === 'num' && !first && h('button.btn.small', { onclick() { stop(); el.remove(); live = FB.ask(host, { ...o, seed: undefined, reason: T('Same idea, new numbers.', "O'sha g'oya, yangi sonlar.") }); } }, T('Again with new numbers', 'Yangi sonlar bilan qayta'));
      const tutor = FB.tutor && FB.tutor.button(() => FB.tutorContext(inst, v, ok), node => { after.append(node); stopTutor = node.stop; });
      const next = o.onNext && h('button.btn.solid', { onclick: () => o.onNext(ok && tries === 1) }, o.nextLabel || T('Next question', 'Keyingi savol'));
      after.append(h('div.row', next, total ? more : null, watch, others, again, tutor));
      if (next) next.focus({ preventScroll: true });
    }
    const keys = e => {
      if (over || inst.kind !== 'mcq' || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || o.quietKeys) return;
      const i = /^[a-d]$/i.test(e.key) ? e.key.toLowerCase().charCodeAt(0) - 97 : /^[1-4]$/.test(e.key) ? +e.key - 1 : -1;
      if (i >= 0 && box.rows[i] && !box.rows[i].classList.contains('locked')) { box.set(i); check.disabled = false; } else if (e.key === 'Enter' && box.get() != null && document.activeElement === document.body) submit();
    };
    document.addEventListener('keydown', keys);
    const stop = () => { document.removeEventListener('keydown', keys); if (stopLab) stopLab(); if (stopTutor) stopTutor(); if (live) live(); };
    return stop;
  };

  /** What the tutor is told about the question on screen. */
  FB.tutorContext = function (inst, v, ok) {
    const c = inst.choices, given = v == null ? '(left blank)' : c ? c[v].text : v;
    return { stem: inst.stem, choices: c && c.map((x, i) => `${LETTERS[i]}. ${x.text}`).join('\n'), answer: FB.quiz.answerTex(inst), given, ok, steps: (inst.steps || []).join('\n'), why: inst.why || '' };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

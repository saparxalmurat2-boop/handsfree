/* The two trainers: draw a free-body diagram and have every arrow checked, and
   turn a curved graph into a straight line to read a quantity off its slope.
   The checks are plain functions so the tests can run them without a page. */
(function (root) {
  'use strict';
  const FB = root.FB, T = FB.t, { h } = FB, RAD = Math.PI / 180;

  // ---------- free-body diagrams ----------
  const FORCES = {
    mg: ['mg', 'Gravity', "Og'irlik kuchi"], FN: ['F_N', 'Normal force', 'Normal kuch'], Ff: ['F_f', 'Friction', 'Ishqalanish kuchi'], FT: ['F_T', 'Tension', 'Taranglik kuchi'], F1: ['F_1', 'Left cord', 'Chap ip'], F2: ['F_2', 'Right cord', "O'ng ip"], FA: ['F_A', 'Push', 'Itarish kuchi'],
    Fb: ['F_b', 'Buoyant force', 'Arximed kuchi'], Fd: ['F_d', 'Drag', 'Qarshilik kuchi'], FE: ['F_E', 'Electric force', 'Elektr kuch'], FB: ['F_B', 'Magnetic force', 'Magnit kuch'], Fm: ['F_m', 'Force of motion', 'Harakat kuchi'], Fc: ['F_c', 'Centripetal force', 'Markazga intilma kuch'], ma: ['ma', '', ''],
  };
  const forceName = f => T(FORCES[f][1], FORCES[f][2]);
  const turn = (a, b) => { const d = ((a - b) % 360 + 540) % 360 - 180; return Math.abs(d); };

  /** Compare a drawing {force: {dir, len}} with a scenario. Returns [{ok, text, f}]. */
  function checkFbd(sc, drawn) {
    const out = [], sym = f => `$${FORCES[f][0]}$`;
    for (const [f, dir] of sc.want) {
      const d = drawn[f];
      if (!d) out.push({ ok: false, f, text: T(`Something is missing. What else touches the object or pulls on it from a distance?`, `Nimadir yetishmayapti. Jismga yana nima tegib turibdi yoki uni uzoqdan tortadi?`) });
      else if (turn(d.dir, dir) > 8) out.push({ ok: false, f, text: T(`${sym(f)} points the wrong way.`, `${sym(f)} yo'nalishi noto'g'ri.`) + ' ' + hint(f) });
      else out.push({ ok: true, f, text: T(`${sym(f)}: right direction.`, `${sym(f)}: yo'nalishi to'g'ri.`) });
    }
    for (const f in drawn) if (!sc.want.some(w => w[0] === f)) out.push({ ok: false, f, text: `${sym(f)}: ` + (sc.not && sc.not[f] || T('Nothing in this picture exerts it.', "Bu rasmda uni hosil qiladigan narsa yo'q.")) });
    if (out.every(x => x.ok)) {
      let X = 0, Y = 0, S = 0; for (const f in drawn) { const { dir, len } = drawn[f]; X += len * Math.cos(dir * RAD); Y += len * Math.sin(dir * RAD); S += len; }
      const net = Math.hypot(X, Y);
      let lengths = true;
      for (const [a, op, b, why] of sc.rel || []) { const p = drawn[a].len, q = drawn[b].len, good = op === '=' ? Math.abs(p - q) <= 10 : op === '<' ? p < q - 4 : p > q + 4; if (!good) { lengths = false; out.push({ ok: false, text: why }); } }
      if (lengths) {
        if (sc.net === null) out.push(net <= 0.07 * S + 4 ? { ok: true, text: T('The arrows add up to zero, as they must without acceleration.', "Strelkalar yig'indisi nol: tezlanish bo'lmaganda shunday bo'lishi kerak.") } : { ok: false, text: T('The velocity isn’t changing, so the arrows must add to zero. Yours don’t: look at the lengths, across and up and down.', "Tezlik o'zgarmayapti, demak strelkalar yig'indisi nol bo'lishi kerak. Sizniki unday emas: gorizontal va vertikal uzunliklarni solishtiring.") });
        else { const dir = Math.atan2(Y, X) / RAD; out.push(net > 0.06 * S && turn(dir, sc.net) <= 18 ? { ok: true, text: T('The arrows add up to a net force in the direction of the acceleration.', "Strelkalar yig'indisi tezlanish yo'nalishidagi natijaviy kuchni beradi.") } : { ok: false, text: T('The directions are right, but the arrows don’t add up to a net force along the acceleration. Adjust the lengths.', "Yo'nalishlar to'g'ri, lekin strelkalar yig'indisi tezlanish bo'ylab natijaviy kuch bermayapti. Uzunliklarni o'zgartiring.") }); }
      }
    }
    return out;
  }
  const hint = f => ({
    mg: () => T('Gravity always points straight down.', "Og'irlik kuchi doim tik pastga yo'nalgan."), FN: () => T('A surface pushes straight out from itself, at a right angle.', "Sirt o'zidan perpendikulyar tashqariga itaradi."), Ff: () => T('Friction runs along the surface, against the sliding that happens or would happen.', "Ishqalanish sirt bo'ylab, sodir bo'layotgan yoki bo'lishi mumkin bo'lgan sirpanishga qarshi yo'nalgan."),
    FT: () => T('A string can only pull, along itself.', "Ip faqat o'zi bo'ylab torta oladi."), Fb: () => T('It points up, toward lower pressure.', "U yuqoriga, bosim kamroq tomonga yo'nalgan."), Fd: () => T('Drag points against the motion.', "Qarshilik harakatga qarshi yo'nalgan."), FE: () => T('Along the field for a positive charge, against it for a negative one.', "Musbat zaryad uchun maydon bo'ylab, manfiy uchun unga qarshi."), FB: () => T('Use the right-hand rule.', "O'ng qo'l qoidasidan foydalaning."),
  }[f] || (() => T('A rope or a push acts along its own line.', "Arqon yoki itarish o'z chizig'i bo'ylab ta'sir qiladi.")))();

  function save(id, ok) { FB.store.set(s => { const g = s.gym[id] || { n: 0, best: 0 }; s.gym[id] = { n: g.n + 1, best: Math.max(g.best, ok ? 1 : 0), t: Date.now() }; }); }
  const credit = (sc, kind, first, ok) => FB.learn.answer({ topics: sc.topics, d: 3, kind }, { ok: first && ok, part: ok ? (first ? 1 : 0.6) : 0 });
  const mark = ok => FB.s('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' }, FB.s('path', { d: ok ? 'M2 8.5 6.2 13 14 3.5' : 'M3 3l10 10M13 3 3 13' }));
  const results = list => h('ul.marks', list.map(x => h('li.' + (x.ok ? 'y' : 'n'), mark(x.ok), h('span.sr', x.ok ? T('Right: ', "To'g'ri: ") : T('Wrong: ', 'Xato: ')), FB.i(x.text))));

  function fbd(host, sc, o) {
    const drawn = {}; let tries = 0, over = false, drag = null, ghosts = [];
    const C = 200, fit = v => FB.clamp(Math.round(v / 10) * 10, 30, 170);
    const seed = [...sc.id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7), names = FB.rng(seed).shuffle([...sc.want.map(w => w[0]), ...Object.keys(sc.not || {})]);
    const svg = FB.s('svg', { viewBox: '0 0 400 400', class: 'fx', role: 'group', 'aria-label': T('Drawing board. Drag the tip of an arrow, or use the arrow keys.', "Chizma maydoni. Strelka uchini suring yoki strelkali tugmalardan foydalaning.") });
    const chips = names.map(f => { const b = h('button.chip', { 'aria-pressed': 'false', onclick() { if (over) return; if (drawn[f]) delete drawn[f]; else drawn[f] = { dir: free(), len: 80 }; draw(); if (drawn[f]) { const t = svg.querySelector(`[data-f=${f}]`); if (t) t.focus({ preventScroll: true }); } } }, FB.i(`$${FORCES[f][0]}$`), forceName(f)); b.f = f; return b; });
    /** New arrows start where they give nothing away. */
    const free = () => [45, 135, 225, 315, 60, 150].find(a => !Object.values(drawn).some(d => turn(d.dir, a) < 14)) ?? 45;
    const arrow = (f, d, ghost) => {
      const g = d.dir * RAD, x = C + d.len * Math.cos(g), y = C - d.len * Math.sin(g), same = Object.keys(drawn).filter(k => turn(drawn[k].dir, d.dir) < 4), side = ghost ? 0 : (same.indexOf(f) - (same.length - 1) / 2) * 9, ox = -Math.sin(g) * side, oy = -Math.cos(g) * side;
      const inner = FB.fig.ar(C + ox, C + oy, x + ox, y + oy, { c: ghost ? 'k' : 'f', d: ghost, w: ghost ? 2 : 4 }) + FB.fig.tx(x + ox + 20 * Math.cos(g) + (side ? Math.sign(ox) * 12 : 0), y + oy - 20 * Math.sin(g), `$${FORCES[f][0]}$`);
      if (ghost) return FB.s('g', { opacity: 0.6, html: inner });
      const node = FB.s('g', { class: 'tip', tabindex: over ? -1 : 0, role: 'slider', 'data-f': f, 'aria-label': forceName(f) || 'ma', 'aria-valuemin': 0, 'aria-valuemax': 355, 'aria-valuenow': d.dir, 'aria-valuetext': T(`direction ${d.dir}°, length ${d.len / 10}`, `yo'nalish ${d.dir}°, uzunlik ${d.len / 10}`) });
      node.innerHTML = `<circle class="hit" cx="${x + ox}" cy="${y + oy}" r="26"/>` + inner;
      node.addEventListener('pointerdown', e => { if (over) return; drag = f; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
      node.addEventListener('keydown', e => {
        if (over) return; const k = e.key; if (k === 'ArrowLeft') d.dir = (d.dir + 5) % 360; else if (k === 'ArrowRight') d.dir = (d.dir + 355) % 360; else if (k === 'ArrowUp') d.len = fit(d.len + 10); else if (k === 'ArrowDown') d.len = fit(d.len - 10); else if (k === 'Delete' || k === 'Backspace') delete drawn[f]; else return;
        e.preventDefault(); draw(); const t = svg.querySelector(`[data-f=${f}]`); if (t) t.focus({ preventScroll: true });
      });
      return node;
    };
    let grid = ''; for (let v = 20; v < 400; v += 20) grid += `<path class="grid" d="M${v} 0V400M0 ${v}H400"/>`;
    function draw() {
      svg.innerHTML = grid; ghosts.forEach(g => svg.append(g)); for (const f in drawn) svg.append(arrow(f, drawn[f])); svg.insertAdjacentHTML('beforeend', `<circle cx="${C}" cy="${C}" r="8" fill="var(--ink)" pointer-events="none"/>`);
      chips.forEach(b => b.setAttribute('aria-pressed', String(!!drawn[b.f]))); check.disabled = !Object.keys(drawn).length;
    }
    svg.addEventListener('pointermove', e => {
      if (!drag) return; const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 400 - C, y = C - (e.clientY - b.top) / b.height * 400, d = drawn[drag]; if (!d || Math.hypot(x, y) < 12) return;
      d.dir = (Math.round(Math.atan2(y, x) / RAD / 5) * 5 + 360) % 360; d.len = fit(Math.hypot(x, y)); draw();
    });
    const drop = () => { drag = null; }; svg.addEventListener('pointerup', drop); svg.addEventListener('pointercancel', drop);
    const says = h('div', { 'aria-live': 'polite' });
    const check = h('button.btn.solid', { disabled: true, onclick() {
      tries++; const res = checkFbd(sc, drawn), ok = res.every(x => x.ok); if (tries === 1 || ok) { credit(sc, 'num', tries === 1, ok); save('fbd-' + sc.id, ok && tries === 1); }
      says.replaceChildren(h('div.stack-s', results(res))); if (ok) finish(true);
    } }, T('Check', 'Tekshirish'));
    const give = h('button.btn.quiet', { onclick() { if (!tries) { credit(sc, 'num', true, false); save('fbd-' + sc.id, false); } ghosts = sc.want.map(([f, dir, len]) => arrow(f, { dir, len }, true)); says.replaceChildren(); finish(false); draw(); } }, T('Show the answer', "Javobni ko'rsatish"));
    const actions = h('div.row', check, give);
    function finish(ok) {
      over = true; actions.remove(); chips.forEach(b => { b.disabled = true; });
      const next = o.onNext && h('button.btn.solid', { onclick: o.onNext }, T('Next one', 'Keyingisi'));
      says.append(h('div.verdict' + (ok ? '.ok' : '.no'), { style: { 'margin-top': '16px' } }, h('h3', ok ? T('That’s the diagram.', "Diagramma to'g'ri.") : T('The dashed arrows are the answer.', "Uzuq chiziqli strelkalar — javob.")), FB.p(sc.why)), h('div.row', { style: { 'margin-top': '14px' } }, next, h('button.btn.small', { onclick: () => { stop(); host.replaceChildren(); stop = fbd(host, sc, o); } }, T('Draw it again', 'Qaytadan chizish'))));
    }
    host.append(h('div.gym', h('div.intro.stack', !o.bare && h('h2', sc.title), FB.p(sc.stem), h('div.fig', { html: sc.fig })), h('div.board', svg), h('div.tools.stack', h('p.small.dim', T('Tap a force to add it, then drag its tip. Longer means stronger. Some of these don’t belong.', "Kuchni qo'shish uchun bosing, keyin uchini suring. Uzunroq — kuchliroq. Ba'zilari ortiqcha.")), h('div.chips', chips), actions, says)));
    draw(); let stop = () => {}; return () => stop();
  }

  // ---------- linearizing ----------
  const tr = {
    x: { f: v => v, s: s => s, u: u => u }, x2: { f: v => v * v, s: s => `${s}^2`, u: u => u && `${u}²` }, sqrt: { f: Math.sqrt, s: s => `\\sqrt{${s}}`, u: u => u && `√${u}` }, inv: { f: v => 1 / v, s: s => `1/${s}`, u: u => u && `1/${u}` }, inv2: { f: v => 1 / v / v, s: s => `1/${s}^2`, u: u => u && `1/${u}²` }, ln: { f: Math.log, s: s => `\\ln ${s}`, u: () => '' }, sin: { f: v => Math.sin(v * RAD), s: s => `\\sin${s}`, u: () => '' },
  };
  function linData(sc, seed) {
    const R = FB.rng(seed), p = sc.p(R), n = sc.noise ?? 0.012, pts = sc.xs.map(x => { const y = sc.rel(x, p) * (1 + n * FB.clamp(R.gauss(), -1.6, 1.6)); return [x, +y.toPrecision(3)]; });
    return { p, pts, truth: sc.ask[2](p) };
  }
  function fitLine(pts) { const n = pts.length, mx = pts.reduce((s, q) => s + q[0], 0) / n, my = pts.reduce((s, q) => s + q[1], 0) / n, b = pts.reduce((s, q) => s + (q[0] - mx) * (q[1] - my), 0) / pts.reduce((s, q) => s + (q[0] - mx) ** 2, 0); return { m: b, c: my - b * mx }; }
  const through = (pts, tx, ty) => pts.map(([x, y]) => [tr[tx].f(x), tr[ty].f(y)]);
  /** Axis limits and step that end on round numbers. */
  function axis(lo, hi) { if (lo > 0 && lo < hi * 0.55) lo = 0; if (hi < 0 && hi > lo * 0.55) hi = 0; const raw = (hi - lo) / 4 || 1, e = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map(k => k * e).find(k => k >= raw); return [Math.floor(lo / st + 1e-9) * st, Math.ceil(hi / st - 1e-9) * st, st]; }

  function linearize(host, sc, o) {
    const d = linData(sc, o.seed ?? FB.newSeed()); let tx = 'x', ty = 'x', stage = 1, line = null, tries = 0, drag = null, ax, ay;
    const W = 480, H = 360, L = 62, Rr = W - 18, Tt = 18, B = H - 54;
    const svg = FB.s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fx', role: 'group' });
    const has = [d.pts.some(p => p[0] <= 0), d.pts.some(p => p[1] <= 0)], opts = i => ['x', 'x2', 'sqrt', ...(has[i] ? [] : ['inv', 'inv2', 'ln']), ...([sc.x, sc.y][i][2] === '°' ? ['sin'] : [])];
    const X = v => L + (v - ax[0]) / (ax[1] - ax[0]) * (Rr - L), Y = v => B - (v - ay[0]) / (ay[1] - ay[0]) * (B - Tt), uX = q => ax[0] + (q - L) / (Rr - L) * (ax[1] - ax[0]), uY = q => ay[0] + (B - q) / (B - Tt) * (ay[1] - ay[0]);
    const lab = i => { const [s, , u] = [sc.x, sc.y][i], k = i ? ty : tx, un = tr[k].u(u && FB.txtUnit(u).trim()); return [`$${tr[k].s(s)}$`, un]; };
    const tag = i => { const [s, u] = lab(i); return s + (u ? ` (${u})` : ''); };
    const num = v => String(+v.toPrecision(4)).replace('-', '−');
    function draw() {
      const q = through(d.pts, tx, ty), F = FB.fig; let s = '';
      ax = axis(Math.min(...q.map(p => p[0])), Math.max(...q.map(p => p[0]))); ay = axis(Math.min(...q.map(p => p[1])), Math.max(...q.map(p => p[1])));
      if (line && stage > 1) { for (const i of [0, 1]) line[i][1] = FB.clamp(line[i][1], ay[0] - (ay[1] - ay[0]) * 0.1, ay[1] + (ay[1] - ay[0]) * 0.1); }
      for (let v = ax[0]; v <= ax[1] + ax[2] * 0.01; v += ax[2]) s += F.ln(X(v), Tt, X(v), B, { k: 'grid' }) + F.tx(X(v), B + 15, num(v), { size: 14 }); for (let v = ay[0]; v <= ay[1] + ay[2] * 0.01; v += ay[2]) s += F.ln(L, Y(v), Rr, Y(v), { k: 'grid' }) + F.tx(L - 7, Y(v), num(v), { a: 'end', size: 14 });
      s += F.ln(L, B, Rr, B) + F.ln(L, Tt, L, B);
      if (stage > 1 && line) s += F.ln(X(line[0][0]), Y(line[0][1]), X(line[1][0]), Y(line[1][1]), { c: 'v', w: 2.5 });
      s += q.map(p => F.ci(X(p[0]), Y(p[1]), 5.5, { f: 'var(--ink)', c: 'var(--paper)' })).join('');
      svg.innerHTML = s;
      if (stage === 2) for (const i of [0, 1]) {
        const g = FB.s('g', { class: 'tip', tabindex: 0, role: 'slider', 'aria-label': i ? T('Right end of the line', "Chiziqning o'ng uchi") : T('Left end of the line', 'Chiziqning chap uchi'), 'aria-valuenow': +line[i][1].toPrecision(4) });
        g.innerHTML = `<circle cx="${X(line[i][0])}" cy="${Y(line[i][1])}" r="26" class="hit"/><circle cx="${X(line[i][0])}" cy="${Y(line[i][1])}" r="10" fill="var(--paper)" stroke="var(--qv)" stroke-width="3"/>`;
        g.addEventListener('pointerdown', e => { drag = i; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
        g.addEventListener('keydown', e => { const st = (ay[1] - ay[0]) / 200 * (e.shiftKey ? 10 : 1); if (e.key === 'ArrowUp') line[i][1] += st; else if (e.key === 'ArrowDown') line[i][1] -= st; else return; e.preventDefault(); draw(); svg.querySelectorAll('.tip')[i].focus({ preventScroll: true }); });
        svg.append(g);
      }
      xl.innerHTML = FB.mdi(tag(0)); yl.innerHTML = FB.mdi(tag(1));
      if (stage > 1) { const m = (line[1][1] - line[0][1]) / (line[1][0] - line[0][0]), c = line[0][1] - m * line[0][0]; read.innerHTML = FB.mdi(T(`Slope $${FB.texNum(m, 3)}$, intercept $${FB.texNum(Math.abs(c) < 1e-3 * (ay[1] - ay[0]) ? 0 : c, 3)}$, in the units on the axes`, `Qiyalik $${FB.texNum(m, 3)}$, ozod had $${FB.texNum(Math.abs(c) < 1e-3 * (ay[1] - ay[0]) ? 0 : c, 3)}$ (o'qlardagi birliklarda)`)); }
    }
    svg.addEventListener('pointermove', e => { if (drag === null) return; const b = svg.getBoundingClientRect(); line[drag][1] = uY((e.clientY - b.top) / b.height * H); draw(); });
    const drop = () => { drag = null; }; svg.addEventListener('pointerup', drop); svg.addEventListener('pointercancel', drop);
    const xl = h('div.small', { style: { 'text-align': 'center', padding: '0 0 10px' } }), yl = h('div.small', { style: { padding: '10px 12px 0' } }), read = h('p.tnum');
    const seg = (i, name) => { const b = h('div.seg', { role: 'group', 'aria-label': name }, opts(i).map(k => { const x = h('button', { 'aria-pressed': String(k === 'x'), onclick() { if (i) ty = k; else tx = k; [...b.children].forEach(c => c.setAttribute('aria-pressed', String(c === x))); says.replaceChildren(); draw(); } }, FB.i(`$${tr[k].s([sc.x, sc.y][i][0])}$`)); return x; })); return h('div.stack-s', h('p.small', { style: { 'font-weight': 650 } }, name), b); };
    const says = h('div', { 'aria-live': 'polite' }), panel = h('div.stack');
    const segs = [seg(1, T('Vertical axis', "Vertikal o'q")), seg(0, T('Horizontal axis', "Gorizontal o'q"))];
    const say = (ok, t) => says.replaceChildren(h('div.verdict' + (ok ? '.ok' : '.no'), FB.p(t)));
    const step1 = () => panel.replaceChildren(h('h3', T('1. Make it straight', "1. To'g'ri chiziqqa keltiring")), ...segs, h('div.row', h('button.btn.solid', { onclick() {
      if (sc.ok.some(([a, b]) => a === tx && b === ty)) { stage = 2; const q = through(d.pts, tx, ty); axisLine(q); say(true, T('That’s straight, and theory says it should be.', "Bu to'g'ri chiziq, nazariya ham shuni aytadi.")); step2(); draw(); }
      else { tries++; say(false, tries < 2 ? T('Theory gives a curve on these axes. Write the law first, then ask which two quantities are proportional.', "Bu o'qlarda nazariya egri chiziq beradi. Avval qonunni yozing, keyin qaysi ikki kattalik proporsional ekanini toping.") : T('Start from here: ', 'Mana shundan boshlang: ') + sc.steps[0]); }
    } }, T('This is a straight line', "Bu to'g'ri chiziq"))), says);
    const axisLine = q => { const a = axis(Math.min(...q.map(p => p[0])), Math.max(...q.map(p => p[0]))), ys = q.map(p => p[1]), mid = (Math.min(...ys) + Math.max(...ys)) / 2; line = [[a[0], mid], [a[1], mid]]; };
    const step2 = () => panel.replaceChildren(h('h3', T('2. Draw the best-fit line', "2. Eng mos to'g'ri chiziqni o'tkazing")), FB.p(T('Drag its two ends until the points scatter evenly on both sides.', "Ikki uchini suring: nuqtalar chiziqning ikkala tomonida teng yotsin.")), read, h('div.row', h('button.btn.solid', { onclick() {
      const q = through(d.pts, tx, ty), f = fitLine(q), g = x => line[0][1] + (line[1][1] - line[0][1]) * (x - line[0][0]) / (line[1][0] - line[0][0]), span = ay[1] - ay[0], off = Math.max(...[q[0][0], q[q.length - 1][0]].map(x => Math.abs(g(x) - f.m * x - f.c))) / span;
      if (off < 0.03) { stage = 3; says.replaceChildren(); step3(); draw(); } else say(false, T('Some points sit well to one side. Move the end that’s farthest off.', "Ba'zi nuqtalar bir tomonda qolib ketgan. Eng ko'p og'gan uchini suring."));
    } }, T('Use this line', 'Shu chiziqni olish'))), says);
    const step3 = () => {
      const [lhs, unit] = sc.ask; let miss = 0;
      const input = h('input', { type: 'text', autocomplete: 'off', inputmode: 'text', 'aria-label': T('Your answer', 'Javobingiz'), placeholder: T('A number, or a calculation', 'Son yoki hisob ifodasi') }), steps = h('ol.steps');
      const go = () => {
        let v; try { v = FB.expr.evaluate(FB.expr.parse(input.value.trim(), []), {}, true); } catch (e) { say(false, e.message); return; }
        const m = (line[1][1] - line[0][1]) / (line[1][0] - line[0][0]);
        if (Math.abs(v / d.truth - 1) < 0.08) return done(true);
        miss++; const e = Math.log10(Math.abs(v / d.truth));
        say(false, Math.abs(v / m - 1) < 0.02 ? T('That’s the slope itself. What does the law say it stands for?', "Bu qiyalikning o'zi. Qonunga ko'ra u nimaga teng?") : Math.abs(e - Math.round(e)) < 0.04 && Math.round(e) ? T('The digits are right. Check the units on the axes.', "Raqamlar to'g'ri. O'qlardagi birliklarni tekshiring.") : T('Not yet. Write $y=mx+b$ and the law one above the other, and match the parts.', "Hali emas. $y=mx+b$ va qonunni ustma-ust yozib, qismlarini solishtiring."));
        if (miss > 1 && !steps.children.length) sc.steps.forEach(x => steps.append(h('li', { html: FB.md(x) })));
      };
      const done = ok => { const first = ok && !tries && !miss; credit(sc, 'num', first, ok); save('linearize-' + sc.id, first); panel.replaceChildren(h('div.verdict' + (ok ? '.ok' : '.no'), h('h3', ok ? T('That’s it.', "To'g'ri.") : T('Here’s how it goes.', 'Yechimi mana bunday.')), FB.p(T(`These data were made with $${lhs}=${FB.texNum(d.truth, 3)}${FB.texUnit(unit)}$ and a little measurement noise.`, `Bu ma'lumotlar $${lhs}=${FB.texNum(d.truth, 3)}${FB.texUnit(unit)}$ va ozgina o'lchash xatosi bilan tuzilgan.`))), h('ol.steps', sc.steps.map(x => h('li', { html: FB.md(x) }))), h('div.row', o.onNext && h('button.btn.solid', { onclick: o.onNext }, T('Next one', 'Keyingisi')), h('button.btn.small', { onclick() { host.replaceChildren(); linearize(host, sc, { ...o, seed: undefined }); } }, T('New data', "Yangi ma'lumotlar")))); };
      input.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      panel.replaceChildren(h('h3', T('3. Read off the answer', '3. Javobni toping')), read, h('div.entry', FB.i(`$${lhs}=$`, 'span'), h('div.field', input, unit && h('span.unit', FB.txtUnit(unit).trim()))), h('div.row', h('button.btn.solid', { onclick: go }, T('Check', 'Tekshirish')), h('button.btn.quiet', { onclick: () => done(false) }, T('Show the answer', "Javobni ko'rsatish"))), says, steps); input.focus({ preventScroll: true });
    };
    const cell = (i, v) => h('td.tnum', FB.txtNum(v, 3)), head = i => { const [s, n, u] = [sc.x, sc.y][i]; return h('th', FB.i(FB.tr(n) + ` $${s}$` + (u ? ` (${FB.txtUnit(u).trim()})` : ''))); };
    host.append(h('div.gym', h('div.intro.stack', !o.bare && h('h2', sc.title), FB.p(sc.stem)), h('div.board', yl, svg, xl), h('div.tools', panel), h('div.more', h('table', h('thead', h('tr', head(0), head(1))), h('tbody', d.pts.map(p => h('tr', cell(0, p[0]), cell(1, p[1]))))))));
    step1(); draw(); return () => {};
  }

  FB.gymCheck = { checkFbd, linData, fitLine, through, FORCES };
  /** Put one exercise in host. kind: 'fbd' | 'linearize'. Returns a cleanup function. */
  FB.gym = (host, kind, id, o = {}) => { const sc = FB.gyms[kind].find(g => g.id === id); return (kind === 'fbd' ? fbd : linearize)(host, sc, o); };
})(typeof globalThis !== 'undefined' ? globalThis : this);

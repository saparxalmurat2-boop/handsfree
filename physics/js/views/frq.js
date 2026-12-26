/* A free-response question: write and sketch your answer part by part, then
   score it against the rubric the way a reader would, one point per line. */
(function (root) {
  'use strict';
  const FB = root.FB, T = FB.t, { h } = FB;

  /** What is printed under the pen, as SVG on a 600 x h board. */
  const GROUND = {
    blank: () => [240, ''], dot: () => [300, '<circle cx="300" cy="150" r="7"/>'],
    dots: () => [300, '<circle cx="150" cy="150" r="7"/><circle cx="450" cy="150" r="7"/><path class="g" d="M300 20V280"/>' + `<text x="150" y="26">${T('shortly after release', "qo'yib yuborilgandan sal keyin")}</text><text x="450" y="26">${T('much later', "ancha keyin")}</text>`],
    axes: (p) => { const [x, y, o = {}] = p.ax, Y = o.mid ? 150 : 270, X = o.left ? 300 : 50; return [300, `<path d="M${o.left ? 30 : 50} ${Y}H575M${X} 285V20"/><path d="M567 ${Y - 6}l10 6-10 6M${X - 6} 28l6-10 6 10"/>`, [[x, 584, Y - 24], [y, X + 12, 6]]]; },
    grid: () => { let s = ''; for (let i = 0; i <= 26; i++) s += `M${50 + i * 20} 20V340`; for (let i = 0; i <= 16; i++) s += `M50 ${20 + i * 20}H570`; return [380, `<path class="g" d="${s}"/><path d="M50 20V340H570"/>`]; },
    lens: () => { let s = ''; for (let i = 0; i <= 28; i++) s += `M${20 + i * 20} 20V280`; for (let i = 0; i <= 13; i++) s += `M20 ${20 + i * 20}H580`; const X = u => 180 + u * 8; return [300, `<path class="g" d="${s}"/><path d="M20 160H580"/><ellipse cx="180" cy="160" rx="9" ry="118" fill="none"/><circle cx="${X(-10)}" cy="160" r="4"/><circle cx="${X(10)}" cy="160" r="4"/><path stroke-width="4" d="M${X(-15)} 160V120M${X(-15) - 7} 130l7-11 7 11"/><text x="${X(-10)}" y="182">10 cm</text><text x="${X(10)}" y="182">10 cm</text>`]; },
  };

  /** A pad to draw on. Strokes are kept as points on the 600-wide board, so they survive resizing. */
  function sketchPad(part, strokes, onChange) {
    const [H, ground, labels] = GROUND[part.sk](part), cv = h('canvas', { tabindex: 0, role: 'img', 'aria-label': T('Sketching area. Draw with a finger, a pen, or the mouse.', "Chizish maydoni. Barmoq, qalam yoki sichqoncha bilan chizing.") }), box = h('div.sketch', { style: { 'aspect-ratio': `600 / ${H}` } }, h('div.under', { html: `<svg viewBox="0 0 600 ${H}" aria-hidden="true">${ground}</svg>` }), (labels || []).map(([t, x, y]) => h('span.axl', { style: { left: x / 6 + '%', top: y / H * 100 + '%' }, html: FB.mdi(/^[a-zA-Z|_,\\ ]+$/.test(t) && !/[a-z]{3}/.test(t) ? `$${t}$` : t) })), cv), ctx = cv.getContext('2d');
    let cur = null;
    const paint = () => { const k = cv.width / 600; ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, 600, H); ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#1554b5'; ctx.lineWidth = 3; for (const s of strokes) { ctx.beginPath(); s.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); if (s.length === 1) ctx.lineTo(s[0][0] + 0.1, s[0][1]); ctx.stroke(); } };
    const size = () => { const w = cv.clientWidth; if (!w) return; const r = Math.min(2, root.devicePixelRatio || 1); cv.width = w * r; cv.height = w * r * H / 600; paint(); };
    const at = e => { const b = cv.getBoundingClientRect(); return [Math.round((e.clientX - b.left) / b.width * 600), Math.round((e.clientY - b.top) / b.height * H)]; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); cur = [at(e)]; strokes.push(cur); paint(); });
    cv.addEventListener('pointermove', e => { if (!cur) return; const p = at(e), q = cur[cur.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 3) { cur.push(p); paint(); } });
    const up = () => { if (cur) { cur = null; onChange(); } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(size); if (ro) ro.observe(cv);
    const tools = h('div.row', h('button.btn.small', { onclick() { strokes.pop(); paint(); onChange(); } }, T('Undo', 'Bekor qilish')), h('button.btn.small.quiet', { onclick() { strokes.length = 0; paint(); onChange(); } }, T('Clear', 'Tozalash')));
    return { node: h('div.stack-s', box, tools), tools, stop: () => ro && ro.disconnect(), lock() { cv.style.pointerEvents = 'none'; tools.remove(); },
      /** A picture of the sketch, for the scorer. */
      image: () => new Promise(ok => { const out = document.createElement('canvas'); out.width = 900; out.height = 900 * H / 600; const c = out.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, out.width, out.height); c.scale(1.5, 1.5); const im = new Image(), done = () => { c.lineWidth = 3; c.strokeStyle = '#1554b5'; c.lineCap = 'round'; for (const s of strokes) { c.beginPath(); s.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); } out.toBlob(ok, 'image/png'); }; im.onload = () => { c.drawImage(im, 0, 0, 600, H); done(); }; im.onerror = done; im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${2 * H}" viewBox="0 0 600 ${H}" stroke="#222" fill="#222" stroke-width="2"><style>.g{stroke:#ccc;stroke-width:1}path,ellipse{fill:none}text{stroke:none;font:14px sans-serif;text-anchor:middle}</style>${ground}</svg>`); }) };
  }

  FB.views.frq = function (el, { id }) {
    const find = lang => FB.withLang(lang, () => FB.frqs().find(q => q.id === id)), first = find(FB.lang); if (!first) { FB.go('#practice'); return null; }
    if (first.course !== FB.store.s.course.id) FB.setCourse(first.course, true);
    const type = FB.examFormat.types[first.type], saved = FB.store.s.frq[id] || {}, ans = Object.assign({}, saved.ans), sk = Object.assign({}, saved.sk), stops = []; let q = first, scored = false, t0 = Date.now(), used = 0;
    const bound = [], bind = (node, f) => { bound.push([node, f]); node.innerHTML = f(); return node; };
    const keep = () => FB.store.set(s => { s.frq[id] = Object.assign({}, s.frq[id], { ans: { ...ans }, sk: { ...sk }, t: Date.now() }); });
    let timer; const soon = () => { clearTimeout(timer); timer = setTimeout(keep, 600); };
    const clock = h('span.tnum', '0:00'), tick = setInterval(() => { if (!document.hidden && !scored) { used++; clock.textContent = FB.clock(used); } }, 1000);
    const flip = FB.flip(lang => { q = find(lang); bound.forEach(([n, f]) => { n.innerHTML = f(); }); });
    const L = i => 'ABCDEFG'[i], pads = [], rubs = [], texts = [];
    const parts = first.parts.map((p, i) => {
      const ta = h('textarea', { 'aria-label': T(`Your answer to part ${L(i)}`, `${L(i)} qism uchun javobingiz`), placeholder: T('Write your answer. Equations can be plain text, like v = sqrt(2gh).', "Javobingizni yozing. Formulalarni oddiy matnda yozsa bo'ladi: v = sqrt(2gh)."), oninput() { ans[i] = ta.value; soon(); } }); ta.value = ans[i] || ''; texts.push(ta);
      const pad = p.sk && sketchPad(p, sk[i] = (sk[i] || []).map(s => s.slice()), soon); if (pad) { pads[i] = pad; stops.push(pad.stop); }
      const after = h('div.stack'); rubs.push(after);
      return h('section.part', h('div.row.between', h('h2', { style: { 'font-size': '20px' } }, T(`Part ${L(i)}`, `${L(i)} qism`)), h('span.pts', T(FB.plural(p.rub.length, 'point'), `${p.rub.length} ball`))), bind(h('div.md'), () => FB.md(q.parts[i].q)), pad && pad.node, ta, after);
    });
    const total = first.parts.reduce((s, p) => s + p.rub.length, 0), sum = h('div'), checks = [];
    const score = () => checks.flat().filter(c => c.checked).length;
    const show = () => { const n = score(); sum.replaceChildren(h('div.stack', h('h2', T(`${n} of ${total} points`, `${total} balldan ${n}`)), FB.meter(n / total), h('div.row', h('button.btn.solid', { onclick() { FB.store.set(s => { s.frq[id] = { ...s.frq[id], score: n, max: total, sec: used, t: Date.now() }; }); FB.learn.answer({ topics: first.topics, d: 4, kind: 'num' }, { ok: n / total > 0.7, part: n / total }); FB.toast(T('Score saved.', 'Ball saqlandi.')); FB.go('#practice'); } }, T('Save this score', 'Ballni saqlash')), h('button.btn', { onclick() { for (const k in ans) delete ans[k]; for (const k in sk) delete sk[k]; keep(); FB.route(); } }, T('Start over', 'Qaytadan boshlash'))))); };
    const scoreB = h('button.btn.solid', { onclick() {
      scored = true; scoreB.parentNode.remove(); keep();
      first.parts.forEach((p, i) => {
        if (pads[i]) pads[i].lock(); texts[i].readOnly = true;
        const cs = p.rub.map(() => h('input', { type: 'checkbox', onchange: show })); checks.push(cs);
        rubs[i].append(h('div.formula', h('b', T('A full answer', "To'liq javob")), bind(h('div.md'), () => FB.md(q.parts[i].sol)), p.pic && bind(h('div.fig'), () => q.parts[i].pic())), h('div.rub', p.rub.map((_, j) => h('label', cs[j], bind(h('span'), () => FB.mdi(q.parts[i].rub[j]))))));
      });
      show(); const claude = FB.tutor && FB.tutor.scorer(async () => ({ q: find('en'), answers: first.parts.map((_, i) => ans[i] || ''), images: (await Promise.all(first.parts.map(async (_, i) => sk[i] && sk[i].length ? { part: L(i), blob: await pads[i].image() } : null))).filter(Boolean) }), (i, j, ok, note) => { checks[i][j].checked = ok; const s = checks[i][j].nextSibling; let n = s.querySelector('small'); if (!n) s.append(n = h('small')); n.textContent = note || ''; show(); });
      const how = h('div.stack-s.how', h('h2', T('Score it', 'Baholang')), FB.p(T('Compare each part with the full answer and tick the points you earned. Be as strict as a stranger would be.', "Har bir qismni to'liq javob bilan solishtirib, olgan ballaringizni belgilang. Begona tekshiruvchi kabi qattiqqo'l bo'ling.")), claude); parts[0].before(how); how.scrollIntoView({ behavior: FB.reducedMotion() ? 'auto' : 'smooth' });
    } }, T('Score my answer', 'Javobimni baholash'));
    el.append(h('section.band.cover', h('div.wrap.stack-s', h('p', `${type.name}, ` + T(`${total} points`, `${total} ball`)), h('h1', first.title), h('p.read', type.what), h('p.small', T(`On the exam, plan on ${type.min[0]}–${type.min[1]} minutes. So far: `, `Imtihonda ${type.min[0]}–${type.min[1]} daqiqa mo'ljallang. Hozircha: `), clock))),
      h('section.band', h('div.wrap.frq.stack-l', flip, h('div.stack', bind(h('div.stem'), () => FB.md(q.stem)), first.fig && bind(h('div.fig'), () => q.fig)), parts, h('div.row', scoreB, h('span.small.dim', T('What you write is saved as you go.', "Yozganlaringiz avtomatik saqlanib boradi."))), sum)), FB.footer());
    return () => { clearInterval(tick); clearTimeout(timer); if (!scored) keep(); stops.forEach(f => f()); };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

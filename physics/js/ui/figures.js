/* Line figures for questions and lessons, built as SVG strings so that the
   tests can check them without a browser.

   Text: a label starting with $ is set as math: $F_g$, $v_0$, $R_{eq}$.
   Colour letters mean what they do in the labs: x v a f p. */
(function (root) {
  'use strict';
  const FB = root.FB, RAD = Math.PI / 180;
  const n = v => +(+v).toFixed(2), col = c => c === 'k' ? 'var(--ink)' : c && c.length === 1 ? `var(--q${c})` : c || 'var(--ink)';

  const CMD = { tau: 'τ', mu: 'μ', theta: 'θ', phi: 'φ', rho: 'ρ', omega: 'ω', Delta: 'Δ', 'mathcal E': 'ℰ', ' ': '\u00a0', ',': '\u2009' };
  /** Math label: italic letters, upright subscripts and digits. */
  function math(s) {
    let out = '', drop = 0;
    const back = () => { if (drop) { out += `<tspan dy="-${drop}">\u200a</tspan>`; drop = 0; } };
    s = s.replace(/-/g, '−').replace(/\\vec ?/g, '').replace(/\\sqrt\{(.*)\}/, '√($1)').replace(/\\ ?\\mathrm\{([^}]*)\}/g, (_, u) => '\u00a0\u0002' + u + '\u0003').replace(/\\(tau|mu|theta|phi|rho|omega|Delta|mathcal E|[ ,])/g, (_, k) => CMD[k]);
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '_' || s[i] === '^') {
        const up = s[i] === '^'; let t = s[++i]; if (t === '{') { const j = s.indexOf('}', i); t = s.slice(i + 1, j); i = j; }
        out += `<tspan class="r" dy="${up ? -6 : 4}" font-size="12">${FB.esc(t)}</tspan>`; out += `<tspan dy="${up ? 6 : -4}">\u200a</tspan>`; continue;
      }
      if (s[i] === '\u0002') { const j = s.indexOf('\u0003', i); out += `<tspan class="r">${FB.esc(s.slice(i + 1, j))}</tspan>`; i = j; continue; }
      if (s[i] === 'ℰ') { out += '<tspan class="cal">E</tspan>'; continue; }
      const m = s.slice(i).match(/^[^\u0002ℰA-Za-zα-ωΑ-Ω_^]+/); if (m) { out += `<tspan class="r">${FB.esc(m[0])}</tspan>`; i += m[0].length - 1; } else out += FB.esc(s[i]);
    }
    back(); return out;
  }
  /** Text at (x, y). o: {a: 'start'|'middle'|'end', c, size, b (bold), halo} */
  function tx(x, y, s, o = {}) {
    const isM = /^\$[^$]*\$?$/.test(s), mixed = !isM && s.includes('$'), body = isM ? math(s.replace(/^\$|\$$/g, '')) : mixed ? s.split('$').map((p, i) => i % 2 ? `<tspan class="m">${math(p)}</tspan>` : FB.esc(FB.tr(p)).replace(/^ | $/g, '\u00a0')).join('') : FB.esc(FB.tr(s));
    return `<text x="${n(x)}" y="${n(y + (o.size || (isM ? 17 : 14)) * 0.35)}" text-anchor="${o.a || 'middle'}"${isM ? ' class="m"' : ''}${o.c ? ` style="fill:${col(o.c)}"` : ''}${o.size ? ` font-size="${o.size}"` : ''}${o.b ? ' font-weight="700"' : ''}${o.halo === false ? '' : ' paint-order="stroke" stroke="var(--paper)" stroke-width="4" stroke-linejoin="round"'}>${body}</text>`;
  }
  const ln = (x1, y1, x2, y2, o = {}) => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" class="${o.k || 'ln'}"${o.c ? ` style="stroke:${col(o.c)}"` : ''}${o.w ? ` stroke-width="${o.w}"` : ''}${o.d ? ` stroke-dasharray="${o.d === true ? '5 5' : o.d}"` : ''}/>`;
  const pa = (pts, o = {}) => `<path d="M${pts.map(p => n(p[0]) + ' ' + n(p[1])).join('L')}${o.z ? 'Z' : ''}" class="${o.k || 'ln'}" style="${o.c ? `stroke:${col(o.c)};` : ''}${o.f ? `fill:${o.f};` : ''}${o.w ? `stroke-width:${o.w};` : ''}"${o.d ? ` stroke-dasharray="${o.d === true ? '5 5' : o.d}"` : ''}/>`;
  const ci = (x, y, r, o = {}) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" class="${o.k || 'sol'}" style="${o.c ? `stroke:${col(o.c)};` : ''}${o.f ? `fill:${o.f};` : ''}"/>`;
  const re = (x, y, w, h, o = {}) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${o.r ?? 2}" class="${o.k || 'sol'}"${o.t ? ` transform="rotate(${o.t})"` : ''}${o.d ? ' stroke-dasharray="6 5"' : ''} style="${o.f ? `fill:${o.f};` : ''}${o.c ? `stroke:${col(o.c)};` : ''}"/>`;
  /** Arrow with a solid head; label sits past the tip unless o.at gives an offset. */
  function ar(x1, y1, x2, y2, o = {}) {
    const g = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1), H = Math.min(11, L * 0.6), c = col(o.c), bx = x2 - H * 0.9 * Math.cos(g), by = y2 - H * 0.9 * Math.sin(g), p = (r, a) => `${n(x2 - r * Math.cos(g + a))} ${n(y2 - r * Math.sin(g + a))}`;
    let s = `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(bx)}" y2="${n(by)}" stroke="${c}" stroke-width="${o.w || 3}"${o.d ? ' stroke-dasharray="6 5"' : ''}/><path d="M${n(x2)} ${n(y2)}L${p(H * 1.12, 0.44)}L${p(H * 1.12, -0.44)}Z" fill="${c}"/>`;
    if (o.l) { const [dx, dy] = o.at || [15 * Math.cos(g), 15 * Math.sin(g)]; s += tx(x2 + dx, y2 + dy, o.l, { a: o.a }); } return s;
  }
  const svg = (w, h, body, label = 'Figure', done) => `<svg class="fx" viewBox="0 0 ${w} ${h}" role="img" aria-label="${FB.esc(done ? label : FB.tr(label))}" style="max-width:${w}px;width:100%;height:auto;overflow:visible">${body}</svg>`;
  const ground = (x1, x2, y) => { let s = ln(x1, y, x2, y); for (let x = x1 + 6; x < x2; x += 14) s += ln(x, y + 1, x - 7, y + 9, { k: 'hatch' }); return s; };
  const arc = (x, y, r, a0, a1, o = {}) => { const p = a => `${n(x + r * Math.cos(a * RAD))} ${n(y - r * Math.sin(a * RAD))}`; return `<path d="M${p(a0)}A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 0 : 1} ${p(a1)}" class="${o.k || 'thin'}"${o.c ? ` style="stroke:${col(o.c)}"` : ''}/>`; };
  const zig = (x1, y1, x2, y2, k = 6, amp = 8) => { const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, p = [[x1, y1]]; for (let i = 0; i < k * 2; i++) { const d = (i + 0.5) / (k * 2) * L, s = i % 2 ? -amp : amp; p.push([x1 + ux * d - uy * s, y1 + uy * d + ux * s]); } p.push([x2, y2]); return pa(p); };

  /**
   * Axes with lines on them.
   * o: {w, h, x: [lo, hi, step], y: [lo, hi, step], xl, yl, lines: [{p: [[x, y]…] | f, from, to, c, d, arrow}], area: [{p, c}], dots: [[x, y, label]], notes: [[x, y, text]], bare}
   */
  function graph(o) {
    const w = o.w || 400, h = o.h || 240, L = o.bare ? 30 : 46, R = w - 16, T = 30, B = h - (o.xl ? 42 : 24), [x0, x1, xs] = o.x, [y0, y1, ys] = o.y, X = v => L + (v - x0) / (x1 - x0) * (R - L), Y = v => B - (v - y0) / (y1 - y0) * (B - T), f = v => String(+v.toFixed(6)).replace('-', '−');
    let s = '';
    if (!o.bare) { for (let v = x0; v <= x1 + 1e-9; v += xs) s += ln(X(v), T, X(v), B, { k: 'grid' }) + tx(X(v), B + 13, f(v), { size: 13, halo: false }); for (let v = y0; v <= y1 + 1e-9; v += ys) s += ln(L, Y(v), R, Y(v), { k: 'grid' }) + tx(L - 7, Y(v), f(v), { a: 'end', size: 13, halo: false }); }
    for (const a of o.area || []) s += pa(a.p.map(([a1, b]) => [X(a1), Y(b)]), { z: true, k: 'none', f: `color-mix(in oklab, ${col(a.c || 'x')} 22%, transparent)` });
    const zy = FB.clamp(0, y0, y1); s += ln(L, Y(zy), R, Y(zy), { w: 1.5 }) + ln(X(FB.clamp(0, x0, x1)), T, X(FB.clamp(0, x0, x1)), B, { w: 1.5 });
    for (const l of o.lines || []) {
      const p = l.p || Array.from({ length: 81 }, (_, i) => { const v = FB.lerp(l.from ?? x0, l.to ?? x1, i / 80); return [v, l.f(v)]; }).filter(q => isFinite(q[1]) && q[1] >= y0 - 1e-9 && q[1] <= y1 + 1e-9), q = p.map(([a, b]) => [X(a), Y(b)]); s += pa(q, { c: l.c || 'x', w: 2.5, d: l.d });
      if (l.arrow) { const i = Math.floor(q.length / 2), a = q[i - 1] || q[0], b = q[i], m = q.length === 2 ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : b, g = Math.atan2(b[1] - a[1], b[0] - a[0]); s += `<path d="M-6 -6L7 0L-6 6Z" transform="translate(${n(m[0])} ${n(m[1])}) rotate(${n(g / RAD)})" fill="${col(l.c || 'x')}"/>`; }
      if (l.t) { const e = q[q.length - 1]; s += tx(e[0] - 4, e[1] - 12, l.t, { a: 'end' }); }
    }
    for (const [a, b, t, dx = 10, dy = -10] of o.dots || []) s += ci(X(a), Y(b), 5, { f: 'var(--ink)', c: 'var(--paper)' }) + (t ? tx(X(a) + dx, Y(b) + dy, t, { a: dx < 0 ? 'end' : dx ? 'start' : 'middle' }) : '');
    for (const [a, b, t, al] of o.notes || []) s += tx(X(a), Y(b), t, { a: al });
    if (o.yl) s += tx(4, 11, o.yl, { a: 'start', size: 13, b: true, halo: false }); if (o.xl) s += tx((L + R) / 2, h - 9, o.xl, { size: 13, b: true, halo: false });
    return svg(w, h, s, o.alt || FB.t(`Graph of ${o.yl || 'a quantity'} against ${o.xl || 'another'}`, `Grafik: ${FB.tr(o.yl) || 'kattalik'} (vertikal), ${FB.tr(o.xl) || 'kattalik'} (gorizontal)`), !o.alt);
  }

  /** Forces on a dot. f: [{a: degrees, l: length in px, t: label, c, d}] */
  function fbd(f, o = {}) {
    const w = o.w || 230, h = o.h || 210, x = o.x ?? w / 2, y = o.y ?? h / 2;
    return svg(w, h, (o.pre || '') + f.map(q => ar(x, y, x + q.l * Math.cos(q.a * RAD), y - q.l * Math.sin(q.a * RAD), { c: q.c || 'f', l: q.t, d: q.d, at: q.at })).join('') + ci(x, y, 6, { f: 'var(--ink)' }), o.alt || 'Free-body diagram');
  }

  /** Block on a ramp rising to the right. o: {ang, block, th, push, more(x, y, t) } */
  function ramp(o) {
    const g = o.ang * RAD, w = o.w || 330, x0 = 30, W = Math.min(w - 60, 190 / Math.tan(g)), y0 = Math.max(150, W * Math.tan(g) + 34), H = W * Math.tan(g), p = o.at ?? 0.55, bx = x0 + W * p, by = y0 - H * p, sz = 34, cx = bx - Math.sin(g) * sz / 2, cy = by - Math.cos(g) * sz / 2;
    let s = pa([[x0, y0], [x0 + W, y0], [x0 + W, y0 - H]], { z: true, k: 'sol' }) + arc(x0, y0, 40, 0, o.ang) + tx(x0 + 60, y0 - 60 * Math.tan(g / 2), o.th || '$θ$') + re(cx - sz / 2, cy - sz / 2, sz, sz, { t: `${-o.ang} ${n(cx)} ${n(cy)}`, f: 'var(--paper)' }) + tx(cx, cy, o.block || '$m$', { halo: false });
    if (o.push) s += ar(cx - Math.cos(g) * 68, cy + Math.sin(g) * 68, cx - Math.cos(g) * 20, cy + Math.sin(g) * 20, { c: 'f' }) + tx(cx - Math.cos(g) * 80, cy + Math.sin(g) * 80 - 12, o.push);
    if (o.pull) s += ar(cx + Math.cos(g) * 18, cy - Math.sin(g) * 18, cx + Math.cos(g) * 66, cy - Math.sin(g) * 66, { c: 'f', l: o.pull }); if (o.v) s += ar(cx - Math.sin(g) * 28, cy - Math.cos(g) * 28, cx - Math.sin(g) * 28 + o.v * 40 * Math.cos(g), cy - Math.cos(g) * 28 - o.v * 40 * Math.sin(g), { c: 'v', l: '$v$' });
    return svg(w, y0 + 14, s, `Block on a ramp at ${o.ang} degrees`);
  }

  const wheel = (x, y, r, l) => ci(x, y, r) + ci(x, y, 3, { f: 'var(--ink)' }) + (l ? tx(x, y - r - 12, l) : '');
  /** Two hanging blocks. */
  const atwood = (a, b, o = {}) => { const x = 110, r = o.r || 28; return svg(220, 230, ln(60, 14, 160, 14) + ln(x, 14, x, 50) + wheel(x, 50, r) + (o.M ? tx(x + r + 24, 44, o.M) : '') + ln(x - r, 50, x - r, 140) + ln(x + r, 50, x + r, 170) + re(x - r - 17, 140, 34, 34) + re(x + r - 20, 170, 40, 40) + tx(x - r - 38, 157, a) + tx(x + r + 42, 190, b), 'Two blocks hanging from a pulley'); };
  /** One block on a table, one hanging. */
  const table = (a, b, o = {}) => svg(330, 210, ln(30, 90, 236, 90) + ln(236, 90, 236, 200) + re(84, 54, 52, 36) + tx(110, 72, a, { halo: false }) + wheel(254, 78, 16) + ln(136, 62, 254, 62) + ln(270, 78, 270, 140) + re(250, 140, 40, 38) + tx(270, 159, b, { halo: false }) + (o.mu ? tx(110, 106, o.mu) : '') + (o.F ? ar(84, 72, 30, 72, { c: 'f', l: o.F, at: [6, -16] }) : ''), 'A block on a table tied over a pulley to a hanging block');

  // Circuit symbols between two points, with wire leads.
  const SYM = {
    W: () => '', R: (u, v) => { const p = [[-22, 0]]; for (let i = 0; i < 6; i++) p.push([-18.5 + i * 7.4, i % 2 ? 8 : -8]); p.push([22, 0]); return pa(p.map(([a, b]) => u(a, b))); },
    B: u => pa([u(-5, -17), u(-5, 17)], { w: 2.5 }) + pa([u(5, -9), u(5, 9)], { w: 5 }), C: u => pa([u(-5, -16), u(-5, 16)], { w: 3 }) + pa([u(5, -16), u(5, 16)], { w: 3 }),
    L: u => { const p = []; for (let i = 0; i <= 64; i++) { const t = i / 64 * 4; p.push(u(-22 + t * 11, -9 * Math.abs(Math.sin(Math.PI * t)))); } return pa(p); },
    S: u => pa([u(-20, 0), u(14, -15)]) + ci(...u(-20, 0), 3, { f: 'var(--ink)' }) + ci(...u(20, 0), 3, { f: 'var(--ink)' }), D: u => pa([u(-20, 0), u(20, 0)]) + ci(...u(-20, 0), 3, { f: 'var(--ink)' }) + ci(...u(20, 0), 3, { f: 'var(--ink)' }),
    A: u => ci(...u(0, 0), 14, { f: 'var(--paper)' }) + tx(...u(0, 0), 'A', { b: true, halo: false }), V: u => ci(...u(0, 0), 14, { f: 'var(--paper)' }) + tx(...u(0, 0), 'V', { b: true, halo: false }),
    X: u => ci(...u(0, 0), 14, { f: 'var(--paper)' }) + pa([u(-10, -10), u(10, 10)], { k: 'thin' }) + pa([u(-10, 10), u(10, -10)], { k: 'thin' }),
  }, HALF = { W: 0, R: 22, B: 5, C: 5, L: 22, S: 20, D: 20, A: 14, V: 14, X: 14 };
  /** el: [[symbol, x1, y1, x2, y2, label, side]]. A battery's long plate (+) faces its first point. nodes: [[x, y, label]] */
  function circuit(w, h, el, nodes = [], label = 'Circuit diagram') {
    let s = '';
    for (const [k, x1, y1, x2, y2, t, side = 1] of el) {
      const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, mx = (x1 + x2) / 2, my = (y1 + y2) / 2, u = (a, b) => [mx + ux * a - uy * b, my + uy * a + ux * b], H = HALF[k];
      s += k === 'W' ? ln(x1, y1, x2, y2) : ln(x1, y1, ...u(-H, 0)) + ln(...u(H, 0), x2, y2) + SYM[k](u); if (t) { const vert = Math.abs(uy) > 0.7; s += vert ? tx(mx + side * 24, my, t, { a: side > 0 ? 'start' : 'end' }) : tx(mx, my - side * 26, t); }
    }
    for (const [x, y, t, dx = 0, dy = -14] of nodes) s += ci(x, y, 3.5, { f: 'var(--ink)' }) + (t ? tx(x + dx, y + dy, t) : ''); return svg(w, h, s, label);
  }

  /** Point charges. q: [[x, y, sign, label]], more: extra markup */
  const charge = (x, y, q, r = 13) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${q > 0 ? 'var(--qf)' : q < 0 ? 'var(--qx)' : 'var(--wash2)'}"/>` + (q ? ln(x - r * 0.45, y, x + r * 0.45, y, { c: '#fff', w: 2.5 }) + (q > 0 ? ln(x, y - r * 0.45, x, y + r * 0.45, { c: '#fff', w: 2.5 }) : '') : '');
  const dim = (x1, y1, x2, y2, t) => ln(x1, y1, x2, y2, { k: 'thin' }) + (Math.abs(y2 - y1) < 1 ? ln(x1, y1 - 5, x1, y1 + 5, { k: 'thin' }) + ln(x2, y2 - 5, x2, y2 + 5, { k: 'thin' }) : ln(x1 - 5, y1, x1 + 5, y1, { k: 'thin' }) + ln(x2 - 5, y2, x2 + 5, y2, { k: 'thin' })) + tx((x1 + x2) / 2, (y1 + y2) / 2, t);
  const charges = (w, h, q, more = '') => svg(w, h, more + q.map(([x, y, s, t, dx = 0, dy = -24]) => charge(x, y, s) + (t ? tx(x + dx, y + dy, t) : '')).join(''), 'Point charges');

  /** A field pointing in (−1) or out (+1) of the page over a rectangle. */
  function marks(x, y, w, h, out, gap = 30) { let s = ''; for (let i = gap / 2; i < w; i += gap) for (let j = gap / 2; j < h; j += gap) s += out > 0 ? `<circle cx="${n(x + i)}" cy="${n(y + j)}" r="2.6" fill="var(--qp)"/>` : ln(x + i - 4, y + j - 4, x + i + 4, y + j + 4, { c: 'p', w: 1.6 }) + ln(x + i - 4, y + j + 4, x + i + 4, y + j - 4, { c: 'p', w: 1.6 }); return s; }

  /** Energy levels: lv [[energy, label]], jumps [[from index, to index, label]] */
  function levels(lv, jumps = [], o = {}) {
    const w = o.w || 300, h = o.h || 230, lo = Math.min(...lv.map(l => l[0])), hi = Math.max(...lv.map(l => l[0])), Y = o.even ? (e, i) => h - 24 - i / (lv.length - 1) * (h - 48) : e => h - 24 - (e - lo) / (hi - lo) * (h - 48), ys = lv.map((l, i) => Y(l[0], i));
    return svg(w, h, lv.map(([e, t], i) => ln(70, ys[i], w - 80, ys[i]) + tx(60, ys[i], t || '', { a: 'end' }) + tx(w - 72, ys[i], o.txt ? o.txt(e) : `${FB.dec(e, 2)} eV`.replace('-', '−'), { a: 'start' })).join('') + jumps.map(([a, b, t], i) => { const x = 100 + i * 42; return ar(x, ys[a], x, ys[b], { c: 'f' }) + (t ? tx(x + 8, (ys[a] + ys[b]) / 2, t, { a: 'start' }) : ''); }).join(''), 'Energy level diagram');
  }

  FB.fig = { n, tx, ln, pa, ci, re, ar, arc, zig, svg, ground, graph, fbd, ramp, wheel, atwood, table, circuit, charge, charges, dim, marks, levels, col };
})(typeof globalThis !== 'undefined' ? globalThis : this);

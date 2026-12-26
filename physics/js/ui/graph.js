/* Graphs, drawn like the ones in a textbook: hairline grid, two-pixel lines,
   one axis per graph. Colours follow the page theme. */
(function (root) {
  'use strict';
  const FB = root.FB;
  const SANS = '"Mona Sans", "Helvetica Neue", Helvetica, Arial, sans-serif';

  /** Round tick positions covering lo..hi. */
  FB.ticks = function (lo, hi, n = 5) {
    const raw = (hi - lo) / Math.max(1, n), p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    const step = (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p, out = [];
    for (let i = Math.ceil(lo / step - 1e-9); i * step <= hi + step * 1e-9; i++) out.push(FB.tidy(i * step));
    out.step = step;
    return out;
  };
  /** Widen a data range to round numbers. */
  FB.niceRange = function (lo, hi, zero) {
    if (zero) { lo = Math.min(0, lo); hi = Math.max(0, hi); }
    if (!(hi - lo > 1e-9)) { if (Math.abs(lo) > 1e-9) lo -= Math.abs(lo); hi += Math.abs(hi) > 1e-9 ? Math.abs(hi) : 1; }
    const s = FB.ticks(lo, hi, 4).step;
    return [Math.floor(lo / s + 1e-9) * s, Math.ceil(hi / s - 1e-9) * s];
  };

  class Graph extends FB.Plate {
    constructor(canvas, draw) { super(canvas, draw); this.bg = null; }
    /** Set up the axes. yl: title with its unit; xl: name of the x axis; xu: unit to put after its last tick. */
    axes([x0, x1], [y0, y1], { xl = '', xu = '', yl = '', pad, nx, ny = 4, xt, yt, legend } = {}) {
      const c = this.c, rule = FB.ink('rule'), ink = FB.ink('ink'), ink2 = FB.ink('ink2');
      yl = FB.tr(yl); xl = FB.tr(xl); legend = legend && legend.map(s => ({ ...s, label: FB.tr(s.label) }));
      // The legend sits beside the title, or on its own row when there isn't room.
      c.font = `650 13px ${SANS}`; const tw = c.measureText(yl).width; c.font = `500 13px ${SANS}`;
      const keys = (legend || []).map(s => ({ s, w: c.measureText(s.label).width + 36 })), lw = keys.reduce((n, k) => n + k.w, 0);
      const row2 = legend && 6 + tw + 14 + lw > this.w;
      pad = pad || [row2 ? 46 : 28, 16, xl ? 44 : 26, 48];
      this.world(x0, x1, y0, y1, { pad, stretch: true });
      this.r = { x0, x1, y0, y1 };
      const L = pad[3], R = this.w - pad[1], T = pad[0], B = this.h - pad[2];
      this.area = { L, R, T, B };
      const fmt = (v, st) => { const d = Math.max(0, -Math.floor(Math.log10(st) + 1e-9)); return (Math.abs(v) >= 1e5 ? FB.txtNum(v, 2) : v.toFixed(Math.min(d, 4))).replace('-', '−'); };
      const ty = yt || FB.ticks(y0, y1, ny), tx = xt || FB.ticks(x0, x1, nx || Math.max(3, Math.min(8, Math.round((R - L) / 80))));
      c.lineWidth = 1; c.strokeStyle = rule;
      for (const y of ty) { const Y = Math.round(this.Y(y)) + 0.5; c.beginPath(); c.moveTo(L, Y); c.lineTo(R, Y); c.stroke(); this.lab(fmt(y, ty.step || 1), L - 7, Y, { align: 'right', color: ink2 }); }
      let last = -99;
      tx.forEach((x, i) => {
        const X = Math.round(this.X(x)) + 0.5; c.strokeStyle = rule; c.beginPath(); c.moveTo(X, T); c.lineTo(X, B); c.stroke();
        if (X - last > 26) { const s = fmt(x, tx.step || 1) + (i === tx.length - 1 && xu ? ' ' + xu : ''); c.font = `500 13px ${SANS}`; this.lab(s, Math.min(X, this.w - c.measureText(s).width / 2 - 1), B + 12, { align: 'center', color: ink2 }); last = X; }
      });
      c.strokeStyle = ink2;
      const base = Math.round(this.Y(FB.clamp(0, y0, y1))) + 0.5;
      c.beginPath(); c.moveTo(L, base); c.lineTo(R, base); c.stroke();
      if (yl) this.lab(yl, 6, 11, { weight: 650, color: ink });
      if (xl) this.lab(xl, (L + R) / 2, this.h - 10, { align: 'center', color: ink });
      let x = row2 ? 6 : 6 + tw + 14; const Yk = row2 ? 30 : 11;
      for (const { s, w } of keys) { this.line(x, Yk, x + 14, Yk, FB.ink(s.color), 3, s.dash && [4, 4]); this.lab(s.label, x + 20, Yk, { color: ink }); x += w; }
      return this;
    }
    lab(s, x, y, { align = 'left', color, weight = 500, size = 13, halo } = {}) {
      s = FB.tr(s); const c = this.c; c.font = `${weight} ${size}px ${SANS}`; c.textAlign = align; c.textBaseline = 'middle';
      if (halo) { c.strokeStyle = FB.ink('paper'); c.lineWidth = 4; c.strokeText(s, x, y); }
      c.fillStyle = color || FB.ink('ink'); c.fillText(s, x, y);
    }
    clip(fn) {
      const c = this.c, a = this.area; c.save(); c.beginPath(); c.rect(a.L - 1, a.T - 2, a.R - a.L + 2, a.B - a.T + 4); c.clip(); fn(); c.restore();
    }
    /** pts in graph units, or a function sampled across the axis. */
    curve(pts, color, { w = 2, dash, n = 240, from, to, fill } = {}) {
      if (typeof pts === 'function') {
        const f = pts, a = from ?? this.r.x0, b = to ?? this.r.x1; pts = [];
        for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; pts.push([x, f(x)]); }
      }
      if (pts.length < 2) return;
      const c = this.c, H = this.h * 3;
      this.clip(() => {
        const trace = () => { c.beginPath(); let pen = false; for (const [x, y] of pts) { if (!isFinite(y)) { pen = false; continue; } const Y = FB.clamp(this.Y(y), -H, 2 * H); pen ? c.lineTo(this.X(x), Y) : c.moveTo(this.X(x), Y); pen = true; } };
        if (fill) {
          trace(); const z = this.Y(FB.clamp(0, this.r.y0, this.r.y1));
          c.lineTo(this.X(pts[pts.length - 1][0]), z); c.lineTo(this.X(pts[0][0]), z); c.closePath();
          c.globalAlpha = 0.16; c.fillStyle = FB.ink(color); c.fill(); c.globalAlpha = 1;
        }
        trace(); c.strokeStyle = FB.ink(color); c.lineWidth = w; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]);
      });
    }
    dot(x, y, color, r = 5) { this.disc(this.X(x), this.Y(y), r, { fill: FB.ink(color), stroke: FB.ink('paper'), w: 2 }); }
    /** Reference line at a value, dashed, with a label. */
    ref(axis, v, label, color = 'ink2') {
      const a = this.area, col = FB.ink(color);
      if (axis === 'x') { const X = this.X(v); if (X < a.L || X > a.R) return; this.line(X, a.T, X, a.B, col, 1.25, [4, 4]); if (label) this.lab(label, X + 5, a.T + 8, { halo: true }); }
      else { const Y = this.Y(v); if (Y < a.T - 1 || Y > a.B + 1) return; this.line(a.L, Y, a.R, Y, col, 1.25, [4, 4]); if (label) this.lab(label, a.L + 6, Y - 9, { halo: true }); }
    }
  }
  FB.Graph = Graph;

  /**
   * A graph against time fed from a run's history.
   * def: {label, unit, series: [{label, color, f(s, p, run)}], range, window}
   */
  FB.timeGraph = function (canvas, def, run) {
    let cache = [], at = 0, yr = null;
    const sync = () => {
      const H = run.hist;
      if (at > H.length || (at && cache.stamp !== run.stamp)) { cache = []; at = 0; yr = null; }
      if (!at) { cache = def.series.map(() => []); cache.stamp = run.stamp; }
      for (; at < H.length; at++) def.series.forEach((s, i) => cache[i].push(s.f(H[at].s, H[at].p, run)));
    };
    const g = new Graph(canvas, g => {
      sync();
      const H = run.hist, tEnd = H[H.length - 1].t, span = run.def.span ? run.def.span(run.p) : 5;
      const win = def.window || run.def.window;
      const x1 = win ? Math.max(win, tEnd) : Math.max(span, tEnd), x0 = win ? x1 - win : 0;
      let i0 = 0; if (win) while (i0 < H.length - 1 && H[i0].t < x0 - 0.05) i0++;
      let lo = Infinity, hi = -Infinity;
      if (def.range) [lo, hi] = def.range(run.p, run);
      else {
        for (const y of cache) for (let i = i0; i < y.length; i++) { if (y[i] < lo) lo = y[i]; if (y[i] > hi) hi = y[i]; }
        if (yr && !win) { lo = Math.min(lo, yr[0]); hi = Math.max(hi, yr[1]); }
        [lo, hi] = FB.niceRange(lo, hi, def.zero !== false);
        yr = [lo, hi];
      }
      const tk = run.def.tk || 1; // the lab's clock can run in hours
      g.axes([x0 * tk, x1 * tk], [lo, hi], { yl: `${def.label}${def.unit ? ` (${def.unit})` : ''}`, xu: run.def.tu || 's', legend: def.series.length > 1 ? def.series : null, ny: canvas.clientHeight > 150 ? 4 : 3 });
      const step = Math.max(1, Math.floor((H.length - i0) / 900));
      def.series.forEach((s, k) => {
        const pts = []; for (let i = i0; i < H.length; i += step) pts.push([H[i].t * tk, cache[k][i]]);
        if ((H.length - 1 - i0) % step) pts.push([tEnd * tk, cache[k][H.length - 1]]);
        g.curve(pts, s.color, { dash: s.dash });
      });
      const v = run.view == null ? H.length - 1 : run.view;
      if (run.view != null) { const X = g.X(H[v].t * tk); g.line(X, g.area.T, X, g.area.B, FB.ink('ink'), 1.5); }
      def.series.forEach((s, k) => { const y = cache[k][v]; if (isFinite(y) && H[v].t >= x0 && y >= lo && y <= hi) g.dot(H[v].t * tk, y, s.color, 4.5); });
    });
    return g;
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

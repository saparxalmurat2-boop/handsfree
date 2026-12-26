/* Pieces that several labs draw. */
(function (root) {
  'use strict';
  const FB = root.FB, C = FB.C;

  FB.G = 9.8;
  /** Smallest of a set of round sizes that holds x. */
  const snap = (x, sizes = [1, 1.5, 2, 3, 5, 8, 12, 20, 30, 50, 80, 120, 200, 300, 500, 800, 1200, 2000]) => sizes.find(s => s >= x) || x;

  /** Columns for energies: one per item, value above, name below. */
  function bars(g, { yl, items, lo = 0, hi }) {
    if (!(hi > lo)) hi = lo + 1;
    g.axes([0, items.length], [lo, hi], { yl, xt: [], ny: 3 });
    items.forEach((it, i) => {
      const cx = g.X(i + 0.5), w = Math.min(24, g.S(1) * 0.5), v = FB.clamp(it.v, lo, hi);
      const y0 = g.Y(0), y1 = g.Y(v), up = v >= 0, r = Math.min(4, Math.abs(y1 - y0));
      const c = g.c; c.fillStyle = FB.ink(it.color); c.beginPath();
      if (c.roundRect) c.roundRect(cx - w / 2, Math.min(y0, y1), w, Math.abs(y1 - y0), up ? [r, r, 0, 0] : [0, 0, r, r]); else c.rect(cx - w / 2, Math.min(y0, y1), w, Math.abs(y1 - y0));
      c.fill();
      g.lab(FB.fixed(it.v, it.dp ?? (Math.abs(hi) >= 100 ? 0 : 1)), cx, y1 + (up ? -9 : 10), { align: 'center', halo: true, weight: 600 });
      g.lab(it.label, cx, g.area.B + 13, { align: 'center', color: FB.ink('ink') });
    });
  }

  /**
   * A free-body diagram: a dot, and each force as an arrow starting on it.
   * forces: [{x, y, label, color, side}] in newtons; per: px per newton.
   */
  function fbd(pl, cx, cy, forces, per, { r = 6 } = {}) {
    for (const f of forces) pl.arrow(cx, cy, f.x * per, f.y * per, f.color || C.F, f.label, { side: f.side || 0 });
    pl.disc(cx, cy, r, { fill: C.ink, stroke: C.bg, w: 2 });
  }

  /** A cart seen from the side, wheels on the line y. */
  function cart(pl, x, y, w, hgt, { alpha = 1, fill = C.ink, label } = {}) {
    const r = Math.max(4, hgt * 0.2);
    pl.box(x, y - r * 1.4 - hgt / 2, w, hgt, 0, { fill, alpha });
    pl.disc(x - w * 0.3, y - r, r, { fill: C.dim, alpha }); pl.disc(x + w * 0.3, y - r, r, { fill: C.dim, alpha });
    if (label) pl.text(label, x, y - r * 1.4 - hgt / 2, { size: Math.min(15, hgt * 0.55), color: '#121316', align: 'center', weight: 700 });
  }

  const floor = (pl, y = pl.Y(0), x0 = 0, x1 = pl.w) => pl.surface(x0, y, x1, y);
  /** One quiet line of text in the corner of a plate. */
  const note = (pl, s, { right, top = 18 } = {}) => pl.text(s, right ? pl.w - 16 : 16, top, { color: C.dim, align: right ? 'right' : 'left', halo: true });

  /** Smooth curve through equally spaced heights (Catmull-Rom): value, slope and second derivative at x. */
  function spline(ys, x0, dx) {
    const n = ys.length, at = i => i < 0 ? 2 * ys[0] - ys[1] : i >= n ? 2 * ys[n - 1] - ys[n - 2] : ys[i];
    return x => {
      const u = FB.clamp((x - x0) / dx, 0, n - 1 - 1e-9), i = Math.floor(u), t = u - i;
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      const k1 = (c - a) / 2, k2 = a - 2.5 * b + 2 * c - 0.5 * d, k3 = 1.5 * (b - c) + 0.5 * (d - a);
      return [b + t * (k1 + t * (k2 + t * k3)), (k1 + t * (2 * k2 + t * 3 * k3)) / dx, (2 * k2 + 6 * k3 * t) / (dx * dx)];
    };
  }

  /** Nearly square or taller, as on a phone: labs stack their pieces instead of setting them side by side. */
  const tall = pl => pl.w / pl.h < 1.25;

  FB.parts = { tall, snap, bars, fbd, cart, floor, note, spline };
})(typeof globalThis !== 'undefined' ? globalThis : this);

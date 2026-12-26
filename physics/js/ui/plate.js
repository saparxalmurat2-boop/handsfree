/* A plate is a black canvas that things are "photographed" on. This is the only
   drawing code the labs and covers use, so they all look like one set. */
(function (root) {
  'use strict';
  const FB = root.FB;

  const C = FB.C = {
    bg: '#0e0f11', ink: '#f4f4f1', dim: '#9a9da4', faint: '#4a4e56', grid: '#22252a', solid: '#2b2e34',
    x: '#5b9dff', v: '#12b896', a: '#cc900f', F: '#f0713a', p: '#ea5f9d',
    pos: '#f0713a', neg: '#5b9dff',
  };
  const SANS = '"Mona Sans", "Helvetica Neue", Helvetica, Arial, sans-serif';
  const MATH = 'KaTeX_Math, "Times New Roman", serif';
  const ROMAN = 'KaTeX_Main, "Times New Roman", serif';

  // Canvas text doesn't fetch web fonts by itself: ask once, then repaint what's on screen.
  const live = new Set();
  let asked = false;
  function loadFonts() {
    if (asked || !document.fonts) return; asked = true;
    Promise.all(['italic 17px KaTeX_Math', '17px KaTeX_Main', '600 14px "Mona Sans"'].map(f => document.fonts.load(f, 'xθ0'))).then(repaint, () => {});
  }
  const repaint = () => live.forEach(p => p.paint());
  FB.repaintAll = repaint;

  // Colours from the style sheet, resolved for the theme in use.
  let probe = null; const inks = new Map();
  FB.ink = function (name) {
    if (inks.has(name)) return inks.get(name);
    if (!probe) { probe = document.createElement('i'); probe.style.display = 'none'; document.body.append(probe); }
    probe.style.color = `var(--${name})`;
    const c = getComputedStyle(probe).color; inks.set(name, c); return c;
  };
  if (root.document && root.matchMedia) {
    const again = () => { inks.clear(); repaint(); };
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', again);
    new MutationObserver(again).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  }

  class Plate {
    /** draw(plate) repaints everything; it runs on resize and whenever paint() is called. */
    constructor(canvas, draw) {
      this.cv = canvas; this.c = canvas.getContext('2d'); this.draw = draw;
      this.bg = C.bg; this.w = this.h = 0; this.sx = 1; this.ox = 0; this.oy = 0; this.sy = 1;
      this.ro = new ResizeObserver(() => this.fit());
      this.ro.observe(canvas);
      live.add(this); loadFonts();
    }
    destroy() { this.ro.disconnect(); live.delete(this); }
    fit() {
      const r = this.cv.getBoundingClientRect();
      const w = Math.round(r.width), h = Math.round(r.height);
      if (!w || !h) return;
      const dpr = Math.min(3, root.devicePixelRatio || 1);
      if (this.cv.width !== Math.round(w * dpr) || this.cv.height !== Math.round(h * dpr)) {
        this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
      }
      this.w = w; this.h = h; this.dpr = dpr;
      this.paint();
    }
    paint() {
      if (!this.w) return;
      const c = this.c;
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      c.globalAlpha = 1; c.setLineDash([]); c.lineCap = 'round'; c.lineJoin = 'round';
      if (this.bg) { c.fillStyle = this.bg; c.fillRect(0, 0, this.w, this.h); } else c.clearRect(0, 0, this.w, this.h);
      this.draw(this);
    }

    // ---------- world coordinates ----------
    /** Map a world box onto the plate, y up. With equal scales unless stretch is set. pad: [top,right,bottom,left] px. */
    world(x0, x1, y0, y1, { pad = [14, 14, 14, 14], stretch = false, ax = 0.5, ay = 0.5 } = {}) {
      const [t, r, b, l] = pad, W = this.w - l - r, H = this.h - t - b;
      let sx = W / (x1 - x0), sy = H / (y1 - y0);
      if (!stretch) sx = sy = Math.min(sx, sy);
      this.sx = sx; this.sy = sy;
      this.ox = l + (W - sx * (x1 - x0)) * ax - sx * x0;
      this.oy = t + (H - sy * (y1 - y0)) * (1 - ay) + sy * y1;
      return this;
    }
    X(x) { return this.ox + this.sx * x; }
    Y(y) { return this.oy - this.sy * y; }
    S(d) { return this.sx * d; }
    /** Pointer position back into world units. */
    at(px, py) { return [(px - this.ox) / this.sx, (this.oy - py) / this.sy]; }

    // ---------- marks, all in pixels ----------
    line(x1, y1, x2, y2, color = C.ink, w = 2, dash) {
      const c = this.c; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
      c.strokeStyle = color; c.lineWidth = w; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]);
    }
    path(pts, color = C.ink, w = 2, { close, fill, dash } = {}) {
      if (!pts.length) return;
      const c = this.c; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
      if (close) c.closePath();
      if (fill) { c.fillStyle = fill; c.fill(); }
      if (color) { c.strokeStyle = color; c.lineWidth = w; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); }
    }
    disc(x, y, r, { fill = C.ink, stroke = C.bg, w = 1.5, alpha = 1 } = {}) {
      const c = this.c; c.globalAlpha = alpha; c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, 7);
      if (fill) { c.fillStyle = fill; c.fill(); }
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(); }
      c.globalAlpha = 1;
    }
    /** A lit sphere: what a white ball looks like in a strobe photograph. */
    ball(x, y, r, alpha = 1) {
      const c = this.c, g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#dededb'); g.addColorStop(1, '#8a8c90');
      this.disc(x, y, r, { fill: g, alpha });
    }
    box(cx, cy, w, h, ang = 0, { fill = C.ink, stroke = C.bg, lw = 1.5, alpha = 1, r = 2 } = {}) {
      const c = this.c; c.save(); c.globalAlpha = alpha; c.translate(cx, cy); c.rotate(ang);
      c.beginPath(); if (c.roundRect) c.roundRect(-w / 2, -h / 2, w, h, r); else c.rect(-w / 2, -h / 2, w, h);
      if (fill) { c.fillStyle = fill; c.fill(); }
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
      c.restore();
    }
    /** Arrow from (x,y) by (dx,dy) px, up = positive dy. label is math like F_N. */
    arrow(x, y, dx, dy, color, label, { w = 3, side = 0, size = 17, gap = 14 } = {}) {
      const L = Math.hypot(dx, dy); if (L < 1.5) return;
      const c = this.c, x2 = x + dx, y2 = y - dy, ux = dx / L, uy = -dy / L, hd = Math.min(11, L * 0.6);
      this.line(x, y, x2 - ux * hd * 0.7, y2 - uy * hd * 0.7, color, w);
      c.beginPath(); c.moveTo(x2, y2);
      c.lineTo(x2 - ux * hd - uy * hd * 0.5, y2 - uy * hd + ux * hd * 0.5);
      c.lineTo(x2 - ux * hd + uy * hd * 0.5, y2 - uy * hd - ux * hd * 0.5);
      c.closePath(); c.fillStyle = color; c.fill();
      if (label) {
        // Sit just past the tip, or to one side of it when asked.
        const off = gap, lx = x2 + ux * off + -uy * side * off, ly = y2 + uy * off + ux * side * off;
        this.math(label, FB.clamp(lx, 12, this.w - 12), FB.clamp(ly, 12, this.h - 12), { size });
      }
    }
    text(s, x, y, { size = 13, color = C.ink, align = 'left', base = 'middle', weight = 500, halo = false } = {}) {
      s = FB.tr(s); const c = this.c; c.font = `${weight} ${size}px ${SANS}`; c.textAlign = align; c.textBaseline = base;
      if (halo) { c.strokeStyle = C.bg; c.lineWidth = 4; c.strokeText(s, x, y); }
      c.fillStyle = color; c.fillText(s, x, y);
    }
    /** Variable names in the math face, with one subscript: v_0, F_N, \u03b8. Centred on (x,y). */
    math(s, x, y, { size = 17, color = C.ink, align = 'center' } = {}) {
      const c = this.c, [b, sub] = s.split('_');
      const greek = /^[\u0391-\u03a9\u03b1-\u03c9]/.test(b);
      const f1 = `italic ${size}px ${MATH}`, f2 = `${Math.round(size * 0.7)}px ${ROMAN}`;
      c.font = f1; const w1 = c.measureText(b).width; let w2 = 0;
      if (sub) { c.font = f2; w2 = c.measureText(sub).width + 1; }
      const x0 = align === 'center' ? x - (w1 + w2) / 2 : align === 'right' ? x - w1 - w2 : x;
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      const put = (t, f, px, py) => { c.font = f; c.strokeStyle = C.bg; c.lineWidth = 4; c.strokeText(t, px, py); c.fillStyle = color; c.fillText(t, px, py); };
      put(b, f1, x0, y + size * 0.32);
      if (sub) put(sub, f2, x0 + w1 + 1, y + size * 0.52);
      return greek;
    }
    /** Zigzag spring between two points. */
    spring(x1, y1, x2, y2, { n = 11, amp = 9, color = C.dim, w = 2 } = {}) {
      const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, lead = Math.min(12, L * 0.12);
      const pts = [[x1, y1], [x1 + ux * lead, y1 + uy * lead]];
      for (let i = 0; i < n; i++) {
        const s = lead + (L - 2 * lead) * (i + 0.5) / n, k = i % 2 ? 1 : -1;
        pts.push([x1 + ux * s - uy * amp * k, y1 + uy * s + ux * amp * k]);
      }
      pts.push([x2 - ux * lead, y2 - uy * lead], [x2, y2]);
      this.path(pts, color, w);
    }
    /** A solid surface: a line with short hatches behind it (below for left-to-right). */
    surface(x1, y1, x2, y2, { color = C.dim, gap = 11, len = 8 } = {}) {
      const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      this.line(x1, y1, x2, y2, color, 2);
      for (let s = gap / 2; s < L; s += gap) {
        const px = x1 + ux * s, py = y1 + uy * s;
        this.line(px, py, px - ux * len * 0.7 - uy * len, py - uy * len * 0.7 + ux * len, C.faint, 1);
      }
    }
    /** Ruler along the bottom or left edge in world units. */
    ruler(x0, x1, y, step, unit, { major = 1, color = C.dim } = {}) {
      const c = this.c, Y = this.Y(y);
      this.line(this.X(x0), Y, this.X(x1), Y, C.faint, 1);
      let i = 0;
      for (let x = x0; x <= x1 + 1e-9; x += step, i++) {
        const maj = i % major === 0;
        this.line(this.X(x), Y, this.X(x), Y + (maj ? 7 : 4), C.faint, 1);
        if (maj) this.text(FB.dec(x, 2), this.X(x), Y + 17, { size: 12, color, align: 'center' });
      }
      this.text(unit, this.X(x1) + 8, Y + 17, { size: 12, color });
      return c;
    }
  }
  FB.Plate = Plate;

  /** Drive a function every frame while the element is on screen. Returns {start, stop, on}. */
  FB.loop = function (el, frame) {
    let raf = 0, last = 0, want = false, seen = true;
    const tick = t => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
      frame(dt);
    };
    const sync = () => {
      const run = want && seen;
      if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
      if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    const io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; sync(); }, { threshold: 0.05 });
    io.observe(el);
    return {
      start() { want = true; sync(); }, stop() { want = false; sync(); },
      get on() { return want; },
      destroy() { want = false; sync(); io.disconnect(); },
    };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

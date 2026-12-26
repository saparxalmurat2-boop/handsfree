/* The photograph on each volume's cover. All four are small simulations drawn
   the way a strobe camera sees them: equal time between exposures. */
(function (root) {
  'use strict';
  const FB = root.FB, C = FB.C;

  /** Pointer events as (phase, x, y) in plate pixels. */
  function pointer(canvas, fn) {
    let held = false;
    const at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const down = e => { held = true; canvas.setPointerCapture(e.pointerId); fn('down', ...at(e)); };
    const move = e => { if (held) fn('move', ...at(e)); };
    const up = e => { if (held) { held = false; fn('up', ...at(e)); } };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
  }
  FB.pointer = pointer;

  // ---------- Physics 1: a bouncing ball ----------
  function ball(canvas) {
    const TOP = 1.12, R = 0.032, FLASH = 1 / 30, SLOW = 0.42, E = 0.87;
    let span = 1.4, s, shots, clock, held = false;
    const drop = (x, y, vx) => { s = { x, y, vx, vy: 0, over: false }; shots = [[x, y]]; clock = 0; };
    const sub = dt => {
      s.vy -= 9.8 * dt; s.y += s.vy * dt; s.x += s.vx * dt;
      if (s.y < R && s.vy < 0) { s.y = R; s.vy = -s.vy * E; }
      if (s.x > span + R * 2) s.over = true;
    };
    const advance = t => {
      const h = 1 / 1200;
      for (let k = Math.round(t / h); k > 0 && !s.over; k--) {
        sub(h); clock += h;
        if (clock >= FLASH - 1e-9) { clock -= FLASH; shots.push([s.x, s.y]); }
      }
    };
    const plate = new FB.Plate(canvas, p => {
      p.world(0, 1, 0, TOP, { pad: [10, 0, 78, 0], stretch: false, ax: 0 });
      const w = p.w / p.sx;
      if (Math.abs(w - span) > 1e-6) { span = w; if (!held) fresh(true); }
      p.line(0, p.Y(0), p.w, p.Y(0), C.faint, 1);
      for (const [x, y] of shots) p.ball(p.X(x), p.Y(y), p.S(R));
      if (!s.over && !held) p.ball(p.X(s.x), p.Y(s.y), p.S(R));
    });
    function fresh(quiet) {
      drop(R * 1.6, 1.04, span / 2.55);
      if (FB.reducedMotion() || quiet === 'done') advance(9);
    }
    fresh();
    const loop = FB.loop(canvas, dt => { if (!held && !s.over) { advance(dt * SLOW); plate.paint(); } else if (s.over) loop.stop(); });
    pointer(canvas, (phase, px, py) => {
      const [x, y] = plate.at(px, py);
      held = phase !== 'up';
      drop(FB.clamp(x, R, span * 0.8), FB.clamp(y, R * 2, 1.08), Math.max(0.12, (span - x) / 2.2));
      if (!held && FB.reducedMotion()) advance(9);
      plate.paint();
      if (!held) loop.start();
    });
    if (!FB.reducedMotion()) loop.start();
    return () => { loop.destroy(); plate.destroy(); };
  }

  // ---------- C: Mechanics: a wrench sliding and spinning on a frictionless table ----------
  /** Outline in units of the wrench's length, centre of mass at the origin, plus the hole in the ring end. */
  const WRENCH = (() => {
    const p = [];
    const arc = (cx, cy, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
    const xr = -0.56, xj = 0.3, rr = 0.105, rj = 0.15, hw = 0.048;
    arc(xr, 0, rr, 0.46, 2 * Math.PI - 0.46, 22);                 // ring end
    p.push([xj - 0.17, -hw]);
    arc(xj, 0, rj, Math.PI + 0.5, 2 * Math.PI - 0.42, 14);        // lower jaw
    p.push([xj + 0.02, -0.062], [xj - 0.035, 0], [xj + 0.02, 0.062]); // the opening
    arc(xj, 0, rj, 0.42, Math.PI - 0.5, 14);                      // upper jaw
    p.push([xr + 0.1, hw]);
    return { p, hole: [xr, 0, 0.055] };
  })();
  function wrench(canvas) {
    const N = 10, FLASH = 0.15;
    let s, t, over;
    const fresh = () => {
      const r = Math.random;
      s = { x0: 0.14, y0: 0.7 + 0.05 * r(), x1: 0.87, y1: 0.3 + 0.08 * r(), a0: 2.3 + r() * 0.6, w: 0.56 + r() * 0.14 };
      t = 0; over = false;
      if (FB.reducedMotion()) { t = N; over = true; }
    };
    const one = (p, k, live) => {
      const f = k / (N - 1), L = Math.min(p.w, p.h * 1.2) * 0.4;
      const x = FB.lerp(s.x0, s.x1, f) * p.w, y = FB.lerp(s.y0, s.y1, f) * (p.h - 60) + 6, a = s.a0 - s.w * k;
      const c = p.c; c.save(); c.translate(x, y); c.rotate(a); c.scale(L, L);
      c.beginPath(); WRENCH.p.forEach(([u, v], i) => i ? c.lineTo(u, v) : c.moveTo(u, v)); c.closePath();
      c.moveTo(WRENCH.hole[0] + WRENCH.hole[2], 0); c.arc(WRENCH.hole[0], 0, WRENCH.hole[2], 0, 7, true);
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = live ? '#8d8e90' : '#57585b'; c.fill('evenodd');
      c.restore();
      return [x, y];
    };
    const plate = new FB.Plate(canvas, p => {
      const k = Math.min(N - 1, Math.floor(t));
      const pts = [];
      for (let i = 0; i <= k; i++) pts.push(one(p, i));
      if (!over) pts.push(one(p, Math.min(N - 1, t), true));
      if (over) p.line(pts[0][0], pts[0][1], pts[N - 1][0], pts[N - 1][1], C.x, 2);
      pts.forEach(([x, y], i) => {
        if (!over && i === pts.length - 1) return;
        p.disc(x, y, 6.5, { fill: '#fff', stroke: '#0e0f11', w: 2 });
        p.line(x - 6, y, x + 6, y, '#0e0f11', 1.6); p.line(x, y - 6, x, y + 6, '#0e0f11', 1.6);
      });
    });
    fresh();
    const loop = FB.loop(canvas, dt => { t += dt / FLASH * 0.5; if (t >= N - 1) { over = true; loop.stop(); } plate.paint(); });
    pointer(canvas, ph => { if (ph === 'down') { fresh(); plate.paint(); if (!over) loop.start(); } });
    if (!over) loop.start();
    return () => { loop.destroy(); plate.destroy(); };
  }

  // ---------- Physics 2: a ripple tank with two sources ----------
  function ripples(canvas) {
    const off = document.createElement('canvas'), oc = off.getContext('2d');
    let src = [[0.3, 0.62], [0.52, 0.62]], phase = 0, gw = 0, gh = 0, img, d1, d2, held = -1, ran = 0;
    const LAMBDA = 0.072;
    const dists = p => {
      gw = Math.max(80, Math.round(p.w / 3)); gh = Math.max(60, Math.round(p.h / 3));
      off.width = gw; off.height = gh; img = oc.createImageData(gw, gh);
      d1 = new Float32Array(gw * gh); d2 = new Float32Array(gw * gh);
      const k = p.w / gw, unit = Math.max(p.w, p.h);
      for (let j = 0, i = 0; j < gh; j++) for (let x = 0; x < gw; x++, i++) {
        const px = x * k / unit, py = j * k / unit;
        d1[i] = Math.hypot(px - src[0][0] * p.w / unit, py - src[0][1] * p.h / unit);
        d2[i] = Math.hypot(px - src[1][0] * p.w / unit, py - src[1][1] * p.h / unit);
      }
    };
    const plate = new FB.Plate(canvas, p => {
      if (!d1 || off.width !== Math.max(80, Math.round(p.w / 3)) || held === -2) dists(p);
      const kk = 2 * Math.PI / LAMBDA, D = img.data;
      for (let i = 0, n = gw * gh; i < n; i++) {
        const a = Math.cos(kk * d1[i] - phase) / Math.sqrt(1 + 9 * d1[i]) + Math.cos(kk * d2[i] - phase) / Math.sqrt(1 + 9 * d2[i]);
        // Light through water: crests focus it, troughs spread it.
        const v = 58 + 78 * a + 34 * a * Math.abs(a), g = v < 14 ? 14 : v > 245 ? 245 : v, q = i * 4;
        D[q] = g; D[q + 1] = g; D[q + 2] = g + 2; D[q + 3] = 255;
      }
      oc.putImageData(img, 0, 0);
      p.c.imageSmoothingEnabled = true; p.c.imageSmoothingQuality = 'high';
      p.c.drawImage(off, 0, 0, p.w, p.h);
      const shade = p.c.createLinearGradient(0, p.h - 120, 0, p.h);
      shade.addColorStop(0, 'rgba(14,15,17,0)'); shade.addColorStop(1, 'rgba(14,15,17,.92)');
      p.c.fillStyle = shade; p.c.fillRect(0, p.h - 120, p.w, 120);
      for (const [x, y] of src) p.disc(x * p.w, y * p.h, 7, { fill: '#fff', stroke: '#0e0f11', w: 3 });
    });
    const loop = FB.loop(canvas, dt => { phase += dt * 5.2; ran += dt; if (ran > 14 && held < 0) loop.stop(); plate.paint(); });
    pointer(canvas, (ph, x, y) => {
      const u = x / plate.w, v = y / plate.h;
      if (ph === 'down') held = Math.hypot(u - src[0][0], v - src[0][1]) < Math.hypot(u - src[1][0], v - src[1][1]) ? 0 : 1;
      if (held >= 0) src[held] = [FB.clamp(u, 0.04, 0.96), FB.clamp(v, 0.06, 0.94)];
      const h = held; held = -2; dists(plate); held = ph === 'up' ? -1 : h;
      ran = 0; plate.paint();
      if (!FB.reducedMotion()) loop.start();
    });
    if (!FB.reducedMotion()) loop.start();
    return () => { loop.destroy(); plate.destroy(); };
  }

  // ---------- C: E&M: iron filings around a bar magnet ----------
  function filings(canvas) {
    let m = { x: 0.5, y: 0.44, a: -0.42 }, bits = [], hold = null, settle = 1;
    const poles = p => {
      const L = Math.min(p.w, p.h) * 0.17, cx = m.x * p.w, cy = m.y * p.h;
      return { L, n: [cx + L * Math.cos(m.a), cy + L * Math.sin(m.a)], s: [cx - L * Math.cos(m.a), cy - L * Math.sin(m.a)] };
    };
    const field = (x, y, P) => {
      const ax = x - P.n[0], ay = y - P.n[1], bx = x - P.s[0], by = y - P.s[1];
      const ra = Math.pow(ax * ax + ay * ay + 60, 1.5), rb = Math.pow(bx * bx + by * by + 60, 1.5);
      return [ax / ra - bx / rb, ay / ra - by / rb];
    };
    let made = '';
    const scatter = p => {
      const key = p.w + 'x' + p.h; if (made === key) return; made = key;
      const r = FB.rng(7), gap = Math.max(9, Math.sqrt(p.w * p.h / 3400)); bits = [];
      for (let y = gap / 2; y < p.h; y += gap) for (let x = gap / 2; x < p.w; x += gap) {
        bits.push({ x: x + r.float(-gap, gap) * 0.55, y: y + r.float(-gap, gap) * 0.55, a: r.float(0, 3.14), l: r.float(0.45, 0.8) * gap, j: r.float(-0.16, 0.16) });
      }
    };
    const plate = new FB.Plate(canvas, p => {
      scatter(p);
      const P = poles(p), c = p.c, B0 = 1 / Math.pow(P.L * 1.5, 2), k = FB.reducedMotion() ? 1 : 0.22;
      settle = 0;
      for (const b of bits) {
        const [fx, fy] = field(b.x, b.y, P), B = Math.hypot(fx, fy);
        let d = Math.atan2(fy, fx) + b.j - b.a; d -= Math.PI * Math.round(d / Math.PI); // a filing has no head or tail
        b.a += d * k; settle = Math.max(settle, Math.abs(d));
        const g = Math.min(1, 0.34 + 0.66 * Math.pow(B / B0, 0.45)), v = Math.round(60 + 185 * g);
        c.strokeStyle = `rgb(${v},${v},${v - 3})`; c.lineWidth = 1.1 + 0.9 * g;
        const dx = Math.cos(b.a) * b.l, dy = Math.sin(b.a) * b.l;
        c.beginPath(); c.moveTo(b.x - dx, b.y - dy); c.lineTo(b.x + dx, b.y + dy); c.stroke();
      }
      const cx = m.x * p.w, cy = m.y * p.h, W = P.L * 2.3, H = P.L * 0.52;
      p.box(cx, cy, W + 8, H + 8, m.a, { fill: C.bg, stroke: null, r: 5 });
      const c2 = p.c; c2.save(); c2.translate(cx, cy); c2.rotate(m.a);
      c2.fillStyle = '#f4f4f1'; c2.fillRect(-W / 2, -H / 2, W, H);
      c2.fillStyle = '#0e0f11'; c2.fillRect(-1, -H / 2, 2, H);
      c2.fillStyle = '#121316'; c2.font = `800 ${Math.round(H * 0.6)}px "Mona Sans", sans-serif`; c2.textAlign = 'center'; c2.textBaseline = 'middle';
      c2.fillText('S', -W / 4, 1); c2.fillText('N', W / 4, 1); c2.restore();
      const shade = c.createLinearGradient(0, p.h - 110, 0, p.h);
      shade.addColorStop(0, 'rgba(14,15,17,0)'); shade.addColorStop(1, 'rgba(14,15,17,.92)');
      c.fillStyle = shade; c.fillRect(0, p.h - 110, p.w, 110);
    });
    const loop = FB.loop(canvas, () => { plate.paint(); if (settle < 0.004 && !hold) loop.stop(); });
    pointer(canvas, (ph, x, y) => {
      if (ph === 'down') {
        const P = poles(plate), near = Math.hypot(x - m.x * plate.w, y - m.y * plate.h);
        hold = near < P.L * 0.45 ? { dx: x - m.x * plate.w, dy: y - m.y * plate.h } : { spin: Math.atan2(y - m.y * plate.h, x - m.x * plate.w) - m.a };
      } else if (ph === 'move' && hold) {
        if (hold.spin !== undefined) m.a = Math.atan2(y - m.y * plate.h, x - m.x * plate.w) - hold.spin;
        else { m.x = FB.clamp((x - hold.dx) / plate.w, 0.1, 0.9); m.y = FB.clamp((y - hold.dy) / plate.h, 0.1, 0.9); }
      } else hold = null;
      plate.paint(); loop.start();
    });
    loop.start();
    return () => { loop.destroy(); plate.destroy(); };
  }

  FB.covers = {
    p1: { start: ball, get caption() { return FB.t('A ball, photographed 30 times a second. The steps sideways are all equal; the steps up and down are not. Drag it somewhere and let go.', "Soniyasiga 30 marta suratga olingan koptok. Yon tomonga qadamlar teng, yuqoriga va pastga qadamlar esa teng emas. Koptokni surib, qo'yib yuboring."); } },
    p2: { start: ripples, get caption() { return FB.t('Two sources in a ripple tank. Along the still, gray lines the waves arrive exactly out of step. Drag either source.', "To'lqin vannasidagi ikki manba. Kulrang, tinch chiziqlar bo'ylab to'lqinlar qarama-qarshi fazada yetib keladi. Istalgan manbani suring."); } },
    cm: { start: wrench, get caption() { return FB.t('A wrench sliding on a frictionless table. It tumbles, but its center of mass, marked with a cross, moves in a straight line. Tap to throw it again.', "Ishqalanishsiz stolda sirpanayotgan gayka kaliti. U aylanadi, lekin xoch bilan belgilangan massa markazi to'g'ri chiziq bo'ylab ketadi. Qayta otish uchun bosing."); } },
    em: { start: filings, get caption() { return FB.t('Iron filings around a bar magnet. Each one turns to point along the field. Drag the magnet, or pull near one end to turn it.', "Magnit atrofidagi temir qipiqlari. Har biri maydon bo'ylab buriladi. Magnitni suring yoki uchidan tortib buring."); } },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

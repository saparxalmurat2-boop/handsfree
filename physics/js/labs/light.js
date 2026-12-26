/* Labs on light: an optics bench, refraction, slits and gratings, thin films. */
(function (root) {
  'use strict';
  const FB = root.FB, C = FB.C, { tall, note } = FB.parts, RAD = FB.RAD;

  /** Screen colour of a wavelength in nanometres; black outside the visible range. */
  function hue(nm) {
    let r = 0, g = 0, b = 0;
    if (nm >= 380 && nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm >= 440 && nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm >= 490 && nm < 510) { g = 1; b = (510 - nm) / 20; }
    else if (nm >= 510 && nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm >= 580 && nm < 645) { r = 1; g = (645 - nm) / 65; } else if (nm >= 645 && nm <= 780) r = 1;
    const k = nm < 380 || nm > 780 ? 0 : nm < 420 ? 0.35 + 0.65 * (nm - 380) / 40 : nm > 700 ? 0.35 + 0.65 * (780 - nm) / 80 : 1;
    return [r, g, b].map(c => Math.round(255 * Math.pow(c * k, 0.8)));
  }
  const css = (a, k = 1) => `rgba(${a.join()},${k})`;
  /** A colour for any wavelength, with grey-violet and dull red standing in for what the eye can't see. */
  const beam = nm => nm < 390 ? '#a596ff' : nm > 740 ? '#a34a3c' : css(hue(nm).map(c => Math.round(c + (255 - c) * 0.22)));
  FB.parts.hue = hue; FB.parts.beam = beam;
  const head = (pl, x, y, g, color, r = 6) => pl.path([[x + r * Math.cos(g), y + r * Math.sin(g)], [x + r * Math.cos(g + 2.5), y + r * Math.sin(g + 2.5)], [x + r * Math.cos(g - 2.5), y + r * Math.sin(g - 2.5)]], null, 0, { close: true, fill: color });

  // ================= Optics bench =================
  const mir = p => p.kind === 'cm' || p.kind === 'vm', Fo = p => (p.kind === 'cl' || p.kind === 'cm' ? 1 : -1) * p.f;
  const image = p => { const d = 1 / Fo(p) - 1 / p.so, si = Math.abs(d) < 1e-6 ? Infinity : 1 / d; return { si, M: -si / p.so }; };
  FB.lensImage = image;
  const kindOf = p => { const { si, M } = image(p); if (!isFinite(si) || Math.abs(si) > 5000) return 'None: the rays leave parallel'; return `${si > 0 ? 'Real' : 'Virtual'}, ${M > 0 ? 'upright' : 'upside down'}, ${Math.abs(M) > 1.02 ? 'larger' : Math.abs(M) < 0.98 ? 'smaller' : 'same size'}`; };
  FB.addLab({
    id: 'lens', title: 'Lenses and mirrors', topics: ['o4', 'o2', 'o1'],
    blurb: 'Drag the arrow along the bench, or drag the focal point. Three rays are enough to find the image every time.',
    ratio: 2.3, ratioPhone: 1.5,
    controls: [
      { k: 'kind', label: 'On the bench', options: [['cl', 'Converging lens'], ['dl', 'Diverging lens'], ['cm', 'Concave mirror'], ['vm', 'Convex mirror']], v: 'cl' },
      { k: 'so', label: 'Object distance', unit: 'cm', min: 2, max: 58, by: 0.5, v: 35 }, { k: 'f', label: 'Focal length', unit: 'cm', min: 5, max: 25, by: 0.5, v: 15 }, { k: 'ho', label: 'Object height', unit: 'cm', min: 2, max: 14, by: 0.5, v: 9 },
    ],
    layers: [{ k: 'half', label: 'Cover the top half', color: 'dim', on: false }],
    draw(pl, s, p, run) {
      pl.world(-62, 62, -22, 22, { pad: [8, 0, 8, 0] });
      const { si, M } = image(p), f = Fo(p), m = mir(p), hi = M * p.ho, ix = m ? -si : si, X = x => pl.X(x), Y = y => pl.Y(y), HH = 18;
      pl.line(0, Y(0), pl.w, Y(0), C.faint, 1.5);
      for (const [x, n] of m ? [[-f, 'F'], [-2 * f, 'C']] : [[f, 'F'], [-f, 'F'], [2 * f, '2F'], [-2 * f, '2F']]) if (Math.abs(x) < 62) { pl.disc(X(x), Y(0), n === 'F' ? 6 : 4, { fill: n === 'F' ? C.x : C.dim }); if (n === 'F' || Math.abs(X(x) - X(ix)) > 34) pl.text(n, X(x), Y(0) + 20, { align: 'center', color: n === 'F' ? C.ink : C.dim, weight: 650 }); }
      // the lens or mirror itself
      const c = pl.c, x0 = X(0); c.beginPath();
      if (!m) { const b = pl.S(p.kind === 'cl' ? 2.8 * Math.sqrt(12 / p.f) : 0.9), e = pl.S(p.kind === 'cl' ? 0.2 : 0.9 + 1.7 * Math.sqrt(12 / p.f)); c.moveTo(x0 - e, Y(HH)); c.lineTo(x0 + e, Y(HH)); c.quadraticCurveTo(x0 + 2 * b - e, Y(0), x0 + e, Y(-HH)); c.lineTo(x0 - e, Y(-HH)); c.quadraticCurveTo(x0 - 2 * b + e, Y(0), x0 - e, Y(HH)); c.fillStyle = 'rgba(150,190,240,.28)'; c.fill(); c.strokeStyle = '#a9c3e8'; c.lineWidth = 2; c.stroke(); }
      else { const sag = pl.S(2.6 * Math.sqrt(12 / p.f)) * (p.kind === 'cm' ? -1 : 1); c.moveTo(x0 + sag, Y(HH)); c.quadraticCurveTo(x0 - sag, Y(0), x0 + sag, Y(-HH)); c.strokeStyle = '#d9e4f4'; c.lineWidth = 4; c.stroke(); for (let i = -8; i <= 8; i++) { const y = i * 2.1, xs = x0 + sag * (y / HH) ** 2; pl.line(xs + 4, Y(y), xs + 11, Y(y) + 7, C.faint, 1.5); } }
      const cover = run.show.half; if (cover) pl.box(x0 - pl.S(m ? 5 : 4), (Y(0) + Y(HH)) / 2, 8, Y(0) - Y(HH), 0, { fill: '#c9cbc7', r: 0 });
      // three rays from the tip
      const end = m ? -70 : 70, far = !isFinite(si) || Math.abs(si) > 1e4, slope = y => far ? -p.ho / p.so : (hi - y) / si;
      for (const y of [p.ho, 0, hi]) {
        if (!isFinite(y) || Math.abs(y) > HH) continue; const blocked = cover && y > 0.2, col = blocked ? '#4a4e56' : '#f4f4f1';
        const ax = X(-p.so), ay = Y(p.ho), bx = x0, by = Y(y); pl.line(ax, ay, bx, by, col, 1.8); head(pl, (ax + bx) / 2, (ay + by) / 2, Math.atan2(by - ay, bx - ax), col); if (blocked) continue;
        const k = slope(y), yEnd = y + (m ? -1 : 1) * k * end, ex = X(end), ey = Y(yEnd); pl.line(bx, by, ex, ey, col, 1.8); const q = Math.min(0.42, 26 / Math.abs(end)); head(pl, bx + (ex - bx) * q, by + (ey - by) * q, Math.atan2(ey - by, ex - bx), col);
        if (si < 0 && !far) pl.line(bx, by, X(ix), Y(hi), '#8f9198', 1.4, [5, 5]);
      }
      pl.arrow(X(-p.so), Y(0), 0, pl.S(p.ho), C.ink, '', { w: 5 });
      if (!far && Math.abs(ix) < 70) { pl.c.globalAlpha = cover ? 0.6 : 1; if (si > 0) pl.arrow(X(ix), Y(0), 0, pl.S(hi), C.F, '', { w: 5 }); else { pl.line(X(ix), Y(0), X(ix), Y(hi) + Math.sign(hi) * 9, C.F, 3.5, [7, 5]); head(pl, X(ix), Y(hi) + Math.sign(hi) * 6, hi > 0 ? -Math.PI / 2 : Math.PI / 2, C.F, 8); } pl.c.globalAlpha = 1; }
      const marks = (m ? [f, 2 * f] : [f, -f, 2 * f, -2 * f]).map(x => X(m ? -x : x)), low = x => marks.some(q => Math.abs(q - x) < 34) ? 38 : 20;
      if (!run.thumb) { pl.text('object', X(-p.so), Y(0) + low(X(-p.so)), { align: 'center', halo: true }); if (!far && Math.abs(ix) < 58) pl.text('image', X(ix), Y(0) + (hi < 0 ? -14 : low(X(ix))), { align: 'center', halo: true }); }
    },
    drag(ph, x, y, pl, run) {
      const p = run.p, [wx, wy] = pl.at(x, y); if (ph === 'down') { const near = [Fo(p), -Fo(p)].some(f => (!mir(p) || f === -Fo(p)) && Math.hypot(pl.X(f) - x, pl.Y(0) - y) < 26) && Math.abs(wx + p.so) > 4; run.grab = near ? 'f' : 'o'; }
      if (run.grab === 'f') p.f = FB.clamp(Math.round(Math.abs(wx) * 2) / 2, 5, 25); else { p.so = FB.clamp(Math.round(-wx * 2) / 2, 2, 58); if (Math.abs(wy) > 2) p.ho = FB.clamp(Math.round(Math.abs(wy) * 2) / 2, 2, 14); } return true;
    },
    reads: [
      { label: 'Image distance', color: 'x', f: (s, p) => { const { si } = image(p); return !isFinite(si) || Math.abs(si) > 5000 ? 'infinite' : FB.fixed(si, 1) + ' cm'; } }, { label: 'Magnification', unit: '', dp: 2, f: (s, p) => image(p).M },
      { label: 'Focal length, with its sign', unit: 'cm', dp: 1, color: 'x', f: (s, p) => Fo(p) }, { label: 'Image', f: (s, p) => kindOf(p) },
    ],
    graphs: [{ label: 'Image distance', h: 230, draw(g, s, p) {
      g.axes([0, 60], [-60, 60], { yl: 'Image distance (cm)', xl: 'object distance (cm)' }); const f = Fo(p), si = so => 1 / (1 / f - 1 / so);
      if (f > 0) { g.ref('x', f, 'f'); g.curve(si, 'qx', { from: 0.5, to: f - 0.02 }); g.curve(si, 'qx', { from: f + 0.02, to: 60 }); } else g.curve(si, 'qx', { from: 0.5, to: 60 });
      const v = si(p.so); if (Math.abs(v) <= 60) g.dot(p.so, v, 'qx', 6);
    }, drag(ph, x, y, g, run) { run.p.so = FB.clamp(Math.round(g.at(x, y)[0] * 2) / 2, 2, 58); return true; } }],
    thumb: { p: { so: 34, f: 14 } },
    missions: [
      { id: 'same', q: 'With the converging lens, make a real image exactly as tall as the object.', check: (s, p) => p.kind === 'cl' && Math.abs(image(p).M + 1) < 0.03, why: 'It happens at $s_o=2f$, with the image at $2f$ on the other side. Farther out the image shrinks; closer in, it grows.' },
      { id: 'cover', q: 'Cover the top half of the lens. The image on the screen…', opts: ['loses its top half', 'loses its bottom half', 'stays whole, but dimmer'], a: 2, set: { kind: 'cl', so: 35, f: 15, ho: 9 }, show: { half: true }, why: 'Every point of the object sends light through *every* part of the lens. Blocking half of it removes half the light from each point of the image and leaves the image complete.' },
      { id: 'mag', q: 'Make a magnifying glass: an upright image three times as tall as the object.', hint: 'Put the object inside the focal length.', check: (s, p) => Math.abs(image(p).M - 3) < 0.12, why: 'With $s_o<f$ the rays still spread after the lens. Traced back, they meet behind the object: a virtual image, with $s_i$ negative and $M$ positive. For $M=3$, $s_o=\\tfrac23f$.' },
      { id: 'div', q: 'With a diverging lens or a convex mirror, move the object anywhere you like. The image is always…', opts: ['real and upside down', 'virtual, upright, and smaller', 'virtual, upright, and larger'], a: 1, set: { kind: 'dl', so: 30, f: 15 }, why: '$1/s_i=1/f-1/s_o$ with $f<0$ is negative for every $s_o$, and $|s_i|$ is always less than both $|f|$ and $s_o$. That’s why shop security mirrors are convex: small images, wide view.' },
    ],
  });

  // ================= Refraction =================
  const MED = { 1: 'Air', 1.33: 'Water', 1.5: 'Glass', 2.42: 'Diamond', 1.72: 'Mystery' };
  const bend = p => { const s = p.n1 * Math.sin(p.th * RAD) / p.n2; return s >= 1 ? null : Math.asin(s) / RAD; };
  FB.addLab({
    id: 'refraction', title: 'Light at a boundary', topics: ['o3', 'o1', 'w4'],
    blurb: 'Drag the beam to change its angle. The stripes are wave crests: watch them slow down, bunch up, and swing around.',
    ratio: 1.75, ratioPhone: 1, auto: true, keep: false,
    controls: [
      { k: 'n1', label: 'Above', options: Object.entries(MED).filter(([n]) => n !== '1.72').map(([n, t]) => [+n, t]).sort((a, b) => a[0] - b[0]), v: 1, live: true },
      { k: 'n2', label: 'Below', options: [1, 1.33, 1.5, 2.42, 1.72].map(n => [n, MED[n]]), v: 1.5, live: true }, { k: 'th', label: 'Angle from the normal', unit: '°', min: 0, max: 89, by: 1, v: 50, live: true },
    ],
    layers: [{ k: 'W', label: 'Wave crests', color: 'x' }], setup: () => ({ ph: 0 }), step(s, p, dt) { s.ph += dt * 1.1; },
    draw(pl, s, p, run) {
      const cx = pl.w * 0.5, cy = pl.h * 0.5, c = pl.c, a = p.th * RAD, t2 = bend(p), R = Math.hypot(pl.w, pl.h), W = Math.min(34, pl.h * 0.075), L0 = 40, f = s.ph % 1;
      const tint = n => `rgba(91,157,255,${(n - 1) * 0.2})`; c.fillStyle = tint(p.n1); c.fillRect(0, 0, pl.w, cy); c.fillStyle = tint(p.n2); c.fillRect(0, cy, pl.w, pl.h - cy); pl.line(0, cy, pl.w, cy, C.dim, 2);
      pl.line(cx, cy - pl.h * 0.42, cx, cy + pl.h * 0.42, C.dim, 1.5, [6, 6]);
      const c1 = Math.cos(a), c2 = t2 == null ? 0 : Math.cos(t2 * RAD), rs = (p.n1 * c1 - p.n2 * c2) / (p.n1 * c1 + p.n2 * c2), rp = (p.n1 * c2 - p.n2 * c1) / (p.n1 * c2 + p.n2 * c1), Rf = t2 == null ? 1 : (rs * rs + rp * rp) / 2;
      const ray = (ux, uy, inward, alpha) => { const L = R, x2 = cx + ux * L, y2 = cy + uy * L; c.globalAlpha = alpha; pl.line(cx, cy, x2, y2, C.ink, 2.5); const q = Math.min(pl.h * 0.3, pl.w * 0.3), g = Math.atan2(uy, ux) + (inward ? Math.PI : 0); head(pl, cx + ux * q, cy + uy * q, g, C.ink, 8); c.globalAlpha = 1; };
      const crests = (ux, uy, lam, half, off, top, alpha) => { c.save(); c.beginPath(); c.rect(0, top ? 0 : cy, pl.w, top ? cy : pl.h - cy); c.clip(); c.globalAlpha = alpha; const K = Math.ceil(R / lam) + 1; for (let k = -Math.ceil(half * 6 / lam); k < K; k++) { const d = (k + off) * lam, x = cx + ux * d, y = cy + uy * d; pl.line(x - uy * half, y + ux * half, x + uy * half, y - ux * half, C.x, 2); } c.restore(); };
      if (run.show.W) { const l1 = L0 / p.n1, l2 = L0 / p.n2; crests(-Math.sin(a), -c1, l1, W, 1 - f, true, 0.85); crests(Math.sin(a), -c1, l1, W, f, true, 0.85 * Math.sqrt(Rf)); if (t2 != null) crests(Math.sin(t2 * RAD), c2, l2, W * c2 / c1, f, false, 0.9 * Math.sqrt(1 - Rf) + 0.1); }
      ray(-Math.sin(a), -c1, true, 1); ray(Math.sin(a), -c1, false, 0.15 + 0.85 * Math.sqrt(Rf)); if (t2 != null) ray(Math.sin(t2 * RAD), c2, false, Math.max(0.3, Math.sqrt(1 - Rf)));
      const arc = (g0, g1, r, txt, gx) => { c.beginPath(); c.arc(cx, cy, r, g0, g1); c.strokeStyle = C.a; c.lineWidth = 2.5; c.stroke(); pl.text(txt, cx + (r + 24) * Math.cos(gx), cy + (r + 24) * Math.sin(gx), { align: 'center', size: 16, weight: 700, halo: true }); };
      if (run.thumb) return;
      if (p.th > 3) arc(-Math.PI / 2 - a, -Math.PI / 2, 54, FB.dec(p.th, 0) + '°', -Math.PI / 2 - a / 2); if (t2 != null && t2 > 2) arc(Math.PI / 2 - t2 * RAD, Math.PI / 2, 54, FB.fixed(t2, 1) + '°', Math.PI / 2 - t2 * RAD / 2);
      pl.text(MED[p.n1] + ', n = ' + p.n1.toFixed(2), 16, 20, { halo: true, weight: 650 }); pl.text(MED[p.n2] + (p.n2 === 1.72 ? ', n = ?' : ', n = ' + p.n2.toFixed(2)), 16, pl.h - 18, { halo: true, weight: 650 }); if (t2 == null) pl.text('Total internal reflection', cx, cy + 34, { align: 'center', weight: 650, halo: true });
    },
    drag(ph, x, y, pl, run) { const up = Math.max(1, pl.h / 2 - y); run.p.th = FB.clamp(Math.round(Math.atan2(Math.abs(x - pl.w / 2), up) / RAD), 0, 89); return true; },
    reads: [
      { label: 'Angle below', color: 'a', f: (s, p) => { const t = bend(p); return t == null ? 'no light gets through' : FB.fixed(t, 1) + '°'; } }, { label: 'Critical angle', color: 'a', f: (s, p) => p.n1 > p.n2 ? FB.fixed(Math.asin(p.n2 / p.n1) / RAD, 1) + '°' : 'none, going this way' },
      { label: 'Speed above', unit: '', color: 'v', f: (s, p) => FB.fixed(3 / p.n1, 2) + ' × 10⁸ m/s' }, { label: 'Speed below', color: 'v', f: (s, p) => p.n2 === 1.72 ? '?' : FB.fixed(3 / p.n2, 2) + ' × 10⁸ m/s' },
    ],
    graphs: [{ label: 'Snell’s law as a straight line', h: 210, draw(g, s, p) { g.axes([0, 1], [0, 1], { yl: 'sin of the angle above', xl: 'sin of the angle below' }); const k = p.n2 / p.n1; g.curve([[0, 0], [Math.min(1, 1 / k), Math.min(1, 1 / k) * k]], 'qa'); const t = bend(p); if (t != null) { const x = Math.sin(t * RAD), y = Math.sin(p.th * RAD); g.dot(x, y, 'qa', 6); if (x > 0.05) g.lab(`(${x.toFixed(2)}, ${y.toFixed(2)})`, g.X(x) + (x > 0.7 ? -10 : 10), g.Y(y) + (y > 0.85 ? 14 : -12), { align: x > 0.7 ? 'right' : 'left', halo: true }); } } }],
    thumb: { p: { th: 48 }, t: 0.3 },
    missions: [
      { id: 'freq', q: 'Light passes from air into glass. Which of these stays the same?', opts: ['Its speed', 'Its wavelength', 'Its frequency'], a: 2, set: { n1: 1, n2: 1.5, th: 50 }, wait: 1.5, why: 'Every crest that reaches the boundary leaves it: none are lost or added, so the frequency can’t change. The light slows down, so the crests bunch up and the wavelength shrinks.' },
      { id: 'tir', q: 'Send light from glass into air and find the smallest angle at which none gets out.', check: (s, p) => p.n1 === 1.5 && p.n2 === 1 && p.th === 42, why: '$\\sin\\theta_c=n_2/n_1=1/1.5$, so $\\theta_c=41.8°$. Past that, Snell’s law would need a sine bigger than 1. It only happens going from higher $n$ to lower.' },
      { id: 'mystery', q: 'Put the mystery material below air. Use the graph to find its index of refraction.', opts: ['1.45', '1.72', '1.93'], a: 1, set: { n1: 1, n2: 1.72, th: 60 }, wait: 0.5, why: '$n_1\\sin\\theta_1=n_2\\sin\\theta_2$, so a graph of $\\sin\\theta_1$ against $\\sin\\theta_2$ is a straight line whose slope is $n_2/n_1$. In the exam’s lab question, this is the graph to choose.' },
      { id: 'away', q: 'Light goes from water up into air at an angle. It bends…', opts: ['toward the normal', 'away from the normal', 'not at all'], a: 1, set: { n1: 1.33, n2: 1, th: 35 }, wait: 1, why: 'It speeds up, so the angle from the normal grows. (The picture is turned over: the water is on top.) That’s why a pool looks shallower than it is.' },
    ],
  });

  // ================= Slits =================
  const sinc2 = x => Math.abs(x) < 1e-9 ? 1 : (Math.sin(x) / x) ** 2, NG = 12;
  const span = p => p.kind === 'grat' ? p.L * 1000 * 1.05 : 25; // half-height of the screen, mm
  const sinAt = (p, y) => y / Math.hypot(y, p.L * 1000), gapOf = p => p.kind === 'one' ? p.a * 1e-3 : p.kind === 'two' ? p.d * 1e-3 : 1e-3 / p.G;
  const bright = (p, y, nm) => { const s = sinAt(p, y), l = nm * 1e-9; if (p.kind === 'one') return sinc2(Math.PI * p.a * 1e-3 * s / l); if (p.kind === 'two') return Math.cos(Math.PI * p.d * 1e-3 * s / l) ** 2 * sinc2(Math.PI * p.a * 1e-3 * s / l); const h = Math.PI * gapOf(p) * s / l, q = Math.sin(h); return Math.abs(q) < 1e-6 ? 1 : (Math.sin(NG * h) / (NG * q)) ** 2; };
  const RAIN = Array.from({ length: 16 }, (_, i) => 410 + i * 18);
  const colorAt = (p, y) => { if (p.light === 'one') { const b = Math.pow(bright(p, y, p.nm), 0.6); return hue(p.nm).map(c => c * b); } const t = [0, 0, 0]; for (const nm of RAIN) { const b = bright(p, y, nm), h = hue(nm); for (let i = 0; i < 3; i++) t[i] += h[i] * b; } return t.map((v, i) => 255 * Math.pow(Math.min(1, v / RAIN.reduce((n, w) => n + hue(w)[i], 0)), 0.6)); };
  FB.brightness = bright;
  FB.addLab({
    id: 'slits', title: 'Light through slits', topics: ['w8', 'w7', 'w6'],
    blurb: 'Drag the marker along the screen. The two waves leave in step, travel different distances, and arrive in step or not.',
    ratio: 1.85, ratioPhone: 1.1, auto: true, keep: false,
    controls: [
      { k: 'kind', label: 'Barrier', options: [['two', 'Two slits'], ['one', 'One slit'], ['grat', 'Grating']], v: 'two', live: true }, { k: 'light', label: 'Light', options: [['one', 'One color'], ['white', 'White']], v: 'one', live: true },
      { k: 'nm', label: 'Wavelength', unit: 'nm', min: 400, max: 700, by: 5, v: 600, live: true, when: p => p.light === 'one' }, { k: 'd', label: 'Distance between slits', unit: 'mm', min: 0.1, max: 0.5, by: 0.01, v: 0.2, live: true, when: p => p.kind === 'two' },
      { k: 'a', label: 'Width of each slit', unit: 'mm', min: 0.02, max: 0.2, by: 0.01, v: 0.04, live: true, when: p => p.kind !== 'grat' }, { k: 'G', label: 'Lines per millimeter', unit: '', min: 100, max: 800, by: 50, v: 300, live: true, when: p => p.kind === 'grat' },
      { k: 'L', label: 'Distance to the screen', unit: 'm', min: 1, max: 4, by: 0.1, v: 2, live: true },
    ],
    extra: { u: 0.24 }, setup: () => ({ ph: 0 }), step(s, p, dt) { s.ph += dt * 0.9; }, // u: marker position as a fraction of the half-height
    draw(pl, s, p, run) {
      const ph = tall(pl), xb = pl.w * 0.16, xs = pl.w * (ph ? 0.74 : 0.72), cy = pl.h / 2, H = pl.h / 2 - 8, S = span(p), yP = cy - p.u * H, sP = sinAt(p, p.u * S), wave = p.light === 'one' ? beam(p.nm) : '#f4f4f1', sw = ph ? 14 : 22;
      const sep = p.kind === 'two' ? 34 + 90 * (p.d - 0.1) / 0.4 : p.kind === 'one' ? 16 + 80 * (p.a - 0.02) / 0.18 : 30, open = p.kind === 'one' ? [[0, sep]] : p.kind === 'two' ? [[-sep / 2, 7 + 20 * p.a], [sep / 2, 7 + 20 * p.a]] : [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map(k => [k * sep, 7]);
      for (let k = 0; k < 6; k++) { const x = ((k + s.ph) % 6) * xb / 6; pl.line(x, 0, x, pl.h, p.light === 'one' ? css(hue(p.nm), 0.45) : 'rgba(244,244,241,.4)', 2); }
      let y0 = 0; for (const [o, w] of open.map(q => [cy + q[0], q[1]]).sort((a, b) => a[0] - b[0])) { pl.box(xb, (y0 + o - w / 2) / 2, 8, o - w / 2 - y0, 0, { fill: '#c9cbc7', stroke: null, r: 0 }); y0 = o + w / 2; } pl.box(xb, (y0 + pl.h) / 2, 8, pl.h - y0, 0, { fill: '#c9cbc7', stroke: null, r: 0 });
      const n = Math.round(H * 2 / 2); for (let i = 0; i < n; i++) { const y = cy - H + (i + 0.5) * 2, v = (cy - y) / H * S, q = colorAt(p, v); pl.c.fillStyle = `rgb(${q.map(Math.round).join()})`; pl.c.fillRect(xs, y - 1, sw, 2.4); }
      const cur = []; for (let i = 0; i <= n; i++) { const y = cy - H + i * 2, v = (cy - y) / H * S; cur.push([xs + sw + 8 + (p.light === 'one' ? bright(p, v, p.nm) : colorAt(p, v).reduce((a, b) => a + b, 0) / 765) * (pl.w - xs - sw - 20), y]); } pl.path(cur, C.ink, 2);
      // two waves on their way to the marker, starting in step
      const src = p.kind === 'one' ? [-sep / 2, sep / 2] : p.kind === 'two' ? [-sep / 2, sep / 2] : [-0.5 * sep, 0.5 * sep], nm = p.light === 'one' ? p.nm : 550, diff = gapOf(p) * sP / (nm * 1e-9), base = 11;
      src.forEach((o, j) => { const ax = xb + 4, ay = cy + o, dx = xs - ax, dy = yP - ay, L = Math.hypot(dx, dy), N = base + (j ? diff / 2 : -diff / 2), pts = [], ux = dx / L, uy = dy / L, m = 220; for (let i = 0; i <= m; i++) { const q = i / m, A = 7 * Math.sin(2 * Math.PI * (q * N - s.ph)); pts.push([ax + dx * q - uy * A, ay + dy * q + ux * A]); } pl.path(pts, j ? C.F : C.x, 2); });
      pl.disc(xs + sw / 2, yP, 11, { fill: null, stroke: C.ink, w: 3 });
      if (!run.thumb) { const k = Math.abs(diff), near = Math.abs(k - Math.round(k)) < 0.12, mid = Math.abs(k - Math.floor(k) - 0.5) < 0.12; const txt = p.kind === 'one' ? (k < 0.12 ? 'All of the slit arrives in step' : near ? 'Every part of the slit cancels another' : '') : near ? 'In step: bright' : mid ? 'Opposite: dark' : ''; pl.text(`Path difference: ${FB.fixed(k, 2)} wavelengths`, xb + 18, 20, { color: C.dim, halo: true }); if (txt) pl.text(txt, xb + 18, 40, { weight: 650, halo: true }); }
    },
    drag(ph, x, y, pl, run) { run.p.u = FB.clamp((pl.h / 2 - y) / (pl.h / 2 - 8), -1, 1); return true; },
    reads: [
      { label: 'Path difference at the marker', unit: 'λ', dp: 2, f: (s, p) => gapOf(p) * Math.abs(sinAt(p, p.u * span(p))) / ((p.light === 'one' ? p.nm : 550) * 1e-9) },
      { label: 'Marker, from the middle', color: 'x', f: (s, p) => p.kind === 'grat' ? FB.fixed(Math.abs(p.u) * span(p) / 1000, 2) + ' m' : FB.fixed(Math.abs(p.u) * span(p), 1) + ' mm' },
      { label: 'Between bright bands', unit: 'mm', dp: 1, color: 'x', when: p => p.kind === 'two' && p.light === 'one', f: (s, p) => p.nm * 1e-9 * p.L / (p.d * 1e-3) * 1000 }, { label: 'Middle to first dark band', unit: 'mm', dp: 1, color: 'x', when: p => p.kind === 'one' && p.light === 'one', f: (s, p) => p.nm * 1e-9 * p.L / (p.a * 1e-3) * 1000 },
      { label: 'Angle of the marker', unit: '°', dp: 2, color: 'a', f: (s, p) => Math.asin(Math.abs(sinAt(p, p.u * span(p)))) / RAD },
    ],
    thumb: { p: { u: 0.48, d: 0.2 }, t: 0.2 },
    missions: [
      { id: 'close', q: 'Bring the two slits closer together. The bright bands on the screen…', opts: ['move closer together', 'spread apart', 'stay where they are'], a: 1, seq: [{ kind: 'two', light: 'one', nm: 600, d: 0.3, a: 0.04, L: 2 }, { d: 0.12 }], wait: 1.8, why: 'You need $d\\sin\\theta=m\\lambda$. With a smaller $d$ it takes a bigger angle to build up the same path difference. The spacing is $\\lambda L/d$.' },
      { id: 'dark', q: 'Put the marker on the *second* dark band from the middle of a two-slit pattern.', check: (s, p) => p.kind === 'two' && p.light === 'one' && Math.abs(gapOf(p) * Math.abs(sinAt(p, p.u * span(p))) / (p.nm * 1e-9) - 1.5) < 0.05, why: 'The path difference there is one and a half wavelengths, so crest meets trough. The first dark band is at half a wavelength.' },
      { id: 'one', q: 'Make a single slit narrower. The bright band in the middle gets…', opts: ['narrower', 'wider', 'brighter only'], a: 1, seq: [{ kind: 'one', light: 'one', nm: 600, a: 0.16, L: 2 }, { a: 0.06 }], wait: 1.8, why: 'The first dark band is where $a\\sin\\theta=\\lambda$. A narrower slit pushes it out. Squeezing a wave makes it spread.' },
      { id: 'white', q: 'Shine white light through the grating. In each rainbow, the color nearest the middle is…', opts: ['red', 'violet', 'green'], a: 1, set: { kind: 'grat', light: 'white', G: 300, L: 2 }, wait: 1, why: 'Shorter wavelengths need less path difference, so they get their first bright band at a smaller angle. In the exact middle every color has zero path difference, and it stays white.' },
    ],
  });

  // ================= Thin films =================
  const NF = { 1.33: 'Soapy water', 1.38: 'MgF₂ coating', 1.47: 'Oil' }, NB = { 1: 'Air', '1.33': 'Water', 1.52: 'Glass' };
  const flips = p => (p.nf > 1 ? 1 : 0) + (p.nb > p.nf ? 1 : 0);
  const refl = (p, nm) => (1 + Math.cos(2 * Math.PI * 2 * p.nf * p.t / nm + (flips(p) % 2 ? Math.PI : 0))) / 2;
  const filmColor = p => { const t = [0, 0, 0], w = [0, 0, 0]; for (let nm = 400; nm <= 700; nm += 10) { const h = hue(nm), r = refl(p, nm); for (let i = 0; i < 3; i++) { t[i] += h[i] * r; w[i] += h[i]; } } return t.map((v, i) => Math.round(255 * Math.pow(v / w[i], 0.8))); };
  FB.filmReflect = refl;
  FB.addLab({
    id: 'film', title: 'Colors of thin films', topics: ['w9', 'w3'],
    blurb: 'Two reflections, one from each surface of the film. Change its thickness by a few billionths of a meter and the color changes.',
    ratio: 1.9, ratioPhone: 1.15, auto: true, keep: false,
    controls: [
      { k: 't', label: 'Thickness of the film', unit: 'nm', min: 0, max: 800, by: 1, v: 113, live: true }, { k: 'nm', label: 'Wavelength to follow', unit: 'nm', min: 400, max: 700, by: 5, v: 600, live: true },
      { k: 'nf', label: 'Film', options: Object.entries(NF).map(([k, n]) => [+k, n]), v: 1.33, live: true }, { k: 'nb', label: 'Underneath', options: [[1, 'Air'], [1.33, 'Water'], [1.52, 'Glass']], v: 1, live: true },
    ],
    setup: () => ({ ph: 0 }), step(s, p, dt) { s.ph += dt * 0.7; },
    draw(pl, s, p, run) {
      const ph = tall(pl), W = pl.w * (ph ? 0.7 : 0.66), y1 = pl.h * 0.56, T = 6 + p.t / 800 * pl.h * 0.3, y2 = y1 + T, col = beam(p.nm), lam = 62, x1 = W * 0.3, x2 = W * 0.56, x3 = W * 0.86, sw = filmColor(p);
      pl.box(W / 2, (y1 + y2) / 2, W, T, 0, { fill: `rgba(${sw.join()},.5)`, stroke: null, r: 0 }); pl.box(W / 2, (y2 + pl.h) / 2, W, pl.h - y2, 0, { fill: p.nb === 1 ? C.bg : p.nb === 1.33 ? '#16263c' : '#22272d', stroke: null, r: 0 }); pl.line(0, y1, W, y1, C.dim, 2); pl.line(0, y2, W, y2, C.dim, 2);
      // vertical wave trains: in on the left, the two reflections beside each other, their sum on the right
      const train = (x, y0, len, phase, dir, amp, color, w = 2.5) => { const pts = []; for (let d = 0; d <= len; d += 2) pts.push([x + amp * Math.sin(2 * Math.PI * (d / lam) - dir * 2 * Math.PI * s.ph + phase), y0 - d]); pl.path(pts, color, w); };
      const up = y1 - 50, path = 2 * p.nf * p.t / p.nm * 2 * Math.PI, f1 = p.nf > 1 ? Math.PI : 0, f2 = p.nb > p.nf ? Math.PI : 0; // phases measured at the top surface
      train(W * 0.1, y1, up, 0, -1, 12, col); head(pl, W * 0.1, y1 - 8, Math.PI / 2, col, 8);
      train(x1, y1, up, f1, 1, 12, C.x); train(x2, y1, up, f2 - path, 1, 12, C.F); for (const [x, c] of [[x1, C.x], [x2, C.F]]) head(pl, x, 42, -Math.PI / 2, c, 8);
      pl.line(x2, y1, x2, y2, C.F, 1.5, [4, 4]);
      const pts = []; for (let d = 0; d <= up; d += 2) { const g = 2 * Math.PI * (d / lam) - 2 * Math.PI * s.ph; pts.push([x3 + 12 * (Math.sin(g + f1) + Math.sin(g + f2 - path)), y1 - d]); } pl.path(pts, C.ink, 3);
      const lab = (t, x, y, o = {}) => pl.text(t, x, y, { align: 'center', halo: true, ...o }); if (!run.thumb) { lab(ph ? 'in' : 'light in', W * 0.1, 14); lab('top', x1, 13); lab('bottom', x2, 13); lab('sum', x3, 14); if (f1) lab('flipped', x1, 28, { color: C.dim }); if (f2) lab('flipped', x2, 28, { color: C.dim }); lab(NF[p.nf], W * 0.5, T > 24 ? (y1 + y2) / 2 : y2 + 16, { weight: 650 }); if (T > 24 || p.nb !== 1) lab(NB[p.nb], W * 0.5, Math.min(pl.h - 14, y2 + (T > 24 ? 22 : 38)), { color: C.dim }); }
      const R = Math.min((pl.w - W) * 0.36, pl.h * 0.26), cx = (W + pl.w) / 2; pl.disc(cx, pl.h * 0.45, R, { fill: `rgb(${sw.join()})`, stroke: C.faint, w: 2 }); if (!run.thumb) lab('in white light', cx, pl.h * 0.45 + R + 20, { color: C.dim });
    },
    reads: [
      { label: 'Wavelength inside the film', unit: 'nm', dp: 0, color: 'x', f: (s, p) => p.nm / p.nf }, { label: 'Extra path, down and back', unit: 'nm', dp: 0, color: 'x', f: (s, p) => 2 * p.t },
      { label: 'Extra path in wavelengths', unit: 'λ', dp: 2, f: (s, p) => 2 * p.t * p.nf / p.nm }, { label: 'Reflections that flip', f: (s, p) => ['neither', 'one of the two', 'both'][flips(p)] },
    ],
    graphs: [{ label: 'Reflected light', h: 180, draw(g, s, p) { g.axes([400, 700], [0, 1], { yl: 'Share of each color that adds up', xl: 'wavelength in air (nm)', ny: 2 }); g.clip(() => { for (let nm = 400; nm < 700; nm += 3) { g.c.fillStyle = css(hue(nm + 1.5)); const y = g.Y(refl(p, nm + 1.5)); g.c.fillRect(g.X(nm), y, g.S(3) + 0.6, g.area.B - y); } }); g.curve(nm => refl(p, nm), 'ink', { w: 2 }); g.dot(p.nm, refl(p, p.nm), 'ink', 6); }, drag(ph, x, y, g, run) { run.p.nm = FB.clamp(Math.round(g.at(x, y)[0] / 5) * 5, 400, 700); return true; } }],
    thumb: { p: { t: 330 }, t: 0.2 },
    missions: [
      { id: 'thin', q: 'A soap film in air drains until it’s far thinner than any wavelength. In reflected light it looks…', opts: ['bright white', 'black', 'red'], a: 1, set: { t: 4, nf: 1.33, nb: 1, nm: 600 }, wait: 1.5, why: 'With almost no extra path, only the flips matter. The top reflection flips and the bottom one doesn’t, so the two are opposite for *every* color. A soap film goes black just before it bursts.' },
      { id: 'coat', q: 'Coat glass with MgF₂ and find the thinnest layer that stops 550 nm light from reflecting.', hint: 'Both reflections flip here, so the extra path has to be half a wavelength *in the film*.', check: (s, p) => p.nf === 1.38 && p.nb === 1.52 && p.nm === 550 && p.t > 0 && p.t < 130 && refl(p, 550) < 0.004, why: '$2t=\\lambda/2n$ gives $t=\\lambda/4n\\approx100$ nm. Camera lenses wear this coating. Their purple shine is what’s left at the ends of the spectrum.' },
      { id: 'soap', q: 'Find the thinnest soap film in air that reflects 600 nm light as strongly as possible.', check: (s, p) => p.nf === 1.33 && p.nb === 1 && p.nm === 600 && p.t < 200 && refl(p, 600) > 0.997, why: 'One flip already puts the reflections half a wavelength out of step, so the extra path has to supply the other half: $2t=\\lambda/2n$, or $t\\approx113$ nm.' },
    ],
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

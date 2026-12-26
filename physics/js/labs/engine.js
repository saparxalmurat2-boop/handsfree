/* The lab bench. A lab is a plain object:

     id, title, blurb, topics        what it is and where it belongs
     controls: [{k, label, unit, min, max, by, v, dp, live} | {k, label, options: [[value, text]], v, live}]
     setup(p, run) -> s              starting state
     step(s, p, dt, run)             one fixed time step (leave out for labs without time)
     over(s, p, run) -> bool         when to stop
     draw(plate, s, p, run)          the photograph
     drag(phase, x, y, plate, run)   pointer on the plate; return true when it changed something
     layers: [{k, label, color, on}] things to show or hide on the plate
     reads:  [{label, unit, dp, color, f(s, p, run)}]
     graphs: [time graph definition | {draw(graph, s, p, run)}]
     missions: [{id, q, opts, a, set | seq, script, prep(run), wait, why}   predict, then watch it happen;
                                     script: [[time, params], ...] changes things mid-run
              | {id, q, check(s, p, run), why, hint}]   get the lab into some state
                                     only: [course ids] keeps one out of the other courses
     tu                              unit of the lab's clock, when it isn't seconds
     auto                            runs from the start, with sliders that follow the state
     only: [course ids]              on a control, layer, readout or graph: other courses don't see it

   Every run keeps its history, so any graph can be dragged to go back in time,
   and strobe pictures are just the history sampled at equal intervals. */
(function (root) {
  'use strict';
  const FB = root.FB, { h, s: svg } = FB;
  FB.labs = {};
  FB.addLab = function (def) {
    if (FB.labs[def.id]) throw new Error('duplicate lab ' + def.id);
    FB.labs[def.id] = def;
  };
  FB.labIn = (def, courseId) => def.topics.some(k => FB.unitOf(courseId, k)) && !(def.only && !def.only.includes(courseId));
  FB.labList = courseId => Object.values(FB.labs).filter(l => FB.labIn(l, courseId));

  const clone = x => Array.isArray(x) ? x.map(clone) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, clone(v)])) : x;
  const REC = 1 / 60;

  class Run {
    constructor(def, params = {}) {
      this.gap = REC * (def.speed || 1);
      this.def = def; this.p = {}; this.show = {}; this.stamp = 0; this.fresh = true;
      for (const c of def.controls || []) this.p[c.k] = c.v;
      Object.assign(this.p, clone(def.extra || {})); // parameters set by dragging, not by a slider
      Object.assign(this.p, params);
      for (const l of def.layers || []) this.show[l.k] = l.on !== false;
      this.reset();
    }
    /** Call after changing p: history keeps the values each moment was run with. */
    touch() { this.pNow = null; }
    get snap() { return this.pNow || (this.pNow = clone(this.p)); }
    reset() {
      this.touch(); this.t = 0; this.acc = 0; this.rec = 0; this.view = null; this.done = false; this.stamp++;
      this.s = this.def.setup ? this.def.setup(this.p, this) : {};
      this.hist = [{ t: 0, s: clone(this.s), p: this.snap }];
    }
    /** The state on show: live, or an earlier moment picked on a graph. */
    get now() { return this.view == null ? this.s : this.hist[this.view].s; }
    get pThen() { return this.view == null ? this.p : this.hist[this.view].p; }
    get time() { return this.view == null ? this.t : this.hist[this.view].t; }
    advance(T) {
      const d = this.def; if (!d.step || this.done) return;
      if (this.view != null) { // carry on from the moment on show
        this.hist.length = this.view + 1; this.s = clone(this.hist[this.view].s); this.t = this.hist[this.view].t; this.view = null; this.stamp++;
      }
      const dt = d.dt || 1 / 480;
      this.acc += T;
      while (this.acc >= dt && !this.done) {
        d.step(this.s, this.p, dt, this); this.t += dt; this.acc -= dt; this.rec += dt;
        if (d.over && d.over(this.s, this.p, this)) this.done = true;
        if (this.rec >= this.gap - 1e-9 || this.done) {
          this.rec = 0;
          if (d.keep === false) this.hist = [{ t: this.t, s: this.s, p: this.p }];
          else { this.hist.push({ t: this.t, s: clone(this.s), p: this.snap }); if (this.hist.length > 7200) { this.hist.splice(0, 1800); this.stamp++; } }
        }
      }
    }
    /** Earlier states at equal intervals, like exposures under a strobe light. */
    flashes(gap, max = 400) {
      const end = this.view == null ? this.hist.length - 1 : this.view, n = Math.max(1, Math.round(gap / this.gap)), out = [];
      for (let i = 0; i <= end; i += n) out.push(this.hist[i].s);
      return out.length > max ? out.slice(-max) : out;
    }
    upTo() { return this.view == null ? this.hist : this.hist.slice(0, this.view + 1); }
  }
  FB.Run = Run;

  const num = (v, dp = 2) => !isFinite(v) ? '∞' : Math.abs(v) >= 1e5 || (v !== 0 && Math.abs(v) < 0.5 * Math.pow(10, -dp) && dp > 3) ? FB.txtNum(v, 3) : (Math.abs(v) < 0.5 * Math.pow(10, -dp) ? 0 : v).toFixed(dp).replace('-', '−');
  FB.fixed = num;
  const tick = () => svg('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' }, svg('path', { d: 'M3 8.5 6.5 12 13 4.5' }));
  FB.tick = tick;

  /**
   * Put a lab on the page.
   * opts: {params, compact, controls: [keys to show], graphs: [indexes], note}
   * Returns a cleanup function; the element gets .lab for callers that want the run.
   */
  FB.mountLab = function (host, id, opts = {}) {
    const def = FB.labs[id], run = new Run(def, opts.params), timed = !!def.step;
    const phone = root.innerWidth <= 700, here = x => !x.only || x.only.includes(FB.store.s.course.id);
    let slow = 1, plate, graphs = [], loop = null, pending = null, script = [];
    const canvas = h('canvas', { role: 'img', 'aria-label': def.title + '. ' + def.blurb, tabindex: timed ? 0 : null });
    const plateEl = h('div.plate' + (def.drag ? '.grab' : ''), { style: { 'aspect-ratio': String((phone && def.ratioPhone) || def.ratio || 16 / 9) } }, canvas);

    // ---------- transport ----------
    const playB = timed && h('button.play', { onclick: () => toggle() });
    const timeEl = timed && h('span.t');
    const setPlay = () => { if (playB) playB.textContent = loop && loop.on ? 'Pause' : run.done ? 'Again' : run.t > 0 ? 'Go on' : def.go || 'Play'; };
    const play = hand => { if (run.done) run.reset(); run.fresh = false; if (hand !== true && FB.reducedMotion() && def.over) { run.advance(60); paint(); } else loop.start(); setPlay(); };
    const pause = () => { if (loop) loop.stop(); setPlay(); };
    const toggle = () => { if (loop.on) pause(); else play(); };
    const reset = () => { pause(); run.reset(); setPlay(); paint(); };
    const layers = (def.layers || []).filter(here), layerB = layers.map(l => {
      const b = h('button.lay', { 'aria-pressed': String(run.show[l.k]), onclick() { run.show[l.k] = !run.show[l.k]; b.setAttribute('aria-pressed', String(run.show[l.k])); paint(); } },
        h('i.key', { style: { background: FB.C[l.color] || l.color || FB.C.ink } }), l.label);
      return b;
    });
    const slowB = timed && def.slow !== false && h('button', { 'aria-pressed': 'false', onclick() { slow = slow === 1 ? 0.2 : 1; slowB.setAttribute('aria-pressed', String(slow !== 1)); } }, 'Slow');
    const bar = h('div.bar',
      timed && [playB, h('button', { onclick: reset }, 'Reset'), h('button', { 'aria-label': 'Step forward a twentieth of a second', onclick() { pause(); run.advance(0.05 * (def.speed || 1)); paint(); setPlay(); } }, 'Step'), slowB],
      layerB, timeEl);

    // ---------- controls ----------
    const shown = (def.controls || []).filter(c => here(c) && (!opts.controls || opts.controls.includes(c.k)));
    const ctls = {};
    const changed = c => {
      pending = null; script = []; // changing something calls off a prediction in progress
      if (c.live || !timed) { if (def.change) def.change(run, c.k); run.touch(); run.fresh = false; if (def.auto && !loop.on) play(); paint(); if (def.change) sync(); } else { const was = loop.on; reset(); run.fresh = false; if (was && def.over === undefined) play(); }
    };
    const ctl = shown.map(c => {
      if (c.options) {
        const bs = c.options.map(([v, t]) => h('button', { 'aria-pressed': String(run.p[c.k] === v), onclick() { run.p[c.k] = v; sync(); changed(c); } }, t));
        ctls[c.k] = () => bs.forEach((b, i) => b.setAttribute('aria-pressed', String(run.p[c.k] === c.options[i][0])));
        const node = h('div.ctl', h('label', c.label), h('div.seg', { role: 'group', 'aria-label': c.label }, bs));
        node.when = c.when; return node;
      }
      const uid = `c-${id}-${c.k}`, out = h('output', { for: uid });
      const r = h('input', { type: 'range', id: uid, min: c.min, max: c.max, step: c.by, value: run.p[c.k], oninput() { run.p[c.k] = +r.value; show(); changed(c); } });
      const show = () => { out.textContent = c.fmt ? c.fmt(run.p[c.k]) : num(run.p[c.k], c.dp ?? Math.max(0, -Math.floor(Math.log10(c.by) + 1e-9))) + FB.txtUnit(c.unit); };
      ctls[c.k] = () => { r.value = run.p[c.k]; show(); }; show();
      const node = h('div.ctl', h('label', { for: uid }, c.label), out, r);
      node.when = c.when; return node;
    });
    const sync = () => { for (const k in ctls) ctls[k](); ctl.forEach(n => { if (n.when) n.hidden = !n.when(run.p); }); };

    // ---------- readouts ----------
    const readB = (def.reads || []).filter(here).map(r => { const b = h('b'); return { r, b, node: h('div', { style: { '--k': r.color ? `var(--q${r.color})` : null } }, h('span', r.label), b) }; });
    const updateReads = () => {
      for (const { r, b, node } of readB) {
        const hide = r.when && !r.when(run.p); node.hidden = !!hide; if (hide) continue;
        const v = r.f(run.now, run.pThen, run);
        const t = typeof v === 'string' ? v : v == null ? '–' : num(v, r.dp ?? 2) + FB.txtUnit(r.unit);
        if (b.textContent !== t) { b.textContent = t; b.className = /^[A-Za-z]/.test(t) ? 'words' : ''; }
      }
    };

    // ---------- graphs ----------
    const strips = (def.graphs || []).filter((g, i) => here(g) && (!opts.graphs || opts.graphs.includes(i))).map(g => {
      const cv = h('canvas', { role: 'img', 'aria-label': (g.label || 'Graph') + (g.draw ? '' : ' against time') });
      return { g, cv, node: h('div.strip', { style: { height: (g.h || (phone ? 150 : 168)) + 'px' } }, cv) };
    });

    const missionsEl = !opts.compact && def.missions && h('div.missions');
    const left = h('div.left', plateEl, (timed || layerB.length > 0) && bar);
    const side = h('div.side', ctl.length > 0 && h('div.stack-s', ctl), readB.length > 0 && h('div.reads', readB.map(r => r.node)));
    const node = h('div.lab' + (opts.compact ? '' : '.full'), left, side, strips.length > 0 && h('div.strips', h('div.pair', strips.map(x => x.node)), timed && def.keep !== false && strips.some(x => !x.g.draw) && h('p.small.dim', 'Drag along a graph to go back to any moment.')));
    host.append(node); if (missionsEl) host.append(h('section.band', h('div.wrap.stack', h('h2', 'Try these'), missionsEl)));

    const paint = () => {
      plate.paint(); graphs.forEach(g => g.paint()); updateReads();
      if (timeEl) timeEl.textContent = 't = ' + run.time.toFixed(2) + ' ' + (def.tu || 's');
      checkMissions();
    };

    plate = new FB.Plate(canvas, pl => def.draw(pl, run.now, run.pThen, run));
    graphs = strips.map(({ g, cv }) => {
      if (g.draw) {
        const gr = new FB.Graph(cv, x => g.draw(x, run.now, run.pThen, run));
        if (g.drag) FB.pointer(cv, (ph, x, y) => { const r = g.drag(ph, x, y, gr, run); if (r) { if (r === 'play' && !loop.on) play(true); run.touch(); sync(); run.fresh = false; paint(); } });
        return gr;
      }
      const gr = FB.timeGraph(cv, g, run);
      if (def.keep !== false) FB.pointer(cv, (ph, x) => {
        if (run.hist.length < 2) return; pause();
        const t = gr.at(x, 0)[0], H = run.hist;
        let i = 0; while (i < H.length - 1 && H[i + 1].t <= t) i++;
        run.view = i; paint();
      });
      return gr;
    });
    if (timed) {
      loop = FB.loop(canvas, dt => {
        run.advance(dt * slow * (def.speed || 1)); if (def.auto) sync();
        while (script.length && run.t >= script[0][0]) { Object.assign(run.p, script.shift()[1]); run.touch(); sync(); }
        paint(); if (run.done) { loop.stop(); setPlay(); } });
      canvas.addEventListener('keydown', e => {
        if (e.key === ' ') { e.preventDefault(); toggle(); }
        if (e.key === 'ArrowRight') { e.preventDefault(); pause(); run.advance(0.05 * (def.speed || 1)); paint(); setPlay(); }
      });
    }
    if (def.drag) FB.pointer(canvas, (ph, x, y) => {
      const r = def.drag(ph, x, y, plate, run);
      if (r) { if (r === 'reset') { pause(); run.reset(); setPlay(); } if (r === 'play' && !loop.on) play(true); run.touch(); run.fresh = false; sync(); paint(); }
    });
    if (def.drag) canvas.style.touchAction = 'none';

    // ---------- challenges ----------
    const doneMap = () => (FB.store.s.labs[id] || { m: {} }).m;
    const mark = m => { if (!doneMap()[m.id]) FB.store.set(st => { const L = st.labs[id] || (st.labs[id] = { m: {}, t: 0 }); L.m[m.id] = L.t = Date.now(); }); };
    const tasks = [];
    if (missionsEl) def.missions.filter(here).forEach(m => {
      const why = h('div.md', { hidden: true });
      const reveal = right => { why.hidden = false; why.innerHTML = FB.md((right === undefined ? '' : right ? '**You called it.** ' : '**Not this time.** ') + m.why); row.classList.add('on'); mark(m); };
      const body = h('div.stack-s', FB.i(m.q, 'p'));
      const row = h('div' + (doneMap()[m.id] ? '.on' : ''), h('span.box', tick()), body);
      if (m.opts) {
        const chips = m.opts.map((o, i) => h('button.chip', { 'aria-pressed': 'false', onclick() {
          chips.forEach((c, j) => { c.setAttribute('aria-pressed', String(i === j)); });
          why.hidden = true; if (m.show) Object.assign(run.show, m.show);
          layerB.forEach((b, j) => b.setAttribute('aria-pressed', String(run.show[layers[j].k])));
          const queue = (m.seq || [m.set || {}]).slice();
          const go = () => {
            Object.assign(run.p, clone(queue.shift())); if (m.prep) m.prep(run); sync();
            if (!timed) { paint(); return reveal(i === m.a); }
            reset(); script = (m.script || []).slice(); pending = { at: m.wait, fn: () => queue.length ? go() : reveal(i === m.a) };
            play(); if (run.done) settle();
          };
          go(); node.scrollIntoView({ block: 'nearest', behavior: FB.reducedMotion() ? 'auto' : 'smooth' });
        } }, FB.i(o)));
        body.append(h('div.chips', chips));
      } else {
        tasks.push({ m, hit: () => reveal() });
        if (m.hint) { const hb = h('button.linkish.small', { onclick() { hb.replaceWith(FB.i(m.hint, 'p.small.dim')); } }, 'Hint'); body.append(hb); }
      }
      body.append(why); missionsEl.append(row);
    });
    const settle = () => { const f = pending.fn; pending = null; f(); };
    function checkMissions() {
      if (pending && !pending.busy && loop.on && (run.done || (pending.at && run.t >= pending.at))) { pending.busy = true; setTimeout(() => pending && settle(), 350); }
      if (run.fresh) return;
      for (let i = tasks.length - 1; i >= 0; i--) { const { m, hit } = tasks[i]; if (m.check(run.now, run.p, run)) { tasks.splice(i, 1); hit(); if (!opts.compact) FB.toast('Challenge done.'); } }
    }

    sync(); setPlay(); paint();
    if ((opts.auto || def.auto) && timed && !FB.reducedMotion()) { play(); run.fresh = true; }
    node.run = run; node.repaint = paint;
    return () => { if (loop) loop.destroy(); plate.destroy(); graphs.forEach(g => g.destroy()); };
  };

  /** A still of the lab part-way through, for the gallery. */
  FB.labThumb = function (canvas, id) {
    const def = FB.labs[id], th = def.thumb || {}, run = new Run(def, th.p);
    if (th.show) Object.assign(run.show, th.show);
    if (def.step) run.advance(th.t ?? 1.2);
    run.thumb = true;
    const pl = new FB.Plate(canvas, x => def.draw(x, run.now, run.p, run));
    return () => pl.destroy();
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* The model of what you know.

   Each topic has a rating on a logistic scale, updated after every answer by
   how surprising the result was: getting a hard one right moves it up a lot,
   missing an easy one moves it down a lot. Ratings fade toward "rusty" with a
   half-life that lengthens each time you succeed after a gap, which is what
   spaces the reviews out. */
(function (root) {
  'use strict';
  const FB = root.FB;
  const DAY = 864e5;
  const START = -0.6;
  const sigmoid = x => 1 / (1 + Math.exp(-x));
  /** Difficulty 1..5 on the same scale as a rating. */
  const level = d => (d - 3) * 0.8;

  const now = () => Date.now();
  const S = () => FB.store.s;

  const rec = k => S().topics[k] || { r: START, n: 0, c: 0, t: 0, h: 5 };

  /** Rating now, after fading since the last practice. */
  function rating(k, at = now()) {
    const x = rec(k);
    if (!x.n) return START;
    const days = Math.max(0, (at - x.t) / DAY);
    const keep = Math.pow(0.5, days / x.h);
    // Fading takes back at most 60% of what was gained.
    return x.r > START ? START + (x.r - START) * (0.4 + 0.6 * keep) : x.r;
  }

  /** 0..1: chance of getting an exam-level question right, shrunk while there's little evidence. */
  function mastery(k, at = now()) {
    const n = rec(k).n;
    return n ? sigmoid(rating(k, at)) * (1 - Math.exp(-n / 3)) : 0;
  }

  const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
  const unitMastery = (unit, at) => mean(unit.topics.map(t => mastery(t.k, at)));
  const readiness = (courseId, at) => FB.courses[courseId].units.reduce((s, u) => s + FB.unitWeight(courseId, u) * unitMastery(u, at), 0);

  /** Chance of answering this item right. Four choices put a floor under a guess. */
  const predict = (r, d, mcq) => mcq ? 0.25 + 0.75 * sigmoid(r - level(d)) : sigmoid(r - level(d));

  const INTERVALS = [1, 3, 7, 16, 35];

  /** Record one answer. q: {id, topics, d, kind}; res: {ok, guess, why, part (0..1, optional)} */
  function answer(q, res) {
    const at = now(), mcq = q.kind === 'mcq';
    const y = res.part != null ? res.part : res.ok ? 1 : 0;
    FB.store.set(s => {
      for (const k of q.topics) {
        const x = Object.assign({}, rec(k));
        const before = rating(k, at);
        const gap = x.n ? (at - x.t) / DAY : 0;
        const step = 0.35 + 1.1 / (1 + x.n / 4);
        const evidence = res.guess && res.ok ? 0.35 : 1; // a lucky guess is weak evidence
        x.r = FB.clamp(before + step * evidence * (y - predict(before, q.d, mcq)), -3, 3.2);
        if (y > 0.7 && gap > x.h * 0.4) x.h = Math.min(90, x.h * 1.8);
        else if (y < 0.5) x.h = Math.max(2, x.h * 0.6);
        x.n++; x.c += y; x.t = at;
        s.topics[k] = x;
      }
      if (q.id) {
        const it = Object.assign({ n: 0, c: 0, ivl: -1 }, s.items[q.id]);
        it.n++; it.c += res.ok ? 1 : 0; it.t = at;
        if (!res.ok || res.guess) { it.ivl = 0; it.due = at + (res.ok ? 1 : 0.4) * DAY; it.why = res.why || ''; }
        else if (it.ivl >= 0) {
          it.ivl = Math.min(it.ivl + 1, INTERVALS.length);
          if (it.ivl === INTERVALS.length) { it.ivl = -1; delete it.due; } else it.due = at + INTERVALS[it.ivl] * DAY;
        }
        s.items[q.id] = it;
      }
      const day = s.days[FB.dayKey()] || (s.days[FB.dayKey()] = {});
      const mine = day[FB.store.device] || [0, 0];
      day[FB.store.device] = [mine[0] + 1, mine[1] + (res.ok ? 1 : 0)];
    });
  }

  const inCourse = (q, courseId) => (FB.courses[courseId].calc || !q.calc) && !(q.only && !q.only.includes(courseId)) && q.topics.some(k => FB.unitOf(courseId, k));

  /** All questions a course can use, optionally limited to a unit or topic. */
  function pool(courseId, { unit, topic } = {}) {
    const keys = topic ? [topic] : unit ? FB.courses[courseId].units.find(u => u.n === unit).topics.map(t => t.k) : null;
    return FB.bank.filter(q => inCourse(q, courseId) && (!keys || q.topics.some(k => keys.includes(k))));
  }

  /** Missed or guessed questions whose review date has come. */
  function due(courseId, at = now()) {
    return Object.keys(S().items).filter(id => { const it = S().items[id], q = FB.bankById[id]; return q && it.due && it.due <= at && inCourse(q, courseId); })
      .sort((a, b) => S().items[a].due - S().items[b].due);
  }

  function dayTotals(key = FB.dayKey()) {
    const d = S().days[key] || {};
    return Object.values(d).reduce((a, [n, c]) => [a[0] + n, a[1] + c], [0, 0]);
  }

  /** Consecutive days with at least one answer, counting back from today or yesterday. */
  function streak() {
    let n = 0;
    const d = new Date();
    if (!dayTotals(FB.dayKey(d))[0]) d.setDate(d.getDate() - 1);
    while (dayTotals(FB.dayKey(d))[0]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  /**
   * Choose the next question.
   * opts: {unit, topic, recent: [ids already shown this session], rnd}
   * Returns {id, reason}.
   */
  function next(courseId, opts = {}) {
    const rnd = opts.rnd || Math.random, recent = opts.recent || [], at = now();
    const all = pool(courseId, opts);
    if (!all.length) return null;
    const course = FB.courses[courseId];
    const scoped = opts.unit || opts.topic;

    // 1. A due review, about every third question, so new work still happens.
    const ids = new Set(all.map(q => q.id));
    const dueNow = due(courseId, at).filter(id => ids.has(id) && !recent.slice(-4).includes(id));
    if (dueNow.length && (recent.length % 3 === 1 || opts.reviewFirst)) {
      const id = dueNow[0], it = S().items[id];
      return { id, reason: FB.t(`You ${it.why ? 'missed' : 'weren’t sure of'} this one on ${FB.shortDate(it.t)}. Here it is again.`, `${FB.shortDate(it.t)} kuni bu savolda ${it.why ? 'xato qilgansiz' : 'ikkilangansiz'}. Yana bir urinib ko'ring.`) };
    }

    // 2. A topic, weighted by the exam points still on the table.
    const fresh = all.filter(q => !recent.includes(q.id));
    const usable = fresh.length ? fresh : all;
    const topics = new Map();
    for (const q of usable) for (const k of q.topics) if (FB.unitOf(courseId, k) && (!opts.topic || k === opts.topic)) topics.set(k, (topics.get(k) || 0) + 1);
    const lastTopics = recent.slice(-3).flatMap(id => (FB.bankById[id] || { topics: [] }).topics);
    const scored = [...topics.keys()].filter(k => !opts.unit || FB.unitOf(courseId, k).n === opts.unit).map(k => {
      const u = FB.unitOf(courseId, k);
      let gain = FB.unitWeight(courseId, u) / u.topics.length * (1.08 - mastery(k, at));
      if (lastTopics.includes(k)) gain *= 0.25; // mix topics: interleaving beats blocking
      return { k, u, gain: gain * gain };
    });
    let x = rnd() * scored.reduce((s, t) => s + t.gain, 0);
    const pick = scored.find(t => (x -= t.gain) <= 0) || scored[scored.length - 1];

    // 3. An item near the edge of what you can do: about a 70% chance of getting it.
    const r = rating(pick.k, at);
    const items = usable.filter(q => q.topics.includes(pick.k)).map(q => {
      const seen = S().items[q.id];
      const p = predict(r, q.d, q.kind === 'mcq');
      let score = Math.abs(p - 0.7) + rnd() * 0.22;
      if (seen && q.kind === 'mcq') score += 0.5 * Math.exp(-(at - seen.t) / DAY / 10); // fixed wording: let it be forgotten first
      return { q, score };
    }).sort((a, b) => a.score - b.score);
    const q = items[0].q, seenTopic = rec(pick.k).n, m = mastery(pick.k, at);

    let reason;
    const title = FB.topicPhrase(pick.k);
    if (!seenTopic) reason = FB.t(`New topic for you: ${title}.`, `Siz uchun yangi mavzu: ${title}.`);
    else if (!scoped && m < 0.35) reason = FB.t(`Unit ${pick.u.n} is ${pick.u.w[0]}–${pick.u.w[1]}% of the exam, and ${title} is one of your weaker spots.`, `${pick.u.n}-bo'lim imtihonning ${pick.u.w[0]}–${pick.u.w[1]} foizini tashkil qiladi, bu mavzu esa sizda hozircha zaifroq: ${title}.`);
    else if (predict(r, q.d, q.kind === 'mcq') < 0.6) reason = FB.t(`A stretch question. You're doing well on ${title}.`, `Qiyinroq savol. Bu mavzuda ishingiz yaxshi: ${title}.`);
    else reason = FB.t(`Keeping ${title} fresh.`, `Takrorlash uchun: ${title}.`);
    return { id: q.id, reason };
  }

  FB.learn = { rec, rating, mastery, unitMastery, readiness, answer, pool, due, next, dayTotals, streak, inCourse, predict };
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* The four AP Physics courses as College Board publishes them for the 2026-27
   school year: units, multiple-choice weights, topics, exam dates and format.
   Source: the course and exam descriptions on apcentral.collegeboard.org (V.1, 2026).

   A topic key such as 'm3.2' is shared by every course that teaches the topic,
   so progress in Physics 1 carries over to C: Mechanics. */
(function (root) {
  'use strict';
  const FB = root.FB;

  const kin = [['m1.1', 'Scalars and vectors', "Skalyar va vektor kattaliklar"], ['m1.2', 'Displacement, velocity, and acceleration', "Ko'chish, tezlik va tezlanish"], ['m1.3', 'Representing motion', "Harakatni tasvirlash"],
    ['m1.4', 'Reference frames and relative motion', "Sanoq sistemalari va nisbiy harakat"], ['m1.5', 'Motion in two dimensions', "Ikki o'lchamli harakat"]];
  const forceStart = [['m2.1', 'Systems and center of mass', "Sistemalar va massa markazi"], ['m2.2', 'Forces and free-body diagrams', "Kuchlar va kuchlar diagrammasi"], ['m2.3', 'Newton’s third law', "Nyutonning uchinchi qonuni"],
    ['m2.4', 'Newton’s first law', "Nyutonning birinchi qonuni"], ['m2.5', 'Newton’s second law', "Nyutonning ikkinchi qonuni"], ['m2.6', 'Gravitational force', "Gravitatsiya kuchi"],
    ['m2.7', 'Kinetic and static friction', "Sirpanish va tinchlikdagi ishqalanish"], ['m2.8', 'Spring forces', "Prujinaning elastiklik kuchi"]];
  const circular = ['m2.C', 'Circular motion', "Aylana bo'ylab harakat"];
  const energy = [['m3.1', 'Translational kinetic energy', "Ilgarilanma harakat kinetik energiyasi"], ['m3.2', 'Work', "Mexanik ish"], ['m3.3', 'Potential energy', "Potensial energiya"], ['m3.4', 'Conservation of energy', "Energiyaning saqlanishi"], ['m3.5', 'Power', "Quvvat"]];
  const momentum = [['m4.1', 'Linear momentum', "Impuls"], ['m4.2', 'Change in momentum and impulse', "Impuls o'zgarishi va kuch impulsi"], ['m4.3', 'Conservation of linear momentum', "Impulsning saqlanishi"],
    ['m4.4', 'Elastic and inelastic collisions', "Elastik va noelastik to'qnashuvlar"]];
  const torque = [['m5.1', 'Rotational kinematics', "Aylanma harakat kinematikasi"], ['m5.2', 'Connecting linear and rotational motion', "Chiziqli va aylanma harakat bog'lanishi"], ['m5.3', 'Torque', "Kuch momenti"], ['m5.4', 'Rotational inertia', "Inersiya momenti"],
    ['m5.5', 'Rotational equilibrium', "Momentlar muvozanati"], ['m5.6', 'Newton’s second law in rotational form', "Aylanma harakat uchun Nyutonning ikkinchi qonuni"]];
  const rotEnergy = [['m6.1', 'Rotational kinetic energy', "Aylanma harakat kinetik energiyasi"], ['m6.2', 'Torque and work', "Kuch momenti va ish"], ['m6.3', 'Angular momentum and angular impulse', "Impuls momenti va kuch momenti impulsi"],
    ['m6.4', 'Conservation of angular momentum', "Impuls momentining saqlanishi"], ['m6.5', 'Rolling', "Dumalash"], ['m6.6', 'Motion of orbiting satellites', "Orbitadagi yo'ldoshlar harakati"]];
  const shm = [['m7.1', 'Defining simple harmonic motion', "Garmonik tebranish nima"], ['m7.2', 'Frequency and period of SHM', "Garmonik tebranish chastotasi va davri"], ['m7.3', 'Representing and analyzing SHM', "Garmonik tebranishni tasvirlash va tahlil qilish"],
    ['m7.4', 'Energy of simple harmonic oscillators', "Garmonik tebranish energiyasi"]];
  const circuits = [['c1', 'Electric current', "Elektr toki"], ['c2', 'Simple circuits', "Oddiy zanjirlar"], ['c3', 'Resistance, resistivity, and Ohm’s law', "Qarshilik, solishtirma qarshilik va Om qonuni"], ['c4', 'Electric power', "Elektr quvvat"],
    ['c5', 'Compound DC circuits', "Murakkab o'zgarmas tok zanjirlari"], ['c6', 'Kirchhoff’s loop rule', "Kirxgofning kontur qoidasi"], ['c7', 'Kirchhoff’s junction rule', "Kirxgofning tugun qoidasi"], ['c8', 'Resistor–capacitor (RC) circuits', "Rezistor–kondensator (RC) zanjirlari"]];

  const T = FB.t;
  // Titles are read through getters, so they follow the language of the page.
  const U = (n, title, w, lesson, topics) => ({ n, get title() { return T(...title); }, w, lesson, topics: topics.map(([k, ...t], i) => ({ k, n: `${n}.${i + 1}`, get t() { return T(...t); } })) });

  FB.courses = {
    p1: {
      id: 'p1', name: 'AP Physics 1', short: 'Physics 1', tab: 'Phys 1', get math() { return T('Algebra-based', 'Algebraga asoslangan'); }, calc: false, date: '2027-05-05', session: 2,
      units: [
        U(1, ['Kinematics', "Kinematika"], [10, 15], 'kinematics', kin),
        U(2, ['Force and translational dynamics', "Kuch va ilgarilanma harakat dinamikasi"], [18, 23], 'forces', [...forceStart, circular]),
        U(3, ['Work, energy, and power', "Ish, energiya va quvvat"], [18, 23], 'energy', energy),
        U(4, ['Linear momentum', "Impuls"], [10, 15], 'momentum', momentum),
        U(5, ['Torque and rotational dynamics', "Kuch momenti va aylanma harakat dinamikasi"], [10, 15], 'torque', torque),
        U(6, ['Energy and momentum of rotating systems', "Aylanuvchi sistemalarning energiyasi va impuls momenti"], [5, 8], 'rotation', rotEnergy),
        U(7, ['Oscillations', "Tebranishlar"], [5, 8], 'oscillations', shm),
        U(8, ['Fluids', "Suyuqliklar"], [10, 15], 'fluids', [['f1', 'Internal structure and density', "Ichki tuzilish va zichlik"], ['f2', 'Pressure', "Bosim"], ['f3', 'Fluids and Newton’s laws', "Suyuqliklar va Nyuton qonunlari"], ['f4', 'Fluids and conservation laws', "Suyuqliklar va saqlanish qonunlari"]]),
      ],
    },
    p2: {
      id: 'p2', name: 'AP Physics 2', short: 'Physics 2', tab: 'Phys 2', get math() { return T('Algebra-based', 'Algebraga asoslangan'); }, calc: false, date: '2027-05-06', session: 1,
      units: [
        U(9, ['Thermodynamics', "Termodinamika"], [15, 18], 'thermo', [['t1', 'Kinetic theory of temperature and pressure', "Temperatura va bosimning kinetik nazariyasi"], ['t2', 'The ideal gas law', "Ideal gaz qonuni"], ['t3', 'Thermal energy transfer and equilibrium', "Issiqlik uzatish va issiqlik muvozanati"],
          ['t4', 'The first law of thermodynamics', "Termodinamikaning birinchi qonuni"], ['t5', 'Specific heat and thermal conductivity', "Solishtirma issiqlik sig'imi va issiqlik o'tkazuvchanlik"], ['t6', 'Entropy and the second law', "Entropiya va ikkinchi qonun"]]),
        U(10, ['Electric force, field, and potential', "Elektr kuchi, maydoni va potensiali"], [15, 18], 'electrostatics', [['q1', 'Electric charge and electric force', "Elektr zaryad va elektr kuchi"], ['q2', 'Conservation of charge and charging', "Zaryadning saqlanishi va zaryadlash"],
          ['q3', 'Electric fields', "Elektr maydon"], ['q4', 'Electric potential energy', "Elektr potensial energiya"], ['q5', 'Electric potential', "Elektr potensial"], ['q6', 'Capacitors', "Kondensatorlar"], ['q7', 'Conservation of electric energy', "Elektr maydonda energiyaning saqlanishi"]]),
        U(11, ['Electric circuits', "Elektr zanjirlar"], [15, 18], 'circuits', circuits),
        U(12, ['Magnetism and electromagnetism', "Magnetizm va elektromagnetizm"], [12, 15], 'magnetism', [['b1', 'Magnetic fields', "Magnit maydon"], ['b2', 'Magnetism and moving charges', "Magnit maydon va harakatlanuvchi zaryadlar"],
          ['b3', 'Magnetism and current-carrying wires', "Magnit maydon va tokli o'tkazgichlar"], ['b4', 'Electromagnetic induction and Faraday’s law', "Elektromagnit induksiya va Faradey qonuni"]]),
        U(13, ['Geometric optics', "Geometrik optika"], [12, 15], 'optics', [['o1', 'Reflection', "Yorug'likning qaytishi"], ['o2', 'Images formed by mirrors', "Ko'zgudagi tasvirlar"], ['o3', 'Refraction', "Yorug'likning sinishi"], ['o4', 'Images formed by lenses', "Linzalar hosil qiladigan tasvirlar"]]),
        U(14, ['Waves, sound, and physical optics', "To'lqinlar, tovush va to'lqin optikasi"], [12, 15], 'waves', [['w1', 'Wave pulses and waves', "To'lqin impulslari va to'lqinlar"], ['w2', 'Periodic waves', "Davriy to'lqinlar"], ['w3', 'Boundary behavior and polarization', "Chegarada to'lqin va qutblanish"],
          ['w4', 'Electromagnetic waves', "Elektromagnit to'lqinlar"], ['w5', 'The Doppler effect', "Doppler effekti"], ['w6', 'Interference and standing waves', "Interferensiya va turg'un to'lqinlar"], ['w7', 'Diffraction', "Difraksiya"],
          ['w8', 'Double slits and diffraction gratings', "Qo'sh tirqish va difraksion panjara"], ['w9', 'Thin-film interference', "Yupqa pardada interferensiya"]]),
        U(15, ['Modern physics', "Zamonaviy fizika"], [12, 15], 'modern', [['n1', 'Quantum theory and wave-particle duality', "Kvant nazariyasi va to'lqin–zarra dualizmi"], ['n2', 'The Bohr model', "Bor modeli"], ['n3', 'Emission and absorption spectra', "Chiqarish va yutilish spektrlari"],
          ['n4', 'Blackbody radiation', "Absolyut qora jism nurlanishi"], ['n5', 'The photoelectric effect', "Fotoeffekt"], ['n6', 'Compton scattering', "Kompton sochilishi"], ['n7', 'Fission, fusion, and nuclear decay', "Yadro bo'linishi, sintezi va yemirilishi"], ['n8', 'Types of radioactive decay', "Radioaktiv yemirilish turlari"]]),
      ],
    },
    cm: {
      id: 'cm', name: 'AP Physics C: Mechanics', short: 'C: Mechanics', tab: 'C: Mech', get math() { return T('Calculus-based', 'Matematik analizga asoslangan'); }, calc: true, date: '2027-05-03', session: 1,
      units: [
        U(1, ['Kinematics', "Kinematika"], [10, 15], 'kinematics', kin),
        U(2, ['Force and translational dynamics', "Kuch va ilgarilanma harakat dinamikasi"], [20, 25], 'forces', [...forceStart, ['m2.R', 'Resistive forces', "Qarshilik kuchlari"], circular]),
        U(3, ['Work, energy, and power', "Ish, energiya va quvvat"], [15, 25], 'energy', energy),
        U(4, ['Linear momentum', "Impuls"], [10, 20], 'momentum', momentum),
        U(5, ['Torque and rotational dynamics', "Kuch momenti va aylanma harakat dinamikasi"], [10, 15], 'torque', torque),
        U(6, ['Energy and momentum of rotating systems', "Aylanuvchi sistemalarning energiyasi va impuls momenti"], [10, 15], 'rotation', rotEnergy),
        U(7, ['Oscillations', "Tebranishlar"], [10, 15], 'oscillations', [...shm, ['m7.P', 'Simple and physical pendulums', "Matematik va fizik mayatniklar"]]),
      ],
    },
    em: {
      id: 'em', name: 'AP Physics C: Electricity and Magnetism', short: 'C: E&M', tab: 'C: E&M', get math() { return T('Calculus-based', 'Matematik analizga asoslangan'); }, calc: true, date: '2027-05-05', session: 2,
      units: [
        U(8, ['Electric charges, fields, and Gauss’s law', "Elektr zaryadlar, maydon va Gauss qonuni"], [15, 25], 'gauss', [['q1', 'Electric charge and electric force', "Elektr zaryad va elektr kuchi"], ['q2', 'Conservation of charge and charging', "Zaryadning saqlanishi va zaryadlash"],
          ['q3', 'Electric fields', "Elektr maydon"], ['e.dist', 'Electric fields of charge distributions', "Taqsimlangan zaryadning elektr maydoni"], ['e.flux', 'Electric flux', "Elektr maydon oqimi"], ['e.gauss', 'Gauss’s law', "Gauss qonuni"]]),
        U(9, ['Electric potential', "Elektr potensial"], [10, 20], 'potential', [['q4', 'Electric potential energy', "Elektr potensial energiya"], ['q5', 'Electric potential', "Elektr potensial"], ['q7', 'Conservation of electric energy', "Elektr maydonda energiyaning saqlanishi"]]),
        U(10, ['Conductors and capacitors', "O'tkazgichlar va kondensatorlar"], [10, 15], 'conductors', [['e.cond', 'Electrostatics with conductors', "O'tkazgichlar elektrostatikasi"], ['e.redis', 'Redistribution of charge between conductors', "O'tkazgichlar orasida zaryadning qayta taqsimlanishi"],
          ['q6', 'Capacitors', "Kondensatorlar"], ['e.diel', 'Dielectrics', "Dielektriklar"]]),
        U(11, ['Electric circuits', "Elektr zanjirlar"], [15, 25], 'circuits', circuits),
        U(12, ['Magnetic fields and electromagnetism', "Magnit maydon va elektromagnetizm"], [10, 20], 'bfields', [['b1', 'Magnetic fields', "Magnit maydon"], ['b2', 'Magnetism and moving charges', "Magnit maydon va harakatlanuvchi zaryadlar"],
          ['b3', 'Fields of current-carrying wires and the Biot–Savart law', "Tokli o'tkazgich maydoni va Bio–Savar qonuni"], ['e.amp', 'Ampère’s law', "Amper qonuni"]]),
        U(13, ['Electromagnetic induction', "Elektromagnit induksiya"], [10, 20], 'induction', [['e.bflux', 'Magnetic flux', "Magnit oqimi"], ['b4', 'Electromagnetic induction', "Elektromagnit induksiya"], ['e.motional', 'Induced currents and magnetic forces', "Induksion toklar va magnit kuchlar"],
          ['e.ind', 'Inductance', "Induktivlik"], ['e.lr', 'Circuits with resistors and inductors (LR)', "Rezistor va g'altakli (LR) zanjirlar"], ['e.lc', 'Circuits with capacitors and inductors (LC)', "Kondensator va g'altakli (LC) zanjirlar"]]),
      ],
    },
  };
  FB.courseOrder = ['p1', 'p2', 'cm', 'em'];

  /** Section I and II as they run from May 2027 on, the same for all four exams. */
  FB.examFormat = {
    mcq: { n: 42, min: 85, weight: 50 },
    frq: { n: 4, min: 95, weight: 50 },
    types: {
      MR: { get name() { return T('Mathematical routines', 'Matematik amallar'); }, pts: 10, min: [20, 25], get what() { return T('Derive relationships, calculate values, and draw a representation that supports the math.', "Bog'lanishlarni keltirib chiqarish, qiymatlarni hisoblash va hisobga mos chizma chizish."); } },
      TBR: { get name() { return T('Translation between representations', "Tasvirlar orasida o'tish"); }, pts: 12, min: [25, 30], get what() { return T('Move between diagrams, equations, and graphs of one situation, then show they agree.', "Bitta vaziyatning chizmasi, formulasi va grafigi orasida o'tish va ular mosligini ko'rsatish."); } },
      LAB: { get name() { return T('Experimental design and analysis', "Tajribani rejalash va tahlil qilish"); }, pts: 10, min: [25, 30], get what() { return T('Design a procedure, then linearize someone’s data and pull a number out of the slope.', "Tajriba rejasini tuzish, so'ng berilgan ma'lumotlarni chiziqli ko'rinishga keltirib, qiyalikdan kerakli kattalikni topish."); } },
      QQT: { get name() { return T('Qualitative/quantitative translation', "Sifat va miqdor orasida o'tish"); }, pts: 8, min: [15, 20], get what() { return T('Make a claim in words, derive it in symbols, and show that the two match.', "Fikrni so'z bilan aytish, uni formula bilan keltirib chiqarish va ikkalasi mosligini ko'rsatish."); } },
    },
  };
  const SKILL = {
    '2.A': ['Derive a symbolic expression', "Harfiy ifodani keltirib chiqarish"], '2.B': ['Calculate a value', "Qiymatni hisoblash"], '2.C': ['Compare two situations', "Ikki vaziyatni taqqoslash"], '2.D': ['Predict how a quantity scales', "Kattalik qanday o'zgarishini aytish"],
    '3.B': ['Apply a law to make a claim', "Qonunni qo'llab xulosa chiqarish"], '3.C': ['Justify a claim with evidence', "Xulosani dalil bilan asoslash"],
  };
  FB.skills = Object.keys(SKILL);
  FB.skillName = k => T(...SKILL[k]);

  // Lookups
  const first = {};
  for (const id of FB.courseOrder) for (const u of FB.courses[id].units) for (const x of u.topics) if (!first[x.k]) first[x.k] = x;
  FB.topicKeys = Object.keys(first);
  FB.topicTitle = k => first[k].t;
  /** Any title in lower case, keeping people's names. */
  const names = /^(Newton|Kirchhoff|Gauss|Ampère|Compton|Bernoulli|Hooke|Kepler|Doppler|Bohr|Faraday|Lenz|Biot|Archimedes|Earth|Atwood|Snell|Young|Nyuton|Kirxgof|Amper|Kompton|Bernulli|Guk\b|Bor\b|Faradey|Lens(?!es)|Arximed|Yer|Atvud|Snellius|Yung|LC|LR|RC|PV|EYuK|AP)/;
  FB.lower = t => t.split(/(?<=[\s–-])/).map(w => (names.test(w) ? w : w.toLowerCase())).join('');
  /** A topic title for the middle of a sentence. */
  FB.topicPhrase = function (k) {
    const t = first[k].t;
    return /^(Newton|Kirchhoff|Gauss|Ampère|Compton|Nyuton|Kirxgof|Amper|Kompton|Bor |Doppler)/.test(t) ? t : t[0].toLowerCase() + t.slice(1);
  };
  /** Unit of `course` that teaches topic key k, or null. */
  FB.unitOf = (courseId, k) => FB.courses[courseId].units.find(u => u.topics.some(t => t.k === k)) || null;
  FB.topicIn = (courseId, k) => { const u = FB.unitOf(courseId, k); return u && u.topics.find(t => t.k === k); };
  /** Midpoint of the published range, scaled so a course sums to 1. */
  FB.unitWeight = function (courseId, unit) {
    const us = FB.courses[courseId].units, mid = u => (u.w[0] + u.w[1]) / 2;
    return mid(unit) / us.reduce((s, u) => s + mid(u), 0);
  };

  // Lessons are written once and shared by the courses that teach them; sections and blocks can be limited with `only`.
  FB.lessons = {};
  FB.addLesson = (id, make) => { if (id in FB.lessons) throw new Error('duplicate lesson ' + id); Object.defineProperty(FB.lessons, id, { enumerable: true, get: FB.both(make) }); };
  FB.fits = (x, courseId) => !x.only || x.only.includes(courseId);
  FB.lessonSections = (L, courseId) => L.sections.filter(s => FB.fits(s, courseId)).map(s => ({ ...s, title: s.t }));
})(typeof globalThis !== 'undefined' ? globalThis : this);

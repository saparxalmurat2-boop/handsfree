/* The four AP Physics courses as College Board publishes them for the 2026-27
   school year: units, multiple-choice weights, topics, exam dates and format.
   Source: the course and exam descriptions on apcentral.collegeboard.org (V.1, 2026).

   A topic key such as 'm3.2' is shared by every course that teaches the topic,
   so progress in Physics 1 carries over to C: Mechanics. */
(function (root) {
  'use strict';
  const FB = root.FB;

  const kin = [['m1.1', 'Scalars and vectors'], ['m1.2', 'Displacement, velocity, and acceleration'], ['m1.3', 'Representing motion'],
    ['m1.4', 'Reference frames and relative motion'], ['m1.5', 'Motion in two dimensions']];
  const forceStart = [['m2.1', 'Systems and center of mass'], ['m2.2', 'Forces and free-body diagrams'], ['m2.3', 'Newton’s third law'],
    ['m2.4', 'Newton’s first law'], ['m2.5', 'Newton’s second law'], ['m2.6', 'Gravitational force'],
    ['m2.7', 'Kinetic and static friction'], ['m2.8', 'Spring forces']];
  const circular = ['m2.C', 'Circular motion'];
  const energy = [['m3.1', 'Translational kinetic energy'], ['m3.2', 'Work'], ['m3.3', 'Potential energy'], ['m3.4', 'Conservation of energy'], ['m3.5', 'Power']];
  const momentum = [['m4.1', 'Linear momentum'], ['m4.2', 'Change in momentum and impulse'], ['m4.3', 'Conservation of linear momentum'],
    ['m4.4', 'Elastic and inelastic collisions']];
  const torque = [['m5.1', 'Rotational kinematics'], ['m5.2', 'Connecting linear and rotational motion'], ['m5.3', 'Torque'], ['m5.4', 'Rotational inertia'],
    ['m5.5', 'Rotational equilibrium'], ['m5.6', 'Newton’s second law in rotational form']];
  const rotEnergy = [['m6.1', 'Rotational kinetic energy'], ['m6.2', 'Torque and work'], ['m6.3', 'Angular momentum and angular impulse'],
    ['m6.4', 'Conservation of angular momentum'], ['m6.5', 'Rolling'], ['m6.6', 'Motion of orbiting satellites']];
  const shm = [['m7.1', 'Defining simple harmonic motion'], ['m7.2', 'Frequency and period of SHM'], ['m7.3', 'Representing and analyzing SHM'],
    ['m7.4', 'Energy of simple harmonic oscillators']];
  const circuits = [['c1', 'Electric current'], ['c2', 'Simple circuits'], ['c3', 'Resistance, resistivity, and Ohm’s law'], ['c4', 'Electric power'],
    ['c5', 'Compound DC circuits'], ['c6', 'Kirchhoff’s loop rule'], ['c7', 'Kirchhoff’s junction rule'], ['c8', 'Resistor–capacitor (RC) circuits']];

  const U = (n, title, w, lesson, topics) => ({ n, title, w, lesson, topics: topics.map(([k, t], i) => ({ k, n: `${n}.${i + 1}`, t })) });

  FB.courses = {
    p1: {
      id: 'p1', name: 'AP Physics 1', short: 'Physics 1', tab: 'Phys 1', math: 'Algebra-based', calc: false, date: '2027-05-05', session: 2,
      units: [
        U(1, 'Kinematics', [10, 15], 'kinematics', kin),
        U(2, 'Force and translational dynamics', [18, 23], 'forces', [...forceStart, circular]),
        U(3, 'Work, energy, and power', [18, 23], 'energy', energy),
        U(4, 'Linear momentum', [10, 15], 'momentum', momentum),
        U(5, 'Torque and rotational dynamics', [10, 15], 'torque', torque),
        U(6, 'Energy and momentum of rotating systems', [5, 8], 'rotation', rotEnergy),
        U(7, 'Oscillations', [5, 8], 'oscillations', shm),
        U(8, 'Fluids', [10, 15], 'fluids', [['f1', 'Internal structure and density'], ['f2', 'Pressure'], ['f3', 'Fluids and Newton’s laws'], ['f4', 'Fluids and conservation laws']]),
      ],
    },
    p2: {
      id: 'p2', name: 'AP Physics 2', short: 'Physics 2', tab: 'Phys 2', math: 'Algebra-based', calc: false, date: '2027-05-06', session: 1,
      units: [
        U(9, 'Thermodynamics', [15, 18], 'thermo', [['t1', 'Kinetic theory of temperature and pressure'], ['t2', 'The ideal gas law'], ['t3', 'Thermal energy transfer and equilibrium'],
          ['t4', 'The first law of thermodynamics'], ['t5', 'Specific heat and thermal conductivity'], ['t6', 'Entropy and the second law']]),
        U(10, 'Electric force, field, and potential', [15, 18], 'electrostatics', [['q1', 'Electric charge and electric force'], ['q2', 'Conservation of charge and charging'],
          ['q3', 'Electric fields'], ['q4', 'Electric potential energy'], ['q5', 'Electric potential'], ['q6', 'Capacitors'], ['q7', 'Conservation of electric energy']]),
        U(11, 'Electric circuits', [15, 18], 'circuits', circuits),
        U(12, 'Magnetism and electromagnetism', [12, 15], 'magnetism', [['b1', 'Magnetic fields'], ['b2', 'Magnetism and moving charges'],
          ['b3', 'Magnetism and current-carrying wires'], ['b4', 'Electromagnetic induction and Faraday’s law']]),
        U(13, 'Geometric optics', [12, 15], 'optics', [['o1', 'Reflection'], ['o2', 'Images formed by mirrors'], ['o3', 'Refraction'], ['o4', 'Images formed by lenses']]),
        U(14, 'Waves, sound, and physical optics', [12, 15], 'waves', [['w1', 'Wave pulses and waves'], ['w2', 'Periodic waves'], ['w3', 'Boundary behavior and polarization'],
          ['w4', 'Electromagnetic waves'], ['w5', 'The Doppler effect'], ['w6', 'Interference and standing waves'], ['w7', 'Diffraction'],
          ['w8', 'Double slits and diffraction gratings'], ['w9', 'Thin-film interference']]),
        U(15, 'Modern physics', [12, 15], 'modern', [['n1', 'Quantum theory and wave-particle duality'], ['n2', 'The Bohr model'], ['n3', 'Emission and absorption spectra'],
          ['n4', 'Blackbody radiation'], ['n5', 'The photoelectric effect'], ['n6', 'Compton scattering'], ['n7', 'Fission, fusion, and nuclear decay'], ['n8', 'Types of radioactive decay']]),
      ],
    },
    cm: {
      id: 'cm', name: 'AP Physics C: Mechanics', short: 'C: Mechanics', tab: 'C: Mech', math: 'Calculus-based', calc: true, date: '2027-05-03', session: 1,
      units: [
        U(1, 'Kinematics', [10, 15], 'kinematics', kin),
        U(2, 'Force and translational dynamics', [20, 25], 'forces', [...forceStart, ['m2.R', 'Resistive forces'], circular]),
        U(3, 'Work, energy, and power', [15, 25], 'energy', energy),
        U(4, 'Linear momentum', [10, 20], 'momentum', momentum),
        U(5, 'Torque and rotational dynamics', [10, 15], 'torque', torque),
        U(6, 'Energy and momentum of rotating systems', [10, 15], 'rotation', rotEnergy),
        U(7, 'Oscillations', [10, 15], 'oscillations', [...shm, ['m7.P', 'Simple and physical pendulums']]),
      ],
    },
    em: {
      id: 'em', name: 'AP Physics C: Electricity and Magnetism', short: 'C: E&M', tab: 'C: E&M', math: 'Calculus-based', calc: true, date: '2027-05-05', session: 2,
      units: [
        U(8, 'Electric charges, fields, and Gauss’s law', [15, 25], 'gauss', [['q1', 'Electric charge and electric force'], ['q2', 'Conservation of charge and charging'],
          ['q3', 'Electric fields'], ['e.dist', 'Electric fields of charge distributions'], ['e.flux', 'Electric flux'], ['e.gauss', 'Gauss’s law']]),
        U(9, 'Electric potential', [10, 20], 'potential', [['q4', 'Electric potential energy'], ['q5', 'Electric potential'], ['q7', 'Conservation of electric energy']]),
        U(10, 'Conductors and capacitors', [10, 15], 'conductors', [['e.cond', 'Electrostatics with conductors'], ['e.redis', 'Redistribution of charge between conductors'],
          ['q6', 'Capacitors'], ['e.diel', 'Dielectrics']]),
        U(11, 'Electric circuits', [15, 25], 'circuits', circuits),
        U(12, 'Magnetic fields and electromagnetism', [10, 20], 'bfields', [['b1', 'Magnetic fields'], ['b2', 'Magnetism and moving charges'],
          ['b3', 'Fields of current-carrying wires and the Biot–Savart law'], ['e.amp', 'Ampère’s law']]),
        U(13, 'Electromagnetic induction', [10, 20], 'induction', [['e.bflux', 'Magnetic flux'], ['b4', 'Electromagnetic induction'], ['e.motional', 'Induced currents and magnetic forces'],
          ['e.ind', 'Inductance'], ['e.lr', 'Circuits with resistors and inductors (LR)'], ['e.lc', 'Circuits with capacitors and inductors (LC)']]),
      ],
    },
  };
  FB.courseOrder = ['p1', 'p2', 'cm', 'em'];

  /** Section I and II as they run from May 2027 on, the same for all four exams. */
  FB.examFormat = {
    mcq: { n: 42, min: 85, weight: 50 },
    frq: { n: 4, min: 95, weight: 50 },
    types: {
      MR: { name: 'Mathematical routines', pts: 10, min: [20, 25], what: 'Derive relationships, calculate values, and draw a representation that supports the math.' },
      TBR: { name: 'Translation between representations', pts: 12, min: [25, 30], what: 'Move between diagrams, equations, and graphs of one situation, then show they agree.' },
      LAB: { name: 'Experimental design and analysis', pts: 10, min: [25, 30], what: 'Design a procedure, then linearize someone’s data and pull a number out of the slope.' },
      QQT: { name: 'Qualitative/quantitative translation', pts: 8, min: [15, 20], what: 'Make a claim in words, derive it in symbols, and show that the two match.' },
    },
  };
  FB.skillNames = {
    '2.A': 'Derive a symbolic expression', '2.B': 'Calculate a value', '2.C': 'Compare two situations', '2.D': 'Predict how a quantity scales',
    '3.B': 'Apply a law to make a claim', '3.C': 'Justify a claim with evidence',
  };

  // Lookups
  FB.topicTitle = {};
  for (const id of FB.courseOrder) for (const u of FB.courses[id].units) for (const t of u.topics) FB.topicTitle[t.k] = FB.topicTitle[t.k] || t.t;
  /** A topic title for the middle of a sentence. */
  FB.topicPhrase = function (k) {
    const t = FB.topicTitle[k];
    return /^(Newton|Kirchhoff|Gauss|Ampère|Compton)/.test(t) ? t : t[0].toLowerCase() + t.slice(1);
  };
  /** Unit of `course` that teaches topic key k, or null. */
  FB.unitOf = (courseId, k) => FB.courses[courseId].units.find(u => u.topics.some(t => t.k === k)) || null;
  FB.topicIn = (courseId, k) => { const u = FB.unitOf(courseId, k); return u && u.topics.find(t => t.k === k); };
  /** Midpoint of the published range, scaled so a course sums to 1. */
  FB.unitWeight = function (courseId, unit) {
    const us = FB.courses[courseId].units, mid = u => (u.w[0] + u.w[1]) / 2;
    return mid(unit) / us.reduce((s, u) => s + mid(u), 0);
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

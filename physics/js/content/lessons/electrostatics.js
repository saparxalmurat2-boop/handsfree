(function (root) {
  'use strict';
  const FB = root.FB, r = String.raw, F = FB.fixed, fig = FB.fig, { tx, ln, re, ar, ci, svg, dim, arc, charge } = fig;
  const el = (x, y, a, b, c = 'ln', d) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" class="${c}"${d ? ' stroke-dasharray="5 5"' : ''}/>`;
  const line3 = () => fig.charges(420, 130, [[60, 70, 1, '$q_1$', 0, 34], [200, 70, 1, '$q_2$', 0, 34], [350, 70, -1, '$q_3$', 0, 34]], dim(60, 20, 200, 20, '$d$') + dim(200, 20, 350, 20, '$d$'));
  const surfaces = t => svg(500, 190,
    ci(80, 80, 22, { f: 'var(--wash2)' }) + `<circle cx="80" cy="80" r="56" class="thin" stroke-dasharray="5 5"/>` + ar(136, 80, 166, 80, { c: 'f' }) + ar(80, 24, 80, -4 + 4, { c: 'f' }) + tx(80, 164, t('Ball: a sphere', 'Shar: sfera'), { size: 14, halo: false }) +
    re(238, 10, 12, 140, { f: 'var(--wash2)' }) + el(244, 46, 42, 10, 'thin', 1) + el(244, 116, 42, 10, 'thin', 1) + `<path d="M202 46V116M286 46V116" class="thin" stroke-dasharray="5 5"/>` + ar(286, 81, 318, 81, { c: 'f' }) + tx(244, 174, t('Rod: a cylinder', 'Sterjen: silindr'), { size: 14, halo: false }) +
    re(406, 10, 8, 140, { f: 'var(--wash2)' }) + `<path d="M372 52H448V108H372Z" class="thin" stroke-dasharray="5 5"/>` + ar(448, 80, 484, 80, { c: 'f' }) + ar(372, 80, 340, 80, { c: 'f' }) + tx(410, 174, t('Sheet: a pillbox', 'Tekislik: quticha'), { size: 14, halo: false }), 'Gaussian surfaces for a ball, a rod, and a sheet');
  const ringFig = () => svg(380, 180, el(90, 90, 26, 66, 'ln') + ln(90, 90, 350, 90, { k: 'thin', d: true }) + ln(90, 24, 290, 90, { k: 'thin' }) + ci(290, 90, 5, { f: 'var(--ink)' }) + ar(290, 90, 346, 90, { c: 'f', l: '$E$', at: [6, -18] }) + tx(74, 58, '$R$') + tx(190, 108, '$x$') + tx(206, 46, '$\\sqrt{x^2+R^2}$') + arc(290, 90, 44, 162, 180) + tx(232, 80, '$θ$', { size: 15 }), 'Field on the axis of a charged ring');
  const lineFig = () => svg(420, 110, re(40, 50, 190, 10, { f: 'var(--wash2)' }) + re(140, 50, 14, 10, { f: 'var(--qf)', k: 'none' }) + ci(350, 55, 5, { f: 'var(--ink)' }) + dim(40, 84, 230, 84, '$L$') + dim(230, 84, 350, 84, '$d$') + tx(147, 34, '$dq$') + ar(350, 55, 404, 55, { c: 'f', l: '$E$', at: [4, -18] }), 'Field beyond the end of a charged rod');
  const shell = () => svg(240, 230, ci(120, 115, 98, { f: 'var(--wash2)' }) + ci(120, 115, 62, { f: 'var(--paper)' }) + charge(120, 115, 1, 13) + [0, 60, 120, 180, 240, 300].map(a => { const c = Math.cos(a * FB.RAD), s = Math.sin(a * FB.RAD); return tx(120 + 71 * c, 115 + 71 * s, '−', { size: 20, b: true, halo: false, c: 'x' }) + tx(120 + 88 * c, 115 + 88 * s, '+', { size: 18, b: true, halo: false, c: 'f' }); }).join('') + tx(120, 145, '$+q$'), 'A charge inside a neutral conducting shell');
  const plates = () => svg(300, 170, re(60, 34, 180, 10, { f: 'var(--ink)' }) + re(60, 124, 180, 10, { f: 'var(--ink)' }) + [84, 124, 164, 204].map(x => ar(x, 48, x, 118, { c: 'f' })).join('') + tx(268, 38, '$+Q$') + tx(268, 130, '$-Q$') + dim(40, 46, 40, 122, '$d$') + tx(150, 16, '$A$'), 'Field between two charged plates');

  // ---------- pieces used by both Physics 2 and C: E&M ----------
  const B = t => ({
    charge: [
      t(r`**Charge** comes in two kinds. Like charges repel, unlike charges attract. It's **conserved**: you can move it around, never create or destroy it. And it comes in whole multiples of $e=1.60\times10^{-19}$ C, the charge on a proton. An electron has $-e$.`, r`**Zaryad** (charge) ikki xil bo'ladi. Bir xil ishorali zaryadlar itarishadi, har xil ishoralilar tortishadi. U **saqlanadi**: zaryadni ko'chirish mumkin, lekin yaratib ham, yo'qotib ham bo'lmaydi. U doim $e=1.60\times10^{-19}$ C ning butun sonli karralisi. Proton zaryadi $+e$, elektronniki $-e$.`),
      { f: r`|\vec F_E|=\frac{1}{4\pi\varepsilon_0}\frac{|q_1q_2|}{r^2}=k\frac{|q_1q_2|}{r^2}`, n: t('Coulomb’s law. k = 9.0 × 10⁹ N·m²/C². Get the direction from the signs, not from the formula.', "Kulon qonuni. k = 9.0 × 10⁹ N·m²/C². Yo'nalishni formuladan emas, ishoralardan toping.") },
      t(r`In a **conductor** some electrons roam freely. In an **insulator** they stay with their atoms. That's why a charged rod can attract a *neutral* object: it pushes or pulls charge around inside it, and the nearer side wins. This is **polarization**.`, r`**O'tkazgich** (conductor) ichida elektronlarning bir qismi erkin harakatlanadi. **Izolyator** (insulator) ichida ular o'z atomlarida qoladi. Shuning uchun zaryadlangan tayoqcha *neytral* jismni ham torta oladi: u jism ichidagi zaryadlarni siljitadi, yaqinroq tomonning ta'siri kuchliroq chiqadi. Bu **qutblanish** (polarization).`),
      { lab: 'charging', p: { kind: 'rod' }, controls: ['q', 'ground'], missions: ['neutral', 'neg'] },
      t(r`Three ways to charge something: **friction** rubs electrons off one material onto another, **contact** shares charge between touching objects, and **induction** uses a nearby charge and a path to ground, with no touching at all.`, r`Jismni zaryadlashning uch yo'li bor: **ishqalash** elektronlarni bir moddadan ikkinchisiga o'tkazadi, **tegizish** zaryadni ikki jism orasida bo'ladi, **induksiya** esa yaqin turgan zaryad va yerga ulangan sim yordamida, umuman tegmasdan zaryadlaydi.`),
      { ex: t(r`Three charges sit on a line, a distance $d$ apart: $q_1=+q$, $q_2=+q$, $q_3=-q$. What is the net force on the middle one?`, r`Uchta zaryad bir chiziqda, bir-biridan $d$ masofada turibdi: $q_1=+q$, $q_2=+q$, $q_3=-q$. O'rtadagisiga ta'sir qiluvchi natijaviy kuch qancha?`), g: line3(), s: [
        t(r`$q_1$ repels it to the right, with $kq^2/d^2$.`, r`$q_1$ uni $kq^2/d^2$ kuch bilan o'ngga itaradi.`), t(r`$q_3$ attracts it, also to the right, with $kq^2/d^2$.`, r`$q_3$ uni tortadi, bu ham o'ngga, $kq^2/d^2$.`), t(r`Same direction, so they add: $F=\dfrac{2kq^2}{d^2}$ to the right.`, r`Yo'nalishlari bir xil, demak qo'shiladi: $F=\dfrac{2kq^2}{d^2}$, o'ngga.`)] },
      { trap: t(r`The two charges push on each other with *equal* forces, even if one charge is 100 times larger. $q_1q_2$ is the same product whichever object you ask about.`, r`Ikki zaryad bir-biriga *teng* kuch bilan ta'sir qiladi, hatto biri 100 marta katta bo'lsa ham. Qaysi jism haqida so'ralishidan qat'i nazar, $q_1q_2$ ko'paytma bir xil.`) },
    ],
    field: [
      t(r`A charge changes the space around it. The **electric field** at a point is the force per coulomb that a charge would feel there. It points the way a *positive* charge would be pushed: away from positive charges, toward negative ones.`, r`Zaryad atrofidagi fazoni o'zgartiradi. Nuqtadagi **elektr maydon** (electric field) kuchlanganligi — shu yerga qo'yilgan zaryadning har kuloniga ta'sir qiladigan kuch. U *musbat* zaryad itariladigan tomonga yo'nalgan: musbat zaryaddan tashqariga, manfiy zaryadga qarab.`),
      { f: [r`\vec E=\frac{\vec F_E}{q}`, r`|\vec E|=\frac{1}{4\pi\varepsilon_0}\frac{|q|}{r^2}`], n: t('The second is for a point charge. With several charges, find each field and add them as vectors.', "Ikkinchisi nuqtaviy zaryad uchun. Zaryadlar bir nechta bo'lsa, har birining maydonini topib, vektor sifatida qo'shing.") },
      { lab: 'field', layers: ['L', 'G'], show: { V: false, G: true }, reads: [0], missions: ['null'], note: t('Drag the charges and the probe.', "Zaryadlarni va nuqtani suring.") },
      t(r`**Field lines** leave positive charges and end on negative ones. Where they crowd together, the field is strong. They never cross, because the field at a point has only one direction.`, r`**Kuch chiziqlari** (field lines) musbat zaryaddan chiqib, manfiy zaryadda tugaydi. Ular zich joyda maydon kuchli. Ular hech qachon kesishmaydi, chunki nuqtadagi maydonning yo'nalishi bitta.`),
      { ex: t(r`Two charges $+q$ sit a distance $2a$ apart. Find the field at a point a distance $a$ above the midpoint.`, r`Ikkita $+q$ zaryad bir-biridan $2a$ masofada turibdi. O'rtasidan $a$ balandlikdagi nuqtada maydonni toping.`), s: [
        t(r`Each charge is $\sqrt{a^2+a^2}=a\sqrt2$ away, so each field is $\dfrac{kq}{2a^2}$, at 45°.`, r`Har bir zaryadgacha $\sqrt{a^2+a^2}=a\sqrt2$, demak har birining maydoni $\dfrac{kq}{2a^2}$, 45° burchak ostida.`), t('The sideways parts cancel. The upward parts add.', "Yon tomonga yo'nalgan qismlari yo'qoladi. Yuqoriga yo'nalganlari qo'shiladi."), r`$E=2\cdot\dfrac{kq}{2a^2}\cos45^\circ=\dfrac{kq}{\sqrt2\,a^2}$`] },
      { trap: t(r`$\vec E$ doesn't depend on the test charge. Put a charge twice as large at the same spot: the force doubles, the field doesn't change. A negative charge feels a force *opposite* to $\vec E$.`, r`$\vec E$ sinov zaryadiga bog'liq emas. O'sha joyga ikki marta katta zaryad qo'ying: kuch ikki marta ortadi, maydon o'zgarmaydi. Manfiy zaryadga kuch $\vec E$ ga *qarama-qarshi* ta'sir qiladi.`) },
    ],
    energy: [
      t(r`It takes work to push like charges together. That work is stored as **electric potential energy**, which belongs to the *pair*, not to one charge.`, r`Bir xil ishorali zaryadlarni yaqinlashtirish uchun ish bajarish kerak. Bu ish **elektr potensial energiya** (electric potential energy) bo'lib saqlanadi. U bitta zaryadga emas, *juftlikka* tegishli.`),
      { f: r`U_E=\frac{1}{4\pi\varepsilon_0}\frac{q_1q_2}{r}=k\frac{q_1q_2}{r}`, n: t('Keep the signs. Like charges have positive energy, unlike charges negative. Infinitely far apart it is zero.', "Ishoralarni saqlang. Bir xil ishoralilarda energiya musbat, har xillarida manfiy. Cheksiz uzoqlikda nol.") },
      t(r`With more than two charges, add the energy of *every pair*. Three charges make three pairs, four make six.`, r`Zaryadlar ikkitadan ko'p bo'lsa, *har bir juftlik* energiyasini qo'shing. Uchta zaryadda uchta, to'rttasida oltita juftlik bor.`),
      { ex: t(r`How much work does it take to bring three charges $+q$ from far away to the corners of a triangle with sides $a$?`, r`Uchta $+q$ zaryadni uzoqdan tomoni $a$ bo'lgan uchburchak uchlariga keltirish uchun qancha ish kerak?`), s: [
        t('The first costs nothing: nothing is there yet to push it.', "Birinchisi uchun ish kerak emas: uni itaradigan hech narsa yo'q."), t(r`The second costs $\dfrac{kq^2}{a}$. The third costs $\dfrac{2kq^2}{a}$.`, r`Ikkinchisi $\dfrac{kq^2}{a}$, uchinchisi $\dfrac{2kq^2}{a}$ ish talab qiladi.`), t(r`Total: $\dfrac{3kq^2}{a}$, one term for each pair.`, r`Jami: $\dfrac{3kq^2}{a}$, har bir juftlik uchun bittadan had.`)] },
      { trap: t(r`The energy has $r$ in the denominator, not $r^2$, and it isn't a vector. No components, just add the numbers with their signs.`, r`Energiya formulasi maxrajida $r^2$ emas, $r$ turadi va u vektor emas. Proyeksiyalar kerak emas, sonlarni ishorasi bilan qo'shing.`) },
    ],
    potential: [
      t(r`**Electric potential** is potential energy per coulomb, in volts. A field pushes positive charge from high potential to low, the way gravity pulls things downhill.`, r`**Elektr potensial** (electric potential) — har kulonga to'g'ri keladigan potensial energiya, voltda. Maydon musbat zaryadni yuqori potensialdan past potensialga itaradi, xuddi og'irlik kuchi jismlarni pastga tortgandek.`),
      { f: [r`\Delta V=\frac{\Delta U_E}{q}`, r`V=\frac{1}{4\pi\varepsilon_0}\sum_i\frac{q_i}{r_i}`, r`|\vec E|=\left|\frac{\Delta V}{\Delta r}\right|`], n: t('Potential is a number with a sign, not a vector. The last one is the average field along the way.', "Potensial — ishorali son, vektor emas. Oxirgisi yo'l bo'ylab o'rtacha maydon.") },
      { lab: 'field', layers: ['V', 'L'], reads: [0, 1], missions: ['mid', 'perp', 'neg'] },
      t(r`**Equipotentials** join points at the same potential. Moving along one takes no work, so the field crosses them at right angles. Where they're close together, the field is strong, just like contour lines on a steep slope.`, r`**Ekvipotensial chiziqlar** (equipotentials) potensiali bir xil nuqtalarni birlashtiradi. Ular bo'ylab harakatlanish uchun ish kerak emas, shuning uchun maydon ularni to'g'ri burchak ostida kesib o'tadi. Ular zich joyda maydon kuchli, xuddi tik qiyalikdagi xarita chiziqlari kabi.`),
      { trap: t(r`Zero potential doesn't mean zero field. Halfway between $+q$ and $-q$ the potential is zero and the field is large. And halfway between two equal *positive* charges it's the other way around.`, r`Potensial nol bo'lsa, maydon ham nol degani emas. $+q$ va $-q$ ning o'rtasida potensial nol, maydon esa katta. Ikki teng *musbat* zaryad o'rtasida esa aksincha.`) },
    ],
    moving: [
      t(r`Let a charge go in a field, and potential energy turns into kinetic energy. Nothing new is needed, only conservation of energy.`, r`Zaryadni maydonda qo'yib yuboring: potensial energiya kinetik energiyaga aylanadi. Yangi qoida kerak emas, energiyaning saqlanish qonuni yetarli.`),
      { f: r`\Delta K=-q\,\Delta V` },
      t(r`Charged particles are often measured in **electronvolts**. One eV is the energy an electron or proton gains crossing 1 volt: $1.60\times10^{-19}$ J.`, r`Zaryadli zarralar energiyasi ko'pincha **elektronvolt** da o'lchanadi. 1 eV — elektron yoki proton 1 voltdan o'tganda oladigan energiya: $1.60\times10^{-19}$ J.`),
      { ex: t('An electron starts from rest and crosses from 0 V to +500 V. How fast is it going?', "Elektron tinch holatdan boshlab, 0 V dan +500 V ga o'tdi. Uning tezligi qancha?"), s: [
        t(r`$\Delta K=-(-e)(500)=500$ eV $=8.0\times10^{-17}$ J. A negative charge gains energy going to *higher* potential.`, r`$\Delta K=-(-e)(500)=500$ eV $=8.0\times10^{-17}$ J. Manfiy zaryad *yuqoriroq* potensialga o'tayotganda energiya oladi.`), r`$v=\sqrt{\dfrac{2(8.0\times10^{-17})}{9.11\times10^{-31}}}=1.3\times10^7\ \mathrm{m/s}$`] },
      { trap: t(r`Don't use constant-acceleration equations near a point charge. The force changes with distance. Energy conservation handles it in one line.`, r`Nuqtaviy zaryad yaqinida o'zgarmas tezlanish formulalaridan foydalanmang. Kuch masofaga qarab o'zgaradi. Energiyaning saqlanishi masalani bir qatorda yechadi.`) },
    ],
    capacitor: [
      t(r`A **capacitor** stores charge on two conductors: $+Q$ on one, $-Q$ on the other. **Capacitance** is how much charge it holds per volt. It depends on the shape and the material between the plates, not on the battery.`, r`**Kondensator** (capacitor) ikki o'tkazgichda zaryad saqlaydi: birida $+Q$, ikkinchisida $-Q$. **Sig'im** (capacitance) har voltga qancha zaryad to'g'ri kelishini ko'rsatadi. U batareyaga emas, shaklga va plastinkalar orasidagi moddaga bog'liq.`),
      { fig: plates() },
      { f: [r`C=\frac{Q}{\Delta V}`, r`C=\frac{\kappa\varepsilon_0A}{d}`, r`E=\frac{Q}{\kappa\varepsilon_0A}`, r`U_C=\tfrac12Q\Delta V`], n: t('The middle two are for parallel plates, where the field between them is uniform. κ is the dielectric constant, 1 for air.', "O'rtadagi ikkitasi parallel plastinkalar uchun, ular orasida maydon bir jinsli. κ — dielektrik singdiruvchanlik, havo uchun 1.") },
      { lab: 'capacitor', reads: [0, 1, 2, 4], missions: ['pull', 'pull2', 'slab'], ahead: 0.01 },
      { trap: t(r`First ask what stays fixed. Battery connected: $\Delta V$ is fixed. Battery unplugged: $Q$ is fixed, because the charge has nowhere to go. Then use $U=\tfrac12C\Delta V^2$ or $U=\dfrac{Q^2}{2C}$, whichever has the fixed quantity in it.`, r`Avval nima o'zgarmasligini aniqlang. Batareya ulangan bo'lsa, $\Delta V$ o'zgarmas. Batareya uzilgan bo'lsa, $Q$ o'zgarmas, chunki zaryadning ketadigan joyi yo'q. Keyin $U=\tfrac12C\Delta V^2$ yoki $U=\dfrac{Q^2}{2C}$ dan o'zgarmas kattalik qatnashganini oling.`) },
    ],
  });

  FB.addLesson('electrostatics', t => {
    const b = B(t);
    return {
      blurb: t('Charges push and pull across empty space. Fields and potential are two maps of how.', "Zaryadlar bo'shliq orqali bir-birini itaradi va tortadi. Maydon va potensial buning ikki xil xaritasi."),
      sections: [
        { id: 'charge', t: t('Charge and Coulomb’s law', 'Zaryad va Kulon qonuni'), k: ['q1', 'q2'], b: b.charge },
        { id: 'field', t: t('Electric fields', 'Elektr maydon'), k: ['q3'], b: [...b.field, t(r`Inside a **conductor** at rest the field is zero. Any extra charge moves to the surface and spreads until nothing is pushed along it anymore, so just outside, the field is perpendicular to the surface.`, r`Muvozanatdagi **o'tkazgich** ichida maydon nol. Ortiqcha zaryad sirtga chiqadi va sirt bo'ylab hech narsa itarilmaydigan holatgacha tarqaladi, shuning uchun sirtga yaqin maydon unga perpendikulyar.`)] },
        { id: 'energy', t: t('Electric potential energy', 'Elektr potensial energiya'), k: ['q4'], b: b.energy },
        { id: 'potential', t: t('Electric potential', 'Elektr potensial'), k: ['q5'], b: b.potential },
        { id: 'moving', t: t('Charges on the move', 'Zaryadlar harakati'), k: ['q7'], b: b.moving },
        { id: 'capacitor', t: t('Capacitors', 'Kondensatorlar'), k: ['q6'], b: b.capacitor },
      ],
    };
  });

  FB.addLesson('gauss', t => {
    const b = B(t);
    return {
      blurb: t('From one charge to a continuous spread of it, and then a shortcut called Gauss’s law.', "Bitta zaryaddan uzluksiz taqsimlangan zaryadgacha, keyin esa Gauss qonuni degan qisqa yo'l."),
      sections: [
        { id: 'charge', t: t('Charge and Coulomb’s law', 'Zaryad va Kulon qonuni'), k: ['q1', 'q2'], b: b.charge },
        { id: 'field', t: t('Electric fields', 'Elektr maydon'), k: ['q3'], b: b.field },
        { id: 'dist', t: t('Fields of spread-out charge', 'Taqsimlangan zaryad maydoni'), k: ['e.dist'], b: [
          t(r`Cut the object into pieces small enough to count as points, write the field of one piece $dq$, and add them all up with an integral.`, r`Jismni nuqta deb hisoblash mumkin bo'lgan mayda bo'laklarga bo'ling, bitta $dq$ bo'lakning maydonini yozing va hammasini integral bilan qo'shing.`),
          { f: r`\vec E=\frac{1}{4\pi\varepsilon_0}\int\frac{dq}{r^2}\,\hat r`, n: t('For a line dq = λ dx or λR dθ, for a surface σ dA, for a volume ρ dV.', "Chiziq uchun dq = λ dx yoki λR dθ, sirt uchun σ dA, hajm uchun ρ dV.") },
          t('A plan that works every time: draw $dq$ at a *general* spot, use symmetry to see which components cancel, write everything in one variable, then integrate.', "Doim ishlaydigan reja: $dq$ ni *ixtiyoriy* joyda chizing, simmetriyadan qaysi proyeksiyalar yo'qolishini toping, hammasini bitta o'zgaruvchi orqali yozing va integrallang."),
          { ex: t(r`A rod of length $L$ carries charge $Q$ spread evenly. Find the field on its axis, a distance $d$ beyond its end.`, r`Uzunligi $L$ bo'lgan sterjenda $Q$ zaryad tekis taqsimlangan. O'qi bo'ylab uchidan $d$ masofadagi maydonni toping.`), g: lineFig(), s: [
            t(r`Let $x$ be the distance from the point to $dq$. Then $dq=\dfrac QL\,dx$, with $x$ from $d$ to $d+L$.`, r`$x$ — nuqtadan $dq$ gacha masofa bo'lsin. U holda $dq=\dfrac QL\,dx$, $x$ esa $d$ dan $d+L$ gacha.`),
            t('All pieces push the same way, so there are no components to worry about.', "Hamma bo'laklar bir tomonga itaradi, demak proyeksiyalar kerak emas."),
            r`$E=k\dfrac QL\displaystyle\int_d^{d+L}\frac{dx}{x^2}=k\dfrac QL\left(\dfrac1d-\dfrac1{d+L}\right)=\dfrac{kQ}{d(d+L)}$`,
            t(r`Check: far away, $d\gg L$, it becomes $kQ/d^2$, a point charge.`, r`Tekshiruv: uzoqda, $d\gg L$ bo'lganda $kQ/d^2$ chiqadi, ya'ni nuqtaviy zaryad.`)] },
          { ex: t(r`A ring of radius $R$ carries charge $Q$. Find the field on its axis, a distance $x$ from the center.`, r`Radiusi $R$ bo'lgan halqada $Q$ zaryad bor. O'qida, markazdan $x$ masofada maydonni toping.`), g: ringFig(), s: [
            t('Sideways parts from opposite pieces cancel. Only the part along the axis is left.', "Qarama-qarshi bo'laklarning yon qismlari yo'qoladi. Faqat o'q bo'ylab qismi qoladi."),
            r`$dE_x=\dfrac{k\,dq}{x^2+R^2}\cos\theta,\quad\cos\theta=\dfrac{x}{\sqrt{x^2+R^2}}$`,
            t(r`Nothing in it varies around the ring, so the integral is just $\int dq=Q$:`, r`Halqa bo'ylab hech narsa o'zgarmaydi, demak integral shunchaki $\int dq=Q$:`), r`$E=\dfrac{kQx}{(x^2+R^2)^{3/2}}$`] },
          { trap: t('A curved line of charge isn’t the same as a point charge at its center of mass. Integrate the vectors.', "Egri chiziqdagi zaryad massa markaziga qo'yilgan nuqtaviy zaryadga teng emas. Vektorlarni integrallang.") },
        ] },
        { id: 'flux', t: t('Electric flux', 'Elektr maydon oqimi'), k: ['e.flux'], b: [
          t(r`**Flux** counts how much field passes through a surface. Tilt the surface until it's edge-on, and nothing passes through.`, r`**Oqim** (flux) sirt orqali qancha maydon o'tishini ko'rsatadi. Sirtni maydonga parallel qilib bursangiz, undan hech narsa o'tmaydi.`),
          { f: [r`\Phi_E=\vec E\cdot\vec A=EA\cos\theta`, r`\Phi_E=\int\vec E\cdot d\vec A`], n: t('A is a vector perpendicular to the surface. For a closed surface it points outward.', "A — sirtga perpendikulyar vektor. Yopiq sirtda u tashqariga yo'nalgan.") },
          t(r`For a *closed* surface, lines going out count as positive and lines coming in as negative. If there's no charge inside, every line that enters also leaves, and the total is zero, however strong the field.`, r`*Yopiq* sirtda chiqayotgan chiziqlar musbat, kirayotganlari manfiy hisoblanadi. Ichida zaryad bo'lmasa, kirgan har bir chiziq chiqib ham ketadi va maydon qanchalik kuchli bo'lmasin, yig'indi nol bo'ladi.`),
          { trap: t(r`$\theta$ is the angle between $\vec E$ and the *normal* to the surface, not the surface itself.`, r`$\theta$ — $\vec E$ bilan sirtning o'zi orasidagi emas, sirtning *normali* orasidagi burchak.`) },
        ] },
        { id: 'gauss', t: t('Gauss’s law', 'Gauss qonuni'), k: ['e.gauss', 'e.flux'], b: [
          t(r`The total flux out of any closed surface depends only on the charge inside.`, r`Har qanday yopiq sirtdan chiqadigan umumiy oqim faqat ichidagi zaryadga bog'liq.`),
          { f: r`\oint\vec E\cdot d\vec A=\frac{q_{enc}}{\varepsilon_0}` },
          t(r`It's always true, but it only *gives* you $E$ when the charge is so symmetric that $E$ is the same everywhere on a well-chosen surface. Then $\oint\vec E\cdot d\vec A$ is just $E$ times an area. There are three such cases.`, r`U doim to'g'ri, lekin $E$ ni *topish* uchun zaryad shunchalik simmetrik bo'lishi kerakki, mos tanlangan sirtda $E$ hamma joyda bir xil bo'lsin. Shunda $\oint\vec E\cdot d\vec A$ shunchaki $E$ va yuza ko'paytmasi. Bunday holat uchta.`),
          { fig: surfaces(t) },
          { f: [r`E=\frac{Q}{4\pi\varepsilon_0r^2}`, r`E=\frac{\lambda}{2\pi\varepsilon_0r}`, r`E=\frac{\sigma}{2\varepsilon_0}`], n: t('Outside a ball, outside a long rod, and beside a large sheet. Be ready to derive each one.', "Shar tashqarisida, uzun sterjen tashqarisida va katta tekislik yonida. Har birini keltirib chiqara olishingiz kerak.") },
          { lab: 'gauss', graphs: [0], missions: ['inside', 'metal', 'sheet', 'grow'] },
          { ex: t(r`A solid insulating ball of radius $R$ has charge density $\rho=\rho_0\dfrac rR$. Find the field inside, at $r<R$.`, r`Radiusi $R$ bo'lgan yaxlit izolyator sharning zaryad zichligi $\rho=\rho_0\dfrac rR$. Ichida, $r<R$ da maydonni toping.`), s: [
            t(r`Use a sphere of radius $r$. The charge inside comes from thin shells of volume $4\pi r'^2dr'$:`, r`Radiusi $r$ bo'lgan sfera olamiz. Ichidagi zaryad hajmi $4\pi r'^2dr'$ bo'lgan yupqa qatlamlardan yig'iladi:`),
            r`$q_{enc}=\displaystyle\int_0^r\rho_0\frac{r'}{R}\,4\pi r'^2\,dr'=\frac{\pi\rho_0r^4}{R}$`, r`$E(4\pi r^2)=\dfrac{\pi\rho_0r^4}{\varepsilon_0R}\;\Rightarrow\;E=\dfrac{\rho_0r^2}{4\varepsilon_0R}$`] },
          { trap: t(r`Zero flux doesn't mean zero field, and charges *outside* the surface do contribute to $\vec E$ on it. They just don't change the total flux.`, r`Oqim nol bo'lishi maydon nol degani emas. Sirt *tashqarisidagi* zaryadlar ham undagi $\vec E$ ga hissa qo'shadi, faqat umumiy oqimni o'zgartirmaydi.`) },
        ] },
      ],
    };
  });

  FB.addLesson('potential', t => {
    const b = B(t);
    return {
      blurb: t('Trade vectors for numbers. Potential makes hard field problems easy.', "Vektorlar o'rniga sonlar. Potensial qiyin maydon masalalarini osonlashtiradi."),
      sections: [
        { id: 'energy', t: t('Electric potential energy', 'Elektr potensial energiya'), k: ['q4'], b: b.energy },
        { id: 'potential', t: t('Electric potential', 'Elektr potensial'), k: ['q5'], b: b.potential },
        { id: 'calculus', t: t('Between field and potential', 'Maydon va potensial orasida'), k: ['q5'], b: [
          t(r`Field and potential carry the same information. To get potential, integrate the field. To get the field, differentiate the potential.`, r`Maydon va potensial bir xil ma'lumotni beradi. Potensialni topish uchun maydonni integrallang. Maydonni topish uchun potensialdan hosila oling.`),
          { f: [r`\Delta V=-\int_a^b\vec E\cdot d\vec r`, r`E_x=-\frac{dV}{dx}`, r`V=\frac{1}{4\pi\varepsilon_0}\int\frac{dq}{r}`] },
          { ex: t(r`Find the potential on the axis of a ring (charge $Q$, radius $R$), and use it to get the field.`, r`Halqaning (zaryadi $Q$, radiusi $R$) o'qidagi potensialni toping va undan maydonni hosil qiling.`), g: ringFig(), s: [
            t(r`Every piece of the ring is the same distance away: $V=\dfrac{kQ}{\sqrt{x^2+R^2}}$. No components needed.`, r`Halqaning hamma bo'laklari bir xil masofada: $V=\dfrac{kQ}{\sqrt{x^2+R^2}}$. Proyeksiyalar kerak emas.`),
            r`$E_x=-\dfrac{dV}{dx}=\dfrac{kQx}{(x^2+R^2)^{3/2}}$`, t('The same answer as adding up field vectors, with half the work.', "Maydon vektorlarini qo'shgandagi javobning o'zi, mehnati esa ikki marta kam.")] },
          { ex: t(r`A metal ball of radius $R$ carries charge $Q$. Find the potential everywhere, taking $V=0$ at infinity.`, r`Radiusi $R$ bo'lgan metall sharda $Q$ zaryad bor. Cheksizlikda $V=0$ deb, hamma joyda potensialni toping.`), s: [
            t(r`Outside: $V(r)=-\displaystyle\int_\infty^r\frac{kQ}{r'^2}dr'=\frac{kQ}{r}$.`, r`Tashqarida: $V(r)=-\displaystyle\int_\infty^r\frac{kQ}{r'^2}dr'=\frac{kQ}{r}$.`), t(r`Inside, $E=0$, so $V$ stops changing. It stays at its surface value, $\dfrac{kQ}{R}$, all the way to the center.`, r`Ichkarida $E=0$, demak $V$ boshqa o'zgarmaydi. U markazgacha sirtdagi qiymatida, $\dfrac{kQ}{R}$ da qoladi.`)] },
          { trap: t(r`$E=0$ means $V$ is *constant*, not zero. And $V=0$ at one point says nothing about $E$ there: what counts is how fast $V$ is changing.`, r`$E=0$ bo'lsa, $V$ nol emas, *o'zgarmas*. Bitta nuqtada $V=0$ bo'lishi esa u yerdagi $E$ haqida hech narsa demaydi: muhimi $V$ qanchalik tez o'zgarishi.`) },
        ] },
        { id: 'moving', t: t('Charges on the move', 'Zaryadlar harakati'), k: ['q7', 'q4'], b: b.moving },
      ],
    };
  });

  FB.addLesson('conductors', t => {
    const b = B(t);
    return {
      blurb: t('What free charge does inside metal, and how to store it.', "Metall ichida erkin zaryad nima qiladi va uni qanday saqlash mumkin."),
      sections: [
        { id: 'conductors', t: t('Conductors in equilibrium', "Muvozanatdagi o'tkazgichlar"), k: ['e.cond'], b: [
          t(r`Charge in a conductor is free to move, so it moves until nothing pushes it anymore. Everything else follows from that:

- The field inside the metal is zero.
- Any extra charge sits on the surface.
- Just outside, the field is perpendicular to the surface, with size $\sigma/\varepsilon_0$.
- The whole conductor is at one potential.
- Charge crowds onto the sharper parts, where the field outside is strongest.`, r`O'tkazgichda zaryad erkin harakatlanadi, demak uni hech narsa itarmay qolguncha siljiydi. Qolgan hammasi shundan kelib chiqadi:

- Metall ichida maydon nol.
- Ortiqcha zaryad sirtda joylashadi.
- Sirtga yaqin maydon unga perpendikulyar, moduli $\sigma/\varepsilon_0$.
- Butun o'tkazgich bir xil potensialda.
- Zaryad o'tkir joylarda ko'proq to'planadi, u yerda tashqi maydon eng kuchli.`),
          { lab: 'gauss', p: { kind: 'shell' }, controls: ['r'], graphs: [0], missions: ['metal'] },
          { ex: t(r`A charge $+q$ sits at the center of a thick, neutral metal shell. What charges appear on its inner and outer surfaces?`, r`Qalin neytral metall qobiq markazida $+q$ zaryad turibdi. Qobiqning ichki va tashqi sirtlarida qanday zaryadlar paydo bo'ladi?`), g: shell(), s: [
            t(r`Draw a Gaussian sphere inside the metal. There $E=0$, so it encloses zero charge. The inner surface must carry $-q$.`, r`Metall ichida Gauss sferasini chizing. U yerda $E=0$, demak ichidagi umumiy zaryad nol. Ichki sirtda $-q$ bo'lishi shart.`), t(r`The shell as a whole is neutral, so the outer surface has $+q$.`, r`Qobiq butunligicha neytral, demak tashqi sirtda $+q$.`), t('From outside, you see the field of $+q$ at the center, as if the shell weren’t there. Ground the shell and that outer field disappears.', "Tashqaridan qaraganda markazdagi $+q$ ning maydoni ko'rinadi, go'yo qobiq yo'qdek. Qobiqni yerga ulasangiz, tashqi maydon yo'qoladi.")] },
          { trap: t('A hollow conductor shields its inside from fields outside. It doesn’t shield the outside from a charge inside, unless it’s grounded.', "Ichi bo'sh o'tkazgich ichini tashqi maydondan himoya qiladi. Lekin yerga ulanmagan bo'lsa, tashqarini ichidagi zaryaddan himoya qilmaydi.") },
        ] },
        { id: 'sharing', t: t('Sharing charge', "Zaryadning qayta taqsimlanishi"), k: ['e.redis'], b: [
          t(r`Connect two conductors and charge flows until both are at the same *potential*. For balls far apart, $V=kQ/R$, so the larger ball ends up with more charge.`, r`Ikki o'tkazgichni ulasangiz, ularning *potensiallari* tenglashguncha zaryad oqadi. Bir-biridan uzoqdagi sharlar uchun $V=kQ/R$, demak kattaroq sharda ko'proq zaryad qoladi.`),
          { lab: 'charging', p: { kind: 'two' }, controls: ['R2', 'wire'], missions: ['share'] },
          { f: r`\frac{Q_1}{R_1}=\frac{Q_2}{R_2}\qquad\frac{E_1}{E_2}=\frac{R_2}{R_1}`, n: t('The smaller ball has less charge but the stronger field at its surface. That’s why sparks jump from sharp points.', "Kichik sharda zaryad kamroq, lekin sirtidagi maydon kuchliroq. Shuning uchun uchqun o'tkir uchlardan chiqadi.") },
          t(r`The Earth is a conductor so large that taking or giving charge doesn't change its potential. **Grounding** something sets it to $V=0$. It doesn't necessarily remove all its charge.`, r`Yer shu qadar katta o'tkazgichki, zaryad olish yoki berish uning potensialini o'zgartirmaydi. Jismni **yerga ulash** (grounding) uning potensialini $V=0$ qiladi. Bu uning butun zaryadi yo'qoladi degani emas.`),
          { trap: t('What becomes equal is the potential, not the charge. Equal charges only happen when the two conductors are identical.', "Zaryadlar emas, potensiallar tenglashadi. Zaryadlar faqat o'tkazgichlar bir xil bo'lganda teng bo'ladi.") },
        ] },
        { id: 'capacitor', t: t('Capacitors', 'Kondensatorlar'), k: ['q6'], b: [...b.capacitor.slice(0, -1),
          { ex: t(r`Derive the capacitance per length of a coaxial cable: an inner wire of radius $a$ inside a thin metal tube of radius $b$.`, r`Koaksial kabelning uzunlik birligidagi sig'imini keltirib chiqaring: radiusi $a$ bo'lgan ichki sim radiusi $b$ bo'lgan yupqa metall trubka ichida.`), s: [
            t(r`Put $\pm\lambda$ on each meter. Gauss's law between them: $E=\dfrac{\lambda}{2\pi\varepsilon_0r}$.`, r`Har metriga $\pm\lambda$ zaryad beramiz. Orasida Gauss qonunidan: $E=\dfrac{\lambda}{2\pi\varepsilon_0r}$.`), r`$|\Delta V|=\displaystyle\int_a^b\frac{\lambda}{2\pi\varepsilon_0r}dr=\frac{\lambda}{2\pi\varepsilon_0}\ln\frac ba$`, r`$\dfrac CL=\dfrac{\lambda}{|\Delta V|}=\dfrac{2\pi\varepsilon_0}{\ln(b/a)}$`,
            t('The same three steps work for any shape: field from Gauss, voltage from an integral, then divide.', "Har qanday shakl uchun shu uch qadam ishlaydi: Gauss qonunidan maydon, integraldan kuchlanish, keyin bo'lish.")] }, b.capacitor[b.capacitor.length - 1]] },
        { id: 'dielectric', t: t('Dielectrics', 'Dielektriklar'), k: ['e.diel', 'q6'], b: [
          t(r`Slide an insulator between the plates and its molecules line up with the field. Their own field points the other way and weakens the total by a factor of $\kappa$, the **dielectric constant**.`, r`Plastinkalar orasiga izolyator kiriting: uning molekulalari maydon bo'ylab tizilib oladi. Ularning o'z maydoni teskari yo'nalgan va umumiy maydonni **dielektrik singdiruvchanlik** $\kappa$ (dielectric constant) marta susaytiradi.`),
          { f: [r`\kappa=\frac{\varepsilon}{\varepsilon_0}`, r`C=\kappa C_0`, r`E=\frac{E_0}{\kappa}`], n: t('The last one holds when the charge is fixed, that is, with the battery unplugged.', "Oxirgisi zaryad o'zgarmaganda, ya'ni batareya uzilganda to'g'ri.") },
          { lab: 'capacitor', p: { batt: 0 }, reads: [0, 1, 2, 4], missions: ['big'], ahead: 0.01, note: t('Slide the slab in and out, once with the battery connected and once without.', "Plastinani ichkariga va tashqariga suring: bir marta batareya ulangan, bir marta uzilgan holda.") },
          { ex: t(r`A capacitor $C_0$ is charged to $V_0$ and unplugged. A slab with constant $\kappa$ fills the gap. What happens to the energy, and where does it go?`, r`$C_0$ kondensator $V_0$ gacha zaryadlanib, batareyadan uzildi. Orasi singdiruvchanligi $\kappa$ bo'lgan plastina bilan to'ldirildi. Energiya qanday o'zgaradi va qayerga ketadi?`), s: [
            t(r`$Q=C_0V_0$ stays fixed, and $C$ becomes $\kappa C_0$.`, r`$Q=C_0V_0$ o'zgarmaydi, $C$ esa $\kappa C_0$ bo'ladi.`), r`$U=\dfrac{Q^2}{2\kappa C_0}=\dfrac{U_0}{\kappa}$`, t('It’s smaller. The plates pull the slab in and do work on it.', "U kamayadi. Plastinkalar plastinani ichkariga tortadi va unga nisbatan ish bajaradi.")] },
        ] },
      ],
    };
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

(function (root) {
  'use strict';
  const FB = root.FB, r = String.raw, F = FB.fixed, fig = FB.fig, { tx, ln, re, ar, ci, svg, dim, marks, charge, pa } = fig;
  const dot = (x, y, R = 9) => ci(x, y, R) + ci(x, y, 2.5, { f: 'var(--ink)' }), cross = (x, y, R = 9) => ci(x, y, R) + ln(x - R * 0.7, y - R * 0.7, x + R * 0.7, y + R * 0.7) + ln(x - R * 0.7, y + R * 0.7, x + R * 0.7, y - R * 0.7);
  const hand = () => svg(320, 190, marks(20, 20, 280, 150, false, 44) + charge(120, 110, 1, 12) + ar(120, 110, 220, 110, { c: 'v', l: '$\\vec v$', at: [16, 0] }) + ar(120, 110, 120, 34, { c: 'f', l: '$\\vec F_B$', at: [22, 0] }), 'A positive charge moving right in a field into the page is pushed up');
  const pairWires = () => svg(340, 150, dot(90, 75, 14) + dot(250, 75, 14) + ar(106, 75, 152, 75, { c: 'f', l: '$F$', at: [0, -18] }) + ar(234, 75, 188, 75, { c: 'f', l: '$F$', at: [0, -18] }) + tx(90, 112, '$I_1$') + tx(250, 112, '$I_2$') + dim(90, 136, 250, 136, '$d$') + ar(250, 60, 250, 14, { c: 'p', l: '$B_1$', at: [22, 6] }), 'Two parallel wires with currents out of the page attract');
  const sol = () => svg(420, 190, Array.from({ length: 9 }, (_, i) => dot(50 + i * 40, 50) + cross(50 + i * 40, 140)).join('') + re(130, 28 - 14, 160, 82, { d: true, f: 'none' }) + ar(150, 96 + 16, 270, 96 + 16, { c: 'p', l: '$B$', at: [18, 0] }) + tx(210, 80, '$ℓ$'), 'Cross-section of a solenoid with an Amperian rectangle');
  const arcFig = () => svg(240, 170, `<path d="M40 130A80 80 0 0 1 200 130" class="ln"/><path d="M10 130H40M200 130H230" class="ln"/>` + ci(120, 130, 4, { f: 'var(--ink)' }) + ln(120, 130, 177, 73, { k: 'thin', d: true }) + tx(160, 112, '$R$') + ar(62, 74, 76, 62, { c: 'v', w: 2.5 }) + tx(52, 52, '$I$') + tx(120, 152, 'P', { size: 15 }), 'A half circle of wire with straight ends');
  const nearWire = () => svg(320, 190, ln(40, 10, 40, 180, { w: 3 }) + ar(40, 120, 40, 60, { c: 'v', l: '$I$', at: [-20, 10] }) + re(110, 40, 150, 100, { f: 'none' }) + re(170, 40, 14, 100, { f: 'var(--wash2)', k: 'none' }) + dim(40, 160, 110, 160, '$a$') + dim(110, 160, 260, 160, '$b$') + dim(282, 40, 282, 140, '$ℓ$') + tx(177, 26, '$dr$'), 'A rectangular loop beside a long wire');
  const rails = () => svg(380, 180, marks(40, 40, 300, 100, false, 50) + ln(30, 34, 350, 34) + ln(30, 146, 350, 146) + ln(30, 34, 30, 146) + re(22, 70, 16, 40, { f: 'var(--paper)' }) + tx(10, 90, '$R$', { a: 'end' }) + ln(210, 24, 210, 156, { w: 6 }) + ar(210, 90, 280, 90, { c: 'v', l: '$v$', at: [16, 0] }) + ar(210, 120, 160, 120, { c: 'f', l: '$F_B$', at: [-20, 0] }) + dim(362, 34, 362, 146, '$ℓ$'), 'A rod sliding on rails in a field into the page');

  // ---------- pieces used by both courses ----------
  const B = t => ({
    fields: [
      t(r`A magnet has two ends, north and south. Unlike poles attract, like poles repel. Cut a magnet in half and you get two smaller magnets, never a lone pole. So magnetic field lines have no start or end: they always form **closed loops**, running from north to south outside the magnet and back through the inside.`, r`Magnitning ikki uchi bor: shimoliy (N) va janubiy (S) qutb. Har xil qutblar tortishadi, bir xillari itarishadi. Magnitni ikkiga bo'lsangiz, yolg'iz qutb emas, ikkita kichikroq magnit chiqadi. Demak, magnit maydon chiziqlarining boshi ham, oxiri ham yo'q: ular doim **yopiq halqa** hosil qiladi. Magnit tashqarisida shimoldan janubga, ichida esa orqaga yo'nalgan.`),
      t(r`Every magnetic field comes from moving charge: a current in a wire, or tiny loops of current inside atoms. A compass needle is a small magnet that lines up with the field. We draw a field coming out of the page as dots and one going in as crosses, like the tip and the tail of an arrow.`, r`Har qanday magnit maydon harakatlanayotgan zaryaddan hosil bo'ladi: simdagi tokdan yoki atomlar ichidagi mayda tok halqalaridan. Kompas strelkasi — maydon bo'ylab buriladigan kichik magnit. Sahifadan chiqayotgan maydonni nuqtalar bilan, kirayotganini xochlar bilan chizamiz, xuddi o'qning uchi va dumi kabi.`),
      { f: r`\vec B\ \text{in teslas: }1\ \mathrm T=1\ \mathrm{N/(A\cdot m)}`.replace('in teslas: ', t('in teslas: ', 'birligi tesla: ')) },
      t(r`Materials respond in three ways. **Ferromagnetic** ones, like iron, can be magnetized strongly and stay that way. **Paramagnetic** ones are weakly attracted to a magnet. **Diamagnetic** ones are weakly repelled. **Permeability** $\mu$ says how strongly a material responds, and $\mu_0$ is its value for empty space.`, r`Moddalar uch xil javob beradi. **Ferromagnitlar** (temir kabi) kuchli magnitlanadi va shunday qolishi mumkin. **Paramagnitlar** magnitga kuchsiz tortiladi. **Diamagnitlar** kuchsiz itariladi. **Magnit singdiruvchanlik** (permeability) $\mu$ modda qanchalik kuchli javob berishini ko'rsatadi, $\mu_0$ esa uning bo'shliqdagi qiymati.`),
      { lab: 'wires', p: { I1: 8, I2: 0 }, layers: ['L', 'N'], show: { N: true }, controls: ['I1'], reads: [0], missions: ['half'] },
      { trap: t('A magnet doesn’t push on a charge that’s sitting still, and an electric charge at rest makes no magnetic field.', "Magnit tinch turgan zaryadga ta'sir qilmaydi, tinch turgan elektr zaryad esa magnit maydon hosil qilmaydi.") },
    ],
    charges: em => [
      t(r`A magnetic field pushes on a charge only while it's moving, and always **sideways**: perpendicular to both the velocity and the field.`, r`Magnit maydon zaryadga faqat u harakatlanayotganda ta'sir qiladi va doim **yon tomonga** itaradi: kuch tezlikka ham, maydonga ham perpendikulyar.`),
      { f: em ? r`\vec F_B=q(\vec v\times\vec B)\qquad|\vec F_B|=|q|vB\sin\theta` : r`|\vec F_B|=|q|vB\sin\theta`, n: t('θ is the angle between v and B. Moving along the field, the charge feels nothing.', "θ — v va B orasidagi burchak. Maydon bo'ylab harakatlangan zaryadga kuch ta'sir qilmaydi.") },
      t(r`**Right-hand rule**: point your fingers along $\vec v$, bend them toward $\vec B$, and your thumb gives the force on a *positive* charge. For a negative charge, flip it.`, r`**O'ng qo'l qoidasi** (right-hand rule): barmoqlaringizni $\vec v$ bo'ylab yo'naltiring, $\vec B$ tomonga buking. Bosh barmoq *musbat* zaryadga ta'sir qiluvchi kuchni ko'rsatadi. Manfiy zaryad uchun teskarisini oling.`),
      { fig: hand() },
      t(r`A force that's always perpendicular to the velocity can't change the speed. It only turns the path, into a circle: $qvB=\dfrac{mv^2}{r}$.`, r`Tezlikka doim perpendikulyar bo'lgan kuch tezlik modulini o'zgartira olmaydi. U faqat yo'lni buradi va aylana hosil bo'ladi: $qvB=\dfrac{mv^2}{r}$.`),
      { f: r`r=\frac{mv}{|q|B}\qquad T=\frac{2\pi m}{|q|B}`, n: t('Not on the sheet. Both come straight from the line above. The period doesn’t depend on the speed.', "Varaqda yo'q. Ikkalasi ham yuqoridagi tenglikdan chiqadi. Davr tezlikka bog'liq emas.") },
      { lab: 'particle', reads: [0], graphs: [], missions: ['speed', 'period', 'alpha', 'select'], ahead: 5 },
      { ex: t(r`An electric field $\vec E$ points down and a magnetic field $\vec B$ is perpendicular to it. Which particles go straight through?`, r`Elektr maydon $\vec E$ pastga yo'nalgan, magnit maydon $\vec B$ unga perpendikulyar. Qaysi zarralar to'g'ri o'tib ketadi?`), s: [
        t(r`The two forces have to cancel: $qE=qvB$.`, r`Ikki kuch bir-birini yo'qotishi kerak: $qE=qvB$.`), t(r`$v=\dfrac EB$, whatever the charge or mass. This is a **velocity selector**.`, r`$v=\dfrac EB$, zaryad va massadan qat'i nazar. Bu **tezlik selektori** (velocity selector).`)] },
      { trap: t('The magnetic force never does work. If a charge speeds up, look for an electric field.', "Magnit kuch hech qachon ish bajarmaydi. Zaryad tezlashsa, elektr maydonni qidiring.") },
    ],
    wires: [
      t(r`A current makes a magnetic field that circles around the wire. Point your right thumb along the current and your fingers curl the way the field goes.`, r`Tok sim atrofida aylanuvchi magnit maydon hosil qiladi. O'ng qo'l bosh barmog'ini tok bo'ylab yo'naltiring: bukilgan barmoqlar maydon yo'nalishini ko'rsatadi.`),
      { f: [r`B=\frac{\mu_0}{2\pi}\frac Ir`, r`F_B=I\ell B\sin\theta`], n: t('The first is the field around a long straight wire. The second is the force on a wire that sits in someone else’s field.', "Birinchisi — uzun to'g'ri sim atrofidagi maydon. Ikkinchisi — boshqa manba maydonidagi simga ta'sir qiluvchi kuch.") },
      t(r`Two parallel wires each sit in the other's field. Currents in the same direction attract, opposite currents repel.`, r`Ikki parallel simning har biri ikkinchisining maydonida turadi. Bir tomonga oqqan toklar tortishadi, qarama-qarshi toklar itarishadi.`),
      { fig: pairWires() },
      { lab: 'wires', p: { I1: 8, I2: 6 }, layers: ['L', 'F'], show: { F: true }, controls: ['I1', 'I2'], reads: [0, 2], missions: ['attract', 'null'] },
      { ex: t(r`Two long wires a distance $d$ apart carry currents $I_1$ and $I_2$. What is the force on a length $\ell$ of either one?`, r`Orasi $d$ bo'lgan ikki uzun simdan $I_1$ va $I_2$ tok o'tmoqda. Ulardan birining $\ell$ uzunligiga qanday kuch ta'sir qiladi?`), s: [
        t(r`Wire 1 makes a field $B_1=\dfrac{\mu_0I_1}{2\pi d}$ at wire 2.`, r`1-sim 2-sim turgan joyda $B_1=\dfrac{\mu_0I_1}{2\pi d}$ maydon hosil qiladi.`), r`$F=I_2\ell B_1=\dfrac{\mu_0I_1I_2\ell}{2\pi d}$`, t('Swap 1 and 2 and nothing changes: Newton’s third law.', "1 va 2 ni almashtirsangiz, hech narsa o'zgarmaydi: Nyutonning uchinchi qonuni.")] },
      { trap: t(r`A wire's own field puts no force on that same wire. In $F=I\ell B$, $B$ always comes from something else.`, r`Simning o'z maydoni shu simning o'ziga kuch bilan ta'sir qilmaydi. $F=I\ell B$ dagi $B$ doim boshqa manbadan keladi.`) },
    ],
    lenz: t(r`**Lenz's law** gives the direction. The induced current makes its own magnetic field, and that field fights the *change* in flux. Ask three questions:

1. Which way does the outside field point through the loop?
2. Is its flux growing or shrinking?
3. If growing, the induced field points the other way. If shrinking, it points the same way. Then curl your right hand to get the current.`, r`Yo'nalishni **Lens qonuni** (Lenz's law) beradi. Induksion tok o'z magnit maydonini hosil qiladi va bu maydon oqimning *o'zgarishiga* qarshilik qiladi. Uch savol bering:

1. Tashqi maydon halqa orqali qaysi tomonga yo'nalgan?
2. Oqim ortyaptimi yoki kamayaptimi?
3. Ortayotgan bo'lsa, induksion maydon teskari yo'nalgan. Kamayotgan bo'lsa, xuddi shu tomonga. Keyin o'ng qo'l qoidasi bilan tok yo'nalishini toping.`),
  });

  FB.addLesson('magnetism', t => {
    const b = B(t);
    return {
      blurb: t('Moving charges make magnetic fields, and changing magnetic fields make charges move.', "Harakatlanuvchi zaryadlar magnit maydon hosil qiladi, o'zgaruvchi magnit maydon esa zaryadlarni harakatga keltiradi."),
      sections: [
        { id: 'fields', t: t('Magnets and magnetic fields', 'Magnitlar va magnit maydon'), k: ['b1'], b: b.fields },
        { id: 'charges', t: t('Forces on moving charges', "Harakatlanuvchi zaryadga ta'sir qiluvchi kuch"), k: ['b2'], b: b.charges(false) },
        { id: 'wires', t: t('Currents and fields', 'Toklar va maydonlar'), k: ['b3'], b: b.wires },
        { id: 'induction', t: t('Electromagnetic induction', 'Elektromagnit induksiya'), k: ['b4'], b: [
          t(r`**Magnetic flux** counts the field passing through a loop. When the flux *changes*, an emf appears around the loop, as if a battery had been put in it.`, r`**Magnit oqimi** (magnetic flux) halqa orqali o'tayotgan maydonni ko'rsatadi. Oqim *o'zgarganda* halqada EYuK paydo bo'ladi, go'yo unga batareya ulangandek.`),
          { f: [r`\Phi_B=|\vec B||\vec A|\cos\theta`, r`|\varepsilon|=\left|\frac{\Delta\Phi_B}{\Delta t}\right|`, r`\varepsilon=B\ell v`], n: t('Faraday’s law. With N turns, multiply by N. The last one is for a rod of length ℓ moving at right angles to the field.', "Faradey qonuni. N ta o'ram bo'lsa, N ga ko'paytiring. Oxirgisi maydonga tik harakatlanayotgan ℓ uzunlikdagi sterjen uchun.") },
          t(r`The flux can change in three ways: the field gets stronger or weaker, the area in the field changes, or the loop turns.`, r`Oqim uch yo'l bilan o'zgarishi mumkin: maydon kuchayadi yoki susayadi, maydondagi yuza o'zgaradi yoki halqa buriladi.`),
          { lab: 'loop', graphs: [0, 1], reads: [], missions: ['mid', 'power', 'hand', 'ccw'] },
          b.lenz,
          { ex: t('A square loop 10 cm on a side has 50 turns and a resistance of 2.0 Ω. The field through it grows from 0.10 T to 0.50 T in 0.20 s. What current flows?', "Tomoni 10 cm, 50 o'ramli, qarshiligi 2.0 Ω bo'lgan kvadrat halqa orqali maydon 0.20 s ichida 0.10 T dan 0.50 T gacha ortdi. Qanday tok hosil bo'ladi?"), s: [
            r`$\Delta\Phi_B=(0.50-0.10)(0.10)^2=4.0\times10^{-3}\ \mathrm{Wb}$`, r`$\varepsilon=50\cdot\dfrac{4.0\times10^{-3}}{0.20}=1.0\ \mathrm V$`, r`$I=\dfrac{1.0}{2.0}=0.50\ \mathrm A$`] },
          { trap: t('A large flux doesn’t mean a large emf. Only its *rate of change* matters. A loop sitting still in a strong, steady field has no emf at all.', "Oqim katta bo'lsa, EYuK ham katta degani emas. Faqat uning *o'zgarish tezligi* muhim. Kuchli, lekin o'zgarmas maydonda tinch turgan halqada EYuK umuman bo'lmaydi.") },
        ] },
      ],
    };
  });

  FB.addLesson('bfields', t => {
    const b = B(t);
    return {
      blurb: t('Where magnetic fields come from, what they push on, and Ampère’s shortcut.', "Magnit maydon qayerdan paydo bo'ladi, nimaga ta'sir qiladi va Amperning qisqa yo'li."),
      sections: [
        { id: 'fields', t: t('Magnets and magnetic fields', 'Magnitlar va magnit maydon'), k: ['b1'], b: b.fields },
        { id: 'charges', t: t('Forces on moving charges', "Harakatlanuvchi zaryadga ta'sir qiluvchi kuch"), k: ['b2'], b: b.charges(true) },
        { id: 'wires', t: t('Currents and the Biot–Savart law', 'Toklar va Bio–Savar qonuni'), k: ['b3'], b: [...b.wires.slice(0, -1),
          { f: r`\vec F_B=\int I\,(d\vec\ell\times\vec B)`, n: t('In a uniform field, any bent wire feels the same force as a straight one between its ends, and a closed loop feels none.', "Bir jinsli maydonda egilgan simga uchlari orasidagi to'g'ri simga ta'sir qiladigan kuchning o'zi ta'sir qiladi, yopiq halqaga esa umumiy kuch ta'sir qilmaydi.") },
          t(r`The **Biot–Savart law** builds a field out of short pieces of current, the way Coulomb's law builds an electric field out of bits of charge.`, r`**Bio–Savar qonuni** (Biot–Savart law) maydonni tokning kichik bo'laklaridan yig'adi, xuddi Kulon qonuni elektr maydonni zaryad bo'laklaridan yig'gani kabi.`),
          { f: r`d\vec B=\frac{\mu_0}{4\pi}\frac{I(d\vec\ell\times\hat r)}{r^2}` },
          { ex: t(r`A wire bends into a half circle of radius $R$ with straight ends that point at the center P. Find the field at P.`, r`Sim radiusi $R$ bo'lgan yarim aylana shaklida bukilgan, to'g'ri uchlari markaz P ga yo'nalgan. P dagi maydonni toping.`), g: arcFig(), s: [
            t(r`On the straight parts $d\vec\ell$ is parallel to $\hat r$, so they add nothing.`, r`To'g'ri qismlarda $d\vec\ell$ $\hat r$ ga parallel, demak ular hech narsa qo'shmaydi.`), t(r`On the arc $d\vec\ell\perp\hat r$ and $r=R$ everywhere: $dB=\dfrac{\mu_0I}{4\pi R^2}\,d\ell$.`, r`Yoyda $d\vec\ell\perp\hat r$ va hamma joyda $r=R$: $dB=\dfrac{\mu_0I}{4\pi R^2}\,d\ell$.`), r`$B=\dfrac{\mu_0I}{4\pi R^2}(\pi R)=\dfrac{\mu_0I}{4R}$`, t(r`A full circle gives twice that, $\dfrac{\mu_0I}{2R}$.`, r`To'liq aylana bundan ikki marta ko'p beradi: $\dfrac{\mu_0I}{2R}$.`)] },
          { ex: t(r`Find the field on the axis of a loop of radius $R$, a distance $x$ from its center.`, r`Radiusi $R$ bo'lgan halqa o'qida, markazidan $x$ masofada maydonni toping.`), s: [
            t(r`Each piece is $\sqrt{x^2+R^2}$ away and perpendicular to $\hat r$. The parts of $d\vec B$ perpendicular to the axis cancel around the loop.`, r`Har bir bo'lak $\sqrt{x^2+R^2}$ masofada va $\hat r$ ga perpendikulyar. $d\vec B$ ning o'qqa perpendikulyar qismlari halqa bo'ylab yo'qoladi.`), r`$B=\dfrac{\mu_0I}{4\pi(x^2+R^2)}\cdot\dfrac{R}{\sqrt{x^2+R^2}}\cdot2\pi R=\dfrac{\mu_0IR^2}{2(x^2+R^2)^{3/2}}$`] },
          b.wires[b.wires.length - 1]] },
        { id: 'ampere', t: t('Ampère’s law', 'Amper qonuni'), k: ['e.amp'], b: [
          t(r`Walk around any closed path and add up the part of $\vec B$ along it. The total depends only on the current passing through the path.`, r`Istalgan yopiq yo'l bo'ylab yurib, $\vec B$ ning yo'l bo'ylab qismini qo'shing. Yig'indi faqat yo'l ichidan o'tgan tokka bog'liq.`),
          { f: r`\oint\vec B\cdot d\vec\ell=\mu_0I_{enc}` },
          { lab: 'wires', p: { I1: 8, I2: 6 }, layers: ['L', 'A'], show: { A: true }, controls: ['a', 'I1', 'I2'], reads: [3, 4], graphs: [0], missions: ['amp'], note: t('Drag the loop. The field on it changes, but the sum depends only on what’s inside.', "Halqani suring. Undagi maydon o'zgaradi, yig'indi esa faqat ichidagi tokka bog'liq.") },
          { ex: t(r`Current $I$ is spread evenly over a long wire of radius $R$. Find the field inside, at $r<R$.`, r`$I$ tok radiusi $R$ bo'lgan uzun simning kesimi bo'ylab tekis taqsimlangan. Ichida, $r<R$ da maydonni toping.`), s: [
            t(r`A circle of radius $r$ encloses the fraction $\dfrac{r^2}{R^2}$ of the current.`, r`Radiusi $r$ bo'lgan aylana tokning $\dfrac{r^2}{R^2}$ qismini o'z ichiga oladi.`), r`$B(2\pi r)=\mu_0I\dfrac{r^2}{R^2}\;\Rightarrow\;B=\dfrac{\mu_0Ir}{2\pi R^2}$`, t(r`It grows in proportion to $r$ up to the surface, then falls as $1/r$ outside.`, r`U sirtgacha $r$ ga proporsional ortadi, tashqarida esa $1/r$ bo'yicha kamayadi.`)] },
          { ex: t(r`Derive the field inside a long solenoid with $n$ turns per meter.`, r`Har metrida $n$ ta o'rami bor uzun solenoid ichidagi maydonni keltirib chiqaring.`), g: sol(), s: [
            t(r`Take a rectangle with one side of length $\ell$ inside and the other outside. Outside $B\approx0$, and the short sides are perpendicular to $\vec B$.`, r`Bir tomoni ($\ell$ uzunlikda) ichida, ikkinchisi tashqarida bo'lgan to'g'ri to'rtburchak olamiz. Tashqarida $B\approx0$, qisqa tomonlar esa $\vec B$ ga perpendikulyar.`), r`$B\ell=\mu_0(n\ell)I\;\Rightarrow\;B_{sol}=\mu_0nI$`] },
          { trap: t(r`If the sum is zero, $B$ isn't necessarily zero on the path. And if $B$ isn't the same all along the path, you can't pull it out of the integral.`, r`Yig'indi nol bo'lsa, yo'lda $B$ ham nol degani emas. $B$ yo'l bo'ylab bir xil bo'lmasa, uni integral tashqarisiga chiqarib bo'lmaydi.`) },
        ] },
      ],
    };
  });

  FB.addLesson('induction', t => {
    const b = B(t);
    return {
      blurb: t('A changing magnetic flux makes an emf. Generators, brakes, and inductors all run on that one fact.', "O'zgaruvchi magnit oqimi EYuK hosil qiladi. Generatorlar, magnit tormozlar va induktiv g'altaklar shu bitta faktga asoslangan."),
      sections: [
        { id: 'flux', t: t('Magnetic flux', 'Magnit oqimi'), k: ['e.bflux'], b: [
          { f: r`\Phi_B=\int\vec B\cdot d\vec A`, n: t('In webers: 1 Wb = 1 T·m². For a uniform field and a flat loop it’s BA cos θ, with θ measured from the normal.', "Birligi veber: 1 Wb = 1 T·m². Bir jinsli maydon va tekis halqa uchun BA cos θ, θ normaldan o'lchanadi.") },
          { ex: t(r`A rectangular loop sits a distance $a$ from a long wire with current $I$. Find the flux through it.`, r`To'g'ri to'rtburchak halqa $I$ tokli uzun simdan $a$ masofada turibdi. U orqali oqimni toping.`), g: nearWire(), s: [
            t(r`The field changes with $r$, so slice the loop into strips parallel to the wire: $dA=\ell\,dr$.`, r`Maydon $r$ ga qarab o'zgaradi, shuning uchun halqani simga parallel tasmalarga bo'lamiz: $dA=\ell\,dr$.`), r`$\Phi_B=\displaystyle\int_a^{a+b}\frac{\mu_0I}{2\pi r}\,\ell\,dr=\frac{\mu_0I\ell}{2\pi}\ln\frac{a+b}{a}$`] },
          { trap: t(r`Over any *closed* surface the total magnetic flux is zero: $\oint\vec B\cdot d\vec A=0$. There are no magnetic charges for field lines to start from.`, r`Har qanday *yopiq* sirt orqali umumiy magnit oqimi nol: $\oint\vec B\cdot d\vec A=0$. Kuch chiziqlari boshlanadigan magnit zaryadlar yo'q.`) },
        ] },
        { id: 'faraday', t: t('Faraday’s law and Lenz’s law', 'Faradey va Lens qonunlari'), k: ['b4'], b: [
          t(r`When the flux through a loop changes, an emf appears around it. The faster the change, the larger the emf.`, r`Halqa orqali oqim o'zgarganda unda EYuK paydo bo'ladi. O'zgarish qanchalik tez bo'lsa, EYuK shunchalik katta.`),
          { f: r`\varepsilon=\oint\vec E\cdot d\vec\ell=-\frac{d\Phi_B}{dt}`, n: t('With N turns, multiply by N.', "N ta o'ram bo'lsa, N ga ko'paytiring.") },
          b.lenz,
          { lab: 'loop', graphs: [0, 1], reads: [], missions: ['mid', 'ccw', 'hand'] },
          t(r`A changing magnetic field makes an *electric* field, and its lines close on themselves, with or without a wire there. That field isn't conservative: going around once, it does work.`, r`O'zgaruvchi magnit maydon *elektr* maydon hosil qiladi va uning chiziqlari yopiq bo'ladi, u yerda sim bo'lsa ham, bo'lmasa ham. Bu maydon konservativ emas: bir marta aylanib chiqqanda ish bajaradi.`),
          { trap: t('A large flux doesn’t mean a large emf. Only its rate of change matters.', "Oqim katta bo'lsa, EYuK ham katta degani emas. Faqat uning o'zgarish tezligi muhim.") },
        ] },
        { id: 'motional', t: t('Moving conductors', "Harakatlanuvchi o'tkazgichlar"), k: ['e.motional'], b: [
          t(r`Move a rod through a field and its charges move with it, so they feel a magnetic force along the rod. That's an emf.`, r`Sterjenni maydon ichida harakatlantiring: undagi zaryadlar ham birga harakatlanadi va ularga sterjen bo'ylab magnit kuch ta'sir qiladi. Bu EYuK hosil qiladi.`),
          { f: r`\varepsilon=B\ell v` },
          { ex: t(r`A rod of mass $m$ is pulled along rails by a constant force $F$. Find its terminal speed.`, r`$m$ massali sterjen relslar bo'ylab o'zgarmas $F$ kuch bilan tortilmoqda. Uning chegaraviy tezligini toping.`), g: rails(), s: [
            t(r`Moving at $v$ it makes $\varepsilon=B\ell v$, so $I=\dfrac{B\ell v}{R}$.`, r`$v$ tezlikda $\varepsilon=B\ell v$, demak $I=\dfrac{B\ell v}{R}$.`), t(r`That current feels a force $I\ell B=\dfrac{B^2\ell^2v}{R}$ against the motion.`, r`Bu tokka harakatga qarshi $I\ell B=\dfrac{B^2\ell^2v}{R}$ kuch ta'sir qiladi.`), r`$F=\dfrac{B^2\ell^2v_T}{R}\;\Rightarrow\;v_T=\dfrac{FR}{B^2\ell^2}$`] },
          { lab: 'rails', reads: [1], graphs: [0, 1], missions: ['quarter', 'heat', 'flip', 'coast'] },
          { trap: t('The induced force always opposes the motion. If your answer has the rod speeding itself up, a sign is wrong.', "Induksion kuch doim harakatga qarshi. Javobingizda sterjen o'zini o'zi tezlashtirayotgan bo'lsa, ishora xato.") },
        ] },
        { id: 'inductance', t: t('Inductance', 'Induktivlik'), k: ['e.ind'], b: [
          t(r`A coil's own current makes flux through the coil. Change the current and the coil fights back with an emf of its own. **Inductance** $L$ says how hard.`, r`G'altakning o'z toki undan o'tuvchi oqimni hosil qiladi. Tokni o'zgartirsangiz, g'altak o'z EYuKi bilan qarshilik qiladi. **Induktivlik** (inductance) $L$ qanchalik kuchli ekanini bildiradi.`),
          { f: [r`\varepsilon=-L\frac{dI}{dt}`, r`L_{sol}=\frac{\mu_{core}N^2A}{\ell}`, r`U_L=\tfrac12LI^2`], n: t('In henrys. An inductor stores energy in its magnetic field.', "Birligi genri (H). Induktiv g'altak energiyani magnit maydonida saqlaydi.") },
          { ex: t('Derive the inductance of a long solenoid.', "Uzun solenoid induktivligini keltirib chiqaring."), s: [
            t(r`Inside, $B=\mu_0\dfrac N\ell I$, so each turn has flux $\mu_0\dfrac{NIA}{\ell}$.`, r`Ichida $B=\mu_0\dfrac N\ell I$, demak har bir o'ramdan $\mu_0\dfrac{NIA}{\ell}$ oqim o'tadi.`), r`$|\varepsilon|=N\dfrac{d\Phi_B}{dt}=\dfrac{\mu_0N^2A}{\ell}\dfrac{dI}{dt}\;\Rightarrow\;L=\dfrac{\mu_0N^2A}{\ell}$`] },
          { trap: t(r`An inductor doesn't oppose current. It opposes *change* in current. With a steady current, an ideal inductor is just a wire.`, r`G'altak tokka emas, tokning *o'zgarishiga* qarshilik qiladi. O'zgarmas tokda ideal g'altak oddiy sim kabi ishlaydi.`) },
        ] },
        { id: 'lr', t: t('LR circuits', 'LR zanjirlar'), k: ['e.lr'], b: [
          t(r`An inductor in a circuit makes the current take its time. At first it acts like a break in the wire. After a long time it acts like plain wire: the reverse of a capacitor.`, r`Zanjirdagi g'altak tokning asta-sekin o'zgarishiga majbur qiladi. Boshida u uzilgan sim kabi, uzoq vaqtdan keyin oddiy sim kabi ishlaydi: kondensatorning aksi.`),
          { f: [r`\tau=\frac{L}{R_{eq}}`, r`I=\frac{\varepsilon}{R}\left(1-e^{-t/\tau}\right)`], n: t('Only τ is on the sheet. Be ready to derive the current from ε − IR − L dI/dt = 0.', "Varaqda faqat τ bor. Tokni ε − IR − L dI/dt = 0 dan keltirib chiqara olishingiz kerak.") },
          { lab: 'transient', p: { kind: 'lr' }, controls: ['on', 'RL', 'Lh'], reads: [3], graphs: [0, 1], missions: ['ind'] },
          { trap: t('The current through an inductor can’t jump. Open a switch suddenly and the inductor makes whatever voltage it needs to keep the current going, often as a spark.', "G'altakdagi tok sakrab o'zgara olmaydi. Kalitni birdan uzsangiz, g'altak tokni davom ettirish uchun qancha kerak bo'lsa, shuncha kuchlanish hosil qiladi, ko'pincha uchqun chiqadi.") },
        ] },
        { id: 'lc', t: t('LC circuits', 'LC zanjirlar'), k: ['e.lc'], b: [
          t(r`Connect a charged capacitor to an inductor with no resistance and the charge sloshes back and forth forever. It's a mass on a spring in disguise: charge plays position, current plays velocity, $L$ plays mass, and $1/C$ plays the spring constant.`, r`Zaryadlangan kondensatorni qarshiliksiz g'altakka ulang: zaryad u yoqdan bu yoqqa abadiy tebranadi. Bu niqob kiygan prujinali mayatnik: zaryad — koordinata, tok — tezlik, $L$ — massa, $1/C$ — bikrlik o'rnida.`),
          { f: [r`L\frac{d^2q}{dt^2}=-\frac qC`, r`\omega_{LC}=\frac{1}{\sqrt{LC}}`, r`\frac{q^2}{2C}+\tfrac12LI^2=\frac{q_{max}^2}{2C}`] },
          { lab: 'transient', p: { kind: 'lc' }, controls: ['Lh', 'CL'], reads: [4], graphs: [0, 1], missions: ['lc'], ahead: 0.01 },
          { ex: t(r`A capacitor $C$ holds charge $Q$ and is connected to an inductor $L$. What is the largest current?`, r`$Q$ zaryadli $C$ kondensator $L$ g'altakka ulandi. Eng katta tok qancha?`), s: [
            t('When the capacitor is empty, all the energy is in the inductor.', "Kondensator bo'shaganda butun energiya g'altakda."), r`$\tfrac12LI_{max}^2=\dfrac{Q^2}{2C}\;\Rightarrow\;I_{max}=\dfrac{Q}{\sqrt{LC}}$`] },
        ] },
      ],
    };
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

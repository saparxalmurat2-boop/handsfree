(function (root) {
  'use strict';
  const FB = root.FB, r = String.raw, F = FB.fixed, fig = FB.fig, { tx, ln, re, ar, svg, dim } = fig;
  const wire = () => svg(380, 130, `<path d="M50 34H330M50 96H330" class="ln"/><ellipse cx="50" cy="65" rx="12" ry="31" class="ln" style="fill:var(--wash2)"/><path d="M330 34A12 31 0 0 1 330 96" class="ln"/>` + ar(150, 65, 230, 65, { c: 'v', l: '$I$', at: [0, -18] }) + dim(50, 114, 330, 114, '$ℓ$') + tx(20, 65, '$A$') + tx(290, 65, '$ρ$'), 'A wire of length l and cross-section A');
  const mixed = () => fig.circuit(400, 220, [['B', 60, 40, 60, 180, '12 V', -1], ['R', 60, 40, 200, 40, '4 Ω'], ['W', 200, 40, 330, 40], ['R', 200, 40, 200, 180, '12 Ω'], ['R', 330, 40, 330, 180, '6 Ω'], ['W', 60, 180, 330, 180]], [], 'A 4 ohm resistor in series with 12 and 6 ohms in parallel');
  const loops = () => fig.circuit(420, 220, [['B', 60, 40, 60, 180, '12 V', -1], ['R', 60, 40, 210, 40, '4 Ω'], ['R', 210, 40, 210, 180, '6 Ω'], ['R', 210, 40, 360, 40, '2 Ω'], ['B', 360, 40, 360, 180, '6 V', 1], ['W', 60, 180, 360, 180]], [[210, 40, 'A', 0, -18], [210, 180, 'B', 0, 20]], 'Two batteries and three resistors in two loops');
  const rc = () => fig.circuit(340, 190, [['B', 50, 30, 50, 160, '$ε$', -1], ['S', 50, 30, 160, 30], ['R', 160, 30, 280, 30, '$R$'], ['C', 280, 30, 280, 160, '$C$'], ['W', 50, 160, 280, 160]], [], 'Battery, switch, resistor, and capacitor in one loop');

  FB.addLesson('circuits', t => ({
    blurb: t('Charge goes around, energy gets dropped off. Two rules, one for each, solve every circuit.', "Zaryad aylanib yuradi, energiya yo'lda sarflanadi. Har biriga bittadan qoida bor va ular har qanday zanjirni yechadi."),
    sections: [
      { id: 'current', t: t('Electric current', 'Elektr toki'), k: ['c1'], b: [
        t(r`**Current** is charge passing a point each second. One ampere is one coulomb per second. By convention it points the way *positive* charge would move. In a metal wire the electrons actually drift the other way.`, r`**Tok kuchi** (current) — nuqtadan har sekundda o'tadigan zaryad. Bir amper — sekundiga bir kulon. Kelishuvga ko'ra tok *musbat* zaryad harakatlanadigan tomonga yo'nalgan. Metall simda esa elektronlar aslida teskari tomonga siljiydi.`),
        { f: r`I=\frac{\Delta q}{\Delta t}` },
        t(r`Charge moves because there's a **potential difference** across the circuit. A battery keeps one up. Its **emf** $\varepsilon$ is the energy it gives each coulomb.`, r`Zaryad zanjirdagi **potensiallar ayirmasi** tufayli harakatlanadi. Batareya uni ushlab turadi. Batareyaning **EYuK** i (emf) $\varepsilon$ — har kulonga beradigan energiyasi.`),
        { calc: t(r`$I=\dfrac{dq}{dt}$, so the charge that has passed is $\displaystyle\int I\,dt$, the area under a graph of current against time. **Current density** $\vec J$ is current per area: $I=\displaystyle\int\vec J\cdot d\vec A$.`, r`$I=\dfrac{dq}{dt}$, demak o'tgan zaryad $\displaystyle\int I\,dt$, ya'ni tok kuchi–vaqt grafigi ostidagi yuza. **Tok zichligi** $\vec J$ — birlik yuzaga to'g'ri keladigan tok: $I=\displaystyle\int\vec J\cdot d\vec A$.`) },
        { trap: t('Current isn’t used up by a bulb. Just as much flows out as flows in. What the bulb takes is energy.', "Lampochka tokni sarflamaydi. Qancha tok kirsa, shuncha chiqadi. Lampochka oladigan narsa — energiya.") },
      ] },
      { id: 'resistance', t: t('Resistance and Ohm’s law', 'Qarshilik va Om qonuni'), k: ['c3'], b: [
        t(r`**Resistance** says how many volts it takes to push each ampere through. A long, thin wire resists more than a short, thick one. **Resistivity** $\rho$ belongs to the material.`, r`**Qarshilik** (resistance) har bir amperni o'tkazish uchun necha volt kerakligini bildiradi. Uzun va ingichka simning qarshiligi qisqa va yo'g'onnikidan katta. **Solishtirma qarshilik** (resistivity) $\rho$ moddaga tegishli.`),
        { fig: wire() },
        { f: [r`R=\frac{\rho\ell}{A}`, r`I=\frac{\Delta V}{R}`] },
        t(r`Something is **ohmic** if its resistance stays the same whatever the voltage. Then its graph of $I$ against $\Delta V$ is a straight line through zero with slope $1/R$. A bulb's filament gets hotter and its resistance goes up, so its graph bends.`, r`Kuchlanishdan qat'i nazar qarshiligi o'zgarmaydigan element **omik** (ohmic) deyiladi. Uning $I$–$\Delta V$ grafigi noldan o'tuvchi to'g'ri chiziq, qiyaligi $1/R$. Lampochka tolasi qiziydi va qarshiligi ortadi, shuning uchun grafigi egiladi.`),
        { ex: t('A wire is stretched to twice its length, keeping its volume. What happens to its resistance?', "Sim hajmi o'zgarmagan holda ikki marta uzunroq qilib cho'zildi. Qarshiligi qanday o'zgaradi?"), s: [
          t(r`Same volume, twice the length: the cross-section is cut in half.`, r`Hajm o'sha, uzunlik ikki marta: ko'ndalang kesim ikki marta kichrayadi.`), r`$R'=\dfrac{\rho(2\ell)}{A/2}=4R$`] },
        { calc: t(r`At each point inside the material, $\vec E=\rho\vec J$. That's Ohm's law for a single spot.`, r`Modda ichidagi har bir nuqtada $\vec E=\rho\vec J$. Bu bitta nuqta uchun yozilgan Om qonuni.`) },
        { trap: t(r`$R=\Delta V/I$ doesn't mean that raising the voltage raises the resistance. For an ohmic resistor the current rises along with it, and $R$ stays put.`, r`$R=\Delta V/I$ kuchlanish oshsa, qarshilik ham oshadi degani emas. Omik rezistorda tok ham birga ortadi, $R$ esa o'zgarmaydi.`) },
      ] },
      { id: 'power', t: t('Electric power', 'Elektr quvvat'), k: ['c4'], b: [
        t(r`Each coulomb that drops through $\Delta V$ gives up $\Delta V$ joules. Multiply by the coulombs per second.`, r`$\Delta V$ potensialga tushgan har bir kulon $\Delta V$ joul energiya beradi. Buni sekundiga o'tadigan kulonlar soniga ko'paytiring.`),
        { f: r`P=I\,\Delta V=I^2R=\frac{(\Delta V)^2}{R}`, n: t('Only the first is on the sheet. Ohm’s law gives the other two. A bulb’s brightness follows its power.', "Varaqda faqat birinchisi bor. Qolgan ikkitasi Om qonunidan chiqadi. Lampochkaning ravshanligi quvvatiga bog'liq.") },
        { ex: t('A 60 W bulb and a 100 W bulb, both made for 120 V, are connected in series. Which glows brighter?', "120 V ga mo'ljallangan 60 W va 100 W li lampochkalar ketma-ket ulandi. Qaysi biri yorqinroq yonadi?"), s: [
          t(r`Their resistances: $R=\dfrac{120^2}{P}$ gives 240 Ω and 144 Ω.`, r`Qarshiliklari: $R=\dfrac{120^2}{P}$ dan 240 Ω va 144 Ω.`), t(r`In series the *current* is the same, so $P=I^2R$ is larger for the larger resistance.`, r`Ketma-ket ulanganda *tok* bir xil, demak $P=I^2R$ qarshiligi katta bo'lganda kattaroq.`), t('The 60 W bulb is brighter. In parallel it would be the other way around.', "60 W li lampochka yorqinroq. Parallel ulanganda aksincha bo'lardi.")] },
        { trap: t(r`$I^2R$ grows with $R$ and $(\Delta V)^2/R$ shrinks with $R$. Both are right. Use the one whose other quantity stays fixed: $I$ for things in series, $\Delta V$ for things in parallel.`, r`$I^2R$ $R$ bilan ortadi, $(\Delta V)^2/R$ esa $R$ bilan kamayadi. Ikkalasi ham to'g'ri. Ikkinchi kattaligi o'zgarmas bo'lganini tanlang: ketma-ketda $I$, parallelda $\Delta V$.`) },
      ] },
      { id: 'compound', t: t('Series and parallel', 'Ketma-ket va parallel ulash'), k: ['c2', 'c5'], b: [
        t(r`In **series** there's one path, so the current is the same through each resistor and the voltages add up. In **parallel** both ends are shared, so the voltage is the same across each and the currents add up.`, r`**Ketma-ket** (series) ulanganda yo'l bitta: har bir rezistordan bir xil tok o'tadi, kuchlanishlar qo'shiladi. **Parallel** ulanganda ikkala uch umumiy: har birida kuchlanish bir xil, toklar qo'shiladi.`),
        { f: [r`R_s=\sum R_i`, r`\frac1{R_p}=\sum\frac1{R_i}`], n: t('Adding a resistor in series raises the total. Adding one in parallel always lowers it, because it opens another path.', "Ketma-ket qo'shilgan rezistor umumiy qarshilikni oshiradi. Parallel qo'shilgani doim kamaytiradi, chunki yangi yo'l ochadi.") },
        { lab: 'circuit', p: { how: 'mixed' }, reads: [0, 1], missions: ['cutp', 'cutm'], note: t('Height is voltage. The battery lifts the charge and each resistor lets it down.', "Balandlik — kuchlanish. Batareya zaryadni ko'taradi, har bir rezistor uni tushiradi.") },
        { ex: t('Find the current through each resistor.', "Har bir rezistordan o'tuvchi tokni toping."), g: mixed(), s: [
          t(r`12 Ω and 6 Ω in parallel: $\dfrac{12\cdot6}{12+6}=4\ \Omega$. In series with 4 Ω, that makes 8 Ω.`, r`12 Ω va 6 Ω parallel: $\dfrac{12\cdot6}{12+6}=4\ \Omega$. 4 Ω bilan ketma-ket 8 Ω bo'ladi.`), t(r`The battery sends $I=\dfrac{12}{8}=1.5$ A, all of it through the 4 Ω resistor, which drops 6 V.`, r`Batareya $I=\dfrac{12}{8}=1.5$ A tok beradi. Hammasi 4 Ω li rezistordan o'tadi, unda 6 V tushadi.`), t(r`The other 6 V is across both branches: $\dfrac6{12}=0.5$ A and $\dfrac66=1.0$ A. They add up to 1.5 A.`, r`Qolgan 6 V ikkala tarmoqda: $\dfrac6{12}=0.5$ A va $\dfrac66=1.0$ A. Yig'indisi 1.5 A.`)] },
        t(r`A real battery has some **internal resistance** $r$. The more current it supplies, the lower the voltage at its terminals.`, r`Haqiqiy batareyaning **ichki qarshiligi** (internal resistance) $r$ bor. U qancha ko'p tok bersa, qisqichlaridagi kuchlanish shuncha past bo'ladi.`),
        { f: r`\Delta V_{terminal}=\varepsilon-Ir`, n: t('An ideal ammeter has zero resistance and goes in series. An ideal voltmeter has infinite resistance and goes in parallel.', "Ideal ampermetrning qarshiligi nol, u ketma-ket ulanadi. Ideal voltmetrning qarshiligi cheksiz, u parallel ulanadi.") },
        { trap: t('A battery doesn’t supply a fixed current. It supplies a fixed voltage, and the circuit decides the current. Change any resistor and the battery’s current changes.', "Batareya o'zgarmas tok bermaydi. U o'zgarmas kuchlanish beradi, tokni esa zanjir belgilaydi. Bitta rezistorni o'zgartirsangiz, batareyaning toki ham o'zgaradi.") },
      ] },
      { id: 'kirchhoff', t: t('Kirchhoff’s rules', 'Kirxgof qoidalari'), k: ['c6', 'c7'], b: [
        t(r`Some circuits can't be broken into series and parallel pieces. Two conservation laws handle all of them.`, r`Ba'zi zanjirlarni ketma-ket va parallel qismlarga ajratib bo'lmaydi. Ularning hammasini ikki saqlanish qonuni yechadi.`),
        { f: [r`\sum I_{in}=\sum I_{out}`, r`\sum_{loop}\Delta V=0`], n: t('Junction rule: charge is conserved. Loop rule: energy is conserved.', "Tugun qoidasi (junction rule): zaryad saqlanadi. Kontur qoidasi (loop rule): energiya saqlanadi.") },
        t(r`Walking around a loop: across a battery from − to +, add $\varepsilon$. Through a resistor *with* the current, subtract $IR$. Against the current, add $IR$.`, r`Kontur bo'ylab yurganda: batareyadan − dan + ga o'tsangiz, $\varepsilon$ ni qo'shing. Rezistordan tok *bo'ylab* o'tsangiz, $IR$ ni ayiring. Tokka qarshi o'tsangiz, $IR$ ni qo'shing.`),
        { ex: t('Find the current in each branch.', "Har bir tarmoqdagi tokni toping."), g: loops(), s: [
          t(r`Let $V$ be the potential at A, with B at zero. Then the three currents into A must add to zero:`, r`B ni nol deb, A dagi potensialni $V$ bilan belgilaymiz. A ga kiruvchi uch tok yig'indisi nol bo'lishi kerak:`), r`$\dfrac{12-V}{4}+\dfrac{6-V}{2}=\dfrac V6$`, r`$3+3=V\left(\tfrac14+\tfrac12+\tfrac16\right)=\tfrac{11}{12}V\;\Rightarrow\;V=6.55\ \mathrm V$`,
          t(r`So 1.36 A comes from the 12 V battery, 1.09 A goes down through the 6 Ω resistor, and 0.27 A flows *into* the 6 V battery, charging it.`, r`Demak 12 V li batareyadan 1.36 A chiqadi, 6 Ω li rezistordan 1.09 A o'tadi, 0.27 A esa 6 V li batareyaga *kiradi* va uni zaryadlaydi.`)] },
        { lab: 'circuit', p: { how: 'loops' }, reads: [], missions: ['zero'] },
        { trap: t('Guess a direction for each current and stick with it. If an answer comes out negative, the size is right and the current just flows the other way.', "Har bir tokka yo'nalish tanlang va uni o'zgartirmang. Javob manfiy chiqsa, moduli to'g'ri, tok shunchaki teskari tomonga oqadi.") },
      ] },
      { id: 'rc', t: t('Resistor–capacitor circuits', 'RC zanjirlar'), k: ['c8'], b: [
        t(r`Capacitors add the opposite way from resistors. In parallel they share a voltage, and their areas in effect add. In series they carry the same charge.`, r`Kondensatorlar rezistorlarga teskari qo'shiladi. Parallel ulanganda kuchlanish bir xil, yuzalari go'yo qo'shiladi. Ketma-ket ulanganda zaryadlari bir xil.`),
        { f: [r`C_p=\sum C_i`, r`\frac1{C_s}=\sum\frac1{C_i}`] },
        t(r`Put a capacitor in a circuit with a resistor and things take time. Only the first moment and the end are simple:

- **At first**, an uncharged capacitor acts like a plain wire.
- **After a long time**, it's full, and no current flows through its branch.`, r`Kondensatorni rezistor bilan zanjirga ulang: jarayon vaqt oladi. Faqat boshi va oxiri sodda:

- **Boshida** zaryadsiz kondensator oddiy sim kabi ishlaydi.
- **Uzoq vaqtdan keyin** u to'ladi va uning tarmog'idan tok o'tmaydi.`),
        { fig: rc() },
        { f: r`\tau=RC`, n: t('The time constant. After one τ the capacitor is 63% charged, or has 37% of its charge left when discharging.', "Vaqt doimiysi (time constant). Bitta τ dan keyin kondensator 63% zaryadlanadi, razryadlanayotganda esa zaryadining 37 foizi qoladi.") },
        { lab: 'transient', p: { kind: 'rc' }, controls: ['on', 'R', 'C'], reads: [2], graphs: [0, 1], missions: ['start', 'dis'] },
        { only: ['em'], ex: t(r`A battery $\varepsilon$ charges an empty capacitor $C$ through a resistor $R$. Derive $q(t)$.`, r`$\varepsilon$ batareya bo'sh $C$ kondensatorni $R$ rezistor orqali zaryadlamoqda. $q(t)$ ni keltirib chiqaring.`), s: [
          t(r`The loop rule: $\varepsilon-R\dfrac{dq}{dt}-\dfrac qC=0$.`, r`Kontur qoidasi: $\varepsilon-R\dfrac{dq}{dt}-\dfrac qC=0$.`), t(r`Separate: $\dfrac{dq}{C\varepsilon-q}=\dfrac{dt}{RC}$.`, r`O'zgaruvchilarni ajratamiz: $\dfrac{dq}{C\varepsilon-q}=\dfrac{dt}{RC}$.`), t(r`Integrate from $q=0$ at $t=0$: $-\ln\dfrac{C\varepsilon-q}{C\varepsilon}=\dfrac{t}{RC}$.`, r`$t=0$ da $q=0$ dan integrallaymiz: $-\ln\dfrac{C\varepsilon-q}{C\varepsilon}=\dfrac{t}{RC}$.`), r`$q=C\varepsilon\left(1-e^{-t/RC}\right),\qquad I=\dfrac{\varepsilon}{R}e^{-t/RC}$`] },
        { trap: t(r`A long time after the switch closes, a capacitor blocks *its own branch* only. Current can still flow around the rest of the circuit, and the capacitor's voltage equals the voltage across whatever it's in parallel with.`, r`Kalit ulanganidan uzoq vaqt o'tgach, kondensator faqat *o'z tarmog'ini* to'sadi. Zanjirning qolgan qismidan tok o'taveradi, kondensatordagi kuchlanish esa unga parallel elementdagi kuchlanishga teng.`) },
      ] },
    ],
  }));
})(typeof globalThis !== 'undefined' ? globalThis : this);

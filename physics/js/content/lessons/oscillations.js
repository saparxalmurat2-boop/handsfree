(function (root) {
  'use strict';
  const FB = root.FB, r = String.raw, G = FB.G, F = FB.fixed, fig = FB.fig, { ln, re, ci, tx, ar, svg, dim } = fig;
  const tank = svg(330, 200, `<path d="M40 24V180H290V24" class="ln"/><path d="M41 52H289V179H41Z" class="none" style="fill:color-mix(in oklab, var(--qx) 16%, transparent)"/>` + ln(41, 52, 289, 52, { c: 'x' }) + dim(80, 52, 80, 128, '$h$') + ci(120, 128, 5, { f: 'var(--ink)' }) + tx(210, 128, '$P_0+ρgh$') + ar(180, 14, 180, 46, { c: 'f', l: '$P_0$', at: [22, -22] }), 'Pressure at a depth in a tank');

  FB.addLesson('oscillations', t => ({
    blurb: t('Pull something away from balance, let go, and it swings back and forth in one very particular pattern.', "Jismni muvozanatdan chiqarib qo'yib yuboring: u juda aniq bir qonuniyat bilan u yoqdan bu yoqqa tebranadi."),
    sections: [
      { id: 'what', t: t('What makes motion simple harmonic', 'Garmonik tebranish qachon bo\'ladi'), k: ['m7.1'], b: [
        t(r`**Simple harmonic motion** needs one thing: a restoring force proportional to the distance from equilibrium. Twice as far out, twice the pull back.`, r`**Garmonik tebranish** (simple harmonic motion) uchun bitta shart kerak: muvozanat nuqtasidan uzoqlashishga proporsional qaytaruvchi kuch. Ikki marta uzoqlashsa, ikki marta kuchliroq qaytaradi.`),
        { f: [r`F_x=-kx\qquad a_x=-\frac kmx`] },
        t('Watch the two arrows. The force is largest at the ends, where the object stops. The velocity is largest in the middle, where the force is zero.', "Ikki strelkani kuzating. Kuch chetlarda, jism to'xtaydigan joyda eng katta. Tezlik esa o'rtada, kuch nol bo'lgan joyda eng katta."),
        { lab: 'oscillator', layers: ['v', 'F'], show: { v: true, F: true }, reads: [], graphs: [0], note: t('Drag the block to a new starting point.', "Blokni yangi boshlang'ich nuqtaga suring.") },
        t(r`A pendulum fits the pattern only for small swings, where $\sin\theta\approx\theta$. Up to about 15° the error in the period is under half a percent.`, r`Mayatnik bu qonuniyatga faqat kichik burchaklarda, $\sin\theta\approx\theta$ bo'lganda bo'ysunadi. Taxminan 15° gacha davrdagi xato yarim foizdan kam.`),
        { trap: t(r`Hang the spring vertically and nothing changes except the resting point. Gravity just shifts equilibrium down by $mg/k$. Measure $x$ from *there* and it's the same motion with the same period.`, r`Prujinani vertikal osing: faqat muvozanat nuqtasi o'zgaradi. Og'irlik kuchi uni $mg/k$ ga pastga siljitadi, xolos. $x$ ni *o'sha joydan* o'lchang: harakat ham, davr ham o'sha-o'sha.`) },
      ] },
      { id: 'period', t: t('Period and frequency', 'Davr va chastota'), k: ['m7.2'], b: [
        t(r`The **period** $T$ is the time for one full cycle. The **frequency** $f=1/T$ is the number of cycles per second.`, r`**Davr** (period) $T$ — bitta to'liq tebranish vaqti. **Chastota** (frequency) $f=1/T$ — bir sekunddagi tebranishlar soni.`),
        { f: [r`T_s=2\pi\sqrt{\frac mk}\qquad T_p=2\pi\sqrt{\frac{\ell}{g}}`], n: t('Neither contains the amplitude. The spring doesn’t care about g, and the pendulum doesn’t care about its mass.', "Ikkalasida ham amplituda yo'q. Prujina g ga, mayatnik esa o'z massasiga bog'liq emas.") },
        { lab: 'oscillator', layers: [], reads: [], graphs: [], missions: ['amp', 'mass'], say: t('A [[ms]] block on a [[k]] spring, pulled out [[A]], takes [[=T]] per cycle.', "[[k]] prujinadagi [[ms]] li blok [[A]] ga tortilsa, bitta tebranish [[=T]] davom etadi."), vals: { T: p => F(2 * Math.PI * Math.sqrt(p.ms / p.k), 2) + ' s' } },
        { ex: t('A pendulum keeps time with a period of 2.00 s on Earth. What would its period be on the Moon, where g is 1.6 m/s²?', "Mayatnikning Yerdagi davri 2.00 s. Oyda (g = 1.6 m/s²) uning davri qancha bo'ladi?"), s: [
          t(r`Only $g$ changes, and $T\propto1/\sqrt g$.`, r`Faqat $g$ o'zgaradi, $T\propto1/\sqrt g$.`), r`$T=2.00\sqrt{\dfrac{9.8}{1.6}}=4.95\ \mathrm s$`, t('A mass on a spring would keep its period, on the Moon or in orbit. That’s how astronauts weigh themselves.', "Prujinadagi yukning davri Oyda ham, orbitada ham o'zgarmaydi. Kosmonavtlar o'z massasini aynan shunday o'lchaydi.")] },
        { trap: t(r`Swinging wider doesn't take longer. The object has farther to go, but the restoring force is larger too, so it gets there faster. The two effects cancel exactly.`, r`Kengroq tebranish uzoqroq davom etmaydi. Jism ko'proq yo'l bosadi, lekin qaytaruvchi kuch ham kattaroq, demak u tezroq harakatlanadi. Ikki ta'sir bir-birini aynan muvozanatlaydi.`) },
      ] },
      { id: 'graphs', t: t('Position, velocity, and acceleration', 'Koordinata, tezlik va tezlanish'), k: ['m7.3'], b: [
        { f: [r`x=A\cos(2\pi ft)`], n: t('This starts at the far end. If the clock starts as the object passes the middle, use a sine instead.', "Bu eng chetdan boshlangan harakat. Vaqt jism o'rtadan o'tayotganda boshlansa, sinus oling.") },
        t(r`Velocity is the slope of position, and acceleration is the slope of velocity. So $a$ is always opposite to $x$, and $v$ is zero whenever $x$ is at its largest.`, r`Tezlik — koordinata grafigining qiyaligi, tezlanish — tezlik grafigining qiyaligi. Demak $a$ doim $x$ ga qarama-qarshi, $x$ eng katta bo'lganda esa $v$ nolga teng.`),
        { lab: 'oscillator', layers: ['v'], reads: [], graphs: [0, 1, 2], ahead: 0.01 },
        { calc: t(r`Newton's second law gives $\dfrac{d^2x}{dt^2}=-\omega^2x$ with $\omega=\sqrt{k/m}$. Its solution is $x=x_{max}\cos(\omega t+\phi)$. Differentiate to get the peaks: $v_{max}=\omega x_{max}$ and $a_{max}=\omega^2x_{max}$. Whenever you can put an equation in the form $\ddot x=-(\text{positive constant})\,x$, that constant is $\omega^2$.`, r`Nyutonning ikkinchi qonuni $\dfrac{d^2x}{dt^2}=-\omega^2x$ ni beradi, bunda $\omega=\sqrt{k/m}$. Yechimi: $x=x_{max}\cos(\omega t+\phi)$. Hosila olib, eng katta qiymatlarni topamiz: $v_{max}=\omega x_{max}$ va $a_{max}=\omega^2x_{max}$. Tenglamani $\ddot x=-C\,x$ ($C$ — musbat o'zgarmas) ko'rinishiga keltira olsangiz, $C=\omega^2$.`) },
        { ex: t('An object’s position is x = (0.20 m) cos(5.0t), with t in seconds. Find its period and its greatest speed.', "Jism koordinatasi x = (0.20 m) cos(5.0t), t sekundda. Davri va eng katta tezligini toping."), s: [
          t(r`Compare with $\cos(2\pi ft)$: $2\pi f=5.0$, so $T=\dfrac{2\pi}{5.0}=1.3$ s.`, r`$\cos(2\pi ft)$ bilan solishtiramiz: $2\pi f=5.0$, demak $T=\dfrac{2\pi}{5.0}=1.3$ s.`),
          t(r`In energy terms $\tfrac12kA^2=\tfrac12mv_{max}^2$, so $v_{max}=A\sqrt{k/m}=A(2\pi f)=0.20(5.0)=1.0$ m/s.`, r`Energiya orqali: $\tfrac12kA^2=\tfrac12mv_{max}^2$, demak $v_{max}=A\sqrt{k/m}=A(2\pi f)=0.20(5.0)=1.0$ m/s.`)] },
      ] },
      { id: 'energy', t: t('Energy in oscillations', 'Tebranish energiyasi'), k: ['m7.4'], b: [
        t(r`Energy sloshes back and forth: all potential at the ends, all kinetic in the middle. The total never changes, and it goes as the *square* of the amplitude.`, r`Energiya u yoqdan bu yoqqa oqadi: chetlarda butunlay potensial, o'rtada butunlay kinetik. Yig'indisi o'zgarmaydi va amplitudaning *kvadratiga* proporsional.`),
        { f: r`E=\tfrac12kA^2=\tfrac12mv^2+\tfrac12kx^2` },
        { lab: 'oscillator', layers: [], reads: [], graphs: [3], ahead: 0.01 },
        { ex: t(r`At what distance from equilibrium is the energy half kinetic and half potential?`, r`Muvozanatdan qanday masofada energiyaning yarmi kinetik, yarmi potensial bo'ladi?`), s: [
          r`$\tfrac12kx^2=\tfrac12\left(\tfrac12kA^2\right)\;\Rightarrow\;x=\dfrac{A}{\sqrt2}=0.71A$`, t(r`Not at $A/2$. There, only a quarter of the energy is potential.`, r`$A/2$ da emas. U yerda energiyaning faqat choragi potensial.`)] },
      ] },
      { id: 'physical', only: ['cm'], t: t('Physical pendulums', 'Fizik mayatnik'), k: ['m7.P'], b: [
        t(r`Any rigid object swinging about a pivot is a **physical pendulum**. Start from torque: $-mgd\sin\theta=I\alpha$, where $d$ is the distance from the pivot to the center of mass and $I$ is taken about the *pivot*. For small angles, $\ddot\theta=-\dfrac{mgd}{I}\theta$.`, r`Tayanch atrofida tebranayotgan har qanday qattiq jism — **fizik mayatnik** (physical pendulum). Kuch momentidan boshlaymiz: $-mgd\sin\theta=I\alpha$, bunda $d$ — tayanchdan massa markazigacha masofa, $I$ esa *tayanchga* nisbatan olinadi. Kichik burchaklarda $\ddot\theta=-\dfrac{mgd}{I}\theta$.`),
        { f: r`T=2\pi\sqrt{\frac{I}{mgd}}` },
        { lab: 'oscillator', p: { kind: 'rod' }, layers: [], reads: [], graphs: [], missions: ['rod'], ahead: 0.01, say: t('A [[L]] rod hung [[=d]] from its center swings with a period of [[=T]].', "Markazidan [[=d]] masofada osilgan [[L]] li sterjenning davri [[=T]]."), vals: { d: p => F(p.d * p.L, 2) + ' m', T: p => F(2 * Math.PI * Math.sqrt((p.L * p.L / 12 + (p.d * p.L) ** 2) / (p.g * p.d * p.L)), 2) + ' s' }, controls: ['d'] },
        { trap: t(r`Use $I$ about the pivot, not about the center. The parallel axis theorem gets you there: $I=I_{cm}+md^2$.`, r`$I$ ni markazga emas, tayanchga nisbatan oling. Parallel o'qlar teoremasi yordam beradi: $I=I_{cm}+md^2$.`) },
      ] },
    ],
  }));

  FB.addLesson('fluids', t => ({
    blurb: t('Pressure, floating, and flow, all from forces and energy you already know.', "Bosim, suzish va oqim. Hammasi siz biladigan kuch va energiyadan kelib chiqadi."),
    sections: [
      { id: 'density', t: t('Density', 'Zichlik'), k: ['f1'], b: [
        t(r`Fluids, meaning liquids and gases, flow because their molecules can slide past each other. **Density** says how much mass is packed into each cubic meter. An *ideal* fluid can't be compressed and has no internal friction (viscosity).`, r`Suyuqlik va gazlar oqadi, chunki molekulalari bir-biriga nisbatan sirpana oladi. **Zichlik** (density) har kub metrda qancha massa borligini ko'rsatadi. *Ideal* suyuqlik siqilmaydi va ichki ishqalanishga (qovushqoqlik) ega emas.`),
        { f: r`\rho=\frac mV`, n: t('Fresh water: 1000 kg/m³, or 1 g/cm³.', "Toza suv: 1000 kg/m³, ya'ni 1 g/cm³.") },
        { trap: t('Cut a block in half and each half has the same density as the whole. Density belongs to the material, not to the piece.', "Blokni ikkiga bo'ling: har bir yarmining zichligi butunnikidek qoladi. Zichlik bo'lakka emas, moddaga tegishli.") },
      ] },
      { id: 'pressure', t: t('Pressure', 'Bosim'), k: ['f2'], b: [
        t(r`**Pressure** is force per area. A fluid at rest pushes in every direction, always perpendicular to the surface it touches. Go deeper and there's more fluid overhead to hold up.`, r`**Bosim** (pressure) — birlik yuzaga to'g'ri keladigan kuch. Tinch suyuqlik hamma yo'nalishda, doim tegib turgan sirtga perpendikulyar itaradi. Chuqurroq tushsangiz, ustingizda ko'proq suyuqlik bo'ladi.`),
        { f: [r`P=\frac{F_\perp}{A}`, r`P=P_0+\rho gh`], n: t('P is the absolute pressure. The part ρgh alone is the gauge pressure, what a tire gauge reads. One atmosphere is 1.0 × 10⁵ Pa.', "P — absolyut bosim. Faqat ρgh qismi — ortiqcha (gauge) bosim, manometr shuni ko'rsatadi. Bir atmosfera 1.0 × 10⁵ Pa.") },
        { fig: tank },
        { ex: t('How deep in fresh water is the absolute pressure twice atmospheric?', "Toza suvda qanday chuqurlikda absolyut bosim atmosfera bosimidan ikki marta katta bo'ladi?"), s: [
          t(r`The water has to add one more atmosphere: $\rho gh=1.0\times10^5$ Pa.`, r`Suv yana bitta atmosfera qo'shishi kerak: $\rho gh=1.0\times10^5$ Pa.`), r`$h=\dfrac{1.0\times10^5}{1000(9.8)}=10\ \mathrm m$`] },
        { trap: t('Pressure at a depth doesn’t depend on the shape of the container or how much water it holds. A thin tube and a lake have the same pressure 3 m down.', "Bir xil chuqurlikdagi bosim idishning shakliga ham, suv miqdoriga ham bog'liq emas. Ingichka nayda va ko'lda 3 m chuqurlikda bosim bir xil.") },
      ] },
      { id: 'buoyancy', t: t('Buoyancy', 'Arximed kuchi'), k: ['f3', 'f1'], b: [
        t(r`Pressure is larger on the bottom of a submerged object than on its top. The difference is the **buoyant force**, and it equals the weight of the fluid pushed aside.`, r`Suyuqlikka botgan jismning ostidagi bosim ustidagidan katta. Shu farq **ko'taruvchi kuch** (buoyant force, Arximed kuchi) hosil qiladi, u siqib chiqarilgan suyuqlikning og'irligiga teng.`),
        { f: r`F_b=\rho Vg`, n: t('ρ is the density of the fluid, and V is only the part of the object that is under the surface.', "ρ — suyuqlik zichligi, V esa jismning faqat suyuqlik ichidagi qismi hajmi.") },
        { lab: 'float', layers: ['F'], show: { F: true }, reads: [], missions: ['frac', 'deep'], ahead: 0.01, say: t('A block of [[rb]] in this fluid [[=what]].', "Zichligi [[rb]] bo'lgan blok bu suyuqlikda [[=what]]."), vals: { what: p => p.rb < p.rf ? t('floats with ' + Math.round(100 * p.rb / p.rf) + '% under the surface', "hajmining " + Math.round(100 * p.rb / p.rf) + " foizi botgan holda suzadi") : p.rb === p.rf ? t('hangs wherever you put it', "qayerga qo'ysangiz, o'sha yerda muallaq turadi") : t('sinks', "cho'kadi") } },
        { ex: t('A 2.0 kg stone has a density of 2500 kg/m³. What does a spring scale read when the stone hangs from it fully under water?', "2.0 kg li toshning zichligi 2500 kg/m³. Tosh prujinali tarozida suvga to'liq botgan holda osilib tursa, tarozi nechani ko'rsatadi?"), s: [
          r`$V=\dfrac{2.0}{2500}=8.0\times10^{-4}\ \mathrm{m^3}$`, r`$F_b=1000(8.0\times10^{-4})(9.8)=7.8\ \mathrm N$`, t(r`Three forces balance: $F_{scale}+F_b=mg$, so the scale reads $19.6-7.8=11.8$ N.`, r`Uchta kuch muvozanatda: $F_{tarozi}+F_b=mg$, demak tarozi $19.6-7.8=11.8$ N ko'rsatadi.`)] },
        { trap: t(r`The buoyant force doesn't depend on the object's weight or on how deep it is. Two balls of the same size, steel and wood, both held under water, feel the same buoyant force.`, r`Ko'taruvchi kuch jismning og'irligiga ham, qanchalik chuqurda ekaniga ham bog'liq emas. Suv ostida ushlab turilgan bir xil o'lchamli po'lat va yog'och sharlarga bir xil ko'taruvchi kuch ta'sir qiladi.`) },
      ] },
      { id: 'flow', t: t('Flow and Bernoulli’s equation', 'Oqim va Bernulli tenglamasi'), k: ['f4', 'f2'], b: [
        t(r`What goes in must come out. A fluid that can't be compressed has to move faster where the pipe is narrower. That's the **continuity equation**. **Bernoulli's equation** is conservation of energy for each cubic meter of the fluid.`, r`Qancha kirsa, shuncha chiqadi. Siqilmaydigan suyuqlik quvur toraygan joyda tezroq oqishi shart. Bu **uzluksizlik tenglamasi** (continuity). **Bernulli tenglamasi** esa suyuqlikning har kub metri uchun energiyaning saqlanish qonuni.`),
        { f: [r`A_1v_1=A_2v_2`, r`P_1+\rho gy_1+\tfrac12\rho v_1^2=P_2+\rho gy_2+\tfrac12\rho v_2^2`] },
        { lab: 'pipe', reads: [], graphs: [0], missions: ['fast', 'low'], ahead: 0.01, say: t('Water at [[v1]] squeezes from [[d1]] to [[d2]] and speeds up to [[=v2]].', "[[v1]] tezlikdagi suv [[d1]] dan [[d2]] ga torayib, [[=v2]] gacha tezlashadi."), vals: { v2: p => F(p.v1 * (p.d1 / p.d2) ** 2, 1) + ' m/s' } },
        { ex: t(r`Water leaks from a small hole a depth $h$ below the surface of a wide open tank. How fast does it come out?`, r`Keng ochiq idishdagi suv sathidan $h$ chuqurlikdagi kichik teshikdan suv oqmoqda. U qanday tezlik bilan chiqadi?`), s: [
          t(r`Both the surface and the jet are at atmospheric pressure, and the wide surface hardly moves.`, r`Suv sathi ham, oqim ham atmosfera bosimida, keng sath esa deyarli qimirlamaydi.`), r`$P_0+\rho gh+0=P_0+0+\tfrac12\rho v^2\;\Rightarrow\;v=\sqrt{2gh}$`, t('It’s the speed of something dropped from the surface. This result is called Torricelli’s theorem.', "Bu suv sathidan tashlangan jismning tezligiga teng. Bu natija Torrichelli teoremasi deyiladi.")] },
        { trap: t(r`In a level pipe, *faster means lower pressure*, not higher. To speed up as it enters the narrow part, the fluid must be pushed from behind harder than from ahead.`, r`Gorizontal quvurda *tezlik katta joyda bosim past* bo'ladi, baland emas. Suyuqlik tor qismga kirayotib tezlashishi uchun uni orqadan oldindagidan kuchliroq itarish kerak.`) },
      ] },
    ],
  }));
})(typeof globalThis !== 'undefined' ? globalThis : this);

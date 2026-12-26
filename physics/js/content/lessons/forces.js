(function (root) {
  'use strict';
  const FB = root.FB, r = String.raw, G = FB.G, F = FB.fixed, fig = FB.fig;

  FB.addLesson('forces', t => ({
    blurb: t('What pushes and pulls do to motion: free-body diagrams, Newton’s laws, friction, springs, and circles.', "Itarish va tortish harakatga qanday ta'sir qiladi: kuchlar diagrammasi, Nyuton qonunlari, ishqalanish, prujina va aylana bo'ylab harakat."),
    sections: [
      { id: 'systems', t: t('Systems and center of mass', 'Sistema va massa markazi'), k: ['m2.1'], b: [
        t(r`A **system** is whatever you decide to treat as one thing: a book, two carts, the Earth and the Moon. Forces between its parts are **internal**. They come in opposite pairs and can never move the system as a whole. Only **external** forces can.

What they move is the **center of mass**, the balance point of the system.`, r`**Sistema** — siz bitta butun deb qaraydigan narsa: kitob, ikkita aravacha, Yer bilan Oy. Uning qismlari orasidagi kuchlar **ichki kuchlar** (internal) deyiladi. Ular qarama-qarshi juftlik bo'lib keladi va sistemani butunligicha siljita olmaydi. Buni faqat **tashqi kuchlar** (external) qila oladi.

Ular siljitadigan nuqta — **massa markazi** (center of mass), ya'ni sistemaning muvozanat nuqtasi.`),
        { f: [r`x_{cm}=\frac{\sum m_ix_i}{\sum m_i}`, r`\vec a_{sys}=\frac{\sum\vec F}{m_{sys}}`] },
        t('The carts push on each other hard when they hit. Watch what that does to the center of mass: nothing.', "Aravachalar to'qnashganda bir-birini kuchli itaradi. Bu massa markaziga qanday ta'sir qilishini kuzating: hech qanday."),
        { lab: 'collision', p: { m1: 2, v1: 2, m2: 4, v2: 0, e: 1 }, layers: ['cm'], show: { cm: true }, reads: [], say: t('Cart A is [[m1]] and moves at [[v1]]. Cart B is [[m2]] and moves at [[v2]]. The center of mass moves at [[=v]] the whole time.', "A aravacha [[m1]], tezligi [[v1]]. B aravacha [[m2]], tezligi [[v2]]. Massa markazi butun vaqt davomida [[=v]] tezlik bilan harakatlanadi."), vals: { v: p => F((p.m1 * p.v1 + p.m2 * p.v2) / (p.m1 + p.m2), 2) + ' m/s' } },
        { calc: t(r`For a continuous object the sums become integrals: $\vec r_{cm}=\dfrac{\int\vec r\,dm}{\int dm}$. On a rod, $dm=\lambda\,dx$. If $\lambda=bx$ from $0$ to $L$, then $x_{cm}=\dfrac{\int_0^L bx^2\,dx}{\int_0^L bx\,dx}=\dfrac{L^3/3}{L^2/2}=\tfrac23L$, closer to the heavy end.`, r`Uzluksiz jism uchun yig'indilar integralga aylanadi: $\vec r_{cm}=\dfrac{\int\vec r\,dm}{\int dm}$. Sterjenda $dm=\lambda\,dx$. Agar $\lambda=bx$ ($0$ dan $L$ gacha) bo'lsa, $x_{cm}=\dfrac{\int_0^L bx^2\,dx}{\int_0^L bx\,dx}=\dfrac{L^3/3}{L^2/2}=\tfrac23L$, ya'ni og'ir uchiga yaqinroq.`) },
      ] },
      { id: 'fbd', t: t('Free-body diagrams', 'Kuchlar diagrammasi'), k: ['m2.2'], b: [
        t(r`A force is one object pushing or pulling another. If you can't name the object doing it, it isn't a force. The usual ones:

- **Gravity** $mg$, straight down, from the Earth.
- **Normal force** $F_N$, from a surface, perpendicular to it.
- **Friction** $F_f$, from the same surface, along it.
- **Tension** $F_T$, along a rope, always pulling.
- **Spring force** $F_s$, back toward its natural length.`, r`Kuch — bir jismning boshqasini itarishi yoki tortishi. Uni qaysi jism hosil qilayotganini ayta olmasangiz, bu kuch emas. Odatda uchraydiganlari:

- **Og'irlik kuchi** (gravity) $mg$, tik pastga, Yer tomonidan.
- **Normal kuch** (normal force) $F_N$, sirt tomonidan, sirtga perpendikulyar.
- **Ishqalanish kuchi** (friction) $F_f$, o'sha sirt tomonidan, sirt bo'ylab.
- **Taranglik kuchi** (tension) $F_T$, arqon bo'ylab, doim tortadi.
- **Prujina kuchi** (spring force) $F_s$, tabiiy uzunligiga qaytarish tomonga.`),
        t(r`A **free-body diagram** shows one object as a dot, with every force *on* it as a labeled arrow starting on the dot. On the exam, draw only the forces, not their components, and make longer arrows for bigger forces.`, r`**Kuchlar diagrammasi** (free-body diagram) bitta jismni nuqta ko'rinishida, *unga* ta'sir qilayotgan har bir kuchni esa nuqtadan boshlanib nomi yozilgan strelka ko'rinishida tasvirlaydi. Imtihonda faqat kuchlarni chizing, proyeksiyalarini chizmang, kattaroq kuchga uzunroq strelka bering.`),
        { gym: 'fbd', id: 'pull' },
        { trap: t(r`$ma$ isn't a force, and neither is "the force of motion". A ball in flight has just one force on it, gravity, even while it rises. And $F_N$ isn't always $mg$: it's whatever it takes to stop the object from sinking into the surface.`, r`$ma$ kuch emas, "harakat kuchi" degan narsa ham yo'q. Uchib ketayotgan koptokka, hatto u ko'tarilayotganda ham, bitta kuch ta'sir qiladi: og'irlik kuchi. $F_N$ ham har doim $mg$ ga teng emas: u jism sirtga botib ketmasligi uchun qancha kerak bo'lsa, shuncha bo'ladi.`) },
      ] },
      { id: 'third', t: t('Newton’s third law', 'Nyutonning uchinchi qonuni'), k: ['m2.3'], b: [
        t(r`If A pushes B, then B pushes A just as hard in the opposite direction, always, whatever their sizes and whether or not anything is moving.`, r`A jism B ni itarsa, B ham A ni xuddi shunday kuch bilan qarama-qarshi tomonga itaradi. Bu har doim shunday, jismlar katta-kichikligi va harakatda yoki tinch ekani ahamiyatsiz.`),
        { f: r`\vec F_{\text{A on B}}=-\vec F_{\text{B on A}}`.replace(/A on B/, t('A on B', 'A dan B ga')).replace(/B on A/, t('B on A', 'B dan A ga')), n: t('The two forces act on different objects, so they never cancel each other and never appear on the same free-body diagram.', "Bu ikki kuch har xil jismga ta'sir qiladi, shuning uchun ular bir-birini yo'qotmaydi va bitta diagrammada birga turmaydi.") },
        { ex: t('A loaded truck and a small car collide head-on. Which one feels the larger force, and why does the car come off worse?', "Yuk ortilgan mashina va kichik avtomobil yuzma-yuz to'qnashdi. Qaysi biriga kattaroq kuch ta'sir qiladi va nega kichik avtomobil ko'proq zarar ko'radi?"), s: [
          t('The forces are a third-law pair, so they are equal at every instant.', "Bu kuchlar uchinchi qonun bo'yicha juftlik, demak har lahzada teng."),
          t(r`The accelerations aren't. With $a=F/m$, the lighter car's velocity changes far more in the same time.`, r`Tezlanishlar esa teng emas. $a=F/m$ bo'lgani uchun yengil avtomobilning tezligi o'sha vaqt ichida ancha ko'p o'zgaradi.`)] },
        { trap: t(r`For a book on a table, gravity and the normal force are equal but they are *not* a third-law pair: both act on the book. The partner of the Earth's pull on the book is the book's pull on the Earth.`, r`Stol ustidagi kitob uchun og'irlik kuchi va normal kuch teng, lekin ular uchinchi qonun juftligi *emas*: ikkalasi ham kitobga ta'sir qiladi. Yerning kitobni tortishiga juft kuch — kitobning Yerni tortishi.`) },
        t(r`An ideal string is so light that the tension is the same all along it. Run it over an ideal pulley (no mass, no friction) and only the direction changes.`, r`Ideal ip shunchalik yengilki, taranglik uning hamma joyida bir xil. Uni ideal blokdan (massasiz, ishqalanishsiz) o'tkazsangiz, faqat yo'nalishi o'zgaradi.`),
      ] },
      { id: 'laws', t: t('Newton’s first and second laws', 'Nyutonning birinchi va ikkinchi qonunlari'), k: ['m2.4', 'm2.5'], b: [
        t(r`**First law.** With zero net force, velocity doesn't change. The object stays at rest *or* keeps moving in a straight line at constant speed. Motion needs no force; a *change* in motion does.

**Second law.** A net force gives an acceleration in its own direction, in proportion to the force and inversely to the mass.`, r`**Birinchi qonun.** Natijaviy kuch nol bo'lsa, tezlik o'zgarmaydi. Jism tinch turaveradi *yoki* to'g'ri chiziq bo'ylab o'zgarmas tezlikda harakatlanaveradi. Harakat uchun kuch kerak emas, harakatning *o'zgarishi* uchun kerak.

**Ikkinchi qonun.** Natijaviy kuch o'z yo'nalishida tezlanish beradi. Tezlanish kuchga to'g'ri, massaga teskari proporsional.`),
        { f: r`\vec a=\frac{\sum\vec F}{m}` },
        t(r`The routine is always the same:

1. Pick the object and draw its free-body diagram.
2. Point one axis along the acceleration.
3. Write $\sum F=ma$ separately for each axis. Across the motion, $a=0$.`, r`Yechish tartibi doim bir xil:

1. Jismni tanlang va uning kuchlar diagrammasini chizing.
2. Bitta o'qni tezlanish bo'ylab yo'naltiring.
3. Har bir o'q uchun $\sum F=ma$ ni alohida yozing. Harakatga perpendikulyar o'qda $a=0$.`),
        { ex: t(r`A $60\ \mathrm{kg}$ student stands on a scale in an elevator that is accelerating upward at $2.0\ \mathrm{m/s^2}$. What does the scale read?`, r`Massasi $60\ \mathrm{kg}$ bo'lgan talaba yuqoriga $2.0\ \mathrm{m/s^2}$ tezlanish bilan ko'tarilayotgan liftda tarozi ustida turibdi. Tarozi nechani ko'rsatadi?`), g: fig.fbd([{ a: 90, l: 92, t: '$F_N$', c: 'f' }, { a: 270, l: 72, t: '$mg$', c: 'f' }], { w: 200, h: 230 }), s: [
          t(r`A scale reads the normal force. Up is the direction of the acceleration, so $F_N-mg=ma$.`, r`Tarozi normal kuchni ko'rsatadi. Tezlanish yuqoriga, demak $F_N-mg=ma$.`),
          r`$F_N=m(g+a)=60(9.8+2.0)=708\ \mathrm N$`,
          t(r`That's 20% more than $mg=588$ N. If the elevator moved up at *constant* speed, the scale would read exactly 588 N.`, r`Bu $mg=588$ N dan 20% ko'p. Lift *o'zgarmas* tezlik bilan ko'tarilganda tarozi aynan 588 N ko'rsatardi.`)] },
      ] },
      { id: 'connected', t: t('Connected objects', "Bog'langan jismlar"), k: ['m2.5', 'm2.3'], q: ['f.atwood', 'f.tableT'], b: [
        t(r`Objects tied together share one size of acceleration. You can take them all as one system, where the tension is internal and drops out, or one at a time, where the tension shows up. Use the first to find $a$ and the second to find $F_T$.`, r`Bir-biriga bog'langan jismlarning tezlanish moduli bir xil. Ularning hammasini bitta sistema deb olish mumkin, unda taranglik ichki kuch bo'lib, yo'qoladi. Yoki har birini alohida olish mumkin, unda taranglik qatnashadi. $a$ ni topish uchun birinchisidan, $F_T$ ni topish uchun ikkinchisidan foydalaning.`),
        { lab: 'pulley', layers: ['F'], show: { F: true }, reads: [], missions: ['tension'], say: t('With [[m1]] on one side and [[m2]] on the other, they accelerate at [[=a]] and the string pulls with [[=T]].', "Bir tomonda [[m1]], ikkinchi tomonda [[m2]] bo'lsa, tezlanish [[=a]], ipning tarangligi [[=T]] bo'ladi."), vals: { a: p => F(G * Math.abs(p.m2 - p.m1) / (p.m1 + p.m2), 2) + ' m/s²', T: p => F(2 * p.m1 * p.m2 * G / (p.m1 + p.m2), 1) + ' N' } },
        { ex: t(r`Block $m_1$ sits on a frictionless table, tied by a string over a light pulley to a hanging block $m_2$. Find the acceleration and the tension.`, r`$m_1$ blok ishqalanishsiz stolda turibdi va yengil blok (pulley) orqali osilgan $m_2$ yuk bilan bog'langan. Tezlanish va ip tarangligini toping.`), g: fig.table('$m_1$', '$m_2$'), s: [
          t(r`Both blocks as one system: the only force along the motion from outside is $m_2g$, and it accelerates both masses. So $a=\dfrac{m_2g}{m_1+m_2}$.`, r`Ikkala jism bitta sistema: harakat yo'nalishidagi yagona tashqi kuch $m_2g$, u ikkala massani tezlashtiradi. Demak $a=\dfrac{m_2g}{m_1+m_2}$.`),
          t(r`Now block 1 alone: tension is the only horizontal force, so $F_T=m_1a=\dfrac{m_1m_2g}{m_1+m_2}$.`, r`Endi faqat birinchi blok: gorizontal kuch faqat taranglik, demak $F_T=m_1a=\dfrac{m_1m_2g}{m_1+m_2}$.`),
          t(r`Check a limit: if $m_1$ is tiny, $a\to g$ and $F_T\to 0$, which is free fall. Good.`, r`Chegaraviy holni tekshiramiz: $m_1$ juda kichik bo'lsa, $a\to g$ va $F_T\to 0$, ya'ni erkin tushish. To'g'ri.`)] },
        { trap: t(r`The tension is *not* $m_2g$ while the block accelerates. If it were, the hanging block would have no net force and wouldn't speed up.`, r`Jism tezlanayotganda taranglik $m_2g$ ga teng *emas*. Teng bo'lganida osilgan yukka ta'sir qiluvchi natijaviy kuch nol bo'lib, u tezlashmas edi.`) },
      ] },
      { id: 'friction', t: t('Friction and ramps', 'Ishqalanish va qiya tekislik'), k: ['m2.7', 'm2.5'], q: ['f.ramp', 'f.frstatic'], b: [
        t(r`**Kinetic friction** acts while surfaces slide, always against the sliding, with a fixed size. **Static friction** acts while they don't, and it matches whatever is trying to start the slide, up to a maximum.`, r`**Sirpanish ishqalanishi** (kinetic friction) sirtlar sirpanayotganda ta'sir qiladi, doim sirpanishga qarshi va kattaligi o'zgarmas. **Tinchlikdagi ishqalanish** (static friction) sirpanish yo'qligida ta'sir qiladi va jismni siljitmoqchi bo'lgan kuchga teng bo'lib boradi, lekin ma'lum chegaragacha.`),
        { f: [r`F_{f,k}=\mu_kF_N\qquad F_{f,s}\le\mu_sF_N`], n: t('Neither depends on the area in contact or on the speed.', "Ikkalasi ham tegish yuzasiga va tezlikka bog'liq emas.") },
        t(r`On a ramp, tilt your axes. Gravity splits into $mg\sin\theta$ down the slope and $mg\cos\theta$ into it, so $F_N=mg\cos\theta$.`, r`Qiya tekislikda o'qlarni ham burib oling. Og'irlik kuchi qiyalik bo'ylab pastga $mg\sin\theta$ va sirtga qarab $mg\cos\theta$ ga ajraladi, demak $F_N=mg\cos\theta$.`),
        { lab: 'incline', layers: ['c'], show: { c: true }, reads: [], graphs: [0], missions: ['mass', 'drop'], ahead: 0.01, say: t('Tilt the ramp to [[ang]]. With static coefficient [[us]] and kinetic [[uk]], the block [[=what]].', "Tekislikni [[ang]] ga qiyalating. Tinchlikdagi koeffitsiyent [[us]], sirpanishdagi [[uk]] bo'lsa, blok [[=what]]."), vals: { what: p => { const T = Math.tan(p.ang * FB.RAD); return T <= p.us ? t('stays put', "joyida turadi") : t('slides with ', "sirpanadi, tezlanishi ") + F(G * (Math.sin(p.ang * FB.RAD) - Math.min(p.uk, p.us) * Math.cos(p.ang * FB.RAD)), 2) + ' m/s²'; } } },
        { ex: t(r`A $20\ \mathrm{kg}$ crate is pulled across the floor by a $100\ \mathrm N$ rope that points $30^\circ$ above the horizontal. With $\mu_k=0.30$, find its acceleration.`, r`$20\ \mathrm{kg}$ li yashik gorizontdan $30^\circ$ yuqoriga yo'nalgan arqon bilan $100\ \mathrm N$ kuch ostida pol bo'ylab tortilmoqda. $\mu_k=0.30$ bo'lsa, tezlanishini toping.`), s: [
          t(r`Vertically nothing accelerates: $F_N+100\sin30^\circ=mg$, so $F_N=196-50=146$ N. The rope holds up part of the weight.`, r`Vertikal yo'nalishda tezlanish yo'q: $F_N+100\sin30^\circ=mg$, demak $F_N=196-50=146$ N. Arqon og'irlikning bir qismini ko'tarib turibdi.`),
          r`$F_f=\mu_kF_N=0.30(146)=43.8\ \mathrm N$`,
          t(r`Horizontally: $a=\dfrac{100\cos30^\circ-43.8}{20}=2.1\ \mathrm{m/s^2}$.`, r`Gorizontal: $a=\dfrac{100\cos30^\circ-43.8}{20}=2.1\ \mathrm{m/s^2}$.`)] },
        { gym: 'fbd', id: 'ramp' },
        { trap: t(r`Static friction isn't always $\mu_sF_N$. That's only its limit. Push a heavy box with 10 N and it doesn't move: friction is 10 N, however large $\mu_sF_N$ is.`, r`Tinchlikdagi ishqalanish har doim $\mu_sF_N$ ga teng emas. Bu faqat uning chegarasi. Og'ir yashikni 10 N bilan itarsangiz va u siljimasa, $\mu_sF_N$ qancha katta bo'lmasin, ishqalanish 10 N ga teng.`) },
      ] },
      { id: 'gravity', t: t('Gravity', 'Gravitatsiya'), k: ['m2.6'], b: [
        t(r`Every two masses attract. For spheres, measure $r$ between *centers*.`, r`Har qanday ikki massa bir-birini tortadi. Sharlar uchun $r$ ularning *markazlari* orasidan o'lchanadi.`),
        { f: [r`|\vec F_g|=G\frac{m_1m_2}{r^2}`, r`g=\frac{GM}{r^2}`], n: t('g is the gravitational field: the force on each kilogram. The second form isn’t on the sheet, but it’s just F/m.', "g gravitatsion maydon kuchlanganligi, ya'ni har kilogrammga to'g'ri keladigan kuch. Ikkinchi ko'rinish varaqda yo'q, lekin u shunchaki F/m.") },
        { ex: t(r`How strong is gravity at a height above the Earth equal to the Earth's own radius?`, r`Yer sirtidan Yer radiusiga teng balandlikda erkin tushish tezlanishi qancha?`), s: [
          t(r`The distance to the center is now $2R$, twice what it is at the surface.`, r`Markazgacha masofa endi $2R$, sirtdagidan ikki marta katta.`),
          t(r`Force goes as $1/r^2$, so $g$ is $\tfrac14$ of its surface value: about $2.5\ \mathrm{m/s^2}$. It hasn't gone away.`, r`Kuch $1/r^2$ ga proporsional, demak $g$ sirtdagi qiymatining $\tfrac14$ qismi: taxminan $2.5\ \mathrm{m/s^2}$. U yo'qolib ketmagan.`)] },
        { trap: t(r`Astronauts float because they and their station are *falling together* around the Earth, not because gravity is zero. At 400 km up, $g$ is still about $8.7\ \mathrm{m/s^2}$. With no normal force, nothing feels heavy.`, r`Kosmonavtlar gravitatsiya nol bo'lgani uchun emas, stansiya bilan birga Yer atrofida *tushayotgani* uchun muallaq turadi. 400 km balandlikda ham $g$ taxminan $8.7\ \mathrm{m/s^2}$. Normal kuch yo'q, shuning uchun og'irlik sezilmaydi.`) },
        { calc: t(r`Newton's shell theorem: a uniform shell pulls on things outside as if all its mass were at the center, and doesn't pull at all on things inside. So at radius $r<R$ in a uniform sphere, only the mass closer in counts: $M_{in}=M\dfrac{r^3}{R^3}$, and $F=\dfrac{GMm}{R^3}\,r$, growing in proportion to $r$.`, r`Nyutonning qobiq teoremasi (shell theorem): bir jinsli qobiq tashqaridagi jismni go'yo butun massasi markazda turgandek tortadi, ichidagi jismni esa umuman tortmaydi. Demak bir jinsli sharning ichida, $r<R$ da, faqat undan ichkaridagi massa hisobga olinadi: $M_{in}=M\dfrac{r^3}{R^3}$ va $F=\dfrac{GMm}{R^3}\,r$, ya'ni $r$ ga proporsional ortadi.`) },
      ] },
      { id: 'springs', t: t('Springs', 'Prujinalar'), k: ['m2.8'], b: [
        t(r`An ideal spring pulls or pushes back in proportion to how far it is stretched or compressed from its natural length. The **spring constant** $k$ says how stiff it is, in newtons per meter.`, r`Ideal prujina tabiiy uzunligidan qancha cho'zilgan yoki siqilgan bo'lsa, shunga proporsional kuch bilan orqaga tortadi yoki itaradi. **Bikrlik** (spring constant) $k$ uning qanchalik qattiqligini nyuton bo'lingan metrda ko'rsatadi.`),
        { f: r`\vec F_s=-k\,\Delta\vec x`, n: t('The minus sign says the force points back toward the natural length. For sizes, use k|Δx|.', "Minus ishorasi kuch tabiiy uzunlikka qarab yo'nalganini bildiradi. Moduli uchun k|Δx| dan foydalaning.") },
        { ex: t('The graph shows the force needed to stretch a spring. What is its spring constant, and how far does it stretch with a 0.50 kg mass hanging at rest from it?', "Grafik prujinani cho'zish uchun kerak bo'lgan kuchni ko'rsatadi. Prujina bikrligi qancha? Unga 0.50 kg yuk osib qo'yilsa va u tinch tursa, prujina qancha cho'ziladi?"), g: fig.graph({ w: 360, h: 220, x: [0, 10, 2], y: [0, 8, 2], xl: 'stretch (cm)', yl: 'Force (N)', lines: [{ p: [[0, 0], [10, 7]], c: 'f' }], dots: [[2, 1.4], [4, 2.8], [6, 4.2], [8, 5.6]] }), s: [
          t(r`$k$ is the slope, with the stretch in *meters*: $k=\dfrac{7.0\ \mathrm N}{0.10\ \mathrm m}=70\ \mathrm{N/m}$.`, r`$k$ — qiyalik, cho'zilish esa *metrda* olinadi: $k=\dfrac{7.0\ \mathrm N}{0.10\ \mathrm m}=70\ \mathrm{N/m}$.`),
          t(r`At rest the forces balance: $k\,\Delta x=mg$, so $\Delta x=\dfrac{0.50(9.8)}{70}=0.070$ m.`, r`Tinch holatda kuchlar muvozanatda: $k\,\Delta x=mg$, demak $\Delta x=\dfrac{0.50(9.8)}{70}=0.070$ m.`)] },
        { only: ['cm'], f: [r`k_{\parallel}=k_1+k_2`, r`\frac{1}{k_{\text{s}}}=\frac1{k_1}+\frac1{k_2}`], n: t('Side by side, both springs share the load and the pair is stiffer. End to end, each carries the full force and stretches, so the pair is softer than either. Not on the sheet.', "Yonma-yon (parallel) ulansa, yuk ikkalasiga bo'linadi va juftlik qattiqroq bo'ladi. Ketma-ket ulansa, har biri to'liq kuchni ko'tarib cho'ziladi, shuning uchun juftlik har biridan yumshoqroq bo'ladi. Varaqda yo'q.") },
      ] },
      { id: 'drag', only: ['cm'], t: t('Drag and terminal speed', 'Muhit qarshiligi va chegaraviy tezlik'), k: ['m2.R'], b: [
        t(r`A resistive force grows with speed. Drop something in a fluid and it speeds up less and less, until drag balances gravity. From then on it falls at **terminal speed**.`, r`Muhit qarshiligi (resistive force) tezlik bilan birga ortadi. Suyuqlik yoki havoga tashlangan jism borgan sari sekinroq tezlashadi va nihoyat qarshilik og'irlik kuchini muvozanatlaydi. Shundan keyin jism **chegaraviy tezlik** (terminal speed) bilan tushadi.`),
        { lab: 'terminal', controls: [], reads: [], missions: ['fast', 'mass'], ahead: 12, say: t('A [[m]] ball in a fluid with b = [[b]] approaches [[=vT]], with a time constant of [[=tau]].', "[[m]] li shar b = [[b]] bo'lgan muhitda [[=vT]] tezlikka yaqinlashadi, vaqt doimiysi [[=tau]]."), vals: { vT: p => F(p.m * G / p.b, 2) + ' m/s', tau: p => F(p.m / p.b, 2) + ' s' } },
        { ex: t(r`A mass $m$ is released from rest with drag $F=bv$. Derive $v(t)$.`, r`$m$ massali jism tinch holatdan qo'yib yuborildi, muhit qarshiligi $F=bv$. $v(t)$ ni keltirib chiqaring.`), s: [
          t(r`Newton's second law, with down positive: $m\dfrac{dv}{dt}=mg-bv$.`, r`Nyutonning ikkinchi qonuni, pastga yo'nalish musbat: $m\dfrac{dv}{dt}=mg-bv$.`),
          t(r`Separate the variables: $\displaystyle\int_0^v\frac{dv'}{mg-bv'}=\int_0^t\frac{dt'}{m}$.`, r`O'zgaruvchilarni ajratamiz: $\displaystyle\int_0^v\frac{dv'}{mg-bv'}=\int_0^t\frac{dt'}{m}$.`),
          r`$-\dfrac1b\ln\dfrac{mg-bv}{mg}=\dfrac tm$`,
          r`$v(t)=\dfrac{mg}{b}\left(1-e^{-bt/m}\right)$`,
          t(r`Check both ends: at $t=0$, $v=0$. After a long time, $v\to mg/b$, which is where $bv=mg$.`, r`Ikkala chetini tekshiramiz: $t=0$ da $v=0$. Uzoq vaqtdan keyin $v\to mg/b$, bu aynan $bv=mg$ bo'ladigan tezlik.`)] },
        { trap: t(r`You can find the terminal speed without solving anything: set the acceleration to zero. For $F=cv^2$, that gives $v_T=\sqrt{mg/c}$.`, r`Chegaraviy tezlikni tenglama yechmasdan ham topish mumkin: tezlanishni nolga tenglang. $F=cv^2$ uchun bu $v_T=\sqrt{mg/c}$ ni beradi.`) },
      ] },
      { id: 'circular', t: t('Circular motion', "Aylana bo'ylab harakat"), k: ['m2.C', 'm2.6'], q: ['f.looptop', 'f.string'], b: [
        t(r`Moving in a circle at constant speed is still accelerating, because the direction of the velocity keeps changing. The acceleration points to the center.`, r`Aylana bo'ylab o'zgarmas tezlik moduli bilan harakat ham tezlanuvchan harakatdir, chunki tezlikning yo'nalishi doim o'zgarib turadi. Tezlanish markazga yo'nalgan.`),
        { f: [r`a_c=\frac{v^2}{r}`, r`\sum F_{\text{in}}=\frac{mv^2}{r}`.replace('in}', t('in', 'markazga') + '}'), r`T=\frac{2\pi r}{v}=\frac1f`] },
        t(r`Some real force has to point inward: a string's tension, friction on a curve, the normal force in a loop, gravity in orbit. Add up the forces along the radius, call inward positive, and set the sum equal to $mv^2/r$.`, r`Markazga qaragan haqiqiy kuch bo'lishi shart: ipning tarangligi, burilishdagi ishqalanish, halqadagi normal kuch, orbitadagi gravitatsiya. Radius bo'ylab kuchlarni qo'shing, markazga yo'nalishni musbat deb oling va yig'indini $mv^2/r$ ga tenglang.`),
        { gym: 'fbd', id: 'looptop' },
        { ex: t('What is the least speed a car needs at the top of a vertical loop of radius 6.0 m to stay on the track?', "Radiusi 6.0 m bo'lgan vertikal halqaning eng yuqori nuqtasida aravacha rels ustida qolishi uchun eng kamida qanday tezlik kerak?"), s: [
          t(r`At the top gravity and the normal force both point down, toward the center: $mg+F_N=\dfrac{mv^2}{r}$.`, r`Tepada og'irlik kuchi ham, normal kuch ham pastga, ya'ni markazga yo'nalgan: $mg+F_N=\dfrac{mv^2}{r}$.`),
          t(r`Slower means less $F_N$. The limit is $F_N=0$, just losing contact: $v=\sqrt{gr}=\sqrt{9.8(6.0)}=7.7$ m/s.`, r`Tezlik kamaysa, $F_N$ ham kamayadi. Chegara $F_N=0$, ya'ni rels bilan aloqa uzilish arafasida: $v=\sqrt{gr}=\sqrt{9.8(6.0)}=7.7$ m/s.`)] },
        { trap: t(r`"Centripetal force" isn't one more arrow for the diagram. It's the name for the sum of the real forces toward the center. And there's no outward force: let go of the string and the ball leaves along the *tangent*.`, r`"Markazga intilma kuch" (centripetal force) diagrammaga qo'shiladigan yana bir strelka emas. U haqiqiy kuchlarning markazga yo'nalgan yig'indisining nomi. Tashqariga itaruvchi kuch ham yo'q: ip uzilsa, shar *urinma* bo'ylab uchib ketadi.`) },
        t(r`**Orbits.** For a circular orbit gravity is the whole net force, so $\dfrac{GMm}{r^2}=\dfrac{mv^2}{r}$. The satellite's own mass cancels.`, r`**Orbitalar.** Aylana orbitada butun natijaviy kuch gravitatsiyadan iborat, demak $\dfrac{GMm}{r^2}=\dfrac{mv^2}{r}$. Yo'ldoshning o'z massasi qisqarib ketadi.`),
        { f: [r`v=\sqrt{\frac{GM}{r}}\qquad T^2=\frac{4\pi^2}{GM}\,r^3`], n: t('Higher orbits are slower and take longer.', "Orbita balandroq bo'lsa, tezlik kichikroq, davr kattaroq.") },
        { lab: 'orbit', layers: ['v', 'F'], show: { v: true, F: true }, missions: ['circle'], ahead: 30, say: t('Released [[r0]] from the center at [[v0]]. A circle here needs [[=v]].', "Markazdan [[r0]] masofada [[v0]] tezlik bilan qo'yib yuborildi. Bu yerda aylana orbita uchun [[=v]] kerak."), vals: { v: p => F(Math.sqrt(398600 / p.r0), 2) + ' km/s' } },
        { calc: t(r`If the speed changes too, there's a tangential part $a_T=\dfrac{dv}{dt}$ along the motion, perpendicular to $a_c$. The total is $a=\sqrt{a_c^2+a_T^2}$, and it no longer points to the center.`, r`Tezlik moduli ham o'zgarsa, harakat bo'ylab yo'nalgan urinma qismi $a_T=\dfrac{dv}{dt}$ paydo bo'ladi, u $a_c$ ga perpendikulyar. To'liq tezlanish $a=\sqrt{a_c^2+a_T^2}$, u endi markazga qarab turmaydi.`) },
      ] },
    ],
  }));
})(typeof globalThis !== 'undefined' ? globalThis : this);

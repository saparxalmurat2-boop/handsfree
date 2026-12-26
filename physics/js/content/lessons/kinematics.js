(function (root) {
  'use strict';
  const FB = root.FB, r = String.raw, G = FB.G, F = FB.fixed, fig = FB.fig;
  const fall = (p, g = p.g) => { const vy = p.v0 * Math.sin(p.ang * FB.RAD); return (vy + Math.sqrt(vy * vy + 2 * g * p.h)) / g; };

  FB.addLesson('kinematics', t => ({
    blurb: t('How to describe motion with numbers, graphs, and equations.', "Harakatni sonlar, grafiklar va formulalar bilan tasvirlash."),
    sections: [
      { id: 'vectors', t: t('Position, displacement, and vectors', "Koordinata, ko'chish va vektorlar"), k: ['m1.1', 'm1.2'], b: [
        t(r`Choose an origin and a positive direction first. **Position** $x$ says where something is. **Displacement** $\Delta x=x-x_0$ says how far, and which way, it ended up from where it started. **Distance** adds up every step and never shrinks. Walk 3 m east and 3 m back: the distance is 6 m, the displacement zero.

Quantities with only a size are **scalars**: distance, speed, time, mass, energy. Quantities with a size and a direction are **vectors**: displacement, velocity, acceleration, force. In one dimension a plus or minus sign is all the direction you need. In two, use components.`,
          r`Avval sanoq boshini va musbat yo'nalishni tanlang. **Koordinata** (position) $x$ jism qayerda turganini bildiradi. **Ko'chish** (displacement) $\Delta x=x-x_0$ jism boshlang'ich nuqtadan qancha va qaysi tomonga siljiganini ko'rsatadi. **Yo'l** (distance) esa har bir qadamni qo'shib boradi va hech qachon kamaymaydi. 3 m sharqqa, keyin 3 m orqaga yuring: yo'l 6 m, ko'chish nolga teng.

Faqat son qiymati bor kattaliklar **skalyar** deyiladi: yo'l, vaqt, massa, energiya. Son qiymati va yo'nalishi bor kattaliklar **vektor** deyiladi: ko'chish, tezlik, tezlanish, kuch. Bir o'lchamda yo'nalishni plyus yoki minus ishorasi ko'rsatadi. Ikki o'lchamda esa proyeksiyalar (components) kerak bo'ladi.`),
        { lab: 'vectors', layers: ['c', 't'], show: { c: true }, reads: [2, 3], missions: ['range'], note: t('Drag the tip of either arrow.', "Istalgan strelkaning uchini suring.") },
        { f: [r`A_x=A\cos\theta\qquad A_y=A\sin\theta`, r`A=\sqrt{A_x^2+A_y^2}`], n: t('With θ measured from the x axis. To add vectors, add their x components, add their y components, then put the two sums together.', "Bu yerda θ burchak x o'qidan o'lchanadi. Vektorlarni qo'shish uchun x proyeksiyalarni alohida, y proyeksiyalarni alohida qo'shib, keyin ikkala yig'indini birlashtiring.") },
        { trap: t(r`Cosine doesn't belong to $x$ and sine to $y$. The component *next to* the angle gets the cosine. If the angle is given from the vertical, the two swap.`, r`Kosinus doim $x$ ga, sinus doim $y$ ga tegishli emas. Burchakka *yopishgan* proyeksiya kosinus oladi. Burchak vertikaldan berilgan bo'lsa, ular o'rin almashadi.`) },
        { calc: t(r`Vectors on the C exams are often written with unit vectors: $\vec r=x\,\hat\imath+y\,\hat\jmath+z\,\hat k$. Differentiate or integrate each component on its own.`, r`C imtihonlarida vektorlar ko'pincha birlik vektorlar bilan yoziladi: $\vec r=x\,\hat\imath+y\,\hat\jmath+z\,\hat k$. Har bir proyeksiyadan alohida hosila yoki integral olinadi.`) },
      ] },
      { id: 'rates', t: t('Velocity and acceleration', "Tezlik va tezlanish"), k: ['m1.2'], b: [
        t(r`**Velocity** is how fast position changes, and **acceleration** is how fast velocity changes. Both have a direction.`, r`**Tezlik** (velocity) koordinata qanchalik tez o'zgarishini, **tezlanish** (acceleration) esa tezlik qanchalik tez o'zgarishini bildiradi. Ikkalasining ham yo'nalishi bor.`),
        { f: [r`\vec v_{avg}=\frac{\Delta\vec x}{\Delta t}\qquad \vec a_{avg}=\frac{\Delta\vec v}{\Delta t}`], n: t('Average speed is different: total distance over total time.', "O'rtacha yo'l tezligi (average speed) boshqa narsa: umumiy yo'lning umumiy vaqtga nisbati.") },
        t('Throw a ball straight up and watch the two arrows. The velocity shrinks, flips, and grows. The acceleration never changes.', "Koptokni tik yuqoriga oting va ikkita strelkaga qarang. Tezlik kamayadi, ishorasini almashtiradi va yana ortadi. Tezlanish esa umuman o'zgarmaydi."),
        { lab: 'projectile', p: { ang: 90, v0: 14 }, layers: ['v', 'a'], show: { a: true, c: false }, graphs: [1], say: t('Thrown up at [[v0]], it climbs [[=top]] and is back after [[=t]].', "[[v0]] tezlik bilan yuqoriga otilgan koptok [[=top]] ko'tariladi va [[=t]] dan keyin qaytib tushadi."), vals: { top: p => F(p.v0 * p.v0 / 2 / G, 1) + ' m', t: p => F(2 * p.v0 / G, 1) + ' s' } },
        { trap: t(r`At the top the velocity is zero for an instant, but the acceleration is still $9.8\ \mathrm{m/s^2}$ downward. If it were zero too, the ball would hang there.

And a negative acceleration doesn't mean "slowing down". An object slows when $a$ and $v$ have *opposite* signs, and speeds up when they match.`, r`Eng yuqori nuqtada tezlik bir lahza nolga teng, lekin tezlanish baribir pastga yo'nalgan $9.8\ \mathrm{m/s^2}$. Agar u ham nol bo'lsa, koptok havoda osilib qolardi.

Manfiy tezlanish "sekinlashish" degani ham emas. $a$ va $v$ ishoralari *qarama-qarshi* bo'lsa jism sekinlashadi, bir xil bo'lsa tezlashadi.`) },
      ] },
      { id: 'graphs', t: t('Reading motion graphs', "Harakat grafiklarini o'qish"), k: ['m1.3'], b: [
        t(r`Three graphs tell the same story: position, velocity, and acceleration against time. Two rules connect them.

- **Slope goes down the list.** The slope of $x(t)$ is $v$. The slope of $v(t)$ is $a$.
- **Area goes back up.** The area under $v(t)$ is the displacement. The area under $a(t)$ is the change in velocity. Area below the axis counts as negative.`, r`Bitta harakatni uchta grafik bilan tasvirlash mumkin: koordinata, tezlik va tezlanishning vaqtga bog'liqligi. Ularni ikkita qoida bog'laydi.

- **Qiyalik (slope) pastga olib boradi.** $x(t)$ ning qiyaligi $v$ ga, $v(t)$ ning qiyaligi $a$ ga teng.
- **Yuza (area) yuqoriga qaytaradi.** $v(t)$ ostidagi yuza ko'chishga, $a(t)$ ostidagi yuza tezlik o'zgarishiga teng. O'qdan pastdagi yuza manfiy hisoblanadi.`),
        { lab: 'graphs', graphs: [0, 1], reads: [], missions: ['back'], note: t('Drag the points of the velocity graph and press play.', "Tezlik grafigining nuqtalarini suring va boshlash tugmasini bosing.") },
        { ex: t('Find the displacement between 0 and 8 s, and the acceleration at 6 s.', "0 dan 8 s gacha bo'lgan ko'chishni va 6 s dagi tezlanishni toping."), g: fig.graph({ w: 380, x: [0, 8, 2], y: [-4, 8, 4], xl: 'time (s)', yl: 'Velocity (m/s)', lines: [{ p: [[0, 6], [4, 6], [8, -2]], c: 'v' }], area: [{ p: [[0, 0], [0, 6], [4, 6], [7, 0]], c: 'v' }, { p: [[7, 0], [8, -2], [8, 0]], c: 'f' }] }), s: [
          t(r`The displacement is the area. From 0 to 4 s it's a rectangle: $6\times 4=24$ m.`, r`Ko'chish yuzaga teng. 0 dan 4 s gacha to'g'ri to'rtburchak: $6\times 4=24$ m.`),
          t(r`From 4 to 7 s, a triangle: $\tfrac12(3)(6)=9$ m. From 7 to 8 s, one below the axis: $-\tfrac12(1)(2)=-1$ m.`, r`4 dan 7 s gacha uchburchak: $\tfrac12(3)(6)=9$ m. 7 dan 8 s gacha o'qdan pastdagi uchburchak: $-\tfrac12(1)(2)=-1$ m.`),
          t(r`Total: $24+9-1=32$ m.`, r`Jami: $24+9-1=32$ m.`),
          t(r`The acceleration is the slope of that last line: $\frac{-2-6}{8-4}=-2\ \mathrm{m/s^2}$. It's the same at every moment of the line, including the instant the velocity crosses zero.`, r`Tezlanish oxirgi chiziqning qiyaligi: $\frac{-2-6}{8-4}=-2\ \mathrm{m/s^2}$. U shu chiziqning hamma nuqtasida bir xil, tezlik noldan o'tadigan lahzada ham.`)] },
        { trap: t(r`A velocity graph sloping down can mean *speeding up*. Below the axis, moving away from zero is getting faster, in the negative direction.`, r`Pastga ketayotgan tezlik grafigi *tezlashishni* ham bildirishi mumkin. O'qdan pastda noldan uzoqlashish manfiy yo'nalishda tezlashish demakdir.`) },
      ] },
      { id: 'const', t: t('Constant acceleration', "O'zgarmas tezlanish"), k: ['m1.3', 'm1.2'], b: [
        t('When the acceleration is constant, three equations cover everything. Each one leaves something out, so pick the one that is missing the quantity you neither know nor need.', "Tezlanish o'zgarmas bo'lsa, uchta formula hamma narsani qamrab oladi. Har birida bitta kattalik yo'q, shuning uchun siz bilmaydigan va sizga kerak bo'lmagan kattalik qatnashmaganini tanlang."),
        { f: [r`v_x=v_{x0}+a_xt`, r`x=x_0+v_{x0}t+\tfrac12a_xt^2`, r`v_x^2=v_{x0}^2+2a_x(x-x_0)`], n: t('The first has no position, the second no final velocity, the third no time. All three are on the exam’s equation sheet.', "Birinchisida koordinata, ikkinchisida oxirgi tezlik, uchinchisida vaqt yo'q. Uchalasi ham imtihondagi formulalar varag'ida bor.") },
        t(r`**Free fall** is the most common case. With only gravity acting, everything accelerates downward at $g=9.8\ \mathrm{m/s^2}$, whatever its mass.`, r`Eng ko'p uchraydigan hol — **erkin tushish** (free fall). Faqat og'irlik kuchi ta'sir qilsa, massasi qanday bo'lishidan qat'i nazar hamma jism pastga $g=9.8\ \mathrm{m/s^2}$ tezlanish bilan tushadi.`),
        { lab: 'projectile', p: { v0: 0, h: 20, ang: 0 }, ahead: 30, graphs: [0, 1], say: t('Dropped from [[h]] on [[g]], it lands after [[=t]], moving at [[=v]].', "[[g]] sharoitida [[h]] balandlikdan tashlansa, [[=t]] da yerga yetadi va [[=v]] tezlikka erishadi."), vals: { t: p => F(Math.sqrt(2 * p.h / p.g), 2) + ' s', v: p => F(Math.sqrt(2 * p.h * p.g), 1) + ' m/s' } },
        { ex: t('A car moving at 24 m/s brakes evenly and stops in 48 m. Find its acceleration and the time it takes.', "24 m/s tezlik bilan ketayotgan avtomobil tekis tormozlanib, 48 m da to'xtadi. Tezlanishi va to'xtash vaqtini toping."), s: [
          t(r`No time is given or asked for first, so use the third equation: $0=24^2+2a(48)$.`, r`Avval vaqt berilmagan va so'ralmagan, shuning uchun uchinchi formula: $0=24^2+2a(48)$.`),
          r`$a=-\dfrac{576}{96}=-6.0\ \mathrm{m/s^2}$.`,
          t(r`Now the first equation gives the time: $0=24-6t$, so $t=4.0$ s. As a check, the average speed is 12 m/s, and $12\times 4=48$ m.`, r`Endi birinchi formuladan vaqt topiladi: $0=24-6t$, ya'ni $t=4.0$ s. Tekshiramiz: o'rtacha tezlik 12 m/s, $12\times 4=48$ m.`)] },
        { trap: t('These equations need one constant acceleration from start to finish. If it changes partway (an engine cuts out, a ball lands), split the motion there and start again with the new values.', "Bu formulalar boshidan oxirigacha bitta o'zgarmas tezlanishni talab qiladi. Tezlanish yo'lda o'zgarsa (dvigatel o'chsa, koptok yerga tegsa), harakatni o'sha joyda bo'ling va yangi qiymatlar bilan qaytadan boshlang.") },
      ] },
      { id: 'calc', only: ['cm'], t: t('When the acceleration changes', "Tezlanish o'zgaruvchan bo'lganda"), k: ['m1.3', 'm1.2'], q: ['k.poly', 'k.ramp'], b: [
        t(r`Slope and area become derivative and integral. This is the version to use whenever $a$ depends on time, position, or speed.`, r`Qiyalik va yuza o'rnini hosila va integral egallaydi. $a$ vaqtga, koordinataga yoki tezlikka bog'liq bo'lsa, shu ko'rinishdan foydalaniladi.`),
        { f: [r`v=\frac{dx}{dt}\qquad a=\frac{dv}{dt}=v\frac{dv}{dx}`, r`\Delta x=\int_{t_1}^{t_2}v\,dt\qquad \Delta v=\int_{t_1}^{t_2}a\,dt`], n: t('The form a = v dv/dx is not on the sheet. It helps when the acceleration is given as a function of position.', "a = v dv/dx ko'rinishi varaqda yo'q. Tezlanish koordinataning funksiyasi sifatida berilganda yordam beradi.") },
        { ex: t(r`A particle starts from rest at the origin with $a(t)=6-2t$ (SI units). When does it reach its greatest speed on the way out, and where is it then?`, r`Zarra sanoq boshida tinch holatdan $a(t)=6-2t$ tezlanish bilan harakat boshlaydi (SI birliklarida). U oldinga ketayotganda qachon eng katta tezlikka erishadi va o'shanda qayerda bo'ladi?`), s: [
          t(r`The speed is greatest where $a=dv/dt=0$: $6-2t=0$, so $t=3$ s.`, r`Tezlik $a=dv/dt=0$ bo'lganda eng katta: $6-2t=0$, ya'ni $t=3$ s.`),
          t(r`Integrate once: $v(t)=\int_0^t(6-2t')\,dt'=6t-t^2$, so $v(3)=9$ m/s.`, r`Bir marta integrallaymiz: $v(t)=\int_0^t(6-2t')\,dt'=6t-t^2$, demak $v(3)=9$ m/s.`),
          t(r`Integrate again: $x(t)=3t^2-\tfrac13t^3$, so $x(3)=27-9=18$ m.`, r`Yana integrallaymiz: $x(t)=3t^2-\tfrac13t^3$, demak $x(3)=27-9=18$ m.`)] },
        { trap: t(r`Don't put a changing acceleration into $x=x_0+v_0t+\tfrac12at^2$. That formula came from integrating a *constant*.`, r`O'zgaruvchan tezlanishni $x=x_0+v_0t+\tfrac12at^2$ ga qo'ymang. Bu formula *o'zgarmas* tezlanishni integrallashdan chiqqan.`) },
      ] },
      { id: 'relative', t: t('Relative motion', 'Nisbiy harakat'), k: ['m1.4'], b: [
        t(r`Every velocity is measured *relative to something*. When one observer moves past another, you can switch between them by adding velocities.`, r`Har qanday tezlik *biror narsaga nisbatan* o'lchanadi. Bir kuzatuvchi boshqasiga nisbatan harakatlansa, tezliklarni qo'shib biridan ikkinchisiga o'tish mumkin.`),
        { f: r`\vec v_{A/C}=\vec v_{A/B}+\vec v_{B/C}`, n: t('Read A/C as “A relative to C”. The inner letters match and drop out.', "A/C ni “A ning C ga nisbatan tezligi” deb o'qing. O'rtadagi bir xil harflar tushib qoladi.") },
        { lab: 'relative', p: { kind: 'drop', V: 4 }, controls: ['frame'], layers: ['v'], reads: [], missions: ['still', 'drop'], say: t('The train moves at [[V]]. Inside it: [[kind]].', "Poyezd [[V]] tezlik bilan ketmoqda. Uning ichida: [[kind]].") },
        t(r`Observers who move at constant velocity relative to each other disagree about velocities and paths, but they agree on the **acceleration**, so they agree on the forces. Those are *inertial* frames.`, r`Bir-biriga nisbatan o'zgarmas tezlik bilan harakatlanayotgan kuzatuvchilar tezlik va trayektoriya haqida har xil gapiradi, lekin **tezlanish** ikkalasida bir xil chiqadi, demak kuchlar ham bir xil. Bunday sanoq sistemalari *inersial* deyiladi.`),
        { only: ['cm'], lab: 'relative', p: { kind: 'boat', V: 2, u: 4 }, controls: ['frame'], layers: ['v'], reads: [0, 2], missions: ['boat', 'across'], ahead: 30, say: t('River [[V]], boat [[u]], pointed [[hd]] from straight across.', "Daryo [[V]], qayiq [[u]], to'g'ri kesib o'tish yo'nalishidan [[hd]] burilgan.") },
      ] },
      { id: 'proj', t: t('Projectiles', 'Otilgan jism harakati'), k: ['m1.5'], b: [
        t(r`A projectile is two motions at once, and they share nothing but the clock. **Sideways**, no force acts, so the velocity stays constant. **Vertically**, it's free fall. In the picture, the flashes are evenly spaced left to right and bunch up near the top.`, r`Otilgan jism (projectile) bir vaqtning o'zida ikkita harakat qiladi, ularning umumiy tomoni faqat vaqt. **Gorizontal** yo'nalishda kuch yo'q, shuning uchun tezlik o'zgarmaydi. **Vertikal** yo'nalishda esa erkin tushish. Rasmda chaqnashlar orasi gorizontal bo'yicha teng, eng yuqori nuqta yaqinida esa zichlashadi.`),
        { lab: 'projectile', ahead: 60, layers: ['v', 'c'], show: { c: true }, missions: ['pair', 'drop'], say: t('Launched at [[v0]] and [[ang]] from a height of [[h]], it rises to [[=top]] and lands [[=x]] away after [[=t]].', "[[h]] balandlikdan [[v0]] tezlik va [[ang]] burchak bilan otilgan jism [[=top]] gacha ko'tariladi va [[=t]] dan keyin [[=x]] uzoqqa tushadi."), vals: { top: p => F(p.h + (p.v0 * Math.sin(p.ang * FB.RAD)) ** 2 / 2 / p.g, 1) + ' m', t: p => F(fall(p), 2) + ' s', x: p => F(p.v0 * Math.cos(p.ang * FB.RAD) * fall(p), 1) + ' m' } },
        { f: [r`x=(v_0\cos\theta)\,t`, r`y=y_0+(v_0\sin\theta)\,t-\tfrac12gt^2`, r`v_y=v_0\sin\theta-gt`], n: t('Use the vertical motion to find the time. Then use the time in the horizontal one.', "Vaqtni vertikal harakatdan toping. Keyin shu vaqtni gorizontal harakatga qo'ying.") },
        { ex: t('A ball rolls off a 1.25 m high table at 3.0 m/s. How far from the table does it land, and how fast is it moving?', "Koptok 1.25 m balandlikdagi stoldan 3.0 m/s tezlik bilan dumalab tushdi. U stoldan qancha uzoqqa tushadi va qanday tezlik bilan uriladi?"), s: [
          t(r`Vertically it starts from rest: $1.25=\tfrac12(9.8)t^2$, so $t=0.505$ s. The 3.0 m/s plays no part in this.`, r`Vertikal yo'nalishda boshlang'ich tezlik nol: $1.25=\tfrac12(9.8)t^2$, demak $t=0.505$ s. 3.0 m/s bu yerda qatnashmaydi.`),
          t(r`Horizontally: $x=3.0\times 0.505=1.5$ m.`, r`Gorizontal: $x=3.0\times 0.505=1.5$ m.`),
          t(r`At landing $v_y=9.8\times 0.505=4.95$ m/s downward and $v_x$ is still 3.0 m/s, so $v=\sqrt{3.0^2+4.95^2}=5.8$ m/s.`, r`Tushish paytida $v_y=9.8\times 0.505=4.95$ m/s pastga, $v_x$ esa hali ham 3.0 m/s, demak $v=\sqrt{3.0^2+4.95^2}=5.8$ m/s.`)] },
        { trap: t(r`The shortcut $R=v_0^2\sin 2\theta/g$ works only when the landing height equals the launch height. It isn't on the sheet, and off a cliff it's wrong.`, r`$R=v_0^2\sin 2\theta/g$ qisqa formulasi faqat jism otilgan balandligiga qaytib tushganda ishlaydi. U formulalar varag'ida yo'q, jarlikdan otilganda esa noto'g'ri javob beradi.`) },
      ] },
    ],
  }));
})(typeof globalThis !== 'undefined' ? globalThis : this);

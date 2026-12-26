(function (root) {
  'use strict';
  const FB = root.FB, r = String.raw, F = FB.fixed, fig = FB.fig, { tx, ln, re, ar, svg } = fig;
  // Maxwell–Boltzmann speed distribution for nitrogen, scaled so the 300 K peak is 1
  const mb = T => v => { const a = 0.028 / (2 * 8.314 * T); return (a ** 1.5) * v * v * Math.exp(-a * v * v) / 0.000873; };
  const speeds = () => fig.graph({ w: 440, h: 230, x: [0, 1500, 500], y: [0, 1.2, 1.2], bare: true, xl: 'speed (m/s)', yl: 'Share of molecules', lines: [{ f: mb(300), c: 'x' }, { f: mb(900), c: 'f' }], notes: [[560, 0.98, '300 K', 'left'], [1010, 0.5, '900 K', 'left']], alt: 'Distribution of molecular speeds at two temperatures' });
  const loop = () => fig.graph({ w: 400, h: 250, x: [0, 8, 2], y: [0, 400, 100], xl: 'volume (L)', yl: 'Pressure (kPa)', area: [{ p: [[2, 100], [2, 300], [6, 300], [6, 100]], c: 'x' }], lines: [{ p: [[2, 100], [2, 300]], c: 'x', arrow: true }, { p: [[2, 300], [6, 300]], c: 'x', arrow: true }, { p: [[6, 300], [6, 100]], c: 'x', arrow: true }, { p: [[6, 100], [2, 100]], c: 'x', arrow: true }], dots: [[2, 100, 'A', -14, 14], [2, 300, 'B', -14, -6], [6, 300, 'C', 14, -6], [6, 100, 'D', 14, 14]], alt: 'A rectangular cycle on a pressure–volume graph' });
  const wall = svg(360, 150, re(130, 20, 90, 100, { f: 'var(--wash2)' }) + ln(130, 20, 130, 120, { w: 2 }) + ln(220, 20, 220, 120, { w: 2 }) + tx(64, 60, '$T_1$', { c: 'f' }) + tx(286, 60, '$T_2$', { c: 'x' }) + ar(96, 90, 256, 90, { c: 'f' }) + fig.dim(130, 136, 220, 136, '$L$') + tx(175, 52, '$k,\\ A$'), 'Heat passing through a wall of thickness L');

  FB.addLesson('thermo', t => ({
    blurb: t('Heat, work, and temperature, explained by billions of molecules bumping into things.', "Issiqlik, ish va temperatura: hammasini milliardlab molekulalarning to'qnashuvi tushuntiradi."),
    sections: [
      { id: 'kinetic', t: t('Molecules, temperature, and pressure', 'Molekulalar, temperatura va bosim'), k: ['t1'], b: [
        t(r`A gas pushes on its container because its molecules keep hitting the walls. Each hit is a tiny impulse. Add up billions of them per second and you get a steady **pressure**, $P=F_\perp/A$.`, r`Gaz idish devorlarini itaradi, chunki molekulalari devorga tinmay urilib turadi. Har bir urilish kichik kuch impulsi beradi. Sekundiga milliardlab shunday urilish doimiy **bosim** (pressure) hosil qiladi: $P=F_\perp/A$.`),
        t(r`**Temperature** measures the average kinetic energy of the molecules. Double the kelvin temperature and you double that average.`, r`**Temperatura** molekulalarning o'rtacha kinetik energiyasini ko'rsatadi. Kelvindagi temperatura ikki marta ortsa, bu o'rtacha ham ikki marta ortadi.`),
        { f: r`K_{avg}=\tfrac32k_BT=\tfrac12mv_{rms}^2`, n: t('T must be in kelvins: add 273 to the Celsius temperature. v_rms is the root-mean-square speed.', "T kelvinda bo'lishi shart: Selsiy temperaturasiga 273 qo'shing. v_rms — o'rtacha kvadratik tezlik.") },
        { lab: 'gas', p: { lock: 'V' }, controls: ['P'], reads: [0, 3], graphs: [], say: t('In a locked 4.0 L box holding 0.20 mol, a pressure of [[P]] means a temperature of [[=T]].', "0.20 mol gaz solingan 4.0 L li yopiq idishda bosim [[P]] bo'lsa, temperatura [[=T]]."), vals: { T: p => F(p.P * 4 / (0.2 * 8.314), 0) + ' K' } },
        { fig: speeds(), cap: t('Nitrogen at two temperatures. The molecules don’t all share one speed. Heating shifts the peak toward faster speeds and spreads the curve out, so it gets lower. The area under it stays the same.', "Azot ikki xil temperaturada. Molekulalarning tezligi bir xil emas. Qizdirilganda do'nglik kattaroq tezliklar tomon siljiydi va egri chiziq yoyilib, pasayadi. Ostidagi yuza o'zgarmaydi.") },
        { ex: t('Helium and oxygen are at the same temperature. An oxygen molecule has 8 times the mass of a helium atom. Compare their rms speeds.', "Geliy va kislorod bir xil temperaturada. Kislorod molekulasining massasi geliy atominikidan 8 marta katta. Ularning o'rtacha kvadratik tezliklarini solishtiring."), s: [
          t(r`Same temperature means the same average kinetic energy: $\tfrac12m_1v_1^2=\tfrac12m_2v_2^2$.`, r`Temperatura bir xil bo'lsa, o'rtacha kinetik energiya ham bir xil: $\tfrac12m_1v_1^2=\tfrac12m_2v_2^2$.`), r`$\dfrac{v_{He}}{v_{O_2}}=\sqrt{8}=2.8$`, t('The light helium atoms are 2.8 times faster.', "Yengil geliy atomlari 2.8 marta tezroq.")] },
        { trap: t(r`Doubling the *Celsius* temperature means nothing special. From 20 °C to 40 °C, the average kinetic energy grows by only $20/293$, about 7%.`, r`*Selsiy* temperaturasi ikki marta ortishi hech qanday alohida ma'noga ega emas. 20 °C dan 40 °C gacha o'rtacha kinetik energiya atigi $20/293$, ya'ni 7% ga yaqin ortadi.`) },
      ] },
      { id: 'ideal', t: t('The ideal gas law', 'Ideal gaz qonuni'), k: ['t2'], b: [
        t(r`An **ideal gas** is a simple model: tiny molecules, far apart, that only interact by colliding elastically. One equation ties together its pressure, volume, amount, and temperature.`, r`**Ideal gaz** — sodda model: molekulalar juda kichik, bir-biridan uzoq va faqat elastik to'qnashuvlar orqali ta'sirlashadi. Uning bosimi, hajmi, miqdori va temperaturasini bitta tenglama bog'laydi.`),
        { f: r`PV=nRT=Nk_BT`, n: t('n is in moles and N is the number of molecules. If the amount of gas stays the same, PV/T is constant.', "n — mol soni, N — molekulalar soni. Gaz miqdori o'zgarmasa, PV/T o'zgarmas.") },
        { lab: 'gas', p: { lock: 'T' }, reads: [0, 1], graphs: [0], note: t('Drag the dot. With the temperature fixed, half the volume means twice the pressure.', "Nuqtani suring. Temperatura o'zgarmasa, hajm ikki marta kamayganda bosim ikki marta ortadi.") },
        { ex: t('A sealed can of air at 20 °C and 1.0 atm is thrown into a fire and reaches 520 °C. What is the pressure inside?', "20 °C va 1.0 atm dagi havosi bor yopiq idish olovga tushib, 520 °C gacha qizidi. Ichidagi bosim qancha?"), s: [
          t('Volume and amount stay the same, so P/T is constant.', "Hajm va miqdor o'zgarmaydi, demak P/T o'zgarmas."), r`$T_1=293\ \mathrm K,\quad T_2=793\ \mathrm K$`, r`$P_2=1.0\left(\dfrac{793}{293}\right)=2.7\ \mathrm{atm}$`] },
        { trap: t('Always use kelvins and absolute pressure in gas laws. A tire gauge that reads zero still has 1 atm inside.', "Gaz qonunlarida doim kelvin va absolyut bosimdan foydalaning. Manometr nol ko'rsatsa ham, shina ichida 1 atm bor.") },
      ] },
      { id: 'transfer', t: t('How energy moves as heat', 'Issiqlik qanday uzatiladi'), k: ['t3'], b: [
        t(r`**Heat** is energy on its way from something hotter to something colder. It travels in three ways: **conduction**, by contact; **convection**, carried by a moving fluid; and **radiation**, carried by electromagnetic waves, even through empty space.`, r`**Issiqlik** (heat) — issiqroq jismdan sovuqroq jismga o'tayotgan energiya. U uch yo'l bilan uzatiladi: **issiqlik o'tkazuvchanlik** (conduction) — tegish orqali; **konveksiya** — harakatlanayotgan suyuqlik yoki gaz bilan; **nurlanish** (radiation) — elektromagnit to'lqinlar bilan, hatto bo'shliqda ham.`),
        t(r`When two objects touch, fast molecules pass energy to slow ones in collision after collision. It stops, on average, once the temperatures match. That's **thermal equilibrium**.`, r`Ikki jism tegib turganda tez molekulalar to'qnashuvlar orqali sekinlariga energiya beradi. Temperaturalar tenglashganda bu o'rtacha hisobda to'xtaydi. Bu **issiqlik muvozanati** (thermal equilibrium).`),
        { lab: 'heat', reads: [0], graphs: [0], missions: ['mix'], note: t('Watch the two curves meet. The heat flow slows down as they close in on each other.', "Ikki egri chiziq qanday uchrashishini kuzating. Ular yaqinlashgan sari issiqlik oqimi sekinlashadi.") },
        { trap: t('Equal temperature doesn’t mean equal internal energy. A bathtub of lukewarm water holds far more than a cup of boiling water. Heat still flows from the cup to the tub.', "Temperaturalar teng bo'lishi ichki energiyalar tengligini bildirmaydi. Iliq suvli vannada bir piyola qaynoq suvdagidan ancha ko'p energiya bor. Shunga qaramay issiqlik piyoladan vannaga o'tadi.") },
      ] },
      { id: 'first', t: t('The first law', 'Termodinamikaning birinchi qonuni'), k: ['t4'], b: [
        t(r`A gas can gain energy in two ways: heat $Q$ flowing in, or work $W$ done on it by squeezing. The **first law** adds them up. It's conservation of energy.`, r`Gaz ikki yo'l bilan energiya olishi mumkin: unga $Q$ issiqlik beriladi yoki uni siqib, $W$ ish bajariladi. **Birinchi qonun** ularni qo'shadi. Bu energiyaning saqlanish qonuni.`),
        { f: [r`\Delta U=Q+W`, r`W=-P\,\Delta V`, r`U=\tfrac32nRT`], n: t('On the AP sheet, W is the work done on the gas. Expanding means ΔV > 0, so W is negative. The last one is for a monatomic ideal gas.', "AP varag'ida W — gaz ustida bajarilgan ish. Kengayishda ΔV > 0, demak W manfiy. Oxirgisi bir atomli ideal gaz uchun.") },
        t(r`On a pressure–volume graph, the size of the work is the area under the path. Internal energy depends only on temperature, so it depends only on *where* you are on the graph. Heat and work depend on how you got there.`, r`Bosim–hajm grafigida ishning moduli yo'l ostidagi yuzaga teng. Ichki energiya faqat temperaturaga, ya'ni grafikdagi *joyingizga* bog'liq. Issiqlik va ish esa u yerga qanday yo'l bilan kelganingizga bog'liq.`),
        { lab: 'gas', reads: [0], graphs: [0, 1], missions: ['iso', 'adi', 'cpcv'] },
        t(r`Four processes to know:

- **Isovolumetric**: $V$ constant, so $W=0$ and $\Delta U=Q$.
- **Isobaric**: $P$ constant, so $W=-P\Delta V$.
- **Isothermal**: $T$ constant, so $\Delta U=0$ and $Q=-W$.
- **Adiabatic**: no heat, so $\Delta U=W$.`, r`Bilish kerak bo'lgan to'rt jarayon:

- **Izoxorik** (isovolumetric): $V$ o'zgarmas, demak $W=0$ va $\Delta U=Q$.
- **Izobarik** (isobaric): $P$ o'zgarmas, demak $W=-P\Delta V$.
- **Izotermik** (isothermal): $T$ o'zgarmas, demak $\Delta U=0$ va $Q=-W$.
- **Adiabatik** (adiabatic): issiqlik almashinuvi yo'q, demak $\Delta U=W$.`),
        { ex: t('A gas goes once around the cycle ABCDA. How much net heat does it take in?', "Gaz ABCDA siklini bir marta bosib o'tdi. U jami qancha issiqlik oldi?"), g: loop(), s: [
          t(r`Back at A, the temperature is what it was, so $\Delta U=0$ and $Q=-W$.`, r`A ga qaytganda temperatura avvalgidek, demak $\Delta U=0$ va $Q=-W$.`),
          t(r`Along BC the gas expands: $W=-(300\ \mathrm{kPa})(4\ \mathrm L)=-1200$ J. Along DA it is squeezed: $W=+(100)(4)=+400$ J. AB and CD have no work.`, r`BC da gaz kengayadi: $W=-(300\ \mathrm{kPa})(4\ \mathrm L)=-1200$ J. DA da siqiladi: $W=+(100)(4)=+400$ J. AB va CD da ish yo'q.`),
          t(r`$W=-800$ J, so $Q=+800$ J: exactly the area inside the loop. Clockwise loops turn heat into work.`, r`$W=-800$ J, demak $Q=+800$ J: aynan sikl ichidagi yuza. Soat mili bo'yicha sikllar issiqlikni ishga aylantiradi.`)] },
        { trap: t(r`Some books define $W$ as the work done *by* the gas and write $\Delta U=Q-W$. On the AP exam, stick to $\Delta U=Q+W$. Handy check: kilopascals times liters give joules.`, r`Ba'zi kitoblarda $W$ gaz *bajargan* ish deb olinadi va $\Delta U=Q-W$ yoziladi. AP imtihonida $\Delta U=Q+W$ dan foydalaning. Foydali maslahat: kilopaskal va litr ko'paytmasi joul beradi.`) },
      ] },
      { id: 'specific', t: t('Specific heat and conductivity', "Issiqlik sig'imi va issiqlik o'tkazuvchanlik"), k: ['t5', 't3'], b: [
        t(r`Two properties of a material get mixed up a lot. **Specific heat** $c$ says how much energy it takes to warm each kilogram by one degree. **Thermal conductivity** $k$ says how easily heat passes through.`, r`Moddaning ikki xossasi ko'pincha chalkashtiriladi. **Solishtirma issiqlik sig'imi** (specific heat) $c$ har kilogrammni bir gradusga isitish uchun qancha energiya kerakligini, **issiqlik o'tkazuvchanlik** (thermal conductivity) $k$ esa issiqlik modda orqali qanchalik oson o'tishini bildiradi.`),
        { f: [r`Q=mc\,\Delta T`, r`\frac{Q}{\Delta t}=\frac{kA\,\Delta T}{L}`] },
        { fig: wall },
        { lab: 'heat', reads: [0], graphs: [0], missions: ['len', 'even'], ahead: 0.01, say: t('A rod [[Lr]] long with a cross-section of [[Ar]] starts out carrying [[=q]].', "Uzunligi [[Lr]], kesimi [[Ar]] bo'lgan sterjen boshida [[=q]] uzatadi."), vals: { q: p => F(p.kr * p.Ar * 1e-4 * Math.abs(p.Ta - p.Tb) / (p.Lr / 100), 0) + ' W' } },
        { ex: t('A 0.50 kg piece of metal at 95 °C is dropped into 1.0 kg of water at 20 °C in an insulated cup. They settle at 24 °C. What is the metal’s specific heat? (Water: 4186 J/(kg·K).)', "95 °C li 0.50 kg metall bo'lagi issiqlik o'tkazmaydigan idishdagi 20 °C li 1.0 kg suvga tashlandi. Muvozanat temperaturasi 24 °C bo'ldi. Metallning solishtirma issiqlik sig'imi qancha? (Suv: 4186 J/(kg·K).)"), s: [
          t('Insulated means the heat leaving the metal all goes into the water.', "Idish issiqlik o'tkazmaydi, demak metalldan chiqqan issiqlikning hammasi suvga o'tadi."), r`$(0.50)c(95-24)=(1.0)(4186)(24-20)$`, r`$c=\dfrac{16\,744}{35.5}=470\ \mathrm{J/(kg\cdot K)}$`] },
        { trap: t('Metal feels colder than wood at the same temperature because it conducts heat out of your hand faster. Your skin senses heat flow, not temperature.', "Metall bir xil temperaturadagi yog'ochdan sovuqroq tuyuladi, chunki u qo'lingizdan issiqlikni tezroq olib ketadi. Teri temperaturani emas, issiqlik oqimini sezadi.") },
      ] },
      { id: 'second', t: t('Entropy and the second law', 'Entropiya va ikkinchi qonun'), k: ['t6'], b: [
        t(r`Nothing in the first law stops heat from flowing out of cold soup into a hot room. The **second law** does: the total **entropy** of an isolated system never decreases. Entropy measures how spread out the energy is, or how many ways the molecules could be arranged.`, r`Birinchi qonun issiqlikning sovuq sho'rvadan issiq xonaga o'tishini taqiqlamaydi. Buni **ikkinchi qonun** taqiqlaydi: izolyatsiyalangan sistemaning umumiy **entropiyasi** hech qachon kamaymaydi. Entropiya energiya qanchalik yoyilganini, ya'ni molekulalar necha xil usulda joylasha olishini ko'rsatadi.`),
        { lab: 'heat', p: { Lr: 5, Ar: 12 }, reads: [3], graphs: [1], missions: ['ent'] },
        t(r`In a **reversible** process the total entropy stays the same. That's an ideal no real process quite reaches. Friction, mixing, and heat flowing between different temperatures all push it up.`, r`**Qaytar** (reversible) jarayonda umumiy entropiya o'zgarmaydi. Bu ideal holat, hech bir real jarayon unga to'liq erisha olmaydi. Ishqalanish, aralashish va har xil temperaturalar orasida issiqlik o'tishi entropiyani oshiradi.`),
        { trap: t('The entropy of *one part* can fall. Water freezing in a freezer loses entropy. The freezer pays by warming the kitchen, and the kitchen gains more than the water lost.', "Sistemaning *bir qismi* entropiyasi kamayishi mumkin. Muzlatkichda muzlayotgan suvning entropiyasi kamayadi. Muzlatkich buning evaziga oshxonani isitadi, oshxona entropiyasi esa suvnikidan ko'proq ortadi.") },
      ] },
    ],
  }));
})(typeof globalThis !== 'undefined' ? globalThis : this);

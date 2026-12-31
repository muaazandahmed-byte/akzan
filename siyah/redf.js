// Siyah's best use, studied against the Real Estate Development Fund's programmes (redf.gov.sa, read 23 Dec 2026): the plan of plots, the money and the panel.
const Redf = (() => {
  const node = typeof module !== 'undefined', F = node ? require('./model.js') : Fund, make = node ? require('./compound.js').housing : housing;
  // public streets 12 m wide and 20.5 m deep plots: of 11 depths and every street position tried, this keeps the most land in plots with all streets inside the boundary
  const TOPS = [81, 28, -25, -78], D = 20.5, ROAD = 12;
  const Homes = make({ D, ROAD, SPINE: [-4, 8], TYPE: { A: { w: 10 }, B: { w: 12 } }, PLAN: { rows: TOPS.flatMap(z => [[z + ROAD, -1], [z - D, 1]]).filter(([z]) => z + D < 96), streets: TOPS.map((z, i) => [z, i === 1 ? 'الشارع الرئيسي' : 'شارع ' + (i + 1)]), amen: [] } });
  // price levels: [label, a plot's m², a finished home's m²]
  const CASES = { low: ['وسيط صفقات صياح', 1710, 3300], mid: ['متوسط صياح 2025', 2470, 3650], high: ['مثل منفوحة الجديدة', 2800, 4000] };
  const S0 = { ...F.BASE, mode: 'sale', fund: false, comm: 0, amen: 0, mkt: 1.3 };
  // serviced plots: 5% transfer tax and 2.5% agent on us, 10% contingency, handed over once the streets are in, no loan
  const plots = (L, price, infra = 200) => ({ ...S0, brok: 7.5, cont: 10, units: L.homes.length, sell: L.plots, hard: 0, site: S0.landArea * infra, price, permitQ: 4, buildQ: 3, saleQ: 4, saleLead: 0, ltv: 0 });
  // finished homes, two to a plot: off-plan income from the third quarter of building; the state pays the tax on first homes, so 1.5% on average stays with us
  const homes = (L, price, infra = 200) => ({ ...S0, brok: 4, cont: 5, units: L.homes.length * 2, sell: L.sell, site: S0.landArea * infra, price, permitQ: 4, buildQ: 8, saleQ: 8, saleLead: 6, ltv: 40 });
  const worth = S => F.run(S).net + S.land; // what the land can be worth to this use: the most it leaves for the land
  const need = (S, r = 0) => F.solve(S, x => r ? x.irr !== null && x.irr >= r : x.net >= 0);

  function init(comp) {
    const L = Homes.layout(comp.P.flat()), $ = id => document.getElementById(id), fmt = v => Math.round(v).toLocaleString('en-US'), I = v => `<bdi dir="ltr">${fmt(v)}</bdi>`, m = (v, d = 1) => `<bdi dir="ltr" class="${v < 0 ? 'neg' : ''}">${v < 0 ? `(${(-v / 1e6).toFixed(d)})` : (v / 1e6).toFixed(d)}</bdi>`;
    const P = v => v === null ? '—' : `<bdi dir="ltr" class="${v < 0 ? 'neg' : ''}">${v < 0 ? '−' : ''}${Math.abs(v * 100).toFixed(1)}%</bdi>`, yrs = r => `<bdi>${r.years}</bdi>`, A = (u, t) => `<a href="${u}">${t}</a>`, tr = (h, c, k = '') => `<tr class="${k}"><th>${h}</th>${c.map(x => `<td>${x}</td>`).join('')}</tr>`;
    const V = { price: CASES.mid[1], home: CASES.mid[2], infra: 200 }, n = L.homes.length, small = Homes.TYPE.A.w * D, deep = Homes.DEEP * Homes.TYPE.A.w;
    const cs = F.run({ ...F.BASE, fund: false, units: comp.homes.length, sell: comp.sell, comm: comp.comm, site: comp.site, amen: comp.amen.reduce((s, a) => s + a.cost, 0) }); // the compound at the figures its own panel opens with
    $('pRedf').innerHTML = `
      <div class="say" id="r-say" aria-live="polite"></div>
      <div class="ctl"><fieldset><legend>بكم متر القطعة؟</legend>${Object.entries(CASES).map(([k, c]) => `<label class="pick"><input type="radio" name="rcase" id="rc-${k}" value="${k}"${k === 'mid' ? ' checked' : ''}><span>${c[0]} <bdi>${fmt(c[1])}</bdi></span></label>`).join('')}</fieldset>
        <div class="sl"><label><span>سعر متر القطعة <b id="r-op"></b> ريال</span><input type="range" id="r-price" min="1500" max="3500" step="10" value="${V.price}"></label>
        <label><span>الشوارع والخدمات <b id="r-oi"></b> ريال لمتر الأرض</span><input type="range" id="r-infra" min="100" max="400" step="10" value="200"></label></div></div>

      <h3>شرطين قبل أي ريال</h3>
      <ol><li><b>تصنيف الأرض.</b> صكها زراعي، وما قدرنا نتأكد هل تدخل في ${A('https://www.rcrc.gov.sa/wadi-hanifa-urban-code-launched-ar/', 'كود وادي حنيفة')}. لو طلعت «مزارع»، المباني محصورة تقريبًا في خدمات المزرعة وبنحو 5% من الأرض، فما ينفع لا الحي ولا الكمباوند، والإسطبل نفسه يحتاج مراجعة. لو طلعت ${A('https://www.rcrc.gov.sa/publications/t-4-2/', 'حضري')}، الفلل المتلاصقة والعمائر مسموحة. اسأل الأمانة أو الهيئة الملكية برقم الصك.</li>
      <li><b>سعر متر القطعة.</b> القرار كله عليه. خذ تسعير مكتوب من 3 مكاتب في الحي لقطعة <bdi>${Math.round(L.plots / n)}</bdi> م² مخدومة.</li></ol>

      <h3>وش يعطي الصندوق؟</h3>
      <p>الصندوق يموّل المواطن اللي يتملك بيته. ما عنده شي للإيجار أو الكمباوند أو أكاديمية الخيل.</p>
      <div class="scroll"><table class="mk"><thead><tr><th>البرنامج</th><th>وش يعطي</th><th>كيف يفيدنا</th></tr></thead><tbody>
        ${tr(A('https://redf.gov.sa/ar/product/البناء-الذاتي', 'البناء الذاتي'), ['تمويل على دفعات لمن عنده أرض، ودعم 100 أو 150 ألف ما يُسترد، وقسط صفر وقت البناء حتى 36 شهر', 'يموّل البناء بس. ثمن القطعة (نحو <span id="r-one"></span> ألف) على صاحبها'])}
        ${tr('تخفيض الدفعة الأولى', ['من 10% إلى 5%، وبحد 40 ألف، للبيت الأول حتى 800 ألف', 'البيوت الجاهزة على قطعنا تحت هذا الحد'])}
        ${tr('ضريبة التصرفات', ['الدولة تتحملها عن المسكن الأول حتى مليون', 'توفر 5% من سعر البيت الأول'])}
        ${tr('برنامج تطوير', ['يسهّل تمويل شركات التطوير الصغيرة والمتوسطة', 'باب تمويل للؤلؤة العمران لو قررتوا البناء'])}
      </tbody></table></div>

      <h3>مقارنة الاستخدامات</h3><div class="scroll" id="r-uses"></div>
      <p>العائد محسوب مع ثمن الأرض <bdi>21.1</bdi> مليون (سعر القائمة). سكن العمال أعلى عائد على الورق، لكنه يحتاج مبلغ كبير و12 سنة وموافقة خاصة. تفاصيله مع الشقق والفلل في بطاقة الأرض بالموقع.</p>

      <h3>المقترح: ${n} قطعة سكنية</h3>
      <div class="scroll"><table class="mk"><tbody>
        ${tr('القطع', [`<bdi>${L.nA}</bdi> قطعة ${I(small)} م² (10×20.5) و<bdi>${L.nB}</bdi> قطعة ${I(Homes.TYPE.B.w * D)} م²`])}
        ${tr('توزيع الأرض', [`قطع <bdi>${(L.plots / L.area * 100).toFixed(0)}%</bdi>، شوارع <bdi>${(L.roads / L.area * 100).toFixed(0)}%</bdi>، حدائق ومواقف <bdi>${(L.open / L.area * 100).toFixed(0)}%</bdi>`])}
        ${tr('الشوارع', ['عرض 12 م، والمدخل من الشارع الغربي'])}
        ${tr('البيت على القطعة', [`دور أرضي ${I(deep)} م²، وفوقه بيت دورين ${I(deep * 1.5)} م²، والمبنى يغطي <bdi>${(L.plots * Homes.DEEP / D / L.area * 100).toFixed(0)}%</bdi> من الأرض كلها (المسموح 60%)`])}
        ${tr('سعر البيتين', ['<span id="r-pair"></span>'])}
      </tbody></table></div>
      <h3>على مراحل، ونوقف متى ما نبغى</h3><div class="scroll" id="r-steps"></div>

      <h3>الحساب</h3>
      <details><summary><span>من وين يجي الرقم؟</span></summary><div class="scroll" id="r-cost"></div></details>
      <details><summary><span>لو تغيّر شي</span></summary><div class="scroll" id="r-sens"></div><p>كل سنة تأخير تكلّف نحو <bdi>1.1</bdi> مليون (عائد 5% على ثمن الأرض). ولو شملتها ${A('https://amlak.net.sa/113091/', 'رسوم الأراضي البيضاء')} فالرسم من 2.5% إلى 10% سنويًا، يعني حتى <bdi>2.1</bdi> مليون. ما حسبناها فوق.</p></details>
      <details><summary><span>أسعار القطع حولنا</span></summary><div class="scroll"><table><tbody>
        ${tr('وسيط صفقات صياح', ['<bdi>1,707</bdi>', '14 صفقة في سنتين'])}${tr('متوسط صياح 2025', ['<bdi>2,473</bdi>', '9 صفقات بس'])}${tr('منفوحة الجديدة، كيلو عننا', [A('https://www.bayut.sa/العقار/تفاصيل-88110050.html', '<bdi>2,800</bdi>'), 'قطعة 214 م² معروضة'])}${tr('متوسط صفقات منفوحة', ['<bdi>3,262</bdi>', 'صفقات سكنية'])}
      </tbody></table></div><p>المصادر: رغدان وعقار نت (صفقات وزارة العدل) وبيوت. السعر المعروض غالبًا أعلى من سعر الصفقة.</p></details>

      <h3>قبل ما تعتمد على الأرقام</h3>
      <ul><li>افتراضات تحتاج تحقق: الشوارع والخدمات <bdi>200</bdi> ريال للمتر، وعرض الشارع 12 م، وسنة لتغيير الاستخدام واعتماد المخطط، وبناء البيت <bdi>2,000</bdi> ريال للمتر، وسعر متر البيت الجاهز.</li>
      <li>الدعم حسب راتب المستفيد وأهليته، وشروط الصندوق تتغير. قريناها من موقعه يوم 23 ديسمبر 2026.</li>
      <li>تمليك البيوت قبل اكتمالها يحتاج رخصة «وافي» وحساب ضمان. القطع هنا تُسلَّم بعد اكتمال الشوارع.</li>
      <li>دراسة أولية، مو تقييم معتمد من مقيّم مرخّص. والرقم بين قوسين بالأحمر سالب.</li></ul>`;

    function render() {
      const S = plots(L, V.price, V.infra), r = F.run(S), H = homes(L, V.home, V.infra), h = F.run(H), be = need(S), five = need(S, .05), up = x => I(Math.ceil(x / 10) * 10);
      $('r-say').innerHTML = `<b>الأنسب: حي سكني صغير، ${n} قطعة مخدومة لمن يبني بيته بتمويل الصندوق</b>
        <span>${V.price >= five ? `بسعر ${I(V.price)} للمتر يستحق: عائد ${P(r.irr)} بالسنة` : `بسعر ${I(V.price)} للمتر ما يستحق بعد. يستحق من ${up(five)} وفوق (عائد 5% بالسنة)، ويتعادل عند ${up(be)}`}.</span>
        <span>الأرض تسوى ${m(worth(S))} مليون بهذا الاستخدام، وسعر القائمة <bdi>21.1</bdi>. نصرف ${m(r.devCost)} مليون خلال سنتين إلا ربع، بدون قرض.</span>`;
      $('r-one').textContent = Math.round(L.plots / n * V.price / 1000); $('r-op').textContent = fmt(V.price); $('r-oi').textContent = V.infra; $('r-price').value = V.price;
      for (const k in CASES) $('rc-' + k).checked = CASES[k][1] === V.price;
      // shortcut: worker housing is copied from siyah.js at its opening figures; redf.test.js fails if that page moves
      $('r-uses').innerHTML = `<table><thead><tr><th></th><th>الصندوق</th><th>نصرف (مليون)</th><th>السنوات</th><th>العائد بالسنة</th></tr></thead><tbody>${tr('قطع مخدومة', ['يخدمها', m(r.devCost), yrs(r), P(r.irr)], 'tot')}${tr(`بيوت جاهزة (${n * 2})`, ['يخدمها', m(h.devCost), yrs(h), P(h.irr)])}${tr('كمباوند للإيجار', ['لا', m(cs.devCost), yrs(cs), P(cs.irr)])}${tr('سكن عمال للإيجار', ['لا', m(WORKERS.build), WORKERS.years, P(WORKERS.irr)])}${tr('أكاديمية الخيل', ['لا', 'في صفحته', '—', 'بدون دخل'])}</tbody></table>`;
      $('r-pair').innerHTML = `الأرضي ${I(deep * V.home)} والعلوي ${I(deep * 1.5 * V.home)} ريال، على <bdi>${fmt(V.home)}</bdi> للمتر${deep * 1.5 * V.home <= 8e5 ? '، والاثنين تحت 800 ألف' : ''}`;
      $('r-steps').innerHTML = `<table class="mk"><thead><tr><th>المرحلة</th><th>المدة</th><th>نصرف (مليون)</th></tr></thead><tbody>${tr('1. تأكيد التصنيف وسعر القطعة', ['شهر', 'رسوم بسيطة'])}${tr('2. تغيير الاستخدام واعتماد المخطط', ['سنة', m(r.soft / 2, 2)])}${tr('3. الشوارع والكهرب والماء والصرف', ['9 أشهر', m(r.devCost - r.soft / 2, 2)])}${tr('4. تمليك القطع', ['سنة', 'من دخل القطع'])}</tbody></table>`;
      $('r-cost').innerHTML = `<table><thead><tr><th></th><th>مليون</th></tr></thead><tbody>${tr(`دخل القطع: ${I(L.plots)} م² × ${I(V.price)}`, [m(r.gross)])}${tr(`الشوارع والخدمات: ${I(S0.landArea)} م² × ${I(V.infra)}`, [m(-r.works)], 'sub')}${tr('تصميم وإشراف 8% واحتياطي 10%', [m(-r.soft - r.cont)], 'sub')}${tr('ضريبة التصرفات 5% وسعي 2.5% وتسويق 1.3%', [m(-r.brok - r.mkt)], 'sub')}${tr('الباقي للأرض', [m(worth(S))], 'tot')}${tr('سعر القائمة', [m(S.land)], 'sub')}${tr('الفرق', [m(r.net)], 'tot')}</tbody></table>`;
      const s = [['السعر +10%', plots(L, V.price * 1.1, V.infra)], ['السعر −10%', plots(L, V.price * .9, V.infra)], ['الشوارع والخدمات +10%', plots(L, V.price, V.infra * 1.1)]];
      $('r-sens').innerHTML = `<table><thead><tr><th></th><th>الأرض تسوى (مليون)</th><th>العائد بالسنة</th></tr></thead><tbody>${[['الحين', S], ...s].map(([t, x], i) => tr(t, [m(worth(x)), P(F.run(x).irr)], i ? '' : 'tot')).join('')}</tbody></table>`;
    }
    $('pRedf').addEventListener('input', e => { const t = e.target; if (t.name === 'rcase') [, V.price, V.home] = CASES[t.value]; else if (t.id === 'r-price') V.price = +t.value; else if (t.id === 'r-infra') V.infra = +t.value; else return; e.stopPropagation(); render(); });
    render(); return L;
  }
  const WORKERS = { build: 52.4e6, years: 12, irr: .048 };
  return { init, Homes, CASES, plots, homes, worth, need, WORKERS, build: (L, kit) => Homes.build(L, kit) };
})();
if (typeof module !== 'undefined') module.exports = Redf;

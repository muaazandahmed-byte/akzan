// Siyah farm (land17): flats, villas and worker housing compared at Siyah's own prices. The horse academy and the compound live in siyah/, with their prices.
// app.js lives in a block, so it hands over its helpers (open, money, fmt, plots) on each open.
const Siyah = (() => {
  let H; const $ = id => document.getElementById(id);
  const A = { room: 1300 }; // a worker's room, SAR a month; the slider changes it
  const row = (a, b) => `<tr><th>${a}</th><td>${b}</td></tr>`;
  // three uses for the land, all starting from what selling it today would bring, so the profit is what each adds on top of selling now
  // Worker housing: rooms in Riyadh rent for 1,200–1,800 a month (whole compounds 1,650–1,800 a room); Siyah is further out, so 1,300 with power and water included.
  const WRK = { occ: .85, opex: 30, cost: 1700, fit: 6000, gross: 40, cap: 10 }; // gross m² per 4x6 room with its bath and share of halls, kitchens and services
  function three(land) {
    const a = Core.DEFAULTS, A2 = 19894.6, now = land * (1 - a.brok / 100), B = a.buildYears, hold = a.hold, pc = x => x / 100;
    const res = f => { const out = f.reduce((t, [, v]) => t + Math.max(v, 0), 0), cost = -f.reduce((t, [, v]) => t + Math.min(v, 0), 0); return { cost, out, profit: out - cost, roi: (out - cost) / cost, irr: Core.irr(f) }; };
    const spend = c => Array.from({ length: B }, (_, k) => [k + 1, -c / B]);
    const L = Core.LOCAL['صياح'], ag = A2 * .7 * .6 * 2.5, ab = ag * L.aptCost * (1 + pc(a.soft)) + A2 * 150, an = ag * pc(a.aptNet), as = an * L.aptSale * (1 - pc(a.brok)); // 60% coverage, 2.5 floors = FAR 1.5
    const vg = A2 * .7 * .6 * 2.5, vb = vg * L.vilCost * (1 + pc(a.soft)) + A2 * 150, vs = vg * L.vilSale * (1 - pc(a.brok)); // 30% of the land goes to streets, 150 SAR/m² for them
    const rentY = (net, r, cost) => net * r * (1 - pc(a.rentOpex)) / (cost + land); // yearly net rent on building plus land
    const W = WRK, wg = A2 * .4 * 3, rooms = Math.floor(wg / W.gross), wb = (wg * W.cost + rooms * W.fit) * (1 + pc(a.soft)) + A2 * 150; // 40% coverage, 3 floors, one walled compound
    const wn = rooms * A.room * 12 * W.occ * (1 - pc(W.opex)), wF = [[0, -now], ...spend(wb), ...Array.from({ length: hold }, (_, k) => [B + 1 + k, wn * (k ? 1 : .7)]), [B + hold, wn / pc(W.cap)]];
    // from today: selling as soon as it is built (year 3), the year renting then selling first beats selling the land now, and the year rent alone pays it all back
    const when = (build, noi, sale, r1 = 1) => { const cost = now + build; let c = 0, s = null; for (let k = 0; k < 60; k++) { c += noi * (k ? 1 : r1); if (s === null && c + sale >= cost) s = B + 1 + k; if (c >= cost) return { now: sale - cost, s, p: B + 1 + k, flow: { noi, sale, r1 } }; } return { now: sale - cost, s, p: null, flow: { noi, sale, r1 } }; };
    const apF = [[0, -now], ...spend(ab), [B + 1, as]], viF = [[0, -now], ...spend(vb), [B + 1, vs]];
    const site = A2 * 150, k = (hard, extra, sp) => ({ hard, extra, soft: (hard + extra.reduce((t, x) => t + x[1], 0)) * pc(sp), site }); // build cost in its parts
    const kv = {
      apts: { f: apF, now, bua: ag, net: an, ...k(ag * L.aptCost, [], a.soft), gross: an * L.aptSale },
      vil: { f: viF, now, bua: vg, net: vg, ...k(vg * L.vilCost, [], a.soft), gross: vg * L.vilSale },
      wrk: { f: wF, now, bua: wg, net: rooms * 24, ...k(wg * W.cost, [['تأثيث الغرف', rooms * W.fit]], a.soft), gross: 0 } };
    return [
      { id: 'apts', u: { n: `<bdi>${Math.round(an / 110)}</bdi> شقة`, area: '110 م²', rent: `<bdi>${H.fmt(110 * L.aptRent)}</bdi> ريال`, gross: an * L.aptRent }, name: 'شقق دورين ونص', sub: `نحو <bdi>${Math.round(ag * pc(a.aptNet) / 110)}</bdi> شقة، بعد خصم 30% للشوارع`, build: ab, ...res([[0, -now], ...spend(ab), [B + 1, as]]), yrs: when(ab, an * L.aptRent * (1 - pc(a.rentOpex)), as), out2: `بيع بنحو <bdi>${H.fmt(L.aptSale)}</bdi> ريال لمتر الشقة نفسها. لو أجّرناها: ${H.money(an * L.aptRent * (1 - pc(a.rentOpex)))} صافي سنويًا، عائد <bdi>${(rentY(an, L.aptRent, ab) * 100).toFixed(1)}%</bdi> على التكلفة مع الأرض` },
      { id: 'vil', u: { n: `<bdi>${Math.round(A2 * .7 / 350)}</bdi> فيلا`, area: `<bdi>${Math.round(vg / Math.round(A2 * .7 / 350))}</bdi> م² مبنية على قطعة 350 م²`, rent: `<bdi>${H.fmt(Math.round(vg / Math.round(A2 * .7 / 350) * L.vilRent / 100) * 100)}</bdi> ريال`, gross: vg * L.vilRent }, name: 'فلل دورين ونص', sub: `نحو <bdi>${Math.round(A2 * .7 / 350)}</bdi> فيلا على قطع 350 م²، بعد خصم 30% للشوارع`, build: vb, ...res([[0, -now], ...spend(vb), [B + 1, vs]]), yrs: when(vb, vg * L.vilRent * (1 - pc(a.rentOpex)), vs), out2: `بيع بنحو <bdi>${H.fmt(L.vilSale)}</bdi> ريال للمتر المبني. لو أجّرناها: ${H.money(vg * L.vilRent * (1 - pc(a.rentOpex)))} صافي سنويًا، عائد <bdi>${(rentY(vg, L.vilRent, vb) * 100).toFixed(1)}%</bdi>` },
      { id: 'wrk', u: { n: `<bdi>${H.fmt(rooms)}</bdi> غرفة`, area: '24 م² (4×6 م) مع حمام', rent: `<bdi>${H.fmt(A.room * 12)}</bdi> ريال (<bdi>${H.fmt(A.room)}</bdi> شهريًا)`, gross: rooms * A.room * 12 }, name: 'سكن عمال للإيجار', sub: `مجمع بسور، 3 أدوار، نحو <bdi>${H.fmt(rooms)}</bdi> غرفة 4×6 م بحمام لنحو <bdi>${H.fmt(rooms * 4)}</bdi> عامل`, build: wb, ...res(wF), yrs: when(wb, wn, wn / pc(W.cap), .7), out2: `الغرفة <bdi>${H.fmt(A.room)}</bdi> ريال شهريًا شامل الكهرباء والماء، إشغال 85%: دخل صافٍ ${H.money(wn)} سنويًا، عائد <bdi>${(wn / (wb + land) * 100).toFixed(1)}%</bdi> على التكلفة مع الأرض. بعد 10 سنوات يُقيَّم بدخله` }
    ].map(o => ({ ...o, kv: kv[o.id] }));
  }
  const yr = y => y ? `السنة <bdi>${y}</bdi>` : 'أكثر من 60 سنة';
  // worked example on the apartments card, so a negative ROI or IRR reads plainly
  const how = (o, pct) => `<details><summary>كيف نحسب الربح وROI وIRR؟</summary>
    <p class="sy-i">نحسب كل خيار من اليوم إلى آخر ريال يرجع: الشقق والفلل 3 سنوات (سنتين بناء ثم البيع)، وسكن العمال 12 سنة (سنتين بناء ثم 10 سنوات تشغيل، ثم البيع أو التقييم).</p>
    <p class="sy-i">مثال الشقق: اليوم نترك بيع الأرض، وهو ${H.money(o.cost - o.build)} كنا نستلمها، فنحسبها كأننا دفعناها. ثم نصرف ${H.money(o.build)} على البناء خلال سنتين، وفي السنة الثالثة نبيع الشقق بـ ${H.money(o.out)}.</p>
    <ul class="sy-i"><li><b>صافي النتيجة</b> = الراجع ناقص كل ما دفعناه = ${H.money(o.out)} ناقص ${H.money(o.cost)} = ${o.profit < 0 ? `أقل بـ ${H.money(-o.profit)}` : H.money(o.profit)}.</li>
    <li><b>ليش أقل والشقق تنباع بأكثر من تكلفة بنائها؟</b> لو ما حسبنا الأرض: نبيع بـ ${H.money(o.out)} ونصرف ${H.money(o.build)}، فيبقى لنا ${H.money(o.out - o.build)}. لكن بيع الأرض اليوم يعطينا ${H.money(o.cost - o.build)} بدون بناء ولا انتظار، فالبناء يخلينا ${o.profit < 0 ? `أقل بـ ${H.money(-o.profit)}` : `أكثر بـ ${H.money(o.profit)}`}.</li>
    <li><b>ROI</b> = صافي النتيجة ÷ كل ما دفعناه = ${pct(o.roi)} على المدة كلها، مو سنويًا.</li>
    <li><b>IRR</b> = الربح السنوي مع حساب متى دفعنا ومتى رجعت الفلوس: ${pct(o.irr)} سنويًا.</li></ul>
    <p class="sy-i"><b>متى يطلع الربح:</b> السنوات من اليوم، وأول سنتين بناء. «نؤجّر ثم نبيع» تفترض بيع المبنى بسعر اليوم، وأسعار صياح تنزل، فهي متفائلة. ولا تحسب ما يعطيه ثمن الأرض لو استثمرناه بـ 5%؛ هذا يحسبه IRR.</p>
    <p class="sy-i">السالب معناه أن الراجع أقل مما دفعنا، يعني الخيار أسوأ من بيع الأرض اليوم. والخيار يستحق إذا زاد IRR على 5%، وهو ما يعطيه المبلغ لو بعنا الأرض واستثمرناه.</p></details>`;
  // the options side by side, also shown in the page's own study when Siyah is picked there
  /* ---- the owner's chart: where our money stands each year against selling the land today ---- */
  const N = 32, PH = 300, ml = 46, mr = 16, mt = 16, mb = 38, BLUE = '#257de0', ORANGE = '#f47230';
  let LAST = [], SEL = '', PW = 640;
  const mm = v => `<bdi>${(Math.abs(v) / 1e6).toFixed(1)}</bdi> مليون`, word = v => v < 0 ? `أقل بـ ${mm(v)}` : `أكثر بـ ${mm(v)}`;
  // a: rent, and sell in that year; b: rent and never sell. Both start from the land given up today, then the build over the first years.
  function series(o) {
    const { noi, sale, r1 } = o.yrs.flow, B = Core.DEFAULTS.buildYears, now = o.cost - o.build, cost = now + o.build, a = [], b = []; let c = 0;
    for (let t = 0; t <= N; t++) { if (t <= B) { const v = -(now + o.build * t / B); a.push(v); b.push(v); continue; } c += noi * (t === B + 1 ? r1 : 1); a.push(c + sale - cost); b.push(c - cost); }
    return [a, b];
  }
  const nice = r => { const m = 10 ** Math.floor(Math.log10(r || 1)), f = r / m; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * m; };
  function plot(o) {
    PW = window.innerWidth < 600 ? 360 : 640; // a narrower drawing on phones keeps the labels readable
    const [a, b] = series(o), vs = a.concat(b, [0]), st = nice((Math.max(...vs) - Math.min(...vs)) / 5), y0 = Math.floor(Math.min(...vs) / st) * st, y1 = Math.max(st, Math.ceil(Math.max(...vs) / st) * st);
    const X = t => ml + t / N * (PW - ml - mr), Y = v => mt + (y1 - v) / (y1 - y0) * (PH - mt - mb), line = d => d.map((v, t) => `${t ? 'L' : 'M'}${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join('');
    const B = Core.DEFAULTS.buildYears, ticks = []; for (let v = y0; v <= y1 + 1; v += st) ticks.push(v);
    const dot = (t, v, c, txt, up) => t === null || t > N ? '' : `<circle cx="${X(t)}" cy="${Y(v)}" r="6" fill="${c}" stroke="#fff" stroke-width="2"/><text x="${Math.min(PW - mr - 72, Math.max(ml + 72, X(t)))}" y="${Y(v) + (up ? -14 : 24)}" text-anchor="middle" direction="rtl" font-size="13" font-weight="700" fill="#1b2333">${txt}</text>`;
    const ya = Y(a[N]), yb = Y(b[N]), gap = Math.abs(ya - yb) < 16 ? (ya < yb ? -8 : 8) : 0;
    return `<svg viewBox="0 0 ${PW} ${PH}" role="img" aria-label="كم أكثر أو أقل كل سنة مقارنة ببيع الأرض اليوم، ${o.name}" data-s='${JSON.stringify([a, b].map(d => d.map(v => Math.round(v / 1e5) / 10)))}'>
      ${y1 > 0 ? `<rect x="${ml}" y="${Y(y1)}" width="${PW - ml - mr}" height="${Y(0) - Y(y1)}" fill="#e6f4ea"/>` : ''}<rect x="${ml}" y="${Y(0)}" width="${PW - ml - mr}" height="${Y(y0) - Y(0)}" fill="#fbeaea"/>
      <rect x="${X(0)}" y="${mt}" width="${X(B) - X(0)}" height="${PH - mt - mb}" fill="#061432" opacity=".06"/><text x="${(X(0) + X(B)) / 2}" y="${PH - mb - 8}" text-anchor="middle" font-size="12" fill="#5b6475">بناء</text>
      ${y1 > 0 ? `<text x="${X(B) + 8}" y="${Y(y1) + 16}" text-anchor="end" font-size="13" font-weight="700" fill="#1f5c3a" direction="rtl">أكثر</text>` : ''}<text x="${X(B) + 8}" y="${Y(y0) - 8}" text-anchor="end" font-size="13" font-weight="700" fill="#8a1c1c" direction="rtl">أقل</text>
      ${ticks.map(v => `<line x1="${ml}" x2="${PW - mr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#061432" stroke-opacity="${v ? .08 : .7}" stroke-width="${v ? 1 : 1.5}"/><text x="${ml - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11.5" fill="#5b6475" direction="ltr">${Math.round(v / 1e6)}</text>`).join('')}
      <text x="${PW - mr - 6}" y="${Y(0) + (Y(a[N]) > Y(0) - 20 && Y(a[N]) < Y(0) ? 16 : -6)}" font-size="12" fill="#1b2333" direction="rtl" text-anchor="start">الخط = بيع الأرض اليوم</text>
      ${[0, 4, 8, 12, 16, 20, 24, 28, 32].map(t => `<text x="${X(t)}" y="${PH - mb + 16}" text-anchor="middle" font-size="11.5" fill="#5b6475">${t}</text>`).join('')}
      <text x="${(ml + PW - mr) / 2}" y="${PH - 4}" text-anchor="middle" font-size="12" fill="#5b6475" direction="rtl">السنوات من اليوم (الأرقام بالمليون ريال)</text>
      <path d="${line(b)}" fill="none" stroke="${ORANGE}" stroke-width="2.5" stroke-linejoin="round"/><path d="${line(a)}" fill="none" stroke="${BLUE}" stroke-width="2.5" stroke-linejoin="round"/>
      ${dot(o.yrs.p, o.yrs.p !== null ? b[o.yrs.p] : 0, ORANGE, `يرجع كل شيء: السنة ${o.yrs.p}`, false)}${dot(o.yrs.s, o.yrs.s !== null ? a[o.yrs.s] : 0, BLUE, `الربح يبدأ: السنة ${o.yrs.s}`, true)}
      <line class="sy-x" x1="0" x2="0" y1="${mt}" y2="${PH - mb}" stroke="#061432" stroke-width="1" visibility="hidden"/>
      <rect x="${ml}" y="${mt}" width="${PW - ml - mr}" height="${PH - mt - mb}" fill="transparent"/></svg>`;
  }
  /* ---- investor summary, laid out like a fund model: headline, areas, timeline, funding, costs, sensitivity, cash flow ---- */
  const FIN = { ltv: 0, rate: 7 };
  const M = v => `<bdi>${(v / 1e6).toFixed(1)}</bdi>`, P = v => v === null ? '—' : `<bdi>${(v * 100).toFixed(1)}%</bdi>`, cell = v => Math.abs(v) < 5e4 ? '<td class="z">—</td>' : `<td class="${v < 0 ? 'neg' : ''}">${v < 0 ? `(${M(-v)})` : M(v)}</td>`;
  // equity cash flows with a bank loan for part of the build: drawn with the build, 1% fee, yearly interest, repaid at the exit; scale moves sale prices or rents
  function lev(o, scale = 1) {
    const B = Core.DEFAULTS.buildYears, f = o.kv.f, T = Math.max(...f.map(x => x[0])), Pj = Array(T + 1).fill(0), r = FIN.rate / 100, loan = o.build * FIN.ltv / 100;
    f.forEach(([t, v]) => { Pj[t] += v > 0 ? v * scale : v; });
    const D = { draw: [], int: [], fee: [], rep: [] }, E = []; let bal = 0;
    for (let t = 0; t <= T; t++) { D.int[t] = bal * r; D.draw[t] = t >= 1 && t <= B ? loan / B : 0; D.fee[t] = t === 1 ? loan * .01 : 0; bal += D.draw[t]; D.rep[t] = t === T ? bal : 0; if (t === T) bal = 0; E.push(Pj[t] + D.draw[t] - D.int[t] - D.fee[t] - D.rep[t]); }
    let c = 0, low = 0; E.forEach(v => { c += v; low = Math.min(low, c); });
    const pos = E.reduce((t, v) => t + Math.max(v, 0), 0), neg = -E.reduce((t, v) => t + Math.min(v, 0), 0);
    return { T, Pj, D, E, loan, fin: D.int.reduce((t, v) => t + v, 0) + D.fee.reduce((t, v) => t + v, 0), peak: -low, roi: neg ? (pos - neg) / neg : 0, irr: Core.irr(E.map((v, t) => [t, v])) };
  }
  function invResults(o) {
    const K = o.kv, L = lev(o), sold = ['apts', 'vil'].includes(o.id), extra = K.extra.reduce((t, x) => t + x[1], 0), brok = K.gross * Core.DEFAULTS.brok / 100;
    const rev = K.f.reduce((t, [, v]) => t + Math.max(v, 0), 0) + brok, exit = sold ? 0 : K.f[K.f.length - 1][1], total = K.now + o.build + brok + L.fin, net = rev - total;
    const cash = Math.max(0, L.peak - K.now), sens = [-10, -5, 0, 5, 10].map(d => ({ d, rev: rev * (1 + d / 100), irr: lev(o, 1 + d / 100).irr }));
    const row = (l, m2, v, cls = '') => `<tr class="${cls}"><th>${l}</th><td>${m2 ? `<bdi>${H.fmt(m2)}</bdi>` : '—'}</td><td>${M(v)}</td></tr>`, bua = K.bua || 1;
    return [`<p class="sy-head">${o.name}: مشروع بتكلفة ${M(total)} مليون مع قيمة الأرض، يحقق ROI ${P(L.roi)} خلال ${L.T} ${L.T > 10 ? 'سنة' : 'سنوات'} (IRR ${P(L.irr)})${FIN.ltv ? ' لرأس المال' : ''}، ${o.u.n} في صياح.</p>
    <h4>الملخص</h4><table class="sy-t sy-ft"><thead><tr><th></th><th>المساحة م²</th><th>للمتر</th><th>بالمليون</th></tr></thead><tbody>
      <tr><th>الأرض (قيمتها لو بعناها اليوم)</th><td><bdi>${H.fmt(19894.6)}</bdi> أرض</td><td><bdi>${H.fmt(K.now / 19894.6)}</bdi></td><td>${M(K.now)}</td></tr>
      <tr><th>تكلفة المشروع مع الأرض</th><td><bdi>${H.fmt(K.bua)}</bdi> مبنية</td><td><bdi>${H.fmt((K.now + o.build) / bua)}</bdi></td><td>${M(K.now + o.build)}</td></tr>
      <tr><th>${sold ? 'البيع' : 'الإيجار الصافي ثم البيع أو التقييم'}</th><td>${K.net ? `<bdi>${H.fmt(K.net)}</bdi> ${sold ? 'قابلة للبيع' : 'قابلة للتأجير'}` : '—'}</td><td>${K.net ? `<bdi>${H.fmt(rev / K.net)}</bdi>` : '—'}</td><td>${M(rev)}</td></tr></tbody></table>`, `<div class="sy-cap"><div><span>قرض بنكي</span><b>${M(L.loan)} مليون</b><small>${FIN.ltv}% من البناء، فائدة ${FIN.rate}%</small></div><div><span>الأرض (حصة عينية)</span><b>${M(K.now)} مليون</b></div><div><span>كاش من الشركة</span><b>${M(cash)} مليون</b></div><div><span>القرض ÷ رأس المال</span><b><bdi>${(L.loan / (K.now + cash || 1)).toFixed(1)}x</bdi></b></div></div>
    <h4>التكاليف</h4><table class="sy-t sy-ft"><thead><tr><th></th><th>للمتر المبني</th><th>بالمليون</th></tr></thead><tbody>
      ${row('قيمة الأرض (نتركها بدل البيع، بعد العمولة)', K.now / bua, K.now)}${row('البناء', K.hard / bua, K.hard)}${K.extra.map(x => row(x[0], x[1] / bua, x[1])).join('')}
      ${row('تصميم واستشارات ورخص واحتياطي 12%', K.soft / bua, K.soft)}${K.site ? row('الشوارع والبنية التحتية والسور', K.site / bua, K.site) : ''}${brok ? row('عمولة البيع 2.5%', brok / bua, brok) : ''}${L.fin ? row('فوائد القرض ورسومه', L.fin / bua, L.fin) : ''}
      ${row('مجموع التكاليف', total / bua, total, 'tot')}${row(sold ? 'البيع' : `الإيجار الصافي 10 سنوات + التقييم في السنة ${L.T}`, rev / bua, rev)}
      <tr class="tot"><th>صافي النتيجة (الهامش <bdi>${(net / rev * 100).toFixed(1)}%</bdi>)</th><td>—</td><td class="${net < 0 ? 'neg' : ''}">${net < 0 ? `(${M(-net)})` : M(net)}</td></tr></tbody></table>
    <h4>لو تغيّر ${sold ? 'سعر البيع' : 'الإيجار'}</h4><div class="tw"><table class="sy-t sy-sens"><tbody><tr><th></th>${sens.map(x => `<td><bdi>${x.d > 0 ? '+' : ''}${x.d}%</bdi></td>`).join('')}</tr>
      <tr><th>الإيراد بالمليون</th>${sens.map(x => `<td>${M(x.rev)}</td>`).join('')}</tr><tr><th>IRR</th>${sens.map(x => `<td class="${x.irr === null || x.irr < .05 ? 'bad' : 'good'}">${P(x.irr)}</td>`).join('')}</tr></tbody></table></div>
    <details><summary>التدفق النقدي سنة بسنة (بالمليون)</summary><div class="tw"><table class="sy-t sy-cf"><thead><tr><th>السنة</th>${L.Pj.map((_, t) => `<th>${t}</th>`).join('')}</tr></thead><tbody>
      <tr><th>الأرض والبناء</th>${L.Pj.map(v => cell(Math.min(v, 0))).join('')}</tr><tr><th>${sold ? 'البيع' : 'الإيجار والبيع'}</th>${L.Pj.map(v => cell(Math.max(v, 0))).join('')}</tr>
      ${L.loan ? `<tr><th>القرض: سحب وسداد</th>${L.Pj.map((_, t) => cell(L.D.draw[t] - L.D.rep[t])).join('')}</tr><tr><th>الفوائد والرسوم</th>${L.Pj.map((_, t) => cell(-L.D.int[t] - L.D.fee[t])).join('')}</tr>` : ''}
      <tr class="tot"><th>صافي لنا</th>${L.E.map(cell).join('')}</tr></tbody></table></div></details>`];
  }
  const investor = o => {
    const B = Core.DEFAULTS.buildYears, T = Math.max(...o.kv.f.map(x => x[0])), sold = ['apts', 'vil'].includes(o.id), pos = (a, b) => `left:${a / T * 100}%;width:${(b - a) / T * 100}%`;
    const [top, bottom] = invResults(o);
    return `<div class="sy-inv"><h3 class="sy-h">ملخص المستثمر</h3><div class="sy-invr1">${top}</div>
    <h4>الجدول الزمني (<bdi>${T}</bdi> ${T > 10 ? 'سنة' : 'سنوات'})</h4><div class="sy-gantt">${[['تصميم ورخص', 0, .5], ['بناء', .5, B + .5], sold ? ['بيع', B, B + 1] : ['تأجير', B + .5, T]].map(([l, a, b]) => `<div><span>${l}</span><i><b style="${pos(a, b)}"></b></i></div>`).join('')}
      <div><span>خروج</span><i><b class="x" style="left:calc(${T / T * 100}% - 4px)"></b></i></div><div class="ax"><span></span><i>${Array.from({ length: T + 1 }, (_, t) => `<em style="left:${t / T * 100}%">${t}</em>`).join('')}</i></div></div>
    <h4>التمويل</h4><div class="sy-c sy-fc"><label><span>قرض بنكي <b data-fl="ltv">${FIN.ltv}%</b> من تكلفة البناء</span><input type="range" min="0" max="60" step="5" value="${FIN.ltv}" data-f="ltv"></label>
      <label><span>فائدة القرض <b data-fl="rate">${FIN.rate}%</b> سنويًا</span><input type="range" min="4" max="10" step="0.5" value="${FIN.rate}" data-f="rate"></label></div>
    <div class="sy-invr2">${bottom}</div></div>`; };
  function story(o) {
    const sold = ['apts', 'vil'].includes(o.id), now = o.cost - o.build, { noi } = o.yrs.flow;
    return `<div class="sy-eq"><div class="in"><span>${sold ? 'يرجع لنا من بيع الوحدات (السنة 3)' : 'يرجع لنا: إيجار 10 سنوات ثم البيع'}</span><b>${mm(o.out)}</b></div><i aria-hidden="true">−</i>
      <div><span>قيمة الأرض اللي تركناها</span><b>${mm(now)}</b></div><i aria-hidden="true">−</i><div><span>البناء</span><b>${mm(o.build)}</b></div><i aria-hidden="true">=</i>
      <div class="${o.profit < 0 ? 'loss' : 'gain'}"><span>مقارنة ببيع الأرض اليوم</span><b>${word(o.profit)}</b></div></div>
      <div class="sy-lg"><span><i style="background:${BLUE}"></i>نؤجّر، ولو بعنا في تلك السنة</span><span><i style="background:${ORANGE}"></i>نؤجّر وما نبيع أبدًا</span></div>
      <div class="sy-plot">${plot(o)}<div class="sy-tip" hidden></div></div>
      <p class="sy-i">نترك ${mm(now)} (قيمة الأرض اليوم) ونصرف ${mm(o.build)} على البناء في سنتين، فنبدأ تحت الخط. بعدها يدخل نحو ${mm(noi)} إيجار صافي كل سنة فيطلع الخط. ${o.yrs.s ? `لو بعنا في <b>السنة ${o.yrs.s}</b> أو بعدها نكون أحسن من بيع الأرض اليوم` : 'حتى لو بعنا، ما نكون أحسن من بيع الأرض اليوم خلال 32 سنة'}، ${o.yrs.p ? `ولو ما بعنا أبدًا، الإيجار وحده يرجّع كل شيء في <b>السنة ${o.yrs.p}</b>.` : 'والإيجار وحده ما يرجّع كل شيء خلال 60 سنة.'}</p>${investor(o)}`;
  }
  const chartBox = (T3, id) => { const o = T3.find(x => x.id === id) || T3[0];
    return `<h3 class="sy-h" style="margin-top:0">متى نربح؟</h3><div class="sy-chips" role="group" aria-label="اختر الخيار">${T3.map(x => `<button type="button" data-o="${x.id}" aria-pressed="${x === o}">${x.name}</button>`).join('')}</div>${story(o)}`; };
  // the options side by side, also shown in the page's own study when Siyah is picked there
  function compare(land) {
    const T3 = three(land), top = T3.reduce((x, y) => (y.irr ?? -1) > (x.irr ?? -1) ? y : x), pct = v => v === null ? '—' : `<bdi>${(v * 100).toFixed(1)}%</bdi>`;
    LAST = T3; if (!T3.some(x => x.id === SEL)) SEL = top.id;
    return { top, html: `<div class="sy-chart">${chartBox(T3, SEL)}</div><h3 class="sy-h">${T3.length} خيارات للأرض</h3><div class="sy-3">${T3.map(o => `<div class="${o === top ? 'best' : ''}">${o === top ? `<em>${top.profit > 0 ? 'الأعلى عائدًا' : 'الأقرب للتعادل'}</em>` : ''}<b>${o.name}</b><small>${o.sub}</small>
      <table><tbody>${row('عدد الوحدات', o.u.n)}${row('مساحة الوحدة', o.u.area)}${row('إيجار الوحدة سنويًا', o.u.rent)}${row('الإيجار السنوي لو تأجرت كلها', H.money(o.u.gross))}${row('تكلفة البناء', H.money(o.build))}</tbody></table><small>${o.out2}</small></div>`).join('')}</div>
    ${T3.every(o => o.profit <= 0) ? `<p class="sy-warn">بأسعار صياح الحالية لا يربح أي خيار أكثر من بيع الأرض كما هي اليوم.</p>` : ''}
    <p class="sy-i" style="margin-top:8px">الأسعار من سوق صياح وجنوب الرياض، لا من متوسط الرياض: الشقق تُباع بنحو 3,500 إلى 4,000 ريال لمتر الشقة نفسها، والفلل الدوبلكس بنحو مليون إلى 1.4 مليون، أي نحو 2,900 لكل متر مبني فيها مع الدرج والملحق، ونحو 3,700 إلى 4,300 لو قسمنا على مساحة الأرض كما في الإعلانات. وعلى نفس الأساس (كل متر مبني مع الممرات والدرج) تصير الشقق نحو 3,000، قريبة من الفلل، وشقة غرفتين في منفوحة تؤجر بنحو 17 ألفًا سنويًا. وصفقات صياح نفسها قليلة جدًا، ووسيط سعر المتر فيها 1,707 ريال وينخفض نحو 15% سنويًا منذ 2021. كل خيار يبدأ من قيمة الأرض اليوم لو بعناها (${H.money(land)})، فالربح هو ما يزيد على بيعها الآن. الشقق والفلل تحتاج تغيير الأرض من زراعية إلى سكني. وغرف العمال في الرياض تؤجر بنحو 1,200 إلى 1,800 ريال للغرفة شهريًا، واعتمدنا 1,300 لأن صياح أبعد، مع 30% مصاريف تشغيل لأن الإيجار يشمل الكهرباء والماء، وتقييم بعد 10 سنوات على عائد 10%. والطلب عليه يكبر لأن الوزارة تلزم الشركات بسكن جماعي مرخص، لكنه يحتاج رخصة سكن جماعي من بلدي وموافقة على الموقع.</p>
    ${how(T3.find(o => o.id === 'apts'), pct)}` };
  }
  const numbers = () => compare(21100513 /* shortcut: price sheet of 21 Dec 2026; visitors cannot read the owner's prices, update here if it changes */).html;
  const html = p => `<div data-p="${H.plots().indexOf(p)}" class="sy"><div class="act" style="margin:0 0 10px"><button class="btn" data-do="detail">رجوع للأرض</button></div>
    <div class="sy-c"><label><span>إيجار غرفة العمال <b id="syR">${H.fmt(A.room)}</b> ريال شهريًا</span><input type="range" min="900" max="2000" step="50" value="${A.room}" data-a="room"></label></div>
    <div id="syNum">${numbers()}</div></div>`;

  document.addEventListener('click', e => { const c = e.target.closest('.sy-chart [data-o]'); if (!c) return; SEL = c.dataset.o; c.closest('.sy-chart').innerHTML = chartBox(LAST, SEL); });
  const hover = e => { const svg = e.target.closest && e.target.closest('.sy-plot svg'); if (!svg) return; const d = JSON.parse(svg.dataset.s), vw = svg.viewBox.baseVal.width, r = svg.getBoundingClientRect(), B = Core.DEFAULTS.buildYears;
    const t = Math.max(0, Math.min(N, Math.round(((e.clientX - r.left) / r.width * vw - ml) / (vw - ml - mr) * N))), x = ml + t / N * (vw - ml - mr), tip = svg.parentNode.querySelector('.sy-tip'), xl = svg.querySelector('.sy-x');
    xl.setAttribute('x1', x); xl.setAttribute('x2', x); xl.setAttribute('visibility', 'visible');
    const w = v => v < 0 ? `أقل بـ <bdi>${Math.abs(v).toFixed(1)}</bdi> مليون` : `أكثر بـ <bdi>${v.toFixed(1)}</bdi> مليون`;
    tip.innerHTML = `<b>السنة ${t}</b>${t <= B ? ' · بناء' : ''}<br><i style="background:${BLUE}"></i>لو بعنا: ${t <= B ? '—' : w(d[0][t])}<br><i style="background:${ORANGE}"></i>بدون بيع: ${w(d[1][t])}`;
    tip.hidden = false; const px = x / vw * r.width, tw = tip.offsetWidth; tip.style.left = (px + 10 + tw <= r.width ? px + 10 : Math.max(0, px - 10 - tw)) + 'px'; };
  document.addEventListener('input', e => { const r = e.target.closest('.sy-inv [data-f]'); if (!r) return; FIN[r.dataset.f] = +r.value; const box = r.closest('.sy-inv'), o = LAST.find(x => x.id === SEL);
    box.querySelector(`[data-fl="${r.dataset.f}"]`).textContent = r.value + '%'; if (o) { const [t, b] = invResults(o); box.querySelector('.sy-invr1').innerHTML = t; box.querySelector('.sy-invr2').innerHTML = b; } });
  document.addEventListener('pointermove', hover); document.addEventListener('pointerdown', hover);
  document.addEventListener('input', e => { const r = e.target.closest('.sy [data-a]'); if (!r) return; A[r.dataset.a] = +r.value;
    $('syR').textContent = H.fmt(A.room); $('syNum').innerHTML = numbers(); });

  return { compare: (land, helpers) => { H = H || helpers; return compare(land); }, open: (p, helpers) => { H = helpers; H.open('أرض صياح: شقق أو فلل أو سكن عمال', html(p)); } };
})();

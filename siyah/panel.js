// The money panel beside the model: reads the controls, runs Fund, and fills tables laid out like a fund summary.
const Panel = (() => {
  const $ = id => document.getElementById(id), fmt = v => Math.round(v).toLocaleString('en-US'), n = (v, d = 1) => `<bdi dir="ltr">${Math.abs(v).toFixed(d)}</bdi>`;
  const M = (v, d = 1) => Math.abs(v) < 5e4 ? '<span class="z">—</span>' : v < 0 ? `<span class="neg"><bdi dir="ltr">(${(-v / 1e6).toFixed(d)})</bdi></span>` : n(v / 1e6, d); // millions; a cost in brackets
  const P = v => v === null ? '—' : `<bdi dir="ltr" class="${v < 0 ? 'neg' : ''}">${v < 0 ? '−' : ''}${Math.abs(v * 100).toFixed(1)}%</bdi>`, I = v => `<bdi dir="ltr">${fmt(v)}</bdi>`;
  const PL = (l, v) => `<bdi dir="ltr" class="nw">${l} <span class="${v < 0 ? 'neg' : ''}">${v < 0 ? '−' : ''}${Math.abs(v * 100).toFixed(1)}%</span></bdi>`; // ROI 41.8%
  // rent levels: [label, rent per villa a year, construction per m²]. Around Siyah and the city average carry the 11% that Satel's compound earns over its own district.
  const CASES = { near: ['حول صياح', 80000, 2000], city: ['متوسط الرياض', 116000, 2500], north: ['شمال الرياض مثل ساتل', 180000, 2852] };
  // villas listed for rent on Bayut and Aqar in 2026: district, rent a year, m² where the listing gives it
  const COMPS = [['طيبة', 50000], ['بدر', 55000], ['ديراب', 60000], ['نمار', 65000], ['ظهرة لبن', 65000], ['العزيزية', 70000, 257], ['ظهرة لبن', 70000, 270], ['بدر', 72000, 307], ['ضاحية نمار', 80000], ['ظهرة لبن', 90000], ['ظهرة لبن', 120000, 409], ['ظهرة لبن', 155000]];
  let L, S;

  const row = (l, a, b, cls = '') => `<tr class="${cls}"><th>${l}</th><td>${a}</td><td>${b}</td></tr>`;
  const table = (head, body, cls = '') => `<table class="${cls}">${head ? `<thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead>` : ''}<tbody>${body}</tbody></table>`;
  const years = q => { const y = q / 4, w = Math.floor(y), f = y - w; return (w === 1 ? 'سنة' : w === 2 ? 'سنتين' : `<bdi>${w}</bdi> ${w > 10 ? 'سنة' : 'سنوات'}`) + (f === .25 ? ' وربع' : f === .5 ? ' ونص' : f === .75 ? ' وثلاثة أرباع' : ''); };

  function render() {
    const r = Fund.run(S), avg = L.sell / S.units, be = Fund.solve(S, x => x.net >= 0);
    $('say').innerHTML = `<b>${S.units} فيلا للإيجار، دخلها الصافي ${n(r.noi / 1e6)} مليون بالسنة</b>
      <span>التكلفة مع الأرض ${n((S.land + r.devCost + r.brok) / 1e6)} مليون قبل القرض، والعائد عليها ${P(r.yld)} بالسنة. الإيجار وحده يغطيها في السنة ${n(Math.ceil(r.payback), 0)}.</span>
      <span>بعد ${S.holdY} سنوات تأجير، ومع قيمة الكمباوند: صافي النتيجة ${M(r.net)} مليون${r.irr === null ? '' : `، ${PL('IRR', r.irr)} بالسنة`}. التعادل عند إيجار ${I(be)} للفيلا سنويًا.</span>`;
    $('say').className = r.net > 0 ? 'gain' : '';

    $('t-sum').innerHTML = table(['', 'المساحة م²', 'ريال للمتر', 'المجموع (مليون)'], [
      ['الأرض، حصة عينية بسعر القائمة', `${I(S.landArea)} أرض`, I(S.land / S.landArea), M(S.land)],
      ['تكلفة المشروع: الأرض والبناء والتصميم', `${I(r.bua)} مبنية`, I((S.land + r.devCost) / r.bua), M(S.land + r.devCost)],
      ['الإيجار الصافي بالسنة', `${I(S.sell)} للتأجير`, I(r.noi / S.sell), M(r.noi)],
      ['قيمة الكمباوند بدخله (عائد ' + S.cap + '%)', `${I(S.sell)} للتأجير`, I(r.gross / S.sell), M(r.gross)]].map(x => `<tr><th>${x[0]}</th><td>${x[1]}</td><td>${x[2]}</td><td>${x[3]}</td></tr>`).join(''));

    const unit = t => { const b = Compound.bua(t), c = t === 'A' ? L.nA : L.nB; return `<tr><th>${Compound.TYPE[t].name}</th><td>${c}</td><td>${I(Compound.TYPE[t].w * Compound.D)}</td><td>${I(b)}</td><td>${I(S.rent * b / avg)}</td></tr>`; };
    $('t-units').innerHTML = table(['', 'العدد', 'القطعة م²', 'المبني م²', 'الإيجار سنويًا'], unit('A') + unit('B') + `<tr class="tot"><th>المجموع</th><td>${S.units}</td><td>${I(L.plots)}</td><td>${I(L.sell)}</td><td>${n(S.units * S.rent / 1e6)} مليون</td></tr>`, 'c4');
    $('unitnote').innerHTML = `الفيلا دورين وغرفة سطح: 4 غرف نوم، مجلس، صالة، مطبخ، غرفة خادمة، وموقف سيارتين قدام البيت. الفلل على ${n(L.plots / S.landArea * 100, 0)}% من الأرض، والشوارع ${n(L.roads / S.landArea * 100, 0)}%، والمرافق والحدائق ${n(L.open / S.landArea * 100, 0)}%.`;
    $('t-amen').innerHTML = table(['المرفق', 'وش فيه', 'التكلفة (مليون)'], L.amen.map(a => `<tr><th>${a.name}</th><td class="tx">${a.what}</td><td>${n(a.cost / 1e6, 2)}</td></tr>`).join('') + `<tr class="tot"><th>المجموع</th><td></td><td>${n(S.amen / 1e6, 2)}</td></tr>`);

    const T = r.Q, bar = (l, a, b, txt = '') => `<div><span>${l}</span><i><b style="left:${a / T * 100}%;width:${Math.max(.8, (b - a) / T * 100)}%">${txt}</b></i></div>`, tick = []; for (let y = 0; y * 4 <= T; y += 3) tick.push(`<em style="left:${y * 4 / T * 100}%">${2027 + y}</em>`);
    $('gantt').innerHTML = bar('رخص وتغيير استخدام وتصميم (9 أشهر)', 0, r.B0) + bar('البناء', r.B0, r.B1, 'سنتين') + bar('التأجير', r.B1, T, `${S.holdY} سنوات`) + `<div class="ax"><span></span><i>${tick.join('')}</i></div>`;

    const share = v => `<bdi dir="ltr">${(v / r.funding * 100).toFixed(0)}%</bdi>`;
    $('t-cap').innerHTML = table(null, row('قرض بنكي', share(r.debt) + ' من التمويل', M(r.debt)) + row('رأس المال', share(r.equity) + ' من التمويل', M(r.equity)) + row('الأرض (حصة عينية)', '', M(S.land), 'sub') + row('كاش من الشركة', '', M(r.cash), 'sub') + row('مجموع التمويل', '', M(r.funding), 'tot'));

    const pm = v => I(v / r.bua), c = (l, v, cls) => row(l, pm(v), M(v), cls);
    $('t-cost').innerHTML = table(['', 'ريال للمتر المبني', 'المجموع (مليون)'], [
      c('الأرض', S.land), row('سعر القائمة', pm(S.land), M(S.land), 'sub'), row('السعي وضريبة التصرفات (الأرض ملك الشركة)', '—', '—', 'sub'),
      c('التطوير', r.devCost), row(`بناء الفلل بـ ${I(S.hard)} للمتر`, pm(r.houses), M(r.houses), 'sub'), row('المسبح والنادي وباقي المرافق', pm(S.amen), M(S.amen), 'sub'), row('الشوارع والخدمات والسور والتشجير', pm(S.site), M(S.site), 'sub'),
      row(`تصميم وإشراف ورخص ${S.soft}%`, pm(r.soft), M(r.soft), 'sub'), row(`احتياطي ${S.cont}%`, pm(r.cont), M(r.cont), 'sub'), S.fund ? row(`أتعاب المطور ${S.dev}%`, pm(r.devFee), M(r.devFee), 'sub') : '', r.fit ? row('تأثيث جزئي', pm(r.fit), M(r.fit), 'sub') : '',
      row(`سعي التأجير ${S.brok}% من إيجار أول سنة`, pm(r.brok), n(r.brok / 1e6, 2)),
      c(`التمويل حتى نهاية التأجير`, r.interest + r.arrFee), row(`رسوم ترتيب القرض ${S.arr}%`, pm(r.arrFee), M(r.arrFee), 'sub'), row(`فوائد ${S.rate}%`, pm(r.interest), M(r.interest), 'sub'),
      S.fund ? c('مصاريف الصندوق', r.fundCost) + row(`إدارة ${S.mgmt}% سنويًا من رأس المال`, pm(r.fundCost - r.structFee - r.otherFund), M(r.fundCost - r.structFee - r.otherFund), 'sub') + row(`هيكلة ${S.struct}%`, pm(r.structFee), M(r.structFee), 'sub') + row('مصاريف أخرى', pm(r.otherFund), M(r.otherFund), 'sub') : '',
      c('مجموع التكاليف', r.cost, 'tot')].join(''));

    const e = (l, v, cls) => row(l, `<bdi dir="ltr" class="${v < 0 ? 'neg' : ''}">${v < 0 ? `(${fmt(-v / r.bua)})` : fmt(v / r.bua)}</bdi>`, M(v), cls);
    $('t-eco').innerHTML = table(['', 'ريال للمتر المبني', 'المجموع (مليون)'], e(`الإيجار الصافي ${S.holdY} سنوات`, r.rentSum) + e('قيمة الكمباوند في آخر المدة', r.gross) + e('الأرض', -S.land) + e('التطوير', -r.devCost) + e('سعي التأجير', -r.brok) + e(S.fund ? 'الناتج قبل التمويل والصندوق' : 'الناتج قبل التمويل', r.grossInc, 'tot') + e('التمويل', -(r.interest + r.arrFee)) + (S.fund ? e('مصاريف الصندوق', -r.fundCost) : '') + e('صافي النتيجة', r.net, 'tot'));
    $('t-ret').innerHTML = table(null, row('العائد السنوي على التكلفة', '', P(r.yld)) + row('الإيجار وحده يغطي التكلفة في', '', `السنة ${n(Math.ceil(r.payback), 0)}`) + row('عائد المشروع قبل القرض (IRR)', '', P(r.pirr)) + row('ROI على رأس المال', '', P(r.roi)) + row('IRR لرأس المال', '', P(r.irr), 'tot') + (r.debt > 1e5 ? row(`الباقي من القرض بعد ${S.holdY} سنوات تأجير (مليون)`, '', M(r.owed), 'sub') : ''));
    const sens = [-10, -5, 0, 5, 10].map(d => ({ d, v: S.rent * (1 + d / 100), r: Fund.run({ ...S, rent: S.rent * (1 + d / 100) }) }));
    $('t-sens').innerHTML = `<table class="sens"><tbody><tr><th>الإيجار</th>${sens.map(x => `<td><bdi dir="ltr">${x.d > 0 ? '+' : x.d < 0 ? '−' : ''}${Math.abs(x.d)}%</bdi></td>`).join('')}</tr><tr><th>ريال للفيلا سنويًا</th>${sens.map(x => `<td>${I(x.v)}</td>`).join('')}</tr><tr><th>صافي النتيجة (مليون)</th>${sens.map(x => `<td>${M(x.r.net)}</td>`).join('')}</tr><tr><th>IRR</th>${sens.map(x => `<td class="${x.r.irr === null || x.r.irr < .05 ? 'bad' : 'good'}">${P(x.r.irr)}</td>`).join('')}</tr></tbody></table>`;

    // debt and equity at the end of each quarter, stacked
    const W = Math.max(300, $('lev').clientWidth || 600), H = 200, l = 34, b = 32, top = Math.max(...r.q.bal.map((v, q) => v + r.q.eqBal[q])), step = [5e6, 1e7, 2e7, 2.5e7, 5e7].find(x => top / x <= 5) || 1e8, max = Math.ceil(top / step) * step, bw = (W - l) / (T + 1), y = v => (H - b) * (1 - v / max) + 10, peak = r.q.bal.reduce((m, v, q) => v > r.q.bal[m] ? q : m, 0);
    let g = ''; for (let v = 0; v <= max + 1; v += step) g += `<line x1="${l}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${Math.round(v / 1e6)}</text>`;
    r.q.bal.forEach((v, q) => { const eq = q === T ? 0 : r.q.eqBal[q], x = l + q * bw + 1, w = Math.max(1.5, bw - 2); if (q === T) return; g += `<g><title>${2027 + Math.floor(Math.max(0, q - 1) / 4)}، الربع ${(Math.max(1, q) - 1) % 4 + 1}: قرض ${(v / 1e6).toFixed(1)} مليون، رأس مال ${(eq / 1e6).toFixed(1)} مليون</title><rect x="${x}" y="${y(v)}" width="${w}" height="${y(0) - y(v)}" class="debt"/><rect x="${x}" y="${y(v + eq)}" width="${w}" height="${Math.max(0, y(v) - y(v + eq) - (v > 0 ? 2 : 0))}" class="eq"/></g>`; });
    for (let yr = 0; yr * 4 < T; yr += T > 20 ? 2 : 1) g += `<text x="${l + (yr * 4 + 1) * bw}" y="${H - 2}">${2027 + yr}</text>`;
    $('lev').innerHTML = `<svg viewBox="0 0 ${W} ${H + 4}" direction="ltr" role="img" aria-label="القرض ورأس المال كل ربع سنة بالمليون">${g}</svg>`;
    $('levnote').innerHTML = r.debt > 1e5 ? `أعلى قرض ${n(r.q.bal[peak] / 1e6)} مليون، ونسبته لرأس المال وقتها ${n(r.q.bal[peak] / r.q.eqBal[peak])}.` : 'بدون قرض: كل التمويل من الأرض والكاش.';

    const Y = Math.ceil(T / 4), by = a => { const o = Array(Y).fill(0); a.forEach((v, q) => o[Math.max(0, Math.ceil(q / 4) - 1)] += v); return o; }, neg = a => a.map(v => -v), add = (...a) => a[0].map((_, i) => a.reduce((s, x) => s + x[i], 0)), q = r.q;
    const land = q.dev.map((_, i) => i ? 0 : -S.land), op = add(land, neg(q.dev), neg(q.sm), neg(q.fund), q.rent, q.inc), eqIn = q.eq.map((v, i) => v + (i ? 0 : S.land)), fin = add(eqIn, q.draw, neg(q.rep), neg(q.fee), neg(q.int), neg(q.dist));
    const cf = (t, a, cls = '') => `<tr class="${cls}"><th>${t}</th>${by(a).map(v => `<td>${M(v)}</td>`).join('')}</tr>`;
    $('t-cf').innerHTML = `<table class="cf"><thead><tr><th>مليون ريال</th>${Array.from({ length: Y }, (_, i) => `<th>${2027 + i}</th>`).join('')}</tr></thead><tbody>${cf('الأرض', land)}${cf('التطوير', neg(q.dev))}${cf('سعي التأجير', neg(q.sm))}${S.fund ? cf('مصاريف الصندوق', neg(q.fund)) : ''}${cf('الإيجار الصافي', q.rent)}${cf('قيمة الكمباوند', q.inc)}${cf('تدفق المشروع', op, 'tot')}${cf('رأس المال (أرض وكاش)', eqIn)}${cf('القرض: سحب وسداد', add(q.draw, neg(q.rep)))}${cf('فوائد القرض ورسومه', add(neg(q.int), neg(q.fee)))}${cf('الصافي لنا', neg(q.dist))}${cf('تدفق التمويل', fin, 'tot')}</tbody></table>`;

    for (const [id, v] of [['rent', S.rent], ['hard', S.hard], ['ltv', S.ltv]]) $('o-' + id).textContent = id === 'ltv' ? v + '%' : fmt(v);
    document.querySelectorAll('[name=case]').forEach(x => { const q = CASES[x.value]; x.checked = q[1] === S.rent && q[2] === S.hard; });
  }

  function init(layout) {
    L = layout; S = { ...Fund.BASE, fund: false, units: L.homes.length, sell: L.sell, comm: L.comm, site: L.site, amen: L.amen.reduce((s, a) => s + a.cost, 0) };
    const med = COMPS.map(c => c[1]).sort((a, b) => a - b), mid = (med[5] + med[6]) / 2;
    $('t-comps').innerHTML = table(['الحي', 'الإيجار سنويًا', 'المساحة م²'], COMPS.map(c => `<tr><th>${c[0]}</th><td>${I(c[1])}</td><td>${c[2] || '—'}</td></tr>`).join('') + `<tr class="tot"><th>الوسيط</th><td>${I(mid)}</td><td></td></tr>`);
    $('pane').addEventListener('input', e => { const t = e.target;
      if (t.name === 'case') { [, S.rent, S.hard] = CASES[t.value]; for (const k of ['rent', 'hard']) $('i-' + k).value = S[k]; }
      else if (t.id === 'viafund') S.fund = t.checked; else if (t.id.startsWith('i-')) S[t.id.slice(2)] = +t.value; else return;
      render(); });
    render(); let was = 0; const levSize = new ResizeObserver(() => { const w = $('lev').clientWidth; if (w && Math.abs(w - was) > 1) { was = w; render(); } }); levSize.observe($('lev')); // the chart is drawn at its real width
  }
  return { init, COMPS, CASES };
})();

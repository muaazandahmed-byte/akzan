// Pure logic: the development study, reading a map location, finding its district.
const Core = {
  USES: ['apts', 'villas', 'office', 'mixed'],
  // Starting figures only; the page shows the source of each and every one can be changed.
  DEFAULTS: { aptCost: 3000, aptSale: 6400, aptNet: 80, vilCost: 2500, vilSale: 5450, vilNet: 100, offCost: 10780, offRent: 3320, offOcc: 85, offOpex: 20, offYield: 8, offNet: 80, soft: 12, margin: 20,
    brok: 2.5, permitUp: 5, permitCost: 35, permitMonths: 6, fee: 2.5, aptRent: 250, vilRent: 300, rentOpex: 15, buildYears: 2, hold: 10, alt: 5 },
  // a district's own market where we studied it, over the city averages above. Siyah, Dec 2026: flats in nearby Okaz sell for 3,500–4,000 per m², new duplex villas
  // about 2,900 per built m², 2-bed flats in Manfuha rent for 17,000 a year, economy turnkey building 1,800–2,000 per m².
  LOCAL: { 'صياح': { aptSale: 3800, aptCost: 2000, aptRent: 190, vilSale: 2900, vilCost: 1800, vilRent: 130 } },
  // average sale price per m² by district, 2026 Ministry of Justice deals via Raghdan (land and buildings together): the land value when no price is entered
  PRICE: { 'المربع': 5453, 'الوزارات': 7968, 'الصحافة': 10021, 'الملز': 5075, 'البديعة': 3297, 'المصانع': 860, 'النموذجية': 1864, 'صياح': 2010, 'الديرة': 4579 },

  // annual rate that makes the cash flows [[years from now, SAR], ...] worth zero today; null if there is none
  irr(f) {
    const npv = r => f.reduce((s, [t, v]) => s + v / (1 + r) ** t, 0); let lo = -0.99, hi = 10;
    if (npv(lo) * npv(hi) > 0) return null;
    for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; npv(lo) * npv(m) <= 0 ? hi = m : lo = m; }
    return (lo + hi) / 2;
  },

  // Four things the owner can do with one plot. p: {area, coverage, floors, far, land (SAR), type ('villas' or other), built (a building stands on it)}; a: assumptions.
  // Every case starts from the money a sale today would bring, so profit, ROI and IRR say what waiting and spending earn on top of selling now.
  options(p, a) {
    const pc = x => x / 100, now = p.land * (1 - pc(a.brok)), vil = p.type === 'villas', feeYr = p.built ? 0 : p.land * pc(a.fee);
    const floors = vil ? Math.min(3, p.floors) : p.floors, gfa = Math.min(p.area * p.coverage / 100 * floors, p.far > 0 ? p.area * p.far : Infinity);
    const net = gfa * pc(vil ? a.vilNet : a.aptNet), build = gfa * (vil ? a.vilCost : a.aptCost) * (1 + pc(a.soft));
    const sales = net * (vil ? a.vilSale : a.aptSale) * (1 - pc(a.brok)), noi = net * (vil ? a.vilRent : a.aptRent) * (1 - pc(a.rentOpex)), B = a.buildYears, done = B + 1;
    const res = (key, flows, years, extra = {}) => { const out = flows.reduce((s, [, v]) => s + Math.max(v, 0), 0), cost = -flows.reduce((s, [, v]) => s + Math.min(v, 0), 0);
      return { key, years, profit: out - cost, roi: cost ? (out - cost) / cost * 100 : 0, irr: Core.irr(flows), cost, ...extra }; };
    const yrs = a.permitMonths / 12, design = gfa * a.permitCost, k = 1 + pc(a.alt), pv = t => 1 / k ** t, spend = Array.from({ length: B }, (_, k) => [k + 1, -build / B]);
    const r = [
      { key: 'sell', years: 0, money: now, profit: 0, roi: 0, irr: null, cost: 0 },
      // design and licence fees now; a year's white land fee falls due while waiting, because a licence alone does not stop it
      res('permit', [[0, -now - design - feeYr], [yrs, p.land * (1 + pc(a.permitUp)) * (1 - pc(a.brok))]], yrs, { money: p.land * (1 + pc(a.permitUp)) * (1 - pc(a.brok)) - design - feeYr, fee: feeYr }),
      // building finished within the allowed time stops the fee, so the building cases pay none
      res('build', [[0, -now], ...spend, [done, sales]], done, { money: sales, gfa, build, sales }),
      res('rent', [[0, -now], ...spend, ...Array.from({ length: a.hold }, (_, k) => [done + k + 1, noi]), [done + a.hold, sales]], done + a.hold, { money: noi, gfa, build, noi, sales })
    ];
    const spendPV = now + spend.reduce((s2, [t, v]) => s2 - v * pv(t), 0), holdPV = Array.from({ length: a.hold }, (_, j) => pv(done + j + 1)).reduce((x, y) => x + y, 0);
    r[1].be = (now + design + feeYr) * k ** yrs / (p.land * (1 - pc(a.brok))) * 100 - 100; // % price rise the licence must bring
    r[2].be = net ? spendPV * k ** done / (net * (1 - pc(a.brok))) : 0; // sale price per m² the building must reach
    r[3].be = net ? (spendPV - sales * pv(done + a.hold)) / holdPV / (net * (1 - pc(a.rentOpex))) : 0; // yearly rent per m² the building must reach
    // year (from today) when rent, plus selling the units at today's value, first covers the land given up and the build; with extra 0, rent alone; null past 60 years
    const payYear = extra => { let c = 0; for (let k = 1; k <= 60; k++) { c += noi; if (c + extra >= now + build) return done + k; } return null; };
    r[3].sellFrom = payYear(sales); r[3].payback = payYear(0);
    if (p.built) r[1].na = true; // a licence to build means little where a building already stands
    const best = r.slice(1).filter(x => !x.na && x.irr !== null && x.irr * 100 > a.alt).sort((x, y) => y.irr - x.irr)[0] || r[0];
    return { list: r, best: best.key, gfa, now };
  },

  // p: {area, coverage (%), floors, far (floor area ratio, 0 = none), land (total SAR)}; a: assumptions. Returns one result per use.
  study(p, a) {
    const one = use => {
      const floors = use === 'villas' ? Math.min(3, p.floors) : p.floors, gfa = Math.min(p.area * p.coverage / 100 * floors, p.far > 0 ? p.area * p.far : Infinity);
      const k = use === 'apts' ? { c: a.aptCost, v: a.aptSale, n: a.aptNet } : use === 'villas' ? { c: a.vilCost, v: a.vilSale, n: a.vilNet }
        : { c: a.offCost, v: a.offRent * a.offOcc / 100 * (1 - a.offOpex / 100) / (a.offYield / 100), n: a.offNet };
      return { use, floors, gfa, net: gfa * k.n / 100, build: gfa * k.c * (1 + a.soft / 100), value: gfa * k.n / 100 * k.v };
    };
    return Core.USES.map(use => {
      let r;
      if (use === 'mixed') { const x = one('apts'), y = one('office'); r = { use, floors: p.floors }; for (const k of ['gfa', 'net', 'build', 'value']) r[k] = (x[k] + y[k]) / 2; }
      else r = one(use);
      r.cost = r.build + p.land; r.profit = r.value - r.cost; r.roi = r.cost ? r.profit / r.cost * 100 : 0;
      r.maxLand = r.value / (1 + a.margin / 100) - r.build; // the most the land can cost and still leave the target margin
      return r;
    });
  },

  // Land from us, building from a partner, in two halves: the first half's flats pay the partner back and build the rest. x = { flats, flat, sell %, build, put }
  partner(land, x) {
    const keep = x.flat * (1 - x.sell / 100), share = (x.flats * keep - x.build - land) / 2;
    return { first: x.flats / 2, income: x.flats / 2 * keep, put: x.put, share, back: x.put + share, own: land + share, even: (land + x.build) / (x.flats * (1 - x.sell / 100)) };
  },

  // Accepts "24.77, 46.64" or a full Google Maps link. Returns [lat, lng] or null.
  parseLoc(s) {
    s = String(s || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/،/g, ',');
    const m = s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || s.match(/(-?\d{1,2}\.\d+)\s*(?:,|%2C|\s)\s*\+?(-?\d{1,3}\.\d+)/i);
    if (!m) return null; const lat = +m[1], lng = +m[2];
    return lat > 16 && lat < 33 && lng > 34 && lng < 56 ? [lat, lng] : null; // Saudi Arabia only
  },
  inRing([y, x], r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][0] > y !== r[j][0] > y && x < (r[j][1] - r[i][1]) * (y - r[i][0]) / (r[j][0] - r[i][0]) + r[i][1]) c = !c; return c; },
  district(ll, list) { return list.findIndex(d => Core.inRing(ll, d.r)); },
  // Local 05…, 9665…, +966 5… all become 9665…
  phone(s) { let d = String(s || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g, '').replace(/^00/, ''); if (/^05\d{8}$/.test(d)) d = '966' + d.slice(1); else if (/^5\d{8}$/.test(d)) d = '966' + d; return /^\d{10,15}$/.test(d) && d[0] !== '0' ? d : ''; }
};
if (typeof module !== 'undefined') module.exports = Core;

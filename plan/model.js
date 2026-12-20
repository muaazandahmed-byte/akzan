// Akzan: highest and best use of each plot, and a quarterly cash flow plan for building them.
// Plain script: in the page it sets window.M; in node, require() returns it.
const M = (() => {
  // District prices, SAR per m². land: average deal price in the district, 2026 (Raghdan).
  // apt: price of a new apartment per sellable m². No published figure per district exists for these districts, so
  // central ones take the Riyadh average (6,245), north takes the Al Narjis band middle (6,200–8,500), south and west the south band middle (3,200–5,500).
  // off: yearly office rent per m², an estimate below Riyadh's Grade B average (above 1,500 in 2025), lower away from the business corridors.
  const DIST = {
    'المربع': { land: 5453, apt: 6245, off: 1200, zone: 'وسط' }, 'الوزارات': { land: 7968, apt: 6245, off: 1300, zone: 'وسط' }, 'الملز': { land: 5075, apt: 6245, off: 1100, zone: 'وسط' },
    'النموذجية': { land: 1864, apt: 6245, off: 1000, zone: 'وسط' }, 'الديرة': { land: 4579, apt: 6245, off: 1000, zone: 'وسط' }, 'الصحافة': { land: 10021, apt: 7350, off: 1500, zone: 'شمال' },
    'البديعة': { land: 3297, apt: 4350, off: 700, zone: 'غرب' }, 'المصانع': { land: 860, apt: 4350, off: 600, zone: 'جنوب' }, 'صياح': { land: 2010, apt: 4350, off: 500, zone: 'جنوب غرب' }
  };
  const A = {
    cityApt: 6245, vilRatio: 0.903,                       // villa price = 90.3% of the apartment price (5,640 ÷ 6,245, Riyadh 2025)
    aptCost: 3000, vilCost: 2500, offCost: 4000, whCost: 1200, soft: 12, margin: 20, brok: 2.5,
    aptNet: 80, vilNet: 100, offNet: 80, whNet: 95, aptUnit: 125, vilUnit: 350, offUnit: 150, whUnit: 500,
    resYield: 4, resOpex: 15,                             // homes: yearly rent 4% of price, less 15% costs and vacancy
    offOcc: 90, offOpex: 20, offYield: 9, vilRoads: 25,  // offices outside prime areas sell at a 9% yield; villa schemes on plots over 2,500 m² give 25% to roads
    whRent: 200, whOcc: 90, whOpex: 10, whYield: 8.5, mixOff: 30,
    preQ: 2, readyQ: 2, offplan: 60, opPay: 60, ltc: 50, rate: 8
  };
  const USES = ['apts', 'villas', 'office', 'mixed', 'wh'];
  const NAME = { apts: 'شقق للبيع', villas: 'فلل', office: 'مكاتب', mixed: 'متعدد الاستخدام', wh: 'مستودعات' };

  // Uses the plot may take. No zoning was given, so it follows the building ratio: 2 or more = commercial street,
  // 0.5 = industrial (Al Masani), farmland none until its use is changed. The owner can change this.
  const allowed = p => p.use === 'other' ? [] : p.far <= 0.6 ? ['wh'] : p.far >= 2 ? ['apts', 'villas', 'office', 'mixed'] : ['apts', 'villas'];

  function one(p, use, a, d) {
    const fl = Math.max(1, Math.ceil(p.floors - 1e-9)), floors = use === 'villas' ? Math.min(3, fl) : use === 'wh' ? 1 : fl;
    const roads = use === 'villas' && p.area > 2500 ? 1 - a.vilRoads / 100 : 1, gfa = Math.min(p.area * p.coverage / 100 * floors, p.far > 0 ? p.area * p.far : Infinity) * roads, sx = 1 + a.soft / 100;
    if (use === 'mixed') {
      const o = one({ ...p }, 'office', a, d), r = one({ ...p }, 'apts', a, d), m = a.mixOff / 100, mix = key => o[key] * m + r[key] * (1 - m);
      return { use, floors, gfa, net: mix('net'), units: Math.round(o.units * m) + Math.round(r.units * (1 - m)), gdv: mix('gdv'), noi: mix('noi'), cost: mix('cost'), res: r.gdv * (1 - m) / mix('gdv') };
    }
    let net, units, gdv, noi, cost;
    if (use === 'apts') { net = gfa * a.aptNet / 100; units = net / a.aptUnit; gdv = net * d.apt; noi = gdv * a.resYield / 100 * (1 - a.resOpex / 100); cost = gfa * a.aptCost * sx; }
    else if (use === 'villas') { net = gfa * a.vilNet / 100; units = gfa / a.vilUnit; gdv = net * d.apt * a.vilRatio; noi = gdv * a.resYield / 100 * (1 - a.resOpex / 100); cost = gfa * a.vilCost * sx; }
    else if (use === 'office') { net = gfa * a.offNet / 100; units = net / a.offUnit; noi = net * d.off * a.offOcc / 100 * (1 - a.offOpex / 100); gdv = noi / (a.offYield / 100); cost = gfa * a.offCost * sx; }
    else { net = gfa * a.whNet / 100; units = net / a.whUnit; noi = net * a.whRent * a.whOcc / 100 * (1 - a.whOpex / 100); gdv = noi / (a.whYield / 100); cost = gfa * a.whCost * sx; }
    return { use, floors, gfa, net, units: Math.max(1, Math.round(units)), gdv, noi, cost, res: use === 'apts' || use === 'villas' ? 1 : 0 }; // res: share of value in homes, the part sold off-plan
  }

  // Highest and best use: legally allowed, physically possible (some floor area), financially feasible (residual land value above zero),
  // and the most productive (highest residual). Residual = value ÷ (1 + developer margin) − build cost: what the land is worth for that use.
  function hbu(p, a = A, dist = DIST, allow = allowed(p)) {
    const d = dist[p.da], market = p.area * d.land;
    const uses = USES.map(u => { const r = one(p, u, a, d); r.legal = allow.includes(u); r.physical = r.gfa > 0; r.residual = r.gdv / (1 + a.margin / 100) - r.cost; r.feasible = r.legal && r.physical && r.residual > 0; return r; });
    const ok = uses.filter(u => u.feasible).sort((x, y) => y.residual - x.residual), best = ok[0] || null;
    return { p, market, uses, best, verdict: !best ? 'none' : best.residual > market ? 'develop' : 'land' };
  }

  const buildQ = r => r.use === 'villas' ? 4 : r.use === 'wh' ? 3 : (r.floors <= 4 ? 6 : r.floors <= 8 ? 8 : r.floors <= 14 ? 10 : 12) + (r.gfa > 40000 ? 2 : 0);

  // Quarterly cash flows. pr: [{p, use, start, keep (0–1)}]; H: building must be handed over by quarter H.
  // Spend: 10% over the design and licence quarters, 90% evenly over construction. Off-plan buyers pay part of the price in step with
  // construction (released from escrow) and the rest at handover; the other sold units sell in the quarters after handover.
  // The bank lends a share of what off-plan money does not cover; sales after handover repay it first; kept units earn rent.
  function plan(pr, H, a = A, dist = DIST) {
    const T = H + a.readyQ + 1, z = () => new Array(T).fill(0), tot = { spend: z(), coll: z(), rent: z(), draw: z(), repay: z(), int: z(), cf: z() };
    const rows = pr.map(x => {
      const r = one(x.p, x.use, a, dist[x.p.da]), b = buildQ(r), s = x.start, hand = s + a.preQ + b, sold = 1 - x.keep, S = r.gdv * sold * (1 - a.brok / 100);
      const op = a.offplan / 100 * r.res, pay = a.opPay / 100, cap = a.ltc / 100 * r.cost, f = { spend: z(), coll: z(), rent: z(), draw: z(), repay: z(), int: z(), cf: z(), bal: z() };
      for (let q = s; q < s + a.preQ && q < T; q++) f.spend[q] += 0.1 * r.cost / a.preQ;
      for (let q = s + a.preQ; q < hand && q < T; q++) { f.spend[q] += 0.9 * r.cost / b; f.coll[q] += S * op * pay / b; }
      if (hand < T) f.coll[hand] += S * op * (1 - pay);
      for (let q = hand + 1; q <= hand + a.readyQ && q < T; q++) f.coll[q] += S * (1 - op) / a.readyQ;
      for (let q = hand + 1; q < T; q++) f.rent[q] = r.noi * x.keep / 4;
      let bal = 0, drawn = 0;
      for (let q = 0; q < T; q++) {
        f.int[q] = bal * a.rate / 400;
        if (q < hand) { const need = Math.max(0, f.spend[q] - f.coll[q]); f.draw[q] = Math.min(a.ltc / 100 * need, cap - drawn); drawn += f.draw[q]; }
        else f.repay[q] = Math.min(bal, f.coll[q]);
        bal += f.draw[q] - f.repay[q]; f.bal[q] = bal;
        f.cf[q] = f.coll[q] + f.rent[q] - f.spend[q] + f.draw[q] - f.repay[q] - f.int[q];
      }
      for (const k in tot) f[k].forEach((v, q) => tot[k][q] += v);
      let c = 0, low = 0; f.cf.forEach(v => { c += v; low = Math.min(low, c); });
      return { ...x, r, b, hand, late: hand > H, sold, sales: S, keptValue: r.gdv * x.keep, keptRent: r.noi * x.keep, keptUnits: Math.round(r.units * x.keep), soldUnits: r.units - Math.round(r.units * x.keep), debt: bal, alone: -low, f };
    });
    let c = 0, low = 0, lowQ = 0; const cum = tot.cf.map((v, q) => { c += v; if (c < low) { low = c; lowQ = q; } return c; });
    const debt = rows.reduce((s, x) => s + x.debt, 0), kept = rows.reduce((s, x) => s + x.keptValue, 0);
    // project return before financing: the land at its market value and the building costs, against sales, rent and what the kept units are worth at the end
    const land = rows.reduce((s, x) => s + x.p.area * dist[x.p.da].land, 0), flows = tot.coll.map((v, q) => v + tot.rent[q] - tot.spend[q]); flows[0] -= land; flows[T - 1] += kept;
    const qi = irr(flows);
    return { rows, tot, cum, T, H, peak: -low, peakQ: lowQ, debt, kept, rent: rows.reduce((s, x) => s + x.keptRent, 0), cash: c, irr: qi === null ? null : (1 + qi) ** 4 - 1,
      land, cost: rows.reduce((s, x) => s + x.r.cost, 0), sales: rows.reduce((s, x) => s + x.sales, 0), interest: tot.int.reduce((s, v) => s + v, 0), late: rows.some(x => x.late) };
  }

  function irr(f) { // per period; null if the flows never change sign
    const npv = r => f.reduce((s, v, t) => s + v / (1 + r) ** t, 0); let lo = -0.99, hi = 1;
    if (npv(lo) * npv(hi) > 0) return null;
    for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; npv(lo) * npv(m) <= 0 ? hi = m : lo = m; }
    return (lo + hi) / 2;
  }

  // Start quarters that need the least own money: try every start for each project in turn, keep the best, repeat until nothing moves.
  // That search can stop at a local best, so it runs from several starting layouts and keeps the best (quick: from the given layout only).
  // A small pull towards early starts breaks ties so the programme finishes as soon as it can.
  function optimise(pr, H, a = A, dist = DIST, quick = false) {
    const max = v => Math.max(0, H - a.preQ - buildQ(one(v.p, v.use, a, dist[v.p.da]))), cost = pr.map(v => one(v.p, v.use, a, dist[v.p.da]).cost);
    const order = pr.map((_, i) => i).sort((i, j) => cost[j] - cost[i]), stag = pr.map((v, i) => Math.round(max(v) * order.indexOf(i) / Math.max(1, pr.length - 1)));
    const inits = quick ? [pr.map(v => v.start)] : [pr.map(v => v.start), pr.map(() => 0), pr.map(max), stag];
    let best = null;
    for (const init of inits) {
      const x = pr.map((v, i) => ({ ...v, start: Math.min(init[i], max(v)) })), score = () => plan(x, H, a, dist).peak + x.reduce((s, v) => s + v.start, 0) * 1e3;
      let sc = score();
      for (let pass = 0; pass < 6; pass++) {
        let moved = false;
        for (const v of x) { let keep = v.start; for (let s = 0; s <= max(v); s++) { if (s === keep) continue; v.start = s; const t = score(); if (t < sc - 1) { sc = t; keep = s; moved = true; } } v.start = keep; }
        if (!moved) break;
      }
      if (!best || sc < best.sc) best = { x, sc };
    }
    return best.x;
  }

  return { DIST, A, USES, NAME, allowed, one, hbu, buildQ, plan, irr, optimise };
})();
if (typeof module !== 'undefined') module.exports = M;

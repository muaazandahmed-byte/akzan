// The compound's money, quarter by quarter, laid out like a real-estate fund model. Pure numbers: no page, no 3D.
// The page only rents (mode 'rent'); mode 'sale' stays so the engine can be checked against SAFA's own project.
const Fund = {
  // Starting figures. Ratios marked SAFA come from the UH 16k fund model (Nov 2026); the rest have their source on the page.
  BASE: {
    landArea: 19894.6, land: 21100513, own: true, // our own plot at the price list of 21 Dec 2026, put in as an in-kind share (own: false = bought with cash)
    price: 3800, rent: 80000, hard: 2000,       // sale per m² of unit, yearly rent per unit, construction per m² of house
    soft: 8, cont: 5, dev: 10,                  // % of construction (SAFA 8), contingency %, developer's fee % of works + design (SAFA 10)
    brok: 2.5, mkt: 1.3,                        // % of sales (SAFA 2.5 and 5.0 M on 378.4 M)
    ltv: 50, rate: 7, arr: 1,                   // loan % of all funding, interest and fee (SAFA 7 and 1)
    fund: true, mgmt: 1.1, struct: 1, other: 2e5, // fund manager % of equity a year, set-up % of equity, other costs a year (SAFA)
    permitQ: 3, buildQ: 8, saleQ: 4, saleLead: 2, // quarters: permits and change of use, building, selling (starts 2 quarters before the end)
    mode: 'rent', occ: 85, opex: 25, cap: 9, holdY: 10, fit: 40000, // renting: occupancy, running costs, yield it is valued at, years counted, part furnishing
  },

  irr(flows) { // yearly rate for [[years, SAR], ...]; null when there is none
    const npv = r => flows.reduce((s, [t, v]) => s + v / (1 + r) ** t, 0); let lo = -.95, hi = 5;
    if (npv(lo) * npv(hi) > 0) return null;
    for (let i = 0; i < 120; i++) { const m = (lo + hi) / 2; npv(lo) * npv(m) <= 0 ? hi = m : lo = m; }
    return (lo + hi) / 2;
  },

  run(S) { // S: BASE plus the layout {units, sell (m² of houses), comm (m² of shared buildings), site, amen (SAR)}
    const pc = x => x / 100, sale = S.mode === 'sale', B0 = S.permitQ, B1 = B0 + S.buildQ, S0 = B1 - S.saleLead;
    const Q = sale ? S0 + S.saleQ : B1 + S.holdY * 4, zero = () => Array(Q + 1).fill(0);
    const houses = S.sell * S.hard, works = houses + S.site + S.amen, fit = sale ? 0 : S.units * S.fit;
    const soft = works * pc(S.soft), cont = works * pc(S.cont), devFee = S.fund ? (works + soft) * pc(S.dev) : 0;
    const noi = S.units * S.rent * pc(S.occ) * (1 - pc(S.opex)), exit = noi / pc(S.cap);
    const gross = sale ? S.sell * S.price : exit, brok = (sale ? gross : S.units * S.rent) * pc(S.brok), mkt = sale ? gross * pc(S.mkt) : 0; // renting: agents take 2.5% of the first year's rent

    const dev = zero(), sm = zero(), inc = zero(), rent = zero();
    for (let q = 1; q <= Q; q++) {
      if (q <= B0) dev[q] += soft / 2 / B0; // half the design money before building, half during; all of it during if there is no permit time
      if (q > B0 && q <= B1) dev[q] += (works + cont + devFee + soft / (B0 ? 2 : 1)) / S.buildQ;
      if (q === B1) dev[q] += fit;
      if (sale && q > S0) { inc[q] += gross / S.saleQ; sm[q] += brok / S.saleQ; }
      if (sale && q > S0 - 2 && q <= S0) sm[q] += mkt / 2; // the campaign runs before the first sale, so it needs funding too
      if (!sale && q > B1) rent[q] = noi / 4 * ([.35, .7][q - B1 - 1] || 1); // filling up over two quarters
    }
    if (!sale) { inc[Q] += gross; sm[B1] += brok; } // the compound is kept: its value at the end is counted, no selling cost

    // who pays: our cash first, then the bank up to its share; income clears costs, then the loan, then goes to us.
    // total funding depends on interest and fund fees, which depend on funding, so repeat until it settles
    const kind = S.own ? S.land : 0; let F = S.land + dev.reduce((a, b) => a + b, 0), r;
    for (let k = 0; k < 80; k++) {
      const debtCap = F * pc(S.ltv), cashCap = Math.max(0, F - kind - debtCap), eq0 = kind + cashCap;
      const o = { eq: zero(), draw: zero(), rep: zero(), dist: zero(), int: zero(), fee: zero(), fund: zero(), bal: zero(), eqBal: zero() };
      let bal = 0, cash = 0, drawn = 0; o.eqBal[0] = kind;
      if (S.fund) o.fund[0] = eq0 * pc(S.struct);
      for (let q = 0; q <= Q; q++) {
        if (q) { o.int[q] = bal * pc(S.rate) / 4; if (S.fund) o.fund[q] = eq0 * pc(S.mgmt) / 4 + S.other / 4; }
        let need = dev[q] + sm[q] + o.int[q] + o.fund[q] - inc[q] - rent[q] + (q ? 0 : S.land - kind);
        if (need > 0) {
          const e = Math.min(need, Math.max(0, cashCap - cash)); o.eq[q] = e; cash += e; need -= e;
          const d = Math.min(need / (1 - pc(S.arr)), Math.max(0, debtCap - drawn)); o.draw[q] = d; o.fee[q] = d * pc(S.arr); bal += d; drawn += d; need -= d * (1 - pc(S.arr));
          if (need > 1) { o.eq[q] += need; cash += need; }
        } else {
          let left = -need; if (q === Q) o.owed = bal; const rp = Math.min(left, bal); // spare income pays the loan down before anything reaches us
          o.rep[q] = rp; bal -= rp; left -= rp; o.dist[q] = left;
        }
        if (q === Q && bal > 1) { o.eq[q] += bal; cash += bal; o.rep[q] += bal; bal = 0; } // sales too weak to clear the loan: we pay the rest
        o.bal[q] = bal; o.eqBal[q] = kind + cash;
      }
      r = { ...o, cash, drawn }; const next = kind + cash + drawn; if (Math.abs(next - F) < 1) { F = next; break; } F = next;
    }

    const sum = a => a.reduce((x, y) => x + y, 0), t = q => q / 4;
    const equity = kind + r.cash, interest = sum(r.int), arrFee = sum(r.fee), fundCost = sum(r.fund), rentSum = sum(rent), revenue = gross + rentSum;
    const devCost = sum(dev), cost = S.land + devCost + sum(sm) + interest + arrFee + fundCost, net = revenue - cost, grossInc = revenue - S.land - devCost - sum(sm);
    const eqF = r.dist.map((v, q) => [t(q), v - r.eq[q] - (q ? 0 : kind)]), prF = dev.map((v, q) => [t(q), inc[q] + rent[q] - v - sm[q] - (q ? 0 : S.land)]);
    return { S, Q, B0, B1, S0, years: Q / 4, works, houses, soft, cont, devFee, fit, noi, exit, gross, brok, mkt, rentSum, revenue, devCost, interest, arrFee, fundCost,
      structFee: S.fund ? r.fund[0] : 0, otherFund: S.fund ? S.other / 4 * Q : 0, funding: F, equity, cash: r.cash, debt: r.drawn, cost, net, grossInc, owed: r.owed || 0, payback: noi > 0 ? t(B1) + (S.land + devCost + sum(sm)) / noi : null, // owed: loan left before the final value; payback: year rent alone has covered land and works
      yld: noi / (S.land + devCost + sum(sm)), roi: net / equity, irr: Fund.irr(eqF), pirr: Fund.irr(prF), bua: S.sell + S.comm,
      q: { dev, sm, inc, rent, ...r } };
  },

  // the price (or rent) where the target is met: net profit 0, or an equity IRR
  solve(S, ok) { const k = S.mode === 'sale' ? 'price' : 'rent'; let lo = S[k] * .2, hi = S[k] * 6; if (!ok(Fund.run({ ...S, [k]: hi }))) return null;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; ok(Fund.run({ ...S, [k]: m })) ? hi = m : lo = m; } return hi; },
};
if (typeof module !== 'undefined') module.exports = Fund;

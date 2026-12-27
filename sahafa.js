// The Al Sahafah study: what each use earns on this plot, from numbers that each carry their source and can be changed on the page.
// Areas and parking bays come from the drawings (design.py); the owner's changed prices are kept in the site's database as prices/sahafa.
const Sahafa = (() => {
  const SRC = {
    own: ['التصميم المرسل: 3 بدروم', ''],
    aqarO: ['عقار: مكاتب حي الصحافة', 'https://sa.aqar.fm/%D9%85%D9%83%D8%AA%D8%A8-%D9%84%D9%84%D8%A5%D9%8A%D8%AC%D8%A7%D8%B1/%D8%A7%D9%84%D8%B1%D9%8A%D8%A7%D8%B6/%D8%B4%D9%85%D8%A7%D9%84-%D8%A7%D9%84%D8%B1%D9%8A%D8%A7%D8%B6/%D8%AD%D9%8A-%D8%A7%D9%84%D8%B5%D8%AD%D8%A7%D9%81%D8%A9'],
    aqarA: ['عقار: شقق حي الصحافة', 'https://sa.aqar.fm/%D8%B4%D9%82%D9%82-%D9%84%D9%84%D8%A5%D9%8A%D8%AC%D8%A7%D8%B1/%D8%A7%D9%84%D8%B1%D9%8A%D8%A7%D8%B6/%D8%B4%D9%85%D8%A7%D9%84-%D8%A7%D9%84%D8%B1%D9%8A%D8%A7%D8%B6/%D8%AD%D9%8A-%D8%A7%D9%84%D8%B5%D8%AD%D8%A7%D9%81%D8%A9/%D8%B3%D9%86%D9%88%D9%8A'],
    kfR: ['نايت فرانك: محلات الرياض، صيف 2026', 'https://www.knightfrank.com.sa/site-assets/pdf/report2026/saudi-arabia-retail-market-overview-summer-2026.pdf'],
    rag: ['رغدان: تشغيل برج مكاتب', 'https://raghdan.sa/en/news/grade-a-office-investment-how-to-design-and-lease-buildings-for/'],
    rlb: ['RLB: تكاليف البناء في الرياض، دليل 2026، ص 13', 'https://www.rlb.com/wp-content/uploads/sites/1/2026/01/2026-RLB-Rider-Digest_Sydney_Digital_2.pdf#page=13'],
    kfC: ['نايت فرانك عبر Zawya: تكلفة الشقق 2026', 'https://www.zawya.com/en/business/construction/saudi-projects-value-hits-2.07trln-construction-real-estate-takes-major-share-1510840'],
    lynx: ['Lynx: احتياطي مشاريع الرياض', 'https://lynxcontracting.com/everything-you-need-to-know-before-building-commercially-in-riyadh/'],
    auc: ['السعودية الإخبارية: مزاد ديسمبر 2026', 'https://alsaudi.news/ecconomy/0112/131608'],
    htl: ['Clarix عن هيئة الإحصاء، الربع الثاني 2026', 'https://www.clarixconsult.com/hospitality-radar'],
    htlO: ['أرقام عن هيئة الإحصاء، الربع الثاني 2026', 'https://www.argaam.com/en/article/articledetail/id/1941147'],
    srv: ['أرقام عن هيئة الإحصاء، الربع الأول 2026', 'https://www.argaam.com/en/article/articledetail/id/1925881'],
    gop: ['Amusement Logic: ربحية فنادق الرياض 2025', 'https://amusementlogic.com/general-news/why-the-middle-east-is-the-most-profitable-hotel-region-in-the-world/']
  };
  // key: [group, name, unit, first value, source, how the figure was read there, highest value accepted]
  const K = {
    office: ['الإيجار', 'المكاتب', 'ريال للمتر في السنة', 2008, 'aqarO', 'برج بالن بلو على العليا: الدور 398.4 م² بـ 800,000', 1e5],
    shop: ['الإيجار', 'الكوفي والمحلات', 'ريال للمتر في السنة', 2403, 'kfR', 'متوسط مجمعات الرياض المفتوحة', 1e5],
    flat: ['الإيجار', 'الشقق', 'ريال للمتر في السنة', 976, 'aqarA', 'شقة 123 م² بـ 120,000 في السنة', 1e5],
    adr: ['الإيجار', 'ليلة الفندق', 'ريال', 535, 'htl', 'متوسط فنادق مدينة الرياض', 1e5],
    adrS: ['الإيجار', 'ليلة الشقة الفندقية', 'ريال', 206, 'srv', 'متوسط المملكة، ما وجدنا رقمًا للرياض', 1e5],
    occ: ['التشغيل', 'المؤجر من المبنى', '%', 90, 'rag', 'مثالهم يحسب 10% فاضي', 100],
    opex: ['التشغيل', 'مصاريف التشغيل', '% من الدخل', 12.3, 'rag', '600 ألف من دخل 4.86 مليون', 100],
    occH: ['التشغيل', 'إشغال الفندق', '%', 42.9, 'htl', 'فنادق مدينة الرياض', 100],
    occS: ['التشغيل', 'إشغال الشقق الفندقية', '%', 52.7, 'htlO', 'منطقة الرياض', 100],
    gop: ['التشغيل', 'ربح التشغيل الفندقي', '% من الدخل', 48, 'gop', 'متوسط الرياض في 2025', 100],
    levels: ['البناء', 'أدوار البدروم', 'دور', 3, 'own', 'كل دور فيه نحو 68 موقفًا', 12],
    bOffice: ['البناء', 'برج مكاتب 50 دور', 'ريال للمتر', 13350, 'rlb', 'وسط فئة المكاتب الفاخرة (Premium)، وهي من 8,200 إلى 18,500', 1e5],
    bLow: ['البناء', 'مكاتب 4 أدوار', 'ريال للمتر', 6900, 'rlb', 'أقل رقم لمكاتب فئة أ', 1e5],
    bFlat: ['البناء', 'برج شقق', 'ريال للمتر', 10800, 'kfC', 'أعلى رقم للأبراج السكنية', 1e5],
    bHotel: ['البناء', 'فندق 3 نجوم', 'ريال للمتر', 10000, 'rlb', 'أعلى رقم، بدون الأثاث', 1e5],
    bBase: ['البناء', 'البدروم', 'ريال للمتر', 4700, 'rlb', 'أقل رقم لمواقف البدروم', 1e5],
    spare: ['البناء', 'احتياطي', '%', 10, 'lynx', 'من 10% إلى 15%', 100],
    land: ['الأرض', 'سعر الأرض', 'ريال للمتر', 25000, 'auc', 'مبنى تجاري في الصحافة انباع بهذا السعر لمتر الأرض', 1e6]
  };
  const PLOT = 2500, LEVEL = 2500;
  const SHOPCARS = 504 * 8 / 100;                                                  // cafe and restaurant: 8 bays per 100 m2
  // 50 floors: 3 podium + 47 tower. bays drawn: 65 on the first basement, 68 on each one below, 5 at the door. 246 hotel rooms = 6 on each of 41 floors
  const TOWER = { gfa: 16880, main: 12476, shops: 504, rooms: 246, bays: n => n ? 65 + 68 * (n - 1) + 5 : 5, asked: true, carsOffice: 12476 / 25 + SHOPCARS, carsShop: SHOPCARS };
  // the same 50 floors kept to the 11,875 m2 of the plot's file: a thinner tower (design_slim.py)
  const SLIM = { ...TOWER, gfa: 11875, main: 7423, carsOffice: 7423 / 25 + SHOPCARS };
  // four storeys under SB-T5.1: the setbacks allow 7,002 m2; half the ground floor is shops; that code counts bays on gross area; basements are as many as the bays need
  const CODE = { gfa: 7002, main: 4718, shops: 729, rooms: 98, bays: n => n ? 70 + 73 * (n - 1) + 5 : 5, carsOffice: (7002 - 937) / 25 + 937 * 3 / 100, carsShop: 937 * 3 / 100 };
  const USES = { office: 'مكاتب', flat: 'شقق', hotel: 'فندق 3 نجوم', serv: 'شقق فندقية' };
  const FLAT = 123;                                                                // m2, the size of the flat the rent was read from

  function calc(V, use, B = TOWER) {
    const flats = Math.floor(B.main / FLAT), cars = Math.ceil(({ office: B.carsOffice, flat: flats + B.carsShop, hotel: B.rooms + B.carsShop, serv: B.rooms + B.carsShop })[use] - 1e-9);
    let levels = 0; if (B.asked) levels = Math.round(V.levels); else while (cars > B.bays(levels)) levels++;
    const have = B.bays(levels), gap = Math.max(0, cars - have);
    const keep = V.occ / 100 * (1 - V.opex / 100), shops = B.shops * V.shop * keep;
    const main = { office: B.main * V.office * keep, flat: B.main * V.flat * keep, hotel: B.rooms * 365 * V.adr * V.occH / 100 * V.gop / 100, serv: B.rooms * 365 * V.adrS * V.occS / 100 * V.gop / 100 }[use];
    const build = B.gfa * { office: B.asked ? V.bOffice : V.bLow, flat: V.bFlat, hotel: V.bHotel, serv: V.bFlat }[use], base = levels * LEVEL * V.bBase, cost = (build + base) * (1 + V.spare / 100), land = PLOT * V.land, net = main + shops;
    return { use, cars, have, gap, levels, flats, build, base, cost, land, net, onCost: net / cost, onAll: net / (cost + land), years: cost / net };
  }
  const first = () => Object.fromEntries(Object.entries(K).map(([k, v]) => [k, v[3]]));
  const sound = (k, v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= K[k][6] && !(v === 0 && /^(b|land)/.test(k));
  const merge = E => { const V = first(); for (const k in K) if (E && sound(k, E[k])) V[k] = E[k]; return V; };       // a stored value that is not a sound number keeps ours
  const number = t => { const s = String(t).replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[\u06f0-\u06f9]/g, d => d.charCodeAt(0) - 0x6f0).replace(/\u066b/g, '.').replace(/[\s,\u066c\u060c\u200e\u200f]/g, ''); return /^\d+(\.\d+)?$/.test(s) ? +s : null; };
  return { SRC, K, TOWER, SLIM, CODE, USES, calc, first, merge, sound, number };
})();
if (typeof module !== 'undefined') module.exports = Sahafa;

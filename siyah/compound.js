// A housing proposal: where every home, road and shared building goes (layout) and how it is drawn (build). The compound is the default; redf.js passes its own plan.
// Same coordinates as the map: metres from the plot's centre, x to the east, z to the south.
const housing = (o = {}) => {
  const D = o.D || 18.5, ROAD = o.ROAD || 8, FRONT = 5.5, REAR = 2, DEEP = D - FRONT - REAR; // plot depth; street width; car space in front; back yard; house depth
  const TYPE = o.TYPE || { A: { w: 8.5, name: 'نموذج أ' }, B: { w: 10.5, name: 'نموذج ب (طرفية)' } };
  const bua = k => TYPE[k].w * DEEP * 2.5; // ground, first and half a floor on the roof
  const SPINE = o.SPINE || [-3, 5]; // the north-south street
  // The chosen arrangement. rows, south to north: [north edge, which way the houses face (1 south, -1 north), first x east of the middle street, false = nothing east of it]
  const PLAN = o.PLAN || {
    rows: [[71.8, -1], [45.3, 1], [26.8, -1], [.3, 1, 22], [-22.2, -1, 22], [-48.7, 1], [-67.2, -1, false]],
    streets: [[63.8, 'شارع 1'], [18.8, 'الشارع الرئيسي'], [-30.2, 'شارع 3'], [-75.2, 'شارع النادي', [16, -70.2]]], // north edge of each; the last narrows past the middle street into the visitors' parking
    // shared places: [id, name, x, z, w, d, m² of building, cost in SAR, what it holds]
    amen: [
      ['club', 'النادي', -30, -80.8, 26, 9, 468, 2150000, 'دورين: جيم رجال، جيم وسبا نساء، كافيه يفتح على المسبح'],
      ['pool', 'المسبح', -9, -86.5, 9, 12, 0, 1250000, 'مسبح 180 م² وجاكوزي وكبائن وجلسات، يستره جدار ونخيل من الشارع'],
      ['kids', 'مسبح الأطفال', -15.4, -97.6, 6, 5, 0, 170000, 'مسبح ضحل 6×5 م قدام مسبح الكبار'],
      ['padel', 'ملعبا بادل', -32.4, -101, 20, 20, 0, 560000, 'ملعبان بزجاج وإضاءة ورا النادي، 25 م عن أقرب فيلا'],
      ['hall', 'قاعة المناسبات', 19, -60.4, 14, 9, 126, 480000, 'قاعة ومجلس جنب مواقف الزوار، وحولها حديقة'],
      ['garden', 'الحديقة الوسطى', 13.5, 9.2, 15.4, 17.6, 0, 420000, 'نافورة وجلسات ومظلة شواء، أول ما تدخل من البوابة'],
      ['play', 'ألعاب الأطفال', 13.5, -6.4, 15, 11, 0, 340000, 'أرضية مطاطية ومظلة، وسط البيوت'],
      ['nurs', 'الحضانة', 13.5, -17.4, 14, 8.4, 118, 380000, 'تفتح على ألعاب الأطفال'],
      ['pray', 'المصلى', -9.6, 77.3, 10.6, 9, 95, 420000, 'مصلى للسكان بقبة ومنارة'],
      ['gate', 'البوابة الرئيسية', -52.6, 22.8, 4, 3, 24, 450000, 'بوابة حجر وغرفتا حراسة وكاميرات على ممر 11 م'],
    ],
  };
  // the pool's outline: it follows the slanted north-east boundary, 3 m of deck all round
  const POOL = [[-13.5, -92.5], [-5.2, -92.5], [4.6, -83.8], [4.6, -80.5], [-13.5, -80.5]];

  function layout(flat, plan = PLAN) {
    const P = []; for (let i = 0; i < flat.length; i += 2) P.push([flat[i], flat[i + 1]]);
    const cut = z => { const xs = []; P.forEach(([x1, y1], i) => { const [x2, y2] = P[(i + 1) % P.length]; if ((y1 > z) !== (y2 > z)) xs.push(x1 + (z - y1) / (y2 - y1) * (x2 - x1)); }); return xs.length ? [Math.min(...xs), Math.max(...xs)] : [0, 0]; };
    // the plot's west and east limits along a strip z0..z1 (the narrowest reading), pulled in by m metres
    const span = (z0, z1, m = .6) => { let a = -1e9, b = 1e9; for (const z of [z0, z1, ...P.map(p => p[1]).filter(z => z > z0 && z < z1)]) for (const e of [-1e-6, 1e-6]) { const [l, r] = cut(z + e); if (z + e < z0 || z + e > z1) continue; a = Math.max(a, l); b = Math.min(b, r); } return [a + m, b - m]; };
    // most villas in a run of L metres, then the longest fit; the wider type only at the two ends
    const fill = L => { let best = []; for (let b = 0; b <= 2; b++) { const a = Math.floor((L - b * TYPE.B.w) / TYPE.A.w + 1e-9); if (a < 0 || (b === 2 && a < 1)) continue; const n = a + b, len = a * TYPE.A.w + b * TYPE.B.w, B = best.length ? best.len : 0;
      if (n > best.length || (n === best.length && len > B)) { best = Array(n).fill('A'); if (b) best[0] = 'B'; if (b > 1) best[n - 1] = 'B'; best.len = len; } } return best; };
    const homes = [];
    for (const [z, face, east = SPINE[1]] of plan.rows) {
      const [w, e] = span(z, z + D);
      for (const [x0, x1, west] of [[w, Math.min(e, SPINE[0]), true], [Math.max(w, east || 0), east === false ? -1e9 : e, false]]) {
        if (x1 - x0 < TYPE.A.w) continue; const run = fill(x1 - x0); if (west) run.reverse();
        let x = west ? x1 - run.len : x0; for (const k of run) { homes.push({ k, x: x + TYPE[k].w / 2, z: z + D / 2, w: TYPE[k].w, face }); x += TYPE[k].w; }
      }
    }
    const streets = plan.streets.map(([z, name, tail]) => { const [a, b] = cut(z), [c, d] = cut(z + ROAD); return { name, z0: z, z1: z + ROAD, q: tail ? [[a, z], [tail[0], z], [tail[0], tail[1]], [SPINE[1], tail[1]], [SPINE[1], z + ROAD], [c, z + ROAD]] : [[a, z], [b, z], [d, z + ROAD], [c, z + ROAD]] }; }); // ends follow the boundary
    const top = plan.streets[plan.streets.length - 1][0];
    streets.push({ name: 'الشارع الأوسط', ns: true, z0: top, z1: 86, q: [[SPINE[0], top], [SPINE[1], top], [SPINE[1], 86], [SPINE[0], 86]] });
    const amen = plan.amen.map(([id, name, x, z, w, d, m2, cost, what]) => ({ id, name, x, z, w, d, m2, cost, what }));
    const poly = q => Math.abs(q.reduce((s, [x, z], i) => { const n = q[(i + 1) % q.length]; return s + x * n[1] - n[0] * z; }, 0)) / 2, count = k => homes.filter(h => h.k === k).length;
    const area = poly(P), roads = streets.reduce((s, r) => s + poly(r.q), 0) - plan.streets.length * ROAD * ROAD, plots = homes.reduce((s, h) => s + h.w * D, 0), comm = amen.reduce((s, a) => s + a.m2, 0);
    // roads and utilities 350 SAR/m², 15,000 a villa for connections, planting 180/m², boundary wall 900/m: planning estimates
    const wall = P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + Math.hypot(p[0] - q[0], p[1] - q[1]); }, 0);
    const open = area - plots - roads, site = roads * 350 + homes.length * 15000 + open * 180 + wall * 900;
    return { P, homes, streets, amen, nA: count('A'), nB: count('B'), area, roads, plots, open, comm, wall, site, sell: count('A') * bua('A') + count('B') * bua('B') };
  }

  // Draws the whole proposal into one THREE.Group.
  function build(L, h) {
    const { G, T, Y, TAU, rnd, palms, trees, shrubs, blooms, put, box, flatPoly, round, ring, wall, arch, win, pergola, street8, boundary, park, pool, lounger, parasol, sofa, dome, within, flush, plant } = Kit(h);
    // ground, streets with pavements, the survey's 8 m street on the east side and the link to the 11 m lane on the west
    flatPoly('grass', L.P, Y);
    const inset = s => { if (s.ns) { const [a, b, c, d] = s.q; return [[a[0] + 1, a[1]], [b[0] - 1, b[1]], [c[0] - 1, c[1]], [d[0] + 1, d[1]]]; } return s.q.map(([x, z]) => [x, z === s.z1 ? z - 1 : z === s.z0 ? z + 1 : z]); };
    for (const s of L.streets) { flatPoly('walk', s.q, Y + .08); flatPoly('street', inset(s), Y + (s.ns ? .2 : .16)); }
    street8(L.P);
    const main = L.streets[1]; flatPoly('road', [[-60, main.z0 + .5], [main.q[0][0] + 1, main.z0 + .5], [main.q[3][0] + 1, main.z1 - .5], [-60, main.z1 - .5]], Y + .05);

    // boundary wall: stucco panels between stone piers under a thin bronze cap; it opens at the two gates
    const gates = [[main.q[0][0], main.z0 + 4, 4.6], [main.q[1][0], main.z0 + 4, 4.4]];
    if (L.amen.length) boundary(L.P, gates);

    // the villas: three facades on the same house
    const beside = (v, side) => L.homes.some(o => o.z === v.z && Math.abs(o.x - (v.x + side * (v.w + o.w) / 2)) < .1);
    L.homes.forEach((v, i) => {
      const s = v.face, w = v.w, m = i % 2 ? 1 : -1, F = D / 2 - FRONT, B = F - DEEP, kind = i % 3, b = (mat, lx, y, lz, sx, sy, sz) => box(mat, v.x + s * lx, Y + y, v.z + s * lz, sx, sy, sz), W = (lx, y, lz, ww, hh, st) => win(v.x + s * lx, Y + y, v.z + s * lz, ww, hh, 'x', st);
      const bx = -m * w * .19, dx = m * w * .3; // the bay's side and the door's side
      b('stucco', 0, 0, F - DEEP / 2, w - .04, 6.75, DEEP); b('bronze', 0, 6.75, F - DEEP / 2, w - .02, .07, DEEP + .06); b('walk', 0, 6.82, F - 2.7, w - .4, .04, 5.2);
      b(kind === 1 ? 'stone' : 'cream', 0, 6.8, B + 2.75, w - .5, 3.1, 5.5); b('white', 0, 9.9, B + 2.95, w - .2, .2, 6.5); W(-m * w * .12, 6.95, B + 5.53, w * .52, 2.4); // roof room under an overhanging slab
      for (const x of [-1, 1]) b('stucco', x * (w / 2 - .12), 6.8, F - 2.6, .22, 1.1, 5.2); b('clear', 0, 6.85, F - .1, w - .5, 1, .05); b('bronze', 0, 7.85, F - .1, w - .5, .06, .08); // terrace rail
      b('cushion', -m * w * .2, 6.86, F - 2.4, 2.2, .45, .85); b('cushion', -m * w * .2, 6.86, F - 1.95, 2.2, .75, .2); blooms.push([v.x + s * m * w * .36, v.z + s * (F - .7), .34, 6.9]);
      // ground floor
      b('stone', dx, 0, F + .05, w * .38, 3.25, .14); b('wood', dx, 0, F + .14, 1.4, 2.7, .1); b('gold', dx - m * .5, .8, F + .23, .05, 1.2, .06); b('lamp', dx + m * 1.05, 1.7, F + .16, .1, .5, .08); W(bx, .3, F + .05, w * .44, 2.6);
      b('white', dx, 3.02, F + .85, w * .4, .2, 1.8); b('wood', dx, 2.98, F + .85, w * .38, .05, 1.7); b('lamp', dx, 2.95, F + .9, w * .28, .03, .08);
      // first floor
      const bay = ['stone', 'stucco', 'cream'][kind], bw = w * .57;
      b(bay, bx, 3.3, F + .55, bw, .3, 1.1); b(bay, bx, 6.35, F + .55, bw, .45, 1.1); for (const x of [-1, 1]) b(bay, bx + x * (bw / 2 - .15), 3.6, F + .55, .3, 2.75, 1.1); W(bx, 3.6, F + (kind === 2 ? .3 : .55), bw - .6, 2.75);
      if (kind === 2) b('screen', bx, 3.6, F + 1, bw - .6, 2.75, .05); else { b('clear', bx, 3.6, F + 1.02, bw - .6, .95, .05); b('bronze', bx, 4.55, F + 1.02, bw - .6, .05, .07); }
      b(kind === 1 ? 'stone' : 'wood', dx, 3.4, F + .06, w * .33, 3.2, .12); W(dx, 3.9, F + .1, w * .13, 2.3);
      for (const x of [-1, 1]) b('stucco', x * (w / 2 - .1), 0, F + .55, .2, 6.75, 1.15); // fins between neighbours
      // back and any open side
      for (const x of [-1, 1]) W(x * w * .23, 3.95, B - .03, w * .26, 1.8); W(0, .2, B - .03, w * .56, 2.5);
      for (const x of [-1, 1]) if (!beside(v, s * x)) { const X = v.x + s * x * (w / 2 + .03); box('stone', X, Y, v.z + s * (F - DEEP / 2), .12, 3.25, DEEP - .3); for (const q of [3, 7.6]) win(X, Y + 3.95, v.z + s * (F - q), 1.8, 1.9, 'z'); win(X + s * x * .05, Y + .7, v.z + s * (F - 3), 2.4, 1.9, 'z'); }
      // front court: paving, a planted strip, a car under slats
      b('paver', 0, .02, F + FRONT / 2, w - .1, .1, FRONT); b('stone', -m * (w / 2 - .95), .02, F + 3.2, 1.6, .42, 4); b('soil', -m * (w / 2 - .95), .1, F + 3.2, 1.36, .38, 3.76); b('stucco', w / 2 - .1, 0, F + FRONT / 2 + .6, .2, 1.2, FRONT - 1.2); b('bronze', w / 2 - .1, 1.2, F + FRONT / 2 + .6, .24, .05, FRONT - 1.2);
      const gx = v.x - s * m * (w / 2 - .95), gz = k => v.z + s * (F + k); trees.push([gx, gz(3.5), .5 + rnd() * .1, .45]); for (const k of [1.7, 2.5, 4.6]) (rnd() < .5 ? blooms : shrubs).push([gx, gz(k), .4 + rnd() * .12, .45]);
      if (kind !== 1) pergola(v.x + s * m * w * .13, v.z + s * (F + 3.35), w * .5, 3.9, 2.75);
      if (rnd() < .62) park(v.x + s * m * w * .13, v.z + s * (F + 2.95), Math.PI / 2 * (rnd() < .5 ? 1 : -1));
      b('stucco', 0, 0, -D / 2 + .1, w, 2.4, .2); b('stucco', w / 2 - .1, 0, -D / 2 + REAR / 2, .2, 2.4, REAR); shrubs.push([v.x - w * .3, v.z - s * (D / 2 - .7), .42, .1], [v.x + w * .3, v.z - s * (D / 2 - .7), .42, .1]);
      b('grey', w * .3, 10.1, B + 1.4, 1, .85, .8); b('grey', w * .16, 10.1, B + 1.4, 1, .85, .8); for (const k of [0, 1, 2]) { const g = new T.BoxGeometry(1.05, .05, 1.9); g.rotateX(.24); g.translate(v.x - w * .32 + k * 1.15, Y + 10.45, v.z + s * (B + 2.9)); put('solar', g); }
    });

    const am = Object.fromEntries(L.amen.map(a => [a.id, a])), DECK = L.amen.length ? [[-17, -76.4], [17, -76.4], [-3.5, -94.6], [-10.7, -101], [-21.8, -101], [-21.8, -90.8], [-17, -90.8]] : [];
    if (L.amen.length) {

    // the club: stone volume floating on glass, deep roof, glazed cafe towards the pool
    let a = am.club; const ce = a.x + a.w / 2, cn = a.z - a.d / 2, cs = a.z + a.d / 2;
    box('deck', a.x, Y, a.z, a.w, .16, a.d); box('stucco', a.x - 1, Y + .16, a.z, a.w - 4, 3.5, a.d - 2.4); win(a.x - 1, Y + .16, cs - 1.15, a.w - 4.2, 3.4, 'x', 1.9); win(a.x - 1, Y + .16, cn + 1.15, a.w - 4.2, 3.4, 'x', 1.9); win(ce - 2.95, Y + .16, a.z, a.d - 2.6, 3.4, 'z', 1.6);
    box('stone', a.x, Y + 3.7, a.z, a.w, 3.7, a.d); box('wood', a.x, Y + 3.62, a.z, a.w - .1, .08, a.d - .1); win(ce + .04, Y + 4.2, a.z, a.d - 1.6, 2.8, 'z', 1.5); for (const z of [cs + .04, cn - .04]) { win(a.x + 5, Y + 4.2, z, 13, 2.8, 'x', 1.6); box('screen', a.x - 7.4, Y + 4, z + Math.sign(z - a.z) * .12, 9.6, 3.1, .06); }
    for (let k = 0; k < 8; k++) for (const z of [cs - .3, cn + .3]) box('bronze', a.x - a.w / 2 + .5 + k * (a.w - 1) / 7, Y + .16, z, .22, 3.5, .22); for (const z of [-1.8, 1.8]) box('bronze', ce - .4, Y + .16, a.z + z, .22, 3.5, .22);
    box('white', a.x, Y + 7.4, a.z, a.w + 2, .3, a.d + 1.6); box('gold', a.x, Y + 7.34, a.z, a.w + 2.04, .07, a.d + 1.64); box('grey', a.x - 6, Y + 7.7, a.z, 5, 1.1, 3); for (let k = 0; k < 9; k++) { const g = new T.BoxGeometry(1.05, .05, 3.2); g.rotateX(.2); g.translate(a.x + k * 1.2, Y + 8.1, a.z); put('solar', g); }
    box('lamp', a.x, Y + 3.58, cs - .5, a.w - 3, .03, .1); box('lamp', a.x, Y + 3.58, cn + .5, a.w - 3, .03, .1);
    // terrace between the club and the courts
    flatPoly('deck', [[-43.1, -85.3], [-17, -85.3], [-17, -90.8], [-42.6, -90.8]], Y + .1); for (let k = 0; k < 4; k++) { const x = -38.5 + k * 6; parasol(x, -88, 1.8); round('wood', x, Y + .1, -88, .5, .5, .72, 14); for (const q of [-1, 1]) box('cushion', x + q, Y + .1, -88, .5, .5, .6); }

    // the pool terrace, behind a wall and a row of dense trees so neither street nor villas look in
    flatPoly('deck', DECK, Y + .1);
    wall('stone', [-16.8, -76], [-1, -76], Y, 3, .3); wall('stone', [3, -76], [16.4, -76], Y, 3, .3); for (const x of [-1, 3]) box('stone', x, Y, -76, .7, 3.9, .8); box('white', 1, Y + 3.9, -76, 5.4, .25, 1.8); box('gold', 1, Y + 3.84, -76, 5.44, .06, 1.84); box('screen', 1, Y, -76, 3.3, 3.2, .08); // entrance on the axis of the middle street
    for (const [x0, x1] of [[-16.6, -1.6], [3.6, 15.4]]) { box('stone', (x0 + x1) / 2, Y, -77.1, x1 - x0, .55, 1.4); box('hedge', (x0 + x1) / 2, Y + .4, -77.1, x1 - x0 - .3, 1.5, 1.1); for (let x = x0 + 1.2; x < x1; x += 2.4) trees.push([x, -77.1, 1.02 + rnd() * .1, .4]); }
    wall('hedge', [15.4, -77.6], [-3.4, -94.2], Y, 3.3, .9);
    pool(POOL); for (let k = 0; k < 3; k++) box('white', -13.2 + k * .35, Y + .1, -86, .35, .16 - k * .03, 3); pool(ring(8.9, -80.3, 1.7), 'floor'); // steps, whirlpool
    for (let k = 0; k < 8; k++) { lounger(-11.8 + k * 2, -79.1, 1); if (k % 2) parasol(-12.8 + k * 2, -78.6); } for (let k = 0; k < 4; k++) { const q = k / 3, g = [2.9 - q * 6, -87.3 - q * 5.3]; round('cushion', g[0], Y + .1, g[1], .75, .75, .4, 18); }
    for (const z of [-87.6, -90.9, -94]) { box('wood', -18.6, Y + .1, z, 3.2, .16, 2.7); for (const i of [-1, 1]) for (const j of [-1, 1]) box('white', -18.6 + i * 1.5, Y + .1, z + j * 1.25, .12, 2.6, .12); box('white', -18.6, Y + 2.7, z, 3.4, .14, 2.9); for (const j of [-1, 1]) box('sail', -19.4, Y + .3, z + j * 1.25, 1.4, 2.4, .05); sofa(-19.2, z, 1.3, 2.2); }
    a = am.kids; pool([[a.x - 3, a.z - 1.6], [a.x - 1.6, a.z - 2.5], [a.x + 1.6, a.z - 2.5], [a.x + 3, a.z - 1.6], [a.x + 3, a.z + 1.6], [a.x + 1.6, a.z + 2.5], [a.x - 1.6, a.z + 2.5], [a.x - 3, a.z + 1.6]]); round('teal', a.x, Y + .2, a.z, .14, .12, 2.1, 10); dome('yellow', a.x, Y + 2.1, a.z, 1.15, .5); round('jet', a.x, Y + .3, a.z, 1.1, 1.08, 1.9, 20);
    for (const p of [[-15.4, -80], [12.4, -78.9], [7.8, -83.4], [-1.2, -91.4], [-7, -96.2], [-20.6, -99.6], [-15.9, -92.8]]) palms.push([...p, .92 + rnd() * .2]);

    // padel: glass and mesh, blue turf, lights
    a = am.padel; box('paver', a.x, Y, a.z, a.w + .5, .08, a.d + .4); for (const j of [-1, 1]) { const x = a.x + j * 5; box('turf', x, Y, a.z, 9.8, .14, 19.8); for (const z of [-7, 7]) box('white', x, Y + .12, a.z + z, 9.7, .03, .06); box('white', x, Y + .12, a.z, .06, .03, 14); box('mesh', x, Y + .14, a.z, 9.8, .85, .04); box('white', x, Y + .97, a.z, 9.8, .07, .06);
      for (const e of [-1, 1]) { box('clear', x, Y + .14, a.z + e * 9.9, 9.8, 3, .05); box('mesh', x, Y + 3.14, a.z + e * 9.9, 9.8, 1, .04); for (let k = 0; k <= 5; k++) box('dark', x - 4.9 + k * 1.96, Y, a.z + e * 9.9, .08, 4.15, .08); for (const q of [-1, 1]) box('clear', x + e * 4.9, Y + .14, a.z + q * 7.9, .05, 3, 4); box('mesh', x + e * 4.9, Y + .14, a.z, .04, 3, 9.6); for (let k = -4; k <= 4; k++) box('dark', x + e * 4.9, Y, a.z + k * 2.45, .08, 3.15, .08); box('dark', x + e * 4.9, Y + 3.14, a.z, .08, .08, 19.8);
        for (const q of [-1, 1]) { round('dark', x + e * 4.9, Y, a.z + q * 4.9, .07, .06, 6.2, 8); box('dark', x + e * 4.5, Y + 6.1, a.z + q * 4.9, 1, .1, .5); box('lamp', x + e * 4.4, Y + 6.06, a.z + q * 4.9, .7, .04, .4); } } }

    // the central garden: a fountain, four lawns, benches and a barbecue pergola
    a = am.garden; box('paver', a.x, Y, a.z, a.w, .1, a.d); for (const i of [-1, 1]) for (const j of [-1, 1]) { const x = a.x + i * 4.75, z = a.z + j * 5.4; box('hedge', x, Y, z, 5.4, .62, 6.2); box('grass', x, Y + .1, z, 4.6, .56, 5.4); blooms.push([a.x + i * 2.7, a.z + j * 3, .5, .4], [a.x + i * 6.7, a.z + j * 7.7, .5, .4]); palms.push([x + i * .4, z + j * .5, 1.05 + rnd() * .12]); box('wood', a.x + i * 1.6, Y + .35, a.z + j * 5.2, .5, .1, 2); box('stone', a.x + i * 1.6, Y, a.z + j * 5.2, .4, .35, 1.6); }
    round('stone', a.x, Y + .05, a.z, 2.75, 2.75, .55, 40); flatPoly('floor', ring(a.x, a.z, 2.45), Y + .61); flatPoly('water', ring(a.x, a.z, 2.45), Y + .65); round('stone', a.x, Y + .6, a.z, .5, .34, .95, 20); round('stone', a.x, Y + 1.5, a.z, .3, 1.25, .3, 28); flatPoly('water', ring(a.x, a.z, 1.12), Y + 1.82); round('jet', a.x, Y + 1.8, a.z, .13, .03, 1.7, 8); round('jet', a.x, Y + .65, a.z, 1.32, 1.24, .95, 26); for (let k = 0; k < 8; k++) { const q = k / 8 * TAU; round('jet', a.x + Math.cos(q) * 2, Y + .65, a.z + Math.sin(q) * 2, .07, .02, .8, 6); }
    pergola(a.x + 5.9, a.z, 3.2, 3.6, 2.7); sofa(a.x + 6.9, a.z, .8, 3); box('stone', a.x + 5.4, Y, a.z, .9, .45, 1.6);

    // playground under a sail, nursery beside it
    a = am.play; box('rubber', a.x, Y, a.z, a.w, .14, a.d); round('teal', a.x - 3, Y + .12, a.z + 1.5, 3.1, 3.1, .05, 32); round('yellow', a.x + 3.6, Y + .12, a.z - 2, 2.5, 2.5, .05, 32); round('cushion', a.x + 4.6, Y + .1, a.z + 3, 1.5, 1.5, .05, 28);
    for (const i of [-.8, .8]) for (const j of [-.8, .8]) round('wood', a.x - 3 + i, Y, a.z + 1.5 + j, .09, .09, 3.4, 8); box('wood', a.x - 3, Y + 1.6, a.z + 1.5, 1.8, .12, 1.8); { const g = new T.ConeGeometry(1.7, 1.1, 4); g.rotateY(Math.PI / 4); g.translate(a.x - 3, Y + 3.9, a.z + 1.5); put('teal', g); } for (const q of [-1, 1]) { const g = new T.BoxGeometry(3.4, .08, .75); g.rotateZ(-q * .52); g.translate(a.x - 3 + q * 2.25, Y + .95, a.z + 1.5); put('yellow', g); }
    for (const i of [-1, 1]) box('bronze', a.x + 3.6 + i * 1.7, Y, a.z - 2, .1, 2.5, .1); box('bronze', a.x + 3.6, Y + 2.45, a.z - 2, 3.6, .1, .1); for (const i of [-.8, .8]) { box('dark', a.x + 3.6 + i, Y + .6, a.z - 2, .5, .08, .3); for (const j of [-.22, .22]) box('grey', a.x + 3.6 + i + j, Y + .6, a.z - 2, .02, 1.9, .02); }
    { const g = new T.PlaneGeometry(12, 9.4, 10, 10), p = g.attributes.position; g.rotateX(-Math.PI / 2); for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 6, v = p.getZ(i) / 4.7; p.setY(i, 4.9 + u * v * 1.1); } g.computeVertexNormals(); g.translate(a.x, Y, a.z); put('sail', g); for (const i of [-1, 1]) for (const j of [-1, 1]) round('bronze', a.x + i * 6, Y, a.z + j * 4.7, .1, .08, 4.9 + i * j * 1.1 + .1, 8); }
    a = am.nurs; box('stucco', a.x, Y, a.z, a.w, 3.8, a.d); box('white', a.x, Y + 3.8, a.z, a.w + 1.2, .22, a.d + 1.2); box('wood', a.x, Y + 3.74, a.z, a.w + 1.1, .06, a.d + 1.1); for (let k = 0; k < 4; k++) { const x = a.x - 5 + k * 3.3; win(x, Y + .3, a.z + a.d / 2, 2.3, 2.7); win(x, Y + .3, a.z - a.d / 2, 2.3, 2.7); box(['rubber', 'yellow', 'teal', 'turf'][k], x + 1.65, Y, a.z + a.d / 2 + .1, .5, 3.7, .35); box(['rubber', 'yellow', 'teal', 'turf'][k], x + 1.65, Y, a.z - a.d / 2 - .1, .5, 3.7, .35); } win(a.x - a.w / 2, Y + .3, a.z, 5, 2.7, 'z');

    // events hall in its own garden, beside the visitors' parking
    a = am.hall; box('deck', a.x, Y, a.z, a.w + 3, .12, a.d + 3); box('stone', a.x, Y, a.z, a.w, 5.2, a.d); box('white', a.x, Y + 5.2, a.z, a.w + 1.6, .3, a.d + 1.6); box('gold', a.x, Y + 5.14, a.z, a.w + 1.64, .07, a.d + 1.64); for (let k = 0; k < 5; k++) for (const e of [-1, 1]) { arch('bronze', a.x - 5.4 + k * 2.7, Y + .1, a.z + e * a.d / 2, 1.96, 4.24, .22); arch('glass', a.x - 5.4 + k * 2.7, Y + .1, a.z + e * a.d / 2, 1.76, 4.1, .3); } for (const q of [-2.6, 0, 2.6]) { arch('bronze', a.x - a.w / 2, Y + .1, a.z + q, 1.96, 4.24, .22, 'x'); arch(q ? 'glass' : 'wood', a.x - a.w / 2, Y + .1, a.z + q, 1.76, 4.1, .3, 'x'); }
    box('paver', 8, Y, -63.9, 6, .1, 12.6); for (let k = 0; k <= 5; k++) box('white', 8, Y + .1, -70.2 + k * 2.52, 5, .02, .1); for (const k of [0, 1, 3]) park(8, -68.9 + k * 2.52, 0); park(9, -71.6, 0);
    // prayer room
    a = am.pray; box('stucco', a.x, Y, a.z, a.w, 4.8, a.d); box('stone', a.x, Y, a.z, a.w + .12, .9, a.d + .12); box('white', a.x, Y + 4.8, a.z, a.w + .3, .3, a.d + .3); for (let k = 0; k < 20; k++) for (const e of [-1, 1]) { const g = new T.ConeGeometry(.3, .5, 4); g.translate(a.x - a.w / 2 + .3 + k * (a.w - .6) / 19, Y + 5.3, a.z + e * a.d / 2); put('white', g); } round('stucco', a.x, Y + 5, a.z, 2.5, 2.5, .9, 28); dome('white', a.x, Y + 5.9, a.z, 2.45, 1.12); round('gold', a.x, Y + 8.5, a.z, .12, .02, 1.3, 8);
    for (const k of [-3.2, 0, 3.2]) for (const e of [-1, 1]) { arch('stone', a.x + k, Y + .5, a.z + e * a.d / 2, 1.9, 3.7, .2); arch(k || e > 0 ? 'glass' : 'wood', a.x + k, Y + .5, a.z + e * a.d / 2, 1.5, 3.4, .3); } { const x = a.x + a.w / 2 - 1, z = a.z + 3.2; box('stucco', x, Y, z, 1.7, 9.5, 1.7); box('white', x, Y + 9.5, z, 2.5, .3, 2.5); round('stucco', x, Y + 9.8, z, .65, .6, 3, 16); round('white', x, Y + 12.8, z, .85, .85, .2, 16); dome('white', x, Y + 13, z, .72, 1.4); round('gold', x, Y + 14, z, .07, .02, 1, 8); }

    // gates: a wide canopy on stone piers over the main one, a simple one in the east
    for (const [gx, dir] of [[main.q[0][0] + 3, 1], [main.q[1][0] - 2, -1]]) { const zc = main.z0 + 4, big = dir > 0; for (const e of [-1, 1]) { box('stone', gx, Y, zc + e * 5.1, big ? 3 : 1.4, big ? 6.6 : 4.6, 1.5); if (big) { box('screen', gx, Y + 1, zc + e * 4.32, 1.8, 4.6, .05); box('lamp', gx + 1.52, Y + 1, zc + e * 5.1, .04, 4.4, .08); box('lamp', gx - 1.52, Y + 1, zc + e * 5.1, .04, 4.4, .08); } box('white', gx + dir * (big ? 3.4 : 1.2), Y + .95, zc + e * 1.9, .1, .1, 3.5); }
      box('white', gx, Y + (big ? 6.6 : 4.6), zc, big ? 6.4 : 2, .45, 13); box('wood', gx, Y + (big ? 6.54 : 4.54), zc, big ? 6.3 : 1.9, .06, 12.9); box('gold', gx, Y + (big ? 7.05 : 5.05), zc, big ? 6.44 : 2.04, .1, 13.04); if (big) { box('stone', gx + 2, Y, zc, 3, .9, 1.3); win(gx + 2, Y + .9, zc - .6, 3, 1.7); win(gx + 2, Y + .9, zc + .6, 3, 1.7); box('white', gx + 2, Y + 2.6, zc, 3.5, .18, 1.8); } }

    }
    flush();

    // planting wherever there is open ground, lamps along the streets
    const busy = [...L.homes.map(v => [v.x, v.z, v.w / 2, D / 2]), ...L.amen.map(q => [q.x, q.z, q.w / 2, q.d / 2]), ...(L.amen.length ? [[8, -63.9, 3.4, 6.6], [-30, -88, 13, 3], [-52, 22.8, 5, 7]] : [])], free = (x, z, r) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([i, j]) => within(L.P, x + i, z + j) && !within(DECK, x + i, z + j) && !L.streets.some(s => within(s.q, x + i * .6, z + j * .6))) && busy.every(([bx, bz, hw, hd]) => Math.abs(x - bx) > hw + r * .6 || Math.abs(z - bz) > hd + r * .6);
    for (let x = -58; x < 90; x += 3.4) for (let z = -132; z < 94; z += 3.4) { const tx = x + rnd() * 1.6, tz = z + rnd() * 1.6; if (free(tx, tz, 1.3)) (rnd() < .3 ? palms : trees).push([tx, tz, .78 + rnd() * .4, 0]); else if (free(tx, tz, .5)) (rnd() < .45 ? blooms : shrubs).push([tx, tz, .55 + rnd() * .3, 0]); }
    const lamps = []; L.streets.forEach(s => { const xs = s.q.map(p => p[0]).sort((p, q) => p - q); if (s.ns) { for (let z = s.z0 + 14; z < s.z1; z += 18) lamps.push([s.q[0][0] + .5, z]); return; } for (let x = xs[1] + 6; x < xs[2] - 4 || (s.q.length > 4 && x < -6); x += 15) if (Math.abs(x - (SPINE[0] + SPINE[1]) / 2) > ROAD / 2 + 1) lamps.push([x, s.z0 + .5]); });
    plant(lamps);
    return G;
  }

  return { layout, build, PLAN, POOL, TYPE, SPINE, D, DEEP, FRONT, REAR, bua };
};
const Compound = housing();
if (typeof module !== 'undefined') module.exports = Object.assign(Compound, { housing });

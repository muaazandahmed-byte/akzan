{
const $ = id => document.getElementById(id), doc = document.documentElement;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
let en = store.get('lang') === 'en';
// Eight websites in one: each owner's opens at #LETTER. A is the company's own; the others carry the same name with their letter.
const SITES = ['A', 'S', 'O', 'H', 'M', 'L', 'N', 'MS'], siteOf = h => { const w = h.slice(1).toUpperCase(); return SITES.includes(w) ? w : ''; };
let who = siteOf(location.hash) || 'A'; // whose land is shown; plots without a letter belong to A
const t = (a, e) => en ? e : a, fmt = n => Math.round(n).toLocaleString('en-US'), fmt1 = n => (+n).toLocaleString('en-US', { maximumFractionDigits: 1 });
const money = n => { const m = Math.abs(n) >= 1e6, v = m ? (n / 1e6).toLocaleString('en-US', { maximumFractionDigits: 1 }) : fmt(n); return en ? `<bdi>SAR ${v}${m ? ' million' : ''}</bdi>` : `<bdi dir="ltr">${v}</bdi>${m ? ' مليون' : ''} ريال`; };
const m2 = n => `<bdi>${fmt(n)}</bdi> ${t('م²', 'm²')}`;

const TYPE = {
  lots: ['أراضٍ سكنية', 'Residential land'], villas: ['فلل', 'Villas'], apts: ['شقق', 'Apartments'], blocks: ['عمائر سكنية', 'Residential buildings'], townhouse: ['تاون هاوس', 'Townhouses'],
  retail: ['تجاري', 'Commercial'], office: ['مكاتب', 'Offices'], shops: ['محلات', 'Shops'], showroom: ['معارض تجارية', 'Showrooms'], hq: ['مقرات شركات', 'Company headquarters'],
  hotel: ['فنادق', 'Hotels'], aparthotel: ['شقق فندقية', 'Serviced apartments'], resort: ['منتجعات', 'Resorts'], chalets: ['شاليهات', 'Chalets'],
  warehouse: ['مستودعات', 'Warehouses'], factory: ['مصانع', 'Factories'], workshop: ['ورش', 'Workshops'], logistics: ['مراكز توزيع', 'Distribution centres'],
  resmix: ['سكني وتجاري', 'Homes and shops'], offmix: ['تجاري وإداري', 'Shops and offices'], mixed: ['تطوير متعدد الاستخدامات', 'Mixed-use development'],
  stables: ['إسطبلات ومراكز فروسية', 'Stables and equestrian centres'], school: ['مدارس ومراكز تعليمية', 'Schools and learning centres'], hospital: ['مستشفيات ومراكز طبية', 'Hospitals and medical centres'], station: ['محطات وقود', 'Fuel stations'], sport: ['مراكز رياضية', 'Sports centres'], park: ['حدائق ومرافق ترفيهية', 'Parks and leisure'],
  mall: ['مول', 'Mall'], parking: ['مواقف سيارات', 'Car park'], custom: ['مركز الفروسية', 'Equestrian centre'] }; // the last three are off the home list; saved plots can still use them
// the list on the home page, in the owner's order
const GROUPS = [[['سكني', 'Residential'], ['lots', 'villas', 'apts', 'blocks', 'townhouse']], [['تجاري وإداري', 'Commercial and offices'], ['retail', 'office', 'shops', 'showroom', 'hq']], [['ضيافة وسياحة', 'Hospitality and tourism'], ['hotel', 'aparthotel', 'resort', 'chalets']], [['صناعي ولوجستي', 'Industrial and logistics'], ['warehouse', 'factory', 'workshop', 'logistics']], [['مشاريع متعددة الاستخدام', 'Mixed-use projects'], ['resmix', 'offmix', 'mixed']], [['مشاريع خاصة', 'Special projects'], ['stables', 'school', 'hospital', 'station', 'sport', 'park']]];
const groupOf = k => { const i = GROUPS.findIndex(g => g[1].includes(k)); return i >= 0 ? i : k === 'mall' ? 1 : 5; };
// most floors (car park: levels) each type can show, and the floors and plot area a type starts with when no plot is chosen
const MAXF = { lots: 1, villas: 3, blocks: 10, townhouse: 3, retail: 6, shops: 1, showroom: 1, resort: 1, chalets: 1, warehouse: 1, factory: 1, workshop: 1, logistics: 1, school: 4, hospital: 20, sport: 1, station: 1, stables: 1, park: 1, parking: 8, mall: 4 }, maxF = k => MAXF[k] || 60;
const START = { lots: [1, 7200], villas: [2, 5200], apts: [12, 2400], blocks: [5, 6400], townhouse: [3, 4200], retail: [3, 4200], office: [34, 2400], shops: [1, 3600], showroom: [1, 5200], hq: [14, 5200], hotel: [14, 5200], aparthotel: [8, 3600], resort: [1, 9000], chalets: [1, 4800], warehouse: [1, 8000], factory: [1, 8000], workshop: [1, 4200], logistics: [1, 12000], resmix: [10, 2400], offmix: [16, 3000], mixed: [24, 4200], stables: [1, 8000], school: [3, 9000], hospital: [7, 8000], station: [1, 2400], sport: [1, 10000], park: [1, 7000], parking: [4, 3000], mall: [3, 9000] };
const USE = { res: ['سكني', 'Residential'], com: ['تجاري', 'Commercial'], mix: ['سكني تجاري', 'Residential and commercial'], off: ['مكتبي', 'Offices'], other: ['استخدام آخر', 'Other'], tbd: ['يُحدَّد لاحقًا', 'To be confirmed'] };
const STATUS = { open: ['متاحة', 'Available'], held: ['محجوزة', 'Reserved'], sold: ['مباعة', 'Sold'] };
const nm = (o, k) => (o[k] || Object.values(o)[0])[en ? 1 : 0];

// Shown to the owner only, while the site has no plots. No prices: they would be invented.
const SAMPLES = [
  { id: 's1', sample: 1, name: 'أرض نموذجية في الملقا', nameEn: 'Sample plot in Al Malqa', da: 'الملقا', area: 2400, street: 36, use: 'com', coverage: 50, floors: 30, type: 'office', status: 'open' },
  { id: 's2', sample: 1, name: 'أرض نموذجية في النرجس', nameEn: 'Sample plot in Al Narjis', da: 'النرجس', area: 5200, street: 30, use: 'res', coverage: 55, floors: 2, type: 'villas', status: 'open' },
  { id: 's3', sample: 1, name: 'أرض نموذجية في العليا', nameEn: 'Sample plot in Al Olaya', da: 'العليا', area: 1800, street: 20, use: 'mix', coverage: 60, floors: 14, type: 'apts', status: 'held' }
];
const GENERAL = { type: 'office', area: 2400, coverage: 50, floors: 34 };
let D = [], rows = [], studies = {}, fins = {}, settings = {}, db = null, owner = false, state = 'loading';
let cur = { ...GENERAL }, sel = null, dist = null, cmp = new Set(), editId = null;

const plots = () => rows.length ? rows.filter(p => (p.who || 'A') === who) : owner && state === 'ready' ? SAMPLES : [];
const badge = p => STATUS[p.status] ? ` <span class="st ${esc(p.status)}">${nm(STATUS, p.status)}</span>` : ''; // the other tabs' plots are not on offer, so they carry no status
const pname = p => en ? p.nameEn || p.name : p.name;
const di = p => D.findIndex(d => d.a === p.da);
const pdist = p => { const d = D[di(p)]; return d ? t(/^(مطار|جامعة|مدينة|منتزه|المدينة)/.test(d.a) ? d.a : 'حي ' + d.a, d.e) : p.city || t('خارج الرياض', 'Outside Riyadh'); };
const where = p => { const la = num(p.lat), ln = num(p.lng); return la && ln ? [la, ln] : D[di(p)]?.c; };
const wa = text => settings.phone ? `https://wa.me/${settings.phone}?text=${encodeURIComponent(text)}` : '';
const waBtn = (text, label, cls = '') => wa(text) ? `<a class="btn ${cls}" href="${esc(wa(text))}" target="_blank" rel="noopener">${label}</a>` : owner ? `<button class="btn ${cls}" data-do="settings">${t('أضف رقم الواتساب', 'Add WhatsApp number')}</button>` : '';
const ask = p => t(`السلام عليكم، أرغب في معرفة المزيد عن: ${p.name} (${pdist(p)}، ${fmt(p.area)} م²)`, `Hello, I would like to know more about: ${pname(p)} (${pdist(p)}, ${fmt(p.area)} m²)`);
let tt; const toast = s => { $('toast').textContent = s; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 4200); };

/* ---------- language ---------- */
const texts = [...document.querySelectorAll('[data-en]')].map(e => [e, e.textContent, e.dataset.en]);
function setLang() {
  doc.lang = en ? 'en' : 'ar'; doc.dir = en ? 'ltr' : 'rtl'; texts.forEach(([e, a, b]) => e.textContent = t(a, b));
  $('letter').hidden = who === 'A'; $('letter').textContent = who;
  document.title = (who === 'A' ? '' : t(`أراضي ${who} | `, `${who} plots | `)) + t('لؤلؤة العمران للتطوير والاستثمار العقاري', 'Luluat Al-Omran Real Estate Development & Investment'); $('lang').textContent = t('EN', 'ع'); $('lang').lang = t('en', 'ar'); $('lang').setAttribute('aria-label', t('Switch to English', 'التحويل إلى العربية'));
  $('world').setAttribute('aria-label', t('مبنى ثلاثي الأبعاد على أرض في الرياض', '3D building on a plot in Riyadh')); $('styleImg').alt = t('مبنى بطابع لؤلؤة العمران: واجهة من الحجر الأبيض مع ألواح خشبية ونوافذ بإطارات سوداء وبرجولات على السطح، بين أشجار النخيل', 'A building in the Luluat Al-Omran style: a white stone facade with wood slat panels, black-framed windows and roof pergolas, among palm trees'); $('map').setAttribute('aria-label', t('خريطة أحياء الرياض', 'Map of Riyadh districts')); $('dx').setAttribute('aria-label', t('إغلاق', 'Close')); $('types').setAttribute('aria-label', t('نوع المبنى', 'Building type'));
  const keep = (id, o) => { const v = $(id).value; $(id).innerHTML = o.map(([k, l]) => `<option value="${k}">${l}</option>`).join(''); $(id).value = v || o[0][0]; };
  keep('fuse', [['all', t('الكل', 'All')], ...Object.keys(USE).map(k => [k, nm(USE, k)])]); keep('sort', [['new', t('الأحدث', 'Newest')], ['big', t('الأكبر مساحة', 'Largest')], ['low', t('الأقل سعرًا', 'Lowest price')]]);
  studyForm(); hero(); sunLabel(); render(); layout();
}
$('lang').onclick = () => { en = !en; store.set('lang', en ? 'en' : 'ar'); if ($('dlg').open) $('dlg').close(); setLang(); };

/* ---------- hero ---------- */
let alive = false;
const sunLabel = () => { const n = alive && World.night; $('sun').textContent = n ? t('المشهد النهاري', 'Day view') : t('المشهد الليلي', 'Night view'); $('sun').setAttribute('aria-pressed', n); };
function hero() {
  const gi = groupOf(cur.type), ks = GROUPS[gi][1];
  $('types').innerHTML = `<div class="gs">${GROUPS.map(([g], i) => `<button type="button" data-g="${i}" aria-pressed="${i === gi}">${i + 1}. ${t(...g)}</button>`).join('')}</div><div class="ks" role="group" aria-label="${t(...GROUPS[gi][0])}" style="--w:${ks.length === 4 ? 45 : 30}%">${ks.map(k => `<button type="button" data-k="${k}" aria-pressed="${k === cur.type}">${nm(TYPE, k)}</button>`).join('')}</div>`;
  $('floors').max = maxF(cur.type); $('floors').value = cur.floors; document.querySelector('.fl').hidden = maxF(cur.type) === 1; $('floorsOut').textContent = $('floors').value;
  $('on').hidden = !cur.plot; if (cur.plot) $('onName').textContent = pname(cur.plot) + t('، ', ', ') + fmt(cur.area) + t(' م²', ' m²');
}
const build = () => { hero(); if (alive) World.build({ ...cur, coverage: cur.coverage / 100 }); };
function show(o, scroll = true) { cur = { ...cur, ...o, floors: Math.max(1, Math.min(maxF(o.type ?? cur.type), num(o.floors))) }; build(); layout(); if (scroll) $('top').scrollIntoView(); }
const bestType = p => TYPE[p.type] ? p.type : p.use === 'res' ? 'villas' : p.use === 'mix' ? 'mixed' : 'office';
// floors = ratio ÷ coverage and may end in a part floor (2.5 = two floors and a roof annex); the 3D and the studies count that part as a floor
const pfloors = p => num(p.floors) ? Math.max(1, Math.ceil(num(p.floors) - 1e-9)) : (num(p.far) && num(p.coverage) ? Math.max(1, Math.ceil(num(p.far) / num(p.coverage) * 100 - 1e-9)) : 3);
const built = p => num(p.far) ? num(p.area) * num(p.far) : num(p.floors) && num(p.coverage) ? num(p.area) * num(p.coverage) / 100 * num(p.floors) : 0;
// Siyah has a file of its own: the real neighbourhood in 3D, the horse academy and the compound with their prices. part: 'redf', 'farm', 'comp' or nothing
const SIYAH = /^#siyah(?:-(redf|farm|comp))?$/, fullPage = (src, name) => { $('d3f').src = src; $('d3f').title = name; $('d3').setAttribute('aria-label', name); if ($('dlg').open) $('dlg').close(); $('d3').showModal(); }, siyahFile = part => fullPage('siyah/index.html' + (part ? '#' + part : ''), 'ملف أرض صياح');
// #fund and the buttons marked data-fund open the table of which plots suit the Real Estate Development Fund
const fundPage = () => fullPage('fund.html', 'أراضي لؤلؤة العمران وصندوق التنمية');
const showPlot = p => p.id === 'land17' ? siyahFile()
  : show({ plot: p, type: bestType(p), area: num(p.area), coverage: num(p.coverage) || 60, floors: pfloors(p) });
// a chosen plot keeps its own size and floors; without one, each type starts at a size that suits it
const pickType = k => { const [f, area] = START[k]; show({ type: k, floors: cur.plot && maxF(k) > 1 ? pfloors(cur.plot) : f, ...(cur.plot ? {} : { area }) }, false); };
$('kitGo').onclick = e => { const o = $('kit').hidden; $('kit').hidden = !o; e.currentTarget.setAttribute('aria-expanded', o); layout(); };
$('types').onclick = e => { const b = e.target.closest('button'); if (!b) return; const sel = b.dataset.g ? `[data-g="${b.dataset.g}"]` : `[data-k="${b.dataset.k}"]`; pickType(b.dataset.k || GROUPS[b.dataset.g][1][0]); $('types').querySelector(sel).focus({ preventScroll: true }); };
let ft; $('floors').oninput = e => { $('floorsOut').textContent = e.target.value; cur.floors = +e.target.value; clearTimeout(ft); ft = setTimeout(build, 140); };
$('zin').onclick = () => alive && World.zoom(.65); $('zout').onclick = () => alive && World.zoom(1 / .65);
$('sun').onclick = () => { if (alive) { World.light(!World.night); sunLabel(); } };
$('onClear').onclick = () => show({ ...GENERAL, plot: null }, false);
function onPick(i) {
  $('tag').hidden = !i; if (!i) return;
  const title = i.label ? t(...i.label) : i.use === 'shops' ? t('المحلات', 'Shops') : i.unit ? t(`فيلا ${i.unit}، الدور ${i.floor}`, `Villa ${i.unit}, floor ${i.floor}`) : t(`الدور ${i.floor}`, `Floor ${i.floor}`) + ' · ' + nm(TYPE, i.use);
  $('tag').innerHTML = `<b>${title}</b>${t('المساحة', 'Area')} ${m2(i.area)}<br>${t('الارتفاع عن الأرض', 'Height above ground')} <bdi>${fmt(i.y)}</bdi> ${t('م', 'm')}`;
}
function tagMove() { const a = !$('tag').hidden && World.anchor(); if (!a) return; const g = $('tag'), w = $('hero').clientWidth, W = g.offsetWidth; g.style.transform = `translate(${Math.max(10, Math.min(w - W - 10, a.x + 30))}px,${Math.max(80, a.y - g.offsetHeight / 2)}px)`; }
function layout() { // keep the building in the part of the hero the text leaves free
  if (!alive) return; const h = $('hero').getBoundingClientRect();
  if (innerWidth > 820) return World.layout({ x: en ? -.2 : .2, y: -.015, v: .72, w: .5 });
  const a = document.querySelector('.top').getBoundingClientRect().bottom - h.top, b = document.querySelector('.ctl').getBoundingClientRect().top - h.top, c = (a + b) / 2 / h.height;
  World.layout({ x: 0, y: .5 - c, v: (b - a) / h.height * .88, w: .94 });
}
function start3D() {
  try { World.init($('world'), { onPick, onFrame: tagMove, manual: !!window.__manual }); alive = true; addEventListener('resize', layout); layout(); build(); document.fonts?.ready.then(layout); }
  catch (e) { console.error(e); $('hint').textContent = t('جهازك لا يدعم العرض ثلاثي الأبعاد.', 'This device cannot show the 3D view.'); }
}

/* ---------- map ---------- */
const K = Math.cos(24.7 * Math.PI / 180), X = g => (g - 46.3) * K * 1000, Y = a => (25.2 - a) * 1000;
const CITY = [X(46.545), Y(24.92), X(46.885) - X(46.545), Y(24.56) - Y(24.92)], KNOWN = ['العليا', 'الملقا', 'النرجس', 'الملز', 'السويدي', 'الرمال', 'قرطبة', 'العزيزية', 'لبن'];
let box = CITY.slice(), raf;
function drawMap() {
  $('map').innerHTML = `<g id="ds">${D.map((d, i) => `<path data-i="${i}" d="M${d.r.map(p => X(p[1]).toFixed(1) + ' ' + Y(p[0]).toFixed(1)).join('L')}Z"><title></title></path>`).join('')}</g><g id="ls"></g><g id="ps"></g>`; zoom(CITY, true);
}
function zoom(to, now) { cancelAnimationFrame(raf); const from = box.slice(), t0 = performance.now(), ms = now || matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 420; (function step(n) { const k = ms ? Math.min(1, Math.max(0, n - t0) / ms) : 1, q = 1 - (1 - k) ** 3; box = from.map((v, i) => v + (to[i] - v) * q); $('map').setAttribute('viewBox', box.join(' ')); if (k < 1) raf = requestAnimationFrame(step); else marks(); })(t0); }
function marks() {
  if (!D.length) return; const fs = 13.5 * box[2] / ($('map').clientWidth || 400), has = new Map(); plots().forEach(p => { const i = di(p); if (i >= 0) has.set(i, (has.get(i) || 0) + 1); });
  $('ds').querySelectorAll('path').forEach((p, i) => { p.setAttribute('class', i === dist ? 'on' : has.has(i) ? 'has' : ''); p.firstChild.textContent = t(D[i].a, D[i].e); });
  const near = dist === null ? null : D.map((d, i) => [Math.hypot(X(d.c[1]) - X(D[dist].c[1]), Y(d.c[0]) - Y(D[dist].c[0])), i]).sort((a, b) => a[0] - b[0]).slice(0, 7).map(a => a[1]);
  const taken = [], rank = i => i === dist ? 0 : has.has(i) ? 1 : 2; // labels that would collide are left out
  $('ls').innerHTML = D.map((d, i) => i).filter(i => near ? near.includes(i) : KNOWN.includes(D[i].a) || has.has(i)).sort((a, b) => rank(a) - rank(b)).map(i => {
    const d = D[i], s = t(d.a, d.e), x = X(d.c[1]), y = Y(d.c[0]) + (has.has(i) ? 1.65 : .35) * fs, w = s.length * fs * .3;
    if (taken.some(b => Math.abs(b[0] - x) < b[2] + w && Math.abs(b[1] - y) < fs * 1.2)) return ''; taken.push([x, y, w]);
    return `<text class="${rank(i) < 2 ? 'w' : ''}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" style="font-size:${fs}px;stroke-width:${fs * .24}px">${esc(s)}</text>`; }).join('');
  $('ps').innerHTML = plots().map((p, i) => { const c = where(p); return c ? `<g class="pin" data-p="${i}"><circle cx="${X(c[1]).toFixed(1)}" cy="${Y(c[0]).toFixed(1)}" r="${fs * .55}"/></g>` : ''; }).join('');
  const n = dist === null ? plots().length : has.get(dist) || 0;
  $('where').textContent = dist === null ? t('اضغط على أي حي لعرض أراضيه.', 'Tap a district to see its plots.') : `${t(D[dist].a, D[dist].e)}: ${n ? t(n === 1 ? 'أرض واحدة' : n === 2 ? 'أرضان' : `${n} ${n < 11 ? 'أراضٍ' : 'أرضًا'}`, n + (n === 1 ? ' plot' : ' plots')) : t('لا أراضي معروضة حاليًا', 'no plots listed now')}`;
  $('whole').hidden = dist === null;
}
function pickDist(i) {
  dist = i; if (i === null) zoom(CITY); else { const xs = D[i].r.map(p => X(p[1])), ys = D[i].r.map(p => Y(p[0])), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys), w = Math.max(b - a, d - c, 34) * 2.3; zoom([(a + b - w) / 2, (c + d - w) / 2, w, w]); } render();
}
$('map').onclick = e => { const p = e.target.closest('.pin'); if (p) return detail(plots()[p.dataset.p]); const d = e.target.closest('path'); if (d) pickDist(+d.dataset.i === dist ? null : +d.dataset.i); };
$('whole').onclick = () => pickDist(null);

/* ---------- plots ---------- */
const ownPrice = p => { const v = p.status === 'sold' ? 0 : num(p.price); return v ? `${money(v)} · <bdi>${fmt(v / (num(p.area) || 1))}</bdi> ${t('ريال للمتر', 'SAR/m²')}` : ''; };
const price = p => p.status === 'sold' ? '' : num(p.price) ? money(num(p.price)) : STATUS[p.status] ? t('السعر عند الطلب', 'Price on request') : '';
const facts = p => [[t('الاستخدام', 'Use'), nm(USE, p.use)], num(p.street) && [t('عرض الشارع', 'Street width'), `<bdi>${fmt(num(p.street))}</bdi> ${t('م', 'm')}`], num(p.floors) && [t('الأدوار', 'Floors'), fmt1(num(p.floors))], num(p.coverage) && [t('نسبة البناء', 'Coverage'), `<bdi>${fmt(num(p.coverage))}%</bdi>`], num(p.far) && [t('عامل البناء', 'Floor area ratio'), `<bdi>${num(p.far)}</bdi>`], num(p.price) && p.status !== 'sold' && [t('سعر المتر', 'Per m²'), money(num(p.price) / num(p.area))], built(p) && [t('مساحة البناء الممكنة', 'Possible built area'), m2(built(p))]].filter(Boolean);
function render() {
  $('afiles').hidden = who !== 'A';
  const mineAll = plots(), worth = mineAll.reduce((a, p) => a + num(p.price), 0); $('plh').textContent = who === 'A' ? t('أراضينا في أحياء الرياض', 'Our plots across Riyadh') : t(`أراضي ${who} في أحياء الرياض`, `${who} plots across Riyadh`);
  
  $('h1').textContent = who === 'A' ? t('أرضٌ مختارة لمستقبلٍ مدروس', 'Chosen land for a considered future') : t(`أراضي ${who}`, `${who} plots`);
  $('lead').innerHTML = mineAll.length ? [`${t('عدد الأراضي', 'Plots')} <b>${fmt(mineAll.length)}</b>`, `<b>${m2(mineAll.reduce((a, p) => a + num(p.area), 0))}</b>`, ...(worth ? [`<b>${money(worth)}</b>`] : [])].join(' · ') : '';
  document.querySelectorAll('.own').forEach(e => e.hidden = !owner); $('sample').hidden = !(owner && state === 'ready' && !rows.length);
  const q = $('q').value.trim().toLowerCase(), u = $('fuse').value, s = $('sort').value, all = plots();
  let l = all.filter(p => (dist === null || di(p) === dist) && (u === 'all' || p.use === u) && (!q || [p.name, p.nameEn, p.da, D[di(p)]?.e, p.city, p.note].join(' ').toLowerCase().includes(q)));
  l = l.slice().sort((a, b) => s === 'big' ? num(b.area) - num(a.area) : s === 'low' ? (num(a.price) || 1e15) - (num(b.price) || 1e15) : num(b.at) - num(a.at));
  $('list').innerHTML = l.map(p => { const i = all.indexOf(p); return `<article class="plot" data-p="${i}"><div class="r1"><div><h3><button data-do="detail">${esc(pname(p))}</button></h3><p>${esc(pdist(p))}${badge(p)}</p></div><div class="big">${m2(num(p.area)).replace(/ (\S+)$/, ' <small>$1</small>')}</div></div>
    ${ownPrice(p) ? `<p class="oprice">${t('السعر', 'Price')} <b>${ownPrice(p)}</b></p>` : ''}<div class="facts">${price(p) && !ownPrice(p) ? `<b>${price(p)}</b>` : ''}${facts(p).filter(f => f[1] !== nm(USE, 'tbd') && f[0] !== t('سعر المتر', 'Per m²')).slice(0, 3).map(f => `<span>${f[0]} <b>${f[1]}</b></span>`).join('')}</div>
    <div class="act"><button class="btn full sm" data-do="show">${t('شاهد المبنى عليها', 'See it built')}</button>${mallBtn(p, 'sm')}${planBtn(p, 'sm')}${amanaBtn(p, 'sm')}${p.status === 'sold' || !STATUS[p.status] ? '' : waBtn(ask(p), t('واتساب', 'WhatsApp'), 'sm')}${(p.surveys || []).map((v, i) => `<button class="btn sm" data-do="survey" data-s="${i}">${t('الرفع المساحي', 'Survey')}${v.label ? ` ${esc(v.label)}` : ''}</button>`).join('')}${owner && !p.sample ? `<button class="btn sm" data-do="edit">${t('تعديل', 'Edit')}</button>` : ''}<label><input type="checkbox" data-do="cmp" ${cmp.has(p.id) ? 'checked' : ''}>${t('قارن', 'Compare')}</label></div></article>`; }).join('') ||
    (state === 'loading' ? `<p class="note" style="padding:24px 0">${t('جارٍ تحميل الأراضي…', 'Loading plots…')}</p>` : all.length ? `<p class="note" style="padding:24px 0">${t('لا توجد أرض تطابق اختيارك. جرّب حيًا آخر أو امسح البحث.', 'No plot matches. Try another district or clear the search.')}</p>`
      : `<div class="empty" style="margin-top:14px"><h3>${state === 'slow' ? t('تعذّر تحميل الأراضي الآن', 'The plots could not be loaded') : t('تُنشر الأراضي هنا قريبًا', 'Plots will be published here soon')}</h3><p>${state === 'slow' ? t('تحقق من الاتصال ثم افتح الصفحة من جديد.', 'Check your connection, then open the page again.') : t('جرّب أنواع المباني في أعلى الصفحة.', 'Meanwhile, try the building types at the top of the page.')}</p>${waBtn(t('السلام عليكم، أبحث عن أرض في الرياض.', 'Hello, I am looking for land in Riyadh.'), t('اسألنا على واتساب', 'Ask us on WhatsApp'))}</div>`);
  [...cmp].forEach(id => all.some(p => p.id === id) || cmp.delete(id)); $('cmpbar').hidden = cmp.size < 2; $('cmpgo').textContent = t(`قارن ${cmp.size === 2 ? 'الأرضين' : cmp.size + ' أراضٍ'}`, `Compare ${cmp.size} plots`);
  document.querySelectorAll('#contact,[href="#contact"]').forEach(e => e.hidden = !settings.phone && !owner); // no number, nothing to contact
  $('ways').innerHTML = [[t('شراء أرض', 'Buy a plot'), t('السلام عليكم، أرغب في شراء أرض من أراضيكم.', 'Hello, I would like to buy one of your plots.')], [t('شراكة تطوير', 'Develop with us'), t('السلام عليكم، أرغب في مناقشة شراكة لتطوير أرض.', 'Hello, I would like to discuss a partnership to develop a plot.')], [t('اقتراح مشروع', 'Propose a project'), t('السلام عليكم، لدي مشروع وأبحث عن أرض مناسبة.', 'Hello, I have a project and need a suitable plot.')]].map((w, i) => waBtn(w[1], w[0], i ? '' : 'full')).join('');
  const real = all.filter(p => !p.sample), byDist = new Map(); real.forEach(p => byDist.set(pdist(p), (byDist.get(pdist(p)) || 0) + 1)); // figures and footer come from real plots only
  $('fdist').innerHTML = [...byDist].sort((a, b) => b[1] - a[1]).map(([d, n]) => `${esc(d)} <bdi>(${fmt(n)})</bdi>`).join('<br>');
  $('fwa').innerHTML = settings.phone ? `${t('واتساب', 'WhatsApp')} <a href="${esc(wa(''))}" target="_blank" rel="noopener"><bdi dir="ltr">+${esc(settings.phone)}</bdi></a>` : '';
  marks(); studyPick(); allOpts();
}
// one website opens in place of another: its name, pictures, plots, map, figures and study
function enter(w) { finFlush(); who = w; $('q').value = ''; $('fuse').value = 'all'; cmp.clear(); pickDist(null); if ($('dlg').open) $('dlg').close(); cur = { ...GENERAL, plot: null }; S = { ...S0 }; sid = ''; $('kit').hidden = true; $('kitGo').setAttribute('aria-expanded', false); build(); setLang(); scrollTo({ top: 0, behavior: 'instant' }); }
$('sites').onclick = () => open(t('المواقع', 'Websites'), `<div class="sites">${SITES.map(w => { const l = rows.filter(p => (p.who || 'A') === w), v = l.reduce((a, p) => a + num(p.price), 0); return `<button type="button" class="site" data-site="${w}"${w === who ? ' aria-current="page"' : ''}><b>${w === 'A' ? '<img src="lulua-mark.svg" alt="">' : w}</b><span>${w === 'A' ? en ? 'Luluat Al-Omran' : 'لؤلؤة العمران' : t(`موقع ${w}`, `${w} website`)}</span><small>${l.length ? `${t('عدد الأراضي', 'Plots')} ${fmt(l.length)}<br>${money(v)}` : ''}</small></button>`; }).join('')}</div>`);
$('dbody').addEventListener('click', e => { const b = e.target.closest('[data-site]'); if (b) b.dataset.site === who ? $('dlg').close() : location.hash = b.dataset.site; });
// links inside the page scroll without touching the address, so the address always names the open website
document.addEventListener('click', e => { const el = $(e.target.closest('a[href^="#"]')?.getAttribute('href').slice(1) || ''); if (!el) return; e.preventDefault(); el.scrollIntoView(); if (!el.hasAttribute('tabindex')) el.tabIndex = -1; el.focus({ preventScroll: true }); });
['q', 'fuse', 'sort'].forEach(i => $(i).addEventListener('input', render));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-do]'); if (!b) return; const k = b.dataset.do, a = b.closest('[data-p]'), p = a && plots()[a.dataset.p];
  if (k === 'settings') return setPhone(); if (!p) return;
  if (k === 'detail') detail(p); if (k === 'edit') plotForm(p); if (k === 'show') { if ($('dlg').open) $('dlg').close(); showPlot(p); } if (k === 'study') { $('dlg').close(); studyFor(p); $('fin').scrollIntoView(); }
  if (k === 'tower') return towerPage();
  if (k === 'eng') return fullPage('murabba-eng/index.html', 'الملف الهندسي لأرض 25 في المربع');
  if (k === 'towers') return fullPage('murabba.html', 'دراسة أرض المربع: برجان سكنيان');
  if (k === 'mall') return fullPage('wizarat.html', 'دراسة أرض الوزارات: مجمع تجاري مفتوح');
  if (k === 'plan') return plan(p);
  if (k === 'survey') return survey(p, p.surveys[+b.dataset.s]);
  if (k === 'file') return siyahFile(b.dataset.k); if (k === 'uses') return Siyah.open(p, { open, money, fmt, plots });
  if (k === 'cmp') { if (b.checked && cmp.size > 2) { b.checked = false; return toast(t('المقارنة لثلاث أراضٍ كحد أقصى.', 'You can compare up to three plots.')); } b.checked ? cmp.add(p.id) : cmp.delete(p.id); render(); }
});
$('cmpno').onclick = () => { cmp.clear(); render(); };
// pages are shown as pictures: a PDF link does not open inside the app on phones
const SPAGES = { 'surveys/land12-29.pdf': 2, 'surveys/land12-31.pdf': 2, 'surveys/land18.pdf': 2 };
const survey = (p, v) => open(`${t('التقرير المساحي', 'Survey report')}: ${pname(p)}${v.label ? ` · ${v.label}` : ''}`, `<div data-p="${plots().indexOf(p)}"><div class="act" style="margin:0 0 12px"><button class="btn" data-do="detail">${t('رجوع للأرض', 'Back to the plot')}</button><a class="btn" href="${esc(v.file)}" download>${t('تنزيل PDF', 'Download PDF')}</a></div>${Array.from({ length: SPAGES[v.file] || 1 }, (_, i) => `<a href="${esc(v.file.replace(/\.pdf$/, `-${i + 1}.jpg`))}" target="_blank" rel="noopener"><img src="${esc(v.file.replace(/\.pdf$/, `-${i + 1}.jpg`))}" alt="${t('صفحة', 'Page')} ${i + 1}" style="width:100%;height:auto;display:block;margin-bottom:10px;border:1px solid #ddd;border-radius:8px;background:#fff"></a>`).join('')}</div>`);
const open = (title, html) => { $('dt').textContent = title; $('dbody').innerHTML = html; if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; };
$('d3x').onclick = () => $('d3').close(); $('d3').addEventListener('close', () => { if ($('d3').open) return; $('d3f').src = 'about:blank'; if (SIYAH.test(location.hash) || ['#fund', '#sahafa'].includes(location.hash)) history.replaceState(null, '', location.pathname + location.search); }); // an empty frame gives the graphics memory back
$('siyahGo').onclick = () => siyahFile(); document.querySelectorAll('[data-fund]').forEach(b => b.onclick = fundPage); const byHash = () => { const m = SIYAH.exec(location.hash), w = siteOf(location.hash) || 'A'; if ($('d3').open) return; if (w !== who) enter(w); if (m) siyahFile(m[1]); else if (location.hash === '#fund') fundPage(); else if (location.hash === '#sahafa') towerPage(); }; addEventListener('hashchange', byHash); byHash();
$('dx').onclick = () => $('dlg').close(); $('dlg').addEventListener('close', () => { editId = null; $('dbody').innerHTML = ''; }); $('dlg').onclick = e => { if (e.target === $('dlg') && !$('pf')) $('dlg').close(); };
// What is near each plot (Google Maps, Dec 2026) and what that suggests
const CTX = {
  land01: ['الجوازات على 430 م، ومستشفيا رياض العلم وميدتاون خلال 800 م، و5 محطات وقود خلال 1.3 كم، ومدارس أهلية.', 'برجان سكنيان 26 دورًا و284 شقة، ولهما دراسة كاملة هنا. والبديل: شقق صغيرة للإيجار لموظفي المستشفيات، أو شقق فندقية لمراجعي الجوازات والمستشفيات. الدور الأرضي صيدلية وعيادات ومطاعم ومكاتب خدمات. لا حاجة لمحطة وقود.'],
  land02: ['بجانب أرض 25: الجوازات والمستشفيات والوزارات قريبة، والمحطات كثيرة.', 'مجمع تجاري مفتوح من دورين حول ساحة مواقف، وله دراسة كاملة هنا. أو مكاتب أو شقق فندقية ومعارض على الشارع. لا حاجة لمحطة وقود.'],
  land10: ['في نفس منطقة المربع: مستشفيات وجوازات ومدارس قريبة.', 'شقق صغيرة للإيجار أو فلل. لا حاجة لمحطة وقود.'],
  land11: ['في نفس منطقة المربع قرب المستشفيات والجوازات.', 'عامل البناء عالٍ: مكاتب أو عيادات ومكاتب خدمات بدل الفيلا عند إعادة التطوير.'],
  land12: ['في نفس منطقة المربع: مستشفيات وجوازات ومدارس قريبة.', 'فلل أو شقق صغيرة للإيجار.'],
  land14: ['في نفس منطقة المربع قرب المستشفيات والجوازات.', 'تبقى فيلا مؤجرة، أو شقق صغيرة عند إعادة التطوير.'],
  land15: ['في نفس منطقة المربع قرب المستشفيات والجوازات.', 'تبقى فيلا مؤجرة، أو شقق صغيرة عند إعادة التطوير.'],
  land03: ['بين طريق الملك فهد وشارع العليا، وقدامها ساحة ثم المسار الرياضي. كافد ومحطة المترو على 1.3 كم، وبجانبها أبراج 27 و29 دورًا.', 'برج مكاتب 50 دور و3 بدروم، وتحته كوفي ومطعم، وله دراسة كاملة هنا. عدد الأدوار يحتاج تأكيد الأمانة.'],
  land04: ['هايبر نستو والوفاء خلال 800 م، وكلية المجتمع بجامعة الملك سعود على 1.1 كم، ومستشفيات خلال 2 كم، ومحطات كثيرة.', 'شقق صغيرة للطلاب والموظفين، ومعارض تجارية على الشارع. لا حاجة لمحطة.'],
  land05: ['مدارس دولية على 200 إلى 400 م، ومستشفى الملك عبدالعزيز الجامعي على 1.1 كم، وفنادق وسوبرماركت.', 'شقق للعائلات قرب المدارس، أو شقق صغيرة لموظفي المستشفى.'],
  land13: ['مستشفى ميدتاون على 500 م، وفنادق رمادا وسامتين، ومدارس الرياض، وطريق الملك فهد قريب.', 'فلل أو شقق للعائلات. المنطقة فيها مدارس وفنادق كافية.'],
  land18: ['قلب الرياض القديم: فندق فور بوينتس على 200 م، وسوق القيصرية والزل والمرقب خلال 800 م، والدوائر الحكومية قريبة.', 'فندق اقتصادي أو شقق فندقية للزوار، ومحلات تجارية في الأرضي. السياحة التراثية في الديرة تزيد الطلب.'],
  land07: ['منطقة شبه خالية على طريق الحائر قرب المصانع والورش: محطات وقود فقط، وأقرب مستشفى نحو 4 كم.', 'سكن عمال، والدور الأرضي محلات تجارية على الواجهة فقط بعمق 40% من الأرض. المنطقة الصناعية حولها تحتاج سكن عمال وخدمات يومية.'],
  land08: ['منطقة صناعية: موسى للصناعات وورش وقطع غيار السيارات بجانبها، ومجمع ميدينوفا الطبي على 300 م، و6 محطات وقود.', 'مستودعات صغيرة أو ورش ومحلات قطع غيار للإيجار.'],
  land09: ['نفس منطقة المصانع: ورش وقطع غيار ومحطات كثيرة.', 'مستودعات أو معارض قطع غيار وورش للإيجار.'],
  land06: ['على شارعين عرض 30 م و20 م، وعلى نحو 700 م من فلل البديعة: مدارس دولية ومتنزه وادي حنيفة ومدينة الملك سعود الطبية قريبة.', 'مساحتها كبيرة (10,560 م²): مخطط فلل أو شقق للعائلات، وتأجيرها لموظفي المدينة الطبية.'],
  land16: ['مدارس دولية خلال 500 م، ومتنزه وادي حنيفة على 600 م، ومدينة الملك سعود الطبية على 1.5 كم، ومحطات كثيرة.', 'فلل أو شقق للعائلات، وتأجيرها لموظفي المدينة الطبية.'],
  land17: ['مستشفى الحمادي ومجمع حراء قريبان، وأسواق ومحطات، ولا توجد استراحات قريبة.', 'ثلاثة مقترحات مرسومة على حدود الأرض: حي من 51 قطعة سكنية مع دراسة صندوق التنمية العقارية، أو أكاديمية خيل بسعر كل قطعة، أو كمباوند 64 فيلا للإيجار بدراسته المالية.']
};
// The partner plan told simply. Its figures sit in `studies`, so only the owner sees them: a public promise of profit to investors needs a licence.
const PDFS = { land01: 'murabba/murabba-study.pdf', land02: 'wizarat/wizarat-study.pdf' };
const STUDY = { land01: ['towers', 'دراسة البرجين السكنيين', 'Two-tower study'], land02: ['mall', 'دراسة المجمع التجاري', 'Strip mall study'], land03: ['tower', 'دراسة برج المكاتب', 'Office tower study'] };
// parcel ids on the municipality's map, from the share button of each parcel's card there
const AMANA = {h01: 651751886, h02: 14338726, h03: 1874907, h04: 14498872, h05: { '16': 3469153, '17': 3469158, '18': 3469164 }, h06: 14560326, h07: 14560333, h08: 14099725, h09: 14601186, h10: 14699570, h11: 14157202, i01: 13705324, i02: 14099399, i03: 14099391, i04: 14792953, i05: 14166436, i06: 14107926, i07: 14817763, land01: 14099400, land02: 1875487, land03: 13705338, land04: 13698774, land05: 14166566, land06: 14145004, land07: 14117834, land08: 14061998, land09: { '3813': 14061996, '3814': 14061994, '3815': 14061992 }, land10: 14023400, land11: 1889810, land12: { '29': 651619966, '31': 651619962 }, land13: { '69': 1894635, '70': 1894636, '71': 1894637 }, land14: 14560331, land15: 14560332, land16: 14153723, land17: 14151198, land18: 14100133, m01: 14101196, m02: { '13': 14703864, '20': 14703868 }, m03: 14099385, m04: 13774030, m05: 13698786, m06: 14102698, m07: 14102961, m08: 14601185, m09: { '19': 14652880, '20': 14652877, '26': 14652868 }, m10: 14652819, m11: 14652814, ms01: 13705328, ms02: 14414702, ms03: { '35/82': 14539699, '36/81': 14539697 }, ms04: 14166635, ms05: 14167150, ms06: 14102745, ms07: 14150183, ms08: 14666021, n01: 13705312, n02: 14601170, n03: 651890482, n04: 14102745, n05: 1888797, n06: 14560328, n07: 3271847, s01: 14698791, s02: 14698798, s03: 14167046, s04: 14167096, s05: 651582521, s06: 651751855, s07: 651751848, s08: 651751850, s09: 14764992, s10: 14107442, s11: 14345657, s12: 1873696, s13: 14400130, s14: { '80': 3362389, '86': 3362401 }, s15: { '853': 14153727, '854': 14157239 }, s16: 14150183, s17: 14652875, u01: { '7': 1874775, '8': 1874777, '9': 1874778, '10': 1874781 }, u02: 651751900, u03: 651751903, u04: 651751889, u05: 14539568, u06: 14539701, u07: 14817772, u08: 1894545, u09: { '96/1': 13750880, '96/2': 13750878, '96/3': 13750874 }, u10: 14167249, u11: 14102744, u12: 14150270, u13: 14150223, u14: 14150183, u15: 14155471};
const amanaBtn = (p, cls = '') => { const v = AMANA[p.id], all = !v ? [] : typeof v === 'number' ? [['', v]] : Object.entries(v); return (cls ? all.slice(0, 1) : all).map(([n, id]) => `<a class="btn ${cls}" href="https://maps.alriyadh.gov.sa/geoportal/home?parcelid=${id}" target="_blank" rel="noopener">${t('الأرض في أمانة منطقة الرياض', 'On the Riyadh Municipality map')}${n && !cls ? ` <bdi>(${n})</bdi>` : ''}</a>`).join(''); };
const mallBtn = (p, cls = '') => STUDY[p.id] ? `<button class="btn ${cls}" data-do="${STUDY[p.id][0]}">${t(STUDY[p.id][1], STUDY[p.id][2])}</button>${p.id === 'land01' ? `<button class="btn ${cls}" data-do="eng">${t('الدراسة الهندسية', 'Engineering study')}</button>` : ''}` : '';
function towerPage() { fullPage('sahafa.html', 'دراسة أرض الصحافة: برج مكاتب'); if (location.hash !== '#sahafa') history.replaceState(null, '', '#sahafa'); }
const planBtn = (p, cls = '') => p.id === 'land02' ? `<button class="btn ${cls}" data-do="plan">${t('الخطة ببساطة', 'The plan, simply')}</button>` : '';
function plan(p) {
  const s = studies[p.id] || {}, land = num(s.land), x = s.plan && land ? Core.partner(land, s.plan) : null, n = x && `<bdi>${fmt(x.first)}</bdi>`, box = (h, a, b) => `<div><h4>${h}</h4><p>${a}</p><b>${b}</b></div>`;
  open(t('الخطة ببساطة', 'The plan, simply'), `<div class="plan"><p>${t('تخيّل إنك تبغى تفتح محل عصير. عندك المحل، بس ما عندك فلوس للمكينة. يجيك صاحبك ويقول: أنا أشتري المكينة، ونتقاسم الربح.', 'Imagine you want to open a juice shop. You have the shop but no money for the machine. A friend says: I will buy the machine, and we share the profit.')}</p>
    <table><tbody>${[[t('المحل', 'The shop'), t('أرض لؤلؤة العمران في شمال المربع', 'Luluat Al-Omran’s plot in north Al Murabba') + (x ? t('، وثمنها ', ', worth ') + money(land) : '')], [t('صاحبك', 'The friend'), t('المستثمر', 'The investor')], [t('المكينة', 'The machine'), t('البناء', 'The building') + (x ? t('، ويدفع فيه ', ', for which he pays ') + money(x.put) : '')], [t('الزبون', 'The customer'), t('العائلة اللي تتملك الشقة', 'The family that owns the flat')]].map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</tbody></table>
    <h4>${t('وش يصير بالترتيب؟', 'What happens, in order')}</h4><ol>${[
      x ? t(`المستثمر يدفع ${money(x.put)}.`, `The investor pays ${money(x.put)}.`) : t('المستثمر يدفع تكلفة البناء.', 'The investor pays for the building.'),
      x ? t(`نبني فيها أول ${n} شقة.`, `We build the first ${n} flats with it.`) : t('نبني فيها النص الأول من الشقق.', 'We build the first half of the flats with it.'),
      t('الناس يتملكونها', 'Families take ownership of them') + (x ? t(`، فيدخل نحو ${money(x.income)}.`, `, which brings in about ${money(x.income)}.`) : t('، فيدخل المشروع فلوس.', ', which brings money in.')),
      t('من هذا الدخل يرجع للمستثمر اللي دفعه', 'From that income the investor gets back what he paid') + (x ? `: ${money(x.put)}.` : '.'),
      x ? t(`بالباقي نبني ${n} شقة ثانية، بدون كاش من لؤلؤة العمران.`, `The rest builds another ${n} flats, with no cash from Luluat Al-Omran.`) : t('بالباقي نبني النص الثاني، بدون كاش من لؤلؤة العمران.', 'The rest builds the second half, with no cash from Luluat Al-Omran.'),
      t('الناس يتملكونها، فتاخذ لؤلؤة العمران ثمن أرضها، والربح ينقسم نص بنص.', 'Families take ownership of those too. Luluat Al-Omran takes the price of its land, and the profit is split in half.')].map(l => `<li>${l}</li>`).join('')}</ol>
    ${x ? `<h4>${t(`وفي الآخر، لو الشقة بـ ${money(num(s.plan.flat))}`, `In the end, at ${money(num(s.plan.flat))} a flat`)}</h4><div class="pair">${box(t('المستثمر', 'The investor'), t(`دفع ${money(x.put)}، ورجع له ${money(x.back)}`, `Paid ${money(x.put)}, got back ${money(x.back)}`), t(`ربحه ${money(x.share)}`, `Profit ${money(x.share)}`))}${box(t('لؤلؤة العمران', 'Luluat Al-Omran'), t(`دخلت بأرض ثمنها ${money(land)}، وطلعت بـ ${money(x.own)}`, `Brought land worth ${money(land)}, came out with ${money(x.own)}`), t(`ربحها ${money(x.share)}`, `Profit ${money(x.share)}`))}</div>` : ''}
    <h4>${t('ووين صندوق التنمية؟', 'And the housing fund?')}</h4><p>${t('يساعد العائلة تدفع ثمن الشقة. ما يعطي لؤلؤة العمران ولا المستثمر شي.', 'It helps the family pay for the flat. It gives nothing to Luluat Al-Omran or the investor.')}</p>
    <h4>${t('ومتى يروح الربح؟', 'When does the profit go?')}</h4><p>${x ? t(`لو الشقة نزلت تحت ${money(Math.round(x.even / 1e3) * 1e3)}، أو البناء طلع أغلى من 2,000 ريال للمتر بكثير. وقتها أرض لؤلؤة العمران تتأثر قبل فلوس المستثمر.`, `If a flat falls below ${money(Math.round(x.even / 1e3) * 1e3)}, or building costs far more than SAR 2,000 per m². Luluat Al-Omran’s land is hit before the investor’s money.`) : t('لو نزلت أسعار الشقق أو غلى البناء كثير. عشان كذا نبني على دفعتين.', 'If flat prices fall or building gets much dearer. That is why we build in two halves.')}</p>
    <p class="note">${x ? t('الأرقام تطلع لك أنت بس. الزوار يشوفون نفس الشرح بدون أرقام. وهي تقدير أولي، مو تقييم معتمد.', 'Only you see the figures. Visitors see the same story without them. They are early estimates, not a certified valuation.') : t('هذا شرح للفكرة فقط، وليس دعوة للاستثمار ولا وعدًا بربح.', 'This only explains the idea. It is not an invitation to invest or a promise of profit.')}</p></div>`);
}
function detail(p) {
  if (!p) return; const c = where(p), exact = num(p.lat) && num(p.lng), pr = studies[p.id] || {}, rec = p.rec || {}, me = t(' (لك فقط)', ' (only you)');
  // rec is public by the owner's choice; `pr` rows stay private: deed and transaction numbers, and place notes that name neighbours and tenants
  const mine = [pr.deed && [t('رقم الصك', 'Deed number') + me, `<bdi>${esc(pr.deed)}</bdi>`], rec.grade && [t('التصنيف', 'Grade'), esc(rec.grade)], pr.place && [t('الموقع في الكشف', 'Location in the list') + me, esc(pr.place)], rec.permit && [t('رخصة البناء', 'Building permit'), esc(rec.permit)], rec.grace && [t('طلب المهلة', 'Grace request'), esc(rec.grace)], rec.scheme && [t('رقم المخطط', 'Plan number'), esc(rec.scheme)], pr.deal && [t('رقم المعاملة', 'Transaction number') + me, `<bdi>${esc(pr.deal)}</bdi>`], ...(p.sample || p.id === 'land17' || !num(p.far) ? [] : (o => [[t('أفضل خيار بهذه الأرقام', 'Best option on these numbers'), nm(OPT, o.best) + (o.best === 'sell' ? '' : ` · IRR ${pct(o.list.find(x => x.key === o.best).irr)}`)], [t('متى يطلع الربح', 'When it pays'), whenLines(o).join('<br>')]])(plotOpts(p)))].filter(Boolean);
  const sv = (p.surveys || []).map((v, i) => `<button class="btn" data-do="survey" data-s="${i}">${t('التقرير المساحي', 'Survey report')}${v.label ? ` ${esc(v.label)}` : ''}</button>`).join('');
  const file = p.id !== 'land17' ? '' : `<h4 class="pfh">${t('ملف الأرض ومرفقاتها', 'Plot file and attachments')}</h4><div class="act"><button class="btn full" data-do="file">${t('الأرض ومحيطها ثلاثي الأبعاد', 'The plot and its surroundings in 3D')}</button><button class="btn" data-do="file" data-k="redf">${t('أفضل استخدام مع صندوق التنمية', 'Best use with the housing fund')}</button><button class="btn" data-do="file" data-k="farm">${t('أكاديمية الخيل وأسعارها', 'Horse academy and prices')}</button><button class="btn" data-do="file" data-k="comp">${t('مقترح الكمباوند ودراسته', 'Compound proposal and study')}</button><button class="btn" data-do="uses">${t('شقق أو فلل أو سكن عمال', 'Flats, villas or worker housing')}</button>${sv}</div>`;
  open(pname(p), `<div data-p="${plots().indexOf(p)}"><p style="font-size:18px">${esc(pdist(p))}${badge(p)}</p>${CTX[p.id] ? `<div class="ctx"><b>${t('ماذا حولها', 'Around it')}</b><p>${CTX[p.id][0]}</p><b>${t('ماذا نقترح', 'What we suggest')}</b><p>${CTX[p.id][1]}</p></div>` : ''}${file}
    <table style="margin:14px 0"><tbody><tr><th>${t('المساحة', 'Area')}</th><td>${m2(num(p.area))}</td></tr>${price(p) ? `<tr><th>${t('السعر', 'Price')}</th><td>${ownPrice(p) || price(p)}</td></tr>` : ''}${facts(p).map(f => `<tr><th>${f[0]}</th><td>${f[1]}</td></tr>`).join('')}${p.license ? `<tr><th>${t('رقم ترخيص الإعلان العقاري', 'Advertising licence number')}</th><td><bdi>${esc(p.license)}</bdi></td></tr>` : ''}</tbody></table>
    ${p.note ? `<p style="white-space:pre-line;margin-bottom:16px">${esc(p.note)}</p>` : ''}${mine.length ? `<div class="sample"><b>${t('بيانات الأرض', 'Plot records')}</b><table><tbody>${mine.map(f => `<tr><th>${f[0]}</th><td>${f[1]}</td></tr>`).join('')}</tbody></table></div>` : ''}${owner && !p.sample && !p.license ? `<p class="sample">${t('أضف رقم ترخيص الإعلان من الهيئة العامة للعقار قبل نشر هذه الأرض.', 'Add the REGA advertising licence number before you publish this plot.')}</p>` : ''}
    <div class="act">${file ? '' : `<button class="btn full" data-do="show">${t('شاهد المبنى عليها', 'See it built')}</button>${sv}${mallBtn(p)}${PDFS[p.id] ? `<a class="btn" href="${PDFS[p.id]}" download>${t('تنزيل الدراسة PDF', 'Download the study (PDF)')}</a>` : ''}${planBtn(p)}`}${p.status === 'sold' || !STATUS[p.status] ? '' : waBtn(ask(p), t('اسأل على واتساب', 'Ask on WhatsApp'))}${c ? `<a class="btn" href="https://www.google.com/maps?q=${c[0]},${c[1]}" target="_blank" rel="noopener">${exact ? t('الموقع على الخريطة', 'Open in Maps') : t('الحي على الخريطة', 'District in Maps')}</a>` : ''}${amanaBtn(p)}<button class="btn" data-do="study">${t('ادرسها', 'Study it')}</button></div></div>`);
}
$('cmpgo').onclick = () => {
  const l = plots().filter(p => cmp.has(p.id)), line = (h, f) => `<tr><th>${h}</th>${l.map(p => `<td>${f(p) || '–'}</td>`).join('')}</tr>`;
  open(t('مقارنة الأراضي', 'Compare plots'), `<div class="scroll"><table><thead><tr><td></td>${l.map(p => `<th>${esc(pname(p))}</th>`).join('')}</tr></thead><tbody>${line(t('الموقع', 'Location'), p => esc(pdist(p)))}${line(t('المساحة', 'Area'), p => m2(num(p.area)))}${line(t('السعر', 'Price'), price)}${line(t('سعر المتر', 'Per m²'), p => num(p.price) && p.status !== 'sold' ? money(num(p.price) / num(p.area)) : '')}${line(t('الاستخدام', 'Use'), p => nm(USE, p.use))}${line(t('عرض الشارع', 'Street width'), p => num(p.street) ? fmt(num(p.street)) + ' ' + t('م', 'm') : '')}${line(t('الأدوار', 'Floors'), p => num(p.floors) ? fmt1(num(p.floors)) : '')}${line(t('نسبة البناء', 'Coverage'), p => num(p.coverage) ? `<bdi>${fmt(num(p.coverage))}%</bdi>` : '')}${line(t('عامل البناء', 'Floor area ratio'), p => num(p.far) ? `<bdi>${num(p.far)}</bdi>` : '')}${line(t('مساحة البناء الممكنة', 'Possible built area'), p => built(p) ? m2(built(p)) : '')}${line(t('الحالة', 'Status'), p => STATUS[p.status] && nm(STATUS, p.status))}</tbody></table></div>`);
};

/* ---------- managing plots (owner) ---------- */
const opts = (o, v) => Object.keys(o).map(k => `<option value="${k}" ${k === v ? 'selected' : ''}>${nm(o, k)}</option>`).join('');
function plotForm(p = {}, draft) {
  const f = (id, label, v, extra = '', hint = '', w = '') => `<label class="f ${w}">${label}<input id="f-${id}" value="${esc(v ?? '')}" ${extra}>${hint ? `<span class="hint">${hint}</span>` : ''}</label>`, land = studies[p.id]?.land;
  open(p.id ? t('تعديل الأرض', 'Edit plot') : t('أرض جديدة', 'New plot'), `<form class="form" id="pf" novalidate autocomplete="off">
    ${f('name', t('اسم الأرض', 'Name in Arabic'), p.name, 'dir="rtl" maxlength="90"')}${f('nameEn', t('الاسم بالإنجليزية (اختياري)', 'Name in English (optional)'), p.nameEn, 'dir="ltr" maxlength="90"')}
    ${f('loc', t('الموقع من خرائط قوقل', 'Location from Google Maps'), num(p.lat) ? p.lat + ', ' + p.lng : '', 'dir="ltr" placeholder="24.7743, 46.6385"', t('الصق الإحداثيات أو الرابط الكامل، ونحدد الحي تلقائيًا.', 'Paste coordinates or the full link. The district is filled in for you.'), 'w')}
    <label class="f">${t('الحي', 'District')}<select id="f-da"><option value="">${t('خارج الرياض', 'Outside Riyadh')}</option>${D.map(d => d).sort((a, b) => t(a.a, a.e).localeCompare(t(b.a, b.e), en ? 'en' : 'ar')).map(d => `<option value="${esc(d.a)}" ${d.a === p.da ? 'selected' : ''}>${esc(t(d.a, d.e))}</option>`).join('')}</select></label>${f('city', t('المدينة إن كانت خارج الرياض', 'City, if outside Riyadh'), p.city, 'maxlength="60"')}
    ${f('area', t('المساحة بالمتر المربع', 'Area in m²'), p.area, 'type="number" inputmode="decimal" min="1"')}${f('street', t('عرض الشارع بالمتر', 'Street width in metres'), p.street, 'type="number" inputmode="decimal" min="0"')}
    <label class="f">${t('الاستخدام', 'Use')}<select id="f-use">${opts(USE, p.use)}</select></label><label class="f">${t('الحالة', 'Status')}<select id="f-status">${opts(STATUS, p.status)}<option value="" ${p.id && !p.status ? 'selected' : ''}>${t('غير معروضة', 'Not on offer')}</option></select></label>
    ${f('floors', t('الأدوار المسموحة', 'Permitted floors'), p.floors, 'type="number" inputmode="decimal" step="any" min="1" max="60"')}${f('coverage', t('نسبة البناء ٪', 'Coverage %'), p.coverage, 'type="number" inputmode="numeric" min="1" max="100"')}${f('far', t('عامل البناء', 'Floor area ratio'), p.far, 'type="number" inputmode="decimal" min="0" step="any"', t('مثل 1.5: مساحة البناء ÷ مساحة الأرض', 'For example 1.5: built area ÷ plot area'))}
    <label class="f">${t('المبنى المقترح', 'Suggested building')}<select id="f-type">${opts(TYPE, p.type || 'apts')}</select></label>${f('license', t('رقم ترخيص الإعلان العقاري', 'REGA advertising licence no.'), p.license, 'dir="ltr" maxlength="40"')}
    ${f('price', t('السعر الكامل بالريال', 'Full price in SAR'), p.price || land || '', 'type="number" inputmode="numeric" min="0"', t('يظهر لكل من يفتح الصفحة.', 'Everyone who opens the page sees it.'))}
    <label class="f w">${t('وصف قصير (اختياري)', 'Short description (optional)')}<textarea id="f-note" rows="3" maxlength="900">${esc(p.note || '')}</textarea></label>
    <p class="err w" id="ferr" role="alert"></p><div class="act w"><button class="btn full" id="fsave">${t('احفظ الأرض', 'Save plot')}</button>${p.id ? `<button type="button" class="btn" id="fdel">${t('احذف', 'Delete')}</button>` : ''}</div></form>`);
  editId = p.id || null; const v = i => $('f-' + i).value.trim();
  if (draft) Object.entries(draft).forEach(([k, x]) => { const i = $(k); if (i) i.type === 'checkbox' ? i.checked = x : i.value = x; });
  $('f-loc').oninput = () => { const l = Core.parseLoc(v('loc')); if (l) $('f-da').value = D[Core.district(l, D)]?.a || ''; $('ferr').textContent = v('loc') && !l ? t('لم نتعرف على الموقع. الرابط المختصر لا يكفي: افتحه وانسخ الإحداثيات.', 'Location not recognised. A short link is not enough: open it and copy the coordinates.') : ''; };
  $('pf').onsubmit = async e => {
    e.preventDefault(); const l = Core.parseLoc(v('loc')), bad = m => { $('ferr').textContent = m; $('ferr').scrollIntoView({ block: 'nearest' }); };
    if (!v('name')) return bad(t('اكتب اسم الأرض.', 'Enter a name.')); if (!(num(v('area')) > 0)) return bad(t('اكتب المساحة.', 'Enter the area.')); if (v('loc') && !l) return bad(t('الموقع غير مفهوم. الصق الإحداثيات مثل 24.7743, 46.6385', 'Location not understood. Paste coordinates such as 24.7743, 46.6385'));
    if (num(v('coverage')) > 100) return bad(t('نسبة البناء لا تزيد على 100٪.', 'Coverage cannot be over 100%.')); if (!db) return bad(t('الحفظ غير متاح الآن. أبقِ النافذة مفتوحة وحاول بعد قليل.', 'Saving is unavailable now. Keep this open and try again shortly.'));
    const cost = num(v('price')), id = p.id || 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), o = { who: p.who || who, ...(p.surveys && { surveys: p.surveys }), ...(p.rec && { rec: p.rec }), at: num(p.at) || Date.now(), name: v('name'), nameEn: v('nameEn'), da: v('da'), city: v('city'), area: num(v('area')), street: num(v('street')), use: v('use'), status: v('status'), floors: Math.round(num(v('floors')) * 100) / 100, coverage: num(v('coverage')), far: num(v('far')), type: v('type'), license: v('license'), note: v('note'), price: cost };
    if (l) [o.lat, o.lng] = l; $('fsave').disabled = true;
    try { if (cost || studies[id]) await db.doc('studies/' + id).set({ ...studies[id], land: cost }); await db.doc('plots/' + id).set(o); $('dlg').close(); toast(t('حُفظت الأرض.', 'Plot saved.')); }
    catch (x) { $('fsave').disabled = false; bad(t('لم تُحفظ الأرض. حاول مرة أخرى.', 'The plot was not saved. Try again.')); console.error(x); }
  };
  if (p.id) $('fdel').onclick = async e => {
    const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = t('تأكيد الحذف النهائي', 'Confirm: delete for good'); return; } b.disabled = true;
    try { await db.doc('plots/' + p.id).delete(); if (studies[p.id]) await db.doc('studies/' + p.id).delete(); if (fins[p.id]) await db.doc('fin/' + p.id).delete(); if (cur.plot?.id === p.id) show({ ...GENERAL, plot: null }, false); $('dlg').close(); toast(t('حُذفت الأرض.', 'Plot deleted.')); } catch (x) { b.disabled = false; $('ferr').textContent = t('لم تُحذف. حاول مرة أخرى.', 'Not deleted. Try again.'); }
  };
}
$('add').onclick = () => plotForm();
function setPhone() {
  open(t('رقم الواتساب', 'WhatsApp number'), `<form class="form" id="wf" novalidate><label class="f w">${t('الرقم الذي تصل إليه رسائل الزوار', 'The number that receives visitors’ messages')}<input id="w-phone" type="tel" dir="ltr" placeholder="05xxxxxxxx" value="${esc(settings.phone ? '+' + settings.phone : '')}"><span class="hint">${t('يظهر هذا الرقم لكل من يزور الموقع.', 'Everyone who visits the site can see this number.')}</span></label><p class="err w" id="werr" role="alert"></p><button class="btn full">${t('احفظ الرقم', 'Save number')}</button></form>`);
  $('wf').onsubmit = async e => { e.preventDefault(); const n = Core.phone($('w-phone').value); if (!n) return $('werr').textContent = t('اكتب رقمًا صحيحًا، مثل 05xxxxxxxx.', 'Enter a valid number, such as 05xxxxxxxx.'); try { if (!db) throw 0; await db.doc('site/settings').set({ phone: n }); $('dlg').close(); toast(t('حُفظ الرقم.', 'Number saved.')); } catch { $('werr').textContent = t('لم يُحفظ الرقم. حاول مرة أخرى.', 'The number was not saved. Try again.'); } };
}
$('settings').onclick = setPhone;

/* ---------- study (owner) ---------- */
const BASE = [['area', 'المساحة م²', 'Area m²'], ['coverage', 'نسبة البناء ٪', 'Coverage %'], ['far', 'عامل البناء (0 بلا حد)', 'Floor area ratio (0 = none)'], ['floors', 'الأدوار', 'Floors'], ['land', 'سعر الأرض بالريال', 'Land price, SAR']];
const ASS = [[['الشقق', 'Apartments'], [['aptCost', 'تكلفة بناء المتر', 'Build cost per m²'], ['aptSale', 'سعر بيع المتر', 'Sale price per m²'], ['aptNet', 'المساحة القابلة للبيع ٪', 'Sellable area %']]], [['الفلل', 'Villas'], [['vilCost', 'تكلفة بناء المتر', 'Build cost per m²'], ['vilSale', 'سعر بيع المتر', 'Sale price per m²'], ['vilNet', 'المساحة القابلة للبيع ٪', 'Sellable area %']]],
  [['البيع والرخصة والتأجير', 'Selling, licence and renting'], [['brok', 'عمولة البيع ٪', 'Sales commission %'], ['permitUp', 'زيادة سعر الأرض بعد الرخصة ٪', 'Land price rise with a licence %'], ['permitCost', 'التصميم والرخصة لكل متر بناء', 'Design and licence per built m²'], ['permitMonths', 'مدة استخراج الرخصة بالأشهر', 'Months to get the licence'], ['fee', 'رسم الأراضي البيضاء السنوي ٪', 'White land fee per year %'], ['aptRent', 'إيجار متر الشقق سنويًا', 'Apartment rent per m² a year'], ['vilRent', 'إيجار متر الفلل سنويًا', 'Villa rent per m² a year'], ['rentOpex', 'مصاريف التأجير والتعثر ٪', 'Letting costs and vacancy %'], ['buildYears', 'سنوات البناء', 'Years to build'], ['hold', 'سنوات التأجير قبل البيع', 'Years renting before selling'], ['alt', 'عائد المال لو بعت الآن واستثمرته ٪', 'Return on the money if sold now %']]],
  [['المكاتب', 'Offices'], [['offCost', 'تكلفة بناء المتر', 'Build cost per m²'], ['offRent', 'إيجار المتر سنويًا', 'Yearly rent per m²'], ['offNet', 'المساحة القابلة للتأجير ٪', 'Lettable area %'], ['offOcc', 'الإشغال ٪', 'Occupancy %'], ['offOpex', 'مصاريف التشغيل ٪', 'Running costs %'], ['offYield', 'العائد المطلوب ٪', 'Yield %']]], [['عام', 'General'], [['soft', 'تصميم ورخص واحتياطي ٪', 'Design, permits, reserve %'], ['margin', 'هامش الربح المستهدف ٪', 'Target margin %']]]];
const S0 = { area: 2000, coverage: 60, far: 0, floors: 8, land: 8e6, ...Core.DEFAULTS }; let S = { ...S0 }, sid = '', saveT;
function studyForm() {
  const f = ([k, a, e]) => `<label class="f"><span>${t(a, e)} ${qb(k)}</span>${qa(k)}<input type="number" inputmode="decimal" min="0" step="any" id="s-${k}" value="${S[k]}"></label>`;
  $('sbase').innerHTML = `<label class="f w">${t('الأرض', 'Plot')}<select id="s-plot"></select></label>` + BASE.map(f).join(''); $('sass').innerHTML = ASS.map(g => `<h4>${t(...g[0])}</h4><div class="grid2">${g[1].map(f).join('')}</div>`).join('');
  finForm(); $('s-plot').onchange = e => { const p = plots().find(x => x.id === e.target.value); p ? studyFor(p) : (sid = '', studyRun()); }; studyPick(); studyRun();
}
function studyPick() { const s = $('s-plot'); if (!s) return; s.innerHTML = `<option value="">${t('أرقام تجريبية', 'Trial numbers')}</option>` + plots().map(p => `<option value="${esc(p.id)}">${esc(pname(p))}</option>`).join(''); if (![...s.options].some(o => o.value === sid)) sid = ''; s.value = sid; finPick(); }
function fill() { Object.keys(S).forEach(k => $('s-' + k) && ($('s-' + k).value = S[k])); studyPick(); studyRun(); }
function studyFor(p) { const o = studies[p.id] || {}; sid = p.id; S = { ...asmp(p), area: num(p.area), coverage: num(p.coverage) || 60, far: num(p.far), floors: pfloors(p), land: landOf(p), otype: otype(p), built: p.use === 'res' }; fill(); if (fid !== p.id) finShow(p); }
/* the four things to do with a plot: sell it as it is, sell it with a licence, build and sell, build and rent */
const OPT = { sell: ['بيع الأرض كما هي', 'Sell the land as it is'], permit: ['بيعها بعد استخراج الرخصة', 'Sell it after getting the licence'], build: ['بناؤها ثم بيع الوحدات', 'Build, then sell the units'], rent: ['بناؤها ثم تأجيرها', 'Build, then rent it out'] };
const pct = x => x === null || x === undefined ? '—' : `<bdi dir="ltr">${(x * 100).toFixed(1)}%</bdi>`;
const otype = p => bestType(p) === 'villas' ? 'villas' : 'apts';
const landOf = p => num(p.price) || num(p.area) * (Core.PRICE[p.da] || 0); // no price entered: the district average
const asmp = p => ({ ...Core.DEFAULTS, ...Core.LOCAL[p.da], ...studies[p.id]?.a }); // the district's own prices where we studied them, then the owner's edits
const plotOpts = p => Core.options({ area: num(p.area), coverage: num(p.coverage) || 60, floors: pfloors(p), far: num(p.far), land: landOf(p), type: otype(p), built: p.use === 'res' }, asmp(p));
const inYear = y => y ? t(`السنة ${y}`, `year ${y}`) : t('أكثر من 60 سنة', 'over 60 years');
const whenLines = o => { const b = o.list.find(x => x.key === 'build'), r = o.list.find(x => x.key === 'rent');
  return [`${t(`نبني ونبيع (السنة ${b.years})`, `Build and sell (year ${b.years})`)}: ${b.profit < 0 ? t('خسارة ', 'loss ') + money(-b.profit) : t('ربح ', 'profit ') + money(b.profit)}`,
    `${t('نؤجّر ثم نبيع: الربح من', 'Rent, then sell: profit from')} ${inYear(r.sellFrom)}`, `${t('نؤجّر بدون بيع: يرجع كل شيء في', 'Rent, never sell: all back by')} ${inYear(r.payback)}`]; };
function optCards(o, a) {
  const f = k => o.list.find(x => x.key === k), s = f('sell'), pm = f('permit'), b = f('build'), r = f('rent'), vil = a.otype === 'villas';
  const card = (x, big, lines) => `<div class="opt ${x.key === o.best ? 'best' : ''}">${x.key === o.best ? `<span class="tagown">${t('الأفضل بهذه الأرقام', 'Best on these numbers')}</span>` : ''}<h3>${nm(OPT, x.key)}</h3><p class="p">${big}</p><div class="facts">${lines.filter(Boolean).map(l => `<span>${l}</span>`).join('')}</div></div>`;
  const gain = x => x.profit < 0 ? `${t('خسارة مقارنةً بالبيع الآن', 'Loss against selling now')} <b class="neg">${money(-x.profit)}</b>` : `${t('ربح فوق البيع الآن', 'Profit over selling now')} <b>${money(x.profit)}</b>`;
  const yr = x => `${t('العائد السنوي (IRR)', 'Yearly return (IRR)')} <b>${pct(x.irr)}</b>`, roi = x => `${t(`العائد على المدة (ROI)`, 'Return over the period (ROI)')} <b><bdi dir="ltr">${x.roi.toFixed(1)}%</bdi></b>`;
  return card(s, money(s.money), [t('تستلمه اليوم بعد عمولة البيع', 'Paid to you now, after the sales commission'), t('لا رسوم ولا مخاطرة بعد البيع', 'No fees and no risk after the sale')]) +
    (pm.na ? card(pm, '—', [t('عليها مبنى قائم، فالرخصة الجديدة تعني هدمه أولًا', 'A building stands here, so a new licence means pulling it down first')]) :
      card(pm, money(pm.money), [t(`صافي ما تستلمه بعد ${fmt(a.permitMonths)} أشهر، بعد التصميم والرخصة${pm.fee ? ' ورسم سنة' : ''}`, `Net to you after ${fmt(a.permitMonths)} months, after design and licence${pm.fee ? ' and a year of fee' : ''}`), gain(pm), yr(pm),
        `${t('يستحق إذا زاد سعر الأرض أكثر من', 'Worth it if the land price rises more than')} <b><bdi dir="ltr">${pm.be.toFixed(1)}%</bdi></b> ${t(`(افترضنا ${fmt(a.permitUp)}٪)`, `(we assumed ${fmt(a.permitUp)}%)`)}`, pm.fee ? t('الرخصة وحدها لا توقف رسم الأراضي البيضاء.', 'A licence alone does not stop the white land fee.') : ''])) +
    card(b, money(b.sales), [t(`ثمن بيع الوحدات بعد ${fmt(b.years)} سنوات، بعد العمولة`, `Unit sales after ${fmt(b.years)} years, after commission`), `${t('تكلفة البناء', 'Build cost')} <b>${money(b.build)}</b>`, gain(b), yr(b), roi(b),
      `${t('يربح إذا بعت المتر بأكثر من', 'Pays if each m² sells for more than')} <b>${money(b.be)}</b> ${t(`(افترضنا ${fmt(vil ? a.vilSale : a.aptSale)})`, `(we assumed ${fmt(vil ? a.vilSale : a.aptSale)})`)}`, !a.built ? t('إنجاز البناء في المدة النظامية يوقف رسم الأراضي البيضاء.', 'Finishing the building in the allowed time stops the white land fee.') : '']) +
    card(r, `${money(r.noi)} ${t('سنويًا', 'a year')}`, [t(`صافي الإيجار بعد المصاريف، ${fmt(a.hold)} سنوات ثم بيع الوحدات`, `Net rent after costs, for ${fmt(a.hold)} years, then the units are sold`), gain(r), yr(r), roi(r),
      `${t('لو بعنا الوحدات بعد التأجير، يبدأ الربح من', 'Selling the units after renting, profit starts in')} <b>${inYear(r.sellFrom)}</b>`, `${t('من الإيجار وحده نسترجع كل شيء في', 'Rent alone pays everything back by')} <b>${inYear(r.payback)}</b>`,
      `${t('يربح إذا كان إيجار المتر أكثر من', 'Pays if rent per m² is more than')} <b>${money(r.be)}</b> ${t(`سنويًا (افترضنا ${fmt(vil ? a.vilRent : a.aptRent)})`, `a year (we assumed ${fmt(vil ? a.vilRent : a.aptRent)})`)}`]);
}
function why(p, o) { // a few plain lines on why this option came out best
  const f = k => o.list.find(x => x.key === k), b = f('build'), r = f('rent'), pm = f('permit'), a = asmp(p), vil = otype(p) === 'villas';
  const sale = vil ? a.vilSale : a.aptSale, ppm = landOf(p) / (num(p.area) || 1), L = [];
  if (o.best === 'sell') {
    L.push(t(`سعر الأرض اليوم نحو ${fmt(ppm)} ريال للمتر، وهو مرتفع مقارنة بما يعطيه البناء.`, `Land is worth about ${fmt(ppm)} SAR/m² today, high against what building would add.`));
    L.push(t(`البناء ثم البيع يحتاج بيع المتر بأكثر من ${fmt(b.be)} ريال، وافترضنا ${fmt(sale)}.`, `Building pays only above ${fmt(b.be)} SAR/m²; we assumed ${fmt(sale)}.`));
    if (!pm.na) L.push(t(`الرخصة تستحق فقط إذا رفعت سعر الأرض أكثر من ${pm.be.toFixed(1)}٪.`, `A licence pays only if it lifts the price over ${pm.be.toFixed(1)}%.`));
    L.push(t(`التأجير بعد البناء يعطي ${r.irr === null ? '—' : (r.irr * 100).toFixed(1) + '٪'} سنويًا فقط، أقل من ${fmt(a.alt)}٪ لو بعت واستثمرت المبلغ.`, `Renting after building gives ${r.irr === null ? '—' : (r.irr * 100).toFixed(1) + '%'} a year, below the ${fmt(a.alt)}% the money would earn.`));
    L.push(t('البيع الآن يعطيك المبلغ اليوم بلا مخاطرة ولا رسوم أراضٍ بيضاء.', 'Selling now gives the money today, with no risk or white land fee.'));
  } else {
    L.push(t(`الأرض رخيصة مقارنة بما يسمح ببنائه (عامل البناء ${p.far}).`, `The land is cheap for what it allows to be built (ratio ${p.far}).`));
    L.push(t(`نبني نحو ${fmt(b.gfa)} م² بتكلفة ${money(b.build)}، ونبيع بـ ${money(b.sales)}.`, `About ${fmt(b.gfa)} m² built for ${money(b.build)}, sold for ${money(b.sales)}.`));
    L.push(t(`الربح فوق بيع الأرض اليوم ${money(b.profit)}، بعائد سنوي ${(b.irr * 100).toFixed(1)}٪.`, `Profit over selling today ${money(b.profit)}, ${(b.irr * 100).toFixed(1)}% a year.`));
    L.push(t(`يربح ما دام متر الشقة يُباع بأكثر من ${fmt(b.be)} ريال.`, `It pays while units sell above ${fmt(b.be)} SAR/m².`));
    L.push(t('إنجاز البناء في المدة النظامية يوقف رسم الأراضي البيضاء.', 'Finishing in the allowed time stops the white land fee.'));
  }
  if (p.use === 'res') L.push(t('عليها مبنى قائم: القيمة هنا للأرض فقط.', 'A building stands here: values are for the land only.'));
  else if (p.use === 'other') L.push(t('أرض زراعية: سعرها غالبًا أقل، والبناء يحتاج تغيير استخدامها.', 'Farmland: likely cheaper, and building needs a change of use.'));
  return L.slice(0, 6).map(esc2).join('<br>');
}
const esc2 = x => x;
function allOpts() { // every plot's four cases in one table
  const el = $('allopts'), ps = plots().filter(p => p.sample || num(p.far)); if (!el) return; // without a permitted ratio the returns would be invented
  if (!ps.length) { el.innerHTML = ''; return; }
  el.innerHTML = `<h3>${t('كل الأراضي: العائد السنوي لكل خيار', 'All plots: the yearly return of each option')}</h3><p class="src">${t('البيع الآن هو المبلغ الذي تستلمه اليوم، وبقية الخيارات عائدها السنوي (IRR) فوقه. اضغط على أرض لترى التفاصيل وتغيّر أرقامها.', 'Selling now is the money you get today; the other options show their yearly return (IRR) on top of it. Tap a plot to see the details and change its numbers.')}</p>
    <div class="tw"><table class="ot"><thead><tr><th>${t('الأرض', 'Plot')}</th><th>${t('السعر', 'Price')}</th>${Object.keys(OPT).map(k => `<th>${nm(OPT, k)}</th>`).join('')}<th>${t('الأفضل', 'Best')}</th></tr></thead><tbody>${ps.map(p => { const o = plotOpts(p), f = k => o.list.find(x => x.key === k);
      return `<tr data-id="${esc(p.id)}" tabindex="0"><th>${esc(pname(p))}</th><td class="pr">${ownPrice(p) || t('تقدير الحي', 'district estimate')}</td><td class="${o.best === 'sell' ? 'b' : ''}">${money(o.now)}</td>${['permit', 'build', 'rent'].map(k => `<td class="${k === o.best ? 'b' : ''}">${f(k).na ? '—' : pct(f(k).irr)}${k === 'rent' ? `<small class="why">${t('الربح من', 'profit from')} ${inYear(f(k).sellFrom)}</small>` : ''}</td>`).join('')}<td class="b">${nm(OPT, o.best)}<small class="why">${why(p, o)}</small></td></tr>`; }).join('')}</tbody></table></div>`;
}
const openOpt = e => { const tr = e.target.closest('tr[data-id]'), p = tr && plots().find(x => x.id === tr.dataset.id); if (p && (e.type === 'click' || e.key === 'Enter')) { studyFor(p); $('more').scrollIntoView(); } };
$('allopts').onclick = openOpt; $('allopts').onkeydown = openOpt;
function studyRun() {
  const r = Core.study(S, S), ok = S.area > 0 && S.coverage > 0 && S.floors > 0 && S.offYield > 0, top = Math.max(...r.map(x => Math.max(x.cost, x.value)), 1), best = r.reduce((a, b) => b.profit > a.profit ? b : a);
  if (!ok) { $('say').textContent = t('أدخل المساحة ونسبة البناء والأدوار والعائد لتظهر النتيجة.', 'Enter area, coverage, floors and yield to see the result.'); $('uses').innerHTML = $('opts').innerHTML = ''; return; }
  const o = Core.options({ ...S, type: S.otype === 'villas' ? 'villas' : 'apts', built: !!S.built }, S);
  $('opts').innerHTML = S.land > 0 ? `<p class="osay">${t(`بهذه الأرقام الأفضل: ${nm(OPT, o.best)}`, `On these numbers, the best option: ${nm(OPT, o.best).toLowerCase()}`)}</p><p>${t(`نقارن كل خيار ببيع الأرض اليوم بـ${money(o.now)}. الربح هو ما يزيد على ذلك، ويُعد الخيار أفضل إذا زاد عائده السنوي على ${fmt(S.alt)}٪، وهو ما يدرّه المبلغ لو بعت اليوم واستثمرته.`, `Each option is measured against selling the land today for ${money(o.now)}. Profit is what it adds to that, and an option wins only if its yearly return beats ${fmt(S.alt)}%, what the money would earn if you sold today and invested it.`)}</p><div class="opts">${optCards(o, S)}</div><h3 class="uh">${t('ماذا نبني عليها؟', 'What should we build on it?')}</h3>` : `<p class="osay">${t('أدخل سعر الأرض لترى خيارات البيع والبناء والتأجير.', 'Enter the land price to see the options to sell, build and rent.')}</p>`;
  const sp = sid === 'land17' && typeof Siyah !== 'undefined' && plots().find(p => p.id === sid), sy = sp && Siyah.compare(S.land, { money, fmt });
  $('care').hidden = !!sy;
  if (sy) { // Siyah has its own study at local prices: show the same options here, not the city averages
    $('say').innerHTML = sy.top.profit > 0 ? `أعلى عائد بهذه الأرقام: ${esc(sy.top.name)}، ${pct(sy.top.irr)} سنويًا.` : 'بهذه الأرقام لا يربح أي استخدام أكثر من بيع الأرض.';
    $('uses').innerHTML = `<div class="sybox">${sy.html}<div class="act"><button type="button" class="btn" data-siyah="redf">أفضل استخدام مع صندوق التنمية</button><button type="button" class="btn" data-siyah="farm">أكاديمية الخيل وأسعارها</button><button type="button" class="btn" data-siyah="comp">مقترح الكمباوند ودراسته</button></div></div>`; return;
  }
  $('say').innerHTML = best.profit > 0 ? t(`أعلى ربح بهذه الأرقام: ${nm(TYPE, best.use)}، ${money(best.profit)}.`, `On these numbers, ${nm(TYPE, best.use).toLowerCase()} makes the most profit: ${money(best.profit)}.`) : t('بهذه الأرقام لا يربح أي استخدام. راجع سعر الأرض أو تكلفة البناء.', 'On these numbers no use makes a profit. Check the land price or build cost.');
  $('uses').innerHTML = r.map(x => `<div class="use ${x === best && x.profit > 0 ? 'best' : ''}"><div class="h"><h3>${nm(TYPE, x.use)}</h3><span class="p ${x.profit < 0 ? 'neg' : ''}">${x.profit < 0 ? t('خسارة ', 'Loss ') : t('ربح ', 'Profit ')}${money(Math.abs(x.profit))}</span><span><bdi>${Math.abs(x.roi).toFixed(0)}%</bdi> ${t('من التكلفة', 'of cost')}</span></div>
    <div class="bars"><span>${t('التكلفة', 'Cost')}</span><i style="width:${x.cost / top * 100}%"></i><b>${money(x.cost)}</b><span>${t('القيمة', 'Value')}</span><i class="v" style="width:${x.value / top * 100}%"></i><b>${money(x.value)}</b></div>
    <div class="facts"><span>${t('مساحة البناء', 'Built area')} <b>${m2(x.gfa)}</b></span><span>${t('الأدوار', 'Floors')} <b>${fmt(x.floors)}</b></span><span>${t(`أعلى سعر لمتر الأرض بهامش ${fmt(S.margin)}٪`, `Most to pay per m² of land at ${fmt(S.margin)}% margin`)} <b>${x.maxLand > 0 ? money(x.maxLand / S.area) : t('لا يتحقق', 'not reachable')}</b></span></div><button type="button" class="btn sm" data-u="${x.use}">${t('شاهده مبنيًا', 'See it built')}</button></div>`).join('');
}
$('uses').onclick = e => { const y = e.target.closest('[data-siyah]'); if (y) return siyahFile(y.dataset.siyah); const b = e.target.closest('[data-u]'); if (b) show({ type: b.dataset.u, area: S.area, coverage: Math.min(100, S.coverage), floors: S.floors, plot: plots().find(p => p.id === sid) || null }); };
$('sf').onsubmit = e => e.preventDefault();
$('sf').addEventListener('input', e => { const k = e.target.id.slice(2); if (!(k in S)) return; S[k] = num(e.target.value); studyRun(); saveStudy(); });
function saveStudy() { // the plot's own area, floors and coverage stay in its record; this keeps price and assumptions
  const id = sid; if (!owner || !id || !db || !rows.some(p => p.id === id)) return; const o = { land: S.land, a: Object.fromEntries(Object.keys(Core.DEFAULTS).map(k => [k, S[k]])) }; clearTimeout(saveT); saveT = setTimeout(() => db.doc('studies/' + id).set({ ...studies[id], ...o }).catch(() => toast(t('لم تُحفظ الدراسة.', 'The study was not saved.'))), 900);
}
$('sreset').onclick = () => { const p = plots().find(x => x.id === sid); S = { ...S, ...Core.DEFAULTS, ...(p && Core.LOCAL[p.da]) }; fill(); saveStudy(); };

/* ---------- each plot's prices, costs and result, laid out like the owner's project sheet ---------- */
// [key, kind, Arabic, English, Arabic help, English help]. Kinds: m area, u SAR per m², r SAR, p percent (its amount shows below), y years; capitals are worked out: T SAR, M area, P percent, U SAR per m²
const FIN = [
  [['الأرض', 'Land'], [
    ['area', 'm', 'مساحة الأرض', 'Land area', 'كم متر مربع أرضك. تلقاها في الصك.', 'How many square metres the land is. It is in the deed.'],
    ['ppm', 'u', 'سعر متر الأرض', 'Land price per m²', 'سعر المتر الواحد من الأرض. نضربه في المساحة فيطلع سعر الأرض كلها.', 'The price of one square metre of land. Times the area, it gives the price of the whole plot.'],
    ['land', 'T', 'سعر الأرض كلها', 'Price of the whole plot', 'المساحة × سعر المتر.', 'Area × price per m².'],
    ['com', 'p', 'عمولة السعي', 'Broker commission', 'أجر الوسيط العقاري، والمعتاد 2.5% من سعر الأرض. إذا ما فيه وسيط اكتب 0.', 'What the broker takes, usually 2.5% of the land price. Type 0 if there is no broker.'],
    ['tax', 'p', 'ضريبة التصرفات العقارية', 'Real estate transaction tax', 'ضريبة تُدفع للدولة لما تنتقل ملكية الأرض، وهي 5% من سعرها. إذا الأرض ما راح تنتقل ملكيتها اكتب 0.', 'A state tax paid when the land changes owner, 5% of its price. Type 0 if ownership will not change.'],
    ['landT', 'T', 'مجموع تكلفة الأرض', 'Total land cost', 'سعر الأرض + العمولة + الضريبة.', 'Land price + commission + tax.', 1]]],
  [['البناء', 'Building'], [
    ['flats', 'm', 'مساحة الشقق أو الوحدات', 'Apartments or units', 'المساحة اللي يسكن فيها الناس. هي اللي تجيب الدخل.', 'The space people live in. This is what brings in the money.'],
    ['serv', 'm', 'المواقف والممرات والخدمات', 'Parking, corridors and services', 'مساحة لازم تنبني لكنها ما تجيب دخل: مواقف وممرات ومصاعد.', 'Space that must be built but earns nothing: parking, corridors, lifts.'],
    ['hotel', 'm', 'مساحة الفندق', 'Hotel', 'إذا في المشروع فندق اكتب مساحته. إذا ما فيه اكتب 0.', 'If the project has a hotel, type its area. If not, type 0.'],
    ['bua', 'm', 'كل مساحة البناء', 'Total built area', 'مجموع المساحات الثلاث اللي فوق. وتقدر تكتب الرقم من المخطط.', 'The three areas above added together. You can type the figure from the drawings instead.'],
    ['cost', 'u', 'تكلفة بناء المتر', 'Build cost per m²', 'كم يكلفك المتر الواحد: مواد وعمالة وتشطيب. الأفضل تحط سعر مقاولك.', 'What one square metre costs: materials, labour and finishing. Best to use your contractor’s price.'],
    ['build', 'T', 'مجموع تكلفة البناء', 'Total build cost', 'كل مساحة البناء × تكلفة المتر.', 'Total built area × cost per m².', 1]]],
  [['مصاريف المشروع', 'Project expenses'], [
    ['dev', 'p', 'أتعاب المطور', 'Developer fee', 'أجر الشركة اللي تدير المشروع من أوله لآخره. نسبة من تكلفة البناء.', 'What the company running the project takes. A share of the build cost.'],
    ['eng', 'p', 'التصميم والإشراف والرخص', 'Design, supervision and permits', 'للمكتب الهندسي والرخص الحكومية. نسبة من تكلفة البناء.', 'For the engineering office and government permits. A share of the build cost.'],
    ['years', 'y', 'مدة المشروع', 'Project length', 'كم سنة من البداية إلى أن يخلص المشروع. نقسم عليها العائد عشان نعرف عائد السنة الواحدة.', 'Years from start to finish. The return is divided by it to get the return for one year.'],
    ['mgmt', 'r', 'رسوم إدارة الصندوق', 'Fund management fees', 'أجر الشركة المرخصة اللي تدير صندوق المشروع، عن المدة كلها. إذا ما فيه صندوق اكتب 0.', 'What the licensed fund manager takes over the whole period. Type 0 if there is no fund.'],
    ['est', 'r', 'رسوم تأسيس الصندوق', 'Fund set-up fee', 'تُدفع مرة واحدة عشان يبدأ الصندوق رسميًا. إذا ما فيه صندوق اكتب 0.', 'Paid once to open the fund officially. Type 0 if there is no fund.'],
    ['cust', 'r', 'رسوم أمين الحفظ', 'Custody fees', 'أمين الحفظ جهة مستقلة تحفظ أصول الصندوق باسمه، مثل الحارس. إذا ما فيه صندوق اكتب 0.', 'An independent party that holds the fund’s assets, like a guard. Type 0 if there is no fund.'],
    ['arr', 'r', 'رسوم ترتيب الصندوق', 'Fund arrangement fee', 'أجر اللي يجهز خطة الصندوق وعقوده قبل البداية. إذا ما فيه صندوق اكتب 0.', 'For preparing the fund’s plan and contracts before it starts. Type 0 if there is no fund.'],
    ['loan', 'p', 'التمويل من البنك', 'Bank loan', 'مبلغ يسلّفك إياه البنك، وهو هنا نسبة من سعر الأرض. هذا مو مصروف؛ المصروف هو الخانة اللي تحته.', 'Money the bank lends, here a share of the land price. The loan is not an expense; its cost is the next line.'],
    ['finc', 'p', 'تكلفة التمويل', 'Cost of the loan', 'الزيادة اللي يأخذها البنك فوق المبلغ اللي سلّفه، عن المدة كلها.', 'What the bank takes on top of the money it lent, over the whole period.'],
    ['mkt', 'p', 'التسويق', 'Marketing', 'إعلانات وعروض عشان الناس تعرف المشروع. نسبة من الدخل.', 'Ads and offers so people hear about the project. A share of the income.'],
    ['risk', 'p', 'احتياطي وتأمين', 'Reserve and insurance', 'مبلغ على جنب للمفاجآت. نسبة من تكلفة البناء.', 'Money set aside for surprises. A share of the build cost.'],
    ['total', 'T', 'مجموع تكلفة المشروع', 'Total project cost', 'الأرض + البناء + كل المصاريف.', 'Land + building + all the expenses.', 1]]],
  [['الدخل', 'Income'], [
    ['sFlats', 'm', 'المساحة القابلة للبيع: شقق أو وحدات', 'Sellable area: apartments or units', 'نفس مساحة الشقق. إذا بتحتفظ بجزء منها، اكتب الباقي فقط.', 'Same as the apartments area. If you will keep some, type only the rest.'],
    ['sHotel', 'm', 'المساحة القابلة للبيع: فندق', 'Sellable area: hotel', 'مساحة الفندق إذا كانت من ضمن البيع.', 'The hotel area, if it is part of the sale.'],
    ['sShop', 'm', 'المساحة القابلة للبيع: محلات', 'Sellable area: shops', 'مساحة المحلات والمعارض إذا موجودة.', 'The area of shops and showrooms, if any.'],
    ['sell', 'M', 'مجموع المساحة القابلة للبيع', 'Total sellable area', 'الشقق + الفندق + المحلات.', 'Apartments + hotel + shops.'],
    ['price', 'u', 'متوسط سعر بيع المتر', 'Average sale price per m²', 'بكم ينباع المتر الواحد من الشقق. شوف أسعار المشاريع الجديدة في نفس الحي.', 'What one square metre sells for. Look at new projects in the same district.'],
    ['rev', 'T', 'الدخل المتوقع', 'Expected income', 'المساحة القابلة للبيع × سعر المتر.', 'Sellable area × price per m².', 1],
    ['exit', 'p', 'رسوم وافي ونهاية المشروع', 'Wafi and exit fees', 'رسوم برنامج البيع على الخارطة (وافي) وأجر مدير الصندوق عند نهاية المشروع. نسبة من الدخل.', 'Fees of the off-plan sales programme (Wafi) and of the fund manager when the project ends. A share of the income.']]],
  [['النتيجة', 'Result'], [
    ['profit', 'T', 'الربح الصافي', 'Net profit', 'الدخل ناقص كل التكاليف والرسوم. هذا اللي يبقى في اليد.', 'Income minus all costs and fees. This is what is left.', 1],
    ['margin', 'P', 'هامش الربح', 'Profit margin', 'من كل 100 ريال دخل، كم ريال يبقى ربحًا.', 'Out of every 100 riyals of income, how many stay as profit.'],
    ['roi', 'P', 'العائد على المشروع (ROI)', 'Project return (ROI)', 'مقابل كل 100 ريال صرفتها، كم ريال ربحت فوقها.', 'For every 100 riyals spent, how many you earned on top.'],
    ['yearly', 'P', 'العائد في السنة', 'Return per year', 'العائد على المشروع مقسوم على عدد السنوات.', 'The project return divided by the number of years.'],
    ['even', 'U', 'أقل سعر متر يغطي التكلفة', 'Break-even price per m²', 'لو انباع المتر بهذا السعر ترجع كل التكاليف بدون زيادة. فوقه يبدأ الربح.', 'At this price per m² all costs come back with nothing extra. Above it, profit starts.']]],
  // the owner only: figures of a private fund are not for a public page
  [['من أين يأتي المبلغ؟ (لك فقط)', 'Where the money comes from (only you)'], [
    ['late', 'p', 'مبالغ مؤجلة للمقاول', 'Held back from the contractor', 'جزء من حق المقاول تدفعه بعد ما يخلص شغله. نسبة من تكلفة البناء.', 'Part of the contractor’s pay, paid after the work is done. A share of the build cost.'],
    ['offp', 'p', 'دفعات المشترين قبل التسليم', 'Buyers’ payments before handover', 'اللي يدفعه المشترون والمشروع لسه ينبني (البيع على الخارطة). نسبة من الدخل.', 'What buyers pay while the project is still being built (off-plan sales). A share of the income.'],
    ['loanS', 'T', 'من البنك', 'From the bank', 'مبلغ التمويل من البنك، من قسم المصاريف.', 'The bank loan, from the expenses above.'],
    ['eq', 'r', 'مال الملاك والمستثمرين', 'Owners’ and investors’ money', 'اللي لازم يدفعه الملاك والمستثمرون. إذا تركته فاضي نحسب الباقي اللي يحتاجه المشروع.', 'What owners and investors must put in. Leave it empty and we work out what the project still needs.'],
    ['fund', 'T', 'مجموع المبالغ', 'All the money', 'كل المصادر الأربعة مع بعض.', 'All four sources together.', 1],
    ['roe', 'P', 'العائد على مال الملاك (ROE)', 'Return on that money (ROE)', 'مقابل كل 100 ريال دفعها الملاك والمستثمرون، كم ريال ربح.', 'For every 100 riyals owners and investors put in, how many are profit.']]]];
const HELP = { area: ['كم متر مربع الأرض.', 'How many square metres the land is.'], coverage: ['كم من الأرض ينبني عليه. 60٪ يعني 60 متر من كل 100 متر، والباقي يبقى فاضي.', 'How much of the land is built on. 60% means 60 of every 100 m²; the rest stays open.'], far: ['كم مرة تقدر تبني مساحة الأرض فوق بعض. 2 يعني تبني ضعف مساحة الأرض.', 'How many times the land area you may build. 2 means twice the land area.'], floors: ['كم دور في المبنى.', 'How many floors the building has.'], land: ['سعر الأرض كلها، مو سعر المتر.', 'The price of the whole plot, not per m².'],
  aptCost: ['كم يكلف بناء متر الشقق مع التشطيب.', 'Cost to build one m² of apartments, finished.'], aptSale: ['بكم ينباع متر الشقة.', 'What one m² of apartment sells for.'], aptNet: ['من كل 100 متر مبني، كم متر شقق. الباقي ممرات ومصاعد.', 'Of every 100 built m², how many are apartments. The rest is corridors and lifts.'], vilCost: ['كم يكلف بناء متر الفيلا مع التشطيب.', 'Cost to build one m² of villa, finished.'], vilSale: ['بكم ينباع متر الفيلا.', 'What one m² of villa sells for.'], vilNet: ['من كل 100 متر مبني، كم متر داخل الفلل نفسها.', 'Of every 100 built m², how many are inside the villas.'],
  brok: ['أجر الوسيط من ثمن البيع.', 'What the broker takes from the sale.'], permitUp: ['كم يزيد سعر الأرض لما تصير معها رخصة بناء جاهزة.', 'How much more the land is worth once it has a building licence.'], permitCost: ['تكلفة المخططات والرخصة لكل متر بناء.', 'Cost of drawings and licence for each built m².'], permitMonths: ['كم شهر تنتظر الرخصة.', 'How many months the licence takes.'], fee: ['رسم سنوي على الأرض الفاضية داخل المدينة. يوقف لما ينبني عليها.', 'A yearly fee on empty land in the city. It stops once the land is built on.'], aptRent: ['إيجار المتر من الشقة في السنة. شقة 100 متر × هذا الرقم = إيجارها السنوي.', 'Yearly rent of one m². A 100 m² flat × this figure = its yearly rent.'], vilRent: ['إيجار المتر من الفيلا في السنة.', 'Yearly rent of one m² of villa.'], rentOpex: ['صيانة وإدارة وأيام تكون فيها الشقق فاضية. من كل 100 ريال إيجار كم يروح.', 'Repairs, management and empty days: how much of every 100 riyals of rent goes.'], buildYears: ['كم سنة يأخذ البناء.', 'How many years building takes.'], hold: ['كم سنة تأخذ إيجار قبل ما تبيع.', 'How many years you collect rent before selling.'], alt: ['لو بعت الأرض اليوم وشغّلت فلوسها، كم تربح في السنة. نقارن به باقي الخيارات.', 'If you sold today and invested the money, what it earns a year. The other options are compared with it.'],
  offCost: ['كم يكلف بناء متر المكاتب.', 'Cost to build one m² of offices.'], offRent: ['إيجار متر المكتب في السنة.', 'Yearly rent of one m² of office.'], offNet: ['من كل 100 متر مبني، كم متر يتأجر.', 'Of every 100 built m², how many can be let.'], offOcc: ['من كل 100 متر، كم متر مؤجر فعلًا. الباقي فاضي.', 'Of every 100 m², how many are really let.'], offOpex: ['مصاريف المبنى من كل 100 ريال إيجار: كهرباء ونظافة وصيانة.', 'Building costs out of every 100 riyals of rent: power, cleaning, repairs.'], offYield: ['كم يبي المشتري عائد سنوي من المبنى. كل ما زاد الرقم قلّت قيمة المبنى.', 'The yearly return a buyer wants. The higher it is, the less the building is worth.'], soft: ['مخططات ورخص ومبلغ للمفاجآت، من كل 100 ريال بناء.', 'Drawings, permits and a reserve, out of every 100 riyals of building.'], margin: ['كم تبي تربح من كل 100 ريال تصرفها.', 'How much you want to earn on every 100 riyals spent.'] };
const qb = k => HELP[k] ? `<button type="button" class="q" aria-expanded="false" aria-label="${t('اشرح هذه الخانة', 'Explain this field')}">${t('؟', '?')}</button>` : '', qa = k => HELP[k] ? `<span class="qa" hidden>${t(...HELP[k])}</span>` : '';
$('study').addEventListener('click', e => { const b = e.target.closest('.q'); if (!b) return; const x = b.closest('.fr,label.f').querySelector('.qa'); x.hidden = !x.hidden; b.setAttribute('aria-expanded', !x.hidden); });

let fid = '', flist = '', fsave = null; const fdirty = new Set(); // plots typed on and not saved (for visitors: never saved)
const finOwn = id => ({ ...fins[id], ...(num(studies[id]?.eq) && { eq: studies[id].eq }) });
const finCalc = p => { const a = { ...Core.DEFAULTS, ...Core.LOCAL[p.da] }, vil = otype(p) === 'villas', area = num(p.area), gfa = num(p.far) ? area * num(p.far) : area * (num(p.coverage) || 60) / 100 * pfloors(p);
  return Core.fin({ area, gfa, vil, ppm: landOf(p) / (area || 1), net: vil ? a.vilNet : a.aptNet, price: vil ? a.vilSale : a.aptSale }, Core.FILE[p.id], finOwn(p.id)); };
const finNum = s => { s = s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/[,٬\s]/g, ''); return s === '' ? null : /^\d*\.?\d+$|^\d+\.$/.test(s) ? +s : NaN; };
const finTxt = (kind, x) => (+x).toLocaleString('en-US', { maximumFractionDigits: kind === 'p' || kind === 'y' ? 2 : 0 });
const UNIT = { m: ['م²', 'm²'], u: ['ريال', 'SAR'], r: ['ريال', 'SAR'], p: ['%', '%'], y: ['سنة', 'yrs'], T: ['ريال', 'SAR'], M: ['م²', 'm²'], P: ['%', '%'], U: ['ريال', 'SAR'] };
function finForm() { $('fin').innerHTML = ''; fid = flist = ''; }
function finPick() { const ps = plots(), key = ps.map(p => p.id + pname(p)).join(); if (key === flist) return; flist = key; const p = ps.find(x => x.id === fid) || ps.find(x => x.id === sid) || ps[0]; p ? finShow(p) : ($('fin').innerHTML = '', fid = ''); }
function finFresh() { const p = plots().find(x => x.id === fid); if (p) $('fin').contains(document.activeElement) ? finRun() : finShow(p); }
function finShow(p) {
  finFlush(); fid = p.id; const file = !!Core.FILE[p.id];
  const row = ([k, kind, a, e, ha, he, sum]) => `<div class="fr ${/[A-Z]/.test(kind) ? 'T' : ''} ${sum ? 'sum' : ''}"><span class="l">${/[A-Z]/.test(kind) ? `<span>${t(a, e)}</span>` : `<label for="n-${k}">${t(a, e)}</label>`}<button type="button" class="q" aria-expanded="false" aria-label="${t('اشرح: ' + a, 'Explain: ' + e)}">${t('؟', '?')}</button></span><span class="v">${/[A-Z]/.test(kind) ? `<bdi dir="ltr" data-t="${k}" data-kind="${kind}"></bdi>` : `<input id="n-${k}" data-k="${k}" data-kind="${kind}" type="text" inputmode="decimal" dir="ltr" autocomplete="off">`}<small>${t(...UNIT[kind])}</small></span>${kind === 'p' ? `<span class="a">= <bdi dir="ltr" data-s="${k}"></bdi> ${t('ريال', 'SAR')}</span>` : ''}<span class="qa" hidden>${t(ha, he)}</span><span class="fn" data-n="${k}" hidden></span></div>`;
  $('fin').innerHTML = `<h3>${t('أسعار وتكلفة', 'Prices and costs')}: ${esc(pname(p))}</h3><label class="f"><span>${t('اختر الأرض', 'Choose a plot')}</span><select id="n-plot">${plots().map(x => `<option value="${esc(x.id)}" ${x.id === p.id ? 'selected' : ''}>${esc(pname(x))}</option>`).join('')}</select></label>
    <p>${t('غيّر أي رقم والنتيجة تتغير مباشرة. اضغط «؟» بجنب أي خانة لتعرف معناها.', 'Change any number and the result follows. Tap “?” beside a field to see what it means.')} ${file ? t('أرقام البداية من ملف دراسة مشروع المربع.', 'The starting figures come from the Al Murabba project file.') : t('أرقام البداية تقديرية: نسب ملف المربع نفسها، والبناء 2,000 ريال للمتر، وسعر البيع متوسط المدينة، ورسوم الصندوق 0 لأن ما فيه صندوق. ضع أرقام أرضك.', 'The starting figures are estimates: the Al Murabba file’s percentages, building at SAR 2,000 per m², city-average sale prices, and fund fees of 0 because there is no fund. Put in this plot’s own.')}</p>
    <div class="ftop">${[['total', t('التكلفة كلها', 'Total cost')], ['rev', t('الدخل المتوقع', 'Expected income')], ['profit', t('الربح الصافي', 'Net profit')], ['roi', t('العائد (ROI)', 'Return (ROI)')]].map(([k, l]) => `<div><span>${l}</span><b data-top="${k}"></b></div>`).join('')}</div>
    <div class="fgs">${FIN.slice(0, owner ? 6 : 5).map(g => `<section><h4>${t(...g[0])}</h4>${g[1].map(row).join('')}</section>`).join('')}</div>
    <div class="act" style="margin-top:16px"><button type="button" class="btn sm" id="n-reset">${t('استعادة أرقام البداية', 'Restore the starting figures')}</button><span class="fst" id="n-st" role="status">${owner ? t('كل تغيير ينحفظ تلقائيًا.', 'Every change is saved by itself.') : t('تغييرك يظهر لك أنت فقط ولا ينحفظ.', 'Your changes are only on your screen and are not saved.')}</span></div>`;
  $('n-plot').onchange = e => studyFor(plots().find(x => x.id === e.target.value));
  $('n-reset').onclick = e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = t('تأكيد: امسح تعديلاتي', 'Confirm: clear my changes'); return; } delete fins[fid]; if (studies[fid]?.eq && owner) { delete studies[fid].eq; } fdirty.add(fid); finSave(1); finShow(p); };
  finRun();
}
function finRun() {
  const p = plots().find(x => x.id === fid); if (!p) return; const box = $('fin'), v = finCalc(p), o = finOwn(fid), at = (a, f) => box.querySelectorAll(`[data-${a}]`).forEach(x => f(x, x.dataset[a]));
  at('k', (x, k) => { if (x !== document.activeElement) x.value = finTxt(x.dataset.kind, v[k]); x.classList.toggle('on', o[k] !== undefined); });
  at('t', (x, k) => x.textContent = x.dataset.kind === 'P' ? v[k].toFixed(1) : fmt(v[k])); at('s', (x, k) => x.textContent = fmt(v[k + 'S'])); at('top', (x, k) => x.innerHTML = k === 'roi' ? `<bdi dir="ltr">${v.roi.toFixed(1)}%</bdi>` : money(v[k]));
  const note = (k, s) => { const x = box.querySelector(`[data-n="${k}"]`); if (x) { x.hidden = !s; if (x.innerHTML !== s) x.innerHTML = s; } }, site = landOf(p) / (num(p.area) || 1);
  note('ppm', site && Math.abs(v.ppm / site - 1) > .005 ? t(`السعر المكتوب لهذه الأرض في الموقع: ${fmt(site)} ريال للمتر.`, `This plot is listed on the site at SAR ${fmt(site)} per m².`) : '');
  note('flats', !num(p.far) && o.flats === undefined ? t('عامل البناء غير مسجل لهذه الأرض، فالمساحة هنا تقدير. صحّحها من الرخصة.', 'No floor area ratio is recorded for this plot, so this area is a guess. Correct it from the licence.') : '');
  note('bua', Math.round(v.bua) !== Math.round(v.parts) ? `${t(`مجموع المساحات فوق ${fmt(v.parts)} م²، وهذا رقم مختلف.`, `The areas above add up to ${fmt(v.parts)} m², which is different.`)} <button type="button" data-fix="bua">${t('استخدم المجموع', 'Use the total')}</button>` : '');
  note('eq', v.eq - v.need > 1 ? t(`المشروع يحتاج ${fmt(v.need)} ريال فقط بهذه الأرقام.`, `On these numbers the project needs only SAR ${fmt(v.need)}.`) : v.need - v.eq > 1 ? t(`المشروع يحتاج ${fmt(v.need)} ريال بهذه الأرقام.`, `On these numbers the project needs SAR ${fmt(v.need)}.`) : '');
  note('profit', v.profit < 0 ? t(`بهذه الأسعار الدخل لا يغطي التكلفة. يغطيها إذا وصل سعر المتر ${fmt(v.even)} ريال.`, `At these prices income does not cover the cost. It would at SAR ${fmt(v.even)} per m².`) : '');
}
function finSet(k, x) { // null goes back to the starting figure
  if (k === 'eq') { const { eq, ...s } = studies[fid] || {}; studies[fid] = x === null ? s : { ...s, eq: x }; } else { const { [k]: _, ...f } = fins[fid] || {}; fins[fid] = x === null ? f : { ...f, [k]: x }; }
  fdirty.add(fid); finRun(); finSave(0, k === 'eq');
}
const finState = s => { if ($('n-st')) $('n-st').textContent = s; };
function finSave(now, eq) {
  if (!owner || !db || !rows.some(p => p.id === fid)) return; const id = fid; eq = eq || now || !!fsave?.eq; clearTimeout(fsave?.t);
  const run = async () => { fsave = null; const n = JSON.stringify(fins[id] || {});
    try { await db.doc('fin/' + id).set({ v: JSON.parse(n) }); if (eq && studies[id]) await db.doc('studies/' + id).set(JSON.parse(JSON.stringify(studies[id]))); if (n === JSON.stringify(fins[id] || {}) && !fsave) fdirty.delete(id); if (id === fid) finState(t('انحفظ.', 'Saved.')); }
    catch (x) { console.error(x); toast(t('لم يُحفظ التغيير. حاول مرة أخرى.', 'The change was not saved. Try again.')); if (id === fid) finState(t('لم يُحفظ آخر تغيير.', 'The last change was not saved.')); } };
  fsave = { run, eq, t: setTimeout(run, now ? 0 : 900) }; finState(t('جارٍ الحفظ…', 'Saving…'));
}
function finFlush() { if (fsave) { clearTimeout(fsave.t); fsave.run(); } }
addEventListener('pagehide', finFlush);
$('fin').addEventListener('input', e => { const x = e.target, k = x.dataset.k; if (!k) return; const n = finNum(x.value), bad = n !== null && (Number.isNaN(n) || (x.dataset.kind === 'p' && n > 100)); x.setAttribute('aria-invalid', bad); if (!bad) finSet(k, n); });
$('fin').addEventListener('focusin', e => { const x = e.target; if (x.dataset.k) { x.value = x.value.replace(/,/g, ''); x.select(); } });
$('fin').addEventListener('focusout', e => { const x = e.target; if (x.dataset.k) { x.removeAttribute('aria-invalid'); setTimeout(finRun); } });
$('fin').addEventListener('click', e => { if (e.target.closest('[data-fix]')) finSet('bua', finCalc(plots().find(x => x.id === fid)).parts); });

/* ---------- start ---------- */
function start(d) {
  if (d?.S) { S = { ...S, ...d.S }; sid = d.sid || ''; } setLang(); setTimeout(start3D, 30);
  fetch('districts.json?v=d14567dc').then(r => r.json()).then(j => { D = j; drawMap(); render(); if (d?.form) plotForm(rows.find(p => p.id === d.id) || (d.id ? { id: d.id } : {}), d.form); }).catch(() => $('where').textContent = t('تعذّر تحميل الخريطة.', 'The map could not be loaded.'));
  window.claude?.hot?.snapshot?.(() => ({ S, sid, id: editId, form: $('pf') ? Object.fromEntries([...$('pf').elements].filter(e => e.id.startsWith('f-')).map(e => [e.id, e.type === 'checkbox' ? e.checked : e.value])) : null }));
  data();
}
async function data() {
  const late = setTimeout(() => { if (state === 'loading') { state = 'slow'; render(); } }, 10000), use = n => window.claude?.use ? window.claude.use(n).catch(() => null) : null;
  const [u, b] = await Promise.all([use('user'), use('db')]); owner = !!(await u?.canEdit()); db = b;
  if (!db) { // signed-out visitors cannot read the database: they get the last published copy
    clearTimeout(late); const c = await fetch('published.json?v=07a04fc3').then(r => r.json()).catch(() => ({})); rows = c.plots || []; fins = c.fin || {}; settings = { phone: Core.phone(c.phone) }; state = 'none'; return render(); }
  const fail = e => { clearTimeout(late); console.error(e); if (state === 'loading') state = 'slow'; render(); };
  db.collection('plots').onSnapshot(s => { rows = s.docs.map(x => ({ ...x.data(), id: x.id })); if (rows.length || !s.metadata.fromCache) { clearTimeout(late); state = 'ready'; } render(); }, fail);
  db.doc('site/settings').onSnapshot(s => { settings = { phone: Core.phone(s.data()?.phone) }; render(); }, () => {});
  db.collection('fin').onSnapshot(s => { fins = { ...Object.fromEntries(s.docs.map(x => [x.id, { ...x.data().v }])), ...Object.fromEntries([...fdirty].filter(i => fins[i]).map(i => [i, fins[i]])) }; finFresh(); }, () => {});
  db.collection('studies').onSnapshot(s => { studies = Object.fromEntries(s.docs.map(x => [x.id, x.data()])); render(); finFresh(); }, () => {});
}
const hot = window.claude?.hot; hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}

{
const $ = id => document.getElementById(id), doc = document.documentElement;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
let en = store.get('lang') === 'en';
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
let D = [], rows = [], studies = {}, settings = {}, db = null, owner = false, state = 'loading';
let cur = { ...GENERAL }, sel = null, dist = null, cmp = new Set(), editId = null, who = 'A'; // whose land is shown: the letter of the open tab; plots without one belong to A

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
  doc.lang = en ? 'en' : 'ar'; doc.dir = en ? 'ltr' : 'rtl'; texts.forEach(([e, a, b]) => e.textContent = en ? b : a);
  document.title = t('أكزان للاستثمار والتطوير العقاري', 'Akzan Real Estate Investment & Development'); $('lang').textContent = t('EN', 'ع'); $('lang').lang = t('en', 'ar'); $('lang').setAttribute('aria-label', t('Switch to English', 'التحويل إلى العربية'));
  $('world').setAttribute('aria-label', t('مبنى ثلاثي الأبعاد على أرض في الرياض', '3D building on a plot in Riyadh')); $('styleImg').alt = t('مبنى بطابع أكزان: واجهة من الحجر الأبيض مع ألواح خشبية ونوافذ بإطارات سوداء وبرجولات على السطح، بين أشجار النخيل', 'A building in the Akzan style: a white stone facade with wood slat panels, black-framed windows and roof pergolas, among palm trees'); $('map').setAttribute('aria-label', t('خريطة أحياء الرياض', 'Map of Riyadh districts')); $('dx').setAttribute('aria-label', t('إغلاق', 'Close')); $('types').setAttribute('aria-label', t('نوع المبنى', 'Building type'));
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
const fundPage = () => fullPage('fund.html', 'أراضي أكزان وصندوق التنمية');
const showPlot = p => p.id === 'land17' ? siyahFile()
  : show({ plot: p, type: bestType(p), area: num(p.area), coverage: num(p.coverage) || 60, floors: pfloors(p) });
// a chosen plot keeps its own size and floors; without one, each type starts at a size that suits it
const pickType = k => { const [f, area] = START[k]; show({ type: k, floors: cur.plot && maxF(k) > 1 ? pfloors(cur.plot) : f, ...(cur.plot ? {} : { area }) }, false); };
$('types').onclick = e => { const b = e.target.closest('button'); if (!b) return; const sel = b.dataset.g ? `[data-g="${b.dataset.g}"]` : `[data-k="${b.dataset.k}"]`; pickType(b.dataset.k || GROUPS[b.dataset.g][1][0]); $('types').querySelector(sel).focus({ preventScroll: true }); };
$('styleUses').onclick = e => { const b = e.target.closest('[data-k]'); if (b) { pickType(b.dataset.k); $('top').scrollIntoView(); } };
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
const ownPrice = p => { const v = num(studies[p.id]?.land); return v ? `${money(v)} · <bdi>${fmt(v / (num(p.area) || 1))}</bdi> ${t('ريال للمتر', 'SAR/m²')}` : ''; };
const price = p => p.status === 'sold' ? '' : num(p.price) ? money(num(p.price)) : STATUS[p.status] ? t('السعر عند الطلب', 'Price on request') : '';
const facts = p => [[t('الاستخدام', 'Use'), nm(USE, p.use)], num(p.street) && [t('عرض الشارع', 'Street width'), `<bdi>${fmt(num(p.street))}</bdi> ${t('م', 'm')}`], num(p.floors) && [t('الأدوار', 'Floors'), fmt1(num(p.floors))], num(p.coverage) && [t('نسبة البناء', 'Coverage'), `<bdi>${fmt(num(p.coverage))}%</bdi>`], num(p.far) && [t('عامل البناء', 'Floor area ratio'), `<bdi>${num(p.far)}</bdi>`], num(p.price) && p.status !== 'sold' && [t('سعر المتر', 'Per m²'), money(num(p.price) / num(p.area))], built(p) && [t('مساحة البناء الممكنة', 'Possible built area'), m2(built(p))]].filter(Boolean);
function render() {
  document.querySelectorAll('#fam button').forEach(b => b.setAttribute('aria-pressed', b.dataset.who === who)); $('afiles').hidden = who !== 'A';
  const mineAll = plots(), worth = mineAll.reduce((a, p) => a + num(studies[p.id]?.land), 0); $('plh').textContent = who === 'A' ? t('أراضينا في أحياء الرياض', 'Our plots across Riyadh') : t(`أراضي ${who} في أحياء الرياض`, `${who} plots across Riyadh`);
  $('whoSum').hidden = who === 'A' || !mineAll.length; $('whoSum').innerHTML = `${t('عدد الأراضي', 'Plots')} <b>${fmt(mineAll.length)}</b> · ${t('المساحة', 'Area')} <b>${m2(mineAll.reduce((a, p) => a + num(p.area), 0))}</b>${worth ? ` · ${t('القيمة', 'Value')} <b>${money(worth)}</b>` : ''}`;
  document.querySelectorAll('.own').forEach(e => e.hidden = !owner); $('sample').hidden = !(owner && state === 'ready' && !rows.length);
  const q = $('q').value.trim().toLowerCase(), u = $('fuse').value, s = $('sort').value, all = plots();
  let l = all.filter(p => (dist === null || di(p) === dist) && (u === 'all' || p.use === u) && (!q || [p.name, p.nameEn, p.da, D[di(p)]?.e, p.city, p.note].join(' ').toLowerCase().includes(q)));
  l = l.slice().sort((a, b) => s === 'big' ? num(b.area) - num(a.area) : s === 'low' ? (num(a.price) || 1e15) - (num(b.price) || 1e15) : num(b.at) - num(a.at));
  $('list').innerHTML = l.map(p => { const i = all.indexOf(p); return `<article class="plot" data-p="${i}"><div class="r1"><div><h3><button data-do="detail">${esc(pname(p))}</button></h3><p>${esc(pdist(p))}${badge(p)}</p></div><div class="big">${m2(num(p.area)).replace(/ (\S+)$/, ' <small>$1</small>')}</div></div>
    ${ownPrice(p) ? `<p class="oprice">${t('السعر', 'Price')} <b>${ownPrice(p)}</b></p>` : ''}<div class="facts">${price(p) && !ownPrice(p) ? `<b>${price(p)}</b>` : ''}${facts(p).slice(0, 3).map(f => `<span>${f[0]} <b>${f[1]}</b></span>`).join('')}</div>
    <div class="act"><button class="btn full sm" data-do="show">${t('شاهد المبنى عليها', 'See it built')}</button>${mallBtn(p, 'sm')}${planBtn(p, 'sm')}${p.status === 'sold' || !STATUS[p.status] ? '' : waBtn(ask(p), t('واتساب', 'WhatsApp'), 'sm')}${owner && !p.sample ? `<button class="btn sm" data-do="edit">${t('تعديل', 'Edit')}</button>` : ''}<label><input type="checkbox" data-do="cmp" ${cmp.has(p.id) ? 'checked' : ''}>${t('قارن', 'Compare')}</label></div></article>`; }).join('') ||
    (state === 'loading' ? `<p class="note" style="padding:24px 0">${t('جارٍ تحميل الأراضي…', 'Loading plots…')}</p>` : all.length ? `<p class="note" style="padding:24px 0">${t('لا توجد أرض تطابق اختيارك. جرّب حيًا آخر أو امسح البحث.', 'No plot matches. Try another district or clear the search.')}</p>`
      : `<div class="empty" style="margin-top:14px"><h3>${state === 'slow' ? t('تعذّر تحميل الأراضي الآن', 'The plots could not be loaded') : t('تُنشر الأراضي هنا قريبًا', 'Plots will be published here soon')}</h3><p>${state === 'slow' ? t('تحقق من الاتصال ثم افتح الصفحة من جديد.', 'Check your connection, then open the page again.') : t('جرّب أنواع المباني في أعلى الصفحة.', 'Meanwhile, try the building types at the top of the page.')}</p>${waBtn(t('السلام عليكم، أبحث عن أرض في الرياض.', 'Hello, I am looking for land in Riyadh.'), t('اسألنا على واتساب', 'Ask us on WhatsApp'))}</div>`);
  [...cmp].forEach(id => all.some(p => p.id === id) || cmp.delete(id)); $('cmpbar').hidden = cmp.size < 2; $('cmpgo').textContent = t(`قارن ${cmp.size === 2 ? 'الأرضين' : cmp.size + ' أراضٍ'}`, `Compare ${cmp.size} plots`);
  $('ways').innerHTML = [[t('اشترِ الأرض', 'Buy the plot'), t('اختر أرضًا من الخريطة، ونرسل لك بياناتها ونرتب زيارة الموقع.', 'Pick a plot on the map. We send you its details and arrange a site visit.'), t('السلام عليكم، أرغب في شراء أرض من أراضيكم.', 'Hello, I would like to buy one of your plots.')],
    [t('طوّرها معنا', 'Develop it with us'), t('الأرض منّا والمشروع نتفق عليه: نوع المبنى والحصص والجدول الزمني.', 'We bring the land. Together we agree the building, the shares and the timeline.'), t('السلام عليكم، أرغب في مناقشة شراكة لتطوير أرض.', 'Hello, I would like to discuss a partnership to develop a plot.')],
    [t('اقترح فكرة', 'Bring an idea'), t('لديك مشروع وتبحث عن موقع؟ أخبرنا بالمساحة والحي المناسبين.', 'Have a project and need a site? Tell us the size and district you need.'), t('السلام عليكم، لدي مشروع وأبحث عن أرض مناسبة.', 'Hello, I have a project and need a suitable plot.')]].map(w => `<div class="way"><h3>${w[0]}</h3><p>${w[1]}</p>${waBtn(w[2], t('راسلنا على واتساب', 'Message us on WhatsApp'))}</div>`).join('');
  const real = all.filter(p => !p.sample), byDist = new Map(); real.forEach(p => byDist.set(pdist(p), (byDist.get(pdist(p)) || 0) + 1)); // figures and footer come from real plots only
  $('stats').hidden = !real.length; $('nPlots').textContent = fmt(real.length); $('nArea').textContent = fmt(real.reduce((a, p) => a + num(p.area), 0)); $('nDist').textContent = fmt(byDist.size);
  $('fdist').innerHTML = [...byDist].sort((a, b) => b[1] - a[1]).map(([d, n]) => `${esc(d)} <bdi>(${fmt(n)})</bdi>`).join('<br>');
  $('ctaWa').innerHTML = waBtn(t('السلام عليكم، أرغب في التواصل مع أكزان.', 'Hello, I would like to contact Akzan.'), t('راسلنا على واتساب', 'Message us on WhatsApp'), 'full');
  $('fwa').innerHTML = settings.phone ? `${t('واتساب', 'WhatsApp')} <a href="${esc(wa(''))}" target="_blank" rel="noopener"><bdi dir="ltr">+${esc(settings.phone)}</bdi></a>` : '';
  marks(); studyPick(); allOpts();
}
// a tab opens one family member's plots: the map, list, figures and study all follow it
$('fam').onclick = e => { const b = e.target.closest('[data-who]'); if (!b) return; if (b.dataset.who !== who) { who = b.dataset.who; $('q').value = ''; $('fuse').value = 'all'; cmp.clear(); pickDist(null); } $('plots').scrollIntoView(); };
['q', 'fuse', 'sort'].forEach(i => $(i).addEventListener('input', render));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-do]'); if (!b) return; const k = b.dataset.do, a = b.closest('[data-p]'), p = a && plots()[a.dataset.p];
  if (k === 'settings') return setPhone(); if (!p) return;
  if (k === 'detail') detail(p); if (k === 'edit') plotForm(p); if (k === 'show') { if ($('dlg').open) $('dlg').close(); showPlot(p); } if (k === 'study') { $('dlg').close(); studyFor(p); $('study').scrollIntoView(); }
  if (k === 'tower') return towerPage();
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
$('siyahGo').onclick = () => siyahFile(); document.querySelectorAll('[data-fund]').forEach(b => b.onclick = fundPage); const byHash = () => { const m = SIYAH.exec(location.hash); if ($('d3').open) return; if (m) siyahFile(m[1]); else if (location.hash === '#fund') fundPage(); else if (location.hash === '#sahafa') towerPage(); }; addEventListener('hashchange', byHash); byHash();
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
const mallBtn = (p, cls = '') => STUDY[p.id] ? `<button class="btn ${cls}" data-do="${STUDY[p.id][0]}">${t(STUDY[p.id][1], STUDY[p.id][2])}</button>` : '';
function towerPage() { fullPage('sahafa.html', 'دراسة أرض الصحافة: برج مكاتب'); if (location.hash !== '#sahafa') history.replaceState(null, '', '#sahafa'); }
const planBtn = (p, cls = '') => p.id === 'land02' ? `<button class="btn ${cls}" data-do="plan">${t('الخطة ببساطة', 'The plan, simply')}</button>` : '';
function plan(p) {
  const s = studies[p.id] || {}, land = num(s.land), x = s.plan && land ? Core.partner(land, s.plan) : null, n = x && `<bdi>${fmt(x.first)}</bdi>`, box = (h, a, b) => `<div><h4>${h}</h4><p>${a}</p><b>${b}</b></div>`;
  open(t('الخطة ببساطة', 'The plan, simply'), `<div class="plan"><p>${t('تخيّل إنك تبغى تفتح محل عصير. عندك المحل، بس ما عندك فلوس للمكينة. يجيك صاحبك ويقول: أنا أشتري المكينة، ونتقاسم الربح.', 'Imagine you want to open a juice shop. You have the shop but no money for the machine. A friend says: I will buy the machine, and we share the profit.')}</p>
    <table><tbody>${[[t('المحل', 'The shop'), t('أرض أكزان في شمال المربع', 'Akzan’s plot in north Al Murabba') + (x ? t('، وثمنها ', ', worth ') + money(land) : '')], [t('صاحبك', 'The friend'), t('المستثمر', 'The investor')], [t('المكينة', 'The machine'), t('البناء', 'The building') + (x ? t('، ويدفع فيه ', ', for which he pays ') + money(x.put) : '')], [t('الزبون', 'The customer'), t('العائلة اللي تتملك الشقة', 'The family that owns the flat')]].map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</tbody></table>
    <h4>${t('وش يصير بالترتيب؟', 'What happens, in order')}</h4><ol>${[
      x ? t(`المستثمر يدفع ${money(x.put)}.`, `The investor pays ${money(x.put)}.`) : t('المستثمر يدفع تكلفة البناء.', 'The investor pays for the building.'),
      x ? t(`نبني فيها أول ${n} شقة.`, `We build the first ${n} flats with it.`) : t('نبني فيها النص الأول من الشقق.', 'We build the first half of the flats with it.'),
      t('الناس يتملكونها', 'Families take ownership of them') + (x ? t(`، فيدخل نحو ${money(x.income)}.`, `, which brings in about ${money(x.income)}.`) : t('، فيدخل المشروع فلوس.', ', which brings money in.')),
      t('من هذا الدخل يرجع للمستثمر اللي دفعه', 'From that income the investor gets back what he paid') + (x ? `: ${money(x.put)}.` : '.'),
      x ? t(`بالباقي نبني ${n} شقة ثانية، بدون كاش من أكزان.`, `The rest builds another ${n} flats, with no cash from Akzan.`) : t('بالباقي نبني النص الثاني، بدون كاش من أكزان.', 'The rest builds the second half, with no cash from Akzan.'),
      t('الناس يتملكونها، فتاخذ أكزان ثمن أرضها، والربح ينقسم نص بنص.', 'Families take ownership of those too. Akzan takes the price of its land, and the profit is split in half.')].map(l => `<li>${l}</li>`).join('')}</ol>
    ${x ? `<h4>${t(`وفي الآخر، لو الشقة بـ ${money(num(s.plan.flat))}`, `In the end, at ${money(num(s.plan.flat))} a flat`)}</h4><div class="pair">${box(t('المستثمر', 'The investor'), t(`دفع ${money(x.put)}، ورجع له ${money(x.back)}`, `Paid ${money(x.put)}, got back ${money(x.back)}`), t(`ربحه ${money(x.share)}`, `Profit ${money(x.share)}`))}${box(t('أكزان', 'Akzan'), t(`دخلت بأرض ثمنها ${money(land)}، وطلعت بـ ${money(x.own)}`, `Brought land worth ${money(land)}, came out with ${money(x.own)}`), t(`ربحها ${money(x.share)}`, `Profit ${money(x.share)}`))}</div>` : ''}
    <h4>${t('ووين صندوق التنمية؟', 'And the housing fund?')}</h4><p>${t('يساعد العائلة تدفع ثمن الشقة. ما يعطي أكزان ولا المستثمر شي.', 'It helps the family pay for the flat. It gives nothing to Akzan or the investor.')}</p>
    <h4>${t('ومتى يروح الربح؟', 'When does the profit go?')}</h4><p>${x ? t(`لو الشقة نزلت تحت ${money(Math.round(x.even / 1e3) * 1e3)}، أو البناء طلع أغلى من 2,000 ريال للمتر بكثير. وقتها أرض أكزان تتأثر قبل فلوس المستثمر.`, `If a flat falls below ${money(Math.round(x.even / 1e3) * 1e3)}, or building costs far more than SAR 2,000 per m². Akzan’s land is hit before the investor’s money.`) : t('لو نزلت أسعار الشقق أو غلى البناء كثير. عشان كذا نبني على دفعتين.', 'If flat prices fall or building gets much dearer. That is why we build in two halves.')}</p>
    <p class="note">${x ? t('الأرقام تطلع لك أنت بس. الزوار يشوفون نفس الشرح بدون أرقام. وهي تقدير أولي، مو تقييم معتمد.', 'Only you see the figures. Visitors see the same story without them. They are early estimates, not a certified valuation.') : t('هذا شرح للفكرة فقط، وليس دعوة للاستثمار ولا وعدًا بربح.', 'This only explains the idea. It is not an invitation to invest or a promise of profit.')}</p></div>`);
}
function detail(p) {
  if (!p) return; const c = where(p), exact = num(p.lat) && num(p.lng), pr = studies[p.id] || {}; // shown to everyone, by the owner's choice
  const mine = [pr.deed && [t('رقم الصك', 'Deed number'), `<bdi>${esc(pr.deed)}</bdi>`], pr.grade && [t('التصنيف', 'Grade'), esc(pr.grade)], pr.place && [t('الموقع في الكشف', 'Location in the list'), esc(pr.place)], pr.permit && [t('رخصة البناء', 'Building permit'), esc(pr.permit)], pr.grace && [t('طلب المهلة', 'Grace request'), esc(pr.grace)], pr.scheme && [t('رقم المخطط', 'Plan number'), esc(pr.scheme)], pr.deal && [t('رقم المعاملة', 'Transaction number'), `<bdi>${esc(pr.deal)}</bdi>`], num(pr.land) && [t('السعر', 'Price'), `${money(num(pr.land))} · <bdi>${fmt(num(pr.land) / (num(p.area) || 1))}</bdi> ${t('ريال للمتر', 'SAR/m²')}`], ...(p.sample || p.id === 'land17' || !num(p.far) ? [] : (o => [[t('أفضل خيار بهذه الأرقام', 'Best option on these numbers'), nm(OPT, o.best) + (o.best === 'sell' ? '' : ` · IRR ${pct(o.list.find(x => x.key === o.best).irr)}`)], [t('متى يطلع الربح', 'When it pays'), whenLines(o).join('<br>')]])(plotOpts(p)))].filter(Boolean);
  const sv = (p.surveys || []).map((v, i) => `<button class="btn" data-do="survey" data-s="${i}">${t('التقرير المساحي', 'Survey report')}${v.label ? ` ${esc(v.label)}` : ''}</button>`).join('');
  const file = p.id !== 'land17' ? '' : `<h4 class="pfh">${t('ملف الأرض ومرفقاتها', 'Plot file and attachments')}</h4><div class="act"><button class="btn full" data-do="file">${t('الأرض ومحيطها ثلاثي الأبعاد', 'The plot and its surroundings in 3D')}</button><button class="btn" data-do="file" data-k="redf">${t('أفضل استخدام مع صندوق التنمية', 'Best use with the housing fund')}</button><button class="btn" data-do="file" data-k="farm">${t('أكاديمية الخيل وأسعارها', 'Horse academy and prices')}</button><button class="btn" data-do="file" data-k="comp">${t('مقترح الكمباوند ودراسته', 'Compound proposal and study')}</button><button class="btn" data-do="uses">${t('شقق أو فلل أو سكن عمال', 'Flats, villas or worker housing')}</button>${sv}</div>`;
  open(pname(p), `<div data-p="${plots().indexOf(p)}"><p style="font-size:18px">${esc(pdist(p))}${badge(p)}</p>${CTX[p.id] ? `<div class="ctx"><b>${t('ماذا حولها', 'Around it')}</b><p>${CTX[p.id][0]}</p><b>${t('ماذا نقترح', 'What we suggest')}</b><p>${CTX[p.id][1]}</p></div>` : ''}${file}
    <table style="margin:14px 0"><tbody><tr><th>${t('المساحة', 'Area')}</th><td>${m2(num(p.area))}</td></tr>${price(p) ? `<tr><th>${t('السعر', 'Price')}</th><td>${price(p)}</td></tr>` : ''}${facts(p).map(f => `<tr><th>${f[0]}</th><td>${f[1]}</td></tr>`).join('')}${p.license ? `<tr><th>${t('رقم ترخيص الإعلان العقاري', 'Advertising licence number')}</th><td><bdi>${esc(p.license)}</bdi></td></tr>` : ''}</tbody></table>
    ${p.note ? `<p style="white-space:pre-line;margin-bottom:16px">${esc(p.note)}</p>` : ''}${mine.length ? `<div class="sample"><b>${t('بيانات الأرض', 'Plot records')}</b><table><tbody>${mine.map(f => `<tr><th>${f[0]}</th><td>${f[1]}</td></tr>`).join('')}</tbody></table></div>` : ''}${owner && !p.sample && !p.license ? `<p class="sample">${t('أضف رقم ترخيص الإعلان من الهيئة العامة للعقار قبل نشر هذه الأرض.', 'Add the REGA advertising licence number before you publish this plot.')}</p>` : ''}
    <div class="act">${file ? '' : `<button class="btn full" data-do="show">${t('شاهد المبنى عليها', 'See it built')}</button>${mallBtn(p)}${PDFS[p.id] ? `<a class="btn" href="${PDFS[p.id]}" download>${t('تنزيل الدراسة PDF', 'Download the study (PDF)')}</a>` : ''}${planBtn(p)}${sv}`}${p.status === 'sold' || !STATUS[p.status] ? '' : waBtn(ask(p), t('اسأل على واتساب', 'Ask on WhatsApp'))}${c ? `<a class="btn" href="https://www.google.com/maps?q=${c[0]},${c[1]}" target="_blank" rel="noopener">${exact ? t('الموقع على الخريطة', 'Open in Maps') : t('الحي على الخريطة', 'District in Maps')}</a>` : ''}${owner ? `<button class="btn" data-do="study">${t('ادرسها', 'Study it')}</button>` : ''}</div></div>`);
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
    ${f('price', t('السعر الكامل بالريال', 'Full price in SAR'), land || p.price || '', 'type="number" inputmode="numeric" min="0"', t('إن أخفيته يبقى لك وحدك في الدراسة.', 'If hidden, only you see it, in the study.'))}<label class="chk"><input type="checkbox" id="f-pub" ${num(p.price) ? 'checked' : ''}>${t('أظهر السعر للزوار', 'Show the price to visitors')}</label>
    <label class="f w">${t('وصف قصير (اختياري)', 'Short description (optional)')}<textarea id="f-note" rows="3" maxlength="900">${esc(p.note || '')}</textarea></label>
    <p class="err w" id="ferr" role="alert"></p><div class="act w"><button class="btn full" id="fsave">${t('احفظ الأرض', 'Save plot')}</button>${p.id ? `<button type="button" class="btn" id="fdel">${t('احذف', 'Delete')}</button>` : ''}</div></form>`);
  editId = p.id || null; const v = i => $('f-' + i).value.trim();
  if (draft) Object.entries(draft).forEach(([k, x]) => { const i = $(k); if (i) i.type === 'checkbox' ? i.checked = x : i.value = x; });
  $('f-loc').oninput = () => { const l = Core.parseLoc(v('loc')); if (l) $('f-da').value = D[Core.district(l, D)]?.a || ''; $('ferr').textContent = v('loc') && !l ? t('لم نتعرف على الموقع. الرابط المختصر لا يكفي: افتحه وانسخ الإحداثيات.', 'Location not recognised. A short link is not enough: open it and copy the coordinates.') : ''; };
  $('pf').onsubmit = async e => {
    e.preventDefault(); const l = Core.parseLoc(v('loc')), bad = m => { $('ferr').textContent = m; $('ferr').scrollIntoView({ block: 'nearest' }); };
    if (!v('name')) return bad(t('اكتب اسم الأرض.', 'Enter a name.')); if (!(num(v('area')) > 0)) return bad(t('اكتب المساحة.', 'Enter the area.')); if (v('loc') && !l) return bad(t('الموقع غير مفهوم. الصق الإحداثيات مثل 24.7743, 46.6385', 'Location not understood. Paste coordinates such as 24.7743, 46.6385'));
    if (num(v('coverage')) > 100) return bad(t('نسبة البناء لا تزيد على 100٪.', 'Coverage cannot be over 100%.')); if (!db) return bad(t('الحفظ غير متاح الآن. أبقِ النافذة مفتوحة وحاول بعد قليل.', 'Saving is unavailable now. Keep this open and try again shortly.'));
    const cost = num(v('price')), pub = $('f-pub').checked, id = p.id || 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), o = { who: p.who || who, ...(p.surveys && { surveys: p.surveys }), at: num(p.at) || Date.now(), name: v('name'), nameEn: v('nameEn'), da: v('da'), city: v('city'), area: num(v('area')), street: num(v('street')), use: v('use'), status: v('status'), floors: Math.round(num(v('floors')) * 100) / 100, coverage: num(v('coverage')), far: num(v('far')), type: v('type'), license: v('license'), note: v('note'), price: pub ? cost : 0 };
    if (l) [o.lat, o.lng] = l; $('fsave').disabled = true;
    // the private price is saved first, so a hidden price never waits in the public record
    try { if (cost || studies[id]) await db.doc('studies/' + id).set({ ...studies[id], land: cost }); await db.doc('plots/' + id).set(o); $('dlg').close(); toast(t('حُفظت الأرض.', 'Plot saved.')); }
    catch (x) { $('fsave').disabled = false; bad(t('لم تُحفظ الأرض. حاول مرة أخرى.', 'The plot was not saved. Try again.')); console.error(x); }
  };
  if (p.id) $('fdel').onclick = async e => {
    const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = t('تأكيد الحذف النهائي', 'Confirm: delete for good'); return; } b.disabled = true;
    try { await db.doc('plots/' + p.id).delete(); if (studies[p.id]) await db.doc('studies/' + p.id).delete(); if (cur.plot?.id === p.id) show({ ...GENERAL, plot: null }, false); $('dlg').close(); toast(t('حُذفت الأرض.', 'Plot deleted.')); } catch (x) { b.disabled = false; $('ferr').textContent = t('لم تُحذف. حاول مرة أخرى.', 'Not deleted. Try again.'); }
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
let S = { area: 2000, coverage: 60, far: 0, floors: 8, land: 8e6, ...Core.DEFAULTS }, sid = '', saveT;
function studyForm() {
  const f = ([k, a, e]) => `<label class="f">${t(a, e)}<input type="number" inputmode="decimal" min="0" step="any" id="s-${k}" value="${S[k]}"></label>`;
  $('sbase').innerHTML = `<label class="f w">${t('الأرض', 'Plot')}<select id="s-plot"></select></label>` + BASE.map(f).join(''); $('sass').innerHTML = ASS.map(g => `<h4>${t(...g[0])}</h4><div class="grid2">${g[1].map(f).join('')}</div>`).join('');
  $('s-plot').onchange = e => { const p = plots().find(x => x.id === e.target.value); p ? studyFor(p) : (sid = '', studyRun()); }; studyPick(); studyRun();
}
function studyPick() { const s = $('s-plot'); if (!s) return; s.innerHTML = `<option value="">${t('أرقام تجريبية', 'Trial numbers')}</option>` + plots().map(p => `<option value="${esc(p.id)}">${esc(pname(p))}</option>`).join(''); if (![...s.options].some(o => o.value === sid)) sid = ''; s.value = sid; }
function fill() { Object.keys(S).forEach(k => $('s-' + k) && ($('s-' + k).value = S[k])); studyPick(); studyRun(); }
function studyFor(p) { const o = studies[p.id] || {}; sid = p.id; S = { ...asmp(p), area: num(p.area), coverage: num(p.coverage) || 60, far: num(p.far), floors: pfloors(p), land: landOf(p), otype: otype(p), built: p.use === 'res' }; fill(); }
/* the four things to do with a plot: sell it as it is, sell it with a licence, build and sell, build and rent */
const OPT = { sell: ['بيع الأرض كما هي', 'Sell the land as it is'], permit: ['بيعها بعد استخراج الرخصة', 'Sell it after getting the licence'], build: ['بناؤها ثم بيع الوحدات', 'Build, then sell the units'], rent: ['بناؤها ثم تأجيرها', 'Build, then rent it out'] };
const pct = x => x === null || x === undefined ? '—' : `<bdi dir="ltr">${(x * 100).toFixed(1)}%</bdi>`;
const otype = p => bestType(p) === 'villas' ? 'villas' : 'apts';
const landOf = p => num(studies[p.id]?.land) || num(p.price) || num(p.area) * (Core.PRICE[p.da] || 0); // no price entered: the district average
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
const openOpt = e => { const tr = e.target.closest('tr[data-id]'), p = tr && plots().find(x => x.id === tr.dataset.id); if (p && (e.type === 'click' || e.key === 'Enter')) { studyFor(p); $('study').scrollIntoView(); } };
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

/* ---------- start ---------- */
function start(d) {
  if (d?.S) { S = { ...S, ...d.S }; sid = d.sid || ''; } setLang(); setTimeout(start3D, 30);
  fetch('districts.json').then(r => r.json()).then(j => { D = j; drawMap(); render(); if (d?.form) plotForm(rows.find(p => p.id === d.id) || (d.id ? { id: d.id } : {}), d.form); }).catch(() => $('where').textContent = t('تعذّر تحميل الخريطة.', 'The map could not be loaded.'));
  window.claude?.hot?.snapshot?.(() => ({ S, sid, id: editId, form: $('pf') ? Object.fromEntries([...$('pf').elements].filter(e => e.id.startsWith('f-')).map(e => [e.id, e.type === 'checkbox' ? e.checked : e.value])) : null }));
  data();
}
async function data() {
  const late = setTimeout(() => { if (state === 'loading') { state = 'slow'; render(); } }, 10000), use = n => window.claude?.use ? window.claude.use(n).catch(() => null) : null;
  const [u, b] = await Promise.all([use('user'), use('db')]); owner = !!(await u?.canEdit()); db = b;
  if (!db) { // signed-out visitors cannot read the database: they get the last published copy
    clearTimeout(late); const c = await fetch('published.json').then(r => r.json()).catch(() => ({})); rows = c.plots || []; settings = { phone: Core.phone(c.phone) }; state = 'none'; return render(); }
  const fail = e => { clearTimeout(late); console.error(e); if (state === 'loading') state = 'slow'; render(); };
  db.collection('plots').onSnapshot(s => { rows = s.docs.map(x => ({ ...x.data(), id: x.id })); if (rows.length || !s.metadata.fromCache) { clearTimeout(late); state = 'ready'; } render(); }, fail);
  db.doc('site/settings').onSnapshot(s => { settings = { phone: Core.phone(s.data()?.phone) }; render(); }, () => {});
  db.collection('studies').onSnapshot(s => { studies = Object.fromEntries(s.docs.map(x => [x.id, x.data()])); render(); }, () => {});
}
const hot = window.claude?.hot; hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}

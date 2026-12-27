// The stable's price list as an Excel file: one row a piece, quantity x price as live formulas.
// It is written from Stable.prices(), the list the page shows. blank = true is the contractor's copy: same rows, our prices left out.
// The columns are laid out from the right (number and name last), not with Excel's right-to-left switch, because phone previews ignore that switch.
const Sheet = (() => {
  const C = { navy: 'FF0B1836', gold: 'FFE2D3B0', sand: 'FFF3EDE0', line: 'FFD8CDB8', fill: 'FFFFFF99', blue: 'FF0000FF', mut: 'FF5F6472', white: 'FFFFFFFF' }, NUM = '#,##0;(#,##0);-';

  function build(X, R, SRC, blank) {
    const wb = new X.Workbook(); wb.calcProperties.fullCalcOnLoad = true; wb.views = [{ x: 0, y: 0, width: 28000, height: 17000, firstSheet: 0, activeTab: 0, visibility: 'visible' }];
    // no row grouping here: with fit-to-page the library writes its settings in an order Excel rejects, and the sheet opens empty
    const HR = blank ? 4 : 3, page = { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: .4, right: .4, top: .5, bottom: .5, header: .2, footer: .2 } };
    const ws = wb.addWorksheet(blank ? 'جدول الكميات' : 'الأسعار', { views: [{ state: 'frozen', ySplit: HR }], pageSetup: { ...page, printTitlesRow: `${HR}:${HR}` }, headerFooter: { oddFooter: '&C&P / &N' } });
    const cols = [...(blank ? [] : [['base', 'أساس السعر', 10]]), ['sum', 'المجموع', 14], ['price', blank ? 'سعر المقاول' : 'السعر', 12], ['unit', 'الوحدة', 8], ['qty', 'الكمية', 9], ['item', 'البند', 36], ['no', 'م', 7]]; // left to right
    ws.columns = cols.map(([key, , width]) => ({ key, width }));
    const L = Object.fromEntries(cols.map(([k], i) => [k, String.fromCharCode(65 + i)])), font = o => ({ name: 'Arial', size: 11, ...o }), solid = argb => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
    const set = (ref, value, o = {}) => { const c = ws.getCell(ref); c.value = value; c.font = font(o.font); c.alignment = { vertical: 'middle', wrapText: true, readingOrder: 'rtl', horizontal: o.h || 'right' }; if (o.fill) c.fill = solid(o.fill); if (o.fmt) c.numFmt = o.fmt; return c; };
    const span = (a, b, r, value, o) => { ws.mergeCells(`${a}${r}:${b}${r}`); return set(a + r, value, o); }; // a is the left end
    const row = (r, f) => cols.forEach((_, i) => f(ws.getCell(r, i + 1))), under = r => row(r, c => { c.border = { bottom: { style: 'thin', color: { argb: C.line } } }; });
    const sum = (r, f, result) => set(L.sum + r, { formula: f, result: blank ? 0 : result }, { h: 'center', fmt: NUM });
    // where someone types: numbers only
    const input = (ref, value, o) => { const c = set(ref, value, { h: 'center', fmt: NUM, ...o }); c.dataValidation = { type: 'decimal', operator: 'greaterThanOrEqual', formulae: [0], allowBlank: true, showErrorMessage: true, errorTitle: 'رقم فقط', error: 'اكتب الرقم بدون كلمة ريال.' }; return c; };

    span('A', L.no, 1, blank ? 'أكاديمية الخيل على أرض صياح، الرياض: جدول كميات للتسعير' : 'أكاديمية الخيل على أرض صياح، الرياض: سعر كل قطعة بالريال', { font: { size: 14, bold: true, color: { argb: C.white } }, fill: C.navy }); ws.getRow(1).height = 28;
    span('A', L.no, 2, blank ? 'اكتب سعرك في الخانات الصفراء، والمجموع ينحسب لحاله. مثال: إذا سعر المتر 160 اكتب 160. اترك البند اللي ما تنفذه فاضي. الكميات مبدئية من مخطط أولي، وتتأكد بالرفع في الموقع.' : 'غيّر أي رقم أزرق (الكمية أو السعر) والمجاميع تنحسب لحالها. مثال: إذا سعر المتر 160 اكتب 160. الكميات مبدئية من مخطط أولي.', { font: { size: 10, color: { argb: C.mut } }, fill: C.sand }); ws.getRow(2).height = blank ? 44 : 32;
    if (blank) { span(L.item, L.no, 3, 'اسم المقاول والجوال وتاريخ العرض:', { font: { bold: true } }); span('A', L.qty, 3, null, { fill: C.fill }); ws.getRow(3).height = 24; }
    cols.forEach(([k, t]) => set(L[k] + HR, t, { h: k === 'item' ? 'right' : 'center', font: { bold: true, color: { argb: C.white } }, fill: C.navy })); ws.getRow(HR).height = 24;

    let r = HR + 1, no = 0; const groupRows = [], first = r;
    for (const [g, parts] of R.groups) {
      const gr = r++, partRows = []; groupRows.push(gr); span(L.unit, L.no, gr, g);
      for (const p of parts) {
        const pr = r++, name = `${p.name}: ${p.what}`; partRows.push(pr); no++; set(L.no + pr, String(no), { h: 'center' }); span(L.unit, L.item, pr, name);
        p.lines.forEach(([k, q, u, c, s], i) => {
          set(L.no + r, `${no}-${i + 1}`, { h: 'center', font: { size: 10, color: { argb: C.mut } } }); set(L.item + r, k); input(L.qty + r, q, { font: { color: { argb: C.blue } } }); set(L.unit + r, u, { h: 'center' });
          input(L.price + r, blank ? null : c, blank ? { fill: C.fill } : { font: { color: { argb: C.blue } } }); sum(r, `${L.qty}${r}*${L.price}${r}`, q * c);
          if (!blank) set(L.base + r, s === 'own' ? 'معدّل' : s ? 'منشور' : 'تقدير', { h: 'center', font: { size: 10, color: { argb: C.mut } } });
          under(r++);
        });
        sum(pr, `SUM(${L.sum}${pr + 1}:${L.sum}${r - 1})`, p.total); row(pr, c => { c.font = font({ bold: true }); c.fill = solid(C.sand); }); ws.getRow(pr).height = name.length > 50 ? 32 : 20;
      }
      sum(gr, partRows.map(x => L.sum + x).join('+'), parts.reduce((s, p) => s + p.total, 0)); row(gr, c => { c.font = font({ bold: true, size: 13 }); c.fill = solid(C.gold); }); ws.getRow(gr).height = 24;
    }
    const end = r - 1; r++;
    // totals; the percentages are cells of their own so they can be changed
    const total = (label, pct, f, result, strong) => { span(L.unit, L.no, r, label); if (pct !== null) set(L.price + r, pct, { h: 'center', fmt: '0%', font: { color: { argb: C.blue } } }); sum(r, f(r), result); if (strong) row(r, c => { c.fill = solid(C.navy); c.font = font({ bold: true, size: 12, color: { argb: C.white } }); }); else under(r); ws.getRow(r).height = label.length > 48 ? 32 : 24; return L.sum + r++; };
    const base = total('مجموع البنود', null, () => groupRows.map(x => L.sum + x).join('+'), R.build), part = q => `ROUND(${base}*${L.price}${q},0)`;
    if (blank) {
      const vat = total('ضريبة القيمة المضافة (إذا أسعارك شاملة الضريبة اكتب 0%)', .15, part, 0); total('إجمالي العرض مع الضريبة', null, () => `${base}+${vat}`, 0, true);
      span(L.unit, L.no, r, 'عدد البنود اللي ما كتبت لها سعر'); set(L.sum + r, { formula: `COUNT(${L.qty}${first}:${L.qty}${end})-COUNT(${L.price}${first}:${L.price}${end})`, result: R.groups.flatMap(x => x[1]).reduce((s, p) => s + p.lines.length, 0) }, { h: 'center', fmt: '0' }); ws.getRow(r).height = 24; under(r); r += 2;
      span('A', L.no, r, 'ملاحظات المقاول:', { font: { bold: true } }); r++; span('A', L.no, r, null, { fill: C.fill }); ws.getRow(r).height = 80; ws.getCell('A' + r).alignment = { vertical: 'top', horizontal: 'right', wrapText: true, readingOrder: 'rtl' };
    } else { const d = total('التصميم والإشراف والرخص', R.pd / 100, part, R.design), e = total('احتياطي', R.ps / 100, part, R.spare); total('الإجمالي بدون سعر الأرض وشراء الخيول', null, () => `${base}+${d}+${e}`, R.total, true); }
    r += 2; span('A', L.no, r, 'لإضافة بند: أدرج سطر بين بندين من نفس القسم، وانسخ عليه السطر اللي فوقه، ثم غيّر الاسم والكمية والسعر.', { font: { size: 10, color: { argb: C.mut } } }); ws.getRow(r).height = 32;

    if (!blank) { const s = wb.addWorksheet('المصادر', { pageSetup: page }); s.columns = [{ width: 48 }, { width: 62 }]; const add = (text, url, f) => { const x = s.addRow([url, text]); x.eachCell(c => { c.font = font(f); c.alignment = { wrapText: true, vertical: 'top', readingOrder: 'rtl', horizontal: 'right' }; }); return x; };
      add('السعر المنشور', 'الرابط', { bold: true, color: { argb: C.white } }).eachCell(c => { c.fill = solid(C.navy); }); for (const [t, u] of Object.values(SRC)) { const x = add(t, { text: u, hyperlink: u }); x.getCell(1).font = font({ size: 9, color: { argb: C.blue }, underline: true }); x.getCell(1).alignment = { wrapText: true, vertical: 'top', horizontal: 'left', readingOrder: 'ltr' }; }
      s.addRow([]); for (const t of ['«منشور» يعني السعر من مصدر منشور أو قريب من مداه. «معدّل» يعني سعر حدّدته الشركة. «تقدير» يعني تقدير أولي يتأكد بعرض سعر من المقاول.', 'أسعار الووكر وواجهات البوكسات ورمل الميادين من شركات أمريكية وبريطانية، محولة للريال.', 'الكميات محسوبة من مقاسات الرسم المبدئي على حدود التقرير المساحي، مو من مخطط معتمد.']) add(t); }
    return wb;
  }

  // the same list as text, for a visitor whose view cannot save files: it pastes into Excel or Google Sheets as a table
  const tsv = (R, blank) => [['القسم', 'البند', 'الكمية', 'الوحدة', 'السعر', 'المجموع'], ...R.groups.flatMap(g => g[1]).flatMap(p => p.lines.map(([k, q, u, c]) => [p.name, k, q, u, ...(blank ? ['', ''] : [c, q * c])])),
    ...(blank ? [] : [['', 'مجموع البنود', '', '', '', R.build], ['', `التصميم والإشراف والرخص ${R.pd}%`, '', '', '', R.design], ['', `احتياطي ${R.ps}%`, '', '', '', R.spare], ['', 'الإجمالي بدون سعر الأرض وشراء الخيول', '', '', '', R.total]])].map(r => r.join('\t')).join('\n');

  // inside the company site this page sits in a frame, and only the page around it can save files
  let host = globalThis; try { if (parent.claude?.use) host = parent; } catch { /* another site around us */ }
  // the two buttons in the panel. The Excel writer is fetched when the panel is first shown, so that a press only has to write the file.
  const LIB = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js'; let lib;
  const load = () => lib ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIB; s.onload = () => ok(self.ExcelJS); s.onerror = () => { lib = null; s.remove(); no({ code: 'library' }); }; document.head.append(s); });
  const WHY = { declined: 'ما انحفظ الملف. اضغط الزر مرة ثانية إذا تبغاه.', rate_limited: 'انتظر ثواني، ثم اضغط مرة ثانية.', host_unavailable: 'التطبيق هذا ما يحفظ ملفات. افتح الصفحة من المتصفح أو الكمبيوتر وحمّل من هناك.', library: 'ما اكتمل التجهيز. تأكد من الإنترنت واضغط مرة ثانية.' };
  function wire(el, R, SRC) {
    const box = el.querySelector('.dl'), say = box.querySelector('[role=status]'), api = Promise.resolve(host.claude?.use?.('downloads')).catch(() => null), btns = box.querySelectorAll('button'); let copy = false;
    const off = () => { copy = true; btns[0].textContent = 'انسخ كل الأسعار'; btns[1].textContent = 'انسخ نسخة المقاول بدون أسعارنا'; say.textContent = 'اضغط «انسخ»، ثم الصق في Excel أو Google Sheets.'; };
    load().catch(() => {}); api.then(d => d || off());
    btns.forEach(b => { b.onclick = async () => {
      const blank = b.dataset.blank === '1';
      if (copy) return navigator.clipboard.writeText(tsv(R, blank)).then(() => { say.textContent = 'انتسخ الجدول. الصقه في Excel أو Google Sheets.'; }, () => { say.textContent = 'المتصفح منع النسخ. افتح الموقع من متصفح ثاني وجرّب.'; });
      b.disabled = true; say.textContent = 'أجهّز الملف…';
      try { const X = await load(), data = new host.Blob([await build(X, R, SRC, blank).xlsx.writeBuffer()]), d = await api; if (!d) return off(); await d.save({ filename: blank ? 'جدول كميات اكاديمية الخيل للمقاول.xlsx' : 'اسعار اكاديمية الخيل.xlsx', data }); say.textContent = 'تم. الملف في التنزيلات عندك.'; }
      catch (e) { say.textContent = WHY[e?.code] || 'ما قدرت أحفظ الملف من هنا. جرّب من المتصفح على الكمبيوتر.'; } finally { b.disabled = false; }
    }; });
  }
  return { build, wire, tsv, host };
})();
if (typeof module !== 'undefined') module.exports = Sheet;

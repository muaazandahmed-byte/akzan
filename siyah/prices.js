// The owner changes the stable's prices on the page itself, and everyone who opens it sees them.
// They are kept in the company site's database as prices/stable: only what differs from our first estimate. A visitor who is not signed in cannot
// read the database and gets prices.json, the copy from the last publish.
const Prices = (() => {
  const host = Sheet.host, SITE = 'https://muaazandahmed-byte.github.io/akzan/#siyah-farm', KEY = 'academy-prices-draft';
  // a typed price: Arabic or Latin digits, with or without thousands marks; null when it is not a number
  const number = t => { const s = String(t).replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[\u06f0-\u06f9]/g, d => d.charCodeAt(0) - 0x6f0).replace(/\u066b/g, '.').replace(/[\s,\u066c\u060c\u200e\u200f]/g, ''); return /^\d+(\.\d+)?$/.test(s) ? +s : null; };
  const store = { get: () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, set: v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch { /* private window: the draft lives in the page only */ } } };

  function start(el, L, open, SRC) {
    let E = {}, db = null, can = false, off = null, note = '';
    const view = () => {
      const R = Stable.panel(el, L, open, E, false), bar = el.querySelector('.ed'); Sheet.wire(el, R, SRC);
      if (can) { bar.innerHTML = '<button type="button">غيّر الأسعار</button><p role="status"></p>'; bar.firstChild.onclick = edit; bar.lastChild.textContent = note || (store.get()?.at === (E.at || 0) ? 'عندك تعديلات ما انحفظت. اضغط الزر وكمّلها.' : 'الزر يظهر لك أنت فقط.'); }
      else if (host === self && parent !== self) bar.innerHTML = `<p>هذه أسعار التقدير الأول. <a href="${SITE}" target="_blank" rel="noopener">غيّر الأسعار من موقع لؤلؤة العمران</a></p>`;
    };
    function edit() {
      const old = store.get(), draft = old?.at === (E.at || 0) ? old.typed : {}, R = Stable.panel(el, L, open, E, true), bar = el.querySelector('.ed'), at = E.at || 0; note = '';
      bar.classList.add('on'); bar.innerHTML = '<b>المجموع: <bdi data-v="t:total"></bdi> ريال</b><button type="button">حفظ</button><button type="button">إلغاء</button><button type="button">الأسعار الأولى</button><p role="status">افتح أي قسم وغيّر سعر القطعة. الكميات من الرسم.</p>';
      const [save, cancel, first] = bar.querySelectorAll('button'), say = bar.querySelector('p'), inputs = [...el.querySelectorAll('input[data-k]')], start = Object.fromEntries(inputs.map(i => [i.dataset.k, i.value]));
      const lines = R.groups.flatMap(g => g[1]).flatMap(p => p.lines.map((l, i) => ({ key: `${p.id}:${i}`, p: p.id, k: l[0], first: l[5] })));
      const max = k => k === 'design' || k === 'spare' ? 100 : 1e9, read = i => { const v = number(i.value); return v !== null && v <= max(i.dataset.k) ? v : null; };
      const typed = () => { const V = Object.fromEntries(inputs.map(i => [i.dataset.k, read(i)])); return { lines: [...(E.lines || []).filter(x => x && !lines.some(l => l.p === x.p && l.k === x.k)), /* prices of pieces no longer drawn stay on file */ ...lines.filter(l => V[l.key] !== null && V[l.key] !== l.first).map(({ key, p, k }) => ({ p, k, c: V[key] }))], design: V.design ?? 6, spare: V.spare ?? 10 }; };
      const fresh = () => { const F = Stable.figures(Stable.prices(L, typed())); el.querySelectorAll('[data-v]').forEach(x => { x.textContent = F[x.dataset.v]; }); for (const i of inputs) { const bad = read(i) === null; i.setAttribute('aria-invalid', bad); i.classList.toggle('ch', !bad && i.value !== start[i.dataset.k]); } };
      const keep = () => { const t = Object.fromEntries(inputs.filter(i => i.value !== start[i.dataset.k]).map(i => [i.dataset.k, i.value])); store.set(Object.keys(t).length ? { at, typed: t } : null); };
      for (const i of inputs) { if (i.dataset.k in draft) i.value = draft[i.dataset.k]; i.oninput = () => { fresh(); keep(); }; i.onfocus = () => i.select(); i.onkeydown = e => { if (e.key === 'Enter') { const d = i.closest('details'), row = d ? [...d.querySelectorAll('input')] : [i], n = row[row.indexOf(i) + 1]; n ? n.focus() : i.blur(); } }; }
      if (Object.keys(draft).length) say.textContent = 'رجّعنا التعديلات اللي ما انحفظت. راجعها واضغط حفظ.';
      cancel.onclick = () => { store.set(null); view(); };
      first.onclick = () => { for (const l of lines) inputs.find(i => i.dataset.k === l.key).value = l.first; for (const [k, v] of [['design', 6], ['spare', 10]]) inputs.find(i => i.dataset.k === k).value = v; fresh(); keep(); say.textContent = 'رجعت كل الأسعار للتقدير الأول. اضغط حفظ لتثبيتها، أو إلغاء.'; };
      save.onclick = async () => {
        const bad = inputs.find(i => read(i) === null); if (bad) { const d = bad.closest('details'); if (d) d.open = true; bad.focus(); say.textContent = max(bad.dataset.k) === 100 ? 'اكتب النسبة رقم من 0 إلى 100.' : 'هذه الخانة تحتاج رقم. إذا ما تبغى البند اكتب 0.'; return; }
        const next = { ...typed(), at: Date.now() }; save.disabled = cancel.disabled = first.disabled = true; say.textContent = 'أحفظ…';
        try { await db.doc('prices/stable').set(host.JSON.parse(JSON.stringify(next))); /* made in the outer page, which checks that it is a plain object */ E = next; store.set(null); note = 'انحفظت الأسعار، ويشوفها كل من يفتح الموقع بحسابه.'; view(); el.parentElement.scrollTop = 0; }
        catch (e) { console.error(e); say.textContent = 'ما انحفظت الأسعار. تعديلاتك باقية هنا، تأكد من الإنترنت واضغط حفظ مرة ثانية.'; save.disabled = cancel.disabled = first.disabled = false; }
      };
      fresh();
    }
    view();
    const use = n => Promise.resolve(host.claude?.use?.(n)).catch(() => null);
    Promise.all([use('db'), use('user')]).then(async ([d, u]) => {
      if (!d) { if (host === self) return; E = await fetch('prices.json').then(r => r.json()).catch(() => ({})); return view(); }
      db = d; const mine = !!(await u?.canEdit());
      // the button waits for a real answer from the database, so that a save never covers prices we have not seen
      off = db.doc('prices/stable').onSnapshot(s => { const v = s.exists ? s.data() : {}; if (s.metadata.fromCache && !s.exists) return; const same = JSON.stringify(v) === JSON.stringify(E), was = can; can ||= mine && !s.metadata.fromCache; if (same && was === can) return; E = v; if (!el.querySelector('.ed.on')) view(); }, e => { console.error(e); });
    });
    addEventListener('pagehide', () => off?.());
  }
  return { start, number };
})();
if (typeof module !== 'undefined') module.exports = Prices;

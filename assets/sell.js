// sell.js — «اعرض عقارك»: يرسل العقار إلى الخادم ليراجعه المدير. لا ينشر شيئاً.
{
  const MAX = 5, OTHER = '__other', shots = []; let D = null, busy = 0, sending = false;
  const names = (id, list, first) => { const v = $(id).value; $(id).innerHTML = `<option value="">${first}</option>` + list.map((n) => `<option>${esc(n)}</option>`).join(''); $(id).value = list.includes(v) ? v : ''; };
  const chips = (id, list) => { const on = picked(id); $(id).innerHTML = list.map((n) => `<label><input type="checkbox" value="${esc(n)}"${on.includes(n) ? ' checked' : ''}>${esc(n)}</label>`).join(''); };
  const picked = (id) => [...$(id).querySelectorAll('input:checked')].map((i) => i.value);
  const say = (t, el) => { $('msg').textContent = t; if (el) { const d = el.closest('details'); if (d) d.open = true; el.setAttribute('aria-invalid', 'true'); el.focus(); } };
  const SIZE = { 'الأرض': ['sizeLand', 'مساحة الأرض'], 'المباني': ['sizeBuild', 'مساحة المباني'], 'الوحدة': ['sizeUnit', 'المساحة'] };
  const type = () => D.lookups.types.find((t) => t.name === $('type').value);

  function areas() {
    const c = $('city').value, l = D.lookups.areas.filter((a) => a.city === c).map((a) => a.name), v = $('area').value;
    $('area').innerHTML = `<option value="">${c ? 'غير محددة (اختياري)' : 'اختر المدينة أولاً'}</option>` + l.map((n) => `<option>${esc(n)}</option>`).join('') + (c ? `<option value="${OTHER}">منطقة أخرى</option>` : '');
    $('area').value = l.includes(v) ? v : c && !l.length ? OTHER : ''; other();
  }
  const other = () => { $('newAreaBox').hidden = $('area').value !== OTHER; };
  function fit() {
    const t = type(), kinds = t ? t.sizes : [], old = Object.fromEntries([...$('sizes').querySelectorAll('input')].map((i) => [i.id, i.value]));
    $('sizes').innerHTML = kinds.map((k) => `<label>${SIZE[k][1]} (اختياري)<span class="money"><input id="${SIZE[k][0]}" type="text" inputmode="decimal" value="${esc(old[SIZE[k][0]] || '')}"><i>م²</i></span></label>`).join('');
    document.querySelectorAll('[data-f]').forEach((e) => { e.hidden = !!t && !t[e.dataset.f]; });
    chips('facilities', D.lookups.facilities.filter((f) => !t || !f.types.length || f.types.includes(t.name)).map((f) => f.name));
  }
  function ready(d) {
    const first = !D, L = d.lookups; D = d; brand(d.settings, 'اعرض عقارك');
    document.querySelectorAll('[data-cur]').forEach((e) => { e.textContent = d.settings.currency; });
    names('type', L.types.map((t) => t.name), 'اختر النوع'); names('city', L.cities, 'اختر المدينة'); names('floor', L.floors, 'غير محدد'); names('finishing', L.finishing, 'غير محدد');
    chips('views', L.views); areas(); fit(); if (first) $('all').disabled = false;
  }
  $('city').addEventListener('change', areas); $('area').addEventListener('change', other); $('type').addEventListener('change', fit);
  $('sell').addEventListener('input', (e) => {
    e.target.removeAttribute('aria-invalid');
    if (e.target.dataset.money !== undefined && e.target.selectionStart === e.target.value.length) { const n = parseAmount(e.target.value); e.target.value = n == null ? '' : formatAmount(n); }
  });

  // ---------- الصور ----------
  const draw = () => { $('shots').innerHTML = shots.map((s, i) => `<figure><img src="${s.data}" alt="صورة ${i + 1}"><button type="button" data-i="${i}" aria-label="حذف الصورة ${i + 1}">حذف</button></figure>`).join(''); $('addShots').hidden = shots.length >= MAX; };
  $('shots').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !sending) { shots.splice(+b.dataset.i, 1); draw(); } });
  $('files').addEventListener('change', async (e) => {
    const files = [...e.target.files]; e.target.value = ''; say(''); busy++;
    let err = files.length > MAX - shots.length ? `أضفنا أول ${MAX} صور فقط.` : '';
    for (const f of files) { if (shots.length >= MAX) break; try { const p = await prepare(f); if (shots.length < MAX) shots.push({ data: p.data, hash: p.hash }); draw(); } catch (x) { err = x.message; } }
    busy--; say(err);
  });

  // ---------- الإرسال ----------
  function check() {
    const need = [['type', 'اختر نوع العقار.'], ['city', 'اختر المدينة.']]; if ($('area').value === OTHER) need.push(['newArea', 'اكتب اسم المنطقة.']);
    for (const [id, t] of need) if (!$(id).value.trim()) return [t, $(id)];
    const s = [...$('sizes').querySelectorAll('input')]; const wrong = s.find((i) => i.value.trim() && !(parseAmount(i.value) > 0)); if (wrong) return ['اكتب المساحة رقماً بالمتر، أو اترك الخانة فارغة.', wrong];
    if ($('name').value.trim().length < 2) return ['اكتب اسمك.', $('name')];
    if (!/^(?:\+?20|0020|0)1[0125]\d{8}$/.test(latinDigits($('phone').value).replace(/[\s\-().]/g, ''))) return ['اكتب رقم موبايل مصري صحيح، مثل 01012345678.', $('phone')];
    if (!$('agree').checked) return ['وافق على شروط العرض لإرسال العقار.', $('agree')];
  }
  $('sell').addEventListener('submit', async (e) => {
    e.preventDefault(); if (sending) return; if (busy) return say('انتظر لحظة حتى تجهز الصور.');
    const bad = check(); if (bad) return say(...bad);
    const b = { action: 'submit', agree: true, views: $('views').parentNode.hidden ? [] : picked('views'), facilities: picked('facilities'), images: shots };
    ['type', 'city', 'price', 'address', 'floor', 'finishing', 'rooms', 'baths', 'street', 'description', 'name', 'phone', 'role', 'website'].forEach((k) => { b[k] = $(k).value.trim(); });
    $('sizes').querySelectorAll('input').forEach((i) => { b[i.id] = i.value.trim(); });
    if ($('area').value === OTHER) b.newArea = $('newArea').value.trim(); else b.area = $('area').value;
    sending = true; $('send').disabled = true; $('send').textContent = shots.length ? 'جارٍ رفع الصور والإرسال' : 'جارٍ الإرسال'; say('');
    const c = new AbortController(), t = setTimeout(() => c.abort(), 180000);
    try {
      // بدون نوع محتوى خاص حتى لا يرسل المتصفح طلب OPTIONS الذي لا يدعمه Apps Script
      const r = await (await fetch(CFG.api, { method: 'POST', body: JSON.stringify(b), signal: c.signal })).json();
      if (!r.ok) throw Object.assign(new Error(r.message), { code: r.code });
      const s = D.settings, u = waLink(s.whatsapp, 'السلام عليكم، أرسلت عقاراً للعرض، ورقم الطلب {code}', r.data.ref);
      $('page').innerHTML = `<div class="state"><h1 tabindex="-1" id="done">وصلنا عقارك</h1><p>رقم الطلب <span class="code">${esc(r.data.ref)}</span>. احتفظ به لو أردت تعديل العقار أو حذفه.</p><p>سنراجع البيانات قبل ظهور العقار على الموقع، وقد نتصل بك للتأكد منها.</p><div class="acts center">${u ? `<a class="btn wa" target="_blank" rel="noopener" href="${esc(u)}">${WA}تواصل معنا</a>` : ''}<a class="btn ghost" href="./">أضف عقاراً آخر</a></div></div>`;
      scrollTo(0, 0); $('done').focus();
    } catch (x) { say(x.code ? x.message : 'لم يصلنا تأكيد الإرسال. تأكد من الإنترنت واضغط الزر مرة أخرى، ولن يتكرر الطلب.'); }
    finally { clearTimeout(t); sending = false; if ($('send')) { $('send').disabled = false; $('send').textContent = 'إرسال العقار للمراجعة'; } }
  });
  loadCatalog(ready, () => { $('page').innerHTML = '<div class="state"><p>تعذر تحميل النموذج. تأكد من الاتصال بالإنترنت.</p><button class="btn" onclick="location.reload()">إعادة المحاولة</button></div>'; });
}

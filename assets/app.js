// app.js — الصفحة الرئيسية: البحث، شريط السعر، البطاقات
{
  const S = { data: null, stops: [], all: true, min: 0, max: 0, type: '', shown: 0, hits: [] };
  const params = new URLSearchParams(location.search); let touched = false;
  const list = (id) => [...$(id).querySelectorAll('input:checked')].map((i) => i.value);
  const amount = (id) => parseAmount($(id).value);
  const options = (sel, names, first) => { const v = sel.value; sel.innerHTML = `<option value="">${first}</option>` + names.map((n) => `<option>${esc(n)}</option>`).join(''); sel.value = names.includes(v) ? v : ''; };

  // ---------- شريط السعر ----------
  const lo = () => S.stops[0], hi = () => S.stops.at(-1);
  function drawPrice(from) {
    const n = S.stops.length - 1, a = S.all ? 0 : nearestStop(S.stops, S.min), b = S.all ? n : nearestStop(S.stops, S.max);
    // لا نكتب فوق الخانة أو المقبض الذي يحركه العميل الآن
    if (from !== 'sMin') $('sMin').value = a; if (from !== 'sMax') $('sMax').value = b;
    if (from !== 'priceMin') $('priceMin').value = formatAmount(S.all ? lo() : S.min); if (from !== 'priceMax') $('priceMax').value = formatAmount(S.all ? hi() : S.max);
    $('fill').style.insetInlineStart = (a / n) * 100 + '%'; $('fill').style.insetInlineEnd = (1 - b / n) * 100 + '%';
    const cur = S.data.settings.currency;
    $('sMin').setAttribute('aria-valuetext', `${formatAmount(S.stops[a])} ${cur}`); $('sMax').setAttribute('aria-valuetext', `${formatAmount(S.stops[b])} ${cur}`);
    // عندما يتجمع المقبضان في النهاية يبقى المقبض القابل للحركة في الأعلى
    $('sMin').style.zIndex = a > n / 2 ? 3 : 2; $('sMax').style.zIndex = a > n / 2 ? 2 : 3;
    $('priceAll').checked = S.all; $('price').classList.toggle('is-all', S.all);
  }
  function setPrice(min, max, from) { S.min = min; S.max = max; S.all = min === lo() && max === hi() && !/^price(Min|Max)$/.test(from || ''); drawPrice(from); preview(); }
  function initPrice() {
    const s = S.data.settings; S.stops = priceStops(S.data.items.map((p) => p.price), s.priceMin, s.priceMax);
    const off = S.stops.length < 2; $('price').classList.toggle('off', off);
    document.querySelectorAll('[data-cur]').forEach((e) => { e.textContent = s.currency; });
    if (off) S.stops = [S.stops[0] || 0, (S.stops[0] || 0) + 1];
    ['sMin', 'sMax'].forEach((id) => { $(id).max = S.stops.length - 1; });
    $('endMin').textContent = (s.priceMin > 0 ? '' : 'أقل سعر ') + formatAmount(lo()); $('endMax').textContent = (s.priceMax > 0 ? '' : 'أعلى سعر ') + formatAmount(hi());
    if (S.all) { S.min = lo(); S.max = hi(); } drawPrice();
  }
  $('sMin').addEventListener('input', () => { const max = S.all ? hi() : S.max; let i = +$('sMin').value; if (S.stops[i] > max) { i = nearestStop(S.stops, max); if (S.stops[i] > max) i--; $('sMin').value = i; } $('priceNote').textContent = ''; setPrice(S.stops[i], max, 'sMin'); });
  $('sMax').addEventListener('input', () => { const min = S.all ? lo() : S.min; let i = +$('sMax').value; if (S.stops[i] < min) { i = nearestStop(S.stops, min); if (S.stops[i] < min) i++; $('sMax').value = i; } $('priceNote').textContent = ''; setPrice(min, S.stops[i], 'sMax'); });
  function liveFormat(el) { // فواصل الآلاف أثناء الكتابة مع بقاء المؤشر مكانه
    const right = latinDigits(el.value.slice(el.selectionStart)).replace(/\D/g, '').length, n = parseAmount(el.value); el.value = n == null ? '' : formatAmount(n);
    let i = el.value.length, c = 0; while (i > 0 && c < right) if (/\d/.test(el.value[--i])) c++; el.setSelectionRange(i, i);
  }
  ['priceMin', 'priceMax'].forEach((id) => {
    const isMin = id === 'priceMin';
    $(id).addEventListener('focus', () => $(id).select());
    $(id).addEventListener('input', () => {
      liveFormat($(id)); const v = amount(id), other = S.all ? (isMin ? hi() : lo()) : isMin ? S.max : S.min;
      // رقم لم يكتمل بعد (مثل 5 من 500,000) لا يغيّر الحد الآخر؛ التصحيح عند الخروج من الخانة
      if (v != null && (isMin ? v <= other : v >= other)) setPrice(isMin ? v : other, isMin ? other : v, id);
    });
    $(id).addEventListener('change', () => fixTyped(id));
    $(id).addEventListener('blur', () => fixTyped(id));
  });
  function fixTyped(id) {
    const isMin = id === 'priceMin', v = amount(id); let note = '';
    if (v == null) setPrice(isMin ? lo() : S.all ? lo() : S.min, isMin ? (S.all ? hi() : S.max) : hi());
    else if (isMin && !S.all && v > S.max) { setPrice(S.max, S.max); note = 'الحد الأدنى لا يزيد عن الحد الأقصى، فعدّلناه.'; }
    else if (isMin && S.all && v > hi()) { setPrice(hi(), hi()); note = `أعلى سعر متاح ${formatAmount(hi())}.`; }
    else if (!isMin && v < (S.all ? lo() : S.min)) { const m = S.all ? lo() : S.min; setPrice(m, m); note = 'الحد الأقصى لا يقل عن الحد الأدنى، فعدّلناه.'; }
    else drawPrice();
    if (note || document.activeElement?.id !== id) $('priceNote').textContent = note || ($('priceNote').textContent && v != null ? $('priceNote').textContent : '');
  }
  $('priceAll').addEventListener('change', () => { S.all = $('priceAll').checked; if (S.all) { S.min = lo(); S.max = hi(); $('priceNote').textContent = ''; } drawPrice(); preview(); });

  // ---------- الفلاتر ----------
  const typeRow = () => S.data.lookups.types.find((t) => t.name === S.type);
  function drawTypes() {
    $('types').innerHTML = S.data.lookups.types.map((t) => `<button type="button" aria-pressed="${t.name === S.type}" data-type="${esc(t.name)}">${art(t.name)}<span>${esc(t.name)}</span></button>`).join('');
    $('types').classList.toggle('picked', !!S.type);
  }
  $('types').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    S.type = S.type === b.dataset.type ? '' : b.dataset.type;
    $('types').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.type === S.type)); $('types').classList.toggle('picked', !!S.type);
    fitType(); preview();
  });
  /** إظهار الخصائص المناسبة للنوع فقط، ومسح ما اختفى حتى لا يؤثر في البحث */
  function fitType() {
    const t = typeRow(); $('sizeLabel').textContent = t ? `مساحة ${t.sizes[0]}` : 'المساحة';
    document.querySelectorAll('[data-f]').forEach((el) => { el.hidden = !!t && !t[el.dataset.f]; if (el.hidden) el.querySelectorAll('select,input').forEach((i) => { if (i.type === 'checkbox') i.checked = false; else i.value = ''; }); });
    const on = list('facilities'); chips('facilities', S.data.lookups.facilities.filter((f) => !t || !f.types.length || f.types.includes(t.name)).map((f) => f.name), on);
  }
  const chips = (id, names, on) => { $(id).innerHTML = names.map((n) => `<label><input type="checkbox" value="${esc(n)}"${on.includes(n) ? ' checked' : ''}>${esc(n)}</label>`).join(''); };
  function fitArea() {
    const c = $('city').value; const has = c && S.data.lookups.areas.some((a) => a.city === c); $('area').disabled = !has;
    options($('area'), c ? S.data.lookups.areas.filter((a) => a.city === c).map((a) => a.name) : [], c ? (has ? 'كل المناطق' : 'لا توجد مناطق') : 'اختر المدينة أولاً');
  }
  function read() {
    return { q: $('q').value.trim(), city: $('city').value, area: $('area').value, type: S.type, priceMin: S.all ? null : S.min, priceMax: S.all ? null : S.max, sizeMin: amount('sizeMin'), sizeMax: amount('sizeMax'), streetMin: amount('streetMin'), finishing: $('finishing').value, floor: $('floor').value, views: list('views'), facilities: list('facilities'), priced: $('priced').checked ? 1 : null };
  }
  function preview() { if (!S.data) return; const n = filterProperties(S.data.items, read()).length; $('submit').textContent = n ? `بحث (${countText(n)})` : 'بحث (لا توجد نتائج)'; }
  function fill() {
    const L = S.data.lookups, g = (k) => params.get(k) || '';
    options($('city'), L.cities, 'كل المدن'); options($('finishing'), L.finishing, 'الكل'); options($('floor'), L.floors, 'الكل');
    $('q').value = g('q'); $('city').value = L.cities.includes(g('city')) ? g('city') : ''; fitArea(); $('area').value = g('area'); if (!$('area').value) $('area').value = '';
    S.type = L.types.some((t) => t.name === g('type')) ? g('type') : ''; drawTypes(); chips('views', L.views, g('views').split(',')); chips('facilities', L.facilities.map((f) => f.name), g('facilities').split(','));
    ['sizeMin', 'sizeMax', 'streetMin'].forEach((k) => { const v = parseAmount(g(k)); $(k).value = v == null ? '' : formatAmount(v); }); ['finishing', 'floor'].forEach((k) => { $(k).value = g(k); if ($(k).selectedIndex < 0) $(k).value = ''; });
    $('priced').checked = g('priced') === '1';
    if (g('sort')) { $('sort').value = g('sort'); if ($('sort').selectedIndex < 0) $('sort').value = 'new'; }
    const a = parseAmount(g('priceMin')), b = parseAmount(g('priceMax')); S.all = a == null && b == null; initPrice(); if (!S.all) { const m = a ?? lo(), x = b ?? hi(); setPrice(Math.min(m, x), Math.max(m, x), 'priceMin'); drawPrice(); }
    fitType(); $('more').open = !!(g('finishing') || g('floor') || g('views') || g('facilities') || g('streetMin'));
  }
  $('city').addEventListener('change', fitArea);
  ['sizeMin', 'sizeMax', 'streetMin'].forEach((id) => $(id).addEventListener('input', () => liveFormat($(id))));
  ['sizeMin', 'sizeMax'].forEach((id) => $(id).addEventListener('change', () => { const a = amount('sizeMin'), b = amount('sizeMax'); if (a != null && b != null && a > b) { $('sizeMin').value = formatAmount(b); $('sizeMax').value = formatAmount(a); preview(); } }));
  $('search').addEventListener('input', preview); $('search').addEventListener('change', preview);
  $('q').addEventListener('input', () => { touched = true; preview(); }); // خانة البحث أعلى الصفحة، خارج النموذج

  // ---------- النتائج ----------
  const NAMES = { q: 'بحث', city: 'المدينة', area: 'المنطقة', type: 'النوع', finishing: 'التشطيب', floor: 'الدور' };
  function run(scroll) {
    const f = read(), u = new URLSearchParams(), cur = S.data.settings.currency, tags = [];
    Object.entries(f).forEach(([k, v]) => { if (Array.isArray(v) ? v.length : v != null && v !== '') u.set(k, v); }); if ($('sort').value !== 'new') u.set('sort', $('sort').value);
    history.replaceState(null, '', u.size ? '?' + u : location.pathname); try { sessionStorage.setItem('aqar_back', location.search); } catch { /* التخزين مغلق */ }
    Object.keys(NAMES).forEach((k) => { if (f[k]) tags.push([k, `${NAMES[k]}: ${f[k]}`]); });
    if (!S.all) tags.push(['price', `السعر: ${formatAmount(S.min)} إلى ${formatAmount(S.max)} ${cur}`]);
    if (f.priced) tags.push(['priced', 'بسعر معلن فقط']);
    if (f.sizeMin != null || f.sizeMax != null) tags.push(['size', `المساحة:${f.sizeMin != null ? ` من ${formatAmount(f.sizeMin)}` : ''}${f.sizeMax != null ? ` إلى ${formatAmount(f.sizeMax)}` : ''} م²`]);
    if (f.streetMin != null) tags.push(['streetMin', `الشارع من ${f.streetMin} م`]); f.views.forEach((v) => tags.push(['views|' + v, v])); f.facilities.forEach((v) => tags.push(['facilities|' + v, v]));
    $('active').innerHTML = tags.map(([k, t]) => `<button type="button" data-k="${esc(k)}" title="إزالة">${esc(t)}</button>`).join('');
    S.hits = sortProperties(filterProperties(S.data.items, f), $('sort').value); S.shown = 0; $('cards').innerHTML = '';
    const n = S.hits.length, un = S.all ? 0 : S.hits.filter((p) => p.price == null).length, us = f.sizeMin == null && f.sizeMax == null ? 0 : S.hits.filter((p) => !p.sizes.length).length; $('count').textContent = !n ? 'لا توجد عقارات مطابقة' : tags.length ? `نتائج البحث: ${countText(n)}${un ? `، منها ${formatAmount(un)} بسعر غير معلن` : ''}${us ? `، ${un ? 'و' : 'منها '}${formatAmount(us)} بمساحة غير محددة` : ''}` : `المعروض للبيع: ${countText(n)}`;
    if (!n) $('cards').innerHTML = `<div class="state"><p>${S.data.items.length ? 'وسّع نطاق السعر أو المساحة، أو أزل أحد الشروط بالأعلى.' : 'لم تُنشر عقارات بعد.'}</p>${S.data.items.length ? '<button class="btn ghost" id="clear2">مسح البحث</button>' : ''}</div>`;
    more(); if (scroll) $('results').scrollIntoView();
  }
  function more() {
    const s = S.data.settings, next = S.hits.slice(S.shown, S.shown + s.pageSize); S.shown += next.length;
    $('cards').insertAdjacentHTML('beforeend', next.map((p) => cardHtml(p, s, '')).join(''));
    const left = S.hits.length - S.shown; $('loadMore').hidden = left <= 0; $('loadMore').textContent = `عرض المزيد (${left})`;
  }
  $('search').addEventListener('submit', (e) => { e.preventDefault(); document.activeElement?.blur(); preview(); run(true); });
  $('sort').addEventListener('change', () => run()); $('priced').addEventListener('change', () => { touched = true; preview(); run(); }); $('loadMore').addEventListener('click', more);
  function reset() { HTMLFormElement.prototype.reset.call($('search')); /* الزر id=reset يحجب form.reset */ S.type = ''; S.all = true; S.min = lo(); S.max = hi(); $('priceNote').textContent = ''; drawTypes(); fitArea(); fitType(); drawPrice(); preview(); run(); }
  $('reset').addEventListener('click', reset); $('cards').addEventListener('click', (e) => { if (e.target.id === 'clear2') reset(); if (e.target.id === 'retry') start(); });
  $('active').addEventListener('click', (e) => {
    const k = e.target.dataset?.k; if (!k) return; const [g, v] = k.split('|');
    if (k === 'price') { S.all = true; S.min = lo(); S.max = hi(); drawPrice(); } else if (k === 'priced') { $('priced').checked = false; } else if (k === 'size') { $('sizeMin').value = $('sizeMax').value = ''; } else if (k === 'type') { S.type = ''; drawTypes(); fitType(); } else if (v) { [...$(g).querySelectorAll('input')].find((i) => i.value === v).checked = false; } else { $(k).value = ''; if (k === 'city') fitArea(); }
    preview(); run();
  });

  $('search').addEventListener('input', () => { touched = true; }); $('types').addEventListener('click', () => { touched = true; });
  function show(d, isFresh, same) {
    const first = !S.data; if (same) return;
    S.data = d; brand(d.settings); $('tagline').textContent = d.settings.tagline; $('demo').hidden = !d.items.some((p) => p.demo);
    // تحديث في الخلفية أثناء استخدام العميل للبحث: لا نمسح اختياراته
    if (first || !touched) { fill(); run(); } else { S.stops = priceStops(d.items.map((p) => p.price), d.settings.priceMin, d.settings.priceMax); initPrice(); run(); }
    preview();
  }
  function start() {
    $('cards').innerHTML = '<div class="card ghosted"></div>'.repeat(3);
    loadCatalog(show, (e) => { $('count').textContent = 'تعذر تحميل العقارات'; $('cards').innerHTML = `<div class="state"><p>${esc(e.code || !CFG.api ? e.message : 'تأكد من الاتصال بالإنترنت ثم حاول مرة أخرى.')}</p><button class="btn" id="retry">إعادة المحاولة</button></div>`; });
  }
  start();
}

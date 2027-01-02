// property.js — صفحة تفاصيل العقار
{
  // /p/كود/ نسخة ثابتة من نفس الصفحة تحمل عنوان العقار عند المشاركة، يكتبها tools/build.mjs
  const { code: fixed = '', root = '../' } = document.body.dataset, code = (fixed || new URLSearchParams(location.search).get('code') || '').toUpperCase();
  try { const b = sessionStorage.getItem('aqar_back'); if (b) $('back').href = root + b; } catch { /* التخزين مغلق */ }
  let shown = '';
  function show(d, fresh) {
    const p = d.items.find((x) => x.code === code), s = d.settings;
    if (!p) { if (fresh) { brand(s, 'العقار غير متاح'); $('page').innerHTML = `<div class="state"><h1>هذا العقار لم يعد معروضاً</h1><p>ربما بيع أو أُوقف إعلانه${code ? ` (<span class="code">${esc(code)}</span>)` : ''}.</p><a class="btn" href="${root}">شاهد العقارات المعروضة</a></div>`; } return; }
    if (JSON.stringify(p) === shown) return; shown = JSON.stringify(p);
    const title = `${p.type} للبيع في ${placeOf(p)}`; brand(s, `${title} ${p.code}`);
    const A = CFG.areas || [], near = A.find((x) => x.city === p.city && x.area && x.area === p.area) || A.find((x) => x.city === p.city && x.type === p.type) || A.find((x) => x.city === p.city);
    const rows = [['كود العقار', `<span class="code">${esc(p.code)}</span>`], ['نوع العقار', p.type], ['المدينة', p.city], ['المنطقة', areaOf(p) || 'غير محددة'], ['الحي', p.district], ['الموقع التقريبي', p.address],
      ...(p.sizes.length ? p.sizes.map((x) => [`مساحة ${x.kind}`, sizeText(x.value)]) : [['المساحة', 'غير محددة']]), ['عرض الشارع', p.street && `${p.street} متر`], ['الدور', p.floor], ['التشطيب', p.finishing], ['الفيو', (p.views || []).join('، ')], ['المرافق', p.facilities.join('، ')], ['عدد الغرف', p.rooms], ['عدد الحمامات', p.baths], ['التوجيه', p.orientation], ['نوع البيع', p.saleType], ['حالة العقار', p.status], ['آخر تحديث', p.updatedAt]]
      .filter(([, v]) => v).map(([k, v], i) => `<tr><th scope="row">${esc(k)}</th><td>${i ? esc(v) : v}</td></tr>`).join('');
    $('page').innerHTML = `${p.demo ? '<p class="demo">عقار تجريبي لاختبار الموقع، وليس معروضاً للبيع فعلياً.</p>' : ''}<div class="two">
      <div class="gallery"><div id="big">${picHtml(p, 1600)}</div>${p.images.length > 1 ? `<div class="thumbs">${p.images.map((r, i) => `<button type="button" aria-current="${!i}" aria-label="صورة ${i + 1} من ${p.images.length}" data-i="${i}"><img src="${esc(imgUrl(r, 200))}" alt="" referrerpolicy="no-referrer"></button>`).join('')}</div>` : ''}</div>
      <div class="info"><h1>${esc(title)}</h1>${priceHtml(p, s)}<div class="acts">${waButton(p, s) || '<p>التواصل غير متاح الآن.</p>'}<button class="btn ghost" id="share" type="button">مشاركة</button></div><table class="facts">${rows}</table></div>${p.description ? `<div class="about"><h2>وصف العقار</h2>${esc(p.description)}</div>` : ''}</div>${near ? `<p class="near"><a href="${root}${encodeURI(near.path)}">شاهد كل المعروض: ${esc(landName(near))}</a></p>` : ''}`;
    $('share').addEventListener('click', async () => {
      const u = new URL((CFG.pages || []).includes(p.code) ? `${root}p/${p.code}/` : `${root}property/?code=${encodeURIComponent(p.code)}`, location.href).href;
      try { if (navigator.share) await navigator.share({ title, url: u }); else { await navigator.clipboard.writeText(u); $('share').textContent = 'تم نسخ الرابط'; } } catch (e) { if (e.name !== 'AbortError') prompt('انسخ الرابط:', u); }
    });
    $('page').querySelector('.thumbs')?.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      $('big').innerHTML = picHtml({ ...p, images: [p.images[+b.dataset.i]] }, 1600); b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-current', x === b));
    });
  }
  loadCatalog(show, (e) => { $('page').innerHTML = `<div class="state"><p>${esc(e.code ? e.message : 'تعذر تحميل العقار. تأكد من الاتصال بالإنترنت.')}</p><button class="btn" onclick="location.reload()">إعادة المحاولة</button></div>`; });
}

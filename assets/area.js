// area.js — صفحة مدينة أو منطقة: يحدّث البطاقات المكتوبة مسبقاً من الخادم، فلا يظهر عقار بيع بعد آخر نشر للموقع
{
  const { root = '../', city, area, type } = document.body.dataset, a = { city, area, type };
  loadCatalog((d) => {
    const s = d.settings, list = sortProperties(landItems(d.items, a), 'new'), h = landHead(list, a, s);
    brand(s, document.querySelector('h1').textContent);
    $('lead').textContent = h.text;
    $('cards').innerHTML = list.map((p) => cardHtml(p, s, root)).join('') || `<div class="state"><p>لا توجد عقارات معروضة هنا الآن.</p><a class="btn" href="${root}">شاهد كل العقارات</a></div>`;
  }, () => { /* بدون إنترنت تبقى البطاقات المكتوبة في الصفحة */ });
}

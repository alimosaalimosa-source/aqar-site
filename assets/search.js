// Search.js — منطق البحث المشترك بين الخادم والمتصفح (ينسخه tools/build.mjs إلى site/assets/search.js).
// دوال حسابية فقط: لا تعتمد على Google ولا على الصفحة.

function latinDigits(s) {
  return String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; }).replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 1776; });
}
/** توحيد أشكال الحروف حتى «الأولى/الاولي» و«شقة/شقه» تتطابق */
function normalizeAr(s) {
  return latinDigits(s).toLowerCase().replace(/[\u064B-\u0652\u0640\u200b-\u200f\u202a-\u202e]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/شيون/g, 'شوون')
    .replace(/[^0-9a-z\u0621-\u064A.]+/g, ' ').replace(/\.(?!\d)/g, ' ').replace(/(^| )(\S*عبد) ال/g, '$1$2ال').replace(/\s+/g, ' ').trim();
}
function parseAmount(v) {
  var t = latinDigits(v).replace(/[^\d.]/g, '');
  var n = t === '' ? NaN : Math.round(Number(t));
  return isNaN(n) ? null : n;
}
function formatAmount(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

function countText(n) { return n === 1 ? 'عقار واحد' : n === 2 ? 'عقاران' : n + (n % 100 >= 3 && n % 100 <= 10 ? ' عقارات' : n % 100 >= 11 ? ' عقاراً' : ' عقار'); }
/** المساحة المعتمدة في البحث: أول مساحة مسجلة حسب ترتيب النوع */
function mainSize(p) { return p.sizes && p.sizes.length ? p.sizes[0].value : null; }

/** كلمات البحث كما يكتبها الناس: «شقق للبيع في الغردقة» تطابق «شقة … الغردقة» */
var Q_SKIP = ' في من علي او عايز عاوز اريد مطلوب للبيع بيع ';
var Q_SAME = { شقق: 'شقه', اراضي: 'ارض', بيوت: 'بيت', منزل: 'بيت', منازل: 'بيت', فلل: 'فيلا', فيلل: 'فيلا', فيلات: 'فيلا', عمارات: 'عماره', عماير: 'عماره', استديو: 'استوديو', استوديوهات: 'استوديو', استديوهات: 'استوديو', مزارع: 'مزرعه' };
function queryWords_(q) {
  return normalizeAr(q).split(' ').filter(function (w) { return w && Q_SKIP.indexOf(' ' + w + ' ') < 0; }).map(function (w) {
    var bare = w.replace(/^(?:[بو]ال|لل|ال|ب)(?=.{3})/, ''), out = [w];
    [bare, Q_SAME[w], Q_SAME[bare]].forEach(function (x) { if (x && out.indexOf(x) < 0) out.push(x); });
    return out;
  });
}

/**
 * كل الفلاتر تُطبق معاً (و). f: {q, city, area, type, priceMin, priceMax, sizeMin, sizeMax, streetMin, finishing, floor, views[], facilities[], priced}
 * عقار بدون سعر معلن يظهر مهما كان نطاق السعر (إلا إذا كان priced مفعلاً فيختفي)، وعقار بدون مساحة يظهر مهما كان نطاق المساحة، وبقية الفلاتر تنطبق عليهما.
 */
function filterProperties(items, f) {
  var has = function (v) { return v != null && v !== ''; };
  var inRange = function (v, a, b) { return (!has(a) && !has(b)) || (v != null && (!has(a) || v >= a) && (!has(b) || v <= b)); };
  var words = has(f.q) ? queryWords_(f.q) : [];
  var code = has(f.q) ? latinDigits(f.q).toUpperCase().replace(/\s/g, '') : '';
  return items.filter(function (p) {
    if (words.length) {
      var n = /^\d+$/.test(code) && code.length >= 3 ? Number(code) : null;
      var byCode = p.code === code || (n != null && Number(p.code.replace(/^.*-/, '')) === n);
      var hay = normalizeAr([p.type, p.city, p.area, p.district, p.address, p.finishing, p.description].join(' '));
      if (!byCode && !words.every(function (w) { return w.some(function (x) { return hay.indexOf(x) >= 0; }); })) return false;
    }
    return (!has(f.city) || p.city === f.city) && (!has(f.area) || p.area === f.area) && (!has(f.type) || p.type === f.type) &&
      (!f.priced || p.price > 0) && (p.price == null || inRange(p.price, f.priceMin, f.priceMax)) && (mainSize(p) == null || inRange(mainSize(p), f.sizeMin, f.sizeMax)) && inRange(p.street, f.streetMin, null) &&
      (!has(f.finishing) || p.finishing === f.finishing) && (!has(f.floor) || p.floor === f.floor) &&
      (f.views || []).every(function (v) { return (p.views || []).indexOf(v) >= 0; }) &&
      (f.facilities || []).every(function (v) { return (p.facilities || []).indexOf(v) >= 0; });
  });
}
function sortProperties(items, by) {
  var k = { priceAsc: [function (p) { return p.price; }, 1], priceDesc: [function (p) { return p.price; }, -1], sizeDesc: [mainSize, -1] }[by];
  return items.slice().sort(function (a, b) {
    if (k) {
      var x = k[0](a), y = k[0](b);
      if (x == null || y == null) { if (x !== y) return x == null ? 1 : -1; } else if (x !== y) return (x - y) * k[1];
    }
    return a.listedAt < b.listedAt ? 1 : a.listedAt > b.listedAt ? -1 : a.code < b.code ? 1 : -1;
  });
}

/** خطوة مناسبة لحجم السعر: 1.0 1.1 … 2 2.25 … 5 5.5 … 10 (× 10^n) */
function priceStep_(v) { var d = Math.pow(10, Math.floor(Math.log(v) / Math.LN10 + 1e-9)), m = v / d; return d * (m < 2 - 1e-9 ? 0.1 : m < 5 - 1e-9 ? 0.25 : 0.5); }
/**
 * درجات شريط السعر من أقل سعر معروض إلى أعلى سعر معروض بالضبط (أو الحدود المضبوطة في Settings).
 * الدرجات تتسع كلما زاد السعر، فتظل الحركة دقيقة بين شقة بـ 400 ألف وعمارة بـ 14 مليون.
 */
function priceStops(prices, setMin, setMax) {
  prices = prices.filter(function (x) { return x > 0; });
  var lo = setMin > 0 ? setMin : prices.length ? Math.min.apply(null, prices) : 0;
  var hi = setMax > 0 ? setMax : prices.length ? Math.max.apply(null, prices) : 0;
  if (!lo || !hi || lo > hi) return [];
  lo = Math.round(lo); hi = Math.round(hi);
  var out = [lo], v = lo;
  while (v < hi) {
    var s = priceStep_(v);
    v = Math.round((Math.floor(v / s + 1e-9) + 1) * s);
    if (v < hi) out.push(v);
  }
  if (hi > lo) out.push(hi);
  return out;
}
/** أقرب درجة على الشريط لسعر مكتوب يدوياً */
function nearestStop(stops, v) {
  var best = 0;
  stops.forEach(function (s, i) { if (Math.abs(s - v) < Math.abs(stops[best] - v)) best = i; });
  return best;
}

/** رقم WhatsApp بالصيغة الدولية بدون +، أو '' إذا كان غير صالح */
function waNumber(v) {
  var d = latinDigits(v).replace(/\D/g, '').replace(/^00/, '');
  if (/^01[0125]\d{8}$/.test(d)) d = '2' + d;
  return d.length >= 10 && d.length <= 15 && d[0] !== '0' ? d : '';
}
function waLink(number, template, code) {
  var n = waNumber(number);
  if (!n) return '';
  var t = template && template.indexOf('{code}') >= 0 ? template : 'السلام عليكم، أنا مهتم بالعقار رقم {code}، برجاء إرسال التفاصيل والتواصل معي.';
  return 'https://wa.me/' + n + '?text=' + encodeURIComponent(t.split('{code}').join(code));
}

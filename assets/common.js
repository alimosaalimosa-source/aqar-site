// common.js — الاتصال بالخادم والعناصر المشتركة بين الصفحات
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CFG = window.AQAR || {};
const imgUrl = (ref, w) => (/^https:/.test(ref) ? ref : (CFG.img || 'https://lh3.googleusercontent.com/d/{id}=w{w}').replace('{id}', ref).replace('{w}', w));
const WA = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.600 15L2 22l5.200-1.400A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.100-1.100l-.3-.2-3 .8.8-2.900-.2-.3A8 8 0 1 1 12 20zm4.500-5.900c-.2-.1-1.500-.7-1.700-.8s-.4-.1-.5.100l-.8.9c-.1.200-.3.200-.5.100a6.500 6.500 0 0 1-3.200-2.800c-.2-.4.200-.4.700-1.300.1-.2 0-.3 0-.4l-.8-1.800c-.2-.5-.4-.4-.5-.4h-.5a1 1 0 0 0-.7.300 2.900 2.900 0 0 0-.9 2.200 5 5 0 0 0 1.100 2.700 11.500 11.500 0 0 0 4.400 3.900c1.600.7 2.300.7 3.100.6a2.600 2.600 0 0 0 1.700-1.200 2.100 2.100 0 0 0 .2-1.200c-.1-.1-.3-.2-.6-.3z"/></svg>';

/** رسم كل نوع عقار. يُستخدم في اختيار النوع، ومكان الصورة عندما لا توجد صورة. */
const win = (x, y, w = 10, h = 13) => `<path d="M${x} ${y}h${w}v${h}h${-w}z" fill="#0b6b70"/><path d="M${x} ${y}h${w}v3h${-w}z" fill="#084f54"/>`;
const grid = (xs, ys, w, h) => ys.map((y) => xs.map((x) => win(x, y, w, h)).join('')).join('');
const palm = (x, y, h) => `<path d="M${x} ${y}q-4 ${-h / 2} 1 ${-h}l4 0q-3 ${h / 2} 1 ${h}z" fill="#8a5a3c"/><g fill="#3f8f4f" transform="translate(${x + 3} ${y - h})"><path d="M0 0q-20-14-27 6 14-10 27-6z"/><path d="M0 0q20-14 27 6-14-10-27-6z"/><path d="M0 0q-12-22-26-14 16 0 26 14z"/><path d="M0 0q12-22 26-14-16 0-26 14z"/></g>`;
const ART = {
  'أرض': '<path d="M8 120 28 88h64l20 32z" fill="#e2a86b"/><path d="M60 88h32l20 32H66z" fill="#cf9155"/><path d="M8 120 28 88h64l20 32" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="7 5"/><path d="M26 66h3v24h-3zM91 66h3v24h-3z" fill="#7a4a30"/><path d="M29 67l16 6-16 6zM94 67l16 6-16 6z" fill="#d2523a"/>',
  'شقة': `<path d="M26 26h68v94H26z" fill="#fff"/><path d="M74 26h20v94H74z" fill="#dfe9e8"/><path d="M22 20h76v7H22z" fill="#e2a86b"/>${grid([34, 78], [36, 88], 11, 14)}<path d="M22 58h76v24H22z" fill="#ffd166"/>${win(34, 61, 14, 13)}${win(66, 61, 14, 13)}<path d="M20 78h80v5H20z" fill="#d2523a"/><path d="M53 98h14v22H53z" fill="#7a4a30"/>`,
  'عمارة': `<path d="M24 4h72v116H24z" fill="#d2523a"/><path d="M72 4h24v116H72z" fill="#ab3b27"/><path d="M20 0h80v7H20z" fill="#f4dcc0"/>${grid([31, 48, 77], [15, 36, 57, 78], 10, 13)}<path d="M20 96h80v5H20z" fill="#f4dcc0"/><path d="M29 104h26v16H29zM76 104h16v16H76z" fill="#084f54"/><path d="M59 103h11v17H59z" fill="#ffd166"/>`,
  'بيت': `<path d="M18 58h84v62H18z" fill="#f6b98f"/><path d="M74 58h28v62H74z" fill="#e39f73"/><path d="M14 52h92v7H14z" fill="#fff"/><path d="M62 30h32v22H62z" fill="#f6b98f"/><path d="M58 26h40v5H58z" fill="#fff"/><path d="M73 36h10v16H73z" fill="#7a4a30"/><path d="M48 120V96a10 10 0 0 1 20 0v24z" fill="#0b6b70"/>${grid([27, 80], [74], 13, 17)}<circle cx="58" cy="72" r="5" fill="#fff"/>`,
  'مزرعة': `${palm(20, 112, 62)}${palm(94, 112, 74)}<path d="M40 84h38v28H40z" fill="#fff"/><path d="M36 84l23-16 23 16z" fill="#d2523a"/><path d="M53 94h12v18H53z" fill="#7a4a30"/><path d="M0 110q60-10 120 0v10H0z" fill="#5aa95f"/><path d="M0 115q60-10 120 0v5H0z" fill="#3f8f4f"/>`,
  'استوديو': '<path d="M30 60h60v60H30z" fill="#ffd166"/><path d="M70 60h20v60H70z" fill="#eab94a"/><path d="M26 54h68v7H26z" fill="#fff"/><path d="M38 72h32v24H38z" fill="#0b6b70"/><path d="M54 72v24M38 84h32" stroke="#fff" stroke-width="2"/><path d="M36 96h36v4H36z" fill="#fff"/><path d="M74 86h11v34H74z" fill="#7a4a30"/><path d="M34 66h40l4 8H30z" fill="#d2523a"/>',
  'عام': `<path d="M24 50h72v70H24z" fill="#fff"/><path d="M72 50h24v70H72z" fill="#dfe9e8"/><path d="M20 44h80v7H20z" fill="#d2523a"/><path d="M34 74h34v46H34z" fill="#0b6b70"/>${win(76, 74, 13, 17)}<path d="M30 60h60v9H30z" fill="#ffd166"/>`
};
const art = (icon) => `<svg viewBox="0 0 120 120" aria-hidden="true">${ART[icon] || ART['عام']}</svg>`;

const STORE = 'aqar_catalog_v1';
async function getJson(url) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 30000);
  try {
    const r = await fetch(url, { signal: c.signal }), j = await r.json();
    if (!j.ok) throw Object.assign(new Error(j.message), { code: j.code });
    return j.data;
  } finally { clearTimeout(t); }
}
/** يعرض آخر نسخة محفوظة فوراً (عمرها أقل من يوم) ثم يحدّثها من الخادم. on(data, fresh) */
async function loadCatalog(on, onError) {
  let shown = false, old = '';
  try { const s = JSON.parse(localStorage.getItem(STORE) || 'null'); if (s && s.api === CFG.api && Date.now() - s.at < 864e5) { old = JSON.stringify(s.data); on(s.data, false); shown = true; } } catch { /* نسخة تالفة أو التخزين مغلق */ }
  if (!CFG.api) return shown || onError(new Error('لم يُربط الموقع بالخادم بعد.'));
  for (let i = 0; ; i++) {
    try {
      const d = await getJson(CFG.api + '?action=catalog');
      try { localStorage.setItem(STORE, JSON.stringify({ api: CFG.api, at: Date.now(), data: d })); } catch { /* المساحة ممتلئة */ }
      return on(d, true, old && JSON.stringify(d) === old);
    } catch (e) { if (i) return shown || onError(e); }
  }
}
function brand(s, title) {
  document.querySelectorAll('[data-name]').forEach((e) => { e.textContent = s.name; });
  document.title = title ? `${title} | ${s.name}` : `${s.name} | عقارات للبيع`;
}
const priceHtml = (p, s) => (p.price ? `<p class="cost">${formatAmount(p.price)} <small>${esc(s.currency)}</small></p>` : '<p class="cost"><small>السعر غير معلن</small></p>');
const areaOf = (p) => (p.area === p.city ? '' : p.area || ''), placeOf = (p) => [p.city, areaOf(p)].filter(Boolean).join('، ');
const sizeText = (v) => `${formatAmount(v)} م²`, NO_SIZE = 'المساحة غير محددة', NO_AREA = 'المنطقة غير محددة';
function picHtml(p, w) {
  const src = p.images[0], st = p.status !== 'متاح' ? `<span class="badge">${esc(p.status === 'غير مؤكد' ? 'الإتاحة غير مؤكدة' : p.status)}</span>` : '';
  const draw = `<div class="draw">${art(p.icon || p.type)}</div><small>رسم توضيحي، لا توجد صورة</small>`;
  return `<div class="pic" data-draw="${esc(p.icon || p.type)}">${src ? `<img src="${esc(imgUrl(src, w))}" alt="${esc(p.type)} في ${esc(placeOf(p))}" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : draw}${st}</div>`;
}
// صورة لم تعد متاحة: يظهر الرسم بدلاً من مربع مكسور
document.addEventListener('error', (e) => { const p = e.target.tagName === 'IMG' && e.target.closest('.pic'); if (p) { e.target.remove(); p.insertAdjacentHTML('afterbegin', `<div class="draw">${art(p.dataset.draw)}</div><small>تعذر عرض الصورة</small>`); } }, true);
function waButton(p, s, label = 'استفسر عن العقار') {
  const u = waLink(s.whatsapp, s.message, p.code);
  return u ? `<a class="btn wa" target="_blank" rel="noopener" href="${esc(u)}">${WA}${label}</a>` : '';
}
/** بطاقة العقار في الرئيسية وصفحات المناطق */
function cardHtml(p, s, root) {
  const facts = [!areaOf(p) && NO_AREA, p.sizes[0] ? sizeText(p.sizes[0].value) : NO_SIZE, p.floor && `الدور: ${p.floor}`, p.finishing, p.views?.length && `فيو ${p.views.join(' و')}`].filter(Boolean);
  return `<article class="card">${picHtml(p, 700)}<div class="body"><div class="line">${priceHtml(p, s)}<span class="code">${esc(p.code)}</span></div><h3><a href="${root}property/?code=${encodeURIComponent(p.code)}">${esc(p.type)} في ${esc(placeOf(p))}</a></h3><ul class="specs">${facts.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p class="desc">${esc(p.description)}</p>${waButton(p, s)}</div></article>`;
}
// ---------- صفحات المدن والمناطق (يستخدمها area.js و tools/areas.mjs) ----------
const PLURAL = { 'أرض': 'أراضي', 'شقة': 'شقق', 'عمارة': 'عمارات', 'بيت': 'بيوت', 'مزرعة': 'مزارع', 'استوديو': 'استوديوهات' };
const landItems = (items, a) => items.filter((p) => p.city === a.city && (!a.area || p.area === a.area) && (!a.type || p.type === a.type));
/** العنوان من الأنواع المعروضة فعلاً، والنص من الأسعار والمساحات المكتوبة في الإعلانات */
function landHead(list, a, s) {
  const n = new Map(); list.forEach((p) => n.set(p.type, (n.get(p.type) || 0) + 1));
  const kinds = (a.type ? [a.type] : [...n].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k]) => k)).map((k) => PLURAL[k] || k), place = [a.area, a.city].filter(Boolean).join('، ');
  const range = (v, u) => { const lo = Math.min(...v), hi = Math.max(...v); return lo === hi ? `${formatAmount(lo)} ${u}` : `من ${formatAmount(lo)} إلى ${formatAmount(hi)} ${u}`; };
  const prices = list.map((p) => p.price).filter(Boolean), sizes = list.map((p) => p.sizes[0]?.value).filter(Boolean);
  return { title: `${kinds.join(' و') || 'عقارات'} للبيع في ${place}`, text: [`${countText(list.length)} للبيع في ${place}`, prices.length && `السعر ${range(prices, s.currency)}`, sizes.length && `المساحة ${range(sizes, 'م²')}`].filter(Boolean).join('. ') + '. قارن التفاصيل واستفسر على واتساب.' };
}
const landName = (x) => `${x.type ? PLURAL[x.type] || x.type : 'عقارات'} ${x.area || x.city}`;
/** روابط لصفحات أخرى: نفس المدينة أولاً ثم باقي المدن */
function landLinks(plan, a, root) {
  const L = plan.filter((x) => x.path !== a?.path && (!a || x.city === a.city || !(x.area || x.type))); if (!L.length) return '';
  return `<nav class="around" aria-label="تصفح حسب المنطقة"><h2>تصفح حسب المنطقة</h2><ul>${L.map((x) => `<li><a href="${root}${encodeURI(x.path)}">${esc(landName(x))} <small>(${x.n})</small></a></li>`).join('')}</ul></nav>`;
}
/** تصغير الصورة وحذف بيانات الموقع الجغرافي منها، وحساب بصمة 64 بت لكشف الصور المكررة */
async function prepare(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(`تعذر فتح الصورة ${file.name}. استخدم JPG أو PNG.`)); i.src = url; });
    const k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    const s = document.createElement('canvas'); s.width = 9; s.height = 8; const y = s.getContext('2d', { willReadFrequently: true }); y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, 9, 8); const d = y.getImageData(0, 0, 9, 8).data, g = (i) => d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
    let h = ''; for (let r = 0; r < 8; r++) for (let n = 0; n < 8; n += 4) { let v = 0; for (let b = 0; b < 4; b++) v = v * 2 + (g(r * 9 + n + b) < g(r * 9 + n + b + 1) ? 1 : 0); h += v.toString(16); }
    return { data: c.toDataURL('image/jpeg', 0.82), hash: h, name: file.name };
  } finally { URL.revokeObjectURL(url); }
}

/** عداد الزيارات: معرف عشوائي للجهاز بلا أي بيانات شخصية. لا يُحسب مدير المنصة، ويمكن الإيقاف بـ ?notrack=1 */
(() => {
  try {
    const q = new URLSearchParams(location.search), L = localStorage, S = sessionStorage;
    if (q.get('notrack') === '1') L.setItem('aqar_notrack', '1');
    if (!CFG.api || L.getItem('aqar_notrack') || L.getItem('aqar_token') || S.getItem('aqar_token') || navigator.webdriver || /bot|crawl|spider|facebookexternalhit|preview/i.test(navigator.userAgent)) return;
    let v = L.getItem('aqar_visitor'); if (!v) { v = [...crypto.getRandomValues(new Uint8Array(16))].map((n) => (n % 36).toString(36)).join(''); L.setItem('aqar_visitor', v); }
    let src = S.getItem('aqar_src');
    if (!src) {
      const h = document.referrer ? new URL(document.referrer).hostname : '', from = [['facebook', /(^|\.)(facebook|fb|messenger)\.(com|me)$/], ['google', /(^|\.)google\./], ['whatsapp', /(^|\.)(whatsapp\.com|wa\.me)$/], ['youtube', /(^|\.)(youtube\.com|youtu\.be)$/], ['instagram', /(^|\.)instagram\.com$/], ['tiktok', /(^|\.)tiktok\.com$/]].find(([, r]) => r.test(h));
      src = from ? from[0] : q.has('fbclid') ? 'facebook' : h && h !== location.hostname ? 'other' : 'direct'; S.setItem('aqar_src', src);
    }
    const code = document.body.dataset.code || q.get('code') || '', page = /\/sell\//.test(location.pathname) ? 'sell' : /\/for-sale\//.test(location.pathname) ? 'area' : code ? 'property' : 'home';
    navigator.sendBeacon(CFG.api, new Blob([JSON.stringify({ action: 'hit', v, page, code: page === 'property' ? code : '', src })], { type: 'text/plain;charset=utf-8' }));
  } catch { /* التخزين مغلق: لا يُحسب */ }
})();

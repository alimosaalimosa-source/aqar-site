// admin.js — لوحة التحكم. كل عملية تُفحص على الخادم؛ هذا الملف للعرض فقط.
{
  let D = null, view = 'home', running = false; const F = { q: '', publish: '', status: '', type: '', city: '', page: 100 }; let kind = 'cities';
  const TK = 'aqar_token', token = () => { try { return localStorage.getItem(TK) || sessionStorage.getItem(TK) || ''; } catch { return ''; } };
  const forget = () => { try { localStorage.removeItem(TK); sessionStorage.removeItem(TK); } catch { /* التخزين مغلق */ } };
  const C = () => D.constants, setting = (k) => D.settings.find((s) => s.key === k)?.value ?? '', act = (k) => D.lookups[k].filter((r) => r.name && !/^لا$/.test(r.active)).sort((a, b) => (a.order || 999) - (b.order || 999));
  const opt = (names, v, first) => (first != null ? `<option value="">${first}</option>` : '') + [...new Set([...names, ...(v && !names.includes(v) ? [v] : [])])].map((n) => `<option${n === v ? ' selected' : ''}>${esc(n)}</option>`).join('');
  const money = (n) => (n > 0 ? formatAmount(n) : '');
  let tt; function toast(m, bad) { $('toast').textContent = m; $('toast').className = bad ? 'on bad' : 'on'; clearTimeout(tt); tt = setTimeout(() => { $('toast').className = ''; }, bad ? 7000 : 3000); }

  async function api(action, body = {}, again = false) {
    if (!CFG.api) throw new Error('الموقع غير مربوط بالخادم بعد (apiUrl فارغ).');
    let j;
    // text/plain يمنع طلب preflight الذي لا يدعمه Apps Script
    try { const r = await fetch(CFG.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, token: token(), ...body }) }); j = await r.json(); }
    catch { throw Object.assign(new Error('انقطع الاتصال قبل وصول الرد. حدّث الصفحة وتأكد هل تم الحفظ قبل إعادة المحاولة.'), { code: 'NET' }); }
    if (!j.ok) { if (j.code === 'AUTH') { forget(); $('dlg').close(); login(j.message); } throw Object.assign(new Error(j.message), { code: j.code, extra: j.extra }); }
    // Apps Script يرد أحياناً ببيانات الزوار بدل رد العملية: القراءة تُعاد مرة، وغيرها يُعامل كرد لم يصل
    if (j.data?.items && j.data.lookups && !Array.isArray(j.data.settings)) {
      if (action === 'load' && !again) return api(action, body, true);
      throw Object.assign(new Error('وصل رد غير متوقع من الخادم. حدّث الصفحة وتأكد هل تم الحفظ قبل إعادة المحاولة.'), { code: 'NET' });
    }
    return j.data;
  }
  /** يعطل الزر أثناء العملية ويعرض الخطأ */
  async function busy(btn, fn) { const t = btn?.textContent; if (btn) { btn.disabled = true; btn.textContent = 'لحظة...'; } try { return await fn(); } catch (e) { toast(e.message, true); return undefined; } finally { if (btn) { btn.disabled = false; btn.textContent = t; } } }
  function login(msg = '') { $('app').hidden = true; $('login').hidden = false; $('loginMsg').textContent = msg; $('user').focus(); }
  $('login').addEventListener('submit', (e) => {
    e.preventDefault(); busy(e.submitter, async () => {
      try { const r = await api('login', { username: $('user').value, password: $('pass').value, remember: $('remember').checked }); ($('remember').checked ? localStorage : sessionStorage).setItem(TK, r.token); $('pass').value = ''; await load(); }
      catch (x) { $('loginMsg').textContent = x.message; }
    });
  });
  $('logout').onclick = () => { forget(); D = null; login(); };
  async function load() { D = await api('load'); $('login').hidden = true; $('app').hidden = false; draw(); Object.keys(JOBS).forEach((k) => showJob(k)); if (D.run?.active && !running) showRun(D.run, 'تحديث لم يكتمل. اضغط «البحث العادي» لاستكماله.'); }
  const reload = () => load().catch((e) => toast(e.message, true));

  // ---------- التنقل ----------
  const openAds = () => D.ads.filter((a) => [C().stages.review, C().stages.dup].includes(a.stage)), inReview = () => D.props.filter((p) => p.publish === C().publish.review);
  const VIEWS = { home: ['الرئيسية', home], props: ['العقارات', props], review: ['المراجعة', review], import: ['الاستيراد', imports], facebook: ['Facebook', fbPage], video: ['مصادر الفيديو', videoPage], lists: ['القوائم', lists], settings: ['الإعدادات', settings] };
  function draw() {
    view = VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'home'; $('who').textContent = setting('platform_name'); document.title = `لوحة التحكم | ${setting('platform_name')}`; const n = openAds().length + inReview().length;
    $('nav').innerHTML = Object.entries(VIEWS).map(([k, [t]]) => `<a href="#${k}"${k === view ? ' aria-current="page"' : ''}>${t}${k === 'review' && n ? `<i>${n}</i>` : ''}</a>`).join(''); VIEWS[view][1]();
  }
  addEventListener('hashchange', () => D && draw());
  $('view').addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do]?.(b, b.dataset.v); });
  const DO = {};

  // ---------- الرئيسية ----------
  const bars = (rows) => { const m = Math.max(1, ...rows.map((r) => r[1])); return `<div class="bars">${rows.map(([k, n]) => `<div><span>${esc(k)}</span><span><u style="width:${(n / m) * 100}%"></u></span><b>${n}</b></div>`).join('') || '<p class="empty">لا توجد بيانات</p>'}</div>`; };
  const tally = (list, k) => { const o = {}; list.forEach((p) => { const v = p[k] || 'غير محدد'; o[v] = (o[v] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
  let VIS = null;
  const visHtml = () => { const v = VIS, t = (x, n) => `<span><b>${x.visitors}</b>${n}<br><small class="muted">${x.views} مشاهدة</small></span>`; return !v ? '<p class="muted">جارٍ تحميل عداد الزوار</p>' : v.error ? `<p class="issues">تعذر تحميل عداد الزوار: ${esc(v.error)}</p>` : !v.all.views ? '<p class="muted">لم تُسجل زيارات بعد. زياراتك من هذا المتصفح لا تُحسب.</p>' : `<div class="stats">${t(v.today, 'زائر اليوم')}${t(v.week, 'آخر 7 أيام')}${t(v.month, 'آخر 30 يوماً')}${t(v.all, `منذ ${esc(v.first)}`)}</div><div class="cols" style="margin-top:16px"><div><h3>الزوار يومياً</h3>${bars(v.days.map(([d, n]) => [d.slice(5), n]))}</div><div><h3>من أين جاءوا (30 يوماً)</h3>${bars(v.sources)}</div><div><h3>أكثر العقارات مشاهدة (30 يوماً)</h3>${bars(v.codes)}</div></div><p class="muted small">زيارات واتساب تظهر غالباً «مباشر»، لأن التطبيق لا يذكر نفسه.</p>`; };
  const visHead = () => `<div class="acts" style="margin:0 0 10px;align-items:center"><h3 style="margin:0">زوار الموقع</h3><button class="btn ghost sm" data-do="visits">تحديث العدد</button>${VIS?.at ? `<small class="muted">آخر تحديث ${VIS.at}</small>` : ''}</div>`;
  DO.visits = (b) => busy(b, () => loadVisits(true));
  async function loadVisits(fresh) { try { VIS = await api('visits', { fresh: fresh === true }); VIS.at = new Date().toTimeString().slice(0, 5); } catch (e) { VIS = { error: e.message }; } if ($('visits')) $('visits').innerHTML = `${visHead()}${visHtml()}`; }
  function home() {
    const pub = setting('public_statuses').split(/[,،]/).map((x) => x.trim()), L = D.props.filter((p) => p.publish === C().publish.live && pub.includes(p.shownStatus) && act('cities').some((c) => c.name === p.city)), conf = L.filter((p) => p.status === 'متاح' && p.shownStatus === 'غير مؤكد'), warn = [];
    if (!waNumber(setting('whatsapp_number'))) warn.push('اكتب رقم WhatsApp في <a href="#settings">الإعدادات</a> حتى يظهر زر الاستفسار للعملاء.');
    if (D.props.some((p) => p.demo === 'نعم')) warn.push('توجد عقارات تجريبية. احذفها من قائمة «المنصة» في الشيت قبل الإعلان عن الموقع.');
    if (!D.ai.key) warn.push('التحليل يعمل بالقواعد فقط. لتفعيل الذكاء الاصطناعي اكتب مفتاح Claude أو Gemini في ورقة AI Settings في الشيت، الخانة video_api_key.');
    const types = act('types').map((t) => { const x = L.filter((p) => p.type === t.name && p.price > 0).map((p) => p.price).sort((a, b) => a - b); return x.length ? `<tr><td>${esc(t.name)}</td><td class="n">${x.length}</td><td class="n">${money(x[0])}</td><td class="n">${money((x[(x.length - 1) >> 1] + x[x.length >> 1]) / 2)}</td><td class="n">${money(x.at(-1))}</td></tr>` : ''; }).join('');
    $('view').innerHTML = `${opsPanel()}<div class="panel" id="visits">${visHead()}${visHtml()}</div>${warn.length ? `<div class="panel">${warn.map((w) => `<p>${w}</p>`).join('')}</div>` : ''}
      <div class="panel stats"><a href="#props"><b>${L.length}</b>ظاهر على الموقع</a><a class="${inReview().length ? 'hot' : ''}" href="#review"><b>${inReview().length}</b>عقار ينتظر النشر</a><a class="${openAds().length ? 'hot' : ''}" href="#review"><b>${openAds().length}</b>إعلان يحتاج مراجعة</a><a class="${conf.length ? 'hot' : ''}" href="#props" data-do="stale"><b>${conf.length}</b>انتهت صلاحيته</a><span><b>${L.filter((p) => !p.images.length).length}</b>ظاهر بدون صور</span></div>
      <div class="cols"><div class="panel"><h3>الظاهر حسب النوع</h3>${bars(tally(L, 'type'))}</div><div class="panel"><h3>الظاهر حسب المدينة</h3>${bars(tally(L, 'city'))}</div><div class="panel"><h3>كل العقارات حسب الحالة</h3>${bars(tally(D.props, 'shownStatus'))}</div></div>
      <div class="panel wrap"><h3>أسعار الظاهر على الموقع (${esc(setting('currency'))})</h3><table class="t"><thead><tr><th>النوع<th>العدد<th>الأقل<th>الأوسط<th>الأعلى</tr></thead><tbody>${types}</tbody></table></div>
      <p class="muted">آخر مزامنة ناجحة: ${esc(setting('last_sync') || 'لم تتم بعد')}. آخر تحديث للبحث: ${esc(D.logs[0] ? `${D.logs[0].date} ${D.logs[0].time} (${D.logs[0].status})` : 'لم يتم بعد')}.</p>`;
    loadVisits();
  }
  // ---------- البحث الثلاثي: كل زر مستقل ولا يشغل غيره ----------
  const V = () => D.video, usd = (n) => `$${(+n || 0).toFixed(n > 0 && n < 0.1 ? 4 : 2)}`;
  const JOBS = {
    video: { t: 'البحث بالذكاء الاصطناعي في الفيديوهات', key: 'run', start: 'startVideo', step: 'stepVideo', pause: 'pauseVideo', on: false },
    fb: { t: 'Search Posts & Photos', key: 'fb', start: 'startFacebook', step: 'stepFacebook', pause: 'pauseFacebook', on: false },
    disc: { t: 'اكتشاف وتحديث مصادر الفيديوهات', key: 'disc', start: 'startDiscovery', step: 'stepDiscovery', pause: 'pauseDiscovery', on: false }
  };
  const jobName = (k, r) => (k !== 'video' || !r.platform ? JOBS[k].t : r.platform === 'YouTube' ? 'بحث يوتيوب بالكلمات' : 'Search Videos');
  const tile = (n, t, hot, href) => `<${href ? `a href="#${href}"` : 'span'} class="${hot && n ? 'hot' : ''}"><b>${typeof n === 'number' ? formatAmount(n) || 0 : esc(n)}</b>${t}</${href ? 'a' : 'span'}>`;
  const homeTiles = (s) => tile(s.total, 'عقار مستخرج') + tile(s.text, 'من النصوص') + tile(s.image, 'من الصور') + tile(s.video, 'من الفيديوهات') + tile(s.dups, 'تكرار مكتشف', 1, 'review') + tile(s.sources, 'مصدر فيديو', 0, 'video') + tile(s.on, 'مصدر مفعل', 0, 'video') + tile(s.off, 'مصدر غير مفعل', 0, 'video') + tile(s.videos, 'فيديو مكتشف') + tile(s.analysed, 'فيديو محلل') + tile(s.waiting, 'فيديو منتظر') + tile(s.failed, 'فيديو فشل', 1, 'video');
  const srcTiles = (s) => tile(s.sources, 'إجمالي المصادر') + tile(s.on, 'مفعل') + tile(s.off, 'غير مفعل') + tile(s.recent, 'أضيف خلال 7 أيام') + tile(s.videos, 'فيديو مكتشف') + tile(s.analysed, 'فيديو محلل') + tile(s.waiting, 'منتظر') + tile(s.failed, 'فشل', 1) + tile(usd(s.monthCost), 'تكلفة تقديرية هذا الشهر');
  const refreshTiles = () => { if ($('homeTiles')) $('homeTiles').innerHTML = homeTiles(V().stats); if ($('srcTiles')) $('srcTiles').innerHTML = srcTiles(V().stats); if ($('fbTiles')) $('fbTiles').innerHTML = fbTiles(V().stats.fb); if ($('opsRows')) $('opsRows').innerHTML = opsRows(); };
  function opsRows() {
    const n = D.logs[0], v = V().run, d = V().disc, r = (t, at, st, fresh, err) => `<tr><td>${t}</td><td class="n">${esc(at || 'لم تتم بعد')}</td><td>${esc(st || '')}</td><td class="n">${fresh ?? ''}</td><td class="issues">${esc(err || '')}</td></tr>`;
    return r('البحث العادي', n && `${n.date} ${n.time}`, n?.status, n?.fresh, n?.errors) + r('البحث في الفيديوهات', v?.startedAt, v?.status, v && v.ready + v.review + v.dups, v?.errors.join('، ')) + r('منشورات فيسبوك', V().fb?.startedAt, V().fb?.status, V().fb?.fresh, V().fb?.errors.join('، ')) + r('تحديث مصادر الفيديو', d?.startedAt, d?.status, d?.fresh, d?.errors.join('، '));
  }
  const opsPanel = () => `<div class="panel"><h3>البحث عن عقارات</h3><div class="acts three"><button class="btn" data-do="runNormal">البحث العادي</button><button class="btn" data-do="job" data-v="video">البحث بالذكاء الاصطناعي في الفيديوهات</button><button class="btn ghost" data-do="job" data-v="disc">اكتشاف وتحديث مصادر الفيديوهات</button><a class="btn ghost" href="#facebook">البحث في فيسبوك</a></div><p class="muted">كل زر يعمل وحده. النتائج كلها تدخل نفس قائمة العقارات وتنتظر مراجعتك، ولا يعمل بحث الفيديو أو الاكتشاف في الخلفية.</p></div>
    <div class="panel stats" id="homeTiles">${homeTiles(V().stats)}</div><div class="panel wrap"><h3>آخر العمليات</h3><table class="t"><thead><tr><th>العملية<th>آخر تشغيل<th>الحالة<th>نتائج جديدة<th>الأخطاء</tr></thead><tbody id="opsRows">${opsRows()}</tbody></table></div>`;
  DO.runNormal = () => runNow();
  function showJob(k) {
    const j = JOBS[k], r = V()[j.key], id = 'job_' + k; let el = $(id);
    if (!r || (!j.on && !r.active && !r.paused && !j.seen)) { el?.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = id; el.className = 'progress'; $('jobs').append(el); }
    const info = k === 'fb' ? `قُرئ ${r.got} منشور، جديد ${r.fresh}، مسجل من قبل ${r.known}، صور ${r.photos}، منشورات فيديو ${r.videos}، غير عقاري ${r.skipped}${r.own ? `، إعلانات موقعنا ${r.own}` : ''}. عقارات: جاهز ${r.ready}، للمراجعة ${r.review}، مكرر ${r.dups}. مصادر نجحت ${r.okSrc}، فشلت ${r.badSrc}` : k === 'video' ? `فيديوهات جديدة ${r.fresh}، حُلل ${r.done}${r.total ? ` من ${r.total}` : ''}، مستبعد ${r.skipped}، فشل ${r.failed}. عقارات: جاهز ${r.ready}، للمراجعة ${r.review}، مكرر ${r.dups}. توكن ${formatAmount(r.tokensIn + r.tokensOut) || 0}، تكلفة تقديرية ${usd(r.cost)}` : `قنوات وُجدت ${r.found}، أضيف ${r.fresh}، مسجل من قبل ${r.known}، غير مناسب ${r.skipped}`;
    el.innerHTML = `<div class="ptext"><b>${jobName(k, r)}: ${esc(r.active ? `${r.now || 'جارية'} ${r.percent}%` : r.status)}</b><span>${info}</span>${r.errors.length ? `<span class="issues">${esc(r.errors.join('. '))}</span>` : ''}<span class="acts" style="margin:0">${j.on ? `<button class="btn ghost sm" data-job="pause" data-k="${k}"${j.stop ? ' disabled' : ''}>${j.stop ? 'يتوقف بعد الخطوة الحالية' : 'إيقاف مؤقت'}</button>` : r.active || r.paused ? `<button class="btn sm" data-job="go" data-k="${k}">استكمال</button>` : `<button class="link" data-job="hide" data-k="${k}">إغلاق</button>`}</span></div><div class="pbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${r.percent}" aria-label="${j.t}"><i style="width:${r.percent}%"></i></div>`;
  }
  $('jobs').addEventListener('click', (e) => { const b = e.target.closest('[data-job]'); if (!b) return; const k = b.dataset.k, j = JOBS[k]; if (b.dataset.job === 'go') runJob(k); else if (b.dataset.job === 'hide') { j.seen = false; showJob(k); } else { j.stop = true; showJob(k); api(j.pause).catch((x) => { j.stop = false; toast(x.message, true); }); } });
  /** first: دالة بدء بديلة (إعادة تحليل فيديو واحد) */
  async function runJob(k, first) {
    const j = JOBS[k]; if (j.on) return; j.on = true; j.seen = true; j.stop = false;
    try {
      V()[j.key] = (await (first ? first() : api(j.start))).run; showJob(k); let miss = 0;
      while (V()[j.key].active && !j.stop) {
        try { const d = await api(j.step), was = V()[j.key]; V()[j.key] = d.run; V().stats = d.stats; miss = 0; showJob(k); refreshTiles(); if (/^انتظار/.test(d.run.now) && was.now === d.run.now) await sleep(4000); }
        catch (e) { if (['AUTH', 'INVALID', 'SETUP'].includes(e.code) || ++miss > 4) throw e; await sleep(2000 * miss); }
      }
      if (j.stop) V()[j.key] = (await api(j.pause)).run;
    } catch (e) { toast(e.message, true); if (!V()?.[j.key]) j.seen = false; }
    j.on = false; j.stop = false; if (!D) return;
    try { const x = await api('load'); Object.assign(D, x); if (['home', 'video', 'facebook', 'review', 'props'].includes(view) && !$('dlg').open) draw(); } catch (e) { toast(e.message, true); }
    showJob(k); const r = V()[j.key]; if (r && !r.active) toast(r.paused ? 'توقف مؤقتاً. اضغط «استكمال» للمتابعة.' : `${jobName(k, r)}: ${r.status}`, /خطأ|لم تُجلب/.test(r.status));
  }
  DO.job = (b, k) => {
    if (k === 'disc' && !V().settings.keys.youtube_api_key.set) return openFb(); // بدون مفتاح YouTube: البحث في فيسبوك فقط
    if (JOBS[k].on) return toast('العملية تعمل بالفعل.');
    if (k === 'video' && !V().run?.paused) {
      const s = V().settings.values, on = V().stats.on, max = +s.max_videos_per_run.value || 10, sec = +s.max_video_seconds.value || 300, rate = /high/i.test(s.media_resolution.value) ? 300 : 100, top = max * ((sec * rate + 3500) * (V().settings.ai?.input || 0) + 3000 * (V().settings.ai?.output || 0)) / 1e6;
      if (!V().settings.ai) return toast('اكتب مفتاح Gemini أو Claude في ورقة AI Settings، الخانة video_api_key.', true);
      if (!on) return toast('لا يوجد مصدر مفعل. فعّل مصدراً من صفحة «مصادر الفيديو».', true);
      if (!confirm(`سيُفحص ${on} مصدر مفعل، ويُحلل بالذكاء الاصطناعي ${max} فيديو على الأكثر.\nالتكلفة التقديرية القصوى: ${usd(top)} بنموذج ${V().settings.ai.model}.\n\nأبدأ؟`)) return;
    }
    runJob(k);
  };

  // ---------- إدارة مصادر الفيديوهات ----------
  const VF = { q: '', status: '', platform: '', sort: 'new', sel: new Set(), vstatus: '' }, isOn = (s) => s.status === 'Active';
  const VSTAT = { Discovered: ['مكتشف', ''], Pending: ['منتظر', ''], Processing: ['قيد التحليل', 'y'], Completed: ['مكتمل', 'g'], Failed: ['فشل', 'r'], Skipped: ['مستبعد', ''], 'Requires Review': ['يحتاج مراجعة', 'y'] };
  const ext = (u, t) => (/^https?:\/\//.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>` : '');
  function videoPage() {
    const k = V().settings.keys, key = (n, t, need) => `<li>${t}: <b>${k[n].set ? 'مكتوب' : need ? 'غير مكتوب' : 'غير مكتوب (اختياري)'}</b>${k[n].updated ? ` <span class="muted">آخر تغيير ${esc(k[n].updated)}</span>` : ''}</li>`;
    $('view').innerHTML = `<div class="bar"><h2>إدارة مصادر الفيديوهات <span class="muted" dir="ltr">Video Sources Management</span></h2></div>
      <div class="acts three" style="margin:0 0 16px"><button class="btn sm" data-do="ytWords">بحث يوتيوب بالكلمات</button><button class="btn sm" data-do="job" data-v="disc">اكتشاف وتحديث مصادر الفيديوهات</button><button class="btn sm" data-do="job" data-v="video">البحث بالذكاء الاصطناعي في الفيديوهات</button><button class="btn ghost sm" data-do="addSource">إضافة مصدر برابط</button><button class="btn ghost sm" data-do="addVideo">إضافة فيديو</button></div>
      <div class="panel" id="fb">${fbPanel()}</div>
      <div class="panel stats" id="srcTiles">${srcTiles(V().stats)}</div>
      <div class="filters"><input id="v_q" type="search" aria-label="بحث بالاسم أو المنصة" placeholder="بحث بالاسم أو المنصة" value="${esc(VF.q)}"><select id="v_status" aria-label="الحالة"><option value="">الكل</option><option value="on"${VF.status === 'on' ? ' selected' : ''}>مفعل</option><option value="off"${VF.status === 'off' ? ' selected' : ''}>غير مفعل</option></select><select id="v_platform" aria-label="المنصة">${opt([...new Set(V().sources.map((s) => s.platform))], VF.platform, 'كل المنصات')}</select><select id="v_sort" aria-label="الترتيب">${[['new', 'الأحدث اكتشافاً'], ['old', 'الأقدم اكتشافاً'], ['score', 'الأعلى ارتباطاً'], ['name', 'الاسم']].map(([v, t]) => `<option value="${v}"${v === VF.sort ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="panel wrap" id="slist"></div>
      <div class="bar"><h2>الفيديوهات</h2><select id="v_vstatus" aria-label="حالة الفيديو" style="width:auto"><option value="">كل الحالات</option>${Object.entries(VSTAT).map(([v, [t]]) => `<option value="${v}"${v === VF.vstatus ? ' selected' : ''}>${t}</option>`).join('')}</select></div><div class="panel wrap" id="vlist"></div>
      <h2>إعدادات البحث والتكلفة</h2><form class="panel" id="vset"><ul>${key('video_api_key', `مفتاح الذكاء الاصطناعي (Gemini أو Claude)${V().settings.ai ? `، النوع: ${V().settings.ai.kind === 'claude' ? 'Claude' : 'Gemini'}، النموذج: ${esc(V().settings.ai.model)}` : ''}`, 1)}${key('youtube_api_key', 'مفتاح YouTube Data API')}${key('facebook_token', 'رمز Meta لفيسبوك')}</ul><p class="muted">المفاتيح تُكتب في ورقة AI Settings في الشيت فقط، ولا تظهر هنا أبداً.</p>${keyTest()}<div class="fields">${Object.entries(V().settings.values).filter(([n]) => VSET[n]).map(([n, x]) => `<label class="${n === 'discovery_keywords' ? 'full' : ''}">${VSET[n]}${n === 'discovery_keywords' ? `<textarea data-vs="${n}" style="min-height:70px">${esc(x.value)}</textarea>` : n === 'media_resolution' ? `<select data-vs="${n}">${opt(['low', 'high'], x.value)}</select>` : `<input type="text" data-vs="${n}" value="${esc(x.value)}"${/model|provider/.test(n) ? ' dir="ltr"' : ' inputmode="decimal"'}>`}<span class="muted" style="font-weight:400">${esc(x.help)}</span></label>`).join('')}</div><div class="acts"><button class="btn sm">حفظ</button></div></form>
      <h2>سجل عمليات الفيديو والاكتشاف</h2><div class="panel wrap"><p>إجمالي الاستهلاك المسجل: ${formatAmount(V().stats.tokensIn) || 0} توكن داخل، ${formatAmount(V().stats.tokensOut) || 0} خارج، بتكلفة تقديرية ${usd(V().stats.cost)}.</p><table class="t"><thead><tr><th>الوقت<th>العملية<th>المصادر<th>جديد<th>مسجل من قبل<th>للمراجعة<th>مكرر<th>عقارات جاهزة<th>الحالة</tr></thead><tbody>${D.vlogs.map((l) => `<tr><td class="n">${esc(l.date)} ${esc(l.time)}</td><td>${esc(l.kind)}</td><td>${esc(l.source)}</td>${['fresh', 'known', 'review', 'dups', 'ready'].map((c) => `<td class="n">${esc(l[c])}</td>`).join('')}<td>${esc(l.status)}${l.errors ? `<br><span class="issues">${esc(l.errors)}</span>` : ''}</td></tr>`).join('') || '<tr><td colspan="9" class="empty">لا توجد عمليات بعد.</td></tr>'}</tbody></table></div>`;
    ['q', 'status', 'platform', 'sort'].forEach((n) => $('v_' + n).addEventListener('input', () => { VF[n] = $('v_' + n).value; slist(); })); $('v_vstatus').onchange = () => { VF.vstatus = $('v_vstatus').value; vlist(); };
    $('vset').onsubmit = (e) => { e.preventDefault(); const v = {}; $('vset').querySelectorAll('[data-vs]').forEach((x) => { v[x.dataset.vs] = x.value; }); busy(e.submitter, async () => { D.video = (await api('saveVideoSettings', { values: v })).video; videoPage(); toast('تم الحفظ'); }); };
    fbLinks(); ['f_city', 'f_word'].forEach((n) => $(n).addEventListener('input', () => { FB[n] = $(n).value; fbLinks(); }));
    slist(); vlist();
  }
  // ---------- Facebook Sources: صفحات يحددها المدير، تُقرأ عبر Meta Graph API على الخادم ----------
  const fbTiles = (s) => tile(s.on, 'مصدر مفعل') + tile(s.bad, 'مصدر فشل الوصول إليه', 1) + tile(s.posts, 'منشور مسجل') + tile(s.photos, 'صورة') + tile(s.videos, 'فيديو') + tile(s.found, 'عقار مستخرج') + tile(s.dups, 'نتيجة مكررة', 1, 'review') + tile(s.review, 'تحتاج مراجعة', 1, 'review');
  function fbPage() {
    const set = V().settings.keys.facebook_token.set, rows = V().sources.filter((s) => s.platform === 'Facebook'), logs = D.vlogs.filter((l) => /فيسبوك/.test(`${l.kind} ${l.source}`)), last = logs[0], A = C().access;
    const when = (v) => esc(String(v || '').slice(0, 16)) || 'لم يتم';
    $('view').innerHTML = `<div class="bar"><h2><span dir="ltr">Facebook Sources</span></h2></div>
      <div class="panel"><div class="acts" style="margin:0 0 10px"><button class="btn" dir="ltr" data-do="fbPosts"${set ? '' : ' disabled'}>Search Posts &amp; Photos</button><button class="btn" dir="ltr" data-do="fbVideos"${set ? '' : ' disabled'}>Search Videos</button><button class="btn ghost" data-do="addFb">إضافة مصدر</button></div>
        ${set ? `<p>رمز Meta محفوظ على الخادم.${last ? ` آخر بحث: ${esc(last.date)} ${esc(last.time)}، ${esc(last.status)}.` : ' لم يتم أي بحث بعد.'}</p>` : '<p class="issues">البحث متوقف: لا يوجد رمز Meta. احفظه من الشيت: قائمة «المنصة» ثم «رمز Meta لفيسبوك».</p>'}
        <p class="muted">يُقرأ الجديد فقط من المصادر المفعلة، وكل نتيجة تنتظر مراجعتك قبل النشر. يمكنك إغلاق الصفحة أثناء البحث، فيكمل على الخادم.</p></div>
      <div class="panel stats" id="fbTiles">${fbTiles(V().stats.fb)}</div>
      <div class="panel wrap" id="flist">${rows.length ? `<table class="t"><thead><tr><th>الحالة<th>المصدر<th>النوع<th>الوصول<th>آخر بحث<th>النتائج<th></tr></thead><tbody>${rows.map((s) => `<tr><td class="n"><button class="sw" role="switch" aria-checked="${isOn(s)}" aria-label="تفعيل ${esc(s.name)}" data-do="fbToggle" data-v="${esc(s.id)}"><i></i></button> ${isOn(s) ? 'مفعل' : 'متوقف'}</td><td><b>${esc(s.name)}</b><br>${ext(s.url, 'فتح المصدر')}${s.errorLog ? `<details class="small"><summary>سجل الأخطاء (${String(s.errorLog).split('\n').length})</summary><span style="white-space:pre-line">${esc(s.errorLog)}</span></details>` : ''}</td><td>${esc(s.kind)}</td><td><span class="tag ${s.access === A.ok ? 'g' : s.access === A.no ? 'r' : ''}">${esc(s.access || A.none)}</span>${s.lastError ? `<br><span class="issues small">${esc(s.lastError)}</span>` : s.perms ? `<br><span class="muted small">${esc(s.perms)}</span>` : ''}</td><td class="n small">المنشورات: ${when(s.lastPosts)}<br>الفيديوهات: ${when(s.lastVideos)}</td><td class="n small">${esc(s.posts || 0)} منشور<br>${esc(s.videos || 0)} فيديو</td><td class="n"><button class="btn ghost sm" data-do="fbTest" data-v="${esc(s.id)}">اختبار الوصول</button> <button class="link" data-do="fbDelete" data-v="${esc(s.id)}">حذف</button></td></tr>`).join('')}</tbody></table>` : '<p class="empty">لا توجد مصادر. اضغط «إضافة مصدر» واكتب رابط صفحة تنشر عقارات.</p>'}</div>
      <h2>سجل عمليات البحث</h2><div class="panel wrap"><table class="t"><thead><tr><th>الوقت<th>العملية<th>المصادر<th>اكتُشف<th>جديد<th>صور<th>فيديوهات<th>مكرر<th>للمراجعة<th>جاهز<th>الحالة</tr></thead><tbody>${logs.map((l) => `<tr><td class="n">${esc(l.date)} ${esc(l.time)}</td><td>${esc(l.kind)}</td><td>${esc(l.source)}</td>${['found', 'fresh', 'photos', 'videos', 'dups', 'review', 'ready'].map((c) => `<td class="n">${esc(l[c])}</td>`).join('')}<td>${esc(l.status)}${l.errors ? `<br><span class="issues small">${esc(l.errors)}</span>` : ''}</td></tr>`).join('') || '<tr><td colspan="11" class="empty">لا توجد عمليات بعد.</td></tr>'}</tbody></table></div>`;
  }
  const fbGo = (k, first) => { if (JOBS[k].on) return toast('العملية تعمل بالفعل.'); if (!V().stats.fb.on) return toast('لا يوجد مصدر فيسبوك مفعل. فعّل مصدراً أولاً.', true); runJob(k, first); };
  DO.fbPosts = () => fbGo('fb');
  DO.fbVideos = () => {
    if (!V().settings.ai) return toast('بحث الفيديو يحتاج مفتاح Gemini أو Claude في ورقة AI Settings، الخانة video_api_key.', true);
    if (confirm(`سيُحلل ${+V().settings.values.max_videos_per_run.value || 10} فيديو على الأكثر من مصادر فيسبوك المفعلة، بنموذج ${V().settings.ai.model}. أبدأ؟`)) fbGo('video', () => api('startVideo', { platform: 'Facebook' }));
  };
  DO.ytWords = () => {
    const s = V().settings; if (JOBS.video.on) return toast('العملية تعمل بالفعل.');
    if (!s.keys.youtube_api_key.set) return toast('اكتب مفتاح YouTube في ورقة AI Settings، الخانة youtube_api_key.', true);
    if (s.ai?.kind !== 'gemini') return toast('تحليل فيديوهات يوتيوب يحتاج مفتاح Gemini في ورقة AI Settings، الخانة video_api_key.', true);
    if (confirm(`سيُبحث في يوتيوب بكلمات البحث مع مدن المنصة، ويُحلل ${+s.values.max_videos_per_run.value || 10} فيديو على الأكثر بنموذج ${s.ai.model}. أبدأ؟`)) runJob('video', () => api('startVideo', { platform: 'YouTube' }));
  };
  DO.fbToggle = async (b, id) => { b.disabled = true; try { D.video = (await api('setVideoSources', { ids: [id], active: b.getAttribute('aria-checked') !== 'true' })).video; } catch (e) { toast(e.message, true); } fbPage(); };
  DO.fbTest = (b, id) => busy(b, async () => { const r = await api('testSource', { id }); D.video = r.video; if (view === 'facebook') fbPage(); toast(r.message, !r.ok); });
  DO.fbDelete = (b, id) => { const s = V().sources.find((x) => x.id === id); if (confirm(`حذف المصدر «${s.name}» من القائمة؟ العقارات والإعلانات التي جاءت منه تبقى.`)) busy(b, async () => { D.video = (await api('deleteVideoSource', { id })).video; fbPage(); toast('حُذف المصدر'); }); };
  DO.addFb = () => { form('إضافة مصدر فيسبوك', `<label class="full" id="n_minebox" hidden>من الصفحات التي تديرها<select id="n_mine"></select></label><label class="full">رابط الصفحة<input id="n_url" type="text" dir="ltr" placeholder="https://www.facebook.com/" required></label><label>الاسم (اختياري)<input id="n_name" type="text"></label><label>نوع المصدر<select id="n_kind">${opt(['صفحة', 'حساب', 'جروب'], '', 'تلقائي')}</select></label><p class="full muted">يُضاف غير مفعل ثم يُختبر الوصول إليه. لا تتيح Meta قراءة الجروبات أو الحسابات الشخصية لأي تطبيق، فتظهر بحالة «غير متاح».</p>`, 'إضافة واختبار', async () => {
    if (!/facebook\.com/i.test($('n_url').value)) throw new Error('اكتب رابطاً من facebook.com.');
    const a = await api('addVideoSource', { url: $('n_url').value, name: $('n_name').value, kind: $('n_kind').value }); D.video = a.video; const r = await api('testSource', { id: a.id }); D.video = r.video; $('dlg').close(); draw(); toast(r.message, !r.ok);
  });
    const box = $('n_minebox'), have = new Set(V().sources.map((s) => s.extId));
    api('myPages').then(({ pages }) => { const left = pages.filter((p) => !have.has(p.id)); if (!left.length || !box.isConnected) return; $('n_mine').innerHTML = '<option value="">اختر صفحة، أو اكتب رابطاً بالأسفل</option>' + left.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join(''); box.hidden = false;
      $('n_mine').onchange = (e) => { const o = e.target.selectedOptions[0]; $('n_url').value = o.value ? 'https://www.facebook.com/' + o.value : ''; $('n_name').value = o.value ? o.text : ''; $('n_kind').value = o.value ? 'صفحة' : ''; }; }).catch(() => {});
  };
  // ---------- البحث في فيسبوك: فيسبوك لا يتيح بحثاً آلياً، فنفتح بحثه بالكلمات الجاهزة في حساب المدير ----------
  const FB = { f_city: '', f_word: '' };
  const fbWords = () => String(V().settings.values.discovery_keywords.value).split(/[،,\n]/).map((x) => x.trim()).filter(Boolean);
  const fbPanel = () => `<h3>البحث في فيسبوك وجوجل</h3><div class="fields"><label>المدينة<select id="f_city">${opt(D.lookups.cities.filter((c) => c.active !== 'لا').map((c) => c.name), FB.f_city)}</select></label><label>كلمات البحث<input id="f_word" type="text" list="f_words" value="${esc(FB.f_word || fbWords()[0] || 'شقة للبيع')}"><datalist id="f_words">${fbWords().map((w) => `<option value="${esc(w)}">`).join('')}</datalist></label></div><div class="acts" id="f_links"></div><p class="muted">تفتح النتائج في متصفحك، ولا يمكن قراءتها آلياً. انسخ رابط الفيديو المناسب ثم اضغط «إضافة فيديو»، أو رابط الصفحة ثم «إضافة مصدر برابط». الإعلانات الممولة من مكتبة إعلانات Meta الرسمية ولا تحتاج تسجيل دخول.</p>`;
  function fbLinks() {
    const q = encodeURIComponent(`${$('f_word').value.trim()} ${$('f_city').value}`.trim()), base = 'https://www.facebook.com/';
    $('f_links').innerHTML = [['فيديوهات', `${base}search/videos/?q=${q}`, 1], ['صفحات', `${base}search/pages/?q=${q}`], ['جروبات', `${base}search/groups/?q=${q}`], ['جوجل: منشورات فيسبوك', `https://www.google.com/search?q=${encodeURIComponent('site:facebook.com ')}${q}`], ['جوجل: كل المواقع', `https://www.google.com/search?q=${q}`], ['إعلانات فيديو ممولة', `${base}ads/library/?active_status=active&ad_type=all&country=EG&media_type=video&search_type=keyword_unordered&q=${q}`]].map(([t, u, main]) => `<a class="btn ${main ? '' : 'ghost '}sm" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>`).join('');
  }
  function openFb() { if (view !== 'video') location.hash = 'video'; setTimeout(() => { const p = $('fb'); if (p) { p.scrollIntoView({ block: 'center' }); $('f_word').focus(); } }, 150); }
  /** لقطات موزعة على الفيديو، بدون المتشابهة، تُحضّر في المتصفح */
  async function shotsOf(file) {
    const url = URL.createObjectURL(file), v = document.createElement('video'), out = []; v.muted = true; v.playsInline = true; v.preload = 'auto';
    const wait = (ev, go) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('timeout')), 15000); v.addEventListener(ev, () => { clearTimeout(t); ok(); }, { once: true }); v.addEventListener('error', () => { clearTimeout(t); no(new Error('format')); }, { once: true }); go(); });
    try {
      await wait('loadeddata', () => { v.src = url; }); if (!isFinite(v.duration)) await wait('seeked', () => { v.currentTime = 1e7; }); // تسجيلات المتصفح بلا مدة مكتوبة
      const d = isFinite(v.duration) ? v.duration : v.currentTime; if (!(d > 0) || !v.videoWidth) throw new Error('format');
      const k = Math.min(1, 1000 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'), s = document.createElement('canvas'); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); s.width = s.height = 16; let last = null;
      for (let i = 0; i < 8; i++) {
        await wait('seeked', () => { v.currentTime = d * (i + 0.5) / 8; }); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
        const y = s.getContext('2d', { willReadFrequently: true }); y.drawImage(c, 0, 0, 16, 16); const p = y.getImageData(0, 0, 16, 16).data; let diff = 0; if (last) for (let n = 0; n < p.length; n++) diff += Math.abs(p[n] - last[n]);
        if (last && diff / p.length < 4) continue; last = p; out.push(c.toDataURL('image/jpeg', 0.75));
      }
      return { shots: out, duration: d };
    } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
  }
  const VSET = { max_videos_per_run: 'أقصى فيديوهات في كل عملية', facebook_pages_per_run: 'أقصى صفحات من كل مصدر فيسبوك', recent_days: 'عمر الفيديوهات (يوم)', max_video_seconds: 'أقصى مدة تُحلل (ثانية)', max_attempts: 'محاولات الأخطاء المؤقتة', media_resolution: 'دقة التحليل', video_model: 'النموذج', price_input: 'سعر مليون توكن داخل ($)', price_output: 'سعر مليون توكن خارج ($)', discovery_searches: 'عمليات البحث في كل اكتشاف', discovery_min_score: 'أقل درجة ارتباط للإضافة', discovery_keywords: 'كلمات الاكتشاف' };
  const shown = () => { const w = normalizeAr(VF.q).split(' ').filter(Boolean), by = { new: (a, b) => (a.foundAt < b.foundAt ? 1 : -1), old: (a, b) => (a.foundAt > b.foundAt ? 1 : -1), score: (a, b) => (+b.score || 0) - (+a.score || 0), name: (a, b) => String(a.name).localeCompare(b.name, 'ar') }; return V().sources.filter((s) => (!VF.status || isOn(s) === (VF.status === 'on')) && (!VF.platform || s.platform === VF.platform) && w.every((x) => normalizeAr(`${s.name} ${s.platform} ${s.kind}`).includes(x))).sort(by[VF.sort]); };
  function slist() {
    const r = shown(); [...VF.sel].forEach((id) => { if (!V().sources.some((s) => s.id === id)) VF.sel.delete(id); });
    $('slist').innerHTML = r.length ? `<div class="acts" style="margin:0 0 10px"><label class="check"><input type="checkbox" data-pick="all"${r.every((s) => VF.sel.has(s.id)) ? ' checked' : ''}> تحديد الظاهر (${r.length})</label><button class="btn sm" data-do="bulk" data-v="1"${VF.sel.size ? '' : ' disabled'}>تفعيل المحدد (${VF.sel.size})</button><button class="btn ghost sm" data-do="bulk" data-v=""${VF.sel.size ? '' : ' disabled'}>إيقاف المحدد</button></div>
      <table class="t"><thead><tr><th><th>الحالة<th>المصدر<th>المنصة<th>النوع<th>الارتباط<th>منشورات عقارية<th>فيديوهات<th>محلل<th>اكتُشف<th>آخر فحص<th></tr></thead><tbody>${r.map((s) => `<tr><td><input type="checkbox" data-pick="${esc(s.id)}" aria-label="تحديد ${esc(s.name)}"${VF.sel.has(s.id) ? ' checked' : ''}></td><td class="n"><button class="sw" role="switch" aria-checked="${isOn(s)}" aria-label="تفعيل ${esc(s.name)}" data-do="toggle" data-v="${esc(s.id)}"><i></i></button> ${isOn(s) ? 'Active' : 'Inactive'}</td><td><b>${esc(s.name)}</b>${s.why ? `<br><span class="muted small">${esc(s.why)}</span>` : ''}${s.lastError ? `<br><span class="issues small">${esc(s.lastError)}</span>` : ''}</td><td>${esc(s.platform)}</td><td>${esc(s.kind)}</td><td class="n">${s.score === '' ? 'لم يُقيّم' : `${esc(s.score)}%`}</td><td class="n">${esc(s.posts)}</td><td class="n">${esc(s.videos || 0)}</td><td class="n">${esc(s.analysed || 0)}</td><td class="n">${esc(String(s.foundAt).slice(0, 10))}</td><td class="n">${esc(String(s.checkedAt).slice(0, 16) || 'لم يُفحص')}</td><td class="n">${ext(s.url, 'فتح المصدر')}</td></tr>`).join('')}</tbody></table>` : `<p class="empty">${V().sources.length ? 'لا توجد مصادر بهذه الشروط.' : 'لا توجد مصادر بعد. ابحث في فيسبوك من الأعلى ثم أضف مصدراً أو فيديو.'}</p>`;
  }
  function vlist() {
    const names = Object.fromEntries(V().sources.map((s) => [s.id, s])), r = V().videos.filter((v) => !VF.vstatus || v.status === VF.vstatus);
    $('vlist').innerHTML = r.length ? `<table class="t"><thead><tr><th>الفيديو<th>المصدر<th>نُشر<th>المدة<th>الحالة<th>عقارات<th>محاولات<th>التكلفة<th></tr></thead><tbody>${r.slice(0, 100).map((v) => { const [t, c] = VSTAT[v.status] || [v.status, '']; return `<tr><td><b>${esc(v.id)}</b> ${esc(String(v.title).slice(0, 90))}<br>${ext(v.url, 'فتح الفيديو')}${v.error ? ` <span class="issues small">${esc(v.error)}</span>` : ''}</td><td>${esc(names[v.sourceId]?.name || v.sourceId)}</td><td class="n">${esc(v.publishedAt)}</td><td class="n">${v.duration ? `${Math.floor(v.duration / 60)}:${String(v.duration % 60).padStart(2, '0')}` : ''}</td><td><span class="tag ${c}">${t}</span></td><td class="n">${esc(v.listings || 0)}</td><td class="n">${esc(v.attempts || 0)}</td><td class="n">${v.cost ? usd(v.cost) : ''}</td><td class="n">${['Completed', 'Requires Review', 'Failed', 'Skipped'].includes(v.status) ? `<button class="link" data-do="redo" data-v="${esc(v.id)}">${v.analysedAt ? 'إعادة التحليل' : 'تحليل'}</button>` : ''}</td></tr>`; }).join('')}</tbody></table>` : '<p class="empty">لا توجد فيديوهات.</p>';
  }
  const setOn = (b, ids, on) => busy(b, async () => { const r = await api('setVideoSources', { ids, active: on }); D.video = r.video; refreshTiles(); toast(on ? `تم تفعيل ${r.changed}` : `تم إيقاف ${r.changed}. الفيديوهات والعقارات السابقة محفوظة`); });
  DO.toggle = async (b, id) => { b.disabled = true; try { const r = await api('setVideoSources', { ids: [id], active: b.getAttribute('aria-checked') !== 'true' }); D.video = r.video; refreshTiles(); } catch (e) { toast(e.message, true); } slist(); };
  DO.bulk = async (b, v) => { await setOn(b, [...VF.sel], !!v); VF.sel.clear(); slist(); };
  $('view').addEventListener('change', (e) => { const p = e.target.dataset.pick; if (!p) return; const ids = p === 'all' ? shown().map((s) => s.id) : [p]; ids.forEach((id) => VF.sel[e.target.checked ? 'add' : 'delete'](id)); slist(); });
  DO.redo = (b, id) => { const v = V().videos.find((x) => x.id === id); if (JOBS.video.on) return toast('بحث الفيديو يعمل الآن. انتظر انتهاءه أو أوقفه مؤقتاً.', true); if (confirm(`${v.analysedAt ? 'هذا الفيديو حُلل من قبل. إعادة تحليله' : 'تحليل هذا الفيديو'} تستهلك رصيداً إضافياً من الذكاء الاصطناعي${v.cost ? ` (التكلفة السابقة ${usd(v.cost)})` : ''}. متابعة؟`)) runJob('video', () => api('redoVideo', { id, confirm: true })); };
  const form = (title, body, go, done) => { const dlg = $('dlg'); dlg.oncancel = null; dlg.innerHTML = `<form class="ed" id="vf"><header><h2>${title}</h2><button type="button" class="link" onclick="this.closest('dialog').close()">إغلاق</button></header><div class="fields">${body}</div><p class="note" id="vfMsg" role="alert"></p><div class="save"><button class="btn sm">${go}</button></div></form>`; dlg.showModal(); $('vf').onsubmit = (e) => { e.preventDefault(); busy(e.submitter, async () => { try { await done(); } catch (x) { $('vfMsg').textContent = x.message; } }); }; };
  DO.addSource = () => form('إضافة مصدر برابط', `<label class="full">رابط الحساب أو الصفحة أو الجروب أو القناة<input id="n_url" type="text" dir="ltr" placeholder="https://" required></label><label>الاسم<input id="n_name" type="text"></label><label>نوع المصدر<select id="n_kind">${opt(C().vkinds, '', 'تلقائي')}</select></label><label class="full">بعض منشورات المصدر، لحساب درجة الارتباط (اختياري)<textarea id="n_sample" placeholder="افصل بين كل منشور والتالي بسطر فارغ"></textarea></label><p class="full muted">يُضاف غير مفعل. صفحات فيسبوك تُدار من قسم Facebook. الجروبات وTikTok وInstagram بلا قراءة آلية رسمية، فتُضاف فيديوهاتها من «إضافة فيديو». قنوات YouTube تُقرأ آلياً بمفتاحها.</p>`, 'إضافة', async () => { D.video = (await api('addVideoSource', { url: $('n_url').value, name: $('n_name').value, kind: $('n_kind').value, sample: $('n_sample').value })).video; $('dlg').close(); draw(); toast('أضيف المصدر غير مفعل'); });
  const readData = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('تعذر فتح الملف.')); r.readAsDataURL(f); });
  DO.addVideo = () => {
    form('إضافة فيديو', `<label class="full">رابط الفيديو أو المنشور<input id="n_url" type="text" dir="ltr" placeholder="https://www.facebook.com/..." required></label>
      <label>الصفحة أو الجروب الذي نشره<select id="n_src"><option value="">مصدر جديد أو يُعرف من الرابط</option>${V().sources.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${esc(s.platform)}${isOn(s) ? '' : '، غير مفعل'})</option>`).join('')}</select></label><label>اسم المصدر الجديد<input id="n_sname" type="text"></label>
      <label class="full">نص المنشور<textarea id="n_text" placeholder="انسخ النص المكتوب مع الفيديو"></textarea></label>
      <label>ملف الفيديو (إن وجد)<input id="n_file" type="file" accept="video/*"></label><label>لقطات شاشة من الفيديو<input id="n_shots" type="file" accept="image/*" multiple></label>
      <label class="check full"><input id="n_on" type="checkbox"> تفعيل هذا المصدر</label><label class="check full"><input id="n_go" type="checkbox"> تحليل الفيديو فور إضافته (يستهلك من رصيد المفتاح)</label>
      <p class="full muted">يكفي النص، أو اللقطات، أو الملف. Gemini يسمع الصوت من الملف حتى 14 ميجابايت، والأكبر تؤخذ منه لقطات فقط. Claude يقرأ النص واللقطات بدون صوت. لا يُحلل الفيديو إلا إذا كان مصدره مفعلاً. ارفع فقط ما يُسمح لك باستخدامه.</p>`, 'إضافة', async () => {
      const f = $('n_file').files[0], go = $('n_go').checked, x = { sourceId: $('n_src').value, sourceName: $('n_sname').value, url: $('n_url').value, text: $('n_text').value, activate: $('n_on').checked, shots: [] }; let note = '';
      if (go && !V().settings.ai) throw new Error('اكتب مفتاح Gemini أو Claude في ورقة AI Settings أولاً، أو ألغِ «تحليل الفيديو فور إضافته».');
      if (go && !x.activate && !isOn(V().sources.find((s) => s.id === x.sourceId) || {})) throw new Error('فعّل المصدر لتحليل الفيديو الآن.');
      for (const im of [...$('n_shots').files].slice(0, 8)) x.shots.push((await prepare(im)).data);
      if (f) {
        $('vfMsg').textContent = 'تجهيز الفيديو...'; const small = f.type === 'video/mp4' && f.size <= 14 * 1048576;
        try { const p = await shotsOf(f); x.duration = p.duration; if (!x.shots.length) x.shots = p.shots; } catch (e) { if (!small && !x.shots.length) throw new Error('تعذر فتح الفيديو في المتصفح. ارفع لقطات شاشة منه أو ملف MP4 حتى 14 ميجابايت.'); }
        if (small) x.data = (await readData(f)).replace(/^data:[^;]*;/, 'data:video/mp4;'); else note = '. أُخذت لقطات فقط بدون صوت لأن الملف ليس MP4 أو أكبر من 14 ميجابايت';
      }
      $('vfMsg').textContent = 'جاري الرفع...'; const r = await api('addVideo', x); D.video = (await api('videoLoad')).video; $('dlg').close(); draw();
      if (go && r.active) { if (JOBS.video.on) return toast('أضيف الفيديو. بحث الفيديو يعمل الآن وسيشمله.'); runJob('video', () => api('redoVideo', { id: r.video.id, confirm: true })); } else toast((r.active ? 'أضيف الفيديو. ابدأ البحث في الفيديوهات لتحليله' : 'أضيف الفيديو، لكن مصدره غير مفعل') + note);
    });
  };
  DO.stale = () => { F.status = 'stale'; F.publish = ''; };

  // ---------- العقارات ----------
  const aiTag = (x) => `<span class="tag ai ${x === 'yes' ? 'g' : x === 'no' ? 'y' : ''}">${x === 'yes' ? '✓ بالذكاء الاصطناعي' : x === 'no' ? '✗ بدون ذكاء اصطناعي' : 'إدخال يدوي'}</span>`;
  const keyTest = () => '<div class="keytest"><button type="button" class="btn ghost sm" data-do="testKey">اختبار المفتاح الآن</button> <span role="status"></span></div>';
  DO.testKey = (b) => busy(b, async () => {
    const o = b.parentElement.querySelector('[role=status]'); o.className = ''; o.textContent = 'جارٍ الاختبار...'; let r;
    try { r = await api('testKey'); } catch (e) { r = { error: e.message }; }
    const d = r.data; o.className = r.ok ? 'okmsg' : 'issues';
    o.textContent = r.ok ? `✓ المفتاح يعمل (${r.model}، ${(r.ms / 1000).toFixed(1)} ثانية). قرأ منشور التجربة: ${[d.type, d.city, d.price && money(d.price), d.size && `${formatAmount(d.size)} م²`, d.floor && `دور ${d.floor}`].filter(Boolean).join('، ')}${r.enabled ? '' : '. تنبيه: التحليل بالذكاء الاصطناعي موقوف من الإعدادات'}` : `✗ المفتاح لا يعمل: ${r.error}`;
  });
  const pubTag = (p) => `<span class="tag ${p.publish === C().publish.live ? 'g' : p.publish === C().publish.review ? 'y' : ''}">${esc(p.publish || 'غير محدد')}</span>`;
  function props() {
    $('view').innerHTML = `<div class="bar" style="margin-bottom:12px"><h2>العقارات</h2><div class="acts" style="margin:0"><button class="btn sm" data-do="add">إضافة عقار</button><button class="btn ghost sm" data-do="csv">تصدير CSV</button><button class="btn ghost sm" data-do="json">تصدير JSON</button></div></div>
      <div class="filters"><input id="fq" type="search" aria-label="بحث بالكود أو الكلمة" placeholder="الكود أو كلمة أو هاتف المعلن" value="${esc(F.q)}"><select id="fpublish" aria-label="النشر">${opt(Object.values(C().publish), F.publish, 'كل حالات النشر')}</select>
      <select id="fstatus" aria-label="الحالة"><option value="">كل الحالات</option><option value="stale"${F.status === 'stale' ? ' selected' : ''}>انتهت صلاحيته</option>${C().statuses.map((s) => `<option${s === F.status ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select><select id="ftype" aria-label="النوع">${opt(D.lookups.types.map((r) => r.name), F.type, 'كل الأنواع')}</select><select id="fcity" aria-label="المدينة">${opt(D.lookups.cities.map((r) => r.name), F.city, 'كل المدن')}</select></div><div class="panel wrap" id="plist"></div>`;
    ['q', 'publish', 'status', 'type', 'city'].forEach((k) => $('f' + k).addEventListener('input', () => { F[k] = $('f' + k).value; F.page = 100; plist(); })); plist();
  }
  const found = () => {
    const words = normalizeAr(F.q).split(' ').filter(Boolean), num = /^\d+$/.test(latinDigits(F.q).trim()) ? +latinDigits(F.q) : null;
    return D.props.filter((p) => (!F.publish || p.publish === F.publish) && (!F.type || p.type === F.type) && (!F.city || p.city === F.city) && (!F.status || (F.status === 'stale' ? p.status === 'متاح' && p.shownStatus === 'غير مؤكد' : p.status === F.status)) &&
      (!words.length || (num != null && +p.code.replace(/^.*-/, '') === num) || words.every((w) => normalizeAr([p.code, p.type, p.city, p.area, p.district, p.address, p.description, p.advName, p.advPhone, p.notes].join(' ')).includes(w)))).sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  };
  /** رابط الإعلان الأصلي وهاتف المعلن: للوحة فقط، لا يصلان إلى الموقع العام */
  const adCell = (p) => [link(p.url), ...String(p.advPhone || '').split(/[,،\n]/).map((x) => x.trim()).filter(Boolean).map((x) => { const d = latinDigits(x).replace(/[^\d+]/g, ''); return d.length >= 8 ? `<a href="tel:${esc(d)}" dir="ltr">${esc(x)}</a>` : esc(x); })].filter(Boolean).join('<br>') || '<span class="muted">لا يوجد</span>';
  function plist() {
    const r = found();
    $('plist').innerHTML = r.length ? `<p class="muted">${countText(r.length)}</p><table class="t"><thead><tr><th>الكود<th>العقار<th>الإعلان والهاتف<th>التحليل<th>السعر<th>المساحة<th>الحالة<th>النشر<th>آخر تحديث<th></tr></thead><tbody>${r.slice(0, F.page).map((p) => `<tr><td><button class="link code" data-do="edit" data-v="${esc(p.code)}">${esc(p.code)}</button></td><td>${esc(p.type)}، ${esc(p.city)}، ${esc(p.area)}${p.demo ? ' <span class="tag">تجريبي</span>' : ''}</td><td class="n">${adCell(p)}</td><td>${aiTag(p.aiUsed)}</td><td class="n">${money(p.price)}</td><td class="n">${[p.sizeUnit, p.sizeLand, p.sizeBuild].filter(Boolean).map(formatAmount).join(' / ')}</td><td><select data-st="${esc(p.code)}" aria-label="حالة ${esc(p.code)}">${opt(C().statuses, p.status)}</select>${p.status !== p.shownStatus ? ` <button class="link" data-do="confirm" data-v="${esc(p.code)}">تأكيد الإتاحة</button>` : ''}</td><td>${pubTag(p)}</td><td class="n">${esc(p.updatedAt.slice(0, 10))}</td><td class="n">${p.publish === C().publish.live ? `<button class="link" data-do="hide" data-v="${esc(p.code)}">إخفاء</button>` : `<button class="link" data-do="publish" data-v="${esc(p.code)}">نشر</button>`}</td></tr>`).join('')}</tbody></table>${r.length > F.page ? '<div class="go center"><button class="btn ghost sm" data-do="morep">عرض المزيد</button></div>' : ''}` : '<p class="empty">لا توجد عقارات بهذه الشروط.</p>';
  }
  $('view').addEventListener('change', (e) => { const c = e.target.dataset.st; if (c) state(null, { code: c, status: e.target.value }); });
  const put = (p) => { const i = D.props.findIndex((x) => x.code === p.code); if (i < 0) D.props.push(p); else D.props[i] = p; };
  const state = (b, x) => busy(b, async () => { try { put((await api('setState', x)).property); toast('تم الحفظ وتحديث الموقع'); } finally { if (D) draw(); } });
  DO.morep = () => { F.page += 100; plist(); }; DO.confirm = (b, v) => state(b, { code: v, confirm: true }); DO.hide = (b, v) => state(b, { code: v, publish: C().publish.hidden }); DO.publish = (b, v) => state(b, { code: v, publish: C().publish.live });
  DO.add = () => editor({ type: '', status: 'متاح', images: [], views: [], facilities: [] }); DO.edit = (b, v) => editor(D.props.find((p) => p.code === v));
  function download(name, type, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  const day = () => new Date().toLocaleDateString('en-CA');
  // خانة تبدأ بـ = أو + قد ينفذها Excel كمعادلة
  const csvCell = (v) => { let s = Array.isArray(v) ? v.join('، ') : String(v ?? ''); if (/^[=+\-@\t]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  DO.csv = () => { const f = C().fields; download(`properties-${day()}.csv`, 'text/csv;charset=utf-8', '\ufeff' + [Object.values(f), ...found().map((p) => Object.keys(f).map((k) => p[k]))].map((r) => r.map(csvCell).join(',')).join('\r\n')); toast('الملف يحتوي بيانات المعلنين الداخلية. لا تنشره.'); };
  DO.json = () => { download(`properties-${day()}.json`, 'application/json', JSON.stringify(found(), null, 1)); toast('الملف يحتوي بيانات المعلنين الداخلية. لا تنشره.'); };

  // ---------- الصور ----------
  function imageBox(el, images, hashes) {
    const S = { images: [...images], hashes: String(hashes || '').split(/\s+/).filter(Boolean), map: {}, pending: 0 };
    el.innerHTML = '<div class="imgs"></div><div class="acts"><label class="btn ghost sm">إضافة صور<input type="file" accept="image/*" multiple hidden></label><span class="muted" role="status"></span></div>';
    const box = el.querySelector('.imgs'), msg = el.querySelector('span'), draw = () => { box.innerHTML = S.images.map((r, i) => `<figure><img src="${esc(imgUrl(r, 400))}" alt="صورة ${i + 1}" referrerpolicy="no-referrer"><div class="mini"><button type="button" data-a="up" data-i="${i}" aria-label="تقديم الصورة ${i + 1}"${i ? '' : ' disabled'}>▶</button><button type="button" data-a="down" data-i="${i}" aria-label="تأخير الصورة ${i + 1}"${i < S.images.length - 1 ? '' : ' disabled'}>◀</button><button type="button" data-a="del" data-i="${i}">حذف</button></div></figure>`).join(''); };
    box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, a = b.dataset.a; if (a === 'del') { const h = S.map[S.images[i]]; if (h) S.hashes = S.hashes.filter((x) => x !== h); S.images.splice(i, 1); } else { const j = a === 'up' ? i - 1 : i + 1; [S.images[i], S.images[j]] = [S.images[j], S.images[i]]; } draw(); });
    el.querySelector('input').addEventListener('change', async (e) => { const files = [...e.target.files]; e.target.value = ''; for (const [n, f] of files.entries()) { S.pending++; msg.textContent = `رفع ${n + 1} من ${files.length}`; try { const p = await prepare(f), r = await api('uploadImage', { data: p.data, name: p.name }); S.images.push(r.id); S.map[r.id] = p.hash; S.hashes.push(p.hash); draw(); } catch (x) { toast(x.message, true); } S.pending--; } msg.textContent = 'اضغط حفظ لتثبيت الصور'; });
    draw(); return S;
  }

  // ---------- نموذج العقار ----------
  function editor(p, ad) {
    const dlg = $('dlg'), isNew = !p.code, v = (k) => esc(p[k] ?? ''), inp = (k, t, o = '') => `<label data-k="${k}">${t}<input id="e_${k}" type="text" value="${NUM.includes(k) && p[k] > 0 ? formatAmount(p[k]) : v(k)}" ${o}></label>`, NUM = ['price', 'sizeLand', 'sizeBuild', 'sizeUnit', 'street'], n = 'inputmode="decimal"', sel = (k, t, names, first) => `<label data-k="${k}">${t}<select id="e_${k}">${opt(names, p[k], first)}</select></label>`;
    dlg.innerHTML = `<form class="ed" id="ed"><header><h2>${isNew ? (ad ? `عقار جديد من الإعلان ${esc(ad.id)}` : 'إضافة عقار') : `<span class="code">${esc(p.code)}</span> ${pubTag(p)}`}</h2><button type="button" class="link" id="edClose">إغلاق</button></header>
      ${ad ? `<div class="srcpost" style="display:block"><p class="issues">${esc(ad.issues)}</p><pre>${esc(ad.text || 'بدون نص')}</pre></div>` : ''}
      <div class="fields">${sel('type', 'نوع العقار', act('types').map((r) => r.name), 'اختر')}${sel('city', 'المدينة', act('cities').map((r) => r.name), 'اختر')}<label>المنطقة<select id="e_area"></select></label>${inp('district', 'الحي')}${inp('price', `السعر (${esc(setting('currency'))})`, n)}${sel('status', 'حالة العقار', C().statuses)}
      ${inp('sizeUnit', 'مساحة الوحدة (م²)', n)}${inp('sizeLand', 'مساحة الأرض (م²)', n)}${inp('sizeBuild', 'مساحة المباني (م²)', n)}${inp('street', 'عرض الشارع (م)', n)}${sel('floor', 'الدور', act('floors').map((r) => r.name), 'غير محدد')}${sel('finishing', 'حالة التشطيب', act('finishing').map((r) => r.name), 'غير محدد')}${inp('rooms', 'عدد الغرف', n)}${inp('baths', 'عدد الحمامات', n)}${inp('orientation', 'التوجيه (بحري، قبلي...)')}${inp('saleType', 'نوع البيع (كاش، تقسيط...)')}${inp('governorate', 'المحافظة')}
      <label class="full">العنوان أو الموقع التقريبي (يظهر للعميل)<input id="e_address" type="text" value="${v('address')}"></label><div class="full" data-k="views"><b>الفيو</b><div class="chips" id="e_views"></div></div><div class="full"><b>المرافق</b><div class="chips" id="e_facilities"></div></div><label class="full">وصف العقار (يظهر للعميل)<textarea id="e_description">${v('description')}</textarea></label></div>
      <h3>الصور</h3><p class="muted">الصورة الأولى تظهر في البطاقة. تأكد أن الصور لا تحتوي رقم هاتف أو اسم المعلن.</p><div id="e_images"></div>
      <div class="internal"><h3>بيانات داخلية لا تظهر على الموقع</h3>${p.extraction ? `<p>${aiTag(p.aiUsed)} طريقة الاستخراج: <b>${esc(p.extraction)}</b>${p.sourceName ? `، ${esc(p.platform)}: ${esc(p.sourceName)}` : ''}${p.confidence ? `، ثقة ${esc(p.confidence)}%` : ''}${p.completeness ? `، اكتمال البيانات ${esc(p.completeness)}%` : ''}${p.deal ? `، ${esc(p.deal)}` : ''}${p.reviewStatus ? `، ${esc(p.reviewStatus)}` : ''} ${ext(p.videoUrl, 'فتح الفيديو الأصلي')}</p>` : ''}<div class="fields">${inp('advName', 'اسم المعلن')}${inp('advPhone', 'هاتف المعلن', 'dir="ltr"')}${inp('source', 'مصدر الإعلان')}<label>تاريخ نشر الإعلان<input id="e_adDate" type="date" value="${v('adDate')}"></label><label class="full">رابط الإعلان الأصلي<input id="e_url" type="text" dir="ltr" value="${v('url')}"></label><label class="full">ملاحظات<textarea id="e_notes" style="min-height:70px">${v('notes')}</textarea></label></div></div>
      <div id="e_history"></div><div class="save"><button class="btn sm" name="go" value="${esc(C().publish.live)}">${p.publish === C().publish.live ? 'حفظ' : 'حفظ ونشر'}</button>${p.publish === C().publish.live ? '' : `<button class="btn ghost sm" name="go" value="${esc(p.publish || C().publish.review)}">حفظ بدون نشر</button>`}${isNew ? '' : `<button type="button" class="btn ghost sm" id="edHist">سجل التغييرات</button><button type="button" class="link" id="edDel">حذف العقار</button>`}<span class="note" id="edMsg" role="alert"></span></div></form>`;
    const chips = (id, names, on) => { $(id).innerHTML = [...new Set([...names, ...on])].map((x) => `<label><input type="checkbox" value="${esc(x)}"${on.includes(x) ? ' checked' : ''}>${esc(x)}</label>`).join(''); }, on = (id) => [...$(id).querySelectorAll(':checked')].map((i) => i.value);
    const area = () => { $('e_area').innerHTML = opt(act('areas').filter((a) => a.city === $('e_city').value).map((a) => a.name), $('e_city').value === p.city ? p.area : '', 'غير محددة'); };
    const yes = (x) => !/^لا$/.test(x);
    const fit = () => { const t = D.lookups.types.find((r) => r.name === $('e_type').value); dlg.querySelectorAll('[data-k]').forEach((el) => { const k = el.dataset.k; if (['street', 'floor', 'finishing', 'views'].includes(k)) el.hidden = !!t && !yes(t[k]); const s = Object.entries(C().sizes).find(([, x]) => x === k); if (s) el.hidden = !!t && !!t.sizes && !String(t.sizes).includes(s[0]); });
      chips('e_facilities', act('facilities').filter((f) => !t || !f.types || /الكل/.test(f.types) || f.types.split(/[,،]/).map((x) => x.trim()).includes(t.name)).map((f) => f.name), $('e_facilities').innerHTML ? on('e_facilities') : p.facilities || []); };
    chips('e_views', act('views').map((r) => r.name), p.views || []); area(); fit(); $('e_city').onchange = area; $('e_type').onchange = fit; const imgs = imageBox($('e_images'), p.images || [], p.imageHashes);
    let dirty = false; $('ed').addEventListener('input', () => { dirty = true; }); const close = () => { if ((dirty || imgs.pending) && !confirm('توجد تعديلات لم تُحفظ. إغلاق بدون حفظ؟')) return; dlg.close(); }; $('edClose').onclick = close; dlg.oncancel = (e) => { e.preventDefault(); close(); };
    $('ed').onsubmit = (e) => {
      e.preventDefault(); if (imgs.pending) { $('edMsg').textContent = 'انتظر انتهاء رفع الصور.'; return; } const b = e.submitter || dlg.querySelector('[name=go]'); const x = { publish: b.value, images: imgs.images, imageHashes: imgs.hashes, views: on('e_views'), facilities: on('e_facilities') };
      ['type', 'city', 'area', 'district', 'price', 'status', 'sizeUnit', 'sizeLand', 'sizeBuild', 'street', 'floor', 'finishing', 'address', 'description', 'advName', 'advPhone', 'source', 'adDate', 'url', 'notes', 'rooms', 'baths', 'orientation', 'saleType', 'governorate'].forEach((k) => { x[k] = $('e_' + k).value.trim(); });
      dlg.querySelectorAll('[data-k][hidden]').forEach((el) => { x[el.dataset.k] = el.dataset.k === 'views' ? [] : ''; }); if (!isNew) x.code = p.code;
      busy(b, async () => { try { const r = await api('saveProperty', { property: x, version: isNew ? undefined : p.updatedAt, adId: ad?.id }); put(r.property); if (r.ad) D.ads[D.ads.findIndex((a) => a.id === r.ad.id)] = r.ad; dirty = false; dlg.close(); draw(); toast(`تم حفظ ${r.property.code}${r.property.publish === C().publish.live ? ' وهو ظاهر على الموقع' : ''}`); } catch (err) { $('edMsg').textContent = err.message; } });
    };
    if (!isNew) {
      $('edDel').onclick = (e) => { if (confirm(`حذف ${p.code} نهائياً من الشيت؟ تبقى نسخة من بياناته في Change History. إذا أردت إخفاءه فقط استخدم «إخفاء».`)) busy(e.target, async () => { await api('deleteProperty', { code: p.code }); D.props = D.props.filter((q) => q.code !== p.code); dlg.close(); draw(); toast('تم الحذف'); }); };
      $('edHist').onclick = (e) => busy(e.target, async () => { const h = await api('history', { code: p.code }); $('e_history').innerHTML = `<h3>سجل التغييرات</h3><div class="wrap"><table class="t"><thead><tr><th>الوقت<th>الحقل<th>من<th>إلى<th>بواسطة</tr></thead><tbody>${h.rows.map((r) => `<tr><td class="n">${esc(r.at)}</td><td>${esc(r.field)}</td><td>${esc(String(r.oldValue).slice(0, 120))}</td><td>${esc(String(r.newValue).slice(0, 120))}</td><td>${esc(r.by)} (${esc(r.origin)})</td></tr>`).join('')}</tbody></table></div><h3>الإعلانات الأصلية المرتبطة</h3>${h.ads.map((a) => `<div class="srcpost" style="display:block"><p>${esc(a.id)}، ${esc(a.importedAt)} ${link(a.url)}</p><pre>${esc(a.text)}</pre></div>`).join('') || '<p class="muted">لا توجد.</p>'}`; $('e_history').scrollIntoView({ block: 'start' }); });
    }
    dlg.showModal(); dlg.scrollTop = 0;
  }
  const link = (u) => (/^https?:\/\//.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">فتح الإعلان</a>` : '');

  // ---------- المراجعة ----------
  const brief = (p) => [p.type, [p.city, p.area].filter(Boolean).join('، '), p.price > 0 && `${formatAmount(p.price)} ${setting('currency')}`, ['sizeUnit', 'sizeLand', 'sizeBuild'].map((k) => p[k] > 0 && `${formatAmount(p[k])} م²`).filter(Boolean).join(' / '), p.floor && `دور ${p.floor}`, p.finishing].filter(Boolean).join(' - ');
  const newAreas = () => (D.newAreas?.length ? `<div class="panel"><b>مناطق أضافها النظام من الإعلانات:</b> ${D.newAreas.slice(0, 8).map((a) => `${esc(a.name)} (${esc(a.city)}، ${esc(a.at.slice(0, 10))}، ${esc(a.ad)})`).join('، ')}. <span class="muted">لتعديل اسم أو إيقاف منطقة افتح القوائم ← المناطق. الإيقاف يمنع إضافتها مرة أخرى، والحذف لا يمنعها.</span></div>` : '');
  // التحديد الجماعي: المفتاح 'prop|QNA-..' أو 'ad|AD-..'
  const SEL = new Set(); let bulkOut = null;
  const canPick = () => [...inReview().filter((p) => !p.missing.length).map((p) => `prop|${p.code}`), ...openAds().slice(0, 60).filter((a) => !a.block).map((a) => `ad|${a.id}`)];
  const pick = (key, name, why) => `<input type="checkbox" class="pick" data-sel="${esc(key)}" aria-label="تحديد ${esc(name)}"${why ? ` disabled title="${esc(why)}"` : SEL.has(key) ? ' checked' : ''}>`;
  const pickBar = () => { const all = canPick(), n = SEL.size, b = $('pickbar'); if (!b) return; b.querySelector('[data-sel=all]').checked = !!all.length && n === all.length; b.querySelector('[data-sel=all]').indeterminate = n > 0 && n < all.length; const go = b.querySelector('[data-do=publishSel]'); go.disabled = !n; go.textContent = `نشر المحدد (${n})`; };
  $('view').addEventListener('change', (e) => { const k = e.target.dataset?.sel; if (!k) return; if (k === 'all') { SEL.clear(); if (e.target.checked) canPick().forEach((x) => SEL.add(x)); $('view').querySelectorAll('.pick:not(:disabled)').forEach((i) => { i.checked = SEL.has(i.dataset.sel); }); } else if (e.target.checked) SEL.add(k); else SEL.delete(k); pickBar(); });
  DO.publishSel = async (b) => {
    const items = [...SEL].map((k) => { const [kind, id] = k.split('|'); return { kind, id }; }), noted = items.filter((i) => i.kind === 'ad' && adOf(i.id)?.issues).length;
    if (!items.length || !confirm(`نشر ${items.length} على الموقع الآن؟${noted ? ` منها ${noted} عليها ملاحظات مراجعة ستُنشر كما هي.` : ''}`)) return;
    const out = { done: [], bad: [] }; $('view').querySelectorAll('[data-sel]').forEach((i) => { i.disabled = true; });
    try {
      await busy(b, async () => { for (let i = 0; i < items.length; i += 5) {
        b.textContent = `جارٍ النشر ${i} من ${items.length}`;
        for (const r of (await api('publishMany', { items: items.slice(i, i + 5) })).results) {
          if (r.property) put(r.property); if (r.ad) D.ads[D.ads.findIndex((a) => a.id === r.ad.id)] = r.ad;
          SEL.delete(`${r.kind}|${r.id}`); if (r.ok) out.done.push(r.property.code); else out.bad.push(`${r.id}: ${r.message}`);
        }
      } });
    } finally { if (D) { const rest = items.length - out.done.length - out.bad.length; if (rest) out.bad.push(`${rest} لم يصل رد بشأنها. حدّث الصفحة قبل إعادة المحاولة.`); bulkOut = out; draw(); if (!rest) toast(`نُشر ${out.done.length} من ${items.length}`, out.bad.length > 0); scrollTo(0, 0); } }
  };
  function review() {
    const okKeys = new Set(canPick()); [...SEL].forEach((k) => { if (!okKeys.has(k)) SEL.delete(k); });
    const ads = openAds(), ps = inReview(), src = (c, a) => (c === 'VIDEO' ? 'فيديو' : c === C().siteSource ? C().siteName : c === C().fbSource ? `فيسبوك: ${a?.data.sourceName || 'صفحة'}` : D.sources.find((s) => s.code === c)?.name || c);
    $('view').innerHTML = `${bulkOut ? `<div class="panel" role="status"><b>نتيجة آخر نشر جماعي: نُشر ${bulkOut.done.length}${bulkOut.done.length ? ` (${esc(bulkOut.done.join('، '))})` : ''}</b>${bulkOut.bad.length ? `<p class="issues">لم يُنشر:\n${esc(bulkOut.bad.join('\n'))}</p>` : ''}</div>` : ''}${newAreas()}<h2>عقارات كاملة تنتظر النشر (${ps.length})</h2>${ps.length ? `<div class="panel wrap"><table class="t"><tbody>${ps.map((p) => `<tr><td>${pick(`prop|${p.code}`, p.code, p.missing.length ? `ناقص: ${p.missing.join('، ')}` : '')}</td><td><button class="link code" data-do="edit" data-v="${esc(p.code)}">${esc(p.code)}</button></td><td>${aiTag(p.aiUsed)} ${esc(brief(p))}${p.source === C().siteName ? `<br><span class="muted">من صفحة «${esc(p.source)}»: ${esc(p.advName)}، <span class="n">${esc(p.advPhone)}</span>${p.images.length ? `، ${p.images.length} صور` : ''}</span>` : ''}${p.missing.length ? `<br><span class="issues">ناقص: ${esc(p.missing.join('، '))}</span>` : ''}</td><td>${link(p.url)}</td><td class="n"><button class="btn sm" data-do="publish" data-v="${esc(p.code)}"${p.missing.length ? ' disabled' : ''}>نشر</button> <button class="link" data-do="edit" data-v="${esc(p.code)}">مراجعة وتعديل</button> <button class="link" data-do="hide" data-v="${esc(p.code)}">إخفاء</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">لا يوجد.</p>'}
      <h2>إعلانات تحتاج قرارك (${ads.length})</h2>${ads.slice(0, 60).map((a) => `<article class="panel srcpost"><div><p><label class="picklab">${pick(`ad|${a.id}`, a.id, a.block)} <b>${esc(a.id)}</b></label> <span class="tag ${a.stage === C().stages.dup ? 'y' : 'r'}">${esc(a.stage)}</span> <span class="muted">${esc(src(a.source, a))}</span> ${a.method ? aiTag(a.aiUsed) : '<span class="tag ai">لم يُحلل بعد</span>'} ${link(a.url)}</p><pre>${esc(a.text || 'بدون نص')}</pre><div class="mini">${a.images.map((i) => `<img src="${esc(imgUrl(i, 200))}" alt="" referrerpolicy="no-referrer">`).join('')}</div></div>
        <div>${a.block ? `<p class="muted small">لا يدخل في النشر الجماعي: ${esc(a.block)}</p>` : ''}<p class="issues">${esc(a.issues)}</p>${a.dups.map((d) => { const p = D.props.find((x) => x.code === d.ref); return `<div class="dup"><b>تشابه ${d.score}% مع ${esc(d.ref)}</b><p>${p ? esc(brief(p)) : 'إعلان آخر في قائمة المراجعة'}</p><p class="muted">${esc(d.why.join('، '))}</p>${p ? `<button class="btn ghost sm" data-do="link" data-v="${esc(a.id)}|${esc(d.ref)}">نفس العقار: اربطه</button> <button class="link" data-do="edit" data-v="${esc(d.ref)}">افتح ${esc(d.ref)}</button>` : ''}</div>`; }).join('')}<p><b>المستخرج:</b> ${esc(brief(a.data) || 'لا شيء')}${a.data.confidence ? `، ثقة ${esc(a.data.confidence)}%` : ''}${a.data.completeness ? `، اكتمال البيانات ${esc(a.data.completeness)}%` : ''}${a.data.deal ? `، ${esc(a.data.deal)}` : ''}${a.data.rooms ? `، ${esc(a.data.rooms)} غرف` : ''}${a.data.baths ? `، ${esc(a.data.baths)} حمام` : ''}</p>${a.data.newArea && a.data.city ? `<button class="link" data-do="newArea" data-v="${esc(a.id)}">أضف منطقة «${esc(a.data.newArea)}» إلى ${esc(a.data.city)}</button>` : ''}
        <div class="acts"><button class="btn sm" data-do="fromAd" data-v="${esc(a.id)}">عقار جديد: استكمل البيانات</button><button class="btn ghost sm" data-do="text" data-v="${esc(a.id)}">تعديل النص وإعادة التحليل</button><button class="link" data-do="reject" data-v="${esc(a.id)}">رفض</button></div></div></article>`).join('') || '<p class="empty">لا يوجد.</p>'}${okKeys.size ? `<div class="pickbar" id="pickbar"><label class="picklab"><input type="checkbox" data-sel="all"> تحديد الكل (${okKeys.size})</label><button class="btn sm" data-do="publishSel"></button></div>` : ''}`;
    pickBar();
  }
  const adOf = (id) => D.ads.find((a) => a.id === id), putAd = (a) => { D.ads[D.ads.findIndex((x) => x.id === a.id)] = a; draw(); };
  DO.link = (b, v) => { const [id, code] = v.split('|'); busy(b, async () => { putAd((await api('adAction', { id, do: 'link', code })).ad); toast(`ارتبط الإعلان بالعقار ${code}`); }); };
  DO.reject = (b, v) => busy(b, async () => { putAd((await api('adAction', { id: v, do: 'reject' })).ad); toast('رُفض الإعلان. يبقى محفوظاً في Source Ads.'); });
  DO.fromAd = (b, v) => { const a = adOf(v), d = a.data; editor({ ...d, status: 'متاح', images: a.images, imageHashes: a.imageHashes, views: d.views || [], facilities: d.facilities || [], url: a.url, adDate: a.adDate, advName: a.advName, advPhone: a.advPhone, source: a.source === 'VIDEO' ? `فيديو ${d.platform || ''}` : a.source === C().siteSource ? C().siteName : a.source === C().fbSource ? `فيسبوك: ${d.sourceName || 'صفحة'}` : D.sources.find((s) => s.code === a.source)?.name || a.source }, a); };
  DO.newArea = (b, v) => { const d = adOf(v).data; busy(b, async () => { await api('saveLookup', { kind: 'areas', row: { name: d.newArea, city: d.city } }); await load(); const a = adOf(v); a.data.area = d.newArea; a.data.newArea = ''; draw(); toast('أضيفت المنطقة. افتح «استكمل البيانات» لمتابعة الإعلان.'); }); };
  DO.text = (b, v) => { const a = adOf(v), dlg = $('dlg'); dlg.oncancel = null; dlg.innerHTML = `<form class="ed" id="tx"><header><h2>نص الإعلان ${esc(a.id)}</h2><button type="button" class="link" onclick="this.closest('dialog').close()">إغلاق</button></header><label>النص<textarea id="txv" style="min-height:220px">${esc(a.text)}</textarea></label><div class="save"><button class="btn sm">حفظ وإعادة التحليل</button></div></form>`; dlg.showModal(); $('tx').onsubmit = (e) => { e.preventDefault(); busy(e.submitter, async () => { putAd((await api('adAction', { id: v, do: 'text', text: $('txv').value })).ad); dlg.close(); runNow(); }); }; };

  // ---------- الاستيراد والتحديث ----------
  function imports() {
    const wait = D.ads.filter((a) => [C().stages.fresh, C().stages.busy].includes(a.stage)).length, srcOpt = D.sources.map((s) => `<option value="${esc(s.code)}">${esc(s.name)}</option>`).join('');
    $('view').innerHTML = `<h2>إضافة إعلانات</h2><div class="panel"><b>${D.ai.ready ? 'البحث العادي يستخدم الذكاء الاصطناعي.' : 'البحث العادي يعمل بالقواعد فقط، بدون ذكاء اصطناعي.'}</b>${keyTest()}</div><div class="cols"><form class="panel" id="one"><h3>إعلان واحد</h3><label>المصدر<select id="o_src">${srcOpt}</select></label><label>رابط الإعلان<input id="o_url" type="text" dir="ltr" placeholder="https://"></label><label>نص الإعلان<textarea id="o_text"></textarea></label><p class="muted">رابط فيسبوك وحده لا يكفي: المنصة لا تسحب المنشورات من الجروبات، فانسخ النص معه.</p><div id="o_images"></div><div class="acts"><button class="btn sm">إضافة وتحليل</button></div></form>
      <form class="panel" id="many"><h3>عدة إعلانات مرة واحدة</h3><label>المصدر<select id="m_src">${srcOpt}</select></label><label>الصق الإعلانات، وبين كل إعلان والآخر سطر فيه --- فقط<textarea id="m_text" style="min-height:190px" placeholder="نص الإعلان الأول ورابطه&#10;---&#10;نص الإعلان الثاني ورابطه"></textarea></label><p class="muted">الرابط داخل النص يُسجل تلقائياً كرابط للإعلان.</p><label>أو ملف CSV بأعمدة: النص، الرابط، التاريخ، الهاتف<input id="m_csv" type="file" accept=".csv,text/csv"></label><div class="acts"><button class="btn sm">إضافة وتحليل</button></div></form></div>
      ${wait ? `<p class="panel">${wait} إعلان في انتظار التحليل. اضغط «البحث العادي».</p>` : ''}
      <div class="bar"><h2>مصادر الإعلانات</h2><button class="btn ghost sm" data-do="source">إضافة مصدر</button></div><div class="panel wrap"><table class="t"><thead><tr><th>المصدر<th>طريقة الربط<th>مصرح به<th>مفعل<th>آخر فحص<th>آخر نتيجة<th></tr></thead><tbody>${D.sources.map((s) => `<tr><td>${esc(s.name)}</td><td>${esc(s.kind)}</td><td>${esc(s.authorized)}</td><td>${esc(s.active)}</td><td class="n">${esc(s.lastRun)}</td><td>${esc(s.lastResult)}</td><td><button class="link" data-do="source" data-v="${esc(s.code)}">تعديل</button></td></tr>`).join('')}</tbody></table></div>
      <h2>سجل عمليات التحديث</h2><div class="panel wrap"><table class="t"><thead><tr><th>الوقت<th>المصادر<th>المكتشف<th>الجديد<th>مسجل من قبل<th>مكرر محتمل<th>للمراجعة<th>سجلات جديدة<th>الحالة</tr></thead><tbody>${D.logs.map((l) => `<tr><td class="n">${esc(l.date)} ${esc(l.time)}</td><td>${esc(l.source)}</td>${['found', 'fresh', 'known', 'dups', 'review', 'ready'].map((k) => `<td class="n">${esc(l[k])}</td>`).join('')}<td>${esc(l.status)}${l.errors ? `<br><span class="issues">${esc(l.errors)}</span>` : ''}</td></tr>`).join('') || '<tr><td colspan="9" class="empty">لم يتم أي تحديث بعد.</td></tr>'}</tbody></table></div>`;
    const imgs = imageBox($('o_images'), [], '');
    const send = (b, body, clear) => busy(b, async () => { const r = await api('importAds', body); clear(); toast(`جديد: ${r.fresh}، مسجل من قبل: ${r.known}`); if (r.fresh) await runNow(); else await load(); });
    $('one').onsubmit = (e) => { e.preventDefault(); if (imgs.pending) return toast('انتظر انتهاء رفع الصور.', true); send(e.submitter, { source: $('o_src').value, ads: [{ url: $('o_url').value, text: $('o_text').value, images: imgs.images, imageHashes: imgs.hashes }] }, () => { $('o_url').value = $('o_text').value = ''; }); };
    $('many').onsubmit = async (e) => { e.preventDefault(); const b = e.submitter, f = $('m_csv').files[0], ads = $('m_text').value.split(/^\s*-{3,}\s*$/m).map((t) => t.trim()).filter(Boolean).map((t) => ({ text: t.replace(/https?:\/\/\S+/, '').trim(), url: (t.match(/https?:\/\/\S+/) || [''])[0] })); const body = { source: $('m_src').value }; if (f) { if (f.size > 3e6) return toast('الملف أكبر من 3 ميجابايت.', true); body.csv = await f.text(); } else body.ads = ads; send(b, body, () => { $('m_text').value = ''; $('m_csv').value = ''; }); };
  }
  DO.source = (b, code) => {
    const s = D.sources.find((x) => x.code === code) || { authorized: 'لا', active: 'لا', kind: 'CSV' }, dlg = $('dlg'), i = (k, t, h = '') => `<label class="${h ? 'full' : ''}">${t}<input id="s_${k}" type="text" value="${esc(s[k] ?? '')}" ${k === 'code' && code ? 'readonly' : ''} ${['code', 'url', 'map'].includes(k) ? 'dir="ltr"' : ''}>${h ? `<span class="muted" style="font-weight:400">${h}</span>` : ''}</label>`; dlg.oncancel = null;
    dlg.innerHTML = `<form class="ed" id="sf"><header><h2>${code ? esc(s.name) : 'مصدر جديد'}</h2><button type="button" class="link" onclick="this.closest('dialog').close()">إغلاق</button></header><div class="fields">${i('code', 'الكود (إنجليزي)')}${i('name', 'الاسم')}<label>طريقة الربط<select id="s_kind">${opt(C().sourceKinds, s.kind)}</select></label>${i('url', 'الرابط', 'CSV و RSS و JSON: رابط https. صفحة فيسبوك: رقم صفحة تديرها أنت. اليدوي: اتركه فارغاً.')}${i('map', 'ربط الحقول (اختياري)', 'مثال: items=data.list; text=body; url=link; adDate=date; extra=price,area')}${i('note', 'ملاحظات', ' ')}</div><p class="check"><label class="check"><input type="checkbox" id="s_authorized"${s.authorized === 'نعم' ? ' checked' : ''}> لدي تصريح باستخدام بيانات هذا المصدر</label></p><p><label class="check"><input type="checkbox" id="s_active"${s.active === 'نعم' ? ' checked' : ''}> مفعل في «تحديث البحث»</label></p><p class="muted">مفاتيح JSON ورمز صفحة فيسبوك تُحفظ من قائمة «المنصة» في الشيت، ولا تُكتب هنا.</p><div class="save"><button class="btn sm">حفظ</button></div></form>`; dlg.showModal();
    $('sf').onsubmit = (e) => { e.preventDefault(); const v = {}; ['code', 'name', 'kind', 'url', 'map', 'note'].forEach((k) => { v[k] = $('s_' + k).value; }); ['authorized', 'active'].forEach((k) => { v[k] = $('s_' + k).checked ? 'نعم' : 'لا'; }); busy(e.submitter, async () => { await api('saveSource', { source: v, isNew: !code }); dlg.close(); await load(); toast(v.active === 'نعم' && v.authorized !== 'نعم' ? 'تم الحفظ، لكن المصدر لن يُفحص قبل تأكيد التصريح باستخدامه' : 'تم حفظ المصدر'); }); };
  };
  function showRun(r, title) { $('progress').hidden = false; $('ptitle').textContent = title || (r.status === 'جارية' ? `${r.phase === 'fetch' ? 'فحص المصادر' : 'تحليل الإعلانات'} ${r.percent}%` : r.status); $('pinfo').textContent = `المكتشف ${r.found}، الجديد ${r.fresh}، مكرر محتمل ${r.dups}، للمراجعة ${r.review}، سجلات جديدة ${r.ready}${r.errors.length ? `. ${r.errors.join('. ')}` : ''}`; $('pfill').style.width = r.percent + '%'; $('pfill').parentNode.setAttribute('aria-valuenow', r.percent); }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function runNow() {
    if (running) return; running = true; $('runBtn').disabled = true;
    try {
      let r = (await api('startRun')).run, miss = 0; showRun(r);
      while (r.status === 'جارية') {
        try { const d = r.done, n = (await api('stepRun')).run; if (n.phase === 'analyse' && n.done === d && n.status === 'جارية') await sleep(2500); r = n; miss = 0; showRun(r); }
        catch (e) { if (e.code === 'AUTH' || ++miss > 4) throw e; await sleep(2000 * miss); } // انقطاع مؤقت: الحالة محفوظة على الخادم
      }
      await load(); toast(r.review + r.dups + r.ready ? 'اكتمل التحديث. راجع النتائج في صفحة المراجعة.' : 'اكتمل التحديث، ولا يوجد جديد.');
    } catch (e) { toast(e.message, true); if (D) $('ptitle').textContent = 'توقف التحديث. اضغط «البحث العادي» لاستكماله من حيث توقف.'; } finally { running = false; $('runBtn').disabled = false; }
  }
  $('runBtn').onclick = runNow;
  $('syncBtn').onclick = (e) => busy(e.target, async () => { const r = await api('sync'); await load(); const dlg = $('dlg'); dlg.oncancel = null; dlg.innerHTML = `<div class="ed"><header><h2>تمت المزامنة</h2><button type="button" class="link" onclick="this.closest('dialog').close()">إغلاق</button></header><p style="margin-top:14px">صفوف جديدة أخذت كوداً: ${r.added}. عقارات عُدلت في الشيت: ${r.changed}. عقارات حُذفت من الشيت: ${r.deleted}.</p>${r.warnings.length ? `<h3>تحتاج مراجعة</h3><ul>${r.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : '<p>لا توجد مشاكل في البيانات.</p>'}</div>`; dlg.showModal(); });

  // ---------- القوائم ----------
  const LN = { cities: 'المدن', areas: 'المناطق', types: 'أنواع العقارات', finishing: 'التشطيب', views: 'الفيو', floors: 'الأدوار', facilities: 'المرافق' };
  const EXTRA = { areas: [['city', 'المدينة', 'city']], types: [['sizes', 'المساحات (بالترتيب)', 'text'], ['street', 'عرض الشارع', 'yn'], ['finishing', 'التشطيب', 'yn'], ['views', 'الفيو', 'yn'], ['floor', 'الدور', 'yn'], ['icon', 'الرسم', 'icon']], facilities: [['types', 'الأنواع المناسبة', 'text']] };
  function lists() {
    const cols = [['name', 'الاسم', 'text'], ...(EXTRA[kind] || []), ['keywords', 'كلمات دالة للتحليل', 'text'], ['order', 'الترتيب', 'num'], ['active', 'مفعل', 'yn']];
    const cell = (r, [k, t, f]) => { const v = r[k] ?? '', a = `data-c="${k}" aria-label="${t}"`; return f === 'yn' ? `<select ${a}>${opt(['نعم', 'لا'], v || 'نعم')}</select>` : f === 'city' ? `<select ${a}>${opt(D.lookups.cities.map((c) => c.name), v)}</select>` : f === 'icon' ? `<select ${a}>${opt(C().icons, v || 'عام')}</select>` : `<input type="text" ${a} value="${esc(v)}"${f === 'num' ? ' inputmode="numeric" style="width:70px;min-width:70px"' : ''}>`; };
    const row = (r, i) => `<tr data-i="${i}">${cols.map((c) => `<td>${cell(r, c)}</td>`).join('')}<td class="n"><button class="link" data-do="lsave" data-v="${i}">${i < 0 ? 'إضافة' : 'حفظ'}</button>${i < 0 ? '' : ` <button class="link" data-do="ldel" data-v="${i}">حذف</button>`}</td></tr>`;
    const nr = kind === 'types' ? { sizes: 'الوحدة', street: 'لا', icon: 'عام' } : kind === 'facilities' ? { types: 'الكل' } : {};
    $('view').innerHTML = `<h2>القوائم</h2><div class="chips" style="margin-bottom:14px">${Object.entries(LN).map(([k, t]) => `<label><input type="radio" name="kind" value="${k}"${k === kind ? ' checked' : ''}>${t}</label>`).join('')}</div><div class="panel wrap"><table class="t"><thead><tr>${cols.map((c) => `<th>${c[1]}`).join('')}<th></tr></thead><tbody>${row(nr, -1)}${D.lookups[kind].map(row).join('')}</tbody></table></div><p class="muted">تغيير الاسم يُطبق تلقائياً على العقارات التي تستخدمه. القيمة غير المفعلة تختفي من البحث ومن النماذج.${kind === 'types' ? ' المساحات المتاحة: الأرض، المباني، الوحدة؛ والأولى هي المستخدمة في البحث.' : ''}</p>`;
    $('view').querySelectorAll('[name=kind]').forEach((x) => { x.onchange = () => { kind = x.value; lists(); }; });
  }
  DO.lsave = (b, i) => { const r = {}, o = D.lookups[kind][i]; b.closest('tr').querySelectorAll('[data-c]').forEach((x) => { r[x.dataset.c] = x.value; }); if (i < 0 && !r.order) delete r.order; busy(b, async () => { await api('saveLookup', { kind, row: r, original: o ? { name: o.name, city: o.city } : null }); await load(); toast('تم الحفظ'); }); };
  DO.ldel = (b, i) => { const o = D.lookups[kind][i]; if (confirm(`حذف «${o.name}» من ${LN[kind]}؟`)) busy(b, async () => { await api('deleteLookup', { kind, row: { name: o.name, city: o.city } }); await load(); toast('تم الحذف'); }); };

  // ---------- الإعدادات ----------
  function settings() {
    $('view').innerHTML = `<h2>الإعدادات</h2><form class="panel" id="setf"><div class="fields" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr))">${D.settings.filter((s) => s.key && !D.readonly.includes(s.key)).map((s) => `<label>${esc(s.label)}${s.key === 'whatsapp_message' ? `<textarea data-s="${esc(s.key)}">${esc(s.value)}</textarea>` : s.key === 'ai_enabled' ? `<select data-s="${esc(s.key)}">${opt(['نعم', 'لا'], s.value || 'نعم')}</select>` : `<input type="text" data-s="${esc(s.key)}" value="${esc(s.value)}">`}<span class="muted" style="font-weight:400">${esc(s.help)}</span></label>`).join('')}</div><div class="save"><button class="btn sm">حفظ الإعدادات</button><button type="button" class="btn ghost sm" id="waTest">تجربة رسالة WhatsApp</button></div></form>`;
    const val = (k) => $('view').querySelector(`[data-s="${k}"]`)?.value ?? '';
    $('waTest').onclick = () => { const u = waLink(val('whatsapp_number'), val('whatsapp_message'), D.props[0]?.code || 'QNA-000001'); if (u) open(u, '_blank', 'noopener'); else toast('اكتب رقم WhatsApp صحيحاً أولاً.', true); };
    $('setf').onsubmit = (e) => { e.preventDefault(); const v = {}; $('view').querySelectorAll('[data-s]').forEach((x) => { v[x.dataset.s] = x.value; }); busy(e.submitter, async () => { await api('saveSettings', { values: v }); await load(); toast('تم الحفظ وتحديث الموقع'); }); };
  }

  if (token()) load().catch((e) => { if (e.code !== 'AUTH') login(e.message); }); else login(CFG.api ? '' : 'الموقع غير مربوط بالخادم بعد (apiUrl فارغ في project.config.json).');
}

/* ============================================================
   00-Odoo-Syria-Healthcare-ERP — Interactive front-end demo
   Vanilla JS, no build step, no external requests, no secrets.
   ============================================================ */
(function () {
  'use strict';
  const D = window.DATA;

  const state = {
    view: 'overview',
    rate: D.rate,
    offline: false,
    queue: [],
    audit: [],
    cart: [],
    orders: [],
    seq: { rx: 1041, lab: 5021, order: 3310, mission: 2211 },
    focus: null,
    drugs: D.drugs.map(d => Object.assign({}, d, { batches: d.batches.map(b => Object.assign({}, b)) })),
    pharmacies: D.pharmacies.map(p => Object.assign({}, p)),
    patients: D.patients.map(p => Object.assign({}, p, { visits: p.visits.map(v => Object.assign({}, v)) })),
    pharmacy: { q: '', filter: 'all', sort: 'fefo', alt: null, dispense: null },
    warehouse: { pharmacyId: D.pharmacies[0].id, lines: [{ drugId: 'd03', qty: 12 }, { drugId: 'd05', qty: 20 }] },
    clinic: { patientId: D.patients[0].id, full: false, tab: 'emr', rx: [], issued: [] },
    lab: { patientId: D.patients[0].id, testId: D.tests[0].id, value: '', sample: null, results: [] },
    transport: {
      missions: D.missions.map(m => Object.assign({}, m)),
      vehicles: D.vehicles.map(v => Object.assign({}, v, { consumables: Object.assign({}, v.consumables) })),
      form: { type: 'إسعافي', from: '', to: '', vehicle: D.vehicles[0].id, priority: 'عادية' }
    },
    equipment: { q: '', sel: null, filter: 'all' }
  };

  /* ---------------- helpers ---------------- */
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = n => new Intl.NumberFormat('en-US').format(Math.round(n));
  const sypTxt = n => nf(n) + ' ل.س';
  const usdTxt = n => '$' + (n / state.rate).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const price = n => '<b>' + sypTxt(n) + '</b> <span class="usd">' + usdTxt(n) + '</span>';
  const todayISO = () => new Date().toISOString().slice(0, 10);
  const daysTo = iso => Math.ceil((new Date(iso + 'T00:00:00') - new Date(todayISO() + 'T00:00:00')) / 86400000);
  const fmtDate = d => new Date(d).toLocaleDateString('ar-EG', { day: '2-digit', month: 'short', year: 'numeric' });
  const fmtTime = d => new Date(d).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });

  /* text slots: dynamic text is injected as real text nodes, never parsed as HTML */
  const __slots = [];
  function T(v) { const i = __slots.length; __slots.push(v == null ? '' : String(v)); return '\u0001' + i + '\u0001'; }
  function flushSlots(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) { if (walker.currentNode.nodeValue.indexOf('\u0001') >= 0) nodes.push(walker.currentNode); }
    nodes.forEach(function (node) {
      const parts = node.nodeValue.split(/(\u0001\d+\u0001)/);
      const frag = document.createDocumentFragment();
      parts.forEach(function (p) {
        const m = p.match(/^\u0001(\d+)\u0001$/);
        if (m) frag.appendChild(document.createTextNode(__slots[Number(m[1])] || ''));
        else if (p) frag.appendChild(document.createTextNode(p));
      });
      node.parentNode.replaceChild(frag, node);
    });
    __slots.length = 0;
  }

  function hash(s) {
    let x = 2166136261;
    for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); }
    return (x >>> 0).toString(16).padStart(8, '0');
  }

  function log(module, action, detail) {
    const prev = state.audit.length ? state.audit[state.audit.length - 1].hash : '00000000';
    const ts = new Date();
    const entry = {
      id: 'AUD-' + String(state.audit.length + 1).padStart(5, '0'),
      ts, module, action, detail, prev,
      hash: hash(prev + module + action + detail + ts.toISOString()),
      pending: state.offline
    };
    state.audit.push(entry);
    if (state.offline) state.queue.push(entry);
    syncChrome();
  }

  function toast(msg, kind) {
    const host = $('#toasts');
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(6px)'; el.style.transition = '.3s'; }, 3200);
    setTimeout(() => el.remove(), 3700);
  }

  function syncChrome() {
    const c = $('#auditCount'); if (c) c.textContent = state.audit.length;
    const f = $('#footAudit'); if (f) f.textContent = state.audit.length + (state.queue.length ? ' · ' + state.queue.length + ' معلّقة' : '');
    const ob = $('#offlineBtn');
    if (ob) {
      ob.textContent = state.offline ? 'وضع الانقطاع: بلا اتصال' : 'الوضع: متصل';
      ob.style.borderColor = state.offline ? 'var(--warn)' : '';
      ob.style.color = state.offline ? 'var(--warn)' : '';
    }
    const fs = $('#footState'); if (fs) fs.textContent = state.offline ? 'محلي' : 'متصل';
  }

  /* ---------------- navigation ---------------- */
  const NAV = [
    { id: 'overview', label: 'النواة الصحية', abbr: 'نواة', crumb: 'syria_health_core — النواة الصحية الموحدة' },
    { id: 'pharmacy', label: '١. الصيدليات', abbr: 'صيد', crumb: 'حزمة الصيدليات — صرف، بدائل، FEFO' },
    { id: 'warehouse', label: '٢. مستودعات الأدوية', abbr: 'مست', crumb: 'حزمة المستودعات — بونص، خطوط توزيع، ائتمان' },
    { id: 'clinic', label: '٣. العيادات والطب الاتصالي', abbr: 'عي', crumb: 'حزمة العيادات — EMR، روشتة إلكترونية' },
    { id: 'lab', label: '٤. المخابر والأشعة', abbr: 'مخ', crumb: 'حزمة المخابر — باركود، قيم مرجعية، تقارير' },
    { id: 'transport', label: '٥. النقل الطبي والإسعافي', abbr: 'نقل', crumb: 'حزمة النقل الطبي — مهام، جرد المركبة' },
    { id: 'equipment', label: '٦. التجهيزات الطبية', abbr: 'تجه', crumb: 'حزمة التجهيزات — Serial، كفالة، SLA' }
  ];

  function buildNav() {
    $('#nav').innerHTML = NAV.map(n =>
      '<button type="button" data-act="nav" data-view="' + n.id + '" class="' + (state.view === n.id ? 'active' : '') + '">' +
      '<span class="abbr">' + n.abbr + '</span><span>' + n.label + '</span></button>'
    ).join('');
  }

  /* mobile: off-canvas nav */
  function setNav(open) {
    const sb = document.getElementById('sidebar');
    const sc = document.getElementById('navScrim');
    const tg = document.getElementById('navToggle');
    if (!sb) return;
    sb.classList.toggle('open', !!open);
    if (sc) sc.classList.toggle('show', !!open);
    if (tg) tg.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('nav-open', !!open);
  }

  function render() {
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + state.view));
    const host = document.getElementById('view-' + state.view);
    host.innerHTML = VIEWS[state.view]();
    flushSlots(host);
    const item = NAV.find(n => n.id === state.view);
    if (item) $('#crumb').innerHTML = item.label + '<small>' + item.crumb + '</small>';
    buildNav();
    renderModal();
    syncChrome();
    if (state.focus) {
      const el = document.getElementById(state.focus);
      if (el) {
        el.focus();
        try { const n = el.value.length; el.setSelectionRange(n, n); } catch (e) { }
      }
      state.focus = null;
    }
  }

  /* ---------------- modal ---------------- */
  function modal(title, body, foot) {
    return '<div class="overlay" data-act="modal-close-bg"><div class="modal" role="dialog" aria-modal="true">' +
      '<div class="modal-head"><h3>' + title + '</h3><button class="btn sm x" type="button" data-act="modal-close">إغلاق</button></div>' +
      body + (foot ? '<div class="sep"></div>' + foot : '') + '</div></div>';
  }

  function renderModal() {
    const host = $('#modalHost');
    if (state.modalHTML) { host.innerHTML = state.modalHTML; flushSlots(host); return; }
    if (!state.pharmacy.dispense) { host.innerHTML = ''; return; }
    const st = state.pharmacy.dispense;
    const d = state.drugs.find(x => x.id === st.id);
    if (!d) { host.innerHTML = ''; return; }
    const stripsPerBox = Math.max(1, Math.round(d.perBox / d.perStrip));
    const batch = d.batches.find(b => b.no === st.batch) || d.batches.filter(b => daysTo(b.exp) >= 0)[0];
    const maxQty = batch ? (st.unit === 'box' ? batch.qty : batch.qty * stripsPerBox) : 0;
    const unitPrice = st.unit === 'box' ? d.price : d.price / stripsPerBox;
    const opts = d.batches.map(b => {
      const dead = daysTo(b.exp) < 0;
      return '<option value="' + esc(b.no) + '"' + (batch && batch.no === b.no ? ' selected' : '') + (dead ? ' disabled' : '') + '>' +
        T(b.no + ' — ينتهي ' + b.exp + ' — متاح ' + b.qty + ' علبة' + (dead ? ' (منتهي — محظور)' : '')) + '</option>';
    }).join('');
    host.innerHTML = modal('صرف دواء — ' + T(d.brand),
      '<div class="grid g2">' +
      '<div class="field"><label>الدفعة (FEFO — الأقرب انتهاءً أولًا)</label><select data-bind="disp-batch">' + opts + '</select></div>' +
      '<div class="field"><label>وحدة الصرف</label><select data-bind="disp-unit">' +
      '<option value="box"' + (st.unit === 'box' ? ' selected' : '') + '>علبة (' + d.perBox + ' وحدة)</option>' +
      '<option value="strip"' + (st.unit === 'strip' ? ' selected' : '') + '>شريط (' + d.perStrip + ' وحدة)</option></select></div>' +
      '<div class="field"><label>الكمية (الحد الأقصى ' + maxQty + ')</label><input type="number" min="1" max="' + maxQty + '" value="' + Math.min(st.qty, maxQty) + '" id="dispQty" data-bind="disp-qty"></div>' +
      '<div class="field"><label>السعر</label><div style="padding:8px 0">' + price(unitPrice) + ' / ' + (st.unit === 'box' ? 'علبة' : 'شريط') + '</div></div>' +
      '</div>' +
      '<div class="sep"></div><div class="stat-line"><span>الإجمالي</span><span>' + price(unitPrice * Math.min(st.qty, maxQty)) + '</span></div>' +
      '<div class="note" style="margin-top:8px">الصرف يُسجَّل في سجل التدقيق الطبي غير القابل للمسح، ويُخصم من الدفعة المحددة فقط.</div>',
      '<div style="display:flex;gap:8px;justify-content:flex-start">' +
      '<button class="btn primary" type="button" data-act="disp-add">أضف إلى الفاتورة</button>' +
      '<button class="btn ghost" type="button" data-act="modal-close">إلغاء</button></div>'
    );
    flushSlots(host);
  }

  /* ---------------- VIEW: overview ---------------- */
  function renderOverview() {
    const allBatches = state.drugs.reduce((a, d) => a.concat(d.batches.map(b => ({ d, b }))), []);
    const soon = allBatches.filter(x => { const n = daysTo(x.b.exp); return n >= 0 && n <= 120; }).length;
    const expired = allBatches.filter(x => daysTo(x.b.exp) < 0).length;
    const stockValue = state.drugs.reduce((s, d) => s + d.price * d.batches.reduce((a, b) => a + b.qty, 0), 0);
    const pkgs = [
      { id: 'pharmacy', abbr: 'صيد', t: 'الصيدليات', d: 'بيع بالعلبة أو الشريط، بحث بالمادة الفعالة والبدائل السورية، وصرف FEFO.' },
      { id: 'warehouse', abbr: 'مست', t: 'مستودعات الأدوية', d: 'شرائح بونص 10+2 و20+5، خطوط توزيع، وسقوف ائتمان الصيدليات.' },
      { id: 'clinic', abbr: 'عي', t: 'العيادات والطب الاتصالي', d: 'ملف مريض معزول الصلاحيات EMR، روشتة إلكترونية تصل للصيدلية.' },
      { id: 'lab', abbr: 'مخ', t: 'المخابر والأشعة', d: 'باركود عينات، قيم مرجعية وتنبيهات حرجة، تقارير قابلة للطباعة.' },
      { id: 'transport', abbr: 'نقل', t: 'النقل الطبي والإسعافي', d: 'تتبع المهام وجرد الأوكسجين والمستهلكات داخل كل مركبة.' },
      { id: 'equipment', abbr: 'تجه', t: 'شركات التجهيزات الطبية', d: 'تتبع Serial Numbers وعقود الكفالة والصيانة الوقائية SLA.' }
    ];
    return '' +
      '<div class="view-head">' +
      '<div><h1>نواة صحية موحدة للسوق السوري</h1>' +
      '<p>syria_health_core فوق Odoo 18 CE: تسعير مزدوج لحظي، طابور مزامنة مشفّر للعمليات بعد انقطاع الاتصال، سجل تدقيق طبي append-only بسلسلة هاش، وبوابة API محمية بـ HMAC/Bearer Token. الحزم الست تُبنى فوق نفس النواة.</p></div>' +
      '<div class="spacer"></div><span class="badge ok">Odoo 18 CE</span> <span class="badge info">Docker</span>' +
      '</div>' +
      '<div class="grid g4">' +
      kpi(state.drugs.length, 'صنف دوائي في الدليل', 'مادة فعالة + بدائل') +
      kpi(soon, 'دفعة قاربت الانتهاء', 'خلال 120 يومًا') +
      kpi(nf(stockValue / 1e6) + ' مليون ل.س', 'قيمة المخزون', usdTxt(stockValue)) +
      kpi(state.patients.length, 'ملفات مرضى', 'حقول معرِّفة مشفّرة + عزل صلاحيات') +
      '</div>' +
      '<div class="grid g2" style="margin-top:14px">' +
      '<div class="card"><h3>المعمارية</h3><p class="sub">كل حزمة ترث النواة، ولا تكتب أي منطق مالي أو أمني خاص بها.</p>' +
      '<div class="sep"></div><div class="arch">' +
      '<div class="arch-core">' +
      '<div class="item">تسعير مزدوج<br><span class="mono">SYP / USD</span></div>' +
      '<div class="item">مزامنة بعد الانقطاع<br><span class="mono">Sync Queue</span></div>' +
      '<div class="item">سجل تدقيق append-only<br><span class="mono">Hash Chain</span></div>' +
      '<div class="item">بوابة API<br><span class="mono">HMAC / Bearer</span></div>' +
      '</div>' +
      '<div class="arch-flow">▲ تعمل فوقها الحزم الست ▲</div>' +
      '<div class="arch-core" style="background:var(--surface-2);border-style:solid">' +
      '<div class="item">PostgreSQL 16<br><span class="mono">نسخ AES-256</span></div>' +
      '<div class="item">Odoo 18 CE<br><span class="mono">Python 3</span></div>' +
      '<div class="item">Docker Compose<br><span class="mono">مستخدم غير جذري</span></div>' +
      '<div class="item">RBAC + Audit<br><span class="mono">صلاحيات معزولة</span></div>' +
      '</div></div>' +
      '<div class="note" style="margin-top:10px">كل بند في هذه الكروت منفّذ في كود الحزمة، وحدود التنفيذ الموثّقة (تشفير على مستوى الحقل لا القرص، وصلاحية مالك قاعدة البيانات على الـtrigger) مذكورة في SECURITY.md §١٠.</div></div>' +
      '<div class="card"><h3>بوابة API</h3><p class="sub">نقاط النهاية REST/JSON بتوقيع HMAC إلزامي على كل طلب. هذه المعاينة لا تحتوي أي مفتاح حقيقي.</p>' +
      '<div class="sep"></div>' +
      '<div class="api-row"><span class="m">POST</span><span class="mono">/api/v1/ping</span><span class="note" style="margin-inline-start:auto">فحص الاتصال</span></div>' +
      '<div class="api-row"><span class="m">POST</span><span class="mono">/api/v1/pricing/rate</span><span class="note" style="margin-inline-start:auto">سعر الصرف المعتمد</span></div>' +
      '<div class="api-row"><span class="m">POST</span><span class="mono">/api/v1/sync/push</span><span class="note" style="margin-inline-start:auto">رفع دفعة مزامنة</span></div>' +
      '<div class="api-row"><span class="m">POST</span><span class="mono">/api/v1/sync/pull</span><span class="note" style="margin-inline-start:auto">سحب التغييرات</span></div>' +
      '<div class="api-row"><span class="m">POST</span><span class="mono">/api/v1/audit/verify</span><span class="note" style="margin-inline-start:auto">فحص سلسلة التدقيق</span></div>' +
      '<div style="display:flex;gap:8px;align-items:center;margin:10px 0"><button class="btn" type="button" data-act="token">ولّد توكن تجريبي</button><span class="note">صالح 15 دقيقة</span></div>' +
      '<div class="token-box" id="tokenBox">— لم يُولَّد توكن بعد —</div>' +
      '<div class="note" style="margin-top:8px">التوقيع الحقيقي يحدث على السيرفر؛ المفتاح يُقرأ من <span class="mono">.env</span> ولا يظهر في الواجهة أبدًا.</div>' +
      '</div></div>' +
      '<div class="card" style="margin-top:14px"><h3>الحزم الست</h3><p class="sub">اضغط على أي حزمة لتجربتها ببيانات سورية.</p>' +
      '<div class="pkg-grid">' + pkgs.map(p =>
        '<div class="pkg"><div class="abbr">' + p.abbr + '</div><b>' + p.t + '</b><p>' + p.d + '</p>' +
        '<button class="btn sm" type="button" data-act="nav" data-view="' + p.id + '">افتح الحزمة</button></div>').join('') +
      '</div></div>' +
      '<div class="grid g3" style="margin-top:14px">' +
      kpi(expired, 'دفعات منتهية محظورة من الصرف', 'تُستبعد تلقائيًا من FEFO') +
      kpi(state.orders.length, 'أوامر توزيع أنشئت في هذه الجلسة', 'بونص + ائتمان') +
      kpi(state.audit.length, 'قيود في سجل التدقيق', 'سلسلة هاش متصلة') +
      '</div>';
  }

  function kpi(v, l, h) {
    return '<div class="card kpi"><span class="v">' + v + '</span><span class="l">' + l + '</span><span class="h">' + h + '</span></div>';
  }

  /* ---------------- VIEW: pharmacy ---------------- */
  function expClass(exp) { const n = daysTo(exp); if (n < 0) return 'exp'; if (n <= 120) return 'soon'; return 'fresh'; }
  function expTxt(exp) { const n = daysTo(exp); if (n < 0) return 'منتهي'; if (n <= 120) return 'بعد ' + n + ' يوم'; return exp.slice(5, 7) + '/' + exp.slice(0, 4); }
  function drugQty(d) { return d.batches.reduce((a, b) => a + b.qty, 0); }

  function renderPharmacy() {
    const p = state.pharmacy;
    let list = state.drugs.slice();
    const q = p.q.trim();
    if (q) list = list.filter(d => (d.brand + ' ' + d.active + ' ' + d.mfr + ' ' + d.form).indexOf(q) >= 0);
    if (p.filter === 'rx') list = list.filter(d => d.rx);
    if (p.filter === 'otc') list = list.filter(d => !d.rx);
    if (p.filter === 'low') list = list.filter(d => drugQty(d) < 60);
    if (p.sort === 'name') list.sort((a, b) => a.brand.localeCompare(b.brand, 'ar'));
    if (p.sort === 'price') list.sort((a, b) => b.price - a.price);
    if (p.sort === 'fefo') list.sort((a, b) => Math.min.apply(null, a.batches.map(x => daysTo(x.exp))) - Math.min.apply(null, b.batches.map(x => daysTo(x.exp))));

    const rows = list.map(d => {
      const alt = p.alt === d.id ? '<tr class="alt-row"><td colspan="7">' + alternatives(d) + '</td></tr>' : '';
      const chips = d.batches.map(b => '<span class="batch ' + expClass(b.exp) + '">' + T(b.no + ' · ' + b.qty + ' · ' + expTxt(b.exp)) + '</span>').join(' ');
      return '<tr>' +
        '<td><div class="drug"><b>' + T(d.brand) + ' ' + (d.rx ? '<span class="badge mute" style="font-weight:600">وصفة</span>' : '') + '</b><span>' + T(d.active + ' · ' + d.strength) + '</span></div></td>' +
        '<td class="small">' + T(d.form) + '<br><span class="muted">' + T(d.perBox + ' وحدة/علبة') + '</span></td>' +
        '<td class="small">' + T(d.mfr) + '</td>' +
        '<td>' + price(d.price) + '</td>' +
        '<td class="small"><div style="display:flex;flex-wrap:wrap;gap:3px;max-width:230px">' + chips + '</div></td>' +
        '<td><b>' + drugQty(d) + '</b></td>' +
        '<td><div style="display:flex;gap:4px;flex-wrap:wrap">' +
        '<button class="btn sm" type="button" data-act="alt" data-id="' + d.id + '">' + (p.alt === d.id ? 'إخفاء' : 'بدائل') + '</button>' +
        '<button class="btn sm primary" type="button" data-act="disp-open" data-id="' + d.id + '">صرف</button>' +
        '</div></td></tr>' + alt;
    }).join('') || '<tr><td colspan="7" class="empty">لا نتائج مطابقة. جرّب اسمًا تجاريًا أو مادة فعالة مثل «باراسيتامول».</td></tr>';

    const total = state.cart.reduce((s, l) => s + l.unitPrice * l.qty, 0);
    const cart = state.cart.length ? state.cart.map((l, i) =>
      '<div class="cart-line"><div><b>' + T(l.brand) + '</b><div class="small muted">' + l.qty + ' ' + (l.unit === 'box' ? 'علبة' : 'شريط') + T(' · دفعة ' + l.batch) + '</div></div>' +
      '<div style="text-align:left"><div>' + price(l.unitPrice * l.qty) + '</div>' +
      '<button class="btn sm danger" type="button" data-act="cart-remove" data-i="' + i + '">حذف</button></div></div>'
    ).join('') : '<div class="empty">الفاتورة فارغة. اضغط «صرف» على أي صنف.</div>';

    return '' +
      '<div class="view-head"><div><h1>حزمة الصيدليات</h1>' +
      '<p>بيع بالعلبة أو الشريط، بحث بالمادة الفعالة، بدائل دوائية سورية، وصرف الأقرب انتهاءً (FEFO) مع حظر الدفعات المنتهية تلقائيًا.</p></div>' +
      '<div class="spacer"></div><span class="badge ok">' + state.drugs.length + ' صنف</span> <span class="badge warn">' + state.drugs.reduce((a, d) => a + d.batches.filter(b => daysTo(b.exp) < 0).length, 0) + ' دفعة منتهية</span></div>' +
      '<div class="side-layout"><div class="card">' +
      '<div class="toolbar"><div class="search"><input id="phSearch" type="search" placeholder="ابحث بالاسم التجاري أو المادة الفعالة (باراسيتامول، أوميبرازول…)" value="' + esc(p.q) + '" data-bind="ph-q"></div>' +
      '<select data-bind="ph-sort" style="border:1px solid var(--line);border-radius:10px;padding:8px;background:var(--surface);color:var(--ink)">' +
      opt('fefo', 'الأقرب انتهاءً (FEFO)', p.sort) + opt('name', 'الاسم', p.sort) + opt('price', 'الأعلى سعرًا', p.sort) + '</select></div>' +
      '<div class="chips" style="margin-bottom:12px">' +
      chip('all', 'الكل', p.filter) + chip('rx', 'وصفة طبية', p.filter) + chip('otc', 'بدون وصفة', p.filter) + chip('low', 'مخزون منخفض (<60)', p.filter) +
      '</div>' +
      '<div class="table-wrap"><table><thead><tr><th>الصنف</th><th>الشكل</th><th>الشركة</th><th>السعر</th><th>الدفعات</th><th>المخزون</th><th>إجراء</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="note" style="margin-top:8px">الدفعة الحمراء منتهية ولا يمكن صرفها. الشريط يُحسب من سعر العلبة ÷ عدد الشرائط.</div>' +
      '</div>' +
      '<div class="card"><h3>فاتورة الصرف</h3><p class="sub">' + state.cart.length + ' بند</p><div class="sep"></div>' + cart +
      '<div class="total"><span>الإجمالي</span><span>' + price(total) + '</span></div>' +
      '<button class="btn primary" style="width:100%;justify-content:center;margin-top:12px" type="button" data-act="checkout"' + (state.cart.length ? '' : ' disabled') + '>إتمام الصرف</button>' +
      '<div class="note" style="margin-top:10px">كل عملية صرف تُقيَّد في سجل التدقيق بسلسلة هاش، وتُخصم من الدفعة المحددة.</div>' +
      '</div></div>';
  }

  function alternatives(d) {
    const alts = state.drugs.filter(x => x.active === d.active && x.id !== d.id);
    if (!alts.length) return '<span class="small muted">لا يوجد بديل مسجّل لنفس المادة الفعالة.</span>';
    return '<div class="small" style="margin-bottom:6px"><b>' + T('بدائل بنفس المادة الفعالة «' + d.active + '»') + '</b></div><div class="alt-list">' +
      alts.map(a => '<div class="alt-item"><b>' + T(a.brand) + '</b><span class="muted">' + T(a.mfr + ' · ' + a.strength) + '</span>' + price(a.price) +
        '<button class="btn sm" type="button" data-act="disp-open" data-id="' + a.id + '">صرف</button></div>').join('') + '</div>';
  }

  function opt(v, label, cur) { return '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + label + '</option>'; }
  function chip(v, label, cur) { return '<button class="chip ' + (cur === v ? 'on' : '') + '" type="button" data-act="ph-filter" data-v="' + v + '">' + label + '</button>'; }

  /* ---------------- VIEW: warehouse ---------------- */
  function bonusOf(q) { let b = 0, r = q; while (r >= 20) { b += 5; r -= 20; } while (r >= 10) { b += 2; r -= 10; } return b; }

  function renderWarehouse() {
    const wh = state.warehouse;
    const ph = state.pharmacies.find(x => x.id === wh.pharmacyId);
    const avail = ph.limit - ph.used;
    const usedPct = Math.min(100, Math.round(ph.used / ph.limit * 100));

    const lines = wh.lines.length ? wh.lines.map((l, i) => {
      const d = state.drugs.find(x => x.id === l.drugId);
      const bonus = bonusOf(l.qty);
      const lineTotal = d.price * l.qty;
      return '<tr>' +
        '<td><select data-bind="wh-drug" data-i="' + i + '" style="border:1px solid var(--line);border-radius:8px;padding:6px;background:var(--surface);color:var(--ink);max-width:260px">' +
        state.drugs.map(x => '<option value="' + x.id + '"' + (x.id === l.drugId ? ' selected' : '') + '>' + x.brand + ' — ' + x.strength + ' (' + x.mfr + ')</option>').join('') + '</select></td>' +
        '<td><input type="number" min="1" max="500" value="' + l.qty + '" id="whQty' + i + '" data-bind="wh-qty" data-i="' + i + '" style="width:80px;border:1px solid var(--line);border-radius:8px;padding:6px;background:var(--surface);color:var(--ink)"></td>' +
        '<td>' + (bonus ? '<span class="badge ok">+' + bonus + ' مجانًا</span>' : '<span class="muted small">—</span>') + '</td>' +
        '<td>' + price(lineTotal) + '</td>' +
        '<td><button class="btn sm danger" type="button" data-act="wh-del" data-i="' + i + '">حذف</button></td></tr>';
    }).join('') : '<tr><td colspan="5" class="empty">أضف صنفًا لبدء أمر التوزيع.</td></tr>';

    const subtotal = wh.lines.reduce((s, l) => { const d = state.drugs.find(x => x.id === l.drugId); return s + d.price * l.qty; }, 0);
    const bonusBoxes = wh.lines.reduce((s, l) => s + bonusOf(l.qty), 0);
    const VAT = 0.07;
    const vatAmt = Math.round(subtotal - subtotal / (1 + VAT));
    const over = subtotal > avail;

    const orders = state.orders.length ? state.orders.map(o =>
      '<div class="stat-line"><span>' + o.no + ' · ' + o.pharmacy + '</span><span>' + price(o.total) + '</span></div>').join('')
      : '<div class="empty">لا أوامر في هذه الجلسة.</div>';

    return '' +
      '<div class="view-head"><div><h1>حزمة مستودعات الأدوية</h1>' +
      '<p>شرائح البونص 10+2 و20+5 تُحسب تلقائيًا لكل بند، مع فحص سقف ائتمان الصيدلية قبل تثبيت أمر التوزيع.</p></div>' +
      '<div class="spacer"></div><span class="badge info">3 خطوط توزيع</span></div>' +
      '<div class="side-layout"><div class="card">' +
      '<div class="toolbar"><div class="field" style="flex:1;min-width:240px"><label>الصيدلية الطالبة</label>' +
      '<select data-bind="wh-ph">' + state.pharmacies.map(x => '<option value="' + x.id + '"' + (x.id === wh.pharmacyId ? ' selected' : '') + '>' + x.name + ' — ' + x.gov + '</option>').join('') + '</select></div>' +
      '<button class="btn" type="button" data-act="wh-add" style="align-self:flex-end">+ أضف صنفًا</button></div>' +
      '<div class="grid g3" style="margin-bottom:12px">' +
      '<div class="card" style="box-shadow:none;background:var(--surface-2)"><div class="small muted">سقف الائتمان</div><b>' + sypTxt(ph.limit) + '</b></div>' +
      '<div class="card" style="box-shadow:none;background:var(--surface-2)"><div class="small muted">المستحق الحالي</div><b>' + sypTxt(ph.used) + '</b></div>' +
      '<div class="card" style="box-shadow:none;background:var(--surface-2)"><div class="small muted">المتاح</div><b style="color:' + (over ? 'var(--danger)' : 'var(--ok)') + '">' + sypTxt(avail) + '</b></div>' +
      '</div>' +
      '<div style="margin-top:14px">' +
      '<div class="bar ' + (usedPct > 90 ? 'danger' : usedPct > 70 ? 'warn' : '') + '"><i style="width:' + usedPct + '%"></i></div>' +
      '<div class="note bar-note"><span>استُهلك <bdi>' + usedPct + '%</bdi> من سقف الائتمان</span>' +
      '<span>هاتف الصيدلية: <span class="mono">' + T(ph.phone) + '</span></span></div>' +
      '</div>' +
      '<div class="sep"></div>' +
      '<div class="table-wrap"><table><thead><tr><th>الصنف</th><th>الكمية</th><th>البونص</th><th>الإجمالي</th><th></th></tr></thead><tbody>' + lines + '</tbody></table></div>' +
      '<div class="sep"></div>' +
      '<div class="stat-line"><span>قيمة الأصناف (تشمل الضريبة)</span><span>' + price(subtotal) + '</span></div>' +
      '<div class="stat-line"><span>منها ضريبة قيمة مضافة <bdi>7%</bdi></span><span>' + price(vatAmt) + '</span></div>' +
      '<div class="stat-line"><span>علب بونص مجانية</span><span>' + bonusBoxes + ' علبة</span></div>' +
      '<div class="total"><span>الصافي المستحق</span><span>' + price(subtotal) + '</span></div>' +
      '<div class="note">الأسعار المعروضة تشمل ضريبة القيمة المضافة <bdi>7%</bdi>؛ الضريبة مستخرجة من الإجمالي وليست مضافة عليه.</div>' +
      (over ? '<div class="alert" style="margin-top:10px">المبلغ يتجاوز الائتمان المتاح بـ ' + sypTxt(subtotal - avail) + '. خفّض الكميات أو حصّل دفعة أولًا.</div>' : '') +
      '<button class="btn primary" style="margin-top:12px" type="button" data-act="wh-submit"' + (wh.lines.length && !over ? '' : ' disabled') + '>تثبيت أمر التوزيع</button>' +
      '</div>' +
      '<div><div class="card"><h3>خطوط التوزيع</h3><p class="sub">تُوزَّع أوامر اليوم على أقرب خط.</p><div class="sep"></div>' +
      D.routes.map(r => '<div class="stat-line" style="flex-direction:column;align-items:stretch;gap:2px"><div style="display:flex;justify-content:space-between"><b class="small">' + T(r.id + ' — ' + r.name) + '</b><span class="badge mute">' + T(r.status) + '</span></div>' +
        '<span class="note">' + T(r.driver + ' · ' + r.vehicle + ' · ' + r.stops + ' نقاط') + '</span></div>').join('') + '</div>' +
      '<div class="card" style="margin-top:14px"><h3>أوامر هذه الجلسة</h3><div class="sep"></div>' + orders + '</div></div></div>';
  }

  /* ---------------- VIEW: clinic ---------------- */
  function renderClinic() {
    const c = state.clinic;
    const pat = state.patients.find(p => p.id === c.patientId);
    const plist = state.patients.map(p =>
      '<button type="button" data-act="clinic-patient" data-id="' + p.id + '" style="text-align:right;width:100%;cursor:pointer;border:1px solid ' +
      (p.id === c.patientId ? 'var(--brand)' : 'var(--line)') + ';background:' + (p.id === c.patientId ? 'var(--brand-soft)' : 'var(--surface)') +
      ';border-radius:10px;padding:8px 10px;margin-bottom:6px;color:inherit">' +
      '<b class="small">' + T(c.full ? p.name : p.masked) + '</b><div class="note">' + T(p.id + ' · ' + p.age + ' سنة · ' + p.gov) + '</div></button>').join('');

    const facts = '<div class="grid g2">' +
      fact('رقم الملف', pat.id) + fact('العمر / الجنس', pat.age + ' سنة · ' + pat.sex) +
      fact('المحافظة', pat.gov) + fact('الهاتف', c.full ? pat.phone : '•••• ••• •••') +
      '</div>';

    const allergy = pat.allergies.length
      ? pat.allergies.map(a => '<span class="badge danger">' + a + '</span>').join(' ')
      : '<span class="badge ok">لا حساسية مسجلة</span>';
    const chronic = pat.chronic.map(x => '<span class="badge info">' + x + '</span>').join(' ');

    const visits = pat.visits.map(v => '<div class="tl-item"><b>' + T(v.dx) + '</b><time>' + T(fmtDate(v.date) + ' · ' + v.doctor) + '</time><div class="note">الوصفة: ' + T(v.rx) + '</div></div>').join('');

    const rxRows = c.rx.length ? c.rx.map((l, i) => {
      const d = state.drugs.find(x => x.id === l.drugId);
      return '<tr><td><select data-bind="rx-drug" data-i="' + i + '" style="border:1px solid var(--line);border-radius:8px;padding:6px;background:var(--surface);color:var(--ink);max-width:230px">' +
        state.drugs.map(x => '<option value="' + x.id + '"' + (x.id === l.drugId ? ' selected' : '') + '>' + x.brand + ' — ' + x.strength + '</option>').join('') + '</select></td>' +
        '<td><input value="' + esc(l.dose) + '" id="rxDose' + i + '" data-bind="rx-dose" data-i="' + i + '" style="width:90px;border:1px solid var(--line);border-radius:8px;padding:6px;background:var(--surface);color:var(--ink)"></td>' +
        '<td><select data-bind="rx-freq" data-i="' + i + '" style="border:1px solid var(--line);border-radius:8px;padding:6px;background:var(--surface);color:var(--ink)">' +
        ['مرة يوميًا', 'مرتين يوميًا', '3 مرات يوميًا', 'عند اللزوم', 'كل 8 ساعات'].map(f => '<option' + (f === l.freq ? ' selected' : '') + '>' + f + '</option>').join('') + '</select></td>' +
        '<td><input type="number" min="1" max="90" value="' + l.days + '" data-bind="rx-days" data-i="' + i + '" style="width:70px;border:1px solid var(--line);border-radius:8px;padding:6px;background:var(--surface);color:var(--ink)"> يوم</td>' +
        '<td><button class="btn sm danger" type="button" data-act="rx-del" data-i="' + i + '">حذف</button></td></tr>';
    }).join('') : '<tr><td colspan="5" class="empty">لا بنود في الروشتة.</td></tr>';

    const issued = c.issued.length ? c.issued.map(r =>
      '<div class="audit-item"><div class="t"><span>' + r.code + '</span><span>' + fmtTime(r.at) + '</span></div>' +
      '<b>' + esc(r.patient) + '</b><div class="note">' + esc(r.lines) + ' · ' + esc(r.status) + '</div></div>').join('')
      : '<div class="empty">لم تصدر روشتات في هذه الجلسة.</div>';

    return '' +
      '<div class="view-head"><div><h1>حزمة العيادات والطب الاتصالي</h1>' +
      '<p>ملف مريض مشفّر بصلاحيات معزولة (RBAC)، وروشتة إلكترونية تُرسل مباشرة إلى الصيدلية مع فحص حساسية الدواء.</p></div>' +
      '<div class="spacer"></div><span class="badge ' + (c.full ? 'ok' : 'mute') + '">' + (c.full ? 'صلاحية طبيب معالج' : 'عرض محدود') + '</span></div>' +
      '<div class="side-layout"><div>' +
      '<div class="card" style="margin-bottom:14px"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
      '<div><h3>' + T(c.full ? pat.name : pat.masked) + '</h3><p class="sub">ملف ' + T(pat.id + ' · ' + pat.chronic.join(' · ')) + '</p></div>' +
      '<div style="margin-inline-start:auto"><button class="btn sm" type="button" data-act="clinic-full">' + (c.full ? 'إخفاء البيانات الحساسة' : 'تفعيل صلاحية الوصول الكامل') + '</button></div></div>' +
      '<div class="sep"></div>' + facts +
      '<div class="sep"></div><div class="small muted" style="margin-bottom:4px">حساسية دوائية</div><div style="margin-bottom:8px">' + allergy + '</div>' +
      '<div class="small muted" style="margin-bottom:4px">أمراض مزمنة</div><div>' + chronic + '</div></div>' +
      '<div class="card"><div class="chips" style="margin-bottom:12px">' +
      '<button class="chip ' + (c.tab === 'emr' ? 'on' : '') + '" type="button" data-act="clinic-tab" data-v="emr">الملف الطبي</button>' +
      '<button class="chip ' + (c.tab === 'rx' ? 'on' : '') + '" type="button" data-act="clinic-tab" data-v="rx">روشتة إلكترونية</button>' +
      '</div>' +
      (c.tab === 'emr'
        ? '<div class="timeline">' + (visits || '<div class="empty">لا زيارات مسجلة.</div>') + '</div>'
        : '<div class="table-wrap"><table><thead><tr><th>الدواء</th><th>الجرعة</th><th>التكرار</th><th>المدة</th><th></th></tr></thead><tbody>' + rxRows + '</tbody></table></div>' +
        '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn" type="button" data-act="rx-add">+ أضف دواءً</button>' +
        '<button class="btn primary" type="button" data-act="rx-issue"' + (c.rx.length ? '' : ' disabled') + '>إصدار الروشتة وإرسالها للصيدلية</button></div>' +
        '<div class="note" style="margin-top:8px">يُفحص كل بند مقابل حساسية المريض المسجلة قبل الإصدار.</div>') +
      '</div></div>' +
      '<div><div class="card"><h3>المرضى</h3><p class="sub">البيانات مخفية جزئيًا حتى تفعيل صلاحية الطبيب.</p><div class="sep"></div>' + plist + '</div>' +
      '<div class="card" style="margin-top:14px"><h3>روشتات هذه الجلسة</h3><div class="sep"></div>' + issued + '</div></div></div>';
  }

  function fact(l, v) { return '<div class="stat-line"><span class="muted">' + l + '</span><b>' + v + '</b></div>'; }

  /* ---------------- VIEW: lab ---------------- */
  function barcode(id) {
    const chars = id.split('');
    return '<div class="barcode">' + chars.map(c => {
      const v = c.charCodeAt(0);
      return '<i style="height:' + (55 + (v % 5) * 9) + '%;width:' + ((v % 3) + 1) + 'px"></i>';
    }).join('') + '</div>';
  }
  function flagOf(t, v) {
    if (v === '' || v === null || isNaN(v)) return null;
    const n = Number(v);
    if (n <= t.critLow || n >= t.critHigh) return 'crit';
    if (n < t.low) return 'low';
    if (n > t.high) return 'high';
    return 'ok';
  }
  const FLAG = { ok: ['ok', 'طبيعي'], low: ['warn', 'منخفض'], high: ['warn', 'مرتفع'], crit: ['danger', 'قيمة حرجة'] };

  function renderLab() {
    const l = state.lab;
    const pat = state.patients.find(p => p.id === l.patientId);
    const test = D.tests.find(t => t.id === l.testId);
    const flag = flagOf(test, l.value);
    const results = l.results.length ? l.results.map(r =>
      '<tr><td class="mono">' + esc(r.sample) + '</td><td>' + esc(r.patient) + '</td><td>' + esc(r.test) + '</td><td><b>' + esc(r.value) + '</b> ' + esc(r.unit) + '</td>' +
      '<td><span class="badge ' + FLAG[r.flag][0] + '">' + FLAG[r.flag][1] + '</span></td><td class="small muted">' + fmtTime(r.at) + '</td></tr>').join('')
      : '<tr><td colspan="6" class="empty">لا نتائج محفوظة بعد.</td></tr>';

    const sampleCard = l.sample
      ? '<div class="card" style="box-shadow:none;background:var(--surface-2)"><div style="display:flex;justify-content:space-between;align-items:center"><b class="mono">' + l.sample + '</b><span class="badge info">عينة مستلمة</span></div>' +
      barcode(l.sample) + '<div class="note">' + T(l.samplePatient + ' · ' + l.sampleTest) + '</div></div>'
      : '<div class="empty">لم تُولَّد عينة بعد.</div>';

    return '' +
      '<div class="view-head"><div><h1>حزمة المخابر والأشعة</h1>' +
      '<p>باركود عينة فريد، قيم مرجعية لكل تحليل، تنبيه أحمر عند القيم الحرجة، وتقرير جاهز للطباعة أو التصدير PDF.</p></div>' +
      '<div class="spacer"></div><span class="badge info">' + D.tests.length + ' تحليل</span></div>' +
      '<div class="grid g2">' +
      '<div class="card"><h3>استلام عينة</h3><p class="sub">توليد باركود وربطه بملف المريض.</p><div class="sep"></div>' +
      '<div class="grid g2"><div class="field"><label>المريض</label><select data-bind="lab-patient">' +
      state.patients.map(p => '<option value="' + esc(p.id) + '"' + (p.id === l.patientId ? ' selected' : '') + '>' + T(p.masked + ' — ' + p.id) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>التحليل</label><select data-bind="lab-test">' +
      D.tests.map(t => '<option value="' + t.id + '"' + (t.id === l.testId ? ' selected' : '') + '>' + t.name + '</option>').join('') + '</select></div></div>' +
      '<button class="btn primary" style="margin-top:10px" type="button" data-act="lab-sample">توليد عينة وباركود</button>' +
      '<div class="sep"></div>' + sampleCard + '</div>' +
      '<div class="card"><h3>إدخال نتيجة</h3><p class="sub">القيم المرجعية: ' + test.low + ' – ' + test.high + ' ' + test.unit + ' · الحرجة: ≤' + test.critLow + ' أو ≥' + test.critHigh + '</p><div class="sep"></div>' +
      '<div class="grid g2"><div class="field"><label>القيمة (' + test.unit + ')</label><input id="labValue" type="number" step="0.1" value="' + esc(l.value) + '" data-bind="lab-value" placeholder="اكتب القيمة"></div>' +
      '<div class="field"><label>الحالة</label><div style="padding:8px 0">' + (flag ? '<span class="badge ' + FLAG[flag][0] + '">' + FLAG[flag][1] + '</span>' : '<span class="muted small">—</span>') + '</div></div></div>' +
      (flag === 'crit' ? '<div class="alert" style="margin-top:10px">قيمة حرجة — يجب إبلاغ الطبيب المعالج فورًا وتوثيق الإبلاغ في سجل التدقيق.</div>' : '') +
      '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn primary" type="button" data-act="lab-save"' + (flag ? '' : ' disabled') + '>حفظ النتيجة</button>' +
      (flag === 'crit' ? '<button class="btn danger" type="button" data-act="lab-alert">إبلاغ الطبيب</button>' : '') +
      '<button class="btn ghost" type="button" data-act="lab-print">طباعة التقرير</button></div>' +
      '</div></div>' +
      '<div class="card" style="margin-top:14px"><h3>نتائج هذه الجلسة</h3><div class="sep"></div>' +
      '<div class="table-wrap"><table><thead><tr><th>العينة</th><th>المريض</th><th>التحليل</th><th>القيمة</th><th>الحالة</th><th>الوقت</th></tr></thead><tbody>' + results + '</tbody></table></div></div>' +
      '<div class="card" style="margin-top:14px"><h3>معاينة تقرير المخبر</h3><div class="sep"></div>' +
      '<div style="border:1px solid var(--line);border-radius:12px;padding:16px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div><b>مخبر سوريا هيلث — تقرير تحاليل</b><div class="note">مشفى المواساة · دمشق</div></div>' +
      '<div class="note mono">' + (l.sample || 'LAB-—') + '</div></div>' +
      '<div class="stat-line"><span>المريض</span><b>' + T(pat.masked + ' · ' + pat.id) + '</b></div>' +
      (l.results.length ? l.results.map(r => '<div class="stat-line"><span>' + esc(r.test) + '</span><b>' + esc(r.value) + ' ' + esc(r.unit) + ' <span class="badge ' + FLAG[r.flag][0] + '">' + FLAG[r.flag][1] + '</span></b></div>').join('') : '<div class="empty">لا نتائج بعد.</div>') +
      '<div class="note" style="margin-top:10px">القيم المرجعية معتمدة على البروفايل المخبري التجريبي. هذا التقرير للعرض فقط.</div>' +
      '</div></div>';
  }

  /* ---------------- VIEW: transport ---------------- */
  const MSTATUS = ['بانتظار', 'في الطريق', 'في الموقع', 'مكتملة'];

  function renderTransport() {
    const t = state.transport;
    const cols = MSTATUS.map(st => {
      const cards = t.missions.filter(m => m.status === st).map(m =>
        '<div class="mini-card"><b>' + esc(m.id) + ' · ' + esc(m.type) + '</b>' +
        '<div class="meta">' + esc(m.from) + ' ← ' + esc(m.to) + '</div>' +
        '<div class="meta">' + esc(m.vehicle) + ' · <span class="badge ' + (m.priority === 'حرجة' ? 'danger' : 'mute') + '">' + esc(m.priority) + '</span></div>' +
        '<div class="acts">' + (st !== 'مكتملة' ? '<button class="btn sm" type="button" data-act="mission-next" data-id="' + m.id + '">تقديم الحالة</button>' : '<span class="note">تمت</span>') + '</div></div>').join('');
      return '<div class="col"><h4><span>' + st + '</span><span class="pill">' + t.missions.filter(m => m.status === st).length + '</span></h4>' + (cards || '<div class="note">لا مهام</div>') + '</div>';
    }).join('');

    const fleet = t.vehicles.map(v => {
      const ox = Math.round(v.oxygen / 8 * 100);
      const cons = Object.keys(v.consumables).map(k => '<span class="batch">' + k + ': ' + v.consumables[k] + '</span>').join(' ');
      return '<tr><td><b>' + T(v.name) + '</b><div class="note">' + T(v.base + ' · ' + v.type) + '</div></td>' +
        '<td style="min-width:150px"><div style="display:flex;align-items:center;gap:8px"><b>' + v.oxygen + '</b> أسطوانة' +
        '<div class="bar ' + (v.oxygen <= 1 ? 'danger' : v.oxygen <= 3 ? 'warn' : '') + '" style="flex:1"><i style="width:' + ox + '%"></i></div></div></td>' +
        '<td class="small">' + cons + '</td>' +
        '<td><button class="btn sm" type="button" data-act="oxygen" data-id="' + v.id + '">تعبئة +3</button></td></tr>';
    }).join('');

    return '' +
      '<div class="view-head"><div><h1>حزمة النقل الطبي والإسعافي</h1>' +
      '<p>تتبع مهام الإسعاف والعيادات المتنقلة لحظيًا، وجرد الأوكسجين والمستهلكات داخل كل مركبة مع تنبيه عند النقص.</p></div>' +
      '<div class="spacer"></div><span class="badge info">' + t.missions.filter(m => m.status !== 'مكتملة').length + ' مهمة نشطة</span></div>' +
      '<div class="card" style="margin-bottom:14px"><h3>مهمة جديدة</h3><div class="sep"></div>' +
      '<div class="grid" style="grid-template-columns:repeat(5,minmax(0,1fr))">' +
      '<div class="field"><label>النوع</label><select data-bind="ms-type">' + ['إسعافي', 'نقل مريض', 'عيادة متنقلة'].map(x => '<option' + (t.form.type === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>من</label><input id="msFrom" value="' + esc(t.form.from) + '" placeholder="دمشق — المزة" data-bind="ms-from"></div>' +
      '<div class="field"><label>إلى</label><input id="msTo" value="' + esc(t.form.to) + '" placeholder="مشفى المواساة" data-bind="ms-to"></div>' +
      '<div class="field"><label>المركبة</label><select data-bind="ms-vehicle">' + t.vehicles.map(v => '<option value="' + esc(v.id) + '"' + (t.form.vehicle === v.id ? ' selected' : '') + '>' + T(v.name + ' — ' + v.base) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>الأولوية</label><select data-bind="ms-priority">' + ['عادية', 'حرجة'].map(x => '<option' + (t.form.priority === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div>' +
      '</div><button class="btn primary" style="margin-top:10px" type="button" data-act="mission-new">إطلاق المهمة</button></div>' +
      '<div class="kanban">' + cols + '</div>' +
      '<div class="card" style="margin-top:14px"><h3>جرد المركبات</h3><p class="sub">إتمام مهمة إسعافية يستهلك أسطوانة أوكسجين من المركبة.</p><div class="sep"></div>' +
      '<div class="table-wrap"><table><thead><tr><th>المركبة</th><th>الأوكسجين</th><th>المستهلكات</th><th></th></tr></thead><tbody>' + fleet + '</tbody></table></div></div>';
  }

  /* ---------------- VIEW: equipment ---------------- */
  function warrantyOf(dev) {
    const end = new Date(dev.start + 'T00:00:00');
    end.setMonth(end.getMonth() + dev.months);
    const active = end.getTime() > Date.now();
    const left = Math.ceil((end.getTime() - Date.now()) / 86400000);
    return { end, active, left };
  }

  function renderEquipment() {
    const e = state.equipment;
    let list = D.devices.slice();
    const q = e.q.trim();
    if (q) list = list.filter(d => (d.name + ' ' + d.serial + ' ' + d.client).indexOf(q) >= 0);
    if (e.filter === 'active') list = list.filter(d => warrantyOf(d).active);
    if (e.filter === 'expired') list = list.filter(d => !warrantyOf(d).active);

    const rows = list.map(d => {
      const w = warrantyOf(d);
      const maintDays = daysTo(d.maint);
      return '<tr><td><b>' + T(d.name) + '</b><div class="note mono">' + T(d.serial) + '</div></td>' +
        '<td class="small">' + T(d.client) + '</td>' +
        '<td>' + (w.active ? '<span class="badge ok">سارية</span><div class="note">حتى ' + w.end.toISOString().slice(0, 10) + '</div>' : '<span class="badge danger">منتهية</span><div class="note">بدأت ' + d.start + '</div>') + '</td>' +
        '<td><span class="badge ' + (d.sla <= 8 ? 'ok' : d.sla <= 24 ? 'info' : 'warn') + '">' + d.sla + ' ساعة</span></td>' +
        '<td class="small">' + d.maint + '<div class="note">' + (maintDays < 0 ? 'متأخرة ' + Math.abs(maintDays) + ' يوم' : 'بعد ' + maintDays + ' يوم') + '</div></td>' +
        '<td><button class="btn sm" type="button" data-act="eq-select" data-id="' + d.id + '">تفاصيل</button></td></tr>';
    }).join('') || '<tr><td colspan="6" class="empty">لا نتائج.</td></tr>';

    const sel = e.sel ? D.devices.find(d => d.id === e.sel) : null;
    const detail = sel ? (function () {
      const w = warrantyOf(sel);
      return '<div class="card" style="margin-top:14px"><h3>' + sel.name + '</h3><p class="sub mono">' + sel.serial + '</p><div class="sep"></div>' +
        '<div class="grid g2">' + fact('العميل', sel.client) + fact('بداية العقد', sel.start) +
        fact('نهاية الكفالة', w.end.toISOString().slice(0, 10) + (w.active ? ' (متبقي ' + w.left + ' يوم)' : ' (منتهية)')) +
        fact('زمن الاستجابة SLA', sel.sla + ' ساعة') +
        fact('قيمة العقد', price(sel.price)) + fact('الصيانة الوقائية القادمة', sel.maint) + '</div>' +
        '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">' +
        '<button class="btn primary" type="button" data-act="eq-maint" data-id="' + sel.id + '">تسجيل زيارة صيانة وقائية</button>' +
        '<button class="btn ghost" type="button" data-act="eq-close">إغلاق</button></div>' +
        '<div class="note" style="margin-top:8px">الزيارة تُجدول التالي بعد 6 أشهر وتُقيَّد في سجل التدقيق.</div></div>';
    })() : '';

    return '' +
      '<div class="view-head"><div><h1>حزمة شركات التجهيزات الطبية</h1>' +
      '<p>تتبع Serial Numbers لكل جهاز، حالة الكفالة، زمن استجابة SLA، وجدولة الصيانة الوقائية لكل عميل.</p></div>' +
      '<div class="spacer"></div><span class="badge info">' + D.devices.length + ' جهاز</span></div>' +
      '<div class="card"><div class="toolbar"><div class="search"><input id="eqSearch" type="search" placeholder="ابحث برقم Serial أو اسم الجهاز أو العميل" value="' + esc(e.q) + '" data-bind="eq-q"></div>' +
      '<div class="chips"><button class="chip ' + (e.filter === 'all' ? 'on' : '') + '" type="button" data-act="eq-filter" data-v="all">الكل</button>' +
      '<button class="chip ' + (e.filter === 'active' ? 'on' : '') + '" type="button" data-act="eq-filter" data-v="active">كفالة سارية</button>' +
      '<button class="chip ' + (e.filter === 'expired' ? 'on' : '') + '" type="button" data-act="eq-filter" data-v="expired">كفالة منتهية</button></div></div>' +
      '<div class="table-wrap"><table><thead><tr><th>الجهاز</th><th>العميل</th><th>الكفالة</th><th>SLA</th><th>الصيانة القادمة</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' + detail;
  }

  /* ---------------- audit drawer ---------------- */
  function renderAudit() {
    const items = state.audit.slice().reverse().map(a =>
      '<div class="audit-item"><div class="t"><span>' + T(a.id + ' · ' + a.module) + '</span><span>' + fmtTime(a.ts) + '</span></div>' +
      '<b>' + T(a.action) + '</b><div class="note">' + T(a.detail) + '</div>' +
      '<div class="note mono">hash ' + a.hash + ' ← prev ' + a.prev + (a.pending ? ' · بانتظار المزامنة' : '') + '</div></div>').join('');
    $('#drawer').innerHTML =
      '<div class="drawer-head"><b>سجل التدقيق الطبي</b><span class="pill">' + state.audit.length + '</span>' +
      '<button class="btn sm" style="margin-inline-start:auto" type="button" data-act="audit-verify">تحقق من السلسلة</button>' +
      '<button class="btn sm" type="button" data-act="audit-close">إغلاق</button></div>' +
      '<div class="drawer-body">' + (items || '<div class="empty">لا قيود بعد. نفّذ أي عملية في أي حزمة.</div>') +
      '<div class="note" style="margin-top:10px">كل قيد يحتوي هاش القيد السابق؛ أي تعديل أو حذف يكسر السلسلة. السجل في النظام الحقيقي append-only على مستوى قاعدة البيانات.</div></div>';
    flushSlots($('#drawer'));
  }

  /* ---------------- actions ---------------- */
  const ACTIONS = {
    nav: p => { state.view = p.view; setNav(false); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); },
    theme: () => {
      const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', cur);
      try { localStorage.setItem('sh-theme', cur); } catch (e) { }
    },
    offline: () => {
      state.offline = !state.offline;
      if (!state.offline && state.queue.length) {
        const n = state.queue.length;
        state.queue.forEach(x => { x.pending = false; });
        state.queue = [];
        log('المزامنة', 'رفع العمليات المعلقة', n + ' عملية تمت مزامنتها بعد عودة الاتصال');
        toast('تمت مزامنة ' + n + ' عملية', 'ok');
      } else if (state.offline) {
        toast('انقطع الاتصال: العمليات تُحفظ محليًا وتُزامن لاحقًا');
      }
      render();
    },
    audit: () => { renderAudit(); $('#drawer').classList.add('open'); },
    'audit-close': () => { $('#drawer').classList.remove('open'); },
    'audit-verify': () => {
      let ok = true;
      for (let i = 1; i < state.audit.length; i++) {
        if (state.audit[i].prev !== state.audit[i - 1].hash) ok = false;
      }
      toast(ok ? 'السلسلة سليمة — ' + state.audit.length + ' قيدًا متصلًا' : 'كُسرت السلسلة عند قيد معدّل', ok ? 'ok' : 'err');
    },
    token: () => {
      const rnd = new Uint16Array(8); (window.crypto || window.msCrypto).getRandomValues(rnd);
      const t = 'shc_' + Array.from(rnd, x => x.toString(16).padStart(4, '0')).join('');
      $('#tokenBox').textContent = 'Authorization: Bearer ' + t + '\nX-Signature: ' + hash(t).repeat(4).slice(0, 32) + ' · exp 15m';
      log('النواة', 'توليد توكن API تجريبي', 'توكن وهمي للعرض — لا يوجد مفتاح حقيقي في الواجهة');
    },
    'modal-close': () => { state.dispense = null; state.modalHTML = null; render(); },
    'modal-close-bg': (p, el, ev) => { if (ev.target === el) { state.dispense = null; state.modalHTML = null; render(); } },
    'ph-filter': p => { state.pharmacy.filter = p.v; render(); },
    alt: p => { state.pharmacy.alt = state.pharmacy.alt === p.id ? null : p.id; render(); },
    'disp-open': p => { state.pharmacy.dispense = { id: p.id, unit: 'box', qty: 1, batch: null }; render(); },
    'disp-add': () => {
      const st = state.pharmacy.dispense; if (!st) return;
      const d = state.drugs.find(x => x.id === st.id);
      const stripsPerBox = Math.max(1, Math.round(d.perBox / d.perStrip));
      const batch = d.batches.find(b => b.no === st.batch) || d.batches.filter(b => daysTo(b.exp) >= 0)[0];
      if (!batch) { toast('لا دفعة صالحة لهذا الصنف', 'err'); return; }
      if (daysTo(batch.exp) < 0) { toast('الدفعة منتهية الصلاحية — الصرف محظور', 'err'); return; }
      const qty = Math.max(1, Math.min(Number(st.qty) || 1, st.unit === 'box' ? batch.qty : batch.qty * stripsPerBox));
      const unitPrice = st.unit === 'box' ? d.price : d.price / stripsPerBox;
      state.cart.push({ drugId: d.id, brand: d.brand, unit: st.unit, qty, unitPrice, batch: batch.no });
      state.dispense = null;
      toast('أُضيف إلى الفاتورة: ' + d.brand, 'ok');
      render();
    },
    'cart-remove': p => { state.cart.splice(Number(p.i), 1); render(); },
    checkout: () => {
      if (!state.cart.length) return;
      const total = state.cart.reduce((s, l) => s + l.unitPrice * l.qty, 0);
      state.cart.forEach(l => {
        const d = state.drugs.find(x => x.id === l.drugId);
        const b = d.batches.find(x => x.no === l.batch);
        if (!b) return;
        const stripsPerBox = Math.max(1, Math.round(d.perBox / d.perStrip));
        b.qty = Math.max(0, b.qty - (l.unit === 'box' ? l.qty : Math.ceil(l.qty / stripsPerBox)));
      });
      const no = 'INV-' + (state.seq.order++);
      log('الصيدليات', 'فاتورة صرف', no + ' — ' + state.cart.length + ' بند — ' + sypTxt(total));
      state.modalHTML = modal('تم الصرف — ' + no,
        '<div class="stat-line"><span>عدد البنود</span><b>' + state.cart.length + '</b></div>' +
        '<div class="stat-line"><span>الإجمالي</span><b>' + sypTxt(total) + ' · ' + usdTxt(total) + '</b></div>' +
        '<div class="stat-line"><span>سجل التدقيق</span><b>' + state.audit[state.audit.length - 1].id + '</b></div>' +
        '<div class="note" style="margin-top:8px">تم خصم الكميات من الدفعات المحددة (FEFO) وتسجيل العملية بسلسلة هاش.</div>',
        '<button class="btn primary" type="button" data-act="modal-close">تم</button>');
      state.cart = [];
      render();
    },
    'wh-add': () => { state.warehouse.lines.push({ drugId: state.drugs[0].id, qty: 10 }); render(); },
    'wh-del': p => { state.warehouse.lines.splice(Number(p.i), 1); render(); },
    'wh-submit': () => {
      const wh = state.warehouse;
      const ph = state.pharmacies.find(x => x.id === wh.pharmacyId);
      const total = wh.lines.reduce((s, l) => { const d = state.drugs.find(x => x.id === l.drugId); return s + d.price * l.qty; }, 0);
      if (total > ph.limit - ph.used) { toast('المبلغ يتجاوز الائتمان المتاح', 'err'); return; }
      const no = 'DO-' + (state.seq.order++);
      ph.used += total;
      const bonus = wh.lines.reduce((s, l) => s + bonusOf(l.qty), 0);
      state.orders.push({ no, pharmacy: ph.name, total, bonus });
      log('المستودعات', 'أمر توزيع', no + ' — ' + ph.name + ' — ' + sypTxt(total) + ' — بونص ' + bonus + ' علبة');
      wh.lines = [];
      toast('أمر التوزيع ' + no + ' مثبت على خط ' + D.routes[0].id, 'ok');
      render();
    },
    'clinic-patient': p => { state.clinic.patientId = p.id; state.clinic.rx = []; render(); },
    'clinic-full': () => {
      state.clinic.full = !state.clinic.full;
      log('العيادات', state.clinic.full ? 'تفعيل صلاحية الوصول الكامل' : 'إخفاء البيانات الحساسة', 'ملف ' + state.clinic.patientId);
      render();
    },
    'clinic-tab': p => { state.clinic.tab = p.v; render(); },
    'rx-add': () => { state.clinic.rx.push({ drugId: state.drugs[0].id, dose: 'قرص', freq: 'مرتين يوميًا', days: 7 }); render(); },
    'rx-del': p => { state.clinic.rx.splice(Number(p.i), 1); render(); },
    'rx-issue': () => {
      const c = state.clinic;
      const pat = state.patients.find(p => p.id === c.patientId);
      const conflicts = [];
      c.rx.forEach(l => {
        const d = state.drugs.find(x => x.id === l.drugId);
        pat.allergies.forEach(al => {
          if (al === 'بنسلين' && (d.active.indexOf('أموكسيسيلين') >= 0 || d.active.indexOf('بنسلين') >= 0)) conflicts.push(d.brand + ' × حساسية ' + al);
          if (al === 'أسبرين' && d.active.indexOf('ديكلوفيناك') >= 0) conflicts.push(d.brand + ' × تحسس متصالب مع ' + al);
        });
      });
      if (conflicts.length) {
        toast('حظر الصرف: ' + conflicts[0], 'err');
        log('العيادات', 'حظر روشتة — تعارض حساسية', pat.id + ' — ' + conflicts.join(' / '));
        render();
        return;
      }
      const code = 'RX-2026-' + String(state.seq.rx++).padStart(4, '0');
      const lines = c.rx.map(l => { const d = state.drugs.find(x => x.id === l.drugId); return d.brand + ' ' + l.dose + ' — ' + l.freq + ' — ' + l.days + ' يوم'; }).join(' · ');
      c.issued.unshift({ code, patient: c.full ? pat.name : pat.masked, lines, status: 'أُرسلت إلى صيدلية الشفاء — دمشق', at: new Date() });
      log('العيادات', 'إصدار روشتة إلكترونية', code + ' — ' + pat.id + ' — ' + c.rx.length + ' دواء');
      c.rx = [];
      toast('الروشتة ' + code + ' أُرسلت للصيدلية', 'ok');
      render();
    },
    'lab-sample': () => {
      const l = state.lab;
      const id = 'LAB-26-' + String(state.seq.lab++);
      const pat = state.patients.find(p => p.id === l.patientId);
      const test = D.tests.find(t => t.id === l.testId);
      l.sample = id;
      l.samplePatient = pat.masked + ' · ' + pat.id;
      l.sampleTest = test.name;
      log('المخابر', 'استلام عينة', id + ' — ' + pat.id + ' — ' + test.name);
      toast('تم توليد العينة ' + id, 'ok');
      render();
    },
    'lab-save': () => {
      const l = state.lab;
      const test = D.tests.find(t => t.id === l.testId);
      const pat = state.patients.find(p => p.id === l.patientId);
      const f = flagOf(test, l.value);
      if (!f) return;
      l.results.push({ sample: l.sample || 'LAB-26-—', patient: pat.masked, test: test.name, unit: test.unit, value: l.value, flag: f, at: new Date() });
      log('المخابر', 'نتيجة تحليل', test.name + ' = ' + l.value + ' ' + test.unit + ' (' + FLAG[f][1] + ') — ' + (l.sample || 'بدون عينة'));
      if (f === 'crit') toast('قيمة حرجة — أبلغ الطبيب فورًا', 'err'); else toast('حُفظت النتيجة', 'ok');
      l.value = '';
      render();
    },
    'lab-alert': () => {
      const l = state.lab;
      log('المخابر', 'إبلاغ الطبيب عن قيمة حرجة', (l.sample || 'بدون عينة') + ' — تم الإبلاغ وتوثيق الوقت');
      toast('تم تسجيل إبلاغ الطبيب في سجل التدقيق', 'ok');
      render();
    },
    'lab-print': () => { window.print(); },
    'mission-new': () => {
      const f = state.transport.form;
      if (!f.from.trim() || !f.to.trim()) { toast('اكتب نقطة الانطلاق والوصول', 'err'); return; }
      const id = 'MS-' + (state.seq.mission++);
      state.transport.missions.unshift({ id, type: f.type, from: f.from, to: f.to, vehicle: f.vehicle, priority: f.priority, status: 'بانتظار' });
      log('النقل الطبي', 'مهمة جديدة', id + ' — ' + f.from + ' ← ' + f.to + ' — ' + f.vehicle);
      state.transport.form.from = ''; state.transport.form.to = '';
      toast('أُطلقت المهمة ' + id, 'ok');
      render();
    },
    'mission-next': p => {
      const m = state.transport.missions.find(x => x.id === p.id); if (!m) return;
      const i = MSTATUS.indexOf(m.status);
      if (i < MSTATUS.length - 1) m.status = MSTATUS[i + 1];
      if (m.status === 'مكتملة') {
        const v = state.transport.vehicles.find(x => x.id === m.vehicle);
        if (v) { v.oxygen = Math.max(0, v.oxygen - 1); if (v.oxygen <= 1) toast('أوكسجين ' + v.name + ' منخفض (' + v.oxygen + ')', 'err'); }
        log('النقل الطبي', 'إتمام مهمة', m.id + ' — ' + m.to + ' — استهلاك أسطوانة أوكسجين');
      } else {
        log('النقل الطبي', 'تحديث حالة مهمة', m.id + ' → ' + m.status);
      }
      render();
    },
    oxygen: p => {
      const v = state.transport.vehicles.find(x => x.id === p.id); if (!v) return;
      v.oxygen = Math.min(8, v.oxygen + 3);
      log('النقل الطبي', 'تعبئة أوكسجين', v.name + ' → ' + v.oxygen + ' أسطوانة');
      toast('تمت تعبئة ' + v.name, 'ok');
      render();
    },
    'eq-select': p => { state.equipment.sel = p.id; render(); },
    'eq-close': () => { state.equipment.sel = null; render(); },
    'eq-filter': p => { state.equipment.filter = p.v; render(); },
    'eq-maint': p => {
      const d = D.devices.find(x => x.id === p.id); if (!d) return;
      const nd = new Date(d.maint + 'T00:00:00'); nd.setMonth(nd.getMonth() + 6);
      const prev = d.maint;
      d.maint = nd.toISOString().slice(0, 10);
      log('التجهيزات', 'صيانة وقائية', d.serial + ' — من ' + prev + ' إلى ' + d.maint);
      toast('سُجلت الصيانة، الموعد القادم ' + d.maint, 'ok');
      render();
    }
  };

  /* ---------------- field bindings ---------------- */
  function onField(e) {
    const el = e.target.closest('[data-bind]');
    if (!el) return;
    if (el.tagName !== 'SELECT' && e.type === 'change') return;
    const b = el.dataset.bind;
    const v = el.value;
    const i = el.dataset.i !== undefined ? Number(el.dataset.i) : -1;
    switch (b) {
      case 'ph-q': state.pharmacy.q = v; state.focus = 'phSearch'; break;
      case 'ph-sort': state.pharmacy.sort = v; break;
      case 'disp-batch': state.pharmacy.dispense.batch = v; break;
      case 'disp-unit': state.pharmacy.dispense.unit = v; state.pharmacy.dispense.qty = 1; break;
      case 'disp-qty': state.pharmacy.dispense.qty = Number(v) || 1; state.focus = 'dispQty'; break;
      case 'wh-ph': state.warehouse.pharmacyId = v; break;
      case 'wh-drug': state.warehouse.lines[i].drugId = v; break;
      case 'wh-qty': state.warehouse.lines[i].qty = Math.max(1, Number(v) || 1); state.focus = 'whQty' + i; break;
      case 'rx-drug': state.clinic.rx[i].drugId = v; break;
      case 'rx-dose': state.clinic.rx[i].dose = v; state.focus = 'rxDose' + i; break;
      case 'rx-freq': state.clinic.rx[i].freq = v; break;
      case 'rx-days': state.clinic.rx[i].days = Math.max(1, Number(v) || 1); break;
      case 'lab-patient': state.lab.patientId = v; break;
      case 'lab-test': state.lab.testId = v; state.lab.value = ''; break;
      case 'lab-value': state.lab.value = v; state.focus = 'labValue'; break;
      case 'ms-type': state.transport.form.type = v; break;
      case 'ms-from': state.transport.form.from = v; state.focus = 'msFrom'; break;
      case 'ms-to': state.transport.form.to = v; state.focus = 'msTo'; break;
      case 'ms-vehicle': state.transport.form.vehicle = v; break;
      case 'ms-priority': state.transport.form.priority = v; break;
      case 'eq-q': state.equipment.q = v; state.focus = 'eqSearch'; break;
      default: return;
    }
    render();
  }

  /* ---------------- views map + init ---------------- */
  const VIEWS = {
    overview: renderOverview, pharmacy: renderPharmacy, warehouse: renderWarehouse,
    clinic: renderClinic, lab: renderLab, transport: renderTransport, equipment: renderEquipment
  };

  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = ACTIONS[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el.dataset, el, e); }
  });
  document.addEventListener('input', onField);
  document.addEventListener('change', onField);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setNav(false); state.dispense = null; state.modalHTML = null; render(); } });

  function init() {
    try {
      const th = localStorage.getItem('sh-theme');
      if (th) document.documentElement.setAttribute('data-theme', th);
    } catch (e) { }
    const tg = document.getElementById('navToggle');
    if (tg) tg.addEventListener('click', function () { setNav(!document.getElementById('sidebar').classList.contains('open')); });
    const nc = document.getElementById('navClose');
    if (nc) nc.addEventListener('click', function () { setNav(false); });
    const sc = document.getElementById('navScrim');
    if (sc) sc.addEventListener('click', function () { setNav(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 767) setNav(false); });
    const r = $('#rate');
    if (r) r.addEventListener('input', function () { state.rate = Number(r.value) || D.rate; render(); });
    log('النواة', 'تهيئة الجلسة', 'تحميل دليل الأدوية والحزم الست — بيانات تجريبية');
    render();
  }

  init();
})();

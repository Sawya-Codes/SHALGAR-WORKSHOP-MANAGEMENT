/* =====================================================================
   SHALGAR FABRICATION - ui.js : shared UI (shell, navigation, dialogs, form
   helpers, order/stage widgets, shop-floor actions). Frontend demo only.
   ===================================================================== */
'use strict';

/* ---------- Navigation (menu items are filtered by role permissions) ---------- */
var NAV = [
  { g: 'DASHBOARD', items: [{ t: 'Dashboard / Overview', h: 'dashboard.html', p: 'dashboard.view' }] },
  { g: 'MANAGE', items: [
    { t: 'Users', h: 'users.html', p: 'users.manage' }, { t: 'Roles', h: 'roles.html', p: 'roles.manage' },
    { t: 'Products', h: 'products.html', p: 'products.manage' }, { t: 'Process', h: 'processes.html', p: 'processes.manage' },
    { t: 'Product-Process Mapping', h: 'mapping.html', p: 'mapping.manage' }] },
  { g: 'LEAD MANAGEMENT', items: [
    { t: 'Create Lead', h: 'lead-form.html', p: 'leads.create' }, { t: 'Show All Leads', h: 'leads.html', p: 'leads.view' },
    { t: 'Edit Lead', h: 'leads.html?mode=edit', p: 'leads.edit' }, { t: 'Delete Lead', h: 'leads.html?mode=delete', p: 'leads.delete' },
    { t: 'Take Measurement', h: 'leads.html?mode=measure', p: 'leads.measure' }] },
  { g: 'QUOTATION MANAGEMENT', items: [
    { t: 'Show All Leads', h: 'leads.html?mode=quote', p: 'quotes.create' }, { t: 'Generate Quotation', h: 'quotation-form.html', p: 'quotes.create' },
    { t: 'Revise Quotation', h: 'quotations.html?mode=revise', p: 'quotes.revise' }, { t: 'Delete Quotation', h: 'quotations.html?mode=delete', p: 'quotes.delete' },
    { t: 'Show Quotations', h: 'quotations.html', p: 'quotes.view' }] },
  { g: 'ORDER MANAGEMENT', items: [
    { t: 'Create Sales Order', h: 'order-form.html', p: 'so.create', s: 'Sales Order' }, { t: 'Edit Sales Order', h: 'orders.html?mode=edit', p: 'so.edit', s: 'Sales Order' },
    { t: 'Delete Sales Order', h: 'orders.html?mode=delete', p: 'so.delete', s: 'Sales Order' }, { t: 'Create Work Order', h: 'workorders.html?mode=create', p: 'wo.create', s: 'Work Order' },
    { t: 'Edit Work Order', h: 'workorders.html?mode=edit', p: 'wo.edit', s: 'Work Order' }, { t: 'Delete Work Order', h: 'workorders.html?mode=delete', p: 'wo.delete', s: 'Work Order' },
    { t: 'Check Order Status', h: 'order-status.html', p: 'status.view', s: 'Order Status' }, { t: 'Update Order Status', h: 'order-status.html?mode=update', p: 'status.update', s: 'Order Status' },
    { t: 'Show Orders', h: 'orders.html', p: 'so.view' }] },
  { g: 'WORKSHOP', items: [
    { t: 'My Work Queue', h: 'workshop.html', p: 'workshop.queue' },
    { t: 'Show Orders', h: 'orders.html?view=workshop', p: 'workshop.orders', hideIf: 'so.view' }] }
];

/* ---------- Small helpers ---------- */
var E = U.esc;
var UI = {
  q: function (name) { return new URLSearchParams(location.search).get(name); },
  file: function () { var f = location.pathname.split('/').pop(); return f || 'index.html'; },
  has: function (p) {
    if (!p) return true;
    if (Array.isArray(p)) return p.some(function (x) { return Auth.can(x); });
    return Auth.can(p);
  },
  badgeCls: function (s) {
    var m = {
      'New': 'b-blue', 'Contacted': 'b-blue', 'Measurement Taken': 'b-purple', 'Quotation Sent': 'b-amber', 'Converted': 'b-green', 'Lost': 'b-red',
      'Draft': 'b-grey', 'Sent': 'b-blue', 'Revised': 'b-purple', 'Accepted': 'b-green', 'Rejected': 'b-red',
      'Pending': 'b-grey', 'Started': 'b-blue', 'Completed': 'b-green', 'On Hold': 'b-amber', 'Rework Required': 'b-red',
      'Issued': 'b-blue', 'Active': 'b-green', 'Inactive': 'b-grey'
    };
    return m[s] || 'b-grey';
  },
  badge: function (text, cls) { return '<span class="badge ' + (cls || UI.badgeCls(text)) + '">' + E(text) + '</span>'; },
  empty: function (title, text) { return '<div class="card empty"><b>' + E(title) + '</b>' + (text ? E(text) : '') + '</div>'; },
  modeBanner: function (mode, map) {
    return mode && map[mode] ? '<div class="alert alert-info" role="status">' + map[mode] + '</div>' : '';
  },
  head: function (title, sub, actions) {
    return '<div class="page-head"><div><h1>' + E(title) + '</h1>' + (sub ? '<div class="sub">' + E(sub) + '</div>' : '') + '</div><div class="row">' + (actions || '') + '</div></div>';
  },
  /* Responsive table: becomes stacked cards on phones */
  table: function (cols, rows) {
    var h = '<div class="table-wrap rt"><table class="t rt-table"><thead><tr>' + cols.map(function (c) { return '<th scope="col">' + E(c.h) + '</th>'; }).join('') + '</tr></thead><tbody>';
    rows.forEach(function (r) {
      h += '<tr>' + cols.map(function (c) {
        return '<td data-label="' + E(c.h) + '" class="' + (c.cls || '') + (c.h ? '' : ' no-label') + '">' + c.c(r) + '</td>';
      }).join('') + '</tr>';
    });
    return h + '</tbody></table></div>';
  },
  /* Delegated click handling via data-act attributes */
  actions: function (root, map) {
    var first = !root._actMap;
    root._actMap = map; /* re-registering replaces handlers, never stacks listeners */
    if (!first) return;
    root.addEventListener('click', function (e) {
      var t = e.target.closest('[data-act]');
      if (!t || !root.contains(t)) return;
      var fn = root._actMap[t.getAttribute('data-act')];
      if (fn) { e.preventDefault(); fn(t, e); }
    });
  },
  toast: function (msg, type) {
    var box = document.getElementById('toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    var t = document.createElement('div'); t.className = 'toast ' + (type || 'ok'); t.textContent = msg; box.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, type === 'err' ? 6000 : 3800);
  },
  modal: function (o) {
    var bg = document.createElement('div'); bg.className = 'modal-bg'; bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-modal', 'true');
    bg.innerHTML = '<div class="modal' + (o.wide ? ' wide' : '') + '"><div class="modal-h"><h2>' + E(o.title) + '</h2><button type="button" class="x" aria-label="Close" data-close>&times;</button></div>' +
      '<div class="modal-b">' + o.body + '</div><div class="modal-f"></div></div>';
    var prevFocus = document.activeElement;
    function close() { document.removeEventListener('keydown', onKey); if (bg.parentNode) bg.parentNode.removeChild(bg); if (prevFocus && prevFocus.focus) { try { prevFocus.focus(); } catch (e) { /* ignore */ } } }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    bg.querySelector('[data-close]').addEventListener('click', close);
    var foot = bg.querySelector('.modal-f'); var primary = null;
    (o.buttons || [{ text: 'Close' }]).forEach(function (b) {
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn ' + (b.cls || ''); btn.textContent = b.text;
      btn.addEventListener('click', function () { if (b.onClick) { if (b.onClick(close, bg) === false) return; } close(); });
      if ((b.cls || '').indexOf('btn-primary') >= 0 || (b.cls || '').indexOf('solid') >= 0) primary = btn;
      foot.appendChild(btn);
    });
    var form = bg.querySelector('form');
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); if (primary) primary.click(); });
    document.body.appendChild(bg);
    var first = bg.querySelector('input:not([type=hidden]):not([readonly]),select,textarea');
    (first || bg.querySelector('.btn')).focus();
    if (o.onOpen) o.onOpen(bg, close);
    return { el: bg, close: close };
  },
  /* message is trusted HTML (escape user data before passing) */
  confirm: function (o, cb) {
    return UI.modal({
      title: o.title || 'Please confirm', body: '<p>' + o.message + '</p>' + (o.html || ''),
      buttons: [{ text: o.cancel || 'Cancel' }, { text: o.ok || 'Confirm', cls: o.danger ? 'btn-danger solid' : 'btn-primary', onClick: function (close, el) { return cb(el); } }]
    });
  },
  alertBox: function (title, message) { return UI.modal({ title: title, body: '<p>' + message + '</p>', buttons: [{ text: 'OK', cls: 'btn-primary' }] }); },
  formError: function (root, msg) {
    var e = root.querySelector('.form-error');
    if (!e) { e = document.createElement('div'); e.className = 'form-error'; e.setAttribute('role', 'alert'); var f = root.querySelector('form') || root; f.insertBefore(e, f.firstChild); }
    e.textContent = msg; e.classList.remove('hide'); e.scrollIntoView({ block: 'nearest' });
    return false;
  },
  clearError: function (root) { var e = root.querySelector('.form-error'); if (e) e.classList.add('hide'); },
  print: function () { window.print(); },

  /* ---------- Page shell ---------- */
  landing: function (user) {
    var r = Auth.role(user); var has = function (p) { return r.permissions.indexOf(p) >= 0; };
    if (has('dashboard.view')) return 'dashboard.html';
    if (has('workshop.queue')) return 'workshop.html';
    var first = null;
    NAV.forEach(function (g) { g.items.forEach(function (i) { if (!first && has(i.p)) first = i.h; }); });
    return first || 'index.html';
  },
  /* Collapsed / expanded state of menu sections is remembered in this browser */
  navState: function () { try { return JSON.parse(localStorage.getItem('SHALGAR_fab_nav_state_v1')) || {}; } catch (e) { return {}; } },
  saveNavState: function (s) { try { localStorage.setItem('SHALGAR_fab_nav_state_v1', JSON.stringify(s)); } catch (e) { /* ignore */ } },
  menuHtml: function (cur) {
    var st = UI.navState(), n = 0;
    function link(i) { return '<a href="' + i.h + '"' + (i.h === cur ? ' class="active" aria-current="page"' : '') + '>' + E(i.t) + '</a>'; }
    function sec(key, title, cls, inner, hasActive, defCollapsed) {
      var collapsed = hasActive ? false : (st[key] !== undefined ? st[key] : defCollapsed);
      var id = 'navsec' + (++n);
      return '<div class="nav-sec ' + cls + (collapsed ? ' collapsed' : '') + '" data-key="' + E(key) + '"><button type="button" class="nav-toggle" aria-expanded="' + (!collapsed) + '" aria-controls="' + id + '"><span>' + E(title) + '</span><span class="chev" aria-hidden="true"></span></button><div class="nav-items" id="' + id + '">' + inner + '</div></div>';
    }
    var h = '';
    NAV.forEach(function (g) {
      var items = g.items.filter(function (i) { return Auth.can(i.p) && !(i.hideIf && Auth.can(i.hideIf)); });
      if (!items.length) return;
      var inner = '', i = 0;
      while (i < items.length) {
        var s = items[i].s;
        if (!s) { inner += link(items[i]); i++; continue; }
        var sub = [];
        while (i < items.length && items[i].s === s) { sub.push(items[i]); i++; }
        inner += sec(g.g + '/' + s, s, 'sub', sub.map(link).join(''), sub.some(function (x) { return x.h === cur; }), true);
      }
      h += sec(g.g, g.g, 'group', inner, items.some(function (x) { return x.h === cur; }), false);
    });
    return h;
  },
  /* opts: title, perm, nav (active menu href), crumbs [[label,href]], render(view,user) */
  boot: function (o) {
    var user = Auth.user();
    if (!user) { location.replace('index.html'); return; }
    var role = Auth.role(user);
    document.title = o.title + ' | SHALGAR FABRICATION';
    var mode = UI.q('mode');
    var cur = o.nav || (UI.file() + (mode ? '?mode=' + mode : '') + (UI.q('view') ? '?view=' + UI.q('view') : ''));
    var queueLink = Auth.can('workshop.queue') && UI.file() !== 'workshop.html' ? '<a class="btn btn-sm btn-primary" href="workshop.html">My Work Queue</a>' : '';
    document.getElementById('app').innerHTML =
      '<div class="app-shell"><aside class="sidebar" id="sidebar" aria-label="Main navigation"><div class="brand"><img src="assets/img/logo.svg" alt=""><div><b>SHALGAR FABRICATION</b><span>Workshop Management System</span></div></div>' +
      '<nav class="nav" aria-label="Primary">' + UI.menuHtml(cur) + '</nav></aside><div class="overlay" id="overlay"></div>' +
      '<div class="main"><div class="demo-banner">Demo prototype: login, permissions and data are stored only in this browser (localStorage) and are not secure or shared across devices.</div>' +
      '<header class="topbar"><button type="button" class="btn btn-sm menu-btn" id="menuBtn" aria-label="Open menu" aria-controls="sidebar">&#9776; Menu</button><span class="brand-mini">SHALGAR FABRICATION</span><span class="spacer"></span>' + queueLink +
      '<div class="user-chip"><b>' + E(Auth.fullName(user)) + '</b><span>' + E(role.name) + '</span></div><button type="button" class="btn btn-sm" id="logoutBtn">Logout</button></header>' +
      '<main class="content" id="view" tabindex="-1"></main></div></div>';
    document.body.classList.remove('nav-open');
    var desktop = window.matchMedia('(min-width: 901px)');
    var sbKey = 'SHALGAR_fab_sidebar_collapsed';
    try { document.body.classList.toggle('nav-collapsed', localStorage.getItem(sbKey) === '1'); } catch (e) { /* ignore */ }
    var menuBtn = document.getElementById('menuBtn');
    function syncBtn() {
      var open = desktop.matches ? !document.body.classList.contains('nav-collapsed') : document.body.classList.contains('nav-open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Collapse menu' : 'Open menu');
    }
    menuBtn.addEventListener('click', function () {
      if (desktop.matches) {
        var c = document.body.classList.toggle('nav-collapsed');
        try { localStorage.setItem(sbKey, c ? '1' : '0'); } catch (e) { /* ignore */ }
      } else document.body.classList.toggle('nav-open');
      syncBtn();
    });
    syncBtn();
    document.getElementById('sidebar').addEventListener('click', function (e) {
      var b = e.target.closest('.nav-toggle');
      if (!b) return;
      var s = b.parentNode, c = s.classList.toggle('collapsed'), st = UI.navState();
      b.setAttribute('aria-expanded', String(!c));
      st[s.getAttribute('data-key')] = c; UI.saveNavState(st);
    });
    document.getElementById('overlay').addEventListener('click', function () { document.body.classList.remove('nav-open'); syncBtn(); });
    document.getElementById('logoutBtn').addEventListener('click', function () { Auth.logout(); location.href = 'index.html'; });
    var view = document.getElementById('view');
    var crumbs = '<div class="crumbs"><a href="' + UI.landing(user) + '">Home</a>' + (o.crumbs || []).map(function (c) { return ' / ' + (c[1] ? '<a href="' + c[1] + '">' + E(c[0]) + '</a>' : E(c[0])); }).join('') + '</div>';
    if (o.perm && !UI.has(o.perm)) {
      view.innerHTML = crumbs + '<div class="card empty"><b>Access denied</b>Your role (' + E(role.name) + ') is not allowed to open this page. <div class="mt"><a class="btn btn-primary" href="' + UI.landing(user) + '">Go to my home page</a></div></div>';
      return;
    }
    view.innerHTML = crumbs + '<div id="pg"></div>';
    o.render(document.getElementById('pg'), user);
  },
  docHead: function (title, rowsHtml) {
    var c = Company();
    return '<div class="doc-head"><div class="co"><img src="assets/img/logo.svg" alt=""><div><h1>' + E(c.name) + '</h1><div class="small">' + E(c.tagline) + '<br>' + E(c.address) + '<br>Mob: ' + E(c.mobile) + ' | Ph: ' + E(c.phone) + '</div></div></div>' +
      '<div class="right"><span class="doc-title">' + E(title) + '</span><div class="kv mt" style="justify-content:end">' + rowsHtml + '</div></div></div>';
  },
  docBar: function (backHref, extra) {
    return '<div class="doc-bar no-print"><a class="btn" href="' + backHref + '">&larr; Back</a><button type="button" class="btn btn-primary" data-act="print">Print / Save as PDF</button>' + (extra || '') + '</div>';
  }
};

/* ---------- Form helpers ---------- */
var F = {
  attr: function (o) { return (o.req ? ' required' : '') + (o.ro ? ' readonly' : '') + (o.attr ? ' ' + o.attr : ''); },
  wrap: function (id, label, inner, o) {
    return '<div class="field' + (o.full ? ' full' : '') + '"><label for="' + id + '">' + E(label) + (o.req ? ' <span class="req" aria-hidden="true">*</span>' : '') + '</label>' + inner + (o.hint ? '<span class="hint">' + E(o.hint) + '</span>' : '') + '</div>';
  },
  input: function (id, label, val, o) {
    o = o || {};
    return F.wrap(id, label, '<input id="' + id + '" name="' + id + '" type="' + (o.type || 'text') + '" value="' + E(val) + '"' + F.attr(o) + (o.ph ? ' placeholder="' + E(o.ph) + '"' : '') + '>', o);
  },
  select: function (id, label, options, val, o) {
    o = o || {};
    var opts = options.map(function (x) {
      var v = Array.isArray(x) ? x[0] : x, t = Array.isArray(x) ? x[1] : x;
      return '<option value="' + E(v) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + E(t) + '</option>';
    }).join('');
    return F.wrap(id, label, '<select id="' + id + '" name="' + id + '"' + F.attr(o) + '>' + opts + '</select>', o);
  },
  area: function (id, label, val, o) {
    o = o || {};
    return F.wrap(id, label, '<textarea id="' + id + '" name="' + id + '"' + F.attr(o) + (o.rows ? ' rows="' + o.rows + '"' : '') + '>' + E(val) + '</textarea>', o);
  },
  check: function (id, label, on, attr) {
    return '<label class="check"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + (attr ? ' ' + attr : '') + '> ' + E(label) + '</label>';
  },
  v: function (root, id) { var e = (root || document).querySelector('#' + id); return e ? (e.type === 'checkbox' ? e.checked : String(e.value).trim()) : ''; },
  raw: function (root, id) { var e = (root || document).querySelector('#' + id); return e ? e.value : ''; },
  mobileOk: function (s) { return /^[6-9]\d{9}$/.test(String(s).replace(/\s+/g, '')); },
  emailOk: function (s) { return !s || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s); },
  productOptions: function () { return DB.d.products.map(function (p) { return [p.id, p.name]; }); }
};

/* ---------- Order / stage widgets ---------- */
var Ord = {
  woState: function (o) {
    var w = WO.forOrder(o);
    if (!w) return { text: 'No Work Order', cls: 'b-grey' };
    return w.status === 'Completed' ? { text: 'Work Order Completed', cls: 'b-green' } : { text: 'Work Order Created', cls: 'b-blue' };
  },
  woBadge: function (o) { var s = Ord.woState(o); return UI.badge(s.text, s.cls); },
  stage: function (o) {
    var r = Proc.next(o);
    if (!r) return UI.badge('All stages completed', 'b-green');
    var txt = Proc.name(r.processId) + ' (pending)';
    var cls = 'b-blue';
    if (r.status === 'Started') txt = Proc.name(r.processId) + ' (in progress)';
    else if (HOLD_STATES.indexOf(r.status) >= 0) { txt = Proc.name(r.processId) + ' (' + r.status + ')'; cls = r.status === 'On Hold' ? 'b-amber' : 'b-red'; }
    return UI.badge(txt, cls);
  },
  progress: function (o) {
    var p = Proc.progress(o);
    return '<div class="row" style="flex-wrap:nowrap"><div class="progress' + (p.pct === 100 ? ' done' : '') + '" role="progressbar" aria-valuenow="' + p.pct + '" aria-valuemin="0" aria-valuemax="100" aria-label="Progress"><i style="width:' + p.pct + '%"></i></div><span class="small nowrap">' + p.done + '/' + p.total + ' (' + p.pct + '%)</span></div>';
  },
  chips: function (o) {
    var skip = ['lead', 'measure', 'quote', 'so'];
    var done = o.tracking.filter(function (t) { return t.status === 'Completed' && skip.indexOf(t.processId) < 0; });
    if (!done.length) return '<span class="muted small">No shop stages completed yet</span>';
    return done.map(function (t) { return '<span class="badge b-green">&#10003; ' + E(Proc.name(t.processId)) + '</span>'; }).join(' ');
  },
  isReady: function (o) { var r = Proc.rec(o, 'ready'), d = Proc.rec(o, 'disp'); return !!(r && r.status === 'Completed' && d && d.status !== 'Completed'); },
  inProduction: function (o) {
    var w = WO.forOrder(o);
    return !!(w && w.status === 'Completed' && !Proc.isComplete(o) && !Ord.isReady(o));
  },
  vendorLine: function (o) {
    var v = Proc.vendorState(o);
    return v ? UI.badge(v.text, v.cls) : '';
  },
  timeline: function (o) {
    var next = Proc.next(o);
    return '<ol class="timeline">' + o.tracking.map(function (t) {
      var p = Proc.get(t.processId);
      var cls = t.status === 'Completed' ? 'done' : (t.status === 'Started' ? 'started' : (HOLD_STATES.indexOf(t.status) >= 0 ? 'hold' : ''));
      var meta = [];
      if (t.startedAt) meta.push('Started: ' + U.dateTime(t.startedAt));
      if (t.completedAt) meta.push('Completed: ' + U.dateTime(t.completedAt));
      if (t.completedBy) meta.push('By: ' + Auth.nameById(t.completedBy));
      if (t.vendor) meta.push('Vendor: ' + t.vendor);
      if (t.note && t.status !== 'Completed') meta.push('Note: ' + t.note);
      if (p && p.auto && t.status === 'Completed' && t.note) meta.push('Ref: ' + t.note);
      return '<li class="tl"><span class="dot ' + cls + (t === next ? ' current' : '') + '" aria-hidden="true"></span><div><b>' + E(Proc.name(t.processId)) + '</b>' + (t === next ? ' <span class="badge b-blue">Current stage</span>' : '') +
        '<div class="meta">' + (meta.length ? E(meta.join('  |  ')) : 'Not started') + '</div></div><div>' + UI.badge(t.status) + '</div></li>';
    }).join('') + '</ol>';
  },
  history: function (o) {
    var h = (o.history || []).slice().reverse();
    if (!h.length) return '<p class="muted">No activity yet.</p>';
    return '<ul class="small" style="padding-left:1.1rem;margin:.2rem 0">' + h.slice(0, 30).map(function (x) {
      return '<li>' + E(U.dateTime(x.at)) + ' - ' + E(x.text) + (x.by ? ' <span class="muted">(' + E(Auth.nameById(x.by)) + ')</span>' : '') + '</li>';
    }).join('') + '</ul>';
  },
  sizeText: function (i) { return i.w + ' x ' + i.h + ' ' + (i.unit || 'ft'); },
  /* Read-only order details used in dialogs. showMoney: include amounts */
  detail: function (o, showMoney) {
    var w = WO.forOrder(o);
    return '<div class="grid g-2"><div><dl class="kv" style="display:grid;grid-template-columns:auto 1fr;gap:.2rem .8rem;margin:0">' +
      '<dt class="muted">Order</dt><dd><b>' + E(o.id) + '</b></dd><dt class="muted">Customer</dt><dd>' + E(o.customerName) + '</dd>' +
      '<dt class="muted">Product</dt><dd>' + E(Prod.name(o.productId)) + '</dd><dt class="muted">Quantity</dt><dd>' + SO.qty(o) + '</dd>' +
      '<dt class="muted">Site</dt><dd>' + E(o.address) + '</dd><dt class="muted">Order date</dt><dd>' + U.date(o.orderDate) + '</dd>' +
      '<dt class="muted">Delivery date</dt><dd>' + U.date(o.deliveryDate) + '</dd><dt class="muted">Work Order</dt><dd>' + (w ? E(w.id) + ' - ' + E(w.status) : 'Not created') + '</dd>' +
      (showMoney ? '<dt class="muted">Order total</dt><dd>' + U.money(SO.total(o)) + '</dd>' : '') + '</dl>' +
      '<p class="mt"><b>Sizes</b></p><ul class="small" style="margin:.2rem 0;padding-left:1.1rem">' + o.items.map(function (i) { return '<li>' + E(Ord.sizeText(i)) + ' x ' + i.qty + ' (' + E(i.colour) + ', ' + E(i.glass) + ', ' + E(i.shutter) + ')</li>'; }).join('') + '</ul>' +
      (o.notes ? '<p class="small"><b>Notes:</b> ' + E(o.notes) + '</p>' : '') + '<p>' + Ord.vendorLine(o) + '</p></div>' +
      '<div><p><b>Progress</b></p>' + Ord.progress(o) + '<div class="mt">' + Ord.timeline(o) + '</div></div></div>' +
      '<h3 class="mt">Activity</h3>' + Ord.history(o);
  },
  detailModal: function (id, showMoney) {
    var o = SO.find(id); if (!o) return;
    UI.modal({ title: 'Order ' + o.id + ' - ' + o.customerName, body: Ord.detail(o, showMoney), wide: true, buttons: [{ text: 'Close', cls: 'btn-primary' }] });
  }
};

/* ---------- Shop-floor action (shared by Work Queue and Order Status) ---------- */
var Work = {
  lastVendor: function () {
    var v = ''; DB.d.salesOrders.forEach(function (o) { var r = Proc.rec(o, 'pcout'); if (r && r.vendor) v = r.vendor; });
    return v;
  },
  /* Confirm and complete stage `pid` of order `oid`; done() is called after success */
  complete: function (oid, pid, done) {
    var user = Auth.user(), o = SO.find(oid);
    if (!user || !o) return;
    if (!Auth.can('complete:' + pid)) { UI.toast('Your role is not allowed to complete "' + Proc.name(pid) + '".', 'err'); return; }
    var rec = Proc.rec(o, pid); var chk = Proc.canComplete(o, rec);
    if (!chk.ok) { UI.alertBox('Not eligible yet', E(chk.reason)); return; }
    var label = Proc.buttonLabel(pid);
    var isOut = pid === 'pcout', isIn = pid === 'pcin';
    var extra = '';
    if (isOut) extra = '<div class="field mt"><label for="pcVendor">Powder coating vendor <span class="req">*</span></label><input id="pcVendor" type="text" value="' + E(Work.lastVendor()) + '" required placeholder="Vendor name"><span class="hint">Sent-out date/time is recorded automatically.</span></div>';
    if (isIn) { var out = Proc.rec(o, 'pcout'); extra = '<p class="small muted">Sent out to <b>' + E(out.vendor || 'vendor') + '</b> on ' + E(U.dateTime(out.completedAt)) + '. Received date/time is recorded automatically.</p>'; }
    UI.confirm({ title: label, message: 'Confirm: <b>' + E(label) + '</b> for order <b>' + E(o.id) + '</b> (' + E(o.customerName) + ')?', html: extra, ok: label }, function (el) {
      var ex = {};
      if (isOut) { var v = (el.querySelector('#pcVendor').value || '').trim(); if (!v) { UI.formError(el, 'Please enter the powder coating vendor.'); return false; } ex.vendor = v; }
      var r = Proc.complete(o, pid, user, ex);
      if (!r.ok) { UI.toast(r.reason, 'err'); return; }
      UI.toast(Proc.name(pid) + ' recorded for ' + o.id + '.', 'ok');
      if (done) done();
    });
  }
};

/* ---------- Shared document pieces ---------- */
var Doc = {
  /* Customer block with lines */
  sign: function (a, b) { return '<div class="sign"><div>' + E(a) + '</div><div>' + E(b) + '</div></div>'; },
  tickIf: function (v) { return v ? '<span class="tick">&#10003;</span>' : '<span class="muted">&#10007;</span>'; }
};

document.addEventListener('click', function (e) {
  var t = e.target.closest('[data-act="print"]');
  if (t) { e.preventDefault(); window.print(); }
});

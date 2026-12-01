/* =====================================================================
   SHALGAR FABRICATION - Workshop Management System (frontend-only prototype)
   core.js : utilities, localStorage "database", auth, permissions and the
             process-tracking engine. DEMO ONLY - not secure, not shared.
   ===================================================================== */
'use strict';

var STORE_KEY = 'SHALGAR_fab_erp_demo_v1';
var SESSION_KEY = 'SHALGAR_fab_erp_session_v1';

/* ---------- Utilities ---------- */
var U = {
  esc: function (s) {
    return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  },
  pad: function (n) { return String(n).padStart(2, '0'); },
  parseDate: function (v) {
    if (!v) return null;
    if (v instanceof Date) return v;
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) { var p = v.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
    var d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  },
  date: function (v) {
    var d = U.parseDate(v); if (!d) return '—';
    return U.pad(d.getDate()) + '/' + U.pad(d.getMonth() + 1) + '/' + d.getFullYear();
  },
  dateTime: function (v) {
    var d = U.parseDate(v); if (!d) return '—';
    return U.date(d) + ' ' + U.pad(d.getHours()) + ':' + U.pad(d.getMinutes());
  },
  inputDate: function (v) {
    var d = U.parseDate(v); if (!d) return '';
    return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate());
  },
  today: function () { return U.inputDate(new Date()); },
  toNum: function (v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; },
  round2: function (n) { return Math.round((Number(n) + Number.EPSILON) * 100) / 100; },
  num: function (n) {
    return (Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  },
  money: function (n) { return '\u20B9 ' + U.num(n); },
  words: function (n) {
    n = Math.round(Number(n) || 0);
    if (n <= 0) return 'Rupees Zero Only';
    var a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    var b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    function two(x) { return x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? ' ' + a[x % 10] : ''); }
    function three(x) { return (x >= 100 ? a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : '') + (x % 100 ? two(x % 100) : ''); }
    var out = [];
    var cr = Math.floor(n / 1e7); n %= 1e7;
    var lk = Math.floor(n / 1e5); n %= 1e5;
    var th = Math.floor(n / 1e3); n %= 1e3;
    if (cr) out.push(three(cr) + ' Crore');
    if (lk) out.push(two(lk) + ' Lakh');
    if (th) out.push(two(th) + ' Thousand');
    if (n) out.push(three(n));
    return 'Rupees ' + out.join(' ') + ' Only';
  },
  clone: function (o) { return JSON.parse(JSON.stringify(o)); },
  nowIso: function () { return new Date().toISOString(); }
};

/* ---------- Permission catalogue (granular operations) ---------- */
var PERM_STATIC = [
  { group: 'Dashboard', items: [['dashboard.view', 'View dashboard / overview']] },
  { group: 'Manage (masters)', items: [
    ['users.manage', 'Manage users'], ['roles.manage', 'Manage roles & permissions'],
    ['products.manage', 'Manage products'], ['processes.manage', 'Manage processes'],
    ['mapping.manage', 'Manage product-process mapping']] },
  { group: 'Lead Management', items: [
    ['leads.view', 'Show leads'], ['leads.create', 'Create lead'], ['leads.edit', 'Edit lead'],
    ['leads.delete', 'Delete lead'], ['leads.measure', 'Take measurement']] },
  { group: 'Quotation Management', items: [
    ['quotes.view', 'Show quotations'], ['quotes.create', 'Generate quotation'],
    ['quotes.revise', 'Revise quotation'], ['quotes.delete', 'Delete quotation']] },
  { group: 'Order Management', items: [
    ['so.view', 'Show sales orders'], ['so.create', 'Create sales order'], ['so.edit', 'Edit sales order'], ['so.delete', 'Delete sales order'],
    ['wo.view', 'Show work orders'], ['wo.create', 'Create work order'], ['wo.edit', 'Edit work order'], ['wo.delete', 'Delete work order'],
    ['status.view', 'Check order status'], ['status.update', 'Update order status (start / hold / rework)']] },
  { group: 'Workshop', items: [
    ['workshop.queue', 'Workshop buckets / My Work Queue'], ['workshop.orders', 'Show orders (workshop view)']] }
];

function permGroups() {
  var procs = Proc.sorted().filter(function (p) { return !p.auto; });
  return PERM_STATIC.concat([{
    group: 'Process completion actions (shop floor)',
    items: procs.map(function (p) { return ['complete:' + p.id, 'Mark ' + p.name]; })
  }]);
}
function allPermKeys() {
  var k = [];
  permGroups().forEach(function (g) { g.items.forEach(function (i) { k.push(i[0]); }); });
  return k;
}
function permLabel(key) {
  var found = key;
  permGroups().forEach(function (g) { g.items.forEach(function (i) { if (i[0] === key) found = i[1]; }); });
  return found;
}

/* ---------- localStorage "database" ---------- */
var DB = {
  _d: null,
  get d() {
    if (!this._d) {
      var raw = null;
      try { raw = localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
      if (raw) { try { this._d = JSON.parse(raw); } catch (e2) { this._d = null; } }
      if (!this._d || !this._d.version) { this._d = buildSeed(); this.save(); }
    }
    return this._d;
  },
  save: function () { try { localStorage.setItem(STORE_KEY, JSON.stringify(this._d)); } catch (e) { /* storage unavailable: memory only */ } },
  reset: function () {
    try { localStorage.removeItem(STORE_KEY); sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
    this._d = null;
  },
  next: function (kind) {
    var c = this.d.counters;
    c[kind] = (c[kind] || 0) + 1;
    this.save();
    return c[kind];
  },
  uid: function (p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
};

/* ---------- Authentication (DEMO ONLY) ---------- */
var Auth = {
  user: function () {
    var id = null;
    try { id = sessionStorage.getItem(SESSION_KEY); } catch (e) { id = null; }
    if (!id) return null;
    var u = DB.d.users.find(function (x) { return x.id === id; });
    if (!u || !u.active) return null;
    var r = DB.d.roles.find(function (x) { return x.id === u.roleId; });
    if (!r || !r.active) return null;
    return u;
  },
  role: function (u) {
    u = u || this.user();
    return u ? DB.d.roles.find(function (r) { return r.id === u.roleId; }) : null;
  },
  can: function (perm) {
    var r = this.role();
    return !!(r && r.permissions.indexOf(perm) >= 0);
  },
  fullName: function (u) { return u ? (u.firstName + ' ' + u.lastName).trim() : ''; },
  nameById: function (id) {
    var u = DB.d.users.find(function (x) { return x.id === id; });
    return u ? this.fullName(u) : (id ? String(id) : '—');
  },
  login: function (username, password) {
    username = String(username || '').trim().toLowerCase();
    var u = DB.d.users.find(function (x) { return x.username.toLowerCase() === username; });
    if (!u || u.password !== password) return { ok: false, error: 'Invalid username or password.' };
    if (!u.active) return { ok: false, error: 'This user account is inactive. Please contact the administrator.' };
    var r = DB.d.roles.find(function (x) { return x.id === u.roleId; });
    if (!r) return { ok: false, error: 'No role is assigned to this user.' };
    if (!r.active) return { ok: false, error: 'The role "' + r.name + '" is inactive. Please contact the administrator.' };
    sessionStorage.setItem(SESSION_KEY, u.id);
    return { ok: true, user: u };
  },
  logout: function () { try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ } }
};

/* ---------- Process tracking engine ---------- */
var HOLD_STATES = ['On Hold', 'Rework Required'];

var Proc = {
  sorted: function () { return DB.d.processes.slice().sort(function (a, b) { return a.seq - b.seq; }); },
  get: function (id) { return DB.d.processes.find(function (p) { return p.id === id; }); },
  name: function (id) { var p = this.get(id); return p ? p.name : String(id); },
  mapping: function (productId) {
    return DB.d.mappings.filter(function (m) { return m.productId === productId; }).sort(function (a, b) { return a.seq - b.seq; });
  },
  newTracking: function (productId) {
    return this.mapping(productId).map(function (m) {
      return { processId: m.processId, status: 'Pending', startedAt: null, completedAt: null, completedBy: null, vendor: '', note: '' };
    });
  },
  rec: function (order, pid) { return order.tracking.find(function (t) { return t.processId === pid; }) || null; },
  next: function (order) { return order.tracking.find(function (t) { return t.status !== 'Completed'; }) || null; },
  progress: function (order) {
    var total = order.tracking.length;
    var done = order.tracking.filter(function (t) { return t.status === 'Completed'; }).length;
    return { done: done, total: total, pct: total ? Math.round(done * 100 / total) : 0 };
  },
  stageLabel: function (order) { var n = this.next(order); return n ? this.name(n.processId) : 'All stages completed'; },
  isComplete: function (order) { return order.tracking.length > 0 && !this.next(order); },
  log: function (order, text, user) {
    order.history = order.history || [];
    order.history.push({ at: U.nowIso(), by: user ? user.id : null, text: text });
  },
  /* Can this tracking record be started / completed right now? */
  canComplete: function (order, rec) {
    if (rec.status === 'Completed') return { ok: false, reason: 'This stage is already completed.' };
    var idx = order.tracking.indexOf(rec);
    var prev = order.tracking.slice(0, idx).find(function (t) { return t.status !== 'Completed'; });
    if (prev) return { ok: false, reason: 'Waiting for "' + this.name(prev.processId) + '" to be completed first.' };
    var p = this.get(rec.processId);
    if (p && p.needsWorkOrder) {
      var wo = WO.forOrder(order);
      if (!wo) return { ok: false, reason: 'A Work Order has not been created for this order yet.' };
      if (wo.status !== 'Completed') return { ok: false, reason: 'The Work Order is created but not marked completed yet.' };
    }
    if (HOLD_STATES.indexOf(rec.status) >= 0) {
      return { ok: false, reason: 'This stage is "' + rec.status + '"' + (rec.note ? ' (' + rec.note + ')' : '') + '. Resume it before continuing.' };
    }
    if (p && p.auto) return { ok: false, reason: 'This stage is recorded automatically from its own screen (lead / quotation / order / work order).' };
    return { ok: true };
  },
  start: function (order, pid, user) {
    var rec = this.rec(order, pid); if (!rec) return { ok: false, reason: 'Stage not found.' };
    if (rec.status === 'Started') return { ok: false, reason: 'Already started.' };
    var c = this.canComplete(order, rec); if (!c.ok) return c;
    rec.status = 'Started'; rec.startedAt = U.nowIso();
    this.log(order, this.name(pid) + ' started', user);
    DB.save(); return { ok: true };
  },
  /* Complete: if never started, startedAt and completedAt are set together. */
  complete: function (order, pid, user, extra) {
    extra = extra || {};
    var rec = this.rec(order, pid); if (!rec) return { ok: false, reason: 'Stage not found.' };
    var c = this.canComplete(order, rec); if (!c.ok) return c;
    var now = U.nowIso();
    if (!rec.startedAt) rec.startedAt = now;
    rec.completedAt = now; rec.status = 'Completed'; rec.completedBy = user ? user.id : null;
    if (extra.vendor !== undefined) rec.vendor = extra.vendor;
    if (extra.note) rec.note = extra.note;
    this.log(order, this.name(pid) + ' completed' + (rec.vendor ? ' (vendor: ' + rec.vendor + ')' : ''), user);
    DB.save(); return { ok: true };
  },
  /* System-driven completion of commercial/auto stages */
  setAuto: function (order, pid, iso, note, user) {
    var rec = this.rec(order, pid); if (!rec) return;
    rec.status = 'Completed'; rec.startedAt = iso; rec.completedAt = iso; rec.completedBy = user ? user.id : null;
    if (note) rec.note = note;
    this.log(order, this.name(pid) + ' recorded' + (note ? ' - ' + note : ''), user);
  },
  resetRec: function (rec) { rec.status = 'Pending'; rec.startedAt = null; rec.completedAt = null; rec.completedBy = null; rec.note = ''; },
  setHold: function (order, pid, state, note, user) {
    var rec = this.rec(order, pid); if (!rec) return { ok: false, reason: 'Stage not found.' };
    if (rec.status === 'Completed') return { ok: false, reason: 'A completed stage cannot be put on hold.' };
    rec.status = state; rec.note = note || '';
    this.log(order, this.name(pid) + ' marked "' + state + '"' + (note ? ': ' + note : ''), user);
    DB.save(); return { ok: true };
  },
  resume: function (order, pid, user) {
    var rec = this.rec(order, pid); if (!rec) return { ok: false, reason: 'Stage not found.' };
    rec.status = rec.startedAt ? 'Started' : 'Pending'; rec.note = '';
    this.log(order, this.name(pid) + ' resumed', user);
    DB.save(); return { ok: true };
  },
  buttonLabel: function (pid) { return 'Mark ' + this.name(pid); },
  /* Powder-coating vendor movement state */
  vendorState: function (order) {
    var out = this.rec(order, 'pcout'), inn = this.rec(order, 'pcin');
    if (!out && !inn) return null;
    if (!out || out.status !== 'Completed') return { code: 'none', text: 'Not yet sent to powder-coating vendor', cls: 'b-grey' };
    if (!inn || inn.status !== 'Completed') return { code: 'out', text: 'At vendor' + (out.vendor ? ': ' + out.vendor : '') + ' since ' + U.dateTime(out.completedAt) + ' - awaiting receipt', cls: 'b-amber' };
    return { code: 'in', text: 'Received from' + (out.vendor ? ' ' + out.vendor : ' vendor') + ' on ' + U.dateTime(inn.completedAt), cls: 'b-green' };
  },
  /* Work queue for a user: orders whose NEXT stage this user may complete */
  queueFor: function (user) {
    var role = Auth.role(user), out = [];
    if (!role) return out;
    DB.d.salesOrders.forEach(function (o) {
      var rec = Proc.next(o); if (!rec) return;
      var p = Proc.get(rec.processId); if (!p || p.auto || !p.active) return;
      if (role.permissions.indexOf('complete:' + rec.processId) < 0) return;
      var wo = WO.forOrder(o);
      if (p.needsWorkOrder && !(wo && wo.status === 'Completed')) return;
      var chk = Proc.canComplete(o, rec);
      if (!chk.ok && HOLD_STATES.indexOf(rec.status) < 0) return;
      out.push({ order: o, rec: rec, check: chk });
    });
    return out;
  },
  /* Orders a workshop team may see (Show Orders - workshop view) */
  visibleFor: function (user) {
    var role = Auth.role(user); if (!role) return [];
    if (role.permissions.indexOf('so.view') >= 0 || role.permissions.indexOf('status.view') >= 0) return DB.d.salesOrders.slice();
    var mine = role.permissions.filter(function (p) { return p.indexOf('complete:') === 0; }).map(function (p) { return p.slice(9); });
    return DB.d.salesOrders.filter(function (o) {
      var wo = WO.forOrder(o);
      return o.tracking.some(function (t) {
        if (mine.indexOf(t.processId) < 0) return false;
        var p = Proc.get(t.processId);
        return !p || !p.needsWorkOrder || (wo && wo.status === 'Completed');
      });
    });
  }
};

/* ---------- Work orders ---------- */
var WO = {
  find: function (id) { return DB.d.workOrders.find(function (w) { return w.id === id; }) || null; },
  forOrder: function (o) { return o && o.workOrderId ? this.find(o.workOrderId) : null; },
  blocker: function (order) {
    var rec = Proc.rec(order, 'wo'); if (!rec) return null;
    var idx = order.tracking.indexOf(rec);
    var prev = order.tracking.slice(0, idx).find(function (t) { return t.status !== 'Completed'; });
    return prev ? Proc.name(prev.processId) : null;
  },
  create: function (data, user) {
    var so = SO.find(data.soId);
    data.id = 'WO-' + DB.next('wo');
    data.status = 'Issued';
    data.createdAt = U.nowIso();
    data.createdBy = user ? user.id : null;
    DB.d.workOrders.push(data);
    so.workOrderId = data.id;
    Proc.log(so, 'Work Order ' + data.id + ' created', user);
    DB.save();
    return data;
  },
  complete: function (wo, user) {
    var so = SO.find(wo.soId); if (!so) return { ok: false, reason: 'Linked sales order not found.' };
    if (wo.status === 'Completed') return { ok: false, reason: 'Work Order is already completed.' };
    var b = this.blocker(so);
    if (b) return { ok: false, reason: '"' + b + '" must be completed before the Work Order can be marked completed.' };
    wo.status = 'Completed'; wo.completedAt = U.nowIso();
    Proc.setAuto(so, 'wo', wo.completedAt, wo.id, user);
    DB.save(); return { ok: true };
  },
  remove: function (wo) {
    var so = SO.find(wo.soId);
    if (so) {
      var started = so.tracking.find(function (t) {
        var p = Proc.get(t.processId); return p && p.needsWorkOrder && t.status !== 'Pending';
      });
      if (started) return { ok: false, reason: 'Shop-floor work has already started on this order (' + Proc.name(started.processId) + '). The Work Order cannot be deleted.' };
      var rec = Proc.rec(so, 'wo'); if (rec) Proc.resetRec(rec);
      so.workOrderId = null;
      Proc.log(so, 'Work Order ' + wo.id + ' deleted', Auth.user());
    }
    DB.d.workOrders = DB.d.workOrders.filter(function (w) { return w.id !== wo.id; });
    DB.save(); return { ok: true };
  }
};

/* ---------- Sales orders ---------- */
var SO = {
  all: function () { return DB.d.salesOrders.slice().sort(function (a, b) { return a.id < b.id ? 1 : -1; }); },
  find: function (id) { return DB.d.salesOrders.find(function (o) { return o.id === id; }) || null; },
  itemsTotal: function (o) { return o.items.reduce(function (s, i) { return s + (Number(i.amount) || 0); }, 0); },
  total: function (o) { return U.round2(this.itemsTotal(o) + (Number(o.otherCharges) || 0) + (Number(o.gstAmount) || 0)); },
  remaining: function (o) { return U.round2(this.total(o) - (Number(o.advance) || 0)); },
  qty: function (o) { return o.items.reduce(function (s, i) { return s + (Number(i.qty) || 0); }, 0); },
  create: function (data, user) {
    var now = U.nowIso();
    data.id = 'SO-' + DB.next('so');
    data.createdAt = now; data.createdBy = user ? user.id : null;
    data.workOrderId = null; data.history = [];
    data.tracking = Proc.newTracking(data.productId);
    var lead = data.leadId ? Lead.find(data.leadId) : null;
    var q = data.quotationId ? Quote.find(data.quotationId) : null;
    var leadTs = lead && lead.enquiryDate ? U.parseDate(lead.enquiryDate).toISOString() : now;
    var measTs = lead && lead.measurement && lead.measurement.date ? U.parseDate(lead.measurement.date).toISOString() : now;
    var quoteTs = q && q.date ? U.parseDate(q.date).toISOString() : now;
    var map = { lead: [leadTs, lead ? lead.id : 'Direct order'], measure: [measTs, lead && lead.measurement ? 'Measurement on lead' : 'No separate measurement'], quote: [quoteTs, q ? q.id : 'Direct order'], so: [now, data.id] };
    data.tracking.forEach(function (t) { if (map[t.processId]) Proc.setAuto(data, t.processId, map[t.processId][0], map[t.processId][1], user); });
    Proc.log(data, 'Sales Order ' + data.id + ' created', user);
    DB.d.salesOrders.push(data);
    if (lead) { lead.status = 'Converted'; }
    if (q && q.status !== 'Accepted') { q.status = 'Accepted'; }
    DB.save();
    return data;
  },
  remove: function (o) {
    var started = o.tracking.find(function (t) {
      var p = Proc.get(t.processId); return p && p.needsWorkOrder && t.status !== 'Pending';
    });
    if (started) return { ok: false, reason: 'Shop-floor work has already started on this order (' + Proc.name(started.processId) + '). It cannot be deleted.' };
    DB.d.workOrders = DB.d.workOrders.filter(function (w) { return w.soId !== o.id; });
    DB.d.salesOrders = DB.d.salesOrders.filter(function (x) { return x.id !== o.id; });
    var lead = o.leadId ? Lead.find(o.leadId) : null;
    if (lead && !DB.d.salesOrders.some(function (x) { return x.leadId === lead.id; })) {
      lead.status = DB.d.quotations.some(function (q) { return q.leadId === lead.id; }) ? 'Quotation Sent' : (lead.measurement ? 'Measurement Taken' : 'New');
    }
    DB.save(); return { ok: true };
  }
};

/* ---------- Leads & quotations ---------- */
var Lead = {
  find: function (id) { return DB.d.leads.find(function (l) { return l.id === id; }) || null; },
  dependents: function (id) {
    return {
      quotes: DB.d.quotations.filter(function (q) { return q.leadId === id; }),
      orders: DB.d.salesOrders.filter(function (o) { return o.leadId === id; })
    };
  }
};

var Quote = {
  find: function (id) { return DB.d.quotations.find(function (q) { return q.id === id; }) || null; },
  ceil: function (n) { return Math.ceil(Number(n) || 0); },
  itemAmount: function (it) {
    return U.round2(this.ceil(it.w) * this.ceil(it.h) * (Number(it.qty) || 0) * (Number(it.rate) || 0));
  },
  totals: function (q) {
    var self = this;
    var itemsGross = q.items.reduce(function (s, i) { return s + self.itemAmount(i); }, 0);
    var acc = (q.accessories || []).reduce(function (s, a) { return s + (a.include ? (Number(a.amount) || 0) : 0); }, 0);
    var gross = U.round2(itemsGross + acc + (Number(q.fitting) || 0) + (Number(q.sealant) || 0));
    var discount = U.round2(q.items.reduce(function (s, i) { return s + (Number(i.discount) || 0); }, 0));
    var after = U.round2(gross - discount);
    var gst = U.round2(after * (Number(q.gstPct) || 0) / 100);
    return { itemsGross: U.round2(itemsGross), accessories: U.round2(acc), gross: gross, discount: discount, after: after, gst: gst, grand: U.round2(after + gst) };
  },
  snapshot: function (q) { var c = U.clone(q); delete c.revisions; return c; },
  label: function (q) { return q.id + (q.rev > 0 ? '-R' + q.rev : ''); }
};

var Prod = {
  find: function (id) { return DB.d.products.find(function (p) { return p.id === id; }) || null; },
  name: function (id) { var p = this.find(id); return p ? p.name : '—'; }
};

var Company = function () { return DB.d.settings.company; };

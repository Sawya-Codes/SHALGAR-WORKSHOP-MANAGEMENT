/* Sales orders: list, create/edit form, print view, order status (page chosen by body[data-page]) */
'use strict';
(function () {
  var page = document.body.getAttribute('data-page');
  var PAY = ['Cash', 'G Pay', 'Net Banking', 'Cheque', 'Other'];
  var COLOURS = ['Ivory', 'Pencil Grey', 'Crompton Brown', 'Antique Gold', 'Other'];
  var GLASS = ['Plain', 'Frosted', 'Toughened', 'Reflective'];
  var SHUTTER = ['2 Leaf', '4 Leaf', '6 Leaf', '8 Leaf'];

  function deleteOrder(id, after) {
    var o = SO.find(id);
    UI.confirm({ title: 'Delete sales order', message: 'Delete sales order <b>' + E(o.id) + '</b> (' + E(o.customerName) + ')?' + (o.workOrderId ? ' <br><b>Warning:</b> its Work Order ' + E(o.workOrderId) + ' will also be deleted.' : ''), ok: 'Delete', danger: true }, function () {
      var r = SO.remove(o);
      if (!r.ok) { UI.alertBox('Cannot delete order', E(r.reason)); return; }
      UI.toast('Sales order deleted.', 'ok'); after();
    });
  }

  /* ================= LIST ================= */
  function listPage() {
    var mode = UI.q('mode'), wview = UI.q('view') === 'workshop', pre = UI.q('filter') || '';
    UI.boot({
      title: 'Show Orders', perm: ['so.view', 'workshop.orders'], nav: wview ? 'orders.html?view=workshop' : (mode ? 'orders.html?mode=' + mode : 'orders.html'),
      crumbs: [[wview ? 'Workshop' : 'Order Management'], ['Show Orders']],
      render: function (v, user) {
        var canAll = Auth.can('so.view') && !wview;
        var banners = { edit: 'Edit Sales Order: choose an order and press <b>Edit</b>.', delete: 'Delete Sales Order: choose an order and press <b>Delete</b> (you will be asked to confirm).' };
        var f = { q: '', s: pre };
        v.innerHTML = UI.head('Show Orders', canAll ? 'All sales orders with work order flag and manufacturing progress' : 'Orders with stages handled by your team', canAll && Auth.can('so.create') ? '<a class="btn btn-primary" href="order-form.html">+ Create Sales Order</a>' : '') + UI.modeBanner(mode, banners) +
          '<div class="card"><div class="filters">' + F.input('fq', 'Search', '', { type: 'search', ph: 'Order no, customer, mobile' }) +
          F.select('fs', 'Show', [['', 'All orders'], ['nowo', 'Without Work Order'], ['wo', 'With Work Order'], ['production', 'In production'], ['ready', 'Ready for dispatch'], ['done', 'Completed']], pre) + '</div><div id="list"></div></div>';
        function draw() {
          var base = canAll ? SO.all() : Proc.visibleFor(user).sort(function (a, b) { return a.id < b.id ? 1 : -1; });
          var rows = base.filter(function (o) {
            if (f.q && (o.id + ' ' + o.customerName + ' ' + o.mobile).toLowerCase().indexOf(f.q) < 0) return false;
            var s = f.s;
            return !s || (s === 'nowo' && !o.workOrderId) || (s === 'wo' && o.workOrderId) || (s === 'production' && Ord.inProduction(o)) || (s === 'ready' && Ord.isReady(o)) || (s === 'done' && Proc.isComplete(o));
          });
          var box = v.querySelector('#list');
          if (!rows.length) { box.innerHTML = '<div class="empty"><b>No orders found</b>' + (canAll ? 'Change the filters or create a sales order.' : 'No orders are waiting for your team.') + '</div>'; return; }
          box.innerHTML = UI.table([
            { h: 'Order', c: function (o) { return '<a href="' + (canAll ? 'order-view.html?id=' : 'order-status.html?id=') + E(o.id) + '"><b>' + E(o.id) + '</b></a>'; } },
            { h: 'Customer', c: function (o) { return E(o.customerName); } },
            { h: 'Qty', c: function (o) { return SO.qty(o); } },
            { h: 'Date', c: function (o) { return U.date(o.orderDate); } },
            { h: 'Work Order', c: function (o) { return Ord.woBadge(o); } },
            { h: 'Current stage', c: function (o) { return Ord.stage(o); } },
            { h: 'Progress', c: function (o) { return Ord.progress(o); } },
            { h: '', c: function (o) {
              var s = '';
              if (canAll) {
                s += '<a class="btn btn-sm" href="order-view.html?id=' + E(o.id) + '">View / Print</a>';
                if (Auth.can('so.edit')) s += '<a class="btn btn-sm' + (mode === 'edit' ? ' emph' : '') + '" href="order-form.html?id=' + E(o.id) + '">Edit</a>';
                if (Auth.can('wo.create') && !o.workOrderId) s += '<a class="btn btn-sm" href="workorder-form.html?so=' + E(o.id) + '">Create Work Order</a>';
                if (Auth.can('so.delete')) s += '<button type="button" class="btn btn-sm btn-danger' + (mode === 'delete' ? ' emph' : '') + '" data-act="del" data-id="' + E(o.id) + '">Delete</button>';
              }
              s += '<button type="button" class="btn btn-sm" data-act="detail" data-id="' + E(o.id) + '">Status</button>';
              return '<div class="actions">' + s + '</div>';
            } }
          ], rows);
        }
        ['fq', 'fs'].forEach(function (id) { v.querySelector('#' + id).addEventListener('input', function () { f.q = F.raw(v, 'fq').trim().toLowerCase(); f.s = F.raw(v, 'fs'); draw(); }); });
        UI.actions(v, { del: function (b) { deleteOrder(b.getAttribute('data-id'), draw); }, detail: function (b) { Ord.detailModal(b.getAttribute('data-id'), canAll); } });
        draw();
      }
    });
  }

  /* ================= FORM ================= */
  function formPage() {
    var id = UI.q('id'), o0 = id ? SO.find(id) : null, quoteId = UI.q('quote'), leadId = UI.q('lead');
    UI.boot({
      title: o0 ? 'Edit Sales Order' : 'Create Sales Order', perm: o0 ? 'so.edit' : 'so.create', nav: o0 ? 'orders.html?mode=edit' : 'order-form.html',
      crumbs: [['Order Management'], ['Show Orders', 'orders.html'], [o0 ? 'Edit ' + o0.id : 'Create Sales Order']],
      render: function (v, user) {
        if (id && !o0) { v.innerHTML = UI.empty('Order not found', 'It may have been deleted.'); return; }
        var o = o0 ? U.clone(o0) : { leadId: leadId || '', quotationId: quoteId || '', customerName: '', mobile: '', email: '', address: '', builder: '', gstNo: '', productId: (DB.d.products[0] || {}).id, orderDate: U.today(), deliveryDate: '', items: [], otherCharges: 0, gstBill: false, gstPct: 18, advance: 0, paymentMode: 'Cash', transport: 'Extra', loadingCharges: 'Extra', notes: '' };
        function blank() { return { w: 0, h: 0, unit: 'ft', qty: 1, colour: 'Ivory', glass: 'Plain', shutter: '2 Leaf', venti: false, mosq: false, mortise: false, bottom: 'GI', vb1: false, vb2: false, mesh: false, amount: 0 }; }
        function prefill(src) {
          var q = src.quote ? Quote.find(src.quote) : null, l = Lead.find(q ? q.leadId : src.lead);
          if (!q && !l) return;
          o.quotationId = q ? q.id : ''; o.leadId = l ? l.id : (q ? q.leadId : '');
          var base = q || l;
          o.customerName = base.customerName; o.mobile = base.mobile; o.email = base.email || ''; o.address = base.address; o.productId = base.productId;
          if (q) {
            var t = Quote.totals(q);
            o.gstBill = q.gstPct > 0; o.gstPct = q.gstPct || 18;
            o.items = q.items.map(function (i) { var it = blank(); it.w = i.w; it.h = i.h; it.qty = i.qty; it.amount = U.round2(Quote.itemAmount(i) - i.discount); it.colour = q.colour || 'Ivory'; it.mortise = (q.accessories || []).some(function (a) { return a.include && /mortise/i.test(a.name); }); it.venti = (q.accessories || []).some(function (a) { return a.include && /ventilation/i.test(a.name); }); it.mosq = (q.accessories || []).some(function (a) { return a.include && /mosquito/i.test(a.name); }); return it; });
            o.otherCharges = U.round2(t.accessories + q.fitting + q.sealant);
          } else if (l.measurement) {
            o.items = l.measurement.items.map(function (m) { var it = blank(); it.w = m.w; it.h = m.h; it.qty = m.qty; it.unit = l.measurement.unit; return it; });
          }
        }
        if (!o0 && (quoteId || leadId)) prefill({ quote: quoteId, lead: leadId });
        if (!o.items.length) o.items.push(blank());

        function itemHtml(it, n) {
          return '<fieldset class="sub" data-item><legend>Item ' + (n + 1) + ' <button type="button" class="btn btn-sm btn-danger" data-rm aria-label="Remove item ' + (n + 1) + '">Remove</button></legend><div class="form-grid">' +
            F.input('iw' + n, 'Width', it.w, { type: 'number', req: true, attr: 'min="0" step="any" data-k="w"' }) + F.input('ih' + n, 'Height', it.h, { type: 'number', req: true, attr: 'min="0" step="any" data-k="h"' }) +
            F.select('iu' + n, 'Unit', ['ft', 'in', 'mm'], it.unit, { attr: 'data-k="unit"' }) + F.input('iq' + n, 'Quantity', it.qty, { type: 'number', req: true, attr: 'min="1" step="1" data-k="qty"' }) +
            F.select('ic' + n, 'Colour', COLOURS.indexOf(it.colour) < 0 ? COLOURS.concat([it.colour]) : COLOURS, it.colour, { attr: 'data-k="colour"' }) + F.select('ig' + n, 'Glass', GLASS, it.glass, { attr: 'data-k="glass"' }) +
            F.select('is' + n, 'Shutter', SHUTTER, it.shutter, { attr: 'data-k="shutter"' }) + F.select('ib' + n, 'S.S. 304 bottom section', [['GI', 'No (GI)'], ['SS 304', 'Yes (SS 304)']], it.bottom, { attr: 'data-k="bottom"' }) +
            F.input('ia' + n, 'Amount (&#8377;)'.replace('&#8377;', 'Rs'), it.amount, { type: 'number', req: true, attr: 'min="0" step="any" data-k="amount"' }) +
            '<div class="field full"><div class="row">' + F.check('iv' + n, 'Ventilation window', it.venti, 'data-k="venti"') + F.check('im' + n, 'Mosquito window', it.mosq, 'data-k="mosq"') + F.check('il' + n, 'Mortise lock', it.mortise, 'data-k="mortise"') +
            F.check('i1' + n, '1 V.B.', it.vb1, 'data-k="vb1"') + F.check('i2' + n, '2 V.B.', it.vb2, 'data-k="vb2"') + F.check('ie' + n, 'Collapsible mosquito mesh', it.mesh, 'data-k="mesh"') + '</div></div></div></fieldset>';
        }
        var quoteOpts = [['', 'None (direct order)']].concat(DB.d.quotations.map(function (q) { return [q.id, Quote.label(q) + ' - ' + q.customerName + ' (' + q.status + ')']; }));
        v.innerHTML = UI.head(o0 ? 'Edit Sales Order ' + o0.id : 'Create Sales Order', 'Fields follow the workshop Sales Order (Order) form') +
          (o0 ? '' : '<div class="alert alert-info">Tip: pick an accepted quotation to pre-fill customer, sizes and prices.</div>') +
          '<form id="of" novalidate><div class="card"><h2>Party details</h2><div class="form-grid mt">' +
          F.input('oid', 'Invoice / Order No.', o0 ? o0.id : 'Auto-generated on save', { ro: true }) + F.input('od', 'Date', U.inputDate(o.orderDate), { type: 'date', req: true }) +
          F.select('oq', 'Quotation reference', quoteOpts, o.quotationId, { attr: o0 ? 'disabled' : '' }) + F.select('op', 'Product', F.productOptions(), o.productId, { req: true, attr: o0 ? 'disabled' : '' }) +
          F.input('on', 'Party name', o.customerName, { req: true }) + F.input('om', 'Contact (client)', o.mobile, { req: true, type: 'tel' }) + F.input('oe', 'Email', o.email, { type: 'email' }) +
          F.input('og', 'GST No.', o.gstNo, { hint: 'Or "GST Bill" / "Non-GST"' }) + F.input('ob', 'Builders', o.builder) + F.input('oa', 'Address', o.address, { req: true, full: true }) + '</div></div>' +
          '<div class="card"><div class="card-head"><h2>Particulars</h2><button type="button" class="btn btn-sm" id="addItem">+ Add item</button></div><div id="items">' + o.items.map(itemHtml).join('') + '</div></div>' +
          '<div class="card"><h2>Amounts & delivery</h2><div class="form-grid mt">' + F.input('oc', 'Other charges (fitting, sealant, accessories)', o.otherCharges, { type: 'number', attr: 'min="0" step="any"' }) +
          '<div class="field">' + F.check('ogb', 'GST bill (add GST)', o.gstBill) + '</div>' + F.input('ogp', 'GST %', o.gstPct, { type: 'number', attr: 'min="0" max="28" step="any"' }) +
          F.input('oadv', 'Advance received', o.advance, { type: 'number', attr: 'min="0" step="any"' }) + F.select('opm', 'Payment mode', PAY, o.paymentMode) + F.input('otr', 'Transport', o.transport) + F.input('olc', 'Loading, unloading & transport charges', o.loadingCharges) +
          F.input('odd', 'Delivery date', U.inputDate(o.deliveryDate), { type: 'date' }) + F.area('onotes', 'Notes', o.notes, { full: true, rows: 3 }) + '</div><div id="tot" class="mt"></div></div>' +
          '<div class="form-actions"><button type="submit" class="btn btn-primary">' + (o0 ? 'Save Changes' : 'Create Sales Order') + '</button><a class="btn" href="orders.html">Cancel</a></div></form>';

        function readItems() {
          return [].slice.call(v.querySelectorAll('[data-item]')).map(function (fs) {
            var r = {}; [].slice.call(fs.querySelectorAll('[data-k]')).forEach(function (el) {
              var k = el.getAttribute('data-k'); r[k] = el.type === 'checkbox' ? el.checked : (['w', 'h', 'amount'].indexOf(k) >= 0 ? U.toNum(el.value) : (k === 'qty' ? parseInt(el.value, 10) || 0 : el.value));
            }); return r;
          });
        }
        function money() {
          var items = readItems(), base = items.reduce(function (s, i) { return s + i.amount; }, 0) + U.toNum(F.v(v, 'oc'));
          var gst = F.v(v, 'ogb') ? U.round2(base * U.toNum(F.v(v, 'ogp')) / 100) : 0, total = U.round2(base + gst), adv = U.toNum(F.v(v, 'oadv'));
          return { items: items, base: base, gst: gst, total: total, adv: adv, rem: U.round2(total - adv) };
        }
        function recalc() { var m = money(); v.querySelector('#tot').innerHTML = '<table class="t"><tbody><tr><td>Items + other charges</td><td class="right">' + U.money(m.base) + '</td></tr><tr><td>GST</td><td class="right">' + U.money(m.gst) + '</td></tr><tr><td><b>Total amount</b></td><td class="right"><b>' + U.money(m.total) + '</b></td></tr><tr><td>Advance</td><td class="right">' + U.money(m.adv) + '</td></tr><tr><td><b>Remaining amount</b></td><td class="right"><b>' + U.money(m.rem) + '</b></td></tr></tbody></table><p class="small muted">' + E(U.words(m.total)) + '</p>'; }
        function renumber() { [].slice.call(v.querySelectorAll('[data-item] legend')).forEach(function (lg, i) { lg.firstChild.nodeValue = 'Item ' + (i + 1) + ' '; }); }
        v.addEventListener('input', recalc); v.addEventListener('change', recalc);
        v.querySelector('#addItem').addEventListener('click', function () { v.querySelector('#items').insertAdjacentHTML('beforeend', itemHtml(blank(), v.querySelectorAll('[data-item]').length)); recalc(); });
        v.addEventListener('click', function (e) { var b = e.target.closest('[data-rm]'); if (!b) return; if (v.querySelectorAll('[data-item]').length > 1) { b.closest('[data-item]').remove(); renumber(); recalc(); } else UI.toast('At least one item is required.', 'err'); });
        if (!o0) v.querySelector('#oq').addEventListener('change', function () { if (this.value) { location.href = 'order-form.html?quote=' + encodeURIComponent(this.value); } });
        recalc();

        v.querySelector('#of').addEventListener('submit', function (e) {
          e.preventDefault();
          var m = money();
          var d = { orderDate: F.v(v, 'od'), customerName: F.v(v, 'on'), mobile: F.v(v, 'om').replace(/\s+/g, ''), email: F.v(v, 'oe'), gstNo: F.v(v, 'og'), builder: F.v(v, 'ob'), address: F.v(v, 'oa'), items: m.items, otherCharges: U.toNum(F.v(v, 'oc')),
            gstBill: F.v(v, 'ogb'), gstPct: F.v(v, 'ogb') ? U.toNum(F.v(v, 'ogp')) : 0, gstAmount: m.gst, advance: m.adv, paymentMode: F.v(v, 'opm'), transport: F.v(v, 'otr'), loadingCharges: F.v(v, 'olc'), deliveryDate: F.v(v, 'odd'), notes: F.v(v, 'onotes') };
          if (!d.customerName || !d.address) return UI.formError(v, 'Party name and address are required.');
          if (!F.mobileOk(d.mobile)) return UI.formError(v, 'Enter a valid 10-digit contact mobile number.');
          if (!F.emailOk(d.email)) return UI.formError(v, 'Enter a valid email address.');
          if (!d.orderDate) return UI.formError(v, 'Order date is required.');
          if (d.items.some(function (i) { return !(i.w > 0) || !(i.h > 0) || i.qty < 1 || !(i.amount > 0); })) return UI.formError(v, 'Every item needs width, height, quantity and amount greater than zero.');
          if (d.deliveryDate && d.deliveryDate < d.orderDate) return UI.formError(v, 'Delivery date cannot be before the order date.');
          if (m.adv > m.total) return UI.formError(v, 'Advance cannot be more than the total amount.');
          var target;
          if (o0) { Object.assign(o0, d); Proc.log(o0, 'Sales Order edited', user); target = o0; }
          else {
            d.productId = F.v(v, 'op'); d.leadId = o.leadId; d.quotationId = o.quotationId;
            if (!Proc.mapping(d.productId).length) return UI.formError(v, 'This product has no process mapping. Map processes to it first (Manage > Product-Process Mapping).');
            target = SO.create(d, user);
          }
          DB.save(); UI.toast('Sales order ' + target.id + (o0 ? ' updated.' : ' created.'), 'ok');
          setTimeout(function () { location.href = 'order-view.html?id=' + target.id; }, 600);
        });
      }
    });
  }

  /* ================= VIEW / PRINT ================= */
  function viewPage() {
    var id = UI.q('id'), o = SO.find(id);
    UI.boot({
      title: 'Sales Order ' + (id || ''), perm: 'so.view', nav: 'orders.html', crumbs: [['Order Management'], ['Show Orders', 'orders.html'], [id || 'Order']],
      render: function (v) {
        if (!o) { v.innerHTML = UI.empty('Order not found', 'It may have been deleted.'); return; }
        function draw() {
          var wo = WO.forOrder(o), c = Company();
          var acts = '';
          if (Auth.can('so.edit')) acts += '<a class="btn" href="order-form.html?id=' + E(o.id) + '">Edit</a>';
          if (wo && Auth.can('wo.view')) acts += '<a class="btn" href="workorder-view.html?id=' + E(wo.id) + '">View Work Order</a>';
          if (!wo && Auth.can('wo.create')) acts += '<a class="btn btn-success" href="workorder-form.html?so=' + E(o.id) + '">Create Work Order</a>';
          if (Auth.can('status.view')) acts += '<a class="btn" href="order-status.html?id=' + E(o.id) + '">Order status</a>';
          if (Auth.can('so.delete')) acts += '<button type="button" class="btn btn-danger" data-act="del">Delete</button>';
          var cols = o.items;
          function row(n, label, fn) { return '<tr><th style="width:26%">' + n + '. ' + E(label) + '</th>' + cols.map(function (i) { return '<td>' + fn(i) + '</td>'; }).join('') + '</tr>'; }
          var yn = function (b) { return b ? '&#10003;' : '&#10007;'; };
          var html = UI.head(o.id, 'Sales order (print preview)', '') + '<div class="doc-bar no-print"><a class="btn" href="orders.html">&larr; Back</a><button type="button" class="btn btn-primary" data-act="print">Print / Save as PDF</button>' + acts + '</div>' +
            '<div class="doc">' + UI.docHead('ORDER', '<b>Invoice No.:</b><span>' + E(o.id) + '</span><b>Date:</b><span>' + U.date(o.orderDate) + '</span>' + (o.quotationId ? '<b>Quotation:</b><span>' + E(o.quotationId) + '</span>' : '')) +
            '<table><tbody><tr><th style="width:20%">Party Name</th><td>' + E(o.customerName) + '</td><th style="width:20%">Contact (Client)</th><td>' + E(o.mobile) + '</td></tr>' +
            '<tr><th>GST No.</th><td>' + E(o.gstNo || (o.gstBill ? 'GST Bill' : 'Non-GST')) + '</td><th>Builders</th><td>' + E(o.builder || '-') + '</td></tr><tr><th>Address</th><td colspan="3">' + E(o.address) + '</td></tr></tbody></table>' +
            '<table class="mt"><thead><tr><th>Sr. / Particulars</th>' + cols.map(function (i, n) { return '<th>Item ' + (n + 1) + '</th>'; }).join('') + '</tr></thead><tbody>' +
            row(1, 'Size', function (i) { return E(i.w + ' x ' + i.h + ' ' + i.unit); }) + row(2, 'Quantity', function (i) { return i.qty; }) + row(3, 'Colour', function (i) { return E(i.colour); }) + row(4, 'Glass', function (i) { return E(i.glass); }) +
            row(5, 'Shutter', function (i) { return E(i.shutter); }) + row(6, 'Ventilation Window', function (i) { return yn(i.venti); }) + row(7, 'Mosquito Window', function (i) { return yn(i.mosq); }) + row(8, 'Mortise Lock', function (i) { return yn(i.mortise); }) +
            row(9, 'S.S. 304 Bottom Section', function (i) { return i.bottom === 'SS 304' ? '&#10003;' : 'GI'; }) + row(10, '1 V.B.', function (i) { return yn(i.vb1); }) + row(11, '2 V.B.', function (i) { return yn(i.vb2); }) + row(12, 'Collapsible Mosquito Mesh', function (i) { return yn(i.mesh); }) +
            '<tr><th>13. Transport</th><td colspan="' + cols.length + '">' + E(o.transport) + '</td></tr><tr><th>Amount (Rs)</th>' + cols.map(function (i) { return '<td class="num">' + U.num(i.amount) + '</td>'; }).join('') + '</tr></tbody></table>' +
            '<div class="two mt"><div class="box"><b>Amount in words:</b><br>' + E(U.words(SO.total(o))) + '<br><br><b>Payment mode:</b> ' + E(o.paymentMode) + '</div><table><tbody><tr><td>Items + other charges</td><td class="num">' + U.num(SO.itemsTotal(o) + o.otherCharges) + '</td></tr>' +
            (o.gstBill ? '<tr><td>GST @ ' + E(o.gstPct) + '%</td><td class="num">' + U.num(o.gstAmount) + '</td></tr>' : '') + '<tr><td><b>Total Amount</b></td><td class="num"><b>' + U.num(SO.total(o)) + '</b></td></tr><tr><td>Advance received</td><td class="num">' + U.num(o.advance) + '</td></tr><tr><td><b>Remaining Amount</b></td><td class="num"><b>' + U.num(SO.remaining(o)) + '</b></td></tr>' +
            '<tr><td>Loading, unloading &amp; transport charges</td><td class="num">' + E(o.loadingCharges) + '</td></tr></tbody></table></div>' +
            '<div class="box mt"><b>Notes:</b> ' + E(o.notes || '-') + '</div><p><b>Delivery Date:</b> ' + U.date(o.deliveryDate) + '</p>' +
            '<p class="small">After order received, while taking the final measurement, the authorised person must be present on site. Once order is placed it will not be cancelled. Delivery date may vary considering work load. Material will be delivered only after the total outstanding amount is received.</p>' +
            Doc.sign('Receiver Signature', 'Authorised Signature - ' + c.name) + '</div>' +
            '<div class="grid g-2 mt no-print"><div class="card"><div class="card-head"><h2>Manufacturing progress</h2>' + Ord.woBadge(o) + '</div>' + Ord.progress(o) + '<div class="mt">' + Ord.timeline(o) + '</div></div><div class="card"><h2>Activity</h2>' + Ord.history(o) + '</div></div>';
          v.innerHTML = html;
        }
        UI.actions(v, { del: function () { deleteOrder(o.id, function () { location.href = 'orders.html'; }); } });
        draw();
      }
    });
  }

  /* ================= ORDER STATUS (check + update) ================= */
  function statusPage() {
    var id = UI.q('id'), mode = UI.q('mode');
    UI.boot({
      title: 'Order Status', perm: ['status.view', 'status.update'], nav: mode === 'update' ? 'order-status.html?mode=update' : 'order-status.html', crumbs: [['Order Management'], [mode === 'update' ? 'Update Order Status' : 'Check Order Status']],
      render: function (v, user) {
        var canUpdate = Auth.can('status.update');
        function listHtml() {
          return UI.head(mode === 'update' ? 'Update Order Status' : 'Check Order Status', 'Select an order to see every stage with start / completion times') +
            (mode === 'update' && !canUpdate ? '<div class="alert alert-warn">Your role cannot update order status.</div>' : '') +
            '<div class="card"><div class="filters">' + F.input('fq', 'Search order', '', { type: 'search', ph: 'Order no or customer' }) + '</div><div id="list"></div></div>';
        }
        function drawList() {
          var q = F.raw(v, 'fq').trim().toLowerCase();
          var rows = SO.all().filter(function (o) { return !q || (o.id + ' ' + o.customerName).toLowerCase().indexOf(q) >= 0; });
          v.querySelector('#list').innerHTML = rows.length ? UI.table([
            { h: 'Order', c: function (o) { return '<b>' + E(o.id) + '</b>'; } }, { h: 'Customer', c: function (o) { return E(o.customerName); } },
            { h: 'Work Order', c: function (o) { return Ord.woBadge(o); } }, { h: 'Current stage', c: function (o) { return Ord.stage(o); } }, { h: 'Progress', c: function (o) { return Ord.progress(o); } },
            { h: '', c: function (o) { return '<a class="btn btn-sm btn-primary" href="order-status.html?id=' + E(o.id) + (mode ? '&mode=' + mode : '') + '">' + (mode === 'update' ? 'Update' : 'Check status') + '</a>'; } }
          ], rows) : '<div class="empty"><b>No orders found</b></div>';
        }
        function detail(o) {
          var rec = Proc.next(o), html = UI.head(o.id + ' - ' + o.customerName, 'Stage-by-stage status', '<a class="btn" href="order-status.html' + (mode ? '?mode=' + mode : '') + '">&larr; All orders</a>' + (Auth.can('so.view') ? '<a class="btn" href="order-view.html?id=' + E(o.id) + '">Sales Order</a>' : ''));
          html += '<div class="card"><div class="row"><div>' + Ord.woBadge(o) + ' ' + Ord.stage(o) + '</div><span class="spacer"></span><div style="min-width:220px">' + Ord.progress(o) + '</div></div>' + (Proc.vendorState(o) ? '<p class="mt">' + Ord.vendorLine(o) + '</p>' : '') + '</div>';
          if (rec && canUpdate) {
            var p = Proc.get(rec.processId), chk = Proc.canComplete(o, rec), held = HOLD_STATES.indexOf(rec.status) >= 0, b = '';
            if (p && p.auto) b = '<p class="muted">This stage is recorded automatically.' + (rec.processId === 'wo' ? ' Create and complete the Work Order from the <a href="workorders.html">Work Orders</a> screen.' : '') + '</p>';
            else {
              if (held) b += '<button type="button" class="btn" data-act="resume">Resume stage</button>';
              else {
                b += '<button type="button" class="btn" data-act="start"' + (rec.status === 'Started' || !chk.ok ? ' disabled' : '') + '>Mark Started</button>';
                b += '<button type="button" class="btn btn-success" data-act="complete"' + (Auth.can('complete:' + rec.processId) && chk.ok ? '' : ' disabled') + '>' + E(Proc.buttonLabel(rec.processId)) + '</button>';
                b += '<button type="button" class="btn" data-act="hold" data-s="On Hold">Put On Hold</button><button type="button" class="btn" data-act="hold" data-s="Rework Required">Rework Required</button>';
              }
              if (!chk.ok && !held) b += '<p class="small muted" style="flex-basis:100%">' + E(chk.reason) + '</p>';
              if (!Auth.can('complete:' + rec.processId)) b += '<p class="small muted" style="flex-basis:100%">Your role has no permission to complete this stage.</p>';
            }
            html += '<div class="card mt"><h2>Update current stage: ' + E(Proc.name(rec.processId)) + '</h2><div class="row mt">' + b + '</div></div>';
          }
          html += '<div class="grid g-2 mt"><div class="card"><h2>Stages</h2>' + Ord.timeline(o) + '</div><div class="card"><h2>Activity</h2>' + Ord.history(o) + '</div></div>';
          v.innerHTML = html;
          UI.actions(v, {
            start: function () { var r = Proc.start(o, rec.processId, user); if (!r.ok) UI.toast(r.reason, 'err'); else { UI.toast('Stage started.', 'ok'); detail(o); } },
            complete: function () { Work.complete(o.id, rec.processId, function () { detail(o); }); },
            resume: function () { var r = Proc.resume(o, rec.processId, user); if (r.ok) { UI.toast('Stage resumed.', 'ok'); detail(o); } },
            hold: function (b) {
              var s = b.getAttribute('data-s');
              UI.modal({ title: s, body: '<form novalidate>' + F.area('hn', 'Reason / note', '', { req: true, rows: 3 }) + '</form>', buttons: [{ text: 'Cancel' }, { text: 'Save', cls: 'btn-primary', onClick: function (close, el) {
                var n = F.v(el, 'hn'); if (!n) return UI.formError(el, 'Please enter a reason.');
                var r = Proc.setHold(o, rec.processId, s, n, user); if (!r.ok) return UI.formError(el, r.reason); UI.toast('Stage marked ' + s + '.', 'ok'); detail(o);
              } }] });
            }
          });
        }
        if (id) { var o = SO.find(id); if (!o) { v.innerHTML = UI.empty('Order not found', 'It may have been deleted.'); return; } detail(o); }
        else { v.innerHTML = listHtml(); v.querySelector('#fq').addEventListener('input', drawList); drawList(); }
      }
    });
  }

  if (page === 'orders') listPage(); else if (page === 'order-form') formPage(); else if (page === 'order-view') viewPage(); else statusPage();
})();

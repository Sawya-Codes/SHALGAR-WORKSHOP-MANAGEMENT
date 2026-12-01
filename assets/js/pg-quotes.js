/* Quotations: list, generate / revise form, print preview (page chosen by body[data-page]) */
'use strict';
(function () {
  var page = document.body.getAttribute('data-page');
  var QSTATUS = ['Draft', 'Sent', 'Revised', 'Accepted', 'Rejected'];
  var DEFAULT_RATE = 540;

  function toFeet(v, unit) { v = Number(v) || 0; return unit === 'in' ? Math.round(v / 12 * 100) / 100 : (unit === 'mm' ? Math.round(v / 304.8 * 100) / 100 : v); }
  function deleteQuote(id, after) {
    var q = Quote.find(id);
    if (DB.d.salesOrders.some(function (o) { return o.quotationId === id; })) { UI.alertBox('Cannot delete quotation', 'Quotation <b>' + E(id) + '</b> has been used to create a sales order. Delete that order first.'); return; }
    UI.confirm({ title: 'Delete quotation', message: 'Delete quotation <b>' + E(Quote.label(q)) + '</b> for ' + E(q.customerName) + '? Its revision history is deleted too.', ok: 'Delete', danger: true }, function () {
      DB.d.quotations = DB.d.quotations.filter(function (x) { return x.id !== id; });
      var l = Lead.find(q.leadId);
      if (l && l.status === 'Quotation Sent' && !DB.d.quotations.some(function (x) { return x.leadId === l.id; })) l.status = l.measurement ? 'Measurement Taken' : 'New';
      DB.save(); UI.toast('Quotation deleted.', 'ok'); after();
    });
  }

  /* ================= LIST ================= */
  function listPage() {
    var mode = UI.q('mode');
    UI.boot({
      title: 'Quotations', perm: 'quotes.view', nav: mode ? 'quotations.html?mode=' + mode : 'quotations.html', crumbs: [['Quotation Management'], ['Show Quotations']],
      render: function (v) {
        var f = { q: '', s: '' };
        var banners = { revise: 'Revise Quotation: choose a quotation and press <b>Revise</b>. A new revision number is created and the previous version is kept in history.', delete: 'Delete Quotation: choose a quotation and press <b>Delete</b> (you will be asked to confirm).' };
        v.innerHTML = UI.head('Show Quotations', 'All quotations with latest revision', Auth.can('quotes.create') ? '<a class="btn btn-primary" href="quotation-form.html">+ Generate Quotation</a>' : '') + UI.modeBanner(mode, banners) +
          '<div class="card"><div class="filters">' + F.input('fq', 'Search', '', { type: 'search', ph: 'Quotation no, customer, lead' }) + F.select('fs', 'Status', [['', 'All statuses']].concat(QSTATUS), '') + '</div><div id="list"></div></div>';
        function draw() {
          var rows = DB.d.quotations.filter(function (q) {
            return (!f.q || (q.id + ' ' + q.customerName + ' ' + q.leadId).toLowerCase().indexOf(f.q) >= 0) && (!f.s || q.status === f.s);
          }).sort(function (a, b) { return a.id < b.id ? 1 : -1; });
          var box = v.querySelector('#list');
          if (!rows.length) { box.innerHTML = '<div class="empty"><b>No quotations found</b>Generate one from a lead.</div>'; return; }
          box.innerHTML = UI.table([
            { h: 'Quotation', c: function (q) { return '<a href="quotation-view.html?id=' + E(q.id) + '"><b>' + E(Quote.label(q)) + '</b></a>'; } },
            { h: 'Date', c: function (q) { return U.date(q.date); } },
            { h: 'Lead', c: function (q) { return E(q.leadId || '-'); } },
            { h: 'Customer', c: function (q) { return E(q.customerName); } },
            { h: 'Total', cls: 'right', c: function (q) { return U.money(Quote.totals(q).grand); } },
            { h: 'Status', c: function (q) { return UI.badge(q.status); } },
            { h: '', c: function (q) {
              var s = '<a class="btn btn-sm" href="quotation-view.html?id=' + E(q.id) + '">View / Print</a>';
              if (Auth.can('quotes.revise')) s += '<a class="btn btn-sm' + (mode === 'revise' ? ' emph' : '') + '" href="quotation-form.html?id=' + E(q.id) + '">Revise</a>';
              if (Auth.can('quotes.delete')) s += '<button type="button" class="btn btn-sm btn-danger' + (mode === 'delete' ? ' emph' : '') + '" data-act="del" data-id="' + E(q.id) + '">Delete</button>';
              return '<div class="actions">' + s + '</div>';
            } }
          ], rows);
        }
        ['fq', 'fs'].forEach(function (id) { v.querySelector('#' + id).addEventListener('input', function () { f.q = F.raw(v, 'fq').trim().toLowerCase(); f.s = F.raw(v, 'fs'); draw(); }); });
        UI.actions(v, { del: function (b) { deleteQuote(b.getAttribute('data-id'), draw); } });
        draw();
      }
    });
  }

  /* ================= FORM (generate / revise) ================= */
  function formPage() {
    var id = UI.q('id'), q0 = id ? Quote.find(id) : null, leadId = UI.q('lead');
    UI.boot({
      title: q0 ? 'Revise Quotation' : 'Generate Quotation', perm: q0 ? 'quotes.revise' : 'quotes.create', nav: q0 ? 'quotations.html?mode=revise' : 'quotation-form.html',
      crumbs: [['Quotation Management'], ['Show Quotations', 'quotations.html'], [q0 ? 'Revise ' + q0.id : 'Generate Quotation']],
      render: function (v, user) {
        if (id && !q0) { v.innerHTML = UI.empty('Quotation not found', 'It may have been deleted.'); return; }
        var q;
        if (q0) q = U.clone(q0);
        else {
          q = { leadId: leadId || '', customerName: '', mobile: '', email: '', address: '', productId: (DB.d.products[0] || {}).id, date: U.today(), validityDays: 15, status: 'Draft',
            subject: 'Quotation for Galvanized steel folding Powder coated French door', doorType: '2 Leaf, plain glass', colour: 'Ivory', opening: 'Outside opening (from inside view)',
            items: [], accessories: QUOTE_DEFAULTS.accessories(), fitting: 0, sealant: 0, gstPct: 18, paymentTerms: QUOTE_DEFAULTS.paymentTerms, notes: QUOTE_DEFAULTS.notes.join('\n'),
            spec: U.clone(QUOTE_DEFAULTS.spec), terms: U.clone(QUOTE_DEFAULTS.terms) };
          fromLead(q, leadId);
        }
        function fromLead(q, lid) {
          var l = lid ? Lead.find(lid) : null; if (!l) return;
          q.leadId = l.id; q.customerName = l.customerName; q.mobile = l.mobile; q.email = l.email; q.address = l.address; q.productId = l.productId;
          if (l.measurement) q.items = l.measurement.items.map(function (m) { return { desc: Prod.name(l.productId) + ' - ' + m.label, w: toFeet(m.w, l.measurement.unit), h: toFeet(m.h, l.measurement.unit), qty: m.qty, rate: DEFAULT_RATE, discount: 0 }; });
          else q.items = [{ desc: Prod.name(l.productId), w: 0, h: 0, qty: 1, rate: DEFAULT_RATE, discount: 0 }];
        }

        function itemRow(it) {
          return '<tr><td><input type="text" data-k="desc" aria-label="Description" value="' + E(it.desc) + '"></td>' +
            '<td><input type="number" data-k="w" aria-label="Width ft" value="' + E(it.w) + '" min="0" step="any"></td><td><input type="number" data-k="h" aria-label="Height ft" value="' + E(it.h) + '" min="0" step="any"></td>' +
            '<td><input type="number" data-k="qty" aria-label="Quantity" value="' + E(it.qty) + '" min="1" step="1"></td><td><input type="number" data-k="rate" aria-label="Rate per sq ft" value="' + E(it.rate) + '" min="0" step="any"></td>' +
            '<td><input type="number" data-k="discount" aria-label="Discount" value="' + E(it.discount) + '" min="0" step="any"></td><td class="right nowrap" data-amt>0.00</td><td><button type="button" class="btn btn-sm btn-danger" data-rm aria-label="Remove item">&times;</button></td></tr>';
        }
        function accRow(a, i) {
          return '<tr><td>' + F.check('ac' + i, a.name, a.include, 'data-ai="' + i + '"') + '<div class="hint small muted">' + E(a.rate) + '</div></td><td><input type="number" aria-label="Amount for ' + E(a.name) + '" data-aamt="' + i + '" value="' + E(a.amount) + '" min="0" step="any"></td></tr>';
        }
        var sp = q.spec;
        v.innerHTML = UI.head(q0 ? 'Revise ' + Quote.label(q0) + ' (next: R' + (q0.rev + 1) + ')' : 'Generate Quotation', 'Amount = rounded-up width x height (sq ft) x qty x rate. Rates vary in multiples of 1 foot.') +
          '<form id="qf" novalidate><div class="card"><h2>Customer & reference</h2><div class="form-grid mt">' +
          F.select('ql', 'Source lead', [['', 'Select lead']].concat(DB.d.leads.map(function (l) { return [l.id, l.id + ' - ' + l.customerName]; })), q.leadId, { req: true, attr: q0 ? 'disabled' : '' }) +
          F.input('qn', 'Customer name', q.customerName, { req: true }) + F.input('qm', 'Mobile', q.mobile, { req: true, type: 'tel' }) + F.input('qe', 'Email', q.email, { type: 'email' }) +
          F.input('qa', 'Customer address / location', q.address, { req: true }) + F.select('qp', 'Product', F.productOptions(), q.productId, { req: true }) +
          F.input('qd', 'Quotation date', U.inputDate(q.date), { type: 'date', req: true }) + F.input('qv', 'Validity (days)', q.validityDays, { type: 'number', req: true, attr: 'min="1"' }) +
          F.select('qs', 'Status', QSTATUS, q0 ? (q.status === 'Revised' ? 'Sent' : q.status) : q.status) +
          F.input('qsub', 'Subject', q.subject, { full: true }) + F.input('qdt', 'Type of door', q.doorType) + F.input('qc', 'Colour', q.colour) + F.input('qo', 'Opening', q.opening) +
          '</div></div><div class="card"><div class="card-head"><h2>Items</h2><button type="button" class="btn btn-sm" id="addItem">+ Add item</button></div><div class="table-wrap"><table class="t compact"><thead><tr><th>Description</th><th>W (ft)</th><th>H (ft)</th><th>Qty</th><th>Rate / sq ft</th><th>Discount</th><th>Amount</th><th></th></tr></thead><tbody id="irows">' +
          q.items.map(itemRow).join('') + '</tbody></table></div></div>' +
          '<div class="card"><h2>Accessories (optional), fitting & sealant</h2><div class="table-wrap mt"><table class="t compact"><thead><tr><th>Accessory</th><th>Amount</th></tr></thead><tbody>' + q.accessories.map(accRow).join('') + '</tbody></table></div>' +
          '<div class="form-grid mt">' + F.input('qfit', 'Fitting charges', q.fitting, { type: 'number', attr: 'min="0" step="any"' }) + F.input('qsl', 'Sealant charges', q.sealant, { type: 'number', attr: 'min="0" step="any"' }) + F.input('qg', 'GST %', q.gstPct, { type: 'number', attr: 'min="0" max="28" step="any"' }) + '</div></div>' +
          '<div class="card"><h2>Totals</h2><div id="tot" class="mt"></div></div>' +
          '<div class="card"><h2>Technical specification, notes & terms</h2><div class="form-grid mt">' +
          F.input('sp1', 'Material', sp.material) + F.input('sp2', 'Bars', sp.bars) + F.input('sp3', 'Grill design', sp.grillDesign) + F.input('sp4', 'Glass', sp.glass) + F.input('sp5', 'Glass support', sp.glassSupport) +
          F.input('sp6', 'Tower bolts', sp.towerBolts) + F.input('sp7', 'Buffers', sp.buffers) + F.input('sp8', 'Powder coating', sp.powderCoating) + F.input('sp9', 'Powder shade', sp.powderShade) + F.input('sp10', 'Other colour option', sp.otherColour) + F.input('sp11', 'Foot stopper', sp.footStopper) +
          F.area('qpay', 'Payment terms', q.paymentTerms, { full: true, rows: 2 }) + F.area('qnotes', 'Notes (one per line)', q.notes, { full: true, rows: 4 }) +
          F.area('qterms', 'Terms and conditions (one per line as "Label: text")', q.terms.map(function (t) { return t[0] + ': ' + t[1]; }).join('\n'), { full: true, rows: 6 }) +
          '</div></div><div class="form-actions"><button type="submit" class="btn btn-primary">' + (q0 ? 'Save Revision R' + (q0.rev + 1) : 'Generate Quotation') + '</button><a class="btn" href="quotations.html">Cancel</a></div></form>';

        function read() {
          var items = [].slice.call(v.querySelectorAll('#irows tr')).map(function (tr) {
            var g = function (k) { return tr.querySelector('[data-k="' + k + '"]').value.trim(); };
            return { desc: g('desc'), w: U.toNum(g('w')), h: U.toNum(g('h')), qty: parseInt(g('qty'), 10) || 0, rate: U.toNum(g('rate')), discount: U.toNum(g('discount')) };
          });
          var acc = q.accessories.map(function (a, i) { return Object.assign({}, a, { include: v.querySelector('[data-ai="' + i + '"]').checked, amount: U.toNum(v.querySelector('[data-aamt="' + i + '"]').value) }); });
          return Object.assign({}, q, { items: items, accessories: acc, fitting: U.toNum(F.v(v, 'qfit')), sealant: U.toNum(F.v(v, 'qsl')), gstPct: U.toNum(F.v(v, 'qg')) });
        }
        function recalc() {
          var cur = read(), t = Quote.totals(cur);
          [].slice.call(v.querySelectorAll('#irows tr')).forEach(function (tr, i) { tr.querySelector('[data-amt]').textContent = U.num(Quote.itemAmount(cur.items[i])); });
          v.querySelector('#tot').innerHTML = '<table class="t"><tbody><tr><td>Items</td><td class="right">' + U.money(t.itemsGross) + '</td></tr><tr><td>Accessories</td><td class="right">' + U.money(t.accessories) + '</td></tr>' +
            '<tr><td>Fitting + sealant</td><td class="right">' + U.money(cur.fitting + cur.sealant) + '</td></tr><tr><td>Total amount</td><td class="right">' + U.money(t.gross) + '</td></tr><tr><td>Total discount</td><td class="right">- ' + U.money(t.discount) + '</td></tr>' +
            '<tr><td>Amount after discount</td><td class="right">' + U.money(t.after) + '</td></tr><tr><td>GST @ ' + cur.gstPct + '%</td><td class="right">' + U.money(t.gst) + '</td></tr><tr><td><b>Grand total</b></td><td class="right"><b>' + U.money(t.grand) + '</b></td></tr></tbody></table>';
        }
        v.addEventListener('input', recalc);
        v.querySelector('#addItem').addEventListener('click', function () { v.querySelector('#irows').insertAdjacentHTML('beforeend', itemRow({ desc: '', w: 0, h: 0, qty: 1, rate: DEFAULT_RATE, discount: 0 })); recalc(); });
        v.addEventListener('click', function (e) { var b = e.target.closest('[data-rm]'); if (!b) return; if (v.querySelectorAll('#irows tr').length > 1) { b.closest('tr').remove(); recalc(); } else UI.toast('At least one item is required.', 'err'); });
        if (!q0) v.querySelector('#ql').addEventListener('change', function () {
          var cur = read(); fromLead(cur, this.value); Object.assign(q, cur);
          v.querySelector('#qn').value = q.customerName; v.querySelector('#qm').value = q.mobile; v.querySelector('#qe').value = q.email; v.querySelector('#qa').value = q.address; v.querySelector('#qp').value = q.productId;
          v.querySelector('#irows').innerHTML = q.items.map(itemRow).join(''); recalc();
        });
        recalc();

        v.querySelector('#qf').addEventListener('submit', function (e) {
          e.preventDefault();
          var cur = read();
          var o = { leadId: q0 ? q0.leadId : F.v(v, 'ql'), customerName: F.v(v, 'qn'), mobile: F.v(v, 'qm'), email: F.v(v, 'qe'), address: F.v(v, 'qa'), productId: F.v(v, 'qp'), date: F.v(v, 'qd'), validityDays: parseInt(F.v(v, 'qv'), 10) || 0,
            status: F.v(v, 'qs'), subject: F.v(v, 'qsub'), doorType: F.v(v, 'qdt'), colour: F.v(v, 'qc'), opening: F.v(v, 'qo'), items: cur.items, accessories: cur.accessories, fitting: cur.fitting, sealant: cur.sealant, gstPct: cur.gstPct,
            paymentTerms: F.v(v, 'qpay'), notes: F.v(v, 'qnotes') };
          if (!o.leadId) return UI.formError(v, 'Select the source lead.');
          if (!o.customerName || !o.address) return UI.formError(v, 'Customer name and address are required.');
          if (!F.mobileOk(o.mobile)) return UI.formError(v, 'Enter a valid 10-digit mobile number.');
          if (!F.emailOk(o.email)) return UI.formError(v, 'Enter a valid email address.');
          if (!o.date || o.validityDays < 1) return UI.formError(v, 'Date and validity (days) are required.');
          if (o.items.some(function (i) { return !i.desc || !(i.w > 0) || !(i.h > 0) || i.qty < 1 || !(i.rate > 0); })) return UI.formError(v, 'Every item needs a description, width, height, quantity and rate greater than zero.');
          if (o.items.some(function (i) { return i.discount > Quote.itemAmount(i); })) return UI.formError(v, 'A discount cannot exceed the item amount.');
          o.spec = { material: F.v(v, 'sp1'), bars: F.v(v, 'sp2'), grillDesign: F.v(v, 'sp3'), glass: F.v(v, 'sp4'), glassSupport: F.v(v, 'sp5'), towerBolts: F.v(v, 'sp6'), buffers: F.v(v, 'sp7'), powderCoating: F.v(v, 'sp8'), powderShade: F.v(v, 'sp9'), otherColour: F.v(v, 'sp10'), footStopper: F.v(v, 'sp11') };
          o.terms = F.raw(v, 'qterms').split('\n').map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) { var i = s.indexOf(':'); return i > 0 ? [s.slice(0, i).trim(), s.slice(i + 1).trim()] : ['', s]; });
          var target;
          if (q0) {
            var snap = Quote.snapshot(q0);
            q0.revisions = q0.revisions || [];
            q0.revisions.push({ rev: q0.rev, at: U.nowIso(), by: user.id, total: Quote.totals(q0).grand, snapshot: snap });
            Object.assign(q0, o); q0.rev = q0.rev + 1; if (o.status === 'Draft' || o.status === 'Sent' || o.status === 'Revised') q0.status = 'Revised';
            target = q0;
          } else {
            o.id = 'QT-' + DB.next('quote'); o.rev = 0; o.createdAt = U.nowIso(); o.createdBy = user.id; o.revisions = [];
            DB.d.quotations.push(o); target = o;
          }
          var l = Lead.find(target.leadId);
          if (l && target.status !== 'Draft' && ['New', 'Contacted', 'Measurement Taken'].indexOf(l.status) >= 0) l.status = 'Quotation Sent';
          DB.save(); UI.toast(q0 ? 'Revision R' + target.rev + ' saved.' : 'Quotation ' + target.id + ' generated.', 'ok');
          setTimeout(function () { location.href = 'quotation-view.html?id=' + target.id; }, 600);
        });
      }
    });
  }

  /* ================= VIEW / PRINT ================= */
  function viewPage() {
    var id = UI.q('id'), q = Quote.find(id), rev = UI.q('rev');
    UI.boot({
      title: 'Quotation ' + (id || ''), perm: 'quotes.view', nav: 'quotations.html', crumbs: [['Quotation Management'], ['Show Quotations', 'quotations.html'], [id || 'Quotation']],
      render: function (v) {
        if (!q) { v.innerHTML = UI.empty('Quotation not found', 'It may have been deleted.'); return; }
        function draw() {
          var shown = q;
          if (rev !== null && rev !== '' && q.revisions) { var r = q.revisions.filter(function (x) { return String(x.rev) === rev; })[0]; if (r) shown = Object.assign({}, r.snapshot, { revisions: q.revisions }); }
          var viewingOld = shown !== q;
          var t = Quote.totals(shown), c = Company();
          var acts = '';
          if (!viewingOld) {
            if (Auth.can('quotes.revise')) acts += '<a class="btn" href="quotation-form.html?id=' + E(q.id) + '">Revise</a>';
            if (Auth.can('so.create') && q.status !== 'Rejected') acts += '<a class="btn btn-success" href="order-form.html?quote=' + E(q.id) + '">Create Sales Order</a>';
            if (Auth.can('quotes.revise')) ['Sent', 'Accepted', 'Rejected'].forEach(function (s) { if (q.status !== s && !(s === 'Accepted' && DB.d.salesOrders.some(function (o) { return o.quotationId === q.id; }))) acts += '<button type="button" class="btn btn-sm" data-act="status" data-s="' + s + '">Mark ' + s + '</button>'; });
            if (Auth.can('quotes.delete')) acts += '<button type="button" class="btn btn-danger" data-act="del">Delete</button>';
          }
          var html = UI.head(Quote.label(shown), 'Quotation preview ' + (viewingOld ? '(older revision - read only)' : ''), '') + '<div class="doc-bar no-print"><a class="btn" href="quotations.html">&larr; Back</a><button type="button" class="btn btn-primary" data-act="print">Print / Save as PDF</button>' + acts + '</div>';
          if (viewingOld) html += '<div class="alert alert-warn no-print">You are viewing revision R' + shown.rev + '. <a href="quotation-view.html?id=' + E(q.id) + '">Back to latest (R' + q.rev + ')</a></div>';
          var rows = shown.items.map(function (i, n) {
            return '<tr><td>' + (n + 1) + ')</td><td>' + E(i.desc) + '<br><span class="small">Size: (W-' + E(i.w) + ' x H-' + E(i.h) + ') ft | Colour: ' + E(shown.colour) + '</span></td><td class="num">' + i.qty + '</td><td class="num">' + U.num(i.rate) + '</td><td class="num">' + U.num(Quote.itemAmount(i)) + '</td><td class="num">' + U.num(i.discount) + '</td><td class="num">' + U.num(Quote.itemAmount(i) - i.discount) + '</td></tr>';
          }).join('');
          var accRows = (shown.accessories || []).map(function (a) { return '<tr><td>' + Doc.tickIf(a.include) + '</td><td>' + E(a.name) + '</td><td>' + E(a.rate) + '</td><td class="num">' + (a.include ? U.num(a.amount) : '-') + '</td></tr>'; }).join('');
          var s = shown.spec || {};
          var specRows = [['Material', s.material], ['Bars', s.bars], ['Grill design', s.grillDesign], ['Glass', s.glass], ['Glass support', s.glassSupport], ['Tower bolts', s.towerBolts], ['Buffers', s.buffers], ['Powder coating', s.powderCoating], ['Powder shade', s.powderShade], ['Other colour option', s.otherColour], ['Foot stopper', s.footStopper]].map(function (r) { return '<tr><th style="width:30%">' + E(r[0]) + '</th><td>' + E(r[1]) + '</td></tr>'; }).join('');
          html += '<div class="doc">' + UI.docHead('QUOTATION', '<b>Ref:</b><span>' + E(Quote.label(shown)) + '</span><b>Date:</b><span>' + U.date(shown.date) + '</span><b>Valid for:</b><span>' + E(shown.validityDays) + ' days</span><b>Lead:</b><span>' + E(shown.leadId || '-') + '</span><b>Revision:</b><span>R' + shown.rev + '</span>') +
            '<p><b>To,</b><br>' + E(shown.customerName) + '<br>' + E(shown.address) + '<br>Mob: ' + E(shown.mobile) + (shown.email ? ' | ' + E(shown.email) : '') + '</p>' +
            '<p><b>Sub:</b> ' + E(shown.subject) + '</p><p>Dear Sir / Madam,<br>We have received your requirement of ' + E(Prod.name(shown.productId)) + ' and are giving our quotation as below.</p>' +
            '<p class="small"><b>Type of door:</b> ' + E(shown.doorType) + ' | <b>Colour:</b> ' + E(shown.colour) + ' | <b>Opening:</b> ' + E(shown.opening) + '</p>' +
            '<table><thead><tr><th>Sr. No</th><th>Particulars</th><th>Qty</th><th>Rate / sq ft</th><th>Amount</th><th>Discount</th><th>Net</th></tr></thead><tbody>' + rows + '</tbody></table>' +
            '<h3>Accessories (optional)</h3><table><thead><tr><th style="width:8%">Incl.</th><th>Item</th><th>Rate</th><th>Amount</th></tr></thead><tbody>' + accRows + '</tbody></table>' +
            '<div class="two mt"><div class="box"><b>Payment terms:</b> ' + E(shown.paymentTerms) + '</div><table><tbody>' +
            '<tr><td>Amount (items)</td><td class="num">' + U.num(t.itemsGross) + '</td></tr><tr><td>Accessories</td><td class="num">' + U.num(t.accessories) + '</td></tr><tr><td>Fitting charges</td><td class="num">' + U.num(shown.fitting) + '</td></tr><tr><td>Sealant charges</td><td class="num">' + U.num(shown.sealant) + '</td></tr>' +
            '<tr><td><b>Total amount</b></td><td class="num"><b>' + U.num(t.gross) + '</b></td></tr><tr><td>Total discount</td><td class="num">' + U.num(t.discount) + '</td></tr><tr><td>Amount after discount</td><td class="num">' + U.num(t.after) + '</td></tr><tr><td>GST @ ' + E(shown.gstPct) + '%</td><td class="num">' + U.num(t.gst) + '</td></tr>' +
            '<tr><td><b>Grand total (&#8377;)</b></td><td class="num"><b>' + U.num(t.grand) + '</b></td></tr></tbody></table></div><p class="small"><i>' + E(U.words(t.grand)) + '</i></p>' +
            '<h3>Note</h3><ol class="small">' + (shown.notes || '').split('\n').filter(Boolean).map(function (n) { return '<li>' + E(n) + '</li>'; }).join('') + '</ol>' +
            '<div class="keep"><h3>Technical specification of door</h3><table><tbody>' + specRows + '</tbody></table></div>' +
            '<div class="keep"><h3>Terms and conditions</h3><table><tbody>' + (shown.terms || []).map(function (r) { return '<tr><th style="width:22%">' + E(r[0]) + '</th><td>' + E(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
            '<div class="two mt keep"><div class="box small"><b>Bank details</b><br>Bank: ' + E(c.bank.name) + '<br>A/c No: ' + E(c.bank.acNo) + '<br>Branch: ' + E(c.bank.branch) + '<br>IFSC: ' + E(c.bank.ifsc) + '</div><div class="box small">Hope you find our quotation in order and hope to receive your valued order at an early date. Thanking you and assuring our dedicated services at all times.</div></div>' +
            '<p class="small">Quotation made by: ' + E(Auth.nameById(shown.createdBy)) + ' | Contact: ' + E(c.mobile) + '</p>' + Doc.sign('Customer acceptance (sign & date)', 'For ' + c.name + ' - Authorised signatory') + '</div>';
          if (q.revisions && q.revisions.length) {
            html += '<div class="card mt no-print"><h2>Revision history</h2>' + UI.table([
              { h: 'Revision', c: function (r) { return 'R' + r.rev; } }, { h: 'Saved', c: function (r) { return U.dateTime(r.at); } }, { h: 'By', c: function (r) { return E(Auth.nameById(r.by)); } },
              { h: 'Total', cls: 'right', c: function (r) { return U.money(r.total); } }, { h: '', c: function (r) { return '<a class="btn btn-sm" href="quotation-view.html?id=' + E(q.id) + '&rev=' + r.rev + '">View</a>'; } }
            ], q.revisions.slice().reverse()) + '<p class="small muted mt">Current revision: R' + q.rev + '</p></div>';
          }
          v.innerHTML = html;
        }
        UI.actions(v, {
          del: function () { deleteQuote(q.id, function () { location.href = 'quotations.html'; }); },
          status: function (b) {
            q.status = b.getAttribute('data-s');
            var l = Lead.find(q.leadId); if (l && q.status === 'Sent' && ['New', 'Contacted', 'Measurement Taken'].indexOf(l.status) >= 0) l.status = 'Quotation Sent';
            DB.save(); UI.toast('Quotation marked ' + q.status + '.', 'ok'); draw();
          }
        });
        draw();
      }
    });
  }

  if (page === 'quotations') listPage(); else if (page === 'quotation-form') formPage(); else viewPage();
})();

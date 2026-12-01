/* Leads: list, create/edit form, detail + measurement + print sheet (page chosen by body[data-page]) */
'use strict';
(function () {
  var page = document.body.getAttribute('data-page');
  var STATUSES = ['New', 'Contacted', 'Measurement Taken', 'Quotation Sent', 'Converted', 'Lost'];
  var SOURCES = ['Walk-in', 'Phone call', 'Referral', 'Website', 'Social media', 'Builder / Contractor', 'Other'];

  function nextLeadId() { return 'LD-' + DB.next('lead'); }

  /* ================= LIST ================= */
  function listPage() {
    var mode = UI.q('mode');
    UI.boot({
      title: 'Leads', perm: 'leads.view', crumbs: [[mode === 'quote' ? 'Quotation Management' : 'Lead Management'], ['Show All Leads']],
      render: function (v) {
        var f = { q: '', status: '', product: '' };
        var banners = {
          edit: 'Edit Lead: choose a lead and press <b>Edit</b>.', delete: 'Delete Lead: choose a lead and press <b>Delete</b> (you will be asked to confirm).',
          measure: 'Take Measurement: choose a lead and press <b>Take Measurement</b>.', quote: 'Generate Quotation: choose a lead and press <b>Generate Quotation</b>.'
        };
        v.innerHTML = UI.head('Show All Leads', 'Enquiries and their stage', Auth.can('leads.create') ? '<a class="btn btn-primary" href="lead-form.html">+ Create Lead</a>' : '') +
          UI.modeBanner(mode, banners) +
          '<div class="card"><div class="filters">' + F.input('fq', 'Search', '', { type: 'search', ph: 'Lead ID, customer, mobile, address' }) +
          F.select('fs', 'Status', [['', 'All statuses']].concat(STATUSES), '') + F.select('fp', 'Product', [['', 'All products']].concat(F.productOptions()), '') +
          '</div><div id="list"></div></div>';

        function draw() {
          var rows = DB.d.leads.filter(function (l) {
            var hay = (l.id + ' ' + l.customerName + ' ' + l.mobile + ' ' + l.address).toLowerCase();
            return (!f.q || hay.indexOf(f.q) >= 0) && (!f.status || l.status === f.status) && (!f.product || l.productId === f.product);
          }).sort(function (a, b) { return a.id < b.id ? 1 : -1; });
          var box = v.querySelector('#list');
          if (!rows.length) { box.innerHTML = '<div class="empty"><b>No leads found</b>Change the filters or create a new lead.</div>'; return; }
          function btn(act, perm, text, extraCls, id, href) {
            if (!Auth.can(perm)) return '';
            var cls = 'btn btn-sm ' + (extraCls || '') + (mode === act ? ' emph' : '');
            return href ? '<a class="' + cls + '" href="' + href + '">' + text + '</a>' : '<button type="button" class="' + cls + '" data-act="' + act + '" data-id="' + E(id) + '">' + text + '</button>';
          }
          box.innerHTML = UI.table([
            { h: 'Lead ID', c: function (l) { return '<a href="lead-view.html?id=' + E(l.id) + '"><b>' + E(l.id) + '</b></a>'; } },
            { h: 'Customer', c: function (l) { return E(l.customerName); } },
            { h: 'Mobile', c: function (l) { return E(l.mobile); } },
            { h: 'Location', c: function (l) { return E(l.address); } },
            { h: 'Product', c: function (l) { return E(Prod.name(l.productId)); } },
            { h: 'Enquiry', c: function (l) { return U.date(l.enquiryDate); } },
            { h: 'Status', c: function (l) { return UI.badge(l.status); } },
            { h: '', c: function (l) {
              var s = '<a class="btn btn-sm" href="lead-view.html?id=' + E(l.id) + '">View</a>';
              s += btn('edit', 'leads.edit', 'Edit', '', l.id, 'lead-form.html?id=' + E(l.id));
              s += btn('measure', 'leads.measure', l.measurement ? 'Edit Measurement' : 'Take Measurement', '', l.id, 'lead-view.html?id=' + E(l.id) + '&measure=1');
              s += btn('quote', 'quotes.create', 'Generate Quotation', '', l.id, 'quotation-form.html?lead=' + E(l.id));
              s += btn('delete', 'leads.delete', 'Delete', 'btn-danger', l.id);
              return '<div class="actions">' + s + '</div>';
            } }
          ], rows);
        }
        ['fq', 'fs', 'fp'].forEach(function (id) {
          v.querySelector('#' + id).addEventListener('input', function () { f.q = F.raw(v, 'fq').trim().toLowerCase(); f.status = F.raw(v, 'fs'); f.product = F.raw(v, 'fp'); draw(); });
        });
        UI.actions(v, { delete: function (b) { deleteLead(b.getAttribute('data-id'), draw); } });
        draw();
      }
    });
  }

  function deleteLead(id, after) {
    var l = Lead.find(id), dep = Lead.dependents(id);
    if (dep.orders.length) { UI.alertBox('Cannot delete lead', 'Lead <b>' + E(id) + '</b> has been converted to sales order(s): ' + dep.orders.map(function (o) { return E(o.id); }).join(', ') + '. Delete those orders first.'); return; }
    UI.confirm({ title: 'Delete lead', message: 'Delete lead <b>' + E(id) + '</b> (' + E(l.customerName) + ')?' + (dep.quotes.length ? ' <br><b>Warning:</b> ' + dep.quotes.length + ' linked quotation(s) will also be deleted.' : ''), ok: 'Delete', danger: true }, function () {
      DB.d.quotations = DB.d.quotations.filter(function (q) { return q.leadId !== id; });
      DB.d.leads = DB.d.leads.filter(function (x) { return x.id !== id; });
      DB.save(); UI.toast('Lead deleted.', 'ok'); after();
    });
  }

  /* ================= CREATE / EDIT FORM ================= */
  function formPage() {
    var id = UI.q('id'), l = id ? Lead.find(id) : null;
    UI.boot({
      title: l ? 'Edit Lead' : 'Create Lead', perm: l ? 'leads.edit' : 'leads.create', nav: l ? 'leads.html?mode=edit' : 'lead-form.html',
      crumbs: [['Lead Management'], ['Show All Leads', 'leads.html'], [l ? 'Edit ' + l.id : 'Create Lead']],
      render: function (v, user) {
        if (id && !l) { v.innerHTML = UI.empty('Lead not found', 'It may have been deleted.'); return; }
        var d = l || { customerName: '', mobile: '', email: '', address: '', productId: (DB.d.products[0] || {}).id, enquiryDate: U.today(), source: 'Walk-in', status: 'New', notes: '' };
        v.innerHTML = UI.head(l ? 'Edit Lead ' + l.id : 'Create Lead', 'Enter the customer enquiry details') +
          '<div class="card"><form id="lf" novalidate><div class="form-grid">' +
          F.input('lid', 'Lead ID', l ? l.id : 'Auto-generated on save', { ro: true }) +
          F.input('cn', 'Customer name', d.customerName, { req: true }) +
          F.input('mo', 'Mobile number', d.mobile, { req: true, type: 'tel', attr: 'inputmode="numeric" maxlength="10"', hint: '10-digit Indian mobile number' }) +
          F.input('em', 'Email', d.email, { type: 'email' }) +
          F.select('pr', 'Product', F.productOptions(), d.productId, { req: true }) +
          F.input('ed', 'Enquiry date', U.inputDate(d.enquiryDate), { type: 'date', req: true }) +
          F.select('so', 'Lead source', SOURCES, d.source) + F.select('st', 'Status', STATUSES, d.status, { req: true }) +
          F.area('ad', 'Address / site location', d.address, { req: true, full: true, rows: 2 }) +
          F.area('no', 'Notes', d.notes, { full: true }) +
          '</div><div class="form-actions"><button type="submit" class="btn btn-primary">' + (l ? 'Save Changes' : 'Create Lead') + '</button><a class="btn" href="leads.html">Cancel</a></div></form></div>';
        v.querySelector('#lf').addEventListener('submit', function (e) {
          e.preventDefault();
          var o = { customerName: F.v(v, 'cn'), mobile: F.v(v, 'mo').replace(/\s+/g, ''), email: F.v(v, 'em'), address: F.v(v, 'ad'), productId: F.v(v, 'pr'), enquiryDate: F.v(v, 'ed'), source: F.v(v, 'so'), status: F.v(v, 'st'), notes: F.v(v, 'no') };
          if (!o.customerName) return UI.formError(v, 'Customer name is required.');
          if (!F.mobileOk(o.mobile)) return UI.formError(v, 'Enter a valid 10-digit mobile number.');
          if (!F.emailOk(o.email)) return UI.formError(v, 'Enter a valid email address.');
          if (!o.address) return UI.formError(v, 'Address / site location is required.');
          if (!o.productId) return UI.formError(v, 'Select a product.');
          if (!o.enquiryDate) return UI.formError(v, 'Enquiry date is required.');
          if (l) { Object.assign(l, o); DB.save(); UI.toast('Lead updated.', 'ok'); }
          else { o.id = nextLeadId(); o.measurement = null; o.createdAt = U.nowIso(); o.createdBy = user.id; DB.d.leads.push(o); DB.save(); UI.toast('Lead ' + o.id + ' created.', 'ok'); id = o.id; }
          setTimeout(function () { location.href = 'lead-view.html?id=' + (l ? l.id : o.id); }, 600);
        });
      }
    });
  }

  /* ================= DETAIL + MEASUREMENT ================= */
  function viewPage() {
    var id = UI.q('id'), l = Lead.find(id);
    UI.boot({
      title: 'Lead ' + (id || ''), perm: 'leads.view', nav: 'leads.html', crumbs: [['Lead Management'], ['Show All Leads', 'leads.html'], [id || 'Lead']],
      render: function (v, user) {
        if (!l) { v.innerHTML = UI.empty('Lead not found', 'It may have been deleted.'); return; }
        function draw() {
          var m = l.measurement, dep = Lead.dependents(l.id);
          var acts = '';
          if (Auth.can('leads.edit')) acts += '<a class="btn" href="lead-form.html?id=' + E(l.id) + '">Edit Lead</a>';
          if (Auth.can('leads.measure')) acts += '<button type="button" class="btn btn-primary" data-act="measure">' + (m ? 'Edit Measurement' : 'Take Measurement') + '</button>';
          if (Auth.can('quotes.create')) acts += '<a class="btn" href="quotation-form.html?lead=' + E(l.id) + '">Generate Quotation</a>';
          if (Auth.can('leads.delete')) acts += '<button type="button" class="btn btn-danger" data-act="delete">Delete</button>';
          var html = UI.head(l.id + ' - ' + l.customerName, 'Lead details', acts);
          html += '<div class="grid g-2"><div class="card"><h2>Customer & enquiry</h2><div class="kv" style="display:grid;grid-template-columns:auto 1fr;gap:.3rem .9rem;margin-top:.6rem">' +
            '<span class="muted">Customer</span><b>' + E(l.customerName) + '</b><span class="muted">Mobile</span><span>' + E(l.mobile) + '</span><span class="muted">Email</span><span>' + E(l.email || '-') + '</span>' +
            '<span class="muted">Address / site</span><span>' + E(l.address) + '</span><span class="muted">Product</span><span>' + E(Prod.name(l.productId)) + '</span>' +
            '<span class="muted">Enquiry date</span><span>' + U.date(l.enquiryDate) + '</span><span class="muted">Source</span><span>' + E(l.source || '-') + '</span>' +
            '<span class="muted">Status</span><span>' + UI.badge(l.status) + '</span><span class="muted">Notes</span><span>' + E(l.notes || '-') + '</span></div></div>' +
            '<div class="card"><h2>Linked records</h2><p><b>Quotations:</b> ' + (dep.quotes.length ? dep.quotes.map(function (q) { return '<a href="quotation-view.html?id=' + E(q.id) + '">' + E(Quote.label(q)) + '</a> ' + UI.badge(q.status); }).join('<br>') : '<span class="muted">None yet</span>') + '</p>' +
            '<p><b>Sales orders:</b> ' + (dep.orders.length ? dep.orders.map(function (o) { return '<a href="order-view.html?id=' + E(o.id) + '">' + E(o.id) + '</a>'; }).join(', ') : '<span class="muted">None yet</span>') + '</p></div></div>';
          html += '<div class="no-print mt">' + UI.docBar('leads.html').replace('Print / Save as PDF', 'Print measurement sheet') + '</div>';
          html += sheet(l);
          v.innerHTML = html;
        }
        UI.actions(v, {
          measure: function () { measureForm(); },
          delete: function () { deleteLead(l.id, function () { location.href = 'leads.html'; }); }
        });

        function sheet(l) {
          var m = l.measurement;
          var rows = m ? m.items.map(function (it, i) { return '<tr><td>' + (i + 1) + '</td><td>' + E(it.label) + '</td><td class="num">' + E(it.w) + '</td><td class="num">' + E(it.h) + '</td><td class="num">' + E(it.qty) + '</td></tr>'; }).join('') : '<tr><td colspan="5" class="center">Measurement not yet taken</td></tr>';
          return '<div class="doc mt">' + UI.docHead('MEASUREMENT SHEET', '<b>Lead No:</b><span>' + E(l.id) + '</span><b>Date:</b><span>' + (m ? U.date(m.date) : '-') + '</span>') +
            '<div class="two"><div class="box"><b>Customer</b><br>' + E(l.customerName) + '<br>Mob: ' + E(l.mobile) + (l.email ? '<br>' + E(l.email) : '') + '</div>' +
            '<div class="box"><b>Site / Location</b><br>' + E(m ? m.site : l.address) + '<br><b>Product:</b> ' + E(Prod.name(l.productId)) + '<br><b>Measured by:</b> ' + E(m ? m.measuredBy : '-') + '</div></div>' +
            '<h3>Dimensions (unit: ' + E(m ? m.unit : 'ft') + ')</h3><table><thead><tr><th>Sr.</th><th>Opening / Description</th><th>Width (W)</th><th>Height (H)</th><th>Qty</th></tr></thead><tbody>' + rows + '</tbody></table>' +
            '<h3>Remarks</h3><div class="box" style="min-height:3rem">' + E(m ? m.remarks : '') + '</div>' + Doc.sign('Measured by', 'Customer signature') + '</div>';
        }

        function measureForm() {
          var m = l.measurement || { date: U.today(), measuredBy: Auth.fullName(user), site: l.address, unit: 'ft', items: [{ label: '', w: '', h: '', qty: 1 }], remarks: '' };
          function rowHtml(it) {
            return '<tr><td><input type="text" aria-label="Opening description" data-k="label" value="' + E(it.label) + '" placeholder="e.g. Hall door"></td>' +
              '<td><input type="number" aria-label="Width" data-k="w" value="' + E(it.w) + '" min="0" step="any"></td><td><input type="number" aria-label="Height" data-k="h" value="' + E(it.h) + '" min="0" step="any"></td>' +
              '<td><input type="number" aria-label="Quantity" data-k="qty" value="' + E(it.qty) + '" min="1" step="1"></td><td><button type="button" class="btn btn-sm btn-danger" data-rm aria-label="Remove row">&times;</button></td></tr>';
          }
          var body = '<form novalidate><div class="form-grid">' + F.input('md', 'Measurement date', U.inputDate(m.date), { type: 'date', req: true }) + F.input('mb', 'Measured by', m.measuredBy, { req: true }) +
            F.select('mu', 'Unit', [['ft', 'Feet (ft)'], ['in', 'Inches (in)'], ['mm', 'Millimetres (mm)']], m.unit) + F.input('ms', 'Site / location', m.site, { req: true }) + '</div>' +
            '<h3 class="mt mb">Dimensions</h3><div class="table-wrap"><table class="t compact"><thead><tr><th>Opening</th><th>Width</th><th>Height</th><th>Qty</th><th></th></tr></thead><tbody id="mrows">' + m.items.map(rowHtml).join('') + '</tbody></table></div>' +
            '<p><button type="button" class="btn btn-sm" id="addRow">+ Add opening</button></p>' + F.area('mr', 'Remarks', m.remarks, { full: true }) + '</form>';
          UI.modal({
            title: 'Measurement - ' + l.id, body: body, wide: true,
            onOpen: function (el) {
              el.querySelector('#addRow').addEventListener('click', function () { el.querySelector('#mrows').insertAdjacentHTML('beforeend', rowHtml({ label: '', w: '', h: '', qty: 1 })); });
              el.addEventListener('click', function (e) { var b = e.target.closest('[data-rm]'); if (b) { var tr = b.closest('tr'); if (el.querySelectorAll('#mrows tr').length > 1) tr.parentNode.removeChild(tr); else UI.toast('At least one opening is required.', 'err'); } });
            },
            buttons: [{ text: 'Cancel' }, { text: 'Save Measurement', cls: 'btn-primary', onClick: function (close, el) {
              var items = [].slice.call(el.querySelectorAll('#mrows tr')).map(function (tr) {
                var g = function (k) { return tr.querySelector('[data-k="' + k + '"]').value.trim(); };
                return { label: g('label'), w: U.toNum(g('w')), h: U.toNum(g('h')), qty: parseInt(g('qty'), 10) || 0 };
              });
              if (!F.v(el, 'md') || !F.v(el, 'mb') || !F.v(el, 'ms')) return UI.formError(el, 'Date, measured by and site are required.');
              if (items.some(function (i) { return !(i.w > 0) || !(i.h > 0) || i.qty < 1; })) return UI.formError(el, 'Every opening needs a width, height and quantity greater than zero.');
              items.forEach(function (i, n) { if (!i.label) i.label = 'Opening ' + (n + 1); });
              l.measurement = { date: F.v(el, 'md'), measuredBy: F.v(el, 'mb'), measuredById: user.id, site: F.v(el, 'ms'), unit: F.v(el, 'mu'), items: items, remarks: F.v(el, 'mr') };
              if (l.status === 'New' || l.status === 'Contacted') l.status = 'Measurement Taken';
              DB.save(); UI.toast('Measurement saved.', 'ok'); draw();
            } }]
          });
        }
        draw();
        if (UI.q('measure') === '1' && Auth.can('leads.measure')) measureForm();
      }
    });
  }

  if (page === 'leads') listPage(); else if (page === 'lead-form') formPage(); else viewPage();
})();

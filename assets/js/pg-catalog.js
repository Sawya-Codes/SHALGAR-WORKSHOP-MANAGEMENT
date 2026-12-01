/* Products, Process master and Product-Process mapping (one script, page chosen by body[data-page]) */
'use strict';
(function () {
  var page = document.body.getAttribute('data-page');

  /* ================= PRODUCTS ================= */
  function productsPage() {
    UI.boot({
      title: 'Products', perm: 'products.manage', nav: 'products.html', crumbs: [['Manage'], ['Products']],
      render: function (v) {
        function refs(p) {
          return {
            maps: DB.d.mappings.filter(function (m) { return m.productId === p.id; }).length,
            orders: DB.d.salesOrders.filter(function (o) { return o.productId === p.id; }).length,
            leads: DB.d.leads.filter(function (l) { return l.productId === p.id; }).length,
            quotes: DB.d.quotations.filter(function (q) { return q.productId === p.id; }).length
          };
        }
        function draw() {
          v.innerHTML = UI.head('Products', 'Products that the workshop manufactures', '<button type="button" class="btn btn-primary" data-act="new">+ Create Product</button>') +
            (DB.d.products.length ? '<div class="card">' + UI.table([
              { h: 'Product name', c: function (p) { return '<b>' + E(p.name) + '</b>'; } },
              { h: 'Description', c: function (p) { return E(p.description || '-'); } },
              { h: 'Mapped processes', c: function (p) { return refs(p).maps; } },
              { h: 'Orders', c: function (p) { return refs(p).orders; } },
              { h: '', c: function (p) { return '<div class="actions"><a class="btn btn-sm" href="mapping.html?product=' + E(p.id) + '">Process mapping</a><button type="button" class="btn btn-sm" data-act="edit" data-id="' + E(p.id) + '">Edit</button><button type="button" class="btn btn-sm btn-danger" data-act="del" data-id="' + E(p.id) + '">Delete</button></div>'; } }
            ], DB.d.products) + '</div>' : UI.empty('No products yet', 'Create your first product to start taking leads and orders.'));
        }
        function form(p) {
          var isNew = !p; p = p || { name: '', description: '' };
          UI.modal({
            title: isNew ? 'Create Product' : 'Edit Product',
            body: '<form novalidate><div class="form-grid">' + F.input('pn', 'Product Name', p.name, { req: true, full: true }) + F.area('pd', 'Product Description', p.description, { full: true }) + '</div></form>',
            buttons: [{ text: 'Cancel' }, { text: isNew ? 'Create Product' : 'Save Changes', cls: 'btn-primary', onClick: function (close, el) {
              var n = F.v(el, 'pn'), d = F.v(el, 'pd');
              if (!n) return UI.formError(el, 'Product name is required.');
              if (DB.d.products.some(function (x) { return x.name.toLowerCase() === n.toLowerCase() && (isNew || x.id !== p.id); })) return UI.formError(el, 'A product with this name already exists.');
              if (isNew) DB.d.products.push({ id: 'prod_' + DB.next('product'), name: n, description: d }); else { p.name = n; p.description = d; }
              DB.save(); UI.toast('Product ' + (isNew ? 'created' : 'updated') + '.', 'ok'); draw();
            } }]
          });
        }
        UI.actions(v, {
          'new': function () { form(null); },
          edit: function (b) { form(Prod.find(b.getAttribute('data-id'))); },
          del: function (b) {
            var p = Prod.find(b.getAttribute('data-id')), r = refs(p);
            if (r.orders || r.leads || r.quotes) {
              UI.alertBox('Cannot delete product', '<b>' + E(p.name) + '</b> is referenced by ' + r.leads + ' lead(s), ' + r.quotes + ' quotation(s) and ' + r.orders + ' sales order(s). Products already used in business records cannot be deleted.'); return;
            }
            UI.confirm({ title: 'Delete product', message: 'Delete <b>' + E(p.name) + '</b>?' + (r.maps ? ' <br><b>Warning:</b> its ' + r.maps + ' process mapping(s) will also be removed.' : ''), ok: 'Delete', danger: true }, function () {
              DB.d.mappings = DB.d.mappings.filter(function (m) { return m.productId !== p.id; });
              DB.d.products = DB.d.products.filter(function (x) { return x.id !== p.id; });
              DB.save(); UI.toast('Product deleted.', 'ok'); draw();
            });
          }
        });
        draw();
      }
    });
  }

  /* ================= PROCESS MASTER ================= */
  function processesPage() {
    UI.boot({
      title: 'Process', perm: 'processes.manage', nav: 'processes.html', crumbs: [['Manage'], ['Process']],
      render: function (v) {
        function refs(p) {
          return {
            maps: DB.d.mappings.filter(function (m) { return m.processId === p.id; }),
            orders: DB.d.salesOrders.filter(function (o) { return !!Proc.rec(o, p.id); }).length
          };
        }
        function draw() {
          v.innerHTML = UI.head('Process master', 'One record per stage. Started / completed times are recorded against each order, not here.', '<button type="button" class="btn btn-primary" data-act="new">+ Create Process</button>') +
            '<div class="card">' + UI.table([
              { h: 'Seq', c: function (p) { return p.seq; } },
              { h: 'Process name', c: function (p) { return '<b>' + E(p.name) + '</b>'; } },
              { h: 'Recorded by', c: function (p) { return p.auto ? 'System (from lead / quotation / order screens)' : 'Shop-floor / team action'; } },
              { h: 'Needs completed Work Order', c: function (p) { return p.needsWorkOrder ? 'Yes' : 'No'; } },
              { h: 'Mapped to', c: function (p) { return refs(p).maps.length + ' product(s)'; } },
              { h: 'Orders', c: function (p) { return refs(p).orders; } },
              { h: 'Status', c: function (p) { return UI.badge(p.active ? 'Active' : 'Inactive'); } },
              { h: '', c: function (p) { return '<div class="actions"><button type="button" class="btn btn-sm" data-act="edit" data-id="' + E(p.id) + '">Edit</button><button type="button" class="btn btn-sm btn-danger" data-act="del" data-id="' + E(p.id) + '">Delete</button></div>'; } }
            ], Proc.sorted()) + '</div>';
        }
        function form(p) {
          var isNew = !p;
          var maxSeq = DB.d.processes.reduce(function (m, x) { return Math.max(m, x.seq); }, 0);
          p = p || { name: '', seq: maxSeq + 1, active: true, auto: false, needsWorkOrder: true };
          UI.modal({
            title: isNew ? 'Create Process' : 'Edit Process',
            body: '<form novalidate><div class="form-grid">' + F.input('pn', 'Process Name', p.name, { req: true, hint: 'Use a completed-state name, e.g. "Sanding Completed".' }) +
              F.input('ps', 'Sequence Number / display order', p.seq, { type: 'number', req: true, attr: 'min="1" step="1"' }) +
              '<div class="field full">' + F.check('pa', 'Active', p.active) + '</div>' +
              (p.auto ? '<div class="field full"><p class="small muted">This is a system-recorded commercial stage.</p></div>' : '<div class="field full">' + F.check('pw', 'Requires a completed Work Order before this stage can start', p.needsWorkOrder) + '</div>') + '</div></form>',
            buttons: [{ text: 'Cancel' }, { text: isNew ? 'Create Process' : 'Save Changes', cls: 'btn-primary', onClick: function (close, el) {
              var n = F.v(el, 'pn'), s = parseInt(F.v(el, 'ps'), 10);
              if (!n) return UI.formError(el, 'Process name is required.');
              if (!(s >= 1)) return UI.formError(el, 'Sequence number must be 1 or higher.');
              if (DB.d.processes.some(function (x) { return x.name.toLowerCase() === n.toLowerCase() && (isNew || x.id !== p.id); })) return UI.formError(el, 'A process with this name already exists.');
              var pw = p.auto ? false : F.v(el, 'pw');
              if (isNew) DB.d.processes.push({ id: 'pr_' + DB.next('process'), name: n, seq: s, active: F.v(el, 'pa'), auto: false, needsWorkOrder: pw, system: false });
              else { p.name = n; p.seq = s; p.active = F.v(el, 'pa'); p.needsWorkOrder = pw; }
              DB.save(); UI.toast('Process ' + (isNew ? 'created. Grant it to a role under Roles, and map it to a product.' : 'updated.'), 'ok'); draw();
            } }]
          });
        }
        UI.actions(v, {
          'new': function () { form(null); },
          edit: function (b) { form(Proc.get(b.getAttribute('data-id'))); },
          del: function (b) {
            var p = Proc.get(b.getAttribute('data-id')), r = refs(p);
            if (p.system) { UI.alertBox('Cannot delete process', '<b>' + E(p.name) + '</b> is a core lifecycle stage used by the application logic. You can mark it Inactive instead.'); return; }
            if (r.orders) { UI.alertBox('Cannot delete process', '<b>' + E(p.name) + '</b> is already tracked on ' + r.orders + ' order(s). Mark it Inactive instead.'); return; }
            UI.confirm({ title: 'Delete process', message: 'Delete <b>' + E(p.name) + '</b>?' + (r.maps.length ? ' <br><b>Warning:</b> it is mapped to ' + r.maps.length + ' product(s); those mappings will be removed.' : ''), ok: 'Delete', danger: true }, function () {
              DB.d.mappings = DB.d.mappings.filter(function (m) { return m.processId !== p.id; });
              DB.d.processes = DB.d.processes.filter(function (x) { return x.id !== p.id; });
              DB.d.roles.forEach(function (ro) { ro.permissions = ro.permissions.filter(function (k) { return k !== 'complete:' + p.id; }); });
              DB.save(); UI.toast('Process deleted.', 'ok'); draw();
            });
          }
        });
        draw();
      }
    });
  }

  /* ================= PRODUCT-PROCESS MAPPING ================= */
  function mappingPage() {
    UI.boot({
      title: 'Product-Process Mapping', perm: 'mapping.manage', nav: 'mapping.html', crumbs: [['Manage'], ['Product-Process Mapping']],
      render: function (v) {
        var pid = UI.q('product') || (DB.d.products[0] && DB.d.products[0].id) || '';
        function renum(prod) { Proc.mapping(prod).forEach(function (m, i) { m.seq = i + 1; }); }
        function draw() {
          if (!DB.d.products.length) { v.innerHTML = UI.head('Product-Process Mapping') + UI.empty('No products', 'Create a product first.'); return; }
          if (!Prod.find(pid)) pid = DB.d.products[0].id;
          var maps = Proc.mapping(pid);
          var mappedIds = maps.map(function (m) { return m.processId; });
          var avail = Proc.sorted().filter(function (p) { return mappedIds.indexOf(p.id) < 0; });
          v.innerHTML = UI.head('Product-Process Mapping', 'Define the process sequence for each product') +
            '<div class="alert alert-info">Changes apply to <b>new</b> sales orders. Orders already created keep the process sequence they were created with.</div>' +
            '<div class="card"><div class="filters">' + F.select('sel', 'Product', F.productOptions(), pid) +
            '<div class="field"><label for="addp">Add process from Process Master</label><select id="addp">' + (avail.length ? avail.map(function (p) { return '<option value="' + E(p.id) + '">' + E(p.name) + '</option>'; }).join('') : '<option value="">All processes already mapped</option>') + '</select></div>' +
            '<div><button type="button" class="btn btn-primary" data-act="add"' + (avail.length ? '' : ' disabled') + '>Add to sequence</button></div></div>' +
            (maps.length ? UI.table([
              { h: 'Seq', c: function (m) { return m.seq; } },
              { h: 'Process', c: function (m) { var p = Proc.get(m.processId); return '<b>' + E(p ? p.name : m.processId) + '</b>' + (p && !p.active ? ' ' + UI.badge('Inactive') : ''); } },
              { h: 'Type', c: function (m) { var p = Proc.get(m.processId); return p && p.auto ? 'Commercial / system' : 'Shop-floor'; } },
              { h: 'Order', c: function (m) { var i = maps.indexOf(m); return '<div class="actions"><button type="button" class="btn btn-sm" data-act="up" data-id="' + E(m.id) + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="Move up">&uarr; Up</button><button type="button" class="btn btn-sm" data-act="down" data-id="' + E(m.id) + '"' + (i === maps.length - 1 ? ' disabled' : '') + ' aria-label="Move down">&darr; Down</button></div>'; } },
              { h: '', c: function (m) { return '<button type="button" class="btn btn-sm btn-danger" data-act="rm" data-id="' + E(m.id) + '">Remove</button>'; } }
            ], maps) : '<div class="empty"><b>No processes mapped</b>Add processes above to define the manufacturing sequence.</div>') + '</div>';
          v.querySelector('#sel').addEventListener('change', function () { pid = this.value; history.replaceState(null, '', 'mapping.html?product=' + pid); draw(); });
        }
        function move(id, dir) {
          var maps = Proc.mapping(pid), i = maps.findIndex(function (m) { return m.id === id; }), j = i + dir;
          if (i < 0 || j < 0 || j >= maps.length) return;
          var t = maps[i].seq; maps[i].seq = maps[j].seq; maps[j].seq = t; DB.save(); draw();
        }
        UI.actions(v, {
          add: function () {
            var proc = F.raw(v, 'addp'); if (!proc) return;
            if (DB.d.mappings.some(function (m) { return m.productId === pid && m.processId === proc; })) { UI.toast('This process is already mapped to the product.', 'err'); return; }
            var seq = Proc.mapping(pid).length + 1;
            DB.d.mappings.push({ id: 'm_' + DB.next('mapping'), productId: pid, processId: proc, seq: seq });
            DB.save(); UI.toast('Process added to the end of the sequence. Use Up / Down to reorder.', 'ok'); draw();
          },
          up: function (b) { move(b.getAttribute('data-id'), -1); },
          down: function (b) { move(b.getAttribute('data-id'), 1); },
          rm: function (b) {
            var m = DB.d.mappings.find(function (x) { return x.id === b.getAttribute('data-id'); });
            var used = DB.d.salesOrders.filter(function (o) { return o.productId === pid && Proc.rec(o, m.processId); }).length;
            UI.confirm({ title: 'Remove mapping', message: 'Remove <b>' + E(Proc.name(m.processId)) + '</b> from <b>' + E(Prod.name(pid)) + '</b>?' + (used ? ' <br>' + used + ' existing order(s) keep this stage; only new orders are affected.' : ''), ok: 'Remove', danger: true }, function () {
              DB.d.mappings = DB.d.mappings.filter(function (x) { return x.id !== m.id; }); renum(pid); DB.save(); UI.toast('Mapping removed.', 'ok'); draw();
            });
          }
        });
        draw();
      }
    });
  }

  if (page === 'products') productsPage(); else if (page === 'processes') processesPage(); else mappingPage();
})();

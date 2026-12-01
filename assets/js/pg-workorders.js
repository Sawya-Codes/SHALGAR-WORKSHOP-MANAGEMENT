/* Work orders: list, create/edit form, print view (layout follows the supplied Work Item Format) */
'use strict';
(function () {
  var page = document.body.getAttribute('data-page');
  var CHK = [['surfaceFinish', 'Surface Finish'], ['towerBolt', 'Tower Bolt'], ['lockOperation', 'Lock Operation With Key'], ['vClip', 'V Clip Fitting'], ['plasticCap', 'Plastic Cap'], ['fastener', 'Concrete Nail or Screw Fastner'], ['sealant', 'Sealant']];
  var ACC = [['ml', 'M.L'], ['towerBolt12', 'Tower Bolt 12"'], ['towerBolt24', 'Tower Bolt 24"'], ['handle', 'Handle'], ['hinge12', 'Friction Hinge-12"'], ['hinge16', 'Friction Hinge-16"'], ['doorMagnet', 'Door Magnet'], ['doorCloser', 'Door Closer'], ['europaLock', 'Europa Lock'], ['europaML', 'Europa M.L']];

  function sqft(r) { return Math.round((Number(r.w) || 0) * (Number(r.h) || 0) / 92903.04 * 100) / 100; }
  function deleteWO(id, after) {
    var w = WO.find(id);
    UI.confirm({ title: 'Delete work order', message: 'Delete work order <b>' + E(w.id) + '</b> for ' + E(w.soId) + '? Shop teams will no longer see this order.', ok: 'Delete', danger: true }, function () {
      var r = WO.remove(w);
      if (!r.ok) { UI.alertBox('Cannot delete work order', E(r.reason)); return; }
      UI.toast('Work order deleted.', 'ok'); after();
    });
  }
  function completeWO(id, after) {
    var w = WO.find(id);
    UI.confirm({ title: 'Mark Work Order Completed', message: 'Mark work order <b>' + E(w.id) + '</b> as completed? Shop-floor teams (Punching onwards) will then see the order.', ok: 'Mark completed' }, function () {
      var r = WO.complete(w, Auth.user());
      if (!r.ok) { UI.alertBox('Not possible yet', E(r.reason)); return; }
      UI.toast('Work order completed. Order is now visible to the Punching Team.', 'ok'); after();
    });
  }

  /* ================= LIST ================= */
  function listPage() {
    var mode = UI.q('mode');
    UI.boot({
      title: 'Work Orders', perm: ['wo.view', 'wo.create'], nav: mode ? 'workorders.html?mode=' + mode : 'workorders.html', crumbs: [['Order Management'], ['Work Orders']],
      render: function (v) {
        var banners = { create: 'Create Work Order: sales orders without a work order are listed first. Press <b>Create Work Order</b>.', edit: 'Edit Work Order: press <b>Edit</b> on a work order.', delete: 'Delete Work Order: press <b>Delete</b> (you will be asked to confirm).' };
        function draw() {
          var without = SO.all().filter(function (o) { return !o.workOrderId; });
          var html = UI.head('Work Orders', 'A Work Order must be created and completed before shop-floor teams can see an order') + UI.modeBanner(mode, banners);
          html += '<div class="card"><div class="card-head"><h2>Sales orders without a Work Order</h2></div>' + (without.length ? UI.table([
            { h: 'Order', c: function (o) { return '<b>' + E(o.id) + '</b>'; } }, { h: 'Customer', c: function (o) { return E(o.customerName); } }, { h: 'Qty', c: function (o) { return SO.qty(o); } },
            { h: 'Delivery', c: function (o) { return U.date(o.deliveryDate); } }, { h: 'Current stage', c: function (o) { return Ord.stage(o); } },
            { h: '', c: function (o) { return Auth.can('wo.create') ? '<a class="btn btn-sm btn-primary' + (mode === 'create' ? ' emph' : '') + '" href="workorder-form.html?so=' + E(o.id) + '">Create Work Order</a>' : ''; } }
          ], without) : '<div class="empty"><b>All sales orders have a Work Order</b></div>') + '</div>';
          html += '<div class="card"><div class="card-head"><h2>Work Orders</h2></div>' + (DB.d.workOrders.length ? UI.table([
            { h: 'Work Order', c: function (w) { return '<a href="workorder-view.html?id=' + E(w.id) + '"><b>' + E(w.id) + '</b></a>'; } },
            { h: 'Sales Order', c: function (w) { return E(w.soId); } },
            { h: 'Customer', c: function (w) { var o = SO.find(w.soId); return E(o ? o.customerName : '-'); } },
            { h: 'Qty', c: function (w) { return w.qty; } }, { h: 'Due', c: function (w) { return U.date(w.dueDate); } },
            { h: 'Status', c: function (w) { return UI.badge(w.status === 'Completed' ? 'Work Order Completed' : 'Work Order Created', w.status === 'Completed' ? 'b-green' : 'b-blue'); } },
            { h: '', c: function (w) {
              var s = '<a class="btn btn-sm" href="workorder-view.html?id=' + E(w.id) + '">View / Print</a>';
              if (Auth.can('wo.edit')) {
                s += '<a class="btn btn-sm' + (mode === 'edit' ? ' emph' : '') + '" href="workorder-form.html?id=' + E(w.id) + '">Edit</a>';
                if (w.status !== 'Completed') s += '<button type="button" class="btn btn-sm btn-success" data-act="complete" data-id="' + E(w.id) + '">Mark Completed</button>';
              }
              if (Auth.can('wo.delete')) s += '<button type="button" class="btn btn-sm btn-danger' + (mode === 'delete' ? ' emph' : '') + '" data-act="del" data-id="' + E(w.id) + '">Delete</button>';
              return '<div class="actions">' + s + '</div>';
            } }
          ], DB.d.workOrders.slice().reverse()) : '<div class="empty"><b>No work orders yet</b></div>') + '</div>';
          v.innerHTML = html;
        }
        UI.actions(v, { del: function (b) { deleteWO(b.getAttribute('data-id'), draw); }, complete: function (b) { completeWO(b.getAttribute('data-id'), draw); } });
        draw();
      }
    });
  }

  /* ================= FORM ================= */
  function formPage() {
    var id = UI.q('id'), w0 = id ? WO.find(id) : null, soId = w0 ? w0.soId : UI.q('so');
    UI.boot({
      title: w0 ? 'Edit Work Order' : 'Create Work Order', perm: w0 ? 'wo.edit' : 'wo.create', nav: w0 ? 'workorders.html?mode=edit' : 'workorders.html?mode=create',
      crumbs: [['Order Management'], ['Work Orders', 'workorders.html'], [w0 ? 'Edit ' + w0.id : 'Create Work Order']],
      render: function (v, user) {
        if (id && !w0) { v.innerHTML = UI.empty('Work order not found', 'It may have been deleted.'); return; }
        var eligible = SO.all().filter(function (o) { return !o.workOrderId; });
        if (!w0 && !soId) {
          v.innerHTML = UI.head('Create Work Order', 'Choose an eligible sales order') + '<div class="card">' + (eligible.length ? UI.table([
            { h: 'Order', c: function (o) { return '<b>' + E(o.id) + '</b>'; } }, { h: 'Customer', c: function (o) { return E(o.customerName); } }, { h: 'Qty', c: function (o) { return SO.qty(o); } },
            { h: '', c: function (o) { return '<a class="btn btn-sm btn-primary" href="workorder-form.html?so=' + E(o.id) + '">Create Work Order</a>'; } }
          ], eligible) : '<div class="empty"><b>No eligible sales orders</b>Every sales order already has a Work Order.</div>') + '</div>';
          return;
        }
        var o = SO.find(soId);
        if (!o) { v.innerHTML = UI.empty('Sales order not found', ''); return; }
        if (!w0 && o.workOrderId) { v.innerHTML = UI.empty('Work Order already exists', 'This sales order already has ' + o.workOrderId + '.'); return; }
        var w = w0 ? U.clone(w0) : null;
        if (!w) {
          var ord = ['1st', '2nd', '3rd', '4th', '5th', '6th'], rows = [], k = 0;
          o.items.forEach(function (it) {
            var f = it.unit === 'in' ? 25.4 : (it.unit === 'mm' ? 1 : 304.8);
            for (var q = 0; q < it.qty; q++) { ['Left', 'Right'].forEach(function (side) {
              rows.push({ name: o.customerName.split(' ')[0] + ' - ' + (ord[Math.floor(k / 2)] || (Math.floor(k / 2) + 1) + 'th') + ' ' + side, w: Math.round(it.w * f / 2), h: Math.round(it.h * f), doorUnit: '3D', ml: it.mortise, aldrop: it.bottom === 'SS 304' ? 'SS' : '', bottom: it.bottom === 'SS 304' ? 'SS 304' : 'G.I', venti: it.venti, net: it.mosq, lockRail: false, vb: it.vb1 ? '1' : (it.vb2 ? '2' : ''), shade: it.colour, cadPanel: '', glass: it.glass, mesh: it.mesh }); k++;
            }); }
          });
          w = { soId: o.id, shortName: o.customerName.split(' ')[0], project: o.address.split(',')[0], qty: SO.qty(o), dueDate: '', deliveryDate: o.deliveryDate, pcOutDate: '', pcInDate: '', materialReadyDate: '', rows: rows,
            checklist: { surfaceFinish: 'Powder coated', towerBolt: '', lockOperation: 'With key', vClip: 'Yes', plasticCap: 'Yes', fastener: 'Concrete nail', sealant: '' },
            accessories: { ml: 0, towerBolt12: 0, towerBolt24: 0, handle: 0, hinge12: 0, hinge16: 0, doorMagnet: 0, doorCloser: 0, europaLock: 0, europaML: 0 }, panelSize: '', remarks: o.notes, glassFittedBy: '', hardwareFittedBy: '', inspectedBy: '' };
        }
        function rowHtml(r) {
          var t = function (k, lbl, ty) { return '<td><input type="' + (ty || 'text') + '" data-k="' + k + '" aria-label="' + lbl + '" value="' + E(r[k]) + '"' + (ty === 'number' ? ' min="0" step="any"' : '') + '></td>'; };
          var c = function (k, lbl) { return '<td class="center"><input type="checkbox" data-k="' + k + '" aria-label="' + lbl + '"' + (r[k] ? ' checked' : '') + '></td>'; };
          return '<tr>' + t('name', 'Name') + t('w', 'Width mm', 'number') + t('h', 'Height mm', 'number') + t('doorUnit', 'Door unit') + c('ml', 'M.L') + t('aldrop', 'Aldrop') + t('bottom', 'Bottom') + c('venti', 'Venti') + c('net', 'Net') + c('lockRail', 'Lock rail') + t('vb', 'V.B 1/2') + t('shade', 'Shade') + t('cadPanel', 'Cad panel') + t('glass', 'Glass') + c('mesh', 'Pleated mesh') + '<td><button type="button" class="btn btn-sm btn-danger" data-rm aria-label="Remove row">&times;</button></td></tr>';
        }
        v.innerHTML = UI.head(w0 ? 'Edit Work Order ' + w0.id : 'Create Work Order for ' + o.id, o.customerName + ' - fields follow the workshop Work Item format') +
          '<form id="wf" novalidate><div class="card"><h2>Header</h2><div class="form-grid mt">' + F.input('wid', 'Work Order No.', w0 ? w0.id : 'Auto-generated on save', { ro: true }) + F.input('wso', 'Sales Order', o.id, { ro: true }) +
          F.input('wcn', 'Customer name', o.customerName, { ro: true }) + F.input('wsn', 'Short name', w.shortName, { req: true }) + F.input('wpr', 'Project', w.project) + F.input('wq', 'Qty', w.qty, { type: 'number', req: true, attr: 'min="1"' }) +
          F.input('wdue', 'Due date', U.inputDate(w.dueDate), { type: 'date', req: true }) + F.input('wdel', 'Delivery date', U.inputDate(w.deliveryDate), { type: 'date' }) +
          F.input('wpco', 'Powder coating out date', U.inputDate(w.pcOutDate), { type: 'date' }) + F.input('wpci', 'Powder coating in date', U.inputDate(w.pcInDate), { type: 'date' }) + F.input('wmr', 'Material ready date', U.inputDate(w.materialReadyDate), { type: 'date' }) + '</div></div>' +
          '<div class="card"><div class="card-head"><h2>Door list</h2><button type="button" class="btn btn-sm" id="addRow">+ Add row</button></div><p class="small muted">Sizes in mm. Square feet is calculated automatically on the printed work order.</p><div class="table-wrap"><table class="t compact"><thead><tr><th>Name</th><th>W</th><th>H</th><th>Door unit</th><th>M.L</th><th>Aldrop</th><th>Bottom</th><th>Venti</th><th>Net</th><th>Lock rail</th><th>V.B 1/2</th><th>Shade</th><th>Cad panel</th><th>Glass</th><th>Pleated mesh</th><th></th></tr></thead><tbody id="rows">' + w.rows.map(rowHtml).join('') + '</tbody></table></div></div>' +
          '<div class="card"><h2>Check list & accessories</h2><div class="form-grid mt">' + CHK.map(function (c) { return F.input('ck_' + c[0], c[1], w.checklist[c[0]]); }).join('') + ACC.map(function (a) { return F.input('ac_' + a[0], a[1] + ' (Nos)', w.accessories[a[0]], { type: 'number', attr: 'min="0" step="1"' }); }).join('') +
          F.input('wps', 'Panel size', w.panelSize) + F.input('wgf', 'Glass fitted by', w.glassFittedBy) + F.input('whf', 'Lock & hardware fitted by', w.hardwareFittedBy) + F.input('win', 'Inspected & delivery by', w.inspectedBy) + F.area('wrem', 'Remarks / special instructions', w.remarks, { full: true, rows: 2 }) + '</div></div>' +
          '<div class="form-actions"><button type="submit" class="btn btn-primary">' + (w0 ? 'Save Changes' : 'Create Work Order') + '</button><a class="btn" href="workorders.html">Cancel</a></div></form>';
        v.querySelector('#addRow').addEventListener('click', function () { v.querySelector('#rows').insertAdjacentHTML('beforeend', rowHtml({ name: '', w: 0, h: 0, doorUnit: '3D', ml: false, aldrop: '', bottom: 'G.I', venti: false, net: false, lockRail: false, vb: '', shade: '', cadPanel: '', glass: '', mesh: false })); });
        v.addEventListener('click', function (e) { var b = e.target.closest('[data-rm]'); if (!b) return; if (v.querySelectorAll('#rows tr').length > 1) b.closest('tr').remove(); else UI.toast('At least one door row is required.', 'err'); });
        v.querySelector('#wf').addEventListener('submit', function (e) {
          e.preventDefault();
          var rows = [].slice.call(v.querySelectorAll('#rows tr')).map(function (tr) {
            var r = {}; [].slice.call(tr.querySelectorAll('[data-k]')).forEach(function (el) { var k = el.getAttribute('data-k'); r[k] = el.type === 'checkbox' ? el.checked : (['w', 'h'].indexOf(k) >= 0 ? U.toNum(el.value) : el.value.trim()); }); return r;
          });
          var d = { shortName: F.v(v, 'wsn'), project: F.v(v, 'wpr'), qty: parseInt(F.v(v, 'wq'), 10) || 0, dueDate: F.v(v, 'wdue'), deliveryDate: F.v(v, 'wdel'), pcOutDate: F.v(v, 'wpco'), pcInDate: F.v(v, 'wpci'), materialReadyDate: F.v(v, 'wmr'),
            rows: rows, checklist: {}, accessories: {}, panelSize: F.v(v, 'wps'), glassFittedBy: F.v(v, 'wgf'), hardwareFittedBy: F.v(v, 'whf'), inspectedBy: F.v(v, 'win'), remarks: F.v(v, 'wrem') };
          CHK.forEach(function (c) { d.checklist[c[0]] = F.v(v, 'ck_' + c[0]); }); ACC.forEach(function (a) { d.accessories[a[0]] = parseInt(F.v(v, 'ac_' + a[0]), 10) || 0; });
          if (!d.shortName) return UI.formError(v, 'Short name is required.');
          if (d.qty < 1) return UI.formError(v, 'Quantity must be at least 1.');
          if (!d.dueDate) return UI.formError(v, 'Due date is required.');
          if (rows.some(function (r) { return !r.name || !(r.w > 0) || !(r.h > 0); })) return UI.formError(v, 'Every door row needs a name, width and height.');
          if (d.pcInDate && d.pcOutDate && d.pcInDate < d.pcOutDate) return UI.formError(v, 'Powder coating in date cannot be before the out date.');
          var target;
          if (w0) { Object.assign(w0, d); target = w0; Proc.log(o, 'Work Order ' + w0.id + ' edited', user); }
          else { d.soId = o.id; target = WO.create(d, user); }
          DB.save(); UI.toast('Work order ' + target.id + (w0 ? ' updated.' : ' created. Mark it completed once design is done to release it to the shop floor.'), 'ok');
          setTimeout(function () { location.href = 'workorder-view.html?id=' + target.id; }, 700);
        });
      }
    });
  }

  /* ================= VIEW / PRINT ================= */
  function viewPage() {
    var id = UI.q('id'), w = WO.find(id);
    UI.boot({
      title: 'Work Order ' + (id || ''), perm: 'wo.view', nav: 'workorders.html', crumbs: [['Order Management'], ['Work Orders', 'workorders.html'], [id || 'Work Order']],
      render: function (v) {
        if (!w) { v.innerHTML = UI.empty('Work order not found', 'It may have been deleted.'); return; }
        var o = SO.find(w.soId);
        function draw() {
          var acts = '';
          if (Auth.can('wo.edit')) { acts += '<a class="btn" href="workorder-form.html?id=' + E(w.id) + '">Edit</a>'; if (w.status !== 'Completed') acts += '<button type="button" class="btn btn-success" data-act="complete">Mark Work Order Completed</button>'; }
          if (Auth.can('wo.delete')) acts += '<button type="button" class="btn btn-danger" data-act="del">Delete</button>';
          var blocker = o ? WO.blocker(o) : null;
          var tick = function (b) { return b ? '&#10003;' : ''; };
          var rows = w.rows.map(function (r) { return '<tr><td>' + E(r.name) + '</td><td class="num">' + E(r.w) + ' x ' + E(r.h) + '</td><td>' + E(r.doorUnit) + '</td><td class="center">' + tick(r.ml) + '</td><td>' + E(r.aldrop) + '</td><td>' + E(r.bottom) + '</td><td class="center">' + tick(r.venti) + '</td><td class="center">' + tick(r.net) + '</td><td class="center">' + tick(r.lockRail) + '</td><td>' + E(r.vb) + '</td><td>' + E(r.shade) + '</td><td class="num">' + sqft(r) + '</td><td>' + E(r.cadPanel) + '</td><td>' + E(r.glass) + '</td><td class="center">' + tick(r.mesh) + '</td></tr>'; }).join('');
          var totalSq = Math.round(w.rows.reduce(function (s, r) { return s + sqft(r); }, 0) * 100) / 100;
          var html = UI.head(w.id, 'Work order (print preview)', '') + '<div class="doc-bar no-print"><a class="btn" href="workorders.html">&larr; Back</a><button type="button" class="btn btn-primary" data-act="print">Print / Save as PDF</button>' + (o ? '<a class="btn" href="order-view.html?id=' + E(o.id) + '">Sales Order</a>' : '') + acts + '</div>';
          if (w.status !== 'Completed') html += '<div class="alert alert-warn no-print">Work order is <b>created</b> but not <b>completed</b>. ' + (blocker ? 'Waiting for "' + E(blocker) + '" first. ' : 'Mark it completed to release the order to the Punching Team. ') + '</div>';
          html += '<div class="doc">' + UI.docHead('WORK ORDER', '<b>Work Order:</b><span>' + E(w.id) + '</span><b>Sales Order:</b><span>' + E(w.soId) + '</span><b>Status:</b><span>' + E(w.status) + '</span>') +
            '<table><tbody><tr><th>Customer Name</th><td>' + E(o ? o.customerName : '') + '</td><th>Short Name</th><td>' + E(w.shortName) + '</td><th>Project</th><td>' + E(w.project) + '</td><th>Qty</th><td>' + E(w.qty) + '</td></tr>' +
            '<tr><th>Due Date</th><td>' + U.date(w.dueDate) + '</td><th>Delivery Date</th><td>' + U.date(w.deliveryDate) + '</td><th>Powder Coating Out</th><td>' + U.date(w.pcOutDate) + '</td><th>Powder Coating In</th><td>' + U.date(w.pcInDate) + '</td></tr>' +
            '<tr><th>Material Ready Date</th><td colspan="7">' + U.date(w.materialReadyDate) + '</td></tr></tbody></table>' +
            '<table class="mt small"><thead><tr><th>Name</th><th>Size (W x H mm)</th><th>Door Unit</th><th>M.L</th><th>Aldrop</th><th>Bottom</th><th>Venti</th><th>Net</th><th>Lock Rail</th><th>V.B 1/2</th><th>Shade</th><th>Sq. Feet</th><th>Cad Panel</th><th>Glass</th><th>Pleated Mesh</th></tr></thead><tbody>' + rows +
            '<tr><td colspan="11"><b>Total</b></td><td class="num"><b>' + totalSq + '</b></td><td colspan="3"></td></tr></tbody></table>' +
            '<div class="two mt"><div><h3>Check List</h3><table><tbody>' + CHK.map(function (c) { return '<tr><th style="width:55%">' + E(c[1]) + '</th><td>' + E(w.checklist[c[0]]) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
            '<div><h3>Accessories</h3><table><tbody>' + ACC.map(function (a) { return '<tr><th style="width:55%">' + E(a[1]) + '</th><td>' + (w.accessories[a[0]] ? w.accessories[a[0]] + ' Nos' : '-') + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
            '<table class="mt"><tbody><tr><th style="width:25%">Panel Size</th><td>' + E(w.panelSize || '-') + '</td><th style="width:25%">Glass Fitted By</th><td>' + E(w.glassFittedBy || '') + '</td></tr><tr><th>Lock &amp; Hardware Fitted By</th><td>' + E(w.hardwareFittedBy || '') + '</td><th>Inspected &amp; Delivery By</th><td>' + E(w.inspectedBy || '') + '</td></tr></tbody></table>' +
            '<div class="box mt"><b>Remarks:</b> ' + E(w.remarks || '-') + '</div>' + Doc.sign('Prepared by', 'Approved by') + '</div>';
          if (o) html += '<div class="grid g-2 mt no-print"><div class="card"><div class="card-head"><h2>Shop-floor progress</h2></div>' + Ord.progress(o) + '<div class="mt">' + Ord.timeline(o) + '</div></div><div class="card"><h2>Activity</h2>' + Ord.history(o) + '</div></div>';
          v.innerHTML = html;
        }
        UI.actions(v, { complete: function () { completeWO(w.id, draw); }, del: function () { deleteWO(w.id, function () { location.href = 'workorders.html'; }); } });
        draw();
      }
    });
  }

  if (page === 'workorders') listPage(); else if (page === 'workorder-form') formPage(); else viewPage();
})();

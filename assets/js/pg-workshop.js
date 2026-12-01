/* Workshop buckets / My Work Queue (mobile-first order cards) */
'use strict';
UI.boot({
  title: 'My Work Queue', perm: 'workshop.queue', nav: 'workshop.html', crumbs: [['Workshop'], ['My Work Queue']],
  render: function (v, user) {
    var role = Auth.role(user);
    var mine = role.permissions.filter(function (p) { return p.indexOf('complete:') === 0; }).map(function (p) { return p.slice(9); });

    function prereq(o, rec) {
      var idx = o.tracking.indexOf(rec), out = [];
      var wo = WO.forOrder(o);
      out.push(wo ? UI.badge('Work Order ' + (wo.status === 'Completed' ? 'completed' : 'created'), wo.status === 'Completed' ? 'b-green' : 'b-blue') : UI.badge('No Work Order', 'b-red'));
      o.tracking.slice(0, idx).filter(function (t) { return ['lead', 'measure', 'quote', 'so', 'wo'].indexOf(t.processId) < 0; }).forEach(function (t) {
        out.push(UI.badge((t.status === 'Completed' ? '\u2713 ' : '') + Proc.name(t.processId), t.status === 'Completed' ? 'b-green' : 'b-amber'));
      });
      return out.join(' ');
    }

    function card(item) {
      var o = item.order, rec = item.rec, pid = rec.processId, wo = WO.forOrder(o);
      var held = HOLD_STATES.indexOf(rec.status) >= 0;
      var label = Proc.buttonLabel(pid);
      var btn = held
        ? '<div class="alert alert-warn">This stage is "' + E(rec.status) + '"' + (rec.note ? ': ' + E(rec.note) : '') + '. Ask Management to resume it.</div>'
        : '<button type="button" class="btn btn-success btn-lg" data-act="done" data-o="' + E(o.id) + '" data-p="' + E(pid) + '">' + E(label) + '</button>';
      var vend = (pid === 'pcin') ? '<p class="small">' + Ord.vendorLine(o) + '</p>' : '';
      return '<article class="qcard" aria-label="Order ' + E(o.id) + '"><div class="qh"><div><div class="oid">' + E(o.id) + '</div><div class="muted small">' + E(o.customerName) + '</div></div>' + Ord.stage(o) + '</div>' +
        '<dl><dt>Product</dt><dd>' + E(Prod.name(o.productId)) + '</dd><dt>Quantity</dt><dd>' + SO.qty(o) + ' (' + o.items.map(function (i) { return E(Ord.sizeText(i)); }).join(', ') + ')</dd>' +
        '<dt>Work Order</dt><dd>' + (wo ? E(wo.id) + ' - ' + E(wo.status) : 'Not created') + '</dd><dt>Current process</dt><dd>' + E(Proc.name(pid)) + '</dd>' +
        '<dt>Due</dt><dd>' + U.date(wo && wo.dueDate ? wo.dueDate : o.deliveryDate) + '</dd></dl>' +
        '<div class="small muted">Prerequisites</div><div class="prereq">' + prereq(o, rec) + '</div>' + vend +
        (o.notes ? '<p class="small"><b>Notes:</b> ' + E(o.notes) + '</p>' : '') +
        '<div class="stack">' + btn + '<button type="button" class="btn" data-act="detail" data-o="' + E(o.id) + '">View order details</button></div></article>';
    }

    function draw() {
      var q = Proc.queueFor(user);
      var h = UI.head('My Work Queue', role.name + ' - orders waiting for your team', '<button type="button" class="btn" data-act="refresh">Refresh</button>');
      h += '<div class="alert alert-info">Mark a stage complete only after the work is finished. You will be asked to confirm; the completion time is recorded automatically.</div>';
      if (!mine.length) h += UI.empty('No shop-floor actions assigned', 'Your role has no completion actions. Ask the administrator to assign one.');
      else if (!q.length) h += UI.empty('No orders are waiting for your team.', 'New orders appear here as soon as the previous team completes its stage.');
      else h += '<div class="queue">' + q.map(card).join('') + '</div>';
      var visible = Proc.visibleFor(user);
      var later = visible.filter(function (o) { return !q.some(function (x) { return x.order.id === o.id; }); });
      h += '<div class="card mt"><div class="card-head"><h2>Other orders with your stages</h2><span class="muted small">Not yet eligible, or already done by your team</span></div>';
      h += later.length ? UI.table([
        { h: 'Order', c: function (o) { return '<b>' + E(o.id) + '</b>'; } },
        { h: 'Customer', c: function (o) { return E(o.customerName); } },
        { h: 'Current stage', c: function (o) { return Ord.stage(o); } },
        { h: 'Progress', c: function (o) { return Ord.progress(o); } },
        { h: '', c: function (o) { return '<button type="button" class="btn btn-sm" data-act="detail" data-o="' + E(o.id) + '">Details</button>'; } }
      ], later) : '<p class="muted">Nothing else to show.</p>';
      h += '</div>';
      v.innerHTML = h;
    }

    UI.actions(v, {
      done: function (b) { Work.complete(b.getAttribute('data-o'), b.getAttribute('data-p'), draw); },
      detail: function (b) { Ord.detailModal(b.getAttribute('data-o'), false); },
      refresh: function () { draw(); UI.toast('Queue refreshed.', 'info'); }
    });
    draw();
  }
});

/* Dashboard / Overview */
'use strict';
UI.boot({
  title: 'Dashboard', perm: 'dashboard.view', nav: 'dashboard.html', crumbs: [['Dashboard']],
  render: function (v, user) {
    var d = DB.d;
    var canSO = Auth.can('so.view') || Auth.can('status.view');
    var openQ = d.quotations.filter(function (q) { return q.status === 'Draft' || q.status === 'Sent' || q.status === 'Revised'; }).length;
    var active = d.salesOrders.filter(function (o) { return !Proc.isComplete(o); });
    var prod = d.salesOrders.filter(Ord.inProduction);
    var ready = d.salesOrders.filter(Ord.isReady);

    function stat(n, l, href, perm) {
      var inner = '<div class="n">' + n + '</div><div class="l">' + E(l) + '</div>';
      return UI.has(perm) ? '<a class="card stat" href="' + href + '">' + inner + '</a>' : '<div class="card stat">' + inner + '</div>';
    }
    var html = UI.head('Dashboard / Overview', 'Welcome, ' + Auth.fullName(user) + ' (' + Auth.role(user).name + ')',
      Auth.can('workshop.queue') ? '<a class="btn btn-primary" href="workshop.html">My Work Queue</a>' : '');

    var cards = '';
    if (Auth.can('leads.view')) cards += stat(d.leads.length, 'Total Leads', 'leads.html', 'leads.view');
    if (Auth.can('quotes.view')) cards += stat(openQ, 'Open Quotations', 'quotations.html', 'quotes.view');
    if (canSO) {
      cards += stat(active.length, 'Active Sales Orders', 'orders.html', 'so.view');
      cards += stat(d.workOrders.length, 'Work Orders', 'workorders.html', 'wo.view');
      cards += stat(prod.length, 'Orders in Production', 'orders.html?filter=production', 'so.view');
      cards += stat(ready.length, 'Orders Ready for Dispatch', 'orders.html?filter=ready', 'so.view');
    }
    if (cards) html += '<div class="grid g-6 mb">' + cards + '</div>';

    if (!canSO) {
      var q = Proc.queueFor(user);
      html += '<div class="card"><h2>Your work</h2><p class="muted">Your role can see leads' + (Auth.can('workshop.queue') ? ' and the work queue' : '') + '. ' + (Auth.can('workshop.queue') ? q.length + ' order(s) waiting for your team.' : '') + '</p></div>';
      v.innerHTML = html; return;
    }

    /* manufacturing-stage summary: where each active order currently is */
    var counts = {};
    active.forEach(function (o) { var r = Proc.next(o); if (r) counts[r.processId] = (counts[r.processId] || 0) + 1; });
    var max = Math.max.apply(null, [1].concat(Object.keys(counts).map(function (k) { return counts[k]; })));
    var bars = Proc.sorted().filter(function (p) { return counts[p.id]; }).map(function (p) {
      return '<div class="bar"><span>' + E(p.name) + '</span><div class="progress"><i style="width:' + Math.round(counts[p.id] * 100 / max) + '%"></i></div><b>' + counts[p.id] + '</b></div>';
    }).join('') || '<p class="muted">No active orders.</p>';

    var pc = d.salesOrders.filter(function (o) { var s = Proc.vendorState(o); return s && s.code === 'out'; });
    var recent = SO.all().slice(0, 6);
    html += '<div class="grid g-2"><div class="card"><div class="card-head"><h2>Manufacturing stage summary</h2><span class="muted small">Next pending stage of active orders</span></div><div class="bars">' + bars + '</div></div>' +
      '<div class="card"><div class="card-head"><h2>Powder coating at vendor</h2></div>' +
      (pc.length ? pc.map(function (o) { return '<p><b>' + E(o.id) + '</b> - ' + E(o.customerName) + '<br>' + Ord.vendorLine(o) + '</p>'; }).join('') : '<p class="muted">No orders are currently at the powder coating vendor.</p>') + '</div></div>';

    html += '<div class="card mt"><div class="card-head"><h2>Recent orders</h2><a class="btn btn-sm" href="orders.html">Show all orders</a></div>' +
      UI.table([
        { h: 'Order', c: function (o) { return '<a href="order-view.html?id=' + o.id + '"><b>' + E(o.id) + '</b></a>'; } },
        { h: 'Customer', c: function (o) { return E(o.customerName); } },
        { h: 'Date', c: function (o) { return U.date(o.orderDate); } },
        { h: 'Work Order', c: function (o) { return Ord.woBadge(o); } },
        { h: 'Current stage', c: function (o) { return Ord.stage(o); } },
        { h: 'Progress', c: function (o) { return Ord.progress(o); } }
      ], recent) + '</div>';
    v.innerHTML = html;
  }
});

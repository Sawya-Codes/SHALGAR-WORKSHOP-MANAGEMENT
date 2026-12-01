/* =====================================================================
   SHALGAR FABRICATION - seed.js : realistic demo data (all fictional)
   Defines buildSeed() used by core.js on first load / after reset.
   NOTE: buildSeed() must NOT touch DB.d / Proc.* (it builds DB.d itself).
   ===================================================================== */
'use strict';

var DEMO_PASSWORD = 'Demo@123';

/* Defaults reused by the quotation form (quotation format follows the supplied sample PDF) */
var QUOTE_DEFAULTS = {
  spec: {
    material: 'Galvanized sheet - Frame 18 SWG & Doors 20 SWG',
    bars: 'Square bar 10 x 10 mm',
    grillDesign: 'Design charges at actual, extra',
    glass: 'Clear float glass (Modi Guard, Saint-Gobain, Asahi or HNG)',
    glassSupport: 'Gasket tape (with full glass support)',
    towerBolts: '2 nos at top side of door',
    buffers: 'Polyurethane buffers to avoid collision of doors',
    powderCoating: 'Exterior grade pure polyester powder coating to withstand ultra-violet rays',
    powderShade: 'Ivory Structure',
    otherColour: '1) Antique Gold structure: 80/- per sq. ft. extra. 2) Pencil Grey Satin: 60/- per sq. ft. extra. 3) Crompton Brown Satin: 60/- per sq. ft. extra.',
    footStopper: 'Not in our scope'
  },
  accessories: function () {
    return [
      { name: 'Ventilation Window (2 nos per door)', rate: 'Rs 3,300/- each door', amount: 0, include: false },
      { name: 'Mosquito Window (2 nos per door)', rate: 'Rs 3,500/- each door', amount: 0, include: false },
      { name: '3 Way Mortise Lock', rate: 'Rs 1,850/- each door', amount: 0, include: false },
      { name: 'S.S. 304 Bottom, matt finish (size 5\' x 7\')', rate: 'Rs 600/- each door', amount: 0, include: false },
      { name: '1 Vertical Bar', rate: 'Rs 20/- per door sq. ft. extra', amount: 0, include: false },
      { name: '2 Vertical Bar', rate: 'Rs 35/- per door sq. ft. extra', amount: 0, include: false }
    ];
  },
  paymentTerms: '50% advance with your firm order and balance 50% before delivery. Transport charges at actual, extra.',
  notes: [
    'Rates vary in multiples of 1 foot, e.g. a door of height 6\'3" will be considered as 7 ft.',
    'After installation of the door, any service or material required will be on chargeable basis.',
    'If the product is altered, modified or customised by anyone other than authorised personnel, it voids our fitment specifications; damaged product will not be replaced, repaired or transported free of cost.',
    'Sealant work: Rs 500/- per tube extra.'
  ],
  terms: [
    ['Taxes', 'GST @ 18% extra'],
    ['Payment', '50% advance with your firm order, balance 50% before delivery. All payments by RTGS or NEFT.'],
    ['Delivery', 'Within 3 to 4 weeks from the date of confirmed order and receipt of advance.'],
    ['Insurance', 'At actual, payable by you.'],
    ['Transportation', 'At actual, extra payable by you.'],
    ['Civil work', 'Due to variation in plaster or granite there may be a gap between door frame and plaster / granite. Sealant or other civil work will be in your scope.'],
    ['Installation', 'As above.'],
    ['Octroi', 'If any, will be borne by you.'],
    ['Validity', 'The quotation will be valid for the number of days stated above.'],
    ['Jurisdiction', 'Satara']
  ]
};

function buildSeed() {
  var now = Date.now();
  function ago(d) { return new Date(now - Math.max(0.02, d) * 864e5).toISOString(); }
  function dstr(d) { return U.inputDate(ago(d)); }
  function fut(d) { return U.inputDate(new Date(now + d * 864e5)); }

  /* ---------- Process master (one record per stage) ---------- */
  var P = [
    ['lead', 'Lead Generated', 1, 1, 0],
    ['measure', 'Measurement Taken', 2, 1, 0],
    ['quote', 'Quotation Sent', 3, 1, 0],
    ['so', 'Sales Order Generated', 4, 1, 0],
    ['design', 'Design Completed', 5, 0, 0],
    ['wo', 'Work Order Completed', 6, 1, 0],
    ['punch', 'Punching Completed', 7, 0, 1],
    ['bend', 'Bending Completed', 8, 0, 1],
    ['fit', 'Fitting Completed', 9, 0, 1],
    ['weld', 'Full Welding Completed', 10, 0, 1],
    ['pcout', 'Powder Coating Out', 11, 0, 1],
    ['pcin', 'Powder Coating In', 12, 0, 1],
    ['glass', 'Glass Fitting Completed', 13, 0, 1],
    ['qc', 'Quality Inspection Completed', 14, 0, 1],
    ['ready', 'Ready for Dispatch', 15, 0, 1],
    ['disp', 'Dispatched', 16, 0, 1],
    ['install', 'Installation Completed', 17, 0, 1]
  ];
  var processes = P.map(function (p) {
    return { id: p[0], name: p[1], seq: p[2], active: true, auto: !!p[3], needsWorkOrder: !!p[4], system: p[0] === 'lead' || p[0] === 'measure' || p[0] === 'quote' || p[0] === 'so' || p[0] === 'wo' };
  });
  var PN = {}; processes.forEach(function (p) { PN[p.id] = p.name; });

  var products = [{ id: 'prod_fd', name: 'French Door', description: 'Custom fabricated French door system.' }];
  var mappings = processes.map(function (p, i) { return { id: 'm' + (i + 1), productId: 'prod_fd', processId: p.id, seq: i + 1 }; });

  /* ---------- Roles ---------- */
  var staticKeys = [];
  PERM_STATIC.forEach(function (g) { g.items.forEach(function (i) { staticKeys.push(i[0]); }); });
  var compKeys = processes.filter(function (p) { return !p.auto; }).map(function (p) { return 'complete:' + p.id; });
  function role(id, name, perms) { return { id: id, name: name, active: true, permissions: perms }; }
  var WQ = ['workshop.queue', 'workshop.orders'];
  var roles = [
    role('r_mgmt', 'Management', staticKeys.concat(compKeys)),
    role('r_field', 'Field Worker', ['dashboard.view', 'leads.view', 'leads.create', 'leads.measure']),
    role('r_sales', 'Sales Team', ['dashboard.view', 'leads.view', 'leads.create', 'leads.edit', 'leads.measure',
      'quotes.view', 'quotes.create', 'quotes.revise', 'quotes.delete',
      'so.view', 'so.create', 'so.edit', 'so.delete', 'wo.view', 'wo.create', 'wo.edit', 'status.view', 'workshop.orders']),
    role('r_design', 'Design Team', WQ.concat(['complete:design'])),
    role('r_punch', 'Punching Team', WQ.concat(['complete:punch'])),
    role('r_bend', 'Bending Team', WQ.concat(['complete:bend'])),
    role('r_fit', 'Fitting Team', WQ.concat(['complete:fit'])),
    role('r_weld', 'Full Welding Team', WQ.concat(['complete:weld'])),
    role('r_pc', 'Powder Coating Team', WQ.concat(['complete:pcout', 'complete:pcin'])),
    role('r_glass', 'Glass Fitting Team', WQ.concat(['complete:glass'])),
    role('r_deliv', 'Delivery Team', WQ.concat(['complete:ready', 'complete:disp'])),
    role('r_inst', 'Installation Team', WQ.concat(['complete:install']))
  ];

  /* ---------- Users ---------- */
  function usr(id, f, l, un, pw, em, rid, act) { return { id: id, firstName: f, lastName: l, username: un, password: pw, email: em, roleId: rid, active: act !== false }; }
  var users = [
    usr('u_admin', 'Admin', 'Admin', 'admin', 'Admin', 'admin@SHALGARfabrication.example', 'r_mgmt'),
    usr('u_sales', 'Rahul', 'Sawant', '9890100002', DEMO_PASSWORD, 'rahul.sawant@SHALGARfabrication.example', 'r_sales'),
    usr('u_field', 'Santosh', 'Kale', '9890100003', DEMO_PASSWORD, 'santosh.kale@SHALGARfabrication.example', 'r_field'),
    usr('u_design', 'Amit', 'Jadhav', '9890100004', DEMO_PASSWORD, 'amit.jadhav@SHALGARfabrication.example', 'r_design'),
    usr('u_punch', 'Sunil', 'Pawar', '9890100005', DEMO_PASSWORD, 'sunil.pawar@SHALGARfabrication.example', 'r_punch'),
    usr('u_bend', 'Vijay', 'Shinde', '9890100006', DEMO_PASSWORD, 'vijay.shinde@SHALGARfabrication.example', 'r_bend'),
    usr('u_fit', 'Ganesh', 'More', '9890100007', DEMO_PASSWORD, 'ganesh.more@SHALGARfabrication.example', 'r_fit'),
    usr('u_weld', 'Ramesh', 'Gaikwad', '9890100008', DEMO_PASSWORD, 'ramesh.gaikwad@SHALGARfabrication.example', 'r_weld'),
    usr('u_pc', 'Dinesh', 'Kadam', '9890100009', DEMO_PASSWORD, 'dinesh.kadam@SHALGARfabrication.example', 'r_pc'),
    usr('u_glass', 'Prakash', 'Chavan', '9890100010', DEMO_PASSWORD, 'prakash.chavan@SHALGARfabrication.example', 'r_glass'),
    usr('u_deliv', 'Mahesh', 'Yadav', '9890100011', DEMO_PASSWORD, 'mahesh.yadav@SHALGARfabrication.example', 'r_deliv'),
    usr('u_inst', 'Nitin', 'Salunkhe', '9890100012', DEMO_PASSWORD, 'nitin.salunkhe@SHALGARfabrication.example', 'r_inst'),
    usr('u_old', 'Kishor', 'Dhumal', '9890100099', DEMO_PASSWORD, 'kishor.dhumal@SHALGARfabrication.example', 'r_punch', false)
  ];
  var BY = { design: 'u_design', punch: 'u_punch', bend: 'u_bend', fit: 'u_fit', weld: 'u_weld', pcout: 'u_pc', pcin: 'u_pc', glass: 'u_glass', qc: 'u_admin', ready: 'u_deliv', disp: 'u_deliv', install: 'u_inst' };
  var VENDOR = 'Shree Powder Coaters, Satara';

  /* ---------- Leads ---------- */
  function meas(daysAgo, site, items, remarks) {
    return { date: dstr(daysAgo), measuredBy: 'Santosh Kale', measuredById: 'u_field', site: site, unit: 'ft', items: items, remarks: remarks || '' };
  }
  function mi(label, w, h, qty) { return { label: label, w: w, h: h, qty: qty }; }
  function lead(n, name, mobile, email, addr, daysAgo, src, status, notes, m) {
    return { id: 'LD-' + n, customerName: name, mobile: mobile, email: email, address: addr, productId: 'prod_fd', enquiryDate: dstr(daysAgo), source: src, status: status, notes: notes, measurement: m || null, createdAt: ago(daysAgo), createdBy: 'u_sales' };
  }
  var leads = [
    lead(101, 'Prasad Shete', '9822000141', 'prasad.shete@example.com', 'Medha, Satara', 30, 'Referral', 'Converted', 'Two openings - hall and bedroom. Outside opening preferred.', meas(27, 'Medha, Satara', [mi('Hall door', 5.5, 8.5, 1), mi('Bedroom window door', 4.5, 4, 2)], 'Half panel (4 ft) at bottom; outside Al-drop.')),
    lead(102, 'Kavita Jadhav', '9822000142', 'kavita.jadhav@example.com', 'Shivaji Nagar, Karad', 26, 'Walk-in', 'Converted', 'Balcony French door, 4 leaf.', meas(24, 'Shivaji Nagar, Karad', [mi('Balcony door', 8, 7, 1)])),
    lead(103, 'Rajesh Patil', '9822000143', 'rajesh.patil@example.com', 'Bhuinj Road, Wai', 24, 'Phone call', 'Converted', 'Toughened glass required.', meas(22, 'Bhuinj Road, Wai', [mi('Living room door', 10, 8, 1)], 'Pencil grey shade.')),
    lead(104, 'Anil Deshmukh', '9822000144', '', 'Station Road, Koregaon', 22, 'Builder / Contractor', 'Converted', 'Large 6 leaf door for showroom.', meas(20, 'Station Road, Koregaon', [mi('Showroom door', 13, 12, 1)])),
    lead(105, 'Sneha Kulkarni', '9822000145', 'sneha.kulkarni@example.com', 'Sadashiv Peth, Satara', 18, 'Website', 'Converted', 'Two identical bedroom doors, frosted glass.', meas(16, 'Sadashiv Peth, Satara', [mi('Bedroom door', 6, 8, 2)])),
    lead(106, 'Mahesh Bhosale', '9822000146', '', 'Market Yard, Phaltan', 16, 'Referral', 'Converted', 'Crompton brown shade.', meas(14, 'Market Yard, Phaltan', [mi('Front door', 9, 7, 1)])),
    lead(107, 'Prakash Mane', '9822000147', 'prakash.mane@example.com', 'Powai Naka, Satara', 45, 'Walk-in', 'Converted', 'Completed project - installed.', meas(43, 'Powai Naka, Satara', [mi('Front door', 7, 7, 1)])),
    lead(108, 'Vikram Shinde', '9822000148', 'vikram.shinde@example.com', 'Rahimatpur, Koregaon', 2, 'Social media', 'New', 'Enquired about folding French doors for a farmhouse.', null),
    lead(109, 'Neha Pawar', '9822000149', '', 'Kodoli, Satara', 5, 'Phone call', 'Contacted', 'Visit to be scheduled this week.', null),
    lead(110, 'Suresh More', '9822000150', 'suresh.more@example.com', 'Karanje, Satara', 8, 'Referral', 'Measurement Taken', 'Measurement done; quotation pending.', meas(3, 'Karanje, Satara', [mi('Terrace door', 7, 8, 1)], 'Terrace opening, wall plaster pending.')),
    lead(111, 'Deepa Gaikwad', '9822000151', 'deepa.gaikwad@example.com', 'Shahupuri, Satara', 12, 'Walk-in', 'Quotation Sent', 'Quotation sent, customer reviewing.', meas(10, 'Shahupuri, Satara', [mi('Living room door', 8, 8, 1)])),
    lead(112, 'Ashok Thorat', '9822000152', '', 'MIDC Road, Satara', 14, 'Builder / Contractor', 'Quotation Sent', 'Customer asked for a revised rate.', meas(12, 'MIDC Road, Satara', [mi('Office door', 10, 9, 1), mi('Cabin door', 4, 7, 2)])),
    lead(113, 'Meera Joshi', '9822000153', 'meera.joshi@example.com', 'Godoli, Satara', 6, 'Website', 'Measurement Taken', 'Draft quotation being prepared.', meas(4, 'Godoli, Satara', [mi('Hall door', 6, 8, 2)])),
    lead(114, 'Farhan Sayyed', '9822000154', '', 'Karad', 20, 'Phone call', 'Lost', 'Went with a local carpenter.', null)
  ];

  /* ---------- Quotations ---------- */
  var RATE = 540;
  function qitem(desc, w, h, qty, disc) { return { desc: desc, w: w, h: h, qty: qty, rate: RATE, discount: disc || 0 }; }
  function quote(n, rev, leadId, status, daysAgo, items, fitting, sealant, extra) {
    var l = leads.filter(function (x) { return x.id === leadId; })[0];
    var q = {
      id: 'QT-' + n, rev: rev, leadId: leadId, customerName: l.customerName, mobile: l.mobile, email: l.email, address: l.address,
      productId: 'prod_fd', date: dstr(daysAgo), validityDays: 15, status: status,
      subject: 'Quotation for Galvanized steel folding Powder coated French door',
      doorType: '2 Leaf, plain glass', colour: 'Ivory', opening: 'Outside opening (from inside view)',
      items: items, accessories: QUOTE_DEFAULTS.accessories(), fitting: fitting, sealant: sealant, gstPct: 18,
      paymentTerms: QUOTE_DEFAULTS.paymentTerms, notes: QUOTE_DEFAULTS.notes.join('\n'),
      spec: U.clone(QUOTE_DEFAULTS.spec), terms: U.clone(QUOTE_DEFAULTS.terms),
      createdAt: ago(daysAgo), createdBy: 'u_sales', revisions: []
    };
    if (extra) Object.keys(extra).forEach(function (k) { q[k] = extra[k]; });
    return q;
  }
  var q201 = quote(201, 0, 'LD-101', 'Accepted', 26, [qitem('French door - 2 leaf, plain glass, Ivory (hall)', 5.5, 8.5, 1), qitem('French door - 2 leaf, plain glass, Ivory (bedroom)', 4.5, 4, 2)], 3000, 2000);
  q201.accessories[1].include = false;
  var q202 = quote(202, 0, 'LD-111', 'Sent', 10, [qitem('French door - 4 leaf, toughened glass, Ivory', 8, 8, 1, 2500)], 3500, 1500, { doorType: '4 Leaf, toughened glass' });
  var q203 = quote(203, 1, 'LD-112', 'Revised', 11, [qitem('French door - 6 leaf, toughened glass', 10, 9, 1, 3000), qitem('Cabin door - 2 leaf, plain glass', 4, 7, 2)], 5000, 2500, { doorType: '6 Leaf, toughened glass' });
  var q203prev = U.clone(q203); delete q203prev.revisions; q203prev.items[0].discount = 0; q203prev.rev = 0; q203prev.status = 'Sent';
  q203.revisions = [{ rev: 0, at: ago(11), by: 'u_sales', total: Quote.totals(q203prev).grand, snapshot: q203prev }];
  q203.date = dstr(7);
  var q204 = quote(204, 0, 'LD-113', 'Draft', 3, [qitem('French door - 2 leaf, frosted glass, Ivory', 6, 8, 2)], 3000, 1000, { doorType: '2 Leaf, frosted glass' });
  var quotations = [q201, q202, q203, q204];

  /* ---------- Process tracking helpers ---------- */
  var maps = mappings.slice();
  function track(upTo, startAgo, opts) {
    opts = opts || {};
    var upIdx = upTo ? maps.map(function (m) { return m.processId; }).indexOf(upTo) : -1;
    return maps.map(function (m, i) {
      var t = { processId: m.processId, status: 'Pending', startedAt: null, completedAt: null, completedBy: null, vendor: '', note: '' };
      var at = ago(startAgo - i * 0.5);
      if (i <= upIdx) {
        var isAuto = processes[i].auto;
        t.status = 'Completed'; t.completedAt = at; t.startedAt = isAuto ? at : ago(startAgo - i * 0.5 + 0.2);
        t.completedBy = BY[m.processId] || 'u_sales';
        if (m.processId === 'pcout' || m.processId === 'pcin') t.vendor = VENDOR;
      } else if (i === upIdx + 1 && opts.startedNext) {
        t.status = 'Started'; t.startedAt = ago(0.15);
      }
      return t;
    });
  }
  function history(o) {
    var h = [{ at: o.createdAt, by: 'u_sales', text: 'Sales Order ' + o.id + ' created' }];
    o.tracking.forEach(function (t) {
      if (t.status === 'Completed') h.push({ at: t.completedAt, by: t.completedBy, text: PN[t.processId] + ' completed' + (t.vendor && t.processId === 'pcout' ? ' (vendor: ' + t.vendor + ')' : '') });
      else if (t.status === 'Started') h.push({ at: t.startedAt, by: BY[t.processId] || null, text: PN[t.processId] + ' started' });
    });
    return h.sort(function (a, b) { return a.at < b.at ? -1 : 1; });
  }

  /* ---------- Sales orders ---------- */
  function sitem(w, h, qty, colour, glass, shutter, o) {
    o = o || {};
    var amt = Quote.itemAmount({ w: w, h: h, qty: qty, rate: RATE }) - (o.disc || 0);
    return { w: w, h: h, unit: 'ft', qty: qty, colour: colour, glass: glass, shutter: shutter, venti: !!o.venti, mosq: !!o.mosq, mortise: !!o.mortise, bottom: o.bottom || 'GI', vb1: !!o.vb1, vb2: !!o.vb2, mesh: !!o.mesh, amount: U.round2(amt) };
  }
  function so(n, leadId, quoteId, name, mobile, email, addr, builder, daysAgo, items, other, gstBill, advance, mode, notes, trackSpec, woId) {
    var o = {
      id: 'SO-' + n, leadId: leadId, quotationId: quoteId, customerName: name, mobile: mobile, email: email, address: addr, builder: builder,
      gstNo: gstBill ? 'GST Bill' : '', productId: 'prod_fd', orderDate: dstr(daysAgo), deliveryDate: fut(trackSpec.dueIn),
      items: items, otherCharges: other, gstBill: gstBill, gstPct: gstBill ? 18 : 0, gstAmount: 0, advance: advance, paymentMode: mode,
      transport: 'Extra', loadingCharges: 'Extra', notes: notes, createdAt: ago(daysAgo), createdBy: 'u_sales', workOrderId: woId || null
    };
    var base = items.reduce(function (s, i) { return s + i.amount; }, 0) + other;
    o.gstAmount = gstBill ? U.round2(base * 0.18) : 0;
    o.tracking = track(trackSpec.upTo, daysAgo, trackSpec);
    o.history = history(o);
    return o;
  }
  var salesOrders = [
    so(301, 'LD-101', 'QT-201', 'Prasad Shete', '9822000141', 'prasad.shete@example.com', 'Medha, Satara', '', 14,
      [sitem(5.5, 8.5, 1, 'Ivory', 'Plain', '2 Leaf'), sitem(4.5, 4, 2, 'Ivory', 'Plain', '2 Leaf')], 5000, true, 30000, 'Net Banking',
      'Outside open. Half Cadbury panel (4 feet). Outside Al-drop.', { upTo: 'wo', dueIn: 12 }, 'WO-401'),
    so(302, 'LD-102', null, 'Kavita Jadhav', '9822000142', 'kavita.jadhav@example.com', 'Shivaji Nagar, Karad', '', 13,
      [sitem(8, 7, 1, 'Ivory', 'Toughened', '4 Leaf', { venti: true, mortise: true })], 4000, false, 20000, 'Cash',
      'Inside opening. Customer will arrange sealant.', { upTo: 'punch', dueIn: 10 }, 'WO-402'),
    so(303, 'LD-103', null, 'Rajesh Patil', '9822000143', 'rajesh.patil@example.com', 'Bhuinj Road, Wai', 'Patil Constructions', 12,
      [sitem(10, 8, 1, 'Pencil Grey', 'Toughened', '4 Leaf', { mortise: true, bottom: 'SS 304' })], 5500, true, 40000, 'G Pay',
      'Pencil grey satin shade. SS 304 bottom section.', { upTo: 'pcout', dueIn: 6 }, 'WO-403'),
    so(304, 'LD-104', null, 'Anil Deshmukh', '9822000144', '', 'Station Road, Koregaon', 'Deshmukh Showrooms', 11,
      [sitem(13, 12, 1, 'Ivory', 'Plain', '6 Leaf', { venti: true, mosq: true, mortise: true, vb1: true, disc: 5000 })], 6500, true, 50000, 'Net Banking',
      '6 leaf (2 fix, 4 openable and top fix). Delivery by tempo, installation on site.', { upTo: 'ready', dueIn: 2 }, 'WO-404'),
    so(305, 'LD-105', null, 'Sneha Kulkarni', '9822000145', 'sneha.kulkarni@example.com', 'Sadashiv Peth, Satara', '', 5,
      [sitem(6, 8, 2, 'Ivory', 'Frosted', '2 Leaf', { mortise: true })], 3500, false, 25000, 'Cash',
      'Frosted glass in both doors.', { upTo: 'so', dueIn: 20 }, null),
    so(306, 'LD-106', null, 'Mahesh Bhosale', '9822000146', '', 'Market Yard, Phaltan', '', 8,
      [sitem(9, 7, 1, 'Crompton Brown', 'Plain', '4 Leaf')], 3000, true, 15000, 'Cash',
      'Design approved by customer. Work Order to be created.', { upTo: 'design', dueIn: 15 }, null),
    so(307, 'LD-107', null, 'Prakash Mane', '9822000147', 'prakash.mane@example.com', 'Powai Naka, Satara', '', 40,
      [sitem(7, 7, 1, 'Ivory', 'Plain', '2 Leaf', { mortise: true })], 3000, false, 30000, 'Net Banking',
      'Installed and handed over.', { upTo: 'install', dueIn: -10 }, 'WO-405')
  ];

  /* ---------- Work orders (layout follows the supplied Work Item Format) ---------- */
  function wrows(o) {
    var rows = [], k = 0;
    var ord = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
    o.items.forEach(function (it) {
      for (var q = 0; q < it.qty; q++) {
        var w = Math.round(it.w * 304.8) - 3, h = Math.round(it.h * 304.8) - 3 - (q % 2);
        ['Left', 'Right'].forEach(function (side) {
          rows.push({ name: o.customerName.split(' ')[0] + ' - ' + (ord[Math.floor(k / 2)] || (Math.floor(k / 2) + 1) + 'th') + ' ' + side, w: Math.round(w / 2), h: h, doorUnit: '3D', ml: it.mortise, aldrop: it.bottom === 'SS 304' ? 'SS' : '', bottom: it.bottom === 'SS 304' ? 'SS 304' : 'G.I', venti: it.venti, net: it.mosq, lockRail: false, vb: it.vb1 ? '1' : (it.vb2 ? '2' : ''), shade: it.colour, cadPanel: '', glass: it.glass, mesh: it.mesh });
          k++;
        });
      }
    });
    return rows;
  }
  function wo(n, o, daysAgo, dueIn, extra) {
    var rec = o.tracking.filter(function (t) { return t.processId === 'wo'; })[0];
    var done = rec && rec.status === 'Completed';
    var w = {
      id: 'WO-' + n, soId: o.id, shortName: o.customerName.split(' ')[0], project: o.address.split(',')[0], qty: o.items.reduce(function (s, i) { return s + i.qty; }, 0),
      dueDate: fut(dueIn), deliveryDate: o.deliveryDate, pcOutDate: '', pcInDate: '', materialReadyDate: '',
      rows: wrows(o),
      checklist: { surfaceFinish: 'Powder coated', towerBolt: 'Top side only', lockOperation: 'With key', vClip: 'Yes', plasticCap: 'Yes', fastener: 'Concrete nail', sealant: 'Customer scope' },
      accessories: { ml: o.items.reduce(function (s, i) { return s + (i.mortise ? i.qty : 0); }, 0), towerBolt12: 0, towerBolt24: 2, handle: o.items.reduce(function (s, i) { return s + i.qty * 2; }, 0), hinge12: 0, hinge16: 0, doorMagnet: 0, doorCloser: 0, europaLock: 0, europaML: 0 },
      panelSize: '', remarks: o.notes, glassFittedBy: '', hardwareFittedBy: '', inspectedBy: '',
      status: done ? 'Completed' : 'Issued', createdAt: ago(daysAgo), createdBy: 'u_sales', completedAt: done ? rec.completedAt : null
    };
    if (extra) Object.keys(extra).forEach(function (k) { w[k] = extra[k]; });
    return w;
  }
  var byId = {}; salesOrders.forEach(function (o) { byId[o.id] = o; });
  var workOrders = [
    wo(401, byId['SO-301'], 11.6, 10, { remarks: 'Only top side tower bolt.' }),
    wo(402, byId['SO-302'], 11, 8),
    wo(403, byId['SO-303'], 10, 5, { pcOutDate: dstr(4), pcInDate: fut(2) }),
    wo(404, byId['SO-304'], 9, 1, { pcOutDate: dstr(5), pcInDate: dstr(3), materialReadyDate: dstr(1) }),
    wo(405, byId['SO-307'], 38, -12)
  ];

  return {
    version: 1,
    counters: { lead: 114, quote: 204, so: 307, wo: 405, mapping: 100, user: 100, role: 100, product: 100, process: 100 },
    settings: {
      company: {
        name: 'SHALGAR FABRICATION', subtitle: 'Workshop Management System',
        tagline: 'Manufacturer of: Galvanized steel French doors and windows, fabricated steel products.',
        address: 'Factory: Plot No. 21, Demo Industrial Estate, Satara - 415004, Maharashtra',
        mobile: '98900 12345 / 98900 54321', phone: '02162 000000', email: 'info@SHALGARfabrication.example',
        gstin: '27ABCDE1234F1Z5 (demo)', fy: '26-27',
        bank: { name: 'Demo Bank of India', acNo: '0000 1234 5678 (demo)', branch: 'Satara Main', ifsc: 'DEMO0001234' }
      }
    },
    roles: roles, users: users, products: products, processes: processes, mappings: mappings,
    leads: leads, quotations: quotations, salesOrders: salesOrders, workOrders: workOrders
  };
}

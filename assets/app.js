/**
 * SATARA Fabrication - French Door ERP Prototype
 * Application Logic, Data Models, Migrations, Calculation Services & Role-Based Workflow
 */

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const STORE = 'xyzFabDemo';

// Workflow Sequence Definition for Forward-Process Production Permissions
const WORKFLOW_SEQUENCE = [
  { id: 1, name: 'Design Completed', stage: 'Design', team: 'Design Team' },
  { id: 2, name: 'Work Order Completed', stage: 'Work Order', team: 'Design Team' },
  { id: 3, name: 'Punching Completed', stage: 'Punching', team: 'Punching Team' },
  { id: 4, name: 'Bending Completed', stage: 'Bending', team: 'Bending Team' },
  { id: 5, name: 'Fitting Completed', stage: 'Fitting', team: 'Fitting Team' },
  { id: 6, name: 'Full Welding Completed', stage: 'Full Welding', team: 'Full Welding Team' },
  { id: 7, name: 'Powder Coating Out', stage: 'Powder Coating Out', team: 'Powder Coating Team' },
  { id: 8, name: 'Powder Coating In', stage: 'Powder Coating In', team: 'Powder Coating Team' },
  { id: 9, name: 'Glass Fitting Completed', stage: 'Glass Fitting', team: 'Glass Fitting Team' },
  { id: 10, name: 'Quality Inspection Completed', stage: 'Quality Inspection', team: 'Management' },
  { id: 11, name: 'Ready for Dispatch', stage: 'Ready for Dispatch', team: 'Delivery Team' },
  { id: 12, name: 'Dispatched', stage: 'Dispatched', team: 'Delivery Team' },
  { id: 13, name: 'Installation Completed', stage: 'Installation', team: 'Installation Team' }
];

const seed = {
  version: 2,
  users: [
    { id: 1, first: 'Admin', last: 'Admin', username: 'admin', password: 'Admin', email: 'admin@satarafabrication.in', role: 'Management', active: true },
    { id: 2, first: 'Pankaj', last: 'Jadhav', username: 'pankaj', password: '1234', email: 'pankaj@satarafabrication.in', role: 'Punching Team', active: true },
    { id: 3, first: 'Rohit', last: 'Patil', username: 'rohit', password: '1234', email: 'rohit@satarafabrication.in', role: 'Bending Team', active: true },
    { id: 4, first: 'Sneha', last: 'Shinde', username: 'sneha', password: '1234', email: 'sneha@satarafabrication.in', role: 'Sales Team', active: true }
  ],
  roles: [
    { id: 1, name: 'Management', active: true, ops: ['dashboard', 'manage', 'leads', 'quotations', 'orders', 'workshop'] },
    { id: 2, name: 'Field Worker', active: true, ops: ['dashboard', 'leads'] },
    { id: 3, name: 'Sales Team', active: true, ops: ['dashboard', 'leads', 'quotations', 'orders'] },
    { id: 4, name: 'Design Team', active: true, ops: ['dashboard', 'workshop'] },
    { id: 5, name: 'Punching Team', active: true, ops: ['dashboard', 'workshop'] },
    { id: 6, name: 'Bending Team', active: true, ops: ['dashboard', 'workshop'] },
    { id: 7, name: 'Fitting Team', active: true, ops: ['dashboard', 'workshop'] },
    { id: 8, name: 'Full Welding Team', active: true, ops: ['dashboard', 'workshop'] },
    { id: 9, name: 'Powder Coating Team', active: true, ops: ['dashboard', 'workshop'] },
    { id: 10, name: 'Glass Fitting Team', active: true, ops: ['dashboard', 'workshop'] },
    { id: 11, name: 'Delivery Team', active: true, ops: ['dashboard', 'workshop'] },
    { id: 12, name: 'Installation Team', active: true, ops: ['dashboard', 'workshop'] }
  ],
  products: [
    { id: 1, name: 'French Door', description: 'Custom fabricated French door system with MS/CRCA frame and toughened glass' }
  ],
  processes: WORKFLOW_SEQUENCE.map(w => ({ id: w.id, name: w.name, seq: w.id, stage: w.stage, team: w.team, active: true })),
  mappings: WORKFLOW_SEQUENCE.map(w => ({ productId: 1, processId: w.id })),
  
  // Rate Sheet Module (Section 5)
  rateSheet: [
    { id: 1, code: 'SS_BOTTOM', name: 'SS Bottom', unit: 'Running Feet', amount: 250, description: 'Stainless steel bottom profile per running foot of door width only', active: true, effectiveDate: '2026-01-01', history: [] },
    { id: 2, code: 'SEALANT', name: 'Sealant Tube', unit: 'Per Tube', amount: 350, description: 'Silicone weather sealant tube (covers 21 running feet of perimeter)', active: true, effectiveDate: '2026-01-01', history: [] },
    { id: 3, code: 'FITTING', name: 'Fitting Charges', unit: 'Per Door', amount: 500, description: 'Standard site fitting & fixing charge per door', active: true, effectiveDate: '2026-01-01', history: [] },
    { id: 4, code: 'ADD_FITTING', name: 'Additional Fitting Component', unit: 'Per Door', amount: 100, description: 'Heavy-duty anchor and shim fastener hardware pack', active: true, effectiveDate: '2026-01-01', history: [] },
    { id: 5, code: 'BASE_FAB', name: 'French Door Fabrication Base Rate', unit: 'Sq. Ft.', amount: 1800, description: 'Base fabrication rate per square foot including frame, glass and standard coating', active: true, effectiveDate: '2026-01-01', history: [] }
  ],

  // Accessories Master Module (Section 7)
  accessories: [
    { id: 1, name: 'Euro Profile Lock Cylinder & Handle', description: 'Multi-point lock mechanism with brass cylinder', defaultPrice: 4200, isStandard: true, isAddon: false, active: true },
    { id: 2, name: 'SS 304 Heavy Duty Hinges (Pair)', description: '3-axis adjustable stainless steel hinges', defaultPrice: 1800, isStandard: true, isAddon: false, active: true },
    { id: 3, name: 'Concealed Flush Tower Bolt (12 Inch)', description: 'Satin finish shoot bolt for passive door leaf', defaultPrice: 950, isStandard: true, isAddon: false, active: true },
    { id: 4, name: 'Architectural D-Handle (600mm)', description: 'Brushed matte black architectural pull handle', defaultPrice: 2800, isStandard: false, isAddon: true, active: true },
    { id: 5, name: 'Magnetic Floor Mounted Door Stopper', description: 'Heavy duty magnetic catch door stopper', defaultPrice: 650, isStandard: false, isAddon: true, active: true },
    { id: 6, name: 'Heavy Duty Concealed Door Closer', description: 'Overhead concealed hydraulic closer with hold-open', defaultPrice: 5200, isStandard: false, isAddon: true, active: true },
    { id: 7, name: 'Perimeter EPDM Weather Sealing Gasket', description: 'High endurance multi-lip thermal gasket', defaultPrice: 1200, isStandard: true, isAddon: false, active: true },
    { id: 8, name: 'Safety Drop Seal / Acoustic Bottom Seal', description: 'Automatic drop-down acoustic bottom seal', defaultPrice: 2400, isStandard: false, isAddon: true, active: true }
  ],

  // Technical Specifications Master (Section 8.1)
  techSpecs: [
    { id: 1, name: 'Frame & Shutter Material', defaultValue: 'High-grade Mild Steel / CRCA with Powder Coating', isStandard: true, displayOrder: 1, active: true },
    { id: 2, name: 'Glass Specification', defaultValue: '8mm Toughened Clear Glass / Double Glazed DGU', isStandard: true, displayOrder: 2, active: true },
    { id: 3, name: 'Surface Finish', defaultValue: 'AkzoNobel Pure Polyester Powder Coating (70-80 Microns)', isStandard: true, displayOrder: 3, active: true },
    { id: 4, name: 'Hardware Grade', defaultValue: 'SS 304 Grade Heavy-Duty Architectural Hardware', isStandard: true, displayOrder: 4, active: true },
    { id: 5, name: 'Weather Sealing', defaultValue: 'Co-extruded EPDM Gaskets on Frame and Shutter', isStandard: true, displayOrder: 5, active: true },
    { id: 6, name: 'Warranty', defaultValue: '5 Years Structural Warranty & 2 Years Hardware Warranty', isStandard: true, displayOrder: 6, active: true }
  ],

  // Leads Module (Section 2, 3, 4)
  leads: [
    {
      id: 1001,
      name: 'Aarav Kulkarni',
      mobile: '9876543210',
      email: 'aarav.kulkarni@example.com',
      product: 'French Door',
      status: 'Measurement Taken',
      date: '2026-11-28',
      referenceName: 'Ar. Rajesh Verma',
      referenceFeeApplicable: true,
      address: 'Flat 402, Royal Palms, S.B. Road, Pune 411016',
      googleMapsUrl: 'https://maps.google.com/?q=18.5204,73.8567',
      deleted: false,
      measurements: [
        {
          id: 'M-1001-1',
          type: 'Tentative Measurement',
          date: '2026-11-28 14:30',
          submittedBy: { id: 2, name: 'Pankaj Jadhav', role: 'Punching Team' },
          rows: [
            { rowId: 1, label: 'Main French Door Opening (Tentative)', width: 1828.8, height: 2133.6, unit: 'MM', widthInFt: 6.0, heightInFt: 7.0, qty: 1, notes: 'Rough masonry opening' }
          ],
          siteNotes: 'Rough opening ready. Plaster finished on sides.',
          sheetAttachments: [],
          photoAttachments: [
            { id: 'att-101', name: 'Site_Elevation_Rough.jpg', type: 'image/jpeg', size: '142 KB', date: '2026-11-28 14:30', thumbUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="90" viewBox="0 0 120 90"><rect width="120" height="90" fill="%232563eb"/><text x="60" y="50" fill="%23fff" font-size="12" font-family="sans-serif" text-anchor="middle">Elevation</text></svg>' }
          ]
        },
        {
          id: 'M-1001-2',
          type: 'Final Measurement',
          date: '2026-11-29 11:15',
          submittedBy: { id: 1, name: 'Admin Admin', role: 'Management' },
          rows: [
            { rowId: 1, label: 'Main French Door Opening (Finished)', width: 1830, height: 2135, unit: 'MM', widthInFt: 6.004, heightInFt: 7.005, qty: 2, notes: 'True level verified after finished floor' }
          ],
          siteNotes: 'Finished flooring and jambs ready. Perfect right angles.',
          sheetAttachments: [
            { id: 'sheet-101', name: 'Measurement_Sheet_M1001.pdf', type: 'application/pdf', size: '320 KB', date: '2026-11-29 11:15' }
          ],
          photoAttachments: [
            { id: 'att-102', name: 'Final_Opening_Photo.jpg', type: 'image/jpeg', size: '185 KB', date: '2026-11-29 11:15', thumbUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="90" viewBox="0 0 120 90"><rect width="120" height="90" fill="%2315803d"/><text x="60" y="50" fill="%23fff" font-size="12" font-family="sans-serif" text-anchor="middle">Final Opening</text></svg>' }
          ]
        }
      ],
      attachments: []
    },
    {
      id: 1002,
      name: 'Meera Deshmukh',
      mobile: '9822001122',
      email: 'meera.d@example.com',
      product: 'French Door',
      status: 'Tentative Measurement Taken',
      date: '2026-11-29',
      referenceName: 'Direct Walk-in',
      referenceFeeApplicable: false,
      address: 'Row House 12, Baner Pashan Link Road, Pune 411045',
      googleMapsUrl: 'https://maps.google.com/?q=18.5590,73.7868',
      deleted: false,
      measurements: [
        {
          id: 'M-1002-1',
          type: 'Tentative Measurement',
          date: '2026-11-29 16:45',
          submittedBy: { id: 4, name: 'Sneha Shinde', role: 'Sales Team' },
          rows: [
            { rowId: 1, label: 'Patio French Door Opening', width: 2438.4, height: 2133.6, unit: 'MM', widthInFt: 8.0, heightInFt: 7.0, qty: 1, notes: 'Tentative architectural drawing dimension' }
          ],
          siteNotes: 'Civil work in progress. Final measurement needed upon flooring.',
          sheetAttachments: [],
          photoAttachments: []
        }
      ],
      attachments: []
    },
    {
      id: 1003,
      name: 'Sonal Joshi',
      mobile: '9890112233',
      email: 'sonal.joshi@example.com',
      product: 'French Door',
      status: 'Lead Generated',
      date: '2026-11-30',
      referenceName: '',
      referenceFeeApplicable: false,
      address: 'Villa 5, NIBM Road, Kondhwa, Pune 411048',
      googleMapsUrl: '',
      deleted: false,
      measurements: [],
      attachments: []
    }
  ],

  // Quotations Module (Section 6, 8)
  quotations: [
    {
      id: 5001,
      quoteNo: 'Q-5001',
      rev: 0,
      leadId: 1001,
      leadName: 'Aarav Kulkarni',
      date: '2026-11-29',
      status: 'Order Created',
      measurementId: 'M-1001-2',
      isGst: true,
      referenceFeeApplicable: true,
      referenceName: 'Ar. Rajesh Verma',
      referenceFeeWarned: true,
      rates: {
        ssBottom: { standardRate: 250, revisedRate: 250, unit: 'Running Feet' },
        sealant: { standardRate: 350, revisedRate: 350, unit: 'Per Tube' },
        fitting: { standardRate: 500, revisedRate: 500, unit: 'Per Door' },
        addFitting: { standardRate: 100, revisedRate: 100, unit: 'Per Door' }
      },
      items: [
        {
          id: 1,
          description: 'Custom French Door (6.00 Ft × 7.01 Ft) - Toughened Glass & MS Powder Coated Frame',
          widthFt: 6.004,
          heightFt: 7.005,
          sqFt: 42.06,
          qty: 2,
          ratePerSqFt: 1800,
          amount: 151416
        }
      ],
      ssBottom: { runningFt: 12.01, rate: 250, standardRate: 250, amount: 3003 },
      sealant: { perimeterFt: 52.04, tubes: 3, rate: 350, standardRate: 350, amount: 1050 },
      fitting: { doors: 2, rate: 500, standardRate: 500, amount: 1000 },
      accessories: [
        { id: 4, name: 'Architectural D-Handle (600mm)', qty: 2, standardRate: 2800, rate: 2800, amount: 5600 }
      ],
      standardAccessories: [
        { id: 1, name: 'Euro Profile Lock Cylinder & Handle', included: true, charged: false, amount: 0 },
        { id: 2, name: 'SS 304 Heavy Duty Hinges (Pair)', included: true, charged: false, amount: 0 },
        { id: 3, name: 'Concealed Flush Tower Bolt (12 Inch)', included: true, charged: false, amount: 0 },
        { id: 7, name: 'Perimeter EPDM Weather Sealing Gasket', included: true, charged: false, amount: 0 }
      ],
      techSpecs: [
        { name: 'Frame & Shutter Material', value: 'High-grade Mild Steel / CRCA with Powder Coating' },
        { name: 'Glass Specification', value: '8mm Toughened Clear Glass / Double Glazed DGU' },
        { name: 'Surface Finish', value: 'AkzoNobel Pure Polyester Powder Coating (70-80 Microns)' },
        { name: 'Hardware Grade', value: 'SS 304 Grade Heavy-Duty Architectural Hardware' },
        { name: 'Weather Sealing', value: 'Co-extruded EPDM Gaskets on Frame and Shutter' },
        { name: 'Warranty', value: '5 Years Structural Warranty & 2 Years Hardware Warranty' }
      ],
      subtotal: 162069,
      discount: 5000,
      taxableAmount: 157069,
      gstAmount: 28272,
      grandTotal: 185341,
      salesOrderId: 'FD-26001',
      history: []
    }
  ],

  // Orders and Work Orders (Section 9, 10)
  orders: [
    {
      id: 'FD-26001',
      customer: 'Aarav Kulkarni',
      leadId: 1001,
      quotationId: 5001,
      quotationRev: 0,
      product: 'French Door',
      qty: 2,
      amount: 185341,
      amountHistory: [
        { amount: 185341, revisedAt: '2026-11-29 12:00', revisedBy: 'Admin Admin', reason: 'Initial Sales Order creation from Q-5001 (Rev 0)' }
      ],
      dueDate: '2026-12-24',
      status: 'In Production',
      workItem: true,
      workOrder: {
        createdDate: '2026-11-29',
        dueDate: '2026-12-24',
        powderCoatingSqFt: 84.1,
        cadPanel: 'CAD-FD-2026-04A (Slender Profile 2-Leaf)',
        holes: '8 × M6 Tapped Holes for Handle & Hinge Fasteners',
        lockRail: 'Fixed Lock Rail at 1000mm AFFL',
        checklistAddons: [
          { id: 4, name: 'Architectural D-Handle (600mm)', qty: 2, completed: false },
          { id: 5, name: 'Magnetic Floor Mounted Door Stopper', qty: 2, completed: false }
        ],
        attachments: [
          { id: 'wo-att-1', name: 'FrenchDoor_Fabrication_Drawing_Rev1.pdf', type: 'application/pdf', size: '1.2 MB', date: '2026-11-29' }
        ]
      },
      completed: ['Design Completed', 'Work Order Completed'],
      current: 'Punching',
      processHistory: [
        { process: 'Design Completed', completedBy: 'Admin Admin', userRole: 'Management', timestamp: '2026-11-29 14:00', notes: 'Design verified and approved' },
        { process: 'Work Order Completed', completedBy: 'Admin Admin', userRole: 'Management', timestamp: '2026-11-29 14:30', notes: 'Work order sheet issued to floor' }
      ]
    },
    {
      id: 'FD-26002',
      customer: 'Meera Deshmukh',
      leadId: 1002,
      quotationId: null,
      quotationRev: 0,
      product: 'French Door',
      qty: 1,
      amount: 98000,
      amountHistory: [
        { amount: 98000, revisedAt: '2026-11-29 15:00', revisedBy: 'Admin Admin', reason: 'Direct Sales Order' }
      ],
      dueDate: '2026-12-20',
      status: 'In Production',
      workItem: true,
      workOrder: {
        createdDate: '2026-11-29',
        dueDate: '2026-12-20',
        powderCoatingSqFt: 56.0,
        cadPanel: 'CAD-FD-2026-08B (Patio French Door)',
        holes: '6 × M6 Holes',
        lockRail: 'Fixed Lock Rail at 1000mm AFFL',
        checklistAddons: [
          { id: 6, name: 'Heavy Duty Concealed Door Closer', qty: 1, completed: false }
        ],
        attachments: []
      },
      completed: ['Design Completed', 'Work Order Completed', 'Punching Completed'],
      current: 'Bending',
      processHistory: [
        { process: 'Design Completed', completedBy: 'Admin Admin', userRole: 'Management', timestamp: '2026-11-29 15:30', notes: 'Standard CAD selected' },
        { process: 'Work Order Completed', completedBy: 'Admin Admin', userRole: 'Management', timestamp: '2026-11-29 15:45', notes: 'Work order released' },
        { process: 'Punching Completed', completedBy: 'Pankaj Jadhav', userRole: 'Punching Team', timestamp: '2026-11-30 10:15', notes: 'Punching and slotting completed accurately' }
      ]
    },
    {
      id: 'FD-26003',
      customer: 'Sonal Joshi',
      leadId: 1003,
      quotationId: null,
      quotationRev: 0,
      product: 'French Door',
      qty: 1,
      amount: 110000,
      amountHistory: [
        { amount: 110000, revisedAt: '2026-11-30 09:00', revisedBy: 'Sneha Shinde', reason: 'Sales Order booked' }
      ],
      dueDate: '2026-12-28',
      status: 'Work Order Pending',
      workItem: false,
      workOrder: null,
      completed: ['Design Completed'],
      current: 'Work Order',
      processHistory: [
        { process: 'Design Completed', completedBy: 'Sneha Shinde', userRole: 'Sales Team', timestamp: '2026-11-30 09:30', notes: 'Preliminary drawings logged' }
      ]
    }
  ]
};

// Database Migration & Initialization
function migrateDb(d) {
  if (!d) return seed;
  if (!d.version || d.version < 2) {
    // Merge new master tables and schema upgrades
    d.version = 2;
    if (!d.rateSheet) d.rateSheet = seed.rateSheet;
    if (!d.accessories) d.accessories = seed.accessories;
    if (!d.techSpecs) d.techSpecs = seed.techSpecs;
    
    // Ensure all leads have required fields
    d.leads = (d.leads || []).map(l => ({
      id: l.id || Date.now(),
      name: l.name || '',
      mobile: l.mobile || '',
      email: l.email || '',
      product: l.product || 'French Door',
      status: l.status || 'Lead Generated',
      date: l.date || new Date().toISOString().slice(0, 10),
      referenceName: l.referenceName || '',
      referenceFeeApplicable: !!l.referenceFeeApplicable,
      address: l.address || '',
      googleMapsUrl: l.googleMapsUrl || '',
      deleted: !!l.deleted,
      measurements: l.measurements || (l.measurement ? [{
        id: `M-${l.id}-1`,
        type: 'Tentative Measurement',
        date: l.date || new Date().toISOString().slice(0, 10),
        submittedBy: { id: 1, name: 'Admin Admin', role: 'Management' },
        rows: [{ rowId: 1, label: 'Main Opening', width: +l.measurement.width || 1800, height: +l.measurement.height || 2100, unit: 'MM', widthInFt: (+l.measurement.width || 1800)/304.8, heightInFt: (+l.measurement.height || 2100)/304.8, qty: 1, notes: l.measurement.notes || '' }],
        siteNotes: l.measurement.site || '',
        sheetAttachments: [],
        photoAttachments: []
      }] : []),
      attachments: l.attachments || []
    }));

    // Ensure all quotations have structured calculations and revisions
    d.quotations = (d.quotations || []).map((q, idx) => ({
      id: q.id || 5000 + idx + 1,
      quoteNo: q.quoteNo || `Q-${q.id || 5000 + idx + 1}`,
      rev: q.rev ?? 0,
      leadId: q.leadId || d.leads[0]?.id || 1001,
      leadName: q.leadName || q.lead || d.leads[0]?.name || 'Customer',
      date: q.date || new Date().toISOString().slice(0, 10),
      status: q.status || 'Sent',
      measurementId: q.measurementId || (d.leads.find(l => l.id === (q.leadId || 1001))?.measurements[0]?.id || null),
      isGst: q.isGst ?? true,
      referenceFeeApplicable: q.referenceFeeApplicable ?? false,
      referenceName: q.referenceName || '',
      referenceFeeWarned: q.referenceFeeWarned ?? false,
      rates: q.rates || {
        ssBottom: { standardRate: 250, revisedRate: 250, unit: 'Running Feet' },
        sealant: { standardRate: 350, revisedRate: 350, unit: 'Per Tube' },
        fitting: { standardRate: 500, revisedRate: 500, unit: 'Per Door' },
        addFitting: { standardRate: 100, revisedRate: 100, unit: 'Per Door' }
      },
      items: q.items || [{
        id: 1,
        description: 'Standard French Door Fabrication',
        widthFt: 6.0,
        heightFt: 7.0,
        sqFt: 42.0,
        qty: 1,
        ratePerSqFt: 1800,
        amount: q.amount || 75600
      }],
      ssBottom: q.ssBottom || { runningFt: 6.0, rate: 250, standardRate: 250, amount: 1500 },
      sealant: q.sealant || { perimeterFt: 26.0, tubes: 2, rate: 350, standardRate: 350, amount: 700 },
      fitting: q.fitting || { doors: 1, rate: 500, standardRate: 500, amount: 500 },
      accessories: q.accessories || [],
      standardAccessories: q.standardAccessories || [],
      techSpecs: q.techSpecs || seed.techSpecs.map(t => ({ name: t.name, value: t.defaultValue })),
      subtotal: q.subtotal || q.amount || 78300,
      discount: q.discount || 0,
      taxableAmount: q.taxableAmount || q.amount || 78300,
      gstAmount: q.gstAmount || Math.round((q.amount || 78300) * 0.18),
      grandTotal: q.grandTotal || q.amount || 92394,
      salesOrderId: q.salesOrderId || null,
      history: q.history || []
    }));

    // Ensure all orders have sales order & work order fields
    d.orders = (d.orders || []).map(o => ({
      id: o.id,
      customer: o.customer,
      leadId: o.leadId || 1001,
      quotationId: o.quotationId || null,
      quotationRev: o.quotationRev ?? 0,
      product: o.product || 'French Door',
      qty: o.qty || 1,
      amount: o.amount || 100000,
      amountHistory: o.amountHistory || [{ amount: o.amount || 100000, revisedAt: '2026-11-28 10:00', revisedBy: 'Admin Admin', reason: 'Initial' }],
      dueDate: o.dueDate || '2026-12-25',
      status: o.status || 'In Production',
      workItem: !!o.workItem,
      workOrder: o.workOrder || (o.workItem ? {
        createdDate: '2026-11-28',
        dueDate: o.dueDate || '2026-12-25',
        powderCoatingSqFt: 50.0,
        cadPanel: 'CAD-FD-Standard',
        holes: 'Standard M6 Holes',
        lockRail: 'Fixed Lock Rail at 1000mm AFFL',
        checklistAddons: [],
        attachments: []
      } : null),
      completed: o.completed || ['Design Completed'],
      current: o.current || 'Work Order',
      processHistory: o.processHistory || (o.completed || []).map(p => ({
        process: p,
        completedBy: 'Admin Admin',
        userRole: 'Management',
        timestamp: '2026-11-28 12:00',
        notes: 'Legacy record'
      }))
    }));
    save(d);
  }
  return d;
}

function db() {
  let d = JSON.parse(localStorage.getItem(STORE) || 'null');
  if (!d) {
    d = seed;
    save(d);
  }
  return migrateDb(d);
}

function save(d) {
  localStorage.setItem(STORE, JSON.stringify(d));
}

function current() {
  return JSON.parse(sessionStorage.getItem('xyzUser') || 'null');
}

function role() {
  let u = current();
  return u ? db().roles.find(r => r.name === u.role) : null;
}

function allowed(key) {
  let r = role();
  return r && r.ops.includes(key);
}

function isManagement() {
  let u = current();
  return u && (u.role === 'Management' || u.username === 'admin');
}

function page() {
  return document.body.dataset.page || 'dashboard';
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function go(p) {
  location.href = p + '.html';
}

function logout() {
  sessionStorage.removeItem('xyzUser');
  location.href = 'index.html';
}

function INR(num) {
  return '₹' + Number(Math.round(num || 0)).toLocaleString('en-IN');
}

// Unit conversion helper
function toFeet(val, unit) {
  val = parseFloat(val) || 0;
  unit = (unit || 'MM').toUpperCase();
  if (unit === 'MM') return val / 304.8;
  if (unit === 'INCHES' || unit === 'INCH' || unit === 'IN') return val / 12;
  return val; // Feet
}

// Client-side image compression
function compressImage(file, maxDim = 1200, quality = 0.75) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      // Non-image document: read as base64
      let reader = new FileReader();
      reader.onload = e => resolve({
        id: 'att-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
        name: file.name,
        type: file.type,
        size: (file.size / 1024).toFixed(1) + ' KB',
        date: new Date().toISOString().slice(0, 16).replace('T', ' '),
        dataUrl: e.target.result,
        thumbUrl: ''
      });
      reader.onerror = reject;
      reader.readAsDataURL(file);
      return;
    }

    let reader = new FileReader();
    reader.onload = e => {
      let img = new Image();
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        let canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        let ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        let dataUrl = canvas.toDataURL('image/jpeg', quality);

        // Generate small thumbnail for fast preview
        let thumbCanvas = document.createElement('canvas');
        thumbCanvas.width = 120;
        thumbCanvas.height = 90;
        let tctx = thumbCanvas.getContext('2d');
        tctx.drawImage(img, 0, 0, 120, 90);
        let thumbUrl = thumbCanvas.toDataURL('image/jpeg', 0.6);

        resolve({
          id: 'att-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
          name: file.name,
          type: 'image/jpeg',
          size: (dataUrl.length * 0.75 / 1024).toFixed(1) + ' KB',
          date: new Date().toISOString().slice(0, 16).replace('T', ' '),
          dataUrl: dataUrl,
          thumbUrl: thumbUrl
        });
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Reusable Quotation Calculation Service (Section 1.12, 6)
const QuotationService = {
  getStandardRates(d = db()) {
    let rates = {};
    (d.rateSheet || []).forEach(r => {
      if (r.active) rates[r.code] = r.amount;
    });
    return {
      ssBottom: rates['SS_BOTTOM'] || 250,
      sealant: rates['SEALANT'] || 350,
      fitting: rates['FITTING'] || 500,
      addFitting: rates['ADD_FITTING'] || 100,
      baseFab: rates['BASE_FAB'] || 1800
    };
  },

  calculate(params) {
    let {
      items = [],
      ssBottomRate = 250,
      sealantRate = 350,
      fittingRate = 500,
      accessories = [],
      discount = 0,
      isGst = true
    } = params;

    // 1. Calculate door fabrication items
    let processedItems = items.map((it, idx) => {
      let wFt = it.widthFt || toFeet(it.width, it.unit);
      let hFt = it.heightFt || toFeet(it.height, it.unit);
      let sqFt = wFt * hFt;
      let qty = parseInt(it.qty) || 1;
      let ratePerSqFt = parseFloat(it.ratePerSqFt) || 1800;
      let amount = Math.round(sqFt * qty * ratePerSqFt);
      return {
        id: it.id || idx + 1,
        description: it.description || `French Door (${wFt.toFixed(2)} Ft × ${hFt.toFixed(2)} Ft)`,
        widthFt: parseFloat(wFt.toFixed(3)),
        heightFt: parseFloat(hFt.toFixed(3)),
        sqFt: parseFloat(sqFt.toFixed(2)),
        qty: qty,
        ratePerSqFt: ratePerSqFt,
        amount: amount
      };
    });

    let itemsTotal = processedItems.reduce((acc, it) => acc + it.amount, 0);
    let totalDoors = processedItems.reduce((acc, it) => acc + it.qty, 0);

    // 2. SS Bottom Calculation (Section 6.1)
    // Applies ONLY to width in running feet (Height is NEVER used!)
    let totalWidthFt = processedItems.reduce((acc, it) => acc + (it.widthFt * it.qty), 0);
    let ssBottomRunningFt = parseFloat(totalWidthFt.toFixed(2));
    let ssBottomAmount = Math.round(ssBottomRunningFt * (parseFloat(ssBottomRate) || 0));

    // 3. Fitting Charges (Section 6.2) - Per door rate, no distance
    let fittingDoors = totalDoors;
    let fittingAmount = Math.round(fittingDoors * (parseFloat(fittingRate) || 0));

    // 4. Sealant Charges (Section 6.3)
    // Perimeter = 2 * (Width + Height) in Feet
    // One tube covers 21 running feet
    // Always round UP (Ceiling), never down!
    let totalPerimeterFt = processedItems.reduce((acc, it) => acc + (2 * (it.widthFt + it.heightFt) * it.qty), 0);
    totalPerimeterFt = parseFloat(totalPerimeterFt.toFixed(2));
    let requiredTubes = totalPerimeterFt > 0 ? Math.ceil(totalPerimeterFt / 21) : 0;
    let sealantAmount = Math.round(requiredTubes * (parseFloat(sealantRate) || 0));

    // 5. Accessories Calculation (Section 7.2)
    let processedAccessories = accessories.map(a => {
      let qty = parseInt(a.qty) || 1;
      let rate = parseFloat(a.rate ?? a.defaultPrice ?? a.standardRate) || 0;
      let standardRate = parseFloat(a.standardRate ?? a.defaultPrice ?? rate) || rate;
      let amount = Math.round(qty * rate);
      return {
        id: a.id,
        name: a.name,
        qty: qty,
        standardRate: standardRate,
        rate: rate,
        amount: amount
      };
    });
    let accessoriesTotal = processedAccessories.reduce((acc, a) => acc + a.amount, 0);

    // 6. Subtotal, Discount & Tax Calculation (Section 8.3)
    let subtotal = itemsTotal + ssBottomAmount + fittingAmount + sealantAmount + accessoriesTotal;
    discount = Math.max(0, parseFloat(discount) || 0);
    let taxableAmount = Math.max(0, subtotal - discount);
    let gstAmount = isGst ? Math.round(taxableAmount * 0.18) : 0;
    let grandTotal = taxableAmount + gstAmount;

    return {
      items: processedItems,
      itemsTotal,
      ssBottom: { runningFt: ssBottomRunningFt, rate: ssBottomRate, amount: ssBottomAmount },
      fitting: { doors: fittingDoors, rate: fittingRate, amount: fittingAmount },
      sealant: { perimeterFt: totalPerimeterFt, tubes: requiredTubes, rate: sealantRate, amount: sealantAmount },
      accessories: processedAccessories,
      accessoriesTotal,
      subtotal,
      discount,
      taxableAmount,
      isGst,
      gstAmount,
      grandTotal
    };
  }
};

window.toggleSidebar = function() {
  let isMobile = window.innerWidth <= 960;
  if (isMobile) {
    $('#sidebar').classList.toggle('open');
  } else {
    let s = $('#appShell');
    if (s) {
      s.classList.toggle('collapsed');
      localStorage.setItem('xyzSidebarCollapsed', s.classList.contains('collapsed') ? '1' : '0');
    }
  }
};

window.toggleNavGroup = function(id) {
  let g = $(`#navgroup-${id}`);
  if (g) {
    g.classList.toggle('collapsed');
    localStorage.setItem(`xyzNav_${id}_collapsed`, g.classList.contains('collapsed') ? '1' : '0');
  }
};

function shell(title, sub, body) {
  let u = current();
  let isCollapsed = localStorage.getItem('xyzSidebarCollapsed') === '1' && window.innerWidth > 960;
  let p = page();
  
  let isSalesActive = p === 'leads' || p === 'quotations' || p === 'orders' || p === 'workshop';
  let isManageActive = p === 'manage';

  let salesCollapsed = !isSalesActive && localStorage.getItem('xyzNav_sales_collapsed') === '1';
  let manageCollapsed = !isManageActive && localStorage.getItem('xyzNav_manage_collapsed') === '1';

  document.body.innerHTML = `
    <div class="shell ${isCollapsed ? 'collapsed' : ''}" id="appShell">
      <aside class="sidebar" id="sidebar">
        <div class="brand">
          <div>SATARA FABRICATION<small>FRENCH DOOR ERP</small></div>
          <button class="sidebar-close" onclick="toggleSidebar()" title="Collapse Menu">✕</button>
        </div>
        <nav class="nav">
          <div class="navgroup" id="navgroup-overview">
            <a href="dashboard.html" style="margin-top:6px">▦ &nbsp; Dashboard</a>
          </div>

          <!-- 1. SALES & ORDERS (FIRST) -->
          <div class="navgroup ${salesCollapsed ? 'collapsed' : ''}" id="navgroup-sales">
            <button type="button" class="navgroup-btn" onclick="toggleNavGroup('sales')" title="Click to collapse / expand">
              <span class="navlabel">SALES & ORDERS</span>
              <span class="navarrow">▾</span>
            </button>
            <div class="navgroup-items">
              <a href="leads.html">＋ &nbsp; Lead & Measurement</a>
              <a href="quotations.html">▤ &nbsp; Quotation Management</a>
              <a href="orders.html">▣ &nbsp; Order Management</a>
              <a href="workshop.html">☷ &nbsp; Workshop Buckets</a>
            </div>
          </div>

          <!-- 2. MANAGE (AFTER SALES & ORDERS) -->
          <div class="navgroup ${manageCollapsed ? 'collapsed' : ''}" id="navgroup-manage">
            <button type="button" class="navgroup-btn" onclick="toggleNavGroup('manage')" title="Click to collapse / expand">
              <span class="navlabel">MANAGE</span>
              <span class="navarrow">▾</span>
            </button>
            <div class="navgroup-items">
              <a href="manage.html#rates">₹ &nbsp; Rate Sheet Master</a>
              <a href="manage.html#accessories">✦ &nbsp; Accessories Master</a>
              <a href="manage.html#techspecs">📋 &nbsp; Tech Specs Master</a>
              <a href="manage.html#users">♙ &nbsp; Users</a>
              <a href="manage.html#roles">◈ &nbsp; Roles</a>
              <a href="manage.html#products">▣ &nbsp; Products</a>
              <a href="manage.html#processes">⚙ &nbsp; Process</a>
              <a href="manage.html#mapping">⇄ &nbsp; Product-Process Mapping</a>
            </div>
          </div>
        </nav>
      </aside>
      <div class="main">
        <header class="topbar">
          <div class="left">
            <button class="menutoggle" onclick="toggleSidebar()" title="Collapse / Expand Left Menu">
              <span>☰</span> <span style="font-size:12px;font-weight:700">Menu</span>
            </button>
            <strong style="font-size:15px">SATARA Fabrication ERP</strong>
          </div>
          <div class="right">
            <span class="userlabel muted">${esc(u.first + ' ' + u.last)} · <b>${esc(u.role)}</b></span>
            <button class="secondary small" onclick="logout()">Logout</button>
          </div>
        </header>
        <main class="content">
          <div class="pagehead">
            <div>
              <div class="eyebrow">${esc(sub || 'WORKSHOP ERP')}</div>
              <h1>${esc(title)}</h1>
            </div>
          </div>
          ${body}
        </main>
      </div>
    </div>
    <div class="modalback" id="modal">
      <div class="modal" id="modalcontent"></div>
    </div>
  `;

  $$('.nav a').forEach(a => {
    let href = a.getAttribute('href') || '';
    let key = href.startsWith('manage') ? 'manage' :
              href.startsWith('leads') ? 'leads' :
              href.startsWith('quotations') ? 'quotations' :
              href.startsWith('orders') ? 'orders' :
              href.startsWith('workshop') ? 'workshop' : 'dashboard';
    if (!allowed(key)) a.style.display = 'none';
    if (href.startsWith(page())) a.classList.add('active');
  });

  // Hide empty nav groups if all children are hidden for restricted roles
  ['sales', 'manage'].forEach(grpId => {
    let grp = $(`#navgroup-${grpId}`);
    if (grp) {
      let visibleLinks = [...grp.querySelectorAll('.navgroup-items a')].filter(el => el.style.display !== 'none');
      if (visibleLinks.length === 0) grp.style.display = 'none';
    }
  });
}

function modal(title, html, onSave, size = '', customFoot = null) {
  let m = $('#modalcontent');
  m.className = 'modal ' + size;
  m.innerHTML = `
    <h2><span>${title}</span> <button class="secondary small" onclick="closeModal()">✕</button></h2>
    <div class="modalbody">${html}</div>
    <div class="modalfoot">
      ${customFoot || `
        <button class="secondary" onclick="closeModal()">Cancel</button>
        <button id="saveModal">Save Changes</button>
      `}
    </div>
  `;
  $('#modal').classList.add('show');
  if ($('#saveModal') && onSave) {
    $('#saveModal').onclick = () => {
      if (onSave() !== false) closeModal();
    };
  }
}

function closeModal() {
  $('#modal').classList.remove('show');
}

function input(label, name, value = '', type = 'text', extra = '') {
  return `<div class="field"><label>${label}</label><input name="${name}" type="${type}" value="${esc(value)}" ${extra}></div>`;
}

function select(label, name, opts, val = '', extra = '') {
  return `<div class="field"><label>${label}</label><select name="${name}" ${extra}>${opts.map(x => {
    let text = typeof x === 'object' ? x.label : x;
    let v = typeof x === 'object' ? x.value : x;
    return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(text)}</option>`;
  }).join('')}</select></div>`;
}

function textarea(label, name, value = '', rows = 3, extra = '') {
  return `<div class="field"><label>${label}</label><textarea name="${name}" rows="${rows}" ${extra}>${esc(value)}</textarea></div>`;
}

function checkbox(label, name, checked = false, extra = '') {
  return `<div class="field inline"><label class="checkitem" style="cursor:pointer"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''} ${extra}> <b>${label}</b></label></div>`;
}

function val(n) {
  return $(`#modalcontent [name="${n}"]`)?.value?.trim() || '';
}

function isChecked(n) {
  return !!$(`#modalcontent [name="${n}"]`)?.checked;
}

function table(headers, rows) {
  return `<div class="tablewrap"><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows || `<tr><td colspan="${headers.length}" class="empty">No records found</td></tr>`}</tbody></table></div>`;
}

function badge(s) {
  let c = /completed|active|sent|dispatched|received|approved|final|order created/i.test(s) ? 'green' :
          /started|pending|out|progress|tentative|draft|revised/i.test(s) ? 'amber' :
          /inactive|cancel|deleted|deactivated|rejected/i.test(s) ? 'red' : 'blue';
  return `<span class="badge ${c}">${esc(s)}</span>`;
}

function stats() {
  let d = db();
  let activeLeads = d.leads.filter(l => !l.deleted);
  let pendingMeasures = activeLeads.filter(l => l.measurements.length === 0 || !l.measurements.some(m => m.type === 'Final Measurement'));
  return `
    <div class="grid">
      <div class="card">
        <div class="muted">Active Orders</div>
        <div class="stat">${d.orders.length}</div>
        <div class="muted">Across all stages</div>
      </div>
      <div class="card">
        <div class="muted">Open Leads</div>
        <div class="stat">${activeLeads.length}</div>
        <div class="muted">${pendingMeasures.length} pending measurement</div>
      </div>
      <div class="card">
        <div class="muted">Quotations</div>
        <div class="stat">${d.quotations.length}</div>
        <div class="muted">Live and revised</div>
      </div>
      <div class="card">
        <div class="muted">Rate Sheet Items</div>
        <div class="stat">${d.rateSheet.filter(r => r.active).length}</div>
        <div class="muted">Standard commercial rates</div>
      </div>
    </div>
  `;
}

function filterRows(el) {
  let q = el.value.toLowerCase();
  let rows = $$('tbody tr');
  rows.forEach(r => r.style.display = r.innerText.toLowerCase().includes(q) ? '' : 'none');
}

function denied() {
  document.body.innerHTML = `
    <div class="content" style="text-align:center;padding:80px 20px">
      <h2>Access Restricted</h2>
      <p class="muted">Your current role does not have authorization to view this module.</p>
      <button onclick="go('dashboard')">Back to Dashboard</button>
    </div>
  `;
}

// -------------------------------------------------------------
// DASHBOARD MODULE
// -------------------------------------------------------------
function dashboard() {
  if (!allowed('dashboard')) return denied();
  let d = db();
  let activeLeads = d.leads.filter(l => !l.deleted);
  let pendingMeasurements = activeLeads.filter(l => l.measurements.length === 0 || !l.measurements.some(m => m.type === 'Final Measurement'));

  shell('Dashboard', 'WORKSHOP OVERVIEW', `
    ${stats()}
    <div style="height:18px"></div>
    <div class="grid" style="grid-template-columns:2fr 1fr">
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <h3 style="margin:0">Active Production Orders</h3>
          <button class="secondary small" onclick="go('orders')">View All</button>
        </div>
        ${table(['Order ID', 'Customer', 'Product', 'Due Date', 'Current Stage'], d.orders.slice(0, 5).map(o => `
          <tr>
            <td><b>${o.id}</b></td>
            <td>${esc(o.customer)}</td>
            <td>${esc(o.product)} (Qty ${o.qty})</td>
            <td>${esc(o.dueDate || '-')}</td>
            <td>${badge(o.current)}</td>
          </tr>
        `).join(''))}
      </div>
      <div class="card">
        <h3>Quick Operations</h3>
        <div class="toolbar" style="flex-direction:column;align-items:stretch">
          <button onclick="go('leads')">＋ Manage Leads & Measurements</button>
          <button class="secondary" onclick="go('quotations')">▤ Quotation Management</button>
          <button class="secondary" onclick="go('orders')">▣ Sales & Work Orders</button>
          <button class="secondary" onclick="go('workshop')">☷ Workshop Bucket Queue</button>
        </div>
        <div class="notice info" style="margin-top:16px;font-size:12px">
          <b>Pending Measurements:</b> ${pendingMeasurements.length} lead(s) require measurement activity.
        </div>
      </div>
    </div>
  `);
}

// -------------------------------------------------------------
// LEADS & MEASUREMENTS MODULE (Section 2, 3, 4)
// -------------------------------------------------------------
function leads(tab = 'all') {
  if (!allowed('leads')) return denied();
  let d = db();
  let allLeads = d.leads.filter(x => !x.deleted);
  let pendingMeasurements = allLeads.filter(x => x.measurements.length === 0 || !x.measurements.some(m => m.type === 'Final Measurement'));
  let deletedLeads = d.leads.filter(x => x.deleted);

  let displayedLeads = tab === 'pending' ? pendingMeasurements : tab === 'deleted' ? deletedLeads : allLeads;

  let body = `
    <div class="navtabs">
      <button class="tabbtn ${tab === 'all' ? 'active' : ''}" onclick="leads('all')">All Active Leads (${allLeads.length})</button>
      <button class="tabbtn ${tab === 'pending' ? 'active' : ''}" onclick="leads('pending')">Pending Measurements (${pendingMeasurements.length})</button>
      ${isManagement() ? `<button class="tabbtn ${tab === 'deleted' ? 'active' : ''}" onclick="leads('deleted')">Deactivated Leads (${deletedLeads.length})</button>` : ''}
    </div>

    <div class="toolbar">
      ${tab !== 'deleted' ? `<button onclick="leadForm()">＋ Create New Lead</button>` : ''}
      <input class="search" placeholder="Search customer, mobile, site address..." oninput="filterRows(this)">
    </div>

    ${tab === 'pending' ? `<div class="notice info">Displaying leads where measurement is pending or only tentative measurements have been recorded.</div>` : ''}

    ${table(
      ['Lead ID', 'Customer & Contact', 'Product', 'Reference Details', 'Site Address & Map', 'Measurement Status', 'Actions'],
      displayedLeads.map(x => {
        let latestM = x.measurements[x.measurements.length - 1];
        let hasFinal = x.measurements.some(m => m.type === 'Final Measurement');
        let mBadge = hasFinal ? badge('Final Measurement') : x.measurements.length > 0 ? badge('Tentative Measurement') : badge('Pending Measurement');
        let refText = x.referenceName ? `<b>${esc(x.referenceName)}</b>` : '<span class="muted">None</span>';
        if (x.referenceFeeApplicable) refText += ` <span class="badge amber" title="Reference Fees Applicable">Ref Fee Req</span>`;
        let mapLink = x.googleMapsUrl ? `<a href="${esc(x.googleMapsUrl)}" target="_blank" rel="noopener" style="color:var(--blue);font-weight:600">📍 Open Map</a>` : '';

        return `
          <tr>
            <td><b>#${x.id}</b></td>
            <td>
              <strong>${esc(x.name)}</strong><br>
              <small class="muted">${esc(x.mobile)}</small>
            </td>
            <td>${esc(x.product)}</td>
            <td>${refText}</td>
            <td>
              <div style="max-width:200px;font-size:12px;white-space:normal">${esc(x.address || 'Address not entered')}</div>
              ${mapLink ? `<div style="margin-top:4px">${mapLink}</div>` : ''}
            </td>
            <td>
              ${mBadge}
              <div style="font-size:11px;color:var(--muted);margin-top:2px">${x.measurements.length} submission(s)</div>
            </td>
            <td>
              <div class="actions">
                ${!x.deleted ? `
                  <button class="secondary small" onclick="leadForm(${x.id})">Edit Lead</button>
                  <button class="secondary small" onclick="measureForm(${x.id})">Take Measurement</button>
                  <button class="secondary small" onclick="viewMeasurementHistory(${x.id})">History (${x.measurements.length})</button>
                  ${isManagement() ? `<button class="danger small" onclick="deleteLead(${x.id})">Deactivate</button>` : ''}
                ` : `
                  <button class="secondary small" onclick="viewMeasurementHistory(${x.id})">View History</button>
                  ${isManagement() ? `<button class="secondary small" onclick="restoreLead(${x.id})">Restore</button>` : ''}
                `}
              </div>
            </td>
          </tr>
        `;
      }).join('')
    )}
  `;

  shell('Lead & Measurement Management', 'SALES & SITE PIPELINE', body);
}

function leadForm(id) {
  let d = db(), x = d.leads.find(a => a.id === id) || {};
  
  modal(id ? 'Edit Lead Details' : 'Create New Lead', `
    <div class="formgrid">
      ${input('Customer Full Name *', 'name', x.name)}
      ${input('Mobile Number *', 'mobile', x.mobile)}
      ${input('Email Address', 'email', x.email || '', 'email')}
      ${select('Product', 'product', d.products.map(p => p.name), x.product || 'French Door')}
    </div>
    <div style="margin-top:10px">
      ${textarea('Site Address', 'address', x.address || '', 2)}
      ${input('Google Maps Shareable Location URL', 'googleMapsUrl', x.googleMapsUrl || '', 'url', 'placeholder="https://maps.google.com/?q=..."')}
    </div>
    <div class="card" style="background:#fbfdff;margin-top:14px;border:1px solid #d8e0eb">
      <div class="eyebrow" style="margin-bottom:8px">Reference Details (Section 2.1)</div>
      <div class="formgrid">
        ${input('Reference Name / Architect / Designer', 'referenceName', x.referenceName || '', 'text', 'placeholder="e.g. Ar. Rajesh Verma"')}
        <div style="display:flex;align-items:center;padding-top:18px">
          ${checkbox('Reference Fees Applicable', 'referenceFeeApplicable', !!x.referenceFeeApplicable)}
        </div>
      </div>
      <small class="muted">If checked, an informative warning will be displayed to the quotation team during quotation preparation.</small>
    </div>
  `, () => {
    let name = val('name');
    let mobile = val('mobile');
    if (!name || !mobile) {
      alert('Please enter customer name and mobile number.');
      return false;
    }
    let mapUrl = val('googleMapsUrl');
    if (mapUrl && !/^https?:\/\//i.test(mapUrl)) {
      alert('Please enter a valid Google Maps URL starting with http:// or https://');
      return false;
    }

    let l = {
      id: id || Date.now(),
      name: name,
      mobile: mobile,
      email: val('email'),
      product: val('product'),
      address: val('address'),
      googleMapsUrl: mapUrl,
      referenceName: val('referenceName'),
      referenceFeeApplicable: isChecked('referenceFeeApplicable'),
      status: x.status || 'Lead Generated',
      date: x.date || new Date().toISOString().slice(0, 10),
      deleted: x.deleted || false,
      measurements: x.measurements || [],
      attachments: x.attachments || []
    };

    if (id) {
      d.leads = d.leads.map(a => a.id === id ? l : a);
    } else {
      d.leads.unshift(l);
    }
    save(d);
    leads();
  });
}

function deleteLead(id) {
  if (!isManagement()) {
    alert('Permission Denied: Only Management users are authorized to deactivate or delete leads.');
    return;
  }
  if (!confirm('Are you sure you want to deactivate this lead? Historical measurement records and quotations will be safely preserved.')) return;
  let d = db();
  let l = d.leads.find(x => x.id === id);
  if (l) {
    l.deleted = true;
    l.status = 'Deactivated';
    save(d);
    leads();
  }
}

function restoreLead(id) {
  let d = db();
  let l = d.leads.find(x => x.id === id);
  if (l) {
    l.deleted = false;
    l.status = l.measurements.length > 0 ? (l.measurements.some(m => m.type === 'Final Measurement') ? 'Measurement Taken' : 'Tentative Measurement Taken') : 'Lead Generated';
    save(d);
    leads('all');
  }
}

// -------------------------------------------------------------
// MEASUREMENT SUBMISSION & HISTORY MODULE (Section 3, 4)
// -------------------------------------------------------------
let tempMeasurementPhotos = [];
let tempMeasurementSheets = [];

function measureForm(id) {
  let d = db(), l = d.leads.find(a => a.id === id);
  let u = current();
  tempMeasurementPhotos = [];
  tempMeasurementSheets = [];

  let html = `
    <div class="notice info">
      <b>Customer:</b> ${esc(l.name)} (${esc(l.mobile)}) &nbsp;|&nbsp; <b>Site:</b> ${esc(l.address || 'N/A')}
    </div>
    
    <div class="formgrid">
      ${select('Measurement Type * (Section 3.1)', 'measureType', ['Tentative Measurement', 'Final Measurement'], 'Final Measurement')}
      <div class="field">
        <label>Measured By (Auto-Recorded User · Section 3.3)</label>
        <input type="text" value="${esc(u.first + ' ' + u.last)} (${esc(u.role)})" disabled style="background:#f1f5f9;color:#334155;font-weight:600">
      </div>
    </div>

    <div style="margin:14px 0 8px;display:flex;justify-content:space-between;align-items:center">
      <strong style="font-size:14px">Door Opening Measurements (Per-Row Unit Selection · Section 3.2)</strong>
      <button type="button" class="secondary small" onclick="addMeasurementRow()">＋ Add Opening Row</button>
    </div>

    <div id="measureRowsContainer">
      <div class="calc-card measure-row" style="margin-bottom:10px" data-row-idx="0">
        <div class="formgrid three">
          ${input('Opening Label / Location', 'row_label_0', 'Main Opening 1')}
          ${input('Width (Original Value) *', 'row_width_0', '1830', 'number', 'step="0.1" oninput="updateRowFeet(0)"')}
          ${input('Height (Original Value) *', 'row_height_0', '2135', 'number', 'step="0.1" oninput="updateRowFeet(0)"')}
        </div>
        <div class="formgrid three" style="margin-top:6px">
          ${select('Unit (Row-Specific)', 'row_unit_0', ['MM', 'Inches', 'Feet'], 'MM', 'onchange="updateRowFeet(0)"')}
          ${input('Quantity (No. of Doors)', 'row_qty_0', '1', 'number', 'min="1"')}
          <div class="field">
            <label>Calculated Dimensions in Feet</label>
            <div id="row_feet_0" style="padding:9px;background:#e2e8f0;border-radius:8px;font-weight:bold;font-size:12px">6.00 Ft × 7.00 Ft (42.00 Sq. Ft.)</div>
          </div>
        </div>
        ${input('Row Notes / Jamb Type', 'row_notes_0', 'Finished floor to lintel')}
      </div>
    </div>

    <div style="margin-top:12px">
      ${textarea('Site Condition & Measurement Notes', 'siteNotes', '', 2)}
    </div>

    <!-- Category A: Measurement Sheet Upload -->
    <div class="card" style="margin-top:14px;background:#fbfdff">
      <strong style="font-size:13px">A. Measurement Sheet Attachment (PDF / Document / Sheet · Section 4.3)</strong>
      <div class="attach-zone" onclick="$('#sheetFileInput').click()">
        📁 Click to upload Measurement Sheet (PDF, PNG, JPG)
        <input type="file" id="sheetFileInput" style="display:none" accept=".pdf,image/*" onchange="handleSheetUpload(event)">
      </div>
      <div id="sheetList" style="font-size:12px"></div>
    </div>

    <!-- Category B: Site Photographs with Compression -->
    <div class="card" style="margin-top:14px;background:#fbfdff">
      <strong style="font-size:13px">B. Site Photos (Automatic Image Compression & Preview · Section 4.4)</strong>
      <div class="attach-zone" onclick="$('#photoFileInput').click()">
        📷 Click or drag photographs to upload (JPG, PNG, WEBP)
        <input type="file" id="photoFileInput" multiple style="display:none" accept="image/*" onchange="handlePhotoUpload(event)">
      </div>
      <div id="photoGrid" class="attach-grid"></div>
    </div>
  `;

  modal('Record Site Measurement', html, () => {
    let type = val('measureType');
    let rows = [];
    let rowCards = $$('.measure-row');
    
    for (let i = 0; i < rowCards.length; i++) {
      let idx = rowCards[i].dataset.rowIdx;
      let label = $(`[name="row_label_${idx}"]`)?.value || `Opening ${i + 1}`;
      let w = parseFloat($(`[name="row_width_${idx}"]`)?.value) || 0;
      let h = parseFloat($(`[name="row_height_${idx}"]`)?.value) || 0;
      let unit = $(`[name="row_unit_${idx}"]`)?.value || 'MM';
      let qty = parseInt($(`[name="row_qty_${idx}"]`)?.value) || 1;
      let notes = $(`[name="row_notes_${idx}"]`)?.value || '';

      if (w <= 0 || h <= 0) {
        alert(`Please enter valid width and height for row: ${label}`);
        return false;
      }

      let wFt = toFeet(w, unit);
      let hFt = toFeet(h, unit);

      rows.push({
        rowId: i + 1,
        label,
        width: w,
        height: h,
        unit,
        widthInFt: parseFloat(wFt.toFixed(3)),
        heightInFt: parseFloat(hFt.toFixed(3)),
        qty,
        notes
      });
    }

    if (rows.length === 0) {
      alert('Please add at least one door opening measurement.');
      return false;
    }

    let submission = {
      id: `M-${l.id}-${l.measurements.length + 1}`,
      type: type,
      date: new Date().toISOString().slice(0, 16).replace('T', ' '),
      submittedBy: {
        id: u.id,
        name: `${u.first} ${u.last}`,
        role: u.role
      },
      rows: rows,
      siteNotes: val('siteNotes'),
      sheetAttachments: [...tempMeasurementSheets],
      photoAttachments: [...tempMeasurementPhotos]
    };

    // NEVER overwrite previous measurement; append new history record!
    l.measurements.push(submission);
    if (type === 'Final Measurement') {
      l.status = 'Measurement Taken';
    } else if (l.status === 'Lead Generated') {
      l.status = 'Tentative Measurement Taken';
    }

    save(d);
    leads();
  }, 'large');
}

let rowCounter = 1;
window.addMeasurementRow = function() {
  let idx = rowCounter++;
  let div = document.createElement('div');
  div.className = 'calc-card measure-row';
  div.dataset.rowIdx = idx;
  div.style.marginBottom = '10px';
  div.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
      <b>Opening #${idx + 1}</b>
      <button type="button" class="danger small" onclick="this.closest('.measure-row').remove()">Remove</button>
    </div>
    <div class="formgrid three">
      ${input('Opening Label / Location', `row_label_${idx}`, `Opening ${idx + 1}`)}
      ${input('Width (Original Value) *', `row_width_${idx}`, '1830', 'number', `step="0.1" oninput="updateRowFeet(${idx})"`)}
      ${input('Height (Original Value) *', `row_height_${idx}`, '2135', 'number', `step="0.1" oninput="updateRowFeet(${idx})"`)}
    </div>
    <div class="formgrid three" style="margin-top:6px">
      ${select('Unit (Row-Specific)', `row_unit_${idx}`, ['MM', 'Inches', 'Feet'], 'MM', `onchange="updateRowFeet(${idx})"`)}
      ${input('Quantity (No. of Doors)', `row_qty_${idx}`, '1', 'number', 'min="1"')}
      <div class="field">
        <label>Calculated in Feet</label>
        <div id="row_feet_${idx}" style="padding:9px;background:#e2e8f0;border-radius:8px;font-weight:bold;font-size:12px">6.00 Ft × 7.00 Ft (42.00 Sq. Ft.)</div>
      </div>
    </div>
    ${input('Row Notes / Jamb Type', `row_notes_${idx}`, '')}
  `;
  $('#measureRowsContainer').appendChild(div);
  updateRowFeet(idx);
};

window.updateRowFeet = function(idx) {
  let w = parseFloat($(`[name="row_width_${idx}"]`)?.value) || 0;
  let h = parseFloat($(`[name="row_height_${idx}"]`)?.value) || 0;
  let unit = $(`[name="row_unit_${idx}"]`)?.value || 'MM';
  let wFt = toFeet(w, unit);
  let hFt = toFeet(h, unit);
  let sqFt = wFt * hFt;
  let el = $(`#row_feet_${idx}`);
  if (el) el.textContent = `${wFt.toFixed(2)} Ft × ${hFt.toFixed(2)} Ft (${sqFt.toFixed(2)} Sq. Ft.)`;
};

window.handleSheetUpload = async function(e) {
  let files = [...e.target.files];
  for (let f of files) {
    let att = await compressImage(f);
    tempMeasurementSheets.push(att);
  }
  renderTempSheets();
};

function renderTempSheets() {
  let el = $('#sheetList');
  if (!el) return;
  el.innerHTML = tempMeasurementSheets.map((s, i) => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;background:#f1f5f9;border-radius:6px;margin-top:4px">
      <span>📄 <b>${esc(s.name)}</b> (${s.size})</span>
      <button type="button" class="danger small" onclick="tempMeasurementSheets.splice(${i},1);renderTempSheets()">Remove</button>
    </div>
  `).join('');
}

window.handlePhotoUpload = async function(e) {
  let files = [...e.target.files];
  for (let f of files) {
    let att = await compressImage(f);
    tempMeasurementPhotos.push(att);
  }
  renderTempPhotos();
};

function renderTempPhotos() {
  let el = $('#photoGrid');
  if (!el) return;
  el.innerHTML = tempMeasurementPhotos.map((p, i) => `
    <div class="attach-card">
      <img src="${p.thumbUrl || p.dataUrl}" alt="${esc(p.name)}" onclick="previewImage('${esc(p.dataUrl)}')">
      <div class="att-name">${esc(p.name)}</div>
      <div class="att-meta">${p.size}</div>
      <div class="att-actions">
        <button type="button" class="danger small" onclick="tempMeasurementPhotos.splice(${i},1);renderTempPhotos()">Delete</button>
      </div>
    </div>
  `).join('');
}

window.previewImage = function(src) {
  let w = window.open('', '_blank');
  w.document.write(`<img src="${src}" style="max-width:100%;height:auto;margin:auto;display:block">`);
};

// Measurement History View (Section 4.1)
function viewMeasurementHistory(leadId) {
  let d = db();
  let l = d.leads.find(x => x.id === leadId);
  if (!l) return;

  if (l.measurements.length === 0) {
    modal(`Measurement History · ${esc(l.name)}`, `
      <div class="empty">No measurement submissions recorded yet for this lead.</div>
    `, null, '', `<button onclick="closeModal()">Close</button>`);
    return;
  }

  let html = `
    <div class="notice info" style="margin-bottom:14px">
      <b>Lead:</b> #${l.id} - ${esc(l.name)} &nbsp;|&nbsp; <b>Total Revisions Recorded:</b> ${l.measurements.length}
    </div>
    
    <div class="timeline">
      ${[...l.measurements].reverse().map((m, idx) => `
        <div class="timeline-item">
          <div class="timeline-badge ${m.type === 'Final Measurement' ? 'done' : ''}">${l.measurements.length - idx}</div>
          <div class="timeline-content">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div>
                <strong>${esc(m.id)} · ${badge(m.type)}</strong>
              </div>
              <div class="timeline-time">${esc(m.date)}</div>
            </div>
            <div style="font-size:12px;color:var(--muted);margin:4px 0">
              Submitted by: <b>${esc(m.submittedBy?.name || 'N/A')}</b> (${esc(m.submittedBy?.role || 'User')})
            </div>
            
            <div style="margin:8px 0">
              <table style="font-size:12px;background:#fff;border:1px solid #e2e8f0;border-radius:6px">
                <thead>
                  <tr style="background:#f8fafc">
                    <th>#</th>
                    <th>Opening Label</th>
                    <th>Original Measurement</th>
                    <th>Calculated (Feet)</th>
                    <th>Qty</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  ${m.rows.map(r => `
                    <tr>
                      <td>${r.rowId}</td>
                      <td><b>${esc(r.label)}</b></td>
                      <td>${r.width} × ${r.height} ${esc(r.unit)}</td>
                      <td><b>${r.widthInFt.toFixed(2)} Ft × ${r.heightInFt.toFixed(2)} Ft</b> (${(r.widthInFt * r.heightInFt).toFixed(2)} Sq. Ft.)</td>
                      <td>${r.qty}</td>
                      <td>${esc(r.notes || '-')}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>

            ${m.siteNotes ? `<div style="font-size:12px;background:#f1f5f9;padding:6px 10px;border-radius:6px;margin:6px 0"><b>Site Notes:</b> ${esc(m.siteNotes)}</div>` : ''}

            ${(m.sheetAttachments && m.sheetAttachments.length > 0) ? `
              <div style="margin-top:8px">
                <small><b>Measurement Sheets (${m.sheetAttachments.length}):</b></small>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
                  ${m.sheetAttachments.map(s => `
                    <a href="${s.dataUrl || '#'}" download="${esc(s.name)}" class="badge blue" style="text-decoration:none">📄 ${esc(s.name)} (${s.size})</a>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            ${(m.photoAttachments && m.photoAttachments.length > 0) ? `
              <div style="margin-top:8px">
                <small><b>Site Photographs (${m.photoAttachments.length}):</b></small>
                <div class="attach-grid" style="margin-top:6px">
                  ${m.photoAttachments.map(p => `
                    <div class="attach-card" style="padding:4px">
                      <img src="${p.thumbUrl || p.dataUrl}" alt="${esc(p.name)}" onclick="previewImage('${esc(p.dataUrl)}')">
                      <div class="att-name">${esc(p.name)}</div>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      `).join('')}
    </div>
  `;

  modal(`Measurement History · ${esc(l.name)}`, html, null, 'large', `<button onclick="closeModal()">Close</button>`);
}

// -------------------------------------------------------------
// RATE SHEET MANAGEMENT MODULE (Section 5)
// -------------------------------------------------------------
function manageRates() {
  let d = db();
  let canEdit = isManagement();

  return `
    <div class="toolbar">
      ${canEdit ? `<button onclick="rateForm()">＋ Add Rate Component</button>` : ''}
      <input class="search" placeholder="Search rates..." oninput="filterRows(this)">
    </div>
    <div class="notice info">
      <b>Central Rate Sheet (Section 5):</b> Standard commercial rates populated here serve as defaults during quotation preparation. Changes to rates do not alter existing quotations.
      ${!canEdit ? '<br><b style="color:var(--red)">Note:</b> Only Management users can modify standard commercial rates.' : ''}
    </div>
    ${table(
      ['Code', 'Component Name', 'Unit', 'Standard Rate (₹)', 'Description', 'Effective Date', 'Status', 'Actions'],
      d.rateSheet.map(r => `
        <tr>
          <td><code>${esc(r.code)}</code></td>
          <td><b>${esc(r.name)}</b></td>
          <td>${esc(r.unit)}</td>
          <td><strong>${INR(r.amount)}</strong></td>
          <td style="max-width:240px;white-space:normal;font-size:12px">${esc(r.description)}</td>
          <td>${esc(r.effectiveDate || '2026-01-01')}</td>
          <td>${badge(r.active ? 'Active' : 'Inactive')}</td>
          <td>
            <div class="actions">
              ${canEdit ? `
                <button class="secondary small" onclick="rateForm(${r.id})">Edit</button>
                <button class="${r.active ? 'danger' : 'success'} small" onclick="toggleRate(${r.id})">${r.active ? 'Deactivate' : 'Activate'}</button>
              ` : `<span class="muted" style="font-size:11px">Read-only</span>`}
            </div>
          </td>
        </tr>
      `).join('')
    )}
  `;
}

function rateForm(id) {
  if (!isManagement()) {
    alert('Permission Denied: Only Management users can modify the Rate Sheet.');
    return;
  }
  let d = db(), r = d.rateSheet.find(x => x.id === id) || {};

  modal(id ? 'Edit Rate Sheet Entry' : 'Create Rate Sheet Entry', `
    <div class="formgrid">
      ${input('Component Code *', 'code', r.code || '', 'text', id ? 'readonly style="background:#f1f5f9"' : 'placeholder="e.g. SS_BOTTOM"')}
      ${input('Component Name *', 'name', r.name || '')}
      ${input('Billing Unit *', 'unit', r.unit || 'Per Unit', 'text', 'placeholder="e.g. Running Feet, Per Tube, Per Door, Sq. Ft."')}
      ${input('Standard Rate Amount (₹) *', 'amount', r.amount || '', 'number', 'step="0.01"')}
    </div>
    <div style="margin-top:10px">
      ${textarea('Description & Commercial Application Rule', 'description', r.description || '', 2)}
      ${input('Effective Date', 'effectiveDate', r.effectiveDate || new Date().toISOString().slice(0, 10), 'date')}
    </div>
  `, () => {
    let code = val('code').toUpperCase();
    let name = val('name');
    let unit = val('unit');
    let amount = parseFloat(val('amount')) || 0;

    if (!code || !name || !unit || amount <= 0) {
      alert('Please fill all mandatory rate fields with valid values.');
      return false;
    }

    let u = current();
    let entry = {
      id: id || Date.now(),
      code: code,
      name: name,
      unit: unit,
      amount: amount,
      description: val('description'),
      effectiveDate: val('effectiveDate'),
      active: r.active ?? true,
      history: r.history || []
    };

    if (id && r.amount !== amount) {
      entry.history.push({
        oldAmount: r.amount,
        newAmount: amount,
        changedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        changedBy: u.first + ' ' + u.last
      });
    }

    if (id) {
      d.rateSheet = d.rateSheet.map(x => x.id === id ? entry : x);
    } else {
      d.rateSheet.push(entry);
    }
    save(d);
    manage();
  });
}

function toggleRate(id) {
  if (!isManagement()) return;
  let d = db();
  let r = d.rateSheet.find(x => x.id === id);
  if (r) {
    r.active = !r.active;
    save(d);
    manage();
  }
}

// -------------------------------------------------------------
// ACCESSORIES MASTER MODULE (Section 7)
// -------------------------------------------------------------
function manageAccessories() {
  let d = db();
  let canEdit = isManagement();

  return `
    <div class="toolbar">
      ${canEdit ? `<button onclick="accessoryForm()">＋ Add Accessory</button>` : ''}
      <input class="search" placeholder="Search accessories..." oninput="filterRows(this)">
    </div>
    <div class="notice info">
      <b>Accessories Master (Section 7):</b> Manage standard hardware items and add-on accessories. Standard accessories are included by default (informational); Add-on accessories populate the Work Order Checklist Add-on section.
    </div>
    ${table(
      ['ID', 'Item Name', 'Default Price (₹)', 'Standard Accessory?', 'Add-on Flag?', 'Description', 'Status', 'Actions'],
      d.accessories.map(a => `
        <tr>
          <td><code>#${a.id}</code></td>
          <td><b>${esc(a.name)}</b></td>
          <td>${INR(a.defaultPrice)}</td>
          <td>${a.isStandard ? '<span class="badge blue">Standard</span>' : '<span class="muted">No</span>'}</td>
          <td>${a.isAddon ? '<span class="badge purple">Checklist Add-on</span>' : '<span class="muted">No</span>'}</td>
          <td style="max-width:240px;white-space:normal;font-size:12px">${esc(a.description || '-')}</td>
          <td>${badge(a.active ? 'Active' : 'Inactive')}</td>
          <td>
            <div class="actions">
              ${canEdit ? `
                <button class="secondary small" onclick="accessoryForm(${a.id})">Edit</button>
                <button class="${a.active ? 'danger' : 'success'} small" onclick="toggleAccessory(${a.id})">${a.active ? 'Deactivate' : 'Activate'}</button>
              ` : `<span class="muted" style="font-size:11px">Read-only</span>`}
            </div>
          </td>
        </tr>
      `).join('')
    )}
  `;
}

function accessoryForm(id) {
  if (!isManagement()) {
    alert('Permission Denied: Only Management users can modify the Accessories Master.');
    return;
  }
  let d = db(), a = d.accessories.find(x => x.id === id) || {};

  modal(id ? 'Edit Accessory' : 'Create Accessory', `
    <div class="formgrid">
      ${input('Accessory Item Name *', 'name', a.name || '')}
      ${input('Default Unit Price (₹) *', 'defaultPrice', a.defaultPrice || '', 'number', 'step="1"')}
    </div>
    <div style="margin-top:10px">
      ${textarea('Description & Technical Notes', 'description', a.description || '', 2)}
    </div>
    <div class="card" style="margin-top:12px;background:#fbfdff;border:1px solid #d8e0eb">
      <div class="eyebrow" style="margin-bottom:8px">Classification Flags (Section 7.1, 7.3, 10.7)</div>
      <div class="formgrid">
        ${checkbox('Standard Accessory (Default / Informational in Quotations)', 'isStandard', !!a.isStandard)}
        ${checkbox('Add-on Flag (Appears in Work Order Checklist Add-on)', 'isAddon', !!a.isAddon)}
      </div>
    </div>
  `, () => {
    let name = val('name');
    let price = parseFloat(val('defaultPrice')) || 0;
    if (!name || price < 0) {
      alert('Please enter a valid item name and price.');
      return false;
    }

    let acc = {
      id: id || Date.now(),
      name: name,
      defaultPrice: price,
      description: val('description'),
      isStandard: isChecked('isStandard'),
      isAddon: isChecked('isAddon'),
      active: a.active ?? true
    };

    if (id) {
      d.accessories = d.accessories.map(x => x.id === id ? acc : x);
    } else {
      d.accessories.push(acc);
    }
    save(d);
    manage();
  });
}

function toggleAccessory(id) {
  if (!isManagement()) return;
  let d = db();
  let a = d.accessories.find(x => x.id === id);
  if (a) {
    a.active = !a.active;
    save(d);
    manage();
  }
}

// -------------------------------------------------------------
// TECHNICAL SPECIFICATIONS MASTER MODULE (Section 8.1)
// -------------------------------------------------------------
function manageTechSpecs() {
  let d = db();
  let canEdit = isManagement();

  return `
    <div class="toolbar">
      ${canEdit ? `<button onclick="techSpecForm()">＋ Add Specification</button>` : ''}
      <input class="search" placeholder="Search specifications..." oninput="filterRows(this)">
    </div>
    <div class="notice info">
      <b>Technical Specifications Master (Section 8.1):</b> Standard specifications populated here are displayed automatically in all quotations. Note that GST and accessory rows are separated according to the new specification rules.
    </div>
    ${table(
      ['Order', 'Specification Name', 'Default Value', 'Standard Spec?', 'Status', 'Actions'],
      (d.techSpecs || []).sort((a, b) => a.displayOrder - b.displayOrder).map(s => `
        <tr>
          <td><b>${s.displayOrder}</b></td>
          <td><b>${esc(s.name)}</b></td>
          <td style="max-width:320px;white-space:normal">${esc(s.defaultValue)}</td>
          <td>${s.isStandard ? '<span class="badge blue">Standard</span>' : '<span class="muted">Optional</span>'}</td>
          <td>${badge(s.active ? 'Active' : 'Inactive')}</td>
          <td>
            <div class="actions">
              ${canEdit ? `
                <button class="secondary small" onclick="techSpecForm(${s.id})">Edit</button>
                <button class="${s.active ? 'danger' : 'success'} small" onclick="toggleTechSpec(${s.id})">${s.active ? 'Deactivate' : 'Activate'}</button>
              ` : `<span class="muted" style="font-size:11px">Read-only</span>`}
            </div>
          </td>
        </tr>
      `).join('')
    )}
  `;
}

function techSpecForm(id) {
  if (!isManagement()) return;
  let d = db(), s = (d.techSpecs || []).find(x => x.id === id) || {};

  modal(id ? 'Edit Technical Specification' : 'Create Technical Specification', `
    <div class="formgrid">
      ${input('Specification Parameter Name *', 'name', s.name || '', 'text', 'placeholder="e.g. Frame Material"')}
      ${input('Display Order *', 'displayOrder', s.displayOrder || (d.techSpecs?.length || 0) + 1, 'number')}
    </div>
    <div style="margin-top:10px">
      ${textarea('Default Specification Value *', 'defaultValue', s.defaultValue || '', 2)}
      ${checkbox('Standard Specification (Included in all Quotations)', 'isStandard', s.isStandard ?? true)}
    </div>
  `, () => {
    let name = val('name');
    let defaultValue = val('defaultValue');
    let order = parseInt(val('displayOrder')) || 1;
    if (!name || !defaultValue) {
      alert('Please enter specification name and default value.');
      return false;
    }

    let spec = {
      id: id || Date.now(),
      name: name,
      defaultValue: defaultValue,
      displayOrder: order,
      isStandard: isChecked('isStandard'),
      active: s.active ?? true
    };

    if (id) {
      d.techSpecs = d.techSpecs.map(x => x.id === id ? spec : x);
    } else {
      d.techSpecs = d.techSpecs || [];
      d.techSpecs.push(spec);
    }
    save(d);
    manage();
  });
}

function toggleTechSpec(id) {
  if (!isManagement()) return;
  let d = db();
  let s = (d.techSpecs || []).find(x => x.id === id);
  if (s) {
    s.active = !s.active;
    save(d);
    manage();
  }
}

// -------------------------------------------------------------
// QUOTATIONS MODULE (Section 6, 8)
// -------------------------------------------------------------
function quotations() {
  if (!allowed('quotations')) return denied();
  let d = db();

  shell('Quotation Management', 'COMMERCIAL PROPOSALS', `
    <div class="toolbar">
      <button onclick="quoteWizard()">＋ Generate New Quotation</button>
      <input class="search" placeholder="Search quotations, leads, revisions..." oninput="filterRows(this)">
    </div>

    ${table(
      ['Quote Ref', 'Lead / Customer', 'Revision', 'Measurement Ref', 'Tax Type', 'Grand Total', 'Status', 'Sales Order Link', 'Date', 'Actions'],
      d.quotations.map(q => {
        let isLinked = !!q.salesOrderId;
        let taxBadge = q.isGst ? '<span class="badge blue">GST (18%)</span>' : '<span class="badge amber">Non-GST</span>';
        let soBadge = isLinked ? `<span class="badge green">SO: ${esc(q.salesOrderId)}</span>` : '<span class="muted">None</span>';

        return `
          <tr class="${isLinked ? 'highlight-row' : ''}">
            <td><b>${esc(q.quoteNo || 'Q-' + q.id)}</b></td>
            <td><strong>${esc(q.leadName)}</strong></td>
            <td><span class="badge ${q.rev > 0 ? 'purple' : ''}">Rev ${q.rev ?? 0}</span></td>
            <td><code>${esc(q.measurementId || 'Manual')}</code></td>
            <td>${taxBadge}</td>
            <td><strong style="font-size:14px">${INR(q.grandTotal)}</strong></td>
            <td>${badge(q.status)}</td>
            <td>${soBadge}</td>
            <td>${esc(q.date)}</td>
            <td>
              <div class="actions">
                <button class="secondary small" onclick="viewQuotationSheet(${q.id})">View Sheet</button>
                <button class="secondary small" onclick="quoteWizard(${q.id}, true)">Revise</button>
                ${!isLinked ? `<button class="success small" onclick="createSalesOrderFromQuote(${q.id})">Create Sales Order</button>` : ''}
              </div>
            </td>
          </tr>
        `;
      }).join('')
    )}
  `);
}

// Quotation Creation & Revision Wizard
function quoteWizard(existingId = null, isRevision = false) {
  let d = db();
  let q = existingId ? d.quotations.find(x => x.id === existingId) : null;
  let activeLeads = d.leads.filter(l => !l.deleted);
  let standardRates = QuotationService.getStandardRates(d);

  let selectedLeadId = q ? q.leadId : activeLeads[0]?.id;
  let selectedLead = d.leads.find(l => l.id === selectedLeadId) || activeLeads[0];

  let selectedMeasId = q ? q.measurementId : (selectedLead?.measurements[selectedLead.measurements.length - 1]?.id || '');
  let isGst = q ? (q.isGst ?? true) : true;

  // Measurement options for selected lead
  function buildMeasOptions(lead) {
    if (!lead || !lead.measurements || lead.measurements.length === 0) {
      return [{ value: '', label: 'No measurement records found (Manual dimensions)' }];
    }
    return lead.measurements.map(m => {
      let dimText = m.rows.map(r => `${r.widthInFt.toFixed(2)}'×${r.heightInFt.toFixed(2)}' (Qty ${r.qty})`).join(', ');
      return {
        value: m.id,
        label: `${m.id} · ${m.type} (${m.date}) · ${dimText}`
      };
    });
  }

  let html = `
    <div id="refFeeWarningBox"></div>

    <div class="formgrid">
      <div class="field">
        <label>Select Lead / Customer *</label>
        <select name="qLeadId" onchange="onQuoteLeadChange(this.value)">
          ${activeLeads.map(l => `<option value="${l.id}" ${l.id === selectedLeadId ? 'selected' : ''}>${esc(l.name)} (#${l.id})</option>`).join('')}
        </select>
      </div>

      <div class="field">
        <label>Select Measurement Record * (Section 4.2)</label>
        <select name="qMeasId" id="qMeasSelect" onchange="onQuoteMeasChange(this.value)">
          ${buildMeasOptions(selectedLead).map(o => `<option value="${esc(o.value)}" ${o.value === selectedMeasId ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="card" style="margin:12px 0;background:#fbfdff;border:1px solid #d8e0eb">
      <div class="eyebrow" style="margin-bottom:8px">Quotation Tax Treatment * (Section 8.3)</div>
      <div class="formgrid">
        <div class="field inline">
          <label style="cursor:pointer"><input type="radio" name="qGstType" value="GST" ${isGst ? 'checked' : ''} onchange="recalcQuote()"> <b>GST Quotation (18% Commercial GST Added)</b></label>
        </div>
        <div class="field inline">
          <label style="cursor:pointer"><input type="radio" name="qGstType" value="NONGST" ${!isGst ? 'checked' : ''} onchange="recalcQuote()"> <b>Non-GST Quotation (Informational "Extra 18% GST" Specification)</b></label>
        </div>
      </div>
    </div>

    <!-- Items Section -->
    <div style="margin:12px 0 6px;display:flex;justify-content:space-between;align-items:center">
      <strong style="font-size:14px">Door Fabrication Items & Dimensions</strong>
      <button type="button" class="secondary small" onclick="addQuoteItemRow()">＋ Add Door Item</button>
    </div>
    <div id="quoteItemsContainer"></div>

    <!-- Commercial Rates & Overrides (Section 6) -->
    <div class="card" style="margin-top:14px;background:#f8fafc">
      <div class="eyebrow" style="margin-bottom:10px">Rate Sheet Defaults & Quotation Overrides (Section 6)</div>
      <div class="formgrid three">
        <div class="field">
          <label>SS Bottom Rate (₹/RFT Width) · Std: ₹${standardRates.ssBottom}</label>
          <input type="number" id="qRate_ssBottom" value="${q ? q.rates?.ssBottom?.revisedRate ?? standardRates.ssBottom : standardRates.ssBottom}" oninput="recalcQuote()">
          <small class="muted">Calculated on width only (Section 6.1)</small>
        </div>
        <div class="field">
          <label>Fitting Charges (₹/Door) · Std: ₹${standardRates.fitting}</label>
          <input type="number" id="qRate_fitting" value="${q ? q.rates?.fitting?.revisedRate ?? standardRates.fitting : standardRates.fitting}" oninput="recalcQuote()">
          <small class="muted">Per-door rate, distance removed (Section 6.2)</small>
        </div>
        <div class="field">
          <label>Sealant Rate (₹/Tube) · Std: ₹${standardRates.sealant}</label>
          <input type="number" id="qRate_sealant" value="${q ? q.rates?.sealant?.revisedRate ?? standardRates.sealant : standardRates.sealant}" oninput="recalcQuote()">
          <small class="muted">Perimeter/21, always rounded up (Section 6.3)</small>
        </div>
      </div>
    </div>

    <!-- Accessories Section (Section 7) -->
    <div class="card" style="margin-top:14px;background:#fff">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <strong style="font-size:13px">Optional Commercial Accessories (Section 7.2)</strong>
        <button type="button" class="secondary small" onclick="addQuoteAccessoryRow()">＋ Add Accessory</button>
      </div>
      <div id="quoteAccessoriesContainer"></div>
    </div>

    <!-- Standard Accessories Note (Section 7.3) -->
    <div class="card" style="margin-top:14px;background:#fbfdff">
      <strong style="font-size:13px">Standard Accessories (Informational by Default · Section 7.3)</strong>
      <div class="checklist" style="margin-top:8px">
        ${d.accessories.filter(a => a.isStandard && a.active).map(a => `
          <label class="checkitem">
            <input type="checkbox" name="qStdAcc" value="${a.id}" checked>
            <span><b>${esc(a.name)}</b> (Included)</span>
          </label>
        `).join('')}
      </div>
    </div>

    <!-- Live Calculation Summary Card (Section 8.5) -->
    <div class="calc-card" style="margin-top:16px;background:#eef6ff;border-color:#bfdbfe">
      <div class="eyebrow" style="color:#1e40af;margin-bottom:8px">Live Commercial Summary</div>
      <div class="calc-row"><span>Base Fabrication Amount:</span> <strong id="lbl_baseFab">₹0</strong></div>
      <div class="calc-row"><span>SS Bottom Profile (<span id="lbl_ssBottomFt">0</span> RFT Width × ₹<span id="lbl_ssBottomRate">0</span>):</span> <strong id="lbl_ssBottom">₹0</strong></div>
      <div class="calc-row"><span>Fitting & Installation (<span id="lbl_fittingDoors">0</span> Doors × ₹<span id="lbl_fittingRate">0</span>):</span> <strong id="lbl_fitting">₹0</strong></div>
      <div class="calc-row"><span>Perimeter Sealant (<span id="lbl_sealantPerim">0</span> RFT → <span id="lbl_sealantTubes">0</span> Tubes × ₹<span id="lbl_sealantRate">0</span>):</span> <strong id="lbl_sealant">₹0</strong></div>
      <div class="calc-row"><span>Optional Accessories Total:</span> <strong id="lbl_accessories">₹0</strong></div>
      <div class="calc-row" style="border-top:1px dashed #cbd5e1;padding-top:6px"><span>Commercial Subtotal:</span> <strong id="lbl_subtotal">₹0</strong></div>
      <div class="calc-row">
        <span>Discount (₹):</span>
        <input type="number" id="qDiscount" value="${q ? q.discount || 0 : 0}" style="width:120px;padding:4px 8px;font-weight:bold" oninput="recalcQuote()">
      </div>
      <div class="calc-row"><span>Taxable Amount:</span> <strong id="lbl_taxable">₹0</strong></div>
      <div class="calc-row" id="row_gst"><span>GST (18%):</span> <strong id="lbl_gst">₹0</strong></div>
      <div class="calc-row total" style="color:#1e40af;font-size:17px"><span>Grand Total:</span> <strong id="lbl_grandTotal">₹0</strong></div>
    </div>
  `;

  modal(existingId ? (isRevision ? `Revise Quotation (${q.quoteNo} · Rev ${q.rev + 1})` : `Edit Quotation (${q.quoteNo})`) : 'Generate New Quotation', html, () => {
    let leadId = parseInt(val('qLeadId'));
    let lead = d.leads.find(l => l.id === leadId);
    let measId = val('qMeasId');
    let isGstVal = $(`[name="qGstType"]:checked`)?.value === 'GST';

    let calc = calculateFromModalState();
    if (!calc || calc.items.length === 0) {
      alert('Please specify at least one door item.');
      return false;
    }

    let quoteNo = q ? q.quoteNo : `Q-${Date.now().toString().slice(-4)}`;
    let rev = isRevision ? (q.rev + 1) : (q ? q.rev : 0);

    let newQuote = {
      id: isRevision ? Date.now() : (q ? q.id : Date.now()),
      quoteNo: quoteNo,
      rev: rev,
      leadId: leadId,
      leadName: lead.name,
      date: new Date().toISOString().slice(0, 10),
      status: 'Sent',
      measurementId: measId,
      isGst: isGstVal,
      referenceFeeApplicable: !!lead.referenceFeeApplicable,
      referenceName: lead.referenceName || '',
      referenceFeeWarned: !!lead.referenceFeeApplicable,
      rates: {
        ssBottom: { standardRate: standardRates.ssBottom, revisedRate: parseFloat($('#qRate_ssBottom').value) || standardRates.ssBottom, unit: 'Running Feet' },
        sealant: { standardRate: standardRates.sealant, revisedRate: parseFloat($('#qRate_sealant').value) || standardRates.sealant, unit: 'Per Tube' },
        fitting: { standardRate: standardRates.fitting, revisedRate: parseFloat($('#qRate_fitting').value) || standardRates.fitting, unit: 'Per Door' },
        addFitting: { standardRate: standardRates.addFitting, revisedRate: standardRates.addFitting, unit: 'Per Door' }
      },
      items: calc.items,
      ssBottom: calc.ssBottom,
      fitting: calc.fitting,
      sealant: calc.sealant,
      accessories: calc.accessories,
      standardAccessories: $$('[name="qStdAcc"]:checked').map(el => {
        let acc = d.accessories.find(a => a.id === parseInt(el.value));
        return { id: acc.id, name: acc.name, included: true, charged: false, amount: 0 };
      }),
      techSpecs: d.techSpecs.filter(t => t.isStandard && t.active).map(t => ({ name: t.name, value: t.defaultValue })),
      subtotal: calc.subtotal,
      discount: calc.discount,
      taxableAmount: calc.taxableAmount,
      gstAmount: calc.gstAmount,
      grandTotal: calc.grandTotal,
      salesOrderId: q && !isRevision ? q.salesOrderId : null,
      history: q ? [...(q.history || []), { rev: q.rev, grandTotal: q.grandTotal, date: q.date }] : []
    };

    if (existingId && !isRevision) {
      d.quotations = d.quotations.map(x => x.id === existingId ? newQuote : x);
    } else {
      d.quotations.unshift(newQuote);
    }

    save(d);
    quotations();
  }, 'large');

  // Populate initial items and accessories
  populateInitialQuoteItems(q, selectedLead, selectedMeasId);
  checkRefFeeWarning(selectedLead);
  recalcQuote();
}

window.onQuoteLeadChange = function(leadId) {
  let d = db();
  let lead = d.leads.find(l => l.id === parseInt(leadId));
  if (!lead) return;

  // Rebuild measurement options
  let selectEl = $('#qMeasSelect');
  if (selectEl) {
    if (!lead.measurements || lead.measurements.length === 0) {
      selectEl.innerHTML = `<option value="">No measurement records found (Manual dimensions)</option>`;
    } else {
      selectEl.innerHTML = lead.measurements.map(m => {
        let dimText = m.rows.map(r => `${r.widthInFt.toFixed(2)}'×${r.heightInFt.toFixed(2)}' (Qty ${r.qty})`).join(', ');
        return `<option value="${esc(m.id)}">${m.id} · ${m.type} (${m.date}) · ${dimText}</option>`;
      }).join('');
    }
  }

  checkRefFeeWarning(lead);
  onQuoteMeasChange(selectEl?.value);
};

window.onQuoteMeasChange = function(measId) {
  let d = db();
  let leadId = parseInt(val('qLeadId'));
  let lead = d.leads.find(l => l.id === leadId);
  if (!lead) return;

  let m = lead.measurements.find(x => x.id === measId);
  let container = $('#quoteItemsContainer');
  if (!container) return;
  container.innerHTML = '';

  if (m && m.rows.length > 0) {
    m.rows.forEach((r, idx) => {
      addQuoteItemRow({
        description: `French Door Opening - ${r.label}`,
        widthFt: r.widthInFt,
        heightFt: r.heightInFt,
        qty: r.qty,
        ratePerSqFt: 1800
      });
    });
  } else {
    addQuoteItemRow({ description: 'Custom French Door System', widthFt: 6.0, heightFt: 7.0, qty: 1, ratePerSqFt: 1800 });
  }
  recalcQuote();
};

function checkRefFeeWarning(lead) {
  let box = $('#refFeeWarningBox');
  if (!box) return;
  if (lead && lead.referenceFeeApplicable) {
    box.innerHTML = `
      <div class="notice warning" style="margin-bottom:14px">
        <b>⚠ Reference Fees Notice (Section 2.1):</b> Reference fees are applicable for this lead (${esc(lead.referenceName || 'Referred')}). Please consider the reference fees while preparing the quotation.
      </div>
    `;
  } else {
    box.innerHTML = '';
  }
}

let quoteItemCounter = 0;
function addQuoteItemRow(data = {}) {
  let idx = quoteItemCounter++;
  let div = document.createElement('div');
  div.className = 'calc-card q-item-row';
  div.dataset.qItemIdx = idx;
  div.style.marginBottom = '8px';
  div.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
      <b>Door Item #${idx + 1}</b>
      <button type="button" class="danger small" onclick="this.closest('.q-item-row').remove();recalcQuote()">Remove</button>
    </div>
    <div class="formgrid">
      ${input('Item Description', `qi_desc_${idx}`, data.description || 'French Door Shutter & Frame')}
      <div class="formgrid three">
        ${input('Width (Ft)', `qi_w_${idx}`, data.widthFt || 6.0, 'number', 'step="0.01" oninput="recalcQuote()"')}
        ${input('Height (Ft)', `qi_h_${idx}`, data.heightFt || 7.0, 'number', 'step="0.01" oninput="recalcQuote()"')}
        ${input('Quantity', `qi_qty_${idx}`, data.qty || 1, 'number', 'min="1" oninput="recalcQuote()"')}
      </div>
    </div>
    <div class="formgrid" style="margin-top:6px">
      ${input('Rate per Sq. Ft. (₹)', `qi_rate_${idx}`, data.ratePerSqFt || 1800, 'number', 'step="1" oninput="recalcQuote()"')}
      <div class="field">
        <label>Item Area & Fabrication Total</label>
        <div id="qi_calc_${idx}" style="padding:9px;background:#e2e8f0;border-radius:8px;font-weight:bold;font-size:12px">42.00 Sq. Ft. · ₹75,600</div>
      </div>
    </div>
  `;
  $('#quoteItemsContainer').appendChild(div);
}

let quoteAccCounter = 0;
function addQuoteAccessoryRow(data = {}) {
  let d = db();
  let availableAcc = d.accessories.filter(a => a.active);
  let idx = quoteAccCounter++;
  let div = document.createElement('div');
  div.className = 'calc-card q-acc-row';
  div.dataset.qAccIdx = idx;
  div.style.marginBottom = '8px';
  div.innerHTML = `
    <div style="display:flex;gap:10px;align-items:center">
      <div style="flex:2">
        <label style="font-size:11px;font-weight:700">Accessory Item</label>
        <select name="qa_id_${idx}" onchange="onQuoteAccSelectChange(${idx}, this.value)">
          ${availableAcc.map(a => `<option value="${a.id}" ${a.id === (data.id || availableAcc[0]?.id) ? 'selected' : ''}>${esc(a.name)} (Std: ₹${a.defaultPrice})</option>`).join('')}
        </select>
      </div>
      <div style="flex:1">
        <label style="font-size:11px;font-weight:700">Qty</label>
        <input type="number" name="qa_qty_${idx}" value="${data.qty || 1}" min="1" oninput="recalcQuote()">
      </div>
      <div style="flex:1">
        <label style="font-size:11px;font-weight:700">Revised Rate (₹)</label>
        <input type="number" name="qa_rate_${idx}" value="${data.rate ?? (availableAcc[0]?.defaultPrice || 0)}" step="1" oninput="recalcQuote()">
      </div>
      <div style="padding-top:16px">
        <button type="button" class="danger small" onclick="this.closest('.q-acc-row').remove();recalcQuote()">✕</button>
      </div>
    </div>
  `;
  $('#quoteAccessoriesContainer').appendChild(div);
}

window.onQuoteAccSelectChange = function(idx, accId) {
  let d = db();
  let acc = d.accessories.find(a => a.id === parseInt(accId));
  if (acc) {
    let rateInput = $(`[name="qa_rate_${idx}"]`);
    if (rateInput) rateInput.value = acc.defaultPrice;
    recalcQuote();
  }
};

function populateInitialQuoteItems(q, lead, measId) {
  let container = $('#quoteItemsContainer');
  if (!container) return;
  container.innerHTML = '';

  if (q && q.items && q.items.length > 0) {
    q.items.forEach(it => addQuoteItemRow(it));
  } else if (lead && measId) {
    let m = lead.measurements.find(x => x.id === measId);
    if (m && m.rows.length > 0) {
      m.rows.forEach(r => addQuoteItemRow({
        description: `French Door Opening - ${r.label}`,
        widthFt: r.widthInFt,
        heightFt: r.heightInFt,
        qty: r.qty,
        ratePerSqFt: 1800
      }));
    } else {
      addQuoteItemRow({ description: 'Custom French Door System', widthFt: 6.0, heightFt: 7.0, qty: 1, ratePerSqFt: 1800 });
    }
  } else {
    addQuoteItemRow({ description: 'Custom French Door System', widthFt: 6.0, heightFt: 7.0, qty: 1, ratePerSqFt: 1800 });
  }

  let accContainer = $('#quoteAccessoriesContainer');
  if (accContainer) {
    accContainer.innerHTML = '';
    if (q && q.accessories) {
      q.accessories.forEach(a => addQuoteAccessoryRow(a));
    }
  }
}

function calculateFromModalState() {
  let items = [];
  let itemRows = $$('.q-item-row');
  itemRows.forEach(row => {
    let idx = row.dataset.qItemIdx;
    let desc = $(`[name="qi_desc_${idx}"]`)?.value || 'French Door';
    let wFt = parseFloat($(`[name="qi_w_${idx}"]`)?.value) || 0;
    let hFt = parseFloat($(`[name="qi_h_${idx}"]`)?.value) || 0;
    let qty = parseInt($(`[name="qi_qty_${idx}"]`)?.value) || 1;
    let rate = parseFloat($(`[name="qi_rate_${idx}"]`)?.value) || 1800;

    let sqFt = wFt * hFt;
    let amt = Math.round(sqFt * qty * rate);
    let calcEl = $(`#qi_calc_${idx}`);
    if (calcEl) calcEl.textContent = `${(sqFt * qty).toFixed(2)} Sq. Ft. (Total) · ${INR(amt)}`;

    items.push({ description: desc, widthFt: wFt, heightFt: hFt, qty, ratePerSqFt: rate });
  });

  let accessories = [];
  let accRows = $$('.q-acc-row');
  let d = db();
  accRows.forEach(row => {
    let idx = row.dataset.qAccIdx;
    let accId = parseInt($(`[name="qa_id_${idx}"]`)?.value) || 0;
    let acc = d.accessories.find(a => a.id === accId);
    let qty = parseInt($(`[name="qa_qty_${idx}"]`)?.value) || 1;
    let rate = parseFloat($(`[name="qa_rate_${idx}"]`)?.value) || 0;
    if (acc) {
      accessories.push({ id: acc.id, name: acc.name, standardRate: acc.defaultPrice, rate: rate, qty: qty });
    }
  });

  let ssBottomRate = parseFloat($('#qRate_ssBottom')?.value) || 250;
  let fittingRate = parseFloat($('#qRate_fitting')?.value) || 500;
  let sealantRate = parseFloat($('#qRate_sealant')?.value) || 350;
  let discount = parseFloat($('#qDiscount')?.value) || 0;
  let isGst = $(`[name="qGstType"]:checked`)?.value === 'GST';

  return QuotationService.calculate({
    items,
    ssBottomRate,
    fittingRate,
    sealantRate,
    accessories,
    discount,
    isGst
  });
}

window.recalcQuote = function() {
  let calc = calculateFromModalState();
  if (!calc) return;

  $('#lbl_baseFab').textContent = INR(calc.itemsTotal);
  $('#lbl_ssBottomFt').textContent = calc.ssBottom.runningFt;
  $('#lbl_ssBottomRate').textContent = calc.ssBottom.rate;
  $('#lbl_ssBottom').textContent = INR(calc.ssBottom.amount);

  $('#lbl_fittingDoors').textContent = calc.fitting.doors;
  $('#lbl_fittingRate').textContent = calc.fitting.rate;
  $('#lbl_fitting').textContent = INR(calc.fitting.amount);

  $('#lbl_sealantPerim').textContent = calc.sealant.perimeterFt;
  $('#lbl_sealantTubes').textContent = calc.sealant.tubes;
  $('#lbl_sealantRate').textContent = calc.sealant.rate;
  $('#lbl_sealant').textContent = INR(calc.sealant.amount);

  $('#lbl_accessories').textContent = INR(calc.accessoriesTotal);
  $('#lbl_subtotal').textContent = INR(calc.subtotal);
  $('#lbl_taxable').textContent = INR(calc.taxableAmount);

  let gstRow = $('#row_gst');
  if (calc.isGst) {
    if (gstRow) gstRow.style.display = 'flex';
    $('#lbl_gst').textContent = INR(calc.gstAmount);
  } else {
    if (gstRow) gstRow.style.display = 'none';
  }

  $('#lbl_grandTotal').textContent = INR(calc.grandTotal);
};

// Quotation View Sheet Modal (Section 8.3, 8.4)
function viewQuotationSheet(id) {
  let d = db();
  let q = d.quotations.find(x => x.id === id);
  if (!q) return;

  let lead = d.leads.find(l => l.id === q.leadId) || {};

  let html = `
    <div class="quote-sheet">
      <div class="quote-header">
        <div>
          <div class="quote-title">SATARA FABRICATION</div>
          <div class="muted">Custom French Doors & Architectural Metal Systems</div>
          <div style="font-size:12px;margin-top:4px">Site: ${esc(lead.address || 'Pune, MH')}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:18px;font-weight:800;color:var(--navy)">QUOTATION</div>
          <div><b>Ref: ${esc(q.quoteNo)} (Rev ${q.rev})</b></div>
          <div class="muted">Date: ${esc(q.date)}</div>
          <div>${q.isGst ? '<span class="badge blue">GST Commercial Quotation</span>' : '<span class="badge amber">Non-GST Quotation</span>'}</div>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;margin-bottom:16px;font-size:13px">
        <div>
          <strong>Quotation For:</strong><br>
          <b>${esc(q.leadName)}</b><br>
          Mobile: ${esc(lead.mobile || 'N/A')}<br>
          ${q.referenceName ? `Reference: ${esc(q.referenceName)}<br>` : ''}
        </div>
        <div style="text-align:right">
          <strong>Referenced Site Measurement:</strong><br>
          <code>${esc(q.measurementId || 'Standard Dimension')}</code><br>
          Status: <b>${esc(q.status)}</b>
        </div>
      </div>

      <!-- Itemized Table -->
      <table style="margin-bottom:16px">
        <thead>
          <tr>
            <th>#</th>
            <th>Item Description</th>
            <th>Size (W × H)</th>
            <th>Area (Sq. Ft.)</th>
            <th>Qty</th>
            <th>Rate / Unit</th>
            <th>Amount (₹)</th>
          </tr>
        </thead>
        <tbody>
          ${q.items.map((it, i) => `
            <tr>
              <td>${i + 1}</td>
              <td><b>${esc(it.description)}</b></td>
              <td>${it.widthFt.toFixed(2)}' × ${it.heightFt.toFixed(2)}'</td>
              <td>${it.sqFt.toFixed(2)}</td>
              <td>${it.qty}</td>
              <td>₹${it.ratePerSqFt}/Sq.Ft.</td>
              <td><strong>${INR(it.amount)}</strong></td>
            </tr>
          `).join('')}
          <tr>
            <td>•</td>
            <td><b>SS Bottom Profile (Width Only · Section 6.1)</b></td>
            <td>${q.ssBottom.runningFt} RFT Width</td>
            <td>-</td>
            <td>-</td>
            <td>₹${q.ssBottom.rate}/RFT</td>
            <td><strong>${INR(q.ssBottom.amount)}</strong></td>
          </tr>
          <tr>
            <td>•</td>
            <td><b>Site Fitting & Fixing Charges (Section 6.2)</b></td>
            <td>Per Door Charge</td>
            <td>-</td>
            <td>${q.fitting.doors} Door(s)</td>
            <td>₹${q.fitting.rate}/Door</td>
            <td><strong>${INR(q.fitting.amount)}</strong></td>
          </tr>
          <tr>
            <td>•</td>
            <td><b>Silicone Weather Sealant (Section 6.3)</b></td>
            <td>${q.sealant.perimeterFt} RFT Perimeter</td>
            <td>-</td>
            <td>${q.sealant.tubes} Tube(s)</td>
            <td>₹${q.sealant.rate}/Tube</td>
            <td><strong>${INR(q.sealant.amount)}</strong></td>
          </tr>
          ${(q.accessories || []).map((a, i) => `
            <tr>
              <td>A${i + 1}</td>
              <td><b>${esc(a.name)} (Optional Accessory)</b></td>
              <td>-</td>
              <td>-</td>
              <td>${a.qty}</td>
              <td>₹${a.rate}</td>
              <td><strong>${INR(a.amount)}</strong></td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <!-- Commercial Totals -->
      <div style="display:flex;justify-content:flex-end">
        <div style="width:340px;background:#f8fafc;border:1px solid var(--line);border-radius:8px;padding:12px">
          <div class="calc-row"><span>Commercial Subtotal:</span> <strong>${INR(q.subtotal)}</strong></div>
          ${q.discount > 0 ? `<div class="calc-row" style="color:var(--green)"><span>Discount Applied:</span> <strong>- ${INR(q.discount)}</strong></div>` : ''}
          <div class="calc-row"><span>Taxable Amount:</span> <strong>${INR(q.taxableAmount)}</strong></div>
          ${q.isGst ? `
            <div class="calc-row"><span>GST @ 18%:</span> <strong>${INR(q.gstAmount)}</strong></div>
          ` : ''}
          <div class="calc-row total" style="color:var(--navy);font-size:16px"><span>Grand Total:</span> <strong>${INR(q.grandTotal)}</strong></div>
        </div>
      </div>

      <!-- Technical Specifications (Section 8.1, 8.3) -->
      <div style="margin-top:20px">
        <div class="eyebrow" style="margin-bottom:6px">Technical Specifications</div>
        <table class="spec-table" style="background:#fff;border:1px solid #e2e8f0;border-radius:8px">
          <thead>
            <tr style="background:#f8fafc">
              <th style="width:35%">Parameter</th>
              <th>Specification Detail</th>
            </tr>
          </thead>
          <tbody>
            ${(q.techSpecs || []).map(s => `
              <tr>
                <td><b>${esc(s.name)}</b></td>
                <td>${esc(s.value)}</td>
              </tr>
            `).join('')}
            ${!q.isGst ? `
              <tr style="background:#fffbeb">
                <td><b>GST Treatment</b></td>
                <td><b style="color:#b45309">Extra 18% GST (Informational · Section 8.3)</b></td>
              </tr>
            ` : ''}
          </tbody>
        </table>
      </div>

      <!-- Standard Accessories Note -->
      ${(q.standardAccessories && q.standardAccessories.length > 0) ? `
        <div style="margin-top:16px;background:#fbfdff;border:1px solid #e2e8f0;border-radius:8px;padding:10px 14px">
          <div class="eyebrow">Standard Included Hardware (Informational · Section 7.3)</div>
          <div style="font-size:12px;color:var(--text);margin-top:4px">
            ${q.standardAccessories.map(a => `✔ ${esc(a.name)}`).join(' &nbsp; | &nbsp; ')}
          </div>
        </div>
      ` : ''}
    </div>
  `;

  modal(`Quotation Preview · ${esc(q.quoteNo)} (Rev ${q.rev})`, html, null, 'xlarge', `
    <button class="secondary" onclick="window.print()">🖨 Print / Save PDF</button>
    <button onclick="closeModal()">Close</button>
  `);
}

// Create Sales Order from Quotation (Section 8.6)
function createSalesOrderFromQuote(quoteId) {
  let d = db();
  let q = d.quotations.find(x => x.id === quoteId);
  if (!q) return;

  if (q.salesOrderId) {
    alert(`Sales Order (${q.salesOrderId}) has already been generated from this quotation revision.`);
    return;
  }

  let defaultSoId = `FD-${Date.now().toString().slice(-5)}`;
  let defaultDueDate = new Date(Date.now() + 21 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  let totalDoors = (q.items || []).reduce((acc, it) => acc + (it.qty || 1), 0);

  modal(`Create Sales Order from ${q.quoteNo} (Rev ${q.rev})`, `
    <div class="notice info">
      Creating official Sales Order from Quotation <b>${esc(q.quoteNo)} (Rev ${q.rev})</b> for customer <b>${esc(q.leadName)}</b>.
    </div>
    <div class="formgrid">
      ${input('Sales Order ID *', 'soId', defaultSoId)}
      ${input('Customer Name *', 'soCustomer', q.leadName)}
      ${input('Product *', 'soProduct', 'French Door')}
      ${input('Total Quantity *', 'soQty', totalDoors, 'number')}
      ${input('Final Commercial Amount (₹) *', 'soAmount', q.grandTotal, 'number')}
      ${input('Sales Order Due Date * (Section 9.6, 10.8)', 'soDueDate', defaultDueDate, 'date')}
    </div>
  `, () => {
    let soId = val('soId');
    let cust = val('soCustomer');
    let amount = parseFloat(val('soAmount')) || q.grandTotal;
    let dueDate = val('soDueDate');
    let qty = parseInt(val('soQty')) || 1;

    if (!soId || !cust || !dueDate) {
      alert('Please fill all mandatory Sales Order fields.');
      return false;
    }

    if (d.orders.some(o => o.id === soId)) {
      alert('A Sales Order with this ID already exists. Please use a unique ID.');
      return false;
    }

    let u = current();
    let order = {
      id: soId,
      customer: cust,
      leadId: q.leadId,
      quotationId: q.id,
      quotationRev: q.rev,
      product: val('soProduct'),
      qty: qty,
      amount: amount,
      amountHistory: [
        {
          amount: amount,
          revisedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
          revisedBy: u.first + ' ' + u.last,
          reason: `Created from Quotation ${q.quoteNo} (Rev ${q.rev})`
        }
      ],
      dueDate: dueDate,
      status: 'Order Booked',
      workItem: false,
      workOrder: null,
      completed: ['Design Completed'],
      current: 'Work Order',
      processHistory: [
        {
          process: 'Design Completed',
          completedBy: u.first + ' ' + u.last,
          userRole: u.role,
          timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
          notes: `Sales Order created from Quotation ${q.quoteNo}`
        }
      ]
    };

    // Mark quotation revision as converted to Sales Order
    q.salesOrderId = soId;
    q.status = 'Order Created';

    d.orders.unshift(order);
    save(d);
    quotations();
  });
}

// -------------------------------------------------------------
// SALES ORDERS & WORK ORDERS MODULE (Section 9, 10)
// -------------------------------------------------------------
function orders(tab = 'sales') {
  if (!allowed('orders')) return denied();
  let d = db();

  let body = `
    <div class="navtabs">
      <button class="tabbtn ${tab === 'sales' ? 'active' : ''}" onclick="orders('sales')">Sales Orders (${d.orders.length})</button>
      <button class="tabbtn ${tab === 'work' ? 'active' : ''}" onclick="orders('work')">Work Orders (${d.orders.filter(o => o.workItem).length})</button>
    </div>

    <div class="toolbar">
      ${tab === 'sales' ? `<button onclick="salesOrderForm()">＋ Create Sales Order</button>` : ''}
      <button class="secondary" onclick="createWorkOrderModal()">＋ Issue Work Order</button>
      <input class="search" placeholder="Search orders, customers, stages..." oninput="filterRows(this)">
    </div>

    ${tab === 'sales' ? `
      ${table(
        ['Order ID', 'Customer', 'Linked Quotation', 'Qty', 'Order Amount (₹)', 'Due Date', 'Work Order Status', 'Production Stage', 'Actions'],
        d.orders.map(o => `
          <tr>
            <td><b>${o.id}</b></td>
            <td><strong>${esc(o.customer)}</strong></td>
            <td>${o.quotationId ? `<a href="#" onclick="viewQuotationSheet(${o.quotationId});return false;" style="color:var(--blue);font-weight:bold">Q-${o.quotationId} (Rev ${o.quotationRev})</a>` : '<span class="muted">Direct</span>'}</td>
            <td>${o.qty}</td>
            <td><strong>${INR(o.amount)}</strong></td>
            <td><b>${esc(o.dueDate)}</b></td>
            <td>${badge(o.workItem ? 'Work Order Issued' : 'WO Pending')}</td>
            <td>${badge(o.current)}</td>
            <td>
              <div class="actions">
                <button class="secondary small" onclick="salesOrderForm('${o.id}')">Edit SO</button>
                <button class="secondary small" onclick="editSoAmount('${o.id}')">Edit Amount</button>
                <button class="secondary small" onclick="viewOrderStatus('${o.id}')">Status Timeline</button>
                ${isManagement() ? `<button class="danger small" onclick="deleteOrder('${o.id}')">Delete</button>` : ''}
              </div>
            </td>
          </tr>
        `).join('')
      )}
    ` : `
      ${table(
        ['Work Order Ref', 'Customer', 'Product & Qty', 'Lock Rail (Fixed)', 'Powder Coating', 'CAD Panel', 'Checklist Add-ons', 'Due Date (from SO)', 'Actions'],
        d.orders.filter(o => o.workItem && o.workOrder).map(o => {
          let wo = o.workOrder;
          let addonCount = wo.checklistAddons ? wo.checklistAddons.length : 0;
          return `
            <tr>
              <td><b>WO-${o.id}</b></td>
              <td><strong>${esc(o.customer)}</strong></td>
              <td>${esc(o.product)} (Qty ${o.qty})</td>
              <td><span class="badge blue">${esc(wo.lockRail || 'Fixed 1000mm')}</span></td>
              <td>${wo.powderCoatingSqFt || '-'} Sq. Ft.</td>
              <td><code>${esc(wo.cadPanel || 'Standard')}</code></td>
              <td>${addonCount > 0 ? `<span class="badge purple">${addonCount} Add-on(s)</span>` : '<span class="muted">None</span>'}</td>
              <td><b>${esc(o.dueDate)}</b></td>
              <td>
                <div class="actions">
                  <button class="secondary small" onclick="viewWorkOrderSheet('${o.id}')">View WO Sheet</button>
                  <button class="secondary small" onclick="editWorkOrder('${o.id}')">Edit WO Details</button>
                </div>
              </td>
            </tr>
          `;
        }).join('')
      )}
    `}
  `;

  shell('Order Management', 'SALES & PRODUCTION WORK ORDERS', body);
}

// Sales Order Form (Section 9 - Particulars removed, Due Date maintained)
function salesOrderForm(id = null) {
  let d = db();
  let x = id ? d.orders.find(a => a.id === id) : null;

  modal(id ? 'Edit Sales Order' : 'Create Sales Order', `
    <div class="formgrid">
      ${input('Sales Order ID *', 'so_id', x ? x.id : `FD-${Date.now().toString().slice(-5)}`, 'text', x ? 'readonly style="background:#f1f5f9"' : '')}
      ${input('Customer Name *', 'so_cust', x ? x.customer : '')}
      ${select('Product', 'so_prod', d.products.map(p => p.name), x ? x.product : 'French Door')}
      ${input('Quantity (No. of Doors) *', 'so_qty', x ? x.qty : 1, 'number', 'min="1"')}
      ${input('Sales Order Amount (₹) *', 'so_amt', x ? x.amount : 120000, 'number')}
      ${input('Sales Order Due Date * (Section 9.6)', 'so_due', x ? x.dueDate : new Date(Date.now() + 21 * 24 * 3600 * 1000).toISOString().slice(0, 10), 'date')}
    </div>
  `, () => {
    let orderId = val('so_id');
    let cust = val('so_cust');
    let amount = parseFloat(val('so_amt')) || 0;
    let dueDate = val('so_due');
    let qty = parseInt(val('so_qty')) || 1;

    if (!orderId || !cust || !dueDate) {
      alert('Please fill all mandatory fields.');
      return false;
    }

    let u = current();
    if (x) {
      if (x.amount !== amount) {
        x.amountHistory = x.amountHistory || [];
        x.amountHistory.push({
          amount: amount,
          revisedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
          revisedBy: u.first + ' ' + u.last,
          reason: 'Manual amount revision in Sales Order'
        });
      }
      x.customer = cust;
      x.product = val('so_prod');
      x.qty = qty;
      x.amount = amount;
      x.dueDate = dueDate;
      if (x.workOrder) x.workOrder.dueDate = dueDate; // Due Date synchronized!
    } else {
      let newOrder = {
        id: orderId,
        customer: cust,
        leadId: null,
        quotationId: null,
        quotationRev: 0,
        product: val('so_prod'),
        qty: qty,
        amount: amount,
        amountHistory: [{ amount, revisedAt: new Date().toISOString().slice(0, 16).replace('T', ' '), revisedBy: u.first + ' ' + u.last, reason: 'Direct SO Creation' }],
        dueDate: dueDate,
        status: 'Order Booked',
        workItem: false,
        workOrder: null,
        completed: ['Design Completed'],
        current: 'Work Order',
        processHistory: [{ process: 'Design Completed', completedBy: u.first + ' ' + u.last, userRole: u.role, timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '), notes: 'SO created' }]
      };
      d.orders.unshift(newOrder);
    }
    save(d);
    orders('sales');
  });
}

// Edit Sales Order Amount with Revision History (Section 9.2, 9.3)
function editSoAmount(id) {
  let d = db();
  let o = d.orders.find(x => x.id === id);
  if (!o) return;

  modal(`Revise Sales Order Amount · ${o.id}`, `
    <div class="notice info">
      <b>Customer:</b> ${esc(o.customer)} &nbsp;|&nbsp; <b>Current Amount:</b> ${INR(o.amount)}
    </div>
    <div class="formgrid">
      ${input('New Revised Amount (₹) *', 'revAmt', o.amount, 'number')}
      ${input('Revision Reason / Approval Note *', 'revReason', 'Commercial discount adjustment on approval')}
    </div>
    <div style="margin-top:14px">
      <strong>Amount Revision History (Section 9.3):</strong>
      <div style="margin-top:6px;max-height:160px;overflow:auto">
        ${(o.amountHistory || []).map((h, i) => `
          <div style="padding:6px 10px;background:#f8fafc;border-radius:6px;margin-bottom:4px;font-size:12px;display:flex;justify-content:space-between">
            <span><b>${INR(h.amount)}</b> · ${esc(h.reason || 'Revision')}</span>
            <span class="muted">${esc(h.revisedAt)} by ${esc(h.revisedBy)}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `, () => {
    let newAmt = parseFloat(val('revAmt'));
    let reason = val('revReason');
    if (!newAmt || newAmt <= 0 || !reason) {
      alert('Please enter a valid amount and revision reason.');
      return false;
    }

    let u = current();
    o.amountHistory = o.amountHistory || [];
    o.amountHistory.push({
      amount: newAmt,
      revisedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      revisedBy: u.first + ' ' + u.last,
      reason: reason
    });
    o.amount = newAmt;
    save(d);
    orders('sales');
  });
}

function deleteOrder(id) {
  if (!confirm(`Delete order ${id}? This cannot be undone.`)) return;
  let d = db();
  d.orders = d.orders.filter(x => x.id !== id);
  save(d);
  orders();
}

// Issue Work Order Modal (Section 10)
function createWorkOrderModal() {
  let d = db();
  let pendingOrders = d.orders.filter(o => !o.workItem);
  if (pendingOrders.length === 0) {
    alert('All current Sales Orders already have Work Orders issued.');
    return;
  }

  let addonAccessories = d.accessories.filter(a => a.isAddon && a.active);

  modal('Issue Production Work Order', `
    <div class="field">
      <label>Select Sales Order *</label>
      <select name="woOrderId" onchange="onWoOrderSelectChange(this.value)">
        ${pendingOrders.map(o => `<option value="${o.id}">${o.id} · ${esc(o.customer)} (Due: ${o.dueDate})</option>`).join('')}
      </select>
    </div>

    <div class="formgrid">
      <div class="field">
        <label>Due Date (Auto-Populated from Sales Order · Section 10.8)</label>
        <input type="date" id="woDueDateDisplay" value="${pendingOrders[0].dueDate}" disabled style="background:#f1f5f9;font-weight:bold">
      </div>
      ${input('Lock Rail (Fixed Field · Section 10.5) *', 'woLockRail', 'Fixed Lock Rail at 1000mm AFFL', 'text', 'readonly style="background:#f1f5f9;font-weight:600"')}
    </div>

    <div class="formgrid three" style="margin-top:10px">
      ${input('Powder Coating Sq. Ft. * (Section 10.2)', 'woPcArea', '84.0', 'number', 'step="0.1"')}
      ${input('CAD Panel Reference * (Section 10.2)', 'woCad', 'CAD-FD-2026-04A')}
      ${input('Holes Specification * (Section 10.2)', 'woHoles', '8 × M6 Tapped Holes')}
    </div>

    <!-- Checklist Add-on (Section 10.7) -->
    <div class="card" style="margin-top:14px;background:#fbfdff">
      <div class="eyebrow" style="margin-bottom:6px">Checklist Add-on (Only Add-on Accessories · Section 10.7)</div>
      <div class="checklist">
        ${addonAccessories.map(a => `
          <label class="checkitem">
            <input type="checkbox" name="woAddons" value="${a.id}">
            <span><b>${esc(a.name)}</b></span>
          </label>
        `).join('')}
      </div>
    </div>
  `, () => {
    let orderId = val('woOrderId');
    let o = d.orders.find(x => x.id === orderId);
    if (!o) return false;

    let pcArea = parseFloat(val('woPcArea')) || 0;
    let cad = val('woCad');
    let holes = val('woHoles');

    let selectedAddonIds = $$('[name="woAddons"]:checked').map(el => parseInt(el.value));
    let checklistAddons = d.accessories.filter(a => selectedAddonIds.includes(a.id)).map(a => ({
      id: a.id,
      name: a.name,
      qty: o.qty,
      completed: false
    }));

    let u = current();
    o.workItem = true;
    o.workOrder = {
      createdDate: new Date().toISOString().slice(0, 10),
      dueDate: o.dueDate, // Auto populated from Sales Order
      powderCoatingSqFt: pcArea,
      cadPanel: cad,
      holes: holes,
      lockRail: val('woLockRail') || 'Fixed Lock Rail at 1000mm AFFL',
      checklistAddons: checklistAddons,
      attachments: []
    };

    if (!o.completed.includes('Work Order Completed')) {
      o.completed.push('Work Order Completed');
    }
    o.current = 'Punching';
    o.processHistory.push({
      process: 'Work Order Completed',
      completedBy: u.first + ' ' + u.last,
      userRole: u.role,
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
      notes: 'Work order released for production'
    });

    save(d);
    orders('work');
  }, 'large');
}

window.onWoOrderSelectChange = function(orderId) {
  let d = db();
  let o = d.orders.find(x => x.id === orderId);
  if (o && $('#woDueDateDisplay')) {
    $('#woDueDateDisplay').value = o.dueDate;
  }
};

function editWorkOrder(id) {
  let d = db();
  let o = d.orders.find(x => x.id === id);
  if (!o || !o.workOrder) return;

  let wo = o.workOrder;
  let addonAccessories = d.accessories.filter(a => a.isAddon && a.active);
  let currentAddonIds = (wo.checklistAddons || []).map(a => a.id);

  modal(`Edit Work Order · WO-${o.id}`, `
    <div class="notice info">
      <b>Customer:</b> ${esc(o.customer)} &nbsp;|&nbsp; <b>Sales Order Due Date:</b> ${esc(o.dueDate)}
    </div>
    <div class="formgrid">
      <div class="field">
        <label>Due Date (Locked to Sales Order Due Date · Section 10.8)</label>
        <input type="date" value="${esc(o.dueDate)}" disabled style="background:#f1f5f9;font-weight:bold">
      </div>
      ${input('Lock Rail (Fixed Column · Section 10.5)', 'woLockRail', wo.lockRail || 'Fixed Lock Rail at 1000mm AFFL', 'text', 'readonly style="background:#f1f5f9"')}
    </div>
    <div class="formgrid three" style="margin-top:10px">
      ${input('Powder Coating Sq. Ft. *', 'woPcArea', wo.powderCoatingSqFt || '', 'number', 'step="0.1"')}
      ${input('CAD Panel Reference *', 'woCad', wo.cadPanel || '')}
      ${input('Holes Specification *', 'woHoles', wo.holes || '')}
    </div>
    <div class="card" style="margin-top:14px;background:#fbfdff">
      <div class="eyebrow" style="margin-bottom:6px">Checklist Add-on (Section 10.7)</div>
      <div class="checklist">
        ${addonAccessories.map(a => `
          <label class="checkitem">
            <input type="checkbox" name="woAddonsEdit" value="${a.id}" ${currentAddonIds.includes(a.id) ? 'checked' : ''}>
            <span><b>${esc(a.name)}</b></span>
          </label>
        `).join('')}
      </div>
    </div>
  `, () => {
    wo.powderCoatingSqFt = parseFloat(val('woPcArea')) || 0;
    wo.cadPanel = val('woCad');
    wo.holes = val('woHoles');

    let selectedAddonIds = $$('[name="woAddonsEdit"]:checked').map(el => parseInt(el.value));
    wo.checklistAddons = d.accessories.filter(a => selectedAddonIds.includes(a.id)).map(a => ({
      id: a.id,
      name: a.name,
      qty: o.qty,
      completed: false
    }));

    save(d);
    orders('work');
  }, 'large');
}

// Work Order Production Sheet View Modal (Section 10)
function viewWorkOrderSheet(id) {
  let d = db();
  let o = d.orders.find(x => x.id === id);
  if (!o || !o.workOrder) return;
  let wo = o.workOrder;

  let html = `
    <div class="quote-sheet">
      <div class="quote-header" style="border-bottom-color:var(--blue)">
        <div>
          <div class="quote-title">PRODUCTION WORK ORDER</div>
          <div class="muted">SATARA Fabrication Workshop Job Card</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:18px;font-weight:800;color:var(--navy)">WO-${o.id}</div>
          <div class="muted">Sales Order: <b>${o.id}</b></div>
          <div>Target Due Date: <b>${esc(o.dueDate)}</b></div>
        </div>
      </div>

      <div class="grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:16px">
        <div class="card" style="padding:12px;background:#f8fafc">
          <div class="muted" style="font-size:11px">CUSTOMER</div>
          <strong style="font-size:14px">${esc(o.customer)}</strong>
        </div>
        <div class="card" style="padding:12px;background:#f8fafc">
          <div class="muted" style="font-size:11px">PRODUCT & QUANTITY</div>
          <strong style="font-size:14px">${esc(o.product)} · Qty ${o.qty}</strong>
        </div>
        <div class="card" style="padding:12px;background:#f8fafc">
          <div class="muted" style="font-size:11px">CURRENT WORKSHOP STAGE</div>
          <strong style="font-size:14px">${badge(o.current)}</strong>
        </div>
      </div>

      <!-- Work Order Technical Specs -->
      <table style="margin-bottom:16px">
        <thead>
          <tr>
            <th>Technical Parameter</th>
            <th>Production Value / Specification</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><b>Lock Rail (Fixed Column · Section 10.5)</b></td>
            <td><strong style="color:var(--navy)">${esc(wo.lockRail || 'Fixed Lock Rail at 1000mm AFFL')}</strong></td>
          </tr>
          <tr>
            <td><b>CAD Panel Design (Section 10.2)</b></td>
            <td><code>${esc(wo.cadPanel || 'Standard French Door Panel')}</code></td>
          </tr>
          <tr>
            <td><b>Holes & Milling Specification (Section 10.2)</b></td>
            <td>${esc(wo.holes || 'Standard Fastener Holes')}</td>
          </tr>
          <tr>
            <td><b>Powder Coating Surface Area (Section 10.2)</b></td>
            <td><b>${wo.powderCoatingSqFt || '-'} Sq. Ft.</b></td>
          </tr>
          <tr>
            <td><b>Work Order Due Date (Section 10.8)</b></td>
            <td><b style="color:var(--red)">${esc(o.dueDate)}</b> (Inherited from Sales Order)</td>
          </tr>
        </tbody>
      </table>

      <!-- Checklist Add-on (Section 10.7) -->
      <div class="card" style="margin-top:14px;background:#fbfdff;border:1px solid #d8e0eb">
        <div class="eyebrow" style="margin-bottom:6px">Checklist Add-on (Section 10.7)</div>
        ${(wo.checklistAddons && wo.checklistAddons.length > 0) ? `
          <div class="checklist" style="margin-top:6px">
            ${wo.checklistAddons.map(a => `
              <div class="checkitem">
                <span>✔ <b>${esc(a.name)}</b> (Qty ${a.qty})</span>
              </div>
            `).join('')}
          </div>
        ` : '<div class="muted" style="font-size:12px">No checklist add-ons required for this order.</div>'}
      </div>

      <!-- Completed Production Stages Timeline -->
      <div style="margin-top:18px">
        <div class="eyebrow" style="margin-bottom:8px">Workshop Stage Audit Trail</div>
        <div class="timeline">
          ${(o.processHistory || []).map(p => `
            <div class="timeline-item">
              <div class="timeline-badge done">✓</div>
              <div class="timeline-content" style="padding:6px 12px">
                <div style="display:flex;justify-content:space-between">
                  <b>${esc(p.process)}</b>
                  <span class="timeline-time">${esc(p.timestamp)}</span>
                </div>
                <div style="font-size:11px;color:var(--muted)">Completed by: <b>${esc(p.completedBy)}</b> (${esc(p.userRole)})</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  modal(`Work Order Job Card · WO-${o.id}`, html, null, 'large', `
    <button class="secondary" onclick="window.print()">🖨 Print Job Card</button>
    <button onclick="closeModal()">Close</button>
  `);
}

function viewOrderStatus(id) {
  let d = db(), o = d.orders.find(x => x.id === id);
  if (!o) return;

  modal(`Order Lifecycle Status · ${o.id}`, `
    <div class="notice info">
      <b>Customer:</b> ${esc(o.customer)} · <b>Product:</b> ${esc(o.product)} · <b>Qty:</b> ${o.qty} · <b>Due Date:</b> ${esc(o.dueDate)}
    </div>
    
    <div style="margin-top:14px">
      ${WORKFLOW_SEQUENCE.map((p, idx) => {
        let isDone = o.completed.includes(p.name);
        let isCurrent = p.stage === o.current;
        let hist = (o.processHistory || []).find(h => h.process === p.name);

        return `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:${isDone ? '#f0fdf4' : isCurrent ? '#fef3c7' : '#f8fafc'};border:1px solid #e2e8f0;border-radius:8px;margin-bottom:6px">
            <div>
              <b>${idx + 1}. ${esc(p.name)}</b>
              ${hist ? `<div style="font-size:11px;color:var(--muted)">Done on ${esc(hist.timestamp)} by <b>${esc(hist.completedBy)}</b> (${esc(hist.userRole)})</div>` : ''}
            </div>
            <div>${badge(isDone ? 'Completed' : isCurrent ? 'In Progress' : 'Pending')}</div>
          </div>
        `;
      }).join('')}
    </div>
  `, null, '', `<button onclick="closeModal()">Close</button>`);
}

// -------------------------------------------------------------
// WORKSHOP BUCKETS & FORWARD-PROCESS PERMISSION ENGINE (Section 11)
// -------------------------------------------------------------
function workshop() {
  if (!allowed('workshop')) return denied();
  let d = db(), r = role(), u = current();
  let team = r.name;

  // Find index of team in workflow sequence
  let userTeamStages = WORKFLOW_SEQUENCE.filter(w => w.team === team);
  let userMaxStageSeq = isManagement() ? 999 : Math.max(...userTeamStages.map(s => s.id), -1);

  // Map orders to their current pending sequence index
  let visibleOrders = d.orders.filter(o => {
    if (isManagement() || team === 'Sales Team' || team === 'Field Worker') return true;
    if (!o.workItem) return false;
    return true;
  });

  let cards = visibleOrders.map(o => {
    // Find current pending process in sequence
    let currentStepIdx = WORKFLOW_SEQUENCE.findIndex(w => !o.completed.includes(w.name));
    let currentStep = currentStepIdx >= 0 ? WORKFLOW_SEQUENCE[currentStepIdx] : null;

    // FORWARD-PROCESS PERMISSION CHECK (Section 11):
    // A team assigned to the current process OR any subsequent (downstream) process can mark it completed!
    // Upstream teams cannot complete later stages.
    let canComplete = false;
    let actionLabel = '';

    if (currentStep) {
      if (isManagement()) {
        canComplete = true;
      } else {
        // Check if user's team is assigned to current step OR any downstream step
        canComplete = userTeamStages.some(s => s.id >= currentStep.id);
      }
      actionLabel = `Mark ${currentStep.stage} Completed`;
    }

    return `
      <div class="ordercard">
        <div style="display:flex;justify-content:space-between;align-items:flex-start">
          <div>
            <strong>${o.id}</strong>
            <small class="muted">${esc(o.customer)} · Qty ${o.qty}</small>
          </div>
          ${badge(currentStep ? o.current : 'All Stages Done')}
        </div>

        <div style="margin:8px 0;font-size:12px">
          <div>Due Date: <b>${esc(o.dueDate)}</b></div>
          <div>Pending Stage: <b style="color:var(--navy)">${currentStep ? esc(currentStep.name) : 'Completed'}</b></div>
          <div class="muted">Responsible: ${currentStep ? esc(currentStep.team) : 'Finished'}</div>
        </div>

        <div style="margin-top:10px;display:flex;gap:6px">
          ${currentStep ? `
            <button ${canComplete ? '' : 'disabled'} style="${canComplete ? '' : 'opacity:.45;cursor:not-allowed'}" onclick="completeWorkflowStage('${o.id}', '${currentStep.name}')">
              ${actionLabel}
            </button>
          ` : `
            <button class="success small" disabled>Order Production Complete</button>
          `}
          <button class="secondary small" onclick="viewWorkOrderSheet('${o.id}')">Job Card</button>
        </div>
      </div>
    `;
  }).join('');

  shell('Workshop Buckets', 'PRODUCTION WORK QUEUE', `
    <div class="notice">
      Signed in as <b>${esc(team)}</b>. 
      <b>Forward-Process Completion Rule (Section 11):</b> Your team can mark the current stage as completed if your team is responsible for the current process or any subsequent downstream process in the workflow.
    </div>

    <div class="grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:16px">
      <div class="card"><div class="muted">Active Work Orders</div><div class="stat">${visibleOrders.length}</div></div>
      <div class="card"><div class="muted">In Progress</div><div class="stat">${visibleOrders.filter(o => o.current !== 'Dispatched' && o.current !== 'Installation').length}</div></div>
      <div class="card"><div class="muted">My Team Role</div><div class="stat" style="font-size:18px;margin-top:12px">${esc(team)}</div></div>
    </div>

    <div class="bucketgrid">
      ${cards || '<div class="card empty">No production orders available in your queue.</div>'}
    </div>
  `);
}

function completeWorkflowStage(orderId, processName) {
  let d = db();
  let o = d.orders.find(x => x.id === orderId);
  if (!o) return;

  let u = current();
  let r = role();

  // Find step in workflow
  let step = WORKFLOW_SEQUENCE.find(w => w.name === processName);
  if (!step) return;

  // Backend permission check (Section 11)
  let userTeamStages = WORKFLOW_SEQUENCE.filter(w => w.team === r.name);
  let isAllowed = isManagement() || userTeamStages.some(s => s.id >= step.id);

  if (!isAllowed) {
    alert(`Permission Denied: Your team (${r.name}) cannot complete downstream process "${processName}". An upstream team cannot complete later processes.`);
    return;
  }

  // Record audit trail
  if (!o.completed.includes(processName)) {
    o.completed.push(processName);
  }

  o.processHistory = o.processHistory || [];
  o.processHistory.push({
    process: processName,
    completedBy: `${u.first} ${u.last}`,
    userRole: r.name,
    timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
    notes: `Stage marked completed by ${r.name}`
  });

  // Advance current stage
  let nextStep = WORKFLOW_SEQUENCE.find(w => !o.completed.includes(w.name));
  o.current = nextStep ? nextStep.stage : 'Dispatched';

  save(d);
  workshop();
}

// -------------------------------------------------------------
// MANAGE CONFIGURATION MODULE (Section 5, 7, 8)
// -------------------------------------------------------------
function manage() {
  if (!allowed('manage')) return denied();
  let d = db(), tab = (location.hash || '#users').slice(1);
  let body = '';

  if (tab === 'users') {
    body = `
      <div class="toolbar"><button onclick="userForm()">＋ Create User</button></div>
      ${table(
        ['Name', 'Username / Mobile', 'Email', 'Role', 'Status', 'Actions'],
        d.users.map(x => `
          <tr>
            <td><b>${esc(x.first + ' ' + x.last)}</b></td>
            <td>${esc(x.username)}</td>
            <td>${esc(x.email)}</td>
            <td>${esc(x.role)}</td>
            <td>${badge(x.active ? 'Active' : 'Inactive')}</td>
            <td>
              <div class="actions">
                <button class="secondary small" onclick="userForm(${x.id})">Edit</button>
                <button class="danger small" onclick="toggleUser(${x.id})">${x.active ? 'Deactivate' : 'Activate'}</button>
              </div>
            </td>
          </tr>
        `).join('')
      )}
    `;
  } else if (tab === 'roles') {
    body = `
      <div class="toolbar"><button onclick="roleForm()">＋ Create Role</button></div>
      ${table(
        ['Role', 'Allowed Operations', 'Status', 'Actions'],
        d.roles.map(x => `
          <tr>
            <td><b>${esc(x.name)}</b></td>
            <td>${x.ops.map(o => o[0].toUpperCase() + o.slice(1)).join(', ')}</td>
            <td>${badge(x.active ? 'Active' : 'Inactive')}</td>
            <td>
              <div class="actions">
                <button class="secondary small" onclick="roleForm(${x.id})">Edit</button>
                <button class="danger small" onclick="toggleRole(${x.id})">${x.active ? 'Deactivate' : 'Activate'}</button>
              </div>
            </td>
          </tr>
        `).join('')
      )}
    `;
  } else if (tab === 'rates') {
    body = manageRates();
  } else if (tab === 'accessories') {
    body = manageAccessories();
  } else if (tab === 'techspecs') {
    body = manageTechSpecs();
  } else if (tab === 'products') {
    body = `
      <div class="toolbar"><button onclick="productForm()">＋ Create Product</button></div>
      ${table(
        ['Product Name', 'Description', 'Actions'],
        d.products.map(x => `
          <tr>
            <td><b>${esc(x.name)}</b></td>
            <td>${esc(x.description)}</td>
            <td>
              <div class="actions">
                <button class="secondary small" onclick="productForm(${x.id})">Edit</button>
                <button class="danger small" onclick="del('products', ${x.id})">Delete</button>
              </div>
            </td>
          </tr>
        `).join('')
      )}
    `;
  } else if (tab === 'processes') {
    body = `
      <div class="toolbar"><button onclick="processForm()">＋ Create Process</button></div>
      ${table(
        ['Sequence', 'Process Name', 'Stage', 'Responsible Team', 'Status', 'Actions'],
        d.processes.map(x => `
          <tr>
            <td>${x.seq}</td>
            <td><b>${esc(x.name)}</b></td>
            <td>${esc(x.stage || '-')}</td>
            <td>${esc(x.team || '-')}</td>
            <td>${badge(x.active ? 'Active' : 'Inactive')}</td>
            <td>
              <div class="actions">
                <button class="secondary small" onclick="processForm(${x.id})">Edit</button>
                <button class="danger small" onclick="del('processes', ${x.id})">Delete</button>
              </div>
            </td>
          </tr>
        `).join('')
      )}
    `;
  } else if (tab === 'mapping') {
    body = `
      <div class="toolbar"><button onclick="mappingForm()">＋ Add Process to Product</button></div>
      ${table(
        ['Product', 'Sequence', 'Process'],
        d.mappings.map(m => {
          let p = d.products.find(x => x.id === m.productId), pr = d.processes.find(x => x.id === m.processId);
          return p && pr ? `<tr><td>${esc(p.name)}</td><td>${pr.seq}</td><td>${esc(pr.name)}</td></tr>` : '';
        }).join('')
      )}
    `;
  }

  let tabLabels = {
    users: 'Users',
    roles: 'Roles',
    rates: 'Rate Sheet Master',
    accessories: 'Accessories Master',
    techspecs: 'Tech Specs Master',
    products: 'Products',
    processes: 'Process',
    mapping: 'Product-Process Mapping'
  };

  shell('Manage · ' + (tabLabels[tab] || 'Manage'), 'SYSTEM CONFIGURATION', `
    <div class="toolbar">
      ${Object.keys(tabLabels).map(t => `<a class="badge ${tab === t ? 'green' : ''}" href="manage.html#${t}">${tabLabels[t]}</a>`).join('')}
    </div>
    ${body}
  `);
}

function userForm(id) {
  let d = db(), x = d.users.find(a => a.id === id) || {};
  modal(id ? 'Edit User' : 'Create User', `
    <div class="formgrid">
      ${input('First Name', 'first', x.first)}
      ${input('Last Name', 'last', x.last)}
      ${input('Mobile Number / Username', 'username', x.username)}
      ${input('Password', 'password', x.password || '', 'text')}
      ${input('Email ID', 'email', x.email, 'email')}
      ${select('Role', 'role', d.roles.filter(r => r.active).map(r => r.name), x.role || 'Management')}
    </div>
  `, () => {
    let u = {
      id: id || Date.now(),
      first: val('first'),
      last: val('last'),
      username: val('username'),
      password: val('password'),
      email: val('email'),
      role: val('role'),
      active: x.active ?? true
    };
    if (id) d.users = d.users.map(a => a.id === id ? u : a);
    else d.users.push(u);
    save(d);
    manage();
  });
}

function roleForm(id) {
  let d = db(), x = d.roles.find(a => a.id === id) || {};
  let ops = [
    ['dashboard', 'Dashboard'],
    ['manage', 'Manage'],
    ['leads', 'Lead Management'],
    ['quotations', 'Quotation Management'],
    ['orders', 'Order Management'],
    ['workshop', 'Workshop Buckets']
  ];
  modal(id ? 'Edit Role' : 'Create Role', `
    ${input('Role Name', 'name', x.name)}
    <div class="field">
      <label>Allowed Operations</label>
      <div class="checklist">
        ${ops.map(([k, l]) => `<label class="checkitem"><input type="checkbox" name="op" value="${k}" ${(x.ops || []).includes(k) ? 'checked' : ''}> ${l}</label>`).join('')}
      </div>
    </div>
  `, () => {
    let r = {
      id: id || Date.now(),
      name: val('name'),
      ops: $$('#modalcontent [name="op"]:checked').map(a => a.value),
      active: x.active ?? true
    };
    if (id) d.roles = d.roles.map(a => a.id === id ? r : a);
    else d.roles.push(r);
    save(d);
    manage();
  });
}

function productForm(id) {
  let d = db(), x = d.products.find(a => a.id === id) || {};
  modal(id ? 'Edit Product' : 'Create Product', input('Product Name', 'name', x.name) + `
    <div class="field"><label>Product Description</label><textarea name="description">${esc(x.description || '')}</textarea></div>
  `, () => {
    let p = { id: id || Date.now(), name: val('name'), description: val('description') };
    if (id) d.products = d.products.map(a => a.id === id ? p : a);
    else d.products.push(p);
    save(d);
    manage();
  });
}

function processForm(id) {
  let d = db(), x = d.processes.find(a => a.id === id) || {};
  modal(id ? 'Edit Process' : 'Create Process', `
    <div class="formgrid">
      ${input('Process Name', 'name', x.name)}
      ${input('Sequence Number', 'seq', x.seq || d.processes.length + 1, 'number')}
      ${input('Stage Label', 'stage', x.stage || '')}
      ${input('Responsible Team', 'team', x.team || '')}
    </div>
  `, () => {
    let p = {
      id: id || Date.now(),
      name: val('name'),
      seq: +val('seq'),
      stage: val('stage'),
      team: val('team'),
      active: x.active ?? true
    };
    if (id) d.processes = d.processes.map(a => a.id === id ? p : a);
    else d.processes.push(p);
    d.processes.sort((a, b) => a.seq - b.seq);
    save(d);
    manage();
  });
}

function mappingForm() {
  let d = db();
  modal('Add Process to Product', select('Product', 'product', d.products.map(x => x.name)) + select('Process', 'process', d.processes.map(x => x.name)), () => {
    let p = d.products.find(x => x.name === val('product')), pr = d.processes.find(x => x.name === val('process'));
    if (!d.mappings.some(m => m.productId === p.id && m.processId === pr.id)) d.mappings.push({ productId: p.id, processId: pr.id });
    save(d);
    manage();
  });
}

function toggleUser(id) {
  let d = db();
  let x = d.users.find(a => a.id === id);
  if (x) {
    x.active = !x.active;
    save(d);
    manage();
  }
}

function toggleRole(id) {
  let d = db();
  let x = d.roles.find(a => a.id === id);
  if (x) {
    x.active = !x.active;
    save(d);
    manage();
  }
}

function del(k, id) {
  if (!confirm('Delete this record?')) return;
  let d = db();
  d[k] = d[k].filter(x => x.id !== id);
  save(d);
  manage();
}

// -------------------------------------------------------------
// APP INITIALIZATION
// -------------------------------------------------------------
function init() {
  if (page() === 'login') return;
  if (!current()) {
    location.href = 'index.html';
    return;
  }
  window.addEventListener('hashchange', () => {
    if (page() === 'manage') manage();
  });
  ({ dashboard, manage, leads, quotations, orders, workshop }[page()] || dashboard)();
}

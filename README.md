# SHALGAR FABRICATION - Workshop Management System (static prototype)

Frontend-only ERP prototype for a small French-door fabrication workshop. HTML5 + CSS3 + vanilla JavaScript. No backend, no npm, no internet needed.

## Run
1. Extract the ZIP.
2. Open `index.html` in a modern browser (Chrome, Edge, Firefox, Safari). A local static server is optional.
3. Log in with a demo account below. Seeded data appears immediately.

## Demo credentials
| Role | Username | Password |
|---|---|---|
| Management (administrator) | `admin` | `Admin` |
| Sales Team | `9890100002` | `Demo@123` |
| Field Worker | `9890100003` | `Demo@123` |
| Design Team | `9890100004` | `Demo@123` |
| Punching Team | `9890100005` | `Demo@123` |
| Bending Team | `9890100006` | `Demo@123` |
| Fitting Team | `9890100007` | `Demo@123` |
| Full Welding Team | `9890100008` | `Demo@123` |
| Powder Coating Team | `9890100009` | `Demo@123` |
| Glass Fitting Team | `9890100010` | `Demo@123` |
| Delivery Team | `9890100011` | `Demo@123` |
| Installation Team | `9890100012` | `Demo@123` |
| Punching Team (inactive - login is rejected) | `9890100099` | `Demo@123` |

The login page also lists these with a "Use" button.

## Suggested demo script (Punching to Bending handoff)
1. Log in as `9890100005` (Punching). Only SO-301 is waiting. Tap **Mark Punching Completed** and confirm.
2. Log out, log in as `9890100006` (Bending). SO-301 now appears next to SO-302. Tap **Mark Bending Completed**.
3. Log in as `admin` and open *Order Management > Check Order Status* to see start/completion timestamps for each stage.
4. Powder coating: SO-303 is at the vendor (Out recorded). Log in as `9890100009` and tap **Mark Powder Coating In**; Glass Fitting then sees SO-303.
5. Sales order SO-305 has no Work Order, so no shop team sees it. Create the Work Order and mark it completed to release it.

## What is included
Login, role-based menu, Dashboard, Users, Roles (granular permissions, deactivate/reactivate), Products, Process master, Product-Process mapping (add/reorder/remove, duplicate prevention), Leads (create/edit/delete/measurement + print sheet), Quotations (generate/revise with revision history/delete/print), Sales Orders (create from quotation/edit/delete/print), Work Orders (create/edit/delete/complete/print), Order Status (check and update, hold/rework), and the Workshop "My Work Queue" with large mobile cards.

Process model: the Process Master holds one record per stage (no "Started"/"Completed" duplicates). Each order carries its own tracking records with `status` (Pending / Started / Completed / On Hold / Rework Required), `startedAt` and `completedAt`. Completing a stage that was never started sets both timestamps together. Powder Coating Out stores vendor and sent time; Powder Coating In stores receipt time.

## Reset demo data
Login page > **Reset demo data**, or clear site data for the page in the browser. Data is stored in `localStorage` (key `SHALGAR_fab_erp_demo_v1`); the login session in `sessionStorage`.

## Assumptions (documented, no clarifying questions asked)
- Reference files used: `Sales Order.jpg` (field list: party, GST no., contact, builders, size, quantity, colour, glass, shutter, ventilation/mosquito window, mortise lock, S.S. 304 bottom, 1 V.B., 2 V.B., collapsible mosquito mesh, transport, total/advance/remaining, delivery date), `Work Item Format.jpg` (door list, check list, accessories, powder-coating and material-ready dates) and `Sample Quotation.pdf` (items, accessories, payment terms, notes, technical specification, terms and conditions, bank details).
- The reference documents belong to a different company; all names, addresses, bank details, GSTIN and phone numbers here are fictional demo values under the SHALGAR FABRICATION brand. Handwriting in the photos was only partly legible, so some work-order columns are best-effort.
- Quotation amount = rounded-up width x rounded-up height (sq ft) x qty x rate (default demo rate Rs 540/sq ft), matching the "multiples of 1 foot" note in the sample.
- Extra stages added after Glass Fitting: Quality Inspection Completed, Ready for Dispatch, Dispatched, Installation Completed. All 13 required stages are kept unchanged.
- Delivery Team actions: *Mark Ready for Dispatch* then *Mark Dispatched*; Installation Team: *Mark Installation Completed*. "Quality Inspection Completed" is a Management action.
- Design Team completes "Design Completed"; the Work Order can be marked completed only after design is done.
- Shop teams see an order only when its Work Order is created and completed, and all earlier stages are completed.

## Limitations (important)
- Authentication, roles and permissions are **demo only**: passwords are stored in plain text in the browser, checks run in JavaScript and can be bypassed.
- Data lives only in this browser profile; it is not shared across devices or users.
- No file uploads, email/SMS, payments or real PDF generation (use the browser's Print / Save as PDF).

## File layout
`index.html` (login) and one HTML file per screen; `assets/css/styles.css`; `assets/js/core.js` (data store, auth, process engine), `seed.js` (demo data), `ui.js` (shared shell/components), `pg-*.js` (page logic); `assets/img/logo.svg`.

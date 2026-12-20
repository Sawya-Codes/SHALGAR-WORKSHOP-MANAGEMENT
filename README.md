# SATARA Fabrication – French Door ERP Demo

A comprehensive browser-only ERP prototype for French Door Fabrication with client-side persistence, role-based workflows, and detailed commercial & production lifecycle management.

## Run
1. Open `index.html` in any modern desktop, tablet, or mobile browser.
2. Login using one of the demo accounts below.

## Demo Accounts
- **Management (Full Access & Master Setup):** `admin` / `Admin`
- **Punching Team:** `pankaj` / `1234`
- **Bending Team:** `rohit` / `1234`
- **Sales Team:** `sneha` / `1234`

---

## Key Modules & Enhancements

### 1. Leads Management
- **Reference Details:** Optional Reference Name and boolean "Reference Fees Applicable" flag.
- **Quotation Warning:** If Reference Fees are applicable, an informative warning notice is displayed during quotation preparation.
- **Address & Google Maps:** Separate Site Address and Google Maps Location URL with clickable map link and validation.
- **Deactivation Permissions:** Only Management users can deactivate/delete leads (soft delete preserving history).

### 2. Measurement Module & History
- **Measurement Type:** Mandatory selection between *Tentative Measurement* and *Final Measurement*.
- **Row-Specific Units:** Every measurement row supports independent unit selection (MM, Inches, Feet).
- **Auto-Recorded Submitter:** Logged-in user and timestamp are recorded automatically without manual override.
- **Take Measurement View:** Filtered list of leads with pending measurement activities.
- **History & Attachments:** Complete revision history (never overwrites previous entries) with categorized attachments (A. Measurement Sheets, B. Site Photos with client-side image compression and preview lightbox).

### 3. Rate Sheet Master (New Module)
- Central commercial rate repository (`manage.html#rates`).
- Seeded with sample rates: SS Bottom (₹250/RFT), Sealant Tube (₹350/Tube), Fitting Charges (₹500/Door), Additional Fitting (₹100/Door), Base Fabrication (₹1800/Sq. Ft.).
- Full CRUD, rate history tracking, and Management-only editing permissions.

### 4. Quotation Calculation Engine
- **SS Bottom Calculation:** Applied strictly to door width in running feet (`Width in Ft × SS Bottom Rate`). Height is never used.
- **Fitting Charges:** Calculated on a per-door basis (`Doors × Fitting Rate`). Distance field removed.
- **Sealant Charges:** Calculated on perimeter running feet (`2 × (Width + Height)`), divided by 21 RFT per tube, always rounded **UP** to next whole tube (`Ceiling(Perimeter / 21) × Sealant Rate`).
- **GST vs Non-GST Quotation:**
  - *GST Quotation:* Commercial 18% GST added to summary. GST row removed from Technical Specifications.
  - *Non-GST Quotation:* No tax added to total. Informational row `"Extra 18% GST"` automatically added to specifications.
- **Measurement Selection:** Explicit selection of any historical measurement record.
- **Quotation History & Revisions:** Revision tracking (R0, R1, etc.) without overwriting earlier versions.
- **Sales Order Generation:** Any eligible quotation revision can generate a Sales Order, linking and highlighting the selected revision.

### 5. Accessories Master & Standard Hardware
- Item CRUD with Standard Accessory flag (`isStandard`) and Add-on flag (`isAddon`).
- Standard accessories are informational by default with options to charge.
- Quotation-specific rate overrides stored alongside standard rates.

### 6. Technical Specifications Master
- Central specification master with display order and standard flags (`manage.html#techspecs`).
- Separated from accessories and commercial tax fields.

### 7. Sales Order & Work Order Enhancements
- **Sales Order:** Particulars field removed; amounts editable with audit history; Due Date maintained here and synchronized to Work Order.
- **Work Order Fields:** Fixed Lock Rail column, Powder Coating Sq. Ft., CAD Panel reference, Holes specification.
- **Checklist Add-on:** Populated exclusively from accessories marked as Add-on in Accessories Master.
- **Redundant Fields Removed:** Removed separate manual employee fields and redundant coating dates (tracked via workflow).

### 8. Production Process – Forward-Process Completion Permissions
- Forward-process permission engine: A team assigned to the current process or any subsequent (downstream) process in the workflow sequence can mark the current process as completed.
- Upstream teams cannot complete later processes.
- Management/Admin role can complete or bypass any stage.
- Comprehensive audit trail recording completing user, role, and exact timestamp.

---

## Architecture & Storage
- Stored in browser `localStorage` (`xyzFabDemo`) with auto-migration schema versioning.
- Session stored in `sessionStorage` (`xyzUser`).
- Responsive layout supporting Desktop, Tablet, and Mobile viewport sizes.

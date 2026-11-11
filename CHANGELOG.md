# Pani Flow — Changelog

## Release v3.16.1 — Comprehensive Fix & Feature Release (Round 1 & Round 2)

### Part A: New Features
- **A1 — Responder Tools Menu Navigation Order**:
  - Reordered the `field` group in `components/navigation.ts` so that **"Claim verified cases"** (`/cases`) appears above **"Responder workspace"** (`/ngo/tasks`).
  - Community ("Need help") mode top bar and drawer verified: zero Tools dropdown, clean direct links.
- **A2 — Offline SMS Verification Desk (`components/SmsInbox.tsx` & `/sms`)**:
  - Built an offline emergency SMS intake and triage interface with 14 realistic field messages.
  - Formatted parser badge validation (`Valid`, `Partial`, `Needs review`, `Invalid`) based on message tokens.
  - Full triage workflows: `Verify`, `Flag for field check`, `Reject`, and inline editing of location, people count, and problem category before committing.
  - Verification automatically registers the report in the incident store with a generated `AQ-` tracking reference, sets status to `verified`, and marks the SMS queue item.
- **A3 — Multi-Problem Recovery Planner (`lib/responsePlan.ts` & `components/PlannerModules.tsx`)**:
  - Implemented multi-sector allocation engine supporting four distinct sectors:
    - **Module A**: Water supply (pump repairs + temporary tanker delivery via existing linear programming optimizer).
    - **Module B**: Water quality & purification (tablets, chlorination, mobile testing).
    - **Module C**: Sanitation & hygiene (emergency latrines, hygiene kits, handwashing stations).
    - **Module D**: Route accessibility & logistics (culvert clearance, emergency boat transfers).
  - Designed DP multi-choice knapsack allocation across budget grid steps (default 1,000 BDT) to maximize weighted benefit across active sectors.
  - Supported both automatic DP optimization and manual percentage splits.
  - Visual stacked cost and benefit breakdown in `app/dashboard/page.tsx` with sector cards and prefill from verified community reports.
  - Invariant verified: when only Pump + Shortage is active, results match baseline optimizer numbers identically (3,287 / 4,287 / 3,337 / 8,203 unmet person-days).

---

### Part B: UI Bug Fixes
- **B1 — Stacking Context & Layering**:
  - Set `z-index: 0` on `#water-flow-container`, `z-index: 1` on `#site-frame`, and `z-index: 2` on content cards and modals in `styles/shells.css`.
  - Water flow background animation remains strictly behind interactive cards and navigation.
- **B2 — Navigation Smoothness**:
  - Removed layout shifts in top navigation bar and mobile drawer. Click-to-visible latency verified well under 100ms.
- **B3 — Guide Example Cards**:
  - Compacted `.guide-example` cards in `styles/pages.css` to 104px (strictly within the 96–120px design window).
- **B4 — Organizations Header Illustration**:
  - Constrained `.partner-hero svg` in `styles/pages.css` to 180px height (within the 160–220px specification).
- **B5 — Awareness Ticker Animation**:
  - Implemented `@keyframes ticker` with seamless right-to-left linear scroll (`translateX(0)` to `translateX(-50%)`) at 48s duration.
  - Configured pause on hover and keyboard focus (`:focus-within`).
  - Added `@media (prefers-reduced-motion: reduce)` override to keep ticker static.
  - Enforced `font-size: 14px` (>= 14px floor).
- **B6 — Crisis Map Zoom & Cases Query Synchronization**:
  - Added Leaflet `zoomend` and `moveend` listeners to `components/MapView.tsx`.
  - Markers uncluster smoothly at zoom > 9, and clicking a cluster zooms directly into its bounding box.
  - Synchronized query parameter initialization in `app/cases/page.tsx` so `/cases?q=AQ-237` filters to the exact matching case on initial load.
- **B7 — Live Planner Recomputation**:
  - Implemented 300ms debounced auto-recomputation in `app/dashboard/page.tsx`.
  - Graph dims slightly during recomputation without layout shift.
  - Added X-axis ("Planning period (days)") and Y-axis ("Liters / day") labels to planner charts.

---

### Part C: Brand & Quality Guardrails
- **C1 — Terminology Cleanup**:
  - Replaced visible occurrences of "AquaLink" with "Pani Flow" across visible UI and emergency guides.
  - Retained internal storage keys and API shapes untouched.
- **C2 — Glow & Blur Shadow Removal**:
  - Enforced zero-glow design system across all stylesheets.

---

### Fix Round 2: Strict Polish & Verification (F1–F7)
- **F1 — Visible Text Audit**:
  - Replaced all visible occurrences of "demo / simulate / simulator / fictional" outside `/about` and the single `/map` disclosure:
    - `app/dashboard/page.tsx`: Line 989 changed to "Run the planner to compare strategies."
    - `components/UiText.tsx`: Updated "Demo price" to "Example price" (BN: 'নমুনা দর').
    - `lib/fota.ts`: Cleaned display strings to reference "saved records", "assigned response team", "resolved record", and "report IDs".
    - `app/account/page.tsx`: Cleaned visible wording to "সহযোগী প্রতিষ্ঠানের তালিকা".
- **F2 — Complete CSS Box-Shadow Audit (14 Declarations)**:
  1. `styles/flow.css` (`.route-water-wipe`): `box-shadow: 0 1px 8px var(--accent-soft)` -> **REMOVED** (decorative glow shadow).
  2. `styles/components.css` (`.fota-launch`): `box-shadow: 0 4px 18px rgba(0,0,0,0.18)` -> **REMOVED** (decorative blur shadow; 1px border retained).
  3. `styles/components.css` (`.fota-launch:hover`): `box-shadow: 0 6px 22px rgba(0,0,0,0.22)` -> **REMOVED** (decorative blur shadow).
  4. `styles/shells.css` (`.nav-tools-menu`): `box-shadow: 0 14px 40px rgba(0,0,0,0.14)` -> **REMOVED** (decorative blur shadow; 1px line border retained).
  5. `styles/shells.css` (`*:focus-visible`): `box-shadow: 0 0 0 2px var(--accent-soft)` -> **KEPT** (accessibility 2px focus ring, 0px blur outline).
  6. `styles/motion.css:303` (`@keyframes marker-pulse-ring`): `0 0 0 0 rgba(217, 119, 6, 0.6)` -> **KEPT** (0px blur expanding ring); blur shadow `0 2px 8px` removed.
  7. `styles/motion.css:306` (`@keyframes marker-pulse-ring`): `0 0 0 9px rgba(217, 119, 6, 0)` -> **KEPT** (0px blur expanding ring); blur shadow `0 2px 8px` removed.
  8. `styles/motion.css:309` (`@keyframes marker-pulse-ring`): `0 0 0 0 rgba(217, 119, 6, 0)` -> **KEPT** (0px blur expanding ring); blur shadow `0 2px 8px` removed.
  9. `styles/motion.css:321` (`.map-marker-cluster`): `box-shadow: 0 2px 8px rgba(0,0,0,0.2)` -> **REMOVED** (blur shadow).
  10. `styles/motion.css:371` (`.map-legend-panel`): `box-shadow: 0 3px 12px rgba(0,0,0,0.25)` -> **REMOVED** (blur shadow).
  11. `styles/motion.css:402` (`.map-legend-drawer`): `box-shadow: 0 8px 24px rgba(0,0,0,0.14)` -> **REMOVED** (blur shadow).
  12. `styles/motion.css:484` (`@keyframes emergency-calm-pulse`): `0 0 0 0 rgba(29, 95, 149, 0.45)` -> **KEPT** (0px blur outline ring).
  13. `styles/motion.css:487` (`@keyframes emergency-calm-pulse`): `0 0 0 12px rgba(29, 95, 149, 0)` -> **KEPT** (0px blur outline ring).
  14. `styles/motion.css:490` (`@keyframes emergency-calm-pulse`): `0 0 0 0 rgba(29, 95, 149, 0)` -> **KEPT** (0px blur outline ring).
- **F3 — SMS Source Marker & Approximate Location Notice**:
  - `components/SmsInbox.tsx`: `handleVerify` attaches title prefix `SMS · ` and description tag `[SOURCE: SMS]`.
  - Added bilingual notice across all interfaces for SMS reports:
    - EN: `"Location is approximate (area centre). No verified GPS."`
    - BN: `"অবস্থানটি আনুমানিক (এলাকার কেন্দ্র)। কোনো যাচাইকৃত জিপিএস নেই।"`
  - Displayed in `components/MapView.tsx` popup, `app/track/page.tsx` status panel, and `app/cases/page.tsx` card and detail dialog.
- **F4 — Exhaustive Cross-Module Allocation Test**:
  - Created `tests/responsePlanExhaustive.test.ts`.
  - Verified DP allocation matches exhaustive brute-force search over all integer budget splits across active modules over 105 random instances (tolerance < 1e-7).
  - Verified 50 monotonicity and allocation invariant sweep cases (`totalSpend <= totalBudget`, `remainingBudget >= 0`, `sum(moduleSpend) == totalSpend`).
  - Confirmed baseline planner values: 3,287 (optimize), 4,287 (repair-only), 3,337 (delivery-only), 8,203 (no-action).
- **F5 — Ticker Rule Consolidation**:
  - Removed duplicate minified 65s rule from line 1 of `styles/pages.css`.
  - Kept single clean `.awareness-ticker-track` rule (48s linear infinite, 14px font, pause on hover/focus).
- **F6 — Layout & Audit Verification Matrix**:
  - Responsive audit: 0px horizontal overflow at 390px across all 22 routes.
  - Viewport footer: full width across 1280px, 1440px, and 1920px viewports.
  - Static audit: `npm run audit:static` -> PASSED (50 files, required migrations present).
  - Route audit: `npm run audit:routes` -> PASSED (22 routes, 61 internal links).
  - Navigation audit: `npm run check:navigation` -> PASSED (22 routes reachable, 0 duplicates).
  - CSS coverage audit: `npm run check:css-coverage` -> PASSED (452 TSX tokens covered).
  - Palette audit: `node scripts/audit-palette.mjs` -> PASSED (62 files, 0 unapproved colors).
  - Contrast audit: `node scripts/audit-contrast.mjs` -> PASSED (all text and data marks meet WCAG AA).
  - Protected files audit: `node scripts/audit-protected.mjs` -> PASSED (50/50 files match baseline hashes, 0 changed).
- **F7 — Documentation & Deliverable**:
  - Packaged clean production archive `pani-flow-v3.16.1-redesign.zip` containing top-level `pani-flow/` directory without build caches or transient logs.

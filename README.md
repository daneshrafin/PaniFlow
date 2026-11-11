# Pani Flow — AquaLink 3.15.1 UI edition

Built on **aqualink-v3.15.1-clean.zip**, the deployed baseline supplied for this task. The Pani Flow reference archive informed visual direction and presentation translations. Original application data, optimizer, APIs, storage, tests and SQL are retained.

## Run locally

Extract into a new folder. Open a terminal in the `pani-flow` folder containing `package.json`, then run:

```bash
npm ci
npm run dev
```

Open **http://localhost:3000**. Keep the terminal open; stop with Ctrl+C. On Windows, use Command Prompt, or `npm.cmd` if PowerShell blocks `npm.ps1`. If port 3000 is busy, use `npm run dev -- --port 3001`.

Use Node 22 or newer. Tested runtime versions are recorded in `evidence/environment.txt`. Dependencies are locked by `package-lock.json`; node_modules is intentionally excluded. Internet is needed for the first installation and map tiles. Fonts, illustrations and Leaflet are local.

## Production build

```bash
npm run typecheck
npm test
npm run audit:static
npm run audit:routes
npm run build
npm start
```

For Next.js hosting, select the `pani-flow` project folder and `npm run build`. Keep server-side API support enabled: this is not a static HTML export. This ZIP does not change your deployed site automatically.

The UI has a successful production build. Live database permissions and deployment still need validation with your environment. Read **Open items** in `CHANGELOG.md`.

## Included changes

- Paper and ink blue design with English/বাংলা, light/dark themes, responsive public, workspace and documentation navigation.
- New homepage with five reporting categories, coastal SVG illustrations, animated water flow and four model-computed planning comparisons.
- Updated reporting, tracking, planner, dispatch, case details, evidence and settings.
- Reduced motion, native dialogs, local fonts and Leaflet, modular CSS.

## Key routes

| Route | Purpose |
| --- | --- |
| /report | Submit any of five report categories |
| /track | Look up the exact report ID |
| /map | Search/filter reports and map |
| /operations | Local review and status changes |
| /cases, /ngo/tasks | Case claims and response tasks |
| /dashboard?demo=1 | Standard recovery scenario |
| /evidence | Research method comparison |
| /market-prices | Cost worksheet and planner handoff |
| /settings | Role, language, theme, motion |
| /about | Methodology and assumptions |

IDs such as AQ-101, AQ-102, AQ-103 and AQ-SAN-001 remain valid. Local reports persist in the same browser and origin. Role switching is not authentication.

## Optional Supabase

The local prototype runs without credentials. To enable shared features, copy `.env.example` to `.env.local` and enter your own values. Review the existing SQL migrations in order, including `010_sanitation_category.sql`, and the backend guides in `docs/`. Never expose a service-role secret in a NEXT_PUBLIC_ variable. No credentials are included.

Local and shared records remain separate. A local report does not dispatch an actual NGO. The model estimates repair and water delivery; it does not certify water safety or optimize sanitation interventions.

## Verification

See `docs/VERIFICATION.md` and the actual outputs under `evidence/`. Run `node scripts/audit-protected.mjs` to check all 50 protected files against the supplied baseline. Contrast and palette checks are available in `scripts/audit-contrast.mjs` and `scripts/audit-palette.mjs`.

Design notes: `docs/DESIGN.md`. Older backend documents retain historical AquaLink names where relevant.

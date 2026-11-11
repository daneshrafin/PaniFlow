# Pani Flow UI design

## Basis

The deployed AquaLink 3.15.1 archive is the functional base. The newer Pani Flow archive informed visuals and presentation translations. No application logic was imported from that newer archive. Figma authentication was unavailable, so no Figma file was created.

## Foundations

| Token | Light | Dark |
| --- | --- | --- |
| Page | #F7F4EC | #0B1519 |
| Surface | #FFFFFF | #121F25 |
| Text | #0C2430 | #EAF1F3 |
| Muted text | #4B5E66 | #B7C5CA |
| Accent | #1B64A0 | #6DB4E8 |
| Border | #DCD7CA | #26363D |

The design uses flat surfaces, borders, hatching and icons. Local fonts: Inter, DM Serif Display, Noto Sans Bengali, Noto Serif Bengali, JetBrains Mono. Their license notices are bundled.

Tide palette steps 1–3 are illustration tints, not independent data marks. Steps 4–5 meet the non-text contrast threshold against the page surface. Unmet water has a hatch and boundary. Exact ratios appear in evidence/contrast.txt.

## Layout

Public pages have a header and footer. Workspace pages have a desktop sidebar, intermediate rail and mobile navigation. Documentation pages have navigation and a heading-based table of contents. Navigation is centralized in components/navigation.ts.

The homepage presents five reporting categories, user roles, local statistics, distribution, recent reports, a community illustration, six awareness cards, a UN Bangladesh statistic with its source and a report-to-response workflow. The planning branch covers source repair and temporary delivery.

## Motion and components

WaterMeter uses unchanged model results and a shared demand scale. Standard scenario: joint 3,287; repair-only 4,287; delivery-only 3,337; no action 8,203; demand 10,570 unmet-water person-days.

Count-up has a ref guard, IntersectionObserver, 700 ms transition and an 800 ms final-value safeguard. Reduced motion skips the transition. Decorative water and pipe-flow animation uses CSS. Motion.tsx combines system and user preferences and pauses decorative animation in hidden tabs.

Original coastal illustrations are native SVG in components/Illustrations.tsx with static exports in public/images. They depict stilt houses, people, a handpump, tanker and boat. They are not installation diagrams.

Categories have distinct icons and labels. Statuses include words and icons. Native dialogs support mobile navigation, case detail and FOTA. Dispatch defaults to active days and supports all-day view and print.

## Implementation

CSS is split into tokens, base, shells, components, pages and motion. No component framework or animation dependency was added. Display-only text cleanup retains original stored values and identifiers. All 50 protected source/test/SQL/API files match the deployed baseline.

Leaflet 1.9.4 and its license are local. OpenStreetMap tiles require internet. Map coordinates are modelled prototype locations. The homepage statistic links to the UN Bangladesh 23 July 2026 Situation Report #2.

// @ts-check
import fs from 'node:fs';
import path from 'node:path';

const content = fs.readFileSync(path.join(process.cwd(), 'components/navigation.ts'), 'utf8');

// Extract ALL_ROUTES
const allRoutesMatch = content.match(/export const ALL_ROUTES\s*=\s*\[([\s\S]*?)\]\s*as const;/);
if (!allRoutesMatch) {
  console.error('FAIL: Could not parse ALL_ROUTES from components/navigation.ts');
  process.exit(1);
}
const allRoutes = new Set(
  allRoutesMatch[1]
    .split(',')
    .map(s => s.trim().replace(/['"]/g, ''))
    .filter(Boolean)
);

// Extract routes in communityPrimaryNav
const commPrimaryMatch = content.match(/export const communityPrimaryNav[\s\S]*?=\s*\[([\s\S]*?)\];/);
const commPrimary = new Set(
  Array.from(commPrimaryMatch?.[1].matchAll(/href:\s*['"]([^'"]+)['"]/g), m => m[1])
);

// Extract routes in responderPrimaryNav
const respPrimaryMatch = content.match(/export const responderPrimaryNav[\s\S]*?=\s*\[([\s\S]*?)\];/);
const respPrimary = new Set(
  Array.from(respPrimaryMatch?.[1].matchAll(/href:\s*['"]([^'"]+)['"]/g), m => m[1])
);

// Extract routes in responderToolGroups
const respToolsMatch = content.match(/export const responderToolGroups[\s\S]*?=\s*\[([\s\S]*?)\];/);
const respTools = new Set(
  Array.from(respToolsMatch?.[1].matchAll(/href:\s*['"]([^'"]+)['"]/g), m => m[1])
);

// Utility buttons present in topbar/drawer across both roles
const utilityButtons = new Set(['/guide', '/settings']);

console.log(`Checking reachability for ${allRoutes.size} routes...`);

const communityReachable = new Set([...commPrimary, ...utilityButtons]);
const responderReachable = new Set([...respPrimary, ...respTools, ...utilityButtons]);
const combinedReachable = new Set([...communityReachable, ...responderReachable]);

let failed = false;

// 1. Confirm route count is 22 (judge removed)
if (allRoutes.size !== 22) {
  console.error(`FAIL: Expected 22 routes, found ${allRoutes.size}`);
  failed = true;
}

if (allRoutes.has('/judge')) {
  console.error('FAIL: /judge must be completely removed from ALL_ROUTES');
  failed = true;
}

// 2. Every route in ALL_ROUTES must be reachable
for (const route of allRoutes) {
  if (!combinedReachable.has(route)) {
    console.error(`FAIL: Route ${route} is unreachable in navigation!`);
    failed = true;
  }
}

// 3. Confirm community primary routes
const communityExpected = ['/', '/report', '/track', '/map', '/emergency'];
for (const route of communityExpected) {
  if (!commPrimary.has(route)) {
    console.error(`FAIL: Community route ${route} is missing from communityPrimaryNav!`);
    failed = true;
  }
}

// 4. Confirm responder primary routes
const responderExpected = ['/', '/operations', '/map', '/dashboard', '/market-prices'];
for (const route of responderExpected) {
  if (!respPrimary.has(route)) {
    console.error(`FAIL: Responder route ${route} is missing from responderPrimaryNav!`);
    failed = true;
  }
}

// 5. Confirm NO duplicates in responder tools with top bar or utility buttons
for (const route of [...respPrimary, ...utilityButtons]) {
  if (respTools.has(route)) {
    console.error(`FAIL: Duplicate route in responder tools: ${route} is already in top bar or utility buttons!`);
    failed = true;
  }
}

// 6. Confirm exactly 12 items in responder tools
if (respTools.size !== 12) {
  console.error(`FAIL: Expected 12 items in responder tools, found ${respTools.size}`);
  failed = true;
}

if (failed) {
  process.exit(1);
} else {
  console.log(`PASS: All ${allRoutes.size} routes verified reachable in navigation with zero duplicates.`);
}

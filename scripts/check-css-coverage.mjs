// @ts-check
import fs from 'node:fs';
import path from 'node:path';

// 1. Gather all CSS classes defined in styles/*.css
const stylesDir = path.join(process.cwd(), 'styles');
const cssClasses = new Set();

for (const file of fs.readdirSync(stylesDir)) {
  if (file.endsWith('.css')) {
    const content = fs.readFileSync(path.join(stylesDir, file), 'utf8');
    // Match .class-name
    const matches = content.matchAll(/\.([a-zA-Z0-9_-]+)/g);
    for (const match of matches) {
      cssClasses.add(match[1]);
    }
  }
}

// 2. Allow-list for JS variables, Next.js font variables, dynamic fragments, third-party vendor classes
const allowList = new Set([
  // Next.js font variables
  'inter',
  'display',
  'bengali',
  'bengaliDisplay',
  'mono',
  'variable',
  // JS keywords, props & ternary identifiers captured from JSX expressions
  'true',
  'false',
  'null',
  'undefined',
  'key',
  'kind',
  'path',
  'mode',
  'theme',
  'status',
  'open',
  'active',
  'chosen',
  'selected',
  'href',
  'join',
  'indexOf',
  'shrunk',
  'value',
  'who',
  'type',
  'item',
  'tab',
  'states',
  'done',
  'r',
  'c',
  'f',
  'x',
  'm',
  'i',
  's',
  'v',
  't',
  'u',
  'a',
  'docs',
  'flip',
  'legendOpen',
  'className',
  // Dynamic prefixes / suffixes
  'status-',
  'urgency-',
  'meter-row-',
  // State values interpolated into classes
  'community',
  'responder',
  'browse',
  'budget',
  'labour',
  'published',
  'verified',
  'toolsOpen',
  'compact',
  'filter',
  'result',
  'task',
  'urgency',
  // Third-party leaflet & dynamic
  'leaflet-map',
  'leaflet-popup-content',
  'leaflet-popup-content-wrapper',
  'map-custom-popup'
]);

// 3. Scan TSX files for classNames
const tsxClasses = new Set();
const classLocations = new Map();

function scanDir(dir) {
  for (const item of fs.readdirSync(dir)) {
    const full = path.join(dir, item);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      if (item !== 'node_modules' && item !== '.next' && item !== '.git') {
        scanDir(full);
      }
    } else if (full.endsWith('.tsx')) {
      const content = fs.readFileSync(full, 'utf8');
      const matches = content.matchAll(/className\s*=\s*(?:["']([^"']+)["']|\{`([^`]+)`\}|\{([^{}]+)\})/g);
      for (const m of matches) {
        const val = m[1] || m[2] || m[3] || '';
        const tokens = val.match(/[\w-]+/g) || [];
        for (const token of tokens) {
          if (!token.match(/^\d+$/)) {
            tsxClasses.add(token);
            if (!classLocations.has(token)) {
              classLocations.set(token, []);
            }
            classLocations.get(token).push(path.relative(process.cwd(), full));
          }
        }
      }
    }
  }
}

scanDir(path.join(process.cwd(), 'app'));
scanDir(path.join(process.cwd(), 'components'));

const missing = [];
for (const cls of tsxClasses) {
  if (!cssClasses.has(cls) && !allowList.has(cls)) {
    // Check if it matches dynamic prefix allowed
    if (cls.startsWith('status-') || cls.startsWith('urgency-') || cls.startsWith('meter-row-')) {
      continue;
    }
    missing.push({cls, files: classLocations.get(cls)});
  }
}

console.log(`CSS Coverage Check: Scanned ${tsxClasses.size} TSX tokens across stylesheets (${cssClasses.size} CSS rules defined).`);

if (missing.length > 0) {
  console.error(`FAIL: Found ${missing.length} classNames in TSX missing from stylesheets:`);
  for (const item of missing) {
    console.error(`  .${item.cls} in: ${item.files.slice(0, 3).join(', ')}`);
  }
  process.exit(1);
} else {
  console.log('PASS: All TSX classes are covered in stylesheets.');
}

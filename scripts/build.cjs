// Copy only the files needed by Chrome. Keep a stable path for unpacked installs.
const fs = require('node:fs');
const path = require('node:path');
const pkg = require('../package.json');
const manifest = require('../src/manifest.json');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'tgvdownloader');
if (pkg.version !== manifest.version || pkg.name !== manifest.name) {
  throw new Error('package.json and manifest.json must have the same name and version');
}
const files = [
  'manifest.json', manifest.background.service_worker, ...Object.values(manifest.icons),
  ...manifest.content_scripts.flatMap(script => script.js),
  manifest.action.default_popup, 'popup.js', 'popup.css',
  '_locales/en/messages.json', '_locales/tr/messages.json',
];
for (const file of files) {
  const target = path.join(out, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(root, 'src', file), target);
}
fs.copyFileSync(path.join(root, 'LICENSE'), path.join(out, 'LICENSE'));
console.log(`${pkg.name} ${pkg.version} → ${out}`);

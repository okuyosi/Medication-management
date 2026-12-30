// Copy only the files needed by the browser into a new directory.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const output = path.resolve(process.argv[2] || '_site');
const files = [
  'index.html', 'style.css', 'app.js', 'manifest.json', 'sw.js',
  'icons/apple-touch-icon.png', 'icons/icon-192.png',
  'icons/icon-512.png', 'icons/maskable-512.png'
];
if (fs.existsSync(output)) {
  console.error('Output already exists. Choose a new output directory:', output);
  process.exit(1);
}
for (const file of files) {
  if (!fs.statSync(path.join(root, file)).isFile()) throw new Error('Missing file: ' + file);
}
fs.mkdirSync(output);
for (const file of files) {
  const destination = path.join(output, file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(path.join(root, file), destination);
}
console.log('Pages artifact created:', output);

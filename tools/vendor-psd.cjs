// Commit the browser bundle so workstation users need only the Python launcher.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const source = path.join(root, 'node_modules', 'ag-psd');
const target = path.join(root, 'web', 'vendor');
fs.mkdirSync(target, { recursive: true });
fs.copyFileSync(path.join(source, 'dist', 'bundle.js'), path.join(target, 'ag-psd.js'));
fs.copyFileSync(path.join(source, 'LICENSE'), path.join(target, 'ag-psd.LICENSE.txt'));
for (const name of ['base64-js', 'pako']) {
  fs.copyFileSync(path.join(root, 'node_modules', name, 'LICENSE'), path.join(target, name+'.LICENSE.txt'));
}

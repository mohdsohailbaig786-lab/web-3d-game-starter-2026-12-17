'use strict';
// Checks the starter before it is shared: required files exist, the first-load size is printed
// and kept under a budget, and our own files do not link to other websites or hold secret-looking text.
var fs = require('fs');
var path = require('path');
var zlib = require('zlib');

var ROOT = path.join(__dirname, '..');
var REQUIRED = [
  'index.html', 'README.md', 'LICENSE', 'package.json', '.gitignore',
  'css/style.css', 'vendor/three.min.js', 'vendor/three-LICENSE.txt', 'vendor/README.txt',
  'js/config.js', 'js/platform.js', 'js/save.js', 'js/physics.js', 'js/track.js', 'js/rules.js', 'js/loop.js',
  'js/input.js', 'js/audio.js', 'js/art.js', 'js/feel.js', 'js/camera.js', 'js/main.js',
  'docs/PLAN.md', 'CHECKLIST.md',
  'tests/util.js', 'tests/run-all.js', 'tests/physics.test.js', 'tests/track.test.js',
  'tests/rules.test.js', 'tests/save.test.js', 'tests/loop.test.js', 'tests/smoke.test.js', 'tests/check.js'
];
// Files the page loads on the first visit (in the order the page loads them).
var FIRST_LOAD = [
  'index.html', 'css/style.css', 'vendor/three.min.js',
  'js/config.js', 'js/platform.js', 'js/save.js', 'js/physics.js', 'js/track.js', 'js/rules.js', 'js/loop.js',
  'js/input.js', 'js/audio.js', 'js/art.js', 'js/camera.js', 'js/main.js'
];
var BUDGET_GZIP_BYTES = 250 * 1024;   // first load, compressed
var OWN_FILES = ['index.html', 'css', 'js', 'docs', 'README.md', 'CHECKLIST.md'];   // not vendor/ and not tests/
var SECRET_PATTERNS = [/ghp_[A-Za-z0-9]{20,}/, /github_pat_[A-Za-z0-9_]{20,}/, /AKIA[0-9A-Z]{16}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/];
var URL_PATTERN = /https?:\/\/|\/\/cdn\.|\/\/unpkg\.|\/\/fonts\./;

var problems = [];

REQUIRED.forEach(function (rel) {
  if (!fs.existsSync(path.join(ROOT, rel))) problems.push('missing file: ' + rel);
});

var rawTotal = 0;
var gzTotal = 0;
console.log('First-load size:');
FIRST_LOAD.forEach(function (rel) {
  var full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) return;
  var buf = fs.readFileSync(full);
  var gz = zlib.gzipSync(buf).length;
  rawTotal += buf.length;
  gzTotal += gz;
  console.log('  ' + rel + '  ' + buf.length + ' bytes raw, ' + gz + ' bytes gzip');
});
console.log('  total  ' + rawTotal + ' bytes raw, ' + gzTotal + ' bytes gzip (budget ' + BUDGET_GZIP_BYTES + ')');
if (gzTotal > BUDGET_GZIP_BYTES) problems.push('first load is over the budget');

// Scan our own text files for outside links and secret-looking strings.
function scan(rel) {
  var full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) return;
  if (fs.statSync(full).isDirectory()) {
    fs.readdirSync(full).forEach(function (name) { scan(path.join(rel, name)); });
    return;
  }
  if (!/\.(html|css|js|md|json)$/.test(rel)) return;
  var text = fs.readFileSync(full, 'utf8');
  if (rel !== 'tests/check.js' && URL_PATTERN.test(text) && rel !== 'README.md' && rel !== 'CHECKLIST.md' && rel !== 'docs/PLAN.md') {
    problems.push('outside link in ' + rel);
  }
  SECRET_PATTERNS.forEach(function (re) {
    if (re.test(text)) problems.push('secret-looking text in ' + rel);
  });
}
OWN_FILES.forEach(function (rel) { scan(rel); });

var pkg = null;
try { pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')); } catch (e) { pkg = null; }
if (!pkg || !pkg.scripts || !pkg.scripts.test) problems.push('package.json has no test script');

if (problems.length) {
  console.log('Problems:');
  problems.forEach(function (p) { console.log('  - ' + p); });
  process.exitCode = 1;
} else {
  console.log('Check passed.');
}
